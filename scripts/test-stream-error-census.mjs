#!/usr/bin/env node
// test-stream-error-census — 主开发 r9799 / r9801 (4), lane bl-scratch. AN UNHEARD STREAM ERROR IS THE WHOLE HUB DOWN: a stream the hub's
// own process makes emits 'error' with no listener ⇒ server.js's uncaughtException exit — every person's sessions end. The rescue's temp
// writer (src/transcript-service.js) did it on a load red; this census holds the CLASS, so a new one without a listener is red at the gate.
//   ① every `createWriteStream(` of the hub's process holds its error FROM ITS CREATION: a listener on its variable on its own line or within
//      the next few lines, or it is an argument of a pipeline (which holds every stream's error) — one named row for a factory that only
//      hands the call on
//   ② EVERY `createReadStream(` is judged (主开发 r10041 (b): the census fails toward RED where it cannot follow a name): held by a listener
//      on its own line or the next few, a pipeline, or its own `for await` — never `createReadStream(x).pipe(res)`; a
//      creation it cannot judge is RED until its row is written (a stream handed through a helper is a row by name)
//   ③ every child whose stdin is written or ended holds that stdin's error (EPIPE: a child that died) — `<child>.stdin.on('error'` in its
//      file (a bare `stdin` handed in as a parameter: `stdin.on('error'`), or a named row
//   ④ every `.pipe(` is counted per file, EXACT: each row names what holds both ends (a pipe forwards no error) — a new pipe reds its row
//      until it is judged and the count moved
//   ⑤ no dead row; RED CONTROLS over scratch sources: each rule reds its own fault and passes its held form
// THE SCOPE: server.js and every src/ file — but the device agent's own process (src/agentd/agentd.js, its attach command, and the
// modules only it loads), whose exit is not the hub's; the agent's modules the hub loads (its client, mux, socket, file helpers) are in
// THE JUDGE (主开发 r10134, the round's MUST, (a) and (b)): a name is bounded on its LEFT (a neighbour's `res.on('error'` never holds a
// stream named `s`); the near rule ENDS AT THE FIRST WAIT (`await` / `yield`: a listener after it is red); a same-line listener holds only on
// the creation's OWN chain (`.on('data' | 'end' | 'open' | 'close' | 'ready' | 'finish')` links, then `.on('error'`) — never past a `.pipe(`,
// which hands back its destination; NO COMMENT IS READ AS CODE; a child's stdin is held by a listener whose own function holds the write
// (acorn's spans), never by another function's child of that name; a stream constructor named without its call (an alias, a seam's key,
// a renamed destructure, a computed name) is red until its row
// ITS LIMITS — WHAT IT DOES NOT JUDGE (r10134 (c)), each with where it is judged instead, or that it is not:
//   · a child process's OWN 'error' (a start that fails: ENOENT, EMFILE) — not judged here; §94's spawn census rows every start
//     (scripts/spawn-env-census.mjs) but not its listener: named for the class's next unit (its ten lines first)
//   · net and tls sockets, the hub's own http(s) requests and their responses — not judged here: the class's next unit
//   · LIVE SOCKETS (a page's, a device's dial-in, the desktop and browser streams, the CDP mediation, every WebSocket the hub dials) —
//     scripts/test-live-socket-census.mjs (row B-e351)
//   · worker threads, file watchers (fs.watch: a bare one ended this hub once, 2026-11-19) — not judged here: the class's next unit
//   · transforms and duplexes built in code (zlib, base64Decoder, an archive library's) — judged only where they are piped (④ counts
//     the pipe and its row names both ends); one never piped is not judged
//   · a line reader (readline) — it hands its input's error to its interface: no holder here (the hub has none)
//   · a stream handed through a helper, or a renamed variable — judged where its creation is seen; a hand-off is a row by name
//   · ④ counts pipes per file: swapping one pipe for another keeps its count — the row's words are read at the change, not by this judge
// Run: node scripts/test-stream-error-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { createRequire } from 'node:module';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const acorn = createRequire(path.join(REPO, 'package.json'))('acorn');
let pass = 0, fail = 0;
const ok = (c, n, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail ? ' — ' + detail : '')); } };

