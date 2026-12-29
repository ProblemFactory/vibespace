#!/usr/bin/env node
// test-plugin-news-cost — row B-44c1 (lane bl-accounts, 主开发 r18703 / r18766): WHAT A LOOK FOR NEW VERSIONS MAY COST, WITH NOBODY THERE. No program is started by the hub's
// own process; what git writes is held to a bound in bytes, at the fetch, the checkout and the titles, whatever the disk says of it; a package that was refused is fetched
// once, and what is no fault of the package is asked for again. (Section H of test-plugin-news until 2026-12-28, r18825; the stage is shared.)
// FAST, in process. Run: node scripts/test-plugin-news-cost.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { stage } from './fixtures/plugin-news-stage.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const { root, vsp, gh, create, madeOf, work, DOOR, FLOOD, push, asked, world, KIT, NOTES, close } = stage('plugin-news-cost');
const { ChildProcess } = require('node:child_process'), CS = require(path.join(REPO, 'src/server/child-starter.js')), spawn0 = ChildProcess.prototype.spawn;

// NO PROGRAM IS STARTED BY THE HUB'S OWN PROCESS: git and unzip ride its starter (a start from here forks the whole hub and holds everybody)
const starts = async (make) => {
  push('10.0.0'); gh.list = [vsp('acme.notes', '10.0.0')]; const x = await world(make, { install: [KIT, NOTES] }); push('10.1.0'); gh.list = [vsp('acme.notes', '10.1.0'), ...gh.list];
  const own = [], n0 = CS.childStarter().stats().requests; ChildProcess.prototype.spawn = function (o) { if (!(o.args || []).some((a) => /child-starter-proc\.js$/.test(a))) own.push(path.basename(String(o.file))); return spawn0.call(this, o); };
  try { await x.look(); } finally { ChildProcess.prototype.spawn = spawn0; }
  return { own: own.join(' '), asked: CS.childStarter().stats().requests - n0, rows: [x.row('acme.kit').version, x.row('acme.notes').version] };
};
const DIRECT = ['childStarter().run(cmd, args, { wholeEnv: true, env, timeoutMs: timeout, maxBuffer: SAID_MAX, capture: true, ...more })', "new Promise((res) => require('child_process').execFile(cmd, args, { env, timeout }, (err, stdout, stderr) => res({ code: err ? 1 : 0, stdout: String(stdout), stderr: String(stderr) })))"];
const ride = await starts(create), fork = await starts(madeOf('starts-itself', { inst: [DIRECT] }));
ok(same(ride, { own: '', asked: 8, rows: ['10.1.0', '10.1.0'] }) && same(fork, { own: 'git-stand-in git-stand-in git-stand-in git-stand-in git-stand-in unzip unzip unzip', asked: 0, rows: ['10.1.0', '10.1.0'] }), 'a look over a git plugin and a release plugin: its eight programs are the starter\'s, none is started by this process (RED CONTROL, the direct road: all eight)', { ride, fork });

