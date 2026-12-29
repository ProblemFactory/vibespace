// THE STAGE of test-plugin-news, test-plugin-news-cost, test-plugin-news-hub and test-plugin-news-below (row B-44c1, lane bl-accounts): a scratch root, a real git repository asked through a
// program of the suite, GitHub a table in the process, the look's clock, timers and dice, and one instance over the real loader and installer or a copy of them
import { scratch, anchored } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from '../mutant-copy.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('../..', import.meta.url).pathname), J = JSON.stringify;
const NEWS = 'src/server/plugin-news.js', TEXT = fs.readFileSync(path.join(REPO, NEWS), 'utf8');

/** `tag` = the suite's own name for its folder and its copies */
export function stage(tag) {
  const M = mutantCopies(tag, REPO);
  const root = scratch(tag), quiet = { log() { }, warn() { } };
  fs.mkdirSync(root, { recursive: true });
  const fed = (input, dir, ...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'commit.gpgsign=false', ...a], { ...(input === null ? {} : { input }), encoding: 'utf8', env: { PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } }).trim();
  const git = (dir, ...a) => fed(null, dir, ...a);
  const pack = (dir, id, version, more = {}) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'vibespace-plugin.json'), J({ id, version, engines: { vibespace: '2.369.24' }, ...more })); return dir; };
  /** releases of a plugin, each [version, what its manifest says more] → as GitHub's list names them; their files by one python */
  const vsps = (id, ...l) => {
    const made = l.map(([version, more = {}]) => [version, pack(path.join(root, `rel-${version}`), id, version, more), path.join(root, `${id}-${version}.vsp`)]);
    execFileSync('python3', ['-I', '-c', 'import sys,zipfile,os\na=sys.argv[1:]\nfor d,o in zip(a[::2],a[1::2]):\n  with zipfile.ZipFile(o,"w") as z:\n    for f in sorted(os.listdir(d)): z.write(os.path.join(d,f),f)', ...made.flatMap(([, dir, out]) => [dir, out])]);
    return made.map(([version, , out]) => ({ tag_name: 'v' + version, assets: [{ id: 1, updated_at: '2026-12-27T00:00:00Z', name: `${id}-${version}.vsp`, size: fs.statSync(out).size, browser_download_url: `https://assets.example.test/${id}-${version}.vsp` }] }));
  };
  const vsp = (id, version) => vsps(id, [version])[0];
  const gh = { list: [], asked: [], fail: null, held: null }, belt = require(path.join(REPO, 'src/safe-fetch.js'));
  belt.safeFetch = async (url) => {
    const u = String(url), at = decodeURIComponent(u.replace(/^https:\/\/api\.github\.com\/repos\/acme\/notes\/releases/, '')); gh.asked.push(u.startsWith('https://assets') ? 'asset' : at);
    if (gh.held) await gh.held;
    if (gh.fail) return { ok: false, status: gh.fail, json: async () => null };
    const answer = (body) => ({ ok: true, status: 200, json: async () => body, arrayBuffer: async () => body });
    return u.startsWith('https://assets') ? answer(fs.readFileSync(path.join(root, u.split('/').pop()))) : answer(at.startsWith('?') ? gh.list : at === '/latest' ? gh.list[0] : gh.list.find((r) => at === '/tags/' + r.tag_name));
  };
  const { create } = require(path.join(REPO, 'src/server/plugin-loader.js')), LOAD = fs.readFileSync(path.join(REPO, 'src/server/plugin-loader.js'), 'utf8');
  /** the loader with `edits` made in it, in the look, in the installer */
  const INST = 'src/server/plugin-install.js', INSTALL = fs.readFileSync(path.join(REPO, INST), 'utf8');
  const madeOf = (tag, { load = [], news = [], inst = [] }) => {
    const by = (t, l) => l.reduce((x, [a, b]) => anchored(x, a, b, tag), t); let text = by(LOAD, load);
    if (news.length) text = anchored(text, "require('./plugin-news.js')", `require(${J(M.write(NEWS, by(TEXT, news), tag + '-news'))})`, tag);
    if (inst.length) text = anchored(text, "const installer = require('./plugin-install.js')", `const installer = require(${J(M.write(INST, by(INSTALL, inst), tag + '-inst'))})`, tag);
    return M.load('src/server/plugin-loader.js', text, tag).create;
  };
  /** the loader over a copy of the look, `edits` made in it */
  const copyOf = (tag, ...edits) => M.load('src/server/plugin-loader.js', anchored(LOAD, "require('./plugin-news.js')", `require(${J(M.write(NEWS, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), TEXT), tag + '-news'))})`, tag), tag).create;

  // GIT IS ASKED THROUGH A PROGRAM OF THIS SUITE: it writes down what it is asked for, turns the one https address the plugin was installed from into the
  // repository beside it, and runs the machine's git. While its door file says so it refuses as a host does that takes no credential; while its flood file
  // names a word of the question, that fetch writes without an end into the folder it was given
  const bare = path.join(root, 'kit.git'), work = path.join(root, 'kit'), ASKED = path.join(root, 'git-asked'), DOOR = path.join(root, 'git-door'), GIT = path.join(root, 'git-stand-in'), FLOOD = path.join(root, 'git-flood');
  const URL_ = 'https://git.example.test/acme/kit.git';
  fs.writeFileSync(GIT, `#!/bin/sh\nif [ -s '${DOOR}' ]; then cat '${DOOR}' >&2; exit 128; fi\nfor a in "$@"; do case "$a" in ls-remote|fetch) echo "$a" >> '${ASKED}' ;; esac; done\nif [ -s '${FLOOD}' ]; then w=$(cat '${FLOOD}'); case " $* " in *" $w"*) while :; do head -c 65536 /dev/zero >> "$2/flood"; sleep 0.01; done ;; esac; fi\nexec git -c url.'${bare}'.insteadOf='${URL_}' -c protocol.file.allow=always "$@"\n`, { mode: 0o755 });
  fs.mkdirSync(work); git(work, 'init', '-q', '-b', 'main'); execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare]); git(bare, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  const push = (version, more = {}) => { pack(work, 'acme.kit', version, more); git(work, 'add', '-A'); git(work, 'commit', '-q', '-m', 'version ' + version); git(work, 'push', '-q', bare, 'main'); return git(work, 'rev-parse', 'HEAD'); };
  /** versions written straight into the repository, one commit after the other on the branch `on`, by ONE git: each [version, what its manifest says more, its other files];
   *  `tag`: each is tagged v<version> too */
  const heads = new Set();
  const written = ({ on = 'main', tag = true }, ...l) => {
    const data = (s) => `data ${Buffer.byteLength(s)}\n${s}\n`, out = l.map(([version, more = {}, files = {}], i) => `commit refs/heads/${on}\nmark :${i + 1}\ncommitter t <t@example.test> 1767000000 +0000\n${data('version ' + version)}${!i && heads.has(on) ? `from refs/heads/${on}^0\n` : ''}deleteall\n`
      + Object.entries({ 'vibespace-plugin.json': J({ id: 'acme.kit', version, engines: { vibespace: '2.369.24' }, ...more }), ...files }).map(([f, t]) => `M 100644 inline ${f}\n${data(t)}`).join('') + (tag ? `reset refs/tags/v${version}\nfrom :${i + 1}\n\n` : ''));
    fed(out.join(''), bare, 'fast-import', '--quiet'); heads.add(on);
  };
  const asked = () => { const l = fs.existsSync(ASKED) ? fs.readFileSync(ASKED, 'utf8').trim().split('\n').filter(Boolean) : []; fs.rmSync(ASKED, { force: true }); return l.join(' '); };

  let worlds = 0; const ends = [];
  /** one instance; `T` = its clock and its timers. `make` = the loader or a copy; a second life over the same folder: `dir` */
  const world = async (make = create, { dir = path.join(root, 'w' + (++worlds)), on = true, install = [], vault = null, app = null, items = null, log = quiet, hostVersion = '2.369.463', more = {} } = {}) => {
    const T = { now: 1.8e12, timers: [], on, seen: [] };
    const clock = { now: () => T.now, rand: () => 0.5, setTimer: (fn, ms) => { const t = { fn, at: T.now + ms }; T.timers.push(t); return t; }, clearTimer: (t) => { T.timers = T.timers.filter((x) => x !== t); } };
    const store = vault && { resolveIntegration: () => (vault.locked ? { source: 'none', whyCode: 'vault-locked', values: {} } : { source: 'user', values: { host: 'git.example.test', username: 'x', token: 'fixture' } }) };
    const L = make({ rootDir: dir, app, newsItems: items, hostVersion, log, gitBin: GIT, broadcast: (m) => T.seen.push(m), lookForUpdates: () => T.on, newsClock: clock, integrations: () => store, ...more });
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
  const until = async (is, ms = 15000) => { for (const end = Date.now() + ms; ;) { if (is()) return true; if (Date.now() > end) return false; await new Promise((r) => setTimeout(r, 10)); } };
  /** a press of the owner's page, through the real routes of the instance that was made last over `app` */
  const routes = {}, app = { locals: {}, get() { }, all() { }, delete() { }, post(p, ...h) { routes[p] = h[h.length - 1]; } }, PAGE = { host: 'hub.example.test', origin: 'http://hub.example.test', 'sec-fetch-site': 'same-origin' };
  const ask = async (what, body = {}, id = 'acme.kit') => { const out = { status: 200 }, res = { status(s) { out.status = s; return res; }, json(b) { out.body = b; return res; } }; await routes[`/api/plugins/${what}`]({ headers: PAGE, body, params: { id }, socket: {} }, res); return out; };
  /** an Update, and what it came to */
  const lost = (L, o, id = 'acme.kit') => L.update(id, o).then((r) => ({ version: r.plugin.version, unsaved: !!r.unsaved }), (e) => ({ code: (e.payload || {}).code, kept: (e.payload || {}).kept }));
  const close = () => { for (const f of ends) { try { f(); } catch { } } };
  return { root, quiet, git, pack, vsp, vsps, gh, create, LOAD, M, madeOf, copyOf, bare, work, DOOR, GIT, FLOOD, URL_, push, written, asked, world, until, close, KIT, NOTES, app, ask, lost, ends };
}
