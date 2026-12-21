// B-60a0 U4 (主开发 r14060 / r14067, lane card-door-in-chat): THE CODEX JUMP LEGS' ONE PLACE — ONE REAL data/bin/codex-chat-wrapper.js in
// its own folder over the stand-in app-server (scripts/fixtures/codex-stand-in-app-server.cjs — no real codex in any leg), its records,
// the stand-in's starts and every JSON-RPC line each of its processes got. Not a suite (no tier row). THE KILL LAW (as
// scripts/lib/claude-jump-legs.mjs): a wrapper is ended by its handle; a process it started only by its identity.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { idOf, endId, endChild } from './ends-by-identity.mjs';
export { until, sleep, recOf, lines, alive, hold, anchorOf, runSections } from './claude-jump-legs.mjs';
import { until, recOf, lines, hold } from './claude-jump-legs.mjs';

export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
export const WRAPPER = path.join(REPO, 'data/bin/codex-chat-wrapper.js');
export const STAND_IN = path.join(REPO, 'scripts/fixtures/codex-stand-in-app-server.cjs');
const kids = [];
process.on('exit', () => { for (const k of kids) endChild(k, 'SIGKILL'); });
const env0 = (() => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(VIBESPACE_|CODEX_|CLAUDE_|STAND_IN_)/.test(k)) delete e[k]; return { ...e, VIBESPACE_SKIP_AGENT_HOOKS: '1' }; })();
export const FROM = 'alpha · crew', TEXT = 'please look at the build output';
export const HEAD = (level) => `[jump · ${level} · from ${FROM}: your running turn was stopped; what it did stays]`;
export const frame = (level, text = TEXT, extra = {}) => ({ type: 'peer-message', text, fromName: FROM, cardText: null, kind: 'peer', jump: level, jumpId: 'agent-groups:g-00000001:gm-1', ...extra });
export const person = (text, msgId) => ({ type: 'chat-input', text, msgId });
const ev = (r) => (r && r.type === 'event_msg' && r.payload ? r.payload : null);
export const answers = (w) => w.events('peer_message_result');
export const answer = (w) => answers(w).find((p) => p.jump);
export const back = (w) => answers(w).find((p) => p.ok === false && !p.mode && p.text === TEXT);
export const notices = (w) => w.events('jump_notice');
export const lostLine = (w) => notices(w).find((p) => p.jump && p.jump.lost);
export const userText = (r) => ((r && r.params && Array.isArray(r.params.input)) ? r.params.input : []).filter((x) => x && x.type === 'text').map((x) => x.text).join(' ');

/** ONE WRAPPER in its own folder under `root` over the stand-in → its records, the stand-in's starts and what each process got */
export function makeStart(root) {
  return function start(tag, { script = WRAPPER, env = {} } = {}) {
    const d = path.join(root, tag); fs.mkdirSync(d, { recursive: true });
    const caps = path.join(d, 'cap'); fs.mkdirSync(caps, { recursive: true });
    const meta = path.join(d, 's.json'), buf = path.join(d, 's.buf'), argvLog = path.join(d, 'argv.jsonl');
    const k = spawn(process.execPath, [script, buf, meta, process.execPath, STAND_IN], { cwd: d, stdio: ['pipe', 'pipe', 'ignore'],
      env: { ...env0, HOME: d, CODEX_WEBUI_CWD: d, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', STAND_IN_ARGV_LOG: argvLog, STAND_IN_CAPTURE_DIR: caps, ...env } });
    kids.push(k);
    const recs = []; let out = '';
    // r14561 / r14570: THE SUITE's PIPE INTO THE WRAPPER's INPUT IS HEARD (the product's own r7736 form) — a write that meets a wrapper no
    // longer reading (EPIPE) is a FACT kept on its scene by the write's own callback (send: its code, the frame's type), never the
    // suite's death by an error event nobody heard (the first try at C2 0d6396d46)
    const inputLost = [];
    k.stdin.on('error', () => { });
    k.stdout.setEncoding('utf8');
    k.stdout.on('data', (c) => { out += c; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    const w = {
      d, k, recs, meta, starts: () => lines(argvLog).filter((x) => x && !x.ev),
      /** B-60a0 U4 KILL: the stand-in's events, in their order ({pid, ev: 'begin' | 'goal' | 'resume', …}) */
      evs: () => lines(argvLog).filter((x) => x && x.ev),
      /** every JSON-RPC request the stand-in process `pid` got (the first process when none named) */
      rpc: (pid = null) => { const st = lines(argvLog).filter((x) => x && !x.ev); const p = pid || (st[0] && st[0].pid); return p ? lines(path.join(caps, p + '.jsonl')).filter((x) => x && x.method) : []; },
      events: (type) => recs.map(ev).filter((p) => p && p.type === type),
      inputLost,
      send: (o) => k.stdin.write(JSON.stringify(o) + '\n', (e) => { if (e) inputLost.push({ code: e.code || String(e.message || e), type: (o && o.type) || null }); }),
      log: () => { try { return fs.readFileSync(path.join(d, 'codex-chat-wrapper.log'), 'utf8'); } catch { return ''; } },
      gone: () => k.exitCode !== null || k.signalCode !== null,
      up: () => until(() => !!(recOf(meta) || {}).threadId && (recOf(meta) || {}).childPid > 1, 8000).then((ok) => { const m = recOf(meta) || {}; hold(k.pid, m.childPid); return ok; }),
      /** a person's turn RUNNING: its turn/start sent and its turn started */
      running: async (text, msgId = 'm-' + tag) => { const n = w.events('task_started').length; w.send(person(text, msgId)); return until(() => w.events('task_started').length > n && w.rpc().some((r) => r.method === 'turn/start' && userText(r) === text), 8000); },
      end: async () => { endChild(k, 'SIGTERM'); await until(() => k.exitCode !== null || k.signalCode !== null, 6000); },
    };
    return w;
  };
}
