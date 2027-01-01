#!/usr/bin/env node
// test-member-hold-programs — A MEMBER ON HOLD, BOTH HALVES TOGETHER (piece 3 of spending). The hub's half is the real one (src/server/member-holds.js, the one keeper; src/server/hold-wrappers.js, its side of a wrapper; the gate, the ladder
// and the park of scripts/lib/urgent-packets-world.mjs), the program's half is the real chat wrapper (data/bin/chat-wrapper.js, data/bin/codex-chat-wrapper.js) in a process of its own, over a stand-in program that begins turns by itself.
// Each half's own rules: test-member-hold, -roads, -acts · test-claude-hold, test-codex-hold. Here is what only the two together show, judged by what the PROGRAM asked its model and what went into the conversation:
//   ① Claude: put on hold while it works: that turn ends as it would; a timer that rings begins none; at the hour what waited and the timer's words go in as ONE turn
//   ② Claude's goal: set aside, its words in the team's record; back at the end, once and with no turn beside its own; also in a wrapper that starts anew meanwhile
//   ③ the user writes where the hub does not hear it: the wrapper says so, the hold is over on the hub's side too, and what waited goes in · a press of theirs that starts a turn ends the hold before it goes · the wrapper's last word, said
//     while the hub was still at its disk, is not lost · a cleared chat takes the hold along: the new wrapper is told, the old one hears that it is over
//   ④ the hub starts anew: a hold that stands stands on, what was cut before and after it comes in together; a word that never reached the wrapper reaches it; one whose hour passed meanwhile is over for the wrapper too, and its words come
//   ⑤ Codex: its goal waits and comes back; what lay in the program's own queue goes in at the end, once, also where the hub starts anew meanwhile, and is paid for once
//   ⑥ a line `webui_hold` is known to each reader of the stream and draws nothing
// FAST: real wrappers, no agent program, no network; the suite's own clock moves the hold's hour. Run: node scripts/test-member-hold-programs.mjs
import './scratch.mjs';
import { MIN, HOUR, C, ok, part, done, copyOf, inPlace, hub, sleep } from './lib/urgent-packets-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REAL, ownTurns, until } from './lib/claude-own-turns.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const MH = require('../src/server/member-holds.js'), HW = require('../src/server/hold-wrappers.js'), WF = require('../src/server/wrapper-files.js'), { TaskGroupManager } = require('../src/task-groups.js');
const LEAD = 'claude:c0ffee00-0000-4000-8000-0000000000aa', KEEPER = 'src/server/member-holds.js', SIDE = 'src/server/hold-wrappers.js', LOOP = 'look at the build again', GOAL = 'every test is green', NOTICE = 'the first count is in';
const now = () => performance.timeOrigin + performance.now(), M = mutantCopies('member-hold-programs', REPO), WRAPPER = 'data/bin/chat-wrapper.js', redOf = (tag, ...edits) => M.write(WRAPPER, edits.reduce((s, [a, b]) => anchored(s, a, b, tag), read(WRAPPER)), tag), RULES = 'src/program-hold.js';
/** a wrapper over a copy of the rules */
const lawOf = (tag, from, to) => redOf(`${tag}-w`, ["PH = require(path.join(__dirname, '..', '..', 'src', 'program-hold.js'))", `PH = require(${J(M.write(RULES, anchored(read(RULES), from, to, tag), tag))})`]);
const { open } = ownTurns(scratch('member-hold-programs')), hush = async (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { return await f(); } finally { console.log = l; console.warn = w; } };

