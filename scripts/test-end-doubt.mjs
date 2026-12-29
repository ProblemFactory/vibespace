// test-end-doubt.mjs — WHAT AN END DOES WITH A LOOK THAT WAS NOT WHOLE (row B-6bb9; its sibling test-foreign-proc-reads holds who reads what, and where).
//
// An end that looks for what it left behind can meet a process nobody can read just then. Such a process is a DOUBT, never proof that something
// survived: most often it is a stranger's. What each road does with the doubt, over the real modules with stand-ins for the machine:
//
//  ① A DESKTOP APPLICATION (the real machine half, src/desktop-serve.js, over a made-up display and a made-up look): a relaunch moves the browser's
//     profile and a stop lets the document's lock go although a stranger could not be read — both follow «every process this session is known to
//     have had is gone». The profile's REMOVAL waits for a look that was whole, at the stop and at every start after it. A profile that was meant for
//     a relaunch and was not moved there stays, both records say why, and the journal does not say «carried»; so where the hub ended in the middle of
//     the relaunch. A record whose profile still waits for its removal stays however old it is. The last look of an end asks anew. A process the look names is signalled
//     only while it is still the one that was read. Two ticks at once ask for one look.
//  ② THE LOOK ITSELF (src/mark-carriers.js): a paired machine's agent is answered at the bound whether or not its child is gone; half a line names
//     nobody; a process that held one look is left out of the next and that is said, a last look reads it again, and a number that is another
//     process by now is read as any other.
//  ③ A VAULT RUN: its values are gone from the disk in the turn it ends, before the look; processes that refuse to be read stand on its audit line alone.
//  ④ A CHAT'S WRAPPER FILES at an attach: a dtach that could not be read is said, as a start says it. And who hands the look its child.
//
// Every process that is signalled here was started here; the made-up ones have numbers no machine gives.
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync, ChildProcess } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import * as VW from './vault-run-world.mjs';