// A FETCH THAT DOES NOT END: this git writes for as long as it is let; the package may hold one megabyte here
const small = { packageBounds: { bytes: 1024 * 1024, files: 50, everyMs: 40 } }, left = (x) => fs.readdirSync(path.join(x.dir, 'data/plugins-staging')).length;
push('11.0.0'); const f = await world(create, { install: [KIT], more: small }); f.L.setEnabled('acme.kit', true); push('11.0.5'); await f.look(); const before = f.row('acme.kit').version; push('11.1.0'); fs.writeFileSync(FLOOD, 'fetch'); asked();
await f.look(); const cut = f.row('acme.kit'), a1 = asked(), at = f.L.list().find((p) => p.id === 'acme.kit'), gone = left(f); await f.look(); const again = f.row('acme.kit'), a2 = asked();
ok(before === '11.0.5' && cut.code === 'plugin_too_large' && /larger than 1 MB/.test(cut.why) && cut.state === null && a1 === 'ls-remote fetch' && gone === 0 && at.version === '11.0.0' && at.enabled === true, 'a package that grows past its cap: git is ended while it writes (its own limit is a minute away), the stage is gone, the installed one stands, and the row says why, no more the version that an earlier look had found', { before, cut, a1, gone, at: [at.version, at.enabled] });
ok(a2 === 'ls-remote' && again.code === 'plugin_too_large' && again.why === cut.why, 'the next look fetches nothing: that commit was refused already, and the row still says why', { a2, again });
fs.writeFileSync(DOOR, 'fatal: unable to access\n'); await f.look(); fs.rmSync(DOOR); asked(); await f.look(); const after = asked();
f.L.shutdown(); const newer = await world(create, { dir: f.dir, hostVersion: '2.369.999', more: small }); await newer.look(); const other = asked(); fs.rmSync(FLOOD); push('11.2.0'); await newer.look();
ok(after === 'ls-remote' && other === 'ls-remote fetch' && newer.row('acme.kit').state === 'new' && newer.row('acme.kit').version === '11.2.0' && !('passed' in newer.stored().by['acme.kit']), '…nor after a look that found no host; another VibeSpace judges it anew, and the next commit is told as ever', { after, other, row: newer.row('acme.kit') });
const UNBOUND = madeOf('without-a-bound', { inst: [['if (n > most) { over = true; end.abort(); } else timer', 'timer'], ['if (over || (await bytesIn(dir, most)) > most) throw unfit(413,', 'if (over) throw unfit(413,']] });
push('11.3.0'); const u0 = await world(create, { install: [KIT] }); u0.L.shutdown(); const u = await world(UNBOUND, { dir: u0.dir, more: { ...small, gitTimeoutMs: 900 } }); push('11.4.0'); fs.writeFileSync(FLOOD, 'fetch'); await u.look(); asked(); await u.look(); const u2 = asked();
ok(u.row('acme.kit').code === 'plugin_git_timeout' && u2 === 'ls-remote fetch', 'RED CONTROL (no bound in bytes, as it was): it writes until its time is over, and again at the next look', { row: u.row('acme.kit'), u2 });
// …and the titles, whose host sends the files with them; the dialog is drawn without
fs.writeFileSync(FLOOD, '--filter'); const t = await world(create, { dir: u.dir, more: small }), bare_ = await t.L.news.open('acme.kit'); fs.rmSync(FLOOD);
ok(bare_.version === '11.4.0' && bare_.notes.kind === 'none' && left(t) === 0, 'a history of titles that weighs too much is let go: the dialog says what changed without them', { version: bare_.version, notes: bare_.notes, left: left(t) });
// …THE CHECKOUT too: a small pack may hold files that are far larger
push('11.5.0'); const c0 = await world(create, { install: [KIT], more: small }); push('11.6.0'); fs.writeFileSync(FLOOD, 'checkout'); await c0.look(); const c5 = c0.row('acme.kit'), cLeft = left(c0);
const NO_CHECK = madeOf('checkout-without-a-bound', { inst: [['await within(dest, { most: bytes * 2.2 + files * 4096, cap: bytes, everyMs }, (signal) => gitRun(gitBin, [\'-C\', dest, \'checkout\', \'--quiet\', \'--detach\', \'FETCH_HEAD\'], { signal }));', "await gitRun(gitBin, ['-C', dest, 'checkout', '--quiet', '--detach', 'FETCH_HEAD'], { timeout: 900 });"]] });
push('11.6.5'); const c6 = await world(NO_CHECK, { dir: c0.dir, more: small, hostVersion: '2.369.998' }); await c6.look(); const c7 = c6.row('acme.kit'); fs.rmSync(FLOOD);
ok(c5.code === 'plugin_too_large' && cLeft === 0 && c7.code === 'plugin_git_timeout', 'the checkout is held to its bound as the fetch is (RED CONTROL, that half without it: it writes until its time is over)', { c5, cLeft, c7 });
// A GOOD PACKAGE ON A DISK THAT SAYS MORE THAN IT HOLDS (XFS, of a file that is still written: up to three times its size)
const fsp = require('node:fs/promises'), lstat0 = fsp.lstat, noise = path.join(work, 'noise.bin');
const thrice = async (make) => {
  push('11.7.0'); const x0 = await world(create, { install: [KIT] }); x0.L.shutdown(); fs.writeFileSync(noise, require('node:crypto').randomBytes(600 * 1024)); push('11.8.0'); const x = await world(make, { dir: x0.dir, more: small });
  fsp.lstat = async (...a) => { const st = await lstat0(...a); st.blocks = 3 * Math.ceil(st.size / 512); return st; }; try { await x.look(); } finally { fsp.lstat = lstat0; fs.rmSync(noise); }
  const r = x.row('acme.kit'); return r.code || `${r.state} ${r.version}`;
};
const by1 = await thrice(create), by3 = await thrice(madeOf('by-the-disk', { inst: [['Math.ceil(Math.max(st.size, 1) / 4096) * 4096', 'Math.max(st.size, st.blocks * 512)']] }));
ok(by1 === 'new 11.8.0' && by3 === 'plugin_too_large', 'a package below its cap, on a disk that names three times its blocks: it comes in (RED CONTROL, counted by the disk: called too large)', { by1, by3 });

