#!/usr/bin/env node
// test-browser-driver-stop.mjs — NOTHING IS ENDED THAT IS NOT PROVEN VIBESPACE'S OWN (row B-3f56, 主开发 r16825, lane bl-design; the third of the driver suites).
// test-browser-driver-proof asks whose a driver is before a START opens anything in it. This one asks it before an END. Two were still ended: a driver that carries no launch file (a person
// started it by hand, under that session's name), for the folder and the moment alone passed it as ours; and the one a RECORD names, when a start of an older release had joined another
// VibeSpace's driver and written its number down.
//   ① a Stop's sweep: a driver with no launch file, on a record whose start handed one out (`launchFile`), is left and named; on an older release's record the folder and the moment decide, as before
//   ② …a process table that could not be read says nothing of what it runs with: left, by those words
//   ③ a start that fails ends no such driver either; one that could hand out no file ends its own as before
//   ④ the driver a record names, with another VibeSpace's launch file: a Stop closes, asks and signals nothing of it, the record lets it go, and the next start is refused over it
//   ⑤ …or with none, or a person's own, on such a record; or one whose folder cannot be followed; what says nothing (an older record, an environment not read) leaves it to the identity,
//      as before; this data folder's own is ended, also where the folder has moved since, and where the folder its file names is gone (主开发 r17946)
//   ⑥ the ends that are no Stop: a hub start whose page does not answer, or whose proxy cannot be bound again, an update's mark, the sweep of leftover browsers
//   ⑦ a second Stop over a driver that was left, where nothing is asked anew: never «stopped» while it runs   ⑧ two ends at once hear one answer
//   ⑨ (a Stop whose own driver has ended: test-browser-driver-ended)   ⑩ the record's word (`launchFile`) goes over a refused start and over a restart of the hub
//   RED beside each, by a changed copy of the one line it stands on.
// THE RIG: scripts/lib/driver-proof-world.mjs. Run: node scripts/test-browser-driver-stop.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { driverRig } from './lib/driver-proof-world.mjs';

const { ok, report } = checker();
const DEAD = createRequire(import.meta.url)('../src/browser-attach.js').cdpUrlOf(1, '/devtools/browser/x');   // an endpoint where nothing answers
const RIG = driverRig('driver-stop', 'drvstop'), { K, ST, COPY, copyFile, at, sleep, set, lines, launched, verbs, startOf, stands, endOne, rowOf, world, copyOf, stranger } = RIG, SW = createRequire(import.meta.url)('../src/store-writer.js');
const UNREAD = () => Object.assign([], { unread: true });   // a table not read, as the product's own reader says it
const closes = (from) => verbs(from).filter((v) => v.split(' ')[0] === 'close').length;

// ── ① ② ──
console.log('— ① a Stop\'s sweep and a driver that carries no launch file');
const SESS = 'vs-bk-0000b6b6';
/** a browser of VibeSpace's own that runs, and beside it in its folder, started since, a driver under a conversation's session name; then a person's Stop */
const swept = async (Kmod, tag, { file = null, mark = true, unread = false } = {}) => {
  let rows = []; const w = await world(Kmod, tag, { daemonTable: async () => (unread ? UNREAD() : rows) }), r = await w.start(), rec = w.rec(); if (!mark) delete rec.launchFile; await sleep(30);
  const pid = stranger(), row = rowOf(pid, SESS, file === 'mine' ? w.mine : file || undefined); row.env.AGENT_BROWSER_NAMESPACE = w.sess; rows = [row];
  fs.writeFileSync(path.join(ST, `${SESS}.json`), JSON.stringify({ pid })); fs.writeFileSync(path.join(rec.socketDir, `${SESS}.sock`), '');
  await w.kk.stop(w.p.id, { why: 'user' }); const now = { ...w.rec() }; w.end();
  return { formed: r.code === 'ready' && !stands(r.launched), pid, stands: stands(pid), state: now.state, by: now.standingBy || null, said: now.lastError || '' }; };
