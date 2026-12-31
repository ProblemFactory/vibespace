#!/usr/bin/env node
// A TERMINAL IS STARTED IN THE WORDS OF THE VERSION THAT STANDS THERE (主开发 r19497, r19504): OpenCode 2 has no `--model` for its window and shares one background server between all windows of an account, so each terminal of ours gets a server of its own and
// takes a picked model from its environment. The version is asked of the very program that is about to start: on this machine by the hub (src/server/program-version.js), on another one by its own shell (src/remote-shell.js headThere).
//   ① its number, wherever it stands in its line, PURE · ② the two lines of the adapter · ③ the one look: kept for a page, anew for a start · ④ a whole start, through the real create · ⑤ on another machine, by a real `sh`, and through the real create over ssh and to a paired machine
//   ⑥ a Resume is handed the model saved with it, or none · ⑦ THE FOLDER IS NO PART OF THE ASK's START (round 1023): a storage that does not answer holds nobody, by the hub's real starter; no answer in time is what this very
//   file said last, else the older one's words · ⑧ a piece of config of the person's own in the hub's environment goes to the start's environment and nowhere else
// Stand-in programs of this suite's own (four lines of sh each); no real agent, no network. A red copy for each rule.
// Run: node scripts/test-terminal-by-version.mjs
import { anchored, scratch, scratchHome } from './scratch.mjs';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { runWorld } from './live-run-world.mjs';
import { firstRecordWorld } from './lib/first-record-world.mjs';
import { noProcessPid } from './lib/no-process.mjs';

