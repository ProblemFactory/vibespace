#!/usr/bin/env node
// OPENCODE 2 AND THE BACKGROUND SERVICE (主开发 r19496): `opencode serve` of version 2 is another program, so it is asked its version and never started as the service: no crash, no «starting…», no park. Where nobody
// reads its conversations by its own commands (src/opencode-two.js; test-opencode-two), one sentence says so at every act that needs the service: an older device agent (over ssh: test-opencode-two too).
//   ① the number and the sentence, PURE  ② the REAL locator over a stand-in program  ③ the facts behind it: the list, an opening, a fork, a roll-back, the rules  ④ the plugin's status  ⑤ the sentence in the page's languages  ⑥ the routes
// A stand-in program of this suite's own; no real `opencode`, no network but the loopback. A red copy a rule.
// Run: node scripts/test-opencode-other-version.mjs
import { anchored, freePort, scratch } from './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { hubOf, until as framed } from './lib/attach-hub.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const REL = 'src/opencode-serve.js', REAL = require('../' + REL), SRC = read(REL), PI = require('../src/proc-identity.js'), M = mutantCopies('oc-other-version', REPO), redOf = (tag, from, to) => M.load(REL, anchored(SRC, from, to, tag), tag);
const ROOT = scratch('oc-other-version'); fs.mkdirSync(ROOT, { recursive: true });
const J = JSON.stringify, same = (a, b) => J(a) === J(b), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (is, ms = 8000) => { for (const by = Date.now() + ms; Date.now() < by;) { const v = await is(); if (v) return v; await sleep(15); } return null; };
const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('not found: ' + from.slice(0, 40)); return text.slice(a, b); };
const SAYS = 'This is OpenCode 2.7.0. VibeSpace cannot list, open or fork its stopped conversations yet. New chats and terminals work.', KEY = SAYS.replace('2.7.0', '{version}'), I18N = { key: KEY, params: { version: '2.7.0' } };

// the program: `starts` gets a line each time it is started as a service. Version 1 serves; version 2 ends at once, as the real one does on a flag of version 1
const put = (file, line) => { fs.writeFileSync(file, `#!/usr/bin/env node
const fs = require('fs'), D = process.env.OC_DIR, SAYS = ${J(line)};
if (process.argv[2] === '--version') { fs.appendFileSync(D + '/asked', '.'); if (SAYS === null) process.exit(3); console.log(SAYS); process.exit(0); }
fs.appendFileSync(D + '/starts', process.argv.slice(2).join(' ') + '\\n');
if (/ ?v?2\\./.test(SAYS || '')) { console.error('Invalid value for flag --log-level'); process.exit(1); }
require('http').createServer((q, r) => { const p = q.url.split('?')[0], say = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (p === '/global/health') return say({ healthy: true, version: '1.19.6' }); if (p === '/doc') return say({ paths: {} }); if (p === '/session') return say([]); if (p === '/project' || p === '/pty') return say([]); if (p === '/project/current') return say({ worktree: '/work/alpha' }); say({}); }).listen(Number(process.argv[process.argv.indexOf('--port') + 1]), '127.0.0.1');
setInterval(() => { if (!fs.existsSync(D)) process.exit(0); }, 100);
`, { mode: 0o755 }); };
const execImpl = (cmd, args, o, cb) => { try { fs.mkdirSync(path.join(o.cwd, '.git'), { recursive: true }); fs.writeFileSync(path.join(o.cwd, '.git', 'HEAD'), 'ref: refs/heads/main\n'); cb(null, '', ''); } catch (e) { cb(e); } };
let nth = 0;
const world = (line, { mod = REAL, on = true, two = null, more = {} } = {}) => {
  const d = path.join(ROOT, `w${++nth}`), file = path.join(d, 'opencode'), text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } }; fs.mkdirSync(path.join(d, 'data'), { recursive: true }); put(file, line);
  const env = { PATH: process.env.PATH, HOME: d, OC_DIR: d }, w = { d, on, env, file, logs: [], said: [], starts: () => text('starts').split('\n').filter(Boolean), asked: () => text('asked').length }, log = (l) => w.logs.push(String(l));
  w.loc = mod.createServeLocator({ dataDir: path.join(d, 'data'), command: file, env: () => env, autostart: () => w.on, versionOf: (cmd) => mod.versionLineThere(cmd, env), execImpl, guardSampleMs: 0, openLookMs: 60, backoffBaseMs: 10, maxCrashes: 2, bootTimeoutMs: 6000, killWaitMs: 3000, onState: (s) => w.said.push(s), two, ...more, log: { log, warn: log, error: log } });
  w.facts = mod.createFacts(w.loc, { log: { log, warn: log, error: log } }); return w;
};

