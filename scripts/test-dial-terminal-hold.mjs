#!/usr/bin/env node
// test-dial-terminal-hold — row B-fb3d (主开发 r15048, lane bl-paired-term): A TERMINAL ON A PAIRED MACHINE OUTLIVES ITS LINK, AND ITS
// START LINE RUNS ONCE. A hub update, a network blip or the agent's own update used to end its program and send the start line again —
// another conversation, another fork, a typed prompt billed again. The parts, each through the product's own code:
//   ① THE HOLDER's TEXTS (src/spawn/dial-hold.js START / AGAIN / STOP / FIND / INNER), run by this machine's own sh with a stand-in for
//      the holder program (a node script reached by the product's own look on the PATH; it logs how it was called). Only four things of
//      the text are swapped, each once: the socket's folder (into this suite's own), the nap between two looks, and, so that «no holder
//      program here» is true on every machine, the fixed folders looked in after the PATH (the look itself: scripts/test-dtach-fact.mjs)
//      and Homebrew's own folders (one in the scene's home).
//        · one start; a client that ends while the program lives answers 76; the way back attaches; a start SENT TWICE meets the mark
//        · no process that lives as long as the program names its line. RED: the line handed on as an argument
//        · the program over: 75, its own word; the way back says so and starts nothing. RED: a copy without the mark's lock runs the line again
//        · no holder program: the line runs once, as before the update, marked; the way back says it ended
//        · …and the window SAYS SO before that line, once, with the command for that system to copy, and runs no package manager (主开发 r15441 3 b).
//          RED: not said; a root shell told of a manager that refuses root. Its end asked for while it looks: nothing is started. RED: looked first
//        · a mark taken away, or an end asked for, before the program's first line: the start line does not run. RED: each look cut
//        · the end asked for: proven by birth, a hangup, then a stop, then by force; a pid whose birth differs is never signalled (RED:
//          the copy whose proof answers yes to all); one with no birth is said and left; one a Resume could find and reach is kept where
//          asked so
//        · the holder of a conversation found by its id, and by the CLI's own lock file where that names another (RED: a lock an earlier
//          process of that number left, believed); unreachable (its socket gone, or its holder: RED), unread and unnamed ones are said as that
//        · what the machine's snapshot tells its cards of those marks (主开发 r16717, src/discovery-facts.js heldProgramsOf) is what that look finds living.
//          RED: its holder not asked, its birth not read. A mark that is a pipe is never waited on
//        · an agent started again with another PATH finds the holder program where the mark says it is. RED: that not read
//        · the mark holds no command
//        · WHY A WINDOW IS OVER (主开发 r16484): each sentence that ends one has its own exit number, over every run of ①. RED: one under another's
//        · A CLIENT LEFT BEHIND (主开发 r15737): the window's client writes its own pid and birth, its shell's and its agent's into the mark; the next
//          way back ends one whose agent, or whose shell, is proven gone, each signal behind its birth. RED: the look cut. One a living agent still
//          holds is left (RED: ended), a number that is another process's now is never signalled, one that cannot be judged is left and said by a
//          code. With no holder program the program itself is what was left: ended, and the window says why. RED: said while it goes on
//        · where that could not be judged, or it lives beside its agent, the window says it may still run and the record stays (RED: said as ended), for
//          a stop asked with no window open too (RED: taken); after another boot, or once no process has its number, a Mac's too (RED), it is over.
//          A Mac's program whose shell went is waited for while it closes down (RED: not), one beside its shell is not (RED: is), and neither is signalled (RED: is).
//          A stop reads the state again after that look (RED: not), and says what it could not judge (RED: silent). An agent gone before its shell
//          began is recorded with no birth (RED: with its adopter's). The program has its Ctrl+C (RED: dead there)
//        · THE AGENT'S OWN READER OF THE MARK (主开发 r17919, src/claude-lock-rule.js markRoot): a window that came back finds its program by what these texts wrote, in both forms of
//          a birth. RED: the texts writing it in another order. What is not there yet is «not yet»; another boot, birth or number is over; the name passes the holder's own rule first (RED: not)
//        · the start's sweep keeps an old mark whose program lives with no holder. RED: swept
//   ② THE ATTACH (src/agentd/attach-cli.js, a real child) over THE REAL BRIDGE (src/dial-session-bridge.js) and a stand-in machine: what
//      it may send (the start, or only the way back) and the code it ends with. RED: a copy that always sends the start; one that takes any
//      end for the window's; one that reads the hub's refusal by its word; a bridge copy that takes a dead link for the program's exit; one
//      that names no wait; one that ends the window when the machine could not attach just now, or when this hub could not read its own
//      key; one that says the hub is not answering when it is (its port shut, or somebody else's); one that
//      waits for the holder's word for ever; one that opens for a window already gone; one that never asks for its taken port again. THE ONE
//      WORD (主开发 r15109 / r15117): the REAL client answers a way back `existing` at the holder's own word, and sends it
//      without the conversation's id (RED: sent); one terminal's life through the holder's texts, that client and the bridge: opened anew it tells a new program, met again it is
//      `existing`, its holder gone it ends by name — never `existing`, nothing opened (RED: the client that answers at the pid)
//   ③ THE WRAPPER (data/bin/pty-wrapper.js, a real child over a stand-in pty and a clock that jumps): waits never counted, the ladder, the
//      word it hands the next attach. RED: the waits counted; a lost link read as «nothing was sent»; no word at all; an attach's age alone
//   What this hub does about a program no window can reach (④), the ladder of a Resume (⑤) and Terminate (⑥): scripts/test-dial-terminal-owed.mjs,
//   cut from here for a fast row's ten seconds (主开发 r15333), over the one setup scripts/dial-terminal-hold-world.mjs.
// FAST, in-process + node children: every file in this suite's own folder; the held stand-ins end by a file it writes (each bounded); this
// suite signals one child of its own (a shell the link took); the product's STOP signals only what this suite started.
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { anchored, deadPort } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { require, REPO, read, sleep, waitFor, HOLD, DialSessionBridge, REFUSALS, Mux, PROTO_VERSION, M, ROOT, J, TOKEN, OVER, err, machine, knockOn } from './dial-terminal-hold-world.mjs';

const { ok, report } = checker();
const PI = require(path.join(REPO, 'src/proc-identity.js')), DF = require(path.join(REPO, 'src/discovery-facts.js'));
if (!PI.hasProc()) { console.log('SKIP (by name): this machine has no /proc — the stand-ins are read there'); process.exit(0); }
const lines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const alivePid = (pid) => { try { const s = fs.readFileSync(`/proc/${Number(pid)}/stat`, 'latin1'); return s.slice(s.lastIndexOf(')') + 2)[0] !== 'Z'; } catch { return false; } };

// ── ① THE HOLDER's TEXTS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const SOCKS = path.join(ROOT, 's'), BIN = path.join(ROOT, 'bin'), TOOLS = path.join(ROOT, 'tools');
for (const d of [SOCKS, BIN, TOOLS]) fs.mkdirSync(d, { recursive: true });
// the stand-in holder: `-c <socket> -E -z -r winch <program…>` starts a detached master (its own session) that holds the program and serves
// the socket, then stays as its client; `-a <socket> …` is a client alone; `-A` = the forbidden form (attach, else start), used by a red
// copy only. A client ends when the socket does (0), or when a file `drop-<name>` tells it to (1): the client lost, the program alive.
// `argv` keeps its whole argument list — the master's is the same — and `calls` how it was asked
fs.writeFileSync(path.join(BIN, 'master.cjs'), `
const fs = require('fs'), net = require('net'), path = require('path'), { spawn } = require('child_process');
const [sock, ...cmd] = process.argv.slice(2), D = process.env.VS_HOLD_DIR;
fs.appendFileSync(path.join(D, 'masters'), process.pid + '\\n');
net.createServer((c) => { c.on('error', () => { }); c.resume(); }).listen(sock, () => {
  const p = spawn(cmd[0], cmd.slice(1), { stdio: 'ignore' });
  p.on('exit', () => { try { fs.unlinkSync(sock); } catch { } process.exit(0); });
});
setTimeout(() => process.exit(0), 30000);
`);
const HOLDER = path.join(BIN, 'dtach');
fs.writeFileSync(HOLDER, `#!${process.execPath}
const fs = require('fs'), net = require('net'), path = require('path'), { spawn } = require('child_process');
const [mode, sock, ...rest] = process.argv.slice(2), D = process.env.VS_HOLD_DIR, name = path.basename(sock), at = rest.indexOf('winch') + 1;
fs.appendFileSync(path.join(D, 'calls'), name + ' ' + mode + ' ' + rest.slice(0, at).join(' ') + '\\n');
fs.appendFileSync(path.join(D, 'argv'), JSON.stringify([name, ...rest]) + '\\n');
const cmd = rest.slice(at);
const start = () => spawn(process.execPath, [path.join(__dirname, 'master.cjs'), sock, ...cmd], { detached: true, stdio: 'ignore' }).unref();
const attach = (tries, none) => {
  const c = net.connect(sock); let on = false;
  c.on('connect', () => { on = true; fs.appendFileSync(path.join(D, 'attached'), name + '\\n'); setInterval(() => { if (fs.existsSync(path.join(D, 'drop-' + name))) process.exit(1); }, 10); });
  c.on('error', () => { if (on) return; if (tries > 0) setTimeout(() => attach(tries - 1, none), 10); else none(); });
  c.on('close', () => { if (on) process.exit(0); });
};
if (mode === '-c') { start(); attach(500, () => process.exit(1)); }
else if (mode === '-A') attach(0, () => { start(); attach(500, () => process.exit(1)); });
else attach(0, () => process.exit(1));
`, { mode: 0o755 });
// a PATH with no holder program: this machine's own tools, by name
for (const t of ['sh', 'cat', 'cp', 'cut', 'sed', 'ps', 'find', 'mkdir', 'mv', 'rm', 'sleep', 'grep', 'id', 'env', 'printf', 'tr']) {
  const at = (process.env.PATH || '/usr/bin:/bin').split(':').map((d) => path.join(d, t)).find((f) => fs.existsSync(f));
  if (at) try { fs.symlinkSync(at, path.join(TOOLS, t)); } catch { }
}
const own = (text, name) => [['K="/tmp/vs-$S"', `K="${SOCKS}/$S"`, 'the socket folder'], ['if sleep 0.2 2>/dev/null', 'if sleep 0.02 2>/dev/null', 'the nap'],
  [/ \/opt\/homebrew\/bin\/dtach [^;]*;/, ';', 'the fixed folders'],
  ...(name === 'START' ? [[/ \/opt\/homebrew\/bin\/brew [^;]*;/, ' "$HOME/homebrew/bin/brew";', 'Homebrew\'s own folders']] : [])].reduce((t, [a, b, what]) => anchored(t, a, b, `${name}: ${what}`), text);
const T = Object.fromEntries(['START', 'AGAIN', 'STOP', 'FIND'].map((k) => [k, own(HOLD._texts[k], k)]));
const INNER = HOLD._texts.INNER, LAUNCH = HOLD._texts.LAUNCH;
// how every run ended and what it said (`n`: its own number). A leg's `code` is the class of that number, what the bridge tells an attach: over (75), over with
// the program living or not proven gone (77), else the number itself; that a number stands with its own sentence is one leg over all of them
const ENDS = [], classOf = (n) => { const o = HOLD.overOf(n); return o ? (o.ended ? OVER : HOLD.EXIT_NO_ROAD) : n; };

