#!/usr/bin/env node
// A WHOLE PUSH THAT MEETS A READ (主开发 r19953; gate row `test-channels-list-pushes-chrome`, heavy tier). The hosted first try of
// 2027-01-01 came back to All and found sixty rows, no end under them and no read on its way, with two hundred older threads unread: the list stood as read whole.
// A whole push asks for the list on screen anew; while a read of it is out that was dropped (one read a list), and the page then on its way, asked before the
// push, lifted the stale mark though it may not say where the list ends. The list stopped there until the next whole push, a reconnect or a reload.
// The REAL renderChannelsPanel (an esbuild iife of the tree: the test-channel-reauth-line harness) over a stub server whose answers wait until the scene lets them go:
//   ① All's FIRST read meets a push: read once more, and its end stands · ② All stood whole, older mail comes: two pushes around one read, the same
//   ③ nine pushes around one read: read once more, no oftener, and then nothing · ④ a push with no read out is one read
//   ⑤ an account's card, read past its head and whole, the same two pushes · ⑥ a read that fails asks for nothing by itself; the next push does
// RED, each a bundle of its own: the page lifts the mark (the release); the mark stands and nobody reads. Run: node scripts/test-channels-list-pushes-chrome.mjs
import { freePort, scratch, scratchDir, anchored, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // THE ONE SCRUB of this suite's browser start
const TMP = scratchDir('stmp-channels-list-pushes'); fs.chmodSync(TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok: said, report } = checker(), ok = (is, name, more) => said(!!is, name, more), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 20000) => { for (const end = Date.now() + ms; ;) { const v = await f(); if (v) return v; if (Date.now() > end) return null; await sleep(25); } };

