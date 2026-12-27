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
// THE JUDGE OF ① AND ② (主开发 r10528 M1, r10638, r10848): ON ACORN's SYNTAX TREE, A CLOSED GRAMMAR WRITTEN AS DATA (TEMPLATES, G1–G6). A
// creation is held only by an EXACT template — an `error` link on its OWN chain; a pipeline it is handed to; its own `for await`; or THE
// VERY NEXT STATEMENT of its block (the creation given a name in its own statement: the declaration whose LAST declarator it is, or the
// expression statement its assignment is) as an `error` link on that very name, a pipeline handed it, a `for await` over it, or a
// `new Promise` whose executor's FIRST act is such a link — and in a template EVERY POSITION evaluated between the creation and the
// attaching of its listener (G2: an earlier link's arguments, the error link's handler, a pipeline's other arguments before and after,
// an earlier declarator of the hearing declaration, the receiver the link stands on, another argument of the Promise, a link of its own
// chain in its statement) holds only a PLAIN node (G3, a closed list: a name, a member of names not computed, a literal, a function or
// arrow expression not called, a counted stream creation with plain callee and arguments, a conditional of these — the handler, besides,
// a node that can be a function: never a literal or a creation). «The same statement» is not one moment (r10848): an await, a call, a
// sequence, an assignment, a spread … at any position is red until its row. A pipeline is the stream module's OWN (G6: `pipeline` from
// require('stream' | 'stream/promises'), or <that require>.pipeline). NEVER TAKEN OFF: a listener the file can take off again holds
// nothing — read FILE-WIDE, never by the stream's name: `removeAllListeners` (no event, 'error', or one not written as a string), a
// read-back of the handlers (`listeners` / `rawListeners`, or the events module's `getEventListeners`) anywhere takes any listener off;
// `off` / `removeListener` ('error') anywhere takes off any listener but an arrow written in place, or a pipeline's or a for-await's own.
// NO COMMENT IS EVER CODE; A FILE THE PARSER CANNOT READ IS RED. A false red costs a row or one moved line; a false green costs the hub.
// ⑨ THE GRAMMAR's WALK (G4) is TOTAL over it: every template × every position × every node kind NOT plain → one built shape, «not held»;
// every template with only plain nodes (each plain kind) → «held»; counts printed by template and position; its RED COPY (G5) the judge of
// the tip before (0bbee6be1: the readers' shapes of r10848 pass it — a wait among a pipeline's other arguments, an earlier declarator,
// an earlier link's arguments).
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
//   · G3's question, DECIDED (r10848): a counted creation among a pipeline's other arguments stays PLAIN — the same pipeline hears it. What a
//     THROW of its making leaves (a bad path type, a bad option: thrown before the pipeline attaches) — the creations before it unheard — is
//     not judged here. The hub has no such site (the kernel's decompressor is made on its own line before its reader, r10848)
//   · G6: a `pipeline` that is not the stream module's by its import (a local function of that name, a re-export under another name) is
//     no holder — red until its row; a pipeline reached through a helper is not followed
//   · the readers' two other limits are CLOSED: a computed element compared by its text (a computed member is no plain node, and a receiver
//     is the name exactly); a handler read back through the events module (getEventListeners: a read-back, taken off file-wide)
//   · 主开发 r10953 T6, each left with its why: A PLAIN NODE THAT CAN THROW AND CANNOT WAIT — a name read before its declaration (the temporal
//     dead zone), a member of nothing, a handler name that holds no function, the pipeline's own check of its arguments, the callback form
//     called without its callback: each throws at once, in the creation's own statement or the next, with no wait between — a throw the
//     caller sees, never a stream left running unheard past a turn; judging them would need the values, which a census of the text has
//     not. A FUNCTION ARGUMENT THE PIPELINE ITSELF CALLS AT ONCE (a generator stage): the pipeline has attached before it runs. THE CALLEE
//     OF THE NEXT STATEMENT's PIPELINE: read as a name by its import (G6), never evaluated as a value
// Run: node scripts/test-stream-error-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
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
  ['src/agentd/socks-door.js', 'loaded only by the device agent (its network door, row B-1c15: both sockets of its pipes hold their errors, as they did in the agent\'s own file)'],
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
  ['src/remote-shell.js', 2, 'stdin → c and c → stdout inside AGENT_ASK, a program of its own that runs on a machine reached by SSH and is nothing but that bridge (row B-0577): c holds its error (the program ends); a standard input or output that breaks is its ssh gone, and the program ends with it'],
  ['src/server/mounts-plugins-wiring.js', 1, 'its reader → res: THE FILE REPLY (src/server/file-reply.js fileReader, 主开发 r10134 (e)) — the reader holds its error (a status before any header, destroy after it); the client that leaves ends the reader'],
  ['src/server/plugin-loader.js', 3, 'its reader → res ×3: THE FILE REPLY (src/server/file-reply.js fileReader, r10134 (e)) — each reader holds its error; the client that leaves ends it'],
  ['src/server/published-pages.js', 1, 'its reader → res: THE FILE REPLY (src/server/file-reply.js fileReader, r10134 (e)) — a public route'],
  ['src/agent-routes.js', 2, 'st→res ×2: st holds its error (res.destroy) before the pipe; res is the server response'],
  ['src/app-serve.js', 1, 'the fetched response → ws: both hold their error on the lines before'],
  ['src/cli-call.js', 1, 'piped → req: both hold their error'],
  ['src/interface/relay.js', 4, 'a → res (a holds, res.destroy); req → out (out holds); socket ↔ sock (both hold)'],
  ['src/remote-fs.js', 2, 'child.stdout → res and child.stdout → ws: a dead child\'s stdout ends (EOF), ws holds its error (r9801 (4)), res is the server response'],
  ['src/routes/channels.js', 3, 'its reader → res ×3 (a channel\'s file, an avatar, a custom emoji): THE FILE REPLY (src/server/file-reply.js fileReader, r11123) — each reader holds its error (before any byte a status with no header of the body; destroy after it); the client that leaves ends it'],
  ['src/routes/draft-pictures.js', 1, 'rs → res: rs holds its error (res.destroy)'],   // row B-1e68
  ['src/routes/chat-attachments.js', 2, 'rs → the base64 decoder → res: rs and the decoder hold theirs (res.destroy)'],
  ['src/routes/files.js', 5, 'child.stdout → outStream (outStream holds); srcChild.stdout → destChild.stdin (its stdin holds); reader → w.stdin and reader → w (both hold); the zip\'s child.stdout → res (its end by zipReply\'s law, heard before the pipe: r9801 (4), r10528 R1)'],
  ['src/routes/window-targets.js', 1, 's → res: s holds its error'],
  ['src/safe-fetch.js', 1, 'res → gunzip: both hold theirs'],
  ['src/server/desktop-webrtc.js', 1, 'src → tee: both hold theirs'],
  ['src/server/egress-proxy.js', 6, 'ur → res, req → up (up holds), t ↔ sock and up ↔ sock (every socket holds)'],
  ['src/server/loop-holds.js', 1, 'st → res: st holds its error'],
  ['src/server/path-mounts.js', 4, 'ur → res, req → up (up holds), socket → up → socket (both hold)'],
  ['src/server/proxy-pass.js', 1, 'the proxy package\'s own answer stream → the storage step (B-9d93 half one, r11771 C4 (ii)): both are heard from their birth by siteAnswer (r15093: every stream of a site\'s answer, the package\'s own steps\' too, whoever pipes it), which writes the reply itself, piece by piece'],
  ['src/server/proxy-text.js', 6, 'the proxied page\'s own stream → the hub\'s text steps, one after another (B-9d93 unit 2): both ends of each are heard where the pipe is made, by siteAnswer (its `hear` stands on every stream\'s own pipe)'],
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
    // r10848 (G6's list): a handler read back through the EVENTS module — getEventListeners(emitter, 'error') — is a read-back too
    if (n.type === 'CallExpression' && calleeName(n.callee) === 'getEventListeners' && (n.arguments.length < 2 || evMay(n.arguments[1]))) return true;
    const m = meth(n);
    if (m === 'removeAllListeners' && evMay(n.arguments[0])) return true;
    if ((m === 'listeners' || m === 'rawListeners') && n.arguments.length && evMay(n.arguments[0])) return true;
    if ((m === 'off' || m === 'removeListener') && n.arguments.length && evMay(n.arguments[0])) anyOff = true;
  }
  return anyOff && hearers.every((h) => !h || (!h.internal && h.type !== 'ArrowFunctionExpression'));
}
/** THIS TIP's JUDGE (0bbee6be1, «the very next statement») — kept ONLY as the grammar walk's red copy (主开发 r10848 G5: «the same
 *  statement» is not one moment — a wait inside the hearing statement before its attach passed it) */
