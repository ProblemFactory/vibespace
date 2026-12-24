#!/usr/bin/env node
// THE SYSTEM PANEL's SIGNALS, THE PART THAT NEEDS NO PROCESS (row B-55ac, 主开发 r16314, lane bl-tests-a).
//
// scripts/test-process-table-ends.mjs sends the six signals to real stand-ins, and it is a slow suite: a lane's quick gate never ran it, so
// a gate taken off a route, or a press that hands back a bare number, was seen at the release alone. What can be judged without a
// process stands here:
//   § 1  who may press      the three routes, each driven by six callers that are no person on this page and by two that are
//   § 2  the numbers        0, a negative one, a number that is none: refused before anything is sent, on both roads
//   § 3  the two reads      the starts stand before the listing: over ssh by the script's own text, on a Mac by its asks
//   § 4  another machine    the listing goes through the one builder; the answer to a signal is a whole line, never a word in a banner
//   § 5  the page           what a row offers, when an opened one stays open, what a press hands back, the words in both languages
// NO PROCESS IS STARTED AND NONE IS SIGNALLED: the number asked for is one that no Linux kernel hands out.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ROOT = scratchDir('process-table-pins'), M = mutantCopies('process-table-pins', REPO);
const SI = require('../src/sysinfo.js'), PE = require('../src/server/page-end.js'), RC = require('../src/remote-command.js');
const WIRING = 'src/server/sysinfo-wiring.js', PAGE_END = 'src/server/page-end.js', W = require(`../${WIRING}`);
const SIGNALS = ['TERM', 'KILL', 'INT', 'HUP', 'STOP', 'CONT'];
const NOBODY = 4194309;   // past the limit of a Linux kernel's numbers (4194304), so nobody's

const section = async (name, fn) => { console.log(`— ${name}`); try { await fn(); } catch (e) { ok(false, `${name}: the section stopped — ${(e && e.message) || e}`, String((e && e.stack) || '').split('\n').slice(1, 3).join(' ')); } };

// a paired machine that is only words: what it is sent, and what it answers
const sent = [], askedAs = [];   // `askedAs`: whose act each command was (row B-1bcc)
let answer = '';
const hosts = {
  get: (id) => (id === 'far' ? { id: 'far', name: 'far-one', transport: 'ssh' } : null),
  deviceBounded: async () => { throw new Error('no agent there'); },
  _hostShell: async (h, cmd, o) => { sent.push(cmd); askedAs.push((o && o.by) || null); return answer; },
};
/** the hub's half over that machine; its programs are never started here (create() hands the starter in: taken off again) */
const wired = (Mod) => { const w = Mod.create({ getHosts: () => hosts }); SI.useStarter(async () => ({ err: new Error('no program from this suite'), stdout: '' })); return w; };
const wiring = wired(W);
const press = async (w, host, pid, sig, start = 'l1') => { try { return await w.signalProc(host, pid, sig, { start, by: 'user' }); } catch (e) { return { threw: e.message, code: e.code }; } };

