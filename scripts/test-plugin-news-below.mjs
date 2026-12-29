#!/usr/bin/env node
// test-plugin-news-below — row B-5e72 (lane bl-accounts, 主开发 r19358 / r19390): A VERSION THAT CANNOT BE USED HERE HIDES NO GOOD ONE UNDER IT. One that was refused, that
// needs a newer VibeSpace, that has no kernel for this computer, whose file does not come: the row, the dialog and an Update go on to the next one, and say why not
// the higher one. What is read again, by whom and how much of it. The stage is test-plugin-news's.
// FAST, in process. Run: node scripts/test-plugin-news-below.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { stage } from './fixtures/plugin-news-stage.mjs';

const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), WHAT = 'manifests/:id/whats-new';
const { root, git, pack, vsp, vsps, gh, create, copyOf, bare, written, asked, world, KIT, NOTES, app, ask, lost, close } = stage('plugin-news-below');

// A VERSION THAT CANNOT BE USED HERE HIDES NO GOOD ONE UNDER IT (B-5e72): the next one below is offered, and the row says why not the higher one
const ENGINE = { server: true, contributes: { routes: true, browserEngine: true } };   // (a browser engine; its kernel.json: for one kind of computer, or a text)
/** versions that are tagged, each [version, what its manifest says more, its kernel.json] · the commit of one */
const files = (more, kernel) => ({ ...(kernel === null ? {} : { 'kernel.json': /^\w+-\w+$/.test(kernel) ? J({ schemaVersion: 1, platforms: { [kernel]: {} } }) : kernel }), ...(more.contributes ? { 'server.js': '//' } : {}) });
const tags = (...l) => written({}, ...l.map(([version, more = {}, kernel = null]) => [version, more, files(more, kernel)])), shaOf = (version) => git(bare, 'for-each-ref', '--format=%(objectname)', 'refs/tags/v' + version);
const KIT_AT = (version) => ({ ...KIT, ref: 'v' + version }), HALF = { server: true }, NEEDS = { engines: { vibespace: '9.0.0' } }, says = (r) => [r.state, r.version || null, r.over || null];   // (HALF names a server.js that the package lacks)
tags(['20.0.0'], ['20.1.0'], ['20.2.0', HALF], ['20.3.0', NEEDS]); const sha3 = shaOf('20.3.0'), OVER3 = { version: '20.3.0', needs: '9.0.0' };
const l0 = await world(create, { install: [KIT_AT('20.0.0')] }); asked(); await l0.look(); const l1 = l0.row('acme.kit'), la = asked(); await l0.look(); const lb = asked();
const alone = await world(copyOf('the-highest-alone', ['const all = await offers(have), before =', 'const all = (await offers(have)).slice(0, 1), before =']), { install: [KIT_AT('20.0.0')] }); await alone.look(); asked();
ok(same(says(l1), ['new', '20.1.0', OVER3]) && la === 'ls-remote fetch fetch fetch' && lb === 'ls-remote' && same(says(alone.row('acme.kit')), ['needs', '20.3.0', null]), 'of three versions above the installed one the highest needs a newer VibeSpace, the next lacks a file: the good one under them is told, with why not the highest; each is read once (RED CONTROL, the highest alone: the good one is told to nobody)', { l1, la, lb, alone: alone.row('acme.kit') });
const ld = await l0.L.news.open('acme.kit'), lp = await lost(l0.L, { expect: ld.print }), lr = l0.L.installRecord('acme.kit').ref; await l0.look(); const l2 = l0.row('acme.kit');
const lx = await world(copyOf('takes-the-highest', ['(f && all.find((x) => x.key === f.key)) || all.find((x) => !l.some((p) => p.mark === x.mark)) || all[0]', 'all[0]']), { install: [KIT_AT('20.0.0')] }); await lx.look(); const lxd = await lx.L.news.open('acme.kit'), lxp = await lost(lx.L, { expect: lxd.print });
ok(ld.version === '20.1.0' && ld.state === 'new' && ld.tooOld === false && ld.bar === null && same(ld.over, OVER3) && same(lp, { version: '20.1.0', unsaved: false }) && lr === 'v20.1.0' && same(says(l2), ['needs', '20.3.0', null]), '…the dialog shows that one and says the same of the highest, its press installs exactly it; with nothing good above it any more the row says what the highest needs', { ld: [ld.version, ld.over, ld.bar], lp, lr, l2 });
ok(lxd.version === '20.1.0' && lxp.kept === true && !lxp.version, 'RED CONTROL (an Update that takes the highest): the dialog\'s press is refused', { lxd: lxd.version, lxp });
const l3 = await world(create, { install: [KIT_AT('20.0.0')] }); await l3.look(); const sk3 = l3.L.news.skip('acme.kit', l3.row('acme.kit').key), l3s = says(l3.row('acme.kit')); l3.L.shutdown(); asked();
const l4 = await world(create, { dir: l3.dir, hostVersion: '9.1.0' }), l4a = says(l4.row('acme.kit')), l4b = asked(); await l4.look(); const l4c = says(l4.row('acme.kit')), l4d = asked();
ok(sk3 === 'ok' && same(l3s, ['skipped', '20.1.0', OVER3]) && same(l4a, ['new', '20.3.0', null]) && l4b === '' && same(l4c, l4a) && l4d === 'ls-remote', 'the lower one is skipped; then VibeSpace is new enough: the highest is offered at once, and is not read again', { sk3, l3s, l4a, l4b, l4c, l4d });
// …a record that the VibeSpace before this rule wrote: the highest one stands in it as found
const l5 = await world(create, { install: [KIT_AT('20.0.0')] }); await l5.look(); const have5 = l5.stored().by['acme.kit'].have; l5.L.shutdown(); const reg5 = path.join(l5.dir, 'data/plugin-registry.json'), doc5 = JSON.parse(fs.readFileSync(reg5, 'utf8'));
doc5.news.by['acme.kit'] = { have: have5, at: 1, found: { key: sha3, id: 'x', version: '20.3.0', needs: '9.0.0', ref: 'v20.3.0' } }; fs.writeFileSync(reg5, J(doc5)); const l6 = await world(create, { dir: l5.dir }), l6a = says(l6.row('acme.kit')); asked(); await l6.look(); const l6b = asked();
ok(same(l6a, ['needs', '20.3.0', null]) && l6b === 'ls-remote fetch fetch fetch' && same(says(l6.row('acme.kit')), ['new', '20.1.0', OVER3]), 'a record from before this rule is read as it was meant; the next look judges its package as any other, and goes on below it', { l6a, l6b, row: l6.row('acme.kit') });

