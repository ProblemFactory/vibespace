#!/usr/bin/env node
// test-browser-driver-ended.mjs — A STOP WHOSE OWN DRIVER HAS ENDED (row B-3f56, 主开发 r17946, lane bl-design; the fourth of the driver suites, the half of test-browser-driver-stop that asks this).
// A record hears of the end of its driver at a tick, seconds later. In between a command can have brought up the next driver in that folder, and another VibeSpace's can stand there. The release
// sent its close into the folder all the same, and that reached whoever answered.
// THE LAW: nothing of the record's own is there to close, so no close is sent. Who stands there by now is asked, by the sweep, or, where the sweep asks nobody (a shared profile, a conversation's own
// browser), of the process table: this VibeSpace's own ⇒ ended by its number; any other, and what could not be read ⇒ left, and the row names it for the next press, which asks again.
//   ① a named profile   ② a shared one   ③ a conversation's own   ④ what is not proven   ⑤ what could not be read, and the second press   ⑥ a data folder that moved: the note goes along with a
//   start that joins its driver, and another VibeSpace at the old place is another   ⑦ (主开发 r18014) the driver a record names, once more: a conversation's own, and the leftover of a move that was
//   answered for under an older release   ⑧ the old place is looked at once a Stop, and never while a look is out
//   RED beside each, by a changed copy of the one line it stands on.
// THE RIG: scripts/lib/driver-proof-world.mjs. Run: node scripts/test-browser-driver-ended.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { driverRig } from './lib/driver-proof-world.mjs';

const { ok, report } = checker(), require = createRequire(import.meta.url);
const RIG = driverRig('driver-ended', 'drvend'), { K, ST, HOME, copyFile, lines, verbs, startOf, stands, endOne, rowOf, dataOf, sleep, world, copyOf, stranger } = RIG, SW = require('../src/store-writer.js'), HM = require('../src/hub-mark.js');
const UNREAD = () => Object.assign([], { unread: true });   // a table not read, as the product's own reader says it
const closes = (from) => verbs(from).filter((v) => v.split(' ')[0] === 'close').length;
const KEY = 'bk-0000a5a5', TALK = `vs-${KEY}`, PAIRS = [`AGENT_BROWSER_SESSION=${TALK}`, `AGENT_BROWSER_NAMESPACE=${TALK}`];
/** a browser of VibeSpace's own whose driver has ended (`road`: named | shared | talk), and in its session, since, another one (`file`: what it runs with; 'mine': this VibeSpace's launch file; 'none': nobody).
 *  `older`: that one was there before · `beside`: a second one there, this VibeSpace's own, under a conversation's session · `page`: that one has a browser · `unread`: the table is not read at the first press ·
 *  `unseen`: it is read, and says nothing of that one · `late`: the record's last open was cut off, so a shared profile's sweep asks for that one driver. Then a person's Stop; `twice`: and one more, over a table that is read */