console.log('① the number and the sentence');
ok(same(['opencode v2.7.0', '2.0.0', 'v10.1.2-beta.1', '3.0.1'].map(REAL.otherVersion), ['2.7.0', '2.0.0', '10.1.2', '3.0.1']) && same(['1.19.6', 'opencode 1.99.0', 'v1.0.0', '', null, 'local', '0.0.0-dev'].map(REAL.otherVersion), [null, null, null, null, null, null, null]), 'from version 2 on it is another one, wherever the number stands; an older one, and one that names none, is not');
ok(REAL.OTHER_VERSION_WORDS === KEY && same(REAL.otherVersionIn(SAYS), I18N) && same(REAL.otherVersionIn(`Error: ${SAYS}`), I18N) && REAL.otherVersionIn('OpenCode is not installed') === null && REAL.otherVersionIn(KEY) === null && REAL.otherVersionIn(null) === null, 'the sentence is read off a text again, which is all that a paired machine hands on; no other text is taken for it');

{
  const NVM = 'Now using node v22.11.0 (npm v10.9.0)', at = async (mod, line) => { const w = world(line, { mod }); return mod.versionLineThere(w.file, w.env); };
  const blind = redOf('first-line', 'lines.filter((l) => OWN_LINE.test(l)).pop() || lines[0]', 'lines[0]'), first = redOf('first-version', 'lines.filter((l) => OWN_LINE.test(l)).pop()', 'lines.find((l) => OWN_LINE.test(l))'), got = await Promise.all([at(REAL, `${NVM}\n1.19.6`), at(REAL, `${NVM}\nopencode v2.7.0`), at(REAL, '1.19.6\nA newer one, 2.7.0, is there'), at(REAL, 'local'), at(blind, `${NVM}\n1.19.6`)]);
  ok(same(got.slice(0, 4), ['1.19.6', 'opencode v2.7.0', '1.19.6', 'local']) && REAL.otherVersion(got[4]) === '22.11.0', 'where a start file of the person\'s says something first, the version is the line that is one. RED (the first line): version 1 is taken for version 22, and never started', got);
  const bare = await Promise.all([at(REAL, 'v22.11.0\n1.19.6'), at(REAL, 'v22.11.0\nopencode v2.7.0'), at(first, 'v22.11.0\n1.19.6')]);
  ok(same(bare.slice(0, 2), ['1.19.6', 'opencode v2.7.0']) && REAL.otherVersion(bare[2]) === '22.11.0', 'a start file that says a bare version first: the program speaks last, and its line counts. RED (the first such line): version 1 is taken for version 22, and its running service would be let go', bare);
  const TAKES = 'lines.filter((l) => OWN_LINE.test(l)).pop() || ', own = (f) => (read(f).includes(TAKES) && read(f).match(/^const OWN_LINE = .*$/m) || [])[0]; ok(!!own('src/opencode-serve.js') && own('src/opencode-serve.js') === own('src/server/cli-update.js') && own('src/opencode-serve.js') === own('data/bin/vibespace-opencode-op'), 'one rule for the hub, the device agent and the helper over ssh');
  const hub = require('../src/server/cli-update.js').versionLineOf, said = (stdout) => hub('opencode', '/x/opencode', { env: { VS_NO_REAL_CLI: '' }, via: async () => ({ stdout }) }); ok(same(await Promise.all([said(`${NVM}\n1.19.6\n`), said('v22.11.0\n1.19.6\n'), said('codex-cli 0.177.3\n'), said('2.1.358 (Claude Code)\n'), said('of my own make\n')]), ['1.19.6', '1.19.6', 'codex-cli 0.177.3', '2.1.358 (Claude Code)', 'of my own make']), 'and the hub\'s look answers as before for each program that says one line');
}
{
  const words = Object.values(REAL.REASON_WORDS), dict = async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default, both = [await dict('zh'), await dict('ja')], no = (st) => { const f = REAL.createFacts({ state: () => st }, { log: { log() { }, warn() { }, error() { } } }), text = f.reasonUnavailable(); return [text, REAL.otherVersionIn(text)]; }, R = REAL.REASON_WORDS;
  const got = [{ installed: false }, { installed: true, autostart: false }, { installed: true, autostart: false, envForced: false }, { installed: true, autostart: true }].map(no);
  ok(same(got.map((g) => g[0]), [R.absent, R.off, R.forced, R.starting]) && got.every(([k, i]) => same(i, { key: k, params: {} })) && words.every((k) => both.every((d) => d[k])) && same(no({ installed: true, autostart: true, lastError: 'no port' }), ['OpenCode serve is unreachable (no port)', null]), 'not installed, off, held off and still starting: each a sentence of the page\'s dictionary; a reason of the program\'s own as it came', got);
}

