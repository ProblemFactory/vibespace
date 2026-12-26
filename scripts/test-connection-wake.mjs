#!/usr/bin/env node
// test-connection-wake — row B-2565 «Connections», unit U5 (lane bl-windows, 主开发 r11263 / r11266 / r11274): THE WAKE AFTER AN APPROVAL
// (src/server/connection-engine.js wakeOne / wakeAfter / wakeGated; the store's takeWaiter / noteWake; the sign-in door). Every leg runs
// the product's engine over the REAL store (a scratch data folder), the stand-in tool of test-connection-engine (invented words, its
// host under .example.test), a For-you stand-in, a STAND-IN LADDER that records each delivery and its reason and bills nothing, and a
// press MINTED by the release's own door code (write-origin pressOf). Each bound of r11263 / r11266 / r11274 is a leg with its red copy:
//   ① THE SET THE BUTTON COUNTED, fixed by the hub at the press: ids posted that wait on THIS connection — any other dropped and
//      counted; one that began to wait after the press goes the gated road (never the attended reason)
//   ② THE PRESS's OWN CHAIN: a hub restart in the middle, or a sign-in another road confirmed — the gated twin
//   ③ THE CHAIN's BOUND: past it this press wakes nobody, and the card says the waiters were not woken
//   ④ ONCE, the grant read again at the delivery; NOTHING TAKEN AND LOST (a waiter leaves only for an accepted or kept wake)
//   ⑤ A REFUSED WAKE kept for that conversation's next turn and SAID on the card; the gated twin through the ladder's spend gate
//   ⑥ ONE CHILD A CONNECTION: a second press joins and changes no set (said); a close that did not sign in wakes nobody (said)
//   ⑦ THE RESULT STANDS on the row; the button's words for NONE, ONE and many (en / zh / ja); the agent's words the hub's own; the label the
//      person's alone (r11274 (i): written only through the owner's page doors)
//   ⑧ NEVER DELIVERED TWICE (r11274 (g)): a waiter's leaving written BEFORE its delivery; not written ⇒ nothing delivered, counted
//   ⑨ A CONVERSATION WHOSE OWN READ SAYS SIGNED IN (r11274 (h)) leaves with no delivery; the others go by the gated twin
//   ⑩ A CALLER THE READING REFUSED (r11422 (A1)): a waiter the press counts, woken by that press as attended
//   ⑪ THE GATED TWIN WAITS FOR THE SPEND LEDGER WITH ITS WAITER STILL ON THE LIST ON DISK (B-574d, 主开发 r16329); for the turn before it on its
//      account the same (B-54e3 c3a, M4)
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { ledgerHold } from './lib/ledger-hold.mjs';   // B-574d: a real guard whose ledger's landing a leg places (⑪)
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require('../src/server/connections-store.js');
const CE = require('../src/server/connection-engine.js');
const WO = require('../src/write-origin.js');
const CDM = await import(new URL('../src/lib/connections-dialog-model.js', import.meta.url).href);   // the page's words (a pure module)
const ROOT = scratch('connection-wake');
const M = mutantCopies('connection-wake', REPO);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
function edit(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${J(from).slice(0, 90)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = false; try { v = f(); } catch { } if (v) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };

// THE STAND-IN LADDER: it records each delivery (the conversation, the reason, the words) and answers as the scene says — it bills
// nothing; `refuse` answers the spend gate's refusal, `stashOk` the next turn's keeping
function ladder({ refuse = new Set(), stashOk = true, stashAnswer = null } = {}) {
  const calls = [], stashed = [];
  return { calls, stashed,
    deliverToConversation: async (cid, text, o) => { calls.push({ cid, reason: o.spendReason, text, kind: o.kind, from: o.fromName }); return refuse.has(cid) ? { ok: false, refused: 'spend', why: 'hour-cap' } : { ok: true, lane: 'stand-in' }; },
    stashFor: (cid, env) => { stashed.push({ cid, env }); return stashAnswer ? { ...stashAnswer } : stashOk ? { stored: true } : { stored: false, why: 'stand-in' }; } };
}
const pressNow = () => WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });   // the door's own mint (a page's same-origin request)
// r11354 S4: A PRESS IS ITS OWN LEG's — minted and used inside a scope of its own (an immediate, then its own chain), so it rides only
// that press's chain (the sign-in's child and its close) and never stands ambient in the suite's top-level chain for a later leg
const pressIn = (fn) => new Promise((res, rej) => setImmediate(() => { Promise.resolve().then(fn).then(res, rej); }));

// ── THE STAND-IN TOOL (invented words; it reads and writes only its own shelf) ──
const HOST = 'gate.example.test', CODE = 'STANDIN-PLANTED-7Q';
const BIN = dirOf('bin'), SHELF = dirOf('shelf');
const STANDIN = path.join(BIN, 'vs-standin-gate');
fs.writeFileSync(STANDIN, `#!${process.execPath}
const fs = require('fs'), path = require('path');
const SHELF = ${J(SHELF)}, verb = process.argv[2];
const put = (n, v) => fs.writeFileSync(path.join(SHELF, n), typeof v === 'string' ? v : JSON.stringify(v));
const has = (n) => fs.existsSync(path.join(SHELF, n));
put('env-' + verb + '.json', { cwd: process.cwd(), PATH: process.env.PATH || null, HOME: process.env.HOME || null, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME || null, STANDIN_SHELF: process.env.STANDIN_SHELF || null, secret: process.env.VS_STANDIN_TOKEN || null, hub: Object.keys(process.env).filter((k) => k.startsWith('VIBESPACE_')) });
if (verb === 'standin-state') { if (has('state-fails')) process.exit(9); if (has('state-hold')) { const t0 = Date.now(); while (!has('state-release') && Date.now() - t0 < 10000) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } } if (has('approved')) { process.stdout.write(JSON.stringify({ standin_holder: 'standin-holder', standin_ticket: 'standin-t1' })); process.exit(0); } process.exit(3); }
else if (verb === 'standin-pull') { if (has('pull-hold')) { const t0 = Date.now(); while (!has('pull-release') && Date.now() - t0 < 10000) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } } put('pulled', '1'); process.exit(has('pull-fails') ? 1 : 0); }
else if (verb === 'standin-pull2') { put('pulled2', '1'); process.exit(0); }
else if (verb === 'standin-enter' || verb === 'standin-refresh') {
  process.on('SIGTERM', () => { put('got-term', '1'); process.exit(143); });
  const host = has('other-host') ? 'elsewhere.example.test' : ${J(HOST)};
  process.stderr.write('<b>stand-in</b> warming up\\n');
  if (has('burst')) process.stderr.write(Array.from({ length: 200 }, (_, i) => 'standin-burst ' + i).join('\\n') + '\\n');
  process.stderr.write('vs-standin-gate: kindly confirm the stand-in at https://' + host + '/standin-confirm standinkey ${CODE}\\n');
  const tick = setInterval(() => { if (has('approve')) { clearInterval(tick); if (!has('approve-unmarked')) put('approved', '1'); process.exit(has('enter-fails') ? 1 : 0); } }, 30);
} else process.exit(2);
`, { mode: 0o755 });
const DECL = Object.freeze({
  label: 'Stand-in gate', command: 'vs-standin-gate',
  verbs: { status: ['standin-state', '--standin-object'], signIn: ['standin-enter', '--standin-quiet'], renew: ['standin-refresh', '--standin-hold'], afterSignIn: [['standin-pull']] },
  statusReading: { signedIn: { fields: ['standin_holder', 'standin_ticket'] }, signedOut: { exits: [3] }, account: 'standin_holder' },
  approvalLine: { before: 'vs-standin-gate: kindly confirm the stand-in at', codeWord: 'standinkey' },
  approvalHost: HOST, env: ['STANDIN_SHELF'],
});
const SHELL_PATH = [BIN, path.dirname(process.execPath), '/usr/bin', '/bin'].join(':');
const FOUND = { kind: 'path', path: STANDIN, shellPath: SHELL_PATH, via: 'program' };
const ENV = { ...process.env, HOME: dirOf('home'), XDG_CONFIG_HOME: dirOf('xdg'), STANDIN_SHELF: SHELF, VS_STANDIN_TOKEN: ['planted', 'secret', 'value'].join('-'), VIBESPACE_STANDIN_MARK: '1' };
const shelf = (n) => path.join(SHELF, n);
const touch = (n) => fs.writeFileSync(shelf(n), '1');
const rm = (...ns) => { for (const n of ns) fs.rmSync(shelf(n), { force: true }); };
const envSeen = (verb) => { try { return JSON.parse(fs.readFileSync(shelf(`env-${verb}.json`), 'utf8')); } catch { return null; } };

