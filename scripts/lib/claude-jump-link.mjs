// THE CLAUDE JUMP OVER A LINK, ITS LEGS' ONE PLACE (row B-60a0, 主开发 r18712 / r18753, lane bl-paired-term): what scripts/test-claude-jump-there.mjs (the stop) and scripts/test-claude-jump-fate.mjs (the message)
// share, and scripts/test-claude-stop-early.mjs with them (`here`: the program on this machine). THE REAL WRAPPER (data/bin/chat-wrapper.js; its pauses made short) over a STAND-IN LINK, as scripts/test-wrapper-link-doubt.mjs has it: a program that hands on or swallows what it is given, and passes on
// the output that the leg writes for the program behind it. No agent program is started. Not a suite (no tier row). A wrapper is ended by its own handle; a link ends with its input.
// A scene waits for what happened, never for a time; what must not come is given a moment (HOLD). One that does not form is one red line by that name (`judge`).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';

export const J = JSON.stringify, LONG = 20000, HOLD = 500, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), FG = createRequire(import.meta.url)('../../src/fixture-guard.js');
export const until = async (fn, ms = LONG) => { for (const end = Date.now() + ms; ; await sleep(10)) { const v = fn(); if (v || Date.now() > end) return !!v; } };

// ── the wrapper and its copies ──
export const FILE = 'data/bin/chat-wrapper.js', SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const QUICK = anchored(anchored(SRC, 'const delay = [1000, 2000, 5000, 10000, 30000]', 'const delay = [30, 30, 30, 30, 30]', 'short pauses between two links'), 'const DOUBT_MS = 2000,', 'const DOUBT_MS = 100,', 'said soon');

