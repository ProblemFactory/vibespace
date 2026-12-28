#!/usr/bin/env node
// test-browser-empty-driver.mjs — A DRIVER THAT LIVES AND HAS NO BROWSER (row B-a756, 主开发 r18500, r18504, r18507; lane bl-fleet): what the hub does about it. What was seen and what is proven:
// scripts/lib/empty-driver-world.mjs, the stand-in driver and the hub over it. The other parts: whose browser it is and what a person does, test-browser-empty-driver-whose; what comes between, -meanwhile.
//   ① the rules: the driver's own words, a restart's admission, the words a person reads
//   ② an open right behind a close, and a live view that asks again in between: nothing reaches the driver that is ending
//   ③ a driver that lives on after its close is taken away once; a browser that is only slow to end is never ended by the wait
//   ④ a command that meets an empty driver: ended by its number and start, a new one, the command once more; and never a third
//   ⑤ the hub's own start, and a driver that no record names
//   ⑨ a paired machine: the same by its agent's own word
//   RED beside each, by a changed copy of the line it stands on.
// Run: node scripts/test-browser-empty-driver.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import { BS, DRV, EARLY, EV, K, OPEN, WAIT, alive, at, copyOf, finish, gate, goesDark, goesWrong, hub, lap, launched, logs, metBy, ok, program, ran, reached, runs, send, since } from './lib/empty-driver-world.mjs';

// ── ① ──
lap('① the rules');
{
  const line = EARLY(1), j = JSON.stringify({ success: false, error: line });
  ok(BS.earlyExitOf(line).code === '1' && BS.earlyExitOf(j).code === '1' && BS.earlyExitOf(EARLY('unknown')).code === 'unknown' && BS.earlyExitOf(EARLY(21)).code === '21' && [null, '', 'Chrome not found', 'Operation timed out', 'the page says: Chrome exited early'].every((x) => BS.earlyExitOf(x) === null),
    'the driver\'s sentence is read with whatever code it names, and nothing else is taken for it');
  const a = (o) => { const v = BS.restartAdmission({ by: 'agent', label: 'x', ...o }); return v.ok ? v.why : v.code; }, unasked = { ok: false, why: 'unasked', answered: [], silent: [] };
  ok(a({ empty: true }) === 'empty' && a({ empty: false, pages: unasked }) !== 'empty' && !BS.restartAdmission({ by: 'agent', label: 'x', pages: unasked }).ok, 'a restart is allowed where the driver has no browser; pages that could not be asked allow none by themselves, as before', [a({ empty: true }), a({ pages: unasked })]);
  const DIALOG = { state: 'dialog', dialog: { id: 'd', type: 'alert', message: 'm' } };
  const behind = [a({ empty: true, humanDriving: true }), a({ empty: true, stuck: DIALOG }), a({ empty: true, stuck: { state: 'prompt', prompt: { type: 'http-auth' } } }), a({ empty: true, stuck: { state: 'passkey', passkey: { state: 'passkey_open' } } })];
  ok(behind.every((x) => x !== 'empty'), 'it stands behind a person who drives, a dialog, a prompt of the browser and a passkey', behind);
  const f = { state: 'unresponsive', why: 'empty', count: 0, since: 5 }, w = BS.stuckWords(f), old = BS.stuckWords({ state: 'unresponsive', why: 'timeouts', count: 3 });
  ok(w.chip === 'browser did not start' && w.action === 'Restart' && w.line === 'This browser did not start — Restart' && old.chip === 'page not responding' && old.action === 'Restart', 'what a person reads: the browser did not start, with the Restart that is there already; a page that hangs keeps its own words', [w, old]);
}

