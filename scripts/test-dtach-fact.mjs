#!/usr/bin/env node
// test-dtach-fact — row B-fb3d (主开发 r15441 3 / r15465 B, lane bl-paired-term): CAN A PAIRED MACHINE KEEP A TERMINAL when its link drops. dtach
// there holds the program; where it is missing the program ends with the link, and the person is told, with the command that cures it. The parts,
// each through the product's own code:
//   ① THE FACT (PURE src/dtach-fact.js): an answer that is not one of ours is no fact; NO TEXT A MACHINE SENT IS EVER A COMMAND a person copies
//      (the closed table by the manager's name); the row's and the installers' words
//   ② THE LOOK (PROBE), by this machine's own sh over stand-in homes: the PATH, a person's own folder; the package manager; root; Windows. Nothing it
//      finds is ever run, and NO PROFILE OF THE PERSON IS (RED: a look that asks a login shell last; what a profile starts could hold a terminal's
//      start for good). Only the fixed folders are swapped, so «no dtach here» is true on every machine
//   ③ ONE TEXT, two readers: a terminal's own start (src/spawn/dial-hold.js) carries the very same look, the same sentence and the same command
//   ④ THE AGENT's answer (src/machine-probes.js dtachFact): looked for with the PATH a terminal starts with; no answer is not known, never «no»
//   ⑤ THE HUB ASKS (src/agentd/client.js askDtach): never an agent without the word (RED: a copy that asks it — an unknown question hangs to its
//      bound), one ask in flight, a bad answer moves nothing
//   ⑥ THE RECORD AND THE ROW (the REAL HostManager): kept on disk, said offline and after a restart; «not known» never hides what was known (RED);
//      dtach installed ⇒ the row says nothing; the row's Test asks anew; an ask never starts a connection
//   ⑦ THE ROW's LINE (src/lib): the sentence, the command to copy; three languages
// A real agent's answer, and one whose hello has no such word: scripts/test-machine-probes.mjs (heavy). FAST: in-process + short sh children.
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = (x) => JSON.stringify(x);
const DT = require(path.join(REPO, 'src/dtach-fact.js')), HOLD = require(path.join(REPO, 'src/spawn/dial-hold.js')), MP = require(path.join(REPO, 'src/machine-probes.js'));
const M = mutantCopies('dtach-fact', REPO), ROOT = scratch('dtach-fact');
fs.mkdirSync(ROOT, { recursive: true });

