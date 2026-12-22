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
import { execFileSync, spawnSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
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
{
  const df = read('deploy/docker/Dockerfile'); const RC = read('deploy/docker/npmrc');
  const sh = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, { mode: 0o755 }); return file; };
  const run = (cmd, args, env) => { const r = spawnSync(cmd, args, { env, cwd: ROOT, encoding: 'utf-8', timeout: 20000 }); return { rc: r.status, out: String(r.stdout || ''), err: String(r.stderr || '') }; };

  // (a) npm's own loader over the image's file: the home; a person's own ~/.npmrc wins; without the file, the image's folder
  const npmDir = path.join(path.dirname(path.dirname(fs.realpathSync(process.execPath))), 'lib/node_modules/npm');
  const npmThere = fs.existsSync(path.join(npmDir, 'node_modules/@npmcli/config/package.json'));
  ok(npmThere, `npm stands beside this node, with the settings loader the next legs run (${npmDir})`);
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
  const NONE = { home: '/none', img: '/none', prefix: '' }; const under = async (o) => (npmThere ? prefixUnder(o) : NONE);
  const a = await under(); const b = await under({ own: 'prefix=/somewhere/of-mine\n' }); const red = await under({ rc: null });
  ok(a.prefix === path.join(a.home, '.local'), `npm with the image's settings file installs a global program under the home (${path.relative(a.home, a.prefix)})`, JSON.stringify(a));
  ok(b.prefix === '/somewhere/of-mine', 'a folder the person set in ~/.npmrc still wins', JSON.stringify(b));
  ok(red.prefix === red.img, 'RED: npm without that file installs into the image\'s own folder, which a rebuild takes', JSON.stringify(red));
  const mirror = 'registry=http://mirror.invalid/\n'; const g = await under({ machine: mirror }); const gRed = await under({ machine: mirror, rc: () => anchored(RC, 'globalconfig=/usr/local/etc/npmrc\n', '', 'npmrc: no word on the machine\'s file') });
  ok(g.registry === 'http://mirror.invalid/' && g.prefix === path.join(g.home, '.local'), 'a registry in the image\'s machine-wide file (/usr/local/etc/npmrc) is read as before', JSON.stringify(g));
  ok(typeof gRed.registry === 'string' && gRed.registry !== 'http://mirror.invalid/' && gRed.prefix === path.join(gRed.home, '.local'), 'RED: without the second line npm looks for that file under the home, and the mirror is lost in silence', JSON.stringify(gRed));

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

  const step = (df.match(/^RUN (set -e; echo 'prefix=\/usr\/local' > \/root\/\.npmrc;(?:[^\n]*\\\n)*[^\n]*)$/m) || ['', ''])[1];
  const build = (name, says) => {
    const at = path.join(ROOT, name); const bin = path.join(at, 'bin'); fs.mkdirSync(path.join(at, 'root'), { recursive: true }); fs.mkdirSync(path.join(at, 'home/vibe/.npm'), { recursive: true });
    sh(path.join(bin, 'npm'), `#!/bin/sh\n[ "$*" = "prefix -g --no-update-notifier" ] || exit 9\ncase "$HOME" in */root) echo "${says.root}";; */home/vibe) echo "${says.vibe}";; esac\n`);
    sh(path.join(bin, 'runuser'), '#!/bin/sh\n[ "$1 $2 $3" = "-u vibe --" ] || exit 9\nshift 3\nexec "$@"\n');
    sh(path.join(bin, 'bash'), `#!/bin/sh\nPATH="${says.first}:/usr/bin:/bin"\n[ "$1" = -lc ] && eval "$2"\n`);
    const r = run('/bin/sh', ['-c', step.replace(/\/(?:root|home)(?=[\/ ])/g, (m) => at + m)], { PATH: `${bin}:/usr/bin:/bin` });
    return { rc: r.rc, err: r.err.trim(), root: fs.readdirSync(path.join(at, 'root')).join(' '), cache: fs.existsSync(path.join(at, 'home/vibe/.npm')) };
  };
  const home = (name) => path.join(ROOT, name, 'home/vibe');
  const good = build('b-good', { root: '/usr/local', vibe: `${home('b-good')}/.local`, first: `${home('b-good')}/.local/bin` });
  ok(step.length > 0 && good.rc === 0 && good.err === '' && good.root === '.npmrc' && !good.cache, 'the build\'s question run as it is written: the right answers pass, root keeps the image\'s folder by its own file, nothing of npm is left in the home', JSON.stringify(good));
  const bads = [
    build('b-vibe', { root: '/usr/local', vibe: '/usr/local', first: `${home('b-vibe')}/.local/bin` }),
    build('b-root', { root: '/elsewhere', vibe: `${home('b-root')}/.local`, first: `${home('b-root')}/.local/bin` }),
    build('b-first', { root: '/usr/local', vibe: `${home('b-first')}/.local`, first: '/usr/local/bin' }),
    build('b-mute', { root: '/usr/local', vibe: '', first: `${home('b-mute')}/.local/bin` }),
  ];
  ok(bads.every((x) => x.rc === 1) && JSON.stringify(bads.map((x) => x.err)) === JSON.stringify([
    `npm's global folder for vibe is «/usr/local», not «${home('b-vibe')}/.local»`, 'npm\'s global folder for root is «/elsewhere», not «/usr/local»',
    `the first folder of vibe's login shell is «/usr/local/bin», not «${home('b-first')}/.local/bin»`, `npm's global folder for vibe is «», not «${home('b-mute')}/.local»`,
  ]), 'RED: an npm that answers the image\'s folder, a root turned elsewhere, a login shell without the home\'s folder and an npm that says nothing each stop the build by name', JSON.stringify(bads));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