// ── the real panel, and the two copies ──
const esbuild = require(path.join(repo, 'node_modules/esbuild')), dir = scratch('chan-list-pushes');
const STORE = 'src/lib/channel-rows.js', PANEL = 'src/lib/channels-panel.js';
async function bundle(name, cut = null) {
  const contents = `import { renderChannelsPanel } from ${JSON.stringify(path.join(repo, PANEL))};
const hs = new Set();
const app = { ws: { onGlobal: (h) => { hs.add(h); return () => hs.delete(h); }, offGlobal: (h) => hs.delete(h), onStateChange() {}, offStateChange() {} }, wm: { windows: new Map(), createWindow() { throw new Error('no wm in this harness'); } }, openChannel() {} };
window.__push = async () => { const digest = await (await fetch('/digest')).json(); for (const h of [...hs]) h({ type: 'channels-updated', partial: false, digest: { ...digest, partial: false } }); return true; };
renderChannelsPanel(app, document.getElementById('host'));`;
  const plugins = cut ? [{ name: 'cut', setup(b) { b.onLoad({ filter: new RegExp(path.basename(cut[0]).replace('.', '\\.') + '$') }, (a) => ({ contents: anchored(fs.readFileSync(a.path, 'utf8'), cut[1], cut[2], cut[0]), loader: 'js' })); } }] : [];
  await esbuild.build({ stdin: { contents, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, name), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
}
await bundle('now.js');
await bundle('lifts.js', [STORE, '    l.stale = false; l.had = 0;\n  } else if (!l.adapter) l.stale = true;\n  l.loaded = true;\n', '  }\n  l.loaded = true; l.stale = false; l.had = 0;\n']);
await bundle('nobody.js', [PANEL, "      else if (landed && (store.lists.get(name) || {}).stale) reread([name]);\n", '']);

// ── the stub server: made-up threads, newest first; an answer to a list's read waits while `gate.held` ──
const NOW = Date.now(), MIN = 60e3, acct = (id, label) => ({ id, kind: 'gmail', label, connectable: true, enabled: true, auth: { state: 'connected' }, authState: 'ok', presets: [], credentials: [] });
const ACCOUNTS = [acct('mail:a', 'Mail A'), acct('mail:b', 'Mail B')], HEAD = 30, world = { rows: [] };
const threads = (id, n) => Array.from({ length: n }, (_, i) => ({ key: `${id}/t${String(i).padStart(3, '0')}`, adapterId: id, id: `t${i}`, title: `Thread ${i} of ${id}`, kind: 'group', lastAt: NOW - (i + 1) * 10 * MIN - (id === 'mail:b' ? MIN : 0), lastText: `line ${i}`, unread: 0, freshness: { state: 'live', seconds: 30 } }));
const stands = (a, b) => { world.rows = [...threads('mail:a', a), ...threads('mail:b', b)].sort((x, y) => y.lastAt - x.lastAt); };
const of = (id) => world.rows.filter((r) => r.adapterId === id), gate = { held: false, waits: [], asked: [], fails: 0 };
const digest = () => { const heads = Object.fromEntries(ACCOUNTS.map((a) => [a.id, of(a.id).slice(0, HEAD).map((r) => r.key)])), named = new Set(Object.values(heads).flat()); return { scope: 'first', adapters: ACCOUNTS, kinds: [], counts: { all: world.rows.length, byAdapter: Object.fromEntries(ACCOUNTS.map((a) => [a.id, of(a.id).length])) }, attention: { total: 0, cut: 0 }, heads, conversations: world.rows.filter((r) => named.has(r.key)) }; };
const page = (q) => { const all = q.get('adapter') ? of(q.get('adapter')) : world.rows, at = q.get('beforeKey') ? all.findIndex((r) => r.key === q.get('beforeKey')) + 1 : 0, rows = all.slice(at, at + Number(q.get('limit') || 60)), last = rows.at(-1); return { rows, next: last && at + rows.length < all.length ? { lastAt: last.lastAt, key: last.key } : null, total: all.length }; };
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), json = (o, st = 200) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css"></head><body style="margin:0"><div id="host" class="rail-panel rail-panel-channels chan-window" style="height:600px;width:420px;overflow:auto"></div><script src="/${u.searchParams.get('b')}"></script></body></html>`); return; }
  if (/^\/[a-z]+\.js$/.test(u.pathname)) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(path.join(dir, path.basename(u.pathname)))); return; }
  if (u.pathname === '/style.css') { res.writeHead(200, { 'Content-Type': 'text/css' }); res.end(fs.readFileSync(path.join(repo, 'public/style.css'))); return; }
  if (u.pathname === '/api/channels' || u.pathname === '/digest') return json(digest());
  if (u.pathname === '/api/channels/rows') {
    const answer = page(u.searchParams); gate.asked.push(`${u.searchParams.get('adapter') || 'all'}${u.searchParams.get('beforeKey') ? ' on' : ''}`);   // the answer is made as it is asked, as the hub's is
    if (gate.held) await new Promise((r) => gate.waits.push(r)); if (gate.fails > 0) { gate.fails--; return json({ error: 'made up' }, 500); } return json(answer);
  }
  if (u.pathname === '/api/channel-groups') return json({ groups: [] });
  if (u.pathname === '/api/user-state') { if (req.method === 'GET') return json({}); req.resume(); req.on('end', () => json({ ok: true })); return; }
  json({ error: 'not in this harness' }, 404);
});
const PORT = await freePort(), CDP = await freePort(), chromeDir = scratch('chan-list-pushes-chrome'); await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { srv.close(); } catch { } for (const d of [chromeDir, dir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup); for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const WebSocket = require(path.join(repo, 'node_modules/ws'));
if (!(await waitPageTarget(CDP, { child: chrome }))) throw new Error('the browser showed no page');

const SEEN = `(() => { const box = (q) => { const e = document.querySelector(q); return e ? { rows: e.querySelectorAll('.chan-grow, .chan-row').length, end: !!e.querySelector('.chan-list-end'), busy: !!e.querySelector('.chan-list-end.chan-row-skeleton') } : null; }; return { all: box('.chan-groups'), card: box('.chan-sec[data-adapter="mail:a"]') }; })()`;
/** the panel in a page of its own. `push`: a whole push, applied as it returns; `quiet`: no read out and none asked for half a second */
async function open(b) {
  Object.assign(gate, { held: false, waits: [], asked: [], fails: 0 });
  const tg = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(); ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });   // (its own page is the one in hand, whichever the browser opened last)
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?b=${b}` }); if (!(await until(() => ev(`!!document.querySelector('.chan-view-btn[data-view="all"]') && document.querySelectorAll('.chan-sec[data-adapter]').length === 2`).catch(() => false)))) throw new Error('NOT FORMED: the panel did not draw its two accounts');
  const P = { ev, seen: () => ev(SEEN), push: () => ev('window.__push()'), all: () => ev(`(document.querySelector('.chan-view-btn[data-view="all"]').click(), true)`), hold: () => { gate.held = true; gate.asked = []; }, close: async () => { P.go(); ws.close(); await fetch(`http://127.0.0.1:${CDP}/json/close/${tg.id}`).catch(() => { }); },
    asks: async (n, what) => { if (!(await until(() => gate.asked.length >= n))) throw new Error(`NOT FORMED: ${what}: ${gate.asked.join()}`); }, go: () => { gate.held = false; for (const r of gate.waits.splice(0)) r(); },
    quiet: async () => { for (let n = gate.asked.length, since = Date.now(); ;) { await sleep(25); if (gate.asked.length !== n || gate.waits.length) { n = gate.asked.length; since = Date.now(); } else if (Date.now() - since > 500) return P.seen(); } } };
  return P;
}
const on = async (b, scene) => { const P = await open(b); try { return await scene(P); } finally { await P.close(); } };
const reads = () => gate.asked.filter((a) => !a.endsWith(' on')).join();