const NO_BARE = ['bare = !cfg && rec.launchFile === true && (!!seen || !tableRead);', 'bare = false;'];
const A1 = await swept(K, 'no-file'), a1 = await swept(copyOf('no-file-is-ours', [NO_BARE]), 'no-file-red'), A2 = await swept(K, 'own-file', { file: 'mine' }), A3 = await swept(K, 'older-record', { mark: false });
ok(A1.formed && A1.stands && A1.state === 'failed' && (A1.by || {}).what === 'unproven' && A1.by.procs[0].pid === A1.pid && A1.said.includes(`pid ${A1.pid}`) && /starts every driver of this browser with a launch config, and this process names none/.test(A1.said), 'it is left running, and the row names it, for the person to end', A1);
ok(a1.formed && !a1.stands, 'RED, the release: the folder and the moment pass it, and the Stop ends it', a1);
ok(A2.formed && !A2.stands && A2.state === 'stopped' && A3.formed && !A3.stands, 'CONTROLS: one with this data folder\'s launch file is ended; so is one with none where the record is of a release that handed out no such file (the folder and the moment decide, until its next start)', { own: A2, older: A3 });
console.log('— ② the process table not read');
const B1 = await swept(K, 'unread', { unread: true }), b1 = await swept(copyOf('unread-is-ours', [['(!!seen || !tableRead)', '!!seen']]), 'unread-red', { unread: true });
ok(B1.formed && B1.stands && B1.state === 'failed' && /the process table could not be read, so what it was started with is not known/.test(B1.said) && b1.formed && !b1.stands, 'left, and said by its own words: the next Stop reads it again (RED, not read taken for ours: it is ended)', { B1, b1 });

// ── ③ ──
console.log('— ③ a start that fails, over a driver that carries no launch file');
const noFile = (w) => fs.mkdirSync(path.join(w.mine, 'a folder in its place'), { recursive: true });   // this profile's launch file cannot be written: the driver starts without one
const failed = async (Kmod, tag, file, { bare = false } = {}) => { const n0 = launched().length, w = await world(Kmod, tag, { daemonTable: async () => launched(n0).map((l) => rowOf(l.pid, w.sess, file === 'mine' ? w.mine : undefined)) });
  if (bare) noFile(w); set('open', 'fail'); const r = await w.start(), left = w.rec().openLeft || {}; w.end(); return { code: r.code, pid: r.launched, stands: stands(r.launched), what: left.what }; };
const C1 = await failed(K, 'fails'), C2 = await failed(K, 'fails-own', 'mine'), c1 = await failed(copyOf('fails-over-it', [[' || (!eph && !!row && !file && rec.launchFile === true);', ';']]), 'fails-red');
ok(C1.code === 'launch_failed' && C1.stands && C1.what === 'found' && c1.code === 'launch_failed' && !c1.stands, 'it is left, and said as found (RED: it is ended as the start\'s own)', { C1, c1 });
ok(C2.code === 'launch_failed' && !C2.stands && C2.what === 'ended', 'CONTROL: the start\'s own, with this data folder\'s launch file, is ended as before', C2);
const ALWAYS = [['if (launchFile) rec.launchFile = true; else delete rec.launchFile;', 'rec.launchFile = true;']], NEVER = copyOf('file-always-said', ALWAYS);
const C3 = await failed(K, 'fails-bare', undefined, { bare: true }), c3 = await failed(NEVER, 'fails-bare-red', undefined, { bare: true });
ok(C3.code === 'launch_failed' && !C3.stands && C3.what === 'ended' && c3.code === 'launch_failed' && c3.stands, 'a start whose launch file could not be written hands none out, and its own driver is ended (RED, the record says that one was handed out: it is left for ever)', { C3, c3 });

