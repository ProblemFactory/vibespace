#!/usr/bin/env node
// meta.remote.lastError contract (2.228.1, the userL "host reconnecting (9)
// with no reason" report): when the remote transport child dies, the wrapper
// must record the child's last stderr line (or exit code) in meta.remote and
// on the _remote_state stdout line, so the status-bar chip tooltip can name
// the concrete failure instead of a bare attempt counter.
// B-0bd4 U2 (b), 主开发 r7574 / r7640 — THE KEEPER's MAY-RUN MARK on the same transport road, both chat wrappers for real: the
// transport prints the keeper's _remote_mayrun sentinel and ends as the keeper's attach does (4); the wrapper never attaches again
// (the transport ran ONCE), records no exit code of the CLI, keeps the state in its final meta and ends (0). RED: a copy of each
// wrapper without its may-run end reconnects (the transport runs again).
// THE LINK'S WORDS (row B-437e, the files press): the hub refuses a rewind while the wrapper says «reconnecting» (src/server/input-road.js
// linkDown). Its ground, on both wrappers for real: a transport that fails is tried again without an end and the word is said anew at every try;
// one that attaches says «connected» at its own word on stderr, for an idle program sends no byte, and from then on «reconnecting» is said again
// each minute while a try hangs (the hub goes by the word's age); what a dead transport still had in its pipe says nothing.
// RED: a copy without the attach's word, one that says the word once, and one that believes the dead transport.
// A LINE TYPED TO CODEX WHILE THE LINK IS DOWN (row B-a134) is kept until a transport has attached, and goes into that one alone, once and in order: each try
// is a process that takes what it is given at once, and one that fails, or whose program has no session open yet, loses it. RED: a copy without
// the hold, one that does not know the agent's client, one that writes to a session that has ended, one that asks before it has read what the
// program said meanwhile, and one that still does what it said had failed. A Codex goal, a review and what a turn runs under keep their place among
// the messages, a permission mode picked meanwhile is said at once, a Stop is done once the link is back (one the link cut is asked anew) and is never a
// dead button, and a goal nobody answered is said not to have changed. No more than a bounded number wait; what waits as the program ends, or is one too
// many, is given back or said. Claude's half is scripts/test-wrapper-input-gone.mjs (row B-4f35); here its Stop while the link is down: what the person
// typed goes back into the box, at its place, and a turn that one of those lines had opened is said to be over.
import { anchored } from './scratch.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
import modeReach from '../src/mode-reach.js';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lasterr-'));
const buf = path.join(dir, 't.buf');
const metaPath = path.join(dir, 't.json');

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) console.log(`  ✓ ${name}`);
  else { failed++; console.error(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
};

// OFFSET_MODE via VIBESPACE_REMOTE_SID; the "transport" child fails fast with
// a distinctive stderr line, driving the reconnect loop.
const child = spawn(process.execPath, [
  'data/bin/chat-wrapper.js', buf, metaPath,
  'sh', '-c', 'echo "ssh: connect to host 203.0.113.9 port 22: Connection timed out" >&2; exit 255',
], { env: { ...process.env, VIBESPACE_REMOTE_SID: 'sess-test-1' }, stdio: ['pipe', 'pipe', 'pipe'] });

let stdout = '';
child.stdout.on('data', (d) => { stdout += d; });

await new Promise((r) => setTimeout(r, 3500));
child.kill('SIGKILL');
await new Promise((r) => setTimeout(r, 200));

let meta = {};
try { meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch {}
check('meta.remote.state is reconnecting', meta.remote?.state === 'reconnecting', JSON.stringify(meta.remote));
check('meta.remote.lastError carries the stderr line',
  verdictOf(/Connection timed out/.test(meta.remote?.lastError || '')), meta.remote?.lastError);
const stateLines = stdout.split('\n').filter((l) => l.includes('"_remote_state"'));
const last = stateLines.length ? JSON.parse(stateLines[stateLines.length - 1]) : null;
check('_remote_state line carries lastError', verdictOf(/Connection timed out/.test(last?.lastError || '')), JSON.stringify(last));
check('attempts increment', (last?.attempts || 0) >= 1);


// ── THE MAY-RUN MARK (B-0bd4 U2 (b)): both wrappers end on the keeper's sentinel, never attaching again
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SENT = JSON.stringify({ type: '_remote_mayrun', pid: 4242, why: 'no-birth' });
const runWrapper = async (file, tag) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mayrun-'));
  const runs = path.join(d, 'runs');
  // the stand-in keeps the keeper's DRAIN (its attach ends 400 ms after the buffer's last bytes, the sentinel among them): the codex
  // wrapper writes its «initialize» into the transport at boot, and a transport gone before that write ends it (r7735: not formed)
  const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), 'sh', '-c', `echo x >> '${runs}'; printf '%s\\n' '${SENT}'; sleep 1; exit 4`],
    { env: { ...process.env, VIBESPACE_REMOTE_SID: 'sess-mayrun-' + tag }, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = ''; w.stdout.on('data', (x) => { out += x; }); w.stderr.on('data', () => { });
  const code = await Promise.race([new Promise((r) => w.on('exit', (c) => r(c))), new Promise((r) => setTimeout(() => r('running'), 8000))]);
  if (code === 'running') { try { w.kill('SIGKILL'); } catch { } }   // this suite's own wrapper (a RED copy keeps reconnecting)
  let meta = {}; try { meta = JSON.parse(fs.readFileSync(path.join(d, 'w.json'), 'utf8')); } catch { }
  let n = 0; try { n = fs.readFileSync(runs, 'utf8').split('\n').filter(Boolean).length; } catch { }
  // FORMED: the wrapper's own log says it read the sentinel (each wrapper logs beside its buffer)
  let journal = ''; for (const f of ['chat-wrapper.log', 'codex-chat-wrapper.log']) { try { journal += fs.readFileSync(path.join(d, f), 'utf8'); } catch { } }
  const formed = /remote session may still run on the host/.test(journal);
  fs.rmSync(d, { recursive: true, force: true });
  return { code, meta, out, runs: n, formed, journalTail: journal.slice(-240) };
};
const M = mutantCopies('mayrun-wrappers', REPO);
const cwSrc = fs.readFileSync(path.join(REPO, 'data/bin/chat-wrapper.js'), 'utf8'), xwSrc = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8');
const END = '    if (OFFSET_MODE && remoteExited === null && remoteMayRun && !shuttingDown) { endMayRun(); return; }\n';
const XEND = "  if (msg.type === '_remote_mayrun') {";
const [cw, xw, cwR, xwR] = await Promise.all([runWrapper('data/bin/chat-wrapper.js', 'cw'), runWrapper('data/bin/codex-chat-wrapper.js', 'xw'),
  runWrapper(M.write('data/bin/chat-wrapper.js', anchored(cwSrc, END, '', 'chat-wrapper without its may-run end', { count: 2 }), 'no-mayrun-end'), 'cw-red'),
  runWrapper(M.write('data/bin/codex-chat-wrapper.js', anchored(xwSrc, XEND, '  if (false) {', 'codex wrapper that does not read the sentinel'), 'no-mayrun-end'), 'xw-red')]);   // anchored(): a gone or doubled anchor THROWS by name
const mark = (m) => m.remote?.state === 'may-run' && m.remote?.pid === 4242 && m.remote?.why === 'no-birth' && m.childExitCode === null;
// r7735: a scene that did not FORM is said as such, ONE line, apart from a wrong answer
if (!cw.formed) check('NOT FORMED: the chat wrapper ended (code ' + cw.code + ') before it read the sentinel', false, cw.journalTail);
else {
  check('chat wrapper: on the may-run sentinel it ends (0) after ONE transport run — never attaching again', cw.code === 0 && cw.runs === 1, JSON.stringify({ code: cw.code, runs: cw.runs }));
  check('chat wrapper: its final meta keeps remote.state may-run (pid 4242, no-birth) and no exit code of the CLI', mark(cw.meta), JSON.stringify({ remote: cw.meta.remote, childExitCode: cw.meta.childExitCode }));
  check('chat wrapper: its stream says the state (_remote_state may-run, the pid and why)', cw.out.split('\n').some((l) => { try { const j = JSON.parse(l); return j.type === '_remote_state' && j.state === 'may-run' && j.pid === 4242 && j.why === 'no-birth'; } catch { return false; } }), cw.out.slice(-300));
}
if (!xw.formed) check('NOT FORMED: the codex wrapper ended (code ' + xw.code + ') before it read the sentinel', false, xw.journalTail);
else check('codex wrapper: the same — ends (0) after ONE transport run, remote.state may-run in its final meta, no exit code', xw.code === 0 && xw.runs === 1 && mark(xw.meta), JSON.stringify({ code: xw.code, runs: xw.runs, remote: xw.meta.remote, childExitCode: xw.meta.childExitCode }));
check('RED: a chat wrapper without its may-run end reconnects (the transport runs again) — the legs above are not blind', cwR.runs >= 2, JSON.stringify({ code: cwR.code, runs: cwR.runs, state: cwR.meta.remote?.state }));
check('RED: a codex wrapper that does not read the sentinel reconnects too', xwR.runs >= 2, JSON.stringify({ code: xwR.code, runs: xwR.runs, state: xwR.meta.remote?.state }));

// ── CODEX'S WRAPPER SAYS WHY TOO: the reason goes with the word, in its meta and on its stream (a machine whose Hub automation list holds its agent back is known by it: src/server/input-road.js)
const GONE = 'echo "ssh: connect to host 203.0.113.9 port 22: Connection timed out" >&2; sleep 1; exit 255', STOOD = 'printf \'%s\\n\' \'{"type":"stand-in"}\'; sleep 1; echo "a line of the program there" >&2; sleep 1; exit 255';   // one that never stands; one that stood, and what came by its stderr then is the program's
const reasonOf = async (file, tag, transport = GONE) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lastword-')), w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), 'sh', '-c', transport],
    { env: { ...process.env, VIBESPACE_REMOTE_SID: 'sess-lastword-' + tag }, stdio: ['pipe', 'pipe', 'pipe'] });
  const gone = new Promise((r) => w.on('exit', r)); w.stderr.on('data', () => { });
  const word = await new Promise((r) => {
    let rest = ''; const t = setTimeout(() => r(null), 10000);
    w.stdout.on('data', (x) => { const lines = (rest + x).split('\n'); rest = lines.pop(); for (const l of lines) { let j = null; try { j = JSON.parse(l); } catch { } const p = j && j.type === 'event_msg' ? j.payload : j; if (p && p.type === '_remote_state' && p.state === 'reconnecting') { clearTimeout(t); r(p); } } });
  });
  let meta = {}; for (let i = 0; i < 50 && !(meta.remote && meta.remote.lastError); i++) { try { meta = JSON.parse(fs.readFileSync(path.join(d, 'w.json'), 'utf8')); } catch { } await new Promise((r) => setTimeout(r, 100)); }   // its meta is written a moment after the word
  w.kill('SIGKILL'); await gone; fs.rmSync(d, { recursive: true, force: true });
  return { line: word && word.lastError, meta: meta.remote && meta.remote.lastError, holds: [word && word.holds, meta.remote && meta.remote.holds] };
};
const [xl, cl, xs, xsR, xlR] = await Promise.all([reasonOf('data/bin/codex-chat-wrapper.js', 'xw'), reasonOf('data/bin/chat-wrapper.js', 'cw'), reasonOf('data/bin/codex-chat-wrapper.js', 'xw-stood', STOOD),
  reasonOf(M.write('data/bin/codex-chat-wrapper.js', anchored(xwSrc, 'const last = REMOTE_SID && !linkHeard ?', 'const last = REMOTE_SID ?', 'codex wrapper that takes a line of the program for a reason'), 'any-line'), 'xw-any', STOOD),
  reasonOf(M.write('data/bin/codex-chat-wrapper.js', anchored(xwSrc, 'if (last && !ATTACH_STANDS.test(last)) lastChildError = last.slice(0, 200);', '', 'codex wrapper that does not keep what its transport said'), 'no-last-word'), 'xw-red')]);
check('codex wrapper: its «reconnecting» carries what the transport said last, on its stream and in its meta', [xl.line, xl.meta].every((x) => /Connection timed out/.test(x || '')), JSON.stringify(xl));
check('both wrappers say with it that a line given meanwhile is kept till the way stands (the hub lets a reply through by that word)', [xl, cl].every((x) => JSON.stringify(x.holds) === '[1,1]'), JSON.stringify([xl.holds, cl.holds]));
check('codex wrapper: a line that came while the transport stood is the program\'s own, never the reason of a later drop', [xs.line, xs.meta].every((x) => x === 'transport exited with code 255'), JSON.stringify(xs));
check('RED: a codex wrapper that keeps every line names it as the reason', xsR.line === 'a line of the program there', JSON.stringify(xsR));
check('RED: a codex wrapper that does not keep it has the exit code alone', /exited with code 255/.test(xlR.line || '') && !/timed out/.test(xlR.line || ''), JSON.stringify(xlR));

