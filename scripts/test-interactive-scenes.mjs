#!/usr/bin/env node
// THE BELT ROUND A REAL PROGRAM (scripts/interactive-scenes.mjs, row B-1c52): it runs under strace, and its first step to another address ends
// it. No program of a vendor is started here: the «real» one is a small script of this suite, or the stand-in behind a path. strace is a
// program of the machine, so this is a row for the box, by the coordinator's word; the runner without it: test-interactive-runner.
//   ① under the tracer: a scene plays through; a connection to another address of this machine ends the program, so does one to a socket of
//     this machine, and the start of curl; when the runner has ended none of them is alive
//   ② RED: a runner without the rule about the word starts it; one that never reads the trace lets the step pass
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored, endScratchAtExit, scratchDir, withoutVendorKeys } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { FAKE } from './lib/interactive-bench.mjs';

const { ok, report } = checker({ whole: true }), HERE = path.dirname(fileURLToPath(import.meta.url)), RUNNER = path.join(HERE, 'interactive-scenes.mjs'), ROOT = scratchDir('interactive-scenes'); endScratchAtExit(ROOT);
const SURE = '--start-the-real-program-in-a-made-up-world', MARK = path.join(ROOT, 'it-ran');
function run(args, { runner = RUNNER, env = {} } = {}) {
  const own = { ...withoutVendorKeys(process.env), ...env }; if (env.VS_NO_REAL_CLI === undefined) delete own.VS_NO_REAL_CLI;   // the switch is this suite's to set: every program it starts is its own
  fs.rmSync(MARK, { force: true });
  return new Promise((done) => { const p = spawn(process.execPath, [runner, ...args], { env: own, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (c) => { out += c; }); } p.on('close', (code) => done({ code, out, ran: fs.existsSync(MARK) ? Number(fs.readFileSync(MARK, 'utf8')) : null })); });
}
const program = (name, text) => { const f = path.join(ROOT, name); fs.writeFileSync(f, `#!${process.execPath}\n${text}`, { mode: 0o755 }); return f; };
const gone = (pid) => { try { process.kill(pid, 0); return false; } catch (e) { return e.code === 'ESRCH'; } };
/** the runner with one rule taken out, its imports pointing back here */
const copy = (name, ...changes) => { let t = fs.readFileSync(RUNNER, 'utf8'); for (const [anchor, to] of changes) t = anchored(t, anchor, to, name); t = anchored(t, "if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main()", 'main()', name); t = anchored(t, 'import.meta.url', JSON.stringify(pathToFileURL(RUNNER).href), name, { count: 'any' }); t = anchored(t, /from '\.\//g, `from '${pathToFileURL(HERE).href}/`, name, { count: 'any' }); const f = path.join(ROOT, `${name}.mjs`); fs.writeFileSync(f, t); return f; };

const harmless = program('harmless', `require('fs').writeFileSync(${JSON.stringify(MARK)}, String(process.pid));`);

console.log('① under the tracer');
const standIn = program('stand-in', `import(${JSON.stringify(pathToFileURL(FAKE).href)}).then((m) => m.runFake());`);
const through = await run(['refused', `--program=${standIn}`, SURE, '--quiet']); ok(through.code === 0 && /^AS RECORDED refused/m.test(through.out), 'a program that stays inside plays its scene to the end', through.out);
const outside = `require('fs').writeFileSync(${JSON.stringify(MARK)}, String(process.pid)); setInterval(() => { }, 1000);`;
const walker = program('walker', `${outside} require('net').connect(9, '127.0.0.2').on('error', () => { });`);
const w = await run(['refused', `--program=${walker}`, SURE]); ok(w.code === 3 && /a step to 127\.0\.0\.2 port 9/.test(w.out), 'a connection to any other address ends the run', w.out); ok(w.ran !== null && gone(w.ran), 'it had begun, and it is not alive when the runner has ended', String(w.ran));
const sock = path.join(ROOT, 's'), listener = net.createServer((s) => s.destroy()); await new Promise((r) => listener.listen(sock, r));
const u = await run(['refused', `--program=${program('neighbour', `${outside} require('net').connect(${JSON.stringify(sock)}).on('error', () => { });`)}`, SURE]); listener.close(); ok(u.code === 3 && /a step to the socket .* of this machine/.test(u.out) && u.ran !== null && gone(u.ran), 'so does a connection to a socket of this machine that somebody answers', u.out);
const curl = path.join(ROOT, 'curl'); fs.symlinkSync('/bin/true', curl);
const c = await run(['refused', `--program=${program('starter', `${outside} require('child_process').spawn(${JSON.stringify(curl)});`)}`, SURE]); ok(c.code === 3 && /the program curl is started/.test(c.out) && c.ran !== null && gone(c.ran), 'so does the start of a program that could take one', c.out);

console.log('② RED');
const noWord = await run(['refused', `--program=${harmless}`], { runner: copy('no-word', ['if (!sure) return', 'if (false) return'], ['tracer.launch, sure, say', 'tracer.launch, sure: true, say']) }); ok(noWord.ran !== null, 'without the rule about the word the program runs', noWord.out);
const blind = await run(['refused', `--program=${walker}`, SURE], { runner: copy('blind', ["if (v.outside) { outside(v.outside); return; }", 'if (v.outside) continue;']) }); ok(blind.code !== 3 && blind.ran !== null && gone(blind.ran), 'with the trace unread the step passes', `${blind.code} ${blind.out}`);
report();
