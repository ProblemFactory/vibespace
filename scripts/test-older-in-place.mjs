#!/usr/bin/env node
// test-older-in-place.mjs — AN OLDER CONVERSATION BROUGHT BACK INSIDE A CLAUDE TERMINAL IS CARRIED ON IN PLACE (row B-0848, step two). A person picks X with the program's own `/resume`; with their first message to it the window is X, as itself: nothing
// before that, no press, never wider than X was, and the way back to the one before stands. Over the computer made of words (scripts/lib/standing-world.mjs) and the hub of scripts/lib/goes-on-world.mjs: the real store of the Task Groups, the real
// routes of an agent's hook. No program is started, no file of anybody is read, and the clock moves by hand.
//   ① the rule itself (PURE): a prompt, a person's keys, a mode, the tools, what was typed for a start · ② «runs elsewhere» and «was here before» are two things · ③ THE ACT: which call is one, and which is none · ④ no wider than X was, and what the bar says ·
//   ⑤ X has its own and nothing of the one before · ⑥ the way home, a start of the hub in between · ⑦ a Restart · ⑧ a Codex terminal, a paired machine, a chat: as they were · ⑨ the words of the page, of the hook and of the agent
// RED beside a rule: a copy of the product with that one line undone.
// Run: node scripts/test-older-in-place.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { cid, HOME } from './lib/standing-world.mjs';
import { quietly, idOf, told, hubAgain, worldsIn } from './lib/goes-on-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-older-in-place-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), SW = require('../src/server/window-standing.js'), O = require('../src/older-in-place.js'), OH = require('../src/server/older-in-place.js'), S = require('../src/session-sides.js'), RC = require('../src/resume-continuity.js'), LC = require('../src/claude-lock-capture.js'), { claudeSpawnMode } = require('../src/harnesses/claude-transport.js');
const MC = mutantCopies('older-in-place', REPO), copy = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag), hubWith = (a, b, tag) => copy('src/server/window-standing.js', a, b, tag);
const { world } = worldsIn(ROOT), DAY = 86400000;

console.log('— ① THE RULE ITSELF');
{
  const req = (path0, headers) => O.promptOf({ path: path0, headers }), P = '/api/agent/prompt-context';
  ok(same([req(P, { 'x-vibespace-mode': 'plan', 'x-vibespace-prompt': 'plain' }), req(P, {}), req(P, { 'x-vibespace-mode': 'a b', 'x-vibespace-prompt': 'made' }), req('/api/agent/task-context', { 'x-vibespace-prompt': 'plain' }), req('/api/agent/stop-check', { 'x-vibespace-prompt': 'plain' })], [{ mode: 'plan', plain: true }, { mode: '', plain: false }, { mode: '', plain: false }, null, null]),
    'a prompt is said by one path alone; an older hook, which says neither the mode nor whose words they are, says «not told»');
  ok(same([[5, { since: 4 }], [5, { since: 5 }], [5, { since: 3, prompted: 5 }], [undefined, {}]].map(([at, o]) => O.wrote({ _personTypedAt: at }, o)), [true, false, false, false]), 'somebody typed there behind the moment that one came up, and behind the last prompt its program sent');
  const at = (named, mode, o = {}) => O.staysOf({ its: { mode, tools: o.its || null }, run: { named, before: o.before, tools: o.run || null, words: 'words' in o ? o.words : [], own: o.own || [] } });
  ok(same([at('default', 'default'), at('default', 'acceptEdits'), at('acceptEdits', 'default'), at('bypassPermissions', 'default'), at('bypassPermissions', 'bypassPermissions'), at('default', 'manual'), at('auto', 'acceptEdits')], [null, null, 'mode', 'mode', null, null, 'mode']), 'the mode its call names, held against the one that conversation starts in: as strict, or stricter');
  ok(same([at('', 'default'), at('anotherMode', 'bypassPermissions'), at('default', ''), at('default', 'anotherMode'), at('plan', '', { before: '' })], ['not-told', 'not-told', 'not-told', 'not-told', null]), 'no mode named, one that nobody knows, or a conversation of which nobody can say what it starts in: not comparable, so it stays (but for one that is as unknown on both sides, behind a plan)');
  ok(same([at('plan', 'default', { before: 'default' }), at('plan', 'default', { before: 'bypassPermissions' }), at('plan', 'default', { before: '' }), at('plan', 'plan', { before: 'default' })], [null, 'mode', 'not-told', 'mode']), 'in a plan: the mode it goes back to counts as well, for a yes ends the plan');
  const tools = (its, run, mode = 'default') => at('default', mode, { its, run });
  ok(same([tools({ deny: ['WebFetch'] }, null), tools({ deny: ['WebFetch'] }, { deny: ['WebFetch', 'WebSearch'] }), tools(null, { allow: ['Bash'] }), tools({ allow: ['Bash'] }, { allow: ['Bash'] }), tools(null, { allow: ['Bash'] }, 'bypassPermissions')], ['tools', null, 'tools', null, null]), 'a tool it was refused has to be refused here too; one that this run lets through without a question has to be let through for it');
  const typed = (words, own = []) => O.typedMore(words, own);
  ok(same([typed([]), typed(['--model', 'opus', '--verbose']), typed(['--allowedTools', 'Bash']), typed(['--add-dir=/x']), typed(['--add-dir', '/x'], ['--add-dir', '/x']), typed(['--add-dir', '/y'], ['--add-dir', '/x']), typed(['--', '--add-dir', '/x']), typed(null), typed(['--some-new-flag'])], [false, false, true, true, false, true, false, true, true]),
    'what was typed for this start alone: a word that is known to give nothing more is none; one of the instance\'s own is every start\'s; any other one, and one that nobody noted, is not comparable');
  ok(same([O.typedOf({ _startAs: { extraArgs: '--add-dir "/a b"' } }), O.typedOf({ _startAs: {} }), O.typedOf({ _startAs: { run: 'known' } }), O.typedOf({ _startAs: { typedBack: true } }), O.typedOf({})], [['--add-dir', '/a b'], [], null, null, null]), 'read off the note of how the window was opened; a note made of what a run is known to have, or one that left them out, says nothing');
  ok(O.staysOf({ its: null, run: { named: 'plan' } }) === 'not-read' && O.STAYS.includes('elsewhere'), 'what is kept for it cannot be read: it stays');
  const pick = { allow: ['Read'], deny: ['WebFetch', 'WebSearch'] }, here = O.deniedHere('claude', { tools: { deny: ['WebFetch'] } }, pick);
  ok(same([here, O.deniedHere('claude', { tools: pick }, pick), O.ownPick({ ...pick, here }), O.ownPick(pick), O.ownPick({ allow: [], deny: ['WebSearch'], here: ['WebSearch'] }), O.ownPick(null)], [['WebSearch'], null, { allow: ['Read'], deny: ['WebFetch'] }, pick, null, null]), 'what this run refuses though that conversation may use it, and the pick of the conversation without it');
}

