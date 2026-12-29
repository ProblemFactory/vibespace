#!/usr/bin/env node
// AN END PRESSED ON A PAGE, THE PART THAT NEEDS NO PROCESS (row B-55ac, 主开发 r16325, lane bl-tests-a).
//
// scripts/test-page-named-ends.mjs ends real stand-ins, and it is a slow suite: a lane's quick gate never ran it, so a press that left its
// start at home, or a sentence without its words, was seen at the release alone. What can be judged without a process stands here:
//   § 1  the page            the one Terminate call, the two Kills, which list is read again, the words in both languages
//   § 2  a paired machine    the answer is a whole line; a moved number and an old row have the list read again; an agent too old to say a
//                            start is said as that, with its update's door
//   § 3  where a start comes from   the lock's margin; a hub with no process folder reads one listing for every lock that states none
//   § 4  a lock whose number another process has now   no running conversation (主开发 r16353): the one reader of a paired machine's list
//   § 5  a new conversation beside an ended one   never listed under its name (主开发 r16379): this machine's list and a paired machine's
// NO PROCESS IS STARTED AND NONE IS SIGNALLED: the paired machine is only words, and the two locks name this suite and its parent.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ROOT = scratchDir('page-named-ends-pins'), HOME = path.join(ROOT, 'home'), LOCKS = path.join(HOME, '.claude', 'sessions');
fs.mkdirSync(LOCKS, { recursive: true });
process.env.HOME = HOME;   // before any product module is loaded: the listing of § 3 reads THIS home only
const M = mutantCopies('page-named-ends-pins', REPO), PAGE_END = 'src/server/page-end.js', HOSTS = 'src/hosts.js', STORE = 'src/session-store.js';
const PE = require(`../${PAGE_END}`), PI = require('../src/proc-identity.js'), DF = require('../src/discovery-facts.js');
const section = async (name, fn) => { console.log(`— ${name}`); try { await fn(); } catch (e) { ok(false, `${name}: the section stopped — ${(e && e.message) || e}`, String((e && e.stack) || '').split('\n').slice(1, 3).join(' ')); } };

