#!/usr/bin/env node
// THE TURN LOG (design «what was spent», section 1): what started each turn, by its sender's id; what a hub cannot know is «unknown»; and the
// sums, which are the ledger's own to the token. No vendor turn, no server, no real CLI: made-up streams through the REAL opener
// (src/server/session-brain.js), the REAL Codex and ACP readers, the REAL delivery ladder and the REAL ledger.
//   ① the pure rules: a turn by the time, the gaps, a chain to its first cause, a helper by its launch or by its file's first request
//   ② a Claude chat: every kind of starter, each with its id; the ends; an answer that comes late amends its line; a command, by its own record
//   ③ Codex and the ACP programs: the message a turn began with, by its frame's id; a goal and a review, through the page's real door; VibeSpace's
//     own reminder; a send that only waits begins nothing
//   ③b lines that come hours late, two turns in one backlog, for each program; a bridge that is there again; a machine whose clock is off
//   ③c whose the hours are: a continue behind refused turns, a goal or a review that never began, two senders whose words begin alike; and who wrote into a running turn
//   ④ the ladder: each producer's sender, whatever road the frame takes, a post that did not go
//   ⑤ a hub that starts: unknown from the last moment the log saw to the next opening; an attach inside one life
//   ⑥ the sums equal the ledger to the token, every cut, hot rows and cold; fast mode; a Codex helper under its conversation and its pool
//   ⑦ a terminal; a cleared conversation; the one place that says label, under and pay
//   ⑧ RED CONTROLS: patched copies without the one rule each leg is for
//   ⑨ a turn that ran as its hub or its program went: what became of it is asked of whoever is there again, and only a program that is gone left it
//     open. Four programs, each through its own reader; no sum changes by it; seven days at most are read
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { landingWriter, scratchHome } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const HOME = scratchHome('turn-log', fs); process.env.HOME = HOME; os.homedir = () => HOME; process.env.CODEX_HOME = path.join(HOME, '.codex');
process.on('exit', () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { } });
const L = require(path.join(REPO, 'src/turn-lines.js')), TURNS = require(path.join(REPO, 'src/server/turn-log.js')), SB = require(path.join(REPO, 'src/server/session-brain.js'));
const W = landingWriter(), MUT = mutantCopies('turn-log', REPO), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const mutant = (rel, edits) => { let s = read(rel); for (const [a, b] of edits) { if (s.split(a).length !== 2) { ok(`ANCHOR (${rel}): ${a.slice(0, 80)}`, false); return null; } s = s.replace(a, b); } return require(MUT.write(rel, s)); };

const C = (n) => `aaaaaaaa-bbbb-4ccc-8ddd-${String(n).padStart(12, '0')}`;
let clock = Date.UTC(2026, 11, 20, 12, 0, 0); const now = () => clock, tick = (ms = 1000) => (clock += ms);
let dirs = 0;
/** a log of its own over a scratch folder; `lines()` what stands on disk */
const world = (o = {}) => {
  const dir = o.dir || path.join(HOME, 'w' + ++dirs); fs.mkdirSync(dir, { recursive: true });
  const log = TURNS.install((o.mod || TURNS).create({ dir, writer: W, now, log: () => { }, sameTeam: (a) => a === C(2), mask: (t) => t.replace(/sk-\w+/g, '***'), ...o }));
  if (o.mod) TURNS.install(log);
  return { dir, log, lines: () => fs.readdirSync(dir).filter((f) => L.FILE_RE.test(f)).sort().flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) };
};
/** what stands on disk as it is written, whatever month the scene's clock has come to */
const rawOf = (w) => fs.readdirSync(w.dir).filter((f) => L.FILE_RE.test(f)).map((f) => fs.readFileSync(path.join(w.dir, f), 'utf8')).join('');
const starts = (w) => { const m = new Map(); for (const l of w.lines()) if (l.sid) m.set(l.t, l); return [...m.values()]; };
const endOf = (w, t) => (w.lines().filter((l) => l.t === t && l.end).pop() || {}).end;
/** who started what conversation `sid` asked at each of `ats` */
const askers = async (w, sid, ats, mode = 'chat') => { const B = await w.log.book(0); return ats.map((ts) => { const p = L.placeRow(B, { sid, ts, mode }); return p.by.kind + (p.why ? ':' + p.why : ''); }); };
const eqs = (n, got, want) => ok(n, JSON.stringify(got) === JSON.stringify(want), got);

/** `n` turns, each carrying on the one before, four requests a turn → the sums, and how many steps the way to the first cause took */
const chain = (P, n) => {
  const B = new P.Book(); let steps = 0; const was = B.carried.bind(B); B.carried = (x) => { steps++; return was(x); }; B.take(P.startLine({ t: 't0', sid: 'l', at: 1000, by: { kind: 'person' } }));
  for (let i = 1; i <= n; i++) { B.take(P.endLine({ t: 't' + (i - 1), at: i * 1000 + 999, end: 'done' })); B.take(P.startLine({ t: 't' + i, sid: 'l', at: i * 1000 + 1000, by: { kind: i % 2 ? 'helper' : 'continue' }, of: 't' + (i - 1) })); }
  const Q = P.sums(B, { by: ['kind'] }); for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) Q.take({ sid: 'l', ts: i * 1000 + 1001 + k, i: 1 });
  return { steps, a: Q.answer() };
};
console.log('— ① the pure rules');
{
  const B = new L.Book(), at = (s) => 1000000 + s * 1000;
  const S = (t, sid, s, by, more = {}) => B.take(L.startLine({ t, sid, at: at(s), by, ...more })), E = (t, s, end = 'done') => B.take(L.endLine({ t, at: at(s), end }));
  S('a', 's', 10, { kind: 'person' }); E('a', 20);
  S('b', 's', 40, { kind: 'member', id: 'm', name: 'M' }, { place: { task: { id: 'B-1' } } }); B.take(L.helperLine({ h: 'h1', t: 'b', at: at(41) })); E('b', 50, 'refused');
  S('c', 's', 60, { kind: 'helper' }, { h: 'h1' }); E('c', 70);
  S('d', 's', 80, { kind: 'continue' }, { of: 'b' }); S('d2', 's', 90, { kind: 'goal' }, { of: 'd' });
  const row = (s, more = {}) => ({ sid: 's', ts: at(s), mode: 'chat', ...more }), who = (r, f) => { const p = L.placeRow(B, r, f); return [p.turn && p.turn.t, p.by.kind, p.by.id, p.limit, p.why]; };
  const eq = (n, got, want) => ok(n, JSON.stringify(got) === JSON.stringify(want), got);
  eq('① a request belongs to the turn that was open at its instant', who(row(15)), ['a', 'person', null, false, null]);
  eq('① …between an end and the next start it is unknown, a gap', who(row(30)), [null, 'unknown', null, false, 'gap']);
  eq('① …before the log began, that is what it says', who(row(5)), [null, 'unknown', null, false, 'before']);
  eq('① …a conversation VibeSpace never ran', who({ sid: 'x', ts: at(45), mode: null }), [null, 'unknown', null, false, 'elsewhere']);
  eq('① a helper\'s end goes to whoever started the turn that launched it', who(row(65)), ['c', 'member', 'm', false, null]);
  eq('① a continue behind a limit goes to the first cause, and is told apart', who(row(85)), ['d', 'member', 'm', true, null]);
  eq('① a goal\'s next round goes on from the goal\'s own turn before it', who(row(95)), ['d2', 'member', 'm', true, null]);
  eq('① a helper\'s request long after its turn is that turn\'s, by its launch', who(row(200, { agent: 'agent-h1' })), ['b', 'member', 'm', false, null]);
  eq('① …one whose launch nobody saw, by its file\'s first request', who(row(200, { agent: 'agent-h9' }), new Map([[L.agentKey({ sid: 's', agent: 'agent-h9' }), at(12)]])), ['a', 'person', null, false, null]);
  {
    // behind a start of the hub a round names no turn: the goal's own turn before it is one, whoever wrote last is not
    const G = new L.Book(), s = (t, n, kind, more = {}) => { G.take(L.startLine({ t, sid: 'g', at: at(n), by: { kind }, ...more })); G.take(L.endLine({ t, at: at(n + 5), end: 'done' })); }, of = (n) => { const p = L.placeRow(G, { sid: 'g', ts: at(n), mode: 'chat' }); return [p.by.kind, p.why]; };
    s('p', 10, 'person', { w: L.GOAL }); s('r1', 20, 'goal'); s('m', 30, 'member'); s('r2', 40, 'goal'); s('u', 50, 'unknown', { w: 'attach' }); s('v', 60, 'unknown');
    eq('① …with no name for it, only a turn of the goal\'s; who wrote in between did not set it', [of(21), of(41)], [['person', null], ['unknown', 'unsaid']]);
    eq('① a turn that was seen and that nobody is known for is «unsaid», a stretch behind a lost bridge a «gap»', [of(61), of(51)], [['unknown', 'unsaid'], ['unknown', 'gap']]);
    const M = new L.Book(); for (const [was, now, n] of [['A', 'X', 10], ['X', 'Y', 20], ['A', 'Z', 40], ['H', 'K', 50], ['K', 'H', 60]]) M.take(L.movedLine({ was, now, at: at(n) }));
    eq('① what a conversation did until its clear goes on with the next one; taken up again it is one of its own; a step taken back is none', [M.memberOf('A', at(5)), M.memberOf('A', at(30)), M.memberOf('A', at(45)), M.memberOf('H', at(1)), M.memberOf('Y', at(1))], ['Y', 'Z', 'A', 'H', 'Y']);
    // 5,000 turns, each begun by the end of what the one before launched: the way to the first cause is walked once
    const { steps, a } = chain(L, 5000); ok('① a chain of 5,000 turns: every request goes to its first cause, in one step a turn', a.total.requests === 20004 && a.by.kind.length === 1 && a.by.kind[0].key === 'person' && a.afterLimit.requests === 4 * 4999 && steps === 5000, { steps, ...a, by: a.by.kind.length });
    const cmd = L.commandIn('<command-message>high</command-message>\n<command-name>/code-review:code-review</command-name>\n<command-args>high  please</command-args>');
    eq('① a command\'s record is that command, a plugin\'s under its long name; words that quote one are none', [cmd, L.sameCommand(cmd, '/code-review high please'), L.sameCommand(cmd, '/code-review'), L.sameCommand(cmd, '/code'), L.sameCommand(cmd, 'code-review high please'), L.commandIn('look: <command-name>/x</command-name>')], [{ name: 'code-review:code-review', args: 'high please' }, 2, 1, 0, 0, null]);
  }
  {
    // the way back alone, as behind a start of the hub: a continue that names no turn, or the last refused one
    const R = new L.Book(), t = (n, s, by, end, more = {}) => { R.take(L.startLine({ t: n, sid: 'r', at: at(s), by, ...more })); R.take(L.endLine({ t: n, at: at(s + 5), end })); }; t('p', 10, { kind: 'member', id: 'm' }, 'refused'); t('q', 20, { kind: 'person' }, 'refused'); t('r', 30, { kind: 'continue' }, 'refused'); t('s', 40, { kind: 'continue' }, 'done', { of: 'q' }); t('u', 50, { kind: 'person' }, 'done'); t('v', 60, { kind: 'continue' }, 'done');
    eq('① …a continue behind a start of the hub: of a row of refused turns the first, and behind one that ran that one', [32, 42, 62].map((s) => { const p = L.placeRow(R, { sid: 'r', ts: at(s), mode: 'chat' }); return p.by.kind; }), ['member', 'member', 'person']);
  }
  ok('① a turn that carries on has the task of its first cause', JSON.stringify(L.placeRow(B, row(85)).task) === '{"id":"B-1"}');
  ok('① a kind outside the closed set is unknown, a name and an id are bounded', L.starter({ kind: 'boss' }).kind === 'unknown' && L.starter({ kind: 'job', name: 'x'.repeat(500) }).name.length === L.NAME_MAX);
  const REASONS = require(path.join(REPO, 'src/spend-authorizer.js')).SPEND_REASONS;
  const kinds = Object.fromEntries(Object.keys(REASONS).map((r) => [r, L.starterOfSend({ reason: r, attended: REASONS[r].attended === true }).kind]));
  ok('① every declared reason of an unasked turn has a starter; a press is the person\'s', Object.entries(kinds).every(([r, k]) => L.KINDS.includes(k) && (REASONS[r].attended !== true || k === 'person')), kinds);
}

// a Claude chat's stream through the hub's own opener
const claude = (sid = C(1), brain = SB) => {
  const s = { mode: 'chat', backend: 'claude', claudeSessionId: sid }; let n = 0; const u = () => `u${sid.slice(-2)}-${++n}`;
  const rec = (o, feed = 'parse') => brain.noteTurnOpener(s, { uuid: u(), ...o }, feed), at = (t) => ({ timestamp: new Date(t).toISOString() });   // `at`: a record's own stamp
  return { s, rec, u, at, asst: (more = {}) => rec({ type: 'assistant', message: { content: [{ type: 'text', text: 'x' }] }, ...more }), init: (more = {}) => rec({ type: 'system', subtype: 'init', session_id: sid, ...more }), user: (content, origin, more = {}) => rec({ type: 'user', ...(origin ? { origin } : {}), message: { content }, ...more }), result: (o = {}) => { tick(); rec({ type: 'result', subtype: 'success', ...o }); tick(); },
    typed: (text, more = {}) => { const id = u(); rec({ type: 'frame_stamp', uuid: undefined, cli_uuid: id }); rec({ type: 'system', subtype: 'init', session_id: sid, user_message_uuids: [id] }); tick(); rec({ type: 'user', uuid: id, message: { content: text }, ...more }); } };
};
const NOTICE = (id) => `<task-notification><task-id>${id}</task-id><status>completed</status></task-notification>`;

