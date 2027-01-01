#!/usr/bin/env node
// THE WORD OF THE OPENCODE BACKGROUND SERVICE (src/opencode-serve.js; its twin for a machine over ssh, data/bin/vibespace-opencode-op): the service that VibeSpace starts answers VibeSpace alone. The REAL locator starts a
// stand-in `opencode serve`, a server of its own that asks for the word its environment names, and each scene is judged by what somebody else on this machine is answered, by who was ended, and by what lies on the disk.
//   ① a start: the word, its file, the record  ② the next run of VibeSpace  ③ a person's own word  ④ a service of a release before: idle, in use, no birth  ⑤ a program that does not ask  ⑥ the file not read, or lost
//   ⑦ a terminal in the service  ⑧ the twin over ssh  ⑨ a paired machine's older agent. A red copy a rule. No real `opencode`, no network but the loopback.
// Run: node scripts/test-opencode-serve-word.mjs
import { anchored, freePort, scratch } from './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const REL = 'src/opencode-serve.js', REAL = require(path.join(REPO, REL)), SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), PI = require(path.join(REPO, 'src/proc-identity.js')), M = mutantCopies('oc-serve-word', REPO);
const redOf = (tag, ...edits) => M.load(REL, edits.reduce((s, [from, to]) => anchored(s, from, to, tag), SRC), tag);
const ROOT = scratch('oc-serve-word'); fs.mkdirSync(ROOT, { recursive: true });
const show = (x) => JSON.stringify(x), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (is, ms = 8000) => { for (const by = Date.now() + ms; Date.now() < by;) { const v = await is(); if (v) return v; await sleep(15); } return null; };

// the program: `starts` gets a line a start; the files `turn` and `shell` in its folder: a turn runs in it, a terminal stands in it; DEAF: it asks nobody for a word. It ends by itself once its folder is gone
const OC = path.join(ROOT, 'opencode');
fs.writeFileSync(OC, `#!/usr/bin/env node
const two = () => { try { return require('fs').readFileSync(process.env.OC_DIR + '/two', 'utf8'); } catch { return ''; } };   // (version 2 stands there by now)
if (process.argv[2] === '--version') { console.log(two() || '1.19.6'); process.exit(0); }
if (process.argv[2] === 'session') { if (!two() || process.argv[4] !== 'ses_new') { console.error('Session not found: ' + process.argv[4]); process.exit(1); } console.log(JSON.stringify({ info: { id: 'ses_new' }, messages: [{ type: 'user', id: 'm1', text: 'hello' }] })); process.exit(0); }
const fs = require('fs'), http = require('http'), E = process.env, D = E.OC_DIR, port = Number(process.argv[process.argv.indexOf('--port') + 1]);
const word = E.DEAF ? '' : E.OPENCODE_SERVER_PASSWORD || '', want = 'Basic ' + Buffer.from((E.OPENCODE_SERVER_USERNAME || 'opencode') + ':' + word).toString('base64'), has = (f) => fs.existsSync(D + '/' + f);
http.createServer((q, r) => { let b = ''; q.on('data', (x) => { b += x; }); q.on('end', () => {
  const say = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (word && q.headers.authorization !== want) return say({}, 401);
  const p = q.url.split('?')[0];
  if (p === '/global/health') return say({ healthy: true, version: '1.19.6' }); if (p === '/doc') return say({ paths: {} }); if (p === '/project/current') return say({ worktree: '/work/alpha' });
  if (p === '/session/status') return say(has('turn') ? { ses_1: { type: 'busy' } } : {});
  if (p === '/pty' && q.method === 'POST') { fs.appendFileSync(D + '/shells', b + '\\n'); return say({ id: 'pty_1' }); }
  if (p === '/pty') return say(has('shell') ? [{ id: 'pty_1', status: 'running' }] : []);
  if (p === '/session/ses_1/revert') { fs.writeFileSync(D + '/reverting', ''); return void setTimeout(() => say({ id: 'ses_1', revert: { messageID: 'm1' } }), 400); }
  if (p === '/session/ses_old') return say({ id: 'ses_old' }); if (p === '/session/ses_old/message') return say([]);
  say({}, 404); }); }).listen(port, '127.0.0.1', () => fs.appendFileSync(D + '/starts', JSON.stringify({ port, pid: process.pid, word: E.OPENCODE_SERVER_PASSWORD || '' }) + '\\n'));
setInterval(() => { if (!fs.existsSync(D)) process.exit(0); }, 100);
`, { mode: 0o755 });
const stranger = (port) => new Promise((done) => { const q = http.get({ host: '127.0.0.1', port, path: '/global/health' }, (r) => { r.resume(); done(r.statusCode); }); q.on('error', (e) => done(e.code)); });
const execImpl = (cmd, args, o, cb) => { try { fs.mkdirSync(path.join(o.cwd, '.git'), { recursive: true }); fs.writeFileSync(path.join(o.cwd, '.git', 'HEAD'), 'ref: refs/heads/main\n'); cb(null, '', ''); } catch (e) { cb(e); } };