/** the hub's half over one folder: the world of the packets, a team whose first member is this conversation, and both keepers as src/server/mounts-plugins-wiring.js joins them */
async function half(name, { dir = null, backend = 'claude', side = HW, codex = {}, mods = {} } = {}) {
  const H = await hub(name, { convs: 1, dir, codex, answers: false, mods: mods || {} }), d = path.join(H.dir, 'team'); fs.mkdirSync(d, { recursive: true }); const tg = new TaskGroupManager({ dataDir: d, writer: H.writer }), cid = H.cids[0], key = `${backend}:${cid}`;
  let T = tg.teams()[0]; if (!T) { T = tg.createTeam({ title: 'Harbour' }).id; tg.setTeamLead(T, LEAD); tg.bind(T, key, { by: 'person' }); }
  const keyOf = (s) => `${backend}:${s.claudeSessionId || s.backendSessionId}`, log = (m) => H.logs.push(m);
  const keeper = MH.configure({ tasks: () => tg, keyOf, now: () => C.t, log, setTimer: (fn, ms) => { const t = { at: C.t + ms, fn: async () => { fn(); await sleep(5); } }; H.timers.push(t); return t; }, clearTimer: (t) => { if (t) t.dead = true; } });
  const told = [], X = { H, T, cid, key, keeper, told, sessions: new Map(), row: () => ((tg.get(T) || {}).led.members || {})[key] || null };
  X.side = side.create({ holds: () => keeper, sessions: () => X.sessions, keyOf, can: (id, s) => { const c = WF.wrapperCaps(s.buffers, id, null); return !!(c && c.caps && c.caps.hold); }, write: (s, f) => { told.push(f); s.pty.write(J(f) + '\n'); return true; },
    sideOf: async (id, s) => (JSON.parse(await fs.promises.readFile(path.join(s.buffers, `${id}.json`), 'utf8')) || {}).hold || null, log,
    bring: (k, text, waits, id) => H.deliver.stashFor(cid, { source: 'agent', kind: 'notification', fromName: 'VibeSpace teams', text, ts: C.t, ...(waits && id ? { lift: { why: 'on-hold', places: [`hold:${id}`] } } : {}) }) });
  X.sums = []; keeper.onEnd(async (h) => { const at = performance.now(), sum = await X.side.over(h); X.sums.push({ sum, ms: performance.now() - at }); }); keeper.onChange(() => { X.side.settle().catch(() => { }); });
  Object.assign(X, {
    /** its wrapper `s` is this hub's from now on: the first record of a conversation, as the hub's list has it */
    also: (s, session) => { session.pty = { write: (t) => s.raw(t) }; session.buffers = s.d; X.sessions.set(s.id, session); X.hears = (r, from) => { const [id, x] = from === s ? [s.id, session] : [X.s.id || 'w', [...X.sessions.values()][0]]; X.side.said(id, x, r); }; }, tg,
    joins: (s) => { const first = H.sessions.get('w0') || [...H.sessions.values()][0]; first.pty = { write: (t) => s.raw(t) }; first.buffers = s.d; X.sessions.clear(); X.sessions.set(s.id || 'w', first); X.s = s; X.hears = (r) => X.side.said(s.id || 'w', first, r); H.answer = async (p, text) => { s.word('post:' + text); return { ok: true, phase: 'written', elapsedMs: 3 }; }; },
    hold: (ms = null) => hush(() => keeper.put(T, key, { until: ms === null ? null : C.t + ms, how: ms === null ? 'resume' : 'time', by: LEAD, why: 'later' })).then((r) => { X.side.put(r.hold); return r; }),
    lift: () => hush(() => keeper.lift(T, key, { by: 'lead' })), held: () => keeper.heldNow(null, cid), over: async () => { await until(() => !keeper.heldNow(null, cid), 'the end of the hold on the hub\'s side'); await X.rests(); },
    /** all that is on its way has come: the lifts, their posts, and the turns they begin */
    rests: async () => { for (let i = 0; i < 3; i++) { await H.quiet(); await H.to(C.t + 5000); await sleep(15); } }, texts: () => H.posts.map((p) => p.text), dies: () => { X.hears = () => { }; keeper.stop(); H.dies(); },
  });
  keeper.start(); return X;
}
/** …and Claude's wrapper with it: `file` a copy of it, `side` one of the hub's side. The program goes on with a turn that a timer or a message began behind whatever the wrapper wrote at its first line */
async function claude(name, { file = REAL, side = HW, slow = 0, mods = {} } = {}) {
  C.t = Math.round(now()); const X = await half(name, { side, mods }), buffers = path.join(X.H.dir, 'session-buffers'); let Y = X;
  const wrapper = (id, env = {}) => {
    let own = false; const s = open(file, env, { d: buffers, id, heard: (r) => {
      if (r.type === 'webui_hold') { if (r.on === false && slow) setTimeout(() => Y.hears(r, s), slow); else Y.hears(r, s); }
      if (r.type === 'command_lifecycle' && r.state === 'started') own = /^(?:wake|post)-/.test(r.command_uuid); if (r.subtype === 'init') { if (own) s.word('go'); own = false; }
    } }); return s;
  };
  const s = wrapper('w0'); await s.turn('hello'); X.joins(s); const all = [s];
  return Object.assign(X, { wrapper: (id, env) => { const w = wrapper(id, env); all.push(w); return w; }, again: async (Z) => { Y = Z; }, ends: async () => { try { Y.dies(); } finally { for (const w of all) await w.ends(); } }, buffers });
}
const run = async (f) => { try { return await f(); } catch (e) { return { threw: String(e && e.message) }; } };
/** `play` over the real halves reads `want`; over each copy it does not */
const leg = async (name, play, want, reds) => {
  const got = await run(() => play({})); ok(J(got) === J(want), name, got);
  for (const [what, o, mutant] of reds) { const x = mutant ? await inPlace(mutant, () => run(() => play(o)), MH) : await run(() => play(o)); ok(J(x) !== J(want), `RED ${what} → ${J(x).slice(0, 420)}`, x); }
};
/** what must not come: a copy's scene goes on without it, the real one's has all the time a slow machine needs */
const orNever = (is, o) => until(is, 'it', o.file || o.side || o.mods ? 1200 : 20000).catch(() => { });
/** THE PARTS RUN SIDE BY SIDE, each in a process of its own: the hub's half has one clock and one keeper in a process. Asked for one (HOLD_PART), it plays that alone */
const PART = process.env.HOLD_PART || '', pieces = [], piece = (name, fn) => { pieces.push(name); return PART === String(pieces.length) ? part(name, fn) : null; };
const has = (X, ...words) => words.map((w) => X.texts().join('\n').split(w).length - 1);

