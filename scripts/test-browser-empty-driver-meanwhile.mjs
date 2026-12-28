#!/usr/bin/env node
// test-browser-empty-driver-meanwhile.mjs — WHAT COMES BETWEEN, where a browser is being closed or its driver was seen empty (row B-a756, 主开发 r18648; lane bl-fleet; the third part beside
// test-browser-empty-driver and -whose). The stand-in driver and the hub over it: scripts/lib/empty-driver-world.mjs, with what was seen and what is proven.
//   ⑪ right behind the agent's own close: its `resume`, a person's press on a tab, the view's follow of a tab, an answer to a question of that browser: none reaches the driver that is ending
//   ⑫ THE LAST LOOK, right before the signal: a browser that another command brings up behind a driver that was seen empty is ended by nobody, on both roads; a person's press ends such a driver at once
//   ⑬ what could not be read is no «none»: a process table that gives no answer, a number that is no driver's, a driver of another conversation
//   ⑭ the second of two commands; a Restart behind a Stop; one error of two that waited; a Restart that could not end it; how long the product waits
//   RED beside each, by a changed copy of the line it stands on.
// Run: node scripts/test-browser-empty-driver-meanwhile.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import { spawn } from 'node:child_process';
import { ALL, BORN, EV, F, K, OPEN, SID, WAIT, alive, at, comesUp, copyOf, finish, gate, goesDark, hub, lap, launched, logs, ok, program, reached, runs, send, since, sleep, standing, table } from './lib/empty-driver-world.mjs';

const TABS = [{ url: 'https://example.com/', active: true }], TAB = 'A'.repeat(32);
const LONG = Object.freeze({ ...WAIT, aloneMs: 4000 });   // a driver that is only slow to go is not taken for one that lives on

// ── ⑪ ──
lap('⑪ right behind the agent\'s own close');
/** `act` right behind it, while the browser still ends; `earlier`: tabs of a close before this one wait */
const behind = async (Kmod, tag, act, { keeps = false, earlier = false, before = null } = {}) => {
  const w = hub(Kmod, tag, { keeps, closeWait: LONG }); await w.agent(OPEN); if (keeps) w.store().noteTabs(w.key, TABS); if (earlier) { await w.agent(['close']); await w.agent(['snapshot']); }
  const waits = keeps ? (((w.store().get(w.key) || {}).waiting || {}).tabs || []).length : null; if (before) before(w);
  const end = gate(); at.browserEnds = end.p; const closed = await w.agent(['close']); at.browserEnds = null; const n = EV.length, p = Promise.resolve(act(w)).catch((e) => ({ code: e.code || String(e.message) })); await sleep(150);   // the time a copy that does not wait needs to go wrong: nothing is judged by it
  const early = since(n).length; end.open(); const r = await p, d = w.drv(), out = { formed: closed.ok === true, waits, early, reached: reached(n), status: r.status || null, code: r.code || null, already: r.already, opened: r.restored ? r.restored.opened : null, note: r.waitedNote || null, browser: !!d && !!d.browser }; w.end(); if (keeps) w.store().shutdown(); return out; };
