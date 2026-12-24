#!/usr/bin/env node
// THE CHECKOUT STAYS CLEAN (lane cluster-presets P6 — the owner 2026-10-01
// 23:45 PDT: "为啥每次在集群部署都提示 ⚠ ff pull failed — realigning to
// origin/master (fresh instance)"). Fast tier: in-process, a THROWAWAY git
// origin + clone under the suite's scratch dir, a stub `npm` (a node script)
// that does what the fleet image's npm 10 was measured to do.
//
// Measured: the 3.6.0 image's seed is clean; the dirt landed at a pull + npm
// install under npm 10 (it rewrites package-lock.json) + `npm run build` (it
// re-stamps src/agentd/version.js), and the NEXT bare pull aborted "local
// changes would be overwritten". SINCE lane hub-sync-holds rank 12a (the owner,
// 2026-11-11: «去掉吧») NO boot pulls — an update's ONE road is scripts/update.sh,
// and src/server/auto-update.js (the boot pull + its resets) is DELETED: the
// list below is the one update.sh and the Dockerfile seed step keep.
//
// §1 censuses: the tracked files any build writes, DERIVED from package.json's
//    build scripts (every writeFileSync / --outfile target, followed through
//    `npm run X`) ∩ `git ls-files`, plus npm's own package-lock.json, == the
//    Dockerfile seed step's resets == scripts/update.sh's resets (before the
//    pull AND after the build); every UNTRACKED build output is gitignored
//    (else the seed's porcelain assertion fails the image); the Dockerfile
//    asserts a clean `git status --porcelain` and fails by name; server.js runs
//    no update at boot. The entrypoint says, on every spawn, when an app older
//    than the presets reader sits under the chart's presets volume.
// §2 where the image's npm puts a program (row B-e243): under the home, which a rebuild keeps. npm's OWN settings loader
//    (the npm beside this node, nothing installed, nothing asked of the network) reads the image's settings file; the image's
//    login-shell file, the root start script and the build's own question run over scratch folders and stand-in programs. What
//    no suite proves: a real build and a real rebuild of a pod (the owner's own check at the next fleet update).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0, skipped = 0; const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
for (const k of GIT_REDIRECTORS) delete process.env[k];      // a pre-push hook's GIT_DIR must not redirect the module's git
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf-8');
const ROOT = scratch('cpr');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} });