const NO_CUT = redOf('no-cut', ['      } else if (onHold() && !opened && !cliOwesTurn) {\n', '      } else if (false) {\n']);
/** what is asked of a timer while it is held, and what goes in at the end */
const meanwhile = async (o) => {
  const X = await claude('meanwhile', { ...o, slow: 120 }); try {   // (its last word takes longer than what waits needs to go in: what goes before it is seen)
    const { s, H } = X; await s.turn(`SET-ONCE[${LOOP}]`); await s.long(); await X.hold(3 * HOUR); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); await H.say(NOTICE, {}); s.word('end'); await s.until(() => s.results().length === 3, 'the end of the turn that ran');
    const ran = s.results()[2].terminal_reason, n = s.requests().length; s.word(`fire:${LOOP}`); await s.until(() => s.results().length === 4, 'the end of the timer\'s turn'); const began = s.requests().length - n, before = H.posts.length;
    await H.to(C.t + 3 * HOUR + MIN); await X.over(); await s.until(() => H.posts.length > 0 && s.requests().length > n + began, 'the turn at the end of it'); await H.to(C.t + 10 * MIN); await X.rests();
    return { ran, began, before, turns: s.requests().length - n - began, words: has(X, NOTICE, LOOP), together: X.texts().some((t) => t.includes(NOTICE) && t.includes(LOOP)) };
  } finally { await X.ends(); }
};
await piece('① Claude, put on hold while it works', () => leg('the turn that runs goes to its end; a timer that rings begins none; at the hour what waited and the timer\'s words go in, together, in one turn', meanwhile, { ran: 'completed', began: 0, before: 0, turns: 1, words: [1, 1], together: true }, [
  ['a wrapper that cuts nothing: the timer\'s turn is paid', { file: NO_CUT }],
  ['the hub leaves out what the wrapper kept: the timer\'s words are lost', { side: copyOf(SIDE, [['if (text) bring(', 'if (false) bring(']], 'kept unread') }],
  ['the gate opens before the program has answered', {}, copyOf(KEEPER, [['if (waits.length) await Promise.race(', 'if (false) await Promise.race(']], 'nobody waits for the answer')]]));