console.log('① the fact, and the one command a person copies');
{
  const bad = [null, undefined, 'no', 7, [], {}, { state: 'maybe' }, { state: 'NO' }, { state: ['no'] }];
  ok(bad.every((v) => DT.factOf(v) === null && DT.rowOf(v) === null && DT.installLine(v) === '' && DT.installerLine(v) === ''), 'an answer that is not one of ours is no fact: not known, and nothing is said', bad.map((v) => DT.factOf(v)));
  const sent = ['pacman; echo SENT', 'apt-get install -y dtach; echo SENT', '$(echo SENT)', 'constructor', '__proto__', 'toString', '', null, 7, ['brew']].map((manager) => DT.rowOf({ state: 'no', manager, root: false, command: 'echo SENT' }));
  ok(sent.every((r) => J(r) === J({ state: 'no', command: '' })), 'NO TEXT A MACHINE SENT IS EVER A COMMAND: a manager not in the table leaves the sentence without one, whatever else the answer carries', sent);
  const cmds = DT.MANAGERS.flatMap((manager) => [false, true].map((root) => `${manager} ${root ? 'root' : 'user'}: ${DT.installLine({ state: 'no', manager, root })}`));
  ok(J(cmds) === J(['brew user: brew install dtach', 'brew root: ', 'apt-get user: sudo apt-get install -y dtach', 'apt-get root: apt-get install -y dtach', 'dnf user: sudo dnf install -y dtach', 'dnf root: dnf install -y dtach', 'yum user: sudo yum install -y dtach', 'yum root: yum install -y dtach', 'pacman user: sudo pacman -S --noconfirm dtach', 'pacman root: pacman -S --noconfirm dtach']), 'the closed table: Homebrew without sudo and never for root, the others with sudo for a person and without it for root', cmds);
  ok(DT.rowOf({ state: 'yes', manager: 'brew', root: false }) === null && J(DT.rowOf({ state: 'windows', manager: 'apt-get', root: true })) === J({ state: 'windows', command: '' }) && J(DT.factOf({ state: 'no', manager: 'dnf', root: 'yes' })) === J({ state: 'no', manager: 'dnf', root: false }), 'a machine that has dtach says nothing on its row; a Windows machine is given no command; root is only ever a plain true');
  const outs = { 'VS-DTACH yes - user\n': 'yes', 'VS-DTACH no apt-get user\n': 'no', 'a greeting\nVS-DTACH windows - user\r\n': 'windows', '': null, 'VS-DTACH no\n': null, 'VS-DTACH no apt-get user and more\n': null, 'not VS-DTACH yes - user': null };
  ok(Object.entries(outs).every(([t, s]) => (DT.factFromOut(t)?.state ?? null) === s) && DT.factFromOut(null) === null, 'the look\'s one line is read whole; anything else is no answer', Object.keys(outs).map((t) => DT.factFromOut(t)));
  const w = DT.installerLine({ state: 'no', manager: 'yum', root: true }), n = DT.installerLine({ state: 'no', manager: null, root: false });
  ok(w.endsWith('install dtach: yum install -y dtach') && n.endsWith('install dtach.') && /ends if the connection drops/.test(w) && /^on Windows .* ends if the connection drops\.$/.test(DT.installerLine({ state: 'windows' })) && DT.installerLine({ state: 'yes' }) === '', 'the pairing installer\'s line: what ends, and the command last with nothing behind it; without a manager no command; nothing where dtach is', { w, n });
}

