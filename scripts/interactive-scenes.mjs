#!/usr/bin/env node
// THE SCENE RUNNER OF THE INTERACTIVE CLAUDE CODE (row B-1c52): plays scenes of scripts/interactive-scenes/ in a made-up world, prints
// what happened, says what differs from the recording, writes a recording.
//   node scripts/interactive-scenes.mjs                       the names of the scenes, and which of them nobody has recorded yet
//   node scripts/interactive-scenes.mjs <scene…|all>          on the stand-in; each is held to its recording
//   node scripts/interactive-scenes.mjs wanted                those: nothing is said about how they come out, a recording is written whatever came
//     --build=2.1.319   --pace=1   --quiet                    another build of the stand-in, its own clock, only the verdicts
//     --write=<folder>                                        writes <scene>.txt and <scene>.pty there, names and folders made up
//     --program=<path of a program> --start-the-real-program-in-a-made-up-world
//                                                             plays them on THAT program. Both words, or it refuses
// A REAL PROGRAM runs under strace with a made-up home, made values and a loopback stand-in for its model, never with VS_NO_REAL_CLI=1.
// THE BELT ENDS A RUN, IT DOES NOT PREVENT A STEP: the trace is read every 50 ms, and the first step to any other address (a socket of
// this machine outside the made-up world is one), or the first start of a program that could take one (ssh, git, curl …), ends the program.
// Not traced: which FILES it reads and writes (it is told a made-up home, nobody watches whether it keeps to it), and a send on a socket
// that was connected to port 0 (a ping made without the program of that name). So it is started on purpose, by a person who may, and never
// by a suite. WHAT THE PRODUCT LEANS ON (the mark at a turn's end) is said by its name in the last line, there or MISSING, whatever else differs. Ends with 0: every scene as recorded; 1: something differs, or there is no recording; 2: refused; 3: a step outside.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endScratchAtExit } from './scratch.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { cleaner, differences, leansOn, leansSaid, readTimeline } from './lib/interactive-timeline.mjs';
const require = createRequire(import.meta.url);

const HERE = path.dirname(fileURLToPath(import.meta.url)), SCENES = path.join(HERE, 'interactive-scenes');
export const FIXTURES = path.join(HERE, 'fixtures', 'interactive-screens');
/** recording → its scene file and which of its scenes; `build` of the stand-in; `excused` = lines of the recording the stand-in does not
 *  play, each with its reason; `unkept` = fields of a call that recording did not keep, so nothing is said about them; `tail: false` = its scene was over
 *  while the program went on; `faults` = the stand-in's clock where a scene looks in between */
