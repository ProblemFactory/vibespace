#!/usr/bin/env node
// test-browser-daemon-check — B-346d U2b (主开发 r5980 (2) (i)): THE AGENT's CLI NEVER LETS THE DRIVER START A BROWSER OF ITS OWN.
// The hub starts a conversation's browser inside the resolve call; the answer names that daemon (pid + start time) and the shipped
// CLI checks it right before it runs the driver. Gone ⇒ the hub is asked ONCE more; still gone ⇒ refused by name, the driver never
// runs (its client would start a daemon inside the agent's command, ended by that command's Stop or time-out).
//   ① PURE (src/browser-daemon-check.js): the answer names the daemon only for a session on this machine and a record the hub runs
//      here (a remote session, a paired machine's record, an external browser, the attach road's Chrome, a record not ready or with no
//      start time: none);
//   ② the shipped CLI over a stand-in hub (its answers are the CLI's contract) and a stand-in driver that says when it ran:
//      a daemon gone at the check, back after the second ask ⇒ ran (two asks); gone twice ⇒ refused browser_daemon_gone, nothing ran;
//      no daemon named ⇒ one ask, ran; RED CONTROL: a CLI copy without the check runs the driver on the gone daemon.
// The stand-in daemons are this suite's own children, held; the «gone» one is ended through its handle before the scene.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker({ whole: true });
const DC = require('../src/browser-daemon-check.js');
const startOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('— ① PURE: the answer names the daemon only where the CLI can read it');
{
  const b = { state: 'ready', pid: 4242, starttime: 1234567 };
  ok(JSON.stringify(DC.daemonCheckOf({}, b)) === JSON.stringify({ pid: 4242, starttime: 1234567 }), 'a local session, a ready record the hub runs here ⇒ {pid, starttime}');
  ok(DC.daemonCheckOf({}, { ...b, starttime: '1234567' }).starttime === 1234567, 'a start time recorded as text is answered as a NUMBER (an answer census reads a string by substring, a number only by equality)');
  const none = [['a remote session (hostId)', { hostId: 'm1' }, b], ['a remote session (rung H)', { _browserVariant: 'H' }, b], ['a paired machine\'s record', {}, { ...b, hostId: 'm1' }],
    ['an external browser', {}, { ...b, external: true }], ['the attach road\'s Chrome', {}, { ...b, launch: 'attach' }], ['a record not ready', {}, { ...b, state: 'starting' }],
    ['a record with no start time', {}, { ...b, starttime: null }], ['no record', {}, null], ['pid 1', {}, { ...b, pid: 1 }]];
  for (const [what, s, br] of none) ok(DC.daemonCheckOf(s, br) === null, `${what} ⇒ none (nothing for the CLI to check)`);
}

