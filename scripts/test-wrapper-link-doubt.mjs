#!/usr/bin/env node
// test-wrapper-link-doubt — A MESSAGE THAT NOBODY CAN VOUCH FOR IS SAID (row B-4f35, 主开发 r18408 / r18410). A conversation of Claude on another machine: a message goes on the link, the link
// dies, and that machine cannot say whether it came (an older agent, one that started anew, the ssh keeper, a keeper that never says a word). It is not given again, for it may have run; it was
// drawn as sent, and nothing said that it may be nowhere. Now it is marked «Not confirmed», and the mark goes by itself where the program names the message after all.
// THE REAL WRAPPER (data/bin/chat-wrapper.js; its pauses made short) over a STAND-IN LINK: a program that hands on or swallows what it is given and passes on the output that the leg writes for the
// program behind it, from the byte the wrapper asks for. So each leg says itself in which order things happen; no agent program is started. The hub's half is the real one (src/message-manager.js,
// src/handed-records.js), fed with what that wrapper said and wrote; the page's words are in scripts/test-undelivered-chip.mjs.
//  ① the message that opens a turn, swallowed: marked, given to nobody again, drawn so after a Resume and after a restart of the hub · three links, one that never says a word among them · RED: silent
//  ② its turn's names come with the output owed from before the drop: never marked · RED (the names not heard). Not while no link stands either · RED: marked too soon
//  ③ marked, and then its turn begins: the mark goes, its sentence with it, on a page opened later too · RED: it stays
//  ④ handed into a running turn, swallowed: marked. A tool result after it does not make it «Steered», nor one that is read before anybody knows that there is no count (the ssh keeper's order) · RED, both: said read
//  ⑤ the program had named it before the drop: it has it, no mark · RED (that name forgotten)
//  ⑥ marked, then named as waiting, as taken in, as a turn of its own · RED (not taken back among the handed): its fate is never said. Its record is open again then, for another reason · RED
//  ⑦ a message handed over behind the lost one starts the turn that one was to start: it is no part of another turn · RED, before the mark and after it: it reads «Steered»
//  ⑧ what was answered, and what no person wrote, is not marked · RED (all that went)
//  ⑨ the conversation ends with it unanswered: the same mark, the words of an ended conversation; one that the program had only queued too; not a command, which may have ended it; not «ended» where it may still run · RED, each
//  ⑩ the person takes a marked one off · RED: refused
//  ⑪ a restart of the hub, the program's own record in the history: one bubble, no mark, whichever comes first · RED, both
//  ⑫ the program began a turn by itself meanwhile: that is no answer · RED (looked at too late): silent
//  ⑬ behind the mark nothing waits for that turn: a Stop, and the next message goes · RED: it is held for good
//  ⑭ the wrapper's buffer is cut to its size: a marked message is not laid at its end again, its record draws it · RED: an ordinary message there, once the hub starts anew. Named as waiting after that: it stands there again · RED: nowhere
//    A marked message with a picture and a long text: both whole as a hub that starts anew reads that buffer · RED (its copy settled at the mark): 400 characters, no picture. One that was held first, behind another message's turn: the same · RED
//  ⑮ a command bears no stamp: its own turn takes the mark off, another message's does not, nor another command's · RED, each; a program that writes no names: as a command · RED, before the mark and after it
//  ⑯ a Stop that was swallowed with it had called it «kept»: marked, and never «read», wherever that Stop's window closes · RED, on the page (three) and in its record. Named after the mark: kept again, and read with the next answered turn · RED
//  ⑰ a goal set behind it, or before it, hides nothing, and behind the mark that turn is waited for no longer: a Stop, and the next message goes · RED, both. A goal alone that is lost: the turn is over · RED
//  ⑱ a link that said nothing for long was given what waits; then that machine says that the message came: the mark goes · RED
//  ⑲ the turn it was handed into is over meanwhile, and the program names it as waiting: that is owed a turn, a command waits for it · RED: the command goes first
//  ⑳ the road of every day: that machine counts in time that it came. No mark, and it reads «Steered» as ever, at the model's next word where a tool result had come before the drop · RED, both
//  ㉑ its turn had said its first word, a compaction (a program that says no running word meanwhile) or an answer: not marked, and what is held waits for that turn's end · RED, both. That word read inside the two seconds, a message handed over behind it: not marked · RED
//  ㉒ that program's hook on a prompt runs as the link comes back: the mark waits for the turn it begins · RED. The answer to a Stop names what waits there: an answer too · RED
//  ㉓ a second drop inside the two seconds: nothing is said before the third link stands · RED. ㉔ said late that a marked one did not come: back in the box, once, and no mark in the history · RED
//  ㉕ a rewind does not name a marked message as the last one the agent has read · RED (…nor one that has left the list: scripts/test-history-rows.mjs §2)
//  ㉖ a goal set while a turn runs: that turn goes on over a drop, and what is held waits for its end · RED: it goes into it, in the middle of a long tool
//  ㉗ that machine counts in time that it did not come: it goes again, and a tool result from before the drop makes it no «Steered» · RED
//  ㉘ marked, then named by the answer to a Stop: that Stop kept it, and it is read with the next answered turn · RED: «Steered»
//  ㉙ the conversation is cleared (row B-3a40): one in doubt goes along with its photo, before the mark and after it, and what becomes of it is told in the next one; so does the lost /clear itself · RED, each: it stays with the one before, for good
//    …once a message that went behind the marked one has its turn, that one stays with the conversation it was sent in, with its photo, and nothing of it is laid into the next one · RED, both. A turn of the program's own is no such word: it goes along, and may run there · RED
//    …(row B-e4c4) in the window that was cleared its card stands above the line, and offers «Dismiss» there: the wrapper says which went along. The press ends its record. One that stayed with the conversation before offers nothing · RED, each: nothing is offered
//  ㉚ the disk has no room as the mark is written at the conversation's end: the last write behind it brings it · RED (that write before it): nothing in the history
// A scene waits for what happened, never for a time; what must not come is given a moment (HOLD). One that does not form is one red line by that name.
// Run: node scripts/test-wrapper-link-doubt.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const { ok, report } = checker(), require = createRequire(import.meta.url), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = scratchDir('link-doubt'), MUT = mutantCopies('link-doubt', REPO), kids = new Set();
process.on('exit', () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } });   // this suite's own wrappers, by their handles; a link ends with its input
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), LONG = 20000, HOLD = 700, J = JSON.stringify;
const until = async (fn, ms = LONG) => { for (const end = Date.now() + ms; ; await sleep(10)) { const v = fn(); if (v || Date.now() > end) return !!v; } };
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const CLEAN = { ...process.env, HOME: HOMEN, VIBESPACE_SKIP_AGENT_HOOKS: '1' };   // the wrapper never calls the real prompt-context / stop-check API
for (const k of Object.keys(CLEAN)) if (/^CLAUDE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN[k];

// ── the wrapper and its copies ──
const FILE = 'data/bin/chat-wrapper.js', SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const NEXT = anchored(SRC, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two links');
const QUICK = anchored(NEXT, 'const DOUBT_MS = 2000,', 'const DOUBT_MS = 100,', 'said soon'), copy = (text, tag) => MUT.write(FILE, text, tag), red = (tag, edits, src = QUICK) => copy(edits.reduce((t, [from, to]) => anchored(t, from, to, tag), src), tag);
const WAITS = anchored(NEXT, 'const DOUBT_MS = 2000,', 'const DOUBT_MS = 60000,', 'said at the end alone'), CW = copy(QUICK, 'quick'), CW_WAITS = copy(WAITS, 'waits');   // `waits`: what is in doubt still at the wrapper's end is said there, so no clock decides whether the output owed was read first
const SMALL = anchored(anchored(QUICK, 'const MAX_BUFFER = 500000;', 'const MAX_BUFFER = 6000;', 'a small buffer'), 'if (!edited && !ringEdited && JOURNAL?.stands?.()) return;', '', 'its file written whole at each timer: 256 KB behind it are more than such a buffer ever holds') /* row B-f955 */, CW_SMALL = copy(SMALL, 'small');
const RED_SILENT = red('silent', [['return; } inDoubt(f); log(', 'return; } log('], ['{ inDoubt(f); return; }', 'return;']]);
const DEAF = [["  for (const u of says) if (typeof u === 'string' && u) { cliNamed.delete(u); cliNamed.add(u); }\n", ''], ['  if (!open) return;\n', '  return;\n']], RED_DEAF = red('deaf', DEAF), RED_DEAF2 = red('deaf-waits', DEAF, WAITS);
const RED_SOON = red('soon', [['function armDoubts(ms = feed.stood ? DOUBT_MS : SILENT_MS) {', 'function armDoubts(ms = DOUBT_MS) {']]);
const RED_GUESS = red('guess', [['const unsure = (h) => doubts.has(h.msgId),', 'const unsure = () => false,'], [' if (at >= 0) handed.splice(at, 1);\n', '\n']]);
const RED_FORGETS = red('forgets', [['named = cliNamed.has(uuid);', 'named = false;']]);
const RED_DROPPED = red('dropped', [["  else if (d.row && how === 'waits') handed.push(Object.assign(d.row, { phase: 'handed' }));\n", '']]);
const RED_NAMED = red('named', [["{ ends.push([String(id), 'named']); continue; }", '{ continue; }']]);
const RED_JOINS = red('joins', [['  if (init && awaitingStart && handed.length && says.length && !openers.some(', '  if (false && !openers.some(']], WAITS), RED_OWES = red('owes', [['  if (over && handed.some((h) => !unsure(h)) && !stopping) cliOwesTurn = true;', '']]);
const RED_ALL = red('all', [['  if (!isPersons(o) || doubts.has(o.webui_msg_id)) return null;', '  if (!o || doubts.has(o.webui_msg_id)) return null;']]), RED_ALL2 = red('all2', [['return (row || opens || kept) && (!named || ended) ? {', 'return true ? {']]);
const RED_END = red('end', [["    sayDoubts(mayRun ? 'link' : 'exit');\n", '']]), RED_TOLD = red('told', [['unanswered(r, !mayRun)', 'unanswered(r)']]), RED_OVER = red('over', [["sayDoubts(mayRun ? 'link' : 'exit');", "sayDoubts('exit');"]], WAITS);
const OVER = 'const over = awaitingStart && openers.length > 0 && openers.every((x) => x.gone);';
const RED_KEPT = red('kept', [[" || was.state === 'unconfirmed'", '']]);
const RED_LATE = red('late', [['  noteUnsure(feed);\n', '']]), RED_WAITS = red('waits-on', [[OVER, 'const over = false;']]), RED_LAST = red('last', [[OVER, 'const last = openers[openers.length - 1], over = awaitingStart && uncounted().some((d) => !!last && d.line === last.line);']]);
const RED_PINNED = red('pinned', [[' && !recordDraws(id)', '']], SMALL), RED_LAID = red('laid', [["  if (how === 'waits') layAgain(d.id);\n", '']], SMALL), RED_FILES = red('files', [['keepDoubt(d, via); }\n', 'keepDoubt(d, via); }\n  settleCopies(due.map((d) => d.id));\n']]);
const RED_DRAINED = red('drained', [['settleCopies(startingCopies.splice(0, startingCopies.length, ...startingCopies.filter((id) => doubts.has(id))).filter((id) => !doubts.has(id)));', 'settleCopies(startingCopies.splice(0, startingCopies.length));']]);
const RED_RUNS = red('runs', [['(awaitingStart ? openers : turnBusy ? [BEGUN] : [])', '(awaitingStart ? openers : [])']]), RED_RODE_ON = red('rode-on', [["if (d && d.row) d.row.phase = 'handed'; ", '']]);
const RED_STOPS = red('stops', [["const stops = how === 'waits' && !!stopping && (!!d.row || d.kept);", 'const stops = false;']]), RED_COMPACT = red('compact', [["    else if (d.opens && compacts && !d.uuid) cameAfterAll(d, 'runs');\n", '']], WAITS);
const LOOP = [' for (const d of uncounted()) d.opens = false; }', ' }'], RED_LOOP = red('loop', [LOOP]);
const RED_ANY = red('any', [['if (d.opens && begins && !says.length && (', 'if (d.opens && begins && ('], LOOP]);
const RED_READ = red('read', [['unreadKept.filter((id) => !doubts.has(id))', 'unreadKept.slice()']]), RED_HELD = red('held', [['if (!OFFSET_MODE || nameSaid(id)) ends.push(', 'ends.push(']]);
const RED_OPENER = red('opener', [['opens = awaitingStart && openers.some((x) => x.line === r.line);', 'opens = awaitingStart && openers[openers.length - 1].line === r.line;']]);
const RED_OWED = red('owed', [[' if (d.row && handed.includes(d.row) && !turnBusy && !stopping) { cliOwesTurn = true; armBound(); } }', ' }']]);
const RED_ANSWER = red('answer', [["const d = doubts.size ? doubts.get((lineOf(r.line) || {}).webui_msg_id) : null; if (d) cameAfterAll(d, 'waits'); }", '}']]);
const RED_WINDOW = red('window', [['const isSure = (id) => !doubts.has(id),', 'const isSure = () => true,']]), RED_RODE = red('rode', [['let read = stopping.riding.filter((id) => !doubts.has(id));', 'let read = stopping.riding.slice();']]), RED_AGAIN = red('kept-again', [['if (!stops) unreadKept.push(d.id);', '']]);
const RED_COUNTED = red('counted', [['  for (const d of doubts.values()) if (d.of === f && f.rows.some((r) => r.line === d.line)) sure(d);', '  ']], WAITS), RED_PHASE = red('phase', [['d.of = f; doubts.set(d.id, d); }', "d.of = f; doubts.set(d.id, d); if (d.row) d.row.phase = 'handed'; }"]]);
const FIRST = "openers = [BEGUN];   // B-4f35: its first word", RED_FIRST = red('first', [[FIRST, ';']]), RED_HOOK = red('hook', [['  if (promptHooks.size) { armDoubts(); return; }\n', '']]), RED_STILL = red('still', [['|| Array.isArray(still);', ';']]);
const NONAMES = '(!d.uuid || !initNamesSeen) && !handed.length', RED_NONAMES = red('no-names', [[NONAMES, '!d.uuid && !handed.length']]), RED_NONAMES2 = red('no-names-yet', [['if (d.uuid && initNamesSeen) d.opens = false;', 'if (d.uuid) d.opens = false;']], WAITS), RED_COMMAND = red('command', [['(isCommandFrame(lineOf(r.line)) ? null : unanswered(r, !mayRun))', 'unanswered(r, !mayRun)']]);
const SLOWER = anchored(anchored(SRC, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [1500, 1500, 1500, 1500, 1500]', 'a pause between two links'), 'const DOUBT_MS = 2000,', 'const DOUBT_MS = 1000,', '…that is longer than the wait'), CW_SLOWER = copy(SLOWER, 'slower'), RED_DOWN = red('down', [['  clearTimeout(doubtsDue); doubtsDue = null;   // B-4f35: no link stands', '  // B-4f35: no link stands']], SLOWER);
// a disk that does not take one write of the records' file: while the file `sick` is there, taken away with that write
const once = "if (fs.existsSync(process.env.LD_DIR + '/sick')) { fs.unlinkSync(process.env.LD_DIR + '/sick'); throw Object.assign(new Error('no room'), { code: 'ENOSPC' }); } ", INTO = '  try { renameSynced(tmp, file, text,', NOROOM = [INTO, INTO.replace('try { ', `try { ${once}`)];
const LAST = SRC.split('\n').find((l) => l.startsWith('  if (PLACES.size || ')) + '\n', ENDS = '  if (OFFSET_MODE) {   // …and those that went and that no word answered';
const CW_FULL = red('full', [NOROOM]), RED_FIRST_WRITE = red('first-write', [NOROOM, [LAST, ''], [ENDS, LAST + ENDS]]);
const STAYS = ['.map((x) => x.msgId).concat([...doubts.values()].filter((d) => !passedBy(d)).map((d) => d.id)));', '.map((x) => x.msgId));'], RED_STAYS = red('stays', [STAYS]), RED_STAYS2 = red('stays-waits', [STAYS], WAITS), RED_NAMELESS = red('nameless-along', [["if (ids.length) record('input_handover', { state: 'along', msg_ids: ids });", '']]);
const RED_ALONG = red('along', [['const passedBy = (d) => d.said && d.passed === true;', 'const passedBy = () => false;']]), RED_ANY_TURN = red('any-turn', [['if (init && d.behind && says.some((u) => d.behind.has(u))) {', 'if (init) {']]), RED_COPY = red('copy-open', [['if (passedBy(d)) { doubts.delete(d.id); settleCopies([d.id]); }', 'if (passedBy(d)) doubts.delete(d.id);']], SMALL);
const RED_BACK = red('back', [["if (f.by === 'unread' || f.by === 'exit') for (const it of", 'if (false) for (const it of']]);

// ── the stand-in link: `out` is the program's output (the leg writes it), `in` what the program was given, `eaten` what the link swallowed, `err` what the link says beside its own words. The n-th link: `up.n` it has begun (in it: the names it was
// given), `eats.n` it swallows, `quiet.n` it does not say its word (its first byte says that it stands: the ssh keeper gives its output first), `drop.n` it ends; `brief.n` it ends right behind its word; `slow.n`: that file is there, and empty, till `named.n`; `down`: none begins ──
const LINK = `const fs = require('fs'), d = process.env.LD_DIR, has = (f) => fs.existsSync(d + '/' + f), word = process.env.LD_WORD, at = { out: Number(process.argv[2]), err: 0 }; let took = 0, n = 0, said = false, late = false;
const pour = (f, to) => { const b = fs.readFileSync(d + '/' + f); if (b.length > at[f]) { to.write(b.subarray(at[f])); at[f] = b.length; } };
process.stdin.on('data', (x) => { took += x.length; fs.appendFileSync(d + (has('eats.' + n) ? '/eaten' : '/in'), x); }); process.stdin.on('end', () => process.exit(0));
const t = setInterval(() => {
  if (!n) { if (has('down')) return; n = 1; while (has('up.' + n)) n++; }
  if (has('drop.' + n)) { clearInterval(t); process.stderr.write(/agentd/.test(word) ? '[agentd-attach] took ' + took + ' bytes of its input\\n' : '', () => process.exit(3)); return; }
  if (!said && word && !has('quiet.' + n)) { said = true; process.stderr.write(word + '\\n'); if (has('brief.' + n)) fs.writeFileSync(d + '/drop.' + n, ''); }
  pour('out', process.stdout); pour('err', process.stderr); if (late ? has('named.' + n) : !has('up.' + n)) { late = !late && has('slow.' + n); fs.writeFileSync(d + '/up.' + n, late ? '' : String(process.env.VIBESPACE_INPUT_NAMES)); }
}, 5);`;
const LINK_FILE = path.join(T, 'link.cjs'); fs.writeFileSync(LINK_FILE, LINK);   // a file, never `-e`: the wrapper lays its own flags behind the command
const AGENT = '[agentd-attach] attached sid=x pid=1 existing=true offset=0', KEEPER = '[keeper] attached sid=x', MUTE = '', HASTY = ['ServerAliveInterval=0.05'];   // `HASTY`: a link that says nothing is taken for one of an older VibeSpace after 0.3 s, not after 90 (SILENT_MS)
const CONV = 'c0ffee00-0000-4000-8000-000000000001', NEXT_ID = 'c0ffee00-0000-4000-8000-000000000002', U = (id) => 'e2e00000-0000-4000-8000-' + Buffer.from(id.padStart(6, '0')).toString('hex');
const said = (id, more = {}, text = 'the words of ' + id) => J({ uuid: U(id), type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: id, ...more }), steer = { webui_steer: true }, bare = { uuid: undefined };
const state = (s) => ({ type: 'system', subtype: 'session_state_changed', state: s }), init = (...ids) => ({ type: 'system', subtype: 'init', session_id: CONV, ...(ids.length ? { user_message_uuids: ids.map(U) } : {}) });
const RESULT = { type: 'result', subtype: 'success', is_error: false, session_id: CONV }, TOOL = { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'done' }] } }, SPOKE = { type: 'assistant', message: { id: 'msg_1', role: 'assistant', model: 'm', content: [{ type: 'text', text: 'on it' }] } };
const life = (id, st) => ({ type: 'command_lifecycle', command_uuid: U(id), state: st }), STOP = { type: 'control_request', request_id: 'stop1', request: { subtype: 'interrupt' } }, ITSELF = [state('running'), init(), SPOKE, RESULT, state('idle')];

const { undeliveredActsFor } = await import('../src/lib/undelivered-acts.js');
const HANDED = require(path.join(REPO, 'src/handed-records.js')), KC = require(path.join(REPO, 'src/kept-copies.js')), { createMessageManager } = require(path.join(REPO, 'src/normalizers.js')), adapter = new (require(path.join(REPO, 'src/adapters/claude-code.js')).ClaudeCodeAdapter)();
/** a message with a picture and a text longer than a copy keeps in its line; `copyIn`: the wrapper's own copy of one, in the buffer's file */
const PNG = Buffer.from('the bytes of a picture').toString('base64'), WORDS = (id) => `the words of ${id} ` + 'and so on '.repeat(1000), full = (id, more = {}) => said(id, { ...more, message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: PNG } }, { type: 'text', text: WORDS(id) }] } });
const copyIn = (b, id) => b.split('\n').findLast((l) => l.includes('"webui_copy":true') && l.includes(`"msgId":"${id}"`));
let seq = 0;
/** one conversation over such links → its scene's facts, the hand-over's words in their order, what the program was given, the record it left, the hub's bubble of each message */
const scene = async (wrapper, word, run, more = []) => {
  const d = path.join(T, 's' + ++seq), f = {}; fs.mkdirSync(d); const at = (n) => path.join(d, n), text = (n) => { try { return fs.readFileSync(at(n), 'utf8'); } catch { return ''; } };
  fs.writeFileSync(at('err'), ''); fs.writeFileSync(at('out'), [state('running'), init(), RESULT, state('idle')].map((x) => J(x) + '\n').join(''));
  const w = spawn(process.execPath, [wrapper, at('s.buf'), at('s.json'), process.execPath, LINK_FILE, '__VS_OFFSET__', ...more], { env: { ...CLEAN, VIBESPACE_REMOTE_SID: 'ld-' + seq, LD_DIR: d, LD_WORD: word }, stdio: ['pipe', 'pipe', 'pipe'] });
  kids.add(w); const recs = [], ended = new Promise((r) => w.on('close', r)), typed = []; let part = '', marks = 0;
  w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) { try { recs.push(JSON.parse(part.slice(0, i))); } catch { } } }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const hand = () => recs.filter((r) => r.type === 'input_handover' && r.state !== 'along').map((r) => `${r.state} ${r.msg_ids.join('+')}${r.via && r.via !== 'enter' ? ' ' + r.via : ''}`), has = (file, id) => text(file).includes(`"${id}"`);
  const S = {
    recs, hand, text, journal: () => text('chat-wrapper.log'), tells: (l) => fs.appendFileSync(at('err'), l + '\n'), mark: (n) => fs.writeFileSync(at(n), ''), clear: (n) => fs.unlinkSync(at(n)), ended: () => until(() => w.exitCode !== null), healed: () => !fs.existsSync(at('sick')),
    type: (id, line) => { typed.push(id); w.stdin.write(line + '\n'); }, raw: (o) => w.stdin.write(J(o) + '\n'),
    /** given, and it came as far as the link: to the program, or swallowed */
    gives: async (id, line, eaten = false) => { S.type(id, line); return until(() => has(eaten ? 'eaten' : 'in', id)); },
    /** the program says these, and the wrapper has read them */
    says: async (...xs) => { const m = 'ld-' + ++marks; fs.appendFileSync(at('out'), xs.concat({ type: 'system', subtype: 'status', ld: m }).map((x) => J(x) + '\n').join('')); return until(() => recs.some((r) => r.ld === m)); },
    writes: (...xs) => fs.appendFileSync(at('out'), xs.map((x) => J(x) + '\n').join('')),
    /** the n-th link goes, and the next one has begun: the names it was given can be read. (`by`: its file alone is there, the wait of before; a file is there before what is written in it) */
    drops: async (n, by = 'name') => { const up = 'up.' + (n + 1); S.mark('drop.' + n); return until(() => (by === 'file' ? S.there(up) : text(up) !== '')); }, there: (n) => fs.existsSync(at(n)), comes: (what, ms) => until(() => hand().includes(what), ms),
  };
  f.idle = await until(() => recs.some((r) => r.state === 'idle')); Object.assign(f, await run(S));
  if (w.exitCode === null) f.probe = await S.gives('probe', J({ type: 'control_request', request_id: 'probe', request: { subtype: 'mcp_status' } }));   // whatever it was to give before this one has been given
  if (w.exitCode === null) w.kill('SIGKILL'); await ended;
  const mm = createMessageManager('claude', 'ld-' + seq), ops = []; mm.onOp((o) => ops.push(o)); for (const id of typed) if (id !== 'probe') mm.processLive(adapter.formatChatInput('the words of ' + id, id, {}).userMsg);
  for (const r of recs) if (!r.type.startsWith('_')) { mm.processLive(r); if (r.type === 'conversation_reset') mm.processLive({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-' + r.new_conversation_id, of: r.new_conversation_id, before: { id: r.session_id, name: null } }); }   // (those are the hub's own, no part of a conversation; it says the line of a clear in the same step)
  const offers = (id, rule = undeliveredActsFor) => { const m = mm.messages.find((x) => x.webuiMsgId === id); return m ? Object.entries(rule(m, { live: true, advertised: true, act: () => { } }) || {}).filter(([, v]) => v).map(([k]) => k).join() || 'nothing' : null; };   // what the card in that window offers
  const bubble = (id) => { const m = mm.messages.find((x) => x.webuiMsgId === id); return m ? `${m.queueState || 'none'}${'doubt' in m ? ' ' + m.doubt : ''}` : null; };
  await HANDED.warm([CONV, NEXT_ID], { dir: d }); const kept = HANDED.recordsFor([CONV], { dir: d }), went = HANDED.recordsFor([NEXT_ID], { dir: d });   // …and of the conversation that began with a clear
  const photo = (recs) => HANDED.drawnFor(recs).map(({ rec }) => (rec.message.content.find((b) => b.type === 'image') || { source: {} }).source.data || 'gone').join();
  const drawn = (opts, recs = kept) => HANDED.drawnFor(recs, opts).map(({ rec }) => { const m = createMessageManager('claude', 'ld-h'); m.convertHistory([rec]); const b = m.messages.find((x) => x.webuiMsgId === rec.msgId); return b ? `${rec.msgId} ${b.queueState}${b.doubt ? ' ' + b.doubt : ''}${J(b.content).includes('the words of ' + rec.msgId) ? '' : ' (no words)'}` : 'none'; }).join();
  const ring = createMessageManager('claude', 'ld-b'); ring.convertHistory(text('s.buf').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }).filter((r) => r.type && !r.type.startsWith('_'))); const inRing = (id) => { const m = ring.messages.find((x) => x.webuiMsgId === id); return m ? `${m.queueState || 'none'}${m.doubt ? ' ' + m.doubt : ''}` : null; };
  /** that copy as a hub that starts anew reads it: its picture's bytes, and how long its text is */
  const whole = async (id) => { const b = text('s.buf'), l = copyIn(b, id); return l ? KC.resolveRecord(JSON.parse(l), await KC.preload(d, 's', b)).message.content.map((x) => (x.type === 'image' ? x.source.data || 'gone' : x.text.length)).join() : 'no copy'; };
  const back = recs.filter((r) => r.type === 'queue_dropped').flatMap((r) => (r.items || []).map((x) => x.msgId)).join();
  return { f, inRing, whole, offers, asks: (id) => mm.undeliveredOf(id), along: (id) => recs.some((r) => r.state === 'along' && r.msg_ids.includes(id)), early: S.early, back, idle: recs.filter((r) => r.webui_unsent === true).length, hand: hand().join(', '), got: [...text('in').matchAll(/"webui_msg_id":"(\w+)"/g)].map((m) => m[1]).join(), bubble, ops, kept, stopped: drawn({}), restarted: drawn({ liveSince: 1 }), went: drawn({}, went), photos: [photo(kept), photo(went)], tail: text('chat-wrapper.log').split('\n').filter((l) => /input |link|exited/.test(l)).slice(-6).map((l) => l.slice(25, 220)) };
};
const MARKED = (id) => `unconfirmed ${id} link`;

