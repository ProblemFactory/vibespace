#!/usr/bin/env node
// test-plugin-news-hub — row B-44c1 (lane bl-accounts, 主开发 r18703 / r18766): A PLUGIN'S NEW VERSION AND THE REST OF THE HUB. A vault that is locked, a record that
// cannot be saved, a plugin that the cluster names, a folder's number and its content, the list that opens, a stop in the middle of an update; the journal, the wiring.
// A version that cannot be used here: test-plugin-news-below.
// (Section H of test-plugin-news until 2026-12-28, r18825; the stage is shared.)
// FAST, in process. Run: node scripts/test-plugin-news-hub.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { stage } from './fixtures/plugin-news-stage.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const HOUR = 3600e3;
const { root, git, pack, vsp, gh, create, madeOf, copyOf, work, push, asked, world, until, KIT, NOTES, app, ask, lost, close } = stage('plugin-news-hub');
push('11.9.0');

// A LOCKED VAULT IS SAID AS THAT, through the real route and the real Update
const WHAT = 'manifests/:id/whats-new', UP = 'manifests/:id/update', cred = { ...KIT, credential: 'plugin-git' }, vault = { locked: false };
const shut = async (make) => { vault.locked = false; const x = await world(make, { install: [cred], vault, app }); vault.locked = true; asked(); const a = await ask(WHAT), b = await ask(UP, { expect: 'x' }); return { x, codes: [a.body.code, b.body.code, b.body.kept], git: asked() }; };
const v = await shut(create);
const vr = await shut(madeOf('credential-first', { load: [["(e.whyCode === 'vault-locked' ? 'vault-locked' : (e.payload && e.payload.code) || e.code) || null", "(e.payload && e.payload.code) || (e.whyCode === 'vault-locked' ? 'vault-locked' : e.code) || null"]] }));
ok(same(v.codes, ['vault-locked', 'vault-locked', true]) && v.git === '', '«Update…» with a locked vault: both answers name the lock, and git is not asked', { codes: v.codes, git: v.git });
ok(same(vr.codes, ['plugin_git_credential', 'plugin_git_credential', true]), 'RED CONTROL (the refusal\'s own code first): the saved credential is blamed', vr.codes);
vault.locked = false;

// A PLUGIN THAT THE CLUSTER NAMES takes no Update… here
push('12.0.0'); const fleet = { now: null }, c = await world(create, { install: [KIT], app, more: { fleetEngine: () => fleet.now } }); push('12.1.0'); await c.look(); const own = c.row('acme.kit').state; fleet.now = { plugin: 'acme.kit', source: { ref: 'main' } }; asked();
const c1 = await lost(c.L), c2 = await ask(WHAT), quietGit = asked();
ok(own === 'new' && c1.code === 'updated_by_cluster' && c2.status === 409 && c2.body.code === 'updated_by_cluster' && quietGit === '' && c.row('acme.kit').state === 'cluster' && c.L.list()[0].version === '12.0.0', 'a plugin that the cluster names: neither shown nor updated from here, by a name of its own, and nothing is asked', { own, c1, c2, quietGit });

// A RECORD THAT CANNOT BE SAVED: its file stands as a folder that holds something
const file = (x) => path.join(x.dir, 'data/plugin-registry.json'), block = (x) => { fs.rmSync(file(x)); fs.mkdirSync(path.join(file(x), 'x'), { recursive: true }); }, free = (x) => fs.rmSync(file(x), { recursive: true });
push('13.0.0'); const s = await world(create, { install: [KIT], app }); s.L.setEnabled('acme.kit', true); fs.writeFileSync(path.join(work, 'client.js'), 'export default 1;\n'); push('13.1.0', { client: 'module' }); await s.look();
const shown = await s.L.news.open('acme.kit'); block(s); const sk = await ask('manifests/:id/skip', { key: shown.key }), unskipped = s.row('acme.kit').state, un = await lost(s.L, { expect: shown.print, consent: true }), on = s.L.list()[0]; free(s); await s.look();
const kept = JSON.parse(fs.readFileSync(file(s), 'utf8')).trust['acme.kit'];
ok(shown.consent === true && shown.asked === true && sk.status === 500 && sk.body.code === 'write_failed' && unskipped === 'new', '«skip this version» that could not be saved is refused by name, and the version is not skipped', { sk, unskipped });
ok(same(un, { version: '13.1.0', unsaved: true }) && on.enabled === true && on.consentRequired === false && !!kept, 'an agreement that could not be saved: the update says so, the plugin runs on, and the next good write keeps it', { un, on: [on.enabled, on.consentRequired], kept: !!kept });
fs.rmSync(path.join(work, 'client.js'));