// …a release: its file is no archive
const torn = (version) => { const r = vsp('acme.notes', version); fs.writeFileSync(path.join(root, `acme.notes-${version}.vsp`), 'x'.repeat(r.assets[0].size)); return r; };
gh.list = [vsp('acme.notes', '22.0.0')]; const q = await world(create, { install: [NOTES] }); gh.list = [torn('22.2.0'), vsp('acme.notes', '22.1.0'), ...gh.list]; gh.asked.length = 0; await q.look(); const q1 = q.row('acme.notes'), qa = gh.asked.join(' '); gh.asked.length = 0; await q.look(); const qb = gh.asked.join(' ');
const q2 = (await q.L.update('acme.notes')).plugin.version; await q.look(); const q3 = q.row('acme.notes'), q4 = await q.L.update('acme.notes').then(() => null, (e) => [e.payload.code, e.payload.kept]);
ok(same(says(q1).slice(0, 2), ['new', '22.1.0']) && q1.over.version === '22.2.0' && q1.over.code === 'plugin_tree_rejected' && qa === '?per_page=30 /tags/v22.2.0 asset /tags/v22.1.0 asset' && qb === '?per_page=30' && q2 === '22.1.0', 'a release whose file is no archive: the one under it is told and taken, neither is fetched again', { q1, qa, qb, q2 });
ok(q3.state === null && q3.code === 'plugin_tree_rejected' && q3.over.version === '22.2.0' && same(q4, ['plugin_tree_rejected', true]), '…and with nothing good above the installed one: the row names the version and why; an Update says the same, and what is installed stays', { q3, q4 });

