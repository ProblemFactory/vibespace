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
import { anchored } from './scratch.mjs';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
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
  linkWords(deafTo(XW, xwSrc, '    if (REMOTE_SID && ATTACH_STANDS.test(chunk)) { attachSaid = true; linkStands(me); }\n'), 'xw-d', idle(KEEPER), 3),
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

fs.rmSync(dir, { recursive: true, force: true });
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
