#!/usr/bin/env node
// test-planted-pid-census — 主开发 r11210 (2): THE CLASS HELD CLOSED. No suite hands the product a STAND-IN CHILD OR PTY — an object
// with a kill, unref, onData, onExit, resize, stdout, stdin or stdio member, or what a spawn stand-in hands back — whose process number
// is a numeric literal: the number comes from scripts/lib/no-process.mjs (noProcessPid: past the kernel's limit, held by no process).
// The release's test-vault-run-seal planted 99001 and 99013 there, and the vault door's group kill at every run's end sent a REAL
// SIGKILL to those two process groups at every fast run (on the kit, on the hosted runner, on the owner's machine at a cut's step A).
// A line that keeps a literal ON PURPOSE says why, on the line: «planted-pid: <why>».
// NO HANDLE (never named): an options object whose kill is an INJECTED one (`kill: (pid, …) =>` or `kill: () =>`, a stand-in for
// process.kill itself, with no other handle member); a number judged over a stand-in /proc table (the line names its procRoot); a
// number in an ANSWER's place (`resolve({ pid … })`, `settle({ pid … })`, `onReattach({ pid … })`: what a daemon says back).
// READ: every scripts/test-*.mjs, line by line, its strings and its line comment stripped first (a planted text inside a string is no
// handle). NOT SEEN (said): a handle spread over several lines; a number held in a variable before the handle takes it; a handle with
// no member on its line (`{ pid: 1 }` handed to a shim); a handle built in a lib module (scripts/lib/*.mjs is not read).
// CONTROLS: planted lines the rule must name (a fake child by assignment, a pty duck, a spawn stand-in's handle, a pipe session's
// handle, a child by Object.assign) and must not (the helper's number, a marked line, a literal inside a string, an injected kill, a
// stand-in /proc table, an answer, a callback fact beside a call).
import './scratch.mjs';   // §113's order: the first import after node's own (it has none)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const { ok, report } = checker();
const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const MARK = ['planted', 'pid:'].join('-');   // built in pieces: this file's own words are no marker

/** a line with its string literals and its line comment taken out (a planted text inside a string is no handle) */
function stripped(line) {
  let out = '', q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '\\') { i++; continue; } if (ch === q) q = null; continue; }
    if (ch === '\'' || ch === '"' || ch === '`') { q = ch; out += ' '; continue; }
    if (ch === '/' && line[i + 1] === '/') break;
    out += ch;
  }
  return out;
}
const PID_LITERAL = /(?:\.pid\s*=\s*|\bpid\s*:\s*)\d/g;
const ANSWER = /(?:resolve|settle|Reattach)\s*\(\s*\{\s*$/;   // the literal stands first in an answer's object
const MEMBER = /(?:[{,]\s*(?:async\s+)?)(?:unref|onData|onExit|resize|stdout|stdin|stdio|kill)\s*(?:\(|:)|\.(?:unref|kill|stdout|stdin|onData|onExit)\s*=(?!=)/;
const NON_KILL_MEMBER = /(?:[{,]\s*(?:async\s+)?)(?:unref|onData|onExit|resize|stdout|stdin|stdio)\s*(?:\(|:)|\.(?:unref|stdout|stdin|onData|onExit)\s*=(?!=)/;
const INJECTED_KILL = /\bkill\s*:\s*(?:async\s*)?\(\s*(?:pid\b|\))/;
/** the rule, on one line's raw text → true = a stand-in handle with a literal process number */
function namesLine(raw) {
  if (raw.includes(MARK)) return false;
  const l = stripped(raw);
  if (l.includes('procRoot')) return false;   // a stand-in /proc table's own numbers
  const lits = [...l.matchAll(PID_LITERAL)].filter((m) => !ANSWER.test(l.slice(0, m.index)));
  if (!lits.length || !MEMBER.test(l)) return false;
  if (INJECTED_KILL.test(l) && !NON_KILL_MEMBER.test(l)) return false;
  return true;
}

console.log('① every stand-in child or pty a suite hands the product takes its process number from the helper');
{
  const named = [];
  let files = 0, lines = 0;
  for (const f of fs.readdirSync(SCRIPTS).filter((n) => /^test-.*\.mjs$/.test(n)).sort()) {
    files++;
    const text = fs.readFileSync(path.join(SCRIPTS, f), 'utf8').split('\n');
    lines += text.length;
    text.forEach((raw, i) => { if (namesLine(raw)) named.push(`${f}:${i + 1}`); });
  }
  ok(files > 100 && named.length === 0,
    `r11210 (2): ${files} suites read (${lines} lines) — ${named.length ? `NAMED, a stand-in handle with a literal process number (take it from scripts/lib/no-process.mjs, or say why on the line): ${named.join(', ')}` : 'no stand-in child or pty hands the product a literal process number'}`, named);
}

console.log('② the rule\'s own controls (planted lines, never written to any file)');
{
  const must = {
    'a fake child by assignment': "const c = new EventEmitter(); c.pid = 99001; c.stdout = new EventEmitter(); c.kill = () => { };",
    'a pty duck': "const duck = { pid: 4242, onData() { }, onExit(cb) { }, write() { }, resize() { }, kill() { } };",
    'a spawn stand-in\'s handle': "spawnImpl: () => { const c = new EventEmitter(); c.pid = 7; c.unref = () => { }; return c; },",
    'a pipe session\'s handle': "openPipeSession: async () => ({ pid: 4343, write() { }, kill() { } }),",
    'a child by Object.assign': "kid = Object.assign(new EventEmitter(), { pid: 4344, unref() { }, stdio: [], kill() { } });",
  };
  const mustNot = {
    'the helper\'s number': "const c = new EventEmitter(); c.pid = noProcessPid(1); c.kill = () => { };",
    'a marked line': "const duck = { pid: 0, onData() { }, kill() { } };   // " + MARK + " 0 is the handle's «no process»; never signalled",
    'a literal inside a string': "const SRC = 'const c = {}; c.pid = 99001; c.kill = () => {};';",
    'an injected kill': "HB.endHub({ pid: 7201, starttime: 1000, root: R, kill: (pid, s) => sigs.push(s) });",
    'a stand-in /proc table': "HB.endByIdentity([{ pid: 6001, starttime: 1000 }], { procRoot: FAKE2, kill: () => { } });",
    'an answer': "const h = { ready: Promise.resolve({ pid: 4242, existing: false }), write() { }, kill() { } };",
    'a callback fact beside a call': "o.onReattach({ pid: 4242, since: 7 }); o.onData(Buffer.from('x'));",
  };
  const missed = Object.entries(must).filter(([, l]) => !namesLine(l)).map(([k]) => k);
  const wrong = Object.entries(mustNot).filter(([, l]) => namesLine(l)).map(([k]) => k);
  ok(missed.length === 0, `CONTROL: the rule names each planted handle with a literal (${Object.keys(must).join('; ')})${missed.length ? ' — MISSED: ' + missed.join(', ') : ''}`, missed);
  ok(wrong.length === 0, `CONTROL: the rule names none of what is no planted handle (${Object.keys(mustNot).join('; ')})${wrong.length ? ' — WRONGLY NAMED: ' + wrong.join(', ') : ''}`, wrong);
}

report();