// ── THE LINK'S WORDS: [«connected@transport», «reconnecting attempts», …] until `end` of them stand, or the word `end` does (or the bound); each transport leaves a line in `runs`, so «connected» says which one stood
const BYTES = JSON.stringify({ type: 'stand-in' });
const linkWords = async (file, tag, transport, end) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-linkword-')), runs = path.join(d, 'runs'), words = [];
  const done = () => (typeof end === 'string' ? words.at(-1) === end : words.length >= end);
  const nth = () => { try { return fs.readFileSync(runs, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
  const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), 'sh', '-c', `echo x >> '${runs}'; ${transport(runs)}`],
    { env: { ...process.env, VIBESPACE_REMOTE_SID: 'sess-link-' + tag }, stdio: ['pipe', 'pipe', 'pipe'] });
  const gone = new Promise((r) => w.on('exit', r)); w.stderr.on('data', () => { });
  await new Promise((r) => {
    let rest = ''; const t = setTimeout(r, 20000);
    w.stdout.on('data', (x) => {
      const lines = (rest + x).split('\n'); rest = lines.pop();
      for (const l of lines) { let j = null; try { j = JSON.parse(l); } catch { } const p = j && j.type === 'event_msg' ? j.payload : j; if (p && p.type === '_remote_state' && !done()) words.push(p.attempts ? `${p.state} ${p.attempts}` : `${p.state}@${nth()}`); }
      if (done()) { clearTimeout(t); r(); }   // no transport runs now: the last word is «reconnecting», or a dead one's
    });
  });
  w.kill('SIGKILL'); await gone; fs.rmSync(d, { recursive: true, force: true });
  return words.join(', ');
};
// what each road's own attach writes on stderr, read from its source
const said = (file, re, head) => { const m = re.exec(fs.readFileSync(path.join(REPO, file), 'utf8')); if (!m) throw new Error(`${file}: its «attached» line is gone`); return `${head} ${m[1].replace(/\$\{[^}]*\}/g, '1')}`; };
const AGENT = said('src/agentd/attach-cli.js', /log\(`(attached sid=[^`]*)`\)/, '[agentd-attach]'), KEEPER = said('data/bin/vibespace-remote-keeper', /log\('(attached offset=)' \+ offset\)/, '[keeper]');
const fails = () => 'exit 255';
// the first transport says a byte and dies, and what it still had in its pipe comes after its end; the next ones attach, say so, and carry no byte
const idle = (line, stands = 3, late = 0.4) => (runs) => `if [ "$(wc -l < '${runs}')" -eq 1 ]; then printf '%s\\n' '${BYTES}'; sleep 1; (sleep ${late}; printf '%s\\n' '${BYTES}') & exit 255; fi; echo '${line}' >&2; sleep ${stands}; exit 255`;
// the first one attaches and says so (or says a byte alone) and dies; the next one hangs for four seconds and dies too
const hangs = (first) => (line) => (runs) => `if [ "$(wc -l < '${runs}')" -eq 1 ]; then ${first(line)}; sleep 1; exit 255; fi; sleep 4; exit 255`;
const saysIt = (line) => `echo '${line}' >&2`, aByte = () => `printf '%s\\n' '${BYTES}'`;
const CW = 'data/bin/chat-wrapper.js', XW = 'data/bin/codex-chat-wrapper.js';
const deafTo = (rel, src, from) => M.write(rel, anchored(src, from, '', `${rel} without the attach's word`), 'no-attach-word');
// a copy that believes a dead transport, its first wait four seconds long, and the late bytes in the middle of it: behind the end that the wrapper heard and before the next transport starts, on a slow machine too
const credulous = (rel, src, guard) => M.write(rel, anchored(anchored(src, guard, '', `${rel} that believes a dead transport`), 'const delay = [1000,', 'const delay = [4000,', `${rel} with a longer wait`), 'late-bytes');
const [cwTries, xwTries, cwIdle, xwIdle, cwDeaf, xwDeaf, cwLate, xwLate] = await Promise.all([linkWords(CW, 'cw-t', fails, 3), linkWords(XW, 'xw-t', fails, 3), linkWords(CW, 'cw-i', idle(AGENT), 4), linkWords(XW, 'xw-i', idle(KEEPER), 4),
  linkWords(deafTo(CW, cwSrc, '    if (OFFSET_MODE && ATTACH_STANDS.test(chunk)) { attachSaid = true; lastChildError = null; linkStands(me); }   // what the last try said is over\n'), 'cw-d', idle(AGENT), 3),
  linkWords(deafTo(XW, xwSrc, '    if (REMOTE_SID && ATTACH_STANDS.test(chunk)) { attachSaid = true; lastChildError = null; linkStands(me); if (!ATTACHED_ENDED.test(chunk)) linkOpens(me); }\n'), 'xw-d', idle(KEEPER), 3),
  linkWords(credulous(CW, cwSrc, '  if (from !== child || childDead) return false;\n'), 'cw-l', idle(AGENT, 3, 2), 3), linkWords(credulous(XW, xwSrc, '  if (from !== child || childExit) return false;\n'), 'xw-l', idle(KEEPER, 3, 2), 3)]);
// …the word said again, at a minute of a second: both wrappers, each over its own road's line. Where the next transport stands before it is due, four
// seconds, and that transport stands for six: three seconds on either side, for a slow machine
const settled = (line) => idle(line, 6);
const pair = (tag, { ms = 1000, max = 15, also = null }, transport, end) => Promise.all([[CW, cwSrc, AGENT], [XW, xwSrc, KEEPER]].map(([w, src, line]) => linkWords(
  M.write(w, anchored(also ? anchored(src, also, '', `${w}: ${tag}`) : src, 'const LINK_AGAIN_MS = 60000, LINK_AGAIN_MAX = 15;', `const LINK_AGAIN_MS = ${ms}, LINK_AGAIN_MAX = ${max};`, `${w} with a short minute`), tag), `${tag}-${w === CW ? 'c' : 'x'}`, transport(line), end)));
const AGAIN = "  if (again > 0) linkAgain = setTimeout(() => { if (attachSaid && meta.remote?.state === 'reconnecting' && !shuttingDown) sayLinkDown(again - 1); }, LINK_AGAIN_MS);\n", GUARD = "meta.remote?.state === 'reconnecting' && ", LAST = 'reconnecting 2';
const [again, bounded, once, silent, stands, unguarded] = await Promise.all([pair('link-again', {}, hangs(saysIt), LAST), pair('link-bounded', { max: 2 }, hangs(saysIt), LAST), pair('link-once', { also: AGAIN }, hangs(saysIt), LAST),
  pair('link-silent', {}, hangs(aByte), LAST), pair('link-stands', { ms: 4000 }, settled, 4), pair('link-unguarded', { ms: 4000, also: GUARD }, settled, 4)]);
const EACH = 'reconnecting 1, reconnecting 2, reconnecting 3', STANDS = 'connected@1, reconnecting 1, connected@2, reconnecting 2', ONCE = 'connected@1, reconnecting 1, reconnecting 2';
check('a transport that fails every time: both wrappers try again and say the word anew at each try', cwTries === EACH && xwTries === EACH, JSON.stringify({ cwTries, xwTries }));
check('attached again with no byte: «connected» at the attach\'s own word (the agent\'s, the keeper\'s), and the count of tries goes on until a byte comes', cwIdle === STANDS && xwIdle === STANDS, JSON.stringify({ cwIdle, xwIdle }));
check('RED: without the attach\'s word an idle program\'s link is never said to stand again', [cwDeaf, xwDeaf].every((x) => x === 'connected@1, reconnecting 1, reconnecting 2'), JSON.stringify({ cwDeaf, xwDeaf }));
const all = (got, want) => got.every((x) => (want instanceof RegExp ? want.test(x) : x === want));
check('a try that hangs: the word is said again and again meanwhile, so that it stays young', all(again, /^connected@1(?:, reconnecting 1){4,}, reconnecting 2$/), JSON.stringify(again));
check('…a bounded number of times in one try: a transport that comes back without its line (an older keeper) leaves the word to its age', all(bounded, 'connected@1, reconnecting 1, reconnecting 1, reconnecting 1, reconnecting 2'), JSON.stringify(bounded));
check('RED: said once at the try alone', all(once, ONCE), JSON.stringify(once));
check('…and a wrapper no transport of which ever said that it attached says it once too: with them «connected» may never come', all(silent, ONCE), JSON.stringify(silent));
check('attached again, nothing is said any more until the link drops', all(stands, STANDS), JSON.stringify(stands));
check('RED: the state not asked before the word is said again: a link that stands is said to be down', all(unguarded, 'connected@1, reconnecting 1, connected@2, reconnecting 1'), JSON.stringify(unguarded));
check('RED: bytes that come after the transport\'s end are taken for a link that stands', [cwLate, xwLate].every((x) => x === 'connected@1, reconnecting 1, connected@1'), JSON.stringify({ cwLate, xwLate }));

// ── A LINE TYPED WHILE THE LINK IS DOWN (row B-a134): the Codex wrapper over a stand-in transport by a plan, one word a start (the last one stays). It
// notes every line it is given with its start and whether it had said by then that it attached; `kill(n)` ends start n as a dropped link does
const TRANSPORT = path.join(dir, 'transport.cjs');
fs.writeFileSync(TRANSPORT, `const fs = require('fs'), [D, PLAN, WORD] = process.argv.slice(2);
let run = 0; try { run = fs.readFileSync(D + '/runs', 'utf8').length; } catch { } fs.appendFileSync(D + '/runs', 'x');
const plan = PLAN.split(','), mode = plan[Math.min(run, plan.length - 1)];
let stood = mode === 'plain', b = '', held = ['stale', 'next', 'still'].includes(mode) ? [] : null; const seen = {};
const has = (f) => fs.existsSync(D + '/' + f), rows = () => { try { return JSON.parse(fs.readFileSync(D + '/rows', 'utf8')); } catch { return []; } };   // keeps: this one keeps a queue
const put = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), say = (o) => { if (held) held.push(o); else put(o); };
const attached = (more) => { process.stderr.write(WORD + (more || '') + '\\n'); stood = true; fs.appendFileSync(D + '/stood', run + ' '); };
const turn = (id, status, method) => say({ method, params: { threadId: 'th-link', turn: { id, status } } });
process.stdin.setEncoding('utf8');
process.stdin.on('end', () => process.exit(0));   // its wrapper is gone
process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); if (!line.trim()) continue;
  let m; try { m = JSON.parse(line); } catch { continue; }
  fs.appendFileSync(D + '/in', JSON.stringify({ run, stood, m }) + '\\n');
  if (has('proves') && m.type === 'user') put({ type: 'system', subtype: 'session_state_changed', state: 'running' });   // Claude: its turn runs, and it may be handed more
  if (has('keeps') && m.method === 'thread/queue/add') fs.writeFileSync(D + '/rows', JSON.stringify([...rows(), { id: 'q-' + m.id, input: m.params.input, clientUserMessageId: m.params.clientUserMessageId }]));
  if (has('keeps') && m.method === 'thread/queue/delete' && !(run === 0 && has('lost'))) { const all = rows(), q = all.find((r) => r.id === m.params.queuedSubmissionId); if (q && !has('gone')) fs.writeFileSync(D + '/gone', q.clientUserMessageId); fs.writeFileSync(D + '/rows', JSON.stringify(all.filter((r) => r !== q))); }
  seen[m.method] = (seen[m.method] || 0) + 1; const at = (how) => { try { const [what, nth, behind] = fs.readFileSync(D + '/' + how + '.' + run, 'utf8').split(' '); return what === m.method && (behind ? seen[behind] === +nth : !nth || +nth === seen[what]); } catch { return false; } };
  if (at('cut')) { fs.writeFileSync(D + '/late', JSON.stringify({ id: m.id, result: { deleted: true } })); process.exit(255); }   // the link drops at that very request, the nth of its kind; or at the first one behind the nth of another kind
  if (at('ends')) { put({ type: '_remote_exit', code: 7 }); process.exit(0); }   // the program ends at it, on a link that stands
  if (at('unanswered')) continue;
  if (m.method === 'thread/queue/delete' && seen[m.method] === 1 && has('drains.' + run)) {   // that row's turn has begun by then: the program says so and names it, or the link goes before it does
    const named = fs.readFileSync(D + '/drains.' + run, 'utf8') === 'named'; if (named) begins();
    put({ id: m.id, result: { deleted: false } }); if (!named) setTimeout(() => process.exit(255), 200); continue; }
  if (mode === 'still' && seen['thread/queue/list'] === 3) flush();   // not a byte until the Stop that is done again asks (the link's own reading is the first, the one behind the Stop whose time is over the second)
  if (has('mute-at.' + run) && fs.readFileSync(D + '/mute-at.' + run, 'utf8') === m.method) fs.writeFileSync(D + '/mute.' + run, '');
  if (has('mute.' + run)) continue;   // the link is dead, and nobody says so yet (mute-at: from that request on)
  if (mode === 'ended' || mode === 'fails' || mode === 'hangs' || mode === 'deaf' || m.id === undefined || !m.method) continue;
  const id = 'turn-' + run + '-' + m.id;
  if (m.method === 'turn/interrupt') { const first = fs.existsSync(D + '/first'), end = () => turn(m.params.turnId, 'interrupted', 'turn/completed'); if (first) say({ id: m.id, result: {} }); setTimeout(() => { end(); if (!first) say({ id: m.id, result: {} }); }, first ? 900 : 300); continue; }   // answered once the turn has ended, or first
  const slow = mode === 'stale' && !held && m.method === 'thread/queue/list' ? 300 : 0;   // a list the wrapper reads behind the first one: what is asked beside it is answered before
  const answer = () => say({ id: m.id, result: m.method === 'thread/start' ? { thread: { id: 'th-link' } } : m.method === 'turn/start' ? { turn: { id, status: 'inProgress' } } : m.method === 'thread/queue/list' ? { data: rows() } : {} });
  if (slow) setTimeout(answer, slow); else answer();
  if (m.method === 'turn/start') { turn(id, 'inProgress', 'turn/started'); fs.writeFileSync(D + '/turn', id); }
  if (m.method === 'thread/compact/start' || (m.method === 'thread/goal/set' && /runs/.test(m.params.objective))) setTimeout(() => turn(id, 'inProgress', 'turn/started'), 700);   // answered first, begun a moment later
} });
if (['up', 'stale', 'next', 'still', 'deaf'].includes(mode)) attached();   // deaf: it attached, and the program over there answers nobody
if (mode === 'up' && run && has('late-answer')) put(JSON.parse(fs.readFileSync(D + '/late', 'utf8')));   // …and the answer of the request it dropped at comes after all
if (mode === 'up' && run && has('says')) put({ method: 'thread/queue/changed', params: { threadId: 'th-link' } });   // …and that the queue changed meanwhile is read at once
if (mode === 'late') setTimeout(attached, 1500);
if (mode === 'byte') setTimeout(() => { stood = true; put({ type: 'stand-in' }); }, 1500);
if (mode === 'fails') setTimeout(() => { process.stderr.write('ssh: connect to host 203.0.113.9 port 22: Connection timed out\\n'); process.exit(255); }, 900);
if (mode === 'hangs') setTimeout(() => process.exit(255), 5000);   // not a word
if (mode === 'ended') { attached(' exited=7'); if (has('names')) begins(); setTimeout(() => { put({ type: '_remote_exit', code: 7 }); process.exit(0); }, 900); }
// what was said while the link was down comes behind the word, before any answer: the turn that ran has ended (next: and another one runs)
function its() { put({ method: 'item/started', params: { threadId: 'th-link', turnId: 'turn-next', item: { type: 'userMessage', id: 'i-next', clientId: fs.readFileSync(D + '/gone', 'utf8'), content: [] } } }); }   // that turn is the row's which was taken out first
function begins() { turn(fs.readFileSync(D + '/turn', 'utf8'), 'completed', 'turn/completed'); turn('turn-next', 'inProgress', 'turn/started'); its(); }
function flush() { if (!held) return; const l = held; held = null; put({ method: 'turn/completed', params: { threadId: 'th-link', turn: { id: fs.readFileSync(D + '/turn', 'utf8'), status: 'completed' } } }); if (mode !== 'stale') turn('turn-next', 'inProgress', 'turn/started');
  if (has('ran')) { its(); turn('turn-next', 'completed', 'turn/completed'); } if (has('names')) setTimeout(its, 300); l.forEach(put); }
if (held && mode !== 'still') setTimeout(flush, 2000);   // ran: it was that row's, and it is over too; names: it was that row's, says so a moment later, and runs on
setInterval(() => { if (has('kill.' + run)) process.exit(255); }, 40);
`);
/** a line a transport was given, in one word: a message's text (Codex: what it asks for before it), a request's name; none of ours: null */
const wordOf = (m) => (m.type === 'user' ? m.message.content[0].text : m.type === 'control_request' && /^link-/.test(m.request_id) ? m.request_id
  : m.method === 'turn/start' ? 'start ' + m.params.input[0].text + (m.params.model === 'm-other' ? ' by m-other' : '') + (m.params.sandboxPolicy.type === 'readOnly' ? ' read-only' : '') : m.method === 'thread/goal/set' ? 'goal ' + m.params.objective : m.method === 'thread/compact/start' ? 'compact' : m.method === 'thread/queue/add' ? 'add ' + m.params.input[0].text : m.method === 'thread/name/set' ? 'name ' + m.params.name : m.method === 'turn/interrupt' ? 'stop ' + (/^turn-0-/.test(m.params.turnId) ? 'the turn' : m.params.turnId) : null);
