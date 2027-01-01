#!/usr/bin/env node
// A SLOW DISK HOLDS NO START'S NEIGHBOUR (row B-f36a, 主开发 r18177 / r18180). A conversation's browser files (its generated config, its kept
// folder, its link) were written ON the hub's loop at its start: one write held the whole hub 3.4 s while eighty conversations were resumed. They
// are awaited now. The REAL src/server/browser-env.js, browser-env-line.js, browser-key.js and (② ⑧ ⑨) the REAL create over the real record door;
// the disk is the real one with calls HELD at a gate or refused; every red a patched copy that fails for the cause it names.
//   ① NO WRITE ON THE LOOP: a start on each rung, a pin on each rung, a helper's copy, a mint's look: no synchronous write, rename, folder or link
//     under the data folder — RED each (the config's write, the folder's making, the link's)
//   ② THE ORDER OF THE RELEASE: the answer comes behind the file, whole and read back, and no program before the answer; the loop turns while the
//     disk is held — RED (the write not waited for) · RED (the create does not wait)
//   ③ BY A BOUND: a disk that never answers ends the start with NO BROWSER NAMED (never the machine's one shared browser, nor one without its folder), said;
//     one that refuses goes down the ladder in its words — RED each · RED (no bound). Past its bound a start begins nothing more; a helper whose
//     parent's config is not handed over is not sent into the parent's folder, after a restart of the hub neither — RED each
//   ④ AT MOST TWO STEPS OUT, the bound counted from a step's own beginning, and anew when a late call is home and it goes back into the line — RED
//     each (no limit · counted from its place in the line · the bound goes on there); a running conversation's command before the starts that wait — RED each door;
//     behind two silent starts it is answered by ONE bound from its asking, a late call that comes home between with it — RED each (from its turn · anew)
//   ⑤ A LATE CALL: while it is out nobody asks that disk, and the next start goes on once it is home; what comes home late is a whole file or none, and
//     an open that comes home late leaves nothing — RED each
//   ⑥ EIGHTY STARTS IN ONE FOLDER THAT NEVER ANSWERS (a real pipe nobody writes): asked once; another conversation's file read comes home — RED (no
//     look: every thread of the pool is gone) · RED (nobody joins a look). A look's bound counts from its own beginning; four reads late and no more —
//     RED each. The hub's file door: its refusal is «not read», said; no file is no file; it asks an idle worker alone; a read it ended counts as late for a
//     while; a folder never asked is told so; the person's own config has a shelf and a bound of its own — RED each
//   ⑦ TWO AT ONCE: a start and a pin, two starts, a start and the sweep's removal, a start and the sweep of its folder — RED each (no line · the sweep
//     does not ask who is on the way); the kept store's removal of a folder, asked again in the turn of its rename; a sidecar whose write lands under the sweep — RED each
//   ⑧ A START GIVEN UP WHILE IT WAITS: refused behind the wait, no program and no half file — RED; the hub ended in the middle of a write: the
//     config's name stands on nothing half, and the next hub takes the temp away — RED
//   ⑨ ASKED AGAIN BEHIND THE WAIT: the key taken by another session meanwhile, or let go by it; the late key's session gone meanwhile — RED each
//   ⑩ TWO ASKS OF ONE KEYLESS CONVERSATION are one flight — RED; a door that remembers whom it sent away is asked once a flight — RED each   ⑪ 0600 / 0700 FROM THE FIRST MOMENT — RED each   ⑫ the wiring
//   ⑬ THE ROUTES: a delete (and a set-aside) with its pins and an agent that takes the profile meanwhile, two picks in a row answered while the disk stands,
//     the groups of a first command, a throw, a profile made of a browser on a silent disk, the boot's two passes, the login card of a conversation with no key, and the words it is refused in — RED each
//   ⑭ THE START WHOSE DISK DID NOT ANSWER, AND ITS FIRST BROWSER COMMAND (r18236): the program runs with no browser named; the command is told «ask again in
//     a moment» while the disk stands, and has the browser under the conversation's OWN key once it is back, with the profile a person picked — RED (the shared browser) · RED (two bounds) · RED (the pick not looked at)
//   ⑮ WHAT THAT START DECIDED IS ITS CONVERSATION's (row B-d63b, r18282): its key, its pick, a fork's copy are written at the start, so an end before any browser command loses none; a resume's pick
//     wins over the older pin; nothing of it waits on the loop; a key for one run alone is owed to nobody; every reader of a record knows it — RED each. And it is owed to THAT conversation alone (r18325): the one the
//     window goes on with after a /clear has a key of its own and the pick, and keeps both; the one that was left has its own back in another window, behind an implicit fork too — RED each
//   ⑯ OPENED AGAIN WHILE ITS OWN BROWSER WAITS IN THE WINDOW THAT WAS CLEARED (row B-8656, r18454): an empty one beside it, told why at that start, with what a person had picked for it — RED each
import { scratch, scratchHome, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import express from 'express';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { firstRecordWorld } from './lib/first-record-world.mjs';
process.env.XDG_RUNTIME_DIR = '/run/vs-made-up';   // a short root: no start of this suite asks for the socket folder under the machine's temp folder
// before the first pool use: FOUR threads, PINNED, never inherited (B-2d49, as test-fs-canary: a VibeSpace conversation's shell carries the hub's
// UV_THREADPOOL_SIZE=32, and ⑥'s silent folder then never held them all)
process.env.UV_THREADPOOL_SIZE = '4';
process.env.HOME = scratchHome('browser-start-disk-home');   // the real create reads ~/.agent-browser/config.json: this suite's own, never the runner's
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const { plain, sleep, waitFact, W, M, text, WS, CREATE, hubOf, create, settled, KEEP } = firstRecordWorld('browser-start-disk-hub');
const ROOT = scratch('browser-start-disk'); fs.mkdirSync(ROOT, { recursive: true });
const ENV = 'src/server/browser-env.js', LINE_F = 'src/server/browser-env-line.js', KEY_F = 'src/server/browser-key.js', WIRING = 'src/server/mounts-plugins-wiring.js';
const at = (rel) => path.join(REPO, rel);
const BE = require(at(ENV)), LINE = require(at(LINE_F)), BK = require(at(KEY_F)), B = require(at('src/browser-profiles.js'));
const reds = (rel, edits, tag) => M.load(rel, edits.reduce((s, [from, to]) => anchored(s, from, to, tag), text(rel)), tag), red = (rel, from, to, tag) => reds(rel, [[from, to]], tag);
// the module over a patched line (it takes the line at its load)
const SLOT = require.cache[require.resolve(at(LINE_F))];
const over = (line, tag) => { SLOT.exports = line; try { return M.load(ENV, text(ENV), tag, { same: true }); } finally { SLOT.exports = LINE; } };
const quiet = { log() { }, warn() { }, error() { }, info() { } };

// ── THE DISK: every call under `DISK.under` written down; a call held at a gate, or refused by a code, where a scene places it
const DISK = { under: null, calls: [], sync: [], holds: [], after: null };
const inside = (p) => DISK.under !== null && typeof p === 'string' && (p === DISK.under || p.startsWith(DISK.under + path.sep));
const WRITES = ['writeFileSync', 'appendFileSync', 'openSync', 'renameSync', 'mkdirSync', 'mkdtempSync', 'symlinkSync', 'linkSync', 'copyFileSync', 'cpSync', 'chmodSync', 'unlinkSync', 'rmSync', 'rmdirSync', 'truncateSync', 'utimesSync'];
for (const name of WRITES) { const real = fs[name]; fs[name] = Object.assign(function (p, ...a) { if (inside(p) || inside(a[0])) DISK.sync.push(name); return real.call(this, p, ...a); }, real); }
for (const name of ['open', 'rename', 'mkdir', 'symlink', 'lstat', 'stat', 'chmod', 'readFile', 'readlink', 'unlink']) {
  const real = fs.promises[name];
  fs.promises[name] = async function (p, ...a) {
    const c = { name, p: String(p), to: typeof a[0] === 'string' ? a[0] : '', home: false };
    if (inside(c.p) || inside(c.to)) DISK.calls.push(c);
    for (const h of [...DISK.holds]) if (h.fits(c)) { h.hits++; h.had.push(c); if (h.code) throw Object.assign(new Error(`${h.code}: the suite's placed refusal`), { code: h.code }); if (h.once) DISK.holds.splice(DISK.holds.indexOf(h), 1); await h.open; }
    try { c.out = await real.call(fs.promises, p, ...a); } finally { c.home = true; }
    if (DISK.after) DISK.after(c);
    return c.out;
  };
}
const PIPES = new Set(), readReal = fs.readFileSync;   // a pipe of a scene read ON the loop would hold the suite itself: refused by name instead
fs.readFileSync = Object.assign(function (p, ...a) { if (PIPES.has(p)) { DISK.sync.push('readFileSync'); throw Object.assign(new Error('a pipe read on the loop'), { code: 'ELOOPREAD' }); } return readReal.call(this, p, ...a); }, readReal);
const hold = (fits, { once = false, code = null } = {}) => {
  const h = { fits, once, code, hits: 0, had: [], let: false }; h.open = new Promise((r) => { h.release = () => { h.let = true; const i = DISK.holds.indexOf(h); if (i >= 0) DISK.holds.splice(i, 1); r(); }; });
  DISK.holds.push(h); return h;
};
const watch = async (dir, act) => { DISK.under = dir; DISK.calls = []; DISK.sync = []; try { return await act(); } finally { DISK.under = null; } };
const turns = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const FAR = 1 << 30;   // a bound no scene reaches
// A BOUND THE SCENE ENDS (`PLACED`, and any length in `ENDED`): a timer of that length stands until `runOut` — no leg waits a bound out, and none is overtaken by one on a slow machine
const PLACED = 2e9, ENDED = new Set([PLACED]), placed = new Set(), setReal = setTimeout, clearReal = clearTimeout;
globalThis.setTimeout = Object.defineProperties((f, ms, ...a) => { if (!ENDED.has(ms)) return setReal(f, ms, ...a); const t = { run: () => f(...a), placed: true, ref: () => t, unref: () => t }; placed.add(t); return t; }, Object.getOwnPropertyDescriptors(setReal));
globalThis.clearTimeout = (t) => { if (t && t.placed) placed.delete(t); else clearReal(t); };
const runOut = () => { const all = [...placed]; placed.clear(); for (const t of all) t.run(); return all.length; };
const stillOut = (h) => h.had.length > 0 && !h.had[0].home;   // the held call has not come home yet

let nth = 0;
const key = () => `bk-${(0x5a000000 + (++nth)).toString(16)}`;
/** one hub's data folder, a home with a user config, a working folder; `mod` = browser-env or a red copy of it */
const room = (mod = BE, opts = {}) => {
  const dir = path.join(ROOT, `room-${++nth}`), data = path.join(dir, 'data'), home = path.join(dir, 'home'), cwd = path.join(dir, 'work');
  for (const d of [data, path.join(home, '.agent-browser'), cwd]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(home, B.USER_CONFIG_REL), JSON.stringify({ args: '--no-sandbox' }));
  const make = (o = {}, m = mod) => m.create({ dataDir: data, homeDir: home, serverSetting: () => undefined, log: quiet, env: { XDG_RUNTIME_DIR: '/run/vs-made-up' }, socketDirBase: path.join(dir, 'sock'), facts: { floor: async () => ({ state: 'ok' }) }, ...o });
  return { dir, data, home, cwd, make, be: make(opts) };
};
const read = (p) => { try { return JSON.parse(plain.readFileSync(p, 'utf8')); } catch { return null; } };
const whole = (p) => { const c = p && read(p); return !!c && typeof c === 'object' && String(c.args).includes('--no-sandbox'); };
const names = (dir) => { try { return plain.readdirSync(dir).sort(); } catch { return []; } };
const temps = (dir) => names(dir).filter((n) => n.includes('.tmp-') || n.includes('.swap-'));
const toConfig = (be, K) => (c) => c.name === 'rename' && c.to === be.configPathFor(K);

console.log('① no write on the loop');
{
  const WRITE = "  await renameSyncedAsync(tmp, file, JSON.stringify(obj, null, 2), { mode: FILE_MODE, where: 'a browser config', sync: false, step: ask === begun ? (p) => p : step });";
  const LINKS = '  await ask(() => fs.promises.symlink(target, tmp));\n  await ask(() => fs.promises.rename(tmp, linkPath));';
  const doors = async (mod) => {
    const r = room(mod), D = key(), C = key(), pinned = path.join(r.dir, 'profile-made-up');
    fs.mkdirSync(r.be.configPathFor(C), { recursive: true });   // a folder where the config should be: the start goes down to the link's rung
    return watch(r.data, async () => {
      const d = await r.be.envFor({ browserKey: D, cwd: r.cwd }), c = await r.be.envFor({ browserKey: C, cwd: r.cwd });
      const pd = await r.be.repointPin(D, pinned), pc = await r.be.repointPin(C, pinned), child = await r.be.childConfigFor(`${D}.1`), named = [await r.be.keyNamed(D), await r.be.keyNamed(key())];
      await settled();   // the link rung's record, on the store writer's thread
      return { d: d.variant, c: c.variant, pins: [pd.ok, pc.ok], profile: (read(r.be.configPathFor(D)) || {}).profile, link: (() => { try { return fs.readlinkSync(r.be.linkPathFor(C)); } catch { return ''; } })(), child: whole(child.path), named, pinned, sync: [...DISK.sync], off: DISK.calls.length };
    });
  };
  const right = (x) => x.d === 'D' && x.c === 'C' && x.pins.join() === 'true,true' && x.profile === x.pinned && x.link === x.pinned && x.child && x.named.join() === 'true,false';
  const g = await doors(BE);
  ok(right(g) && g.sync.length === 0 && g.off > 20, `a start and a pin on each rung, a helper's copy, a mint's look: each does its work (${g.off} awaited calls) and none makes a synchronous write under the data folder (${g.sync.length})`, g);
  for (const [what, from, to, tag, want] of [
    ['the config written on the loop, as the release did', WRITE, '  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), { mode: FILE_MODE }); fs.renameSync(tmp, file);', 'sync-write', ['writeFileSync', 'renameSync']],
    ['the folders made on the loop', '  await ask(() => fs.promises.mkdir(d, { recursive: true, mode: DIR_MODE }));', '  mkdirPrivate(d);', 'sync-folder', ['mkdirSync']],
    ['the link made on the loop', LINKS, '  fs.symlinkSync(target, tmp); fs.renameSync(tmp, linkPath);', 'sync-link', ['symlinkSync', 'renameSync']],
  ]) {
    const r = await doors(red(ENV, from, to, tag));
    ok(right(r) && want.every((n) => r.sync.includes(n)), `RED (${what}): the doors answer the same, over ${want.join(' and ')} on the loop`, { sync: r.sync, right: right(r) });
  }
  // the three folders: made (0700) at a process's first start and not again, by neither of the hub's instances; taken away since, they are made anew
  const folders = async (mod) => {
    const r = room(mod), start = (be) => watch(r.data, async () => { const x = await be.envFor({ browserKey: key(), cwd: r.cwd }); return `${x.variant}${DISK.calls.filter((c) => c.name === 'mkdir' && !path.basename(c.p).startsWith('bk-')).length}`; });
    const said = [await start(r.be), await start(r.make())]; fs.rmSync(r.be.ENV_DIR, { recursive: true }); said.push(await start(r.be)); return `${said.join()} ${fs.existsSync(r.be.ENV_DIR) ? (fs.statSync(r.be.ENV_DIR).mode & 0o777).toString(8) : 'none'}`;
  };
  const fo = await folders(BE), fr = await folders(red(ENV, '    if (DIRS_MADE.has(FOLDER) && !again) return;\n', '', 'folders-at-every-start')), fg = await folders(red(ENV, "if (i || !e || e.code !== 'ENOENT') throw e;", 'throw e;', 'folders-gone-for-good'));
  ok(fo === 'D3,D0,D3 700' && fr.startsWith('D3,D3,'), `the three folders are made once a process (${fo}); RED (at every start): ${fr}`, { fo, fr });
  ok(!fg.split(',')[2].startsWith('D'), `RED (a folder taken away is not made anew): the start has no config of its own (${fg})`, { fg });
  // the first binding of a hub: its folder is made on the store writer's thread
  const BIND = 'src/server/browser-bindings.js', binds = async (mod) => {
    const data = path.join(ROOT, `bind-${++nth}`), bb = mod.create({ dataDir: data, log: quiet }); fs.mkdirSync(data);
    return watch(data, async () => { bb.record('33333333-2222-4333-8444-555555555555', key()); const sync = [...DISK.sync]; await waitFact(() => fs.existsSync(bb.file), 'the binding on the disk'); return { sync, mode: (fs.statSync(path.dirname(bb.file)).mode & 0o777).toString(8) }; });
  };
  const b = await binds(require(at(BIND))), rb = await binds(red(BIND, '  const W = writerOf();   // its folder', "  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });\n  const W = writerOf();   // its folder", 'binding-folder'));
  ok(b.sync.length === 0 && b.mode === '700' && rb.sync.join() === 'mkdirSync', `the first binding's folder is made off the loop too (${b.sync.length}), ${b.mode}; RED (made at the record): ${rb.sync.join()}`, { b, rb });
}

console.log('② the answer comes behind the whole file, and the program behind the answer');
const NOT_AWAITED = red(CREATE, 'if (be0) be = await be0.envFor({', 'if (be0) be0.envFor({', 'create-does-not-wait');
/** a real start whose config's rename is held: `meanwhile` acts while it is, `opts.data` is the frame */
const started = async (ws, { data = {}, before = null, meanwhile = null } = {}) => {
  const hub = hubOf(), dir = hub.at('browser-env'), configs = () => names(dir).filter((n) => /^bk-[0-9a-f]{8}\.json$/.test(n)).map((n) => !!read(path.join(dir, n)));
  if (before) before(hub);
  const h = hold((c) => c.name === 'rename' && path.dirname(c.to) === dir && /^bk-[0-9a-f]{8}\.json$/.test(path.basename(c.to)));
  let atStart = null;
  const p = create(hub, data, { ws, spawn: () => { atStart = configs(); return { pid: noProcessPid(4747), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } });
  const held = await waitFact(() => h.hits > 0, 'the config\'s write to be held'); await (ws === NOT_AWAITED ? waitFact(() => hub.starts.length > 0, 'the program that does not wait') : Promise.race([p, sleep(60)]));
  const inWait = hub.starts.length; if (meanwhile) meanwhile(hub);
  h.release(); const x = await p; hub.drop('refuses'); await settled(); await waitFact(() => configs().length > 0 && temps(dir).length === 0, 'the config on the disk');
  return { hub, x, held, inWait, atStart, configs: configs(), temps: temps(dir), said: { words: x.words, error: x.error, threw: x.threw } };
};
{
  const scene = async (mod) => {
    const r = room(mod), K = key(), h = hold(toConfig(r.be, K)); let out = null;
    const p = r.be.envFor({ browserKey: K, cwd: r.cwd }).then((x) => { out = x; return x; });
    const held = await waitFact(() => h.hits > 0, 'the config\'s rename to be held');
    await turns(200); await sleep(30); const early = out ? { named: out.configPath, whole: whole(out.configPath) } : null;
    h.release(); const x = await p; await waitFact(() => whole(r.be.configPathFor(K)), 'the config on the disk');
    return { held, early, variant: x.variant, whole: whole(x.configPath), pairs: x.pairs.length };
  };
  const g = await scene(BE), r = await scene(red(ENV, '      await writeReadBack(p, cfg, ask);', '      writeReadBack(p, cfg, ask).catch(() => { });', 'not-waited-for'));
  ok(g.held && g.early === null && g.variant === 'D' && g.whole && g.pairs > 0, 'while the config\'s rename is held the loop turns on and the start has no answer; behind it the answer names a whole file', g);
  ok(r.held && !!r.early && !!r.early.named && r.early.whole === false, 'RED (the write not waited for): the answer names a config that is not on the disk yet', r);
  const s = await started(WS), n = await started(NOT_AWAITED);
  ok(s.held && s.inWait === 0 && s.hub.starts.length === 1 && Array.isArray(s.atStart) && s.atStart.join() === 'true' && s.x.words.includes('created'), 'the real create: no program while the write is held; it starts once, over its whole config', { ...s.said, inWait: s.inWait, atStart: s.atStart });
  ok(n.held && n.inWait === 1 && Array.isArray(n.atStart) && n.atStart.length === 0, 'RED (the create does not wait): the program starts while its config is not there', { ...n.said, inWait: n.inWait, atStart: n.atStart });
}

console.log('③ a disk that never answers: by a bound, and no browser is named; one that refuses: the ladder');
const NO_BOUND = 'if (!timer) timer = setTimeout(', SHARED = red(ENV, "if (e && e.pastBound) {\n        journalOnce(", "if (false) {\n        journalOnce(", 'shared-past-the-bound');
{
  const why = (x) => x.fallbacks.map((f) => `${f.from}>${f.to}: ${f.why}`);
  const never = async (mod, fits, { code = null } = {}) => {
    const lines = [], r = room(mod, { stepMs: PLACED, log: { ...quiet, warn: (m) => lines.push(String(m)) } }), K = key(), h = hold((c) => c.p.startsWith(r.data) && fits(c), { code });
    let x = null; const p = r.be.envFor({ browserKey: K, cwd: r.cwd }).then((v) => { x = v; return v; });
    if (!code) { await waitFact(() => h.hits > 0, 'the call that never answers'); runOut(); }
    await (mod === BE ? waitFact(() => !!x, 'the start\'s end') : Promise.race([p, sleep(300)]));
    const got = x ? { variant: x.variant, unanswered: x.unanswered === true, why: why(x), pairs: x.pairs.length, config: x.configPath } : null, out = stillOut(h);
    h.release(); await p; await waitFact(() => temps(path.join(r.data, 'browser-env')).length === 0, 'the late calls\' temps gone');
    return { got, out, hits: h.hits, told: lines.filter((l) => l.includes('did not answer in time — no browser is named now')).length };
  };
  const OPEN = (c) => c.name === 'open' && c.p.includes('.json.tmp-'), RENAME = (c) => c.name === 'rename' && /\.json$/.test(c.to), MKDIR = (c) => c.name === 'mkdir', KEEPS = (c) => c.name === 'mkdir' && path.basename(c.p).startsWith('bk-');
  const nobody = (g) => g.hits === 1 && g.out && !!g.got && g.got.variant === null && g.got.unanswered && g.got.pairs === 0 && g.got.config === null && g.told === 1;
  for (const [what, fits] of [['the first folder', MKDIR], ['the kept folder', KEEPS], ['the open of the config', OPEN], ['the rename of the config', RENAME]]) {
    const g = await never(BE, fits); ok(nobody(g), `${what} never answers: the start ends while that call is still out, with no browser named, and the journal says so`, g);
  }
  const f = await never(BE, OPEN, { code: 'ENOSPC' });
  ok(!!f.got && f.got.variant === 'C' && !f.got.unanswered && f.got.pairs > 0 && f.got.why[0].includes('generated config unusable (ENOSPC)') && f.told === 0, 'a disk that REFUSES the config: the next rung, in its words, as ever', f);
  const m = await never(SHARED, MKDIR), PAST = (what) => [`catch (e) { past(e); ${what}`, `catch (e) { ${what}`];
  ok(!!m.got && m.got.variant === 'none' && m.got.why[0].includes('resolver threw (ETIMEDOUT)'), 'RED (the end of the bound taken for a rung): the start is handed the machine\'s ONE SHARED browser', m);
  const l = await never(reds(ENV, [PAST('keptWhy = `its'), PAST('reasons[0] = `gen'), PAST('reasons[1] = `per')], 'down-the-ladder'), RENAME);
  ok(!!l.got && l.got.variant === 'N' && !l.got.unanswered, 'RED (the ladder goes on past the bound): a browser that keeps nothing, for the whole run', l);
  const r = await never(over(red(LINE_F, NO_BOUND, 'if (!timer) timer = ((f) => setTimeout(f, 1 << 30))(', 'no-bound'), 'over-no-bound'), RENAME);
  ok(r.hits === 1 && r.got === null, 'RED (no bound): the start has no end while the call is out', r);
  // past its bound a step begins nothing more: the call that ran out is the kept folder's, and the config behind it is not asked for
  const begins = async (mod) => {
    const r1 = room(mod, { stepMs: PLACED }), K = key(), h = hold((c) => c.name === 'mkdir' && c.p === r1.be.scratchDirFor(K));
    return watch(r1.data, async () => { const p = r1.be.envFor({ browserKey: K, cwd: r1.cwd }); await waitFact(() => h.hits > 0, 'the kept folder\'s making to be held'); const n = DISK.calls.length; runOut(); const x = await p, more = DISK.calls.length - n; h.release(); await waitFact(() => h.had[0].home && temps(r1.be.ENV_DIR).length === 0, 'the late calls home'); return { variant: x.variant, more }; });
  };
  const bg = await begins(BE), br = await begins(reds(ENV, [PAST('keptWhy = `its'), ['  if (ask.over()) throw LINE.pastBound();\n', '']], 'begins-past-its-bound'));
  ok(bg.more === 0 && br.more > 0, `past its bound a start begins no further call (${bg.more}); RED (it goes on, and is not asked before the write): ${br.more}`, { bg, br });
  // a helper's copy while the disk does not answer for the parent's config: what this process wrote there last says whether it names a directory; a hub
  // that was started again since remembers nothing, and takes it to name one
  const AGAIN = M.load(ENV, text(ENV), 'a-hub-started-again', { same: true });
  const helped = async (mod, { fenced = false } = {}) => {
    const r2 = room(BE), K = key(), K1 = key(); if (fenced) fs.writeFileSync(path.join(r2.home, B.USER_CONFIG_REL), JSON.stringify({ args: '--no-sandbox', allowedDomains: ['made-up.example'] })); await (mod === BE ? r2.be : r2.make({}, mod === AGAIN || mod.fresh ? BE : mod)).envFor({ browserKey: K, cwd: r2.cwd });
    const slow = r2.make({ stepMs: PLACED }, mod.fresh || mod), h = hold(toConfig(slow, K1)), one = slow.envFor({ browserKey: K1, cwd: r2.cwd }); await waitFact(() => h.hits > 0, 'another start\'s rename to be held'); runOut(); await one;
    const p = slow.childConfigFor(`${K}.1`); await waitFact(() => placed.size > 0, 'the copy told that the disk does not answer'); runOut(); const v = await p; h.release(); await waitFact(() => h.had[0].home, 'the late rename');
    return { path: v.path, names: v.namesProfile, unset: B.childEnvFor({ childKey: `${K}.1`, parentVariant: 'D', childConfigPath: v.path, parentNamesProfile: v.namesProfile }).unset.join() };
  };
  const LAST = 'NAMES_DIR.has(p) ? NAMES_DIR.get(p) : true', UNSET = 'AGENT_BROWSER_CONFIG', c = await helped(BE), cn = await helped(BE, { fenced: true }), ca = await helped(AGAIN), cr = await helped({ fresh: red(ENV, LAST, 'NAMES_DIR.has(p) ? NAMES_DIR.get(p) : null', 'nothing-known-is-safe') }), ct = await helped(red(ENV, LAST, 'true', 'names-forgotten'), { fenced: true });
  ok(c.path === null && c.names === true && c.unset === UNSET, 'a helper whose parent\'s config the disk does not hand over is not sent into the parent\'s folder: that config is unset for it', c);
  ok(cn.path === null && cn.names === false && cn.unset === '' && ct.unset === UNSET, 'one whose parent\'s config named no folder when it was written keeps it, its fence with it; RED (not remembered): it is taken from the helper', { cn, ct });
  ok(ca.path === null && ca.unset === UNSET, 'the same after a restart of the hub, which remembers nothing: unset, never «safe to share»', ca);
  ok(cr.path === null && cr.unset === '', 'RED (nothing known is safe): the helper shares the config that names the parent\'s folder and sign-ins', cr);
}

console.log('④ two steps out over the hub, each bound from its own beginning');
{
  const most = async (L) => {
    const F = `made-up-${++nth}`; let now = 0, top = 0, go; const g = new Promise((r) => { go = r; });
    const all = Array.from({ length: 8 }, () => L.step(F, async (ask) => { top = Math.max(top, ++now); await ask(() => g); now--; }, { ms: FAR }));
    await turns(10); go(); await Promise.all(all); return top;
  };
  const g = await most(LINE), r = await most(red(LINE_F, 'const STEPS_OUT = 2;', 'const STEPS_OUT = 1000;', 'no-limit'));
  ok(g === 2 && r === 8, `eight asked at once: ${g} out at a time; RED (no limit): ${r}`, { g, r });
  const behind = async (L) => {
    const F = `made-up-${++nth}`; let go; const g2 = new Promise((res) => { go = res; });
    const ahead = [1, 2].map(() => L.step(F, (ask) => ask(() => g2), { ms: FAR })), last = L.step(F, (ask) => ask(() => Promise.resolve('done')), { ms: PLACED }).then((v) => v, (e) => e.code);
    await turns(5); runOut(); go(); await Promise.all(ahead); return last;
  };
  const b = await behind(LINE), rb = await behind(red(LINE_F, '  let mine = false;\n  try {', '  let mine = false; begin();\n  try {', 'from-its-place'));
  ok(b === 'done' && rb === 'ETIMEDOUT', `a step that waited longer than its bound for its turn: ${b}; RED (counted from its place in the line): ${rb}`, { b, rb });
  // one call late and home again: everybody waiting was told, and goes back into the line — with a bound of its own turn
  const again = async (L) => {
    const F = `made-up-${++nth}`, gate = () => { let open; const g3 = new Promise((res) => { open = res; }); return { g3, open }; }, [a, b2, c] = [gate(), gate(), gate()], said = (p) => p.then((v) => v, (e) => e.code);
    const A = said(L.step(F, (ask) => ask(() => a.g3), { ms: PLACED })), B2 = said(L.step(F, (ask) => ask(() => b2.g3), { ms: FAR }));
    const C = said(L.step(F, (ask) => ask(() => c.g3), { ms: PLACED })), D = said(L.step(F, (ask) => ask(() => Promise.resolve('done')), { ms: PLACED }));
    await turns(5); runOut(); await turns(5); const told = placed.size; a.open('a'); await turns(5);   // A is over and its call late: C and D are told; it is home: C has A's place, D stands in the line behind it
    runOut(); await turns(5); c.open('c'); await turns(5); b2.open('b'); return { told, all: [await A, await B2, await C, await D].join() };
  };
  const ag = await again(LINE), ar = await again(red(LINE_F, '      if (!first) { clearTimeout(timer); timer = null; }   // home again', '      // home again', 'bound-goes-on'));
  ok(ag.told === 2 && ag.all === 'ETIMEDOUT,b,ETIMEDOUT,done', 'a late call is home again: who waits for its turn behind it is not ended by the wait — it is done', ag);
  ok(ar.told === 2 && ar.all === 'ETIMEDOUT,b,ETIMEDOUT,ETIMEDOUT', 'RED (the bound goes on in the line): it is ended while the disk answers', ar);
  // a running conversation's first command while a silent disk holds two starts: its agent gives up after half a minute, so one bound from its asking ends it
  const gate1 = () => { let open; const shut = new Promise((res) => { open = res; }); return { shut, open }; }, command = async (mod) => {
    const r2 = room(mod, { stepMs: PLACED }), h = hold((c) => c.name === 'mkdir' && c.p.startsWith(r2.data) && path.basename(c.p).startsWith('bk-')), active = new Map(), session = { cwd: r2.cwd, claudeSessionId: '55555555-2222-4333-8444-555555555555', backend: 'claude', name: 'made up' }; active.set('sess-late', session);
    const n0 = placed.size, starts = [1, 2].map(() => r2.be.envFor({ browserKey: key(), cwd: r2.cwd })), out2 = await waitFact(() => h.hits === 2, 'the two starts out'), keys = BK.create({ browserEnv: () => r2.be, keeper: () => null, activeSessions: active, log: quiet, readMeta: () => ({ webuiSessionId: 'sess-late', claudeSessionId: session.claudeSessionId }), persistMeta: () => { } });
    let v = null, bounds = 0; const p = keys.ensureBrowserKey(session, { sessionId: 'sess-late' }).then((x) => { v = x; }); await turns(20); const counts = placed.size - n0;
    while (!v && bounds < 5) { runOut(); bounds++; await turns(20); }
    h.release(); await Promise.all([p, ...starts]); return { out2, counts, bounds, why: v.why, moment: /^ask again in a moment/.test(v.remedy) };
  };
  const HEAD = '    if (first) begin();   // somebody waits for it with a clock of its own\n', cm = await command(BE), cmr = await command(over(red(LINE_F, HEAD, '', 'from-its-turn'), 'over-from-its-turn'));
  ok(cm.out2 && cm.counts === 3 && cm.bounds === 1 && cm.why === 'disk_unanswered' && cm.moment, 'two starts are out on a disk that does not answer: a running conversation\'s first browser command is told «ask again in a moment» by ONE bound, counted from its asking', cm);
  ok(cmr.out2 && cmr.counts === 2 && cmr.bounds === 2, `RED (its bound from its turn): it waits for the end of the two starts and then for its own, ${cmr.bounds} bounds`, cmr);
  const comesHome = async (L) => {
    const F = `made-up-${++nth}`, [a, b2] = [gate1(), gate1()], said = (p) => p.then((v) => v, (e) => e.code), A = said(L.step(F, (ask) => ask(() => a.shut), { ms: PLACED })); await turns(5); runOut(); await turns(5);   // over, its call late
    const C = said(L.step(F, (ask) => ask(() => b2.shut), { ms: PLACED, first: true })); await turns(5); const [was] = placed; a.open(); await turns(5); const [is] = placed, same = !!was && was === is && placed.size === 1; runOut(); b2.open(); return { same, all: [await A, await C].join() };
  };
  const hm = await comesHome(LINE), hmr = await comesHome(red(LINE_F, 'if (!first) { clearTimeout(timer); timer = null; }', 'clearTimeout(timer); timer = null;', 'a-command-counted-anew'));
  ok(hm.same && hm.all === 'ETIMEDOUT,ETIMEDOUT' && !hmr.same, 'and where the late call comes home while it waits, that one bound goes on; RED (counted anew, as a start\'s): it could wait for two', { hm, hmr });
  // who runs already goes before the starts that wait: each door of a running conversation's command, behind a start that stood there first
  const goes = async (mod, act) => {
    const r2 = room(mod), K = key(), F = path.resolve(r2.data), gates = [0, 0].map(() => { let open; const g4 = new Promise((res) => { open = res; }); return { g4, open }; }); await r2.be.envFor({ browserKey: K, cwd: r2.cwd });
    return watch(r2.dir, async () => {
      let order = '', ends = false; const ahead = gates.map((g4) => LINE.step(F, (ask) => ask(() => g4.g4), { ms: FAR })), start = LINE.step(F, async () => { order = DISK.calls.some((c) => c.p.startsWith(F)) ? 'it,a start' : 'a start,it'; }, { ms: FAR }), mine = act(r2.be, K, r2);   // whose call stands on that disk first: the one place that comes free serves one after the other
      await waitFact(() => act !== LATE_ENV || DISK.calls.some((c) => c.p.endsWith(B.USER_CONFIG_REL) && c.home), 'the look before its step'); await turns(20);
      gates[0].open(); Promise.all([start, mine]).then(() => { ends = true; }); await waitFact(() => ends, 'the two behind the one place'); gates[1].open(); await Promise.all([...ahead, start, mine]); return order;
    });
  };
  const LATE_ENV = (be, K, r2) => be.envFor({ browserKey: key(), cwd: r2.cwd, live: true });
  for (const [what, act, from, to] of [
    ['a helper\'s copy', (be, K) => be.childConfigFor(`${K}.1`), 'childConfigStep(childKey, ask), true)', 'childConfigStep(childKey, ask))'],
    ['a pin\'s file', (be, K) => be.repointPin(K, null), 'repointStep(browserKey, pinnedDir, ask), true)', 'repointStep(browserKey, pinnedDir, ask))'],
    ['whose folder its files name', (be, K) => be.resolvedProfileDir(K), '    }, true));\n  }', '    }));\n  }'],
    ['its late browser', LATE_ENV, 'localRung(key, { pinnedDir, cwd, configs }, ask), live)', 'localRung(key, { pinnedDir, cwd, configs }, ask))'],
    ['the look of a late key', (be) => be.keyNamed(key(), { live: true }), '    }, live);\n  }', '    });\n  }'],
  ]) {
    const w = await goes(BE, act), wr = await goes(red(ENV, from, to, `behind-${what.replace(/[^a-z]+/g, '-')}`), act);
    ok(w === 'it,a start' && wr === 'a start,it', `${what}, asked by a running conversation, goes before the start that waits (${w}); RED (in the line of the starts): ${wr}`, { w, wr });
  }
  // the pin's second step, a link's rung: between its two steps the two configs are read, and starts take the places meanwhile
  const linked = async (mod) => {
    const r2 = room(mod), K = key(), F = path.resolve(r2.data), [a, b2] = [gate1(), gate1()]; fs.mkdirSync(r2.be.configPathFor(K), { recursive: true });   // a folder where the config should be
    const rung = (await r2.be.envFor({ browserKey: K, cwd: r2.cwd })).variant, h = hold((c) => c.name === 'readFile' && c.p === path.join(r2.cwd, B.PROJECT_CONFIG_NAME));
    return watch(r2.dir, async () => {
      const pin = r2.be.repointPin(K, path.join(r2.dir, 'profile-made-up')); await waitFact(() => h.hits > 0, 'the configs read behind its first step');
      let order = ''; const ahead = [a, b2].map((g5) => LINE.step(F, (ask) => ask(() => g5.shut), { ms: FAR })), start = LINE.step(F, async () => { order = DISK.calls.some((c) => c.name === 'symlink') ? 'it,a start' : 'a start,it'; }, { ms: FAR });
      h.release(); await waitFact(() => h.had[0].home, 'the configs home'); await turns(20); b2.open(); await start; a.open(); const v = await pin; await Promise.all(ahead); return `${rung} ${v.ok} ${order}`;
    });
  };
  const lk2 = await linked(BE), lk2r = await linked(red(ENV, 'v.link, configs, ask), true)', 'v.link, configs, ask))', 'behind-a-pin-s-link'));
  ok(lk2 === 'C true it,a start' && lk2r === 'C true a start,it', `a pin's link too, its second step (${lk2}); RED (in the line of the starts): ${lk2r}`, { lk2, lk2r });
}

console.log('⑤ a call that is late');
{
  const late = async (mod) => {
    const r = room(mod, { stepMs: PLACED }), [K1, K2, K3] = [key(), key(), key()], h = hold((c) => (c.name === 'rename' || c.name === 'unlink') && c.p.startsWith(`${r.be.configPathFor(K1)}.tmp-`));
    const p1 = r.be.envFor({ browserKey: K1, cwd: r.cwd }); await waitFact(() => h.hits > 0, 'the rename to be held'); runOut(); const one = await p1;
    const two = await watch(r.data, async () => { let there = false; const p2 = r.be.envFor({ browserKey: K2, cwd: r.cwd }), over2 = p2.then(() => { there = true; }); await waitFact(() => there || placed.size > 0, 'the next start\'s own bound, or its end'); runOut(); await over2; return p2; }), asked = DISK.calls.length;
    const p3 = r.make({ stepMs: FAR }).envFor({ browserKey: K3, cwd: r.cwd }); await turns(20); const out = stillOut(h); h.release();
    const three = await p3; await waitFact(() => temps(r.be.ENV_DIR).length === 0, 'the late calls\' temp gone');
    return { one: one.variant, two: two.variant, unanswered: two.unanswered === true, asked, out, three: three.variant, third: whole(three.configPath), first: whole(r.be.configPathFor(K1)) || !fs.existsSync(r.be.configPathFor(K1)), temps: temps(r.be.ENV_DIR) };
  };
  const g = await late(BE), r = await late(over(M.load(LINE_F, anchored(anchored(text(LINE_F), 'for (const p of calls) d.late.add(p); ', '', 'late-forgotten'), ' if (over) d.late.add(call);', '', 'late-forgotten'), 'late-forgotten'), 'over-late-forgotten'));
  ok(g.out && g.one === null && g.two === null && g.unanswered && g.asked === 0, `while one call is late the next start asks that disk nothing (${g.asked} calls) and ends by its own bound, with no browser named`, g);
  ok(g.three === 'D' && g.third && g.first && g.temps.length === 0, 'once it is home the start that waited inside its bound goes on; what came home late left a whole file or none, and no temp', g);
  ok(r.asked > 0, `RED (the late call forgotten): the next start asks the disk that does not answer (${r.asked} calls)`, r);
  const opened = async (mod) => {
    const r2 = room(mod, { stepMs: PLACED }), K = key(), h = hold((c) => c.name === 'open' && c.p.startsWith(`${r2.be.configPathFor(K)}.tmp-`));
    const p = r2.be.envFor({ browserKey: K, cwd: r2.cwd }); await waitFact(() => h.hits > 0, 'the open to be held'); runOut(); await p; h.release();
    await waitFact(() => h.had.length === 1 && h.had[0].home, 'the late open'); await (mod === BE ? waitFact(() => temps(r2.be.ENV_DIR).length === 0, 'the temp gone') : sleep(150));
    const left = temps(r2.be.ENV_DIR).length; if (mod !== BE) await h.had[0].out.close();   // the red copy left it open
    return left;
  };
  const o = await opened(BE), ro = await opened(red(ENV, "if (ask.over() && h && typeof h.close === 'function') ask(", "if (false) ask(", 'late-open-left'));
  ok(o === 0 && ro === 1, `an open that comes home past the bound is closed and its temp taken away (${o} left); RED (not looked at): ${ro} left`, { o, ro });
}

console.log('⑥ eighty starts in one folder that never answers');
{
  const LOOKED = "raw: String(await LINE.look(p, (f) => (typeof readText === 'function' ? readText(f, own) : own(f)), { ms: lookMs }))";
  const eighty = async (mod, { comes = true, over: ends = false } = {}) => {
    const r = room(mod, { lookMs: PLACED }), silent = path.join(r.dir, 'silent'), pipe = path.join(silent, B.PROJECT_CONFIG_NAME), note = path.join(r.dir, 'another-file');
    fs.mkdirSync(silent); execFileSync('mkfifo', [pipe]); PIPES.add(pipe); fs.writeFileSync(note, 'made up'); fs.writeFileSync(path.join(r.cwd, B.PROJECT_CONFIG_NAME), JSON.stringify({ userAgent: 'made up' }));
    let other = null, file = null;
    return watch(r.dir, async () => {
      const ended = [], all = Array.from({ length: 80 }, () => r.be.envFor({ browserKey: key(), cwd: silent }).then((x) => { ended.push(x); }));
      const p = r.be.envFor({ browserKey: key(), cwd: r.cwd }).then((x) => { other = x; }), q = fs.promises.readFile(note, 'utf8').then((x) => { file = x; });
      for (let i = 0; ends && i < 4; i++) { await turns(20); runOut(); }
      await (comes ? waitFact(() => !!other && !!file, 'the others\' ends') : Promise.race([Promise.all([p, q]), sleep(600)]));
      const got = { asked: DISK.calls.filter((c) => c.name === 'readFile' && c.p === pipe).length, other: other && { variant: other.variant, keys: other.projectConfig.keys, error: other.projectConfig.error }, file };
      if (mod === BE) { await waitFact(() => got.asked > 0 || DISK.calls.some((c) => c.p === pipe), 'the look into the silent folder'); runOut(); await waitFact(() => ended.length === 80, 'the eighty ends'); }
      got.silent = ended.length; got.right = ended.filter((x) => x.variant === 'D' && String(x.projectConfig.error).startsWith('its folder did not answer in time')).length;
      // the pipe is opened by a writer and becomes a file: whoever still stands in it comes home, whoever comes later reads a file
      const fd = fs.openSync(pipe, 'r+'); fs.unlinkSync(pipe); fs.writeFileSync(pipe, '{}'); fs.closeSync(fd); PIPES.delete(pipe);
      await waitFact(() => { runOut(); return ended.length === 80 && !!other && !!file; }, 'every start home'); return got;
    });
  };
  const g = await eighty(BE);
  ok(g.asked === 1 && !!g.other && g.other.variant === 'D' && g.other.error === null && g.other.keys.join() === 'userAgent' && g.file === 'made up', `that folder is asked ${g.asked} time by the eighty; another conversation's own file is read and carried, and any other file read comes home`, g);
  ok(g.silent === 80 && g.right === 80, `each of the eighty ends (${g.right} of ${g.silent}) with its own config, and says that the project's file was not read`, g);
  const r1 = await eighty(red(ENV, LOOKED, "raw: String(await fs.promises.readFile(p, 'utf8'))", 'no-look'), { comes: false });
  ok(r1.asked === 80 && r1.other === null && r1.file === null, `RED (no look): it is asked ${r1.asked} times, every thread stands in it, and no other file read of the process comes home`, r1);
  const r2 = await eighty(over(red(LINE_F, '  let l = LOOKS.get(file);', '  let l = null;', 'nobody-joins'), 'over-nobody-joins'), { comes: false, over: true });
  ok(r2.asked === LINE.LOOKS_LATE && r2.other === null, `RED (nobody joins a look): each look there may be stands in the silent folder (${r2.asked}), the four threads of this process with them, and the other conversation has no start`, r2);
  // the looks themselves, over a reader of the scene's own: the bound from a look's own beginning; a late one asked by nobody else; no more than LOOKS_LATE reads late
  const said = (p) => p.then((v) => v, (e) => e.code), looks = async (L) => {
    const gates = new Map(), asked = [], file = (n) => path.join(ROOT, `look-${nth}-${n}`), read = (f) => { asked.push(f); return new Promise((ok2) => { gates.set(f, ok2); }); }, look = (n, ms = PLACED) => said(L.look(file(n), read, { ms }));
    nth++; const a = look('a', FAR), b = look('b', FAR), c = look('c'); await turns(5); const inLine = asked.length; runOut(); await turns(5);   // two are out by a bound nobody reaches; the third stands in the line while its own runs out
    gates.get(file('a'))('A'); await turns(5); gates.get(file('c'))?.('C'); gates.get(file('b'))('B'); const first = [await a, await b, await c].join();
    const late = ['d', 'e', 'f', 'g'].map((n) => look(n)); for (let i = 0; i < 3; i++) { await turns(5); runOut(); } const over4 = (await Promise.all(late)).join(), n4 = asked.length;
    const joined = look('d'), fifth = look('h'); await turns(5); const more = asked.length - n4; runOut(); const none = [await joined, await fifth].join();
    for (const n of ['d', 'e', 'f', 'g', 'h']) gates.get(file(n))?.('late'); await turns(5); const i = look('i'); await turns(5); gates.get(file('i'))?.('I'); await turns(5); runOut(); const then = await i, n6 = asked.length, six = ['j', 'k', 'l', 'm', 'n', 'o'].map((n) => look(n)); for (let r = 0; r < 4; r++) { await turns(5); runOut(); }
    const stand = asked.length - n6; await Promise.all(six); for (const n of ['j', 'k', 'l', 'm', 'n', 'o']) gates.get(file(n))?.('late'); await turns(5); return { inLine, first, over4, more, none, then, stand };
  };
  const lk = await looks(LINE), WAITS = 'LOOKS.set(file, l); lookLine.push(l); nextLook();';
  const lf = await looks(red(LINE_F, WAITS, `setTimeout(() => l.no(pastBound()), ms).unref?.(); ${WAITS}`, 'look-from-its-place')), lm = await looks(red(LINE_F, 'const LOOKS_LATE = 4;', 'const LOOKS_LATE = 1000;', 'looks-without-end'));
  const BOUND = 'const timer = setTimeout(goesLate, l.ms);', un = over(red(LINE_F, BOUND, 'const timer = setTimeout(goesLate, 1 << 30);', 'look-no-bound'), 'over-look-no-bound');
  ok(lk.inLine === 2 && lk.first === 'A,B,C', `a look that waited for its turn longer than its bound reads (${lk.first}); RED (counted from its asking): ${lf.first}`, { lk, lf }); ok(lf.first === 'A,B,ETIMEDOUT', 'RED (counted from its asking): the file of a folder that answers is «not read»', lf);
  ok(lk.over4 === 'ETIMEDOUT,ETIMEDOUT,ETIMEDOUT,ETIMEDOUT' && lk.more === 0 && lk.none === 'ETIMEDOUT,ETIMEDOUT' && lk.then === 'I', 'four reads late: a fifth file is not asked, nor one of the four again, and both are told so; once they are home a file is read again', lk);
  const lt = await looks(red(LINE_F, ' && looksOut + looksLate < LOOKS_LATE', '', 'the-late-counted-alone'));
  ok(lk.stand === LINE.LOOKS_LATE && lt.stand === LINE.LOOKS_LATE + 1, `six files of silent folders: ${lk.stand} of them are asked and no more, the late ones and those inside their bound together; RED (the late ones counted alone): ${lt.stand}`, { lk, lt });
  ok(lm.more === 1, `RED (no end to the late ones): the fifth stands in the pool too (${lm.more} more)`, lm);
  const one = async (mod) => { let x = null, home = () => { }; const r = room(mod, { lookMs: PLACED, readText: () => new Promise((_, no) => { home = () => no(Object.assign(new Error('made up'), { code: 'ENOENT' })); }) }), p = r.be.envFor({ browserKey: key(), cwd: r.cwd }).then((v) => { x = v; }); await (mod === BE ? waitFact(() => placed.size > 0, 'the look to begin') : turns(20)); runOut(); await (mod === BE ? p : Promise.race([p, sleep(200)])); const got = x; home(); await p; await turns(5);   /* it stands late in the hub's one shelf else: the scenes behind it count from none */ return got ? { variant: x.variant, unread: x.projectConfig.unread === true } : null; };
  const o1 = await one(BE), o2 = await one(un);
  ok(!!o1 && o1.variant === 'D' && o1.unread && o2 === null, 'a reader that never answers: the start goes on by the look\'s bound; RED (no bound on a look): it has no end', { o1, o2 });
  const answers = async (mod, readText) => { const r = room(mod, { readText }), x = await r.be.envFor({ browserKey: key(), cwd: r.cwd }); return { variant: x.variant, path: !!(x.projectConfig && x.projectConfig.path), keys: x.projectConfig.keys.join(), error: x.projectConfig.error }; };
  const fails = (code) => async () => { throw Object.assign(new Error('made up'), { code }); };
  const a = await answers(BE, async () => '{"userAgent":"made up"}'), hung = await answers(BE, fails('path-hung')), none = await answers(BE, fails('ENOENT'));
  const NO_FILE = "/^E[A-Z0-9]+$/.test(String(e.code || ''))", rh = await answers(red(ENV, NO_FILE, 'true', 'any-refusal-is-no-file'), fails('path-hung'));
  ok(a.keys === 'userAgent' && a.error === null && hung.variant === 'D' && hung.path && String(hung.error).includes('not read') && none.variant === 'D' && !none.path && none.error === null, 'the hub\'s file door is the reader: what it reads is layered, a folder it holds for hung is «not read» and said, a file that is not there is no file', { a, hung, none });
  ok(!rh.path && rh.error === null, 'RED (any refusal taken for «no file»): the hung folder\'s file is passed over in silence', rh);
  // the door itself (the hub's wiring): on an idle worker or not at all — behind a person's long copy the look would end that copy at its own bound
  const DOOR_AT = 'let hubFileDoor = () => null;', DOORED = `${DOOR_AT} hubFileDoor = () => globalThis.__startDiskDoor;`, doorOf = async (mod, code) => {
    const asked = []; globalThis.__startDiskDoor = { call: async (op, p, o) => { asked.push({ op, ...o }); if (code) throw Object.assign(new Error('made up'), typeof code === 'string' ? { code } : code); return { content: 'by a worker' }; } };
    try { return { got: await mod.browserEnvReads().readText('/made/up', async () => 'by itself').catch((e) => (e.stillOut ? 'still out' : e.code || 'home')), idle: asked.every((o) => o.idleOnly === true && o.timeoutMs < LINE.LOOK_MS), asked: asked.length }; } finally { delete globalThis.__startDiskDoor; }
  };
  const wired = M.load(WIRING, anchored(text(WIRING), DOOR_AT, DOORED, 'door-stood-in'), 'door-stood-in'), queued = M.load(WIRING, anchored(anchored(text(WIRING), DOOR_AT, DOORED, 'door-queued'), 'timeoutMs: 4000, idleOnly: true', 'timeoutMs: 4000', 'door-queued'), 'door-queued');
  const d0 = await doorOf(wired), d1 = await doorOf(wired, 'no-idle-worker'), d2 = await doorOf(wired, 'path-hung'), d3 = await doorOf(queued);
  ok(d0.got === 'by a worker' && d0.idle && d1.got === 'by itself' && d1.asked === 1 && d2.got === 'path-hung', 'the hub\'s file door asks an idle worker alone, by a bound shorter than the look\'s; none idle: the look reads by itself, off the loop; a folder held for hung stays refused', { d0, d1, d2 });
  ok(!d3.idle, 'RED (queued behind a busy one): said', d3);
  // a read that door ended by its own bound: its thread may stand in the folder yet, so it counts as late for a while; one never begun, or refused, does not
  const ends = { safeFsTimeout: true }, d4 = await doorOf(wired, ends), d5 = await doorOf(wired, { ...ends, notTaken: true }), d6 = await doorOf(M.load(WIRING, anchored(anchored(text(WIRING), DOOR_AT, DOORED, 'door-forgets'), 'e.stillOut = true;', '', 'door-forgets'), 'door-forgets'), ends);
  ok(d4.got === 'still out' && d5.got === 'home' && d2.got === 'path-hung' && d6.got === 'home', `a read that ran past the file door's own bound is told as still out (${d4.got}), one it never began is not (${d5.got}); RED (not told): ${d6.got}`, { d4, d5, d6 });
  const rested = async (L) => {
    const asked = [], n0 = ++nth, one = (n, read) => L.look(path.join(ROOT, `rest-${n0}-${n}`), () => { asked.push(n); return read(); }, { ms: FAR, rest: PLACED }).then((v) => v, (e) => (e.notAsked ? 'not asked' : e.pastBound ? 'late' : 'refused')), gone = () => Promise.reject(Object.assign(new Error('made up'), { stillOut: true }));
    const four = []; for (const n of [1, 2, 3, 4]) four.push(await one(n, gone)); await turns(5); const fifth = await one(5, async () => 'read'); runOut(); await turns(5); return { four: four.join(), fifth, then: await one(6, async () => 'read'), asked: asked.join() };
  };
  const rs = await rested(LINE), rr = await rested(red(LINE_F, 'if (!(e && e.stillOut)) return home();', 'return home();', 'home-by-its-bound'));
  ok(rs.four === 'refused,refused,refused,refused' && rs.fifth === 'not asked' && rs.then === 'read' && rs.asked === '1,2,3,4,6', 'four reads that door ended: a fifth folder is not asked for a while, and is told so; then it is asked again', rs);
  ok(rr.fifth === 'read' && rr.asked === '1,2,3,4,5,6', 'RED (such a read taken for home): the count bounds nothing, one worker after another goes into silent folders', rr);
  // four silent projects: a fifth conversation's own folder was never asked, and is not blamed; the person's own config is read all the same
  const fifth = async (mod) => {
    const gates = [], lines = [], r = room(mod, { lookMs: PLACED, log: { ...quiet, warn: (m) => lines.push(String(m)) }, readText: (p, own) => (p.includes('silent-') ? new Promise((_, no) => { gates.push(() => no(Object.assign(new Error('made up'), { code: 'ENOENT' }))); }) : own(p)) });
    const four = [1, 2, 3, 4].map((n) => r.be.envFor({ browserKey: key(), cwd: path.join(r.dir, `silent-${n}`) })); for (const n of [2, 4]) { await waitFact(() => gates.length === n, 'two more looks'); await turns(5); runOut(); }
    const late = await Promise.all(four), x = await r.be.envFor({ browserKey: key(), cwd: r.cwd }); for (const g of gates) g(); await turns(5);
    return { late: late.map((v) => String(v.projectConfig && v.projectConfig.error).split(' — ')[0]), variant: x.variant, own: whole(x.configPath), error: String(x.projectConfig && x.projectConfig.error), told: lines.filter((s) => /is not known — its folder did not answer in time — not read .* does not apply to this conversation's browser until it is started again/.test(s)).length };
  };
  const fi = await fifth(BE), fb = await fifth(red(ENV, "e && e.notAsked ? 'not asked:", "false ? 'not asked:", 'blames-the-folder')), fs1 = await fifth(over(red(LINE_F, 'const look = looks(), lookHome = looks();', 'const look = looks(), lookHome = look;', 'one-shelf'), 'over-one-shelf'));
  ok(fi.late.every((e) => e === 'its folder did not answer in time') && fi.told === 4 && fi.error.startsWith('not asked: other project folders do not answer (put the keys'), 'four projects whose folders are silent are each said so, in the journal too; a fifth whose folder was never asked is told that others do not answer', fi);
  ok(fb.error.startsWith('its folder did not answer'), 'RED (one sentence for both): a folder nobody asked is said not to have answered', { error: fb.error });
  ok(fi.variant === 'D' && fi.own && fs1.variant === null, 'the person\'s own config is read beside them, on a shelf of its own; RED (one shelf): a start with sound disks has no browser named', { fi, fs1 });
  // the person's own config on a home that does not answer: that start alone ends, and nobody waits for the data folder's disk
  const HOME_READ = "JSON.parse(await LINE.lookHome(path.join(homeDir, B.USER_CONFIG_REL), (f) => fs.promises.readFile(f, 'utf8'), { ms: homeMs })) || {}", IN_STEP = "JSON.parse(await onDisk((ask) => ask(() => fs.promises.readFile(path.join(homeDir, B.USER_CONFIG_REL), 'utf8')))) || {}";
  const homeless = async (mod) => {
    const r = room(mod, { stepMs: PLACED, homeMs: PLACED }), other = path.join(r.dir, 'home-2'), F = path.join(r.home, B.USER_CONFIG_REL), h = hold((c) => c.name === 'readFile' && c.p === F); fs.cpSync(r.home, other, { recursive: true });
    const p = r.be.envFor({ browserKey: key(), cwd: r.cwd }); await waitFact(() => h.hits > 0, 'the person\'s own config asked for'); runOut(); const x = await p;
    let y = null; const q = r.make({ stepMs: PLACED, homeDir: other }).envFor({ browserKey: key(), cwd: r.cwd }).then((v) => { y = v; }); await (mod === BE ? waitFact(() => !!y, 'the other start\'s end') : Promise.race([q, sleep(300)])); const got = { one: x.variant, unanswered: x.unanswered === true, other: y && y.variant, out: stillOut(h) };
    h.release(); await q; return got;
  };
  const ho = await homeless(BE), hr = await homeless(red(ENV, HOME_READ, IN_STEP, 'home-in-the-step'));
  ok(ho.out && ho.one === null && ho.unanswered && ho.other === 'D', 'a home that does not answer: the start that reads it ends with no browser named, and the data folder\'s disk serves the next one', ho);
  ok(hr.out && hr.other === null, 'RED (read inside the data folder\'s step): every start of the hub waits behind a home that is silent', hr);
}

console.log('⑦ two at once');
{
  const NO_LINE = red(ENV, 'const inLine = (key, work) => LINE.inLine(FOLDER, B.parentKeyOf(String(key)), work)', 'const inLine = (key, work) => Promise.resolve().then(work)', 'no-line');
  const wait = (mod) => (mod === BE ? 80 : 5000);   // the right one has no answer to wait for; a red's comes at once
  const pinned = async (mod) => {
    const r = room(mod), K = key(), dir = path.join(r.dir, 'profile-made-up'); await r.be.envFor({ browserKey: K, cwd: r.cwd });
    const h = hold(toConfig(r.be, K), { once: true }), s = r.be.envFor({ browserKey: K, cwd: r.cwd }); await waitFact(() => h.hits > 0, 'the start\'s rename to be held');
    let pin = null; const q = r.make().repointPin(K, dir).then((x) => { pin = x; }); await Promise.race([q, sleep(wait(mod))]); const early = !!pin;
    h.release(); await s; await q; return { early, ok: !!pin && pin.ok, profile: (read(r.be.configPathFor(K)) || {}).profile === dir };
  };
  const g = await pinned(BE), r = await pinned(NO_LINE);
  ok(!g.early && g.ok && g.profile, 'a pin set while a start of its conversation still writes (by the hub\'s other instance): it waits for that file and edits it — the pin stands', g);
  ok(r.early && r.ok && !r.profile, 'RED (no line): the pin answers «done», and the start\'s rename takes it away', r);
  const twice = async (mod) => {
    const r2 = room(mod), K = key(), h = hold(toConfig(r2.be, K), { once: true }), s = r2.be.envFor({ browserKey: K, cwd: r2.cwd }); await waitFact(() => h.hits > 0, 'the first start\'s rename to be held');
    let two = null; const q = r2.make().envFor({ browserKey: K, cwd: r2.cwd }).then((x) => { two = x; }); await Promise.race([q, sleep(wait(mod))]); const early = !!two;
    h.release(); const one = await s; await q; return { early, one: one.variant, two: two && two.variant, whole: whole(r2.be.configPathFor(K)), temps: temps(r2.be.ENV_DIR) };
  };
  const t = await twice(BE), rt = await twice(NO_LINE);
  ok(!t.early && t.one === 'D' && t.two === 'D' && t.whole && t.temps.length === 0, 'two starts of one conversation at once: the second begins behind the first, one whole file stands', t);
  ok(rt.early, 'RED (no line): the second writes over the file the first is about to name', rt);
  const HOURS = new Date(Date.now() - 3 * 3600e3), old = (p) => fs.utimesSync(p, HOURS, HOURS);
  const swept = async (mod) => {
    const r3 = room(mod), K = key(); await r3.be.envFor({ browserKey: K, cwd: r3.cwd }); old(r3.be.configPathFor(K));
    const h = hold((c) => c.name === 'rename' && c.p === r3.be.configPathFor(K), { once: true }), w = r3.be.sweep(() => new Set()); await waitFact(() => h.hits > 0, 'the sweep\'s rename to be held');
    let s = null; const q = r3.make().envFor({ browserKey: K, cwd: r3.cwd }).then((x) => { s = x; }); await Promise.race([q, sleep(wait(mod))]); const early = !!s;
    h.release(); const v = await w; await q; return { early, variant: s && s.variant, stands: whole(r3.be.configPathFor(K)), swept: v.swept };
  };
  const sw = await swept(BE), rs = await swept(NO_LINE);
  ok(!sw.early && sw.swept === 1 && sw.variant === 'D' && sw.stands, 'a start of a conversation whose old config the sweep is moving aside: it waits, and its own file stands', sw);
  ok(rs.early && rs.variant === 'D' && !rs.stands, 'RED (no line): the sweep takes the new file away under the program that was handed it', rs);
  const folder = async (mod) => {
    const r4 = room(mod), K = key(), dir = r4.be.scratchDirFor(K); fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(dir, 'sign-ins'), 'made up'); old(dir);
    const h = hold(toConfig(r4.be, K)), s = r4.be.envFor({ browserKey: K, cwd: r4.cwd }); await waitFact(() => h.hits > 0, 'the start\'s rename to be held');
    let v = null; const w = r4.make().sweep(() => new Set()).then((y) => { v = y; }); await waitFact(() => !!v, 'the sweep\'s end'); h.release(); const x = await s; await w;
    return { variant: x.variant, names: x.kept && x.kept.dir === dir, stands: names(dir).join(), swept: v.swept };
  };
  const f = await folder(BE), rf = await folder(red(ENV, ' || (!mine && LINE.taken(FOLDER, key))', '', 'not-asked-who-comes'));
  ok(f.names && f.stands === 'sign-ins' && f.swept === 0, 'the sweep passes while a start of an old conversation is on its way: its folder of sign-ins stays', f);
  ok(rf.names && rf.stands === '' && rf.swept === 1, 'RED (the sweep does not ask who is on the way): the folder goes, and the config names it', rf);
  // the kept store's own removal (its hourly pass, its bounds) of a folder whose conversation comes back
  const KEPT_F = 'src/server/browser-kept.js', KEPT = require(at(KEPT_F)), STOPPED = (now) => ({ ephemeralFor: () => (now.runs ? { live: true, state: 'running' } : { live: false, state: 'stopped' }), profileDirRegistered: () => now.taken === true, registeredDirs: () => [], list: () => ({ profiles: [] }) });
  const kept = (mod) => {
    const r5 = room(BE), K = key(), at5 = {}; let clock = 1e6; const S = mod.create({ dataDir: r5.data, keeper: () => STOPPED(at5), liveKeys: () => new Set(), bindings: require(at('src/server/browser-bindings.js')).create({ dataDir: r5.data, log: quiet }), log: quiet, sweepEveryMs: 0, thereEveryMs: 0, graceMs: 1, now: () => clock });
    const dir = S.dirOf(K); S.noteStart(K, { hasDir: true }); S.noteStop(K, {}); clock += 3600e3; fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(dir, 'sign-ins'), 'made up'); return { r5, K, S, dir, now: at5 };
  };
  const spared = async (mod) => {
    const { r5, K, S, dir } = kept(mod), h = hold(toConfig(r5.be, K)), s = r5.be.envFor({ browserKey: K, cwd: r5.cwd }); await waitFact(() => h.hits > 0, 'the start\'s rename to be held');
    let v = null; const w = S.sweep().then((x) => { v = x; }); await (mod === KEPT ? waitFact(() => !!v, 'the kept store\'s pass') : Promise.race([w, sleep(500)]));
    h.release(); const x = await s; await w; try { S.shutdown(); } catch { } return { names: x.kept && x.kept.dir === dir, stands: names(dir).join() };
  };
  const ks = await spared(KEPT), kr = await spared(red(KEPT_F, '    if (LINE.taken(FOLDER, bk, mine)) return true;', '', 'kept-not-asked-who-comes'));
  ok(ks.names && ks.stands.includes('sign-ins'), 'the kept store\'s pass meets a start on its way: the folder of sign-ins stays', ks);
  ok(kr.names && !kr.stands.includes('sign-ins'), 'RED (the kept store does not ask who is on the way): the folder goes, and the config names it', kr);
  const met = async (mod) => {
    const { r5, K, S, dir } = kept(mod), h = hold((c) => c.name === 'rename' && c.p === dir, { once: true }), w = S.sweep(); await waitFact(() => h.hits > 0, 'the removal\'s rename to be held');
    let x = null; const s = r5.be.envFor({ browserKey: K, cwd: r5.cwd }).then((y) => { x = y; }); await (mod === KEPT ? Promise.race([s, sleep(80)]) : waitFact(() => !!x, 'the start that does not wait')); const early = !!x;
    h.release(); await w; await s; try { S.shutdown(); } catch { } return { early, names: x.kept && x.kept.dir === dir, there: fs.existsSync(dir) };
  };
  const km = await met(KEPT), kn = await met(red(KEPT_F, "await LINE.inLine(FOLDER, bk, () => LINE.step(FOLDER, (ask) => ((since = askedAgain()) ? null : moveAside(d, 'removing', ask)))).catch((err) => { late = !!(err && err.pastBound); return false; })", "await moveAside(d, 'removing')", 'kept-out-of-line'));
  ok(!km.early && km.names && km.there, 'a start that meets such a removal half done waits for it, and makes its folder anew', km);
  ok(kn.early && kn.names && !kn.there, 'RED (the removal out of the line): the config names a folder that is gone', kn);
  // …and it is asked again in the turn of its rename: what came while the removal stood in the line and waited for a place on the disk
  const meanwhile = async (mod, what) => {
    const { r5, K, S, dir, now } = kept(mod), F = path.resolve(r5.data); let open; const g6 = new Promise((res) => { open = res; }), ahead = [1, 2].map(() => LINE.step(F, (ask) => ask(() => g6), { ms: FAR }));
    const w = what === 'a start' || what === 'a profile' ? S.sweep() : S.forget(K).then(() => 'forgotten', (e) => e.code); await waitFact(() => LINE.taken(F, K), 'the removal in the line'); await turns(20);
    let s = null; if (what === 'a browser') now.runs = true; else if (what === 'a profile') now.taken = true; else s = r5.be.envFor({ browserKey: K, cwd: r5.cwd });
    open(); await Promise.all(ahead); const told = await w; if (s) await s; const got = { stands: names(dir).includes('sign-ins'), row: S.has(K), told: typeof told === 'string' ? told : null }; try { S.shutdown(); } catch { } return got;
  };
  const ONCE = red(KEPT_F, '((since = askedAgain()) ? null : moveAside(d, \'removing\', ask))', 'moveAside(d, \'removing\', ask)', 'kept-asked-once');
  for (const what of ['a browser', 'a start', 'a profile']) {
    const a = await meanwhile(KEPT, what), b = await meanwhile(ONCE, what), did = { 'a browser': 'its browser is opened', 'a start': 'its conversation is started', 'a profile': 'a profile takes its folder' }[what];
    ok(a.stands && a.row && (what !== 'a browser' || a.told === 'kept_live'), `while a removal waits for the disk ${did}: the folder of sign-ins stays`, a); ok(!b.stands, `RED (asked before the wait alone), ${did}: the folder is gone`, b);
  }
  // a rename that did not come home by the bound: whether the browser was forgotten is not known yet, and that is what the person is told
  const unsure = async (mod) => {
    const { K, S, dir } = kept(mod), h = hold((c) => c.name === 'rename' && c.p === dir, { once: true }); ENDED.add(LINE.STEP_MS);
    try { const p = S.forget(K).then(() => ({ code: 'forgotten' }), (e) => ({ code: e.code, words: e.message })); await waitFact(() => h.hits > 0, 'the removal\'s rename to be held'); runOut(); const v = await p, row = S.has(K); h.release(); await waitFact(() => h.had[0].home, 'the late rename'); return { ...v, row }; } finally { ENDED.delete(LINE.STEP_MS); try { S.shutdown(); } catch { } }
  };
  const uk = await unsure(KEPT), ur = await unsure(red(KEPT_F, 'catch (e) { if (e && e.pastBound) throw e; if', 'catch (e) { if', 'kept-late-is-refused'));
  ok(uk.code === 'kept_unconfirmed' && uk.row && /is not known yet: .* did not answer in time — its row stays; forget it again in a moment$/.test(uk.words), 'a forget whose rename the disk does not answer: «not known yet», and its row stays', uk);
  ok(ur.code === 'forget_failed' && /could not be moved aside/.test(ur.words), 'RED (late taken for refused): the person is told that it could not be, while the rename may still land', ur);
  // a browser prepared without its project's rules is told where it is used: to the agent once, behind any other word of that start, on the card while its files stand
  const rules = kept(KEPT), RU = 'project_rules_unread', notes = () => [rules.S.takeStartNote(rules.K), rules.S.startWord(rules.K)].join(); rules.S.noteStartCode(rules.K, 'record_unread'); rules.S.noteRules(rules.K, true);
  const said7 = [notes(), notes(), notes()]; rules.S.noteStart(rules.K, { hasDir: true }); rules.S.noteRules(rules.K, false); said7.push(notes()); try { rules.S.shutdown(); } catch { }
  ok(said7[0] === 'record_unread,record_unread' && said7[1].startsWith(`${RU},`) && said7[2].startsWith(',') && !said7[3].includes(RU), 'the project\'s unread rules are told once, behind the start\'s other word; read at the next start, they leave', said7);
  const ruled = async (mod) => {
    const rows = [], active = new Map(), session = { cwd: '/made/up/project', claudeSessionId: '55555555-2222-4333-8444-555555555555', backend: 'claude', name: 'made up' }, r7 = room(BE, { readText: async () => { throw new Error('made up'); } }); active.set('sess-late', session);
    const v = await mod.create({ browserEnv: () => r7.be, keeper: () => ({ keptStore: () => ({ startOrder: () => ({ done: true }), noteRules: (k, unread) => rows.push([k, unread]) }) }), activeSessions: active, log: quiet, readMeta: () => ({ webuiSessionId: 'sess-late', claudeSessionId: session.claudeSessionId }), persistMeta: () => { } }).ensureBrowserKey(session, { sessionId: 'sess-late' });
    return { ok: v.ok, rows: rows.map(([k, unread]) => `${k === v.key} ${unread}`).join() };
  };
  const ru = await ruled(BK), rru = await ruled(red(KEY_F, '?.noteRules?.(key, !!(env.projectConfig && env.projectConfig.unread))', '', 'rules-in-the-journal-alone'));
  ok(ru.ok && ru.rows === 'true true' && rru.ok && rru.rows === '', 'the one writer of a conversation\'s key notes it with the key; RED (the journal alone has it): nobody is told', { ru, rru });
  // a sidecar whose write lands while its age is read
  const SWR = require(at('src/store-writer.js')).storeWriter(), sidecar = async (mod) => {
    const r6 = room(mod), K = key(), f = r6.be.cwdPathFor(K); fs.mkdirSync(r6.be.ENV_DIR, { recursive: true }); fs.writeFileSync(f, '{"cwd":null}'); old(f);
    let owed = true, looks2 = 0; const real = SWR.pending; SWR.pending = (p) => (p === f ? owed : real.call(SWR, p)); const h = hold((c) => c.name === 'lstat' && c.p === f && ++looks2 === 2);
    try { let v = null; const w = r6.be.sweep(() => new Set()).then((y) => { v = y; }); await waitFact(() => !!v || h.hits > 0, 'the sweep at the sidecar'); owed = false; h.release(); await w; return { stands: fs.existsSync(f), spared: v.owedSpared }; } finally { SWR.pending = real; }
  };
  const sc = await sidecar(BE), sr = await sidecar(red(ENV, "      if (name.endsWith('.cwd') && owed(false)) { tally.owedSpared++; return null; }", '', 'age-before-owed'));
  ok(sc.stands && sc.spared === 1 && !sr.stands, 'a sidecar whose write lands while the sweep reads its age stays; RED (its age read first): it goes', { sc, sr });
}

console.log('⑧ a start given up while it waits');
{
  const refuse = (hub) => hub.put('refuses', 'ENOSPC');
  const g = await started(WS, { meanwhile: refuse }), r = await started(NOT_AWAITED, { meanwhile: refuse });
  ok(g.held && g.hub.starts.length === 0 && g.hub.active.size === 0 && (g.x.error || {}).code === 'record-not-saved' && g.configs.join() === 'true' && g.temps.length === 0, 'the start is refused behind the wait: no program starts, no conversation stands, and what it wrote is whole', { ...g.said, configs: g.configs, temps: g.temps });
  ok(r.held && r.inWait === 1, 'RED (the create does not wait): its program runs before anybody could give it up', { ...r.said, inWait: r.inWait });
  // the hub ends in the middle of the write: the folder as it stands there is what the next hub meets
  const cut = async (mod, link = false) => {
    const a = room(BE), next = room(mod), K = key(), h = hold(link ? (c) => c.name === 'rename' && c.to === a.be.linkPathFor(K) : toConfig(a.be, K)); if (link) fs.mkdirSync(a.be.configPathFor(K), { recursive: true });   // (a folder where the config should be: the link's rung)
    const p = a.be.envFor({ browserKey: K, cwd: a.cwd }); await waitFact(() => h.hits > 0, 'the rename to be held');
    fs.cpSync(a.data, next.data, { recursive: true }); h.release(); await p;
    const found = { config: fs.existsSync(link ? next.be.linkPathFor(K) : next.be.configPathFor(K)), temps: temps(next.be.ENV_DIR).length };
    const young = await next.be.sweep(() => new Set()), stays = temps(next.be.ENV_DIR).length; await next.be.sweep(() => new Set(), { graceMs: 0 });
    return { ...found, young: young.swept, stays, left: temps(next.be.ENV_DIR).length };
  };
  const c = await cut(BE), rc = await cut(red(ENV, 'const CUT_SHORT = /^bk-', 'const CUT_SHORT = /^never-bk-', 'temps-unknown'));
  ok(!c.config && c.temps === 1 && c.stays === 1 && c.left === 0, 'the hub ends in the middle of a write: the config\'s name stands on nothing half; the next hub leaves the young temp and takes the old one away', c);
  ok(rc.temps === 1 && rc.left === 1, 'RED (such a temp not known): it stays for ever', rc);
  const cl = await cut(BE, true), rl2 = await cut(red(ENV, '(?:json\\.tmp|profile\\.swap)-', '(?:json\\.tmp)-', 'link-temps-unknown'), true);
  ok(!cl.config && cl.temps === 1 && cl.stays === 1 && cl.left === 0 && rl2.temps === 1 && rl2.left === 1, 'the same for a link cut in the middle; RED (its temp not known): it stays for ever', { cl, rl2 });
}

console.log('⑨ asked again behind the wait');
{
  const CID = '11111111-2222-4333-8444-555555555555', OTHER = '99999999-2222-4333-8444-555555555555', data = { resume: true, resumeId: CID, ignoreNoConvo: true };
  const taken = async (ws, ends = false) => {
    const K = key(), other = (hub) => hub.active.set('sess-another', { _browserKey: K, claudeSessionId: OTHER, backend: 'claude', name: 'made up', clients: new Set() });
    const before = (hub) => { require(at('src/server/browser-bindings.js')).create({ dataDir: hub.at('.'), log: quiet }).record(CID, K); if (ends) other(hub); };
    const s = await started(ws, { data, before, meanwhile: (hub) => { if (ends) hub.active.delete('sess-another'); else other(hub); } });
    const mine = [...s.hub.active.entries()].find(([id]) => id !== 'sess-another');
    return { ...s.said, held: s.held, starts: s.hub.starts.length, K, key: mine ? mine[1]._browserKey : null };
  };
  const ASKED = 'if (held === !!priorHolder || (!held && !first)) break;', g = await taken(WS), r = await taken(red(CREATE, ASKED, 'break;', 'asked-once'));
  ok(g.held && g.starts === 1 && B.isBrowserKey(g.key) && g.key !== g.K, 'a resume whose browser key another live session took while its config was written: it gets a key of its own', g);
  ok(r.held && r.starts === 1 && r.key === r.K, 'RED (asked once, before the wait): two live conversations hold one browser key', r);
  const back = await taken(WS, true), rback = await taken(red(CREATE, ASKED, 'if (!held || priorHolder) break;', 'asked-one-way'), true);
  ok(back.held && back.starts === 1 && back.key === back.K, 'a resume whose key another session held, which ended while the config was written: it has its own key again', back);
  ok(rback.held && rback.starts === 1 && rback.key !== rback.K, 'RED (asked in one direction only): it runs beside a key that nobody holds', rback);
  const gone = async (mod) => {
    const rm = room(), active = new Map(), saved = [], session = { cwd: rm.cwd, claudeSessionId: CID, backend: 'claude', name: 'made up' }; active.set('sess-late', session);
    const keys = mod.create({ browserEnv: () => rm.be, keeper: () => null, activeSessions: active, log: quiet, readMeta: (s) => ({ webuiSessionId: 'sess-late', claudeSessionId: s.claudeSessionId }), persistMeta: (s, patch) => saved.push(patch) });
    const h = hold((c) => c.name === 'rename' && path.dirname(c.to) === rm.be.ENV_DIR), p = keys.ensureBrowserKey(session, { sessionId: 'sess-late' }); const held = await waitFact(() => h.hits > 0, 'the late key\'s config to be held');
    active.delete('sess-late'); h.release(); const v = await p; return { held, ok: v.ok, why: v.why, key: session._browserKey || null, saved: saved.length };
  };
  const FACTS = '    const f = factsFor(session, sessionId);';
  const l = await gone(BK), rl = await gone(red(KEY_F, FACTS, '    const f = made ? { ...factsFor(session, sessionId), live: true } : factsFor(session, sessionId);', 'who-lives-asked-once'));
  ok(l.held && l.ok === false && l.why === 'session_gone' && l.key === null && l.saved === 0, 'a conversation that ended while its late key was made: no key is given, nothing is saved', l);
  ok(rl.held && rl.ok === true && rl.key !== null, 'RED (who lives asked before the wait alone): a key is given to a conversation that is gone', rl);
  // the conversation's folder changes while its files are written: they are made anew for the folder it is in; one that changes at every try ends the ask
  const moves = async (mod, n) => {
    const session = { cwd: '/made/up/0', claudeSessionId: CID, backend: 'claude', name: 'made up' }, asked = [], active = new Map([['sess-late', session]]), env = { envFor: async ({ cwd }) => { asked.push(cwd); if (asked.length <= n) session.cwd = `/made/up/${asked.length}`; return { variant: 'D', pairs: [], configPath: cwd }; }, keyNamed: async () => false, isolationOn: () => true };
    const v = await mod.create({ browserEnv: () => env, keeper: () => null, activeSessions: active, log: quiet, readMeta: () => ({ webuiSessionId: 'sess-late', claudeSessionId: CID }), persistMeta: () => { } }).ensureBrowserKey(session, { sessionId: 'sess-late' }); return { ok: v.ok, why: v.why || null, asked: asked.length, last: asked[asked.length - 1], cwd: session.cwd };
  };
  const mv = await moves(BK, 1), ms = await moves(BK, 1 << 20), mr = await moves(red(KEY_F, " || made.cwd !== (typeof session.cwd === 'string' ? session.cwd : null)", '', 'folder-asked-once'), 1);
  ok(mv.ok && mv.asked === 2 && mv.last === mv.cwd && !ms.ok && ms.why === 'unavailable' && ms.asked === 3, 'a conversation whose folder changed while its browser\'s files were written: they are made for the folder it is in; one that moves at every try is told so after three', { mv, ms });
  ok(mr.ok && mr.asked === 1 && mr.last !== mr.cwd, 'RED (the folder read before the wait alone): its browser has the rules of a folder it left', mr);
}

console.log('⑩ two asks of one conversation with no key yet');
{
  const both = async (mod) => {
    const rm = room(), active = new Map(), session = { cwd: rm.cwd, claudeSessionId: '22222222-2222-4333-8444-555555555555', backend: 'claude', name: 'made up' }; active.set('sess-late', session);
    const keys = mod.create({ browserEnv: () => rm.be, keeper: () => null, activeSessions: active, log: quiet, readMeta: (s) => ({ webuiSessionId: 'sess-late', claudeSessionId: s.claudeSessionId }), persistMeta: () => { } });
    return watch(rm.data, async () => { const [a, b] = await Promise.all([1, 2].map(() => keys.ensureBrowserKey(session, { sessionId: 'sess-late' }))); return { a: [a.ok, a.minted], b: [b.ok, b.minted], one: a.key === b.key && a.key === session._browserKey, configs: names(rm.be.ENV_DIR).filter((n) => n.endsWith('.json') && n.startsWith('bk-')).length, sync: [...DISK.sync] }; });
  };
  const g = await both(BK), r = await both(red(KEY_F, "    if (out) { const r = await out; return r && r.ok ? { ok: true, key: r.key, minted: false } : r; }\n", '', 'no-flight'));
  ok(g.a.join() === 'true,true' && g.b.join() === 'true,false' && g.one && g.configs === 1 && g.sync.length === 0, 'both get the one key, minted once; one config is written, and nothing on the loop', g);
  ok(r.configs === 2, `RED (no flight): ${r.configs} keys are made for one conversation, one of them nobody's`, r);
  // the kept browsers' notes and the conversations' records send a first command away once, and remember whom until they answer: a flight that asked again behind its wait was sent away at every command
  const sent = async (mod, who) => {
    const rm = room(), active = new Map(), session = { cwd: rm.cwd, claudeSessionId: '22222222-2222-4333-8444-555555555555', backend: 'claude', name: 'made up' }; active.set('sess-late', session);
    let asked = 0, away = false; const door = () => { asked++; away = !away; return away ? { done: false, waiting: true, code: 'made-up' } : { done: true }; }, open = () => ({ done: true });
    const keys = mod.create({ browserEnv: () => ({ ...rm.be, recordOrder: who === 'records' ? door : open }), keeper: () => ({ keptStore: () => ({ startOrder: who === 'kept' ? door : open }) }), activeSessions: active, log: quiet, readMeta: (s) => ({ webuiSessionId: 'sess-late', claudeSessionId: s.claudeSessionId }), persistMeta: () => { } });
    const told = []; for (let i = 0; i < 4 && told[told.length - 1] !== 'a key'; i++) { const a = await keys.ensureBrowserKey(session, { sessionId: 'sess-late' }); told.push(a.ok ? 'a key' : a.why); }
    return { told: told.join(), asked };
  };
  const recs = await sent(BK, 'records'), kept = await sent(BK, 'kept'), rrecs = await sent(red(KEY_F, 'const recs = told ? told.recs : (', 'const recs = (', 'records-asked-again'), 'records'), rkept = await sent(red(KEY_F, 'let order = told ? told.order : !v.reuse', 'let order = !v.reuse', 'notes-asked-again'), 'kept');
  ok(recs.told === 'records_reading,a key' && kept.told === 'kept_reconciling,a key' && recs.asked === 2 && kept.asked === 2, 'a first command sent away once, by the records or by the kept browsers\' notes: the next one has its key; each is asked once a flight', { recs, kept });
  ok(rrecs.told === Array(4).fill('records_reading').join() && rkept.told === Array(4).fill('kept_reconciling').join(), 'RED (asked again behind the wait, one and then the other): sent away at every command, for good', { rrecs, rkept });
}

console.log('⑪ 0600 and 0700 from the first moment');
{
  const modes = async (mod) => {
    const r = room(mod), files = new Set(), dirs = new Set(), was = process.umask(0);
    DISK.after = (c) => { if (!c.p.startsWith(r.data)) return; const m = () => (fs.statSync(c.p).mode & 0o777).toString(8); if (c.name === 'open') files.add(m()); if (c.name === 'mkdir') dirs.add(m()); };
    try { const K = key(); await r.be.envFor({ browserKey: K, cwd: r.cwd }); await r.be.childConfigFor(`${K}.1`); await r.be.repointPin(K, path.join(r.dir, 'profile-made-up')); } finally { process.umask(was); DISK.after = null; }
    return { files: [...files].join(), dirs: [...dirs].join() };
  };
  const g = await modes(BE), rf = await modes(red(ENV, "{ mode: FILE_MODE, where: 'a browser config'", "{ where: 'a browser config'", 'no-file-mode')), rd = await modes(red(ENV, 'fs.promises.mkdir(d, { recursive: true, mode: DIR_MODE })', 'fs.promises.mkdir(d, { recursive: true })', 'no-folder-mode'));
  ok(g.files === '600' && g.dirs === '700', `under an open umask each file is ${g.files} as it is opened and each folder ${g.dirs} as it is made`, g);
  ok(rf.files !== '600' && rd.dirs.includes('777'), `RED (no mode at the open): ${rf.files} · RED (no mode at the making): ${rd.dirs} at the first moment`, { rf, rd });
}

console.log('⑫ the wiring');
{
  ok(LINE.STEP_MS === 20000 && LINE.STEPS_OUT === 2 && LINE.LOOK_MS === 5000 && LINE.LOOKS_OUT === 2 && LINE.LOOKS_LATE === 4 && LINE.LOOK_REST_MS === 60000, 'the bounds as ruled: a step twenty seconds, two steps out; a look five seconds, two looks out, four late; a read the file door ended is late for a minute', LINE);
  const src = text(CREATE), wir = text(WIRING), WAIT = 'be = await be0.envFor({', BEHIND = ['const taskGroupDefault = kp.taskGroupDefaultFor(', 'pin = kp.pinVerdictForCreate('];
  const behind = (s) => { const i = s.indexOf(WAIT); return i > 0 && s.indexOf(WAIT, i + 1) < 0 && BEHIND.every((x) => s.indexOf(x) > i); };
  ok(behind(src) && !behind(anchored(src, WAIT, 'be = await notThere({', 'wait-out') + WAIT), 'the create reads the pin and the groups\' default behind the wait, never before; RED (a copy whose wait stands behind them): said');
  const HANDS = [[src, '...browserEnvReads(),'], [text('server.js'), "browserEnvReads: () => require('./src/server/mounts-plugins-wiring.js').browserEnvReads(),"], [wir, '...browserEnvReads(), dataDir:'], [wir, 'hubFileDoor = () => (app && app.locals && app.locals.safeFs) || null;'], [wir, "pinFilesBack: (id) => require('../routes/browser').pinFilesBack(id),"], [wir, "return require('./browser-key').channelBehind(browserKeys.ensureBrowserKey(s, { sessionId: sid }), answerFor);"]], hands = (rows) => rows.every(([s, x]) => s.includes(x));
  ok(hands(HANDS) && HANDS.every(([s, x], i) => !hands(HANDS.map((row, j) => (j === i ? [anchored(s, x, '', `door-${i}`), x] : row)))), 'both of the hub\'s instances read a project\'s folder through its file door, a set-aside is handed the half that puts the pins\' files back, and a login\'s channel waits behind the late door; RED (a copy without any one of the six lines): said');
}

console.log('⑬ the routes: what a person does while one waits');
{
  const ROUTES = 'src/routes/browser.js', RB = require(at(ROUTES)), P = 'POST', KE = require(at('src/server/browser-keeper.js')), TOKEN = ['vs', 'st_', 'made-up-for-this-suite'].join('');
  const served = async (router, cut = null) => {
    const app = express(); app.use(express.json()); app.use(router); app.use((e, req, res, next) => { res.status(500).json({ error: 'made up' }); });
    const srv = await new Promise((res) => { const x = app.listen(0, '127.0.0.1', () => res(x)); });
    return { ask: async (method, url, body, headers = {}) => { const a = await fetch(`http://127.0.0.1:${srv.address().port}${url}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined, signal: cut && cut() }); return { status: a.status, json: await a.json().catch(() => null) }; }, end: () => { srv.closeAllConnections(); srv.close(); } };
  };
  const world = async (mod, over2 = {}) => {
    const r = room(BE), told = [], active = new Map(), k = KE.create({ dataDir: r.data, homeDir: r.home, env: () => ({ PATH: '/nonexistent', HOME: r.home }), log: quiet, tickMs: 3600e3, install: false });
    const work = k.createProfile({ label: 'work' }, { owner: { kind: 'instance', id: null } }), other = k.createProfile({ label: 'other' }, { owner: { kind: 'instance', id: null } }), gate = { calls: 0, open: null }; gate.shut = new Promise((res) => { gate.open = res; });
    const w = { r, k, work, other, told, active, gate };
    mod.setup({ keeper: k, activeSessions: active, persistPin() { }, notice: (sid, s, n) => told.push(n), browserEnv: () => ({ resolvedProfileDir: async () => { if (++gate.calls === 1) await gate.shut; return null; }, repointPin: async () => { gate.calls++; await gate.shut; return { ok: true }; } }), ...(typeof over2 === 'function' ? over2(w) : over2) });
    const srv = await served(mod.router, () => w.cut && w.cut.signal); w.ask = srv.ask;
    w.end = () => { gate.open(); srv.end(); try { k.shutdown?.(); } catch { } };
    return w;
  };
  const live = (o = {}) => ({ _browserVariant: 'D', _browserPinOrigin: 'harness', webuiName: 'made up', backend: 'claude', ...o });
  // a profile deleted «with its pins», while an agent takes it
  const deleted = async (mod) => {
    const w = await world(mod), K = key(); w.k.setPin(K, w.work.id, { origin: 'chosen' });
    const p = w.ask('DELETE', `/api/browser/profiles/${w.work.id}?unpin=1`); await waitFact(() => w.gate.calls > 0, 'the files of the pin asked for');
    w.k._reg().leases.push({ profileId: w.work.id, browserKey: key(), sessionId: 'sess-other', since: 1, input: 'agent', viewers: 0 }); w.gate.open();
    const a = await p, pin = w.k.pinFor(K); w.end(); return { status: a.status, code: a.json && a.json.code, pinned: !!pin && pin.profileId === w.work.id, stands: !!w.k.profile(w.work.id) };
  };
  const FILES = '    if (unpin) await pinFilesBack(req.params.id);', rsrc = text(ROUTES), lateFiles = M.load(ROUTES, anchored(anchored(rsrc, FILES, '', 'files-behind-the-verdict'), '    const u = unpin ? unpinProfile(req.params.id)', `${FILES}\n    const u = unpin ? unpinProfile(req.params.id)`, 'files-behind-the-verdict'), 'files-behind-the-verdict');
  const d = await deleted(RB), dr = await deleted(lateFiles);
  ok(d.status === 409 && d.code === 'leased' && d.pinned && d.stands, 'a delete with its pins, and an agent takes the profile while the files are put back: refused, and every pin stands', d);
  ok(dr.status === 409 && !dr.pinned && dr.stands, 'RED (the wait between the verdict and the removal): refused, and the pins are gone', dr);
  // the second road that takes a profile away: set aside with its pins, while its folder comes into use
  const TRACE = 'src/routes/browser-trace.js', aside = async (mod) => {
    const did = [], step = (what, v) => () => { did.push(what); return v; }; let busy = false, calls = 0, open; const shut = new Promise((res) => { open = res; });
    mod.setup({ trace: { forgetProfile: async () => { did.push('set aside'); return { ok: true }; } }, keeper: { ready: async () => { }, passkeyHeldNow: () => null, folderDoor: () => (busy ? { ok: false, code: 'profile_running', error: 'made up' } : { ok: true }), deleteChanged: () => null, removeVerdict: () => ({ ok: true }) },
      pinFilesBack: async () => { calls++; await shut; }, releaseProfile: async () => { did.push('released'); return { detached: [], stopped: false }; }, pinGuard: () => null, unpinProfile: step('unpinned', { cleared: 1 }) });
    const srv = await served(mod.router), p = srv.ask(P, '/api/browser/profiles/bp-0a0a0a0a/forget', { release: true, unpin: true }); await waitFact(() => calls > 0, 'the files of the pin asked for'); busy = true; open(); const a = await p; srv.end(); return { status: a.status, did: did.join(), calls };
  };
  const tsrc = text(TRACE), TF = tsrc.split('\n').find((x) => x.includes('await ctx.pinFilesBack(req.params.id);')) + '\n', RELEASE = "    if (release && typeof ctx?.releaseProfile === 'function')";
  const sa = await aside(require(at(TRACE))), sr = await aside(M.load(TRACE, anchored(anchored(tsrc, TF, '', 'files-behind-the-door'), RELEASE, TF + RELEASE, 'files-behind-the-door'), 'files-behind-the-door'));
  ok(sa.calls === 1 && sa.status === 409 && sa.did === '', 'a profile set aside with its pins, and its folder comes into use while the files are put back: refused, nothing released, no pin taken', sa);
  ok(sr.calls === 1 && sr.did === 'released,unpinned,set aside', 'RED (the wait behind the verdicts it makes old): released, unpinned and moved under whoever uses it', sr);
  // two picks in a row, the disk silent all the while: each is answered at once
  const picks = async (mod) => {
    const w = await world(mod), K = key(); w.active.set('sess-1', live({ _browserKey: K, _browserProfileId: null }));
    const back = [], a = w.ask(P, '/api/browser/pin', { sessionId: 'sess-1', profile: 'work' }).then((v) => { back.push('work'); return v; }); await waitFact(() => w.gate.calls > 0 && (mod !== RB || back.length > 0), 'the first pick\'s file asked for, and its answer');
    const b = await w.ask(P, '/api/browser/pin', { sessionId: 'sess-1', profile: 'other' }); back.push('other'); const early = back.join(); w.gate.open(); const x = await a; w.end();
    return { early, silent: ![x, b].some((v) => v.json && 'repoint' in v.json), told: w.told.filter((n) => n.kind === 'browser-pin').map((n) => `${n.was || ''}>${n.now || ''}`).join(), first: !!x.json && !!x.json.pin && x.json.pin.profileId === w.work.id, second: !!b.json && !!b.json.pin && b.json.pin.profileId === w.other.id };
  };
  const t = await picks(RB), tr = await picks(reds(ROUTES, [['function pinAnswer(k, f, ref, o = {}) {\n  const answer = pinNow(k, f, ref, o);\n  clearPinnedDir(k, f).catch(', 'async function pinAnswer(k, f, ref, o = {}) {\n  await clearPinnedDir(k, f); const answer = pinNow(k, f, ref, o);\n  Promise.resolve().catch('], ["answerKept(k, res, pinAnswer(k, f, req.body?.profile, { by: 'user' }))", "answerKept(k, res, await pinAnswer(k, f, req.body?.profile, { by: 'user' }))"]], 'pinned-behind-the-wait'));
  ok(t.early === 'work,other' && t.silent && t.told === '>work,work>other' && t.first && t.second, 'two picks in a row while the disk does not answer: each is answered at once, is its own press\'s and says nothing of a file; the agent is told them in the order of the presses', t);
  ok(tr.early === 'other' && tr.told !== t.told, 'RED (the pin behind its file): the first has no answer while the disk stands, and the agent hears them in the other order', { early: tr.early, told: tr.told });
  // a conversation's first browser command, taken out of its Task Group while its key is made
  const first = async (mod) => {
    let groups = ['tg-made-up'], seen = null; const session = live({ agentToken: TOKEN });
    const w = await world(mod, (x) => ({ keeper: { ...x.k, attach: async (o) => { seen = o; throw Object.assign(new Error('made up'), { code: 'not_allowed' }); } }, tasksForSession: () => groups, ensureBrowserKey: async (s) => { x.gate.calls++; await x.gate.shut; s._browserKey = key(); return { ok: true, key: s._browserKey, minted: true, origin: 'new', variant: 'D' }; } }));
    w.active.set('sess-1', session); const p = w.ask(P, '/api/agent/browser/use', { profile: 'work' }, { authorization: `Bearer ${TOKEN}` }); await waitFact(() => w.gate.calls > 0, 'the key asked for'); groups = []; w.gate.open(); await p; w.end();
    return seen && { groups: seen.taskIds.join(), key: seen.browserKey === session._browserKey };
  };
  const f = await first(RB), fr = await first(red(ROUTES, '    { const now = sessionFacts(f.sessionId); if (now && now.session === f.session) Object.assign(f, now); }', '', 'who-asks-read-once'));
  ok(!!f && f.groups === '' && f.key, 'a conversation taken out of its group while its first key is made is judged by the groups it has then', f);
  ok(!!fr && fr.groups === 'tg-made-up' && fr.key, 'RED (who asks is read once, before the wait): judged by the group it left', fr);
  // a disk that does not answer (`silent`: how often it was asked): a profile made of this conversation's browser, and the boot's two passes
  const silent = (n) => ({ resolvedProfileDir: async () => { n.asked++; if (n.act) n.act(); throw LINE.pastBound(); }, scratchDirFor: (K) => `/made/up/${K}`, repointPin: async () => ({ ok: true }) });
  const makes = async (mod) => {
    const n = { asked: 0 }, w = await world(mod, { browserEnv: () => silent(n) }); w.active.set('sess-1', live({ _browserKey: key() })); const had = w.k.list().profiles.length;
    const g = await w.ask('GET', '/api/browser/adopt?sessionId=sess-1'), a = await w.ask(P, '/api/browser/adopt', { sessionId: 'sess-1', label: 'made of it' }), more = w.k.list().profiles.length - had; w.end(); return { drawn: g.json && g.json.keep, get: g.status, post: a.status, words: a.json && a.json.error, more };
  };
  const KEEPS_NONE = 'const d = await be.resolvedProfileDir(f.browserKey); return d &&', md = await makes(RB), mdr = await makes(red(ROUTES, KEEPS_NONE, 'let d = null; try { d = await be.resolvedProfileDir(f.browserKey); } catch { d = null; } return d &&', 'silent-keeps-none'));
  ok(md.get === 500 && md.post === 500 && /did not answer in time/.test(md.words) && md.more === 0, '«make a profile of this browser» on a disk that does not answer: refused at the dialog and at the press, and no profile is made', md);
  ok(mdr.drawn === false && mdr.post === 200 && mdr.more === 1, 'RED (a silent disk taken for «it keeps none»): the person has an EMPTY profile in place of the sign-ins', mdr);
  const boots = async (mod, pass, held = false) => {
    const n = { asked: 0 }; let shut = false; if (held) n.act = () => { shut = true; };
    const w = await world(mod, (x) => ({ browserEnv: () => (held ? { ...silent(n), resolvedProfileDir: async () => { n.asked++; n.act(); return null; } } : silent(n)), keeper: { ...x.k, held: () => shut } })); for (const i of [1, 2, 3]) w.active.set(`sess-${i}`, live({ _browserKey: key(), _browserProfileId: 'bp-0b0b0b0b' }));
    const v = await mod[pass](); w.end(); return { v, asked: n.asked, pins: [...w.active.values()].filter((s) => s._browserProfileId).length };
  };
  const cv = await boots(RB, 'convertPinnedDirs'), cvr = await boots(red(ROUTES, 'if (r && r.pastBound) {', 'if (false) {', 'a-bound-each'), 'convertPinnedDirs'), hd = await boots(RB, 'healDanglingPins'), hdr = await boots(red(ROUTES, '      if (back && back.pastBound) break;', '', 'a-bound-each-heal'), 'healDanglingPins');
  ok(cv.asked === 1 && cv.v === 0 && cvr.asked === 3, `the boot's look at three conversations' files on a silent disk ends by one bound (${cv.asked}); RED (the pass goes on): ${cvr.asked}`, { cv, cvr });
  ok(hd.asked === 1 && hd.v === 1 && hd.pins === 2 && hdr.asked === 3, `the boot's healing of pins too (${hd.asked}), the rest at the next start; RED (the pass goes on): ${hdr.asked}`, { hd, hdr });
  const hh = await boots(RB, 'healDanglingPins', true), hhr = await boots(red(ROUTES, "    if (typeof k.held === 'function' && k.held()) break;", '', 'held-asked-once'), 'healDanglingPins', true);
  ok(hh.v === 1 && hh.pins === 2 && hhr.v === 3 && hhr.pins === 0, 'the profiles\' list no longer readable while the healing waits: no further pin is called one of a deleted profile; RED (asked before the wait alone): every pin is taken', { hh, hhr });
  // the login card of a conversation with no browser key yet: the door's answer comes when the key's files stand
  const PASTE = 'src/server/vault-paste-door.js', carded = async (mod, { unread = false, channel = { ok: true } } = {}) => {
    const cards = []; let held = false, come; const later = new Promise((res) => { come = res; });
    const door = mod.create({ vault: { state: () => 'unlocked', audit() { } }, logins: { addOwn() { } }, loginChannel: () => later, userTodos: { isHeldUnread: () => held, unreadRefusal: () => 'made up', snapshot: () => ({ open: [] }), add: (k, o) => { cards.push(o); return { id: `t-${cards.length}`, createdAt: 1 }; } } });
    const o = { caller: { conversationId: '66666666-2222-4333-8444-555555555555', name: 'made up' }, words: 'a login of the made-up site', purpose: 'to sign in there', kind: 'login', hosts: 'https://made-up.example' }, [p, q] = [door.request(o), door.request(o)], early = cards.length;
    if (unread) held = true; come(channel); const [a, b] = await Promise.all([p, q]); return { early, cards: cards.length, a: a.ok ? 'filed' : a.code, b: b.ok ? b.already || 'filed' : b.code };
  };
  const VD = require(at(PASTE)), ca = await carded(VD), cu = await carded(VD, { unread: true }), cc = await carded(VD, { channel: { ok: false, code: 'login_channel_unmediated' } }), car = await carded(red(PASTE, "if (ch && typeof ch.then === 'function') return ch.then(", 'if (false) return ch.then(', 'a-promise-is-no-channel'));
  ok(ca.early === 0 && ca.cards === 1 && ca.a === 'filed' && ca.b === 'open' && cc.cards === 0 && cc.a === 'login_channel_unmediated', 'a login asked by a conversation whose browser key is being made: one card, filed behind it, for two asks; a refused channel files none', { ca, cc });
  ok(cu.cards === 0 && cu.a === 'todos-unread' && car.cards === 0 && car.a === 'login_channel_unmediated', 'the rules are asked again behind the wait (For you no longer readable: refused by name); RED (the promise taken for an answer): such a conversation can never ask', { cu, car });
  // …and the words of such a conversation whose key cannot be made just now: the late door's own, over a real disk that does not answer
  const refusedBy = async (keyMod) => {
    const rm = room(BE, { stepMs: PLACED }), active = new Map(), session = { cwd: rm.cwd, claudeSessionId: '66666666-2222-4333-8444-555555555555', backend: 'claude', name: 'made up' }, h = hold((c) => c.name === 'mkdir' && c.p.startsWith(rm.data)); active.set('sess-late', session); let v = null, asked = 0;
    const keys = keyMod.create({ browserEnv: () => rm.be, keeper: () => null, activeSessions: active, log: quiet, readMeta: () => ({ webuiSessionId: 'sess-late', claudeSessionId: session.claudeSessionId }), persistMeta: () => { } }), chan = () => { asked++; return { ok: false, code: 'login_channel_unmediated', error: 'switch to a named profile' }; };
    const door = VD.create({ vault: { state: () => 'unlocked', audit() { } }, logins: { addOwn() { } }, loginChannel: () => keyMod.channelBehind(keys.ensureBrowserKey(session, { sessionId: 'sess-late' }), chan), userTodos: { isHeldUnread: () => false, unreadRefusal: () => 'made up', snapshot: () => ({ open: [] }), add: () => ({ id: 't-1', createdAt: 1 }) } });
    const p = Promise.resolve(door.request({ caller: { conversationId: session.claudeSessionId, name: 'made up' }, words: 'a login of the made-up site', purpose: 'to sign in there', kind: 'login', hosts: 'https://made-up.example' })).then((x) => { v = x; });
    await waitFact(() => h.hits > 0 || !!v, 'the disk asked'); runOut(); await waitFact(() => !!v, 'the answer'); h.release(); await p; await waitFact(() => h.had.every((c) => c.home), 'the disk back'); await turns(5);
    const none = await keyMod.channelBehind(Promise.reject(new Error('made up')), chan), key9 = await keyMod.channelBehind(Promise.resolve({ ok: true, key: 'bk-0a0a0a0a' }), (k9) => ({ ok: true, k9 })); return { ok: v.ok === true, code: v.code, status: VD.STATUS[v.code], words: String(v.words), asked, none: none.code, key: key9.k9 };
  };
  const lw = await refusedBy(BK), lwr = await refusedBy(red(KEY_F, "const no = r && r.ok === false && r.code ? r : B.lateKeyRefusal('unavailable');", "return channelOf('');", 'a-temporary-browser-s-words')), LW = BK.ASK_AGAIN.find((x) => x.why === 'disk_unanswered');
  ok(!lw.ok && lw.code === 'no_browser_key' && lw.status === 409 && lw.words === `${LW.error} — ${LW.remedy}` && lw.asked === 0 && lw.none === 'no_browser_key' && lw.key === 'bk-0a0a0a0a', 'a login asked for as the first browser act while the disk does not answer: refused in the late door\'s own words, «ask again in a moment»; a key made is asked for its channel', lw);
  ok(lwr.code === 'login_channel_unmediated' && /switch to a named profile/.test(lwr.words), 'RED (no key taken for a temporary browser): the agent is told to switch to a named profile', lwr);
  // a handler that waits and throws outside its own `try`
  const throws = async (mod) => {
    const w = await world(mod, { activeSessions: { get() { throw new Error('made up'); }, [Symbol.iterator]: () => [][Symbol.iterator]() } }), un = [], hear = (e) => un.push(e); process.on('unhandledRejection', hear); w.cut = new AbortController();
    let a = null; const p = w.ask(P, '/api/browser/nudge', { sessionId: 'sess-1' }).then((x) => { a = x; }, () => { }); await (mod === RB ? waitFact(() => !!a, 'the answer') : waitFact(() => un.length > 0, 'the refusal nobody hears')); await sleep(20); w.cut.abort(); await p; process.off('unhandledRejection', hear); w.end(); return { status: a && a.status, unheard: un.length };
  };
  const h = await throws(RB), hr = await throws(red(ROUTES, "if (r && typeof r.catch === 'function') r.catch(next); return r;", 'return r;', 'nobody-hears-it'));
  ok(h.status === 500 && h.unheard === 0 && hr.status === null && hr.unheard === 1, 'a route that throws where nothing catches it answers 500; RED (Express hears no promise): the request has no answer', { h, hr });
}

console.log('⑭ a start whose disk did not answer, and its first browser command');
{
  const CID = '77777777-2222-4333-8444-555555555555', ENV_SLOT = require.cache[require.resolve(at(ENV))], MOMENT = /^ask again in a moment/;
  /** the real create over a data folder that stands, then the late door of the same hub: while it stands, and once it is back. `mod` = browser-env for both of the hub's instances */
  const first = async (mod, { bound = true, keyMod = BK, picked = false } = {}) => {
    const hub = hubOf(), dir = hub.at('.'), K = key(), k = picked ? require(at('src/server/browser-keeper.js')).create({ dataDir: dir, homeDir: process.env.HOME, env: () => ({ PATH: '/nonexistent', HOME: process.env.HOME }), log: quiet, tickMs: 3600e3 }) : null, work = k && k.createProfile({ label: 'work' }, { owner: { kind: 'instance', id: null } }), h = hold((c) => c.p.startsWith(hub.at('browser-')) && ['mkdir', 'lstat', 'open'].includes(c.name));
    const be = mod.create({ dataDir: dir, homeDir: process.env.HOME, serverSetting: () => undefined, log: quiet, env: { XDG_RUNTIME_DIR: '/run/vs-made-up' }, facts: { floor: async () => ({ state: 'ok' }) } });
    let x = null; const door = (m) => m.create({ browserEnv: () => be, keeper: () => k, activeSessions: hub.active, log: quiet, readMeta: () => (x ? { ...(picked ? hub.onDisk() : null), webuiSessionId: x.id, claudeSessionId: CID } : null), persistMeta: () => { } }); door(BK); const keys = door(keyMod); door(BK);
    if (bound) require(at('src/server/browser-bindings.js')).create({ dataDir: dir, log: quiet }).record(CID, K);
    const ended = async (over2) => { let n = 0; for (let i = 0; i < 9 && !over2(); i++) { await waitFact(() => over2() || placed.size > 0, 'an end, or a bound to end'); if (over2()) break; runOut(); n++; await turns(20); } return n; };
    ENDED.add(LINE.STEP_MS); ENV_SLOT.exports = mod; let args = '';
    try {
      const p = create(hub, bound ? { resume: true, resumeId: CID, ignoreNoConvo: true } : picked ? { browserProfileId: work.id } : {}, { spawn: (...a) => { args = JSON.stringify(a); return { pid: noProcessPid(4848), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } }).then((v) => { x = v; });
      await waitFact(() => h.hits > 0 || !!x, 'the disk asked'); const rounds = await ended(() => !!x); await p; ENV_SLOT.exports = BE;
      const s = x.session || {}, start = { starts: hub.starts.length, rounds, words: x.words.join(), error: x.error, threw: x.threw, key: s._browserKey || null, variant: s._browserVariant || null, named: /AGENT_BROWSER_(CONFIG|SESSION|PROFILE)=/.test(args), given: args.length > 0 };
      s.claudeSessionId = CID; if (picked) await settled(); const ask = async (sound) => {   // `sound`: the disk answers, so no bound of it is ended by the scene: one that a busy machine had not got round to yet would be cut
        let v = null; const q = keys.ensureBrowserKey(s, { sessionId: x.id }).then((y) => { v = y; }), n = sound ? 0 : await ended(() => !!v); if (sound) await waitFact(() => !!v, 'its answer'); await q; return { ok: v.ok, why: v.why || null, remedy: v.remedy || '', words: `${v.error || ''} ${v.remedy || ''}`, key: v.key || null, bounds: n, variant: s._browserVariant || null };
      };
      const stands = await ask(); h.release(); await waitFact(() => h.had.every((c) => c.home), 'the disk back'); await turns(20); const back = await ask(true), cfg = back.key ? read(be.configPathFor(back.key)) : null;
      const pin = k && back.key ? k.pinFor(back.key) : null; return { K, start, stands, back, own: !!cfg && cfg.profile === be.scratchDirFor(back.key) && fs.existsSync(cfg.profile), pick: k && { noted: ((hub.onDisk() || {}).browserPinAtStart || {}).profileId === work.id, its: s._browserProfileId === work.id, kept: !!pin && pin.profileId === work.id } };
    } finally { try { k?.shutdown?.(); } catch { } ENDED.delete(LINE.STEP_MS); ENV_SLOT.exports = BE; h.release(); runOut(); await settled(); }
  };
  const nameless = (g, rounds) => g.start.starts === 1 && g.start.given && !g.start.named && g.start.key === null && g.start.variant === null && g.start.rounds === rounds;
  const g = await first(BE), r = await first(SHARED);
  ok(nameless(g, 1), 'the real create resumes a conversation on a disk that does not answer: its program starts once, behind the bound, with no browser named', g.start);
  ok(!g.stands.ok && g.stands.why === 'disk_unanswered' && g.stands.bounds === 1 && MOMENT.test(g.stands.remedy) && !/tell the user/i.test(g.stands.words), 'its first browser command while the disk still stands: refused by one bound, told to ask again in a moment, and never to tell the user', g.stands);
  ok(g.back.ok && g.back.key === g.K && g.back.variant === 'D' && g.own, 'the disk is back: its next command has a browser under the conversation\'s OWN key, its own folder of sign-ins with it', g.back);
  ok(r.start.key === r.K && r.start.variant === 'none' && r.stands.ok && r.back.ok && r.back.variant === 'none' && !r.own, 'RED (the end of the bound taken for a rung): the conversation is on the machine\'s ONE SHARED browser, and stays there with the disk back', r);
  const n = await first(BE, { bound: false }), nr = await first(BE, { bound: false, keyMod: red(KEY_F, 'mintKey({ live: true })', 'mintKey()', 'two-bounds') });
  ok(nameless(n, 2) && n.stands.why === 'disk_unanswered' && n.stands.bounds === 1 && MOMENT.test(n.stands.remedy), 'a NEW conversation there: the look for its key and its files, each by its bound, then its program starts with no browser named; its first command is answered by ONE bound, inside its agent\'s half minute', n);
  ok(n.back.ok && B.isBrowserKey(n.back.key) && n.back.variant === 'D' && n.own, 'and with the disk back it has a browser of its own', n.back);
  ok(nr.stands.bounds === 2, `RED (the mint goes on unchecked past its bound, as a start's does): the command waits ${nr.stands.bounds} bounds`, nr.stands);
  // a profile a person picked for that start: noted with it, and given back by the late key
  const pk = await first(BE, { bound: false, picked: true }), pkr = await first(BE, { bound: false, picked: true, keyMod: red(KEY_F, 'late = B.lateDefaultPin({ witness, ladder', 'late = B.lateDefaultPin({ witness: null, ladder', 'the-pick-not-looked-at') });
  ok(nameless(pk, 2) && pk.stands.why === 'disk_unanswered' && pk.pick.noted && pk.back.ok && pk.back.variant === 'D' && pk.pick.its && pk.pick.kept, 'a start with a PICKED profile there: with the disk back its first command has a browser of its own, pinned to the profile the person picked', pk);
  ok(pkr.back.ok && pkr.pick.noted && !pkr.pick.its && !pkr.pick.kept, 'RED (the start\'s note not looked at): the pick is gone, and nobody is told', { back: pkr.back, pick: pkr.pick });
}
console.log('⑮ what that start decided is its conversation\'s, whatever becomes of its record');
{
  const CID = 'aaaaaaaa-2222-4333-8444-555555555555', SRC = 'bbbbbbbb-2222-4333-8444-555555555555', OTHER = 'cccccccc-2222-4333-8444-555555555555', NEXT = 'dddddddd-2222-4333-8444-555555555555', ENV_SLOT = require.cache[require.resolve(at(ENV))], SWR = require(at('src/store-writer.js')).storeWriter();
  const KE = require(at('src/server/browser-keeper.js')), BB = require(at('src/server/browser-bindings.js')), REC = require(at('src/server/session-records.js')), DOOR = 'src/server/session-stdout.js', RECS = 'src/server/session-records.js', BINDS = 'src/server/browser-bindings.js', ROOM = { owner: { kind: 'instance', id: null } };
  const through = async (over2) => { for (let i = 0; i < 9 && !over2(); i++) { await waitFact(() => over2() || placed.size > 0, 'an end, or a bound to end'); if (!over2()) { runOut(); await turns(20); } } };
  /** The real create on a disk that does not answer, over the real record door; its program then says its conversation's id. `ends`: a person ends it before any browser command, and brings it back once the
   *  disk answers; else its first browser command comes then. `older`: a resume with a pick, of a conversation that has a pin · `fork`: of one with a pin · `beside`: its key is in another session's use ·
   *  `late`: its earlier browsers were not looked through in time · `says`: the id its program says · `then`: what happens in its window once the disk answers, in place of the end or the first command */
  const life = async ({ ws = WS, door, owe = BK.oweKey, keyMod = BK, ends = true, older = false, fork = false, beside = false, late = false, says = CID, then = null } = {}) => {
    const hub = hubOf(door), dir = hub.at('.'), K = key(), k = KE.create({ dataDir: dir, homeDir: process.env.HOME, env: () => ({ PATH: '/nonexistent', HOME: process.env.HOME }), log: quiet, tickMs: 3600e3 }), work = k.createProfile({ label: 'work' }, ROOM), other = k.createProfile({ label: 'other' }, ROOM), caps = [], stamp = k.stampGroupCap; k.stampGroupCap = (...a) => { caps.push(a[0]); return stamp.apply(k, a); };
    const be = BE.create({ dataDir: dir, homeDir: process.env.HOME, serverSetting: () => undefined, log: quiet, env: { XDG_RUNTIME_DIR: '/run/vs-made-up' }, facts: { floor: async () => ({ state: 'ok' }) } }), binds = BB.create({ dataDir: dir, log: quiet });
    let sock = ''; const wired = (m) => m.create({ browserEnv: () => be, keeper: () => k, activeSessions: hub.active, log: quiet, readMeta: () => (sock ? hub.SS.readSessionMeta(sock) : null), persistMeta: (s, patch) => hub.SS.patchSessionMeta(sock, patch) }), keys = wired(keyMod); wired(BK);
    if (older || beside) { binds.record(CID, K); k.setPin(K, other.id, { origin: 'chosen' }); } if (fork) { binds.record(SRC, K); k.setPin(K, work.id, { origin: 'chosen' }); }
    if (beside) hub.active.set('sess-another', { _browserKey: K, claudeSessionId: OTHER, backend: 'claude', name: 'made up', clients: new Set() });
    await settled(); const pinned = (bk) => { const p = bk && k.pinFor(bk); return !p ? null : p.profileId === work.id ? 'work' : p.profileId === other.id ? 'other' : 'another'; }, mine = () => ([...hub.active.entries()].find(([id]) => id !== 'sess-another') || []);
    const h = hold((c) => c.p.startsWith(hub.at('browser-')) && ['mkdir', 'lstat', 'open'].includes(c.name)), oweReal = BK.oweKey, flush = SWR.flushSync; let waits = 0;
    ENDED.add(LINE.STEP_MS); BK.oweKey = owe; SWR.flushSync = function (...a) { waits++; return flush.apply(this, a); }; if (late) ENV_SLOT.exports = { ...BE, create: (o) => Object.assign(BE.create(o), { startKeyOrder: async () => ({ done: false, prior: '', code: 'made_up_late', what: 'made up' }) }) };
    try {
      let x = null; const p = create(hub, { ...(older || beside || late ? { resume: true, resumeId: CID, ignoreNoConvo: true } : fork ? { resume: true, resumeId: SRC, fork: true, ignoreNoConvo: true } : {}), ...(fork ? {} : { browserProfileId: work.id }) }, { ws }).then((v) => { x = v; });
      await waitFact(() => h.hits > 0 || !!x, 'the disk asked'); await through(() => !!x); await p; const waited = waits; SWR.flushSync = flush; BK.oweKey = oweReal; ENV_SLOT.exports = BE;
      const [id, s] = mine(), out = { starts: hub.starts.length, threw: x.threw, error: x.error, browses: (s && s._browserKey) || null, owed: (s && s._browserKeyOwed) || null, waited, capped: caps.join() }; if (!s || beside || late) return { ...out, pin: pinned(out.owed) };
      sock = hub.names()[0].slice(0, -5); s.claudeSessionId = says; await hub.SS.patchSessionMeta(sock, { claudeSessionId: says }); await settled(); const rec = hub.onDisk() || {}; Object.assign(out, { bound: binds.lookup(CID) || null, noted: rec.browserKeyOwed || null, meta: hub.META });
      if (ends && !then) { hub.active.delete(id); hub.SS.deleteSessionMeta(sock); await settled(); }
      h.release(); await waitFact(() => h.had.every((c) => c.home), 'the disk back'); await turns(20);
      if (then) return { ...out, ...await then({ hub, id, s, sock, keys, binds, pinned, ws }) };
      if (ends) { const y = await create(hub, { resume: true, resumeId: CID, ignoreNoConvo: true }, { ws }), t = y.session || {}; return { ...out, back: t._browserKey || null, says: t._browserProfileId === work.id ? 'work' : t._browserProfileId || null, pin: pinned(t._browserKey) }; }
      const v = await keys.ensureBrowserKey(s, { sessionId: id }); await settled(); const now = hub.onDisk() || {};
      return { ...out, ok: v.ok, back: v.key || null, says: s._browserProfileId === work.id ? 'work' : s._browserProfileId || null, pin: pinned(v.key), still: s._browserKeyOwed || null, record: [now.browserKey || null, now.browserKeyOwed || null] };
    } finally { SWR.flushSync = flush; BK.oweKey = oweReal; ENV_SLOT.exports = BE; ENDED.delete(LINE.STEP_MS); h.release(); runOut(); await settled(); try { k.shutdown?.(); } catch { } }
  };
  const formed = (x) => x.starts === 1 && !x.threw && !x.error && x.browses === null, kept = (x) => formed(x) && B.isBrowserKey(x.owed) && x.bound === x.owed && x.back === x.owed;
  const RECORD_ALONE = red(CREATE, "if (!be.variant && be.unanswered && !data.hostId && !priorHolder && !notKept) {", 'if (false) {', 'the-record-alone');
  const g = await life(), r = await life({ ws: RECORD_ALONE }), rb = await life({ door: red(DOOR, "const key = require('./browser-bindings.js').keyOfRecord(meta);", 'const key = meta && meta.browserKey;', 'owed-not-bound') });
  ok(kept(g) && g.says === 'work' && g.pin === 'work' && g.noted === g.owed && g.capped === g.owed, 'a NEW conversation with a picked profile, started on a disk that does not answer and ended before any browser command: brought back, it has the key its start gave it (its group\'s cap stamped on it) and is pinned to that profile', g);
  ok(formed(r) && r.owed === null && r.capped === '' && B.isBrowserKey(r.back) && r.says === null && r.pin === null, 'RED (its record alone has it, and the end took the record): brought back it is on a temporary browser, and nobody says so', r);
  ok(formed(rb) && rb.bound === null && rb.back !== rb.owed && rb.pin === null, 'RED (the key not bound to the conversation): the same, for the pick stands under a key that nobody finds', rb);
  const w = await life({ owe: red(KEY_F, 'keeper.setPin(key, pin.profileId, { origin: pin.origin });', "{ keeper.setPin(key, pin.profileId, { origin: pin.origin }); require('../store-writer.js').storeWriter().flushSync(); }", 'landed-on-the-loop').oweKey });
  ok(g.waited === 0 && w.waited > 0 && w.pin === 'work', `that start waits for no landing on the hub's loop (${g.waited}); RED (the pick landed where it is set): ${w.waited}, each held for as long as that disk is silent`, { g: g.waited, w });
  const o = await life({ older: true, ends: false }), ro = await life({ older: true, ends: false, ws: RECORD_ALONE });
  ok(kept(o) && o.ok && o.says === 'work' && o.pin === 'work', 'a RESUME there with another profile picked than the conversation had: its first browser command has the one picked now', o);
  ok(formed(ro) && ro.ok && ro.says !== 'work' && ro.pin === 'other', 'RED (its record alone has it): the conversation\'s older pin wins, and the pick is dropped in silence', ro);
  const both = await life({ older: true, ends: false, keyMod: red(KEY_F, 'browserKeyOwed: undefined, ', '', 'owed-for-ever') });
  ok(o.still === null && o.record.join() === `${o.back},` && both.record.join() === `${both.back},${both.back}`, 'given to the session, the key is owed no more: neither in the hub nor in the record; RED (the record\'s word stays): both stand there', { o: o.record, both: both.record });
  const f = await life({ fork: true }), rf = await life({ fork: true, owe: red(KEY_F, 'keeper.copyPin(parentKey, key);', '{ }', 'no-copy').oweKey });
  ok(kept(f) && f.waited === 0 && f.says === 'work' && f.pin === 'work', 'a FORK there of a conversation with a profile, ended and brought back: the copy of its source\'s pin is its own, under a key of its own', f);
  ok(kept(rf) && rf.pin === null, 'RED (nothing copied): the fork has lost its source\'s profile', rf);
  const LOOSE = red(CREATE, '!data.hostId && !priorHolder && !notKept) {', '!data.hostId) {', 'any-key-owed'), b = await life({ beside: true }), rbs = await life({ beside: true, ws: LOOSE }), l = await life({ late: true }), rl = await life({ late: true, ws: LOOSE });
  ok(formed(b) && b.owed === null && formed(l) && l.owed === null, 'a key that is for one run alone is owed to nobody: one beside a key in another session\'s use, one handed while the conversation\'s earlier browsers were not looked through yet', { b, l });
  ok(formed(rbs) && !!rbs.owed && formed(rl) && !!rl.owed, 'RED (every key owed): the conversation would be held to it', { rbs, rl });
  /** A window goes on with NEXT before any browser command. `clears`: the let-go's own emptying of the session and its record, or null (no let-go: the program said another id than the one it was resumed by). The one its start was
   *  for is opened in another window meanwhile; then NEXT's first browser command, its end, and its resume */
  const goesOn = (clears) => async ({ hub, id, s, sock, keys, binds, pinned, ws }) => {
    await binds.judged();   // the start has read its records (src/server/browser-bindings.js judgeOf): read in between, the RED scene below would end in one of three ways, by the moment of the answer
    const opened = async (conv) => { const had = new Set(hub.active.keys()); await create(hub, { resume: true, resumeId: conv, ignoreNoConvo: true }, { ws }); const [i, t = {}] = [...hub.active].find(([x]) => !had.has(x)) || [], got = { key: t._browserKey || null, pin: pinned(t._browserKey) }; await left(i, t); return got; };
    const left = async (i, t) => { hub.active.delete(i); hub.SS.deleteSessionMeta(t.sockName); await settled(); };
    if (clears) { const patch = clears(s); s.claudeSessionId = null; await hub.SS.patchSessionMeta(sock, { ...patch, claudeSessionId: null }); s.claudeSessionId = NEXT; await hub.SS.patchSessionMeta(sock, { claudeSessionId: NEXT }); await settled(); }
    const first = await opened(CID), v = await keys.ensureBrowserKey(s, { sessionId: id }); await settled(); const next = { ok: v.ok, why: v.why || null, key: v.key || null, pin: pinned(v.key), bound: binds.lookup(NEXT) || null, left: binds.lookup(CID) || null };
    await left(id, s); return { first, next, again: await opened(NEXT) };
  };
  const SIDES_F = 'src/session-sides.js', emptying = /\n  const emptied = [^\n]*\n[^]*?\n  function clearSides\(s, was\) \{[^]*?\n  \}\n/.exec(text('src/server/window-standing.js')); if (!emptying) throw new Error('NOT FORMED: how a let-go empties the sides');
  const clearsBy = (SIDES) => new Function('SIDES', 'W', 'waitingOf', 'helperWaits', 'was', `${emptying[0]}\nreturn (s) => clearSides(s, was);`)(SIDES, require(at('src/window-standing.js')), require(at('src/notice-ring.js')).waitingOf, require(at('src/conversation-facts.js')).helperWaits, CID), RUNS_ON = reds(SIDES_F, [[' _poolMark _browserKeyOwed\n', ' _poolMark\n'], [' _toolPick _browserKey ', ' _toolPick _browserKey _browserKeyOwed ']], 'owed-to-the-window');
  const c = await life({ then: goesOn(clearsBy(require(at(SIDES_F)))) }), rc = await life({ then: goesOn(clearsBy(RUNS_ON)) }), ownKey = (x) => x.next.ok && B.isBrowserKey(x.next.key) && x.next.key !== x.owed && x.next.bound === x.next.key && x.again.key === x.next.key;
  ok(formed(c) && c.bound === c.owed && ownKey(c) && c.next.pin === 'work' && c.again.pin === 'work', 'a /clear in the window of an owed start: the next conversation\'s first browser command has a key of its own with the profile that was picked, and keeps both through its end and a resume', c);
  ok(c.first.key === c.owed && c.first.pin === 'work' && c.next.left === c.owed, 'the one that was left, opened in another window meanwhile, has the key its start owed it, and keeps it', c);
  ok(formed(rc) && rc.bound === rc.owed && rc.next.key === rc.owed && rc.next.bound === null && rc.next.left === rc.owed && rc.again.key !== rc.next.key && rc.again.pin === null, 'RED (the debt stays with the window): the next one browses under the key of the one that was left, and has lost it, with the profile, at its resume', rc);
  const heldReal = BK.heldByAnother; let i, ri; try { i = await life({ older: true, says: NEXT, then: goesOn(null) }); BK.heldByAnother = red(KEY_F, 's && s._browserKey === key && conversationIdOfSession', 'keyOf(s) === key && conversationIdOfSession', 'owed-is-in-use').heldByAnother; ri = await life({ older: true, says: NEXT, then: goesOn(null) }); } finally { BK.heldByAnother = heldReal; }
  ok(formed(i) && i.owed === i.bound && i.first.key === i.owed && ownKey(i), 'a resume there whose program went on under another id (an implicit fork): the conversation itself, opened in another window, has its own key, for nobody browses with it; and the other one gets its own', i);
  ok(formed(ri) && ri.owed === ri.bound && B.isBrowserKey(ri.first.key) && ri.first.key !== ri.owed, 'RED (an owed key counts as one in use): the conversation is sent to an empty browser, without its sign-ins', ri);
  // the readers of that record, each over the record as it was written: a hub that starts again, the records' index, the bindings made anew from the records
  const at2 = hubOf(), K = key(); fs.writeFileSync(path.join(at2.META, 'cw-1-1700000000000.json'), JSON.stringify({ webuiSessionId: 'sess-1-1700000000000', claudeSessionId: CID, browserKeyOwed: K }));
  const BOOT = text('src/server/boot-restore.js'), again = (src) => { const m = /\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/.exec(src); if (!m) throw new Error('NOT FORMED: how a record is read back'); return new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${m[0]}\nreturn sessionFromMeta;`)({ homedir: () => '/home/made-up' }, () => null, () => ({}), '', () => null)({ claudeSessionId: CID, browserKeyOwed: K }, {}); };
  const rowsIn = (src, dir) => { const m = /\nconst META_SRC = (".*");\n/.exec(src); if (!m) throw new Error('NOT FORMED: the listing of the records'); let said = ''; new Function('require', 'process', JSON.parse(m[1]))(require, { argv: ['', dir], stdout: { write: (t) => { said += t; } }, stderr: { write() { } }, exit: (c) => { throw new Error(`NOT FORMED: it ended with ${c}`); } }); return JSON.parse(said); }, listed = (src) => (rowsIn(src, at2.META)[0] || []).slice(0, 2).join();
  const FIELD = '_browserKeyOwed: (!meta.browserKey && meta.browserKeyOwed) || null, ', row = (m) => { const q = path.join(at2.at('.'), 'read-anew'); fs.cpSync(at2.META, q, { recursive: true }); return (m.recordsOf(q).read().rows[0] || {}).browserKey || null; };
  const read3 = { again: BK.keyOf(again(BOOT)), row: row(REC), listed: listed(text(BINDS)) }, red3 = { again: BK.keyOf(again(anchored(BOOT, FIELD, '', 'owed-not-restored'))), row: row(red(RECS, "browserKey: require('./browser-bindings.js').keyOfRecord(m),", 'browserKey: m.browserKey || null,', 'owed-not-in-the-index')), listed: listed(anchored(text(BINDS), 'const k=m&&(m.browserKey||m.browserKeyOwed),', 'const k=m&&m.browserKey,', 'owed-not-listed')) };
  ok(read3.again === K && read3.row === K && read3.listed === `${K},${CID}`, 'a hub that starts again has the owed key with the session; the index of the records and the bindings made anew from them name it for its conversation', read3);
  ok(red3.again === null && red3.row === null && red3.listed === '', 'RED (each of the three reads a browsed key alone): after a restart the conversation has no key', red3);
  // row B-8656: the steps by which a browser went along are listed with it, a window that has none in hand any more among them: by them the bindings are made anew (what is made of them: scripts/test-browser-goes-on.mjs ⑥ ⑱)
  const at3 = hubOf(), step = { key: K, from: CID, to: 'conv-next', at: 7, pick: { profileId: 'bp-00000007', origin: 'chosen', at: 3, by: 'user' }, cap: 4 }, put = (n, m) => fs.writeFileSync(path.join(at3.META, `cw-${n}.json`), JSON.stringify(m)); put('1-1', { claudeSessionId: 'conv-next', browserKey: K, browserKeyFor: 'conv-next', browserWent: [step] }); put('1-2', { claudeSessionId: 'conv-next', browserWent: [{ ...step, pick: null, cap: null }] }); put('1-3', { claudeSessionId: 'conv-other' });
  const steps = (src) => { const GO = require(at('src/browser-goes-on.js')); return rowsIn(src, at3.META).map((r) => [r[0], JSON.stringify(GO.stepsOf(r[6]))]).sort().map((r) => r.join(' ')); }, whole = [`${K} ${JSON.stringify([step])}`, ` ${JSON.stringify([{ ...step, pick: null, cap: null }])}`].sort();
  const s3 = steps(text(BINDS)), sr = steps(anchored(text(BINDS), "if(typeof k==='string'||(m&&Array.isArray(m.browserWent)&&m.browserWent.length))", "if(typeof k==='string')", 'none-in-hand')), sp = steps(anchored(text(BINDS), ',pick:q(w&&w.pick),cap:w&&w.cap', '', 'picks-not-listed'));
  ok(JSON.stringify(s3) === JSON.stringify(whole) && sr.length === 1 && sp.every((x) => !x.includes('"pick"')), 'and each record\'s steps are listed as they stand, with what was picked for the one that was left, also where the window has no browser in hand (RED each: such a record passed by; the picks left out)', { s3, sr, sp });
}
console.log('⑯ opened again while its own browser waits in the window that was cleared');
{
  // row B-8656 (主开发 r18431 / r18454): a chat has a browser of its own, with a profile and a number of browsers that a person picked for it. It is cleared, nobody has written there yet, and another profile and number are picked in that window. Then the one before is opened again
  const ENV_SLOT = require.cache[require.resolve(at(ENV))], ROOM = { owner: { kind: 'instance', id: null } }; let nth = 0;
  const KE = require(at('src/server/browser-keeper.js')), BB = require(at('src/server/browser-bindings.js')), GOES = require(at('src/server/browser-goes-on.js'));
  const opened = async ({ ws = WS, env = BE, fork = false, twice = false, word = false } = {}) => {
    const CID = `eeeeeeee-2222-4333-8444-${String(++nth).padStart(12, '0')}`, NEXT = `ffffffff-2222-4333-8444-${String(nth).padStart(12, '0')}`;   // (each scene its own: which browser one was given beside its own is remembered by its id, across the hubs of this suite)
    const hub = hubOf(), dir = hub.at('.'), K = key(), binds = BB.create({ dataDir: dir, log: quiet }), notes = [], lines = [], had = new Set(['sess-cleared']);
    const k = KE.create({ dataDir: dir, homeDir: process.env.HOME, env: () => ({ PATH: '/nonexistent', HOME: process.env.HOME }), log: quiet, tickMs: 3600e3, kept: () => ({ noteStartCode: (bk, code) => notes.push([bk, code]) }), leftPickOf: (c) => GOES.current().leaving(c) || binds.leftPick(c) });
    const work = k.createProfile({ label: 'work' }, ROOM), home = k.createProfile({ label: 'home' }, ROOM), is = (bk) => { const p = k.pinFor(bk); return [!p ? '' : p.profileId === work.id ? 'work' : p.profileId === home.id ? 'home' : 'another', k.capOf(bk)]; };
    const real = console.log, opens = async (data = {}) => {
      console.log = (l) => { lines.push(String(l)); }; try { await create(hub, { resume: true, resumeId: CID, ignoreNoConvo: true, ...data }, { ws }); } finally { console.log = real; }
      const [id, s = {}] = [...hub.active].find(([x]) => !had.has(x)) || []; had.add(id); await settled(); return { id, s, key: s._browserKey || null };
    };
    ENV_SLOT.exports = env; GOES.install(GOES.create({ dataDir: dir, activeSessions: hub.active, bindings: binds, log: quiet }));
    try {
      binds.record(CID, K); await binds.judged(); k.setPin(K, work.id, { origin: 'chosen' }); k.setCap(K, 4); const picked = k.pickedOf(K);
      const cleared = { _browserKey: K, _browserWent: [{ key: K, from: CID, to: NEXT, at: 1000, waits: true, ...picked }], claudeSessionId: NEXT, backend: 'claude', mode: 'chat', name: 'made up', clients: new Set() }; hub.active.set('sess-cleared', cleared);
      k.setPin(K, home.id, { origin: 'chosen' }); k.setCap(K, 1); await settled();
      const one = await opens(fork ? { fork: true } : {}), out = { its: is(one.key), window: is(K), told: notes.filter(([bk]) => bk === one.key).map(([, code]) => code), own: B.isBrowserKey(one.key) && one.key !== K, says: lines.filter((l) => l.includes(K)).map((l) => (l.includes('waits there for the first word') ? 'waits' : l.includes('comes back at its next resume after') ? 'comes back' : 'else')) };
      if (twice) { hub.active.delete(one.id); hub.SS.deleteSessionMeta(one.s.sockName); await settled(); notes.length = 0; const two = await opens(); return { ...out, again: [two.key === one.key, notes.length] }; }
      if (word) { GOES.current().spoken('sess-cleared', cleared); await turns(30); await settled(); return { ...out, then: [binds.lookup(NEXT) === K, binds.lookup(CID) === one.key], still: is(one.key) }; }
      return out;
    } finally { ENV_SLOT.exports = BE; GOES.install(null); await settled(); try { k.shutdown?.(); } catch { } }
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), o = await opened({ word: true }), silent = await opened({ ws: red(CREATE, "if (left) { try { liveKeptStore()?.noteStartCode?.(bk.key, 'browser_went_along'); } catch { } }", '', 'nobody-told') });
  ok(o.own && same(o.told, ['browser_went_along']) && same(o.says, ['waits']), 'it gets a new, empty browser beside its own one, and is told why at that start: its agent at its first browser command, and its card. The journal says that its own one waits for the first word there', o);
  ok(silent.own && same(silent.its, ['work', 4]) && same(silent.told, []), 'RED (the create without that line): it stands in an empty browser, with all that was picked for it, and nobody is told why, neither then nor later', silent);
  ok(same(o.its, ['work', 4]) && same(o.window, ['home', 1]) && same(o.then, [true, true]) && same(o.still, ['work', 4]), 'it has the profile and the number of browsers that were picked for it, and not what is picked in the cleared window since; from the first word there on that new browser is its own, with both', o);
  const byKey = await opened({ env: red(ENV, "waits = id ? require('./browser-goes-on.js').current().leaving(id) : null;", 'waits = null;', 'the-bindings-alone') }); ok(byKey.own && same(byKey.its, ['home', null]), 'RED (only the bindings are asked, and they still name that browser as its own): it has what was picked for the next one, and its number is gone', byKey);
  const f = await opened({ fork: true }), t = await opened({ twice: true }); ok(f.own && f.its[0] === 'work' && same(f.told, []), 'a fork of it has its profile too, and is told nothing: a fork begins with a browser of its own anyway', f);
  ok(t.own && same(t.again, [true, 0]), 'opened once more before that word: it is back in the browser it was given then, which is not empty by now, and nothing is said', t);
}
W.stop(); clearInterval(KEEP);
report();
