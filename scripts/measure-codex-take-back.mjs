#!/usr/bin/env node
// THE CODEX TAKE-BACK MEASUREMENT (B-437e, 主开发 r15148 / r15156, lane card-door-in-chat) — a MAINTAINER tool, never part of a gate and never
// run by the server; 主开发's to run, ONCE. It answers what neither the tree nor the vendor's tables say: what `thread/revert` leaves on
// disk and what the model is sent after it. The person's «Rewind to here» for a Codex conversation is built on its bytes.
//
//   node scripts/measure-codex-take-back.mjs --out <a new folder> [--codex <bin>]            the run
//   node scripts/measure-codex-take-back.mjs --out <a new folder> --stand-in <file.cjs>       a rehearsal: the same fence, a stand-in program
//
// ONE RUN, SO NOTHING IS THROWN AWAY: every line said to and by the program, every request the model was sent, and every state of every
// rollout file go to --out as they were; table.json beside them is only the short reading. A question met later is answered from the bytes.
// The scratch is never removed before its bytes are in --out: a signal, a bound that is over or a fault of the tool brings home what was
// kept until then, or says where it stays.
// ONE VERSION: the scenes were written over the tables and the source of MEASURED_VERSION; another one is REFUSED before anything starts.
//
// THE FENCE (narrower than measure-codex-resume's: one rung, bwrap, and the machine's own folders are NOT THERE):
//  · the driver, the model's stand-in and the vendor program run INSIDE one bwrap namespace: no network but its own loopback, its own
//    processes, its own name for the machine, no session bus. Its root is made of: /usr read-only, the certificates and the loader's cache
//    read-only, a made /etc (one made user, a resolver on TEST-NET-1), the vendor program's own package read-only, this file read-only, and
//    ONE writable folder of the machine, the run's scratch (what else can be written, /tmp and the root itself, is the namespace's own
//    memory and ends with it). No home, no /run, no /var, no other folder of the machine is there to be read or written. The binds' own
//    paths on the machine can be read in there (/proc/self/mountinfo): words, no file;
//  · no sign-in and nobody's quota: HOME and CODEX_HOME are empty folders of the scratch, the model provider is the stand-in on that
//    loopback, its key is made up; its sign-ins are to be kept in files alone (the kernel's keyring is no part of a namespace); the
//    environment is written whole (never the starter's);
//  · THE FENCE IS PROVEN BEFORE THE PROGRAM IS STARTED: a first pass inside the same namespace reads its interfaces (loopback alone), its
//    routes (none), the absence of the folders above, a refused dial off the loopback, and one request to the stand-in. Anything else ⇒
//    REFUSED, exit 2, and the vendor program was never started (such a fault does not spend the run);
//  · the shell call the stand-in asks for is one fixed line that writes one file of the scratch. The program's own sandbox is off
//    (danger-full-access): the fence is the namespace, and a sandbox inside it would need a second one;
//  · the end: the program's stdin first, its exit awaited (bounded), then SIGKILL by its handle; the whole pass has a bound of its own; the
//    namespace's end is the kernel's end of every process in it (bwrap --unshare-pid --die-with-parent).
// THE NAME'S CLOCK: the run's time zone is Asia/Tokyo and its records carry UTC, so a file name's time says by itself which of the two it is.
//
// THE SCENES (every message carries a mark of its own — VS-U the person's, VS-A the model's, VS-S a steered one, VS-Q a queued one, VS-C a
// compaction's summary — so a request says by its marks alone which turns the model was sent):
//  ONE   the files: a conversation started in our wrapper's words, three turns (the second writes a file), taken back before turn 3, a turn,
//        taken back before turn 2, two turns, taken back before the last (a turn of the newest file), a turn. Refused at the first take-back ⇒
//        said, and the scene once more with historyMode «paginated» named.
//  TWO   ONE CONVERSATION A QUESTION (by the vendor's source a take-back shuts the conversation down and loads it again, a refused one too, so
//        a second question put to the same one would be asked of another state): the running turn itself; an earlier turn while one runs; an
//        unknown turn and words that are no turn, the files read after each; the very first turn; the older kind; a steered pair; two messages
//        waiting: the running turn taken back, the turn interrupted and then taken back, the turn interrupted alone, each then WATCHED for 25 s
//        with nothing done (a loaded conversation's queue is woken by a tick of ten seconds); a turn BEFORE a compaction and one after it.
//  THREE after the program's end: a new one resumes scene one's conversation by its id, a turn; a fork of it, a turn; a take-back in that fork
//        to a turn it inherited, a turn.
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const S = JSON.stringify;
const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] || null : null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STAND_IN_WORDS = 'A STAND-IN FOR THE CODEX APP-SERVER (measure-codex-take-back)';   // a rehearsal's program says so in its first lines
const RUN = '/vs/run', KEEP = `${RUN}/keep`, HOME_IN = `${RUN}/home`, CODEX_HOME_IN = `${RUN}/codex-home`, WORK = `${RUN}/work`;
const PASS_BOUND_MS = 25 * 60000;
const MEASURED_VERSION = '0.177.3', WATCH_MS = 25000;