/** …ten of these scenes run at a time: sixty and more at once, each with two processes, are their own load */
let room = 10; const inLine = [];
const hold = async (...a) => { if (room > 0) room--; else await new Promise((r) => inLine.push(r)); try { return await sceneOf(...a); } finally { const next = inLine.shift(); if (next) next(); else room++; } };
const sceneOf = async (codex, file, plan, play, { speaks = false } = {}) => {
  const d = fs.mkdtempSync(path.join(dir, 'hold-')), read = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } };
  const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), process.execPath, TRANSPORT, d, plan, speaks || !codex ? AGENT : KEEPER, ...(speaks ? ['/a/b/vibespace-agentd-attach.js'] : [])],
    { env: { ...process.env, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_REMOTE_SID: 'sess-hold' }, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = ''; w.stdout.on('data', (x) => { out += x; }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
  const gone = new Promise((r) => w.on('exit', r));
  const s = { out: () => out.split('\n').map((l) => { try { const j = JSON.parse(l); return j.type === 'event_msg' ? j.payload : j; } catch { return null; } }).filter(Boolean),
    until: async (is, ms = 15000) => { const t0 = Date.now(); while (!is()) { if (Date.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 40)); } return true; },
    lines: () => read('in').split('\n').filter(Boolean).map((l) => JSON.parse(l)), runs: () => read('runs').length, stood: (n) => read('stood').split(' ').includes(String(n)), wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    /** each of our lines: the start that took it, «early» where that one had not attached */
    got: () => s.lines().map((e) => [e, wordOf(e.m)]).filter(([, x]) => x).map(([e, x]) => `${e.run}${e.stood ? '' : ' early'} ${x}`),
    type: (id, text) => w.stdin.write(JSON.stringify(codex ? { type: 'chat-input', msgId: id, text } : { type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: id }) + '\n'),
    frame: (o) => w.stdin.write(JSON.stringify(o) + '\n'), kill: (n) => fs.writeFileSync(path.join(d, 'kill.' + n), ''), cut: (n, method, how = 'cut') => fs.writeFileSync(path.join(d, `${how}.${n}`), method), mark: (name) => fs.writeFileSync(path.join(d, name), ''),
    begun: async () => { s.type('m0', 'before'); return s.until(() => ['task_started', 'queue_changed'].every((t) => s.out().some((o) => o.type === t))); }, gone: (ms) => Promise.race([gone, new Promise((r) => setTimeout(() => r('runs'), ms))]),
    /** the link stood, and dropped; what is typed from now on meets no transport */
    drop: async () => { await s.until(() => (codex ? s.out().some((o) => o.type === 'queue_changed') : s.runs() === 1 && (s.stood(0) || plan.startsWith('plain')))); s.kill(0); return s.until(() => s.out().some((o) => o.type === '_remote_state' && o.state === 'reconnecting')); },
    /** …the sentences for the person, by their codes */
    told: () => s.out().filter((o) => o.type === 'wrapper_says').map((o) => `${o.code}${o.what ? ' ' + o.what : ''}${o.why ? ': ' + o.why : ''}`),
    /** Claude's records of what it was handed while its turn ran: each message and what became of it */
    handed: () => { try { return JSON.parse(read('handed/hub-w.json')).frames.map((f) => `${f.msgId} ${f.state}`); } catch { return []; } },
    given: () => s.out().filter((o) => o.type === 'queue_dropped').map((o) => `${o.by || 'stop'}: ${(o.items || []).map((i) => i.text + (i.started ? ' (begun)' : '')).join(' + ')}`) };
  try { return await play(s); } catch (e) { return 'threw: ' + e.message; }
  finally { w.kill('SIGKILL'); await gone; }
};
const KEEPS = ' for (const f of stopsOut) if (!f.linkTurn) lineUp(f);', SHUTS = `function linkShuts() { clearTimeout(linkSilent); if (linkTakes) { linkCuts++; if (deleting) cutRow = deleting; } linkTakes = false; if (!linkRead) linkRead = gate();${KEEPS} }`;
const SPEAKS = 'const LINK_SPEAKS = args.some((a) => /vibespace-agentd-attach/.test(String(a)));', SILENCE = ["const SILENT_MS = sshNumber('ServerAliveInterval', 15) * (sshNumber('ServerAliveCountMax', 4) + 2) * 1000;", 'const SILENT_MS = 1000;'], AT_END = 'if (!ATTACHED_ENDED.test(chunk)) linkOpens(me);';
const BARRIER = '  listQueueAll({ timeoutMs: LINK_READ_MS }).catch(', STOP_WAITS = '      if (linkRead || linkLast) await linkOver(msg, FOR_STOP);\n', STOPPING = "request('turn/interrupt', { threadId: meta.threadId, turnId }, 30000)";
const LEFT_OUT = 'if (at >= 0) outQueue.splice(at, 1);', GIVEN_OUT = '        for (const g of unheard) if (g.line === line) g.back = true;\n', ONE_BY_ONE = '  g.before = linkLast;\n', NAMING = "request('thread/name/set', { threadId: meta.threadId, name }, 30000)";
const ASKED_ANEW = ['if (!here() || !owed) return;', 'return;'], ONCE_MORE = ['if (cut && (turnId === null || unheard)) return true;', ''];
const STOP_SOON = [STOPPING, STOPPING.replace('30000', '1200')], STOP_LATER = [STOPPING, STOPPING.replace('30000', '3000')], LIST_SOON = ['const STOP_SWEEP_RPC_MS = 2500;', 'const STOP_SWEEP_RPC_MS = 2300;'];
const GOAL_SOON = ["objective: msg.goal, status: 'active' }, 30000,", "request('thread/goal/clear', { threadId: meta.threadId }, 30000,"].map((x) => [x, x.replace('30000', '1200')]);
const redOf = (codex, tag, ...edits) => { const rel = codex ? XW : CW; return M.write(rel, edits.reduce((src, [from, to]) => anchored(src, from, to, `${rel}: ${tag}`), codex ? xwSrc : cwSrc), tag); };
// two are typed, one between two tries and one while a try that will fail is running; the next one attaches after a while and says so
const twoTyped = (codex) => async (s) => { await s.drop(); s.type('m1', 'the first'); await s.until(() => s.runs() === 2); await s.wait(250); if (codex) s.type('m2', 'the second'); else s.frame({ type: 'control_request', request_id: 'link-2', request: { subtype: 'mcp_status' } });
  await s.until(() => s.stood(2)); await s.until(() => s.got().filter((x) => x.startsWith('2 ')).length >= 2, 4000); await s.wait(400); return s.got(); };
// the first try of all, over a transport of the keeper's road: it is given its lines at once, and fails before it says anything
const firstTry = async (s) => { s.type('m1', 'the first'); await s.until(() => s.stood(1)); await s.until(() => s.got().some((x) => x.startsWith('1 ')), 6000); await s.wait(400); return s.got(); };
// a first start whose program says when it attached: what is written before is dropped on its road
const atOnce = (codex) => async (s) => { s.type('m1', 'the first'); await s.until(() => s.stood(0)); await s.until(() => s.got().length >= 1, 8000); return s.lines().filter((e) => !e.stood).length ? 'early' : s.got(); };
// the session ended while the link was down: its transport attaches and says so
const itEnded = async (s) => { await s.drop(); s.type('m1', 'the first'); const code = await s.gone(15000); return { code, took: s.lines().filter((e) => e.run === 1).length, given: s.given() }; };
// no transport of this wrapper ever said that it attached (an older keeper): a later one gets the line at its first byte, or after a while
const unsaid = async (s) => { await s.drop(); s.type('m1', 'the first'); await s.until(() => s.got().length >= 1, 9000); return s.got(); };
const GOES_BACK = 'outQueue.unshift(...back.map((g) => g.line));';
// a turn runs, and the link drops: it ends meanwhile, and that is read two seconds behind the next transport's word
const overMeanwhile = (then) => async (s) => { s.type('m0', 'before'); await s.until(() => s.out().some((o) => o.type === 'task_started')); await s.drop(); await then(s); await s.until(() => s.got().length >= 2); await s.wait(2000); return s.got(); };
const AT_THE_WORD = ['if ((linkRead || linkLast) && !(await heldByTakeBack(row, msg))) return;', 'if (!linkTakes && !(await heldByTakeBack(row, msg))) return;'], READ_AT_IT = ['async function readIn(read) { while (linkRead) ', 'async function readIn(read) { while (!linkTakes) '], TOGETHER = redOf(true, 'hold-together', [ONE_BY_ONE, '  g.before = null;\n']);
/** what waits with the wrapper for a start of its own, as the page is told last */
const waitsHere = (s) => (s.out().filter((o) => o.type === 'queue_changed').at(-1)?.items || []).filter((r) => r.held).map((r) => 'waits ' + r.preview);
// a message waits for a rewind nobody answers, and the link goes: one typed then stands behind it
const REWIND_SOON = ['const REVERT_ANSWER_MS = 45000,', 'const REVERT_ANSWER_MS = 1500,'];
const behindRewind = async (s) => { await s.begun(); s.frame({ type: 'interrupt' }); await s.until(() => s.out().some((o) => o.type === 'turn_aborted')); s.cut(0, 'thread/revert', 'unanswered'); s.frame({ type: 'rewind-thread', requestId: 'r1', beforeTurnId: 'turn-0' });
  await s.until(() => s.out().some((o) => o.type === 'rewind_out')); s.type('m1', 'the first'); await s.until(() => s.out().some((o) => o.type === 'queued_input' && o.msg_id === 'm1')); s.kill(0); await s.until(() => s.out().some((o) => o.type === '_remote_state' && o.state === 'reconnecting')); s.type('m2', 'the second'); await s.until(() => s.got().length >= 4); await s.wait(400); return s.got().map((x) => x.replace(/^\d+ /, '')); };