let nth = 0;
/** one data folder, with the runs of VibeSpace that follow each other over it */
const world = (env = {}) => {
  const d = path.join(ROOT, `w${++nth}`), data = path.join(d, 'data'), text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } }; fs.mkdirSync(data, { recursive: true });
  const w = { d, data, env: { PATH: process.env.PATH, HOME: d, OC_DIR: d, ...env }, logs: [], starts: () => text('starts').split('\n').filter(Boolean).map((l) => JSON.parse(l)), shells: () => text('shells').split('\n').filter(Boolean).map((l) => JSON.parse(l)),
    record: () => { try { return JSON.parse(text('data/opencode-serve.json')); } catch { return null; } }, word: () => { try { return JSON.parse(text('data/opencode-serve.word')); } catch { return null; } }, mark: (f, on = true) => { if (on) fs.writeFileSync(path.join(d, f), ''); else fs.rmSync(path.join(d, f), { force: true }); },
    /** `leaves()`: that run of VibeSpace is over: it starts nothing any more */
    run: (mod = REAL, more = {}) => { let here = true; const loc = mod.createServeLocator({ autostart: () => here, dataDir: data, command: OC, env: () => w.env, execImpl, guardSampleMs: 0, backoffBaseMs: 20, maxCrashes: 2, bootTimeoutMs: 8000, killWaitMs: 4000, openLookMs: 60,
      log: { log: (l) => w.logs.push(String(l)), warn: (l) => w.logs.push(String(l)), error: (l) => w.logs.push(String(l)) }, ...more }); loc.leaves = () => { here = false; }; return loc; },
    /** …a service as the release before started it: no word, and a record that says nothing of one */
    before: async ({ birth = true, another = false } = {}) => {
      const port = await freePort(), c = spawn(process.execPath, [OC, 'serve', '--port', String(port), '--hostname', '127.0.0.1'], { env: w.env, stdio: 'ignore' }); c.once('exit', (_c, sig) => { w.gone = sig || 'by itself'; }); w.oldEnds = () => c.kill('SIGTERM');
      await until(() => w.starts().length > 0); const p = c.pid;
      fs.writeFileSync(path.join(data, 'opencode-serve.json'), show({ port, pid: p, ...(birth ? { start: another ? `${PI.startToken(p)}1` : PI.startToken(p), bootId: PI.bootToken() || null } : {}), startedAt: Date.now(), command: OC, cwd: path.join(data, 'opencode-serve', 'cwd') })); w.old = { port, pid: p }; return w.old;
    } };
  return w;
};
const seen = async (loc) => { const s = loc.state(); return { ready: s.ready, source: s.source, open: s.open, openBefore: s.openBefore, openAgain: s.openAgain, port: s.port, stranger: s.port ? await stranger(s.port) : null }; };

console.log('① a start, and ② the next run of VibeSpace');
const first = async (mod) => { const w = world(), A = w.run(mod); await A.ensure(); const a = await seen(A), rec = w.record(), kept = w.word(), st = kept ? fs.statSync(path.join(w.data, 'opencode-serve.word')).mode & 0o777 : null, given = w.starts()[0]?.word || '';
  A.leaves(); const B = w.run(mod); await B.ensure(); const b = await seen(B), starts = w.starts().length, told = [fs.readFileSync(path.join(w.data, 'opencode-serve.json'), 'utf8'), ...w.logs].join('\n');
  B.stop({ killRecorded: true }); await until(async () => (await stranger(a.port)) === 'ECONNREFUSED'); A.stop();
  return { a, b, starts, asks: rec?.asks, same: kept?.word === given && given.length, mode: st, told: !!given && told.includes(given), left: fs.readdirSync(w.data).filter((f) => /^opencode-serve\.(json|word)/.test(f)), end: await stranger(a.port) }; };