await section('§ 1 who may press', async () => {
  const PAGE = { 'sec-fetch-site': 'same-origin' }, bearer = (kind) => ({ ...PAGE, authorization: `Bearer ${kind}${'x'.repeat(24)}` });
  const ask = (handler, body, headers) => new Promise((resolve) => {
    const res = { code: 200, set() { return this; }, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    Promise.resolve(handler({ body, headers, query: {}, socket: {}, method: 'POST', app: { locals: {} } }, res)).catch((e) => resolve({ code: 0, body: { error: String(e) } }));
  });
  const nobody = [['a conversation\'s credential', bearer('vsst_'), 'human_only'], ['a job\'s', bearer('jbt_'), 'human_only'], ['an automation\'s', bearer('vsak_'), 'human_only'],
    ['a script (no page behind it)', {}, 'cross_site'], ['another site', { 'sec-fetch-site': 'cross-site' }, 'cross_site'],
    ['another origin, by a browser that sends no fetch-site word', { host: 'hub.example:3456', origin: 'http://elsewhere.example:3456' }, 'cross_site']];
  const person = [['this page', PAGE], ['this page over plain http (its browser sends an Origin and no fetch-site word)', { host: 'hub.example:3456', origin: 'http://hub.example:3456' }]];
  const SR = require('../src/routes/sessions.js');
  SR.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: () => ({}), BUFFERS_DIR: ROOT, PERMISSION_MODES: [], execFileSync: () => { throw new Error('no program from this suite'); }, hosts, accounts: null, sessionAuth: () => ({}), serverSetting: () => undefined });
  // what lies behind each gate: the one reader of a press (askedEnd), counted, and the orphan's own end
  let reads = 0; const asked = PE.askedEnd; PE.askedEnd = (...a) => { reads++; return asked(...a); };
  const orphans = [], manager = { killOrphan(pid, start) { orphans.push([pid, start]); return { ok: true, gone: true }; } };
  const doors = [
    ['a signal from the process table', wiring.signalRoute, { host: '', pid: NOBODY, start: 'l1', sig: 'KILL' }, (r) => r.code === 400 && /no such process/.test(r.body.error)],
    ['Terminate on a conversation', SR.router.stack.find((l) => l.route?.path === '/api/kill-pid').route.stack[0].handle, { pid: NOBODY, start: 'l1' }, (r) => r.code === 200 && r.body.gone === true],
    ['the Kill of an orphaned listener', PE.orphanRoute(manager), { pid: 41, start: 'l7' }, (r) => r.code === 200 && r.body.ok === true],
  ];
  for (const [name, handler, body, admitted] of doors) {
    const no = [], yes = [], before = reads + orphans.length;
    for (const [who, headers, code] of nobody) no.push([who, code, await ask(handler, body, headers)]);
    const reached = reads + orphans.length - before;
    for (const [who, headers] of person) yes.push([who, await ask(handler, body, headers)]);
    ok(no.every(([, code, r]) => r.code === 403 && r.body.code === code && /^only the person, on a page of this VibeSpace,/.test(r.body.error)) && reached === 0, `${name}: ${nobody.length} callers that are no person on this page are refused by name, and nothing behind the gate is asked`, no);
    ok(yes.every(([, r]) => admitted(r)) && reads + orphans.length - before === person.length, `${name}: …a person on this page is let in, over plain http too, and that is what reaches the end`, yes);
  }
  PE.askedEnd = asked;
  ok(orphans.length === 2 && orphans.every(([p, s]) => p === 41 && s === 'l7'), '…and the orphan\'s own end is asked by the number AND the start the row carried', orphans);
  const server = read('server.js');
  ok(server.includes("app.post('/api/sysinfo/signal', signalRoute);") && server.includes("app.post('/api/ports/kill-orphan', require('./src/server/page-end.js').orphanRoute(portForwards));"), 'the hub mounts those very functions');
  const open = M.load(PAGE_END, anchored(read(PAGE_END), '  if (v.ok) return true;\n', '  return true;   // PLANTED: no person is asked for\n', 'no gate'), 'no-gate');
  orphans.length = 0;
  const through = await ask(open.orphanRoute(manager), { pid: 41, start: 'l7' }, nobody[0][1]);
  ok(through.code === 200 && orphans.length === 1, 'RED (a copy whose gate asks for nobody): a conversation\'s credential reaches the end behind it', through);
});

await section('§ 2 the numbers', async () => {
  const none = [0, -1, -41, 1, 1.5, NaN, '', null, undefined, '0', '41; true'], thrown = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
  ok(none.every((n) => thrown(() => PE.askedEnd(n, 'l1')) === 'bad pid'), 'a number that names no process, or a group of them, is refused by the one reader of a press', none.map((n) => [String(n), thrown(() => PE.askedEnd(n, 'l1'))]));
  sent.length = 0;
  // pressed whole, on both roads; with CONT, which ends nobody, should a door ever let one through
  const both = []; for (const host of ['', 'far']) for (const n of [0, -1, -41]) both.push([host, n, await press(wiring, host, n, 'CONT')]);
  ok(both.every(([, , r]) => r.threw === 'bad pid') && sent.length === 0, '…on this machine and on a paired one, and nothing is sent', both);
  ok(none.every((n) => thrown(() => W.signalVerdictScript(n, 'CONT', 'l1')) === 'invalid pid'), 'the script\'s builder refuses the same ones by itself');
  const loose = M.load(PAGE_END, anchored(read(PAGE_END), 'if (!Number.isInteger(n) || n <= 1) throw', 'if (!Number.isInteger(n)) throw', 'any integer'), 'any-integer');
  ok(loose.askedEnd(-1, 'l1').pid === -1 && loose.askedEnd(0, 'l1').pid === 0, 'RED (a copy that takes any whole number): 0 and -1 become a press');
});