const [xRewind, xRewindRed, xTwo, xTwoRed, xOnce, xOnceRed, xEnd, xEndRed, xByte, xMute, xFirst, xFirstRed, xStop, xStale, xStaleRed, xJust, xJustRed, xAfter, xAfterRed, xBoth, xName, xNameRed, xGiven, xGivenRed, xLate, xNext, xNextRed, xCut, xCutRed, xBack, xBackRed, xFirst2, xFirst2Red, xDied, xDiedRed, xDiedLong, xDiedLongRed, xTwice, xTwiceRed, xDeaf2, xDeaf2Red, xBehind, xBehindRed, xRow, xRowRed, xRan, xRanRed, xDead, xDeadRed, xGoalStop, xGoalStopRed, xDeaf, xDeafRed, xPlace, xPlaceRed, xPlacePick, xPlaceLate, xMode, xModeRed, xSoon, xSoonRed, xGoal, xGoalSetRed, xGoalClearRed] = await Promise.all([hold(true, redOf(true, 'rewind-soon', REWIND_SOON), 'up,fails,late', behindRewind), hold(true, redOf(true, 'rewind-no-place', REWIND_SOON, ['  if (revertOut && !frame.linkTurn) lineUp(frame);   // …it stands in the line from here on, until its turn is asked for\n', '']), 'up,fails,late', behindRewind), hold(true, XW, 'up,fails,late', twoTyped(true)), hold(true, redOf(true, 'hold-none', [SHUTS, 'function linkShuts() { }']), 'up,fails,late', twoTyped(true)),
  hold(true, XW, 'late', atOnce(true), { speaks: true }), hold(true, redOf(true, 'hold-deaf', [SPEAKS, 'const LINK_SPEAKS = false;']), 'late', atOnce(true), { speaks: true }),
  hold(true, XW, 'up,ended', itEnded), hold(true, redOf(true, 'hold-end', [AT_END, 'linkOpens(me);']), 'up,ended', itEnded), hold(true, XW, 'plain,byte', unsaid), hold(true, redOf(true, 'hold-short', SILENCE), 'plain,mute', unsaid),
  hold(true, XW, 'fails,up', firstTry), hold(true, redOf(true, 'hold-lost', [GOES_BACK, '']), 'fails,up', firstTry),
  hold(true, XW, 'up,fails,late', async (s) => { await s.drop(); s.type('m1', 'the first'); await s.until(() => s.runs() === 2); s.frame({ type: 'interrupt' }); const back = await s.until(() => s.given().length > 0, 5000); await s.until(() => s.stood(2)); await s.wait(1500); return { back, given: s.given(), got: s.got() }; }),
  ...[XW, redOf(true, 'hold-stale', [BARRIER, '  Promise.resolve().catch('])].map((file) => hold(true, file, 'up,stale', overMeanwhile(async (s) => s.type('m1', 'the first')))),
  // typed just after the word, with nothing that waited before it
  ...[XW, redOf(true, 'hold-just', AT_THE_WORD, READ_AT_IT, ['const lineBefore = (frame) => linkRead ||', 'const lineBefore = (frame) => !linkTakes ||'])].map((file) => hold(true, file, 'up,stale', overMeanwhile(async (s) => { await s.until(() => s.stood(1)); s.type('m1', 'the first'); }))),
  // Stop, and then a message; and two messages
  ...[XW, TOGETHER].map((file) => hold(true, file, 'up,stale', overMeanwhile(async (s) => { s.frame({ type: 'interrupt' }); await s.wait(200); s.type('m1', 'the first'); }))),
  hold(true, TOGETHER, 'up,fails,late', twoTyped(true)),
  ...[redOf(true, 'hold-name', [NAMING, NAMING.replace('30000', '1200')]), redOf(true, 'hold-name-left', [NAMING, NAMING.replace('30000', '1200')], [LEFT_OUT, ''])].map((file) => hold(true, file, 'up,fails,late', async (s) => { await s.drop(); s.frame({ type: 'set-thread-name', name: 'Shelves' }); await s.until(() => s.stood(2)); await s.wait(1500); return s.got(); })),
  // …nor where it had gone into a try that says nothing, and is taken back from it as that one ends
  ...[redOf(true, 'hold-given', [NAMING, NAMING.replace('30000', '4000')], SILENCE), redOf(true, 'hold-given-left', [NAMING, NAMING.replace('30000', '4000')], SILENCE, [GIVEN_OUT, ''])].map((file) => hold(true, file, 'plain,hangs,up', async (s) => { await s.drop(); s.frame({ type: 'set-thread-name', name: 'Shelves' }); await s.until(() => s.runs() === 3); await s.wait(2500); return s.got(); })),
  // a turn runs, the link drops, the person presses Stop; the program's time to answer it is a second here, and the link is back after five
  hold(true, redOf(true, 'hold-late-stop', STOP_SOON), 'up,fails,late', async (s) => { await s.begun(); await s.drop(); s.frame({ type: 'interrupt' }); await s.until(() => s.stood(2)); await s.wait(1500); return s.got(); }),
  // …its turn ended meanwhile, and another one runs
  ...[redOf(true, 'hold-next', LIST_SOON), redOf(true, 'hold-no-stop', LIST_SOON, [STOP_WAITS, ''])].map((file) => hold(true, file, 'up,next', async (s) => { await s.begun(); await s.drop(); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 2, 9000); await s.wait(500); return s.got(); })),
  // …the link drops in the middle of the Stop, as it asks what waits in the queue, and a message is typed then: the link is back after five seconds; or after one, before that list was given up
  ...[['up,fails,late', XW, 2], ['up,fails,late', redOf(true, 'hold-cut-left', ONCE_MORE), 2], ['up,up', XW, 1], ['up,up', redOf(true, 'hold-cut-behind', [KEEPS, '']), 1]].map(([plan, file, n]) => hold(true, file, plan, async (s) => { await s.begun(); s.cut(0, 'thread/queue/list'); s.frame({ type: 'interrupt' }); await s.until(() => s.runs() === 2); s.type('m1', 'the first'); await s.until(() => s.stood(n)); await s.until(() => s.got().length >= 3, 8000); await s.wait(400); return s.got(); })),
  // …and a program that answers the Stop first, its turn's end a moment later
  ...[XW, redOf(true, 'hold-answer-first', ['if (frame.linkTurn && !unheard) await turnEnds(turnId);', ''])].map((file) => hold(true, file, 'up,up', async (s) => { s.mark('first'); await s.begun(); await s.drop(); s.frame({ type: 'interrupt' }); s.type('m1', 'the first'); await s.until(() => s.stood(1)); await s.until(() => s.got().length >= 3, 6000); await s.wait(400); return s.got(); })),
  // …or at the Stop's own ask, which the program never saw
  ...[XW, redOf(true, 'hold-died', ASKED_ANEW)].map((file) => hold(true, file, 'up,up', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.frame({ type: 'interrupt' }); await s.until(() => s.stood(1)); await s.until(() => s.got().length >= 3, 4000); await s.wait(400); return s.got(); })),
  // …and the time for its answer is over before the link is back, a message typed behind it
  ...[redOf(true, 'hold-died-long', STOP_SOON), redOf(true, 'hold-died-left', STOP_SOON, ['turnId === null || unheard', 'turnId === null'])].map((file) => hold(true, file, 'up,fails,late', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.frame({ type: 'interrupt' }); await s.until(() => s.runs() === 2); s.type('m1', 'the first'); await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 4, 5000); await s.wait(400); return s.got(); })),
  // …the link drops at the ask, and at the same ask on the next one, whose time is over before a third stands (three seconds here), a message typed behind the Stop
  ...[redOf(true, 'hold-twice', STOP_LATER), redOf(true, 'hold-twice-left', STOP_LATER, ["stopOwed = answered || unheardStop !== owed ? '' : owed;", ''])].map((file) => hold(true, file, 'up,up,fails,late', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.cut(1, 'turn/interrupt'); s.frame({ type: 'interrupt' }); await s.until(() => s.runs() === 2); s.type('m1', 'the first'); await s.until(() => s.stood(3)); await s.until(() => s.got().length >= 5, 5000); await s.wait(400); return s.got(); })),
  // …or the next one is dead from that ask on and says so when its time is over
  ...[redOf(true, 'hold-deaf-next', STOP_LATER), redOf(true, 'hold-deaf-left', STOP_LATER, ["answered || unheardStop !== owed ? '' : owed", "''"])].map((file) => hold(true, file, 'up,up,up', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.cut(1, 'turn/interrupt', 'mute-at'); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 3, 9000); await s.wait(4000); s.kill(1); await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 4, 4000); await s.wait(400); return s.got(); })),
  // …or that ask was heard: its turn ended, and the turn of a message typed behind the Stop runs once the link is back
  ...[XW, redOf(true, 'hold-behind', ['owed === meta.activeTurnId ? interruptTurn(owed) : true', 'interruptTurn(meta.activeTurnId)'])].map((file) => hold(true, file, 'up,next', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.frame({ type: 'interrupt' }); await s.until(() => s.out().some((o) => o.type === 'task_started' && o.turn_id === 'turn-next')); await s.until(() => s.got().length >= 3, 3000); await s.wait(400); return s.got(); })),
  // …or the link drops at the delete of a row that waits, and the delete is done; the row had waited, or had begun a turn, which is over
  ...[[XW, 'up,up'], [redOf(true, 'hold-row', ['if (gone) data = [gone, ...data]; else cutRow = null;', 'cutRow = null;']), 'up,up'], [XW, 'up,next'], [redOf(true, 'hold-ran', ['ours = !cidTurns.has(cid);', 'ours = true;']), 'up,next']].map(([file, plan]) => hold(true, file, plan, async (s) => { s.mark('keeps'); if (plan === 'up,next') s.mark('ran'); await s.begun(); s.type('m1', 'the first'); await s.until(() => s.out().some((o) => o.type === 'queue_changed' && (o.items || []).length)); s.cut(0, 'thread/queue/delete'); s.frame({ type: 'interrupt' }); await s.until(() => s.stood(1)); await s.until(() => s.given().length > 0 && s.got().length >= 3, 5000); await s.wait(400); return [...s.got(), ...s.given()]; })),
  // …or a link that was dead already and did not say so: nobody answers, the Stop's time is over, and then it drops
  ...[redOf(true, 'hold-dead', STOP_SOON, LIST_SOON), redOf(true, 'hold-dead-left', STOP_SOON, LIST_SOON, ['if (unheard && !cut && REMOTE_SID) stopOwed = turnId;', ''])].map((file) => hold(true, file, 'up,up', async (s) => { await s.begun(); s.mark('mute.0'); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 2, 9000); await s.wait(2400); s.kill(0); await s.until(() => s.stood(1)); await s.until(() => s.got().length >= 3, 4000); await s.wait(400); return s.got(); })),
  // a message, a goal that begins a turn of its own, and a Stop
  ...[XW, redOf(true, 'hold-goal-stop', ['lineUp(frame).before;', '(lineUp(frame), quietMs ? null : frame.linkTurn.before);'])].map((file) => hold(true, file, 'up,fails,late', async (s) => { await s.drop(); s.type('m1', 'the first'); s.frame({ type: 'set-goal', goal: 'a goal that runs' }); s.frame({ type: 'interrupt' }); await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 2, 4000); await s.wait(400); return s.got(); })),
  // …the link is back long before the Stop, and the program over there answers nobody
  ...[XW, redOf(true, 'hold-dead-button', ['quietMs: STOP_SWEEP_TOTAL_MS }', 'quietMs: 0 }'])].map((file) => hold(true, file, 'up,deaf', async (s) => { await s.begun(); await s.drop(); const lists = () => s.lines().filter((e) => e.run === 1 && e.m.method === 'thread/queue/list').length; await s.until(() => lists() > 0); const asked = lists(); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 2, 16000); return [asked, ...s.got()]; })),
  // a message, another model, another permission mode, a goal and a message, in that order
  ...[XW, redOf(true, 'hold-place', ["new Set(['set-goal', 'review-start'])", 'new Set()']), redOf(true, 'hold-place-pick', ['const linkAlone = own && (PICKS.has(msg.type) || ', 'const linkAlone = own && (']), redOf(true, 'hold-place-late', ['sandboxPolicy: as.permission.sandboxPolicy,', 'sandboxPolicy: currentPermission.sandboxPolicy,'])].map((file) => hold(true, file, 'up,fails,late', async (s) => { await s.drop(); s.type('m1', 'the first'); s.frame({ type: 'set-model', model: 'm-other' }); s.frame({ type: 'set-permission-mode', mode: 'read-only' }); s.frame({ type: 'set-goal', goal: 'a goal' }); s.type('m2', 'the second'); await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 2 && waitsHere(s).length > 0, 12000); await s.wait(400); return [...s.got(), ...waitsHere(s)]; })),
  // a command, another permission mode behind it, and a message: is the mode said while the link is down, and what does the message run under
  ...[XW, redOf(true, 'hold-mode-late', ["{ await setPermissionMode(msg.mode); return; }", "{ if (linkRead || linkLast) await linkOver(msg, { stop: null }); await setPermissionMode(msg.mode); return; }"])].map((file) => hold(true, file, 'up,fails,late', async (s) => {
    await s.drop(); s.type('c1', '/model m-other'); s.frame({ type: 'set-permission-mode', mode: 'read-only' }); s.type('m1', 'the first'); await s.until(() => s.stood(2) || s.out().some((o) => o.type === 'wrapper_meta' && o.payload.permissionMode === 'read-only'));
    const early = !s.stood(2); await s.until(() => s.got().length >= 1, 12000); await s.wait(400); return [early, ...s.got()]; })),
  // a command whose turn begins a moment after its answer, and a message
  ...[XW, redOf(true, 'hold-soon', ['before = null; due = true; }', 'before = null; }'])].map((file) => hold(true, file, 'up,up', async (s) => { await s.drop(); s.type('c1', '/compact'); s.type('m1', 'the first'); await s.until(() => s.got().length >= 2, 8000); await s.wait(500); return s.got(); })),
  // a goal stands; its clearing, and then another goal, meet a link that drops at that very request
  ...[redOf(true, 'goal', ...GOAL_SOON), redOf(true, 'goal-set', ...GOAL_SOON, ["goalStays(e.why || (e.stopped ? 'stop' : e.rpcCode === undefined ? 'unanswered' : 'refused'), e);", 'meta.goal = msg.goal;']), redOf(true, 'goal-clear', ...GOAL_SOON, ["goalStays(e.rpcCode === undefined ? 'unanswered' : 'refused', e); }", 'meta.goal = null; }'])].map((file) => hold(true, file, 'up,up,up', async (s) => {
    const said = () => s.out().map((o) => (!/^goal_/.test(o.type) ? (o.type === 'task_failed' ? 'a failure' : null) : (o.goal ? 'stands: ' + o.goal.objective : 'none stands') + (o.unchanged === true ? ', not changed' : ''))).filter(Boolean);
    await s.until(() => s.out().some((o) => o.type === 'queue_changed')); s.frame({ type: 'set-goal', goal: 'the old' }); await s.until(() => s.got().length === 1); await s.wait(300);
    s.cut(0, 'thread/goal/clear'); s.frame({ type: 'set-goal', goal: null }); await s.until(() => s.stood(1)); s.cut(1, 'thread/goal/set'); s.frame({ type: 'set-goal', goal: 'a new one' });
    await s.until(() => s.stood(2)); await s.until(() => said().length >= 2, 3000); await s.wait(200); return [...said(), ...s.told()]; }))]);
