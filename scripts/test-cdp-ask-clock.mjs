#!/usr/bin/env node
// THE ASKS' CLOCK (scripts/cdp-ask-clock.cjs, laid by scripts/scratch.mjs under every suite that drives a browser; 主开发 r17704 / r17707).
// Driven here over a stand-in browser: an http server that speaks /json and a DevTools socket whose pages answer, stay mute or say that they
// crashed, as a leg places them. The real Chrome is test-cdp-ask-clock-chrome's (heavy).
//   ① a page that answers while a long ask waits: ONE line, nothing red, the long answer still reaches the suite, and the suite never sees one of the clock's own numbers
//   ② a page that answers nothing: red, once, and the last line alone names the page, the ask and the last ✓
//   ③ the word that a page crashed ends it at once; a page the suite crashed by itself does not
//   ④ a page the suite closed by itself is not one that hangs
//   ⑤ a suite that goes on (a line, another ask, a child ended) is never judged, however long an old ask waits
//   ⑥ PURE: who stood still, the page or the browser, over every state; ⑥b the browser mute, and gone, over the stand-in
//   ⑦ the browser's processes, read among the suite's own children alone, over a planted table
//   ⑧ through scratch.mjs, as every suite has it: planted suites over the ws package and over node's own socket; one that speaks of no browser has no clock
//   ⑨ census: every suite that can ask a browser is under it. Each law has its red copy.
import { scratch, ASK_CLOCK } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname);
const FILE = 'scripts/cdp-ask-clock.cjs', C = require('./cdp-ask-clock.cjs'), WS = require('ws'), SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const { ok, report } = checker(), M = mutantCopies('ask-clock', REPO), ROOT = scratch('ask-clock');
fs.mkdirSync(ROOT, { recursive: true });
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const until = async (fn, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (fn()) return true; await sleep(10); } return !!fn(); };
// A SCENE's CLOCK IS ITS OWN. This suite stands under the clock as every suite does (⑧ reads it), and lays it off here: its scenes let pages stand still and crash on purpose
const STOOD = !!ASK_CLOCK && ASK_CLOCK.clock.socks instanceof Set; if (ASK_CLOCK) ASK_CLOCK.off();
const redCopy = (tag, from, to) => { if (SRC.split(from).length !== 2) throw new Error(`red copy ${tag}: its anchor stands ${SRC.split(from).length - 1} times`); return M.load(FILE, SRC.replace(from, to), tag); };