// …a kernel for another kind of computer
const bars = { kernelBar: async (id, doc) => (!doc.platforms ? { code: 'browser_engine_protocol', why: 'another form' } : doc.platforms['linux-x64'] ? null : { code: 'build_platform_unsupported', why: 'for other computers' }) }, BAR = { code: 'build_platform_unsupported', why: 'for other computers' };
tags(['23.0.0', ENGINE, 'linux-x64'], ['23.1.0', ENGINE, 'linux-x64'], ['23.2.0', ENGINE, 'linux-arm64']); const shaArm = shaOf('23.2.0');
const kernelOn = async (make, at) => { const x = await world(make, { install: [KIT_AT(at)], more: bars }); await x.look(); return { row: x.row('acme.kit'), d: await x.L.news.open('acme.kit') }; };
const k0 = await kernelOn(create, '23.0.0'), k1 = await kernelOn(create, '23.1.0'), kr = await kernelOn(copyOf('any-kernel', ['const k = await kernelBar(id, pkg.kernel)', 'const k = null']), '23.0.0');
ok(same(says(k0.row), ['new', '23.1.0', { version: '23.2.0', ...BAR }]) && k0.d.version === '23.1.0' && k0.d.over.version === '23.2.0' && kr.row.version === '23.2.0', 'a version without a kernel for this kind of computer: the one under it is offered (RED CONTROL, the kernel not asked: a version that cannot run here)', { row: k0.row, d: [k0.d.version, k0.d.over], kr: kr.row });
ok(same([k1.row.state, k1.row.code, k1.row.over.version], [null, BAR.code, '23.2.0']) && k1.d.version === '23.2.0' && same(k1.d.bar, BAR) && !k1.d.over, '…with none under it: the row and the dialog say why, and nothing is offered', { row: k1.row, d: [k1.d.version, k1.d.bar] });

// …what a VibeSpace before this rule had found was never asked for its kernel
const e0 = await world(create, { install: [KIT_AT('23.0.0')], more: bars }); await e0.look(); e0.L.shutdown(); const regE = path.join(e0.dir, 'data/plugin-registry.json'), docE = JSON.parse(fs.readFileSync(regE, 'utf8')), wasE = docE.news.by['acme.kit'];
docE.news.by['acme.kit'] = { have: wasE.have, at: 1, found: { key: shaArm, id: 'x', version: '23.2.0', needs: null, ref: 'v23.2.0' } }; fs.writeFileSync(regE, J(docE)); const e1 = await world(create, { dir: e0.dir, more: bars }), e1a = says(e1.row('acme.kit')); await e1.look();
ok(same(e1a, ['new', '23.2.0', null]) && same(says(e1.row('acme.kit')), ['new', '23.1.0', { version: '23.2.0', ...BAR }]), 'a version that was found before this rule is judged anew, once: it has no kernel for this computer, and the one under it is told', { e1a, row: e1.row('acme.kit') });

// …and what one look reads of a plugin is bounded: the next one goes on from there
/** releases of one number, the highest first: x.0 and x.1 are good, each one above them lacks a file · how many files were fetched since the last time */
const HALVES = (major, to) => vsps('acme.notes', ...Array.from({ length: to + 1 }, (_, n) => [`${major}.${to - n}.0`, to - n > 1 ? HALF : {}])), got = () => { const n = gh.asked.filter((x) => x === 'asset').length; gh.asked.length = 0; return n; };
const R24 = HALVES(24, 11); gh.list = R24.slice(-1); const m0 = await world(create, { install: [NOTES] }); gh.list = R24.slice(-7); got(); await m0.look(); const m1 = m0.row('acme.notes'), ma = got(); await m0.look(); const m2 = m0.row('acme.notes'), mb = got();
ok(m1.state === null && m1.over.version === '24.6.0' && ma === 4 && same(says(m2).slice(0, 2), ['new', '24.1.0']) && m2.over.version === '24.6.0' && mb === 2, 'five refused ones above a good one: four packages a look, and the next look comes to the good one', { m1, ma, m2, mb });
gh.list = R24;
await m0.look(); const m3 = m0.row('acme.notes'), md = await m0.L.news.open('acme.notes'), mu = await lost(m0.L, { expect: md.print }, 'acme.notes');
ok(same(says(m3).slice(0, 2), ['new', '24.1.0']) && m3.over.version === '24.11.0' && md.version === '24.1.0' && mu.version === '24.1.0', '…and five more above it: what the earlier look found still stands, and the dialog and its press come to it', { m3, md: [md.version, md.over], mu });