// ── OUTSIDE: find the program, make the namespace, prove it, start the one pass, bring the kept bytes home ──────────────────────────────
async function outside() {
  const refuse = (why) => { console.error(`REFUSED: ${why} — the vendor program was NOT started`); process.exit(2); };
  const out = opt('--out');
  if (!out) refuse('name a new folder with --out (the measure writes nothing into the tree by itself)');
  const OUT = path.resolve(out);
  if (fs.existsSync(OUT)) refuse(`${OUT} is there already; name a folder that is not`);
  if (!fs.existsSync(path.dirname(OUT))) refuse(`the folder that would hold ${OUT} is not there`);
  if (process.platform !== 'linux') refuse('the fence is Linux\'s own (bwrap)');

  // the program: its own package folder, bound read-only at one place; a launcher (npm's) is read for its native binary, never run
  const standIn = opt('--stand-in');
  let programDir = null, programArgv = null, programFile = null;
  if (standIn) {
    programFile = fs.realpathSync(standIn);
    if (!fs.readFileSync(programFile, 'utf8').slice(0, 2000).includes(STAND_IN_WORDS)) refuse(`${standIn} does not say it is a stand-in`);
    programArgv = ['/vs/node', '/vs/program/stand-in.cjs'];
  } else {
    let bin = opt('--codex');
    if (!bin) { try { bin = execFileSync('sh', ['-c', 'command -v codex'], { encoding: 'utf8' }).trim(); } catch { } }
    if (!bin || !fs.existsSync(bin)) refuse('no codex on PATH (pass --codex <bin>)');
    const real = fs.realpathSync(bin);
    const head = Buffer.alloc(2); { const fd = fs.openSync(real, 'r'); fs.readSync(fd, head, 0, 2, 0); fs.closeSync(fd); }
    if (head.toString() === '#!') {
      const cpu = process.arch === 'arm64' ? 'arm64' : 'x64', triple = `${process.arch === 'arm64' ? 'aarch64' : 'x86_64'}-unknown-linux-musl`;
      const pkg = path.dirname(path.dirname(real));
      programDir = [path.join(pkg, 'node_modules', '@openai', `codex-linux-${cpu}`), path.join(path.dirname(pkg), `codex-linux-${cpu}`), pkg]
        .map((d) => path.join(d, 'vendor', triple)).find((d) => fs.existsSync(path.join(d, 'bin', 'codex'))) || null;
      if (!programDir) refuse(`no native program found beside the launcher ${real}`);
    } else if (path.basename(path.dirname(real)) === 'bin' && fs.existsSync(path.join(path.dirname(path.dirname(real)), 'codex-package.json'))) programDir = path.dirname(path.dirname(real));
    if (!programDir) refuse(`${real} has no package beside it, so its version cannot be read before it is started`);
    let version = null; try { version = JSON.parse(fs.readFileSync(path.join(programDir, 'codex-package.json'), 'utf8')).version; } catch { }
    if (version !== MEASURED_VERSION) refuse(`the package says version ${JSON.stringify(version)}, and these scenes were written for ${MEASURED_VERSION}: read its tables first`);
    programFile = fs.realpathSync(path.join(programDir, 'bin', 'codex'));
    programArgv = ['/vs/program/bin/codex'];
  }
  const sha256 = crypto.createHash('sha256').update(fs.readFileSync(programFile)).digest('hex');

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-codex-take-back-'));
  const runDir = path.join(scratch, 'run'), etc = path.join(scratch, 'etc');
  let child = null, started = false, home = false;   // started: the one run has begun, from here on the scratch is its only record · home: that record is in --out
  const bringHome = () => {
    if (home) return true;
    try { fs.cpSync(path.join(runDir, 'keep'), OUT, { recursive: true }); home = true; } catch (e) { console.error(`the kept bytes could not be copied to ${OUT} (${e.code || e.message}): they stay in ${path.join(runDir, 'keep')}`); }
    return home;
  };
  const cleanup = () => { try { if (child) child.kill('SIGKILL'); } catch { } if (started && !bringHome()) return; try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { } };
  process.on('exit', cleanup);   // a throw of this file's own ends here too
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, async () => {
    console.error(`${sig}: the pass is ended${started ? ', what it kept is brought home' : ''}`); const end = child && child.exitCode === null && child.signalCode === null ? new Promise((r) => child.once('exit', r)) : null;
    try { if (child) child.kill('SIGKILL'); } catch { } if (end) await Promise.race([end, sleep(5000)]); await sleep(300); process.exit(130);   // the namespace's processes end with its own; then the copy
  });
  for (const d of ['home', 'codex-home', 'work', 'keep']) fs.mkdirSync(path.join(runDir, d), { recursive: true });
  for (const d of ['ssl/certs']) fs.mkdirSync(path.join(etc, d), { recursive: true });
  fs.writeFileSync(path.join(etc, 'passwd'), `measure:x:${process.getuid()}:${process.getgid()}::${HOME_IN}:/bin/bash\n`);
  fs.writeFileSync(path.join(etc, 'group'), `measure:x:${process.getgid()}:\n`);
  fs.writeFileSync(path.join(etc, 'hosts'), '127.0.0.1 localhost\n');
  fs.writeFileSync(path.join(etc, 'nsswitch.conf'), 'passwd: files\ngroup: files\nhosts: files dns\n');
  fs.writeFileSync(path.join(etc, 'resolv.conf'), 'nameserver 192.0.2.1\n');   // TEST-NET-1: every lookup fails at once
  fs.writeFileSync(path.join(etc, 'ld.so.cache'), '');
  fs.writeFileSync(path.join(runDir, 'program.json'), S({ argv: programArgv, sha256, standIn: !!standIn }));

  const roots = [];   // the root's own names as this machine has them: links into /usr, or folders
  for (const name of ['bin', 'sbin', 'lib', 'lib64', 'lib32']) {
    let st = null; try { st = fs.lstatSync(`/${name}`); } catch { continue; }
    roots.push(...(st.isSymbolicLink() ? ['--symlink', fs.readlinkSync(`/${name}`), `/${name}`] : ['--ro-bind', `/${name}`, `/${name}`]));
  }
  const fence = ['--unshare-all', '--die-with-parent', '--new-session', '--hostname', 'vs-measure', '--ro-bind', '/usr', '/usr', ...roots,
    '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp', '--ro-bind', etc, '/etc',
    '--ro-bind-try', '/etc/ssl/certs', '/etc/ssl/certs', '--ro-bind-try', '/etc/ld.so.cache', '/etc/ld.so.cache',
    '--ro-bind', fs.realpathSync(process.execPath), '/vs/node', '--ro-bind', fileURLToPath(import.meta.url), '/vs/measure.mjs',
    ...(standIn ? ['--ro-bind', programFile, '/vs/program/stand-in.cjs'] : ['--ro-bind', programDir, '/vs/program']),
    '--bind', runDir, RUN, '--chdir', WORK, '--'];
  const env = { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: HOME_IN, CODEX_HOME: CODEX_HOME_IN, LANG: 'C.UTF-8', TMPDIR: '/tmp', TZ: 'Asia/Tokyo', RUST_LOG: 'warn', VS_MADE_MODEL_KEY: ['sk', 'made', 'up', 'for', 'a', 'measure'].join('-') };
  const pass = (words) => new Promise((res) => {
    child = spawn('bwrap', [...fence, '/vs/node', '/vs/measure.mjs', '--inside', ...words], { env, cwd: scratch, stdio: ['ignore', 'inherit', 'inherit'] });
    const t = setTimeout(() => { console.error(`the pass is over its bound (${PASS_BOUND_MS / 60000} min): ended by its handle`); try { child.kill('SIGKILL'); } catch { } }, PASS_BOUND_MS);
    child.on('error', (e) => { clearTimeout(t); res({ code: null, why: e.code || e.message }); });
    child.on('exit', (code, signal) => { clearTimeout(t); res({ code, signal }); });
  });
  if (spawnSync('bwrap', ['--version'], { env: { PATH: env.PATH }, stdio: 'ignore' }).status !== 0) refuse('no bwrap here, and there is no other rung');

  const proof = await pass(['proof']);
  if (proof.code !== 0) refuse(`the fence was not proven (${proof.why || `exit ${proof.code}${proof.signal ? ` ${proof.signal}` : ''}`})`);
  console.log(`THE PROGRAM: ${standIn ? 'A STAND-IN (a rehearsal: nothing here is measured)' : programFile} sha256 ${sha256}`);
  started = true; const end = await pass(['run']);
  if (!bringHome()) process.exit(1);
  console.log(`kept: ${OUT}${end.code === 0 ? '' : ` (the pass ended ${end.signal || `with ${end.code}`}: what it had is kept)`}`);
  process.exitCode = end.code === 0 ? 0 : 1;
}

