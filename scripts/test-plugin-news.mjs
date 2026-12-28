#!/usr/bin/env node
// test-plugin-news — row B-44c1 (lane bl-accounts, 主开发 r18549 / r18553): A PLUGIN SAYS BY ITSELF THAT IT HAS A NEW VERSION.
//   A. what counts as new, for each source (PURE src/plugin-news.js)
//   B. the look over real plugins: a real git repository, a release list, a folder, a file; what it asks and what it does not; what the row then says
//   C. when it looks: the drawn hour kept over restarts, a page that opens, the switch, a press during a look, a locked vault that opens
//   D. a look that fails, «skip this version», another package meanwhile
//   E. «For you»: a version is said once, and goes when it is over; the two presses; who may ask
//   G. a source that holds something it should not: a package that lacks a file, another plugin, odd names, sizes; and a press in the middle of a look
//   F. what changed, and the press: the notes cut to their bounds, the rights that are new, exactly the package that was shown, its one consent
// FAST, in process: the real loader and installer over a scratch root; git is the machine's own over a repository of this suite, GitHub a table in this
// process (src/safe-fetch.js, the one door the installer asks it through); the look's clock, its timers and its dice are the suite's.
// Run: node scripts/test-plugin-news.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const M = mutantCopies('plugin-news', REPO), NEWS = 'src/server/plugin-news.js', TEXT = fs.readFileSync(path.join(REPO, NEWS), 'utf8');
const N = require(path.join(REPO, 'src/plugin-news.js')), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const HOUR = 3600e3, MIN = 60e3;

console.log('A. what counts as new');
{
  const sha = (c) => c.repeat(40), refs = (o) => N.parseRefs(Object.entries(o).map(([r, s]) => `${s}\t${r}`).join('\n'));
  const table = (what, T, run) => { const bad = T.map(([n, ...x]) => ({ n, got: run(...x.slice(0, -1)), want: x[x.length - 1] })).filter((r) => !same(r.got, r.want)); ok(bad.length === 0, `A ${what}: ${T.length} cases`, bad); };
  table('git, what stands at the source now', [
    ['a branch that has moved', { ref: 'main', sha: sha('a') }, { 'refs/heads/main': sha('b') }, { to: { ref: 'main', sha: sha('b') } }],
    ['a branch that has not', { ref: 'main', sha: sha('a') }, { 'refs/heads/main': sha('a') }, { none: true }],
    ['the repository\'s own HEAD', { ref: null, sha: sha('a') }, { HEAD: sha('b') }, { to: { ref: null, sha: sha('b') } }],
    ['the branch is gone', { ref: 'main', sha: sha('a') }, {}, { gone: true }],
    ['a version tag: the highest one above it', { ref: 'v1.2.0', sha: sha('a') }, { 'refs/tags/v1.2.0': sha('a'), 'refs/tags/v1.10.0': sha('c'), 'refs/tags/v1.3.0': sha('b') }, { to: { ref: 'v1.10.0', sha: sha('c') } }],
    ['…never a pre-release, for who runs none', { ref: 'v1.2.0', sha: sha('a') }, { 'refs/tags/v1.2.0': sha('a'), 'refs/tags/v1.3.0-rc.1': sha('b') }, { none: true }],
    ['…nor another thing\'s version', { ref: 'kit-v1.2.0', sha: sha('a') }, { 'refs/tags/kit-v1.2.0': sha('a'), 'refs/tags/theme-v3.0.0': sha('b') }, { none: true }],
    ['a tag with words of its own names its commit', { ref: 'v1.2.0', sha: sha('a') }, { 'refs/tags/v1.2.0': sha('f'), 'refs/tags/v1.2.0^{}': sha('a') }, { none: true }],
    ['a tag that names no version, set anew', { ref: 'stable', sha: sha('a') }, { 'refs/tags/stable': sha('b') }, { to: { ref: 'stable', sha: sha('b') } }],
    ['a tag and a branch of one name: the tag', { ref: 'next', sha: sha('a') }, { 'refs/tags/next': sha('a'), 'refs/heads/next': sha('b') }, { none: true }],
  ], (have, r) => N.refNews(have, refs(r)));
  table('what can be asked at all', [
    ['a branch', { source: 'git', ref: 'main' }, {}, { ask: 'git' }], ['a full commit', { source: 'git', ref: sha('a') }, {}, { none: 'commit' }],
    ['one the cluster installed and names no more', { source: 'git', ref: 'a'.repeat(40), by: 'fleet' }, {}, { none: 'commit' }], ['one the cluster names', { source: 'path' }, { cluster: true }, { none: 'cluster' }],
    ['a release', { source: 'github-release' }, {}, { ask: 'release' }], ['a folder', { source: 'path' }, {}, { ask: 'path' }],
    ['an uploaded file', { source: 'zip' }, {}, { none: 'file' }], ['placed by hand', null, {}, { none: 'hand' }],
  ], (inst, more) => N.lookOf(inst, more));
  const P = (version, id = version) => ({ version, id });
  table('beside the installed one', [
    ['higher', P('1.0.0'), P('1.0.1'), 'new'], ['the same number, other content', P('1.0.0', 'x'), P('1.0.0', 'y'), 'same'], ['the same content', P('1.0.0', 'x'), P('1.0.0', 'x'), 'none'],
    ['lower', P('1.0.0'), P('0.9.0'), 'lower'], ['nothing', P('1.0.0'), null, 'none'],
  ], (a, b) => N.standing(a, b));
  table('«skip this version»', [
    ['that one', P('1.1.0'), 'new', P('1.1.0'), true], ['a lower one', P('1.1.0'), 'new', P('1.0.5'), true], ['a higher one is told', P('1.1.0'), 'new', P('1.2.0'), false],
    ['other content under the skipped number', P('1.1.0', 'x'), 'same', P('1.1.0', 'y'), false], ['nothing was skipped', null, 'new', P('1.1.0'), false],
  ], (skip, kind, f) => N.silenced(skip, kind, f));
  const at = [0, 0.5, 0.999].map((r) => N.nextLook(0, () => r) / HOUR);
  ok(at[0] === 20 && at[1] === 24 && at[2] < 28 && N.openDue(0, 5) && N.openDue(10 * HOUR, 5) && !N.openDue(HOUR, 1.5 * HOUR) && N.openDue(HOUR, 2 * HOUR + 1), 'A the next look: 20 to 28 hours later; a page that opens: after an hour, and when the last look lies ahead of the clock', at);
}

