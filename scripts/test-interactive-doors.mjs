#!/usr/bin/env node
// THE FRAMES OF THE SCREEN VIEW (src/ws-handler.js, src/server/interactive-door.js, src/server/interactive-session.js; row B-1c52: the third
// mode, Chat (interactive)): the tree's own socket handler over stand-in sockets; behind it the real wrapper with the stand-in for Claude
// Code. No program of a vendor is started.
//   ① a page looks: a whole screen, then what changes; it looks away or closes: nothing more; two views of one page
//   ② keys: a person's page alone, by their own frame; while a plan plays, after the end, too many of them, on a screen that is gone: refused
//     by name, and what was typed behind a refused key with it; keys go in one behind the other
//   ③ the old terminal input, and a conversation without a screen: neither reaches the program; who sent the old input is told, once
//   ④ a page that reads too slowly gets no queue, but one whole screen when it has read; a wrapper that says nothing is said to be silent
//     a conversation that ends, whose record is still being read, or which is gone: what its door says, and that who looks away has looked away
//   ⑤ a row is passed on unread; no row of a screen, no key, in any line of the hub's log or of the wrapper's
//   ⑥ RED: the door without its question for the person, and without its rule of order; the half that sends to a page that does not read
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endScratchAtExit, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { screenLine, wrapped } from './lib/interactive-wrapped.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const W = require('../src/interactive-words.js'), WSH = require('../src/ws-handler.js'), HUB = require('../src/server/interactive-session.js');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-doors'); endScratchAtExit(ROOT);
const SID = 'made-one', SECRET_ROW = 'you: go Y';

// ── the hub's own output is read: ⑤ judges it whole ──
const said = []; for (const k of ['log', 'warn', 'error']) { const own = console[k].bind(console); console[k] = (...a) => { const text = a.map(String).join(' '); if (!/^ {2}[✓✗·]|^[①-⑥]|PASS|FAILED/.test(text)) said.push(text); own(...a); }; }

/** the tree's socket handler (or a copy of it) over one stand-in server */
function hubOf(wsh = WSH) {
  const sessions = new Map(), typed = [], dir = path.join(ROOT, `hub-${Math.random().toString(36).slice(2, 8)}`, 'buffers'); fs.mkdirSync(dir, { recursive: true });
  const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, BUFFERS_DIR: dir, SOCKETS_DIR: dir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { }, broadcastActiveSessions() { },
    broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { } }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } }; wsh.registerWsHandler(wss, ctx);
  /** a page: `person` = its handshake proved one */
  const connect = ({ person = true } = {}) => {
    const h = {}, frames = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
    wss.clients.add(sock); on.connection(sock); sock._personPage = person; let shown = null, broken = 0, at = 0, no = 0, refused = 0;
    const page = { sock, frames, say: (o) => h.message(JSON.stringify(o)), close: () => { sock.readyState = 3; if (h.close) h.close(); },
      of: (type) => frames.filter((f) => f.type === type),
      /** the screen as this page has it, put together from its frames */
      screen() { for (; at < frames.length; at++) { const f = frames[at]; if (f.type !== 'interactive-screen' || !['snapshot', 'rows'].includes(f.frame.type)) continue; const next = f.frame.type === 'snapshot' ? { rev: f.frame.rev, rows: f.frame.rows, cursor: f.frame.cursor } : W.applyChange(shown, f.frame); if (next) shown = next; else broken++; } return { rows: shown ? shown.rows : [], rev: shown ? shown.rev : 0, broken }; },
      watch: (yes = true, sessionId = SID, view = 'v1') => page.say({ type: 'interactive-watch', sessionId, view, on: yes }),
      /** as the page's view does it: a number of their own, and the last refused one it knows of */
      keys: async (bytes, { sessionId = SID, view = 'v1', seen = page.screen().rev, after = refused } = {}) => { const reqId = ++no; page.say({ type: 'interactive-keys', sessionId, view, reqId, after, seen, bytes }); for (let i = 0; i < 600; i++) { const r = frames.find((f) => f.type === 'interactive-keys-result' && f.view === view && f.reqId === reqId); if (r) { if (!r.ok) refused = Math.max(refused, reqId); return r; } await new Promise((z) => setTimeout(z, 10)); } return null; } };
    return page;
  };
  const session = (id, more) => { sessions.set(id, { backend: 'claude', mode: 'terminal', name: id, cwd: '/srv/made', buffer: '', clients: new Map(), pty: { write: (s) => typed.push(s), resize() { } }, ...more }); return sessions.get(id); };
  return { connect, session, sessions, typed };
}
async function world(name, scene, drive, how = {}) {
  const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene, knobs: { pace: 0.1 }, terminal: wrapped(how) });
  try { await drive(a); } catch (e) { a.faults.push(`${name} broke: ${e.stack}`); } finally { await a.end(); }
  ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, a.faults); return a;
}
const ASK = { model: ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : null; } };
const same = (page, a) => JSON.stringify(page.screen().rows.filter((r) => r.trim())) === JSON.stringify(a.screen().filter((r) => r.trim()));

