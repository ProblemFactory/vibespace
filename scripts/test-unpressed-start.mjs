#!/usr/bin/env node
// test-unpressed-start.mjs — A START THAT NOBODY PRESSED ENDS NO PROGRAM (row B-de11, 主开发 r16793, r18011; lane bl-design). Before a conversation is brought back, its machine is swept for another program that writes it:
// a person's press ends that program. An automation's own start (a key's `conversations.resume`) looks instead, on this machine, on a paired one and on one by ssh: whoever writes it lives on, and the start is
// refused by name, by the word `still_runs_there`. Where that look was not answered to its end, a person's start goes on with its warning, and an automation's asks for another moment.
// The REAL create, its three starts, the sweep's own runner and the hub's reopen; the machine is a stand-in with one program on it, which does what the text it is handed does. Nothing is spawned.
// (the text itself, over living programs: scripts/test-writer-sweep.mjs; the words the agent hears of it: scripts/test-conversation-resume.mjs)
// Run: node scripts/test-unpressed-start.mjs
import { anchored, scratchDir, scratchHome } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, J } from './layout-dup-world.mjs';
import { runWorld, quiet } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), say = console.log.bind(console), cry = console.error.bind(console);
process.env.HOME = scratchHome('unpressed-home'); delete process.env.CLAUDE_CONFIG_DIR; delete process.env.CODEX_HOME;
const { ok, report } = checker({ log: say, err: cry }), M = mutantCopies('unpressed-start', REPO), W = runWorld('unpressed'), { CWD } = W, DIR = scratchDir('unpressed-cfg');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), load = (f) => require(path.join(REPO, f)), same = (a, b) => J(a) === J(b);
const WC = 'src/ws-create.js', WSF = 'src/writer-sweep.js', LNF = 'src/spawn/line.js', IRF = 'src/server/inbox-reopen.js', WS = load(WSF), LN = load(LNF), IR = load(IRF);
let nth = 0; const CID = () => `ab5eed00-0000-4000-8000-${String(++nth).padStart(12, '0')}`;

const PID = '4321', LOOKS = 'kill() { [ "$1" = -0 ]';   // the words by which the sweep's text only looks
/** A MACHINE WITH ONE PROGRAM ON IT that writes the conversation asked for, and that VibeSpace did not start. A sweep ends it and names it; a look names it. `runs: false` = none is there · `cut` = the answer stops before its
 *  end · `mute` = the link breaks · `says` = the answer in place of that program's */
