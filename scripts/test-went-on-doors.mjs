#!/usr/bin/env node
// A CONVERSATION WENT ON UNDER ANOTHER ID, AND FOUR PLACES STILL WENT BY THE EARLIER ONE (row B-f271). A resume may bring a conversation back under a new id. What is filed under the earlier one follows
// (rows B-9bf6, B-3a0a, B-8893, B-f2a0); these four held the id themselves, over a wait or in a record of their own. Each claim has a red copy beside it.
//   ① who waits for a sign-in (src/server/connections-store.js, src/server/connection-engine.js): the row follows; a name held over a wait is asked anew before it is used
//   ② a restart after an unexpected end (src/server/unexpected-exit.js): whoever carries the conversation on is seen, its item goes by the key it has now, and it is restarted once, whatever it is called
//   ③ a comment for a document whose owner stopped (src/server/doc-engine.js): it goes to the conversation that was noted, by what that one is called now
// The fourth, the pool's own start of one it moved: scripts/test-bound-move-doors.mjs ⑥.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (f) => path.join(ROOT, f), text = (f) => fs.readFileSync(at(f), 'utf8');
const { ok, report } = checker(), WD = armWatchdog({ capMs: 60e3 }), part = (t) => { console.log(t); WD.section(t.slice(0, 1)); };
const base = scratch('went-on-doors'); fs.rmSync(base, { recursive: true, force: true }); fs.mkdirSync(base, { recursive: true }); process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch { } });
const CS = 'src/server/connections-store.js', CE = 'src/server/connection-engine.js', UE = 'src/server/unexpected-exit.js', DE = 'src/server/doc-engine.js', TW = 'src/server/task-groups-wiring.js';
const LIST = require(at('src/server/id-changes-store.js')), SG = require(at('src/server/spend-guard.js')), WO = require(at('src/write-origin.js')), HOLDS = require(at('src/store-read-hold.js')), J = JSON.stringify;
const MC = mutantCopies('went-on-doors', ROOT), cut = (f, tag, ...pairs) => MC.load(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), text(f)), tag);
const X = 'aaaaaaaa-1111-4000-8000-000000000001', Y = 'bbbbbbbb-2222-4000-8000-000000000002', C = 'cccccccc-3333-4000-8000-000000000003';
const same = (a, b) => J(a) === J(b);
const nameOf = (id) => ({ [X]: 'X', [Y]: 'Y', [C]: 'C' }[String(id).replace(/^claude:/, '')] || String(id)), names = (l) => (l || []).map(nameOf).join('');
const until = async (fact) => { for (const end = Date.now() + 5000; !fact() && Date.now() < end;) await new Promise((r) => setTimeout(r, 5)); return fact(); };
const turns = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const none = { log() { }, warn() { }, error() { }, info() { } };

