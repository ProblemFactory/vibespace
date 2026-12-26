#!/usr/bin/env node
// test-browser-driver-proof.mjs — A START OPENS NOTHING IN A DRIVER THAT IS NOT PROVEN VIBESPACE'S OWN (row B-5a6d, 主开发 r16284, lane bl-design).
// The browser driver joins whatever answers in its session's folder, and that folder is named by the profile's id: a driver a person started under that name,
// or one that a copy of the data folder started, answers a start of ours. The release opened in it, and its record named it: a Stop then ended it.
// THE RIG: scripts/lib/driver-proof-world.mjs, the real keeper over a stand-in driver that answers in this process; ③ asks it as a program and reads what a process runs with by the
// product's own children. The other half is test-browser-driver-number: a session that names a number, and no driver behind it (⑪ ⑬ ⑭).
//   ① a person's own driver, no launch file: refused by name before anything is opened, and left running; the row and the agent are told
//   ② a driver of a COPY of this data folder: refused as another VibeSpace's; which folder is told to the person alone
//   ③ VibeSpace's own older driver, its record no longer live: proven by its launch file, joined as before
//   ④ …or by the identity the record kept: its number AND its start, and never over a launch file of another folder
//   ⑤ one that came there while the start was on its way, or gave no word before it: refused after the open, which is said; the record never names it
//   ⑥ its process ended since: the row names it no more, and the next start comes up
//   ⑦ what it runs with could not be read: refused, not taken; the next start reads it again
//   ⑧ a start that fails ends no driver of another data folder, though it stands in the folder and is younger than the open
//   ⑨ the common start: one look, nothing asked, nothing read
//   ⑩ the words, in three languages, and the status
//   ⑫ this life's own launch; this data folder reached by another path; the open's moment not read: VibeSpace's own is joined
//   RED beside each, by a changed copy of the one line it stands on.
// Run: node scripts/test-browser-driver-proof.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { driverRig } from './lib/driver-proof-world.mjs';
import { socketPlaces } from './lib/keeper-record-ends.mjs';

const require = createRequire(import.meta.url);
const HMKE = require('../src/server/hub-mark-env.js'), HM = require('../src/browser-human.js'), BF = require('../src/browser-facts.js');
const PM = await import('../src/lib/browser-panel-model.js');
const { ok, report } = checker();
const RIG = driverRig('driver-proof', 'drvproof'), { K, LIMITS, log, REPO, ROOT, HOME, ST, PATH_ENV, COPY, copyFile, at, until, set, lines, launched, startOf, stands, endOne, readHere, rowOf, dataOf, world, copyOf, short } = RIG;
const LOOK = ['if (stood && !stood.ours) throw notOurs(stood);', '/* RED: what answers there already is not judged */'], AFTER = ['if (!w.ours && (openAtN != null || w.sure)) throw notOurs({ pid: info.pid,', 'if (false) throw notOurs({ pid: info.pid,'];
const FILE = ["    if (says.here === true) return { ours: true, folder: null };\n", '    /* RED: the launch file is no proof */\n'];
const release = copyOf('release', [LOOK, AFTER]);   // both looks out: the release's start
// ── ① ──
console.log('— ① a driver a person started under that name');
const alone = async (Kmod, tag, file, { stops = Kmod !== K } = {}) => {   // stops: a red's Stop, whose end of that driver is read
  const w = await world(Kmod, tag), pid = await w.driver(file === 'copy' ? copyFile : file || null), r = await w.start(), page = w.page(), rec = { ...w.rec() };
  let stop = null; if (stops) { try { await w.kk.stop(w.p.id, { why: 'user' }); } catch { /* read below */ } stop = Kmod === K ? !stands(pid) : await until(() => !stands(pid), 3000); } const out = { w, pid, r, page, rec, stop, stands: stands(pid) }; if (Kmod !== K) w.end(); return out; };