// a row waits (or two), a Stop is pressed, and the link drops at its delete (the second one's), which is done
const waits = (s, n) => s.until(() => s.out().some((o) => o.type === 'queue_changed' && (o.items || []).length === n)), items = (o) => (o.items || []).map((i) => i.text).join(' + ');
const atDelete = (then, ...marks) => async (s) => { for (const m of ['keeps', ...marks]) s.mark(m); await s.begun(); s.type('m1', 'the first'); await waits(s, 1); s.cut(0, 'thread/queue/delete'); s.frame({ type: 'interrupt' }); return then(s); };
const atSecond = (nth, then, ...marks) => async (s) => { for (const m of ['keeps', ...marks]) s.mark(m); await s.begun(); s.type('m1', 'the first'); await waits(s, 1); s.type('m2', 'the second'); await waits(s, 2); s.cut(0, nth ? 'thread/queue/delete ' + nth : 'thread/queue/list 2 thread/queue/delete'); s.frame({ type: 'interrupt' }); return then(s); };
const UNSHOWN = redOf(true, 'hold-shown', ['  programRows = programRows.filter((r) => !out.has(r.id));\n', '']);
const ANOTHERS = ["runs && msg.meant && runs !== msg.meant ? '' : runs", 'runs'], LIST_LATER = ['const STOP_SWEEP_RPC_MS = 2500;', 'const STOP_SWEEP_RPC_MS = 4000;'];
const [xLong, xLongRed, xStill, xStillRed, xPair, xPairRed, xTaken, xTakenRed, xReads, xReadsRed, xShown, xShownRed, xAll, xAllRed, xEnds, xEndsRed, xSaid, xSaidRed, xUntold, xUntoldRed, xGone, xGoneRed, xNames, xNamesRed] = await Promise.all([
  // a Stop that was heard as the link dropped, its answer lost and its time over: another turn runs once the link is back
  ...[redOf(true, 'hold-long', STOP_SOON), redOf(true, 'hold-long-left', STOP_SOON, ANOTHERS)].map((file) => hold(true, file, 'up,fails,next', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.frame({ type: 'interrupt' }); await s.until(() => s.out().some((o) => o.type === 'task_started' && o.turn_id === 'turn-next')); await s.until(() => s.got().length >= 3, 3000); await s.wait(400); return s.got(); })),
  // …that is read only as the Stop goes out: the link stands and says nothing for so long that the Stop does not wait for it
  ...[redOf(true, 'hold-still', STOP_SOON), redOf(true, 'hold-still-left', STOP_SOON, ANOTHERS)].map((file) => hold(true, file, 'up,still', async (s) => { await s.begun(); s.cut(0, 'turn/interrupt'); s.frame({ type: 'interrupt' }); await s.until(() => s.out().some((o) => o.type === 'task_started' && o.turn_id === 'turn-next')); await s.until(() => s.got().length >= 3, 3000); await s.wait(400); return s.got(); })),
  // two rows: the first one's delete is answered on the next link, the second one's was heard there and is never answered
  ...[redOf(true, 'hold-pair', LIST_LATER), redOf(true, 'hold-pair-left', LIST_LATER, ['if (cuts !== linkCuts) { cutRow = deleting; log(', 'if (cuts !== linkCuts) { log('])].map((file) => hold(true, file, 'up,up', atSecond(1, async (s) => { s.cut(1, 'thread/queue/delete', 'unanswered'); await s.until(() => s.given().length >= 2, 9000); await s.wait(400); return s.given(); }, 'late-answer'))),
  // …the first one is taken out, the link drops at the second one's, and the program has ended
  ...[redOf(true, 'hold-taken', LIST_LATER), redOf(true, 'hold-taken-left', LIST_LATER, ['const out = exit ? takenOut.splice(0) : [];', 'const out = [];'])].map((file) => hold(true, file, 'up,ended', atSecond(2, async (s) => { await s.gone(15000); return s.given(); }))),
  // …the link drops at a row's delete, drops again as the Stop that is done again asks what waits, and the program has ended
  ...[redOf(true, 'hold-reads', LIST_LATER), redOf(true, 'hold-reads-left', LIST_LATER, ['  for (const d of drained) d.at = 0;\n', '  cutRow = null;\n'])].map((file) => hold(true, file, 'up,up,ended', atDelete(async (s) => { s.cut(1, 'thread/queue/list 2'); await s.gone(20000); return s.given(); }))),
  // …the first one is taken out, the link drops at the second one's, and a message is typed while it is down: what does the page show as waiting
  // (or both are taken out, and it drops as the list is read behind them)
  ...[[XW, 2], [UNSHOWN, 2], [XW, 0], [UNSHOWN, 0]].map(([file, nth]) => hold(true, file, 'up,fails,up', atSecond(nth, async (s) => { await s.until(() => s.given().length > 0 && s.out().some((o) => o.type === '_remote_state' && o.state === 'reconnecting'), 6000); const before = s.out().length; s.type('m3', 'the third'); await s.until(() => s.out().slice(before).some((o) => o.type === 'queue_changed'), 3000); return s.out().slice(before).filter((o) => o.type === 'queue_changed').map(items)[0]; }))),
  // one that is owed, and a program that answers it before its turn has ended, a message typed behind it
  ...[redOf(true, 'hold-ends', STOP_SOON, LIST_SOON), redOf(true, 'hold-ends-left', STOP_SOON, LIST_SOON, ['if (answered) return turnEnds(owed);', ''])].map((file) => hold(true, file, 'up,up', async (s) => { s.mark('first'); await s.begun(); s.mark('mute.0'); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 2, 9000); await s.wait(2400); await s.drop(); s.type('m1', 'the first'); await s.until(() => s.stood(1)); await s.until(() => s.got().length >= 4, 5000); await s.wait(400); return s.got(); })),
  // the delete's time is over, and the next link says first of all that the queue changed: what does the page hear first
  ...[XW, redOf(true, 'hold-said', ['(!!cutRow || drainedRows.length > 0)', 'drainedRows.length > 0'])].map((file) => hold(true, file, 'up,fails,up', atDelete(async (s) => { await s.until(() => s.stood(2)); await s.until(() => { const o = s.out(), g = o.findIndex((x) => x.type === 'queue_dropped'); return g >= 0 && o.slice(g).some((x) => x.type === 'queue_changed'); }, 6000); const o = s.out();
    return o.slice(o.findIndex((x) => x.type === 'queue_changed' && (x.items || []).length)).map((x) => (x.type === 'queue_dropped' ? 'the words' : x.type === 'queue_changed' && !(x.items || []).length ? 'an empty queue' : null)).filter(Boolean).slice(0, 2); }, 'says'))),
  // …the next link stands, and nobody answers there
  ...[XW, redOf(true, 'hold-untold', ['cutRow = null; if (untold)', 'cutRow = null; if (false)'])].map((file) => hold(true, file, 'up,deaf', atDelete(async (s) => { await s.until(() => s.got().length >= 3, 20000); await s.wait(400); return s.out().filter((o) => o.type === 'queue_op_result' && o.msg_id === 'm1').map((o) => `${o.ok ? 'removed' : 'not known to be removed'}: ${o.reason}`); }))),
  // …the program has ended meanwhile
  ...[XW, redOf(true, 'hold-gone', ['if (exit && asked &&', 'if (false && asked &&'])].map((file) => hold(true, file, 'up,ended', atDelete(async (s) => [await s.gone(15000), ...s.given()]))),
  // …the row's turn had begun, and says whose it is a moment after the link is read
  ...[XW, redOf(true, 'hold-names', ['if (meta.activeTurnId && ![...cidTurns.values()].includes(meta.activeTurnId)) await', 'if (false) await'])].map((file) => hold(true, file, 'up,next', atDelete(async (s) => { await s.until(() => s.stood(1)); await s.until(() => s.given().length > 0 && s.got().length >= 3, 8000); await s.wait(400); return [...s.got(), ...s.given()]; }, 'names')))]);
// …the rest of a row's fates. `NOW` judges a row whose turn had begun at once, also where the link went meanwhile
const NOW = redOf(true, 'hold-judged', ['if (drained.length && cuts === linkCuts) {', 'if (drained.length) {']), all2 = (s) => [...s.got(), ...s.given()];
const back = (s) => s.out().filter((o) => o.type === 'peer_message_result' && o.ok === false).map((o) => o.reason), byAnother = async (s) => { s.mark('keeps'); await s.begun(); s.frame({ type: 'peer-message', text: 'from another', fromName: 'other', kind: 'peer' }); await s.until(() => s.out().some((o) => o.type === 'peer_message_result' && o.mode === 'queued')); s.cut(0, 'thread/queue/delete'); };
const [xOnceBack, xOnceBackRed, xOnceLate, xOnceLateRed, xPeerEnd, xPeerEndRed, xBegan, xBeganRed, xRanOn, xRanOnRed, xBeganEnd, xBeganEndRed, xLostEnd, xLostEndRed, xSpared, xSparedRed, xUnread, xUnreadRed, xWent, xWentRed, xAtOnce, xAtOnceRed] = await Promise.all([
  // another conversation's row: its delete is lost with the link, and it is removed while that is down (its sender takes it back); the link is back before that delete's time is over, or behind it
  ...[[redOf(true, 'hold-removed-now', LIST_LATER), 'up,up'], [redOf(true, 'hold-removed-out', LIST_LATER, ["  if (deleting && asString(deleting.q?.id) === id) deleting = null;", '']), 'up,up'], [XW, 'up,fails,up'], [redOf(true, 'hold-removed', ["  if (cutRow && asString(cutRow.q?.id) === id) cutRow = null;", '']), 'up,fails,up']].map(([file, plan]) => hold(true, file, plan, async (s) => { s.mark('lost'); await byAnother(s); const id = 'q-' + s.lines().find((e) => e.m.method === 'thread/queue/add').m.id; s.frame({ type: 'interrupt' }); await s.until(() => s.out().some((o) => o.type === '_remote_state' && o.state === 'reconnecting'));
    s.frame({ type: 'queue-op', op: 'remove', id }); await s.until(() => s.got().some((x) => /^[12] stop the turn$/.test(x)), 12000); await s.wait(400); return back(s); })),
  // …its delete is done, and the program has ended
  ...[XW, redOf(true, 'hold-peer-end', ['if (exit && asked &&', 'if (false && asked &&'])].map((file) => hold(true, file, 'up,ended', async (s) => { await byAnother(s); s.frame({ type: 'interrupt' }); await s.gone(15000); return back(s); })),
  // a row's turn had begun as it was to be taken out, and the link goes before that turn names it: it runs on, and is stopped on the next link
  ...[XW, NOW].map((file) => hold(true, file, 'up,next', async (s) => { s.cut(0, 'goes', 'drains'); s.mark('keeps'); s.mark('names'); await s.begun(); s.type('m1', 'the first'); await waits(s, 1); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 3, 12000); await s.until(() => s.given().length > 0, 1000); await s.wait(400); return all2(s); })),
  // …it named it, the link goes at the next row's delete, and the turn has ended by itself once it is back
  ...[XW, NOW].map((file) => hold(true, file, 'up,next', (s) => { s.cut(0, 'named', 'drains'); return atSecond(2, async () => { await s.until(() => s.given().some((x) => /the second/.test(x)), 12000); await s.wait(400); return s.given(); }, 'ran')(s); })),
  // …and the program has ended with it
  ...[XW, redOf(true, 'hold-begun-end', ['  if (exit) for (const d of drainedRows', '  if (false) for (const d of drainedRows'])].map((file) => hold(true, file, 'up,ended', async (s) => { s.cut(0, 'goes', 'drains'); s.mark('keeps'); await s.begun(); s.type('m1', 'the first'); await waits(s, 1); s.frame({ type: 'interrupt' }); return [await s.gone(15000), ...s.given()]; })),
  // …its delete was lost with the link, and the next one says that its turn had begun, and that the program has ended
  ...[XW, redOf(true, 'hold-lost-end', ['!(begun && completedTurns.has(begun))', '!begun'])].map((file) => hold(true, file, 'up,ended', atDelete(async (s) => [await s.gone(15000), ...s.given()], 'names'))),
  // a message typed behind a Stop that nobody answers, whose turn begins as the Stop done again takes it out: that Stop leaves this turn alone
  ...[redOf(true, 'hold-spared', STOP_LATER), redOf(true, 'hold-spared-left', STOP_LATER, ['stopTurn = meant && meta.activeTurnId !== meant ? null : ', 'stopTurn = '])].map((file) => hold(true, file, 'up,fails,up', async (s) => { s.mark('keeps'); s.cut(0, 'turn/interrupt', 'unanswered'); s.cut(2, 'named', 'drains'); await s.begun(); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 2); s.type('m2', 'the second'); await waits(s, 1); s.kill(0);
    await s.until(() => s.out().some((o) => o.type === 'queue_op_result' && o.reason === 'gone'), 12000); await s.wait(400); return all2(s); })),
  // a Stop that could not read what waits, and nobody answered it either: the turn that runs once the link is back may be a row's that waited
  ...[redOf(true, 'hold-unread', STOP_SOON, LIST_SOON), redOf(true, 'hold-unread-left', STOP_SOON, LIST_SOON, ['if (sweepSaw && !msg.meant)', 'if (!msg.meant)'])].map((file) => hold(true, file, 'up,fails,next', async (s) => { await s.begun(); s.mark('mute.0'); s.frame({ type: 'interrupt' }); await s.until(() => s.got().length >= 2, 9000); s.kill(0); await s.until(() => s.out().some((o) => o.type === 'task_started' && o.turn_id === 'turn-next')); await s.until(() => s.got().length >= 3, 3000); await s.wait(400); return s.got(); })),
  // the link goes at a row's delete, and again while the turn that runs on the next one has named no message yet
  ...[XW, redOf(true, 'hold-went', ['          if (cuts !== linkCuts && !cidTurns.has(cid)) break;', ''])].map((file) => hold(true, file, 'up,next,next', atDelete(async (s) => { await s.until(() => s.lines().filter((e) => e.run === 1 && e.m.method === 'thread/queue/list').length >= 2); s.mark('names'); s.kill(1); await s.until(() => s.given().length > 0 && s.got().length >= 3, 12000); await s.wait(400); return all2(s); }))),
  // the program ends at a row's delete, on a link that stands
  ...[XW, redOf(true, 'hold-at-once', ['const asked = cutRow || deleting, ', 'const asked = cutRow, '])].map((file) => hold(true, file, 'up', async (s) => { s.mark('keeps'); await s.begun(); s.type('m1', 'the first'); await waits(s, 1); s.cut(0, 'thread/queue/delete', 'ends'); s.frame({ type: 'interrupt' }); return [await s.gone(9000), ...s.given()]; }))]);