console.log('② the look, by this machine\'s own sh over stand-in homes');
const TOOLS = path.join(ROOT, 'tools'); fs.mkdirSync(TOOLS);
for (const t of ['sh', 'sed', 'cat', 'env']) {   // a PATH with no dtach and no package manager: this machine's own tools, by name
  const at = (process.env.PATH || '/usr/bin:/bin').split(':').map((d) => path.join(d, t)).find((f) => fs.existsSync(f));
  if (at) fs.symlinkSync(at, path.join(TOOLS, t));
}
const tool = (f, t, mode = 0o755) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `#!/bin/sh\n${t}\n`, { mode }); };
const FOLDERS = anchored(anchored(DT.PROBE, / \/opt\/homebrew\/bin\/dtach [^;]*;/, ';', 'the fixed folders'), / \/opt\/homebrew\/bin\/brew [^;]*;/, ' "$HOME/homebrew/bin/brew";', 'Homebrew\'s own folders');
const LOGIN = anchored(FOLDERS, '  DT=; return 1\n', '  n=dtach; DT=$(sh -lc "command -v $n" </dev/null 2>/dev/null); [ -x "$DT" ] && return 0\n  DT=; return 1\n', 'a login shell asked last');
/** one look → { fact, at (where it found dtach), lines, asked (a stand-in, or the person's profile, was RUN) } */
const look = (name, { uid = 1000, system = 'Linux', managers = [], onPath = false, files = {}, text = FOLDERS } = {}) => new Promise((resolve) => {
  const H = path.join(ROOT, 'h-' + name), d = path.join(H, 'first'), noted = 'echo RAN >> "$HOME/asked"';
  tool(path.join(d, 'id'), `echo ${uid}`); tool(path.join(d, 'uname'), `echo ${system}`);
  for (const m of managers) tool(path.join(d, m), noted);
  if (onPath) tool(path.join(d, 'dtach'), noted);
  for (const [f, how] of Object.entries(files)) (how === 'text' ? fs.writeFileSync(path.join(H, f), `${noted}\nPATH="$HOME/lbin:$PATH"; export PATH\n`) : tool(path.join(H, f), noted, how === 'plain' ? 0o644 : 0o755));
  const ch = spawn('sh', ['-c', `${text}\necho "AT $DT"`], { cwd: H, env: { HOME: H, PATH: `${d}:${TOOLS}` }, stdio: ['ignore', 'pipe', 'ignore'] });
  let out = ''; ch.stdout.on('data', (x) => { out += x; });
  ch.on('error', () => resolve({ fact: null, at: 'no sh', lines: 0, asked: false }));
  ch.on('close', () => { const at = /^AT (.*)$/m.exec(out); resolve({ fact: DT.factFromOut(out), at: at ? at[1].replace(H, '~') : null, lines: out.trim().split('\n').length, asked: fs.existsSync(path.join(H, 'asked')) }); });
});
{
  const L = Object.fromEntries(await Promise.all(Object.entries({
    onPath: { onPath: true, managers: ['apt-get'] }, own: { files: { '.local/bin/dtach': 'run' } }, unrunnable: { files: { '.local/bin/dtach': 'plain' }, managers: ['yum'] },
    profile: { files: { '.profile': 'text', 'lbin/dtach': 'run' }, managers: ['dnf'] }, profileRed: { files: { '.profile': 'text', 'lbin/dtach': 'run' }, managers: ['dnf'], text: LOGIN },
    none: {}, pacman: { managers: ['pacman'] }, apt: { managers: ['apt-get', 'dnf'] }, aptRoot: { managers: ['apt-get'], uid: 0 }, brew: { managers: ['brew', 'apt-get'] }, brewOwn: { managers: ['apt-get'], files: { 'homebrew/bin/brew': 'run' } }, brewRoot: { managers: ['brew', 'yum'], uid: 0 },
    windows: { managers: ['apt-get'], system: 'MSYS_NT-10.0' }, windowsHas: { onPath: true, system: 'MSYS_NT-10.0' },
  }).map(async ([k, o]) => [k, await look(k, o)])));
  const is = (r, state, manager = null, root = false) => J(r.fact) === J({ state, manager, root });
  ok(is(L.onPath, 'yes') && L.onPath.at === '~/first/dtach' && is(L.own, 'yes') && L.own.at === '~/.local/bin/dtach' && is(L.unrunnable, 'no', 'yum') && L.unrunnable.at === '', 'dtach by the PATH, then in a person\'s own folder; a file there that cannot be run is none', L);
  ok(is(L.profile, 'no', 'dnf') && !L.profile.asked, 'NO PROFILE OF THE PERSON IS RUN FOR A LOOK: what one starts, prints or asks holds no terminal\'s start; a dtach that only a login\'s PATH names, outside those folders, reads as none', L.profile);
  ok(L.profileRed.asked, 'RED (a login shell asked last, a copy): the same look runs the person\'s profile', L.profileRed);
  ok(is(L.none, 'no') && is(L.apt, 'no', 'apt-get') && is(L.pacman, 'no', 'pacman') && is(L.aptRoot, 'no', 'apt-get', true) && is(L.brew, 'no', 'brew') && is(L.brewOwn, 'no', 'brew') && is(L.brewRoot, 'no', 'yum', true), 'none there: the package manager found, Homebrew first by the PATH or in its own folder, passed over for root; whose shell it is', L);
  ok(is(L.windows, 'windows') && is(L.windowsHas, 'yes'), 'Windows without dtach is said as that and named no manager; a Windows shell that has one is a machine that has one', { w: L.windows, h: L.windowsHas });
  ok(Object.entries(L).every(([k, r]) => (k === 'profileRed' || !r.asked) && r.lines === 2), 'NOTHING IT FOUND WAS EVER RUN — no dtach, no package manager — and each look answers one line', L);
}