// ── the stand-in link: `out` is the program's output (the leg writes it), `in` what the program was given, `eaten` what the link swallowed, `err` what the link says beside its own words. The n-th link: `up.n` it has begun (in
// it: the names it was given), `eats.n` it swallows, `quiet.n` it does not say its word, `drop.n` it ends; `after`: a helper of it still has its output as it ends, and writes there what stands in `last` once that is there; `down`: none begins ──
const LINK = `const fs = require('fs'), d = process.env.LD_DIR, has = (f) => fs.existsSync(d + '/' + f), word = process.env.LD_WORD, at = { out: Number(process.argv[2]), err: 0 }; let took = 0, n = 0, said = false;
const pour = (f, to) => { const b = fs.readFileSync(d + '/' + f); if (b.length > at[f]) { to.write(b.subarray(at[f])); at[f] = b.length; } };
process.stdin.on('data', (x) => { took += x.length; fs.appendFileSync(d + (has('eats.' + n) ? '/eaten' : '/in'), x); }); process.stdin.on('end', () => process.exit(0));
const t = setInterval(() => {
  if (!n) { if (has('down')) return; n = 1; while (has('up.' + n)) n++; }
  if (has('drop.' + n)) { clearInterval(t); if (has('after')) require('child_process').spawn(process.execPath, [require('path').join(__dirname, 'after.cjs')], { stdio: ['ignore', 1, 'ignore'] }).unref(); process.stderr.write(/agentd/.test(word) ? '[agentd-attach] took ' + took + ' bytes of its input\\n' : '', () => process.exit(3)); return; }
  if (!said && word && !has('quiet.' + n)) { said = true; process.stderr.write(word + '\\n'); }
  pour('out', process.stdout); pour('err', process.stderr); if (!has('up.' + n)) fs.writeFileSync(d + '/up.' + n, String(process.env.VIBESPACE_INPUT_NAMES));
}, 5);`;
const AFTER = `const fs = require('fs'), f = process.env.LD_DIR + '/last'; setTimeout(() => process.exit(0), 40000); setInterval(() => { if (!fs.existsSync(f)) return; fs.writeSync(1, fs.readFileSync(f)); process.exit(0); }, 5);`;
export const AGENT = '[agentd-attach] attached sid=x pid=1 existing=true offset=0', KEEPER = '[keeper] attached sid=x';
export const CONV = 'c0ffee00-0000-4000-8000-000000000001', U = (id) => 'e2e00000-0000-4000-8000-' + Buffer.from(id.padStart(6, '0')).toString('hex'), WORDS = 'stop that and read this first', OTHER = 'and this as well', FROM = 'worker one';
export const said = (id, more = {}) => J({ uuid: U(id), type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'the words of ' + id }] }, webui_msg_id: id, ...more }), steer = { webui_steer: true };
export const state = (s) => ({ type: 'system', subtype: 'session_state_changed', state: s }), init = (...uuids) => ({ type: 'system', subtype: 'init', session_id: CONV, ...(uuids.length ? { user_message_uuids: uuids } : {}) });
export const RESULT = { type: 'result', subtype: 'success', is_error: false, session_id: CONV }, STOPPED = { type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', session_id: CONV };
export const SPOKE = { type: 'assistant', message: { id: 'msg_1', role: 'assistant', model: 'm', content: [{ type: 'text', text: 'on it' }] } }, ITSELF = [state('running'), init(), SPOKE, RESULT, state('idle')];

/** one suite's own scratch folder, its copies of the wrapper and its scenes: { CW: the wrapper, red: a copy with a fault, scene } */
export const stage = (tag) => {
  const T = scratchDir(tag), MUT = mutantCopies(tag, REPO), kids = new Set();
  process.on('exit', () => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } } });   // this suite's own wrappers, by their handles; a link ends with its input
  const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
  const CLEAN = { ...process.env, HOME: HOMEN, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
  for (const k of Object.keys(CLEAN)) if (/^CLAUDE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN[k];
  const CW = MUT.write(FILE, QUICK, 'quick'), red = (tag, ...edits) => MUT.write(FILE, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), QUICK), tag);
  const LINK_FILE = path.join(T, 'link.cjs'); fs.writeFileSync(LINK_FILE, LINK); fs.writeFileSync(path.join(T, 'after.cjs'), AFTER);
  let seq = 0;
  /** one conversation over such links → its scene's facts · `given`: what the program was given, by kind, in its order · `told`: the receiver's lines · `back`: what the hub is told of the message · `listed`: how often it stands in the last list */
  const scene = async (wrapper, run, { word = AGENT, names = true, bound = 60000, here = false, again = false, late = false, early = false, nobody = false, stands = null, conv = CONV } = {}) => {   // `nobody`: a new chat, whose program has begun no turn before the scene; `stands`: the messages that its own file holds (that of `conv`) · `late`: this reader hears nothing behind the word «unsure» till the wrapper is gone; `early`: it looks before that · `here`: the program runs on this machine, with no link between · `again`: the message `old` is known not to have been delivered, by its record and by the conversation's own file
    const d = path.join(T, 's' + ++seq), f = {}; fs.mkdirSync(d); const at = (n) => path.join(d, n), text = (n) => { try { return fs.readFileSync(at(n), 'utf8'); } catch { return ''; } };
    fs.writeFileSync(at('err'), ''); fs.writeFileSync(at('out'), (nobody ? [state('idle')] : [state('running'), init(...(names ? [U('z0')] : [])), RESULT, state('idle')]).map((x) => J(x) + '\n').join(''));
    if (stands) { const file = path.join(d, 'cfg', 'projects', FG.encodeCwd(process.cwd()), conv + '.jsonl'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, ['z0', ...stands].map((id) => J({ type: 'user', uuid: U(id), timestamp: '2026-01-01T00:00:00.000Z', message: { role: 'user', content: 'the words of ' + id } }) + '\n').join('')); }
    if (again) {
      const file = path.join(d, 'cfg', 'projects', FG.encodeCwd(process.cwd()), CONV + '.jsonl'), day = '2026-01-01T00:00:00.000Z'; for (const x of [path.dirname(file), at('handed')]) fs.mkdirSync(x, { recursive: true });
      fs.writeFileSync(file, J({ type: 'user', uuid: U('z0'), timestamp: day, message: { role: 'user', content: 'an earlier one' } }) + '\n');
      fs.writeFileSync(at('handed/' + CONV + '.json'), J({ v: 1, conv: CONV, frames: [{ msgId: 'old', cliUuid: U('old'), copy: J({ type: 'user', msgId: 'old', message: { role: 'user', content: [{ type: 'text', text: 'the words of old' }] } }), cli: null, state: 'undelivered', at: Date.parse(day), settledAt: Date.parse(day), via: 'exit' }] }));
    }
    const w = spawn(process.execPath, [wrapper, at('s.buf'), at('s.json'), process.execPath, LINK_FILE, here ? '0' : '__VS_OFFSET__'], { env: { ...CLEAN, ...(here ? {} : { VIBESPACE_REMOTE_SID: 'jt-' + seq }), LD_DIR: d, ...(again || stands ? { CLAUDE_CONFIG_DIR: path.join(d, 'cfg') } : {}), LD_WORD: here ? '' : word, CLAUDE_WEBUI_JUMP_STOP_MS: String(bound) }, stdio: ['pipe', 'pipe', 'pipe'] });
    kids.add(w); const recs = []; let part = '', marks = 0, kept = null;
    const hears = (l) => { if (kept) { kept.push(l); return; } try { recs.push(JSON.parse(l)); } catch { return; } if (late && recs.at(-1).jump?.unsure) { kept = []; late = false; } };
    let heard = false; const ended = new Promise((r) => w.on('close', () => { const rest = kept || []; kept = null; rest.forEach(hears); heard = true; r(); }));   // (its pipe is read to the end by then)
    w.stdout.on('data', (x) => { part += x; for (let i; (i = part.indexOf('\n')) >= 0; part = part.slice(i + 1)) hears(part.slice(0, i)); }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const lines = (file) => text(file).split('\n').slice(0, -1).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const kind = (o) => (o.webui_msg_id ? o.webui_msg_id : o.webui_origin === 'jump' ? ({ [WORDS]: 'message', [OTHER]: 'other', '/goal clear': 'clear' }[o.message.content[0].text] || 'MESSAGE') : /^vs-jump-\d/.test(o.request_id) ? 'stop' : o.request_id);   // `MESSAGE`: with the line that says that a turn was stopped for it
    const over = () => w.exitCode !== null || w.signalCode !== null;
    const S = {   // `ended`: it has gone AND its last words are read (its going is heard of by itself, its pipe may still hold them)
      /** WHAT MUST COME IS WAITED FOR as long as it takes, in the wrapper itself; a copy with a fault, where it never comes, is given a moment. (`itself`: which of the two this scene has) */
      itself: wrapper === CW, soon: (ms) => (wrapper === CW ? LONG : ms),
      recs, text, journal: () => text('chat-wrapper.log'), tells: (l) => fs.appendFileSync(at('err'), l + '\n'), mark: (n) => fs.writeFileSync(at(n), ''), clear: (n) => fs.unlinkSync(at(n)), ended: () => until(() => over() && heard), signal: (s) => w.kill(s),
      raw: (o) => w.stdin.write((typeof o === 'string' ? o : J(o)) + '\n'), of: (file, k) => lines(file).filter((o) => kind(o) === k), has: (file, k, ms) => until(() => S.of(file, k).length > 0, ms), kinds: (file) => lines(file).map(kind),
      says: async (...xs) => { const m = 'jt-' + ++marks; fs.appendFileSync(at('out'), xs.concat({ type: 'system', subtype: 'status', ld: m }).map((x) => J(x) + '\n').join('')); return until(() => recs.some((r) => r.ld === m)); },
      /** its last words, which come behind its end */
      lasts: (...xs) => { fs.writeFileSync(at('last.new'), xs.map((x) => J(x) + '\n').join('')); fs.renameSync(at('last.new'), at('last')); },
      writes: (...xs) => fs.appendFileSync(at('out'), xs.map((x) => J(x) + '\n').join('')),
      drops: async (n) => { S.mark('drop.' + n); return until(() => text('up.' + (n + 1)) !== ''); },   // (its names, not their file, which is there before them: test-wrapper-link-doubt ⑳)
      rows: () => (recs.findLast((r) => r.type === 'queue_changed') || { items: [] }).items.filter((x) => x.kind === 'peer'), listed: () => S.rows().length, caps: () => { try { return JSON.parse(text('s.json')).caps.jumpLevels || null; } catch { return null; } },
      told: () => recs.filter((r) => r.type === 'jump_notice').map((r) => r.jump.lost || (r.jump.unsure ? 'unsure' : 'runs')), back: () => recs.filter((r) => r.type === 'peer_result' && r.ok === false).map((r) => (r.maybe ? 'maybe' : r.mode || 'back') + (r.text === WORDS ? '' : ' (other words)')),
    };
    f.up = await until(() => recs.some((r) => r.state === 'idle')) && (here || await until(() => S.journal().includes('attached sid='))); if (names && !here && word === AGENT) f.served = await until(() => J(S.caps()) === '["now"]');
    Object.assign(f, await run(S));
    if (!over()) { S.raw({ type: 'control_request', request_id: 'probe', request: { subtype: 'mcp_status' } }); f.probe = await S.has('in', 'probe'); }   // whatever it was to give before this one has been given
    /** WHAT IT SAID, once it is gone: the probe proves what the program was given (a file), and not that its last lines were read here (a pipe): one that is slow to read missed the list that comes behind «unsure» */
    const look = () => ({ f, given: S.kinds('in').filter((k) => k !== 'probe').join(' '), told: S.told().join(), back: S.back().join(), listed: S.listed(), box: recs.filter((r) => r.type === 'queue_dropped').flatMap((r) => (r.items || []).map((x) => x.msgId)).join(), recs, note: S.note, tail: S.journal().split('\n').filter((l) => /jump|input |link|exited/.test(l)).slice(-7).map((l) => l.slice(25, 210)) }), before = early ? look() : null;
    if (!over()) w.kill('SIGKILL'); await ended; return before || look();
  };
  return { CW, red, scene };
};