/** a hub over the computer made of words, its first terminal `sess-1` in two groups, its conversation A, and X, nine days old: in the group Quay by a person's hand, with a name, and what is saved for it (`x`) */
const SETTINGS = { defaultPermissionMode: '', defaultExtraArgs: '' };
async function scene(tag, { HUBS = SW, HALF = OH, x = {}, named = 'The old pier', set = {}, own = 'default', start = {}, more = {}, keptOf = () => null, holds = false, backend = 'claude', open = {} } = {}) {
  const pins = []; let hubOlder = null; const older = { itsOf: (...a) => hubOlder.itsOf(...a), modeBefore: (...a) => hubOlder.modeBefore(...a), args: () => hubOlder.args() };
  const w = world(tag, { HUBS, carries: true, outs: { older, pinned: (s, pin) => { pins.push(pin); return more.pinFails !== true; }, kept: (id) => (keptOf(id) ? true : false) } }), X = cid('x'), settings = { ...SETTINGS, ...set };
  hubOlder = HALF.create({ ops: w.ops, setting: (k) => settings[k], laid: (words) => ({ mode: claudeSpawnMode(words), settings: words.includes('--settings') }), ownMode: async () => own, kept: async (key) => keptOf(key.split(':')[1]) });
  const s = w.open('sess-1', { name: 'Harbour', saved: { sessionConfigs: { [`claude:${X}`]: x }, customNames: named ? { [`claude:${X}`]: named } : {} }, ...open }), A = idOf(s);
  Object.assign(s, { _startAs: { ...start }, _permissionMode: null, _toolPick: null, _poolPin: null, ...more.session }); w.records.get(s.sockName).startAs = s._startAs; w.tg.bind(w.gid.Quay, 'claude:' + X);
  await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); w.pc.talk(X, { at: w.clk.now() - 9 * DAY });
  const types = () => { s0()._personTypedAt = w.clk.now(); }, s0 = () => w.active.get('sess-1');
  /** the program's own `/resume` of `id`: its hook calls some ms before its lock names it */
  const resumes = async (id, source = 'resume') => { const said = await w.start('sess-1', id, source); await w.clk.pass(20); w.pc.lock(s.program, id, { since: w.clk.now() }); await w.clk.pass(40); return said; };
  /** a prompt that the program sends: `keys`: somebody typed right before it · `mode`, `plain`: what the hook hands on */
  const prompt = async (id, { keys = true, mode = 'default', plain = true, chain } = {}) => { await w.clk.pass(2000); if (keys) types(); await w.clk.pass(5); return w.prompt('sess-1', id, { chain, more: { ...(mode ? { 'x-vibespace-mode': mode } : {}), ...(plain ? { 'x-vibespace-prompt': 'plain' } : {}) } }); };
  const at = () => ({ holds: { [A]: 'A', [X]: 'X' }[idOf(s0())] || idOf(s0()), stays: (W.nobodyOf(s0()) || {}).stays || null }), rec = () => JSON.parse(J(w.records.get(s.sockName)));
  void holds; void backend; return { w, X, A, get s() { return s0(); }, types, resumes, prompt, at, rec, pins, shown: () => W.standingShown(s0(), w.clk.now()) };
}
const NOBODY = { holds: null, stays: null }, ITS = { holds: 'X', stays: null };

console.log('— ② «RUNS ELSEWHERE» AND «WAS HERE BEFORE» ARE TWO THINGS');
{
  const kept = (id) => ({ sockFile: 'cw-old', id, meta: { backend: 'claude', name: 'Session 3', permissionMode: null } });
  let a0 = null; const a = await scene('kept', { keptOf: (id) => (a0 && id === a0.X ? kept(id) : null) }); a0 = a;
  await a.resumes(a.X); const b = { why: a.s._nobody.why, shown: a.shown().invites === true }; await a.prompt(a.X);
  ok(same(b, { why: 'known', shown: true }) && same(a.at(), ITS), 'a record of a stopped run of it is kept: that says that it did not begin here, and is no reason against going on with it', { b, at: a.at() });
  const other = async (HUBS) => { const v = await scene('runs' + (HUBS ? '-red' : ''), HUBS ? { HUBS } : {}); v.w.open('sess-2', { runs: v.X, into: [], name: 'The other window' }); await v.resumes(v.X); const why = v.s._nobody.why, invites = v.shown().invites === true; await v.prompt(v.X); return [why, invites, v.at()]; };
  const runs = await other(), red = await other(hubWith("elsewhere(id, x) ? 'elsewhere' : ", '', 'two-windows'));
  ok(same(runs, ['held', false, { holds: null, stays: 'elsewhere' }]), 'another window runs it: it stays there, this one invites nobody, and a message to it changes nothing', runs);
  ok(same(red[2], ITS), 'RED (whoever else runs it is not asked at the message): one conversation has two windows', red);
  let v0 = null; const split = await (async () => { const v = await scene('split-red', { HUBS: hubWith("return k ? 'known' : k;", "return k ? 'runs' : k;", 'one-word'), keptOf: (id) => (v0 && id === v0.X ? kept(id) : null) }); v0 = v; await v.resumes(v.X); return [v.s._nobody.why, v.shown().invites === true]; })();
  ok(same(split, ['held', false]), 'RED (the two said as one word): of a conversation whose stopped run is kept, so of most older ones, the bar says that another window has it, and invites nobody', split);
  // …it ran in the other window as it was brought back, and that window has ended since
  const c = await scene('ended'); const t = c.w.open('sess-2', { runs: c.X, into: [] }); await c.resumes(c.X); const first = c.s._nobody.why; c.w.active.delete('sess-2'); void t; await c.prompt(c.X);
  ok(first === 'held' && same(c.at(), ITS), 'the other window has ended since: asked at the message, not by what stood as it was brought back', { first, at: c.at() });
  // …and one that this window let go itself, before a clear
  const d = await scene('back'); const N = d.w.clears('sess-1'); await d.w.start('sess-1', N, 'clear'); d.w.pc.talk(N, { at: d.w.clk.now() + 20 }); await d.w.clk.pass(50); await d.prompt(N); await d.resumes(d.A); const was = [d.s._nobody.why, d.shown().ran]; await d.prompt(d.A);
  ok(same(was, ['known', true]) && idOf(d.s) === d.A, 'one that ran in this very terminal before a clear, brought back: with a message to it the window is that one again', { was, at: d.at() });
}