// ═══ §1 censuses ════════════════════════════════════════════════════════
console.log('§1 the lists');
let LIST = []; // the tracked files a build rewrites — DERIVED below (update.sh and the Dockerfile seed step must reset exactly these)
{
  const pkg = JSON.parse(read('package.json'));
  const writes = new Set(); const seen = new Set();
  const walk = (name) => {
    if (seen.has(name) || !pkg.scripts[name]) return; seen.add(name);
    const s = pkg.scripts[name];
    for (const m of s.matchAll(/writeFileSync\(\s*\\?['"]([^'"\\]+)\\?['"]/g)) writes.add(m[1]);
    for (const m of s.matchAll(/--outfile=(\S+)/g)) writes.add(m[1]);
    for (const m of s.matchAll(/npm run ([\w:-]+)/g)) walk(m[1]);
  };
  walk('build');
  ok(writes.size >= 5 && gateOf(writes.has('src/agentd/version.js')) && verdictOf(writes.has('public/bundle.js')), `the build's writers, derived from package.json (${[...writes].join(', ')})`);
  const tracked = new Set(execFileSync('git', ['-C', REPO, 'ls-files', '-z'], { env: gitEnvFrom(process.env), encoding: 'utf-8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean));
  const trackedWrites = [...writes].filter((f) => tracked.has(f));
  const expected = [...new Set(['package-lock.json', ...trackedWrites])].sort();
  LIST = expected;
  ok(gateOf(expected.includes('package-lock.json')) && verdictOf(expected.includes('src/agentd/version.js')), `the list = the tracked files a build writes + npm's lockfile (${expected.join(', ')})`);
  const untracked = [...writes].filter((f) => !tracked.has(f));
  const unignored = untracked.filter((f) => { try { execFileSync('git', ['-C', REPO, 'check-ignore', '-q', f], { env: gitEnvFrom(process.env) }); return false; } catch { return true; } });
  ok(untracked.length >= 4 && !unignored.length, `every UNTRACKED build output is gitignored (${untracked.join(', ')}) — an unignored one would fail the seed's porcelain assertion${unignored.length ? ' — NOT ignored: ' + unignored.join(', ') : ''}`);

  const df = read('deploy/docker/Dockerfile');
  const run = (df.match(/RUN git clone [^\n]*vibespace[^]*?chown -R vibe:vibe \/opt\/vibespace-dist/) || [''])[0];
  const at = (needle) => run.indexOf(needle);
  const dfResets = [...run.matchAll(/git checkout HEAD -- (\S+)/g)].map((m) => m[1]);
  ok(gateOf(run) && JSON.stringify(dfResets.slice().sort()) === JSON.stringify([...LIST].sort()), `the Dockerfile seed step resets exactly the list, one path per checkout (${dfResets.join(', ')})`);
  ok(at('npm ci') > 0 && at('npm run build') > at('npm ci') && gateOf(dfResets.every((f) => at(`git checkout HEAD -- ${f}`) > at('npm run build'))) && at('git status --porcelain') > Math.max(...dfResets.map((f) => at(`git checkout HEAD -- ${f}`))) && gateOf(/if \[ -n "\$dirty" \]; then[^\n]*exit 1; fi/.test(run)) && at('chown -R vibe:vibe') > at('git status --porcelain'), 'the order: npm ci → build → the resets → `git status --porcelain` must be EMPTY or `exit 1` (naming the files) → chown');

  const us = read('scripts/update.sh');
  const pullAt = us.indexOf('if ! git pull --ff-only'); const buildAt = us.indexOf('\nnpm run build\n');
  const resetsAt = (f) => [...us.matchAll(new RegExp(`^git checkout HEAD -- ${f.replace(/[.\/]/g, (c) => '\\' + c)} 2>/dev/null \\|\\| true$`, 'gm'))].map((m) => m.index);
  ok(pullAt > 0 && buildAt > pullAt && verdictOf(LIST.every((f) => resetsAt(f).some((i) => i < pullAt) && resetsAt(f).some((i) => i > buildAt))), 'scripts/update.sh resets every listed file on its own path BEFORE the pull AND AFTER the build');
  const sj = read('server.js');
  // lane hub-sync-holds rank 12a: NO update runs inside the boot — server.js neither pulls nor installs nor builds (an update's
  // ONE road is scripts/update.sh) and the boot-pull module is gone
  ok(!/auto-update/.test(sj) && !/'npm', \['install'/.test(sj) && !/'git', \[[^\]]*'pull'/.test(sj) && !fs.existsSync(path.join(REPO, 'src/server/auto-update.js')), 'server.js runs no update at boot (no pull, no npm call; src/server/auto-update.js deleted): the update road is scripts/update.sh (rank 12a)');
}

// the entrypoint: an app older than the presets reader under the chart's presets volume is SAID on every spawn
{
  const ep = read('deploy/docker/entrypoint.sh');
  const fn = (ep.match(/^presets_reader_check\(\) \{[^]*?^\}/m) || [''])[0];
  ok(fn.length > 0 && gateOf(/VIBESPACE_PRESETS_DIR/.test(fn)) && verdictOf(/src\/server\/cluster-presets\.js/.test(fn)), 'the entrypoint defines presets_reader_check (the env + the reader file are its two facts)');
  const loop = ep.slice(ep.indexOf('while true; do'));
  ok(loop.indexOf('presets_reader_check "$APP"') > 0 && loop.indexOf('presets_reader_check "$APP"') < loop.indexOf('node server.js &'), 'it runs inside the respawn loop, before every `node server.js` (an update-restart stops the line once the reader is there)');
  const old = path.join(ROOT, 'ep-old'); const neu = path.join(ROOT, 'ep-new');
  fs.mkdirSync(path.join(neu, 'src/server'), { recursive: true }); fs.mkdirSync(old, { recursive: true });
  fs.writeFileSync(path.join(old, 'package.json'), '{\n  "name": "vibespace",\n  "version": "2.369.199"\n}\n');
  fs.writeFileSync(path.join(neu, 'package.json'), '{\n  "name": "vibespace",\n  "version": "2.369.200"\n}\n'); fs.writeFileSync(path.join(neu, 'src/server/cluster-presets.js'), '');
  const said = execFileSync('bash', ['-c', fn + '\npresets_reader_check "$1" 2>&1', 'x', old], { env: { PATH: process.env.PATH, VIBESPACE_PRESETS_DIR: '/etc/vibespace/presets' }, encoding: 'utf-8' });
  ok(gateOf(/WARNING: company presets are mounted at \/etc\/vibespace\/presets/.test(said)) && gateOf(/this VibeSpace \(2\.369\.199\) predates the presets reader \(2\.369\.200\)/.test(said)) && gateOf(/NO company presets until the app updates/.test(said)) && verdictOf(/presets\.volume=false/.test(said)), `an old app under the volume: the line names the mount, the app's version, the reader's, and both ways out — ${said.trim().slice(0, 120)}…`);
  const quiet1 = execFileSync('bash', ['-c', fn + '\npresets_reader_check "$1" 2>&1', 'x', neu], { env: { PATH: process.env.PATH, VIBESPACE_PRESETS_DIR: '/etc/vibespace/presets' }, encoding: 'utf-8' });
  const quiet2 = execFileSync('bash', ['-c', fn + '\npresets_reader_check "$1" 2>&1', 'x', old], { env: { PATH: process.env.PATH }, encoding: 'utf-8' });
  ok(quiet1 === '' && quiet2 === '', 'silent for an app with the reader, and for a pod without the volume (the env form)');
}

// ═══ §2 the image's npm installs under the home (row B-e243) ═════════════
console.log('§2 where the image\'s npm puts a program');
image: {
  const df = read('deploy/docker/Dockerfile'); const RC = read('deploy/docker/npmrc');
  const sh = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, { mode: 0o755 }); return file; };
  const run = (cmd, args, env) => { const r = spawnSync(cmd, args, { env, cwd: ROOT, encoding: 'utf-8', timeout: 20000 }); return { rc: r.status, out: String(r.stdout || ''), err: String(r.stderr || '') }; };

  // (a) npm's own loader over the image's file: the home; a person's own ~/.npmrc wins; without the file, the image's folder
  // Its folder is asked of the `npm` that stands beside this node, by its real path: a gate on the owner's machine runs a suite by a node of its own (scratch.mjs ownNode), whose folder holds `bin` alone, npm in it a link to the true one
  const npmOf = (node) => { for (const n of [node, fs.realpathSync(node)]) { try { const d = path.dirname(path.dirname(fs.realpathSync(path.join(path.dirname(n), 'npm')))); if (fs.existsSync(path.join(d, 'node_modules/@npmcli/config/package.json'))) return d; } catch { /* none beside this one */ } } return null; };
  const npmDir = npmOf(process.execPath) || '/none', npmThere = npmDir !== '/none';
  if (!npmThere) skip('NOT FORMED: no npm with its settings loader stands beside this node; the legs that run npm\'s own loader, and its own npx further down, judge nothing');
  else {
    const alone = path.join(ROOT, 'node-alone/bin'), none = path.join(ROOT, 'node-bare/bin'); for (const d of [alone, none]) { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'node'), ''); } fs.symlinkSync(path.join(npmDir, 'bin/npm-cli.js'), path.join(alone, 'npm'));
    ok(npmOf(path.join(alone, 'node')) === npmDir && npmOf(path.join(none, 'node')) === null && !fs.existsSync(path.join(alone, '../lib/node_modules/npm')), 'npm is found from a node in a folder of its own with a link to npm beside it (RED: by its place under that folder there is none), and from a bare one it is not', npmOf(path.join(alone, 'node')));
  }
  const req = createRequire(import.meta.url); let n = 0;
  // the image's own folder is `img` here: the file's «/usr/local» too, so no settings file of this machine is read
  const rcAt = (img) => anchored(RC, 'globalconfig=/usr/local/', `globalconfig=${img}/`, 'npmrc: the machine\'s settings file');
  const prefixUnder = async ({ rc = rcAt, own = null, machine = '' } = {}) => {
    const Config = req(path.join(npmDir, 'node_modules/@npmcli/config')); const defs = req(path.join(npmDir, 'node_modules/@npmcli/config/lib/definitions'));
    const at = path.join(ROOT, `npm-${++n}`); const home = path.join(at, 'home'); const img = path.join(at, 'img'); const pkg = path.join(img, 'lib/node_modules/npm');
    fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(pkg, { recursive: true });
    fs.writeFileSync(path.join(pkg, 'package.json'), '{ "name": "npm", "version": "0.0.0" }\n');
    fs.mkdirSync(path.join(img, 'etc')); fs.writeFileSync(path.join(img, 'etc/npmrc'), machine);
    if (rc !== null) fs.writeFileSync(path.join(pkg, 'npmrc'), rc(img));
    if (own !== null) fs.writeFileSync(path.join(home, '.npmrc'), own);
    const c = new Config({ npmPath: pkg, definitions: defs.definitions, shorthands: defs.shorthands, flatten: defs.flatten, nerfDarts: defs.nerfDarts, env: { HOME: home }, argv: ['node', 'npm'], execPath: path.join(img, 'bin/node'), cwd: home, platform: 'linux', warn: false });
    await c.load();
    return { home, img, prefix: c.globalPrefix, registry: c.get('registry') };
  };
  if (npmThere) {
    const a = await prefixUnder(); const b = await prefixUnder({ own: 'prefix=/somewhere/of-mine\n' }); const red = await prefixUnder({ rc: null });
    ok(a.prefix === path.join(a.home, '.local'), `npm with the image's settings file installs a global program under the home (${path.relative(a.home, a.prefix)})`, JSON.stringify(a));
    ok(b.prefix === '/somewhere/of-mine', 'a folder the person set in ~/.npmrc still wins', JSON.stringify(b));
    ok(red.prefix === red.img, 'RED: npm without that file installs into the image\'s own folder, which a rebuild takes', JSON.stringify(red));
    const mirror = 'registry=http://mirror.invalid/\n'; const g = await prefixUnder({ machine: mirror }); const gRed = await prefixUnder({ machine: mirror, rc: () => anchored(RC, 'globalconfig=/usr/local/etc/npmrc\n', '', 'npmrc: no word on the machine\'s file') });
    ok(g.registry === 'http://mirror.invalid/' && g.prefix === path.join(g.home, '.local'), 'a registry in the image\'s machine-wide file (/usr/local/etc/npmrc) is read as before', JSON.stringify(g));
    ok(typeof gRed.registry === 'string' && gRed.registry !== 'http://mirror.invalid/' && gRed.prefix === path.join(gRed.home, '.local'), 'RED: without the second line npm looks for that file under the home, and the mirror is lost in silence', JSON.stringify(gRed));
  }

  // (b) the login shell: ~/.local/bin first, once, for the user; root and a shell with no home are left alone
  const PP = path.join(REPO, 'deploy/docker/profile-path.sh'); const H = path.join(ROOT, 'pp/home');
  const idIs = (uid) => path.dirname(sh(path.join(ROOT, `pp/id-${uid}/id`), `#!/bin/sh\necho ${uid}\n`));
  const pathAfter = (file, uid, { home = H, first = '' } = {}) => {
    const PATH = `${first}${idIs(uid)}:/usr/bin:/bin`;
    const r = run('/bin/sh', ['-euc', '. "$1"; printf %s "$PATH"', 'x', file], { PATH, ...(home ? { HOME: home } : {}) });
    return { r, before: PATH, after: r.out };
  };
  const u = pathAfter(PP, 1000); const u2 = pathAfter(PP, 1000, { first: `${H}/.local/bin:` }); const deep = pathAfter(PP, 1000, { first: `/opt/x:${H}/.local/bin:` });
  ok(u.r.rc === 0 && u.after === `${H}/.local/bin:${u.before}`, 'a login shell of the user finds ~/.local/bin first', JSON.stringify(u));
  ok(u2.after === u2.before && deep.after === `${H}/.local/bin:${deep.before}`, 'already first: nothing is added; further back: it is put in front', JSON.stringify([u2, deep]));
  const rt = pathAfter(PP, 0); const nh = pathAfter(PP, 1000, { home: null });
  ok(rt.r.rc === 0 && rt.after === rt.before && nh.r.rc === 0 && nh.after === nh.before, 'root keeps the image\'s folders first, and a shell with no home is left as it is', JSON.stringify([rt, nh]));
  const anyone = sh(path.join(ROOT, 'pp/anyone.sh'), anchored(fs.readFileSync(PP, 'utf-8'), 'if [ "$(id -u)" != 0 ] && [', 'if [', 'profile-path: no question who it is'));
  const rr = pathAfter(anyone, 0);
  ok(rr.after === `${H}/.local/bin:${rr.before}`, 'RED: a copy that does not ask who runs it puts a folder of the home before root\'s programs', JSON.stringify(rr));

  // (c) the root start writes nothing into the home: a home that takes no write (its ~/.profile is a folder here) starts the app
  const BOOT = read('deploy/docker/boot-root.sh');
  const OLD = `if ! grep -qs "local/bin" "/home/$USER_NAME/.profile"; then
  printf '\\nexport PATH="$HOME/.local/bin:$PATH"\\n' >> "/home/$USER_NAME/.profile"
  chown "$USER_NAME:$USER_NAME" "/home/$USER_NAME/.profile" || true
fi
`;
  const start = (text, name, npm = '/usr/local') => {
    const at = path.join(ROOT, name); const home = path.join(at, 'home/vibe'); const bin = path.join(at, 'bin');
    fs.mkdirSync(path.join(home, '.profile'), { recursive: true });
    for (const c of ['git', 'chown', 'usermod', 'groupmod']) sh(path.join(bin, c), '#!/bin/sh\nexit 0\n');
    sh(path.join(bin, 'id'), '#!/bin/sh\n[ "$1" = vibe ]\n'); sh(path.join(bin, 'mountpoint'), '#!/bin/sh\nexit 1\n');
    sh(path.join(bin, 'runuser'), '#!/bin/sh\necho "STARTED $* HOME=$HOME FIRST=${PATH%%:*} NPM=${npm_config_prefix-none}"\n');
    const file = sh(path.join(at, 'boot.sh'), text.replaceAll('/home/', `${at}/home/`).replaceAll('/etc/sudoers.d', `${at}/sudoers.d`));
    return { home, ...run('bash', [file], { PATH: `${bin}:/usr/bin:/bin`, npm_config_prefix: npm }), left: fs.readdirSync(home).join(' ') + '|' + fs.readdirSync(path.join(home, '.profile')).join(' ') };
  };
  const st = start(BOOT, 'boot');
  ok(st.rc === 0 && st.out === `STARTED -u vibe -- /usr/local/bin/vibespace-entrypoint HOME=${st.home} FIRST=${st.home}/.local/bin NPM=none\n` && st.left === '.profile|', 'the root start of a home that takes no write reaches the app, as the user, and leaves the home as it was', JSON.stringify(st));
  const DROP = 'if [ "${npm_config_prefix:-}" = /usr/local ]; then unset npm_config_prefix; fi\n'; const theirs = start(BOOT, 'boot-own', '/opt/of-the-operator'); const kept = start(anchored(BOOT, DROP, '', 'boot-root: root\'s word for npm not taken away'), 'boot-npm');
  ok(theirs.out.endsWith(' NPM=/opt/of-the-operator\n') && theirs.rc === 0, 'root\'s word for npm (the image\'s npm_config_prefix) is taken from the app; an operator\'s other value stays', JSON.stringify(theirs));
  ok(kept.out.endsWith(' NPM=/usr/local\n'), 'RED: a start that leaves it hands the app an npm that installs into the image again', JSON.stringify(kept));
  const was = start(anchored(BOOT, 'git config --system', OLD + 'git config --system', 'boot-root: the line into the home\'s file'), 'boot-old');
  ok(typeof was.rc === 'number' && was.rc !== 0 && !was.out.includes('STARTED'), 'RED: with the line it used to append to ~/.profile, that home stops the start', JSON.stringify(was));

  // (d) npm's folder is made at the start, and a home that takes no write is no reason to stop
  const EP = read('deploy/docker/entrypoint.sh'); const LINE = 'mkdir -p "$HOME/.local/lib/node_modules" 2>/dev/null || true\n';
  ok(EP.split(LINE).length === 2 && EP.indexOf(LINE) < EP.indexOf('# 2. User boot hook') && EP.indexOf('# 2. User boot hook') > 0, 'the entrypoint makes npm\'s folder once, before the person\'s own start file runs');
  const mk = (line, name, plain) => { const h = path.join(ROOT, name); fs.mkdirSync(h, { recursive: true }); if (plain) fs.writeFileSync(path.join(h, '.local'), ''); return { ...run('bash', ['-c', `set -euo pipefail\n${line}echo WENT ON`], { HOME: h, PATH: '/usr/bin:/bin' }), made: fs.existsSync(path.join(h, '.local/lib/node_modules')) }; };
  const m1 = mk(LINE, 'ep-a', false); const m2 = mk(LINE, 'ep-b', true); const m3 = mk(LINE.replace(' || true', ''), 'ep-c', true);
  ok(m1.made && m1.out === 'WENT ON\n' && !m2.made && m2.rc === 0 && m2.out === 'WENT ON\n', 'the folder is there after a start; where it cannot be made the start goes on', JSON.stringify([m1, m2]));
  ok(m3.rc !== 0 && m3.out === '', 'RED: without «|| true» a home that takes no folder stops the start', JSON.stringify(m3));

  const PROF = (EP.match(/^\[ -e "\$HOME\/\.profile" \] \|\| .*\n/m) || [''])[0]; const prof = (line, name, ready) => { const h = path.join(ROOT, name); fs.mkdirSync(h, { recursive: true }); ready(h); const r = run('bash', ['-c', `set -euo pipefail\n${line}echo WENT ON`], { HOME: h, PATH: '/usr/bin:/bin' }); let text = null; try { text = fs.readFileSync(path.join(h, '.profile'), 'utf-8'); } catch { } return { ...r, text }; };
  const f1 = prof(PROF, 'pr-a', () => {}); const f2 = prof(PROF, 'pr-b', (h) => fs.writeFileSync(path.join(h, '.profile'), 'mine\n')); const f3 = prof(PROF, 'pr-c', (h) => fs.symlinkSync('/nowhere/at-all', path.join(h, '.profile'))); const f4 = prof(PROF.replace(/ 2>\/dev\/null \|\| true\n$/, '\n'), 'pr-d', (h) => fs.symlinkSync('/nowhere/at-all', path.join(h, '.profile')));
  ok(PROF.length > 0 && EP.indexOf(PROF) < EP.indexOf('# 2. User boot hook') && f1.out === 'WENT ON\n' && /^# [^\n]+\n$/.test(String(f1.text)) && f2.text === 'mine\n' && f2.out === 'WENT ON\n' && f3.rc === 0 && f3.out === 'WENT ON\n' && f3.err === '',
    'a home with no ~/.profile gets one that holds a comment alone (an installer looks for a file that is there); the person\'s own is not touched; one that cannot be written stops nothing', JSON.stringify([f1, f2, f3]));
  ok(f4.rc !== 0 && f4.out === '', 'RED: without «|| true» that one line stops the start', JSON.stringify(f4));

  const DESK = (EP.match(/^if \[ ! -d "\$HOME\/\.config\/xfce4" \]; then\n(?:  [^\n]*\n)+fi\n/m) || [''])[0]; const desk = (text, name) => { const h = path.join(ROOT, name); fs.mkdirSync(h, { recursive: true }); fs.writeFileSync(path.join(h, '.config'), ''); return run('bash', ['-c', `set -euo pipefail\n${text}echo WENT ON`], { HOME: h, PATH: '/usr/bin:/bin' }); };
  const d1 = desk(DESK, 'dk-a'); const d2 = desk(anchored(DESK, 'mkdir -p "$HOME/.config" 2>/dev/null || true', 'mkdir -p "$HOME/.config"', 'entrypoint: the desktop\'s folder with no guard'), 'dk-b');
  ok(DESK.length > 0 && d1.rc === 0 && d1.out === 'WENT ON\n' && d2.rc !== 0 && d2.out === '', 'the desktop\'s first settings: a home that takes no folder is no reason to stop; RED: with no guard on it that line stops the start', JSON.stringify([d1, d2]));

  // (e) the build: the two files land where npm and a login shell read them, after the image's own installs, and the build ASKS
  const RCAT = 'COPY deploy/docker/npmrc /usr/local/lib/node_modules/npm/npmrc\n'; const PPAT = 'COPY deploy/docker/profile-path.sh /etc/profile.d/vibespace-path.sh\n';
  const lawsBroken = (text) => {
    const L = []; const rcAt = text.indexOf(RCAT); const ppAt = text.indexOf(PPAT); const askAt = text.indexOf('npm prefix -g');
    const last = Math.max(...[...text.matchAll(/^RUN npm install -g /gm)].map((m) => m.index));
    if (rcAt < 0) L.push('npm\'s file is not in npm\'s folder'); if (ppAt < 0) L.push('the login-shell file is not in /etc/profile.d');
    if (rcAt >= 0 && rcAt < last) L.push('a program of the image is installed after npm was turned to the home');
    const env = (text.slice(text.lastIndexOf('\nENV ')).match(/^\nENV (?:[^\n]*\\\n)*[^\n]*/) || [''])[0]; if (!/^\s+npm_config_prefix=\/usr\/local \\$/m.test(env) || text.lastIndexOf('\nENV ') < askAt) L.push('root with the user\'s home (a kubectl exec, an image built from this one) is not told the image\'s folder');
    if (!(text.indexOf('useradd -m -u 1000 -s /bin/bash vibe') > 0 && askAt > text.indexOf('useradd -m -u 1000 -s /bin/bash vibe') && askAt > rcAt && askAt > ppAt)) L.push('the build does not ask npm after both files and the user are there');
    return L;
  };
  ok(lawsBroken(df).length === 0, 'the image: both files where npm and a login shell read them, after its own installs, then the question', JSON.stringify(lawsBroken(df)));
  const early = lawsBroken(anchored(anchored(df, RCAT, '', 'Dockerfile: npm\'s file away'), 'RUN npm install -g @anthropic-ai', RCAT + 'RUN npm install -g @anthropic-ai', 'Dockerfile: npm\'s file early')); const none = lawsBroken(anchored(df, PPAT, '', 'Dockerfile: no login-shell file')); const rootless = lawsBroken(anchored(df, '    npm_config_prefix=/usr/local \\\n', '', 'Dockerfile: root not told'));
  ok(JSON.stringify([early, none, rootless]) === JSON.stringify([['a program of the image is installed after npm was turned to the home'], ['the login-shell file is not in /etc/profile.d'], ['root with the user\'s home (a kubectl exec, an image built from this one) is not told the image\'s folder']]), 'RED: npm turned to the home before the image\'s own installs, an image without the login-shell file, and one that does not tell root its folder, are each named', JSON.stringify([early, none, rootless]));

  const REAL = fs.realpathSync(ROOT); const step = (df.match(/^RUN (set -e; echo 'prefix=\/usr\/local' > \/root\/\.npmrc;(?:[^\n]*\\\n)*[^\n]*)$/m) || ['', ''])[1];
  // the image's folder played out: npm programs are links into its npm folder, another tool is a plain file; each says its name and version
  const LINKS = { claude: '@anthropic-ai/claude-code/cli.js', codex: '@openai/codex/bin/codex.js', 'agent-browser': 'agent-browser/bin/native', npm: 'npm/bin/npm-cli.js', npx: 'npm/bin/npx-cli.js' };
  const build = (name, says) => {
    const at = path.join(REAL, name); const bin = path.join(at, 'bin'); const img = path.join(at, 'usr/local'); fs.mkdirSync(path.join(at, 'root'), { recursive: true }); fs.mkdirSync(path.join(at, 'home/vibe/.npm'), { recursive: true });
    sh(path.join(img, 'bin/mc'), '#!/bin/sh\nexit 9\n'); for (const [n, to] of Object.entries(LINKS)) { if (n === says.gone) continue; sh(path.join(img, 'lib/node_modules', to), `#!/bin/sh\necho "${n} 1.0.0 $*"\n`); fs.symlinkSync(`../lib/node_modules/${to}`, path.join(img, 'bin', n)); }
    fs.writeFileSync(path.join(img, 'lib/node_modules/npm/bin/npx-image.js'), '#!/bin/sh\necho "npx 1.0.0 $*"\n'); fs.mkdirSync(path.join(at, 'tmp'));
    sh(path.join(bin, 'npx'), `#!/bin/sh\n[ "$1 $2" = "--no --" ] && [ -d "$HOME" ] && [ "\${HOME#${at}/tmp/}" != "$HOME" ] || exit 9\nshift 2; n=$1; shift\n${says.npx || ''}\nexec "${img}/bin/$n" "$@"\n`);
    sh(path.join(bin, 'npm'), `#!/bin/sh\n[ "$*" = "prefix -g --no-update-notifier" ] || exit 9\ncase "$HOME" in */root) echo "${says.root}";; */home/vibe) echo "${says.vibe}";; esac\n`);
    sh(path.join(bin, 'runuser'), '#!/bin/sh\n[ "$1 $2 $3" = "-u vibe --" ] || exit 9\nshift 3\nexec "$@"\n');
    sh(path.join(bin, 'bash'), `#!/bin/sh\nPATH="${says.first}:/usr/bin:/bin"\n[ "$1" = -lc ] && eval "$2"\n`);
    const r = run('/bin/sh', ['-c', step.replace(/\/(?:root|home|usr\/local)(?=[\/ ';])/g, (m) => at + m)], { PATH: `${bin}:/usr/bin:/bin`, TMPDIR: path.join(at, 'tmp') });
    return { rc: r.rc, err: r.err.trim(), root: fs.readdirSync(path.join(at, 'root')).join(' '), left: fs.readdirSync(path.join(at, 'tmp')).length, cache: fs.existsSync(path.join(at, 'home/vibe/.npm')), npx: fs.readlinkSync(path.join(img, 'bin/npx')), runs: (fs.statSync(path.join(img, 'lib/node_modules/npm/bin/npx-image.js')).mode & 0o111) === 0o111 };
  };
  const home = (name) => path.join(REAL, name, 'home/vibe'); const imgOf = (name) => path.join(REAL, name, 'usr/local'); const right = (name) => ({ root: imgOf(name), vibe: `${home(name)}/.local`, first: `${home(name)}/.local/bin` });
  const good = build('b-good', right('b-good'));
  ok(step.length > 0 && good.rc === 0 && good.err === '' && good.root === '.npmrc' && !good.cache && good.left === 0 && good.npx === '../lib/node_modules/npm/bin/npx-image.js' && good.runs, 'the build\'s questions run as they are written: the right answers pass, root keeps the image\'s folder by its own file, npx is the image\'s, nothing of npm is left in the home', JSON.stringify(good));
  const bads = [
    build('b-vibe', { ...right('b-vibe'), vibe: '/usr/local' }), build('b-root', { ...right('b-root'), root: '/elsewhere' }),
    build('b-first', { ...right('b-first'), first: '/usr/local/bin' }), build('b-mute', { ...right('b-mute'), vibe: '' }),
    build('b-npx', { ...right('b-npx'), npx: '[ "$n" != codex ] || { echo 0.2.3; exit 0; }' }), build('b-none', { ...right('b-none'), npx: '[ "$n" != agent-browser ] || { echo "npx canceled due to missing packages" >&2; exit 1; }' }), build('b-gone', { ...right('b-gone'), gone: 'claude' }),
  ];
  ok(bads.every((x) => x.rc === 1) && JSON.stringify(bads.map((x) => x.err)) === JSON.stringify([
    `npm's global folder for vibe is «/usr/local», not «${home('b-vibe')}/.local»`, `npm's global folder for root is «/elsewhere», not «${imgOf('b-root')}»`,
    `the first folder of vibe's login shell is «/usr/local/bin», not «${home('b-first')}/.local/bin»`, `npm's global folder for vibe is «», not «${home('b-mute')}/.local»`,
    'what npx codex runs for vibe is «0.2.3», not «codex 1.0.0 --version»', 'npx canceled due to missing packages\nwhat npx agent-browser runs for vibe is «», not «agent-browser 1.0.0 --version»', 'npx was not asked for claude: no npm program of that name in /usr/local/bin'.replace('/usr/local', imgOf('b-gone')),
  ]), 'RED: an npm that answers the image\'s folder, a root turned elsewhere, a login shell without the home\'s folder, an npm that says nothing, an npx that runs another project\'s program or none, and an image without one of its programs each stop the build by name', JSON.stringify(bads));

  // (f) `npx <a program of the image>`: the guard beside npm's own npx, as the image links it; npm's own files, off the network
  const GUARD = read('deploy/docker/npx-image.js'); const TOOL = 'image-tool';
  const says = (who) => `#!/bin/sh\necho "${who}: $# $* prefix=\${npm_config_prefix-none}"\n`;
  const installed = (pre, text) => { sh(path.join(pre, 'lib/node_modules/the-tool/cli.js'), text); fs.mkdirSync(path.join(pre, 'bin'), { recursive: true }); fs.symlinkSync('../lib/node_modules/the-tool/cli.js', path.join(pre, 'bin', TOOL)); };   // as npm installs a program
  const imageAt = (name, text = GUARD) => {
    const at = path.join(REAL, name); const img = path.join(at, 'img'); const pkg = path.join(img, 'lib/node_modules/npm'); fs.mkdirSync(path.join(pkg, 'bin'), { recursive: true }); installed(img, says('IMAGE'));
    for (const f of ['lib', 'node_modules', 'package.json', 'bin/npx-cli.js', 'bin/npm-cli.js']) fs.symlinkSync(path.join(npmDir, f), path.join(pkg, f));
    const guard = sh(path.join(pkg, 'bin/npx-image.js'), text === null ? '' : text);
    for (const [link, to] of [['node', process.execPath], ['npm', '../lib/node_modules/npm/bin/npm-cli.js'], ['npx', `../lib/node_modules/npm/bin/${text === null ? 'npx-cli.js' : 'npx-image.js'}`]]) fs.symlinkSync(to, path.join(img, 'bin', link));
    return { at, img, guard, home: path.join(at, 'home'), work: path.join(at, 'home/work') };
  };

  // the folder the guard names to npm: by what npm was asked, by the search path, by what the file of that name is
  // a person's own script around the program: its words grow by one at each start, so that a red one, which starts itself again, ends
  const own = (head = '#!/bin/sh\n', first = '') => `${head}echo "OWN $*"\n[ $# -lt 4 ] || exit 3\n${first}npx ${TOOL} --own "$@"\n`;
  const EARLY = 'early/node_modules/.bin'; const LATE = 'late/node_modules/.bin';   // as another tool of npm's kind installs a program
  // it reaches npx through another file of the person's; the start files that pnpm and asdf write
  const FAR = '#!/bin/sh\necho "OWN $*"\n[ $# -lt 4 ] || exit 3\nexec latest --own "$@"\n'; const LATEST = `#!/bin/sh\nexec npx ${TOOL} "$@"\n`;
  const PNPM = '#!/bin/sh\nbasedir=$(dirname "$(echo "$0" | sed -e \'s,\\\\,/,g\')")\nif [ -x "$basedir/node" ]; then\n  exec "$basedir/node"  "$basedir/global/5/node_modules/the-tool/cli.js" "$@"\nelse\n  exec node  "$basedir/global/5/node_modules/the-tool/cli.js" "$@"\nfi\n'; const ASDF = `#!/usr/bin/env bash\n# asdf-plugin: nodejs 22.0.0\nexec asdf exec "${TOOL}" "$@"\n`;
  const { SHIM_MARKER } = req(path.join(REPO, 'src/browser-verbs.js'));
  const table = (name, text) => { const it = imageAt(name, text); installed(path.join(it.at, 'home/.local'), says('HOME')); installed(path.join(it.at, 'pkg'), `#!/bin/sh\n# npx ${TOOL}\n`); for (const [d, body] of [[EARLY, says('EARLY')], [LATE, says('EARLY')], ['own', own()], ['mute-own', own('')], ['far', FAR], ['pnpm', PNPM], ['asdf', ASDF], ['closed', says('CLOSED')], ['vs', read('data/bin/agent-browser')], ['marked', `#!/bin/sh\n# ${SHIM_MARKER}\n`], ['binary', '\x7fELF npx \n']]) sh(path.join(it.at, d, TOOL), body); fs.chmodSync(path.join(it.at, 'closed', TOOL), 0o111); return it; };
  const t0 = table('t-table');
  fs.mkdirSync(path.join(t0.at, 'folder', TOOL), { recursive: true }); fs.mkdirSync(path.join(t0.at, 'mute')); fs.writeFileSync(path.join(t0.at, 'mute', TOOL), '', { mode: 0o644 }); fs.mkdirSync(path.join(t0.at, 'gone')); fs.symlinkSync('./no-such-file', path.join(t0.at, 'gone', TOOL));
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y); const HB = 'home/.local/bin';
  const pick = (it, first = [], { ask = { args: [TOOL, 'a'], call: '', packages: [] }, env = {} } = {}) => { const r = req(it.guard).choose(ask, { PATH: [...first.map((d) => path.join(it.at, d)), 'here', `${it.img}/bin`, '/usr/bin'].join(':'), ...env }); return r && [path.relative(it.at, r.dir), r.onPath]; };
  const byPath = [pick(t0), pick(t0, [HB]), pick(t0, [EARLY, HB]), pick(t0, ['folder', 'mute', 'gone']), pick(t0, [], { env: { PATH: '/usr/bin' } }), pick(t0, [], { env: { PATH: '' } }), pick(t0, [], { env: { npm_config_prefix: `${t0.home}/.local`, npm_config_global: 'true' } })];
  ok(same(byPath, [['img/bin', true], [HB, true], [EARLY, true], ['img/bin', true], ['img/bin', false], ['img/bin', true], ['img/bin', true]]), 'a program of the image: the first folder of the search path that holds one that runs (the home\'s, one before it), the image\'s where there is none; a folder, a file that does not run and a link that points nowhere are none; what npm wrote into the environment changes nothing', JSON.stringify(byPath));
  const npms = [{ args: ['no-such-tool'] }, { args: [`${TOOL}@latest`] }, { args: [`./${TOOL}`] }, { args: [TOOL], packages: ['x'] }, { args: [TOOL], call: 'x' }, { args: [] }].map((ask) => pick(t0, [], { ask }));
  ok(npms.length === 6 && npms.every((r) => r === null), 'any other name, a version, a path, a package named, a call and no name at all are npm\'s to answer', JSON.stringify(npms));
  // what npx may start, and what it passes over: each folder in front of the home's
  const STARTED = [HB, 'pkg/bin', EARLY, 'binary', 'vs', 'marked']; const PASSED = ['own', 'mute-own', 'far', 'pnpm', 'asdf', 'closed']; const meets = (it, dirs) => dirs.map((d) => pick(it, [d, HB]));
  const goes = meets(t0, STARTED), over = meets(t0, PASSED), chain = [pick(t0, ['own', 'far', LATE, HB]), pick(t0, PASSED)];
  ok(same(goes, STARTED.map((d) => [d, true])) && read('data/bin/agent-browser').includes(SHIM_MARKER), 'npx starts what the shell meets first where that is an installed program (a link into a node_modules: the home\'s, another folder\'s), a binary, or VibeSpace\'s own agent-browser, known by the marker the product\'s own readers know it by', JSON.stringify(goes));
  ok(same(over, PASSED.map(() => [HB, false])) && same(chain, [[LATE, false], ['img/bin', false]]), 'it passes over a script of that name, whatever it holds: with an interpreter line, without one, one that reaches npx through another file, the start files of pnpm and asdf, and a file that cannot be read; the next one on the path follows, the image\'s at the end', JSON.stringify([over, chain]));
  const reds = [
    ['the search path not asked', 'filter((d) => runs(path.join(d, name)))', 'filter(() => false)', (it) => meets(it, [EARLY]), [['img/bin', false]]], ['nothing is passed over', 'all.find((d) => mayStart(path.join(d, name)))', 'all[0]', (it) => meets(it, PASSED), PASSED.map((d) => [d, true])],
    ['a script judged by its own words', "head.startsWith('\\x7fELF') || ", '!/\\bnpx\\b/.test(head) || ', (it) => meets(it, ['own', 'far', 'pnpm', 'asdf']), [[HB, false], ['far', true], ['pnpm', true], ['asdf', true]]], ['one that cannot be read is started', '} catch { return false; }\n};\n/** does', '} catch { return true; }\n};\n/** does', (it) => meets(it, ['closed']), [['closed', true]]],
    ['VibeSpace\'s own file not known', ` || head.includes('${SHIM_MARKER}')`, '', (it) => meets(it, ['vs', 'marked']), [[HB, false], [HB, false]]], ['a binary not known', "head.startsWith('\\x7fELF') || ", '', (it) => meets(it, ['binary']), [[HB, false]]], ['an installed program not known', "if (fs.realpathSync(f).includes('/node_modules/')) return true;", '', (it) => meets(it, ['pkg/bin', EARLY]), [['img/bin', false], ['img/bin', false]]],
  ].map(([what, from, to, ask, want], i) => { const got = ask(table(`t-red-${i}`, anchored(GUARD, from, to, `npx-image: ${what}`))); return { what, got, red: same(got, want) }; });
  ok(reds.length === 7 && reds.every((r) => r.red), 'RED: a guard that does not ask the search path, one that passes over nothing, one that judges a script by its own words, one that starts what it cannot read, one that does not know VibeSpace\'s own file, a binary or an installed program: each answers another folder', JSON.stringify(reds));

  if (!npmThere) { skip('NOT FORMED: the real starts of npm\'s own npx behind the guard, for the same reason'); break image; }
  // the real starts: npm's own npx and npm behind the guard, an image, a home and a project; no request leaves (a registry on a closed port, and npm told it is offline)
  const begin = (name, { text = GUARD, cmd = 'npx', args = ['--no', '--', TOOL, 'a', 'b c'], home = false, files = {}, first = '', pkg = null, cwd = 'home/work' } = {}) => new Promise((done) => {
    const it = imageAt(name, text); const of = (a) => a.replace('@AT@', it.at); fs.mkdirSync(it.work, { recursive: true }); fs.mkdirSync(path.join(it.at, cwd), { recursive: true }); if (home) installed(path.join(it.home, '.local'), says('HOME')); for (const [file, body] of Object.entries(files)) sh(path.join(it.at, file), body);
    if (pkg) fs.writeFileSync(path.join(it.work, 'package.json'), JSON.stringify(pkg)); fs.writeFileSync(path.join(it.home, '.npmrc'), `prefix=~/.local\nglobalconfig=${it.img}/etc/npmrc\n`);
    const quiet = { npm_config_offline: 'true', npm_config_registry: 'http://127.0.0.1:9/', npm_config_update_notifier: 'false', npm_config_logs_max: '0', npm_config_cache: path.join(it.at, 'cache') };
    const c = execFile(path.resolve(it.img, 'bin', of(cmd)), args.map(of), { cwd: path.join(it.at, cwd), encoding: 'utf-8', timeout: 30000, env: { HOME: it.home, PATH: `${first ? `${of(first)}:` : ''}${it.home}/.local/bin:${it.img}/bin:/usr/bin:/bin`, ...quiet } }, (e, out, err) => done({ rc: e ? (typeof e.code === 'number' ? e.code : -1) : 0, out: String(out).replaceAll(it.at, ''), err: String(err).replaceAll(it.at, '') })); c.stdin.end();
  });
  const OTHER = { [`img/bin/${TOOL}`]: '#!/bin/sh\nother-tool\n', 'img/bin/other-tool': '#!/bin/sh\necho THE IMAGE HAS IT\n', 'home/.local/bin/other-tool': '#!/bin/sh\necho THE HOME HAS IT\n' };
  const OWN = { home: true, first: '@AT@/home/bin' }; const TYPED = { cmd: '/bin/sh', args: ['-c', `${TOOL} a "b c"`] };   // typed by its name in a shell
  const SPACE = { first: 'bin', cwd: 'home/work/one', files: { [`home/work/one/bin/${TOOL}`]: own('#!/bin/sh\n', 'cd sub && '), 'home/work/one/sub/x': '', 'home/work/one/package.json': '{ "name": "one", "version": "1.0.0" }' }, pkg: { name: 'x', version: '1.0.0', workspaces: ['one'] } };   // npm starts the program in the workspace's folder, not where npx stands
  const [asIs, inHome, inWork, inScript, inNpms, elsewhere, spaces, wrapped, byPathOf, typed, here, space, pathRed, typedRed, far, farRed, hereRed, spaceRed, nobody, inner, innerRed, shape, bare] = await Promise.all([
    ['x-image', {}], ['x-home', { home: true }], ['x-work', { files: { [`home/work/node_modules/.bin/${TOOL}`]: says('PROJECT') } }],
    ['x-script', { cmd: 'npm', args: ['run', '-s', 'review'], pkg: { name: 'x', version: '1.0.0', scripts: { review: `npx ${TOOL} a` } } }], ['x-npms', { cwd: 'home/.local' }],
    ['x-elsewhere', { home: true, args: ['--prefix', '@AT@/else', TOOL, 'a'], files: { [`home/work/node_modules/.bin/${TOOL}`]: says('PROJECT'), 'else/package.json': '{}' } }],
    ['x-spaces', { args: ['--workspaces', TOOL, 'a'], first: `@AT@/${EARLY}`, files: { [`${EARLY}/${TOOL}`]: says('EARLY'), 'home/work/one/package.json': '{ "name": "one", "version": "1.0.0" }', 'home/work/two/package.json': '{ "name": "two", "version": "1.0.0" }' }, pkg: { name: 'x', version: '1.0.0', workspaces: ['one', 'two'] } }],
    ['x-wrapped', { ...OWN, files: { [`home/bin/${TOOL}`]: own() } }],
    ['x-own-path', { ...OWN, cmd: `@AT@/home/bin/${TOOL}`, args: ['a', 'b c'], files: { [`home/bin/${TOOL}`]: own() } }], ['x-own-typed', { ...OWN, ...TYPED, files: { [`home/bin/${TOOL}`]: own('') } }], ['x-own-here', { ...TYPED, first: '.', files: { [`home/work/${TOOL}`]: own('') } }], ['x-own-space', { ...TYPED, ...SPACE }],
    ['x-own-path-red', { ...OWN, cmd: `@AT@/home/bin/${TOOL}`, args: ['a', 'b c'], files: { [`home/bin/${TOOL}`]: own() }, text: anchored(GUARD, 'all.find((d) => mayStart(path.join(d, name)))', 'all[0]', 'npx-image: nothing is passed over (a start)') }],
    ['x-own-typed-red', { ...OWN, ...TYPED, files: { [`home/bin/${TOOL}`]: own('') }, text: anchored(GUARD, "head.startsWith('\\x7fELF')", "!head.startsWith('#!')", 'npx-image: only a script with an interpreter line') }],
    ['x-own-far', { ...OWN, ...TYPED, files: { [`home/bin/${TOOL}`]: FAR, 'home/bin/latest': LATEST } }], ['x-own-far-red', { ...OWN, ...TYPED, files: { [`home/bin/${TOOL}`]: FAR, 'home/bin/latest': LATEST }, text: anchored(GUARD, "head.startsWith('\\x7fELF')", '!/\\bnpx\\b/.test(head)', 'npx-image: a script judged by its own words') }],
    ['x-own-here-red', { ...TYPED, first: '.', files: { [`home/work/${TOOL}`]: own('') }, text: anchored(GUARD, '.map((d) => path.resolve(runPath, d))', ".filter((d) => d.startsWith('/'))", 'npx-image: a relative folder not seen') }],
    ['x-own-space-red', { ...TYPED, ...SPACE, text: anchored(GUARD, 'path.resolve(runPath, d)', 'path.resolve(d)', 'npx-image: a relative folder seen from the folder npx stands in') }],
    ['x-nobody', { args: ['-yq', 'no-such-tool', TOOL, 'a'] }],
    ['x-inner', { files: OTHER }], ['x-inner-red', { files: OTHER, text: anchored(GUARD, "real(at && at.onPath && o.event === 'npx' && !holds(o.path, at.name) ?", 'real(false ?', 'npx-image: npm\'s folder left in front') }],
    ['x-shape', { text: anchored(GUARD, "around('libnpmexec',", "around('libnpmexec-gone',", 'npx-image: an npm of another shape') }], ['x-bare', { text: null }],
  ].map(([name, o]) => begin(name, o)));
  const HOMES = 'prefix=/home/.local\n';
  ok(asIs.rc === 0 && asIs.out === `IMAGE: 2 a b c ${HOMES}` && inHome.out === `HOME: 2 a b c ${HOMES}`, 'npx <a program of the image> runs the image\'s with none in the home, and the home\'s where there is one; its words whole; npm\'s own folder in its environment is the home\'s (an update it starts goes there)', JSON.stringify([asIs, inHome]));
  ok(inWork.rc === 0 && inWork.out === `PROJECT: 2 a b c ${HOMES}` && nobody.rc > 0 && nobody.out === '' && nobody.err.includes('no-such-tool'), 'the project\'s own program comes first, and a name the image does not hold is npm\'s to answer, whatever follows it', JSON.stringify([inWork, nobody]));
  ok(inScript.rc === 0 && inScript.out === `IMAGE: 1 a ${HOMES}` && inNpms.rc === 0 && inNpms.out === `IMAGE: 2 a b c ${HOMES}`, 'inside `npm run` (npm\'s settings in the environment) and in npm\'s own folder (where npm\'s npx looks for no global program at all) it is the image\'s program too', JSON.stringify([inScript, inNpms]));
  ok(elsewhere.rc === 0 && elsewhere.out.startsWith('HOME: 1 a ') && spaces.rc === 0 && spaces.out === `EARLY: 1 a ${HOMES}`.repeat(2), 'npm sent to another project does not run this folder\'s own program; one npx over two workspaces starts the same program in both', JSON.stringify([elsewhere, spaces]));
  ok(wrapped.rc === 0 && wrapped.out === `HOME: 2 a b c ${HOMES}`, 'npx does not start a person\'s own script of that name: the home\'s program, with the words as they were given', JSON.stringify(wrapped));
  ok([byPathOf, typed, far].every((r) => r.rc === 0 && r.out === `OWN a b c\nHOME: 3 --own a b c ${HOMES}`) && [here, space].every((r) => r.rc === 0 && r.out === `OWN a b c\nIMAGE: 3 --own a b c ${HOMES}`), 'that script started by its own path, typed by its name with no interpreter line, reaching npx through another file, and found through a relative folder of the path, in a workspace that npm goes back to as well: it runs once, its own words reach the program once, one program is started', JSON.stringify([byPathOf, typed, far, here, space]));
  ok([pathRed, typedRed, farRed, hereRed, spaceRed].every((r) => r.rc !== 0 && r.out === 'OWN a b c\nOWN --own a b c\nOWN --own --own a b c\n'), 'RED: a guard that passes over nothing, one that knows only scripts with an interpreter line, one that judges a script by its own words, one that does not see a relative folder, one that sees it from the wrong place: the script starts itself again and again (its own bound ends it here), the program never', JSON.stringify([pathRed, typedRed, farRed, hereRed, spaceRed]));
  ok(inner.out === 'THE HOME HAS IT\n' && innerRed.out === 'THE IMAGE HAS IT\n', 'a program that one starts is the one the shell finds (RED: with npm\'s folder left in front of the path it is the image\'s older one)', JSON.stringify([inner, innerRed]));
  ok(shape.rc > 0 && shape.out === '' && shape.err.split('\n').filter((l) => l.startsWith('npx-image: ')).join('|') === 'npx-image: the guard for the image\'s own programs is off (Cannot find module \'libnpmexec-gone\'); npm\'s own answer follows' && shape.err.includes(`127.0.0.1:9/${TOOL}`), 'an npm of another shape: one line says that the guard is off, and npm\'s own answer follows', JSON.stringify(shape));
  ok(bare.rc > 0 && bare.out === '' && bare.err.includes(`127.0.0.1:9/${TOOL}`), 'RED: npm\'s own npx in that image does not find the image\'s program and asks the registry for a package of its name', JSON.stringify(bare));
}

if (skipped) console.log('\nskipped, by name above:', skipped);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