// …five refused ones under a VibeSpace that is updated between any two looks: what nobody has read comes before what another VibeSpace judged
const R25 = HALVES(25, 6), daily = async (make) => { const l = []; gh.list = R25.slice(-1); let x = await world(make, { install: [NOTES] }); gh.list = R25; for (const v of ['2.369.501', '2.369.502', '2.369.503']) { await x.look(); l.push(x.row('acme.notes').version || null); x.L.shutdown(); x = await world(make, { dir: x.dir, hostVersion: v }); } return l; };
const u1 = await daily(create), u2 = await daily(copyOf('judged-anew-first', ['      if (known && !good) {', '      if (known && !good && stands(known)) {']));
ok(same(u1, [null, '25.1.0', '25.1.0']) && same(u2, [null, null, null]), 'a VibeSpace that is updated each day comes to the good one under five refused ones at the second look (RED CONTROL, the refused ones judged anew first: never)', { u1, u2 });

// …a file of that name in a plugin that is no browser engine is its own; and a kernel.json that does not read
tags(['26.0.0'], ['26.1.0', {}, '{"argv": ["python3"]}']); const own26 = await kernelOn(create, '26.0.0'); tags(['27.0.0', ENGINE, 'linux-x64'], ['27.1.0', ENGINE, '{ torn']); const torn27 = await kernelOn(create, '27.0.0');
ok(same(says(own26.row), ['new', '26.1.0', null]) && torn27.row.state === null && torn27.row.code === 'browser_engine_protocol' && torn27.row.over.version === '27.1.0', 'a plugin that is no browser engine may hold a kernel.json of its own; an engine whose kernel.json does not read is passed over', { own26: own26.row, torn27: torn27.row });

// …every version refused: the dialog names the highest and says why, and fetches nothing it has read already; a branch named like a version is no version
tags(['28.0.0'], ['28.1.0', HALF]); const r8 = await world(create, { install: [KIT_AT('28.0.0')], app }); asked(); const d8 = await ask(WHAT), a8 = asked(), d9 = await ask(WHAT), a9 = asked();
ok(d8.status === 400 && d8.body.code === 'plugin_tree_rejected' && d8.body.over.version === '28.1.0' && same(d9.body, d8.body) && a8 === 'ls-remote fetch' && a9 === 'ls-remote', 'nothing above the installed one can be used: the dialog is told which version and why, and asked again it fetches nothing', { d8, a8, a9 });
const LIKE = { on: 'release-29.0', tag: false }; written(LIKE, ['29.0.0']); const b0 = await world(create, { install: [{ ...KIT, ref: 'release-29.0' }] }); written(LIKE, ['29.1.0', HALF]); await b0.look(); const b1 = b0.row('acme.kit');
ok(b1.state === null && b1.code === 'plugin_tree_rejected' && !b1.over, 'a branch that is named like a version and holds a broken package: no version is made up for it', b1);

// …a kernel in a form that this VibeSpace does not know, in a package for a newer one: said as that, fetched once, and judged by the newer one
tags(['30.0.0', ENGINE, 'linux-x64'], ['30.1.0', { ...ENGINE, ...NEEDS }, '{"schemaVersion": 9}']); const f30 = await world(create, { install: [KIT_AT('30.0.0')], more: bars }); asked(); await f30.look(); const f30a = asked(), f30r = f30.row('acme.kit'); await f30.look(); const f30b = asked(); f30.L.shutdown();
const g30 = await world(create, { dir: f30.dir, hostVersion: '9.1.0', more: bars }), g30a = g30.row('acme.kit').state; await g30.look(); const g30b = asked(), g30r = g30.row('acme.kit');
ok(same(says(f30r), ['needs', '30.1.0', null]) && f30a === 'ls-remote fetch' && f30b === 'ls-remote' && g30a === null && g30b === 'ls-remote fetch' && g30r.over.code === 'browser_engine_protocol', 'a new kernel form in a package for a newer VibeSpace: «needs», fetched once; the newer one judges it before it offers it', { f30r, f30a, f30b, g30a, g30b, g30r });

