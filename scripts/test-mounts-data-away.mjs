#!/usr/bin/env node
// test-mounts-data-away — THE DRIVE WITH THE HUB'S DATA DOES NOT ANSWER, AND THE STORAGES DO NOT STOP THE HUB (主开发 r18809, lane bl-storage).
// The hub's own thread draws every page. What src/mounts.js does there by a clock or a reconnect asked the drive that holds the data folder: where the mount
// program is (every probe, every connect, every page read), the key a storage's sign-in is opened with, the log of a start. A drive that does not answer held every
// window for as long.
//   ① nobody presses: the minute's question (a shared bucket, asked every round), the half hour's (a OneDrive) and a reconnect, on the real MountManager over a data
//     folder that does not answer. Not one call of the hub's thread there, one question out beside it whatever is asked, nothing asked of a provider, no storage that is well
//     is touched; the storage that would start says why, and starts by itself with the first round behind the answer. A drive that goes in the middle of a round; a question that
//     never returns; an Unmount while it is out; what a mail folder, a CephFS, the evidence of a hang and a start that is coming up do meanwhile; the paths that are blocked stay so.
//     RED: the question left out and the release's look for the program; the key's state asked of the file for every list; a mail folder's sign-in renewed with no question
//   ② where the program is: remembered; gone at a start ⇒ one new look and one more try, then the start's own refusal; laid by hand ⇒ met by a look of the sweep
//   ③ the log of a start, in the real starter: one that does not open holds that start alone, and what opens later starts nothing; the marker and the rotation; the old road
//     (after two faults) the same; the starter ends with the hub though a log still stands. RED: the log opened on the starter's own thread; its last word cut
//   ④ the last lines of a log that does not answer are none, asked beside the loop; the two sentences of the row in three languages; a parked storage's own try is not counted;
//     the person's word against a start that is coming up: Unmount, Connect, a removal, an edit
// THE DRIVE IS IN THE LEG's HAND: a call beside the loop on the folder waits while it is `away`; one on the thread is written down and stands HOLD_MS (as the thread would, only for ever).
// ③ and ④ use a pipe nobody reads or writes: its opening stands in the kernel, as on such a drive. Run: node scripts/test-mounts-data-away.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { diskAnswered, untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, ROOT = scratchDir('storages-data-away');
const { ok, report } = checker(), MC = mutantCopies('storages-data-away', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const HOLD_MS = 25, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the product waits up to five seconds for a disk (a mail folder asks every fifteen): here a moment, while the drive is away and never else (its own number is read from its text below); `real`: a leg whose drive comes back meanwhile
const later = globalThis.setTimeout; globalThis.setTimeout = Object.assign((fn, ms, ...a) => later(fn, ms >= 1000 && ms <= 15000 && drive.away && !drive.real ? 60 : ms, ...a), later);

// ── the drive ──
// onLoop: calls of the hub's thread there; out: calls beside the loop, one file thread each; kids: the children that stand at it. `full`: the drive is well and no file thread is free
const drive = { dir: null, away: null, real: false, full: null, onLoop: [], out: [], kids: [] };
const on = (p) => typeof p === 'string' && (p === drive.dir || p.startsWith(drive.dir + path.sep)), there = (p) => !!drive.away && on(p);
const stand = new Int32Array(new SharedArrayBuffer(4));
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name]; fs[name] = Object.assign(function (p, ...a) { if (there(p)) { drive.onLoop.push(`${name} ${path.relative(drive.dir, p) || '.'}`); Atomics.wait(stand, 0, 0, HOLD_MS); } return real.call(this, p, ...a); }, real);
}
const opened = [];   // every opening beside the loop, away or not
for (const name of ['stat', 'lstat', 'open', 'readFile', 'readdir', 'realpath', 'access', 'mkdir', 'rename', 'unlink']) {
  const real = fs.promises[name]; fs.promises[name] = async function (p, ...a) { if (name === 'open') opened.push(String(p)); if (there(p) || (drive.full && on(p))) { const q = `${name} ${path.relative(drive.dir, p) || '.'}`; drive.out.push(q); try { await (drive.away || drive.full).p; } finally { drive.out.splice(drive.out.indexOf(q), 1); } } return real.call(this, p, ...a); };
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
  const mm = new M({ dataDir: data }), asks = [], w = { mm, data, own, asks, off, questions: 0, hold: null, dead: false, answer: () => ({ started: true, code: 0, stdout: 'f.txt\n', stderr: '' }) };
  const enc = (t) => mm._enc(t);
  mm._state.mounts.push({ id: 'share', name: 'share', type: 's3', origin: 'imported', desired: 'mounted', endpoint: 'https://s3.example.test', bucket: 'b', accessKey: 'made-up', secretKeyEnc: enc('made up') },
    { id: 'od', name: 'od', type: 'onedrive', desired: 'mounted', driveId: 'd1', tokenEnc: enc(J({ access_token: 'made', refresh_token: 'up' })) },
    { id: 'down', name: 'down', type: 'sftp', desired: 'mounted', sshHost: 'files.example.test', sshUser: 'u', passEnc: enc('made up') });
  const up = new Set(['share', 'od']);
  Object.assign(mm, { _rcloneFlagsHelp: '--rc-addr', _save() { }, isMounted: (m) => up.has(m.id), _daemonAlive: async () => true, _probeMountpoint: async () => ({ health: 'ok', ms: 1 }), _daemonPids: async () => [],
    _adoptable: async () => 0, _ensureMountpointDir: async () => null, _carryCache: async () => true, _rcSocketReady: () => null, _watchStart: async (m) => { up.add(m.id); return true; } });
  CS.setChildStarter({ stats: () => ({}), run: async (cmd, args, o = {}) => { if (/^fusermount/.test(cmd)) return { started: true, code: 0 };
    if (cmd === 'test') { w.questions++; if (w.hold) await w.hold.p; if (w.dead) return { unknown: true, why: 'no starter' }; if (!there(args[1])) return { started: true, code: 1 }; o.onTimeout?.(0); drive.kids.push(o); return { started: true, timedOut: true }; }   // the question: a child that stands past its end is told and stays
    asks.push({ cmd, what: o.detach ? 'start' : args[0], type: (o.env || {}).RCLONE_CONFIG_VS_TYPE || '', log: o.detach || null }); const r = w.answer(cmd, args, o); return o.detach && r.started ? { ...r, pid: 1, starttime: 1 } : r; } });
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
  const net = globalThis.fetch, sent = []; globalThis.fetch = async (u, o) => { sent.push(String(o.body)); return { ok: true, json: async () => ({ access_token: 'renewed', expires_in: 3600 }) }; }; const worker = (c) => ({ cfg: c, tok: { refresh_token: 'made up' } });
  goes(mm); const p1 = mm.gmail._accessToken(worker(cfg)); await sleep(200); const waitsM = { onLoop: [...drive.onLoop], sent: sent.length }; await comes(); const tok = await p1, by = sent.splice(0).join(); goes(mm); await mm.gmail._accessToken(worker({ ...cfg, ready: null })); const redM = [...drive.onLoop]; await comes(); globalThis.fetch = net; mm._state.mounts.pop();
  ok(waitsM.onLoop.length === 0 && waitsM.sent === 0 && tok === 'renewed' && /client_id=c-old/.test(by), 'a mail folder\'s sign-in is renewed behind the drive\'s answer, with the client it was made with', { waitsM, tok, by });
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

part('③ THE LOG OF A START');
const PROC = 'src/server/child-starter-proc.js', PSRC = read(PROC), pipes = [];
const pipe = (name) => { const p = path.join(ROOT, name); execFileSync('mkfifo', [p], { stdio: 'ignore' }); return p; }, letGo = (p) => { const fd = fs.openSync(p, fs.constants.O_RDWR | fs.constants.O_NONBLOCK); pipes.push(fd); return fd; };   // both ends held: whoever stands at its opening goes on
const mark = (name) => path.join(ROOT, name), starts = (S, log, file, timeoutMs, more = {}) => S.run('sh', ['-c', 'echo up; echo ran >> "$1"', 'sh', mark(file)], { detach: { log, ...more }, wholeEnv: true, env: { PATH: process.env.PATH }, timeoutMs });
const quietLog = { warn() { } }, own = [];
/** one start whose log stands, one of another storage beside it; then the first one's log opens after all */
const two = async (S, tag) => {
  const stuck = pipe(`${tag}.stuck`), a = starts(S, stuck, `${tag}.a`, 400), b = starts(S, path.join(ROOT, tag, 'logs', 'b.log'), `${tag}.b`, 20000), rb = await b, ra = await a, again = await starts(S, stuck, `${tag}.again`, 700);
  const once = opened.filter((p) => p === stuck).length; letGo(stuck); let next; await untilFact(() => next && next.started, 'the log that opened after all', { step: async () => { next = await starts(S, stuck, `${tag}.next`, 20000); await sleep(20); } });
  if (rb.started) await untilFact(() => fs.existsSync(mark(`${tag}.b`)), 'the other storage\'s program'); await untilFact(() => fs.existsSync(mark(`${tag}.next`)), 'the next start\'s program');
  await untilFact(() => CS.standing.n === 0, 'its logs closed'); const held = fs.readdirSync('/proc/self/fd').filter((n) => { try { return fs.readlinkSync('/proc/self/fd/' + n) === stuck; } catch { return false; } }).length;
  return { a: ra.error || J(ra), b: rb.started === true, once, held, again: again.error, later: [`${tag}.a`, `${tag}.again`].filter((f) => fs.existsSync(mark(f))) };
};
{
  const S = CS.createChildStarter({ log: quietLog }); own.push(S); const r = await two(S, 'now'); part('  one road');
  ok(r.a === 'LOG_AWAY' && r.b === true, 'a log that does not open: that start is answered «not started» at its bound, and another storage\'s start beside it goes on', r);
  ok(r.again === 'LOG_AWAY' && r.later.length === 0, 'asked again meanwhile: the same word; and what the drive opens later starts nothing', r);
  const log = path.join(ROOT, 'turn', 'logs', 't.log'); fs.mkdirSync(path.dirname(log), { recursive: true }); fs.writeFileSync(log, 'the words of an earlier one\n'); const t = await starts(S, log, 'turn.ran', 20000, { mark: '=== a marker', rotateAt: 10 });
  await untilFact(() => /up/.test(fs.readFileSync(log, 'utf8')), 'the program\'s own line'); ok(t.started && fs.readFileSync(log, 'utf8') === '=== a marker\nup\n' && fs.readFileSync(log + '.1', 'utf8') === 'the words of an earlier one\n', 'past its size the log is moved aside; the marker stands first, the program\'s lines behind it', fs.readFileSync(log, 'utf8'));
  fs.writeFileSync(path.join(ROOT, 'a-file'), ''); const no = await starts(S, path.join(ROOT, 'a-file', 'x.log'), 'none', 20000); ok(no.started === false && /^LOG E[A-Z]+$/.test(no.error), 'a disk that refuses the log: its own code', no);
  const fault = path.join(ROOT, 'fault.js'); fs.writeFileSync(fault, 'process.exit(3);\n'); const O = CS.createChildStarter({ script: fault, log: quietLog }); own.push(O); for (let k = 0; k < 2; k++) await O.run('true', [], { timeoutMs: 3000 });
  const o = await two(O, 'old'); ok(O.stats().direct === true && o.a === 'LOG_AWAY' && o.b === true && o.again === 'LOG_AWAY' && o.later.length === 0 && o.once === 1 && o.held === 1, 'the old road, in the hub\'s own process, the same: the log asked once for the two starts, and what it opened later closed again (this suite\'s own end is left)', o);
  part('  both roads'); const OPENS = "  openStartLog({ log: m.log, mark: m.mark, rotateAt: m.rotateAt }, Number(m.timeoutMs)).then(go, no);\n", SYNC = "  let h = null; try { const fd = require('fs').openSync(String(m.log), 'a'); h = { fd, close: async () => require('fs').closeSync(fd) }; } catch (e) { return no(e); }\n  go(h);\n";
  const R = CS.createChildStarter({ script: MC.write(PROC, anchored(PSRC, OPENS, SYNC, 'on-its-thread'), 'on-its-thread'), log: quietLog, guardMs: 300 }); own.push(R); await R.run('true', [], { timeoutMs: 20000 });   // it is up
  const stuck = pipe('red.stuck'), ra = starts(R, stuck, 'red.a', 500), rb = await starts(R, path.join(ROOT, 'red', 'b.log'), 'red.b', 500); letGo(stuck); await ra;
  ok(rb.started !== true, 'RED: the log opened on the starter\'s own thread: the other storage\'s start has no answer either', rb);
  const ends = async (script, tag) => { const E = CS.createChildStarter({ ...(script ? { script } : {}), log: quietLog }), at = pipe(`${tag}.stuck`); await starts(E, at, tag, 300); const p = E.closePipe(), over = new Promise((r) => p.once('exit', () => r('ended')));
    let t; const is = await Promise.race([over, new Promise((r) => { t = setTimeout(() => r('stands'), script ? 1000 : 20000); })]); clearTimeout(t); letGo(at); await over; return is; };
  const LAST = "  if (standing.n) process.kill(process.pid, 'SIGKILL');", e = await ends(null, 'end'), eR = await ends(MC.write(PROC, anchored(PSRC, LAST, '  ', 'no-last-word'), 'no-last-word'), 'end-red');
  ok(e === 'ended' && eR === 'stands', `the hub is gone while a log still stands: the starter ends (${e}). RED: without its last word it waits for the drive (${eR})`, { e, eR });
}

part('④ THE LAST LINES, THE WORDS, A PARKED STORAGE');
{
  const w = world(MountManager), { mm } = w; await mm._lookProg(); fs.mkdirSync(path.join(w.data, 'mount-logs'), { recursive: true }); fs.writeFileSync(path.join(w.data, 'mount-logs', 'down.log'), 'one\ntwo\n');
  const lines = await mm.tailMountLog('down', 5); goes(mm); const none = await mm.tailMountLog('down', 5), asked = [...drive.onLoop]; await comes();
  ok(J(lines) === J(['one', 'two']) && none.length === 0 && asked.length === 0, 'the last lines of a log; none while its drive is away, and nothing asked on the thread', { lines, none, asked });
  const code = async (error) => { w.answer = (cmd, args, o) => (o.detach ? { started: false, code: null, error } : { started: true, code: 0 }); const r = await mm.mount('down'); const c = mm._errorCodeOf('down'); return { r, code: c.errorCode, why: (c.errorParams || {}).why || '' }; };
  const away = await code('LOG_AWAY'), full = await code('LOG ENOSPC'); ok(away.r === false && away.code === 'start_data_away' && full.code === 'start_log_refused' && full.why === 'ENOSPC', 'a start whose log did not open says so on its row; one whose log the disk refused, with the disk\'s word', { away, full });
  const D = {}; for (const l of ['zh', 'ja']) D[l] = (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default;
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

part('the end'); CS.setChildStarter(null); for (const S of own) { try { S.closePipe(); } catch { } } for (const fd of pipes) fs.closeSync(fd);
console.warn = warn; globalThis.setTimeout = later; clearInterval(up);
report();
