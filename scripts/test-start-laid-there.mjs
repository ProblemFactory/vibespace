#!/usr/bin/env node
// WHAT A START LAID ON ANOTHER MACHINE GOES WITH ITS REFUSAL (B-54e3, 主开发 r15710 (3); r16862 (4)). The REAL create in the world of test-first-record-lands (scripts/lib/first-record-world.mjs);
// the machine is a made-up home in a scratch folder, where another conversation's file lies; the commands of the one builder are run there. Every red a patched copy.
//   ① THE RECORD DOES NOT LAND after the machine's ladder laid its pieces, chat and terminal: by the dial road its bridge, its back-tunnel, its token file, its attach file here; by ssh its token
//     file and its attach file — RED each road
//   ② THE WAYS OUT OF THE ssh ROAD BETWEEN THAT FILE AND A PROGRAM'S START. In the road, nine: the account's key not placed (a chat, a terminal), another account's sign-in kept in that account's
//     folder there (a terminal, a chat), a writer not proven, the end that was asked for not proven, the vault locked in the middle, a line too long once the device road fell back,
//     a step that throws. Behind the road, two: a terminal of the OpenCode serve asked for on another machine, a starter that throws. The person is told, then that file goes — RED each. Where
//     the ship itself never answered and the start was then refused, the file that landed behind it goes too; and where the machine has left the list meanwhile, it is asked as the start had
//     it in hand — RED each. (The look for a program that still runs there, and a vault that is locked by then, refuse before anything is laid: test-session-spawn-line, and the leg behind the nine)
//     …AND OF A PAIRED MACHINE'S (主开发 r16988): the account's key not placed (a chat, a terminal), the attach's file breaks off as it is written here, the token file not taken there: the same goes, from the same one place. Where nothing was laid
//     there (the bridge does not come; a held terminal whose owed end is not cleared), the device is asked nothing. One of the two that waits, or fails, holds up no other; the journal says it by its code; the machine is asked by whoever pressed — RED each
//   ③ A START THAT GOES ON, takes up a program that runs already, or throws once it was handed over, keeps it — RED
//   ④ THE TAKE-BACK STANDS OR FAILS: the refusal is over all the same, and one that failed is one line in the journal, by its code alone — RED: waited for; said in the error's own words
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { firstRecordWorld } from './lib/first-record-world.mjs';
const { ok, report } = checker();
const { plain, sleep, waitFact, W, CREATE, M, text, red, WS, hubOf, DIAL, SSH, create, RUNS, attached, told, settled, CWD, KEEP } = firstRecordWorld('start-laid-there');
const LATER = 100;   // how long what stays is looked at: what goes is gone within a few turns