// …a kernel that could not be judged at the look: the dialog reads that version again, passes it over, and offers the one under it
tags(['34.0.0', ENGINE, 'linux-x64'], ['34.1.0', ENGINE, 'linux-x64'], ['34.2.0', ENGINE, 'linux-arm64']);
const lateKnown = async (make) => { let deaf = true; const x = await world(make, { install: [KIT_AT('34.0.0')], more: { kernelBar: async (...a) => { if (deaf) throw new Error('not now'); return bars.kernelBar(...a); } } }); await x.look(); const at = says(x.row('acme.kit')); deaf = false; const d = await x.L.news.open('acme.kit'); return { at, d: [d.version, (d.bar || {}).code || null], row: says(x.row('acme.kit')) }; };
const y1 = await lateKnown(create), y2 = await lateKnown(copyOf('as-the-look-found-it', ['if (good && !open) {', 'if (good) {'])), OVER34 = { version: '34.2.0', ...BAR };
ok(same(y1, { at: ['new', '34.2.0', null], d: ['34.1.0', null], row: ['new', '34.1.0', OVER34] }) && same(y2.d, ['34.2.0', BAR.code]), 'a version that the look offered and that the dialog finds to be of no use here: the dialog and the row offer the one under it (RED CONTROL, the look\'s own answer kept: the dialog shows one that cannot be installed)', { y1, y2 });

// …a manifest that holds what this VibeSpace does not know, and names a newer one: that one may know it; it is no broken package
tags(['35.0.0'], ['35.1.0']); const i0 = await world(create, { install: [KIT_AT('35.0.0')] }), ir = await world(copyOf('no-valid-plugin', ['(e && e.of && e.of.id === id && tooNew(e.of) ? e.of : null)', 'null']), { install: [KIT_AT('35.0.0')] }), ib = await world(create, { install: [KIT], app }), LATER = { ...NEEDS, client: 'hologram' };
tags(['35.2.0', LATER]); asked(); await i0.look(); const i1 = says(i0.row('acme.kit')), ia = asked(); await i0.look(); const i2 = asked(); await ir.look(); const i3 = ir.row('acme.kit').over.code; await ib.look(); const i4 = says(ib.row('acme.kit')), i5 = await ask(WHAT); i0.L.shutdown(); asked();
const i6 = await world(create, { dir: i0.dir, hostVersion: '9.1.0' }), i7 = says(i6.row('acme.kit')); await i6.look(); const i8 = asked(), i9 = i6.row('acme.kit').over;
ok(same(i1, ['new', '35.1.0', { version: '35.2.0', needs: '9.0.0' }]) && ia === 'ls-remote fetch fetch' && i2 === 'ls-remote' && i3 === 'plugin_tree_rejected', 'a higher package whose manifest holds what a newer VibeSpace knows, and which names that one: told as needing it, and read once (RED CONTROL: told as no valid plugin)', { i1, ia, i2, i3 });
ok(same(i4, ['needs', '35.2.0', null]) && i5.status === 400 && same(i5.body.over, { version: '35.2.0', needs: '9.0.0' }) && !i5.body.again, '…on a branch the row says the same, and so does the dialog', { i4, i5 });
ok(same(i7, ['new', '35.1.0', null]) && i8 === 'ls-remote fetch' && i9.code === 'plugin_tree_rejected', '…and the newer VibeSpace judges it anew before it offers it', { i7, i8, i9 });
const folder = pack(path.join(root, 'folder-b'), 'acme.folder', '1.0.0'), j0 = await world(create, { install: [{ source: 'path', value: folder }], app }); pack(folder, 'acme.folder', '3.0.0', LATER); await j0.look(); const j1 = says(j0.row('acme.folder')), j2 = await ask(WHAT, {}, 'acme.folder');
ok(same(j1, ['needs', '3.0.0', null]) && same(j2.body.over, { version: '3.0.0', needs: '9.0.0' }), '…of a folder too', { j1, j2 });