const ended = async (Kmod, tag, road, file, { unread = false, unseen = false, older = false, beside = false, page = false, twice = false, late = false } = {}) => {
  let rows = [], blind = unread, pid = null; if (older) { pid = stranger(); await sleep(30); }
  const w = await world(Kmod, tag, { daemonTable: async () => (blind ? UNREAD() : rows) }); let id = w.p.id, sess = w.sess;
  if (road === 'talk') { fs.rmSync(path.join(ST, `${TALK}.json`), { force: true }); await w.kk.ensureEphemeral({ browserKey: KEY, sessionId: 's-1', envPairs: PAIRS, sessionName: 'Talk', variant: 'N' }); id = w.kk._reg().profiles.find((x) => x.ephemeral).id; sess = TALK; } else await w.start();
  RIG.holdLaunched(); const rec = () => w.kk._reg().browsers[id] || {}, was = { ...rec() }, own = await endOne(was.pid);
  if (road === 'shared') w.kk._reg().profiles.find((x) => x.id === id).sharing = 'instance';
  let its = null, second = null;
  if (file !== 'none') { pid = pid || stranger(); const row = rowOf(pid, sess, file === 'mine' ? w.mine : file || undefined); if (!unseen) rows = [row]; fs.writeFileSync(path.join(ST, `${sess}.json`), JSON.stringify({ pid })); if (page) { its = stranger(); rows.push({ ...rowOf(its, sess), ppid: pid, argv: ['chrome'], env: {} }); } }
  if (beside) { second = stranger(); const row = rowOf(second, TALK, w.mine); row.env.AGENT_BROWSER_NAMESPACE = sess; rows.unshift(row); }
  if (late) rec().openUnresolved = true;
  const look = () => ({ stands: pid ? stands(pid) : null, state: rec().state, by: rec().standingBy || null, said: rec().lastError || '' });
  const from = lines('calls.log').length; await w.kk.stop(id, { why: 'user' }); const first = look(); let then = null; if (twice) { blind = false; await w.kk.stop(id, { why: 'user' }); then = look(); }
  const asked = closes(from); w.end();
  return { formed: was.state === 'ready' && own, pid, asked, ...first, ...(second ? { second: { pid: second, stands: stands(second) } } : {}), ...(its ? { page: stands(its) } : {}), ...(then ? { then } : {}) }; };
const left = (x) => x.formed && x.stands && x.asked === 0 && x.state === 'failed', named = (x, what) => (x.by || {}).what === what && x.by.procs.some((d) => d.pid === x.pid), another = (x) => left(x) && named(x, 'elsewhere');
const gone = (x) => x.formed && !x.stands && x.asked === 0 && x.state === 'stopped' && !x.by && x.said === '';
const RELEASE = copyOf('closes-anyway', [['daemonSeenGone(rec) ? await endInItsPlace(rec, p, why, heldNow, yet, reads) : null', 'daemonSeenGone(rec) ? null : null']]);

// ── ① ──
console.log('— ① a named profile\'s, with another VibeSpace\'s in its session since');
const N1 = await ended(K, 'named', 'named', copyFile), n1 = await ended(RELEASE, 'named-red', 'named', copyFile), N2 = await ended(K, 'named-mine', 'named', 'mine');
ok(another(N1), 'nothing is asked to close, and the one that answers there now is left and named', N1);
ok(n1.formed && !n1.stands && n1.asked > 0, 'RED, the release: the close is sent into the session\'s folder all the same, and reaches that one', n1);
ok(gone(N2), 'CONTROL: this VibeSpace\'s own, brought up since, is ended by the sweep, by its number', N2);

// ── ② ③ ──
const NOBODY = copyOf('asks-nobody', [['if (!unasked(rec, p, why) || starting.has(rec.profileId)) return out;', 'return out;']]), TAKEN = copyOf('whose-not-asked', [['const notItsNext = (rec, d, w) => (', 'const notItsNext = (rec, d, w) => (true ? null : ']]);
for (const [road, what] of [['shared', '② a shared profile\'s'], ['talk', '③ a conversation\'s own']]) {
  console.log(`— ${what}: the sweep asks nobody there`);
  const M = await ended(K, `${road}-mine`, road, 'mine', { page: true }), m = await ended(NOBODY, `${road}-mine-red`, road, 'mine', { page: true });
  ok(gone(M) && M.page === false, 'a driver of this VibeSpace\'s that a command has brought up since is ended by its number, and its browser with it', M);
  ok(m.formed && m.stands && m.asked === 0 && m.state === 'stopped', 'RED (nobody is asked there): it runs on, and the row says stopped', m);
  const T = await ended(K, `${road}-copy`, road, copyFile), t = await ended(TAKEN, `${road}-copy-red`, road, copyFile);
  ok(another(T) && t.formed && !t.stands, '…another VibeSpace\'s is not: it is left, and the row names it (RED, whose it is not asked: ended)', { T, t });
}
const V = await ended(K, 'shared-both', 'shared', copyFile, { beside: true });
ok(another(V) && !V.second.stands, 'one of each there: each is judged by itself, this VibeSpace\'s own is ended and the other one left', V);
const E = await ended(K, 'shared-nobody', 'shared', 'none');
ok(gone(E), 'where nobody stands there, the row says stopped', E);