// A FOLDER GOES BY ITS NUMBER, on its row; its other content is said in the dialog
const folder = pack(path.join(root, 'folder-h'), 'acme.folder', '1.0.0'), calls = [], pool = { call: async (op, a) => { calls.push([op, path.basename(a.path), a.maxSize]); return { content: fs.readFileSync(a.path, 'utf8') }; } };
const twoRules = async (make) => { pack(folder, 'acme.folder', '1.0.0'); const x = await world(make, { install: [{ source: 'path', value: folder }] }); pack(folder, 'acme.folder', '1.0.0', { description: 'other words' }); const d = await x.L.news.open('acme.folder'), says = x.row('acme.folder').state; await x.look(); return [d.state, says, x.row('acme.folder').state]; };
const p1 = await twoRules(create), p2 = await twoRules(copyOf('two-rules', ['(many(inst) || folder)', 'many(inst)']));
ok(same(p1, ['same', null, null]) && same(p2, ['same', 'same', null]), 'other content of a folder under the same number: the dialog says it, the row does not (RED CONTROL: for an hour it does, then no more)', { p1, p2 });
const pf = await world(create, { install: [{ source: 'path', value: folder }], app: { ...app, locals: { safeFs: pool } } }); pack(folder, 'acme.folder', '1.1.0'); await pf.look();
ok(same(calls, [['readText', 'vibespace-plugin.json', 1024 * 1024]]) && pf.row('acme.folder').state === 'new' && pf.row('acme.folder').version === '1.1.0', 'a folder\'s manifest is read by the hub\'s file pool, bounded (the folder may lie on a mount that does not answer)', { calls, row: pf.row('acme.folder') });

// THE LIST OPENS: a look only when the last one is over an hour old
push('14.0.0'); const o = await world(create, { install: [KIT], app }); await o.look(); asked(); const r1 = await ask('look', { why: 'open' }); await o.settled(); const o1 = asked(); await o.go(o.T.now + HOUR + 1); asked(); await ask('look', { why: 'open' }); await o.settled(); const o2 = asked();
ok(r1.status === 200 && r1.body.look.looking === false && o1 === '' && o2 === 'ls-remote', 'the list that opens asks for nothing within the hour, and once after it; a press is another thing', { r1: r1.body, o1, o2 });

// A STOP BETWEEN THE OLD FOLDER AND THE NEW ONE (here the move never ends, and another life begins over the same root)
const cutShort = async (tag, more = {}) => {
  push('15.0.0'); const x = await world(create, { install: [KIT] }); x.L.setEnabled('acme.kit', true); x.L.shutdown(); push('15.1.0'); const place = path.join(x.dir, 'data/plugins/acme.kit'), trash = path.join(x.dir, 'data/plugins-trash');
  const y = await world(madeOf(tag + '-hangs', { inst: [['try { await moveDir(root, target); }', 'try { await new Promise(() => { }); }']] }), { dir: x.dir }); y.L.update('acme.kit').catch(() => { }); const empty = await until(() => !fs.existsSync(place)); y.L.shutdown();
  const z = await world(more.make || create, { dir: x.dir }), first = () => z.L.list()[0] || null; await (more.make ? z.look() : until(first)); const p = first();   // (the red copy: a whole look later it is not back)
  return { empty, now: p && [p.version, p.enabled, p.valid], left: fs.readdirSync(path.join(trash, fs.readdirSync(trash)[0])).sort(), z };
};
const b = await cutShort('stop'), br = await cutShort('stop-red', { make: madeOf('never-put-back', { load: [['installer.putBack((id) => !!registry.installs[id])', 'Promise.resolve([])']] }) }); await b.z.L.update('acme.kit'); const trash = path.join(b.z.dir, 'data/plugins-trash'), marks = fs.readdirSync(trash).map((n) => fs.readdirSync(path.join(trash, n)).includes('moving'));
ok(b.empty && same(b.now, ['15.0.0', true, true]) && !b.left.includes('moving') && !b.left.includes('plugin') && br.now === null, 'the hub stops after the old folder left its place and before the new one stands: the next start puts it back, on as it was (RED CONTROL: the plugin is gone)', { b: { ...b, z: 0 }, br: { ...br, z: 0 } });
ok(b.z.L.list()[0].version === '15.1.0' && marks.length === 2 && !marks.includes(true), '…and a good update leaves no such mark behind', marks);