/** names with a key across the last letter that is kept: a job's, one far longer, and one that only the program's record tells */
const KEY = 'sk-' + 'aB3d'.repeat(9), longNames = (mod = null) => {
  const w = world({ ...(mod ? { mod } : {}), mask: (t) => t.replace(/sk-\w{36}/g, '***') }), f = claude(C(15));   // (a key is known by its whole length, as the real shapes are)
  for (const [i, name] of ['w'.repeat(65) + ' ' + KEY, 'v'.repeat(390) + ' ' + KEY].entries()) { TURNS.sent(f.s, { by: { kind: 'job', id: 'j' + i, name }, text: 'the job says number ' + i, name: 'x' + i }); f.init(); f.user('the job says number ' + i, { kind: 'peer' }); f.result(); }
  f.init(); f.user('from one no door told of', { kind: 'peer', name: 'u'.repeat(65) + ' ' + KEY }); f.result();
  return w;
};
console.log('— ② a Claude chat');
{
  const w = world(), c = claude();
  c.typed('do it'); c.rec({ type: 'system', subtype: 'task_started', task_id: 'h1' }); c.result();
  TURNS.sent(c.s, { by: { kind: 'agent', id: C(2), name: 'Release lead' }, w: 'peer-message', text: 'Message from session "Release lead": the notes are in', name: 'Release lead' });
  c.init(); c.user('Another Claude session sent a message:\nMessage from session "Release lead":   the notes are in', { kind: 'peer', name: 'Release lead' }); c.result();
  TURNS.sent(c.s, { by: { kind: 'agent', id: C(3), name: 'Stranger sk-abc123' }, w: 'peer-message', text: 'Message from session "Stranger": hello there, a question for you', name: 'Stranger' });
  c.init(); c.user('Message from session "Stranger": hello there, a question for you', { kind: 'peer', name: 'Stranger' }); c.result();
  TURNS.sent(c.s, { by: { kind: 'job', id: 'job-7', name: 'nightly' }, w: 'job-notification', text: '[VibeSpace Background Work] task "nightly" (job-7): done.', name: 'Background Work · nightly' });
  c.init(); c.user('[VibeSpace Background Work] task "nightly" (job-7): done.', { kind: 'peer' }); c.result();
  c.init(); c.user(NOTICE('h1'), { kind: 'task-notification' }); c.result({ is_error: true, api_error_status: 429, result: "You've hit your weekly limit" });
  TURNS.sent(c.s, { by: { kind: 'continue' }, w: 'auto-resume', text: 'continue' });
  c.init(); c.user('continue'); c.result({ subtype: 'error_during_execution', is_error: true });
  c.typed('continue'); c.result(); TURNS.sent(c.s, { by: { kind: 'person' }, typed: true, text: 'continue', msgId: 'p' }); TURNS.sent(c.s, { by: { kind: 'continue' }, w: 'auto-resume', text: 'continue' }); c.init(); c.user('continue'); c.result();   // the same word from both: the stamp tells them apart
  c.init(); c.user('who am I', { kind: 'peer', name: 'Nobody knows' }); c.result();
  c.init(); c.user('words with no sign'); c.result();
  c.init(); c.user('x', { kind: 'cron' });
  const l = starts(w), kind = l.map((x) => [x.by.kind, x.by.id || '-', x.w || '-'].join(' '));
  ok('② person · member, by its id · outside, by its id · job · helper · continue · the same word typed and sent by VibeSpace · a peer no door told of · not known · timer', JSON.stringify(kind) === JSON.stringify(['person - -', `member ${C(2)} peer-message`, `outside ${C(3)} peer-message`, 'job job-7 job-notification', 'helper - -', 'continue - auto-resume', 'person - -', 'continue - auto-resume', 'outside - -', 'unknown - -', 'timer - -']), kind);
  ok('② the helper names the turn that launched it, the continue the turn that was stopped', l[4].of === l[0].t && l[5].of === l[4].t, l.map((x) => x.of || null));
  ok('② the ends: done, refused at a limit, cut by a stop; a turn that runs has none', endOf(w, l[0].t) === 'done' && endOf(w, l[4].t) === 'refused' && endOf(w, l[5].t) === 'cut' && endOf(w, l[10].t) === undefined);
  ok('② a name is kept masked, no words of a message are kept', l[2].by.name === 'Stranger ***' && !rawOf(w).includes('notes are in'), l[2].by.name);
  ok('② label, under and pay are written empty', l.every((x) => 'label' in x && 'under' in x && 'pay' in x && x.label === null && x.under === null && x.pay === null));
  const b = claude(C(4)), stamp = b.u();   // the device's copy of the init first: not recorded, then the parse's own copy says the person
  b.rec({ type: 'frame_stamp', uuid: undefined, cli_uuid: stamp }); const init = { type: 'system', subtype: 'init', uuid: b.u(), session_id: C(4), user_message_uuids: [stamp] };
  SB.noteTurnOpener(b.s, init, 'device'); b.asst(); const before = starts(w).pop(); SB.noteTurnOpener(b.s, init, 'parse'); const after = starts(w).pop();
  ok('② an answer that comes late amends the line of the same turn', before.by.kind === 'unknown' && after.by.kind === 'person' && before.t === after.t && w.lines().filter((x) => x.t === after.t).length === 2, { before, after });
  c.result(); TURNS.gone(b.s);
  ok('② a conversation that ends cuts its turn', endOf(w, after.t) === 'cut');
  // A COMMAND is stamped by nobody, and its record names it: the noted send of that command, a person's or another conversation's
  const e = claude(C(14)), CMD = (name, args = '') => `<command-name>/${name}</command-name>\n            <command-message>${name}</command-message>\n            <command-args>${args}</command-args>`, from = starts(w).length;
  const typed = (text) => TURNS.sent(e.s, { by: { kind: 'person' }, typed: true, text, msgId: e.u() }), runs = (name, args) => { e.init(); e.user(CMD(name, args)); e.result(); };
  typed('/code-review high'); runs('code-review', 'high'); typed('/srv/page is empty, why?'); e.init(); e.user('/srv/page is empty, why?'); e.result();   // (words that begin with a path are stamped by nobody either)
  typed('do this first'); typed('/deploy now'); typed('/deploy later'); e.typed('do this first'); e.result(); runs('deploy', 'later'); runs('deploy', 'now');   // (the person's stamped turn leaves the commands that wait)
  TURNS.sent(e.s, { by: { kind: 'agent', id: C(2), name: 'Release lead' }, w: 'dispatch', text: '/compact', msgId: 'd1' }); runs('compact');
  runs('compact'); typed('/loop 5m look'); runs('compact');
  eqs('② a command a person typed is the person\'s, one a member asked for is that member\'s, one no door told of is nobody\'s, whatever else waits', starts(w).slice(from).map((x) => x.by.kind + (x.by.id ? ' ' + x.by.id : '')), ['person', 'person', 'person', 'person', 'person', `member ${C(2)}`, 'unknown', 'unknown']);
  // A NAME IS MASKED WHOLE, THEN CUT: a key that crosses the last letter kept is still known for one
  const W2 = longNames();
  const waits = L.sender({ kind: 'agent', id: 'x', name: 'w'.repeat(65) + ' ' + KEY }).name;
  ok('② no part of a key in a long name is kept, on no road, and a name that waits stands whole until then', !rawOf(W2).includes('sk-') && starts(W2).every((x) => x.by.name.length <= L.NAME_MAX) && waits.endsWith(KEY), starts(W2).map((x) => x.by.name));
}

const pty = () => { let cb = null; return { onData: (f) => { cb = f; }, say: (...r) => cb(r.map((x) => JSON.stringify(x)).join('\n') + '\n') }; };
const HOOKS = { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), patchSessionMeta: () => Promise.resolve(true), updateSessionTodos() { } };
/** a chat of Codex, or of an ACP program, over the hub's own reader; `late(msg)`: does this record come out of a backlog? */
const CODEX = require(path.join(REPO, 'src/server/stdout/codex-events.js')), ACP = require(path.join(REPO, 'src/server/stdout/acp-events.js'));
const LATE = (m) => clock - Date.parse(m.timestamp || m.ts) > 120e3;
const codex = (sid, mod = CODEX) => {
  const s = { mode: 'chat', backend: 'codex', backendSessionId: sid, buffer: '' }, R = mod.create({ engine: { recordIsLate: (_, m) => LATE(m) }, deliverRef: {}, permissionRulesRef: {} }); let p; const attach = () => { p = pty(); R.attach(s, 'x', p, HOOKS); }; attach();
  const out = (type, payload, at) => { if (at === undefined) tick(); p.say({ timestamp: new Date(at === undefined ? clock : at).toISOString(), type, payload }); }, ev = (payload, at) => out('event_msg', payload, at);
  const c = { s, attach, ev, item: (payload, at) => out('response_item', payload, at), begins: (id, mid, at) => { ev({ type: 'task_started', turn_id: id }, at); if (mid) ev({ type: 'user_turn', msg_id: mid, turn_id: id, began: true }, at); }, ends: (id, at, type = 'task_complete', more = {}) => ev({ type, turn_id: id, ...more }, at) };
  return { ...c, turn: (id, mid, end = 'task_complete', more = {}) => { c.begins(id, mid); if (more.between) more.between(); c.ends(id, undefined, end, more.end); } };
};
const acp = (sid, backend = 'opencode', mod = ACP) => {
  const s = { mode: 'chat', backend, backendSessionId: sid, buffer: '' }, R = mod.create({ engine: { recordIsLate: (_, m) => LATE(m) }, noteHarnessModels() { }, deliverRef: {}, permissionRulesRef: {} }); let q; const attach = () => { q = pty(); R.attach(s, 'a', q, HOOKS); }; attach();
  return { s, attach, say: (o, at) => { if (at === undefined) tick(); q.say({ type: 'acp', ts: new Date(at === undefined ? clock : at).toISOString(), ...o }); } };
};
/** the page's real door (src/ws-handler.js) over a stand-in socket: what a page says of session `x` */
const doorOf = (s) => {
  const on = {}, h = {}, stub = () => { }, buffers = path.join(HOME, 'door', 'buffers'), wss = { _heartbeatTimer: true, clients: new Set(), on: (e, f) => { on[e] = f; } }, has = { path, fs, os, hosts: null, telemetry: { record: stub }, activeSessionsPayload: () => [], serverNotice: stub, activeSessions: new Map([['x', s]]), WS_OPEN: 1, BUFFERS_DIR: buffers, SOCKETS_DIR: buffers, readLayouts: () => ({}), writeLayouts: stub, readSessionMeta: () => null, writeSessionMeta: stub, broadcastActiveSessions: stub, broadcastToSession: stub, refreshWebuiPids: stub, sendUserInput: null };
  fs.mkdirSync(buffers, { recursive: true }); require(path.join(REPO, 'src/ws-handler.js')).registerWsHandler(wss, new Proxy(has, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) }));
  s.pty = { write() { } }; const sock = { readyState: 1, bufferedAmount: 0, send: stub, on: (e, f) => { h[e] = f; }, ping: stub, terminate: stub, close: stub }; wss.clients.add(sock); on.connection(sock);
  return (msg) => h.message(JSON.stringify({ sessionId: 'x', ...msg }));
};
const person = (s, msgId, text = 'a') => TURNS.sent(s, { by: { kind: 'person' }, typed: true, text, msgId }), lead = (s, more) => TURNS.sent(s, { by: { kind: 'agent', id: C(2), name: 'Release lead' }, w: 'peer-message', ...more });
const X = (n) => `01a072a3-0d70-78c3-9a90-a69a61e1${n}`;