const LOGS = [];
const quiet = { warn: (s) => LOGS.push(String(s)), log: (s) => LOGS.push(String(s)) };
// the store's writer: `WR.fail` — a disk that takes nothing (the landing answers false; the file keeps what it had)
const WR = { fail: false };
function diskWriter() { return { dirty: (file, o) => { if (WR.fail) return; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce()); }, durable: () => Promise.resolve(!WR.fail) }; }
function fakeWss() { return { clients: new Set() }; }
function fakeTodos() {
  const items = []; let n = 0;
  const clone = (o) => JSON.parse(J(o));
  return { items,
    add: (key, o) => { const it = { id: 'ut' + (++n), sessionKey: key, status: 'open', ...clone(o) }; items.push(it); return it; },
    redrawItem: (pred, o) => { const it = items.find((i) => i.status === 'open' && pred(i)); if (!it) return { ok: false }; Object.assign(it, clone({ text: o.text, detail: o.detail, i18n: o.i18n, action: o.action })); return { ok: true }; },
    idsWhere: (pred) => items.filter(pred).map((i) => i.id), get: (id) => items.find((i) => i.id === id) || null,
    setStatus: (id, st, by) => { const it = items.find((i) => i.id === id); if (it) { it.status = st; it.resolvedBy = by; } return { ok: !!it }; },
    whenRead: (fn) => fn() };
}
const CHILDREN = [];
function rig({ mod = CE, store, todos = fakeTodos(), ask = FOUND, on = true, boundMs, timers, L = ladder(), admits = () => true, putBack = true, run = null } = {}) {
  const starts = [], runs = [], shows = [], kids = [], ends = [];
  const counted = { get: (i) => store.get(i), noteReading: (i, r) => store.noteReading(i, r), showLive: (i, p) => { shows.push(i); return store.showLive(i, p); }, readable: () => (typeof store.readable === 'function' ? store.readable() : true), keptIds: () => (typeof store.keptIds === 'function' ? store.keptIds() : []), onLifted: (fn) => (typeof store.onLifted === 'function' ? store.onLifted(fn) : undefined), takeWaiter: (i, c) => store.takeWaiter(i, c), noteWaiter: (i, c) => (putBack ? store.noteWaiter(i, c) : false), noteWake: (i, r) => store.noteWake(i, r) };
  const E = mod.create({ store: counted, userTodos: todos, getDeliver: () => L, getAdmits: () => admits, ...(timers ? { timers } : {}), serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined), env: ENV, log: quiet, graceMs: 300, ...(boundMs ? { boundMs } : {}),
    ask: typeof ask === 'function' ? ask : async () => ask,
    starter: () => ({ run: (file, argv, o) => { runs.push({ file, argv, o }); if (run) return run(argv); return new Promise((res) => cp.execFile(file, argv, { env: o.env, timeout: o.timeoutMs, maxBuffer: o.maxBuffer }, (e, so, se) => { ends.push(argv[0]); res({ started: true, code: e ? (Number.isInteger(e.code) ? e.code : null) : 0, signal: (e && e.signal) || null, stdout: String(so || ''), stderr: String(se || ''), timedOut: !!(e && e.killed) }); })); } }),
    childProcess: { spawn: (...a) => { const c = cp.spawn(...a); starts.push(a); CHILDREN.push(c); kids.push(c); return c; } } });
  return { E, todos, starts, runs, shows, kids, ends, L };
}
const endKids = async (R0) => { for (const c of R0.kids) { try { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); } catch { } } await until(() => R0.kids.every((c) => c.exitCode !== null || c.signalCode !== null), 3000); };

const DATA = dirOf('data');
const store = CS.create({ dataDir: DATA, wss: fakeWss(), writer: diskWriter(), log: quiet });
const id = (await store.declare(JSON.parse(J(DECL)))).row.id;
const ENGINE0 = read('src/server/connection-engine.js');
const mutant = (from, to, tag) => M.load('src/server/connection-engine.js', edit(ENGINE0, from, to, 'src/server/connection-engine.js'), tag);
const card = (todos) => [...todos.items].reverse().find((i) => i.action && i.action.type === CE.CARD_TYPE && i.action.connection === id) || null;
const W = (cs) => { const r = store.get(id); for (const c of r.waiters) store.takeWaiter(id, c); for (const c of cs) store.noteWaiter(id, c); };
const reasons = (L) => Object.fromEntries(L.calls.map((x) => [x.cid, x.reason]));
const reset = () => rm('approve', 'approved', 'got-term', 'enter-fails', 'other-host', 'pulled', 'pulled2');
/** a whole press: the person's press (minted), the ids its button counted, the stand-in's approval → the engine's live entry ends */
async function approvedPress(R, shown, { before = null, approve = true } = {}) {
  reset();
  const t0 = Date.now();
  const s = await pressIn(() => R.E.signIn(id, { pressed: pressNow(), shown }));
  await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.code; });
  if (before) await before();
  if (approve) touch('approve');
  await until(() => { const l = R.E.live(id); return l && (l.phase === 'signed-in' || l.phase === 'ended'); }, 10000);
  if (approve) await until(() => { const r = store.get(id); return r && r.lastWake && r.lastWake.at >= t0; }, 5000);
  return s;
}