console.log('① the record does not land: what was laid there, and here, goes');
// the record does not land AFTER another machine's ladder laid its pieces: a dial machine, by what is asked of its device; an ssh one, by what
// the command does — a made-up home that the start's token file is laid in, where another conversation's lies
const LAID = red(CREATE, ' if (held.takeBack) setImmediate((back) => { Promise.resolve().then(back).catch(() => { }); }, held.takeBack);', '', 'laid-stays'), OTHER = '.tok-another';
const dial = async (ws, mode, { stays = false } = {}) => { const h = hubOf(); h.put('refuses', 'EIO'); const x = await create(h, { hostId: DIAL.id, mode }, { ws }); if (stays) await sleep(LATER); else await waitFact(() => h.did.length >= 3 && attached(h).length === 0, 'the take-back'); return { h, x, files: attached(h) }; };
for (const mode of ['chat', 'terminal']) {
  const p = await dial(WS, mode), kinds = p.h.did.map((d) => d.split(' ')[0]).sort().join(',');
  ok(p.h.starts.length === 0 && (p.x.error || {}).code === 'record-not-saved' && kinds === 'bridge,token,tunnel' && p.h.did.includes('tunnel 40999') && p.files.length === 0, `a ${mode} on a paired machine: its bridge, its back-tunnel and its token file are taken back, and the attach's file here (${p.h.did.length} acts, ${p.files.length} files left)`, { ...told(p.h, p.x), files: p.files });
  const q = await dial(LAID, mode, { stays: true });
  ok(q.h.did.length === 0 && q.files.length === 1, `RED (nothing taken back there): ${q.h.did.length} acts, the attach's file stays`, { ...told(q.h, q.x), files: q.files });
}
const farHome = (h, { onKey = null, onBack = null, lost = false } = {}) => {   // `onKey`: what the machine does with an account's key; `onBack`: …with the take-back's command, before it runs; `lost`: the ship's answer never comes, its file lands behind that
  const home = h.at('far'), bin = path.join(home, '.vibespace/bin'), editor = h.at('editor/code'); fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(bin, OTHER), ''); fs.mkdirSync(path.dirname(editor)); fs.writeFileSync(editor, '');
  const far = { editor, laid: null, back: null, there: () => plain.readdirSync(bin).sort().join(), run: async (cmd, args) => {
    const last = String(args[args.length - 1]);
    if (onKey && last.includes('/acct-made-up.key"')) return onKey();
    if (/rm -f .*\/bin\/\$t/.test(last)) { far.back = h.sent.map((m) => m.type).join(); if (onBack) await onBack(); }
    if (cmd === 'tar' && last.startsWith('.tok-')) { const file = plain.readFileSync(path.join(args[args.length - 2], last)), lay = () => { fs.writeFileSync(path.join(bin, last), file); far.laid = far.there(); }; if (lost) far.lay = lay; else lay(); }   // the ship: the token file as the start laid it
    else if (lost && last.startsWith('umask 077; ')) { setImmediate(far.lay); throw Object.assign(new Error('the suite\'s ship: no answer in time'), { killed: true, code: null }); }
    else if (last.startsWith('sh -c ')) execFileSync('/bin/sh', ['-c', last], { env: { HOME: home, PATH: process.env.PATH }, timeout: 20000 });   // a command of the one builder: run there, its input never given (a sweep's text is not run)
    return '';
  } };
  return far;
};
const ssh = async (ws, mode, { stays = false } = {}) => { const h = hubOf(), far = farHome(h); h.put('refuses', 'EIO'); const x = await create(h, { hostId: SSH.id, mode }, { ws, far }); if (stays) await sleep(LATER); else await waitFact(() => far.there() === OTHER && attached(h).length === 0, 'the take-back'); return { h, x, laid: String(far.laid), there: far.there(), files: attached(h) }; };
for (const [mode, n] of [['chat', 1], ['terminal', 0]]) {   // (n: a chat's attach file; a terminal's line needs none)
  const p = await ssh(WS, mode), q = await ssh(LAID, mode, { stays: true });
  ok(p.h.starts.length === 0 && (p.x.error || {}).code === 'record-not-saved' && p.laid.split(',').length === 2 && p.there === OTHER && p.files.length === 0, `a ${mode} over ssh: its own token file goes from that machine and another conversation's stays; the attach's file here goes too (${p.files.length} left)`, { ...told(p.h, p.x), laid: p.laid, there: p.there, files: p.files });
  ok(q.there === q.laid && q.laid.split(',').length === 2 && q.files.length === n, 'RED (nothing taken back there): its token file stays', { ...told(q.h, q.x), laid: q.laid, there: q.there, files: q.files });
}