const aside = async (X) => { const { s } = X; s.write({ type: 'set-goal', goal: GOAL }); await s.until(() => s.refusals() === 1, 'the first end that the goal refuses'); await X.hold(); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); s.word('go'); await s.until(() => s.told().includes('/goal clear') && s.rests(), 'the goal, set aside'); };
const sets = (s) => s.told().filter((t) => t === `/goal ${GOAL}`).length;
const goal = async (o) => {
  const X = await claude('goal', o); try {
    const { s, H } = X; await aside(X); const row = (X.held() || {}).goal || null, n = s.requests().length; await X.lift(); await X.over(); await orNever(() => sets(s) === 2, o); await X.rests();
    return { row: row && row.words, asked: s.requests().length - n, sets: sets(s), beside: H.posts.length, holds: J(s.requests().at(-1).carries).includes(GOAL) };
  } finally { await X.ends(); }
};
const anew = async (o) => {
  const X = await claude('anew', o); try {
    await aside(X); const word = X.side.startWord(X.key); await X.s.ends(); const w = X.wrapper('w1', word ? { VIBESPACE_HOLD: word } : {}); X.joins(w); await w.until(() => w.holds().length > 0, 'its first word'); const first = w.holds()[0], stands = !!X.held(), before = sets(w);
    await X.lift(); await X.over(); await orNever(() => sets(w) === before + 1, o); await X.rests(); return { by: first.by, goal: first.goal && first.goal.words, stands, before, sets: sets(w), row: (X.held() || {}).goal || null };
  } finally { await X.ends(); }
};
/** …and its program is gone as the hold ends */
const gone = async (o) => { const X = await claude('gone', o); try { await aside(X); await X.s.ends(); X.sessions.clear(); await X.lift(); await X.over(); return { turns: X.H.posts.length, next: J(X.H.deliver.drainStash(X.cid)).split(GOAL).length - 1 }; } finally { await X.ends(); } };
await piece('② Claude\'s goal', async () => {
  await leg('it is set aside, and its words stand in the team\'s record; at the end it is set again, once, and its turn is the one that begins', goal, { row: GOAL, asked: 1, sets: 2, beside: 0, holds: true }, [
    ['a goal that was stopped counts as a turn of its own', { side: copyOf(SIDE, [["['timer', 'helper', 'message', 'other'].reduce(", "['timer', 'helper', 'message', 'goal', 'other'].reduce("]], 'goal counted') }], ['the hub writes no goal down', { side: copyOf(SIDE, [["if (g.state === 'aside' && g.words) H.goalAside(", 'if (false) H.goalAside(']], 'goal unwritten') }], ['a wrapper that does not set it again', { file: redOf('kept-back', ['  if (HOLD.lift(want.id)) goalDue = true;\n', '  HOLD.lift(want.id);\n']) }]]);
  await leg('…and a wrapper that starts anew meanwhile is told of the hold and of the goal at its start, holds from its first moment, and sets it again at the end', anew, { by: 'start', goal: GOAL, stands: true, before: 1, sets: 2, row: null }, [
    ['the word at a start without the goal: it is gone with the wrapper that had it', { side: copyOf(SIDE, [['...(h.goal && h.goal.words ? {', '...(false ? {']], 'start without the goal') }]]);
  await leg('…and where no program of it runs as the hold ends, its words wait for the conversation\'s next prompt, and begin no turn', gone, { turns: 0, next: 1 }, [['nobody says them', { side: copyOf(SIDE, [['if (h.goal && h.goal.words) bring(', 'if (false) bring(']], 'goal of nobody') }]]);
});

/** the user writes to the program itself: only the wrapper hears it */
const theirs = async (o) => {
  const X = await claude('theirs', o); try {
    const { s, H } = X; await X.hold(); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); await H.say(NOTICE, {}); const before = H.posts.length; s.say('one question first'); await s.until(() => s.requests().length > 1, 'their turn'); await orNever(() => !X.held(), o); await X.rests();
    return { before, by: (s.holds().find((h) => h.on === false) || {}).by, held: !!X.held(), words: has(X, NOTICE) };
  } finally { await X.ends(); }
};
await piece('③ the user writes where the hub does not hear it', () => leg('the wrapper says so: the hold is over on the hub\'s side as well, and what waited goes in', theirs, { before: 0, by: 'person', held: false, words: [1] }, [
  ['the hub does not take that word', { side: copyOf(SIDE, [["if (line.by === 'person' && h && h.id === line.id) {", 'if (false) {']], 'their word unread') }]]));

