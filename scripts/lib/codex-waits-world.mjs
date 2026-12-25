// A CODEX CONVERSATION WHOSE PROGRAM KEEPS A QUEUE OF ITS OWN (row B-b79a): the REAL data/bin/codex-chat-wrapper.js over a stand-in program that begins the next row by itself as a turn
// ends, under what it was told last, and notes each turn: whose words, and the mode, the model and the effort it ran under. So every scene is judged by what RAN.
// The world of test-codex-waits-its-mode (which queue takes a message, the gap, the strip), test-codex-waits-left (none is lost), test-codex-waits-line (the order of what waits, and what is asked twice) and
// test-codex-waits-stands (what the conversation stands at).
import { anchored, scratch } from '../scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { mutantCopies } from '../mutant-copy.mjs';

const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
const { unknownFields } = createRequire(import.meta.url)('../../src/record-shape.js');
/** what one record of the wrapper's holds that the page's own judge does not know: ⚙ Diagnostics counts each as new in the program */
const newToThePage = (r) => (r.type === 'event_msg' ? [[r, 'envelope'], [r.payload, 'event']] : [[r, 'record']]).map(([it, kind]) => unknownFields('codex', 'rollout', it, { kind })).filter(Boolean).map((d) => `${d.shape} ${d.fields.join()}${d.enumDrift.map((e) => ` ${e.field} ${e.value}`).join()}`);
export const waitsWorld = async (name) => {
  const REL = 'data/bin/codex-chat-wrapper.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), M = mutantCopies(name, REPO), REAL = path.join(REPO, REL);
  const redOf = (tag, ...edits) => M.write(REL, edits.reduce((src, [from, to]) => anchored(src, from, to, tag), SRC), tag);
  const dir = scratch(name); fs.mkdirSync(dir, { recursive: true });

  // the program: `ran` gets a line a turn; the turn that runs ends when the file `end` is there. NO_DRAIN: it begins no row by itself; NO_QUEUE: it has none; REFUSE: whose start it refuses; NO_ANSWER: whose it never answers; UNHEARD: whose it does, and never answers; PLAIN: it names no effort of the thread's as that begins; NO_DELETE: of which row it never answers the delete; NO_STEER: it lets nothing into a turn that runs; MODE: it refuses each settings update (`refused`; `first`: that one alone; `both`: once there are two; `held`: once a start has come; `widest`: once it is in the widest mode) or answers none (`silent`); the file `later` is there: it does what each asks and answers them in order once that is gone (a start it refuses behind them, too, and the start HELD_TOO names); SAYS (JSON: `at`, a start's words, or `pick` or `default`, an effort told by itself, or `style`, or `resume`, behind that answer in the same piece; `effort`, `personality`, `sandbox`, `approvalPolicy`): right before it does what is asked then, another client of the same conversation sets that, and it says what stands; `when`: `behind`, once it has done it and before it answers, or `after`, behind its answer in the same piece;
  // NO_PAUSE: it pauses no goal; NO_ACTIVE: it sets none active again; `shut`: as long as it is there it begins no row of its queue that it is asked for by hand; `steers`: as long as it is there it answers nothing that is to go into the turn that runs;
  // LATE: so long after its answer to a start it says that the turn began; SLOW: so long it reads a goal; the file `theirs` is there: another client of the same conversation set the mode it names, and the effort; `unread`: as long as it
  // is there it answers no question for its queue; `row`: another client puts one into that queue; `dies`: it ends by itself
  const PROGRAM = path.join(dir, 'program.cjs');
  fs.writeFileSync(PROGRAM, `const fs = require('fs'), D = process.argv[2]; let b = '', n = 0, turn = null, rows = [], goal = null, held = [], late = [], into = [], updates = 0, came = false;
  const set = { model: 'm-a', effort: 'low', sandbox: 'none' };
  const says = JSON.parse(process.env.SAYS || '{}'), theirs = (at) => { if (!says.at || says.at !== at) return; if (says.effort) set.effort = says.effort; if (says.sandbox) set.sandbox = says.sandbox; put({ method: 'thread/settings/updated', params: { threadId: 'th', threadSettings: { model: set.model, effort: set.effort, ...(says.personality ? { personality: says.personality } : {}), ...(says.sandbox ? { approvalPolicy: says.approvalPolicy, sandboxPolicy: { type: says.sandbox } } : {}) } } }); };
  let piece = null; const put = (o) => { const l = JSON.stringify(o) + '\\n'; if (piece) piece.push(l); else process.stdout.write(l); }, inOne = (fn) => { piece = []; fn(); const all = piece.join(''); piece = null; process.stdout.write(all); }, note = (s) => fs.appendFileSync(D + '/ran', s + '\\n');
  const take = (p) => { if (p.model) set.model = p.model; if (p.effort !== undefined) set.effort = p.effort || 'its own'; if (p.sandboxPolicy) set.sandbox = p.sandboxPolicy.type; };
  const begin = (text) => { turn = 'turn-' + (++n); note(text + ': ' + set.sandbox + ' ' + set.model + ' ' + set.effort); const id = turn; setTimeout(() => put({ method: 'turn/started', params: { threadId: 'th', turn: { id } } }), n > 1 ? +process.env.LATE || 0 : 0); };
  const notOne = () => { for (const no of held.splice(0)) no('not that one'); };
  const changed = () => put({ method: 'thread/queue/changed', params: { threadId: 'th' } });
  const next = () => { if (turn) return; if (rows.length) { if (!process.env.NO_DRAIN) { const r = rows.shift(); changed(); begin(r.input[0].text); } } else if (goal && goal.status === 'active') begin('the goal'); };
  const ends = (status) => { const id = turn; turn = null; put({ method: 'turn/completed', params: { threadId: 'th', turn: { id, status } } }); next(); };
  process.stdin.setEncoding('utf8');
  process.stdin.on('end', () => process.exit(0));
  setInterval(() => { if (fs.existsSync(D + '/dies')) process.exit(0); if (late.length && !fs.existsSync(D + '/later')) for (const f of late.splice(0)) f(); if (into.length && !fs.existsSync(D + '/steers')) for (const f of into.splice(0)) f(); if (turn && fs.existsSync(D + '/end')) { fs.unlinkSync(D + '/end'); ends('completed'); } if (fs.existsSync(D + '/row')) { fs.unlinkSync(D + '/row'); rows.push({ id: 'q-other', input: [{ type: 'text', text: 'another client' }], clientUserMessageId: 'other' }); changed(); } if (fs.existsSync(D + '/theirs')) { const [type, approvalPolicy, effort] = fs.readFileSync(D + '/theirs', 'utf8').split(' '); fs.unlinkSync(D + '/theirs'); set.sandbox = type; if (effort) set.effort = effort; put({ method: 'thread/settings/updated', params: { threadId: 'th', threadSettings: { model: set.model, effort: set.effort, approvalPolicy, sandboxPolicy: { type } } } }); } }, 5);
  process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id === undefined || !m.method) continue;
    fs.appendFileSync(D + '/in', line + '\\n');
    const say = (result) => put({ id: m.id, result }), no = (message, code = -32600) => put({ id: m.id, error: { code, message } }), p = m.params || {};
    if (m.method === 'thread/start' || m.method === 'thread/resume') { set.sandbox = { 'read-only': 'readOnly', 'workspace-write': 'workspaceWrite', 'danger-full-access': 'dangerFullAccess' }[p.sandbox] || 'none'; inOne(() => { say({ thread: { id: 'th' }, model: 'm-a', ...(process.env.PLAIN ? {} : { reasoningEffort: 'low' }) }); if (m.method === 'thread/resume') theirs('resume'); }); }
    else if (m.method === 'turn/start') { came = true; notOne(); if (says.when === 'behind' && says.at === p.input[0].text) { take(p); begin(p.input[0].text); theirs(says.at); say({ turn: { id: turn } }); continue; } theirs(p.input[0].text); if (p.input[0].text === process.env.REFUSE) { if (late.length) late.push(() => no('not this one')); else no('not this one'); continue; } if (p.input[0].text === process.env.NO_ANSWER) continue; take(p); if (p.input[0].text === process.env.UNHEARD) { begin(p.input[0].text); continue; } if (turn) { note('INTO ' + turn + ': ' + p.input[0].text); say({ turn: { id: turn } }); } else { const goes = () => { say({ turn: { id: 'turn-' + (n + 1) } }); begin(p.input[0].text); }; if (late.length && process.env.HELD_TOO === p.input[0].text) late.push(goes); else goes(); } }
    else if (m.method === 'turn/steer') { if (process.env.NO_STEER) { no('not into this one'); continue; } const goesIn = () => { if (!turn) return no('no active turn to steer'); note('steered into ' + turn + ': ' + p.input[0].text); say({ turnId: turn }); }; if (fs.existsSync(D + '/steers')) into.push(goesIn); else goesIn(); }
    else if (m.method === 'turn/interrupt') { say({}); if (turn) ends('interrupted'); }
    else if (m.method === 'thread/settings/update') { const it = p.effort ? 'pick' : p.effort === null ? 'default' : p.personality ? 'style' : ''; if (says.when === 'behind' && says.at === it) { updates++; take(p); theirs(it); says.at = null; say({}); continue; } if (says.when === 'after' && says.at === it) { updates++; take(p); inOne(() => { say({}); theirs(it); }); continue; } theirs(it); const answer = (f) => { if (late.length || fs.existsSync(D + '/later')) late.push(f); else f(); }; updates++; if (process.env.MODE === 'both' || process.env.MODE === 'held') { held.push(no); if (came || (updates > 1 && process.env.MODE === 'both')) notOne(); } else if (process.env.MODE === 'refused' || (process.env.MODE === 'first' && updates === 1) || (process.env.MODE === 'widest' && set.sandbox === 'dangerFullAccess')) answer(() => no('not that one')); else if (process.env.MODE !== 'silent') { take(p); answer(() => say({})); } }
    else if (/^thread\\/queue\\//.test(m.method) && process.env.NO_QUEUE) no('method not found', -32601);
    else if (m.method === 'thread/queue/add') { rows.push({ id: 'q-' + m.id, input: p.input, clientUserMessageId: p.clientUserMessageId }); say({ queuedSubmission: rows.at(-1) }); changed(); }
    else if (m.method === 'thread/queue/list') { if (fs.existsSync(D + '/unread')) no('not now', -32000); else say({ data: rows, nextCursor: null }); }
    else if (m.method === 'thread/queue/delete') { if (process.env.NO_DELETE && rows.some((r) => r.id === p.queuedSubmissionId && r.input[0].text === process.env.NO_DELETE)) continue; const had = rows.length; rows = rows.filter((r) => r.id !== p.queuedSubmissionId); say({ deleted: rows.length < had }); changed(); }
    else if (m.method === 'thread/queue/start') { if (fs.existsSync(D + '/shut')) { no('not now'); continue; } const r = rows.find((x) => x.id === p.queuedSubmissionId); rows = rows.filter((x) => x !== r); say({}); changed(); begin(r.input[0].text); }
    else if (m.method === 'review/start') { say({ reviewThreadId: 'th' }); if (!turn) begin('the review'); }
    else if (m.method === 'thread/goal/get') { if (process.env.SLOW && n > 1) setTimeout(() => say({ goal }), +process.env.SLOW); else say({ goal }); }
    else if (m.method === 'thread/goal/set') { if ((process.env.NO_PAUSE && p.status === 'paused') || (process.env.NO_ACTIVE && p.status === 'active' && !p.objective)) { no('not now'); continue; } goal = { ...(goal || {}), ...(p.objective ? { objective: p.objective } : {}), ...(p.status ? { status: p.status } : {}) }; say({ goal }); next(); }
    else say({});
  } });
  `);
  const hub = http.createServer((req, res) => { res.setHeader('content-type', 'application/json'); res.end('{}'); });
  await new Promise((r) => hub.listen(0, '127.0.0.1', r));

  let nth = 0, free = 8;   // eight at a time: a wrapper, its program and the suite are a hundred processes otherwise
  const line = [];
  /** one wrapper, and `play` over it → what `play` read, and at the end what ran. One that waits for what never comes is told by its name at the end (`over`), a copy's too: what it was to show was not seen */
  /** how long each scene took, by the lines of the suite it was asked from: the longest are said at the end */
  const took = [], threw = [], judged = new Set(), strange = new Set(), askedAt = () => [...new Set([...String(new Error().stack).matchAll(/test-codex-waits-[a-z-]+\.mjs:(\d+)/g)].map((m) => m[1]))].join(' < ');
  const scene = async (file, { mode = 'default', env = {}, long = false }, play) => {   // `long`: it waits some seconds, so it goes before the others in the line
    const where = askedAt();
    if (free) free--; else await new Promise((r) => { if (long) line.unshift(r); else line.push(r); });
    const began = Date.now();
    const d = path.join(dir, `s${++nth}`), meta = path.join(d, 'w.json'), text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } }; fs.mkdirSync(d);
    const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), meta, process.execPath, PROGRAM, d], { stdio: ['pipe', 'pipe', 'ignore'],
      env: { ...process.env, CODEX_WEBUI_CWD: d, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_API: `http://127.0.0.1:${hub.address().port}`, VIBESPACE_SESSION_TOKEN: 'w', VIBESPACE_REMOTE_SID: '', CODEX_WEBUI_RESUME_ID: '', CODEX_WEBUI_FORK: '', CODEX_WEBUI_TOOLS_PICK: '', CODEX_WEBUI_PERMISSION_MODE: mode, CODEX_WEBUI_MODEL: '', CODEX_WEBUI_EFFORT: '', CODEX_WEBUI_PERSONALITY: '', ...env } });
    let out = '', recs = [], at = 0; w.stdout.on('data', (x) => { out += x; const to = out.lastIndexOf('\n') + 1; for (const l of out.slice(at, to).split('\n')) { try { if (l) recs.push(JSON.parse(l)); } catch { /* a line of another kind */ } } at = to; }); w.stdin.on('error', () => { });
    const gone = new Promise((r) => w.on('close', r));   // (its last words read as well)
    const s = {
      events: (type) => recs.filter((r) => r.type === 'event_msg' && r.payload && r.payload.type === type).map((r) => r.payload), all: () => recs.filter((r) => r.type === 'event_msg' && r.payload).map((r) => r.payload), cards: () => recs.filter((r) => r.payload && r.payload.webui_peer).length, ran: () => text('ran').split('\n').filter(Boolean),
      until: async (is, what = '') => { for (let i = 0; i < 1500; i++) { if (is()) return; await new Promise((r) => setTimeout(r, 10)); } throw new Error(`${what || is} never came; ran: ${JSON.stringify(s.ran())}, the list: ${JSON.stringify(s.rows())}`); },
      /** what must not come: a copy's scene goes on as it comes, the real one's once there was time for it */
      orNever: async (is, ms = 1500) => { for (const by = Date.now() + ms; !is() && Date.now() < by;) await new Promise((r) => setTimeout(r, 10)); },
      /** the lines in ONE piece of input → once the wrapper has said that it read each, and the program all it was asked for them */
      piece: async (...frames) => { const acks = () => recs.filter((r) => r.type === '_stdin_ack').length, had = acks(); w.stdin.write(frames.map((f) => JSON.stringify(f) + '\n').join('')); await s.until(() => acks() === had + frames.length); },
      readOn: async () => { const named = () => text('in').split('thread/name/set').length, had = named(); await s.piece({ type: 'set-thread-name', name: 'here' }); await s.until(() => named() > had); },
      asked: (method) => text('in').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.method === method).map((m) => m.params),
      /** what the wrapper wrote down as the last turn began: the mode, by both of its names, and the effort; and whether it said again behind it what stands for the next one */
      noted: () => { const of = recs.filter((r) => r.type === 'turn_context' || r.type === 'wrapper_meta'), at = of.findLastIndex((r) => r.type === 'turn_context'), p = of[at].payload; return `${p.told ? `${p.told.sandbox} ${p.told.approvalPolicy}` : 'nothing'}, ${(p.sandbox_policy || {}).type} ${p.effort}${of.length > at + 1 ? ', and what stands' : ''}`; },
      list: () => (s.events('queue_changed').at(-1) || { items: [] }).items, rows: () => s.list().map((r) => `${r.preview}${r.held ? ' (waits with us)' : ''}`),
      turnEnds: async () => { const n = s.ran().length; fs.writeFileSync(path.join(d, 'end'), ''); await s.until(() => !fs.existsSync(path.join(d, 'end'))); return n; }, begins: async (n) => s.until(() => s.ran().length >= n && s.events('task_started').length >= s.ran().filter((l) => !/^(?:INTO|steered)/.test(l)).length, `turn ${n}`),
      /** the turn that runs ends, and one more begins */
      on: async () => { const n = await s.turnEnds(); await s.begins(n + 1); }, wider: () => s.theirs('dangerFullAccess never'), its: async (name) => { fs.writeFileSync(path.join(d, name), ''); await s.until(() => !fs.existsSync(path.join(d, name))); await s.readOn(); }, theirs: async (it) => { const n = s.events('thread_settings_applied').length, f = path.join(d, 'theirs'); fs.writeFileSync(f + '.new', it); fs.renameSync(f + '.new', f); await s.until(() => s.events('thread_settings_applied').length > n); }, ...Object.fromEntries(['unread', 'later', 'shut', 'steers'].map((name) => [name, (is) => { const f = path.join(d, name); if (is) fs.writeFileSync(f, ''); else fs.unlinkSync(f); }])), meta: () => JSON.parse(text('w.json')), kill: async (sig) => { w.kill(sig); await gone; }, programEnds: async () => { fs.writeFileSync(path.join(d, 'dies'), ''); await gone; }, buffer: () => text('w.buf'),
    };
    try { await s.until(() => s.events('queue_changed').length > 0, 'the start'); return { ...await play(s), ran: s.ran() }; } catch (e) { threw.push(`${file === REAL ? 'the real one' : path.basename(file)}, asked for at ${where}: ${e.message}`); return { threw: e.message, ran: s.ran() }; } finally { w.kill('SIGKILL'); await gone; if (file === REAL) for (const r of recs) { judged.add(r.type === 'event_msg' ? r.payload.type : r.type); for (const it of newToThePage(r)) strange.add(it); } took.push([Date.now() - began, where, file === REAL ? '' : ' (a copy)']); if (line.length) line.shift()(); else free++; }
  };
  const msg = (msgId, text) => ({ type: 'chat-input', msgId, text }), m1 = msg('m1', 'one'), m2 = msg('m2', 'two'), m3 = msg('m3', 'three'), mode = (m) => ({ type: 'set-permission-mode', mode: m }), op = (o, id, more = {}) => ({ type: 'queue-op', op: o, id, ...more });
  const peer = { type: 'peer-message', text: 'theirs', fromName: 'other', kind: 'peer' }, notice = { type: 'peer-message', text: 'a job ended', fromName: 'VibeSpace', kind: 'notification' };
  const RO = 'readOnly m-a low', WIDE = 'dangerFullAccess m-a low', show = (x) => JSON.stringify(x), is = (a, b) => show(a) === show(b);
  /** the first message runs, the rest is sent in one piece; then as many turns as `turns`; `listed`: how many of them wait */
  const typed = (file, from, frames, turns, env = {}, listed = frames.filter((f) => f.msgId).length) => scene(file, { mode: from, env }, async (s) => { await s.piece(m1); await s.begins(1); for (const f of frames) await s.piece(f); await s.readOn(); await s.orNever(() => s.rows().length >= listed, 3000); const rows = s.rows(); for (let i = 0; i < turns; i++) await s.on(); await s.readOn(); return { rows, left: s.rows(), starts: s.asked('turn/start').length, results: s.events('queue_op_result') }; });
  const NO_WAIT = ['const mayQueue = (as) => toldAt === tells && !otherwise(threadUnder(), as);', 'const mayQueue = () => true;'];
  const effort = (e) => ({ type: 'set-effort', effort: e }), goal = { type: 'set-goal', goal: 'g' }, from = (mode, play, env = {}, long = false) => (file) => scene(file, { mode, env, long }, async (s) => (await play(s)) || {});
  /** the first message runs */
  const runs = async (s, ...frames) => { await s.piece(...frames, m1); await s.begins(1); }, listed = (s, n) => s.until(() => s.rows().length === n, `${n} in the list`);
  return { redOf, REAL, scene, from, runs, listed, effort, goal, msg, m1, m2, m3, mode, op, peer, notice, RO, WIDE, show, is, typed, NO_WAIT, over: (ok) => { hub.close(); hub.closeAllConnections(); ok(!threw.length, 'every scene came to its end, a copy\'s as well', threw.join('\n      ')); const more = newToThePage({ type: 'event_msg', payload: { type: 'queue_changed', items: [], one_more: 1 } });
    ok(judged.has('queue_changed') && judged.has('turn_context') && !strange.size && more.length === 1 && more[0].endsWith(' one_more'), 'the page knows every field of every record the real wrapper wrote in all of them, so none is counted as new in the program; RED CONTROL (a list with one field more): that one is', show([[...strange], more])); console.log(`(${took.length} scenes, eight at once; the longest, by their lines here: ${took.sort((a, b) => b[0] - a[0]).slice(0, 10).map(([ms, at, copy]) => `${at}${copy} ${ms} ms`).join(', ')})`); } };
};