const [f, g, noWord, notKept] = await Promise.all([first(REAL), first(REAL), first(redOf('no-word', ['[OWN_WORD.names[0]]: word, ...(own', '...(own'])), first(redOf('not-kept', ['}, own ? null : { port, pid: child.pid || null, start: state.start, word });', '});']))]);
ok(f.a.ready && f.a.stranger === 401 && !f.a.open && noWord.a.ready && noWord.a.stranger === 200 && noWord.a.open, `the service answers VibeSpace, and nobody else on this machine: a stranger is told ${f.a.stranger}; RED (its environment as it was): ${noWord.a.stranger}, and the card is told so`, show({ a: f.a, red: noWord.a }));
ok(f.same >= 43 && g.same >= 43 && f.asks === 'ours' && f.mode === 0o600, `its word is ${f.same} characters long, in a file of its own beside the record, which this user alone reads`, show({ same: f.same, mode: f.mode, asks: f.asks }));
ok(!f.told && !g.told, 'the word stands neither in the record nor in a line of the journal');
ok(f.b.ready && f.b.source === 'reused' && f.b.port === f.a.port && f.starts === 1 && notKept.starts === 2, 'the next run of VibeSpace goes on with that service by its word; RED (the word not kept): it ends it and starts another', show({ b: f.b, starts: f.starts, red: notKept.starts }));
ok(!f.left.length && f.end === 'ECONNREFUSED', 'turned off, the service, its record and its word are gone', show({ left: f.left, end: f.end }));

console.log('③ a word that a person set');
const theirs = async (env, mod = REAL) => { const w = world(env), A = w.run(mod); await A.ensure(); const a = await seen(A); A.leaves(); const B = w.run(mod); await B.ensure(); const b = await seen(B), out = { a, b, given: w.starts()[0]?.word, starts: w.starts().length, asks: w.record()?.asks, file: !!w.word() }; B.stop({ killRecorded: true }); A.stop(); return out; };
const [p1, p2] = await Promise.all([theirs({ OPENCODE_SERVER_PASSWORD: 'theirs-1', OPENCODE_SERVER_USERNAME: 'me' }), theirs({ OPENCODE_PASSWORD: 'theirs-2' })]);
ok(p1.given === 'theirs-1' && p1.a.ready && p1.a.stranger === 401 && p1.b.source === 'reused' && p1.starts === 1 && p1.asks === 'person' && !p1.file, "a person's own word stands, with the person's user name, and is written down nowhere", show(p1));
ok(p2.given === 'theirs-2' && p2.a.ready && p2.b.source === 'reused' && !p2.file, '…by its other name too', show(p2));

console.log('④ a service of a release before');
const older = async (o, mod = REAL) => { const w = world(); if (o.busy) w.mark(o.busy); const old = await w.before(o); const A = w.run(mod); await A.ensure(); const a = await seen(A), kept = !w.gone; let after = null;
  if (o.busy) { await sleep(400); const still = !w.gone; w.mark(o.busy, false); await until(async () => { const s = await seen(A); return s.ready && s.port !== old.port ? s : null; }); after = { still, ...await seen(A) }; }
  if (o.birth === false) await sleep(400);
  const out = { a, kept, after, old: old.port, gone: !!w.gone, signalled: w.gone === 'SIGTERM' }; A.stop({ killRecorded: true }); if (!w.gone) w.oldEnds(); return out; };
