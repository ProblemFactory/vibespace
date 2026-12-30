#!/usr/bin/env node
// test-codex-there — A MESSAGE OF ANOTHER AGENT REACHES A CODEX CHAT ON ANOTHER MACHINE, and «now» with it (row B-60a0, 主开发 r19526, lane bl-paired-term). Such a chat's wrapper runs HERE and its program there. The hub
// asked that machine's own inboxes for it, which are Claude's alone: a message reached nobody, and its sender read that the conversation does not run.
//  W — THE WRAPPER: the real data/bin/codex-chat-wrapper.js (its pauses between two links made short) over a link that this suite holds in its hand: what stands behind it is the stand-in app-server
//      (scripts/fixtures/codex-stand-in-app-server.cjs), whose output is kept and given again from the byte that the wrapper names, as that machine's agent does. No agent program is started.
//  ① it says that it takes one there, and which levels · ② the hub's own frame: at rest it opens a turn, beside a turn it waits behind it
//  ③ «now»: the turn it means is stopped, the message runs first · RED: the release's wrapper serves none there
//  ④ the link goes with the stop on it, for longer than the act's bounds: the stop is asked again for that very turn, the message runs, nothing comes back · RED: the bounds run on, and the message comes back
//  ⑤ nobody answers the stop on a link that stands: the message goes back, once; the link goes then and stands again: no stop is asked for nobody · RED: it is, and the turn is cut
//  ⑥ it comes while the link is down: back at once, by its name, and nothing of it is asked there later · RED: it is
//  ⑫ the link goes behind the end of the turn it stopped, before the message's own begins: the message begins once the link is back · RED: it comes back
//  ⑬ the link is away for longer than the stop's own time: nobody refused it, so it is asked again · RED · ⑭ a person's Stop is at work as the act ends: that one is asked again on the next link · RED: it is forgotten
//  ⑮ the network stands still behind the stop and answers nothing: «not known», to the sender and the receiver · RED: «it stays there»
//  H — THE HUB: the real ladder (src/server/conversation-deliver.js) over that wrapper's own word
//  ⑦ one frame into the wrapper, that machine is asked nothing · RED: the release's finder · ⑧ a wrapper that does not say it, and a terminal: nothing is written, the reason says that it runs · RED
//  ⑨ the link is down: nothing written, nothing charged · RED · ⑩ «now» is served, by force and «gap» are refused, so is «now» on a link that is down or by an older wrapper · ⑪ a Claude there is asked for on its machine, as before · RED
//  ⑯ that machine's «Hub automation» list is asked first (the real asker): Never, ask me each time, always; a person's own message is that person's · RED: not asked · ⑰ words it has let in already, and that came back, are not asked about again; a Never set since holds
//  ⑱ a wrapper that is still starting: ask again in a moment; an Antigravity chat is promised nothing by a restart
// Run: node scripts/test-codex-there.mjs
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { ok, report } = checker(), T = scratchDir('codex-there'), M = mutantCopies('codex-there', REPO), J = JSON.stringify, LONG = 20000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (fn, ms = LONG) => { for (const end = Date.now() + ms; ; await sleep(10)) { const v = fn(); if (v || Date.now() > end) return !!v; } };