console.log('① THE SET THE BUTTON COUNTED (r11263 (1), r11266 (a)) — fixed by the hub at the press; one that waits after it goes the gated road');
const set1 = async (mod) => {
  W(['conv-a', 'conv-b']);
  const R = rig({ store, mod });
  await approvedPress(R, ['conv-a', 'conv-b', 'conv-not-waiting'], { before: async () => { store.noteWaiter(id, 'conv-late'); } });
  const c1 = card(R.todos);
  const out = { reasons: reasons(R.L), lw: store.get(id).lastWake, waiters: store.get(id).waiters, phase: (R.E.live(id) || {}).phase, card: c1 ? { phase: c1.action.phase, status: c1.status } : null };
  await endKids(R);
  return out;
};
const S1 = await set1(CE);
ok(S1.phase === 'signed-in' && S1.reasons['conv-a'] === 'connection-approved' && S1.reasons['conv-b'] === 'connection-approved' && S1.reasons['conv-late'] === 'connection-approved-auto' && !('conv-not-waiting' in S1.reasons) && S1.lw && S1.lw.dropped === 1 && S1.lw.later === 1 && S1.lw.woken === 3 && S1.waiters.length === 0,
  '① the two the button counted are woken as ATTENDED; the one that began to wait after the press by the GATED twin; the id that never waited is dropped and counted', S1);
ok(!(S1.card && S1.card.status === 'open' && S1.card.phase === 'woken'), '① (r11354 F1) every one woken — the counted two AND the later one — so no card says «not every waiting conversation was woken»: the card is closed', S1.card);
const S1f = await set1(mutant("          if (res && (res.nextTurn || res.stays || res.unwritten)) {   // r11354 F1: open only when a waiter was NOT woken now — a later one woken is in «woken»", "          if (res && (res.nextTurn || res.stays || res.later)) {   // r11354 F1: open only when a waiter was NOT woken now — a later one woken is in «woken»", 'later-opens-the-card'));
ok(!!(S1f.card && S1f.card.status === 'open' && S1f.card.phase === 'woken'), 'RED CONTROL (32763b45f: the card opened on `later`, woken or not): every one woken and the card says not every one was', S1f.card);
const S1red = await set1(mutant('    const set = (l.wakeSet || []).filter((c) => row.waiters.includes(c));', '    const set = [...row.waiters];', 'set-not-fixed'));
ok(S1red.reasons['conv-late'] === 'connection-approved', 'RED CONTROL (a set read at the delivery, not fixed at the press): the late one is woken under the attended reason', S1red.reasons);

console.log('② THE PRESS\'s OWN CHAIN (r11263 (2)) — a hub restart in the middle, or a sign-in another road confirmed: the gated twin');
const restart2 = async (mod) => {
  W(['conv-a']);
  const R = rig({ store, mod });
  reset();
  await pressIn(() => R.E.signIn(id, { pressed: pressNow(), shown: ['conv-a'] }));
  await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.code; });
  await endKids(R);   // the hub ends: its child with it
  touch('approved');  // the person approves on the provider's page meanwhile: the tool reads signed in
  const B = rig({ store, mod }), t0 = Date.now();   // the restarted hub: no press, no live entry
  const r = await B.E.read(id, 'person');
  await until(() => B.L.calls.length > 0 && ((store.get(id) || {}).lastWake || {}).at >= t0, 3000);   // …and its result on the row, which is written once the delivery answered
  const out = { read: r && r.reading && r.reading.signedIn, reasons: reasons(B.L), gated: (store.get(id).lastWake || {}).gated };
  rm('approved');
  return out;
};
const S2 = await restart2(CE);
ok(S2.read === true && S2.reasons['conv-a'] === 'connection-approved-auto' && S2.gated === true, '② after a restart a reading that says signed in wakes the waiter by the GATED twin (the press did not survive), said as such on the row', S2);
const S2red = await restart2(mutant("      if (s.signedIn === true && why !== 'sign-in-end') wakeGated(row.id, readers);", "      if (false) wakeGated(row.id, readers);", 'no-gated-road'));
ok(!('conv-a' in S2red.reasons), 'RED CONTROL (a class with no gated road): a sign-in confirmed by another road wakes nobody', S2red.reasons);

console.log('③ THE CHAIN\'s BOUND (r11263 (3)) — past it this press wakes nobody, and the card says the waiters were not woken');
const bound3 = async (mod) => {
  W(['conv-a']);
  const armed = [];
  const timers = { set: (f, ms) => { const h = { f, ms, cleared: false }; armed.push(h); return h; }, clear: (h) => { if (h) h.cleared = true; } };
  const R = rig({ store, mod, timers });
  reset();
  await pressIn(() => R.E.signIn(id, { pressed: pressNow(), shown: ['conv-a'] }));
  await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.code; });
  const b = armed.find((h) => h.ms === CE.SIGN_IN_BOUND_MS && !h.cleared);
  if (b) b.f();
  await until(() => R.E.live(id) && R.E.live(id).phase === 'ended', 5000);
  touch('approve');   // too late: the child is gone
  await new Promise((r) => setTimeout(r, 200));
  const c = card(R.todos);
  const out = { bound: !!b, why: (R.E.live(id) || {}).whyCode, calls: R.L.calls.length, phase: c && c.action.phase, waiting: store.get(id).waiters.includes('conv-a') };
  await endKids(R);
  return out;
};
const S3 = await bound3(CE);
ok(S3.bound && S3.why === 'bound' && S3.calls === 0 && S3.phase === 'endedWaiting' && S3.waiting, '③ the bound ends the child: nobody is woken, the waiter still waits, and the card says the waiting conversations were not woken', S3);
const S3red = await bound3(mutant("  const endedPhase = (l) => (l && Array.isArray(l.wakeSet) && l.wakeSet.length ? 'endedWaiting' : 'ended');", "  const endedPhase = () => 'ended';", 'ended-silent'));
ok(S3red.phase === 'ended', 'RED CONTROL (a class whose «ended» card says nothing of the waiters): the card is silent about them', S3red);

console.log('④ ONCE, the grant read again at the delivery (r11263 (4)); NOTHING TAKEN AND LOST (r11266 (c))');
const once4 = async (mod, { admits = (cid, c) => c !== 'conv-revoked', stashOk = true, refuse = new Set() } = {}) => {
  W(['conv-a', 'conv-revoked', 'conv-lost']);
  const L = ladder({ refuse, stashOk });
  const R = rig({ store, mod, L, admits });
  await approvedPress(R, ['conv-a', 'conv-revoked', 'conv-lost']);
  touch('approved');
  await R.E.read(id, 'person');   // another road reads signed in again: nothing woken twice
  await new Promise((r) => setTimeout(r, 100));
  const out = { calls: L.calls.map((x) => x.cid), waiters: store.get(id).waiters, lw: store.get(id).lastWake };
  await endKids(R); rm('approved');
  return out;
};
const S4 = await once4(CE, { refuse: new Set(['conv-lost']), stashOk: false });
ok(S4.calls.filter((c) => c === 'conv-a').length === 1 && !S4.calls.includes('conv-revoked') && S4.waiters.includes('conv-revoked') && S4.waiters.includes('conv-lost') && !S4.waiters.includes('conv-a'),
  '④ conv-a is woken ONCE (the second reading finds it gone); the conversation the grant no longer admits is not woken and still waits; one refused and not kept stays waiting (nothing taken and lost)', S4);