console.log('①②③ a page looks, and a person presses');
const looks = await world('looks', ASK, async (a) => {
  const H = hubOf(), half = a.terminal.session; const own = H.session(SID, { interactive: half }); H.session('plain', {}); H.session('formed', { form: 'interactive', name: 'Made $& and $1' }); await a.ready();
  const page = H.connect(), other = H.connect({ person: false }), away = H.connect(); page.watch(); other.watch(); away.watch();
  await a.until(() => [page, other, away].every((p) => p.of('interactive-screen').length), 'the first screens');
  ok(page.of('interactive-screen')[0].frame.type === 'snapshot' && same(page, a), 'who looks gets a whole screen first', [page.screen(), a.screen()]);
  away.watch(false); const gone = H.connect(); gone.watch(); await a.until(() => gone.of('interactive-screen').length, 'its screen'); gone.close(); await a.rest(); const were = [away.of('interactive-screen').length, gone.of('interactive-screen').length];
  { const two = H.connect(), n = () => two.of('interactive-screen').length; two.watch(true, SID, 'v1'); two.watch(true, SID, 'v2'); await a.until(() => n() > 0, 'its screen'); two.watch(false, SID, 'v1'); const k = n(); a.write('q'); await a.rest(); const seen = n() > k; two.watch(false, SID, 'v2'); const m = n(); a.write('\x7f'); await a.rest(); ok(seen && n() === m, 'two views of one page: while one of them looks its frames come, behind the last one none', [k, m, n()]); }

  const no = await other.keys('go N'); ok(no && no.ok === false && no.code === 'not-a-person', 'keys of a page that proved no person are refused by name', no);
  page.say({ type: 'input', sessionId: SID, data: 'go O' }); page.say({ type: 'input', sessionId: 'formed', data: 'go O' }); page.say({ type: 'interactive-keys', sessionId: SID, reqId: 'x', bytes: { a: 1 } }); await a.until(() => page.of('interactive-keys-result').some((f) => f.reqId === 'x'), 'its answer'); await a.rest();
  ok(!a.has(/go [NO]/) && H.typed.length === 0 && page.of('interactive-keys-result').filter((f) => f.code === 'old-keys').map((f) => f.sessionId).join() === `${SID},formed` && page.of('interactive-keys-result').some((f) => f.reqId === 'x' && f.code === 'no-keys'), 'and no letter of theirs, nor of the old input, stands in the program; both are said', [a.screen(), H.typed, page.of('interactive-keys-result')]);
  page.say({ type: 'input', sessionId: SID, data: 'go O' }); await a.rest(); const notes = page.of('server-notice'); ok(notes.map((o) => o.key).join() === `interactive-old-keys:${SID},interactive-old-keys:formed` && notes.every((o) => o.text === o.i18n.key.replace('{name}', () => o.i18n.params.name) && o.text.includes('nothing was typed')) && notes[1].text.includes('“Made $& and $1”') && !page.of('error').length && !a.has(/go O/), 'who types into such a conversation from an older window is told so, once and not for each letter; never by an «error», which a terminal window reads as the end', [notes, page.of('error')]);
  const none = await page.keys('x', { sessionId: 'plain' }), nowhere = await page.keys('x', { sessionId: 'nobody' }); ok(none.code === 'no-screen' && nowhere.code === 'no-screen' && H.typed.join('').indexOf('x') < 0, 'a conversation without a screen takes no such keys, and its terminal hears nothing', [none, nowhere, H.typed]);
  page.watch(true, 'plain'); await a.until(() => page.of('interactive-watch-result').length, 'a word'); ok(page.of('interactive-watch-result')[0].code === 'no-screen' && page.of('interactive-watch-result')[0].view === 'v1', 'and says so to who looks');
  const long = await page.keys('z'.repeat(W.KEYS_MAX + 1)); ok(long.code === 'too-long', 'too many letters are refused whole', long);

  const old = await page.keys('x', { seen: 0 }), none2 = await page.keys('x', { seen: null }), was = page.screen().rev; ok(old.code === 'old-screen' && none2.code === 'old-screen', 'a key pressed on a screen that is gone, or that says no screen, is refused by name', [old, none2]);
  const yes = await page.keys('go Y', { seen: was }); ok(!!yes && yes.ok === true && own._userInputAt > 0, 'a person’s letters go in, and that a person types is known', yes); const next = await page.keys(' ', { seen: was }); ok(next.ok === true, 'a key on the screen of a moment ago goes in too', next); await page.keys('\x7f'); await a.until(() => a.has(/go Y$/), 'the letters'); await page.keys('\r');
  await a.until(() => a.dialog(), 'the question'); await a.rest(); ok(same(page, a) && page.screen().broken === 0 && page.screen().rows.some((r) => r === SECRET_ROW), 'and the page has the same screen, put together from changes', [page.screen(), a.screen()]);
  ok(page.of('interactive-screen').some((f) => f.frame.type === 'rows'), 'changes alone, not the whole screen again');
  ok(JSON.stringify([away.of('interactive-screen').length, gone.of('interactive-screen').length]) === JSON.stringify(were), 'who looked away, or closed, got nothing more', were);
  ok(half.state().looking === 4, 'two pages and the bench’s two look', { looking: half.state().looking, frames: Object.fromEntries(Object.entries({ page, other, away, gone }).map(([n, p]) => [n, p.of('interactive-screen').length])), bench: [a.terminal.shown(), a.terminal.follower.shown].map((s) => s && s.rev) });

  const plan = half.play([{ stands: [], write: [], then: [{ nowhere: SECRET_ROW, how: 'is' }], ms: 60000 }], 'p-long'), [busy, behind] = await Promise.all([page.keys('1'), page.keys('2')]); ok(busy.code === 'playing' && behind.code === 'behind', 'while VibeSpace types itself, a person’s key is refused by name, and the one typed behind it with it', [busy, behind]); half.halt('p-long'); await plan;
  await page.keys('1'); await page.keys('\r'); await a.until(() => a.came('Stop').length, 'the answer'); await a.rest(); ok(a.has(/^ran-Y$/), 'a person’s digit and Enter answer the question', a.screen());
  await page.keys('/exit'); await a.rest(); await page.keys('\r'); await a.until(() => page.of('interactive-screen').some((f) => f.frame.type === 'ended'), 'the end'); await a.until(() => fs.existsSync(path.join(a.ROOT, 'interactive-wrapper.log')), 'its log, whose last line is written behind that word'); a.logs = [...a.terminal.heard, fs.readFileSync(path.join(a.ROOT, 'interactive-wrapper.log'), 'utf8')]; const late = await page.keys('x'); ok(late.code === 'ended', 'after the end keys are refused by name', late);
  page.watch(); await a.until(() => page.of('interactive-watch-result').length === 2, 'a word'); ok(page.of('interactive-watch-result')[1].code === 'ended', 'and so is a new look');
});