// ── the wrapper and its copies ──
const WREL = 'data/bin/codex-chat-wrapper.js', QUICK = anchored(read(WREL), 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two links');
const W0 = M.write(WREL, QUICK, 'quick'), red = (tag, ...edits) => M.write(WREL, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), QUICK), tag);
const RED = {
  none: red('none-there', ['const JUMP_SERVED = !JK ||', 'const JUMP_SERVED = REMOTE_SID || !JK ||']),
  bounds: red('bounds', ['const linkAway = () => !linkTakes || !!linkRead;', 'const linkAway = () => false;']),
  nobody: red('nobody', ['  stopOff(entry); actOff(entry);\n  if (cidTurns.has(entry.cid)) return;', '  actOff(entry);\n  if (cidTurns.has(entry.cid)) return;']),
  late: red('late', ["  if (linkAway()) { refuse(linkTakes ? 'the connection to its machine is just coming back' : 'the connection to its machine is down'); return; }", '']),
};
const SOON = ["request('turn/interrupt', { threadId: meta.threadId, turnId }, 30000)", "request('turn/interrupt', { threadId: meta.threadId, turnId }, 400)"], SWEEP = ['const STOP_SWEEP_RPC_MS = 2500;', 'const STOP_SWEEP_RPC_MS = 250;'];
const ASKS_SOON = [['if (await deleteQueuedItem(entry.qid)) return', 'if (await deleteQueuedItem(entry.qid, 200)) return'], ['await listQueueAll({ timeoutMs: 15000 });\n    if (!complete || rows.some(', 'await listQueueAll({ timeoutMs: 200 });\n    if (!complete || rows.some(']];
const LONGER = red('stop-soon', SOON), PRESSED = red('sweep-soon', SWEEP), STILL = red('asks-soon', ...ASKS_SOON), REAL = [W0, LONGER, PRESSED, STILL];   // the real one, with a time or two made short
Object.assign(RED, {
  given: red('given-up', SOON, ['&& !jumpAct.ended && !stopsOut.size && linkAway();', '&& false;']),
  forgot: red('forgot', SWEEP, ['jumpAct.ended || stopsOut.size || interruptInFlight?.turnId', 'jumpAct.ended || interruptInFlight?.turnId']),
  stays: red('stays', ...ASKS_SOON, ["return REMOTE_SID && unheardOf && e && e.rpcCode === undefined ? 'unknown' : 'kept'; }", "return 'kept'; }"]),
});
const LINK = path.join(T, 'link.cjs');
fs.writeFileSync(LINK, `const [port, from] = process.argv.slice(2), c = require('net').connect(Number(port), '127.0.0.1'); let stands = false;
c.on('connect', () => c.write(from + '\\n')); c.on('error', () => { }); c.on('close', () => process.exit(3));
c.on('data', (b) => { if (!stands) { stands = true; process.stderr.write('[agentd-attach] attached sid=x pid=1 existing=true offset=' + from + '\\n'); b = b.subarray(1); } if (b.length) process.stdout.write(b); });
process.stdin.on('data', (x) => c.write(x)); process.stdin.on('end', () => process.exit(0));`);
const CLEAN = (() => { const e = { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' }; for (const k of Object.keys(e)) if (/^(CODEX_|CLAUDE_|STAND_IN_|VIBESPACE_(?!SKIP_AGENT_HOOKS))/.test(k)) delete e[k]; return e; })();
const FROM = 'worker one', WORDS = 'stop that and read this first', CID = 'c0dec0de-0000-4000-8000-000000000001';
const now = { type: 'peer-message', text: WORDS, fromName: FROM, cardText: null, kind: 'peer', jump: 'now', jumpId: 'j-1' }, person = (text) => ({ type: 'chat-input', text, msgId: 'm-' + text.slice(0, 8) });
const kids = new Set(); process.on('exit', () => { for (const k of kids) if (k.exitCode === null && k.signalCode === null) { try { k.kill('SIGKILL'); } catch { } } });   // this suite's own children, by their handles
const textOf = (m) => ((m.params && m.params.input) || []).map((x) => x.text || '').join(' ');
let seq = 0;
/** one wrapper, the link in the suite's hand, the stand-in behind it → what `run` reads. `lose(method)`: the link goes with that request on it, and none stands until `back` · `mute(method)`: it stands, and that request is never handed on · `stall(method)`: it stands, and from that request on nothing is, until `flows` · `ends(word)`: it goes right behind the piece of output that holds the word */
const scene = async (wrapper, run, { bound = 300 } = {}) => {
  const d = path.join(T, 's' + ++seq); fs.mkdirSync(d); const recs = [], given = []; let out = Buffer.alloc(0), conn = null, down = false, losing = '', muting = '', stalling = '', held = null, ending = '', tries = 0, stood = 0;
  const env = { ...CLEAN, HOME: d, CODEX_WEBUI_CWD: d, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '' }, prog = spawn(process.execPath, [path.join(REPO, 'scripts/fixtures/codex-stand-in-app-server.cjs')], { cwd: d, env, stdio: ['pipe', 'pipe', 'ignore'] });
  kids.add(prog); prog.stdin.on('error', () => { }); prog.stdout.on('data', (b) => { out = Buffer.concat([out, b]); if (conn && ending && String(b).includes(ending)) { ending = ''; const c = conn; conn = null; down = true; c.end(b); } else if (conn) conn.write(b); });
  const cut = () => { down = true; const c = conn; conn = null; if (c) c.destroy(); };
  const take = (line) => { let m; try { m = JSON.parse(line); } catch { return; } if (m.method && m.method === stalling) { stalling = ''; held = []; } if (held) { held.push(line); given.push({ ...m, lost: true }); return; } if (m.method && m.method === muting) { muting = ''; given.push({ ...m, lost: true }); return; } if (m.method && m.method === losing) { losing = ''; given.push({ ...m, lost: true }); cut(); return; } given.push(m); prog.stdin.write(line + '\n'); };
  const machine = net.createServer((c) => {
    tries++; c.on('error', () => { }); if (down) { c.destroy(); return; }
    let part = '', head = true; c.setEncoding('utf8');
    c.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0;) { const l = part.slice(0, i); part = part.slice(i + 1); if (head) { head = false; conn = c; stood++; c.write('A'); c.write(out.subarray(Number(l) || 0)); } else if (conn === c) take(l); } });
    c.on('close', () => { if (conn === c) conn = null; });
  });
  await new Promise((r) => machine.listen(0, '127.0.0.1', r));
  const w = spawn(process.execPath, [wrapper, path.join(d, 'w.buf'), path.join(d, 'w.json'), process.execPath, LINK, String(machine.address().port), '__VS_OFFSET__', '/x/vibespace-agentd-attach.js'],
    { cwd: d, env: { ...env, VIBESPACE_REMOTE_SID: 'there-' + seq, CODEX_WEBUI_JUMP_STOP_MS: String(bound), CODEX_WEBUI_JUMP_RUN_MS: '200' }, stdio: ['pipe', 'pipe', 'ignore'] });
  kids.add(w); w.stdin.on('error', () => { }); let part = ''; w.stdout.setEncoding('utf8'); w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } });
  const events = (type) => recs.filter((r) => r.type === 'event_msg' && r.payload && r.payload.type === type).map((r) => r.payload), side = () => { try { return JSON.parse(fs.readFileSync(path.join(d, 'w.json'), 'utf8')); } catch { return {}; } };
  const S = {
    itself: REAL.includes(wrapper), stall: (m) => { stalling = m; }, flows: () => { const l = held || []; held = null; for (const x of l) prog.stdin.write(x + '\n'); }, ends: (word) => { ending = word; }, events, side, given: (method) => given.filter((m) => m.method === method), send: (o) => w.stdin.write(J(o) + '\n'), lose: (m) => { losing = m; }, mute: (m) => { muting = m; }, cut, tries: () => tries,
    /** the link stands again, and the wrapper has asked for what was said meanwhile (its one list a link) */
    back: async () => { const n = stood, asked = () => given.filter((m) => m.method === 'thread/queue/list').length, had = asked(); down = false; return await until(() => stood > n) && until(() => asked() > had); },
    answers: () => events('peer_message_result').map((p) => (p.ok ? `${p.mode}${p.jump ? ' ' + p.jump.did : ''}` : `${p.mode || 'back'}: ${p.reason}${p.maybe ? ' (maybe)' : ''}`)), told: () => events('jump_notice').map((p) => p.jump.lost || (p.jump.unsure ? 'not known' : 'stopped')),
    /** the turns, by their words, in the order in which they began */
    ran: () => recs.filter((r) => J(r).includes('working on: ')).map((r) => /working on: ([^"\\]*)/.exec(J(r))[1]).filter((x, i, l) => l.indexOf(x) === i),
    turn: async (text) => { const n = events('task_started').length; S.send(person(text)); return until(() => events('task_started').length > n && !!side().activeTurnId); },
    /** a new name is asked for and its answer read: so is every answer to what was asked before it */
    readOn: async () => { const name = 'here ' + given.length; S.send({ type: 'set-thread-name', name }); return until(() => recs.some((r) => r.type === 'wrapper_meta' && r.payload.threadName === name)); },
  };
  let f; const up = await until(() => !!side().threadId);
  try { f = await run(S); } catch (e) { f = { threw: e.message }; }
  const look = { up, ...f, tail: (() => { try { return fs.readFileSync(path.join(d, 'codex-chat-wrapper.log'), 'utf8').split('\n').filter((l) => /jump|interrupt|reconnect|peer/.test(l)).slice(-6).map((l) => l.slice(25, 200)); } catch { return []; } })() };
  const ends = [w, prog].map((k) => new Promise((r) => { if (k.exitCode !== null || k.signalCode !== null) r(); else { k.on('close', r); k.kill('SIGKILL'); } })); await Promise.all(ends); if (conn) conn.destroy(); machine.close();
  return look;
};
const HEADED = `[jump · now · from ${FROM}: your running turn was stopped; what it did stays]`;
const stopped = async (S) => { await S.turn('HOLD-A the long thing'); S.meant = S.side().activeTurnId; S.send(now); await until(() => S.given('turn/interrupt').length > 0); };

// ── H's world, whose frames W is given ──
const LADDER = 'src/server/conversation-deliver.js', LSRC = read(LADDER), D0 = require(path.join(REPO, LADDER)), ASK = require('../src/server/hub-act-ask.js'); let worlds = 0;
/** the real ladder over one chat there · `caps`: what its wrapper says · `machine`: what that machine was asked for */
const ladder = ({ DELIVER = D0, caps, busy = false, mode = 'chat', backend = 'codex', link = null, inbox = false, list = null } = {}) => {   // `list`: that machine's «Hub automation», judged by the real asker; `cards`: what the owner is asked, `lines`: what its Activity holds
  const dataDir = path.join(T, 'l' + ++worlds); fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
  const s = { [backend === 'claude' ? 'claudeSessionId' : 'backendSessionId']: CID, name: 'beta', mode, backend, cwd: '/tmp', host: 'h-far', _isStreaming: busy, _turnStateSeen: true, _lastPtyDataAt: Date.now(), ...(link ? { _remoteState: link } : {}) }, frames = [], machine = [], spends = [], released = [], cards = [], lines = [];
  s.pty = { write: (l) => frames.push(JSON.parse(String(l))) };
  if (caps) fs.writeFileSync(path.join(dataDir, 'session-buffers', 'w-beta.json'), J({ pid: process.pid, startedAt: Date.now(), mode, caps }));
  const hosts = { get: (id) => ({ id, name: 'far', transport: 'ssh' }), list: () => [], noteAct: (id, l) => lines.push(`${l.op} by ${l.by}: ${l.ok}${l.ask ? ' ' + l.ask : ''}`),
    deviceBounded: async () => ({ helloInfo: () => ({ capabilities: ['peer-state', 'peer-post-wait'] }), peerPost: async (x) => { machine.push(x.cid); return inbox ? { ok: true, peerName: 'beta' } : { ok: false, reason: 'no live inbox for this conversation on this machine' }; }, peerState: async () => ({ live: false, inbox: false }) }) };
  if (list) hosts.hubActs = ASK.create({ hosts, settingOf: () => list, userTodos: { add: (key, it) => { cards.push(it); return { id: 't-' + cards.length }; }, setStatus: () => { }, get: () => null, list: () => [] } });
  const deliver = DELIVER.create({
    dataDir, activeSessions: new Map([['w-beta', s]]), serverSetting: () => undefined, emitPeerCard: () => { }, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }) },
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: { n: 1 } }), noteSpend: (c) => spends.push(c), releaseSpend: (c) => released.push(c || {}),
    getHosts: () => hosts,
    getConvIndex: () => ({ ownerHost: () => 'h-far' }),
  });
  return { s, deliver, frames, machine, spends, released, cards, lines, says1: (answer) => hosts.hubActs.answer(hosts.hubActs.list()[0].askId, { answer, by: 'user' }), send: (more = {}) => deliver.deliverToConversation(CID, WORDS, { kind: 'peer', fromName: FROM, ...more }), says: (level) => { const v = deliver.jumpVerdict(CID, level); return v.ok ? v.outcome : `${v.code}: ${v.why}`; } };
};
const redHub = (tag, ...edits) => M.load(LADDER, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), LSRC), tag);

