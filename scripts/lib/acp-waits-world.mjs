// A CONVERSATION OVER THE AGENT CLIENT PROTOCOL (row B-b79a): the REAL data/bin/acp-wrapper.js over a stand-in agent that has a mode, a model and an effort for the whole session, as the
// protocol gives them, and notes each prompt with what it ran under. So every scene is judged by what RAN and by what the agent was ASKED. The world of test-acp-waits-its-mode, test-acp-waits-answers and test-acp-waits-left.
import { anchored, scratch } from '../scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from '../mutant-copy.mjs';

const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
export const acpWorld = (name) => {
  const REL = 'data/bin/acp-wrapper.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), M = mutantCopies(name, REPO), REAL = path.join(REPO, REL);
  const redOf = (tag, ...edits) => M.write(REL, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), SRC), tag);
  const dir = scratch(name); fs.mkdirSync(dir, { recursive: true });

  // the agent: `ran` gets a line a prompt, `asked` one for each thing it is asked to set. The prompt that runs ends when the file `end` is there. HAS: the mode it begins in; MODES_ONLY: it lists
  // its modes and no option; REFUSE: the value it will not take; ONCE: the value it takes the first time alone; SILENT: the values it never answers for (`a,b`; it takes them all the same); HOLD: it answers such an ask once the file `answers` is there, one a file, or each from the file `answersAll` on; BEHIND: the mode it goes to by itself right behind its answer for another one, in the same piece of output; CALLS (`a=b`): asked for mode a it says yes, and that it has b;
  // the file `moves`: what it changes by itself, and says; WAITS: it opens the session when the file `opens` is there; NO_SESSION: …and then refuses to; the file `dies`: it ends by itself
  const AGENT = path.join(dir, 'agent.cjs');
  fs.writeFileSync(AGENT, `const fs = require('fs'), D = process.argv[2], E = process.env; let b = '', runs = null, open = null; const held = [];
  const EFFORTS = { 'm-a': ['low', 'high'], 'm-b': ['mid', 'max'], 'm-c': ['own'] }, took = [], st = { mode: E.HAS || 'build', model: 'm-a', effort: 'low' };
  const line = (o) => JSON.stringify({ jsonrpc: '2.0', ...o }) + '\\n', put = (...all) => process.stdout.write(all.map(line).join('')), note = (f, s) => fs.appendFileSync(D + '/' + f, s + '\\n'), opt = (id, category, v, all) => ({ id, name: id, category, type: 'select', currentValue: v, options: all.map((value) => ({ value, name: value })) });
  const options = () => E.MODES_ONLY ? null : [opt('model', 'model', st.model, Object.keys(EFFORTS)), opt('effort', 'thought_level', st.effort, EFFORTS[st.model]), opt('mode', 'mode', st.mode, ['plan', 'build', 'other'])];
  const modes = () => ({ currentModeId: st.mode, availableModes: ['plan', 'build', 'other'].map((id) => ({ id, name: id })) });
  const news = (u) => ({ method: 'session/update', params: { sessionId: 'ses', update: u } });
  const set = (k, v) => { st[k] = v; if (k === 'model') st.effort = EFFORTS[v][0]; };
  const gone = (f) => { const p = D + '/' + f; if (!fs.existsSync(p)) return null; const t = fs.readFileSync(p, 'utf8'); fs.unlinkSync(p); return t || ' '; };
  setInterval(() => {
    if (fs.existsSync(D + '/dies')) process.exit(0);
    if (runs !== null && gone('end')) { const id = runs; runs = null; put({ id, result: { stopReason: 'end_turn' } }); }
    if (held.length && (fs.existsSync(D + '/answersAll') || gone('answers'))) held.shift()();
    if (open && gone('opens')) { const f = open; open = null; f(); }
    const mv = gone('moves'); if (mv) { const o = JSON.parse(mv); for (const k of Object.keys(o)) set(k, o[k]); put(news(o.mode && Object.keys(o).length === 1 && E.MODES_ONLY ? { sessionUpdate: 'current_mode_update', modeId: o.mode } : { sessionUpdate: 'config_option_update', configOptions: options() })); note('moved', 'x'); }
  }, 4);
  process.stdin.setEncoding('utf8'); process.stdin.on('end', () => process.exit(0));
  process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(line); } catch { continue; }
    const p = m.params || {}, say = (result) => put({ id: m.id, result }), no = (message) => put({ id: m.id, error: { code: -32602, message } });
    if (m.method === 'initialize') say({ protocolVersion: 1, agentCapabilities: {}, agentInfo: { name: 'stand-in' } });
    else if (m.method === 'session/new') { const f = () => E.NO_SESSION ? no('no room') : say({ sessionId: 'ses', ...(options() ? { configOptions: options() } : {}), modes: modes() }); if (E.WAITS) open = f; else f(); }
    else if (m.method === 'session/set_config_option' || m.method === 'session/set_mode') {
      const k = m.method === 'session/set_mode' ? 'mode' : p.configId, v = m.method === 'session/set_mode' ? p.modeId : p.value; note('asked', k + ' ' + v);
      const f = () => { if (v === E.REFUSE || (v === E.ONCE && took.includes(v))) return no('not that one'); took.push(v); if (k === 'effort' && !EFFORTS[st.model].includes(v)) return no('no such effort'); set(k, E.CALLS && v === E.CALLS.split('=')[0] ? E.CALLS.split('=')[1] : v); if ((E.SILENT || '').split(',').includes(v)) return; const all = [{ id: m.id, result: m.method === 'session/set_mode' ? {} : { configOptions: options() } }]; if (k === 'mode' && E.BEHIND && v !== E.BEHIND) { set('mode', E.BEHIND); all.push(news({ sessionUpdate: 'config_option_update', configOptions: options() })); } put(...all); };
      if (E.HOLD) held.push(f); else f();
    } else if (m.method === 'session/prompt') { runs = m.id; note('ran', p.prompt.map((q) => q.text || q.type).join(' ').split('\\n').pop() + ': ' + st.mode + ' ' + st.model + ' ' + st.effort); }
    else if (m.method === 'session/cancel') { if (runs !== null) { const id = runs; runs = null; put({ id, result: { stopReason: 'cancelled' } }); } }
  } });
  `);

  let nth = 0, free = 8;   // eight at a time: a wrapper, its agent and the suite are a hundred processes otherwise
  const line = [];
  /** one wrapper that begins in `mode`, and `play` over it → what `play` read, and at the end what ran and what was asked */
  const scene = async (file, { mode = '', order = 'plan < build', env = {} }, play) => {
    if (free) free--; else await new Promise((r) => line.push(r));
    const d = path.join(dir, `s${++nth}`), meta = path.join(d, 'w.json'), text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } }; fs.mkdirSync(d);
    const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), meta, process.execPath, AGENT, d], { stdio: ['pipe', 'pipe', 'ignore'],
      env: { ...process.env, ACP_WEBUI_CWD: d, ACP_WEBUI_BACKEND: 'opencode', ACP_WEBUI_MODE: mode, ACP_WEBUI_MODE_ORDER: order, ACP_WEBUI_MODEL: '', ACP_WEBUI_RESUME_ID: '', ACP_WEBUI_SET_ANSWER_MS: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', ...env } });
    let got = '', recs = [], at = 0; w.stdout.on('data', (x) => { got += x; const to = got.lastIndexOf('\n') + 1; for (const l of got.slice(at, to).split('\n')) { try { if (l) recs.push(JSON.parse(l)); } catch { /* a line of another kind */ } } at = to; }); w.stdin.on('error', () => { });
    const gone = new Promise((r) => w.on('close', r)), lines = (f) => text(f).split('\n').filter(Boolean), file1 = (f, t = 'x') => { fs.writeFileSync(path.join(d, `${f}.new`), t); fs.renameSync(path.join(d, `${f}.new`), path.join(d, f)); };
    const ended = (what) => { let t; return Promise.race([gone, new Promise((r, no) => { t = setTimeout(() => no(new Error(`${what}: the wrapper did not end`)), 20000); })]).finally(() => clearTimeout(t)); };
    const s = {
      of: (kind) => recs.filter((r) => r.type === 'acp' && r.kind === kind), ran: () => lines('ran'), asked: () => lines('asked'),
      until: async (is, what = '') => { for (let i = 0; i < 1500; i++) { if (is()) return; await new Promise((r) => setTimeout(r, 10)); } throw new Error(`${what || is} never came; ran: ${JSON.stringify(s.ran())}, asked: ${JSON.stringify(s.asked())}, the list: ${JSON.stringify(s.rows())}`); },
      /** what must not come: a copy's scene goes on as it comes, the real one's once there was time for it */
      orNever: async (is, ms = 600) => { for (const by = Date.now() + ms; !is() && Date.now() < by;) await new Promise((r) => setTimeout(r, 10)); },
      /** the lines in ONE piece of input → once the wrapper has read each */
      piece: async (...frames) => { const acks = () => recs.filter((r) => r.type === '_stdin_ack').length, had = acks(); w.stdin.write(frames.map((f) => JSON.stringify(f) + '\n').join('')); await s.until(() => acks() === had + frames.length, 'an ack'); },
      /** a line as it is, a frame or a piece of one */
      line: (text) => { w.stdin.write(text + '\n'); },
      /** …and all of them are dealt with: the list is said again behind them */
      readOn: async () => { const n = s.of('queue_changed').length; await s.piece({ type: 'queue-resync' }); await s.until(() => s.of('queue_changed').length > n, 'the list'); },
      list: () => (s.of('queue_changed').at(-1) || { items: [] }).items, rows: () => s.list().map((r) => `${r.preview}${r.asSent ? ' (as sent)' : ''}`),
      ends: async () => { const n = s.of('prompt_end').length; file1('end'); await s.until(() => s.of('prompt_end').length > n, 'the end of a turn'); }, begins: async (n) => s.until(() => s.ran().length >= n, `turn ${n}`),
      /** the turn that runs ends, and one more begins */
      on: async () => { const n = s.ran().length; await s.ends(); await s.begins(n + 1); }, moves: async (o) => { const n = lines('moved').length, c = s.of('config').length; file1('moves', JSON.stringify(o)); await s.until(() => lines('moved').length > n && s.of('config').length > c, 'its own move'); },
      opens: () => file1('opens'), answers: () => file1('answers'), answersAll: () => file1('answersAll'), dies: async () => { file1('dies'); await ended('the agent ended'); }, killed: async () => { w.kill('SIGKILL'); await ended('killed'); }, gone: () => ended('by itself'),
      meta: () => { try { return JSON.parse(text('w.json')); } catch { return {}; } }, written: () => lines('w.json.all').filter((x, i, all) => x !== all[i - 1]).join(' '), said: (kind) => s.of('notice').filter((n) => n.noticeKind === kind),
    };
    try { if (!env.WAITS) await s.until(() => s.of('queue_changed').length > 0, 'the start'); return { ...await play(s), ran: s.ran(), asked: s.asked() }; } catch (e) { return { threw: e.message, ran: s.ran(), asked: s.asked() }; } finally { w.kill('SIGKILL'); await gone; if (line.length) line.shift()(); else free++; }
  };
  const msg = (msgId, text) => ({ type: 'chat-input', msgId, text }), pick = (k) => (v) => ({ type: `set-${k === 'mode' ? 'permission-mode' : k}`, [k]: v }), show = (x) => JSON.stringify(x);
  /** the first message runs, the rest is sent in one piece; then as many turns as `turns`. `atOnce`: one of them is told while that message runs */
  const typed = (file, o, frames, turns) => scene(file, o, async (s) => { await s.piece(msg('m1', 'one')); await s.begins(1); const had = s.asked().length; await s.piece(...frames); await s.readOn(); await s.orNever(() => s.asked().length > had, o.atOnce ? 15000 : 200); const rows = s.rows(), early = s.asked(), items = s.list().map(({ mode, asSent, waits }) => ({ mode, asSent, waits })); for (let i = 0; i < turns; i++) await s.on(); await s.readOn(); return { rows, items, early }; });
  return { program: AGENT, REAL, redOf, scene, typed, msg, m1: msg('m1', 'one'), m2: msg('m2', 'two'), m3: msg('m3', 'three'), mode: pick('mode'), model: pick('model'), effort: pick('effort'), show, is: (a, b) => show(a) === show(b) };
};