const A1 = await alone(K, 'person'), a1 = await alone(release, 'person-red');
ok(A1.r.code === 'driver_not_ours' && A1.r.err.holderPid === A1.pid && A1.r.err.why === 'unproven' && !A1.r.opened && A1.stands, 'refused by its name and its process number before anything is opened, and that driver is left running', { ...short(A1.r), stands: A1.stands });
ok(a1.r.code === 'ready' && a1.r.opened && a1.r.pid === a1.pid && a1.stop === true, 'RED, the release: it opens in it, the record names it as its own, and the person\'s Stop ends the stranger', { ...short(a1.r), ended: a1.stop });
ok(A1.rec.state === 'failed' && A1.rec.pid === null && !A1.rec.openUnresolved && A1.page.openLeft.what === 'stranger' && A1.page.openLeft.pid === A1.pid && A1.rec.lastError === A1.r.err.message.replace(` (pid ${A1.pid})`, '') && A1.r.err.message.includes(`(pid ${A1.pid})`) && /cannot prove it started.*Nothing was opened\. /.test(A1.r.err.message) && A1.r.err.opened === undefined, 'the record says failed and names no driver of its own; the row has the process to end, an agent reads its number in the error, and never in the record\'s sentence, which is read long after', { state: A1.rec.state, left: A1.page.openLeft, said: A1.rec.lastError });

// ── ② ──
console.log('— ② a driver of a copy of this data folder');
const A2 = await alone(K, 'copy', 'copy'), agentSees = (kk, id) => { const v = (((kk.statusFor('bk-0000a5a5') || {}).leases || []).find((l) => l.profileId === id) || {}).browser || null; return v; };
ok(A2.r.code === 'driver_not_ours' && A2.r.err.why === 'elsewhere' && !A2.r.opened && A2.stands && (A2.page.openLeft || {}).folder === COPY && /another VibeSpace folder/.test(A2.r.err.message) && !A2.r.err.message.includes(COPY), 'refused as another VibeSpace folder\'s, and left running; the row names that folder, the error an agent reads does not', { ...short(A2.r), left: A2.page.openLeft, said: A2.r.err && A2.r.err.message });
const anyFile = await alone(copyOf('any-file', [['    if (says.here === true) return { ours: true', '    if (file) return { ours: true']]), 'copy-red', 'copy', { stops: false });
ok(anyFile.r.code === 'ready' && anyFile.r.pid === anyFile.pid, 'RED, any launch file taken for a proof: the start opens in the other VibeSpace\'s browser', short(anyFile.r));
const byHand = path.join(ROOT, 'by-hand', 'mine.json'), A5 = await alone(K, 'by-hand', byHand, { stops: true }), a5 = await alone(copyOf('any-other', [['elsewhere: here === false && !!folder', 'elsewhere: here === false && !!file']]), 'by-hand-red', byHand, { stops: false });
A5.w.end();
ok(A5.stop === false && A5.r.code === 'driver_not_ours' && A5.r.err.why === 'unproven' && !A5.r.opened && A5.stands && A5.page.openLeft.folder === undefined && /cannot prove it started/.test(A5.r.err.message) && a5.r.err.why === 'elsewhere', 'a launch file of a person\'s own, in no VibeSpace folder: refused as not proven, and a person\'s Stop of the row that leaves ends nothing (RED, any file that is not ours: a person is sent to a VibeSpace that does not exist)', { ...short(A5.r), ended: A5.stop, why: A5.r.err && A5.r.err.why, red: a5.r.err && a5.r.err.why });
{ const views = (Kmod, tag) => { const D = dataOf(tag), id = 'bp-0000a5a5', key = 'bk-0000a5a5'; fs.mkdirSync(D, { recursive: true });   // the agent's view of such a record, by the call it makes
    const rows = { version: 1, profiles: [{ id, label: 'Work', provider: 'chromium', dir: path.join(D, 'p'), createdAt: 1, owner: { kind: 'instance', id: null } }], browsers: { [id]: { profileId: id, ns: `vs-${id}`, pid: null, starttime: null, state: 'failed', endedAt: 1, lastError: 'was not started', openLeft: { what: 'stranger', kind: 'named', pid: process.pid, starttime: startOf(process.pid), folder: COPY, at: 1 } } }, leases: [{ profileId: id, browserKey: key, sessionId: 's', attachedAt: 1, lastUsedAt: 1 }] };
    fs.writeFileSync(path.join(D, 'browser-profiles.json'), JSON.stringify(rows));
    const kk = Kmod.create({ ...socketPlaces(), dataDir: D, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => true, getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([key]), limits: LIMITS, log, now: () => Date.now(), tickMs: 3600e3, install: false });
    const page = (kk.list().browsers || {})[id] || {}, agent = agentSees(kk, id); kk.shutdown(); return { page: (page.openLeft || {}).folder || null, agent: agent ? JSON.stringify(agent).includes(COPY) : 'no lease' }; };
  const v = views(K, 'view'), vr = views(copyOf('told', [['    if (rest.openLeft && rest.openLeft.folder) rest.openLeft', '    if (false) rest.openLeft']]), 'view-red');
  ok(v.page === COPY && v.agent === false && vr.agent === true, 'the other folder\'s place reaches the page and no agent (RED: an agent is handed it)', { v, vr }); }