const [idle, turn, shell, born, turnRed] = await Promise.all([older({}), older({ busy: 'turn' }), older({ busy: 'shell' }), older({ birth: false }), older({ busy: 'turn' }, redOf('ended-in-use', ["some((s) => s && s.type && s.type !== 'idle') ||", 'some(() => false) ||']))]);
ok(idle.a.ready && idle.a.source === 'spawned' && idle.a.stranger === 401 && idle.gone && idle.signalled, 'one that nobody uses is ended, by its number and its start, and one with a word begins', show(idle));
ok(turn.a.port === turn.old && turn.a.openBefore && turn.a.openAgain && turn.kept && turn.after?.still && turn.after.stranger === 401 && turn.after.port !== turn.old && turnRed.a.port !== turnRed.old, 'one in which a turn runs is gone on with, and the card says so; it is looked at again, and replaced once the turn is over. RED (the turn not looked at): cut', show({ turn, turnRed }));
ok(shell.a.port === shell.old && shell.kept && shell.after?.still && shell.after.stranger === 401, '…and one in which a terminal stands', show(shell));
ok(born.a.port === born.old && born.a.openBefore && !born.a.openAgain && !born.gone && !born.signalled, 'one whose record names no start is never signalled: it stays, and the card says so', show(born));
// 主开发 r19483: …nor is one looked at for ever that could not be replaced: a record that names another process; and while the switch is off nothing is started anew
const looks = async (o, mod = REAL, more = {}) => { const w = world(), said = [], old = await w.before(o), A = w.run(mod, { onState: (s) => said.push(s.ready), ...more }); await A.ensure(); await sleep(400); const s = await seen(A), out = { s, old: old.port, gone: !!w.gone, dropped: said.slice(said.indexOf(true)).includes(false), lines: w.logs.filter((l) => /answers without a word/.test(l)).length, says: w.logs.some((l) => /nothing starts it anew by itself/.test(l)) }; A.stop(); w.oldEnds(); return out; };
const [wrong, wrongRed, offs] = await Promise.all([looks({ another: true }), looks({ another: true }, redOf('for-ever', ['state.again = replaceable(); if (!state.again) return;', 'state.again = !!state.client && state.open === true && !!state.before && !!state.start; if (!state.again) return;'], ['if (!replaceable() || ', 'if ('])), looks({}, REAL, { autostart: () => false })]);
ok(wrong.s.port === wrong.old && !wrong.gone && !wrong.dropped && wrong.lines === 1 && wrong.says && !wrong.s.openAgain && wrongRed.dropped && wrongRed.lines > 1, 'one whose record names another process is taken once and stays: it is not dropped and taken again at each look. RED (the look asks nothing first): for ever', show({ wrong, wrongRed }));
ok(offs.s.ready && offs.s.openBefore && !offs.s.openAgain && offs.says && !offs.gone, 'while the switch is off, one that runs is used and not said to be started anew', show(offs));
const midway = async (mod = REAL) => { const w = world(); w.mark('turn'); await w.before(); let F = null; const A = w.run(mod, { inUse: () => !!F?.opening() }); F = mod.createFacts(A, { log: { warn() { }, log() { }, error() { } } }); await A.ensure(); const back = F.revertTo('ses_1', { messageID: 'm1' }).then((r) => r.revert.messageID, (e) => `lost: ${e.message}`); await until(() => fs.existsSync(path.join(w.d, 'reverting'))); w.mark('turn', false); const got = await back; const after = await until(() => { const s = A.state(); return s.ready && s.port !== w.old.port; }); A.stop({ killRecorded: true }); if (!w.gone) w.oldEnds(); return { got, after: !!after }; };
const [mid, midRed] = await Promise.all([midway(), midway(redOf('cut-midway', [' || live.acts > 0', '']))]);
ok(mid.got === 'm1' && mid.after && /^lost/.test(midRed.got), 'a roll-back on its way is not cut by the change to the new service, which comes after it. RED: lost', show({ mid, midRed }));

console.log('⑤ a program that does not ask, ⑥ the file');
const deaf = await (async () => { const w = world({ DEAF: '1' }), A = w.run(); await A.ensure(); await sleep(300); const out = { a: await seen(A), starts: w.starts().length, said: w.logs.filter((l) => /answers without a word/.test(l)).length }; A.stop(); return out; })();
ok(deaf.a.ready && deaf.a.open && !deaf.a.openBefore && deaf.starts === 1 && deaf.said === 1, 'a program that answers all the same is asked once without the word: the card and one line of the journal say so, and it is not started over and over', show(deaf));
const file = async (how) => { const w = world(), A = w.run(); await A.ensure(); const was = A.state().port, wp = path.join(w.data, 'opencode-serve.word'); if (how === 'lost') fs.rmSync(wp); else { fs.rmSync(wp); fs.mkdirSync(wp); }
  A.leaves(); const B = w.run(); await B.ensure(); const s = B.state(), out = { ...await seen(B), was, there: await stranger(was), parked: s.parkedKind, why: s.lastError || '' }; if (how !== 'lost') { fs.rmdirSync(wp); } B.stop({ killRecorded: true }); A.stop(); return out; };