part('① who waits for a sign-in');
{
  const DECL = { label: 'Stand-in gate', command: 'vs-standin-gate', verbs: { status: ['standin-state'], signIn: ['standin-enter'], renew: ['standin-refresh'], afterSignIn: [['standin-pull']] },
    statusReading: { signedIn: { fields: ['standin_holder', 'standin_ticket'] }, signedOut: { exits: [3] }, account: 'standin_holder' }, approvalLine: { before: 'vs-standin-gate: kindly confirm the stand-in at', codeWord: 'standinkey' }, approvalHost: 'gate.example.test', env: [] };
  // a press is its own chain's (test-connection-wake: r11354 S4); the stand-in child ends inside it
  const pressIn = (fn) => new Promise((res, rej) => setImmediate(() => { Promise.resolve().then(fn).then(res, rej); }));
  /** the real store and the real engine over one folder, the list of the changed ids, a ladder that records whom it told and bills nothing. `on` = { <a wait>: what happens in it, once } */
  const desk = async (dir, { mods = {}, waits = [X], on = {}, refuse = false, keeps = true, lands = true, signedIn = true } = {}) => {
    fs.mkdirSync(dir, { recursive: true });
    const w = { told: [], kept: [], asked: [], dir, onSpawn: null, clock: 1000 }, happens = (k) => { const f = w.set && on[k]; if (f) { on[k] = null; f(w); } };   // `set`: the scene stands, what comes in a wait comes from here on
    const writer = { dirty: (f, o) => { if (w.dead) return; const b = o.produce(); if (b) fs.writeFileSync(f, b); if (o.onWritten) o.onWritten(true); }, durable: async () => { happens('its leaving goes to the disk'); await null; return w.lands !== false; } };
    w.list = LIST.create({ dataDir: dir, writer, log() { } }); w.store = (mods[CS] || require(at(CS))).create({ dataDir: dir, writer, idChanges: w.list, log: none });
    w.change = (from, to) => { w.list.add({ from, to, at: ++w.clock, program: 'claude' }); w.store.followIds(); };
    const ladder = { deliverToConversation: async (cid, _t, o) => { w.told.push(`${nameOf(cid)} ${o.spendReason === 'connection-approved' ? 'attended' : 'gated'}`); happens('it is being told'); await null; return refuse ? { ok: false, refused: 'spend', why: 'hour-cap' } : { ok: true }; }, stashFor: (cid) => { if (keeps) w.kept.push(nameOf(cid)); return { stored: keeps }; } };
    w.E = (mods[CE] || require(at(CE))).create({ store: w.store, getDeliver: () => ladder, getAdmits: () => (_id, c) => { w.asked.push(nameOf(c)); return true; }, serverSetting: (k) => (k === 'connections.cliLogins' ? true : undefined), env: { PATH: '/bin', HOME: dir }, log: none,
      ask: async () => ({ kind: 'path', path: '/bin/vs-standin-gate', shellPath: '/bin' }), starter: () => ({ run: async (_f, argv) => { if (argv[0] === 'standin-state') happens('its sign-in is read'); return signedIn ? { started: true, code: 0, stdout: '{"standin_holder":"stand-in","standin_ticket":"yes"}' } : { started: true, code: 3, stdout: '' }; } }),
      childProcess: { spawn: () => { const c = Object.assign(new EventEmitter(), { stdout: null, stderr: null, kill() { } }); if (w.onSpawn) w.onSpawn(c); return c; } } });
    const have = w.store.list().connections[0]; if (have) w.id = have.id; else { const made = await w.store.declare(DECL); if (!made.ok) throw new Error(`the scene: ${made.error}`); w.id = made.row.id; for (const c of waits) w.store.noteWaiter(w.id, c); }
    w.lands = lands; w.set = true; w.waiting = () => names((w.store.get(w.id) || { waiters: [] }).waiters); w.out = () => `${w.told.join()}${w.kept.length ? ` kept for ${w.kept.join()}` : ''}; waits: ${w.waiting() || 'nobody'}`;
    /** another road says «signed in»: the wake by the gated twin; its wait for the ledger is a wait too */
    w.gated = async () => { const keep = SG.whenLedgerHasRoom; SG.whenLedgerHasRoom = async () => { happens('the ledger lands'); await null; }; try { await w.E.wakeGated(w.id); } finally { SG.whenLedgerHasRoom = keep; } return w.out(); };
    /** the person's press on what the button counted, and what comes while the approval is given */
    w.press = async (shown, meanwhile = () => { }) => { let close; const over = new Promise((r) => { close = r; }); w.onSpawn = (c) => { over.then(() => c.emit('close', 0, null)); };
      await pressIn(() => w.E.signIn(w.id, { pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }), shown })); meanwhile(w); close(); await until(() => w.store.get(w.id).lastWake); const l = w.store.get(w.id).lastWake || {}; return `${w.out()}; later ${l.later}, dropped ${l.dropped}`; };
    return w;
  };
  let k = 0; const fresh = (o) => desk(path.join(base, `desk-${++k}`), o), XY = (w) => w.change(X, Y);
  const DEAF = { [CS]: cut(CS, 'deaf', ['    followIds() { if (ids && !hold.held()) followIds(); },', '    followIds() { },']) };

  // the change, and then the sign-in
  const after = async (o) => { const w = await fresh(o); XY(w); return w.gated(); }, g = await after(), gRed = await after({ mods: DEAF });
  ok(g === 'Y gated; waits: nobody', 'it waits, goes on under another id, and the sign-in is done: it is told, under the id it has', g);
  ok(gRed === 'X gated; waits: nobody', 'RED (the list of who waits does not follow): the word goes to the id that nobody has any more', gRed);
  const both = await fresh({ waits: [X, C, Y] }); XY(both); const own = await fresh(); XY(own); own.store.noteWaiter(own.id, X); const ownOut = await own.gated();
  ok(both.waiting() === 'YC' && ownOut === 'Y gated,X gated; waits: nobody', 'one that waits under both ids waits once, at the first place; and the earlier id, opened again as a conversation of its own, waits for itself', { both: both.waiting(), ownOut });

  // the button counts, and posts, what the page's own copy of the row says
  const page = async (mods) => { const w = await fresh({ mods }); XY(w); return `${w.waiting()}, the page has ${names(w.store.sync.data[w.id].waiterIds)}`; }, pg = await page(), pgRed = await page({ [CS]: cut(CS, 'page-not-told', ['if (on(r)) { k++; sync.set(r.id, mirror(r)); }', 'k += on(r);']) });
  ok(pg === 'Y, the page has Y' && pgRed === 'Y, the page has X', 'the page is told who waits now (RED: its button counts and posts the earlier id, which waits no more, and the press wakes nobody as attended)', { pg, pgRed });

  // the one hook of an id change asks it, and says in its line what went, or that it waits for the read
  const hook = async ({ mod = require(at(TW)), held = false } = {}) => {
    const w = await fresh(), said = []; mod.followIdChange({ session: { backend: 'claude' }, oldId: X, newId: Y, copy: true }, { activeSessions: new Map(), changes: w.list, signIns: () => (held ? { ...w.store, held: () => true } : w.store), keyOf: (_s, id) => `claude:${id}`, log: (l) => said.push(l) });
    return `${w.waiting()}: ${/, (\d+ waits for a sign-in)/.exec(said.join())?.[1] || /(who waits for a sign-in \([^)]*\))/.exec(said.join())?.[1] || 'not said'}`;
  };
  const hk = [await hook(), await hook({ held: true }), await hook({ mod: cut(TW, 'hook-without-it', ['  if (c && signIns) {', '  if (false) {']) })];
  ok(J(hk) === J(['Y: 1 waits for a sign-in', 'X: who waits for a sign-in (held, moves when it reads)', 'X: not said']), 'the hook of an id change asks the connections, and says what went or that it waits for the read (RED, the hook without that step: nobody goes on)', hk);
  const srv = text('server.js'), made = srv.indexOf('const idChanges = '), built = srv.indexOf('const connections = require(');
  ok(made > 0 && built > made && srv.includes('grants, log: console, idChanges }); syncStores.connections = connections.sync;') && srv.includes('.provide({ signInWaiters: () => connections });') && text(TW).includes("signIns: () => require('./conversation-ops.js').callOp('signInWaiters'),"), 'the hub hands the connections the list of the changed ids, made before them, and hands them to the hook', { made, built });

  // behind a hold and a start
  const heldOver = async (tag, mods = {}) => {
    const dir = path.join(base, tag), f = path.join(dir, 'connections.json'), one = await desk(dir); one.dead = true; fs.renameSync(f, `${f}.kept`); fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'x'), 'x');
    const list = LIST.create({ dataDir: dir, writer: { dirty: (p, o) => fs.writeFileSync(p, o.produce()) }, log() { } }), two = (mods[CS] || require(at(CS))).create({ dataDir: dir, writer: { dirty() { }, durable: async () => true }, idChanges: list, log: none });
    const held = two.held(); list.add({ from: X, to: Y, at: 5000, program: 'claude' }); two.followIds(); fs.rmSync(f, { recursive: true }); fs.renameSync(`${f}.kept`, f);
    await HOLDS.readAgainOf('connections.json'); await until(() => !two.held()); const lift = names((two.get(one.id) || { waiters: [] }).waiters);   // that hub ends with nothing of it on the disk
    const three = await desk(dir, { mods }), start = three.waiting(), number = JSON.parse(fs.readFileSync(f, 'utf8')).followed; return { held, start, lift, number };
  };
  const h = await heldOver('desk-held'), hRed = await heldOver('desk-held-red', { [CS]: cut(CS, 'deaf-at-the-read', ['place = { followed: doc ? doc.followed : undefined }; followIds(); }', 'place = { followed: doc ? doc.followed : undefined }; }']) });
  ok(h.held && h.start === 'Y' && h.number === 5000 && h.lift === 'Y', 'the connections could not be read at the change: they follow at their lift, and at the next start where that hub had ended, with the number of the change in their own file', h);
  ok(hRed.start === 'X' && hRed.lift === 'X', 'RED (not asked where the file becomes the memory): it waits under the earlier id for good', hRed);

  // the LIST could not be read at a start, and reads again in the same life: only then has the change its number, and it goes into the connections' own file
  const listLate = async (mods = {}) => {
    const dir = path.join(base, `desk-list-late-${mods[CS] ? 'red' : 'on'}`), f = path.join(dir, 'id-changes.json'), one = await desk(dir); one.change(C, 'dddddddd-4444-4000-8000-000000000004'); one.dead = true; one.list.stop();
    const bytes = fs.readFileSync(f); fs.rmSync(f); fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'x'), 'x'); const two = await desk(dir, { mods }), held = !two.list.lasts(); two.clock = 5000; XY(two); const then = two.waiting();
    fs.rmSync(f, { recursive: true }); fs.writeFileSync(f, bytes); await HOLDS.readAgainOf('id-changes.json'); await until(() => two.list.lasts()); two.store.noteWaiter(two.id, X); two.dead = true; two.list.stop();   // …and X, opened again, waits for itself
    return `${held ? 'held' : 'read'}, ${then}; the next start: ${(await desk(dir, { mods })).waiting()}`;
  };
  const ll = await listLate(), llRed = await listLate({ [CS]: cut(CS, 'deaf-to-the-list', ['() => { if (!(hold.held && hold.held())) followIds(); }, { loses: true }', '() => { }, { loses: true }']) });
  ok(ll === 'held, Y; the next start: YX' && llRed === 'held, Y; the next start: Y', 'the list of the changes was read late: the number of what the connections had followed meanwhile is written then, and whoever has opened the earlier id again and waits is left alone (RED, not asked at that read: the next start follows the same change once more)', { ll, llRed });

  // a row this release cannot read is written back beside the number: it follows too
  const later1 = async (mods) => { const dir = path.join(base, `desk-later-row-${mods ? 'red' : 'on'}`), f = path.join(dir, 'connections.json'); await desk(dir); const doc = JSON.parse(fs.readFileSync(f, 'utf8')); doc.connections.push({ id: 'cn-0123456789ab', form: 'of a later release', waiters: [X] }); fs.writeFileSync(f, J(doc));
    const w = await desk(dir, { mods }); XY(w); return JSON.parse(fs.readFileSync(f, 'utf8')).connections.map((r) => `${r.form || 'read'}: ${names(r.waiters)}`).join(); };
  const lr = await later1(), lrRed = await later1({ [CS]: cut(CS, 'kept-row-left', ["for (const r of kept) if (r && typeof r === 'object') k += on(r);", '']) });
  ok(lr === 'read: Y,of a later release: Y' && lrRed === 'read: Y,of a later release: X', 'a connection of a form this release cannot read goes back with who waits by its present id, for the number beside it says so (RED: it is passed for good)', { lr, lrRed });
  // an older version writes that file without its number: once the change is on the disk in it, nobody remembers it for that file any more
  const olderOne = async (mods) => { const dir = path.join(base, `desk-older-${mods ? 'red' : 'on'}`), f = path.join(dir, 'connections.json'), one = await desk(dir, { mods }); XY(one); one.dead = true; const doc = JSON.parse(fs.readFileSync(f, 'utf8')), had = Number.isSafeInteger(doc.followed); delete doc.followed; doc.connections[0].waiters = [X]; fs.writeFileSync(f, J(doc)); return `${had ? 'numbered' : 'no number'}, then ${(await desk(dir, { mods })).waiting()}`; };
  const oo = await olderOne(), ooRed = await olderOne({ [CS]: cut(CS, 'landing-unsaid', [' if (ok && ids) ids.landed(place, number);', '']) });
  ok(oo === 'numbered, then X' && ooRed === 'numbered, then Y', 'an older version ran in between and let the earlier id, opened again, wait: it waits for itself (RED, the landing not told to the list: it is taken for the one that went on)', { oo, ooRed });
  // …and not before: a write that was on its way when the id changed lands without that change, the hub ends, and an older version writes the file anew without its number
  const onItsWay = async (tag, mods = {}) => { const dir = path.join(base, `desk-on-its-way-${tag}`), f = path.join(dir, 'connections.json'), one = await desk(dir); one.dead = true; const list = LIST.create({ dataDir: dir, writer: { dirty: (p, o) => fs.writeFileSync(p, o.produce()) }, log() { } }), way = [];
    const two = (mods[CS] || require(at(CS))).create({ dataDir: dir, writer: { dirty: (p, o) => { const b = o.produce(); way.push(() => { fs.writeFileSync(p, b); o.onWritten(true); }); }, durable: async () => true }, idChanges: list, log: none }); two.noteWaiter(one.id, C); list.add({ from: X, to: Y, at: 5000, program: 'claude' }); two.followIds(); way[0]();
    const doc = JSON.parse(fs.readFileSync(f, 'utf8')), was = names(doc.connections[0].waiters); delete doc.followed; fs.writeFileSync(f, J(doc)); return `${way.length} writes, ${was} on the disk, then ${(await desk(dir, { mods })).waiting()}`; };
  const ow = await onItsWay('on'), owRed = await onItsWay('red-of-before', { [CS]: cut(CS, 'landing-of-before', ['ids.landed(place, number);', 'ids.landed(place);']) }), owLost = await onItsWay('red-not-remembered', { [CS]: cut(CS, 'number-not-remembered', ['if (!(hold.held && hold.held())) followIds(); }, { loses: true })', 'if (!(hold.held && hold.held())) followIds(); })']) });
  ok(ow === '2 writes, XC on the disk, then YC' && owRed === '2 writes, XC on the disk, then XC' && owLost === owRed, 'a landing says no more than what was in its bytes: the change that came behind them is followed at the next start (RED, the number of now taken for theirs, and RED, a file that loses its number not remembered: the word goes to the earlier id)', { ow, owRed, owLost });
  // no connection at all: the number goes to the disk all the same: whoever waits in one that is declared later is of after the change
  const noneYet = async (mods = {}) => { const dir = path.join(base, `desk-none-${mods[CS] ? 'red' : 'on'}`); fs.mkdirSync(dir, { recursive: true }); let n = 0; const list = LIST.create({ dataDir: dir, writer: { dirty: (p, o) => fs.writeFileSync(p, o.produce()) }, log() { } }), s = (mods[CS] || require(at(CS))).create({ dataDir: dir, writer: { dirty: (p, o) => { n++; fs.writeFileSync(p, o.produce()); o.onWritten(true); }, durable: async () => true }, idChanges: list, log: none });
    list.add({ from: X, to: Y, at: 5000, program: 'claude' }); s.followIds(); const asked = n, f = path.join(dir, 'id-changes.json'), bytes = fs.readFileSync(f); list.stop();
    // the next start cannot read the list; a connection is declared and X, opened again, waits for its sign-in; the start behind that one reads everything
    fs.rmSync(f); fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'x'), 'x'); const two = await desk(dir, { mods }), held = !two.list.lasts(); two.dead = true; two.list.stop(); fs.rmSync(f, { recursive: true }); fs.writeFileSync(f, bytes);
    return `${asked} writes; ${held ? 'held' : 'read'}, then ${(await desk(dir, { mods })).waiting()}`; };
  const ny = await noneYet(), nyRed = await noneYet({ [CS]: cut(CS, 'none-remembered', ['if (ids.follow(place, goesOn).save) land(', 'if (ids.follow(place, goesOn).save && (rows.size || kept.length)) land(']) });
  ok(ny === '1 writes; held, then X' && nyRed === '0 writes; held, then Y', 'where no connection is declared their file gets the number of a change too, and the earlier id that waits in one declared later waits for itself, also where that start could not read the list (RED, no write where there is nothing: the word would go to the one that left)', { ny, nyRed });
  // a file that appears behind the start (a copy put back) is followed from its own number; a name held meanwhile is not called on twice
  const appears = async (mods = {}) => {
    const dir = path.join(base, `desk-appears-${mods[CS] ? 'red' : 'on'}`), f = path.join(dir, 'connections.json'); await desk(dir); const bytes = fs.readFileSync(f); fs.rmSync(f);
    const list = LIST.create({ dataDir: dir, writer: { dirty() { } }, log() { } }), two = (mods[CS] || require(at(CS))).create({ dataDir: dir, writer: { dirty: (_p, o) => { if (!fs.existsSync(f)) { fs.writeFileSync(f, bytes); o.onWritten(false, { code: 'EEXIST' }); return; } fs.writeFileSync(f, o.produce()); o.onWritten(true); }, durable: async () => true }, idChanges: list, log: none });
    list.add({ from: X, to: Y, at: 5000, program: 'claude' }); two.followIds(); const mark = two.mark(), held = two.held(); await HOLDS.readAgainOf('connections.json'); await until(() => !two.held());
    return `${held ? 'held' : 'never held'}: ${names(two.list().connections.flatMap((r) => r.waiterIds))} waits, X is ${nameOf(two.calledNow(X, mark))}`;
  };
  const ap = await appears(), apRed = await appears({ [CS]: cut(CS, 'went-twice', ['if (!went.some((w) => w[2] === n)) {', '{']) });
  ok(ap === 'held: Y waits, X is X' && apRed === 'held: Y waits, X is Y', 'the connections\' file appears after the change was followed: its waiter follows, and an earlier id opened again since, whose name somebody holds, stays itself (RED, the change noted twice: that one is called by the other\'s id)', { ap, apRed });

  // THE CHANGE INSIDE A WAKE: whatever wait it falls into, the one that goes on is told, or waits
  const AGAIN = (tag, a) => ({ [CE]: cut(CE, tag, [a, a.replace('again();', '')]) });
  const WAITS = [
    ['the ledger lands', {}, 'Y gated; waits: nobody', AGAIN('no-again-1', '    again();\n    let admitted'), '; waits: Y', 'nobody is told, and the waiter stands there till the next reading'],
    ['its leaving goes to the disk', {}, 'Y gated; waits: nobody', AGAIN('no-again-2', '    again();   // its leaving'), 'X gated; waits: nobody', 'the earlier id is told'],
    ['it is being told', { refuse: true }, 'X gated kept for Y; waits: nobody', AGAIN('no-again-3', '    again();   // (what the delivery'), 'X gated kept for X; waits: nobody', 'the words wait for the earlier id'],
    ['it is being told', { refuse: true, keeps: false }, 'X gated; waits: Y', AGAIN('no-again-4', '    again();   // (what the delivery'), 'X gated; waits: X', 'told nothing, kept nowhere, and the earlier id waits'],
    ['its leaving goes to the disk', { lands: false }, '; waits: Y', { [CS]: cut(CS, 'put-back-as-it-was', ['is = api.calledNow(c, m);', 'is = c;']) }, '; waits: X', 'its leaving could not be written, and it waits again by the id it had'],
  ];
  for (const [wait, o, now, mods, red, words] of WAITS) {
    const run = async (more = {}) => (await fresh({ ...o, ...more, on: { [wait]: XY } })).gated(), got = [await run(), await run({ mods })];
    ok(got[0] === now && got[1] === red, `the id changes while ${wait}${o.refuse ? (o.keeps === false ? ', which is refused and kept nowhere' : ', which is refused') : ''}${o.lands === false ? ', which fails' : ''}: ${now} (RED, the name not asked anew: ${words})`, got);
  }
  // …and while the one before it is told
  const LOOPS = [
    ['the gated wake', 'for (const was of row.waiters) { const c = isNow(was, m0);', 'for (const was of row.waiters) { const c = was;', (w) => w.gated(), 'C gated,Y gated; waits: nobody', 'C gated; waits: Y'],
    ['the press\'s own set', 'for (const was of set) { const c = isNow(was, m0);', 'for (const was of set) { const c = was;', (w) => w.press([C, X]), 'C attended,Y attended; waits: nobody; later 0, dropped 0', 'C attended; waits: Y; later 0, dropped 0'],
    ['those that came after the press', 'for (const was of later) { const c = isNow(was, m1);', 'for (const was of later) { const c = was;', (w) => w.press([]), 'C gated,Y gated; waits: nobody; later 2, dropped 0', 'C gated; waits: Y; later 2, dropped 0'],
  ];
  for (const [i, [what, a, b, go, now, red]] of LOOPS.entries()) {
    const run = async (mods = {}) => go(await fresh({ waits: [C, X], mods, on: { 'it is being told': XY } })), got = [await run(), await run({ [CE]: cut(CE, `loop-${i}`, [a, b]) })];
    ok(got[0] === now && got[1] === red, `${what}: the second one's id changes while the first is told, and it is told in its turn (RED, by the name it had: ${got[1]})`, got);
  }
  // the set a press fixed is one of conversations
  const pressed = async (mods) => (await fresh({ mods })).press([X], XY), p = await pressed(), pRed = await pressed({ [CE]: cut(CE, 'set-of-ids', ['l.wakeSet = [...new Set((l.wakeSet || []).map((c) => isNow(c, l.wakeMark)))];', '']) });
  ok(p === 'Y attended; waits: nobody; later 0, dropped 0', 'the button counted it, and its id changes while the person approves: it is woken as attended, by that press', p);
  ok(pRed === 'Y gated; waits: nobody; later 1, dropped 0', 'RED (the set as it was fixed): it counts as one that began to wait after the press', pRed);
  const twoIds = async (mods) => (await fresh({ mods, waits: [X, Y], refuse: true, keeps: false })).press([X, Y], XY), ti2 = await twoIds(), ti2Red = await twoIds({ [CE]: cut(CE, 'one-by-two-names', ['l.wakeSet = [...new Set((l.wakeSet || []).map((c) => isNow(c, l.wakeMark)))];', 'l.wakeSet = (l.wakeSet || []).map((c) => isNow(c, l.wakeMark));']) });
  ok(ti2 === 'Y attended; waits: Y; later 0, dropped 0' && ti2Red === 'Y attended,Y attended; waits: Y; later 0, dropped 0', 'the button counted it by both of its ids, and the word is refused: it is tried once by that press, and waits (RED, a name for each: twice)', { ti2, ti2Red });
  // …also while it is told by that very press: refused and kept nowhere, it waits again, and has had its try
  const inPress = async (mods) => (await fresh({ mods, refuse: true, keeps: false, on: { 'it is being told': XY } })).press([X]), ip = await inPress(), ipRed = await inPress({ [CE]: cut(CE, 'set-called-once', ['const now0 = store.get(id), m1 = asNow();', 'const now0 = store.get(id), m1 = markNow();']) });
  ok(ip === 'X attended; waits: Y; later 0, dropped 0' && ipRed === 'X attended,Y gated; waits: Y; later 1, dropped 0', 'its id changes while that press tells it, and the word is refused: it waits under the id it has, and that press is over for it (RED, the set not called anew behind its loop: it counts as one that came after the press, and is tried a second time)', { ip, ipRed });
  // …and an id that waits no more is nobody's: it may have gone on long ago, and who has begun to wait under its later id since was not counted
  const later = async (mods) => { const w = await fresh({ mods }); XY(w); return w.press([X]); }, lt = await later(), ltRed = await later({ [CE]: cut(CE, 'posted-by-its-later-id', ['.map((c) => String(c)).filter(Boolean))].slice(0, CM.LIMITS.waiters) : [];', '.map((c) => isNow(String(c), 0)).filter(Boolean))].slice(0, CM.LIMITS.waiters) : [];']) });
  ok(lt === 'Y gated; waits: nobody; later 1, dropped 1' && ltRed === 'Y attended; waits: nobody; later 0, dropped 0', 'the button names an id that does not wait: it is dropped, and whoever waits is woken by the gated twin (RED, taken for the one that goes by another id now: attended, though this press did not count it)', { lt, ltRed });
  // one whose own read said «signed in» is not told what it just read
  const reads = async (mods) => { const w = await fresh({ mods, on: { 'its sign-in is read': XY } }); await w.E.read(w.id, 'agent', { reader: X }); await until(() => !w.store.get(w.id).waiters.length); await turns(); return w.out(); };
  const rd = await reads(), rdRed = await reads({ [CE]: cut(CE, 'reader-by-its-id', ['isNow(who, mark) === c)', 'who === c)']) });
  ok(rd === '; waits: nobody' && rdRed === 'Y gated; waits: nobody', 'its own read finds the sign-in done, and its id changed meanwhile: it leaves the list and is told nothing (RED, by the id that asked: it is told what it has just read)', { rd, rdRed });
  const twoRead = async (mods) => { const w = await fresh({ mods, on: { 'its sign-in is read': (w1) => { XY(w1); w1.store.noteWaiter(w1.id, X); w1.E.read(w1.id, 'agent', { reader: X }); } } }); await w.E.read(w.id, 'agent', { reader: X }); await until(() => !w.store.get(w.id).waiters.length); await turns(); return w.out(); };
  const tr = await twoRead(), trRed = await twoRead({ [CE]: cut(CE, 'a-reader-a-name', ['if (!l.some(([w, m]) => w === id && m === mark)) l.push([id, mark]); return l; };', 'const i = l.findIndex(([w]) => w === id); if (i >= 0) l[i][1] = mark; else l.push([id, mark]); return l; };']) });
  ok(tr === '; waits: nobody' && trRed === 'Y gated; waits: nobody', 'inside one reading it goes on under another id, and the earlier id, opened again, asks too: both have read it themselves, and nobody is told (RED, one entry a name: the first of them is told what it has just read)', { tr, trRed });
  // …and one whose own run was refused waits by the id it has when the reading answers
  const reports = async (mods) => { const w = await fresh({ mods, waits: [], signedIn: false, on: { 'its sign-in is read': XY } }); await w.E.agentReport(w.id, { kind: 'failed', conversation: X, conversationName: 'alpha' }); return w.waiting(); };
  const rp = await reports(), rpRed = await reports({ [CE]: cut(CE, 'reported-as', ['    if (conversation) conversation = isNow(String(conversation), mark);   // row B-f271\n', '']) });
  ok(rp === 'Y' && rpRed === 'X', 'its command met a sign-in that is over, and its id changed while that was read: it waits by the one it has (RED: by the one it had)', { rp, rpRed });
}