const S4once = await once4(mutant("    const left = typeof store.takeWaiter === 'function' ? await store.takeWaiter(row.id, conversation) : null;", '    const left = { ok: true };', 'never-taken'));
ok(S4once.calls.filter((c) => c === 'conv-a').length === 2, 'RED CONTROL (a class that never takes a woken waiter): the next reading wakes it again', S4once.calls);
const S4grant = await once4(mutant("    if (admitted !== true) return { done: 'stays', why: admitted === false ? 'not_granted' : 'not_running' };", '    if (false) return null;', 'grant-unread'));
ok(S4grant.calls.includes('conv-revoked'), 'RED CONTROL (a class that does not read the grant again): the conversation the grant no longer admits is woken', S4grant.calls);
const S4lost = await once4(mutant("    const back = typeof store.noteWaiter === 'function' && store.noteWaiter(row.id, conversation) === true;   // r11266 (c): nothing taken and lost", '    const back = true;', 'taken-and-lost'), { refuse: new Set(['conv-lost']), stashOk: false });
ok(!S4lost.waiters.includes('conv-lost'), 'RED CONTROL (a class that does not put back a waiter told nothing and kept nowhere): one refused and not kept is lost', S4lost.waiters);

console.log('⑤ A REFUSED WAKE (r11263 (5)) — kept for that conversation\'s next turn and SAID on the card');
const refused5 = async (mod) => {
  W(['conv-a', 'conv-capped']);
  const L = ladder({ refuse: new Set(['conv-capped']) });
  const R = rig({ store, mod, L });
  await approvedPress(R, ['conv-a', 'conv-capped']);
  const c = card(R.todos);
  const out = { phase: c && c.action.phase, status: c && c.status, detail: c && c.detail, stashed: L.stashed.map((x) => x.cid), lw: store.get(id).lastWake, waiters: store.get(id).waiters };
  await endKids(R);
  return out;
};
const S5 = await refused5(CE);
ok(S5.phase === 'woken' && S5.status === 'open' && /Woken: 1\. At their next turn: 1\./.test(S5.detail || '') && S5.stashed.includes('conv-capped') && S5.lw.nextTurn === 1 && !S5.waiters.includes('conv-capped'),
  '⑤ the refused wake rides its conversation\'s next turn (kept: it leaves the waiters) and the card stays open saying «Woken: 1. At their next turn: 1.»', S5);
const S5red = await refused5(mutant("          if (res && (res.nextTurn || res.stays || res.unwritten)) {   // r11354 F1: open only when a waiter was NOT woken now — a later one woken is in «woken»\n            const r0 = store.get(id); if (r0) card(r0, 'woken', { woken: res.woken, next: res.nextTurn, stays: res.stays, later: res.later, unwritten: res.unwritten }); }\n          else cardDone(id);", '          cardDone(id);', 'unsaid'));
ok(S5red.status === 'done', 'RED CONTROL (a class that closes the card whatever the wake): the refusal is said nowhere on the card', S5red);

console.log('⑥ ONE CHILD A CONNECTION (r11266 (b)) — a second press joins, changes no set; a close that did not sign in wakes nobody');
const join6 = async (mod) => {
  W(['conv-a', 'conv-b']);
  const R = rig({ store, mod });
  reset();
  await pressIn(() => R.E.signIn(id, { pressed: pressNow(), shown: ['conv-a'] }));
  await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.code; });
  const again = await pressIn(() => R.E.signIn(id, { pressed: pressNow(), shown: ['conv-a', 'conv-b'] }));
  const joinedPhase = ((card(R.todos) || {}).action || {}).phase || null;   // read NOW: the stand-in For-you store redraws the same item in place
  touch('approve');
  await until(() => { const l = R.E.live(id); return l && l.phase === 'signed-in'; }, 10000);
  await new Promise((r) => setTimeout(r, 100));
  const out = { again, starts: R.starts.length, joined: joinedPhase, reasons: reasons(R.L) };
  await endKids(R);
  return out;
};
const S6 = await join6(CE);
ok(S6.again && S6.again.ok === true && S6.again.joined === true && S6.starts === 1 && S6.joined === 'joined' && S6.reasons['conv-a'] === 'connection-approved' && S6.reasons['conv-b'] === 'connection-approved-auto',
  '⑥ one child a connection: a second press while it waits JOINS it (said on the card), nothing more started; the set stays the first press\'s (conv-b, posted only by the second, goes the gated road)', S6);
const S6red = await join6(mutant("    if (was && (was.child || was.phase === 'starting' || ALIVE.includes(was.phase))) { was.joined", "    if (false) { was.joined", 'two-children'));
ok(S6red.starts === 2, 'RED CONTROL (a class without the held check): a second press starts a second child', S6red.starts);
const fail6 = async (mod) => {
  W(['conv-a']);
  const R = rig({ store, mod });
  reset(); touch('enter-fails');
  await pressIn(() => R.E.signIn(id, { pressed: pressNow(), shown: ['conv-a'] }));
  await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.code; });
  touch('approve');
  await until(() => { const l = R.E.live(id); return l && l.phase === 'ended'; }, 10000);
  const c = card(R.todos);
  const out = { calls: R.L.calls.length, phase: c && c.action.phase, waiting: store.get(id).waiters.includes('conv-a') };
  await endKids(R); rm('enter-fails');
  return out;
};
const S6f = await fail6(CE);
ok(S6f.calls === 0 && S6f.phase === 'endedWaiting' && S6f.waiting, '⑥ a close that did not sign in (the tool exited 1) wakes nobody and the card says so; the waiter still waits', S6f);

