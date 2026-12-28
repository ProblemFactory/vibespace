#!/usr/bin/env node
// test-plugin-update — row B-44c1 (lane bl-accounts, 主开发 r18553 (6)): WHAT «UPDATE…» OF A PLUGIN LEAVES BEHIND.
//   A. THE PROGRAM RUNS ON until its new package lies ready. A source that is gone, a package that is refused, a folder that cannot be moved: the
//      installed one stands and runs. Before, the program was stopped first and fetched for after, and a failed fetch left it stopped for good.
//   B. A PLUGIN FROM A RELEASE FINDS THE NEXT RELEASE. Its record names the tag it took, and that tag asked again gave the same package for good.
// FAST, in process: the real loader and the real installer over plugins of a scratch root, their programs started as the hub starts them; GitHub is a
// table in this process (the one door the installer asks it through, src/safe-fetch.js), no request leaves it.
// Run: node scripts/test-plugin-update.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const M = mutantCopies('plugin-update', REPO), INST = 'src/server/plugin-install.js', LOAD = 'src/server/plugin-loader.js';
const TXT = Object.fromEntries([INST, LOAD].map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]));
// GITHUB, IN THIS PROCESS: put in the place of the belt before the installer takes it (its copies take it from here too)
const gh = { list: [], gone: false, held: null }, belt = require(path.join(REPO, 'src/safe-fetch.js'));
belt.safeFetch = async (url) => {
  const u = String(url), at = u.replace('https://api.github.com/repos/acme/kit/releases', '');
  if (gh.held) await gh.held;
  const answer = (status, body) => ({ ok: status === 200, status, json: async () => body, arrayBuffer: async () => body });
  if (gh.gone) return answer(404, null);
  if (u.startsWith('https://assets.example.test/')) return answer(200, fs.readFileSync(path.join(root, u.split('/').pop())));
  if (at.startsWith('?')) return answer(200, gh.list);
  const live = gh.list.filter((r) => !r.draft && !r.prerelease), one = at === '/latest' ? live[0] : gh.list.find((r) => at === '/tags/' + r.tag_name);
  return one ? answer(200, one) : answer(404, null);
};
const root = scratch('plugin-update'), quiet = { log() { }, warn() { } };
const wait = async (what, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = await what(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, 25)); } };
/** a package of the fixture plugin: its folder. Its program says which version it is, and ends when it is told to */
const pack = (dir, version, more = {}) => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'vibespace-plugin.json'), JSON.stringify({ id: 'acme.kit', version, engines: { vibespace: '2.369.24' }, server: true, contributes: { routes: true }, ...more }));
  fs.writeFileSync(path.join(dir, 'server.js'), `process.on('message', (m) => { if (m.t === 'route') process.send({ t: 'route-reply', id: m.id, status: 200, body: { version: '${version}' } }); if (m.t === 'shutdown') process.exit(0); });\nprocess.send({ t: 'hello', api: 1 });\n`);
  return dir;
};
let worlds = 0;
const ends = [];
/** one instance: a loader (`create` of the real one or of a copy) over its own root, the plugin installed from `source`, enabled and running */
const world = async (create, source) => {
  const dir = path.join(root, 'w' + (++worlds)), L = create({ rootDir: dir, app: null, hostVersion: '2.369.463', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) });
  ends.push(() => L.shutdown());
  await L.install(source); L.setEnabled('acme.kit', true, { trusted: true });
  const row = () => L.list().find((p) => p.id === 'acme.kit'), up = () => wait(() => row()?.state === 'running');
  await up();
  /** what a person has: its state, the version its program answers with, the version that stands on the disk */
  const has = async () => ({ state: row()?.state || 'none', answers: await L.askRoute('acme.kit', { method: 'GET', path: '/v' }, 3000).then((r) => r.body?.version || r.status, (e) => e.status || String(e.message)), stands: (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'data/plugins/acme.kit/vibespace-plugin.json'), 'utf8')).version; } catch { return null; } })() });
  const press = async () => { try { const r = await L.update('acme.kit'); return { version: r.plugin.version, unchanged: r.unchanged }; } catch (e) { return { refused: String(e.message) }; } };
  return { dir, L, up, has, press, record: () => L.installRecord('acme.kit') };
};
const real = require(path.join(REPO, LOAD)).create;
/** the loader of a copy; `inst` = an edit of the installer it takes */
const copyOf = (tag, { load = null, inst = null }) => {
  let text = TXT[LOAD];
  for (let i = 0; i < (load || []).length; i += 2) text = anchored(text, load[i], load[i + 1], tag);
  if (inst) { const f = M.write(INST, inst.reduce((t, [a, b]) => anchored(t, a, b, tag), TXT[INST]), tag + '-inst'); text = anchored(text, "const installer = require('./plugin-install.js')", `const installer = require(${JSON.stringify(f)})`, tag); }
  return M.load(LOAD, text, tag).create;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), RUNS = (v) => ({ state: 'running', answers: v, stands: v });

