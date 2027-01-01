#!/usr/bin/env node
// A NEW FILE NEVER TAKES A NAME THAT IS THERE (the Files window's «New File», 主开发 r20098). The page sent an empty text to the plain save, and a file of that name was emptied: no question, no error.
// Now it has a door of its own, POST /api/file/new (src/routes/files.js), and «only where nothing stands» is judged where the file is made: this machine's worker (src/safe-fs-worker.js newFile), another machine's RemoteFs
// (src/remote-fs.js newFile: its own shell over ssh and on a paired Mac or Linux, a Windows agent's write-stream that may not overwrite).
//   ① from the press to the disk: the real window's «New File» and the real dialog over the real door: the name is said to be taken under the box, what was typed stays, the file has every byte; another name is made. RED: the plain save behind that door
//   ② this machine: a folder, a link to nothing, and a file that somebody makes in the very moment of the write. RED: a look and then a write
//   ③ over ssh (the real command in a real sh), ④ a paired Mac or Linux (the same command through its agent): names that are no plain words, a file made behind the look. RED: the shell's «no clobber» taken out
//   ⑤ a Windows agent, and one that is too old: it says that it cannot, and is never handed the plain save. RED: the save in its place
//   ⑥ the words in each language · one press asks once · a hub without this door writes nothing
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): a home of its own before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { installPageDom } from './lib/page-dom.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify;
const MC = mutantCopies('new-file-stands', REPO), ROOT = scratch('new-file-stands'), src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES = 'src/routes/files.js', WORKER = 'src/safe-fs-worker.js', RFS = 'src/remote-fs.js', DOOR = '/api/file/new';
const doorOf = (r) => r.stack.find((l) => l.route && l.route.path === DOOR && l.route.methods.post).route.stack[0].handle;
const LIVE = doorOf(require(path.join(REPO, FILES))), SAVES = doorOf(require(MC.write(FILES, anchored(src(FILES), "sfs(req).call('newFile', { path: p })", "sfs(req).call('writeFile', { path: p, content: '' })", 'the plain save behind the door'), 'saves')));
const W = require(path.join(REPO, WORKER)), { RemoteFs } = require(path.join(REPO, RFS)), pool = (Wx) => ({ call: async (op, x) => Wx.runOp(op, x).result });
const ask = async (fn, body, { Wx = W, rfs = null } = {}) => { const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } }; await fn({ body, query: {}, headers: {}, socket: {}, app: { locals: { safeFs: pool(Wx), getRemoteFs: () => rfs } } }, res); return res; };
let n = 0; const folder = () => { const d = path.join(ROOT, `d ${++n}`); fs.mkdirSync(d, { recursive: true }); return d; }, read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const WORDS = 'three days of work\n', KEY = '«{name}» is there already: nothing was made and nothing was changed — pick another name', taken = (r, name) => r.code === 409 && r.body.code === 'file_stands' && r.body.params.name === name && r.body.error === KEY.replace('{name}', name);