console.log('③ one text, two readers');
{
  const all = ['START', 'AGAIN', 'STOP', 'FIND'].map((k) => HOLD._texts[k].split(DT.FIND_SH).length - 1);
  ok(DT.PROBE.includes(DT.FIND_SH) && DT.PROBE.includes(DT.HOW_SH) && J(all) === '[1,1,1,1]' && HOLD._texts.START.split(DT.HOW_SH).length === 2, 'the row\'s question and a terminal\'s own start run the SAME look and make the SAME command: the row never says what a start would not find', all);
  ok(DT.MANAGERS.every((m) => [false, true].every((root) => { const c = DT.installLine({ state: 'no', manager: m, root }); return !c || DT.HOW_SH.includes(`${m}.${root ? 'root' : 'user'}) vs_cmd='${c}';;`); })), 'and the command a window shows is the row\'s, letter for letter');
  const AD = read('src/agentd/agentd.js'), said = DT.installerLine({ state: 'no', manager: null }), window = `${HOLD.WORDS.noDtach}.`, cut = (t, what) => t.split(what).join('#');
  ok(cut(said, 'a program in a terminal opened from VibeSpace') === cut(window, 'the program in this window') && / in new terminals, install dtach\.$/.test(window), 'the window and the installers say ONE sentence, and it promises a terminal opened after the install, never the one already open', { said, window });
  ok(AD.includes('machineProbes.dtachFact({ env: spawnEnv() })') && AD.includes("env: spawnEnv({ ...(env || {}), TERM: 'xterm-256color', COLORTERM: 'truecolor' }),"), 'the agent asks with the environment it starts a terminal with: one text over two PATHs would be two answers');
}

console.log('④ the agent\'s answer about its own machine');
{
  const asked = [], run = (out) => async (...a) => { asked.push(a); return out; };
  const E = { PATH: '/the/starts/own' }, no = await MP.dtachFact({ platform: 'linux', env: E, run: run('VS-DTACH no apt-get user\n') }), dumb = await MP.dtachFact({ platform: 'linux', run: run(null) }), odd = await MP.dtachFact({ platform: 'darwin', run: run('sh: something else\n') });
  ok(J(no) === J({ state: 'no', manager: 'apt-get', root: false }) && dumb === null && odd === null && asked.length === 3 && asked.every((a) => a[0] === 'sh' && J(a[1]) === J(['-c', DT.PROBE]) && a[2] < 9000) && asked[0][3] === E, 'one sh with the environment handed in, bounded below the question\'s own nine seconds; a machine that did not answer, or answered something else, is NOT KNOWN — never «no»', { no, dumb, odd });
  const w = await MP.dtachFact({ platform: 'win32', hasSh: () => false, run: run('VS-DTACH yes - user\n') }), n = asked.length, ws = await MP.dtachFact({ platform: 'win32', hasSh: () => true, run: run('VS-DTACH yes - user\n') });
  ok(J(w) === J({ state: 'windows', manager: null, root: false }) && n === 3 && ws?.state === 'yes' && asked.length === 4, 'a Windows machine with no sh is not asked by one: it cannot keep a terminal; one with an sh is asked like any other', { w, ws });
  const lost = await MP.dtachFact({ platform: 'win32', hasSh: () => false, hadSh: () => true, run: run('VS-DTACH yes - user\n') });
  ok(lost === null && asked.length === 4, 'a Windows machine whose sh was there and did not answer this time cannot be read: not known, never «it cannot»', lost);
  // the real sh, by the PATH handed in: the stand-in system of ② is reached by no other
  const fixed = DT.PLACES.split(' ').some((p) => p.startsWith('/') && fs.existsSync(p)), H = path.join(ROOT, 'h-windows'), there = await MP.dtachFact({ env: { HOME: H, PATH: `${path.join(H, 'first')}:${TOOLS}` } });
  ok(there?.state === (fixed ? 'yes' : 'windows'), 'the look goes by the PATH it is handed, not by the agent process\'s own', { there, fixed });
  const here = await MP.dtachFact();
  ok(!!here && DT.STATES.includes(here.state), 'and this machine\'s own answer, by its real sh: a fact', here);
}

