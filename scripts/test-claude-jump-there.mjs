#!/usr/bin/env node
// test-claude-jump-there — A MESSAGE THAT JUMPS THE QUEUE REACHES A CLAUDE ON ANOTHER MACHINE (row B-60a0, 主开发 r18712, lane bl-paired-term). «now» stops the running turn there and the message runs
// first. Between this machine and that one stands a link that can die at any moment: a stop that comes late would stop whatever runs then, and a message given twice runs twice.
// THE REAL WRAPPER (data/bin/chat-wrapper.js; its pauses made short) over a STAND-IN LINK, as scripts/test-wrapper-link-doubt.mjs has it: a program that hands on or swallows what it is given, and
// passes on the output that the leg writes for the program behind it. No agent program is started. The hub's half: scripts/test-claude-jump-hub.mjs, scripts/test-msg-jump.mjs; the whole road with
// the built agent, an older one too: scripts/test-claude-jump-road.mjs.
//  ① asked to stop, that program answers: only then is it said, and the message goes first, stamped, listed until its turn names it · RED: said at the asking · RED: gone from the list before · RED: no stamp, so its own turn does not name it
//  ② the level is served once that program has named a message, and by the device agent alone (never the ssh keeper); before that it is refused, its words back · RED: served at the start · a link that does not stand yet takes none · RED
//  ③ the stop did not arrive (that machine counts): never given again, the turn goes on, the message goes back once and one line says so · RED: given again
//  ④ nobody can say whether it arrived: the same, once its answer has had its time · ⑤ it did arrive: its answer comes with the output owed, and the message runs · RED: given up as the link died; so where the link dies behind the answer, for longer than its bound · RED: the clock runs on
//  ⑥ a message handed over before it, lost with it, goes again: a jump's stop is not the person's · RED: back in the box
//  ⑦ what is typed meanwhile waits behind the message · RED: it is read before it
//  ⑧ the turn ends by itself first: nothing is said of a stop, the message runs as the wake it is; its late answer opens nothing over the turn that began since · RED: «stopped» is said of it
//  ⑨ the message did not arrive: once more, before what was typed behind it · RED: not at all
//  ⑩ nobody can say whether the message arrived: never given again, said to its sender and its receiver, and what waited goes on · RED: nothing said · ⑪ …nor where a count comes after that word · RED: given again
//  ⑫ a turn of that program's own begins and ends, and the message is not named: not taken for read · RED: it is · its queue names it as begun: it has it
//  ⑬ no answer in time: that link is ended, so what had not arrived never will · RED: it stays open
//  ⑭ a person's Stop meanwhile: the message goes back, that is said, nothing else runs · ⑮ the program ends meanwhile: back, said once
// A scene waits for what happened, never for a time; what must not come is given a moment (HOLD). One that does not form is one red line by that name.
// Run: node scripts/test-claude-jump-there.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker(), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const T = scratchDir('jump-there'), MUT = mutantCopies('jump-there', REPO), kids = new Set();
process.on('exit', () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } });   // this suite's own wrappers, by their handles; a link ends with its input
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), LONG = 20000, HOLD = 500;
const until = async (fn, ms = LONG) => { for (const end = Date.now() + ms; ; await sleep(10)) { const v = fn(); if (v || Date.now() > end) return !!v; } };
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const CLEAN = { ...process.env, HOME: HOMEN, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
for (const k of Object.keys(CLEAN)) if (/^CLAUDE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN[k];

// ── the wrapper and its copies ──
const FILE = 'data/bin/chat-wrapper.js', SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const QUICK = anchored(anchored(SRC, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two links'), 'const DOUBT_MS = 2000,', 'const DOUBT_MS = 100,', 'said soon');
const CW = MUT.write(FILE, QUICK, 'quick'), red = (tag, ...edits) => MUT.write(FILE, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), QUICK), tag);
const RED = {
  said: red('said', ["  else if (JUMP_THERE) { askStop(entry); if (!entry.handedBack) answer('queued', { did: 'asked' }); }\n", '']),
  list: red('list', ['(JUMP_THERE && jumpAwait ? [jumpAwait, ...promptQueue] : promptQueue)', 'promptQueue']),
  stamp: red('stamp', [', ...(JUMP_THERE ? { uuid: randomUUID() } : {}) } };', ' } };']),
  early: red('early', ["byAgent && initNamesSeen ? ['now'] : []", "['now']"]),
  down: red('down', [SRC.split('\n').find((l) => l.startsWith('  if (JUMP_THERE && !shuttingDown && (!child')) + '\n', '']),
  again: red('again', ['if (JUMP_THERE && isAsk(lineOf(l))) askLost(l); else sendChild(l);', 'sendChild(l);']),
  gives: red('gives-up', ['  awaitStopWord(false);   // r18712\n', '  if (asking()) askLost(asking().line);\n']),
  clock: red('clock', ['  awaitStopWord(false);   // r18712\n', '']),
  box: red('box', [" && !isAsk(o); };", '; };']),
  hands: red('hands', ['&& !stopping && !jumpRestart && !asking()) { handOver(', '&& !stopping && !jumpRestart) { handOver(']),
  late: red('late', ["  if (msg.type === 'control_response' && act.ended) { act.there.id = ''; return; }\n", '']),
  typed: red('typed', ['!(jumpAwait && jumpAwait.line === line) && (isJumps(o) || moved || typed())', '(moved || typed())']),
  silent: red('silent', ['jumpAwait.unsure = false; else jumpUnsure(); }', 'jumpAwait.unsure = false; }']),
  twice: red('twice', ['(isJumps(o) || moved || typed())', '(moved || typed())']),
  guess: red('guess', ['{ q.unsure = true; armDoubts(); }', '{ jumpAwait = null; publishQueue(); }']),
  open: red('open', [SRC.split('\n').find((l) => l.startsWith('    if (act.there.feed === feed && !act.there.cut')) + '\n', '']),
};

// ── the stand-in link: `out` is the program's output (the leg writes it), `in` what the program was given, `eaten` what the link swallowed, `err` what the link says beside its own words. The n-th link: `up.n` it has begun (in
// it: the names it was given), `eats.n` it swallows, `quiet.n` it does not say its word, `drop.n` it ends; `down`: none begins ──
const LINK = `const fs = require('fs'), d = process.env.LD_DIR, has = (f) => fs.existsSync(d + '/' + f), word = process.env.LD_WORD, at = { out: Number(process.argv[2]), err: 0 }; let took = 0, n = 0, said = false;
const pour = (f, to) => { const b = fs.readFileSync(d + '/' + f); if (b.length > at[f]) { to.write(b.subarray(at[f])); at[f] = b.length; } };
process.stdin.on('data', (x) => { took += x.length; fs.appendFileSync(d + (has('eats.' + n) ? '/eaten' : '/in'), x); }); process.stdin.on('end', () => process.exit(0));
const t = setInterval(() => {
  if (!n) { if (has('down')) return; n = 1; while (has('up.' + n)) n++; }
  if (has('drop.' + n)) { clearInterval(t); process.stderr.write(/agentd/.test(word) ? '[agentd-attach] took ' + took + ' bytes of its input\\n' : '', () => process.exit(3)); return; }
  if (!said && word && !has('quiet.' + n)) { said = true; process.stderr.write(word + '\\n'); }
  pour('out', process.stdout); pour('err', process.stderr); if (!has('up.' + n)) fs.writeFileSync(d + '/up.' + n, String(process.env.VIBESPACE_INPUT_NAMES));
}, 5);`;
const LINK_FILE = path.join(T, 'link.cjs'); fs.writeFileSync(LINK_FILE, LINK);
const AGENT = '[agentd-attach] attached sid=x pid=1 existing=true offset=0', KEEPER = '[keeper] attached sid=x';
const CONV = 'c0ffee00-0000-4000-8000-000000000001', U = (id) => 'e2e00000-0000-4000-8000-' + Buffer.from(id.padStart(6, '0')).toString('hex'), WORDS = 'stop that and read this first', FROM = 'worker one';
const said = (id, more = {}) => J({ uuid: U(id), type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'the words of ' + id }] }, webui_msg_id: id, ...more }), steer = { webui_steer: true };
const state = (s) => ({ type: 'system', subtype: 'session_state_changed', state: s }), init = (...uuids) => ({ type: 'system', subtype: 'init', session_id: CONV, ...(uuids.length ? { user_message_uuids: uuids } : {}) });
const RESULT = { type: 'result', subtype: 'success', is_error: false, session_id: CONV }, STOPPED = { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', session_id: CONV };
const SPOKE = { type: 'assistant', message: { id: 'msg_1', role: 'assistant', model: 'm', content: [{ type: 'text', text: 'on it' }] } }, ITSELF = [state('running'), init(), SPOKE, RESULT, state('idle')];

let seq = 0;
/** one conversation over such links → its scene's facts · `given`: what the program was given, by kind, in its order · `told`: the receiver's lines · `back`: what the hub is told of the message · `listed`: how often it stands in the last list */
const scene = async (wrapper, run, { word = AGENT, names = true, bound = 60000 } = {}) => {
  const d = path.join(T, 's' + ++seq), f = {}; fs.mkdirSync(d); const at = (n) => path.join(d, n), text = (n) => { try { return fs.readFileSync(at(n), 'utf8'); } catch { return ''; } };
  fs.writeFileSync(at('err'), ''); fs.writeFileSync(at('out'), [state('running'), init(...(names ? [U('z0')] : [])), RESULT, state('idle')].map((x) => J(x) + '\n').join(''));
  const w = spawn(process.execPath, [wrapper, at('s.buf'), at('s.json'), process.execPath, LINK_FILE, '__VS_OFFSET__'], { env: { ...CLEAN, VIBESPACE_REMOTE_SID: 'jt-' + seq, LD_DIR: d, LD_WORD: word, CLAUDE_WEBUI_JUMP_STOP_MS: String(bound) }, stdio: ['pipe', 'pipe', 'pipe'] });
  kids.add(w); const recs = [], ended = new Promise((r) => w.on('close', r)); let part = '', marks = 0;
  w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const lines = (file) => text(file).split('\n').slice(0, -1).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const kind = (o) => (o.webui_msg_id ? o.webui_msg_id : o.webui_origin === 'jump' ? (o.message.content[0].text === WORDS ? 'message' : 'MESSAGE') : /^vs-jump-\d/.test(o.request_id) ? 'stop' : o.request_id);   // `MESSAGE`: with the line that says that a turn was stopped for it
  const S = {
    recs, text, journal: () => text('chat-wrapper.log'), tells: (l) => fs.appendFileSync(at('err'), l + '\n'), mark: (n) => fs.writeFileSync(at(n), ''), clear: (n) => fs.unlinkSync(at(n)), ended: () => until(() => w.exitCode !== null),
    raw: (o) => w.stdin.write((typeof o === 'string' ? o : J(o)) + '\n'), of: (file, k) => lines(file).filter((o) => kind(o) === k), has: (file, k, ms) => until(() => S.of(file, k).length > 0, ms), kinds: (file) => lines(file).map(kind),
    says: async (...xs) => { const m = 'jt-' + ++marks; fs.appendFileSync(at('out'), xs.concat({ type: 'system', subtype: 'status', ld: m }).map((x) => J(x) + '\n').join('')); return until(() => recs.some((r) => r.ld === m)); },
    writes: (...xs) => fs.appendFileSync(at('out'), xs.map((x) => J(x) + '\n').join('')),
    drops: async (n) => { S.mark('drop.' + n); return until(() => fs.existsSync(at('up.' + (n + 1)))); },
    listed: () => { const q = recs.findLast((r) => r.type === 'queue_changed'); return q ? q.items.filter((x) => x.kind === 'peer').length : 0; }, caps: () => { try { return JSON.parse(text('s.json')).caps.jumpLevels || null; } catch { return null; } },
    told: () => recs.filter((r) => r.type === 'jump_notice').map((r) => r.jump.lost || (r.jump.unsure ? 'unsure' : 'runs')), back: () => recs.filter((r) => r.type === 'peer_result' && r.ok === false).map((r) => (r.maybe ? 'maybe' : r.mode || 'back') + (r.text === WORDS ? '' : ' (other words)')),
  };
  f.up = await until(() => recs.some((r) => r.state === 'idle')) && await until(() => S.journal().includes('attached sid=')); if (names && word === AGENT && wrapper !== RED.early) f.served = await until(() => J(S.caps()) === '["now"]');
  Object.assign(f, await run(S));
  if (w.exitCode === null) { S.raw({ type: 'control_request', request_id: 'probe', request: { subtype: 'mcp_status' } }); f.probe = await S.has('in', 'probe'); }   // whatever it was to give before this one has been given
  const out = { f, given: S.kinds('in').filter((k) => k !== 'probe').join(' '), told: S.told().join(), back: S.back().join(), listed: S.listed(), box: recs.filter((r) => r.type === 'queue_dropped').flatMap((r) => (r.items || []).map((x) => x.msgId)).join(), recs, note: S.note, tail: S.journal().split('\n').filter((l) => /jump|input |link|exited/.test(l)).slice(-7).map((l) => l.slice(25, 210)) };
  if (w.exitCode === null) w.kill('SIGKILL'); await ended; return out;
};

// ── the steps ──
const FRAME = { type: 'peer-message', text: WORDS, fromName: FROM, kind: 'peer', jump: 'now', jumpId: 'rec-1' };
const running = async (S) => { S.raw(said('m0')); return { opens: await S.has('in', 'm0'), runs: await S.says(state('running'), init(U('m0')), SPOKE) }; };
/** a turn runs, and the jump asks that program to stop it; `eaten`: the link swallows that */
const asked = async (S, eaten = false) => { const f = await running(S); if (eaten) S.mark('eats.1'); S.raw(FRAME); f.asked = await S.has(eaten ? 'eaten' : 'in', 'stop'); return f; };
const answer = (S, more = {}) => ({ type: 'control_response', response: { subtype: 'success', request_id: (S.of('in', 'stop')[0] || S.of('eaten', 'stop')[0] || {}).request_id, response: { still_queued: [] }, ...more } });
const uuidOf = (S, file = 'in') => (S.of(file, 'MESSAGE')[0] || S.of(file, 'message')[0] || {}).uuid || 'no stamp', gone = (S) => until(() => S.listed() === 0);
/** the message's own turn, from its first word to its end */
const itsTurn = async (S, head = 'MESSAGE') => { const f = { goes: await S.has('in', head) }; f.its = await S.says(state('running'), init(uuidOf(S)), SPOKE); f.named = await gone(S); f.over = await S.says(RESULT, state('idle')); return f; };
/** the second link says how much of the first one's input came as far as that machine: what the program was given, and no more */
const counts = async (S, drop = true) => {
  const n = Buffer.byteLength(S.text('in')); S.mark('quiet.2'); const again = drop ? await S.drops(1) : await until(() => S.text('up.2') !== '');
  S.tells(`[agentd-attach] earlier input ${S.text('up.2').split(' ')[1]}: ${n} bytes arrived, ${n} taken`); const told = await until(() => S.journal().includes(`${n} bytes arrived`)); S.clear('quiet.2');
  return { again, told, stands: await until(() => S.journal().split(AGENT).length === 3) };
};
/** that program's turn is stopped, and the message goes; `eaten`: the link swallows it */
const goes = async (S, eaten = false) => { const f = await asked(S); if (eaten) S.mark('eats.1'); f.stopped = await S.says(answer(S), STOPPED, state('idle')); f.goes = await S.has(eaten ? 'eaten' : 'in', 'MESSAGE'); return f; };

const plain = async (S) => {
  const f = await asked(S); await sleep(HOLD); S.note = { before: S.told().join(), window: S.recs.some((r) => r.type === 'queue_dropped') };
  f.answered = await S.says(answer(S)); S.note.after = S.told().join(); f.stopped = await S.says(STOPPED, state('idle')); f.goes = await S.has('in', 'MESSAGE'); await sleep(50); S.note.listed = S.listed(); S.note.uuid = uuidOf(S);
  return Object.assign(f, await itsTurn(S));
};
const unnamed = async (S) => { const f = await goes(S); f.its = await S.says(state('running'), init(uuidOf(S)), SPOKE, RESULT, state('idle')); await until(() => S.told().length > 1, HOLD); return f; };
const levels = async (S) => { S.note = { first: S.caps() }; S.raw(FRAME); const f = { no: await until(() => S.back().length > 0 || S.of('in', 'message').length > 0) }; S.note.no = S.back().join(); f.names = await S.says(state('running'), init(U('m0')), RESULT, state('idle')); await until(() => S.caps(), HOLD); S.note.then = S.caps(); S.note.said = (S.recs.findLast((r) => r.type === 'queue_changed') || {}).jumps || null; return f; };
/** the next link is up, and has not said that it stands */
const whileDown = async (S) => { const f = await running(S); S.mark('quiet.2'); f.again = await S.drops(1); S.raw(FRAME); await until(() => S.back().length > 0, HOLD); S.clear('quiet.2'); f.stands = await until(() => S.journal().split(AGENT).length === 3); await sleep(HOLD); return f; };
const goesOn = async (S) => ({ on: await S.says(SPOKE, RESULT, state('idle')), next: await S.says(...ITSELF) });
const stopLost = async (S) => { const f = await asked(S, true); Object.assign(f, await counts(S)); await until(() => S.back().length > 0, S.hold || LONG); return Object.assign(f, await goesOn(S)); };
const stopUnknown = async (S) => { const f = await asked(S, true); f.again = await S.drops(1); f.back = await until(() => S.back().length > 0); return Object.assign(f, await goesOn(S)); };
const stopOwed = async (S) => { const f = await asked(S); S.mark('down'); S.mark('quiet.2'); S.mark('drop.1'); S.writes(answer(S), STOPPED, state('idle')); f.gone = await until(() => /reconnect #1/.test(S.journal())); S.clear('down'); f.again = await until(() => S.text('up.2') !== ''); f.read = await until(() => S.recs.some((r) => r.terminal_reason)); S.clear('quiet.2'); await S.has('in', 'MESSAGE', HOLD * 4); return f; };
/** the answer is read, and the link dies for longer than the bound before the turn's end is */
const endOwed = async (S) => { const f = await asked(S); f.answered = await S.says(answer(S)); S.mark('down'); S.mark('drop.1'); f.gone = await until(() => /reconnect #1/.test(S.journal())); await sleep(900); S.writes(STOPPED, state('idle')); S.clear('down'); f.again = await until(() => S.text('up.2') !== ''); f.read = await until(() => S.recs.some((r) => r.terminal_reason)); await S.has('in', 'MESSAGE', HOLD * 2); return f; };
const handedToo = async (S) => { const f = await running(S); S.mark('eats.1'); S.raw(said('h1', steer)); f.handed = await S.has('eaten', 'h1'); S.raw(FRAME); f.asked = await S.has('eaten', 'stop'); Object.assign(f, await counts(S)); f.back = await until(() => S.back().length > 0); await S.has('in', 'h1', HOLD); return f; };
const typedToo = async (S) => { const f = await asked(S); S.raw(said('b1', steer)); f.held = await until(() => S.recs.some((r) => (r.type === 'queue_changed' && J(r).includes('"b1"')) || (r.type === 'input_handover' && J(r).includes('"b1"')))); f.stopped = await S.says(answer(S), STOPPED, state('idle')); Object.assign(f, await itsTurn(S)); f.next = await S.has('in', 'b1'); return f; };
const byItself = async (S) => { const f = await asked(S); f.over = await S.says(RESULT, state('idle')); f.goes = await S.has('in', 'message'); f.late = await S.says(answer(S)); return Object.assign(f, await itsTurn(S, 'message')); };
/** a message handed into that turn has one of its own behind it, and the late answer is read there */
const overAnother = async (S) => { const f = await running(S); S.raw(said('h1', steer)); f.handed = await S.has('in', 'h1'); S.raw(FRAME); f.asked = await S.has('in', 'stop'); f.over = await S.says(RESULT, state('running'), init(U('h1'))); f.late = await S.says(answer(S), SPOKE); S.note = { late: S.told().join() }; f.end = await S.says(RESULT, state('idle')); await until(() => S.of('in', 'message').length + S.of('in', 'MESSAGE').length > 0); return f; };
const lostThen = async (S) => { const f = await goes(S, true); S.raw(said('b1')); f.held = await until(() => S.recs.some((r) => r.type === 'queue_changed' && J(r).includes('"b1"'))); return Object.assign(f, await counts(S)); };
const messageLost = async (S) => { const f = await lostThen(S); await S.has('in', 'MESSAGE', HOLD * 2); if (S.of('in', 'MESSAGE').length) Object.assign(f, await itsTurn(S)); f.next = await S.has('in', 'b1'); return f; };
const messageUnknown = async (S) => { const f = await goes(S, true); S.raw(said('b1')); f.again = await S.drops(1); await until(() => S.told().includes('unsure'), HOLD * 2); f.next = await S.has('in', 'b1'); return f; };
const toldThen = async (S) => { const f = await goes(S, true); f.own = await S.says(...ITSELF); f.told = await until(() => S.told().includes('unsure')); Object.assign(f, await counts(S)); await S.has('in', 'MESSAGE', HOLD); return f; };
const ownTurn = async (S) => { const f = await goes(S); f.own = await S.says(...ITSELF); await until(() => S.told().includes('unsure'), HOLD); return f; };
const begun = async (S) => { const f = await goes(S); f.own = await S.says(state('running'), init(), { type: 'command_lifecycle', command_uuid: uuidOf(S), state: 'started' }, SPOKE, RESULT, state('idle')); f.gone = await gone(S); await sleep(HOLD); return f; };
const noWord = async (S) => { S.mark('quiet.2'); const f = await asked(S, true); await until(() => S.text('up.2') !== '' || S.back().length > 0); S.note = { ended: S.text('up.2') !== '' }; if (!S.note.ended) { S.clear('eats.1'); return f; } Object.assign(f, await counts(S, false)); f.back = await until(() => S.back().length > 0); return Object.assign(f, await goesOn(S)); };
const stopsIt = async (S) => { const f = await asked(S); S.raw({ type: 'control_request', request_id: 'person', request: { subtype: 'interrupt' } }); f.person = await S.has('in', 'person'); f.stopped = await S.says(answer(S), STOPPED, state('idle')); f.back = await until(() => S.back().length > 0); await sleep(HOLD); return f; };
const endsIt = async (S) => { const f = await asked(S); S.writes({ type: '_remote_exit', code: 0 }); f.told = await until(() => /remote session exited on host/.test(S.journal())); S.mark('drop.1'); f.over = await S.ended(); return f; };

const all = async (o) => { const keys = Object.keys(o), out = {}; for (let i = 0; i < keys.length; i += 14) await Promise.all(keys.slice(i, i + 14).map(async (k) => { out[k] = await o[k](); })); return out; };
const held = (fn) => (S) => { S.hold = HOLD; return fn(S); };
const R = await all({
  plain: () => scene(CW, plain), said: () => scene(RED.said, plain), list: () => scene(RED.list, plain), named: () => scene(CW, unnamed), stamp: () => scene(RED.stamp, unnamed),
  levels: () => scene(CW, levels, { names: false }), early: () => scene(RED.early, levels, { names: false }), keeper: () => scene(CW, levels, { word: KEEPER }), down: () => scene(CW, whileDown), downR: () => scene(RED.down, whileDown),
  stopLost: () => scene(CW, stopLost), again: () => scene(RED.again, held(stopLost)), stopUnknown: () => scene(CW, stopUnknown, { bound: 400 }), stopOwed: () => scene(CW, stopOwed), gives: () => scene(RED.gives, stopOwed), endOwed: () => scene(CW, endOwed, { bound: 500 }), clock: () => scene(RED.clock, endOwed, { bound: 500 }),
  handedToo: () => scene(CW, handedToo), box: () => scene(RED.box, handedToo), typedToo: () => scene(CW, typedToo), hands: () => scene(RED.hands, typedToo), byItself: () => scene(CW, byItself), over: () => scene(CW, overAnother), late: () => scene(RED.late, overAnother),
  messageLost: () => scene(CW, messageLost), typed: () => scene(RED.typed, messageLost), unknown: () => scene(CW, messageUnknown), silent: () => scene(RED.silent, messageUnknown), toldThen: () => scene(CW, toldThen), twice: () => scene(RED.twice, toldThen),
  ownTurn: () => scene(CW, ownTurn), guess: () => scene(RED.guess, ownTurn), begun: () => scene(CW, begun), noWord: () => scene(CW, noWord, { bound: 400 }), open: () => scene(RED.open, noWord, { bound: 400 }), stopsIt: () => scene(CW, stopsIt), endsIt: () => scene(CW, endsIt),
});
for (const [k, r] of Object.entries(R)) { const no = Object.entries(r.f).filter(([, v]) => v !== true).map(([x]) => x); if (no.length) ok(false, `SCENE ${k} did not form: ${no.join(', ')}`, { given: r.given, told: r.told, back: r.back, tail: r.tail }); }
const is = (r, given, told, back, more = true) => r.given === given && r.told === told && r.back === back && r.listed === 0 && !!more, show = (r) => ({ given: r.given, told: r.told, back: r.back, listed: r.listed, box: r.box, note: r.note, tail: r.tail });

ok(is(R.plain, 'm0 stop MESSAGE', 'runs', '') && R.plain.note.before === '' && !R.plain.note.window && R.plain.note.after === 'runs' && R.plain.note.listed === 1 && /^[0-9a-f-]{36}$/.test(R.plain.note.uuid) && R.plain.recs.some((r) => r.terminal_reason && r.webui_jump && r.webui_jump.level === 'now'), '① asked to stop, nothing is said and no window opens before that program answers; from then on the turn is a jump\'s stop, and the message goes first, stamped, listed until its own turn names it', show(R.plain));
ok(R.said.note.before === 'runs', '① RED (said as the stop is written): the page says that the turn was stopped while it may still run', show(R.said));
ok(R.list.note.listed === 0, '① RED (listed as on this machine): gone from the list before anything there has named it, and the hub takes that for read', show(R.list));
ok(is(R.named, 'm0 stop MESSAGE', 'runs', '') && R.stamp.told === 'runs,unsure' && R.stamp.back === 'maybe', '① …and by that stamp its turn names it · RED (no stamp): it ran, and is said to be nowhere', { green: show(R.named), red: show(R.stamp) });
ok(R.levels.note.first === null && R.levels.note.no === 'undelivered' && J(R.levels.note.then) === '["now"]' && J(R.levels.note.said) === '["now"]' && R.levels.given === '', '② before that program has named a message the level is not served, and one is refused with its words back, nothing written there; then it is, in the file and in the list\'s own record', show(R.levels));
ok(R.keeper.note.first === null && R.keeper.note.then === null && R.keeper.note.no === 'undelivered', '② on the ssh keeper\'s road it is never served', show(R.keeper));
ok(R.early.note.no === '' && R.early.given === 'message', '② RED (served at the start): it goes to a program that may never name it', show(R.early));
ok(is(R.down, 'm0', '', 'undelivered') && R.downR.told === 'link', '② where the link does not stand yet it is refused at once · RED (taken all the same): it is given up only as the link stands', { green: show(R.down), red: show(R.downR) });
ok(is(R.stopLost, 'm0', 'link', 'back'), '③ the stop did not arrive: not given again, the turn goes on to its end and the next one runs; the message is back once, and one line says so', show(R.stopLost));
ok(R.again.given.startsWith('m0 stop'), '③ RED (given again): that program reads the stop behind the turn it was meant for', show(R.again));
ok(is(R.stopUnknown, 'm0', 'bound', 'back'), '④ nobody can say whether it arrived: not given again; its answer had its time once a link stood, and the message is back', show(R.stopUnknown));
ok(is({ ...R.stopOwed, listed: 0 }, 'm0 stop MESSAGE', 'runs', '') && R.gives.told === 'link' && !/MESSAGE/.test(R.gives.given), '⑤ it did arrive: its answer comes with the output owed, and the message runs · RED (given up as the link died): the turn is stopped and nothing runs', { green: show(R.stopOwed), red: show(R.gives) });
ok(is({ ...R.endOwed, listed: 0 }, 'm0 stop MESSAGE', 'runs', '') && R.clock.told === 'runs,bound' && R.clock.given === 'm0 stop', '⑤ the link dies behind the answer, for longer than its bound: the turn was stopped, and the message runs · RED (the clock runs on while no link stands): given up, and nothing runs', { green: show(R.endOwed), red: show(R.clock) });
ok(is(R.handedToo, 'm0 h1', 'link', 'back', R.handedToo.box === '') && R.box.box === 'h1' && R.box.given === 'm0', '⑥ a message handed over before it, and lost with it, goes again · RED (a jump\'s stop read as the person\'s): it is back in the box', { green: show(R.handedToo), red: show(R.box) });
ok(is(R.typedToo, 'm0 stop MESSAGE b1', 'runs', '') && R.hands.given.startsWith('m0 stop b1'), '⑦ what is typed meanwhile waits behind the message · RED (handed over): that program reads it first', { green: show(R.typedToo), red: show(R.hands) });
ok(is(R.byItself, 'm0 stop message', '', ''), '⑧ the turn ends by itself first: the message runs as the wake it is, and nothing is said of a stop', show(R.byItself));
ok(R.over.note.late === '' && R.over.told === '' && R.over.given === 'm0 h1 stop message' && R.late.note.late === 'runs', '⑧ its late answer, read in a turn that began since: nothing is said of that turn either · RED (taken for a stop): «stopped» is said of a turn that runs on', { green: show(R.over), red: show(R.late) });
ok(is(R.messageLost, 'm0 stop MESSAGE b1', 'runs', '') && !/MESSAGE/.test(R.typed.given), '⑨ the message did not arrive: given once more, before what was typed behind it · RED (the person has gone on): not at all, and a turn was stopped for it', { green: show(R.messageLost), red: show(R.typed) });
ok(is(R.unknown, 'm0 stop b1', 'runs,unsure', 'maybe'), '⑩ nobody can say whether the message arrived: never given again, said to its sender and on the page, and what waited behind it goes on', show(R.unknown));
ok(R.silent.told === 'runs' && R.silent.back === '', '⑩ RED (not said): it is nowhere, and nobody hears of it', show(R.silent));
ok(is(R.toldThen, 'm0 stop', 'runs,unsure', 'maybe') && R.twice.given === 'm0 stop MESSAGE', '⑪ a count that comes behind that word: it is not given again · RED: it runs after its sender was told', { green: show(R.toldThen), red: show(R.twice) });
ok(is(R.ownTurn, 'm0 stop MESSAGE', 'runs,unsure', 'maybe') && R.guess.told === 'runs' && R.guess.back === '', '⑫ a turn of that program\'s own begins and ends and the message is not named: said to be not known · RED (taken for read)', { green: show(R.ownTurn), red: show(R.guess) });
ok(is(R.begun, 'm0 stop MESSAGE', 'runs', ''), '⑫ …and where its queue names it as begun, that program has it', show(R.begun));
ok(is(R.noWord, 'm0', 'link', 'back', R.noWord.note.ended) && R.open.note.ended === false && R.open.told === 'bound', '⑬ no answer in time: that link is ended, and the next one says that the stop never came · RED (left open): it may still arrive, and stop another turn', { green: show(R.noWord), red: show(R.open) });
ok(is(R.stopsIt, 'm0 stop person', 'stop', 'back'), '⑭ a person\'s Stop meanwhile: the message goes back, one line says so, and nothing runs behind it', show(R.stopsIt));
ok(is(R.endsIt, 'm0 stop', 'ended', 'back'), '⑮ the program ends meanwhile: the message is back once, and one line says why', show(R.endsIt));
report('test-claude-jump-there');