console.log('① from the press to the disk');
const P = installPageDom(), { installExplorerOps } = await import('../src/lib/file-explorer-ops.js');
{
  class Files { constructor(dir) { this.currentPath = dir; this.looks = 0; } _here() { const dir = this.currentPath; return { dir, host: '', hb: (o) => o, path: (x) => dir + '/' + x }; } _acts() { return this._here(); } refresh() { this.looks++; } } installExplorerOps(Files);
  const turns = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise((r) => setTimeout(r, 1)); };
  const world = (door, { slow = null } = {}) => { const d = folder(), asked = []; fs.writeFileSync(path.join(d, 'notes.txt'), WORDS); globalThis.fetch = async (url, o) => { asked.push(url); if (slow) await slow; if (!door || url !== DOOR) return { ok: false, status: 404, json: async () => { throw new Error('no json'); } }; const r = await ask(door, JSON.parse(o.body)); return { ok: r.code === 200, status: r.code, json: async () => r.body }; }; return { d, asked, w: new Files(d) }; };
  const box = () => { const all = [...P.document.querySelectorAll('input')]; return all.at(-1) || null; }, said = () => { const e = [...P.document.querySelectorAll('.dialog-error')].at(-1); return e && !e.classList.contains('hidden') ? e.textContent : ''; }, press = () => [...P.document.querySelectorAll('.btn-create')].at(-1).onclick();
  const g = world(LIVE), done = g.w.createFile(); await turns(); box().value = ' notes.txt '; press(); press(); await turns(); const first = { said: said(), line: box() && box().value, file: read(path.join(g.d, 'notes.txt')), asked: g.asked.length, looks: g.w.looks };
  if (box()) { box().value = 'plan.txt'; press(); } await done; await turns();
  ok(J(first) === J({ said: KEY.replace('{name}', 'notes.txt'), line: ' notes.txt ', file: WORDS, asked: 1, looks: 1 }), 'a name that is there: said under the box, which stays with what was typed; the file has every byte, and two presses at once ask once', first);
  ok(read(path.join(g.d, 'plan.txt')) === '' && !box() && read(path.join(g.d, 'notes.txt')) === WORDS, 'another name in that same box: made, empty, and the box goes', { made: fs.readdirSync(g.d), box: !!box() });
  const r = world(SAVES), over = r.w.createFile(); await turns(); box().value = 'notes.txt'; press(); await over; ok(read(path.join(r.d, 'notes.txt')) === '' && !box(), 'RED CONTROL (the plain save behind that door): the file is emptied, and nobody is told', { file: read(path.join(r.d, 'notes.txt')) });
  const o = world(null), away = o.w.createFile(); await turns(); box().value = 'notes.txt'; press(); await away; ok(J(o.asked) === J([DOOR]) && read(path.join(o.d, 'notes.txt')) === WORDS, 'a hub that has no such door: it is asked nothing else, and nothing is written', o.asked);
  let let2 = null; const s = world(LIVE, { slow: new Promise((x) => { let2 = x; }) }), closed = s.w.createFile(); await turns(); box().value = 'notes.txt'; press(); await turns(); [...P.document.querySelectorAll('.btn-cancel')].at(-1).onclick(); await closed; let2(); await turns(); ok(!box() && read(path.join(s.d, 'notes.txt')) === WORDS, 'closed while the answer is out: it stays closed', { box: !!box() });
}

console.log('② this machine');
{
  const d = folder(), at = (x) => path.join(d, x); fs.mkdirSync(at('sub')); fs.symlinkSync(at('nowhere'), at('link')); const over = [await ask(LIVE, { path: at('sub') }), await ask(LIVE, { path: at('link') })];
  ok(taken(over[0], 'sub') && taken(over[1], 'link') && !fs.existsSync(at('nowhere')) && fs.readdirSync(d).join() === 'link,sub', 'a folder, and a link that leads to nothing, are names that are taken', over.map((r) => r.body));
  // somebody makes that very file between whatever is looked at and the write
  const between = async (Wx, call) => { const f = path.join(folder(), 'a.txt'), real = fs[call]; fs[call] = function (p, ...x) { if (p === f && !fs.existsSync(f)) { fs[call] = real; fs.writeFileSync(f, WORDS); } return real.call(fs, p, ...x); }; let r = null; try { r = await ask(LIVE, { path: f }, { Wx }); } finally { fs[call] = real; } return [r.code, read(f)]; };
  const LOOKS = MC.load(WORKER, anchored(src(WORKER), "    try { fs.closeSync(fs.openSync(p, 'wx')); }", "    try { if (fs.existsSync(p)) throw Object.assign(new Error('there'), { code: 'EEXIST' }); fs.writeFileSync(p, ''); }", 'a look, then a write'), 'looks-first'), g = await between(W, 'openSync'), r = await between(LOOKS, 'writeFileSync');
  ok(J(g) === J([409, WORDS]) && J(r) === J([200, '']), 'made by somebody else in the very moment of the write: refused, its words stand. RED CONTROL (a look, and then a write): it is emptied', { g, r });
  const no = [await ask(LIVE, {}), await ask(LIVE, { path: at('not/there/x.txt') })]; ok(no[0].code === 400 && no[1].code === 400 && /ENOENT/.test(no[1].body.error) && !fs.existsSync(at('not')), 'no name at all, and a folder that is not there: refused as such', no.map((x) => x.body));
}