// ── ③ ──
console.log('— ③ VibeSpace\'s own older driver, its record no longer live');
const own = async (Kmod, tag, real = false) => { const w = await world(Kmod, tag, real ? { runtime: undefined } : {}), pid = await w.driver(w.mine); if (real) HMKE.setRunImpl(null); let r; try { r = await w.start(); } finally { HMKE.setRunImpl(readHere); } w.end(); return { r, pid }; };
const A3 = await own(K, 'own', true), a3 = await own(copyOf('no-file', [FILE]), 'own-red');
ok(A3.r.code === 'ready' && A3.r.pid === A3.pid && A3.r.launched === null, 'its launch file is this data folder\'s: it is joined, as before (the driver asked and the process read by the product\'s own children)', short(A3.r));
ok(a3.r.code === 'driver_not_ours', 'RED, the launch file no proof (its age alone would say the same): VibeSpace refuses its own older driver', short(a3.r));

// ── ④ ──
console.log('— ④ by the identity its record kept');
const kept = async (tag, { file = null, start = null, foreign = false, Kmod = K } = {}) => { const w = await world(Kmod, tag), pid = await w.driver(file); w.kk._reg().browsers[w.p.id] = { profileId: w.p.id, ns: w.sess, pid, starttime: start || Number(startOf(pid)), socketDir: null, state: 'stopped', ...(foreign ? { foreign: 'path' } : {}) }; const r = await w.start(); w.end(); return { r, pid }; };
const B1 = await kept('kept'), B2 = await kept('kept-other-start', { start: 7 }), B3 = await kept('kept-copied', { file: copyFile }), B4 = await kept('kept-foreign', { foreign: true });
ok(B1.r.code === 'ready' && B1.r.pid === B1.pid, 'a driver that carries no launch file, and is the very process the record kept: joined', short(B1.r));
ok([B2, B3, B4].every((x) => x.r.code === 'driver_not_ours' && !x.r.opened) && B3.r.err.why === 'elsewhere', 'the same number with another start; a record copied with the folder, whose driver runs with the ORIGINAL\'s file; a record not proven this VibeSpace\'s: refused', [B2, B3, B4].map((x) => short(x.r)));
const noId = await kept('kept-red', { Kmod: copyOf('no-identity', [['    if (says.here === null && prevRec', '    if (false && prevRec']]) }), first = await kept('kept-red2', { file: copyFile, Kmod: copyOf('identity-first', [['    if (says.here === null && prevRec', '    if (prevRec']]) });
ok(noId.r.code === 'driver_not_ours' && first.r.code === 'ready' && first.r.pid === first.pid, 'RED, the identity no proof: the record\'s own driver is refused; RED, the identity over the launch file: a copied record takes the original\'s driver', { noId: short(noId.r), first: short(first.r) });

