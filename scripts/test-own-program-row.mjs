#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19485: OpenCode was supported and stood nowhere in Manage agents): THE ROW OF A PROGRAM THAT KEEPS ITS OWN SIGN-INS, in-process.
//   ① THE HUB MAKES THE ROW: the real route (src/server/backend-status-route.js) over the real look for a program (src/server/cli-cmd.js) and a stand-in login shell: there, not
//     there, no answer; its version is asked once for as long as its file is the same one; which copy it is, by its npm folder: the package it comes in, an older one of the same
//     program, another way. RED: the route of the release, which has a row only where a descriptor reads a sign-in
//   ② AN INSTALL IS KEPT BY THE HUB: its terminal is the mark, on this computer, for a program it knows. Does its command still run: who has the front of that terminal, by the line the
//     kernel has about its shell. A young one runs; not known stays not known; each terminal is asked for itself; behind an end the shell is asked anew, once. RED: the copies that take a slow rc, or no answer, for an install that is over
//   ③ THE MARK TRAVELS AND STAYS: the page's word, the hub's session, its record and the session made of that record again, all by one judge of the word
//   ④ THE STATES OF THE ROW in words and buttons: never «not logged in», never an account; no install button where no command is known; no «Update» on a copy that it would not
//     bring to the new version. RED: not known taken for over
//   ⑤ THE WINDOW OF AN INSTALL ASKS BEFORE IT CLOSES, through the lines that wire a terminal's window: of its own install alone, one question at a time, none where nothing would end, and
//     never locked by a hub that is silent; closed by another screen, the install lives on. RED: a yes that is asked again; the release's end of a helper terminal
//   ⑥ NO CODEX ACCOUNTS UNDER IT. RED: without its line, the list of Codex's accounts is drawn   ⑦ AN INSTALL THAT BEGAN OR ENDED IS READ AGAIN on each open page
//   ⑧ WHO PAYS: no payer known is no subscription; a terminal has no such part. RED: the release's line
// No program is started and nothing is installed: the shell, the versions and the process lines are the suite's own. Run: node scripts/test-own-program-row.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), M = mutantCopies('own-program-row', REPO);
process.env.HOME = scratchDir('own-program-row');   // (the route looks for another program's sign-in file in the home)
const ROUTE = 'src/server/backend-status-route.js', SETUP = 'src/server/harness-setup.js', S = require(path.join(REPO, SETUP)), D = require(path.join(REPO, 'src/day-one.js'));
const { createCliCmds } = require(path.join(REPO, 'src/server/cli-cmd.js'));
/** a piece of a source, from one text to the next one behind it */
const cut = (text, from, to) => { const i = text.indexOf(from), j = text.indexOf(to, i + from.length); if (i < 0 || j < 0) throw new Error(`no such piece: ${from.slice(0, 60)}`); return text.slice(i, j); };

