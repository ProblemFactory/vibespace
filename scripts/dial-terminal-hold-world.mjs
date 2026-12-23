// dial-terminal-hold-world.mjs — THE ONE SETUP of row B-fb3d's three fast suites (a fast row's ten seconds, 主开发 r15333; lane bl-paired-term, 2026-12-22):
// test-dial-terminal-hold (①–③: the holder's texts, the attach, the wrapper) and test-dial-terminal-owed (④–⑥: what is owed, a Resume's ladder,
// Terminate) import it, and since 主开发 r16737 test-dial-terminal-back (⑦, ⑧: the way back, no start beside a running program). Every line below is test-dial-terminal-hold's own setup, moved word for word, and the attach's `key` and `size` since; the folder and the copies carry the running
// suite's own name. Each suite builds its own, in its own process. NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** waits on an EFFECT, at most `looks` times 10 ms: looked at every 1 ms at first (most are there at once), then every 10; a wait that runs out answers false (the leg that needs it is red by name) */
const waitFor = async (fn, looks = 800) => { for (let i = 0, left = looks * 10; left > 0; i++) { if (fn()) return true; const ms = i < 10 ? 1 : 10; await sleep(ms); left -= ms; } return !!fn(); };
const HOLD = require(path.join(REPO, 'src/spawn/dial-hold.js'));
const { DialSessionBridge, REFUSALS } = require(path.join(REPO, 'src/dial-session-bridge.js'));
const { Mux, PROTO_VERSION } = require(path.join(REPO, 'src/agentd/mux.js'));
const WHO = path.basename(process.argv[1] || 'dial-terminal-hold', '.mjs').replace(/^test-/, '');   // each suite's own folder and copies
const M = mutantCopies(WHO, REPO);
const ROOT = scratchDir(WHO);
const J = JSON.stringify, TOKEN = 'attach-fixture-' + 'secret';
const OVER = HOLD.EXIT_ENDED;
const err = (code, m = 'the stand-in refused') => Object.assign(new Error(m), code ? { code } : {});
/** a stand-in machine: `how` = { dial: error } | { open: error } | { ready: error } | { exit: code } | { mute: true } (no answer to the open). Its client answers a way back `existing`, as
 *  the real one does at the holder's word (below); a kill is ANSWERED with an exit of 0, as the agent answers a hangup */
const machine = (how, opens) => async () => {
  if (how.dial) throw how.dial;
  return { openSession: async (o) => {
    if (how.open) throw how.open;
    opens.push(o.cmd);
    const h = { ready: how.mute ? new Promise(() => { }) : how.ready ? Promise.reject(how.ready) : Promise.resolve({ pid: 4242, ...(o.kept ? { existing: true } : {}) }), write: () => true, credit() { }, resize() { }, over: false, told: false, kill() { if (!h.over) { h.over = true; setImmediate(() => { h.onExit?.(0); h.told = true; }); } }, onData: null, onExit: null, onWritable: null };
    h.ready.catch(() => { });
    if ('exit' in how) { const end = () => (h.onExit ? (h.over = true, h.onExit(how.exit)) : setTimeout(end, 5)); setTimeout(end, 5); }
    how.handle = h;
    return h;
  } };
};
/** the attach's side of the bridge in this process: hello, the open, what it is answered and shown */
async function knockOn(port, hold, spec = { cmd: 'x', args: [] }, looks = 800) {
  let shown = ''; const got = [], sock = net.connect(port, '127.0.0.1'); await new Promise((r) => sock.once('connect', r)); sock.on('error', () => { });
  const mux = new Mux(sock, { heartbeat: false, onControl: (m) => got.push(m), onData: (c, x) => { shown += x; mux.credit(c, x.length); }, onDead() { } }), has = (...ops) => got.some((m) => ops.includes(m.op));
  mux.control({ op: 'hello', protoVersion: PROTO_VERSION, hostToken: TOKEN }); await waitFor(() => has('hello-ack'));
  mux.control({ op: 'open-session', chan: 1, cmd: spec.cmd, args: spec.args, cols: 80, rows: 24, hold }); await waitFor(() => has('session-open', 'session-error', 'session-exit'), looks);
  return { got, has, text: () => shown, key: () => mux.data(1, Buffer.from('k')), size: () => mux.control({ op: 'resize-session', chan: 1, cols: 90, rows: 30 }), end: () => sock.destroy() };
}

export { require, REPO, read, sleep, waitFor, HOLD, DialSessionBridge, REFUSALS, Mux, PROTO_VERSION, M, ROOT, J, TOKEN, OVER, err, machine, knockOn };