/** the user presses: a message of theirs to it, or what waits for it, by the hub's own road into the program's inbox */
const pressed = async (o) => {
  const X = await claude('pressed', o); try {
    const { s, H } = X; await X.hold(); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); const n = s.requests().length, r = await H.deliver.deliverToConversation(X.cid, 'go on with the list', { fromName: 'You', kind: 'peer', spendReason: 'outbox-wake-now' });
    await s.until(() => s.results().length === 2, 'the end of the turn it begins'); await X.rests(); return { ok: r.ok, held: !!X.held(), cuts: s.cuts().length, asked: s.requests().length - n, carries: J(s.requests().at(-1).carries).includes('go on with the list') };
  } finally { await X.ends(); }
};
await piece('…or presses', () => leg('a message that the user sends it by a press ends the hold first, and then goes in: its turn is the user\'s, and is not stopped', pressed, { ok: true, held: false, cuts: 0, asked: 1, carries: true }, [
  ['the press goes in while the hold stands: the hub says that it was heard, and its turn is stopped', { mods: { deliver: copyOf('src/server/conversation-deliver.js', [['SA.isAttended(reason) ? await endsHold(cid) : null', 'false ? await endsHold(cid) : null']], 'press under a hold') } }]]));

/** the user writes in the chat: the hub hears it too, and is still at its disk as the wrapper has said its last word and its program is gone */
const early = async (o) => {
  const X = await claude('early', o); try {
    const { s, H } = X; await s.turn(`SET-LOOP[${LOOP}]`); await X.hold(); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); s.word(`fire:${LOOP}`); await s.until(() => s.cuts().length === 1, 'the cut');
    let lands; const disk = new Promise((r) => { lands = r; }), was = X.tg.persisted.bind(X.tg); X.tg.persisted = async (...a) => { await disk; return was(...a); };
    MH.wrote([...X.sessions.values()][0]); s.say('one question first'); await s.until(() => s.holds().some((h) => h.on === false && h.by === 'person'), 'its last word'); await s.ends(); lands(); await until(() => X.sums.length > 0, 'the end on the hub\'s side'); await X.rests();
    return { cut: (X.sums[0].sum || {}).cut, soon: X.sums[0].ms < HW.ANSWER_MS, words: has(X, LOOP) };
  } finally { await X.ends(); }
};
await piece('…while the hub writes', () => leg('its last word, said before the hub asked for it, is the answer: what it had stopped goes in, and nobody waits', early, { cut: 1, soon: true, words: [1] }, [
  ['a word that came too soon is heard by nobody', { side: copyOf(SIDE, [['heard.set(k, line);', '']], 'too soon') }]]));

/** its chat is cleared: the conversation goes on under another id, and the hold with it; the old one lives on beside it */
const cleared = async (o) => {
  const X = await claude('cleared', o); try {
    const { s } = X, [[, old]] = [...X.sessions], NEXT = 'c0ffee00-0000-4000-8000-00000000cccc'; await s.turn(`SET-ONCE[${LOOP}]`); await X.hold(); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); await X.side.settle();
    const w = X.wrapper('w1'); await w.turn(`SET-ONCE[count the rows]`); X.also(w, { ...old, claudeSessionId: NEXT, backendSessionId: NEXT, _holdTold: null, _holdSettled: null }); await X.side.settle(); const before = w.holds().length;
    X.tg.placeMovesOn(X.key, `claude:${NEXT}`, { log: () => { } }); X.keeper.look(); await X.side.settle(); await orNever(() => w.holds().some((h) => h.on) && s.holds().some((h) => h.on === false), o); w.word('fire:count the rows'); await w.until(() => w.results().length === 2, 'the end of its timer\'s turn');
    return { before, held: !!X.keeper.heldNow(null, NEXT), cut: w.cuts().length, old: s.holds().some((h) => h.on === false) };
  } finally { await X.ends(); }
};
await piece('…or clears the chat', () => leg('the hold goes along: the wrapper of the new one is told and stops its timer, the old one hears that it is over', cleared, { before: 0, held: true, cut: 1, old: true }, [
  ['asked once for each window', { side: copyOf(SIDE, [["const h = H.heldNow(s); if (h) {", "if (s._holdOnce) continue; s._holdOnce = true; const h = H.heldNow(s); if (h) {"]], 'asked once') }]]));