const resume = (w) => w.door('/api/agent/browser/resume', {}), NORESUME = [['const waited = own ? await closeSettled(own.profileId, \'a resume\') : 0, e00', 'const waited = 0, e00']];
const J1 = await behind(K, 'a resume', resume, { keeps: true }), j1 = await behind(copyOf('resume-asks', NORESUME), 'a resume, red', resume, { keeps: true });
ok(J1.formed && J1.waits === 0 && J1.status === 200 && J1.already === false && J1.opened === 1 && J1.early === 0 && !J1.reached.length && J1.browser, 'the agent closes and resumes at once: the resume waits for that close and brings its tab back in a new browser', J1);
ok(/waited \d+ s for the last close/.test(J1.note || ''), 'a wait that is felt is said there too', J1.note); ok(j1.formed && j1.code === 'not_kept', 'RED, not waited for: refused, for «your browser runs with the tabs it has», and it was closed', j1);
const J2 = await behind(K, 'a resume, tabs wait', resume, { keeps: true, earlier: true }), j2 = await behind(copyOf('resume-sends', NORESUME), 'a resume, tabs wait, red', resume, { keeps: true, earlier: true });
ok(J2.formed && J2.waits === 1 && J2.status === 200 && J2.already === false && J2.opened >= 1 && J2.early === 0 && !J2.reached.length, '…and where tabs of an earlier close still wait: nothing is sent to the driver that is ending, and they come back', J2);
ok(j2.formed && j2.waits === 1 && j2.reached.length > 0, 'RED, not waited for: the hub\'s own commands for those tabs reach it', j2);
const press = (w) => w.kk.userTabAct({ target: w.target(), viewerId: 'v1', act: 'switch', targetId: TAB }), follow = (w) => w.kk.agentTabFollow({ target: w.target(), targetId: TAB });
const J3 = await behind(K, 'a press on a tab', press), j3 = await behind(copyOf('press-asks', [["    if (e) await closeSettled(e.profileId, 'a tab press');   // row B-a756\n", '']]), 'a press on a tab, red', press);
ok(J3.formed && J3.code === 'browser_stopped' && J3.early === 0 && !J3.reached.length, 'a person presses a tab of a browser that is being closed: it waits, and is told that the browser does not run', J3); ok(j3.formed && j3.reached.length > 0, 'RED, not waited for: the press reaches the driver that is ending', j3);
const J4 = await behind(K, 'the view\'s follow', follow), j4 = await behind(copyOf('follow-asks', [["      if (eph && !(await askable({ kind: 'ephemeral', ns: bk }))) return", '      if (false) return']]), 'the view\'s follow, red', follow);
ok(J4.formed && J4.code === 'browser_stopped' && J4.early === 0 && !J4.reached.length, 'the live view\'s own follow of the agent\'s tab waits the same', J4); ok(j4.formed && j4.reached.length > 0, 'RED, not held back: it reaches it', j4);
const asks = (w) => w.kk.notePending({ browserKey: w.key, sessionId: SID, confirmation: { id: 'c_1', action: 'click', category: null, target: null, at: Date.now(), expiresAt: Date.now() + 60000, commandId: null } }), denies = (w) => w.kk.answerConfirmation({ browserKey: w.key, id: 'c_1', decision: 'deny', envPairs: w.target().envPairs });
const J5 = await behind(K, 'an answer', denies, { before: asks }), j5 = await behind(copyOf('answer-asks', [["      if (!(await askable({ kind: 'ephemeral', ns: String(browserKey || '') }))) {", '      if (false) {']]), 'an answer, red', denies, { before: asks });
ok(J5.formed && J5.code === 'no_confirmation' && J5.early === 0 && !J5.reached.length, 'a person\'s answer to a question of that browser: nothing is sent, and it is said that the browser was closed', J5); ok(j5.formed && j5.reached.length > 0, 'RED, not held back: it reaches it', j5);

// ── ⑫ ──
lap('⑫ the last look');
/** the process table, and what happens right behind ONE look at it, before whoever looked goes on */
const looked = () => { let then = null; const t = async () => { const rows = await table(); if (then) { const f = then; then = null; await f(); } return rows; }; t.then1 = (f) => { then = f; }; t.done = () => !then; return t; };
const between = async (Kmod, tag) => { const t = looked(), w = hub(Kmod, tag, { daemonTable: t }); await w.agent(OPEN); const d1 = await goesDark(w); let b = null;
  const r = await w.agent(['snapshot'], { between: async () => { t.then1(async () => { b = await comesUp(w); }); } }), out = { formed: t.done() && !!b, empty: r.empty || null, driver: runs(d1), browser: !!b && alive(b), marked: !!w.rec().empty, state: w.rec().state }; const next = await w.agent(['snapshot']); out.next = next.ok === true; out.drivers = launched; w.end(); return out; };