// ── ④ ──
console.log('— ④ no record names what stands there, so nothing is taken for granted');
const PERSONS = path.join(RIG.ROOT, 'a-person', 'my.json'), LOOSE = copyOf('as-of-a-recorded-one', [["notThisOnes(rec, w) || (!w.none ? (w.here === false ? FILE_NOT_HERE : FILE_UNREAD) : ", 'notThisOnes(rec, w) || (true ? null : ']]);
const P = await ended(K, 'talk-persons', 'talk', PERSONS), pr = await ended(LOOSE, 'talk-persons-red', 'talk', PERSONS), O = await ended(K, 'talk-older', 'talk', null, { older: true }), o = await ended(LOOSE, 'talk-older-red', 'talk', null, { older: true }), S = await ended(K, 'talk-shell', 'talk', null);
ok(left(P) && named(P, 'unproven') && /its launch config is not of this data folder/.test(P.said) && pr.formed && !pr.stands, 'in a conversation\'s own session: a driver with a launch file of a person\'s own is left and named (RED, judged as one a record names: ended)', { P, pr });
ok(left(O) && named(O, 'unproven') && /it is not known to have come after this record's own driver/.test(O.said) && o.formed && !o.stands, '…so is one with none that was there before the record\'s own (RED: ended)', { O, o });
ok(gone(S), 'CONTROL: one with none that came after it is what the conversation\'s shell has started: ended, as the release\'s close did', S);
const F = await ended(K, 'shared-no-file', 'shared', null);
ok(left(F) && named(F, 'unproven') && /this process names none/.test(F.said), 'on a profile whose start hands a launch file out, one that names none is left and named, as everywhere', F);