console.log('② the service');
{
  const w = world('opencode v2.7.0'), got = await w.loc.ensure(), s = w.loc.state(); await w.loc.ensure(); const again = w.loc.state();
  const BLIND = redOf('unasked', 'const other = await lookVersion(); if (other || cancelled(epoch)) return null;', '');
  const r = world('opencode v2.7.0', { mod: BLIND }); await r.loc.ensure(); await until(() => r.loc.state().parked); const rs = r.loc.state();
  ok(got === null && w.starts().length === 0 && s.otherVersion === '2.7.0' && !s.parked && s.crashes === 0 && s.lastError === null && again.crashes === 0 && w.said.some((x) => x.otherVersion === '2.7.0') && r.starts().length === 2 && rs.parkedKind === 'crash', 'a program of version 2 is never started: no crash, no park, and whoever listens is told its version (RED, its version not asked: started twice, then parked after its crashes)', { s, starts: w.starts(), red: { starts: r.starts().length, kind: rs.parkedKind } });
  put(w.file, '1.19.6'); const c = await w.loc.ensure(), up = w.loc.state(); put(w.file, 'opencode v2.7.0'); await w.loc.lookVersion(); const kept = await w.loc.ensure(), on = w.loc.state();
  ok(!!c && up.ready && up.otherVersion === null && w.starts().length === 1 && kept === c && on.ready && on.otherVersion === '2.7.0', 'version 1 put there later is met by the next step and serves; one of version 1 that runs is gone on with when the program becomes another one', { up: [up.ready, up.otherVersion], on: [on.ready, on.otherVersion], starts: w.starts().length });
  const pid = on.pid; w.loc.stop({ killRecorded: true }); await until(() => { try { process.kill(pid, 0); return false; } catch { return true; } });
  const n = world(null), nc = await n.loc.ensure(), ns = n.loc.state(); ok(!!nc && ns.ready && ns.otherVersion === null, 'a program that does not say its version is tried as ever', { ns: ns.ready }); n.loc.stop({ killRecorded: true }); await until(() => !n.loc.state().ready);
  const off = world('opencode v2.7.0', { on: false }); await off.loc.ensure(); const before = [off.asked(), off.loc.state().otherVersion]; await off.loc.lookVersion(); ok(same(before, [0, null]) && off.loc.state().otherVersion === '2.7.0' && off.starts().length === 0, 'with the service off nobody asks the program, until somebody would offer the service', { before });
}