const K1 = await between(K, 'one comes up behind the look'), k1 = await between(copyOf('no-last-look', [["const came = bare && why !== 'user' && await cameUp(rec);", 'const came = false;']]), 'one comes up behind the look, red');
ok(K1.formed && K1.empty && K1.empty.taken === false && K1.empty.why === 'browser' && K1.driver && K1.browser && !K1.marked && K1.state === 'ready' && K1.next && K1.drivers === 1, 'a driver was seen empty, and before its end another command had it bring a browser up: the last look sees it, both stay, and the next command runs there', K1);
ok(k1.formed && !k1.driver && !k1.browser, 'RED, no last look: that browser goes with its driver', k1);
/** …and where the table gives no answer at that very look */
const dumb = async (Kmod, tag, act) => { let silent = false; const t = looked(), w = hub(Kmod, tag, { daemonTable: () => (silent ? Promise.resolve(Object.assign([], { unread: true })) : t()) }); await w.agent(OPEN); const d1 = await goesDark(w), arm = async () => { t.then1(async () => { silent = true; }); }, r = await act(w, arm);
  const out = { formed: silent, why: r.empty ? r.empty.why : r.code || null, status: r.status || null, said: String(r.error || ''), driver: runs(d1), marked: !!w.rec().empty }; silent = false; const next = await w.agent(['snapshot']); out.next = next.ok === true; out.drivers = launched; w.end(); return out; };
const meets = (w, arm) => w.agent(['snapshot'], { between: arm }), restarts = async (w, arm) => { await arm(); return w.door('/api/agent/browser/restart', {}); }, SAYSYES = [[": standsStill(d) ? 'unread' : null; };", ": standsStill(d) ? 'browser' : null; };"]];
const K5 = await dumb(K, 'no answer at the last look', meets), k5 = await dumb(copyOf('says-a-browser', SAYSYES), 'no answer at the last look, red', meets), K6 = await dumb(K, 'no answer, a Restart', restarts);
ok(K5.formed && K5.why === 'unread' && K5.driver && K5.marked && K5.next && K5.drivers === 2, 'the table gives no answer at the last look: the driver stays, the agent is told that it could not be seen and not that a browser stands there, and the next command has it taken away', K5); ok(k5.formed && k5.why === 'browser', 'RED, what is not known said as a browser', k5);
ok(K6.formed && K6.status === 409 && K6.why === 'restart_failed' && K6.said.includes('could not be seen just now') && K6.driver && K6.next, '…and the agent\'s own Restart is refused with the same words', K6);
const joins = async (Kmod, tag) => { const t = looked(), w = hub(Kmod, tag, { daemonTable: t }), env = Object.fromEntries(w.target().envPairs.map((kv) => kv.split('='))); at.dark = (n) => n === 1; await program(['stream', 'status'], env); const d1 = w.drv(); let b = null; t.then1(async () => { b = await comesUp(w); });
  const r = await w.agent(OPEN), out = { formed: t.done() && !!b, ok: r.ok === true, driver: runs(d1), browser: !!b && alive(b), drivers: launched }; w.end(); return out; };
const K2 = await joins(K, 'a start meets one'), k2 = await joins(copyOf('no-last-look-there', [['|| await letGo(rec) || await cameUp(rec)) return false;', '|| await letGo(rec)) return false;']]), 'a start meets one, red');
ok(K2.formed && K2.ok && K2.driver && K2.browser && K2.drivers === 1, '…and the same where a start meets a driver that no record names: it is joined', K2); ok(k2.formed && !k2.driver && !k2.browser, 'RED, no last look there: both are ended', k2);
/** it was seen empty and left to the person who held it; now a person presses Restart */
const byPerson = async (Kmod, tag, what) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = await goesDark(w); await w.agent(['snapshot'], { between: async () => { w.kk.takeover({ browserKey: w.key, profileId: null, viewerId: 'v1', sessionId: SID }); } }); w.kk.handback({ browserKey: w.key, profileId: null, viewerId: 'v1', sessionId: SID });
  const marked = !!w.rec().empty, n = EV.length; at.early = (d) => send(d, { do: 'exit' }); /* a copy that asks for a close need not wait out its grace */ const r = await w.press(what), out = { marked, status: r.status, closes: since(n).filter((e) => e.ask === 'close').length, gone: !runs(d1) }; w.end(); return out; };
