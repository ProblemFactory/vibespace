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

fs.rmSync(dir, { recursive: true, force: true });
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