const log = console.log.bind(console), { ok, report } = checker({ log, err: console.error.bind(console) });
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), M = mutantCopies('terminal-by-version', REPO);
process.env.HOME = scratchHome('byver-home');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const dir = scratch('by-version'); fs.mkdirSync(dir, { recursive: true });
const VAR = 'OPENCODE_CONFIG_CONTENT', OLD = '1.19.6', NEW = 'opencode v2.7.0';
/** a program that says `line` of itself (its file is another one with each line) and else prints its words, the piece of config it was given and the names VibeSpace wrote */
const program = (file, line, head = '#!/bin/sh') => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${head}\nif [ "$1" = --version ]; then echo asked >> '${file}.asked'; ${line === null ? 'exit 3' : `echo '${line}'`}; exit 0; fi\nfor w in "$@"; do printf '<%s>' "$w"; done; printf '|%s|%s' "$${VAR}" "$VIBESPACE_HANDED"\n`, { mode: 0o755 }); return file; };
const asked = (file) => { try { return fs.readFileSync(file + '.asked', 'utf8').split('\n').length - 1; } catch { return 0; } };

log('— ① THE NUMBER, WHEREVER IT STANDS');
{
  const C = require('../src/cli-copies.js'), at = (l) => C.olderThan(l, '2.0.0');
  ok(same([OLD, '1.99.99', 'v1.0.0', 'opencode 1.19.6 (x)'].map(at), [true, true, true, true]) && same([NEW, '2.0.0', 'v2.0.1-beta.3', '10.0.0'].map(at), [false, false, false, false]), 'older and newer are told by the first three numbers, compared as numbers, with a name or a «v» before them or none');
  ok(same([null, '', 'local', '0.0.0-dev-202612290000'].map(at), [null, null, null, null]), 'one that names no version, and 0.0.0, somebody\'s own build, is not known');
}

log('— ② THE TWO LINES');
const REG = require('../src/adapters/index.js').createAdapterRegistry, regOf = (cmd) => REG({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', acpWrapper: '/w/acp.js', ptyWrapper: '/w/pty.js', acpCommands: { opencode: cmd, antigravity: '/opt/bin/agy' }, buffersDir: '/b' });
const spec = (o, id = 'opencode') => regOf('/opt/bin/opencode').get(id).buildSessionArgs({ cwd: dir, mode: 'terminal', ...o });
{
  const s = spec({ model: 'p/one', resumeId: 'ses_1', extraArgs: ['--agent', 'plan'], initialPrompt: 'go on' }), bare = spec({}), typed = [['--server', 'http://127.0.0.1:1'], ['--server=http://127.0.0.1:1'], ['--standalone']].map((x) => spec({ extraArgs: x }).from.args);
  ok(same(s.args, ['--model', 'p/one', '--session', 'ses_1', '--agent', 'plan', '--prompt', 'go on']) && same(s.from.head, ['--model', 'p/one']) && s.args.slice(0, 2).join() === s.from.head.join(), 'version 1: the model by its flag, first of all; the first message by its own flag, for a bare word is the folder to this program', s);
  ok(s.from.since === '2.0.0' && same(s.from.args, ['--standalone']) && same(s.from.env.map((e) => [e.name, e.value]), [[VAR, '{"model":"p/one"}']]) && same(bare.from, { since: '2.0.0', head: [], args: ['--standalone'], env: [] }), 'from version 2 on: a server of its own, and the model in its environment; nothing there where none was picked', { from: s.from, bare: bare.from });
  ok(typed.every((x) => same(x, [])), 'where the person typed which server it joins, ours is not put beside it', typed);
  const over = s.from.env[0].over; ok(over('{"theme":"x","model":"p/two"}') === '{"theme":"x","model":"p/one"}' && over('{ // mine\n "theme": "x" }') === null && over('[1]') === null, 'over a piece of config that stands there the model is laid and its other words stay; one that cannot be read is not touched');
  ok(!('from' in spec({ model: 'm' }, 'antigravity')) && !('from' in regOf('/x').get('opencode').buildSessionArgs({ mode: 'chat', cwd: dir })), 'no other program\'s terminal has a second line, nor has a chat');
}

log('— ③ KEPT FOR A PAGE, ASKED ANEW FOR A START');
const PV_REL = 'src/server/program-version.js', PV = require('../' + PV_REL), CU = require('../src/server/cli-update.js');
const reached = [];   // what each ask hands to whoever starts it
const via = (cmd, args, o = {}) => new Promise((done) => { reached.push({ cmd, args, o }); const { envAdd = {}, cwd = '' } = o; execFile(cmd, args, { env: { PATH: '/usr/bin:/bin', ...envAdd }, timeout: 20000, ...(cwd ? { cwd } : {}) }, (err, stdout) => done({ err, stdout })); });
const lookOf = (mod = PV, o = {}) => mod.create({ ask: (id, p, x) => CU.versionLineOf(id, p, { ...x, env: {}, via }), hubPath: () => '/usr/bin:/bin', ...o });
{
  const f = program(path.join(dir, 'a', 'opencode'), OLD), L = lookOf(), two = await Promise.all([L.lineOf('opencode', f), L.lineOf('opencode', f)]), third = await L.lineOf('opencode', f), n = asked(f);
  program(f, NEW + ' '); const after = await L.lineOf('opencode', f), link = path.join(dir, 'a', 'link'); fs.symlinkSync(f, link); const byLink = await L.lineOf('opencode', link);
  ok(same(two, [OLD, OLD]) && third === OLD && n === 1 && after === NEW && asked(f) === 3 && byLink === NEW, 'two askers at once share one ask, and the next one is answered from it; another file at that path is asked anew', { two, third, n, after, all: asked(f) });
  const g = program(path.join(dir, 'b', 'opencode'), null), first = await L.lineOf('opencode', g), again = await L.lineOf('opencode', g); ok(first === null && again === null && asked(g) === 2, 'an answer that did not come is not kept', { first, again, n: asked(g) });
  const beside = path.join(dir, 'c'), h = program(path.join(beside, 'opencode'), OLD, '#!/usr/bin/env byver-beside'); fs.writeFileSync(path.join(beside, 'byver-beside'), '#!/bin/sh\nexec /bin/sh "$@"\n', { mode: 0o755 });
  let clock = 1e6; const K = lookOf(PV, { now: () => clock }), i = program(path.join(dir, 'k', 'opencode'), OLD); await K.lineOf('opencode', i); clock += 9 * 60e3; await K.lineOf('opencode', i); const young = asked(i); clock += 2 * 60e3; await K.lineOf('opencode', i); ok(young === 1 && asked(i) === 2, 'what is kept is kept for ten minutes at the most', { young, all: asked(i) });
  const pr = program(path.join(dir, 'p', 'opencode'), OLD), kl = lookOf(); await kl.lineOf('opencode', pr); const held = asked(pr); await kl.lineOf('opencode', pr, { fresh: true }); ok(held === 1 && asked(pr) === 2, 'a person who asks to look again is not given what is kept', { held, n: asked(pr) });
  // a shim: one file that leads to another program, by the folder it is called in; a wrapper that says something first
  const old = path.join(dir, 'p-old'), fresh = path.join(dir, 'p-new'), shim = path.join(dir, 's', 'opencode'); for (const d of [old, fresh, path.dirname(shim)]) fs.mkdirSync(d); fs.writeFileSync(path.join(old, 'at'), OLD); fs.writeFileSync(path.join(fresh, 'at'), NEW);
  fs.writeFileSync(shim, '#!/bin/sh\necho "a wrapper of somebody"\ncat ./at\n', { mode: 0o755 }); const F = spec({ model: 'p/one' }), words = async (cwd) => (await L.terminalWords({ id: 'opencode', cmd: shim, from: F.from, args: F.args, cwd })).args.join(' ');
  const KEPT = M.load(PV_REL, anchored(read(PV_REL), 'const asked = Promise.resolve().then(() => ask(id, cmd, { PATH: pathOf(cmd, PATH), cwd, numbered: true, late: () => { late = true; } })).catch(() => null);', 'const asked = lineOf(id, cmd, { PATH });', 'the kept answer is taken'), 'kept-at-a-start'), Lred = lookOf(KEPT, { ask: (id, p, x) => CU.versionLineOf(id, p, { ...x, cwd: old, numbered: true, env: {}, via }) }), redOf = async (cwd) => (await Lred.terminalWords({ id: 'opencode', cmd: shim, from: F.from, args: F.args, cwd })).args.join(' ');
  const there = [await words(old), await words(fresh)]; fs.writeFileSync(path.join(old, 'at'), NEW); there.push(await words(old)); fs.writeFileSync(path.join(old, 'at'), OLD); const stale = [await redOf(old)]; fs.writeFileSync(path.join(old, 'at'), NEW); stale.push(await redOf(old));
  ok(same(there, ['--model p/one', '--standalone', '--standalone']) && same(stale, ['--model p/one', '--model p/one']), 'a start asks anew, in the folder it starts in, and past what a wrapper says first: a shim that leads elsewhere there, or since a minute ago, is met (RED, the kept answer taken: the old words on the new program)', { there, stale });
  const RED = M.load(PV_REL, anchored(read(PV_REL), "[...(p.includes('/') ? [path.dirname(p)] : []), PATH || hubPath()]", '[PATH || hubPath()]', 'its own folder is not searched'), 'own-folder');
  const own = await L.lineOf('opencode', h), red = await lookOf(RED).lineOf('opencode', h); ok(own === OLD && red === null, 'a program that is a script for the interpreter beside it answers, though the hub\'s own path has none (RED, its folder not searched: not known)', { own, red });
}

log('— ④ A WHOLE START ON THIS MACHINE, THROUGH THE REAL CREATE');
const W = runWorld('byver'), WC_REL = 'src/ws-create.js', here = path.join(dir, 'here', 'opencode'), CS = require('../src/server/child-starter.js');
CS.setChildStarter({ run: (cmd, args, { envAdd } = {}) => via(cmd, args, { envAdd }).then((r) => ({ code: r.err ? 1 : 0, stdout: r.stdout })) }); process.env.OPENCODE_CMD = here;   // (the suites' belt: the one stand-in that may run)
const DEF = { harnessDeclares: (b, k) => k === 'defaultModel', harnessSetting: (b, k) => (k === 'defaultModel' ? 'p/ours' : undefined) };
const start = async (line, o = {}, mod) => { program(here, line); const r = await W.creator(new Map(), mod, { ...DEF, adapterRegistry: regOf(here), ...(o.over || {}) }).create({ type: 'create', backend: 'opencode', mode: 'terminal', cwd: W.CWD, reqId: 'r1', sessionName: 'one', accountId: 'subscription', ...o.frame });
  const a = (r.sp && r.sp.args) || [], i = a.lastIndexOf(here); return { args: i < 0 ? null : a.slice(i + 1), content: ((r.sp && r.sp.env) || {})[VAR] || null, model: ((r.sp && r.sp.env) || {}).ACP_WEBUI_MODEL ?? null, errs: r.errs }; };
{
  const one = { frame: { model: 'p/one', extraArgs: '--agent plan' } }, UNASKED = M.load(WC_REL, anchored(read(WC_REL), 'if (sessionSpec.from && !session.host) {', 'if (false) {', 'its version is not asked'), 'unasked');
  const v1 = await start(OLD, one), v2 = await start(NEW, one), red = await start(NEW, one, UNASKED), none = await start(null, one), plain = await start(NEW);
  ok(same(v1.args, ['--model', 'p/one', '--agent', 'plan']) && v1.content === null, 'version 1 is started as it always was', v1);
  ok(same(v2.args, ['--standalone', '--agent', 'plan']) && v2.content === '{"model":"p/one"}' && same(red.args, ['--model', 'p/one', '--agent', 'plan']), 'version 2 gets a server of its own, the picked model in its environment, and no flag that it does not know (RED, its version not asked: the old words)', { v2, red });
  ok(same(none.args, v2.args), 'one that names no version is taken for a new one', none); ok(same(plain.args, ['--standalone']) && plain.content === '{"model":"p/ours"}' , 'a new terminal with nothing picked takes the default of the settings the same way', plain);
}

log('— ⑤ ON ANOTHER MACHINE, BY ITS OWN SHELL');
let FR = null;
{
  const RS_REL = 'src/remote-shell.js', RS = require('../' + RS_REL), shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`, there = path.join(dir, 'there');
  const ANY = require(M.write(RS_REL, anchored(read(RS_REL), 'END { exit old ? 1 : 0 }', 'END { exit 0 }', 'any-version'), 'any-version'));
  const line = (o, R = RS) => { const s = spec(o), t = R.headThere(s.from, 'opencode'); return R.buildRemoteExec({ cwd: dir, shq, pre: `export PATH=${shq(there)}:"$PATH"; `, browser: t.pre, parts: ['A=1', t.cmd, ...s.args.slice(s.from.head.length).map(shq)] }); };
  const run = (says, o, { env = {}, R } = {}) => new Promise((done) => { const d = program(path.join(there, 'opencode'), says); const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(OPENCODE_|VIBESPACE_)/.test(k)));
    execFile('sh', ['-c', line(o, R)], { env: { ...base, ...env }, timeout: 20000 }, (e, out, err) => { const [words = '', content = '', mark = ''] = String(out).split('|'); done({ words, content, mark, err: String(err) + (e ? ` ${e.code}` : ''), d }); }); });
  const o = { model: "p/o'n$(echo e) x", resumeId: 'ses_1', extraArgs: ['--agent', 'plan'] }, rest = '<--session><ses_1><--agent><plan>', piece = J({ model: o.model });
  const v1 = await run(OLD, o), v2 = await run(NEW, o), red = await run(OLD, o, { R: ANY }), none = await run(null, o), dev = await run('0.0.0-dev', o), theirs = await run(NEW, o, { env: { [VAR]: '{"model":"p/theirs"}' } }), bare = await run(NEW, {}), bareOld = await run(OLD, {});
  ok(v1.words === `<--model><${o.model}>${rest}` && v1.content === '' && v1.err === '', 'version 1 there is started as it always was, and what was picked is one word, however it is spelled', v1);
  ok(v2.words === `<--standalone>${rest}` && v2.content === piece && v2.err === '' && red.words === v2.words, 'version 2 there gets a server of its own and the picked model in its environment (RED, any version taken for new: version 1 gets them too)', { v2, red: red.words });
  ok(none.words === v2.words && dev.words === v2.words, 'one that names no version, or 0.0.0, is taken for a new one', [none.words, dev.words]);
  ok(theirs.words === v2.words && theirs.content === '{"model":"p/theirs"}' && /stands on this machine/.test(theirs.err), 'a piece of config that stands on that machine stays, and the terminal says that the pick was not handed over', theirs);
  ok(bare.words === '<--standalone>' && bareOld.words === '' && bare.content === '' && v2.mark.split(',').includes(VAR), 'with nothing picked there is nothing more than that; what was laid is in the list of the names VibeSpace wrote', { bare: bare.words, bareOld: bareOld.words, mark: v2.mark });
  const typed = [], EMPTY = require(M.write(RS_REL, anchored(read(RS_REL), '${set(args)}${lay}:; else ${set(head)}:; fi; ', '${set(args)}${lay} else ${set(head)} fi; ', 'nothing where nothing is laid'), 'empty-branch')); for (const says of [OLD, NEW]) typed.push(await run(says, { extraArgs: ['--server', 'http://127.0.0.1:1'] })); const unbegun = await run(NEW, { extraArgs: ['--server', 'http://127.0.0.1:1'] }, { R: EMPTY });
  ok(typed.every((x) => x.words === '<--server><http://127.0.0.1:1>' && x.err === '') && unbegun.words === '' && unbegun.err !== '', 'where the person typed which server it joins and picked no model, both are started with those words alone (RED, a branch with nothing in it: no start at all)', { typed, unbegun });
  ok(!line(o).includes('!'), 'the line has no character that another shell reads in quotes');
  // …and the real create down to that machine: its line is run by a real sh, with a stand-in for what holds the terminal there
  FR = firstRecordWorld('byver-far'); const bin = path.join(dir, 'far-bin'), home = path.join(dir, 'far-home'), prog = path.join(home, '.local/bin/opencode'); fs.mkdirSync(bin); fs.mkdirSync(path.dirname(prog), { recursive: true }); fs.writeFileSync(path.join(bin, 'dtach'), '#!/bin/sh\nwhile [ $# -gt 0 ] && [ "$1" != -r ]; do shift; done\nshift 2\nexec "$@"\n', { mode: 0o755 });
  const farEnv = { HOME: home, PATH: `${bin}:/usr/bin:/bin` }, sh = (cmd, args) => new Promise((done) => execFile(cmd, args, { env: farEnv, timeout: 20000 }, (e, out, err) => done({ out: String(out), err: String(err) + (e ? ` ${e.code}` : '') })));
  const onto = async (machine, says, frame, ws) => { program(prog, says); const h = FR.hubOf(), editor = h.at('code'); fs.writeFileSync(editor, ''); let got = null;
    const x = await FR.create(h, { backend: 'opencode', mode: 'terminal', hostId: machine.id, ...frame }, { ...(ws ? { ws } : {}), far: { editor, run: async () => '' }, spawn: (cmd, args) => { const files = FR.attached(h); got = { args, cfg: files.length ? JSON.parse(FR.plain.readFileSync(path.join(h.at('agentd'), files[0]), 'utf8')) : null }; return { pid: noProcessPid(4747), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } });
    if (!got) return { none: x.error || x.threw }; const pty = got.cfg && got.cfg.pty, last = (pty || got).args.slice(-1).map(String), r = await sh('/bin/sh', [pty ? '-lc' : '-c', ...last]),   // (a paired machine's holder is handed the line as its last word)
       m = /((?:<[^>]*>)*)\|([^|]*)\|[^|]*$/.exec(r.out); return m ? { words: m[1], content: m[2] } : r; };
  const AS_EVER = M.load(WC_REL, anchored(read(WC_REL), 'if (sessionSpec.from && !data.heldSid) {', 'if (false) {', 'that machine is not asked'), 'unasked-there'), f1 = { model: 'p/one', extraArgs: '--agent plan' }, all = {};
  for (const [name, m] of [['ssh', FR.SSH], ['paired', FR.DIAL]]) all[name] = [await onto(m, NEW, f1), await onto(m, OLD, f1), await onto(m, NEW, f1, AS_EVER)];
  ok(Object.values(all).every(([two, one, was]) => same(two, { words: '<--standalone><--agent><plan>', content: '{"model":"p/one"}' }) && same(one, { words: '<--model><p/one><--agent><plan>', content: '' }) && same(was, one)), 'a terminal over ssh, and one on a paired machine, is started in the words of the version that stands there (RED, that machine not asked: the old words)', all);
}