console.log('A. the program runs on until its new package lies ready');
{
  const FIRST = copyOf('stopped-first', { load: ['    let stopped = false;\n', '    let stopped = false; stopChild(rec);\n', "if (now && now.enabled && !now.child && (stopped || (now.state !== 'parked' && !now._restartTimer))) {", 'if (stopped && now && now.enabled) {'] });
  let n = 0;
  const from = async (create) => { const at = pack(path.join(root, 'src' + (++n)), '0.1.0'); return { at, w: await world(create, { source: 'path', value: at }) }; };
  const CASES = {
    'its source is gone': [(at) => fs.renameSync(at, at + '-away'), /does not exist/],
    'the package there is no plugin any more': [(at) => fs.rmSync(path.join(at, 'vibespace-plugin.json')), /has no vibespace-plugin\.json/],
    'the new package asks for a newer VibeSpace': [(at) => pack(at, '0.2.0', { engines: { vibespace: '9.0.0' } }), /invalid manifest/],
    'the new package is another plugin': [(at) => pack(at, '0.2.0', { id: 'acme.other' }), /but this record is/],
  };
  for (const [name, [spoil, words]] of Object.entries(CASES)) {
    const { at, w } = await from(real); spoil(at);
    const said = await w.press(), has = await w.has();
    ok(words.test(said.refused || '') && same(has, RUNS('0.1.0')), `A ${name}: the update is refused by its cause, and the installed one runs on`, { said, has });
  }
  const { at, w: red } = await from(FIRST); fs.renameSync(at, at + '-away');
  const rSaid = await red.press(), rHas = await red.has();
  ok(!!rSaid.refused && rHas.state === 'stopped' && rHas.answers !== '0.1.0', 'RED CONTROL (stopped before the fetch, as it was): the refused update leaves the plugin stopped', { rSaid, rHas });

  const g = await from(real); pack(g.at, '0.2.0');
  const gSaid = await g.w.press(); await g.w.up(); const gHas = await g.w.has();
  ok(same(gSaid, { version: '0.2.0', unchanged: false }) && same(gHas, RUNS('0.2.0')), 'A a good update: the new package stands and its own program runs', { gSaid, gHas });

  // THE MOVE ITSELF FAILS: the old folder is in the trash already, and the new one cannot take its place
  const FAIL = ['try { await moveDir(root, target); }', "try { throw new Error('no space left on device'); }"], BACK = ["if (prev && !(await stands(target)))", 'if (false)'];
  const [back, lost] = [copyOf('move-fails', { inst: [FAIL] }), copyOf('not-put-back', { inst: [FAIL, BACK] })];
  const moved = async (create) => {   // (such a copy installs nothing: the plugin is put there by the real loader, and this one takes the same root over)
    const x = await from(real); x.w.L.shutdown(); pack(x.at, '0.2.0');
    const L = create({ rootDir: x.w.dir, app: null, hostVersion: '2.369.463', log: quiet, agentEnv: () => ({ PATH: process.env.PATH }) }); ends.push(() => L.shutdown());
    const y = { ...x.w, L }; const row = () => L.list().find((p) => p.id === 'acme.kit'); await wait(() => row()?.state === 'running');
    let said; try { said = await L.update('acme.kit'); } catch (e) { said = String(e.message); }
    await wait(() => row()?.state === 'running', 3000);
    const answers = await L.askRoute('acme.kit', { method: 'GET', path: '/v' }, 3000).then((r) => r.body?.version || r.status, (e) => e.status || String(e.message));
    return { said, state: row()?.state || 'none', answers, stands: fs.existsSync(path.join(y.dir, 'data/plugins/acme.kit/server.js')) };
  };
  const b = await moved(back), l = await moved(lost);
  ok(same(b, { said: 'no space left on device', state: 'running', answers: '0.1.0', stands: true }), 'A the new package cannot take the place: the one that stood there is put back, and runs', b);
  ok(l.stands === false && l.answers !== '0.1.0', 'RED CONTROL (not put back): the plugin is gone from its place', l);
}