{
  // OpenCode 2 is installed while a service of version 1 runs, with a word of ours: it goes as soon as nobody uses it, and the program that stands there answers
  const reader = () => { const r = { n: 0, list: async () => { r.n++; return [{ id: 'ses_two', title: 'Of two', directory: '/w', updated: 1 }]; }, read: async () => null, fork: async () => null }; return r; };
  const run = async ({ mod = REAL, by = 'look', busy = () => false, two = reader() } = {}) => {
    const w = world('1.19.6', { mod, two, more: { inUse: busy, grownLookMs: by === 'clock' ? 60 : 3600e3 } }); await w.loc.ensure(); const pid = w.loc.state().pid, record = path.join(w.d, 'data', 'opencode-serve.json'), there = fs.existsSync(record);
    put(w.file, 'opencode v2.7.0'); const facts = mod.createFacts(w.loc, { two, log: { log() { }, warn() { }, error() { } } }); if (by === 'look') await w.loc.lookVersion();
    const runs = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
    return { w, pid, runs, there, facts, record, two };
  };
  const over = async (x) => { await until(() => !x.runs(), 4000).catch(() => { }); const s = x.w.loc.state(); return { runs: x.runs(), ready: s.ready, stands: s.otherStands, stopped: s.stopped, crashes: s.crashes, error: s.lastError, record: fs.existsSync(x.record), list: (await x.facts.discover({ budgetMs: 2000 })).map((r) => r.backendSessionId), starts: x.w.starts().length }; };
  const [a, c] = await Promise.all([run(), run({ by: 'clock' })]), ends = await Promise.all([over(a), over(c)]), WANT = { runs: false, ready: false, stands: true, stopped: false, crashes: 0, error: null, record: false, list: ['ses_two'], starts: 1 };
  ok(a.there && ends.every((e) => same(e, WANT)), 'OpenCode 2 is installed under a service of version 1 that nobody uses: it ends, no crash and no word of an error is left, and the next list is the new program\'s; as somebody looks at the service, and by the clock where nobody does', ends);
  let used = true; const u = await run({ busy: () => used, by: 'clock' }); await until(() => u.w.said.some((s) => s.outgrown)); await sleep(200); const held = [u.runs(), u.w.loc.state().ready, u.w.loc.state().outgrown]; used = false; const then = await over(u);
  ok(same(held, [true, true, true]) && same(then, WANT), 'while a terminal or a turn runs in it, it stays and its card can say so; behind that it goes', { held, then });
  const [kept, r] = await Promise.all([run({ two: null, by: 'clock' }), run({ mod: redOf('outgrown', '    if (v) letGoOutgrown().catch(() => { });\n', '') })]); await sleep(300); const stay = [kept, r].map((x) => [x.runs(), x.w.loc.state().ready, x.w.loc.state().outgrown]);
  ok(same(stay[0], [true, true, false]) && same(stay[1], [true, true, true]), 'where nothing else would answer for the ended conversations it stays. RED (nobody lets it go): it answers on, though another program stands there', stay);
  for (const x of [kept, r]) { x.w.loc.stop({ killRecorded: true }); await until(() => !x.runs()); }
}