console.log('④ a slow page, a silent wrapper');
const awake = setInterval(() => { }, 500);   // the half's own timers keep no process
/** the hub's half alone; its wrapper is this function */
function half(make = HUB.create, more = {}) { const wrote = [], log = []; const h = make({ sessionId: SID, journal: path.join(ROOT, 'none'), write: (t) => wrote.push(...t.split('\n').filter(Boolean).map((l) => JSON.parse(l))), log: (l) => log.push(l), slowMs: 20, keysMs: 40, ...more }); h.joined(); return { h, wrote, log }; }
const J = JSON.stringify, wait = (ms) => new Promise((z) => setTimeout(z, ms));
const rows = (rev) => screenLine('rows', { rev, from: rev - 1, up: 0, len: 1, set: [[0, `row ${rev}`]], cursor: { x: 0, y: 0 } }), whole = (rev) => screenLine('snapshot', { rev, rows: [`row ${rev}`], cursor: { x: 0, y: 0 }, paste: false, read: 0, given: 0 });
async function slow(make) {
  const { h, wrote } = half(make), got = [], page = { bufferedAmount: 0, send: (t) => got.push(JSON.parse(t).frame.rev) }, asks = () => wrote.filter((o) => o.type === 'snapshot').length; h.look(page); h.feed(rows(1)); h.feed(whole(1)); h.feed(rows(2)); await h.settled(); const first = got.join(), asked = asks();
  page.bufferedAmount = 200 * 1024; for (let r = 3; r < 50; r++) h.feed(rows(r)); await h.settled(); await wait(120); const queued = got.length - 2, early = asks() - asked;
  page.bufferedAmount = 0; for (let i = 0; i < 100 && asks() === asked; i++) await wait(10); h.feed(whole(49)); h.feed(rows(50)); await h.settled(); h.leave(page); return { first, queued, early, asked: asks() - asked, then: got.slice(-2).join() };
}
const s = await slow(HUB.create); ok(s.first === '1,2' && s.queued === 0 && s.early === 0 && s.asked === 1 && s.then === '49,50', 'who looks gets a whole screen first; to a page that does not read nothing is queued; when it has read, one whole screen is asked for, then changes again', s);
{ const { h } = half(), r = await h.keys('1'); ok(r.type === 'silent' && r.code === 'no-answer', 'a wrapper that answers no key: it is said that nobody knows', r); }
{ const { h } = half(HUB.create, { write: () => { throw new Error('made'); } }), r = await h.keys('1'), { h: g } = half(HUB.create, { write: () => false }), q = await g.keys('1'); ok(r.code === 'no-wrapper' && q.code === 'no-wrapper', 'no terminal to the wrapper right now: it is said at once, and nothing breaks', [r, q]); }
{ const { h } = half(HUB.create, { keysMs: 60000 }), got = [], page = { bufferedAmount: 0, send: (t) => got.push(JSON.parse(t).frame.type) }; h.look(page); h.feed(whole(1)); await h.settled(); h.parted(); const p = h.keys('1'); await h.gone(); const r = await p; ok(got.join() === 'snapshot,away,ended' && r.type === 'exit' && h.state().over, 'a terminal that breaks, a wrapper that is no more: the pages hear of both, who waits of the end', [got, r]); h.leave(page); }
{ const H = hubOf(), page = H.connect(); H.session(SID, { interactive: { look() { }, leave() { }, state: () => ({}), keys: () => { throw new Error('made'); } } }); const r = await page.keys('1'); ok(!!r && r.code === 'no-answer', 'a half that breaks at a key: the page hears that nobody knows', r); }
{ const H = hubOf(), page = H.connect(), went = [], own = H.session(SID, { _moveHold: true, interactive: { look() { }, leave() { }, state: () => ({}), keys: async (b) => { went.push(b); return { type: 'pressed' }; } } }), r = await page.keys('1'); own._moveHold = false; const q = await page.keys('2'); ok(r.code === 'moving' && q.ok === true && went.join('') === '2', 'while the conversation is being moved to another account no key goes in, and that is said by its name', [r, q, went]); }
{ const H = hubOf(), page = H.connect(), did = [], made = (n) => ({ look() { did.push(`look ${n}`); }, leave() { did.push(`leave ${n}`); }, state: () => ({}), keys: async (b) => { did.push(b); return { type: 'pressed' }; } }), own = H.session(SID, { interactive: made(1) }), took = () => did.splice(0).join();
  page.watch(); page.watch(true, SID, 'v2'); took(); own.interactive = made(2); page.watch(false); const one = took(); page.watch(false, SID, 'v2'); const both = took(); page.watch(); H.sessions.delete(SID); page.watch(false); ok(one === '' && both === 'leave 1' && took() === 'look 2,leave 2' && !page.of('interactive-watch-result').length, 'who looks away has looked away, also where another half stands by now, or the conversation is gone', [one, both]);
  H.sessions.set(SID, own); own._metaUnread = { sock: 'made', why: 'record' }; page.watch(); const [no, behind] = await Promise.all([page.keys('1'), page.keys('2')]); own._metaUnread = null; const yes = await page.keys('3'); ok(took() === 'look 2,3' && no.code === 'unread' && behind.code === 'behind' && yes.ok === true && !page.of('error').length && !page.of('server-notice').length, 'its record is still being read after a restart: a look passes without a word, a key is refused by name in its order, and goes in once it is read', [no, behind, yes, page.frames]);
  own._metaUnread = { sock: 'made', why: 'files' }; const its = own.interactive; own.interactive = null; page.watch(); const dark = await page.keys('7'); own._metaUnread = null; own.interactive = its; ok(page.of('interactive-watch-result').pop().code === 'unread' && dark.code === 'unread', '…and while it has no screen yet for that reason, that is what is said, not that it has none', [page.of('interactive-watch-result'), dark]);
  own._ending = true; const a = await page.keys('4'); own._ending = false; own._endState = 'unproven'; const b = await page.keys('5'); own._endState = null; const c = await page.keys('6'); ok(a.code === 'ended' && b.code === 'ended' && c.ok === true && took() === '6', 'a conversation a person has ended takes no key, while its end runs and where it is not proven', [a, b, c]); }