await section('§ 1 the page', async () => {
  const src = read('src/lib/session-lifecycle.js'), from = src.indexOf('  async killPid('), to = src.indexOf('\n  },\n', from);
  ok(from > 0 && to > from, 'the page\'s one Terminate call is found');
  const pageOf = (text) => async (answer, args) => {
    const log = { sent: null, toasts: [], doors: [], reads: [] };
    const page = new Function('fetch', 'showToast', 't', 'i18nParams', 'agentUpdateAction', `return ({\n${text}\n  } });`)(
      async (url, o) => { log.sent = { url, body: JSON.parse(o.body) }; return { ok: !answer.error, json: async () => answer }; },
      (m, o) => { log.toasts.push([m, (o && o.type) || '']); if (o && o.action) log.doors.push(o.action); }, (k, p) => `«${k.replace(/\{(\w+)\}/g, (_, x) => p[x])}»`, (i) => i.params || {}, (ref) => ['update', ref]);
    page.sidebar = { _loadRemoteHost: (h, o) => log.reads.push([h, o]), _retryRebuild: () => log.reads.push(['here, anew']), refresh: () => log.reads.push(['here, as kept']) };
    await page.killPid(...args); return log;
  };
  const text = src.slice(from, to), run = pageOf(text);
  const sent = await run({ success: true, gone: false }, [41, 'h1', 'l77']), bare = await run({ success: true, gone: true }, [41, undefined, undefined]);
  ok(sent.sent.url === '/api/kill-pid' && sent.sent.body.pid === 41 && sent.sent.body.start === 'l77' && sent.sent.body.host === 'h1' && sent.toasts[0][0] === '«Terminated»', 'the press carries number, start and machine', sent);
  ok('start' in bare.sent.body && bare.sent.body.start === null && bare.toasts[0][0] === '«It had already ended»', 'a row with no start says so (null: never an older page\'s shape); one already gone is said as that', bare);
  const body = (code, o) => PE.endRefusalBody(PE.endRefusal(code, o)), far = { pid: 41, machine: 'far-one' };
  const m1 = await run(body('end_moved'), [41, undefined, 'l77']), m2 = await run(body('end_moved'), [41, 'h1', 'l77']), u1 = await run(body('end_unread', far), [41, 'h1', 'l77']);
  ok(m1.toasts[0][0] === `«${PE.WORDS.end_moved}»` && m1.toasts[0][1] === 'error' && JSON.stringify(m1.reads) === '[["here, anew"]]' && JSON.stringify(m2.reads) === '[["h1",{"fresh":true}]]', 'a moved number: said in the reader\'s language, and that machine\'s list is read anew, never the one the hub keeps for some seconds', { m1, m2 });
  ok(/^«No stop was sent to «pid 41» on far-one/.test(u1.toasts[0][0]) && u1.reads.length === 0 && u1.doors.length === 0, 'an unread start on a paired machine: its sentence with its values', u1);
  const n1 = await run(body('end_no_start', far), [41, 'h1', null]), n2 = await run(body('end_no_start', { ...far, agentOld: true }), [41, 'h1', null]), n3 = await run(body('end_no_start'), [41, undefined, null]);
  ok(/on far-one, .*The list is being read again, .*try again then\./.test(n1.toasts[0][0]) && JSON.stringify(n1.reads) === '[["h1",{"fresh":true}]]' && n1.doors.length === 0, 'a paired machine\'s row with no start (one of the list the release before wrote): the list is read again there too, and the person is asked to try again then', n1);
  ok(/the VibeSpace agent on far-one is too old to say when a process started/.test(n2.toasts[0][0]) && JSON.stringify(n2.doors) === '[["update","h1"]]' && n2.reads.length === 0, '…one whose machine\'s agent is too old to say it: said as that, with «Update its agent…» beside it', n2);
  ok(n3.toasts[0][0] === `«${PE.WORDS.end_no_start}»` && n3.reads.length === 0 && n3.doors.length === 0, '…and one of this machine keeps its own sentence', n3);
  const kept = await pageOf(anchored(text, 'this.sidebar?._retryRebuild?.()', 'this.sidebar?.refresh?.()', 'a plain poll'))(body('end_moved'), [41, undefined, 'l77']);
  ok(JSON.stringify(kept.reads) === '[["here, as kept"]]', 'RED (a copy that polls as before): the same old row may be drawn again', kept.reads);
  ok(/async _retryRebuild\(\) \{[^]{0,600}?fetch\('\/api\/sessions\?rebuild=1'/.test(read('src/lib/sidebar.js')) && /const rebuild = req\.query && req\.query\.rebuild === '1';/.test(read('src/routes/sessions.js')), '…that door is the route\'s own «read it anew»');
  // every press of the page: whatever sends one of the two routes a number sends its start beside it
  const sites = [];
  for (const f of fs.readdirSync(path.join(REPO, 'src/lib')).filter((n) => n.endsWith('.js'))) read(`src/lib/${f}`).split('\n').forEach((l, i) => { if (/\/api\/(?:kill-pid|ports\/kill-orphan)'/.test(l)) sites.push({ at: `${f}:${i + 1}`, start: /\bpid(?:: p\.pid)?, start: (?:start|p\.pidStart) \|\| null\b/.test(l) }); });
  ok(sites.length === 3 && sites.every((s) => s.start), 'the page\'s three presses of the two routes each send the start', sites);
  const calls = ['src/lib/session-card.js', 'src/lib/sidebar-workbench.js'].flatMap((f) => [...read(f).matchAll(/\.killPid\(([^)]*)\)/g)].map((m) => m[1]));
  ok(calls.length === 3 && calls.every((a) => a === 's.pid, s.host, s.pidStart'), 'each of the three rows that offer it hands its own start', calls);
  ok(read('src/lib/sidebar-workbench.js').includes('pidStart: s.pidStart || undefined,') && read('src/lib/sidebar.js').includes(":${s.pidStart || ''}${liveFactsDigestPart(s)}"), 'a paired machine\'s row keeps the field, and a row whose process changed is drawn again');
  const route = read(PAGE_END);   // orphanRoute, which server.js mounts (scripts/test-process-table-pins.mjs drives it)
  ok(route.includes('res.json(portForwards.killOrphan(b.pid, b.start));') && !/killOrphan\([^)]*\bpid\)/.test(route), 'the route of the listener\'s Kill hands the number and the start');
  for (const lang of ['zh', 'ja']) { const words = read(`src/lib/i18n-${lang}.js`); ok([...Object.values(PE.WORDS), ...PE.FAR_WORDS, 'It had already ended'].every((k) => words.includes(`  ${JSON.stringify(k)}: "`)), `each sentence has its ${lang} words`); }
});

await section('§ 2 a paired machine', async () => {
  // one manager with a machine that is only words: `answer` is what its shell prints, `listed` what its agent's snapshot holds
  let answer = '', caps = [], locks = [], asked = [];
  const agent = { async runCmd(cmd, args) { asked.push(args[1]); return { stdout: answer }; }, connect: async () => ({ info: { capabilities: caps } }),
    discoveryClaims: async () => ({ sessions: locks.map((l) => ({ sessionId: l.sessionId, cwd: l.cwd, status: 'remote-running', host: 'h1', pid: l.pid, pidStart: l.startTok })) }), discoverySnapshot: async () => ({ locks, jsonls: [] }) };
  const managed = (Mod, name) => {
    const hm = new Mod.HostManager({ dataDir: fs.mkdirSync(path.join(ROOT, name), { recursive: true }) }); hm.anew = 0;
    hm._state.hosts = [{ id: 'h1', name: 'far-one', transport: 'dial', host: 'x', user: 'u' }];
    hm.deviceBounded = async () => agent;
    const was = hm.invalidateDiscovery.bind(hm); hm.invalidateDiscovery = (id) => { hm.anew++; return was(id); };
    return hm;
  };
  const press = async (hm, out, start = 'l77', pid = 41) => { answer = out; asked = []; hm.anew = 0; try { return { ...(await hm.killRemotePid('h1', pid, { start, by: 'user' })), anew: hm.anew, asked: asked.length }; } catch (e) { return { threw: e.message, code: e.code, agentOld: e.agentOld, machine: e.i18n?.params?.machine, anew: hm.anew, asked: asked.length }; } };
  const { killPidShell } = require(`../${HOSTS}`), hm = managed(require(`../${HOSTS}`), 'hm'), BANNER = 'VS_OK is what we say here: all is VS_GONE home\n';
  const said = [
    ['the end was sent', `${BANNER}VS_OK\n`, (r) => r.success === true && r.gone === false && r.anew === 1],
    ['it had ended already', 'VS_OK\nVS_GONE\n', (r) => r.success === true && r.gone === true && r.anew === 1],
    ['the number is another process\'s now', `${BANNER}VS_MOVED\r\n`, (r) => r.code === 'end_moved' && r.anew === 1],
    ['its start could not be read there', `${BANNER}VS_UNPROVEN\n`, (r) => r.code === 'end_unread' && r.machine === 'far-one' && /on far-one: its start could not be read/.test(r.threw) && r.anew === 0],
    ['no command line could be read there', 'VS_UNKNOWN\n', (r) => /could not be read there — nothing was terminated/.test(r.threw) && r.anew === 0],
    ['another program', `${BANNER}VS_NOTAGENT\n`, (r) => /not a claude\/codex process/.test(r.threw) && r.anew === 0],
    ['a banner, and no answer', BANNER, (r) => /^kill failed: /.test(r.threw) && r.anew === 0],
  ];
  const run = async (m) => { const out = []; for (const [name, text, right] of said) { const r = await press(m, text); out.push([name, right(r) && r.asked === 1, r]); } return out; };
  const now = await run(hm);
  ok(killPidShell(41, 'l1').startsWith('echo\n'), 'the script prints an empty line ahead of its word: a login text with no newline at its end stays on a line of its own');
  ok(now.every(([, right]) => right), `the machine's answer is a whole line, the last of them, and a moved number has its list read anew (${said.length} answers)`, now.filter(([, right]) => !right));
  const loose = M.write(PAGE_END, anchored(read(PAGE_END), "String(out || '').split('\\n').map((l) => l.trim()).filter((l) => may.includes(l)).pop() || null;", "may.find((w) => String(out || '').includes(w)) || null;", 'anywhere'), 'anywhere');
  const wasOf = await run(managed(M.load(HOSTS, anchored(read(HOSTS), "require('./server/page-end.js')", `require(${JSON.stringify(loose)})`, 'that copy'), 'anywhere'), 'hm-loose'));
  ok(wasOf[2][1] === false && wasOf[2][2].success === true && wasOf[6][2].success === true, 'RED (a copy that looks for the words anywhere, as released): a banner tells the person that it was ended', wasOf.map(([name, right]) => [name, right]));
  const none = []; for (const n of [0, 1, -1, -41, 1.5]) none.push([n, await press(hm, 'VS_OK\n', 'l77', n)]);
  ok(none.every(([, r]) => r.threw === 'bad pid' && r.asked === 0), 'a number that names no process, or a group of them, is refused before anything is sent', none);

  // A ROW WITH NO START. Right after the hub's own update the list kept on disk is drawn, which the release before wrote
  const old = await press(hm, 'VS_OK\n', null);
  ok(old.code === 'end_no_start' && !old.agentOld && old.anew === 1 && old.asked === 0 && /when this process started on far-one.*The list is being read again/.test(old.threw), 'a row of a list this hub has not read itself: refused by name, the list is read anew, nothing is sent', old);
  // …an older agent on a Mac, from its list to the press: the lock states no start and neither does its agent
  caps = ['discovery-claims']; locks = [{ pid: 41, sessionId: 'conv-a', cwd: '/w/listed', startedAt: 1766500000000 }, { pid: 42, sessionId: 'conv-b', cwd: '/w/other', startedAt: 1766500000000, procStart: '99' }];
  const rows = await hm.discoverSessions('h1', { ttlMs: 0 }), of = (sid) => rows.find((s) => s.sessionId === sid) || {};
  ok(of('conv-a').pid === 41 && of('conv-a').pidStart === undefined && of('conv-b').pidStart === 'l99', 'an older agent\'s conversations are listed: the start its lock states counts, and one that states none has none', rows);
  const told = await press(hm, 'VS_OK\n', of('conv-a').pidStart || null), other = await press(hm, 'VS_OK\n', null, 42);
  ok(told.code === 'end_no_start' && told.agentOld === true && told.asked === 0 && told.anew === 0 && /agent on far-one is too old/.test(told.threw) && PE.endRefusalBody(PE.endRefusal('end_no_start', { pid: 41, machine: 'far-one', agentOld: true })).agentOld === true, '…its press is refused by name, says the agent is too old and hands the page that agent\'s update; nothing is sent', told);
  ok(other.code === 'end_no_start' && !other.agentOld && other.anew === 1, '…never of a row whose start is known by now: that page\'s list was old, and it is read again', other);
  // the person updates the agent, as told, and presses again: the kept list is still the older agent's
  await hm.discoverSessions('h1', { ttlMs: 0 }); caps = ['discovery-claims', 'discovery-pid-start'];
  const since = await press(hm, 'VS_OK\n', null);
  ok(since.code === 'end_no_start' && !since.agentOld && since.anew === 1 && since.asked === 0 && /The list is being read again/.test(since.threw), '…and once that agent is updated it is no longer called too old: the list is read again', since);
  const held = M.load(HOSTS, anchored(read(HOSTS), "return !(Array.isArray(caps) && caps.includes('discovery-pid-start')); }", 'return true; }', 'the list alone'), 'list-alone'), hm2 = managed(held, 'hm-held');
  caps = ['discovery-claims']; locks = [{ pid: 41, sessionId: 'conv-a', cwd: '/w/listed', startedAt: 1766500000000 }]; await hm2.discoverSessions('h1', { ttlMs: 0 }); caps = ['discovery-claims', 'discovery-pid-start'];
  const still = await press(hm2, 'VS_OK\n', null);
  ok(still.agentOld === true && still.anew === 0, 'RED (a copy that asks its kept list alone): the updated agent is still called too old, at every press', still);
  // …and while that update is being put on it, its connection answers only when it is done, in minutes: the question has one bound, over the whole of it
  const inUpdate = async (Mod, name) => { const m = managed(Mod, name); caps = ['discovery-claims']; await m.discoverSessions('h1', { ttlMs: 0 }); m.deviceBounded = async () => ({ connect: () => new Promise(() => { }) }); return Promise.race([m._startUntold('h1', 41, { ms: 40 }), new Promise((done) => setTimeout(done, 600, 'still waiting'))]); };
  const unbound = M.load(HOSTS, anchored(read(HOSTS), 'await Promise.race([asked, new Promise((done) => setTimeout(done, ms).unref())])', 'await asked', 'no bound'), 'no-bound');
  const bound = await inUpdate(require(`../${HOSTS}`), 'hm-update'), waits = await inUpdate(unbound, 'hm-unbound');
  ok(bound === true, 'an agent whose update is still running: the press is answered, by what its list said', bound);
  ok(waits === 'still waiting', 'RED (a copy with a bound on the connection\'s handle alone): the press waits as long as the update does, without a word', waits);
  caps = ['discovery-claims', 'discovery-pid-start']; locks = [{ pid: 41, sessionId: 'conv-a', cwd: '/w/listed', startTok: undefined }];
  await hm.discoverSessions('h1', { ttlMs: 0 });
  const unread = await press(hm, 'VS_OK\n', null);
  ok(unread.code === 'end_no_start' && !unread.agentOld, '…nor of an agent that says starts and could not read this one', unread);
});

await section('§ 3 where a start comes from', async () => {
  // an end this machine refuses at its first verdict is a line of the journal, by code and number: the page's toast alone held it. The
  // verdict is this suite's, so no process is asked about and none is signalled
  const JOURNAL = "    if (verdict !== 'gone' && verdict !== 'zombie') console.warn(`[page-end] ${codeOf(verdict)}: pid ${asked.pid} not signalled`);";
  const refusedBy = (end) => { const lines = [], codes = [], judge = PI.judge, warn = console.warn; console.warn = (l) => lines.push(String(l));
    try { for (const verdict of ['pid-recycled', 'unknown', 'gone', 'zombie']) { PI.judge = () => ({ verdict, cur: null }); try { codes.push(end.endShown({ pid: 41, start: 'l1' }).gone); } catch (e) { codes.push(e.code); } } } finally { PI.judge = judge; console.warn = warn; } return { lines, codes }; };
  const said = refusedBy(PE), mute = refusedBy(M.load(PAGE_END, anchored(read(PAGE_END), JOURNAL, '', 'no line'), 'no-line'));
  ok(JSON.stringify(said) === JSON.stringify({ lines: ['[page-end] end_moved: pid 41 not signalled', '[page-end] end_unread: pid 41 not signalled'], codes: ['end_moved', 'end_unread', true, true] }), 'an end refused here at the first verdict is a line of the journal, by code and number; one already gone is no refusal and none', said);
  ok(mute.lines.length === 0 && mute.codes.join() === said.codes.join(), 'RED (a copy without that line): the refusal stands and nothing is written', mute);

  // a lock that states none (a Mac's): the start read now is that of whatever holds the number now, so one born after the lock was written
  // did not write it. The margin is ps's whole seconds
  const T = 'uTue Dec 15 23:01:05 2026', born = Date.parse('Tue Dec 15 23:01:05 2026 UTC'), at = (ms, more = {}) => DF.lockStart({ pid: 41, startedAt: born - ms, startTok: T, ...more });
  ok(at(0) === T && at(4000) === T && at(5000) === T && at(6000) === null && at(3600e3) === null && at(-60000) === T, 'the lock\'s margin: a start up to five seconds later than the lock is its own, a later one is another process\'s', [at(0), at(5000), at(6000)]);
  ok(at(6000, { procStart: '77' }) === 'l77' && at(0, { procStart: 77 }) === 'l77', 'a lock that states its start is asked nothing else');
  const FT = 'Tue Dec 15 23:01:05 2026', fifth = { startedAt: Date.parse('Sat Dec 5 23:01:05 2026 UTC') - 60000, startTok: 'uSat Dec 5 23:01:05 2026' };
  ok(at(60000, { procStartFt: FT }) === T && DF.lockStart({ pid: 41, ...fifth, procStartFt: 'Sat Dec  5 23:01:05 2026' }) === fifth.startTok, 'a Mac\'s lock that carries that very text of its own birth: the process is its own, whatever the lock\'s time says (ps pads a day of one digit)', [at(60000, { procStartFt: FT }), at(60000)]);
  ok(at(60000, { procStartFt: 'Tue Dec 15 15:01:05 2026' }) === null && at(60000, { procStartFt: 7 }) === null && at(0, { procStartFt: 'another form' }) === T, '…a text in another zone or form is no word on it: the margin alone', at(60000, { procStartFt: 'Tue Dec 15 15:01:05 2026' }));
  ok(at(0, { startTok: 'l1; true' }) === null && at(0, { startTok: 'pTue Dec 15 23:01:05 2026' }) === null && at(0, { startTok: undefined }) === null && DF.lockStart({ pid: 41, startedAt: born }, new Map([[41, T], [42, 'l9']])) === T, 'a start of another form is none; one the listing read for that number counts');
  const wide = M.load('src/discovery-facts.js', anchored(read('src/discovery-facts.js'), 'Number(lock.startedAt) + 5000;', 'Infinity;', 'no margin'), 'no-margin');
  ok(wide.lockStart({ pid: 41, startedAt: born - 3600e3, startTok: T }) === T, 'RED (a copy with no margin): an hour-old lock takes the start of the process that has its number now');

  // A HUB WITH NO PROCESS FOLDER (a Mac): one listing for every lock that states no start, never a program a lock. The two locks name this
  // suite and its parent, which live; the kind is not asked (a program there), and the listing is this suite's
  const lock = (pid, sid, more) => fs.writeFileSync(path.join(LOCKS, `${pid}.json`), JSON.stringify({ pid, sessionId: sid, cwd: '/w/listed', startedAt: born, ...more }));
  lock(process.pid, 'conv-own', {}); lock(process.ppid, 'conv-late', { startedAt: born - 3600e3 });
  const noFolder = (text, tag) => M.load(STORE, anchored(anchored(text, 'const { isCliProcess, hasProcfs, readPpid, readChildPids } = require(\'./cli-identity.js\');', 'const { isCliProcess, readPpid, readChildPids } = require(\'./cli-identity.js\'), hasProcfs = () => false;', `${tag}: no process folder`), '!(await isLockClaude(data))', 'false', `${tag}: the kind is not asked`), tag);
  const listing = PI.processListing, list = async (Mod) => {
    let asks = 0; PI.processListing = async () => { asks++; return new Map([process.pid, process.ppid].map((p) => [p, { stat: 'S', lstart: 'Tue Dec 15  23:01:05 2026' }])); };
    try { Mod.useTmuxReader(async () => ''); const rows = await Mod.discoverClaudeSessions({ activeSessions: new Map(), webuiPids: new Set() }), of = (sid) => rows.find((s) => s.sessionId === sid) || {}; return { asks, own: of('conv-own'), late: of('conv-late') }; } finally { PI.processListing = listing; }
  };
  const mac = await list(noFolder(read(STORE), 'no-folder'));
  ok(mac.own.pid === process.pid && mac.own.pidStart === T && mac.asks === 1, 'a hub with no process folder: a lock that states no start gets it from the listing, asked once for both', mac);
  ok(mac.late.pid === process.ppid && mac.late.pidStart === undefined, '…and a lock an hour older than the process that has its number now gets none', mac.late);
  const gone = await list(noFolder(anchored(read(STORE), 'if (!devSnap && !hasProcfs() && probed.some((h) => h && !h.pidStart)) {', 'if (false) {', 'no listing'), 'no-listing'));
  ok(gone.own.pid === process.pid && gone.own.pidStart === undefined && gone.asks === 0, 'RED (a copy without that listing): no row there has a start, and every Terminate on such a hub would be refused', gone);
});

await section('§ 4 a lock whose number another process has now', async () => {
  // a CLI that was killed, or whose machine restarted, leaves its lock; its number goes to another program, and the listing over ssh finds
  // somebody alive under it. Two conversations in one folder: `dead` under test, and one that runs beside it
  const U = 'uTue Dec 15 23:01:05 2026', born = Date.parse('Tue Dec 15 23:01:05 2026 UTC'), { claimJsonls } = require(`../${STORE}`);
  const lock = (o) => `LOCK ${JSON.stringify({ cwd: '/w/listed', startedAt: born, ...o })}`, file = (sid) => `J ${born / 1000} 900 /home/u/.claude/projects/-w-listed/${sid}.jsonl`;
  const list = (Mod, more, now, os = 'Darwin') => {
    const rows = Mod.interpretDiscoveryLines([...(os ? [`OS ${os}`] : []), lock({ pid: 41, sessionId: 'dead', ...more }), ...(now ? [`LT 41 ${now}`] : []), lock({ pid: 42, sessionId: 'beside', procStart: '78' }), 'LT 42 l78', file('dead'), file('beside'), ''].join('\n'), { hostId: 'h1', hostName: 'far-one', claimJsonls });
    const of = (sid) => rows.filter((s) => s.sessionId === sid).map((s) => `${s.status} ${s.pid || '-'} ${s.pidStart || '-'}`).join(' and ');
    return `${of('dead')} | ${of('beside')}`;
  };
  const own = { procStart: '77' }, old = { startedAt: born - 6000 }, BESIDE = ' | remote-running 42 l78', ENDED = `remote-stopped - -${BESIDE}`;
  const want = [
    ['the start it states is the one read there now: it runs', own, 'l77', `remote-running 41 l77${BESIDE}`],
    ['another start: another process, the conversation has ended', own, 'l99', ENDED],
    ['the start it states, on a machine whose clock was set forward an hour since: ticks are compared with ticks, it runs', { ...own, startedAt: born - 3600e3 }, 'l77', `remote-running 41 l77${BESIDE}`],
    ['a start nobody could read proves nothing: it stays', own, null, `remote-running 41 l77${BESIDE}`],
    ['a line of another form is no start', own, 'l99; true', `remote-running 41 l77${BESIDE}`],
    ['no start stated, ticks read: nothing to compare, it stays', {}, 'l99', `remote-running 41 l99${BESIDE}`],
    ['no start stated (a Mac\'s), a process as old as the lock: it runs', {}, U, `remote-running 41 ${U}${BESIDE}`],
    ['…a process born more than five seconds after the lock: another one', old, U, ENDED],
    ['a start stated, ps\'s text read: the same rule by the lock\'s time', { ...own, ...old }, U, ENDED],
    ['a lock whose time is none proves nothing: it stays, its row with no start', { startedAt: null }, U, `remote-running 41 -${BESIDE}`],
    ['…nor one in seconds', { startedAt: born / 1000 }, U, `remote-running 41 -${BESIDE}`],
    ['…nor one that has no such field', { startedAt: undefined }, U, `remote-running 41 ${U}${BESIDE}`],
    ['the agent\'s own word beside the lock counts as that line does', { ...own, startTok: 'l99' }, null, ENDED],
    ['a Mac\'s lock that carries the very text of that birth: its own process, the clock was set back at its start: it runs', { startedAt: born - 60000, procStartFt: U.slice(1) }, U, `remote-running 41 ${U}${BESIDE}`],
    ['…one that carries another birth\'s text: another process', { ...old, procStartFt: 'Tue Dec 15 22:00:00 2026' }, U, ENDED],
    ['a system that is no Mac and has no process folder may add its boot\'s time at each reading: the text proves nothing, it stays', old, U, `remote-running 41 -${BESIDE}`, 'FreeBSD'],
    ['…nor does it where the machine does not say what it is (an older agent)', { ...own, ...old }, U, `remote-running 41 l77${BESIDE}`, null],
  ];
  const got = want.map(([what, more, now, said, os]) => [what, list(DF, more, now, os), said]);
  for (const [what, is, said] of got) ok(is === said, `a paired machine's list: ${what}`, is);
  const FACTS = 'src/discovery-facts.js', byNumber = M.load(FACTS, anchored(read(FACTS), 'return !!own && now !== own;', 'return false;', 'the number alone'), 'the-number-alone');
  ok(list(byNumber, own, 'l99') === `remote-running 41 l77${BESIDE}`, 'RED (a copy that does not compare the two ticks): the conversation that has ended is listed as running, at every reading', list(byNumber, own, 'l99'));
  const seconds = M.load(FACTS, anchored(read(FACTS), 'mac && Number(lock.startedAt) >= 1e12 && bornAfterLock(lock, now)', 'mac && bornAfterLock(lock, now)', 'any time'), 'any-time');
  ok(list(seconds, { startedAt: born / 1000 }, U) === ENDED, 'RED (a copy that takes any time): a lock that tells its time in seconds loses its living conversation', list(seconds, { startedAt: born / 1000 }, U));
  const system = M.load(FACTS, anchored(read(FACTS), 'return mac && Number(', 'return Number(', 'any system'), 'any-system');
  ok(list(system, old, U, 'FreeBSD') === ENDED, 'RED (a copy that reads ps\'s text on any system): a step of that machine\'s clock would end a living conversation', list(system, old, U, 'FreeBSD'));
  const wordless = M.load(FACTS, anchored(read(FACTS), 'lockOwnText(lock) !== now.slice(1) && ', '', 'no word of its own'), 'no-word-of-its-own'), back = { startedAt: born - 60000, procStartFt: U.slice(1) };
  ok(list(wordless, back, U) === ENDED, 'RED (a copy that does not ask the lock\'s own text first): a clock set back at its start loses a living conversation', list(wordless, back, U));
  // an agent's snapshot says which system it is, and the hub's lines carry it: the same rule on both roads
  const viaAgent = (platform) => DF.interpretDiscoveryLines(DF.synthesizeDiscoveryLines({ platform, locks: [{ pid: 41, sessionId: 'dead', cwd: '/w/listed', ...old, startTok: U }], jsonls: [{ projDir: '-w-listed', file: 'dead.jsonl', mtimeMs: born, size: 900 }] }), { hostId: 'h1', hostName: 'far-one', claimJsonls }).map((s) => `${s.status} ${s.pid || '-'}`).join(' and ');
  ok(viaAgent('darwin') === 'remote-stopped -' && viaAgent('freebsd') === 'remote-running 41' && viaAgent(undefined) === 'remote-running 41', 'by an agent\'s snapshot: a Mac\'s proves it, another system\'s and an older agent\'s do not', ['darwin', 'freebsd', undefined].map(viaAgent));
  const AGENT = read('src/agentd/agentd.js');
  ok(/\n  return \{ platform: process\.platform, locks, jsonls: top,/.test(AGENT) && AGENT.split("mux.control({ op: 'discovery-result', id: msg.id, platform: snap.platform, locks: snap.locks,").length === 2 && read(HOSTS).split('\n      echo "OS $(uname -s 2>/dev/null)"\n').length === 2, '…and both roads say it: the agent\'s snapshot, whose reply on the wire hands it on, and one line of the ssh listing');
  // more folders, each with the dead conversation's transcript alone: a new conversation there has written nothing yet; the dead one was
  // resumed and keeps its id; and one resumed under a new id, as an older CLI does: the file keeps its name, its tail names who writes it
  const folder = (Mod, tail, ...locks) => Mod.interpretDiscoveryLines([...locks, file('dead'), ...(tail === null ? [] : [`T /home/u/.claude/projects/-w-listed/dead.jsonl\tdead,${tail}`]), ''].join('\n'), { hostId: 'h1', hostName: 'far-one', claimJsonls }).map((s) => `${s.sessionId} ${s.status} ${s.pid || '-'} ${s.pidStart || '-'}`).sort().join(' and ');
  const left = [lock({ pid: 41, sessionId: 'dead', ...own }), 'LT 41 l99'], fresh = lock({ pid: 43, sessionId: 'fresh', procStart: '79' }), resumed = lock({ pid: 43, sessionId: 'dead', procStart: '79' }), next = lock({ pid: 43, sessionId: 'next', procStart: '79' });
  const beside = folder(DF, '', ...left, fresh), again = folder(DF, '', ...left, resumed), renamed = folder(DF, 'next,', ...left, next);
  ok(beside === 'dead remote-stopped - - and fresh remote-running 43 l79', 'a new conversation with no transcript yet is listed as itself, never under the dead one\'s name', beside);
  ok(again === 'dead remote-running 43 l79', 'the dead conversation resumed: one row, running, with the number and start of the process that runs it', again);
  ok(renamed === 'dead remote-running 43 l79', '…resumed under a new id: that file is being written, so it is no stopped conversation to resume a second time', renamed);
  // a machine lists its 200 newest transcripts and reads the tail of 60: the dead one's may have none
  const unread = folder(DF, null, ...left, fresh), unreadAgain = folder(DF, null, ...left, resumed);
  ok(unread === beside && unreadAgain === again, 'the same two where that transcript\'s tail was not read: its name says whose it is', { unread, unreadAgain });
  // …while a tail that was read and names nobody (one very large record at the end) says nothing by its file's name: an older CLI's resume
  // under a new id may be writing it, and a file that is written is no stopped conversation
  const blank = (Mod) => Mod.interpretDiscoveryLines([...left, next, file('dead'), 'T /home/u/.claude/projects/-w-listed/dead.jsonl\t', ''].join('\n'), { hostId: 'h1', hostName: 'far-one', claimJsonls }).map((s) => `${s.sessionId} ${s.status} ${s.pid || '-'}`).sort().join(' and ');
  const always = M.load(FACTS, anchored(read(FACTS), 'deadIds.has(j.id) && !tailRead.has(j.path) ?', 'deadIds.has(j.id) ?', 'its name always'), 'its-name-always');
  ok(blank(DF) === 'dead remote-running 43' && blank(always) === 'dead remote-stopped - and next remote-running 43', 'a tail that was read and names nobody leaves the file to the one living lock there; RED (a copy that takes the name then too): a file being written stands as stopped', { is: blank(DF), always: blank(always) });
  const nameless = M.load(FACTS, anchored(read(FACTS), '(deadIds.has(j.id) && !tailRead.has(j.path) ? [j.id] : null)', 'null', 'its name unasked'), 'its-name-unasked');
  ok(folder(nameless, null, ...left, fresh) === 'dead remote-running 43 l79', 'RED (a copy that does not ask its name): the match by time hands that transcript to the new conversation, and a Terminate on the old name would end the new one', folder(nameless, null, ...left, fresh));
  const forgets = M.load(FACTS, anchored(read(FACTS), 'for (const lock of locks) dirGroup', 'for (const lock of locks.filter((l) => !dead.has(l))) dirGroup', 'left out'), 'left-out');
  const nobody = lock({ pid: 43, procStart: '79' });   // an old CLI's lock, which states no id: beside one transcript alone it is given that one unread
  ok(folder(DF, '', ...left, nobody) === 'dead remote-stopped - -' && folder(forgets, '', ...left, nobody) === 'dead remote-running 43 l79', 'beside a lock that states no id the dead one counts: the tail is read, and the ended conversation stays stopped; RED (a copy that leaves the dead lock out of the match): the other process stands under its name', { is: folder(DF, '', ...left, nobody), forgets: folder(forgets, '', ...left, nobody) });
  const takes = M.load(FACTS, anchored(read(FACTS), 'dead.has(l) ? null : l.sessionId || null', 'l.sessionId || null', 'takes its own'), 'takes-its-own');
  ok(folder(takes, 'next,', ...left, next) === 'dead remote-running 41 l77 and next remote-running 43 l79', 'RED (a copy whose dead lock takes its own transcript): the dead number runs again, and the file\'s writer stands beside it under another name', folder(takes, 'next,', ...left, next));
  // and the ssh road asks: the listing's script reads the start of EVERY live lock's process, one that states its own included
  const HS = read(HOSTS), at = HS.indexOf('kill -0 "$pid" 2>/dev/null && ! vs_ended "$pid" && { echo "LOCK $(cat "$f")"'), line = HS.slice(at, HS.indexOf('\n', at));
  ok(at > 0 && /; vs_st=\$\(vs_start_tok "\$pid"\); \[ -n "\$vs_st" \] && echo "LT \$pid \$vs_st"; \}$/.test(line) && !/procStart/.test(line), 'the ssh listing reads that start for every live lock, one that states its own included', line.slice(-160));
});

await section('§ 5 a new conversation beside an ended one', async () => {
  // one folder, one transcript, `was`, whose conversation ended and took its lock with it; and one living lock, `next`. This suite's own
  // process stands for the CLI (its kind is not asked). The transcript's tail says who wrote it last
  const own = PI.startToken(process.pid), DIR = path.join(HOME, '.claude', 'projects', '-w-next'), lock = (sid) => ({ pid: process.pid, sessionId: sid, cwd: '/w/next', startedAt: Date.now(), procStart: own.slice(1) });
  fs.mkdirSync(DIR, { recursive: true });
  const said = (rows, stopped) => rows.filter((s) => s.sessionId === 'was' || s.sessionId === 'next').map((s) => `${s.sessionId} ${s.status === stopped ? 'stopped' : 'runs'} ${s.pid || '-'} ${s.pidStart || '-'}`).sort().join(' and ');
  const lists = async (Store, sid, tail) => {
    fs.writeFileSync(path.join(DIR, 'was.jsonl'), tail.map((id) => JSON.stringify({ type: 'user', sessionId: id, cwd: '/w/next', message: { role: 'user', content: 'a question' } }) + '\n').join(''));
    fs.writeFileSync(path.join(LOCKS, `${process.pid}.json`), JSON.stringify(lock(sid)));
    Store.useTmuxReader(async () => '');
    const here = said(await Store.discoverClaudeSessions({ activeSessions: new Map(), webuiPids: new Set() }), 'stopped'), F = '/home/u/.claude/projects/-w-next/was.jsonl';
    const far = said(DF.interpretDiscoveryLines([`LOCK ${JSON.stringify(lock(sid))}`, `LT ${process.pid} ${own}`, `J ${Date.now() / 1000} 900 ${F}`, `T ${F}\t${tail.map((id) => id + ',').join('')}`, ''].join('\n'), { hostId: 'h1', hostName: 'far-one', claimJsonls: Store.claimJsonls }), 'remote-stopped');
    return here === far ? here : `here ${here}; far ${far}`;
  };
  const store = (text, tag) => M.load(STORE, anchored(text, '!(await isLockClaude(data))', 'false', `${tag}: the kind is not asked`), tag), S = store(read(STORE), 'kind-not-asked'), R = `runs ${process.pid} ${own}`;
  const fresh = await lists(S, 'next', ['was']), resumed = await lists(S, 'next', ['was', 'next']), again = await lists(S, 'was', ['was']), empty = await lists(S, 'next', []);
  ok(/^l\d+$/.test(own) && fresh === `next ${R} and was stopped - -`, 'a new conversation that has written nothing yet is listed as itself; the ended one stays stopped, with no number to end', fresh);
  ok(resumed === `was ${R}` && again === `was ${R}`, 'the ended one resumed, under its own id or under a new one the tail names: one row, running', { resumed, again });
  ok(empty === `was ${R}`, 'a transcript that names nobody yet goes to the one lock there, as before', empty);
  // a paired machine lists its 200 newest transcripts and reads the tail of 60: one past them was read by nobody (it has no T line). What
  // was last written before the lock's program began is not the file it writes
  const P = '/home/u/.claude/projects', J = (dir, sid, at) => `J ${at / 1000} 900 ${P}/${dir}/${sid}.jsonl`, far = (at, tails = [], Store = S) => said(DF.interpretDiscoveryLines([`LOCK ${JSON.stringify(lock('next'))}`, `LT ${process.pid} ${own}`, J('-w-next', 'was', at), J('-w-next', 'older', at - 1000), J('-w-other', 'newer', Date.now()), ...tails, ''].join('\n'), { hostId: 'h1', hostName: 'far-one', claimJsonls: Store.claimJsonls }), 'remote-stopped');
  const other = [`T ${P}/-w-other/newer.jsonl\tnewer,`], hour = Date.now() - 3600e3, past = far(hour, other), none = far(hour), since = far(Date.now() + 2000, other);
  ok(past === `next ${R} and was stopped - -` && none === past, 'a paired machine\'s transcript nobody read, older than the new conversation\'s program: that one is listed as itself (so by an older agent, which reads no tail at all)', { past, none });
  ok(since === `was ${R}`, '…one written since that program began may be its own: by time, as before', since);
  const pair = store(anchored(read(STORE), 'jsonls.length === 1 && !unmatched[0].sessionId) {', 'jsonls.length === 1) {', 'one lock, one file'), 'one-lock-one-file'), taken = await lists(pair, 'next', ['was']);
  ok(taken === `was ${R}`, 'RED (a copy that takes one lock and one file for a pair): both lists show the ended conversation running, with the number of the new one\'s process', taken);
  const byTime = far(hour, other, store(anchored(read(STORE), 'findIndex(j => !writtenBefore(j, lock))', 'findIndex(() => true)', 'by time alone'), 'by-time-alone'));
  ok(byTime === `was ${R}`, 'RED (a copy that goes by time alone): the same on a paired machine, past its sixty newest', byTime);
});

report();
