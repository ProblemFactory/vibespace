#!/usr/bin/env node
// THE FIRST START BEHIND AN UPDATE, ON A DISK THAT TAKES HALF A SECOND FOR EACH WRITE (主开发 r20215, row B-5418). The steps that lay older data out anew end when they end, the last of them with the page open already; what was written down of each («it ran») stood on the hub's one thread, and held everybody for
// a second each, nine in all. A real hub in a tree of its own over data of before those steps; the disk's slowness is a preload's (scripts/fixtures/slow-disk-preload.cjs: no mount, no tracer), which writes down each write that the hub's main thread does itself.
//   ① behind «ready for pages» the main thread writes nothing itself and waits for no write, and every step is in its list. RED: the list written on that thread
//   ② the hub is killed between a step and its line: the next start runs it again, the data stands as behind a start that nobody killed, and every step is in the list
// HEAVY: three starts of a server. No program of a vendor is started: none is in reach.
import { freePorts, vncEnv, anchored } from './scratch.mjs';
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), { readIndexFamily } = require('../src/channel-store.js'), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (fn, ms) => { for (const end = Date.now() + ms; ;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(20); } };
const { ok, report } = checker({ whole: true }), root = mintRoot('start-slow-disk'), REAL = ['claude', 'codex', 'gemini', 'agy', 'opencode'], PATH = pathWithout(REAL), SLOW = 500, RUN = 'src/migration-runner.js';
const homeOf = (name) => { const HOME = path.join(root, name); fs.mkdirSync(HOME, { recursive: true }); for (const f of ['.profile', '.bash_profile', '.zprofile', '.zlogin']) fs.writeFileSync(path.join(HOME, f), `export PATH='${PATH}'\n`); for (const d of ['.claude/projects', '.claude/sessions', '.codex', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME, d), { recursive: true }); return HOME; };
const env = { ...strippedEnv(), ...(await vncEnv()), PATH, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: REAL, searchPath: PATH, roots: [root] });
{ const HOME = homeOf('home-asked'), says = ['/bin/bash', '/bin/dash', '/usr/bin/zsh', '/bin/sh'].filter((f) => fs.existsSync(f)).map((sh) => (/^VS=(.+)$/m.exec(execFileSync(sh, ['-lc', 'printf "\\nVS=%s\\n" "$PATH"'], { env: { ...env, HOME }, encoding: 'utf8', timeout: 9000 })) || [])[1] || '');
  if (!says.length || says.some((p) => !p)) throw new Error('the search path of a login shell here was not read: nothing was started'); standInsOnly({ names: REAL, searchPath: [PATH, ...says], roots: [root] }); }