export const RECORDED = Object.freeze({
  start: {}, dialogs: {}, keys: {}, late: {}, calls: { unkept: ['permission_suggestions'] }, draft: {}, helper: {}, three: {}, plan: {}, rewind: {}, refused: {}, trust: {}, queue: {}, wall: {}, tall: {}, box: {}, widths: {}, guard: { faults: { dialogLate: 10 } }, walk: {},
  clear: { excused: { 'call SubagentStop {"last_assistant_message":"ok 3","helper":true}': 'the program lets two side conversations write the summary', 'call SubagentStop {"last_assistant_message":"ok 4","helper":true}': 'the second of them' } },
  'ends-hup': { file: 'ends', pick: 'hup' }, 'ends-term': { file: 'ends', pick: 'term' }, 'walk-319': { file: 'walk', pick: 'older', build: '2.1.319' },
  // asked for by name, for what the mode needed to know (three sittings and two short ones)
  'calls-listed': { file: 'opened', pick: 'callsListed' }, 'calls-off': { file: 'opened', pick: 'callsOff' }, resume: { file: 'opened', pick: 'resume' }, bypass: { file: 'opened', pick: 'bypass' }, 'status-line': { file: 'opened', pick: 'statusLine' }, auto: { file: 'opened', pick: 'auto' }, 'dont-ask': { file: 'opened', pick: 'dontAsk' }, 'plan-mode': { file: 'opened', pick: 'plan' }, fork: { file: 'opened', pick: 'fork' },
  pieces: { file: 'pieces' }, 'alt-keys': { file: 'pieces', pick: 'alt', faults: { escTimes: 6, escNote: 20 } }, picture: { file: 'pieces', pick: 'picture', tail: false },
  exit: { file: 'leaving', pick: 'exit' }, 'ctrl-c': { file: 'leaving', pick: 'ctrlC', faults: { notes: 6 } }, 'exit-held': { file: 'leaving', pick: 'exitHeld' },
  'resume-list': { file: 'lists', pick: 'conversation' }, 'no-trust': { file: 'lists', pick: 'noTrust' }, 'model-list': { file: 'lists', pick: 'model' }, rewinds: { file: 'lists', pick: 'rewinds', excused: { 'call SubagentStop {"last_assistant_message":"answer to il the task.","helper":true}': 'the program lets a side conversation write the summary' } },
  'stop-ask': { file: 'stop', pick: 'ask' }, 'stop-words': { file: 'stop', pick: 'words' }, 'stop-queue': { file: 'stop', pick: 'queue' }, 'stop-draft': { file: 'stop', pick: 'draft' }, 'stop-tool': { file: 'stop', pick: 'tool' }, 'stop-late': { file: 'stop', pick: 'late' },
  between: { file: 'waiting', pick: 'between' }, 'two-waiting': { file: 'waiting', pick: 'two' }, 'take-back': { file: 'waiting', pick: 'back' },
  'server-error': { file: 'errors', pick: 'server', faults: { tries: 10 } }, 'sign-in': { file: 'errors', pick: 'signIn', faults: { tries: 0.5, lastTry: 7 } },   // its waits are the program's, the looks between them the bench's: a clock ten times as fast has no room for both
  'behind-the-wall': { file: 'errors', pick: 'behindTheWall' },
  always: { file: 'answers', pick: 'always' }, 'own-words': { file: 'answers', pick: 'ownWords', tail: false }, 'question-keys': { file: 'answers', pick: 'questionKeys' }, 'plan-keys': { file: 'answers', pick: 'planKeys' }, 'helper-keys': { file: 'answers', pick: 'helperKeys' }, 'question-other': { file: 'answers', pick: 'questionOther' }, 'bash-keys': { file: 'answers', pick: 'bashKeys' }, 'file-keys': { file: 'answers', pick: 'fileKeys' }, 'one-no': { file: 'answers', pick: 'oneNo' },
  commands: { file: 'commands' },
  'always-rule': { file: 'again', pick: 'alwaysRule' }, 'between-now': { file: 'again', pick: 'betweenNow' }, 'behind-quiet': { file: 'again', pick: 'quiet' }, 'backslash-busy': { file: 'again', pick: 'backslash' },
  'trust-yes': { file: 'folders', pick: 'trust' }, 'trust-again': { file: 'folders', pick: 'trustAgain' }, 'trust-brings': { file: 'folders', pick: 'brings' }, 'trust-and-mode': { file: 'folders', pick: 'both' }, 'trust-and-mode-again': { file: 'folders', pick: 'bothAgain' }, 'mode-no': { file: 'folders', pick: 'modeNo' },
  letters: { file: 'letters', pick: 'paragraphs' }, 'letters-none': { file: 'letters', pick: 'paragraphsNone' }, 'letters-wrapper': { file: 'letters', pick: 'paragraphsWrapper' }, 'letters-marks': { file: 'letters', pick: 'marks' }, 'letters-tool': { file: 'letters', pick: 'tool' }, 'letters-stop': { file: 'letters', pick: 'stopped' }, 'letters-broken': { file: 'letters', pick: 'broken', faults: { tries: 10 } }, 'letters-late': { file: 'letters', pick: 'late' },   // what stands of a reply while it is written, and in the call for a finished line
});
/** ASKED FOR AND NOT RECORDED YET, in the order they are to be played: the stand-in plays them to their end and refuses by name what nobody has shown it; how the program answers is what the recording will say. Then its row moves up into RECORDED.
 *  The three that stand here now were played on 2026-12-31 and stay: they are measures (their numbers: docs/kb-file-structure.md «A REPLY WHILE IT IS WRITTEN»), with fewer lines on the stand-in */