// the device agent's process, not the hub's: its folder and the modules only it loads (each must stand: a stale name is red)
const OTHER_PROCESS = [
  ['src/agentd/agentd.js', 'the device agent itself — its own process (the hub loads only its client, mux, socket and file helpers: those are in scope)'],
  ['src/agentd/attach-cli.js', 'the attach command — its own CLI process'],
  ['src/desktop-sound.js', 'loaded only by the device agent (its desktop sound)'],
  ['src/desktop-mic.js', 'loaded only by the device agent (its microphone)'],
  ['src/input-inject.js', 'loaded only by the device agent (its input)'],
  ['src/agentd/stream-screen.js', 'loaded only by the device agent (its screen stream: setup-mode, its own)'],
  ['src/agentd/stream-mac.js', 'loaded only by the device agent (its mac screen, through stream-screen)'],
  ['src/agentd/stream-window-source.js', 'loaded only by the device agent (a window\'s stream)'],
];
// ① a call that only HANDS createWriteStream on (its caller's stream is judged where it is made): [file, the line's text, why]
const WRITE_ROWS = [
  ['src/server/engine-distribution.js', 'createWriteStream: (f, o) => fs.createWriteStream(f, o)', 'the io seam: it hands the call on — the stream it makes is judged at its use (ws, held on its next lines)'],
];
// ② a read stream the census cannot follow, by name: [file, the line's text, why] — none today (every one is judged by a rule)
const READ_ROWS = [];
// ③ a child whose stdin is written without a listener in its file: [file, child, why] — none today
const STDIN_ROWS = [];
// (b) a stream constructor named without its call (an alias, a seam's key, a destructure): [file, the line's text, why]
const ALIAS_ROWS = [
  ['src/server/engine-distribution.js', 'createWriteStream: (f, o) => fs.createWriteStream(f, o)', 'the io seam\'s key — its one call is judged where it is made (the stream it hands back is held at its use)'],
  ['src/server/upload-resume.js', 'createWriteStream = fs.createWriteStream', 'a seam handed in for the suite under the SAME name: its one call (a piece written through a pipeline) is judged where it is made'],
];
// ④ [file, pipes, what holds both ends]
const PIPE_ROWS = [
  ['src/server/mounts-plugins-wiring.js', 1, 'its reader → res: THE FILE REPLY (src/server/file-reply.js fileReader, 主开发 r10134 (e)) — the reader holds its error (a status before any header, destroy after it); the client that leaves ends the reader'],
  ['src/server/plugin-loader.js', 3, 'its reader → res ×3: THE FILE REPLY (src/server/file-reply.js fileReader, r10134 (e)) — each reader holds its error; the client that leaves ends it'],
  ['src/server/published-pages.js', 1, 'its reader → res: THE FILE REPLY (src/server/file-reply.js fileReader, r10134 (e)) — a public route'],
  ['src/agent-routes.js', 2, 'st→res ×2: st holds its error (res.destroy) before the pipe; res is the server response'],
  ['src/app-serve.js', 1, 'the fetched response → ws: both hold their error on the lines before'],
  ['src/cli-call.js', 1, 'piped → req: both hold their error'],
  ['src/interface/relay.js', 4, 'a → res (a holds, res.destroy); req → out (out holds); socket ↔ sock (both hold)'],
  ['src/remote-fs.js', 2, 'child.stdout → res and child.stdout → ws: a dead child\'s stdout ends (EOF), ws holds its error (r9801 (4)), res is the server response'],
  ['src/routes/channels.js', 3, 'rs/st → res ×3: each holds its error on the line before'],
  ['src/routes/chat-attachments.js', 2, 'rs → the base64 decoder → res: rs and the decoder hold theirs (res.destroy)'],
  ['src/routes/files.js', 5, 'child.stdout → outStream (outStream holds); srcChild.stdout → destChild.stdin (its stdin holds); reader → w.stdin and reader → w (both hold); the zip\'s child.stdout → res (the child\'s error heard first, r9801 (4))'],
  ['src/routes/window-targets.js', 1, 's → res: s holds its error'],
  ['src/safe-fetch.js', 1, 'res → gunzip: both hold theirs'],
  ['src/server/desktop-webrtc.js', 1, 'src → tee: both hold theirs'],
  ['src/server/egress-proxy.js', 6, 'ur → res, req → up (up holds), t ↔ sock and up ↔ sock (every socket holds)'],
  ['src/server/loop-holds.js', 1, 'st → res: st holds its error'],
  ['src/server/path-mounts.js', 4, 'ur → res, req → up (up holds), socket → up → socket (both hold)'],
  ['src/webdav.js', 2, 'stream → res (stream holds), req → w (w holds)'],
];