/** a tree whose channels were kept before the steps: an account with no reaction rule, two conversations that carry what the steps take away */
const treeOf = (name, edit = null) => {
  const wt = path.join(root, name); execSync(`git worktree add --detach ${wt} HEAD`, { cwd: REPO, stdio: ['ignore', 'ignore', 'pipe'] });
  for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin'), 'docs']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(REPO, f), path.join(wt, f), { recursive: true }); } fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules')); edit?.(wt);
  const ch = path.join(wt, 'data/channels'), T = Date.UTC(2026, 7, 1), conv = (id) => ({ key: `agents/${id}`, id, adapterId: 'agents', vendorId: id, title: `talk ${id}`, kind: 'group', participants: 'two of them', lastAt: T, unread: 3, tracked: true }); fs.mkdirSync(ch, { recursive: true });
  fs.writeFileSync(path.join(ch, 'index.json'), J({ v: 1, conversations: { 'agents/c-1': conv('c-1'), 'agents/c-2': conv('c-2') }, updatedAt: T, accountAssignments: {} })); fs.writeFileSync(path.join(ch, 'adapters.json'), J({ v: 1, adapters: [{ id: 'agents', kind: 'agents', label: 'agents', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
  return wt;
};
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }, ledger = (wt) => ['migrations.json', 'channels/files-moved.json'].flatMap((f) => Object.keys((read(path.join(wt, 'data', f)) || {}).applied || {})), steps = (log) => [...log.matchAll(/^\[migrate\] (\S+) started \(stepped/gm)].map((m) => m[1]), ended = (log) => [...log.matchAll(/^\[migrate\] (\S+) (?:✓ \(stepped\)|FAILED)/gm)].map((m) => m[1]);
/** what stands of the accounts and the conversations, a moment told as «a time» (two starts are at two) */
const kept = (wt) => { const t = (v) => (Number(v) > 1.6e12 ? 'a time' : v ?? null), a = (read(path.join(wt, 'data/channels/adapters.json')) || {}).adapters || [], c = (readIndexFamily(path.join(wt, 'data/channels')) || {}).conversations || {}; return J([a.map((x) => [x.id, x.kind, x.enabled, x.reactionPolicy, t(x.linkedAt)]), Object.values(c).map((x) => [x.id, x.title, t(x.readAt), x.refresh && x.refresh.every, 'tracked' in x]).sort()]); };
let n = 0; const hubOn = async (wt, HOME, slow) => { const [port] = await freePorts(1), out = path.join(root, `calls-${++n}`), h = startHub({ root, tree: wt, port, env: { ...env, HOME, ...(slow ? { SLOW_DISK_MS: String(SLOW), SLOW_DISK_OUT: out } : {}) }, nodeArgs: slow ? ['-r', path.join(REPO, 'scripts/fixtures/slow-disk-preload.cjs')] : [], log: `hub-${n}` }); h.calls = () => { try { return fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } }; return h; };
/** a start to its end: every step that began has ended, one way or the other. → what the main thread wrote itself behind «ready for pages», and the steps that ended there */
const first = async (wt, HOME) => {
  const h = await hubOn(wt, HOME, true), over = await until(() => { const l = h.log(), s = steps(l); return /ready for pages after/.test(l) && s.length > 3 && s.every((x) => ended(l).includes(x)); }, 120000); await sleep(3 * SLOW); const log = h.log(), calls = h.calls(), n = calls.findIndex((c) => c.door), at = (calls[n] || {}).at;
  const door = log.indexOf('ready for pages after'), behind = ended(log.slice(door)), mine = calls.slice(n + 1).map((c) => `${((c.at - at) / 1000).toFixed(1)} s: ${c.fn} ${c.file} (${c.by})`), waits = [...log.slice(door).matchAll(/^.*the main loop WAITED.*$/gm)].map((m) => m[0]); h.stop(); return { over, behind, before: Math.max(0, n), mine, waits, steps: steps(log), ledger: ledger(wt), log: log.slice(-2500) };
};

console.log('① behind the open door');
{ const wt = treeOf('tree'), g = await first(wt, homeOf('home')); console.log(`  · ${g.steps.length} steps, ${g.behind.length} of them ended behind «ready for pages»; the main thread wrote ${g.before} times itself before it`);
  ok(!!g.over && g.behind.length > 0 && g.before > 0, 'the scene: steps end behind the open door, and the disk is slow under the main thread too', g); ok(!g.mine.length && !g.waits.length, 'the main thread writes nothing itself there, and waits for no write: nobody is held', { mine: g.mine, waits: g.waits }); ok(g.steps.every((s) => g.ledger.includes(s)), 'every step is in the list', { steps: g.steps, ledger: g.ledger });
  const was = treeOf('as-it-was', (w) => { const f = path.join(w, RUN); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), 'await DFILE.writeDurableBeside({', 'DFILE.writeDurable({', 'on the thread')); }), r = await first(was, homeOf('home-was')); ok(!!r.over && r.mine.some((x) => /migrations\.json/.test(x)), 'RED CONTROL (the list written on the hub\'s thread, as it was): it holds everybody for each step', { mine: r.mine.slice(0, 12), behind: r.behind }); }

console.log('② killed between a step and its line');
{ const wt = treeOf('killed'), HOME = homeOf('home-killed'), ID = '2026-09-channel-threads-derive', h = await hubOn(wt, HOME, true), rule = () => (((read(path.join(wt, 'data/channels/adapters.json')) || {}).adapters || [])[0] || {}).reactionPolicy, caught = await until(() => (rule() && !ledger(wt).includes(ID) ? 'between' : ledger(wt).includes(ID) ? 'too late' : null), 120000); h.stop({ signal: 'SIGKILL', graceMs: 0, hubOnly: true }); await sleep(300);
  const had = ledger(wt).includes(ID), h2 = await hubOn(wt, HOME, false), over = await until(() => { const l = h2.log(); return /ready for pages after/.test(l) && steps(l).length && steps(l).every((x) => ledger(wt).includes(x)); }, 90000); await sleep(1500); const log = h2.log(); h2.stop(); const [now, whole] = [kept(wt), kept(path.join(root, 'tree'))];
  ok(caught === 'between' && !had, 'the scene: the step\'s work is on the disk, and its line is not', { caught, had }); ok(!!over && steps(log).includes(ID) && ledger(wt).includes(ID) && !/\[migrate\][^\n]*FAILED/.test(log), 'the next start runs it again, and writes it down', { over: !!over, steps: steps(log), log: log.slice(-1500) }); ok(now === whole && /"propose","a time"/.test(whole) && /"a time",30,false/.test(whole), 'the accounts and the conversations stand as behind a start that nobody killed', { now, whole }); }
report('test-start-slow-disk');
process.exit(process.exitCode || 0);