// ── ⑤ ──
console.log('— ⑤ what could not be read, and the second press');
const FIRST_ONLY = copyOf('asked-once', [['const there0 = rec.standing && ownGone', 'const there0 = false && ownGone']]);
const U = await ended(K, 'unread', 'shared', copyFile, { unread: true }), Y = await ended(K, 'unread-twice', 'shared', 'mine', { unread: true, twice: true }), y = await ended(FIRST_ONLY, 'unread-twice-red', 'shared', 'mine', { unread: true, twice: true });
ok(left(U) && (U.by || {}).what === 'unread' && !U.by.procs.length && /^NOT known to be stopped — what runs on this profile could not be read, so a daemon of it may still run: not read \(.*the process table could not be read, so what runs in its folder by now is not known/.test(U.said) && !/still stands/.test(U.said), 'a table not read is not known: nothing is closed or ended, and the row says that, never that a daemon stands', U);
const u = await ended(copyOf('unread-stands', [["unread = sw.left.every((d) => d.unread);", 'unread = false;']]), 'unread-red', 'shared', copyFile, { unread: true });
ok(left(u) && !u.by && /still stands/.test(u.said), 'RED, the sentence of a driver that was seen: it says that one stands, and the row has no sentence of its own', u);
ok(left(Y) && !Y.then.stands && Y.then.state === 'stopped' && Y.then.said === '', 'the next press reads it, and ends this VibeSpace\'s own', Y);
ok(left(y) && y.then.stands && y.then.state === 'stopped', 'RED (asked at the first press alone): the second says stopped over a driver that runs', y.then);
const B = await ended(K, 'copy-twice', 'shared', copyFile, { twice: true });
ok(another(B) && B.then.state === 'failed' && named({ ...B.then, pid: B.pid }, 'elsewhere'), '…and names another VibeSpace\'s again', B);
const W = await ended(K, 'unseen', 'talk', 'mine', { unseen: true }), wr = await ended(copyOf('the-table-alone', [['if (pid && !stand.some((d) => d.pid === pid)) {', 'if (false) {']]), 'unseen-red', 'talk', 'mine', { unseen: true });
ok(left(W) && named(W, 'unproven') && /nothing could be read of what it was started with/.test(W.said) && wr.formed && wr.stands && wr.state === 'stopped', 'one that answers there and that the table says nothing of is left and named (RED, the table alone: the row says stopped over it)', { W, wr });

const D = await ended(K, 'late', 'shared', 'mine', { unseen: true, late: true }), d = await ended(copyOf('named-though-ended', [['there.left.filter((x) => !x.pid || !sw.ended.some((y) => y.pid === x.pid))', 'there.left']]), 'late-red', 'shared', 'mine', { unseen: true, late: true });
ok(gone(D) && d.formed && !d.stands && d.state === 'failed' && d.said.includes(`pid ${d.pid}`), '…but where the record\'s last open was cut off, the sweep proves that very driver by its folder and moment and ends it: it is named no more (RED, both said: the row names a process that was just ended)', { D, d });

// ── ⑥ ──
console.log('— ⑥ a data folder that moved');
const OLD = path.join(RIG.ROOT, 'was-here', 'data'), oldFile = path.join(OLD, 'browser-env', 'machine-x.json'); fs.mkdirSync(OLD, { recursive: true });
/** a start that joins the driver whose old place the record keeps, then a Stop by the next hub over that folder */
const joins = async (Kmod, tag) => {
  const w1 = await world(Kmod, tag), r = await w1.start(), own = await endOne(r.launched), pid = await w1.driver(oldFile), start = Number(startOf(pid));
  Object.assign(w1.rec(), { pid, starttime: start, state: 'failed', movedFrom: { pid, start, places: [OLD] } }); const s = await w1.start(); w1.end(); SW.storeWriter().flushSync();
  const w = await world(Kmod, tag, { again: w1 }), read = !!w.rec().movedFrom; w.rec().state = 'ready'; await w.kk.stop(w.p.id, { why: 'user' }); const now = { ...w.rec() }; w.end();
  return { formed: r.code === 'ready' && own && s.code === 'ready' && s.pid === pid && w.kk !== w1.kk, read, stands: stands(pid), state: now.state, by: now.standingBy || null, said: now.lastError || '' }; };
const Q = await joins(K, 'joins'), q = await joins(copyOf('note-left-behind', [['      if (prevRec && prevRec.movedFrom) rec.movedFrom = prevRec.movedFrom;', '      /* RED */']]), 'joins-red');
ok(Q.formed && Q.read && !Q.stands && Q.state === 'stopped' && q.formed && !q.read && q.stands && (q.by || {}).what === 'elsewhere', 'the note goes along with a start that joins that driver, so a Stop of the next hub ends it (RED, left behind: told as another VibeSpace\'s)', { Q, q });
/** …and a conversation's own browser, whose start is another road: the note on the record it writes */
const carries = async (Kmod, tag) => {
  const w = await world(Kmod, tag), make = () => w.kk.ensureEphemeral({ browserKey: KEY, sessionId: 's-1', envPairs: PAIRS, sessionName: 'Talk', variant: 'N' }); fs.rmSync(path.join(ST, `${TALK}.json`), { force: true }); await make(); RIG.holdLaunched();
  const id = w.kk._reg().profiles.find((x) => x.ephemeral).id, rec = () => w.kk._reg().browsers[id], own = await endOne(rec().pid), pid = stranger(), start = Number(startOf(pid)), was = rec(); fs.writeFileSync(path.join(ST, `${TALK}.json`), JSON.stringify({ pid }));
  Object.assign(was, { pid, starttime: start, state: 'failed', movedFrom: { pid, start, places: [OLD] } }); await make(); const now = { ...rec() }, anew = rec() !== was; w.end();
  return { formed: own && anew, state: now.state, joined: now.pid === pid, note: now.movedFrom || null }; };
const Z = await carries(K, 'carries'), z = await carries(copyOf('note-left-behind-2', [['      if (prev && prev.movedFrom) rec.movedFrom = prev.movedFrom;', '      /* RED */']]), 'carries-red');
ok(Z.formed && Z.joined && !!Z.note && Z.note.places[0] === OLD && z.formed && z.joined && !z.note, '…and with the start of a conversation\'s own browser (RED, left behind there: the record has no note)', { Z, z });
/** a move the machine proves, and ANOTHER VibeSpace's folder at the old place: put there before this one's start, or in its life (`later`; `same`: a copy of this very folder, its id file and all). A driver of that one, on this one's record */
const taken = async (Kmod, tag, { later = false, same = false } = {}) => {
  const old = `${tag}-was`, w1 = await world(K, old), r1 = await w1.start(), own = await endOne(r1.launched); w1.end(); SW.storeWriter().flushSync();
  const was = dataOf(old), idFile = path.join('browser-env', HM.ID_FILE), id = JSON.parse(fs.readFileSync(path.join(was, idFile), 'utf8')).id, claim = HM.claimFileOf(HOME, id);
  fs.writeFileSync(claim, JSON.stringify({ ...JSON.parse(fs.readFileSync(claim, 'utf8')), start: -1 }));   // its holder has ended (it was this very process)
  const put = () => { fs.mkdirSync(path.join(was, 'browser-env'), { recursive: true }); fs.writeFileSync(path.join(was, idFile), JSON.stringify({ id: same ? id : HM.mintHubId(), path: was })); };
  fs.renameSync(was, dataOf(tag)); if (!later) put();
  const w = await world(Kmod, tag, { again: w1 }), first = w.kk.hubMark().kind; await w.kk.boot(); const kind = w.kk.hubMark().kind, r = await w.start(), mine = await endOne(r.launched); if (later) put(); const pid = await w.driver(path.join(was, 'browser-env', 'machine-x.json'));
  Object.assign(w.rec(), { pid, starttime: Number(startOf(pid)), state: 'ready' }); await w.kk.stop(w.p.id, { why: 'user' }); const now = { ...w.rec() }; w.end();
  return { formed: r1.code === 'ready' && own && first === 'away' && kind === 'mine' && r.code === 'ready' && mine, was, kinds: [first, kind], code: r.code, stands: stands(pid), state: now.state, by: now.standingBy || null, said: now.lastError || '' }; };
const SEEN = "if (r.stands || r.answer === 'holds') hub.oldStands = true;", OURS = copyOf('old-place-is-ours', [[SEEN, '']]), G = await taken(K, 'taken'), g = await taken(OURS, 'taken-red');
ok(G.formed && G.stands && (G.by || {}).what === 'elsewhere' && G.by.folder === G.was && g.formed && !g.stands, 'another VibeSpace\'s folder at the old place is another\'s: its driver is left and named (RED, whatever names the old place taken for this one\'s: ended)', { G, g });
const C = await taken(K, 'taken-later', { later: true, same: true }), c = await taken(copyOf('a-copy-is-ours', [[SEEN, 'if (r.stands) hub.oldStands = true;']]), 'taken-later-red', { later: true, same: true });
ok(C.formed && C.stands && (C.by || {}).what === 'elsewhere' && C.by.folder === C.was && c.formed && !c.stands, '…so is one that was put there while this VibeSpace ran, also a copy of this very folder with its id file (RED, only another id counts: ended)', { C, c });

// ── ⑦ ──
console.log('— ⑦ the driver a record names, as a start of an older release left it');
const TAKEN_7 = [['why = w.ours ? null : notThisOnes(rec, w);', 'why = null;']];
/** a record that names a driver which runs with `file`; then a person's Stop. `road`: a named profile's, or a conversation's own (talk). `id`: the id file that is in that one's data folder by then (its path, for this keeper) */
const joined = async (Kmod, tag, file, { road = 'named', idFile = null } = {}) => {
  const w = await world(Kmod, tag); let id = w.p.id;
  if (road === 'talk') { fs.rmSync(path.join(ST, `${TALK}.json`), { force: true }); await w.kk.ensureEphemeral({ browserKey: KEY, sessionId: 's-1', envPairs: PAIRS, sessionName: 'Talk', variant: 'N' }); id = w.kk._reg().profiles.find((x) => x.ephemeral).id; } else await w.start();
  RIG.holdLaunched(); const rec = () => w.kk._reg().browsers[id], was = rec().state, own = await endOne(rec().pid), pid = await w.driver(file); if (road === 'talk') fs.writeFileSync(path.join(ST, `${TALK}.json`), JSON.stringify({ pid }));
  Object.assign(rec(), { pid, starttime: Number(startOf(pid)) }); const hubIs = w.kk.hubMark(); if (idFile) fs.writeFileSync(path.join(path.dirname(file), HM.ID_FILE), JSON.stringify({ id: hubIs.id, path: idFile(tag) }));
  const from = lines('calls.log').length; await w.kk.stop(id, { why: 'user' }); const now = { ...rec() }, asked = closes(from); w.end();
  return { formed: was === 'ready' && own && hubIs.kind === 'mine' && hubIs.claimed, pid, stands: stands(pid), asked, state: now.state, names: now.pid, by: now.standingBy || null, said: now.lastError || '' }; };
const T1 = await joined(K, 'talk-live', copyFile, { road: 'talk' }), t1 = await joined(copyOf('talk-live-is-ours', TAKEN_7), 'talk-live-red', copyFile, { road: 'talk' });
ok(another(T1) && T1.names === null && t1.formed && !t1.stands && t1.asked > 0, 'a conversation\'s own browser whose record names another VibeSpace\'s driver, which runs: a Stop sends no close into its session, and lets that one go (RED, not asked whose it is: closed)', { T1, t1 });
const LEFT = path.join(RIG.ROOT, 'left-behind', 'data'), leftFile = path.join(LEFT, 'browser-env', 'machine-x.json'); fs.mkdirSync(path.dirname(leftFile), { recursive: true });
const X1 = await joined(K, 'leftover', leftFile, { idFile: () => LEFT }), x1 = await joined(copyOf('leftover-is-anothers', [[" || (old !== 'taken' && await isLeftover(folder, reads))", '']]), 'leftover-red', leftFile, { idFile: () => LEFT });
ok(X1.formed && !X1.stands && X1.asked > 0 && X1.state === 'stopped' && X1.said === '' && another(x1), '«It moved here», answered under a release that noted the old place nowhere, and the old folder still stands: its id file names this VibeSpace\'s id and that very place, so the record\'s number and start decide (RED: told as another VibeSpace\'s, and never ended)', { X1, x1 });
const X2 = await joined(K, 'a-copy-of-it', leftFile, { idFile: dataOf }), x2 = await joined(copyOf('a-copy-is-a-leftover', [[" && r.itself === true;", ';']]), 'a-copy-of-it-red', leftFile, { idFile: dataOf });
ok(another(X2) && x2.formed && !x2.stands, '…but a copy of this folder that nobody has answered for yet names the place it was copied from: that one is another VibeSpace, and its driver is left (RED, the id alone: ended)', { X2, x2 });
const NOT_A_FOLDER = path.join(RIG.ROOT, 'a-file'), under = path.join(NOT_A_FOLDER, 'data', 'browser-env', 'machine-x.json'); fs.writeFileSync(NOT_A_FOLDER, '');
const X3 = await joined(K, 'a-file-there', under), x3 = await joined(copyOf('one-word-of-gone', [["(['ENOENT', 'ENOTDIR'].includes(r.e.code) ? false : null)", "(r.e.code === 'ENOENT' ? false : null)"]]), 'a-file-there-red', under);
ok(X3.formed && !X3.stands && X3.state === 'stopped' && x3.formed && x3.stands && /lies in a folder that could not be read/.test(x3.said), 'a data folder whose place has a file by now is gone as well: number and start decide (RED: a folder that could not be read)', { X3, x3 });

// ── ⑧ ──
console.log('— ⑧ the old place, looked at once a Stop');
/** a move the machine proves, and three drivers on a shared profile that name the old place, started since the record's own had ended; `silent`: that place gives no answer. What each press asks of it */
const asks = async (Kmod, tag, { silent = false } = {}) => {
  const old = `${tag}-was`, w1 = await world(K, old), r1 = await w1.start(), own = await endOne(r1.launched); w1.end(); SW.storeWriter().flushSync(); const was = dataOf(old), id = JSON.parse(fs.readFileSync(path.join(was, 'browser-env', HM.ID_FILE), 'utf8')).id, claim = HM.claimFileOf(HOME, id);
  fs.writeFileSync(claim, JSON.stringify({ ...JSON.parse(fs.readFileSync(claim, 'utf8')), start: -1 })); fs.renameSync(was, dataOf(tag));
  let rows = []; const w = await world(Kmod, tag, { again: w1, daemonTable: async () => rows, pathReadMs: 200 }); await w.kk.boot(); const kind = w.kk.hubMark().kind, r = await w.start(), mine = await endOne(r.launched);
  w.kk._reg().profiles.find((x) => x.id === w.p.id).sharing = 'instance'; const pids = [1, 2, 3].map(() => stranger()); rows = pids.map((pid) => rowOf(pid, w.sess, path.join(was, 'browser-env', 'machine-x.json')));
  const real = HM.oldPlace, waits = [], out = []; let n = 0; const beat = setInterval(() => { }, 50);   // (a look that gives no answer holds no process open, and neither does its bound)
  HM.oldPlace = (...a) => { n++; return silent && waits.length < 1 ? new Promise((res) => { waits.push(() => real(...a).then(res)); }) : real(...a); };
  const press = async () => { const n0 = n; await w.kk.stop(w.p.id, { why: 'user' }); out.push({ looks: n - n0, stand: pids.filter(stands).length, state: w.rec().state }); };
  try { await press(); if (silent) { await press(); for (const x of waits) x(); await sleep(50); await press(); } } finally { HM.oldPlace = real; clearInterval(beat); for (const x of waits) x(); w.end(); }
  return { formed: r1.code === 'ready' && own && kind === 'mine' && r.code === 'ready' && mine, out }; };
const L = await asks(K, 'looks'), l = await asks(copyOf('asked-of-each', [['if (looked.has(key)) return looked.get(key);', '']]), 'looks-red');
ok(L.formed && L.out[0].looks === 1 && L.out[0].stand === 0 && L.out[0].state === 'stopped' && l.formed && l.out[0].looks === 3, 'three drivers that name it, and one look answers for all of them: it is this folder\'s own old place, and they are ended (RED: one look for each)', { L: L.out, l: l.out });
const I = await asks(K, 'silent', { silent: true }), i = await asks(copyOf('begun-beside-it', [['if (q && q.late) return null;', 'if (q && q.late) q = null;']]), 'silent-red', { silent: true });
ok(I.formed && I.out.map((x) => x.looks).join() === '1,0,1' && I.out[0].stand === 3 && I.out[1].stand === 3 && I.out[0].state === 'failed' && I.out[2].stand === 0 && I.out[2].state === 'stopped', 'a place that gives no answer: nothing is proven by it, no second look is begun while the first is out, and once that one has ended the next press looks anew', I.out);
ok(i.formed && i.out[1].looks === 1, 'RED (a look beside the one that is out): each press keeps one more thread of the hub', i.out);

await RIG.finish(ok, 18);
report();