const far = (home, { Cls = RemoteFs, dial = false, calls = [] } = {}) => {
  const env = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: home }, sh = (cmd) => new Promise((resolve) => { calls.push(cmd); execFile('sh', ['-c', cmd], { env, timeout: 10000 }, (e, stdout, stderr) => resolve({ code: e ? (Number.isInteger(e.code) ? e.code : 1) : 0, stdout, stderr })); });
  const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: dial ? 'dial' : 'ssh' }), dataPlaneOn: () => dial });
  if (dial) m._dev = async () => ({ status: () => ({ info: { platform: 'darwin' } }), runCmd: async (bin, args) => (bin === 'sh' && args[0] === '-c' ? sh(args[1]) : { code: 127, stdout: '', stderr: 'no' }) });
  else m._run = async (id, cmd) => { const r = await sh(cmd); if (r.code) throw new Error(r.stderr.trim()); return Buffer.from(r.stdout); };
  return m;
};
const LOOK = 'if [ -e "$f" ] || [ -L "$f" ]; then echo stands; elif e=$(', BLIND = (t, tag) => anchored(t, LOOK, 'if e=$(', tag), NOLOOK = require(MC.write(RFS, BLIND(src(RFS), 'no look'), 'no-look')).RemoteFs, CLOBBERS = require(MC.write(RFS, anchored(BLIND(src(RFS), 'no look'), '(set -C; : > "$f")', '(: > "$f")', 'it may clobber'), 'clobbers')).RemoteFs;
for (const [dial, title] of [[false, '③ over ssh'], [true, '④ a paired Mac or Linux']]) {
  console.log(title);
  const home = folder(), at = (x) => path.join(home, x), door = (x, Cls) => ask(LIVE, { path: x, host: 'm1' }, { rfs: far(home, { Cls, dial }) }); const odd = ["it's a $(touch no) `x`.txt", '-rf', 'two  spaces.txt', '试.txt'];
  fs.writeFileSync(at('notes.txt'), WORDS); fs.mkdirSync(at('sub')); fs.symlinkSync(at('nowhere'), at('link'));
  const over = [await door(at('notes.txt')), await door('~/notes.txt'), await door(at('sub')), await door(at('link'))], made = []; for (const x of odd) made.push((await door(at(x))).code, read(at(x)));
  ok(over.slice(0, 2).every((r) => taken(r, 'notes.txt')) && taken(over[2], 'sub') && taken(over[3], 'link') && read(at('notes.txt')) === WORDS && !fs.existsSync(at('nowhere')), 'a file, by its whole path and from the home; a folder; a link to nothing: taken, and every byte stands', over.map((r) => r.body));
  ok(J(made) === J(odd.flatMap(() => [200, ''])) && !fs.existsSync(at('no')) && fs.readdirSync(home).length === 3 + odd.length, 'names that are no plain words are made as they are typed, and nothing in them is run', { made, there: fs.readdirSync(home) });
  const none = await door(at('not/there.txt')); ok(none.code === 400 && none.body.error.length > 5 && !fs.existsSync(at('not')), 'a folder that is not there: that machine\'s own words', none.body);
  // the look cut out: what is left is the write itself, as where somebody makes the file behind the look
  const g = await door(at('notes.txt'), NOLOOK), still = read(at('notes.txt')), r = await door(at('notes.txt'), CLOBBERS); ok(taken(g, 'notes.txt') && still === WORDS && r.code === 200 && read(at('notes.txt')) === '', 'made behind the look: the write itself refuses. RED CONTROL (it may clobber): the file is emptied', { g: g.body, r: r.code });
}