/** a service of version 1 that a release before the word started, and which a run of VibeSpace meets where the program is version 2 by now */
const older = async (w, now = 'opencode v2.7.0') => {
  const port = await freePort(), c = spawn(process.execPath, [w.file, 'serve', '--port', String(port)], { env: w.env, stdio: 'ignore' }); w.gone = null; c.once('exit', (_c, sig) => { w.gone = sig || 'by itself'; }); w.oldEnds = () => c.kill('SIGTERM');
  await until(() => fetch(`http://127.0.0.1:${port}/global/health`).then((r) => r.ok, () => false));
  fs.writeFileSync(path.join(w.d, 'data', 'opencode-serve.json'), J({ port, pid: c.pid, start: PI.startToken(c.pid), bootId: PI.bootToken() || null, startedAt: Date.now(), cwd: path.join(w.d, 'data', 'opencode-serve', 'cwd') })); put(w.file, now); return port;
};
{
  const run = async (mod) => { const w = world('1.19.6', { mod }), port = await older(w); await w.loc.ensure(); await sleep(400); const s = w.loc.state(), first = w.said.findIndex((x) => x.ready); return { w, port, s, gone: w.gone, left: w.said.slice(first).some((x) => !x.ready) }; };
  const [a, r, f] = await Promise.all([run(REAL), run(redOf('ended', '!== true || !(await canFollow())) return null;', '!== true) return null;')), run(redOf('flaps', 'if (!replaceable() || !(await canFollow()) || await inUse(c))', 'if (!replaceable() || await inUse(c))'))]);
  ok(!a.gone && !a.left && a.s.ready && a.s.port === a.port && a.s.openBefore && !a.s.openAgain && a.s.otherVersion === '2.7.0' && a.w.logs.some((l) => /and stays: the program is version 2\.7\.0 by now/.test(l)) && r.gone === 'SIGTERM' && !r.s.ready && f.left, 'a service of version 1 from before the word is not ended for one that could not be started: it still answers for every ended conversation. RED (the version not asked before): ended, and nothing in its place; RED (not asked at the later look): dropped and met again at each look', { a: { gone: a.gone, left: a.left, s: a.s }, r: { gone: r.gone, ready: r.s.ready }, f: { left: f.left } });
  const by = await (async () => { const w = world('1.19.6', { two: { list: async () => [], read: async () => null, fork: async () => null } }); await older(w); await w.loc.ensure(); await until(() => w.gone); return { gone: w.gone, s: w.loc.state() }; })();
  ok(by.gone === 'SIGTERM' && by.s.otherStands && !by.s.ready, '…but where the program itself is asked for them it is ended: nobody on this machine reads them through it any more', by);
  put(a.w.file, '1.19.6'); const next = await until(() => { const s = a.w.loc.state(); return s.ready && s.port !== a.port ? s : null; }); ok(!!next && a.w.gone === 'SIGTERM', '…and once version 1 is put there again it is replaced as before', { next, gone: a.w.gone });
  for (const x of [a, f, r]) { x.w.loc.stop({ killRecorded: true }); if (!x.w.gone) x.w.oldEnds(); }
}
{
  // round 1030: a program that does not say just now what it is ends nothing
  const run = async (mod) => { const w = world('1.19.6', { mod }), port = await older(w, null); await w.loc.ensure(); const asks = w.asked(); await until(() => w.gone || w.asked() > asks + 1); const s = w.loc.state(); return { w, port, s, gone: w.gone }; };
  const [a, r] = await Promise.all([run(REAL), run(redOf('untold', 'return told && (!!two || !v);', 'return !!two || !v;'))]);
  ok(!a.gone && a.s.ready && a.s.port === a.port && a.s.openBefore && r.gone === 'SIGTERM', 'a program that does not say in time what it is leaves the older service standing: the next look asks again. RED (no word taken for version 1): ended on a guess', { a: { gone: a.gone, s: a.s }, r: r.gone });
  put(a.w.file, '1.19.6'); const next = await until(() => { const s = a.w.loc.state(); return s.ready && s.port !== a.port ? s : null; }); ok(!!next && a.w.gone === 'SIGTERM', '…and once it says version 1 the service is replaced as before', { next, gone: a.w.gone });
  for (const x of [a, r]) { x.w.loc.stop({ killRecorded: true }); if (!x.w.gone) x.w.oldEnds(); }
}
{
  const run = async (mod) => { const w = world('1.19.6', { mod }); await w.loc.ensure(); const word = path.join(w.d, 'data', 'opencode-serve.word'), was = w.loc.state(); fs.rmSync(word); fs.mkdirSync(word); put(w.file, 'opencode v2.7.0'); w.on = true;
    const B = mod.createServeLocator({ dataDir: path.join(w.d, 'data'), command: w.file, env: () => w.env, autostart: () => true, versionOf: (cmd) => mod.versionLineThere(cmd, w.env), execImpl, guardSampleMs: 0, log: { log() { }, warn() { }, error() { } } }), F = mod.createFacts(B, { log: { log() { }, warn() { }, error() { } } });
    await B.lookVersion(); await B.ensure(); const s = B.state(), out = { s, why: F.reasonUnavailable() }; put(w.file, '1.19.6'); await B.lookVersion(); put(w.file, 'opencode v2.7.0'); await B.lookVersion(); out.later = B.state().lastError; fs.rmdirSync(word); w.loc.stop({ killRecorded: true }); await until(() => { try { process.kill(was.pid, 0); return false; } catch { return true; } }); B.stop(); return out; };
  const [a, r, wiped] = await Promise.all([run(REAL), run(redOf('silent', "&& !(state.parked && state.parkedKind !== 'crash')", '')), run(redOf('wiped', 'if (!state.parked) state.lastError = null;', 'state.lastError = null;'))]);
  ok(a.s.parkedKind === 'blocked' && a.s.otherVersion === '2.7.0' && !a.s.otherStands && /could not be read \(EISDIR\)/.test(a.why) && r.why === SAYS, 'a service that stands and cannot be told keeps its own reason, though the program is version 2 by now. RED (the version before all the rest): nobody hears of it', { a, r: r.why });
  ok(/could not be read \(EISDIR\)/.test(a.later || '') && wiped.later === null, '…and its words, when the version is looked at after it. RED: wiped', { a: a.later, wiped: wiped.later });
}
{
  const run = async (mod) => { const w = world('opencode v2.7.0', { mod }), n = { on: 0, off: 0 }, F = mod.install({ dataDir: path.join(w.d, 'lane'), command: w.file, env: () => w.env, autostart: () => w.on, versionOf: (cmd) => mod.versionLineThere(cmd, w.env), execImpl, guardSampleMs: 0, bootTimeoutMs: 6000, stopOnExit: false, log: { log() { }, warn() { }, error() { } }, makeLane: () => ({ start() { n.on++; }, stop() { n.off++; }, kick() { }, state: () => ({ connected: false }) }) });
    const boot = { ...n }; await F.locator.ensure(); const two = { ...n }; put(w.file, '1.19.6'); await F.locator.ensure(); const one = { ...n }, pid = F.locator.state().pid; F.locator.stop({ killRecorded: true }); await until(() => { try { process.kill(pid, 0); return false; } catch { return true; } }); mod.uninstall(); return [boot, two, one]; };
  const [a, r] = await Promise.all([run(REAL), run(redOf('lane', '(wantsAutostart() && !(st && st.otherVersion))', 'wantsAutostart()'))]);
  ok(same(a, [{ on: 1, off: 0 }, { on: 1, off: 1 }, { on: 2, off: 1 }]) && same(r[1], { on: 1, off: 0 }), 'the lane that follows the service rests while the program is version 2, and goes on with version 1. RED: it waits for a service, and asks the program its version for ever', { a, r });
}