// ── ④ ⑤ ──
console.log('— ④ the driver a record names is another VibeSpace\'s');
/** a record as a start of an older release left it: live, and it names a driver that this VibeSpace never started (`file`: what that one runs with). Then an end of it */
const kept = async (Kmod, tag, file, { mark = true, live = true, blind = false, bare = false, why = 'user', act = null, extra = {} } = {}) => {
  let rows = []; const w = await world(Kmod, tag, { daemonTable: async () => rows, ...extra }); if (bare) noFile(w); const r = await w.start(), own = await endOne(r.launched), rec = w.rec(), pid = await w.driver(file === 'mine' ? w.mine : file);
  rec.pid = pid; rec.starttime = Number(startOf(pid)); if (!mark) delete rec.launchFile; if (!live) rec.state = 'failed';
  const from = lines('calls.log').length; at.blind = blind; let said = null;
  try { if (act) said = await act(w, rec, (x) => { rows = x; }, pid); else await w.kk.stop(w.p.id, { why }); } finally { at.blind = false; }
  const now = { ...w.rec() }, asked = closes(from), left = stands(pid), next = act || !left ? null : await w.start(), carried = w.rec().launchFile === true; w.end();
  return { formed: r.code === 'ready' && own, pid, stands: left, asked, state: now.state, names: now.pid, by: now.standingBy || null, said: now.lastError || '', next: next && { code: next.code, why: next.err && next.err.why, opened: next.opened, carried }, out: said }; };
const TAKEN = [['why = w.ours ? null : notThisOnes(rec, w);', 'why = null;']], NONE_IS_OURS = [['w.none ? NO_LAUNCH_FILE : ', '']];
const D1 = await kept(K, 'kept', copyFile), d1 = await kept(copyOf('kept-is-ours', TAKEN), 'kept-red', copyFile), D2 = await kept(K, 'kept-dead', copyFile, { live: false }), d2 = await kept(copyOf('kept-dead-is-ours', TAKEN), 'kept-dead-red', copyFile, { live: false });
ok([D1, D2].every((x) => x.formed && x.stands && x.asked === 0 && x.names === null && x.state === 'failed'), 'a person\'s Stop leaves it running: nothing is asked to close, nothing is signalled, and the record names it no more (a live record, and one that is not)', { live: D1, dead: D2 });
ok(d1.formed && !d1.stands && d2.formed && !d2.stands, 'RED, the record\'s number and start taken for the proof, as in the release: the Stop ends the other VibeSpace\'s browser driver', { live: d1, dead: d2 });
ok([D1, D2].every((x) => x.by && x.by.what === 'elsewhere' && x.by.folder === COPY && x.by.procs[0].pid === x.pid && x.said.includes(`pid ${x.pid}`) && x.said.includes('started from another VibeSpace folder') && !x.said.includes(COPY)), 'the row names the process, and the folder for the person alone: the sentence, which an agent reads too, says only that it is another\'s', [D1.by, D1.said]);
ok([D1, D2].every((x) => x.next && x.next.code === 'driver_not_ours' && x.next.why === 'elsewhere' && !x.next.opened), '…and the next start opens nothing in it: refused by name, as over any driver of another VibeSpace', [D1.next, D2.next]);
const D3 = await kept(K, 'kept-idle', copyFile, { why: 'idle' });
ok(D3.formed && D3.stands && D3.asked === 0 && D3.state === 'stopped' && D3.names === null && D3.said.includes(`pid ${D3.pid}`), 'a Stop that nobody pressed (no use for a while) leaves it too, and says what still stands', D3);