console.log('④ where the person lets the hub write files there, and run nothing');
{
  // the agent's own doors (src/agentd/agentd.js FS_ACTIONS): its list, and its write-stream that may not overwrite, whose look follows a link
  const home = folder(), at = (x) => path.join(home, x), no = (code, what = 'run commands') => Object.assign(new Error(`the person does not let the hub ${what} on m1`), { code });
  const go = async (x, { files = true, Cls = RemoteFs, code = 'op-not-allowed' } = {}) => {   // `code`: the list that was written at the pairing, or the one that asks first
    const calls = [], dm = { status: () => ({ info: { platform: 'darwin' } }), runCmd: async () => { calls.push('run'); throw no(code); }, fsList: async (d) => ({ entries: fs.readdirSync(d).map((name) => ({ name })) }), fsWrite: async (p, b) => { calls.push('save'); fs.writeFileSync(p, b); },
      fsWriteStream: async (p, o) => { calls.push('stream'); if (!files) throw no(code, 'write files'); if (!o.overwrite && fs.existsSync(p)) throw new Error('already exists: ' + p); fs.writeFileSync(p + '.vs-part', ''); fs.renameSync(p + '.vs-part', p); return {}; } };
    const m = far(home, { Cls, dial: true }); m._dev = async () => dm; m._devHome = async () => home; return { ...await ask(LIVE, { path: x, host: 'm1' }, { rfs: m }), calls };
  };
  fs.writeFileSync(at('notes.txt'), WORDS); fs.symlinkSync(at('nowhere'), at('link')); const made = await go('~/new.txt'), over = [await go(at('notes.txt')), await go(at('link'))], none = await go(at('x.txt'), { files: false }), asks = await go(at('asked.txt'), { code: 'hub_act_denied' });
  ok([made, asks].every((r) => r.code === 200 && J(r.calls) === J(['run', 'stream'])) && read(at('new.txt')) === '' && read(at('asked.txt')) === '' && taken(over[0], 'notes.txt') && taken(over[1], 'link') && read(at('notes.txt')) === WORDS && fs.lstatSync(at('link')).isSymbolicLink(), 'the agent\'s own write that may not overwrite makes it; a file, and a link to nothing, are taken and stand', { made, asks, over: over.map((r) => r.body) });
  ok(none.code === 400 && /write files/.test(none.body.error) && !fs.existsSync(at('x.txt')) && !none.calls.includes('save'), 'neither of the two is let: the person\'s no to the files is told, and nothing is made', none);
  const WAS = require(MC.write(RFS, anchored(src(RFS), "const dm = refusedByName(e) || (e && e.code === 'op-not-allowed') ? await this._dev(id) : null;", 'const dm = null;', 'no other way'), 'no-other-way')).RemoteFs, red = await go(at('two.txt'), { Cls: WAS }); ok(red.code === 400 && !fs.existsSync(at('two.txt')), 'RED CONTROL (the shell alone): a New File is refused on a machine whose files are let', red);
}