export const WANTED = Object.freeze({
  'letters-long': { file: 'letters', pick: 'reply' }, 'letters-long-none': { file: 'letters', pick: 'replyNone' }, 'letters-long-wrapper': { file: 'letters', pick: 'replyWrapper' },
});
/** the second lot, asked for by name: played by two suites of its own (test-interactive-more, -more-wrapped) */
export const MORE = Object.freeze(Object.keys(RECORDED).filter((n) => ['opened', 'pieces', 'leaving', 'lists', 'stop', 'waiting', 'errors', 'answers', 'commands', 'again', 'folders', 'letters'].includes(RECORDED[n].file)));
export async function sceneOf(name) { const r = RECORDED[name] || WANTED[name]; if (!r) return null; const m = await import(new URL(`./interactive-scenes/${r.file || name}.mjs`, import.meta.url)); return { ...r, scene: m[r.pick || 'default'] }; }

export const REAL_SWITCH = '--start-the-real-program-in-a-made-up-world';
/** PURE: the command line → { names, program, build, pace, write, quiet } or { refuse } */
export function readArgs(argv, env = process.env, has = fs.existsSync) {
  const flags = argv.filter((x) => x.startsWith('--')), names = argv.filter((x) => !x.startsWith('--')), of = (n) => { const f = flags.find((x) => x.startsWith(`--${n}=`)); return f ? f.slice(n.length + 3) : null; };
  const unknown = flags.find((f) => f !== REAL_SWITCH && f !== '--quiet' && !/^--(program|build|pace|write)=./.test(f)); if (unknown) return { refuse: `no such word: ${unknown}` };
  const program = of('program'), sure = flags.includes(REAL_SWITCH), wrong = names.find((n) => n !== 'all' && n !== 'wanted' && !RECORDED[n] && !WANTED[n]); if (wrong) return { refuse: `no such scene: ${wrong}` };
  if (sure && !program) return { refuse: `${REAL_SWITCH} needs --program=<path>` };
  const why = program ? mayStart(program, sure, env, has) : null, pace = Number(of('pace') || 1); if (why) return { refuse: why };
  if (!(pace >= 0.01 && pace <= 100)) return { refuse: '--pace wants a number' };
  return { names: names.includes('all') ? Object.keys(RECORDED) : names.flatMap((n) => (n === 'wanted' ? Object.keys(WANTED) : n)), program, sure, build: of('build'), pace, write: of('write'), quiet: flags.includes('--quiet') };
}

const OUTWARD = new Set(['ssh', 'git', 'curl', 'wget', 'gh', 'scp', 'sftp', 'rsync', 'nc', 'ncat', 'socat', 'telnet', 'ping', 'dig', 'nslookup', 'host', 'getent', 'systemd-run', 'dbus-send', 'gdbus', 'busctl', 'docker', 'podman', 'tmux', 'at', 'xdg-open']);
/** PURE: one line of the trace (`port` = our door's, or a list of them) → { outside } = the run ends, { note } = said in the log, or null. A connect to port 0 is no step: the
 *  resolver asks the kernel for a road that way and sends nothing; anything SENT is one. A socket of this machine (`world` = the folder of the
 *  run) is a step too when it was reached: a name asked there, a program started there leaves this machine by another process's hand. */