/** the hub ends and starts anew over the same folder, the wrapper lives on; `ms`: how long none ran */
const starts = async (X, o, ms = 0) => { X.dies(); C.t += ms; const Z = await half('anew', { dir: X.H.dir, side: o.side || HW }); X.again(Z); await Z.rests(); Z.joins(X.s); await Z.side.settle(); return Z; };
const over = async (o) => {
  const X = await claude('over', o); try {
    const { s } = X; await s.turn(`SET-LOOP[${LOOP}] SET-ONCE[count the rows]`); await X.hold(3 * HOUR); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); const n = s.requests().length, cut = async (w) => { const k = s.cuts().length; s.word(`fire:${w}`); await s.until(() => s.cuts().length > k, `the end of «${w}»`); };
    await cut(LOOP); const Z = await starts(X, o); const stands = !!Z.held(), told = Z.told.map((f) => f.on); await cut('count the rows'); const began = s.requests().length - n; await Z.H.to(C.t + 3 * HOUR); await Z.over(); await Z.rests();
    return { stands, told, began, turns: s.requests().length - n - began, words: has(Z, LOOP, 'count the rows') };
  } finally { await X.ends(); }
};
/** …put on hold, and the hub ends before its wrapper heard it */
const unheard = async (o) => {
  const X = await claude('unheard', o); try {
    const { s } = X; await s.turn(`SET-ONCE[${LOOP}]`); const n = s.requests().length; X.sessions.clear(); await X.hold(3 * HOUR); const Z = await starts(X, o); await sleep(60); s.word(`fire:${LOOP}`); await s.until(() => s.results().length === 3, 'the end of the timer\'s turn'); return { stands: !!Z.held(), began: s.requests().length - n, cuts: s.cuts().length };
  } finally { await X.ends(); }
};
/** …and its hour passes while no hub runs */
const passed = async (o) => {
  const X = await claude('passed', o); try {
    const { s } = X; await s.turn(`SET-LOOP[${LOOP}] SET-ONCE[count the rows]`); await X.hold(3 * HOUR); await s.until(() => s.holds().length > 0, 'the wrapper\'s word'); s.word(`fire:${LOOP}`); await s.until(() => s.cuts().length === 1, 'the cut'); const n = s.requests().length;
    const Z = await starts(X, o, 5 * HOUR); await orNever(() => Z.H.posts.length > 0, o); await Z.rests(); const own = s.requests().length; s.word('fire:count the rows'); await s.until(() => s.results().length >= 4, 'the end of the other timer\'s turn'); await Z.rests(); return { held: !!Z.held(), cuts: s.cuts().length, words: has(Z, LOOP), turns: own - n };
  } finally { await X.ends(); }
};
await piece('④ the hub starts anew', async () => {
  await leg('in the middle of a hold: it stands, the wrapper hears it once more, and what was cut before and behind that start comes in together at the end', over, { stands: true, told: [true], began: 0, turns: 1, words: [1, 1] }, [['the wrapper\'s first cut is not carried on', { file: lawOf('counted-anew', 'h = had ? { ...had, id, until } : ', 'h = ') }]]);
  await leg('before the wrapper heard of it: it hears it now, and the timer that rings behind that is cut', unheard, { stands: true, began: 0, cuts: 1 }, [['nobody asks whether they agree', { side: copyOf(SIDE, [['if (h) { if (!H.isEnding(h.id) && (s._holdTold === h.id || tell(id, s, h))) s._holdSettled = key; continue; }', 'if (h) continue;']], 'not told again') }]]);
  await leg('behind its hour: the wrapper hears that it is over and cuts nothing more, and the words of what it had cut come in', passed, { held: false, cuts: 1, words: [1], turns: 1 }, [['its answer is heard by nobody', { side: copyOf(SIDE, [['const line = await ask(id, s, was || side.id); if (line) goesIn(id, key, line);', "write(s, { type: 'hold', on: false, id: was || side.id });"], ['    goesIn(id, keyOf(s, id), line);   // it came past its time\n', '']], 'answer to nobody') }], ['the side file is not asked', { side: copyOf(SIDE, [['try { side = await sideOf(id, s); } catch { s._holdSettled = null; }', '']], 'side unread') }]]);
});