part('② a restart after an unexpected end');
{
  let n = 0;
  /** X ends in the middle of a turn; `scene(w)` says what comes. → whom a page was asked to start, and the items: the words' name and whose they are */
  const crash = (scene, mod = require(at(UE))) => {
    const id = (c) => `${c}-${n}`, w = { id, mod, asked: [], items: [], L: new Map(), t: 1e6, pages: [{ readyState: 1, send: (m) => w.asked.push(JSON.parse(m).session.backendSessionId.replace(/-\d+$/, '')) }] }; n++;
    const word = (i) => mod.HEALS.find((o) => mod.TEXTS[o] === i.i18n.text.key) || 'other';
    mod.install({ userTodos: { add: (key, i) => { w.items.push(`${word(i)} ${key.replace(/^claude:/, '').replace(/-\d+$/, '')}`); return { id: 'i' }; } }, sessionKeyFor: (s) => `claude:${s.claudeSessionId}`, activeSessions: w.L, clients: () => w.pages, log: none, now: () => w.t, landMs: 60e3 });
    w.ends = (c, more = {}, facts = { code: 1 }) => { w.L.delete(`w-${c}`); return mod.onExit({ backend: 'claude', claudeSessionId: id(c), backendSessionId: id(c), name: 'the one', mode: 'chat', ...more }, `w-${c}`, facts, { midTurn: true }); };
    /** somebody starts it again, and it goes on as `c`: that session says itself from whom it goes on */
    w.goesOn = (c, from, over = {}) => { w.t += 1000; const s = { backend: 'claude', claudeSessionId: id(c), backendSessionId: id(c), copiedFrom: [id(from)], name: 'the one', mode: 'chat', createdAt: w.t, ...over }; w.L.set(`w-${c}`, s); return s; };
    w.later = (ms) => { w.t += ms; mod.tick(); }; scene(w); mod.install({}); return `asked: ${w.asked.join() || 'nobody'}; ${w.items.join() || 'no item'}`;
  };
  const NOT_SEEN = cut(UE, 'carrier-not-seen', ["{ const on = goesOnAs(entry); if (on) { pending.delete(cid); file({ ...entry, key: keyOfNow(on, entry) }, 'respawned'); continue; } }", '']);
  const lands = (w) => { w.ends('x'); w.goesOn('y', 'x'); w.later(1000); w.later(61e3); }, a = crash(lands), aRed = crash(lands, NOT_SEEN);
  ok(a === 'asked: x; respawned y' && aRed === 'asked: x; failed x', 'the page starts it again and it goes on under another id: For you says that it was restarted, under the id it has (RED, looked for by the earlier id alone: «restarting it did not work», of one that runs)', { a, aRed });
  const byKey = crash(lands, cut(UE, 'item-by-the-earlier-key', ['file({ ...entry, key: keyOfNow(on, entry) },', 'file({ ...entry },']));
  ok(byKey === 'asked: x; respawned x', 'RED (the item under the earlier key): the pass that takes such an item away looks under the one a session has now, and never finds it', byKey);
  const alone = (w) => { const p = w.pages; w.pages = []; w.ends('x'); w.goesOn('y', 'x'); w.pages = p; w.later(1000); }, b = crash(alone), bRed = crash(alone, NOT_SEEN);
  ok(b === 'asked: nobody; respawned y' && bRed.startsWith('asked: x;'), 'no page was open, somebody else started it meanwhile: no page is asked for it any more (RED: a page is asked to start the earlier id beside it)', { b, bRed });
  const older = crash((w) => { w.goesOn('y', 'x', { createdAt: 5 }); w.ends('x'); });
  ok(older === 'asked: x; no item', 'one that was opened before the end, beside a conversation that still ran, does not carry it on: a page is asked, as before', older);
  // the earlier id opened again beside the one that went on: two conversations, each with its own item and its own restart
  const again = (w) => { w.ends('x'); w.goesOn('y', 'x'); w.t += 1000; w.L.set('w-x2', { backend: 'claude', claudeSessionId: w.id('x'), backendSessionId: w.id('x'), name: 'another', mode: 'chat', createdAt: w.t }); w.later(1000); }, d = crash(again), dRed = crash(again, NOT_SEEN);
  ok(d === 'asked: x; respawned y' && dRed === 'asked: x; respawned x', 'the earlier id was opened again before the look: the word that it was restarted is for the one that goes on (RED: for the other)', { d, dRed });
  const other = (w) => { const s = w.goesOn('y', 'x'); w.t += 1000; w.ends('x'); w.t += 1000; w.ends('y', s); }, e = crash(other), eRed = crash(other, cut(UE, 'every-ask-counted', ['.filter((at) => at <= began);', ';']));
  ok(e === 'asked: x,y; no item' && eRed === 'asked: x; again y', 'the earlier id, opened again, ended by itself and was restarted; then the one that goes on ends for the first time: it is restarted (RED, every ask under an earlier id counted: «again», and it stays down)', { e, eRed });
  // …and what is said of the one takes nothing from the other: its entry waits for its own look
  const otherLater = (w) => { other(w); w.later(61e3); }, g = crash(otherLater), gRed = crash(otherLater, cut(UE, 'taken-whatever-its-time', ['if (!was || was.exitedAt > (Number(session.createdAt) || 0)) continue;', 'if (!was) continue;']));
  ok(g === 'asked: x,y; failed x,failed y' && gRed === 'asked: x,y; failed y', 'neither came back: For you says so of both (RED, an entry under an earlier id taken away whatever its time: nothing is said of the other one)', { g, gRed });
  // it goes on under another id and ends by itself again before the next look: ONE item says it
  const sooner = (w) => { w.ends('x'); w.ends('y', w.goesOn('y', 'x')); w.later(1000); w.later(61e3); }, f = crash(sooner), fRed = crash(sooner, cut(UE, 'an-entry-an-id', ['if (cid) startedAndEnded(session, id, cid, { told:', 'if (null) startedAndEnded(session, id, cid, { told:']));
  ok(f === 'asked: x; again y' && fRed === 'asked: x; again y,failed x', 'it was restarted, goes on under another id, and ends again before anybody looked: one item, of that end (RED, the entry of the first end left: a minute later a second one says that restarting it did not work)', { f, fRed });
  // …and where a person ends its process before that look (the System panel), there is nothing to say: it was restarted, and that person saw it
  const HAND = { code: 0, askedBy: 'user-signal' }, byHand = (w) => { w.ends('x'); w.ends('y', w.goesOn('y', 'x'), HAND); w.later(1000); w.later(61e3); }, byHandSame = (w) => { w.ends('x'); w.ends('x', w.goesOn('x', 'x', { copiedFrom: [] }), HAND); w.later(1000); w.later(61e3); };
  const h = [crash(byHand), crash(byHandSame)], hRed = [crash(byHand, cut(UE, 'by-itself-alone', ['hand: !!(facts && facts.askedBy)', 'hand: false'])), crash(byHandSame, cut(UE, 'its-earlier-ids-alone', ['for (const c of [cid, ...earlierIds(session)]) {', 'for (const c of earlierIds(session)) {']))];
  ok(h.every((x) => x === 'asked: x; no item') && same(hRed, ['asked: x; failed y', 'asked: x; failed x']), 'it was restarted, under another id or its own, and a person ended it before the look: no item (RED, an end that somebody asked for read like any other, and RED, under its earlier ids alone: a minute later For you says that restarting it did not work)', { h, hRed });
  // …its Terminate too: that door takes the session off the list before any teardown asks, and says it itself
  const TOLD = /unexpected-exit\.js'\)\.endedByHand\(session, data\.sessionId\)[^\n]*\n[^\n]*session\._exitAsked = \{ by: 'terminate'/.test(text('src/ws-handler.js'));
  const press = (told, c, over) => (w) => { w.ends('x'); const s = w.goesOn(c, 'x', over); if (told) w.mod.endedByHand(s, `w-${c}`); w.L.delete(`w-${c}`); w.later(1000); w.later(61e3); }, pressed = (told) => [crash(press(told, 'y')), crash(press(told, 'x', { copiedFrom: [] }))], p = pressed(TOLD), pRed = pressed(false);
  ok(TOLD && p.every((x) => x === 'asked: x; no item') && pRed.every((x) => x === 'asked: x; failed x'), 'it was restarted, under another id or its own, and a person pressed Terminate before the look: no item (RED, that door says nothing: a minute later For you says that restarting it did not work)', { p, pRed });
  // …unless a run follows, as behind a Restart, which ends the run by that same door: the work was cut off, and For you says that it was restarted (主开发 r17555)
  const behind = (c, over) => (w) => { w.ends('x'); const s = w.goesOn(c, 'x', over); w.mod.endedByHand(s, `w-${c}`); w.L.delete(`w-${c}`); w.t += 500; w.L.set(`w-${c}-2`, { ...s, copiedFrom: [], createdAt: w.t }); w.later(1000); w.later(61e3); }, both2 = (mod) => [crash(behind('y'), mod), crash(behind('x', { copiedFrom: [] }), mod)], bh = both2(), bhRed = both2(cut(UE, 'gone-at-once', ['if (told || pending.has(cid)) continue;', 'if (told || hand || pending.has(cid)) continue;']));
  ok(same(bh, ['asked: x; respawned y', 'asked: x; respawned x']) && bhRed.every((x) => x === 'asked: x; no item'), 'it was restarted, and a page restarts it once more before the look: it is told as restarted, under the id it has (RED, gone at once: nothing says that its work was cut off)', { bh, bhRed });
  // …and where nobody had been asked for a restart yet, nobody is: a person ended it
  const unasked = (w) => { const p = w.pages; w.pages = []; w.ends('x'); const s = w.goesOn('y', 'x'); w.mod.endedByHand(s, 'w-y'); w.L.delete('w-y'); w.pages = p; w.later(1000); w.later(61e3); }, ua = crash(unasked), uaRed = crash(unasked, cut(UE, 'asked-all-the-same', ['if (entry.handAt) {', 'if (null) {']));
  ok(ua === 'asked: nobody; no item' && uaRed.startsWith('asked: y'), 'no page was open at the first end, somebody else started it, and it was ended by hand: a page that opens then is asked for nothing (RED: it is asked to start what a person ended)', { ua, uaRed });
  const thenQuiet = (w) => { const p = w.pages; w.pages = []; w.ends('x'); const s = w.goesOn('y', 'x'); w.mod.endedByHand(s, 'w-y'); w.L.delete('w-y'); w.t += 500; w.ends('y', { ...s, copiedFrom: [], createdAt: w.t }, { code: 0 }); w.pages = p; w.later(1000); w.later(61e3); }, tq = crash(thenQuiet), tqRed = crash(thenQuiet, cut(UE, 'forgets-the-hand', ['handAt: hand ? deps.now() : was.handAt || 0 });', 'handAt: hand ? deps.now() : 0 });']));
  ok(tq === 'asked: nobody; no item' && tqRed.startsWith('asked: y'), '…also where a run followed that end and was over at once, with nothing to say (RED, the end by hand forgotten: a page is asked again)', { tq, tqRed });
  // …and where it ends by itself again and that end says nothing, starting it again did not work, and For you says so, under the id that run ended under (where a resume of it looks for such an item)
  const quiet = (c, over) => (w) => { w.ends('x'); w.ends(c, w.goesOn(c, 'x', over), { code: 0 }); w.later(1000); w.later(61e3); }, quiets = (mod) => [crash(quiet('y'), mod), crash(quiet('x', { copiedFrom: [] }), mod)], q = quiets(), qRed = quiets(cut(UE, 'at-any-end', ['{ told: v.unexpected,', '{ told: true,'])), qKey = crash(quiet('y'), cut(UE, 'filed-under-the-first', ['key: keyOfNow([id, session], was), ', '']));
  ok(same(q, ['asked: x; failed y', 'asked: x; failed x']) && qRed.every((x) => x === 'asked: x; no item') && qKey === 'asked: x; failed x', 'it was restarted and ended again at once with a clean code, which no item tells: the first one says that restarting it did not work, under the id it ended under (RED, taken away at any end: nobody hears of either; and RED, under the first id: a resume of the one it is now leaves it open)', { q, qRed, qKey });
  const twice = (w) => { w.ends('x'); const s = w.goesOn('y', 'x'); w.later(1000); w.t += 5000; w.ends('y', s); }, c = crash(twice), cRed = crash(twice, cut(UE, 'counted-by-the-id', ['respawnedAt: cid ? lastRespawn(session, cid) : null,', 'respawnedAt: cid ? respawnedAt.get(cid) || null : null,']));
  ok(c === 'asked: x; respawned y,again y' && cRed === 'asked: x,y; respawned y', 'it ends by itself again a moment later, under its new id: it is told, not restarted a second time (RED, counted by the id: twice)', { c, cRed });
}