// A RELEASE THAT WAS REFUSED is fetched once, until its author puts another file under that tag; what is NO fault of the package is asked for again: a disk that is
// full (unzip's own code for it), another page in the place of the file
const file_ = (v) => path.join(root, `acme.notes-${v}.vsp`), assetOf = () => gh.list[0].assets[0], fetched = () => { const k = gh.asked.filter((x) => x === 'asset').length; gh.asked.length = 0; return k; };
gh.list = [vsp('acme.notes', '11.0.0')]; const q = await world(create, { install: [NOTES] }); gh.list = [vsp('acme.notes', '11.1.0'), ...gh.list]; const good = fs.readFileSync(file_('11.1.0')), says = () => [q.row('acme.notes').code || q.row('acme.notes').version, fetched()]; fetched();
const tools = path.join(root, 'tools'), PATH0 = process.env.PATH; fs.mkdirSync(tools); fs.writeFileSync(path.join(tools, 'unzip'), `#!/bin/sh\ncase "$1" in -q) echo 'write error (disk full?)' >&2; exit 50 ;; esac\nPATH='${PATH0}'; exec unzip "$@"\n`, { mode: 0o755 });
process.env.PATH = `${tools}:${PATH0}`; await q.look(); const full = says(); await q.look(); const full2 = says(); process.env.PATH = PATH0;
fs.writeFileSync(file_('11.1.0'), '<html>a proxy asks for a sign-in</html>'); await q.look(); const page = says(); await q.look(); const page2 = says();
assetOf().size = fs.statSync(file_('11.1.0')).size; await q.look(); const torn = says(); await q.look(); const torn2 = says(); fs.writeFileSync(file_('11.1.0'), good); Object.assign(assetOf(), { size: good.length, updated_at: '2026-12-28T00:00:00Z' }); await q.look(); const mended = says();
ok(same([full, full2, page, page2], [['failed', 1], ['failed', 1], ['plugin_file_missed', 1], ['plugin_file_missed', 1]]), 'a full disk and a page in the place of the file are no refusal of the package: it is fetched again at each look', { full, full2, page, page2 });
ok(same([torn, torn2, mended], [['plugin_tree_rejected', 1], ['plugin_tree_rejected', 0], ['11.1.0', 1]]), 'a file that is no archive is fetched once; another one under the same tag is read, and told', { torn, torn2, mended });

close();
report('test-plugin-news-cost');