// ── ② ──
lap('② an open right behind a close, with a live view that asks again');
const behindClose = async (Kmod, tag, { view = false, saidMs = 1, aloneMs = 4000 } = {}) => {
  const w = hub(Kmod, tag, { closeWait: { ...WAIT, saidMs, aloneMs } }) /* a driver that is only slow to go is not taken for one that lives on */, first = await w.agent(OPEN), d1 = w.drv(), end = gate(); at.browserEnds = end.p;
  const closed = await w.agent(['close']), n = EV.length, looks = view ? [w.kk.streamPortFor(w.target()), w.kk.setViewportFor(w.target(), { width: 900, height: 700 })] : [];   // it cut the view's stream off: the view connects again, and fits
  const p = w.agent(OPEN); await goesWrong(Kmod, n, p);
  const before = since(n).length; end.open(); const second = await p; for (const x of looks) await x.catch(() => null);
  const d2 = w.drv(), out = { formed: first.ok === true && closed.ok === true && !!d1, met: first.refused || closed.refused || null, ok: second.ok === true, waited: second.waited, reached: reached(n), before, drivers: launched, fresh: !!d2 && d2 !== d1, browser: !!d2 && !!d2.browser, ran: ran(n), empties: logs.splice(0).filter((l) => l.includes('no browser behind it')).length }; w.end(); return out; };
const NOWAIT = ['const c = closings.get(profileId), from = Date.now(); if (!c) return Promise.resolve(0);', 'return Promise.resolve(0);'];
const A1 = await behindClose(K, 'behind a close'), a1 = await behindClose(copyOf('no-wait', [NOWAIT]), 'behind a close, red');
ok(A1.formed && A1.ok && A1.before === 0 && !A1.reached.length && A1.fresh && A1.browser && A1.drivers === 2 && A1.empties === 0, 'the open waits until the closed driver and its browser are gone, and runs on a new one: nothing reached the one that was ending', A1);
ok(a1.formed && a1.reached.length > 0, 'RED, no wait: the open reaches the driver that is ending', a1);
ok(typeof A1.waited === 'string' && /waited \d+ s for the last close of this browser to finish/.test(A1.waited), 'a wait that is felt is said in one line of the answer', A1.waited);
const A2 = await behindClose(K, 'a short wait', { saidMs: 60000 }); ok(A2.formed && A2.ok && A2.waited === null, 'a wait that nobody feels is not said', A2);
const A3 = await behindClose(K, 'with a live view', { view: true }), a3 = await behindClose(copyOf('view-asks', [['if (!e || !closings.has(e.profileId)) return true;', 'return true;']]), 'with a live view, red', { view: true, aloneMs: 120 /* its driver lives on: what it was asked stopped it from going */ });
ok(A3.formed && A3.ok && !A3.reached.length && A3.before === 0 && A3.browser && A3.empties === 0, 'a live view was on it as the close came, and asks for its port and its size again at once: neither reaches the ending driver nor starts one, and the open runs', A3);
ok(a3.formed && a3.reached.some((v) => v === 'stream status' || v === 'set viewport' || v === 'get cdp-url'), 'RED, the view\'s own calls not held back: they reach the driver that is ending', a3);
/** what the hub itself asks for the answer to a close (its recorder takes its place, its dialog watch the browser's address) is asked before the close goes. The hub meets neither bound, so they are wide for a slow machine; a copy that waits for itself sits both out, so its are short */
const itself = async (Kmod, tag) => { const w = hub(Kmod, tag, Kmod === K ? { armWaitMs: 700, closeWait: { ...WAIT, boundMs: 3000 } } : { armWaitMs: 100, closeWait: { ...WAIT, boundMs: 300 } }); await w.agent(OPEN); const n = EV.length; let its = null; w.kk.onLease((ev) => (ev.kind === 'verb' ? (its = w.kk.streamPortFor(w.target()).then((r) => ({ ok: r.ok, before: !since(n).some((e) => e.ask === 'close') }))) : null)); const closed = await w.agent(['close']), port = await its; const out = { closed: closed.ok === true, port }; w.end(); return out; };
const A4 = await itself(K, 'its own answer'), a4 = await itself(copyOf('begins-early', [['    // lane H: a verb on a browser that was ALREADY live (no browser-ready this\n', '    closeBegins(p.id);\n    // lane H: a verb on a browser that was ALREADY live (no browser-ready this\n']]), 'its own answer, red');
ok(A4.closed && !!A4.port && A4.port.ok === true && A4.port.before, 'what the hub asks for the answer to a close does not wait for that very close', A4); ok(a4.closed && !!a4.port && !a4.port.before, 'RED, the close begun before its answer has left: the hub waits for itself', a4);