await section('§ 3 the starts are read before the listing', async () => {
  // over ssh: the script's own text. Were the two halves swapped, a number handed out again between them would join one process's words to
  // another's start, and the press would end a process the person never saw
  const order = (T) => { const mark = T.indexOf('echo VS-PROC-TABLE'), at = [T.indexOf('/proc/[0-9]*/stat'), T.indexOf('pid=,lstart='), mark, T.indexOf(SI.PS_COLUMNS)]; return { at, right: at.every((n) => n >= 0) && at[0] < mark && at[1] < mark && mark < at[3] }; };
  const src = read('src/sysinfo.js'), HEAD = 'const TABLE_SCRIPT = `if [ -r', TAIL = 'fi; echo ${TABLE_MARK}; ps axo ${PS_COLUMNS}`;';
  ok(order(SI.TABLE_SCRIPT).right, 'the ssh road: both ways to read a start stand before the mark, the table after it', order(SI.TABLE_SCRIPT));
  const swapped = M.load('src/sysinfo.js', anchored(anchored(src, HEAD, 'const TABLE_SCRIPT = `ps axo ${PS_COLUMNS}; echo ${TABLE_MARK}; if [ -r', 'the table first'), TAIL, 'fi`;', 'the starts last'), 'swapped');
  ok(!order(swapped.TABLE_SCRIPT).right, 'RED (a copy with the two halves swapped)', order(swapped.TABLE_SCRIPT));
  // a machine with no process folder (a Mac), at the hub or under its agent: one more ps, in one locale and zone, ahead of the table
  const LISTED = 'me 41 1 0.0 0.1 1000 S 01:00 sleep 600\nme 42 1 0.0 0.1 1000 S 00:00 sleep 5\n', platform = Object.getOwnPropertyDescriptor(process, 'platform');
  const onMac = async (Mod, startsFail = false) => {
    const asks = [];
    Mod.useStarter(async (bin, args) => { asks.push([bin, ...args].join(' ')); return bin === 'env' ? (startsFail ? { err: new Error('no such column'), stdout: '' } : { err: null, stdout: '   41 Tue Dec 15 23:01:05 2026\n' }) : { err: null, stdout: LISTED }; });
    Object.defineProperty(process, 'platform', { ...platform, value: 'darwin' });
    try { return { asks, ...(await Mod.listProcs()) }; } catch (e) { return { asks, threw: e.message, procs: [] }; } finally { Object.defineProperty(process, 'platform', platform); Mod.useStarter(async () => ({ err: new Error('no program from this suite'), stdout: '' })); }
  };
  const of = (r, pid) => r.procs.find((p) => p.pid === pid) || {}, first = (r) => r.asks.length === 2 && r.asks[0] === 'env LC_ALL=C LANG=C TZ=UTC0 ps axo pid=,lstart=' && r.asks[1] === `ps axo ${SI.PS_COLUMNS}`;
  const mac = await onMac(SI), blind = await onMac(SI, true);
  ok(first(mac) && of(mac, 41).start === 'uTue Dec 15 23:01:05 2026' && mac.starts === true, 'a Mac: the starts are asked first, then the table, and a row carries its own', mac);
  ok(of(mac, 42).pid === 42 && of(mac, 42).start === undefined, '…a process born between the two has no start until the next reading', of(mac, 42));
  ok(!blind.threw && blind.procs.length === 2 && blind.procs.every((p) => p.start === undefined) && blind.starts === false, '…and where the starts cannot be read the list still stands, without them', blind);
  const SEEN = '  const seen = await seenBefore();\n', READ = '  const all = parsePsProcs(out);\n';
  const late = await onMac(M.load('src/sysinfo.js', anchored(anchored(src, SEEN, '', 'late: the first read'), READ, READ + SEEN, 'late: after the listing'), 'late'));
  ok(!first(late) && of(late, 41).start === 'uTue Dec 15 23:01:05 2026', 'RED (a copy that reads the starts after the listing): the order of its asks is seen', late.asks);
});