part('③ a comment for a document whose owner stopped');
{
  const CD = require(at('src/server/conversation-deliver.js')), AR = require(at('src/server/artifact-registry.js')), HOLD = require(at('src/server/groups-hold.js')), { TaskGroupManager } = require(at('src/task-groups.js')), { laterMove } = require(at('src/task-membership.js'));
  const T0 = Date.now() - 3600e3, MIN = 60e3, DOC = '/w/BRIEF.md', TWO = '/w/SECOND.md'; let k = 0;
  /** the real engine over the real stash and the real list of the Task Groups. `knows` false: what conversations are called now cannot be asked just now; `shows` false: it can, and does not show it (`may`: the ids it
   *  may be). `holders`: the registry says who has the document open */
  const desk = ({ mod = require(at(DE)), cd = CD, holders = false } = {}) => {
    const dir = path.join(base, `doc-${++k}`); fs.mkdirSync(dir, { recursive: true });
    const live = new Map(), w = { live, now: T0, knows: true, shows: true, typed: [], asks: 0 }, tasks = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } } }), over = HOLD.namesOver({ getTasks: () => tasks });
    const seam = { ...over, owners: (l) => { w.asks++; const now = w.knows ? over.owners(l) : null; return now && w.shows ? now : now && now.map((o, i) => (l[i].id === X && l[i].at < T0 + 10 * MIN ? { id: X, at: l[i].at, maybe: w.may || [X, Y] } : o)); } }, mine = () => { HOLD.setNames(seam); AR.configure({ activeSessions: () => live, deliver, sessionMeta: null, log: none }); };   // both are the hub's one: each scene's own before it is used
    const deliver = cd.create({ dataDir: dir, activeSessions: live, serverSetting: () => undefined, log: () => { } }); mine(); deliver.setNames(seam); w.deliver = deliver;
    const doc = mod.create({ activeSessions: live, getDeliver: () => deliver, sendUserInput: (sid) => { if (!live.has(sid)) return { ok: false, code: 'no_session' }; w.typed.push(nameOf(live.get(sid).claudeSessionId)); return { ok: true, msgId: 'm' }; }, artifacts: { ...(holders ? { holdersOf: () => [...live.keys()] } : {}), ownerOf: () => null, noteEdit: (a) => AR.noteEdit(a), touch: (a) => AR.touch(a) }, dataDir: dir, now: () => w.now, writer: { dirty() { } } });
    w.opens = (sid, id, p = DOC) => { live.set(sid, { mode: 'chat', backend: 'claude', claudeSessionId: id, backendSessionId: id, createdAt: w.now }); doc.ownerOf({ path: p, from: sid }); };
    w.change = (from, to) => { tasks.rekeyConversation(`claude:${from}`, `claude:${to}`, { at: w.now }); };
    w.says = (sid, p = DOC) => { mine(); const r = doc.comments({ path: p, from: sid, items: [{ quote: 'a line', note: 'a word' }] }); return `${r.delivered || r.code} ${r.conversationId ? nameOf(r.conversationId) : ''}`.trim(); };
    w.saves = (sid) => { mine(); return doc.edited({ path: DOC, from: sid, summary: '+2 −0 lines' }); };
    /** the repair learned from the records that one went on, some time in between: the list says so of no exact one (task-membership laterMove) */
    w.learns = (from, to, first, last) => { const st = tasks._state; laterMove(st.later = st.later || {}, `claude:${from}`, `claude:${to}`, first, last); };
    w.waits = () => (mine(), [X, Y]).map((id) => `${nameOf(id)} ${deliver.stashPeek(id, { memory: true }).length}`).join(', ');
    /** what the next turn of whoever has the earlier id takes along */
    w.mine = mine; w.turn = () => { mine(); return deliver.stashEntries(X).length; };
    /** the list can be asked again, and what waits asks it */
    w.asked = async () => { mine(); w.knows = true; const n = w.asks; deliver.followSoon(); await until(() => w.asks > n); await turns(); };
    return w;
  };
  const AS_SEEN = cut(DE, 'owner-as-seen', ["const seen = ownerSeen(o); if (!seen || seen.via !== 'stopped') return seen;", 'const seen = ownerSeen(o); if (seen || !seen) return seen;']);
  /** the document was opened from X, which stopped; a person resumed it, it went on as Y */
  const stopped = (o, { runs = false } = {}) => { const w = desk(o); w.opens('w1', X); w.live.delete('w1'); w.now = T0 + 10 * MIN; w.change(X, Y); w.now = T0 + 20 * MIN; if (runs) w.live.set('w2', { mode: 'chat', backend: 'claude', claudeSessionId: Y, backendSessionId: Y, createdAt: w.now }); return w; };
  const s = stopped(), sSays = s.says('w1'); s.saves('w1'); const r = stopped({ mod: AS_SEEN }), rSays = r.says('w1'); r.saves('w1');
  ok(sSays === 'stashed Y' && s.waits() === 'X 0, Y 2' && rSays === 'stashed X' && r.waits() === 'X 2, Y 0', 'the conversation that went on has stopped too: the comment and the word of a save wait for it, under the id it has (RED, as it was noted: for the earlier one)', { sSays, s: s.waits(), rSays, r: r.waits() });
  const v = stopped({}, { runs: true }), vSays = v.says('w1'), vr = stopped({ mod: AS_SEEN }, { runs: true }), vrSays = vr.says('w1');
  ok(vSays === 'sent' && v.typed.join() === 'Y' && v.waits() === 'X 0, Y 0' && vrSays === 'stashed X' && !vr.typed.length, 'it runs: the comment is typed in its chat, as for any owner that runs (RED: it waits for the earlier id)', { vSays, typed: v.typed, vrSays });
  const unknown = async (o) => { const w = stopped(o); w.knows = false; const said = w.says('w1'); w.saves('w1'); const before = w.waits(); await w.asked(); return `${said}: ${before} then ${w.waits()}`; };
  const u = await unknown(), uRed = await unknown({ mod: cut(DE, 'filed-as-of-now', ['const standsAs = (owner) => (owner.since ? { stands: { filedAt: owner.since, orAt: now() } } : {});', 'const standsAs = () => ({});']) });
  ok(u === 'stashed X: X 2, Y 0 then X 0, Y 2' && uRed === 'stashed X: X 2, Y 0 then X 2, Y 0', 'what it is called now cannot be asked just then: nothing is refused, and both go on to it once that is known, for they are filed as of when it was noted (RED, filed as of now: they stay with the earlier id)', { u, uRed });
  // the list reads again before anybody asks what waits: the filing itself asks, once this turn is over
  const soon = async (o) => { const w = stopped(o); await turns(8); w.knows = false; w.says('w1'); w.knows = true; w.mine(); await turns(8); return w.waits(); };
  const sn = await soon(), snRed = await soon({ cd: cut('src/server/conversation-deliver.js', 'filed-and-left', ['    if (envelope.stands && !envelope.parkId && !follows.stays(cid, entry.filedAt)) follows.followSoon();', '    ']) });
  ok(sn === 'X 0, Y 1' && snRed === 'X 1, Y 0', 'what is filed as of a time before a change asks for itself where it belongs, with no look of anybody else (RED: it waits for the next one)', { sn, snRed });
  // …and nothing is typed into whoever has the earlier id by now: that would be a turn of somebody else's
  const NEWER = ' && !(owner.since && !(Number(s.createdAt) <= owner.since))', runsAgain = (o, more) => { const w = stopped(o); w.live.set('w4', { mode: 'chat', backend: 'claude', claudeSessionId: X, backendSessionId: X, createdAt: w.now }); Object.assign(w, more); return w; };
  const typedInto = async (o) => { const w = runsAgain(o, { knows: false }), said = w.says('w1'), typed = w.typed.join() || 'nobody'; await w.asked(); return `${said}, typed to ${typed}, then ${w.waits()}`; }, ti = await typedInto(), tiRed = await typedInto({ mod: cut(DE, 'typed-by-the-id', [NEWER, '']) });
  ok(ti === 'stashed X, typed to nobody, then X 0, Y 1' && tiRed === 'sent, typed to X, then X 0, Y 0', 'the earlier id was opened again and runs, and what the owner is called now cannot be asked: the comment waits and goes on to the owner (RED, by the id alone: typed into the other one)', { ti, tiRed });
  // where the list does not show it, no later look will: it stands as of its own words, or it would be kept from every turn for good
  const ONE_TIME = cut(DE, 'one-time-alone', ['stands: { filedAt: owner.since, orAt: now() }', 'stands: { filedAt: owner.since }']), WF = 'src/server/waiting-follow.js';
  const mover = (tag, ...pair) => cut('src/server/conversation-deliver.js', tag, ["require('./waiting-follow.js').create(", `require(${J(MC.write(WF, anchored(text(WF), ...pair, tag), tag))}).create(`]);
  const unshown = (o) => { const w = runsAgain(o, { shows: false }), said = w.says('w1'); return `${said}, typed to ${w.typed.join() || 'nobody'}, its next turn has ${w.turn()}`; }, us = unshown(), usRed = unshown({ mod: ONE_TIME });
  ok(us === 'stashed X, typed to nobody, its next turn has 1' && usRed === 'stashed X, typed to nobody, its next turn has 0', 'the list does not show whose the earlier id is: nothing is typed, and the comment is there at the next turn of that id (RED, filed as of when the owner was noted and no more: kept from every turn)', { us, usRed });
  // …the same where the names could not even be asked at the filing: both times go along, and the one who hears «not shown» takes the second: everything's ask, or, where that has not come yet, the turn's own
  const late = async (o, atTheTurn = false) => { const w = stopped(o); w.knows = false; w.says('w1'); w.saves('w1'); const kept = w.turn(); w.shows = false; if (atTheTurn) w.knows = true; else await w.asked(); return `${kept} then ${w.turn()}`; };
  const la = [await late(), await late({}, true)], laRed = [await late({ mod: ONE_TIME }), await late({ cd: mover('kept-by-the-first-time', 'if (goes.filter(([x, to, its]) => !to && byItsWords(x.w.cid, x.w.e, its)).length) return pass({ say, change });', '') }), await late({ cd: mover('kept-at-the-turn', 'if (byItsWords(cid, e, now[f.asks.length - 1])) return kept(e); ', '') }, true)];
  ok(la.every((x) => x === '0 then 2') && laRed.every((x) => x === '0 then 0'), 'filed while the names could not be asked, and then the list does not show it: the comment and the word of a save wait until the names are known, and are there at the next turn of that id (RED, one time alone, and RED, the second one not taken, at either ask: kept from every turn for good)', { la, laRed });
  // …for good: a change learned from the records may have come as late as the repair that learned it, and that is behind the words: it stands behind what the list knows of that id, or it would be in doubt again
  const learned = async (o, atTheTurn = false) => { const w = desk(o); w.opens('w1', X); w.live.delete('w1'); w.now = T0 + 20 * MIN; w.knows = false; w.says('w1'); const kept = w.turn(); w.learns(X, Y, T0 + 10 * MIN, T0 + 30 * MIN); w.now = T0 + 40 * MIN; if (atTheTurn) w.knows = true; else await w.asked(); const has = w.turn(); await w.asked(); return `${kept} then ${has}, later ${w.turn()}`; };
  const BY_ITS_TIME = mover('by-the-words-own-time', 'e.filedAt = stamp(cid, at);', 'e.filedAt = at;'), le = [await learned(), await learned({}, true)], leRed = [await learned({ cd: BY_ITS_TIME }), await learned({ cd: BY_ITS_TIME }, true)];
  ok(le.every((x) => x === '0 then 1, later 1') && leRed.every((x) => x === '0 then 0, later 0'), 'filed while the names could not be asked, and the repair of that very start learns that this id may have changed, at the latest behind the words: the next turn of that id has the comment, and a later look leaves it there (RED, dated by the words alone: in doubt again, and kept from every turn for good)', { le, leRed });
  // THE LIST SHOWS THAT IT HAS LEFT THAT ID, and not whose it is by now: whoever has the id is another one. At the filing nobody here is its owner, and the window keeps the notes; what was filed before that stays kept
  const left = (o) => { const w = runsAgain(o, { shows: false, may: [Y] }), said = w.says('w1'), saved = w.saves('w1').code || 'noted'; return `${said}, a save: ${saved}, typed to ${w.typed.join() || 'nobody'}; ${w.waits()}`; }, lf = left(), lfRed = left({ mod: cut(DE, 'left-and-noted', ['    if (called && called.unshown && !called.may.includes(owner.conversationId)) return null;\n', '']) });
  ok(lf === 'no_owner, a save: no_owner, typed to nobody; X 0, Y 0' && lfRed === 'stashed X, a save: noted, typed to nobody; X 2, Y 0', 'it has left that id, and to whom is not shown: no conversation goes with the document, and the notes stay in its window (RED, noted under the earlier id: they wait for whoever opens that one)', { lf, lfRed });
  const leftLate = async (o) => { const w = stopped(o); w.knows = false; w.says('w1'); w.shows = false; w.may = [Y]; await w.asked(); return `${w.waits()}, the next turn has ${w.turn()}`; }, ll = await leftLate(), llRed = await leftLate({ cd: mover('whoever-has-it-now', 'if (maybe.includes(id)) e.filedAt', 'if (id) e.filedAt') });
  ok(ll === 'X 1, Y 0, the next turn has 0' && llRed === 'X 1, Y 0, the next turn has 1', 'the same, filed while the names could not be asked: it is kept, and whoever opens the earlier id does not get it (RED, not asked whether it may have that id still: the next turn of that one has it)', { ll, llRed });
  // …and where it may have had that id still when the words came, and has gone on since by a change the list shows: they go along with that one
  const leftSince = async (o) => { const w = desk(o); w.opens('w1', X); w.live.delete('w1'); w.learns(X, Y, T0 + 5 * MIN, T0 + 15 * MIN); await turns(8); w.now = T0 + 20 * MIN; w.knows = false; const said = w.says('w1'); w.now = T0 + 40 * MIN; w.change(X, C); await w.asked(); return `${said}; ${w.waits()}, C ${w.deliver.stashPeek(C, { memory: true }).length}`; };
  const ls = await leftSince(), lsRed = await leftSince({ cd: mover('left-at-any-time', "|| !maybe.includes(then.id)) return false; e.filedAt = at; }", '|| !maybe.includes(then.id) || at) return false; e.filedAt = at; }') });
  ok(ls === 'stashed X; X 0, Y 0, C 1' && lsRed === 'stashed X; X 1, Y 0, C 0', 'filed while the names could not be asked, by one that may have had that id still, and goes on under a third one a moment later: the comment goes with it (RED, kept for the id it has left by the look: nobody ever has it)', { ls, lsRed });
  // a list past its bound that names no other id beside it says nothing of a change
  const itself = (o) => { const w = runsAgain(o, { shows: false, may: [X] }), said = w.says('w1'); return `${said}, typed to ${w.typed.join() || 'nobody'}`; }, it = itself(), itRed = itself({ mod: cut(DE, 'itself-not-shown', ['called && called.unshown && called.may.every((id) => id === owner.conversationId) ? owner : { ...owner, since }', '{ ...owner, since }']) });
  ok(it === 'sent, typed to X' && itRed === 'stashed X, typed to nobody', 'the list is too long to keep every change, and names nobody but the owner itself: it is called as it was, and the comment is typed in its chat (RED, taken for «not shown»: it waits)', { it, itRed });
  // the earlier id opened again is another conversation
  const two = stopped(); two.opens('w3', X, TWO); two.live.delete('w3'); two.now = T0 + 30 * MIN; const own = [two.says('w3', TWO), two.says('w1', DOC)];
  ok(J(own) === '["stashed X","stashed Y"]', 'the earlier id is opened again as a conversation of its own and a second document from it: each comment waits for the one its document was noted for', own);
  // …also where the registry says who has the document open: the owner is the window's own conversation then, by when that window was noted
  const held = (o) => { const w = stopped({ ...o, holders: true }); w.opens('w3', X, TWO); w.live.delete('w3'); w.now = T0 + 30 * MIN; return w.says('w3', TWO); }, hd = held(), hdRed = held({ mod: cut(DE, 'a-holder-of-no-time', ["since = Number(at) || memo.convSince(String(o.from || '')), called", 'since = Number(at) || 0, called']) });
  ok(hd === 'stashed X' && hdRed === 'stashed Y', 'the second document again, its owner found as one of its holders: the comment waits for the one that held it (RED, with no time: as of before every change, it goes to the other one)', { hd, hdRed });
}
for (const r of copiesCensus(MC.files, MC.dir, ROOT, { minCopies: 53, label: 'went-on-doors ' })) ok(r.pass, r.name, r.detail);
report();