/** one person's home on the stand-in machine */
const home = (name) => {
  const H = path.join(ROOT, 'h-' + name); fs.mkdirSync(H, { recursive: true });
  const w = {
    H, mark: (sid, f = '') => path.join(H, '.vibespace/hold', sid, f), ran: (sid) => lines(path.join(H, 'ran-' + sid)), file: (f) => path.join(H, f),
    /** the start line of a conversation: it notes its own pid, then runs until told to stop (bounded) */
    line: (sid, pre = '') => `${pre}echo $$ >> "$HOME/ran-${sid}"; n=0; while [ ! -f "$HOME/stop-${sid}" ] && [ ! -f "${ROOT}/stop-all" ] && [ $n -lt 700 ]; do sleep 0.02; n=$((n+1)); done`,
    calls: (sid) => lines(path.join(H, 'calls')).filter((l) => l.startsWith(sid + ' ')), attached: (sid) => lines(path.join(H, 'attached')).filter((l) => l === sid).length,
    argv: (sid) => lines(path.join(H, 'argv')).filter((l) => JSON.parse(l)[0] === sid),
    put: (f, t = '') => fs.writeFileSync(path.join(H, f), t), gone: (f) => { try { fs.unlinkSync(path.join(H, f)); } catch { } },
    run: (text, args, { bare = false, env = {} } = {}) => {
      const ch = spawn('sh', ['-c', text, 'sh', ...args], { cwd: H, env: { HOME: H, VS_HOLD_DIR: H, PATH: bare ? TOOLS : `${BIN}:${process.env.PATH}`, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { out += d; });
      const r = { ch, get out() { return out; } };
      r.end = new Promise((res) => ch.on('close', (n) => { r.code = classOf(n); const e = { code: r.code, n, out }; ENDS.push(e); res(e); }));
      return r;
    },
    start: (sid, conv = '', o = {}) => w.run(LAUNCH, [(o.texts || T).START, sid, conv, o.inner || INNER, o.line || w.line(sid)], o),   // = startSpec's own arguments (pinned below)
    again: (sid, o = {}) => w.run((o.texts || T).AGAIN, [sid], o),
    stop: async (sid, o = {}) => { const r = await w.run((o.texts || T).STOP, HOLD.stopSpec({ sid, unfound: o.unfound, gone: o.gone }).args.slice(3)).end; return { ...r, a: HOLD.parseStop(r.out) }; },
    find: async (conv, locks = '.claude/sessions', texts = T) => HOLD.parseFind((await w.run(texts.FIND, [conv, locks]).end).out),
    plant: (sid, files) => { fs.mkdirSync(w.mark(sid), { recursive: true }); for (const [f, t] of Object.entries(files)) fs.writeFileSync(w.mark(sid, f), t); },
    record: (pid) => `${pid}\n${PI.startTokenOf(Number(pid)).token}\n${PI.bootIdOf()}\n`,
  };
  return w;
};
const said = (out, w) => out.split(HOLD.WORDS[w]).length - 1;
const saidNone = (out) => Object.keys(HOLD.WORDS).every((k) => said(out, k) === 0);
const procText = (pid, f) => { try { return fs.readFileSync(`/proc/${Number(pid)}/${f}`, 'latin1'); } catch { return ''; } };
const ppidOf = (pid) => { const s = procText(pid, 'stat'); return s.slice(s.lastIndexOf(')') + 2).split(' ')[1]; };

const lost = async (w, r, sid) => { w.put('drop-' + sid); const e = await r.end; w.gone('drop-' + sid); return e; };
const partOne = [];
const leg = (name, fn) => partOne.push((async () => { try { return { name, rows: await fn() }; } catch (e) { return { name, rows: [[false, `${name}: the scene broke`, String(e && e.stack).slice(0, 600)]] }; } })());

console.log('① the holder: one start, the way back, the end — the product\'s own texts under this machine\'s sh');
leg('one start', async () => {
  const w = home('one'), sid = 'one-1', S = path.join(SOCKS, sid);
  const a = w.start(sid, 'conv-1');
  const formed = await waitFor(() => w.ran(sid).length === 1 && fs.existsSync(w.mark(sid, 'p')) && w.attached(sid) === 1);
  const pid = w.ran(sid)[0], birth = PI.startTokenOf(Number(pid)).token, p = lines(w.mark(sid, 'p')), files = formed ? fs.readdirSync(w.mark(sid)).sort() : [], texts = files.map((f) => fs.readFileSync(w.mark(sid, f), 'utf8')).join('\n');
  const mode = formed ? (fs.statSync(w.mark(sid)).mode & 0o777).toString(8) : '', holder = ppidOf(pid), holderBirth = PI.startTokenOf(Number(holder)).token;
  // who names the start line or the conversation in its arguments while the program lives: the shell beside the terminal, the holder
  const beside = procText(a.ch.pid, 'cmdline'), held = w.argv(sid).join('\n'), names = (t) => /ran-one-1|conv-1/.test(t), clean = beside.length > 0 && held.length > 0 && !names(beside) && !names(held) && !/VS_HOLD_(LINE|CONV)=/.test(procText(pid, 'environ'));
  const e1 = await lost(w, a, sid);
  const b = w.again(sid); const back = await waitFor(() => w.attached(sid) === 2); const e2 = await lost(w, b, sid);
  const c = w.start(sid, 'conv-1'); const twice = await waitFor(() => w.attached(sid) === 3);   // the start line SENT A SECOND TIME, the program alive
  const aliveStill = alivePid(pid);
  w.put('stop-' + sid); const e3 = await c.end;
  const r = home('one-red'), NAMED = { ...T, START: anchored(T.START, 'sh -c "$I" sh "$M"', 'sh -c "$I" sh "$M" "$C"', 'the line handed on as an argument') };
  const rr = r.start('red-1', 'conv-1', { texts: NAMED }); await waitFor(() => r.attached('red-1') === 1); const redNames = /ran-red-1/.test(r.argv('red-1').join('\n')); r.put('stop-red-1'); await rr.end;
  return [
    [formed && p[0] === pid && p[1] === birth && /^l\d+$/.test(p[1]) && p[2] === PI.bootIdOf() && p.length === 5 && p[3] === holder && p[4] === holderBirth && lines(path.join(w.H, 'masters')).includes(p[3]), 'the program\'s own pid, birth and boot are on record before its first line runs (the recorded pid IS the program\'s), and beside them its holder\'s pid and birth', { p, pid, birth, holder, holderBirth }],
    [files.filter((f) => !/^w\.\d+$/.test(f)).join() === 'c,d,p' && files.length === 4 && mode === '700' && !texts.includes('echo') && !texts.includes('ran-') && fs.existsSync(S) === false, 'the mark is a folder of this person alone, four files: the conversation\'s id, where the holder program is, the births, this window\'s own client — no command, no account, no sign-in; the socket goes with the program', { files, mode }],
    [clean && redNames, 'NO PROCESS THAT LIVES AS LONG AS THE PROGRAM NAMES ITS LINE OR ITS CONVERSATION (a writer sweep reads arguments: it would end the holder for them), and the program is started without the variable that carried it; RED (the line handed on as an argument, a copy): the holder names it', { beside: beside.slice(-160), redNames }],
    [e1.code === HOLD.EXIT_CLIENT_LOST && back && e2.code === HOLD.EXIT_CLIENT_LOST && twice && aliveStill && saidNone(e1.out + e2.out + e3.out), 'the client lost while the program lives: 76, twice over, nothing said; the way back attaches to the same living program', { e1, e2, aliveStill }],
    [e3.code === OVER && w.ran(sid).length === 1 && !fs.existsSync(w.mark(sid)), 'ONE START: the start line, sent a second time while its program lives, attaches; the program ran once, its end ends the window by its own word (75, never a plain 0) and the mark goes', { e3, ran: w.ran(sid) }],
    [J(w.calls(sid)) === J([`${sid} -c -E -z -r winch`, `${sid} -a -E -z -r winch`, `${sid} -a -E -z -r winch`]), 'the holder program is asked to create once and to attach after — never the form that starts a program when it finds none; its detach and its suspend key are off', w.calls(sid)],
  ];
});
leg('another PATH', async () => {
  // the agent started again where the holder program is not on its PATH (a service's own, a login's own): the mark says where it was
  const w = home('path'), sid = 'path-1', a = w.start(sid); const formed = await waitFor(() => w.ran(sid).length === 1 && w.attached(sid) === 1 && fs.existsSync(w.mark(sid, 'p')));
  await lost(w, a, sid);
  const b = w.again(sid, { bare: true }), met = await waitFor(() => w.attached(sid) === 2); const e = await lost(w, b, sid);
  const red = await w.again(sid, { bare: true, texts: { ...T, AGAIN: anchored(T.AGAIN, 'if [ -s "$M/d" ]; then', 'if false; then', 'the holder program\'s place not read') } }).end, lives = alivePid(w.ran(sid)[0]);
  w.put('stop-' + sid);
  return [
    [formed && met && e.code === HOLD.EXIT_CLIENT_LOST && saidNone(e.out), 'AN AGENT STARTED AGAIN WITH ANOTHER PATH still finds the holder program, where the mark says it is: the way back attaches', { formed, met, e }],
    [red.code === HOLD.EXIT_NO_ROAD && said(red.out, 'noRoad') === 1 && lives, 'RED (that not read, a copy): «cannot reach its program» of one it could reach — a plain shell would be ended for it', { red, lives }],
  ];
});
leg('over', async () => {
  // the program ended while no window looked: the start line sent again (the release's road), then the way back
  const NOLOCK = { START: anchored(T.START, 'if ! ( umask 077; mkdir "$M" ) 2>/dev/null; then', 'if ( umask 077; mkdir -p "$M" ) 2>/dev/null && false; then', 'the mark\'s lock cut') };
  const one = async (tag, texts) => {
    const w = home('over-' + tag), sid = 'over-' + tag;
    const a = w.start(sid, '', { texts }); const formed = await waitFor(() => w.ran(sid).length === 1 && w.attached(sid) === 1);
    await lost(w, a, sid); w.put('stop-' + sid); await waitFor(() => !alivePid(w.ran(sid)[0]));
    const again = await w.start(sid, '', { texts }).end;
    return { formed, again, ran: w.ran(sid).length, mark: fs.existsSync(w.mark(sid)) };
  };
  const [g, r] = await Promise.all([one('real', undefined), one('red', { ...T, ...NOLOCK })]);
  const w = home('over-back'), sid = 'over-back'; w.plant(sid, { p: '1999999999\nl5\n\n' });
  const back = await w.again(sid).end, none = await w.again('over-none').end;
  w.plant('over-early', {}); const early = await w.again('over-early').end;
  return [
    [g.formed && g.again.code === OVER && g.ran === 1 && said(g.again.out, 'ended') === 1 && !g.mark, 'THE PROGRAM OVER, THE START LINE SENT AGAIN: it runs nothing — the window says once that the program ended while its machine was not connected, and is over', g],
    [r.formed && r.ran === 2, 'RED (the mark\'s lock cut, a copy): the same second sending runs the start line again — another conversation nobody typed', r],
    [back.code === OVER && said(back.out, 'ended') === 1 && !fs.existsSync(w.mark(sid)), 'the way back to a program that is over: said once, the window over, its mark gone', back],
    [none.code === OVER && said(none.out, 'gone') === 1 && said(none.out, 'ended') === 0 && early.code === OVER && said(early.out, 'unstarted') === 1 && !fs.existsSync(w.mark('over-early')), 'nothing on record there: «it ended, or never started»; a mark whose program never wrote its birth: «before the program had started» — each its own true sentence', { none, early }],
  ];
});
leg('bare', async () => {
  // no holder program there. `own`: the program ends by itself; `cut`: the agent's shell is gone with the link (this suite ends its own child)
  const one = async (tag, texts) => {
    const w = home('bare-' + tag), own = 'bare-own', cut = 'bare-cut';
    const a = w.start(own, 'conv-b', { bare: true, texts }), b = w.start(cut, 'conv-b', { bare: true, texts }); const formed = await waitFor(() => w.ran(own).length === 1 && w.ran(cut).length === 1);
    const marked = fs.existsSync(w.mark(own, 'bare')) && fs.existsSync(w.mark(cut, 'bare')), below = ppidOf(w.ran(own)[0]) === String(a.ch.pid);
    w.put('stop-' + own); const e = await a.end;
    endChild(b.ch); await waitFor(() => b.ch.signalCode !== null); const back = await w.again(cut, { bare: true }).end; w.put('stop-' + cut); await b.end;
    return { formed, marked, below, e, left: fs.existsSync(w.mark(own)), back, ran: w.ran(own).length + w.ran(cut).length, calls: w.calls(own).length + w.calls(cut).length };
  };
  const NOMARK = { ...T, START: anchored(T.START, '  ( umask 077; : > "$M/bare" ) 2>/dev/null\n', '', 'the mark «no holder here» cut') };
  const [g, r] = await Promise.all([one('real', T), one('red', NOMARK)]);
  return [
    [g.formed && g.marked && g.below && g.calls === 0 && g.e.code === OVER && !g.left && g.ran === 2 && g.back.code === OVER && said(g.back.out, 'endedBare') === 1 && said(g.back.out, 'ended') === 0, 'A MACHINE WITH NO HOLDER PROGRAM: the start line runs once, below the agent\'s own pty as before the update, and its end is said as its end; after a lost link the way back says that it ended with the connection, why, and what would have kept it, and starts nothing', g],
    [said(g.e.out, 'noDtach') === 1 && said(g.back.out, 'noDtach') === 0, '…its window says once that the program ends if the connection drops; the way back, which says that it did, does not say it again', { start: g.e.out, back: g.back.out }],
    [r.formed && said(r.back.out, 'ended') === 0 && said(r.back.out, 'unstarted') === 1, 'RED (that mark cut, a copy): the way back says «before the program had started» of a program that ran — a false sentence', r],
  ];
});
leg('a client left behind', async () => {
  const w = home('left'), wsOf = (sid) => { try { return fs.readdirSync(w.mark(sid)).filter((f) => /^w\.\d+$/.test(f)); } catch { return []; } }, rec = (sid) => lines(w.mark(sid, wsOf(sid)[0]));
  const birth = (pid) => PI.startTokenOf(Number(pid)).token, GONE = ['1999999999', 'l5'], REUSED = [String(process.pid), 'l1'];   // no process has that number; another process has it now
  // `agent`: whose number and birth the client's record names as its agent's — a suite's own child has this very process there
  const write = (sid, change) => { const f = w.mark(sid, wsOf(sid)[0]), l = lines(f); fs.writeFileSync(f, change(l).join('\n') + '\n'); };
  const agentIs = (sid, [p, t]) => write(sid, (l) => [...l.slice(0, 5), p, t]);
  const up = async (sid, o = {}) => { const a = w.start(sid, '', o); await waitFor(() => w.ran(sid).length === 1 && wsOf(sid).length === 1 && (o.bare || (w.attached(sid) === 1 && fs.existsSync(w.mark(sid, 'p'))))); return { a, l: rec(sid), prog: w.ran(sid)[0] }; };
  const RED = (a, b, what, o = {}) => ({ ...T, AGAIN: anchored(T.AGAIN, a, b, what, o) }), CUT = RED('vs_hold_left; vs_hold_state; ', 'LU=; ', 'the look for a client left behind cut');
  const ANY = RED('lives.lives) vs_hl_p=$CP; continue;;', 'lives.lives) ;;', 'a living agent not asked about'), GUESS = RED('*) LU=2; vs_hl_p=$CP; continue;;', '*) ;;', 'what cannot be judged taken for gone');
  const NOID = RED('vs_hold_end() { vs_same_proc "$1" "$2" "$CB" && kill', 'vs_hold_end() { kill', 'the birth not asked at the signal'), SOFT = RED('if [ $VJ = lives ]; then vs_hold_end "$CP" "$CT" KILL;', 'if [ $VJ = lives ]; then', 'no force behind the hangup');
  /** the way back over a client whose agent is `agent` (null: as it is, this suite, alive) */
  const over = async (sid, agent, { texts, ch = null, env } = {}) => {
    const s = await up(sid); if (agent) agentIs(sid, agent); if (ch) { ch(s); await waitFor(() => s.a.ch.signalCode !== null); }
    const b = w.again(sid, { texts, env }), met = await waitFor(() => w.attached(sid) === 2), old = alivePid(s.l[0]), shell = s.a.code === undefined && s.a.ch.signalCode === null, prog = alivePid(s.prog) && w.ran(sid).length === 1, files = wsOf(sid).length;
    w.put('stop-' + sid); if (old) try { fs.writeFileSync(w.file('drop-' + sid), ''); } catch { } await b.end; return { l: s.l, sh: s.a.ch.pid, met, old, shell, prog, files, unread: b.out.includes(HOLD.UNREAD_WORD), out: b.out };
  };
  const SAYS = (out) => ['unchecked', 'ended', 'endedBare'].map((k) => said(out, k)).join();
  const bare = async (sid, texts, line, change = (x) => agentIs(x, GONE), o = {}) => { const s = await up(sid, { bare: true, line, ...o }); change(sid); const e = await w.again(sid, { bare: true, texts }).end, lives = alivePid(s.prog), mark = fs.existsSync(w.mark(sid)), files = wsOf(sid).length; w.put('stop-' + sid); return { e, lives, mark, files, says: SAYS(e.out), unread: e.out.split(HOLD.UNREAD_WORD).length - 1 }; };
  const stopBare = async (sid) => { const s = await up(sid, { bare: true }); agentIs(sid, GONE); const r = await w.stop(sid), lives = alivePid(s.prog); w.put('stop-' + sid); return { a: r.a, lives }; };
  // a record whose client, or whose shell, is another process's number now: two processes of this suite, never signalled
  const others = async (sid, texts) => { const s = await up(sid), x = w.run(w.line(sid + '-x'), []), y = w.run(w.line(sid + '-y'), []); await waitFor(() => w.ran(sid + '-x').length === 1 && w.ran(sid + '-y').length === 1);
    write(sid, (l) => [l[0], l[1], l[2], String(y.ch.pid), 'l1', ...GONE]); fs.writeFileSync(w.mark(sid, 'w.77'), [String(x.ch.pid), 'l1', PI.bootIdOf(), ...GONE, ...GONE].join('\n') + '\n');
    const b = w.again(sid, { texts }), met = await waitFor(() => w.attached(sid) === 2), r = { met, client: alivePid(s.l[0]), x: alivePid(x.ch.pid), y: alivePid(y.ch.pid), stale: fs.existsSync(w.mark(sid, 'w.77')) }; for (const f of [sid, sid + '-x', sid + '-y']) w.put('stop-' + f); await b.end; return r; };
  const unjudged = async (sid, change, texts) => { const s = await up(sid); change(sid); const b = w.again(sid, { texts }), met = await waitFor(() => w.attached(sid) === 2), old = alivePid(s.l[0]); w.put('stop-' + sid); await b.end; return { met, old, unread: b.out.split(HOLD.UNREAD_WORD).length - 1 }; };
  // a small system with no `ps` at all: a stand-in first on the PATH that answers as a command that is not there
  const nops = path.join(w.H, 'nops'); fs.mkdirSync(nops); fs.writeFileSync(path.join(nops, 'ps'), '#!/bin/sh\nexit 127\n', { mode: 0o755 }); const NOPS = { PATH: `${nops}:${BIN}:${process.env.PATH}` };
  const ASKPS = { ...T, AGAIN: anchored(T.AGAIN, 'if [ -n "$1" ] && [ -r /proc/self/stat ] && [ ! -d "/proc/$1" ]; then VJ=gone; return 0; fi', ':', 'the process list not read first') };
  // a boot id that cannot be read: a stand-in for the one tool that reads it, answering nothing for that file alone
  const tool = (dir, name, text) => { const d = path.join(w.H, dir); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, name), '#!/bin/sh\n' + text + '\n', { mode: 0o755 }); return { PATH: `${d}:${BIN}:${process.env.PATH}` }; };
  const real = (t) => process.env.PATH.split(':').map((d) => path.join(d, t)).find((f) => fs.existsSync(f)), NOBOOT = tool('noboot', 'cat', `case "$1" in */boot_id) exit 1;; esac; exec ${real('cat')} "$@"`);
  const BOOTGONE = RED("  if [ \"$VS_SAME_WHY\" = gone ] && [ -n \"$3\" ] && vs_same_proc \"$1\" \"$2\" ''; then VS_SAME_WHY=unknown; fi\n", '', 'no boot read taken for another boot');
  const boot = async (sid, texts) => { const s = await up(sid), b = w.again(sid, { env: NOBOOT, texts }), met = await waitFor(() => w.attached(sid) === 2 || b.code !== undefined) && w.attached(sid) === 2, r = { met, old: alivePid(s.l[0]), prog: alivePid(s.prog), mark: fs.existsSync(w.mark(sid)) }; w.put('stop-' + sid); const e = await b.end; return { ...r, ended: said(e.out, 'ended') }; };
  // a program that ends the moment its left client lets it go: the way back is made to wait for that end, so what it does next is the state it reads
  const WAIT = 'vs_w=0; while [ -S "$K" ] && [ $vs_w -lt 500 ]; do vs_hold_nap; vs_w=$((vs_w+1)); done; ', AFTER = RED('vs_hold_left; vs_hold_state; ', 'vs_hold_left; ' + WAIT + 'vs_hold_state; ', 'the program over by now'), STALE = RED('vs_hold_left; vs_hold_state; ', 'vs_hold_left; ' + WAIT, 'the state not read again');
  const LETGO = (sid) => `echo $$ >> "$HOME/ran-${sid}"; c=; n=0; while [ -z "$c" ] && [ $n -lt 700 ]; do for f in "$HOME/.vibespace/hold/${sid}"/w.*; do [ -f "$f" ] && IFS= read -r c < "$f"; done; sleep 0.02; n=$((n+1)); done; while [ $n -lt 700 ] && IFS= read -r s < "/proc/$c/stat"; do case "$s" in *") Z "*) break;; esac; sleep 0.02; n=$((n+1)); done`;
  const last = async (sid, texts) => { const s = await up(sid, { line: LETGO(sid) }); agentIs(sid, GONE); const e = await w.again(sid, { texts }).end; return { code: e.code, ended: said(e.out, 'ended'), noRoad: said(e.out, 'noRoad'), prog: alivePid(s.prog) }; };
  // a Ctrl+C while the client is still writing who it is: the stand-in shell sends it to the one that asked it, its living parent
  const KEY = tool('key', 'sh', `[ "$2" = 'echo "$PPID"' ] && kill -INT "$PPID"; exec ${real('sh')} "$@"`), key = async (sid, texts) => { const a = w.start(sid, '', { env: KEY, texts }), met = await waitFor(() => (w.attached(sid) === 1 && w.ran(sid).length === 1) || a.code !== undefined) && w.ran(sid).length === 1; w.put('stop-' + sid); const e = await a.end; return { met, code: e.code, ran: w.ran(sid).length }; };
  const KEYED = { ...T, START: anchored(T.START, "trap '' INT QUIT\n", 'trap : INT QUIT\n', 'the keys reach what START looks with') };
  // a person whose environment has names of the texts' own
  const named = async (sid, o) => { const s = await up(sid, { env: { HL: 'mine', C: 'mine' }, ...o }), env = procText(s.prog, 'environ'); w.put('stop-' + sid); await s.a.end; return { read: env.length > 0, line: env.includes('ran-' + sid) }; };
  const NAMED = { ...T, START: anchored(T.START, 'unset C HL; HL=', 'HL=', 'a person\'s own names kept') };
  // a Mac's births are no kernel ticks: the texts made to read the process list alone, as there
  const mac = (t) => anchored(t, /\[ -r "\/proc\/\$1\/stat" \]/, 'false', 'no kernel list', { count: 'any' }), macOf = (t) => anchored(mac(t), '[ -r /proc/self/stat ]', 'false', 'no kernel list at all', { count: 'any' }), MAC = { ...T, START: macOf(T.START), AGAIN: macOf(T.AGAIN), STOP: macOf(T.STOP) };
  const macs = async (sid) => { const s = await up(sid, { texts: MAC, inner: mac(INNER) }), b = w.again(sid, { texts: MAC }), m1 = await waitFor(() => w.attached(sid) === 2), c = w.again(sid, { texts: MAC }), m2 = await waitFor(() => w.attached(sid) === 3), files = wsOf(sid), first = alivePid(w.ran(sid)[0]) && s.a.code === undefined; w.put('stop-' + sid); await Promise.all([b.end, c.end]); return { met: m1 && m2, files, first, unread: [b, c].map((x) => x.out.split(HOLD.UNREAD_WORD).length - 1) }; };
  /** the mark of a program that ran with no holder and is over: its record of `boot` */
  const overs = async (sid, boot, texts, bareText = '') => { w.plant(sid, { bare: bareText, 'w.5': [...GONE, boot, ...GONE, ...GONE].join('\n') + '\n' }); const e = await w.again(sid, { bare: true, texts }).end; return { code: e.code, says: SAYS(e.out), mark: fs.existsSync(w.mark(sid)) }; };
  const noRecord = (sid) => fs.unlinkSync(w.mark(sid, wsOf(sid)[0])), noAgent = (sid) => agentIs(sid, [String(process.pid), '']);
  const SAIDOVER = RED('if [ -n "$LU$vs_hl_p" ]; then', 'if false; then', 'what was left, or not judged, said as ended'), ONEBOOT = RED(' || vs_hl_rb=1;;', ' || :;;', 'another boot not looked at');
  // …and once its agent is gone too, a stop finds that record and ends it
  const keptFor = async (sid) => { const s = await up(sid, { bare: true }), e = await w.again(sid, { bare: true }).end, on = alivePid(s.prog); const r1 = await w.stop(sid, { gone: true }), after = alivePid(s.prog) && fs.existsSync(w.mark(sid)); agentIs(sid, GONE); const r = await w.stop(sid, { gone: true }), lives = alivePid(s.prog), mark = fs.existsSync(w.mark(sid)); w.put('stop-' + sid); return { code: e.code, on, prog: Number(s.prog), first: r1.a, after, a: r.a, lives, mark }; };
  // STOP on a program with no holder that it leaves: asked by a Terminate (its window's terminal ends it next), or once its window is gone
  const stopLeft = async (sid, change, o) => { const s = await up(sid, { bare: true }); change(sid); const r = await w.stop(sid, o), lives = alivePid(s.prog), mark = fs.existsSync(w.mark(sid)); w.put('stop-' + sid); return { a: r.a && [r.a.answer, r.a.pid === Number(s.prog), r.a.unread === true, r.a.left === true].join(), lives, mark }; };
  const TAKEN = { ...T, STOP: anchored(T.STOP, 'if [ "$3" = gone ] && [ -n "$vs_hl_p" ]; then', 'if false; then', 'the record taken with nothing ended') };
  // a Mac's program that is over: its shell went with the link, then it ended; no process has its number
  const macOver = async (sid, texts = MAC) => { const s = await up(sid, { bare: true, texts: MAC }); endChild(s.a.ch, 'SIGHUP'); await waitFor(() => s.a.ch.signalCode !== null); w.put('stop-' + sid); await waitFor(() => !alivePid(s.prog)); const e = await w.again(sid, { bare: true, texts }).end; return { code: e.code, says: SAYS(e.out), mark: fs.existsSync(w.mark(sid)), files: s.l.length }; };
  const MACBLIND = { ...MAC, AGAIN: anchored(MAC.AGAIN, 'u*) [ "$ST" = bare ] || return 0;;', 'u*) return 0;;', 'a birth that is no kernel tick never read') };
  // a Mac's program whose shell went with the link (`left` 'agent': its agent did; 'none': neither) and that is still there at the first look, a way back's or a STOP's (`o`: how it is asked): the look's own nap ends it (`ends`), or it stays
  const macClosing = async (sid, { left = 'shell', ends = true, cut = null, o = null } = {}) => { const s = await up(sid, { bare: true, texts: MAC }), k = o ? 'STOP' : 'AGAIN'; if (left === 'shell') { endChild(s.a.ch, 'SIGHUP'); await waitFor(() => s.a.ch.signalCode !== null); } else if (left === 'agent') agentIs(sid, GONE);
    const t = cut ? cut(MAC[k]) : MAC[k], text = ends ? anchored(t, 'vs_hold_nap() { ', `vs_hold_nap() { : > "$HOME/stop-${sid}"; vs_n=0; while kill -0 "$CP" 2>/dev/null && [ $vs_n -lt 100 ]; do sleep 0.02; vs_n=$((vs_n+1)); done; `, 'over by the next look') : t;
    const there = alivePid(s.prog), e = await (o ? w.stop(sid, { ...o, texts: { STOP: text } }) : w.again(sid, { bare: true, texts: { AGAIN: text } }).end); if (!ends) await waitFor(() => !alivePid(s.prog), cut ? 300 : 3);
    const lives = alivePid(s.prog), mark = fs.existsSync(w.mark(sid)); w.put('stop-' + sid); return { there, code: e.code, says: SAYS(e.out), a: e.a && e.a.answer + (e.a.left ? ' LEFT' : ''), own: !!e.a && e.a.pid === Number(s.prog), lives, mark }; };
  const WAITS = '[ $VJ != same ] || vs_hold_closing', NOWAIT = (t) => anchored(t, WAITS, ':', 'a program that is closing down not waited for'), ALWAYS = (t) => anchored(t, '*) vs_hl_i=15;;', '*) vs_hl_i=0;;', 'waited for beside its living shell and agent'), SIGNALS = (t) => anchored(t, WAITS, '[ $VJ != same ] || VJ=lives', 'a birth that is no kernel tick taken for one to signal on');
  // STOP beside a held program whose own record has no birth: the client that was left is ended, the program is not; one that ends as its client lets it go is over by then
  const unborn = (sid, s) => { agentIs(sid, GONE); fs.writeFileSync(w.mark(sid, 'p'), `${s.prog}\n\n\n`); }, STOPS = 'vs_hold_left; [ "$ST" = none ] || vs_hold_state; ', inStop = (b, what) => ({ ...T, STOP: anchored(T.STOP, STOPS, b, what) });
  const stopHeld = async (sid, texts) => { const s = await up(sid); unborn(sid, s); const r = await w.stop(sid, { texts }), old = alivePid(s.l[0]), prog = alivePid(s.prog); w.put('stop-' + sid); w.put('drop-' + sid); return { a: r.a, old, prog }; };
  const stopLast = async (sid, texts) => { const s = await up(sid, { line: LETGO(sid) }); unborn(sid, s); const r = await w.stop(sid, { texts }); return { a: r.a, prog: alivePid(s.prog), mark: fs.existsSync(w.mark(sid)) }; };
  // an agent gone before its shell began: who adopted that shell is its parent then (a stand-in for the one tool that reads a process's name)
  const ADOPT = tool('adopt', 'cat', `case "$1" in */comm) echo systemd; exit 0;; esac; exec ${real('cat')} "$@"`), ADOPTER = { ...T, START: anchored(T.START, /case "\$PPID \$\(cat [^\n]*?esac; /, '', 'an adopter taken for the agent') };
  // …and the system's first process, which a suite cannot be a child of: its number stands in the text
  const FIRST = anchored(T.START, 'case "$PPID $(cat', 'case "1 $(cat', 'the first process as the parent'), ONE = { ...T, START: FIRST }, ONER = { ...T, START: anchored(FIRST, "'1 '*|", '', 'the first process taken for the agent') };
  const adopted = async (sid, texts, env = ADOPT) => { const s = await up(sid, { env, texts }), raw = fs.readFileSync(w.mark(sid, wsOf(sid)[0]), 'utf8').split('\n'), b = w.again(sid), met = await waitFor(() => w.attached(sid) === 2), old = alivePid(s.l[0]); w.put('stop-' + sid); await b.end; return { agent: raw.slice(5, 7), met, old, unread: b.out.split(HOLD.UNREAD_WORD).length - 1 }; };
  // the signals a program starts with ignored, INT and QUIT of them (0 = neither), as a program it starts has them (some shells ignore QUIT for themselves): the start line's own with no
  // holder; with one, what the holder was started with (an sh first on the PATH notes it, then is the holder)
  const deadKeys = (t) => { const m = /SigIgn:\s*([0-9a-f]+)/.exec(t); return m ? Number(BigInt('0x' + m[1]) & 6n) : null; }, NOKEYS = { ...T, START: anchored(T.START, '  trap : INT QUIT\n', '', 'the keys not given back') };
  const keysOf = async (sid, texts) => { const h = sid + '-h', NOTE = (s) => `cat /proc/self/status > "$HOME/keys-${s}"; `, env = tool(h, 'dtach', NOTE(h) + `exec '${HOLDER}' "$@"`); await Promise.all([up(sid, { bare: true, texts, line: w.line(sid, NOTE(sid)) }), up(h, { env, texts })]); return [sid, h].map((s) => { w.put('stop-' + s); return deadKeys(lines(w.file('keys-' + s)).join('\n')); }); };
  const winMark = async (sid) => { w.plant(sid, { bare: 'windows\n', 'w.5': [...GONE, PI.bootIdOf(), ...GONE, ...GONE].join('\n') + '\n' }); const e = await w.again(sid, { bare: true }).end; return { code: e.code, ended: said(e.out, 'ended'), bare: said(e.out, 'endedBare') }; };
  const DEAF = (sid) => w.line(sid, 'trap "" HUP; ');
  // the force that takes a moment: it reaches the program at the third nap after its turn, so every look before that one still finds it
  const LATE = (t) => anchored(anchored(t, 'vs_hold_end "$CP" "$CT" KILL;', 'vs_late=0;', 'the force not at once'), 'vs_hold_nap() { ', 'vs_hold_nap() { [ -z "$vs_late" ] || { vs_late=$((vs_late+1)); [ $vs_late -ne 3 ] || vs_hold_end "$CP" "$CT" KILL; }; ', 'the force at the third nap');
  const LATER = { ...T, AGAIN: LATE(T.AGAIN) }, ONELOOK = { ...T, AGAIN: anchored(LATER.AGAIN, 'vs_hold_going 10', 'vs_hold_going 1', 'one look after the force') };
  // a process that goes between two reads of one look cannot be read by that look (where no `ps` answers): the second look after the hangup is made such a one
  const ONCE = 'vs_hold_judge() {\n  VJ=unread\n', BLINK = anchored(T.AGAIN, ONCE, ONCE + '  [ "$vs_hl_i" != 1 ] || [ -n "$vs_once" ] || { vs_once=1; return 0; }\n', 'one look that cannot be read');
  const BLINKS = { ...T, AGAIN: BLINK }, BLINKR = { ...T, AGAIN: anchored(BLINK, '[ $VJ != gone ] &&', '[ $VJ = lives ] &&', 'the wait over at a look that could not be read') };
  const [small, smallR, noBoot, noBootR, end1, end1R, keyG, keyR, nameG, nameR, macG, winG, deaf, deafR, numR, guess, known] = await Promise.all([over('l-nops', GONE, { env: NOPS }), over('l-nops-red', GONE, { env: NOPS, texts: ASKPS }), boot('l-boot'), boot('l-boot-red', BOOTGONE), last('l-last', AFTER), last('l-last-red', STALE),
    key('l-key'), key('l-key-red', KEYED), named('l-name', {}), named('l-name-red', { texts: NAMED }), macs('l-mac'), winMark('l-win'), bare('l-deaf', undefined, DEAF('l-deaf')), bare('l-deaf-red', SOFT, DEAF('l-deaf-red')), others('l-num-red', NOID), unjudged('l-guess', (sid) => agentIs(sid, [String(process.pid), '']), GUESS),
    unjudged('l-known', (sid) => { fs.unlinkSync(w.mark(sid, wsOf(sid)[0])); fs.writeFileSync(w.mark(sid, 'w'), ''); })]);
  const [onB, noAgentB, noRecB, macB, saidB, bootB, thisBoot, bootR, kept, sHeld, sHeldR, sLast, sLastR, adopt, adoptR, keys, keysR] = await Promise.all([bare('l-on', undefined, undefined, () => { }), bare('l-on-nobirth', undefined, undefined, noAgent), bare('l-on-norec', undefined, undefined, noRecord), bare('l-on-mac', MAC, undefined, () => { }, { texts: MAC }), bare('l-on-red', SAIDOVER, undefined, noAgent),
    overs('l-reboot', 'another-boot'), overs('l-thisboot', PI.bootIdOf()), overs('l-reboot-red', 'another-boot', ONEBOOT), keptFor('l-kept'), stopHeld('l-stop'), stopHeld('l-stop-red', inStop('LU=; ', 'a stop that ends no client')), stopLast('l-stop-last', inStop('vs_hold_left; ' + WAIT + '[ "$ST" = none ] || vs_hold_state; ', 'the program over by now')), stopLast('l-stop-last-red', inStop('vs_hold_left; ' + WAIT, 'the state not read again')),
    adopted('l-adopt'), adopted('l-adopt-red', ADOPTER), keysOf('l-sig'), keysOf('l-sig-red', NOKEYS)]);
  const [late, lateR, blink, blinkR, closing, closingR, stops, stopsR, open, openR, stays, staysR, stopStays] = await Promise.all([bare('l-late', LATER, DEAF('l-late')), bare('l-late-red', ONELOOK, DEAF('l-late-red')), bare('l-blink', BLINKS, DEAF('l-blink')), bare('l-blink-red', BLINKR, DEAF('l-blink-red')),
    macClosing('l-mac-closing'), macClosing('l-mac-closing-red', { cut: NOWAIT }), macClosing('l-mac-stop', { left: 'agent', o: { gone: true } }), macClosing('l-mac-stop-red', { left: 'agent', o: { gone: true }, cut: NOWAIT }),
    macClosing('l-mac-open', { left: 'none', o: {} }), macClosing('l-mac-open-red', { left: 'none', o: {}, cut: ALWAYS }), macClosing('l-mac-stays', { ends: false }), macClosing('l-mac-stays-red', { ends: false, cut: SIGNALS }), macClosing('l-mac-stop-stays', { ends: false, o: { gone: true } })]);
  const [one1, one1R, leftOn, leftDim, leftTerm, leftR, macO, macOR, noRecStart] = await Promise.all([adopted('l-first', ONE, {}), adopted('l-first-red', ONER, {}), stopLeft('l-left', () => { }, { gone: true }), stopLeft('l-left-nobirth', noAgent, { gone: true }), stopLeft('l-left-term', () => { }, {}), stopLeft('l-left-red', () => { }, { gone: true, texts: TAKEN }), macOver('l-mac-over'), macOver('l-mac-over-red', MACBLIND),
    (async (sid) => { w.plant(sid, { bare: '' }); const e = await w.again(sid, { bare: true }).end; return { code: e.code, says: SAYS(e.out), left: fs.existsSync(w.mark(sid, 'left')) }; })('l-norec-start')]);
  const [gone, reused, shut, cut, here, any, bareG, bareR, stopG, num, noBirth, noRec] = await Promise.all([over('l-gone', GONE), over('l-reused', REUSED), over('l-shut', null, { ch: (s) => endChild(s.a.ch, 'SIGHUP') }), over('l-cut', GONE, { texts: CUT }), over('l-here', null), over('l-any', null, { texts: ANY }),
    bare('l-bare', undefined), bare('l-bare-red', CUT), stopBare('l-bare-stop'), others('l-num'), unjudged('l-nobirth', (sid) => agentIs(sid, [String(process.pid), ''])), unjudged('l-norec', (sid) => fs.unlinkSync(w.mark(sid, wsOf(sid)[0])))]);
  const l = gone.l;
  return [
    [l.length === 7 && l[3] === String(gone.sh) && l[5] === String(process.pid) && l[6] === birth(process.pid) && l[2] === PI.bootIdOf() && [l[1], l[4]].every((t) => /^l\d+$/.test(t)), 'the window\'s client writes who it is before it goes to the holder: its pid, birth and boot, its shell\'s and its agent\'s pid and birth', l],
    [[gone, reused, shut].every((r) => r.met && !r.old && r.prog && !r.unread && r.files === 1) && !gone.shell && !reused.shell, 'A CLIENT LEFT BEHIND IS ENDED BY THE NEXT WAY BACK: its agent gone (no such process, or its number another\'s now), or its shell gone under a living agent; the program lives on, started once, and the window is attached', { gone, reused, shut }],
    [cut.met && cut.old && cut.shell, 'RED (that look cut, a copy): the client whose agent is gone stays beside the new one — it is what stalls the program, or keeps the window dark (docs/kb-bugfix-invariants.md, the dead bridge)', cut],
    [small.met && !small.old && !small.unread && smallR.met && smallR.old && smallR.unread, 'A SYSTEM WITH NO `ps`: a number the kernel lists no process for is gone all the same, by its own list; RED (that list not read, a copy): the client is left, and said', { small, smallR }],
    [here.met && here.old && here.shell && here.prog && !here.unread, 'A CLIENT A LIVING AGENT STILL HOLDS IS LEFT ALONE: a second way in is a second window on the same program, both live', here],
    [any.met && !any.old, 'RED (whether its agent lives not asked, a copy): a living agent\'s client is ended', any],
    [num.met && !num.client && num.x && num.y && !num.stale && numR.met && !numR.y, 'EVERY END IS BY PID AND BIRTH: a number in the record that is another process\'s now, the client\'s or the shell\'s, is never signalled; the client beside it is ended; RED (the birth not asked at the signal, a copy): the other process is hit', { num, numR }],
    [noBirth.met && noBirth.old && noBirth.unread === 1 && noRec.met && noRec.old && noRec.unread === 1 && guess.met && !guess.old && known.met && known.old && known.unread === 0, 'WHAT CANNOT BE JUDGED IS LEFT ALONE AND SAID: an agent with no birth on record, no record at all — nothing ended, the hub told once by its own word; RED (taken for gone, a copy): a client nobody judged is ended. A client judged gone here before leaves no such word behind', { noBirth, noRec, guess, known }],
    [noBoot.met && noBoot.old && noBoot.prog && noBoot.mark && noBoot.ended === 0 && !noBootR.met && noBootR.prog && noBootR.ended === 1 && !noBootR.mark, 'A BOOT ID THAT COULD NOT BE READ IS NO OTHER BOOT: the way back attaches, nothing is ended or said over; RED (a copy): a living program told as ended, its mark gone', { noBoot, noBootR }],
    [end1.code === OVER && end1.ended === 1 && end1.noRoad === 0 && !end1.prog && end1R.code === HOLD.EXIT_NO_ROAD && end1R.noRoad === 1, 'A PROGRAM THAT ENDS AS ITS LEFT CLIENT LETS IT GO is told as ended; RED (the state not read again, a copy): as one that lives where nobody reaches it', { end1, end1R }],
    [keyG.met && keyG.ran === 1 && keyG.code === OVER && !keyR.met && keyR.ran === 0 && keyR.code === OVER, 'A CTRL+C WHILE THE CLIENT WRITES WHO IT IS ends nothing: the start line runs; RED (the keys reach it, a copy): the window is over and its line never ran', { keyG, keyR }],
    [nameG.read && !nameG.line && nameR.read && nameR.line, 'A PERSON\'S OWN VARIABLES with the texts\' names do not carry the start line into the program; RED (kept, a copy): they do', { nameG, nameR }],
    [macG.met && macG.first && macG.files.join() === 'w.0' && macG.unread.join() === '1,1', 'WHERE BIRTHS ARE NO KERNEL TICKS (a Mac) nothing is ended, it is said, and one record stands, never one more for each way back', macG],
    [winG.code === OVER && winG.ended === 1 && winG.bare === 0, 'on a Windows machine the way back names no program to install: there is none', winG],
    [bareG.e.code === OVER && !bareG.lives && !bareG.mark && said(bareG.e.out, 'endedBare') === 1 && stopG.a?.answer === 'BARE' && !stopG.lives, 'WITH NO HOLDER PROGRAM what is left behind is the program itself: ended by the way back, whose sentence says so and why, and by a Terminate', { bareG, stopG }],
    [!deaf.lives && !deaf.mark && deaf.e.code === OVER && deaf.says === '0,0,1' && deafR.lives && deafR.mark && deafR.e.code === HOLD.EXIT_NO_ROAD && deafR.says === '1,0,0', 'one that lets a hangup pass is ended by force, and the window says that it ended; RED (no force, a copy): it goes on, and the window can only say that it may still run', { deaf, deafR }],
    [!late.lives && !late.mark && late.e.code === OVER && late.says === '0,0,1' && lateR.lives && lateR.mark && lateR.e.code === HOLD.EXIT_NO_ROAD && lateR.says === '1,0,0', '…and one that takes a moment to be gone after the force is waited for, and told as ended; RED (one look after it, a copy): «it may still run» of a program that is about to go', { late, lateR }],
    [!blink.lives && !blink.mark && blink.e.code === OVER && blink.says === '0,0,1' && blink.unread === 0 && blinkR.lives && blinkR.mark && blinkR.e.code === HOLD.EXIT_NO_ROAD && blinkR.says === '1,0,0' && blinkR.unread === 1, 'ONE LOOK THAT CANNOT BE READ, in the wait after a signal, is looked at again: the program is ended, and told as ended; RED (the wait over at that look, a copy): it goes on, not judged', { blink, blinkR }],
    [bareR.lives && said(bareR.e.out, 'endedBare') === 1, 'RED (that look cut, a copy): the window says it ended while it goes on, where nobody can reach it', bareR],
    [[onB, noAgentB, noRecB, macB].every((r) => r.e.code === HOLD.EXIT_NO_ROAD && r.says === '1,0,0' && r.lives && r.mark) && [onB, noAgentB, macB].every((r) => r.files === 1) && [onB, noAgentB, noRecB, macB].map((r) => r.unread).join() === '0,1,1,1', 'WITH NO HOLDER PROGRAM AND THE PROGRAM LEFT, or not to be judged (its agent and shell alive; its agent\'s birth not on record; no record; a Mac): the window says that VibeSpace could not make sure, and that it may still run, never that it ended; its record stays', { onB, noAgentB, noRecB, macB }],
    [saidB.e.code === OVER && saidB.says === '0,0,1' && saidB.lives && !saidB.mark, 'RED (said as ended all the same, a copy): the program runs on, the window says it ended, and the one record of it is gone', saidB],
    [noRecStart.code === HOLD.EXIT_NO_ROAD && noRecStart.says === '1,0,0' && noRecStart.left, 'no record at all may be a start still on its way: the window leaves its word, so what it gave up does not run after it', noRecStart],
    [kept.code === HOLD.EXIT_NO_ROAD && kept.on && kept.first?.answer === 'ALIVE' && kept.first.pid === kept.prog && kept.after && kept.a?.answer === 'BARE' && !kept.lives && !kept.mark, '…and that record serves: the hub\'s own stop, its window gone, ends nothing while the agent lives, says so and leaves the record; once that agent is gone too it ends the program by it', kept],
    [leftOn.a === 'ALIVE,true,false,true' && leftDim.a === 'UNREAD,true,true,true' && [leftOn, leftDim].every((r) => r.lives && r.mark) && leftTerm.a === 'BARE,false,false,false' && !leftTerm.mark && leftR.a === 'BARE,false,false,false' && leftR.lives && !leftR.mark, 'A STOP WITH NO WINDOW OPEN answers that such a program lives, or is not judged, so its end stays owed; a Terminate\'s, whose window\'s terminal ends it next, answers as before. RED (its record taken all the same, a copy): «nothing runs there» of a program that does', { leftOn, leftDim, leftTerm, leftR }],
    [macO.code === OVER && macO.says === '0,0,1' && !macO.mark && macOR.code === HOLD.EXIT_NO_ROAD && macOR.says === '1,0,0', 'A MAC\'S PROGRAM THAT IS OVER IS TOLD AS OVER: no process has its number (its process list says so); RED (never asked there, a copy): «it may still run» after every lost link', { macO, macOR }],
    [[closing, closingR, stops, stopsR, open, openR, stays, staysR, stopStays].every((r) => r.there) && closing.code === OVER && closing.says === '0,0,1' && !closing.lives && !closing.mark && closingR.code === HOLD.EXIT_NO_ROAD && closingR.says === '1,0,0', 'A MAC\'S PROGRAM THAT HAD ITS HANGUP AND IS CLOSING DOWN IS WAITED FOR: over a moment later, it is told as over; RED (not waited for, a copy): «it may still run» of a program that is about to end', { closing, closingR }],
    [['BARE', 'NONE'].includes(stops.a) && !stops.lives && !stops.mark && stopsR.a === 'UNREAD LEFT' && stopsR.own && stopsR.mark, '…a stop waits for it too, and its agent gone is as good as its shell; RED (a copy): an end stays owed for a program that is about to end', { stops, stopsR }],
    [open.a === 'BARE' && open.lives && !openR.lives, '…and only one whose shell or agent is gone: beside both of them it had no hangup, so a Terminate of an open window waits for nothing; RED (waited for all the same, a copy): the wait runs', { open, openR }],
    [stays.code === HOLD.EXIT_NO_ROAD && stays.says === '1,0,0' && stays.lives && stays.mark && !staysR.lives && stopStays.a === 'UNREAD LEFT' && stopStays.own && stopStays.lives && stopStays.mark, '…and one that stays past that wait is NEVER SIGNALLED, said as not made sure of, its record kept; RED (its birth taken for one to signal on, a copy): it is ended', { stays, staysR, stopStays }],
    [bootB.code === OVER && bootB.says === '0,1,0' && !bootB.mark && thisBoot.code === OVER && thisBoot.says === '0,0,1' && bootR.says === '0,0,1', 'AFTER ANOTHER BOOT OF THAT MACHINE it ended while the machine was away, and dtach would not have kept it: the plain sentence; in the same boot, the one that names dtach. RED (the boot not looked at, a copy): dtach named after a reboot', { bootB, thisBoot, bootR }],
    [sHeld.a?.answer === 'NOBIRTH' && !sHeld.old && sHeld.prog && sHeldR.a?.answer === 'NOBIRTH' && sHeldR.old, 'A STOP ENDS A LEFT CLIENT BESIDE A HELD PROGRAM, and that program, whose own birth is not on record, is not signalled; RED (that look cut, a copy): the client stays', { sHeld, sHeldR }],
    [sLast.a?.answer === 'GONE' && !sLast.prog && !sLast.mark && sLastR.a?.answer === 'NOBIRTH' && !sLastR.prog, 'A STOP READS THE STATE AGAIN after that look: a program that ended as its client let it go is told as gone; RED (not read again, a copy): as one that runs there with no birth, its end owed once more', { sLast, sLastR }],
    [adopt.agent.join() === `${process.pid},` && adopt.met && adopt.old && adopt.unread === 1 && /^l\d+$/.test(adoptR.agent[1]) && adoptR.met && adoptR.old && adoptR.unread === 0 && one1.agent[1] === '' && one1.unread === 1 && /^l\d+$/.test(one1R.agent[1]) && one1R.unread === 0, 'AN AGENT GONE BEFORE ITS SHELL BEGAN: who adopted the shell (the user\'s service manager, the system\'s first process) is recorded with no birth, so the client it left is said as not judged; RED (each taken for the agent, a copy): it is left for ever and nobody is told', { adopt, adoptR, one1, one1R }],
    [keys.join() === '0,0' && keysR.join() === '6,6', 'THE PROGRAM HAS ITS KEYS: it starts with neither Ctrl+C nor Ctrl+\\ ignored, with a holder and without; RED (not given back, a copy): both are dead in every program there', { keys, keysR }],
  ];
});
leg('the agent reads it', async () => {
  // two files read one form: the texts above write the mark, the machine's agent reads it for a window that came back (row B-8656). So the mark is made by the real START and INNER here, and read by the agent's own reader
  const LR = require(path.join(REPO, 'src/claude-lock-rule.js')), w = home('reads'), sid = 'reads-1', t0 = Date.now(), asked = [], at = (L, name, more = {}) => L.markRoot(name, { home: w.H, ...more });
  const a = w.start(sid, 'conv-1'), formed = await waitFor(() => w.ran(sid).length === 1 && fs.existsSync(w.mark(sid, 'p')) && w.attached(sid) === 1), pid = Number(w.ran(sid)[0]), birth = PI.startTokenOf(pid).token;
  const told = await at(LR, sid), now = Date.now(), written = Math.floor(fs.statSync(w.mark(sid, 'p')).mtimeMs), undated = await at(LR, sid, { madeAt: async () => { throw Object.assign(new Error('refused'), { code: 'EACCES' }); } });
  // the same mark, a line changed: another boot · no boot said · another birth · a number nobody has · torn
  const boot = PI.bootIdOf(), lay = (name, p) => { w.plant(name, p === null ? {} : { p }); return at(LR, name); };
  const over = { boot: await lay('reads-boot', `${pid}\n${birth}\nanother-boot\n`), birth: await lay('reads-birth', `${pid}\nl7\n${boot}\n`), number: await lay('reads-number', `${2 ** 22 + 9}\n${birth}\n${boot}\n`) };
  const yet = { none: await lay('reads-none', null), folder: await at(LR, 'reads-nowhere'), torn: await lay('reads-torn', `${pid}\n`), noboot: await lay('reads-noboot', `${pid}\n${birth}\n\n`) };
  const locked = (what) => ({ readFile: (f) => (what.test(f) ? Promise.reject(Object.assign(new Error('refused'), { code: 'EACCES' })) : fs.promises.readFile(f, 'utf8')) }), unread = await at(LR, sid, locked(/boot_id$/)), shut = await at(LR, sid, locked(/\/p$/));
  const RULE = read('src/claude-lock-rule.js'), HASTY = M.load('src/claude-lock-rule.js', anchored(RULE, 'if ((then && now && then !== now) ||', 'if (then !== now ||', 'no boot id is another boot'), 'boot-not-read'), hasty = await at(HASTY, sid, locked(/boot_id$/));
  // no holder there: the start itself says so in the mark
  const b = w.start('reads-bare', '', { bare: true }); await waitFor(() => w.ran('reads-bare').length === 1); const bare = await at(LR, 'reads-bare'); w.put('stop-reads-bare'); await b.end;
  // the ps form of a birth, as INNER writes it where the kernel keeps no list; and INNER with its two first lines the other way round
  const inner = async (name, text) => { w.plant(name, {}); await w.run(text, [w.mark(name)], { env: { VS_HOLD_LINE: ':' } }).end; return [lines(w.mark(name, 'p'))[1], await at(LR, name)]; };
  const mac = await inner('reads-mac', anchored(INNER, /\[ -r "\/proc\/\$1\/stat" \]/, 'false', 'no kernel list', { count: 'any' })), turned = await inner('reads-turned', anchored(INNER, '"$$" "$vs_hi_t" "$vs_hi_b"', '"$vs_hi_t" "$$" "$vs_hi_b"', 'the birth before the number'));
  // a pipe under its name; and names that are none
  fs.mkdirSync(w.mark('reads-pipe'), { recursive: true }); const piped = spawnSync('mkfifo', [w.mark('reads-pipe', 'p')], { timeout: 5000 }).status, pipe = await at(LR, 'reads-pipe');
  const NAMES = ['../reads-1', 'a/b', '..', '', 'x y', 'a'.repeat(65), null, undefined, 7, 'reads-1\n'], GOOD = ['reads-1', 'sess-12-abc_D', 'a'.repeat(64)], seen = { readFile: async (f) => { asked.push(f); throw Object.assign(new Error('none'), { code: 'ENOENT' }); } };
  const odd = []; for (const n of NAMES) odd.push((await at(LR, n, seen)).state); const askedOdd = asked.length, ANY = M.load('src/claude-lock-rule.js', anchored(RULE, "  if (!heldName(sid)) return { state: 'not-held' };\n", '', 'any name'), 'any-name'); await at(ANY, '../reads-1', seen); const askedAny = asked.length;
  w.put('stop-' + sid); await a.end; const after = await at(LR, sid);
  return [
    [formed && !!told.root && told.root.pid === pid && told.root.start === birth && told.openedAt === written - 1000 && written <= now && written > t0 - 5000 && undated.state === 'unread', 'THE MACHINE\'S AGENT READS THE MARK THAT THE START WROTE: the program\'s own number and birth, and when it was started: a second before the mark was written, which is before the program ran. A mark whose date cannot be read is «not yet»', { told, pid, birth, t0, written, now, undated }],
    [/^l\d+$/.test(birth) && /^u/.test(mac[0] || '') && J(mac[1]) === '{"state":"no-procfs"}' && turned[1].state === 'unread' && !turned[1].root, 'in the ps form of a birth too, a Mac\'s: known as that, and told as a machine where nobody can tell; RED (the texts writing the birth before the number, a copy): the reader finds no program, so a change of one side alone shows here', { mac, turned }],
    [J([over.boot, over.birth, over.number].map((x) => x.state)) === '["none","none","none"]' && J([yet.none, yet.folder, yet.torn, shut].map((x) => x.state)) === '["unread","unread","unread","unread"]' && bare.state === 'not-held', 'another boot, another birth or a number nobody has is another program, over; a mark whose program is not on record yet, none at all, a torn one and one that cannot be read are «not yet», never «not held»; one that says there is no holder there is not held at once', { over, yet, shut, bare }],
    [!!unread.root && unread.root.pid === pid && !!yet.noboot.root && hasty.state === 'none', 'A BOOT ID THAT COULD NOT BE READ IS NO OTHER BOOT, on either side; RED (a copy that compares it all the same): a living program is told as over', { unread, noboot: yet.noboot, hasty }],
    [odd.every((x) => x === 'not-held') && askedOdd === 0 && askedAny > 0 && NAMES.every((n) => LR.heldName(n) === (typeof n === 'string' && HOLD.sidOk(n))) && GOOD.every((n) => LR.heldName(n) && HOLD.sidOk(n)), 'the name becomes part of a path, so it passes the holder\'s own rule first: any other is not held, and nothing is read for it (RED: a copy that does not look reads outside that folder)', { odd, askedOdd, askedAny }],
    [piped === 0 && pipe.state === 'unread' && !after.root, 'a pipe under the mark\'s name is not waited on; and once the program is over, with its mark gone, no program is told', { piped, pipe, after }],
  ];
});
leg('the sweep', async () => {
  // a start takes marks of thirty days whose program is over. With no holder program the client's record alone says whether it lives: here, this suite's own number
  const one = async (tag, texts) => {
    const w = home('sweep-' + tag), then = new Date(Date.now() - 40 * 86400e3), over = `1999999999\nl5\n${PI.bootIdOf()}\n`, sids = ['sw-lives', 'sw-over', 'sw-young'];
    w.plant('sw-lives', { bare: '', 'w.5': w.record(process.pid) }); for (const s of ['sw-over', 'sw-young']) w.plant(s, { bare: '', 'w.5': over }); for (const s of ['sw-lives', 'sw-over']) fs.utimesSync(w.mark(s), then, then);
    const e = await w.start('sw-new', '', { texts, bare: true, line: ':' }).end; return { code: e.code, left: sids.map((s) => fs.existsSync(w.mark(s))) };
  };
  const [g, r] = await Promise.all([one('real'), one('red', { ...T, START: anchored(T.START, 'bare) vs_hold_lived || vs_hold_rm;;', 'bare) vs_hold_rm;;', 'a living one swept too') })]);
  return [[g.code === OVER && J(g.left) === '[true,false,true]' && J(r.left) === '[false,false,true]', 'THE START\'S SWEEP takes a mark of forty days whose program is over and keeps one whose program still lives with no holder: its record is the only one; RED (swept by its age alone, a copy): that record is gone', { g, r }]];
});
leg('no holder, said', async () => {
  // THE WINDOW'S WORDS where no dtach is: whose shell it is, which system and which package manager are stand-ins first on the PATH. Each manager
  // notes it if it is ever run: VibeSpace installs no program of another maker by itself, it only looks whether one is there
  const at = async (name, { uid = 1000, system = 'Linux', managers = [], folder = false, ends = false, texts } = {}) => {
    const w = home('says-' + name), sid = 'says-' + name, d = path.join(w.H, 'first');
    const tool = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `#!/bin/sh\n${t}\n`, { mode: 0o755 }); };
    tool(path.join(d, 'id'), `echo ${uid}`); tool(path.join(d, 'uname'), `echo ${system}${ends ? `; rm -rf "$HOME/.vibespace/hold/${sid}"` : ''}`);   // `ends`: its end asked for while it looks (STOP's BARE takes the mark away)
    for (const m of managers) tool(path.join(d, m), `echo ${m} >> "$HOME/asked"`);
    if (folder) tool(path.join(w.H, 'homebrew/bin/brew'), 'echo brew >> "$HOME/asked"');
    const e = await w.start(sid, '', { texts, bare: true, env: { PATH: `${d}:${TOOLS}` }, line: `echo THE_FIRST_LINE; cp "$HOME/.vibespace/hold/${sid}/bare" "$HOME/bare"` }).end;
    return { out: e.out, code: e.code, first: e.out.split('THE_FIRST_LINE').length === 2, asked: fs.existsSync(w.file('asked')), bare: lines(w.file('bare')).join(), left: fs.existsSync(w.mark(sid)) };
  };
  /** the whole line a window shows, and nothing behind the command: a person copies it. Before the program's own first line */
  const shown = (r, text) => { const whole = `\r\n\u001b[33m[vibespace] ${text}\u001b[0m\r\n`, i = r.out.indexOf(whole); return i >= 0 && r.out.indexOf(whole, i + 1) < 0 && r.first && i < r.out.indexOf('THE_FIRST_LINE'); };
  const cmd = (r, c) => shown(r, HOLD.WORDS.noDtach + (c ? `: ${c}` : '.')) && said(r.out, 'windows') === 0;
  const NOTSAID = { ...T, START: anchored(T.START, /  if \[ \$vs_ok = windows \][^\n]*\n/, '', 'the window\'s words cut') };
  const ROOTBREW = { ...T, START: anchored(T.START, '    if [ "$vs_pm" = brew ] && [ $vs_who = root ]; then continue; fi\n', '', 'Homebrew not passed over for root') };
  const LOOK = `  if vs_hold_given_up; then vs_hold_say "$W_STOPPED"; exit ${HOLD.OVER.stopped}; fi\n`, FIRST = { ...T, START: anchored(T.START, `  vs_dtach_how\n${LOOK}`, `${LOOK}  vs_dtach_how\n`, 'the last look before the machine is looked over') };
  const [none, apt, aptRoot, dnf, yum, brew, brewFolder, brewRoot, win, cut, rootRed, pacman, ends, endsRed] = await Promise.all([at('none'), at('apt', { managers: ['apt-get'] }), at('apt-root', { uid: 0, managers: ['apt-get'] }), at('dnf', { managers: ['dnf', 'yum'] }), at('yum', { managers: ['yum'] }),
    at('brew', { managers: ['brew', 'apt-get'] }), at('brew-folder', { folder: true, managers: ['apt-get'] }), at('brew-root', { uid: 0, managers: ['brew', 'dnf'] }), at('windows', { system: 'MINGW64_NT-10.0-22631', managers: ['apt-get'] }), at('cut', { managers: ['apt-get'], texts: NOTSAID }), at('root-red', { uid: 0, managers: ['brew', 'dnf'], texts: ROOTBREW }),
    at('pacman', { managers: ['pacman'] }), at('ends', { managers: ['apt-get'], ends: true }), at('ends-red', { managers: ['apt-get'], ends: true, texts: FIRST })]);
  const all = { none, apt, aptRoot, dnf, yum, pacman, brew, brewFolder, brewRoot, win };
  return [
    [cmd(none, '') && cmd(apt, 'sudo apt-get install -y dtach') && cmd(aptRoot, 'apt-get install -y dtach') && cmd(dnf, 'sudo dnf install -y dtach') && cmd(yum, 'sudo yum install -y dtach') && cmd(pacman, 'sudo pacman -S --noconfirm dtach'), 'A MACHINE WITHOUT dtach SAYS SO BEFORE THE PROGRAM\'S FIRST LINE, once, with the command of the package manager found there and nothing behind it; for root without sudo; where none is found, the sentence without a command', all],
    [cmd(brew, 'brew install dtach') && cmd(brewFolder, 'brew install dtach') && cmd(brewRoot, 'dnf install -y dtach'), 'Homebrew first, by the PATH or in its own folder, never with sudo; a root shell is told of the next one (Homebrew refuses root)', all],
    [shown(win, HOLD.WORDS.windows) && said(win.out, 'noDtach') === 0 && win.bare === 'windows' && apt.bare === '', 'on Windows it says plainly that the program ends with the connection: there is no dtach to install, and the mark keeps that for the way back', { win, apt }],
    [Object.values(all).every((r) => r.first && r.code === OVER && !r.asked && !r.left), 'in each of them the program ran once, its end was its window\'s, and NO PACKAGE MANAGER WAS RUN', all],
    [cut.first && saidNone(cut.out) && cmd(rootRed, ''), 'RED (the words cut, a copy): the program runs and its window says nothing; RED (Homebrew not passed over for root, a copy): root is left without a command', { cut, rootRed }],
    [ends.code === OVER && !ends.first && said(ends.out, 'stopped') === 1 && said(ends.out, 'noDtach') === 0 && endsRed.first, 'ITS END ASKED FOR WHILE THE MACHINE IS LOOKED OVER: the start line does not run and the window says so; RED (the last look taken before that, a copy): the program runs though its end was asked for', { ends, endsRed }],
  ];
});
leg('a mark taken', async () => {
  const w = home('taken'), M1 = w.mark('t-gone'), M2 = w.mark('t-there'), M3 = w.mark('t-red'), as = (sid) => ({ env: { VS_HOLD_LINE: `echo $$ >> "$HOME/ran-${sid}"` } });
  fs.mkdirSync(M2, { recursive: true });
  const RED = anchored(INNER, '[ -d "$M" ] && [ ! -e "$M/stop" ] && [ ! -e "$M/left" ] || exit 1\n', '', 'the last look cut');
  const [a, b, c] = await Promise.all([w.run(INNER, [M1], as('t-gone')).end, w.run(INNER, [M2], as('t-there')).end, w.run(RED, [M3], as('t-red')).end]);
  // THE END ASKED FOR BEFORE THE START: nothing on record there yet. The answer is «nothing», the word is left for a start still on its way
  const none = await w.stop('t-early'), late = await w.start('t-early').end;
  const NOWORD = { ...T, STOP: anchored(T.STOP, 'mkdir -p "$M" && : > "$M/stop"', ':', 'the word left behind cut') };
  const noneR = await w.stop('t-early-red', { texts: NOWORD }), lateR = w.start('t-early-red'); const ranR = await waitFor(() => w.ran('t-early-red').length === 1); w.put('stop-t-early-red'); await lateR.end;
  // …the mark made, the program not on record yet: the program's first process meets the word
  w.plant('t-mid', {}); const mid = await w.stop('t-mid'), midRun = await w.run(INNER, [w.mark('t-mid')], as('t-mid')).end;
  // …and a record that comes BETWEEN the first look and the word: looked for again after the word, so the living program is found and ended
  const between = async (sid, cut) => {
    const p = w.run(w.line(sid), []); await waitFor(() => w.ran(sid).length === 1); w.put('early-' + sid, w.record(w.ran(sid)[0])); w.plant(sid, {});
    const text = anchored(T.STOP, '&& : > "$M/stop" ) 2>/dev/null; vs_hold_state; [ -z', `&& : > "$M/stop" ) 2>/dev/null; cp "$HOME/early-$S" "$M/p"; ${cut ? '' : 'vs_hold_state; '}[ -z`, 'a record that comes between');
    const r = await w.stop(sid, { texts: { ...T, STOP: text } }), left = alivePid(w.ran(sid)[0]); w.put('stop-' + sid); await p.end; return { a: r.a, left };
  };
  const [bt, btR] = [await between('t-between', false), await between('t-between-red', true)];
  // …the same where the answer lets the program live (no birth on its record): the word is taken back, or its later end would read «before it started»
  const taken = async (sid, back) => {
    const p = w.run(w.line(sid), []); await waitFor(() => w.ran(sid).length === 1); w.put('early-' + sid, `${w.ran(sid)[0]}\n\n\n`); w.plant(sid, {});
    const text = anchored(T.STOP, '&& : > "$M/stop" ) 2>/dev/null; vs_hold_state; ' + (back ? '[ -z' : '[ -z "$P" ] || rm -f "$M/stop" 2>/dev/null; fi'), '&& : > "$M/stop" ) 2>/dev/null; cp "$HOME/early-$S" "$M/p"; vs_hold_state; ' + (back ? '[ -z' : 'fi'), 'a record with no birth that comes between');
    const r = await w.stop(sid, { texts: { ...T, STOP: text } }), word = fs.existsSync(w.mark(sid, 'stop')); w.put('stop-' + sid); await p.end; return { a: r.a, word };
  };
  const [tk, tkR] = [await taken('t-word', true), await taken('t-word-red', false)];
  // …and the word of a window that gave its start up is no Terminate's: each stops the program's first process, on the road without a holder too
  w.plant('t-left', { left: '' }); const leftRun = await w.run(INNER, [w.mark('t-left')], as('t-left')).end;
  const GIVEN = anchored(T.START, '( umask 077; : > "$M/bare" ) 2>/dev/null\n', 'rm -rf "$M"\n', 'the mark taken while a start with no holder program is on its way');
  const bareGone = await w.start('t-bare', '', { bare: true, texts: { ...T, START: GIVEN } }).end, bareRed = await w.start('t-bare-red', '', { bare: true, line: w.line('t-bare-red', 'echo > "$HOME/stop-t-bare-red"; '), texts: { ...T, START: anchored(GIVEN, '[ ! -d "$M" ] || [ -e "$M/stop" ]', '[ -e "$M/stop" ]', 'the mark not looked for') } }).end;
  // …the same for a way back that stopped looking for a start: it leaves the word, then looks again
  const slow = async (sid, cut) => {
    const p = w.run(w.line(sid), []); await waitFor(() => w.ran(sid).length === 1); w.put('early-' + sid, w.record(w.ran(sid)[0])); w.plant(sid, {});
    const text = anchored(T.AGAIN, '    ( umask 077; : > "$M/left" ) 2>/dev/null; vs_hold_state\n', `    ( umask 077; : > "$M/left" ) 2>/dev/null; cp "$HOME/early-$S" "$M/p"${cut ? '' : '; vs_hold_state'}\n`, 'a record that comes after the last look');
    const e = await w.again(sid, { texts: { ...T, AGAIN: text } }).end, left = alivePid(w.ran(sid)[0]), files = ['p', 'left'].map((f) => fs.existsSync(w.mark(sid, f))); w.put('stop-' + sid); await p.end; return { e, left, files };
  };
  const [sl, slR] = [await slow('t-slow', false), await slow('t-slow-red', true)];
  return [
    [a.code === 1 && w.ran('t-gone').length === 0 && b.code === 0 && w.ran('t-there').length === 1, 'A MARK TAKEN AWAY BEFORE THE PROGRAM\'S FIRST LINE (a window that already said «nothing was started»): the start line does not run; with its mark there it does', { a, b }],
    [c.code === 0 && w.ran('t-red').length === 1, 'RED (that look cut, a copy): it runs with no window and no record', c],
    [none.a?.answer === 'NONE' && late.code === OVER && said(late.out, 'stopped') === 1 && w.ran('t-early').length === 0 && w.calls('t-early').length === 0 && mid.a?.answer === 'NONE' && midRun.code === 1 && w.ran('t-mid').length === 0, 'A TERMINATE THAT COMES BEFORE THE START: a start that arrives after it runs nothing and says so; one already past its mark stops at its own last look', { none, late, mid, midRun }],
    [noneR.a?.answer === 'NONE' && ranR, 'RED (no word left behind, a copy): the program starts after its Terminate was confirmed — nobody\'s window, billed', { noneR }],
    [sl.e.code === HOLD.EXIT_NO_ROAD && said(sl.e.out, 'unstarted') === 0 && sl.left && J(sl.files) === '[true,false]' && slR.e.code === OVER && said(slR.e.out, 'unstarted') === 1 && slR.left && J(slR.files) === '[false,false]', 'A START SLOWER THAN THE WAY BACK\'S LOOKS is not given up: the word is left first, the record looked for again, and the living program found (this scene plants no socket for it, so the way back ends as «no road», never as «nothing was started»); RED (no second look, a copy): «before the program had started» of a living program, its record taken away', { sl, slR }],
    [bt.a?.answer === 'ENDED' && !bt.left && btR.a?.answer === 'NONE' && btR.left, 'a record that comes between the look and the word is found by the second look and ended; RED (one look, a copy): «nothing there» of a living program', { bt, btR }],
    [tk.a?.answer === 'NOBIRTH' && !tk.word && tkR.a?.answer === 'NOBIRTH' && tkR.word, 'a Terminate that lets a program live takes its word back; RED (left behind, a copy): that program\'s later end reads «ended before it had started»', { tk, tkR }],
    [leftRun.code === 1 && w.ran('t-left').length === 0 && bareGone.code === OVER && w.ran('t-bare').length === 0 && said(bareGone.out, 'stopped') === 1 && said(bareGone.out, 'noDtach') === 0 && w.ran('t-bare-red').length === 1, 'A WINDOW THAT GAVE ITS START UP stops it too, by a word of its own; on a machine with no holder program a mark taken away stops the start as well; RED (that not looked for, a copy): the line runs with no window', { leftRun, bareGone, bareRed }],
  ];
});
leg('the end', async () => {
  const w = home('end');
  const plain = w.start('e-plain'), hard = w.start('e-hard', '', { line: w.line('e-hard', 'trap "" HUP TERM; ') });
  const formed = await waitFor(() => ['e-plain', 'e-hard'].every((s) => w.ran(s).length === 1 && w.attached(s) === 1 && fs.existsSync(w.mark(s, 'p'))));
  const [a, b] = await Promise.all([w.stop('e-plain'), w.stop('e-hard')]);
  const [ea, eb] = await Promise.all([plain.end, hard.end]);
  // a stranger this suite started, whose pid a mark names with another birth (what a reused pid is), or with none; two of a CLI no lock names
  const line = (sid) => w.run(w.line(sid), []), str = ['s-reused', 's-red', 's-nobirth', 's-kept', 's-unkept', 's-far'], kids = str.map(line);
  const kept0 = net.createServer((c) => c.destroy()); await new Promise((r) => kept0.listen(path.join(SOCKS, 's-kept'), r));   // its holder's socket is there; s-far's is not
  await waitFor(() => str.every((s) => w.ran(s).length === 1));
  w.plant('s-reused', { p: `${kids[0].ch.pid}\nl1\n${PI.bootIdOf()}\n` }); w.plant('s-red', { p: `${kids[1].ch.pid}\nl1\n${PI.bootIdOf()}\n` }); w.plant('s-nobirth', { p: `${kids[2].ch.pid}\n\n\n` });
  w.plant('s-kept', { p: w.record(kids[3].ch.pid), c: 'conv-k\n' }); w.plant('s-unkept', { p: w.record(kids[4].ch.pid) }); w.plant('s-far', { p: w.record(kids[5].ch.pid), c: 'conv-k\n' });
  w.plant('s-dead', { p: `1999999999\nl5\n${PI.bootIdOf()}\n` }); w.plant('s-bare', { bare: '' });
  const ALLYES = { STOP: anchored(T.STOP, "H=\"$HOME/.vibespace/hold\"\n", "H=\"$HOME/.vibespace/hold\"\nvs_same_proc() { VS_SAME_WHY=same; kill -0 \"$1\" 2>/dev/null; }\n", 'the proof of birth cut') };
  const [reused, red, nobirth, dead, bare, none, kept, unkept, far] = await Promise.all([w.stop('s-reused'), w.stop('s-red', { texts: ALLYES }), w.stop('s-nobirth'), w.stop('s-dead'), w.stop('s-bare'), w.stop('s-none'), w.stop('s-kept', { unfound: true }), w.stop('s-unkept', { unfound: true }), w.stop('s-far', { unfound: true })]);
  const left = kids.map((k) => alivePid(k.ch.pid)), silent = await w.stop('s-nobirth', { texts: { ...T, STOP: anchored(T.STOP, 'vs_hold_unread && echo "VS-HOLD-CLIENT UNREAD"', ':', 'what could not be judged not said') } }); kept0.close();
  return [
    [formed && a.a?.answer === 'ENDED' && b.a?.answer === 'ENDED' && ea.code === OVER && eb.code === OVER && !fs.existsSync(w.mark('e-plain')) && !fs.existsSync(w.mark('e-hard')) && saidNone(ea.out + eb.out), 'THE END ASKED FOR: a program ends at its hangup; one that takes neither a hangup nor a stop is ended by force; the answer names it, the window is over, the mark is gone', { a, b, ea, eb }],
    [reused.a?.answer === 'RECYCLED' && reused.a.pid === kids[0].ch.pid && left[0] && !fs.existsSync(w.mark('s-reused')) && HOLD.stopped(reused.a), 'A PID WHOSE BIRTH DIFFERS IS NEVER SIGNALLED: the recorded program is gone, the process with its number lives on', { reused, left }],
    [red.a?.answer === 'ENDED' && !left[1], 'RED (the proof answers yes to all, a copy): that other process is ended', { red, left }],
    [nobirth.a?.answer === 'NOBIRTH' && nobirth.a.pid === kids[2].ch.pid && left[2] && fs.existsSync(w.mark('s-nobirth')) && !HOLD.stopped(nobirth.a), 'a record with no birth: said by name, not signalled, its mark kept', { nobirth, left }],
    [nobirth.a?.unread === true && [a, dead, reused].every((x) => x.a && x.a.unread === undefined) && silent.a?.answer === 'NOBIRTH' && silent.a.unread === undefined, 'A STOP SAYS, beside its answer, that it could not judge whether a client was left there (no record of one); where it could, or the program is over, it does not; RED (not said, a copy): the hub never learns it', { nobirth, silent }],
    [kept.a?.answer === 'KEPT' && left[3] && fs.existsSync(w.mark('s-kept')) && !HOLD.stopped(kept.a) && unkept.a?.answer === 'ENDED' && !left[4] && far.a?.answer === 'ENDED' && !left[5], 'asked to end only what no Resume could find: a program with its conversation\'s id on record is kept while a client can still reach it; one without that id, or whose socket is gone, is ended', { kept, unkept, far, left }],
    [dead.a?.answer === 'GONE' && bare.a?.answer === 'BARE' && none.a?.answer === 'NONE' && [dead, bare, none].every((x) => HOLD.stopped(x.a)) && HOLD.parseStop('nothing of ours') === null && !HOLD.stopped(null), 'a dead one, one that ran unheld, nothing on record: three answers, none of them a refusal; no line of ours is no answer', { dead, bare, none }],
  ];
});
leg('found', async () => {
  const w = home('found'), sid = 'f-1', of = (o = {}) => J({ live: [], lost: [], unread: [], noid: ['f-new'], ...o }), L4 = (x) => J(x && { live: x.live, lost: x.lost, unread: x.unread, noid: x.noid });
  const a = w.start(sid, 'conv-f'), n = w.start('f-new'); const formed = await waitFor(() => [sid, 'f-new'].every((s) => w.attached(s) === 1 && fs.existsSync(w.mark(s, 'p')) && w.ran(s).length === 1));
  w.plant('f-dead', { c: 'conv-d\n', p: '1999999999\nl5\n\n' });
  // THE SNAPSHOT'S READ of the same marks (主开发 r16717, src/discovery-facts.js heldProgramsOf): what the card shows a way back to. Its sockets by the product's own names, links to this scene's
  const seen = (lib = DF) => ((lib.heldProgramsOf(w.H, { sockDir: ROADS }) || {}).holds || [{ sid: 'not read' }]), ROADS = path.join(ROOT, 'roads'), names = (l) => l.map((h) => h.sid).sort().join(), known = (r) => [...r.live, ...r.noid].sort().join();
  fs.mkdirSync(ROADS); for (const s of [sid, 'f-new', 'f-dead', 'f-nobirth', 'f-orph', 'f-again']) fs.symlinkSync(path.join(SOCKS, s), path.join(ROADS, 'vs-' + s)); fs.symlinkSync(path.join(SOCKS, 'f-new'), path.join(ROADS, 'vs-f-bare'));
  const DFS = read('src/discovery-facts.js'), CARD = {};
  const byId = await w.find('conv-f'), other = await w.find('conv-x'), dead = await w.find('conv-d'); CARD.all = [seen(), known(byId)]; CARD.born = CARD.all[0].map((h) => lines(w.mark(h.sid, 'p'))[1]);   // its mark goes with it, below
  const lock = w.file(`.claude/sessions/${w.ran(sid)[0]}.json`); fs.mkdirSync(path.dirname(lock), { recursive: true }); fs.writeFileSync(lock, J({ sessionId: 'conv-g' }));
  const moved = await w.find('conv-g'), left = await w.find('conv-f'), noLocks = await w.find('conv-f', '');
  // the same file, older than the program's own record: an earlier process of that number left it
  const hour = new Date(Date.now() - 3600e3), OLDLOCK = { ...T, FIND: anchored(T.FIND, ' && ! [ "$M/p" -nt "$f" ]', '', 'a lock file\'s age not read') };
  fs.utimesSync(lock, hour, hour); const stale = await w.find('conv-g'), staleF = await w.find('conv-f'), staleR = await w.find('conv-g', '.claude/sessions', OLDLOCK); fs.utimesSync(lock, new Date(), new Date());
  fs.renameSync(path.join(SOCKS, sid), path.join(SOCKS, sid + '.away'));
  CARD.away = names(seen());
  const lostRoad = await w.find('conv-g'), e = await lost(w, a, sid), noRoad = await w.again(sid).end, kept = fs.existsSync(w.mark(sid));
  w.plant('f-nobirth', { c: 'conv-n\n', p: `${process.pid}\n\n\n` });
  const unread = await w.find('conv-n');
  // a program that outlived its holder: its socket is still there, and nobody serves it. Beside it one whose holder lives
  const orphan = w.run(w.line('f-orph'), []), sv = net.createServer((c) => { c.on('error', () => { }); c.resume(); }); await waitFor(() => w.ran('f-orph').length === 1); await new Promise((r) => sv.listen(path.join(SOCKS, 'f-orph'), r));
  const rec = w.record(orphan.ch.pid), GONEH = '1999999999\nl5\n', NOHOLDER = { ...T, FIND: anchored(T.FIND, '[ -S "$K" ] && [ -O "$K" ] && vs_hold_held;', '[ -S "$K" ] && [ -O "$K" ];', 'the holder not looked at') };
  w.plant('f-orph', { c: 'conv-o\n', p: rec + GONEH }); CARD.orph = [names(seen()), names(seen(M.load('src/discovery-facts.js', anchored(DFS, " || (hp && ht && ['gone', 'zombie', 'pid-recycled'].includes(PI.tokenVerdict(Number(hp), ht, boot)))", '', 'its holder not asked'), 'noholder')))]; const orph = await w.find('conv-o'), orphR = await w.find('conv-o', '.claude/sessions', NOHOLDER), orphBack = await w.again('f-orph').end;
  w.plant('f-orph', { p: rec + w.record(process.pid).split('\n').slice(0, 2).join('\n') + '\n' }); const heldOk = await w.find('conv-o'); CARD.held = [names(seen()), known(heldOk)];
  // a number used again under a holder's name, and a program nothing holds: neither has a way back
  w.plant('f-again', { p: `${process.pid}\nl5\n\n` }); w.plant('f-bare', { bare: '', p: rec }); fs.symlinkSync(path.join(SOCKS, 'f-orph'), path.join(SOCKS, 'f-again'));
  CARD.odd = [names(seen()), names(seen(M.load('src/discovery-facts.js', anchored(DFS, "PI.tokenVerdict(pid, start, boot) !== 'same' || ", '', 'its birth not read'), 'nobirthread')))];
  const none = home('held-none'), shut = home('held-shut'), many = home('held-many'); fs.mkdirSync(path.join(shut.H, '.vibespace')); fs.writeFileSync(path.join(shut.H, '.vibespace/hold'), ''); for (let i = 0; i <= DF.HELD_MARKS_MAX; i++) fs.mkdirSync(many.mark('m-' + i), { recursive: true });
  CARD.folders = [none, shut, many].map((x) => DF.heldProgramsOf(x.H, { sockDir: ROADS }));
  // a pipe under a mark's name: read as nothing, and the read does not wait for somebody to write into it
  const pipe = home('held-pipe'); fs.mkdirSync(pipe.mark('p-1'), { recursive: true }); fs.symlinkSync(path.join(SOCKS, 'f-new'), path.join(ROADS, 'vs-p-1')); CARD.made = spawnSync('mkfifo', [pipe.mark('p-1', 'p')], { timeout: 5000 }).status; CARD.pipe = CARD.made === 0 ? DF.heldProgramsOf(pipe.H, { sockDir: ROADS }) : 'the pipe was not made';
  w.put('stop-f-orph'); await orphan.end; sv.close();
  w.put('stop-' + sid); w.put('stop-f-new'); await n.end;
  return [
    [formed && L4(byId) === of({ live: [sid] }) && L4(other) === of() && L4(dead) === of() && String(byId.pids[sid]) === w.ran(sid)[0] && String(byId.pids['f-new']) === w.ran('f-new')[0], 'THE HOLDER OF A CONVERSATION: found by the id it was started to resume, with its program\'s pid; another conversation, or a program that is over: not found. A program whose conversation nobody can tell is NAMED as that, whatever was asked', { byId, other, dead }],
    [L4(stale) === of() && L4(staleF) === of({ live: [sid] }) && L4(staleR) === of({ live: [sid] }), 'A LOCK FILE OLDER THAN THE PROGRAM\'S OWN RECORD was left by an earlier process of that number: it says nothing of this one; RED (its age not read, a copy): a Resume of that conversation would attach to somebody else\'s program', { stale, staleF, staleR }],
    [L4(orph) === of({ lost: ['f-orph'] }) && orphBack.code === HOLD.EXIT_NO_ROAD && L4(heldOk) === of({ live: ['f-orph'] }) && L4(orphR) === of({ live: ['f-orph'] }), 'A PROGRAM THAT OUTLIVED ITS HOLDER is «lost» though its socket is still there, and the way back says there is no road (77); with its holder alive it is found; RED (the holder not looked at, a copy): «living», and a window that would try to attach for ever', { orph, orphBack, heldOk, orphR }],
    [L4(moved) === of({ live: [sid] }) && L4(left) === of() && L4(noLocks) === of({ live: [sid] }), 'the CLI\'s own lock file of the held pid decides where that CLI writes one: the conversation it changed to is found, the one it left is not; for a CLI that writes none no such file is read', { moved, left, noLocks }],
    [L4(lostRoad) === of({ lost: [sid] }) && e.code === HOLD.EXIT_CLIENT_LOST && noRoad.code === HOLD.EXIT_NO_ROAD && said(noRoad.out, 'noRoad') === 1 && kept, 'a living program whose socket is gone is «lost», never «none»: no client can reach it, and a start beside it would be a second one; the way back says so (77) and keeps its mark', { lostRoad, noRoad }],
    [names(CARD.all[0]) === 'f-1,f-new' && CARD.all[1] === 'f-1,f-new' && J(CARD.all[0].map((h) => [String(h.pid) === w.ran(h.sid)[0], h.start, h.conv])) === J(CARD.all[0].map((h, i) => [true, CARD.born[i] || 'no birth', h.sid === sid ? 'conv-f' : ''])) && CARD.held.every((x) => x === 'f-new,f-orph'), 'WHAT THE MACHINE TELLS ITS CARDS is what a press then meets: the holders its snapshot names, off the marks the start line itself made, are the ones the look above finds living, each with its program\'s pid, birth and conversation', CARD],
    [CARD.away === 'f-new' && CARD.orph[0] === 'f-new' && CARD.odd[0] === 'f-new,f-orph' && /sockDir = '\/tmp'/.test(DF.heldProgramsOf) && J(CARD.folders) === '[{"holds":[],"left":0},null,{"holds":[],"left":1}]', 'no way back is told of: a program whose socket is gone, one that outlived its holder, a number used again, one nothing holds; no such folder is «none», one that cannot be read says nothing, past two hundred the oldest are counted, not read', CARD],
    [CARD.made === 0 && J(CARD.pipe) === '{"holds":[],"left":0}' && DFS.includes('return fs.statSync(f).isFile() ? readHeadText(f, HELD_FILE_MAX)'), 'a pipe where a mark should be names nobody, and never holds the machine\'s whole list', [CARD.made, CARD.pipe]],
    [CARD.orph[1] === 'f-new,f-orph' && CARD.odd[1] === 'f-again,f-new,f-orph', 'RED, each a copy: its holder not asked, its birth not read ⇒ a card would lead to a program no client can reach, or to somebody else\'s', CARD],
    [L4(unread) === of({ unread: ['f-nobirth'] }) && unread.pids['f-nobirth'] === process.pid && HOLD.parseFind('VS-HOLD-FIND LIVE f-1\n') === null, 'one that cannot be judged is «unread»; a scan that did not reach its end is no answer', unread],
  ];
});
for (const { rows } of await Promise.all(partOne)) for (const r of rows) ok(...r);
{
  const TOLD = Object.keys(HOLD.OVER), agrees = ({ n, out }) => { const o = HOLD.overOf(n), word = o && o.word, says = TOLD.filter((k) => said(out, k) > 0); return word ? says.join() === word && said(out, word) === 1 : says.length === 0; };
  const met = ENDS.map((e) => HOLD.overOf(e.n)?.word || null), missed = TOLD.filter((k) => !met.includes(k)), odd = ENDS.filter((e) => !agrees(e)).map((e) => [e.n, e.out.slice(-160)]), numbers = Object.values(HOLD.OVER);
  const w = home('number'), SWAP = { ...T, AGAIN: anchored(T.AGAIN, `vs_hold_say "$W_GONE"; vs_hold_rm; exit ${HOLD.OVER.gone}`, `vs_hold_say "$W_GONE"; vs_hold_rm; exit ${HOLD.OVER.ended}`, 'one sentence under another\'s number') };
  const [own1, red] = await Promise.all([w.again('n-1').end, w.again('n-2', { texts: SWAP }).end]);
  ok(J(HOLD.OVER) === '{"ended":81,"endedBare":82,"gone":83,"unstarted":84,"stopped":85,"unchecked":86,"noRoad":87}' && TOLD.filter((k) => !HOLD.overOf(HOLD.OVER[k]).ended).join() === 'unchecked,noRoad' && !numbers.some((n) => [0, 1, HOLD.EXIT_ENDED, HOLD.EXIT_CLIENT_LOST, HOLD.EXIT_NO_ROAD].includes(n)) && missed.length === 0 && odd.length === 0 && agrees(own1) && own1.n === HOLD.OVER.gone && !agrees(red) && said(red.out, 'gone') === 1,
    'WHY A WINDOW IS OVER: each of the seven sentences that end one is said with a number of its own, and none with another\'s, in every run above, and the numbers are the ones a window\'s config on disk already holds: never another; a program that ended in front of its window, or a client lost, says none; RED (one sentence under another\'s number, a copy): the window\'s page would name another cause', { runs: ENDS.length, missed, odd: odd.slice(0, 3), own1, red });
}
{
  const s = HOLD.startSpec({ sid: 'x-1', conversationId: 'conv', command: 'THE-LINE $(cat f)' }), a = HOLD.againSpec({ sid: 'x-1' }), f = HOLD.findSpec({ conversationId: 'conv', locks: '.x' }), u = HOLD.stopSpec({ sid: 'x-1', unfound: true });
  let bad = 0; for (const sid of ['', '../x', 'a b', "a'b", 'x'.repeat(65)]) { try { HOLD.againSpec({ sid }); } catch { bad++; } }
  ok(J(s.args) === J(['-c', LAUNCH, 'sh', HOLD._texts.START, 'x-1', 'conv', INNER, 'THE-LINE $(cat f)']) && !J(a).includes('THE-LINE') && a.args.length === 4 && J(f.args.slice(3)) === '["conv",".x"]' && J(u.args.slice(3)) === '["x-1","unfound"]' && J(HOLD.stopSpec({ sid: 'x-1', gone: true }).args.slice(3)) === '["x-1","","gone"]' && bad === 5 && !/dtach["' ]+-A|"\$DT" -A/.test(Object.values(HOLD._texts).join('\n')),
    'every value is an argument of a fixed text, the way back holds no start command, an id of any other shape is refused, and no text holds the attach-or-start form', { n: s.args.length, bad });
}

// ── ② THE ATTACH OVER THE REAL BRIDGE ────────────────────────────────────────────────────────────────────────────────────────────────
console.log('② the attach over the real bridge: what may be sent, and the code each end reads as');
const ATT = path.join(REPO, 'src/agentd/attach-cli.js');
const hubSeen = [];
const hub = http.createServer((req, res) => {
  const who = String(req.headers.authorization || '').replace('Bearer vsst_fixture_', ''), st = Number(who.split('-')[0]) || 200; hubSeen.push(who);
  res.writeHead(st, { 'content-type': 'application/json' });
  res.end(st === 200 ? JSON.stringify({ ok: true, token: TOKEN }) : st === 423 ? JSON.stringify({ ok: false, code: 'vault_locked', error: 'x' }) : st === 401 ? JSON.stringify({ ok: false, code: 'unauthorized' }) : st === 500 ? JSON.stringify({ ok: false, code: 'error', error: 'a fault here' }) : 'no json');   // a 500 of this hub names a code too
});
await new Promise((r) => hub.listen(0, '127.0.0.1', r));
const HUB = hub.address().port, DEAD = await deadPort();
let an = 0;
async function attach(how, { attempt = null, status = 200, port = HUB, cfg = {}, script = ATT, Bridge = DialSessionBridge, paired = null, tokenFor = () => TOKEN } = {}) {
  const sid = `at-${++an}`, opens = [], f = path.join(ROOT, sid + '.json');
  const bridge = new Bridge({ deviceForDial: machine(how, opens), hostTokenFor: tokenFor, log() { }, paired });
  const tcp = { port: await bridge.ensure({ sid, deviceId: 'd-' + sid }) };
  const spec = (cmd) => ({ cmd, args: [], cwd: '/', env: {}, cols: 80, rows: 24 });
  fs.writeFileSync(f, JSON.stringify({ tcp, hub: { port }, sid, version: '0', hold: { sid, resumable: true }, pty: spec('THE-START'), again: spec('THE-WAY-BACK'), ...cfg }), { mode: 0o600 });
  const who = `${status}-${sid}`;
  const ch = spawn(process.execPath, [script, '--config', f], { env: { PATH: process.env.PATH, VIBESPACE_SESSION_TOKEN: 'vsst_fixture_' + who, ...(attempt === null ? {} : { VIBESPACE_REMOTE_ATTEMPT: String(attempt) }) }, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = ''; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', () => { });
  let late = false; const t = setTimeout(() => { late = true; endChild(ch); }, 15000);
  const code = await new Promise((r) => ch.on('close', (c) => r(c))); clearTimeout(t);
  const why = bridge.whyOver(sid); bridge.close(sid);
  return { code: late ? 'never ended' : code, opens, out: out.trim(), asked: hubSeen.includes(who), why };
}
{
  const LINK = err(null, 'device link lost before session opened'), OLD = { again: undefined, hold: undefined }, CHAT = { pty: undefined, again: undefined, spawn: { cmd: 'x', args: [], cwd: '/' } };
  const BRD = read('src/dial-session-bridge.js'), ATTS = read('src/agentd/attach-cli.js');
  const noDeath = M.load('src/dial-session-bridge.js', anchored(BRD, 'handle.onExit = (code) => { if (code === -1) {', 'handle.onExit = (code) => { if (false) {', 'a dead link read as an exit'), 'exit').DialSessionBridge;
  const noWait = M.load('src/dial-session-bridge.js', anchored(BRD, "!sent ? 'machine-away' :", '!sent ? null :', 'no failure named a wait'), 'nowait').DialSessionBridge;
  const noBack = M.load('src/dial-session-bridge.js', anchored(BRD, "back ? 'not-attached' : null;", 'null;', 'a way back that failed ends the window'), 'noback').DialSessionBridge;
  const anyEnd = M.write('src/agentd/attach-cli.js', anchored(ATTS, 'process.exit(!cfg.hold || HOLD_OVER.includes(msg.code) ? 0 :', 'process.exit(true ? 0 :', 'any end taken for the window\'s'), 'anyend');
  const byWord = M.write('src/agentd/attach-cli.js', anchored(ATTS, "(r.code === 'no-hub' || (r.status >= 400 && r.status < 500))", "r.code !== 'hub-unreachable' && !/^http-5/.test(String(r.code))", 'the refusal read by its word'), 'byword');
  const always = M.write('src/agentd/attach-cli.js', anchored(ATTS, "const spec = attempt === '0' ? cfg.pty : cfg.again;", 'const spec = cfg.pty;', 'the start sent at every attach'), 'always');
  const keyEnds = M.load('src/dial-session-bridge.js', anchored(anchored(BRD, ' && c !== KEY_UNREAD', '', 'the key unread counted a refusal'), "code === KEY_UNREAD ? 'not-linked' : ", '', 'its wait cut'), 'keyends').DialSessionBridge;
  const allAway = M.write('src/agentd/attach-cli.js', anchored(anchored(ATTS, 'cfg.pty ? PTY_EXIT.NO_ROAD : PTY_EXIT.HUB_AWAY', 'PTY_EXIT.HUB_AWAY', 'a loopback refused read as the hub away'), 'ptySent ? PTY_EXIT.LINK_LOST : PTY_EXIT.NO_ROAD); }', 'ptySent ? PTY_EXIT.LINK_LOST : PTY_EXIT.HUB_AWAY); }', 'one closed at once too'), 'allaway');
  const other = net.createServer((c) => { c.on('error', () => { }); c.destroy(); }); await new Promise((r) => other.listen(0, '127.0.0.1', r)); const OTHERS = { tcp: { port: other.address().port } };   // another process on the window's port: it takes the call and hangs up
  const helloEnds = M.load('src/dial-session-bridge.js', anchored(BRD, "const locked = !e || !e.code || e.code === 'vault_locked';", 'const locked = true;', 'a link token unread told as an end'), 'helloends').DialSessionBridge, noToken = (code) => () => { throw err(code, 'THE LINK TOKEN IS NOT READ'); };
  const handsOn = M.load('src/dial-session-bridge.js', anchored(BRD, 'return o ? (o.ended ? EXIT_ENDED : EXIT_NO_ROAD) : code; };', 'return code; };', 'the holder\'s number handed on to the attach'), 'handson').DialSessionBridge;
  const refusals = [...REFUSALS], SHUT = { tcp: { port: DEAD } };
  const R = Object.fromEntries(await Promise.all(Object.entries({
    first: attach({ exit: OVER }), zero: attach({ exit: OVER }, { attempt: 0 }), back: attach({ exit: OVER }, { attempt: 2 }), client: attach({ exit: HOLD.EXIT_CLIENT_LOST }, { attempt: 1 }), noroad: attach({ exit: HOLD.EXIT_NO_ROAD }, { attempt: 1 }),
    signal: attach({ exit: 0 }, { attempt: 1 }), odd: attach({ exit: 3 }), signalRed: attach({ exit: 0 }, { attempt: 1, script: anyEnd }),
    alwaysRed: attach({ exit: OVER }, { attempt: 2, script: always }),
    worded: attach({ exit: HOLD.OVER.gone }, { attempt: 1 }), mayLive: attach({ exit: HOLD.OVER.unchecked }, { attempt: 1 }), wordedRed: attach({ exit: HOLD.OVER.gone }, { attempt: 1, Bridge: handsOn }),
    old: attach({ exit: 0 }, { attempt: 2, cfg: OLD }), oldFirst: attach({ exit: 3 }, { cfg: OLD }),
    hubDown: attach({}, { port: DEAD }), hub500: attach({}, { status: 500 }), hub503: attach({}, { status: 503 }), hub500Red: attach({}, { status: 500, script: byWord }), hub401: attach({}, { status: 401 }), hub423: attach({}, { status: 423 }), chat401: attach({}, { status: 401, cfg: CHAT }),
    away: attach({ dial: err('device-offline') }), awayNoCode: attach({ dial: err(null) }, { attempt: 3 }), vault: attach({ dial: err('vault_locked') }), awayRed: attach({ dial: err('device-offline') }, { Bridge: noWait }),
    dead: attach({ exit: -1 }), deadRed: attach({ exit: -1 }, { Bridge: noDeath }), opening: attach({ ready: LINK }), agentSays: attach({ ready: err(null, 'node-pty is not there') }),
    notNow: attach({ ready: err(null, 'no pty left') }, { attempt: 2 }), keptFirst: attach({ ready: err(null, 'no pty left') }, { cfg: { hold: { sid: 'x-1', resumable: true, kept: true } } }), notNowRed: attach({ ready: err(null, 'no pty left') }, { attempt: 2, Bridge: noBack }),
    key: attach({ dial: err('hub_identity_unavailable') }), keyRed: attach({ dial: err('hub_identity_unavailable') }, { Bridge: keyEnds }), shut: attach({}, { cfg: SHUT }), shutChat: attach({}, { cfg: { ...CHAT, ...SHUT } }), shutRed: attach({}, { cfg: SHUT, script: allAway }), others: attach({}, { cfg: OTHERS, attempt: 2 }), othersRed: attach({}, { cfg: OTHERS, attempt: 2, script: allAway }),
    tok: attach({}, { tokenFor: noToken('link_token_unread'), attempt: 2 }), tokLocked: attach({}, { tokenFor: noToken('vault_locked') }), tokRed: attach({}, { tokenFor: noToken('link_token_unread'), attempt: 2, Bridge: helloEnds }),
    refused: attach({ dial: err('op-not-allowed', 'REFUSED BY ITS LIST') }), removed: attach({ exit: OVER }, { paired: () => false }), listHeld: attach({ exit: OVER }, { paired: () => true }),
  }).map(async ([k, p]) => [k, await p]))); other.close();
  const refusedBy = async (c) => {   // each code through the real bridge; what an attach does with an answer that is no wait is R.refused's
    const sid = 'ref-' + c, b = new DialSessionBridge({ deviceForDial: machine({ dial: err(c, 'REFUSED ' + c) }, []), hostTokenFor: () => TOKEN, log() { } }), k = await knockOn(await b.ensure({ sid, deviceId: 'dr' }), null), m = k.got.find((x) => x.op === 'session-error') || {};
    k.end(); b.close(sid); return m.wait === undefined && m.code === c && m.error === 'REFUSED ' + c;
  };
  const refused = await Promise.all(refusals.map(refusedBy)), awayWait = await refusedBy('device-offline');
  const is = (x, code, opens = []) => x.code === code && x.opens.join() === opens.join();
  ok(is(R.first, 0, ['THE-START']) && is(R.zero, 0, ['THE-START']) && is(R.back, 0, ['THE-WAY-BACK']), 'the first attach, and one told that nothing was sent yet, send the start; any other sends the way back alone; the program\'s own end ends the window', [R.first, R.zero, R.back]);
  ok(is(R.alwaysRed, 0, ['THE-START']), 'RED (a copy that sends the start at every attach): the reconnect sends the start line a second time', R.alwaysRed);
  ok(is(R.client, 1, ['THE-WAY-BACK']) && is(R.noroad, 0, ['THE-WAY-BACK']) && is(R.signal, 1, ['THE-WAY-BACK']) && is(R.odd, 1, ['THE-START']) && is(R.signalRed, 0, ['THE-WAY-BACK']), 'only the holder\'s own word ends a window: 75 the program is over, 77 no road to it any more. Its client gone (76), a shell a signal ended (the agent says 0) or any other code comes back and asks; RED (any end taken for the window\'s, a copy): the window closes over a living program', [R.client, R.noroad, R.signal, R.odd, R.signalRed]);
  ok(is(R.worded, 0, ['THE-WAY-BACK']) && R.worded.why === 'gone' && is(R.mayLive, 0, ['THE-WAY-BACK']) && R.mayLive.why === 'unchecked' && R.back.why === null && is(R.wordedRed, 1, ['THE-WAY-BACK']) && R.wordedRed.why === 'gone', 'WHY A WINDOW IS OVER, through the real bridge and the real attach at once: a sentence\'s own number ends the window as 75 and 77 do, and its word stays with the bridge; RED (the number handed on as it is, a copy): the attach does not know it, and the window comes back to a program that is over', [R.worded, R.mayLive, R.wordedRed]);
  ok(is(R.old, 0) && R.old.out.split(HOLD.WORDS.ended).length === 2 && !R.old.asked && is(R.oldFirst, 0, ['THE-START']), 'A WINDOW OPENED BEFORE THIS UPDATE (no way back in its config): its reconnect says once that the program ended, asks nobody and starts nothing; its first attach starts as before', [R.old, R.oldFirst]);
  ok(is(R.hubDown, 5) && is(R.hub500, 5) && is(R.hub503, 5) && is(R.hub500Red, 6) && is(R.hub401, 6) && is(R.hub423, 7) && is(R.chat401, 5), 'the hub: not answering, or in trouble itself, 5 (a wait); refusing this session\'s sign-in 6 (counted), the vault locked 7; a chat\'s code for the refusal stays 5; RED (read by the word in its answer, a copy): a hub\'s own fault counted as a refusal', [R.hubDown, R.hub500, R.hub503, R.hub500Red, R.hub401, R.hub423, R.chat401].map((x) => x.code));
  ok(is(R.away, 9) && is(R.awayNoCode, 9) && is(R.vault, 7) && R.away.out === '' && is(R.awayRed, 0) && R.awayRed.out !== '', 'A MACHINE NOT CONNECTED IS A WAIT (9), with or without a code, the vault\'s its own (7); RED (a copy that names no wait): the window ends', { away: R.away, red: R.awayRed });
  ok(is(R.dead, 8, ['THE-START']) && is(R.opening, 8, ['THE-START']) && is(R.deadRed, 1, ['THE-START']), 'A DEAD LINK IS NOT AN EXIT: lost while open, or while the open was on its way, 8 — the start counts as sent; RED (a dead link handed on as an exit): the window is told of an end that was none', [R.dead, R.opening, R.deadRed]);
  ok(refusals.length >= 10 && ['auth_failed', 'proto_mismatch', 'op-not-allowed', 'windows_no_shell', 'device-key-mismatch'].every((c) => refusals.includes(c)) && !refusals.includes('vault_locked') && !refusals.includes('hub_identity_unavailable') && refused.every((x) => x === true) && awayWait === false && is(R.refused, 0) && R.refused.out.split('REFUSED BY ITS LIST').length === 2, `a refusal by name is said once and ends: ${refusals.length} codes, the handshake's own, the allow list, the protocol, no shell there`, { not: refusals.filter((c, i) => !refused[i]), refused: R.refused });
  ok(is(R.key, 4) && R.key.out === '' && is(R.keyRed, 0) && R.keyRed.out !== '', 'THIS HUB COULD NOT READ ITS OWN KEY JUST NOW is a wait (4: no connection, nothing sent, never «the machine is not connected»): it is read again by itself; RED (counted a refusal, a copy): every window of that machine ends', { key: R.key, red: R.keyRed });
  ok(is(R.tok, 4) && R.tok.out === '' && is(R.tokLocked, 7) && is(R.tokRed, 0) && R.tokRed.out !== '', 'THE MACHINE\'S LINK TOKEN NOT READABLE AT THE HELLO (its file held, or being written anew) is the same wait, the locked vault its own; RED (told as an end, a copy): the window closes over its living program', { tok: R.tok, locked: R.tokLocked, red: R.tokRed });
  ok(is(R.shut, 4) && R.shut.asked && R.shut.out === '' && is(R.others, 4) && R.others.out === '' && is(R.shutChat, 5) && is(R.shutRed, 5) && is(R.othersRed, 5), 'THE HUB ANSWERS AND THE WINDOW\'S OWN PORT DOES NOT, or another process has it and hangs up: 4, a wait that says «no connection»; RED (a copy): 5, «VibeSpace is not answering», while it is; a chat\'s code stays 5', [R.shut, R.others, R.shutChat, R.shutRed, R.othersRed].map((x) => x.code));
  ok(is(R.agentSays, 0, ['THE-START']) && R.agentSays.out.includes('node-pty is not there') && is(R.removed, 0) && /was removed from VibeSpace/.test(R.removed.out) && is(R.listHeld, 0, ['THE-START']), 'what the machine\'s agent answers to the open is said once and ends; a machine removed from this hub is not waited for', [R.agentSays, R.removed]);
  ok(is(R.notNow, 1, ['THE-WAY-BACK']) && R.notNow.out === '' && is(R.keptFirst, 1, ['THE-START']) && is(R.notNowRed, 0, ['THE-WAY-BACK']) && R.notNowRed.out !== '', 'A MACHINE THAT COULD NOT ATTACH JUST NOW (no pty left there) ends no window: tried again, the first attach of a window that met a held program too; RED (a copy): the window ends over its living program', [R.notNow, R.keptFirst, R.notNowRed]);
  ok(ATTS.includes(`const ENDED_WORDS = '${HOLD.WORDS.ended}';`) && ATTS.includes(`const HOLD_OVER = [${HOLD.EXIT_ENDED}, ${HOLD.EXIT_NO_ROAD}];`) && read('src/agentd/client.js').split("new Error('device link lost before session opened')").length >= 3 && Object.values(HOLD.WORDS).every((s) => !s.includes("'") && !s.includes('$') && !s.includes('`')),
    'the words and codes spelled in two files are the same ones: the attach\'s «ended» sentence and the two codes that end a window, the client\'s words for a link lost while opening; no sentence holds a character its sh text would read');
}
{
  // three waits of the bridge's own, in this process: the holder's word that never comes, a window that goes while its machine is asked for, the
  // recorded port taken by another process when this hub starts again
  const BRD = read('src/dial-session-bridge.js'), RED = (a, to, tag) => M.load('src/dial-session-bridge.js', anchored(BRD, a, to, tag), tag).DialSessionBridge, deps = { hostTokenFor: () => TOKEN, log() { } };
  const mute = async (Bridge, sid) => { const how = { mute: true }, b = new Bridge({ ...deps, deviceForDial: machine(how, []), wordMs: 20 }), k = await knockOn(await b.ensure({ sid, deviceId: 'dm' }), { sid: 'h-m', resumable: true, again: true }, undefined, 40), m = k.got.find((x) => x.op === 'session-error') || null, r = { m, over: how.handle.over }; k.end(); b.close(sid); return r; };
  const [mu, muR] = await Promise.all([mute(DialSessionBridge, 'mute-1'), mute(RED('await (back ? this._word(handle) : handle.ready)', 'await handle.ready', 'noword'), 'mute-2')]);
  ok(mu.m && mu.m.wait === true && mu.m.code === 'not-attached' && mu.over && muR.m === null, 'A HOLDER THAT NEVER SAYS ITS WORD (its home folder or its process list does not answer): the client there is ended, the window waits and comes back; RED (no bound, a copy): a blank window, nothing said', { mu, muR });
  const goes = async (Bridge, sid, how) => {   // how: the attach's end, or this hub's own close (its Terminate)
    let go = null; const opens = [], dm = await machine({}, opens)(), b = new Bridge({ ...deps, deviceForDial: () => new Promise((r) => { go = () => r(dm); }) }), k = await knockOn(await b.ensure({ sid, deviceId: 'dg' }), { sid: 'h-g', resumable: true, again: false }, undefined, 3), rec = b._bridges.get(sid);
    const asked = await waitFor(() => !!go, 300); if (how === 'attach') { k.end(); await waitFor(() => !rec.ptys, 300); } else b.close(sid); go(); await sleep(30); k.end(); b.close(sid); return { asked, opens: opens.length };
  };
  const NOCHECK = RED('if (attachGone || this._bridges.get(sid) !== bridge) {', 'if (false) {', 'nocheck');
  const [ga, gc, gR] = await Promise.all([goes(DialSessionBridge, 'goes-1', 'attach'), goes(DialSessionBridge, 'goes-2', 'close'), goes(NOCHECK, 'goes-3', 'close')]);
  ok(ga.asked && gc.asked && ga.opens === 0 && gc.opens === 0 && gR.opens === 1, 'A WINDOW THAT WENT WHILE ITS MACHINE WAS ASKED FOR opens nothing there; RED (not looked at, a copy): the start line of a window already terminated goes out', { ga, gc, gR });
  const taken = async (Bridge, sid, is) => {
    const other = net.createServer(); await new Promise((r) => other.listen(0, '127.0.0.1', r)); const port = other.address().port, b = new Bridge({ ...deps, deviceForDial: machine({}, []), holdOf: () => is, portMs: 5 });
    const why = await b.ensure({ sid, deviceId: 'dt', port }).then(() => null, (e) => e.code), none = !b._bridges.has(sid); await new Promise((r) => other.close(r));
    await waitFor(() => b._bridges.has(sid), 60); const at = b._bridges.get(sid)?.port; b.close(sid); return { why, none, back: at === port };
  };
  const HELD = { sid: 'h-t', resumable: false }, [ta, tg, tR] = await Promise.all([taken(DialSessionBridge, 'taken-1', HELD), taken(DialSessionBridge, 'taken-2', undefined), taken(RED('if (port) this._portLater(', 'if (false) this._portLater(', 'noport'), 'taken-3', HELD)]);
  ok(ta.why === 'EADDRINUSE' && ta.none && ta.back && !tg.back && !tR.back && tR.why === 'EADDRINUSE', 'THE RECORDED PORT TAKEN when this hub starts again: refused as before, and asked for again until it is free — while the window is there; RED (asked once, a copy): a living program whose window never comes back', { ta, tg, tR });
}
{
  // THE ONE WORD (主开发 r15109 / r15117), through the REAL client over an in-memory link: a stand-in agent answers every open as today's do — a
  // pid, before anything ran — then `run` is what runs on that pty; it records what it opened under a conversation's id (nothing runs below
  // a holder's client, so for one it recorded it answers «none»)
  const CSRC = read('src/agentd/client.js'), CS = require(path.join(REPO, 'src/codex-session-store.js')), WORD = HOLD.HELD_WORD;
  const agentOf = (Client, run, opens, knows = ['codex-own-thread']) => new Client.DeviceManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'dm-')), bundlePath: path.join(ROOT, 'no-bundle.js'), version: '0.0.0', log() { }, transport: { kind: 'stream', hostToken: TOKEN, getStream: () => {
    const a = new EventEmitter(), b = new EventEmitter();
    a.write = (d) => { const x = Buffer.from(d); setImmediate(() => b.emit('data', x)); return true; }; b.write = (d) => { const x = Buffer.from(d); setImmediate(() => a.emit('data', x)); return true; };
    const D = new Mux(b, { heartbeat: false, onData() { }, onControl: (m) => {
      if (m.op === 'hello') D.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: 'stand-in', platform: 'linux', arch: 'x64', nodeVersion: process.version, capabilities: knows });
      else if (m.op === 'open-session') { opens.push(m); D.control({ op: 'session-open', chan: m.chan, pid: 4343 }); run(m, D); }
      else if (m.op === 'codex-own-thread') D.control({ op: 'codex-own-thread-result', id: m.id, state: opens.some((o) => o.sid === m.sid) ? 'none' : 'not-held' });
    } });
    return a;
  } } });
  const talk = async (Client, kept) => {
    const opens = [], dm = agentOf(Client, (m, D) => { for (const t of ['noise first ' + WORD.slice(0, 9), WORD.slice(9) + 'the program']) D.data(m.chan, Buffer.from(t)); }, opens);   // the word in two reads, not at the front
    try {
      const h = await dm.openSession({ kept, cmd: 'x', args: [], cols: 80, rows: 24, sid: 'conv-9' }), got = []; h.onData = (x) => got.push(String(x)); const ready = await h.ready;
      let t = 0, asks = 0, fell = 0; const ask = CS.deviceOwnThreadAsk({ deviceOf: () => dm, sid: 'conv-9', now: () => (t += 6000) }); while (!fell && asks < 12) { asks++; if ((await ask()).fallback) fell = asks; }
      return { existing: ready.existing, pid: ready.pid, sid: opens[0].sid === undefined ? null : opens[0].sid, wire: 'kept' in opens[0], fell, got: got.join('') };
    } finally { try { dm.stop(); } catch { } }
  };
  const REALC = require(path.join(REPO, 'src/agentd/client.js')), C = (a, b, tag) => M.load('src/agentd/client.js', anchored(CSRC, a, b, tag), tag);
  const [way, start, redSid] = [await talk(REALC, WORD), await talk(REALC, ''), await talk(C("typeof sid === 'string' && !kept ? { sid } : {}", "typeof sid === 'string' ? { sid } : {}", 'withsid'), WORD)];
  ok(way.existing === true && way.pid === 4343 && !way.wire && way.got === 'noise first ' + WORD + 'the program' && start.existing === undefined && start.sid === 'conv-9', 'THE ONE WORD: over an agent that answers a pid alone, the client\'s answer to a way back says `existing` at the holder\'s own word (in two reads, after other output), and nothing of the output is lost; a start\'s never does, whatever its program writes', { way, start });
  ok(way.sid === null && way.fell === CS.NOT_YET_ASKS && start.fell === 0 && redSid.sid === 'conv-9' && redSid.fell === 0, 'a way back goes out WITHOUT the conversation\'s id: asked for its thread the agent answers «not held», counted, and the picker\'s road comes after its bound; RED (the id sent, a copy): «none» for good — a thread not learned before the drop is never looked for again', { way, redSid });
  // ONE TERMINAL'S LIFE: the product's own texts run by that agent, the real client, the real bridge, the attach's own words. Started; its
  // client lost, met again; its program over while no window looked, met no more
  const w = home('word'), sid = 'word-1', runs = [], mine = (x) => (x === HOLD._texts.START ? T.START : x === HOLD._texts.AGAIN ? T.AGAIN : x);
  const onPty = (m, D) => { const r = w.run(mine(m.args[1]), m.args.slice(3).map(mine)); runs.push(r); r.ch.stdout.on('data', (d) => D.data(m.chan, d)); r.end.then(({ n }) => D.control({ op: 'session-exit', chan: m.chan, code: n })); };
  let life = 0;
  const window = async (Client, spec, again, during = async () => { }, Bridge = DialSessionBridge) => {
    const told = [], backs = [], opens = [], logs = [], dm = agentOf(Client, onPty, opens, ['codex-own-thread', 'claude-own-conversation']), id = 'life-' + (++life), b = new Bridge({ deviceForDial: async () => dm, hostTokenFor: () => TOKEN, log: (l) => logs.push(l), onProgram: (s) => told.push(s), onBack: (s) => backs.push(s) });
    const k = await knockOn(await b.ensure({ sid: id, deviceId: 'dw' }), { sid, resumable: true, again }, spec), at = (op) => k.got.find((x) => x.op === op) || null;
    await during(); if (!at('session-open')) await waitFor(() => at('session-exit'));
    const r = { open: !!at('session-open'), existing: at('session-open')?.existing, exit: at('session-exit')?.code ?? null, text: k.text(), told: told.length, back: backs.join() === id ? 'itself' : backs.join(), named: opens.map((o) => [o.sid === id, o.keptSid === id, o.holder === undefined ? null : o.holder]), opens: opens.length, unread: logs.filter((l) => l.includes(': dw: client_unread')).length, over: b.whyOver(id) };
    k.end(); b.close(id); if (r.exit === null) { w.put('drop-' + sid); await runs[runs.length - 1].end; w.gone('drop-' + sid); } try { dm.stop(); } catch { }
    return r;
  };
  const back = HOLD.againSpec({ sid });
  const born = await window(REALC, HOLD.startSpec({ sid, conversationId: '', command: w.line(sid) }), false, () => waitFor(() => w.ran(sid).length === 1 && w.attached(sid) === 1));
  const met = await window(REALC, back, true), DULL = M.load('src/dial-session-bridge.js', anchored(anchored(read('src/dial-session-bridge.js'), "if (ready.existing === true && typeof this.onBack === 'function') {", 'if (false) {', 'nobody hears it is back'), "holder: back ? String(held.sid || '') : '', cmd", "holder: '', cmd", 'its holder not named'), 'back-unsaid').DialSessionBridge, dull = await window(REALC, back, true, undefined, DULL);
  for (const f of fs.readdirSync(w.mark(sid))) if (/^w(\.|$)/.test(f)) fs.unlinkSync(w.mark(sid, f));
  const dark = await window(REALC, back, true), unreadOf = (Bridge) => { const out = [], one = new Bridge({ deviceForDial: machine({}, []), hostTokenFor: () => TOKEN, log: (l) => out.push(l) });
    for (const [d, t] of [['d1', 'no word'], ['d1', HOLD.UNREAD_WORD], ['d1', HOLD.UNREAD_WORD], ['d2', HOLD.UNREAD_WORD]]) one._clientUnread('x', d, [Buffer.from(t.slice(0, 5)), Buffer.from(t.slice(5))]); return out.length; };
  const said1 = [unreadOf(DialSessionBridge), unreadOf(M.load('src/dial-session-bridge.js', anchored(read('src/dial-session-bridge.js'), '    this._unread.add(deviceId);\n', '', 'said each time'), 'unread-each').DialSessionBridge)];
  w.put('stop-' + sid); const over = await waitFor(() => !alivePid(w.ran(sid)[0])); const gone = await window(REALC, back, true), never = await window(REALC, back, true);
  const atPid = C('if (!kept) resolveReady({ pid: m.pid });', 'resolveReady({ pid: m.pid, ...(kept ? { existing: true } : {}) });', 'atpid'), goneR = await window(atPid, back, true);
  ok(born.open && born.existing === undefined && born.told === 1 && met.open && met.existing === true && met.told === 0 && met.exit === null, 'A TERMINAL OPENED ANEW tells its new program (its thread is let go); A HELD PROGRAM ATTACHED AGAIN is answered `existing` and tells none', { born, met });
  ok(born.back === '' && JSON.stringify(born.named) === '[[true,false,null]]' && met.back === 'itself' && JSON.stringify(met.named) === `[[false,true,"${sid}"]]` && dull.existing === true && dull.back === '' && JSON.stringify(dull.named) === '[[false,true,""]]',
    'AND IT IS SAID THAT IT IS BACK, once it is (row B-8656): whoever asks its machine what that program runs asks again, and the machine was told in fields of their own the window\'s name and its holder\'s, never as a terminal it opened; a new program is told as one, never as back; RED (a copy that says and names neither)', { born, met, dull });
  ok(born.unread === 0 && met.unread === 0 && dark.open && dark.existing === true && dark.unread === 1 && said1.join() === '2,3', 'WHETHER A CLIENT WAS LEFT BEHIND COULD NOT BE JUDGED (no record of it on the machine): the window opens, and the hub\'s journal says so by its code, once a machine (RED, a copy: each time); where it could be, nothing is said', { dark, said1 });
  ok(over && !gone.open && gone.exit === OVER && gone.told === 0 && gone.opens === 1 && said(gone.text, 'ended') === 1 && !never.open && never.exit === OVER && never.told === 0 && said(never.text, 'gone') === 1 && w.ran(sid).length === 1 && gone.over === 'ended' && never.over === 'gone' && born.over === null && met.over === null, 'A WAY BACK WHOSE HOLDER IS GONE ENDS BY NAME: never answered as open, never `existing`, no new program told or started — the window reads the holder\'s own sentence and is over, and this hub keeps why, in one word; of a window that lives it keeps none', { gone, never, ran: w.ran(sid) });
  ok(goneR.open && goneR.existing === true, 'RED (the client that answers at the pid, a copy): a program that is not there is answered `existing`', goneR);
  // …and no holder program there, nor a record of the client: the way back opens nothing, and says both to the window and to the hub
  const unsure = async (Bridge) => { w.plant(sid, { bare: '' }); return window(REALC, back, true, undefined, Bridge); }, MUTE = M.load('src/dial-session-bridge.js', anchored(read('src/dial-session-bridge.js'), 'this._clientUnread(sid, deviceId, early); wire(chan);', 'wire(chan);', 'not said where nothing opens'), 'unread-mute').DialSessionBridge;
  const dim = await unsure(), dimR = await unsure(MUTE);
  ok(!dim.open && dim.exit === HOLD.EXIT_NO_ROAD && said(dim.text, 'unchecked') === 1 && dim.unread === 1 && dim.told === 0 && dim.over === 'unchecked' && dimR.exit === HOLD.EXIT_NO_ROAD && dimR.unread === 0, 'A WAY BACK THAT OPENS NOTHING AND COULD NOT JUDGE either says so in the hub\'s journal too, with the machine\'s id; RED (a copy): not on that road', { dim, dimR });
}