{
  // round 1030: the look of a paired machine is kept while the program's file is the same one
  const d = path.join(ROOT, 'kept'), file = path.join(d, 'opencode'), env = { PATH: `${path.join(d, 'none')}:${d}`, HOME: d }; fs.mkdirSync(d); const lay = (line) => { fs.writeFileSync(file, `#!/bin/sh\n# ${line}\n`, { mode: 0o755 }); said = line; }; let said = null, asks = 0, at = 0; const o = { now: () => at, ask: async () => { asks++; return said; } }, look = (cmd = 'opencode') => REAL.versionKeptThere(cmd, env, o);
  lay('1.19.6'); const first = [await look(), await look(), asks]; lay('opencode v2.7.0'); const second = [await look(), await look(), asks]; at += 10 * 60 * 1000; await look(); const late = asks; lay('mute'); said = null; const mute = [await look(), await look(), asks], gone = [await look('nowhere'), await look('nowhere'), asks];
  ok(same([first, second, late, mute, gone], [['1.19.6', '1.19.6', 1], ['opencode v2.7.0', 'opencode v2.7.0', 2], 3, [null, null, 5], [null, null, 7]]), 'a paired machine asks its program once a file, and after ten minutes again; no answer is not kept, nor what is found nowhere', { first, second, late, mute, gone });
  ok(read('src/agentd/agentd.js').includes('versionOf: (cmd) => oc.versionKeptThere(cmd, process.env),'), '…and its device agent asks that way');
}

console.log('③ the acts that need it');
{
  const w = world('opencode v2.7.0'); await w.loc.ensure();
  const no = async (f) => { try { await f(); return 'no refusal'; } catch (e) { return [e.message, e.code, e.i18n]; } }, F = w.facts, each = await Promise.all([() => F.readConversation('ses_1'), () => F.forkSession('ses_1', {}), () => F.revertTo('ses_1', { messageID: 'm1' }), () => F.unrevert('ses_1', {}), () => F.readConfig({})].map(no));
  ok(same(await F.discover({}), []) && each.every((x) => same(x, [SAYS, 'unavailable', I18N])), 'the list is empty; an opening, a fork, a roll-back, its undoing and the rules are refused in the one sentence, with the page\'s key', each.find((x) => !same(x, [SAYS, 'unavailable', I18N])));
  ok(F.reasonUnavailable() === SAYS, 'the reason of all of them is that sentence, whether or not the service is on', F.reasonUnavailable()); w.on = false; ok(F.reasonUnavailable() === SAYS, '…so nobody is told to turn it on', F.reasonUnavailable());
  const CE = require('../src/server/cli-env.js');
  const store = (st, F2 = REAL) => { const f = F2.createFacts({ state: () => st }, { log: { log() { }, warn() { }, error() { } } }); return CE.storeFailureReason({ store: { serveState: () => st, unavailableReason: () => f.reasonUnavailable() } }); };
  ok(store({ ...w.loc.state(), parked: true, parkedKind: 'crash' }) === null && store({ installed: true, parked: true, parkedKind: 'crash', crashes: 5, autostart: true }).startsWith('OpenCode serve is parked after 5 crashes'), 'that is no broken store: no error on every page (a real park still is)');
}