console.log('— ⑤ …or it names no launch file; and what says nothing');
const E1 = await kept(K, 'kept-none', null), e1 = await kept(copyOf('none-is-ours', NONE_IS_OURS), 'kept-none-red', null), E2 = await kept(K, 'kept-older', null, { mark: false }), E3 = await kept(K, 'kept-blind', copyFile, { blind: true }), E4 = await kept(K, 'kept-own', 'mine');
ok(E1.formed && E1.stands && E1.asked === 0 && (E1.by || {}).what === 'unproven' && E1.by.folder === undefined && /this process names none/.test(E1.said) && e1.formed && !e1.stands, 'a driver a person started by hand, that such a start had joined: left and named (RED, not asked: the Stop ends it)', { E1, e1 });
ok(E2.formed && !E2.stands && E3.formed && !E3.stands, 'an older release\'s record that hands out no file, and an environment that could not be read: the number and the start decide, as before', { older: E2, blind: E3 });
ok(E4.formed && !E4.stands && E4.asked > 0 && E4.state === 'stopped' && E4.said === '', 'CONTROL: this data folder\'s own, started in an earlier life of the hub, is asked to close and ends', E4);
const PERSONS = path.join(RIG.ROOT, 'a-person', 'my.json'), LOOP = path.join(RIG.ROOT, 'loop'); fs.symlinkSync(LOOP, LOOP); const unread = path.join(LOOP, 'browser-env', 'machine-x.json');
const E5 = await kept(K, 'kept-persons', PERSONS), e5 = await kept(copyOf('persons-is-ours', [[' : w.sure ? FILE_NOT_HERE : null', ' : null']]), 'kept-persons-red', PERSONS), E6 = await kept(K, 'kept-loop', unread), e6 = await kept(copyOf('unread-is-ours-2', [[' : w.folder ? FILE_UNREAD : ', ' : ']]), 'kept-loop-red', unread);
ok(E5.formed && E5.stands && E5.asked === 0 && (E5.by || {}).what === 'unproven' && /its launch config is not of this data folder/.test(E5.said) && e5.formed && !e5.stands, 'a driver a person started with a file of their own is left and named (RED: the Stop ends it)', { E5, e5 });
ok(E6.formed && E6.stands && E6.asked === 0 && /lies in a folder that could not be read: not proven/.test(E6.said) && e6.formed && !e6.stands, '…and one whose file lies in a data folder that cannot be followed: not proven is left, as the sweep has it (RED: ended)', { E6, e6 });
const E7 = await kept(K, 'kept-bare', null, { bare: true }), e7 = await kept(NEVER, 'kept-bare-red', null, { bare: true });
ok(E7.formed && !E7.stands && E7.state === 'stopped' && e7.formed && e7.stands, 'where the start could hand out no file, a driver that names none is the record\'s own, in every later life (RED: left for ever)', { E7, e7 });
const OLD = path.join(RIG.ROOT, 'was-here', 'data'), oldFile = path.join(OLD, 'browser-env', 'machine-x.json'); fs.mkdirSync(OLD, { recursive: true });   // (left standing, as a copied folder's original is)
const moved = (start) => async (w, rec, _t, pid) => { rec.movedFrom = { pid, start: start || rec.starttime, places: [OLD] }; await w.kk.stop(w.p.id, { why: 'user' }); };
const LINK = path.join(RIG.ROOT, 'linked'), byLink = path.join(LINK, 'data', 'browser-env', 'machine-x.json'); fs.mkdirSync(path.join(OLD, 'browser-env')); fs.symlinkSync(path.dirname(OLD), LINK);
const E8 = await kept(K, 'kept-moved', oldFile, { act: moved() }), E9 = await kept(K, 'kept-moved-other', oldFile, { act: moved(7) }), e8 = await kept(copyOf('old-place-forgotten', [['String(m.start) === String(start) ? m : null; };', 'false ? m : null; };']]), 'kept-moved-red', oldFile, { act: moved() });
ok(E8.formed && !E8.stands && E8.state === 'stopped' && e8.formed && e8.stands, 'a data folder that moved: its own driver goes on naming the old place, and what the record noted at the move ends it (RED: told as another VibeSpace\'s; who writes that note: test-hub-mark)', { E8, e8 });
ok(E9.formed && E9.stands && (E9.by || {}).what === 'elsewhere', '…for that very process alone: one with another start that names the old place is another VibeSpace\'s', E9);