// ── INSIDE THE NAMESPACE ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** the fence, read from within: null, or what is wrong with it */
async function fenceFault(model, program) {
  const names = fs.readFileSync('/proc/self/net/dev', 'utf8').split('\n').slice(2).map((l) => l.split(':')[0].trim()).filter(Boolean);
  if (S(names) !== '["lo"]') return `the namespace has interfaces ${S(names)}, not the loopback alone`;
  const routes = fs.readFileSync('/proc/self/net/route', 'utf8').trim().split('\n').slice(1);
  if (routes.length) return `the namespace has ${routes.length} route(s)`;
  for (const d of ['/home', '/root', '/run', '/var', '/mnt', '/media', '/srv', '/opt']) if (fs.existsSync(d)) return `${d} is there`;
  if (process.env.HOME !== HOME_IN || process.env.CODEX_HOME !== CODEX_HOME_IN) return 'HOME or CODEX_HOME is not the scratch\'s';
  if (fs.readdirSync(HOME_IN).length || fs.readdirSync(CODEX_HOME_IN).length) return 'the scratch home is not empty';
  try { fs.writeFileSync('/usr/vs-measure-probe', ''); return '/usr can be written'; } catch { }
  try { fs.accessSync(program.argv[0], fs.constants.X_OK); if (program.argv[1]) fs.accessSync(program.argv[1], fs.constants.R_OK); } catch (e) { return `the program is not there to be started (${e.code})`; }
  const dial = await new Promise((res) => { const s = net.connect({ host: '192.0.2.1', port: 9 }); const t = setTimeout(() => { s.destroy(); res('no answer in 5 s'); }, 5000); s.on('connect', () => { clearTimeout(t); s.destroy(); res('CONNECTED'); }); s.on('error', (e) => { clearTimeout(t); res(e.code); }); });
  if (dial !== 'ENETUNREACH') return `a dial off the loopback answered ${dial}, not ENETUNREACH`;
  const said = await new Promise((res) => { http.get({ host: '127.0.0.1', port: model.port, path: '/fence' }, (r) => { r.resume(); res(r.statusCode); }).on('error', (e) => res(e.code)); });
  if (said !== 404) return `the model's stand-in answered ${said} on the loopback`;
  return null;
}

/** THE MODEL'S STAND-IN: POST …/responses, streamed. The scene lays out the coming answers (`plan`); a request with no answer laid out gets a
 *  plain one of its own mark. Every body is kept as it came. Any other path is refused and counted. */