const machine = ({ runs = true, cut = false, mute = false, says = null } = {}) => {
  const m = { lives: runs, sweeps: 0, looks: 0 };
  m.link = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }), runCmd: async (_sh, a) => {
    const text = String((a || [])[1] || ''); if (!text.includes('SWEPT:')) return { stdout: '' };
    if (mute) throw new Error('the link is gone');
    const look = text.startsWith(LOOKS), names = says !== null ? says : m.lives ? `SWEPT:${PID}\n` : ''; if (look) m.looks++; else { m.sweeps++; if (says === null) m.lives = false; }
    return { stdout: names + (!cut && text.trimEnd().endsWith(`echo ${WS.SWEEP_END}`) ? `${WS.SWEEP_END}\n` : '') };
  } };
  return m;
};
const ROADS = { 'this machine': null, 'the laptop': { id: 'm-paired', name: 'the laptop', deviceId: 'm-paired', transport: 'dial' }, 'the big box': { id: 'm-ssh', name: 'the big box' } }, NAMES = Object.keys(ROADS), AFAR = NAMES.slice(1);
const KEY = { by: 'automation:k-1', byKey: true };
/** One conversation that has ended, on that machine (`on`), asked for by each of `asks`, all at once: a key or a reply through the hub's own reopen, or a page's press of Resume (`press`; `claims` = what its frame says of itself) → { m, starts, says: [each one's answer] } */
async function bring(name, asks, { on = {}, create, reopen = IR } = {}) {
  const host = ROADS[name], m = machine(on), active = new Map(), id = CID(); let starts = 0;
  const hosts = new Proxy({ get: (x) => (host && x === host.id ? host : null), list: () => (host ? [host] : []), held: () => false, findKeeperFor: async () => null, deviceBounded: async () => m.link, connectedDevice: () => m.link, sshArgs: () => ['-o', 'BatchMode=yes', 'u@stand-in'], sshEnv: () => ({}) },
    { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? () => undefined : undefined) });
  const H = W.creator(active, create, { hosts, accounts: null, integrationEnabled: () => false, dialBridge: { ensure: async () => 41235 }, agentdRemote: { lockedWhy: () => null, agentdDir: DIR, attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => true } });
  const handle = async (ws, frame, att) => { if (await H.handle(ws, frame, att)) starts++; };
  const road = reopen.create({ activeSessions: active, discover: async () => ({ cwd: CWD, name: 'Its work', ...(host ? { hostId: host.id } : {}) }), keptOf: async () => null, log() { }, getOpenConversation: () => async (spec, _by, o) => handle(o.ws, spec, o.attachedSessions) });
  const one = async (who) => {
    if (!who.press) { const r = await road.reopen({ sessionKey: `claude:${id}`, cwd: CWD }, who); return { ok: r.ok === true, code: r.code || null, why: r.why || '', told: null }; }
    const sent = []; await handle({ readyState: 1, _actBy: 'human:me', send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', reqId: 'r1', backend: 'claude', mode: 'chat', cwd: CWD, resume: true, resumeId: id, ...(host ? { hostId: host.id } : {}), ...who.claims }, new Set());
    const no = sent.find((x) => x.type === 'error'), made = sent.find((x) => x.type === 'created') || {}; return { ok: !no && !!made.sessionId, code: no ? no.code || null : null, why: no ? String(no.message) : '', told: made.warning ? String(made.warning) : null, ended: made.swept ? made.swept.pids : null };
  };
  const says = await quiet(() => Promise.all(asks.map(one)));
  return { m, starts, says };
}
const PRESS = { press: true };
/** …for one asker, in one line each: what was answered, whether that program lives, how many started */
const line = async (name, who, o) => { const r = await bring(name, [who], o), a = r.says[0]; return { ...a, lives: r.m.lives, starts: r.starts, sweeps: r.m.sweeps, looks: r.m.looks }; };
const each = async (who, o, names = NAMES) => Object.fromEntries(await names.reduce(async (all, n) => [...await all, [n, await line(n, who, o)]], Promise.resolve([])));
const every = (got, f) => Object.entries(got).every(([n, x]) => f(x, n));
/** a copy of the create whose three starts go by a changed copy of a file that each of them reads */
const createBy = (rel, asks, from, to, why) => {
  const tag = why.replace(/[^a-z]+/gi, '-'), at = M.write(rel, anchored(read(rel), from, to, why), tag); let index = read('src/spawn/index.js');
  for (const f of ['local', 'ssh', 'dial']) index = anchored(index, `require('./${f}')`, `require(${J(M.write(`src/spawn/${f}.js`, anchored(read(`src/spawn/${f}.js`), asks, `require(${J(at)})`, `${f}: ${why}`), `${f}-${tag}`))})`, `${f}: ${why}`);
  return M.load(WC, anchored(read(WC), "require('./spawn')", `require(${J(M.write('src/spawn/index.js', index, `starts-${tag}`))})`, why), `create-${tag}`);
};

say('— ① A PROGRAM THAT VIBESPACE DOES NOT KNOW WRITES IT: an automation leaves it alive, a person\'s press ends it');
{
  const key = await each(KEY), WORDS = (n) => `a program that VibeSpace does not know runs this conversation on ${n} (process ${PID}), so nothing was ended and nothing started`;
  ok(every(key, (x, n) => !x.ok && x.code === 'still_runs_there' && x.why === WORDS(n) && x.lives && x.starts === 0 && x.looks === 1 && x.sweeps === 0), 'an automation\'s own resume, on this machine, on a paired one and on one by ssh: that program lives on, nothing starts, and the answer names it by its machine and its number', key);
  const ENDS = M.load(WC, anchored(read(WC), "sweepOpts: typedHere || require('./resume-line.js').endsNone(ws) ?", 'sweepOpts: typedHere ?', 'it sweeps as a press does'), 'key-ends'), red = await each(KEY, { create: ENDS });
  ok(every(red, (x) => x.ok && !x.lives && x.starts === 1 && x.sweeps === 1), 'RED, it sweeps as a person\'s press does: on each of the three that program is ended, with nobody asked, and the automation\'s chat starts in its place', red);
  const press = await each(PRESS), claims = await each({ press: true, claims: { _byKey: true } }), NOW = (x) => x.ok && !x.lives && x.starts === 1 && x.sweeps === 1 && x.looks === 0 && same(x.ended, [PID]);
  ok(every(press, NOW) && every(claims, NOW), '…a person\'s press of Resume ends it and says so, as before; also where its frame calls itself an automation\'s: that mark is the hub\'s own, never a field of a message', { press, claims });
  const none = await each(KEY, { on: { runs: false } });
  ok(every(none, (x) => x.ok && x.starts === 1 && x.looks === 1 && x.sweeps === 0), '…and where no other program writes it, the automation\'s start is as it was', none);
}

say('— ② ONE THAT NOBODY COULD JUDGE, and a sweep\'s answer for a person');
{
  const on = { says: `UNPROVEN:${PID}\n` }, key = await each(KEY, { on }), press = await each(PRESS, { on });
  ok(every(key, (x, n) => !x.ok && x.code === 'still_runs_there' && x.starts === 0 && x.why === `process ${PID} on ${n} may still write this conversation, and VibeSpace cannot tell, so nothing was ended and nothing started`), 'a record names a process and nobody can tell whether it is still that one: the automation hears just that', key);
  ok(every(press, (x) => !x.ok && x.code === 'resume-writer-unproven' && x.starts === 0 && x.why.includes('press Resume again')), '…and a person keeps the words that say what to do there', press);
}

say('— ③ A LOOK THAT WAS NOT ANSWERED TO ITS END is never «nobody writes there»');
{
  const cut = { runs: true, cut: true, says: '' }, key = await each(KEY, { on: cut }), press = await each(PRESS, { on: cut }), AGAIN = (x, n) => !x.ok && x.code === 'store_unread' && x.starts === 0 && x.why === `whether another program runs this conversation on ${n} could not be looked at just now, so nothing was ended and nothing started: ask again in a moment`;
  const WARNED = (x, n) => x.ok && x.starts === 1 && (AFAR.includes(n) ? String(x.told).startsWith(`Couldn’t verify no other process is writing this conversation on ${n}`) : x.told === null);   // (on this machine the hub's journal alone says it, as ever)
  ok(every(key, AGAIN), 'the answer was cut before its end: an automation starts nothing, and is told to ask again in a moment', key);
  ok(every(press, WARNED), '…a person\'s start goes on, with the warning in its window on another machine', press);
  const UNREAD = createBy(WSF, "require('../writer-sweep')", "if (new RegExp(`^${SWEEP_END}$`, 'm').test(String(out || '')) || sweepBlock(r)", 'if (true || sweepBlock(r)', 'its end is not asked for'), keyRed = await each(KEY, { on: cut, create: UNREAD }), pressRed = await each(PRESS, { on: cut, create: UNREAD }, AFAR);
  ok(every(keyRed, (x) => x.ok && x.starts === 1) && every(pressRed, (x) => x.ok && x.told === null), 'RED, the end of the answer is not asked for: half an answer is taken for «nobody writes there», and both start beside that program without a word', { keyRed, pressRed });
  const mute = await each(KEY, { on: { mute: true } }), mutePress = await each(PRESS, { on: { mute: true } });
  ok(every(mute, AGAIN) && every(mutePress, WARNED), 'the link broke: the same two answers', { mute, mutePress });
  const BLIND = createBy(LNF, "require('./line.js')", '(endsNone(creator) && require(', '(false && require(', 'it goes on unlooked'), blind = await each(KEY, { on: { mute: true }, create: BLIND });
  ok(every(blind, (x) => x.ok && x.starts === 1), 'RED, an automation goes on as a person does: it starts on each of the three though nobody could look, and the warning stands in a window that nobody reads', blind);
  // what came before the cut counts
  const half = { cut: true, says: `SWEPT:${PID}\n` }, named = await each(KEY, { on: half }), ended = await each(PRESS, { on: { cut: true } }, AFAR);
  ok(every(named, (x) => x.code === 'still_runs_there' && x.why.includes(PID) && x.starts === 0) && every(ended, (x, n) => WARNED(x, n) && !x.lives && same(x.ended, [PID])), '…a program that was named before the cut refuses the automation by its name, and one that a person\'s press had ended by then is told beside the warning', { named, ended });
}

say('— ④ A PERSON WHO ASKS FOR IT IN THE SAME MOMENT, a machine that lets nobody look, a program without a sweep');
{
  const REPLY = { by: 'human:me' }, both = async (reopen) => { const r = await bring('the laptop', [KEY, REPLY], { on: { cut: true, says: '' }, ...(reopen ? { reopen } : {}) }); return { key: r.says[0].code, reply: r.says[1].ok ? 'goes on' : r.says[1].code, starts: r.starts }; };
  const met = await both(), metRed = await both(M.load(IRF, anchored(read(IRF), ", require('../resume-line.js').LOOK_UNREAD].includes(r.code)) ? reopen(", '].includes(r.code)) ? reopen(', 'the reply takes that answer'), 'takes-that-answer'));
  ok(same(met, { key: 'store_unread', reply: 'goes on', starts: 1 }) && same(metRed, { key: 'store_unread', reply: 'store_unread', starts: 0 }), 'a person\'s reply that met the automation\'s start on its way asks for itself, and goes on as a person\'s does (RED: it takes the refusal that was the automation\'s)', { met, metRed });
  const HOST = ROADS['the laptop'], MARK = { _byKey: true }, denied = LN.lookUnheard(MARK, { backend: 'claude' }, HOST, Object.assign(new Error('no'), { code: 'hub_act_denied' })), gone = LN.lookUnheard(MARK, { backend: 'claude' }, HOST, new Error('no'));
  ok(!!denied && denied.code !== 'store_unread' && !/in a moment/.test(denied.message) && denied.hostId === HOST.id && !!gone && gone.code === 'store_unread', 'a machine whose own list lets nobody look is told by that name, and never as one to ask again in a moment', { denied, gone });
  const bare = ['claude', 'opencode'].map((backend) => [backend, load('src/resume-store.js').hasWriterSweep(backend), LN.lookUnheard(MARK, { backend }, HOST, new Error('no')) !== null]);
  ok(same(bare, [['claude', true, true], ['opencode', false, false]]) && LN.lookUnheard({}, { backend: 'claude' }, HOST, new Error('no')) === null, '…and an agent program that brings no sweep has nothing to look with: it is started as ever, and so is a person\'s', bare);
}
report();
