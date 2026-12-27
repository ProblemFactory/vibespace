#!/usr/bin/env node
// test-plugin-news — row B-44c1 (lane bl-accounts, 主开发 r18549 / r18553): A PLUGIN SAYS BY ITSELF THAT IT HAS A NEW VERSION.
//   A. what counts as new, for each source (PURE src/plugin-news.js)
//   B. the look over real plugins: a real git repository, a release list, a folder, a file; what it asks and what it does not; what the row then says
//   C. when it looks: the drawn hour kept over restarts, a page that opens, the switch, a press during a look, a locked vault that opens
//   D. a look that fails, «skip this version», another package meanwhile
//   E. «For you»: a version is said once, and goes when it is over; the two presses; who may ask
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
    ['the cluster\'s', { source: 'git', ref: 'main', by: 'fleet' }, {}, { none: 'cluster' }], ['one the cluster names', { source: 'path' }, { cluster: true }, { none: 'cluster' }],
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
const git = (dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } }).trim();
const pack = (dir, id, version, more = {}) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'vibespace-plugin.json'), J({ id, version, engines: { vibespace: '2.369.24' }, ...more })); return dir; };
const vsp = (id, version) => {
  const dir = pack(path.join(root, `rel-${version}`), id, version), out = path.join(root, `${id}-${version}.vsp`);
  execFileSync('python3', ['-I', '-c', 'import sys,zipfile,os\nwith zipfile.ZipFile(sys.argv[2],"w") as z:\n  for f in sorted(os.listdir(sys.argv[1])): z.write(os.path.join(sys.argv[1],f),f)', dir, out]);
  return { tag_name: 'v' + version, assets: [{ name: `${id}-${version}.vsp`, size: 1, browser_download_url: `https://assets.example.test/${id}-${version}.vsp` }] };
};
const gh = { list: [], asked: [], fail: null, held: null }, belt = require(path.join(REPO, 'src/safe-fetch.js'));
belt.safeFetch = async (url) => {
  const u = String(url), at = u.replace(/^https:\/\/api\.github\.com\/repos\/acme\/notes\/releases/, ''); gh.asked.push(u.startsWith('https://assets') ? 'asset' : at);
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
  const t = await world(create, { install: [{ ...KIT, ref: 'v1.0.0' }] }); push('1.1.0'); git(work, 'tag', '-a', 'v1.1.0', '-m', 'with words'); git(work, 'push', '-q', bare, 'v1.1.0'); push('1.2.0-rc.1'); git(work, 'tag', 'v1.2.0-rc.1'); git(work, 'push', '-q', bare, 'v1.2.0-rc.1');
  await t.look(); const tRow = t.row('acme.kit'), tUp = await t.L.update('acme.kit'), rec = t.L.installRecord('acme.kit'); await t.look();
  ok(tRow.state === 'new' && tRow.version === '1.1.0' && tUp.plugin.version === '1.1.0' && rec.ref === 'v1.1.0' && t.row('acme.kit').state === null, 'B at a version tag: the next version tag is told, Update takes that one and writes it down, and then there is nothing new', { tRow, rec, after: t.row('acme.kit') });
  const c = await world(create, { install: [{ ...KIT, ref: git(work, 'rev-parse', 'HEAD~1') }] }); asked(); const cs = await c.look();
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
  const v = { name: 'Kit', version: '1.0.1', have: '1.0.0', key: 'k' }, refused = H.say('acme.kit', v); heldU.on = false;
  ok(refused === false && H.say('acme.kit', v) === true && FY.create({ getUserTodos: () => { throw new Error('none'); } }).say('acme.kit', v) === false, 'E a tray that cannot be read: not counted as said, so the next look says it', { refused });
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

  // THE PRESS: the package that was shown, and no other
  const trust = () => JSON.parse(fs.readFileSync(path.join(w.dir, 'data/plugin-registry.json'), 'utf8')).trust['acme.kit'] || null, at = () => w.L.list().find((p) => p.id === 'acme.kit');
  const tryIt = (L, o) => L.update('acme.kit', o).then((r) => r.plugin.version, (e) => e.payload || e.message);
  push('6.3.0', { label: 'Kit', client: 'module' }); const moved = await tryIt(w.L, { expect: en.print, consent: true });
  ok(moved.code === 'plugin_moved_on' && moved.kept === true && at().version === '6.0.0' && at().enabled === true && trust() === null, 'F its source moved on after the dialog was drawn: nothing is installed, nothing is agreed to, and the answer says so', { moved, now: at().version, trust: trust() });
  const f = await w.L.news.open('acme.kit'), done = await tryIt(w.L, { expect: f.print, consent: true }), t = trust();
  ok(done === '6.3.0' && at().enabled === true && at().consentRequired === false && same(Object.keys(t).sort(), ['capabilitiesHash', 'trusted', 'trustedAt']) && t.capabilitiesHash === at().capabilitiesHash, 'F the press on what it shows now: installed, on, and agreed to by the record that the consent dialog writes', { done, t, enabled: at().enabled });
  push('6.4.0', { label: 'Kit' }); const f4 = await w.L.news.open('acme.kit'); const plain = await tryIt(w.L, { expect: f4.print });
  push('6.5.0', { label: 'Kit', client: 'module', contributes: { windows: [{ id: 'one', title: 'One' }] }, server: true }); note('server.js', ''); git(work, 'add', '-A'); git(work, 'commit', '-q', '-m', 'its server'); git(work, 'push', '-q', bare, 'main');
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

for (const f of ends) { try { f(); } catch { } }
report('test-plugin-news');