// ── ③ ──
lap('③ a driver that lives on after its close, and a browser that is slow to end');
const livesOn = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = w.drv(); at.livesOn = true; const closed = await w.agent(['close']); at.livesOn = false; const n = EV.length, r = await w.agent(OPEN), d2 = w.drv();
  const out = { formed: closed.ok === true, ok: r.ok === true, again: r.again === true, gone: !runs(d1), fresh: !!d2 && d2 !== d1, met: metBy(n, 1), drivers: launched, ran: ran(n) }; w.end(); return out; };
const B1 = await livesOn(K, 'lives on'), b1 = await livesOn(copyOf('left-alone', [["=== 'none' && mine()) await takeEmpty(c.rec, p, 'it had answered its close and lived on');", "=== 'never') { /* */ }"]]), 'lives on, red');
ok(B1.formed && B1.ok && B1.gone && B1.fresh && B1.met === 0 && B1.drivers === 2 && JSON.stringify(B1.ran) === JSON.stringify(['open@2', 'open@2']), 'the driver answered its close, its browser went and it did not: it is taken away, and the open runs once on a new one, behind the hub\'s own', B1);
ok(b1.formed && b1.met > 0, 'RED, left alone: the open meets it', b1);
const slowEnd = async (Kmod, tag) => { const w = hub(Kmod, tag, { closeWait: { ...WAIT, boundMs: 300 } }); await w.agent(OPEN); const d1 = w.drv(), b = d1.browser, end = gate(); at.browserEnds = end.p; await w.agent(['close']); const n = EV.length; await w.kk.streamPortFor(w.target()).catch(() => null);
  const out = { driver: runs(d1), browser: alive(b), state: w.rec().state }; end.open(); w.end(); return { ...out, n }; };
const B2 = await slowEnd(K, 'slow to end'), b2 = await slowEnd(copyOf('ends-the-slow', [["await behindDriver(c.rec, p) === 'none' && mine()", 'mine()'], ["const came = bare && why !== 'user' && await cameUp(rec);", 'const came = false;']]), 'slow to end, red');
ok(B2.driver && B2.browser, 'a browser that has not ended when the wait is over is ended by nobody: its driver and it still stand', B2); ok(!b2.driver, 'RED, not asked whether one stands there: its driver is ended over it', b2);

// ── ④ ──
lap('④ a command that meets an empty driver');
const meets = async (Kmod, tag, { all = false } = {}) => { const w = hub(Kmod, tag); await w.agent(OPEN); if (all) at.dark = () => true; const d1 = await goesDark(w), n = EV.length, r = await w.agent(['snapshot']), d2 = w.drv();
  const out = { ok: r.ok === true, again: r.again === true, refused: r.refused || null, said: String(r.said || ''), gone: !runs(d1), drivers: launched, fresh: !!d2 && d2 !== d1, ran: ran(n), left: [...DRV.values()].filter(runs).length }; w.end(); return out; };
const C1 = await meets(K, 'meets it'), c1 = await meets(copyOf('told-only', [['const w = await takeEmpty(rec, p, `a command of its agent', 'const w = \'left\' || await takeEmpty(rec, p, `a command of its agent']]), 'meets it, red');
ok(C1.ok && C1.again && C1.gone && C1.fresh && C1.drivers === 2 && JSON.stringify(C1.ran) === JSON.stringify(['open@2', 'snapshot@2']), 'the empty driver is ended, a new one comes up, and the command that met it runs once, there', C1);
ok(!c1.ok && !c1.gone && c1.drivers === 1, 'RED, the driver only told of: every command after it meets the same one', c1);
const C2 = await meets(K, 'dark for good', { all: true });
ok(!C2.ok && C2.refused === 'launch_failed' && C2.said.includes('a second try ended as it started too') && C2.said.includes('Do not retry in a loop') && C2.gone && C2.drivers === 2 && C2.left === 0, 'a machine where no browser comes up: one fresh start for the command, then it is said by its words, and no driver is left standing', C2);
const leaves = async (Kmod, tag, argv) => { const w = hub(Kmod, tag, { keeps: true }); await w.agent(OPEN); w.store().noteTabs(w.key, [{ url: 'https://example.com/', active: true }]); const d1 = await goesDark(w); if (!argv) d1.dark = false; const r = argv ? await w.agent(argv, { rerun: 1 }) : await w.door('/api/agent/browser/restart', {}), e = w.store().get(w.key) || {};
  const out = { empty: r.empty, gone: !runs(d1), drivers: launched, tabs: (e.tabs || []).length, why: e.stoppedWhy || null, back: !!e.restore }; w.end(); w.store().shutdown(); return out; };