// …A MESSAGE AND THEN A STOP to Claude, both while the link is down, and a message behind them
const stopBehind = async (s) => { await s.drop(); s.type('m1', 'the first'); s.frame({ type: 'control_request', request_id: 'link-stop', request: { subtype: 'interrupt' } }); s.type('m2', 'the second'); await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 2, 4000); await s.wait(400);
  return [...s.got(), ...s.given(), ...s.out().filter((o) => o.type === 'result').map((o) => 'a turn that is over: ' + o.subtype)]; };
// …and to a Claude whose turn runs: one that is held, and then, the link down, one that is handed to that turn; what the wrapper goes on saying of that one
const handing = async (s, id, text) => { s.frame({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: id, webui_steer: true }); await s.until(() => s.handed().length > 0); return s.handed(); };
const stoppedThen = async (s, had) => { s.frame({ type: 'control_request', request_id: 'link-stop', request: { subtype: 'interrupt' } }); await s.until(() => s.given().length > 0); await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 2, 4000); await s.wait(400); return [...s.got(), ...had, ...s.given(), ...s.handed()]; };
const heldAndHanded = async (s) => { s.mark('proves'); await s.until(() => s.stood(0)); s.type('m0', 'before'); await s.until(() => s.out().some((o) => o.subtype === 'session_state_changed')); s.type('m1', 'the first'); await s.until(() => s.out().some((o) => o.type === 'queue_changed' && o.items.length === 1)); await s.drop();
  return stoppedThen(s, await handing(s, 'm2', 'the second')); };
// …one that is handed to it, a command and one more behind it, all of them typed while the link is down
const handedAndHeld = async (s) => { s.mark('proves'); await s.until(() => s.stood(0)); s.type('m0', 'before'); await s.until(() => s.out().some((o) => o.subtype === 'session_state_changed')); await s.drop(); const had = await handing(s, 'm1', 'the first');
  s.type('m2', '/compact'); s.type('m3', 'the second'); await s.until(() => s.out().some((o) => o.type === 'queue_changed' && o.items.length === 2)); return stoppedThen(s, had); };
// more than may wait: three here, and then one of each kind
const THREE = ['const HELD_MAX = 200, inPlace', 'const HELD_MAX = 3, inPlace'], back2 = (s) => [...s.given(), ...back(s), ...s.told()];
const oneTooMany = async (s) => { await s.drop(); for (const [id, text] of [['m1', 'the first'], ['m2', 'the second'], ['m3', 'the third']]) s.type(id, text); await s.until(() => s.out().some((o) => o.type === 'queued_input' && o.msg_id === 'm3')); s.type('m4', 'the fourth');
  s.frame({ type: 'peer-message', text: 'from another', fromName: 'other', kind: 'peer' }); s.frame({ type: 'set-goal', goal: 'a goal' }); s.frame({ type: 'review-start', target: { type: 'uncommittedChanges' } }); s.frame({ type: 'set-model', model: 'm-other' }); s.frame({ type: 'chat-input', text: '/compact', msgId: 'm5', origin: 'dispatch' }); s.frame({ type: 'chat-input', text: 'by itself', msgId: 'm6', origin: 'job' }); await s.until(() => back2(s).length >= 7, 3000); const said = [...back2(s), ...s.out().filter((o) => o.type === 'task_failed').map(() => 'a failure')]; await s.until(() => s.stood(2)); await s.until(() => s.got().length >= 3 || waitsHere(s).length >= 3); await s.wait(400); return [...said, ...s.got(), ...waitsHere(s)]; };
// what no message is waits, and the program has ended
const endsOver = async (s) => { await s.drop(); s.frame({ type: 'set-goal', goal: 'a goal' }); s.frame({ type: 'review-start', target: { type: 'uncommittedChanges' } }); s.frame({ type: 'set-model', model: 'm-other' }); return [await s.gone(15000), ...s.told()]; };
const fromAnother = async (s) => s.frame({ type: 'peer-message', text: 'from another', fromName: 'other', kind: 'peer' });
const PEER_WAITS = [['      if ((linkRead || linkLast) && !(msg.steers && msg.steers()) && !(await heldByTakeBack(row, msg))) return;   // B-a134\n', ''], ['        if (!mayAct(msg, as)) { if (!room) { asksRoom(); room = true; } if (!(await itsTurn(msg, row, as))) return; continue; }\n', ''], ['const came = readIn(() => { as = row.as = cameUnder || standing(under); });', 'const came = null; as = cameUnder || standing(under);']];
// …A MESSAGE AND THEN A STOP to Claude where no attach of this conversation has stood: the first one took the message along, and failed without a word. An ask typed behind that Stop says by its receipt when the message came back:
// two places give it back, the Stop's own (neverStood) and, B-4816, the one that gives a dead attach's lines to the next (goAgain), which runs as that one starts
const LONG_WAIT = ['const delay = [1000,', 'const delay = [4000,'];   // …that Stop comes before the next try, on a slow machine too
const NOT_AT_STOP = ['  if (feed.heard && remoteExited === null) neverStood(feed);', ''];
const stopNeverStood = async (s) => { s.type('m1', 'the first'); await s.until(() => s.out().some((o) => o.type === '_remote_state' && o.state === 'reconnecting')); s.frame({ type: 'control_request', request_id: 'link-stop', request: { subtype: 'interrupt' } });
  s.frame({ type: 'control_request', request_id: 'behind-it', request: { subtype: 'set_model', model: 'm-other' } }); const when = () => { const o = s.out(), back = o.findIndex((x) => x.type === 'queue_dropped'), next = o.findIndex((x) => x.type === '_stdin_ack' && x.msg_id === 'behind-it'); return next < 0 ? ['no receipt'] : back < 0 ? [] : [back < next ? 'at the Stop' : 'as the next try starts']; };
  await s.until(() => s.stood(1)); await s.until(() => s.got().includes('1 link-stop'), 4000); await s.wait(400); return [...s.got(), ...s.given(), ...when(), ...s.out().filter((o) => o.type === 'result').map((o) => 'a turn that is over: ' + o.subtype)]; };
// the first try takes its lines and ends, and that they failed is said a while behind its end (the first one alone: once the link stands, the wrapper counts its tries from none again)
const FAILS_LATE = ['child.stdin.write(', "((globalThis.triedAgain ||= reconnectAttempts) ? child.stdin : { write: (_l, cb) => child.once('exit', () => setTimeout(() => cb(Object.assign(new Error('gone'), { code: 'EPIPE' })), 400)) }).write("];
const lateWord = async (s) => { const got = await firstTry(s); return [...s.lines().filter((e) => e.run === 1 && e.m.method === 'initialize').map(() => 'hello'), ...got]; };
// a narrower mode is picked while the link is down, nothing behind it, and the time for its answer is over before the link is back (behind the drop: a new thread is told its mode in the first run)
const MODE_SOON = ['sandboxPolicy: want.sandboxPolicy }, LINK_READ_MS, (e) => {', 'sandboxPolicy: want.sandboxPolicy }, 1200, (e) => {'];
const narrowed = async (s) => { await s.drop(); s.frame({ type: 'set-permission-mode', mode: 'read-only' }); await s.until(() => s.stood(2)); const modes = () => s.lines().filter((e) => e.run > 0 && e.m.method === 'thread/settings/update').map((e) => `${e.run} ${e.m.params.sandboxPolicy.type}`); await s.until(() => modes().length > 0, 3000); await s.wait(400); return [...modes(), ...s.told()]; };
// a message, and another mode picked behind it while the link is down: what its turn says it runs under, and what a tool of VibeSpace may do in it, by the hub's own reading of these records (src/mode-reach.js: the narrower of that turn and the pick)
const pickedBehind = (to) => async (s) => { await s.drop(); s.type('m1', 'the first'); s.frame({ type: 'set-permission-mode', mode: to }); await s.until(() => s.stood(2)); await s.until(() => s.out().some((o) => o.type === 'turn_context'), 6000); await s.wait(400);
  const at = { backend: 'codex', mode: 'chat', _permissionMode: 'default', _modeSaid: null }; let told = 'nothing';
  for (const { type, payload: p } of s.out()) { at._modeSaid = modeReach.codexHears(at._modeSaid, type, p) || at._modeSaid; if (type === 'wrapper_meta' && p.permissionMode) at._permissionMode = p.permissionMode; if (type === 'turn_context') told = p.told ? `${p.told.approvalPolicy} ${p.told.sandbox}` : 'nothing'; }
  const { reach, turn } = modeReach.reachOfSession(at, { command: 'vibespace-job stop' }); return [...s.got(), told, `${at._permissionMode} picked: ${reach}${turn ? ', by the turn' : ''}`]; };
// a model is picked by typing behind a message that waits with the wrapper, the link being down, and both are taken out again; a message typed behind them
const modelOut = async (s) => { const row = (id) => ((s.out().filter((o) => o.type === 'queue_changed').at(-1) || {}).items || []).find((r) => r.msgId === id);
  await s.begun(); s.frame({ type: 'set-permission-mode', mode: 'yolo' }); s.type('m1', 'the first'); await s.until(() => row('m1')); await s.drop(); s.type('m2', '/model m-other'); await s.until(() => row('m2')); s.type('m3', 'the second'); await s.until(() => row('m3'));
  const first = s.out().filter((o) => o.type === 'queue_changed').map((o) => (o.items || []).find((r) => r.msgId === 'm3')).find(Boolean);   // as it was listed, the link still down
  for (const id of [row('m2').id, row('m1').id]) s.frame({ type: 'queue-op', op: 'remove', id }); await s.until(() => s.got().length >= 2); await s.wait(400); return [...s.got(), `it waits: ${first.mode || 'no mode said'}`]; };