{
  // the hub's own door for a history window, over the reader of an ended conversation
  const w = world('opencode v2.7.0'), reader = (s, id) => new REAL.OpencodeServeSessionMessages(s, id, { facts: w.facts }), opened = async (WSH) => { const page = hubOf(WSH, { reader })({ person: true }); page.say({ type: 'attach', sessionId: 'view-1', viewOnly: true, backend: 'opencode', backendSessionId: 'ses_1', cwd: w.d, name: 'Harbour' }); return framed(() => page.frames.find((x) => x.type === 'attached')); };
  const a = await opened(), r = await opened(M.load('src/ws-handler.js', anchored(read('src/ws-handler.js'), '...(refused ? { historyRefused: refused } : {})', '', 'unsaid'), 'unsaid'));
  const VW = read('src/lib/chat-view.js'), said = (msg) => { const out = []; new Function('t', 'i18nParams', `return { ${cut(VW, '_sayEmpty(msg) {', '\n  _sayHistoryNotLoaded(')} }`)((k, p = {}) => `t:${k.replace(/\{(\w+)\}/g, (m, x) => p[x] ?? m)}`, (i) => i.params)._sayEmpty.call({ _renderers: { appendSystem: (x) => out.push(x) } }, msg); return out; }, NONE = "t:No messages in this session's transcript yet.";
  ok(!!a && a.messages.length === 0 && same(a.historyRefused, { message: SAYS, i18n: I18N }) && same(said(a), ['t:' + SAYS]) && !!r && !r.historyRefused && same(said(r), [NONE]), 'an ended conversation opened from the list, or by a page that comes back, says in its window why it is empty, in the page\'s language. RED (the hub keeps it to its log): «no messages yet»', { a: a && a.historyRefused, said: a && said(a), red: r && said(r) });
  ok(same(said({ historyRefused: { message: 'OpenCode serve is unreachable' } }), ['OpenCode serve is unreachable']) && same(said({}), [NONE]), '…any other refusal as it came, one that is empty as ever');
  // both doors of the page, by their own lines: a list that holds VibeSpace's own cards alone is refused as well
  const SL = read('src/lib/session-lifecycle.js'), chat = (out) => ({ loadHistory: () => out.push('cards'), _sayEmpty: (m) => out.push(m.historyRefused ? 'why' : 'nothing yet'), _sayHistoryNotLoaded: () => out.push('not loaded'), _noteCopyStands() { }, _setReadOnly() { }, _renderers: { appendSystem: (x) => out.push(x) } });
  const doors = { back: (msg, src = VW) => { const out = []; new Function('msg', 't', cut(src, '      if (msg.messages?.length) this.loadHistory(msg.messages, msg.totalCount, false, { chatStatus: msg.chatStatus, ownCopy: msg.ownCopy });\n      if (', '\n    };')).call(chat(out), msg, (k) => k); return out; }, open: (msg, src = SL) => { const out = []; new Function('chatView', 'msg', 'tellFirstCard', 'openAt', `${cut(src, "        if (msg.messages?.length) {\n          chatView.loadHistory(", '        return true;')}`)(chat(out), msg, () => { }, null); return out; } };
  const no = { historyRefused: { message: 'x' } }, one = { messages: [{}] }, OVER = 'The session is no longer running.', SAVED = 'The session is no longer running — showing saved history.';
  ok(same([doors.back({ ...no, ...one }), doors.back(no), doors.back(one), doors.back({}), doors.back({ historyNotLoaded: 'x' })], [['cards', 'why', SAVED], ['why', OVER], ['cards', SAVED], ['nothing yet', SAVED], ['not loaded', SAVED]]), 'a page that comes back: the reason stands below the cards that are there, and no saved history is spoken of where none is shown', [doors.back({ ...no, ...one }), doors.back(no), doors.back({ historyNotLoaded: 'x' })]);
  ok(same([doors.open({ ...no, ...one }), doors.open(no), doors.open(one), doors.open({}), doors.open({ historyNotLoaded: 'x' })], [['cards', 'why'], ['why'], ['cards'], ['nothing yet'], ['not loaded']]), '…and one that is opened from the list', [doors.open({ ...no, ...one }), doors.open(no)]);
  ok(same(doors.back({ ...no, ...one }, anchored(VW, 'if ((!msg.messages?.length || msg.historyRefused) && !msg.historyNotLoaded) this._sayEmpty(msg);', 'if (!msg.messages?.length && !msg.historyNotLoaded) this._sayEmpty(msg);', 'cards-alone')), ['cards', SAVED]) && same(doors.open({ ...no, ...one }, anchored(SL, 'if (msg.messages?.length && msg.historyRefused && !msg.historyNotLoaded) chatView._sayEmpty(msg);', '', 'cards-alone-open')), ['cards']), 'RED: two browser cards and not a word of the conversation that could not be read');
}