const E12 = await kept(K, 'kept-moved-link', byLink, { act: moved() }), e12 = await kept(copyOf('links-not-followed', [['rec && await leadsToOldPlace(rec, pid, start, file, reads)', 'false']]), 'kept-moved-link-red', byLink, { act: moved() }), E13 = await kept(K, 'kept-moved-link-other', byLink, { act: moved(7) });
ok(E12.formed && !E12.stands && E12.state === 'stopped' && e12.formed && e12.stands && (e12.by || {}).what === 'elsewhere', '…also where its VibeSpace was started by a link to the old place: the driver names its file by that link, and the record keeps the real path (RED, the link not followed: told as another VibeSpace\'s)', { E12, e12 });
ok(E13.formed && E13.stands && (E13.by || {}).what === 'elsewhere', '…and by a link too for that very process alone', E13);

// …a move that an older release saw: it noted the old place nowhere, and that place is gone
const goneFile = path.join(RIG.ROOT, 'is-gone', 'data', 'browser-env', 'machine-x.json');
const E10 = await kept(K, 'kept-gone', goneFile), e10 = await kept(copyOf('gone-is-anothers', [['(await folderGone(folder, reads) || ', '(false || ']]), 'kept-gone-red', goneFile), E11 = await swept(K, 'beside-gone', { file: goneFile });
ok(E10.formed && !E10.stands && E10.asked > 0 && E10.state === 'stopped' && E10.said === '' && e10.formed && e10.stands && (e10.by || {}).what === 'elsewhere', 'a launch file whose data folder is not there any more names no VibeSpace that stands: the record\'s number and start decide, as in the release (RED: told as another VibeSpace\'s, and never ended)', { E10, e10 });
ok(E11.formed && E11.stands && (E11.by || {}).what === 'elsewhere', '…for the process the record names alone: one beside it with such a file is left and named', E11);

// ── ⑥ ──
console.log('— ⑥ the ends that are no Stop');
const DEAF = { pageAsk: async () => ({ list: true, pages: [{ reached: false, answered: false }] }) };   // its pages give no answer
const boots = async (w, rec) => { rec.cdpUrl = DEAD; await w.kk.adoptAll(); };
const F1 = await kept(K, 'boot', copyFile, { act: boots, extra: DEAF }), f1 = await kept(copyOf('boot-is-ours', TAKEN), 'boot-red', copyFile, { act: boots, extra: DEAF }), F2 = await kept(K, 'boot-own', 'mine', { act: boots, extra: DEAF });
ok(F1.formed && F1.stands && F1.state === 'stopped' && F1.names === null && F1.said.includes(`(pid ${F1.pid}) was left running`) && !F1.said.includes(COPY) && f1.formed && !f1.stands, 'a start of the hub whose browser does not answer: another VibeSpace\'s driver is let go, not ended, and the row says so (RED: ended)', { F1, f1 });
ok(F2.formed && !F2.stands && /its daemon was ended at the restart \(ended\)/.test(F2.said), 'CONTROL: this data folder\'s own that does not answer is ended there, as before', F2);
const marked = async (w, rec) => { rec.endAtBoot = { why: 'closed at the update', by: 'a suite' }; await w.kk.adoptAll(); };
const said = [], G1 = await kept(K, 'marked', copyFile, { act: marked, extra: { log: { ...RIG.log, warn: (l) => said.push(String(l)) } } }), g1 = await kept(copyOf('marked-is-ours', TAKEN), 'marked-red', copyFile, { act: marked });
ok(G1.formed && G1.stands && G1.names === null && G1.said.includes(`(pid ${G1.pid}) was left running`) && g1.formed && !g1.stands, 'a record that an update marked to be ended: the same (RED: ended)', { G1, g1 });
ok(said.some((l) => / closed at the update, its process left running: /.test(l) && l.includes(`pid ${G1.pid}`)) && !said.some((l) => / ended at the update/.test(l) || /daemon null/.test(l)), '…and the journal says what was done: left running, never «ended», and no process «null»', said);
const HOURS = 10 * 3600e3, leftover = async (w, rec, table, pid) => { Object.assign(rec, { state: 'stopped', stoppedBy: 'idle', endedAt: Date.now() - HOURS }); table([rowOf(pid, w.sess, w.table === undefined ? copyFile : w.table || undefined)]); const o = await w.kk.orphanCensus('a suite', Date.now() + HOURS, { force: true }); return { ended: o.ended.map((x) => x.pid), reported: o.reported.map((x) => x.pid) }; };
const H1 = await kept(K, 'leftover', copyFile, { act: leftover }), h1 = await kept(copyOf('named-is-owned', [["const rec = named && (named.launch === 'attach' || byOwnHand(named) || !notThisOnes(named, await fileSays((d.env && d.env.AGENT_BROWSER_CONFIG) || '', { rec: named, pid: d.pid, start: d.starttime, reads }))) ? named : null;", 'const rec = named;']]), 'leftover-red', copyFile, { act: leftover });
ok(H1.formed && H1.stands && H1.out.reported.includes(H1.pid) && !H1.out.ended.length && h1.formed && !h1.stands && h1.out.ended.includes(h1.pid), 'the sweep of leftover browsers reports it and ends nothing, whatever record names it (RED: a stopped record\'s number makes it a leftover of ours)', { H1, h1 });
const with_ = (file) => async (w, rec, table, pid) => { w.table = file === 'mine' ? w.mine : file; return leftover(w, rec, table, pid); };
const H2 = await kept(K, 'leftover-none', null, { act: with_(null) }), H3 = await kept(K, 'leftover-own', 'mine', { act: with_('mine') });
ok(H2.formed && H2.stands && !H2.out.ended.length && H3.formed && !H3.stands && H3.out.ended.includes(H3.pid), '…one that names no launch file is left by the same rule; CONTROL: this data folder\'s own leftover is ended', { H2, H3 });