console.log('① the hub makes the row');
const SAID = { answer: null, usable: new Set(), file: 'one', says: '9.9.1', real: (p) => p };
const world = (Route = require(path.join(REPO, ROUTE)), { sessions = new Map(), stat = {}, Setup = S, now = Date.now, pids = undefined } = {}) => {
  const asked = [], looks = { n: 0 }, cli = createCliCmds({ ask: async () => { looks.n++; return SAID.answer; }, usable: async (p) => SAID.usable.has(p), resolve: async (n) => n, looked: () => [], log() { } });
  cli.register('opencode', { name: 'opencode', current: null });
  const setup = Setup.create({ sessions: () => sessions, versionOf: async (id, p) => { asked.push(`${id} ${p}`); return SAID.says; }, fileOf: async (p) => `${p}|${SAID.file}`, realOf: async (p) => SAID.real(p), now, pids,
    readStat: async (pid) => { if (!(pid in stat)) throw Object.assign(new Error('gone'), { code: 'ENOENT' }); return stat[pid]; } });
  let get = null; Route.create({ app: { get: (_p, h) => { get = h; } }, machineProbes: { cliFacts: async () => ({ claude: {}, codex: {} }) }, accounts: { list: () => ({ accounts: [] }) }, cliCmds: cli, setup });
  return { asked, looks, setup, ask: (query = {}) => new Promise((yes, no) => { Promise.resolve(get({ query }, { json: yes })).catch(no); }) };
};
{
  const shell = '/bin/zsh', at = '/opt/x/bin/opencode';
  SAID.answer = { kind: 'none', shell }; const none = (await world().ask()).opencode;
  ok(!!none && none.installed === false && none.cmdPath === null && none.version === null && none.loggedIn === null && none.answer === 'none' && none.shell === 'zsh', 'not there: a row all the same, with what the shell said; nobody claims that it is signed in, or that it is not', none);
  { const { ways, ...own } = S.ROWS.opencode; ok(J(none.setup) === J({ ...own, ...ways[0] }) && ways[2].offers.length === 2, 'the hub hands on that row, and of its sign-ins the one that fits', none.setup); }
  ok( /^https:\/\/[\w.-]+\//.test(none.setup.page) && none.setup.signIn.startsWith('opencode ') && (none.setup.install === null || none.setup.install === `npm install -g ${none.setup.pkg}@latest`), 'it brings what a person needs: the vendor\'s page, its own sign-in command, and the command that installs it, or none', none.setup);
  SAID.answer = { kind: 'path', path: at, via: 'program', shell }; SAID.usable.add(at);
  const w = world(), one = (await w.ask()).opencode, two = (await w.ask()).opencode, n = w.asked.length; SAID.file = 'two'; SAID.says = '9.9.2'; const three = (await w.ask()).opencode;
  ok(one.installed === true && one.cmdPath === at && one.version === '9.9.1' && one.loggedIn === null && two.version === '9.9.1' && n === 1, 'there: its place and its version, asked once for two looks', { one, asked: w.asked });
  ok(three.version === '9.9.2' && w.asked.length === 2, 'another file in its place is asked again', { three, asked: w.asked });
  SAID.file = 'three'; SAID.says = null; const mute = [(await w.ask()).opencode.version, w.asked.length, (await w.ask()).opencode.version, w.asked.length];
  ok(J(mute) === J([null, 3, null, 4]), 'a version that did not come is not kept: the next look asks', mute); SAID.says = '9.9.1';
  const copyAt = async (real) => { SAID.real = real; const r = (await world().ask()).opencode; return [r.installed, r.copy || null, r.takeOff || null]; }, G = '/opt/x/lib/node_modules/';
  const copies = [await copyAt(() => `${G}@opencode/cli/bin/opencode`), await copyAt(() => `${G}opencode-ai/bin/opencode`), await copyAt(() => '/home/u/.opencode/bin/opencode'), await copyAt(() => `${G}somebody-else/bin/opencode`), await copyAt(() => { throw new Error('gone'); }), await copyAt(() => "/opt/an old one's/lib/node_modules/opencode-ai/bin/opencode")]; SAID.real = (p) => p;
  ok(J(copies) === J([[true, 'new', null], [true, 'old', 'npm uninstall -g --prefix /opt/x opencode-ai'], [true, 'other', null], [true, 'other', null], [true, null, null], [true, 'old', "npm uninstall -g --prefix '/opt/an old one'\\''s' opencode-ai"]]), 'which copy it is: of the package it comes in, of the older one with the command that takes that very copy off (its npm folder named), one that came another way; a folder that was not read says none of it', copies);
  const ways = [['2.7.0'], ['opencode 1.14.2'], ['10.0.1'], ['0.9.3'], [null, 'new'], [null, 'old'], [null, 'other'], ['no number', 'new']].map(([version, copy]) => S.signInOf(S.ROWS.opencode, { version, copy })).map((w) => w.signIn.replace('opencode auth login', '').trim() + (w.offers ? ' names' : '')); ok(J(ways) === J(['--standalone names', '', '--standalone names', '', '--standalone names', '', '', '--standalone names']) && one.setup.signIn === 'opencode auth login --standalone', 'its sign-in command by the version that stands there: from version 2 on with a server of its own, that ends with it; an older one does not know the word; where none was read, by the copy; and the names of its list only where that list was read', { ways, one: one.setup.signIn });
  SAID.answer = { kind: 'unanswered', why: 'timeout', shell }; SAID.usable.clear(); const dumb = (await world().ask()).opencode;
  ok(dumb.installed === false && dumb.answer === 'unanswered' && dumb.unanswered === 'timeout', 'the shell gave no answer: that is said, with why', dumb);
  const was = (await world(M.load(ROUTE, anchored(read(ROUTE), 'for (const [id, row] of Object.entries(await setup.rows({ cmdOf }))) if (!out[id]) out[id] = row;', '', 'no row made by the hub'), 'no-own-row')).ask()).opencode;
  ok(was === undefined, 'RED (the release: a row only where a descriptor reads a sign-in): no row for OpenCode', was);
}

console.log('② an install is kept by the hub');
const NOW = 1_000_000_000, OLD = NOW - S.YOUNG_MS - 1, line = (pid, own, front, name = 'zsh') => `${pid} (${name}) S 1 ${own} ${own} 34816 ${front} 4194304 100 0 0 0`;
const term = (over = {}) => ({ backend: 'shell', mode: 'terminal', _purpose: 'install:opencode', createdAt: OLD, _childPid: 10, ...over }), list = (...s) => new Map(s.map((x, i) => [`s${i}`, x]));
const stand = async (sessions, stat = { 10: line(10, 10, 22), 11: line(11, 11, 11), 12: line(12, 12, 12, 'tmux: client'), 13: line(13, 13, 40, 'z) sh') }, Setup = S) => world(undefined, { sessions, stat, Setup, now: () => NOW }).ask({ only: 'installs' });
{
  const runs = async (s, ...r) => ((await stand(list(s), ...r)).opencode || { runs: 'no mark' }).runs;
  const got = [await runs(term()), await runs(term({ _childPid: 11 })), await runs(term({ _childPid: 11, createdAt: NOW - 2000 })), await runs(term({ _childPid: undefined })), await runs(term({ _childPid: 99 })), await runs(term(), { 10: 'half a li' }), await runs(term({ _childPid: 12 })), await runs(term({ _childPid: 13 }))];
  ok(J(got) === J([true, false, true, null, null, null, null, true]), 'its command has the front: it runs · its shell has it back: over · a young one runs, whoever has it · no number yet, a line that is gone, half a line, a front that another program than a shell keeps: not known · a name with a parenthesis is read past', got);
  const quiet = await stand(list(term({ host: 'h1' }), term({ _purpose: 'sign-in' }), term({ _purpose: null }), term({ _purpose: 'install:somebody-else' }), term({ isTmuxView: true })));
  ok(J(quiet) === '{}', 'no mark: a terminal on another machine, a sign-in, a plain one, a program without a row, a view of tmux', quiet);
  const both = [await stand(list(term({ _childPid: 11, createdAt: OLD }), term({ createdAt: OLD - 50 }))), await stand(list(term({ createdAt: OLD - 50 }), term({ createdAt: OLD })))].map((x) => x.opencode);
  ok(J(both) === J([{ at: OLD - 50, runs: true, each: { s0: false, s1: true } }, { at: OLD, runs: true, each: { s0: true, s1: true } }]), 'two of them: the one that runs before one that is over, and of two alike the later; each terminal its own word beside it', both);
  const late = term({ _childPid: undefined }), young = term({ _childPid: undefined, createdAt: NOW - 2000 }); let asks = 0; const pidsOf = async (s) => (await world(undefined, { sessions: list(s), stat: { 10: line(10, 10, 22) }, now: () => NOW, pids: async () => { asks++; s._childPid = 10; } }).ask({ only: 'installs' })).opencode.runs;
  const later = [await pidsOf(late), asks, await pidsOf(young), asks]; ok(J(later) === J([true, 1, true, 1]), 'a number that is not known by then is looked for once more; a young one waits for it', later);
  SAID.answer = { kind: 'none', shell: '/bin/zsh' }; const w4 = world(undefined, { sessions: list(), now: () => NOW }), n4 = []; for (let i = 0; i < 3; i++) { await w4.ask(); n4.push(w4.looks.n); }
  ok(n4.join() === '1,1,1', 'the shell is not asked at each look of the page', n4);
  const set = new Map(), w6 = world(undefined, { sessions: set, stat: { 11: line(11, 11, 11) }, now: () => NOW }); await w6.ask(); set.set('late', term({ _childPid: 11 })); const n6 = [w6.looks.n]; for (let i = 0; i < 2; i++) { await w6.ask(); n6.push(w6.looks.n); }
  ok(n6.join() === '1,2,2', '…but behind an install that is over it is asked anew, once: what it said while the command ran is kept for half a minute', n6);
  const found = async (Setup) => { SAID.answer = { kind: 'none', shell: '/bin/zsh' }; const s = new Map(), w = world(undefined, { sessions: s, stat: { 11: line(11, 11, 11) }, now: () => NOW, Setup }); await w.ask(); s.set('late', term({ _childPid: 11 })); SAID.answer = { kind: 'path', path: '/opt/x/bin/opencode', via: 'program', shell: '/bin/zsh' }; SAID.usable.add('/opt/x/bin/opencode'); const two = await Promise.all([w.ask(), w.ask()]); SAID.usable.clear(); SAID.answer = { kind: 'none', shell: '/bin/zsh' }; return two.map((r) => r.opencode.installed); };
  const both2 = [await found(S), await found(M.load(SETUP, anchored(read(SETUP), '{ over.push(s); ids.add(id); }', '{ seenOver.add(s); ids.add(id); }', 'seen before the shell has answered'), 'seen-early'))];
  ok(J(both2) === J([[true, true], [true, false]]), 'two pages that read behind its end both have the shell\'s new answer; RED: marked before the shell has answered, the second one is told what was so before', both2);
  const row = (await world(undefined, { sessions: list(term()), stat: { 10: line(10, 10, 22) }, now: () => NOW }).ask()).opencode, gone = (await world(undefined, { sessions: list(), now: () => NOW }).ask()).opencode;
  ok(J(row.installing) === J({ at: OLD, runs: true, each: { s0: true } }) && !('installing' in gone), 'the row carries it, for every page that asks; its window closed, the mark is gone with it', { row, gone });
  const text = read(SETUP), rc = M.load(SETUP, anchored(text, 'now() - at < YOUNG_MS ? true : ', '', 'no word for a slow rc'), 'no-young'), sure = M.load(SETUP, anchored(text, 'frontIsACommand(await bounded(() => readStat(pid))) : null, had', 'frontIsACommand(await bounded(() => readStat(pid))) : false, had', 'not known is over'), 'known-over');
  const red = [await runs(term({ _childPid: 11, createdAt: NOW - 2000 }), undefined, rc), await runs(term({ _childPid: undefined }), undefined, sure)];
  ok(J(red) === J([false, false]), 'RED: with no word for a young one a shell that still reads its rc counts as an install that is over; and so does one of which nothing is known', red);
}

console.log('③ the mark travels and stays');
{
  const kept = ['sign-in', 'install:opencode', 'install:', 'install:Open Code', 'install:../x', 'run', '', null, undefined, 7, { a: 1 }].map(D.knownPurpose);
  ok(J(kept) === J(['sign-in', 'install:opencode', ...Array(9).fill(null)]) && D.installOf(D.installPurpose('opencode')) === 'opencode' && D.installOf('sign-in') === null && D.isSignInRow({ purpose: 'install:opencode' }) === false, 'two words are kept, anything else is dropped; the terminal of an install is a row of the list, as any terminal', kept);
  const places = { 'src/lib/session-lifecycle.js': 'purpose: knownPurpose(purpose) || undefined,', 'src/ws-create.js': '_purpose: DAY_ONE.knownPurpose(data.purpose),', 'src/server/boot-restore.js': "_purpose: require('../day-one.js').knownPurpose(meta.purpose),", 'server.js': 'purpose: s._purpose || undefined,' }, record = 'purpose: session._purpose || undefined,';
  ok(Object.entries(places).every(([f, t]) => read(f).split(t).length === 2) && read('src/ws-create.js').split(record).length === 2, 'the page\'s create, the hub\'s session, its record, the session made of the record, the live list: each hands the word on, by that judge', Object.entries(places).filter(([f, t]) => read(f).split(t).length !== 2));
}

console.log('④ the states of the row');
const OWN = 'src/lib/own-program-row.js', page = (text) => new Function('t', `${text.replace(/^import [^\n]*\n/gm, '').replace(/^export /gm, '')}\nreturn { ownProgramView, signInWords, installAgainWords, stopInstallWords, holdInstallWindow };`)((s, p = {}) => s.replace(/\{(\w+)\}/g, (_m, k) => p[k]));
const V = page(read(OWN)), need = { install: 'get opencode', page: 'https://x.example/', signIn: 'opencode auth login', offers: null }, noCmd = { ...need, install: null };
{
  const FACTS = [['here', { installed: true, answer: 'path' }, 'signin', 'signin'], ['installing', { installing: { at: 1, runs: true } }, 'show', 'show'], ['not-seen', { installing: { at: 1, runs: null } }, 'show,install,page', 'show,page'], ['here', { installed: true, installing: { at: 1, runs: true } }, 'show,signin', 'show,signin'],
    ['not-found', { answer: 'none', installing: { at: 1, runs: false } }, 'install,show,page', 'show,page'], ['not-known', { answer: 'unanswered' }, 'page', 'page'], ['not-known', { answer: 'unanswered', installing: { at: 1, runs: false } }, 'show', 'show'], ['absent', { answer: 'none' }, 'install', 'page'], ['absent', { answer: null }, 'install', 'page']];
  const told = (P) => FACTS.map(([, f, , ], i) => [need, noCmd].map((setup) => { const v = P.ownProgramView({ ...f, setup }, { cli: 'OpenCode' }); return [v.state, v.acts.map((a) => a.act).join()]; }).concat([i])), due = FACTS.map(([s, , a, b], i) => [[s, a], [s, b], i]);
  ok(J(told(V)) === J(due), 'here, being installed, over and nothing found, no answer, not here: each its own state and buttons; with no command known the vendor\'s page stands in the button\'s place', told(V).filter((x, i) => J(x) !== J(due[i])));
  const mute = [{}, null, { installing: { at: 1, runs: true } }].map((f) => V.ownProgramView(f, { cli: 'OpenCode' })); ok(mute.every((v, i) => v.state === 'not-known' && v.acts.map((a) => a.act).join() === ['', '', 'show'][i] && v.recheck), 'an answer that says nothing of it (a read that failed, a hub of before) is no «not installed»', mute);
  const beside = [{ at: 1, runs: true }, { at: 1, runs: null }, { at: 1, runs: false }].map((installing) => { const v = V.ownProgramView({ installed: true, copy: 'new', setup: need, installing }, { cli: 'OpenCode' }); return [v.update, v.lines.length, v.acts.some((a) => a.act === 'show')]; }); ok(J(beside) === J([[false, 2, true], [true, 2, true], [true, 1, false]]), 'found while its install still runs: that window stays, and no «Update» starts a second npm beside it; where nobody can tell, the program that was found has its «Update», and the window is still to be kept', beside);
  const copy = (c, more = {}) => { const v = V.ownProgramView({ installed: true, setup: need, copy: c, ...more }, { cli: 'OpenCode' }); return [v.update, v.acts.map((a) => a.act).join(), v.lines.length, v.lines.join(' ').includes('npm uninstall -g old-one')]; }, kinds = [copy('new'), copy(undefined), copy('old', { takeOff: 'npm uninstall -g old-one' }), copy('other')];
  ok(J(kinds) === J([[true, 'signin', 1, false], [true, 'signin', 1, false], [false, 'signin,page', 2, true], [false, 'signin,page', 2, false]]), 'an old copy says what to do first and has no «Update», one that came another way has none either: both open the vendor\'s page; where nobody read which one it is, the door of the update answers by itself', kinds);
  const all = FACTS.flatMap(([, f]) => [need, noCmd].map((setup) => V.ownProgramView({ ...f, setup }, { cli: 'OpenCode' })));
  ok(all.every((v) => v.status && v.recheck && !/logged in|log in|account/i.test(J(v))) && all[0].lines.join().includes('cannot be seen'), 'no state says «not logged in» or speaks of an account: it is said that the sign-ins cannot be seen');
  { const w = V.signInWords('OpenCode', S.ROWS.opencode.ways[2].offers).message, bare = V.signInWords('OpenCode', null).message; ok(/“OpenAI” and “Claude Agent”/.test(w) && [w, bare].every((x) => /ChatGPT or Claude subscription only in its own program/.test(x)) && !/“/.test(bare), 'before its sign-in: a subscription of ChatGPT or Claude is signed in to its own program alone, and the two are named as its list has them, where that list was read', [w, bare]); }
  const red = page(anchored(anchored(read(OWN), 'if (begun && begun.runs === null) return', 'if (false) return', 'no word for it'), 'if (begun && begun.runs !== false) return', 'if (begun && begun.runs) return', 'not known is over')).ownProgramView({ installing: { at: 1, runs: null }, setup: need }, { cli: 'OpenCode' });
  ok(red.state === 'not-found', 'RED: not known taken for over, the row sends a person to look for an error while the install runs', red.state);
}

console.log('⑤ the window of an install asks before it closes');
const LIFE = 'src/lib/session-lifecycle.js', turn = () => new Promise((r) => setTimeout(r, 0));
const wired = (P, { purpose = 'install:opencode', listed = null, ephemeral = true, setting = 'detach', runs = true, says = true, backend = 'shell', before = null, applying = false, text = read(LIFE) } = {}) => {
  const win = { id: 'w', open: true, ...(before ? { onCloseRequest: before } : {}) }, log = { asks: [], fetched: 0, ended: 0, with: [] };
  const app = { layoutManager: { _applying: applying }, _winIs: (w) => w === win && win.open, sessions: new Map(), _checkWelcome() { }, _personClose: () => true, endConversation() { log.ended++; }, sidebar: { _webuiSessions: listed ? [{ id: 's1', purpose: listed }] : [] }, settings: { get: () => setting }, wm: { requestClose: (_id, o) => { log.with.push(o); if (win.onCloseRequest && win.onCloseRequest(o) === false) return false; win.open = false; win.onClose(); return true; } } };
  new Function('winInfo', 'sessionId', 'purpose', 'ephemeral', 'killOnClose', 'backend', 'terminalOnly', 'installOf', 'holdInstallWindow', 'stopInstallWords', 'getBackendMeta', 'term', 'AbortSignal', 'fetchJson', 'showConfirmDialog', cut(text, '    const installs = () => installOf(', '    winInfo._notifyChanged = '))
    .call(app, win, 's1', purpose, ephemeral, true, backend, (b) => b === 'shell', D.installOf, P.holdInstallWindow, P.stopInstallWords, () => ({ label: 'OpenCode' }), { dispose() { } }, { timeout: (ms) => ({ ms }) },
      async (url, o) => { log.fetched++; if (url !== '/api/backend-status?only=installs') throw new Error(url); if (runs === 'silent') return o && o.signal && o.signal.ms <= 5000 ? null : new Promise(() => { }); if (runs === 'lost') return { error: 'no answer' }; return runs === 'none' ? {} : runs === 'another' ? { opencode: { at: 2, runs: true, each: { s1: false, s2: true } } } : { opencode: { at: 1, runs, each: { s1: runs } } }; },
      async (words) => { log.asks.push(words.message); await turn(); return typeof says === 'function' ? says() : says; });
  return { win, log, press: async (times = 1, o = undefined) => { for (let i = 0; i < times; i++) app.wm.requestClose('w', o); for (let i = 0; i < 8; i++) await turn(); return [win.open, log.asks.length]; } };
};
{
  const table = async (P) => ({ stays: await wired(P, { says: false }).press(), closes: await wired(P).press(), twice: await wired(P, { says: false }).press(3), over: await wired(P, { runs: false }).press(), gone: await wired(P, { runs: 'none' }).press(), unknown: await wired(P, { runs: null }).press(), lost: await wired(P, { runs: 'lost', says: false }).press(), silent: await wired(P, { runs: 'silent' }).press(), another: await wired(P, { runs: 'another' }).press(),
    again: await wired(P, { purpose: null, listed: 'install:opencode', ephemeral: false }).press(), ends: await wired(P, { purpose: null, listed: 'install:opencode', ephemeral: false, setting: 'terminate', says: false }).press(), plain: await wired(P, { purpose: null }).press(), signin: await wired(P, { purpose: 'sign-in' }).press(), agent: await wired(P, { backend: 'claude' }).press() });
  const now = await table(V), due = { stays: [true, 1], closes: [false, 1], twice: [true, 1], over: [false, 0], gone: [false, 0], unknown: [false, 1], lost: [true, 1], silent: [false, 1], another: [false, 0], again: [false, 0], ends: [true, 1], plain: [false, 0], signin: [false, 0], agent: [false, 0] };
  ok(J(now) === J(due), 'while it runs, or nobody can tell, the person is asked once, and the window stays on a no; over, gone from the hub, or another one\'s install that runs: it closes. A hub that is silent locks nobody in. A page laid again lets it run on, so nothing is asked, unless the person set that a close ends a terminal. A plain terminal, a sign-in and an agent\'s window close as they did', Object.keys(due).filter((k) => J(now[k]) !== J(due[k])).map((k) => [k, now[k]]));
  const w = wired(V), u = wired(V, { runs: null }); await w.press(); await u.press(); ok(/is still being installed/.test(w.log.asks[0]) && /cannot be seen whether/.test(u.log.asks[0]), 'what is known is said as known, and what is not, as not', [w.log.asks, u.log.asks]);
  let vetoed = 0; const held = wired(V, { before: () => { vetoed++; return false; } }); ok(J(await held.press()) === J([true, 0]) && vetoed === 1 && held.log.fetched === 0, 'whoever kept that window before is asked first');
  const once = wired(V, { before: (o) => !!(o && o.discardAsked) }), kept = await once.press(1, { discardAsked: true }); ok(J(kept) === J([false, 1]) && once.log.with.every((o) => o && o.discardAsked === true), 'what the press had answered already goes with it: nobody is asked the same twice', once.log.with);
  // another screen closed the window: this page's copy of it goes by the record, and nobody was asked here
  const goes = async (o) => { const w2 = wired(V, o); w2.win.onClose(); for (let i = 0; i < 6; i++) await turn(); return w2.log.ended; }, LINE = 'if (shouldKill && installs() && this.layoutManager?._applying) runs()', anew = { applying: true, purpose: null, listed: 'install:opencode', ephemeral: false, setting: 'terminate' };
  const byRecord = [await goes({ applying: true }), await goes({}), await goes({ applying: true, purpose: null }), await goes({ applying: true, text: anchored(read(LIFE), LINE, 'if (false) runs()', 'the release\'s end') }), await goes({ applying: true, runs: false }), await goes({ applying: true, runs: null }), await goes(anew)];
  ok(J(byRecord) === J([0, 1, 1, 1, 1, 0, 0]), 'closed by another screen the install lives on, as it does there, also on a page that was loaded again; one that is over ends, one of which nobody can tell does not; a person\'s own close ends it, and any other helper terminal ends as it did. RED (the release\'s line): the install is ended on this page, and nobody was asked', byRecord);
  const loop = page(anchored(read(OWN), 'if (go || !ends()) return true;', 'if (!ends()) return true;', 'a yes that is not kept')), r = await wired(loop, { says: (() => { let n = 0; return () => ++n < 3; })() }).press();
  ok(r[0] === true && r[1] > 1, 'RED: a yes that is not kept asks again at its own close, and the window stays', r);
}

console.log('⑥ no Codex accounts under it');
const MA = read('src/lib/manage-agents.js'), rows = new Function('t', `${cut(MA, 'const BACKENDS = [', '\n    ];')}\n];\nreturn BACKENDS;`)((s) => s), mine = rows.find((r) => r.key === 'opencode');
{
  const draws = async (text) => { const drawn = [], of = (n) => async () => { drawn.push(n); }; const f = new Function('BACKENDS', 'actx', 'body', 'stale', 'track', 'escHtml', 't', 'getBackendMeta', `${cut(text, 'const renderRoster = async (which) => {', '\n      };')}\n};\nreturn renderRoster;`).call({ _renderClaudeAccounts: of('claude'), _renderHomeAccounts: of('home'), _renderCodexAccounts: of('codex') }, rows, {}, { isConnected: true }, () => false, () => { }, String, String, () => ({ label: '' })); for (const r of rows) await f(r.key); return drawn.join(); };
  ok(!!mine && mine.localOnly === true && mine.ownSignIns === true && !mine.loginCmd && !mine.installCmd && rows.map((r) => r.key).join() === 'claude,codex,antigravity,opencode', 'OpenCode is the fourth row, of this machine alone; what installs it and signs in comes from the hub', rows.map((r) => r.key));
  const now = await draws(MA), red = await draws(anchored(MA, 'if (BACKENDS.find((x) => x.key === which)?.ownSignIns) return;', '', 'no word for its sign-ins'));
  ok(now === 'claude,codex,home' && red === 'claude,codex,home,codex', 'each program its own list, and none under OpenCode; RED: without its line Codex\'s accounts stand under it', { now, red });
  // «Install again» beside one of which nobody can tell whether it has ended
  const press = async (installing, yes, act = 'install') => { const btn = {}, did = []; new Function('btn', 'a', 'info', 'b', 'window', 'run', 'installPurpose', 'installAgainWords', 'showConfirmDialog', 'done', `${cut(MA, "          btn.onclick = async () => {\n            if (a.act === 'page')", "            const cmd = absCmd(info.setup.signIn);")}\n};`).call({ endConversation: (sid) => did.push(`ends ${sid}`), attachSession: (sid, name, cwd, o) => did.push(`shows ${sid} ${name} ${cwd} ${o.backend}`), sidebar: { _webuiSessions: [{ id: 's2', name: 'Shell', cwd: '/w' }] } }, btn, { act }, { setup: need, installing }, { key: 'opencode' }, {}, (cmd, o) => did.push(`${cmd} as ${o.purpose}`), D.installPurpose, V.installAgainWords, async (w) => { did.push(w.title); return yes; }, () => did.push('closes the page')); await btn.onclick(); return did.join(' | '); };
  const begins = 'get opencode as install:opencode', presses = [await press(undefined, true), await press({ runs: false, each: { s1: false } }, true), await press({ runs: null, each: { s1: null, s2: null } }, false), await press({ runs: null, each: { s1: null, s2: null } }, true)];
  ok(J(presses) === J([begins, begins, 'Start the install again?', `Start the install again? | ends s1 | ends s2 | ${begins}`]), 'one that is over is simply begun anew; where nobody can tell, the person is asked, and a yes closes the first terminals before the new one', presses);
  const shows = [await press({ runs: true, each: { s1: false, s2: true } }, true, 'show'), await press({ runs: false, each: { s1: false } }, true, 'show')]; ok(J(shows) === J(['closes the page | shows s2 Shell /w shell', 'closes the page | shows s1 undefined  shell']), '«Show the terminal» opens the terminal that the row speaks of, also where no screen has its window', shows);
  ok(MA.includes("own ? `<span class=\"${{ ok: 'ob-ok', dim: 'ob-ver', warn: 'ob-warn', bad: 'ob-bad' }[own.tone]}\">${escHtml(own.status)}</span>`") && MA.includes('if (info.installed && !info.loggedIn && !own) {') && MA.includes('const checks = own ? [] : this._rulesAndChecksItems(b.key, { selectedHost });') && MA.includes('if (info.installed && !(own && !own.update)) {'), 'its state is worded by that table, and the button «Log in» of the others is not drawn on it');
}

console.log('⑦ an install that began or ended is read again');
{
  const app = { drawn: [], _agentsRefreshHook(o) { this.drawn.push([o.byItself, this._cliRecheckDue === true]); this._cliRecheckDue = false; } }, body = cut(MA, '  _installsMoved(sessions) {', '\n  },'); app.moved = new Function('installOf', `return { ${body}\n  } }._installsMoved;`)(D.installOf);
  const a = { id: 'a', purpose: 'install:opencode' }, s = { id: 's', purpose: 'sign-in' }, x = { id: 'x' }, steps = [[x], [x, s], [x, s, a], [a, x], [x, { id: 'b', purpose: 'install:opencode' }], [x]].map((l) => { const n = app.drawn.length; app.moved(l); return app.drawn.slice(n)[0] || null; });
  ok(J(steps) === J([null, null, [true, false], null, [true, true], [true, true]]), 'the first list draws nothing; one that began: the row is read; one that is gone: the shell is asked anew; other terminals and the order move nothing', steps);
  ok(read('src/lib/app.js').split("if (msg.type === 'active-sessions') this._installsMoved?.(msg.sessions);").length === 2, 'each live list of the hub goes there');
}

console.log('⑧ who pays');
{
  const PROPS = read('src/lib/session-props.js'), says = (text, a) => new Function('a', 't', 'badgeTail', 'placementNote', `${cut(text, 'const authLabel = ', '    // remote session: the login is')}\nreturn authLabel;`)(a, (s) => s, () => '', () => '');
  const got = [null, undefined, { source: 'subscription' }, { source: 'subscription', guessed: true }, { source: 'unknown' }].map((a) => says(PROPS, a));
  ok(J(got) === J(['It cannot be seen here who pays', 'It cannot be seen here who pays', 'Subscription (Pro/Max plan)', 'Subscription (estimated from login state at spawn)', 'Unknown (started before tracking)']), 'no payer known: that is said; a subscription is named where one is known', got);
  ok(PROPS.split("if (!a && terminalOnly(s.backend || 'claude')) bilSec.remove();").length === 2 && PROPS.split('if (uiRow(sbe).billing) { bilSec.appendChild(acctRow);').length === 2, 'a terminal has no part about who pays, and a program that names no payer of its own offers no «Subscription» for the next start');
  const red = says(anchored(PROPS, "const authLabel = !a ? t('It cannot be seen here who pays')   // row B-6631: no payer known is no subscription\n      : a.source === 'subscription' ? (a.guessed ?", "const authLabel = !a || a.source === 'subscription' ? (a?.guessed ?", 'the release\'s line'), null);
  ok(red === 'Subscription (Pro/Max plan)', 'RED (the release): a conversation of OpenCode read as a Claude subscription', red);
}
report();