{
  // round 1030: …and the window of another machine's conversation reads it THERE: this computer's program is not asked, whose word would be about the wrong one
  const w = world('opencode v2.7.0'), asked = [], card = { records: [], session: { id: 'ses_1', title: 'Harbour' } }, create = (answer) => require('../src/server/opencode-access.js').create({ hosts: { opencodeOp: async (host, op, params) => { asked.push([host, op, params.id]); return answer(); } }, facts: w.facts });
  const opened = async (mod) => { const page = hubOf(require('../src/ws-handler.js'), { reader: (s, id) => new mod.OpencodeServeSessionMessages(s, id, { facts: w.facts }) })({ person: true }); page.say({ type: 'attach', sessionId: 'view-1', viewOnly: true, backend: 'opencode', backendSessionId: 'ses_1', cwd: w.d, name: 'Harbour', host: 'host-1' }); return framed(() => page.frames.find((x) => x.type === 'attached')); };
  create(() => card); const a = await opened(REAL), first = asked.slice(); create(() => { throw new Error('that machine does not answer'); }); const no = await opened(REAL); REAL.setReaderThere(null); const none = await opened(REAL), r = await opened(redOf('here', "(this._session && this._session.host && this._session.host !== 'local') ? String(this._session.host) : null;", 'null;'));
  ok(!!a && !a.historyRefused && same(first, [['host-1', 'read', 'ses_1']]) && no.historyRefused.message === 'that machine does not answer' && /of another machine cannot be read here/.test(none.historyRefused.message) && !none.historyRefused.i18n && r.historyRefused.message === SAYS, 'an ended conversation of another machine is read on that machine, and its refusal is that machine\'s; without a way there the window says so. RED (the machine not looked at): it speaks of the OpenCode of this one', { a: a && a.historyRefused, first, no: no.historyRefused, none: none.historyRefused, red: r.historyRefused });
}

console.log('④ the plugin, ⑤ the page');
{
  const P = require('../src/plugins/opencode-serve.js'), w = world('opencode v2.7.0'), rec = { enabled: true, desiredUp: true };
  const v = P.create({ opts: { opencodeServe: { facts: () => w.facts, serveEnvOverride: () => null } }, peek: () => rec, rec: () => rec, save() { }, notify() { } });
  const fresh = [v.status().ownReader, (await v.statusAsync()).ownReader]; await w.loc.ensure(); const on = v.status();
  ok(same(fresh, [null, '2.7.0']) && on.starting === false && !on.running && on.reason === SAYS && !on.parked && w.starts().length === 0, 'its status says neither «starting» nor «parked», but why; asked anew by a person it looks at the program first, and starts nothing', { fresh, on });
  const dict = async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default, [ZH, JA] = [await dict('zh'), await dict('ja')]; ok(!!ZH[KEY] && !!JA[KEY] && ZH[KEY].includes('{version}') && JA[KEY].includes('{version}'), 'the sentence stands in the two other languages');
}

console.log('⑥ the routes');
{
  const src = read('src/routes/opencode.js'), fail = new Function('otherVersionIn', `${cut(src, 'function fail(res, e) {', '\nfunction notify')}\nreturn fail;`)(REAL.otherVersionIn), res = () => { const r = { status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
  const far = fail(res(), new Error(SAYS)), other = fail(res(), Object.assign(new Error('no such message'), { status: 404 }));
  ok(far.code === 503 && same(far.body, { error: SAYS, code: null, i18n: I18N }) && other.code === 404 && !('i18n' in other.body), 'a refusal that came from another machine as text alone reaches the page with its key; any other is what it was', { far, other });
  const SR = read('src/routes/sessions.js'), VW = read('src/lib/chat-view.js'); ok(/if \(i18n\) return res\.status\(502\)\.json\(\{ error: e\.message, code: e\.code \|\| 'transcript-error', i18n \}\);/.test(SR) && VW.includes('if (no && no.i18n && no.i18n.key) throw Object.assign(new Error(t(no.i18n.key, i18nParams(no.i18n)))'), 'an ended conversation that cannot be opened says it in its window, in the place of a number');
}

fs.rmSync(ROOT, { recursive: true, force: true });
report();