const [cStop, cStopRed, cHeld, cHeldLast, cHeldOpen, cBehind, cBehindEnd, cBehindCopy, xFull, xFullRed, xOver, xOverRed, xPeer, xPeerRed, xPeerOver, xPeerOverRed, cNever, cNeverRed, cNeverRed2, xLateWord, xLateWordRed, xNarrow, xNarrowRed, xWiderBehind, xWiderBehindRed, xNarrowerBehind, xNarrowerBehindRed, xNoWord, xNoWordRed, xModel, xModelRed, xRowMode] = await Promise.all([
  ...[CW, redOf(false, 'hold-stop-behind', ['OFFSET_MODE && !keep ? takeWaitingBack()', 'false ? takeWaitingBack()'])].map((file) => hold(false, file, 'up,fails,late', stopBehind)),
  ...[CW, redOf(false, 'hold-held-last', ['const at = putBack.findIndex((q) => q.n > r.n);', 'const at = 0;']), redOf(false, 'hold-held-open', ["  if (via === 'stop' || via === 'held') endTakenBack([mid], via);", ''])].map((file) => hold(false, file, 'up,fails,late', heldAndHanded)),
  ...[CW, redOf(false, 'hold-behind-end', ['putBack.findIndex((q) => q.n > r.n);', '-1;']), redOf(false, 'hold-behind-copy', ['putBack.findIndex((q) => q.n > r.n);', 'putBack.findIndex((q) => copies.has(q.msgId) && q.n > r.n);'])].map((file) => hold(false, file, 'up,fails,late', handedAndHeld)),
  ...[redOf(true, 'hold-three', THREE), redOf(true, 'hold-no-bound', THREE, ['>= HELD_MAX;', '>= Infinity;'])].map((file) => hold(true, file, 'up,fails,late', oneTooMany)),
  ...[XW, redOf(true, 'hold-over', ["  if (exit) for (const m of inPlace) notDone(m, 'end');\n", ''])].map((file) => hold(true, file, 'up,ended', endsOver)),
  ...[XW, redOf(true, 'hold-peer-goes', ...PEER_WAITS)].map((file) => hold(true, file, 'up,stale', overMeanwhile(fromAnother))),
  ...[XW, redOf(true, 'hold-peer-over', ['  for (const r of peers) peerBack(r, ', '  for (const r of exit ? [] : peers) peerBack(r, '])].map((file) => hold(true, file, 'up,ended', async (s) => { await s.drop(); await fromAnother(s); return [await s.gone(15000), ...back(s)]; })),
  ...[redOf(false, 'hold-stop-long', LONG_WAIT), redOf(false, 'hold-stop-late', LONG_WAIT, NOT_AT_STOP), redOf(false, 'hold-stop-first', LONG_WAIT, NOT_AT_STOP, ['if (stopped && isPersons(o)) back.unshift(line); else if', 'if'])].map((file) => hold(false, file, 'fails,up', stopNeverStood)),
  ...[redOf(true, 'hold-late-word', FAILS_LATE), redOf(true, 'hold-late-twice', FAILS_LATE, ['if (!err || given.back) return;', 'if (!err) return;'])].map((file) => hold(true, file, 'fails,up', lateWord)),
  ...[redOf(true, 'hold-narrow', MODE_SOON), redOf(true, 'hold-narrow-left', MODE_SOON, ['linkReadAt = Date.now(); tellMode(); if (g) g.open(); }', 'linkReadAt = Date.now(); if (g) g.open(); }'])].map((file) => hold(true, file, 'up,fails,late', narrowed)),
  ...['yolo', 'read-only'].flatMap((to) => [XW, redOf(true, 'hold-pick-told', ['told: { approvalPolicy: under.permission.approvalPolicy, sandbox: under.permission.sandbox }', 'told: { approvalPolicy: currentPermission.approvalPolicy, sandbox: currentPermission.sandbox }'])].map((file) => hold(true, file, 'up,fails,late', pickedBehind(to)))),
  // …on a link that stands, or is dead and does not say so: a Stop asks for a row back, and nobody answers
  ...[XW, redOf(true, 'hold-no-word', ["noAnswer ? 'removal-unanswered' : 'error'", "'error'"])].map((file) => hold(true, file, 'up', async (s) => { s.mark('keeps'); await s.begun(); s.type('m1', 'the first'); await waits(s, 1); s.cut(0, 'thread/queue/delete', 'unanswered'); s.frame({ type: 'interrupt' }); const told = () => s.out().filter((o) => o.type === 'queue_op_result' && o.ok === false).map((o) => `${o.reason}${o.detail ? ': ' + o.detail : ''}`); await s.until(() => told().length > 0, 12000); return told(); })),
  ...[XW, redOf(true, 'hold-model-out', ['if (row.stopped || row.removed) return;', 'if (row.stopped) return;']), redOf(true, 'hold-row-mode', ['isOwnCommand(r) ? null : r.under;', 'null;'])].map((file) => hold(true, file, 'up,stale', modelOut))]);
