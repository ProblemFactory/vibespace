// AN ANTIGRAVITY CONVERSATION (row B-b79a): the REAL data/bin/agy-wrapper.js over a stand-in `agy` that takes its mode, its model and its effort as it starts, as the real one does, and
// notes each start and each message with what it ran under. So every scene is judged by what RAN. The world of test-agy-waits-its-mode and test-agy-waits-left.
import { anchored, scratch } from '../scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from '../mutant-copy.mjs';

const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
export const agyWorld = (name, ORDER) => {
  const REL = 'data/bin/agy-wrapper.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), M = mutantCopies(name, REPO), REAL = path.join(REPO, REL);
  const redOf = (tag, ...edits) => M.write(REL, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), SRC), tag);
  const dir = scratch(name); fs.mkdirSync(dir, { recursive: true });

  // the program: `started` gets a line a start, `ran` one a message. The message that runs ends when the file `end` is there; each «deny» in it is a tool it skips, said on stderr.
  // HOLD: it says nothing (its init neither) before the file `opens` is there; a mode's name: only one that was started in that mode. NAMES: the mode it names itself at every start, whatever it was started in; SAYS: a line it writes on stderr at every start; the file `dies`: it ends by itself, ENDS: with this exit code; STAYS: it takes no SIGTERM, only the end of its input
  const AGY = path.join(dir, 'agy');
  fs.writeFileSync(AGY, `#!${process.execPath}
  const fs = require('fs'), A = process.argv.slice(2), D = process.env.STAND_IN_DIR, flag = (f) => { const i = A.indexOf(f); return i < 0 ? '' : A[i + 1]; };
  if (A.includes('--version')) { console.log('1.5.32'); process.exit(0); }
  const mode = A.includes('--dangerously-skip-permissions') ? 'all' : flag('--mode') || 'own', under = [mode, flag('--model') || '-', flag('--effort') || '-'].join(' '), id = flag('--conversation') || 'c0000000-0000-4000-8000-000000000001';
  const note = (f, l) => fs.appendFileSync(D + '/' + f, l + '\\n'), put = (o) => process.stdout.write(JSON.stringify(o) + '\\n'), there = (f) => fs.existsSync(D + '/' + f);
  if (process.env.STAYS) process.on('SIGTERM', () => { });   // before its first word: the wrapper answers a sign-in link with that signal at once, and one that came first ended both (a hosted first try, 12-28)
  let b = '', runs = false, said = false; note('started', under); if (process.env.SAYS) process.stderr.write(process.env.SAYS + '\\n');
  process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const t = JSON.parse(b.slice(0, i)).message.content; b = b.slice(i + 1); runs = true; note('ran', (/^The user allowed/.test(t) ? 'again' : t.split('\\n').pop()) + ': ' + under); (t.match(/deny/g) || []).forEach((x, i) => process.stderr.write('Tool "run_command(ls' + (i || '') + ')" requires approval and was skipped.\\n')); } });
  process.stdin.on('end', () => process.exit(0));
  setInterval(() => { if (!said && (!['1', mode].includes(process.env.HOLD) || there('opens'))) { said = true; put({ event: 'init', conversation_id: id, init: { cwd: D, tools: [], permission_mode: process.env.NAMES || mode } }); } if (there('dies')) { process.exit(Number(process.env.ENDS) || 3); }
    if (runs && there('end')) { fs.unlinkSync(D + '/end'); runs = false; put({ event: 'result', result: { conversation_id: id, status: 'SUCCESS', response: 'done' } }); } }, 10);
  `, { mode: 0o755 });

  let nth = 0, free = 8;   // eight at a time: a wrapper, its program and the suite are a hundred processes otherwise
  const line = [];
  /** one wrapper that begins under `mode` (`args`: the words behind its own at each start; `before`: what lies in its folder first), and `play` over it → what `play` read, and at the end what ran and what was started */
  const scene = async (file, { mode = '', order = ORDER, env = {}, args = [], before }, play) => {
    if (free) free--; else await new Promise((r) => line.push(r));
    const d = path.join(dir, `s${++nth}`), text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } }; fs.mkdirSync(d); before?.(d);
    const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), AGY, ...args], { stdio: ['pipe', 'pipe', 'ignore'],
      env: { ...process.env, HOME: d, STAND_IN_DIR: d, AGY_WEBUI_CWD: d, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_MODE: mode, AGY_WEBUI_MODE_ORDER: order, AGY_WEBUI_MODEL: '', AGY_WEBUI_EFFORT: '', AGY_WEBUI_RESUME_ID: '', AGY_WEBUI_AUTH_GRACE_MS: '20000', CLAUDE_WEBUI_SESSION_ID: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', ...env } });
    let got = '', recs = [], at = 0; w.stdout.on('data', (x) => { got += x; const to = got.lastIndexOf('\n') + 1; for (const l of got.slice(at, to).split('\n')) { try { if (l) recs.push(JSON.parse(l)); } catch { /* a line of another kind */ } } at = to; }); w.stdin.on('error', () => { });
    const gone = new Promise((r) => w.on('close', r)), lines = (f) => text(f).split('\n').filter(Boolean), put = (f) => { fs.writeFileSync(path.join(d, `${f}.new`), 'x'); fs.renameSync(path.join(d, `${f}.new`), path.join(d, f)); };
    const ended = (what) => { let t; return Promise.race([gone, new Promise((r, no) => { t = setTimeout(() => no(new Error(`${what}: the wrapper did not end`)), 20000); })]).finally(() => clearTimeout(t)); };
    const s = {
      of: (kind) => recs.filter((r) => r.type === 'acp' && r.kind === kind), ran: () => lines('ran'), started: () => lines('started'),
      until: async (is, what = '') => { for (let i = 0; i < 1500; i++) { if (is()) return; await new Promise((r) => setTimeout(r, 10)); } throw new Error(`${what || is} never came; ran: ${JSON.stringify(s.ran())}, started: ${JSON.stringify(s.started())}, the list: ${JSON.stringify(s.rows())}`); },
      /** what must not come: a copy's scene goes on as it comes, the real one's once there was time for it */
      orNever: async (is, ms = 600) => { for (const by = Date.now() + ms; !is() && Date.now() < by;) await new Promise((r) => setTimeout(r, 10)); },
      /** the lines in ONE piece of input → once the wrapper has read each */
      piece: async (...frames) => { const acks = () => recs.filter((r) => r.type === '_stdin_ack').length, had = acks(); w.stdin.write(frames.map((f) => JSON.stringify(f) + '\n').join('')); await s.until(() => acks() === had + frames.length, 'an ack'); },
      /** a line as it is, a frame or a piece of one */
      line: (text) => { w.stdin.write(text + '\n'); },
      /** …and all of them are dealt with: the list is said again behind them */
      readOn: async () => { const n = s.of('queue_changed').length; await s.piece({ type: 'queue-resync' }); await s.until(() => s.of('queue_changed').length > n, 'the list'); },
      picks: () => s.of('notice').filter((n) => n.noticeKind === 'command_applied'),   // what it said of each pick
      rows: () => (s.of('queue_changed').at(-1) || { items: [] }).items.map((r) => `${r.preview}${r.asSent ? ' (as sent)' : ''}`),
      ends: async () => { const n = s.of('prompt_end').length; put('end'); await s.until(() => s.of('prompt_end').length > n, 'the end of a turn'); }, begins: async (n) => s.until(() => s.ran().length >= n, `turn ${n}`),
      /** the turn that runs ends, and one more begins */
      on: async () => { const n = s.ran().length; await s.ends(); await s.begins(n + 1); }, opens: () => put('opens'), dies: async () => { put('dies'); await ended('the program ended'); }, killed: async () => { w.kill('SIGKILL'); await ended('killed'); },
      /** the card of the tool it skipped, or of the nth → «Allow once and retry» */
      again: async (n = 1) => { await s.until(() => s.of('permission_request').length >= n, 'the card'); return { type: 'permission-response', requestId: s.of('permission_request')[n - 1].requestId, approved: true, optionId: 'retry' }; },
      meta: () => { try { return JSON.parse(text('w.json')); } catch { return {}; } }, written: () => lines('w.json.all').filter((x, i, all) => x !== all[i - 1]).join(' '),
    };
    try { await s.until(() => s.started().length > 0, 'the start'); return { ...await play(s), ran: s.ran(), started: s.started() }; } catch (e) { return { threw: e.message, ran: s.ran(), started: s.started() }; } finally { w.kill('SIGKILL'); await gone; if (line.length) line.shift()(); else free++; }
  };
  const msg = (msgId, text) => ({ type: 'chat-input', msgId, text }), pick = (k) => (v) => ({ type: `set-${k === 'mode' ? 'permission-mode' : k}`, [k]: v }), show = (x) => JSON.stringify(x);
  /** the first message runs, the rest is sent in one piece; then as many turns as `turns` */
  const typed = (file, o, frames, turns) => scene(file, o, async (s) => { await s.piece(msg('m1', 'one')); await s.begins(1); await s.piece(...frames); await s.readOn(); const rows = s.rows(), items = s.of('queue_changed').at(-1).items.map(({ mode, asSent, waits }) => ({ mode, asSent, waits })); for (let i = 0; i < turns; i++) await s.on(); return { rows, items, picks: s.picks() }; });
  return { program: AGY, REAL, redOf, scene, typed, msg, m1: msg('m1', 'one'), m2: msg('m2', 'two'), m3: msg('m3', 'three'), mode: pick('mode'), model: pick('model'), effort: pick('effort'), show, is: (a, b) => show(a) === show(b) };
};
