// B-60a0 U3 (主开发 r13948 / r13950 / r13973, lane card-door-in-chat): THE CLAUDE JUMP LEGS' ONE PLACE — what scripts/test-claude-jump.mjs
// and scripts/test-claude-jump-restart.mjs share: ONE WRAPPER in its own folder over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs,
// run through a small executable in the leg's folder — no real agent program in any leg), its records, the stand-in's starts and what each
// of its processes got; the frames a leg writes; the sections' runner (side by side in waves, said in order). Not a suite (no tier row).
// THE KILL LAW: a wrapper is ended by its handle (endChild); a process it started is ended only by its identity read while the kernel lists
// it as that wrapper's child (endId) — never a bare number, never a group.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { idOf, endId, endChild } from './ends-by-identity.mjs';

export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
export const WRAPPER = path.join(REPO, 'data/bin/chat-wrapper.js');
export const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (fn, ms) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await sleep(20); return fn(); };
const kids = [], ids = [];
process.on('exit', () => { for (const k of kids) endChild(k, 'SIGKILL'); for (const id of ids) endId(id, 'SIGKILL'); });
const kidsOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).map(Number).filter((n) => n > 1); } catch { return []; } };
/** a process this suite may end later: its identity, read only while the kernel lists it as `holderPid`'s child */
export const hold = (holderPid, pid) => { if (holderPid && kidsOf(holderPid).includes(Number(pid))) { const id = idOf(pid); if (id) { ids.push(id); return id; } } return null; };
export const alive = (pid) => Number(pid) > 1 && fs.existsSync(`/proc/${Number(pid)}`);
export const recOf = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
export const lines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { return []; } };
const env0 = (() => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(VIBESPACE_|CLAUDE_CODE_|CLAUDE_WEBUI_|STAND_IN_|STUB_)/.test(k)) delete e[k]; return { ...e, VIBESPACE_SKIP_AGENT_HOOKS: '1' }; })();
export const SID0 = 'c1a0de00-1111-4222-8333-944455556666';
export const START = ['--resume', SID0, '--name', 'jump-leg', '--model', 'model-a', '--permission-mode', 'default'];
export const FROM = 'alpha · crew', TEXT = 'please look at the build output';
export const HEAD = (level) => `[jump · ${level} · from ${FROM}: your running turn was stopped; what it did stays]`;
export const frame = (level, text = TEXT) => ({ type: 'peer-message', text, fromName: FROM, cardText: null, kind: 'peer', jump: level, jumpId: 'agent-groups:g-00000001:gm-1' });
/** r13987 road (a): the hub's OWN ask rules as its kill frame carries them (src/server/conversation-deliver.js reads src/agent-tool-rules.js) */
const AT = createRequire(import.meta.url)(path.join(REPO, 'src/agent-tool-rules.js'));
export const ASKS = { rules: AT.claudeAskRules(), modes: [...AT.ASK_RULE_MODES], allow: AT.claudeAllowRules() };
export const killFrame = (text = TEXT) => ({ ...frame('kill', text), asks: ASKS });
export const person = (text, msgId, extra = {}) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: msgId, ...extra });
export const pr = (w) => w.rec((r) => r.type === 'peer_result' && r.jump);
export const back = (w) => w.rec((r) => r.type === 'peer_result' && r.ok === false && !r.mode);
export const notice = (w) => w.rec((r) => r.type === 'jump_notice' && !(r.jump && r.jump.lost));
export const lostLine = (w) => w.rec((r) => r.type === 'jump_notice' && r.jump && r.jump.lost);
export const turnText = (w, text) => w.delivered().filter((x) => x.how === 'turn' && x.text === text).length;