function heldByNextStatement(c, nodes, text) {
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
// 主开发 r10848 — THE HELD FORMS ARE A CLOSED GRAMMAR, WRITTEN AS DATA (G1–G6). A creation is held only by an EXACT template, and in a
// template every POSITION evaluated between the creation and the attaching of its listener holds only a PLAIN node (G3: a closed list).
// The judge (grammarOf) and the walk (⑨) both read TEMPLATES; the walk builds every position with every node kind NOT on the list
const TEMPLATES = Object.freeze([
  { id: 'own-chain', what: "an error link on the creation's own chain", positions: ["an earlier link's argument", "the error link's handler"] },
  { id: 'pipeline', what: "a pipeline the creation is handed to (the stream module's own)", positions: ['a link of its own chain before it is handed on', 'a pipeline argument before it', 'a pipeline argument after it'] },
  { id: 'for-await', what: 'its own for-await', positions: ['a link of its own chain before the loop takes it'] },
  { id: 'next-link', what: 'the very next statement of its block: an error link on its name', positions: ['a link of its own chain in its statement', 'an earlier declarator of the hearing declaration', 'the receiver the link stands on', "an earlier link's argument", "the error link's handler"] },
  { id: 'next-pipeline', what: "the very next statement of its block: a pipeline handed its name (the stream module's own)", positions: ['a link of its own chain in its statement', 'an earlier declarator of the hearing declaration', 'a pipeline argument before the name', 'a pipeline argument after the name'] },
  { id: 'next-for-await', what: 'the very next statement of its block: a for-await over its name', positions: ['a link of its own chain in its statement'] },
  { id: 'next-executor', what: "the very next statement of its block: a new Promise whose executor's FIRST act is an error link on its name", positions: ['a link of its own chain in its statement', 'an earlier declarator of the hearing declaration', 'another argument of the Promise', "the executor's parameters", 'the receiver the link stands on', "an earlier link's argument", "the error link's handler"] },
]);
const HANDLER = "the error link's handler", RECEIVER = 'the receiver the link stands on', PARAMS = "the executor's parameters";
// 主开发 r10953 (THE TINY FOLLOW, every rule refuses MORE): T1 the executor a plain function — a generator is no template; its parameters a
// NAMED POSITION (a default, a pattern or a rest is not plain; a parameter carrying the stream's own name is not plain: the link would
// stand on the resolver). T2 every link's LISTENER SLOT is a handler (a literal or a creation there throws before the error link attaches).
// THIS_FOLLOW is off only inside heldAtTip, the red copy of the tip before it (d8b36e933)
let THIS_FOLLOW = true;
const LISTENER_SLOT = new WeakSet(), SHADOW = { type: "a parameter carrying the stream's name" };
const slotArgs = (links) => { for (const l of links) if (l.arguments[1]) LISTENER_SLOT.add(l.arguments[1]); return links.flatMap((l) => l.arguments); };
/** G3 — PLAIN, A CLOSED LIST: a name, a member of names (not computed), a literal, a function or arrow expression (not called), a counted
 *  stream creation (its callee and arguments plain: G3's question, decided — each is held by the same pipeline; ITS LIMITS says what a throw
 *  of its making leaves), a conditional of these. Anything else — an await, a yield, any other call or new, a sequence, an assignment, a
 *  tagged template, a spread, a computed member, an operator, an object or an array, a template with a value — is NOT plain */
const creationKind = (n) => (n && n.type === 'CallExpression' ? STREAM_KIND.get(calleeName(n.callee)) : n && n.type === 'NewExpression' ? CTOR_KIND.get(calleeName(n.callee)) : null) || null;
function plainNode(n) {
  if (!n) return false;
  switch (n.type) {
    case 'Identifier': case 'Literal': case 'ArrowFunctionExpression': case 'FunctionExpression': return true;
    case 'MemberExpression': return !n.computed && n.property.type === 'Identifier' && (n.object.type === 'Identifier' || (n.object.type === 'MemberExpression' && plainNode(n.object)));
    case 'ConditionalExpression': return plainNode(n.test) && plainNode(n.consequent) && plainNode(n.alternate);
    case 'CallExpression': case 'NewExpression': return !!creationKind(n) && plainNode(n.callee) && n.arguments.every(plainNode);
    default: return false;
  }
}
/** the HANDLER position, stricter: what cannot be a function is no handler (a literal, a creation: the link throws on it, the stream unheard) */
const handlerNode = (n) => plainNode(n) && n.type !== 'Literal' && !creationKind(n) && (n.type !== 'ConditionalExpression' || (handlerNode(n.consequent) && handlerNode(n.alternate)));
/** G6 — A PIPELINE IS THE STREAM MODULE's OWN: `pipeline` destructured from require('stream' | 'stream/promises') (or imported from it), or
 *  <that require>.pipeline; any other callee of that name is no holder (red until its row) */
const STREAM_MODULES = new Set(['stream', 'node:stream', 'stream/promises', 'node:stream/promises']);
const requireOf = (n) => (n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments.length === 1 && n.arguments[0].type === 'Literal' ? String(n.arguments[0].value) : null);
function streamPipeline(call, nodes) {
  if (!call || call.type !== 'CallExpression') return false;
  const c = call.callee;
  if (c.type === 'Identifier') {
    return nodes.some((d) => d.type === 'VariableDeclarator' && d.id.type === 'ObjectPattern' && STREAM_MODULES.has(requireOf(d.init)) && d.id.properties.some((q) => q.type === 'Property' && !q.computed && q.value.type === 'Identifier' && q.value.name === c.name && ((q.key.type === 'Identifier' && q.key.name === 'pipeline') || (q.key.type === 'Literal' && q.key.value === 'pipeline'))))
      || nodes.some((d) => d.type === 'ImportDeclaration' && STREAM_MODULES.has(String(d.source.value)) && d.specifiers.some((s) => s.type === 'ImportSpecifier' && s.local.name === c.name && (s.imported.name || s.imported.value) === 'pipeline'));
  }
  if (c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier' && c.property.name === 'pipeline') {
    if (STREAM_MODULES.has(requireOf(c.object))) return true;
    if (c.object.type === 'Identifier') return nodes.some((d) => d.type === 'VariableDeclarator' && d.id.type === 'Identifier' && d.id.name === c.object.name && STREAM_MODULES.has(requireOf(d.init)));
  }
  return false;
}
/** a chain of listener links ending on `receiver` → { links (innermost first), receiver } | null */
function linkChain(e) {
  const links = []; let x = e;
  while (x && x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && !x.callee.computed && LISTEN.includes(x.callee.property.name)) { links.unshift(x); x = x.callee.object; }
  return links.length ? { links, receiver: x } : null;
}
const isErrorLink = (l) => !!l.arguments[0] && l.arguments[0].type === 'Literal' && l.arguments[0].value === 'error' && l.arguments.length >= 2;
/** an error link on exactly `name` (its chain's receiver the name itself) → its positions and hearers | null */
function linkOnName(e, name, src) {
  const ch = linkChain(e);
  if (!ch || src(ch.receiver) !== name) return null;
  const k = ch.links.findIndex(isErrorLink);
  if (k < 0) return null;
  return { at: { [RECEIVER]: [], "an earlier link's argument": slotArgs(ch.links.slice(0, k)), [HANDLER]: ch.links[k].arguments.slice(1) }, hearers: [ch.links[k].arguments[1]] };
}
/** the hearing expression of the next statement (an expression statement's, or a declarator's init) → { id, at, hearers } | null */
function hearingOf(e, name, src, nodes) {
  const ln = linkOnName(e, name, src);
  if (ln) return { id: 'next-link', ...ln };
  const u = e && e.type === 'AwaitExpression' ? e.argument : e;   // a pipeline's or a Promise's own await stands AFTER its attach
  if (u && u.type === 'CallExpression' && streamPipeline(u, nodes)) {
    const i = u.arguments.findIndex((a) => src(a) === name && (a.type === 'Identifier' || a.type === 'MemberExpression'));
    if (i >= 0) return { id: 'next-pipeline', at: { 'a pipeline argument before the name': u.arguments.slice(0, i), 'a pipeline argument after the name': u.arguments.slice(i + 1) }, hearers: [INTERNAL] };
  }
  if (u && u.type === 'NewExpression' && u.callee.type === 'Identifier' && u.callee.name === 'Promise' && u.arguments[0] && (u.arguments[0].type === 'ArrowFunctionExpression' || u.arguments[0].type === 'FunctionExpression')) {
    const ex = u.arguments[0];
    if (THIS_FOLLOW && ex.generator) return null;   // r10953 T1: a generator as the executor — its body never runs: no template
    const b = ex.body, first = b.type === 'BlockStatement' ? (b.body[0] && b.body[0].type === 'ExpressionStatement' ? b.body[0].expression : null) : b;
    const x = first ? linkOnName(first, name, src) : null;
    const params = THIS_FOLLOW ? { [PARAMS]: ex.params.map((q) => (q.type === 'Identifier' && q.name === name ? SHADOW : q)) } : {};   // r10953 T1: a named position
    if (x) return { id: 'next-executor', at: { 'another argument of the Promise': u.arguments.slice(1), ...params, ...x.at }, hearers: x.hearers };
  }
  return null;
}
/** G1 + G2: the creation `c` → { id, at: { position: [nodes] }, hearers } — the ONE template it stands in, the nodes at each position between
 *  it and its listener's attach — or null (no template: red until its row) */
function grammarOf(c, nodes, text) {
  const src = (n) => text.slice(n.start, n.end);
  const own = []; let cur = c;
  for (;;) {   // its OWN chain: listener links only (each hands back the stream itself)
    const ev = linkOf(cur._p && cur._p._p, cur);
    if (ev === null) break;
    const link = cur._p._p;
    if (ev === 'error') return isErrorLink(link) ? { id: 'own-chain', at: { "an earlier link's argument": slotArgs(own), [HANDLER]: link.arguments.slice(1) }, hearers: [link.arguments[1]] } : null;
    own.push(link); cur = link;
  }
  const ownArgs = slotArgs(own), par = cur._p;
  if (par && par.type === 'CallExpression' && par.arguments.includes(cur) && streamPipeline(par, nodes)) {
    const i = par.arguments.indexOf(cur);
    return { id: 'pipeline', at: { 'a link of its own chain before it is handed on': ownArgs, 'a pipeline argument before it': par.arguments.slice(0, i), 'a pipeline argument after it': par.arguments.slice(i + 1) }, hearers: [INTERNAL] };
  }
  if (par && par.type === 'ForOfStatement' && par.await && par.right === cur) return { id: 'for-await', at: { 'a link of its own chain before the loop takes it': ownArgs }, hearers: [INTERNAL] };
  // the very next statement: the creation given a name in its own statement — the declaration whose LAST declarator it is, or the
  // expression statement its assignment is (nothing of that statement runs after it but its own chain's links: a position)
  const nameNode = par && par.type === 'VariableDeclarator' && par.init === cur && par.id.type === 'Identifier' ? par.id
    : par && par.type === 'AssignmentExpression' && par.operator === '=' && par.right === cur && (par.left.type === 'Identifier' || (par.left.type === 'MemberExpression' && plainNode(par.left))) ? par.left : null;
  if (!nameNode) return null;
  const stmt = par.type === 'VariableDeclarator' ? (par._p && par._p.type === 'VariableDeclaration' && par._p.declarations[par._p.declarations.length - 1] === par ? par._p : null)
    : par._p && par._p.type === 'ExpressionStatement' ? par._p : null;
  const host = stmt && stmt._p, body = host && (host.type === 'BlockStatement' || host.type === 'Program' || host.type === 'StaticBlock') ? host.body : host && host.type === 'SwitchCase' ? host.consequent : null;
  if (!body) return null;
  const name = src(nameNode), next = body[body.indexOf(stmt) + 1], inStmt = { 'a link of its own chain in its statement': ownArgs };
  if (!next) return null;
  if (next.type === 'ForOfStatement') return next.await && (next.right.type === 'Identifier' || next.right.type === 'MemberExpression') && src(next.right) === name ? { id: 'next-for-await', at: inStmt, hearers: [INTERNAL] } : null;
  if (next.type === 'ExpressionStatement') { const h = hearingOf(next.expression, name, src, nodes); return h ? { id: h.id, at: { ...inStmt, 'an earlier declarator of the hearing declaration': [], ...h.at }, hearers: h.hearers } : null; }
  if (next.type === 'VariableDeclaration') {
    const before = [];
    for (const d of next.declarations) {
      const h = d.init && d.id.type === 'Identifier' ? hearingOf(d.init, name, src, nodes) : null;
      if (h) return { id: h.id, at: { ...inStmt, 'an earlier declarator of the hearing declaration': before, ...h.at }, hearers: h.hearers };
      if (d.id.type !== 'Identifier') before.push(d); else if (d.init) before.push(d.init);   // a pattern (its defaults may call) is no plain node
    }
  }
  return null;
}
/** the creation `c` → its template's id when it is held ('' : not held) — every node at every position PLAIN (the handler: a node that can be
 *  a function), and no listener of it the file can take off */
function heldOnTree(c, nodes, text) {
  const g = grammarOf(c, nodes, text);
  if (!g) return '';
  for (const [pos, list] of Object.entries(g.at)) if (!list.every((n) => (pos === HANDLER || (THIS_FOLLOW && LISTENER_SLOT.has(n)) ? handlerNode : plainNode)(n))) return '';
  return takenOff(g.hearers, nodes) ? '' : g.id;
}
/** THE RED COPY OF THE TIP BEFORE THIS FOLLOW (d8b36e933, r10953): its judge, the tiny follow's rules off */
const heldAtTip = (c, nodes, text) => { THIS_FOLLOW = false; try { return heldOnTree(c, nodes, text); } finally { THIS_FOLLOW = true; } };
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
const c7 = red("const { pipeline } = require('stream/promises');\nawait pipeline(a, fs.createWriteStream(p));\n");   // r10848 G6: the stream module's own, by its import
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
// 主开发 r10953 T5: THE TWO REDS THAT WERE MISSING — a local function named like the stream module's pipeline (and a re-export under that
// name) holds nothing; a file that asks for a stream's error listeners (getEventListeners) turns a named-handler listener red
const c20 = red("function pipeline(a, b) { return a.pipe(b); }\nconst s = fs.createReadStream(p);\nawait pipeline(s, res);\n"), c20b = red("const { pipeline } = require('./my-streams');\nawait pipeline(fs.createReadStream(p), res);\n");
const c21 = red("const s = fs.createReadStream(p);\ns.on('error', onErr);\nconst ls = getEventListeners(s, 'error');\n"), c21b = red("const s = fs.createReadStream(p);\ns.on('error', onErr);\n");
ok(c20.reads.length === 1 && c20b.reads.length === 1 && c21.reads.length === 1 && c21b.reads.length === 0, '⑤ r10953 T5: a LOCAL function named pipeline and a pipeline RE-EXPORTED from another module hold nothing — RED; a named handler in a file that ASKS for the stream\'s error listeners — RED (its held twin passes)', JSON.stringify({ c20: c20.reads, c20b: c20b.reads, c21: c21.reads, c21b: c21b.reads }));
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
// ⑨ THE GRAMMAR's WALK (主开发 r10848 G4): TOTAL over the grammar — for every template, every position of G2, every node kind NOT on G3's
// list, one built shape with truth «not held»; every template with only plain nodes (each plain kind in turn), «held». Its truth is its own
// (it builds the shape; it never asks the judge's functions). Counts printed by template and position; a template or a position with no
// shape built fails by name. ITS RED COPY (G5): this tip's judge, which passes the readers' shapes of this round
// 主开发 r10953 (THE TINY FOLLOW): the executor's parameters are a position (T1: a default, a pattern, the stream's own name; a generator as
// the executor its own shape), every link's listener slot a handler (T2: a literal or a creation there), every shape READ (T3), the judge's
// positions read back against the data (T4) — each new shape RED in the red copy of the tip before (d8b36e933)
console.log('⑨ the grammar\'s walk — every template, every position, every node kind that is not plain');
{
  const NONPLAIN = [   // [kind, the snippet at an argument or a declarator ('g' stands for the plain value it wraps)]
    ['an await', 'await x()'], ['a yield', '(yield x)'], ['a call', 'x()'], ['a new', 'new X()'], ['a sequence', '(x(), g)'], ['an assignment', '(y = g)'],
    ['a tagged template', 'tag`t`'], ['a spread', '...xs'], ['a computed member', 'o[k]'], ['a member of a call', 'x().g'], ['a conditional with a call', '(k ? x() : g)'],
    ['an operator', '(a + b)'], ['a logical', '(a || g)'], ['a unary', '(void x())'], ['an update', '(i++)'], ['an object', '({ v: g })'], ['an array', '[g]'],
    ['a template with a value', '`${a}`'], ['a class', '(class { })'], ['this', 'this'], ['an optional call', 'x?.()'], ['an import', "import('m')"], ['a creation whose argument waits', 'fs.createWriteStream(await q())'],
  ];
  const PLAINS = [['a name', 'g', true], ['a member of names', 'o.g', true], ['a literal', "'d'", false], ['an arrow', '(e) => e', true], ['a function', 'function () { }', true], ['a conditional of these', '(k ? f : o.g)', true], ['a counted creation', 'fs.createWriteStream(q)', false]];
  const H = HANDLER, R = RECEIVER, E = "an earlier link's argument", D = 'an earlier declarator of the hearing declaration';
  const BUILD = {   // each template as a program's statements, its positions filled (x[position])
    'own-chain': (x) => `fs.createReadStream(p).on('data', ${x[E]}).on('error', ${x[H]});`,
    'pipeline': (x) => `await pipeline(${x['a pipeline argument before it']}, fs.createReadStream(p).on('data', ${x['a link of its own chain before it is handed on']}), ${x['a pipeline argument after it']});`,
    'for-await': (x) => `for await (const c of fs.createReadStream(p).on('data', ${x['a link of its own chain before the loop takes it']})) { use(c); }`,
    'next-link': (x) => `const s = fs.createReadStream(p).on('data', ${x['a link of its own chain in its statement']});\nconst z1 = ${x[D]}, a1 = ${x[R]}.on('data', ${x[E]}).on('error', ${x[H]});`,
    'next-pipeline': (x) => `const s = fs.createReadStream(p).on('data', ${x['a link of its own chain in its statement']});\nconst z1 = ${x[D]}, a1 = await pipeline(${x['a pipeline argument before the name']}, s, ${x['a pipeline argument after the name']});`,
    'next-for-await': (x) => `const s = fs.createReadStream(p).on('data', ${x['a link of its own chain in its statement']});\nfor await (const c of s) { use(c); }`,
    'next-executor': (x) => `const s = fs.createReadStream(p).on('data', ${x['a link of its own chain in its statement']});\nconst z1 = ${x[D]}, w1 = new Promise(${x.__gen ? 'function* ' : 'async '}(${x[PARAMS]})${x.__gen ? '' : ' =>'} { ${x[R]}.on('data', ${x[E]}).on('error', ${x[H]}); }, ${x['another argument of the Promise']});`,
  };
  const ARG_POSITIONS = new Set([E, H, 'a pipeline argument before it', 'a pipeline argument after it', 'a pipeline argument before the name', 'a pipeline argument after the name', 'another argument of the Promise', 'a link of its own chain before it is handed on', 'a link of its own chain before the loop takes it', 'a link of its own chain in its statement']);
  const INSIDE_EXECUTOR = (tid, pos) => tid === 'next-executor' && (pos === R || pos === E || pos === H);
  const wrap = (body) => `const fs = require('fs');\nconst { pipeline } = require('stream/promises');\nasync function* run(p, q, o, k, f, g, h, x, X, tag, xs, y, a, b, i, use) {\n${body}\n}\n`;
  const fill = (tpl, over) => Object.fromEntries(tpl.positions.map((pos) => [pos, over[pos] !== undefined ? over[pos] : pos === R ? 's' : pos === H ? 'h' : pos === PARAMS ? 'ok, no' : 'g']));
  // r10953 T3: A SHAPE THAT DOES NOT PARSE IS NOT A PASSED SHAPE — every built shape the judge read (never «unread»)
  const unread = new Set();
  const says = (src, held) => { const j = judgeAll('walk/grammar.js', src, held); if (j.unread) unread.add(src); return !j.unread && j.sites.reads === 1 && j.reads.length === 0; };
  // r10953 T2: every link's LISTENER SLOT is a handler — the positions BUILD fills with a link's listener; T1: the executor's parameters
  // take parameter fillers (a default that calls, an array pattern, the stream's own name), and the generator is its own shape
  const LISTENER_POS = new Set([E, 'a link of its own chain before it is handed on', 'a link of its own chain before the loop takes it', 'a link of its own chain in its statement']);
  const PARAM_NONPLAIN = [['a parameter with a default that calls', 'ok = x(), no'], ['an array pattern', '[ok], no'], ["a parameter carrying the stream's own name", 's, no']];
  const counts = {}, falseHeld = [], heldUnsaid = [], redFalse = [], skipped = [], noShape = [], tipHeld = [], tipUnsaid = [];
  const atTip = (shape, src) => { tipHeld.push(shape); if (!says(src, heldAtTip)) tipUnsaid.push(shape); };   // each T1 / T2 shape: the tip before said held
  let built = 0;
  for (const tpl of TEMPLATES) {
    const B = BUILD[tpl.id];
    if (!B) { noShape.push(`${tpl.id} (no builder)`); continue; }
    counts[tpl.id] = { held: 0 };
    for (const [pk, ps, fnable] of PLAINS) {   // «held»: every position plain (the handler: a plain node that can be a function)
      const over = {}; for (const pos of tpl.positions) if (pos !== R && pos !== PARAMS) over[pos] = (pos === H || LISTENER_POS.has(pos)) && !fnable ? 'h' : ps;
      const src = wrap(B(fill(tpl, over))); built++; counts[tpl.id].held++;
      if (!says(src, heldOnTree)) heldUnsaid.push(`${tpl.id} · all plain (${pk})\n${src}`);
    }
    for (const pos of tpl.positions) {
      counts[tpl.id][pos] = 0;
      if (pos === PARAMS) {   // r10953 T1: the parameter list, its own fillers
        for (const [nk, snip] of PARAM_NONPLAIN) { const src = wrap(B(fill(tpl, { [pos]: snip }))); built++; counts[tpl.id][pos]++; const shape = `${tpl.id} · ${pos} · ${nk}`; if (says(src, heldOnTree)) falseHeld.push(`${shape}\n${src}`); atTip(shape, src); }
        continue;
      }
      if (LISTENER_POS.has(pos)) for (const [pk, ps, fnable] of PLAINS) {   // r10953 T2: a plain node that can be no function, at a listener slot
        if (fnable) continue;
        const src = wrap(B(fill(tpl, { [pos]: ps }))); built++; counts[tpl.id][pos]++; const shape = `${tpl.id} · ${pos} · ${pk} at a listener slot`;
        if (says(src, heldOnTree)) falseHeld.push(`${shape}\n${src}`); atTip(shape, src);
      }
      for (const [nk, snip] of NONPLAIN) {
        if (nk === 'a spread' && !ARG_POSITIONS.has(pos)) { skipped.push(`${tpl.id} · ${pos} · a spread (no argument there)`); continue; }
        if (nk === 'a yield' && INSIDE_EXECUTOR(tpl.id, pos)) { skipped.push(`${tpl.id} · ${pos} · a yield (the language refuses one inside the executor's own function)`); continue; }
        const val = pos === R ? `(${snip.replace(/\bg\b/g, 's')})` : snip;
        const src = wrap(B(fill(tpl, { [pos]: val }))); built++; counts[tpl.id][pos]++;
        const shape = `${tpl.id} · ${pos} · ${nk}`;
        if (says(src, heldOnTree)) falseHeld.push(`${shape}\n${src}`);
        if (says(src, heldByNextStatement)) redFalse.push(shape);
      }
      if (!counts[tpl.id][pos]) noShape.push(`${tpl.id} · ${pos}`);
    }
  }
  {   // r10953 T1: A GENERATOR AS THE EXECUTOR is no template (its body never runs)
    const tpl = TEMPLATES.find((t) => t.id === 'next-executor'), x = fill(tpl, {}); x.__gen = true;
    const src = wrap(BUILD['next-executor'](x)), shape = 'next-executor · a generator as the executor'; built++;
    if (says(src, heldOnTree)) falseHeld.push(`${shape}\n${src}`); atTip(shape, src);
  }
  // r10953 T4: THE DATA IS READ BOTH WAYS — the positions the judge names for a template are exactly that template's positions in the data
  const drift = [];
  for (const tpl of TEMPLATES) {
    const text = wrap(BUILD[tpl.id](fill(tpl, {}))), nodes = nodesOfAst(parseAst(text)), c = nodes.find((n) => n.type === 'CallExpression' && creationKind(n) === 'reads');
    const g = c ? grammarOf(c, nodes, text) : null, judged = g ? Object.keys(g.at).sort() : [], data = [...tpl.positions].sort();
    if (!g || g.id !== tpl.id || JSON.stringify(judged) !== JSON.stringify(data)) drift.push(`${tpl.id}: the judge ${g ? `${g.id} [${judged.join(' | ')}]` : 'no template'} · the data [${data.join(' | ')}]`);
  }
  console.log(`  · ${built} shapes built over ${TEMPLATES.length} templates and ${TEMPLATES.reduce((n, x) => n + x.positions.length, 0)} positions; ${skipped.length} not buildable (said): ${[...new Set(skipped.map((s) => s.replace(/^.* · /, '')))].join('; ')}`);
  for (const tpl of TEMPLATES) console.log(`  · ${tpl.id} (${tpl.what}): held ${counts[tpl.id] ? counts[tpl.id].held : 0}; ${tpl.positions.map((pos) => `${pos} ${counts[tpl.id] ? counts[tpl.id][pos] : 0}`).join(' · ')}`);
  ok(noShape.length === 0, `⑨ G4: every template and every position of the grammar has shapes built (${TEMPLATES.length} templates)`, noShape.join(' | '));
  ok(unread.size === 0, `⑨ r10953 T3: every built shape was READ by the judge — none unread, so none counted as a refused shape (${unread.size} unread)`, [...unread].slice(0, 2).join('\n---\n'));
  ok(drift.length === 0, `⑨ r10953 T4: THE DATA READ BOTH WAYS — the positions the judge names for each of the ${TEMPLATES.length} templates are exactly the data's`, drift.join(' | '));
  ok(tipHeld.length > 0 && tipUnsaid.length === 0, `⑨ r10953 T1 + T2 RED COPY — the tip before (d8b36e933) says held in each of the ${tipHeld.length} new shapes (the executor's parameters, a generator as the executor, a literal or a creation at a listener slot); this judge in none (above)`, tipUnsaid.join(' | '));
  ok(falseHeld.length === 0, `⑨ G4 THE GRAMMAR's WALK: over ${built} built shapes the census never says held where a position between holds a node that is not plain (${falseHeld.length})`, falseHeld.slice(0, 3).join('\n---\n'));
  ok(heldUnsaid.length === 0, `⑨ G4: every template with only plain nodes is called held — each plain kind in each template (${TEMPLATES.length * PLAINS.length})`, heldUnsaid.slice(0, 3).join('\n---\n'));
  const READERS = ["own-chain · an earlier link's argument · an await", 'pipeline · a pipeline argument after it · an await', 'next-pipeline · a pipeline argument before the name · an await', 'next-link · an earlier declarator of the hearing declaration · an await'];
  ok(READERS.every((s) => redFalse.includes(s)), `⑨ G5 RED COPY — this tip's judge (0bbee6be1) says held where a position holds a node that is not plain in ${redFalse.length} shapes, each of this round's readers' shapes among them (${READERS.map((s) => `${s.replace(/ · an await$/, '')}: ${redFalse.includes(s) ? 'held' : 'red'}`).join(' · ')})`, READERS.filter((s) => !redFalse.includes(s)).join(' | '));
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