// ── W ──
const { heldKind } = require('../src/job-model.js'), { letInOf } = require('../src/server/stash-handover.js'), { starts } = require('../src/server/input-road.js');
const caps = await scene(W0, async (S) => ({ caps: S.side().caps || {} })), SAYS = caps.caps || {};
ok(caps.up && SAYS.peerThere === true && J(SAYS.jumpLevels) === '["now"]', '① the wrapper of a chat whose program runs on another machine says in its side file that it takes a message there, and serves «now» alone', caps);
const plain = ladder({ caps: SAYS }), sentAt = await plain.send(), FRAME = plain.frames[0] || {};

const [idle, busy, n0, nR, l0, lR, m0, mR, d0, dR, e0, eR, g0, gR, p0, pR, u0, uR] = await Promise.all([
  scene(W0, async (S) => { S.send(FRAME); await until(() => S.answers().length > 0); return { answers: S.answers(), starts: S.given('turn/start').map(textOf) }; }),
  scene(W0, async (S) => { await S.turn('HOLD-A the long thing'); S.send(FRAME); await until(() => S.answers().length > 0); return { answers: S.answers(), adds: S.given('thread/queue/add').map(textOf), stops: S.given('turn/interrupt').length }; }),
  ...[W0, RED.none].map((w) => scene(w, async (S) => { await S.turn('HOLD-A the long thing'); S.meant = S.side().activeTurnId; S.send(now); await until(() => S.answers().length > 0); if (S.itself) await until(() => S.ran().length > 1); return { answers: S.answers(), stops: S.given('turn/interrupt').map((m) => m.params.turnId === S.meant), ran: S.ran(), told: S.told() }; })),
  ...[W0, RED.bounds].map((w) => scene(w, async (S) => {
    S.lose('turn/interrupt'); await stopped(S); const had = S.tries(); await until(() => S.tries() >= had + 4); await sleep(700);   // …longer than both bounds of the act, by tries of the link that failed as well
    const meanwhile = S.answers().length; await S.back(); await until(() => S.ran().length > 1, S.itself ? LONG : 1500); await S.readOn();
    return { meanwhile, answers: S.answers(), stops: S.given('turn/interrupt').map((m) => `${m.params.turnId === S.meant}${m.lost ? ' lost' : ''}`), ran: S.ran(), told: S.told() };
  })),
  ...[W0, RED.nobody].map((w) => scene(w, async (S) => {
    S.mute('turn/interrupt'); await stopped(S); await until(() => S.answers().length > 1); const before = S.answers(); S.cut(); await S.back(); await S.readOn(); await until(() => S.given('turn/interrupt').length > 1, S.itself ? 400 : LONG);
    if (!S.itself) await until(() => !S.side().activeTurnId, 3000); return { before, stops: S.given('turn/interrupt').length, runs: S.side().activeTurnId === S.meant, told: S.told() };
  })),
  ...[W0, RED.late].map((w) => scene(w, async (S) => {
    await S.turn('HOLD-A the long thing'); S.cut(); await until(() => S.events('_remote_state').some((r) => r.state === 'reconnecting')); S.send(now); await until(() => S.answers().length > 0, S.itself ? LONG : 300);
    const answers = S.answers(); await S.back(); await S.readOn(); await until(() => S.given('thread/queue/add').length > 0, S.itself ? 400 : LONG); return { answers, adds: S.given('thread/queue/add').length, stops: S.given('turn/interrupt').length };
  })),
  ...[W0, RED.bounds].map((w) => scene(w, async (S) => {
    S.ends('turn/completed'); await stopped(S); await until(() => S.tries() > 3); await sleep(700); const meanwhile = S.answers().length; await S.back(); await until(() => S.ran().length > 1, S.itself ? LONG : 1500); await S.readOn();
    return { meanwhile, answers: S.answers(), stops: S.given('turn/interrupt').length, ran: S.ran(), told: S.told() };
  })),
  ...[LONGER, RED.given].map((w) => scene(w, async (S) => {
    S.lose('turn/interrupt'); await stopped(S); const had = S.tries(); await until(() => S.tries() >= had + 4); await sleep(900); const meanwhile = S.answers().length; await S.back(); await until(() => S.ran().length > 1, S.itself ? LONG : 1500); await S.readOn();
    return { meanwhile, answers: S.answers(), stops: S.given('turn/interrupt').map((m) => `${m.params.turnId === S.meant}${m.lost ? ' lost' : ''}`), ran: S.ran(), told: S.told() };
  })),
  ...[PRESSED, RED.forgot].map((w) => scene(w, async (S) => {   // that Stop could not take the message out of the queue (its ask is lost), so it rides on the act's own, and the act ends beside it
    S.mute('turn/interrupt'); await stopped(S); S.mute('thread/queue/delete'); S.send({ type: 'interrupt' }); await until(() => S.told().includes('bound')); const before = S.given('turn/interrupt').length; S.cut(); await S.back(); await S.readOn();
    await until(() => S.given('turn/interrupt').length > 1, S.itself ? LONG : 1500); if (S.itself) await until(() => !S.side().activeTurnId); return { before, stops: S.given('turn/interrupt').length, runs: S.side().activeTurnId === S.meant };
  }, { bound: 1500 })),
  ...[STILL, RED.stays].map((w) => scene(w, async (S) => {
    S.stall('turn/interrupt'); await stopped(S); await until(() => S.answers().length > 1 || S.events('jump_result').length > 0); S.flows(); await until(() => !S.side().activeTurnId); await S.readOn(); return { answers: S.answers(), did: S.events('jump_result').map((x) => x.did), told: S.told(), ran: S.ran() };
  })),
]);
ok(idle.up && J(idle.answers) === '["turn"]' && J(idle.starts) === J([WORDS]), '② the frame that the hub wrote, at rest: it opens one turn there with these words, and that is its answer', idle);
ok(busy.up && J(busy.answers) === '["queued"]' && J(busy.adds) === J([WORDS]) && busy.stops === 0, '② …beside a turn that runs: it waits in that program\'s queue, and nothing is stopped', busy);
ok(n0.up && J(n0.answers) === '["queued stopped"]' && J(n0.stops) === '[true]' && n0.ran[1] === HEADED && J(n0.told) === '["stopped"]', '③ «now»: one stop, which names the turn it means; the message runs next, and the receiver is told once', n0);
ok(nR.up && /^\["undelivered: this agent's wrapper serves no «now» jump/.test(J(nR.answers)) && nR.stops.length === 0, '③ RED (no level there, as the release has it): refused, its words back', nR);
ok(l0.up && l0.meanwhile === 1 && J(l0.answers) === '["queued stopped"]' && J(l0.stops) === '["true lost","true"]' && l0.ran[1] === HEADED && J(l0.told) === '["stopped"]', '④ the link went with the stop on it, for longer than the act\'s bounds: asked again once it stands, for that very turn; the message runs, and nothing came back', l0);
ok(lR.up && lR.answers.some((x) => x.startsWith('back: ')) && lR.told.includes('bound') && !lR.ran.includes(HEADED), '④ RED (the bounds run on while the link is down): the message comes back, though a moment later all would have been done', lR);
ok(m0.up && m0.before.length === 2 && m0.before[1].startsWith('back: the running turn did not stop') && m0.stops === 1 && m0.runs && J(m0.told) === '["stopped","bound"]', '⑤ nobody answered the stop: the message went back and that is said; the link goes then and stands again, and no stop is asked for nobody: the turn runs on', m0);
ok(mR.up && mR.stops === 2 && !mR.runs, '⑤ RED (its stop is still owed): it is asked again on the next link, and the turn is cut for a message that went back long ago', mR);
ok(d0.up && J(d0.answers) === '["undelivered: the connection to its machine is down"]' && d0.adds === 0 && d0.stops === 0, '⑥ it comes while the link is down: back at once, by its name, and nothing of it is asked there once the link stands', d0);
ok(dR.up && dR.answers.length === 0 && dR.adds === 1, '⑥ RED (taken all the same): it is put into that queue a while later, when «at once» is long over', dR);
ok(e0.up && e0.meanwhile === 1 && J(e0.answers) === '["queued stopped"]' && e0.stops === 1 && e0.ran[1] === HEADED && J(e0.told) === '["stopped"]', '⑫ the turn is over and the link goes before the message begins, for longer than its bound: it begins once the link is back, and nothing came back', e0);
ok(eR.up && eR.answers.some((x) => x.startsWith('back: ')) && !eR.ran.includes(HEADED), '⑫ RED (that bound runs on): the message comes back, though its turn was free for it', eR);
ok(g0.up && g0.meanwhile === 1 && J(g0.answers) === '["queued stopped"]' && J(g0.stops) === '["true lost","true"]' && g0.ran[1] === HEADED && J(g0.told) === '["stopped"]', '⑬ the link is away for longer than the stop\'s own time: nobody refused it, so the act stands, and it is asked again for that turn', g0);
ok(gR.up && gR.answers.some((x) => x.startsWith('back: ')) && !gR.ran.includes(HEADED), '⑬ RED (no answer in its time taken for an answer): the act ends while nobody can speak, and the message comes back', gR);
ok(p0.up && p0.before === 1 && p0.stops === 2 && !p0.runs, '⑭ a person\'s Stop rides on the act\'s ask, and the act ends: on the next link it is asked again, for the person, and the turn stops', p0);
ok(pR.up && pR.before === 1 && pR.stops === 1 && pR.runs, '⑭ RED (whoever else wants that turn stopped): the person\'s Stop is forgotten with the act', pR);
ok(u0.up && u0.answers.length === 2 && /^back: .*nobody answered what became of the message \(maybe\)$/.test(u0.answers[1]) && J(u0.did) === '["unknown"]' && J(u0.told) === '["stopped","not known"]' && !u0.ran.includes(HEADED), '⑮ the network stands still behind the stop, and neither the row\'s delete nor the list is answered: «not known» to the sender and the receiver. Here both arrived in the end, and the message never ran', u0);
ok(uR.up && uR.answers.length === 1 && J(uR.did) === '["kept"]' && !uR.ran.includes(HEADED), '⑮ RED (as it was): «it stays there and runs when the queue reaches it», and it was lost without a word', uR);

// ── H ──
ok(sentAt.ok === true && sentAt.lane === 'rpc-queue' && plain.frames.length === 1 && FRAME.type === 'peer-message' && FRAME.text === WORDS && plain.machine.length === 0 && plain.spends.length === 1, '⑦ the hub writes ONE frame into the wrapper that runs here, one turn is counted, and that machine is asked nothing', { sentAt, frames: plain.frames.length, machine: plain.machine });
const old = ladder({ caps: SAYS, DELIVER: redHub('as-the-release', ["(wc, s) => !!wc.peerMessage && (!s.host || !!wc.peerThere), { far: true })", "(wc) => !!wc.peerMessage)"], ['return s && capsOf(s.backend).peerDelivery === \'rpc-queue\' ? null : ownerHostOf(cid); }', 'return ownerHostOf(cid); }']) }), oldAt = await old.send();
ok(old.frames.length === 0 && old.machine.length === 1 && oldAt.notRunning === true && /no live inbox/.test(oldAt.reason), '⑦ RED (the release\'s finder): that machine is asked for an inbox, and the sender reads that a conversation that runs does not', { oldAt, frames: old.frames.length });
const wait = ladder({ caps: SAYS, busy: true }), waitAt = await wait.send(), notice = ladder({ caps: SAYS, busy: true }), noticeAt = await notice.send({ kind: 'notification' });
ok(waitAt.ok === true && waitAt.queued === true && wait.frames.length === 1 && noticeAt.ok === true && noticeAt.steered === true && notice.frames[0].kind === 'notification', '⑦ beside a turn that runs a message waits behind it, and a notice of VibeSpace joins that turn, as here', { waitAt, noticeAt });
const { peerThere, ...older } = SAYS, was = ladder({ caps: { ...older, jumpLevels: [] } }), wasAt = await was.send(), term = ladder({ caps: SAYS, mode: 'terminal' }), termAt = await term.send();
ok(peerThere === true && was.frames.length + was.machine.length + was.spends.length === 0 && !wasAt.ok && !wasAt.notRunning && /is running on another machine.*takes none for it \(a Codex conversation takes them once its session was restarted\)/.test(wasAt.reason), '⑧ a wrapper of an older VibeSpace that still runs: nothing is written, nobody is asked, and the sender reads that it runs and what helps', { wasAt, frames: was.frames.length });
ok(term.frames.length + term.machine.length === 0 && !termAt.ok && !termAt.notRunning && /running in a terminal/.test(termAt.reason) && term.deliver.wakeBlock(CID)?.cause === 'terminal' && was.deliver.wakeBlock(CID)?.cause === 'predates' && plain.deliver.wakeBlock(CID) === null, '⑧ …and a Codex terminal there is said to be one; a wake is parked for neither, for none could ever go', { termAt, blocks: [term, was, plain].map((x) => x.deliver.wakeBlock(CID)) });
const any = ladder({ caps: { ...older, jumpLevels: [] }, DELIVER: redHub('any-wrapper', ['(!s.host || !!wc.peerThere), { far: true })', '(!s.host || true), { far: true })']) }); await any.send();
ok(any.frames.length === 1, '⑧ RED (whatever its wrapper says): an older one is given a frame', any.frames.length);
const link = { state: 'reconnecting', at: Date.now() }, off = ladder({ caps: SAYS, link }), offAt = await off.send(), offR = ladder({ caps: SAYS, link, DELIVER: redHub('link-not-asked', ['const away = () => (linkDownWord(s) ?', 'const away = () => (false ?']) }), offRAt = await offR.send();
ok(!offAt.ok && !offAt.notRunning && offAt.reason === 'the connection to its machine is down right now' && off.frames.length === 0 && off.spends.length === 0 && off.released.length === 1 && heldKind(offAt) === 'machine-away' && read('src/jobs.js').includes("const WAKE_OWED_KINDS = ['not-running', 'rate-floor', 'hub-stopping', 'machine-away'];") && off.deliver.peerReachable(CID) === false && off.deliver.wakeBlock(CID) === null && plain.deliver.peerReachable(CID) === true, '⑨ the link to its machine is down, as the hub knows: nothing is written, the charge goes back, and the sender reads why; a job\'s result is owed its wake for it, and the look at what waits goes on till the link is back', { offAt, frames: off.frames.length, spends: off.spends.length, released: off.released.length });
ok(offRAt.ok === true && offR.frames.length === 1 && offR.spends.length === 1, '⑨ RED (the link not asked): it is said to run now, and counted, while it waits in the wrapper for nobody knows how long', offRAt);
const jump = (o) => ladder({ caps: SAYS, busy: true, ...o }), j = jump(), jAt = await j.send({ jump: 'now', jumpShared: true, jumpFrom: 'a0a0a0a0-1111-4000-8000-000000000001', jumpId: 'j-1' });
ok(j.says('now') === 'jump' && jAt.ok === true && jAt.jumpHanded === 'now' && j.frames.length === 1 && j.frames[0].jump === 'now' && ladder({ caps: SAYS }).says('now') === 'idle', '⑩ «now» is served there: one frame with the level; with no turn running it is the wake it is', { jAt, says: j.says('now') });
ok(/^jump-unserved: .*a «kill» jump does not reach that machine/.test(j.says('kill')) && /^jump-unserved: .*a «gap» jump does not reach that machine/.test(j.says('gap')) && /^jump-unserved: the connection to its machine is down right now/.test(jump({ link }).says('now')) && /^jump-unserved: .*whose VibeSpace process says so \(one started before VibeSpace was updated does once its session was restarted\)/.test(jump({ caps: { ...older, jumpLevels: [] } }).says('now')) && /^jump-unserved: /.test(jump({ mode: 'terminal' }).says('now')), '⑩ by force and «gap» are refused by name; so is «now» while the link is down, by an older wrapper and in a terminal', ['kill', 'gap'].map((l) => j.says(l)));
const THERE = { backend: 'claude', caps: { jumpLevels: ['now'] }, inbox: true }, claude = ladder(THERE), cAt = await claude.send(), none = ladder({ ...THERE, DELIVER: redHub('no-machine', ["return s && capsOf(s.backend).peerDelivery === 'rpc-queue' ? null : ownerHostOf(cid); }", 'return s ? null : ownerHostOf(cid); }']) }), nAt = await none.send();
ok(cAt.ok === true && cAt.lane === 'remote-message' && claude.machine.length === 1 && claude.frames.length === 0, '⑪ a Claude chat there: its message goes to its own inbox on that machine, as before', cAt);
ok(!nAt.ok && none.machine.length === 0, '⑪ RED (no machine is asked for a chat that has a window here): it reaches nobody', nAt);
const AGENT = 'agent:claude:c1', NOW = { jump: 'now', jumpShared: true, jumpFrom: 'a0a0a0a0-1111-4000-8000-000000000001', jumpId: 'j-1', by: AGENT }, went = (L) => `${L.frames.length} written, ${L.cards.length} asked, ${L.spends.length} counted`, asked = async (L, answer, o = {}) => { const p = L.send({ by: AGENT, ...o }); await until(() => L.cards.length > 0 || L.frames.length > 0); const held = L.frames.length; if (L.cards.length) await L.says1(answer); return { r: await p, held }; };
const never = ladder({ caps: SAYS, list: 'nobody' }), nv = await never.send({ by: AGENT }), always = ladder({ caps: SAYS, list: 'everyone' }), al = await always.send({ by: AGENT }), own = ladder({ caps: SAYS, list: 'nobody' }), ow = await own.send({ spendReason: 'owner-group-wake' });
ok(!nv.ok && nv.code === 'hub_act_denied' && !nv.notRunning && /its Hub automation list is Never/.test(nv.reason) && went(never) === '0 written, 0 asked, 0 counted' && never.released.length === 1 && al.ok === true && went(always) === '1 written, 0 asked, 1 counted' && J(always.lines) === J([`peer-post by ${AGENT}: true`]) && ow.ok === true && went(own) === '1 written, 0 asked, 1 counted', '⑯ Never: an agent\'s message is not written there, and its sender reads whose word that is; Always: it goes, one line of that machine\'s Activity; a person\'s own message is that person\'s act', { nv, never: went(never), al, lines: always.lines, ow });
const yes = ladder({ caps: SAYS, list: 'ask' }), ye = await asked(yes, 'once'), no = ladder({ caps: SAYS, list: 'ask' }), de = await asked(no, 'deny'), card = yes.cards[0] || {};
ok(ye.held === 0 && ye.r.ok === true && went(yes) === '1 written, 1 asked, 1 counted' && card.action?.type === 'hub-act-ask' && card.action.kind === 'input' && !J(card).includes(WORDS) && J(yes.lines) === J([`peer-post by ${AGENT}: true allowed`]) && de.held === 0 && !de.r.ok && /the user denied it/.test(de.r.reason) && went(no) === '0 written, 1 asked, 0 counted', '⑯ «ask me each time»: the same card as for a Claude there, without the words; it goes at the person\'s yes, and not at a no', { ye, yes: went(yes), card, lines: yes.lines, de });
const CL = { backend: 'claude', caps: { jumpLevels: ['now'] }, busy: true }, cn = ladder({ ...CL, list: 'nobody' }), cy = ladder({ ...CL, list: 'ask' }), cj = await asked(cy, 'once', NOW), kn = ladder({ caps: SAYS, busy: true, list: 'ask' }), kj = await asked(kn, 'deny', NOW), UNASKED = redHub('unasked', ["await require('./hub-act-ask.js').askFirst(hosts, hid, act,", 'await (async () => null)(hosts, hid, act,']), un = ladder({ caps: SAYS, list: 'nobody', DELIVER: UNASKED }), uc = ladder({ ...CL, list: 'ask', DELIVER: UNASKED }); await un.send({ by: AGENT }); await uc.send(NOW);
ok(/^jump-unserved: .*its Hub automation list is Never.*nothing was sent/.test(cn.says('now')) && cj.held === 0 && cj.r.ok === true && cj.r.jumpHanded === 'now' && went(cy) === '1 written, 1 asked, 1 counted' && !kj.r.ok && kj.r.refused === 'jump' && kj.r.code === 'hub_act_denied' && went(kn) === '0 written, 1 asked, 0 counted', '⑯ «now» asks the same, for a Claude there and for a Codex: with Never it is refused before anything is posted', { cy: went(cy), kn: went(kn), cj, kj, cn: cn.says('now') });
ok(un.frames.length === 1 && uc.frames.length === 1 && uc.cards.length === 0, '⑯ RED (the list not asked): both are written there, whatever the owner has set', { un: went(un), uc: went(uc) });
const came = ladder({ caps: SAYS, busy: true, list: 'everyone' }); await came.send({ by: AGENT }); came.deliver.settleRpcDelivery(CID, { ok: true, mode: 'queued' }); came.deliver.noteHandedBack(CID, WORDS, 'dropped by Stop before it was delivered'); const kept = came.deliver.stashEntries(CID).map((e) => e.letIn);
const again = ladder({ caps: SAYS, list: 'ask' }), ag = await again.send({ letIn: 'h-far' }), other = ladder({ caps: SAYS, list: 'ask' }), ot = await asked(other, 'deny', { letIn: 'h-other' }), since = ladder({ caps: SAYS, list: 'nobody' }), si = await since.send({ letIn: 'h-far' }), of = (...x) => letInOf({ shownStashed: x.map((letIn) => ({ letIn })) });
ok(J(kept) === '["h-far"]' && ag.ok === true && went(again) === '1 written, 0 asked, 1 counted' && !ot.r.ok && other.cards.length === 1 && !si.ok && since.frames.length === 0, '⑰ words that went there and came back bear the machine that let them in: they are handed over with no second ask; one that another machine let in is asked about, and a Never set since holds', { kept, ag, ot, si });
ok(of('h-far', 'h-far') === 'h-far' && of('h-far', undefined) === null && of() === null && letInOf({ shownStashed: [{ letIn: 'h-far' }], jobs: [{}], jobsText: 'x' }) === null && letInOf({ shownParked: [{ _retry: { letIn: 'h-far' } }] }) === 'h-far', '⑰ a hand-over\'s frame is let in already only where all of it is: one new word among it, and the list is asked');
/** …and each call by which a hand-over goes without a press hands that word on: the reasons of those that do not. The press is the person's own act, and that machine's list is not asked for it */
const HANDS = read('src/server/stash-handover.js'), bare = (text, from) => { const at = text.indexOf(from), body = at < 0 ? '' : text.slice(at, text.indexOf('\n  }\n', at)), wait = /const wait = \{[^\n]*\.\.\.\(letInOf\(prep\) \? \{ letIn: letInOf\(prep\) \} : \{\}\)/.test(body), calls = [...body.matchAll(/d\.deliverToConversation\((?:cid|to), frame, \{([^\n]*)/g)].map((m) => ({ why: (/spendReason: '([^']+)'/.exec(m[1]) || [])[1], has: m[1].includes('letIn: letInOf(prep)') || (wait && /\.\.\.wait\b/.test(m[1])) })); return { n: calls.length, bare: calls.filter((c) => !c.has).map((c) => c.why) }; };
const NOWS = '  async function handOverNow(', WAKES = '  async function handOverWake(', turnEnd = bare(HANDS, NOWS), resumed = bare(HANDS, WAKES), unsaid = bare(anchored(HANDS, "letIn: letInOf(prep), spendReason: 'urgent'", "spendReason: 'urgent'", 'an urgent one among it'), NOWS);
ok(turnEnd.n >= 4 && J(turnEnd.bare) === '["stash-handover"]' && resumed.n >= 3 && resumed.bare.length === 0 && J(unsaid.bare) === '["urgent","stash-handover"]', '⑰ every call that a hand-over makes by itself says which machine has let its words in, also with an urgent one among them; RED (the urgent one without it): it is named', { turnEnd, resumed, unsaid });
const begins = jump(); starts(begins.s); const agy = ladder({ backend: 'antigravity', caps: { peerMessage: true, jumpLevels: ['gap', 'now', 'kill'] } }), agAt = await agy.send();
ok(/^jump-unserved: .*it is still starting: ask again in a moment/.test(begins.says('now')) && !agAt.ok && !agAt.notRunning && agy.frames.length === 0 && /takes none for it \(a Codex conversation/.test(agAt.reason), '⑱ a chat there that is still starting: ask again in a moment; an Antigravity chat is told of as it is, and no restart of it is promised to help', { b: begins.says('now'), agAt });
report();