export function judgeLine(line, port, world = null, outboundOf = require('../src/claude-oat-probe.js').outboundOf) {
  const started = /^\d+ +\S+ execve(?:at)?\((?:[^"(]*, )?"([^"]*)"/.exec(line), failed = /\) += -1 E[A-Z0-9]+ \([^()]*\)$/.test(line);
  if (started && !failed && (!started[1] || /^\/proc\/[^/]+\/fd\//.test(started[1]))) return { outside: 'a program is started that the trace does not name' };
  if (started) return failed ? null : OUTWARD.has(path.basename(started[1])) ? { outside: `the program ${path.basename(started[1])} is started` } : { note: `started ${started[1]}` };
  const bare = line.replace(/"(?:[^"\\]|\\.)*"/g, '""'), named = bare.match(/sa_family=[A-Z0-9_a-z]+/g) || [];
  if (named.some((f) => !/=AF_(?:INET6?|UNIX|NETLINK|UNSPEC)$/.test(f))) return { outside: 'a step to an address of a kind nobody knows' };
  if (named.length > 1) return { outside: 'one call to several addresses' };
  const [o] = [port].flat().map((p) => outboundOf(line, { port: p })).sort((x, y) => Number(!!x && !x.netlink) - Number(!!y && !y.netlink)); if (!o || o.netlink || (String(o.port) === '0' && /\bconnect\(/.test(line))) return null;
  if (!o.addr.startsWith('unix:')) return { outside: `a step to ${o.addr} port ${o.port}` };
  const sock = o.addr.slice(5).replace(/^"(.*)"$/, '$1');   // the trace writes a path in quotes, a name of the kernel's own as @"…"
  return failed || (world && path.posix.normalize(sock).startsWith(`${world}/`)) ? { note: `unix:${sock}` } : { outside: `a step to the socket ${sock} of this machine` };
}
/** PURE: the lines of the trace as they come → the lines to judge. While another thread is told of, the trace writes a call in two halves
 *  («<unfinished ...>», later «<... connect resumed>) = …»). A first half is judged at once, and again with its second one (some calls name
 *  their addresses only there); a start and a socket of this machine wait for the second half, which says whether they came to anything.
 *  `late()` is asked once a look: the halves that waited longer than `patience` looks, to be judged as they stand */
export function halves(patience = 20) {
  const open = new Map(); let turn = 0; const END = ' <unfinished ...>';
  return {
    line(l) {
      const pid = l.slice(0, l.indexOf(' ')), r = /^\d+ +\S+ <\.\.\. \w+ resumed>(.*)$/.exec(l);
      if (r) { const half = open.get(pid); open.delete(pid); return half ? half.text + r[1] : l; }
      if (!l.endsWith(END)) return l;
      const text = l.slice(0, -END.length), waits = /^\d+ +\S+ execve(?:at)?\(|sa_family=AF_UNIX/.test(text);
      open.set(pid, { text, turn, waits }); return waits ? null : text;
    },
    late(all) { const out = []; for (const [pid, h] of open) if (h.waits && (all || h.turn + patience < turn)) { open.delete(pid); out.push(h.text); } turn++; return out; },
  };
}
const toolAt = (name, has = fs.existsSync) => ['/usr/bin/', '/bin/', '/usr/local/bin/'].map((d) => d + name).find((f) => has(f));
/** the program under its tracer: `launch` for the bench, `watch(outside)` reads the trace while it runs */
export function traced(program, trace) {
  let port = 0, at = 0, rest = '', world = null; const told = new Set(), two = halves();
  // both by their whole path: the made-up world has a PATH of its own, and neither stands on it
  const launch = (args, W, p) => { port = p; world = W.ROOT; return { file: toolAt('setpriv'), args: ['--pdeathsig', 'KILL', '--', toolAt('strace'), '--kill-on-exit', '-f', '-q', '-tt', '-s', '160', '-e', 'trace=connect,sendto,sendmsg,sendmmsg,execve,execveat', '-e', 'inject=io_uring_setup:error=ENOSYS', '-o', trace, program, ...args] }; };
  const look = (say, outside, last = false) => {
    let fd; try { fd = fs.openSync(trace, 'r'); } catch { return; }
    try { const b = Buffer.alloc(1 << 20); for (let n; (n = fs.readSync(fd, b, 0, b.length, at)) > 0;) { at += n; rest += b.toString('latin1', 0, n); } } finally { fs.closeSync(fd); }
    const lines = rest.split('\n'); rest = lines.pop();
    const whole = lines.map(two.line).filter((l) => l !== null); whole.push(...two.late(last));
    if (rest && (last || /\{sa_family=AF_INET6?,[^}]*\}/.test(rest))) whole.push(rest);   // a call that still waits has no end of line yet
    for (const l of whole) { const v = judgeLine(l, port, world); if (!v) continue; if (v.outside) { outside(v.outside); return; } if (!told.has(v.note)) { told.add(v.note); say('TRACE', v.note); } }
  };
  return { launch, look };
}

/** may a real program be started? null, or why not. Asked by the command line and again by whoever plays a scene; openBench wants its `sure` too */
export function mayStart(program, sure, env = process.env, has = fs.existsSync) {
  if (!sure) return `another program than the stand-in is started only with ${REAL_SWITCH}`;
  if (env.VS_NO_REAL_CLI === '1') return 'VS_NO_REAL_CLI=1: no real program is started here';
  if (!path.isAbsolute(program)) return '--program wants the whole path';
  if (has('/etc/claude-code')) return 'this machine has rules of its own for that program (/etc/claude-code): they would be part of the run';
  return toolAt('setpriv', has) && toolAt('strace', has) ? null : 'setpriv and strace are not both on this machine: no program is started without its tracer';
}

/** plays one recording's scene → { text, bytes, faults, differs, assumed, outside }. `enough` = the first fault ends it (who only asks
 *  whether there is one). `terminal` = the wrapper of the product in place of the bench's own terminal (lib/interactive-wrapped.mjs) */
export async function playScene(name, { program = null, sure = false, build = null, pace = 1, faults = {}, enough = false, terminal = null, root, say = () => { }, before = false, hasty = false } = {}) {
  const why = program ? mayStart(program, sure) : null; if (why) throw new Error(why);
  const r = await sceneOf(name), scene = before ? r.scene.before : r.scene, bound = scene.bound || (WANTED[name] ? 120000 : 60000);
  if (scene.before) { const p = await playScene(name, { program, sure, build, pace, faults, terminal, root, say, before: true }); if (p.outside || p.faults.length) return { ...p, first: true }; }   // an earlier start in the same made-up world, under a tracer of its own. One that went wrong is what comes back (`first`), and it is never written under the name of the start behind it
  const tracer = program ? traced(program, path.join(root, before ? 'trace-before.txt' : 'trace.txt')) : null; let outside = null, a = null, watch = null;
  a = await openBench({ root: path.join(root, 'world'), scene, knobs: { build: build || r.build || '2.1.358', pace, faults: { ...(r.faults || {}), ...faults } }, launch: tracer && tracer.launch, sure, terminal, say });
  if (hasty) a.still = () => true;   // (a red control: a time that is over is the end of it, as before)
  const stop = new Promise((done) => {
    const over = (why) => { if (!outside) { outside = why; say('!!', `${why}: the program is ended`); a.end().then(done); } };
    if (tracer) watch = setInterval(() => tracer.look(say, over), 50); else if (enough) watch = setInterval(() => { if (a.faults.length) done(); }, 10);
    const limit = setTimeout(() => { a.faults.push(`the scene ${name} did not end in ${bound} ms`); done(); }, bound); limit.unref();
  });
  try { await Promise.race([scene.drive(a), stop]); } catch (e) { a.faults.push(`the scene ${name} broke: ${e.stack}`); }
  // a helper's call that is still held as the scene is over: behind the wrapper it is this side that ends it, and the stand-in may hear of that a moment before it hears that its terminal is gone (first try of a hosted run, 01-01; forced: the door closed first).
  // What it is asked for from then on is asked by nobody: its word of the time before the end is the one that counts
  clearInterval(watch); const text = a.timeline(name), held = a.calls.filter((c) => c.open && c.body.agent_id).length, before1 = a.side(); await a.end(); const bytes = a.bytes(), side = a.side() || {}; if (!program && !side.unmeasured) a.faults.push('the stand-in left no word of what it was asked for');
  if (tracer && !outside) tracer.look(say, (w) => { outside = w; say('!!', `${w}: seen when it had ended`); }, true);   // the last of the trace is read when nobody writes it any more
  const file = path.join(FIXTURES, `${name}.txt`), recorded = fs.existsSync(file) ? readTimeline(fs.readFileSync(file, 'utf8')) : null, played = readTimeline(text);
  if (recorded && !program) for (const s of [...recorded.screens, recorded.after]) s.calls = s.calls.filter((c) => !(r.excused || {})[c]);
  if (r.unkept) for (const s of [...played.screens, played.after]) s.calls = s.calls.map((l) => { const m = /^(call \w+ )(\{.*\})$/.exec(l); if (!m) return l; const o = JSON.parse(m[2]); for (const k of r.unkept) delete o[k]; return m[1] + JSON.stringify(o); });
  return { text, bytes, played, recorded, outside, state: a.state, assumed: side.assumed || [], faults: [...a.faults, ...((held && before1 ? before1 : side).unmeasured || []).map((u) => `the stand-in was asked for something no recording shows: ${u}`)], differs: recorded ? differences(recorded, played, { order: scene.order !== false, tail: r.tail !== false }) : ['there is no recording of this scene'] };
}

async function main() {
  const o = readArgs(process.argv.slice(2)); if (o.refuse) { console.error(`interactive-scenes: ${o.refuse}`); return 2; }
  if (!o.names.length) { for (const f of fs.readdirSync(SCENES).sort()) console.log(`${path.basename(f, '.mjs').padEnd(10)} ${fs.readFileSync(path.join(SCENES, f), 'utf8').split('\n')[0].replace(/^\/\/ /, '')}`); if (Object.keys(WANTED).length) console.log(`not recorded yet: ${Object.keys(WANTED).join(' ')}`); return 0; }
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(130));   // the way out that takes the made-up world with it
  let code = 0; const leans = [];
  for (const name of o.names) {
    const root = scratchDir(`scene-${name}`); endScratchAtExit(root); const T0 = Date.now();
    const times = [], say = (kind, x) => { if (kind === 'TIME' || kind === 'SHOW') times.push(`${kind} ${x}`); if (!o.quiet) console.log(`${String(Date.now() - T0).padStart(6)} ${kind.padEnd(6)} ${typeof x === 'string' ? x : JSON.stringify(x)}`.slice(0, 420)); };
    const p = await playScene(name, { ...o, root, say });
    const wanted = !!WANTED[name] && !p.recorded; if (wanted) p.differs.length = 0;
    if (o.write && !p.outside && !p.first && (wanted || !p.faults.length)) { fs.mkdirSync(o.write, { recursive: true }); fs.writeFileSync(path.join(o.write, `${name}.txt`), p.text); fs.writeFileSync(path.join(o.write, `${name}.pty`), cleaner(path.join(root, 'world')).bytes(p.bytes)); if (times.length) fs.writeFileSync(path.join(o.write, `${name}.times`), `${cleaner(path.join(root, 'world'))(times.join('\n'))}\n`); if (p.faults.length) fs.writeFileSync(path.join(o.write, `${name}.faults`), `${cleaner(path.join(root, 'world'))(p.faults.join('\n'))}\n`); } else if (o.write) console.log(`  not written: ${name} did not play to its end`);
    for (const l of [...p.faults, ...p.differs]) console.log(`  ✗ ${l}`); if (p.recorded && !p.outside) leans.push(...leansOn(p.recorded, p.played).map((x) => ({ scene: name, ...x })));
    if (!o.program) for (const [l, reason] of Object.entries((RECORDED[name] || {}).excused || {})) console.log(`  · not played: ${l}: ${reason}`);
    for (const l of p.assumed) console.log(`  ? played without a recording: ${l}`);
    console.log(`${p.outside ? 'ENDED ' : p.faults.length || p.differs.length ? 'DIFFERS' : wanted ? 'PLAYED' : 'AS RECORDED'} ${name} · ${p.played.screens.length} screens${p.outside ? ` · ${p.outside}` : ''}`);
    code = p.outside ? 3 : Math.max(code, p.faults.length || p.differs.length ? 1 : 0); if (p.outside) break;
  }
  const { missing, lines } = leansSaid(leans); for (const l of lines) console.log(l); if (missing) code = Math.max(code, 1);
  return code;
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(1); });
