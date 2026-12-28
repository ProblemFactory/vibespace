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
//   ③ (row B-a756, lane bl-fleet) a driver that answers «Chrome exited early» has no browser: the CLI tells the hub, and where the hub ended it runs
//      the command ONCE more, saying since when it is under way; never a batch, never a third time, never what a person closed meanwhile.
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
const EARLY = path.join(ROOT, 'early');   // row B-a756: how many of its next commands it answers with «Chrome exited early»
const RAN = path.join(ROOT, 'ran.log');   // the stand-in driver writes here when a command (not --version) reaches it
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}\nif (process.argv[2] === '--version') { console.log(${JSON.stringify(String(BV.TABLE_VERSION))}); process.exit(0); }\nrequire('fs').appendFileSync(${JSON.stringify(RAN)}, (process.env.AGENT_BROWSER_SESSION || '-') + '\\t' + process.argv.slice(2).join(' ') + '\\n');\nconst early = Number((() => { try { return require('fs').readFileSync(${JSON.stringify(EARLY)}, 'utf8'); } catch { return 0; } })()); if (early > 0) { require('fs').writeFileSync(${JSON.stringify(EARLY)}, String(early - 1)); process.stderr.write('\\u2717 Chrome exited early (exit code: 1) without writing DevToolsActivePort\\n'); process.exit(1); }\n console.log(JSON.stringify({ success: true, data: { ok: true } }));\n`, { mode: 0o755 });
const answers = [], audits = [], heard = []; let asks = 0;   // `audits`: what the hub answers an audit with; `heard`: what the CLI sent, [resolve | audit, body]
const hub = http.createServer((q, res) => { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => {
  const send = (st, body) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  const u = q.url.split('?')[0]; heard.push([u.split('/').pop(), JSON.parse(b || '{}')]);
  if (u === '/api/agent/browser/resolve') { asks++; if (answers[0] && answers[0].refuse) return send(409, answers.shift().refuse); return send(200, { ok: true, kind: 'none', shared: false, config: CFG, at: Date.now(), ...(answers.length ? answers.shift() : {}) }); }
  if (u === '/api/agent/browser/audit') return send(200, { ok: true, ...(audits.length ? audits.shift() : {}) });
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
fs.writeFileSync(path.join(CTL, 'vibespace-browser-once'), anchored(CLISRC, '    if (met && met.taken === true && (', '    if (false && (', 'the CLI that never runs a command once more'), { mode: 0o755 });
fs.writeFileSync(path.join(CTL, 'vibespace-browser-reads'), anchored(CLISRC, " && !cls.argv.includes('--stdin')))) {", '))) {', 'the CLI that runs a command again whose words were read'), { mode: 0o755 });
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

  console.log('— ③ row B-a756: a driver that lives and has no browser');
  const TAKEN = { empty: { taken: true } };
  /** the driver answers `n` commands so; the hub answers the audits with `says`, and its asks with `scene` */
  const meets = async (n, says, { words = ['snapshot'], scene = [{ at: 1111 }, { at: 2222 }], cli = CLI } = {}) => { fs.writeFileSync(EARLY, String(n)); heard.length = 0; audits.length = 0; audits.push(...says); const r = await run(cli, scene.map((s) => (s.refuse ? s : { kind: 'ephemeral', ...s })), words); fs.writeFileSync(EARLY, '0');
    const of = (k) => heard.filter(([w]) => w === k).map(([, b]) => b); return { code: r.code, out: r.out.trim().slice(0, 200), err: r.err.trim().slice(-600), ran: r.ran, asks: r.asks, again: of('resolve').map((b) => b.again ?? null), told: of('audit').map((b) => b.earlyExit ?? null), met: of('audit').map((b) => b.met ?? null) }; };
  const once = await meets(1, [TAKEN]), red = await meets(1, [TAKEN], { cli: path.join(CTL, 'vibespace-browser-once') });
  ok(once.code === 0 && once.ran === 2 && JSON.stringify(once.again) === '[null,1111]' && JSON.stringify(once.told) === '["1",null]' && /runs this command once more \[browser_empty\]/.test(once.err), 'the driver answered «exited early» and the hub ended it: the hub was told the code, the command runs once more and says since when it is under way', once);
  ok(red.code !== 0 && red.ran === 1, 'RED CONTROL: a CLI copy that never runs it again leaves the agent with the failure', red);
  const twice = await meets(9, [TAKEN, TAKEN]);
  ok(twice.code !== 0 && twice.ran === 2 && /a second try ended as it started too/.test(twice.err) && /Do not retry in a loop/.test(twice.err), 'the new one ends as it starts too: said by its words, never a third time', twice);
  const batch = await meets(1, [TAKEN], { words: ['batch', 'open https://example.com/', 'snapshot'] });
  ok(batch.code !== 0 && batch.ran === 1 && /a batch may have run its first lines/.test(batch.err), 'a batch is not run again: its first lines may have run, and the note says so', batch);
  const STDIN = { words: ['eval', '--stdin'] }, reads = await meets(1, [TAKEN], STDIN), reads2 = await meets(1, [TAKEN], { ...STDIN, cli: path.join(CTL, 'vibespace-browser-reads') });
  ok(reads.code !== 0 && reads.ran === 1 && /\[browser_empty\]/.test(reads.err), 'a command that reads its words from the standard input is not run again: they are read, and it would run on none', reads); ok(reads2.ran === 2, 'RED CONTROL: a CLI copy that does not ask runs it again', reads2);
  const named = await meets(1, [TAKEN], { scene: [{ at: 1111, browser: { startedAt: 777 } }, { at: 2222 }] }); ok(named.met[0] === 777 && once.met[0] === 0, 'the hub is told which browser the command was sent to, by the start of its record; an answer that names none says so', { named: named.met, none: once.met });
  const close = await meets(1, [TAKEN], { words: ['close'] });
  ok(close.code === 0 && close.ran === 1 && /^closed \(/.test(close.out), 'a close that met it has what it asked for: said closed, and nothing is started', close);
  const driven = await meets(1, [{ empty: { taken: false, why: 'driven' } }]), under = await meets(1, [{ empty: { taken: false, why: 'under_way' } }]);
  ok(driven.code !== 0 && driven.ran === 1 && /the user holds this browser right now/.test(driven.err) && under.ran === 1 && /started or stopped right now/.test(under.err), 'the hub left it (a person holds it; a start or a stop is under way): not run again, and the note says why', { driven, under });
  const said = async (why) => { const m = await meets(1, [{ empty: { taken: false, why } }]); return m.code !== 0 && m.ran === 1 ? (/note: ([^\n]*) \[browser_empty\]/.exec(m.err) || [])[1] || '' : null; }, words3 = { pressed: await said('pressed'), unread: await said('unread'), browser: await said('browser'), left: await said('left'), other: await said('not_own') };
  ok(/^the user closed this browser while your command was on its way/.test(words3.pressed) && /could not be seen just now/.test(words3.unread) && !/restart/.test(words3.unread) && /^a browser stands behind its driver by now/.test(words3.browser) && /for a helper's/.test(words3.left) && words3.other === '', 'whose press it was is said; what could not be seen is said so, with no advice to restart; a browser that stands there by now, to run it once more; one that could not be ended, with a way out for a helper\'s browser too; and what the hub does not name is not said', words3);
  const notOurs = await meets(1, [TAKEN], { scene: [{ kind: 'none', at: 1111 }] });
  ok(notOurs.code !== 0 && notOurs.ran === 1 && notOurs.told[0] === null && !/browser_empty/.test(notOurs.err), 'a browser that the hub does not manage: the hub is told nothing of it, and the driver\'s own words stand alone', notOurs);
  const stopped = await meets(1, [TAKEN], { scene: [{ at: 1111 }, { ok: undefined, refuse: { error: 'the user closed this browser while your command was on its way', code: 'browser_stopped' } }] });
  ok(stopped.code !== 0 && stopped.ran === 1 && /browser_stopped/.test(stopped.err), 'a person closed it meanwhile: the second ask is refused by name, and the driver is not run again', stopped);
  const waited = await meets(0, [], { scene: [{ at: 1111, waitedNote: 'this command waited 4 s for the last close of this browser to finish' }] });
  ok(waited.code === 0 && waited.ran === 1 && /note: this command waited 4 s for the last close of this browser to finish \[browser_closing\]/.test(waited.err), 'a start that waited for the closed browser is said in one line', waited);
} finally {
  for (const c of held) { try { c.kill('SIGKILL'); } catch { } }
  hub.close();
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();