/** keys one behind the other, over a half that takes its time → what went in, and what was answered */
async function inOrder(door) {
  const went = [], ws = { _personPage: true }, session = { interactive: { look() { }, keys: async (b) => { await wait(b === '1' ? 30 : 0); went.push(b); return b === '3' ? { type: 'refused', code: 'playing' } : { type: 'pressed' }; } } }, press = (bytes, reqId, after = 0) => door.keys(ws, session, { bytes, seen: 1, reqId, after, view: 'v1' });
  const all = await Promise.all(['1', '2', '3', '4', '5'].map((b, i) => press(b, i + 1))), then = await press('6', 6, 5); return { went: went.join(''), codes: [...all, then].map((r) => (r.ok ? 'ok' : r.code)).join() };
}
{ const D = require('../src/server/interactive-door.js'), went = [], ws = { _personPage: true }, own = { _moveHold: true, interactive: { look() { }, keys: async (b) => { went.push(b); return { type: 'pressed' }; } } }, press = (bytes, reqId, after) => D.keys(ws, own, { bytes, seen: 1, reqId, after, view: 'v1' });
  const a = await press('1', 1, 0); own._moveHold = false; const b = await press('2', 2, 0), c = await press('3', 3, 2); own.interactive = null; const d = await press('4', 4, 2); ok([a, b, c, d].map((r) => r.code || 'ok').join() === 'moving,behind,ok,no-screen' && went.join('') === '3', 'behind a key the door itself refused nothing goes in either', [a, b, c, d, went]); }