const C3 = await leaves(K, 'a close on it', ['close']), c3 = await leaves(copyOf('whose-close', [["if (closes && B.isBrowserKey(p.owner.id)) {", 'if (false) {']]), 'a close on it, red', ['close']), C4 = await leaves(K, 'a command on it', ['snapshot']);
ok(!!C3.empty && C3.empty.taken === true && C3.gone && C3.drivers === 1 && C3.tabs === 1 && C3.why === 'agent' && !C3.back, 'a close that meets it has what it asked for: the driver is gone, none is started, and its tabs do not come back by themselves', C3);
ok(c3.gone && c3.back, 'RED, not told whose close it was: the next start opens again what the agent closed', c3); ok(C4.gone && C4.tabs === 1 && C4.back, 'met by any other command, its tabs come back with the next start', C4);
const RESTART = null, C7 = await leaves(K, 'a Restart of it', RESTART), c7 = await leaves(copyOf('as-a-persons', [["if (isEph(p) && (a.why === 'empty' || a.why === 'gone')) {", 'if (false) {']]), 'a Restart of it, red', RESTART);
ok(C7.gone && C7.tabs === 1 && C7.back, 'an agent\'s Restart of an empty driver ends no browser: its tabs come back with the next command', C7); ok(c7.gone && !c7.back, 'RED, ended as a person\'s Stop ends one: they stay away', c7);
/** what was closed on purpose waits; a start whose browser was lost before it opened a page does not bring it back */
const onPurpose = async (Kmod, tag) => { const w = hub(Kmod, tag, { keeps: true }); await w.agent(OPEN); w.store().noteTabs(w.key, [{ url: 'https://example.com/', active: true }]); await w.agent(['close']); const o = await w.agent(['snapshot']), waits = ((w.store().get(w.key) || {}).waiting || {}).stoppedWhy || null; await goesDark(w); const r = await w.agent(['snapshot']), e = w.store().get(w.key) || {};
  const out = { formed: o.ok === true && waits === 'agent', again: r.again === true, ok: r.ok === true, waiting: e.waiting ? e.waiting.tabs.length : 0, why: e.waiting ? e.waiting.stoppedWhy : null }; w.end(); w.store().shutdown(); return out; };
const C5 = await onPurpose(K, 'closed on purpose'), c5 = await onPurpose(copyOf('opens-them', [["if (was === 'user' || was === 'agent') keptStore()", 'if (false) keptStore()']]), 'closed on purpose, red');
ok(C5.formed && C5.again && C5.ok && C5.waiting === 1 && C5.why === 'agent', 'tabs that the agent had closed still wait after an empty driver was taken away', C5); ok(c5.formed && c5.waiting === 0, 'RED, not asked why they wait: the fresh start opens them', c5);
/** another command is bringing the browser up in that driver just now: it answers nobody */
const busy = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); const d1 = await goesDark(w); d1.dark = false; d1.busy = true; const tell = (since) => w.door('/api/agent/browser/audit', { profile: w.id(), verb: 'snapshot', ok: false, earlyExit: '1', since }); const au = await tell(Date.now()); d1.busy = false;
  const other = await program(['snapshot'], Object.fromEntries(w.target().envPairs.map((kv) => kv.split('=')))), r = await w.door('/api/agent/browser/restart', {}), out = { empty: au.empty, stands: runs(d1), other: other.rc === 0, marked: !!w.rec().empty, restart: r.status }; w.end(); return out; };