console.log('⑦ THE RESULT STANDS ON THE ROW (r11266 (d)); THE BUTTON\'s WORDS for none, one and many (r11266 (e)); the agent\'s words the hub\'s own');
{
  const row = store.get(id);
  const pub = require('../src/connection-model.js').publicRow(row);
  ok(!!pub && !!pub.lastWake && Number.isFinite(pub.lastWake.at) && Array.isArray(pub.waiterIds) && !('conversations' in pub.lastWake), '⑦ the last wake\'s result (counts and when, no conversation\'s name) and the waiters\' ids ride the row the page reads', pub && { lastWake: pub.lastWake, waiterIds: pub.waiterIds });
  const disk = JSON.parse(fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8')).connections.find((r) => r.id === id);
  ok(!!disk && !!disk.lastWake && disk.lastWake.woken >= 0, '⑦ …and it is ON THE FILE (it does not vanish with the card)', disk && disk.lastWake);
  const MD = read('src/lib/connections-dialog-model.js'), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const KEYS = ['Renew · wakes 1 waiting conversation once approved (starts a turn)', 'Renew · wakes {n} waiting conversations once approved (starts a turn each)', 'Sign in · wakes 1 waiting conversation once approved (starts a turn)', 'Sign in · wakes {n} waiting conversations once approved (starts a turn each)', 'After the last approval: woken {woken}, at their next turn {next}, still waiting {stays}.'];
  const worded = KEYS.every((k) => MD.includes(`t('${k}'`) && ZH.includes(J(k) + ':') && JA.includes(J(k) + ':'));
  ok(worded && MD.includes("if (k === 0) return '';") && MD.includes("k === 1 ? t('Renew · wakes 1 waiting conversation once approved (starts a turn)')"), '⑦ the button says ONE as one (no plural), many with its count, and NONE with no count (the dialog\'s own words) — each in zh and ja');
  const text = (ENGINE0.match(/const wakeText = \(row\) => `([^`]*)`;/) || [])[1] || '';
  ok(!!text && text.includes('${row.label}') && !/\$\{(?!row\.label\})/.test(text), '⑦ the words to the agent are the hub\'s own: the person\'s label and fixed sentences — nothing the tool printed', text);
  // r11354 F2 / 主开发 r11381 — THE ROW SAYS WHAT THE HUB KNOWS AND NAMES NOBODY: a wake by the gated twin says a status check found it
  // signed in (true on every gated road: a Check, an agent's report, the first read after a restart, a sign-in from the person's own terminal)
  const fillW = (k, pp) => k.replace(/\{(\w+)\}/g, (_, w) => String(pp[w]));
  const GK = 'When a status check found it signed in: woken {woken}, at their next turn {next}, still waiting {stays}.';
  const valueOf = (src, key) => { const m = src.match(new RegExp(J(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': ("(?:[^"\\\\]|\\\\.)*")')); return m ? JSON.parse(m[1]) : null; };
  const namesNobody = (s) => !!s && !/press|action|did not start|按下|操作|押/i.test(s);
  const gw = CDM.lastWakeWords({ at: 1, gated: true, woken: 1, nextTurn: 0, stays: 0 }, fillW);
  const zhV = valueOf(ZH, GK), jaV = valueOf(JA, GK);
  ok(gw === 'When a status check found it signed in: woken 1, at their next turn 0, still waiting 0.' && zhV === '状态检查发现已登录时：已唤醒 {woken}，下一轮时 {next}，仍在等待 {stays}。' && !!jaV && /状態チェック/.test(jaV) && namesNobody(gw) && namesNobody(zhV) && namesNobody(jaV),
    '⑦ (主开发 r11381) the gated twin\'s result says a status check found it signed in — the words read in en, and the zh and ja VALUES read, none naming a press or anyone\'s act', { gw, zhV, jaV });
  const was = ['After a sign-in VibeSpace did not start: woken {woken}, at their next turn {next}, still waiting {stays}.', 'Later, not by your press: woken {woken}, at their next turn {next}, still waiting {stays}.', '之后（并非由你的按下）：已唤醒 {woken}，下一轮时 {next}，仍在等待 {stays}。', '後で（あなたの操作によるものではなく）：起こした {woken}、次のターンで {next}、まだ待機中 {stays}。'];
  ok(was.every((s) => !namesNobody(s)), 'RED CONTROL (the words of 32763b45f and 44ccd6cc8, en / zh / ja): each names a press, an act or a start the hub cannot know — refused by the same check');
  const ROUTE = read('src/routes/connections.js');
  // r11274 (i): THE LABEL INSIDE THE WAKE's WORDS IS THE PERSON's — written only through the owner's page doors (every bearer refused);
  // the agent's door (src/server/connection-door.js, the CLI vibespace-connection) lists, runs, requests and reports, never writes one
  ok(ROUTE.includes("app.post('/api/connections', act((req) => store.declare(body(req))));") && ROUTE.includes("app.put('/api/connections/:id', act(async (req) => { const was = store.get(req.params.id); const r = await store.edit(req.params.id, body(req));")
    && ROUTE.includes('  const act = (fn, { evenOff = false } = {}) => async (req, res) => {\n    if (!owner(req, res)) return;') && ROUTE.includes('const why = WO.ownerPageWhy(req);')
    && !/\.(declare|edit)\(/.test(read('src/server/connection-door.js')), '⑦ the label is written only through the person\'s page doors (POST /api/connections, PUT /api/connections/:id — act → owner: every bearer refused); the agent\'s door writes none');
  const door = ROUTE.slice(ROUTE.indexOf("app.post('/api/connections/:id/sign-in'"), ROUTE.indexOf("app.post('/api/connections/:id/sign-in/stop'"));
  ok(/^app\.post\('\/api\/connections\/:id\/sign-in', async \(req, res\) => \{\s*if \(pressBearer\(req\.headers\)\) return/.test(door) && ROUTE.includes('const { pressBearer } = WO;') && door.includes('const press = WO.pressOf(req);') && door.includes('pressed: press'), '⑦ the sign-in door refuses every bearer FIRST, then mints the press, which rides to the engine');
}

const held5 = async (mod) => {
  W(['conv-a', 'conv-capped']);
  const L = ladder({ refuse: new Set(['conv-capped']), stashAnswer: { stored: false, why: 'the stand-in stash is held', taken: true } });
  const R = rig({ store, mod, L });
  await approvedPress(R, ['conv-a', 'conv-capped']);
  touch('approved');
  await R.E.read(id, 'person');   // a further reading that says signed in
  await new Promise((r) => setTimeout(r, 150));
  const out = { capped: L.calls.filter((x) => x.cid === 'conv-capped').length, waiters: store.get(id).waiters, nextTurn: (store.get(id).lastWake || {}).nextTurn, said: LOGS.some((l) => /the wake of conv-capped waits for its next turn in memory only/.test(l)) };
  await endKids(R); rm('approved');
  return out;
};
const S5h = await held5(CE);
ok(S5h.capped === 1 && !S5h.waiters.includes('conv-capped') && S5h.said, '⑤ a refused wake the stash keeps in MEMORY only («taken, not on disk») is kept for that turn: the waiter stays out, a further reading delivers nothing, the journal says it', S5h);
const S5hred = await held5(mutant("    if (st && (st.stored !== false || st.taken || st.kept)) return", "    if (st && st.stored !== false) return", 'memory-stash-put-back'));
ok(S5hred.capped === 2, 'RED CONTROL (a class that reads «taken, not on disk» as a refusal): the waiter is put back and the next reading delivers to it again', S5hred);

// r11354 S1: the wake refused and kept nowhere, and its PUT-BACK refused too (the store's answer read): on no list — counted «not written», never «still waiting»
const unlisted5 = async (mod) => {
  W(['conv-x']);
  const L = ladder({ refuse: new Set(['conv-x']), stashOk: false });
  const R = rig({ store, mod, L, putBack: false });
  touch('approved');
  await R.E.read(id, 'person');
  await new Promise((r) => setTimeout(r, 150));
  const out = { calls: L.calls.length, waiting: store.get(id).waiters.includes('conv-x'), lw: store.get(id).lastWake || {} };
  await endKids(R); rm('approved');
  return out;
};
const S5u = await unlisted5(CE);
ok(S5u.calls === 1 && !S5u.waiting && S5u.lw.stays === 0 && S5u.lw.unwritten === 1 && LOGS.some((l) => /the wake of conv-x was not delivered and could not be put back/.test(l)),
  '⑤ (r11354 S1) a refused wake whose put-back the store refused: the row counts it «not written» (never «still waiting»), the journal says it', S5u);
const S5ured = await unlisted5(mutant("    const back = typeof store.noteWaiter === 'function' && store.noteWaiter(row.id, conversation) === true;   // r11266 (c): nothing taken and lost", "    const back = (typeof store.noteWaiter === 'function' && store.noteWaiter(row.id, conversation), true);", 'put-back-unread'));
ok(S5ured.lw.stays === 1 && !S5ured.lw.unwritten, 'RED CONTROL (r11381 (4): the put-back\'s answer not read): the row says «still waiting 1» for a conversation on no list', S5ured);
// r11381 (2): the CARD's detail accounts for its headline where the only remainder is a waiter the list could not take back
{
  W(['conv-x']);
  const L = ladder({ refuse: new Set(['conv-x']), stashOk: false });
  const R = rig({ store, L, putBack: false });
  await approvedPress(R, ['conv-x']);
  const c = card(R.todos);
  ok(!!c && c.status === 'open' && c.action.phase === 'woken' && /Still waiting: 0\./.test(c.detail || '') && /Not woken because VibeSpace could not write the waiting list: 1\./.test(c.detail || '')
    && Array.isArray(c.i18n && c.i18n.detail) && c.i18n.detail.some((d) => d.key === 'Not woken because VibeSpace could not write the waiting list: {n}.' && d.params && d.params.n === 1),
    '⑤ (r11381 (2)) the card stays open for the one not written back, and its detail says so — «Not woken because VibeSpace could not write the waiting list: 1.» (its own key, the row\'s words)', c && { phase: c.action.phase, detail: c.detail });
  await endKids(R);
}

console.log('⑧ A WAITER IS NEVER DELIVERED TWICE (r11274 (g)) — its leaving written BEFORE the delivery; not written ⇒ nothing delivered, counted with that cause');
const twice8 = async (mod) => {
  W(['conv-a']);
  const R = rig({ store, mod });
  const n = () => R.L.calls.filter((x) => x.cid === 'conv-a').length;
  touch('approved');
  WR.fail = true;   // the disk takes nothing
  await R.E.read(id, 'person');   // a reading says signed in: the gated wake
  await new Promise((r) => setTimeout(r, 150));
  const failed = { calls: n(), waiting: store.get(id).waiters.includes('conv-a'), lw: store.get(id).lastWake };
  WR.fail = false;   // the disk takes again
  await R.E.read(id, 'person');   // the next reading (a Check now; the woken conversation's own read would be one)
  await new Promise((r) => setTimeout(r, 150));
  const after = n();
  await R.E.read(id, 'person');   // and one more
  await new Promise((r) => setTimeout(r, 150));
  const out = { failed, after, end: n(), waiters: store.get(id).waiters, reason: reasons(R.L)['conv-a'] || null };
  WR.fail = false; await endKids(R); rm('approved');
  return out;
};
const S8 = await twice8(CE);
ok(S8.failed.calls === 0 && S8.failed.waiting && S8.failed.lw && S8.failed.lw.stays === 1 && S8.failed.lw.unwritten === 1 && S8.after === 1 && S8.end === 1 && !S8.waiters.includes('conv-a') && S8.reason === 'connection-approved-auto',
  '⑧ where its leaving cannot be written nothing is delivered (it still waits, counted «still waiting 1», cause «not written 1»); once the disk takes again the next reading wakes it ONCE; a further reading delivers nothing', S8);
const S8red = await twice8(mutant("    if (!left || left.ok !== true) return left && left.why === 'not_waiting' ? { done: 'gone' } : { done: 'stays', why: 'not_written' };", "    if (left && left.why === 'not_waiting') return { done: 'gone' };", 'delivered-unwritten'));
ok(S8red.end >= 2, 'RED CONTROL (a class that delivers whatever the store answers): the waiter whose leaving was not written is delivered again at the next reading', S8red);
{
  const words = CDM.lastWakeWords({ at: 1, gated: true, woken: 0, nextTurn: 0, stays: 1, unwritten: 1 }, (k, p) => k.replace(/\{(\w+)\}/g, (_, w) => String(p[w])));
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js'), K = 'Not woken because VibeSpace could not write the waiting list: {n}.';
  ok(words.endsWith('Not woken because VibeSpace could not write the waiting list: 1.') && ZH.includes(J(K) + ':') && JA.includes(J(K) + ':'), '⑧ the row says the cause beside the counts (en / zh / ja)', words);
}

console.log('⑨ A CONVERSATION WHOSE OWN READ SAYS «SIGNED IN» IS NOT WOKEN FOR WHAT IT JUST READ (r11274 (h)) — it leaves with no delivery; the others go gated');
const reader9 = async (mod) => {
  W(['conv-a', 'conv-b']);
  const R = rig({ store, mod });
  touch('approved');
  const rep = await R.E.agentReport(id, { kind: 'failed', conversation: 'conv-a', conversationName: 'Stand-in A' });   // conv-a's own read
  await new Promise((r) => setTimeout(r, 150));
  const first = { state: rep && rep.state, calls: R.L.calls.map((x) => x.cid), reasons: reasons(R.L), waiters: store.get(id).waiters };
  W(['conv-a', 'conv-b']);
  const again = await R.E.agentReport(id, { kind: 'failed', conversation: 'conv-a', conversationName: 'Stand-in A' });   // inside the minute: the kept reading
  await new Promise((r) => setTimeout(r, 150));
  const out = { first, kept: { state: again && again.state, calls: R.L.calls.length, waiters: store.get(id).waiters } };
  await endKids(R); rm('approved');
  return out;
};
const S9 = await reader9(CE);
ok(S9.first.state === 'signed in' && !S9.first.calls.includes('conv-a') && S9.first.reasons['conv-b'] === 'connection-approved-auto' && S9.first.waiters.length === 0,
  '⑨ the reader leaves the waiters with no delivery (it has the answer inside its turn); the other waiter is woken by the gated twin', S9.first);
ok(S9.kept.state === 'signed in' && S9.kept.calls === S9.first.calls.length && J(S9.kept.waiters) === J(['conv-b']),
  '⑨ …and where its read is answered by the kept reading (inside the minute), the reader leaves too and nobody is woken (no reading was made)', S9.kept);
const S9red = await reader9(mutant('  const answered = async (id, c, readers) => { if (!readers || !readers.some(([who, mark]) => isNow(who, mark) === c)) return false;', '  const answered = async (id, c, readers) => { if (true) return false;', 'reader-woken'));
ok(S9red.first.calls.includes('conv-a'), 'RED CONTROL (a class whose reading does not know its reader): the conversation is woken for the answer it just read', S9red.first);

console.log('⑩ r11422 (A1) — A CALLER THE READING REFUSED WAITS, AND THE PRESS THAT COUNTS IT WAKES IT (the money unmoved: attended only by that press)');
const refused10 = async (mod) => {
  W([]);
  const R = rig({ store, mod });
  const n = R.E.noteRefused(id, { conversation: 'conv-r' });   // what the door calls on approval_needed, after the grant admitted the caller
  const counted = [...store.get(id).waiters];
  await approvedPress(R, counted);
  const out = { noted: n, counted, reasons: reasons(R.L), waiters: store.get(id).waiters, lw: store.get(id).lastWake };
  await endKids(R);
  return out;
};
const S10 = await refused10(CE);
ok(S10.noted && S10.noted.waiting === true && J(S10.counted) === J(['conv-r']) && S10.reasons['conv-r'] === 'connection-approved' && S10.waiters.length === 0 && !!S10.lw && S10.lw.woken === 1,
  '⑩ the refused caller is a waiter, the press\'s button COUNTS it (the person reads the turn it starts), and that press wakes it as ATTENDED — the wake\'s road as for any waiter', S10);
const S10red = await refused10(mutant('    const waiting = store.noteWaiter(row.id, String(conversation)) === true;', '    const waiting = false;', 'refused-not-noted'));
ok(!('conv-r' in S10red.reasons) && S10red.counted.length === 0, 'RED CONTROL (a refusal that notes nobody): the press counts nobody and the refused caller is never woken', S10red);

// B-8ab4 F6 (主开发 r12569 / r12573): A WAITER PUT BACK AT THE BOUND IS OWED AGAIN. The real writer over the stand-in thread HOLDS the
// leaving's write in flight past durable()'s bound (300 ms): takeWaiter answers not_written and puts the conversation back in memory.
// Once every job owed has landed, the FILE holds it, and a store opened again from that file finds it waiting (a restart's read).
// RED: the train's put-back (memory and mirror only): the held job lands the document made without it, and the reopened store has
// no such waiter: the sign-in's approval would never wake it
{
  const SWm = require('../src/store-writer.js');
  const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'f6-stand'));
  const F6 = async (Mod, tag) => {
    const d = path.join(ROOT, 'f6-' + tag), file = path.join(d, 'connections.json');
    fs.mkdirSync(d, { recursive: true });
    const W = SWm.create({ log: quiet, workerPath: SAND.path, durableMs: 300 });
    try {
      // r12624 / r12712: the store's own asks of the writer are counted while noteWaiter and takeWaiter run — its durable() waits and
      // its urgent hand-overs (the test's own W.durable() calls are not the store's and are not counted)
      const noted = { durable: 0, urgent: 0 }, calls = { durable: 0, urgent: 0 }; let into = null;
      const Wc = { ...W, durable: (f, o) => { if (into) into.durable++; return W.durable(f, o); }, dirty: (f, o) => { if (into && o && o.urgent) into.urgent++; return W.dirty(f, o); } };
      const st = Mod.create({ dataDir: d, wss: fakeWss(), writer: Wc, log: quiet });
      const rid = (await st.declare(JSON.parse(J(DECL)))).row.id;
      into = noted; st.noteWaiter(rid, 'conv-f6'); into = null;
      const first = await W.durable(file, { timeoutMs: 10000 });
      SAND.clearApplied('connections.json'); SAND.holdUntil('connections.json');
      into = calls;
      const r = await st.takeWaiter(rid, 'conv-f6');   // the leaving's landing passes the 300 ms bound with its job held in flight
      into = null;
      const held = SAND.applied('connections.json').includes('hold'), mem = st.get(rid).waiters.slice();
      SAND.unhold('connections.json');
      const landed = await W.durable(file, { timeoutMs: 10000 });   // every job owed NOW has landed
      const onDisk = ((JSON.parse(fs.readFileSync(file, 'utf8')).connections || []).find((x) => x.id === rid) || {}).waiters || null;
      const again = Mod.create({ dataDir: d, wss: fakeWss(), writer: diskWriter(), log: quiet }).get(rid);
      return { first, r, held, mem, landed, onDisk, reopened: again ? again.waiters : null, noted, calls };
    } finally { SAND.unhold('connections.json'); try { W.stop(); } catch { } }
  };
  const f6 = await F6(CS, 'tree');
  ok(f6.first === true && f6.held && f6.r && f6.r.ok === false && f6.r.why === 'not_written' && f6.mem.includes('conv-f6') && f6.landed === true
    && Array.isArray(f6.onDisk) && f6.onDisk.includes('conv-f6') && Array.isArray(f6.reopened) && f6.reopened.includes('conv-f6'),
    'B-8ab4 F6 (r12573): a leaving held in flight past its bound answers not_written and the conversation waits again — and once both jobs landed the FILE holds it: a store opened again from it finds it waiting (the approval still wakes it after a restart)', f6);
  const CS_SRC = fs.readFileSync(path.join(REPO, 'src/server/connections-store.js'), 'utf8');
  const PUT = 'sync.set(now0.id, mirror(now0)); land({ wait: false }); }';
  const TRAIN = M.load('src/server/connections-store.js', anchored(CS_SRC, PUT, 'sync.set(now0.id, mirror(now0)); }', 'f6-train-putback'), 'f6-train-putback');   // stale-pins: kept — the put-back as the train has it, planted back as the red control
  const f6r = await F6(TRAIN, 'red');
  ok(CS_SRC.includes(PUT) && f6r.held && f6r.r && f6r.r.why === 'not_written' && f6r.mem.includes('conv-f6') && Array.isArray(f6r.onDisk) && !f6r.onDisk.includes('conv-f6') && Array.isArray(f6r.reopened) && !f6r.reopened.includes('conv-f6'),
    'RED CONTROL (B-8ab4 F6, the train\'s put-back — memory and mirror only): the held job lands the document made WITHOUT the conversation; a store opened again from the file has no such waiter', f6r);
  // 主开发 r12624 / r12712: a landing whose promise nothing reads is an act NOBODY waits on — handed by the writer's road for it (urgent,
  // the writer's next write), never through a durable() whose 60 s wait no one reads: the put-back, and beside it noteWaiter (one of the
  // five ruled in). RED: record 4128's form of both (`land();`, awaited by nobody) opens those waits
  ok(f6.calls.durable === 1 && f6.calls.urgent === 1 && f6.noted.durable === 0 && f6.noted.urgent === 1,
    'B-8ab4 F6 (r12624 / r12712): takeWaiter asks durable() once (the leaving, whose answer it reads) and hands the put-back as an urgent act; noteWaiter hands its change as an urgent act and asks no durable()', { calls: f6.calls, noted: f6.noted });
  const NOTE = 'while (r.waiters.length > CM.LIMITS.waiters) r.waiters.shift();\n      sync.set(r.id, mirror(r)); land({ wait: false });';
  const AWAITED = M.load('src/server/connections-store.js', anchored(anchored(CS_SRC, PUT, 'sync.set(now0.id, mirror(now0)); land(); }', 'f6-putback-awaited'), NOTE, 'while (r.waiters.length > CM.LIMITS.waiters) r.waiters.shift();\n      sync.set(r.id, mirror(r)); land();', 'f6-note-awaited'), 'f6-awaited');   // stale-pins: kept — record 4128's put-back and noteWaiter, planted back as the red control
  const f6w = await F6(AWAITED, 'awaited');
  ok(f6w.calls.durable === 2 && f6w.calls.urgent === 0 && f6w.noted.durable === 1 && f6w.noted.urgent === 0 && Array.isArray(f6w.onDisk) && f6w.onDisk.includes('conv-f6'),
    'RED CONTROL (r12624 / r12712): record 4128\'s form (land(), awaited by nobody) opens a SECOND durable() wait at the put-back and one at noteWaiter — the leg sees both (the waiter still reaches the file)', { calls: f6w.calls, noted: f6w.noted });
}

console.log('⑪ (B-574d, 主开发 r16329) THE SPEND LEDGER\'S OWN WRITE: the gated twin waits for it BEFORE its waiter leaves the list on disk — a hub that ends in the wait loses no wake');
{
  let folder = 0;
  // the reading's answer is given in this process (no child: what is on trial is the wait behind it), and what follows a reading or a landing is
  // promises and synchronous writes alone, so a scene looks after some turns of the loop, not after a time; each RED CONTROL looks through the same window
  const run = async () => ({ started: true, code: 0, signal: null, stdout: J({ standin_holder: 'standin-holder', standin_ticket: 'standin-t1' }), stderr: '', timedOut: false });
  const turns = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
  const waiting11 = () => ((JSON.parse(fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8')).connections || []).find((x) => x.id === id) || {}).waiters || [];
  /** a reading says signed in while every booked turn is used and the ledger's write is on its way: what a hub KILLED there would find on disk;
   *  then `end`. The stand-in ladder waits for the landing as the hub's does, unless it is told that its caller did */
  const held11 = async (mod, end) => {
    W(['conv-a']); reset();
    const SG = require('../src/server/spend-guard.js'), H = ledgerHold(path.join(ROOT, 'l11-' + (++folder))), L = ladder(), say = L.deliverToConversation, inLadder = [];
    L.deliverToConversation = async (cid, text, o) => { inLadder.push(o.atLanding); if (o.atLanding !== false) await SG.whenLedgerLands(5000); return H.free() > 0 ? say(cid, text, o) : { ok: false, refused: 'spend', why: 'ledger-unwritten' }; };
    H.useUp(); const R = rig({ store, mod, L, run }); await R.E.read(id, 'person'); await turns();
    const out = { onDisk: waiting11(), asked: inLadder.length }, had = store.get(id).lastWake; end(H); await until(() => (store.get(id).lastWake || {}).at !== (had || {}).at || inLadder.length > out.asked, 1000); await turns();
    Object.assign(out, { reasons: reasons(L), told: inLadder.join(), stashed: L.stashed.length, waits: [...store.get(id).waiters], after: waiting11() });
    H.guard.endLandingWaits(); return out;
  };
  const a = await held11(CE, (H) => H.land());
  ok(J(a.onDisk) === J(['conv-a']) && a.asked === 0 && a.reasons['conv-a'] === 'connection-approved-auto' && a.told === 'false' && a.waits.length === 0,
    '⑪ held for the write: the waiter stays on the list on disk (a hub killed there wakes it after its start); the landing takes it off and wakes it once, by the gated twin', a);
  const b = await held11(CE, (H) => H.guard.endLandingWaits());
  ok(J(b.onDisk) === J(['conv-a']) && b.asked === 0 && J(b.waits) === J(['conv-a']) && J(b.after) === J(['conv-a']) && b.stashed === 0, '⑪ the hub is told to stop in that wait: nobody is taken off the list — the first reading after its start wakes it', b);
  const c = await held11(CE, (H) => H.refuse('ENOSPC'));
  ok(c.asked === 0 && c.told === 'false' && c.stashed === 1 && c.waits.length === 0, '⑪ the write FAILS: as at every hold — its words go to that conversation\'s next turn, at once', c);
  const GATE = "    if (!isPress(pressed)) { const SG = require('./spend-guard.js'); await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return { done: 'stays', why: 'not_running' }; }\n";
  const inside = M.load('src/server/connection-engine.js', edit(edit(ENGINE0, GATE, '', 'src/server/connection-engine.js'), "{ spendReason: 'connection-approved-auto', atLanding: false, owesLift: true }", "{ spendReason: 'connection-approved-auto' }", 'src/server/connection-engine.js'), 'waits-with-its-waiter-taken');
  const x = await held11(inside, (H) => H.land());
  ok(x.onDisk.length === 0 && x.asked === 1, 'RED CONTROL (the wait inside the delivery): the waiter is off the list on disk while its words are in memory alone — a hub that ends there loses the wake for good', x);
  const y = await held11(mutant('await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return', 'await SG.whenLedgerHasRoom(); if (false) return', 'taken-at-the-stop'), (H) => H.guard.endLandingWaits());
  ok(y.waits.length === 0, 'RED CONTROL (a stopping hub that goes on): it takes the waiter off the list and leaves its words to a stash whose last write may be over', y);
  /** the stop has begun and a turn may still be let go: a reading that says signed in arrives in it */
  const stopped11 = async (mod) => { W(['conv-a']); reset(); const H = ledgerHold(path.join(ROOT, 'l11-' + (++folder))), L = ladder(); H.guard.endLandingWaits(); const R = rig({ store, mod, L, run }); await R.E.read(id, 'person'); await turns(); const out = { free: H.free(), waits: [...store.get(id).waiters], after: waiting11(), reasons: reasons(L) }; return out; };
  const z = await stopped11(CE), zx = await stopped11(mutant('await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return', 'if (!(await SG.whenLedgerHasRoom()) && SG.hubEnds()) return', 'the-stop-with-room'));
  ok(z.free > 0 && J(z.waits) === J(['conv-a']) && J(z.after) === J(['conv-a']) && J(z.reasons) === '{}', '⑪ the stop has begun while turns may still be let go: nobody is taken off the list either', z);
  ok(zx.waits.length === 0, 'RED CONTROL (the stop asked only behind a wait that ended): with room left the waiter is taken off the list of a hub that is ending', zx);
  /** B-54e3 c3a (M4): the ladder says whose turn it is (conversation-deliver whenItsTurn, its own wait: test-spend-looks-turns); `end`: that turn comes, or the hub is told to stop */
  const inLine = async (mod, stops) => {
    W(['conv-a']); reset(); const H = ledgerHold(path.join(ROOT, 'l11-' + (++folder))), L = ladder(), asked = []; let comes = null; L.whenItsTurn = (cid, reason) => { asked.push(`${cid} ${reason}`); return new Promise((r) => { comes = r; }); };
    const R = rig({ store, mod, L, run }); await R.E.read(id, 'person'); await turns(); const out = { onDisk: waiting11(), asked: asked.join(), early: L.calls.length };
    if (stops) H.guard.endLandingWaits(); if (comes) comes(); await until(() => L.calls.length > 0 || stops, 1000); await turns(); return { ...out, reasons: reasons(L), waits: [...store.get(id).waiters], after: waiting11() };
  };
  const p = await inLine(CE, false), q = await inLine(CE, true), LINE = "    if (!isPress(pressed)) { const d = (() => { try { return getDeliver(); } catch { return null; } })(); if (d && typeof d.whenItsTurn === 'function') {";
  ok(J(p.onDisk) === J(['conv-a']) && p.asked === 'conv-a connection-approved-auto' && p.early === 0 && p.reasons['conv-a'] === 'connection-approved-auto' && p.waits.length === 0, '⑪ another turn is out on its account: the waiter stays on the list on disk until its own comes, then it is woken once', p);
  ok(q.early === 0 && J(q.reasons) === '{}' && J(q.waits) === J(['conv-a']) && J(q.after) === J(['conv-a']), '⑪ the hub is told to stop in that wait: nobody is taken off the list', q);
  const px = await inLine(mutant(LINE, LINE.replace('!isPress(pressed)', 'false'), 'no-line'), false), qx = await inLine(mutant("if (require('./spend-guard.js').hubEnds()) return { done: 'stays', why: 'not_running' }; } }", '} }', 'line-taken-at-the-stop'), true);
  ok(px.onDisk.length === 0 && px.early === 1 && qx.waits.length === 0, 'RED CONTROLS (nobody asks whose turn it is; a stopping hub that goes on): the waiter is off the list on disk while its wake is refused, or while the hub ends', { px, qx });
}

for (const c of CHILDREN) { try { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); } catch { } }
report();