const [lost, unread] = await Promise.all([file('lost'), file('unread')]);
ok(unread.parked === 'blocked' && unread.there === 401 && !unread.ready && /could not be read \(EISDIR\): it is left running/.test(unread.why), 'a word that cannot be read just now ends nobody: the service is left running, and read again later', show(unread));
ok(lost.ready && lost.source === 'spawned' && lost.port !== lost.was && lost.there === 'ECONNREFUSED', 'one whose word is gone answers nobody any more: it is ended, and another begins', show(lost));

// 主开发 r19483: what the person is told of one that answers everybody
const text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a.slice(0, 50)); return s.slice(i, j); };
const line = new Function('p', 'running', 't', 'document', `let fact = null; if (0) { } ${between(text('src/lib/plugins-ui.js'), 'else if (running && p.open) fact = ', '\n')}\nreturn fact && fact.textContent;`), says = (p) => line({ open: true, ...p }, true, (k) => k, { createElement: () => ({}) });
ok(/It is started again with one as soon as nobody uses it\.$/.test(says({ openBefore: true, openAgain: true })) && /VibeSpace does not start it again by itself\. Stop it, or turn the switch off and on\.$/.test(says({ openBefore: true, openAgain: false })) && /Update OpenCode\.$/.test(says({})), 'the card says whether it is started anew by itself, or what the person can do');
const key = new Function('reason', 'st', between(text('src/server/cli-env.js'), 'const key = `${reason', ';   //') + '; return key;'), up = { ready: true, parkedKind: null };
ok(key('', { ...up, open: false }) !== key('', { ...up, open: true }) && key('', { ...up, open: true }) !== key('', { ...up, open: true, openAgain: true }) && key('', up) === key('', { ...up }) && /msg\.type === 'harness-store-updated'\) follow\(\);/.test(text('src/lib/plugins-ui.js')), 'a page that is open hears of it when it is learnt, behind the word that the service is up');

console.log('⑦ a terminal in the service');
const terminal = async (env, mod = REAL) => { const w = world(env), A = w.run(mod), facts = mod.createFacts(A, { log: { warn() { }, log() { }, error() { } } }); await A.ensure(); await facts.openPty({ cwd: w.d }); const sent = w.shells()[0]?.env || {}; A.stop(); return sent; };
const [t1, t2] = await Promise.all([terminal({}), terminal({ OPENCODE_SERVER_PASSWORD: 'theirs-1' })]);
ok(t1.OPENCODE_SERVER_PASSWORD === '' && !('OPENCODE_SERVER_PASSWORD' in t2), "the shell of a terminal is a person's: the word of the service is not handed on to it, a word of the person's own is", show({ t1, t2 }));