const order = await inOrder(require('../src/server/interactive-door.js')); ok(order.went === '1236' && order.codes === 'ok,ok,playing,behind,behind,ok', 'keys go in one behind the other; behind a refused one none, until the page knows of it', order);

console.log('⑤ the log');
{ const { h, log } = half(), got = [], page = { bufferedAmount: 0, send: (t) => got.push(t) }, odd = '{"type":"snapshot","n":0,"rev":1,"size":15,THIS IS NO JSON'; h.look(page); h.feed(`${odd}\r\n`); await h.settled(); ok(got.length === 1 && got[0].includes(odd) && log.length === 0, 'a screen is passed on as it came, read by nobody', got); h.leave(page); }
ok(Array.isArray(looks.logs) && looks.logs.length > 0, 'the wrapper’s log was read behind its end');
const all = [...said, ...(looks.logs || [])], told = all.filter((l) => /you: go|ran-|go [NOY]/.test(l)); ok(said.length > 0 && !told.length, 'no row of the screen and no key stands in the hub’s log, nor in the wrapper’s', told);

console.log('⑥ red');
const MC = mutantCopies('interactive-doors', REPO), src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
{
  const D = MC.load('src/server/interactive-door.js', anchored(src('src/server/interactive-door.js'), "  if (!ws || ws._personPage !== true) return { ok: false, code: 'not-a-person' };\n", '', 'the door asks for no person'), 'anybody');
  let pressed = ''; const r = await D.keys({ _personPage: false }, { interactive: { look() { }, keys: async (b) => { pressed += b; return { type: 'pressed' }; } } }, { bytes: '1', seen: 1 }); ok(r.ok === true && pressed === '1', 'RED: without its question anybody’s key goes in', [r, pressed]);
  const L = MC.load('src/server/interactive-door.js', anchored(src('src/server/interactive-door.js'), 'if (line.refused > (Number(after) || 0)) {', 'if (false) {', 'nobody asks what stood before'), 'any-order'), lax = await inOrder(L); ok(lax.went === '123456', 'RED: without its rule of order the letters behind a refused one go in', lax);
  const S = MC.load('src/server/interactive-session.js', anchored(src('src/server/interactive-session.js'), 'if (page.bufferedAmount > PAGE_MAX) pages.set(page, null); else if (', 'if (', 'a slow page is not seen'), 'queues');
  const red = await slow(S.create); ok(red.queued === 47, 'RED: a half that does not look queues every frame', red);
}
clearInterval(awake); report();