async function startModel() {
  const m = { port: 0, plan: [], requests: [], refused: [], step: '-', held: null, sawTools: false, compacting: false };
  let extra = 0;
  const marksOf = (text) => [...new Set(text.match(/VS-[A-Z]\d{1,3}(?!\d)/g) || [])];
  const srv = http.createServer((req, res) => {
    const chunks = []; req.on('data', (d) => chunks.push(d));
    req.on('end', async () => {
      const where = String(req.url).split('?')[0];
      if (req.method !== 'POST' || !/\/responses$/.test(where)) { m.refused.push({ step: m.step, what: `${req.method} ${where}`.slice(0, 160) }); res.writeHead(404, { 'content-type': 'application/json' }); res.end(S({ error: { message: 'refused by the stand-in' } })); return; }
      let raw = Buffer.concat(chunks); const coding = String(req.headers['content-encoding'] || '');
      try { if (coding === 'zstd') raw = zlib.zstdDecompressSync(raw); else if (coding === 'gzip') raw = zlib.gunzipSync(raw); } catch { }
      const n = m.requests.length + 1, text = raw.toString('utf8');
      let body = null; try { body = JSON.parse(text); } catch { }
      const input = Array.isArray(body && body.input) ? body.input : [], tools = Array.isArray(body && body.tools) ? body.tools : [];
      const { authorization, ...said } = req.headers;   // its key is made up, and no line of the record holds one
      try { fs.writeFileSync(path.join(KEEP, 'model', `${String(n).padStart(3, '0')}.json`), raw); fs.writeFileSync(path.join(KEEP, 'model', `${String(n).padStart(3, '0')}.headers.json`), S({ url: req.url, key: authorization ? 'sent' : 'none', ...said })); } catch { }
      if (tools.length) m.sawTools = true;
      const compacting = m.compacting || S(input[input.length - 1] || '').includes('VS-COMPACT-NOW');   // asked for by the scene: its one request, whatever its words
      const mine = !compacting && (tools.length > 0 || !m.sawTools);   // a turn's own request, not a side one of the program's
      const row = { n, step: m.step, at: new Date().toISOString(), marks: marksOf(S(input)), items: input.length, tools: tools.map((t) => (t && (t.name || t.type)) || '?'), kind: compacting ? 'compaction' : mine ? 'turn' : 'side' };
      m.requests.push(row);
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
      const ev = (type, data) => { try { res.write(`event: ${type}\ndata: ${S({ type, ...data })}\n\n`); } catch { } };
      const id = `resp_vs_${n}`;
      ev('response.created', { response: { id, object: 'response', status: 'in_progress', output: [] } });
      const plan = compacting ? m.summary : mine ? m.plan.shift() : null;
      if (plan && plan.hold) { let release = null; const released = new Promise((r) => { release = r; }); m.held = { n, release }; res.on('close', release); await released; m.held = null; }
      let item = null;
      if (plan && plan.write) { item = shellCall(tools, plan.write, n); row.asked = item ? item.name || item.type : 'NOT FORMED: no shell tool was offered'; }
      if (!item) { const words = plan && plan.say ? plan.say : `VS-X${++extra}`; row.said = words; item = { type: 'message', id: `msg_vs_${n}`, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: words, annotations: [] }] }; }
      ev('response.output_item.added', { output_index: 0, item }); ev('response.output_item.done', { output_index: 0, item });
      // usage of its own per request: the running total of the records says by itself what it was added to
      ev('response.completed', { response: { id, object: 'response', status: 'completed', output: [item], usage: { input_tokens: 1000, input_tokens_details: { cached_tokens: 0 }, output_tokens: n, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: 1000 + n } } });
      res.end();
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  m.port = srv.address().port; m.close = () => new Promise((r) => { srv.closeAllConnections(); srv.close(r); });
  m.holds = async (ms) => { const end = Date.now() + ms; while (!m.held && Date.now() < end) await sleep(25); return m.held; };
  return m;
}
/** the scripted turn's one shell call, in the shape of the shell tool the request offers */
function shellCall(tools, cmd, n) {
  const t = ['exec_command', 'shell_command', 'shell'].map((name) => tools.find((x) => x && x.type === 'function' && x.name === name)).find(Boolean);
  if (t) {
    const props = (t.parameters && t.parameters.properties) || {};
    const args = props.cmd ? { cmd } : props.command && props.command.type === 'array' ? { command: ['bash', '-lc', cmd] } : { command: cmd };
    return { type: 'function_call', id: `fc_vs_${n}`, call_id: `call_vs_${n}`, name: t.name, arguments: S(args), status: 'completed' };
  }
  if (tools.some((x) => x && x.type === 'local_shell')) return { type: 'local_shell_call', id: `lsc_vs_${n}`, call_id: `call_vs_${n}`, status: 'completed', action: { type: 'exec', command: ['bash', '-lc', cmd] } };
  return null;
}

/** one vendor program: its two pipes kept line by line, asks by id, notices by place */
class Program {
  constructor(words, label, model) { this.words = words; this.label = label; this.model = model; this.notes = []; this.asked = []; this.waiting = new Map(); this.nextId = 1; this.gone = null; }
  start() {
    const log = (way, line) => { try { fs.appendFileSync(path.join(KEEP, 'rpc', `${this.label}.jsonl`), `${S({ at: Date.now(), step: this.model.step, way, line })}\n`); } catch { } };
    this.log = log;
    this.child = spawn(this.words[0], [...this.words.slice(1), 'app-server'], { cwd: WORK, env: { ...process.env, CODEX_HOME: CODEX_HOME_IN }, stdio: ['pipe', 'pipe', 'pipe'] });   // §50b: its CODEX_HOME pinned, the scratch's
    this.ended = new Promise((res) => { this.child.on('exit', (code, signal) => { this.gone = { code, signal }; for (const w of this.waiting.values()) w({ exited: true }); this.waiting.clear(); res(this.gone); }); this.child.on('error', (e) => { this.gone = { error: e.code || e.message }; for (const w of this.waiting.values()) w({ exited: true }); this.waiting.clear(); res(this.gone); }); });
    this.child.stdin.on('error', () => { });
    this.child.stderr.on('data', (d) => { try { fs.appendFileSync(path.join(KEEP, 'rpc', `${this.label}.stderr`), d); } catch { } });
    let rest = Buffer.alloc(0);
    this.child.stdout.on('data', (d) => {
      rest = Buffer.concat([rest, d]); let i;
      while ((i = rest.indexOf(10)) >= 0) {
        const line = rest.subarray(0, i).toString('utf8'); rest = rest.subarray(i + 1); log('out', line);
        let msg = null; try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id != null && !msg.method) { const w = this.waiting.get(msg.id); this.waiting.delete(msg.id); if (w) w(msg); }
        else if (msg.id != null) { this.asked.push(msg.method); this.write({ id: msg.id, error: { code: -32601, message: 'the measure answers no request of the program' } }); }
        else if (msg.method) { msg.at = Date.now(); this.notes.push(msg); }
      }
    });
    return this;
  }
  write(o) { const line = S(o); this.log('in', line); try { this.child.stdin.write(`${line}\n`); } catch { } }
  ask(method, params, ms = 60000) {
    if (this.gone) return Promise.resolve({ exited: true });
    return new Promise((res) => {
      const id = this.nextId++, t = setTimeout(() => { this.waiting.delete(id); res({ timeout: ms }); }, ms);
      this.waiting.set(id, (m) => { clearTimeout(t); res(m); });
      this.write({ id, method, params });
    });
  }
  async until(is, ms, from) { const end = Date.now() + ms; for (;;) { const hit = this.notes.slice(from).find(is); if (hit || this.gone || Date.now() > end) return hit || null; await sleep(20); } }
  async hello() {
    const r = await this.ask('initialize', { clientInfo: { name: 'claude-code-webui', title: 'Claude Code WebUI', version: '2.0.0' }, capabilities: { experimentalApi: true } });   // the wrapper's own words
    this.write({ method: 'initialized' });
    return r;
  }
  async end() {
    if (this.gone) return { how: 'BY ITSELF, before it was asked to', ...this.gone, askedOfUs: this.asked };
    const t0 = Date.now(); try { this.child.stdin.end(); } catch { }
    const bound = (ms) => Promise.race([this.ended, sleep(ms).then(() => null)]);
    let how = 'by itself, its stdin closed';
    if (!(await bound(10000))) { how = 'by SIGKILL, ten seconds after its stdin was closed'; try { this.child.kill('SIGKILL'); } catch { } await bound(5000); }
    return { how, ms: Date.now() - t0, ...(this.gone || { standing: true }), askedOfUs: this.asked };
  }
}

/** a long text of the vendor's kept out of the short reading (the whole is in the kept bytes) */
const short = (v, depth = 0) => (typeof v === 'string' ? (v.length > 400 ? `(${v.length} chars) ${v.slice(0, 60)}…` : v)
  : Array.isArray(v) ? (v.length > 40 ? [`(${v.length} rows)`] : v.map((x) => short(x, depth + 1)))
    : v && typeof v === 'object' ? (depth > 6 ? '…' : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x, depth + 1)]))) : v);