console.log('⑧ the twin over ssh');
const OP = 'data/bin/vibespace-opencode-op', op = (w, ask = { op: 'state', params: {} }, file = path.join(REPO, OP)) => new Promise((done) => { const c = spawn(process.execPath, [file], { env: { ...w.env, HOME: w.d, OPENCODE_CMD: OC }, stdio: ['pipe', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (x) => { out += x; }); c.on('close', () => { try { done(JSON.parse(out)); } catch { done({ out }); } }); c.stdin.end(show(ask)); });
const twin = async (o = {}) => { const w = world(), base = path.join(w.d, '.vibespace'), recOf = () => JSON.parse(fs.readFileSync(path.join(base, 'opencode-serve.json'), 'utf8')); fs.mkdirSync(base);
  if (o.before) { if (o.busy) w.mark('turn'); await w.before(); const r = w.record(); if (!o.agents) delete r.command; fs.writeFileSync(path.join(base, 'opencode-serve.json'), show(r)); }
  const a = await op(w), b = await op(w), rec = recOf(), wp = path.join(base, 'opencode-serve.word'), out = { a: a.result?.port, b: b.result?.port, err: a.error || b.error, old: w.old?.port, gone: !!w.gone, stranger: await stranger(rec.port), asks: rec.asks, mode: fs.existsSync(wp) ? fs.statSync(wp).mode & 0o777 : null, said: show([a, b]).includes(w.starts().at(-1)?.word || '-') };
  PI.signalIdentity(PI.identityFromToken(rec.pid, rec.start, rec.bootId), 'SIGTERM', { what: 'the stand-in service', say: () => { } }); return out; };
const [s1, s2, s3, s4] = await Promise.all([twin(), twin({ before: true }), twin({ before: true, busy: true }), twin({ before: true, agents: true })]);
ok(s1.a > 0 && s1.a === s1.b && s1.stranger === 401 && s1.asks === 'ours' && s1.mode === 0o600 && !s1.said, 'over ssh the same: a word at the start, its file, and the next ask goes on with it', show(s1));
ok(s2.gone && s2.a !== s2.old && s2.a === s2.b && s2.stranger === 401, '…one of a release before that nobody uses is ended, and one with a word begins', show(s2));
ok(!s3.gone && s3.a === s3.old && !s4.gone && s4.a === s4.old, "…one in use stays, and so does one that this machine's agent runs: that agent would start it again", show({ s3, s4 }));

// version 2 is installed there while a service of version 1 that we started, with its word, still runs (the join of 2.369.469)
const grown = async ({ busy = false, file } = {}) => { const w = world(), open = (id) => op(w, { op: 'read', params: { id } }, file), says = (r) => (r.ok ? (r.result.exported ? 'by the program' : 'by the service') : r.error), rec = () => { try { return JSON.parse(fs.readFileSync(path.join(w.d, '.vibespace', 'opencode-serve.json'), 'utf8')); } catch { return null; } }; fs.mkdirSync(path.join(w.d, '.vibespace'));
  const before = says(await open('ses_old')), r = rec(), runs = () => { try { process.kill(r.pid, 0); return true; } catch { return false; } }; if (busy) w.mark('turn'); fs.writeFileSync(path.join(w.d, 'two'), 'opencode v2.7.0');
  const fresh = says(await open('ses_new')), stands = runs(), old = busy ? says(await open('ses_old')) : null, none = says(await open('ses_none')); w.mark('turn', false); const then = says(await open('ses_new')), out = { before, fresh, stands, old, none, then, left: runs(), record: !!rec(), word: fs.existsSync(path.join(w.d, '.vibespace', 'opencode-serve.word')), starts: w.starts().length };
  if (runs()) PI.signalIdentity(PI.identityFromToken(r.pid, r.start, r.bootId), 'SIGTERM', { what: 'the stand-in service', say: () => { } }); return out; };
const stays = M.write(OP, anchored(text(OP), 'GROWN = !!rec && opens && !!otherVersion(await versionLineThere());', 'GROWN = false;', 'not-asked'), 'not-asked'), [g1, g2, g3] = await Promise.all([grown(), grown({ busy: true }), grown({ file: stays })]);
ok(show(g1) === show({ before: 'by the service', fresh: 'by the program', stands: false, old: null, none: 'Session not found: ses_none', then: 'by the program', left: false, record: false, word: false, starts: 1 }), 'over ssh, OpenCode 2 installed under a service of version 1 that nobody uses: the first opening ends it, and the program that stands there answers', show(g1));
ok(show(g2) === show({ before: 'by the service', fresh: 'by the program', stands: true, old: 'by the service', none: 'Session not found: ses_none', then: 'by the program', left: false, record: false, word: false, starts: 1 }), '…one in which a turn runs stays and answers for what it has, the program for the rest; once the turn is over it goes', show(g2));
ok(/HTTP 404/.test(g3.fresh) && g3.stands && /HTTP 404/.test(g3.then) && g3.left, 'RED (the program not asked what it is): every opening of a conversation of version 2 is refused by the old service, which runs on', show(g3));

console.log("⑨ a paired machine's older agent");
const { HostManager } = require(path.join(REPO, 'src/hosts.js')), caps = { now: ['opencode-serve'] };
const hub = Object.assign(Object.create(HostManager.prototype), { _serveOpen: new Set(), get: () => ({ id: 'm', transport: 'dial' }), connectedDevice: () => ({ helloInfo: () => ({ capabilities: caps.now }) }), deviceBounded: async () => ({ helloInfo: () => ({ capabilities: caps.now }), opencodeServe: async () => ({ ready: true }) }) });
const t0 = hub._serveOpenThere('m'); await hub.opencodeOp('m', 'state'); const t3 = hub._serveOpenThere('m'); caps.now = ['opencode-serve', 'opencode-serve-word']; const t4 = hub._serveOpenThere('m'); await hub.opencodeOp('m', 'state'); const t5 = hub._serveOpenThere('m');
ok(!t0 && t3 && !t4 && !t5, "the machine's row says it while an agent of a release before runs the service there, and no more once that agent is updated", show({ t0, t3, t4, t5 }));

fs.rmSync(ROOT, { recursive: true, force: true });
report();