console.log('— ③ THE ACT');
{
  const e = await scene('act'), before = await e.resumes(e.X), shown = e.shown(), stood = e.at(), said = await e.prompt(e.X), after = e.at(), again = await e.prompt(e.X);
  ok(same(stood, NOBODY) && shown.invites === true && shown.why === 'older' && !told(before).length, 'brought back, and nothing typed: the window is nobody\'s, and its bar says what a message does', { stood, shown });
  ok(same(after, ITS) && same(told(said), ['Quay']) && said.includes(O.ON_AGAIN) && !again.includes(O.ON_AGAIN) && e.s.name === 'The old pier' && e.shown() === null, 'the first message to it: the window is that one, by its name, told of its own group and not of the window\'s, before that very message is answered; and its agent hears, once, that its tools are on', { after, told: told(said), name: e.s.name });
  const none = async (tag, how, HUBS) => { const v = await scene(tag, HUBS ? { HUBS } : {}); await v.resumes(v.X); if (how.idle) return v.at(); if (how.first) await how.first(v); await v.prompt(v.X, how.prompt || {}); return v.at(); };
  const IDLE = [await none('a-start', { idle: true }), await none('made', { prompt: { plain: false } }), await none('no-keys', { prompt: { keys: false } }), await none('inside', { prompt: { chain: [{ pid: 4242, start: '1', file: 'c1' }] } }), await none('lock', { first: (v) => { v.w.pc.lock(v.s.program, v.A, { since: v.w.clk.now() }); } })];
  ok(IDLE.slice(0, 4).every((r) => same(r, NOBODY)), 'none of these is an act: the start call of the conversation itself; a prompt that its program made (a task\'s end, a message of another program); a prompt with nobody at the keys (a timer set inside the program); a call that is not the window\'s own program\'s', IDLE);
  ok(IDLE[4].holds !== 'X', '…and a call that names it while the program\'s own lock names another', IDLE[4]);
  const reds = [await none('made-red', { prompt: { plain: false } }, hubWith('!said.plain || ', '', 'any-prompt')), await none('no-keys-red', { prompt: { keys: false } }, hubWith(' || !O.wrote(s, { since: k.came && k.came.id === x ? k.came.at : n.since, prompted })) return;', ') return;', 'nobody-at-the-keys'))];
  ok(reds.every((r) => same(r, ITS)), 'RED twice (whose words they are is not asked; nor whether somebody typed): a task that ends in it starts it off as itself, with nobody there', reds);
  // A MEMBER ON HOLD IN ITS TEAM: the person's words end that (src/server/member-holds.js), and here they are its words from this message on, not as they were typed
  const MH = require('../src/server/member-holds.js'), freed = async (tag, HUBS) => { const to = [], keeper = MH.configure({ tasks: () => null }); keeper.personWrote = (s) => { to.push(idOf(s)); return null; }; const v = await scene(tag, HUBS ? { HUBS } : {}); await v.resumes(v.X); await v.prompt(v.X, { plain: false }); const made = to.length; await v.prompt(v.X); keeper.personWrote = () => null; return [made, to.length === 1 && to[0] === v.X, v.at().holds]; };
  const free = await freed('hold'), held = await freed('hold-red', hubWith("    require('./member-holds.js').wrote(s);", '', 'the-hold-stands')); ok(same(free, [0, true, 'X']) && same(held, [0, false, 'X']), 'that one was on hold: the message that makes the window its own ends the hold, a prompt of the program does not (RED: the line gone, it goes on waiting though its person wrote)', [free, held]);
  // A DISK THAT IS SLOWER THAN THE CALL MAY WAIT: the message is answered as before, and what is decided stands from then on; the agent hears it with the next one
  const slow = async (tag, { HALF, look = false, HUBS } = {}) => {
    let go = null; const HELD = { create: (o) => { const h = OH.create(o); return { ...h, itsOf: async (...a) => { await new Promise((r) => { go = r; }); return h.itsOf(...a); } }; } }, v = await scene(tag, { ...(HALF ? { HALF: HELD } : {}), ...(HUBS ? { HUBS } : {}) }), clk = v.w.clk, file = v.w.pc.lockFile(v.s.program), read1 = v.w.pc.fsp.readFile;
    if (look) { await v.w.start('sess-1', v.X, 'resume'); v.w.pc.lock(v.s.program, v.X, { since: clk.now() }); v.w.pc.fsp.readFile = async (fp) => { if (fp === file && !go) await new Promise((r) => { go = r; }); return read1(fp); }; } else await v.resumes(v.X);
    await clk.pass(300); v.types(); await clk.pass(5); const call = v.w.prompt('sess-1', v.X, { more: { 'x-vibespace-mode': 'default', 'x-vibespace-prompt': 'plain' } }); await clk.pass(W.CALL_MS * 2 + 50); const said = await call, then = v.at().holds; go(); await clk.pass(100);
    const on = v.at().holds, next = await v.prompt(v.X), third = await v.prompt(v.X); return [then, said.includes(O.ON_AGAIN), on, next.includes(O.ON_AGAIN), third.includes(O.ON_AGAIN)];
  };
  const late = [await slow('slow-kept', { HALF: true }), await slow('slow-look', { look: true })]; ok(late.every((r) => same(r, [null, false, 'X', true, false])), 'what is kept for it, or the lock, is read slower than that call may wait: the window goes on as soon as it is read, and its agent hears of it once, with the message behind', late);
  const lost = await slow('slow-look-red', { look: true, HUBS: hubWith("(l && l.is === 'nobody' && stands(id, s) ? toOlder(req, s, id, call, came) : null)", 'null', 'a-slow-look-is-the-end') }); ok(lost[2] === null, 'RED (a message that came before the first look was over is not judged behind it): the window stays nobody\'s, though somebody wrote', lost);
  const lock = await (async (HUBS) => { const v = await scene('lock-red', { HUBS }); await v.resumes(v.X); const file = v.w.pc.lockFile(v.s.program), own = v.w.pc.fsp.readFile; v.w.pc.fsp.readFile = async (fp) => (fp === file ? own(fp).then((t) => t.replace(v.X, v.A)) : own(fp)); await v.prompt(v.X); return v.at(); })(hubWith('!says || says.id !== x) return;', '!says) return;', 'the-lock-is-not-read'));
  ok(lock.holds === 'X', 'RED (what the lock says behind the last wait is not read): the window takes one that its program has left', lock);
  // THE KEYS ARE A PERSON'S by the proof of the page they come from: any other socket's are none, for with sign-in off a program of this computer may open one and send them
  const sent = (text, page) => { const s = { mode: 'terminal', clients: new Map(), pty: { write() { } } }, IN = text.slice(text.indexOf("case 'input': {"), text.indexOf("case 'chat-input': {")), body = IN.slice(IN.indexOf('const chunk = data.data;'), IN.indexOf('session.pty.write(chunk);') + 25); new Function('ws', 'data', 'session', 'isTypedInput', 'TERM_QUERY_RESP_RE', `do { ${body} } while (false);`)({ _personPage: page }, { data: 'go on\r' }, s, require('../src/ws-handler.js').isTypedInput, /never/g); return [s._userInputAt > 0, s._personTypedAt > 0]; };
  const WSH = read('src/ws-handler.js'); ok(same([sent(WSH, true), sent(WSH, false)], [[true, true], [true, false]]) && same(sent(anchored(WSH, 'ws._personPage === true && isTypedInput(chunk)) session._personTypedAt', 'isTypedInput(chunk)) session._personTypedAt', 'any-socket'), false), [true, true]), 'keys of a page that is proven a person\'s count, those of any other socket do not (RED: a program that sends keys passes for a person)', [sent(WSH, true), sent(WSH, false)]);
  const STAMPS = [['src/ws-handler.js', 'if (ws._personPage === true && isTypedInput(chunk)) session._personTypedAt'], ['src/server/interactive-door.js', "if (!ws || ws._personPage !== true) return { ok: false, code: 'not-a-person' };"], ['src/server/interactive-hand.js', "if (!ws || ws._personPage !== true) return Promise.resolve(no('not-a-person'));"]], hub = [...fs.readdirSync(path.join(REPO, 'src')).map((f) => 'src/' + f), ...fs.readdirSync(path.join(REPO, 'src/server')).map((f) => 'src/server/' + f)].filter((f) => f.endsWith('.js'));
  const writes = hub.filter((f) => /\._personTypedAt = /.test(read(f))); ok(same(writes.sort(), STAMPS.map(([f]) => f).sort()) && STAMPS.every(([f, gate]) => read(f).includes(gate)), 'three places write that stamp, each behind that proof', writes);
  // …AND THE ROADS INTO A TERMINAL'S PROGRAM. That the hub writes into none, and posts nothing into the inbox of one that is nobody, is scripts/test-window-standing.mjs ⑩ and ⑭. The third mode's program has a road of its own, its wrapper's: two files send keys by it, both behind the same proof
  const KEYS = /\.keys\((?:bytes|A\.|\[|`|')/, roads = (text = read) => hub.filter((f) => KEYS.test(text(f))).sort(), planted = roads((f) => (f === 'src/server/groups-engine.js' ? read(f) + "\nconst tells = (s) => s.interactive.keys('go on');\n" : read(f)));
  ok(same(roads(), ['src/server/interactive-door.js', 'src/server/interactive-hand.js']) && planted.length === 3, 'keys go into the third mode\'s program from two files, each behind the proof of a person\'s page (RED: a third one is named)', { roads: roads(), planted });
  // somebody typed in the picker, before that one came up, and a task ends then: those keys were no message to it
  const pk = await scene('picker'); pk.types(); await pk.resumes(pk.X); await pk.prompt(pk.X, { keys: false }); const p2 = await scene('one-key'); await p2.resumes(p2.X); p2.types(); await p2.prompt(p2.X, { keys: false, plain: false }); const made = p2.at(); await p2.prompt(p2.X, { keys: false });
  const p3 = await scene('used-up', { x: { permission: 'default' } }); await p3.resumes(p3.X); await p3.prompt(p3.X, { mode: 'auto' }); const refused = p3.at(); await p3.prompt(p3.X, { keys: false, mode: 'default' });
  ok(same([pk.at(), made, p2.at()], [NOBODY, NOBODY, ITS]), 'the keys that picked it are no message to it; and a message that was typed while the program sent a prompt of its own counts when it goes in behind that one', [pk.at(), made, p2.at()]);
  ok(refused.stays === 'mode' && p3.at().holds === null, 'one message, one prompt: the keys of the last message do not count for the prompt behind it', [refused, p3.at()]);
}

console.log('— ④ NO WIDER THAN IT WAS');
{
  const goes = async (tag, o, p) => { const v = await scene('w-' + tag, o); await v.resumes(v.X); await v.prompt(v.X, p); return v; }, at = async (...a) => (await goes(...a)).at();
  const wide = await goes('mode', { x: { permission: 'default' } }, { mode: 'acceptEdits' }), first = [wide.at(), wide.shown().stays, wide.shown().invites, wide.rec().nobody.stays]; await wide.prompt(wide.X, { mode: 'default' });
  ok(same(first, [{ holds: null, stays: 'mode' }, 'mode', undefined, 'mode']) && same(wide.at(), ITS), 'this terminal asks less than that one was set to ask: it stays nobody\'s, and its bar and its record say why; a stricter mode picked in it, and the next message is enough', { first, then: wide.at() });
  const red = await at('mode-red', { x: { permission: 'default' }, HUBS: hubWith("O.staysOf({ backend: s.backend || 'claude', its, run: { named: said.mode, before, tools: s._toolPick, words: O.typedOf(s), own: older.args() } })", 'null', 'as-wide-as-it-runs') }, { mode: 'bypassPermissions' });
  ok(same(red, ITS), 'RED (nothing is compared): one that was set to ask goes on in a terminal that asks nothing', red);
  const table = {
    'nothing saved, and the program\'s own setting is as strict': [{}, {}, ITS], 'nothing saved, this terminal wider than any start of it': [{}, { mode: 'acceptEdits' }, 'mode'], 'nothing saved, and the instance\'s setting is that wide': [{ set: { defaultPermissionMode: 'acceptEdits' } }, { mode: 'acceptEdits' }, ITS],
    'nothing saved, and the instance\'s arguments lay it': [{ set: { defaultExtraArgs: '--dangerously-skip-permissions' }, start: { extraArgs: '--dangerously-skip-permissions' } }, { mode: 'bypassPermissions' }, ITS], 'a stricter mode is saved than those arguments lay': [{ x: { permission: 'default' }, set: { defaultExtraArgs: '--dangerously-skip-permissions' } }, { mode: 'bypassPermissions' }, 'mode'],
    'nobody can say what the program\'s own setting is': [{ own: '' }, {}, 'not-told'], 'the settings hand the program settings of their own': [{ set: { defaultExtraArgs: '--settings x.json' }, start: { extraArgs: '--settings x.json' } }, {}, 'not-told'], 'no mode is named: an older hook': [{}, { mode: '' }, 'not-told'],
    'a plan stands beside its saved mode': [{ x: { permission: 'acceptEdits', plan: { at: 5 } } }, { mode: 'default' }, 'mode'], 'in a plan, and started wider': [{ x: { permission: 'default' }, more: { session: { _permissionMode: 'bypassPermissions' } } }, { mode: 'plan' }, 'mode'], 'in a plan, and started as strict': [{ x: { permission: 'default' }, more: { session: { _permissionMode: 'default' } } }, { mode: 'plan' }, ITS],
    'it was refused a tool': [{ x: { tools: { deny: ['WebFetch'] } } }, {}, 'tools'], 'refused here too': [{ x: { tools: { deny: ['WebFetch'] } }, more: { session: { _toolPick: { allow: [], deny: ['WebFetch'] } } } }, {}, ITS], 'a tool is let through here': [{ more: { session: { _toolPick: { allow: ['Bash'], deny: [] } } } }, {}, 'tools'],
    'something was typed for this start alone': [{ start: { extraArgs: '--add-dir /somewhere' } }, {}, 'not-told'], 'how it was started is not known': [{ start: { run: 'not-known' } }, {}, 'not-told'], 'the pin of the one before cannot be put by': [{ more: { session: { _poolPin: { memberId: 'sub-1', at: 1 } }, pinFails: true } }, {}, 'not-read'],
  };
  const got = {}; for (const [k, [o, p]] of Object.entries(table)) got[k] = await at(`t${Object.keys(got).length}`, o, p);
  const want = Object.fromEntries(Object.entries(table).map(([k, [, , r]]) => [k, typeof r === 'string' ? { holds: null, stays: r } : r]));
  ok(same(got, want), `${Object.keys(table).length} cases, each with its answer and the word that the bar has for it`, Object.fromEntries(Object.entries(got).filter(([k, v]) => !same(v, want[k]))));
  const v = await scene('held-list', { x: { permission: 'plan' } }); await v.resumes(v.X); v.w.holds(true); await v.prompt(v.X, { mode: 'bypassPermissions' }); const shut = v.at(); v.w.holds(false); await v.prompt(v.X, { mode: 'bypassPermissions' });
  ok(same([shut, v.at()], [{ holds: null, stays: 'not-read' }, { holds: null, stays: 'mode' }]), 'the list of what is saved cannot be read: nobody knows, so it stays; read again, it says why it does', [shut, v.at()]);
  // A MEMBER OF A TEAM does no more unasked than its lead may, whoever brings it back
  const team = async (t) => { const z = await scene('team' + J(t).length, { x: { permission: 'bypassPermissions' } }); z.w.parts.teamStart = async () => t; z.w.ops.provide?.({}); require('../src/server/conversation-ops.js').provide({ teamStart: async () => t }); await z.resumes(z.X); await z.prompt(z.X, { mode: 'acceptEdits' }); require('../src/server/conversation-ops.js').provide({ teamStart: null }); return z.at(); };
  const teams = [await team({ ok: true, mode: 'default' }), await team({ ok: false, code: 'x' }), await team({ ok: true, mode: 'default', byHand: true }), await team(null)];
  ok(same(teams, [{ holds: null, stays: 'mode' }, { holds: null, stays: 'mode' }, ITS, ITS]), 'a member of a team: held to what its team holds it to, as at every Resume; where nobody can say what that is, to asking; a mode picked for it by hand stands', teams);
}

console.log('— ⑤ IT HAS ITS OWN, AND NOTHING OF THE ONE BEFORE');
{
  const PIN = { memberId: 'sub-1', at: 7, by: 'user' }, OPENED = { named: 'default', is: 'default' }, X_SAVED = { permission: 'acceptEdits', effort: 'high', account: 'acct-x', autoResume: false };
  const run = async (tag, HUBS) => {
    const v = await scene(tag, { ...(HUBS ? { HUBS } : {}), x: X_SAVED, keptOf: (id) => (v1 && id === v1.X ? { sockFile: 'cw-9', id, meta: { backend: 'claude', name: 'Session 9', openedMode: OPENED, permissionMode: null } } : null), open: { gave: { name: 'The pier' }, account: 'acct-a' },
      more: { session: { _poolPin: PIN, _autoResume: true, _startAs: { taskId: 'g', taskIds: ['g'] }, _ticksHere: { rows: [] } } } }); v1 = v;
    const out = ['Harbour', 'Lighthouse']; for (const g of out.slice(0, 1)) v.w.tg.unbind?.(v.w.gid[g], 'claude:' + v.A);
    await v.resumes(v.X); await v.prompt(v.X, { mode: 'default' }); v.w.ops.settleBirthGroups(); await v.w.clk.pass(10); return v;
  }; let v1 = null;
  const g = await run('own'), s = g.s, had = Object.fromEntries(Object.keys(S.OLDER).filter((f) => S.OLDER[f][0] === 'none').map((f) => [f, s[f] ?? null]).filter(([, v]) => v !== null));
  ok(same(g.at(), ITS) && same(had, {}), `of the one before it, and of what the window's start gave, nothing: ${Object.values(S.OLDER).filter((r) => r[0] === 'none').length} fields begin with none, by the table`, had);
  ok(s._autoResume === false && same(s._openedMode, OPENED) && s._savedAtStart.id === g.X && s._savedAtStart.permission === 'acceptEdits' && s._savedAtStart.account === 'acct-x' && s.name === 'The old pier' && s._nameExplicit === true, 'its own, by its id: a word on going on by itself, what it was opened with, what is saved with it, its name', { ar: s._autoResume, note: s._savedAtStart });
  ok(s._accountId === 'acct-a' && s._permissionMode === 'default' && s._argsLeftOut === true && same(g.w.state().sessionConfigs[`claude:${g.X}`], X_SAVED), 'the account stays the one this terminal runs on, and what is saved for that conversation is not touched; the run is in the mode its message named', { account: s._accountId, saved: g.w.state().sessionConfigs[`claude:${g.X}`] });
  ok(same(g.pins, [null]) && s._poolPin === null && g.rec().poolPin === null && g.rec().taskIds === null && g.rec().startOwes === null && g.rec().claudeSessionId === g.X && g.rec().home.n.was === g.A, 'the pool member that the one before was pinned to is put by, in its own record too, before anything else changes', { pins: g.pins, home: g.rec().home });
  // …and a clear in it: the next one is that one's, not of the window's groups
  const N = g.w.clears('sess-1'); await g.w.start('sess-1', N, 'clear'); g.w.pc.talk(N, { at: g.w.clk.now() + 20 }); await g.w.clk.pass(50); await g.prompt(N); const next = { own: idOf(g.s) === N, groups: g.w.listed(N), home: g.s._home, rec: g.rec().home, name: g.s.name };
  ok(same(next, { own: true, groups: [], home: null, rec: null, name: 'The old pier' }), 'cleared then: the next conversation follows that one, in none of the groups the window was opened into, and the way back is over, as at any clear', next);
  // WHOM A PERSON TOOK OUT OF A GROUP is the one before alone
  const out = (v) => { const t = v.w.tg.get(v.w.gid.Harbour); return (t.left || []).some((m) => m.k === `claude:${v.X}`); }, takesOut = async (tag, OPSRED) => { const v = await scene(tag, {}); v.w.tg.takeOut?.(v.w.gid.Harbour, ['claude:' + v.A]); const t = v.w.tg._state.tasks[v.w.gid.Harbour]; t.left = [{ k: 'claude:' + v.A, by: 'person', at: v.w.clk.now() }]; t.sessions = (t.sessions || []).filter((k) => k !== 'claude:' + v.A); await v.resumes(v.X); await v.prompt(v.X); (OPSRED || require('../src/server/conversation-ops.js')).opsOver(() => v.w.parts).settleBirthGroups(); return [v.at().holds, out(v)]; };
  const keeps = await takesOut('taken-out'), copies = await takesOut('taken-out-red', copy('src/server/conversation-ops.js', '|| s._nextWaits || s._home) continue;', '|| s._nextWaits) continue;', 'copied-onto-it'));
  ok(same(keeps, ['X', false]) && same(copies, ['X', true]), 'the one before was taken out of a group: that is never copied onto the older one (RED: a hub that follows the window)', { keeps, copies });
  const T = (over) => { try { return O.olderFields({ ...over }); } catch (e) { return e.message; } }; ok(T({}) === 'no value for name', 'a field of the table that gets no value stops the whole step: nothing is taken by half', T({}));
}

console.log('— ⑥ THE WAY HOME');
{
  const PIN = { memberId: 'sub-1', at: 7, by: 'user' }, snap = (v) => { const s = v.s; return { id: idOf(s) === v.A, name: s.name, groups: s._initialGroupIds, autoResume: s._autoResume ?? null, pin: s._poolPin, mode: s._permissionMode ?? null, args: s._argsLeftOut ?? null, begun: s._begunId === v.A, gone: s._letGoThreads, older: s._begunNot, startAs: s._startAs, home: s._home ?? null }; };
  const there = async (tag, o = {}) => { const v = await scene(tag, { x: { permission: 'default', autoResume: false }, ...(o.HUBS ? { HUBS: o.HUBS } : {}), more: { session: { _poolPin: PIN, _autoResume: true, _permissionMode: 'acceptEdits' } } }); const first = snap(v); await v.resumes(v.X); await v.prompt(v.X); const on = v.at().holds; if (o.between) await o.between(v); await v.resumes(v.A); return { v, first, on, then: snap(v) }; };
  const h = await there('home'); ok(h.on === 'X' && same(h.then, h.first) && same(h.v.pins, [null, PIN]) && h.v.rec().home === null && h.v.rec().claudeSessionId === h.v.A && same(h.v.rec().poolPin, PIN), 'back to the one before inside the program: that one at the first look, with no message, and everything the window had of it as it stood', { first: h.first, then: h.then });
  const again = await there('home-again', { between: async (v) => { await quietly(async () => hubAgain(v.w, 'sess-1')); v.s._personTypedAt = undefined; v.word = [LC.begunWord(v.s), idOf(v.s) === v.X, v.s._birthBind, v.w.listed(v.X)]; } });
  ok(same(again.v.word, ['older', true, null, ['Quay']]), '…a start of the hub finds it so: one that was there before the window, owed nothing by its start, in its own group', again.v.word);
  ok(again.on === 'X' && again.then.id && again.then.name === 'Harbour' && same(again.then.pin, PIN) && again.then.autoResume === true && again.then.mode === 'acceptEdits' && again.then.begun, 'the hub was started again in between: the same, by the window\'s record alone', again.then);
  const early = await (async () => { const v = await scene('home-early'); await v.resumes(v.X); await quietly(async () => hubAgain(v.w, 'sess-1')); await v.prompt(v.X); const on = v.at().holds; await v.resumes(v.A); return [on, idOf(v.s) === v.A, v.s.name, v.s._nameExplicit]; })();
  ok(same(early, ['X', true, 'Harbour', true]), 'the hub was started again before that message already: its name is known by the record too', early);
  const lost = await there('home-lost', { HUBS: hubWith("    if (O.isHome(s, says.id) && mine(id)(says.id)) { goesHome(id, s); return { is: 'back' }; }   // (row B-0848, step two)\n", '', 'no-way-home') });
  ok(lost.then.id === false, 'RED (nothing stands for the way home): the window is nobody\'s in the conversation it was opened with', lost.then);
  // A VALUE THAT LACKS IN THE TABLE stops the step (src/older-in-place.js olderFields), and nothing was touched by then: not its browser, which the way home would look for, nor the pin's own record
  const lacks = async (tag, more = (t) => t) => { const BG = require('../src/server/browser-goes-on.js'), was = BG.current(), put = []; BG.install({ ...was, aside: () => { put.push('aside'); return null; } }); const text = more(anchored(read('src/server/window-standing.js'), ' _openedMode: its.opened,', '', 'a value lacks'));
    try { const v = await scene(tag, { HUBS: MC.load('src/server/window-standing.js', text, tag), more: { session: { _poolPin: PIN } } }); await v.resumes(v.X); await v.prompt(v.X); const stood = [v.at().holds, put.length, v.pins.length, v.s._poolPin === PIN]; await v.resumes(v.A); return [...stood, idOf(v.s) === v.A]; } finally { BG.install(was); } };
  const whole = await lacks('lacks'), early3 = await lacks('lacks-red', (t) => anchored(t, '{ next = olderIs(id, s, x, its, said.mode); if (s._poolPin && !pinned(s, null)) ', "{ browser().aside(s); pinned(s, null); next = olderIs(id, s, x, its, said.mode); if (s._poolPin && !pinned(s, null)) ", 'touched first'));
  ok(same(whole, [null, 0, 0, true, true]) && same(early3, [null, 1, 1, true, true]), 'a value that lacks: the window stays nobody\'s with all it had, and the one before is back as ever (RED, its browser and its pin touched first: they are gone though nothing came of it)', [whole, early3]);
  // gone on with a second older one from there: home is still the first
  const two = await there('home-two', { between: async (v) => { const Y = cid('y'); v.w.pc.talk(Y, { at: v.w.clk.now() - 5 * DAY }); await v.resumes(Y); await v.prompt(Y); v.Y = [Y, idOf(v.s)]; } });
  ok(two.v.Y[0] === two.v.Y[1] && same(two.then, two.first), 'gone on with a second older one meanwhile: the way home is to the conversation the window had, not to the older one in between', two.then);
  // another window has it by now
  const taken = await there('home-taken', { between: async (v) => { v.w.open('sess-7', { runs: v.A, into: [] }); } }); ok(taken.then.id === false && taken.v.s._nobody.why === 'held', 'another window has it by now: one conversation stays in one window, as today', taken.v.s._nobody);
  // …and left for A, what a person took X out of goes to nobody
  const t = h.v.w.tg._state.tasks[h.v.w.gid.Quay]; ok(!(t.left || []).some((m) => m.k === 'claude:' + h.v.A) && h.v.w.listed(h.v.X).includes('Quay'), 'and the older one keeps its own group behind it');
}

console.log('— ⑦ A RESTART');
{
  const v = await scene('restart', { x: { permission: 'acceptEdits', account: 'acct-x', tools: { allow: [], deny: ['WebFetch'] } }, open: { account: 'acct-a' }, more: { session: { _permissionMode: 'bypassPermissions', _toolPick: { allow: [], deny: ['WebFetch', 'WebSearch'] } } } }); await v.resumes(v.X); await v.prompt(v.X);
  const s = v.s, run = RC.runValuesOf(s), create = { backend: 'claude', resume: true, resumeId: v.X, restartOf: { run: 'sess-1' }, extraArgs: '--dangerously-skip-permissions', permissionMode: 'acceptEdits', tools: { allow: [], deny: ['WebFetch'] }, accountId: 'acct-x', savedPicks: { permission: 'acceptEdits', effort: '', account: 'acct-x' } }, c = RC.restartCarry(create, run, { strictest: 'default', accounts: true, listed: 'acct-x' });
  ok(run.ids.includes(v.X) && c.data.permissionMode === 'default' && c.argsLeft === true && same(c.data.tools.deny, ['WebFetch', 'WebSearch']) && c.data.accountId === 'acct-a', 'that conversation, in the mode this run was in (and not in the wider one that the instance\'s arguments lay), without the tools this run refused, on the account this terminal runs on', c);
  const bare = RC.restartCarry(create, { ...run, denied: undefined }, { strictest: 'default', accounts: true, listed: 'acct-x' }); ok(bare.data.tools === undefined, 'RED (what the run refused is not noted): the Restart has a tool that this terminal had not', bare.data);
  ok(same(O.ownPick(s._toolPick), { allow: [], deny: ['WebFetch'] }), '…and the page saves the conversation\'s own pick with it, never the run\'s', O.ownPick(s._toolPick));
  // a Restart of the window where it is nobody again, behind such a one: a new conversation, as the window was opened
  const Y = cid('y'); v.w.pc.talk(Y, { at: v.w.clk.now() - 5 * DAY }); Object.assign(s, { _startAs: { model: 'opus', taskId: 'g-1', taskIds: ['g-1'] } }); await v.resumes(Y); const as = W.startAsNow(O.asOpened(v.s)), red = W.startAsNow(v.s);
  ok(as.after === `claude:${v.A}` && same(as.taskIds, ['g-1']) && as.ran.includes(v.A) && as.sessionName === 'Harbour', 'nobody\'s again behind it: a Restart begins as the window was opened, and comes after the conversation it was opened with, so a group that one was taken out of does not take it', as);
  ok(red.after === undefined, 'RED (asked of the window as it stands): it comes after nobody, and such a group takes it back', red);
}

console.log('— ⑧ A CODEX TERMINAL, A PAIRED MACHINE, A CHAT: AS THEY WERE');
{
  const n = { was: cid('a'), named: cid('x'), left: true, why: 'older', since: 1, calls: true }, on = (o) => W.olderHere({ backend: 'claude', mode: 'terminal', _nobody: n, ...o });
  ok(same([on({}), on({ backend: 'codex' }), on({ host: 'm1', _agentdSession: true }), on({ host: 'm1' }), on({ mode: 'chat' })], [true, false, false, false, false]), 'a Claude terminal of this computer alone');
  const shown = (o) => { const st = W.standingShown({ backend: 'claude', mode: 'terminal', _nobody: n, ...o }); return st && (st.invites === true); }; ok(same([shown({}), shown({ backend: 'codex' }), shown({ host: 'm1', _agentdSession: true })], [true, false, false]), '…so no other bar invites anybody');
  const by = (o) => W.olderHere({ backend: 'claude', mode: 'terminal', _nobody: { ...n, ...o } });
  ok(same([by({ fresh: true }), by({ brought: false }), by({ why: 'branch' }), by({ why: 'branch', brought: true }), by({ why: 'left-out' }), by({ left: false }), by({ why: 'known' })], [false, false, false, true, false, false, true]), 'and in one: never a conversation that was made here and could not be proven so; a branch of the one before only where the program says that it was brought back');
  const ANY = copy('src/window-standing.js', '!n.fresh && byRecord(s) && !s.host && (', '!n.fresh && (', 'any-terminal'), any = (o) => ANY.olderHere({ backend: 'claude', mode: 'terminal', _nobody: n, ...o });
  ok(any({ backend: 'codex' }) && any({ host: 'm1', _agentdSession: true }) && any({ mode: 'chat' }), 'RED (which terminal it is, is not asked): each of the three would go on by the same message');
}

console.log('— ⑨ THE WORDS');
{
  const V = await import('../src/lib/window-standing-view.js'), st = (o) => ({ is: 'other', named: cid('x'), why: 'older', was: null, late: true, ...o }), say = (o, name = 'Pier') => V.standingWords(st(o), { name });
  const inv = say({ invites: true }), plain = say({}), all = O.STAYS.map((stays) => say({ stays }).more), ran = say({ ran: true, invites: true });
  ok(/^Write to it, and this terminal is its own/.test(inv.more) && plain.more === undefined && inv.text === plain.text && same(inv.presses, ['open', 'restart']) && ran.more === inv.more, 'one line more under today\'s bar while nothing is typed, and the two ways on beside it', inv);
  ok(new Set(all).size === O.STAYS.length && all.every((x) => x && x.includes('“Pier”')) && /stricter permission mode/.test(all[1]), 'why a message changed nothing: each cause in its own words', all);
  ok(V.standingWords(st({ why: 'held', invites: true }), { name: 'Pier', at: { id: 'sess-2', name: 'Other' } }).more === undefined && say({ fresh: true, invites: true }).more === undefined, 'where another window has it, or it was made here and could not be proven so, the bar is the one of before');
  const row = V.rowWords({ backend: 'claude', standing: st({ stays: 'tools' }) }, [], { named: 'Pier' }); ok(row.text.endsWith(all[2]), 'the card of the window in the list says it too', row);
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), keys = [...read('src/lib/window-standing-view.js').slice(read('src/lib/window-standing-view.js').indexOf('const STAYS'), read('src/lib/window-standing-view.js').indexOf('const short =')).matchAll(/ t\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]); ok(keys.length === O.STAYS.length + 1 && keys.every((k) => zh.includes(`"${k}":`) && ja.includes(`"${k}":`)), 'each of them in the two dictionaries', keys.filter((k) => !zh.includes(`"${k}":`)));
  // the hook: one word of whose words they are, and the mode; never the words
  const t = read('data/bin/vibespace-hook.mjs'), from = t.indexOf('async function whose(input) {'), own = t.slice(from, t.indexOf('\n}', from) + 2), made = (text) => new Function('process', `return ${text}`)({ ppid: 1, platform: 'darwin' }), id = cid('h');
  const h = async (o, whose = made(own)) => { const r = await whose({ session_id: id, ...o }); return [r['X-VibeSpace-Mode'] || null, r['X-VibeSpace-Prompt'] || null, J(r).includes('secret')]; };
  ok(same([await h({ prompt: 'secret words', permission_mode: 'plan' }), await h({ prompt: '<task-notification>\nsecret', permission_mode: 'default' }), await h({ prompt: ' <cross-session-message from-name="x">', permission_mode: 'x y' }), await h({ source: 'resume', permission_mode: 'plan' }), await h({ prompt: '<div> secret' })], [['plan', 'plain', false], ['default', null, false], [null, null, false], [null, null, false], [null, null, false]]), 'the hook hands on the mode and that one word beside a prompt, and never the words');
  // WHAT IT CANNOT TELL IS NO PERSON'S: a tag, or a word of the system's, that this version of the hook has never seen
  const NEW = ['<some-later-notice id="1"> secret', '\n <x>', '[SYSTEM NOTIFICATION - secret', '<'], says = async (whose) => { const r = []; for (const p of NEW) r.push((await h({ prompt: p }, whose))[1]); return r; }, known = await says(made(anchored(own, '/^(?:<[A-Za-z]|[[]SYSTEM )/', '/^<(?:task-notification|cross-session-message)[ >]/', 'four words by name')));
  ok(same(await says(), [null, null, null, 'plain']) && same(known, ['plain', 'plain', 'plain', 'plain']), 'words that begin with a tag nobody knows yet are not said to be a person\'s (RED: asked for the known ones alone, the next kind of notice passes for one)', known);
}
report();