const { require, REPO, R, DOOR, world, openRow, runAnswered, runLines, NODE, PRINTER, untilFact, sleep } = VW;
const { ok, report } = checker();
const SCR = scratchDir('end-doubt');
const M = mutantCopies('end-doubt', REPO);
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const D = R('src/desktop-display.js'), DS = R('src/desktop-serve.js'), AP = R('src/desktop-apps.js'), OO = R('src/office-open.js');
const MC = R('src/mark-carriers.js'), carriersOf = MC.carriersOf, CI = R('src/cli-identity.js'), WF = R('src/server/wrapper-files.js');
/** a leg runs to its own end: a throw in one is red by its name and never hides the next */
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} ran to its end`, String((e && e.stack) || e)); } };

// ── ① the desktop's machine half, over a made-up display ────────────────────────────────────────────────────────────────────────────────────
const HOME = path.join(SCR, 'home'), BIN = path.join(SCR, 'bin'), SCREEN = ':4094';   // nothing listens there, and nothing asks X
for (const d of [HOME, BIN]) fs.mkdirSync(d, { recursive: true });
const BROWSER = path.join(BIN, 'google-chrome-stable'); fs.writeFileSync(BROWSER, '#!/bin/sh\nexec sleep 600\n', { mode: 0o755 });
const kids = [];
const sleeper = () => { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); kids.push(c); return c; };
const DISPLAY = {
  ...D, xFilesRoot: SCR,
  pictureFile: (o) => D.pictureFile({ ...o, env: { TMPDIR: SCR } }),   // its own folder for a picture's file, never the shared /tmp
  hostFacts: async () => ({ hostId: null, bins: { fakex: '/bin/true' }, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }),
  RECIPES: Object.freeze({ 'fake-x': async (ctx) => { const c = await D.spawnDetached('sleep', ['600'], { env: ctx.base, logFd: ctx.logFd, name: 'fake-x' }).spawned; kids.push(c); ctx.onPart('x', c, { display: SCREEN, port: 1, alsoServer: true }); return { display: SCREEN, port: 1, shared: false, wm: false }; } }),
  waitForListen: async () => ({ ok: true }), listenerHeldBy: () => true, enumerateWindows: async () => ({ ok: true, why: null, windows: [] }),
  displaySize: async () => ({ ok: true, width: 1280, height: 800 }), applyWindowPlan: async () => ({ ok: true }), waitForXftDpi: async () => ({ ok: true }), applyXResources: async () => ({ ok: true }), sessionSample: async () => null,
};
const BACKENDS = Object.freeze([Object.freeze({ ...AP.DISPLAY_BACKENDS.find((b) => b.id === 'vnc-display'), scales: true, needs: Object.freeze([Object.freeze(['fakex'])]), recipes: Object.freeze({ fakex: 'fake-x' }) })]);
const CATALOG = { catalogRows: () => [{ id: 'app.browser', label: 'A browser', exec: BROWSER, args: [], category: 'browser', app: 'browser' }], refreshCatalog: async () => { }, witnessRows: () => [] };
const STRANGER = '1 process held its reader until the bound (pid 5000002) and is not read';
/** one keeper in its own folder. look = what its look answers: { unread, found: [[id, pid, start]] }, how often it was asked, whether the last ask was one «anew», and `held` (a promise: the answer waits for it); stuck = a process that counts as alive whatever is sent to it; clock = how fast its own clock runs */
const desks = [];
function desk(mod, dir, { stuck = null, clock = 1 } = {}) {
  const w = { look: { unread: '', found: [], asked: 0 }, stuck, said: [] }, t0 = Date.now();
  const environCensus = async (_marks, o) => { w.look.asked++; w.look.anew = !!o && o.anew === true; if (w.look.held) await w.look.held; const out = new Map(); out.starts = new Map(); out.unread = w.look.unread; for (const [id, pid, start] of w.look.found) { out.starts.set(pid, start); out.set(id, [...(out.get(id) || []), pid]); } return out; };
  const say = (l) => { w.said.push(String(l)); };
  w.ds = mod.install({ dataDir: dir, env: () => ({ PATH: `${BIN}:${process.env.PATH}`, HOME }), display: { ...DISPLAY, environCensus, pidAlive: (p) => p === w.stuck || D.pidAlive(p) }, backends: BACKENDS, registryRows: [], log: { log: say, warn: say, error: say }, now: () => t0 + (Date.now() - t0) * clock, tickMs: 3600e3, apps: CATALOG, hooks: { onCommit: () => { if (w.onCommit) w.onCommit(); } } });
  w.rec = (id) => w.ds._store().apps[id];
  w.ready = (id) => untilFact(() => w.rec(id) && w.rec(id).state !== 'launching', `the application ${id} stands`);
  w.up = async () => { const { id } = await w.ds.launch({ appId: 'app.browser' }, {}); await w.ready(id); const rec = w.rec(id); fs.writeFileSync(path.join(rec.profileDir, 'signed-in.txt'), 'made up'); return rec; };
  w.end = async () => { w.look = { unread: '', found: [], asked: 0 }; w.stuck = null; for (const r of Object.values(w.ds._store().apps)) if (AP.isLiveState(r.state)) await w.ds.stop(r.id, { why: 'user', force: true }); w.ds.shutdown(); };
  desks.push(w);
  return w;
}
let dirs = 0;
const dirOf = (tag) => path.join(SCR, `desk-${tag}-${++dirs}`);
const signedIn = (dir) => fs.existsSync(path.join(dir, 'signed-in.txt'));
const DSRC = src('src/desktop-serve.js');
const NOT_CLEAN = M.load('src/desktop-serve.js', anchored(DSRC, 'if (unread) { doubts.set(rec.id, unread);', 'if (unread) { clean = false; doubts.set(rec.id, unread);', 'a doubt is «not clean»'), 'not-clean');
const NO_WAIT = M.load('src/desktop-serve.js', anchored(DSRC, 'if (!clean || doubts.has(rec.id)) {', 'if (!clean) {', 'the removal does not ask for the doubt'), 'no-wait');
const START_BLIND = M.load('src/desktop-serve.js', anchored(DSRC, '    doubt(census.unread);\n', '', "a start's own look hands no doubt on"), 'start-blind');
const START_DEAF = M.load('src/desktop-serve.js', anchored(DSRC, "{ clean: !survived.has(rec.id), why: 'boot' }", "{ why: 'boot' }", 'a start removes whatever survived'), 'start-deaf');
const NOT_MEANT = M.load('src/desktop-serve.js', anchored(DSRC, 'const rv = M.profileRetireVerdict(rec);', 'const rv = M.profileRetireVerdict({ ...rec, profileCarryTo: null });', 'nobody asks whom the profile was meant for'), 'not-meant');
const MOVES = M.load('src/desktop-serve.js', anchored(DSRC, "let not = clean ? '' : 'a process of the session survived its teardown';", "let not = '';", 'moved under a process that still runs'), 'moves');
const ANY_NUMBER = M.load('src/desktop-serve.js', anchored(DSRC, 'pids.filter((p) => display.sameProcess(p, census.starts.get(p)))', 'pids', 'a number is enough'), 'any-number');
const NOT_ANEW = M.load('src/desktop-serve.js', anchored(DSRC, 'evidenceCensus([rec], { anew: true })', 'evidenceCensus([rec])', "a session's last look leaves out what held an earlier one"), 'not-anew');
const FORGOTTEN = M.load('src/desktop-serve.js', anchored(DSRC, ' && !owesRemoval(r)) {', ') {', 'a record goes by its age alone'), 'forgotten');
const BY_WHO = M.load('src/desktop-serve.js', anchored(DSRC, 'const rv = M.profileRetireVerdict(rec);', "const rv = M.profileRetireVerdict(rec.stoppedBy === 'relaunch' ? rec : { ...rec, profileCarryTo: null });", 'the mark counts only where a relaunch was written as its end'), 'by-who');
const LATE_MARK = M.load('src/desktop-serve.js', anchored(anchored(DSRC, '      rec.profileCarryTo = nextId;', '      ', 'the mark is not there yet'), "      commit(ACT);   // a relaunch: a person's act\n      let old;\n      // verify r1", "      commit(ACT);\n      let old; rec.profileCarryTo = nextId;\n      // verify r1", 'the mark is set after the write'), 'late-mark');
const NO_SLOT = M.load('src/desktop-serve.js', anchored(DSRC, '    for (const id of due) sampledAt.set(id, t);', '    ', 'no slot is claimed'), 'no-slot');

/** a browser is relaunched at another scale while its look says `unread`; `block` = the successor's folder is not empty, so the move is refused; `stuck` = the application outlives its signals */
async function relaunched(mod, tag, { unread = STRANGER, block = false, stuck = false } = {}) {
  const dir = dirOf(tag), w = desk(mod, dir, { clock: stuck ? 40 : 1 }), rec = await w.up(), old = rec.profileDir;
  w.look.unread = unread; if (stuck) w.stuck = rec.pids.app;
  await w.ds.relaunch(rec.id, { scale: 2 }, { onSuccessor: (id) => { if (block) fs.writeFileSync(path.join(w.rec(id).profileDir, 'somebody-was-here'), ''); return null; } });
  const next = w.rec(rec.replacedBy), out = { carried: rec.profileCarriedTo === next.id && signedIn(next.profileDir) && !fs.existsSync(old), stays: signedIn(old), kept: rec.profileKept === true, ended: rec.lastError || '', error: rec.profileError || '', next: next.lastError || '', line: w.said.find((l) => l.includes(' relaunched as ')) || '' };
  await w.ready(next.id); await w.end();
  return { ...out, dir, old, id: rec.id };
}
/** …and a later start on the same folder: what its look answers → does the profile still stand, and what the record says */
async function started(mod, dir, id, o = {}) { const w = desk(mod, dir, o); Object.assign(w.look, o.look || {}); await w.ds.adoptAll(); const rec = w.rec(id), out = { stands: signedIn(rec.profileDir), error: rec.profileError || '', removed: !!rec.profileRemovedAt }; w.ds.shutdown(); return out; }

const carried = () => leg('① a relaunch', async () => {
  const [a, red] = await Promise.all([relaunched(DS, 'carry'), relaunched(NOT_CLEAN, 'carry-red')]);
  ok(a.carried && a.error === '' && a.next === '' && / with its profile carried$/.test(a.line) && a.ended.includes(`something of it may still run: ${STRANGER}`), "① a browser relaunched beside a stranger's process that cannot be read: its profile goes with it, the journal says so, and the ended record says what could not be read", a);
  ok(!red.carried && red.stays, 'RED — a doubt that counts as «something survived»: the profile is left behind and the relaunch starts from an empty one', red);
});
const unlocked = () => leg("① the document's lock", async () => {
  const one = async (mod, tag) => {
    const w = desk(mod, dirOf(tag)), rec = await w.up(), file = path.join(SCR, `${tag}.odt`), lock = OO.lockFileOf(file);
    fs.writeFileSync(file, 'made up'); fs.writeFileSync(lock, `,somebody,here,today,${OO.userInstallationArg(rec.profileDir).slice('-env:UserInstallation='.length)};`);
    rec.office = 'writer'; rec.file = file; w.look.unread = STRANGER; await w.ds.stop(rec.id, { why: 'user', force: true });
    const out = { lock: fs.existsSync(lock), file: fs.existsSync(file) }; await w.end(); return out;
  };
  const [a, red] = await Promise.all([one(DS, 'lock'), one(NOT_CLEAN, 'lock-red')]);
  ok(!a.lock && a.file, "① a stop beside the same stranger lets the document's lock go: the next opening does not say «in use»", a);
  ok(red.lock, 'RED — a doubt that counts as «something survived»: the lock stays beside the document', red);
});
const removal = () => leg("① the profile's removal", async () => {
  const stopped = async (mod, tag) => { const dir = dirOf(tag), w = desk(mod, dir), rec = await w.up(); w.look.unread = STRANGER; await w.ds.stop(rec.id, { why: 'user' }); const out = { dir, id: rec.id, anew: w.look.anew, stands: signedIn(rec.profileDir), error: rec.profileError || '', ended: rec.lastError || '', line: w.said.find((l) => l.includes(' stopped (user)')) || '' }; await w.end(); return out; };
  const [a, b, c, red, redA] = await Promise.all([stopped(DS, 'stop'), stopped(DS, 'stop-b'), stopped(DS, 'stop-c'), stopped(NO_WAIT, 'stop-red'), stopped(NOT_ANEW, 'stop-not-anew')]);
  ok(a.stands && /was left in place: something of the session may still run \(not every process could be looked through\)$/.test(a.error) && a.ended === `something of it may still run: ${STRANGER}` && / stopped \(user\) — not every process could be read$/.test(a.line), '① a stop beside it leaves the profile where it is, and the record and the journal say why: not «a process survived»', a);
  ok(!red.stands, 'RED — a removal that does not ask for the doubt takes the folder away under a program that may run', red);
  ok(a.anew === true && redA.anew === false, "① the last look of a session's own end asks anew: what held an earlier look is read again; RED: it is left out once more", { a: a.anew, red: redA.anew });
  const again = await started(DS, a.dir, a.id, { look: { unread: STRANGER } }), whole = await started(DS, a.dir, a.id);
  ok(again.stands && !again.removed && !whole.stands && whole.removed, '…a start whose own look was not whole leaves it too, and the first whole one removes it', { again, whole });
  const blind = await started(START_BLIND, b.dir, b.id, { look: { unread: STRANGER } });
  ok(!blind.stands, "RED — a start that does not hand its own look's doubt on removes it", blind);
  const kid = sleeper(), at = { clock: 40, stuck: kid.pid, look: { found: [[c.id, kid.pid, D.procStart(kid.pid)]] } }, alive = await started(DS, c.dir, c.id, at);
  ok(alive.stands && /a process of the session survived its teardown$/.test(alive.error), '…and a start beside a process of the session that outlives its signals leaves it as well', alive);
  const kid2 = sleeper(), deaf = await started(START_DEAF, c.dir, c.id, { clock: 40, stuck: kid2.pid, look: { found: [[c.id, kid2.pid, D.procStart(kid2.pid)]] } });
  ok(!deaf.stands, 'RED — a start that does not hear what survived removes it', deaf);
});
const notCarried = () => leg('① a profile that was not moved', async () => {
  const [a, s, red, redS] = await Promise.all([relaunched(DS, 'not', { unread: '', block: true }), relaunched(DS, 'survived', { unread: '', stuck: true }), relaunched(NOT_MEANT, 'not-red', { unread: '', block: true }), relaunched(MOVES, 'survived-red', { unread: '', stuck: true })]);
  ok(!a.carried && a.stays && a.kept && /could not be moved to the relaunch \(.*\) — it starts from an empty one$/.test(a.error) && a.next.startsWith('started from an empty profile: ') && a.error.includes(a.next.slice('started from an empty profile: '.length)) && / its profile not carried$/.test(a.line), '① a profile whose move was refused stays, both records say the same reason, and the journal does not say «carried»', a);
  ok(!s.carried && s.stays && /\(a process of the session survived its teardown\)/.test(s.error) && s.next === 'started from an empty profile: a process of the session survived its teardown' && /a process survived SIGKILL/.test(s.ended) && !/may still run/.test(s.ended), '…so does one whose application outlived its signals: never moved under a program that runs', s);
  const later = await started(DS, a.dir, a.id);
  ok(later.stands && !later.removed, '…and no later start removes it: it is the only copy of its sign-ins', later);
  ok(!red.stays && !red.carried, 'RED — a stop that does not ask whom the profile was meant for removes the only copy', red);
  ok(redS.carried, 'RED — a move that does not wait for the application to be gone', redS);
});
const remembersIt = () => leg('① a record whose profile waits', async () => {
  // stopped on a doubt; then its record is older than any the history keeps, and two starts come: one whose look is not whole either, one whose look is
  const one = async (mod, tag) => {
    const dir = dirOf(tag), w = desk(mod, dir), rec = await w.up(), id = rec.id, profile = rec.profileDir; w.look.unread = STRANGER; await w.ds.stop(id, { why: 'user' }); await w.end();
    const start = async (unread) => { const n = desk(mod, dir); n.look.unread = unread; if (n.rec(id)) n.rec(id).endedAt = 1; await n.ds.adoptAll(); const out = { known: !!n.rec(id), stands: signedIn(profile) }; n.ds.shutdown(); return out; };
    return [await start(STRANGER), await start('')];
  };
  const [a, red] = await Promise.all([one(DS, 'old'), one(FORGOTTEN, 'old-red')]);
  ok(a[0].known && a[0].stands && !a[1].known && !a[1].stands, '① a profile left on a doubt keeps its record however old it is; the first start whose look is whole removes the profile, and then the record goes', a);
  ok(!red[0].known && red[0].stands && red[1].stands, 'RED — a record that goes by its age alone: the profile stands for good, and nothing knows of it', red);
});
const inTheMiddle = () => leg('① a hub that ends in the middle of a relaunch', async () => {
  // the look of the old session's end is not answered yet, and there the hub is gone: a second keeper starts over what the disk holds. `first` = the record as the write that names the relaunch left it
  const one = async (mod, tag) => {
    const dir = dirOf(tag), w = desk(mod, dir), rec = await w.up(), file = path.join(dir, DS.STORE_FILE); let first = null, go = null;
    w.onCommit = () => { const on = JSON.parse(fs.readFileSync(file, 'utf8')).apps[rec.id]; if (!first && on && on.replacedBy) first = { to: on.profileCarryTo || null, by: on.replacedBy }; };
    w.look = { unread: '', found: [], asked: 0, held: new Promise((r) => { go = r; }) };
    const asked = w.ds.relaunch(rec.id, { scale: 2 }, {}).catch((e) => String((e && e.message) || e));
    await untilFact(() => w.look.asked > 0, 'the look of its end is asked for');
    const later = await started(mod, dir, rec.id);
    go(); await asked; await w.end(); return { first, later };
  };
  const [a, red, redL] = await Promise.all([one(DS, 'middle'), one(BY_WHO, 'middle-red'), one(LATE_MARK, 'middle-late')]);
  ok(!!a.first && a.first.to === a.first.by && a.later.stands && !a.later.removed, '① a hub that ends in the middle of a relaunch: the mark was written with the relaunch itself, and the next start leaves the profile, the one copy of its sign-ins', a);
  ok(!red.later.stands, 'RED — a mark that counts only where «relaunch» was written as the end: the next start removes the one copy', red);
  ok(!!redL.first && redL.first.to === null, 'RED — a mark set after the write: a hub that ends there leaves a relaunch nobody knows of', redL);
});
const stillThat = () => leg('① who is signalled', async () => {
  const one = async (mod, tag) => {
    const w = desk(mod, dirOf(tag)), rec = await w.up(), own = sleeper(), other = sleeper(), start = D.procStart(own.pid);
    w.look.found = [[rec.id, own.pid, start], [rec.id, other.pid, start - 1]];
    await w.ds.stop(rec.id, { why: 'user' });
    const out = { own: own.signalCode, other: other.signalCode, otherAlive: D.pidAlive(other.pid) }; await untilFact(() => own.exitCode !== null || own.signalCode !== null, 'what the session left has ended'); out.own = own.signalCode; await w.end(); return out;
  };
  const [a, red] = await Promise.all([one(DS, 'that'), one(ANY_NUMBER, 'that-red')]);
  ok(a.own === 'SIGTERM' && a.other === null && a.otherAlive, '① of the two processes a look names, the one it read is ended; the one whose number is another process by now is left alone', a);
  ok(red.own === 'SIGTERM' && !red.otherAlive, 'RED — a number alone ends a stranger', red);
});
const oneLook = () => leg('① two ticks', async () => {
  const one = async (mod, tag) => { const w = desk(mod, dirOf(tag)); await w.up(); w.look.asked = 0; await Promise.all([w.ds.tick(), w.ds.tick()]); const n = w.look.asked; await w.end(); return n; };
  const [n, red] = await Promise.all([one(DS, 'tick'), one(NO_SLOT, 'tick-red')]);
  ok(n === 1, '① two ticks at once ask for one look', n);
  ok(red === 2, 'RED — without the slot claimed before the wait: a second look beside the first', red);
});

// ── ② the look itself ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = 5000000, MARK = 'A=1';   // above every number a machine gives a process
let folders = 0;
function folder(tag) { const root = path.join(SCR, `${tag}-${++folders}`); fs.mkdirSync(path.join(root, 'self'), { recursive: true }); fs.writeFileSync(path.join(root, 'self', 'stat'), '1 (node) S'); fs.writeFileSync(path.join(root, 'self', 'comm'), 'node\n'); return root; }
function row(root, n, { comm = 'node', state = 'S', start = 9000 + n, env = [MARK], cmd = ['node', 'x.js'], held = false } = {}) {
  const d = path.join(root, String(P + n)), uid = process.getuid(), nul = (l) => l.map((x) => x + '\0').join(''); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'comm'), comm + '\n'); fs.writeFileSync(path.join(d, 'status'), `Name:\t${comm}\nUid:\t${uid}\t${uid}\t${uid}\t${uid}\n`); fs.writeFileSync(path.join(d, 'cmdline'), nul(cmd));
  if (held) execFileSync('mkfifo', [path.join(d, 'environ')]); else fs.writeFileSync(path.join(d, 'environ'), nul(env));   // held: a pipe nobody writes to, as test-foreign-proc-reads has it
  fs.writeFileSync(path.join(d, 'stat'), `${P + n} (${comm}) ${[state, '1', String(P + n), ...Array(16).fill('0'), String(start), '0', '0'].join(' ')}\n`);
}
const ids = (w) => w.rows.map((r) => r.pid - P).join();
const NOT_AGAIN = /^1 process held an earlier reader until its bound \(pid 5000002\), not read again yet$/;
const MSRC = src('src/mark-carriers.js');
const starter = R('src/server/child-starter.js').childStarter();
let THROUGH = null;   // a folder whose process held one look and is remembered: asked for once more below, through the desktop's own door
const remembered = () => leg('② what is remembered', async () => {
  const held = async (mod, tag) => { const root = folder(tag); row(root, 3); row(root, 2, { held: true }); row(root, 1); const first = await mod.carriersOf([MARK], { procRoot: root, deadlineMs: 2500 }); return { root, first }; }, TREE = { carriersOf };   // the tree's own, whatever ③ lays over it meanwhile
  const FORGETS = M.load('src/mark-carriers.js', anchored(MSRC, 'for (const x of [a, b]) keepHeld(x.held, o.procRoot);', '', 'nothing is remembered'), 'forgets'); FORGETS.useStarter(starter);
  const BY_NUMBER = M.load('src/mark-carriers.js', anchored(MSRC, ' || startOf(h.pid, h.procRoot) !== h.start) {', ') {', 'remembered by its number alone'), 'by-number'); BY_NUMBER.useStarter(starter);
  const [a, b, red, redB, thru] = await Promise.all([held(TREE, 'held'), held(TREE, 'taken'), held(FORGETS, 'held-red'), held(BY_NUMBER, 'taken-red'), held(TREE, 'through')]); THROUGH = thru.root;
  for (const x of [a, red, thru]) row(x.root, 2);                       // the same process, readable now
  for (const x of [b, redB]) row(x.root, 2, { start: 9500 });     // its number is another process
  const ask = (mod, x, o = {}) => mod.carriersOf([MARK], { procRoot: x.root, deadlineMs: 20000, ...o });
  const [a2, b2, r2, rb2] = await Promise.all([ask(TREE, a), ask(TREE, b), ask(FORGETS, red), ask(BY_NUMBER, redB)]);
  ok(ids(a.first) === '1,3' && ids(a2) === '1,3' && NOT_AGAIN.test(a2.unread), '② a process that held one look is left out of the next, and that is said: never «nothing there»', { first: a.first, next: a2 });
  ok(ids(b2) === '1,2,3' && b2.unread === '', '…unless its number is another process by now: read as any other', b2);
  const last = await ask(TREE, a, { anew: true }), after = await ask(TREE, a);
  ok(ids(last) === '1,2,3' && last.unread === '' && ids(after) === '1,2,3' && after.unread === '', '…a last look reads it again, and one that was read is forgotten', { last, after });
  ok(ids(r2) === '1,2,3', 'RED — nothing remembered: the next look goes into it again', r2);
  ok(ids(rb2) === '1,3', "RED — remembered by its number alone: a stranger's process is passed over for it", rb2);
});
const halfLine = () => leg('② half a line', async () => {
  const cut = { stdout: `[${P + 1},9001,[0]]\n${P + 2}\n${String(P + 3).slice(0, 4)}`, timedOut: true }, w = MC.answerOf(cut, [MARK], 2500);
  ok(ids(w) === '1' && w.held === P + 2, '② a line that is cut before its end names nobody: the process that held the walk is the last one named whole', w);
  const red = M.load('src/mark-carriers.js', anchored(MSRC, "text.slice(0, text.lastIndexOf('\\n') + 1)", 'text', 'half a line is read'), 'half-line').answerOf(cut, [MARK], 2500);
  ok(red.held === Number(String(P + 3).slice(0, 4)), 'RED — half a number is taken for a process of its own', red);
});
const atTheBound = () => leg("② the agent's look", async () => {
  // the stand-in for the agent's one file: its first ask finds one, names the next and stands there; an ask that leaves one out is answered whole
  const real = ChildProcess.prototype.kill, told = new Map(), root = folder('agent');
  ChildProcess.prototype.kill = function (...a) { const kid = this.spawnargs.find((x) => told.has(x)); if (!kid) return real.apply(this, a); told.set(kid, this); return true; };   // a child the kernel does not let go: told to end, and it stays
  const one = async (tag, text, answers) => {
    const mod = M.load('src/mark-carriers.js', text, tag, { same: true }), kid = path.join(SCR, `${tag}.cjs`); told.set(kid, null);
    fs.writeFileSync(kid, `const { skip } = JSON.parse(process.argv[2]); if (skip) process.stdout.write('[${P + 3},9003,[0]]\\n{"scan":{"total":3,"scanned":3}}\\n'); else { process.stdout.write('[${P + 1},9001,[0]]\\n${P + 2}\\n'); setInterval(() => { }, 1000); }\n`);
    mod.useStarter(null, { args: [kid] });
    let done = null; const asked = mod.carriersOf([MARK], { procRoot: root, deadlineMs: 2500 }).then((w) => { done = w; });
    await untilFact(() => told.get(kid), `${tag}: the child was told to end at the bound`);
    if (answers) await untilFact(() => done, `${tag}: the look was answered`); else await sleep(1200);
    const child = told.get(kid), out = { answered: !!done, w: done, child: child.exitCode === null && child.signalCode === null };
    real.call(child, 'SIGKILL'); await asked; return out;
  };
  try {
    const [a, red] = await Promise.all([one('agent', MSRC, true), one('waits', anchored(MSRC, 'child.unref(); resolve({ stdout: got, timedOut: true }); }', 'child.unref(); }', "answered with the child's end alone"), false)]);
    ok(a.answered && a.child && ids(a.w) === '1,3' && /1 process held its reader until the bound \(pid 5000002\)/.test(a.w.unread), "② a paired machine's look is answered at its bound although its child has not gone: a stop there ends, with what was found till then", a);
    ok(!red.answered && red.child, "RED — an answer that waits for the child's end stands as long as the child does", red);
  } finally { ChildProcess.prototype.kill = real; }
});

// ── ③ a vault run: its values, and who refuses to be read ─────────────────────────────────────────────────────────────────────────────────
const vaultRun = () => leg('③ a vault run', async () => {
  const keep = MC.carriersOf, AGAIN = 41234, VSRC = src('src/server/vault-run-door.js'), files = ['--file', 'K=vault://mounts/m1/secretKey', '--', NODE, PRINTER, 'file', '$VAULT_FILE{K}'];
  const one = async (doorMod) => {
    const looks = []; let w = null, second = null;
    const list = () => fs.readdirSync(w.runRoot).filter((x) => x.startsWith(DOOR.RUN_DIR_PREFIX)).flatMap((d) => fs.readdirSync(path.join(w.runRoot, d)));
    const timers = { set: (fn, ms) => { if (ms === AGAIN) { second = fn; return { unref() { } }; } return setTimeout(fn, ms); }, clear: (h) => clearTimeout(h) };
    MC.carriersOf = async (marks, o) => { looks.push({ files: list(), anew: o.anew === true }); return { rows: [], unread: looks.length === 1 ? STRANGER : '', refused: looks.length === 1 ? 2 : 0 }; };
    try {
      w = await world({ doorMod, doorExtra: { lookAgainMs: AGAIN, timers } }); openRow(w);
      const { r } = await runAnswered(w, files), line = runLines(w).pop() || {}, first = list();
      if (second) { second(); await untilFact(() => list().length === 0, "the run's folder goes at the second look"); }
      return { ok: r.ok, printed: /^FILE /m.test(String(r.stdout || '')), looks, first, refused: line.straysRefused, unread: line.straysUnread, said: w.logs.filter((l) => /refuse/.test(l)), logs: w.logs.slice(-4) };
    } finally { MC.carriersOf = keep; }
  };
  const a = await one(DOOR);
  ok(a.ok === true && a.printed && a.looks.length === 2 && a.looks[0].files.join() === DOOR.OWNER_FILE, "③ a run's values are gone from the disk before the look for what it left is asked for: only the door's own mark stands", a);
  ok(a.looks.length === 2 && !a.looks[0].anew && a.looks[1].anew && a.first.join() === DOOR.OWNER_FILE, '…the second look reads again what held an earlier one, and only then the mark goes', a);
  ok(a.refused === 2 && a.unread === STRANGER && a.said.length === 0, '…processes that refuse to be read by anybody stand on its audit line, and the journal is not told of them', a);
  const red = await one(M.load('src/server/vault-run-door.js', anchored(VSRC, '    shredDir(rec.dir, { keepMark: true });\n    const look = (o)', '    const look = (o)', 'the values wait for the look'), 'values-wait'));
  ok(red.looks.length > 0 && red.looks[0].files.length > 1, "RED — an end that looks first leaves the run's values on the disk for as long as the look takes", red);
});

// ── ④ an attach says what it could not read; who hands the look its child ─────────────────────────────────────────────────────────────────
const attach = () => leg('④ an attach', async () => {
  const root = folder('attach'), sock = '/made/up/sockets/s1.sock', none = '/made/up/none'; row(root, 8, { comm: 'dtach', state: 'D', cmd: ['dtach', '-c', sock] });
  const said = async (mod) => { const keep = console.warn, out = []; console.warn = (...a) => { out.push(a.join(' ')); }; try { const w = await mod.resolveWrapperFilesAsync(none, 's9', sock, { procDir: root }); return { buf: w.buf, said: out.filter((l) => l.startsWith('[restore] s9: ')) }; } finally { console.warn = keep; } };
  const a = await said(WF), red = await said(M.load('src/server/wrapper-files.js', anchored(src('src/server/wrapper-files.js'), "if (buf) return { buf, sidecar: buf.replace(/\\.buf$/, '.json') };\n    sayNotRead(id, unread);", "if (buf) return { buf, sidecar: buf.replace(/\\.buf$/, '.json') };", 'the attach is silent'), 'silent'));
  ok(a.buf === path.join(none, 's9.buf') && a.said.length === 1 && a.said[0].includes(`could not be read (pid ${P + 8})`), '④ an attach that takes the expected name beside a dtach it could not read says so, as a start does', a);
  ok(red.said.length === 0, 'RED — an attach that keeps it to itself', red);
  row(root, 8, { comm: 'dtach', cmd: ['dtach', '-c', sock] });
  const hit = await CI.pidsMatchingCmdline(sock, { program: '/opt/bin/dtach', procRoot: root, waitMs: 0 });
  ok(hit.join() === String(P + 8) && hit.starts.get(P + 8) === 9008, "…and the scan at a conversation's end hands each process's start on with its number", { hit: [...hit], starts: [...hit.starts] });
});
const throughTheDoor = () => leg("② a session's last look", async () => {
  const PASSES_BY = M.load('src/desktop-display.js', anchored(src('src/desktop-display.js'), 'MC.carriersOf(list, { since, anew,', 'MC.carriersOf(list, { since,', 'the door keeps «anew» to itself'), 'passes-by');
  const ask = async (mod, anew) => { const w = await mod.environCensus(new Map([[MARK, 'one']]), { procRoot: THROUGH, anew }); return { pids: (w.get('one') || []).map((p) => p - P).join(), unread: w.unread }; };
  const red = await ask(PASSES_BY, true), plain = await ask(D, false), last = await ask(D, true);
  ok(plain.pids === '1,3' && NOT_AGAIN.test(plain.unread) && last.pids === '1,2,3' && last.unread === '', "② the desktop's own door hands «anew» on: a session's last look reads what held an earlier one, any other leaves it out and says so", { plain, last });
  ok(red.pids === '1,3', 'RED — a door that keeps it to itself: the last look leaves it out too', red);
});
const handed = () => leg('④ who hands the look its child', async () => {
  const has = (rel, text) => src(rel).split(text).length === 2;
  ok(has('src/agentd/agentd.js', "{ const MC = require('./../mark-carriers.js'); MC.useStarter(null, { args: [__filename, MC.CHILD_FLAG] }); }") && has('src/agentd/agentd.js', `if (process.argv.includes('${MC.CHILD_FLAG}')) { require('./../mark-carriers.js').childMain(`), "④ a paired machine's agent, one file, hands the look itself as its child, and answers when it is started as one");
  ok(has('src/server/vault-run-door.js', "\nMC.useStarter(require('./child-starter.js').childStarter());") && has('src/server/desktop-app-keeper.js', "\nrequire('../mark-carriers.js').useStarter(require('./child-starter').childStarter());"), '…and the hub hands it the starter at both doors: never a fork of the hub');
});

await Promise.all([carried(), unlocked(), removal(), notCarried(), remembersIt(), inTheMiddle(), stillThat(), oneLook(), remembered(), halfLine(), atTheBound(), vaultRun()]);
await throughTheDoor(); await attach(); await handed();   // …after them: ③ lays a look of its own over the module, and ④ reads the console
for (const w of desks) await w.end().catch(() => { });   // a leg that broke off leaves nothing of its own running
for (const c of kids) c.kill('SIGKILL');
ok(VW.fail === 0, 'the vault world over which the run was made says no fault of its own', VW.fail);
report();