const SCENES = {
  first: async (P) => { stands(200, 60); P.hold(); await P.all(); await P.asks(1, 'All is read at its first look'); await P.push(); P.go(); const s = await P.quiet(); return { ...s.all, reads: reads() }; },
  older: async (P, n = 2) => { stands(4, 2); await P.push(); await P.all(); const was = (await P.quiet()).all; stands(200, 60); P.hold(); await P.push(); await P.asks(1, 'a push reads All anew'); for (let i = 1; i < n; i++) await P.push(); P.go(); const s = await P.quiet(); return { was: `${was.rows} ${was.end}`, ...s.all, reads: reads() }; },
  card: async (P) => {
    const CARD = '.chan-sec[data-adapter="mail:a"]'; stands(40, 2); await P.push();   // (the accounts stand in a part that may be folded, and nothing in it can be come to then; its class says whether the card is folded now, `data-fold` how it was drawn last: «no rows yet» may be a card that is open and not drawn, and a press would fold it; the end is come to anew each time, for a focus that it has already tells it nothing, and one that came while the list was read asked for nothing)
    if (!(await until(async () => { const c = (await P.seen()).card; if (c.rows === 40) return true; await P.ev(`(() => { const s = document.querySelector('${CARD}'), part = s.closest('.chan-part'); if (part && part.classList.contains('chan-part-collapsed')) part.querySelector('.chan-part-head').click(); else if (s.classList.contains('chan-collapsed')) s.querySelector('.chan-sec-head').click(); else { const e = s.querySelector('.chan-list-end'); e?.blur(); e?.focus(); } return true; })()`); await sleep(100); return false; }))) throw new Error(`NOT FORMED: the card was not read past its head: ${JSON.stringify((await P.seen()).card)} ${await P.ev(`(() => { const s = document.querySelector('${CARD}'), e = s.querySelector('.chan-list-end'); return [document.hasFocus(), document.activeElement?.className, s.className, s.closest('.chan-part')?.className, s.dataset.fold, e?.getClientRects().length].join(' | '); })()`)} ${gate.asked.join()}`);
    const was = (await P.quiet()).card;   // past its head: a page of its own read it whole
    stands(260, 2); P.hold(); await P.push(); await P.asks(1, 'a push reads the card anew'); await P.push(); P.go(); const s = await P.quiet(); return { was: `${was.rows} ${was.end}`, ...s.card, reads: reads() };
  },
  fails: async (P) => { stands(200, 60); await P.all(); await P.quiet(); P.hold(); gate.fails = 1; await P.push(); await P.asks(1, 'a push reads All anew'); await P.push(); P.go(); await P.quiet(); const alone = reads(); await P.push(); const s = await P.quiet(); return { alone, ...s.all, reads: reads() }; },
};
const J = JSON.stringify, G = {}; stands(200, 60);
console.log('the panel as it is');
G.first = await on('now.js', SCENES.first); ok(G.first.rows >= 60 && G.first.end && !G.first.busy && G.first.reads === 'all,all', '① All\'s first read meets a whole push: All is read once more, and its end stands under its rows', G.first);
G.older = await on('now.js', SCENES.older); ok(G.older.was === '6 false' && G.older.rows >= 60 && G.older.end && G.older.reads === 'all,all', '② All stood whole at six rows, and older mail came: two whole pushes around one read, and it is read once more; its end stands', G.older);
G.many = await on('now.js', (P) => SCENES.older(P, 9)); ok(G.many.end && G.many.reads === 'all,all', '③ nine of them around one read: once more, no oftener, and then nothing is asked', G.many);
G.one = await on('now.js', (P) => SCENES.older(P, 1)); ok(G.one.end && G.one.reads === 'all', '④ a push with no read out is one read', G.one);
G.card = await on('now.js', SCENES.card); ok(G.card.was === '40 false' && G.card.rows >= 200 && G.card.end && G.card.reads === 'mail:a,mail:a', '⑤ an account\'s card that was read whole past its head, the same two pushes: read once more, and its end stands', G.card);
G.fails = await on('now.js', SCENES.fails); ok(G.fails.alone === 'all' && G.fails.end && G.fails.reads === 'all,all', '⑥ a read that fails asks for nothing by itself; the next push reads the list', G.fails);
console.log('RED, each a bundle of its own');
for (const [b, name] of [['lifts.js', 'a page asked before the push lifts the mark, as the release does'], ['nobody.js', 'the mark stands, and nobody reads']]) {
  const r = { first: await on(b, SCENES.first), older: await on(b, SCENES.older), card: await on(b, SCENES.card) };
  ok(Object.values(r).every((x) => x.rows >= 60 && !x.end && !x.reads.includes(',')), `RED (${name}): the list stands there with no end under it and no read on its way`, r);
}
console.log(`    ${J(G)}`);
report();