const K3 = await byPerson(K, 'a person\'s Restart', 'restart'), K4 = await byPerson(K, 'a person\'s Stop', 'stop'), k3 = await byPerson(copyOf('asks-it-to-close', [["(why === 'user' && !!rec.empty &&", '(false &&']]), 'a person\'s Restart, red', 'restart');
ok(K3.marked && K3.status === 200 && K3.gone && K3.closes === 0 && K4.marked && K4.status === 200 && K4.gone && K4.closes === 0, 'a person presses Restart, or Stop, on a driver that was seen empty: it is ended at once and asked for no close, for which it would start a browser first', { K3, K4 }); ok(k3.marked && k3.closes > 0, 'RED, taken as any other: it is asked to close', k3);

// ── ⑬ ──
lap('⑬ what could not be read is no «none»');
const BELIEVES = [["if (!row || (info && (row.env || {}).AGENT_BROWSER_NAMESPACE !== rec.ns)) return 'unread';", "if (!row) return 'none';"], [": standsStill(d) ? 'unread' : null; };", ': null; };']];
const unread = async (Kmod, tag) => { let silent = false; const w = hub(Kmod, tag, { daemonTable: () => (silent ? Promise.resolve(Object.assign([], { unread: true })) : table()) }); await w.agent(OPEN); const d1 = await goesDark(w); silent = true; const au = await w.door('/api/agent/browser/audit', { profile: w.id(), verb: 'snapshot', ok: false, earlyExit: '1', since: Date.now() }), out = { empty: au.empty, driver: runs(d1), marked: !!w.rec().empty }; silent = false; w.end(); return out; };
const M1 = await unread(K, 'no table'), m1 = await unread(copyOf('no-table-is-none', BELIEVES), 'no table, red');
ok(M1.empty.taken === false && M1.empty.why === 'unread' && M1.driver && !M1.marked, 'the process table gives no answer: nothing is said of a browser behind it, nothing is ended and nothing is marked', M1); ok(!m1.driver, 'RED, taken for «none»: the driver is ended unseen', m1);
/** the file that the driver's program reads its number from names somebody else's program by now */
const another = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); await goesDark(w); const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)'], { stdio: 'ignore', env: { PATH: process.env.PATH } }); BORN.add(c.pid, 'who has that number'); ALL.add(c.pid); for (let i = 0; i < 200 && F.procStart(c.pid) == null; i++) await sleep(5);
  const rec = w.rec(); rec.pid = c.pid; rec.starttime = F.procStart(c.pid); at.says = () => ({ pid: c.pid, browser: null }); const au = await w.door('/api/agent/browser/audit', { profile: w.id(), verb: 'snapshot', ok: false, earlyExit: '1', since: Date.now() }), out = { formed: rec.starttime != null, empty: au.empty, other: alive(c.pid) }; w.end(); return out; };
const M2 = await another(K, 'no driver\'s number'), m2 = await another(copyOf('number-is-driver', BELIEVES), 'no driver\'s number, red');
ok(M2.formed && M2.empty.taken === false && M2.empty.why === 'unread' && M2.other, 'the number that is named there is no driver\'s by the table: that program goes on', M2); ok(m2.formed && !m2.other, 'RED, the number believed: somebody else\'s program is ended', m2);
const others = async (Kmod, tag) => { const w = hub(Kmod, tag), its = 'vs-bk-99999999', env = { ...Object.fromEntries(w.target().envPairs.map((kv) => kv.split('='))), AGENT_BROWSER_SESSION: its, AGENT_BROWSER_NAMESPACE: its }; await program(['stream', 'status'], env); const d = standing(its); at.says = (own) => own || d; await w.agent(OPEN); const out = { formed: !!d && d.pid > 1, other: runs(d) }; w.end(); return out; };
const M3 = await others(K, 'another conversation\'s'), m3 = await others(copyOf('any-driver', [["(info && (row.env || {}).AGENT_BROWSER_NAMESPACE !== rec.ns)", 'false']]), 'another conversation\'s, red');
ok(M3.formed && M3.other, 'an empty driver that runs under another conversation\'s name is ended by no start of this one', M3); ok(m3.formed && !m3.other, 'RED, its name not asked: it is ended', m3);