const C6 = await busy(K, 'one comes up'), c6 = await busy(copyOf('believes-it', [['if (!i || !i.active || i.silent || i.pid !== rec.pid) return', 'if (!i || !i.active || i.pid !== rec.pid) return']]), 'one comes up, red');
ok(C6.empty.taken === false && C6.empty.why === 'unread' && C6.stands && C6.other && !C6.marked && C6.restart !== 200, 'a driver that answers nobody may be bringing a browser up for another command: it is left, nothing is marked, and a Restart of it is refused as before', C6); ok(c6.empty.taken === true && !c6.stands, 'RED, the command believed: the other one loses its browser', c6);
/** two commands of one conversation meet it at the same moment, each told so by the driver */
const twoAtOnce = async (Kmod, tag) => { const w = hub(Kmod, tag); await w.agent(OPEN); await goesDark(w); const id = w.id(), tell = () => w.door('/api/agent/browser/audit', { profile: id, verb: 'snapshot', ok: false, earlyExit: '1', since: Date.now() }); const [a, b] = await Promise.all([tell(), tell()]); const out = { a: a.empty, b: b.empty }; w.end(); return out; };
const C8 = await twoAtOnce(K, 'two at once'), c8 = await twoAtOnce(copyOf('each-for-itself', [["    if (takings.has(profileId)) { const w = await takings.get(profileId); return w === 'taken' ? { taken: true } : no(w); }\n", ''], ['    if (takings.has(p.id)) return takings.get(p.id);\n', ''], ['    if (reg.browsers[profileId] !== rec || !B.isLiveBrowser(rec)) return { taken: true };', '']]), 'two at once, red');
ok(C8.a.taken === true && C8.b.taken === true, 'two commands that meet it at the same moment have the same answer: it is taken away once, and both run once more', C8); ok(!(c8.a.taken && c8.b.taken), 'RED, each for itself: one of them is told that it could not be ended', c8);
/** the driver itself had gone, and the program of a close started one of its own that ended early */
const goneClose = async (Kmod, tag) => { const w = hub(Kmod, tag, { keeps: true }); await w.agent(OPEN); w.store().noteTabs(w.key, [{ url: 'https://example.com/', active: true }]); const d = await goesDark(w), gone = new Promise((r) => { d.c.once('exit', r); }); send(d, { do: 'exit' }); await gone;
  const au = await w.door('/api/agent/browser/audit', { profile: w.id(), verb: 'close', ok: false, earlyExit: '1', since: Date.now() }), e = w.store().get(w.key) || {}, out = { empty: au.empty, tabs: (e.tabs || []).length, why: e.stoppedWhy || null, back: !!e.restore }; w.end(); w.store().shutdown(); return out; };
const C9 = await goneClose(K, 'a close, and it had gone'); ok(C9.empty.taken === true && C9.tabs === 1 && C9.why === 'agent' && !C9.back, 'a close whose driver had gone already is the agent\'s close all the same: its tabs do not come back by themselves', C9);

// ── ⑤ ──
lap('⑤ the hub\'s own start, and a driver that no record names');
const ownStart = async (Kmod, tag) => { const w = hub(Kmod, tag); at.dark = (n) => n === 1; const r = await w.agent(OPEN), out = { ok: r.ok === true, refused: r.refused || null, drivers: launched, left: [...DRV.values()].filter(runs).length }; w.end(); return out; };
const D1 = await ownStart(K, 'its start'), d1 = await ownStart(copyOf('once-only', [['if (!e || !e.earlyExit || stopping.has(profileId)) throw e;', 'throw e;']]), 'its start, red');
ok(D1.ok && D1.drivers === 2 && D1.left === 1, 'the first browser ended as it started: started once more, and the command runs', D1); ok(d1.refused === 'launch_failed' && d1.drivers === 1, 'RED, no second start: the command is refused', d1);
const never = async () => { const w = hub(K, 'it never comes up'); at.dark = () => true; const r = await w.agent(OPEN), out = { refused: r.refused || null, said: String(r.said || ''), drivers: launched, left: [...DRV.values()].filter(runs).length }; w.end(); return out; };
const D3 = await never(); ok(D3.refused === 'launch_failed' && D3.drivers === 2 && D3.left === 0 && D3.said.includes('a second try ended as it started too'), 'its own start is tried twice and no more, says so, and leaves no driver standing', D3);
const unnamed = async (Kmod, tag) => { const w = hub(Kmod, tag), env = Object.fromEntries(w.target().envPairs.map((kv) => kv.split('='))); at.dark = (n) => n === 1; await program(['stream', 'status'], env); const d1 = w.drv(), n = EV.length, r = await w.agent(OPEN), d2 = w.drv();
  const out = { ok: r.ok === true, again: r.again === true, gone: !runs(d1), fresh: !!d2 && d2 !== d1, met: metBy(n, 1) }; w.end(); return out; };