await section('§ 4 another machine', async () => {
  // the account's login shell may be no POSIX one (fish, csh): it reads one plain word list and hands the text to sh
  answer = '41 77\nVS-PROC-TABLE\nme 41 1 0.0 0.1 1000 S 01:00 sleep 600\n'; sent.length = 0;
  const list = await wiring.remoteProcs('far');
  ok(sent.length === 1 && RC.isBuilt(sent[0]) && list.procs.length === 1 && list.procs[0].start === 'l77' && list.starts === true, 'the listing over ssh goes through the one builder (src/remote-command.js), in one call', { sent, list });
  const raw = M.load(WIRING, anchored(read(WIRING), 'RC.remoteCommand(sysinfo.TABLE_SCRIPT)', 'sysinfo.TABLE_SCRIPT', 'as it is'), 'as-it-is');
  sent.length = 0; await wired(raw).remoteProcs('far');
  ok(sent.length === 1 && !RC.isBuilt(sent[0]), 'RED (a copy that hands the text to the login shell as it is)', sent.map((s) => s.slice(0, 40)));
  const said = [
    ['a banner that holds the word for success, then the answer', 'TERM', 'OK-GONE is what we say here: all systems OK\nOK-ALIVE\n', (r) => r.ok === true && r.gone === false],
    ['a banner that holds one, and no answer', 'TERM', 'all systems OK-GONE home\n', (r) => /^signal verdict unreadable/.test(r.threw)],
    ['a banner that is the word for a pause, and an end was asked', 'TERM', 'OK\n', (r) => /^signal verdict unreadable/.test(r.threw)],
    ['a banner that holds a refusal, then the answer', 'STOP', 'EPERM? ask the desk\nOK\n', (r) => r.ok === true],
    ['lines that end as another system ends them', 'KILL', 'ESRCH OK-GONE\r\nVS_MOVED\r\n', (r) => r.code === 'end_moved'],
    ['a whole line ahead of the answer: the last one counts', 'HUP', 'ESRCH\nOK-GONE\n', (r) => r.ok === true && r.gone === true],
    ['a login text that ends without a newline, then the script\'s empty first line', 'TERM', 'Welcome \nOK-GONE\n', (r) => r.ok === true && r.gone === true],
  ];
  const run = async (w) => { const out = []; for (const [name, sig, text, right] of said) { answer = text; const r = await press(w, 'far', 41, sig); out.push([name, right(r), r]); } return out; };
  const now = await run(wiring);
  ok(now.every(([, right]) => right), `the far side's word is a whole line, the last of them (${said.length} answers)`, now.filter(([, right]) => !right));
  ok(SIGNALS.every((sig) => W.signalVerdictScript(41, sig, 'l1').startsWith('echo\n')), 'the script prints an empty line ahead of its word: a login text with no newline at its end stays on a line of its own');
  const words = [['VS_MOVED', 'end_moved'], ['VS_UNPROVEN', 'end_unread'], ['EPERM', undefined], ['ESRCH', undefined]], each = [];
  for (const sig of SIGNALS) for (const [w, code] of words) { answer = `${w}\n`; const r = await press(wiring, 'far', 41, sig); each.push([sig, w, typeof r.threw === 'string' && r.code === code]); }
  ok(each.every(([, , right]) => right), 'each of the four refusals is heard for each of the six signals', each.filter(([, , right]) => !right));
  const reader = M.write(PAGE_END, anchored(read(PAGE_END), "String(out || '').split('\\n').map((l) => l.trim()).filter((l) => may.includes(l)).pop() || null;", "may.find((w) => String(out || '').includes(w)) || null;", 'anywhere'), 'anywhere');
  const loose = M.load(WIRING, anchored(read(WIRING), "require('./page-end.js')", `require(${JSON.stringify(reader)})`, 'that reader'), 'anywhere');
  const was = await run(wired(loose));
  ok(was[0][1] === false && was[0][2].gone === true && was[1][1] === false, 'RED (a copy that looks for the word anywhere, as released): the banner is told to the person as «it has ended»', was.map(([name, right]) => [name, right]));
  // WHOSE LOOK IT IS (row B-1bcc): the panel a person has open names them on the one road that is a command there
  const table = '41 77\nVS-PROC-TABLE\nme 41 1 0.0 0.1 1000 S 01:00 sleep 600\n';
  const looks = async (w) => {
    const out = [];
    for (const [read, said] of [['remoteSysinfo', 'MEM 1024 4096\nCPUS 2'], ['remoteProcs', table]]) for (const o of [{ by: 'human:owner' }, undefined]) { answer = said; askedAs.length = 0; const r = await w[read]('far', o).then(() => 'read', (e) => e.message); out.push([read, r, askedAs.join()].join(' · ')); }
    return out.join(' | ');
  };
  const wanted = 'remoteSysinfo · read · human:owner | remoteSysinfo · read ·  | remoteProcs · read · human:owner | remoteProcs · read · ';
  const looked = await looks(wiring), nameless = await looks(wired(M.load(WIRING, anchored(anchored(read(WIRING), 'REMOTE_SYSINFO_SCRIPT, { timeoutMs: 8000, by }', 'REMOTE_SYSINFO_SCRIPT, { timeoutMs: 8000 }', 'the resources named by nobody'), 'TABLE_SCRIPT), { timeoutMs: 10000, by }', 'TABLE_SCRIPT), { timeoutMs: 10000 }', 'the table named by nobody'), 'looks-nameless')));
  ok(looked === wanted, 'the resources and the process table of a machine without an agent are read there in the name of the person whose panel asks, and in nobody\'s when none does', looked);
  ok(!nameless.includes('human:owner') && nameless.split('read ·').length === 5, 'RED (the name not handed on): the person\'s look is an act of this VibeSpace', nameless);
});