console.log('⑤ the hub asks, and only an agent that has the word');
{
  const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js')), SRC = read('src/agentd/client.js');
  const link = (Class, { caps = ['probe', 'dtach-fact'], door = true, answer = { facts: { dtach: { state: 'no', manager: 'dnf', root: false } } } } = {}) => {
    const l = Object.create(Class.prototype); l.sent = []; l.said = []; l.answer = answer; l._dtachAsk = null; l._onDtach = door ? (f) => l.said.push(f) : null;
    l.helloInfo = () => (caps ? { capabilities: caps } : null);
    l._request = (m) => { l.sent.push(m); return l.answer instanceof Error ? Promise.reject(l.answer) : Promise.resolve(l.answer); };
    return l;
  };
  const old = link(DeviceManager, { caps: ['probe', 'cli-level'] }), noDoor = link(DeviceManager, { door: false }), down = link(DeviceManager, { caps: null });
  const none = [await old.askDtach(), await noDoor.askDtach(), await down.askDtach()];
  ok(J(none) === '[null,null,null]' && [old, noDoor, down].every((l) => l.sent.length === 0 && l.said.length === 0), 'AN AGENT WITHOUT THE WORD IS NEVER ASKED, nor a link nobody listens on, nor one that is not up: not known', none);
  const RED = M.load('src/agentd/client.js', anchored(SRC, " || !info.capabilities.includes('dtach-fact')) return Promise.resolve(null);\n    if (this._dtachAsk)", ') return Promise.resolve(null);\n    if (this._dtachAsk)', 'the word not looked for'), 'asks-any');
  const oldRed = link(RED.DeviceManager, { caps: ['probe', 'cli-level'] }); await oldRed.askDtach();
  ok(oldRed.sent.length === 1, 'RED (the word not looked for, a copy): the older agent is asked', oldRed.sent);
  const l = link(DeviceManager), two = await Promise.all([l.askDtach(), l.askDtach()]);
  ok(l.sent.length === 1 && l.sent[0].op === 'probe-cli' && l.sent[0].dtach === true && l.said.length === 1 && J(l.said[0]) === J({ state: 'no', manager: 'dnf', root: false }) && J(two[0]) === J(two[1]), 'an agent with it: the existing question with one flag, two asks at once are one, its fact handed on once', { sent: l.sent, said: l.said });
  l.answer = { facts: { dtach: { state: 'yes' } } }; await l.askDtach();
  ok(l.sent.length === 2 && l.said[1]?.state === 'yes', 'asked again later it answers anew: a person who installed dtach there is seen', l.said);
  const kept = []; for (const a of [{ facts: { dtach: { state: 'sure' } } }, { facts: {} }, {}, null, new Error('the link dropped')]) { l.answer = a; kept.push(await l.askDtach()); }
  ok(kept.every((x) => x === null) && l.said.length === 2 && l.sent.length === 7 && l._dtachAsk === null, 'an answer that is no fact, or none at all, hands nothing on, throws nothing, and the next ask goes out', { kept, said: l.said.length });
  ok(/try \{ this\.probeSandbox\(\); \} catch \{ \}[^\n]*\n\s*try \{ this\.askDtach\(\); \} catch \{ \}/.test(SRC), 'asked when the link comes up, beside the command-sandbox fact');
}