// ── the scenes ──
/** the program there has ended, and its link behind it */
const over = async (S, n) => { S.writes({ type: '_remote_exit', code: 0 }); if (!await until(() => /remote session exited on host/.test(S.journal()))) return false; S.mark('drop.' + n); return S.ended(); };
/** the first link goes, and the next one brings this output before its word */
const owes = (S, ...out) => { S.mark('down'); S.mark('quiet.2'); S.mark('drop.1'); S.writes(...out); }, stands = (S) => { S.clear('down'); return until(() => S.text('up.2') !== ''); };
const lost = (come = true, id = 'a1', line = said('a1')) => async (S) => { S.mark('eats.1'); const eaten = await S.gives(id, line, true), again = await S.drops(1); const m = await S.comes(MARKED(id), come ? LONG : HOLD); return { eaten, again, ...(come ? { marked: m } : {}) }; };
const owed = (ms = 0, words = [state('running'), life('a1', 'queued'), init('a1')], marks = false) => async (S) => { const given = await S.gives('a1', said('a1')); owes(S, ...words); if (marks) await S.comes(MARKED('a1')); else await sleep(ms); const again = await stands(S), read = await until(() => S.recs.filter((r) => r.subtype === 'init').length === 2); return { given, again, read, over: await over(S, 2) }; }, NAMELESS = [state('running'), init()];
const begins = async (S) => { const given = await S.gives('a1', said('a1')), again = await S.drops(1), marked = await S.comes(MARKED('a1')), read = await S.says(state('running'), life('a1', 'queued'), life('a1', 'started'), init('a1'), SPOKE, RESULT, state('idle')); return { given, again, marked, read }; };   // (the order of a real program: scripts/fixtures/claude-cli)
const running = async (S) => { const f = { opens: await S.gives('m0', said('m0')) }; f.runs = await S.says(state('running'), init('m0'), SPOKE); return f; };
/** a message handed into the turn that runs, the link dies: `eaten` swallowed, else the program has it (`before`: what it said of it before the drop) */
const handedIn = ({ eaten = false, before = [], mark = true, ms = HOLD, line = said('h1', steer) }, then = async () => ({})) => async (S) => {
  const f = await running(S); if (eaten) S.mark('eats.1'); f.given = await S.gives('h1', line, eaten); if (before.length) f.before = await S.says(...before);
  f.again = await S.drops(1); const m = await S.comes(MARKED('h1'), mark ? LONG : ms); if (mark) f.marked = m; Object.assign(f, await then(S)); return f;
};
const goesOn = (come = true) => async (S) => { const f = await running(S); S.mark('eats.1'); f.given = await S.gives('h1', said('h1', steer), true); owes(S, TOOL, SPOKE); f.again = await stands(S); const m = await S.comes(MARKED('h1'), come ? LONG : HOLD); if (come) f.marked = m; return f; };
const joined = async (S) => ({ on: await S.says(TOOL, SPOKE) }), waitsThen = async (S) => ({ named: await S.says(life('h1', 'queued')), on: await S.says(TOOL, SPOKE) }), waitsOn = async (S) => ({ named: await S.says(life('h1', 'queued')) }), taken = async (S) => ({ named: await S.says(life('h1', 'started')) });
const itsOwn = async (S) => ({ over: await S.says(RESULT, state('idle')), named: await S.says(life('h1', 'started'), state('running'), init('h1'), TOOL, SPOKE) });
/** …and the next message was handed over while no link stood */
const behind = (mark) => async (S) => {
  S.mark('eats.1'); const f = { eaten: await S.gives('a1', said('a1'), true) }; S.mark('down'); S.mark('drop.1'); f.gone = await until(() => /reconnect #1/.test(S.journal())); S.type('b1', said('b1', steer)); f.handed = await S.comes('handed b1');
  f.again = await stands(S); f.next = await until(() => S.text('in').includes('"b1"')); if (mark) f.marked = await S.comes(MARKED('a1')); f.runs = await S.says(state('running'), init('b1'), TOOL, SPOKE, RESULT, state('idle')); return f;
};
const answered = (ms = HOLD) => async (S) => { const f = await running(S); f.again = await S.drops(1); await S.comes(MARKED('m0'), ms); return f; };
const ours = (ms = HOLD) => async (S) => { S.mark('eats.1'); const eaten = await S.gives('v1', said('v1', { webui_origin: 'auto-resume' }), true), again = await S.drops(1); await S.comes(MARKED('v1'), ms); return { eaten, again }; };
const ends = (id, line) => async (S) => { const given = await S.gives(id, line); return { given, over: await over(S, 1) }; };
const endsQueued = async (S) => { const f = await running(S); f.given = await S.gives('h1', said('h1', steer)); f.named = await S.says(life('h1', 'queued')); f.over = await over(S, 1); return f; };
/** the one in doubt went on the link before: what an attach that says this was given is known not to be there */
const mayRun = async (S) => { const given = await S.gives('a1', said('a1')); owes(S, { type: '_remote_mayrun', why: 'no-birth' }); const again = await stands(S), told = await until(() => /may still run on the host/.test(S.journal())); S.mark('drop.2'); return { given, again, told, over: await S.ended() }; };
const takesOff = (id) => async (S) => { S.raw({ type: 'undelivered-dismiss', msg_id: id }); return { word: await until(() => S.recs.some((r) => (r.type === 'input_handover' && r.via === 'dismiss') || (r.type === 'queue_op_result' && r.op === 'dismiss'))) }; };
const then = (...parts) => async (S) => { const f = {}; for (const [i, part] of parts.entries()) for (const [k, v] of Object.entries(await part(S))) f[`${i}.${k}`] = v; return f; };
const itself = (come = true) => async (S) => { const f = await running(S); f.over = await S.says(RESULT, state('idle')); S.mark('eats.1'); f.eaten = await S.gives('a1', said('a1'), true); owes(S, ...ITSELF); f.again = await stands(S); const m = await S.comes(MARKED('a1'), come ? LONG : HOLD); if (come) f.marked = m; return f; };
const stopThen = (ms) => async (S) => { S.raw(STOP); const stopped = await until(() => S.text('in').includes('"interrupt"')); S.type('b1', said('b1', steer)); await until(() => S.text('in').includes('"b1"'), ms); return { stopped }; };
/** more output than the buffer holds, and that buffer written out whole: what is said is added to the old file first, so the last line in it says nothing yet */
const fills = async (S) => { const f = {}, ld = () => `"${S.recs.findLast((r) => r.ld).ld}"`; let first = ''; for (let i = 0; i < 8; i++) { f['f' + i] = await S.says({ type: 'system', subtype: 'status', pad: 'x'.repeat(1500) }); first = first || ld(); } const last = ld(); f.kept = await until(() => { const b = S.text('s.buf'); return b.includes(last) && !b.includes(first); }); return f; };
const onDisk = (id) => async (S) => ({ kept: await until(() => !!copyIn(S.text('s.buf'), id)) });
/** held behind the turn that runs, it goes as that one is over, on a link that swallows it; another message's turn begins behind the mark */
const drained = async (S) => {
  const f = await running(S); S.type('b1', full('b1')); f.held = await until(() => S.recs.some((r) => r.type === 'queue_changed' && J(r).includes('"b1"'))); S.mark('eats.1'); f.over = await S.says(RESULT, state('idle')); f.goes = await until(() => S.text('eaten').includes('"b1"'));
  f.again = await S.drops(1); f.marked = await S.comes(MARKED('b1')); f.next = await S.gives('n1', said('n1')); f.runs = await S.says(state('running'), init('n1'), SPOKE, RESULT, state('idle')); return Object.assign(f, await onDisk('b1')(S));
};
const nextCommand = async (S) => ({ next: await S.gives('c2', said('c2', bare, '/cost')), runs: await S.says(...ITSELF) });
const nextRuns = async (S) => ({ next: await S.gives('b1', said('b1', steer)), runs: await S.says(state('running'), init('b1'), SPOKE, RESULT, state('idle')) }), namesNobody = async (S) => ({ runs: await S.says(...ITSELF) });
const stopLost = (come = true, { rode = false, words = [SPOKE, RESULT, state('idle'), ...ITSELF] } = {}) => async (S) => { const f = await running(S); S.mark('eats.1'); f.given = await S.gives('h1', said('h1', steer), true); if (rode) f.rode = await S.says(TOOL); S.raw(STOP); f.stopped = await until(() => S.text('eaten').includes('"interrupt"')); owes(S, ...words); f.again = await stands(S); const m = await S.comes(MARKED('h1'), come ? LONG : HOLD); if (come) f.marked = m; return f; };
/** a Stop's window that closes behind a turn of the program's own that began with no idle before it, and one whose last tool result was read before the drop */
const LATE = { words: [SPOKE, RESULT, init(), SPOKE, RESULT, state('idle')] }, RODE = { rode: true, words: [RESULT, state('idle')] }, keptAgain = async (S) => ({ named: await S.says(life('h1', 'queued')), next: await S.says(...ITSELF) });
/** the goal first, and the message handed in behind it · a goal alone */
const goalFirst = async (S) => { S.mark('eats.1'); S.raw({ type: 'set-goal', goal: 'reach it' }); const set = await until(() => S.text('eaten').includes('/goal reach it')), eaten = await S.gives('h1', said('h1', steer), true), again = await S.drops(1); return { set, eaten, again, marked: await S.comes(MARKED('h1')) }; };
const goalAlone = (come = true) => async (S) => { S.mark('eats.1'); S.raw({ type: 'set-goal', goal: 'reach it' }); const set = await until(() => S.text('eaten').includes('/goal reach it')), again = await S.drops(1), over = await until(() => S.recs.some((r) => r.webui_unsent), come ? LONG : HOLD); return { set, again, ...(come ? { over } : {}) }; };
const goal = (come = true) => async (S) => { S.mark('eats.1'); const eaten = await S.gives('a1', said('a1'), true); S.raw({ type: 'set-goal', goal: 'reach it' }); const set = await until(() => S.text('eaten').includes('/goal reach it')), again = await S.drops(1), m = await S.comes(MARKED('a1'), come ? LONG : HOLD); return { eaten, set, again, ...(come ? { marked: m } : {}) }; };
/** …it says in time that it came: before its word, so before anything is given. `rode`: a tool result had come before the drop, and the model has only just spoken */
const inTime = (rode, { slow = false, by } = {}) => async (S) => {   // `slow`: the file of the next link is there a while before its names
  if (slow) { S.mark('slow.2'); if (!by) until(() => S.there('up.2')).then(() => S.mark('named.2')); }
  const f = await running(S); f.given = await S.gives('h1', said('h1', steer)); if (rode) f.rode = await S.says(TOOL); const n = Buffer.byteLength(S.text('in')); S.mark('quiet.2'); f.again = await S.drops(1, by);
  S.tells(`[agentd-attach] earlier input ${S.text('up.2').split(' ')[1]}: ${n} bytes arrived, ${n} taken`); f.told = await until(() => S.journal().includes(`${n} bytes arrived`)); S.clear('quiet.2'); f.stands = await until(() => S.journal().split(AGENT).length === 3); f.on = await S.says(...(rode ? [SPOKE] : [TOOL, SPOKE])); return f;
};
/** its turn has said these words and no running one; a message typed behind it is held; the link drops → did it go (`early`) before that turn's end? */
const spoke = (id, line, words, ms) => async (S) => { const f = { given: await S.gives(id, line) }; f.on = await S.says(...words); S.type('b1', said('b1')); f.held = await until(() => S.recs.some((r) => r.type === 'queue_changed' && J(r).includes('"b1"'))); f.again = await S.drops(1); S.early = await until(() => S.text('in').includes('"b1"'), ms); f.over = await S.says(RESULT); f.goes = await until(() => S.text('in').includes('"b1"')); return f; };
/** a goal goes into the turn that runs, a message is held behind it, the link drops → did it go (`early`) before that turn's end? */
const goalMid = (ms) => async (S) => { const f = await running(S); S.raw({ type: 'set-goal', goal: 'reach it' }); f.set = await until(() => S.text('in').includes('/goal reach it')); S.type('b1', said('b1')); f.held = await until(() => S.recs.some((r) => r.type === 'queue_changed' && J(r).includes('"b1"'))); f.again = await S.drops(1); S.early = await until(() => S.text('in').includes('"b1"'), ms); f.over = await S.says(RESULT); f.goes = await until(() => S.text('in').includes('"b1"')); return f; };
/** swallowed, a tool result read behind it; that machine says in time that it did not come, and it goes on the next link; then the model speaks */
const goesAgain = async (S) => {
  const f = await running(S), n = Buffer.byteLength(S.text('in')); S.mark('eats.1'); f.given = await S.gives('h1', said('h1', steer), true); f.rode = await S.says(TOOL); S.mark('quiet.2'); f.again = await S.drops(1);
  S.tells(`[agentd-attach] earlier input ${S.text('up.2').split(' ')[1]}: ${n} bytes arrived, ${n} taken`); f.told = await until(() => S.journal().includes(`${n} bytes arrived`)); S.clear('quiet.2'); f.goes = await until(() => S.text('in').includes('"h1"')); f.on = await S.says(SPOKE); return f;
};
/** behind the mark a Stop, whose answer names it; the program begins its turn and is stopped there; then a turn of its own, answered */
const stopNamed = async (S) => { S.raw(STOP); const stopped = await until(() => S.text('in').includes('"interrupt"')); return { stopped, named: await S.says(STILL, RESULT), follows: await S.says(state('running'), init('h1'), RESULT, state('idle')), next: await S.says(...ITSELF) }; };
/** a command; the link drops, that nobody can count is known, and a message is handed over; then the compaction's word */
const compactsLate = async (S) => { const f = { given: await S.gives('c1', C1) }; f.again = await S.drops(1); f.gone = await until(() => /counts as gone/.test(S.journal())); S.type('h1', said('h1', steer)); f.handed = await S.comes('handed h1'); f.on = await S.says(...COMPACTS, RESULT, state('running'), init('h1'), SPOKE, RESULT, state('idle')); f.over = await over(S, 2); return f; };
/** a typed /clear and the next conversation's first line; there the program goes on (`words`) · the lost one is that /clear */
const nextInit = (...ids) => ({ ...init(...ids), session_id: NEXT_ID }), CLEAR = [state('running'), { type: 'conversation_reset', session_id: CONV, new_conversation_id: NEXT_ID, trigger: 'clear' }, nextInit(), RESULT, state('idle')];
const cleared = (...words) => async (S) => ({ over: await S.says(RESULT, state('idle')), clear: await S.gives('c1', said('c1', bare, '/clear')), next: await S.says(...CLEAR), ...(words.length ? { goesOn: await S.says(...words) } : {}) }), RUNS_THERE = [life('h1', 'queued'), state('running'), life('h1', 'started'), nextInit('h1'), SPOKE, RESULT, state('idle')];
/** …before it another message goes, and its turn runs */
const overtaken = async (S) => ({ over: await S.says(RESULT, state('idle')), next: await S.gives('n1', said('n1')), runs: await S.says(state('running'), init('n1'), SPOKE, RESULT, state('idle')) }), itsOwnTurn = async (S) => ({ over: await S.says(RESULT, state('idle')), own: await S.says(...ITSELF) });
const clearLost = async (S) => ({ given: await S.gives('c1', said('c1', bare, '/clear')), again: await S.drops(1), marked: await S.comes(MARKED('c1')), next: await S.says(...CLEAR) });
const sickly = (run) => async (S) => { S.mark('sick'); const f = await run(S); return { ...f, refused: await until(() => S.healed()) }; };
const STILL = { type: 'control_response', response: { subtype: 'success', request_id: 'stop1', response: { still_queued: [U('h1')] } } };
const COMPACTS = [{ type: 'system', subtype: 'status', status: 'compacting' }], ANSWERS = [init(), SPOKE], hook = (st) => ({ type: 'system', subtype: 'hook_' + st, hook_id: 'k1', hook_event: 'UserPromptSubmit' });
const hooked = (ms) => async (S) => { const f = { given: await S.gives('a1', said('a1')) }; owes(S, hook('started')); f.again = await stands(S); await S.comes(MARKED('a1'), ms); f.runs = await S.says(hook('response'), state('running'), life('a1', 'queued'), init('a1'), SPOKE, RESULT, state('idle')); return f; };
const stopNames = (ms) => async (S) => { const f = await running(S); f.given = await S.gives('h1', said('h1', steer)); S.raw(STOP); f.stopped = await until(() => S.text('in').includes('"interrupt"')); f.named = await S.says(STILL); f.again = await S.drops(1); await S.comes(MARKED('h1'), ms); return f; };
const twice = async (S) => { S.mark('eats.1'); S.mark('brief.2'); const f = { eaten: await S.gives('a1', said('a1'), true) }; S.mark('drop.1'); f.marked = await S.comes(MARKED('a1')); S.early = S.text('up.3') === ''; f.third = await until(() => S.text('up.3') !== ''); return f; };   // `early`: before the third link stood
const lateNone = async (S) => { S.mark('eats.1'); const f = { given: await S.gives('a1', said('a1'), true) }; S.mark('quiet.2'); f.again = await S.drops(1); f.marked = await S.comes(MARKED('a1')); S.tells(`[agentd-attach] earlier input ${S.text('up.2').split(' ')[1]}: 0 bytes arrived, 0 taken`); f.back = await until(() => S.recs.some((r) => r.type === 'queue_dropped')); return f; };
const lateWord = (come = true) => async (S) => { const f = { given: await S.gives('a1', said('a1')) }, n = Buffer.byteLength(S.text('in')); S.mark('quiet.2'); f.again = await S.drops(1); f.marked = await S.comes(MARKED('a1')); S.tells(`[agentd-attach] earlier input ${S.text('up.2').split(' ')[1]}: ${n} bytes arrived, ${n} taken`); f.told = await until(() => /answers late/.test(S.journal())); const m = await S.comes('own-turn a1 link', come ? LONG : HOLD); if (come) f.off = m; return f; };
/** the turn it was handed into is over as the next link stands, and the program names it as waiting; a command is typed → does it wait for that message's own turn (`early`: it did not)? */
const owedTurn = (ms = HOLD) => async (S) => {
  const f = await running(S); f.given = await S.gives('h1', said('h1', steer)); owes(S, RESULT, state('idle'), life('h1', 'queued')); f.again = await stands(S); f.over = await until(() => S.recs.filter((r) => r.state === 'idle').length === 2);
  S.type('c1', said('c1', bare, '/compact')); S.early = await until(() => S.text('in').includes('"c1"'), ms); f.next = await S.says(state('running'), init('h1'), SPOKE, RESULT, state('idle')); f.goes = await until(() => S.text('in').includes('"c1"')); return f;
};

const X = {}, took = {}, T0 = Date.now(), C1 = said('c1', bare, '/compact');
const PLAN = Object.entries({
  s1: [CW, AGENT, lost()], s1k: [CW, KEEPER, lost()], s1m: [CW, MUTE, lost(), HASTY], r1: [RED_SILENT, AGENT, lost(false)], r1m: [RED_SILENT, MUTE, lost(false), HASTY],
  s2: [CW_WAITS, KEEPER, owed()], r2: [RED_DEAF2, KEEPER, owed()], s2m: [CW, MUTE, owed(HOLD)], r2m: [RED_SOON, MUTE, owed(0, undefined, true)], s2n: [CW_WAITS, KEEPER, owed(0, NAMELESS)], r2n: [RED_NONAMES2, KEEPER, owed(0, NAMELESS)], s3: [CW, KEEPER, begins], r3: [RED_DEAF, KEEPER, begins],
  s4: [CW, AGENT, handedIn({ eaten: true }, joined)], r4: [RED_GUESS, AGENT, handedIn({ eaten: true }, joined)], s4k: [CW, KEEPER, goesOn()], r4k: [RED_GUESS, KEEPER, goesOn(false)],
  s5: [CW, AGENT, handedIn({ before: [life('h1', 'queued')], mark: false }, joined)], r5: [RED_FORGETS, AGENT, handedIn({ before: [life('h1', 'queued')], mark: false, ms: LONG }, joined)],
  s6a: [CW, AGENT, handedIn({}, waitsThen)], s6b: [CW, AGENT, handedIn({}, taken)], s6c: [CW, AGENT, handedIn({}, itsOwn)], r6a: [RED_DROPPED, AGENT, handedIn({}, waitsThen)], r6c: [RED_DROPPED, AGENT, handedIn({}, itsOwn)], s6w: [CW, KEEPER, handedIn({}, waitsOn)], r6w: [RED_NAMED, KEEPER, handedIn({}, waitsOn)],
  s7: [CW_WAITS, KEEPER, behind(false)], r7: [RED_JOINS, KEEPER, behind(false)], s7m: [CW, KEEPER, behind(true)], r7m: [RED_OWES, KEEPER, behind(true)], s8: [CW, KEEPER, answered()], s8b: [CW, KEEPER, ours()], r8: [RED_ALL2, KEEPER, answered(LONG)], r8b: [RED_ALL, KEEPER, ours(LONG)],
  s9: [CW, KEEPER, ends('a1', said('a1'))], s9b: [CW, KEEPER, ends('x1', said('x1', bare, '/exit'))], r9: [RED_END, KEEPER, ends('a1', said('a1'))], r9b: [RED_COMMAND, KEEPER, ends('x1', said('x1', bare, '/exit'))], s9q: [CW, KEEPER, endsQueued], r9q: [RED_TOLD, KEEPER, endsQueued], s9r: [CW_WAITS, KEEPER, mayRun], r9r: [RED_OVER, KEEPER, mayRun],
  s10: [CW, KEEPER, then(lost(), takesOff('a1'))], r10: [RED_KEPT, KEEPER, then(lost(), takesOff('a1'))], s12: [CW, KEEPER, itself()], r12: [RED_LATE, KEEPER, itself(false)], s13: [CW, KEEPER, then(lost(), stopThen(LONG))], r13: [RED_WAITS, KEEPER, then(lost(), stopThen(HOLD))],
  s14: [CW_SMALL, KEEPER, handedIn({ eaten: true }, fills)], r14: [RED_PINNED, KEEPER, handedIn({ eaten: true }, fills)], s14n: [CW_SMALL, KEEPER, handedIn({ eaten: true }, then(fills, waitsOn))], r14n: [RED_LAID, KEEPER, handedIn({ eaten: true }, then(fills, waitsOn))],
  s14k: [CW, KEEPER, handedIn({ eaten: true, line: full('h1', steer) }, onDisk('h1'))], r14k: [RED_FILES, KEEPER, handedIn({ eaten: true, line: full('h1', steer) }, onDisk('h1'))], s14d: [CW, KEEPER, drained], r14d: [RED_DRAINED, KEEPER, drained],
  s15: [CW, KEEPER, then(lost(true, 'c1', C1), nextRuns)], r15: [RED_ANY, KEEPER, then(lost(true, 'c1', C1), nextRuns)], s15b: [CW, KEEPER, then(lost(true, 'c1', C1), namesNobody)], s15c: [CW, KEEPER, then(lost(true, 'c1', C1), nextCommand)], r15c: [RED_LOOP, KEEPER, then(lost(true, 'c1', C1), nextCommand)], s15n: [CW, KEEPER, then(lost(), namesNobody)], r15n: [RED_NONAMES, KEEPER, then(lost(), namesNobody)],
  s16: [CW, KEEPER, stopLost()], r16: [RED_READ, KEEPER, stopLost(false)], r16b: [RED_HELD, KEEPER, stopLost()], s16l: [CW, KEEPER, stopLost(true, LATE)], r16l: [RED_WINDOW, KEEPER, stopLost(false, LATE)], s16r: [CW, KEEPER, stopLost(true, RODE)], r16r: [RED_RODE, KEEPER, stopLost(false, RODE)], s16k: [CW, KEEPER, then(stopLost(), keptAgain)], r16k: [RED_AGAIN, KEEPER, then(stopLost(), keptAgain)],
  s17: [CW, KEEPER, goal()], r17: [RED_OPENER, KEEPER, goal(false)], s17s: [CW, KEEPER, then(goal(), stopThen(LONG))], r17s: [RED_LAST, KEEPER, then(goal(), stopThen(HOLD))], s17f: [CW, KEEPER, then(goalFirst, stopThen(LONG))], r17f: [RED_LAST, KEEPER, then(goalFirst, stopThen(HOLD))], s17g: [CW, KEEPER, goalAlone()], r17g: [RED_LAST, KEEPER, goalAlone(false)],
  s18: [CW, AGENT, lateWord(), HASTY], r18: [RED_ANSWER, AGENT, lateWord(false), HASTY], s19: [CW, AGENT, owedTurn()], r19: [RED_OWED, AGENT, owedTurn(LONG)],
  // (where the count tells nothing the message stays in doubt, and the quick copy marks it a tenth of a second behind the link: the end of the scene need not come that soon, so the two reds have the copy that waits)
  s20w: [CW, AGENT, inTime(false, { slow: true })], r20w: [CW_WAITS, AGENT, inTime(false, { slow: true, by: 'file' })],
  s20: [CW, AGENT, inTime(false)], r20: [RED_COUNTED, AGENT, inTime(false)], s20r: [CW, AGENT, inTime(true)], r20r: [RED_PHASE, AGENT, inTime(true)], s21: [CW, KEEPER, spoke('c1', C1, COMPACTS, HOLD)], r21: [RED_FIRST, KEEPER, spoke('c1', C1, COMPACTS, LONG)], s21a: [CW, KEEPER, spoke('a1', said('a1'), ANSWERS, HOLD)], r21a: [RED_FIRST, KEEPER, spoke('a1', said('a1'), ANSWERS, LONG)], s21c: [CW_WAITS, KEEPER, compactsLate], r21c: [RED_COMPACT, KEEPER, compactsLate],
  s22: [CW, KEEPER, hooked(HOLD)], r22: [RED_HOOK, KEEPER, hooked(LONG)], s22q: [CW, KEEPER, stopNames(HOLD)], r22q: [RED_STILL, KEEPER, stopNames(LONG)], s23: [CW_SLOWER, KEEPER, twice], r23: [RED_DOWN, KEEPER, twice], s24: [CW, AGENT, lateNone, HASTY], r24: [RED_BACK, AGENT, lateNone, HASTY],
  s29: [CW_WAITS, KEEPER, handedIn({ eaten: true, mark: false, ms: 0, line: full('h1', steer) }, then(cleared(), (S) => over(S, 2).then((v) => ({ end: v }))))], r29: [RED_STAYS2, KEEPER, handedIn({ eaten: true, mark: false, ms: 0, line: full('h1', steer) }, then(cleared(), (S) => over(S, 2).then((v) => ({ end: v }))))],
  s29m: [CW, KEEPER, handedIn({ eaten: true, line: full('h1', steer) }, cleared())], s29n: [CW, KEEPER, handedIn({}, cleared(...RUNS_THERE))], r29n: [RED_STAYS, KEEPER, handedIn({}, cleared(...RUNS_THERE))], s29c: [CW, KEEPER, clearLost], r29c: [RED_STAYS, KEEPER, clearLost],
  s31: [CW, KEEPER, handedIn({ eaten: true, line: full('h1', steer) }, then(overtaken, cleared()))], r31: [RED_ALONG, KEEPER, handedIn({ eaten: true, line: full('h1', steer) }, then(overtaken, cleared()))], s31o: [CW, KEEPER, handedIn({}, then(itsOwnTurn, cleared(...RUNS_THERE)))], r31o: [RED_ANY_TURN, KEEPER, handedIn({}, then(itsOwnTurn, cleared(...RUNS_THERE)))],
  s32: [CW, KEEPER, handedIn({ eaten: true }, then(cleared(), takesOff('h1')))], r32: [RED_NAMELESS, KEEPER, handedIn({ eaten: true }, cleared())],
  s31b: [CW_SMALL, KEEPER, handedIn({ eaten: true }, then(overtaken, cleared(), fills))], r31b: [RED_COPY, KEEPER, handedIn({ eaten: true }, then(overtaken, cleared(), fills))],
  s30: [CW_FULL, KEEPER, sickly(ends('a1', said('a1')))], r30: [RED_FIRST_WRITE, KEEPER, sickly(ends('a1', said('a1')))],
  s26: [CW, KEEPER, goalMid(HOLD)], r26: [RED_RUNS, KEEPER, goalMid(LONG)], s27: [CW, AGENT, goesAgain], r27: [RED_RODE_ON, AGENT, goesAgain], s28: [CW, KEEPER, handedIn({}, stopNamed)], r28: [RED_STOPS, KEEPER, handedIn({}, stopNamed)],
});
await Promise.all(Array.from({ length: 16 }, async () => { for (let next; (next = PLAN.shift());) { const [k, [w, word, run, more]] = next, t = Date.now(); X[k] = await scene(w, word, run, more); took[k] = Date.now() - t; } }));   // sixteen at a time
console.log(`  · the scenes took ${Date.now() - T0} ms side by side; the longest: ${Object.entries(took).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, ms]) => `${k} ${ms}`).join(' · ')}`);
const bad = Object.entries(X).filter(([, r]) => !Object.values(r.f).every((v) => v === true)).map(([k, r]) => [k, r.f, r.hand, r.tail]);
ok(bad.length === 0, `(the scenes formed: ${Object.keys(X).length})`, bad);
const is = (r, hand, got) => r.hand === hand && r.got === got, brief = (r) => ({ f: r.f, idle: r.idle, hand: r.hand, got: r.got, stopped: r.stopped, restarted: r.restarted, tail: r.tail });
for (const [r, how] of [[X.s1, 'an agent that knows no name'], [X.s1k, 'the ssh keeper'], [X.s1m, 'a keeper that never says a word']]) ok(is(r, MARKED('a1'), ''), `① ${how}: what the link swallowed is marked «Not confirmed», and is given to nobody again`, brief(r));
ok(['s1', 's1k', 's1m'].every((k) => X[k].bubble('a1') === 'unconfirmed link'), '① …on the page, with the reason that the link died', ['s1', 's1k', 's1m'].map((k) => X[k].bubble('a1')));
ok(['s1', 's1k', 's1m'].every((k) => X[k].stopped === 'a1 unconfirmed link' && X[k].restarted === 'a1 unconfirmed link'), '① …and in the history of the conversation, its words with it: after a Resume, and behind a restart of the hub while it lives', ['s1', 's1k', 's1m'].map((k) => brief(X[k])));
ok(is(X.r1, '', '') && is(X.r1m, '', '') && X.r1.bubble('a1') === 'none' && X.r1.stopped === '', `RED ① (counted as gone and not said): in ${HOLD} ms no word, and nothing of it in the history`, [brief(X.r1), brief(X.r1m)]);
ok(is(X.s2, '', 'a1') && X.s2.stopped === '', '② its turn began in the output that was owed from before the drop: never marked', brief(X.s2));
ok(is(X.s2m, '', 'a1') && X.r2m.hand.startsWith(MARKED('a1')), `② …nor while no link stands, which here is ${HOLD} ms (a keeper that never says a word) · RED (counted from the try, not from the link): marked, and it runs`, [brief(X.s2m), brief(X.r2m)]);
ok(is(X.r2, MARKED('a1'), 'a1'), 'RED ② (the names not heard): marked, though it runs', brief(X.r2));
ok(is(X.s2n, '', 'a1') && is(X.r2n, MARKED('a1'), 'a1'), '② …of a program that writes no names a turn that began meanwhile is taken for its own · RED: marked', [brief(X.s2n), brief(X.r2n)]);
ok(is(X.s3, `${MARKED('a1')}, own-turn a1 link`, 'a1') && X.s3.bubble('a1') === 'none' && X.s3.stopped === '' && X.s3.restarted === '', '③ marked, then its turn begins: the mark goes by itself, and nothing of it is left on a page opened later', [brief(X.s3), X.s3.bubble('a1')]);
ok(J(X.s3.ops.filter((o) => o.op === 'edit' && o.fields && 'queueState' in o.fields).map((o) => o.fields)) === J([{ queueState: 'unconfirmed', doubt: 'link' }, { queueState: null, doubt: null }]), '③ …to an open page the mark and its reason come in one word, and leave in one', X.s3.ops.filter((o) => o.op === 'edit'));
ok(is(X.r3, MARKED('a1'), 'a1') && X.r3.bubble('a1') === 'unconfirmed link', 'RED ③ (the names not heard): the mark stays on a message that ran', brief(X.r3));
ok(is(X.s4, `handed h1, ${MARKED('h1')}`, 'm0') && X.s4.bubble('h1') === 'unconfirmed link', '④ one handed into a running turn, swallowed: marked, and the tool result after it does not say it read', brief(X.s4));
ok(X.r4.got === 'm0' && X.r4.hand.endsWith('landed h1'), 'RED ④ (left among the handed): «Steered», and it never arrived', brief(X.r4));
ok(is(X.s4k, `handed h1, ${MARKED('h1')}`, 'm0') && X.s4k.bubble('h1') === 'unconfirmed link', '④ …the ssh keeper gives its output before its word: what the turn did meanwhile does not say it read either', brief(X.s4k));
ok(is(X.r4k, 'handed h1, landed h1', 'm0'), 'RED ④ (its fate guessed before that): «Steered», and no mark', brief(X.r4k));
ok(is(X.s5, 'handed h1, landed h1', 'm0,h1'), '⑤ the program had named it before the drop: no mark, and it reads «Steered» as ever', brief(X.s5));
ok(X.r5.hand.includes(MARKED('h1')), 'RED ⑤ (that name forgotten): marked', brief(X.r5));
ok(is(X.s6a, `handed h1, ${MARKED('h1')}, handed h1 link, landed h1`, 'm0,h1') && X.s6a.bubble('h1') === 'steered', '⑥ marked, then the program says that it waits there: handed again, and read with the next tool result', brief(X.s6a));
ok(is(X.s6b, `handed h1, ${MARKED('h1')}, landed h1 link`, 'm0,h1') && X.s6b.bubble('h1') === 'steered', '⑥ …or that the running turn took it in: «Steered»', brief(X.s6b));
ok(is(X.s6c, `handed h1, ${MARKED('h1')}, handed h1 link, own-turn h1`, 'm0,h1') && X.s6c.bubble('h1') === 'none', '⑥ …or that turn is over and it runs as one of its own: an ordinary message', brief(X.s6c));
ok(X.s6w.stopped === 'h1 unconfirmed' && X.s6w.restarted === '' && X.r6w.restarted === 'h1 unconfirmed link', '⑥ …its record says so: no mark while that conversation lives, and should it end now, the words of an ended one · RED (not written down): marked for a connection that is long back', [brief(X.s6w), brief(X.r6w)]);
ok([X.r6a, X.r6c].every((r) => r.hand === `handed h1, ${MARKED('h1')}, handed h1 link`), 'RED ⑥ (not taken back among the handed): what became of it is never said', [brief(X.r6a), brief(X.r6c)]);
ok(is(X.s7, 'handed b1, own-turn b1', 'b1') && X.s7.bubble('b1') === 'none', '⑦ one handed over behind it starts the turn the lost one was to start: an ordinary message', brief(X.s7));
ok(is(X.r7, 'handed b1, landed b1', 'b1'), 'RED ⑦ (that turn not told from another): «Steered» into its own turn', brief(X.r7));
ok(is(X.s7m, `handed b1, ${MARKED('a1')}, own-turn b1`, 'b1') && X.s7m.idle === 0 && X.s7m.bubble('a1') === 'unconfirmed link', '⑦ …and where the mark came first: the same, no word that all is over in between, and the lost one keeps its mark', brief(X.s7m));
ok(X.r7m.hand.endsWith('landed b1'), 'RED ⑦ (the turn it is owed forgotten with the lost one): «Steered» into its own turn', brief(X.r7m));
ok(is(X.s8, '', 'm0') && is(X.s8b, '', ''), "⑧ a message whose turn had begun is not marked, nor is a line of VibeSpace's own", [brief(X.s8), brief(X.s8b)]);
ok(X.r8.hand === MARKED('m0') && X.r8b.hand === MARKED('v1'), 'RED ⑧ (all that went): both are marked', [brief(X.r8), brief(X.r8b)]);
ok(is(X.s9, 'unconfirmed a1 exit', 'a1') && X.s9.bubble('a1') === 'unconfirmed' && X.s9.stopped === 'a1 unconfirmed', '⑨ the conversation ends with it unanswered: the same mark, for the reason that it ended', brief(X.s9));
ok(is(X.s9b, '', 'x1') && is(X.r9b, 'unconfirmed x1 exit', 'x1'), '⑨ …a command is not marked there: it may be what ended it · RED', [brief(X.s9b), brief(X.r9b)]);
ok(is(X.r9, '', 'a1') && X.r9.stopped === '', 'RED ⑨ (the end does not say it): silent', brief(X.r9));
ok(is(X.s9q, 'handed h1, unconfirmed h1 exit', 'm0,h1') && X.s9q.bubble('h1') === 'unconfirmed' && is(X.r9q, 'handed h1', 'm0,h1'), '⑨ …one that the program had queued and not taken as it ended: marked too · RED (its name taken for an answer): «handed over» for good', [brief(X.s9q), brief(X.r9q)]);
ok(is(X.s9r, MARKED('a1'), 'a1') && is(X.r9r, 'unconfirmed a1 exit', 'a1'), '⑨ …where that program may still run it is not said that it ended · RED', [brief(X.s9r), brief(X.r9r)]);
ok(is(X.s10, `${MARKED('a1')}, dismissed a1 dismiss`, '') && X.s10.stopped === '', '⑩ the person takes a marked one off: its record is ended, no later view draws it', brief(X.s10));
ok(is(X.r10, MARKED('a1'), '') && X.r10.stopped === 'a1 unconfirmed link', 'RED ⑩ (its record not known as open): refused, and it stays', brief(X.r10));

ok(is(X.s12, MARKED('a1'), 'm0') && X.s12.bubble('a1') === 'unconfirmed link', '⑫ the program had begun a turn by itself meanwhile, and named nobody: the lost one is marked', brief(X.s12));
ok(is(X.r12, '', 'm0'), 'RED ⑫ (looked at once that output was read): silent', brief(X.r12));
ok(is(X.s13, MARKED('a1'), 'b1') && X.s13.idle === 1, '⑬ behind the mark nothing waits for that turn: it is said to be over, and behind a Stop the next message goes', brief(X.s13));
ok(is(X.r13, MARKED('a1'), '') && X.r13.idle === 0, `RED ⑬ (still waited for): in ${HOLD} ms the next message has gone nowhere`, brief(X.r13));
ok(X.s14.inRing('h1') === null && X.s14.restarted === 'h1 unconfirmed link' && X.r14.inRing('h1') === 'none', "⑭ the wrapper's buffer cut to its size: a marked message is not laid at its end again, its record draws it · RED: an ordinary message there, once the hub starts anew", [X.s14.inRing('h1'), X.s14.restarted, X.r14.inRing('h1')]);
ok(X.s14n.inRing('h1') === 'handed' && X.r14n.inRing('h1') === null && X.r14n.restarted === '', '⑭ …named as waiting there once its copy had left the buffer: it stands in it again · RED: drawn by nobody, once the hub starts anew', [X.s14n.inRing('h1'), X.r14n.inRing('h1'), brief(X.s14n), brief(X.r14n)]);
const [ALL, CUT_OFF] = [`${PNG},${WORDS('h1').length}`, 'gone,401'], read = await Promise.all([X.s14k.whole('h1'), X.r14k.whole('h1'), X.s14d.whole('b1'), X.r14d.whole('b1')]);
ok(read[0] === ALL && X.s14k.inRing('h1') === 'unconfirmed link', '⑭ a marked message with a picture and a long text, read as by a hub that starts anew: both whole', [read[0].slice(0, 80), X.s14k.inRing('h1')]);
ok(read[1] === CUT_OFF, 'RED ⑭ (its copy settled at the mark): no picture, and 400 characters of the text', read[1].slice(0, 80));
ok(read[2] === ALL && read[3] === CUT_OFF, "⑭ …and one that was held first, behind the turn of the next message · RED (that turn taken for the one it began): cut off", [read[2].slice(0, 80), read[3].slice(0, 80)]);
ok(is(X.s15, MARKED('c1'), 'b1') && X.r15.hand === `${MARKED('c1')}, own-turn c1 link`, "⑮ a command bears no stamp: another message's turn does not take its mark off · RED (any turn that begins)", [brief(X.s15), brief(X.r15)]);
ok(is(X.s15b, `${MARKED('c1')}, own-turn c1 link`, '') && X.s15b.bubble('c1') === 'none', '⑮ …a turn that names nobody, with nothing given since, does', brief(X.s15b));
ok(is(X.s15c, MARKED('c1'), 'c2') && is(X.r15c, `${MARKED('c1')}, own-turn c1 link`, 'c2'), '⑮ …another command goes and its turn begins: the lost one keeps its mark · RED', [brief(X.s15c), brief(X.r15c)]);
ok(is(X.s15n, `${MARKED('a1')}, own-turn a1 link`, '') && is(X.r15n, MARKED('a1'), ''), '⑮ …a message to a program that writes no names: the same as a command · RED: the mark stays for good', [brief(X.s15n), brief(X.r15n)]);
ok(is(X.s16, `handed h1, ${MARKED('h1')}`, 'm0') && X.s16.bubble('h1') === 'unconfirmed link' && X.s16.stopped === 'h1 unconfirmed link', '⑯ a Stop swallowed with it had called it «kept»: marked, on the page and in its record', [brief(X.s16), X.s16.bubble('h1')]);
ok(is(X.r16, 'handed h1, landed h1 after-stop', 'm0'), 'RED ⑯ (among those that the next answered turn read): «read», and it never arrived', brief(X.r16));
ok(X.r16b.stopped === '', 'RED ⑯ («kept» written down for one that nobody has named): nothing of it in the history', brief(X.r16b));
ok([X.s16l, X.s16r].every((r) => is(r, `handed h1, ${MARKED('h1')}`, 'm0') && r.stopped === 'h1 unconfirmed link'), "⑯ …the same where that Stop's window closes behind a turn of the program's own, and where a tool result had come before the drop", [brief(X.s16l), brief(X.s16r)]);
ok(is(X.r16l, 'handed h1, landed h1 after-stop', 'm0') && is(X.r16r, 'handed h1, landed h1', 'm0'), 'RED ⑯ (that window does not ask): «read», and «Steered»', [brief(X.r16l), brief(X.r16r)]);
ok(is(X.s16k, `handed h1, ${MARKED('h1')}, kept h1 link, landed h1 after-stop`, 'm0') && is(X.r16k, `handed h1, ${MARKED('h1')}, kept h1 link`, 'm0'), '⑯ …named after the mark: kept again, and read with the next turn that is answered · RED: that is never said', [brief(X.s16k), brief(X.r16k)]);
ok(is(X.s17, MARKED('a1'), '') && is(X.r17, '', ''), '⑰ a goal set behind it was to open that turn as well: the message is marked · RED (the last one alone looked at): silent', [brief(X.s17), brief(X.r17)]);
ok(is(X.s17s, MARKED('a1'), 'b1') && X.s17s.idle === 1 && is(X.s17f, `handed h1, ${MARKED('h1')}`, 'b1') && X.s17f.idle === 1, '⑰ …and behind the mark that turn is over, whoever wrote its last line, the goal set behind the message or before it: a Stop, and the next message goes', [brief(X.s17s), brief(X.s17f)]);
ok(is(X.r17s, MARKED('a1'), '') && X.r17s.idle === 0 && is(X.r17f, `handed h1, ${MARKED('h1')}`, '') && X.r17f.idle === 0, `RED ⑰ (only a marked message ends the wait): in ${HOLD} ms the next message has gone nowhere, in both`, [brief(X.r17s), brief(X.r17f)]);
ok(X.s17g.idle === 1 && X.s17g.hand === '' && X.r17g.idle === 0, '⑰ …a goal alone that went on such a link: its turn is over too · RED', [brief(X.s17g), brief(X.r17g)]);
ok(is(X.s18, `${MARKED('a1')}, own-turn a1 link`, 'a1') && is(X.r18, MARKED('a1'), 'a1'), '⑱ that machine says late that it came: the mark goes · RED: it stays', [brief(X.s18), brief(X.r18)]);
ok(is(X.s19, 'handed h1, own-turn h1', 'm0,h1,c1') && X.s19.early === false && X.r19.early === true && X.r19.got === 'm0,h1,c1', '⑲ the turn it was handed into is over meanwhile, and the program names it as waiting: a command waits for its own turn · RED (not owed): it goes first', [X.s19.early, brief(X.s19), X.r19.early, brief(X.r19)]);
ok(is(X.s20, 'handed h1, landed h1', 'm0,h1') && X.s20.bubble('h1') === 'steered' && is(X.r20, 'handed h1', 'm0,h1'), '⑳ that machine counts in time that it came: no mark, and it reads «Steered» with the next tool result · RED (the count tells nothing of it): «handed over» for good', [brief(X.s20), brief(X.r20)]);
ok(is(X.s20w, 'handed h1, landed h1', 'm0,h1') && is(X.r20w, 'handed h1', 'm0,h1') && X.r20w.tail.some((l) => l.includes('earlier input undefined')), "⑳ …the scene itself, on a machine that is slow to write: it waits for the next link's names · RED (for their file alone, which is there before them): it asks for «undefined», and the count tells nothing", [brief(X.s20w), brief(X.r20w)]);
ok(is(X.s20r, 'handed h1, landed h1', 'm0,h1') && is(X.r20r, 'handed h1', 'm0,h1'), "⑳ …at the model's next word, where a tool result had come before the drop · RED (that forgotten with the link): not yet", [brief(X.s20r), brief(X.r20r)]);
ok(is(X.s21, '', 'c1,b1') && X.s21.early === false && is(X.s21a, '', 'a1,b1') && X.s21a.early === false, '㉑ a command whose compaction runs, and a message whose answer has begun, with no running word of the program: not marked, and what is held waits for the end of that turn', [brief(X.s21), brief(X.s21a)]);
ok(X.r21.hand.startsWith(MARKED('c1')) && X.r21.early === true && X.r21a.hand.startsWith(MARKED('a1')) && X.r21a.early === true, 'RED ㉑ (its first word not heard): marked, and the held one goes into it, both', [brief(X.r21), brief(X.r21a)]);
ok(is(X.s21c, 'handed h1, own-turn h1', 'c1,h1') && X.r21c.hand.includes('unconfirmed c1'), '㉑ …its first word is read inside the two seconds, and a message was handed over behind it: the command is not marked · RED', [brief(X.s21c), brief(X.r21c)]);
ok(is(X.s22, '', 'a1') && X.r22.hand.startsWith(MARKED('a1')), "㉒ the program's hook on a prompt runs as the link comes back: no mark, its turn begins · RED", [brief(X.s22), brief(X.r22)]);
ok(is(X.s22q, 'handed h1', 'm0,h1') && is(X.r22q, `handed h1, ${MARKED('h1')}`, 'm0,h1'), "㉒ the answer to a Stop names it among what waits there: no mark · RED", [brief(X.s22q), brief(X.r22q)]);
ok(X.s23.early === false && is(X.s23, MARKED('a1'), '') && X.r23.early === true, '㉓ the next link ends inside the two seconds: nothing is said while none stands, and it is said once, behind the third · RED', [X.s23.early, brief(X.s23), X.r23.early]);
ok(is(X.s24, MARKED('a1'), '') && X.s24.back === 'a1' && X.s24.stopped === '' && X.s24.restarted === '' && !String(X.s24.bubble('a1')).startsWith('unconfirmed') && X.r24.stopped === 'a1 unconfirmed link', '㉔ that machine says late that a marked one did not come: back in the box, once, and no mark is left · RED (its record left open): marked in the history, and in the box', [X.s24.back, X.s24.bubble('a1'), brief(X.s24), brief(X.r24)]);
ok(is(X.s26, '', 'm0,b1') && X.s26.early === false && X.s26.idle === 0 && X.r26.early === true, '㉖ a goal set while a turn runs, then a drop: nothing goes before that turn is over, and nobody says that it is · RED: the held one goes into it', [X.s26.early, brief(X.s26), X.r26.early, brief(X.r26)]);
ok(is(X.s27, 'handed h1', 'm0,h1') && is(X.r27, 'handed h1, landed h1', 'm0,h1'), '㉗ it did not come and goes again: a tool result from before the drop says nothing of it · RED: «Steered» at the next word', [brief(X.s27), brief(X.r27)]);
ok(is(X.s28, `handed h1, ${MARKED('h1')}, kept h1 link, landed h1 after-stop`, 'm0,h1') && X.r28.hand === `handed h1, ${MARKED('h1')}, handed h1 link, landed h1`, "㉘ marked, then named by a Stop's answer: that Stop kept it, and the next answered turn has read it · RED: «Steered»", [brief(X.s28), brief(X.r28)]);
const both = (r) => ({ ...brief(r), went: r.went, photos: r.photos.map((x) => x.slice(0, 40)) });
ok(X.s29.hand === `handed h1, ${MARKED('h1')}` && X.s29.stopped === '' && X.s29.went === 'h1 unconfirmed link' && X.s29.photos[1] === PNG, '㉙ the conversation is cleared inside the two seconds, and ends: the message is «Not confirmed» in the one that began, with its photo, and not in the one before', both(X.s29));
ok(X.r29.stopped === 'h1 unconfirmed' && X.r29.went === 'h1 unconfirmed link', 'RED ㉙ (it stays with the one before): it stands in both', both(X.r29));
ok(X.s29m.stopped === '' && X.s29m.went === 'h1 unconfirmed link' && X.s29m.photos[1] === PNG, '㉙ …cleared behind the mark: the same', both(X.s29m));
ok(X.s29n.hand === `handed h1, ${MARKED('h1')}, handed h1 link, own-turn h1` && X.s29n.stopped === '' && X.s29n.went === '' && X.s29n.bubble('h1') === 'none', '㉙ …and there the program names it and runs it: nothing of it is left in either', both(X.s29n));
ok(X.r29n.stopped === 'h1 unconfirmed link' && X.r29n.went === '', 'RED ㉙ (it stays with the one before): «Not confirmed» there for good, and it ran', both(X.r29n));
ok(X.s29c.hand === `${MARKED('c1')}, own-turn c1 link` && X.s29c.stopped === '' && X.s29c.went === '' && X.r29c.stopped.startsWith('c1 unconfirmed link'), '㉙ …the lost /clear itself, marked, and then it clears: nothing of it is left · RED: in the one before, for good', [both(X.s29c), both(X.r29c)]);
ok(X.s31.stopped === 'h1 unconfirmed link' && X.s31.photos[0] === PNG && X.s31.went === '' && X.r31.stopped === '' && X.r31.went === 'h1 unconfirmed link', '㉙ …a message that went behind it had its turn, and then it is cleared: it stays with the conversation it was sent in, with its photo · RED (it goes along at every clear): in the next one', [both(X.s31), both(X.r31)]);
ok(X.s31o.stopped === '' && X.s31o.went === '' && X.s31o.bubble('h1') === 'none' && X.r31o.stopped === 'h1 unconfirmed link', "㉙ …a turn of the program's own is no word of it: it goes along, and runs there · RED (any turn): «Not confirmed» in the one before for good, and it ran", [both(X.s31o), both(X.r31o)]);
ok(X.s29m.along('h1') && X.s29m.offers('h1') === 'dismiss' && X.s29m.asks('h1').before === false && !X.s31.along('h1') && X.s31.offers('h1') === 'nothing' && X.s31.asks('h1').before === true, '㉙ …in the window that was cleared the card above the line offers «Dismiss», and the hub takes the press; one that stayed with the conversation before offers nothing', [X.s29m, X.s31].map((x) => [x.along('h1'), x.offers('h1'), x.asks('h1')]));
ok(X.s32.hand === `handed h1, ${MARKED('h1')}, dismissed h1 dismiss` && X.s32.stopped === '' && X.s32.went === '' && X.s32.asks('h1').state === 'dismissed', '㉙ …the press: its record is ended in both conversations', [both(X.s32), X.s32.asks('h1')]);
ok(!X.r32.along('h1') && X.r32.offers('h1') === 'nothing' && X.r32.asks('h1').before === true && X.r32.went === 'h1 unconfirmed link', 'RED ㉙ (nobody says which went along): nothing is offered, and its record stands in the conversation that runs', [both(X.r32), X.r32.offers('h1')]);
ok(X.s31b.inRing('h1') === null && X.r31b.inRing('h1') === 'none', "㉙ …nothing of it is laid at the buffer's end again, where the next conversation stands · RED (its copy left open): an ordinary message there", [X.s31b.inRing('h1'), X.r31b.inRing('h1')]);
ok(X.s30.stopped === 'a1 unconfirmed' && X.r30.hand === X.s30.hand && X.r30.stopped === '', '㉚ no room on the disk as the mark is written at the end: the last write behind it brings it · RED (that write before the mark): nothing of it in the history', [both(X.s30), both(X.r30)]);
// ㉕ the last message that the agent has read, for a rewind
const CUT = 'src/rewind-cut.js', { lastSeenIdOf } = require(path.join(REPO, CUT)), LIST = [{ role: 'user', uuid: 'u1' }, { role: 'user', uuid: 'u2', queueState: 'unconfirmed', doubt: 'link' }];
const seenRed = MUT.load(CUT, anchored(fs.readFileSync(path.join(REPO, CUT), 'utf8'), " && m.queueState !== 'unconfirmed'", '', 'a marked one is not read'), 'seen').lastSeenIdOf(LIST);
ok(lastSeenIdOf(LIST) === 'u1' && seenRed === 'u2', '㉕ a rewind names the newest message known to have been read, not a marked one · RED: a name that the program may not hold', [lastSeenIdOf(LIST), seenRed]);

// ⑪ the hub starts anew: it reads the wrapper's copy and words, and the program's own record of the same message
const MM = 'src/message-manager.js', MSRC = fs.readFileSync(path.join(REPO, MM), 'utf8'), { MessageManager } = require(path.join(REPO, MM));
const RED_POOL = MUT.load(MM, anchored(MSRC, "(state === 'unconfirmed' && doubt !== 'link')", "state === 'unconfirmed'", 'one whose program lives stays to be claimed'), 'pool').MessageManager;
const RED_AFTER = MUT.load(MM, anchored(MSRC, "      if (state === 'unconfirmed' && this._cliHas && this._cliHas.has(String(msgId))) continue;", '', "the program's record stands above"), 'after').MessageManager;
const COPY = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'the words of a1' }] }, msgId: 'a1', cliUuid: U('a1'), _fromWebui: true, webui_copy: true, timestamp: new Date().toISOString() };
const WORD = { type: 'input_handover', state: 'unconfirmed', msg_ids: ['a1'], via: 'link' }, OWN = { type: 'user', uuid: U('a1'), promptSource: 'sdk', timestamp: new Date().toISOString(), message: { role: 'user', content: [{ type: 'text', text: 'the words of a1' }] } };
{ // row B-e4c4, the list alone: two clears, and the message goes along at the first one only
  const LINE = (n) => ({ type: 'system', subtype: 'vs_cleared', uuid: 'vscleared-' + n, of: n, before: { id: 'before-' + n, name: null } }), ALONG = { type: 'input_handover', state: 'along', msg_ids: ['h1', 'gone'] };
  const two = (M) => { const m = new M('ld-two'), at = [], of = () => { const x = m.undeliveredOf('h1'); at.push(`${x.state} ${x.before ? 'before' : 'here'}`); }; m.processLive(adapter.formatChatInput('the words of h1', 'h1', {}).userMsg); m.processLive({ type: 'input_handover', state: 'unconfirmed', msg_ids: ['h1'], via: 'link' }); m.processLive(ALONG); of(); m.processLive(LINE('n1')); of(); m.processLive(ALONG); of(); m.processLive(LINE('n2')); of(); return at.join(', '); };
  const real = two(MessageManager), keeps = two(MUT.load(MM, anchored(MSRC, '    for (const m of this.messages) if (m.wentAlong) m.wentAlong = false;', '', 'an earlier clear forgotten'), 'two-clears').MessageManager);
  ok(real === 'unconfirmed here, unconfirmed before, unconfirmed here, unconfirmed before' && keeps.endsWith('unconfirmed here'), '㉙ …at a second clear it is said anew: one that is not named then is the conversation\'s before · RED (the first word stays): offered, and no record to end', { real, keeps });
}
const drawn = (M, ...list) => { const m = new M('ld-r'); m.convertHistory(list); return m.messages.filter((x) => x.role === 'user').map((x) => `${x.queueState || 'none'}${x.doubt ? ' ' + x.doubt : ''}`).join(); };
ok(drawn(MessageManager, COPY, WORD) === 'unconfirmed link', '⑪ (the wrapper\'s copy and its word alone: marked)', drawn(MessageManager, COPY, WORD));
ok(drawn(MessageManager, COPY, WORD, OWN) === 'none' && drawn(MessageManager, COPY, OWN, WORD) === 'none', "⑪ the program's own record of it, behind that word or before it: one bubble, no mark", [drawn(MessageManager, COPY, WORD, OWN), drawn(MessageManager, COPY, OWN, WORD)]);
ok(drawn(RED_POOL, COPY, WORD, OWN) === 'unconfirmed link,none', 'RED ⑪ (its copy let go of at the mark): the message stands there twice', drawn(RED_POOL, COPY, WORD, OWN));
ok(drawn(RED_AFTER, COPY, OWN, WORD) === 'unconfirmed link', 'RED ⑪ (that record not looked at): the mark on a message that ran', drawn(RED_AFTER, COPY, OWN, WORD));
report();
