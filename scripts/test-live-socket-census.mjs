#!/usr/bin/env node
// test-live-socket-census — row B-e351 (主开发 r10134, lane bl-scratch — a hotfix on the release). EVERY LIVE SOCKET THE HUB's PROCESS
// ACCEPTS OR DIALS HOLDS ITS ERROR FROM ITS CREATION. The page's socket held none: the socket library closes a socket on a receiver fault
// (a message over its bound, a frame that breaks the protocol, text that is not valid UTF-8) AND emits an error on it; nobody listening,
// the runtime throws it and server.js's handler for an uncaught throw ends the hub (the vault locked at the restart).
//   ① THE CENSUS, by FIXED STRINGS over server.js and src/ — but the page's own code (src/lib/: it runs in the browser), a named row:
//      every `.handleUpgrade(` (an ACCEPT: its socket is the callback's first parameter; a call with no callback DELEGATES to a module,
//      a row naming where that module accepts) and every `new WebSocket…(` / `new WS…(` (a DIAL: its socket is the name it is given).
//      A socket is HELD where, in its creating code's own run, its name hears 'error' — `<name>.on('error'` / `.once('error'` (the name
//      bounded on its left: a neighbour's listener never holds it) or `holdSocket(<name>` (src/server/live-socket.js):
//        an accept — on the callback's own line, or in its body at the body's own level (a nested callback's listener runs later: red);
//        a dial — on its line after the constructor, or in its block at the block's own level (a `try {` opened just above it: the
//        enclosing block), never after a wait at that level (`await`), but in an awaited `new Promise(` executor (it runs before the wait);
//      comments are never read as code. ITS LIMIT, said: it reads lines, not syntax — a nested callback written on ONE line with its
//      socket's creation or listener is read as that line (none in the tree). A creation it cannot follow is RED until its row by name is written — a hand-off to a holder is
//      a row whose PIN (the holder's own text, in its own run, before any wait) must stand. `new WebSocketServer(` is a server: noServer
//      only (it never listens itself — a listening one needs its own listener: red).
//   ② no dead row; RED CONTROLS over scratch texts — each rule reds its fault and passes its held form; the fixed-string search finds
//      every constructor form the tree uses (its control: planted forms, counted)
//   ③ THE PAGE SOCKET's LEG, in a CHILD so its red can die: a server WIRED BY THE HUB's OWN HANDLER (src/ws-handler.js registerWsHandler),
//      its bound SMALL by this leg's own server (the hub's default is not touched); a real client sends a message over the bound, another
//      a text frame that is not valid UTF-8. Green: each socket is closed (1009, 1007), each fault said ONCE with its code, the hub alive.
//      RED (the holding line cut): the child dies by the uncaught throw.
// Run: node scripts/test-live-socket-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail ? `\n      ${String(detail).slice(0, 1500)}` : '')); } };

// the page's own code: its sockets end a page, never the hub
const OTHER = [['src/lib/', 'the page\'s own code — it runs in the browser (its socket\'s fault is the page\'s)']];
// a creation the census cannot follow, by name: { file, key (text on the creation's line), why, pin?: { file, anchor, text, within }, to? }
const ROWS = [
  { file: 'server.js', key: "wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));", why: 'the page\'s socket — handed to its \'connection\' listeners: src/ws-handler.js\'s connection handler holds it first thing (row B-e351)',
    pin: { file: 'src/ws-handler.js', anchor: "  wss.on('connection', (ws, req) => {", text: "    require('./server/live-socket.js').holdSocket(ws, 'a page\\'s socket');", within: 20 } },
  { file: 'server.js', key: 'desktopStream.handleUpgrade(', why: 'delegated — src/server/desktop-stream.js accepts it: its own site, judged here', to: 'src/server/desktop-stream.js' },
  { file: 'server.js', key: 'browserStream.handleUpgrade(', why: 'delegated — src/server/browser-stream.js accepts it: its own site, judged here', to: 'src/server/browser-stream.js' },
  { file: 'server.js', key: 'pathMounts.handleUpgrade(', why: 'delegated — src/server/path-mounts.js relays the upgrade RAW to its service: the person\'s socket and the service\'s both hold their error',
    pin: { file: 'src/server/path-mounts.js', anchor: '  function handleUpgrade(req, socket, head) {', text: "    up.on('error', () => { try { socket.destroy(); } catch { } });\n    socket.on('error', () => { try { up.destroy(); } catch { } });", within: 25 } },
  { file: 'src/server/cdp-mediator.js', key: '(ws) => wire(g, p, ws, up));', why: 'an agent\'s CDP connection — handed to wire(), whose own run (no wait) holds it at its end',
    pin: { file: 'src/server/cdp-mediator.js', anchor: '  function wire(g, p, ws, up) {', text: "    ws.on('error', () => closeBoth(1011, 'client error'));", within: 400 } },
];