/** a job's turn, a goal the person sets at the page's door, a member's turn between its rounds → who the goal's two rounds go to */
const goalFor = async (mod = null) => {
  const w = world(mod ? { mod } : {}), g = codex(X(4469)), at = []; TURNS.sent(g.s, { by: { kind: 'job', id: 'j', name: 'n' }, text: 'done', msgId: 'q1' }); g.turn('g1', 'q1'); doorOf(g.s)({ type: 'set-goal', goal: 'x' });
  g.turn('g2', null); at.push(clock - 1); lead(g.s, { text: 'and this', msgId: 'q2' }); g.turn('g3', 'q2'); g.turn('g4', null); at.push(clock - 1); return askers(w, X(4469), at);
};
console.log('— ③ Codex and the ACP programs');
{
  const w = world(), id = X(4465), { s, turn, item, ev, begins, ends } = codex(id);
  person(s, 'm1'); turn('t1', 'm1');
  // two wait at once: the second was sent first by its frame's id
  person(s, 'm2', 'b'); lead(s, { text: 'Message from session "Release lead": go', name: 'Release lead' });
  item({ type: 'message', role: 'user', content: [{ type: 'input_text', text: 'Message from session "Release lead": go' }], webui_peer: { name: 'Release lead' }, webui_queue_id: 'peer-1-1' });
  turn('t2', 'peer-1-1'); turn('t3', 'm2');
  // an idle peer: the wrapper's record of it comes behind the word for its turn
  TURNS.sent(s, { by: { kind: 'job', id: 'job-9', name: 'build' }, w: 'job-notification', text: 'the build is done, all of it', name: 'Background Work · build' });
  turn('t4', 'peer-1-2', 'turn_aborted', { between: () => item({ type: 'message', role: 'user', content: [{ type: 'input_text', text: 'the build is done, all of it' }], webui_peer: { name: 'Background Work · build' }, webui_queue_id: 'peer-1-2' }) });
  turn('t6', null); person(s, 'm9', 'c'); turn('t7', 'm9', 'task_failed', { end: { codexErrorInfo: 'usageLimitExceeded' } });
  const n = starts(w).length; ev({ type: 'task_started', turn_id: 't1' }, clock - 3600e3); ev({ type: 'task_complete', turn_id: 't1' }, clock - 3500e3);   // (a backlog that brings again what was told)
  const l = starts(w), got = l.map((x) => `${x.by.kind} ${x.by.id || '-'} ${endOf(w, x.t)}`);
  eqs('③ each Codex turn by the message it began with, one nobody can explain; a backlog\'s record of what was told begins and ends nothing', [...got, l.length - n], ['person - done', `member ${C(2)} done`, 'person - done', 'job job-9 cut', 'unknown - done', 'person - refused', 0]);
  ok('③ its instants are the program\'s own', l[0].at < l[1].at && l.every((x) => x.sid === id));
  // A SEND THAT WAITS BEGINS NOTHING: VibeSpace's reminder runs, the person writes meanwhile, then takes one back
  const m = () => starts(w).slice(l.length).map((x) => [x.by.kind, x.w].filter(Boolean).join(' ')), a = l.length;
  person(s, 'old', 'typed before it, and taken back'); begins('r1', null); person(s, 'm20', 'and the other page'); ev({ type: 'reminder_turn', turn_id: 'r1' }); ends('r1'); turn('t8', 'm20');
  ev({ type: 'reminder_turn', turn_id: 'r2' }); begins('r2', null); ends('r2');   // (its word may come before its begin)
  begins('t9', null); person(s, 'st', 'a word into the turn'); ev({ type: 'user_turn', msg_id: 'st', turn_id: 't9', began: false }); ends('t9');
  person(s, 'cm', '/compact'); begins('t10', null); ev({ type: 'task_failed', error: 'an error in the middle' }); ev({ type: 'user_turn', msg_id: 'cm', turn_id: 't10', began: false }); ends('t10');
  eqs('③ VibeSpace\'s reminder is VibeSpace\'s, whatever waits or was taken back; a word into a running turn did not begin it; a typed /compact did', m(), ['hub stop-nudge', 'person', 'hub stop-nudge', 'unknown', 'person']);
  ok('③ …and a failure that names no turn ends none', endOf(w, starts(w).at(-1).t) === 'done');

  // A GOAL AND A REVIEW, through the page's own door
  const g = codex(X(4466)), says = doorOf(g.s), k = () => starts(w).filter((x) => x.sid === X(4466)), T = {};
  TURNS.sent(g.s, { by: { kind: 'job', id: 'job-9', name: 'nightly' }, text: 'done', msgId: 'q1' }); g.turn('g1', 'q1');
  says({ type: 'set-goal', goal: 'rebuild the page' }); g.begins('g2', null); g.item({ type: 'reasoning' }); const early = k().at(-1); g.ends('g2'); T.r2 = clock; g.turn('g3', null);
  lead(g.s, { text: 'and this', msgId: 'q2' }); g.turn('g4', 'q2'); person(g.s, 'q3', 'taken back again'); g.turn('g5', null); T.r5 = clock;   // a member writes in between; the goal goes on by itself, and nothing that waits is it
  says({ type: 'set-goal', goal: null }); g.turn('g6', null);
  g.begins('g7', null); g.ev({ type: 'goal_updated', goal: { objective: 'my own', status: 'active' } }); g.ends('g7'); g.turn('g8', null); g.ev({ type: 'goal_cleared' });
  says({ type: 'review-start', target: { type: 'uncommittedChanges' } }); g.begins('g9', null); g.ev({ type: 'review_started', delivery: 'inline' }); g.ends('g9');
  says({ type: 'review-start', target: { type: 'uncommittedChanges' } }); g.ev({ type: 'review_started', delivery: 'inline' }); g.begins('g10', null); g.ends('g10');
  says({ type: 'review-start', target: { type: 'uncommittedChanges' } }); g.ev({ type: 'review_started', delivery: 'detached' }); g.turn('g11', null);
  const r = k(), nth = (t) => r.findIndex((x) => x.t === t) + 1;
  eqs('③ a goal the person set is the person\'s from its first round, not whoever\'s ran before; its rounds go on from its own turns; one the agent set goes on from the turn it set it in; a review is the person\'s, one in a conversation of its own is no turn here', r.map((x) => [x.by.kind, x.w, nth(x.of) || null].filter(Boolean).join(' ')), ['job', 'person goal', 'goal 2', 'member peer-message', 'goal 3', 'unknown', 'unknown', 'goal 7', 'person review', 'person review', 'unknown']);
  ok('③ …told as its program begins to answer, not at the round\'s end', early.t === r[1].t && early.by.kind === 'person');
  eqs('③ …and so the sums', await askers(w, X(4466), [T.r2 - 1, T.r5 - 1]), ['person', 'person']);
  says({ type: 'set-goal', action: 'resume' }); g.turn('g12', null); ok('③ …a goal taken up again by hand too', k().at(-1).by.kind === 'person' && k().at(-1).w === L.GOAL);
  const old = codex(X(4467)); old.s._goal = 'x'; person(old.s, 'z1'); old.turn('o1', null); ok('③ a wrapper that never says which message a turn began with: a message that waits may be it, so its turn is no goal\'s round, and is not known', starts(w).at(-1).by.kind === 'unknown');
  const cl = claude(C(16)), sets = doorOf(cl.s); sets({ type: 'set-goal', goal: 'all green' }); cl.init(); cl.user('<command-name>/goal</command-name>\n<command-message>goal</command-message>\n<command-args>all green</command-args>'); cl.result(); cl.init(); cl.asst(); cl.result();
  const cg = starts(w).slice(-2); ok('③ …and in a Claude chat: the turn of its /goal is the person\'s, a round with no words goes on from it', cg[0].by.kind === 'person' && cg[0].w === L.GOAL && cg[1].by.kind === 'goal' && cg[1].of === cg[0].t, cg);

  const A = acp('ses_1'), P = { kind: 'peer', name: 'Release lead' };
  person(A.s, 'p1', 'hi'); A.say({ kind: 'prompt_start', promptId: 1, begunBy: 'p1' }); A.say({ kind: 'prompt_end', promptId: 1, stopReason: 'end_turn' });
  person(A.s, 'p2', 'hi'); TURNS.sent(A.s, { by: { kind: 'job', id: 'j', name: 'j' }, text: 'other', msgId: 'p3' }); A.say({ kind: 'prompt_start', promptId: 2, begunBy: 'p3' }); A.say({ kind: 'prompt_end', promptId: 2, stopReason: 'cancelled' });
  lead(A.s, { text: 'words of the lead', name: 'Release lead' }); A.say({ kind: 'user', msgId: '', frame: 'frame-1', content: [{ type: 'text', text: 'words of the lead' }], peer: P }); A.say({ kind: 'prompt_start', promptId: 3, begunBy: 'frame-1' });
  A.say({ kind: 'prompt_start', promptId: 4, begunBy: 'reminder' }); A.say({ kind: 'prompt_end', promptId: 9, stopReason: 'cancelled' }); A.say({ kind: 'prompt_end', promptId: 4, stopReason: 'end_turn' }); A.say({ kind: 'prompt_start', promptId: 5 }); A.say({ kind: 'prompt_end', promptId: 5, stopReason: 'end_turn' });
  const al = starts(w).filter((x) => x.sid === 'ses_1').map((x) => `${x.by.kind} ${endOf(w, x.t)}`);
  eqs('③ an ACP program: by its wrapper\'s word, a member by the frame\'s own id, a turn its program left without an end; the end of a prompt that never ran ends nothing; an older wrapper says nothing, and is not guessed for', al, ['person done', 'job cut', 'member cut', 'hub done', 'unknown done']);
  const src = (f) => read('data/bin/' + f); ok('③ …and both wrappers say it', src('acp-wrapper.js').includes("begunBy: opts.nudge ? 'reminder' : opts.msgId || opts.frame || null") && src('agy-wrapper.js').includes("...(opts.nudge ? { begunBy: 'reminder' } : {})"));
}

console.log('— ③b lines that come late, and a clock that is off');
/** an hour of silence inside a person's turn; meanwhile that turn ended, a member's ran, then a job's. Then all of it at once. → who asked at five moments, for each program */
const backlogs = async ({ back = false, mod = null, brain = SB, readers = {} } = {}) => {
  const w = world(mod ? { mod } : {}), out = {}, S = 'Message from session "Release lead": the large piece';
  const moments = (t0) => [20, 50, 700, 1500, 2500].map((x) => t0 + x * 1e3), sleep = (attach) => { tick(3600e3); if (back) attach(); };
  { const c = claude(C(17), brain), t0 = clock, at = (x) => c.at(t0 + x * 1e3); c.typed('go', at(0)); c.asst(at(20)); lead(c.s, { text: S, name: 'Release lead' });
    sleep(() => brain.noteTurnAttach(c.s)); c.asst(at(60)); c.rec({ type: 'result', subtype: 'success' });
    c.init(); c.user(S, { kind: 'peer', name: 'Release lead' }, at(600)); c.asst(at(1500)); c.rec({ type: 'result', subtype: 'success' });
    c.init(); c.user('[VibeSpace Background Work] task "nightly" (job-7): done.', { kind: 'peer' }, at(2000)); c.asst(at(2500)); c.rec({ type: 'result', subtype: 'success' }); out.claude = await askers(w, C(17), moments(t0)); }
  { const c = codex(X(4468), readers.codex), t0 = clock, at = (x) => t0 + x * 1e3; person(c.s, 'm1'); c.begins('t1', 'm1', at(0)); c.item({ type: 'reasoning' }, at(20)); lead(c.s, { text: 'x', msgId: 'q2' }); TURNS.sent(c.s, { by: { kind: 'job', id: 'j', name: 'n' }, text: 'y', msgId: 'q3' });
    sleep(c.attach); c.item({ type: 'reasoning' }, at(50)); c.ends('t1', at(60)); c.begins('t2', 'q2', at(600)); c.ends('t2', at(1600)); c.begins('t3', 'q3', at(1600)); c.ends('t3', at(2500)); out.codex = await askers(w, X(4468), moments(t0)); }
  { const a = acp('ses_2', 'opencode', readers.acp), t0 = clock, at = (x) => t0 + x * 1e3; person(a.s, 'm1'); a.say({ kind: 'prompt_start', promptId: 1, begunBy: 'm1' }, at(0)); a.say({ kind: 'update', update: {} }, at(20)); lead(a.s, { text: 'x', msgId: 'q2' }); TURNS.sent(a.s, { by: { kind: 'job', id: 'j', name: 'n' }, text: 'y', msgId: 'q3' });
    sleep(a.attach); a.say({ kind: 'update', update: {} }, at(50)); a.say({ kind: 'prompt_end', promptId: 1, stopReason: 'end_turn' }, at(60)); a.say({ kind: 'prompt_start', promptId: 2, begunBy: 'q2' }, at(600)); a.say({ kind: 'prompt_end', promptId: 2, stopReason: 'end_turn' }, at(1500)); a.say({ kind: 'prompt_start', promptId: 3, begunBy: 'q3' }, at(2000)); a.say({ kind: 'prompt_end', promptId: 3, stopReason: 'end_turn' }, at(2500)); out.acp = await askers(w, 'ses_2', moments(t0)); }
  return out;
};
/** a paired computer whose clock is `off` ms behind: turns of a minute, a person's and a member's in turn, and one of a command that stamps nothing → how many of the requests stand under who asked them */
const skewed = async (off, mod = null) => {
  const w = world(mod ? { mod } : {}), c = claude(C(18)), rows = [], at = () => c.at(clock - off), S = 'Message from session "Release lead": piece number ';
  const work = (who) => { for (let i = 0; i < 6; i++) { tick(10e3); c.asst(at()); rows.push([clock - off, who]); } c.rec({ type: 'result', subtype: 'success' }); tick(2e3); };
  for (let k = 0; k < 4; k++) { c.typed('go on ' + k, at()); work('person'); if (k === 1) { c.init(); c.rec({ type: 'result', subtype: 'success' }); tick(2e3); } lead(c.s, { text: S + k, name: 'Release lead' }); c.init(); c.user(S + k, { kind: 'peer', name: 'Release lead' }, at()); work('member'); }
  const got = await askers(w, C(18), rows.map(([ts]) => ts)); return [got.filter((g, i) => g === rows[i][1]).length, rows.length];
};
{
  const each = (v) => ({ claude: v, codex: v, acp: v });
  eqs('③b a sleep of an hour inside a person\'s turn, then its lines at once: each request stands under who asked it, for each program', await backlogs(), each(['person', 'person', 'member', 'member', 'job']));
  eqs('③b …and where the bridge died and is there again: not known from the last thing that was heard to the next opening, then known', await backlogs({ back: true }), each(['person', 'unknown:gap', 'member', 'member', 'job']));
  eqs('③b a clock a minute and a half behind, and one as much ahead: every request stands under who asked it', [await skewed(90e3), await skewed(-90e3)], [[48, 48], [48, 48]]);
}

