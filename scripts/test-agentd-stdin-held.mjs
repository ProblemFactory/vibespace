#!/usr/bin/env node
// test-agentd-stdin-held — A CHILD's STDIN NEVER ENDS THE DEVICE AGENT (主开发 r10041 line 8, r12140; lane bl-scratch). The device agent
// (src/agentd/agentd.js) and its attach bridge (src/agentd/attach-cli.js) hand bytes to a child's stdin; a child that ends without
// reading them breaks the pipe, and Node says so as an 'error' on that stream — unheard, it ended the whole process (neither holds
// a handler for an uncaught error). NEVER A BLANKET SILENCE: the pipe's own codes say nothing (the child's exit answers its call);
// any other error is ONE line in the process's own log, by its code and road (never the command, a path or the message), said
// again only after a while. FAST, PURE + real child processes + source text:
//   §1 THE VERDICT (src/agentd/stdin-held.js), a stand-in log and clock: EPIPE, ECONNRESET, EOF say nothing; another code is one
//      line naming its road and code and nothing of the message; the same road and code again inside the window is held, after
//      it said again; another road its own line; a code not of a code's shape said «no code». REDS (copies of the module): a
//      blanket silence (the other code says nothing); no window (said at every error).
//   §2 REAL PROCESSES: a node process holds a child's stdin and hands a megabyte to a program that ends at once without reading
//      it — the process lives on, answers by the child's exit, and its log holds no line; one write more after the pipe is torn
//      down raises no stream error (no line; its own callback alone says a stream code, printed: r12176 (2)), the megabyte handed
//      by end (the run roads) and by write (the attach road); RED (the same process without
//      the hold): it dies of the broken pipe.
//   §3 THE CENSUS of every write or end into a child's stdin in src/agentd/: each file's count at or under its row, the agent's
//      own and the bridge's held by STDIN.hold (one hold a site), the others by a listener of their own (named); a file with no
//      row, or a count above its row, is red. REDS (planted): a new unheld end in a copy of agentd.js; a new file with a write.
//   §4 THE WIRING: the agent holds the shell probe, the run-cmd and the run-stream children BEFORE their bytes; the bridge holds
//      its transport before its first frame; the holder is made before the boot's first probe.
// IT READS THE SOURCE (src/agentd/*.js and the module itself), NEVER THE BUILT BUNDLE (主开发 r12205 (2)); the census over every file the
// device bundle carries rides scripts/test-architecture.mjs §107, which builds that bundle and reads its inputs from the build's metafile.
// Run: node scripts/test-agentd-stdin-held.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const MC = mutantCopies('agentd-stdin-held', REPO);
const SH_REL = 'src/agentd/stdin-held.js', SH_SRC = fs.readFileSync(path.join(REPO, SH_REL), 'utf8');
const SH = require(path.join(REPO, SH_REL));
const readRel = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

console.log('§1 the verdict: a broken pipe says nothing, any other error one line by its code and road, said again only after a while');
{
  const run = (mod) => {
    const lines = []; let t = 1_000_000;
    const H = mod.createStdinHold({ log: (l) => lines.push(l), now: () => t, againMs: 60_000 });
    const err = (code) => Object.assign(new Error(`write ${code} /home/u/secret.txt — rm -rf ./x`), code === undefined ? {} : { code });
    const out = {
      pipes: ['EPIPE', 'ECONNRESET', 'EOF'].map((c) => H.heard('run-cmd', err(c))),
      first: H.heard('run-cmd', err('EIO')), again: H.heard('run-cmd', err('EIO')),
    };
    t += 61_000; out.later = H.heard('run-cmd', err('EIO'));
    out.other = H.heard('run-stream', err('EIO')); out.odd = H.heard('shell-probe', err('a b')); out.none = H.heard('attach-transport', err(undefined));
    return { out, lines };
  };
  const live = run(SH);
  const BLANKET = MC.load(SH_REL, anchored(SH_SRC, "    if (PIPE_CODES.includes(code)) return 'pipe';\n", "    return 'pipe';\n", 'a blanket silence'), 'blanket');
  const NOWIN = MC.load(SH_REL, anchored(SH_SRC, '    if (last != null && t - last < againMs) return \'held\';\n', '', 'no window'), 'no-window');
  const blanket = run(BLANKET), nowin = run(NOWIN);
  const o = live.out, L = live.lines;
  ok(o.pipes.every((x) => x === 'pipe') && o.first === 'said' && o.again === 'held' && o.later === 'said' && o.other === 'said' && o.odd === 'said' && o.none === 'said'
    && L.length === 5 && /the run-cmd road \(EIO\)/.test(L[0]) && /the run-stream road \(EIO\)/.test(L[2]) && /\(no code\)/.test(L[3]) && /\(no code\)/.test(L[4])
    && L.every((l) => !/secret|rm -rf|\/home/.test(l))
    && blanket.lines.length === 0 && nowin.lines.length === 6,
    `the pipe's own codes (EPIPE, ECONNRESET, EOF) say nothing; another code one line by road and code («${L[0]}»), nothing of the message (no path, no command); the same again inside the window held, after it said again; another road its own line; a code not of a code's shape «no code» — RED (a blanket silence, a copy): ${blanket.lines.length} lines; RED (no window, a copy): ${nowin.lines.length} lines where the tip says ${L.length}`,
    { live, blanket: blanket.lines.length, nowin: nowin.lines.length });
}