const is = (a, b) => JSON.stringify(a) === JSON.stringify(b), show = (...a) => JSON.stringify(a);
check('B-a134: what is typed while the link is down, between two tries and in one that fails, goes into the next transport that attached: once, in order, behind its word', is(xTwo, ['2 start the first', '2 add the second']), show(xTwo));
check('RED: the two Codex messages let go together both begin a turn: the second is not put behind the first', is(xBoth, ['2 start the first', '2 start the second']), show(xBoth));
check('RED: without the hold a try that has not attached is given them', xTwoRed[0] === '1 early start the first', show(xTwoRed));
check('…what the first try of all was given and took along as it failed goes into the next one, the wrapper\'s own first requests too', is(xFirst, ['1 start the first']), show(xFirst));
check('RED: not taken back, it is lost, and Codex never gets to begin', is(xFirstRed, []), show(xFirstRed));
check('…a first start over the agent\'s attach client is given nothing before its word, not the program\'s own first request either', is(xOnce, ['0 start the first']), show(xOnce));
check('RED: a wrapper that does not know that client by its name writes at once', xOnceRed === 'early', show(xOnceRed));
check('…a session that ended meanwhile is given nothing: the words go back into the box with its end', is(xEnd, { code: 7, took: 0, given: ['exit: the first'] }), show(xEnd));
check('RED: its word taken for one that stands: the ended session is written to', xEndRed.took > 0, show(xEndRed));
check('…where no transport ever says that it attached, a later one is given the line at its first byte', is(xByte, ['1 start the first']), show(xByte));
check('…and one that says nothing at all after a while (ninety seconds, one here)', is(xMute, ['1 early start the first']), show(xMute));
check('…a Stop while a Codex message waits gives its words back at once, and it does not run later', is(xStop, { back: true, given: ['stop: the first'], got: [] }), show(xStop));
check('…a Stop pressed while the link is down stops the turn that runs once it is back, however long that took', is(xLate, ['0 start before', '2 stop the turn']), show(xLate));
check('…and where that turn had ended by then and another one runs, that one', is(xNext, ['0 start before', '1 stop turn-next']), show(xNext));
check('RED: done at once it names the turn that is over, and the other one runs on', is(xNextRed, ['0 start before', '1 stop the turn']), show(xNextRed));
check('…one the link drops in the middle of is done again once the link is back, late or soon, and ends its turn before a message typed behind it goes', is(xCut, ['0 start before', '2 stop the turn', '2 start the first']) && is(xBack, ['0 start before', '1 stop the turn', '1 start the first']), show(xCut, xBack));
check('RED: not done again, the turn runs on and nobody is told, and the message waits behind it', is(xCutRed, ['0 start before', '2 add the first']), show(xCutRed));
check('RED: given no place in the line, the message goes past it, behind the turn that it stops', is(xBackRed, ['0 start before', '1 add the first', '1 stop the turn']), show(xBackRed));
check('…also where the program answers it before the turn has ended', is(xFirst2, ['0 start before', '1 stop the turn', '1 start the first']), show(xFirst2));
check('RED: that end not waited for, the message goes behind the turn that is ending', is(xFirst2Red, ['0 start before', '1 stop the turn', '1 add the first']), show(xFirst2Red));
check('…and one whose ask went into a link that died is asked again', is(xDied, ['0 start before', '0 stop the turn', '1 stop the turn']), show(xDied));
check('RED: not asked anew, it is lost', is(xDiedRed, ['0 start before', '0 stop the turn']), show(xDiedRed));
check('…also where its time was over before the link was back: before the message typed behind it', is(xDiedLong, ['0 start before', '0 stop the turn', '2 stop the turn', '2 start the first']), show(xDiedLong));
check('RED: taken for done, the turn runs on', is(xDiedLongRed, ['0 start before', '0 stop the turn', '2 add the first']), show(xDiedLongRed));
const ASKED_TWICE = ['0 start before', '0 stop the turn', '1 stop the turn'];
check('…also where the next link goes at that ask as well, or is dead from it on: owed until it is answered, and before the message typed behind it', is(xTwice, [...ASKED_TWICE, '3 stop the turn', '3 start the first']) && is(xDeaf2, [...ASKED_TWICE, '2 stop the turn']), show(xTwice, xDeaf2));
check('RED: owed once, or paid by the ask and not by its answer: the turn runs on', is(xTwiceRed, [...ASKED_TWICE, '3 add the first']) && is(xDeaf2Red, ASKED_TWICE), show(xTwiceRed, xDeaf2Red));
check('…one that was heard, its answer lost: the turn that runs once the link is back is that of a message typed behind it, and runs on', is(xBehind, ['0 start before', '0 stop the turn']), show(xBehind));
check('RED: asked anew of the turn that runs by then, it stops that one', is(xBehindRed, ['0 start before', '0 stop the turn', '1 stop turn-next']), show(xBehindRed));
check('…also where its time was over by then, and where that is read only as it is done again', is(xLong, ['0 start before', '0 stop the turn']) && is(xStill, ['0 start before', '0 stop the turn']), show(xLong, xStill));
check('RED: done again for the turn that runs by then, it stops that one', is(xLongRed, ['0 start before', '0 stop the turn', '2 stop turn-next']) && is(xStillRed, ['0 start before', '0 stop the turn', '1 stop turn-next']), show(xLongRed, xStillRed));
check('…and a row whose delete was heard, its answer lost: its words go back into the box, or stay where its turn was over', is(xRow, ['0 start before', '0 add the first', '1 stop the turn', 'stop: the first']) && is(xRan, ['0 start before', '0 add the first']), show(xRow, xRan));
check('…two that wait: where the link goes at the first one\'s delete and the second one\'s is not answered on the next, both go back; where the program ends, those taken out before it as well', is(xPair, ['stop: the first', 'stop: the second']) && is(xTaken, ['exit: the first + the second']), show(xPair, xTaken));
check('RED: only a delete the link went under kept in mind, and only the row it went at given back: one of the two is nowhere', is(xPairRed, ['stop: the first']) && is(xTakenRed, ['exit: the second']), show(xPairRed, xTakenRed));
check('…also where the link goes again as the Stop done again asks what waits, and the program ends', is(xReads, ['exit: the first']), show(xReads));
check('RED: forgotten once it is asked, the words are nowhere', is(xReadsRed, []), show(xReadsRed));
check('…and what the page is shown meanwhile no longer holds the one that was taken out, nor both where both were', xShown === 'the second' && xAll === '', show(xShown, xAll));
check('RED: the list as it was read last shows them waiting again', xShownRed === 'the first + the second' && xAllRed === xShownRed, show(xShownRed, xAllRed));
check('…given back before the page hears of a queue without that row, which it would take for one that ran', is(xSaid, ['the words', 'an empty queue']), show(xSaid));
check('RED: that queue is said first', is(xSaidRed, ['an empty queue', 'the words']), show(xSaidRed));
check('…where nobody answers on the next link either, it is said of that message that nothing is known; where the program has ended, its words go back', is(xUntold, ['not known to be removed: removed-or-queued']) && is(xGone, [7, 'exit: the first']), show(xUntold, xGone));
check('RED: neither is said, and the words are nowhere', is(xUntoldRed, []) && is(xGoneRed, [7]), show(xUntoldRed, xGoneRed));
check('…and where its turn had begun and names it a moment later, that turn is stopped and the words go back as one that had begun', is(xNames, ['0 start before', '0 add the first', '1 stop turn-next', 'stop: the first (begun)']), show(xNames));
check('RED: not waited for, they go back as if it had never begun', is(xNamesRed, ['0 start before', '0 add the first', '1 stop turn-next', 'stop: the first']), show(xNamesRed));
const REMOVED = 'removed from the queue before it was delivered', BEGAN = ['0 start before', '0 add the first', '1 stop turn-next'];
check('…another conversation\'s row that was removed while the link was down: its sender is answered once; where the program has ended, too', is(xOnceBack, [REMOVED]) && is(xOnceLate, [REMOVED]) && is(xPeerEnd, ['the agent ended while a Stop took it back']), show(xOnceBack, xOnceLate, xPeerEnd));
check('RED: the Stop done again answers a second time, and that text is delivered after all; at the end nobody is answered', is(xOnceBackRed, [REMOVED, 'dropped by Stop before it was delivered']) && is(xOnceLateRed, xOnceBackRed) && is(xPeerEndRed, []), show(xOnceBackRed, xOnceLateRed, xPeerEndRed));
check('…a row whose turn had begun as the link went is judged on the next one: stopped there, its words go back as one that had begun; ended by itself, they do not', is(xBegan, [...BEGAN, 'stop: the first (begun)']) && is(xRanOn, ['stop: the second']), show(xBegan, xRanOn));
check('RED: judged as the link goes: the words of one are nowhere, the other ran and is in the box as well', is(xBeganRed, BEGAN) && is(xRanOnRed, ['stop: the first (begun)', 'stop: the second']), show(xBeganRed, xRanOnRed));
check('…and where the program has ended with it, they go back too, also where it ends at the delete itself on a link that stands', is(xBeganEnd, [7, 'exit: the first (begun)']) && is(xLostEnd, xBeganEnd) && is(xAtOnce, [7, 'exit: the first']), show(xBeganEnd, xLostEnd, xAtOnce));
check('RED: neither thought of at the end: nowhere', [xBeganEndRed, xLostEndRed, xAtOnceRed].every((x) => is(x, [7])), show(xBeganEndRed, xLostEndRed, xAtOnceRed));
check('…a message typed behind the Stop whose turn begins as it is to be taken out: that turn runs on, and its words are not in the box as well', is(xSpared, ['0 start before', '0 stop the turn', '0 add the second']), show(xSpared));
check('RED: taken for the turn that is stopped, it runs and is in the box', is(xSparedRed, ['0 start before', '0 stop the turn', '0 add the second', 'stop: the second (begun)']), show(xSparedRed));
check('…a Stop that could not read what waited stops the turn that runs once the link is back: it may be a row\'s', is(xUnread, ['0 start before', '0 stop the turn', '2 stop turn-next']), show(xUnread));
check('RED: held to the turn it named, it leaves that one running', is(xUnreadRed, ['0 start before', '0 stop the turn']), show(xUnreadRed));
check('…and a link that goes again before the turn has named its message: the next one says whose it is', is(xWent, ['0 start before', '0 add the first', '2 stop turn-next', 'stop: the first (begun)']), show(xWent));
check('RED: taken for one that never began', is(xWentRed, ['0 start before', '0 add the first', '2 stop turn-next', 'stop: the first']), show(xWentRed));
check('RED: not looked for, the words are nowhere; its turn not asked, they come back though it ran', is(xRowRed, ['0 start before', '0 add the first', '1 stop the turn']) && is(xRanRed, ['0 start before', '0 add the first', 'stop: the first']), show(xRowRed, xRanRed));
check('…and one that nobody answered on a link that was dead and did not say so: owed, and asked on the next one', is(xDead, ['0 start before', '0 stop the turn', '1 stop the turn']), show(xDead));
check('RED: over with its time, it is lost', is(xDeadRed, ['0 start before', '0 stop the turn']), show(xDeadRed));
check('…and answered before that turn has ended: what was typed behind it begins a turn of its own once it has', is(xEnds, ['0 start before', '0 stop the turn', '1 stop the turn', '1 start the first']), show(xEnds));
check('RED: that end not waited for, it goes behind the turn that is ending', is(xEndsRed, ['0 start before', '0 stop the turn', '1 stop the turn', '1 add the first']), show(xEndsRed));
check('…a goal sent before the Stop goes first, and the Stop ends the turn that it begins', xGoalStop.length === 2 && xGoalStop[0] === '2 goal a goal that runs' && /^2 stop turn-2-/.test(xGoalStop[1]), show(xGoalStop));
check('RED: a Stop that waits for the link alone goes past it, and that turn runs on', is(xGoalStopRed, ['2 goal a goal that runs']), show(xGoalStopRed));
check('…a link that is back has the program\'s list asked though nothing waits, and a Stop pressed on one whose program answers nobody goes out after some seconds', is(xDeaf, [1, '0 start before', '1 stop the turn']), show(xDeaf));
check('RED: without that bound it is a dead button', is(xDeafRed, [1, '0 start before']), show(xDeafRed));
check('…another model, another permission mode and a goal, chosen between two messages while the link is down, come between them: the first runs as it was typed, and the second waits for a start that names what stood when it was', is(xPlace, ['2 start the first', '2 goal a goal', 'waits the second']), show(xPlace));
check('RED: not held in its place, the goal goes first; the model taken before what was typed ahead of it is read: the first message runs by the other one', is(xPlaceRed, ['2 goal a goal', '2 start the first', 'waits the second']) && is(xPlacePick, ['2 start the first by m-other', '2 goal a goal', 'waits the second']), show(xPlaceRed, xPlacePick));
check('RED: the mode read at the start, not where the message came in: it runs under the one picked behind it', is(xPlaceLate, ['2 start the first read-only', '2 goal a goal', 'waits the second']), show(xPlaceLate));
check('…a permission mode picked behind something that waits is said at once all the same (the hub takes it for the pick within two minutes), and holds for what comes behind it', is(xMode, [true, '2 start the first by m-other read-only']), show(xMode));
check('RED: made to wait in the line as well, it is said once the link is back, and the message typed behind it came in under the mode before', is(xModeRed, [false, '2 start the first by m-other']), show(xModeRed));
check('…a message behind a command waits for the turn that command begins', is(xSoon, ['1 compact', '1 add the first']), show(xSoon));
check('RED: judged at the command\'s answer, it begins a turn of its own into it', is(xSoonRed, ['1 compact', '1 start the first']), show(xSoonRed));
check('…a goal that was to be cleared or changed as the link dropped, and nobody answered: the one that stands is said again, and that it was not changed; no failure is recorded, which would end the turn that runs', is(xGoal, ['stands: the old, not changed', 'stands: the old, not changed', 'goal-unchanged: unanswered', 'goal-unchanged: unanswered']), show(xGoal));
check('RED: the page goes on saying that it was changed, and that it was cleared', is(xGoalSetRed, ['stands: the old, not changed', 'goal-unchanged: unanswered']) && is(xGoalClearRed, ['none stands, not changed', 'goal-unchanged: unanswered']), show(xGoalSetRed, xGoalClearRed));
check('…a turn that ended while the link was down is known to have ended: the message begins one, it is not put behind it', is(xStale, ['0 start before', '1 start the first']), show(xStale));
check('a message that waits for a rewind as the link goes stands before one that is typed then; RED (given no place): that one goes first', is(xRewind, ['start before', 'stop the turn', 'start the first', 'add the second']) && is(xRewindRed, ['start before', 'stop the turn', 'start the second', 'add the first']), show(xRewind, xRewindRed));
check('RED: asked before the program\'s own words were read, the message waits behind a turn that is over', is(xStaleRed, ['0 start before', '1 add the first']), show(xStaleRed));
check('…and what is typed just after the link\'s word waits for those words too', is(xJust, ['0 start before', '1 start the first']), show(xJust));
check('RED: held by the link alone, it goes ahead of them, behind a turn that is over', is(xJustRed, ['0 start before', '1 add the first']), show(xJustRed));
check('…a message typed after a Stop, both while the link was down: the Stop finds that its turn has ended, and leaves the message\'s own alone', is(xAfter, ['0 start before', '1 start the first']), show(xAfter));
check('RED: let go together, the Stop ends the turn of the message that was typed after it', xAfterRed.length === 3 && /^1 stop turn-1-/.test(xAfterRed[2]), show(xAfterRed));
const HANDED_BACK = ['0 before', '2 link-stop', 'm2 handed', 'stop: the first + the second', 'm2 dismissed'], but = (n, x) => HANDED_BACK.map((y, i) => (i === n ? x : y));
check('…a message and then a Stop to Claude, both while the link is down: the message goes back into the box, the turn it had opened is said to be over, and the Stop and what is typed behind it go out', is(cStop, ['2 link-stop', '2 the second', 'stop: the first', 'a turn that is over: error_during_execution']), show(cStop));
check('RED: left where it waits, it goes out ahead of the Stop, and is not given back', cStopRed[0] === '2 the first' && cStopRed[1] === '2 link-stop' && !cStopRed.some((x) => /^stop: |^a turn/.test(x)), show(cStopRed));
const WENT = ['2 start the first', '2 add the second', '2 add the third'];
check('…where its turn ran as the link went: one that was held and one that was handed to that turn behind it go back in the order they were typed in, and the one that was handed is done with', is(cHeld, HANDED_BACK), show(cHeld));
check('RED: put in front of what was held; its record left open: the page would say «Not confirmed» of words that are in the box', is(cHeldLast, but(3, 'stop: the second + the first')) && is(cHeldOpen, but(4, 'm2 handed')), show(cHeldLast, cHeldOpen));
const BOX = (words) => ['0 before', '2 link-stop', 'm1 handed', 'stop: ' + words, 'm1 dismissed'];
check('…one that was handed to it, a command typed behind it and one more message: the box has them in that order', is(cBehind, BOX('the first + /compact + the second')), show(cBehind));
check('RED: what was handed put behind all that was held; or a command, of which no copy is kept, not asked for its place', is(cBehindEnd, BOX('/compact + the second + the first')) && is(cBehindCopy, BOX('/compact + the first + the second')), show(cBehindEnd, cBehindCopy));
check('…a model picked by typing meanwhile, its row taken out before the link was back: it is not picked, and the message typed behind it runs by the one before', is(xModel, ['0 start before', '1 start the second', 'it waits: yolo']), show(xModel));
check('RED: taken all the same, as its place in the line comes', is(xModelRed, ['0 start before', '1 start the second by m-other', 'it waits: yolo']), show(xModelRed));
check('…and the row of a message typed while the link is down names the mode it will run in at once; RED (known only once the link is read): it names none', is(xModel.slice(2), ['it waits: yolo']) && is(xRowMode, ['0 start before', '1 start the second', 'it waits: no mode said']), show(xModel, xRowMode));
check('…no more than a bounded number wait (three here): the next message goes back into the box, one from another conversation to its sender, and of a goal, a review, a pick, a command another conversation sent and a message nobody typed it is said, none of it as a failure of the turn that runs', is(xFull, ['full: the fourth', '3 messages wait already', 'goal-unchanged: full', 'review-not-started: full', 'pick-not-told model: full', 'command-not-run: full', 'automatic-not-run: full', ...WENT]), show(xFull));
check('RED: without the bound nothing is refused, and the fourth waits as well, behind the model that was picked after it', !xFullRed.some((x) => /^full|: full|already/.test(x)) && xFullRed.includes('waits the fourth'), show(xFullRed));
check('…a goal, a review and a pick that wait as the program ends are said not to have been done', is(xOver, [7, 'goal-unchanged: end', 'review-not-started: end', 'pick-not-told model: end']) && is(xOverRed, [7]), show(xOver, xOverRed) + ' (RED: not a word)');
check('…another conversation\'s message that comes while the link is down waits for it, and begins a turn where the one that ran is over; where the program has ended its sender has it back', is(xPeer, ['0 start before', '1 start from another']) && is(xPeerOver, [7, 'the agent ended while it waited for the link to its machine']), show(xPeer, xPeerOver));
check('RED: it goes at once, behind a turn that is over; its sender hears nothing', is(xPeerRed, ['0 start before', '1 add from another']) && is(xPeerOverRed, [7]), show(xPeerRed, xPeerOverRed));
check('…the same where the message had gone into a first try that failed without a word: it goes back at the Stop, and is not given to the next one', is(cNever, ['0 early the first', '1 link-stop', 'stop: the first', 'at the Stop', 'a turn that is over: error_during_execution']), show(cNever));
check('RED: not asked for at the Stop, it is back only as the next try starts', is(cNeverRed, ['0 early the first', '1 link-stop', 'stop: the first', 'as the next try starts', 'a turn that is over: error_during_execution']), show(cNeverRed));
check('RED: nor then, it goes into the next one ahead of the Stop', is(cNeverRed2, ['0 early the first', '1 the first', '1 link-stop']), show(cNeverRed2));
check('…a line that was taken back as its try ended, and whose write is said to have failed behind that, goes into the next one once', is(xLateWord, ['hello', '1 start the first']), show(xLateWord));
check('RED: put into the queue at both, it goes twice', xLateWordRed.filter((x) => x === 'hello').length === 2, show(xLateWordRed));
check('…a Stop whose ask for a waiting message is answered by nobody: a word of its own, which the page says in its reader\'s language', is(xNoWord, ['removal-unanswered']) && is(xNoWordRed, ['error']), show(xNoWord, xNoWordRed) + ' (RED: one word for this and for a refusal)');
check('…a narrower permission mode picked while the link is down, with nothing behind it, whose time was over by then: told once the link is read, and nobody is told that it was refused', is(xNarrow, ['2 readOnly']), show(xNarrow));
check('RED: not told then, a goal\'s next turn runs under the wide one', is(xNarrowRed, []), show(xNarrowRed));
const CAME_IN = ['2 start the first', 'on-request workspace-write'];
check('…a wider mode or a narrower one, picked behind a message that waits for the link: its turn says the mode it came in under, and a tool of VibeSpace is held to the narrower of the two', is(xWiderBehind, [...CAME_IN, 'yolo picked: folder, by the turn']) && is(xNarrowerBehind, [...CAME_IN, 'read-only picked: nothing']), show(xWiderBehind, xNarrowerBehind));
check('RED: the pick said in its place: behind the wider one that tool goes as far as it, behind the narrower one the turn is said to be read only', is(xWiderBehindRed, ['2 start the first', 'never danger-full-access', 'yolo picked: own']) && is(xNarrowerBehindRed, ['2 start the first', 'never read-only', 'read-only picked: nothing']), show(xWiderBehindRed, xNarrowerBehindRed));
check('…a request whose time was up before it was written is not done later', is(xName, []), show(xName));
check('RED: left in the line, the new name is set though it was said to have failed', is(xNameRed, ['2 name Shelves']), show(xNameRed));
check('…nor one that a silent try had been given', is(xGiven, ['1 early name Shelves']), show(xGiven));
check('RED: taken back from that try all the same, it is done after all', is(xGivenRed, ['1 early name Shelves', '2 name Shelves']), show(xGivenRed));

fs.rmSync(dir, { recursive: true, force: true });
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