// WHICH COPY, AND WHOSE: the newest one; none of a plugin that is not installed any more; and a removal takes its marks along
const plant = (dir, stamp, version) => { const at = path.join(dir, 'data/plugins-trash', `acme.kit-${stamp}`); pack(path.join(at, 'plugin'), 'acme.kit', version); fs.writeFileSync(path.join(at, 'moving'), 'acme.kit'); return at; };
const twoCopies = async (make) => { const x = await world(create, { install: [KIT] }); x.L.shutdown(); fs.rmSync(path.join(x.dir, 'data/plugins/acme.kit'), { recursive: true }); const l = [plant(x.dir, '2026-01-01T00-00-00-000Z', '0.0.1'), plant(x.dir, '2026-02-01T00-00-00-000Z', '0.0.2')], z = await world(make, { dir: x.dir }); await until(() => z.L.list()[0] && !l.some((d) => fs.existsSync(path.join(d, 'moving')))); return z.L.list()[0]?.version; };
const n9 = await twoCopies(create), o9 = await twoCopies(madeOf('the-oldest', { inst: [['.sort().reverse()) {', '.sort()) {']] }));
const g9 = await world(create, { install: [KIT] }), at9 = plant(g9.dir, '2026-01-01T00-00-00-000Z', '0.0.1'); await g9.L.uninstall('acme.kit'); const marked = fs.existsSync(path.join(at9, 'moving')); g9.L.shutdown();
const goneBack = async (make) => { fs.writeFileSync(path.join(at9, 'moving'), 'acme.kit'); const z = await world(make, { dir: g9.dir }); await until(() => !fs.existsSync(path.join(at9, 'moving'))); await z.look(); const n = z.L.list().length; z.L.shutdown(); return n; };
const none9 = await goneBack(create), some9 = await goneBack(madeOf('whoever-it-was', { load: [['(id) => !!registry.installs[id]', '() => true']] }));
ok(n9 === '0.0.2' && o9 === '0.0.1' && marked === false && none9 === 0 && some9 === 1, 'of two such copies the newest is put back; a plugin that was removed is not, and its removal takes the marks along (RED CONTROLS: the oldest; a removed one is back)', { n9, o9, marked, none9, some9 });