log('— ⑥ A RESUME IN A TERMINAL IS HANDED THE MODEL SAVED WITH THE CONVERSATION, OR NONE');
{
  const back = (o = {}) => ({ frame: { resume: true, resumeId: 'ses_0123456789', ...o } }), LADDER = M.load(WC_REL, anchored(read(WC_REL), "picks.model.origin === 'instance' && adapter && adapter.terminalResumesAsSaved === true", 'false', 'the default for new ones goes along'), 'default-goes');
  const none = await start(NEW, back()), saved = await start(NEW, back({ model: 'p/saved' })), v1 = await start(OLD, back()), red = await start(NEW, back(), LADDER);
  ok(same(none.args, ['--standalone', '--session', 'ses_0123456789']) && none.content === null && red.content === '{"model":"p/ours"}', 'none is saved: none is handed, and the program\'s own settings decide (RED: the default for new conversations, which moves it)', { none, red });
  ok(saved.content === '{"model":"p/saved"}' && same(v1.args, ['--session', 'ses_0123456789']), 'one is saved: that one goes along; and version 1 is asked the same way', { saved, v1 });
}

log('— ⑦ A FOLDER THAT DOES NOT ANSWER, AND A PROGRAM THAT DOES NOT IN TIME');
{
  const CU_REL = 'src/server/cli-update.js', F = spec({ model: 'p/one' }), start1 = '--model p/one', start2 = '--standalone', at = path.join(dir, "it's $(here)"), f = program(path.join(dir, 'z', 'opencode'), NEW); fs.mkdirSync(at);
  const TODAY = M.load(CU_REL, anchored(anchored(read(CU_REL), "cwd ? ['/bin/sh', ['-c', IN_FOLDER, 'sh', cwd, p]] : [p, ['--version']]", "[p, ['--version']]", 'the start enters it'), 'maxBuffer: 64 * 1024, ...(PATH', 'maxBuffer: 64 * 1024, ...(cwd ? { cwd } : {}), ...(PATH', 'the start enters it'), 'entered-by-the-start');
  const handed = async (X) => { reached.length = 0; const line = await X.versionLineOf('opencode', f, { env: {}, via, cwd: at, numbered: true }), x = reached[0]; return { n: reached.length, line, folder: 'cwd' in x.o || 'session' in x.o, text: x.cmd === '/bin/sh' ? x.args[1] : null, words: x.args.slice(-2) }; };
  const now = await handed(CU), red = await handed(TODAY);
  ok(now.n === 1 && now.line === NEW && !now.folder && same(now.words, [at, f]) && !now.text.includes(dir) && red.line === NEW && red.folder === true, 'what reaches the starter names no folder to start in: it goes along as a word of its own, and so does the program (RED, the tip that round 1023 read: handed to the start)', { now, red });
  // THE HUB's OWN STARTER, a process of its own; a stand-in for the folder that is entered and never stands (`exec sleep` in the place of the `cd`), the bound cut short
  const HANGS = M.load(CU_REL, anchored(anchored(read(CU_REL), `'cd -- "$1" && exec`, `'case "$1" in *dead*) exec sleep 60;; esac; cd -- "$1" && exec`, 'a dead storage'), 'timeout: 5000, maxBuffer: 64 * 1024, ...(PATH', 'timeout: 2500, maxBuffer: 64 * 1024, ...(PATH', 'a short bound'), 'dead-folder');
  const st = CS.createChildStarter(), run = CS.execFileVia(st), ask = (cwd, told) => { const t0 = performance.now(); return HANGS.versionLineOf('opencode', f, { env: {}, via: run, cwd, numbered: true, late: () => told.push('late') }).then((line) => ({ line, ms: performance.now() - t0 })); };
  await run('/bin/sh', ['-c', 'exit 0']); const late = [], good = [], order = [], dead = ask(path.join(dir, 'dead'), late).then((x) => { order.push('dead'); return x; }), beside = ask(at, good).then((x) => { order.push('beside'); return x; });
  const [d, b] = [await dead, await beside], third = await ask(at, good), stats = st.stats(); st.closePipe();
  ok(d.line === null && same(late, ['late']) && b.line === NEW && same(order, ['beside', 'dead']) && third.line === NEW && !good.length && stats.faults === 0 && stats.unknown === 0 && !stats.direct, 'a folder on a storage that does not answer: that ask is told at its bound that nothing came in time, one beside it is served meanwhile and one behind it too, and the starter is the same one', { d, b, order, third, stats });
  // …what a start makes of it
  const says = { line: null, late: false }, warned = [], look = (mod) => mod.create({ ask: async (id, p, { late }) => { if (says.late) { late?.(); return null; } return says.line; }, hubPath: () => '/usr/bin:/bin', warn: (l) => warned.push(l) }), first2 = async (L) => (await L.terminalWords({ id: 'opencode', cmd: f, from: F.from, args: F.args, cwd: at })).args.join(' ');
  const L = look(PV), seen = []; says.late = true; seen.push(await first2(L)); const w1 = warned.length; says.late = false; says.line = NEW; seen.push(await first2(L)); says.late = true; seen.push(await first2(L)); const w2 = warned.length;
  program(f, `${NEW}  `); seen.push(await first2(L)); const w3 = warned.length; says.late = false; says.line = null; seen.push(await first2(L)); says.line = OLD; await L.lineOf('opencode', f); says.late = true; seen.push(await first2(L));
  const DEAF = look(M.load(PV_REL, anchored(read(PV_REL), 'numbered: true, late: () => { late = true; }', 'numbered: true', 'no answer is no version'), 'no-answer-is-no-version')), deaf = await first2(DEAF);
  ok(same(seen, [start1, start2, start2, start1, start2, start1]) && w1 === 1 && w2 === 1 && w3 === 2 && /did not say its version in time/.test(warned[0]) && deaf === start2, 'no answer in time: what this very file said last, whoever asked; nothing kept of it, or another file there since: the words of the older one, as it was ever started, and one line in the journal; one that answered and named no version stays a new one (RED, taken for no version: an old one on a slow home gets the word that ends it)', { seen, w: [w1, w2, w3], deaf });
}