const COMMENT = /^\s*(\/\/|\*|\/\*)/;
const NEAR = 8;   // the lines after a creation in which its listener stands (its own statement, before any wait)
const scopeFiles = (repo) => {
  const out = ['server.js'];
  const walk = (dir) => { for (const n of fs.readdirSync(path.join(repo, dir)).sort()) { const rel = `${dir}/${n}`; const st = fs.statSync(path.join(repo, rel)); if (st.isDirectory()) walk(rel); else if (n.endsWith('.js')) out.push(rel); } };
  walk('src');
  return out.filter((f) => !OTHER_PROCESS.some(([p]) => f === p));
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 主开发 r10134 (the class's round, its MUST and (a), (b)): the name is bounded on its LEFT (a neighbour's listener — `res`, `ws`, `rs` for
// a stream named `s` — never holds it); the near rule ENDS AT THE FIRST WAIT (a listener after an `await` / `yield` is red: an open fault
// lands in that wait); a same-line listener holds only on the creation's OWN chain (`pipe` hands back its destination: a listener after
// it is the reply's); NO COMMENT IS READ AS CODE; a child's stdin is held by a listener whose own function holds the write
const codeOf = (line) => (COMMENT.test(line) ? '' : String(line).replace(/\s\/\/\s.*$/, ''));   // a trailing comment is never code (a URL's // has no space before it)
const WAIT = /\b(await|yield)\b/;
const hearsRe = (v) => new RegExp(`(?<![\\w$.])${esc(v)}\\??\\.(on|once)\\('error'`);
const beforeWait = (s) => { const m = WAIT.exec(s); return m ? s.slice(0, m.index) : s; };
/** the creation's own line (from the creation on), then the next NEAR lines — ending at the first wait; its own for-await is its reader */
function heldNear(lines, i, v, after) {
  const re = hearsRe(v), forAwait = new RegExp(`for\\s+await\\s*\\([^)]*\\bof\\s+${esc(v)}\\b`);
  for (let k = i; k < Math.min(lines.length, i + NEAR + 1); k++) {
    const s = k === i ? after : codeOf(lines[k]);
    if (re.test(beforeWait(s)) || forAwait.test(s)) return true;
    if (WAIT.test(s)) return false;
  }
  return false;
}
/** the index of the paren that closes the one opened at `open` (strings skipped) — -1 when the line does not close it */
function closeOf(s, open) {
  let d = 0, q = null;
  for (let j = open; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '(') d++;
    else if (c === ')') { d--; if (d === 0) return j; }
  }
  return -1;
}
/** a same-line listener on the creation's OWN chain: `create…Stream(…)` then only `.on/.once('data' | 'end' | 'open' | 'close' | 'ready' |
 *  'finish', …)` links before `.on('error'` — never past a `.pipe(` (its destination's) nor a `;` */
function chainHeld(s, open) {
  let k = closeOf(s, open);
  while (k >= 0) {
    const m = /^\s*\.(on|once)\(\s*'([\w-]+)'/.exec(s.slice(k + 1));
    if (!m) return false;
    if (m[2] === 'error') return true;
    if (!['data', 'end', 'open', 'close', 'ready', 'finish'].includes(m[2])) return false;
    k = closeOf(s, s.indexOf('(', k + 1));
  }
  return false;
}
const varOf = (line, call) => { const m = new RegExp(`(?:^|[^\\w$.])([\\w$]+)\\s*=\\s*(?:await\\s+)?[\\w$.]*${call}\\(`).exec(line); return m ? m[1] : null; };
/** the function spans of a text (acorn) — a stdin's listener holds its write when the listener's innermost function holds the write */
function fnSpans(text) {
  let ast = null;
  for (const sourceType of ['script', 'module']) { try { ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); break; } catch { ast = null; } }
  if (!ast) return null;
  const out = [[0, text.length]];
  (function walk(n) { if (!n || typeof n.type !== 'string') return; if (/Function/.test(n.type)) out.push([n.start, n.end]); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } })(ast);
  return out;
}
const innermost = (spans, at) => spans.filter(([a, b]) => a <= at && at < b).reduce((x, y) => (y[1] - y[0] < x[1] - x[0] ? y : x));
// ① + ② + ③ over one file's text → the faults found
function judgeText(file, text) {
  const lines = String(text).split('\n'), out = { writes: [], reads: [], stdins: [], aliases: [], sites: { writes: 0, reads: 0, stdins: 0 }, pipes: 0 };
  const code = lines.map(codeOf), offs = []; { let o = 0; for (const l of lines) { offs.push(o); o += l.length + 1; } }
  let spans;   // read once, when a stdin is written
  code.forEach((line, i) => {
    if (!line.trim()) return;
    out.pipes += (line.match(/\.pipe\(/g) || []).length;
    // (b): a creation the census cannot SEE is red until its row — an alias, a renamed destructure, a computed name
    for (const m of line.matchAll(/\bcreate(Read|Write)Stream\b(?!\s*\()/g)) if (!ALIAS_ROWS.some(([f, key]) => f === file && line.includes(key))) out.aliases.push(`${file}:${i + 1} ${line.trim().slice(0, 110)}`);
    for (const m of line.matchAll(/create(Write|Read)Stream\(/g)) {
      const read = m[1] === 'Read', open = m.index + m[0].length - 1, after = line.slice(m.index), v = varOf(line, `create${m[1]}Stream`);
      out.sites[read ? 'reads' : 'writes']++;
      const held = new RegExp(`pipeline\\([^;]*create${m[1]}Stream\\(`).test(line) || chainHeld(line, open)
        || (read && new RegExp(`for\\s+await\\s*\\([^)]*\\bof\\s+[\\w$.]*createReadStream\\(`).test(line))
        || (v && heldNear(code, i, v, after))
        || (read ? READ_ROWS : WRITE_ROWS).some(([f, key]) => f === file && line.includes(key));
      if (!held) out[read ? 'reads' : 'writes'].push(`${file}:${i + 1} ${line.trim().slice(0, 110)}${read && /createReadStream\([^;]*?\)\.pipe\(/.test(line) ? ' (piped with no listener)' : ''}`);
    }
    for (const m of line.matchAll(/(?<![\w$.])(?:((?:[\w$]+\??\.)*[\w$]+)\??\.)?stdin\??\.(write|end)\(/g)) {
      const c = (m[1] || '').replace(/\?\./g, '.');   // the child by its WHOLE receiver (`child`, `this.proc`, `pp.dec`)
      if (c === 'process') continue;   // the hub's own stdin is not a child's
      out.sites.stdins++;
      const re = new RegExp(`(?<![\\w$.])${c ? `${c.split('.').map(esc).join('\\??\\.')}\\??\\.` : ''}stdin\\??\\.(on|once)\\('error'`, 'g');
      if (spans === undefined) spans = fnSpans(text);
      const at = offs[i] + m.index;
      let held = false;
      code.forEach((l2, k) => { if (held) return; for (const h of l2.matchAll(re)) { const ho = offs[k] + h.index; if (!spans) { held = true; return; } const [a, b] = innermost(spans, ho); if (a <= at && at < b) { held = true; return; } } });
      held = held || STDIN_ROWS.some(([f, ch]) => f === file && ch === (c || 'stdin'));
      if (!held && !out.stdins.some((x) => x.startsWith(`${file}:${i + 1} `))) out.stdins.push(`${file}:${i + 1} ${c || 'stdin'}: ${line.trim().slice(0, 100)}`);
    }
  });
  return out;
}

const files = scopeFiles(REPO), seen = { writes: 0, reads: 0, stdins: 0 }, faults = { writes: [], reads: [], stdins: [], aliases: [] }, pipes = new Map();
for (const f of files) {
  const j = judgeText(f, fs.readFileSync(path.join(REPO, f), 'utf8'));
  for (const k of ['writes', 'reads', 'stdins']) { seen[k] += j.sites[k]; faults[k].push(...j[k]); }
  faults.aliases.push(...j.aliases);
  if (j.pipes) pipes.set(f, j.pipes);
}
console.log(`  · the hub's process: ${files.length} files — ${seen.writes} write streams, ${seen.reads} read streams, ${seen.stdins} child stdin writes, ${[...pipes.values()].reduce((a, b) => a + b, 0)} pipes`);
ok(seen.writes >= 9 && faults.writes.length === 0, `① every write stream of the hub's process holds its error from its creation (${seen.writes})`, faults.writes.join(' | '));
ok(seen.reads >= 20 && faults.reads.length === 0, `② every read stream of the hub's process holds its error from its creation — judged, or red until its row is written (${seen.reads})`, faults.reads.join(' | '));
ok(faults.aliases.length === 0, `(b) every stream constructor is named with its call where the census can see it — an alias, a seam's key or a renamed destructure is red until its row (${ALIAS_ROWS.length} rows)`, faults.aliases.join(' | '));
ok(seen.stdins >= 15 && faults.stdins.length === 0, `③ every child whose stdin is written holds that stdin's error (${seen.stdins} writes)`, faults.stdins.join(' | '));
const pipeOff = [...new Set([...pipes.keys(), ...PIPE_ROWS.map(([f]) => f)])].filter((f) => (pipes.get(f) || 0) !== ((PIPE_ROWS.find(([g]) => g === f) || [])[1] || 0)).map((f) => `${f}: ${pipes.get(f) || 0} pipes, its row ${(PIPE_ROWS.find(([g]) => g === f) || [])[1] || 'none'}`);
ok(pipeOff.length === 0, `④ every pipe is judged — the count per file EXACT (${pipes.size} files): a new pipe is judged (both ends) and its row moved`, pipeOff.join(' | '));
const dead = [...OTHER_PROCESS.filter(([p]) => !fs.existsSync(path.join(REPO, p))).map(([p]) => `scope ${p}`), ...READ_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `read row ${f}`), ...WRITE_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `write row ${f}`), ...STDIN_ROWS.filter(([f]) => !fs.existsSync(path.join(REPO, f))).map(([f]) => `stdin row ${f}`), ...PIPE_ROWS.filter(([, , why]) => String(why).length < 12).map(([f]) => `pipe row ${f} says nothing`), ...ALIAS_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `alias row ${f}`)];
ok(dead.length === 0, '⑤ no dead row, every row says why', dead.join(' | '));
// ⑤ RED CONTROLS — the same judge over scratch texts
const red = (src) => judgeText('scratch/control.js', src);
const c1 = red("const ws = fs.createWriteStream(p);\nws.write('x');\n"), c2 = red("const ws = fs.createWriteStream(p);\nws.on('error', () => { });\n");
const c3 = red("fs.createReadStream(p).pipe(res);\n"), c4 = red("const rs = fs.createReadStream(p); rs.on('error', () => res.destroy()); rs.pipe(res);\n");
const c5 = red("const child = spawn('x');\nchild.stdin.write('y');\n"), c6 = red("const child = spawn('x');\nchild.stdin.on('error', () => { });\nchild.stdin.end('y');\n");
const c7 = red("await pipeline(a, fs.createWriteStream(p));\n");
const c8 = red("const rs = open(p);\nfunction f(q) { return fs.createReadStream(q); }\n"), c9 = red("const rs = fs.createReadStream(p);\nfor await (const b of rs) { }\n"), c10 = red("function feed(stdin) { stdin.write('x'); }\n"), c11 = red("function feed(stdin) { stdin.on('error', () => { }); stdin.end('x'); }\n"), c12 = red("process.stdin.end();\n");
ok(c1.writes.length === 1 && c2.writes.length === 0 && c3.reads.length === 1 && c4.reads.length === 0 && c5.stdins.length === 1 && c6.stdins.length === 0 && c7.writes.length === 0 && c8.reads.length === 1 && c9.reads.length === 0 && c10.stdins.length === 1 && c11.stdins.length === 0 && c12.sites.stdins === 0,
  '⑤ RED CONTROLS: an unheard write stream, a read stream piped with no listener, a read stream handed out of a helper (it cannot be followed: RED until its row), a child stdin and a bare handed-in stdin written with none are each RED; their held forms (a pipeline, its own for-await) pass; the hub\'s own stdin is no child\'s',
  JSON.stringify({ c1: c1.writes, c2: c2.writes, c3: c3.reads, c4: c4.reads, c5: c5.stdins, c6: c6.stdins, c7: c7.writes, c8: c8.reads, c9: c9.reads, c10: c10.stdins, c11: c11.stdins }));
// 主开发 r10134 — THE ROUND's FORMS, each RED; their held forms pass
const c13 = red("const s = fs.createReadStream(p); res.on('error', f); s.pipe(res);\n"), c13b = red("const s = fs.createReadStream(p);\nws.on('error', f);\nrs.on('error', f);\nx.s.on('error', f);\ns.pipe(res);\n");
const c14 = red("fs.createReadStream(p).pipe(res).on('error', f);\n"), c14b = red("fs.createReadStream(p).pipe(res); req.on('error', f);\n"), c14c = red("const h = crypto.createHash('sha256'); fs.createReadStream(p).on('data', (b) => { n += b.length; h.update(b); }).on('error', f).on('end', g);\n");
const c15 = red("async function f() {\n  const w = fs.createWriteStream(p);\n  await x();\n  w.on('error', g);\n}\n"), c15b = red("async function f() {\n  const w = fs.createWriteStream(p); await x(); w.on('error', g);\n}\n");
const c16 = red("const w = fs.createWriteStream(p); // w.on('error', f)\nw.write(1);\n"), c16b = red("const child = spawn('x');\n// child.stdin.on('error', () => { });\nchild.stdin.write('y');\n");
const c17 = red("function a() { const child = spawn('x'); child.stdin.write('y'); }\nfunction b(child) { child.stdin.on('error', () => { }); }\n"), c17b = red("function a() {\n  const child = spawn('x');\n  const send = (o) => child.stdin.write(o);\n  child.stdin.on('error', () => { });\n  send('y');\n}\n");
const c18 = red("const mk = fs.createReadStream;\n"), c18b = red("const { createReadStream: open } = require('fs');\n"), c18c = red("const s = fs['createReadStream'](p);\n");
ok(c13.reads.length === 1 && c13b.reads.length === 1, '⑤ r10134 MUST: a NEIGHBOUR\'s listener (`res`, `ws`, `rs`, a member `x.s` beside a stream named `s`) never holds it — RED', JSON.stringify({ c13: c13.reads, c13b: c13b.reads }));
ok(c14.reads.length === 1 && c14b.reads.length === 1 && c14c.reads.length === 0, '⑤ r10134 MUST: a same-line listener after `.pipe(` (its destination\'s) or after a `;` is RED; the creation\'s own chain (`.on(\'data\')` then `.on(\'error\')`) passes', JSON.stringify({ c14: c14.reads, c14b: c14b.reads, c14c: c14c.reads }));
ok(c15.writes.length === 1 && c15b.writes.length === 1, '⑤ r10134 (a): a listener after a WAIT (`await`), on the next lines or on the same line, is RED', JSON.stringify({ c15: c15.writes, c15b: c15b.writes }));
ok(c16.writes.length === 1 && c16b.stdins.length === 1, '⑤ r10134 (b): a listener in a COMMENT is never code — RED', JSON.stringify({ c16: c16.writes, c16b: c16b.stdins }));
ok(c17.stdins.length === 1 && c17b.stdins.length === 0, '⑤ r10134 (b): a child\'s stdin is held by a listener in ITS OWN function (or one holding it) — another function\'s child of that name is RED', JSON.stringify({ c17: c17.stdins, c17b: c17b.stdins }));
ok(c18.aliases.length === 1 && c18b.aliases.length === 1 && c18c.aliases.length === 1, '⑤ (b): an ALIAS, a renamed destructure and a computed name of a stream constructor are RED until their row', JSON.stringify({ c18: c18.aliases, c18b: c18b.aliases, c18c: c18c.aliases }));
// ⑥ THE CURES' OWN LEGS where they form cheaply, each judged in a CHILD so its red can die (主开发 r10041 (a): the failure of THAT pull or
// THAT read, said to whoever asked — never the hub's end): a remote pull whose local file cannot be written (EISDIR: its path a folder);
// the codex thread read whose app-server died (its stdin's write breaks: EPIPE). RED: each listener cut — the child dies on the error.
// Said, not formed here (the census holds them): the five file replies and the zip download need a whole hub's routes; the usage door's
// stdin is only ended, through a door of many parts; the picture's decoder never errors on its own; port-forward's duplex and the tunnel's
// socket fault only on a live link
const MR = mutantCopies('stream-error-legs', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stream-legs-'));
const CHILD_A = path.join(tmp, 'pull.cjs'), CHILD_B = path.join(tmp, 'thread.cjs'), CHILD_C = path.join(tmp, 'duplex.cjs');
fs.writeFileSync(CHILD_A, "'use strict';\n// the remote pull's leg (test-stream-error-census, 主开发 r10041 (a), r10134 (f)): a pull whose LOCAL file cannot be written (its path a folder: EISDIR) — on the ssh road, or on the dial road\nconst [mod, dir, road] = process.argv.slice(2);\nconst { RemoteFs } = require(mod);\nconst { spawn } = require('child_process');\nconst m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: road === 'dial' ? 'dial' : 'ssh' }), dataPlaneOn: () => false });\nm._spawn = () => spawn('sh', ['-c', 'printf abc'], { stdio: ['ignore', 'pipe', 'pipe'] });\nm._dev = async () => ({ runStream: async (c, a, { onData }) => { onData(Buffer.from('abc')); return { code: 0 }; } });   // the dial road: a device that answers its bytes\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nm._streamCmdToFile('m1', 'cat x', dir, 1024, { what: 'the file' }).then((r) => out({ ok: true, size: r && r.size }), (e) => out({ err: String(e && e.message), status: (e && e.status) || null }));\n");
fs.writeFileSync(CHILD_B, "'use strict';\n// the codex thread read's leg (test-stream-error-census, 主开发 r10041 (a)): its app-server died — a write to its stdin breaks (EPIPE)\nconst [mod] = process.argv.slice(2);\nconst cp = require('child_process'), { EventEmitter } = require('events'), { PassThrough, Writable } = require('stream');\ncp.spawn = () => { const c = new EventEmitter(); c.stdout = new PassThrough(); c.stderr = new PassThrough(); c.pid = 4242; c.kill = () => true;\n  c.stdin = new Writable({ write(ch, enc, cb) { setImmediate(() => cb(Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }))); } }); return c; };\nconst T = require(mod);\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nT.readThreadViaAppServer('t1', { codexCmd: 'codex', timeoutMs: 3000 }).then(() => out({ ok: true }), (e) => out({ err: String(e && e.message), code: (e && e.code) || null }));\n");
fs.writeFileSync(CHILD_C, "'use strict';\n// port-forward's duplex leg (test-stream-error-census, 主开发 r10134 (f)): a remote handle whose write throws — the duplex's error is held from its creation\nconst [mod] = process.argv.slice(2);\nconst { PortForwardManager } = require(mod);\nconst fake = { hosts: { deviceBounded: async () => ({ tcpForward: async () => ({ write() { throw Object.assign(new Error('the link is gone'), { code: 'EPIPE' }); }, close() { } }) }) } };\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nPortForwardManager.prototype._remoteSocket.call(fake, 'h1', 80).then((d) => { d.write('x'); setTimeout(() => out({ alive: true, destroyed: d.destroyed }), 50); }, (e) => out({ err: String(e && e.message) }));\n");
const RFS = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), CTR = fs.readFileSync(path.join(REPO, 'src/codex-thread-read.js'), 'utf8');
const PULL_DEAF = MR.write('src/remote-fs.js', anchored(anchored(RFS, " ws.on('error', (e) => { wsFault = wsFault || e; });", '', 'the pull\'s writer heard'), "    ws.on('error', () => { try { child.kill(); } catch { } });", '', 'the ssh pull ends its child at the fault'), 'pull-deaf');   // both listeners cut: the ssh road's two
const PULL_SILENT = MR.write('src/remote-fs.js', anchored(RFS, "      if (wsFault) throw Object.assign(new Error(`${what} could not be written here (${wsFault.code || wsFault.message})`), { status: 500 });\n      if (over)", '      if (over)', 'the dial road says its fault'), 'pull-dial-silent');
const PF = fs.readFileSync(path.join(REPO, 'src/port-forward.js'), 'utf8'), PF_DEAF = MR.write('src/port-forward.js', anchored(PF, "    d.on('error', () => { });", '', 'the duplex held'), 'duplex-deaf');
const READ_DEAF = MR.write('src/codex-thread-read.js', anchored(CTR, "    if (child.stdin) child.stdin.on('error', (e) => finish(e));", '', 'the thread read\'s stdin heard'), 'thread-deaf');
const inChild = (script, args) => new Promise((resolve) => {
  const c = spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = ''; c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
  let hung = false; const kill = setTimeout(() => { hung = true; try { c.kill('SIGKILL'); } catch { } }, 20000);
  c.on('close', (code) => { clearTimeout(kill); let v = null; try { v = JSON.parse(so.trim().split('\n').pop()); } catch { } resolve({ code, hung, v, why: (se.match(/EISDIR|EPIPE/) || [''])[0], tail: se.slice(-200) }); });
});
const aDir = fs.mkdtempSync(path.join(tmp, 'a-folder-'));
const pa = await inChild(CHILD_A, [path.join(REPO, 'src/remote-fs.js'), aDir]), par = await inChild(CHILD_A, [PULL_DEAF, aDir]);
ok(pa.code === 0 && !!pa.v && /could not be written here \(EISDIR/.test(pa.v.err || '') && !par.hung && par.code !== 0 && par.why === 'EISDIR',
  `⑥ a remote pull whose local file cannot be written is that pull's failure, said («${pa.v && pa.v.err}») — RED (its writer's listener cut): the child dies (${par.hung ? 'HUNG' : par.why || par.code})`, JSON.stringify({ pa, par: { code: par.code, why: par.why, tail: par.tail } }).slice(0, 700));
const pb = await inChild(CHILD_B, [path.join(REPO, 'src/codex-thread-read.js')]), pbr = await inChild(CHILD_B, [READ_DEAF]);
ok(pb.code === 0 && !!pb.v && /EPIPE/.test(pb.v.err || '') && !pbr.hung && pbr.code !== 0 && pbr.why === 'EPIPE',
  `⑥ a codex thread read whose app-server died is that read's failure («${pb.v && pb.v.err}») — RED (its stdin's listener cut): the child dies (${pbr.hung ? 'HUNG' : pbr.why || pbr.code})`, JSON.stringify({ pb, pbr: { code: pbr.code, why: pbr.why, tail: pbr.tail } }).slice(0, 700));
const pd = await inChild(CHILD_A, [path.join(REPO, 'src/remote-fs.js'), aDir, 'dial']), pdr = await inChild(CHILD_A, [PULL_SILENT, aDir, 'dial']);
ok(pd.code === 0 && !!pd.v && /could not be written here \(EISDIR/.test(pd.v.err || '') && pd.v.status === 500 && !pdr.hung && !!pdr.v && pdr.v.ok === true,
  `⑥ r10134 (f) THE DIAL ROAD: a pull whose local file cannot be written is that pull's failure, said («${pd.v && pd.v.err}»); its wait ends on the writer's error — RED (its throw cut): the pull answers a SUCCESS (${pdr.hung ? 'HUNG' : JSON.stringify(pdr.v)})`, JSON.stringify({ pd, pdr: { code: pdr.code, v: pdr.v, tail: pdr.tail } }));
const pf = await inChild(CHILD_C, [path.join(REPO, 'src/port-forward.js')]), pfr = await inChild(CHILD_C, [PF_DEAF]);
ok(pf.code === 0 && !!pf.v && pf.v.alive === true && pf.v.destroyed === true && !pfr.hung && pfr.code !== 0 && pfr.why === 'EPIPE',
  `⑥ r10134 (f) PORT-FORWARD's DUPLEX: a remote handle whose write throws ends THAT duplex, the hub alive — RED (its listener cut): the child dies (${pfr.hung ? 'HUNG' : pfr.why || pfr.code})`, JSON.stringify({ pf, pfr: { code: pfr.code, why: pfr.why, tail: pfr.tail } }));
// ⑦ r10134 (f): THE PINS where a leg is not formed cheaply — each said in its own words
{
  const TD = fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8').split('\n').map(codeOf).join('\n');
  ok(TD.includes("    s.on('error', fail);") && !/removeListener\('error',\s*fail\)/.test(TD), '⑦ THE TUNNEL\'s socket keeps its listener through the hand-off (fail stays attached; never taken off — a leg needs a live proxy: not formed)');
  const FJ = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8'), zs = FJ.indexOf("router.get('/api/download-zip'"), zb = FJ.slice(zs, FJ.indexOf('\n});', zs));
  const er = zb.indexOf("child.on('error', () => { if (!res.headersSent) res.status(500).end(); else res.destroy(); });"), pp = zb.indexOf('if (child.stdout) child.stdout.pipe(res, { end: false });');
  ok(zs > 0 && er > 0 && pp > er && zb.includes("child.on('close', (code) => { if (res.writableEnded || res.destroyed) return; if (code === 0) res.end(); else if (!res.headersSent) res.status(500).end(); else res.destroy(); });"),
    '⑦ THE ZIP DOWNLOAD: its child\'s error is heard ABOVE its guarded pipe; the pipe never ends the reply; a zip that ends non-zero after its headers DESTROYS it (a leg needs a zip that fails after its headers — a file it cannot read, which a root test machine reads: not formed)');
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