// THE DISK GIVES NO ANSWER as the next start looks for the version before (row B-e5ba, 主开发 r19569): nothing is judged by that, and the start after it puts it back
const unasked = async (make, { taken = false, wait = 0 } = {}) => {   // `taken`: a copy that takes the mark away: it is gone once that has landed, and not at the first look
  const x = await world(create, { install: [KIT] }); x.L.shutdown(); fs.rmSync(path.join(x.dir, 'data/plugins/acme.kit'), { recursive: true }); const at = plant(x.dir, '2026-03-01T00-00-00-000Z', '0.0.3'), mark = path.join(at, 'moving'), was = fs.promises.stat; let n = 0, kept = null, took = 0;
  fs.promises.stat = async function (p, ...a) { if (String(p) === path.join(at, 'plugin')) { n++; throw Object.assign(new Error('no answer'), { code: 'EIO' }); } return was.call(this, p, ...a); };
  try { const y = await world(make, { dir: x.dir }); await until(() => n > 0); await y.look(); const from = Date.now(); if (taken) await until(() => !fs.existsSync(mark)); else await new Promise((r) => setTimeout(r, wait)); took = Date.now() - from; kept = fs.existsSync(mark); y.L.shutdown(); } finally { fs.promises.stat = was; }
  const z = await world(create, { dir: x.dir }); await until(() => !fs.existsSync(mark)); await z.look(); const back = z.L.list()[0]?.version || null; z.L.shutdown(); return [n > 0, kept, back, took];
};
// the copy that takes the mark away goes first and says how long that took; the real one is looked at after twice that time, so a mark that goes slowly is seen going
const ur9 = await unasked(madeOf('no-answer-is-none', { inst: [["(e) => { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return false; throw e; });", '() => false);']] }), { taken: true }); const slow9 = ur9.pop(), u9 = await unasked(create, { wait: Math.max(50, 2 * slow9) }); u9.pop();
ok(same(u9, [true, true, '0.0.3']) && same(ur9, [true, false, null]), 'the look for the version before gives no answer at one start: its mark stays, and the next start puts it back (RED CONTROL, no answer taken for «there is none»: the plugin is gone for good)', { u9, ur9 });

// THE JOURNAL HOLDS NO WORD OF THE NOTES, whichever of the three they are, nor does the record
const WORD = 'Zebrafinch', lines = [], ear = Object.fromEntries(['log', 'warn', 'error'].map((k) => [k, (...a) => lines.push(a.map(String).join(' '))]));
push('16.0.0'); gh.list = [vsp('acme.notes', '16.0.0')]; const j = await world(create, { install: [KIT, NOTES], app, log: ear }); fs.writeFileSync(path.join(work, 'CHANGELOG.md'), `## 16.1.0\n- ${WORD} one\n`); push('16.1.0'); gh.list = [{ ...vsp('acme.notes', '16.1.0'), body: `${WORD} two` }, ...gh.list]; await j.look();
const n1 = J([(await j.L.news.open('acme.kit')).notes, (await j.L.news.open('acme.notes')).notes]); fs.rmSync(path.join(work, 'CHANGELOG.md')); git(work, 'commit', '-q', '--allow-empty', '-m', `${WORD} three`); push('16.2.0'); const n2 = J((await j.L.news.open('acme.kit')).notes); await j.L.update('acme.kit'); await j.L.update('acme.notes');
ok(n1.split(WORD).length === 3 && n2.includes(WORD) && lines.length >= 5 && lines.every((l) => !l.includes(WORD)) && !J(j.stored()).includes(WORD), `the journal (${lines.length} lines: two installs, a look, three dialogs, two updates) and the record hold no word of a CHANGELOG, a release's text or a commit's title`, lines.filter((l) => l.includes(WORD)));

// THE WIRING: the switch and the held settings are asked, the vault's opening is heard
const WIRE = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8'), said = /\n  lookForUpdates: \(\) => ([^\n]+?),   \/\/ row B-44c1/.exec(WIRE), key = 'plugins.lookForUpdates';
const on_ = (held, value) => new Function('persistenceRouter', 'serverSetting', `return ${said[1]};`)({ settingsHeld: () => held }, (k) => (k === key ? value : undefined));
ok(!!said && same([on_(false, undefined), on_(false, true), on_(false, false), on_(true, true)], [true, true, false, false]) && fs.readFileSync(path.join(REPO, 'src/lib/settings-schema.js'), 'utf8').includes(`'${key}'`) && /\nvault\.onUnlock\(\(\) => pluginLoader\.news\.vaultOpened\(\)\);/.test(WIRE), 'the hub hands the look its switch (on unless it is off; settings nobody can read: no look by itself) and tells it that the vault opened', said && said[1]);

close();
report('test-plugin-news-hub');