console.log('② every way out of the ssh road before a program starts');
// EVERY WAY OUT OF THE ssh ROAD BEFORE A PROGRAM STARTS (r16862 (4)): the person is told, and then what this very start laid there goes, from the one place
const TOLD = red(CREATE, ' laid: (back) => { held.takeBack = back; },', '', 'not-told-what-is-laid'), AGAIN = { resume: true, resumeId: 'r9-made-up' };
const ACCT = { accountId: 'acct-made-up' }, accounts = new Proxy({ get: () => ({ id: 'acct-made-up', type: 'api-key' }), async resolveForStart(...a) { return this.resolveForSpawn(...a); }, resolveForSpawn: () => ({ id: 'acct-made-up', kind: 'api-key', secret: { var: 'MADE_UP_KEY', value: 'a stand-in' } }) }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) });
// …and an account whose sign-in goes along, where the folder there holds somebody else's (B-9f45)
fs.writeFileSync(path.join(CWD, 'made-up-login'), '');
const seated = (email) => () => ({ email }), HELD = { settings: { 'accounts.shipSubscriptionToRemote': true }, accounts: new Proxy({ get: () => ({ id: 'acct-made-up', type: 'api-key' }), async resolveForStart(...a) { return this.resolveForSpawn(...a); }, resolveForSpawn: () => ({ id: 'acct-made-up', name: 'made up', remoteCreds: { srcDir: CWD, files: ['made-up-login'], dirName: 'subs/acct-made-up', envVar: 'MADE_UP_DIR', look: { script: ':', who: seated('another@example.invalid') }, who: seated('own@example.invalid') } }) }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) }) };
const onKey = () => { throw new Error('the suite\'s machine takes no key'); }, runs = { sid: 'k-live-9', kind: 'agentd' }, says = (stdout) => async () => ({ runCmd: async () => ({ stdout, stderr: '', code: 0 }) }), locked = () => { throw Object.assign(new Error('the suite\'s vault is locked'), { code: 'vault_locked' }); };
const out = async (ws, data, { onKey: key = null, onBack = null, lost = false, stays = false, quiet = true, ...o } = {}) => {
  const h = hubOf(), far = farHome(h, { onKey: key, onBack, lost }), { warn, error } = console; if (quiet) console.warn = console.error = () => { };
  let x = null; try { x = await create(h, { hostId: SSH.id, ...data }, { ws, far, ...o }); if (stays) await sleep(LATER); else await waitFact(() => far.laid && far.there() === OTHER, 'the take-back'); await settled(); } finally { Object.assign(console, { warn, error }); }
  return { h, x, far, laid: !!far.laid && far.laid.split(',').length === 2, there: far.there(), says: `${(x.error || {}).code || ''} ${(x.error || {}).message || ''}${x.threw ? ` ${x.threw.split('\n')[0]}` : ''}` };
};
const WAYS = [
  ['the account\'s key is not placed there, a chat', ACCT, { accounts, onKey }, /Failed to place the account key/],
  ['the account\'s key is not placed there, a terminal', { ...ACCT, mode: 'terminal' }, { accounts, onKey }, /Failed to place the account key/],
  ['another account\'s sign-in is kept there, a terminal', { ...ACCT, mode: 'terminal' }, HELD, /^held_login_other /],
  ['another account\'s sign-in is kept there, a chat', ACCT, HELD, /^held_login_other /],
  ['one that may still write it there is not proven gone', AGAIN, { machine: { deviceBounded: says('UNPROVEN:4646\n') } }, /^resume-writer-unproven /],
  ['it still runs there, its end was asked for, and the machine does not say whether it ended', { ...AGAIN, endHeld: runs.sid }, { machine: { findKeeperFor: async () => ({ ...runs }), deviceBounded: async () => { throw new Error('the suite\'s link broke'); } } }, /^keeper-probe-failed /],
  ['the vault locks while the machine\'s agent is asked', {}, { agent: { ensureAgentdOnHost: async () => locked() } }, /^vault_locked /],
  ['the line is too long once the agent\'s road fell back', { extraArgs: '--made-up ' + 'y'.repeat(70000) }, { agent: { ensureAgentdOnHost: async () => { throw new Error('the suite\'s agent does not come'); } } }, /^start_too_long /],
  ['a step of the road throws', { mode: 'terminal' }, { machine: { sshArgs: (m, o) => { if (o && 'reverse' in o) throw new Error('the suite\'s step that fails'); return ['made-up']; } } }, /^ Internal error handling create Error: the suite's step that fails$/],
];
for (const [what, data, o, word] of WAYS) {
  const g = await out(WS, data, o), r = await out(TOLD, data, { ...o, stays: true }), told1 = (y) => ({ ...told(y.h, y.x), says: y.says.slice(0, 200), laid: y.far.laid, there: y.there, back: y.far.back });
  ok(g.laid && word.test(g.says) && g.h.starts.length === 0 && g.there === OTHER && String(g.far.back).split(',').includes('error'), `${what}: refused by its own words, nothing started; the person is told, and then the file this start had laid there goes, another conversation's stays`, told1(g));
  ok(r.laid && word.test(r.says) && r.h.starts.length === 0 && r.there === r.far.laid && r.far.back === null, 'RED (the create not told what is laid): refused, and the file stays there', told1(r));
}
// …and a vault that is locked as the start is asked: that is said before anything is laid there (row B-fb3d), so there is nothing to take back
{
  const g = await out(WS, {}, { agent: { lockedWhy: () => 'the suite\'s vault is locked' }, stays: true });
  ok(/^vault_locked /.test(g.says) && g.h.starts.length === 0 && g.far.laid === null && g.far.back === null && g.there === OTHER, 'the vault is locked: refused by its own words before anything is laid there, and the machine is asked for nothing', { ...told(g.h, g.x), says: g.says.slice(0, 200), laid: g.far.laid, there: g.there, back: g.far.back });
}
// …and the two behind the ladder, which had handed its take-back with its answer by then: the red copy lets go of it as soon as the line stands
const EARLY = red(CREATE, '          let ocPty = null;', '          let ocPty = null; held.takeBack = null;', 'let-go-before-the-start');
for (const [what, data, o, word, asked] of [
  ['a terminal of the OpenCode serve is asked for on another machine', { mode: 'terminal', opencodePty: true }, {}, /^opencode-pty-remote /, 0],
  ['the starter itself throws', {}, { spawn: () => { throw new Error('the suite\'s starter that fails'); } }, /^ Failed to spawn session: the suite's starter that fails/, 1],
]) {
  const g = await out(WS, data, o), r = await out(EARLY, data, { ...o, stays: true }), said = (y) => ({ ...told(y.h, y.x), says: y.says.slice(0, 200), laid: y.far.laid, there: y.there, back: y.far.back });
  ok(g.laid && word.test(g.says) && g.h.starts.length === asked && g.h.names().length === 0 && g.there === OTHER && String(g.far.back).split(',').includes('error'), `${what}: refused by its own words, no record stays; the person is told, and then the file goes, another conversation's stays`, said(g));
  ok(r.laid && word.test(r.says) && r.there === r.far.laid && r.far.back === null, 'RED (let go of before the start): refused, and the file stays there', said(r));
}
// …the ship that never answers in time, and the machine that has left the list since: by the ladder's own copies, put in the ssh road's place for one scene
const SHIP = 'src/spawn/ssh.js', ROADS = createRequire(import.meta.url)('../src/spawn/index.js').TRANSPORTS, by = async (ladder, scene) => { const i = ROADS.findIndex((m) => m.id === ladder.id), was = ROADS[i]; ROADS[i] = ladder; try { return await scene(); } finally { ROADS[i] = was; } };
const BEFORE = " if (typeof laid === 'function') laid(takeBack);", SENT = '\n                    { env: hosts.sshEnv(), input: tar, timeout: 20000 });\n';
const BEHIND = M.load(SHIP, anchored(anchored(text(SHIP), BEFORE, '', 'told before the ship'), SENT, `${SENT}                  if (integrationOn && typeof laid === 'function') laid(takeBack);\n`, 'told behind the ship'), 'told-behind-the-ship');
{
  const LOST = { agent: { ensureAgentdOnHost: async () => locked() } }, g = await out(WS, {}, { ...LOST, lost: true }), r = await by(BEHIND, () => out(WS, {}, { ...LOST, lost: true, stays: true })), came = await by(BEHIND, () => out(WS, {}, LOST)), said = (y) => ({ ...told(y.h, y.x), says: y.says.slice(0, 200), laid: y.far.laid, there: y.there, back: y.far.back });
  ok(g.laid && /^vault_locked /.test(g.says) && g.h.starts.length === 0 && g.there === OTHER && String(g.far.back).split(',').includes('error'), 'the laying ran past its bound and its file landed behind that, then the start is refused: the take-back is asked for all the same, and the file goes', said(g));
  ok(r.laid && /^vault_locked /.test(r.says) && r.there === r.far.laid && r.far.back === null && came.laid && came.there === OTHER, 'RED (the create told only once the ship had answered): a ship that answered is taken back, the one that did not leaves its file there', { lost: said(r), answered: said(came) });
}
const UNSURE = red(SHIP, 'let at = h; try { at = hosts.get(data.hostId) || h; } catch { }', 'const at = hosts.get(data.hostId) || h;', 'the-list-alone');
{
  const off = () => { let left = false; return { machine: { get: (hid) => { if (left) throw Object.assign(new Error('the suite\'s machine has left the list'), { code: 'host_not_found' }); return hid === SSH.id ? SSH : null; } }, agent: { ensureAgentdOnHost: async () => { left = true; return locked(); } } }; };
  const g = await out(WS, {}, off()), r = await by(UNSURE, () => out(WS, {}, { ...off(), stays: true })), said = (y) => ({ ...told(y.h, y.x), says: y.says.slice(0, 200), laid: y.far.laid, there: y.there, back: y.far.back });
  ok(g.laid && /^vault_locked /.test(g.says) && g.there === OTHER, 'the machine was taken off the list while its start was being refused: it is asked as that start had it in hand, and the file goes', said(g));
  ok(r.laid && /^vault_locked /.test(r.says) && r.there === r.far.laid && r.far.back === null, 'RED (the list alone asked): the file stays there', said(r));
}
// …and out of a paired machine's road (r16988): its token file and its back-tunnel there, its bridge and the attach's file here
{
  // (`stays`: this stand-in answers in the turn it is asked in, so what goes is gone by the next one)
  const paired = async (ws, data, { stays = false, ...o } = {}) => {
    const h = hubOf(), { warn, error } = console, lines = []; console.warn = (...a) => { lines.push(a.join(' ')); }; console.error = () => { };
    let x = null; try { x = await create(h, { hostId: DIAL.id, ...data }, { ws, ...o }); if (stays) await sleep(30); else await waitFact(() => h.did.length >= 3 && attached(h).length === 0, 'the take-back'); await settled(); } finally { Object.assign(console, { warn, error }); }
    return { h, x, went: h.did.map((d) => d.split(' ')[0]).sort().join(), heard: String(h.heard), files: attached(h), left: lines.filter((l) => l.includes('was not all taken back')), says: `${(x.error || {}).code || ''} ${(x.error || {}).message || ''}` };
  };
  const said = (y) => ({ ...told(y.h, y.x), asked: y.h.asked, says: y.says.slice(0, 200), heard: y.heard, files: y.files, left: y.left }), noKey = async (p) => { if (String(p).endsWith('.key')) throw new Error('the suite\'s device takes no key'); };
  const KEY = { accounts, device: { placeSecret: noKey, fsWrite: noKey } }, ALL = 'bridge,token,tunnel', HALF = { files: { writeFileSync: (f, t, o) => { if (!/[/]session-[^/]*[.]json$/.test(String(f))) return fs.writeFileSync(f, t, o); fs.writeFileSync(f, String(t).slice(0, 9), o); throw new Error('the suite\'s disk is full'); } } };
  for (const [what, data, o, word] of [
    ['the account\'s key is not placed there, a chat', ACCT, KEY, /^ dial session failed: the suite's device takes no key/],
    ['the account\'s key is not placed there, a terminal', { ...ACCT, mode: 'terminal' }, KEY, /^ dial terminal failed: the suite's device takes no key/],
    ['the attach\'s file breaks off as it is written here', {}, HALF, /^ dial session failed: the suite's disk is full/],
  ]) {
    const g = await paired(WS, data, o), r = await paired(TOLD, data, { ...o, stays: true });
    ok(word.test(g.says) && g.h.starts.length === 0 && g.went === ALL && g.h.asked.join() === DIAL.id && g.h.did.includes('tunnel 40999') && g.files.length === 0 && g.heard.split(',').includes('error') && g.left.length === 0, `a paired machine, ${what}: refused by its own words, nothing started; the person is told, and then its token file and its back-tunnel there go, and its bridge and the attach's file here`, said(g));
    ok(word.test(r.says) && r.h.starts.length === 0 && r.went === '', 'RED (the create not told what is laid): refused, and all of it stays', said(r));
  }
  // …where nothing was laid there, the device is asked nothing
  const PAIRED = 'src/spawn/dial.js', ASKS = M.load(PAIRED, anchored(text(PAIRED), '    if (!laidThere) return;\n', '', 'asked for nothing'), 'asked-for-nothing');
  const HELD_THERE = { bridge: { holds: { find: async () => ({ sid: runs.sid, account: null, own: true }), take: async () => null, resumableOf: () => 'ask' } } };
  for (const [what, data, o, word] of [
    ['the bridge does not come', {}, { bridge: { ensure: async () => { throw new Error('the suite\'s bridge does not come'); } } }, /^ dial session failed: the suite's bridge does not come/],
    ['a held terminal\'s owed end is not cleared from this disk', { ...AGAIN, mode: 'terminal' }, HELD_THERE, /^hold-records-unread /],
  ]) {
    const g = await paired(WS, data, { ...o, stays: true }), r = await by(ASKS, () => paired(WS, data, { ...o, stays: true }));
    ok(word.test(g.says) && g.h.starts.length === 0 && g.went === 'bridge' && g.h.asked.length === 0 && g.left.length === 0, `a paired machine, ${what}: its bridge here is closed; the device, on which nothing was laid, is asked nothing`, said(g));
    ok(word.test(r.says) && r.went === 'bridge,token', 'RED (asked all the same): the device is sent an ask for a file that was never there', said(r));
  }
  // …one of the two that waits, or fails, holds up no other; the journal says by its code alone what may still lie there; and the machine is asked by whoever pressed
  const rm = (fn, asked = []) => ({ ...KEY, device: { ...KEY.device, runCmd: async (cmd, args, o) => { if (!/^rm -f /.test(String(args && args[1]))) return { stdout: '/home/made-up', stderr: '', code: 0 }; asked.push(o && o.by); return fn(); } } });
  const OTHERS = (from, to, tag) => M.load(PAIRED, anchored(text(PAIRED), from, to, tag), tag.replace(/ /g, '-'));
  {
    const g = await paired(TOLD, {}, { ...HALF, stays: true }), NAMED = "session._agentdCfgFile = cfgFile;   // named before it is written: a write that breaks off may leave a piece of it\n", WRITTEN = "                fs.writeFileSync(cfgFile, JSON.stringify(cfg), { mode: 0o600 });\n";
    const LATE = M.load(PAIRED, anchored(text(PAIRED), NAMED + WRITTEN, `${WRITTEN.trim()}\n                session._agentdCfgFile = cfgFile;\n`, 'named once written', { count: 2 }), 'named-once-written'), r = await by(LATE, () => paired(WS, {}, { ...HALF, stays: true }));
    ok(g.files.length === 1 && r.went === ALL && r.files.length === 1, 'RED (the attach\'s file named once it is written): the piece of it stays here', { nothingTold: said(g), late: said(r) });
  }
  // the token file's own placing fails: it may lie there all the same, and is asked for; and it is THAT machine that is asked, though the start had not come to name it in its record yet
  {
    const noTok = async (p) => { if (/[.]tok-/.test(String(p))) throw new Error('the suite\'s device takes no token file'); }, o = { accounts, device: { placeSecret: noTok, fsWrite: noTok }, stays: true };
    const LAID = 'laidThere = true;   // from here the token file may lie there, whatever the device answers\n', NEXT = '// chmod: tools executable, token 0600, then register the hook in\n';
    const BEHIND2 = M.load(PAIRED, anchored(anchored(text(PAIRED), LAID, '\n', 'told once it lies there'), NEXT, `laidThere = true;\n              ${NEXT}`, 'told once it lies there, behind'), 'told-once-it-lies-there');
    const g = await paired(WS, ACCT, o), r = await by(BEHIND2, () => paired(WS, ACCT, o)), own = await by(OTHERS('hosts.deviceBounded(h.id, 8000)', 'hosts.deviceBounded(session.host, 8000)', 'by the record of the start'), () => paired(WS, ACCT, o));
    ok(/^ dial session failed: the suite's device takes no token file/.test(g.says) && g.went === 'bridge,token' && g.h.asked.join() === DIAL.id, 'a paired machine that did not take the token file: that machine is asked for it all the same', said(g));
    ok(r.went === 'bridge', 'RED (told once it lies there): nobody asks', said(r));
    ok(own.h.asked.join() === 'this machine', 'RED (by the record of the start): the hub looks on its own disk', said(own));
  }
  {
    const off = { ...KEY, machine: { deviceBounded: async () => { throw Object.assign(new Error('made-up-words-of-it'), { code: 'host_not_found' }); } }, stays: true }, g = await paired(WS, ACCT, off), r = await by(OTHERS('if (left.length) console.warn(', 'if (false) console.warn(', 'nothing said'), () => paired(WS, ACCT, off));
    ok(g.went === 'bridge' && g.left.length === 1 && g.left[0].includes('(host_not_found)') && !g.left[0].includes('made-up-words'), 'a paired machine with no link any more: the refusal stands, its bridge here goes, and one line in the journal says what may still lie there', said(g));
    ok(r.left.length === 0, 'RED (nothing said)', said(r));
  }
  const both = async (o, copy) => [await paired(WS, ACCT, { ...o, stays: true }), await by(copy, () => paired(WS, ACCT, { ...o, stays: true }))];
  {
    const [g, r] = await both(rm(() => new Promise(() => { })), OTHERS('await Promise.all([step(async () => {', 'await ([await step(async () => {', 'one behind the other'));
    ok(g.went === 'bridge,tunnel' && g.left.length === 0, 'a paired machine that gives no answer for the token file yet: its back-tunnel goes all the same', said(g));
    ok(r.went === 'bridge', 'RED (one behind the other): the back-tunnel waits too', said(r));
  }
  for (const [what, fn, code, from, to, tag, red] of [
    ['answers that the file could not be removed', () => ({ stdout: '', stderr: 'made-up-words-of-it', code: 1 }), '(exit 1)', 'if (r && (r.timedOut || r.code)) throw', 'if (false) throw', 'its answer not read', (r) => r.left.length === 0],
    ['fails by a code of its own', () => { throw Object.assign(new Error('made-up-words-of-it'), { code: 'ask_expired' }); }, '(ask_expired)', "left.push(typeof (e && e.code) === 'string' ? e.code : 'an error')", 'left.push(String(e && e.message))', 'said in its own words', (r) => r.left.length === 1 && r.left[0].includes('made-up-words')],
  ]) {
    const [g, r] = await both(rm(fn), OTHERS(from, to, tag));
    ok(g.went === 'bridge,tunnel' && g.left.length === 1 && g.left[0].includes(code) && g.left[0].endsWith(': it may still lie there') && !g.left[0].includes('made-up-words'), `a paired machine that ${what}: one line in the journal says so, ${code}`, said(g));
    ok(red(r), `RED (${tag})`, said(r));
  }
  {
    const asked = [], redAsked = [], who = { creator: { _actBy: 'human:made-up' } }, fine = () => ({ stdout: '', stderr: '', code: 0 });
    await paired(WS, ACCT, { ...rm(fine, asked), ...who, stays: true }); await paired(WS, ACCT, { ...rm(fine, asked), stays: true }); await paired(WS, { ...ACCT, byItself: true }, { ...rm(fine, asked), ...who, stays: true });
    await by(OTHERS("by: (data.byItself !== true && ws && ws._actBy) || 'system:session-end' });\n        if (r", "by: 'system:session-end' });\n        if (r", 'asked by the hub'), () => paired(WS, ACCT, { ...rm(fine, redAsked), ...who, stays: true }));
    ok(asked.join() === 'human:made-up,system:session-end,system:session-end', 'the machine is asked by whoever pressed the start, and by the hub where nobody did, a page that asked by itself included (row B-0577)', asked);
    ok(redAsked.join() === 'system:session-end', 'RED (asked by the hub): a machine that asks before the hub acts by itself would hold it up', redAsked);
  }
}
const SOON = red(CREATE, 'if (held.takeBack) setImmediate((back) => { Promise.resolve().then(back).catch(() => { }); }, held.takeBack);', 'if (held.takeBack) Promise.resolve().then(held.takeBack).catch(() => { });', 'asked-before-a-throw-is-told'), soon = await out(SOON, WAYS[WAYS.length - 1][1], WAYS[WAYS.length - 1][2]);
ok(soon.laid && !!soon.x.threw && soon.there === OTHER && soon.far.back !== null && !soon.far.back.split(',').includes('error'), 'RED (asked for in the same turn): of a step that throws the person hears only after the machine was asked', { ...told(soon.h, soon.x), back: soon.far.back });
console.log('③ one that goes on keeps it');
// …and one that goes on keeps it: a fresh chat, a terminal, a resume, one that takes up the program that runs already
const LET = red(CREATE, RUNS, '            if (!ocPty) held.unstarted = null;', 'laid-not-let-go-ssh');
for (const [what, data, o] of [['a chat', {}, {}], ['a terminal', { mode: 'terminal' }, {}], ['a resume', AGAIN, {}], ['a person\'s resume that takes up the program running there', AGAIN, { machine: { findKeeperFor: async () => ({ ...runs }) } }]]) {
  const g = await out(WS, data, { ...o, stays: true });
  ok(g.laid && g.h.starts.length === 1 && g.x.words.includes('created') && g.there === g.far.laid && g.far.back === null, `${what} over ssh that goes on keeps the file its program reads`, { ...told(g.h, g.x), says: g.says.slice(0, 200), laid: g.far.laid, there: g.there });
}
const LATE = { setup: () => { throw new Error('the suite\'s step behind the start'); } }, after = await out(WS, {}, { ...LATE, stays: true }), afterRed = await out(LET, {}, LATE);
ok(after.laid && after.h.starts.length === 1 && !!after.x.threw && after.there === after.far.laid && after.far.back === null, 'a step that throws once the start was handed over: a program may be running there, so the file stays', { ...told(after.h, after.x), laid: after.far.laid, there: after.there });
ok(afterRed.laid && afterRed.h.starts.length === 1 && !!afterRed.x.threw && afterRed.there === OTHER, 'RED (not let go of at the start): it goes from under that program', { ...told(afterRed.h, afterRed.x), there: afterRed.there });
const lost = await out(LET, {}); ok(lost.laid && lost.h.starts.length === 1 && lost.there === OTHER, 'RED (not let go of at the start): a running conversation loses its file', { ...told(lost.h, lost.x), there: lost.there });
console.log('④ the machine answers late, or never');
// the take-back answers late, or never well: the refusal has been told and is over before it
const RUN = 'if (held.takeBack) setImmediate((back) => { Promise.resolve().then(back).catch(() => { }); }, held.takeBack);', WAITED = red(CREATE, RUN, 'if (held.takeBack) await held.takeBack();', 'waited-for');
const stands = async (ws) => {
  let free = null, over = false; const gate = new Promise((r) => { free = r; }), h = hubOf(), far = farHome(h, { onBack: () => gate });
  const p = create(h, { hostId: SSH.id }, { ws, far, agent: { ensureAgentdOnHost: async () => locked() } }).then((x) => { over = true; return x; });
  const asked = await waitFact(() => far.back !== null, 'the take-back to be asked'); for (let i = 0; i < 40 && !over; i++) await sleep(5);
  const then = over; free(); const x = await p, gone = await waitFact(() => far.there() === OTHER, 'the take-back'); return { asked, then, gone, told: String(far.back).includes('error'), says: (x.error || {}).code };
};
const st = await stands(WS), stRed = await stands(WAITED);
ok(st.asked && st.told && st.then && st.gone && st.says === 'vault_locked' && stRed.asked && stRed.told && !stRed.then && stRed.gone, 'the machine takes its time over the take-back: the person was told before it was asked, and the refusal does not wait for it (RED: it does)', { st, stRed });
// what the take-back's own failure says: one journal line, by a code; the error's words hold the whole command (here a made-up mark stands for the machine's address)
const MARK = 'made-up-address-of-it', gone = (o) => () => { throw Object.assign(new Error(`Command failed: ssh ${MARK}`), o); };
const lines = async (ws, o) => { const warn = console.warn, got = []; console.warn = (...a) => { got.push(a.join(' ')); }; try { const f = await out(ws, {}, { agent: { ensureAgentdOnHost: async () => locked() }, onBack: gone(o), stays: true, quiet: false }); return { f, got: got.filter((l) => l.includes('was not taken back') || l.includes(MARK)) }; } finally { console.warn = warn; } };
const { f: fails, got: bare } = await lines(WS, {}), byCode = (await lines(WS, { code: 255 })).got, late = (await lines(WS, { killed: true, code: null })).got, word = (await lines(WS, { code: 'ENOENT' })).got;
ok([[bare, '(an error)'], [byCode, '(exit 255)'], [late, '(timeout)'], [word, '(ENOENT)']].every(([l, w]) => l.length === 1 && l[0].includes(w) && l[0].endsWith(': it may still lie there') && !l[0].includes(MARK)), 'a take-back that failed is one line in the journal, which says that the file may still lie there, by its code alone, never by the error\'s words, which hold the machine\'s address', { bare, byCode, late, word });
ok(fails.laid && fails.far.back !== null && fails.x.threw === null && /^vault_locked /.test(fails.says) && fails.there === fails.far.laid, 'the machine does not answer the take-back: the refusal stands as it was told, nothing is thrown, the file stays there', { ...told(fails.h, fails.x), says: fails.says, there: fails.there });
W.stop(); clearInterval(KEEP);
report();