// ── the steps ──
export const FRAME = { type: 'peer-message', text: WORDS, fromName: FROM, kind: 'peer', jump: 'now', jumpId: 'rec-1' };
export const running = async (S) => { S.raw(said('m0')); return { opens: await S.has('in', 'm0'), runs: await S.says(state('running'), init(U('m0')), SPOKE) }; };
/** a turn runs, and the jump asks that program to stop it; `eaten`: the link swallows that */
export const asked = async (S, eaten = false) => { const f = await running(S); if (eaten) S.mark('eats.1'); S.raw(FRAME); f.asked = await S.has(eaten ? 'eaten' : 'in', 'stop'); return f; };
export const answer = (S, more = {}) => ({ type: 'control_response', response: { subtype: 'success', request_id: (S.of('in', 'stop')[0] || S.of('eaten', 'stop')[0] || {}).request_id, response: { still_queued: [] }, ...more } });
export const uuidOf = (S, file = 'in') => (S.of(file, 'MESSAGE')[0] || S.of(file, 'message')[0] || {}).uuid || 'no stamp', gone = (S) => until(() => S.listed() === 0);
/** the message's own turn, from its first word to its end */
export const itsTurn = async (S, head = 'MESSAGE') => { const f = { goes: await S.has('in', head) }; f.its = await S.says(state('running'), init(uuidOf(S)), SPOKE); f.named = await gone(S); f.over = await S.says(RESULT, state('idle')); return f; };
/** the second link says how much of the first one's input came as far as that machine: what the program was given, and no more */
export const counts = async (S, drop = true) => {
  const n = Buffer.byteLength(S.text('in')); S.mark('quiet.2'); const again = drop ? await S.drops(1) : await until(() => S.text('up.2') !== '');
  S.tells(`[agentd-attach] earlier input ${S.text('up.2').split(' ')[1]}: ${n} bytes arrived, ${n} taken`); const told = await until(() => S.journal().includes(`${n} bytes arrived`)); S.clear('quiet.2');
  return { again, told, stands: await until(() => S.journal().split(AGENT).length === 3) };
};
/** that program's turn is stopped, and the message goes; `eaten`: the link swallows it */
export const goes = async (S, eaten = false) => { const f = await asked(S); if (eaten) S.mark('eats.1'); f.stopped = await S.says(answer(S), STOPPED, state('idle')); f.goes = await S.has(eaten ? 'eaten' : 'in', 'MESSAGE'); return f; };

/** the scenes side by side, so many at once: { name: its facts } */
export const all = async (o, most = 16) => { const todo = Object.entries(o), out = {}; await Promise.all(Array.from({ length: most }, async () => { while (todo.length) { const [k, run] = todo.shift(); out[k] = await run(); } })); return out; };
export const is = (r, given, told, back, more = true) => r.given === given && r.told === told && r.back === back && r.listed === 0 && !!more;
export const but = (r) => ({ ...r, listed: 0 });   // …where what is listed at the end is not the question
export const show = (r) => ({ given: r.given, told: r.told, back: r.back, listed: r.listed, box: r.box, note: r.note, tail: r.tail });
/** each scene that did not form is one red line by its name */
export const judge = (R, ok) => { for (const [k, r] of Object.entries(R)) { const no = Object.entries(r.f).filter(([, v]) => v !== true).map(([x]) => x); if (no.length) ok(false, `SCENE ${k} did not form: ${no.join(', ')}`, { given: r.given, told: r.told, back: r.back, tail: r.tail }); } };