console.log('§2 real processes: a child that ends without reading its stdin never ends the process that handed it');
{
  const d = scratchDir('agentd-stdin-held');
  const script = path.join(d, 'hand.cjs');
  fs.writeFileSync(script, [
    "'use strict';",
    "const { spawn } = require('child_process');",
    `const { createStdinHold } = require(${JSON.stringify(path.join(REPO, SH_REL))});`,
    "const held = process.argv[2] === 'held', frames = process.argv[3] === 'frames', lines = [];",   // frames: handed by write (the attach road), else by end (the run roads)
    "const S = createStdinHold({ log: (l) => lines.push(l) });",
    "const child = spawn('/bin/sh', ['-c', 'exit 0'], { stdio: ['pipe', 'ignore', 'ignore'] });",
    "if (held) S.hold(child, 'run-cmd');",
    "child.on('close', (code) => { setTimeout(() => { child.stdin.write('x', (e) => { setTimeout(() => { process.stdout.write(`alive ${code} ${lines.length} ${(e && e.code) || 'no error'}\\n`); process.exit(0); }, 50); }); }, 200); });",   // r12176 (2): one write more after the pipe is torn down
    "try { const mb = Buffer.alloc(1024 * 1024, 120); if (frames) child.stdin.write(mb); else child.stdin.end(mb); } catch { }",
  ].join('\n') + '\n');
  const go = (mode, how = 'ends') => { const r = cp.spawnSync(process.execPath, [script, mode, how], { encoding: 'utf8', timeout: 20000 }); return { status: r.status, out: String(r.stdout || '').trim(), err: String(r.stderr || '').slice(0, 300) }; };
  const live = go('held'), liveF = go('held', 'frames'), red = go('bare');
  // r12176 (2): what the one write more says is its callback's alone — no 'error' on the stream (a line in the log would show one), the
  // process alive; the code each road's callback gets is printed (a stream ENDED first: the run roads; a stream written only: the attach road)
  const after = (o) => (/^alive 0 0 (ERR_STREAM_DESTROYED|ERR_STREAM_WRITE_AFTER_END)$/.exec(o.out) || [])[1] || null;
  ok(live.status === 0 && liveF.status === 0 && !!after(live) && !!after(liveF) && red.status !== 0 && /EPIPE/.test(red.err),
    `a megabyte handed to a program that ends at once without reading it: held, the process lives on and answers by the child's exit («${live.out}» ended first as the run roads, «${liveF.out}» written only as the attach road; no line in its log); ONE WRITE MORE after the pipe is torn down (主开发 r12176 (2): the attach road writes frames for as long as it lives) raises no stream error — no line, its own callback alone says ${after(live)} (ended first) / ${after(liveF)} (written only) — RED (the same process without the hold): it dies of the broken pipe (exit ${red.status}, «${(red.err.match(/Error: [^\n]*/) || [''])[0]}»)`,
    { live, liveF, red });
}