/** The stand-in browser. `page(name)` → its state: { mute, crashed, late: Map(id → answer it now) }; `B.mute` = the whole browser is silent. */
async function standIn() {
  const pages = new Map(), B = { mute: false, seen: [], socks: new Set() };
  const page = (id) => { if (!pages.has(id)) pages.set(id, { id, mute: false, crashed: false, held: new Map(), socks: new Set() }); return pages.get(id); };
  const srv = http.createServer((q, r) => {
    if (B.mute) return;
    const url = `ws://127.0.0.1:${B.port}/devtools/page/`, say = (v) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(v)); };
    if (q.url.startsWith('/json/version')) return say({ Browser: 'StandIn/1.0', webSocketDebuggerUrl: `ws://127.0.0.1:${B.port}/devtools/browser/B0` });
    if (q.url.startsWith('/json/new')) { const p = page(`NEW${pages.size}`); p.mute = !!B.newMute; return say({ id: p.id, type: 'page', webSocketDebuggerUrl: url + p.id }); }
    if (q.url.startsWith('/json/close/')) { const t = pages.get(q.url.split('/').pop()); r.end('Target is closing'); if (t) { pages.delete(t.id); for (const x of t.socks) x.close(); } return undefined; }
    if (q.url.startsWith('/json/list')) return say([...pages.values()].map((p) => ({ id: p.id, type: 'page', url: `http://127.0.0.1/${p.id}?q=1` })));
    r.statusCode = 404; r.end();
  });
  const wss = new WS.Server({ server: srv });
  wss.on('connection', (s, q) => {
    const kind = q.url.split('/')[2], p = kind === 'page' ? page(q.url.split('/').pop()) : null; B.socks.add(s); if (p) p.socks.add(s);
    s.on('message', (d) => {
      const m = JSON.parse(String(d)); B.seen.push(m);
      const answer = (result = {}) => s.send(JSON.stringify({ id: m.id, result, ...(m.sessionId ? { sessionId: m.sessionId } : {}) }));
      if (B.mute) return;
      if (m.method === 'Inspector.enable') { if (p && p.crashed) s.send(JSON.stringify({ method: 'Inspector.targetCrashed', params: {} })); return answer(); }
      if (m.method === 'Target.closeTarget') { const t = pages.get(m.params.targetId); answer({ success: true }); if (t) { pages.delete(t.id); for (const x of t.socks) x.close(); } return undefined; }
      if (!p) return answer();
      if (p.mute || p.crashed || m.method === 'Page.crash') return undefined;
      if (/^long/.test((m.params || {}).expression || '')) { p.held.set(m.id, answer); return undefined; }
      return answer({ result: { value: 'visible, complete' } });
    });
  });
  B.port = await new Promise((res) => { srv.listen(0, '127.0.0.1', () => res(srv.address().port)); });
  B.page = page; B.crash = (id) => { const p = page(id); p.crashed = true; for (const s of p.socks) s.send(JSON.stringify({ method: 'Inspector.targetCrashed', params: {} })); };
  B.close = () => { for (const s of B.socks) s.terminate(); srv.close(); srv.closeAllConnections(); };
  return B;
}
/** A suite's own driver, as the suites have it: no end to its wait. */
async function driver(url, Sock = WS) {
  const ws = new Sock(url), ids = [], pend = new Map(); let seq = 0;
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('no socket')); });
  ws.onmessage = (e) => { const m = JSON.parse(String(e.data)); if (m.id) { ids.push(m.id); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } } };
  return { ws, ids, cdp: (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); }) };
}
/** One scene under a clock of its own (its own times), over the module `Mod`; the clock's lines and its ends are kept, the suite is not ended. */
async function scene(Mod, times, fn, Sock) {
  const B = await standIn(), ends = [], t0 = Date.now(), out = path.join(ROOT, `out-${Math.random().toString(36).slice(2)}`), fd = fs.openSync(out, 'w');
  const K = Mod.installAskClock({ WS, out: fd, end: () => ends.push(Date.now() - t0), everyMs: 10, lookMs: 120, ownMs: 150, crashMs: 40, burstMs: 60, procs: () => [], ...times });
  const said = () => fs.readFileSync(out, 'utf8').split('\n').filter((l) => l.trim());
  try { return await fn({ B, ends, said, open: (id) => driver(`ws://127.0.0.1:${B.port}/devtools/page/${id}`, Sock && Sock()), root: () => driver(`ws://127.0.0.1:${B.port}/devtools/browser/B0`) }); }
  finally { K.off(); B.close(); fs.closeSync(fd); }
}
const red = (S) => S.ends.length > 0, last = (S) => S.said().at(-1) || '';
/** a leg that expects the end waits for it, however slow the machine; one that expects none looks for `ms` */
const ends = (S, expected, ms) => until(() => red(S), expected ? 8000 : ms);