console.log('③ ④ the command ends at its bound');
{
  const home = folder(), p = path.join(home, 'late.txt'), late = (Cls) => { const m = far(home, { Cls, dial: true }); m._dev = async () => ({ status: () => ({ info: { platform: 'darwin' } }), runCmd: async () => { fs.writeFileSync(p, ''); return { code: 1, stdout: '', stderr: '', timedOut: true }; } }); return ask(LIVE, { path: p, host: 'm1' }, { rfs: m }); };
  const r = await late(), WAS = require(MC.write(RFS, anchored(src(RFS), 'r.timedOut ? { timedOut: true } : {}', '{}', 'its end is not told'), 'end-not-told')).RemoteFs, red = await late(WAS);
  const bin = folder(); fs.writeFileSync(path.join(bin, 'ssh'), '#!/bin/sh\nexec sleep 5\n', { mode: 0o755 }); const m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false, sshArgs: () => ['m1'], sshEnv: () => ({ PATH: `${bin}:/usr/bin:/bin`, HOME: home }) }), run = m._run.bind(m); m._run = (id, cmd) => run(id, cmd, { timeoutMs: 300 });
  const PATH0 = process.env.PATH; process.env.PATH = `${bin}:${PATH0}`; const s = await ask(LIVE, { path: p, host: 'm1' }, { rfs: m }); process.env.PATH = PATH0;
  ok([r, s].every((x) => x.code === 503 && x.body.code === 'write_unknown') && red.code === 400 && red.body.code !== 'write_unknown', 'a paired machine, and ssh: told as not known, never as a failure. RED CONTROL (its end is not told): a plain failure, and the file is there', { r: r.body, s: s.body, red: red.body });
}

console.log('⑤ a Windows agent');
{
  const agent = (answer, calls = []) => ({ calls, fsHome: async () => ({ home: 'C:\\Users\\me' }), fsWriteStream: async (p, o) => { calls.push(['stream', p, o.overwrite, o.size]); return answer(); }, fsWrite: async (p) => { calls.push(['save', p]); return {}; } }), win = (w, Cls = RemoteFs) => { const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'dial' }), dataPlaneOn: () => true }); m._win = async () => w; m._devAbs = async (id, dm, p) => p; return m; };
  const at = 'C:\\Users\\me\\notes.txt', go = async (answer, Cls) => { const w = agent(answer), r = await ask(LIVE, { path: at, host: 'm1' }, { rfs: win(w, Cls) }); return { r, calls: w.calls }; };
  const made = await go(async () => ({ size: 0 })), there = await go(async () => { throw new Error(`already exists: ${at}`); }), old = await go(async () => { throw Object.assign(new Error('daemon lacks fs-write-stream (capabilities gate) -- upgrade the agent on this machine'), { code: 'host_needs_daemon' }); }), cut = await go(async () => { throw new Error('fs-op timeout'); });
  ok(made.r.code === 200 && J(made.calls) === J([['stream', at, false, 0]]) && there.r.code === 409 && there.r.body.code === 'file_stands', 'its write-stream is asked, and may not overwrite; a name that is there is told as one', { made: made.calls, there: there.r.body });
  ok(old.r.code === 400 && /upgrade the agent/.test(old.r.body.error) && old.calls.every((c) => c[0] !== 'save') && cut.r.code === 503 && cut.r.body.code === 'write_unknown', 'an agent that is too old: it cannot, and says so, and the plain save is never asked; an answer that did not come is told as not known', { old: old.r.body, cut: cut.r.body });
  const FALLS = require(MC.write(RFS, anchored(src(RFS), "throw stands(); throw writeMarked(e); }\n    };", "throw stands(); await m.fsWrite(abs, Buffer.alloc(0), {}); return { success: true }; }\n    };", 'the plain save in its place'), 'falls-back')).RemoteFs, red = await go(async () => { throw Object.assign(new Error('daemon lacks fs-write-stream'), { code: 'host_needs_daemon' }); }, FALLS);
  ok(red.r.code === 200 && red.calls.some((c) => c[0] === 'save'), 'RED CONTROL (the plain save in its place): the old agent is handed an empty text for that name', red.calls);
}

console.log('⑥ its words');
{
  const { fsErrorText } = await import('../src/lib/file-explorer-ops.js'), has = (rel) => src(rel).includes(`"${KEY}": "`) && !src(rel).includes(`"${KEY}": "${KEY}"`);
  ok(fsErrorText({ code: 'file_stands', params: { name: 'a.txt' }, error: 'x' }) === KEY.replace('{name}', 'a.txt') && has('src/lib/i18n-zh.js') && has('src/lib/i18n-ja.js'), 'the page words it by its code, in each of its languages');
}
P.restore();
report('test-new-file-stands');
process.exit(process.exitCode || 0);