console.log('§3 the census: every write or end into a child\'s stdin in src/agentd/, each file at or under its row, each held');
{
  // the rows: a file's lines that write or end a child's stdin, and how they are held — by STDIN.hold (one hold a site), or by a listener
  // of the file's own (counted, at least one)
  const ROWS = {
    'src/agentd/agentd.js': { sites: 3, by: 'hold' },        // the shell probe, run-cmd, run-stream (r10041 line 8)
    'src/agentd/attach-cli.js': { sites: 1, by: 'hold' },    // the ssh transport's frames (r10041 line 8)
    'src/agentd/client.js': { sites: 1, by: 'own' },         // the hub's ssh transport: its own listener (2.241.1)
    'src/agentd/stream-mac.js': { sites: 2, by: 'own' },     // the encoder's control lines and its quit
    'src/agentd/stream-screen.js': { sites: 1, by: 'own' },  // the encoder's frames
    'src/agentd/stream-window-source.js': { sites: 2, by: 'own' },   // the encoder's frames and its end
  };
  const WRITE = /\.stdin\??\.(?:write|end)\(/g, HOLD = /\bSTDIN\.hold\(/g, OWN = /\.stdin\??\.on\('error'/g;
  const census = (texts) => {
    const out = [];
    for (const [f, t] of texts) {
      const lines = t.split('\n').filter((l) => !/^\s*(?:\/\/|\*)/.test(l)), code = lines.join('\n');
      const n = lines.filter((l) => new RegExp(WRITE.source).test(l)).length; if (!n) continue;   // a SITE is a line (a road's line may end its stdin in two branches)
      const row = ROWS[f], holds = (code.match(HOLD) || []).length, own = (code.match(OWN) || []).length;
      if (!row) { out.push(`${f}: ${n} write(s) into a child's stdin and no row`); continue; }
      if (n > row.sites) out.push(`${f}: ${n} write(s) above its row's ${row.sites}`);
      if (row.by === 'hold' && holds < n) out.push(`${f}: ${n} write(s), ${holds} held by STDIN.hold`);
      if (row.by === 'own' && own < 1) out.push(`${f}: its own listener gone`);
    }
    return out;
  };
  const dir = path.join(REPO, 'src/agentd');
  const files = fs.readdirSync(dir).filter((x) => x.endsWith('.js')).map((x) => `src/agentd/${x}`);
  const texts = files.map((f) => [f, readRel(f)]);
  const found = census(texts);
  const AG = readRel('src/agentd/agentd.js');
  const planted = census(texts.map(([f, t]) => (f === 'src/agentd/agentd.js' ? [f, `${t}\nfunction vsPlanted(child) { child.stdin.end('x'); }\n`] : [f, t])));
  const newFile = census([...texts, ['src/agentd/vs-planted.js', "module.exports = (c) => c.stdin.write('x');\n"]]);
  ok(found.length === 0 && planted.length === 2 && newFile.length === 1 && AG.split('STDIN.hold(').length - 1 === 3,
    `${files.length} files of src/agentd/ read: every write or end into a child's stdin at or under its row and held (the agent's three and the bridge's one by STDIN.hold, the streaming encoders' and the hub client's by their own listeners) — RED (planted): a new unheld end in agentd.js (${planted.join(' · ')}); a new file with a write (${newFile.join(' · ')})`,
    { found, planted, newFile });
}

console.log('§4 the wiring: each road held before its bytes; the holder made before the boot\'s first probe');
{
  const AG = readRel('src/agentd/agentd.js'), AT = readRel('src/agentd/attach-cli.js');
  const at = (t, s) => t.indexOf(s);
  const made = at(AG, "const STDIN = require('./stdin-held.js').createStdinHold({ log });"), boot = at(AG, '  posixShells(); amIElevated();');
  const probe = /if \(child\.stdin\) \{ STDIN\.hold\(child, 'shell-probe'\); child\.stdin\.end\(\); \}/.test(AG);
  const cmd = /STDIN\.hold\(child, 'run-cmd'\);[^\n]*\n\s*if \(msg\.stdin64\) \{ try \{ child\.stdin\.end\(/.test(AG);
  const stream = /STDIN\.hold\(child, 'run-stream'\);[^\n]*\n\s*if \(msg\.stdin64\) \{ try \{ child\.stdin\.end\(/.test(AG);
  const bridge = at(AT, "STDIN.hold(child, 'attach-transport');"), frames = at(AT, 'write: (d) => { try { return child.stdin.write(d); }'), bmade = at(AT, "const STDIN = require('./stdin-held.js').createStdinHold({ log });");
  // 主开发 r12205 (2): what makes the holder's line safe at load — the agent's log is a function DECLARATION at the file's top level (hoisted: a
  // real function when the holder is made), never a const or let that the line above its own would read before it stands
  const logDecl = /^function log\(/m.test(AG) && !/^(?:const|let|var) log\b/m.test(AG), blog = at(AT, 'const log = ');
  ok(made > 0 && boot > made && probe && cmd && stream && bmade > 0 && bridge > bmade && frames > bridge && logDecl && blog >= 0 && blog < bmade,
    'the agent holds its shell probe, its run-cmd and its run-stream children BEFORE their bytes (the holder made at the top, before the boot\'s first probe; its log a function declaration at the file\'s top level); the bridge holds its transport before its first frame (its log stands above its holder)',
    { made, boot, probe, cmd, stream, bmade, bridge, frames, logDecl, blog });
}

report();