// ⑧'s planted suites run beside the legs below, in processes of their own; they are read at their place
const planted = (async () => {
  const B = await standIn(), at = (n) => path.join(ROOT, n);
  const plant = (name, body) => { fs.writeFileSync(at(name), `import { ASK_CLOCK } from ${JSON.stringify(pathToFileURL(path.join(REPO, 'scripts/scratch.mjs')).href)};\nimport { createRequire } from 'node:module';\nconst require = createRequire(${JSON.stringify(path.join(REPO, 'scripts/x.mjs'))});\n${body}`); return at(name); };
  const run = (file, env = {}) => new Promise((res) => { let o = ''; const p = spawn(process.execPath, [file], { env: { ...process.env, VS_ASK_LOOK_MS: '300', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }), t = setTimeout(() => p.kill('SIGKILL'), 20000); p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', () => {}); p.on('close', (code, sig) => { clearTimeout(t); res({ code, sig, o, last: o.trim().split('\n').pop() }); }); });
  const ask = (sock) => `${sock}\nconst ws = new WebSocket('ws://127.0.0.1:${B.port}/devtools/page/P8');\nprocess.on('exit', () => console.error('the suite tidied up'));\nawait new Promise((r) => { ws.onopen = r; });\nconsole.log('  ✓ the browser is there');\nawait new Promise((r) => { ws.onmessage = r; ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'long' } })); });\nconsole.log('ALL PASS');\n`;
  B.page('P8').mute = true;
  plant('test-planted-body.mjs', '// it drives chrome\n');
  const files = [plant('test-planted-ask-pkg.mjs', ask("const WebSocket = require('ws');")), plant('test-planted-ask-own.mjs', ask('')),
    plant('test-planted-plain.mjs', "console.log(ASK_CLOCK === null && !Object.keys(require.cache).some((f) => /node_modules.ws./.test(f)) ? 'no clock' : 'a clock');\n"),
    plant('test-planted-long.mjs', "await import('./test-planted-body.mjs');\nconsole.log(ASK_CLOCK ? 'a clock' : 'no clock');\n")];
  try { return await Promise.all(files.map((f) => run(f))); } finally { B.close(); }
})();

console.log('① a page that answers: the long ask is a promise the suite waits for with right');
const answers = (Mod, Sock, looks = 4) => scene(Mod, {}, async (S) => {
  const d = await S.open('P1'), long = d.cdp('Runtime.evaluate', { expression: 'long one' });
  await until(() => red(S) || (S.said().length > 0 && S.B.seen.filter((m) => m.id > 1000).length >= looks));   // the first look asks twice, each later one once
  const said = S.said(), ended = red(S), asked = S.B.seen.filter((m) => m.id > 1000).length;
  for (const answer of S.B.page('P1').held.values()) answer({ result: { value: 'at last' } });
  const got = await Promise.race([long, sleep(2000)]);
  return { said, ended, asked, got: got && got.result && got.result.result.value, ids: d.ids };
}, Sock);
{
  const native = () => globalThis.WebSocket;
  for (const [name, Sock] of [['the ws package', undefined], ['node\'s own socket', native]]) {
    const r = await answers(C, Sock);
    ok(!r.ended && r.said.length === 1 && /Runtime\.evaluate «long one» has waited .* and its page answers \(visible, complete; its timers run\): a promise the suite waits for, nothing is judged/.test(r.said[0]), `① ${name}: one line says that the page answers, nothing is red, through ${r.asked} small asks`, r);
    ok(r.got === 'at last' && r.asked >= 3 && r.ids.length === 1 && r.ids[0] === 1, `① ${name}: the long answer reaches the suite, and the suite heard no number but its own (${r.ids.join(', ')})`, r);
  }
  const hasty = await answers(redCopy('ends-without-asking', 'const got = s.shut ? null : await pageAsk(s, a.sid, ownMs);', 'const got = null;'));
  ok(hasty.ended, '① RED: a clock that ends the suite without asking the page makes a slow suite red');
  const loud = await answers(redCopy('own-answers-let-through', "catch { settle({}); } return true; }", "catch { settle({}); } return false; }"), undefined, 1);
  ok(loud.ids.some((n) => n > C.OWN_ID0), `① RED: a clock that lets its own answers through hands the suite a number it never sent (${loud.ids.find((n) => n > C.OWN_ID0)})`);
}

console.log('② a page that answers nothing');
await scene(C, {}, async (S) => {
  const d = await S.open('P2'), first = await d.cdp('Runtime.evaluate', { expression: '1' });
  ok(first.result.result.value === 'visible, complete', '② the line before the page stops answering');
  S.B.page('P2').mute = true; d.cdp('Runtime.evaluate', { expression: 'long scene' });
  const came = await until(() => red(S)); await sleep(150);
  ok(came && S.ends.length === 1, `② red, and once (${S.ends.length})`);
  ok(/^ {2}✗ \[asks' clock\] THE PAGE STOOD STILL, the browser did not: a new tab answers .*The ask: Runtime\.evaluate «long scene», .*, page P2 \(http:\/\/127\.0\.0\.1\/P2\); the last ✓: «② the line before the page stops answering»$/.test(last(S)), `② the last line alone: ${last(S).trim()}`);
  const all = S.said().join('\n');
  ok(/no answer to a small ask in/.test(all) && /the browser about it: nothing of a crash/.test(all) && /its port answers \(StandIn\/1\.0\), \d+ tab\(s\); a new tab: answers/.test(all) && !/\?q=1/.test(all), '② the lines above it: the page, the browser about it, its port, a new tab; no query of an address', all);
});

console.log('③ the word that a page crashed');
const crash = (Mod, { byTheSuite = false, byItsKill = false, after = false, expected = false } = {}) => scene(Mod, { lookMs: 60000 }, async (S) => {
  const d = await S.open('P3'), t0 = Date.now();
  if (byTheSuite) d.cdp('Page.crash');
  if (byItsKill) endId(idOf(spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' }).pid));
  if (!after) d.cdp('Runtime.evaluate', { expression: 'long before' });
  await sleep(30); S.B.crash('P3'); await sleep(30);
  if (after) d.cdp('Runtime.evaluate', { expression: '1 + 1' });
  await ends(S, expected, 250);
  return { ended: red(S), ms: Date.now() - t0, last: last(S) };
});
{
  const a = await crash(C, { expected: true }), b = await crash(C, { after: true, expected: true }), own = await crash(C, { byTheSuite: true }), end = await crash(C, { byItsKill: true });
  ok(a.ended && /✗ \[asks' clock\] THE PAGE CRASHED, by the browser's own word; the browser lives\. The ask: Runtime\.evaluate «long before»/.test(a.last), `③ an ask that waits at a page that crashes: red after ${a.ms} ms, where the look is a minute away`, a);
  ok(b.ended && /THE PAGE CRASHED/.test(b.last) && /«1 \+ 1»/.test(b.last), `③ an ask sent to a page that has crashed (it is never answered): red after ${b.ms} ms`, b);
  ok(!own.ended && own.last === '', '③ a page the suite crashed by itself (Page.crash) ends nothing', own);
  ok(!end.ended && end.last === '', '③ the word that comes just after the suite ended a process ends nothing at once', end);
  const deaf = await crash(redCopy('deaf-to-the-crash', "if (m.method === 'Inspector.targetCrashed') s.crashed.set(sid, at);", "if (m.method === 'Inspector.targetCrashed') s.crashed.delete(sid);"));
  ok(!deaf.ended, '③ RED: a clock deaf to that word still waits');
}

console.log('④ a page the suite closed by itself');
const closed = (Mod, hows, expected = false) => scene(Mod, {}, async (S) => {
  const b = await S.root();
  for (const how of hows) {
    const d = await S.open(`P4-${how}`), p = S.B.page(`P4-${how}`);
    p.mute = true; d.cdp('Runtime.evaluate', { expression: 'long gone' }); await sleep(20);
    if (how === 'close') d.ws.close(); else if (how === 'terminate') d.ws.terminate(); else if (how === 'tab') await b.cdp('Target.closeTarget', { targetId: p.id }); else if (how === 'fetch') await fetch(`http://127.0.0.1:${S.B.port}/json/close/${p.id}`); else if (how === 'http') await new Promise((res) => { http.get(`http://127.0.0.1:${S.B.port}/json/close/${p.id}`, (x) => { x.resume(); x.on('end', res); }); }); else for (const s of p.socks) s.close();
  }
  await ends(S, expected, 400);
  return { ended: red(S), said: S.said().length, last: last(S) };
});
{
  const r = await closed(C, ['close', 'terminate', 'tab', 'fetch', 'http']);
  ok(!r.ended && r.said === 0, '④ its socket closed, or cut, or its tab closed by an ask of the suite, over the socket or over the browser\'s http door: nothing is said and nothing is red', r);
  const other = await closed(C, ['other'], true);
  ok(other.ended && /✗ \[asks' clock\] THE PAGE WAS CLOSED, and by no ask of this suite/.test(other.last), `④ a socket the OTHER side closed while an ask waits is one that hangs: ${other.last.trim().slice(0, 110)}…`, other);
  const blind = await closed(redCopy('a-close-is-a-hang', "if (by === 'suite') { s.shut = 'suite'; s.asks.clear(); }", "if (by === 'suite') { s.shut = 'browser'; }"), ['close'], true);
  ok(blind.ended, '④ RED: a clock that does not know who closed the page ends the suite');
}

console.log('⑤ a suite that goes on');
const goesOn = (Mod, how) => scene(Mod, { lookMs: 200 }, async (S) => {
  const d = await S.open('P5'), e = await S.open('P6'), kid = how === 'child' || how === 'identity' ? spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' }) : null;
  S.B.page('P5').mute = true; d.cdp('Runtime.evaluate', { expression: 'long, given up' }); await sleep(90);
  if (how === 'line') console.log('    · (⑤ the suite says a line and goes on)'); else if (how === 'ask') await e.cdp('Runtime.evaluate', { expression: '1' }); else if (how === 'identity') endId(idOf(kid.pid)); else kid.kill();
  await ends(S, Mod !== C, 330);
  return red(S);
});
{
  const r = {}; for (const how of ['line', 'ask', 'child', 'identity']) r[how] = await goesOn(C, how);
  ok(Object.values(r).every((x) => x === false), '⑤ a line, another ask, a child ended, by its handle or by its identity: the old ask at a mute page is not judged', r);
  ok(await goesOn(redCopy('every-old-ask', 'if (t - a.at >= a.next && st.askAt - a.at <= burstMs && st.actAt - a.at <= burstMs) waiting.push([s, a]);', 'if (t - a.at >= a.next) { st.askAt = st.actAt = a.at; waiting.push([s, a]); }'), 'line'), '⑤ RED: a clock that judges every old ask ends a suite that had gone on');
}

console.log('⑥ who stood still');
{
  const base = { door: 'answers', tab: 'answers', crashed: false, closed: false, dialog: null, busiest: 0 };
  const T = [[{ door: 'refused' }, 'browser', /IS GONE/], [{ door: 'mute' }, 'browser', /STOOD STILL: its own port/], [{ tab: 'mute' }, 'browser', /a new tab gives no answer either/], [{ crashed: true }, 'page', /CRASHED/], [{ closed: true }, 'page', /WAS CLOSED/],
    [{ dialog: 'confirm «sure?»' }, 'page', /DIALOG OF ITS OWN \(confirm «sure\?»\)/], [{ busiest: 0.98 }, 'page', /BUSY WITHOUT END.*98 %.*a loop in the page's own code/], [{ busiest: 0.02 }, 'page', /WITHOUT WORK.*held, or gone, not busy/], [{ busiest: null }, 'page', /whether the page worked is not known/],
    [{ crashed: true, door: 'refused' }, 'browser', /IS GONE/], [{ tab: 'refused' }, 'page', /the browser's port answers/]];
  const bad = T.map(([f, who, rx]) => [f, who, C.whoStood({ ...base, ...f }), rx]).filter(([, who, w, rx]) => w.who !== who || !rx.test(w.words) || !new RegExp(`^THE ${who.toUpperCase()} `).test(w.words));
  ok(!bad.length, `⑥ ${T.length} states: the first words name the page or the browser`, bad.map(([f, who, w]) => [f, who, w]));
  for (const [tag, lay, rx] of [['mute', (B) => { B.mute = true; }, /THE BROWSER STOOD STILL: its own port gave no answer either/], ['gone', (B) => B.close(), /THE BROWSER IS GONE: its port takes no connection/], ['a new tab mute', (B) => { B.newMute = true; B.page('P7').mute = true; }, /THE BROWSER STOOD STILL: its port answers, and a new tab gives no answer either/]]) {
    await scene(C, {}, async (S) => { const d = await S.open('P7'); d.cdp('Runtime.evaluate', { expression: 'long' }); await sleep(30); lay(S.B); await until(() => red(S)); ok(red(S) && rx.test(last(S)), `⑥b the browser ${tag}: ${last(S).trim().slice(16, 110)}…`, S.said()); });
  }
}

console.log('⑦ the browser\'s processes');
{
  const P = { 10: [[11, 20, 40], 'node'], 11: [[12, 13], '/opt/chrome/chrome\0--remote-debugging-port=9111'], 12: [[14, 15], '/opt/chrome/chrome --type=zygote --no-sandbox'], 13: [[], '/opt/chrome/chrome --type=gpu-process --no-sandbox'], 14: [[], '/opt/chrome/chrome --type=renderer --remote-debugging-port=9111 --lang=en'], 15: [[], '/opt/chrome/chrome\0--type=renderer'], 20: [[21], 'node\0server.js'], 21: [[22], '/opt/chrome/chrome\0--remote-debugging-port=0'], 22: [[], '/opt/chrome/chrome\0--type=renderer'], 40: [[], 'sh'], 99: [[], '/opt/chrome/chrome'] }, opened = new Set();
  const rows = C.browserProcs({ root: 10, procRoot: '/p', list: (d) => { const id = d.split('/')[2]; if (!P[id]) throw new Error('gone'); opened.add(id); return [id]; }, read: (f) => { const [, , id, a] = f.split('/'); opened.add(id); if (f.endsWith('/children')) return P[id][0].join(' ') + ' '; return a === 'cmdline' ? P[id][1] + '\0' : `${id} (a) b) S 1 1 1 0 -1 0 0 0 0 0 7 3 0 0 0`; } });
  ok(JSON.stringify(rows.map((r) => [r.pid, r.kind, r.top, r.port, r.ticks])) === JSON.stringify([[11, 'browser', 11, '9111', 10], [12, 'zygote', 11, null, 10], [14, 'page', 11, null, 10], [15, 'page', 11, null, 10], [13, 'gpu-process', 11, null, 10], [21, 'browser', 21, null, 10], [22, 'page', 21, null, 10]]), '⑦ each browser process with its kind (its words parted by NULs, or by spaces as Chrome writes its children\'s), its own browser and that one\'s port; a page of another browser is told apart', rows);
  ok(!opened.has('99') && !opened.has('1'), `⑦ nothing outside the suite's own children is opened (${[...opened].sort().join(', ')})`);
  ok(C.browserProcs({ root: 10, procRoot: '/p', list: () => { throw new Error('no /proc'); } }) === null, '⑦ a machine without /proc: not known, never «no work»');
}

console.log('⑧ through scratch.mjs, as every suite has it');
{
  const [pkg, own, none, tw] = await planted;
  for (const [n, r] of [['the ws package', pkg], ['node\'s own socket', own]]) ok(r.code === 1 && /^✗ \[asks' clock\] THE PAGE STOOD STILL.*«long».*the last ✓: «the browser is there»$/.test(r.last.trim()), `⑧ ${n}: a planted suite that waits for good ends red by itself, exit ${r.code}`, r);
  ok(none.last === 'no clock' && tw.last === 'a clock', '⑧ a suite that speaks of no browser has no clock and loads nothing for it; one that takes its legs from a twin that does has it', { none, tw });
  ok(STOOD, '⑧ this suite itself stands under the clock');
}

console.log('⑨ census: who can ask a browser is under the clock');
{
  const names = fs.readdirSync(path.join(REPO, 'scripts')), dir = path.join(REPO, 'scripts'), text = new Map(), read = (f) => { if (!text.has(f)) { try { text.set(f, fs.readFileSync(path.join(dir, f), 'utf8')); } catch { text.set(f, ''); } } return text.get(f); };
  const ASKS = /webSocketDebuggerUrl|DevToolsActivePort|\/devtools\/(?:page|browser)\//, TOOLS = new Set(['scratch.mjs', 'ci.mjs', 'xpra-window-boot.mjs']);   // the shared import itself, the runner, and a set-up read by name alone
  const near = new Map(), direct = (f) => { if (!near.has(f)) near.set(f, [...read(f).matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.\.?\/[^'"]+)['"]/g)].map((m) => path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1]))).filter((g) => !g.startsWith('..') && /\.mjs$/.test(g) && !TOOLS.has(g))); return near.get(f); };
  const deps = (f, seen = new Set()) => { for (const g of direct(f)) if (!seen.has(g)) { seen.add(g); deps(g, seen); } return seen; };
  const suites = names.filter((f) => /^test-.*\.mjs$/.test(f)), asks = suites.filter((f) => ASKS.test(read(f)) || [...deps(f)].some((g) => ASKS.test(read(g)) && /new WebSocket/.test(read(g))));
  const out = asks.filter((f) => !C.underClock(read(f), read));
  ok(asks.length > 300 && !out.length, `⑨ ${asks.length} of ${suites.length} suites can ask a browser, each under the clock${out.length ? '; NOT: ' + out.join(', ') : ''}`);
  ok(C.underClock("await import('./test-a.mjs')", () => 'chromium') && !C.underClock("await import('./test-a.mjs')", () => 'no such thing') && !C.underClock('a plain suite', () => 'chrome'), '⑨ CONTROL: the rule reads the suite and its twins, nothing else');
}
fs.rmSync(ROOT, { recursive: true, force: true });
report();
