#!/usr/bin/env node
// test-mounts-data-away — THE DRIVE WITH THE HUB'S DATA DOES NOT ANSWER, AND THE STORAGES DO NOT STOP THE HUB (主开发 r18809, lane bl-storage).
// The hub's own thread draws every page. What src/mounts.js does there by a clock or a reconnect asked the drive that holds the data folder: where the mount
// program is (every probe, every connect, every page read), the key a storage's sign-in is opened with, the log of a start. A drive that does not answer held every
// window for as long.
//   ① nobody presses: the minute's question (a shared bucket, asked every round), the half hour's (a OneDrive) and a reconnect, on the real MountManager over a data
//     folder that does not answer. Not one call of the hub's thread there, one question out beside it whatever is asked, nothing asked of a provider, no storage that is well
//     is touched; the storage that would start says why, and starts by itself with the first round behind the answer. A drive that goes in the middle of a round; a question that
//     never returns; a look for the program that stands, asked anew only at another mount (row B-e5ba); an Unmount while it is out; what a mail folder, a CephFS, the evidence of a hang and a start that is coming up do meanwhile; the paths that are blocked stay so.
//     RED: the question left out and the release's look for the program; the key's state asked of the file for every list; a mail folder's sign-in renewed with no question
//   ② where the program is: remembered; gone at a start ⇒ one new look and one more try, then the start's own refusal; laid by hand ⇒ met by a look of the sweep
//   ③ the last lines of a log that does not answer are none, asked beside the loop; the two sentences of the row in three languages; a parked storage's own try is not counted;
//     the person's word against a start that is coming up: Unmount, Connect, a removal, an edit
//   ④ (主开发 r18910, round 956) an act while a Connect is still «Connecting…»: an edit ends in one mount with the new settings, an Unmount between them in none; an edit whose
//     landing fails leaves the storage wanted, also one whose sign-in had been refused; a new sign-in whose landing fails is taken up as it lands, once (主开发 r19169); a conversion, an adoption, a kernel mount meet the act that came meanwhile. A log that does not open while the drive answers
//     keeps the backoff; the block of a teardown; the key's state each round; no storage, no question; a hub born while the drive is away; three wanted storages and one that
//     is removed while the round is cut; a question whose child ends at its kill. RED: every scene over the lines as they were
// THE DRIVE IS IN THE LEG's HAND: a call beside the loop on the folder waits while it is `away`; one on the thread is written down and stands HOLD_MS (as the thread would, only for ever).
// The log of a start, in the real starter: scripts/test-mount-start-log.mjs. Run: node scripts/test-mounts-data-away.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { diskAnswered, untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, ROOT = scratchDir('storages-data-away');
const { ok, report } = checker(), MC = mutantCopies('storages-data-away', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const HOLD_MS = 25, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the product waits up to five seconds for a disk (a mail folder asks every fifteen): here a moment, while the drive is away and never else (its own number is read from its text below); `real`: a leg whose drive comes back meanwhile
const later = globalThis.setTimeout; globalThis.setTimeout = Object.assign((fn, ms, ...a) => later(fn, ms >= 1000 && ms <= 15000 && (drive.away || drive.short) && !drive.real ? 60 : ms, ...a), later);

// ── the drive ──
// onLoop: calls of the hub's thread there; out: calls beside the loop, one file thread each; kids: the children that stand at it. `full`: the drive is well and no file thread is free
const drive = { dir: null, away: null, real: false, short: false, full: null, onLoop: [], out: [], kids: [] };
const on = (p) => typeof p === 'string' && (p === drive.dir || p.startsWith(drive.dir + path.sep)), there = (p) => !!drive.away && on(p);
const stand = new Int32Array(new SharedArrayBuffer(4));
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name]; fs[name] = Object.assign(function (p, ...a) { if (there(p)) { drive.onLoop.push(`${name} ${path.relative(drive.dir, p) || '.'}`); Atomics.wait(stand, 0, 0, HOLD_MS); } return real.call(this, p, ...a); }, real);
}
for (const name of ['stat', 'lstat', 'open', 'readFile', 'readdir', 'realpath', 'access', 'mkdir', 'rename', 'unlink']) {
  const real = fs.promises[name]; fs.promises[name] = async function (p, ...a) { if (there(p) || (drive.full && on(p))) { const q = `${name} ${path.relative(drive.dir, p) || '.'}`; drive.out.push(q); try { await (drive.away || drive.full).p; } finally { drive.out.splice(drive.out.indexOf(q), 1); } } return real.call(this, p, ...a); };
}
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const goes = (mm) => { drive.away = gate(); drive.onLoop = []; if (mm) mm._dataOkAt = 0; };   // (…a second after its last answer)
const comes = async () => { const a = drive.away; drive.away = null; a.open(); for (const o of drive.kids.splice(0)) o.onLateExit?.(); await diskAnswered(); };
/** the longest time the loop did not go round while `fn` ran */
const heldFor = async (fn) => { let last = performance.now(), most = 0; const t = setInterval(() => { const n = performance.now(); most = Math.max(most, n - last); last = n; }, 5); try { await fn(); await sleep(20); } finally { clearInterval(t); } return Math.round(most); };