const D2 = await unnamed(K, 'unnamed'), d2 = await unnamed(copyOf('joined', [['&& await endsEmptyAt(rec, p, info, !!again)) info =', '&& false) info =']]), 'unnamed, red');
ok(D2.ok && D2.gone && D2.fresh && D2.met === 0, 'a driver with no browser that a view\'s own call started: the start does not join it, it is ended and the hub launches its own', D2); ok(d2.met > 0, 'RED, joined: the command meets it', d2);

// ── ⑨ ──
lap('⑨ a paired machine');
const paired = async (Kmod, tag, { chrome = false, starts = 1 } = {}) => {
  const calls = []; let n = 0, up = { pid: 4242, starttime: '77' };
  const access = { hostKnown: () => true, held: () => null, shutdown: () => { }, forwardCdp: async () => ({ url: 'ws://127.0.0.1:9/devtools/browser/far', localPort: 9 }),
    call: async (_host, action, q) => { calls.push(action); if (action === 'start') { if (++n <= starts) throw Object.assign(new Error('the browser did not start'), { code: 'launch_failed', said: EARLY(1) }); return { pid: 5151, starttime: '88', cdpPort: 9, cdpUrl: 'ws://127.0.0.1:9/devtools/browser/far', socketDir: '/run/far', dir: '/far', joined: false }; }
      if (action === 'status') return up ? { active: true, daemon: { ...up, chrome } } : { active: false }; if (action === 'end-daemon') { const its = !!up && q.pid === up.pid && q.starttime === up.starttime; if (its) up = null; return its ? { ok: true, result: 'ended' } : { ok: false }; } return {}; } };
  const w = hub(Kmod, tag, { access, hostKnown: () => true }); let err = null, st = null;
  try { const p = w.kk.createProfile({ label: 'On the other machine', host: 'far-1' }, { owner: { kind: 'instance', id: null } }); try { st = await w.kk.start(p.id); } catch (e) { err = e; } w.far = (w.kk._reg().browsers || {})[p.id] || {}; } catch (e) { err = e; }
  const out = { state: st && st.state, code: err ? err.code || err.message : null, starts: calls.filter((c) => c === 'start').length, ends: calls.filter((c) => c === 'end-daemon').length, empty: !!(w.far && w.far.empty) }; w.end(); return out; };
const H1 = await paired(K, 'far'), h1 = await paired(copyOf('far-once', [['if (take || !early(e) ||', 'if (true ||']]), 'far, red');
ok(H1.state === 'ready' && H1.starts === 2 && H1.ends === 1, 'the browser there ended as it started: its agent says that none stands behind the driver, ends it by its number and start, and is asked once more', H1); ok(h1.code === 'launch_failed' && h1.starts === 1 && h1.ends === 0, 'RED, not asked again: the start fails', h1);
const H2 = await paired(K, 'far, a browser', { chrome: true }); ok(H2.code === 'launch_failed' && H2.starts === 1 && H2.ends === 0 && !H2.empty, 'its agent says that a browser stands there: nothing is ended, and the record is not marked as one that has none', H2);
const H3 = await paired(K, 'far, twice', { starts: 9 }); ok(H3.code === 'launch_failed' && H3.starts === 2 && H3.empty, 'never a third time; and its agent saw that none stood there, so the record keeps what a Restart needs', H3);

finish(14);