console.log('⑥ the record and the row (the real host registry)');
{
  const { HostManager } = require(path.join(REPO, 'src/hosts.js')), SRC = read('src/hosts.js'), ID = 'host-dial-box';
  const plant = (name) => { const dir = path.join(ROOT, name); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'hosts.json'), J({ hosts: [{ id: ID, name: 'box', transport: 'dial', deviceId: 'box' }, { id: 'host-ssh', name: 'far', transport: 'ssh', user: 'u', host: '192.0.2.7', port: 22 }] })); return dir; };
  const dir = plant('hosts'), hm = new HostManager({ dataDir: dir }); hm.dialOnline = () => false;
  const row = (h, id = ID) => h.list().find((r) => r.id === id).terminalsEnd, before = row(hm), NO = { state: 'no', manager: 'apt-get', root: false };
  const m = [hm.noteDtach(ID, NO), hm.noteDtach(ID, { ...NO }), hm.noteDtach(ID, null), hm.noteDtach(ID, { state: 'sure' }), hm.noteDtach('host-ssh', NO), hm.noteDtach('host-nope', NO)];
  hm.flushThrottled(); const again = new HostManager({ dataDir: dir }); again.dialOnline = () => false;
  const WANT = { state: 'no', command: 'sudo apt-get install -y dtach' };
  ok(before === null && J(m) === '[true,false,false,false,false,false]' && J(row(hm)) === J(WANT) && J(row(again)) === J(WANT) && row(again, 'host-ssh') === undefined, 'not asked yet: nothing is said; then its row says it, offline and after a restart too; the same answer again, a bad one, an ssh machine, an unknown one move nothing', { before, m, row: row(again) });
  const RED = M.load('src/hosts.js', anchored(SRC, "if (!f || !h || h.transport !== 'dial' || (h.deviceDtach", "if (!h || h.transport !== 'dial' || (h.deviceDtach", 'an answer that is no fact kept'), 'takes-any');
  const hr = new RED.HostManager({ dataDir: plant('hosts-red') }); hr.dialOnline = () => false; hr.noteDtach(ID, NO); const was = J(row(hr)); hr.noteDtach(ID, null);
  ok(was === J(WANT) && row(hr) === null, 'RED (an answer that is no fact kept, a copy): one ask that failed and the row says nothing any more', { was, now: row(hr) });
  // WHAT A PAGE IS TOLD: only a row that says something else now. A first «it can» is kept (after a restart too) and moves no row
  const ha = new HostManager({ dataDir: plant('hosts-can') }); ha.dialOnline = () => false; const YES = { state: 'yes', manager: null, root: false };
  const first = ha.noteDtach(ID, YES), kept = ha.findByDeviceId('box').deviceDtach?.state, moves = [ha.noteDtach(ID, NO), ha.noteDtach(ID, { ...NO, root: true }), ha.noteDtach(ID, YES), ha.noteDtach(ID, YES)];
  ok(first === false && kept === 'yes' && J(moves) === '[true,true,true,false]', 'a machine that can keep its terminals is remembered and no page repaints for it; every change of the sentence or its command is told once', { first, kept, moves });
  // A NEW PAIRING COMMAND may be run on another machine: what the last one said of its dtach goes with the old token; the same token again keeps it
  const hp = new HostManager({ dataDir: plant('hosts-again') }); hp.dialOnline = () => false; hp.setDialToken('box', 'one'); hp.noteDtach(ID, NO); hp.setDialToken('box', 'one'); const stays = J(row(hp)); hp.setDialToken('box', 'two');
  ok(stays === J(WANT) && row(hp) === null, 'a new pairing command for the same name: not known until the machine that runs it answers', { stays, now: row(hp) });
  // THE ASKS: a terminal starts there, the row's Test — by the link that is up, whose answer comes to the record by its own door
  const asked = []; let dm = null, answer = { state: 'yes', manager: null, root: false }; hm.connectedDevice = (id) => { asked.push(id); return dm; };
  hm.deviceBounded = async () => dm; const down = await hm.askDtach(ID);
  dm = { askDtach: async () => { hm.noteDtach(ID, answer); return answer; }, status: () => ({ info: {} }), runCmd: async () => ({ stdout: 'dtach=yes ' }) };
  hm.dialOnline = () => true; const t = await hm.test(ID, { by: 'system:test' }), after = row(hm);
  ok(down === null && t.ok === true && after === null, 'a machine whose link is down is not asked and nothing is started for it; the row\'s Test asks anew, and once dtach is there the row says nothing', { down, after, asked });
  // …and the Test never waits for that answer: an agent slow to say it holds no person's press
  let tellLate = null; const wasDm = dm; dm = { ...wasDm, askDtach: () => new Promise((r) => { tellLate = r; }) };
  const quick = await Promise.race([hm.test(ID, { by: 'system:test' }), new Promise((r) => setTimeout(() => r({ waited: true }), 3000))]);
  ok(quick.ok === true && !quick.waited && typeof tellLate === 'function', 'the row\'s Test answers while the question about dtach is still open', quick); tellLate?.(null); dm = wasDm;
  answer = { state: 'windows', manager: null, root: false }; await hm.askDtach(ID); const win = row(hm); dm = { askDtach: async () => { throw new Error('gone'); } };
  ok(J(win) === J({ state: 'windows', command: '' }) && await hm.askDtach(ID) === null && J(row(hm)) === J(win), 'a Windows machine\'s row says it with no command; an ask that throws answers «not known» and leaves the row', win);
  const DP = read('src/server/dial-pairing.js'), SD = read('src/spawn/dial.js');
  ok(DP.includes("onDtach: (f) => { const h = hosts.findByDeviceId(deviceId); if (h && hosts.noteDtach?.(h.id, f)) { try { bcastAll({ type: 'hosts-updated' }); }") && SD.split('if (!heldSid) hosts.askDtach?.(h.id);').length === 2, 'the wiring: a paired machine\'s link hands the fact to its record and every open page repaints; a terminal that starts there asks anew (that road is DRIVEN in scripts/test-dial-terminal-owed.mjs ⑤)');
}