/** ONE WRAPPER in its own folder under `root` over the stand-in: its records (its stdout), the stand-in's starts, what each process got */
export function makeStart(root) {
  return function start(tag, { script = WRAPPER, env = {}, args = START, metaFile = null, bufFile = null } = {}) {
    const d = path.join(root, tag); fs.mkdirSync(d, { recursive: true });
    const cli = path.join(d, 'stand-in-cli');   // the CLI's command: an executable that runs the stand-in (its argv is the CLI's own list)
    fs.writeFileSync(cli, `#!/bin/sh\nexec '${process.execPath}' '${STAND_IN}' "$@"\n`, { mode: 0o755 });
    const caps = path.join(d, 'cap'); fs.mkdirSync(caps, { recursive: true });
    const meta = metaFile || path.join(d, 's.json'), buf = bufFile || path.join(d, 's.buf');
    const argvLog = path.join(d, 'argv.jsonl'), dlv = path.join(d, 'delivered.jsonl');
    const k = spawn(process.execPath, [script, buf, meta, cli, ...args], { cwd: d, stdio: ['pipe', 'pipe', 'ignore'],
      env: { ...env0, HOME: d, CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1', STAND_IN_ARGV_LOG: argvLog, STAND_IN_CAPTURE_DIR: caps, STAND_IN_DELIVERED: dlv, STAND_IN_MARK: 'env-' + tag, ...env } });
    kids.push(k);
    const recs = []; let out = '';
    k.stdout.setEncoding('utf8');
    k.stdout.on('data', (c) => { out += c; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    const inits = () => recs.filter((r) => r.type === 'system' && r.subtype === 'init').length;
    const w = {
      d, k, cli, recs, meta, buf, starts: () => lines(argvLog), capOf: (pid) => lines(path.join(caps, pid + '.jsonl')), delivered: () => lines(dlv),
      send: (o) => k.stdin.write(JSON.stringify(o) + '\n'),
      sendAll: (...os) => k.stdin.write(os.map((o) => JSON.stringify(o) + '\n').join('')),   // ONE write: the wrapper reads them in one chunk
      rec: (pred) => recs.find(pred), all: (pred) => recs.filter(pred),
      log: () => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } },
      gone: () => k.exitCode !== null || k.signalCode !== null,
      up: () => until(() => (recOf(meta) || {}).childPid > 1, 8000).then((ok) => { const m = recOf(meta) || {}; hold(k.pid, m.childPid); return ok; }),
      holdChild: () => { const m = recOf(meta) || {}; return hold(k.pid, m.childPid); },
      /** a person's turn RUNNING: its init said, and its first words */
      running: async (text, msgId = 'm-' + tag) => { const n = inits(); w.send(person(text, msgId)); return until(() => inits() > n && recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message || {}).includes('working on: ' + text)), 8000); },
      end: async () => { endChild(k, 'SIGTERM'); await until(() => k.exitCode !== null || k.signalCode !== null, 6000); },
    };
    return w;
  };
}

/** a red control's product edit, its anchor judged BY NAME (`ok` is the suite's): anything but exactly one match is a red row of its own */
export const anchorOf = (ok) => function editAnchor(text, from, to, file) {
  const n = String(text).split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 110)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
};

/** THE SECTIONS: each a scene of its own; they RUN side by side in `waves` and their verdicts are SAID in their order once all ended */
export async function runSections(sections, waves, ok) {
  const said = new Map();
  const runOne = async (i) => {
    const [title, fn] = sections[i];
    const out = [];
    const okc = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); out.push(['ok', c, n, e]); };
    okc.note = (s) => out.push(['note', s]);
    try { await fn(okc); } catch (e) { out.push(['ok', false, `${title}: the section threw (${(e && e.stack) || e})`]); }
    said.set(i, [title, out]);
  };
  const all = new Set(waves.flat());
  ok(sections.every((_, i) => all.has(i)), `every section rides a wave (${sections.length})`);
  for (const wave of waves) await Promise.all(wave.filter((i) => i < sections.length).map(runOne));
  for (let i = 0; i < sections.length; i++) {
    const [title, out] = said.get(i) || [sections[i][0], [['ok', false, 'the section never ran']]];
    console.log(title);
    for (const x of out) { if (x[0] === 'note') console.log('  ' + x[1]); else ok(x[1], x[2], x[3]); }
  }
}
