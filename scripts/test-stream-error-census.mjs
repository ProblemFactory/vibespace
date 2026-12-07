#!/usr/bin/env node
// test-stream-error-census — 主开发 r9799 / r9801 (4), lane bl-scratch. AN UNHEARD STREAM ERROR IS THE WHOLE HUB DOWN: a stream the hub's
// own process makes emits 'error' with no listener ⇒ server.js's uncaughtException exit — every person's sessions end. The rescue's temp
// writer (src/transcript-service.js) did it on a load red; this census holds the CLASS, so a new one without a listener is red at the gate.
//   ① every `createWriteStream(` of the hub's process holds its error FROM ITS CREATION: a listener on its variable on its own line or within
//      the next few lines, or it is an argument of a pipeline (which holds every stream's error) — one named row for a factory that only
//      hands the call on
//   ② EVERY `createReadStream(` is judged (主开发 r10041 (b): the census fails toward RED where it cannot follow a name): held by a listener
//      on its own line or the next few, a pipeline, its own `for await`, or a line reader's input — never `createReadStream(x).pipe(res)`; a
//      creation it cannot judge is RED until its row is written (a stream handed through a helper is a row by name)
//   ③ every child whose stdin is written or ended holds that stdin's error (EPIPE: a child that died) — `<child>.stdin.on('error'` in its
//      file (a bare `stdin` handed in as a parameter: `stdin.on('error'`), or a named row
//   ④ every `.pipe(` is counted per file, EXACT: each row names what holds both ends (a pipe forwards no error) — a new pipe reds its row
//      until it is judged and the count moved
//   ⑤ no dead row; RED CONTROLS over scratch sources: each rule reds its own fault and passes its held form
// THE SCOPE: server.js and every src/ file — but the device agent's own process (src/agentd/agentd.js, its attach command, and the
// modules only it loads), whose exit is not the hub's; the agent's modules the hub loads (its client, mux, socket, file helpers) are in
// Run: node scripts/test-stream-error-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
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
// ④ [file, pipes, what holds both ends]
const PIPE_ROWS = [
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
  ['src/server/mounts-plugins-wiring.js', 1, 'rs → res: rs holds its error (r9801 (4))'],
  ['src/server/path-mounts.js', 4, 'ur → res, req → up (up holds), socket → up → socket (both hold)'],
  ['src/server/plugin-loader.js', 3, 'rs → res ×3: each rs holds its error (r9801 (4))'],
  ['src/server/published-pages.js', 1, 'rs → res: rs holds its error (r9801 (4)) — a public route'],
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
const heldNear = (lines, i, v) => { const re = new RegExp(`${esc(v)}\\??\\.(on|once)\\('error'`); for (let k = i; k < Math.min(lines.length, i + NEAR + 1); k++) if (re.test(lines[k])) return true; return false; };
const varOf = (line, call) => { const m = new RegExp(`(?:^|[^\\w$.])([\\w$]+)\\s*=\\s*(?:await\\s+)?[\\w$.]*${call}\\(`).exec(line); return m ? m[1] : null; };
// ① + ② + ③ over one file's text → the faults found
function judgeText(file, text) {
  const lines = String(text).split('\n'), out = { writes: [], reads: [], stdins: [], sites: { writes: 0, reads: 0, stdins: 0 }, pipes: 0 };
  lines.forEach((line, i) => {
    if (COMMENT.test(line)) return;
    out.pipes += (line.match(/\.pipe\(/g) || []).length;
    if (/createWriteStream\(/.test(line)) {
      out.sites.writes++;
      const v = varOf(line, 'createWriteStream');
      const held = /pipeline\([^;]*createWriteStream\(/.test(line) || /createWriteStream\(.*\.on\('error'/.test(line) || (v && heldNear(lines, i, v)) || WRITE_ROWS.some(([f, key]) => f === file && line.includes(key));
      if (!held) out.writes.push(`${file}:${i + 1} ${line.trim().slice(0, 110)}`);
    }
    if (/createReadStream\(/.test(line)) {
      out.sites.reads++;
      const v = varOf(line, 'createReadStream');
      const held = /pipeline\([^;]*createReadStream\(/.test(line) || /createReadStream\(.*\.on\('error'/.test(line)
        || /for\s+await\s*\([^)]*\bof\s+[\w$.]*createReadStream\(/.test(line)
        || (v && (heldNear(lines, i, v) || new RegExp(`for\\s+await\\s*\\([^)]*\\bof\\s+${esc(v)}\\b`).test(text) || new RegExp(`createInterface\\(\\s*\\{\\s*input:\\s*${esc(v)}\\b`).test(text)))
        || READ_ROWS.some(([f, key]) => f === file && line.includes(key));
      if (!held) out.reads.push(`${file}:${i + 1} ${line.trim().slice(0, 110)}${/createReadStream\([^;]*?\)\.pipe\(/.test(line) ? ' (piped with no listener)' : ''}`);
    }
    for (const m of line.matchAll(/(?:([\w$]+)\??\.)?stdin\??\.(write|end)\(/g)) {
      const c = m[1] || '';
      if (c === 'process') continue;   // the hub's own stdin is not a child's
      out.sites.stdins++;
      const held = new RegExp(`${c ? `${esc(c)}\\??\\.` : '(?<![\\w$.])'}stdin\\??\\.(on|once)\\('error'`).test(text) || STDIN_ROWS.some(([f, ch]) => f === file && ch === (c || 'stdin'));
      if (!held && !out.stdins.some((x) => x.startsWith(`${file} ${c || 'stdin'}:`))) out.stdins.push(`${file} ${c || 'stdin'}: ${line.trim().slice(0, 100)}`);
    }
  });
  return out;
}

const files = scopeFiles(REPO), seen = { writes: 0, reads: 0, stdins: 0 }, faults = { writes: [], reads: [], stdins: [] }, pipes = new Map();
for (const f of files) {
  const j = judgeText(f, fs.readFileSync(path.join(REPO, f), 'utf8'));
  for (const k of ['writes', 'reads', 'stdins']) { seen[k] += j.sites[k]; faults[k].push(...j[k]); }
  if (j.pipes) pipes.set(f, j.pipes);
}
console.log(`  · the hub's process: ${files.length} files — ${seen.writes} write streams, ${seen.reads} read streams, ${seen.stdins} child stdin writes, ${[...pipes.values()].reduce((a, b) => a + b, 0)} pipes`);
ok(seen.writes >= 9 && faults.writes.length === 0, `① every write stream of the hub's process holds its error from its creation (${seen.writes})`, faults.writes.join(' | '));
ok(seen.reads >= 20 && faults.reads.length === 0, `② every read stream of the hub's process holds its error from its creation — judged, or red until its row is written (${seen.reads})`, faults.reads.join(' | '));
ok(seen.stdins >= 15 && faults.stdins.length === 0, `③ every child whose stdin is written holds that stdin's error (${seen.stdins} writes)`, faults.stdins.join(' | '));
const pipeOff = [...new Set([...pipes.keys(), ...PIPE_ROWS.map(([f]) => f)])].filter((f) => (pipes.get(f) || 0) !== ((PIPE_ROWS.find(([g]) => g === f) || [])[1] || 0)).map((f) => `${f}: ${pipes.get(f) || 0} pipes, its row ${(PIPE_ROWS.find(([g]) => g === f) || [])[1] || 'none'}`);
ok(pipeOff.length === 0, `④ every pipe is judged — the count per file EXACT (${pipes.size} files): a new pipe is judged (both ends) and its row moved`, pipeOff.join(' | '));
const dead = [...OTHER_PROCESS.filter(([p]) => !fs.existsSync(path.join(REPO, p))).map(([p]) => `scope ${p}`), ...READ_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `read row ${f}`), ...WRITE_ROWS.filter(([f, key]) => !fs.existsSync(path.join(REPO, f)) || !fs.readFileSync(path.join(REPO, f), 'utf8').includes(key)).map(([f]) => `write row ${f}`), ...STDIN_ROWS.filter(([f]) => !fs.existsSync(path.join(REPO, f))).map(([f]) => `stdin row ${f}`), ...PIPE_ROWS.filter(([, , why]) => String(why).length < 12).map(([f]) => `pipe row ${f} says nothing`)];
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
// ⑥ THE CURES' OWN LEGS where they form cheaply, each judged in a CHILD so its red can die (主开发 r10041 (a): the failure of THAT pull or
// THAT read, said to whoever asked — never the hub's end): a remote pull whose local file cannot be written (EISDIR: its path a folder);
// the codex thread read whose app-server died (its stdin's write breaks: EPIPE). RED: each listener cut — the child dies on the error.
// Said, not formed here (the census holds them): the five file replies and the zip download need a whole hub's routes; the usage door's
// stdin is only ended, through a door of many parts; the picture's decoder never errors on its own; port-forward's duplex and the tunnel's
// socket fault only on a live link
const MR = mutantCopies('stream-error-legs', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stream-legs-'));
const CHILD_A = path.join(tmp, 'pull.cjs'), CHILD_B = path.join(tmp, 'thread.cjs');
fs.writeFileSync(CHILD_A, "'use strict';\n// the remote pull's leg (test-stream-error-census, 主开发 r10041 (a)): a pull whose LOCAL file cannot be written (its path a folder: EISDIR)\nconst [mod, dir] = process.argv.slice(2);\nconst { RemoteFs } = require(mod);\nconst { spawn } = require('child_process');\nconst m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false });\nm._spawn = () => spawn('sh', ['-c', 'printf abc'], { stdio: ['ignore', 'pipe', 'pipe'] });\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nm._streamCmdToFile('m1', 'cat x', dir, 1024, { what: 'the file' }).then((r) => out({ ok: true, size: r && r.size }), (e) => out({ err: String(e && e.message), status: (e && e.status) || null }));\n");
fs.writeFileSync(CHILD_B, "'use strict';\n// the codex thread read's leg (test-stream-error-census, 主开发 r10041 (a)): its app-server died — a write to its stdin breaks (EPIPE)\nconst [mod] = process.argv.slice(2);\nconst cp = require('child_process'), { EventEmitter } = require('events'), { PassThrough, Writable } = require('stream');\ncp.spawn = () => { const c = new EventEmitter(); c.stdout = new PassThrough(); c.stderr = new PassThrough(); c.pid = 4242; c.kill = () => true;\n  c.stdin = new Writable({ write(ch, enc, cb) { setImmediate(() => cb(Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }))); } }); return c; };\nconst T = require(mod);\nconst out = (v) => setImmediate(() => process.stdout.write(JSON.stringify(v) + '\\n'));\nT.readThreadViaAppServer('t1', { codexCmd: 'codex', timeoutMs: 3000 }).then(() => out({ ok: true }), (e) => out({ err: String(e && e.message), code: (e && e.code) || null }));\n");
const RFS = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8'), CTR = fs.readFileSync(path.join(REPO, 'src/codex-thread-read.js'), 'utf8');
const PULL_DEAF = MR.write('src/remote-fs.js', anchored(RFS, " ws.on('error', (e) => { wsFault = wsFault || e; });", '', 'the pull\'s writer heard'), 'pull-deaf');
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
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