const held = net.createServer(); await new Promise((r) => held.listen(0, '127.0.0.1', r)); const PORT = held.address().port;   // the port its launch named is another program's by now
const wrapped = async (w, rec) => { rec.cdpUrl = DEAD; rec.egress = { engine: 'an-engine', label: 'An engine', setting: 'browser.none', port: PORT }; await w.kk.adoptAll(); };
const notices = [], WRAP = () => ({ pageAsk: async () => ({ list: true, pages: [{ reached: true, answered: true }] }), userTodos: { add: (_k, x) => { notices.push(x.text); return { id: 'n' }; } } });
const P1 = await kept(K, 'proxy', copyFile, { act: wrapped, extra: WRAP() }), n1 = notices.splice(0), p1 = await kept(copyOf('proxy-is-ours', TAKEN), 'proxy-red', copyFile, { act: wrapped, extra: WRAP() }), n1r = notices.splice(0), P2 = await kept(K, 'proxy-own', 'mine', { act: wrapped, extra: WRAP() }), n2 = notices.splice(0); held.close();
ok(P1.formed && P1.stands && P1.names === null && P1.state === 'failed' && P1.said.includes(`cannot listen on its port ${PORT} again`) && P1.said.includes(`(pid ${P1.pid}) was left running`) && !n1.length && p1.formed && !p1.stands && n1r.length === 1, 'a browser behind a proxy whose port another program holds: another VibeSpace\'s driver is let go, and no notice says that it was ended (RED: ended)', { P1, n1, p1, n1r });
ok(P2.formed && !P2.stands && P2.said.includes('its daemon was ended at the restart (ended)') && n2.length === 1, 'CONTROL: this data folder\'s own is ended there, and said, as before', { P2, n2 });

// ── ⑦ ──
console.log('— ⑦ a second Stop, where the sweep asks nobody (a shared profile)');
const twice = async (Kmod, tag) => {
  const w = await world(Kmod, tag), r = await w.start(), own = await endOne(r.launched), rec = w.rec(), pid = await w.driver(copyFile); rec.pid = pid; rec.starttime = Number(startOf(pid));
  w.kk._reg().profiles.find((x) => x.id === w.p.id).sharing = 'instance';
  const look = () => ({ state: w.rec().state, by: w.rec().standingBy || null, stands: stands(pid) }), out = [];
  await w.kk.stop(w.p.id, { why: 'user' }); out.push(look()); await w.kk.stop(w.p.id, { why: 'user' }); out.push(look()); await endOne(pid); await w.kk.stop(w.p.id, { why: 'user' }); out.push(look()); w.end();
  return { formed: r.code === 'ready' && own, pid, out }; };
