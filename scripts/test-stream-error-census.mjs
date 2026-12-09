#!/usr/bin/env node
// test-stream-error-census — 主开发 r9799 / r9801 (4), lane bl-scratch. AN UNHEARD STREAM ERROR IS THE WHOLE HUB DOWN: a stream the hub's
// own process makes emits 'error' with no listener ⇒ server.js's uncaughtException exit — every person's sessions end. The rescue's temp
// writer (src/transcript-service.js) did it on a load red; this census holds the CLASS, so a new one without a listener is red at the gate.
//   ① every write stream of the hub's process (`createWriteStream(`, `new WriteStream(`) and ② EVERY read stream (`createReadStream(`,
//      `new ReadStream(`) is HEARD FROM ITS FIRST MOMENT (主开发 r10638, THE LAW): its error listener in the same statement as its
//      creation, or by THE VERY NEXT STATEMENT of the same block — nothing between; a pipeline or its own `for await` hears it too. A
//      creation the census cannot judge is RED until its row (r10041 (b): the census fails toward RED where it cannot follow a name)
//   ③ every child whose stdin is written or ended holds that stdin's error (EPIPE: a child that died) — `<child>.stdin.on('error'` in its
//      file (a bare `stdin` handed in as a parameter: `stdin.on('error'`), or a named row
//   ④ every `.pipe(` is counted per file, EXACT: each row names what holds both ends (a pipe forwards no error) — a new pipe reds its row
//      until it is judged and the count moved
//   ⑤ no dead row; RED CONTROLS over scratch sources: each rule reds its own fault and passes its held form
// THE SCOPE: server.js and every src/ file — but the device agent's own process (src/agentd/agentd.js, its attach command, and the
// modules only it loads), whose exit is not the hub's; the agent's modules the hub loads (its client, mux, socket, file helpers) are in
// THE JUDGE OF ① AND ② (主开发 r10528 M1, r10638): ON ACORN's SYNTAX TREE, A CREATION IS CALLED HELD ONLY IN A FORM IT CAN NAME; EVERY
// OTHER FORM IS RED UNTIL ITS ROW. The forms: an `error` link on the creation's OWN chain (nothing before it but its own listener links:
// each hands back the stream; a `.pipe(` hands back its destination); an argument of `pipeline(`; its own `for await`; or THE VERY NEXT
// STATEMENT: the creation given a name in its own statement (the declaration whose LAST declarator it is, or the expression statement its
// assignment is), and the next statement of the same block hearing that very name (its text whole: `rs`, `res`, `x.s` never hold `s`) —
// an `error` link on its chain, its `for await`, a pipeline handed it, or the executor of a `new Promise` whose FIRST act is such a link.
// NOTHING BETWEEN: no flow is judged, so nothing can be skipped (a throw, a return, a wait, a break, a continue, a for-await, a loop
// around the creation, a later declarator, a call it is an argument of — each is between, each RED); the previous judge's exemptions (a
// return in the catch of the creation's own try, a listener later in the same run) are gone. AND NEVER TAKEN OFF: a listener the file can
// take off again holds nothing — read FILE-WIDE, never by the stream's name (a stream handed on under any other name is the same stream):
// `removeAllListeners` (no event, 'error', or one not written as a string) or `listeners` / `rawListeners` ('error') anywhere takes any
// listener off; `off` / `removeListener` ('error') anywhere takes off any listener but one written in place as an arrow (held by no name)
// or a pipeline's or a for-await's own. NO COMMENT IS EVER CODE (the parser drops them); A FILE THE PARSER CANNOT READ IS RED. A false red
// costs a row; a false green costs the hub.
// ⑧ THE WALK proves it, on ONE question — IS ANYTHING BETWEEN (r10638): programs BUILT from parts (makes × follows × places, and the shapes
// one statement cannot make: a loop around the creation, a continue or a break between, a later declarator, a creation inside a call or a
// function), each one's truth known by construction and independent of the judge — held only when the stream is heard with nothing
// between and no listener of it is taken off. The census never says held where the truth is not (its red where the truth is held is
// said, with the count). ITS RED COPIES: the previous flow judge (ffd842211 — the readers' shapes pass it: a throw, a for-await, a
// continue, a break, a loop around the creation, a listener taken off, a statement between), this follow's text judge (a named pipe
// passes) and the class tip's (no left bound).
// ③ (a child's stdin) and ④ (pipes) are judged on the text as before: a stdin is held by a listener whose own function holds the write (acorn's
// spans), never by another function's child of that name; a stream constructor named without its call (an alias, a seam's key, a renamed
// destructure, a computed name) is red until its row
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
//   · a stream handed through a helper, a renamed variable, a conditional's branch — judged where its creation is seen: RED until its row
//   · the two public constructors are judged as creations (`new fs.ReadStream(p)`, `new WriteStream(p)`, a bare or a member name); a
//     constructor under ANOTHER name (`const RS = fs.ReadStream; new RS(p)`) is not seen (the hub has none: none to judge)
//   · a listener taken off from ANOTHER module (a helper of another file handed the stream) or by a reflective call (a computed method
//     name, `EventEmitter.prototype.off.call(s, …)`) — not read: the removals are read in the stream's own file, by their method's name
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
// ② a read stream the census cannot follow, by name: [file, the line's text, why]
const READ_ROWS = [
  ['src/server/desktop-webrtc.js', "fs.createReadStream(file).on('error', reject)", 'the digest\'s reader (主开发 r10638: a listener the file can take off holds nothing): its listener is the executor\'s own `reject`, on its own chain, and never taken off — the file\'s one removal is the UDP socket\'s bind wait (`sock.removeListener(\'error\', rej)`); removals are read file-wide, so a handler written by name in such a file is a row'],
];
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
  ['src/routes/files.js', 5, 'child.stdout → outStream (outStream holds); srcChild.stdout → destChild.stdin (its stdin holds); reader → w.stdin and reader → w (both hold); the zip\'s child.stdout → res (its end by zipReply\'s law, heard before the pipe: r9801 (4), r10528 R1)'],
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
const hearsRe = (v, leftBound = true) => new RegExp(`${leftBound ? '(?<![\\w$.])' : ''}${esc(v)}\\??\\.(on|once)\\('error'`);
const beforeWait = (s) => { const m = WAIT.exec(s); return m ? s.slice(0, m.index) : s; };
/** the creation's own line (from the creation on), then the next NEAR lines — ending at the first wait; its own for-await is its reader */
function heldNear(lines, i, v, after, leftBound = true) {
  const re = hearsRe(v, leftBound), forAwait = new RegExp(`for\\s+await\\s*\\([^)]*\\bof\\s+${esc(v)}\\b`);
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
// ①② ON THE SYNTAX TREE (主开发 r10528 M1): held only in a form it can name — see the head
const parseAst = (text) => { for (const sourceType of ['script', 'module']) { try { return acorn.parse(text, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { } } return null; };
function nodesOfAst(ast) { const out = []; (function walk(n, par) { if (!n || typeof n.type !== 'string') return; n._p = par; out.push(n); for (const k of Object.keys(n)) { if (k === '_p') continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); } })(ast, null); return out; }
const isFnNode = (n) => /Function/.test(n.type);
const fnOfNode = (n) => { for (let q = n._p; q; q = q._p) if (isFnNode(q)) return q; return null; };
const ancestorOf = (a, n) => { for (let q = n; q; q = q._p) if (q === a) return true; return false; };
const LISTEN = ['on', 'once', 'addListener', 'prependListener'];
const STREAM_KIND = new Map([['createReadStream', 'reads'], ['createWriteStream', 'writes']]);
const CTOR_KIND = new Map([['ReadStream', 'reads'], ['WriteStream', 'writes']]);   // `new fs.ReadStream(p)` / `new fs.WriteStream(p)`   // a Map: a callee named like an object's own key (toString) is no kind
const calleeName = (c) => (c && c.type === 'Identifier' ? c.name : c && c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier' ? c.property.name : null);
const isPipelineCall = (x) => !!x && x.type === 'CallExpression' && calleeName(x.callee) === 'pipeline';
/** `<obj>.on|once|addListener|prependListener(<event>, …)` → the event ('' when not a string literal); null when `call` is no listener link on obj */
const linkOf = (call, obj) => (call && call.type === 'CallExpression' && call.callee === obj._p && obj._p.type === 'MemberExpression' && obj._p.object === obj && !obj._p.computed && LISTEN.includes(obj._p.property.name)
  ? (call.arguments[0] && call.arguments[0].type === 'Literal' ? String(call.arguments[0].value) : '') : null);
/** a call chain of listener links rooted at `name` → the handlers of its `error` links (null: no such chain, or no error link):
 *  `name.on('data', f).on('error', g)` → [g] */
function errorLinksOn(e, name, src) {
  const hs = [];
  while (e && e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && !e.callee.computed && LISTEN.includes(e.callee.property.name)) {
    if (e.arguments[0] && e.arguments[0].type === 'Literal' && e.arguments[0].value === 'error') hs.push(e.arguments[1] || null);
    e = e.callee.object;
  }
  return hs.length && !!e && src(e) === name ? hs : null;
}
const INTERNAL = { internal: true };   // the listeners a pipeline or a for-await attach: reachable by no name of the file's
/** r10638: does statement `s` hear `name` as a whole → its hearers' handlers (null: it does not) — a listener chain on it, its own
 *  for-await, a pipeline handed it, or the executor of a `new Promise` whose FIRST act is such a listener (an executor runs where its
 *  Promise is made) */
function hearersIn(s, name, src) {
  const unwrap = (e) => (e && e.type === 'AwaitExpression' ? e.argument : e);
  if (s.type === 'ForOfStatement') return s.await && src(s.right) === name ? [INTERNAL] : null;
  const exprs = s.type === 'ExpressionStatement' ? [s.expression] : s.type === 'VariableDeclaration' ? s.declarations.map((d) => d.init) : [];
  for (const e0 of exprs) {
    const e = unwrap(e0);
    if (!e) continue;
    const hs = errorLinksOn(e, name, src);
    if (hs) return hs;
    if (isPipelineCall(e) && e.arguments.some((a) => src(a) === name)) return [INTERNAL];
    if (e.type === 'NewExpression' && e.callee.type === 'Identifier' && e.callee.name === 'Promise' && e.arguments[0] && /Function/.test(e.arguments[0].type)) {
      const b = e.arguments[0].body, first = b.type === 'BlockStatement' ? b.body[0] : { type: 'ExpressionStatement', expression: b };
      const hx = first && first.type === 'ExpressionStatement' ? errorLinksOn(first.expression, name, src) : null;
      if (hx) return hx;
    }
  }
  return null;
}
/** r10638 — CAN THE FILE TAKE THE LISTENER OFF AGAIN? Read FILE-WIDE, never by the stream's name (a stream handed on under any other name,
 *  or a helper's parameter, is the same stream): a call of `removeAllListeners` (no event, 'error', or one not written as a string) or of
 *  `listeners` / `rawListeners` ('error' or not a string: the handlers read back) anywhere in the file takes ANY listener off; a call of
 *  `off` / `removeListener` ('error' or not a string) anywhere takes off any listener but one WRITTEN IN PLACE AS AN ARROW (held by no name:
 *  only the first two reach it) or a pipeline's or a for-await's own. A false red costs a row */
function takenOff(hearers, nodes) {
  const evMay = (a) => !a || a.type !== 'Literal' || a.value === 'error';   // none, 'error', or an event not written as a string
  const meth = (n) => (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' ? (!n.callee.computed ? n.callee.property.name : n.callee.property.type === 'Literal' ? String(n.callee.property.value) : null) : null);
  let anyOff = false;
  for (const n of nodes) {
    const m = meth(n);
    if (m === 'removeAllListeners' && evMay(n.arguments[0])) return true;
    if ((m === 'listeners' || m === 'rawListeners') && n.arguments.length && evMay(n.arguments[0])) return true;
    if ((m === 'off' || m === 'removeListener') && n.arguments.length && evMay(n.arguments[0])) anyOff = true;
  }
  return anyOff && hearers.every((h) => !h || (!h.internal && h.type !== 'ArrowFunctionExpression'));
}
/** the creation `c` → how it is held ('' : not in a form the census can name) */
function heldOnTree(c, nodes, text) {
  const src = (n) => text.slice(n.start, n.end);
  const held = (how, hearers) => (takenOff(hearers, nodes) ? '' : how);   // r10638: a listener the file can take off again holds nothing
  let cur = c;
  for (;;) {   // its OWN chain: listener links only (each hands back the stream itself)
    const ev = linkOf(cur._p && cur._p._p, cur);
    if (ev === null) break;
    if (ev === 'error') return held('its own chain', [cur._p._p.arguments[1] || null]);
    cur = cur._p._p;
  }
  const par = cur._p;
  if (isPipelineCall(par) && par.arguments.includes(cur)) return held('a pipeline', [INTERNAL]);
  if (par && par.type === 'ForOfStatement' && par.await && par.right === cur) return held('its own for await', [INTERNAL]);
  const nameNode = par && par.type === 'VariableDeclarator' && par.init === cur && par.id.type === 'Identifier' ? par.id
    : par && par.type === 'AssignmentExpression' && par.operator === '=' && par.right === cur && (par.left.type === 'Identifier' || par.left.type === 'MemberExpression') ? par.left : null;
  if (!nameNode) return '';
  const name = src(nameNode);
  // 主开发 r10638 — THE FOURTH FORM STOPS JUDGING FLOW: a stream is heard from its first moment — by THE VERY NEXT STATEMENT of the same
  // block, on the name the creation was given. Nothing between: no flow to judge, no stop to forget, no statement that can throw.
  // The creation's OWN statement: the declaration whose LAST declarator it is, or the expression statement its assignment is — nothing of
  // that statement runs after the creation (a later declarator, a call it is an argument of, a function it sits in are each between)
  const stmt = par.type === 'VariableDeclarator' ? (par._p && par._p.type === 'VariableDeclaration' && par._p.declarations[par._p.declarations.length - 1] === par ? par._p : null)
    : par._p && par._p.type === 'ExpressionStatement' ? par._p : null;
  const host = stmt && stmt._p, body = host && (host.type === 'BlockStatement' || host.type === 'Program' || host.type === 'StaticBlock') ? host.body : host && host.type === 'SwitchCase' ? host.consequent : null;
  if (!body) return '';
  const next = body[body.indexOf(stmt) + 1], hearers = next ? hearersIn(next, name, src) : null;
  return hearers ? held('the very next statement', hearers) : '';
}
/** THE PREVIOUS FOURTH FORM (ffd842211, a flow judge: «its name, in its own run, before any wait or return») — kept ONLY as the walk's red
 *  copy (主开发 r10638: three rounds found the next hole in it) */
function heldByFlow(c, nodes, text) {
  const src = (n) => text.slice(n.start, n.end);
  let cur = c;
  for (;;) {   // its OWN chain: listener links only (each hands back the stream itself)
    const ev = linkOf(cur._p && cur._p._p, cur);
    if (ev === null) break;
    if (ev === 'error') return 'its own chain';
    cur = cur._p._p;
  }
  const par = cur._p;
  if (isPipelineCall(par) && par.arguments.includes(cur)) return 'a pipeline';
  if (par && par.type === 'ForOfStatement' && par.await && par.right === cur) return 'its own for await';
  const nameNode = par && par.type === 'VariableDeclarator' && par.init === cur && par.id.type === 'Identifier' ? par.id
    : par && par.type === 'AssignmentExpression' && par.operator === '=' && par.right === cur && (par.left.type === 'Identifier' || par.left.type === 'MemberExpression') ? par.left : null;
  if (!nameNode) return '';
  const name = src(nameNode), F = fnOfNode(c);
  // the run a listener stands in: its own function, or — through the executor of a `new Promise(…)` made in that run (an executor runs
  // synchronously where its Promise is made, awaited or not) — the creation's; null for any other function (a callback, a timer)
  const runOf = (L) => { const chain = []; let f = fnOfNode(L); while (f && f !== F) { const nw = f._p; if (nw && nw.type === 'NewExpression' && nw.callee.type === 'Identifier' && nw.callee.name === 'Promise' && nw.arguments[0] === f) { chain.push(f); f = fnOfNode(nw); } else return null; } return f === F ? chain : null; };
  const cond = (L) => { for (let q = L._p; q && q !== F; q = q._p) if (['IfStatement', 'ConditionalExpression', 'LogicalExpression', 'SwitchCase', 'WhileStatement', 'DoWhileStatement', 'ForStatement', 'ForInStatement', 'ForOfStatement', 'TryStatement', 'CatchClause'].includes(q.type) && !ancestorOf(q, c)) return true; return false; };
  const catchOfCreation = (r) => { for (let q = r._p; q && q !== F; q = q._p) if (q.type === 'CatchClause' && q._p.type === 'TryStatement' && ancestorOf(q._p.block, c)) return true; return false; };
  const stops = (L, runs = []) => nodes.some((n) => n.start >= cur.end && n.start < L.start && (fnOfNode(n) === F || runs.includes(fnOfNode(n))) && !ancestorOf(n, L) && (
    n.type === 'AwaitExpression' || n.type === 'YieldExpression' || (n.type === 'ReturnStatement' && !catchOfCreation(n))
    || (n.type === 'AssignmentExpression' && src(n.left) === name)   // the name given something else in between
    || (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.id.name === name)));   // or declared again
  for (const L of nodes) {
    if (L.start < cur.end) continue;
    const isListener = L.type === 'CallExpression' && L.callee.type === 'MemberExpression' && !L.callee.computed && LISTEN.includes(L.callee.property.name) && src(L.callee.object) === name && L.arguments[0] && L.arguments[0].type === 'Literal' && L.arguments[0].value === 'error';
    const isPipe = isPipelineCall(L) && L.arguments.some((a) => src(a) === name);
    const isForAwait = L.type === 'ForOfStatement' && L.await && src(L.right) === name;
    if (!isListener && !isPipe && !isForAwait) continue;
    const runs = runOf(L);
    if (!runs || cond(L) || stops(L, runs)) continue;
    return 'its name, in its own run';
  }
  return '';
}
/** ①② over one file: { writes, reads, sites, unread } — a file with a creation that the parser cannot read is RED */
function judgeAst(file, text, held = heldOnTree) {
  const out = { writes: [], reads: [], sites: { writes: 0, reads: 0 }, unread: null };
  if (!/create(Read|Write)Stream|(Read|Write)Stream\(/.test(text)) return out;
  const ast = parseAst(text);
  if (!ast) { out.unread = `${file}: the parser cannot read it — RED (a creation it cannot read is never called held)`; return out; }
  const nodes = nodesOfAst(ast), lines = text.split('\n');
  for (const n of nodes) {
    const kind = n.type === 'CallExpression' ? STREAM_KIND.get(calleeName(n.callee)) : n.type === 'NewExpression' ? CTOR_KIND.get(calleeName(n.callee)) : null;   // r10638: the two public constructors are doors too
    if (!kind) continue;
    out.sites[kind]++;
    if (held(n, nodes, text)) continue;
    const ln = text.slice(0, n.start).split('\n').length, line = lines[ln - 1];
    if ((kind === 'reads' ? READ_ROWS : WRITE_ROWS).some(([f, key]) => f === file && line.includes(key))) continue;
    out[kind].push(`${file}:${ln} ${line.trim().slice(0, 110)}${kind === 'reads' && /createReadStream\([^;]*?\)\.pipe\(/.test(line) ? ' (piped with no listener)' : ''}`);
  }
  return out;
}
/** the census's whole judge of one file: ①② on the tree, ③, the aliases and ④ on the text */
function judgeAll(file, text, held = heldOnTree) {
  const t0 = judgeText(file, text), a = judgeAst(file, text, held);
  return { writes: a.writes, reads: a.reads, stdins: t0.stdins, aliases: t0.aliases, unread: a.unread, sites: { writes: a.sites.writes, reads: a.sites.reads, stdins: t0.sites.stdins }, pipes: t0.pipes };
}
// ③ (+ ①② as THIS FOLLOW's text judge — kept only as the walk's red copy, r10528 M1) over one file's text → the faults found
function judgeText(file, text, { leftBound = true } = {}) {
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
        || (v && heldNear(code, i, v, after, leftBound))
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

const files = scopeFiles(REPO), seen = { writes: 0, reads: 0, stdins: 0 }, faults = { writes: [], reads: [], stdins: [], aliases: [], unread: [] }, pipes = new Map();
for (const f of files) {
  const j = judgeAll(f, fs.readFileSync(path.join(REPO, f), 'utf8'));
  for (const k of ['writes', 'reads', 'stdins']) { seen[k] += j.sites[k]; faults[k].push(...j[k]); }
  faults.aliases.push(...j.aliases);
  if (j.unread) faults.unread.push(j.unread);
  if (j.pipes) pipes.set(f, j.pipes);
}
console.log(`  · the hub's process: ${files.length} files — ${seen.writes} write streams, ${seen.reads} read streams, ${seen.stdins} child stdin writes, ${[...pipes.values()].reduce((a, b) => a + b, 0)} pipes`);
ok(faults.unread.length === 0, '①② every file that makes a stream PARSES — a file the parser cannot read is red', faults.unread.join(' | '));
ok(seen.writes >= 9 && faults.writes.length === 0, `① every write stream of the hub's process holds its error from its creation (${seen.writes})`, faults.writes.join(' | '));
ok(seen.reads >= 20 && faults.reads.length === 0, `② every read stream of the hub's process holds its error from its creation — judged, or red until its row is written (${seen.reads})`, faults.reads.join(' | '));
ok(faults.aliases.length === 0, `(b) every stream constructor is named with its call where the census can see it — an alias, a seam's key or a renamed destructure is red until its row (${ALIAS_ROWS.length} rows)`, faults.aliases.join(' | '));
ok(seen.stdins >= 15 && faults.stdins.length === 0, `③ every child whose stdin is written holds that stdin's error (${seen.stdins} writes)`, faults.stdins.join(' | '));
const pipeOff = [...new Set([...pipes.keys(), ...PIPE_ROWS.map(([f]) => f)])].filter((f) => (pipes.get(f) || 0) !== ((PIPE_ROWS.find(([g]) => g === f) || [])[1] || 0)).map((f) => `${f}: ${pipes.get(f) || 0} pipes, its row ${(PIPE_ROWS.find(([g]) => g === f) || [])[1] || 'none'}`);
ok(pipeOff.length === 0, `④ every pipe is judged — the count per file EXACT (${pipes.size} files): a new pipe is judged (both ends) and its row moved`, pipeOff.join(' | '));
const dead = [...OTHER_PROCESS.filter(([p]) => !fs.existsSync(path.join(REPO, p))).map(([p]) => `scope ${p}`), ...READ_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `read row ${f}`), ...WRITE_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `write row ${f}`), ...STDIN_ROWS.filter(([f]) => !fs.existsSync(path.join(REPO, f))).map(([f]) => `stdin row ${f}`), ...PIPE_ROWS.filter(([, , why]) => String(why).length < 12).map(([f]) => `pipe row ${f} says nothing`), ...ALIAS_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `alias row ${f}`)];
ok(dead.length === 0, '⑤ no dead row, every row says why', dead.join(' | '));
// ⑤ RED CONTROLS — the same judge over scratch texts
const red = (src) => judgeAll('scratch/control.js', src);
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
const c19 = red("function f(p) {\n  const s = fs.createReadStream(p);\n  s.on('error', g);\n}\n}\n");
ok(!!c19.unread, '⑤ r10528 M1: a file the parser cannot read is RED by name (never a creation called held)', JSON.stringify(c19.unread));
ok(c18.aliases.length === 1 && c18b.aliases.length === 1 && c18c.aliases.length === 1, '⑤ (b): an ALIAS, a renamed destructure and a computed name of a stream constructor are RED until their row', JSON.stringify({ c18: c18.aliases, c18b: c18b.aliases, c18c: c18c.aliases }));
// ⑧ THE WALK (主开发 r10528 M1; its ONE question since r10638: IS ANYTHING BETWEEN the creation and its listener): programs BUILT from parts,
// each one's TRUTH known by construction — HELD only when the stream is heard in its own statement (an error link on its own chain, a
// pipeline, its own for-await) or by THE VERY NEXT STATEMENT on its name, its listener never taken off again. THE ASSERTION: the census never
// says held where the truth is not. ITS RED COPIES: the previous flow judge (ffd842211: a throw, a for-await, a loop between pass), this
// follow's text judge (a named pipe passes) and the class tip's (no left bound: a neighbour's name passes)
console.log('⑧ the walk — built shapes, each with its truth by construction');
{
  const MAKES = [   // [kind, the lines before, the statement (its call text filled), the stream's name (null: none)]
    ['bare', '', (call, fo) => `${call}${fo};`, null],
    ['named', '', (call, fo) => `const s = ${call}${fo};`, 's'],
    ['let, assigned', 'let s;\n', (call, fo) => `s = ${call}${fo};`, 's'],
    ['a member', '', (call, fo) => `o.s = ${call}${fo};`, 'o.s'],
    ['destructured', "const { createReadStream, createWriteStream } = require('fs');\n", (call, fo) => `const s = ${call.replace(/^fs\./, '')}${fo};`, 's'],
    ['destructured, renamed', "const { createReadStream: openR, createWriteStream: openW } = require('fs');\n", (call, fo) => `const s = ${call.replace(/^fs\.createReadStream/, 'openR').replace(/^fs\.createWriteStream/, 'openW')}${fo};`, 's'],
    ['an alias', 'const mkR = fs.createReadStream, mkW = fs.createWriteStream;\n', (call, fo) => `const s = ${call.replace(/^fs\.createReadStream/, 'mkR').replace(/^fs\.createWriteStream/, 'mkW')}${fo};`, 's'],
    ['a constructor', '', (call, fo) => `const s = ${call.replace(/^fs\.create(Read|Write)Stream/, 'new fs.$1Stream')}${fo};`, 's'],
  ];
  const FOLLOWS = [   // [kind, text after its call, an error link on its own chain?, a pipe (the name then is the destination's)?]
    ['nothing', '', false, false],
    ['its own data link', ".on('data', f)", false, false],
    ['its own error link', ".on('error', f)", true, false],
    ['data then error links', ".on('data', f).on('error', g)", true, false],
    ['a chain over two lines', "\n  .on('data', f)\n  .on('error', g)", true, false],
    ['a pipe', '.pipe(res)', false, true],
    ['an error link, then a pipe', ".on('error', f).pipe(res)", true, true],
    ['a pipe, then an error link', ".pipe(res).on('error', f)", false, true],
    ['a chain over three lines with a pipe', "\n  .on('data', f)\n  .pipe(res)\n  .on('error', g)", false, true],
  ];
  const near = (N) => (N === 's' ? ['rs', 'res', 'x.s', 'ss'] : ['oo.s', 's', 'p.o.s', 'o.ss']);
  const WHERES = (N) => [   // [kind, the code after the statement, is it heard with NOTHING between (and never taken off)?, are ALL its error listeners taken off (its own chain's too)?]
    ['no listener', '', false],
    ['the next statement, the same line', ` ${N}.on('error', h);`, true],
    ['the next line', `\n${N}.on('error', h);`, true],
    ['the next line, once', `\n${N}.once('error', h);`, true],
    ['the next line, a data link then an error link', `\n${N}.on('data', f).on('error', h);`, true],
    ['the next statement, a Promise\'s executor first hearing it', `\nconst w = new Promise((_, rej) => ${N}.on('error', rej));`, true],
    ['a statement between', `\nx();\n${N}.on('error', h);`, false],
    ['a declaration between', `\nconst y = x();\n${N}.on('error', h);`, false],
    ['a throw between', `\nif (!k) throw new Error('x');\n${N}.on('error', h);`, false],
    ['a for-await between', `\nfor await (const b of q) { }\n${N}.on('error', h);`, false],
    ['after a wait', `\nawait x();\n${N}.on('error', h);`, false],
    ['the same line after a wait', ` await x(); ${N}.on('error', h);`, false],
    ['after a return', `\nif (k) return;\n${N}.on('error', h);`, false],
    ['taken off again (off)', `\n${N}.on('error', h);\n${N}.off('error', h);`, false],
    ['taken off again (removeListener)', `\n${N}.on('error', h);\nx(); ${N}.removeListener('error', h);`, false],
    ['every listener taken off', `\n${N}.on('error', h);\n${N}.removeAllListeners();`, false, true],
    ['its error listeners taken off', `\n${N}.on('error', h);\nx(); ${N}.removeAllListeners('error');`, false, true],
    ['taken off under another name', `\n${N}.on('error', h);\nconst t = ${N}; t.off('error', h);`, false],
    ['taken off by a helper', `\n${N}.on('error', h);\ndrop(${N});\nfunction drop(z) { z.removeListener('error', h); }`, false],
    ['an arrow listener read back and taken off', `\n${N}.on('error', (e) => g(e));\n${N}.off('error', ${N}.listeners('error')[0]);`, false],
    ['an arrow listener, another emitter\'s taken off', `\n${N}.on('error', (e) => g(e));\nq.once('error', h); q.off('error', h);`, true],
    ['its data listeners taken off', `\n${N}.on('error', h);\n${N}.removeAllListeners('data');`, true],
    ['the wait-for-open idiom (heard, then taken off)', `\nawait new Promise((ok, no) => { ${N}.once('error', no); ${N}.once('open', () => { ${N}.off('error', no); ok(); }); });`, false],
    ['inside a callback', `\nq.then(() => { ${N}.on('error', h); });`, false],
    ['inside an executor, after its return', `\nconst w = new Promise((ok) => { if (k) return ok(); ${N}.on('error', h); });`, false],
    ['inside a timer', `\nsetTimeout(() => ${N}.on('error', h), 0);`, false],
    ['in another function', `\nfunction later() { ${N}.on('error', h); }`, false],
    ['conditional', `\nif (k) ${N}.on('error', h);`, false],
    ['the name given another first', `\n${N} = other;\n${N}.on('error', h);`, false],
    ...near(N).map((nb) => [`another name «${nb}»`, `\n${nb}.on('error', h);`, false]),
    ['a whole-line comment', `\n// ${N}.on('error', h);`, false],
    ['a spaced trailing comment', `\nx(); // ${N}.on('error', h);`, false],
    ['an unspaced trailing comment', `\nx();// ${N}.on('error', h);`, false],
    ['a block comment mid-line', `\nx(); /* ${N}.on('error', h); */ y();`, false],
    ['a block comment over lines', `\n/*\n${N}.on('error', h);\n*/`, false],
    ['a string', `\nlog("${N}.on('error', h)");`, false],
  ];
  // the shapes a single statement cannot make: a loop around the creation, a later declarator, a creation inside a call or a function
  const EXTRA = (call) => { const cf = call.replace('(p)', '(f)'); return [
    ['a continue between, in a loop', `for (const f of fs_) { const s = ${cf}; if (k) continue; s.on('error', h); }`, false],
    ['a break between, in a loop', `for (const f of fs_) { const s = ${cf}; if (k) break; s.on('error', h); }`, false],
    ['a loop around the creation, the listener after it', `let s;\nfor (const f of fs_) s = ${cf};\ns.on('error', h);`, false],
    ['in a loop, heard by the next statement', `for (const f of fs_) { const s = ${cf}; s.on('error', h); }`, true],
    ['a later declarator between', `const s = ${call}, t = x();\ns.on('error', h);`, false],
    ['its own chain\'s listener taken off by its name', `const s = ${call}.on('error', f);\ns.off('error', f);`, false],
    ['its own chain\'s listener taken off through a helper', `const s = ${call}.on('error', f);\nfunction drop(z) { z.removeListener('error', f); }\ndrop(s);`, false],
    ['a pipeline\'s listeners taken off', `const s = ${call};\npipeline(s, res, f);\ns.removeAllListeners('error');`, false],
    ['made inside a call\'s argument', `let s;\nuse(s = ${call});\ns.on('error', h);`, false],
    ['made inside a function, the listener outside it', `let s;\nconst open = () => (s = ${call});\ns.on('error', h);`, false],
  ]; };
  const CALLS = [['reads', 'fs.createReadStream(p)'], ['writes', 'fs.createWriteStream(p)']];
  let shapes = 0, truthHeld = 0, saidHeld = 0, redWhereHeld = 0;
  const falseNew = [], falseFlow = [], falseTip = [], falseClass = [];
  const saysHeld = (j, kind) => !j.unread && !j.aliases.length && j.sites[kind] === 1 && j[kind].length === 0;
  const judgeShape = (kind, shape, src, truth) => {
    shapes++; if (truth) truthHeld++;
    const now = saysHeld(judgeAll('walk/shape.js', src), kind);
    if (now) saidHeld++;
    if (truth && !now) redWhereHeld++;
    if (now && !truth) falseNew.push(`${shape}\n${src}`);
    if (!truth && saysHeld(judgeAll('walk/shape.js', src, heldByFlow), kind)) falseFlow.push(shape);
    const legacy = (o) => { const j = judgeText('walk/shape.js', src, o); return !j.aliases.length && j.sites[kind] === 1 && j[kind].length === 0; };
    if (!truth && legacy({ leftBound: true })) falseTip.push(shape);
    if (!truth && legacy({ leftBound: false })) falseClass.push(shape);
  };
  const wrap = (body) => `async function run(p, res, o, q, k, f, g, h, other, fs_, use, x, pipeline) {\n${body}\n}\n`;
  for (const [kind, call] of CALLS) {
    for (const [mk, pre, stmt, N0] of MAKES) for (const [fk, fo, ownErr, piped] of FOLLOWS) for (const [wk, where, wHolds, strips] of WHERES(N0 || 's')) {
      // the name is the stream only when it was given the creation and no pipe hands back the destination; then a place that strips its
      // error listeners strips its own chain's too
      const isIt = !!N0 && !piped;
      judgeShape(kind, `${kind} · ${mk} · ${fk} · ${wk}`, wrap(`${pre}${stmt(call, fo)}${where}`), isIt && strips ? false : ownErr || (isIt && wHolds));
    }
    for (const [ek, body, truth] of EXTRA(call)) judgeShape(kind, `${kind} · ${ek}`, wrap(body), truth);
  }
  console.log(`  · ${shapes} shapes built (${CALLS.length} kinds × (${MAKES.length} makes × ${FOLLOWS.length} follows × ${WHERES('s').length} places + ${EXTRA('x(p)').length} loop and call shapes)): the truth holds in ${truthHeld}; the census says held in ${saidHeld}, red where the truth is held in ${redWhereHeld} (a false red costs a row)`);
  ok(shapes >= 4000 && falseNew.length === 0, `⑧ THE WALK: over ${shapes} built shapes the census never says held where the truth is not (${falseNew.length})`, falseNew.slice(0, 3).join('\n---\n'));
  const READERS = ['a throw between', 'a for-await between', 'a continue between, in a loop', 'a break between, in a loop', 'a loop around the creation', 'taken off again (off)', 'a statement between'];
  ok(READERS.every((w) => falseFlow.some((s) => s.includes(w))),
    `⑧ RED COPY — the previous flow judge (ffd842211) says held where the truth is not in ${falseFlow.length} shapes, each of the readers' shapes among them (${READERS.map((w) => `${w}: ${falseFlow.filter((s) => s.includes(w)).length}`).join(' · ')})`, READERS.filter((w) => !falseFlow.some((s) => s.includes(w))).join(' | '));
  ok(falseTip.some((s) => / · named · a pipe · (the next statement, the same line|the next line)$/.test(s)), `⑧ RED COPY — this follow's text judge says held where the truth is not in ${falseTip.length} shapes, the named pipe among them (e.g. «${falseTip.find((s) => /a pipe/.test(s)) || 'none'}»)`);
  ok(falseClass.some((s) => /another name «rs»/.test(s)), `⑧ RED COPY — the class tip's text judge (no left bound) says held where the truth is not in ${falseClass.length} shapes, a neighbour's name among them (e.g. «${falseClass.find((s) => /another name/.test(s)) || 'none'}»)`);
}
// ⑥ THE CURES' OWN LEGS where they form cheaply, each judged in a CHILD so its red can die (主开发 r10041 (a): the failure of THAT pull or
// THAT read, said to whoever asked — never the hub's end): a remote pull whose local file cannot be written (EISDIR: its path a folder);
// the codex thread read whose app-server died (its stdin's write breaks: EPIPE). RED: each listener cut — the child dies on the error.
// 主开发 r10528 R1 / R2: the five file replies' helper and the zip download's end run ALONE below, each with a stand-in reply (and a stand-in
// child for the zip). Said, not formed here (the census holds them): the usage door's stdin is only ended, through a door of many parts;
// the picture's decoder never errors on its own; the tunnel's socket faults only on a live link
const MR = mutantCopies('stream-error-legs', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stream-legs-'));
const CHILD_A = path.join(tmp, 'pull.cjs'), CHILD_B = path.join(tmp, 'thread.cjs'), CHILD_C = path.join(tmp, 'duplex.cjs'), CHILD_D = path.join(tmp, 'reply.cjs'), CHILD_E = path.join(tmp, 'zip.cjs'), CHILD_F = path.join(tmp, 'remote-zip.cjs');
// a stand-in reply (r10528 R1 / R2): a Writable with the reply's header calls, its status, its end and its cut
const STAND_IN = "const { Writable } = require('stream');\nfunction standIn({ slow = false } = {}) {\n  const h = {};\n  const r = new Writable({ autoDestroy: false, write(c, e, cb) { r.headersSent = true; r.bytes += c.length; if (!slow) cb(); } });\n  Object.assign(r, { bytes: 0, headersSent: false, statusCode: 200, ended: false, cut: false, body: '' });\n  r.setHeader = (k, v) => { h[k.toLowerCase()] = v; }; r.removeHeader = (k) => { delete h[k.toLowerCase()]; }; r.headers = () => ({ ...h });\n  const end0 = r.end.bind(r); r.end = (b, ...a) => { r.ended = true; r.headersSent = true; if (typeof b === 'string') r.body = b; return typeof b === 'string' ? end0(...a) : end0(b, ...a); };\n  const d0 = r.destroy.bind(r); r.destroy = (...a) => { r.cut = true; return d0(...a); };\n  return r;\n}\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\n";
fs.writeFileSync(CHILD_D, "'use strict';\n// the file reply's own leg (test-stream-error-census, 主开发 r10528 R2): the helper alone, a stand-in reply\nconst [mod, dir, scene] = process.argv.slice(2);\nconst { fileReader } = require(mod);\nconst fs = require('fs'), path = require('path');\n" + STAND_IN
  + "if (scene === 'gone') { const res = standIn(); res.setHeader('Content-Length', '123'); res.setHeader('Content-Disposition', 'attachment; filename=\"x\"'); res.setHeader('Content-Type', 'text/plain'); fileReader(path.join(dir, 'not-there'), res).pipe(res); setTimeout(() => out({ status: res.statusCode, ended: res.ended, headers: res.headers() }), 300); }\n"
  + "else if (scene === 'fault') { const res = standIn(); res.headersSent = true; fileReader(dir, res).pipe(res); setTimeout(() => out({ cut: res.cut, ended: res.ended }), 300); }   // a folder: its open answers, its read faults (EISDIR)\n"
  + "else if (scene === 'leave') { const big = path.join(dir, 'big.bin'); fs.writeFileSync(big, Buffer.alloc(4 * 1024 * 1024)); const res = standIn({ slow: true }); const rs = fileReader(big, res); rs.pipe(res); setTimeout(() => { res.destroy(); setTimeout(() => out({ readerEnded: rs.destroyed }), 150); }, 80); }\n");
fs.writeFileSync(CHILD_E, "'use strict';\n// the zip download's legs (test-stream-error-census, 主开发 r10528 R1): its end by the program's own law — a stand-in child and reply\nconst [mod, scene] = process.argv.slice(2);\nconst { zipReply } = require(mod);\nconst { EventEmitter } = require('events'), { PassThrough } = require('stream');\n" + STAND_IN
  + "const child = new EventEmitter(); child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.kill = () => { child.killed = true; };\nconst res = standIn(); res.setHeader('Content-Type', 'application/zip'); res.setHeader('Content-Disposition', \"attachment; filename*=UTF-8''proj.zip\");\nlet told = null;\nzipReply(child, res, { base: 'proj', notice: (b, lo) => { told = { b, lo }; } });\nif (scene !== 'nostart') child.stdout.pipe(res, { end: false });\nconst done = () => setTimeout(() => out({ status: res.statusCode, ended: res.ended, cut: res.cut, bytes: res.bytes, told, headers: res.headers(), body: res.body }), 150);\n"
  + "if (scene === 'leftout') { child.stdout.write(Buffer.from('PK the archive')); child.stderr.write('\\tzip warning: could not open for reading: proj/secret.txt\\nzip warning: Not all files were readable\\n  files/entries read:  2 (12 bytes)  skipped:  1 (0 bytes)\\n'); setTimeout(() => { child.emit('close', 18, null); done(); }, 80); }\n"
  + "else if (scene === 'signal') { child.stdout.write(Buffer.from('PK a part')); setTimeout(() => { child.emit('close', null, 'SIGKILL'); done(); }, 80); }\n"
  + "else if (scene === 'nostart') { child.emit('error', Object.assign(new Error('spawn zip ENOENT'), { code: 'ENOENT' })); done(); }\n"
  // r10638: its OUTPUT's fault is a cut (the two pipes heard); its error output past the kept bound still counts what it left out
  + "else if (scene === 'outfault') { child.stdout.write(Buffer.from('PK a part')); setTimeout(() => { child.stdout.destroy(Object.assign(new Error('read EIO'), { code: 'EIO' })); done(); }, 80); }\n"
  + "else if (scene === 'many') { child.stdout.write(Buffer.from('PK the archive')); for (let i = 0; i < 300; i++) child.stderr.write(`\\tzip warning: could not open for reading: proj/a-folder-of-many-files/file-${String(i).padStart(3, '0')}-${'x'.repeat(48)}.txt\\n`); child.stderr.write('zip warning: Not all files were readable\\n  files/entries read:  9 (99 bytes)  skipped:  300 (0 bytes)\\n'); setTimeout(() => { child.emit('close', 18, null); done(); }, 120); }\n");
// 主开发 r10638 — THE ZIP LAW ON THE OTHER TRANSPORT: a remote folder's zip, on the ssh road (a stand-in ssh child) and the dial road (a stand-in
// device), after its first byte: 18 = a finished archive, delivered and the person told; a link that drops = a cut, destroyed
fs.writeFileSync(CHILD_F, "'use strict';\n// the remote zip's legs (test-stream-error-census, 主开发 r10638): the zip law on the other transport — the ssh road and the dial road\nconst [mod, road, scene] = process.argv.slice(2);\nconst { RemoteFs } = require(mod);\nconst { EventEmitter } = require('events'), { PassThrough } = require('stream');\n" + STAND_IN
  + "const res = standIn(); res.on('error', () => { });   // the server's own socket listener: a reply destroyed with its reason\nres.status = (c) => { res.statusCode = c; return res; }; res.json = (o) => res.end(JSON.stringify(o));\n"
  + "let told = null; const notice = (b, lo) => { told = { b, lo }; };\nconst done = () => setTimeout(() => out({ ended: res.ended, cut: res.cut, bytes: res.bytes, told }), 150);\nconst m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: road }), dataPlaneOn: () => false });\n"
  + "if (road === 'ssh') {\n  const child = new EventEmitter(); child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.kill = () => { child.killed = true; };\n  m._spawn = () => child;\n  m.downloadZipTo('m1', '/home/u/proj', res, { notice });\n  child.stdout.write(Buffer.from('PK the archive'));\n"
  + "  if (scene === 'leftout') child.stderr.write('\\tzip warning: could not open for reading: proj/secret.txt\\nzip warning: Not all files were readable\\n  files/entries read:  2 (12 bytes)  skipped:  1 (0 bytes)\\n');\n"
  + "  setTimeout(() => { child.emit('close', scene === 'leftout' ? 18 : 255, null); done(); }, 80);   // 255: ssh's own end when its link drops\n"
  + "} else {\n  m._dev = async () => ({ runStream: async (c, a, { onData }) => { onData(Buffer.from('PK the archive')); return scene === 'leftout' ? { code: 18 } : { code: undefined, error: 'device link lost' }; } });\n  m.downloadZipTo('m1', '/home/u/proj', res, { notice });\n  done();\n}\n");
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
// ⑥ 主开发 r10528 R2 — THE FILE REPLY's helper alone (a stand-in reply): not there before the headers → 404 saying nothing of a body; a read
// fault after the headers → destroyed; a client that leaves → its reader ended. RED: its listener cut (the child dies); its body headers kept
const FR_SRC = fs.readFileSync(path.join(REPO, 'src/server/file-reply.js'), 'utf8');
const FR_PROMISE = MR.write('src/server/file-reply.js', anchored(FR_SRC, 'function dropBodyHeaders(res) { for (const h of BODY_HEADERS) { try { res.removeHeader(h); } catch { } } }', 'function dropBodyHeaders(res) { }', 'the body headers taken off'), 'reply-promises');   // a status that keeps the body's headers (R2 and R1's 500)
{
  const FR = FR_SRC, FRM = path.join(REPO, 'src/server/file-reply.js');
  const FR_DEAF = MR.write('src/server/file-reply.js', anchored(FR, "  rs.on('error', (e) => {\n    try {\n      if (!res.headersSent) { dropBodyHeaders(res); res.statusCode = NOT_THERE.has(e && e.code) ? 404 : 500; res.end(); }\n      else res.destroy();\n    } catch { }\n  });\n", '', 'the reader held'), 'reply-deaf');
  const rDir = fs.mkdtempSync(path.join(tmp, 'reply-'));
  const g = await inChild(CHILD_D, [FRM, rDir, 'gone']), gr = await inChild(CHILD_D, [FR_DEAF, rDir, 'gone']), gp = await inChild(CHILD_D, [FR_PROMISE, rDir, 'gone']);
  const gh = (x) => (x.v && x.v.headers) || {};
  ok(g.code === 0 && !!g.v && g.v.status === 404 && g.v.ended === true && !('content-length' in gh(g)) && !('content-disposition' in gh(g)) && !('content-type' in gh(g)) && !gr.hung && gr.code !== 0 && /ENOENT/.test(gr.tail) && !!gp.v && gp.v.status === 404 && gh(gp)['content-length'] === '123',
    `⑥ r10528 R2 THE FILE REPLY: a file not there before the headers answers 404 and says nothing of a body (no length, attachment or type) — RED: its listener cut, the child dies (${gr.hung ? 'HUNG' : gr.code}); its headers kept, the 404 promises ${gh(gp)['content-length']} bytes`, JSON.stringify({ g: g.v, gr: { code: gr.code, tail: gr.tail.slice(-120) }, gp: gp.v }));
  const f = await inChild(CHILD_D, [FRM, rDir, 'fault']), fr = await inChild(CHILD_D, [FR_DEAF, rDir, 'fault']);
  ok(f.code === 0 && !!f.v && f.v.cut === true && !fr.hung && fr.code !== 0 && /EISDIR/.test(fr.tail),
    `⑥ r10528 R2 THE FILE REPLY: a read fault after the headers DESTROYS the reply (a cut is never taken as whole) — RED: its listener cut, the child dies (${fr.hung ? 'HUNG' : fr.code})`, JSON.stringify({ f: f.v, fr: { code: fr.code, tail: fr.tail.slice(-120) } }));
  const l = await inChild(CHILD_D, [FRM, rDir, 'leave']);
  ok(l.code === 0 && !!l.v && l.v.readerEnded === true, '⑥ r10528 R2 THE FILE REPLY: a client that leaves ends its reader (its file handle let go)', JSON.stringify(l.v));
}
// ⑥ 主开发 r10528 R1 — THE ZIP DOWNLOAD's END alone (a stand-in child and reply): 18 = a finished archive with a file left out → delivered whole,
// the person told how many and the name; a signal → destroyed; a program that never starts → a 500 before any header, its reason, no attachment
{
  const FR = FR_SRC, FRM = path.join(REPO, 'src/server/file-reply.js');
  const Z_TIP = MR.write('src/server/file-reply.js', anchored(FR, '    if (code === ZIP_LEFT_OUT && res.headersSent) {', '    if (false) {', 'a finished archive with files left out delivered'), 'zip-tip-law');
  const Z_RELEASE = MR.write('src/server/file-reply.js', anchored(FR, '    if (code === 0) { res.end(); return; }', '    { res.end(); return; }', 'only a whole archive ends the reply'), 'zip-release-road');
  const lo = await inChild(CHILD_E, [FRM, 'leftout']), lor = await inChild(CHILD_E, [Z_TIP, 'leftout']);
  ok(lo.code === 0 && !!lo.v && lo.v.ended === true && lo.v.cut === false && lo.v.bytes > 0 && !!lo.v.told && lo.v.told.lo.n === 1 && JSON.stringify(lo.v.told.lo.names) === '["proj/secret.txt"]' && !!lor.v && lor.v.cut === true && lor.v.told === null,
    `⑥ r10528 R1 THE ZIP: a finished archive with a file it could not read left out (zip's 18) is DELIVERED whole and the person told (${lo.v && lo.v.told ? `${lo.v.told.lo.n}: ${lo.v.told.lo.names.join(', ')}` : 'nothing'}) — RED (this follow's law, a copy): destroyed, nobody told`, JSON.stringify({ lo: lo.v, lor: lor.v }));
  const sg = await inChild(CHILD_E, [FRM, 'signal']), sgr = await inChild(CHILD_E, [Z_RELEASE, 'signal']);
  ok(sg.code === 0 && !!sg.v && sg.v.cut === true && sg.v.ended === false && !!sgr.v && sgr.v.ended === true && sgr.v.cut === false,
    '⑥ r10528 R1 THE ZIP: a program ENDED BY A SIGNAL is a cut — the reply destroyed, never taken as whole — RED (the release\'s road, a copy: every end ends the reply): the cut answered as whole', JSON.stringify({ sg: sg.v, sgr: sgr.v }));
  const ns = await inChild(CHILD_E, [FRM, 'nostart']), nsr = await inChild(CHILD_E, [FR_PROMISE, 'nostart']);
  const nh = (x) => (x.v && x.v.headers) || {};
  ok(ns.code === 0 && !!ns.v && ns.v.status === 500 && ns.v.ended === true && !('content-disposition' in nh(ns)) && /did not start \(ENOENT\)/.test(ns.v.body) && !!nsr.v && nsr.v.status === 500 && 'content-disposition' in nh(nsr),
    `⑥ r10528 R1 THE ZIP: a program that NEVER STARTS answers a 500 before any header, its reason said («${ns.v && ns.v.body}»), no attachment — RED (its headers kept, a copy): the 500 carries the attachment (${nh(nsr)['content-disposition']})`, JSON.stringify({ ns: ns.v, nsr: nsr.v }));
  // r10638: THE TWO PIPES OF THE ZIP CHILD HEARD — its output's fault is a cut (RED: that listener cut, the child dies); THE COUNT PAST THE
  // KEPT BOUND — 300 names left out, their lines past the 16 KiB head, the closing «skipped: 300» read from the kept tail (RED: the head only)
  const Z_OUT_DEAF = MR.write('src/server/file-reply.js', anchored(FR, "  if (child.stdout) child.stdout.on('error', (e) => fail(`the zip of ${base} was cut: its output failed (${(e && (e.code || e.message)) || 'error'})`));\n", '', 'the zip\'s output heard'), 'zip-out-deaf');
  const Z_HEAD = MR.write('src/server/file-reply.js', anchored(FR, 'leftOut: () => zipLeftOut(head, tail)', 'leftOut: () => zipLeftOut(head)', 'the count read from the tail'), 'zip-head-only');
  const of = await inChild(CHILD_E, [FRM, 'outfault']), ofr = await inChild(CHILD_E, [Z_OUT_DEAF, 'outfault']);
  ok(of.code === 0 && !!of.v && of.v.cut === true && of.v.ended === false && !ofr.hung && ofr.code !== 0 && /EIO/.test(ofr.tail),
    `⑥ r10638 THE ZIP's OUTPUT HEARD: a fault of the program's output after the first byte is a CUT (destroyed) — RED (that listener cut): the child dies (${ofr.hung ? 'HUNG' : ofr.code})`, JSON.stringify({ of: of.v, ofr: { code: ofr.code, tail: ofr.tail.slice(-120) } }));
  const mn = await inChild(CHILD_E, [FRM, 'many']), mnr = await inChild(CHILD_E, [Z_HEAD, 'many']);
  const lon = (x) => (x.v && x.v.told && x.v.told.lo) || {};
  ok(mn.code === 0 && !!mn.v && mn.v.ended === true && lon(mn).n === 300 && (lon(mn).names || []).length === 5 && /file-000-/.test((lon(mn).names || [])[0] || '') && !!mnr.v && lon(mnr).n !== 300,
    `⑥ r10638 THE COUNT PAST THE KEPT BOUND: 300 files left out, their lines past the 16 KiB head — told ${lon(mn).n} (the closing «skipped:» from the kept tail), the first 5 named — RED (the head only): told ${lon(mnr).n}`, JSON.stringify({ mn: lon(mn).n, mnr: lon(mnr).n }));
}
// ⑥ 主开发 r10638 — THE ZIP LAW ON THE OTHER TRANSPORT (src/remote-fs.js downloadZipTo): a remote folder's zip after its first byte — 18 is a
// finished archive, DELIVERED and the person told (the ssh road names them from the program's error output; the device road hands none: told
// files were left out, not which); a link that drops (ssh's own 255, the device's «link lost») is a CUT, destroyed. RED: the release's road
// (a copy): every end after a byte ends the reply — the cut answered as whole, nobody told
{
  const RFSM = path.join(REPO, 'src/remote-fs.js');
  const R_SSH = MR.write('src/remote-fs.js', anchored(RFS, '      if (zip && wrote && code !== 0) {   // r10638: after its first byte, by the program\'s own law', '      if (false) {', 'the ssh road\'s zip law'), 'remote-zip-ssh-release');
  const R_DIAL = MR.write('src/remote-fs.js', anchored(RFS, '      if (zip && wrote && (r.code !== 0 || r.error || r.truncated || r.timedOut)) {   // r10638: the zip\'s end by the program\'s own law', '      if (false) {', 'the dial road\'s zip law'), 'remote-zip-dial-release');
  const st = (x) => (x.v ? `${x.v.cut ? 'destroyed' : x.v.ended ? 'ended' : 'open'}${x.v.told ? `, told ${x.v.told.lo.unnamed ? 'some, unnamed' : `${x.v.told.lo.n}: ${x.v.told.lo.names.join(', ')}`}` : ', nobody told'}` : `the child ${x.hung ? 'HUNG' : `ended ${x.code}`}`);
  const sl = await inChild(CHILD_F, [RFSM, 'ssh', 'leftout']), sc = await inChild(CHILD_F, [RFSM, 'ssh', 'link']), slr = await inChild(CHILD_F, [R_SSH, 'ssh', 'leftout']), scr = await inChild(CHILD_F, [R_SSH, 'ssh', 'link']);
  ok(!!sl.v && sl.v.ended === true && sl.v.cut === false && sl.v.bytes > 0 && !!sl.v.told && sl.v.told.b === 'proj' && JSON.stringify(sl.v.told.lo.names) === '["proj/secret.txt"]' && !!sc.v && sc.v.cut === true && sc.v.told === null
    && !!slr.v && slr.v.told === null && !!scr.v && scr.v.ended === true && scr.v.cut === false,
    `⑥ r10638 THE REMOTE ZIP, THE SSH ROAD: 18 after its first byte → ${st(sl)}; its link dropped (255) → ${st(sc)} — RED (the release's road): 18 → ${st(slr)}; the link dropped → ${st(scr)}`, JSON.stringify({ sl: sl.v, sc: sc.v, slr: slr.v, scr: scr.v, tails: [sl.tail, sc.tail] }));
  const dl = await inChild(CHILD_F, [RFSM, 'dial', 'leftout']), dc = await inChild(CHILD_F, [RFSM, 'dial', 'link']), dlr = await inChild(CHILD_F, [R_DIAL, 'dial', 'leftout']), dcr = await inChild(CHILD_F, [R_DIAL, 'dial', 'link']);
  ok(!!dl.v && dl.v.ended === true && dl.v.cut === false && dl.v.bytes > 0 && !!dl.v.told && dl.v.told.lo.unnamed === true && !!dc.v && dc.v.cut === true && dc.v.told === null
    && !!dlr.v && dlr.v.told === null && !!dcr.v && dcr.v.ended === true && dcr.v.cut === false,
    `⑥ r10638 THE REMOTE ZIP, THE DIAL ROAD: 18 after its first byte → ${st(dl)}; the device's link lost → ${st(dc)} — RED (the release's road): 18 → ${st(dlr)}; the link lost → ${st(dcr)}`, JSON.stringify({ dl: dl.v, dc: dc.v, dlr: dlr.v, dcr: dcr.v, tails: [dl.tail, dc.tail] }));
}
// ⑥ 主开发 r10638 — NAMES SHOWN AS THEY ARE: the notice's words filled in ONE pass by a function (a folder named «a{n}b$&c», a file «x$1y» or
// «{names}» shown as written), a name with trailing spaces kept, a name past the bound cut and MARKED «…». RED: the chained string replaces
// (a copy: «$&» and «{n}» inside a name are read as patterns); the cut unmarked (a copy). Pure functions: judged here, nothing to die
{
  const reqC = createRequire(import.meta.url), FRM = path.join(REPO, 'src/server/file-reply.js');
  const W_CHAIN = MR.write('src/server/file-reply.js', anchored(FR_SRC, 'text: key.replace(/\\{(name|names|n)\\}/g, (m, k) => String(params[k]))', "text: key.replace('{name}', params.name).replace('{n}', String(params.n)).replace('{names}', params.names)", 'the words filled in one pass'), 'zip-words-chained');
  const W_CUT = MR.write('src/server/file-reply.js', anchored(FR_SRC, "m[1].length > ZIP_NAME_MAX ? m[1].slice(0, ZIP_NAME_MAX) + '…' : m[1]", 'm[1].slice(0, ZIP_NAME_MAX)', 'a cut name marked'), 'zip-cut-unmarked');
  const words = (mod) => reqC(mod).zipLeftOutWords('a{n}b$&c', { n: 2, names: ['x$1y', '{names}'] }).text;
  const want = 'The zip of «a{n}b$&c» was downloaded without 2 file(s) it could not read: x$1y, {names}';
  const long = 'proj/' + 'n'.repeat(300), said = `zip warning: could not open for reading: proj/odd name  \r\nzip warning: could not open for reading: ${long}\n`;
  const names = (mod) => reqC(mod).zipLeftOut(said).names;
  const nw = names(FRM), nr = names(W_CUT);
  ok(words(FRM) === want && words(W_CHAIN) !== want && nw[0] === 'proj/odd name  ' && nw[1].length === 161 && nw[1].endsWith('…') && !nr[1].endsWith('…'),
    `⑥ r10638 NAMES SHOWN AS THEY ARE: «${words(FRM)}»; a name's trailing spaces kept, a name past ${nw[1].length - 1} characters cut and marked «…» — RED (the chained replaces): «${words(W_CHAIN)}»; (the cut unmarked): «…${nr[1].slice(-6)}»`, JSON.stringify({ nw, nr: nr.map((s) => s.slice(-8)) }));
}
// ⑦ r10134 (f): THE PINS where a leg is not formed cheaply — each said in its own words
{
  const TD = fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8').split('\n').map(codeOf).join('\n');
  ok(TD.includes("    s.on('error', fail);") && !/removeListener\('error',\s*fail\)/.test(TD), '⑦ THE TUNNEL\'s socket keeps its listener through the hand-off (fail stays attached; never taken off — a leg needs a live proxy: not formed)');
  const FJ = fs.readFileSync(path.join(REPO, 'src/routes/files.js'), 'utf8'), zs = FJ.indexOf("router.get('/api/download-zip'"), zb = FJ.slice(zs, FJ.indexOf('\n});', zs));
  const zr = zb.indexOf('zipReply(child, res, { base, notice: zipLeftOutNotice });'), pp = zb.indexOf('if (child.stdout) child.stdout.pipe(res, { end: false });');
  ok(zs > 0 && zr > 0 && pp > zr && zb.includes("stdio: ['ignore', 'pipe', 'pipe']") && !/child\.on\('close'/.test(zb),
    '⑦ THE ZIP DOWNLOAD hands its end to zipReply ABOVE its guarded pipe (its error heard first), reads the program\'s error output, and keeps no end of its own — the legs above drive zipReply itself (r10528 R1)');
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