const CREATE = /new (WebSocket\w*|WS\w*)\s*\(|\.handleUpgrade\(/g;
const COMMENT = /^\s*(\/\/|\*|\/\*)/;
const strip = (l) => String(l).replace(/\s\/\/\s.*$/, '');   // a trailing comment is never code (a URL's // has no space before it)
const indentOf = (l) => l.length - l.trimStart().length;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hearsRe = (name) => new RegExp(`(?<![\\w$.])${esc(name)}\\??\\.(on|once)\\(\\s*'error'|holdSocket\\(\\s*${esc(name)}\\b`);
/** the part of a line that runs BEFORE a wait on it: all of it without an `await`; up to the await — or an awaited Promise's executor */
const beforeWait = (s) => { const i = s.search(/\bawait\b/); if (i < 0) return s; return /\bawait\s+new Promise\(/.test(s) ? s : s.slice(0, i); };

/** where the socket `name` made at line i is held: 'line' | 'body' | 'block' | null */
function heldAt(lines, i, name, kind, after) {
  const rx = hearsRe(name);
  if (kind === 'accept') {
    const cb = new RegExp(`\\(\\s*${esc(name)}\\s*(,[^)]*)?\\)\\s*=>\\s*(\\{)?`).exec(after);
    const rest = cb ? after.slice(cb.index + cb[0].length) : '';
    if (rx.test(beforeWait(rest))) return 'line';
    if (!cb || !cb[2] || rest.trim() !== '') return null;
    let j = i + 1;
    while (j < lines.length && !lines[j].trim()) j++;
    if (j >= lines.length) return null;
    const base = indentOf(lines[j]);
    for (; j < lines.length; j++) {
      const raw = lines[j]; if (!raw.trim() || COMMENT.test(raw)) continue;
      const s = strip(raw);
      if (indentOf(s) < base) return null;
      if (indentOf(s) === base) { if (rx.test(beforeWait(s))) return 'body'; if (/\bawait\b/.test(s)) return null; }
    }
    return null;
  }
  if (rx.test(beforeWait(after))) return 'line';
  let base = indentOf(lines[i]);
  // a creation inside a `try {` opened on the line above: its statement goes on in the enclosing block, after the try
  for (let k = i - 1; k >= 0; k--) { const p = lines[k]; if (!p.trim() || COMMENT.test(p)) continue; if (/\btry\s*\{\s*$/.test(strip(p)) && indentOf(p) < base) base = indentOf(p); break; }
  for (let j = i + 1; j < lines.length; j++) {
    const raw = lines[j]; if (!raw.trim() || COMMENT.test(raw)) continue;
    const s = strip(raw);
    if (indentOf(s) < base) return null;
    if (indentOf(s) === base) { if (rx.test(beforeWait(s))) return 'block'; if (/\bawait\b/.test(s)) return null; }
  }
  return null;
}

/** one file's text → its sites: { kind: accept | dial | server | delegate, line, name, held, text } */
function sitesOf(file, text) {
  const lines = String(text).split('\n'), out = [];
  lines.forEach((raw, i) => {
    if (COMMENT.test(raw)) return;
    const L = strip(raw);
    for (const m of L.matchAll(CREATE)) {
      const after = L.slice(m.index + m[0].length), at = `${file}:${i + 1}`, text = L.trim().slice(0, 110);
      if (m[0].startsWith('.handleUpgrade')) {
        const cb = /\(\s*([\w$]+)\s*(,[^)]*)?\)\s*=>/.exec(after);
        if (!cb) { out.push({ kind: 'delegate', at, line: raw, text, held: null }); continue; }
        out.push({ kind: 'accept', at, line: raw, text, name: cb[1], held: heldAt(lines, i, cb[1], 'accept', after) });
      } else if (m[1].startsWith('WebSocketServer')) {
        out.push({ kind: 'server', at, line: raw, text, held: /noServer:\s*true/.test(after) ? 'noServer' : null });
      } else {
        const nm = /([\w$]+)\s*=\s*$/.exec(L.slice(0, m.index));
        out.push({ kind: 'dial', at, line: raw, text, name: nm ? nm[1] : null, held: nm ? heldAt(lines, i, nm[1], 'dial', after) : null });
      }
    }
  });
  return out;
}

/** a row's pin: its text once in its file, within `within` lines after its anchor, no wait at its own level between them */
function pinStands(pin, read) {
  let t = ''; try { t = read(pin.file); } catch { return `${pin.file} unreadable`; }
  if (t.split(pin.anchor).length !== 2) return `its anchor is not once in ${pin.file}`;
  if (t.split(pin.text).length !== 2) return `its holder's text is not once in ${pin.file}`;
  const a = t.slice(0, t.indexOf(pin.anchor)).split('\n').length, p = t.slice(0, t.indexOf(pin.text)).split('\n').length;
  if (!(p > a && p - a <= pin.within)) return `its holder is not within ${pin.within} lines after its anchor (${p - a})`;
  const lines = t.split('\n'), level = indentOf(pin.text.split('\n')[0]);
  for (let k = a; k < p - 1; k++) { const s = strip(lines[k]); if (!COMMENT.test(lines[k]) && indentOf(s) === level && /\bawait\b/.test(s)) return `a wait stands before its holder (${pin.file}:${k + 1})`; }
  return null;
}

/** the whole judgement over a tree: { sites, faults, dead } */
function judge(files, read, rows = ROWS, other = OTHER) {
  const sites = [], faults = [], used = new Set();
  for (const f of files) {
    if (other.some(([p]) => f.startsWith(p))) continue;
    for (const s of sitesOf(f, read(f))) {
      sites.push(s);
      if (s.held) continue;
      const r = rows.find((x) => x.file === f && s.line.includes(x.key));
      if (!r) { faults.push(`${s.at} ${s.kind}${s.name ? ` [${s.name}]` : ''}: ${s.text} — not held in its own run (a listener on its name, before any wait), and no row names it`); continue; }
      used.add(r);
      const why = r.pin ? pinStands(r.pin, read) : r.to ? (sitesOf(r.to, read(r.to)).some((x) => x.kind === 'accept' && x.held) ? null : `${r.to} accepts nothing it holds`) : null;
      if (why) faults.push(`${s.at}: its row («${r.key}») — ${why}`);
    }
  }
  const dead = [...rows.filter((r) => !used.has(r)).map((r) => `row ${r.file} «${r.key}» names no unheld site`), ...other.filter(([p]) => !files.some((f) => f.startsWith(p) && sitesOf(f, read(f)).length)).map(([p]) => `${p} holds no site`)];
  return { sites, faults, dead };
}

const treeFiles = () => {
  const out = ['server.js'];
  const walk = (dir) => { for (const n of fs.readdirSync(path.join(REPO, dir)).sort()) { const rel = `${dir}/${n}`; const st = fs.statSync(path.join(REPO, rel)); if (st.isDirectory()) walk(rel); else if (n.endsWith('.js')) out.push(rel); } };
  walk('src');
  return out;
};
const readTree = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const WSH_SRC = readTree('src/ws-handler.js'), HOLD_LINE = WSH_SRC.split('\n').find((l) => l.startsWith(ROWS[0].pin.text)) || ROWS[0].pin.text;   // the page socket's holding line, whole (its comment too)

console.log('① every live socket the hub\'s process accepts or dials holds its error from its creation (row B-e351)');
const FILES = treeFiles(), J = judge(FILES, readTree);
const n = (k) => J.sites.filter((s) => s.kind === k).length;
console.log(`  · ${FILES.length} files — ${n('accept')} accepts, ${n('dial')} dials, ${n('delegate')} delegations, ${n('server')} socket servers; ${ROWS.length} rows`);
for (const s of J.sites) console.log(`    ${s.held ? `held (${s.held})` : 'row'}  ${s.kind.padEnd(8)} ${s.at}${s.name ? ` [${s.name}]` : ''}`);
ok(n('accept') >= 4 && n('dial') >= 15 && J.faults.length === 0, `every accept and every dial is held in its own run, or its row's holder stands (${J.sites.length} sites)`, J.faults.join(' | '));
ok(J.dead.length === 0, '② no dead row (each names an unheld site; the page\'s folder still holds its sockets)', J.dead.join(' | '));

console.log('② red controls over scratch texts');
const scratch = (text) => judge(['x.js'], () => text, [], []);
const red = (text) => scratch(text).faults.length > 0, green = (text) => scratch(text).faults.length === 0 && scratch(text).sites.length > 0;
ok(red("const s = new WebSocket(u);\nsend(s);\n") && green("const s = new WebSocket(u);\ns.on('error', () => { });\n"), 'c1 a dial with no listener is RED; its held form passes');
ok(red("const s = new WebSocket(u);\nrs.on('error', () => { });\nws.s.on('error', () => { });\n"), 'c2 a NEIGHBOUR\'s listener (another name ending in the same letters, or a member of another) never holds it: RED');
ok(red("async function f() {\n  const s = new WebSocket(u);\n  await ready;\n  s.on('error', () => { });\n}\n"), 'c3 a listener AFTER A WAIT is RED');
ok(red("const s = new WebSocket(u); // s.on('error', () => { });\n// s.on('error', () => { });\n/* s.on('error', () => { }); */\n"), 'c4 a listener in a COMMENT is never code: RED');
ok(red("const s = new WebSocket(u);\ns.on('open', () => {\n  s.on('error', () => { });\n});\n"), 'c5 a listener in a NESTED callback (added only once it opens) is RED');
ok(red("wss.handleUpgrade(req, socket, head, (ws) => { route(ws); });\n") && green("wss.handleUpgrade(req, socket, head, (ws) => { holdSocket(ws, 'x'); route(ws); });\n")
  && green("wss.handleUpgrade(req, socket, head, (ws) => {\n  ws.on('error', () => { });\n  route(ws);\n});\n") && red("wss.handleUpgrade(req, socket, head, (ws) => {\n  route(ws);\n  ws.on('open', () => {\n    ws.on('error', () => { });\n  });\n});\n"),
  'c6 an ACCEPT with no listener in its callback is RED; held on its line or at its body\'s level passes; nested is RED');
ok(red("const w = new WebSocketServer({ port: 0 });\n") && green("const w = new WebSocketServer({ noServer: true });\n"), 'c7 a LISTENING socket server is RED; noServer passes');
ok(red("track(new WebSocket(u));\n") && red("x.handleUpgrade(req, socket, head);\n"), 'c8 a dial with NO NAME and a DELEGATION with no row are RED');
ok(green("function f() {\n  let ws = null;\n  try {\n    ws = new WSClass(u, {\n      a: 1,\n    });\n  } catch (e) { return; }\n  ws.on('error', () => { });\n}\n"), 'c9 a dial in a `try` block, held after it in the enclosing block, passes');
ok(green("async function f() {\n  let ws = null; try { ws = new WebSocketImpl(u); } catch (e) { return; }\n  const opened = await new Promise((r) => { ws.once('open', () => r(true)); ws.once('error', () => r(false)); });\n}\n")
  && red("async function f() {\n  let ws = null; try { ws = new WebSocketImpl(u); } catch (e) { return; }\n  await later(); ws.on('error', () => { });\n}\n"), 'c10 an awaited Promise\'s executor holds it (it runs before the wait); a listener after an await on one line is RED');
{
  const forms = "a = new WebSocket(u);\nb = new WebSocketImpl(u);\nc = new WebSocketClient(u);\nd = new WSClass(u);\ne = new WS(u);\nsrv.handleUpgrade(q, s, h, (z) => { });\n";
  ok(scratch(forms).sites.length === 6, `c11 the fixed-string search finds every constructor form the tree uses (WebSocket, …Impl, …Client, WSClass, WS) and an accept (${scratch(forms).sites.length} of 6)`);
}
{
  const t = readTree('src/ws-handler.js'), cut = t.replace(HOLD_LINE + '\n', '');
  const r = judge(FILES, (f) => (f === 'src/ws-handler.js' ? cut : readTree(f)));
  ok(t !== cut && r.faults.some((x) => x.includes("holder's text is not once")), 'c12 a row\'s holder that went away reds its row (the page socket\'s hold cut from src/ws-handler.js)');
}

console.log('③ the page socket\'s leg — a server wired by the hub\'s own handler, in a child');
const MR = mutantCopies('live-socket-legs', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-live-socket-'));
const CHILD = path.join(tmp, 'page-socket.cjs');
fs.writeFileSync(CHILD, [
  "'use strict';",
  '// the page socket\'s leg (test-live-socket-census, row B-e351): a real client over a SMALL bound (this leg\'s own server: the hub\'s default',
  '// is not touched), and a text frame that is not valid UTF-8 — each on its own socket, to a server wired by the hub\'s own handler',
  'const [mod, repo, bound] = process.argv.slice(2);',
  "const rq = require('module').createRequire(repo + '/package.json');",
  "const { WebSocketServer, WebSocket } = rq('ws');",
  'const WSH = require(mod);',
  "const said = []; const warn0 = console.warn; console.warn = (...a) => { said.push(a.join(' ')); warn0(...a); };",
  "const wss = new WebSocketServer({ host: '127.0.0.1', port: 0, maxPayload: Number(bound) });",
  'wss._heartbeatTimer = true;   // no heartbeat in a leg (test-caps-held\'s own form)',
  "const ctx = new Proxy({ activeSessions: new Map(), WS_OPEN: 1, fs: require('fs'), path: require('path'), os: require('os'), telemetry: { record() { } }, serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });",
  'WSH.registerWsHandler(wss, ctx);',
  'const one = (port, send) => new Promise((resolve) => {',
  "  const c = new WebSocket('ws://127.0.0.1:' + port + '/');",
  "  c.on('error', () => { });",
  "  c.on('open', () => send(c));",
  "  c.on('close', (code) => resolve(code));",
  '});',
  "wss.on('listening', async () => {",
  '  const port = wss.address().port;',
  "  const big = await one(port, (c) => c.send('x'.repeat(Number(bound) * 4)));",
  '  const bad = await one(port, (c) => c.send(Buffer.from([0x68, 0xff, 0xfe, 0x69]), { binary: false }));',
  '  setTimeout(() => {   // a turn later: a late throw would have ended this process by now',
  "    process.stdout.write(JSON.stringify({ alive: true, big, bad, said: said.filter((l) => l.includes('[live-socket]')) }) + '\\n');",
  '    process.exit(0);',
  '  }, 300);',
  '});',
  "setTimeout(() => { process.stdout.write(JSON.stringify({ alive: true, hung: true }) + '\\n'); process.exit(3); }, 15000);",
  '',
].join('\n'));
const DEAF = MR.write('src/ws-handler.js', anchored(WSH_SRC, HOLD_LINE + '\n', '', 'the page socket held'), 'page-socket-deaf');
const inChild = (mod) => new Promise((resolve) => {
  const c = spawn(process.execPath, [CHILD, mod, REPO, '1024'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = ''; c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
  let hung = false; const kill = setTimeout(() => { hung = true; try { c.kill('SIGKILL'); } catch { } }, 25000);
  c.on('close', (code) => { clearTimeout(kill); let v = null; try { v = JSON.parse(so.trim().split('\n').pop()); } catch { } resolve({ code, hung, v, why: (se.match(/WS_ERR_[A-Z0-9_]+/) || [''])[0], tail: se.slice(-400) }); });
});
const g = await inChild(path.join(REPO, 'src/ws-handler.js')), r = await inChild(DEAF);
const lines = (g.v && Array.isArray(g.v.said)) ? g.v.said : [];
ok(g.code === 0 && !!g.v && g.v.alive === true && g.v.big === 1009 && g.v.bad === 1007,
  `a message over the bound and a frame that is not valid UTF-8 each end THAT socket (closed ${g.v && g.v.big} and ${g.v && g.v.bad}); the hub lives`, JSON.stringify({ code: g.code, v: g.v, tail: g.tail }));
ok(lines.length === 2 && lines.filter((l) => l.includes('WS_ERR_UNSUPPORTED_MESSAGE_LENGTH')).length === 1 && lines.filter((l) => l.includes('WS_ERR_INVALID_UTF8')).length === 1,
  `each fault is said ONCE, with its code (${lines.length} lines)`, JSON.stringify(lines));
ok(!r.hung && r.code !== 0 && r.why === 'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH',
  `RED (the holding line cut): the child dies by the uncaught throw (${r.hung ? 'HUNG' : `${r.why || 'no code'}, exit ${r.code}`})`, JSON.stringify({ code: r.code, why: r.why, tail: r.tail }));
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