// ── ⑤ ──
console.log('— ⑤ one that came there while the start was on its way');
const meanwhile = async (Kmod, tag, file = null, { quiet = false } = {}) => { const w = await world(Kmod, tag), pid = await w.driver(file === 'mine' ? w.mine : file, { later: !quiet }); if (quiet) set('quiet', 1); const r = await w.start(), rec = { ...w.rec() }; if (Kmod === K && !quiet && !file) { try { await w.kk.stop(w.p.id, { why: 'user' }); } catch { /* read below: does it stand */ } } w.end(); return { r, pid, rec, stands: stands(pid) }; };
const C1 = await meanwhile(K, 'meanwhile'), c1 = await meanwhile(copyOf('looked-once', [AFTER]), 'meanwhile-red'), C2 = await meanwhile(K, 'meanwhile-own', 'mine'), C3 = await meanwhile(K, 'quiet', copyFile, { quiet: true });
ok(C1.r.code === 'driver_not_ours' && C1.r.opened && C1.rec.pid === null && C1.rec.state === 'failed' && C1.stands && C1.rec.openLeft.pid === C1.pid, 'the open went into it: the start is refused then, the record never names it, and it is left, by a person\'s Stop too', { ...short(C1.r), rec: C1.rec.pid });
ok(c1.r.code === 'ready' && c1.r.pid === c1.pid && C2.r.code === 'ready' && C2.r.pid === C2.pid, 'RED, looked at once, before the open: the record takes it; VibeSpace\'s own that answers late is joined', { red: short(c1.r), own: short(C2.r) });
ok(C3.r.code === 'driver_not_ours' && C3.r.opened && C3.r.err.why === 'elsewhere' && C3.stands && C3.rec.pid === null, 'one that stood there and gave no word to the first question is judged after the open all the same', short(C3.r));
ok([C1, C3].every((x) => x.r.err.opened === true && x.rec.openLeft.opened === true && /found only after this start had sent that one's browser to an empty page/.test(x.r.err.message) && !/Nothing was opened/.test(x.r.err.message + x.rec.lastError)), '…and there the refusal says what is true: that browser was sent to an empty page', [C1, C3].map((x) => x.r.err.message));

// ── ⑥ ──
console.log('— ⑥ its process ended since');
const D1 = { before: A1.w.page().openLeft }; await endOne(A1.pid); D1.after = A1.w.page().openLeft; D1.kept = A1.w.rec().openLeft; set('comes', null); D1.r = await A1.w.start(); D1.left = A1.w.page().openLeft || null; A1.w.end(); await endOne(A2.pid); D1.copy = A2.w.page().openLeft; A2.w.end();
const d1 = await (async () => { const w = await world(copyOf('names-it-still', [['...strangerNow(rec), held: heldViewOf(', 'held: heldViewOf(']]), 'gone-red'), pid = await w.driver(null), r = await w.start(); await endOne(pid); const left = w.page().openLeft || {}; w.end(); return { code: r.code, pid, left }; })();
ok(D1.before.pid === A1.pid && D1.after.gone === true && [D1.after, D1.copy].every((x) => x.gone === true && ['pid', 'starttime', 'folder'].every((k) => x[k] === undefined)) && D1.kept.pid === A1.pid, 'the row names a process that stands, or none: it says that it is gone; the record itself still has the number', { before: D1.before, after: D1.after, copy: D1.copy });
ok(d1.code === 'driver_not_ours' && d1.left.pid === d1.pid && d1.left.gone === undefined, 'RED, a row that reads the record as it was written: it still tells a person to end a number that is nobody\'s, or somebody else\'s by now', d1);
ok(D1.r.code === 'ready' && D1.r.pid === D1.r.launched && D1.left === null, '…and the next start opens a browser of its own; the row has nothing left to say', short(D1.r));

// ── ⑦ ──
console.log('— ⑦ what it runs with could not be read');
const unread = async (Kmod, tag) => { const w = await world(Kmod, tag), pid = await w.driver(w.mine); at.blind = true; let r1; try { r1 = await w.start(); } finally { at.blind = false; } const r2 = await w.start(); w.end(); return { r1, r2, pid }; };
const E1 = await unread(K, 'unread'), e1 = await unread(copyOf('read-once', [['file = row ? row.cfg : null; if (file != null) pathReads.envs.set(k, file);', 'file = row ? row.cfg : null; pathReads.envs.set(k, file == null ? "" : file);']]), 'unread-red');
ok(E1.r1.code === 'driver_not_ours' && !E1.r1.opened && E1.r2.code === 'ready' && E1.r2.pid === E1.pid && E1.r2.reads === 1, 'not read is no proof: refused; the next start reads it again, finds this data folder\'s file and joins it', [short(E1.r1), short(E1.r2)]);
ok(e1.r1.code === 'driver_not_ours' && e1.r2.code === 'driver_not_ours', 'RED, the failed read kept as an answer: VibeSpace\'s own driver is refused for good', [short(e1.r1), short(e1.r2)]);

// ── ⑧ ──
console.log('— ⑧ a start that fails, over a driver of another data folder started in the same second');
const fails = async (Kmod, tag, file = null) => { let table = []; const w = await world(Kmod, tag, { daemonTable: async () => table.concat(launched(n0).map((l) => rowOf(l.pid, w.sess, file || w.mine))) }), n0 = lines('launches.log').length;
  set('open', 'fail'); set('runs-with', file); const r = await w.start(), gone = Kmod === K && file ? !stands(r.launched) : await until(() => !stands(r.launched), 3000), rec = { ...w.rec() }; w.end(); return { r, gone, left: rec.openLeft || null }; };
const F1 = await fails(K, 'fails-copy', copyFile), F2 = await fails(K, 'fails-own'), f1 = await fails(copyOf('ends-it', [['const theirs = (!!file && hubFactsOf().configHere(file) !== true) ||', 'const theirs =']]), 'fails-red', copyFile);
ok(F1.r.code === 'launch_failed' && F1.r.launched && !F1.gone && F1.left.what === 'found', 'it stands in this start\'s folder and is younger than its open, and runs with another data folder\'s file: left, and said as found', { gone: F1.gone, left: F1.left });
ok(F2.r.code === 'launch_failed' && F2.gone && F2.left.what === 'ended' && f1.gone === true, 'the start\'s own is ended as before; RED, that file not asked: the other VibeSpace\'s driver is ended', { own: F2.left, red: f1.left });

// ── ⑨ ──
console.log('— ⑨ the common start');
{ const w = await world(K, 'common'), r = await w.start(); w.end();
  const w2 = await world(copyOf('asks-always', [["if (look && look.e && (look.e.code === 'ENOENT' || look.e.code === 'ENOTDIR')) return null;", '/* RED: the driver is asked at every start */']]), 'common-red'), r2 = await w2.start(); w2.end();
  ok(r.code === 'ready' && r.pid === r.launched && r.reads === 0 && r2.asked === r.asked + 1, 'no socket in that session\'s folder: the driver is not asked one question more than before, and no process is read (RED: one ask more at every start)', { ...short(r), asked: r.asked, red: r2.asked }); }

// ── ⑫ ──
console.log('— ⑫ VibeSpace\'s own, by what else says so');
const again = async (Kmod, tag) => { const w = await world(Kmod, tag), r1 = await w.start(); w.kk._reg().browsers[w.p.id] = { profileId: w.p.id, ns: w.sess, pid: null, starttime: null, socketDir: null, state: 'stopped' }; at.blind = true; let r2; try { r2 = await w.start(); } finally { at.blind = false; } w.end(); return { r1, r2 }; };
const H1 = await again(K, 'own-hand'), h1 = await again(copyOf('no-hand', [['    { const h = handStarts.get(profileId); if (same(h, h && h.start)) return', '    { const h = null; if (same(h, h && h.start)) return']]), 'own-hand-red');
ok(H1.r1.code === 'ready' && H1.r2.code === 'ready' && H1.r2.pid === H1.r1.pid && H1.r2.launched === null && H1.r2.reads === 0 && h1.r2.code === 'driver_not_ours', 'what this life started it knows by its own hand, and reads no process for it (RED: it is refused where the process cannot be read)', [short(H1.r1), short(H1.r2), short(h1.r2)]);
const linked = async (Kmod, tag) => { fs.mkdirSync(path.join(dataOf(tag), 'browser-env'), { recursive: true });   // as from the second life of a data folder on: its real path is read once, at the start
  const w = await world(Kmod, tag), link = path.join(ROOT, `link-${tag}`); fs.symlinkSync(dataOf(tag), link); const pid = await w.driver(path.join(link, 'browser-env', path.basename(w.mine))), r = await w.start(); w.end(); return { r, pid }; };
const H2 = await linked(K, 'linked'), h2 = await linked(copyOf('by-the-words', [['    if (file && hubFactsOf().configHere(file) === null) await readConfigDir(file, { again: true });\n', '\n']]), 'linked-red');
ok(H2.r.code === 'ready' && H2.r.pid === H2.pid && h2.r.code === 'driver_not_ours', 'a launch file of this data folder by another path to it is its own (RED, the folder never read: refused)', [short(H2.r), short(h2.r)]);
const noMoment = async (Kmod, tag, file = null) => { const w = await world(Kmod, tag, { uptimeRead: async () => { throw new Error('a stand-in: not read'); } }); set('runs-with', file); at.blind = !file; let r; try { r = await w.start(); } finally { at.blind = false; } w.end(); return r; };
const H3 = await noMoment(K, 'no-moment'), h3 = await noMoment(copyOf('older-for-sure', [['if (!w.ours && (openAtN != null || w.sure)) throw', 'if (!w.ours) throw']]), 'no-moment-red'), H4 = await noMoment(K, 'no-moment-copy', copyFile);
ok(H3.code === 'ready' && H3.pid === H3.launched && h3.code === 'driver_not_ours' && H4.code === 'driver_not_ours' && H4.err.why === 'elsewhere', 'the open\'s own moment not read: the driver it started may be its own and is taken, unless it surely runs with another data folder\'s file (RED: a start refuses the driver it has just started)', [short(H3), short(h3), short(H4)]);

// ── ⑩ ──
console.log('— ⑩ the words and the status');
{ const { default: zh } = await import('../src/lib/i18n-zh.js'), { default: ja } = await import('../src/lib/i18n-ja.js'), tOf = (d) => (s, v = {}) => String((d && d[s]) || s).replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? m : String(v[k]))), T = [null, zh, ja].map(tOf);
  const row = (ol) => T.map((t) => (PM.stateLines({}, { openLeft: ol, w: { t } }).find((l) => l.key === 'open-left') || {}).text || ''), toast = (why) => T.map((t) => HM.humanRefusalText('driver_not_ours', { label: 'Work', pid: 4000777, why }, t));
  const one = row({ what: 'stranger', kind: 'named', pid: 4000777 }), two = row({ what: 'stranger', kind: 'named', pid: 4000777, folder: '/srv/other/data' }), gone = row({ what: 'stranger', kind: 'named', gone: true }), t1 = toast('unproven'), t2 = toast('elsewhere');
  ok([one, two, t1, t2].every((x) => new Set(x).size === 3 && x.every((s) => s.includes('4000777') && !/\{\w+\}/.test(s))) && two.every((s) => s.includes('/srv/other/data')) && [t1, t2].every((x) => x.every((s) => s.includes('Work'))) && new Set(gone).size === 3 && gone.every((s) => s && !/\d{4}/.test(s)), 'the row and the message name the process, the row the other folder too, in English, Chinese and Japanese; one that is gone is named no more', { one, two, gone, t1, t2 });
  const page = (ol) => T.map((t) => (PM.stateLines({}, { openLeft: ol, w: { t } }).find((l) => l.key === 'open-left-page') || {}).text || null), told = page({ what: 'stranger', kind: 'named', pid: 4000777, opened: true }), late = T.map((t) => HM.humanRefusalText('driver_not_ours', { label: 'Work', pid: 4000777, why: 'unproven', opened: true }, t));
  ok(told.every(Boolean) && new Set(told).size === 3 && late.every((s, i) => s === `${t1[i]} ${told[i]}`) && [page({ what: 'stranger', kind: 'named', pid: 4000777 }), page({ what: 'stranger', kind: 'named', gone: true, opened: true })].every((x) => x.every((s) => s === null)), 'where the empty page had gone to that browser the row and the message say so, in the three languages, and nowhere else', { told, late });
  const RT = require('../src/routes/browser.js'), reply = (R, e, p) => { const got = {}, res = { req: { path: p }, locals: {}, status: (n) => { got.status = n; return res; }, json: (b) => { got.body = b; } }; R.fail(res, e); return got; }, roads = ['/api/agent/browser/use', '/api/browser/profiles/x/start'], sent = roads.map((p) => reply(RT, A2.r.err, p)), late1 = roads.map((p) => reply(RT, C1.r.err, p));
  const tells = (await alone(copyOf('names-the-folder', [["failed('driver_not_ours', notOursText(p, d, true),", "failed('driver_not_ours', notOursText(p, d, true) + String(d.folder || ''),"]]), 'route-red', 'copy', { stops: false })).r.err, red = roads.map((p) => JSON.stringify(reply(RT, tells, p).body).includes(COPY));
  ok(sent.every((x) => x.status === 409 && x.body.code === 'driver_not_ours' && x.body.why === 'elsewhere' && x.body.holderPid === A2.pid && x.body.opened === undefined && !JSON.stringify(x.body).includes(COPY)) && late1.every((x) => x.status === 409 && x.body.why === 'unproven' && x.body.opened === true) && red.includes(true), 'the refusal as each of the two roads answers it, an agent\'s and a person\'s: 409, its name, why, the process, and whether the empty page had gone there; the other folder in neither (RED, the folder in the error: it goes out)', { sent, late1, red });
  const routes = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'), live = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8'), { RESTART_HUMAN_CODES, restartRefusalWords } = await import('../src/lib/browser-build-model.js');
  ok(RESTART_HUMAN_CODES.includes('driver_not_ours') && T.every((t, i) => restartRefusalWords({ code: 'driver_not_ours', holderPid: 4000777, why: 'elsewhere' }, { label: 'Work', human: HM.humanRefusalText }, t) === t2[i]) && !HM.LAUNCH_CODES.includes('driver_not_ours') && /humanRefusalText\(code, \{[^}]*why: r && r\.why, opened: /.test(live) && /\? \{ opened: true \} : \{\}\),/.test(routes), 'Restart and Browse yourself say it in the device\'s language'); }

await RIG.finish(ok, 16);
report();