console.log('— ③c whose the hours are');
const LIMIT = { is_error: true, api_error_status: 429, result: "You've hit your weekly limit" }, REVIEW = { type: 'review-start', target: { type: 'uncommittedChanges' } }, whoAre = (w, sid) => { const l = starts(w).filter((x) => x.sid === sid), nth = (t) => l.findIndex((x) => x.t === t) + 1; return l.map((x) => [x.by.kind, x.by.id ? x.by.id.slice(-1) : null, x.of ? `<${nth(x.of)}` : null].filter(Boolean).join(' ')); };
/** a piece is stopped by the limit, somebody else's words behind it are refused too, then it goes on */
const goesOn = (mod = null) => {
  const w = world(mod ? { mod } : {}), c = claude(C(21)), says = (id, text) => { TURNS.sent(c.s, { by: { kind: 'agent', id: C(id), name: 'N' + id }, w: 'peer-message', text, name: 'N' + id }); c.init(); c.user(text, { kind: 'peer', name: 'N' + id }); }, on = () => { TURNS.sent(c.s, { by: { kind: 'continue' }, w: 'auto-resume', text: 'continue' }); c.init(); c.user('continue'); };
  says(2, 'rebuild the whole page, all of it'); c.result(LIMIT); c.typed('what is wrong?'); c.result(LIMIT); on(); c.result(LIMIT); on(); c.result();
  c.typed('my own piece now'); c.result(LIMIT); says(3, 'a word from another conversation'); c.result(LIMIT); on(); c.result();
  says(2, 'one more'); c.result(LIMIT); c.typed('go on yourself'); c.result(); on(); c.result(); return whoAre(w, C(21));
};
/** a goal, and a review, that never began a turn; then a member's turn in which the agent sets a goal itself, or a review that is typed */
const neverBegan = (mod = null, reader = CODEX) => {
  const w = world(mod ? { mod } : {}), out = {}; let n = 0;
  for (const [name, ends] of Object.entries({ cleared: (g, says) => says({ type: 'set-goal', goal: null }), 'cleared inside a turn': (g, says) => says({ type: 'set-goal', goal: null }), 'refused by its program': (g) => g.ev({ type: 'goal_cleared', unchanged: true }), 'reached in the turn it was set into': (g) => g.ev({ type: 'goal_cleared' }), 'not set over one that runs': (g) => g.ev({ type: 'goal_updated', unchanged: true, goal: { objective: 'its own', status: 'active' } }) })) {
    const id = X(4480 + n++), g = codex(id, reader), says = doorOf(g.s), into = name.includes('turn'), over = name.includes('over'); lead(g.s, { text: 'a piece', msgId: over ? 'q0' : 'q1' }); if (over) { g.begins('o', 'q0'); g.ev({ type: 'goal_updated', goal: { objective: 'its own', status: 'active' } }); g.ends('o'); } if (into) g.begins('a', 'q1'); says({ type: 'set-goal', goal: 'x' }); ends(g, says); if (name.includes('inside')) g.ev({ type: 'goal_updated', goal: { objective: 'its own', status: 'active' } }); if (into) g.ends('a');
    if (!name.includes('inside') && !over) { lead(g.s, { text: 'another', msgId: 'q2' }); g.begins('b', into ? 'q2' : 'q1'); g.ev({ type: 'goal_updated', goal: { objective: 'its own', status: 'active' } }); g.ends('b'); } g.turn('c', null); out[name] = whoAre(w, id).at(-1).split(' ')[0];
  }
  for (const [name, says1] of Object.entries({ 'was not started': { type: 'wrapper_says', code: 'review-not-started', why: 'mode' }, 'runs elsewhere': { type: 'review_started', delivery: 'detached' }, 'nobody said': null })) {
    const id = X(4490 + n++), g = codex(id, reader); doorOf(g.s)(REVIEW); if (says1) g.ev(says1); person(g.s, 'rv', '/review'); g.begins('a', null); g.ev({ type: 'user_turn', msg_id: 'rv', turn_id: 'a', began: false }); g.ev({ type: 'review_started', delivery: 'inline' }); g.ends('a'); g.begins('b', null); g.ev({ type: 'user_turn', msg_id: null }); lead(g.s, { text: 'the next piece', msgId: 'q9' }); g.ev({ type: 'user_turn', msg_id: 'q9', turn_id: 'b', began: true }); g.ends('b'); out['a review that ' + name] = whoAre(w, id).map((x) => x.split(' ')[0]).join();
  }
  return out;
};
/** two mentions in one group in the same minute, whose first 160 letters are the same; and one that is longer than what is kept of a record */
const alike = (mod = null) => {
  const w = world(mod ? { mod } : {}), c = claude(C(23)), head = `Group messages (vibespace-msg): "${'the people who build the harbour '.repeat(4)}" (g-0a1b2c3d), 2 new since your last report, told now: [12-31T20:54Z]`;
  const texts = [[2, `${head} Release lead: please look at the page`], [3, `${head} Pictures: the crane is oiled`], [2, `${'z '.repeat(13000)}the end of it`]]; for (const [id, text] of texts) TURNS.sent(c.s, { by: { kind: 'agent', id: C(id), name: 'N' + id }, w: 'group-mention', text, name: 'N' + id });
  for (const [, text] of texts) { c.init(); c.user(text, { kind: 'peer' }); c.result(); } return whoAre(w, C(23));
};
/** a member's turn runs; the person writes into it, a job's word goes into it, another one's post does not go; and behind it one that opens a turn of its own */
const writesIn = async (mod = null) => {
  const w = world(mod ? { mod } : {}), c = claude(C(24)), T0 = clock; lead(c.s, { text: 'a piece of some hours' }); c.init(); c.user('a piece of some hours', { kind: 'peer' }); tick(60e3);
  TURNS.sent(c.s, { by: { kind: 'person' }, typed: true, text: 'look at the left side too', msgId: 'm1', rides: true }); const t1 = clock; tick(60e3); TURNS.sent(c.s, { by: { kind: 'job', id: 'job-7', name: 'nightly' }, w: 'job-notification', text: 'nightly is done', joins: true }); const t2 = clock, back = TURNS.sent(c.s, { by: { kind: 'job', id: 'job-8', name: 'x' }, text: 'never arrives', joins: true }); back();
  const open = (await w.log.book(0)).turns.values().next().value.joined.length; tick(20e3); c.asst(); const early = w.lines().filter((x) => x.joined).length; tick(3600e3); c.asst(); c.result(); TURNS.sent(c.s, { by: { kind: 'job', id: 'job-9', name: 'y' }, text: 'the next word of a job', joins: true }); c.init(); c.user('the next word of a job', { kind: 'peer' }); c.result();
  const g = codex(X(4499)); lead(g.s, { text: 'to codex', msgId: 'q1' }); g.begins('a', 'q1'); person(g.s, 'm2', 'waits behind it'); g.ev({ type: 'user_turn', msg_id: 'm2', turn_id: 'a', began: false }); TURNS.sent(g.s, { by: { kind: 'person' }, typed: true, text: 'steered', msgId: 'm3', rides: true }); g.ev({ type: 'user_turn', msg_id: 'm3', turn_id: 'a', began: false }); g.ends('a');
  const B = await w.log.book(0), S = L.sums(B, { by: ['starter', 'turn'] }); for (const ts of [T0 + 30e3, t2 + 1800e3]) S.take({ sid: C(24), ts, i: 1, mode: 'chat' }); const a = S.answer(), row = a.by.turn[0];
  return { who: whoAre(w, C(24)), asks: a.by.starter.map((r) => [r.kind, r.requests]), under: (row.joined || []).map((j) => [j.by.kind, j.by.id, j.w, j.at === t1 ? 1 : j.at === t2 ? 2 : j.at]), open, early, codex: starts(w).filter((x) => x.sid === X(4499)).map((x) => (B.turns.get(x.t).joined || []).map((j) => j.by.kind)), words: rawOf(w).includes('left side') };
};
{
  eqs('③c a continue takes up the piece that the limit stopped, whoever was refused behind it, and where somebody worked in between it goes on from there', goesOn(), ['member 2', 'person', 'continue <1', 'continue <1', 'person', 'outside 3', 'continue <5', 'member 2', 'person', 'continue <9']);
  const nb = neverBegan(); eqs('③c a goal or a review that never began a turn leaves nothing behind: the next one is of whoever asked for it', nb, { cleared: 'goal', 'cleared inside a turn': 'goal', 'refused by its program': 'goal', 'reached in the turn it was set into': 'goal', 'not set over one that runs': 'goal', 'a review that was not started': 'person,member', 'a review that runs elsewhere': 'person,member', 'a review that nobody said': 'person,member' });
  eqs('③c two senders whose words begin with the same 160 letters are two, and a very long message is known by its end', alike(), ['member 2', 'outside 3', 'member 2']);
  const j = await writesIn(); eqs('③c who writes into a running turn stands under it, with the time and the reason, and pays nothing for it; a post that did not go does not, nor one that opened a turn', [j.who, j.asks, j.under], [['member 2', 'job 9'], [['member', 2]], [['person', null, null, 1], ['job', 'job-7', 'job-notification', 2]]]);
  ok('③c …it is known while the turn runs, written ten seconds later and not at its end, once for each, and none of its words are kept', j.open === 2 && j.early === 2 && JSON.stringify(j.codex) === '[["person","person"]]' && !j.words, j);
}
console.log('— ④ the ladder: who a delivery is from');
const ladder = (over = {}) => {
  const dataDir = fs.mkdtempSync(path.join(HOME, 'd-')), CX = '01a072a3-0d70-78c3-9a90-a69a61e14466'; for (const d of ['session-buffers', 'sockets']) fs.mkdirSync(path.join(dataDir, d));
  fs.writeFileSync(path.join(dataDir, 'session-buffers', 'wx.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: 'codex', threadId: CX, caps: { peerMessage: true, inputQueue: true, queueVerbs: require(path.join(REPO, 'src/backend-caps.js')).capsOf('codex').inputModes.queueVerbs.slice() } }));
  const cx = { backend: 'codex', mode: 'chat', backendSessionId: CX, name: 'Cx', host: null, socketPath: path.join(dataDir, 'sockets', 'cw-wx'), _isStreaming: false, pty: { write() { } } }, cl = claude(C(5));
  const D = (over.mod || require(path.join(REPO, 'src/server/conversation-deliver.js'))).create({ dataDir, peerMsg: { findPeer: (cid) => (cid === C(5) ? { pid: process.pid, socketPath: '/x', name: 'Cl' } : null), postToPeer: async () => ({ ok: over.fails !== true, ...(over.fails ? { reason: 'refused' } : {}) }), postChannelEvent: async () => ({ ok: false }) }, getHosts: () => null, getConvIndex: () => null, serverSetting: () => false, activeSessions: new Map([['wx', cx], ['wc', cl.s]]), emitPeerCard: () => true, authorizeSpend: () => ({ ok: true, identity: { key: 'a' }, hold: { id: 'h' } }), noteSpend() { }, releaseSpend() { }, log() { } });
  return { D, cx, cl, CX };
};
{
  const w = world(), { D, cl } = ladder(), go = async (text, opts) => { const r = await D.deliverToConversation(C(5), text, opts); const said = opts.kind === 'notification' ? require(path.join(REPO, 'src/notification-senders.js')).vibespaceNoticeText(text) : text; cl.init(); cl.user('Another Claude session sent a message:\n' + said, { kind: 'peer', name: opts.said }); cl.result(); return r; };
  const r = await go('Message from session "Release lead" (via vibespace-msg): start on the page now', { fromName: 'Release lead', spendReason: 'peer-message', by: 'agent:' + C(2) });
  await go('[VibeSpace Background Work] task "nightly" (job-7): done.', { kind: 'notification', fromName: 'Background Work · nightly', spendReason: 'job-notification', starter: { kind: 'job', id: 'job-7', name: 'nightly' } });
  await go('[VibeSpace Background Work] «every morning» is due, says the schedule', { kind: 'notification', fromName: 'Background Work · every morning', spendReason: 'job-notification', starter: { kind: 'timer', id: 'job-8', name: 'every morning' } });
  await go('a message came in the connected channel, here it is', { kind: 'notification', fromName: 'Channels · ops', spendReason: 'channel-message', channel: { adapterId: 'lark', convId: 'oc_1', name: 'ops' } });
  await go('you hand the browser back and the agent goes on now', { kind: 'notification', fromName: 'VibeSpace', spendReason: 'browser-handback' });
  await go('VibeSpace says something of its own accord here', { kind: 'notification', fromName: 'VibeSpace', spendReason: 'browser-handback-idle' });
  const l = starts(w).map((x) => `${x.by.kind} ${x.by.id || '-'}`);
  ok('④ through the inbox of a Claude chat: a member by its id, a job, a schedule, a channel, a press (the person), VibeSpace itself', r.ok === true && JSON.stringify(l) === JSON.stringify([`member ${C(2)}`, 'job job-7', 'timer job-8', 'outside channel:lark/oc_1', 'person -', 'hub -']), l);
  const f = ladder({ fails: true }), before = starts(w).length;
  await f.D.deliverToConversation(C(5), 'never arrives, the socket refused it, so it is nobody\'s turn', { fromName: 'Release lead', spendReason: 'peer-message', by: 'agent:' + C(2) });
  f.cl.init(); f.cl.user('never arrives, the socket refused it, so it is nobody\'s turn'); f.cl.result();
  ok('④ a post that did not go is no cause', starts(w).slice(before)[0].by.kind === 'unknown', starts(w).slice(before));
  // Codex: the frame goes through the wrapper, and one that rides a running turn opens none
  const x = ladder(); await x.D.deliverToConversation(x.CX, 'Message from session "Release lead": to codex', { fromName: 'Release lead', spendReason: 'peer-message', by: 'agent:' + C(2) });
  const runs = (id, text) => { TURNS.opened(x.cx, {}); TURNS.names(x.cx, id, { name: null, text }); TURNS.carried(x.cx, id); TURNS.ended(x.cx, 'done'); };   // (as the reader tells it: whose words that id is, and that the turn began with it)
  runs('peer-1', 'Message from session "Release lead": to codex');
  x.cx._isStreaming = true; await x.D.deliverToConversation(x.CX, 'steered in', { kind: 'notification', fromName: 'Background Work · n', spendReason: 'job-notification', starter: { kind: 'job', id: 'j', name: 'n' } }); x.cx._isStreaming = false;
  TURNS.opened(x.cx, {}); TURNS.ended(x.cx, 'done');
  const xl = starts(w).filter((y) => y.sid === x.CX).map((y) => `${y.by.kind} ${y.by.id || '-'}`);
  ok('④ …through a Codex wrapper too; a notice that rode the running turn is not taken for the next one\'s cause', JSON.stringify(xl) === JSON.stringify([`member ${C(2)}`, 'unknown -']), xl);
  { const c = ladder(); c.cl.typed('a long piece'); await c.D.deliverToConversation(C(5), 'Message from session "Release lead": while you are at it', { fromName: 'Release lead', spendReason: 'peer-message', by: 'agent:' + C(2) }); c.cl.result(); const B = await w.log.book(0), t = [...B.turns.values()].at(-1); eqs('④ …and what is posted into a Claude chat that is in a turn stands under that turn', [t.by.kind, (t.joined || []).map((q) => [q.by.kind, q.by.id, q.w])], ['person', [['member', C(2), 'peer-message']]]); }
  // words that waited keep whose they are
  x.D.stashFor(C(9), { source: 'agent', kind: 'peer', fromName: 'Release lead', starter: { kind: 'agent', id: C(2), name: 'Release lead', more: 1 }, text: 'later' });
  await f.D.deliverToConversation(C(5), 'the channel said this, a person pressed Deliver', { kind: 'notification', fromName: 'Channels · ops', spendReason: 'held-deliver', channel: { adapterId: 'lark', convId: 'oc_1', name: 'ops' } });
  f.D.stashFor(C(5), { source: 'channel', kind: 'notification', fromName: 'Channels · ops', text: 'the channel said this, a person pressed Deliver' });
  ok('④ …and a channel\'s, whose delivery failed after a person\'s press, are the channel\'s', (f.D.stashPeek(C(5)).at(-1).starter || {}).id === 'channel:lark/oc_1', f.D.stashPeek(C(5)));
  ok('④ words that wait for a conversation keep whose they are', JSON.stringify(x.D.stashPeek(C(9))[0].starter) === JSON.stringify({ kind: 'agent', id: C(2), name: 'Release lead' }), x.D.stashPeek(C(9))[0]);
}

console.log('— ⑤ a hub that starts');
const restart = async (mod = TURNS, pure = null) => {
  const w = world({ mod }), c = claude(C(6)); c.typed('long work'); tick(60e3); const t0 = clock;
  const o = claude(C(7)); const lastSeen = clock; o.typed('another'); tick(5e3);   // killed here: no word of it
  tick(600e3); const w2 = world({ dir: w.dir, mod }), t1 = clock;                    // …ten minutes later; meanwhile that conversation ended its turn and began another
  const c2 = claude(C(6)); SB.noteTurnAttach(c2.s); tick(30e3); c2.result(); tick(5e3); c2.typed('back again'); const next = clock; tick(2e3);
  const B = await w2.log.book(t0 - 1), at = (ts) => L.placeRow(B, { sid: C(6), ts, mode: 'chat' });
  return { before: at(lastSeen - 1).by.kind, inside: at(t0 + 300e3), after: at(t1 + 10e3), next: at(next).by.kind, stopped: w2.log };
};
{
  const r = await restart();
  ok('⑤ up to the last moment the log saw, the turn is known; from there to the next opening it is unknown; then known again', r.before === 'person' && r.inside.why === 'gap' && r.after.why === 'gap' && r.next === 'person', { ...r, stopped: undefined });
  const w = world(), c = claude(C(8)); c.typed('x'); tick(9e3); w.log.stop(); const down = clock; tick(100e3); const w2 = world({ dir: w.dir }), B = await w2.log.book(0);
  // the computer lost its power in the middle of a line: the next hub's own begins behind it, so the gap is known
  const torn = async (mod = TURNS) => { const a = world({ mod }), m = claude(C(16)); m.typed('x'); tick(9e3); m.result(); const f = path.join(a.dir, fs.readdirSync(a.dir).filter((x) => L.FILE_RE.test(x)).sort().at(-1)); fs.appendFileSync(f, '{"t":"a-2","sid":"aaaa'); const half = clock; tick(600e3); const b = world({ dir: a.dir, mod }), B2 = await b.log.book(0); return { gaps: B2.gaps.length, whole: fs.readFileSync(f, 'utf8').split('\n').filter((x) => x.includes('"hub":"up"') && x.startsWith('{"hub"')).length, at: L.placeRow(B2, { sid: C(16), ts: half + 300e3, mode: 'chat' }).why }; };
  const t1 = await torn(), t2 = await torn(mutant('src/server/turn-log.js', [["put(L.hubLine('up', bornAt, { settles: true }), '\\n');", "put(L.hubLine('up', bornAt, { settles: true }));"]])); ok('⑤ a half line at the end of the file does not take the next hub\'s own beginning with it', t1.whole === 2 && t1.gaps === 1 && t1.at === 'gap' && t2.whole === 1 && t2.gaps === 0, { t1, 'RED: no line end before it': t2 });
  ok('⑤ a hub that is stopped says so: its turn is known up to that moment', L.placeRow(B, { sid: C(8), ts: down, mode: 'chat' }).by.kind === 'person' && L.placeRow(B, { sid: C(8), ts: down + 10, mode: 'chat' }).why === 'gap');
  // a busy hub's month is read in pieces: none of it is ever held whole
  const big = world(), month = L.monthOf(clock), bulk = []; for (let i = 0; i < 60000; i++) bulk.push(JSON.stringify(L.startLine({ t: `big-${i}`, sid: C(30 + (i % 7)), at: clock - 60000 + i, by: { kind: 'person' }, w: 'é'.repeat(20) }))); fs.appendFileSync(path.join(big.dir, L.fileOf(month)), bulk.join('\n') + '\n'); const size = fs.statSync(path.join(big.dir, L.fileOf(month))).size;
  const pieces = async (mod = TURNS) => { const a = world({ dir: big.dir, mod }), open = fs.promises.open, whole = fs.promises.readFile; let most = 0, held = 0; fs.promises.open = async (...o) => { const fh = await open.apply(fs.promises, o), read = fh.read.bind(fh); fh.read = async (...r) => { const got = await read(...r); most = Math.max(most, got.bytesRead); return got; }; return fh; }; fs.promises.readFile = async (...o) => { held++; return whole.apply(fs.promises, o); };
    try { const B3 = await a.log.book(0); return { most, held, turns: [...B3.bySid].filter(([sid]) => Array.from({ length: 7 }, (_, i) => C(30 + i)).includes(sid)).reduce((n, [, x]) => n + x.length, 0) }; } finally { fs.promises.open = open; fs.promises.readFile = whole; } };
  const p1 = await pieces(), p2 = await pieces(mutant('src/server/turn-log.js', [['B.take(l); }); } finally', 'B.take(l); }, { readBytes: 64 * 1024 * 1024 }); } finally']])); ok('⑤ a month of the log is read in pieces of 4 MiB at most, and every turn of it is there', size > 5 * 1024 * 1024 && p1.held === 0 && p1.most > 0 && p1.most <= 4 * 1024 * 1024 && p1.turns === 60000 && p2.most > 4 * 1024 * 1024 && p2.turns === 60000, { size, p1, 'RED: as much as there is': p2 });
  const w3 = world(), d = claude(C(9)); d.typed('x'); tick(); SB.noteTurnAttach(d.s); const l = starts(w3);
  ok('⑤ an attach inside one life begins an unknown stretch by a line of its own', l.length === 2 && l[1].by.kind === 'unknown' && l[1].w === 'attach' && endOf(w3, l[0].t) === 'cut', l);
}

console.log('— ⑥ the sums are the ledger\'s, to the token');
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const POOL = 'pool-0123456789ab', RT = '01a072a3-0d70-78c3-9a90-a69a61e14470', KID = '01a072d7-92f1-7c20-987b-a96af83c2e70', GRAND = '01a072d7-eeb4-73c3-b30f-486701a44570';
const ledgerWorld = async ({ cold = false, walker = null } = {}) => {
  const home = fs.mkdtempSync(path.join(HOME, 'h-')), dataDir = path.join(home, 'data'), T0 = clock = Date.now() - 6 * 3600e3, iso = (t) => new Date(t).toISOString(), files = new Map(), put = (f, r) => { if (!files.has(f)) files.set(f, []); files.get(f).push(r); };
  process.env.CODEX_HOME = path.join(home, '.codex');
  const uh = new UsageHistory({ dataDir, homeDir: home, resolveAccount: (id) => (id === POOL ? { type: 'pooled', name: 'Pool' } : { type: 'subscription', name: 'One' }) });
  if (cold) uh.ledgerWindowMs = 1;
  const w = world({ dir: path.join(dataDir, 'usage-history'), usageHistory: uh, taskOf: (sid) => (sid === C(1) ? { id: 'B-1', name: 'Prices' } : null) });
  let n = 0; const main = (sid) => path.join(home, '.claude/projects/-w', sid + '.jsonl'), helperFile = (sid, a) => path.join(home, '.claude/projects/-w', sid, 'subagents', `agent-${a}.jsonl`);
  const req = (f, k = 1, more = {}) => { tick(100); put(f, { type: 'assistant', requestId: 'req_' + ++n, timestamp: iso(clock), cwd: '/w', message: { id: 'msg_' + n, model: more.model || 'claude-opus-5-5', usage: { input_tokens: 10 * k, output_tokens: 3 * k, cache_read_input_tokens: 1000 * k, cache_creation: { ephemeral_5m_input_tokens: 7, ephemeral_1h_input_tokens: 5 }, speed: more.speed || 'standard' } } }); };
  const c = claude(C(1)); req(main(C(1)), 9);                  tick();                    // before the log knew of any turn of it: a gap
  c.typed('go'); req(main(C(1)), 1); c.rec({ type: 'system', subtype: 'task_started', task_id: 'h1' }); req(helperFile(C(1), 'h1'), 2); req(main(C(1)), 1, { speed: 'fast' }); c.result();
  TURNS.sent(c.s, { by: { kind: 'agent', id: C(2), name: 'Release lead' }, w: 'peer-message', text: 'Message from session "Release lead": the second piece', name: 'Release lead' });
  c.init(); c.user('Message from session "Release lead": the second piece', { kind: 'peer', name: 'Release lead' }); req(main(C(1)), 3); req(helperFile(C(1), 'h1'), 4);   // the first turn's helper, still at work
  req(helperFile(C(1), 'h2'), 5);                                                         // …and one whose launch nobody saw
  c.result({ is_error: true, api_error_status: 429 });
  TURNS.sent(c.s, { by: { kind: 'continue' }, w: 'auto-resume', text: 'continue' }); c.init(); c.user('continue'); req(main(C(1)), 6); req(helperFile(C(1), 'h2'), 1); c.result();
  tick(20e3); req(main(C(1)), 7); req(main(C(99)), 8);                                    // between two turns · a program somebody started in a shell
  TURNS.moved(c.s, C(1), C(11)); const d = claude(C(11)); d.typed('cleared, and on'); req(main(C(11)), 2); d.result();
  const cx = { mode: 'chat', backend: 'codex', backendSessionId: RT }, day = path.join(home, '.codex/sessions/2026/12/31'), roll = (id) => path.join(day, `rollout-2026-12-31T00-00-0${[RT, KID, GRAND].indexOf(id)}-${id}.jsonl`);
  const meta = (id, more = {}) => { put(roll(id), { timestamp: iso(clock), type: 'session_meta', payload: { session_id: RT, id, cwd: '/w', ...more } }); put(roll(id), { timestamp: iso(clock), type: 'turn_context', payload: { turn_id: 't', model: 'gpt-5.6-sol', cwd: '/w' } }); }, tok = (id, total) => { tick(100); put(roll(id), { timestamp: iso(clock), type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 9, total_tokens: 109 }, total_token_usage: { total_tokens: total } } } }); };
  const kid = (p, depth) => ({ parent_thread_id: p, source: { subagent: { thread_spawn: { parent_thread_id: p, depth } } }, thread_source: 'subagent' });
  uh.recordAttribution({ sid: RT, acct: 'cxs-one', pool: POOL, ts: T0 }); uh.recordAttribution({ sid: C(1), acct: 'sub-1', ts: T0 });
  meta(RT, { source: 'vscode' }); TURNS.sent(cx, { by: { kind: 'person' }, text: 'x', msgId: 'm' }); TURNS.opened(cx); TURNS.carried(cx, 'm'); tok(RT, 109); meta(KID, kid(RT, 1)); tok(KID, 109); meta(GRAND, kid(KID, 2)); tok(GRAND, 109); TURNS.ended(cx); tick(60e3); tok(KID, 218);
  fs.mkdirSync(path.join(dataDir, 'session-meta'), { recursive: true });
  for (const [sid, mode] of [[C(1), 'chat'], [C(11), 'chat']]) fs.writeFileSync(path.join(dataDir, 'session-meta', sid + '.json'), JSON.stringify({ claudeSessionId: sid, mode, backend: 'claude' }));
  fs.writeFileSync(path.join(dataDir, 'session-meta', 'cx.json'), JSON.stringify({ backendSessionId: RT, mode: 'chat', backend: 'codex' }));
  for (const [f, rows] of files) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); }
  await uh.scan(true); uh._loadEvents(); if (cold) { uh._trimHot(); }
  return { uh, w, T0, until: clock + 1000 };
};
const cutsOf = async ({ uh, w, T0, until }, log = w.log) => ({ got: await log.spent({ since: T0, until, by: L.CUTS }), all: uh.aggregate({ from: T0, to: until }).totals });
const by = (got, cut, key) => got.by[cut].find((r) => r.key === key) || { requests: 0, tokens: 0, usd: 0 };
for (const cold of [false, true]) {
  const W1 = await ledgerWorld({ cold }), { got, all } = await cutsOf(W1), sum = (l, k) => l.reduce((s, r) => s + r[k], 0), near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, b);
  ok(`⑥ (${cold ? 'cold rows' : 'hot rows'}) the total is the ledger's own: ${got.total.requests} requests, tokens and list price`, (!cold || W1.uh._evCache.cold.n > 0) && got.total.requests === 16 && got.total.requests === all.requests && got.total.tokens === all.totalTokens && near(got.total.usd, all.cost), { got: got.total, all });
  ok('⑥ …and so is every cut: its rows sum to it to the token', L.CUTS.every((c) => sum(got.by[c], 'requests') === all.requests && sum(got.by[c], 'tokens') === all.totalTokens && near(sum(got.by[c], 'usd'), all.cost)), L.CUTS.map((c) => [c, sum(got.by[c], 'tokens')]));
  if (cold) continue;
  const parts = Object.values(got.notKnown).reduce((s, b) => s + b.requests, 0);
  const k = Object.fromEntries(got.by.kind.map((r) => [r.key, r.requests]));
  ok('⑥ the first cause: the helper of an earlier turn is that turn\'s, what goes on behind a limit is its sender\'s', k.person === 9 && k.member === 4 && k.unknown === 3 && !k.continue && !k.helper, k);
  ok('⑥ …what went on behind a limit is told beside it, what is not known by its reason', got.afterLimit.requests === 1 && got.notKnown.elsewhere.requests === 1 && got.notKnown.gap.requests === 2 && got.notKnown.before.requests === 0 && parts === k.unknown, { ...got.notKnown, afterLimit: got.afterLimit.requests });
  ok('⑥ by member, across a cleared chat; by task; by the pool a Codex helper ran on', by(got, 'member', C(11)).requests === 11 && by(got, 'member', RT).requests === 4 && by(got, 'task', 'B-1').requests === 8 && by(got, 'account', 'cxs-one').requests === 4 && by(got, 'account', 'cxs-one').pool === POOL, [got.by.member, got.by.task, got.by.account]);
  const fast = W1.uh._sortedEvents().find((r) => /-fast$/.test(r.model)), std = { ...fast, model: 'claude-opus-5-5' };
  ok('⑥ a fast request costs twice its model\'s price, in a row of its own', !!fast && near(W1.uh._cost(fast), 2 * W1.uh._cost(std)) && by(got, 'model', 'claude-opus-5-5-fast').requests === 1 && near(by(got, 'model', 'claude-opus-5-5-fast').usd, W1.uh._cost(fast)));
  const t = got.by.turn.filter((r) => r.key), lead = got.by.starter.find((r) => r.id === C(2));
  ok('⑥ down to the turns: each with its conversation, its start, its end, what started it and what first did; the sender by its id and name', t.length === 5 && t.every((r) => r.sid && r.at && r.by && r.first) && t[2].by.kind === 'continue' && t[2].first.id === C(2) && t[1].end === 'refused' && !!lead && lead.name === 'Release lead' && lead.kind === 'member', t);
  const one = await W1.w.log.spent({ since: W1.T0, until: W1.until, by: ['kind'], only: (row, p, B) => B.memberOf(row.sid) === C(11) });
  ok('⑥ one member alone, by what the asker leaves out', one.total.requests === 11 && one.bookedUpTo > W1.T0, one.total);
  let bad = null; try { await W1.w.log.spent({ since: 0, by: ['colour'] }); } catch (e) { bad = e.code; } ok('⑥ a cut that does not exist is refused by name', bad === 'bad_args');
}