console.log('⑦ the row\'s line, in three languages');
{
  const V = await import(new URL('../src/lib/mount-page-verdicts.js', import.meta.url).href), SM = read('src/lib/sidebar-mounts.js'), T = (k) => k;
  const no = V.terminalsEndText({ state: 'no', command: 'x' }, T), win = V.terminalsEndText({ state: 'windows', command: '' }, T);
  ok(/end when its connection drops\. Once dtach is installed there, new terminals keep running\.$/.test(no) && /^Terminals on a Windows machine end when its connection drops\.$/.test(win) && [null, undefined, {}, { state: 'yes' }].every((d) => V.terminalsEndText(d, T) === ''), 'the sentence says what ends and what cures it; Windows plainly that it ends; not known, or dtach there: no line', { no, win });
  const i = SM.indexOf('function terminalsEndLine(d) {'), src = i < 0 ? '' : SM.slice(i, SM.indexOf('\n}\n', i) + 2), copied = [], toasts = [], lines = []; let can = true;
  const line = new Function('terminalsEndText', 'tr', 'copyText', 'showToast', 'needLine', 'document', `${src}\nreturn terminalsEndLine;`)(V.terminalsEndText, T, async (x) => { copied.push(x); return can; }, (t, o) => toasts.push([t, (o && o.type) || '']),
    (o) => { const l = { ...o, more: [], querySelector: (q) => (q === '.need-words' ? { append: (...x) => l.more.push(...x) } : null) }; lines.push(l); return l; }, { createElement: (tag) => ({ tag }) });
  const a = line({ state: 'no', command: 'sudo dnf install -y dtach' }), b = line({ state: 'no', command: '' }), c = line({ state: 'windows', command: '' }), d = line(null);
  await a.doors[0].run(); can = false; await a.doors[0].run();
  ok(a.words === no && a.more.some((x) => x && x.tag === 'code' && x.textContent === 'sudo dnf install -y dtach') && a.doors.length === 1 && J(copied) === J(['sudo dnf install -y dtach', 'sudo dnf install -y dtach']) && toasts[0]?.[1] === '' && toasts[1]?.[1] === 'error', 'the command stands beside the sentence and its button copies exactly it; a copy that failed is said', { copied, toasts });
  ok(b.words === no && b.doors.length === 0 && b.more.length === 0 && c.words === win && c.doors.length === 0 && d === null && lines.length === 3 && SM.includes('const te = terminalsEndLine(h.terminalsEnd); if (te) row.appendChild(te);'), 'no manager known, or Windows: the sentence alone, no button; nothing to say: no line on the row');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), APP = read('src/lib/app.js'), UPD = 'Sessions keep running, except terminals on a paired machine that were started without dtach — the page reloads by itself when the new version is up.';
  ok([no, win, UPD].every((k) => zh.includes(`  ${J(k)}: "`) && ja.includes(`  ${J(k)}: "`)) && APP.includes(`t('${UPD}')`) && ![APP, zh, ja].some((x) => x.includes('Sessions keep running (dtach)')) && read('scripts/update.sh').includes('Sessions keep running, except terminals on a paired machine that were started without dtach;'), 'all three languages have them; and neither the in-place update\'s dialog nor the last line of its log promises what such a machine cannot keep');
}
report();