const root = scratch('plugin-news'), quiet = { log() { }, warn() { } };
fs.mkdirSync(root, { recursive: true });
const git = (dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } }).trim();
const pack = (dir, id, version, more = {}) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'vibespace-plugin.json'), J({ id, version, engines: { vibespace: '2.369.24' }, ...more })); return dir; };
const vsp = (id, version) => {
  const dir = pack(path.join(root, `rel-${version}`), id, version), out = path.join(root, `${id}-${version}.vsp`);
  execFileSync('python3', ['-I', '-c', 'import sys,zipfile,os\nwith zipfile.ZipFile(sys.argv[2],"w") as z:\n  for f in sorted(os.listdir(sys.argv[1])): z.write(os.path.join(sys.argv[1],f),f)', dir, out]);
  return { tag_name: 'v' + version, assets: [{ name: `${id}-${version}.vsp`, size: 1, browser_download_url: `https://assets.example.test/${id}-${version}.vsp` }] };
};
const gh = { list: [], asked: [], fail: null, held: null }, belt = require(path.join(REPO, 'src/safe-fetch.js'));
belt.safeFetch = async (url) => {
  const u = String(url), at = decodeURIComponent(u.replace(/^https:\/\/api\.github\.com\/repos\/acme\/notes\/releases/, '')); gh.asked.push(u.startsWith('https://assets') ? 'asset' : at);
  if (gh.held) await gh.held;
  if (gh.fail) return { ok: false, status: gh.fail, json: async () => null };
  const answer = (body) => ({ ok: true, status: 200, json: async () => body, arrayBuffer: async () => body });
  return u.startsWith('https://assets') ? answer(fs.readFileSync(path.join(root, u.split('/').pop()))) : answer(at.startsWith('?') ? gh.list : at === '/latest' ? gh.list[0] : gh.list.find((r) => at === '/tags/' + r.tag_name));
};
const { create } = require(path.join(REPO, 'src/server/plugin-loader.js')), LOAD = fs.readFileSync(path.join(REPO, 'src/server/plugin-loader.js'), 'utf8');
/** the loader over a copy of the look, `edits` made in it */
const copyOf = (tag, ...edits) => M.load('src/server/plugin-loader.js', anchored(LOAD, "require('./plugin-news.js')", `require(${J(M.write(NEWS, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), TEXT), tag + '-news'))})`, tag), tag).create;

