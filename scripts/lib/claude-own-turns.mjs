// A CLAUDE CHAT WRAPPER OVER A PROGRAM THAT BEGINS TURNS BY ITSELF: the REAL data/bin/chat-wrapper.js (or a changed copy) over scripts/fixtures/claude-self-starts-cli.cjs, and a scene's hands on both ends. The world of test-claude-hold (the
// wrapper alone) and of test-member-hold-programs (with the hub's half). Every wait is for a fact and is bounded by a clock that no suite moves.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const REPO = path.resolve(new URL('../..', import.meta.url).pathname), S = JSON.stringify, { ClaudeCodeAdapter } = createRequire(import.meta.url)('../../src/adapters/claude-code.js');
export const REAL = path.join(REPO, 'data/bin/chat-wrapper.js');
export const until = async (is, what, ms = 20000) => { for (const by = performance.now() + ms; ;) { if (is()) return; if (performance.now() > by) throw new Error(`${what} never came`); await new Promise((r) => setTimeout(r, 5)); } };
const lines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); } catch { return []; } };
export function ownTurns(dir) {
  const ad = new ClaudeCodeAdapter({ buffersDir: dir }), line = []; let nth = 0, free = 6;
  /** one conversation: a wrapper `id` in the folder `d`, its program behind it. `heard(record)`: each line as it comes. A wrapper that starts anew in the same folder goes on with the same notes of the program's */
  function open(file, env = {}, { d = path.join(dir, `s${++nth}`), id = 's', heard = () => { } } = {}) {
    const wait = (is, what) => until(is, what, file === REAL ? 20000 : 6000);   // what a red copy never says is not waited for as long: its reading stands beside it
    const home = path.join(d, 'home'); fs.mkdirSync(home, { recursive: true });
    const w = spawn(process.execPath, [file, path.join(d, `${id}.buf`), path.join(d, `${id}.json`), process.execPath, path.join(REPO, 'scripts/fixtures/claude-self-starts-cli.cjs')],
      { cwd: d, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, HOME: home, CLAUDE_CONFIG_DIR: home, OWN_DIR: d, VIBESPACE_SKIP_AGENT_HOOKS: '1', ...env } });
    const recs = [], gone = new Promise((r) => w.on('close', r)); let b = '';
    w.stdout.setEncoding('utf8'); w.stdout.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let r; try { r = JSON.parse(l); } catch { continue; /* no record */ } recs.push(r); heard(r); } });
    w.stdin.on('error', () => { });
    const s = {
      d, id, recs, write: (...o) => w.stdin.write(o.map((x) => S(x) + '\n').join('')), raw: (text) => w.stdin.write(text), until: (is, what) => wait(is, what), ends: async () => { w.kill('SIGKILL'); await gone; },
      holds: () => recs.filter((r) => r.type === 'webui_hold'), results: () => recs.filter((r) => r.type === 'result'), cuts: () => recs.filter((r) => r.type === 'result' && r.webui_hold_cut).map((r) => r.webui_hold_cut),
      inits: () => recs.filter((r) => r.subtype === 'init').length, idles: () => recs.filter((r) => r.subtype === 'session_state_changed' && r.state === 'idle').length, refusals: () => recs.filter((r) => r.type === 'user' && r.isSynthetic).length,
      requests: () => lines(path.join(d, 'requests.jsonl')).filter((r) => r.n), missed: () => lines(path.join(d, 'requests.jsonl')).filter((r) => r.nothing).length, stdin: () => lines(path.join(d, 'stdin.jsonl')), started: () => lines(path.join(d, 'start.jsonl')).at(-1),
      rests: () => { const l = recs.filter((r) => r.subtype === 'session_state_changed').at(-1); return !!l && l.state === 'idle'; },
      /** what the program was told, in order, the person's words and ours */
      told: () => s.stdin().filter((x) => x.type === 'user').map((x) => (Array.isArray(x.message.content) ? x.message.content.map((c) => c.text).join('') : x.message.content)), file: () => JSON.parse(fs.readFileSync(path.join(d, `${id}.json`), 'utf8')),
      say: (words, more = {}) => w.stdin.write(ad.formatChatInput(words, `m${++nth}`, more).stdinPayload + '\n'), ours: (words, more = {}) => s.write({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: words }] }, webui_msg_id: `o${++nth}`, webui_origin: 'auto-resume', ...more }), word: (x) => s.write({ type: 'own_word', word: x }),
      on: async (at = null, id = 'h1') => { const n = s.holds().length; s.write({ type: 'hold', on: true, until: at, id }); await wait(() => s.holds().length > n, 'the word that it began'); }, off: async (id = 'h1') => { const n = s.holds().length; s.write({ type: 'hold', on: false, id }); await wait(() => s.holds().slice(n).some((h) => h.on === false && h.cut), 'the word that it is over'); },
      turn: async (words) => { const n = s.results().length, i = s.idles(); s.say(words); await wait(() => s.results().length > n && s.idles() > i, `the end of «${words.slice(0, 30)}»`); },
      /** a long turn runs */
      long: async (words = 'HOLD- the long work') => { s.say(words); await wait(() => recs.some((r) => r.type === 'assistant' && S(r).includes('answered: ' + words.slice(0, 20))), 'the long turn'); },
      /** the program begins a turn by itself; «go» lies behind whatever the wrapper wrote at its first line */
      own: async (x) => { const n = s.inits(), i = s.idles(); s.word(x); await wait(() => s.inits() > n, `a turn on ${x}`); s.word('go'); await wait(() => s.idles() > i, `the end of the turn on ${x}`); return s.results().at(-1); },
      /** the program has read all that was written so far */
      readOn: async () => { const n = s.missed(); s.word('fire:nothing of that name'); await wait(() => s.missed() > n, 'the program, read on'); },
    };
    return s;
  }
  /** one of them, and `play` over it → what it read, or { threw }: six at a time */
  async function scene(file, env, play) {
    if (free) free--; else await new Promise((r) => line.push(r));
    const s = open(file, env);
    try { return await play(s) || {}; } catch (e) { return { threw: String(e && e.message) }; } finally { await s.ends(); if (line.length) line.shift()(); else free++; }
  }
  return { open, scene };
}