console.log('— ⑦ a terminal, a cleared chat, the one place');
{
  const w = world(), s = { mode: 'terminal', backend: 'claude', claudeSessionId: C(12) };
  TURNS.terminal(s, 'start'); tick(5e3); TURNS.terminal(s, 'end'); const first = clock; tick(3e3); TURNS.terminal(s, 'end'); tick(9e3); TURNS.terminal(s, 'start');
  const l = starts(w), B = await w.log.book(0), at = (ts, more = {}) => L.placeRow(B, { sid: C(12), ts, mode: 'terminal', ...more }).by.kind;
  ok('⑦ a terminal\'s turns are «terminal»; a stop its hook held back once ends when it ends', l.length === 2 && l[0].by.kind === 'terminal' && B.turns.get(l[0].t).till === first + 3e3 && at(first + 2e3) === 'terminal');
  ok('⑦ …and a request of one whose hooks said nothing is a terminal\'s all the same', L.placeRow(B, { sid: C(77), ts: clock, mode: 'terminal' }).by.kind === 'terminal');
  const src = read('src/server/turn-log.js');
  ok('⑦ ONE place answers label, under and pay, it is empty today, and nobody else gives another', JSON.stringify(TURNS.PLACE_OF('x', {})) === '{"label":null,"under":null,"pay":null}' && src.split('placeOf(o.sid, session)').length === 2 && !/turn-log\.js'\)\.wire\([^\n]*placeOf/.test(read('server.js')));
  const w2 = world({ placeOf: () => ({ label: { id: 'lb-1', name: 'Web page' }, under: ['k1'], pay: 'p1' }) }), c = claude(C(13)); c.typed('a'); c.rec({ type: 'system', subtype: 'task_started', task_id: 'z' }); c.result(); c.init(); c.user(NOTICE('z'), { kind: 'task-notification' }); c.result();
  const p = starts(w2); ok('⑦ …once it is given, each turn is frozen with it, and one that carries on takes it from the turn it carries on', p.length === 2 && p.every((x) => x.label.id === 'lb-1' && x.pay === 'p1' && x.under[0] === 'k1'), p);
  const WHO = [['server.js', "turn-log.js').wire("], ['src/server/boot-restore.js', "turn-log.js').goneBefore(cid)"], ['src/server/boot-restore.js', "turn-log.js').gone(s, { itself: dead })"], ['src/server/session-stdout.js', "turn-log.js').gone(session, { itself: wasOn })"], ['src/server/session-stdout.js', "turn-log.js').gone(session, { itself: midTurn && !mayRunMark && !session._exitAsked })"], ['server.js', "sent(s, { by: { kind: 'continue' }"], ['src/jobs.js', "starter: { kind: job.kind === 'cron' ? 'timer' : 'job'"], ['src/agent-routes.js', "by: require('./device-acts.js').byAgent(myCid || id)"],  ['src/server/groups-engine.js', "{ kind: 'agent', id: rec.author.id"], ['src/server/user-input.js', 'TURNS.sent(session'], ['src/server/task-groups-wiring.js', "turn-log.js').moved("], ['src/ws-handler.js', "turn-log.js').gone("], ['src/server/session-stdout.js', "turn-log.js').gone("], ['src/agent-routes.js', "terminal(hit[0], 'start')"], ['src/agent-routes.js', "terminal(hit[0], 'end')"]];
  const missing = WHO.filter(([f, t]) => !read(f).includes(t)); ok('⑦ …and each of the three roads on which a start takes a conversation up again', read('src/server/boot-restore.js').split("restoredFor(session); require('./turn-log.js').back(session);").length === 4 && read('src/server/boot-restore.js').split('restoredFor(session)').length === 4); ok(`⑦ the ${WHO.length} places of the hub that tell the log are there`, missing.length === 0, missing);
}

console.log('— ⑧ red controls');
{
  const noGap = mutant('src/turn-lines.js', [['    for (const g of this.gaps) if (ts > g.from && x.at <= g.from', '    for (const g of []) if (ts > g.from && x.at <= g.from']]);
  const logOver = (pure) => { const s = read('src/server/turn-log.js').replace("require('../turn-lines.js')", `require(${JSON.stringify(pure)})`); return require(MUT.write('src/server/turn-log.js', s)); };
  if (noGap) { const file = MUT.write('src/turn-lines.js', read('src/turn-lines.js').replace('for (const g of this.gaps) if', 'for (const g of []) if')), r = await restart(logOver(file)); ok('⑧ without the rule of the gap, ten minutes nobody watched are the person\'s', r.inside.by.kind === 'person', r.inside.by); }
  const byTime = MUT.write('src/turn-lines.js', read('src/turn-lines.js').replace('if (t && this.turns.has(t)) return this.turns.get(t);', '').replace('f === undefined || f === null ? ts : f', 'ts'));
  const W1 = await ledgerWorld(), g = await W1.w.log.spent({ since: W1.T0, until: W1.until, by: ['kind'] }), m = logOver(byTime).create({ dir: W1.w.dir, writer: W, now, log() { }, usageHistory: W1.uh }), b = await m.spent({ since: W1.T0, until: W1.until, by: ['kind'] });
  ok('⑧ a helper booked by the time of each request takes the turn that runs beside it', b.by.kind.find((r) => r.key === 'member').requests > g.by.kind.find((r) => r.key === 'member').requests);
  const deaf = mutant('src/server/conversation-deliver.js', [['          const notSent = TURNS.sent(s, { by: starterOf(opts, spendReason), w: spendReason, text, name: opts.fromName || null, joins: true });', '          const notSent = () => { };']]);
  if (deaf) { const w = world(), f = ladder({ mod: deaf }); await f.D.deliverToConversation(C(5), 'Message from session "Release lead": go on with it now', { fromName: 'Release lead', spendReason: 'peer-message', by: 'agent:' + C(2) }); f.cl.init(); f.cl.user('Message from session "Release lead": go on with it now', { kind: 'peer', name: 'Release lead' }); f.cl.result(); const x = starts(w)[0]; ok('⑧ a ladder that does not say who sent it leaves a name with no id, as the release', x.by.kind === 'outside' && x.by.id === null && x.by.name === 'Release lead', x); }
  const half = mutant('src/usage-history.js', [['const f = (1 - disc) * timesOf(model, tier);', 'const f = (1 - disc);']]);
  if (half) { const H = new half.UsageHistory({ dataDir: fs.mkdtempSync(path.join(HOME, 'x-')), homeDir: HOME }), row = { i: 1e6, model: 'claude-opus-5-5-fast' }; ok('⑧ …and without the factor a fast request stands at half its price', H._cost(row) === 4 && W1.uh._cost(row) === 8, [H._cost(row), W1.uh._cost(row)]); }
  // the clock, the goal, the names, the chain
  const logAs = (edits) => mutant('src/server/turn-log.js', edits);
  const hubs = logAs([['own = Number.isFinite(at), first = !!o && own && !o.own;', 'own = false, first = false;']]);
  if (hubs) eqs('⑧ by the moment the hub read it, an hour of a Claude chat\'s lines is the person\'s, and a clock that is off mixes the turns up', [(await backlogs({ mod: hubs })).claude, (await skewed(90e3, hubs))[0] < 40], [['person', 'person', 'person', 'person', 'person'], true]);
  const deafEnd = mutant('src/server/stdout/codex-events.js', [["payload.will_retry !== true) TURNS.ended(", "payload.will_retry !== true && !recordIsLate?.(session, msg)) TURNS.ended("], ['TURNS.opened(session, {', 'if (!recordIsLate?.(session, msg)) TURNS.opened(session, {']]), deafAcp = mutant('src/server/stdout/acp-events.js', [['if (!goesOn.has(session)) TURNS.lost(session);', '']]);
  if (deafEnd) { const b = await backlogs({ readers: { codex: deafEnd } }); ok('⑧ a reader that passes over the late records: the person\'s turn runs on over everybody\'s', JSON.stringify(b.codex) === JSON.stringify(Array(5).fill('person')), b); }
  if (deafAcp) { const b = await backlogs({ back: true, readers: { acp: deafAcp } }); ok('⑧ …and one that does not say that its bridge is there again: known where nobody heard', b.acp[1] === 'person' && b.codex[1] === 'unknown:gap', b); }
  const chained = logAs([["by.kind === 'goal' ? m.goal : by.kind === 'continue' && m.last", "L.CARRIES.includes(by.kind) && m.last"]]);
  eqs('⑧ a goal\'s rounds go to the person who set it', await goalFor(), ['person', 'person']); if (chained) eqs('⑧ …and to whoever wrote in between, where a round carries on the turn before it', await goalFor(chained), ['person', 'member']);
  const guess = logAs([["if (!o.by && !round(session, m)) set(session, m, L.openerIs(null));", "if (!o.by) { const left = m.causes.filter((c) => !c.rides); set(session, m, left.length === 1 ? left[0].by : L.openerIs(null)); }"]]);
  if (guess) { const w = world({ mod: guess }), c = codex(X(4470)); c.begins('r', null); person(c.s, 'later', 'written while it runs'); c.ends('r'); ok('⑧ a log that takes the one send that waits: VibeSpace\'s own turn is the person\'s', starts(w)[0].by.kind === 'person'); }
  const cutFirst = logAs([['=> L.starter(named(!by ||', '=> named(L.starter(!by ||']]); if (cutFirst) ok('⑧ a name cut before it is masked keeps a part of the key', rawOf(longNames(cutFirst)).includes('sk-'));
  const lastRan = logAs([['m.stopped || m.last.t', 'm.last.t']]), noRow = MUT.write('src/turn-lines.js', read('src/turn-lines.js').replace("(x.by.kind === 'continue' && y && y.row) || y", 'y'));
  if (lastRan) { const w = goesOn(lastRan); ok('⑧ a continue of the turn that ran last: a member\'s hours are the person\'s, for having asked what is wrong', w[2] === 'continue <2' && w[6] === 'continue <6', w); }
  { const R = new (require(noRow).Book)(), P = require(noRow), t = (n, s, by, end) => { R.take(P.startLine({ t: n, sid: 'r', at: s * 1000, by })); R.take(P.endLine({ t: n, at: s * 1000 + 500, end })); }; t('p', 1, { kind: 'member' }, 'refused'); t('q', 2, { kind: 'person' }, 'refused'); t('r', 3, { kind: 'continue' }, 'done'); ok('⑧ …and so behind a start of the hub, where the book does not look past what was refused', P.placeRow(R, { sid: 'r', ts: 3100 }).by.kind === 'person'); }
  const keeps = logAs([['if (!goalRuns(session)) taken(m, ofId(m, GOAL_DOOR));', ''], ['    if (!runs) taken(m, ofId(m, GOAL_DOOR));\n', '']]), deafCodex = mutant('src/server/stdout/codex-events.js', [['TURNS.dropped(session, TURNS.REVIEW_DOOR);', ';'], ['session._goalStatus = null; TURNS.dropped(session, TURNS.GOAL_DOOR);', 'session._goalStatus = null;'], ['if (payload.unchanged) TURNS.dropped(session, TURNS.GOAL_DOOR);', '']]), anyTurn = logAs([['else if (id || !o) m.due = {', 'else m.due = {']]);
  if (keeps && deafCodex) { const b = neverBegan(keeps, deafCodex); ok('⑧ a goal\'s mark that stays: the goal that the agent sets itself in a member\'s turn is the person\'s', b['refused by its program'] === 'person' && b['reached in the turn it was set into'] === 'person' && b['not set over one that runs'] === 'person', b); }
  if (anyTurn) { const b = neverBegan(anyTurn); ok('⑧ …and a review\'s: whatever comes behind a typed one is the person\'s', b['a review that nobody said'] === 'person,person', b); }
  const heads = logAs([[' && words.includes(c.tail));', ');']]); if (heads) { const b = alike(heads); ok('⑧ known by its first 160 letters alone, the second of two senders is nobody', b[0] === 'member 2' && !b[1].startsWith('outside'), b); }
  const cuts = logAs([['`${text.slice(0, 19000)} ${text.slice(-1000)}`', 'text.slice(0, 20000)']]); if (cuts) {
    const long = `${'z '.repeat(13000)}the end of it`, whose = (mod) => { const w = world({ mod }), s = { claudeSessionId: C(25) }; mod.install(w.log); lead(s, { text: long }); w.log.opened(s, {}); mod.told(s, mod.heard({ by: 'peer', name: 'N' }, { message: { content: long } })); w.log.ended(s, 'done'); return starts(w)[0].by.kind; };
    eqs('⑧ …and a very long record that is kept without its end is not known for what was sent', [whose(TURNS), whose(cuts)], ['member', 'outside']);
  }
  const mute = logAs([['      if (o) o.joins.push({ c, at: here(m) });\n', '']]); if (mute) { const b = await writesIn(mute).catch(() => null); ok('⑧ a log that does not note who writes into a turn: nobody ever knows', b === null || !b.under.length, b); }
  const walks = mutant('src/turn-lines.js', [['for (const y of [...way].reverse()) this.roots.set(y, got =', 'for (const y of [...way].reverse()) (got =']]); if (walks) ok('⑧ a way to the first cause that is not kept is walked at every request', chain(walks, 60).steps === 4 * (60 * 61) / 2, chain(walks, 60).steps);
  const own = mutant('src/usage-walker.js', [["          if (r && r.type === 'session_meta') cur.par = codexParentOf(r.payload);\n", '']]);
  if (own) { const evs = own.runUsageWalk({ home: HOME, cursors: {}, codexSessionsDir: path.join(process.env.CODEX_HOME, 'sessions') }).events.map((l) => JSON.parse(l)).filter((e) => e.be === 'codex'); ok('⑧ …and a walk that does not read whose helper it is books it under itself, outside its conversation', new Set(evs.map((e) => e.sid)).size === 3, evs.map((e) => e.sid)); }
}

console.log('— ⑨ a turn that ran as its hub or its program went');
const T = await import('./lib/turn-walks.mjs'), HOURS = { now, tick };
let scene = 0; const made = (name) => T.PROGRAMS[name](++scene, HOURS);
/** the log's half of a way: a hub over a folder, and the program's lines through its own reader. `told`: the page's door says who sent a message */
const handOf = (p, { mod, told = true } = {}) => {
  let w = world({ ...(mod ? { mod } : {}) }), s, takes, again;
  const one = (on, says = true) => { s = { ...(says ? { [p.backend === 'claude' ? '_turnStateSeen' : '_turnTold']: true } : {}), mode: 'chat', backend: p.backend, [p.backend === 'claude' ? 'claudeSessionId' : 'backendSessionId']: p.sid, buffer: '', _isStreaming: on };
    if (p.backend === 'claude') { takes = (r) => { if (r.subtype === 'session_state_changed') s._isStreaming = r.state !== 'idle'; SB.noteTurnOpener(s, r, 'parse'); }; again = () => SB.noteTurnAttach(s); return; }
    const R = (p.backend === 'codex' ? CODEX : ACP).create({ engine: { recordIsLate: (_, m) => LATE(m) }, noteHarnessModels() { }, deliverRef: {}, permissionRulesRef: {} }); let q; again = () => { q = pty(); R.attach(s, 'x', q, HOOKS); }; takes = (r) => q.say(r); };
  one(false); again();
  const reads = ({ records }) => { if (p.sent && told) person(s, p.sent.id, p.sent.words); p.sent = null; for (const r of records) takes(r); };
  return { reads, hubGoes: ({ stopped }) => { if (stopped) w.log.stop(); tick(60e3); }, programGoes: () => w.log.gone(s, { itself: true }), linkBreaks: () => { tick(5e3); }, linkIsBack: ({ missed }) => { again(); reads({ records: missed }); }, presses() { }, closes: () => w.log.gone(s),
    hubIsBack: ({ program }) => { w = world({ dir: w.dir, ...(mod ? { mod } : {}) }); one(program === 'works', program !== 'unsaid'); if (program === 'gone') w.log.goneBefore(p.sid); else if (program !== 'unasked') { w.log.back(s); again(); } },   // (what it wrote meanwhile is read for the list, and never told to the log)
    looks: async () => { await w.log.settled(); return w.log.leftOpen(p.sid).length; }, left: async () => { await w.log.settled(); return w.log.leftOpen(p.sid); }, log: () => w.log, world: () => w, session: () => s };
};
const nextHub = (w, { away = 60e3 } = {}) => { tick(away); return world({ dir: w.dir }); }, openIn = async (w, sid) => { await w.log.settled(); return w.log.leftOpen(sid); };
/** …of each program in each way: how many turns are told as left open, at each step */
const walked = async (mod) => { const out = {}; for (const name of Object.keys(T.PROGRAMS)) for (const way of T.WAYS) { const p = made(name); out[`${name}: ${way.name}`] = await T.walk(p, way, handOf(p, { mod })).then((l) => l.map((x) => x[2]), (e) => String(e && e.message).slice(0, 80)); } return out; };
const wantOf = (way) => way.steps.map((_, i, all) => (way.left && i === all.length - 1 ? 1 : 0));
const begun = (name) => { const p = made(name), h = handOf(p); h.reads({ records: p.begins('go on') }); h.reads({ records: p.says('I look.') }); return { p, h, w: h.world(), sid: p.sid, ends: () => h.reads({ records: p.ends() }) }; };
{
  const SHAPE = require(path.join(REPO, 'src/record-shape.js')), N = require(path.join(REPO, 'src/normalizers.js')), feeds = {};
  /** what of `lines` the product's own readers of that program do not know: a kind, a field, a word of a closed list */
  const strangeIn = (p, lines) => { const out = [], mm = N.createMessageManager(p.backend, 'w', { threadId: p.sid }); for (const f of ['_noteUnknown', '_noteUnknownRecord', '_noteUnknownUpdate']) if (mm[f]) mm[f] = (...a) => out.push([p.name, ...a.slice(0, 2)]);
    for (const r of lines) { const u = p.backend === 'claude' ? SHAPE.unknownFields('claude', 'stream', r) : p.backend === 'codex' ? SHAPE.unknownFields('codex', 'rollout', r.type === 'event_msg' ? r.payload : r, { kind: r.type === 'event_msg' ? 'event' : 'record' }) : null; if (u && (u.fields.length || u.enumDrift.length)) out.push([p.name, u.shape, ...u.fields, ...u.enumDrift.map((e) => e.value)]); N.feedLive({ backend: p.backend, _normalizer: mm }, r); }
    feeds[p.name] = Math.max(feeds[p.name] || 0, mm.messages.length); return out; };
  const strange = Object.keys(T.PROGRAMS).flatMap((name) => T.WAYS.flatMap((way) => { const p = made(name); return strangeIn(p, T.linesOf(p, way)); }));
  ok('⑨ the made-up lines: no kind, no field and no word in them that the product\'s own readers do not know, and each program\'s list has cards of them', strange.length === 0 && Object.values(feeds).every((n) => n >= 3), { strange: strange.slice(0, 8), feeds });
  const ODD = { Claude: { type: 'a-new-kind' }, Codex: { type: 'event_msg', payload: { type: 'a_new_kind' } }, OpenCode: { type: 'acp', kind: 'update', update: { sessionUpdate: 'a_new_kind' } } }; ODD.Antigravity = ODD.OpenCode; const deaf = Object.entries(ODD).filter(([name, r]) => strangeIn(made(name), [r]).length !== 1); ok('⑨ RED (one line of a kind that none of them has): it is noticed, with each program', deaf.length === 0, deaf);
  // …and what a scene says is true at a step is what the product's own readers have made of the lines by then
  const { turnOf } = require(path.join(REPO, 'src/server/turn-facts.js')), off = [];
  for (const name of Object.keys(T.PROGRAMS)) for (const way of T.WAYS) { const p = made(name), h = handOf(p), quiet = Object.fromEntries(Object.keys(T.ACTS).map((k) => [k, () => { }])), missed = (x) => h.reads({ records: x.missed }); await T.walk(p, way, { ...quiet, reads: h.reads, linkIsBack: h.linkIsBack, hubIsBack: missed, looks: (is, at2) => { const t = turnOf(h.session()); if (['works', 'said', 'step'].includes(is) ? t !== 'running' : is === 'rests' && t !== 'idle') off.push([name, way.id, at2, is, t]); } }); }
  ok('⑨ what is true at each step, by the scene, is what the readers of the four programs say: at work, or at rest', off.length === 0, off.slice(0, 6));
  const got = await walked(), want = Object.fromEntries(Object.keys(T.PROGRAMS).flatMap((n) => T.WAYS.map((w) => [`${n}: ${w.name}`, wantOf(w)]))), wrong = Object.entries(got).filter(([k, l]) => JSON.stringify(l) !== JSON.stringify(want[k]));
  ok(`⑨ ${Object.keys(got).length} walks, four programs in ${T.WAYS.length} ways: only one whose program went in the middle of a turn left it open, and not a step sooner`, wrong.length === 0, wrong);
  const leg = async (n, f) => { let r; try { r = await f(); } catch (e) { r = [false, String(e && e.message).slice(0, 120)]; } ok(n, r[0] === true, r[1]); };
  await leg('⑨ …which turn, and when that was known; behind two more starts it is known still, behind eight days it is not read any more', async () => {
    const { w, sid } = begun('Codex'), p = { sid }, at = starts(w)[0].at, w2 = nextHub(w, { away: 3600e3 }), t2 = clock; w2.log.goneBefore(p.sid); const first = await openIn(w2, p.sid), w3 = nextHub(nextHub(w2)), again = await openIn(w3, p.sid), w4 = nextHub(w3, { away: 8 * 86400e3 }), late = await openIn(w4, p.sid);
    return [first.length === 1 && first[0].at === at && first[0].till === t2 && JSON.stringify(again) === JSON.stringify(first) && late.length === 0, { first, again, late, at, t2 }]; });
  await leg('⑨ what goes on behind it is a turn of its own, and the one that was left says when that began', async () => {
    const { w, p } = begun('Claude'), w2 = nextHub(w); w2.log.goneBefore(p.sid); await w2.log.settled(); tick(30e3); const next = clock, c = claude(p.sid); c.typed('and now?', c.at(clock)); c.result(); const here = w2.log.leftOpen(p.sid), there = await openIn(nextHub(w2), p.sid);
    return [here.length === 1 && here[0].next >= next && JSON.stringify(there) === JSON.stringify(here), { here, there, next }]; });
  await leg('⑨ a hub that did not settle what it found (the release before) is no witness: what it left open may have ended in its sight', async () => {
    const { w, p } = begun('Codex'); for (const f of fs.readdirSync(w.dir)) { const file = path.join(w.dir, f); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').split('\n').map((l) => (l.startsWith('{"hub":"up"') ? JSON.stringify({ hub: 'up', at: JSON.parse(l).at }) : l)).join('\n')); }
    const w2 = nextHub(w); w2.log.goneBefore(p.sid); const r = await openIn(w2, p.sid); return [r.length === 0 && starts(w2).length === 1, r]; });
  // WHAT A START PUTS DOWN BEFORE ANYBODY HAS SPOKEN IS NO WORD OF THE PROGRAM'S (the reader of 2027-01-01). Codex's wrapper of a release before puts `streaming` in its own file down with each message that is over, so in the middle of a command it says false there, and names the turn that runs beside it
  const SIDE = { streaming: false, activeTurnId: 't-7' }, { sideTurn } = require(path.join(REPO, 'src/turn-state.js')), on = typeof sideTurn === 'function' ? sideTurn(SIDE) : null, midway = { mode: 'chat', backend: 'codex', _isStreaming: !!on, ...(on === null ? {} : { _turnTold: true }) };   // (read as the hub reads it, where that reading is in the tree; else nobody has said it)
  const linesAt = (w) => fs.readdirSync(w.dir).flatMap((f) => fs.readFileSync(path.join(w.dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))).filter((l) => l.end), half = async (mod, here = midway) => { const { w, p } = begun('Codex'); tick(60e3); const w2 = world({ dir: w.dir, ...(mod ? { mod } : {}) }), s = { ...here, backendSessionId: p.sid }; w2.log.back(s); await w2.log.settled(); const then = linesAt(w2).map((l) => l.end); tick(30e3); w2.log.ended(s, 'done'); return { then, behind: linesAt(w2).map((l) => [l.end, !!l.unseen]), left: (await openIn(w2, p.sid)).length }; };
  await leg('⑨ Codex said something and a command of it runs as the hub is killed: the next start takes that turn for no ended one, and it has its own end', async () => { const r = await half(); return [r.then.length === 0 && JSON.stringify(r.behind) === JSON.stringify([['done', false]]) && r.left === 0, r]; });
  const hasty = mutant('src/server/turn-log.js', [['runsThere(session) || !spoke(session)', 'runsThere(session)']]); if (hasty) await leg('⑨ RED (a start\'s own «none» taken for the program\'s): that turn is over, unseen, while it runs', async () => { const r = await half(hasty, { mode: 'chat', backend: 'codex', _isStreaming: false }); return [JSON.stringify(r.then) === JSON.stringify(['done']), r]; });
  // TWO CARDS OF ONE CONVERSATION at a start: one of them is taken off, and the turn goes on in the other
  const cards = async (order, { asked = true, mod } = {}) => { const { w, p } = begun('Codex'); tick(60e3); const w2 = world({ dir: w.dir, ...(mod ? { mod } : {}) }), two = [0, 1].map(() => ({ mode: 'chat', backend: 'codex', backendSessionId: p.sid, _isStreaming: true, _turnTold: true })); for (const s of two) w2.log.back(s); if (asked) await w2.log.settled(); w2.log.gone(two[order]); await w2.log.settled(); const then = linesAt(w2).length; tick(30e3); w2.log.ended(two[1 - order], 'done'); return [then, linesAt(w2).map((l) => l.end), (await openIn(w2, p.sid)).length]; };
  await leg('⑨ of two cards of one conversation the one that is taken off hands the turn over, whichever of them it is, and whenever: it has its own end', async () => { const r = [await cards(0), await cards(1), await cards(0, { asked: false }), await cards(1, { asked: false })]; return [r.every((x) => JSON.stringify(x) === '[0,["done"],0]'), r]; });
  const alone = mutant('src/server/turn-log.js', [['if (other && !memOf(other).open && !memOf(other).before) {', 'if (false) {']]); if (alone) await leg('⑨ RED (it keeps the turn): what runs on in the other card is told as cut', async () => { const r = await cards(0, { mod: alone }); return [r[0] === 1 && r[1][0] === 'cut', r]; });
  await leg('⑨ a terminal\'s turn is never told so: a stop there says nothing', async () => {
    const w = world(), s = { mode: 'terminal', backend: 'claude', claudeSessionId: C(690) }; TURNS.terminal(s, 'start'); tick(5e3); w.log.gone(s, { itself: true }); const a = await openIn(w, C(690)); const t = { ...s, claudeSessionId: C(691) }; TURNS.terminal(t, 'start'); const w2 = nextHub(w); w2.log.goneBefore(C(691)); const b = await openIn(w2, C(691)); return [a.length + b.length === 0, [a, b]]; });
  await leg('⑨ what the end says: «cut», and «done» for one that ended unseen, the two words every reader knows; which of the two it was stands beside it', async () => {
    const ends = async (f) => { const { w, p } = begun('Codex'), w2 = nextHub(w); f(w2, p); await w2.log.settled(); return w2.lines().filter((l) => l.end).map(({ t, at, ...l }) => l); };
    const gone = await ends((w, p) => w.log.goneBefore(p.sid)), over = await ends((w, p) => w.log.back({ mode: 'chat', backend: 'codex', backendSessionId: p.sid, _isStreaming: false, _turnTold: true })); return [gone.length === 1 && gone[0].end === 'cut' && gone[0].left === true && over.length === 1 && over[0].end === 'done' && over[0].unseen === true && !over[0].left, [gone, over]]; });
  const ranOn = async (mod) => { const p = made('Codex'), h = handOf(p, { mod }); await T.walk(p, T.WAYS.find((x) => x.id === 'hub-killed-works-on'), h); await h.left(); return h.world().lines().filter((l) => l.t && l.end).map(({ t, at, ...l }) => l); };
  await leg('⑨ found alive by a start, and then gone after all: its turn was left open, before the log was read and after; one that is taken off as a second card of its conversation says nothing; and a dead card beside a living one neither', async () => {
    const run = async (f) => { const { w, p } = begun('Codex'), w2 = nextHub(w), s = { mode: 'chat', backend: 'codex', backendSessionId: p.sid, _isStreaming: true }; await f(w2.log, s, p.sid); return (await openIn(w2, p.sid)).length; };
    const r = [await run((l, s) => { l.back(s); l.gone(s, { itself: true }); }), await run(async (l, s) => { l.back(s); await l.settled(); l.gone(s, { itself: true }); }), await run((l, s) => { l.back(s); l.gone(s); }), await run((l, s, sid) => { l.goneBefore(sid); l.back(s); }), await run((l, s, sid) => { l.goneBefore(sid); l.back(s); l.gone(s, { itself: true }); l.goneBefore(sid); })]; return [JSON.stringify(r) === '[1,1,0,0,1]', r]; });
  await leg('⑨ one that ran on over a start of the hub has one end, in the words of its program', async () => { const r = await ranOn(); return [JSON.stringify(r) === '[{"end":"done"}]', r]; });
  await leg('⑨ …one whose beginning nobody has explained yet is in the log only once a hub is stopped in order: of a hub that is killed nothing is told of it', async () => {
    const run = async (stopped) => { const p = made('Codex'), h = handOf(p, { told: false }); h.reads({ records: p.begins('go on') }); h.hubGoes({ stopped }); h.hubIsBack({ program: 'gone' }); return (await h.left()).length; }; const r = [await run(true), await run(false)]; return [r[0] === 1 && r[1] === 0, r]; });
  // THE SUMS DO NOT MOVE BY IT: made-up days with four lives of the hub, read with the lines that settle a turn and without them
  const days = (P, when) => { let seed = 7, differ = 0, settled = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = (l) => l[Math.floor(rnd() * l.length)];
    for (let d = 0; d < 60; d++) { const plain = [], more = [], rows = [], open = new Map(), both = (l) => { plain.push(l); more.push(l); }; let t = 1e12, n = 0;
      for (let life = 0; life < 4; life++) { both(P.hubLine('up', t)); for (const x of open.values()) { more.push(P.endLine({ t: x.t, at: when(x, t), end: pick(['cut', 'done']), ...(rnd() < 0.5 ? { left: true } : { unseen: true }), seen: x.seen })); if (rnd() < 0.5) more.push(x.line); settled++; } open.clear();
        for (let k = 0; k < 30; k++) { t += Math.floor(rnd() * 5000) + 1; const sid = pick(['a', 'b', 'c']), o = open.get(sid);
          if (rnd() < 0.5) rows.push({ sid, ts: t, model: 'm', i: 10, o: 2, mode: 'chat', ...(rnd() < 0.2 ? { agent: `h${Math.floor(rnd() * 4)}` } : {}) }); else if (o && rnd() < 0.6) { both(P.endLine({ t: o.t, at: t, end: pick(['done', 'refused', 'cut']) })); open.delete(sid); } else if (o) both(P.helperLine({ h: `h${Math.floor(rnd() * 4)}`, t: o.t, at: t })); else { const line = P.startLine({ t: `${life}-${++n}`, sid, at: t, by: { kind: pick(['person', 'member', 'continue', 'goal', 'helper']), id: 'x' } }); both(line); open.set(sid, { t: line.t, line }); } }
        for (const x of open.values()) x.seen = t; if (rnd() < 0.5) both(P.hubLine('down', t)); t += Math.floor(rnd() * 1e5); for (const sid of ['a', 'b', 'c']) for (let k = 0; k < 4; k++) rows.push({ sid, ts: t - Math.floor(rnd() * 1e5), model: 'm', i: 1, mode: 'chat' }); }
      rows.sort((x, y) => x.ts - y.ts); const sum = (lines) => { const B = new P.Book(); for (const l of lines) B.take(l); const S = P.sums(B, { by: [...P.CUTS], price: () => 1 }); for (const r of rows) S.take(r); return JSON.stringify(S.answer(), (k, v) => (['till', 'end', 'seen', 'left'].includes(k) ? undefined : v)); }; if (sum(plain) !== sum(more)) differ++; }
    return { differ, settled }; };
  const same = days(L, (x, t) => t), early = days(L, (x) => x.seen); ok('⑨ no request moves to another sender, and none is lost or counted twice, by the lines that settle a turn', same.differ === 0 && same.settled > 200, same); ok('⑨ RED (a line that puts the end at the last moment the hub saw): what was spent just behind it goes to that turn', early.differ > 0, early);
  await leg('⑨ …and a question over such a log is answered as before, with the minutes of the turn by what was seen', async () => {
    const { w, p } = begun('Codex'), seen = clock, w2 = nextHub(w, { away: 8 * 3600e3 }); w2.log.goneBefore(p.sid); await w2.log.settled(); const B = await w2.log.book(0), S = L.sums(B, { by: ['turn'], price: () => 1 }); S.take({ sid: p.sid, ts: starts(w)[0].at, i: 1, mode: 'chat' }); const r = S.answer().by.turn[0]; return [!!r && r.end === 'cut' && r.till <= seen, r]; });
  await leg('⑨ the log is read from its end and no further back than seven days, off the loop; a half line at its end is no line', async () => {
    const w = world(), file = () => path.join(w.dir, fs.readdirSync(w.dir).filter((f) => L.FILE_RE.test(f)).sort().at(-1)), old = []; for (let i = 0; i < 20000; i++) { const at = clock - 30 * 86400e3 + i * 86400, t = `old-${i}`; if (i % 200 === 0) old.push(JSON.stringify(L.hubLine('up', at))); old.push(JSON.stringify(L.startLine({ t, sid: C(700 + (i % 9)), at, by: { kind: 'person' } })), JSON.stringify(L.endLine({ t, at: at + 100, end: 'done' }))); }
    const f = file(); fs.writeFileSync(f, old.join('\n') + '\n' + fs.readFileSync(f, 'utf8')); const p = made('Codex'), s = { mode: 'chat', backend: 'codex', backendSessionId: p.sid, _isStreaming: true }; person(s, 'mx'); w.log.opened(s, { at: clock, turn: 't' }); w.log.carried(s, 'mx', { turn: 't' }); w.log.said(s, clock); fs.appendFileSync(f, '{"t":"old-1","sid":"aa'); const size = fs.statSync(f).size, w2 = nextHub(w); w2.log.goneBefore(p.sid); const r = await openIn(w2, p.sid), { bytes } = await w2.log.settled(); return [r.length === 1 && bytes < size / 2 && bytes > 0, { r, bytes, size }]; });
  // RED: each rule taken out, the walks it holds
  const F = 'src/server/turn-log.js', over = (edits) => { let t = read('src/turn-lines.js'); for (const [a, b2] of edits) { if (t.split(a).length !== 2) { ok(`ANCHOR (src/turn-lines.js): ${a.slice(0, 80)}`, false); return null; } t = t.replace(a, b2); } return require(MUT.write(F, read(F).replace("require('../turn-lines.js')", `require(${JSON.stringify(MUT.write('src/turn-lines.js', t))})`))); };
  const RED = {
    'whatever has no end was left open': [mutant(F, [["if (session) return say({ end: 'done', unseen: true });", "if (session) { say({ end: 'cut', left: true }); note(x.sid, { at: x.at, till: now() }); return; }"]]), ['hub-stopped-ends-meanwhile']],
    'one that runs on is over': [mutant(F, [['if (session && (runsThere(session) || !spoke(session))) {', 'if (false) {'], ["if (session) return say({ end: 'done', unseen: true });", "if (session) { say({ end: 'cut', left: true }); note(x.sid, { at: x.at, till: now() }); return; }"]]), ['hub-killed-works-on', 'hub-killed-unsaid', 'hub-killed-unsaid-then-killed', 'hub-stopped-ends-meanwhile']],
    'one of which nobody said whether it still ran was cut': [mutant(F, [['if (b && !b.ran && !runsThere(session)) {', 'if (false) {']]), ['hub-killed-unsaid-then-killed']],
    'an end behind a start of the hub is not written': [mutant(F, [["      if (m.before) { put(L.endLine({ t: m.before.t, at: now(), end })); m.before = null; return; }", '      if (false) { /* */ }']]), []],
    'whoever closes a conversation breaks it off': [mutant(F, [["close(session, m, 'cut', null, itself && !m.open.term)", "close(session, m, 'cut', null, !m.open.term)"]]), ['person-closes']],
    'a start asks nobody': [mutant(F, [["const goneBefore = (sid) => {", 'const goneBefore = () => { }, unasked = (sid) => {']]), ['both-go']],
    'a hub reads what every hub before it left': [over([['if (till || (!next && !hub && !ended.has(t)))', 'if (till || (!next && !ended.has(t)))']]), ['machine-away']],
  };
  { const r = RED['an end behind a start of the hub is not written'][0] ? await ranOn(RED['an end behind a start of the hub is not written'][0]) : null; ok('⑨ RED (an end behind a start of the hub is not written): the next hub says that nobody saw it', JSON.stringify(r).includes('"unseen":true'), r); delete RED['an end behind a start of the hub is not written']; }
  const TIDY = Object.fromEntries(T.WAYS.map((w) => [w.id, w])); for (const [name, [mod, ids]] of Object.entries(RED)) { if (!mod) continue; const bad = []; for (const prog of Object.keys(T.PROGRAMS)) for (const way of T.WAYS) { const p = made(prog), l = await T.walk(p, way, handOf(p, { mod })).then((x) => x.map((y) => y[2]), (e) => String(e && e.message)); if (JSON.stringify(l) !== JSON.stringify(wantOf(way))) bad.push(`${prog} ${way.id}`); }
    const want2 = ids.flatMap((id) => Object.keys(T.PROGRAMS).map((prog) => `${prog} ${TIDY[id].id}`)).sort(); ok(`⑨ RED (${name}): it is told of a turn that it is not true of, or not told where it is, with each program`, JSON.stringify(bad.sort()) === JSON.stringify(want2), bad); }
  await leg('⑨ …a month that began meanwhile, and a file that cannot be read: nothing is said, and nothing stops', async () => {
    const was = clock; clock = Date.UTC(2026, 11, 31, 23, 59, 0); const { w, p } = begun('Claude'), w2 = nextHub(w, { away: 600e3 }); w2.log.goneBefore(p.sid); const over = await openIn(w2, p.sid), files = fs.readdirSync(w.dir).filter((f) => L.FILE_RE.test(f)).length;
    const { w: v, p: q } = begun('Claude'), g = path.join(v.dir, fs.readdirSync(v.dir).find((f) => L.FILE_RE.test(f))); fs.renameSync(g, `${g}.x`); fs.mkdirSync(g); let none; try { const v2 = world({ dir: v.dir, writer: { dirty() { }, durable: async () => { } } }); v2.log.goneBefore(q.sid); none = await openIn(v2, q.sid); } finally { fs.rmSync(g, { recursive: true }); } clock = Math.max(was, clock);
    return [over.length === 1 && files === 2 && none.length === 0, { over, files, none }]; });
}
TURNS.install(null);
console.log(fail ? `${pass} passed, ${fail} failed` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