const CS = require(path.join(REPO, 'src/server/child-starter.js')), BOX = require(path.join(REPO, 'src/secret-box.js')), MW = require(path.join(REPO, 'src/mount-error-words.js'));
const MSRC = read('src/mounts.js'), { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const said = [], warn = console.warn; console.warn = (...a) => { said.push(a.map(String).join(' ')); };

const up = setInterval(() => { }, 1000);   // (the product's own timers hold no process up; a hub has others)
let worlds = 0;
/** a hub's storages over a data folder of their own: one shared bucket and one OneDrive mounted and well, one server that is wanted and down. The program is a stand-in (`answer`: what
 *  the starter says of a start), and so are the folders and the watch behind a start; the sweep, the checks, the connect and the key are the product's */
function world(M, { program = true } = {}) {
  const data = path.join(ROOT, `w${++worlds}`, 'data'), own = path.join(data, 'bin', 'rclone'); fs.mkdirSync(path.dirname(own), { recursive: true }); if (program) fs.writeFileSync(own, 'the program');
  // the owner's case: the vault's engine is there and no second password is set, so the key file is read at every use
  const off = BOX.registerVault(data, { keyFor: (name, o) => o.legacy(), state: () => 'not_set_up' });
  const mm = new M({ dataDir: data }), asks = [], w = { mm, data, own, asks, off, questions: 0, hold: null, dead: false, ends: false, fuse: null, path: null, up: null, answer: () => ({ started: true, code: 0, stdout: 'f.txt\n', stderr: '' }) };
  const enc = (t) => mm._enc(t);
  mm._state.mounts.push({ id: 'share', name: 'share', type: 's3', origin: 'imported', desired: 'mounted', endpoint: 'https://s3.example.test', bucket: 'b', accessKey: 'made-up', secretKeyEnc: enc('made up') },
    { id: 'od', name: 'od', type: 'onedrive', desired: 'mounted', driveId: 'd1', tokenEnc: enc(J({ access_token: 'made', refresh_token: 'up' })) },
    { id: 'down', name: 'down', type: 'sftp', desired: 'mounted', sshHost: 'files.example.test', sshUser: 'u', passEnc: enc('made up') });
  const up = w.up = new Set(['share', 'od']);
  Object.assign(mm, { _rcloneFlagsHelp: '--rc-addr', _save() { }, isMounted: (m) => up.has(m.id), _daemonAlive: async () => true, _probeMountpoint: async () => ({ health: 'ok', ms: 1 }), _daemonPids: async () => [],
    _adoptable: async () => 0, _ensureMountpointDir: async () => null, _carryCache: async () => true, _rcSocketReady: () => null, _watchStart: async (m) => { up.add(m.id); return true; } });
  CS.setChildStarter({ stats: () => ({}), run: async (cmd, args, o = {}) => { if (/^fusermount/.test(cmd)) { w.fuse?.(); return { started: true, code: 0 }; }
    if (cmd === 'test') { w.questions++; w.path = (o.envAdd || {}).PATH; if (w.hold) await w.hold.p; if (w.dead) return { unknown: true, why: 'no starter' }; if (!there(args[1])) return { started: true, code: 1 }; o.onTimeout?.(0); if (w.ends) { o.onLateExit?.(); return { started: true, timedOut: true }; } drive.kids.push(o); return { started: true, timedOut: true }; }   // the question: a child that stands past its end is told and stays
    asks.push({ cmd, args, what: o.detach ? 'start' : args[0], type: (o.env || {}).RCLONE_CONFIG_VS_TYPE || '', host: (o.env || {}).RCLONE_CONFIG_VS_HOST || '', log: o.detach || null }); const r = w.answer(cmd, args, o); return o.detach && r.started ? { ...r, pid: 1, starttime: 1 } : r; } });
  drive.dir = data; mm.list();   // a page has been open
  w.what = () => asks.splice(0).map((a) => `${a.what} ${a.type}`).sort();
  w.rows = () => Object.fromEntries(mm._state.mounts.map((m) => [m.id, mm._errors.get(m.id) ? mm._errorCodeOf(m.id).errorCode || mm._errors.get(m.id) : '']));
  w.halfHour = () => { mm._oauthProbeAt?.clear(); mm._oauthReadAt?.clear(); };
  return w;
}

const t0 = performance.now(), part = (name) => console.log(`${name} (at ${Math.round(performance.now() - t0)} ms)`);
part('① NOBODY PRESSES');
const round = async (M) => {
  const w = world(M), { mm } = w; await mm._lookProg();
  const down = mm._state.mounts[2]; down.desired = 'unmounted'; await mm._healthSweep(); const well = w.what(); down.desired = 'mounted';
  goes(mm); w.halfHour(); said.length = 0;
  let most = 0; const count = () => { most = Math.max(most, drive.out.length + drive.kids.length); }, held = await heldFor(async () => { await mm._healthSweep(); count(); await mm._maybeAutoRemount(down); count(); w.halfHour(); await mm._healthSweep(); count(); });
  const away = { onLoop: [...drive.onLoop], out: most, asks: w.what(), rows: w.rows(), said: said.filter((l) => /drive with VibeSpace's data/.test(l)) };
  await comes(); drive.onLoop = []; said.length = 0; w.halfHour(); await mm._healthSweep(); await diskAnswered();
  const back = { asks: w.what(), rows: w.rows(), said: said.filter((l) => /drive with VibeSpace's data/.test(l)) }; w.off();
  return { well, held, away, back };
};
{
  const now = await round(MountManager);
  ok(J(now.well) === J(['cat onedrive', 'lsf onedrive', 'lsf onedrive', 'lsf s3']), 'the scene: a round of the sweep asks both providers with the sign-in opened, the shared one and the half hour\'s', now.well);
  ok(now.away.onLoop.length === 0 && now.away.out === 1, `the drive is away: two rounds and a reconnect make no call on the hub's thread there, and one question is out beside it (the loop's longest stand ${now.held} ms)`, now.away);
  ok(now.away.asks.length === 0 && now.away.rows.share === '' && now.away.rows.od === '', 'nothing is asked of a provider or started meanwhile, and the storages that are well keep their rows', now.away);
  ok(now.away.rows.down === 'start_data_away' && now.away.said.length === 1, 'the one that would be started says why it was not; the journal says it once', now.away);
  ok(now.back.asks.includes('start sftp') && now.back.asks.includes('lsf s3') && now.back.asks.includes('lsf onedrive') && J(now.back.rows) === J({ share: '', od: '', down: '' }) && now.back.said.length === 1, 'the first round behind its answer asks both again and starts the third by itself, at once', now.back);
  const PLACE = "  rcloneBin() { return this._prog ? this._prog.use : path.join(this.dataDir, 'bin', 'rclone'); }\n", copy = (tag, from, to, text = MSRC) => anchored(text, from, to, tag), load = (tag, text) => MC.load('src/mounts.js', text, tag).MountManager;
  const noAsk = (tag, text = MSRC) => load(tag, copy(tag, '  _dataAnswers() {\n', '  _dataAnswers() { return Promise.resolve(true);\n', text));
  const key = await round(noAsk('no-question')), place = await round(noAsk('the-release-look', copy('the-release-look', PLACE, "  rcloneBin() { const own = path.join(this.dataDir, 'bin', 'rclone'); return fs.existsSync(own) ? own : 'rclone'; }\n")));
  const list = await round(load('the-list-asks', copy('the-list-asks', '    if (inFile && this._keyNo !== undefined) return this._keyNo;\n', '')));
  ok(key.away.onLoop.some((c) => /\.mounts-key$/.test(c)) && key.away.asks.length > 0, `RED: without the question the key of a sign-in is read on the hub's thread (${key.away.onLoop.length} calls there, the loop's longest stand ${key.held} ms)`, key.away.onLoop);
  ok(place.away.onLoop.some((c) => c === `existsSync ${path.join('bin', 'rclone')}`), 'RED: the release\'s look for the program stands there too', place.away.onLoop);
  ok(list.away.onLoop.some((c) => /\.mounts-key$/.test(c)) && list.away.asks.length === 0, 'RED: the key\'s state asked of its file for every list: the word that the drive is away reads that drive', list.away.onLoop);
  ok(/^const DISK_WAIT_MS = 5000; /m.test(MSRC), 'the wait this leg shortens is the product\'s five seconds');
}
{
  // a look that stands in one of the hub's own file threads, over hours: the same mount ⇒ one, however long; another one laid there ⇒ asked at once; nobody can say which ⇒ by the clock
  const looks = async (M) => {
    const { mm } = world(M), n = () => drive.out.filter((q) => q === `stat ${path.join('bin', 'rclone')}`).length, hour = async () => { mm._outs.prog.at -= 3600e3; await mm._lookProg(); }, got = []; let as = { mount: '41', answered: null }; mm._standsAt = () => as;
    await mm._lookProg(); goes(mm); await mm._lookProg();   // (the first look of its life went out as it was made)
    for (let i = 0; i < 3; i++) await hour(); got.push(n()); as = { mount: '41', answered: performance.now() }; await hour(); got.push(n()); as = { mount: '77', answered: null }; await mm._lookProg(); await mm._lookProg(); got.push(n()); as = null; await mm._lookProg(); got.push(n()); await hour(); got.push(n()); await comes(); return got.join();
  };
  const one = await looks(MountManager), more = await looks(MC.load('src/mounts.js', anchored(MSRC, 'known ? at.mount === was.mount && (early || at.answered === null || at.answered <= was.at) : early', 'early', 'by the clock alone'), 'by-the-clock').MountManager);
  ok(one === '1,2,3,3,4', 'the look for the program stands once at a drive that is away, however many hours; where that drive has answered others since, the look was lost and is asked again; a drive that was taken off and laid there anew is asked at once, and where nobody can tell the clock decides', one);
  ok(more !== one && more.startsWith('4,'), 'RED: by the clock alone one more stands there after five minutes, ten, twenty', more);
  // on this computer's own disk nobody counts the answers (src/server/drive-gate.js standsAt: `own`): a look that was lost there is asked again by the clock
  const owns = async (M) => { const { mm } = world(M); mm._standsAt = () => ({ mount: '1', answered: null, own: true }); await mm._lookProg(); goes(mm); await mm._lookProg(); for (let i = 0; i < 2; i++) { mm._outs.prog.at -= 3600e3; await mm._lookProg(); } const n = drive.out.filter((q) => q === `stat ${path.join('bin', 'rclone')}`).length; await comes(); return n; };
  const own = await owns(MountManager), ownRed = await owns(MC.load('src/mounts.js', anchored(MSRC, ' && !at.own', '', 'a disk of its own as a drive'), 'own-as-a-drive').MountManager);
  ok(own === 3 && ownRed === 1, 'the look for the program was lost on this computer\'s own disk: asked again by the clock. RED: never again, for nobody says that this disk has answered since', { own, ownRed });
}
{
  const w = world(MountManager), { mm } = w, LV = require(path.join(REPO, 'src/mount-liveness.js')); await mm._lookProg(); const fine = w.answer, down = mm._state.mounts[2]; down.desired = 'unmounted';
  w.answer = () => { if (!drive.away) goes(mm); return fine(); }; await mm._healthSweep(); const mid = { onLoop: [...drive.onLoop], asks: w.what(), rows: w.rows() }; w.answer = fine; await comes();
  w.halfHour(); await mm._healthSweep(); const next = w.asks.splice(0).map((a) => a.type);
  ok(mid.onLoop.length === 0 && J(mid.asks) === J(['lsf s3']) && mid.rows.od === '' && next[0] === 'onedrive' && next.at(-1) === 's3', 'the drive goes in the middle of a round, behind its first answer: the round ends there, no key is read on the thread, and the next one goes on where it ended', { mid, next });
  w.halfHour(); goes(mm); const od = mm._state.mounts[1]; od.cacheNote = { name: 'a-folder' }; const own = [await mm._probeBackendAccess(od), await mm._probeBackendRead(od), await mm._accessErrorFor(od, '/x', 'ok'), await mm._lookCacheNow(od)], keys = [...drive.onLoop]; delete od.cacheNote; await comes();
  ok(own[0] === 'unanswered' && own[1] === 'unknown' && own[2] === undefined && own[3] === undefined && keys.length === 0 && w.what().length === 0 && !mm._oauthProbeAt.has('od'), 'each check that opens a sign-in asks for itself, and one that could not be made says nothing and is not counted', { own, keys });
  // the drive goes between the two checks of a sign-in: the second one was not made. And in the middle of a look at a listing that hangs: the look is none
  w.answer = (cmd, args) => { if (args[0] === 'lsf' && !drive.away) goes(mm); return fine(); }; await mm._accessErrorFor(od, '/x', 'ok'); const readAt = mm._oauthReadAt.get('od'), accessAt = mm._oauthProbeAt.get('od'); w.answer = fine; await comes(); w.what();
  const probe = mm._probeMountpoint, ill = { silent: 0, wedged: 0, slow: 0, unreachableSince: 5 }; mm._liveness = new Map([['od', { verdict: 'unreachable', state: { ...ill } }]]); mm._rcStacks = async () => ({ ok: false, error: 'none', ms: 0 }); mm._forgetHeldProbes?.('/x');
  mm._probeMountpoint = async (mp, ms, kind) => { if (kind === 'attr') return { health: 'ok', ms: 1 }; if (!drive.away) goes(mm); return { health: 'hung', ms: 9 }; }; const look = await mm._probeLiveness(od, '/x'), same = J(mm._liveness.get('od').state) === J(ill); mm._probeMountpoint = probe; delete mm._rcStacks; await comes();
  ok(!readAt && accessAt > 0 && look.unknown === true && look.teardown === false && same, 'the drive goes in the middle: a read that was not made is not counted, and a look that could not ask the provider is none, its storage\'s clocks as they were', { readAt, accessAt, look, state: mm._liveness.get('od').state });
  drive.full = gate(); mm._dataOkAt = 0; const n0 = w.questions, free = await mm._dataAnswers(), waits = drive.out.length; drive.full.open(); drive.full = null; await diskAnswered();
  ok(free === true && waits === 0 && w.questions === n0 + 1, 'every file thread of the hub held by a hung storage: the drive that is well is found well, by a child, and no file thread is waited for', { free, waits });
  w.dead = true; mm._dataOkAt = 0; const byThread = await mm._dataAnswers(); goes(mm); const neither = await mm._dataAnswers(); await mm._dataAnswers(); await mm._dataAnswers(); const threads = drive.out.length; w.dead = false; await comes(); ok(byThread === true && neither === false && threads === 1, 'no helper to ask by: a file thread is asked, one for all who ask meanwhile', { byThread, neither, threads });
  goes(mm); const q = () => drive.kids.length; await mm._dataAnswers(); await mm._dataAnswers(); const one = q(); mm._dataHeld.at -= 6 * 60e3; await mm._dataAnswers(); const two = q(); mm._dataHeld.at -= 6 * 60e3; await mm._dataAnswers(); const still = q();
  for (let i = 0; i < 4; i++) { mm._dataHeld.at -= 3600e3; await mm._dataAnswers(); } const most = mm._dataHeld.patience / 60e3, a = drive.away; drive.away = null; const meanwhile = await mm._dataAnswers(); mm._dataHeld.at -= 21 * 60e3; const anew = await mm._dataAnswers(); a.open(); drive.kids.length = 0; await diskAnswered();
  ok(one === 1 && two === 2 && still === 2 && await mm._dataAnswers() === true, 'a question that never returns is given up after five minutes and asked anew, the next one after ten', { one, two, still });
  ok(most === 20 && meanwhile === false && anew === true, 'however long the drive was away: taken off and another one laid there, the old child still standing, it is asked anew within twenty minutes', { most, meanwhile, anew });
  goes(mm); w.hold = gate(); const n1 = w.questions, p = mm.mount('down'); await untilFact(() => w.questions > n1, 'the question'); const alive = mm._daemonAlive; mm._daemonAlive = async () => false; await mm.unmount('down'); mm._daemonAlive = alive; w.hold.open(); w.hold = null; await p; const row = w.rows().down; await comes(); ok(down.desired === 'unmounted' && row !== 'start_data_away', 'a person\'s Unmount while the question is out has the last word', { desired: down.desired, row });
  down.ladder = { n: 1, backAt: 1e12 - 1000 }; let t = 1e12; mm._clockNow = () => t; mm._liveness = new Map([['share', { verdict: 'unreachable', state: { silent: 1, unreachableSince: t - 1000, limitedSince: 0, strikeAt: t + 60e3 } }]]); goes(mm); await mm._dataThere(); t += 30 * 60e3; await comes(); await mm._dataThere();
  ok(J(mm._liveness.get('share').state) === J({ silent: 1, unreachableSince: t - 1000, limitedSince: 0, strikeAt: t }) && J(LV.notCounted({}, 5, 6)) === '{}', 'a storage\'s strikes keep their count, their clocks did not run while nobody looked, and one set meanwhile begins now', mm._liveness.get('share'));
  ok(down.ladder.backAt === t - 1000, 'nor does the probation of a storage that came back from its park', down.ladder); delete down.ladder; delete mm._clockNow;
  // the paths that are blocked: nobody looks at them again while the drive is away
  mm.blockPath('/hung', 30); mm._holdNow(od, '/held', 1); mm._blockedPaths.set('/held', Date.now() + 30); mm._holds.set('/held', mm._blockedPaths.get('/held')); mm.blockPath('/a-start', 16 * 60e3); const far = mm._blockedPaths.get('/a-start'); goes(mm); await mm._dataThere(); await sleep(50);
  ok(mm.pathBlocked('/hung/x') === '/hung' && mm.pathBlocked('/held') === '/held' && mm._holdStands('/held') && mm._blockedPaths.get('/a-start') === far, 'the path of a storage that hangs stays blocked, a hold stays a hold, and a longer block is left as it is', [...mm._blockedPaths].map(([k, v]) => [k, v - Date.now()])); mm._blockedPaths.clear(); await comes(); await mm._dataThere();
  // the evidence of a hang: asked first; and a write that met it all the same is waited for a moment, by the round and by the next write
  goes(mm); const e1 = await mm._evidenceWrite(od, '=== one\n'), met = drive.out.length; await comes(); await mm._dataAnswers(); goes(); const e2 = await mm._evidenceWrite(od, '=== two\n'), stood = drive.out.length; await comes(); await untilFact(() => !mm._evidenceQ.size, 'the write that stood'); await mm._evidenceWrite(od, '=== three\n'); const kept = fs.readFileSync(mm._evidenceFile('od'), 'utf8');
  ok(e1 === null && met === 0 && e2 === null && stood === 1 && kept === '=== two\n=== three\n', 'the evidence of a hang holds no round: not written while the drive is away; one that stood lands behind its answer, and the next one after it', { e1, met, e2, stood, kept });
  // a start that is coming up, its index perhaps on that drive
  const T = mm._startingT; mm._startingT = { ...MountManager.STARTING, hungMs: 40, ceilingMs: 90, pollMs: 5 }; mm._cpuTicks = async () => 5; const mp = mm.pathOf(down); mm.blockPath(mp, 16 * 60e3); goes(mm); let ended = null; const wait = mm._waitMounted(down, 2 ** 22 + 1, mp).then((r) => { ended = r; }); await sleep(300); const during = ended; await comes(); await wait; mm._startingT = T; delete mm._cpuTicks; mm.unblockPath(mp);
  ok(during === null && ended !== null, 'a start that is coming up and stands is not ended while the drive is away: its clocks go on behind the answer', { during, ended });
  // a CephFS storage: its key is opened behind a question of its own
  const ceph = { id: 'ceph', name: 'ceph', type: 'cephfs', desired: 'mounted', cephMonHosts: 'mon.example.test', cephUser: 'u', cephSecretEnc: mm._enc('made up') }; mm._state.mounts.push(ceph); mm._ensureModprobeShim = async () => { goes(mm); }; const rc = await mm._mountCephfs('ceph'), ck = [...drive.onLoop], cr = w.rows().ceph; await comes(); mm._state.mounts.pop(); w.what();
  ok(rc === false && ck.length === 0 && cr === 'start_data_away', 'a CephFS storage whose drive goes while its start is made ready: its key is not read, its row says why', { rc, ck, cr });
  // a mail folder: its worker renews its sign-in once an hour, by its own clock, with a client whose sealed half is opened with the key
  const mail = { id: 'mail', name: 'mail', type: 'gmail', desired: 'mounted', tokenEnc: mm._enc(J({ refresh_token: 'made up' })), mintedClient: { id: 'c-old', sealed: mm._enc('made up') } }; mm._state.mounts.push(mail); let cfg = null; const start = mm.gmail.start; mm.gmail.start = (c) => { cfg = c; }; mm._mountGmail('mail'); mm.gmail.start = start; mm.gmail._presets = () => [{ key: 'default', clientId: 'c-new', clientSecret: 'made up' }];
  const net = globalThis.fetch, sent = []; globalThis.fetch = async (u, o) => { sent.push(String(o.body)); return { ok: true, json: async () => ({ access_token: 'renewed', expires_in: 3600 }) }; }; const worker = (c) => ({ cfg: c, state: 'syncing', tok: { refresh_token: 'made up' } }); let told = 0; mm.gmail._onProgress = () => { told++; };
  goes(mm); const box = worker(cfg), p1 = mm.gmail._accessToken(box); await sleep(200); const waitsM = { onLoop: [...drive.onLoop], sent: sent.length, state: box.state, told }; await comes(); const tok = await p1, by = sent.splice(0).join(); goes(mm); await mm.gmail._accessToken(worker({ ...cfg, ready: null })); const redM = [...drive.onLoop]; await comes(); globalThis.fetch = net; mm._state.mounts.pop();
  ok(waitsM.onLoop.length === 0 && waitsM.sent === 0 && tok === 'renewed' && /client_id=c-old/.test(by), 'a mail folder\'s sign-in is renewed behind the drive\'s answer, with the client it was made with', { waitsM, tok, by });
  ok(waitsM.state === 'waiting' && waitsM.told === 1 && box.state === 'syncing' && told === 2, 'its row is told that the pass waits, and that it goes on, once each', { waitsM, is: box.state, told });
  ok(redM.some((c) => /\.mounts-key$/.test(c)), 'RED: with no question the key is read on the hub\'s thread, by the worker\'s own clock', redM); w.off();
}

part('② WHERE THE PROGRAM IS');
{
  const w = world(MountManager), { mm } = w; await mm._lookProg(); const run = () => mm._rcloneProbeRun(['lsf', 'VS:'], {}, 1000), cmds = () => w.asks.splice(0).map((a) => (a.cmd === w.own ? 'own' : a.cmd));
  const gone = { started: false, code: null, error: 'ENOENT' }, fine = w.answer; w.answer = (cmd) => (cmd === w.own && !fs.existsSync(w.own) ? gone : fine());
  goes(mm); const quiet = await heldFor(async () => { for (let i = 0; i < 50; i++) mm.rcloneBin(); void mm._lookProg(); await mm._lookProg(); }), asked = [...drive.onLoop], stands = mm.rcloneBin(); await comes();
  ok(asked.length === 0 && stands === w.own, `its place is remembered: asked fifty times with the drive away, no call there (${quiet} ms), and a look with no answer changes nothing`, { asked, stands });
  fs.unlinkSync(w.own); const r1 = await run(), c1 = cmds(); ok(r1.code === 0 && J(c1) === J(['own', 'rclone']), 'taken away by hand: the start that misses it looks once more and tries the PATH\'s', { r1, c1 });
  w.answer = () => gone; const r2 = await run(), c2 = cmds(); ok(r2.error === 'ENOENT' && J(c2) === J(['rclone']), 'nowhere: the start\'s own refusal, and no second try of the same place', { r2, c2 });
  fs.writeFileSync(w.own, 'laid by hand'); const r3 = await run(), c3 = cmds(); ok(r3.error === 'ENOENT' && J(c3) === J(['rclone', 'own']), 'there now, and it cannot be started: one more try, then the refusal', { r3, c3 });
  w.answer = fine; fs.unlinkSync(w.own); await mm._lookProg(); const flags = mm._rcloneFlagsGen || 0; fs.writeFileSync(w.own, 'another one, laid by hand'); const before = mm.rcloneBin(); mm._progAt = Date.now() - 6 * 60e3; mm._state.mounts.length = 0; await mm._healthSweep(); await diskAnswered();
  ok(before === 'rclone' && mm.rcloneBin() === w.own && mm._rcloneFlagsGen > flags, 'one laid there by hand is met by a look of the sweep, and what was learnt of the other is forgotten', { before, now: mm.rcloneBin() });
  w.answer = (cmd) => (cmd === 'rclone' ? gone : fine()); fs.unlinkSync(w.own); await mm._lookProg(); mm._tools = new Map(); const no = await mm.rcloneAvailable(); fs.writeFileSync(w.own, 'x'); const yes = await mm.rcloneAvailable(); ok(no === false && yes === true, '«not there» on the Storage page looks once more: laid by hand, it is there at the next read', { no, yes }); w.off();
}

part('③ THE LAST LINES, THE WORDS, A PARKED STORAGE');
{
  const w = world(MountManager), { mm } = w; await mm._lookProg(); fs.mkdirSync(path.join(w.data, 'mount-logs'), { recursive: true }); fs.writeFileSync(path.join(w.data, 'mount-logs', 'down.log'), 'one\ntwo\n');
  const lines = await mm.tailMountLog('down', 5); goes(mm); const none = await mm.tailMountLog('down', 5), asked = [...drive.onLoop]; await comes();
  ok(J(lines) === J(['one', 'two']) && none.length === 0 && asked.length === 0, 'the last lines of a log; none while its drive is away, and nothing asked on the thread', { lines, none, asked });
  const code = async (error) => { w.answer = (cmd, args, o) => (o.detach ? { started: false, code: null, error } : { started: true, code: 0 }); const r = await mm.mount('down'); const c = mm._errorCodeOf('down'); return { r, code: c.errorCode, why: (c.errorParams || {}).why || '' }; };
  const late = await code('LOG_AWAY'), full = await code('LOG ENOSPC'); ok(late.r === false && late.code === 'start_log_refused' && late.why === 'ETIMEDOUT' && full.code === 'start_log_refused' && full.why === 'ENOSPC', 'a start whose log did not open in time, or was refused by the disk, says so on its row, with the reason', { late, full });
  const D = {}; for (const l of ['zh', 'ja']) D[l] = (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default;
  const SB = read('src/lib/sidebar-mounts.js'), WAIT = (/m\.gmailState === 'waiting'\) \{[^\n]*\n\s*sync\.textContent = tr\('([^']+)'\);/.exec(SB) || [])[1];
  ok(!!WAIT && !!D.zh[WAIT] && !!D.ja[WAIT] && SB.indexOf("m.gmailState === 'waiting'") < SB.indexOf('prog && prog.total > 0'), 'the page: a mail folder that waits says so in three languages, before the count of a pass that stands still', WAIT);
  const K = ['start_data_away', 'start_log_refused'].map((c) => MW.WORDS[c]); ok(K.every((k) => k && D.zh[k] && D.ja[k]) && /磁盘/.test(D.zh[K[0]]) && /ディスク/.test(D.ja[K[0]]), 'both sentences in Chinese and Japanese', K);
  const mine = mm._state.mounts[2], reads = ['start_data_away', 'start_log_refused'].map((c) => { mm._errors.set('down', mm._sayW('down', c, { why: 'ENOSPC' })); return mm._authRefused(mine); }); mm._errors.set('down', 'login expired'); ok(J(reads) === J([false, false]) && mm._authRefused(mine), 'neither reads as a refused sign-in, which the sweep would leave to the person', reads);
  const m = mm._state.mounts[2]; m.parked = { n: 2, trying: true, triedAt: 1, nextAt: 9e15, mp: mm.pathOf(m) }; goes(mm); await mm.mount('down', { via: 'parkTry' }); await comes(); ok(m.parked && m.parked.trying === false && m.parked.n === 2 && m.parked.nextAt <= Date.now(), 'a parked storage\'s own try that met the drive away is not counted, and is due again', m.parked); delete m.parked;
  // the last words of a start that died are read while its row still says «starting»
  let end = null; mm._daemonAlive = async () => false; delete mm._watchStart; mm._waitMounted = () => new Promise((r) => { end = () => r('died'); }); mm._countCacheFiles = async () => ({ n: 0, capped: false }); mm._bumpGen('down'); mm._errors.clear(); drive.real = true;
  const died = async ({ before = false, during = false, connect = false } = {}) => {
    goes(mm); m.desired = 'mounted'; void mm._watchStart(m, mm.pathOf(m), 1); if (before) await mm.unmount('down'); end(); if (!before) await untilFact(() => drive.out.some((x) => /down\.log/.test(x)), 'the look at its log'); const starting = mm._starting.has('down');
    if (during) await mm.unmount('down'); const again = connect ? await mm.mount('down') : null, asked = mm._errorCodeOf('down').errorCode || ''; await comes(); await untilFact(() => !mm._starting.has('down'), 'the start\'s end'); await diskAnswered(); const is = mm._errors.get('down') || '', blocked = mm.pathBlocked(mm.pathOf(m)); mm._errors.clear(); return { starting, is, again, asked, blocked }; };
  const left = await died(), gone = await died({ during: true }), early = await died({ before: true }), joins = await died({ connect: true }), anew = await died({ during: true, connect: true });
  // behind an Unmount a Connect that really starts, while the last lines of the one before are still read: the old watch leaves the new start's row and its block alone
  const slow = gate(); mm._outs['tail down'] = { at: performance.now(), patience: 1e9, p: slow.p }; m.desired = 'mounted'; void mm._watchStart(m, mm.pathOf(m), 1); end(); await diskAnswered(); await mm.unmount('down'); w.answer = () => ({ started: true, code: 0, stdout: '', stderr: '' });
  end = null; const second = mm.mount('down'); await untilFact(() => end, 'the second start'); delete mm._outs['tail down']; slow.open(''); await diskAnswered(); await sleep(20);
  const both = { starting: mm._starting.has('down'), blocked: !!mm.pathBlocked(mm.pathOf(m)) }; end(); await second; await untilFact(() => !mm._starting.has('down'), 'its end'); await diskAnswered(); mm._errors.clear();
  // a removal and an edit of one that is coming up take it down first
  m.desired = 'mounted'; const took = [], un = mm.unmount; mm.unmount = async (id) => { took.push([id, m.name]); mm._starting.clear(); return true; }; const again2 = mm.mount; mm.mount = async () => { took.push(['mount', m.name]); return true; }; mm._landed = async () => { }; mm._afterSave = (f) => f();
  mm._starting.set('down', { pid: 1 }); await mm.update('down', { name: 'renamed' }); mm._starting.set('down', { pid: 1 }); const gone2 = mm._state.mounts.length; await mm.remove('down'); mm.unmount = un; mm.mount = again2; const left2 = mm._state.mounts.length; drive.real = false;
  ok(left.starting && gone.starting && /two/.test(left.is) && gone.is === '' && early.is === '', 'a start that died: its row says «starting» until its last lines are read, then says them; an Unmount before or meanwhile has the last word', { left, gone, early });
  ok(!left.blocked && !gone.blocked && !early.blocked && !joins.blocked && !anew.blocked && both.starting && both.blocked, 'its folder is let go in each of these, and stays blocked where another start has it by now', { left, gone, early, joins, anew, both });
  ok(J(took) === J([['down', 'down'], ['mount', 'renamed'], ['down', 'renamed']]) && left2 === gone2 - 1, 'an edit of a storage that is coming up takes it down first and connects it anew; a removal takes it down before its record goes', { took, gone2, left2 });
  ok(joins.again === 'starting' && anew.again === false && anew.asked === 'start_data_away', 'a Connect meanwhile joins it; one behind an Unmount is a connect of its own', { joins, anew }); w.off();
}

part('④ AN ACT WHILE A STORAGE IS COMING UP, AND WHAT A ROUND OWES');
/** every scene of this part over one MountManager; `starts`: the hosts of the programs that were started, in turn */
const acts = async (M) => {
  const out = {}, w = world(M), { mm } = w, fine = w.answer, down = mm._state.mounts[2]; await mm._lookProg(); mm._landed = async () => { }; mm._afterSave = (f) => f();
  const others = mm._state.mounts.slice(0, 2).map((m) => mm.pathOf(m)), alive = mm._daemonAlive = async (mp) => others.includes(mp);   // the two that are well have their programs, and nothing runs where a start or an end is looked at
  const starts = () => w.asks.splice(0).filter((a) => a.what === 'start').map((a) => a.host || a.type), pushed = (m) => { mm._state.mounts.push(m); return m; };
  const anew = (desired) => { w.up.delete('down'); down.desired = desired; mm._errors.clear(); mm._reconnects?.clear(); w.asks.length = 0; w.answer = fine; };
  let edited = 0; const edit = (sshHost) => { const p = mm.update('down', { sshHost }); edited++; return p; };
  // a first Connect stands at the drive's question while the person acts; the edit is the last act
  const first = async (act) => { anew('unmounted'); mm._dataOkAt = 0; w.hold = gate(); const n = w.questions, e = edited, p = mm.mount('down'); await untilFact(() => w.questions > n, 'the question'); const rest = act(); await untilFact(() => edited > e, 'the edit');
    w.hold.open(); w.hold = null; const said = await p; await rest; await diskAnswered(); return { said, desired: down.desired, starts: starts() }; };
  out.edit = await first(() => edit('one.example.test'));
  out.stopped = await first(async () => { await mm.unmount('down'); await edit('two.example.test'); });
  out.last = await first(async () => { await mm.unmount('down'); void mm.mount('down'); await edit('three.example.test'); });
  { anew('mounted'); w.up.add('down'); const g = gate(); mm._daemonAlive = async () => { await g.p; w.up.delete('down'); return false; }; const p = edit('four.example.test'), q = mm.unmount('down'); g.open(); await Promise.all([p, q]); mm._daemonAlive = alive; await diskAnswered(); out.during = { desired: down.desired, starts: starts() }; }
  { anew('mounted'); w.up.add('down'); const g = gate(), dir = mm._ensureMountpointDir; let at = false; mm._ensureMountpointDir = async () => { at = true; await g.p; return null; }; const p = mm.update('down', { customPath: path.join(ROOT, 'elsewhere') }); await untilFact(() => at, 'the look at the new folder'); await mm.unmount('down'); w.up.delete('down'); g.open(); await p; await diskAnswered(); mm._ensureMountpointDir = dir; out.path = { desired: down.desired, starts: starts() }; down.customPath = null; }
  { anew('mounted'); (mm._starting = mm._starting || new Map()).set('down', { pid: 1 }); mm._daemonAlive = async () => { mm._starting.delete('down'); return false; }; const land = mm._landed; mm._landed = async () => { throw new Error('not on the disk'); };
    const said = await edit('five.example.test').then(() => '', (e) => e.message); mm._landed = land; mm._daemonAlive = alive; const desired = down.desired; await mm._healthSweep(); out.unlanded = { said, desired, starts: starts() }; }
  { anew('mounted'); mm._errors.set('down', MW.WORDS.start_sign_in_over); const land = mm._landed; mm._landed = async () => { throw new Error('not on the disk'); }; await edit('six.example.test').catch(() => { }); mm._landed = land; await mm._healthSweep(); out.refused = starts(); }
  // a OneDrive whose row says that its sign-in is over; the person signs in again, twice, while nothing reaches the disk; a round goes by; then it lands
  const renew = async (act = async () => { }) => { anew('unmounted'); const od = mm._state.mounts[1], land = mm._landed, rides = mm._afterSave, lands = [], made = J({ access_token: 'new', refresh_token: 'up' }); od.desired = 'mounted'; w.up.delete('od'); mm._errors.set('od', MW.WORDS.start_sign_in_over); mm._daemonAlive = async (mp) => mp === others[0];
    mm._landed = async () => { throw new Error('not on the disk'); }; mm._afterSave = (f) => { lands.push(f); }; const said = []; for (let i = 0; i < 2; i++) said.push(await mm.applyDriveToken('od', made).then(() => '', (e) => e.message)); await mm._healthSweep(); const early = starts(); await act();
    mm._landed = land; mm._afterSave = rides; for (const f of lands) f(); for (let i = 0; i < 40 && !w.asks.some((a) => a.what === 'start'); i++) await sleep(5); await diskAnswered(); const r = { said, early, waits: lands.length, starts: starts(), kept: mm._dec(od.tokenEnc) === made }; od.desired = 'mounted'; w.up.add('od'); mm._daemonAlive = alive; return r; };
  out.renewed = await renew(); out.renewedOff = await renew(() => mm.unmount('od'));
  { anew('unmounted'); const root = pushed({ id: 'root', name: 'root', type: 'rclone', rcloneType: 'b2', paramsEnc: {}, desired: 'unmounted' }), g = gate(); let at = false; mm._probeRootDenied = async () => { at = true; await g.p; return false; };
    const p = mm.mount('root'); await untilFact(() => at, 'the look at its root'); await mm.convert('root', 'credential'); g.open(); await p; delete mm._probeRootDenied; mm._state.mounts.pop(); out.convert = { kind: root.kind || '', desired: root.desired, starts: starts() }; }
  { anew('unmounted'); const g = gate(), adopt = mm._adoptable; let at = false; mm._adoptable = async () => { at = true; await g.p; return 7; }; const p = mm.mount('down'); await untilFact(() => at, 'the look for its program'); await mm.unmount('down'); g.open(); await p; mm._adoptable = adopt; out.adopted = { desired: down.desired, up: w.up.has('down') }; }
  const log = async (away) => { anew('mounted'); w.answer = (cmd, args, o) => { if (!o.detach) return fine(); if (away) goes(mm); return { started: false, code: null, error: 'LOG_AWAY' }; }; await mm._maybeAutoRemount(down); const r = { code: mm._errorCodeOf('down').errorCode, tries: mm._reconnects.get('down')?.attempts || 0 }; if (away) await comes(); return r; };
  out.log = await log(false); out.logAway = await log(true);
  { anew('unmounted'); mm._dataOkAt = 0; await mm._dataAnswers(); const all = mm._state.mounts.splice(0), n = w.questions; goes(mm); mm._keyNo = null; await mm._healthSweep(); out.none = { path: w.path, asked: w.questions - n, onLoop: [...drive.onLoop] }; await comes(); mm._state.mounts.push(...all); }
  { anew('mounted'); const mp = mm.pathOf(down); mm._noteReconnectBackoff('down', { sweep: mm._sweepN || 0 }); mm.blockPath(mp, 90e3); w.fuse = () => { w.fuse = null; goes(mm); }; await mm._healthSweep(); const met = w.rows().down; starts(); await comes(); await mm._healthSweep(); out.torn = { met, starts: starts() }; mm.unblockPath(mp); }
  { anew('unmounted'); const ceph = pushed({ id: 'ceph', name: 'ceph', type: 'cephfs', desired: 'unmounted', cephMonHosts: 'mon.example.test', cephUser: 'u', cephSecretEnc: mm._enc('made up') }), g = gate(); let at = false; mm._ensureModprobeShim = async () => { };
    w.answer = async (cmd, args) => { if (cmd === 'sudo' && args[1] === 'mount') { at = true; await g.p; w.up.add('ceph'); } return fine(); }; const p = mm.mount('ceph'); await untilFact(() => at, 'its mount'); await mm.unmount('ceph'); g.open(); const said = await p; delete mm._ensureModprobeShim; mm._state.mounts.pop(); w.up.delete('ceph');
    out.kernel = { said, desired: ceph.desired, umounts: w.asks.splice(0).filter((a) => a.args[1] === 'umount').length }; }
  { anew('unmounted'); const share = mm._state.mounts.shift(), file = path.join(w.data, '.mounts-key'), row = () => (mm.list().find((r) => r.id === 'od').keyFile || {}).code || ''; await mm._healthSweep(); const before = row(); fs.renameSync(file, `${file}.kept`); await mm._healthSweep(); const gone = row(); fs.renameSync(`${file}.kept`, file); await mm._healthSweep(); out.key = { before, gone, back: row() }; mm._state.mounts.unshift(share); }
  w.off(); return out;
};
{
  const now = await acts(MountManager); part('  over the lines as they were');
  const WERE = [['    const wasMounted = this._wanted(m);', '    '], ['    let reseeded = false;', "    const wasMounted = this.isMounted(m) || m.desired === 'mounted'; let reseeded = false;"], ['    if (!reseeded) wish();\n', ''], ["catch (e) { wish(); if (m.desired === 'mounted' && this._authRefused(m)) { this._errors.delete(id); this._notify(); } throw e; }", 'catch (e) { throw e; }'],
    ["      if (!owed.has(holder.id) && this._hold.writable('a storage change')) { owed.add(holder.id); this._afterSave(() => { if (owed.delete(holder.id) && there()) this._signedIn(holder, hrow).catch(() => { }); }, 'a Drive sign-in'); }\n", ''],
    ['const down = this._upOrComing(m) ? this.unmount(id) : null, word0 = this._word?.get(id) || 0;\n    await down;\n', 'const down = this._upOrComing(m) ? this.unmount(id) : null; await down; const word0 = this._word?.get(id) || 0;\n'],
    ['      if (moved()) return false;   // converted, edited, disconnected or removed while the root was asked (up to 20 s): that act has the last word\n', ''], ['if (pid0) { if (moved()) return false; ', 'if (pid0) { '], ['const away = !!st.away || !(await this._dataAnswers());', 'const away = true;'],
    ['envAdd: { PATH: DISK_ASK_PATH }', "envAdd: { PATH: process.env.PATH || '' }"], ['if (any ? !(await this._dataThere()) : (this._dataAwayAt = 0)) return;', 'if (!(await this._dataThere())) return;'],
    ['    if (!m.parked && this.pathBlocked(this.pathOf(m))) (this._reconnects = this._reconnects || new Map()).set(m.id, { attempts: 0, nextAt: 0, afterSweep: this._sweepN || 0 });\n    else this', '    this'],
    ['        if (moved()) { if (endedOk(r) || noAnswer(r)) await this._kernelUnmount(m, mp, () => true); return resolve(false); }\n', ''],
    ['      if (any && this._keyNo !== undefined) { const was = JSON.stringify(this._keyNo); this._keyNo = undefined; if (JSON.stringify(this._keyFact()) !== was) this._notify(); }', '      ']];
  const was = await acts(MC.load('src/mounts.js', WERE.reduce((t, [from, to], i) => anchored(t, from, to, `as-it-was ${i + 1}`), MSRC), 'as-it-was').MountManager), both = (k) => ({ now: now[k], was: was[k] });
  ok(J(now.edit) === J({ said: 'starting', desired: 'mounted', starts: ['one.example.test'] }) && was.edit.starts.length === 0 && was.edit.desired === 'unmounted', 'an edit saved while a first Connect still says «Connecting…» ends in ONE mount with the new settings, and the press is answered «on its way»; RED (today\'s line): nothing is started in its place', both('edit'));
  ok(now.stopped.starts.length === 0 && now.stopped.desired === 'unmounted', 'with an Unmount between them: none', now.stopped);
  ok(J(now.last.starts) === J(['three.example.test']) && now.last.desired === 'mounted' && was.last.starts.length === 0, 'an Unmount and a Connect again before the edit: that Connect is the last word, one mount with the new settings', both('last'));
  ok(now.during.starts.length === 0 && now.during.desired === 'unmounted' && was.during.starts.length === 1, 'an Unmount pressed while the edit takes its storage down has the last word; RED: connected against it', both('during'));
  ok(now.path.starts.length === 0 && now.path.desired === 'unmounted' && was.path.starts.length === 1, 'and one pressed while the edit still waits for the folder of a new path; RED: connected against it', both('path'));
  ok(now.unlanded.said === 'not on the disk' && now.unlanded.desired === 'mounted' && J(now.unlanded.starts) === J(['five.example.test']) && was.unlanded.desired === 'unmounted' && was.unlanded.starts.length === 0, 'an edit of one that is coming up whose landing fails keeps the wish: the sweep starts it, with the new settings; RED: lost', both('unlanded'));
  ok(J(now.refused) === J(['six.example.test']) && was.refused.length === 0, 'the same of one whose sign-in had been refused: the refusal was said of the settings before, and the sweep starts it; RED: never', both('refused'));
  ok(J(now.renewed) === J({ said: ['not on the disk', 'not on the disk'], early: [], waits: 1, starts: ['onedrive'], kept: true }) && was.renewed.waits === 0 && was.renewed.starts.length === 0, 'a new sign-in given while nothing reaches the disk: the press is told so, and as it lands the storage is connected with it, once; RED: off until somebody presses', both('renewed'));
  ok(now.renewedOff.waits === 1 && now.renewedOff.starts.length === 0, 'with a Disconnect before it lands: it stays off', now.renewedOff);
  ok(J(now.convert) === J({ kind: 'credential', desired: 'unmounted', starts: [] }) && was.convert.kind === '', 'a Convert pressed while the root is asked stands; RED: undone', both('convert'));
  ok(now.adopted.desired === 'unmounted' && !now.adopted.up && was.adopted.up, 'an Unmount pressed while its program is looked for: nothing is adopted; RED: adopted and wanted again', both('adopted'));
  ok(J(now.log) === J({ code: 'start_log_refused', tries: 1 }) && J(now.logAway) === J({ code: 'start_data_away', tries: 0 }) && was.log.code === 'start_data_away' && was.log.tries === 0, 'one log that does not open while the drive answers: said of the log, and the try is counted; with the drive away the row says so, and none is; RED: the drive blamed, and a whole connect each minute', { ...both('log'), away: now.logAway });
  ok(now.none.asked === 0 && now.none.onLoop.length === 0 && now.none.path.split(':').every((d) => /^\/usr\/s?bin$|^\/s?bin$/.test(d)) && was.none.asked === 1 && was.none.path === process.env.PATH, 'no storage at all: nobody asks the drive, and nothing there is read; the question\'s program is looked for in the system\'s folders alone', both('none'));
  ok(now.torn.met === 'start_data_away' && J(now.torn.starts) === J(['six.example.test']) && was.torn.met === 'start_data_away' && was.torn.starts.length === 0, 'a storage taken down just before the drive went: its block, which every round renews, does not hold it past the first round behind the answer; RED: one round late', both('torn'));
  ok(now.kernel.said === false && now.kernel.desired === 'unmounted' && now.kernel.umounts === 2 && was.kernel.desired === 'mounted' && was.kernel.umounts === 1, 'an Unmount pressed while the kernel mount runs: what it mounted all the same is let go, nothing is written; RED: mounted against the person\'s word', both('kernel'));
  ok(now.key.before === '' && now.key.gone === 'key-missing' && now.key.back === '' && was.key.gone === '', 'the key\'s file taken away, and laid back: the rows say each within a round, though no sign-in is opened; RED (the line cut): not said', both('key'));
}
{
  // a hub that is born while the drive is away: the program's place is not known yet, and its version is still to be asked
  const w = world(MountManager), { mm } = w, fine = w.answer, versions = () => w.asks.splice(0).filter((a) => a.what === 'version').map((a) => (a.cmd === w.own ? 'own' : a.cmd)); w.answer = (cmd, args) => (args[0] === 'version' ? { started: true, code: 0, stdout: `rclone ${MountManager.RCLONE_PIN}\n` } : fine());
  goes(mm); await mm.maybeUpgradePinnedRclone(); const born = { owed: mm._pinOwed, has: await mm.rcloneAvailable(), asked: versions(), onLoop: [...drive.onLoop] }; await comes(); mm._state.mounts[2].desired = 'unmounted'; await mm._healthSweep(); await diskAnswered(); const then = { owed: mm._pinOwed, asked: versions() }; await mm._healthSweep(); const once = versions();
  ok(born.owed === true && born.has === null && born.asked.length === 0 && born.onLoop.length === 0 && then.owed === false && J(then.asked) === J(['own']) && once.length === 0, 'born while the drive is away: whether the program is there is not known, and is not said; its version, owed since the start, is asked by the first round with an answer, by the starter, once', { born, then, once });
  // …and the drive answers while that one look is not home: nothing is started from a place nobody knows
  const x = world(MountManager), mx = x.mm, g = gate(), d = mx._state.mounts[2]; await mx._lookProg(); mx._prog = null; mx._outs = { prog: { at: performance.now(), patience: 1e9, p: g.p } }; drive.short = true; const said = await mx.mount('down'), row = x.rows().down, early = x.asks.splice(0).filter((a) => a.what === 'start').length; drive.short = false; delete mx._outs.prog; g.open(null); await mx._lookProg(); await mx._healthSweep();
  const starts = x.asks.splice(0).filter((a) => a.what === 'start').map((a) => a.host); ok(said === false && row === 'start_data_away' && early === 0 && d.desired === 'mounted' && J(starts) === J(['files.example.test']), 'the first look for the program is not home: no start, the row waits, and the first round behind it starts the storage', { said, row, early, starts }); x.off(); w.off();
}
{
  // three wanted storages are down, and a fourth one is removed while the round is cut short right before it
  const w = world(MountManager), { mm } = w, fine = w.answer, s = mm._state.mounts; await mm._lookProg(); mm._afterSave = (f) => f(); s.push({ ...s[2], id: 'last', name: 'last', sshHost: 'last.example.test' }); w.up.clear(); w.answer = (cmd, args, o) => { if (o.detach && !drive.away) goes(mm); return fine(); };
  const starts = () => w.asks.splice(0).filter((a) => a.what === 'start').map((a) => a.host || a.type); await mm._healthSweep(); const cut = { starts: starts(), at: mm._sweepAt }; await mm.remove('od'); await mm._healthSweep(); const away = starts(); w.answer = fine; await comes(); await mm._healthSweep(); const back = starts(); await mm._healthSweep(); const after = starts();
  ok(J(cut) === J({ starts: ['s3'], at: 'od' }) && away.length === 0 && J(back) === J(['files.example.test', 'last.example.test']) && after.length === 0, 'three wanted storages, and one removed where the round was cut short: each is started once, in its order, none is forgotten', { cut, away, back, after });
  // a drive whose waiting call ends at the kill: no child stands, so each question is a new one, one at a time
  w.ends = true; goes(mm); const n = w.questions, two = await Promise.all([mm._dataAnswers(), mm._dataAnswers()]), one = w.questions - n, held = mm._dataHeld || null, more = [await mm._dataAnswers(), await mm._dataAnswers()], three = w.questions - n; await comes(); const well = await mm._dataAnswers(); w.ends = false;
  ok(![...two, ...more].some(Boolean) && one === 1 && three === 3 && held === null && well === true, 'a question whose child ends at its kill: no answer all the same, one child for all who ask meanwhile, a new one for the next, and well again at once', { two, one, more, three, well }); w.off();
}

part('the end'); CS.setChildStarter(null);
console.warn = warn; globalThis.setTimeout = later; clearInterval(up);
report();