await section('§ 5 the page', async () => {
  const src = read('src/lib/sidebar-rail.js'), F = await import('../src/lib/process-row.js');
  ok(/const host = dataHost, pid = p\.pid, start = p\.start \|\| null;/.test(src) && /fetchJson\('\/api\/sysinfo\/signal', \{[^\n]*body: JSON\.stringify\(\{ host, pid, start, sig \}\)/.test(src), 'the press hands back the number and the start of the row it was made on, both taken before the question is asked');
  const row = { pid: 41, start: 'l77', state: 'S', cmd: 'sleep 600', user: 'me' }, bare = { ...row, start: undefined };
  ok(F.rowPress(row, { starts: true }).buttons === true && F.rowPress(row, { starts: true }).why === null, 'a row with its start offers the signals');
  const none = F.rowPress(bare, { starts: true }), far = F.rowPress(bare, { host: 'far', starts: false }), old = F.rowPress(bare, { host: 'far' });
  ok([none, far, old].every((r) => r.buttons === false) && none.why === 'unread' && far.why === 'unread' && old.why === 'older', 'a row without one offers none, and which of the two reasons it is: not read there, or an agent too old to say it', { none, far, old });
  ok(F.rowKey('far', row) !== F.rowKey('far', { ...row, start: 'l78' }) && F.rowKey('far', row) !== F.rowKey('', row), 'an opened row is that process\'s: when its number comes to another one, the row closes with it');
  // the start comes at the next reading: the opened row stays open, for that is when its sentence promises the buttons
  /** what the panel does, reading after reading: the last good one is handed on with the next; the first of `readings` drew the opened row, `null` first: a gap */
  const carryBy = (Mod) => (host, readings, keys = [F.rowKey(host, bare)]) => { const s = new Set(keys); let good = null; readings.forEach((r, i) => { const t = Array.isArray(r) ? { procs: r } : r; if (i) Mod.carryOpened(s, host, good, t); if (Mod.read(t)) good = t; }); return [...s].sort().join(' '); };
  const carry = carryBy(F), key = F.rowKey('far', row), first = F.rowKey('far', bare);
  ok(first !== key && carry('far', [[bare], [row]]) === key, 'a row opened while it had no start stays open when its start comes');
  ok(carry('far', [[bare], [{ ...row, cmd: 'node server.js' }]]) === key, '…and so when that process, just born, runs another program by then');
  ok(carry('far', [[bare], null, { error: 'Machine unreachable' }, { procs: [], total: 0, error: 'ps timed out' }, [bare], [row]]) === key, '…and after readings that brought none and readings that failed (a listing that failed is an empty table with its error)');
  ok(carry('far', [[bare], [bare]]) === first && carry('far', [[bare], [row]], [F.rowKey('', bare)]) === F.rowKey('', bare) && carry('', [[bare], [row]], [first]) === first && carry('far', [[bare], [row]], []) === '', '…nothing moves while no start has come, for another machine\'s row, or for one nobody opened');
  ok(carry('far', [[bare], []]) === '' && carry('far', [[bare], [], [row]]) === '' && carry('far', [null, [row]]) === '' && carry('far', [null, [bare]]) === '', '…a row whose number the list no longer holds closes, and so does one from before a gap: it never opens by itself under whoever has that number later');
  ok(carry('far', [[row], [{ ...row, start: 'l78' }]], [key]) === key, '…and from one known start to another nothing is carried: that row closes, as above');
  const PR = 'src/lib/process-row.js', copy = async (from, to, tag) => carryBy(await import(pathToFileURL(M.write(PR, anchored(read(PR), from, to, tag), tag)).href));
  const drops = await copy('    if (p) opened.add(rowKey(host, p));\n', '', 'drops'), keeps = await copy('const p = was.has(pid[1]) ? now.get(pid[1]) : null;', 'const p = now.get(pid[1]);', 'keeps'), empties = await copy('!!table && !table.error && Array.isArray', '!!table && Array.isArray', 'empties');
  const reds = { drops: drops('far', [[bare], [row]]), keeps: keeps('far', [null, [row]]), empties: empties('far', [[bare], { procs: [], error: 'ps timed out' }, [row]]) };
  ok(reds.drops === '' && reds.keeps === key && reds.empties === '', 'RED (a copy that carries nothing; one that goes by the number over a gap; one that takes a failed listing for an empty machine): the row closes at the very moment its sentence names, or opens for the number\'s next owner', reds);
  const at = src.indexOf('carryOpened(this._prcExpanded, hostId, good && good.host === hostId && Date.now() - good.at < 60000 ? good.table : null, r);\n        if (wasRead(r)) good = { host: hostId, at: Date.now(), table: r };'), took = src.indexOf("data = r || { error: tr('Machine unreachable') };");
  ok(at > 0 && took > at && took - at < 400, 'the panel asks it at each new reading, before that is drawn, with the last good one of that machine, a minute old at most', { at, took });
  const why = [...src.matchAll(/tr\('((?:The VibeSpace agent on this machine is too old to say when a process started|When this process started is not known)[^']*)'\)/g)].map((m) => m[1]);
  ok(why.length === 2 && why.some((w) => w.includes('gets its start time at the next reading of the list')) && /!may\.buttons \? `<span class="[^"]*prc-why" data-why="\$\{may\.why\}">\$\{escHtml\(why\)\}<\/span>`/.test(src) && /data-why="older"\]'\)\?\.after\(agentUpdateDoor\(dataHost,/.test(src), 'the row draws that reason in the buttons\' place (one born between the two reads is told it gets its start at the next reading), and beside an older agent\'s its own «Update its agent…»', why);
  for (const lang of ['zh', 'ja']) { const words = read(`src/lib/i18n-${lang}.js`); ok([...why, ...Object.values(PE.SENT_WORDS)].every((k) => words.includes(`  ${JSON.stringify(k)}: "`)), `each sentence has its ${lang} words`); }
  ok(/r\.code === 'end_moved'/.test(src) && /tr\(r\.i18n\.key, r\.i18n\.params \|\| \{\}\)/.test(src), 'a refusal is said in the reader\'s language, and a moved number has the list read again');
});

report();