console.log('B. a plugin from a release finds the next release');
{
  const vsp = (version) => {
    const dir = pack(path.join(root, 'rel-' + version), version), out = path.join(root, `kit-${version}.vsp`);
    execFileSync('python3', ['-I', '-c', 'import sys,zipfile,os\nwith zipfile.ZipFile(sys.argv[2],"w") as z:\n  for f in sorted(os.listdir(sys.argv[1])): z.write(os.path.join(sys.argv[1],f),f)', dir, out]);
    return { name: `kit-${version}.vsp`, size: fs.statSync(out).size, browser_download_url: `https://assets.example.test/kit-${version}.vsp` };
  };
  const rel = (tag, version, more = {}) => ({ tag_name: tag, draft: false, prerelease: false, assets: [vsp(version)], ...more });
  const one = rel('v0.1.0', '0.1.0'), two = rel('v0.2.0', '0.2.0'), SAME = copyOf('the-same-tag', { inst: [['newest && tag ? N.newerRelease(await askGithub(value, LISTED), tag) : null', 'null']] });
  const go = async (create) => {
    gh.gone = false; gh.list = [one]; const w = await world(create, { source: 'github-release', value: 'acme/kit' }), first = w.record().value;
    const none = await w.press(); await w.up(); gh.list = [two, one]; const next = await w.press(); await w.up(); const has = await w.has(), record = w.record().value, trusted = w.L.list()[0].enabled;
    gh.gone = true; const lost = await w.press(), after = await w.has(); return { first, none, next, has, record, trusted, lost, after };
  };
  const g = await go(real), r = await go(SAME);
  ok(g.first === 'acme/kit@v0.1.0' && same(g.none, { version: '0.1.0', unchanged: true }), 'B nothing newer is released: the update says that nothing was new', { first: g.first, none: g.none });
  ok(same(g.next, { version: '0.2.0', unchanged: false }) && same(g.has, RUNS('0.2.0')) && g.record === 'acme/kit@v0.2.0' && g.trusted, 'B the next release is out: the update takes it, writes it down, and the plugin stays on', g);
  ok(/release not found/.test(g.lost.refused || '') && same(g.after, RUNS('0.2.0')), 'B the repository is gone: refused, and the installed one runs on', { lost: g.lost, after: g.after });
  ok(same(r.next, { version: '0.1.0', unchanged: true }) && r.record === 'acme/kit@v0.1.0', 'RED CONTROL (the recorded tag asked again, as it was): the next release is never found', r.next);

  // ANOTHER ACT MEANWHILE: while the update's fetch is under way (held here) a person installs the plugin from a folder, or removes it
  const OVER = copyOf('over-the-newer-act', { load: ['if (registry.installs[id] !== inst) throw', 'if (false) throw'] }), folder = pack(path.join(root, 'by-hand'), '0.5.0');
  const ACTS = { 'installed from a folder': [(w) => w.L.install({ source: 'path', value: folder }), '0.5.0', folder], removed: [(w) => w.L.uninstall('acme.kit'), null, null] };
  for (const [name, [act, stands, value]] of Object.entries(ACTS)) {
    const run = async (create) => {
      gh.gone = false; gh.list = [one]; const w = await world(create, { source: 'github-release', value: 'acme/kit' });
      let go; gh.list = [two, one]; gh.held = new Promise((r) => { go = r; }); const press = w.press(); await act(w); go(); gh.held = null;
      const said = await press; return { said: said.refused || said, stands: (await w.has()).stands, record: w.record()?.value ?? null };
    };
    const a = await run(real), x = await run(OVER);
    ok(/while its update was fetched/.test(a.said) && a.stands === stands && a.record === value, `B ${name} while the update was fetched: the update replaces nothing`, a);
    ok(x.stands === '0.2.0', `RED CONTROL (${name}; whoever fetched last wins): the update goes over it`, x);
  }

  const { newerRelease } = require(path.join(REPO, 'src/plugin-news.js')), A = [{ name: 'x.vsp' }], R = (tag_name, more = {}) => ({ tag_name, assets: A, ...more });
  const pick = (list, have) => newerRelease(list, have)?.tag_name || null;
  const T = [
    ['the highest version, wherever it stands in the list', [R('v1.2.9'), R('v1.10.0'), R('v1.3.0'), R('v1.2.0')], 'v1.2.0', 'v1.10.0'],
    ['a later release of an older line is not newer', [R('v1.1.9'), R('v1.2.0')], 'v1.2.0', null],
    ['a draft, a pre-release, a release without a package are none', [R('v1.5.0', { draft: true }), R('v1.4.0-rc.1', { prerelease: true }), R('v1.3.0', { assets: [] }), R('v1.2.0')], 'v1.2.0', null],
    ['who runs a pre-release is told of the next one', [R('v1.4.0-rc.2', { prerelease: true }), R('v1.4.0-rc.1', { prerelease: true })], 'v1.4.0-rc.1', 'v1.4.0-rc.2'],
    ['…and of the release it led to', [R('v1.4.0'), R('v1.4.0-rc.2', { prerelease: true })], 'v1.4.0-rc.2', 'v1.4.0'],
    ['another thing released from the same repository is not ours', [R('theme-v3.0.0'), R('kit-v1.3.0'), R('kit-v1.2.0')], 'kit-v1.2.0', 'kit-v1.3.0'],
    ['a version of two numbers', [R('v1.3'), R('v1.2')], 'v1.2', 'v1.3'],
    ['tags that name no version: the newest one after ours', [R('spring'), R('winter'), R('autumn')], 'winter', 'spring'],
    ['…and none before ours', [R('winter'), R('autumn')], 'winter', null],
    ['ours is not in the list any more', [R('v1.3.0'), R('v1.1.0')], 'v1.2.0', 'v1.3.0'],
    ['no list', null, 'v1.2.0', null],
  ];
  const bad = T.filter(([, l, have, want]) => pick(l, have) !== want).map(([n, l, have, want]) => ({ n, got: pick(l, have), want }));
  ok(bad.length === 0, `B which release is the newer one: ${T.length} lists`, bad);
}

for (const f of ends) { try { f(); } catch { } }
report('test-plugin-update');