console.log('— ② the shipped CLI: the daemon the answer names, checked before the driver runs');
const ROOT = scratch('browser-daemon-check'); fs.rmSync(ROOT, { recursive: true, force: true });
const BIN = path.join(ROOT, 'bin'), HOME = path.join(ROOT, 'home'), TMP = path.join(ROOT, 'tmp'), XDG = path.join(ROOT, 'xdg');
for (const d of [BIN, path.join(HOME, '.agent-browser'), TMP, XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const CFG = path.join(ROOT, 'ab-config.json'); fs.writeFileSync(CFG, '{}\n');
const PWF = path.join(ROOT, 'passwd.cjs');   // the account's home is the scratch one (the CLI reads the passwd home)
fs.writeFileSync(PWF, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(HOME)} });\n`);
const BV = require('../src/browser-verbs.js');
const RAN = path.join(ROOT, 'ran.log');   // the stand-in driver writes here when a command (not --version) reaches it
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}\nif (process.argv[2] === '--version') { console.log(${JSON.stringify(String(BV.TABLE_VERSION))}); process.exit(0); }\nrequire('fs').appendFileSync(${JSON.stringify(RAN)}, (process.env.AGENT_BROWSER_SESSION || '-') + '\\t' + process.argv.slice(2).join(' ') + '\\n'); console.log(JSON.stringify({ success: true, data: { ok: true } }));\n`, { mode: 0o755 });
const answers = []; let asks = 0;
const hub = http.createServer((q, res) => { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => {
  const send = (st, body) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  const u = q.url.split('?')[0];
  if (u === '/api/agent/browser/resolve') { asks++; return send(200, { ok: true, kind: 'none', shared: false, config: CFG, at: Date.now(), ...(answers.length ? answers.shift() : {}) }); }
  if (u === '/api/agent/browser/audit') return send(200, { ok: true });
  send(404, { error: 'not on this stand-in hub', code: 'not_found' });
}); });
await new Promise((r) => hub.listen(0, '127.0.0.1', r));
const env = { PATH: `${BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME, TMPDIR: TMP, XDG_RUNTIME_DIR: XDG, VIBESPACE_API: `http://127.0.0.1:${hub.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_' + 'd'.repeat(24), VIBESPACE_SESSION_CWD: ROOT, LANG: 'C.UTF-8' };
const ranCount = () => { try { return fs.readFileSync(RAN, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
const ranLines = () => { try { return fs.readFileSync(RAN, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const run = (cli, scene, words = ['snapshot']) => new Promise((resolve) => { answers.length = 0; answers.push(...scene); asks = 0; const r0 = ranCount();
  execFile(process.execPath, ['--require', PWF, cli, ...words], { env, cwd: ROOT, timeout: 30000 }, (e, out, err) => resolve({ code: e ? (e.code ?? 1) : 0, out: String(out), err: String(err), asks, ran: ranCount() - r0, calls: ranLines().slice(r0) })); });
const CLI = path.join(REPO, 'data/bin/vibespace-browser');
// a copy of the CLI without the check (its anchor judged by name), beside the files the CLI loads from its own folder
const CTL = path.join(ROOT, 'ctl'); fs.mkdirSync(CTL, { recursive: true });
const CLISRC = fs.readFileSync(CLI, 'utf8');
const FIRST = '  if (r.daemon && !startsNothing && sameDaemon(r.daemon) === false) {\n', LAST = '  if (r.daemon && !startsNothing && sameDaemon(r.daemon) === false) refuseLocally(daemonGoneRefusal(false));\n';
const TAKE = '    r = r.minted && !again.minted ? { ...again, minted: r.minted } : again;';
fs.writeFileSync(path.join(CTL, 'vibespace-browser'), anchored(anchored(CLISRC, FIRST, '  if (false) {\n', 'the CLI without the first check'), LAST, '\n', 'the CLI without the last check'), { mode: 0o755 });
fs.writeFileSync(path.join(CTL, 'vibespace-browser-first'), anchored(anchored(CLISRC, TAKE, '    void again;', 'the CLI that goes on with the FIRST answer'), LAST, '\n', 'the CLI that goes on with the FIRST answer (its last check off: it would refuse the first answer\'s gone daemon)'), { mode: 0o755 });
fs.writeFileSync(path.join(CTL, 'vibespace-browser-last'), anchored(CLISRC, FIRST, '  if (false) {\n', 'the CLI with only the last check'), { mode: 0o755 });
fs.copyFileSync(path.join(REPO, 'src', 'browser-verbs.js'), path.join(CTL, 'vibespace-browser-verbs.js')); fs.copyFileSync(path.join(REPO, 'src', 'cli-call.js'), path.join(CTL, 'cli-call.js'));
fs.copyFileSync(path.join(REPO, 'src', 'browser-stuck.js'), path.join(CTL, 'vibespace-browser-stuck.js'));
const held = [];
try {
  // the stand-in daemons: one live (held), one GONE (ended through its handle before the scenes — its identity names no process)
  const live = spawn('sleep', ['120'], { stdio: 'ignore' }); held.push(live);
  const dead = spawn('sleep', ['120'], { stdio: 'ignore' }); held.push(dead);
  for (let i = 0; i < 50 && !(startOf(live.pid) && startOf(dead.pid)); i++) await sleep(20);
  const LIVE = { pid: live.pid, starttime: startOf(live.pid) }, GONE = { pid: dead.pid, starttime: startOf(dead.pid) };
  dead.kill('SIGKILL'); await new Promise((r) => (dead.exitCode !== null || dead.signalCode !== null ? r() : dead.once('exit', r)));
  const witness = !!LIVE.starttime && !!GONE.starttime && startOf(GONE.pid) === null && fs.existsSync('/proc/self/stat');
  if (!witness) console.log(`  ⊘ SKIP ② the shipped CLI's check: the scene did not form (live start ${LIVE.starttime}, gone start ${GONE.starttime}, gone now ${startOf(GONE.pid) === null}, /proc ${fs.existsSync('/proc/self/stat')})`);
  else {
    const back = await run(CLI, [{ daemon: GONE }, { daemon: LIVE }]);
    ok(back.code === 0 && back.asks === 2 && back.ran === 1, `the daemon the answer names is GONE at the check ⇒ the hub is asked once more, its answer names a live one ⇒ the driver runs (asks ${back.asks}, ran ${back.ran}, exit ${back.code})`, { e: back.err.slice(0, 300) });
    const gone = await run(CLI, [{ daemon: GONE }, { daemon: GONE }]);
    ok(gone.code === 1 && gone.asks === 2 && gone.ran === 0 && /\[browser_daemon_gone\]/.test(gone.err) && /nothing ran/.test(gone.err), `gone after the second ask too ⇒ refused by name (browser_daemon_gone), the driver NEVER ran (asks ${gone.asks}, ran ${gone.ran})`, { e: gone.err.slice(0, 300) });
    const plain = await run(CLI, [{}]);
    ok(plain.code === 0 && plain.asks === 1 && plain.ran === 1, `an answer naming no daemon (a remote session, a paired machine's browser…) ⇒ one ask, the driver runs as before (asks ${plain.asks}, ran ${plain.ran})`, { e: plain.err.slice(0, 300) });
    // 主开发 r6222: asked again and answered ⇒ the command runs on the SECOND answer — its pairs, and the read-back after a fill goes
    // through the browser that answer names (the stand-in driver writes the session pair of every call it gets, the read-back's too)
    const S1 = 'vs-first-answer', S2 = 'vs-second-answer';
    const two = [{ daemon: GONE, env: [`AGENT_BROWSER_SESSION=${S1}`] }, { daemon: LIVE, env: [`AGENT_BROWSER_SESSION=${S2}`] }];
    const fill = await run(CLI, two.map((x) => ({ ...x })), ['fill', '@e1', 'hello']);
    const readBack = fill.calls.slice(1);   // the witness: the read-back reached the driver after the fill
    if (!(fill.code === 0 && fill.calls.length >= 2 && /\tfill /.test(fill.calls[0]))) console.log(`  ⊘ SKIP ② the re-ask's read-back: the fill and its read-back did not both reach the stand-in driver (exit ${fill.code}, calls ${JSON.stringify(fill.calls)})`);
    else ok(fill.asks === 2 && fill.calls.every((c) => c.startsWith(S2 + '\t')) && readBack.length >= 1, `asked again and answered ⇒ the command runs on the SECOND answer: the fill AND its read-back (${readBack.length} call(s)) reach the driver under the pairs of the browser now standing, never the first answer's`, { calls: fill.calls, asks: fill.asks });
    const first = await run(path.join(CTL, 'vibespace-browser-first'), two.map((x) => ({ ...x })), ['fill', '@e1', 'hello']);
    ok(first.ran >= 1 && first.calls.some((c) => c.startsWith(S1 + '\t')), 'RED CONTROL: a CLI copy that goes on with the FIRST answer runs the driver under the pairs of the browser that was gone', { calls: first.calls });
    const last = await run(path.join(CTL, 'vibespace-browser-last'), [{ daemon: GONE }, { daemon: LIVE }]);
    ok(last.code === 1 && last.asks === 1 && last.ran === 0 && /\[browser_daemon_gone\]/.test(last.err) && !/asking again/.test(last.err), `the last check right before the driver (a copy without the first one meets the gone daemon only there) ⇒ refused AT ONCE by name, never a second ask whose facts the command did not read (asks ${last.asks}, ran ${last.ran})`, { err: last.err.slice(-300) });
    const ctl = await run(path.join(CTL, 'vibespace-browser'), [{ daemon: GONE }, { daemon: GONE }]);
    ok(ctl.ran === 1 && ctl.asks === 1, `RED CONTROL: a CLI copy without the check runs the driver on a gone daemon — the driver would start one of its own inside the command (asks ${ctl.asks}, ran ${ctl.ran})`, { code: ctl.code, e: ctl.err.slice(0, 300) });
  }
} finally {
  for (const c of held) { try { c.kill('SIGKILL'); } catch { } }
  hub.close();
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();