// ── ③ THE WRAPPER ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the wrapper: a wait is never counted, and the next attach is told whether the start was sent');
{
  const PRE = path.join(ROOT, 'pre.cjs');
  // a stand-in pty that ends each child with the next code of a script (a number, or [code, signal, how long it lived]), and a clock
  // whose waits of a second and more pass at once; what each child was told and each pause are written down when the wrapper ends
  fs.writeFileSync(PRE, `
const Module = require('module'), fs = require('fs');
const S = JSON.parse(process.env.VS_WRAP_SCRIPT), seen = [], pauses = [], realNow = Date.now, realST = global.setTimeout; let off = 0, over = false;
Date.now = () => realNow() + off;
global.setTimeout = (fn, ms, ...a) => { if (!(ms >= 1000)) return realST(fn, ms, ...a); pauses.push(ms); return realST(() => { off += ms; fn(...a); }, 0); };
const pty = { spawn: (cmd, args, o) => {
  seen.push(o.env.VIBESPACE_REMOTE_ATTEMPT === undefined ? null : o.env.VIBESPACE_REMOTE_ATTEMPT);
  let end; const next = S.length ? S.shift() : (over = true, 0), [exitCode, signal, lived] = Array.isArray(next) ? next : [next, 0, 0];
  setImmediate(() => { off += lived || 0; end({ exitCode, signal }); });
  return { pid: 0, onData() { }, onExit(f) { end = f; }, write() { }, resize() { } };   // planted-pid: 0 is «no process», a stand-in pty's; nothing is signalled by it
} };
const load = Module._load; Module._load = function (r, ...a) { return /[\\\\/]node-pty$/.test(r) ? pty : load.call(this, r, ...a); };
process.on('exit', (code) => { fs.writeFileSync(process.env.VS_WRAP_OUT, JSON.stringify({ code, seen, pauses, left: S.length, over })); });
`);
  const WR = read('data/bin/pty-wrapper.js'), REAL = path.join(REPO, 'data/bin/pty-wrapper.js');
  let wn = 0;
  const wrap = (script, { file = REAL, argv = ['/bin/sh', '/x/vibespace-agentd-attach.js'], env = {} } = {}) => new Promise((resolve) => {
    const id = `w-${++wn}`, d = path.join(ROOT, id); fs.mkdirSync(d);
    const ch = spawn(process.execPath, ['--require', PRE, file, path.join(d, 'b.buf'), path.join(d, 'b.json'), ...argv], { cwd: d, env: { PATH: process.env.PATH, HOME: d, VIBESPACE_REMOTE_RETRY: '1', VS_WRAP_SCRIPT: JSON.stringify(script), VS_WRAP_OUT: path.join(d, 'out.json'), ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    let text = ''; ch.stdout.on('data', (x) => { text += x; }); ch.stderr.on('data', () => { });
    ch.on('close', () => { let o = null; try { o = JSON.parse(fs.readFileSync(path.join(d, 'out.json'), 'utf8')); } catch { } resolve({ ...(o || { code: 'no word' }), text }); });
  });
  const rep = (n, v) => Array(n).fill(v), count = (t, w) => t.split(w).length - 1;
  const COUNTED = M.write('data/bin/pty-wrapper.js', anchored(WR, '(attachKilled || (exitCode !== 0 && exitCode !== HUB_REFUSED_EXIT))', 'false', 'the waits counted'), 'counted');
  const BYAGE = M.write('data/bin/pty-wrapper.js', anchored(WR, ' && !(roadWait && nothingSent)) retries = 0;', ') retries = 0;', 'the ladder begun again by an attach\'s age alone'), 'byage');
  const LOSTISNONE = M.write('data/bin/pty-wrapper.js', anchored(WR, 'const NOTHING_SENT = [4, 5, 6, 7, 9, 255];', 'const NOTHING_SENT = [4, 5, 6, 7, 8, 9, 255];', 'a lost link read as nothing sent'), 'lost');
  const NOWORD = M.write('data/bin/pty-wrapper.js', anchored(WR, "ATTACH_CHILD && !startSent ? '0' : String(retries)", 'String(retries)', 'no word that nothing was sent'), 'noword');
  const days = [...rep(200, 9), ...rep(100, 5), ...rep(100, 8), 0];
  const [noRoad, W, red, once, onceRed, wordRed, refused, crash, ssh, killed, inherit, climbs, slow, slowRed] = await Promise.all([wrap([...rep(130, 4), 0]), wrap(days), wrap(days, { file: COUNTED }), wrap([9, 5, 7, 8, 9, 9, 0]), wrap([9, 8, 9, 0], { file: LOSTISNONE }), wrap([9, 9, 0], { file: NOWORD }),
    wrap(rep(300, 6)), wrap([...rep(300, 1), 0]), wrap(rep(300, 9), { argv: ['/bin/sh', '-c', 'x'] }), wrap([[0, 9, 0], 9, 0]), wrap([9, 0], { env: { VIBESPACE_REMOTE_ATTEMPT: '7' } }), wrap([9, 9, 9, 9, 9, 9, [8, 0, 40000], 9, 0]), wrap([9, 9, [9, 0, 40000], 9, 0]), wrap([9, 9, [9, 0, 40000], 9, 0], { file: BYAGE })]);
  ok(W.code === 0 && W.left === 0 && !W.over && W.seen.length === days.length, `A WAIT IS A WAIT: ${days.length - 1} ends (the machine not connected, the hub not answering, the link lost) are waited out, past the cap of 120, and the window comes back`, { code: W.code, left: W.left, n: W.seen.length });
  ok(noRoad.code === 0 && noRoad.left === 0 && noRoad.seen.slice(1).every((x) => x === '0') && count(noRoad.text, 'this window has no connection to its program') === 5 && count(noRoad.text, 'is not answering') === 0, 'the hub answers and gives this window no road (4): waited out the same, nothing counted as sent, and the words blame neither the hub nor the machine', { code: noRoad.code, n: noRoad.seen.length, text: noRoad.text.slice(0, 300) });
  ok(red.code === 9 && red.seen.length === 121, 'RED (the waits counted, a copy): the window is given up after 120', { code: red.code, n: red.seen.length });
  ok(JSON.stringify(climbs.pauses) === '[1000,2000,5000,10000,30000,30000,1000,2000]', 'the pauses climb 1, 2, 5, 10, 30 s, and begin again after a link that worked for a while', climbs.pauses);
  ok(JSON.stringify(slow.pauses) === '[1000,2000,5000,10000]' && JSON.stringify(slowRed.pauses) === '[1000,2000,1000,2000]', 'an attach that took long to learn that its machine is away proves no link: the pauses go on climbing; RED (its age alone read, a copy): they begin again', { slow: slow.pauses, red: slowRed.pauses });
  ok(count(W.text, 'the machine is not connected') === 5 && count(W.text, 'attempt ') === 0 && count(W.text, 'VibeSpace is not answering') === 1 && count(W.text, 'the connection to the machine was lost') >= 1, 'each wait says what it waits for, and the same words are not written again: 200 looks at a machine that is away leave five lines', W.text.slice(0, 600));
  ok(JSON.stringify(once.seen) === JSON.stringify([null, '0', '0', '0', once.seen[4], once.seen[5], once.seen[6]]) && once.seen.slice(4).every((x) => /^[1-9]\d*$/.test(x)), 'THE WORD TO THE NEXT ATTACH: «0» while nothing was sent; from the first link lost on, never «0» again — the start is sent at most once in a window\'s life', once.seen);
  ok(onceRed.seen[2] === '0' && wordRed.seen[1] === '1', 'RED (a lost link read as «nothing was sent», a copy): the start would be sent again; RED (no such word, a copy): a window whose machine was away at its start would never start', { onceRed: onceRed.seen, wordRed: wordRed.seen });
  ok(refused.code === 6 && refused.seen.length === 121 && refused.seen.slice(1).every((x) => x === '0') && ssh.code === 9 && ssh.seen.length === 121, 'still counted, 120 and over: the hub refusing this session\'s sign-in (nothing sent), an ssh child\'s any code', { refused: refused.seen.length, ssh: ssh.seen.length });
  ok(crash.code === 0 && crash.left === 0 && crash.seen.length === 301 && crash.seen[1] === '1' && count(crash.text, 'this window has no connection to its program') === 5, 'an attach that ends any other way (it crashed, the machine could not attach just now) is a wait too: the program lives there; its start counts as sent, and the window says it has no connection', { crash: crash.seen.slice(0, 3), n: crash.seen.length, text: crash.text.slice(0, 300) });
  ok(killed.code === 0 && killed.seen.length === 3 && killed.seen[1] === '1' && inherit.seen[0] === null, 'an attach killed by a signal (its code reads 0) comes back, and its start counts as sent; a count inherited from the hub\'s own environment is not this window\'s', { killed: killed.seen, inherit: inherit.seen });
}

// ── NOTHING LEFT BEHIND ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(ROOT, 'stop-all'), '');
hub.close();
{
  const homes = fs.readdirSync(ROOT).filter((d) => d.startsWith('h-')).map((d) => path.join(ROOT, d));
  const pids = homes.flatMap((h) => [...lines(path.join(h, 'masters')), ...fs.readdirSync(h).filter((f) => f.startsWith('ran-')).flatMap((f) => lines(path.join(h, f)))]);
  const ours = (pid) => { try { return alivePid(pid) && fs.readFileSync(`/proc/${Number(pid)}/cmdline`, 'latin1').includes(ROOT); } catch { return false; } };
  const gone = await waitFor(() => !pids.some(ours));
  ok(pids.length >= 20 && gone, `every stand-in this suite started is over (${pids.length} recorded)`, pids.filter(ours));
}
report();