log('— ⑧ A PIECE OF CONFIG OF THE PERSON\'S OWN, IN THE HUB\'S ENVIRONMENT');
{
  const KEY = ['sk', 'own', 'byver', '4711'].join('-'), mine = J({ provider: { x: { options: { apiKey: KEY } } }, model: 'p/mine' }), noJson = `{ // ${KEY}\n "model": "p/mine" }`, agentEnv = require('../src/ws-handler.js').agentEnv;
  const whole = async (piece, mod) => {
    const journal = [], metas = [], real = {}, before = new Set(fs.readdirSync(W.SOCK)); process.env[VAR] = piece;
    for (const k of ['log', 'warn', 'error', 'info']) { real[k] = Object.getOwnPropertyDescriptor(console, k); Object.defineProperty(console, k, { configurable: true, get: () => (...a) => { journal.push(a.map(String).join(' ')); }, set() { } }); }   // (the world mutes the journal: here it is read)
    let r; try { program(here, NEW); r = await W.creator(new Map(), mod, { ...DEF, adapterRegistry: regOf(here), agentEnv, writeSessionMeta: (...a) => { metas.push(a); return Promise.resolve(true); } }).create({ type: 'create', backend: 'opencode', mode: 'terminal', cwd: W.CWD, reqId: 'r1', sessionName: 'one', accountId: 'subscription', model: 'p/one' }); }
    finally { for (const k of Object.keys(real)) Object.defineProperty(console, k, real[k]); delete process.env[VAR]; }
    const files = fs.readdirSync(W.SOCK).filter((x) => !before.has(x)).map((x) => { try { return fs.readFileSync(path.join(W.SOCK, x), 'utf8'); } catch { return ''; } });
    return { env: (r.sp && r.sp.env || {})[VAR] || null, args: J((r.sp && r.sp.args) || []), metas: metas.length, kept: J(metas) + files.join(), journal: journal.join('\n'), errs: r.errs };
  };
  const ours = await whole(mine), stays = await whole(noJson), red = await whole(mine, M.load(WC_REL, anchored(read(WC_REL), 'own: agentEnv(), PATH: cliShellPath', 'own: {}, PATH: cliShellPath', 'what stands there is not looked at'), 'not-looked-at'));
  ok(same(JSON.parse(ours.env), { provider: { x: { options: { apiKey: KEY } } }, model: 'p/one' }) && same(JSON.parse(red.env), { model: 'p/one' }), 'the start\'s environment has it whole, the picked model laid over it (RED, not looked at: the person\'s provider is gone)', { env: ours.env && ours.env.length, red: red.env });
  ok(stays.env === noJson && stays.journal.includes(`${VAR} of this VibeSpace's own environment cannot be read`), 'one that cannot be read stands as it is, and the journal says so');
  ok([ours, stays].every((x) => x.metas > 0 && !x.args.includes(KEY) && !x.kept.includes(KEY) && !x.journal.includes(KEY)), 'neither is in an argument, in what is kept of the conversation, or in the journal', [ours, stays].map((x) => ({ metas: x.metas, args: x.args.includes(KEY), kept: x.kept.includes(KEY), journal: x.journal.includes(KEY) })));
}

CS.setChildStarter(null); if (FR) { FR.W.stop(); clearInterval(FR.KEEP); } fs.rmSync(dir, { recursive: true, force: true });
report();