// ── ⑭ ──
lap('⑭ the second of two, and what a person presses in between');
const second = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); await goesDark(w); let a = null; const b = await w.agent(['get', 'title'], { between: async () => { a = await w.agent(['snapshot']); } }), out = { a: { ok: a.ok === true, again: a.again === true }, b: { ok: b.ok === true, again: b.again === true, empty: b.empty || null }, drivers: launched }; w.end(); return out; };
const P1 = await second(K, 'the second of two'), p1 = await second(copyOf('judged-by-the-new-one', [['const newer = !closes && Number(met) > 0 && Number(rec.startedAt) > Number(met);', 'const newer = false;']]), 'the second of two, red');
ok(P1.a.ok && P1.a.again && P1.b.ok && P1.b.again && P1.drivers === 2, 'two commands met the empty driver, and the first one\'s report had it replaced: the second hears that the one it met is gone, and runs once more too', P1); ok(!p1.b.ok && p1.b.empty && p1.b.empty.why === 'browser', 'RED, judged by the new one: it is told that a browser stands there, and does not run', p1);
const stopThenRestart = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = await goesDark(w), said = []; const r = await w.agent(['snapshot'], { between: async () => { d1.dark = false; for (const what of ['stop', 'restart']) said.push((await w.press(what)).status); } }), out = { said, ok: r.ok === true, empty: r.empty || null, drivers: launched }; w.end(); return out; };
const P2 = await stopThenRestart(K, 'a Stop, then a Restart'), p2 = await stopThenRestart(copyOf('the-stop-stays', [["if (forAgain) pressed.delete(profileId); else if (why === 'user' && act)", "if (!forAgain && why === 'user' && act)"]]), 'a Stop, then a Restart, red');
ok(P2.said.join() === '200,200' && P2.ok && P2.drivers === 2, 'a person pressed Stop and then Restart: the later press holds, and the command that was on its way runs', P2); ok(p2.said.join() === '200,200' && !p2.ok && p2.empty && p2.empty.why === 'pressed', 'RED, the Stop kept: the agent is told that they closed it', p2);
const waitedOnce = async (Kmod, tag) => { const w = hub(Kmod, tag, { closeWait: LONG }); await w.agent(OPEN); const end = gate(); at.browserEnds = end.p; await w.agent(['close']); at.dark = () => true; const ps = [w.agent(OPEN), w.agent(['snapshot'])]; await sleep(50); end.open(); const both = await Promise.all(ps), out = both.map((x) => ({ refused: x.refused || null, times: String(x.said || '').split('for the last close of this browser to finish').length - 1 })); w.end(); return out; };
const P3 = await waitedOnce(K, 'two that waited'), p3 = await waitedOnce(copyOf('said-twice', [['waited >= WAIT_SAID_MS && !e.waitSaid)', 'waited >= WAIT_SAID_MS)']]), 'two that waited, red');
ok(P3.every((x) => x.refused === 'launch_failed' && x.times === 1), 'two commands waited together and the start behind it failed: each is told once how long it waited', P3); ok(p3.some((x) => x.times > 1), 'RED, one error of both, said by each of them: it says it twice', p3);
{ const w = hub(K, 'how it is refused'); await w.agent(OPEN); const its = w.kk.restartProfile, asked = async (code) => { w.kk.restartProfile = async () => { throw Object.assign(new Error('x'), { code }); }; const r = await w.door('/api/agent/browser/restart', {}); return [r.status, r.code]; }, a = await asked('restart_failed'), b = await asked('a_code_nobody_named'); w.kk.restartProfile = its; w.end();
  ok(a.join() === '409,restart_failed', 'an agent\'s Restart that could not end the driver is a refusal by name, not an error of the hub', a); ok(b[0] === 500, 'CONTROL: a code that the routes do not know is one', b); }
{ const a = hub(K, 'its own numbers', { closeWait: null }), its = a.kk._closeWait(); a.end(); const b = hub(K, 'this suite\'s', { closeWait: LONG }), ours = b.kk._closeWait(); b.end();
  ok(its.boundMs === 8000 && its.aloneMs === 3000 && its.saidMs === 2000, 'the product waits at most eight seconds behind a close, three for a driver whose browser is gone, and says it from two on', its); ok(ours.boundMs !== 8000 && ours.aloneMs !== 3000 && ours.saidMs !== 2000, 'CONTROL: they are read from the hub: one that was handed others says those', ours); }
logs.length = 0;

finish(15);