const CX = await waitsWorld('member-hold-programs-codex'), CODEX = 'the lead asks for the list';
/** what src/server/stdout/codex-events.js does with a wrapper's word on a message of ours: words that came back go to the park they came from, else to the next turn */
const answered = ({ H: { deliver: D }, cid }, p) => {
  if (p.ok === false && p.text) { const maybe = p.maybe === true, ours = (!p.mode || p.mode === 'undelivered') && D.noteHandedBack(cid, p.text, p.reason || null, maybe, p.mode === 'undelivered') === true; if (!ours && !D.restoreFrame(cid, p.text, { kind: p.kind || null, fromName: p.fromName || null, maybe })) D.stashFor(cid, { source: 'agent', kind: p.kind || null, fromName: p.fromName || null, text: p.text }); }
  D.settleRpcDelivery(cid, { ok: p.ok !== false, mode: p.mode || null, text: typeof p.text === 'string' ? p.text : null, maybe: p.maybe === true, now: C.t });
};
/** Codex: a turn runs, and a message of another agent waits in the program's own queue as the hold comes; with a goal, or without; `anew`: the hub starts anew meanwhile. What it cost: the turns nobody typed that stand in the hub's budget */
const codex = ({ goal: withGoal = false, anew: restart = false, words = true } = {}) => (o) => {
  let X = null, busy = false; const runs = () => { if (X) for (const x of X.H.sessions.values()) x._isStreaming = busy; }, may = o.file || o.mods ? 600 : 20000, cost = () => { const b = JSON.parse(fs.readFileSync(path.join(X.H.dir, 'spend-budget.json'), 'utf8')).budget; return b.instance.length; }; return CX.scene(o.file || CX.DUE, { mode: 'yolo', heard: (r) => { const p = r.type === 'event_msg' && r.payload; if (!X || !p) return; if (p.type === 'webui_hold') X.hears(p); if (p.type === 'peer_message_result') answered(X, p); if (/^(?:task_started|task_complete|turn_aborted)$/.test(p.type)) { busy = p.type === 'task_started'; runs(); if (!busy) X.H.deliver.noteTurnEnd([...X.H.sessions.values()][0], r); } } }, async (s) => {
    C.t = Math.round(now()); const caps = { 0: { ...s.meta().caps } }; X = await half('codex', { backend: 'codex', side: o.side, mods: o.mods, codex: caps }); try {
      X.joins(s); if (withGoal) await s.piece(CX.goal); else await s.piece(CX.m1); await s.begins(1); if (words) { await X.H.deliver.deliverToConversation(X.cid, CODEX, { fromName: 'Lead', kind: 'peer', spendReason: 'peer-message' }); await s.until(() => s.rows().length === 1, 'the message, in the program\'s queue'); } await X.H.quiet(); const first = cost();
      await X.hold(); await s.until(() => s.events('webui_hold').length > 0, 'the wrapper\'s word'); await s.orNever(() => s.rows().length === 0 && (!withGoal || ((X.held() || {}).goal || {}).words), may); const goal = ((X.held() || {}).goal || {}).words || null, ran = () => s.ran().map((l) => (l.includes(CODEX) ? 'the message' : l.startsWith('the goal') ? 'the goal' : l.startsWith('one') ? 'one' : l));
      await s.turnEnds(); await s.readOn(); const held = ran(), before = s.events('task_started').length;
      if (restart) { const dir = X.H.dir; X.dies(); X = await half('codex', { backend: 'codex', side: o.side, mods: o.mods, codex: caps, dir }); X.joins(s); runs(); await X.side.settle(); await X.H.to(C.t + 5 * MIN); await X.rests(); }
      await X.H.quiet(); const back = cost(); await X.lift(); await X.over(); if (withGoal) await s.orNever(() => s.events('task_started').length > before, may); await X.H.to(C.t + MIN);   /* (two posts to one conversation keep half a minute between them) */ if (withGoal) await s.turnEnds(); if (words) await s.orNever(() => ran().slice(held.length).includes('the message'), may); await X.rests(); await s.readOn(); await X.H.quiet();
      return { goal, held, turns: s.events('task_started').length - before, times: ran().slice(held.length).filter((l) => l === 'the message').length, cost: [first, back, withGoal ? cost() <= 1 : cost()], left: J(X.H.deliver.drainStash(X.cid)).split(CODEX).length - 1 };
    } finally { X.dies(); }
  }).then(({ ran, ...r }) => r);
};
const D = 'src/server/conversation-deliver.js', V = 'src/server/stash-handover.js';
await piece('⑤ Codex', async () => {
  await leg('a message in its queue as the hold comes: nothing begins behind the turn that ran; at the end it goes in, in one turn, and stands in the budget once', codex(), { goal: null, held: ['one'], turns: 1, times: 1, cost: [1, 0, 1], left: 0 }, [
    ['what comes back waits for a prompt', { mods: { deliver: copyOf(D, [['letIn: hostOf(cid), lift: holdOwes(cid),', 'letIn: hostOf(cid),']], 'back to a prompt') } }], ['its queue is left as it is', { file: CX.dueOf('queue-left', ['if (onHold()) await holdTakesRows();', '']) }]]);
  await leg('…also where the hub starts anew in the middle of the hold', codex({ anew: true }), { goal: null, held: ['one'], turns: 1, times: 1, cost: [1, 0, 1], left: 0 }, [['a start of the hub forgets for what it waits', { mods: { stash: copyOf(V, [['  owedFromDisk();\n  function refreshLive', '  function refreshLive']], 'forgotten') } }]]);
  await leg('…and with nothing there the end begins no turn', codex({ words: false }), { goal: null, held: ['one'], turns: 0, times: 0, cost: [0, 0, 0], left: 0 }, []);
  await leg('its goal waits, and goes on at the end; that message goes in behind the goal\'s first turn, once', codex({ goal: true }), { goal: 'g', held: ['the goal'], turns: 2, times: 1, cost: [1, 0, true], left: 0 }, [['its goal is not paused', { file: CX.dueOf('no-pause', ["  const p = await jumpGoalPause('on hold'); if (!stillOurs(p)) return;\n", '  return;\n  const p = null;\n']) }]]);
});
/** ⑥ each reader of a stream knows the line: the hub's list of what a Claude says, both normalizers, the page's judge of a record's fields */
await piece('⑥ the line `webui_hold`', async () => {
  const UN = 'webui_hold_of_a_later_build', line = { type: 'webui_hold', on: true, by: 'hub', id: 'h1', until: null, cut: { timer: 1, helper: 0, message: 0, goal: 0, other: 0 }, paid: 0, kept: [], goal: null }, cards = (out) => J(out).split('unknown_record').length - 1;
  const { MessageManager } = require('../src/message-manager.js'), { CodexMessageManager } = require('../src/codex-message-manager.js');
  const claudes = (type) => cards(new MessageManager('s').convertHistory([{ ...line, type }])), codexs = (type) => cards(new CodexMessageManager('s').convertHistory([{ type: 'event_msg', timestamp: '2026-12-31T00:00:00Z', payload: { ...line, type } }]));
  const list = (src) => { const i = src.indexOf('const CLAUDE_STREAM_TYPES = new Set(['); return new Function(`return ${src.slice(src.indexOf('new Set([', i), src.indexOf(']);', i) + 2)}`)(); }, types = list(read('server.js'));
  ok(types.has('webui_hold') && claudes('webui_hold') === 0 && codexs('webui_hold') === 0, 'the hub\'s reader, Claude\'s normalizer and Codex\'s know it: no card, no «new in the program»', { hub: types.has('webui_hold'), claude: claudes('webui_hold'), codex: codexs('webui_hold') });
  ok(!types.has(UN) && claudes(UN) === 1 && codexs(UN) === 1, 'RED a kind none of them knows: each shows it as a card', { claude: claudes(UN), codex: codexs(UN) });
  const said = ['src/server/stdout/claude-stream-json.js', 'src/server/stdout/codex-events.js'].map((f) => read(f).split('holdWrappers?.said(id, session, ').length - 1); ok(J(said) === '[1,1]', 'and each stream hands it to the hub\'s side of a hold, once', said);
  const ENV = require('../src/conversation-env.js').CONVERSATION_ENV; ok(ENV.includes('VIBESPACE_HOLD'), 'the word at a start is a name of the conversation\'s own: no program that starts inside it is handed it on');
});
if (!PART) {
  const plays = pieces.map((_, i) => new Promise((r) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, HOLD_PART: String(i + 1) }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; for (const f of [c.stdout, c.stderr]) f.setEncoding('utf8').on('data', (d) => { out += d; }); c.on('close', (code) => r({ code, out })); }));
  for (const [i, name] of pieces.entries()) { const { code, out } = await plays[i]; console.log(out.replace(/\n+ALL PASS \(\d+\)\n*$/, '').trimEnd()); ok(code === 0 && /\nALL PASS \([1-9]\d*\)\s*$/.test(out), `${name}: every check of it`, `it ended with ${code}`); }
}
done();