// GIT IS ASKED THROUGH A PROGRAM OF THIS SUITE: it writes down what it is asked for, turns the one https address the plugin was installed from into the
// repository beside it, and runs the machine's git. While its door file says so it refuses as a host does that takes no credential
const bare = path.join(root, 'kit.git'), work = path.join(root, 'kit'), ASKED = path.join(root, 'git-asked'), DOOR = path.join(root, 'git-door'), GIT = path.join(root, 'git-stand-in');
const URL_ = 'https://git.example.test/acme/kit.git';
fs.writeFileSync(GIT, `#!/bin/sh\nif [ -s '${DOOR}' ]; then cat '${DOOR}' >&2; exit 128; fi\nfor a in "$@"; do case "$a" in ls-remote|fetch) echo "$a" >> '${ASKED}' ;; esac; done\nexec git -c url.'${bare}'.insteadOf='${URL_}' -c protocol.file.allow=always "$@"\n`, { mode: 0o755 });
fs.mkdirSync(work); git(work, 'init', '-q', '-b', 'main'); execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare]); git(bare, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
const push = (version, more = {}) => { pack(work, 'acme.kit', version, more); git(work, 'add', '-A'); git(work, 'commit', '-q', '-m', 'version ' + version); git(work, 'push', '-q', bare, 'main'); return git(work, 'rev-parse', 'HEAD'); };
const asked = () => { const l = fs.existsSync(ASKED) ? fs.readFileSync(ASKED, 'utf8').trim().split('\n').filter(Boolean) : []; fs.rmSync(ASKED, { force: true }); return l.join(' '); };

let worlds = 0; const ends = [];
/** one instance; `T` = its clock and its timers. `make` = the loader or a copy; a second life over the same folder: `dir` */
const world = async (make = create, { dir = path.join(root, 'w' + (++worlds)), on = true, install = [], vault = null, app = null, items = null } = {}) => {
  const T = { now: 1.8e12, timers: [], on, seen: [] };
  const clock = { now: () => T.now, rand: () => 0.5, setTimer: (fn, ms) => { const t = { fn, at: T.now + ms }; T.timers.push(t); return t; }, clearTimer: (t) => { T.timers = T.timers.filter((x) => x !== t); } };
  const store = vault && { resolveIntegration: () => (vault.locked ? { source: 'none', whyCode: 'vault-locked', values: {} } : { source: 'user', values: { host: 'git.example.test', username: 'x', token: 'fixture' } }) };
  const L = make({ rootDir: dir, app, newsItems: items, hostVersion: '2.369.463', log: quiet, gitBin: GIT, broadcast: (m) => T.seen.push(m), lookForUpdates: () => T.on, newsClock: clock, integrations: () => store });
  ends.push(() => L.shutdown());
  for (const s of install) await L.install(s);
  const row = (id) => { const p = L.list().find((x) => x.id === id); return p ? p.news : null; };
  const settled = async () => { for (let i = 0; i < 4000 && L.news.head().looking; i++) await new Promise((r) => setTimeout(r, 5)); };
  /** the clock goes on to `at`: each timer due by then fires, and what it began is waited for */
  const go = async (at) => { for (;;) { const t = T.timers.filter((x) => x.at <= at).sort((a, b) => a.at - b.at)[0]; if (!t) break; T.now = Math.max(T.now, t.at); T.timers = T.timers.filter((x) => x !== t); await t.fn(); await settled(); } T.now = at; };
  const stored = () => JSON.parse(fs.readFileSync(path.join(dir, 'data/plugin-registry.json'), 'utf8')).news;
  return { dir, L, T, row, go, settled, stored, look: () => L.news.look() };
};
const KIT = { source: 'git', value: URL_, ref: 'main' }, NOTES = { source: 'github-release', value: 'acme/notes' };

console.log('B. the look over real plugins');
{
  push('0.1.0'); gh.list = [vsp('acme.notes', '1.0.0')];
  const folder = pack(path.join(root, 'folder'), 'acme.folder', '0.3.0');
  const w = await world(create, { install: [KIT, NOTES, { source: 'path', value: folder }] }); asked(); gh.asked.length = 0;
  const first = await w.look(), a0 = asked(), g0 = gh.asked.join(' ');
  ok(same(first, { asked: 3, found: 0, failed: 0 }) && a0 === 'ls-remote' && g0 === '?per_page=30' && ['acme.kit', 'acme.notes', 'acme.folder'].every((id) => w.row(id).state === null), 'B nothing new: git is asked for its refs, GitHub for its list, nothing is fetched, and no row says anything', { first, a0, g0 });
  push('0.2.0'); gh.list = [vsp('acme.notes', '1.1.0'), ...gh.list]; pack(folder, 'acme.folder', '0.4.0'); gh.asked.length = 0;
  const second = await w.look(), a1 = asked(), g1 = gh.asked.join(' '), says = (id) => `${w.row(id).state} ${w.row(id).version || ''}`;
  ok(second.found === 3 && a1 === 'ls-remote fetch' && g1 === '?per_page=30 /tags/v1.1.0 asset' && says('acme.kit') === 'new 0.2.0' && says('acme.notes') === 'new 1.1.0' && says('acme.folder') === 'new 0.4.0', 'B each source has something new: that package alone is read, once, and the row says its version', { second, a1, g1, kit: w.row('acme.kit'), notes: w.row('acme.notes'), folder: w.row('acme.folder') });
  gh.asked.length = 0; await w.look(); const a2 = asked(), g2 = gh.asked.join(' ');
  ok(a2 === 'ls-remote' && g2 === '?per_page=30' && says('acme.kit') === 'new 0.2.0', 'B the same news at the next look: nothing is read again, and the row still says it', { a2, g2 });
  ok(fs.readdirSync(path.join(w.dir, 'data/plugins-staging')).length === 0 && !/Bump|version 0\.2\.0|CHANGELOG/.test(J(w.stored())), 'B what was read is thrown away; what is kept is a version and no other word of the package', w.stored());
  await w.L.update('acme.kit');
  ok(w.row('acme.kit').state === null && w.L.list().find((p) => p.id === 'acme.kit').version === '0.2.0', 'B updated: the row says nothing any more', w.row('acme.kit'));
  push('0.2.0', { description: 'other words' }); await w.look(); const sameNumber = says('acme.kit');
  push('0.3.0', { engines: { vibespace: '9.0.0' } }); await w.look(); const needs = w.row('acme.kit');
  push('0.1.5'); await w.look(); const lower = w.row('acme.kit').state;
  ok(sameNumber === 'same 0.2.0' && needs.state === 'needs' && needs.version === '0.3.0' && needs.needs === '9.0.0' && lower === null, 'B other content under the same number, one that needs a newer VibeSpace, and a lower number (never new) are told apart', { sameNumber, needs, lower });
  // A PLUGIN AT A TAG: its row and its Update speak of the same one
  push('1.0.0'); git(work, 'tag', 'v1.0.0'); git(work, 'push', '-q', bare, 'v1.0.0');
  const t = await world(create, { install: [{ ...KIT, ref: 'v1.0.0' }] }); const pinned = push('1.1.0'); git(work, 'tag', '-a', 'v1.1.0', '-m', 'with words'); git(work, 'push', '-q', bare, 'v1.1.0'); push('1.2.0-rc.1'); git(work, 'tag', 'v1.2.0-rc.1'); git(work, 'push', '-q', bare, 'v1.2.0-rc.1');
  await t.look(); const tRow = t.row('acme.kit'), tUp = await t.L.update('acme.kit'), rec = t.L.installRecord('acme.kit'); await t.look();
  ok(tRow.state === 'new' && tRow.version === '1.1.0' && tUp.plugin.version === '1.1.0' && rec.ref === 'v1.1.0' && t.row('acme.kit').state === null, 'B at a version tag: the next version tag is told, Update takes that one and writes it down, and then there is nothing new', { tRow, rec, after: t.row('acme.kit') });
  const c = await world(create, { install: [{ ...KIT, ref: pinned }] }); asked(); const cs = await c.look();
  ok(cs.asked === 0 && asked() === '' && c.row('acme.kit').none === 'commit', 'B at a full commit: nothing is asked, the person chose it', c.row('acme.kit'));
}

console.log('C. when it looks');
{
  push('2.0.0');
  const w = await world(create, { install: [KIT] }); asked();
  await w.go(w.T.now + 11 * MIN); const early = asked(); await w.go(w.T.now + 10 * MIN); const late = asked(), next = (w.stored().nextAt - w.stored().at) / HOUR;
  ok(early === '' && late === 'ls-remote' && next === 24, 'C a start: nothing is asked in its first eleven minutes, then once; the next look is a day away', { early, late, next });
  // MANY RESTARTS IN A DAY
  const lives = async (make) => { const a = await world(make, { install: [KIT] }); await a.go(a.T.now + 20 * MIN); asked(); let n = 0, at = a.T.now; for (let i = 0; i < 4; i++) { a.L.shutdown(); const b = await world(make, { dir: a.dir }); b.T.timers.forEach((t) => { t.at += at - b.T.now; }); b.T.now = at; at += HOUR; await b.go(b.T.now + 20 * MIN); n += asked() ? 1 : 0; b.L.shutdown(); } return n; };
  const FORGETS = copyOf('forgets-its-hour', ['if ((Number(news().nextAt) || 0) > now()) return arm();', ''], ['at > 0 ? at - now() : 0', '0']);
  const kept = await lives(create), red = await lives(FORGETS);
  ok(kept === 0 && red === 4, 'C four restarts in the hours after a look make none (RED CONTROL, the hour not kept: four)', { kept, red });
  await w.go(w.T.now + 30 * HOUR); ok(asked() === 'ls-remote', 'C the day after it looks again, once', w.stored());

  const o = await world(create, { install: [KIT] }); asked();
  o.L.news.opened(); await o.settled(); const o1 = asked(); o.L.news.opened(); await o.settled(); const o2 = asked(); await o.go(o.T.now + HOUR + 1); asked(); o.L.news.opened(); await o.settled(); const o3 = asked();
  ok(o1 === 'ls-remote' && o2 === '' && o3 === 'ls-remote', 'C a page opens the list: a look when the last one is over an hour old, none before', { o1, o2, o3 });
  o.T.on = false; await o.go(o.T.now + 60 * HOUR); o.L.news.opened(); await o.settled(); const off = asked(); await o.look(); const pressed = asked();
  ok(off === '' && pressed === 'ls-remote' && o.L.news.head().on === false, 'C switched off: neither the hour nor a page that opens asks anything; a press does', { off, pressed });
  const both = await Promise.all([o.look(), o.look()]); ok(both[0] === both[1] && asked() === 'ls-remote', 'C a press while a look is under way waits for that one', both);
  const seen = o.T.seen.filter((m) => m.type === 'plugins-manifests-updated').map((m) => m.look.looking); ok(seen.includes(true) && seen[seen.length - 1] === false, 'C every open page is told that it looks, and that it has', seen.slice(-4));

  // THE LOCKED VAULT
  const vault = { locked: false }, cred = { ...KIT, credential: 'plugin-git' };
  const locks = async (make) => {
    vault.locked = false; const v = await world(make, { install: [cred, NOTES], vault }); vault.locked = true; asked(); gh.asked.length = 0;
    await v.look(); const shut = { row: v.row('acme.kit'), git: asked(), day: v.stored().nextAt }; gh.asked.length = 0;
    vault.locked = false; v.L.news.vaultOpened(); v.L.news.vaultOpened(); await v.go(v.T.now + 90e3); const soon = asked(); await v.go(v.T.now + 5 * MIN);
    return { shut, soon, then: asked(), others: gh.asked.length, row: v.row('acme.kit'), day: v.stored().nextAt === shut.day };
  };
  const v = await locks(create), r = await locks(copyOf('locked-like-any', ['whyCode === LOCKED ? LOCKED', 'whyCode === LOCKED ? \'failed\'']));
  ok(v.shut.row.code === 'vault-locked' && v.shut.row.state === null && v.shut.git === '', 'C a locked vault: that plugin is not asked for, and its row says so', v.shut);
  ok(v.soon === '' && v.then === 'ls-remote' && v.others === 0 && !v.row.code && v.day, 'C the vault opens: a few minutes later that one plugin is asked for, once; the day\'s look stays where it was', v);
  ok(r.then === '', 'RED CONTROL (a locked vault taken for any other failure): nothing is asked until the next day', r);
}

console.log('D. a look that fails, a version that is skipped, another package meanwhile');
{
  push('3.0.0'); const w = await world(create, { install: [KIT, NOTES] }); push('3.1.0'); await w.look();
  fs.writeFileSync(DOOR, 'fatal: Authentication failed for \'https://git.example.test/\'\n'); const s = await w.look(), row = w.row('acme.kit'); fs.rmSync(DOOR);
  ok(s.failed === 1 && s.asked === 2 && row.code === 'plugin_git_auth' && row.state === 'new' && row.version === '3.1.0' && !w.row('acme.notes').code, 'D a host that takes no credential: said on that plugin\'s row by its cause, what was found before stays, the next plugin is asked all the same', { s, row });
  gh.fail = 403; await w.look(); gh.fail = null; const lim = w.row('acme.notes'); await w.look();
  ok(/answered 403/.test(lim.why || '') && !w.row('acme.notes').code && !w.row('acme.kit').code, 'D GitHub answers no more questions for now: said on the row; the next good look takes it away', { lim, after: w.row('acme.notes') });

  const key = w.row('acme.kit').key, sk = w.L.news.skip('acme.kit', key), silent = w.row('acme.kit'); await w.look(); const still = w.row('acme.kit').state; push('3.2.0'); await w.look(); const higher = w.row('acme.kit');
  ok(sk === 'ok' && silent.state === 'skipped' && silent.version === '3.1.0' && still === 'skipped' && higher.state === 'new' && higher.version === '3.2.0', 'D «skip this version»: silent for that one, at the next look too; a higher one is told', { silent, higher });
  const old = w.L.news.skip('acme.kit', key), back = w.L.news.skip('acme.kit', higher.key) + ' ' + w.row('acme.kit').state + ' ' + w.L.news.skip('acme.kit', null) + ' ' + w.row('acme.kit').state;
  ok(old === 'gone' && back === 'ok skipped ok new', 'D a page that still shows the older version skips nothing; a skip is taken back', { old, back });

  // INSTALLED ANEW WHILE A LOOK IS UNDER WAY: that answer is about a package that is no more
  const race = async (make) => {
    const x = await world(make, { install: [NOTES] }); gh.list = [vsp('acme.notes', '1.2.0'), ...gh.list.filter((l) => l.tag_name !== 'v1.2.0')];
    let open; gh.held = new Promise((r) => { open = r; }); const l = x.look(); await new Promise((r) => setTimeout(r, 20)); await x.L.install({ source: 'path', value: pack(path.join(root, 'by-hand'), 'acme.notes', '9.0.0') }); open(); gh.held = null; await l; return x.stored().by['acme.notes'] || null;
  };
  gh.list = gh.list.filter((l) => l.tag_name !== 'v1.2.0'); const late = await race(create); gh.list = gh.list.filter((l) => l.tag_name !== 'v1.2.0'); const red = await race(copyOf('writes-it-anyway', ["|| !still || still.id !== have.id) return null;", ') return null;']));
  ok(late === null && !!red, 'D installed anew while the look was under way: nothing is written of the old one (RED CONTROL: it is)', { late, red });
  await w.L.uninstall('acme.kit'); ok(!('acme.kit' in w.stored().by), 'D removed: nothing is kept of it', Object.keys(w.stored().by));
}

console.log('E. what «For you» hears, and who may ask');
{
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js')), FY = require(path.join(REPO, 'src/server/plugin-for-you.js')), FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const tray = (n) => { const u = new UserTodoManager({ dataDir: path.join(root, 'tray' + n), onChange: () => { }, expirySweepMs: 0 }); ends.push(() => u.stop()); return u; };
  const all = (u) => u.forSession(['plugins']).filter((i) => i.action && i.action.type === 'plugin-news'), open = (u) => all(u).filter((i) => i.status === 'open').map((i) => i.text);
  const u = tray(1), routes = {}, app = { locals: {}, get() { }, all() { }, delete() { }, post(p, ...h) { routes[p] = h[h.length - 1]; } };
  gh.list = [vsp('acme.notes', '4.0.0')]; push('4.0.0'); const w = await world(create, { install: [KIT, NOTES], app, items: FY.create({ getUserTodos: () => u }) });
  await w.look(); const none = open(u).length; push('4.1.0', { label: 'Kit' }); await w.look(); const first = open(u); await w.look(); await w.look(); const again = all(u).length;
  ok(none === 0 && same(first, ['The plugin “acme.kit” has a new version: 4.1.0']) && again === 1, 'E a new version is said once, however often it is looked for; nothing new is not said', { none, first, again });
  const it = all(u)[0]; u.setStatus(it.id, 'dismissed', 'user'); await w.look(); const closed = open(u).length; push('4.2.0'); await w.look(); const next = open(u);
  ok(closed === 0 && same(next, ['The plugin “acme.kit” has a new version: 4.2.0']), 'E closed by the person: not said again for that version; the next one is', { closed, next });
  await w.L.update('acme.kit'); const updated = open(u).length; push('4.3.0'); await w.look(); const third = open(u).length; w.L.news.skip('acme.kit', w.row('acme.kit').key); const skipped = open(u).length;
  push('4.4.0'); await w.look(); const fourth = open(u).length; await w.L.uninstall('acme.kit');
  ok(updated === 0 && third === 1 && skipped === 0 && fourth === 1 && open(u).length === 0, 'E updated, skipped, removed: its item goes by itself', { updated, third, skipped, fourth, removed: open(u) });
  await w.L.install({ source: 'git', value: URL_, ref: 'main' }); push('4.4.0', { description: 'only words' }); await w.look(); const quiet_ = open(u).length; push('5.0.0', { engines: { vibespace: '9.0.0' } }); await w.look(); const needs = open(u).length; fs.writeFileSync(DOOR, 'fatal: unable to access\n'); await w.look(); fs.rmSync(DOOR);
  ok(quiet_ === 0 && needs === 0 && open(u).length === 0 && w.row('acme.kit').code === 'plugin_git_failed', 'E other content under the same number, one for a newer VibeSpace, a look that failed: the row alone says it', { quiet_, needs, row: w.row('acme.kit') });
  const heldU = { isHeldUnread: () => heldU.on, on: true, whenRead: (fn) => { heldU.then = fn; }, forSession: () => [], add: () => ({ id: 'x' }) }, H = FY.create({ getUserTodos: () => heldU });
  const v = { name: 'Kit', version: '1.0.1', have: '1.0.0', key: 'k' }, refused = H.tell('acme.kit', v); heldU.on = false;
  ok(refused === false && H.tell('acme.kit', v) === true && FY.create({ getUserTodos: () => { throw new Error('none'); } }).tell('acme.kit', v) === false, 'E a tray that cannot be read: not counted as said, so the next look says it', { refused });
  ok(same(FA.buttonsOf('plugin-news').map((b) => b.answer), ['see', 'skip']) && it.action.pluginId === 'acme.kit' && !!it.i18n, 'E its two presses are declared, and its words are the page\'s to translate', it);

  // WHO MAY ASK
  const press = (p, headers, body = {}, params = {}) => { const out = { status: 200 }; const res = { status(s) { out.status = s; return res; }, json(b) { out.body = b; return res; } }; routes[p]({ headers, body, params, socket: {} }, res); return out; };
  const PAGE = { host: 'hub.example.test', origin: 'http://hub.example.test', 'sec-fetch-site': 'same-origin' }, LOOK = '/api/plugins/look', SKIP = '/api/plugins/manifests/:id/skip'; await w.settled(); asked();
  const bearer = press(LOOK, { ...PAGE, authorization: 'Bearer vsst_fixture' }), other = press(LOOK, { ...PAGE, origin: 'http://other.example.test', 'sec-fetch-site': 'cross-site' }), bare_ = press(SKIP, { host: 'hub.example.test' }, { key: 'x' }, { id: 'acme.kit' }); await w.settled(); const quietGit = asked();
  const mine = press(LOOK, PAGE); await w.settled(); const did = asked(), old = press(SKIP, PAGE, { key: 'no such' }, { id: 'acme.kit' });
  ok([bearer, other, bare_].every((r) => r.status === 403 && r.body.code === 'human_only') && quietGit === '', 'E an agent\'s bearer, another site, a call from no page: refused, and nothing is asked', { bearer, other, bare_, quietGit });
  ok(mine.status === 200 && mine.body.look.looking === true && /ls-remote/.test(did) && old.status === 409 && old.body.code === 'news_moved_on', 'E a person\'s page: answered at once that it looks; a skip of something that is not there is refused by name', { mine: mine.body, did, old });
}

console.log('F. what changed, and the press');
{
  const LOG = ['# Kit', '', 'About this file.', '', '## Unreleased', '- not yet', '', '## [6.2.0] - 2026-12-27', '### Fixed', '- two', '', '## v6.1.0', '- one', '', '## 6.0.0', '- old'].join('\n');
  const c = N.cutNotes(LOG, { from: '6.0.0', to: '6.2.0' }), upTo = N.cutNotes(LOG, { from: '6.0.0', to: '6.1.0' }).entries.map((e) => e.version);
  ok(same(c, { entries: [{ version: '6.2.0', head: '6.2.0 — 2026-12-27', body: '### Fixed\n- two' }, { version: '6.1.0', head: '6.1.0', body: '- one' }], more: 0 }) && same(upTo, ['6.1.0']), 'F the notes: each version above the installed one and up to the new one, the newest first; no other heading of the file', { c, upTo });
  const many = N.cutNotes(Array.from({ length: 25 }, (_, i) => `## 7.${25 - i}.0\n- n${i}`).join('\n'), { from: '6.0.0', to: '9.0.0' }), long = N.cutNotes(`## 7.0.0\n${('- ' + 'é'.repeat(400) + '\n').repeat(200)}## 6.9.0\n- last`, { from: '6.0.0', to: '9.0.0' });
  ok(many.entries.length === 20 && many.more === 5 && Buffer.byteLength(long.entries[0].body) <= N.NOTES_BYTES && !/\uFFFD/.test(long.entries[0].body) && long.more === 2, 'F at most twenty entries and 64 KiB, cut between two lines; and the cut says that there is more', { many: many.more, long: [long.entries.length, Buffer.byteLength(long.entries[0].body), long.more] });
  const E = String.fromCharCode, dirty = `a${E(0x202e)}b${E(0x200b)}c${E(27)}[31m [text](https://evil.example.test/x) ![pic](data:x) <!-- hidden\nlines --> <b>kept as text</b>\r\nnext`;
  ok(N.plainText(dirty) === 'abc [31m text pic  <b>kept as text</b>\nnext' && N.plainText('z'.repeat(5000)).length === 1000, 'F another person\'s text: no control sign, no sign that turns the reading, no address behind a word, no hidden comment', N.plainText(dirty));

  // hostile text costs no more than its length: 256 KB of openings that never close, each within a turn of the loop
  const spent = ['<!--', '[](', '![', '[a](b', '\uFFFD', '# 1.0.0-a', '## '].map((s) => { const text = s.repeat(Math.ceil(256 * 1024 / s.length)), t0 = process.cpuUsage().user; N.plainText(text); N.cutNotes(`## 7.0.0\n${text}`, { from: '6.0.0', to: '9.0.0' }); return Math.round((process.cpuUsage().user - t0) / 1000); });
  ok(Math.max(...spent) < 400, 'F 256 KB of openings that never close are read in one pass (ms of this process, each kind)', spent);

  // THE DIALOG'S FACTS over real packages: git with a CHANGELOG in two languages, then without one; a release's own text
  const note = (name, text) => (text === null ? fs.rmSync(path.join(work, name), { force: true }) : fs.writeFileSync(path.join(work, name), text));
  const routes = {}, app = { locals: {}, get() { }, all() { }, delete() { }, post(p, ...h) { routes[p] = h[h.length - 1]; } };
  push('6.0.0', { label: 'Kit' }); gh.list = [vsp('acme.notes', '6.0.0')]; const w = await world(create, { install: [KIT, NOTES], app }); w.L.setEnabled('acme.kit', true);
  note('CHANGELOG.md', LOG); note('CHANGELOG.zh.md', '## 6.2.0\n- 中文说明'); note('client.js', 'export default 1;\n'); push('6.1.0', { label: 'Kit' }); const sha = push('6.2.0', { label: 'Kit', client: 'module' });
  const en = await w.L.news.open('acme.kit'), zh = await w.L.news.open('acme.kit', { lang: 'zh' }), ja = await w.L.news.open('acme.kit', { lang: 'ja' }), left = fs.readdirSync(path.join(w.dir, 'data/plugins-staging'));
  ok(en.have === '6.0.0' && en.version === '6.2.0' && en.state === 'new' && en.key === sha && en.notes.kind === 'changelog' && same(en.notes.entries.map((e) => e.version), ['6.2.0', '6.1.0']) && zh.notes.lang === 'zh' && zh.notes.entries[0].body === '- 中文说明' && ja.notes.lang === 'en' && ja.notes.entries.length === 2 && en.source === `git.example.test/acme/kit · main · ${sha.slice(0, 12)}`, 'F what changed: from which version to which, its notes in the reader\'s language where the package has them, where it comes from', { en, zh: zh.notes, ja: ja.notes.lang });
  ok(left.length === 0 && w.row('acme.kit').state === 'new' && !/中文|two|one/.test(J(w.stored())), 'F the package is thrown away; what it found stands on the row; no word of the notes is kept', { left, row: w.row('acme.kit'), stored: w.stored() });
  ok(same(en.rights.map((r) => r.id), ['client-module']) && en.consent === true && en.enabled === true && en.runs === false && same(Object.keys(en.rights[0]), ['id', 'text', 'params']), 'F the right that is new, in the consent dialog\'s own words, and that the press is an agreement', en.rights);
  gh.list = [{ ...vsp('acme.notes', '6.2.0'), body: 'Second words', published_at: '2026-12-27T01:02:03Z' }, { ...vsp('acme.notes', '6.1.0'), body: 'First words' }, { ...vsp('acme.notes', '6.0.5'), body: ' ' }, ...gh.list];
  const rel = await w.L.news.open('acme.notes');
  ok(rel.notes.kind === 'release' && same(rel.notes.entries.map((e) => [e.head, e.body]), [['6.2.0 — 2026-12-27', 'Second words'], ['6.1.0', 'First words']]) && rel.rights.length === 0 && rel.consent === false && rel.source === 'acme/notes · v6.2.0', 'F a package without a CHANGELOG: the releases\' own texts, each version between', rel);

  // THE REAL PACKAGE (r18572): the browser kernel's 0.2.5 and 0.2.6, its manifest and its notes in three languages as its author wrote them
  const FIX = path.join(REPO, 'scripts/fixtures/plugin-news'), KID = 'vibespace.custom-browser', kernelDir = path.join(root, 'kernel-plugin'), manifest = JSON.parse(fs.readFileSync(path.join(FIX, 'vibespace-plugin-0.2.6.json'), 'utf8'));
  const lay = (version, notes) => { pack(kernelDir, KID, version, { ...manifest, version }); for (const n of ['client.js', 'server.js']) fs.writeFileSync(path.join(kernelDir, n), ''); fs.copyFileSync(path.join(FIX, 'kernel-0.2.5.json'), path.join(kernelDir, 'kernel.json')); if (notes) for (const n of ['CHANGELOG.md', 'CHANGELOG.zh.md', 'CHANGELOG.ja.md']) fs.copyFileSync(path.join(FIX, n), path.join(kernelDir, n)); };
  lay('0.2.5', false); const k = await world(create, { install: [{ source: 'path', value: kernelDir }] }); lay('0.2.6', true); await k.look();
  const kz = await k.L.news.open(KID, { lang: 'zh' }), kj = await k.L.news.open(KID, { lang: 'ja' }), ke = await k.L.news.open(KID), bullets = (o) => o.notes.entries.map((e) => `${e.version} ${(e.body.match(/^- /gm) || []).length}`).join(' ');
  ok(k.row(KID).state === 'new' && k.row(KID).version === '0.2.6' && [kz, kj, ke].every((o) => bullets(o) === '0.2.6 4' && o.notes.more === 0 && o.notes.entries[0].head === '0.2.6 — 2026-12-27' && o.rights.length === 0) && /^### 新增\n/.test(kz.notes.entries[0].body) && /^### 追加\n/.test(kj.notes.entries[0].body) && /^### Added\n/.test(ke.notes.entries[0].body), 'F the real package, 0.2.5 to 0.2.6: its row, its four new points in each of the three languages, whole, and no new right', { row: k.row(KID), zh: kz.notes, ja: bullets(kj), en: bullets(ke), rights: kz.rights.map((r) => r.id) });

  // THE PRESS: the package that was shown, and no other
  const trust = () => JSON.parse(fs.readFileSync(path.join(w.dir, 'data/plugin-registry.json'), 'utf8')).trust['acme.kit'] || null, at = () => w.L.list().find((p) => p.id === 'acme.kit');
  const tryIt = (L, o) => L.update('acme.kit', o).then((r) => r.plugin.version, (e) => e.payload || e.message);
  push('6.3.0', { label: 'Kit', client: 'module' }); const moved = await tryIt(w.L, { expect: en.print, consent: true });
  ok(moved.code === 'plugin_moved_on' && moved.kept === true && at().version === '6.0.0' && at().enabled === true && trust() === null, 'F its source moved on after the dialog was drawn: nothing is installed, nothing is agreed to, and the answer says so', { moved, now: at().version, trust: trust() });
  const f = await w.L.news.open('acme.kit'), done = await tryIt(w.L, { expect: f.print, consent: true }), t = trust();
  ok(done === '6.3.0' && at().enabled === true && at().consentRequired === false && same(Object.keys(t).sort(), ['capabilitiesHash', 'trusted', 'trustedAt']) && t.capabilitiesHash === at().capabilitiesHash, 'F the press on what it shows now: installed, on, and agreed to by the record that the consent dialog writes', { done, t, enabled: at().enabled });
  push('6.4.0', { label: 'Kit' }); const f4 = await w.L.news.open('acme.kit'); const plain = await tryIt(w.L, { expect: f4.print });
  push('6.5.0', { label: 'Kit', client: 'module', server: true }); note('server.js', ''); git(work, 'add', '-A'); git(work, 'commit', '-q', '-m', 'its server'); git(work, 'push', '-q', bare, 'main');
  const f5 = await w.L.news.open('acme.kit'), unsaid = await tryIt(w.L, { expect: f5.print }), off = at();
  ok(f4.rights.length === 0 && plain === '6.4.0' && f5.consent === true && unsaid === '6.5.0' && off.enabled === false && off.consentRequired === true, 'F no agreement sent for a surface that changed: installed and switched off until the person agrees, as ever', { plain, f4: [f4.rights, f4.consent], f5: [f5.rights.map((r) => r.id), f5.consent], unsaid, off: off.enabled });
  const UNBOUND = M.load('src/server/plugin-loader.js', anchored(LOAD, 'if (expect && pkg.contentHash !== expect) throw', 'if (false) throw', 'loader-unbound'), 'loader-unbound').create;
  const x = await world(UNBOUND, { install: [KIT] }), fx = await x.L.news.open('acme.kit'); push('6.6.0', { label: 'Kit' }); const red = await tryIt(x.L, { expect: fx.print });
  ok(fx.unchanged === true && fx.state === 'none' && red === '6.6.0', 'F nothing new is said as such; RED CONTROL (the print not compared): another package than the one shown is installed', { unchanged: fx.unchanged, state: fx.state, red });

  // NO NOTES: the titles of the commits since the installed one, by a short history without its files
  const y = await world(create, { install: [KIT] }); for (const n of ['CHANGELOG.md', 'CHANGELOG.zh.md']) note(n, null); push('6.7.0', { label: 'Kit' }); push('6.8.0', { label: 'Kit' }); const ti = await y.L.news.open('acme.kit');
  ok(ti.notes.kind === 'commits' && same(ti.notes.entries, [{ version: '', head: '', body: '- version 6.8.0\n- version 6.7.0' }]) && ti.notes.more === 0, 'F no notes: the titles of the commits since the installed one, the newest first', ti.notes);
  // WHO MAY: reading it is a person's, an agreement is a person's; and what the source refuses is answered by its code
  const ask = async (p, headers, body = {}) => { const out = { status: 200 }, res = { status(s) { out.status = s; return res; }, json(b) { out.body = b; return res; } }; await routes[p]({ headers, body, params: { id: 'acme.kit' }, socket: {} }, res); return out; };
  const PAGE = { host: 'hub.example.test', origin: 'http://hub.example.test', 'sec-fetch-site': 'same-origin' }, WHAT = '/api/plugins/manifests/:id/whats-new', UP = '/api/plugins/manifests/:id/update', agent = { ...PAGE, authorization: 'Bearer vsst_fixture' };
  asked(); const a1 = await ask(WHAT, agent), a2 = await ask(UP, agent, { expect: 'x', consent: true }), quietGit = asked(), mine = await ask(WHAT, PAGE, { lang: 'zh' });
  fs.writeFileSync(DOOR, 'fatal: could not read Username for https://git.example.test: terminal prompts disabled\n'); const shut = await ask(WHAT, PAGE), upShut = await ask(UP, PAGE, { expect: 'x' }); fs.rmSync(DOOR);
  ok(a1.status === 403 && a2.status === 403 && a2.body.code === 'human_only' && quietGit === '' && mine.status === 200 && mine.body.version === '6.8.0', 'F an agent may neither read it nor agree to it; a person\'s page may', { a1, a2, quietGit, mine: mine.status });
  ok(shut.body.code === 'plugin_git_auth' && upShut.body.code === 'plugin_git_auth' && upShut.body.kept === true && at().version === '6.5.0', 'F a source that lets nobody in: answered by its code; an update that failed says that the installed version stands', { shut, upShut });
}

console.log('G. a source that holds something it should not, and a press in the middle of a look');
{
  // PURE: names that could not be written down again, and names of any length
  const tags = (l) => N.refNews({ ref: 'v0.2.0', sha: 'a'.repeat(40) }, new Map([['refs/tags/v0.2.0', 'a'.repeat(40)], ...l.map((t) => [`refs/tags/${t}`, 'b'.repeat(40)])])), rel = (tag) => ({ tag_name: tag, assets: [{ name: 'k.vsp' }] });
  const t0 = process.cpuUsage().user, long = N.tagVersion('1'.repeat(65000)), ms = Math.round((process.cpuUsage().user - t0) / 1000);
  ok(tags(['v0.3.0+b1', 'v0.2.5']).to.ref === 'v0.2.5' && tags(['v0.3.0+b1']).none === true && N.newerRelease([rel('kit@0.3.0'), rel('kit@0.2.0')], 'kit@0.2.0').tag_name === 'kit@0.3.0' && N.newerRelease([rel('kit@0.3.0 é'), rel('kit@0.2.0')], 'kit@0.2.0') === null && long === null && ms < 100, 'G a tag that git could not be asked for again is passed over for the next one; «kit@0.2.0» names a release; a name of 65 000 digits costs nothing', { ms });

  for (const n of ['CHANGELOG.md', 'CHANGELOG.zh.md', 'client.js', 'server.js']) fs.rmSync(path.join(work, n), { force: true });
  push('7.0.0', { label: 'Kit' }); gh.list = [vsp('acme.notes', '7.0.0')]; const u = { items: new Map(), said: 0 }, folder = pack(path.join(root, 'folder-g'), 'acme.folder', '7.0.0', { capabilities: { server: { fs: { read: ['/srv/a', '/srv/b'] } } } });
  const items = { tell: (id, w) => { u.items.set(id, w); u.said++; return true; }, retell: (id, w) => { if (u.items.has(id)) u.items.set(id, w); }, end: (id) => u.items.delete(id) };
  const w = await world(create, { install: [KIT, NOTES, { source: 'path', value: folder }], items }), v = () => w.L.list().find((p) => p.id === 'acme.kit'), tryUp = () => w.L.update('acme.kit').then((r) => r.plugin.version, (e) => e.message);
  w.L.setEnabled('acme.kit', true);

  // A PACKAGE THAT LACKS A FILE ITS MANIFEST NAMES: never installed, so that the next one can still be
  push('7.1.0', { label: 'Kit', client: 'module' }); await w.look(); const lacks = w.row('acme.kit'), refused = await tryUp(), still = [v().version, v().enabled];
  push('7.2.0', { label: 'Kit' }); await w.look(); const next = w.row('acme.kit'), up = await tryUp();
  ok(lacks.code === 'plugin_tree_rejected' && /has no client\.js/.test(lacks.why) && /has no client\.js/.test(refused) && same(still, ['7.0.0', true]) && next.state === 'new' && next.version === '7.2.0' && up === '7.2.0', 'G a new version without a file that its manifest names: not told as new and not installed, the row says why; the one after it is', { lacks, refused, still, next, up });
  // …AND ONE THAT IS BROKEN ALREADY: its row, its look and its Update go on
  const mf = path.join(w.dir, 'data/plugins/acme.kit/vibespace-plugin.json'); fs.writeFileSync(mf, '{ torn'); w.L.discover(); push('7.3.0', { label: 'Kit' }); await w.look();
  const broken = [v().valid, w.row('acme.kit').state, w.row('acme.kit').version], facts = await w.L.news.open('acme.kit'), cured = await tryUp();
  ok(same(broken, [false, 'new', '7.3.0']) && facts.have === '?' && facts.state === 'new' && cured === '7.3.0' && v().valid === true && v().enabled === true, 'G an installed plugin whose manifest does not read: its next version is looked for, shown and taken, and it is on again', { broken, have: facts.have, cured, on: v().enabled });
  w.L.setEnabled('acme.folder', true, { trusted: true }); fs.writeFileSync(path.join(w.dir, 'data/plugins/acme.folder/vibespace-plugin.json'), '{ torn'); w.L.discover(); pack(folder, 'acme.folder', '7.0.1', { capabilities: { server: { fs: { read: ['/srv/a', '/srv/b'] } } } });
  const agreed = await w.L.news.open('acme.folder'); pack(folder, 'acme.folder', '7.0.0', { capabilities: { server: { fs: { read: ['/srv/a', '/srv/b'] } } } }); await w.L.install({ source: 'path', value: folder }); w.L.setEnabled('acme.folder', false);
  ok(agreed.state === 'new' && agreed.rights.length === 0 && agreed.consent === false && agreed.enabled === true, 'G …and what was agreed to before is shown as no new right', { rights: agreed.rights, consent: agreed.consent });
  // ANOTHER PLUGIN at its source, and a manifest or a version of any size
  const told0 = u.said; push('9.0.0', { id: 'acme.other' }); await w.look(); const other = w.row('acme.kit'); push('9.1.0', { description: 'x'.repeat(1100000) }); await w.look(); const big = w.row('acme.kit'); push(`9.2.${'1'.repeat(300)}`); await w.look(); const wide = w.row('acme.kit');
  ok(other.code === 'another_plugin' && other.state === null && big.code === 'plugin_tree_rejected' && /larger than 1024 KB/.test(big.why) && /longer than 100/.test(wide.why) && u.said === told0, 'G another plugin at its source, a manifest of a megabyte, a version of three hundred digits: a failed look that says so, told to nobody as a new version', { other, big: big.why, wide: wide.why, said: u.said - told0 });
  // AN ARCHIVE THAT UNPACKS TO FAR MORE THAN IT WEIGHS: read off its own list, before a byte of it is written
  gh.list = [vsp('acme.notes', '7.1.0'), ...gh.list]; execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],"w"); z.writestr("vibespace-plugin.json","{}"); z.filelist[0].file_size=300*1024*1024; z.close()', path.join(root, 'acme.notes-7.1.0.vsp')]); await w.look();
  ok(/unpacks to more than 200 MB/.test(w.row('acme.notes').why || ''), 'G an archive that unpacks to more than 200 MB is refused by its own list', w.row('acme.notes'));

  // «SKIP» WHILE THE SOURCE IS ASKED is kept (RED CONTROL: the answer written over it)
  const midway = async (make) => {
    gh.list = [vsp('acme.notes', '7.0.0')]; const x = await world(make, { install: [NOTES] }); gh.list = [vsp('acme.notes', '7.4.0'), ...gh.list]; await x.look();
    let open; gh.held = new Promise((r) => { open = r; }); const l = x.look(); await new Promise((r) => setTimeout(r, 20)); const sk = x.L.news.skip('acme.notes', x.row('acme.notes').key); open(); gh.held = null; await l; return `${sk} ${x.row('acme.notes').state}`;
  };
  const kept = await midway(create), lost = await midway(copyOf('writes-over', ['    write(id, have, next); return next;', '    news().by[id] = { have: have.id, ...next }; settle(id); return next;']));
  ok(kept === 'ok skipped' && lost === 'ok new', 'G «skip this version» pressed while the source is asked: it stays skipped (RED CONTROL: lost)', { kept, lost });
  // A BRANCH THAT GOES ON UNDER THE SAME NEW NUMBER: the item that stands names what is there now, and is not said again
  push('9.5.0'); await w.look(); const saidThen = u.said, k1 = u.items.get('acme.kit').key; const at = push('9.5.0', { description: 'one more commit' }); await w.look(); const k2 = u.items.get('acme.kit').key;
  ok(k1 !== k2 && k2 === at && u.said === saidThen && w.L.news.skip('acme.kit', k2) === 'ok', 'G the branch goes on under the same number: the item stands, its «skip» names what is there now', { moved: k1 !== k2, said: u.said - saidThen });

  // RIGHTS: fewer of them are no new right, though the surface changed; and an agreement is to what was shown
  const F_ = 'acme.folder', hash = () => w.L.list().find((p) => p.id === F_).capabilitiesHash; let other_ = null; try { w.L.setEnabled(F_, true, { trusted: true, shown: 'another' }); } catch (e) { other_ = e; }
  const before = w.L.list().find((p) => p.id === F_).enabled; w.L.setEnabled(F_, true, { trusted: true, shown: hash() });
  ok(other_ !== null && other_.status === 409 && other_.payload.moved === true && other_.payload.capabilities.length === 1 && before === false && w.L.list().find((p) => p.id === F_).enabled === true, 'G «Enable (trusted)» for another surface than the plugin has by now: not agreed to, asked again with what it is', { status: other_ && other_.status, before });
  pack(folder, F_, '7.1.0', { capabilities: { server: { fs: { read: ['/srv/a'] } } } }); const fewer = await w.L.news.open(F_); pack(folder, F_, '7.2.0', { capabilities: { server: { fs: { read: ['/srv/a', '/srv/c'] } } } }); const swapped = await w.L.news.open(F_);
  ok(fewer.rights.length === 0 && fewer.consent === true && fewer.asks.length === 1 && same(swapped.rights.map((r) => r.id), ['fs-read']), 'G one folder fewer is no new right (the change is still agreed to, as a whole); another folder is one', { fewer: fewer.rights, consent: fewer.consent, swapped: swapped.rights });

  // WHAT A STOP LEFT in the staging folder: gone at the next start, the credential first; a stage of this run stays
  const dir = path.join(root, 'left'), old = path.join(dir, 'data/plugins-staging/look-old'), cred = path.join(old, '.cred-x'); fs.mkdirSync(cred, { recursive: true }); fs.writeFileSync(path.join(cred, 'token'), 'fixture'); fs.linkSync(path.join(cred, 'token'), path.join(root, 'same-bytes')); fs.utimesSync(old, 1e9, 1e9);
  const young = path.join(dir, 'data/plugins-staging/st-young'); fs.mkdirSync(young); await world(create, { dir }); for (let i = 0; i < 400 && fs.existsSync(old); i++) await new Promise((r) => setTimeout(r, 10));
  ok(!fs.existsSync(old) && fs.existsSync(young) && !/fixture/.test(fs.readFileSync(path.join(root, 'same-bytes'), 'utf8')), 'G a look that a stop cut short: its folder is taken away at the next start, the credential\'s bytes overwritten; a younger one is left to its maker', { old: fs.existsSync(old), young: fs.existsSync(young) });
}

for (const f of ends) { try { f(); } catch { } }
report('test-plugin-news');