// …one that was refused is to be judged anew and does not come: what was found beside it is told all the same
const notCome = async (make) => {
  gh.list = [vsp('acme.notes', '31.0.0')]; const x = await world(make, { install: [NOTES] }); gh.list = [torn('31.2.0'), ...gh.list]; await x.look(); x.L.shutdown(); gh.list.splice(1, 0, vsp('acme.notes', '31.1.0')); fs.rmSync(path.join(root, 'acme.notes-31.2.0.vsp'));
  const y = await world(make, { dir: x.dir, hostVersion: '2.369.777' }); await y.look(); const r = y.row('acme.notes'); return [r.state, r.version || null, (r.over || {}).version || null];
};
const c1_ = await notCome(create), c2_ = await notCome(copyOf('all-or-nothing', ['return null; });\n      if (r && r.no)', 'throw e; });\n      if (r && r.no)']));
ok(same(c1_, ['new', '31.1.0', '31.2.0']) && c2_[0] === null, 'a refused one that is to be judged anew does not come: the good one under it is told (RED CONTROL, the look fails with it: told to nobody)', { c1_, c2_ });
// …two whose files did not come: they are asked for again in turn, so the one that comes by now is not hidden behind the one that never does
const inTurn = async (make) => {
  gh.list = [vsp('acme.notes', '33.0.0')]; const x = await world(make, { install: [NOTES] }), lo = vsp('acme.notes', '33.1.0'), hi = vsp('acme.notes', '33.2.0'); for (const r of [lo, hi]) r.assets[0].size += 1; gh.list = [hi, lo, ...gh.list];
  await x.look(); await x.look(); lo.assets[0].size -= 1; await x.look(); await x.look(); return x.row('acme.notes').version || null;
};
const w1_ = await inTurn(create), w2_ = await inTurn(copyOf('the-highest-each-time', ['((p.tried || 0) < (a.tried || 0) ? p : a)', '(a)']));
ok(w1_ === '33.1.0' && w2_ === null, 'two files that did not come are asked for again in turn (RED CONTROL, the highest each time: the lower one is never asked for)', { w1_, w2_ });
// …another file under the tag that was found: it is another package
gh.list = [vsp('acme.notes', '32.0.0')]; const t0_ = await world(create, { install: [NOTES] }), was32 = vsp('acme.notes', '32.1.0'); gh.list = [was32, ...gh.list]; await t0_.look(); const t1_ = t0_.row('acme.notes').state, t2_ = torn('32.1.0'); Object.assign(was32.assets[0], t2_.assets[0], { updated_at: '2026-12-29T00:00:00Z' }); await t0_.look(); const t3_ = t0_.row('acme.notes');
ok(t1_ === 'new' && t3_.state === null && t3_.over.version === '32.1.0', 'another file under the tag that was found, and it is broken: it is offered no more', { t1_, t3_ });

// …a release whose file is not given: passed over for now, and asked for again
gh.list = [vsp('acme.notes', '29.0.0')]; const g0 = await world(create, { install: [NOTES] }), cut29 = vsp('acme.notes', '29.2.0'); cut29.assets[0].size += 1; gh.list = [cut29, vsp('acme.notes', '29.1.0'), ...gh.list]; await g0.look(); const g1 = g0.row('acme.notes'); cut29.assets[0].size -= 1; await g0.look(); const g2 = g0.row('acme.notes');
ok(same(says(g1).slice(0, 2), ['new', '29.1.0']) && g1.over.code === 'plugin_file_missed' && same(says(g2), ['new', '29.2.0', null]), 'a file that is not the one that was released: the version under it is offered meanwhile, and this one as soon as its file comes', { g1, g2 });

close();
report('test-plugin-news-below');