const answerOf = (r) => (r.result !== undefined ? { result: short(r.result) } : r.error ? { error: short(r.error) } : r.exited ? { exited: true } : { noAnswerInMs: r.timeout });

async function inside(proofOnly) {
  const program = JSON.parse(fs.readFileSync(path.join(RUN, 'program.json'), 'utf8'));
  for (const d of ['model', 'rpc', 'files']) fs.mkdirSync(path.join(KEEP, d), { recursive: true });
  const model = await startModel();
  const fault = await fenceFault(model, program);
  if (fault) { console.error(`the fence: ${fault}`); process.exit(3); }
  if (proofOnly) { console.log('THE FENCE HOLDS: the loopback alone, no route, no home and no other folder of the machine, a dial off the loopback refused, the stand-in answered'); process.exit(0); }

  model.summary = { say: 'VS-C1 the summary' };
  fs.writeFileSync(path.join(CODEX_HOME_IN, 'config.toml'), ['model = "vs-made"', 'model_provider = "vsmade"', 'model_context_window = 272000', 'compact_prompt = "VS-COMPACT-NOW: write the summary"',
    'cli_auth_credentials_store = "file"', 'mcp_oauth_credentials_store = "file"', '',
    '[model_providers.vsmade]', 'name = "vsmade"', `base_url = "http://127.0.0.1:${model.port}/v1"`, 'env_key = "VS_MADE_MODEL_KEY"', 'wire_api = "responses"', ''].join('\n'));

  const table = {
    _note: 'MEASURED by scripts/measure-codex-take-back.mjs — never edited by hand; the bytes it was read from lie beside it (rpc: every line said to and by the program; model: every request the model was sent; files: every state of every rollout file, by step).',
    standIn: program.standIn, sha256: program.sha256, codexVersion: null, measuredAt: new Date().toISOString(), timeZone: process.env.TZ, programs: [], parts: [], files: [], requests: model.requests, refused: model.refused,
  };
  const save = () => { const f = path.join(KEEP, 'table.json'); fs.writeFileSync(`${f}.new`, `${JSON.stringify(table, null, 1)}\n`); fs.renameSync(`${f}.new`, f); };   // whole at every moment: the pass may be ended by its bound
  { const v = spawnSync(program.argv[0], [...program.argv.slice(1), '--version'], { encoding: 'utf8', timeout: 30000, env: process.env }); table.codexVersion = ((v.stdout || '').match(/\d+\.\d+\.\d+\S*/) || [null])[0]; }
  save();

  // ── the files, read after every step ──
  const known = new Map();   // name → its last bytes
  let snaps = 0;
  const walk = (dir) => { let out = []; let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; } for (const e of ents) { const p = path.join(dir, e.name); if (e.isDirectory()) out = out.concat(walk(p)); else if (e.isFile()) out.push(p); } return out; };
  const rollouts = () => ['sessions', 'archived_sessions'].flatMap((d) => walk(path.join(CODEX_HOME_IN, d))).sort();
  const openFiles = () => {
    const rows = [];
    for (const pid of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x) && Number(x) !== process.pid)) {
      let name = '?'; try { name = fs.readFileSync(`/proc/${pid}/comm`, 'utf8').trim(); } catch { }
      try { for (const fd of fs.readdirSync(`/proc/${pid}/fd`)) { let to = ''; try { to = fs.readlinkSync(`/proc/${pid}/fd/${fd}`); } catch { continue; } if (/\/(archived_)?sessions\//.test(to)) rows.push({ name, file: path.basename(to) }); } } catch (e) { if (e.code !== 'ENOENT') rows.push({ name, unread: e.code }); }
    }
    return rows;
  };
  const factsOf = (bytes) => {
    const lines = bytes.toString('utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return { type: '(torn)' }; } });
    const kinds = {}; for (const l of lines) { const k = `${l.type}${l.payload && l.payload.type ? `/${l.payload.type}` : ''}`; kinds[k] = (kinds[k] || 0) + 1; }
    const ordinals = lines.map((l) => l.ordinal).filter((x) => x !== undefined);
    return { lines: lines.length, first: short(lines[0] || null), keysOfALine: [...new Set(lines.flatMap((l) => Object.keys(l)))], kinds, ordinals: ordinals.length ? { first: ordinals[0], last: ordinals[ordinals.length - 1], count: ordinals.length, rising: ordinals.every((x, i) => !i || x > ordinals[i - 1]) } : null,
      marks: [...new Set(bytes.toString('utf8').match(/VS-[A-Z]\d{1,3}(?!\d)/g) || [])], totals: lines.map((l) => l.payload && l.payload.type === 'token_count' && l.payload.info && l.payload.info.total_token_usage && l.payload.info.total_token_usage.total_tokens).filter((x) => typeof x === 'number') };
  };
  /** every rollout file as it stands when it has been still for 400 ms (5 s at the most) */
  async function snapshot(step) {
    let was = ''; for (let i = 0; i < 12; i++) { const now = S(rollouts().map((f) => { try { return [f, fs.statSync(f).size]; } catch { return [f, 'gone']; } })); if (now === was) break; was = now; await sleep(400); }
    const dir = `${String(++snaps).padStart(2, '0')}-${step.replace(/[^a-z0-9]+/gi, '-')}`, rows = [], here = new Set();
    for (const f of rollouts()) {
      const name = path.relative(CODEX_HOME_IN, f), old = known.get(name); let bytes = null; here.add(name);
      try { bytes = fs.readFileSync(f); } catch (e) { rows.push({ name, state: `NOT READ (${e.code})` }); continue; }
      const state = !old ? 'new' : old.equals(bytes) ? 'as before' : bytes.length > old.length && bytes.subarray(0, old.length).equals(old) ? 'added to' : 'REWRITTEN';
      if (state !== 'as before') { fs.mkdirSync(path.join(KEEP, 'files', dir), { recursive: true }); fs.writeFileSync(path.join(KEEP, 'files', dir, path.basename(f)), bytes); }
      known.set(name, bytes);
      rows.push({ name, state, bytes: bytes.length, ...(state === 'as before' ? {} : factsOf(bytes)) });
    }
    for (const name of known.keys()) if (!here.has(name)) { rows.push({ name, state: 'GONE' }); known.delete(name); }
    let made = null; try { made = fs.readFileSync(path.join(WORK, 'made.txt'), 'utf8').trim(); } catch (e) { made = `(${e.code})`; }
    table.files.push({ step, dir, open: openFiles(), made, home: fs.readdirSync(CODEX_HOME_IN).sort(), rows }); save();
  }

  // ── the conversation's own acts, in the wrapper's words ──
  let p = null, runs = 0;
  async function program1() {
    p = new Program(program.argv, `program-${++runs}`, model).start();
    const r = await p.hello(); table.programs.push({ label: p.label, hello: answerOf(r) }); save();
    if (r.result === undefined) throw new Error(`the program did not answer initialize: ${S(answerOf(r))}`);
  }
  async function programOver() { const row = table.programs[table.programs.length - 1], was = p; p = null; if (was && row) { row.end = await was.end(); save(); } }   // a program that ended by itself too: its exit is a fact
  const parts = (name) => { const part = { name, facts: [] }; table.parts.push(part); return (what, fact) => { part.facts.push({ what, ...fact }); save(); }; };
  /** one part of a scene: its fault is said and the next part goes on, over a new program where the last one ended */
  async function part(name, run) {
    model.step = name; model.plan.length = 0;
    const note = parts(name);
    try { if (p && p.gone) await programOver(); if (!p) await program1(); await run(note); } catch (e) { note('NOT FORMED', { why: String((e && e.stack) || e).slice(0, 600) }); }
    if (model.held) model.held.release();
  }
  async function begin(note, mode) {
    const r = await p.ask('thread/start', { cwd: WORK, approvalPolicy: 'never', sandbox: 'danger-full-access', ...(mode ? { historyMode: mode } : {}) });
    note(`a conversation is started${mode ? ` (${mode} named)` : ' (no mode named)'}`, answerOf(r));
    const th = r.result && r.result.thread; if (!th || !th.id) throw new Error('no conversation was started');
    return { id: th.id, model: r.result.model || undefined };
  }
  const words = (mark, text = 'go on') => [{ type: 'text', text: `${mark} ${text}` }];
  /** a turn: the person's mark, the answers laid out, what may be done while it runs; → its id. What the model was sent goes to the notes. */
  async function turn(note, th, mark, plan, during = null) {
    const from = p.notes.length, asked = model.requests.length; model.plan.length = 0; model.plan.push(...plan);
    const r = await p.ask('turn/start', { threadId: th.id, input: words(mark), cwd: WORK, approvalPolicy: 'never', sandboxPolicy: { type: 'dangerFullAccess' }, model: th.model });
    const id = r.result && r.result.turn && r.result.turn.id;
    if (!id) { note(`turn ${mark}`, answerOf(r)); return null; }
    if (during) { const held = await model.holds(30000); if (!held) note(`turn ${mark}`, { notFormed: 'the model was never asked, so nothing was held' }); await during(id); if (model.held) model.held.release(); }
    const end = await p.until((m) => m.method === 'turn/completed' && m.params && m.params.turn && m.params.turn.id === id, during ? 20000 : 60000, from);
    note(`turn ${mark}`, { id, ended: end ? end.params.turn.status : `no end in ${during ? 20 : 60} s`, error: end && end.params.turn.error ? short(end.params.turn.error) : undefined, sent: model.requests.slice(asked).map((q) => ({ n: q.n, kind: q.kind, marks: q.marks })) });
    return id;
  }
  async function takeBack(note, th, beforeTurnId, what) {
    const from = p.notes.length, r = await p.ask('thread/revert', { threadId: th.id, beforeTurnId });
    if (r.result !== undefined) await p.until((m) => m.method === 'thread/reverted', 5000, from);
    await sleep(300);
    note(`TAKEN BACK ${what}`, { beforeTurnId, ...answerOf(r), notices: p.notes.slice(from).map((m) => ({ method: m.method, params: short(m.params) })) });
    return r.result !== undefined;
  }
  const marksIn = (x) => [...new Set(S(x).match(/VS-[A-Z]\d{1,3}(?!\d)/g) || [])];
  async function turnsOf(note, th, what) {
    const r = await p.ask('thread/turns/list', { threadId: th.id });
    const rows = r.result && (r.result.data || r.result.turns);
    const list = Array.isArray(rows) ? rows.map((t) => ({ id: t.id, status: t.status, marks: marksIn(t) })) : null;
    const read = await p.ask('thread/read', { threadId: th.id, includeTurns: true }), th2 = read.result && read.result.thread;
    note(`the turns it states, ${what}`, { list: list || answerOf(r), read: th2 && Array.isArray(th2.turns) ? th2.turns.map((t) => ({ id: t.id, marks: marksIn(t) })) : answerOf(read) });
    return list || [];
  }
  const idle = async (note, th, turnId, from) => { const end = await p.until((m) => m.method === 'turn/completed' && m.params && m.params.turn && m.params.turn.id === turnId, 20000, from); note('the turn is over', { ended: end ? end.params.turn.status : 'no end in 20 s' }); };
  /** NOTHING IS DONE for `ms` but the queue is listed: whether and when what waits starts by itself, and what the model is then sent */
  async function watched(note, th, what, ms = WATCH_MS) {
    const t0 = Date.now(), from = p.notes.length, asked = model.requests.length, rows = []; let was = null;
    while (Date.now() - t0 < ms && !p.gone) { const a = answerOf(await p.ask('thread/queue/list', { threadId: th.id })); if (S(a) !== was) { was = S(a); rows.push({ ms: Date.now() - t0, waits: a.result ? marksIn(a.result) : a, ...(rows.length ? {} : { whole: a }) }); } await sleep(500); }
    note(`WATCHED ${ms / 1000} s, ${what}`, { queue: rows, notices: p.notes.slice(from).map((m) => ({ ms: m.at - t0, method: m.method, turn: (m.params && (m.params.turnId || (m.params.turn && m.params.turn.id))) || undefined })).slice(0, 60), sent: model.requests.slice(asked).map((q) => ({ n: q.n, kind: q.kind, marks: q.marks })) });
  }

  // ── SCENE ONE ──
  let main = null, mode = null, kept = {};
  const sceneOne = (named) => part(`one, the files${named ? ` (${named} named)` : ''}`, async (note) => {
    const base = named ? 20 : 10, u = (i) => `VS-U${base + i}`, a = (i) => ({ say: `VS-A${base + i} done` });
    const th = await begin(note, named); await snapshot('one-started');
    const t1 = await turn(note, th, u(1), [a(1)]);
    const t2 = await turn(note, th, u(2), [{ write: 'printf VS-F1 > /vs/run/work/made.txt' }, a(2)]);
    const t3 = await turn(note, th, u(3), [a(3)]);
    await snapshot('one-three-turns'); await turnsOf(note, th, 'three turns');
    if (!(await takeBack(note, th, t3, 'before the third turn'))) { await snapshot('one-refused'); return; }
    main = th; mode = named; await snapshot('one-back-before-3');
    const t4 = await turn(note, th, u(4), [a(4)]); await snapshot('one-a-turn-after');
    await takeBack(note, th, t2, 'before the second turn'); await snapshot('one-back-before-2');
    const t5 = await turn(note, th, u(5), [a(5)]); await snapshot('one-a-turn-after-the-second');
    const t6 = await turn(note, th, u(6), [a(6)]); await snapshot('one-one-more-turn');
    await takeBack(note, th, t6, 'before the last turn, one of the newest file'); await snapshot('one-back-before-the-last');
    const t7 = await turn(note, th, u(7), [a(7)]); await snapshot('one-a-turn-after-the-third');
    await turnsOf(note, th, 'after the three');
    kept = { t1, t2, t3, t4, t5, t6, t7 };
  });
  await sceneOne(null);
  if (!main) await sceneOne('paginated');

  // ── SCENE TWO ──
  await part('two, the running turn itself', async (note) => {
    const th = await begin(note, mode); await turn(note, th, 'VS-U31', [{ say: 'VS-A31 done' }]);
    await turn(note, th, 'VS-U32', [{ hold: true, say: 'VS-A32 done' }], async (id) => { await takeBack(note, th, id, 'to the running turn itself'); });
    await snapshot('two-the-running-turn'); await turnsOf(note, th, 'after it'); await turn(note, th, 'VS-U33', [{ say: 'VS-A33 done' }]); await snapshot('two-a-turn-after-the-running-one');
  });
  await part('two, an earlier turn while one runs', async (note) => {
    const th = await begin(note, mode); await turn(note, th, 'VS-U34', [{ say: 'VS-A34 done' }]);
    const t2 = await turn(note, th, 'VS-U35', [{ say: 'VS-A35 done' }]);
    await turn(note, th, 'VS-U36', [{ hold: true, say: 'VS-A36 done' }], async () => { await takeBack(note, th, t2, 'to an earlier turn while a later one runs'); });
    await snapshot('two-an-earlier-turn-while-one-runs'); await turnsOf(note, th, 'after it'); await turn(note, th, 'VS-U37', [{ say: 'VS-A37 done' }]);
  });
  await part('two, a turn nobody knows, words that are no turn', async (note) => {
    const th = await begin(note, mode); await turn(note, th, 'VS-U44', [{ say: 'VS-A44 done' }]); await turn(note, th, 'VS-U45', [{ say: 'VS-A45 done' }]); await snapshot('two-before-the-refusals');
    await takeBack(note, th, crypto.randomUUID(), 'to a turn nobody knows'); await snapshot('two-after-an-unknown-turn');
    await takeBack(note, th, 'not-a-turn', 'to words that are no turn'); await snapshot('two-after-words-that-are-no-turn');
    await turnsOf(note, th, 'after both refusals'); await turn(note, th, 'VS-U46', [{ say: 'VS-A46 done' }]); await snapshot('two-a-turn-after-the-refusals');
  });
  await part('two, the very first turn', async (note) => {
    const th = await begin(note, mode), t1 = await turn(note, th, 'VS-U41', [{ say: 'VS-A41 done' }]); await turn(note, th, 'VS-U42', [{ say: 'VS-A42 done' }]);
    await takeBack(note, th, t1, 'to the very first turn'); await snapshot('two-the-first-turn'); await turnsOf(note, th, 'after it');
    await turn(note, th, 'VS-U43', [{ say: 'VS-A43 done' }]); await snapshot('two-a-turn-after-the-first');
  });
  await part('two, the older kind', async (note) => {
    const th = await begin(note, 'legacy'); await turn(note, th, 'VS-U51', [{ say: 'VS-A51 done' }]);
    const t2 = await turn(note, th, 'VS-U52', [{ say: 'VS-A52 done' }]);
    await takeBack(note, th, t2, 'in a conversation of the older kind'); await snapshot('two-the-older-kind');
  });
  await part('two, a steered pair', async (note) => {
    const th = await begin(note, mode); await turn(note, th, 'VS-U61', [{ say: 'VS-A61 done' }]);
    const t2 = await turn(note, th, 'VS-U62', [{ hold: true, say: 'VS-A62 done' }, { say: 'VS-A63 done' }], async (id) => {
      note('steered', answerOf(await p.ask('turn/steer', { threadId: th.id, input: words('VS-S1'), expectedTurnId: id, clientUserMessageId: 'vs-steered-1' })));
    });
    await turnsOf(note, th, 'with a steered pair'); await snapshot('two-steered');
    await takeBack(note, th, t2, 'to the turn that holds the pair'); await turn(note, th, 'VS-U64', [{ say: 'VS-A64 done' }]);
  });
  const waiting = (no, name, what, act) => part(`two, two messages waiting: ${name}`, async (note) => {
    const th = await begin(note, mode), u = (i) => `VS-U${no + i}`; await turn(note, th, u(1), [{ say: `VS-A${no + 1} done` }]);
    await turn(note, th, u(2), [{ hold: true, say: `VS-A${no + 2} done` }], async (id) => {
      for (const i of [1, 2]) note(`queued VS-Q${no + i}`, answerOf(await p.ask('thread/queue/add', { threadId: th.id, input: words(`VS-Q${no + i}`), clientUserMessageId: `queued-${no + i}` })));
      await act(note, th, id);
    });
    await watched(note, th, what); await turnsOf(note, th, 'after the watch'); await snapshot(`two-waiting-${no}`);
    await turn(note, th, u(3), [{ say: `VS-A${no + 3} done` }]);
    await watched(note, th, 'after the next turn', 12000); await turnsOf(note, th, 'at the end');   // what starts late starts in here, never in the next part, whose answers are laid out for its own turns
  });
  const interrupted = async (note, th, id) => { const from = p.notes.length; note('interrupted', answerOf(await p.ask('turn/interrupt', { threadId: th.id, turnId: id }))); await idle(note, th, id, from); };
  await waiting(110, 'the running turn taken back', 'after the running turn was taken back', (note, th, id) => takeBack(note, th, id, 'to the running turn, two messages waiting'));
  await waiting(120, 'interrupted, then taken back', 'after the interrupted turn was taken back', async (note, th, id) => { await interrupted(note, th, id); await takeBack(note, th, id, 'to the interrupted turn, two messages waiting'); });
  await waiting(130, 'interrupted alone', 'after the interrupt', interrupted);
  const compact = async (note, th) => {
    const from = p.notes.length; model.compacting = true; const r = await p.ask('thread/compact/start', { threadId: th.id }, 60000);
    const end = await p.until((m) => m.method === 'turn/completed', 30000, from); await sleep(500); model.compacting = false;
    note('COMPACTED', { ...answerOf(r), turn: end ? short(end.params.turn) : 'no turn ended in 30 s', notices: p.notes.slice(from).map((m) => m.method) });
  };
  await part('two, to a turn before a compaction', async (note) => {
    const th = await begin(note, mode); await turn(note, th, 'VS-U81', [{ say: 'VS-A81 done' }]);
    const t2 = await turn(note, th, 'VS-U82', [{ say: 'VS-A82 done' }]);
    await compact(note, th); await turn(note, th, 'VS-U83', [{ say: 'VS-A83 done' }]);
    await snapshot('two-compacted'); await turnsOf(note, th, 'with a compaction');
    await takeBack(note, th, t2, 'to a turn before the compaction'); await snapshot('two-back-before-the-compaction');
    await turn(note, th, 'VS-U84', [{ say: 'VS-A84 done' }]); await snapshot('two-a-turn-after-that'); await turnsOf(note, th, 'after that');
  });
  await part('two, to a turn after a compaction', async (note) => {
    model.summary = { say: 'VS-C2 the summary' };
    const th = await begin(note, mode); await turn(note, th, 'VS-U91', [{ say: 'VS-A91 done' }]);
    await compact(note, th); await turn(note, th, 'VS-U92', [{ say: 'VS-A92 done' }]);
    const t3 = await turn(note, th, 'VS-U93', [{ say: 'VS-A93 done' }]);
    await takeBack(note, th, t3, 'to a turn after the compaction'); await turn(note, th, 'VS-U94', [{ say: 'VS-A94 done' }]); await snapshot('two-back-after-a-compaction');
  });

  // ── SCENE THREE ──
  async function endProgram(step) {   // its end, and the whole of its home as it left it (its own database too: no sign-in is in there)
    await programOver(); model.step = step;
    try { await snapshot(step); } catch (e) { table.files.push({ step, notRead: String((e && e.message) || e).slice(0, 200) }); save(); }
    try { fs.cpSync(CODEX_HOME_IN, path.join(KEEP, `home-${step}`), { recursive: true }); } catch (e) { table.programs[table.programs.length - 1].homeNotKept = e.code || e.message; }
  }
  await endProgram('three-the-program-ended');
  await part('three, resumed by its id', async (note) => {
    if (!main) throw new Error('scene one was never taken back');
    const r = await p.ask('thread/resume', { threadId: main.id, cwd: WORK, approvalPolicy: 'never', sandbox: 'danger-full-access', excludeTurns: true });
    note('resumed', answerOf(r)); await snapshot('three-resumed'); await turnsOf(note, main, 'resumed');
    await turn(note, main, 'VS-U101', [{ say: 'VS-A101 done' }]); await snapshot('three-a-turn-after-the-resume');
  });
  await part('three, a fork and a take-back in it', async (note) => {
    if (!main) throw new Error('scene one was never taken back');
    const r = await p.ask('thread/fork', { threadId: main.id, cwd: WORK, approvalPolicy: 'never', sandbox: 'danger-full-access' });
    note('forked', answerOf(r)); const id = r.result && r.result.thread && r.result.thread.id; if (!id) throw new Error('no fork');
    const th = { id, model: r.result.model || undefined }; await snapshot('three-forked');
    const list = await turnsOf(note, th, 'in the fork');
    await turn(note, th, 'VS-U102', [{ say: 'VS-A102 done' }]); await snapshot('three-a-turn-in-the-fork');
    const inherited = (list.find((t) => t.id === kept.t5) || list.find((t) => t.marks.some((m) => /^VS-U[12]5$/.test(m))) || {}).id || kept.t5;
    await takeBack(note, th, inherited, 'to a turn the fork inherited'); await snapshot('three-back-in-the-fork');
    await turn(note, th, 'VS-U103', [{ say: 'VS-A103 done' }]); await snapshot('three-a-turn-after-that'); await turnsOf(note, th, 'in the fork, after that');
  });
  await endProgram('the-end');
  await model.close(); save();

  // ── the short reading, printed ──
  console.log(`${program.standIn ? 'A STAND-IN' : `codex ${table.codexVersion}`} · ${table.parts.length} parts · ${model.requests.length} requests to the model · ${model.refused.length} refused at it`);
  for (const q of table.parts) { console.log(`· ${q.name}`); for (const f of q.facts) if (/^TAKEN BACK|^WATCHED|^NOT FORMED|^turn /.test(f.what)) console.log(`    ${f.what}: ${f.why || (f.error ? `REFUSED ${S(f.error)}` : f.result !== undefined ? 'done' : f.sent ? `${f.ended ? `${f.ended}; ` : ''}the model was sent ${f.sent.map((x) => S(x.marks)).join(' then ')}` : S(f)).slice(0, 400)}`); }
  for (const s of table.files) console.log(`· files after ${s.step}: ${(s.rows || []).map((x) => `${path.basename(x.name)} ${x.state}`).join(' · ') || 'none'}`);
  process.exit(0);
}

if (argv[0] === '--inside') await inside(argv[1] === 'proof');
else await outside();