const J1 = await twice(K, 'twice'), j1 = await twice(copyOf('second-stop-forgets', [['const standsYet = (rec, p) => (p && ', 'const standsYet = (rec, p) => (false && '], ['const there0 = rec.standing && ownGone', 'const there0 = false && ownGone']]), 'twice-red');
ok(J1.formed && [0, 1].every((i) => J1.out[i].state === 'failed' && J1.out[i].stands && J1.out[i].by.procs[0].pid === J1.pid && J1.out[i].by.folder === COPY), 'the second press names the process that still runs, as the first did', J1);
ok(J1.out[2].state === 'stopped' && !J1.out[2].stands && J1.out[2].by === null, '…and once somebody has ended it, the next press says stopped', J1.out[2]);
ok(j1.formed && j1.out[0].state === 'failed' && j1.out[1].state === 'stopped' && j1.out[1].stands, 'RED, the release\'s sweep alone: the second press says stopped over a driver that runs', j1);

// ── ⑧ ──
console.log('— ⑧ two ends that ask at once');
const both = async (Kmod, tag) => { let got = null; await kept(Kmod, tag, copyFile, { act: async (w, rec) => { got = await Promise.all([w.kk._letGo(rec), w.kk._letGo(rec)]); } }); return got.map((x) => x && x.pid); };
const L1 = await both(K, 'both'), l1 = await both(copyOf('each-asks', [['    if (asksWhose.has(rec)) return asksWhose.get(rec);\n', '']]), 'both-red');
ok(L1[0] > 1 && L1[0] === L1[1] && l1.filter(Boolean).length === 1, 'both hear that it was let go (RED: the second hears nothing, and would close that driver\'s session)', { L1, l1 });

// ── ⑩ ──
console.log('— ⑩ the record\'s word');
const d3 = await kept(copyOf('a-refusal-forgets', [['      if (prevRec && prevRec.launchFile) rec.launchFile = true;', '      /* RED */']]), 'kept-forgets', copyFile);
ok(D1.next.carried && D2.next.carried && d3.formed && d3.next.code === 'driver_not_ours' && !d3.next.carried, 'a start that was refused leaves it on the record it writes: the next Stop asks a driver that names no file by the same rule (RED: the record reads as an older release\'s)', { D1: D1.next, D2: D2.next, d3: d3.next });
/** a start of one hub, and the Stop of the next one over the same folder: its driver has ended meanwhile, and one that names no launch file has its number on the record */
const restarted = async (Kmod, tag) => { const w1 = await world(Kmod, tag), r = await w1.start(), own = await endOne(r.launched); w1.end(); SW.storeWriter().flushSync();
  const w = await world(Kmod, tag, { again: w1 }), read = w.rec().launchFile === true, pid = await w.driver(null); Object.assign(w.rec(), { pid, starttime: Number(startOf(pid)), state: 'ready' }); await w.kk.stop(w.p.id, { why: 'user' }); const now = { ...w.rec() }; w.end();
  return { formed: r.code === 'ready' && own && w.kk !== w1.kk, read, stands: stands(pid), state: now.state, said: now.lastError || '' }; };
const R1 = await restarted(K, 'restarted'), r1 = await restarted(copyOf('never-said', [['if (launchFile) rec.launchFile = true; else delete rec.launchFile;', '']]), 'restarted-red');
ok(R1.formed && R1.read && R1.stands && R1.state === 'failed' && /this process names none/.test(R1.said) && r1.formed && !r1.read && !r1.stands, 'the next hub over that folder reads it back, and its Stop leaves such a driver (RED, the word never written: ended by its number)', { R1, r1 });

await RIG.finish(ok, 20);
report();
