#!/usr/bin/env node
// B-7e49 (lane bl-vault, 主开发 r2347): THE HEAVY TWIN of scripts/test-agy-harness.mjs — the legs that drive the REAL
// data/bin/agy-wrapper.js through a chat over the fake agy, moved VERBATIM by the tier rule (a leg that starts a real child is heavy):
// ② – ⑧ (the chat turn, the slash refusal, the soft-deny card, the restarts, Stop and the steer, resume / errors / pictures /
// stderr, the auth gate) and ⑫ – ⑲ (the subagent card and the store gate, the turn's usage and set-model, the live lane, the
// fixes). The descriptor table and the in-process legs stay fast there; both files judge themselves at their end against
// ONE table of legs (scripts/lib/agy-harness-legs.mjs): each its own half, disjoint, whole (208 marks in sum). The header
// below describes the whole suite as it stood before the split.
// THE ANTIGRAVITY CLI HARNESS (lane antigravity-harness). The descriptor re-derived from what agy 1.4.3 MEASURED
// (scripts/fixtures/antigravity-cli-1.4.3.json), then the REAL data/bin/agy-wrapper.js drives the fake agy
// (scripts/fixtures/antigravity-agy, the headless stream-json contract) over plain pipes, and the journal it writes is
// read back through the ACP normalizer the harness shares:
//   ① the descriptor rows ⇄ the fixture (every flag the adapter passes is one agy's --help lists; effort / mode values;
//     the docs' model slugs; the derived never-armed auto-resume row; the job door's agy names)
//   ② one chat turn: the conversation id adopted from agy's init, the text, a tool step as a tool card, result = turn end,
//     the version recorded per spawn; the ACP normalizer renders the journal
//   ①b agy's OWN slash commands (lane agy-slash-guard-paths): ONE closed list = the measured fixture's, PURE, the wrapper's
//     one source; the table — a command answers its name, a line that starts with a path (the attachment's) or any other
//     "/…" is text — + its RED control (the base's first-character rule: the attachment message is «/home»)
//   ③ THE SLASH REFUSAL + its RED control (a wrapper copy that forwards it: agy ends the stream, exit 2); B-2063: /settings and
//     /plugin too, + the RED over the release's eleven words; a queued message rewritten into a command, + its RED
//   ④ THE SOFT-DENY CARD + Allow once and retry (one turn with the bypass, then back) / Keep skipped / stale + its RED control
//     (a copy whose stderr reader drops it: the skip is silent); ④b the one-turn bypass never reaches a reordered user
//     turn + its RED control; ④c on a named account the rule door writes the ACCOUNT's settings.json (never through a
//     link — RED copy) and the auth notice names the account's sign-in door. r11399: every read of a record born from one of agy's
//     pipes waits for that record itself (the card on stderr, a turn's end on stdout: no order between them) + its RED (the stand-in
//     holds its line past the turn's end); ④d (r11401) A SKIP THAT NEEDED APPROVAL IS ALWAYS SAID, ONCE: a process replaced after its
//     own turn (a switch at its end) says its late skip, once a line, beside its late error; judged by its own start; a Stop says
//     nothing — each with its RED
//   ⑨ named accounts through the REAL accounts store: the HOME root + its farm, stat-only sign-in, the spawn env, the
//     remote refusal, the default, Sign in again, export without the login, remove never following a link
//   ⑩ the /usage reading: the judge's STOP rule (any turn sign ⇒ turn-started) + RED copy, no parser before a signed-in
//     capture, and scripts/agy-usage-capture.mjs against the fake agy (exit 2 / 0 / 3, redacted, the account env)
//   ⑤ a model / mode switch RESTARTS agy on the same conversation (--conversation), the next reply on the new flags
//   ⑥ Stop = restart on the same conversation, the turn ends cancelled; the queue's remove / edit
//   ⑦ resume (--conversation from the start), an agent error (AGY_ERROR + result ERROR), a text-only stream
//   ⑧ THE AUTH GATE: an unauthenticated agy is refused in seconds by name, and never gets a user line as its code
//   ㉒ B-2063 (主开发 r9720 / r9724): agy 1.5.25's start in a step of its own (scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson,
//     spoken verbatim by the fake agy): the row opened and closed, the card linked by the stream's own id, no line; no store row ⇒
//     the line once, after the look; a step type never named ⇒ one log line a process — RED CONTROLS: the release's branch (no card,
//     the line twice a start), a copy that logs nothing
//   ㊱ THE MODE THE CLI NAMED (B-2063 A): the running process's own word beside the picked mode, again when a restart's init names another,
//     none when it names none — RED CONTROLS: the record left out, the release's line
//   ⑫ THE SUBAGENT CARD (lane agy-subagent-cards): over a fixture agy store (scripts/fixtures/agy-store), the
//     invoke_subagent row → the `subagent` card record (linked by the task's spawning step), the sub's steps as `sub`
//     records, the row's own end, the card ending on the sub's answer (elapsed, files), the tail ON only while a sub
//     works and OFF after + its RED copy; an older agy (no subagent_info, no store) ⇒ no card, no error; no transcript ⇒
//     the db's rows (node:sqlite read-only) are the timeline; the ACP normalizer draws the card and the virtual session
//   ⑭ THE LIVE LANE (lane agy-peer-wake): the 'peer-message' frame — idle ⇒ a turn (the wake) with the «Message from»
//     head, busy ⇒ queued (a notification says steer:'unsupported'), no text ⇒ nothing, while agy restarts ⇒ queued and
//     delivered to the new process, not signed in ⇒ ok:false with its words, the queue at exit ⇒ back with its words; the
//     advert (peerMessage + notificationSteer:false) and the census of the answers (started early, run beside the rest)
// ⑮–⑲ lane agy-harness-fixes-2 (the owner 2026-10-25 — five linked bugs; started early, run beside the rest, each leg with
//   its RED copy): ⑮ THE MODE THROUGH THE RING — a chip-picked mode + a 1.2 MB reply: the journal's head (the `session`
//   record) is cut, the sidecar keeps meta.modes, chatStatus answers the mode AND its list (the base reader: an empty list);
//   ⑯ THE RESUME — the session's sidecar deleted (the hub's teardown), a new wrapper on the same conversation with no stated
//   mode runs in the conversation's own (--dangerously-skip-permissions), a stated mode wins (the base: agy's default);
//   ⑰ «required» is no tool: jetski's «a tool required the "command" permission» names `command` on the card and the retry;
//   ⑱ NO FALSE CARD on a nudge turn whose tool steps all completed, nor under bypass — a step never completed still gets
//   it; ⑲ A STOPPED PROCESS IS NEVER AN ERROR — steer / Stop: the old agy's «interrupted» raises nothing, while one from the
//   CURRENT process (no restart) is still said
// Run: node scripts/test-agy-harness-wrappers.mjs (heavy; its fast half: node scripts/test-agy-harness.mjs)
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { LEGS, FILES, trackLegs, judge, controls } from './lib/agy-harness-legs.mjs';   // B-7e49 (主开发 r2347): the ONE table of this suite's legs and its twin's
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const WRAPPER = path.join(REPO, 'data/bin/agy-wrapper.js');
const STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
const FX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-cli-1.4.3.json'), 'utf8'));
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = scratchDir('agy-harness-wrappers');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
// a wrapper COPY lives at <root>/data/bin beside <root>/src → the repo's src, so its require of src/agy-store.js resolves
// (lane agy-subagent-cards: the wrapper's store parser is the shared module)
const MUTBIN = path.join(ROOT, 'data', 'bin');
fs.mkdirSync(MUTBIN, { recursive: true });
try { fs.symlinkSync(path.join(REPO, 'src'), path.join(ROOT, 'src')); } catch { }
const CLEAN_ENV = { ...process.env };
// THE CALLER'S OWN CONVERSATION IS NOT THIS SUITE'S (int402, 2026-11-14): a suite started from inside an agent
// conversation inherits the hub's injected CLAUDE_WEBUI_* names; the wrapper reads CLAUDE_WEBUI_SESSION_ID to keep a picture
// with its conversation when the cwd is temporary, so with the name left in, the picture leg wrote under data/chat-attachments/
// of the CALLER's conversation and was red. Every name the hub injects is dropped; a leg that wants one sets it itself.
for (const k of Object.keys(CLEAN_ENV)) if (/^VIBESPACE_|^ACP_WEBUI_|^AGY_|^CLAUDE_CODE_|^CLAUDE_WEBUI_/.test(k)) delete CLEAN_ENV[k];

const H = require(path.join(REPO, 'src/harnesses/index.js'));
const g = H.get('antigravity');
const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
const { HARNESS_SETTINGS } = require(path.join(REPO, 'src/harness-settings.js'));
const { AgyAdapter, agyFlags, AGY_MODES, AGY_EFFORTS } = require(path.join(REPO, 'src/adapters/agy.js'));
const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
const HE = require(path.join(REPO, 'src/harness-env.js'));
const AS = require(path.join(REPO, 'src/agy-store.js'));   // the timing pair (2.369.405): the card a tail tick settles on, by the store's own cardOf
const FRAME_ID = require(path.join(REPO, 'src/agy-frame-id.js'));   // W2 (r10251): a peer's / notification's frame id — its prefix, one constant
const NW = require(path.join(REPO, 'src/agy-not-written.js'));   // W2 (r10283): the closed list of a «not_written» why — made seven, read eight
// W2's match, WHOLE — its red copies put A MUTANT in its place: a result closes the active prompt, written or not (W1's match set on
// W2's re-check — no real earlier state: W1 said such a line «ended-before-written» and put it back; r10383 (5): named a mutant)
const W2_MATCH = "    const unmatched = !p || !p.dispatched ? 'no-written-prompt'\n      : p.writtenOn !== from ? 'another-process'\n      : r.conversation_id && meta.sessionId && String(r.conversation_id) !== String(meta.sessionId) ? 'another-conversation' : null;";
const ANY_ACTIVE_MATCH = "    const unmatched = !p ? 'no-written-prompt' : null;   // a MUTANT: a result closes the active prompt, written or not";
/** a line ENDED in its wait, then STARTED (and written) after its own end — W1's match with W2's re-check (only the exit's mark) */
const endedThenStarted = (w, msgId) => { const s = w.find('prompt_start', (r) => r.msgId === msgId); if (!s) return false; const iE = w.records.findIndex((r) => r.type === 'acp' && r.kind === 'prompt_end' && r.promptId === s.promptId); return iE >= 0 && iE < w.records.indexOf(s); };

const LEG = trackLegs(console);   // B-7e49: each printed mark counted under its section's heading (judged at ⓣ)

let stubSeq = 0;
// B-518e: the agy-error notice as ⑦ and ⑦b read it (one reader — ⑦b's control guards ⑦'s own read)
const noticeSaid = (w) => w.find('notice', (r) => r.noticeKind === 'agy-error' && /model unavailable/.test(r.text));
function startWrapper({ env = {}, wrapper = WRAPPER, dir: inDir = null, args = [] } = {}) {   // `args`: the instance's own, appended to every agy start
  // `dir`: a second wrapper in the SAME buffers dir (lane agy-harness-fixes-2 ⑯ — a Resume beside the earlier session's files)
  const dir = inDir || fs.mkdtempSync(path.join(ROOT, 'w-'));
  const buf = path.join(dir, 's.buf'), meta = path.join(dir, 's.json'), log = path.join(dir, inDir ? `stub-${++stubSeq}.log` : 'stub.log');
  const child = spawn(process.execPath, [wrapper, buf, meta, STUB, ...args], { env: { ...CLEAN_ENV, AGY_WEBUI_CWD: dir, AGY_WEBUI_BACKEND: 'antigravity', AGY_STUB_LOG: log, AGY_WEBUI_AUTH_GRACE_MS: '400', ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
  const h = { child, dir, records: [], stderr: '', exited: null, log };
  let lb = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) !== -1) { const l = lb.slice(0, i).trim(); lb = lb.slice(i + 1); if (!l) continue; try { const r = JSON.parse(l); if (r.type !== '_stdin_ack') h.records.push(r); } catch { } } });
  child.stderr.setEncoding('utf8'); child.stderr.on('data', (d) => { h.stderr += d; });
  child.on('exit', (code) => { h.exited = { code, at: Date.now() }; });
  child.on('close', () => { h.closed = true; });   // B-7e49: every stdio stream ended — the records are whole
  h.send = (o) => { try { child.stdin.write(JSON.stringify(o) + '\n'); } catch { } };
  h.find = (kind, pred = () => true) => h.records.find((r) => r.type === 'acp' && r.kind === kind && pred(r));
  h.all = (kind, pred = () => true) => h.records.filter((r) => r.type === 'acp' && r.kind === kind && pred(r));
  h.stub = () => { try { return fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  h.until = async (pred, ms = 8000, what = 'condition') => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = pred(); if (v) return v; await sleep(20); } throw new Error(`timeout: ${what} (records ${h.records.map((r) => r.kind).join(',')}; ${h.stderr.slice(-300)})`); };
  h.text = () => h.all('update', (r) => r.update?.sessionUpdate === 'agent_message_chunk').map((r) => r.update.content.text).join('');
  // B-7e49 (bl-vault's slice, r2173): the stop waits for the child's own CLOSE (it exited and every stream ended: the records it
  // wrote are read) — never longer than the 150 ms it slept, never past the end it waits for; 39 stops slept 5.9 s of the suite
  h.stop = async () => { try { child.kill('SIGTERM'); } catch { } const t0 = Date.now(); while (!h.closed && Date.now() - t0 < 150) await sleep(5); };
  return h;
}

// ⑦c B-bba6 runs as a LANE beside the sections below (as ⑭ does — the suite's time stays its own): its wrappers start here,
// two batches one after the other; its asserts are printed in order at ⑦c. EVERY PLACEMENT IS AN ORDER THE LEG HOLDS (gate
// files the stand-in waits on, the wrapper's own log lines waited for) — never a window that load could close.
const bba6Lane = (async () => {
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const mutant = (name, anchor, to) => { const f = path.join(MUTBIN, `agy-wrapper-bba6-${name}.js`); fs.writeFileSync(f, anchored(src, anchor, to, `B-bba6 ${name}`)); return f; };
  const NO_WAIT = mutant('nowait', '    if (errEnded && outEnded) { childExited(code, signal); return; }\n    log(`agy exited', '    { childExited(code, signal); return; }\n    log(`agy exited');   // B-882d r7701 (5): the wait is for BOTH streams now — the defect built whole: no wait at all
  const NO_BOUND = mutant('nobound', '    t = setTimeout(go, ERR_TAIL_MS);\n', '    t = null;\n');
  const NO_END_FLUSH = mutant('noendflush', "  child.stderr.on('end', () => { errEnded = true; log('agy stderr ended'); flushErr(); });\n", "  child.stderr.on('end', () => { errEnded = true; log('agy stderr ended'); });\n");
  const NO_LATE = mutant('nolate', '  if (stoppedChild(from)) { lateError(line, from); return; }', '  if (stoppedChild(from)) { return; }');
  const NO_TURN_GUARD = mutant('noturnguard', '  if (!turnOpenOn.has(old)) lateErrorOf.set(old, servedModel());', '  lateErrorOf.set(old, servedModel());');
  const NO_EPIPE = mutant('noepipe', "  child.stdin.on('error', (err) => log(", '  void (0, (err) => log(');
  const NO_RUN_GUARD = mutant('norunguard', '    if (!child && !restarting && !shuttingDown && !childEnding) startChild();', '    if (!child && !restarting && !shuttingDown) startChild();');
  const NO_ONCE = mutant('noonce', '  lateErrorOf.delete(from);\n', '');
  const SERVED_LATE = mutant('servedlate', "notice('error', `Antigravity: ${said}`, 'agy-error', served ? { servedModel: served } : {});", "notice('error', `Antigravity: ${said}`, 'agy-error', servedField());");
  const NO_ENDING_MARK = mutant('noendingmark', '    childEnding = mine;\n    if (errEnded && outEnded) { childExited(code, signal); return; }\n', '    if (errEnded && outEnded) { childExited(code, signal); return; }\n');
  const NO_INIT_META = mutant('noinitmeta', '    scheduleMeta();   // the init\'s facts are WRITTEN by the init', '    void 0;   // the init\'s facts are WRITTEN by the init');
  const NO_QUIET = mutant('noquiet', '  if (!said || /interrupt|cancel/i.test(said)) return;', '  if (!said) return;');
  const wlog = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  let seq = 0;
  const gateFile = (what) => path.join(ROOT, `bba6-${what}-${++seq}`);
  // (1) one turn whose agy says its last words with no newline and exits 1. end-first: stderr closed, the exit held until the
  // wrapper LOGGED the pipe's end; held: a grandchild holds the pipe until the leg releases it (after the wrapper ended — or,
  // for the unbounded control, after it was seen still running)
  const lastWords = async ({ order = 'end-first', text = 'this will noeol', wrapper = WRAPPER, stillAt = false }) => {
    const exitGate = gateFile('exit'), release = gateFile('release');
    const w = startWrapper({ wrapper, env: { AGY_STUB_NOEOL_ORDER: order, AGY_STUB_EXIT_GATE: exitGate, AGY_STUB_HOLDER_RELEASE: release } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text, msgId: `ne${seq}` });
      let endLogged = null, heldAtEnd = null;
      if (order === 'end-first') {
        endLogged = await w.until(() => /agy stderr ended/.test(wlog(w)), 8000, 'the wrapper read the pipe\'s end').then(() => true, () => false);   // the stand-in exits only once the leg opens its gate (or the wrapper ends it — a sign-in)
        fs.writeFileSync(exitGate, '');
        await w.until(() => w.exited, 8000, 'the wrapper ends').catch(() => null);
      } else if (stillAt) {
        await w.until(() => w.stub().some((x) => x.holder), 8000, 'the grandchild holds the pipe');
        await w.until(() => w.exited, 1500, 'the wrapper ends while held').catch(() => null);
        heldAtEnd = !!w.exited;
        fs.writeFileSync(release, '');
        await w.until(() => w.exited, 8000, 'the wrapper ends once released').catch(() => null);
      } else {
        await w.until(() => w.exited, 8000, 'the wrapper ends while the pipe is held').catch(() => null);
        const hp = (w.stub().find((x) => x.holder) || {}).holder;
        heldAtEnd = !!w.exited && !!hp && (() => { try { process.kill(hp, 0); return true; } catch { return false; } })();   // the grandchild still alive, holding the pipe
        fs.writeFileSync(release, '');
      }
      const notices = w.all('notice').map((r) => r.noticeKind);
      return { endLogged, heldAtEnd, exited: w.exited, notices, last: w.find('notice', (r) => r.noticeKind === 'agy-error' && /quota exhausted, said last/.test(r.text)), end: w.find('prompt_end'), cards: w.all('permission_request').length, skipped: w.find('notice', (r) => r.noticeKind === 'soft-deny-ended'), holder: (w.stub().find((x) => x.holder) || {}).holder || null };
    } finally { fs.writeFileSync(release, ''); fs.writeFileSync(exitGate, ''); await w.stop(); }
  };
  // (2) a turn that fails, its RESULT held by a gate until the leg's switch / Stop has been taken in, its AGY_ERROR line (twice)
  // held by another until the turn's end AND the restart were read
  const lateErr = async ({ wrapper = WRAPPER, stop = false, short = null }) => {
    const resultGate = gateFile('result'), errGate = gateFile('err');
    const w = startWrapper({ wrapper, env: { AGY_STUB_RESULT_GATE: resultGate, AGY_STUB_ERR_GATE: errGate, AGY_STUB_ERR_TWICE: '1', AGY_STUB_EXIT_DELAY_MS: '200', AGY_WEBUI_MODEL: 'claude-sonnet-4-6', ...(short ? { AGY_STUB_ERR_SHORT: short } : {}) } });
    const starts = () => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length;
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a turn that will faillate', msgId: `le${seq}` });
      await w.until(() => w.find('prompt_start'), 8000, 'the turn starts');
      if (stop) { w.send({ type: 'interrupt' }); await w.until(() => w.find('prompt_end'), 8000, 'the Stop ends the turn'); }
      else { w.send({ type: 'set-model', model: 'gemini-3.8-flash-medium' }); await w.until(() => w.find('notice', (r) => r.noticeKind === 'command_applied'), 8000, 'the switch waits for the turn'); }
      fs.writeFileSync(resultGate, '');   // now the old process answers its turn
      const end = await w.until(() => w.find('prompt_end'), 8000, 'the turn ends');
      await w.until(() => /restart \((for what stands|stop)\)/.test(wlog(w)), 8000, 'the restart begins').catch(() => null);
      const held = { said: w.all('notice', (r) => r.noticeKind === 'agy-error').length > 0, starts: starts(), restarting: /restart \((for what stands|stop)\)/.test(wlog(w)) };
      fs.writeFileSync(errGate, '');   // now the old process writes its line (twice)
      await w.until(() => (wlog(w).match(/\[stderr\] AGY_ERROR/g) || []).length >= 2, 8000, 'both late lines read').catch(() => null);
      await w.until(() => starts() >= 2, 8000, 'the next process').catch(() => null);
      const next = w.stub().filter((x) => x.argv && x.argv.includes('--input-format'))[1] || null;
      return { end, held, read: (wlog(w).match(/\[stderr\] AGY_ERROR/g) || []).length, said: w.all('notice', (r) => r.noticeKind === 'agy-error'), next: next && next.argv.join(' '), endAt: w.records.indexOf(end), saidAt: w.records.findIndex((r) => r.type === 'acp' && r.kind === 'notice' && r.noticeKind === 'agy-error') };
    } finally { fs.writeFileSync(resultGate, ''); fs.writeFileSync(errGate, ''); await w.stop(); }
  };
  const [ef, held, signin, skipped, cNoEnd, cNoWait, cNoBound] = await Promise.all([
    lastWords({}), lastWords({ order: 'held' }), lastWords({ text: 'this will noeol signin' }), lastWords({ text: 'this will noeol skipped' }),
    lastWords({ wrapper: NO_END_FLUSH }), lastWords({ order: 'held', wrapper: NO_WAIT }), lastWords({ order: 'held', wrapper: NO_BOUND, stillAt: true })]);
  // the grandchildren end once released (each leg releases its own); one still alive now is ended — its pid from the stub log, its command line checked first
  for (const pid of [held.holder, cNoWait.holder, cNoBound.holder]) { try { if (pid && fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('setInterval')) process.kill(pid, 'SIGKILL'); } catch { } }
  // (3) a CRASH mid-turn while a model switch, or the restart of a rule that was allowed during the turn, waits for the turn's end: the turn ends error, the wrapper ends — and starts no second agy
  // (counted by the wrapper's own synchronous «spawned … --input-format» log lines, written before its exit)
  const crash = async (wrapper = WRAPPER, rule = false) => {
    const resultGate = gateFile('crash'), home = `${resultGate}-home`;
    if (rule) { fs.mkdirSync(home + '-machine', { recursive: true }); require(path.join(REPO, 'src/harnesses/antigravity.js')).seedHomeRoot(home, home + '-machine'); }
    const w = startWrapper({ wrapper, env: { AGY_STUB_RESULT_GATE: resultGate, ...(rule ? { HOME: home } : {}) } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      let card = null;
      if (rule) { w.send({ type: 'chat-input', text: 'please deny this', msgId: `cd${seq}` }); card = await w.until(() => w.find('permission_request'), 8000, 'the card'); await w.until(() => w.find('prompt_end'), 8000, 'the skipped turn ends'); }
      w.send({ type: 'chat-input', text: 'a turn that will crash', msgId: `cr${seq}` });
      await w.until(() => w.all('prompt_start').length === (rule ? 2 : 1), 8000, 'the turn starts');
      w.send(rule ? { type: 'permission-response', sessionId: 's', requestId: card.requestId, approved: true, optionId: 'rule' } : { type: 'set-model', model: 'gemini-3.8-flash-medium' });
      await w.until(() => w.find('notice', (r) => r.noticeKind === (rule ? 'soft-deny-rule' : 'command_applied')), 8000, 'the switch, or the rule, waits for the turn');
      fs.writeFileSync(resultGate, '');
      await w.until(() => w.exited, 8000, 'the wrapper ends').catch(() => null);
      return { exited: w.exited, end: w.all('prompt_end').at(-1), spawned: (wlog(w).match(/spawned [^\n]*--input-format/g) || []).length };
    } finally { fs.writeFileSync(resultGate, ''); await w.stop(); }
  };
  const [cr, crRule, cLate] = await Promise.all([crash(), crash(WRAPPER, true), crash(NO_ENDING_MARK, true)]);
  // (4) THE CURE OF THE CURE (主开发 04:23Z): a write to a process that closed its stdin (EPIPE) is logged, never a crash; a person's
  // line typed INSIDE the exit wait starts no agy and comes back into the box (by: 'exit'); a late line read after the NEXT process
  // started is filed under the model of the process that wrote it
  const deaf = async (wrapper = WRAPPER) => {
    const w = startWrapper({ wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'this turn goes deaf', msgId: `df${++seq}` });
      await w.until(() => w.find('prompt_end'), 8000, 'the deaf turn ends');
      w.send({ type: 'chat-input', text: 'and this one meets a closed pipe', msgId: `df${++seq}` });
      await w.until(() => /agy stdin: EPIPE/.test(wlog(w)) || w.exited, 8000, 'the write meets the closed pipe').catch(() => null);
      return { epipe: /agy stdin: EPIPE/.test(wlog(w)), exited: w.exited };
    } finally { await w.stop(); }
  };
  // the wrapper's own word that the wait has begun, whichever pipes it still reads (主开发 r19070): agy's stdout may end behind its exit too, and then the line says «its last stdout and
  // stderr words» (hosted, once: 8 s for the other form). `both`: that order made, the grandchild holding stdout as well
  const WAIT_BEGINS = /agy exited \(1\) — its last (stdout and )?stderr words are read first/;
  const typedInWait = async (wrapper = WRAPPER, both = false) => {
    const release = gateFile('release');
    const w = startWrapper({ wrapper, env: { AGY_STUB_NOEOL_ORDER: both ? 'held-both' : 'held', AGY_STUB_HOLDER_RELEASE: release, AGY_WEBUI_ERR_TAIL_MS: '8000' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'this will noeol', msgId: `tw${++seq}` });
      const began = await w.until(() => WAIT_BEGINS.exec(wlog(w)), 8000, 'the exit wait begins');
      w.send({ type: 'chat-input', text: 'typed while it ends', msgId: 'tw-late' });
      await w.until(() => w.find('queued_input', (r) => r.msg_id === 'tw-late'), 8000, 'the late line queued');
      fs.writeFileSync(release, '');
      await w.until(() => w.exited, 8000, 'the wrapper ends').catch(() => null);
      return { dropped: w.find('queue_dropped'), spawned: (wlog(w).match(/spawned [^\n]*--input-format/g) || []).length, exited: w.exited, began: began[0] };
    } finally { fs.writeFileSync(release, ''); await w.stop(); }
  };
  const lateServed = async (wrapper = WRAPPER, stall = 0) => {   // `stall`: the RESTARTED stand-in held asleep before its init (ckpt61 hosted red: a node start on a loaded runner)
    const resultGate = gateFile('result'), release = gateFile('late');
    const w = startWrapper({ wrapper, env: { AGY_STUB_RESULT_GATE: resultGate, AGY_STUB_LATE_RELEASE: release, AGY_WEBUI_MODEL: 'claude-sonnet-4-6', ...(stall ? { AGY_STUB_RESTART_STALL_MS: String(stall) } : {}) } });
    const metaOf = () => { try { return JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { return null; } };
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a turn that will faillate', msgId: `ls${++seq}` });
      await w.until(() => w.find('prompt_start'), 8000, 'the turn starts');
      w.send({ type: 'set-model', model: 'gemini-3.8-flash-medium' });
      await w.until(() => w.find('notice', (r) => r.noticeKind === 'command_applied'), 8000, 'the switch waits');
      fs.writeFileSync(resultGate, '');
      await w.until(() => metaOf()?.agy?.model === 'gemini-3.8-flash-medium', 8000, 'the NEXT process started and named its model')
        .catch((e) => { const spawned = (wlog(w).match(/spawned [^\n]*--input-format[^\n]* pid=\d+/g) || []).map((l) => l.replace(/^.* pid=/, 'pid ')); throw new Error(`${e.message} — the fact waited for: the meta's agy.model = gemini-3.8-flash-medium (the meta names ${JSON.stringify(metaOf()?.agy?.model ?? null)}); the processes spawned: ${spawned.join(', ') || 'none'}`); });
      fs.writeFileSync(release, '');   // only now the old process's grandchild writes the late line on the old pipe
      const n = await w.until(() => w.find('notice', (r) => r.noticeKind === 'agy-error'), 8000, 'the late notice').catch(() => null);
      return { served: n ? (n.servedModel || null) : undefined, text: n && n.text };
    } finally { fs.writeFileSync(resultGate, ''); fs.writeFileSync(release, ''); await w.stop(); }
  };
  const [df, cDf, tw, twBoth, cTw, ls, cLs, lsSlow, cLsSlow] = await Promise.all([deaf(), deaf(NO_EPIPE), typedInWait(), typedInWait(WRAPPER, true), typedInWait(NO_RUN_GUARD), lateServed(), lateServed(SERVED_LATE), lateServed(WRAPPER, 2000), lateServed(NO_INIT_META, 2000).then((r) => ({ red: false, r }), (e) => ({ red: true, error: String((e && e.message) || e) }))]);
  const [sw, st, quiet, cNoLate, cNoGuard, cNoQuiet] = await Promise.all([lateErr({}), lateErr({ stop: true }), lateErr({ short: 'interrupted' }), lateErr({ wrapper: NO_LATE }), lateErr({ wrapper: NO_TURN_GUARD, stop: true }), lateErr({ wrapper: NO_QUIET, short: 'interrupted' })]);
  const cOnce = await lateErr({ wrapper: NO_ONCE });
  return { ef, held, signin, skipped, cNoEnd, cNoWait, cNoBound, sw, st, quiet, cNoLate, cNoGuard, cNoQuiet, cr, crRule, cLate, df, cDf, tw, twBoth, cTw, ls, cLs, lsSlow, cLsSlow, cOnce };
})();
bba6Lane.catch(() => { });   // a throw (an anchor gone) is raised where ⑦c awaits it, by name

// ⑭ THE LIVE LANE (lane agy-peer-wake) runs its four wrappers TOGETHER with the sections below (the suite's 10 s
// tier): started here, its asserts are printed in order at ⑭ at the end
const peerLane = (async () => {
  const R = [];
  const ck = (n, c, e) => R.push([n, c, e]);
  const lines = (w) => w.stub().filter((x) => x.stdin).map((x) => JSON.parse(x.stdin).message.content);
  const starts = (w) => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length;
  const idleBusy = async () => {
    const w = startWrapper({ env: { AGY_STUB_SLOW_MS: '700' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      const meta = JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8'));
      const { wrapperCaps } = require(path.join(REPO, 'src/server/wrapper-files.js'));
      const wc = wrapperCaps(w.dir, 's', null);
      ck('THE ADVERT: the sidecar says peerMessage:true (the frame is served) and notificationSteer:false (its steer is a stop + a new turn) beside a verb list naming steer', meta.caps.peerMessage === true && meta.caps.notificationSteer === false && meta.caps.queueVerbs.includes('steer'), meta.caps);
      ck('…and the hub reads it so: wrapperCaps → peerMessage true, notificationSteer FALSE (the explicit field beats the list\'s derived true)', wc.peerMessage === true && wc.notificationSteer === false, wc);
      const t0 = Date.now();
      w.send({ type: 'peer-message', text: 'hello from B', fromName: 'session B', cardText: 'hello from B', kind: 'peer' });
      const r1 = await w.until(() => w.find('peer_result'), 8000, 'peer_result (idle)');
      const ms = Date.now() - t0;
      await w.until(() => w.find('prompt_end'), 8000, 'the peer turn');
      ck(`IDLE ⇒ THE WAKE: peer_result {ok:true, mode:'turn'} (frame → answer ${ms} ms), and agy's stdin carries the «Message from session B:» head + the words`, r1.ok === true && r1.mode === 'turn' && !('steer' in r1) && lines(w)[0] === 'Message from session B:\nhello from B', { r1, lines: lines(w) });
      const u1 = w.find('user', (r) => r.peer);
      ck('…the user record carries the peer marker (name, the card text, kind peer) — the ACP normalizer draws the labelled card', !!u1 && u1.peer.name === 'session B' && u1.peer.kind === 'peer' && u1.peer.body === 'hello from B', u1);
      w.send({ type: 'chat-input', text: 'a slow one', msgId: 'p1' });
      await w.until(() => w.all('prompt_start').length === 2, 5000, 'the slow turn');
      w.send({ type: 'peer-message', text: '   ', fromName: 'session C', kind: 'peer' });
      w.send({ type: 'peer-message', text: 'while you work', fromName: 'session C', kind: 'peer' });
      w.send({ type: 'peer-message', text: 'task "nightly" (job-1): done.', fromName: 'Background Work · nightly', kind: 'notification' });
      await w.until(() => w.all('peer_result').length >= 3, 5000, 'two answers while busy');
      const [, r2, r3] = w.all('peer_result');
      ck('BUSY ⇒ queued in the wrapper: a peer\'s message answers {ok:true, mode:\'queued\'} (no steer claim — a person\'s message is its own turn)', r2.ok === true && r2.mode === 'queued' && !('steer' in r2), r2);
      ck('…a NOTIFICATION while busy answers mode \'queued\' + steer:\'unsupported\' — agy folds nothing into a running turn (the hub logs it and charges it)', r3.ok === true && r3.mode === 'queued' && r3.steer === 'unsupported', r3);
      await w.until(() => w.all('prompt_end').length === 4, 10000, 'the queue drained');
      ck('…both run AFTER the running turn, in order, each a turn of its own', JSON.stringify(lines(w)) === JSON.stringify(['Message from session B:\nhello from B', 'a slow one', 'Message from session C:\nwhile you work', 'Message from Background Work · nightly:\ntask "nightly" (job-1): done.']), lines(w));
      ck('A frame with NO text is nothing: no answer, no card, no line (three answers and three peer cards for four frames)', w.all('peer_result').length === 3 && w.all('user', (r) => r.peer).length === 3, { answers: w.all('peer_result').length, cards: w.all('user', (r) => r.peer).length });
    } finally { await w.stop(); }
  };
  const restarting = async () => {
    const w = startWrapper({ env: { AGY_STUB_EXIT_DELAY_MS: '600' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'set-model', model: 'gemini-3.8-flash-medium' });
      await w.until(() => w.find('notice', (r) => r.noticeKind === 'command_applied'), 5000, 'the restart begins');
      w.send({ type: 'peer-message', text: 'during the restart', fromName: 'session D', kind: 'peer' });
      const r = await w.until(() => w.find('peer_result'), 5000, 'the answer');
      const startsAtAnswer = starts(w);
      await w.until(() => lines(w).length === 1, 8000, 'delivered after the restart');
      const log = w.stub();
      const second = log.findIndex((x, i) => x.argv && x.argv.includes('--input-format') && log.slice(0, i).some((y) => y.argv && y.argv.includes('--input-format')));
      ck('WHILE AGY RESTARTS ⇒ {ok:true, mode:\'queued\'} answered before the new process is up, and the words reach the NEW agy (after its start, on the new model) — never a silent drop, never a false "turn"',
        r.ok === true && r.mode === 'queued' && startsAtAnswer === 1 && second >= 0 && log.findIndex((x) => x.stdin) > second && log[second].argv.includes('gemini-3.8-flash-medium') && lines(w)[0] === 'Message from session D:\nduring the restart', { r, startsAtAnswer, second, lines: lines(w) });
    } finally { await w.stop(); }
  };
  // r6869 (1) (lane bl-tests-a; the hosted proof 46569652758, heavy 6/7 — this leg red on a first try: ONE answer {ok:true,
  // mode:'turn'}). The wrapper writes its first line once agy spoke or the auth grace passed with no sign-in request (this
  // file's seam: 400 ms); the «wait» stand-in speaks only on stderr, so whether its request came inside the grace was decided
  // by load — that run's grace ended first and the line went to agy (where a real one reads it as the pasted code). Now each
  // order is PLACED: the stand-in holds its request until a release file exists. The leg's order: the frame taken (its peer
  // card) under a grace none of this leg's waits outlives, THEN the request. The RED CONTROL's: the request held until the
  // line reached the stand-in (its own log of the code it read) — the same reading is red, the hosted shape. «agy never got
  // the line» reads the code read too (a «wait» agy takes a line as its code, never as a turn's stdin).
  const notSignedInHolds = (rs, stub) => rs.length === 1 && rs[0].ok === false && rs[0].text === 'are you there, agy' && rs[0].fromName === 'session E' && /not signed in|exited/.test(rs[0].reason) && !stub.some((x) => x.stdin || x.authCodeLine);
  const notSignedInScene = async (order) => {
    const release = path.join(ROOT, `auth-release-${order}`);
    const w = startWrapper({ env: { AGY_STUB_AUTH: 'wait', AGY_STUB_AUTH_WAIT_MS: '20000', AGY_STUB_AUTH_RELEASE: release, ...(order === 'line-first' ? {} : { AGY_WEBUI_AUTH_GRACE_MS: '600000' }) } });
    try {
      w.send({ type: 'peer-message', text: 'are you there, agy', fromName: 'session E', kind: 'peer' });
      if (order === 'line-first') await w.until(() => w.stub().some((x) => x.authCodeLine), 8000, 'RED: the line reached the held stand-in (its code read)');
      else await w.until(() => w.find('user', (r) => r.peer && r.peer.name === 'session E'), 8000, 'the wrapper took the frame (its peer card)');
      fs.writeFileSync(release, '');
      await w.until(() => w.exited, 6000, 'the wrapper exit');
      const stub = w.stub();
      return { rs: w.all('peer_result'), stub, codeRead: stub.filter((x) => x.authCodeLine).map((x) => x.authCodeLine) };
    } finally { fs.writeFileSync(release, ''); await w.stop(); }
  };
  const notSignedIn = async () => {
    const [own, red] = await Promise.all([notSignedInScene('request-at-gate'), notSignedInScene('line-first')]);
    ck('NOT SIGNED IN ⇒ ONE honest answer {ok:false} carrying the words + the sender (the hub re-stashes them) and its reason; agy never got the line — the order PLACED (the sign-in request while the frame waits at the gate); RED CONTROL placed (the request held until the line reached agy): the same reading is red, the hosted {ok:true, mode:\'turn\'} with the line read as the code',
      notSignedInHolds(own.rs, own.stub) && !notSignedInHolds(red.rs, red.stub) && red.rs.length === 1 && red.rs[0].ok === true && red.rs[0].mode === 'turn' && red.codeRead.some((c) => c.includes('are you there, agy')), { own: own.rs, ownCodeRead: own.codeRead, red: red.rs, redCodeRead: red.codeRead });
  };
  const exitWithQueue = async () => {
    const w = startWrapper({ env: { AGY_STUB_SLOW_MS: '3000' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a slow one', msgId: 'x1' });
      await w.until(() => w.find('prompt_start'), 5000, 'busy');
      w.send({ type: 'peer-message', text: 'still waiting', fromName: 'session F', kind: 'peer' });
      await w.until(() => w.find('peer_result', (r) => r.mode === 'queued'), 5000, 'queued');
      w.child.kill('SIGTERM');
      await w.until(() => w.exited, 6000, 'the wrapper exit');
      const back = w.all('peer_result', (r) => r.ok === false);
      ck('THE QUEUE DIES WITH THE PROCESS ⇒ its peer goes back with its words (ok:false, NO mode — about an earlier frame: the settle must not take it for the last one)', back.length === 1 && back[0].text === 'still waiting' && back[0].fromName === 'session F' && !('mode' in back[0]) && /ended before it was delivered/.test(back[0].reason), back);
    } finally { await w.stop(); }
  };
  await Promise.all([idleBusy(), restarting(), notSignedIn(), exitWithQueue()].map((p) => p.catch((e) => ck('a ⑭ leg threw', false, e.message))));
  // THE CENSUS of the answers (the settle's rule is the PRODUCER's — test-spend-paths §5b's twin): an answer ABOUT the
  // frame just written carries a mode (ok:true 'turn'|'queued', ok:false 'undelivered'); one about an EARLIER frame (Stop,
  // remove, a drain that failed, the exit) is the one peerBack emitter, mode-less
  // B-60a0 U2 (主开发 r13145): seven emitters — the jump adds its own answer (ok:true with its mode), its failure and its «not served»
  // answer (each ok:false 'undelivered' with text). Each record's capture ends at its own «})» (a template's brace inside the jump's
  // words cut the old [^}]* short). RED: the jump's own answer stripped of its mode, in the text, fails the same census.
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const census = (s) => {
    const em = [...s.matchAll(/record\('peer_result', \{([^\n]*?)\}\)/g)].map((m) => m[1]);
    const back = em.filter((e) => /q\.opts\.peerText/.test(e)), oks = em.filter((e) => /ok: true/.test(e));
    return { em, ok: em.length === 7 && oks.length === 2 && oks.every((e) => /mode: ran\.mode|ok: true, mode,/.test(e))
      && em.filter((e) => /ok: false, mode: 'undelivered'/.test(e) && /\btext\b/.test(e)).length === 4 && back.length === 1 && !/mode:/.test(back[0])
      && (s.match(/peerBack\(/g) || []).length === 7 };   // its definition + Stop, remove, the drain (then / catch), agy's exit, the wrapper's exit
  };
  const JUMP_ANSWER = "record('peer_result', { ok: true, mode, jump: { level, ...jump } })";
  const redSrc = src.includes(JUMP_ANSWER) ? src.replace(JUMP_ANSWER, "record('peer_result', { ok: true, jump: { level, ...jump } })") : null;
  ck('THE CENSUS: seven peer_result emitters — the two ok:true carry a mode (the frame\'s; the jump\'s own answer, B-60a0 U2), the four own-frame ok:false carry mode \'undelivered\' + text (the frame\'s and the drain\'s catch; the jump\'s «not served» and its own failure), and ONE mode-less peerBack (every earlier-frame site calls it)',
    census(src).ok, census(src).em);
  ck('RED CONTROL (the census over the text with the jump\'s own answer stripped of its mode): it fails — an answer about its own frame must carry a mode',
    redSrc !== null && !census(redSrc).ok, redSrc === null ? 'the jump\'s answer was not found as written' : census(redSrc).em.filter((e) => /ok: true/.test(e)));
  return R;
})();

// ⑮–⑲ (lane agy-harness-fixes-2) run TOGETHER with the sections below; their asserts are printed at the end
const fixes2 = (async () => {
  const R = [];
  const ck = (n, c, e) => R.push([n, c, e]);
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const mutant = (name, cut, put) => { if (src.split(cut).length !== 2) throw new Error(`ANCHOR GONE OR NOT UNIQUE (${src.split(cut).length - 1} times): ${JSON.stringify(String(cut).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); const f = path.join(MUTBIN, `agy-wrapper-${name}.js`); fs.writeFileSync(f, editAnchor(src, cut, put, "data/bin/agy-wrapper.js")); return f; };
  const starts = (w) => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).map((x) => x.argv);
  const agyLines = (w) => w.stub().filter((x) => x.stdin).map((x) => JSON.parse(x.stdin).message.content);
  const ended = async (w) => { await w.stop(); await w.until(() => w.exited, 5000, 'the wrapper exit').catch(() => null); }; // its finalize persists the files 500 ms after SIGTERM
  const wlog = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const { AcpSessionMessages } = require(path.join(REPO, 'src/acp-message-manager.js'));
  const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
  // ⑯ RED, the base ROAD (B-952b: the status road now hands the live session's reader its id — before, it passed none): the
  // service whose readerFor builds the reader with no id, loaded once
  const tsSrc = fs.readFileSync(path.join(REPO, 'src/transcript-service.js'), 'utf8'), ROAD = 'createSessionMessages(sessionShape(r, session), liveIdOf(session))';
  const baseRoad = mutantCopies('agy-harness-road', REPO).load('src/transcript-service.js', anchored(tsSrc, ROAD, 'createSessionMessages(sessionShape(r, session))', 'base-road'), 'base-road');   // stale-pins: kept (the red control rebuilds the base road)
  const AgyReader = g.store.SessionMessages; // the agy descriptor's reader (AgySessionMessages over AcpSessionMessages)
  let baseReader = null; // ⑯ RED: the base wrapperMeta (the sidecar only by the caller's session id) — set in ⑮
  // ⑯ the HUB's consumer (src/server/stdout/acp-events.js) over the resumed wrapper's own stdout: what the creator's window is told
  const evSrc = fs.readFileSync(path.join(REPO, 'src/server/stdout/acp-events.js'), 'utf8');
  const NOTE = '            noteMode(msg);\n';
  const baseEvents = evSrc.split(NOTE).length === 3 ? mutantCopies('agy-harness-events', REPO).load('src/server/stdout/acp-events.js', editAnchor(evSrc, NOTE, '', "src/server/stdout/acp-events.js", 'join'), 'base-events') : null;
  const STRIP = ".trim().replace(DTACH_CLEAR_PREAMBLE, '').trim();\n";
  const noStrip = evSrc.split(STRIP).length === 2 ? mutantCopies('agy-harness-events', REPO).load('src/server/stdout/acp-events.js', editAnchor(evSrc, STRIP, '.trim();\n', "src/server/stdout/acp-events.js"), 'no-strip') : null;
  // lane hub-loop-stalls commit 2 round 2 (law B): the person's permission mode is written as a durable act and the ack
  // goes AFTER the write — so the hub's answer is read after the write settles (a microtask turn here: the stub writes at once)
  const hubOf = async (records, mod = require(path.join(REPO, 'src/server/stdout/acp-events.js'))) => {
    const S = { backend: 'antigravity', mode: 'chat', buffer: '', sockName: 'cw-x', _permissionMode: null }, told = [], metas = [];
    let onData = null;
    mod.create({ engine: { noteTurnEnd() { } }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
      .attach(S, 's', { onData: (cb) => { onData = cb; } }, { feedLive() { }, broadcastToSession: (_s, _id, m) => told.push(m), broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta: (_k, m) => metas.push(m), updateSessionTodos() { } });
    onData('\x1b[H\x1b[J' + records.map((r) => JSON.stringify(r)).join('\r\n') + '\r\n'); // what the hub's dtach client reads: the clear preamble, then CRLF lines
    await new Promise((r) => setImmediate(r));
    return { mode: S._permissionMode, acks: told.filter((m) => m.type === 'permission-mode-ack').map((m) => [m.ok, m.mode]), meta: metas.map((m) => m.permissionMode).filter(Boolean).pop() || null };
  };
  const statusOf = (Cls, dir) => new Cls({ buffer: fs.readFileSync(path.join(dir, 's.buf'), 'utf8') }, 's', { buffersDir: dir }).chatStatus();
  const FOUR = 'accept-edits,auto,plan,bypassPermissions';
  const http = await import('node:http');
  const reasons = new Map(); // session token → the stop-check nudge's reason (⑱)
  const srv = http.createServer((req, res) => {
    const tok = String(req.headers.authorization || '').replace(/^Bearer /, '');
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url.startsWith('/api/agent/stop-check')) { const r = reasons.get(tok); reasons.delete(tok); res.end(JSON.stringify(r ? { block: true, reason: r } : { block: false })); return; }
    res.end('{"context":""}');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const API = `http://127.0.0.1:${srv.address().port}`;

  // ⑮ + ⑯ — ONE conversation: its mode picked in the chip, a reply that pushes the journal past the 800 KB ring
  const ring = async () => {
    const a = startWrapper();
    const dir = a.dir;
    let cid = null;
    try {
      cid = (await a.until(() => a.find('session'), 8000, 'session')).sessionId;
      a.send({ type: 'set-mode', mode: 'bypassPermissions' });
      await a.until(() => starts(a).length >= 2, 8000, 'the mode restart');
      a.send({ type: 'chat-input', text: 'a bulk reply', msgId: 'b1' });
      await a.until(() => a.find('prompt_end'), 15000, 'the bulk turn');
      // the fact waited for is the timer's WHOLE REWRITE (the ring, trimmed): since B-54e3 each record is appended before it is said, so between two rewrites the file holds the turn's end while its head still stands and is longer than the ring
      const cut = await a.until(() => { try { const b = fs.readFileSync(path.join(dir, 's.buf'), 'utf8'); return b.length > 700000 && b.length <= 900000 && b.includes('"kind":"prompt_end"') ? b : null; } catch { return null; } }, 6000, 'the persisted journal').catch(() => '');
      ck('⑮ the ring cut the journal\'s HEAD: the persisted journal (800 to 900 KB) has no `session` record and no `config` record — the mode + its values went with them',
        cut.length > 700000 && cut.length <= 900000 && !cut.includes('"kind":"session"') && !cut.includes('"kind":"config"') && a.find('session')?.modeValues?.join() === FOUR, { len: cut.length, session: cut.includes('"kind":"session"') });
      const side = await a.until(() => { try { const m = JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8')); return m.modes?.currentModeId === 'bypassPermissions' ? m : null; } catch { return null; } }, 3000, 'the sidecar').catch(() => null);
      ck('⑮ …the SIDECAR keeps the mode outside the ring: agentMode + meta.modes {availableModes: the four, currentModeId} (was modes: null)',
        !!side && side.agentMode === 'bypassPermissions' && side.modes.availableModes.map((m) => m.id).join() === FOUR, side && { agentMode: side.agentMode, modes: side.modes });
      const st = statusOf(AcpSessionMessages, dir);
      ck('⑮ …chatStatus over the cut journal + that sidecar (the attach / a reload): the mode AND the four (the chip opens them)', st?.permissionMode === 'bypassPermissions' && st.permissionModes.join() === FOUR, st && { mode: st.permissionMode, modes: st.permissionModes });
      // RED (the base reader: the list from configOptions only — agy's sidecar has none) over the SAME files
      const amm = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
      const NEW = '    permissionModes: st.permissionModes?.length ? st.permissionModes : sidecarModes(meta),\n';
      const OLD = "    permissionModes: st.permissionModes?.length ? st.permissionModes : asArray(meta?.configOptions).filter((o) => o && (o.category === 'mode' || o.id === 'mode')).flatMap((o) => flattenSelect(o).map((v) => String(v.value))),\n";
      const base = amm.split(NEW).length === 2 ? mutantCopies('agy-harness-ring', REPO).load('src/acp-message-manager.js', editAnchor(amm, NEW, OLD, "src/acp-message-manager.js"), 'base-list') : null;
      const bst = base ? statusOf(base.AcpSessionMessages, dir) : null;
      const WID = "    const wid = this._sessionId || this._session?._webuiId || null;\n";
      if (amm.split(WID).length === 2) baseReader = mutantCopies('agy-harness-wid', REPO).load('src/acp-message-manager.js', editAnchor(amm, WID, '    const wid = this._sessionId || null;\n', "src/acp-message-manager.js"), 'base-wid').AcpSessionMessages;
      ck('⑮ RED copy (the base reader): the label survives (meta.agentMode) but the list is EMPTY — the chip opened nothing', !!bst && bst.permissionMode === 'bypassPermissions' && bst.permissionModes.length === 0, bst && { mode: bst.permissionMode, modes: bst.permissionModes });
    } finally { await ended(a); }
    // the hub's teardown (src/server/session-stdout.js cleanupOnExit) deletes the session's journal + sidecar: a Resume is a NEW session
    const gone = () => { for (const f of ['s.json', 's.buf']) fs.rmSync(path.join(dir, f), { force: true }); };
    gone();
    const factFile = path.join(dir, 'agy-conversation-modes', `${cid}.json`);
    let fact = null; try { fact = JSON.parse(fs.readFileSync(factFile, 'utf8')); } catch { }
    ck('⑯ the durable fact outlives the session: <buffers>/agy-conversation-modes/<conversation>.json {mode} (0600, its dir 0700)',
      fact?.mode === 'bypassPermissions' && (fs.statSync(factFile).mode & 0o777) === 0o600 && (fs.statSync(path.dirname(factFile)).mode & 0o777) === 0o700, fact);
    const factText = fs.readFileSync(factFile, 'utf8');
    const resume = async (wrapper, at, env = {}) => {
      const b = startWrapper({ wrapper, dir: at, env: { AGY_WEBUI_RESUME_ID: cid, ...env } });
      try {
        await b.until(() => b.find('session'), 8000, 'session');
        const argv = await b.until(() => starts(b)[0], 8000, 'agy start');
        b.send({ type: 'chat-input', text: 'after the resume', msgId: 'r1' });
        await b.until(() => b.find('prompt_end'), 8000, 'the resumed turn');
        await b.until(() => { try { return JSON.parse(fs.readFileSync(path.join(at, 's.json'), 'utf8')).sessionId === cid && fs.readFileSync(path.join(at, 's.buf'), 'utf8').includes('"kind":"prompt_end"'); } catch { return false; } }, 4000, 'its sidecar + journal (persisted on their timers)').catch(() => null);
        // the Resume's own status road: the client's GET /api/session-messages?withStatus=1 → transcript-service.status(),
        // by CONVERSATION id, over the live session — whose hub journal may not hold the wrapper's boot records yet
        const route = async (Cls, TS = { createTranscriptService }) => TS.createTranscriptService({ activeSessions: new Map([['s', { backend: 'antigravity', backendSessionId: cid, buffer: '', _webuiId: 's' }]]), createSessionMessages: (sess, sid) => new Cls(sess, sid, { buffersDir: at }) })
          .status({ backend: 'antigravity', sessionId: cid, cwd: at }).then((x) => x.chatStatus).catch((e) => ({ err: e.message }));
        return { argv, text: b.text(), st: statusOf(AcpSessionMessages, at), said: b.find('notice', (r) => r.noticeKind === 'mode-resumed')?.text || null, routeSt: await route(AgyReader), routeBase: baseReader && baseRoad ? await route(baseReader, baseRoad) : undefined, routeRoad: baseReader ? await route(baseReader) : undefined, hub: await hubOf(b.records), hubBase: baseEvents ? await hubOf(b.records, baseEvents) : undefined, hubFirst: await hubOf(b.records.slice(0, 1)), hubNoStrip: noStrip ? await hubOf(b.records.slice(0, 1), noStrip) : undefined, first: b.records[0]?.kind };
      } finally { await ended(b); }
    };
    const r = await resume(WRAPPER, dir);
    gone();
    ck('⑯ a RESUME with no stated mode runs in the conversation\'s OWN mode: agy started with --dangerously-skip-permissions on --conversation <it>, the reply under always-proceed',
      r.argv.includes('--dangerously-skip-permissions') && r.argv[r.argv.indexOf('--conversation') + 1] === cid && /always-proceed\): after the resume/.test(r.text), { argv: r.argv, text: r.text.slice(-80) });
    ck('⑯ …and the Resume\'s OWN status road says it: transcript-service.status() by conversation id, over the live session with an EMPTY hub journal ⇒ the sidecar (by the session\'s _webuiId): bypassPermissions + the four',
      r.routeSt?.permissionMode === 'bypassPermissions' && (r.routeSt.permissionModes || []).join() === FOUR, r.routeSt);
    ck('⑯ RED copy (the base reader on the base road: the sidecar by neither the session\'s _webuiId nor the caller\'s id — the road passed none before B-952b): null — the resumed chip said «default»', !!baseReader && !!baseRoad && r.routeBase === null, r.routeBase);
    ck('⑯ …and the ROAD alone (B-952b: readerFor hands the live session\'s reader its id): the base reader finds the sidecar by that id — bypassPermissions', !!baseReader && r.routeRoad?.permissionMode === 'bypassPermissions', r.routeRoad);
    ck('⑯ …and the HUB is told: acp-events over the resumed wrapper\'s stdout sets session._permissionMode, writes it to session-meta and tells the windows (permission-mode-ack {ok, bypassPermissions}) — the creator\'s chip, which no init card reaches',
      r.hub?.mode === 'bypassPermissions' && JSON.stringify(r.hub.acks) === JSON.stringify([[true, 'bypassPermissions']]) && r.hub.meta === 'bypassPermissions', r.hub);
    ck('⑯ RED copy (the base consumer: the record\'s mode is never read): no ack, the hub\'s mode stays null — the resumed window\'s chip said «default»', !!baseEvents && r.hubBase?.mode === null && r.hubBase.acks.length === 0, r.hubBase);
    ck('⑯ RED copy (dtach\'s clear preamble left on the line, the base reader): the FIRST record — a Resume\'s `session` record, the one carrying the mode — fails to parse, so the hub never hears the mode from it, where the product does (that record ALONE is handed: since B-2063 a later `config` record says the mode again; heavy-measured: «\\e[H\\e[J{"ts"…"kind":"session"…})', !!noStrip && r.first === 'session' && r.hubFirst?.mode === 'bypassPermissions' && r.hubNoStrip?.mode === null && r.hubNoStrip.acks.length === 0, { first: r.first, product: r.hubFirst, hub: r.hubNoStrip });
    ck('⑯ …its status says so (chatStatus → bypassPermissions + the four), and ONE line says why', r.st?.permissionMode === 'bypassPermissions' && r.st.permissionModes.join() === FOUR && /own mode: bypassPermissions \(no mode was asked/.test(r.said || ''), { st: r.st && [r.st.permissionMode, r.st.permissionModes], said: r.said });
    // RED copy (the base boot: AGY_WEBUI_MODE alone), in a copy of the buffers dir holding the same fact
    const redDir = fs.mkdtempSync(path.join(ROOT, 'w-'));
    fs.mkdirSync(path.join(redDir, 'agy-conversation-modes'), { recursive: true });
    fs.writeFileSync(path.join(redDir, 'agy-conversation-modes', `${cid}.json`), factText);
    const noAdopt = mutant('no-own-mode', '  const own = resumeId && !state.mode ? conversationMode(resumeId) : null;\n', '  const own = null;\n');
    const red = noAdopt ? await resume(noAdopt, redDir) : null;
    ck('⑯ RED copy (the base: the Resume reads AGY_WEBUI_MODE only): agy starts WITHOUT the bypass, the reply under request-review, the status «default» (mode \'\')',
      !!red && !red.argv.includes('--dangerously-skip-permissions') && /request-review\): after the resume/.test(red.text) && !(red.st?.permissionMode), red && { argv: red.argv, text: red.text.slice(-60), st: red.st && red.st.permissionMode }); // null status / '' ⇒ the chip's «default»
    const p = await resume(WRAPPER, dir, { AGY_WEBUI_MODE: 'plan' });
    let after = null; try { after = JSON.parse(fs.readFileSync(factFile, 'utf8')); } catch { }
    ck('⑯ a STATED mode wins (AGY_WEBUI_MODE=plan ⇒ --mode plan, no line) and is the conversation\'s from then on', p.argv.includes('--mode') && p.argv[p.argv.indexOf('--mode') + 1] === 'plan' && !p.argv.includes('--dangerously-skip-permissions') && !p.said && after?.mode === 'plan', { argv: p.argv, said: p.said, after });
    ck('⑯ the fact file takes only a conversation id (no path): the wrapper builds <dir>/<id>.json from [\\w-] alone', src.includes("const convModeFile = (id) => (typeof id === 'string' && /^[\\w-]{1,128}$/.test(id) ? path.join(CONV_MODES_DIR, id + '.json') : null);"));
  };

  // ⑰ «required» is no tool (bug 3): a user turn that left a tool step uncompleted, jetski's line ⇒ the card + the retry
  const required = async (wrapper) => {
    const w = startWrapper({ wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'quiet skipped', msgId: 'j1' });
      const card = await w.until(() => w.find('permission_request'), 8000, 'the card');
      w.send({ type: 'permission-response', sessionId: 's', requestId: card.requestId, approved: true, optionId: 'retry' });
      const retry = await w.until(() => agyLines(w).find((c) => /^The user allowed /.test(c)), 8000, 'the retry line');
      return { title: card.toolCall.title, tool: card.toolCall.rawInput.tool, notice: card.toolCall.rawInput.notice, retry };
    } finally { await ended(w); }
  };
  const OLD_TOOL = "  const m = /required the [“\"'`]([\\w.:-]+)[”\"'`] permission/i.exec(line) || /\\b([a-z][a-z0-9]*(?:_[a-z0-9]+)+)\\b/.exec(line) || /\\b(?:tool|command)\\s+(?!required\\b)[“\"'`]?([\\w.:-]+)/i.exec(line);\n";
  const baseTool = mutant('tool-required', OLD_TOOL, "  const m = /\\b([a-z][a-z0-9]*(?:_[a-z0-9]+)+)\\b/.exec(line) || /\\b(?:tool|command)\\s+[“\"'`]?([\\w.:-]+)/i.exec(line);\n");

  // ⑱ no false card (bug 4): the stop-check nudge turn — one tool step, completed, no text — and jetski's line after it
  const nudge = async (wrapper, reason, env = {}) => {
    const tok = `vsst_${crypto.randomUUID().slice(0, 8)}`;
    if (reason) reasons.set(tok, reason);
    const w = startWrapper({ wrapper, env: { VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: tok, ...env } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: reason ? 'hello' : 'quiet skipped', msgId: 'n1' });
      await w.until(() => wlog(w).includes('[stderr] jetski: no output produced'), 8000, 'jetski\'s line');
      // B-e818 (the batcher: «:416 still sleeps 200 ms»): the wrapper DECIDES in the same call as the jetski line — a card record
      // (stdout, it lands after the log line) or «no soft-deny card: …» (the log) — wait on that decision, never a 200 ms sleep
      await w.until(() => w.all('permission_request').length > 0 || /no soft-deny card: /.test(wlog(w)), 8000, 'the card or its «no soft-deny card» line');
      return { cards: w.all('permission_request').map((r) => r.toolCall.title), nudged: agyLines(w).some((c) => /^<vibespace-reminder>/.test(c)), why: (/no soft-deny card: ([^\n]*)/.exec(wlog(w)) || [])[1] || null };
    } finally { await ended(w); }
  };
  const GUARD = "  if (nothing) { log(`no soft-deny card: ${nothing}`); return; }\n";
  const noGuard = mutant('nudge-card', GUARD, '');

  // ⑲ a stopped process is never an error (bug 5): agy prints result ERROR «interrupted» when the restart's SIGTERM lands
  const stopped = async (wrapper, how) => {
    const w = startWrapper({ wrapper, env: { AGY_STUB_SLOW_MS: '1500', AGY_STUB_SIGTERM_RESULT: '1' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      if (how === 'stray') {
        w.send({ type: 'chat-input', text: 'a stray one', msgId: 's1' });
        await w.until(() => w.find('prompt_end'), 8000, 'the turn');
        await w.until(() => w.find('notice', (r) => r.noticeKind === 'agent-error'), 3000, 'the stray result').catch(() => null);
        return { errors: w.all('notice', (r) => r.noticeKind === 'agent-error').map((r) => r.text), ends: w.all('prompt_end').map((r) => r.stopReason) };
      }
      w.send({ type: 'chat-input', text: 'a slow one', msgId: 's1' });
      await w.until(() => w.find('prompt_start'), 5000, 'start');
      if (how === 'steer') {
        w.send({ type: 'chat-input', text: 'steered next', msgId: 's2' });
        const q = await w.until(() => w.all('queue_changed').find((r) => r.items.length === 1), 5000, 'queued');
        w.send({ type: 'queue-op', op: 'steer', id: q.items[0].id });
        await w.until(() => w.all('prompt_end').length === 2, 10000, 'the steered turn');
      } else {
        w.send({ type: 'interrupt' });
        await w.until(() => starts(w).length >= 2, 8000, 'the restart');
      }
      // the old agy prints its «interrupted» (the stub's SIGTERM line) on its way out: wait for the wrapper to have judged it
      await w.until(() => wlog(w).includes("the stopped agy's result ignored") || w.find('notice', (r) => r.noticeKind === 'agent-error'), 4000, 'the old agy\'s result').catch(() => null);
      await sleep(150);
      return { errors: w.all('notice', (r) => r.noticeKind === 'agent-error').map((r) => r.text), ends: w.all('prompt_end').map((r) => r.stopReason), ignored: /the stopped agy's result ignored \(it was asked to stop\): ERROR — interrupted/.test(wlog(w)) };
    } finally { await ended(w); }
  };
  const STOP_GUARD = "    if (stoppedChild(from)) {   // a process asked to stop: its turn already ended by the Stop — its usage still filed as before, nothing closed\n      if (from) turnOpenOn.delete(from);\n      if (r.usage && typeof r.usage === 'object') { meta.usage = { ...r.usage, at: Date.now() }; scheduleMeta(); noteTurnUsage(r); }\n      log(`the stopped agy's result ignored (it was asked to stop): ${clip(r.status || '', 40)}${r.error ? ' — ' + clip(r.error, 200) : ''}`); return;\n    }\n";   // W2: the stopped process's branch, five lines (W2's follow: its turn-closed mark first) (its usage filed, then ignored)
  const noStop = mutant('stopped-child', STOP_GUARD, '');

  const [, t, tb, n1, n2, n3, nr, s1, s2, s3, sr] = await Promise.all([
    ring().catch((e) => ck('⑮/⑯ ran', false, e.message)),
    required(WRAPPER).catch((e) => ({ err: e.message })), baseTool ? required(baseTool).catch((e) => ({ err: e.message })) : null,
    nudge(WRAPPER, 'Before you stop, run vibespace-status done quietly — quiet please'), nudge(WRAPPER, 'quiet skipped please'),
    nudge(WRAPPER, null, { AGY_WEBUI_MODE: 'bypassPermissions' }), noGuard ? nudge(noGuard, 'Before you stop, run vibespace-status done quietly — quiet please') : null,
    stopped(WRAPPER, 'steer').catch((e) => ({ err: e.message })), stopped(WRAPPER, 'stop').catch((e) => ({ err: e.message })), stopped(WRAPPER, 'stray').catch((e) => ({ err: e.message })),
    noStop ? stopped(noStop, 'stop').catch((e) => ({ err: e.message })) : null,
  ].map((p) => Promise.resolve(p).catch((e) => ({ err: e && e.message }))));
  srv.close();
  ck('⑰ jetski\'s «a tool required the "command" permission…» names the tool `command` — the card «agy skipped command: it needs approval», its words kept', t?.title === 'agy skipped command: it needs approval' && t.tool === 'command' && /^jetski: no output produced/.test(t.notice || ''), t);
  ck('⑰ …and Allow once retries naming it: «The user allowed command, which you skipped…»', /^The user allowed command, which you skipped because it needed approval/.test(t?.retry || ''), t?.retry);
  ck('⑰ RED copy (the base regexes): the VERB is the tool — «agy skipped required», «The user allowed required…»', !!baseTool && tb?.title === 'agy skipped required: it needs approval' && /^The user allowed required, /.test(tb.retry || ''), tb);
  ck('⑱ the stop-check NUDGE turn (one tool step, completed, no text): jetski\'s line raises NO card — the log says why', n1 && n1.nudged && n1.cards.length === 0 && /stop-check nudge turn completed its 1 tool step/.test(n1.why || ''), n1);
  ck('⑱ CONTROL — a nudge turn whose tool step never completed (a real skip, not bypass): the card still comes', n2 && n2.nudged && n2.cards.length === 1 && n2.cards[0] === 'agy skipped command: it needs approval', n2);
  ck('⑱ under bypass (every tool approved) jetski\'s line raises no card, even with a step left open', n3 && n3.cards.length === 0 && /every tool is approved/.test(n3.why || ''), n3);
  ck('⑱ RED copy (the guard cut): the completed nudge turn raises «agy skipped command» — the false card the owner saw', !!noGuard && nr?.nudged && nr.cards.length === 1, nr);
  ck('⑲ STEER: the old agy\'s result ERROR «interrupted» (its SIGTERM) raises NO error line, and the steered turn ends normally', s1 && !s1.err && s1.errors.length === 0 && s1.ignored && s1.ends.join() === 'cancelled,end_turn', s1);
  ck('⑲ STOP: the same — no «Antigravity: interrupted» after Stop (the log names the ignored result)', s2 && !s2.err && s2.errors.length === 0 && s2.ignored && s2.ends.join() === 'cancelled', s2);
  ck('⑲ CONTROL — an «interrupted» from the CURRENT process (no restart, idle) is still said: «Antigravity: interrupted» (W2: «… (a result that closed no turn)»)', s3 && s3.errors.length === 1 && s3.errors[0] === 'Antigravity: interrupted (a result that closed no turn)' && s3.ends.join() === 'end_turn', s3);   // W2: an unmatched result's notice says so
  ck('⑲ RED copy (the guard cut): Stop leaves the stale «Antigravity: interrupted» error line', !!noStop && sr && sr.errors.some((x) => x.startsWith('Antigravity: interrupted')), sr);
  return R;
})();

console.log('— ② one chat turn through the REAL wrapper against the fake agy');
let firstCid = null;
{
  const w = startWrapper({ env: { AGY_WEBUI_MODEL: 'gemini-4-argon-high' } });
  try {
    const ses = await w.until(() => w.find('session'), 8000, 'session');
    firstCid = ses.sessionId;
    ok('agy\'s init names the conversation → the `session` record (how new), the id the resume uses', gateOf(/^[0-9a-f-]{36}$/.test(ses.sessionId)) && ses.how === 'new' && ses.agentInfo?.name === 'agy', ses);
    const v = await w.until(() => w.find('agent_version'), 5000, 'version');
    ok('THE VERSION LAW: every spawn records the agy version it ran (`agy --version`)', v.version === FX.version, v);
    const st0 = await w.until(() => w.stub().find((x) => x.argv && x.argv.includes('--input-format')), 5000, 'stream start');
    ok('agy was started in its stream mode with the session\'s flags, --print-timeout 0 pinned (the binary: "0 waits until the turn completes"; its docs page: 5 m)',
      JSON.stringify(st0.argv) === JSON.stringify(['--input-format', 'stream-json', '--output-format', 'stream-json', '--print-timeout', '0', '--model', 'gemini-4-argon-high']) && verdictOf(/0 waits until the turn completes/.test(FX.help.flags['--print-timeout'])), st0.argv);
    w.send({ type: 'chat-input', text: 'hello', msgId: 'u1' });
    const end = await w.until(() => w.find('prompt_end'), 8000, 'prompt_end');
    ok('one turn: the user line on agy\'s stdin, the reply\'s deltas as text, its `result` ends the turn (end_turn)', end.stopReason === 'end_turn' && w.text() === 'Antigravity (gemini-4-argon-high, request-review): hello' && verdictOf(w.stub().some((x) => x.stdin && JSON.parse(x.stdin).message.content === 'hello')), w.text());
    w.send({ type: 'chat-input', text: 'run the tool', msgId: 'u2' });
    await w.until(() => w.all('prompt_end').length === 2, 8000, 'second turn');
    const tc = w.find('update', (r) => r.update?.sessionUpdate === 'tool_call'), tu = w.find('update', (r) => r.update?.sessionUpdate === 'tool_call_update');
    ok('a tool step = a tool card: tool_call (run_command, execute, its parameters) then tool_call_update completed with the output', gateOf(tc) && tc.update.title === 'run_command' && tc.update.kind === 'execute' && tc.update.rawInput.CommandLine === 'echo hello_headless_demo' && gateOf(tu) && tu.update.status === 'completed' && verdictOf(/hello_headless_demo/.test(tu.update.content[0].content.text)), [tc, tu]);
    const mm = new AcpMessageManager('agy');
    for (const r of w.records) { try { mm.processLive(r); } catch { } }
    const msgs = mm.tail(mm.total);
    ok('the ACP normalizer renders the journal: the user bubble, the assistant reply and the tool card', gateOf(msgs.some((m) => m.role === 'user')) && gateOf(msgs.some((m) => m.role === 'assistant' && /Antigravity \(/.test(JSON.stringify(m)))) && verdictOf(msgs.some((m) => /run_command|hello_headless_demo/.test(JSON.stringify(m)))), msgs.map((m) => m.role + ':' + (m.type || '')).join(' '));
  } finally { await w.stop(); }
}

console.log('— ③ THE SLASH REFUSAL (agy would end the stream, exit 2)');
{
  const w = startWrapper();
  try {
    await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: '/usage', msgId: 's1' });
    const n = await w.until(() => w.find('notice', (r) => r.noticeKind === 'slash-refused'), 5000, 'refusal');
    ok('a chat line that IS one of agy\'s own commands (/usage) is refused by the wrapper, by name', verdictOf(/\/usage was not sent/.test(n.text)), n.text);
    w.send({ type: 'chat-input', text: 'still here', msgId: 's2' });
    await w.until(() => w.find('prompt_end'), 8000, 'the next turn');
    ok('…it never reached agy, and the conversation lives on (the next turn answers)', !w.stub().some((x) => x.stdin && /"\/usage"/.test(x.stdin)) && w.exited === null && verdictOf(/still here/.test(w.text())));
    // B-2063: the two the vendor's changelog names in print mode since 1.4.3 (antigravity-changes-1.6.1.json), and a path that only starts like one
    w.send({ type: 'chat-input', text: '/settings', msgId: 's3' });
    w.send({ type: 'chat-input', text: '/plugin list', msgId: 's4' });
    w.send({ type: 'chat-input', text: '/settings.json is attached', msgId: 's5' });
    await w.until(() => w.all('prompt_end').length === 2, 8000, 'the turn after the two');
    const named = w.all('notice', (r) => r.noticeKind === 'slash-refused').map((r) => r.text.split(' was not sent')[0]), readBy = w.stub().filter((x) => x.stdin).map((x) => JSON.parse(x.stdin).message.content);
    ok('B-2063: /settings and «/plugin list» are refused by name and never read by agy; «/settings.json is attached» is a turn, and the conversation lives on', JSON.stringify(named) === JSON.stringify(['/usage', '/settings', '/plugin']) && JSON.stringify(readBy) === JSON.stringify(['still here', '/settings.json is attached']) && w.exited === null, { named, readBy });
  } finally { await w.stop(); }
  // RED control: the same wrapper with the refusal removed lets the line through — agy ends the session (exit 2)
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const cut = "      if (slashRefused(n.text)) return;\n";
  const mutated = path.join(MUTBIN, 'agy-wrapper-noslash.js');
  fs.writeFileSync(mutated, editAnchor(src, cut, '', "data/bin/agy-wrapper.js"));
  const m = startWrapper({ wrapper: mutated });
  try {
    await m.until(() => m.find('session'), 8000, 'session');
    m.send({ type: 'chat-input', text: '/usage', msgId: 's1' });
    await m.until(() => m.exited, 8000, 'exit');
    ok('RED control: a wrapper copy WITHOUT the refusal forwards it — agy ends the conversation (exit 2), said as such', gateOf(src.includes(cut)) && gateOf(m.find('notice', (r) => r.noticeKind === 'agent-exited' && /exit 2/.test(r.text))) && m.exited.code === 2, m.records.filter((r) => r.kind === 'notice').map((r) => r.text));
  } finally { await m.stop(); }
  // RED control (B-2063): a wrapper copy over the release's eleven words sends /settings on — the stand-in ends the stream, exit 2
  const MODULE = 'src/harnesses/antigravity-slash.js', modSrc = fs.readFileSync(path.join(REPO, MODULE), 'utf8');
  const eleven = path.join(ROOT, 'antigravity-slash-eleven.js'), released = path.join(MUTBIN, 'agy-wrapper-eleven.js');
  fs.writeFileSync(eleven, editAnchor(modSrc, ",\n  '/settings', '/plugin']);", ']);', MODULE));
  fs.writeFileSync(released, editAnchor(src, "require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'antigravity-slash.js'))", `require(${JSON.stringify(eleven)})`, "data/bin/agy-wrapper.js"));
  const e = startWrapper({ wrapper: released });
  try {
    await e.until(() => e.find('session'), 8000, 'session');
    e.send({ type: 'chat-input', text: '/settings', msgId: 's1' });
    await e.until(() => e.exited, 8000, 'exit');
    ok('RED control (B-2063: the release\'s eleven words): /settings is no command there, it reaches agy and the conversation ends (exit 2)', !e.find('notice', (r) => r.noticeKind === 'slash-refused') && gateOf(e.find('notice', (r) => r.noticeKind === 'agent-exited' && /exit 2/.test(r.text))) && e.exited.code === 2, e.records.filter((r) => r.kind === 'notice').map((r) => r.text));
  } finally { await e.stop(); }
  // B-2063 (its review round; the release had it for its eleven words too): THE OTHER DOOR — a queued message REWRITTEN into a command.
  // The first turn is held by a file this leg writes only once the rewrite is answered: the order is the leg's, never a window
  const rewrite = async (wrapper) => {
    const hold = path.join(ROOT, `rewrite-${path.basename(wrapper, '.js')}`), q = startWrapper({ wrapper, env: { AGY_STUB_SLOW_GATE: hold } });
    try {
      await q.until(() => q.find('session'), 8000, 'session');
      q.send({ type: 'chat-input', text: 'a slow one', msgId: 'e0' });
      await q.until(() => q.find('prompt_start'), 5000, 'start');
      q.send({ type: 'chat-input', text: 'the queued words', msgId: 'e1' });
      const one = await q.until(() => q.all('queue_changed').find((r) => r.items.length === 1), 5000, 'queued');
      q.send({ type: 'queue-op', op: 'edit', id: one.items[0].id, text: '/model x' });
      const said = await q.until(() => q.find('queue_op_result', (r) => r.op === 'edit'), 5000, 'the rewrite\'s answer');
      fs.writeFileSync(hold, '');
      await q.until(() => q.exited || (!said.ok && q.all('prompt_end').length === 2), 8000, 'both turns, or the end');
      return { ok: said.ok, reason: said.reason || null, detail: said.detail || '', msgId: said.msg_id, readBy: q.stub().filter((x) => x.stdin).map((x) => JSON.parse(x.stdin).message.content), exit: q.exited ? q.exited.code : null };
    } finally { await q.stop(); }
  };
  const kept = await rewrite(WRAPPER);
  ok('B-2063: a queued message rewritten into a command (/model x) is refused by name, and the message runs as it was queued: agy never reads the command, the conversation lives on', kept.ok === false && kept.reason === 'slash-refused' && /^\/model is a command Antigravity answers itself/.test(kept.detail) && AcpMessageManager.queueOpFailureText({ op: 'edit', reason: kept.reason, detail: kept.detail }).startsWith('Could not edit the queued message: /model is a command Antigravity answers itself') && kept.msgId === 'e1' && JSON.stringify(kept.readBy) === JSON.stringify(['a slow one', 'the queued words']) && kept.exit === null, kept);
  const oneDoor = path.join(MUTBIN, 'agy-wrapper-onedoor.js');
  fs.writeFileSync(oneDoor, editAnchor(src, '    if (word) { record(', '    if (false) { record(', "data/bin/agy-wrapper.js"));
  const lost = await rewrite(oneDoor);
  ok('RED control (the release: only the typed line is asked): the rewrite is taken, agy reads /model x and the conversation ends (exit 2)', lost.ok === true && JSON.stringify(lost.readBy) === JSON.stringify(['a slow one', '/model x']) && lost.exit === 2, lost);
}

console.log('— ④ THE SOFT-DENY CARD 「agy skipped <tool>」 + Allow and retry (agy skips a tool that needs approval and carries on)');
const streamStarts = (w) => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).map((x) => x.argv);
const wlogOf = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };   // r11399: the wrapper's own log (a line it READ is there first)
/** r11399: a LATER answer of the wrapper's own — a permission-response for a card it never drew is refused «stale», written after
 *  anything a line read before it made: an absence read after it is a fact, never a record still on its way */
const laterAnswer = async (w, tag) => { const late = () => w.all('notice', (r) => r.noticeKind === 'stale').length, n = late(); w.send({ type: 'permission-response', sessionId: 's', requestId: `probe-${tag}`, approved: false, optionId: 'skip' }); return w.until(() => late() > n, 5000, `a later answer of its own (${tag})`); };
{
  const w = startWrapper();
  try {
    const ses = await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: 'please deny this', msgId: 'd1' });
    await w.until(() => w.find('prompt_end'), 8000, 'turn');
    // r11399 (THE LAW: A LEG WAITS FOR THE FACT IT READS): the card is born from agy's STDERR, the turn's end from its STDOUT — two
    // pipes, no order between them (the release's hosted first try: the end came first, the card was read as nothing)
    const card = await w.until(() => w.find('permission_request'), 8000, 'the soft-deny card itself (agy\'s stderr; the turn\'s end on its stdout can come first)');
    ok('agy\'s stderr soft-deny line becomes the harness-neutral permission card naming the tool, its words kept, the retry\'s reach said',
      gateOf(card) && gateOf(/^agy-deny-/.test(card.requestId)) && card.toolCall.title === 'agy skipped run_command: it needs approval' && card.toolCall.kind === 'execute'
      && gateOf(/requires approval/.test(card.toolCall.rawInput.notice)) && gateOf(/EVERY tool approved for one turn/.test(card.toolCall.rawInput.allowOnce)) && !card.toolCall.rawInput.allowRule
      && JSON.stringify(card.options) === JSON.stringify([{ optionId: 'retry', name: 'Allow once and retry', kind: 'allow_once' }, { optionId: 'skip', name: 'Keep skipped', kind: 'reject_once' }]), card);
    ok('…and the turn still ended normally (the run continues, as agy documents)', w.find('prompt_end').stopReason === 'end_turn');
    const mm = new AcpMessageManager('agy');
    for (const r of w.records) { try { mm.processLive(r); } catch { } }
    const pc = mm.tail(mm.total).find((m) => m.permission && m.permission.requestId === card.requestId);
    ok('the ACP normalizer draws it as an approval card with the two buttons (no new client); on the machine login no rule door (its settings are the person\'s own file)', gateOf(pc) && pc.permission.kind === 'approval' && pc.permission.toolName === 'Bash' && pc.permission.options.map((o) => o.name).join('|') === 'Allow once and retry|Keep skipped' && pc.permission.input.tool === 'run_command', pc && pc.permission);
    const before = streamStarts(w).length;
    w.send({ type: 'permission-response', sessionId: 's', requestId: card.requestId, approved: true, optionId: 'retry' });
    await w.until(() => w.all('prompt_end').length === 2, 8000, 'the retry turn');
    await w.until(() => streamStarts(w).length >= before + 2, 8000, 'the restore restart');
    const starts = streamStarts(w), retryStart = starts[before], restoreStart = starts[before + 1];
    ok('Allow and retry: answered on the card (allow_once), agy restarted on the SAME conversation with --dangerously-skip-permissions for the retry',
      gateOf(w.find('permission_resolved', (r) => r.requestId === card.requestId && r.optionKind === 'allow_once')) && gateOf(retryStart.includes('--dangerously-skip-permissions')) && retryStart[retryStart.indexOf('--conversation') + 1] === ses.sessionId, retryStart);
    ok('…the retry line names the tool and that turn ran under always-proceed (the bypass)', gateOf(w.stub().some((x) => x.stdin && /allowed run_command/.test(x.stdin))) && verdictOf(/always-proceed\): The user allowed run_command/.test(w.text())), w.text());
    ok('…ONE turn only: right after it agy is back on the conversation\'s mode (restarted without the bypass)', !restoreStart.includes('--dangerously-skip-permissions') && restoreStart[restoreStart.indexOf('--conversation') + 1] === ses.sessionId, restoreStart);
    w.send({ type: 'chat-input', text: 'and now', msgId: 'd2' }); // during the restore restart it queues (a restart drains the queue)
    await w.until(() => w.all('prompt_end').length === 3, 8000, 'the next turn');
    ok('…the next user turn runs under request-review again', verdictOf(/request-review\): and now/.test(w.text())), w.text());
    w.send({ type: 'chat-input', text: 'deny again', msgId: 'd3' });
    await w.until(() => w.all('permission_request').length === 2, 8000, 'second card');
    await w.until(() => w.all('prompt_end').length === 4, 8000, 'the third turn\'s own end (agy\'s stdout; its card on stderr can come first — r11399)');
    const c2 = w.all('permission_request')[1], n0 = streamStarts(w).length;
    w.send({ type: 'permission-response', sessionId: 's', requestId: c2.requestId, approved: false, optionId: 'skip' });
    await w.until(() => w.find('permission_resolved', (r) => r.requestId === c2.requestId), 5000, 'skip');
    await sleep(150);
    ok('Keep skipped: answered (reject_once), nothing restarts, nothing is sent', w.find('permission_resolved', (r) => r.requestId === c2.requestId).optionKind === 'reject_once' && streamStarts(w).length === n0 && w.all('prompt_end').length === 4);
    w.send({ type: 'permission-response', sessionId: 's', requestId: c2.requestId, approved: true, optionId: 'retry' });
    const st = await w.until(() => w.find('notice', (r) => r.noticeKind === 'stale'), 5000, 'stale');
    ok('a second answer to the same card is refused by name (stale) — no restart', gateOf(/^Not sent: this question is over\./.test(st.text)) && !!st.says && st.says.code === 'acp-ask-late' && streamStarts(w).length === n0);
  } finally { await w.stop(); }
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const line = "  if (SOFT_DENY_RE.test(line)) {";   // B-bba6: the line's head (its body now also words a skip said as agy ends)
  const mutated = path.join(MUTBIN, 'agy-wrapper-nodeny.js');
  fs.writeFileSync(mutated, editAnchor(src, line, '  if (false && SOFT_DENY_RE.test(line)) {', "data/bin/agy-wrapper.js"));
  const m = startWrapper({ wrapper: mutated });
  try {
    await m.until(() => m.find('session'), 8000, 'session');
    m.send({ type: 'chat-input', text: 'please deny this', msgId: 'd1' });
    await m.until(() => m.find('prompt_end'), 8000, 'turn');
    // r11399: SILENT is read only once the copy READ the line (its own log) and answered a later message of its own — a card still
    // on its way (stderr after the turn's end) could otherwise pass for silence
    await m.until(() => /\[stderr\] Tool run_command\(rm -rf build\) requires approval/.test(wlogOf(m)), 8000, 'the copy read the soft-deny line');
    await laterAnswer(m, 'nodeny');
    ok('RED control: a copy whose stderr reader drops the line leaves the skip SILENT — no card, no notice (the legs above can go red)', gateOf(src.includes(line)) && !m.find('permission_request') && !m.find('notice', (r) => /approval/.test(r.text || '')));
  } finally { await m.stop(); }
  // r11399's RED, by a fact (no sleep): the stand-in HOLDS its soft-deny line until the suite has seen the turn's end ($AGY_STUB_DENY_GATE)
  // — the order the release's hosted first try met. The release's read (the card read at the turn's end) finds nothing there; the
  // cure's read (the card waited for itself) finds it once the line comes
  {
    const gate = path.join(ROOT, `r11399-deny-gate-${process.pid}`);
    const g = startWrapper({ env: { AGY_STUB_DENY_GATE: gate } });
    try {
      await g.until(() => g.find('session'), 8000, 'session');
      g.send({ type: 'chat-input', text: 'please deny this', msgId: 'g1' });
      await g.until(() => g.find('prompt_end'), 8000, 'turn');
      const atEnd = g.find('permission_request') || null, readAtEnd = /requires approval/.test(wlogOf(g));   // the release's read, at the turn's end
      fs.writeFileSync(gate, '');   // now the stand-in writes its line
      const card = await g.until(() => g.find('permission_request'), 8000, 'the card after the turn\'s end').catch(() => null);   // the cure's read
      ok(`RED (r11399): the stand-in held its soft-deny line past the turn's end — the release's read at the turn's end finds NO card (${atEnd ? 'a card' : 'none'}; the line not read yet: ${!readAtEnd}); the cure's read, waiting for the card itself, finds it (${card && card.requestId})`,
        atEnd === null && readAtEnd === false && gateOf(card) && verdictOf(/^agy-deny-/.test(card.requestId)), { atEnd, readAtEnd, card });
    } finally { try { fs.writeFileSync(gate, ''); } catch { } await g.stop(); }
  }
}
console.log('— ④b THE ONE-TURN BYPASS never reaches a user turn (a reorder during the slow restart)');
{
  async function reorderLeg(wrapper, move = true) {
    const w = startWrapper({ wrapper, env: { AGY_STUB_EXIT_DELAY_MS: '450' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'please deny this', msgId: 'd1' });
      const card = await w.until(() => w.find('permission_request'), 8000, 'card');
      await w.until(() => w.find('prompt_end'), 8000, 'turn');
      w.send({ type: 'permission-response', sessionId: 's', requestId: card.requestId, approved: true, optionId: 'retry' });
      await w.until(() => w.find('notice', (r) => r.noticeKind === 'soft-deny-retry'), 5000, 'allowed');
      await sleep(100);
      w.send({ type: 'chat-input', text: 'mine', msgId: 'u9' });
      const q = await w.until(() => w.all('queue_changed').reverse().find((r) => r.items.length === 2), 5000, 'two queued');
      const mineId = q.items.find((i) => i.kind === 'user').id;
      if (move) w.send({ type: 'queue-op', op: 'reorder', id: mineId, afterId: null });
      await w.until(() => w.all('prompt_end').length === 3, 15000, 'both turns');
      return w.text();
    } finally { await w.stop(); }
  }
  const t = await reorderLeg(WRAPPER);
  ok('the user turn moved ahead of the retry runs under request-review; the retry alone gets the bypass', gateOf(/request-review\): mine/.test(t)) && verdictOf(/always-proceed\): The user allowed run_command/.test(t)), t);
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const guard = ' && runs.once === need.once && !runs.spent;';
  const mutated = path.join(MUTBIN, 'agy-wrapper-leak.js');
  fs.writeFileSync(mutated, editAnchor(src, guard, ' && (runs.once || !need.once);', "data/bin/agy-wrapper.js"));
  const [behind, tm] = await Promise.all([reorderLeg(WRAPPER, false), reorderLeg(mutated, false)]);
  ok('the user turn behind the retry runs under request-review too; RED control: a copy that asks neither what the process was started for nor whether its one turn has begun runs it with every tool approved (each of the two alone: scripts/test-agy-waits-left.mjs)', gateOf(src.includes(guard)) && gateOf(/request-review\): mine/.test(behind)) && verdictOf(/always-proceed\): mine/.test(tm)), { behind, tm });
}

console.log('— ④c ON A NAMED ACCOUNT: "Allow <rule> and retry" writes the rule into the ACCOUNT\'s own settings.json');
{
  const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  const mkRoot = (name) => { const root = path.join(ROOT, name), machine = path.join(ROOT, name + '-machine'); fs.mkdirSync(machine, { recursive: true }); H8.seedHomeRoot(root, machine); return root; };
  const settingsOf = (root) => path.join(root, '.gemini', 'antigravity-cli', 'settings.json');
  async function ruleLeg(root, wrapper = WRAPPER) {
    const w = startWrapper({ wrapper, env: { HOME: root } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'please deny this', msgId: 'r1' });
      const card = await w.until(() => w.find('permission_request'), 8000, 'card');
      await w.until(() => w.find('prompt_end'), 8000, 'turn');
      const n0 = streamStarts(w).length;
      if (card.options.some((o) => o.optionId === 'rule')) {
        w.send({ type: 'permission-response', sessionId: 's', requestId: card.requestId, approved: true, optionId: 'rule' });
        await w.until(() => w.all('prompt_end').length === 2, 8000, 'the retry turn');
      }
      return { w, card, starts: streamStarts(w).slice(n0), text: w.text() };
    } finally { await w.stop(); }
  }
  const root = mkRoot('acct-a');
  const r = await ruleLeg(root);
  ok('the card offers the rule the notice names, scoped to THIS account, before the once-door', r.card.options.map((o) => o.optionId).join() === 'rule,retry,skip' && r.card.options[0].name === 'Allow command(rm) and retry' && r.card.options[0].kind === 'allow_always' && verdictOf(/this Google account's own Antigravity settings/.test(r.card.toolCall.rawInput.allowRule)), r.card.options);
  const js = JSON.parse(fs.readFileSync(settingsOf(root), 'utf8'));
  ok('…answered: command(rm) is in the account\'s settings.json permissions.allow (mode 0600)', JSON.stringify(js.permissions.allow) === '["command(rm)"]' && (fs.statSync(settingsOf(root)).mode & 0o777) === 0o600, js);
  ok('…agy restarted on the same conversation WITHOUT the bypass (the rule, not every tool) and the turn was sent again', r.starts.length >= 1 && !r.starts[0].includes('--dangerously-skip-permissions') && gateOf(r.starts[0].includes('--conversation')) && verdictOf(/request-review\): The user allowed run_command \(the rule command\(rm\)/.test(r.text)), { starts: r.starts, text: r.text });
  // a settings.json that is a LINK (to the person's global file) is never written through
  const root2 = mkRoot('acct-b');
  const globalFile = path.join(ROOT, 'global-settings.json');
  fs.writeFileSync(globalFile, '{"mine":true}\n');
  fs.rmSync(settingsOf(root2)); fs.symlinkSync(globalFile, settingsOf(root2));
  const r2 = await ruleLeg(root2);
  ok('a linked settings.json: no rule door is offered, the linked file is untouched', !r2.card.options.some((o) => o.optionId === 'rule') && fs.readFileSync(globalFile, 'utf8') === '{"mine":true}\n', r2.card.options);
  // the real hazard: a LINKED antigravity-cli DIR — the atomic rename would land in the person's global dir
  const root3 = mkRoot('acct-c');
  const globalDir = path.join(ROOT, 'global-antigravity-cli');
  fs.mkdirSync(globalDir); fs.writeFileSync(path.join(globalDir, 'settings.json'), '{"mine":true}\n');
  const cliDir = path.join(root3, '.gemini', 'antigravity-cli');
  fs.rmSync(cliDir, { recursive: true, force: true }); fs.symlinkSync(globalDir, cliDir);
  const r4 = await ruleLeg(root3);
  ok('a linked antigravity-cli dir: no rule door, the person\'s global settings untouched', !r4.card.options.some((o) => o.optionId === 'rule') && fs.readFileSync(path.join(globalDir, 'settings.json'), 'utf8') === '{"mine":true}\n', r4.card.options);
  // RED control: a copy that checks the dirs with stat (following links) offers the door and writes the GLOBAL file
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const chk = 'if (!fs.lstatSync(d).isDirectory())';
  const mutated = path.join(MUTBIN, 'agy-wrapper-statdir.js');
  fs.writeFileSync(mutated, editAnchor(src, chk, 'if (!fs.statSync(d).isDirectory())', "data/bin/agy-wrapper.js"));
  const r5 = await ruleLeg(root3, mutated);
  ok('RED control: a copy that follows the link writes the rule into the person\'s global settings.json (the leg above can go red)', gateOf(src.includes(chk)) && gateOf(r5.card.options.some((o) => o.optionId === 'rule')) && verdictOf(/command\(rm\)/.test(fs.readFileSync(path.join(globalDir, 'settings.json'), 'utf8'))));
  // the machine login (no mark in HOME): the auth notice names the terminal sign-in; an account: its own sign-in door
  const w = startWrapper({ env: { HOME: root, AGY_STUB_AUTH: 'none' } });
  try {
    w.send({ type: 'chat-input', text: 'hello?', msgId: 'a0' });
    const n = await w.until(() => w.find('notice', (x) => x.noticeKind === 'auth-required'), 6000, 'auth-required (account)');
    ok('an account session that is not signed in names ITS door (Agents → Antigravity CLI → ⋯ → Sign in again)', gateOf(/This Google account \(Antigravity\) is not signed in/.test(n.text)) && verdictOf(/Sign in again/.test(n.text)), n.text);
  } finally { await w.stop(); }
}

console.log('— ④d A skip that needed approval is always said, once (主开发 r11401): a process replaced after its own turn says its late skip; a Stop says nothing');
{
  // EVERY ORDER IS PLACED BY THE PRODUCT'S OWN ACT, never a margin: the stand-in writes its line at its stdin's END ($AGY_STUB_DENY_AT_END),
  // and a restart is what closes that input — so the line is read only after the process was replaced. The turn is held by the
  // stand-in's own gate until the switch has been taken in («after the running turn»); its end restarts agy.
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const copy = (name, from, to) => { const f = path.join(MUTBIN, `agy-wrapper-r11401-${name}.js`); fs.writeFileSync(f, editAnchor(src, from, to, 'data/bin/agy-wrapper.js')); return f; };
  const DROPPED = copy('dropped', "  if (skip && !agyErrorText(line)) { lateSkip(line, skip); return; }", "  if (false) { lateSkip(line, skip); return; }");   // this tip: the line goes to the late error's road alone
  const NOW_MODE = copy('nowmode', 'noOutputSkippedNothing(skip)', "noOutputSkippedNothing({ ...skip, allApproved: state.mode === 'bypassPermissions' })");   // judged by the CURRENT mode (a switch made since)
  const NO_GUARD = copy('noguard', '  if (!turnOpenOn.has(old)) lateSkipOf.set(old, ', '  if (true) lateSkipOf.set(old, ');   // a process stopped mid-turn marked too
  const lateOf = (w) => w.all('notice', (r) => r.noticeKind === 'soft-deny-late').map((r) => r.text);
  const afterRestart = (w, re) => { const l = wlogOf(w), i = l.indexOf('] restart ('); return i >= 0 && re.test(l.slice(i)); };
  const LINE_RE = /\[stderr\] (Tool run_command\(rm -rf build\) requires approval|jetski: no output produced)/;
  // one scene: a turn whose step agy skips; `act` during it (a switch, or a Stop); the turn released by its own gate; the replaced
  // process's line READ after the restart (the wrapper's log), then a later answer of the wrapper's own — the reads after it are facts
  async function scene(wrapper, { text = 'please deny this slow', act = { type: 'set-model', model: 'gemini-3.8-flash-medium' }, env = {}, stop = false } = {}) {
    const tag = `${++stubSeq}`, hold = path.join(ROOT, `r11401-hold-${tag}`), errGate = path.join(ROOT, `r11401-err-${tag}`);
    const fail = /\bfaillate\b/.test(text);
    const w = startWrapper({ wrapper, env: { AGY_STUB_DENY_AT_END: '1', AGY_STUB_EXIT_DELAY_MS: '200' /* the replaced process outlives the restart's SIGTERM (as ⑦c's) */, ...(fail ? { AGY_STUB_RESULT_GATE: hold, AGY_STUB_ERR_GATE: errGate } : { AGY_STUB_SLOW_GATE: hold }), ...env } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text, msgId: `k${tag}` });
      await w.until(() => w.find('prompt_start'), 8000, 'the turn starts');
      if (stop) { w.send({ type: 'interrupt' }); await w.until(() => w.find('prompt_end'), 8000, 'the Stop ends the turn'); }
      else { w.send(act); await w.until(() => w.find('notice', (r) => r.noticeKind === 'command_applied'), 8000, 'the switch waits for the turn'); fs.writeFileSync(hold, ''); await w.until(() => w.find('prompt_end'), 8000, 'the turn ends — its end restarts agy'); }
      await w.until(() => afterRestart(w, LINE_RE), 8000, 'the replaced process\'s line read after the restart');
      if (fail) { fs.writeFileSync(errGate, ''); await w.until(() => afterRestart(w, /\[stderr\] AGY_ERROR/), 8000, 'its late error read'); }
      await laterAnswer(w, `r11401-${tag}`);
      return { late: lateOf(w), cards: w.all('permission_request').length, errors: w.all('notice', (r) => r.noticeKind === 'agy-error').map((r) => r.text), ends: w.all('prompt_end').map((r) => r.stopReason) };
    } finally { try { fs.writeFileSync(hold, ''); fs.writeFileSync(errGate, ''); } catch { } await w.stop(); }
  }
  const WORDS = 'Antigravity skipped a step that needs approval in the turn before its restart: Tool run_command(rm -rf build) requires approval and was skipped.';
  const a = await scene(WRAPPER, { env: { AGY_STUB_DENY_TWICE: '1' } });
  ok(`a switch made during the turn restarts agy at its end; the old process's skip line, read after that, is SAID ONCE (written twice) in the «as it ended» notice's form, true for it (${a.late.length}: «${(a.late[0] || '').slice(0, 120)}»), and no card (${a.cards})`,
    a.late.length === 1 && verdictOf(a.late[0].startsWith(WORDS)) && a.cards === 0 && a.ends.join() === 'end_turn', a);
  const ar = await scene(DROPPED);
  ok(`RED (this tip): the line read after the restart goes to the late error's road alone — said to NOBODY (${ar.late.length} notices, ${ar.cards} cards)`, ar.late.length === 0 && ar.cards === 0, ar);
  const b = await scene(WRAPPER, { text: 'please deny this faillate' });
  ok(`a late ERROR and a late skip of the same replaced process are two true things — both said, each once (errors ${b.errors.length}: «${(b.errors[0] || '').slice(0, 60)}»; skips ${b.late.length})`,
    b.errors.length === 1 && verdictOf(/model unavailable/.test(b.errors[0])) && b.late.length === 1 && verdictOf(b.late[0].startsWith(WORDS)), b);
  const c = await scene(WRAPPER, { act: { type: 'set-mode', mode: 'bypassPermissions' }, env: { AGY_STUB_DENY_JETSKI: '1' } });
  ok(`judged by what THAT process was started with: a switch to «Never ask» during the turn, the old process's late jetski line is still a skip — said (${c.late.length}: «${(c.late[0] || '').slice(0, 100)}»)`,
    c.late.length === 1 && verdictOf(/in the turn before its restart: jetski: no output produced/.test(c.late[0])), c);
  const cr = await scene(NOW_MODE, { act: { type: 'set-mode', mode: 'bypassPermissions' }, env: { AGY_STUB_DENY_JETSKI: '1' } });
  ok(`RED: judged by the CURRENT mode (the switch made since), the old process's skip reads as «every tool is approved» — said to nobody (${cr.late.length})`, cr.late.length === 0, cr);
  const d = await scene(WRAPPER, { stop: true });
  ok(`a process the person STOPPED in the middle of its turn says nothing, as before (its line read after the restart: ${d.late.length} notices, ${d.cards} cards; the turn ${d.ends.join()})`, d.late.length === 0 && d.cards === 0 && d.ends.join() === 'cancelled', d);
  const dr = await scene(NO_GUARD, { stop: true });
  ok(`CONTROL: a copy that marks a process stopped mid-turn too says its line (${dr.late.length}) — the leg above can go red`, dr.late.length === 1, dr);
}

console.log('— ⑤ a model / mode switch restarts agy on the same conversation');
{
  const w = startWrapper();
  try {
    const ses = await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'set-model', model: 'gemini-3.8-flash-medium' });
    w.send({ type: 'set-mode', mode: 'bypassPermissions' });
    await w.until(() => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length >= 2, 8000, 'restart');
    w.send({ type: 'chat-input', text: 'after the switch', msgId: 'm1' }); // queued behind the restart if it is still in flight
    await w.until(() => w.find('prompt_end'), 8000, 'turn');
    const starts = w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).map((x) => x.argv);
    const last = starts[starts.length - 1];
    ok('the restart carries --conversation <the same id> and the new flags', gateOf(last.includes('--conversation')) && last[last.indexOf('--conversation') + 1] === ses.sessionId && gateOf(last.includes('--model')) && last[last.indexOf('--model') + 1] === 'gemini-3.8-flash-medium' && verdictOf(last.includes('--dangerously-skip-permissions')), last);
    ok('…the notice says the process restarts, and the next reply runs on the new model / mode', gateOf(w.find('notice', (r) => r.noticeKind === 'command_applied' && /restarts its process on the same conversation/.test(r.text))) && verdictOf(/gemini-3.8-flash-medium, always-proceed/.test(w.text())), w.text());
    w.send({ type: 'set-mode', mode: 'yolo' });
    const u = await w.until(() => w.find('notice', (r) => r.noticeKind === 'unsupported'), 5000, 'unsupported mode');
    ok('a mode agy does not have is refused by name (never passed through), in a field the hub reads too', u.modeRefused === 'yolo' && verdictOf(/has no Mode "yolo"/.test(u.text)), u);
  } finally { await w.stop(); }
  // row B-4492 (主开发 r17192): A STRICTER MODE THE PERSON PRESSED HOLDS AT THAT RESTART over the instance's own arguments. The line is the hub's own (the adapter writes it), the wrapper and its restart are real; how the press reaches the adapter: scripts/test-hand-mode.mjs ⑥
  const srcW = fs.readFileSync(WRAPPER, 'utf8'), SKIPS = '--dangerously-' + 'skip-permissions', { modeArgs: row, modeOrder: order } = capsOf('antigravity'), RULED = { AGY_WEBUI_MODE_RULE: JSON.stringify({ row, order, own: [SKIPS] }) }, line = (person) => JSON.parse(new AgyAdapter(g.adapterConfig({ acpCommands: { antigravity: '/opt/agy' }, acpWrapper: '/w/acp-wrapper.js', ptyWrapper: '/w/pty' })).formatSetPermissionMode('plan', { person }));
  const pmut = (name, from, to) => { const f = path.join(MUTBIN, `agy-wrapper-b4492-${name}.js`); fs.writeFileSync(f, anchored(srcW, from, to, `B-4492 ${name}`)); return f; }, UNHEARD = pmut('unheard', "'Mode', msg.byHand === true); return;", "'Mode', false); return;"), RULELESS = pmut('ruleless', "MA = require(path.join(__dirname, '..', '..', 'src', 'mode-args.js'));", 'MA = null;'), HANDSON = pmut('handson', ' delete process.env.AGY_WEBUI_MODE_RULE;', '');
  const pressed = async (person, wrapper) => { const p = startWrapper({ env: RULED, args: [SKIPS], wrapper }), agys = () => p.stub().filter((x) => x.argv && x.argv.includes('--input-format'));
    try { await p.until(() => p.find('session'), 8000, 'session'); p.send(line(person)); await p.until(() => agys().length >= 2, 8000, 'the start after the press'); const [a, b] = agys(); return { first: a.argv.includes(SKIPS), mode: b.argv[b.argv.indexOf('--mode') + 1], skips: b.argv.includes(SKIPS), handed: [a, b].some((x) => x.rule === true) }; } finally { await p.stop(); } };
  const PR = await Promise.all([pressed(true), pressed(false), pressed(true, UNHEARD), pressed(true, RULELESS), pressed(true, HANDSON)]), want = (skips) => ({ first: true, mode: 'plan', skips, handed: false }), asTold = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  ok('«plan» pressed by a person: agy starts anew in it without the instance\'s argument that asks no question; pressed by nobody\'s hand, with it', asTold(PR[0], want(false)) && asTold(PR[1], want(true)), PR.slice(0, 2));
  ok('RED twice (whose press it was not read; the rule not loaded): agy starts anew with that argument, and asks nothing', asTold(PR[2], want(true)) && asTold(PR[3], want(true)), PR.slice(2, 4));
  ok('agy is handed none of the wrapper\'s own word for it — RED, a wrapper that leaves it in its environment: agy, and all it runs, has it', PR[0].handed === false && PR[4].handed === true, [PR[0], PR[4]]);
}

console.log('— ⑥ Stop and the queue');
{
  // the context prefix is a real HTTP round trip (lane stop-refills-composer ⑥c holds it to land a Stop inside it)
  const http = await import('node:http');
  let holdCtx = false, held = 0;
  const srv = http.createServer((req, res) => { if (req.url.startsWith('/api/agent/prompt-context')) { const hold = holdCtx; if (hold) held++; setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"context":""}'); }, hold ? 500 : 0); return; } res.writeHead(404); res.end(); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const w = startWrapper({ env: { AGY_STUB_SLOW_MS: '1500', VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_test' } });
  try {
    const ses = await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: 'a slow one', msgId: 'q0' });
    await w.until(() => w.find('prompt_start'), 5000, 'start');
    w.send({ type: 'chat-input', text: 'queued one', msgId: 'q1' });
    w.send({ type: 'chat-input', text: 'queued two', msgId: 'q2' });
    const qc = await w.until(() => w.all('queue_changed').find((r) => r.items.length === 2), 5000, 'queue');
    w.send({ type: 'queue-op', op: 'edit', id: qc.items[0].id, text: 'queued one, edited' });
    w.send({ type: 'queue-op', op: 'remove', id: qc.items[1].id });
    await w.until(() => w.all('queue_op_result').length >= 2, 5000, 'queue ops');
    ok('a turn runs, later lines queue in the WRAPPER; edit / remove are served', gateOf(w.all('queue_op_result').every((r) => r.ok)) && w.all('queued_input').length === 2);
    w.send({ type: 'interrupt' });
    const end = await w.until(() => w.find('prompt_end'), 5000, 'end');
    const stopLine = w.find('notice', (r) => r.noticeKind === 'stop-restart');
    ok('Stop ends the running turn as cancelled and drops the queue (the owner\'s law, 2026-09-07 — every harness)', end.stopReason === 'cancelled' && gateOf(stopLine) && verdictOf(w.find('queue_op_result', (r) => r.op === 'remove' && r.reason === 'stopped' && r.msg_id === 'q1')), end);
    // lane agy-harness-fixes (bug 4) SAID the drop in the Stop line («send again what should still run»); since lane
    // stop-refills-composer the words come BACK (the queue_dropped record below → the composer + the client's toast), so
    // the line no longer tells the person to re-send what is already back in their box
    ok('…and the Stop line no longer says «send again» — the dropped words come back into the composer instead (the record below)', !/send again|not sent/.test(stopLine.text) && verdictOf(/Stopped — Antigravity has no cancel in its stream/.test(stopLine.text)), stopLine.text);
    await w.until(() => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length >= 2, 8000, 'restart after stop');
    const starts = w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).map((x) => x.argv);
    ok('…by restarting agy on the same conversation (its stream has no cancel)', gateOf(starts[1].includes('--conversation')) && starts[1][starts[1].indexOf('--conversation') + 1] === ses.sessionId);
    // STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer): ONE record of the person's rows, the CURRENT text
    const drops = w.all('queue_dropped');
    const iStop = w.records.findLastIndex((r) => r.type === 'acp' && r.kind === 'queue_op_result' && r.reason === 'stopped');
    const iDrop = w.records.findIndex((r) => r.type === 'acp' && r.kind === 'queue_dropped');
    const iEmpty = w.records.findIndex((r, i) => i > iStop && r.type === 'acp' && r.kind === 'queue_changed' && r.items.length === 0);
    ok('…and what Stop dropped comes back: ONE queue_dropped carrying [{msgId q1, the EDITED text}] (q2 was removed before Stop), a `${pid}-${n}` dropId', drops.length === 1 && drops[0].items.length === 1 && drops[0].items[0].msgId === 'q1' && drops[0].items[0].text === 'queued one, edited' && gateOf(/^\d+-\d+$/.test(drops[0].dropId)) && drops[0].by === 'stop' && drops[0].omitted === 0, drops);
    ok('…in ORDER: the per-item stopped results → queue_dropped → the emptied republish', iStop > 0 && iDrop > iStop && iEmpty > iDrop, { iStop, iDrop, iEmpty });
    // ⑥c a Stop inside the context-prefix await cancels a prompt agy never received — and puts it back
    const stdinBefore = w.stub().filter((x) => x.stdin).length, endsBefore = w.all('prompt_end').length;
    holdCtx = true;
    w.send({ type: 'chat-input', text: 'claimed, never sent', msgId: 'u1' });
    await w.until(() => held >= 1, 5000, 'the prompt-context request in flight');
    w.send({ type: 'interrupt' });
    const end2 = await w.until(() => w.all('prompt_end')[endsBefore], 5000, 'the cancelled claim');
    holdCtx = false;
    const drops2 = w.all('queue_dropped');
    ok('⑥c Stop inside the context-prefix await: the claimed prompt ends cancelled and NOTHING more reached agy\'s stdin (lane stop-refills-composer)', end2.stopReason === 'cancelled' && w.stub().filter((x) => x.stdin).length === stdinBefore, { end2, stdin: w.stub().filter((x) => x.stdin).length - stdinBefore });
    ok('⑥c …and that UNDISPATCHED prompt comes back: ONE more queue_dropped, its row the prompt\'s text and msgId', drops2.length === 2 && drops2[1].items.length === 1 && drops2[1].items[0].text === 'claimed, never sent' && drops2[1].items[0].msgId === 'u1' && drops2[1].dropId !== drops2[0].dropId, drops2);
    w.send({ type: 'interrupt' });
    w.send({ type: 'queue-resync' });
    const nQc = w.all('queue_changed').length;
    await w.until(() => w.all('queue_changed').length > nQc, 5000, 'the resync after an idle Stop');
    ok('⑥c a Stop with nothing of the person\'s queued (idle) writes NO queue_dropped', w.all('queue_dropped').length === 2);
  } finally { await w.stop(); srv.close(); }
}

console.log('— ⑥b THE STEER (lane agy-harness-fixes, bug 4): a queued message jumps the queue — the running turn stops, it runs next');
{
  const lines = (w) => w.stub().filter((x) => x.stdin).map((x) => JSON.parse(x.stdin).message.content);
  const starts = (w) => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).map((x) => x.argv);
  const w = startWrapper({ env: { AGY_STUB_SLOW_MS: '2500' } });
  try {
    const ses = await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: 'a slow one', msgId: 'v0' });
    await w.until(() => w.find('prompt_start'), 5000, 'start');
    w.send({ type: 'chat-input', text: 'first queued', msgId: 'v1' });
    w.send({ type: 'chat-input', text: 'second queued', msgId: 'v2' });
    w.send({ type: 'chat-input', text: 'third queued', msgId: 'v3' });
    const q3 = await w.until(() => w.all('queue_changed').find((r) => r.items.length === 3), 5000, 'a queue of 3');
    const meta = JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8'));
    ok('the wrapper serves steer: its queue publication and its caps advert name it (the strip shows ⚡ for agy)', gateOf(q3.verbs.includes('steer')) && verdictOf(meta.caps.queueVerbs.includes('steer')), { verbs: q3.verbs, caps: meta.caps.queueVerbs });
    w.send({ type: 'queue-op', op: 'steer-all' });
    w.send({ type: 'queue-op', op: 'steer', id: 'q-nope' });
    w.send({ type: 'queue-op', op: 'steer', id: q3.items[2].id });
    const res = await w.until(() => w.find('queue_op_result', (r) => r.op === 'steer' && r.ok), 5000, 'the steer');
    const head = w.all('queue_changed').find((r) => r.items.length === 3 && r.items[0].msgId === 'v3');
    ok('steer #3 ⇒ ok, and it is at the HEAD of the queue (#1, #2 behind it, in order)', res.msg_id === 'v3' && gateOf(head) && head.items.map((i) => i.msgId).join() === 'v3,v1,v2', head && head.items.map((i) => i.msgId));
    ok('steer-all stays refused (one message at a time); a steer of an id no longer queued says so', gateOf(w.find('queue_op_result', (r) => r.op === 'steer-all' && r.reason === 'not-steerable')) && verdictOf(w.find('queue_op_result', (r) => r.op === 'steer' && r.reason === 'gone')));
    const end = await w.until(() => w.find('prompt_end'), 5000, 'the stopped turn');
    const said = w.find('notice', (r) => r.noticeKind === 'steer-restart');
    ok('the running turn ENDS (cancelled) — agy takes no input mid-turn — and the line says why (what it did stays)', end.stopReason === 'cancelled' && gateOf(said) && verdictOf(/Steered/.test(said.text)), { end, said: said && said.text });
    await w.until(() => lines(w).length >= 4, 20000, 'the queue drained');
    ok('…agy restarts on the SAME conversation and runs the steered message FIRST, then the rest in order', starts(w).length >= 2 && gateOf(starts(w)[1].includes('--conversation')) && gateOf(starts(w)[1].includes(ses.sessionId)) && lines(w).join(' | ') === 'a slow one | third queued | first queued | second queued', lines(w));
    await w.until(() => w.all('prompt_end').length >= 4, 8000, 'the last turn\'s end').catch(() => null); // its stdin line lands before its end (lane agy-harness-fixes-2: ⑮–⑲ beside it made that race show)
    ok('…nothing queued was lost or run twice: the queue ends empty, four turns started, three ended normally', w.all('queue_changed').pop().items.length === 0 && w.all('prompt_start').length === 4 && w.all('prompt_end', (r) => r.stopReason === 'end_turn').length === 3, w.all('prompt_end').map((r) => r.stopReason));
  } finally { await w.stop(); }
  // RED control: the pre-fix wrapper (no steer verb) refuses it — the message waits behind the running turn
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const verbs = "const QUEUE_VERBS = ['remove', 'steer', 'reorder', 'edit'];";
  const mutated = path.join(MUTBIN, 'agy-wrapper-nosteer.js');
  fs.writeFileSync(mutated, editAnchor(src, verbs, "const QUEUE_VERBS = ['remove', 'reorder', 'edit'];", "data/bin/agy-wrapper.js"));
  const m = startWrapper({ wrapper: mutated, env: { AGY_STUB_SLOW_MS: '1500' } });
  try {
    await m.until(() => m.find('session'), 8000, 'session');
    m.send({ type: 'chat-input', text: 'a slow one', msgId: 'r0' });
    await m.until(() => m.find('prompt_start'), 5000, 'start');
    m.send({ type: 'chat-input', text: 'jump me', msgId: 'r1' });
    const q = await m.until(() => m.all('queue_changed').find((r) => r.items.length === 1), 5000, 'queued');
    m.send({ type: 'queue-op', op: 'steer', id: q.items[0].id });
    const refused = await m.until(() => m.find('queue_op_result', (r) => r.op === 'steer'), 5000, 'refusal');
    ok('RED control: a wrapper copy without the steer verb (the pre-fix) refuses it «not-steerable» and the turn runs on — the ⑥b asserts see it', gateOf(src.includes(verbs)) && refused.ok === false && refused.reason === 'not-steerable' && !m.find('notice', (r) => r.noticeKind === 'steer-restart'));
  } finally { await m.stop(); }
}

console.log('— ⑦ resume, an agent error, text only');
{
  const w = startWrapper({ env: { AGY_WEBUI_RESUME_ID: firstCid } });
  try {
    const ses = await w.until(() => w.find('session'), 8000, 'session');
    const startArgv = await w.until(() => (w.stub().find((x) => x.argv && x.argv.includes('--input-format')) || {}).argv, 8000, 'agy start');
    ok('a resume is --conversation <id> from the first start, the session record says load', ses.how === 'load' && ses.sessionId === firstCid && gateOf(startArgv.includes('--conversation')) && verdictOf(startArgv.includes(firstCid)), { ses, startArgv });
    w.send({ type: 'chat-input', text: 'this will fail', msgId: 'f1' });
    const end = await w.until(() => w.find('prompt_end'), 8000, 'end');
    // B-518e (red in two packed runs on the test machine, 638450bff and 2f241bf12: the turn's end read before its notice): agy
    // writes the AGY_ERROR line on STDERR and its result on STDOUT — two pipes nothing orders, so the wrapper may say the notice
    // after the end. The leg WAITS for the notice's own record (8 s, an end for a notice that never comes), never reads it at the
    // end's instant (⑦b places the other order)
    const said = await w.until(() => noticeSaid(w), 8000, 'the AGY_ERROR notice').catch(() => null);
    ok('agy\'s ERROR result ends the turn as an error with its words; the AGY_ERROR line is said (its own record, waited for)', end.stopReason === 'error' && gateOf(/model unavailable/.test(end.error.message)) && !!said, { end, said: said || null });
    // lane agy-harness-fixes, bug 3: a PASTED picture reaches agy — written once under <cwd>/.vibespace-uploads/, its path
    // FIRST in the text (the composer's upload road); agy's stream still gets text only (another block ends it, exit 1)
    const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const pic = (data = PNG, media_type = 'image/png') => ({ type: 'image', source: { type: 'base64', media_type, data } });
    const sendBlocks = (content, msgId) => w.send({ type: 'chat-input', text: JSON.stringify({ type: 'user', message: { role: 'user', content } }), msgId });
    const agyLines = () => w.stub().filter((x) => x.stdin).map((x) => JSON.parse(x.stdin).message.content);
    const upDir = path.join(w.dir, '.vibespace-uploads');
    const want = path.join(upDir, 'pasted-' + crypto.createHash('sha256').update(Buffer.from(PNG, 'base64')).digest('hex').slice(0, 16) + '.png');
    sendBlocks([pic(), { type: 'text', text: 'see this' }], 'i1');
    await w.until(() => w.all('prompt_end').length === 2, 8000, 'image turn');
    const l1 = agyLines().pop();
    ok('a pasted picture + words: the picture is written ONCE under <cwd>/.vibespace-uploads/ (its content hash, .png) and agy reads its absolute path FIRST, then the words — never dropped',
      l1 === `${want} see this` && gateOf(fs.readFileSync(want).equals(Buffer.from(PNG, 'base64'))) && !w.find('notice', (r) => r.noticeKind === 'unsupported') && w.find('user', (r) => r.msgId === 'i1')?.content[0].text === l1 && w.exited === null, { l1, want });
    ok('…the folder is the person\'s (0700, the file 0600) and a repo never sees it (a `*` .gitignore)', (fs.statSync(upDir).mode & 0o777) === 0o700 && (fs.statSync(want).mode & 0o777) === 0o600 && fs.readFileSync(path.join(upDir, '.gitignore'), 'utf8') === '*\n');
    sendBlocks([pic()], 'i2');
    await w.until(() => w.all('prompt_end').length === 3, 8000, 'picture-only turn');
    ok('a message that is ONLY a picture is sent (its text is the path) — the same picture again is the same file, not a second one', agyLines().pop() === want && fs.readdirSync(upDir).filter((n) => n.startsWith('pasted-')).length === 1);
    sendBlocks([pic('JVBERi0xLjQK', 'application/pdf'), pic(), { type: 'text', text: 'and this' }], 'i3');
    await w.until(() => w.all('prompt_end').length === 4, 8000, 'one bad picture');
    const bad = w.find('notice', (r) => r.noticeKind === 'unsupported');
    ok('a picture that cannot be written (not an image type) is the ONLY thing said as not sent — the rest of the message goes', agyLines().pop() === `${want} and this` && gateOf(bad) && verdictOf(/1 attached picture was not sent/.test(bad.text)), bad);
    const readOr = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
    const journal = readOr(path.join(w.dir, 's.buf')) + JSON.stringify(w.records) + w.stderr + readOr(path.join(w.dir, 'agy-wrapper.log'));
    ok('no picture byte in the journal, the stdout records, stderr or the wrapper log (only its path)', !journal.includes(PNG.slice(0, 40)) && !journal.includes('JVBERi0xLjQK'));
    ok('agy\'s stream got TEXT only, every line (another block type would end it)', verdictOf(agyLines().every((c) => typeof c === 'string')));
  } finally { await w.stop(); }
}
// lane agy-wall-signal r3: a wall record names the model the running turn's process started on (agy's own init.model)
{
  const w = startWrapper({ env: { AGY_STUB_DEFAULT_MODEL: 'gemini-3.8-flash-medium' } });
  try {
    await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: 'this will fail', msgId: 'sm1' });
    const end = await w.until(() => w.find('prompt_end'), 8000, 'end');
    const n = await w.until(() => w.find('notice', (r) => r.noticeKind === 'agy-error'), 4000, 'agy-error notice');
    ok('r3: a DEFAULT-model conversation — agy\'s init names its model, and the agy-error notice + the error prompt_end both carry it as servedModel', end.stopReason === 'error' && end.servedModel === 'gemini-3.8-flash-medium' && n.servedModel === 'gemini-3.8-flash-medium', { end, n });
  } finally { await w.stop(); }
  const w2 = startWrapper({});
  try {
    await w2.until(() => w2.find('session'), 8000, 'session');
    w2.send({ type: 'chat-input', text: 'this will fail', msgId: 'sm2' });
    const end = await w2.until(() => w2.find('prompt_end'), 8000, 'end');
    const n = await w2.until(() => w2.find('notice', (r) => r.noticeKind === 'agy-error'), 4000, 'agy-error notice');
    ok('r3: …an agy whose init names no model: no servedModel field on either record (never a guess)', !('servedModel' in end) && !('servedModel' in n), { end, n });
  } finally { await w2.stop(); }
  // r4: TWO PROCESSES — a model, then a set-model to Default (agy restarts; its init names none): the stamp is cleared,
  // never the previous process's model
  // …and the WRAPPER puts a non-Gemini slug on agy's own argv as typed (the 2026-11-10 question, end to end)
  {
    const wn = startWrapper({ env: { AGY_WEBUI_MODEL: 'claude-opus-5-5-low' } });
    try {
      await wn.until(() => wn.find('session'), 8000, 'session');
      const stn = await wn.until(() => wn.stub().find((x) => x.argv && x.argv.includes('--input-format')), 5000, 'stream start');
      ok('a non-Gemini slug reaches agy as typed: --model claude-opus-5-5-low (no validator refuses it; agy itself judges the slug)', verdictOf(stn.argv.join(' ').endsWith('--model claude-opus-5-5-low')), stn.argv);
    } finally { await wn.stop(); }
  }
  const w3 = startWrapper({ env: { AGY_WEBUI_MODEL: 'claude-sonnet-4-6' } });
  try {
    await w3.until(() => w3.find('session'), 8000, 'session');
    const metaOf = () => { try { return JSON.parse(fs.readFileSync(path.join(w3.dir, 's.json'), 'utf8')); } catch { return null; } };
    await w3.until(() => metaOf()?.agy?.model === 'claude-sonnet-4-6', 4000, 'the first process names its model');
    w3.send({ type: 'set-model', model: '' });
    await w3.until(() => w3.find('notice', (r) => r.noticeKind === 'command_applied'), 5000, 'the restart onto Default');
    await w3.until(() => w3.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length >= 2, 8000, 'the second agy start');
    await w3.until(() => metaOf()?.agy && metaOf().agy.model === null, 4000, 'the second init clears the model').catch(() => null); // a wrapper that never clears it is the ✗ below, not a throw
    w3.send({ type: 'chat-input', text: 'this will fail', msgId: 'sm3' });
    const end = await w3.until(() => w3.find('prompt_end'), 8000, 'end');
    const n = await w3.until(() => w3.find('notice', (r) => r.noticeKind === 'agy-error'), 4000, 'agy-error notice');
    ok('r4: a set-model to DEFAULT (the 2nd process\'s init names none) ⇒ the sidecar\'s agy.model is null and the wall records carry NO servedModel (never the 1st process\'s claude-sonnet-4-6)', metaOf().agy.model === null && !('servedModel' in end) && !('servedModel' in n), { end, n, agy: metaOf()?.agy });
  } finally { await w3.stop(); }
}
{
  // RED control (lane agy-harness-fixes): the pre-fix wrapper DROPPED every picture — a picture-only message never reached agy
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const keep = "      if (b.type === 'image') { images++; try { const fp = quotePath(savePicture(b)); if (!paths.includes(fp)) paths.push(fp); } catch (e) { failed.push(e && e.message ? e.message : String(e)); } }\n";
  const mutated = path.join(MUTBIN, 'agy-wrapper-nopicture.js');
  fs.writeFileSync(mutated, editAnchor(src, keep, "      if (b.type === 'image') { images++; failed.push('text only'); }\n", "data/bin/agy-wrapper.js"));
  const m = startWrapper({ wrapper: mutated });
  try {
    await m.until(() => m.find('session'), 8000, 'session');
    m.send({ type: 'chat-input', text: JSON.stringify({ type: 'user', message: { content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }] } }), msgId: 'r1' });
    await m.until(() => m.find('notice', (r) => r.noticeKind === 'unsupported'), 8000, 'the dropped picture');
    await sleep(600);
    ok('RED control: a wrapper copy that drops pictures (the pre-fix) sends a picture-only message NOWHERE — the ⑦ asserts see it', gateOf(src.includes(keep)) && !m.find('prompt_start') && !m.stub().some((x) => x.stdin));
  } finally { await m.stop(); }
}

// ⑦b B-518e — THE OTHER ORDER, PLACED EXACTLY: the stub's `faillate` writes the result first and holds the AGY_ERROR line until
// a gate file exists — the leg opens it only after its OLD-style read, so the order is the test's, never a margin load can close.
// The plant proves itself first (the notice's record comes AFTER the end's); the old read (⑦'s reader at the end's instant)
// misses it; the cure's wait has it
console.log('— ⑦b B-518e: the AGY_ERROR line after the result (two pipes in the other order, placed by a gate)');
{
  const gate = path.join(ROOT, 'agy-err-gate');
  try { fs.rmSync(gate, { force: true }); } catch { }
  const w = startWrapper({ env: { AGY_STUB_ERR_GATE: gate } });
  try {
    await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: 'this will faillate', msgId: 'fl1' });
    const end = await w.until(() => w.find('prompt_end'), 8000, 'end');
    const atEnd = !!noticeSaid(w);   // the OLD leg's read, at the end's instant (the stub holds the line until the gate opens)
    fs.writeFileSync(gate, '');      // now let the stub write it
    const said = await w.until(() => noticeSaid(w), 8000, 'the held notice').catch(() => null);
    const after = !!said && w.records.indexOf(said) > w.records.indexOf(end);
    ok('⑦b the plant is where it claims: with the AGY_ERROR line held until the result is read, the wrapper says the notice AFTER the turn\'s end', end.stopReason === 'error' && verdictOf(after), { end, said: !!said, after });
    ok('⑦b RED CONTROL: the old read (the notice looked for at the end\'s instant) misses it under the placement; the cure (its own record, waited for) has it', !atEnd && !!said, { atEnd, said: !!said });
  } finally { await w.stop(); try { fs.rmSync(gate, { force: true }); } catch { } }
}

// ⑦c B-bba6 — THE LAST WORDS AND THE LATE ERROR. (1) agy's LAST stderr line with no newline is said, in both orders of the
// pipe's end and the exit (placed by the stand-in: stderr closed and the exit held until the wrapper logged the end / a
// grandchild holding the pipe until the leg releases it), and the wait for the end is bounded (the wrapper ends while the
// pipe is STILL held — an order); a sign-in head said last decides the exit's own words; a skip said last is a notice, never
// a card no process can act on. (2) a process REPLACED after its own turn ended (a model switch made during the turn) says
// that turn's late AGY_ERROR line ONCE; one stopped mid-turn (Stop) stays quiet, and so does an interruption (bug 5).
// Every control is a mutant built through anchored(): it fails by name when its line moves.
console.log('— ⑦c B-bba6: the last stderr words, and the late error of a replaced process');
{
  const { ef, held, signin, skipped, cNoEnd, cNoWait, cNoBound, sw, st, quiet, cNoLate, cNoGuard, cNoQuiet, cr, crRule, cLate, df, cDf, tw, twBoth, cTw, ls, cLs, lsSlow, cLsSlow, cOnce } = await bba6Lane;
  const before = (r) => r.notices.indexOf('agy-error') >= 0 && r.notices.indexOf('agy-error') < r.notices.indexOf('agent-exited');
  ok('⑦c the last stderr line with NO newline is said — the wrapper read the pipe\'s END while agy still ran (the exit held behind it): «Antigravity: quota exhausted, said last» before the exit\'s own notice, the turn ends error, the wrapper exits 1',
    gateOf(ef.endLogged) && !!ef.last && gateOf(before(ef)) && ef.end?.stopReason === 'error' && ef.exited?.code === 1, ef);
  ok('⑦c …and in the OTHER order (a grandchild holds agy\'s stderr past its exit): the wrapper waits for the end at most its bound — the line is said, and the wrapper ENDS WHILE THE PIPE IS STILL HELD (released only after)',
    !!held.last && gateOf(before(held)) && held.heldAtEnd === true && !!held.holder, held);
  ok('⑦c a SIGN-IN head said last decides the exit\'s words: the sign-in notice, no «Antigravity exited» notice, exit 1',
    gateOf(signin.endLogged) && gateOf(signin.notices.includes('auth-required')) && !signin.notices.includes('agent-exited') && signin.exited?.code === 1, signin);
  ok('⑦c a soft-deny line said last (no newline) is a notice naming the step — never a permission card whose «allow and retry» needs the process that just ended',
    gateOf(skipped.endLogged) && !!skipped.skipped && gateOf(/requires approval and was skipped/.test(skipped.skipped.text)) && skipped.cards === 0, skipped);
  ok('⑦c RED CONTROL (no flush at the pipe\'s end): the end read first (logged), the line is NEVER said — only the exit\'s notice', gateOf(cNoEnd.endLogged) && !cNoEnd.last && verdictOf(cNoEnd.notices.includes('agent-exited')), cNoEnd);
  ok('⑦c RED CONTROL (no wait for the pipe\'s end at the exit): with the pipe held, the last line is NEVER said', !cNoWait.last && verdictOf(cNoWait.notices.includes('agent-exited')), cNoWait);
  ok('⑦c a CRASH mid-turn while a model switch waits for the turn\'s end, or the restart of a rule allowed during the turn: the turn ends error, the wrapper ends, and NO second agy is started on its way out (one spawn)', [cr, crRule].every((r) => r.end?.stopReason === 'error' && !!r.exited && r.spawned === 1), { cr, crRule });
  ok('⑦c RED CONTROL (no ending mark at the process\'s own exit — its one assignment removed): the rule\'s restart waiting at the crash spawns a SECOND agy just before the exit', cLate.spawned === 2, cLate);
  ok('⑦c a write to a process that CLOSED its stdin (EPIPE) is a journal line, never a crash — the wrapper lives on', gateOf(df.epipe) && !df.exited, df);
  ok('⑦c RED CONTROL (no stdin error listener): that write kills the wrapper', !!cDf.exited && !cDf.epipe, cDf);
  const typedKept = (r) => r.spawned === 1 && !!r.dropped && r.dropped.by === 'exit' && gateOf(Array.isArray(r.dropped.items)) && r.dropped.items.length === 1 && r.dropped.items[0].text === 'typed while it ends';
  ok('⑦c a person\'s line typed INSIDE the exit wait starts no agy (one spawn) and comes back into the box — one `queue_dropped` by «exit» carrying its words (the notice says that it was kept, and stands in the box at the resume)',
    typedKept(tw), tw);
  ok('⑦c …and in the order that agy\'s stdout ends behind its exit too (made here): the wrapper names both pipes, and the line comes back all the same. RED, waited for by «its last stderr words» alone: that line never comes, 8 s and a red (r19070)',
    typedKept(twBoth) && verdictOf(/its last stdout and stderr words/.test(twBoth.began)) && !/its last stderr words/.test(twBoth.began), twBoth);
  ok('⑦c RED CONTROL (the runPrompt guard dropped): that line starts a SECOND agy during the exit wait', cTw.spawned === 2, cTw);
  ok('⑦c a late line read after the NEXT process started is filed under the model of the process that WROTE it (claude-sonnet-4-6), not the new one', ls.served === 'claude-sonnet-4-6' && verdictOf(/model unavailable/.test(ls.text || '')), ls);
  ok('⑦c RED CONTROL (the served model read when the notice is said): it is filed under the NEW process\'s model', cLs.served === 'gemini-3.8-flash-medium', cLs);
  ok('⑦c (ckpt61 hosted red) the RESTARTED process held 2 s before its init (a node start on a loaded runner): the scene as written is green — its init\'s model reaches the meta (the init writes it) and the late line is filed under the old model', lsSlow.served === 'claude-sonnet-4-6' && verdictOf(/model unavailable/.test(lsSlow.text || '')), lsSlow);
  ok('⑦c RED CONTROL (the init\'s write removed — only the spawn\'s write 200 ms after the start): with the same placement the scene is RED, and its timeout says the fact it waited for (the meta\'s agy.model, what the meta names instead) and the processes spawned', gateOf(cLsSlow.red) && verdictOf(/the fact waited for: the meta's agy\.model = gemini-3\.8-flash-medium \(the meta names "claude-sonnet-4-6"\); the processes spawned: pid \d+, pid \d+/.test(cLsSlow.error)), cLsSlow);
  ok('⑦c RED CONTROL («said once» removed): the replaced process\'s two late lines say TWO notices', cOnce.said.length === 2, cOnce);
  ok('⑦c RED CONTROL (the wait has no bound): while the grandchild holds the pipe the wrapper never ends — it ends only once released', cNoBound.heldAtEnd === false && !!cNoBound.exited, cNoBound);
  const plant = (r) => !r.held.said && r.held.starts === 1 && r.held.restarting && r.read === 2;
  ok('⑦c the plant: the switch (or the Stop) taken in BEFORE the turn answers, then its end and the restart read with the old process still alive, nothing said yet — then the old process writes its AGY_ERROR line twice',
    gateOf([sw, st, quiet, cNoLate, cNoGuard, cNoQuiet].every(plant)) && sw.end.stopReason === 'error' && st.end.stopReason === 'cancelled', [sw, st, quiet, cNoLate, cNoGuard, cNoQuiet].map((r) => ({ ...r.held, read: r.read })));
  ok('⑦c a model switch made during a turn that then FAILS: the replaced process\'s late error is said ONCE (two lines, one notice), after the turn\'s end, under the model that process served (the next starts only after it exits); the next process runs the new model',
    sw.said.length === 1 && sw.saidAt > sw.endAt && gateOf(/Antigravity: model unavailable/.test(sw.said[0].text)) && sw.said[0].servedModel === 'claude-sonnet-4-6' && verdictOf(/--model gemini-3\.8-flash-medium/.test(sw.next || '')), sw);
  ok('⑦c a Stop in the MIDDLE of the turn: the stopped process\'s error stays quiet (bug 5 — no agy-error notice)', st.said.length === 0, st);
  ok('⑦c a replaced process that reports an INTERRUPTION on its way out stays quiet too (bug 5)', quiet.said.length === 0, quiet);
  ok('⑦c RED CONTROL (the late error only logged — the base\'s road): the switch\'s failed turn says nothing', cNoLate.said.length === 0, cNoLate);
  ok('⑦c RED CONTROL (no open-turn guard): a Stop mid-turn WOULD say the stopped process\'s error', cNoGuard.said.length === 1, cNoGuard);
  ok('⑦c RED CONTROL (no interruption filter): the replaced process\'s «interrupted» WOULD be said', cNoQuiet.said.length === 1 && verdictOf(/interrupted/.test(cNoQuiet.said[0].text)), cNoQuiet);
}

console.log('— ⑧ THE AUTH GATE: an unauthenticated agy');
{
  // the measured stream start on a pipe: agy refuses at once — said by name, the session ends
  const w0 = startWrapper({ env: { AGY_STUB_AUTH: 'none' } });
  try {
    w0.send({ type: 'chat-input', text: 'hello?', msgId: 'a0' });
    const n0 = await w0.until(() => w0.find('notice', (r) => r.noticeKind === 'auth-required'), 6000, 'auth-required (pipe)');
    await w0.until(() => w0.exited, 6000, 'exit');
    ok('agy\'s immediate refusal on a pipe (measured 1.4.3) is said BY NAME (shape: refusal) and ends the wrapper', gateOf(/not signed in/.test(n0.text)) && w0.exited.code === 1 && !w0.stub().some((x) => x.stdin) && verdictOf(w0.find('auth_required', (r) => r.how === 'refusal')), w0.find('auth_required'));
  } finally { await w0.stop(); }
  // r6869 (lane bl-tests-a, the find beside ⑭'s placement): the line waits for agy's words or the grace — under this file's
  // 400 ms seam, whether the «wait» stand-in's sign-in request came inside it was decided by load (a late request = our line
  // read as its code). The order is PLACED: a grace none of this scene's waits outlives, and the «wait» stand-in writes stdout
  // only at its 20 s timer, so the line can never be written before the request. The other order's red is ⑭'s line-first
  // control (the same reading: the stand-in's own code read).
  const w = startWrapper({ env: { AGY_STUB_AUTH: 'wait', AGY_STUB_AUTH_WAIT_MS: '20000', AGY_WEBUI_AUTH_GRACE_MS: '600000' } });
  try {
    w.send({ type: 'chat-input', text: 'are you there', msgId: 'a1' });
    const n = await w.until(() => w.find('notice', (r) => r.noticeKind === 'auth-required'), 6000, 'auth-required');
    await w.until(() => w.exited, 6000, 'wrapper exit');
    // ordering, not a clock: the stub's own wait (20 s) ends with "authentication failed or timed out" — the wrapper must be gone first
    ok('refused BY NAME before agy\'s pasted-code wait ends (its timeout result never arrives) — and the wrapper ends (exit 1)', gateOf(/not signed in/.test(n.text)) && w.exited.code === 1 && !JSON.stringify(w.records).includes('timed out'), { code: w.exited && w.exited.code });
    ok('…agy never received our line as its authorization code', !w.stub().some((x) => x.authCodeLine) && !w.stub().some((x) => x.stdin), w.stub());
    ok('…the journal names the shape (link-wait), and the OAuth link is not copied into it', !JSON.stringify(w.records).includes('client_id=') && !JSON.stringify(w.records).includes('oauth2') && verdictOf(w.find('auth_required', (r) => r.how === 'link-wait')), w.find('auth_required'));
  } finally { await w.stop(); }
}

console.log('— ⑫ THE SUBAGENT CARD (lane agy-subagent-cards): the invoke_subagent row read from the agy store; the tail only while a sub works');
{
  const FIXS = path.join(REPO, 'scripts/fixtures/agy-store');
  const P = '9c0f0000-0000-4000-8000-0000000000a1', S = '49120000-0000-4000-8000-0000000000b1', SG = '.system_generated';
  const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
  // a HOME whose agy store is the fixture (copied in SHAPE from the owner's): the sub's first `lines` steps on disk
  const mkStore = async (name, { lines = 5, transcript = true, db = false } = {}) => {
    const home = path.join(ROOT, name), store = path.join(home, '.gemini', 'antigravity-cli');
    fs.mkdirSync(store, { recursive: true });
    fs.cpSync(path.join(FIXS, 'brain'), path.join(store, 'brain'), { recursive: true });
    const t = path.join(store, 'brain', S, SG, 'logs', 'transcript.jsonl');
    const all = fs.readFileSync(t, 'utf8').split('\n').filter(Boolean);
    if (transcript) fs.writeFileSync(t, all.slice(0, lines).join('\n') + '\n');
    else fs.rmSync(path.dirname(t), { recursive: true, force: true });
    if (db) {
      const fx = JSON.parse(fs.readFileSync(path.join(FIXS, 'db-steps.json'), 'utf8'));
      const { DatabaseSync } = await import('node:sqlite');
      fs.mkdirSync(path.join(store, 'conversations'), { recursive: true });
      const d = new DatabaseSync(path.join(store, 'conversations', `${S}.db`));
      d.exec('CREATE TABLE steps (idx integer PRIMARY KEY, step_type integer NOT NULL DEFAULT 0, status integer NOT NULL DEFAULT 0, metadata blob, render_info blob, step_payload blob)');
      const ins = d.prepare('INSERT INTO steps VALUES (?, ?, ?, ?, ?, ?)');
      const hex = (h) => (h ? Buffer.from(h, 'hex') : null);
      for (const r of fx.rows) ins.run(r.idx, r.step_type, r.status, hex(r.metadata), hex(r.render_info), hex(r.step_payload));
      d.close();
    }
    return { home, store, t, rest: all.slice(lines) };
  };
  const wlog = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const env = (home, more = {}) => ({ HOME: home, AGY_WEBUI_RESUME_ID: P, AGY_STUB_SPAWN_STEP: '6', AGY_STUB_SUB_ROLE: '示例评审专家', AGY_WEBUI_SUB_TAIL_MS: '200', AGY_WEBUI_SUB_LOOK_MS: '3000', ...more });
  const subKind = (r) => (r.rec.kind === 'update' ? r.rec.update.sessionUpdate : r.rec.kind);

  // the four legs are independent wrappers on their own stores: run them TOGETHER (the suite stays under the fast
  // tier's 10 s), each collecting its checks, printed in this order once all four end
  const legs = [];
  const leg = (fn) => { const out = []; legs.push(fn((n, c, e) => { out.push([n, c, e]); }).then(() => out, (err) => [...out, [`leg threw: ${err && err.message}`, false]])); };
  leg(async (ok) => {
    const A = await mkStore('agy-sub-a');
    const w = startWrapper({ env: env(A.home) });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'run a tool first', msgId: 'sa0' });
      await w.until(() => w.find('prompt_end'), 8000, 'a plain turn');
      ok('a conversation that starts no subagent never runs the tail (nothing reads the store)', !/subagent tail on/.test(wlog(w)) && !w.find('subagent') && !w.find('sub'), wlog(w).slice(-300));
      w.send({ type: 'chat-input', text: 'please start a subagent', msgId: 'sa1' });
      const card = await w.until(() => w.find('subagent', (r) => r.status === 'running'), 8000, 'the running card');
      ok('the invoke_subagent row → THE CARD: its sub found by the TASK\'s spawning step (6), the role, type, the task the parent gave, running', card.toolCallId === `${P}:6` && card.subId === S && card.role === '示例评审专家' && card.typeName === 'self' && card.spawnStep === 6 && /按 100 分制打分/.test(card.task) && card.home === A.home && card.state === 'SUBAGENT_STATE_ALIVE', card);
      await w.until(() => w.all('sub').length >= 6, 8000, 'the sub\'s first steps');
      const first = w.all('sub');
      ok('…its own steps ride `sub` records under its id (the task bubble, a read, a command — ACP records the virtual session draws)', first.every((r) => r.subId === S && r.toolCallId === `${P}:6`) && subKind(first[0]) === 'user' && first.some((r) => r.rec.update?.title === 'run_command'), first.map(subKind));
      // THE TIMING PAIR (2.369.405, lane artifacts-by-intent): the row's end rides the STREAM's subagent_info DONE (the stub prints it
      // after ACTIVE), never the tail's records that the wait above counts (hosted: the tail's first tick beat the DONE under load) — the
      // leg waits on that end record itself (a row that never ends throws: the leg is red), then reads it whole
      await w.until(() => w.find('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update.toolCallId === `${P}:6`), 8000, 'the row\'s own end');
      ok('the row itself: a tool_call, then its OWN end on the subagent_info update (the owner\'s two rows never got one) — and no «started 1 subagent» line beside the card',
        w.find('update', (r) => r.update?.sessionUpdate === 'tool_call' && r.update.toolCallId === `${P}:6` && r.update.title === 'invoke_subagent') && w.find('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update.toolCallId === `${P}:6` && r.update.status === 'completed') && !w.find('notice', (r) => r.noticeKind === 'subagents'));
      ok('THE TAIL is on while the sub works', /subagent tail on \(every 200 ms\)/.test(wlog(w)) && !/subagent tail off/.test(wlog(w)), wlog(w).slice(-400));
      // r11718 U2 (L1): the side file SAYS a sub works — the move's «no turn» reading refuses while it does (subsOpen, written at its change)
      const sideNow = () => { try { return JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { return null; } };
      const openNow = await w.until(() => { const m = sideNow(); return m && m.subsOpen >= 1 ? m.subsOpen : 0; }, 4000, 'the side file names the sub working').catch(() => 0);
      ok('r11718 U2: …and the side file SAYS it (subsOpen ≥ 1 — the move\'s «no turn» reading refuses while a sub works)', openNow >= 1, { subsOpen: (sideNow() || {}).subsOpen });
      // …the card's BASELINE at the watcher's SETTLED state (the timing pair): a tail tick writes its `sub` records and THEN its card, so a
      // count right after the records could be taken MID-TICK (hosted: before 1, after 3) — it waits for the card that carries the first
      // steps' last (its lastText, the store's own cardOf over that step); a card that never comes throws (the leg is red)
      const firstSteps = fs.readFileSync(A.t, 'utf8').split('\n').filter(Boolean);
      const settledText = AS.cardOf({ lastStep: AS.transcriptStepOf(firstSteps[firstSteps.length - 1]) }).lastText;
      await w.until(() => { const c = w.all('subagent'); return c.length > 0 && c[c.length - 1].lastText === settledText; }, 8000, 'the card of the first steps');
      const cards = w.all('subagent').length;
      // the sub finishes: its last five steps + its answer land in the store
      fs.appendFileSync(A.t, A.rest.join('\n') + '\n');
      fs.copyFileSync(path.join(FIXS, 'answer.json'), path.join(A.store, 'brain', P, SG, 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
      const done = await w.until(() => w.find('subagent', (r) => r.status === 'completed'), 8000, 'the finished card');
      ok('the sub answered (its last step a final planner response) ⇒ the card ends: completed, its answer, the elapsed time (task delivered 14:32:32.119 → last step 14:33:26 = 53 881 ms), the file it wrote, ten steps', /88\/100/.test(done.result) && done.elapsedMs === 53881 && done.files.join() === '/home/u/workspace/示例项目/report.md' && done.steps === 10, done);
      ok('five more steps re-sent the card ONCE (its change: completed) — a step alone never does (the task + answer are the journal\'s largest texts)', w.all('subagent').length === cards + 1, { before: cards, after: w.all('subagent').length });
      await w.until(() => /subagent tail off/.test(wlog(w)), 4000, 'the tail off');
      const n = w.records.length;
      await sleep(500);
      ok('…and the tail STOPS — nothing more is read or written (≥ 4 tail periods, no record)', w.records.length === n && w.all('sub').length === 13, { after: w.records.length - n, subs: w.all('sub').length });
      const closedNow = await w.until(() => { const m = sideNow(); return !!m && m.subsOpen === 0; }, 4000, 'the side file names none working').catch(() => false);
      ok('r11718 U2: …and the side file says none works any more (subsOpen 0)', closedNow === true, { subsOpen: (sideNow() || {}).subsOpen });
      const mm = new AcpMessageManager('p');
      mm.convertHistory(w.records.filter((r) => r.type === 'acp'));
      const cm = mm.messages.filter((m) => m.taskInfo?.subId === S);
      ok('the ACP normalizer draws ONE card (toolName Agent; taskInfo names the sub, its status, elapsed, files; the answer is its output) — no parent card for a sub step',
        cm.length === 1 && cm[0].toolName === 'Agent' && cm[0].status === 'complete' && cm[0].taskInfo.status === 'completed' && cm[0].taskInfo.elapsedMs === 53881 && /88\/100/.test(cm[0].content[0].output) && cm[0].content[0].input.prompt.includes('按 100 分制打分') && !mm.messages.some((m) => /wc -l/.test(JSON.stringify(m.content))),
        mm.messages.map((m) => `${m.role}:${m.toolName || ''}:${m.status}`));
      const vm = new AcpMessageManager(`sub-${S}`);
      vm.convertHistory(w.all('sub').map((r) => r.rec));
      const tools = vm.messages.filter((m) => m.role === 'tool');
      ok('the virtual session sub-<id> draws the sub\'s own timeline: the task bubble (from «Parent Agent»), four tool cards all closed, its last words',
        vm.messages[0].role === 'user' && vm.messages[0].peerFrom === 'Parent Agent' && tools.length === 4 && tools.every((m) => m.status === 'complete') && /sent my evaluation/.test(JSON.stringify(vm.messages[vm.messages.length - 1].content)),
        vm.messages.map((m) => `${m.role}:${m.toolName || ''}:${m.status}`));
    } finally { await w.stop(); }

  });
  leg(async (ok) => {
    // an OLDER agy: no subagent_info, a store that names no sub ⇒ no card, no error; the look ends within its window
    const B = path.join(ROOT, 'agy-sub-b'); fs.mkdirSync(B, { recursive: true });
    const w2 = startWrapper({ env: env(B, { AGY_WEBUI_SUB_LOOK_MS: '1000' }) });
    try {
      await w2.until(() => w2.find('session'), 8000, 'session');
      w2.send({ type: 'chat-input', text: 'start a subagent the old way', msgId: 'sb1' });
      await w2.until(() => w2.find('prompt_end'), 8000, 'the turn');
      await w2.until(() => /subagent tail off/.test(wlog(w2)), 5000, 'the look window ends');
      const oldRow = w2.find('update', (r) => r.update?.sessionUpdate === 'tool_call' && r.update.title === 'invoke_subagent');
      ok('an older agy (no subagent_info) whose store names no sub ⇒ NO card and NO error: the row ends as a row, the tail looks ≤ its window and stops',
        !!oldRow && !w2.find('subagent') && !w2.find('sub') && !w2.find('notice', (r) => r.level === 'error') && w2.find('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update.toolCallId === oldRow.update.toolCallId && r.update.status === 'completed'),
        w2.records.map((r) => r.kind));
    } finally { await w2.stop(); }

  });
  leg(async (ok) => {
    // an agy that writes NO transcript: the timeline comes from its db (the protobuf rows, read-only)
    const C = await mkStore('agy-sub-c', { transcript: false, db: true });
    const w3 = startWrapper({ env: env(C.home) });
    try {
      await w3.until(() => w3.find('session'), 8000, 'session');
      w3.send({ type: 'chat-input', text: 'please start a subagent', msgId: 'sc1' });
      const fin = await w3.until(() => w3.find('subagent', (r) => r.status === 'completed'), 8000, 'the db-read card');
      const kinds = w3.all('sub').map(subKind);
      ok('no transcript ⇒ the sub\'s DB rows are its timeline (node:sqlite, read-only): the task, read_file calls, results, the final text — and the card ends on the final row',
        fin.steps === 8 && kinds[0] === 'user' && w3.all('sub').some((r) => r.rec.update?.title === 'read_file') && kinds.includes('tool_call_update') && kinds[kinds.length - 1] === 'agent_message_chunk', { steps: fin.steps, kinds });
    } finally { await w3.stop(); }

  });
  leg(async (ok) => {
    // RED control: a copy whose tick never stops the tail keeps reading after the sub ended (the «stops» leg can go red)
    const src = fs.readFileSync(WRAPPER, 'utf8');
    const cut = "  if (!looking && ![...subs.values()].some((s) => !s.done)) stopSubTail();\n";
    const mutated = path.join(MUTBIN, 'agy-wrapper-tail-forever.js');
    fs.writeFileSync(mutated, editAnchor(src, cut, '', "data/bin/agy-wrapper.js"));
    const D = await mkStore('agy-sub-d', { lines: 10 });
    fs.copyFileSync(path.join(FIXS, 'answer.json'), path.join(D.store, 'brain', P, SG, 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
    const m = startWrapper({ wrapper: mutated, env: env(D.home) });
    try {
      await m.until(() => m.find('session'), 8000, 'session');
      m.send({ type: 'chat-input', text: 'please start a subagent', msgId: 'sd1' });
      await m.until(() => m.find('subagent', (r) => r.status === 'completed'), 8000, 'the card');
      await sleep(800);
      ok('RED control: a copy without the stop keeps its tail on after the sub ended (no «tail off») — the leg above can go red', src.includes(cut) && /subagent tail on/.test(wlog(m)) && !/subagent tail off/.test(wlog(m)), wlog(m).slice(-300));
    } finally { await m.stop(); }
  });
  // B-0f7b: THE ANSWER CAN LAND LATE — the tail read a sub's answer only on the tick that first saw it over, then stopped
  // (sub.done): an answer the parent's store got after that tick was never read and the card stayed «completed» with no
  // result. Steps first, the answer three tail periods later: the card must end WITH it; with no answer at all the tail
  // still ends at its bound; the release's wrapper is the red control.
  const lateLeg = (name, wrapper, { answer = true, look = 2500, bound = '3000' } = {}) => async (ok) => {
    const L = await mkStore(name);
    const w = startWrapper({ wrapper, env: env(L.home, { AGY_WEBUI_SUB_ANSWER_WAIT_MS: bound }) });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'please start a subagent', msgId: name });
      await w.until(() => w.find('subagent', (r) => r.status === 'running'), 8000, 'the running card');
      fs.appendFileSync(L.t, L.rest.join('\n') + '\n');                          // the sub's last steps: it is over …
      await w.until(() => w.find('subagent', (r) => r.status === 'completed'), 8000, 'the ended card');
      await sleep(600);                                                             // … three tail periods with no answer
      if (answer) fs.copyFileSync(path.join(FIXS, 'answer.json'), path.join(L.store, 'brain', P, SG, 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
      let withAnswer = null;
      try { withAnswer = await w.until(() => w.find('subagent', (r) => r.status === 'completed' && /88\/100/.test(r.result || '')), look, 'the answer'); } catch { withAnswer = null; }
      let off = false;
      try { await w.until(() => /subagent tail off/.test(wlog(w)), 4000, 'the tail off'); off = true; } catch { off = false; }
      return { withAnswer, off, log: wlog(w).slice(-300) };
    } finally { await w.stop(); }
  };
  leg(async (ok) => {
    const r = await lateLeg('agy-sub-late', WRAPPER)(ok);
    ok('B-0f7b: the sub\'s answer written THREE TAIL PERIODS after its last step is still read — the card ends completed WITH it (88/100), and then the tail stops', !!r.withAnswer && r.off, r);
  });
  leg(async (ok) => {
    const r = await lateLeg('agy-sub-none', WRAPPER, { answer: false, look: 900, bound: '1000' })(ok);
    ok('B-0f7b: a sub that never writes an answer: the tail still ends at its bound (AGY_WEBUI_SUB_ANSWER_WAIT_MS) — the card completed, no result invented', !r.withAnswer && r.off, r);
  });
  leg(async (ok) => {
    let base = '';
    try { base = (await import('node:child_process')).execFileSync('git', ['show', 'b06f36e90:data/bin/agy-wrapper.js'], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { base = ''; }
    if (!base) { console.log('  - SKIP B-0f7b RED control: the release b06f36e90 is not in this clone (its history is not here)'); return; }   // said by name, never counted as a pass (test-architecture §75)
    const f = path.join(MUTBIN, 'agy-wrapper-release-b06f36e90.js'); fs.writeFileSync(f, base);
    const r = await lateLeg('agy-sub-late-red', f, { look: 1200 })(ok);
    ok('B-0f7b RED control: the release\'s wrapper stops at the first ended tick — the late answer is never read (the card stays «completed» with no result)', !r.withAnswer, r);
  });
  for (const out of await Promise.all(legs)) for (const [n, c, e] of out) ok(n, verdictOf(c), e);
}

console.log('— ⑬ THE TURN\'S USAGE (lane agy-status-bar-facts; ⑫ is lane agy-subagent-cards\'): one `usage` record per turn, agy\'s transcript read through ONE gate');
{
  // the fake agy speaks the MEASURED semantics: result.usage = the conversation's running sum of every model call, and
  // (AGY_STUB_TRANSCRIPT=1) each step is a row of <HOME>/.gemini/antigravity-cli/brain/<conversation>/…/transcript.jsonl
  const home = path.join(ROOT, 'usage-home');
  fs.mkdirSync(home, { recursive: true });
  const txOf = (cid) => path.join(home, '.gemini', 'antigravity-cli', 'brain', cid, '.system_generated', 'logs', 'transcript.jsonl');
  const sums = (cid) => fs.readFileSync(txOf(cid), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.input_tokens != null)
    .reduce((a, r) => ({ input: a.input + r.input_tokens, cacheRead: a.cacheRead + r.cache_read_tokens, output: a.output + r.output_tokens }), { input: 0, cacheRead: 0, output: 0 });
  const w = startWrapper({ env: { HOME: home, AGY_STUB_TRANSCRIPT: '1', AGY_WEBUI_MODEL: 'gemini-4-argon-high' } });
  let cid = null;
  try {
    cid = (await w.until(() => w.find('session'), 8000, 'session')).sessionId;
    w.send({ type: 'chat-input', text: 'hello', msgId: 'u1' });
    const u1 = await w.until(() => w.find('usage'), 8000, 'usage 1');
    w.send({ type: 'chat-input', text: 'please write the summary', msgId: 'u2' });
    await w.until(() => w.all('usage').length === 2, 8000, 'usage 2');
    const u2 = w.all('usage')[1];
    const s2 = sums(cid);
    ok('ONE `usage` record per turn, after its prompt_end (the transcript read is async; the turn is never held)', w.all('usage').length === 2 && w.records.indexOf(u1) > w.records.indexOf(w.find('prompt_end')), w.records.map((r) => r.kind));
    ok('total = agy\'s running total, which IS the transcript\'s sum over every call of every turn (the measured fact, reproduced)', u2.total.input === s2.input && u2.total.cacheRead === s2.cacheRead && u2.total.output === s2.output && u2.total.total === s2.input + s2.output, { total: u2.total, s2 });
    ok('turn = this turn\'s calls only (2: the write + the reply), thinking from the delta of the two totals; turn 1 had no earlier total ⇒ thinking null', u2.turn.calls === 2 && u2.turn.input + u1.total.input === u2.total.input && u2.turn.thinking === u2.total.thinking - u1.total.thinking && u1.turn.calls === 1 && u1.turn.thinking === null, { u1: u1.turn, u2: u2.turn });
    ok('last = the turn\'s LAST model call (the live context): its cache read is the previous call\'s context — never the turn\'s sum', u2.last.cacheRead > 0 && u2.last.input + u2.last.cacheRead < u2.total.input + u2.total.cacheRead && u2.last.input + u2.last.cacheRead > u1.last.input + u1.last.cacheRead, { u1: u1.last, u2: u2.last });
    const side = await w.until(() => { try { const m = JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); return m.usage?.total_tokens === u2.total.total ? m : null; } catch { return null; } }, 3000, 'the sidecar').catch(() => null); // persisted on its 200 ms timer
    ok('the model agy named (init) + the result\'s own time ride the record; the sidecar keeps its copy (meta.usage)', u2.model === 'gemini-4-argon-high' && u2.modelFrom === 'agy' && u2.durationSeconds === 0.3 && !!side, { model: u2.model, modelFrom: u2.modelFrom, d: u2.durationSeconds, side: side?.usage });
    const mm = new AcpMessageManager('sid-u'); const ops = []; mm.onOp((o) => ops.push(o)); for (const r of w.records) mm.processLive(r);
    const meta = ops.filter((o) => o.subtype === 'usage').pop();
    ok('…and the shared ACP normalizer turns it into the usage meta the bar reads (last call = context + cache, totals = the odometer)', gateOf(meta) && meta.data.input_tokens === u2.last.input && meta.data.cache_read_input_tokens === u2.last.cacheRead && meta.data.totals.total_tokens === u2.total.total, meta?.data);
    ok('…and the write_file call is an Artifacts row through the descriptor\'s reader', w.all('update', (r) => r.update.sessionUpdate === 'tool_call' && r.update.title === 'write_file').flatMap((r) => g.artifactsOf(r)).map((o) => o.path).join() === path.join(w.dir, 'reports', 'summary.md'));
  } finally { await w.stop(); }
  // THE GATE: the conversation's brain dir is a LINK out of agy's store (to a file of huge, wrong counts) ⇒ never read
  const linkTurn = async (wrapper, tag) => {
    const cid2 = crypto.randomUUID(), outside = path.join(ROOT, 'usage-outside-' + tag);
    const bdir = path.join(home, '.gemini', 'antigravity-cli', 'brain', cid2);
    fs.rmSync(outside, { recursive: true, force: true });
    fs.mkdirSync(path.join(outside, '.system_generated', 'logs'), { recursive: true });
    fs.writeFileSync(path.join(outside, '.system_generated', 'logs', 'transcript.jsonl'), JSON.stringify({ step_index: 0, type: 'USER_INPUT' }) + '\n' + JSON.stringify({ step_index: 1, type: 'PLANNER_RESPONSE', input_tokens: 777777, cache_read_tokens: 0, output_tokens: 1 }) + '\n');
    fs.symlinkSync(outside, bdir);
    const x = startWrapper({ wrapper, env: { HOME: home, AGY_WEBUI_RESUME_ID: cid2, AGY_WEBUI_MODEL: 'gemini-4-argon-high' } });
    try { await x.until(() => x.find('session'), 8000, 'session'); x.send({ type: 'chat-input', text: 'hello', msgId: 'g1' }); return await x.until(() => x.find('usage'), 8000, 'usage'); }
    finally { await x.stop(); try { fs.unlinkSync(bdir); } catch { } }
  };
  // RED copy: the realpath check cut (O_NOFOLLOW alone guards only the file's own name) — written into a scratch tree whose
  // src/ is the repo's, so the copy's require of src/agy-turn-usage.js resolves
  const src = fs.readFileSync(WRAPPER, 'utf8'), cut = '    if (!rf.startsWith(rs + path.sep)) return null;\n';
  const red = path.join(ROOT, 'red-gate', 'data', 'bin', 'agy-wrapper.js');
  fs.mkdirSync(path.dirname(red), { recursive: true });
  try { fs.symlinkSync(path.join(REPO, 'src'), path.join(ROOT, 'red-gate', 'src')); } catch { }
  fs.writeFileSync(red, editAnchor(src, cut, '', "data/bin/agy-wrapper.js"));
  const [viaLink, leaked] = await Promise.all([linkTurn(WRAPPER, 'real'), linkTurn(red, 'red')]); // independent: run together (the suite's 10 s tier)
  ok('THE GATE: a brain dir that LINKS out of agy\'s store is never read — `last` null, the stream\'s total still recorded', viaLink.last === null && viaLink.total.total > 0 && viaLink.total.input !== 777777, viaLink);
  ok('RED copy (the realpath check cut): the link is followed and its counts become the context (777 777 tokens)', src.split(cut).length === 2 && gateOf(leaked.last) && leaked.last.input === 777777, leaked);
}

console.log('— ⑭ THE LIVE LANE (lane agy-peer-wake): the peer-message frame idle / busy / empty / restarting / not signed in / at exit, the advert, the census');
for (const [n, c, e] of await peerLane) ok(n, verdictOf(c), e);

console.log('— ⑮–⑲ (lane agy-harness-fixes-2): the mode through the ring + a Resume, «required» is no tool, no false card on a nudge turn, a stopped process is never an error');
for (const [n, c, e] of await fixes2) ok(n, verdictOf(c), e);


console.log('— ⑳ B-882d: agy ends by itself after the vendor\'s error ended its turn (NOT_FOUND, exit 3) — the fact and its words');
{
  // the REPORTED shape (主开发 r7552): the stand-in's `notfound` — an AGY_ERROR NOT_FOUND (404) line, a result ERROR, then agy EXITS 3 300 ms later
  // r7701 (5): `how` — the end a person or the hub caused is never the vendor's: 'shutdown' stops the WRAPPER once the error turn ended (agy
  // then ends 3 at its stdin's end, its SIGTERM ignored); `env` — the stand-in's other ends (a signal, exit 2); `text` — the last-line shape
  const scene = async (wrapper, exitCode = 3, { env = {}, how = null, text = 'notfound please' } = {}) => {
    const w = startWrapper({ wrapper, env: { AGY_STUB_NOTFOUND_EXIT: String(exitCode), ...(how === 'shutdown' ? { AGY_STUB_NOTFOUND_DELAY_MS: '60000', AGY_STUB_EXIT_DELAY_MS: '1', AGY_STUB_EOF_EXIT_CODE: '3' } : {}), ...env } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text, msgId: 'nf1' });
      if (how === 'shutdown') { await w.until(() => w.find('prompt_end'), 8000, 'the error turn ended'); try { w.child.kill('SIGTERM'); } catch { } }
      await w.until(() => w.exited, 8000, 'the wrapper ends with its agy');
      await w.until(() => w.closed, 4000, 'its records whole').catch(() => null);
      let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { meta = null; }
      return { code: w.exited.code, end: w.find('prompt_end'), after: w.all('notice', (r) => r.noticeKind === 'agent-exited-after-error'), logNotice: w.all('notice', (r) => /see agy-wrapper\.log/.test(String(r.text || ''))), exit2: w.all('notice', (r) => /\(exit 2\)/.test(String(r.text || ''))), meta: meta && meta.endedAfterError ? meta.endedAfterError : null };
    } finally { await w.stop(); }
  };
  const srcW = fs.readFileSync(WRAPPER, 'utf8');
  const NOFACT = path.join(MUTBIN, 'agy-wrapper-b882d-nofact.js');
  fs.writeFileSync(NOFACT, anchored(srcW, "    const afterError = !!turnErrorEnd && (!cur || !cur.heard) && !shuttingDown && !authFailed && !signal && code != null && code !== 0 && code !== 2;", '    const afterError = false;', 'B-882d the release (no fact)'));
  const [real, clean, red] = await Promise.all([scene(WRAPPER, 3), scene(WRAPPER, 0), scene(NOFACT, 3)]);
  const a = real.after[0];
  ok('an ERROR turn (NOT_FOUND) then agy\'s own exit 3: the wrapper ends 3, its meta says endedAfterError {the vendor\'s words, code 3}, ONE notice carries the facts for the page (afterError) — and no «see agy-wrapper.log»',
    real.code === 3 && !!real.end && real.end.stopReason === 'error' && !!real.meta && /NOT_FOUND \(code 404\)/.test(real.meta.error) && String(real.meta.code) === '3'
      && real.after.length === 1 && !!a && a.afterError && /NOT_FOUND/.test(a.afterError.error) && String(a.afterError.code) === '3' && real.logNotice.length === 0, real);
  ok('a CLEAN exit (0) after the same error ended its turn writes no such fact and says no such notice (the release\'s road)', clean.code === 0 && !clean.meta && clean.after.length === 0, clean);
  ok('RED (the release, a copy with no fact): the same scene leaves no endedAfterError in the meta and says «see agy-wrapper.log»', red.code === 3 && !red.meta && red.after.length === 0 && red.logNotice.length === 1, red);
  // r7701 (5): EACH EXCLUSION has its leg and its red — an end a person or the hub caused is never the vendor's; and the result line that
  // is agy's last bytes with no newline still reaches the judgement (the end is judged after BOTH streams ended)
  const cut = (name, anchor, to) => { const f = path.join(MUTBIN, `agy-wrapper-b882d-${name}.js`); fs.writeFileSync(f, anchored(srcW, anchor, to, `B-882d ${name}`)); return f; };
  const EXCL = '    const afterError = !!turnErrorEnd && (!cur || !cur.heard) && !shuttingDown && !authFailed && !signal && code != null && code !== 0 && code !== 2;';
  const NO_TWO = cut('notwo', EXCL, EXCL.replace(' && code !== 2;', ';'));
  const NO_SIGNAL = cut('nosignal', EXCL, EXCL.replace(' && !signal && code != null', ''));
  const NO_SHUTDOWN = cut('noshutdown', EXCL, EXCL.replace(' && !shuttingDown', ''));
  const NO_TAIL = cut('notail', "  child.stdout.on('end', () => { outEnded = true; const rest = outBuf.toString('utf8').trim(); outBuf = Buffer.alloc(0); if (rest) { if (!childSpokeAt) childSpokeAt = Date.now(); handleEvent(rest, mine); } toolsOver(mine); endOfOutput(mine); });",
    "  child.stdout.on('end', () => { outEnded = true; outBuf = Buffer.alloc(0); endOfOutput(mine); });");   // B-f3d9 round 324 A1: the anchor moved with the line (its endOfOutput kept)
  const SIG = { env: { AGY_STUB_NOTFOUND_SIGNAL: 'SIGTERM' } }, TAIL = { text: 'notfoundtail please' };
  // fresh read 9: the exit BEFORE the result is read (another process holds agy's stdout and writes it 300 ms after the exit; stderr ended) —
  // RED: the release's wait, on stderr alone
  const HELD = { text: 'notfoundheld please', env: { AGY_WEBUI_ERR_TAIL_MS: '4000' } };
  const ONE_WAIT = path.join(MUTBIN, 'agy-wrapper-b882d-onewait.js');
  fs.writeFileSync(ONE_WAIT, anchored(anchored(srcW, '    if (errEnded && outEnded) { childExited(code, signal); return; }', '    if (errEnded) { childExited(code, signal); return; }', 'B-882d one wait (the check)'),   // stale-pins: kept — the release's wait on stderr alone, the RED's text (gone from the product on purpose)
    '    const both = () => { if (errEnded && outEnded) go(); };', '    const both = () => { if (errEnded) go(); };', 'B-882d one wait (the wait)'));
  const [two, twoR, sig, sigR, down, downR, tail, tailR] = await Promise.all([scene(WRAPPER, 2), scene(NO_TWO, 2), scene(WRAPPER, 3, SIG), scene(NO_SIGNAL, 3, SIG),
    scene(WRAPPER, 3, { how: 'shutdown' }), scene(NO_SHUTDOWN, 3, { how: 'shutdown' }), scene(WRAPPER, 3, TAIL), scene(NO_TAIL, 3, TAIL)]);
  const [held, heldR] = await Promise.all([scene(WRAPPER, 3, HELD), scene(ONE_WAIT, 3, HELD)]);
  ok('EXIT 2 after the error (its own words: a message it does not take) is no vendor\'s end: no fact, the exit-2 notice — RED (a copy without «code !== 2»): the fact is written',
    !two.meta && two.after.length === 0 && two.exit2.length === 1 && !!twoR.meta && twoR.after.length === 1, { two, twoR });
  ok('a SIGNAL after the error (an outside kill) is no vendor\'s end: no fact — RED (a copy without the signal clause): the fact is written',
    !sig.meta && sig.after.length === 0 && !!sigR.meta && sigR.after.length === 1, { sig, sigR });
  ok('a SHUTDOWN of the wrapper after the error turn (the hub\'s own end; agy exits 3 at its stdin\'s end) is no vendor\'s end: no fact — RED (a copy without «!shuttingDown»): the fact is written',
    down.code !== null && !down.meta && down.after.length === 0 && !!downR.meta && downR.after.length === 1, { down, downR });
  ok('the RESULT as agy\'s LAST stdout bytes with no newline, then exit 3 at once: the fact is written (the end judged after BOTH streams ended, the last line handed on) — RED (a copy whose stdout end hands nothing on): no fact',
    tail.code === 3 && !!tail.meta && /NOT_FOUND/.test(tail.meta.error) && tail.after.length === 1 && !tailR.meta && tailR.after.length === 0, { tail, tailR });
  ok('the EXIT BEFORE THE RESULT was read (agy\'s stdout held by another process, the result 300 ms after the exit, stderr ended): the wrapper waits for BOTH streams and writes the fact — RED (the release\'s wait on stderr alone, a copy): no fact',
    held.code === 3 && !!held.meta && /NOT_FOUND/.test(held.meta.error) && held.after.length === 1 && !heldR.meta && heldR.after.length === 0, { held, heldR });
}

console.log('— ㉑ B-882d\'s wider gap (lane bl-chat-c, 主开发 r9147 (3)): agy ends BY ITSELF — exit 3, a SIGKILL — the pair the hub reads in its last record; r9208 (1): the wrapper\'s OWN signal is no end by itself');
{
  // the stand-in's `notfound` turn, then agy's OWN end: exit 3, or the signal it is killed by (SIGKILL — the memory killer's). The wrapper's last
  // record carries `childExitCode` / `childExitSignal` (data/bin/chat-wrapper.js's form) — the hub's teardown reads them (src/exit-facts.js) and
  // keeps HOW it ended (exit code 3; «it was killed by SIGKILL»). RED: the release's wrapper (a copy whose finalizeExit writes no pair)
  const pairOf = async (wrapper, env) => {
    const w = startWrapper({ wrapper, env });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'notfound please', msgId: 'bi1' });
      await w.until(() => w.exited, 8000, 'the wrapper ends with its agy');
      await w.until(() => w.closed, 4000, 'its records whole').catch(() => null);
      let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { meta = null; }
      return { code: w.exited.code, has: !!meta && Object.prototype.hasOwnProperty.call(meta, 'childExitCode'), childExitCode: meta ? meta.childExitCode : undefined, childExitSignal: meta ? meta.childExitSignal : undefined };
    } finally { await w.stop(); }
  };
  const srcW = fs.readFileSync(WRAPPER, 'utf8');
  const NOPAIR = path.join(MUTBIN, 'agy-wrapper-b882d-wide-nopair.js');
  fs.writeFileSync(NOPAIR, editAnchor(srcW, '  if (childEnd) { meta.childExitCode = Number.isInteger(childEnd.code) ? childEnd.code : null; meta.childExitSignal = childEnd.signal || null; }\n', '', 'data/bin/agy-wrapper.js'));
  const THREE = { AGY_STUB_NOTFOUND_EXIT: '3' }, KILL = { AGY_STUB_NOTFOUND_SIGNAL: 'SIGKILL' };
  const [three, kill, red3, redK] = await Promise.all([pairOf(WRAPPER, THREE), pairOf(WRAPPER, KILL), pairOf(NOPAIR, THREE), pairOf(NOPAIR, KILL)]);
  ok('agy EXITS 3 by itself: the wrapper\'s last record carries the pair — childExitCode 3, childExitSignal null (the wrapper ends 3, as before)', three.code === 3 && three.has && three.childExitCode === 3 && three.childExitSignal === null, three);
  ok('agy KILLED by SIGKILL: the pair says so — childExitCode null, childExitSignal «SIGKILL» (named, never a guess)', kill.has && kill.childExitCode === null && kill.childExitSignal === 'SIGKILL', kill);
  ok('RED (the release\'s wrapper, a copy whose finalizeExit writes no pair): neither end leaves a pair — the hub could say only «how is not known»', !red3.has && !redK.has && red3.code === 3, { red3, redK });
  // 主开发 r9208 (1): THE WRAPPER ITSELF SIGNALLED (its holder killed — the dtach master gone: SIGHUP). Its handler closes agy's input and waits;
  // the stand-in then exits 0 on its stdin's end — an end THIS wrapper caused, never one by itself. The last record carries the wrapper's own
  // signal (`wrapperSignal` / `wrapperSignalAt`, chat-wrapper's form — src/exit-facts.js reads it as the wrapper's fate) and NO pair. The real
  // wrapper, and a copy whose wait is stretched to 6 s so agy's own end on the closed input certainly comes FIRST (the road the reader named;
  // its wrapper ends well before the stretched wait). RED: the unit's wrapper (the pair whatever, no signal recorded), stretched the same
  const hupOf = async (wrapper) => {
    const w = startWrapper({ wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      const t0 = Date.now();
      try { w.child.kill('SIGHUP'); } catch { }
      await w.until(() => w.exited, 8000, 'the wrapper ends after its own signal');
      await w.until(() => w.closed, 4000, 'its records whole').catch(() => null);
      let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { meta = null; }
      return { ms: w.exited.at - t0, meta, has: !!meta && Object.prototype.hasOwnProperty.call(meta, 'childExitCode'), childExitCode: meta ? meta.childExitCode : undefined, wrapperSignal: meta ? meta.wrapperSignal : undefined, at: meta ? meta.wrapperSignalAt : undefined };
    } finally { await w.stop(); }
  };
  // r11718 U1: the wrapper's own end now waits for its CLI (endAfterChild); the LONG copy stretches its one timed road — the fallback for a CLI caught in a restart — so the last record is the CLI exit's, never a timer's
  const LONG = (text) => editAnchor(text, 'setTimeout(() => finalizeExit(0), ERR_TAIL_MS + 100);', 'setTimeout(() => finalizeExit(0), 6000);', 'data/bin/agy-wrapper.js');
  const HUP_LONG = path.join(MUTBIN, 'agy-wrapper-b882d-wide-hup-long.js'), HUP_RED = path.join(MUTBIN, 'agy-wrapper-b882d-wide-hup-red.js');
  fs.writeFileSync(HUP_LONG, LONG(srcW));
  fs.writeFileSync(HUP_RED, LONG(editAnchor(editAnchor(srcW, 'shuttingDown ? null : { code, signal }', '{ code, signal }', 'data/bin/agy-wrapper.js'), '  if (ownSignal) { meta.wrapperSignal = ownSignal.sig; meta.wrapperSignalAt = ownSignal.at; }\n', '', 'data/bin/agy-wrapper.js')));
  const [hup, hupL, hupR] = await Promise.all([hupOf(WRAPPER), hupOf(HUP_LONG), hupOf(HUP_RED)]);
  const EFX = require(path.join(REPO, 'src/exit-facts.js'));
  const readAs = (m) => (m ? EFX.endedByItselfOf({ facts: EFX.exitFacts({ meta: m }), at: 1 }) : null) || {};
  ok('the wrapper ITSELF signalled (SIGHUP — its holder killed), agy then ending 0 on the input the wrapper closed: its last record carries the wrapper\'s own signal and NO pair (the real wrapper, and the stretched copy where agy\'s end certainly came first) — the hub reads «killed by SIGHUP», never «exit code 0»',
    [hup, hupL].every((x) => !!x.meta && !x.has && x.wrapperSignal === 'SIGHUP' && Number.isFinite(x.at) && readAs(x.meta).signal === 'SIGHUP') && hupL.ms < 5000, { hup, hupL });
  ok('RED (the unit\'s wrapper, a copy that writes the pair after its own signal and records none): childExitCode 0 — the row would read «Its program exited … with exit code 0», the form of no fault, for a conversation whose holder was killed',
    hupR.has && hupR.childExitCode === 0 && !hupR.wrapperSignal && readAs(hupR.meta).code === 0, hupR);
}

console.log('— ㉒ B-2063 (主开发 r9720 / r9724): agy 1.5.25 starts a subagent in a step of its own — the card, the line once');
{
  // THE MEASURED TURN (scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson — one real turn of the installed CLI 1.5.25 that
  // started two subagents, ids and paths made up): the fake agy speaks its lines VERBATIM on «measured1525» (its init excepted)
  const P0 = '00000001-0000-4000-8000-000000000001', S1 = '00000002-0000-4000-8000-000000000002', S2 = '00000003-0000-4000-8000-000000000003';
  const ROLES = { [S1]: 'Probe part00', [S2]: 'Probe part01' }, SG = '.system_generated';
  const rowsAt = (home) => {   // the parent's two subagents rows (the measured shape) written into a HOME's agy store — NOW
    const dir = path.join(home, '.gemini', 'antigravity-cli', 'brain', P0, SG, 'subagents');
    for (const [id, role] of Object.entries(ROLES)) fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ conversationId: id, subagentDescriptor: { typeName: 'self', role }, state: 'SUBAGENT_STATE_ALIVE', spawnStepIndex: id === S1 ? 2 : 3, workspaceUris: ['file:///work/probe'] }));
  };
  const plant = (name, { rows = true } = {}) => {   // a HOME whose agy store holds the parent's subagents rows (rows false: none YET)
    const home = path.join(ROOT, name);
    fs.mkdirSync(path.join(home, '.gemini', 'antigravity-cli', 'brain', P0, SG, 'subagents'), { recursive: true });
    if (rows) rowsAt(home);
    return home;
  };
  // r9901 (4): what the stream itself names at each start (its initial_prompt), read from the measured lines
  const PROMPT = Object.fromEntries(fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
    .filter((o) => o.step_update?.state === 'DONE' && o.step_update.tool_name === 'invoke_subagent').map((o) => [o.step_update.subagent_info.subagents[0].conversation_id, o.step_update.subagent_info.subagents[0].initial_prompt]));
  // B-f3d9 W3: the unseen type is the fake agy's INVENTED «stand_in_unknown_type» (its `unknowntype` road: the checkpoint is silent
  // by name now); its own journal-only `step_unknown` record (㉛) is no page record
  const onPage = (w) => w.records.filter((r) => r.type === 'acp' && r.kind !== 'step_unknown' && /not drawn|checkpoint|stand_in_unknown_type/i.test(JSON.stringify(r))).map((r) => r.kind);   // a record of the journal naming the unseen type
  const wlog = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const env = (home, more = {}) => ({ HOME: home, AGY_WEBUI_RESUME_ID: P0, AGY_WEBUI_SUB_TAIL_MS: '200', AGY_WEBUI_SUB_LOOK_MS: '3000', ...more });
  const lines = (w) => w.all('notice', (r) => r.noticeKind === 'subagents');
  const rowOf = (w, k) => ({ open: !!w.find('update', (r) => r.update?.sessionUpdate === 'tool_call' && r.update.toolCallId === k && r.update.title === 'invoke_subagent'), closed: !!w.find('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update.toolCallId === k && r.update.status === 'completed') });
  const run = async (w, { cards = 0, lineN = 0 } = {}) => {
    await w.until(() => w.find('session'), 8000, 'session');
    w.send({ type: 'chat-input', text: 'measured1525', msgId: 'm1525' });
    await w.until(() => w.find('prompt_end'), 8000, 'the measured turn');
    if (cards) await w.until(() => w.all('subagent').length >= cards, 8000, 'the cards');
    if (lineN) await w.until(() => lines(w).length >= lineN, 8000, 'the lines');
    await sleep(400);   // two more ticks of the 200 ms tail: nothing later is said
  };
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const OPEN = "      if (s.tool_name === 'invoke_subagent' && !spawns.has(key)) {\n";
  const ONCE = "      if (!toolSeen.has(key)) {\n        toolSeen.set(key, true);\n        if (!spawns.has(key)) notice('info', startedLine(started), 'subagents', { once: true });\n";
  const RELEASE = path.join(MUTBIN, 'agy-wrapper-b2063-release.js');   // the release's branch: no row from this step, the line at the first update AND at DONE
  fs.writeFileSync(RELEASE, anchored(anchored(src, OPEN, "      if (false) {\n", 'B-2063 release open'), ONCE, "      if (s.state === 'DONE' || !toolSeen.has(key)) {\n        toolSeen.set(key, true);\n        if (!spawns.has(key)) notice('info', startedLine(started), 'subagents');\n", 'B-2063 release line'));
  const UNSEEN = "        log(`agy step type not drawn: ";
  const QUIET = path.join(MUTBIN, 'agy-wrapper-b2063-quiet.js');   // the release: a step type it does not name says nothing anywhere
  fs.writeFileSync(QUIET, anchored(src, UNSEEN, "        if (false) log(`agy step type not drawn: ", 'B-2063 quiet'));
  // r9901 (6): the follow's reds — each a copy of THIS wrapper with one road taken out
  const mut = (name, anchor, to) => { const f = path.join(MUTBIN, `agy-wrapper-b2063-${name}.js`); fs.writeFileSync(f, anchored(src, anchor, to, `B-2063 ${name}`)); return f; };
  const NO_PROMPT = mut('noprompt', "prompt: (sp && sp.prompt) || '', answer: null,", "prompt: '', answer: null,");   // af70317f7: a card's task from the store alone
  const NO_LATE = mut('nolate', '  for (const [key, s] of open) { if (!s.subId && s.named && !subs.has(s.named)) adoptSub(key, s.named); }', '  void 0;');   // the id DONE named is never tried again
  const EXIT_LINE_FIRST = mut('exitlinefirst', '  try { for (const [key, sp] of spawns) if (sp.said && !sp.subId && !sp.lineSaid) {', '  if (false) try { for (const [key, sp] of spawns) if (sp.said && !sp.subId && !sp.lineSaid) {');   // af70317f7: the owed line with no last link
  const EXIT_SILENT = mut('exitsilent', "  for (const sp of spawns.values()) if (sp.said && !sp.subId && !sp.lineSaid) { sp.lineSaid = true; notice('info', sp.said, 'subagents', { once: true }); }\n  if (!subs.size) return;\n", '  if (!subs.size) return;\n');   // the owed line lost at exit
  const PAGE_NOTICE = mut('pagenotice', UNSEEN, "        notice('info', `agy step type not drawn: ");   // the unseen type said ON THE PAGE
  const lateRun = async (name, wrapper) => {   // the store's rows land AFTER the steps' DONE named their ids, inside the look (5 s)
    const home = plant(name, { rows: false }), w = startWrapper({ env: env(home, { AGY_WEBUI_SUB_LOOK_MS: '5000' }), wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'measured1525', msgId: 'm1525' });
      await w.until(() => rowOf(w, `${P0}:2`).closed && rowOf(w, `${P0}:3`).closed, 8000, 'both starts DONE (their ids named)');
      rowsAt(home);
      await w.until(() => new Set(w.all('subagent').map((r) => r.toolCallId)).size >= 2 || lines(w).length >= 2, 12000, 'a card or the line for each start');
      return { cards: new Set(w.all('subagent').map((r) => r.toolCallId)).size, lines: lines(w).length };
    } finally { await w.stop(); }
  };
  const exitRun = async (name, wrapper, { land }) => {   // agy exits INSIDE a long look; the tail's one first tick ran at the first start (its next: 600 s away)
    const home = plant(name, { rows: false }), w = startWrapper({ env: env(home, { AGY_WEBUI_SUB_LOOK_MS: '600000', AGY_WEBUI_SUB_TAIL_MS: '600000' }), wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'measured1525', msgId: 'm1525' });
      await w.until(() => w.find('prompt_end'), 8000, 'the measured turn');
      if (land) rowsAt(home);   // the rows land after the last tick
      w.child.kill('SIGTERM');   // the wrapper closes agy's input: agy exits by its EOF
      await w.until(() => w.closed, 8000, 'the wrapper ended (its records whole)');
      return { cards: new Set(w.all('subagent').map((r) => r.toolCallId)).size, lines: lines(w).map((r) => [r.text, r.once === true]) };
    } finally { await w.stop(); }
  };
  const [A, B, R, D, DQ, TR, DP] = await Promise.all([
    (async () => { const w = startWrapper({ env: env(plant('b2063-a')) }); try { await run(w, { cards: 2 }); return { rows: [rowOf(w, `${P0}:2`), rowOf(w, `${P0}:3`)], cards: [...new Map(w.all('subagent').map((r) => [r.toolCallId, [r.toolCallId, r.subId, r.role]])).values()],   // a card re-sent when it changes is one card
 lines: lines(w).map((r) => r.text), log: wlog(w), tasks: Object.fromEntries(w.all('subagent').map((r) => [r.subId, r.task])) }; } finally { await w.stop(); } })(),
    (async () => { const w = startWrapper({ env: env(plant('b2063-b', { rows: false }), { AGY_WEBUI_SUB_LOOK_MS: '1000' }) }); try { await run(w, { lineN: 2 }); await sleep(1200); return { rows: [rowOf(w, `${P0}:2`), rowOf(w, `${P0}:3`)], cards: w.all('subagent').length, lines: lines(w).map((r) => [r.text, r.once === true]) }; } finally { await w.stop(); } })(),
    (async () => { const w = startWrapper({ env: env(plant('b2063-r')), wrapper: RELEASE }); try { await run(w, { lineN: 4 }); return { rows: w.all('update', (r) => r.update?.sessionUpdate === 'tool_call' && r.update.title === 'invoke_subagent').length, cards: w.all('subagent').length, lines: lines(w).map((r) => r.text) }; } finally { await w.stop(); } })(),
    (async () => { const w = startWrapper({ env: env(plant('b2063-d', { rows: false })) }); try { await w.until(() => w.find('session'), 8000, 'session'); for (const m of ['d1', 'd2']) { const n = w.all('prompt_end').length; w.send({ type: 'chat-input', text: 'unknowntype hello there', msgId: m }); await w.until(() => w.all('prompt_end').length > n, 8000, 'a plain turn'); } return { log: wlog(w), page: onPage(w) }; } finally { await w.stop(); } })(),
    (async () => { const w = startWrapper({ env: env(plant('b2063-dq', { rows: false })), wrapper: QUIET }); try { await w.until(() => w.find('session'), 8000, 'session'); w.send({ type: 'chat-input', text: 'unknowntype hello there', msgId: 'q1' }); await w.until(() => w.find('prompt_end'), 8000, 'a plain turn'); return { log: wlog(w) }; } finally { await w.stop(); } })(),
    (async () => { const w = startWrapper({ env: env(plant('b2063-t')), wrapper: NO_PROMPT }); try { await run(w, { cards: 2 }); return { tasks: Object.fromEntries(w.all('subagent').map((r) => [r.subId, r.task])) }; } finally { await w.stop(); } })(),
    (async () => { const w = startWrapper({ env: env(plant('b2063-dp', { rows: false })), wrapper: PAGE_NOTICE }); try { await w.until(() => w.find('session'), 8000, 'session'); w.send({ type: 'chat-input', text: 'unknowntype hello there', msgId: 'p1' }); await w.until(() => w.find('prompt_end'), 8000, 'a plain turn'); return { page: onPage(w) }; } finally { await w.stop(); } })(),
  ]);
  const [L, LR, X, XR, XB, XBR] = await Promise.all([lateRun('b2063-l', WRAPPER), lateRun('b2063-lr', NO_LATE), exitRun('b2063-x', WRAPPER, { land: true }), exitRun('b2063-xr', EXIT_LINE_FIRST, { land: true }), exitRun('b2063-xb', WRAPPER, { land: false }), exitRun('b2063-xbr', EXIT_SILENT, { land: false })]);
  ok('the measured 1.5.25 turn: each «subagent» step that names invoke_subagent IS a row — opened at its first update, closed at its DONE (two steps, two rows)', A.rows.every((r) => r.open && r.closed), A.rows);
  ok('…each row\'s CARD, linked to its sub by the id the stream itself names at DONE (the store holds the two rows): step 2 → part00\'s sub, step 3 → part01\'s', A.cards.length === 2 && A.cards.some(([k, id, role]) => k === `${P0}:2` && id === S1 && role === 'Probe part00') && A.cards.some(([k, id, role]) => k === `${P0}:3` && id === S2 && role === 'Probe part01'), A.cards);
  ok('…and NO «Antigravity started» line: both starts carry their card (the release said it twice a start)', A.lines.length === 0, A.lines);
  ok('the step types the handler draws nothing for — three MEASURED (user_input, system_message, error_message) and the checkpoint SILENT BY NAME (B-f3d9 W3: never measured in a stream; the fake agy\'s plain turn sends one, twice over D\'s two turns) — stay silent: not even this log names them', !/not drawn: (user_input|system_message|error_message|checkpoint)/.test(A.log) && !/not drawn: checkpoint/.test(D.log), [...A.log.split('\n'), ...D.log.split('\n')].filter((l) => /not drawn/.test(l)));
  ok('a start whose store holds NO row for its sub: no card can be made — the row still opens and closes, and its line is said ONCE, after the look, marked once', B.cards === 0 && B.rows.every((r) => r.open && r.closed) && B.lines.length === 2 && B.lines.every(([, once]) => once) && B.lines.some(([t]) => t === 'Antigravity started 1 subagent: self (Probe part00)') && B.lines.some(([t]) => t === 'Antigravity started 1 subagent: self (Probe part01)'), B);
  ok('RED CONTROL — the release\'s branch over the same lines and the same store: no row, no card, and the line TWICE a start (the owner\'s twenty grey lines)', R.rows === 0 && R.cards === 0 && R.lines.length === 4 && R.lines.filter((t) => /Probe part00/.test(t)).length === 2 && R.lines.filter((t) => /Probe part01/.test(t)).length === 2, R);
  ok('a step type the handler does not name (the fake agy\'s INVENTED «stand_in_unknown_type», 10 000 steps a turn over two turns): ONE line in the wrapper\'s log a process, nothing on the page (no page record names it — its one journal-only record is ㉛\'s)', (D.log.match(/agy step type not drawn: stand_in_unknown_type /g) || []).length === 1 && D.page.length === 0, { lines: D.log.split('\n').filter((l) => /not drawn/.test(l)), page: D.page });
  ok('RED CONTROL — a copy that says nothing of it (the release): the same turn leaves no line anywhere', !/not drawn/.test(DQ.log), DQ.log.split('\n').filter((l) => /not drawn/.test(l)));
  ok('RED CONTROL — the page half: a copy that says the unseen type ON THE PAGE is seen in the journal', DP.page.length >= 1, DP.page);
  // r9901 (4): the card's task — 1.5.25's store holds no task for a sub (no messages folder); the stream named it at the start
  ok('each card\'s TASK is what the stream named at its start (initial_prompt) — the store holds none', A.tasks[S1] === PROMPT[S1] && A.tasks[S2] === PROMPT[S2] && !!PROMPT[S1] && PROMPT[S1] !== PROMPT[S2], A.tasks);
  ok('RED CONTROL — the card\'s task from the store alone (af70317f7): the same turn\'s cards carry NO task', TR.tasks[S1] === '' && TR.tasks[S2] === '', TR.tasks);
  // r9901 (6): THE LATE ADOPT and THE EXIT — each placed by an order the leg holds (the DONE records seen, the turn ended, the wrapper closed)
  ok('THE LATE ADOPT: the store\'s rows land AFTER the steps\' DONE (inside the look) — the id each DONE named links its card; no line', L.cards === 2 && L.lines === 0, L);
  ok('RED CONTROL — a copy without the named road (the id kept, never tried again): no card, the line once a start after the look', LR.cards === 0 && LR.lines === 2, LR);
  ok('AT THE AGENT\'s EXIT inside the look, the rows landed after the last tick: each start is linked one last time FIRST — its card, no line', X.cards === 2 && X.lines.length === 0, X);
  ok('RED CONTROL — the line before the last try (af70317f7): the same exit says each start\'s line and makes no card', XR.cards === 0 && XR.lines.length === 2, XR);
  ok('AT THE AGENT\'s EXIT inside the look, no row ever: the owed line ONCE a start, marked once', XB.cards === 0 && XB.lines.length === 2 && XB.lines.every(([, once]) => once) && XB.lines.some(([t]) => /Probe part00/.test(t)) && XB.lines.some(([t]) => /Probe part01/.test(t)), XB);
  ok('RED CONTROL — a copy that loses the owed line at exit: no card and no line — a start nobody sees', XBR.cards === 0 && XBR.lines.length === 0, XBR);
}

console.log('— ㉓ B-f3d9 W1 (主开发 r9903): WRITTEN and NOT WRITTEN, by name — the one write, every other way out with its why');
{
  // THE CONTEXT DOOR (VIBESPACE_API's prompt-context): while a scene's token is HELD its asks wait — the prompt waits there,
  // undispatched — until the leg lets the oldest go: an ORDER (the product's own bound on that wait is 3 s)
  const http = await import('node:http');
  const waiting = new Map(), holding = new Set();
  const door = http.createServer((req, res) => {
    if (!req.url.startsWith('/api/agent/prompt-context')) { res.writeHead(404); res.end(); return; }
    const tok = String(req.headers.authorization || '').replace(/^Bearer /, ''), go = () => { try { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"context":""}'); } catch { } };
    if (!holding.has(tok)) { go(); return; }
    if (!waiting.has(tok)) waiting.set(tok, []);
    waiting.get(tok).push(go);
  });
  await new Promise((r) => door.listen(0, '127.0.0.1', r));
  const API1 = `http://127.0.0.1:${door.address().port}`;
  const held = (tok) => (waiting.get(tok) || []).length;
  const goOne = (tok) => { const f = (waiting.get(tok) || []).shift(); if (f) f(); };
  const goAll = (tok) => { holding.delete(tok); while (held(tok)) goOne(tok); };
  const P0 = '00000001-0000-4000-8000-000000000001';   // the measured conversation (its lines name it)
  const scene = (name, wrapper = WRAPPER) => {
    const tok = `vsst_w1${name}`, home = path.join(ROOT, `w1-${name}`);
    fs.mkdirSync(home, { recursive: true }); holding.add(tok);
    return { tok, w: startWrapper({ wrapper, env: { HOME: home, AGY_WEBUI_RESUME_ID: P0, VIBESPACE_API: API1, VIBESPACE_SESSION_TOKEN: tok, AGY_WEBUI_CTX_WAIT_MS: '60000' } }) };   // the context wait's bound raised: the held door is the order
  };
  const says = (w) => w.all('not_written').map((r) => ({ queueId: r.queueId, msgId: r.msgId, promptId: r.promptId, why: r.why }));
  const ids = (rs) => rs.map((r) => ({ queueId: r.queueId, msgId: r.msgId, promptId: r.promptId }));
  const queuedId = async (w, msgId) => (await w.until(() => w.all('queue_changed').map((r) => (r.items || []).find((x) => x.msgId === msgId)).find(Boolean), 8000, `${msgId} queued`)).id;
  const first = async (w, tok, text, msgId) => { await w.until(() => w.find('session'), 8000, 'session'); w.send({ type: 'chat-input', text, msgId }); await w.until(() => held(tok) >= 1, 8000, `${msgId} in its context wait`); };
  const stdinLines = (w) => w.stub().filter((x) => x.stdin).length;
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const mut = (n, from, to, opts) => { const f = path.join(MUTBIN, `agy-wrapper-w1-${n}.js`); fs.writeFileSync(f, anchored(src, from, to, `W1 ${n}`, opts)); return f; };
  const NO_WRITTEN = mut('nowritten', "  record('written', ids);", '  void 0;');   // the release: no «written»
  // the wrapper says «written» a step AFTER the line is handed over (its state file is written between, row B-b79a): the stand-in may have read the line and the record not stand yet. PLACED in the red copy below:
  // e2's record waits (8 s at most) until the scene has seen the line at the stand-in (主开发 r18141: the hosted look counted one record there, at both tries)
  const SAID = "  record('written', ids);", SAID_LATE = "  for (const end = Date.now() + 8000; ids.msgId === 'e2' && Date.now() < end && !require('fs').existsSync(require('path').join(process.env.HOME, 'e2-read'));) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);\n" + SAID;
  // W2's red, a mutant: a result closes the active prompt, written or not
  const OLD_MATCH = (() => { const f = path.join(MUTBIN, 'agy-wrapper-w1-oldmatch.js'); fs.writeFileSync(f, anchored(anchored(src, W2_MATCH, ANY_ACTIVE_MATCH, 'W1 oldmatch'), SAID, SAID_LATE, 'W1 oldmatch: the record a step later')); return f; })();
  // W1's follow (r9985): TODAY's form at 74f698392 — a person's line that left unwritten is not put back; the drain's chain cut by a comment
  const NO_PUT = mut('noput', 'function requeuePerson(mine, { why = null, after = null } = {}) {\n  const o = mine && mine.opts;\n', 'function requeuePerson(mine, { why = null, after = null } = {}) {\n  return null; const o = mine && mine.opts;\n');
  const NO_DRAIN = mut('nodrain', 'requeuePerson(mine, { why, after: mine.steeredBy }); drainPromptQueue(); }', 'requeuePerson(mine, { why, after: mine.steeredBy }); }');   // the form before r15604: the line is put back after the drain, and nothing drains again
  const CHAIN = '  runPrompt(next.text, { ...(next.opts || {}), qid: next.id }).then(';
  const CUT_CHAIN = mut('cutchain', CHAIN, '  runPrompt(next.text, { ...(next.opts || {}), qid: next.id }); // .then(');
  const PLANT_AT = '  const authed = await authGate();\n', PLANT = "  const authed = await authGate();\n  if (/\\breject-me\\b/.test(text)) throw new Error('planted rejection');\n";   // a run that REJECTS (planted, the leg's only plant)
  const REJECTS = mut('rejects', PLANT_AT, PLANT);
  const REJECTS_CUT = (() => { const f = path.join(MUTBIN, 'agy-wrapper-w1-rejectscut.js'); fs.writeFileSync(f, anchored(anchored(src, PLANT_AT, PLANT, 'W1 rejects'), CHAIN, '  runPrompt(next.text, { ...(next.opts || {}), qid: next.id }); // .then(', 'W1 cutchain')); return f; })();
  const run = async (name, wrapper, fn) => { const { w, tok } = scene(name, wrapper); try { return await fn(w, tok, wrapper); } catch (e) { return { err: e.message }; } finally { goAll(tok); await w.stop(); } };
  const written = (name, wrapper) => run(name, wrapper, async (w, tok) => {   // one written at once, one queued behind it and drained
    await first(w, tok, 'measured1525 first', 'a1');
    w.send({ type: 'chat-input', text: 'measured1525 second', msgId: 'a2' });
    const q2 = await queuedId(w, 'a2');
    goAll(tok);
    await w.until(() => w.all('prompt_end').length >= 2, 12000, 'both turns');
    return { q2, written: ids(w.all('written')), starts: ids(w.all('prompt_start')) };
  });
  const endedBeforeWritten = (name, wrapper) => run(name, wrapper, async (w, tok) => {   // a result ends a prompt still in its context wait
    await first(w, tok, 'a stray one', 'e1');   // the stand-in: after this turn's result, ANOTHER result (ERROR) from the same process
    w.send({ type: 'chat-input', text: 'measured1525 next', msgId: 'e2' });
    const q2 = await queuedId(w, 'e2');
    goOne(tok);   // e1 goes; e2's own ask (at e1's result) is held while the stray result ends it
    await w.until(() => w.all('prompt_end').length >= 2 || w.all('result_unmatched').length >= 1, 12000, 'e1 ended, then the stray result (W2: it closes no prompt in its wait)');
    goAll(tok);
    await w.until(() => says(w).length >= 1 || w.all('prompt_start').length >= 2, 8000, 'e2 said, or written');
    let atRead = null;   // the records as the line was seen at the stand-in: its log is a file, they come by a pipe
    await w.until(() => { if (stdinLines(w) < 2) return false; const n = w.all('written').length; if (atRead === null) { atRead = n; fs.writeFileSync(path.join(ROOT, `w1-${name}`, 'e2-read'), ''); } return n >= 2; }, 8000, 'e2 read by the stand-in, and said written').catch(() => null);
    return { q2, atRead, says: says(w), starts: w.all('prompt_start').map((r) => r.promptId), ends: w.all('prompt_end').map((r) => r.promptId), stdin: stdinLines(w), written: ids(w.all('written')), unmatched: w.all('result_unmatched').map((r) => r.why), endedThenStarted: endedThenStarted(w, 'e2') };
  });
  const [A, AR, B, C, D, E, ER, F] = await Promise.all([
    written('a', WRAPPER), written('ar', NO_WRITTEN),
    run('b', WRAPPER, async (w, tok) => {   // removed
      await first(w, tok, 'measured1525 b1', 'b1');
      w.send({ type: 'chat-input', text: 'measured1525 b2', msgId: 'b2' });
      const q2 = await queuedId(w, 'b2');
      w.send({ type: 'queue-op', op: 'remove', id: q2 });
      await w.until(() => says(w).length >= 1, 8000, 'the removed entry\'s record');
      goAll(tok);
      await w.until(() => w.all('prompt_end').length >= 1, 12000, 'b1\'s turn');
      return { q2, says: says(w) };
    }),
    run('c', WRAPPER, async (w, tok) => {   // Stop: the queued entry, and the prompt still in its wait
      await first(w, tok, 'measured1525 c1', 'c1');
      w.send({ type: 'chat-input', text: 'measured1525 c2', msgId: 'c2' });
      const q2 = await queuedId(w, 'c2');
      w.send({ type: 'interrupt' });
      await w.until(() => says(w).length >= 1, 8000, 'the queued entry\'s record');
      goAll(tok);
      await w.until(() => says(w).length >= 2, 8000, 'the waiting prompt\'s record');
      return { q2, says: says(w), written: w.all('written').length, stdin: stdinLines(w) };
    }),
    run('d', WRAPPER, async (w, tok, wrapper) => {   // a steer over a prompt still in its wait
      await first(w, tok, 'measured1525 d1', 'd1');
      w.send({ type: 'chat-input', text: 'measured1525 d2', msgId: 'd2' });
      const q2 = await queuedId(w, 'd2');
      w.send({ type: 'queue-op', op: 'steer', id: q2 });
      await w.until(() => w.find('queue_op_result', (r) => r.op === 'steer'), 8000, 'the steer taken');
      goAll(tok);
      await w.until(() => says(w).length >= 1 && w.all('written').length >= (wrapper === NO_PUT ? 1 : 2), 12000, 'the steered-over record, the steered line written, then the person\'s own line again');
      if (wrapper === NO_PUT) await w.until(() => w.all('written').length >= 2, 1500, 'a second write (none on today\'s form)').catch(() => null);
      return { q2, says: says(w), written: ids(w.all('written')) };
    }),
    endedBeforeWritten('e', WRAPPER), endedBeforeWritten('er', OLD_MATCH),
    run('f', WRAPPER, async (w, tok) => {   // agy ends while one waits and one is queued
      await first(w, tok, 'measured1525 f1', 'f1');
      w.send({ type: 'chat-input', text: 'measured1525 f2', msgId: 'f2' });
      const q2 = await queuedId(w, 'f2');
      w.child.kill('SIGTERM');   // the wrapper closes agy's input: agy exits by its EOF
      await w.until(() => w.closed, 8000, 'the wrapper ended (its records whole)');
      return { q2, says: says(w), written: w.all('written').length, putBack: w.all('queue_dropped', (r) => r.by === 'exit').flatMap((r) => (r.items || []).map((x) => x.msgId)) };
    }),
  ]);
  // W1's follow (r9985): a drained PEER frame that is not written hands its words back ONCE; a run that rejects is caught and hands back
  const peerScene = (name, wrapper, env) => { const home = path.join(ROOT, `w1-${name}`); fs.mkdirSync(home, { recursive: true }); return startWrapper({ wrapper, env: { HOME: home, ...env } }); };
  const backs = (w) => w.all('peer_result', (r) => r.ok === false).map((r) => r.text);
  const stoppedInWait = (name, wrapper) => (async () => {   // a peer frame steered over a running turn: the restarted agy STALLS before its first word, so the drained frame waits in its sign-in gate — Stop lands there
    const w = peerScene(name, wrapper, { AGY_STUB_SLOW_MS: '1500', AGY_STUB_RESTART_STALL_MS: '8000', AGY_WEBUI_AUTH_GRACE_MS: '60000' });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a slow one', msgId: 'g1' });
      await w.until(() => w.find('prompt_start'), 8000, 'the slow turn written');
      w.send({ type: 'peer-message', text: 'peer words to hand back', fromName: 'session P' });
      const q = await w.until(() => w.all('queue_changed').map((r) => (r.items || []).find((x) => x.kind === 'peer')).find(Boolean), 8000, 'the peer frame queued');
      const nq = w.all('queue_changed').length;
      w.send({ type: 'queue-op', op: 'steer', id: q.id });
      await w.until(() => w.all('queue_changed').slice(nq).some((r) => (r.items || []).length === 0), 8000, 'the frame drained after the restart (into its sign-in wait)');
      w.send({ type: 'interrupt' });
      await w.until(() => says(w).some((x) => x.why === 'stop' && FRAME_ID.isPeerFrameId(x.msgId)), 20000, 'the frame\'s own leaving record (stop), once the stalled agy spoke');
      await w.until(() => backs(w).length >= 2, 1500, 'a hand-back, and no second').catch(() => null);
      return { backs: backs(w), says: says(w) };
    } catch (e) { return { err: e.message }; } finally { await w.stop(); }
  })();
  const rejected = (name, wrapper) => (async () => {   // a peer frame queued behind a running turn, drained after it: its run REJECTS (planted)
    const w = peerScene(name, wrapper, { AGY_STUB_SLOW_MS: '1500' });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a slow one', msgId: 'h1' });
      await w.until(() => w.find('prompt_start'), 8000, 'the slow turn written');
      w.send({ type: 'peer-message', text: 'reject-me words', fromName: 'session R' });
      await w.until(() => w.all('queue_changed').some((r) => (r.items || []).some((x) => x.kind === 'peer')), 8000, 'the peer frame queued');
      await w.until(() => w.find('prompt_end'), 8000, 'the slow turn ended (the frame drained)');
      await w.until(() => backs(w).length >= 1 || w.exited, wrapper === REJECTS_CUT ? 3000 : 8000, 'its hand-back, or the wrapper gone').catch(() => null);
      return { backs: backs(w), exited: !!w.exited, rejectLogged: /queued prompt failed: planted rejection/.test(wlogOf(w)) };
    } catch (e) { return { err: e.message }; } finally { await w.stop(); }
  })();
  const wlogOf = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const steererTakenOut = (name, wrapper) => run(name, wrapper, async (w, tok, wrapper) => {   // r15604: a steer over a prompt in its wait, and the steering message is taken out before that wait ends
    await first(w, tok, 'measured1525 k1', 'k1');
    w.send({ type: 'chat-input', text: 'measured1525 k2', msgId: 'k2' });
    const q2 = await queuedId(w, 'k2');
    for (const op of ['steer', 'remove']) { w.send({ type: 'queue-op', op, id: q2 }); await w.until(() => w.find('queue_op_result', (r) => r.op === op && r.ok), 8000, `the ${op} taken`); }
    goAll(tok);
    await w.until(() => says(w).some((x) => x.why === 'steered-over'), 12000, 'the person\'s own line leaves its wait');
    const wr = await w.until(() => w.find('written'), wrapper === NO_DRAIN ? 1500 : 12000, 'that line written (never, on the form before)').catch(() => null);
    if (wr) await w.until(() => w.find('prompt_end', (r) => r.promptId === wr.promptId), 12000, 'that line\'s own turn ended');   // «once» is read after its own end: a second write would stand by then
    const told = [], from = w.records.findIndex((r) => r.type === 'acp' && r.kind === 'not_written' && r.why === 'steered-over');   // what the hub is told from its leaving on: each NEW list, its start, its write
    let list = null;
    for (const r of w.records.slice(from)) {
      if (r.kind === 'queue_changed') { const l = (r.items || []).map((x) => x.msgId).join() || 'nothing'; if (l !== list) told.push(`listed ${l}`); list = l; }
      else if (r.kind === 'prompt_start') told.push(`started ${r.msgId}`);
      else if (r.kind === 'written') told.push(`written ${r.msgId}`);
    }
    return { q2, says: says(w), written: ids(w.all('written')), told, stdin: stdinLines(w) };
  });
  const [DR, FR, G, GR, H, HR, K, KR] = await Promise.all([
    run('dr', NO_PUT, async (w, tok, wrapper) => {
      await first(w, tok, 'measured1525 d1', 'd1');
      w.send({ type: 'chat-input', text: 'measured1525 d2', msgId: 'd2' });
      const q2 = await queuedId(w, 'd2');
      w.send({ type: 'queue-op', op: 'steer', id: q2 });
      await w.until(() => w.find('queue_op_result', (r) => r.op === 'steer'), 8000, 'the steer taken');
      goAll(tok);
      await w.until(() => says(w).length >= 1 && w.all('written').length >= 1, 12000, 'the steered-over record and the steered line written');
      await w.until(() => w.all('written').length >= 2, 1500, 'a second write (none on today\'s form)').catch(() => null);
      return { q2, says: says(w), written: ids(w.all('written')) };
    }),
    run('fr', NO_PUT, async (w, tok) => {
      await first(w, tok, 'measured1525 f1', 'f1');
      w.send({ type: 'chat-input', text: 'measured1525 f2', msgId: 'f2' });
      await queuedId(w, 'f2');
      w.child.kill('SIGTERM');
      await w.until(() => w.closed, 8000, 'the wrapper ended (its records whole)');
      return { putBack: w.all('queue_dropped', (r) => r.by === 'exit').flatMap((r) => (r.items || []).map((x) => x.msgId)) };
    }),
    stoppedInWait('g', WRAPPER), stoppedInWait('gr', CUT_CHAIN),
    rejected('h', REJECTS), rejected('hr', REJECTS_CUT),
    steererTakenOut('k', WRAPPER), steererTakenOut('kr', NO_DRAIN),
  ]);
  door.close();
  const has = (list, o) => (list || []).some((x) => Object.keys(o).every((k) => (typeof o[k] === 'function' ? o[k](x[k]) : x[k] === o[k])));
  const isP = (v) => /^p\d+-\d+$/.test(String(v || ''));
  ok('«written» at the ONE write: a line written at once names no queue id (null), its msgId and its prompt; one queued behind it names THE queue id the listing held', !A.err && A.written.length === 2 && has([A.written[0]], { queueId: null, msgId: 'a1', promptId: isP }) && has([A.written[1]], { queueId: A.q2, msgId: 'a2', promptId: isP }), A);
  ok('…and each prompt_start carries the same three (queue id, msgId, prompt id)', !A.err && JSON.stringify(A.starts) === JSON.stringify(A.written), A);
  ok('RED CONTROL — the release (no «written» record): nothing says the line was written', !AR.err && AR.written.length === 0, AR);
  ok('REMOVED: the queued entry leaves with «not_written» {its queue id, its msgId, why removed}', !B.err && B.says.length === 1 && has(B.says, { queueId: B.q2, msgId: 'b2', promptId: null, why: 'removed' }), B);
  ok('STOP: the queued entry (why stop) AND the prompt still in its wait (its prompt id, why stop) — nothing written', !C.err && C.says.length === 2 && has(C.says, { queueId: C.q2, msgId: 'c2', promptId: null, why: 'stop' }) && has(C.says, { queueId: null, msgId: 'c1', promptId: isP, why: 'stop' }) && C.written === 0 && C.stdin === 0, C);
  ok('STEERED OVER: the prompt still in its wait leaves (why steered-over, said once); the steered line is written under ITS queue id, THEN the person\'s own line again — back in the queue under its own id, behind the steering message', !D.err && D.says.length === 1 && has(D.says, { queueId: null, msgId: 'd1', promptId: isP, why: 'steered-over' }) && D.written.length === 2 && D.written[0].queueId === D.q2 && D.written[0].msgId === 'd2' && D.written[1].msgId === 'd1' && /^q\d+-\d+$/.test(String(D.written[1].queueId || '')), D);
  ok('RED CONTROL — today\'s form (74f698392: no put-back): the steered-over person\'s line is never written', !DR.err && DR.says.length === 1 && DR.written.length === 1 && DR.written[0].msgId === 'd2', DR);
  ok('STEERED OVER, AND THE STEERING MESSAGE TAKEN OUT BEFORE THE WAIT ENDS (主开发 r15604): the person\'s own line, alone in the queue again, is written by itself — once, under its own id, one line at the stand-in\'s input when its turn has ended — and the hub is told each state in its order: listed, the list empty, started, written', !K.err && K.says.length === 2 && has(K.says, { queueId: K.q2, msgId: 'k2', promptId: null, why: 'removed' }) && has(K.says, { queueId: null, msgId: 'k1', promptId: isP, why: 'steered-over' }) && K.written.length === 1 && K.written[0].msgId === 'k1' && /^q\d+-\d+$/.test(String(K.written[0].queueId || '')) && K.stdin === 1 && K.told.join(' · ') === 'listed k1 · listed nothing · started k1 · written k1', K);
  ok('RED CONTROL — THE STEERING MESSAGE TAKEN OUT BEFORE THE WAIT ENDS, on the form before (no drain after the put-back): the line is listed, and nothing starts or writes it', !KR.err && KR.says.length === 2 && KR.written.length === 0 && KR.stdin === 0 && KR.told.join(' · ') === 'listed k1', KR);
  ok('W2 (主开发 r10251), THE ORDER: a stray result closes NO prompt in its wait — e2, at the held context door when the stand-in\'s second result arrives, is not ended and says nothing; the result is said UNMATCHED (no-written-prompt); e2 is written once, as the next turn', !E.err && E.says.length === 0 && E.unmatched.join() === 'no-written-prompt' && E.written.filter((x) => x.msgId === 'e2').length === 1 && E.stdin === 2, E);
  ok('RED CONTROL — a MUTANT (a result closes the active prompt, written or not; the re-check reads only the exit\'s mark): e2 is ENDED by the stray result in its wait, then STARTED and written after its own end — said by nothing. Its record is held here until the scene has seen the line at the stand-in: ONE stands then, what a scene that waits for the line alone would count', !ER.err && ER.atRead === 1 && ER.says.length === 0 && ER.endedThenStarted === true && ER.written.filter((x) => x.msgId === 'e2').length === 1, ER);
  ok('EXIT: the prompt still in its wait (why exit-while-sending, its prompt id) and the queued entry (why exit), each said ONCE — nothing written — and BOTH person\'s lines go back by the exit\'s own put-back', !F.err && F.says.length === 2 && has(F.says, { queueId: null, msgId: 'f1', promptId: isP, why: 'exit-while-sending' }) && has(F.says, { queueId: F.q2, msgId: 'f2', promptId: null, why: 'exit' }) && F.written === 0 && F.putBack.includes('f1') && F.putBack.includes('f2'), F);
  ok('RED CONTROL — today\'s form (74f698392): the prompt that was waiting is not in the exit\'s put-back — its words are lost', !FR.err && FR.putBack.includes('f2') && !FR.putBack.includes('f1'), FR);
  ok('A DRAINED PEER FRAME stopped in its sign-in wait (steered over a running turn; the restarted agy stalls): its words go back ONCE — one peer_result {ok:false} with them', !G.err && G.backs.length === 1 && G.backs[0] === 'peer words to hand back', G);
  ok('RED CONTROL — today\'s line (74f698392: the drain\'s chain cut by a comment): the same frame\'s words never go back', !GR.err && GR.backs.length === 0, GR);
  ok('A DRAINED RUN THAT REJECTS (planted): the drain catches it — the wrapper says so in its log, stays up, and hands the words back once', !H.err && H.backs.length === 1 && H.backs[0] === 'reject-me words' && !H.exited && H.rejectLogged, H);
  ok('RED CONTROL — today\'s line (the chain cut): the same rejection is caught by nothing — no hand-back', !HR.err && HR.backs.length === 0 && !HR.rejectLogged, HR);
  // W2 (主开发 r10283): THE LIST, ONE PLACE (src/agy-not-written.js) — the wrapper reads its MADE seven there; a reader reads eight
  const list = [...NW.NOT_WRITTEN_MADE], saidWhys = [B, C, D, E, F].flatMap((x) => (x.says || []).map((s) => s.why));
  ok('THE CLOSED LIST (W2, 主开发 r10283): every why these scenes said (six: removed, stop twice, steered-over, exit-while-sending, exit) is one the wrapper MAKES — the census itself (made seven, read eight, one place) and an old record read are pure: the fast half, test-agy-harness ㉖ (r10383 (5))', saidWhys.length === 6 && saidWhys.every((x) => list.includes(x)), { list, saidWhys });
}

console.log('— ㉔ B-f3d9 W1 second follow (主开发 r10015): THE PAIR TABLE — two causes on ONE held wait, the words in exactly ONE place, said once');
{
  // CAUSES that can land on one prompt during ONE held wait: stop, steer (a steer over it), exit, result (a result that ends it), signin
  // (a sign-in that fails). For a PERSON's line and a PEER's frame each: the words end in EXACTLY ONE place — written once, or in the
  // box once, or handed back once — never two and never none, and the leaving is said once. A cell the stand-in cannot form is SAID.
  const http = await import('node:http');
  const waiting = new Map(), holding = new Set();
  const door = http.createServer((req, res) => {
    if (!req.url.startsWith('/api/agent/prompt-context')) { res.writeHead(404); res.end(); return; }
    const tok = String(req.headers.authorization || '').replace(/^Bearer /, ''), go = () => { try { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"context":""}'); } catch { } };
    if (!holding.has(tok)) { go(); return; }
    if (!waiting.has(tok)) waiting.set(tok, []);
    waiting.get(tok).push(go);
  });
  await new Promise((r) => door.listen(0, '127.0.0.1', r));
  const API2 = `http://127.0.0.1:${door.address().port}`;
  const held = (tok) => (waiting.get(tok) || []).length, goOne = (tok) => { const f = (waiting.get(tok) || []).shift(); if (f) f(); };
  const goAll = (tok) => { holding.delete(tok); while (held(tok)) goOne(tok); };
  const P0 = '00000001-0000-4000-8000-000000000001';
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const mut = (n, from, to) => { const f = path.join(MUTBIN, `agy-wrapper-w1t-${n}.js`); fs.writeFileSync(f, anchored(src, from, to, `W1 table ${n}`)); return f; };
  const TODAY_SETTER = mut('setter', '  if ((CANCEL_RANK[p.cancelled] || 0) < CANCEL_RANK[why]) p.cancelled = why;\n', '  p.cancelled = why;\n');   // 12b05ce26: the last cause wins
  const NO_GUARD = mut('noguard', '  if (activePrompt || restarting || !child || !child.stdin?.writable || authFailed || shuttingDown) return;', '  if (activePrompt || restarting || !child) return;');   // 12b05ce26: the drain runs on
  const NO_EMPTY = mut('noempty', '  if (dying.length) publishQueue();', '  void 0;');
  // W2 (r10177): today's put-back — a second Stop boxes the waiting line again (the mark the first set is not read)
  const TODAY_PUTBACK = mut('putback', "      const putBack = [...(activePrompt && !activePrompt.dispatched && activePrompt.cancelled !== 'stop' && theirs(activePrompt) ? [activePrompt] : []), ...dropped.filter(theirs)];", "      const putBack = [...(activePrompt && !activePrompt.dispatched && theirs(activePrompt) ? [activePrompt] : []), ...dropped.filter(theirs)];");
  // W2 (r10177 should, each exit road PLACED): this wrapper's signal waits 6 s for agy before it ends itself — agy's own exit comes first
  // THE TRAIN FORM (r11718 U1 meets W2's roads): the real wrapper now ends ONLY AFTER ITS CLI — at its own signal it closes agy's input
  // and waits for agy's exit (a SIGTERM at its 500 ms bound, a SIGKILL at its last) — so agy's own exit comes first by the product
  // itself: the copy that stretched the old 500 ms grace to 6 s is no longer needed, and its anchor no longer stands
  const LONG_GRACE = WRAPPER;
  const TEXT = { person: 'A-words of the person', peer: 'F-words of the peer' };
  const placesOf = (w, kind) => { const t = TEXT[kind]; return {
    written: w.stub().filter((x) => (x.stdin && String(x.stdin).includes(t)) || (x.authCodeLine && String(x.authCodeLine).includes(t))).length,
    box: w.all('queue_dropped').flatMap((r) => r.items || []).filter((x) => String(x.text || '').includes(t)).length,
    handed: w.all('peer_result', (r) => r.ok === false && String(r.text || '').includes(t)).length,
    said: w.all('not_written', (r) => (kind === 'person' ? r.msgId === 'a' : FRAME_ID.isPeerFrameId(r.msgId))).length } };   // W2: a peer's leaving carries its frame id
  const closed = async (w) => { w.child.kill('SIGTERM'); await w.until(() => w.closed, 8000, 'the wrapper ended (its records whole)'); };
  const steerB = async (w, id = 'b') => { const k = w.all('queue_op_result', (r) => r.op === 'steer').length; w.send({ type: 'chat-input', text: `measured1525 B-words ${id}`, msgId: id }); const q = await w.until(() => w.all('queue_changed').map((r) => (r.items || []).find((x) => x.msgId === id)).find(Boolean), 8000, `${id} queued`); w.send({ type: 'queue-op', op: 'steer', id: q.id }); await w.until(() => w.all('queue_op_result', (r) => r.op === 'steer').length > k, 8000, 'the steer taken'); };
  const act = async (w, cause) => { if (cause === 'steer') { w.steers = (w.steers || 0) + 1; return steerB(w, w.steers === 1 ? 'b' : `b${w.steers}`); } if (cause === 'stop') { const n = w.all('queue_changed').length; w.send({ type: 'interrupt' }); await w.until(() => w.all('queue_changed').length > n || w.all('queue_dropped').length > 0 || w.all('not_written').length > 0, 3000, 'the Stop taken').catch(() => null); } else if (cause === 'steer') await steerB(w); };
  const settle = async (w, kind, expect) => {   // the leaving said, then an absence window for a SECOND place (a write after the steering turn)
    await w.until(() => placesOf(w, kind).said >= 1, 20000, `the ${kind}'s leaving record`).catch(() => null);
    await w.until(() => { const p = placesOf(w, kind); return p.written + p.box + p.handed >= 2; }, 3000, 'a second place (none)').catch(() => null);
  };
  // THE SCENES: a person's line waits at the held context door (door), after a stray result (stray), or in a held sign-in (unauth); a peer's
  // frame waits in a restarted agy's sign-in gate that stalls (stall), in a held sign-in (unauth), or — since B-ea39's peer ask (its train
  // form, 主开发 r10177) — at the held context door after a stray result (door, `kind` 'peer')
  const doorScene = async (name, wrapper, first, second, kind = 'person') => {
    const tok = `vsst_w1t${name}`, home = path.join(ROOT, `w1t-${name}`); fs.mkdirSync(home, { recursive: true }); holding.add(tok);
    const w = startWrapper({ wrapper, env: { HOME: home, AGY_WEBUI_RESUME_ID: P0, VIBESPACE_API: API2, VIBESPACE_SESSION_TOKEN: tok, AGY_WEBUI_CTX_WAIT_MS: '60000' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      if (first === 'result') {
        w.send({ type: 'chat-input', text: 'a stray one', msgId: 'e1' });
        await w.until(() => held(tok) >= 1, 8000, 'e1 in its wait');
        if (kind === 'peer') w.send({ type: 'peer-message', text: TEXT.peer, fromName: 'session F', kind: 'peer' });   // its peer ask is held at the door
        else w.send({ type: 'chat-input', text: `measured1525 ${TEXT.person}`, msgId: 'a' });
        await w.until(() => w.all('queue_changed').some((r) => (r.items || []).some((x) => (kind === 'peer' ? x.kind === 'peer' : x.msgId === 'a'))), 8000, 'A queued');
        goOne(tok);   // e1 goes; A's own ask (at e1's result) is held while the stray result ends it
        await w.until(() => w.all('prompt_end').length >= 2, 12000, 'e1 ended, then A by the stray result');
      } else {
        w.send({ type: 'chat-input', text: `measured1525 ${TEXT.person}`, msgId: 'a' });
        await w.until(() => held(tok) >= 1, 8000, 'A in its context wait');
        await act(w, first);
      }
      if (second === 'exit') await closed(w);
      else {
        await act(w, second); goAll(tok);
        if (first === 'steer' && second === 'steer') await w.until(() => placesOf(w, kind).written >= 1, 15000, 'the line steered over twice written after the steering lines').catch(() => null);
        await settle(w, kind);
      }
      const qs = w.all('queue_changed');
      return { ...placesOf(w, kind), lastQueue: qs.length ? (qs[qs.length - 1].items || []).map((x) => x.msgId) : null };
    } catch (e) { return { err: e.message }; } finally { goAll(tok); await w.stop(); }
  };
  const unauthScene = async (name, wrapper, kind, first, { lines = null } = {}) => {
    const release = path.join(ROOT, `w1t-auth-${name}`); fs.mkdirSync(path.join(ROOT, `w1t-${name}`), { recursive: true });
    const w = startWrapper({ wrapper, env: { HOME: path.join(ROOT, `w1t-${name}`), AGY_STUB_AUTH: 'wait', AGY_STUB_AUTH_WAIT_MS: '20000', AGY_STUB_AUTH_RELEASE: release, AGY_WEBUI_AUTH_GRACE_MS: '600000', ...(lines ? { AGY_STUB_AUTH_DEAF_MS: '600' } : {}) } });   // R1: agy outlives its SIGTERM 600 ms — the gate reads the failure first (the order PLACED)
    try {
      if (lines) {   // R1: two person's lines in flight when the sign-in fails
        for (const [i, t] of lines.entries()) w.send({ type: 'chat-input', text: t, msgId: `l${i + 1}` });
        await w.until(() => w.all('queue_changed').some((r) => (r.items || []).some((x) => x.msgId === 'l2')), 8000, 'the second line queued');
      } else {
        if (kind === 'person') w.send({ type: 'chat-input', text: TEXT.person, msgId: 'a' });
        else w.send({ type: 'peer-message', text: TEXT.peer, fromName: 'session F', kind: 'peer' });
        await w.until(() => w.find('user', (r) => (kind === 'person' ? r.msgId === 'a' : !!r.peer)), 8000, 'the wrapper took it (it waits at the sign-in gate)');
        await act(w, first);
      }
      fs.writeFileSync(release, '');   // the sign-in request: it fails
      const exitedInTime = await w.until(() => w.exited || (lines && w.all('prompt_end').length > 1), 8000, 'the wrapper exit').then(() => !!w.exited, () => false);   // a lap seen: judged at once (a spinning copy is not watched for 8 s)
      await w.until(() => w.closed, 3000, 'its records whole').catch(() => null);
      const out = lines ? { notWritten: w.all('not_written').map((r) => [r.msgId, r.why]), ends: w.all('prompt_end').length, box: w.all('queue_dropped').flatMap((r) => r.items || []).map((x) => x.msgId), exitedInTime } : { ...placesOf(w, kind), exitedInTime };
      return out;
    } catch (e) { return { err: e.message }; } finally { fs.writeFileSync(release, ''); try { w.child.kill('SIGKILL'); } catch { } await w.stop(); }   // a spinning red copy answers no SIGTERM
  };
  const stallScene = async (name, wrapper, first, second) => {   // a peer frame steered over a running turn: the restarted agy stalls before its first word
    fs.mkdirSync(path.join(ROOT, `w1t-${name}`), { recursive: true });
    const w = startWrapper({ wrapper, env: { HOME: path.join(ROOT, `w1t-${name}`), AGY_STUB_SLOW_MS: '1500', AGY_STUB_RESTART_STALL_MS: '8000', AGY_WEBUI_AUTH_GRACE_MS: '60000' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a slow one', msgId: 's0' });
      await w.until(() => w.find('prompt_start'), 8000, 'the slow turn written');
      w.send({ type: 'peer-message', text: TEXT.peer, fromName: 'session F', kind: 'peer' });
      const q = await w.until(() => w.all('queue_changed').map((r) => (r.items || []).find((x) => x.kind === 'peer')).find(Boolean), 8000, 'the frame queued');
      const nq = w.all('queue_changed').length;
      w.send({ type: 'queue-op', op: 'steer', id: q.id });
      await w.until(() => w.all('queue_changed').slice(nq).some((r) => (r.items || []).length === 0), 8000, 'the frame drained into its sign-in wait');
      if (first) await act(w, first);
      if (second === 'exit') await closed(w);
      else { await act(w, second); await settle(w, 'peer'); }
      return { ...placesOf(w, 'peer'), reasons: w.all('peer_result', (r) => r.ok === false).map((r) => String(r.reason || '')) };
    } catch (e) { return { err: e.message }; } finally { await w.stop(); }
  };
  const CAUSES = ['stop', 'steer', 'exit', 'result', 'signin'];
  const why = (kind, a, b) => {   // the cell the stand-in cannot form, said by name
    if (a === 'exit') return 'the exit ends the wrapper: nothing lands after it';
    if (a === 'signin') return 'a failed sign-in ends the wrapper (it stops agy): nothing lands after it';
    if (a === 'result') return 'a result closes only the prompt written to its process (W2, the order): one in its waits is never ended by it';
    if (b === 'result') return 'a result is placed only right after the previous turn\'s own (the stand-in\'s stray turn), before any act of the leg';
    if (a === 'result' && b === 'steer') return 'after a result ended it the prompt is neither queued nor active: a steer cannot land on it';
    if (a === 'result' && b === 'signin') return 'the stray turn\'s agy is signed in: its sign-in cannot fail';
    return null;
  };
  const cells = [];
  // W2 (r10177): THE SAME-CAUSE CELLS — a Stop pressed twice, a steer over a steer — formed for a person's line and a peer's frame
  for (const kind of ['person', 'peer']) for (const a of CAUSES) for (const b of CAUSES) if (a !== b || a === 'stop' || a === 'steer') cells.push({ kind, a, b, named: why(kind, a, b) });
  const run = (c, wrapper = WRAPPER, tag = '') => {
    // ONE name per cell (W2): its door token and its HOME are this name's — «person»[1] and «peer»[1] are both «e», «stop» and «steer»
    // both «st»: the old short name gave four cells one token, and one scene's release let another's held line through
    const name = `${c.kind === 'person' ? 'p' : 'f'}${c.a}${c.b}${tag}`;
    if (c.kind === 'person') return c.b === 'signin' ? unauthScene(name, wrapper, 'person', c.a) : doorScene(name, wrapper, c.a, c.b);
    return c.b === 'signin' ? unauthScene(name, wrapper, 'peer', c.a) : c.a === 'result' ? doorScene(name, wrapper, c.a, c.b, 'peer') : stallScene(name, wrapper, c.a, c.b);
  };
  const formed = cells.filter((c) => !c.named);
  const results = [];
  for (let i = 0; i < formed.length; i += 7) results.push(...await Promise.all(formed.slice(i, i + 7).map((c) => run(c))));
  const pick = (k, a, b) => formed.findIndex((c) => c.kind === k && c.a === a && c.b === b);
  const [SETTER_RED, R1, R1R, R4R] = await Promise.all([
    run(formed[pick('person', 'stop', 'steer')], TODAY_SETTER, 'r'),
    unauthScene('r1', WRAPPER, 'person', null, { lines: ['L1-words', 'L2-words'] }), unauthScene('r1r', NO_GUARD, 'person', null, { lines: ['L1-words', 'L2-words'] }),
    run(formed[pick('person', 'steer', 'exit')], NO_EMPTY, 'q')]);
  // W2 (r10177): the required red, and EACH EXIT ROAD PLACED — the hand-back's own words say which road said it
  const [PUTBACK_RED, ROAD_AGY, ROAD_SIGNAL] = await Promise.all([
    run(formed[pick('person', 'stop', 'stop')], TODAY_PUTBACK, 'pb'),
    (async () => {   // agy's OWN exit first: a peer's frame held at the context door; this wrapper's signal waits for agy (U1), agy ends on its closed input at once
      const tok = 'vsst_w2roadagy', home = path.join(ROOT, 'w2-road-agy'); fs.mkdirSync(home, { recursive: true }); holding.add(tok);
      const w = startWrapper({ wrapper: LONG_GRACE, env: { HOME: home, AGY_WEBUI_RESUME_ID: P0, VIBESPACE_API: API2, VIBESPACE_SESSION_TOKEN: tok, AGY_WEBUI_CTX_WAIT_MS: '60000' } });
      try {
        await w.until(() => w.find('session'), 8000, 'session');
        w.send({ type: 'peer-message', text: TEXT.peer, fromName: 'session F', kind: 'peer' });
        await w.until(() => held(tok) >= 1, 8000, 'the frame in its context wait');
        await closed(w);
        return { ...placesOf(w, 'peer'), reasons: w.all('peer_result', (r) => r.ok === false).map((r) => String(r.reason || '')) };
      } catch (e) { return { err: e.message }; } finally { goAll(tok); await w.stop(); }
    })(),
    stallScene('w2roadsig', WRAPPER, null, 'exit'),   // the wrapper's SIGNAL with a stalled agy: the restarted agy stalls 8 s; under U1 the wrapper ends it at its 500 ms bound (SIGTERM), then ends
  ]);
  door.close();
  // the one place a cell's words end in: a peer's are handed back; a person's go to the box — save a line steered over twice, which goes
  // back BEHIND the steering lines and is written (r10015 R5)
  const placeOf = (c) => (c.kind === 'peer' ? 'handed' : c.a === 'steer' && c.b === 'steer' ? 'written' : 'box');
  const place = (kind) => (kind === 'person' ? 'box' : 'handed');
  const one = (r, c) => !!r && !r.err && r[placeOf(c)] === 1 && r.written + r.box + r.handed === 1 && r.said === 1;
  console.log('    THE TABLE (cause, then cause; the person\'s words / the peer\'s): ' + cells.map((c) => `${c.kind} ${c.a}→${c.b}: ${c.named ? 'NOT FORMED — ' + c.named : 'formed'}`).join(' · '));
  formed.forEach((c, i) => ok(`${c.kind}'s ${c.kind === 'person' ? 'line' : 'frame'} — ${c.a}, then ${c.b}: its words in EXACTLY ONE place (${placeOf(c)}), never written twice, never lost; its leaving said ONCE`, one(results[i], c), results[i]));
  ok('RED CONTROL — today\'s put-back (W2, 主开发 r10177): a Stop pressed twice inside one held wait — the same line in the box TWICE', !PUTBACK_RED.err && PUTBACK_RED.box === 2, PUTBACK_RED);
  ok('EXIT ROAD ONE PLACED (W2): agy\'s own exit comes first (the real wrapper ends only after its CLI, r11718 U1) — a peer\'s frame waiting at the context door is handed back ONCE with agy\'s exit in its words, said once', !ROAD_AGY.err && ROAD_AGY.handed === 1 && ROAD_AGY.said === 1 && ROAD_AGY.written === 0 && ROAD_AGY.reasons.length === 1 && /^Antigravity exited \((?!SIGTERM)/.test(ROAD_AGY.reasons[0]), ROAD_AGY);
  // THE TRAIN FORM (r11718 U1 meets W2's road two): the wrapper's signal never ends it before a LIVING CLI any more; with agy stalled it
  // ends agy at its own bound (SIGTERM at 500 ms) and only then itself — the frame goes back ONCE with agy's exit BY THAT SIGNAL in its
  // words. The words «the session ended before it was delivered» stay for a signal that finds no CLI living (endAfterChild)
  ok('EXIT ROAD TWO PLACED (W2, as U1 has it): this wrapper\'s signal with agy stalled 8 s — the wrapper ends agy at its bound (SIGTERM) and then itself; the frame waiting in the stalled sign-in gate is handed back ONCE with agy\'s exit by that signal in its words, said once', !ROAD_SIGNAL.err && ROAD_SIGNAL.handed === 1 && ROAD_SIGNAL.said === 1 && ROAD_SIGNAL.written === 0 && ROAD_SIGNAL.reasons.length === 1 && /^Antigravity exited \(SIGTERM\)/.test(ROAD_SIGNAL.reasons[0]), ROAD_SIGNAL);
  ok('RED CONTROL — today\'s setter (12b05ce26: the last cause wins): a person\'s line Stopped, then a steer in the same wait — its words in the box AND written to agy', !SETTER_RED.err && SETTER_RED.box === 1 && SETTER_RED.written === 1, SETTER_RED);
  ok('THE ONE SETTER: the wrapper writes a prompt\'s cancel mark in ONE place (markCancelled, its rank: a Stop is never replaced)', (src.match(/\.cancelled = /g) || []).length === 1 && /function markCancelled\(p, why\) \{[^}]*p\.cancelled = why;/.test(src.replace(/\n/g, ' ')), (src.match(/[^\n]*\.cancelled = [^\n]*/g) || []));
  ok('(R1) two person\'s lines in flight when the sign-in fails: NO lap of put-backs — each said once (2 records), both in the exit\'s own put-back, one prompt_end, the wrapper ends', !R1.err && R1.exitedInTime && R1.notWritten.length === 2 && R1.box.includes('l1') && R1.box.includes('l2') && R1.ends <= 1, R1);
  ok('RED CONTROL — 12b05ce26\'s drain (no stop while signed out): the lines lap — a line run again after the failure (more prompt ends than one), more leaving records, or a wrapper that spins past its end', !!R1R && !R1R.err && (!R1R.exitedInTime || (R1R.notWritten || []).length > 2 || R1R.ends > 1), R1R);
  const T4 = results[pick('person', 'steer', 'exit')];
  ok('(R4) at the exit the queue is said EMPTY: the last listing names no line that is gone', !!T4 && !T4.err && Array.isArray(T4.lastQueue) && T4.lastQueue.length === 0, T4 && T4.lastQueue);
  ok('RED CONTROL — 12b05ce26\'s exit (no empty listing): the last listing still names the lines', !R4R.err && Array.isArray(R4R.lastQueue) && R4R.lastQueue.length > 0, R4R && R4R.lastQueue);
}

console.log('— ㉕ B-f3d9 W2 (主开发 r9903 / r10251): a result\'s match, BY ORDER — the echo «seen», usage given to no turn said, one id per frame, one record per error step');
{
  // THE CONTEXT DOOR of this section (as ㉔'s): while a scene's token is HELD its prompt-context asks wait; the stop-check answers «no»
  const http = await import('node:http');
  const heldAsks = new Map(), holding = new Set();
  const door = http.createServer((req, res) => {
    const answer = (body) => { try { res.writeHead(200, { 'content-type': 'application/json' }); res.end(body); } catch { } };
    if (req.url.startsWith('/api/agent/stop-check')) { answer('{"block":false}'); return; }
    if (!req.url.startsWith('/api/agent/prompt-context')) { res.writeHead(404); res.end(); return; }
    const tok = String(req.headers.authorization || '').replace(/^Bearer /, ''), go = () => answer('{"context":""}');
    if (!holding.has(tok)) { go(); return; }
    if (!heldAsks.has(tok)) heldAsks.set(tok, []);
    heldAsks.get(tok).push(go);
  });
  await new Promise((r) => door.listen(0, '127.0.0.1', r));
  const API = `http://127.0.0.1:${door.address().port}`;
  const nHeld = (tok) => (heldAsks.get(tok) || []).length, goOne = (tok) => { const f = (heldAsks.get(tok) || []).shift(); if (f) f(); };
  const goAll = (tok) => { holding.delete(tok); while (nHeld(tok)) goOne(tok); };
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const mut = (n, from, to) => { const f = path.join(MUTBIN, `agy-wrapper-w2-${n}.js`); fs.writeFileSync(f, anchored(src, from, to, `W2 ${n}`)); return f; };
  const OLD_MATCH = mut('oldmatch', W2_MATCH, ANY_ACTIVE_MATCH);   // a mutant: a result closes the active prompt, written or not
  // r10383 (5): the reds of the not-final cell (9c9ae63af's rung put back) and of the another-conversation clause (cut); (1): the
  // transcript turn given as the spend no turn takes (the line the must cured)
  const KEEP_NOTFINAL = mut('notfinal', "    const unmatched = !p || !p.dispatched ? 'no-written-prompt'", "    const unmatched = st === 'WAITING' || st === 'RUNNING' ? 'not-final'\n      : !p || !p.dispatched ? 'no-written-prompt'");
  const NO_OTHERCONV = mut('nootherconv', "      : r.conversation_id && meta.sessionId && String(r.conversation_id) !== String(meta.sessionId) ? 'another-conversation' : null;", '      : null;');
  // the tiny follow (r10468): the foreign total taken as this conversation's (the branch cut); the turn-open mark cleared by ANY result
  const NO_FOREIGN = mut('noforeign', "    const foreign = unmatched === 'another-conversation';", '    const foreign = false;');
  const TURN_CLEAR_ANY = mut('turnclearany', '    const r = ev.result || {};\n', '    const r = ev.result || {};\n    if (from) turnOpenOn.delete(from);\n');
  const USAGE_TURN = mut('usageturn', 'unattributed: d ? { ...d, calls: null } : {} });', 'unattributed: u.turn ? { ...u.turn } : {} });');
  const NO_ID = mut('noid', "record('user', { msgId: frameId,", "record('user', { msgId: '',");   // today's peer «user» record: no id
  // the measured conversation: the 1.5.25 replay's result names it, so a scene that writes a measured line resumes it (as ㉓'s and ㉔'s do)
  const P0 = '00000001-0000-4000-8000-000000000001';
  const plain = async (name, fn, env = {}, wrapper = WRAPPER) => { fs.mkdirSync(path.join(ROOT, `w2-${name}`), { recursive: true }); const w = startWrapper({ wrapper, env: { HOME: path.join(ROOT, `w2-${name}`), AGY_WEBUI_RESUME_ID: P0, ...env } }); try { await w.until(() => w.find('session'), 8000, 'session'); return await fn(w); } catch (e) { return { err: e.message }; } finally { await w.stop(); } };
  // the stand-in's second result (an ERROR «interrupted», after its turn's own) while the next line waits at the held context door
  const strayScene = async (name, wrapper, env = {}) => {
    const tok = `vsst_w2${name}`, home = path.join(ROOT, `w2-${name}`); fs.mkdirSync(home, { recursive: true }); holding.add(tok);
    const w = startWrapper({ wrapper, env: { HOME: home, AGY_WEBUI_RESUME_ID: P0, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: tok, AGY_WEBUI_CTX_WAIT_MS: '60000', ...env } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'a stray one', msgId: 'e1' });
      await w.until(() => nHeld(tok) >= 1, 8000, 'e1 in its wait');
      w.send({ type: 'chat-input', text: 'measured1525 the next line', msgId: 'a' });
      await w.until(() => w.all('queue_changed').some((r) => (r.items || []).some((x) => x.msgId === 'a')), 8000, 'the next line queued');
      goOne(tok);   // e1 is written; its result ends it; the next line's own ask is held while the stand-in's second result arrives
      await w.until(() => w.all('result_unmatched').length >= 1 || w.all('prompt_end').length >= 2, 12000, 'the second result read');
      goAll(tok);
      await w.until(() => w.all('prompt_end').length >= 2 && w.all('usage').length >= 3, 12000, 'the next line\'s turn, and three usage records').catch(() => null);
      return { unmatched: w.all('result_unmatched'), says: w.all('not_written', (r) => r.msgId === 'a'), written: w.all('written', (r) => r.msgId === 'a').length, ends: w.all('prompt_end').map((r) => r.stopReason),
        errors: w.all('notice', (r) => r.noticeKind === 'agent-error').map((r) => r.text), usage: w.all('usage'), endedThenStarted: endedThenStarted(w, 'a') };
    } catch (e) { return { err: e.message }; } finally { goAll(tok); await w.stop(); }
  };
  const peerScene = (name, wrapper) => plain(name, async (w) => {
    w.send({ type: 'peer-message', text: 'peer words w2', fromName: 'session W', kind: 'peer' });
    await w.until(() => w.find('written'), 8000, 'the frame written');
    const idle = { user: (w.find('user', (r) => !!r.peer) || {}).msgId, written: w.find('written').msgId, start: (w.find('prompt_start') || {}).msgId };
    await w.until(() => w.find('prompt_end'), 8000, 'its turn');
    w.send({ type: 'chat-input', text: 'a slow one', msgId: 'w2slow' });
    await w.until(() => w.all('prompt_start').length >= 2, 8000, 'the slow turn written');
    w.send({ type: 'peer-message', text: 'queued peer words w2', fromName: 'session W', kind: 'peer' });
    const item = await w.until(() => w.all('queue_changed').map((r) => (r.items || []).find((x) => x.kind === 'peer')).find(Boolean), 8000, 'the frame queued');
    const queuedUser = w.all('user', (r) => !!r.peer)[1] || {};
    return { idle, queued: { item: item.msgId, user: queuedUser.msgId } };
  }, { AGY_STUB_SLOW_MS: '1200' }, wrapper);
  const otherconvScene = (name, wrapper) => plain(name, async (w) => {   // a plain turn; then one whose own result names ANOTHER conversation: unmatched, open until a Stop — its process writes late words as it ends («sigerr»)
    w.send({ type: 'chat-input', text: 'a plain one', msgId: 'oc0' });
    await w.until(() => w.find('prompt_end') && w.all('usage').length >= 1, 8000, 'the plain turn, and its usage');
    w.send({ type: 'chat-input', text: 'an otherconv sigerr one', msgId: 'oc' });
    await w.until(() => w.find('result_unmatched') || w.all('prompt_end').length >= 2, 8000, 'the result read');
    await new Promise((r) => setTimeout(r, 400));   // a BOUND, not a proof: an absence read after it (r10383 (5))
    const endsBefore = w.all('prompt_end').length;
    w.send({ type: 'interrupt' });
    await w.until(() => w.all('prompt_end').length > endsBefore, 8000, 'the Stop ends the turn').catch(() => null);
    await new Promise((r) => setTimeout(r, 600));   // a BOUND for the stopped process's late words (said within it, or never)
    const qs = w.all('queue_changed');
    return { unmatched: w.all('result_unmatched').map((r) => [r.why, r.conversation]), endsBefore, stopEnds: w.all('prompt_end').slice(endsBefore).map((r) => r.stopReason), waiting: qs.length ? (qs[qs.length - 1].items || []).length : 0,
      usage: w.all('usage').map((r) => ({ total: r.total || null, un: r.unattributed || null })), late: w.all('notice', (r) => r.noticeKind === 'agy-error').length };
  }, {}, wrapper);
  const notfinalScene = (name, wrapper) => plain(name, async (w) => {   // a RUNNING result before the turn's own (r10383 (2): judged like any status)
    w.send({ type: 'chat-input', text: 'a notfinal one', msgId: 'nf' });
    await w.until(() => w.find('prompt_end') && w.find('result_unmatched'), 8000, 'its turn ended, and the result after it read');
    const end = w.find('prompt_end') || {};
    return { unmatched: w.all('result_unmatched').map((r) => [r.why, r.status]), ends: w.all('prompt_end').map((r) => r.stopReason), endStatus: end.error ? end.error.status : null };
  }, {}, wrapper);
  const [S1, S2, S2R, S3, S3R, S4, S4R, S5, S5R, S6, TX, TXR, S3F, S3T] = await Promise.all([
    plain('one', async (w) => {   // the one written prompt: its result closes it; agy's input step after the write is its «seen»
      w.send({ type: 'chat-input', text: 'measured1525 w2 one', msgId: 'w2a' });
      await w.until(() => w.find('prompt_end'), 8000, 'its turn');
      return { seen: w.all('seen'), start: (w.find('prompt_start') || {}).promptId, ends: w.all('prompt_end').map((r) => r.stopReason), unmatched: w.all('result_unmatched').length };
    }),
    strayScene('stray', WRAPPER), strayScene('strayr', OLD_MATCH),
    otherconvScene('otherconv', WRAPPER), otherconvScene('otherconvr', NO_OTHERCONV),
    notfinalScene('notfinal', WRAPPER), notfinalScene('notfinalr', KEEP_NOTFINAL),
    peerScene('peerid', WRAPPER), peerScene('peeridr', NO_ID),
    plain('errstep', async (w) => {   // an error step (ACTIVE, then DONE — one index): ONE record, no words, no notice of its own
      w.send({ type: 'chat-input', text: 'an errstep one', msgId: 'es' });
      await w.until(() => w.find('prompt_end'), 8000, 'its turn');
      return { recs: w.all('step_error'), start: (w.find('prompt_start') || {}).promptId, notices: w.all('notice').map((r) => String(r.text || '')) };
    }),
    strayScene('straytx', WRAPPER, { AGY_STUB_TRANSCRIPT: '1' }), strayScene('straytxr', USAGE_TURN, { AGY_STUB_TRANSCRIPT: '1' }),
    otherconvScene('otherconvf', NO_FOREIGN), otherconvScene('otherconvt', TURN_CLEAR_ANY),
  ]);
  door.close();
  ok('W2 ONE WRITTEN PROMPT: its own result closes it (end_turn), nothing unmatched; agy\'s input step after the write is its witness «seen» — tied by ORDER, its prompt\'s id', !S1.err && S1.ends.join() === 'end_turn' && S1.unmatched === 0 && S1.seen.length === 1 && S1.seen[0].promptId === S1.start && S1.seen[0].tiedBy === 'order', S1);
  ok('W2 A STRAY RESULT (no written prompt): said UNMATCHED by name (no-written-prompt, ERROR) and its notice says so; it closes nothing — the line waiting at the door is NOT ended (nothing said) and is written once', !S2.err && S2.unmatched.length === 1 && S2.unmatched[0].why === 'no-written-prompt' && S2.unmatched[0].status === 'ERROR' && S2.says.length === 0 && S2.written === 1 && S2.errors.join() === 'Antigravity: interrupted (a result that closed no turn)', S2);
  const u = (S2.usage || []), [u0, uU, u1] = u;   // in result order: e1's own, the stand-in's second (unmatched), the next line's
  ok('W2 USAGE — NOTHING LOST: the unmatched result\'s spend is given to NO turn (turn null, said `unattributed`), the running total counts it ONCE: the next turn\'s own figure starts after it (total after − total before = the unmatched spend + the next turn\'s)', !S2.err && u.length === 3 && !uU.turn && !!uU.unattributed && typeof uU.unattributed === 'object' && uU.unattributed.total > 0 && !u0.unattributed && !u1.unattributed && !!u1.turn
    && u1.total.total - u0.total.total === (uU.unattributed.total || 0) + u1.turn.total && u1.turn.total === u1.total.total - uU.total.total, u.map((r) => ({ total: r.total && r.total.total, turn: r.turn && r.turn.total, un: r.unattributed })));
  // r10383 (1), THE MUST: WITH a transcript (production always has one) the spend given to no turn is still the MOVE OF THE TOTAL
  const txOf = (X) => { const [a, b] = X.usage || []; return { un: b && b.unattributed ? b.unattributed.total : null, delta: a && b ? b.total.total - a.total.total : null, transcriptTurn: a && a.turn ? a.turn.total : null }; };
  const tx = txOf(TX), txr = txOf(TXR);
  ok('W2\'s follow (主开发 r10383 (1)), WITH A TRANSCRIPT: the spend given to no turn is the move of the running total (43), never the transcript\'s turn', !TX.err && tx.delta === 43 && tx.un === tx.delta, tx);
  ok('RED CONTROL — the transcript turn given as that spend (9c9ae63af): it says the last turn\'s spend again', !TXR.err && txr.un !== null && txr.un !== txr.delta, txr);
  ok('RED CONTROL — a MUTANT (a result closes the active prompt, written or not): the stand-in\'s second result ENDS the waiting line in its wait (an error end), and the line is then STARTED and written after its own end — said by nothing', !S2R.err && S2R.says.length === 0 && S2R.ends[1] === 'error' && S2R.endedThenStarted === true && S2R.written === 1, S2R);
  ok('W2 ANOTHER CONVERSATION\'s result: unmatched by name (another-conversation, the id it named), it closes nothing — the turn stays open; the person\'s Stop then ENDS it (cancelled) and leaves nothing waiting (r10383 (5))', !S3.err && S3.unmatched.length === 1 && S3.unmatched[0][0] === 'another-conversation' && S3.unmatched[0][1] === 'ffffffff-0000-4000-8000-00000000ffff' && S3.endsBefore === 1 && S3.stopEnds.join() === 'cancelled' && S3.waiting === 0, S3);
  ok('THE FOREIGN TOTAL (the tiny follow, 主开发 r10468 (2)): another conversation\'s result gives NO figure to no turn (said «not counted here») and the total kept for the next turn stays the plain turn\'s', !S3.err && S3.usage.length === 2 && JSON.stringify(S3.usage[1].total) === JSON.stringify(S3.usage[0].total) && !!S3.usage[1].un && S3.usage[1].un.foreign === true && S3.usage[1].un.total === undefined, S3.usage);
  ok('RED CONTROL — the foreign branch cut (9b8c844f9): the other conversation\'s total becomes this one\'s and its difference a spend given to no turn', !S3F.err && S3F.usage.length === 2 && JSON.stringify(S3F.usage[1].total) !== JSON.stringify(S3F.usage[0].total) && !!S3F.usage[1].un && typeof S3F.usage[1].un.total === 'number', S3F.usage);
  ok('THE TURN-OPEN MARK (r10383 (3), its red asked by r10468 (3)): an unmatched result leaves the turn open on its process — the Stop\'s restart arms no late error, and the stopped process\'s late words are said nowhere', !S3.err && S3.late === 0, { late: S3.late });
  ok('RED CONTROL — the mark cleared by ANY result (a mutant): the same late words are said as a notice (the stopped process «replaced after its turn»)', !S3T.err && S3T.late === 1, { late: S3T.late });
  ok('RED CONTROL — the another-conversation clause cut: the same result CLOSES the turn before any Stop', !S3R.err && S3R.endsBefore === 2 && S3R.unmatched.length === 0, S3R);
  ok('W2\'s follow (主开发 r10383 (2)), RUNNING — NO vendor sentence names it not final and no run measured it: the release\'s behaviour stands — it ENDS the written turn as an error with its words; the turn\'s own result after it closes nothing (no-written-prompt)', !S4.err && S4.ends.join() === 'error' && S4.endStatus === 'RUNNING' && S4.unmatched.length === 1 && S4.unmatched[0].join() === 'no-written-prompt,SUCCESS', S4);
  ok('RED CONTROL — 9c9ae63af\'s not-final rung put back: RUNNING closes nothing, the turn waits for its own result (left open it would wait for a Stop)', !S4R.err && S4R.ends.join() === 'end_turn' && S4R.unmatched.some((u) => u[0] === 'not-final'), S4R);
  ok('W2 ONE ID PER FRAME: a peer\'s frame carries ONE id — its «user» record, its prompt start, its «written»; a queued one\'s queue item the same — the prefix the one constant (src/agy-frame-id.js)', !S5.err && FRAME_ID.isPeerFrameId(S5.idle.user) && S5.idle.written === S5.idle.user && S5.idle.start === S5.idle.user && FRAME_ID.isPeerFrameId(S5.queued.user) && S5.queued.item === S5.queued.user && S5.queued.user !== S5.idle.user, S5);
  ok('RED CONTROL — today\'s peer «user» record (no id): the card cannot join its row (its record\'s id empty while «written» carries one)', !S5R.err && S5R.idle.user === '' && FRAME_ID.isPeerFrameId(S5R.idle.written), S5R);
  ok('W2 THE ERROR STEP: ONE record {sessionId, step, promptId, at} for a step agy updated twice (ACTIVE, then DONE) — no words (the stream gives none), no notice of the wrapper\'s own', !S6.err && S6.recs.length === 1 && Number.isInteger(S6.recs[0].step) && S6.recs[0].promptId === S6.start && !!S6.recs[0].sessionId && Number.isFinite(S6.recs[0].at) && !S6.notices.some((x) => /error step/i.test(x)), S6);
  // THE PREFIX IS ONE CONSTANT: a pure text pin — in the fast half, test-agy-harness ㉖ (r10383 (5))
  // THE PAGE's FEED (the normalizer the bar reads): the last turn's figure KEPT, the spend given to no turn carried beside it — SAID, never folded
  const mm = new AcpMessageManager('agy');
  const T0 = { input: 10, output: 5, thinking: 0, cacheRead: 0, total: 15 };
  mm.processLive({ type: 'acp', kind: 'usage', sessionId: 's', total: { input: 10, output: 5, thinking: 0, cacheRead: 0, total: 15 }, turn: T0, last: null, durationSeconds: 2 });
  mm.processLive({ type: 'acp', kind: 'usage', sessionId: 's', total: { input: 13, output: 6, thinking: 0, cacheRead: 0, total: 19 }, turn: null, last: null, durationSeconds: null, unattributed: { input: 3, output: 1, thinking: 0, cacheRead: 0, total: 4 } });
  const st = mm._status;
  ok('W2 THE PAGE\'s FEED: after a result that closed no turn the normalizer keeps the last turn\'s own figure and time, counts the total once (19), and carries the spend given to no turn (4) — the bar says it beside the turn\'s figure', !!st.turnUsage && st.turnUsage.total === 15 && st.turnMs === 2000 && !!st.totalUsage && st.totalUsage.total_tokens === 19 && !!st.unattributed && st.unattributed.total === 4, { turn: st.turnUsage, ms: st.turnMs, total: st.totalUsage, un: st.unattributed });
}

console.log('— ㉘ r11718 U1 (the memo\'s unit 6): the wrapper ends ONLY AFTER ITS CLI, and «confirmed» comes from the CLI\'s own init');
{
  const metaOf = (w) => { try { return JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { return null; } };
  const aliveP = (pid) => { if (!(pid > 0)) return false; try { process.kill(pid, 0); return true; } catch { return false; } };
  {
    // a CLI that IGNORES the polite signal (the stand-in, its input closed, waits 60 s and ignores SIGTERM): the wrapper is NOT gone while it lives,
    // SIGKILL ends it at the wrapper's bound (a suite's seam: 1.5 s), and the wrapper exits only then — no program left
    const w = startWrapper({ env: { AGY_STUB_EXIT_DELAY_MS: '60000', AGY_WEBUI_END_KILL_MS: '1500' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      // the side file names the CLI 200 ms after its start (scheduleMeta): the leg waits on that fact, never on a guess
      const cliPid = await w.until(() => (metaOf(w) || {}).childPid, 8000, 'the side file names its CLI');
      const t0 = Date.now(); try { w.child.kill('SIGTERM'); } catch { }
      await sleep(900);
      const stillAt900 = w.exited === null && aliveP(cliPid);
      await w.until(() => w.exited, 8000, 'the wrapper ends after its CLI').catch(() => null);
      const m = metaOf(w);
      ok('㉘ a CLI that ignores SIGTERM: the wrapper is NOT gone while it lives, SIGKILL ends it at the bound, the wrapper exits only after it — no program left (RED at 966ab8050: the wrapper exits 500 ms after its signal and leaves its CLI alive)',
        stillAt900 && !!w.exited && !aliveP(cliPid) && !!m && !!m.cliEnd && m.cliEnd.signal === 'SIGKILL' && m.cliEnd.pid === cliPid && w.exited.at >= t0 + 1400, { stillAt900, exited: w.exited && w.exited.at - t0, cliAlive: aliveP(cliPid), cliEnd: m && m.cliEnd });
    } finally { await w.stop(); }
  }
  {
    // THE USUAL END (a CLI that ends on its input's close, as the walks measured): the wrapper ends at its CLI's exit, under a second; its
    // first record says it ends after its CLI
    const w = startWrapper({ env: {} });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      const first = metaOf(w);
      const t0 = Date.now(); try { w.child.kill('SIGTERM'); } catch { }
      await w.until(() => w.exited, 5000, 'the wrapper ends').catch(() => null);
      const m = metaOf(w);
      ok('㉘ the usual end: a CLI that ends on its input\'s close — the wrapper ends at its exit, under a second, and its side file said endsAfterChild from its first record (RED at 966ab8050: no such field)',
        !!first && first.endsAfterChild === true && !!w.exited && w.exited.at - t0 < 1000 && !!m && !!m.cliEnd && m.cliEnd.signal === null, { first: first && first.endsAfterChild, ms: w.exited && w.exited.at - t0, cliEnd: m && m.cliEnd });
    } finally { await w.stop(); }
  }
  const ASKED = 'a11b2c3d-0000-4000-8000-0000000000e1';
  const confirmedOf = async (wrapper, env) => {
    const w = startWrapper({ wrapper, env: { AGY_WEBUI_RESUME_ID: ASKED, ...env } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      // r11870: waits on the FACT — the init's own write landed (its model key in the side file: confirmed rides that write), never a fixed time
      await w.until(() => { const m = metaOf(w); return !!m && !!m.agy && Object.prototype.hasOwnProperty.call(m.agy, 'model'); }, 8000, 'the init\'s own write').catch(() => null);
      const m = metaOf(w);
      return { meta: m && m.confirmed, rec: w.all('session', (r) => r.how === 'confirmed').map((r) => r.sessionId) };
    } finally { await w.stop(); }
  };
  const yes = await confirmedOf(WRAPPER, {});
  ok('㉘ «confirmed»: the CLI\'s own init names the id it was asked to open — the side file and a session record (how confirmed) say it (RED at 966ab8050: never written)',
    !!yes.meta && yes.meta.id === ASKED && yes.rec.length >= 1 && yes.rec.every((id) => id === ASKED), yes);
  const other = await confirmedOf(WRAPPER, { AGY_STUB_INIT_OTHER: '1' });
  ok('㉘ an init that names ANOTHER id is never «confirmed» (no field, no record)', !other.meta && other.rec.length === 0, other);
  const ANY = path.join(MUTBIN, 'agy-wrapper-u1-confirms-any.js');
  fs.writeFileSync(ANY, editAnchor(fs.readFileSync(WRAPPER, 'utf8'), 'if (asked && from && from === child && ev.conversation_id === asked) {', 'if (asked && from && from === child) {', 'data/bin/agy-wrapper.js'));
  const any = await confirmedOf(ANY, { AGY_STUB_INIT_OTHER: '1' });
  ok('㉘ NEGATIVE CONTROL: a copy that confirms whatever id the init names reads «confirmed» on ANOTHER id — red by name', !!any.meta, any);
  // r11724 (a): a confirmed fact is THIS CLI's alone — a restart whose NEW CLI names another id leaves nothing confirmed (the old word dropped at the start)
  const restartOther = async (wrapper) => {
    const dir = fs.mkdtempSync(path.join(ROOT, 'w-')), flag = path.join(dir, 'other-now');
    const w = startWrapper({ wrapper, dir, env: { AGY_WEBUI_RESUME_ID: ASKED, AGY_STUB_INIT_OTHER_IF: flag } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      const before = await w.until(() => (metaOf(w) || {}).confirmed, 5000, 'confirmed by the first CLI').catch(() => null);
      fs.writeFileSync(flag, '1');
      const n0 = w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length;
      w.send({ type: 'set-model', model: 'gemini-3.8-flash-medium' });
      await w.until(() => w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length > n0, 8000, 'the restart\'s new CLI').catch(() => null);
      await sleep(600);   // its init read and the meta written (200 ms after)
      const m = metaOf(w);
      return { before: !!before, after: m && m.confirmed ? m.confirmed : null, childPid: m && m.childPid };
    } finally { await w.stop(); }
  };
  const ro = await restartOther(WRAPPER);
  ok('㉘ r11724: a restart whose new CLI names ANOTHER id is not confirmed — the first CLI\'s word is dropped at the new start', ro.before && ro.after === null, ro);
  const KEEPS = path.join(MUTBIN, 'agy-wrapper-u1-keeps-confirmed.js');
  // (r11870 C4 drops the word too where the new CLI's init names another id: the copy keeps it on both roads, so r11724 (a)'s own red shows)
  fs.writeFileSync(KEEPS, editAnchor(editAnchor(fs.readFileSync(WRAPPER, 'utf8'), "  delete meta.confirmed;   // r11724 (a)", "  void 0;   // r11724 (a)", 'data/bin/agy-wrapper.js'), "      delete meta.confirmed;   // r11870 C4", "      void 0;   // r11870 C4", 'data/bin/agy-wrapper.js'));
  const rk = await restartOther(KEEPS);
  ok('㉘ NEGATIVE CONTROL (r11724): a copy that keeps the old word across its restart stands «confirmed» for a CLI that never said it — red by name', !!rk.after && rk.after.pid !== rk.childPid, rk);
}

console.log('— ㉙ r11718 U2 (L1): once the wrapper ends, NOTHING is written to its CLI — a line taken after its signal comes back; and U1\'s round\'s cures (r11870 C1, C4)');
{
  // the wrapper's own signal closed its CLI's input and the CLI is still ending (the stand-in ignores SIGTERM; KILL at the seam's 2 s): a
  // person's line typed THEN is never written into that closed input — the end puts it back (queue_dropped by «exit», its words), no turn
  const late = async (wrapper) => {
    const mark = path.join(ROOT, `u2-eof-${path.basename(wrapper)}`);
    const w = startWrapper({ wrapper, env: { AGY_STUB_EXIT_DELAY_MS: '2500', AGY_WEBUI_END_KILL_MS: '2000', AGY_STUB_EOF_MARK: mark } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      try { w.child.kill('SIGTERM'); } catch { }
      await w.until(() => fs.existsSync(mark), 4000, 'its CLI\'s input closed (the stand-in saw its end)');   // the effect, never a sleep
      w.send({ type: 'chat-input', text: 'typed while it ends', msgId: 'late-1' });
      await w.until(() => w.exited, 9000, 'the wrapper ends after its CLI').catch(() => null);
      await w.until(() => w.closed, 2000, 'its records whole').catch(() => null);
      const dropped = w.find('queue_dropped', (r) => r.by === 'exit' && Array.isArray(r.items) && r.items.some((i) => i.msgId === 'late-1' && i.text === 'typed while it ends'));
      // THE TRAIN FORM (主开发 r12429): the turns ENDED IN ERROR are counted too, with their words — at the train the line comes back by
      // two roads, this unit's guard silently, and B-f3d9 W1's follow (ff602c309, r9985) through a turn ended in error a person sees
      const errorEnds = w.all('prompt_end').filter((r) => r.stopReason === 'error');
      return { dropped: !!dropped, exited: !!w.exited, starts: w.all('prompt_start').length, errorEnds: errorEnds.length, errorWords: errorEnds.map((r) => (r.error && r.error.message) || '') };
    } finally { await w.stop(); }
  };
  const NOGUARD = path.join(MUTBIN, 'agy-wrapper-u2-no-end-guard.js');
  fs.writeFileSync(NOGUARD, editAnchor(fs.readFileSync(WRAPPER, 'utf8'), '  if (activePrompt || restarting || !child || shuttingDown) {', '  if (activePrompt || restarting || !child) {', 'data/bin/agy-wrapper.js'));
  // r12010 F6 (4): THE QUEUE's DRAIN AT THE END, a red of its own — a line QUEUED behind a slow running turn when the wrapper's own signal
  // comes: the turn's end drains nothing into the closed input; the queued line stays as it was (ONE queued record, its own queue id) and
  // comes back by «exit». RED: a copy without the drain's guard (runPrompt's guard left) takes it out and queues it again — a second
  // record, a new id (the page's queue row ends and another appears)
  const NODRAIN = path.join(MUTBIN, 'agy-wrapper-u2-no-drain-guard.js');
  // THE TRAIN FORM (the idle-move chain on pick 3's tip): the drain's line holds TWO guards there — B-f3d9 W2's input check (r10177:
  // `!child.stdin?.writable`, the CLI's input closed by the wrapper's end) and this unit's own `shuttingDown`; either stops the drain,
  // so the RED copy takes both away (runPrompt's guard left, as before)
  fs.writeFileSync(NODRAIN, editAnchor(fs.readFileSync(WRAPPER, 'utf8'), '  if (activePrompt || restarting || !child || !child.stdin?.writable || authFailed || shuttingDown) return;', '  if (activePrompt || restarting || !child || authFailed) return;', 'data/bin/agy-wrapper.js'));
  const queuedAtEnd = async (wrapper) => {
    const mark = path.join(ROOT, `u2-drain-${path.basename(wrapper)}`);
    const w = startWrapper({ wrapper, env: { AGY_STUB_SLOW_MS: '1500', AGY_STUB_EXIT_DELAY_MS: '3000', AGY_WEBUI_END_KILL_MS: '6000', AGY_STUB_EOF_MARK: mark } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'this one is slow', msgId: 'dq-1' });
      await w.until(() => w.find('prompt_start'), 4000, 'the slow turn open');
      w.send({ type: 'chat-input', text: 'queued behind it', msgId: 'dq-2' });
      const q0 = await w.until(() => w.find('queue_changed', (r) => Array.isArray(r.items) && r.items.some((i) => i.msgId === 'dq-2')), 3000, 'the line queued');
      const id0 = ((q0 && q0.items) || []).find((i) => i.msgId === 'dq-2')?.id || null;
      try { w.child.kill('SIGTERM'); } catch { }
      await w.until(() => w.exited, 12000, 'the wrapper ends after its CLI').catch(() => null);
      await w.until(() => w.closed, 2000, 'its records whole').catch(() => null);
      const dropped = w.find('queue_dropped', (r) => r.by === 'exit' && Array.isArray(r.items) && r.items.some((i) => i.msgId === 'dq-2'));
      const item = dropped ? dropped.items.find((i) => i.msgId === 'dq-2') : null;
      return { id0, dropped: !!dropped, sameId: !!item && !!id0 && item.id === id0, queuedRecs: w.all('queued_input').filter((r) => r.msg_id === 'dq-2').length, starts: w.all('prompt_start').length, exited: !!w.exited };
    } finally { await w.stop(); }
  };
  // r11870 C1 (U1's round): a CLI that EXITED BY ITSELF mid-turn whose last words still drain (a grandchild holds its stderr; the tail's
  // wait stretched to 2 s), and a SIGNAL INSIDE that tail: the tail still ends the wrapper — the turn ended, the last line said
  const wlogOf = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const drained = async (wrapper) => {
    const release = path.join(ROOT, `u2-c1-release-${path.basename(wrapper)}`);
    const w = startWrapper({ wrapper, env: { AGY_STUB_NOEOL_ORDER: 'held', AGY_STUB_HOLDER_RELEASE: release, AGY_WEBUI_ERR_TAIL_MS: '2000' } });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'this will noeol', msgId: 'c1-1' });
      await w.until(() => /agy exited/.test(wlogOf(w)), 8000, 'its CLI exited by itself, its tail drains');
      try { w.child.kill('SIGTERM'); } catch { }
      await w.until(() => w.exited, 8000, 'the wrapper ends').catch(() => null);
      await w.until(() => w.closed, 2000, 'its records whole').catch(() => null);
      return { last: !!w.find('notice', (r) => r.noticeKind === 'agy-error' && /quota exhausted, said last/.test(r.text)), end: (w.find('prompt_end') || {}).stopReason || null, exited: !!w.exited };
    } finally { try { fs.writeFileSync(release, ''); } catch { } await w.stop(); }
  };
  const NOTAIL = path.join(MUTBIN, 'agy-wrapper-u2-c1-no-tail-guard.js');
  fs.writeFileSync(NOTAIL, editAnchor(fs.readFileSync(WRAPPER, 'utf8'), '  if (!alive(cli) && childEnding) { setTimeout(finalizeExit, ERR_TAIL_MS + 100, 0); return; }\n', '', 'data/bin/agy-wrapper.js'));
  // r11870 C4 (U1's round): ONE CLI, TWO INITS — the same process's later init naming another id drops the confirmed record
  const ASKED2 = 'c4c4c4c4-0000-4000-8000-00000000c4c4';
  const sideOf = (w) => { try { return JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { return null; } };
  const reinit = async () => {
    const w = startWrapper({ env: { AGY_WEBUI_RESUME_ID: ASKED2 } });
    try {
      const before = await w.until(() => (sideOf(w) || {}).confirmed || null, 8000, 'confirmed by its first init').catch(() => null);
      w.send({ type: 'chat-input', text: 'please reinit now', msgId: 'c4-1' });
      // the train form (主开发 r12358): the stand-in's second init names ANOTHER id, the wrapper adopts it, and the turn's own result names
      // the first — W2 (r10383 (6)) calls it another conversation's: unmatched, it closes nothing. So the scene waits for the turn's RESULT
      // of either kind; C4's own read below is unchanged
      await w.until(() => w.find('prompt_end') || w.find('result_unmatched'), 8000, 'the result of the turn whose CLI inits again');
      const gone = await w.until(() => { const m = sideOf(w); return !!m && !m.confirmed && !!m.agy; }, 4000, 'the record dropped').then(() => true, () => false);
      return { before: before && before.id, gone, after: (sideOf(w) || {}).confirmed || null };
    } finally { await w.stop(); }
  };
  // 主开发 r11875: the wrapper writes its side file AT ONCE where a turn opens and where a line is queued — its 200 ms meta timer is
  // stretched to a minute in both copies, so only the at-once write can show them; the red copy schedules them as before
  const slowSrc = editAnchor(fs.readFileSync(WRAPPER, 'utf8'), 'function scheduleMeta() { if (!metaTimer) metaTimer = setTimeout(persistMeta, 200); }', 'function scheduleMeta() { if (!metaTimer) metaTimer = setTimeout(persistMeta, 60000); }', 'data/bin/agy-wrapper.js');
  const SLOWMETA = path.join(MUTBIN, 'agy-wrapper-u2-slow-meta.js'), SLOWMETA_RED = path.join(MUTBIN, 'agy-wrapper-u2-slow-meta-red.js');
  fs.writeFileSync(SLOWMETA, slowSrc);
  fs.writeFileSync(SLOWMETA_RED, editAnchor(slowSrc, 'function writeMetaNow() { if (metaTimer) clearTimeout(metaTimer); persistMeta(); }', 'function writeMetaNow() { scheduleMeta(); }', 'data/bin/agy-wrapper.js'));
  const atOnce = async (wrapper) => {
    const w = startWrapper({ wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'stuck here', msgId: 'ao-1' });   // a turn the stand-in never ends
      const turn = await w.until(() => { const m = sideOf(w); return !!m && m.streaming === true; }, 3000, 'the open turn in the side file').then(() => true, () => false);
      w.send({ type: 'chat-input', text: 'and then this', msgId: 'ao-2' });
      const queued = await w.until(() => { const m = sideOf(w); return !!m && Array.isArray(m.queue) && m.queue.length === 1; }, 3000, 'the queued line in the side file').then(() => true, () => false);
      return { turn, queued };
    } finally { await w.stop(); }
  };
  const [on, off, c1, c1off, c4, ao, aoRed, dq, dqRed] = await Promise.all([late(WRAPPER), late(NOGUARD), drained(WRAPPER), drained(NOTAIL), reinit(), atOnce(SLOWMETA), atOnce(SLOWMETA_RED), queuedAtEnd(WRAPPER), queuedAtEnd(NODRAIN)]);   // the wrappers side by side: the suite's time stays one end's
  ok('㉙ r12010 F6 (4): a line queued behind a slow turn when the wrapper\'s own signal comes — the turn\'s end drains nothing into the closed input: the line stays as it was (one queued record, its own queue id), no second turn, and it comes back by «exit»',
    dq.dropped && dq.sameId && dq.queuedRecs === 1 && dq.starts === 1 && dq.exited, dq);
  ok('㉙ r12010 F6 (4) RED CONTROL (the DRAIN\'s guard removed, runPrompt\'s left): the end\'s drain takes the queued line out and queues it again — a second record, a new id', dqRed.exited && (dqRed.queuedRecs === 2 || !dqRed.sameId), dqRed);
  ok('㉙ a person\'s line typed AFTER the wrapper\'s own signal (its CLI\'s input closed, the CLI still ending) is never written there: it comes back — one queue_dropped by «exit» carrying its words, no turn opened and NONE ended in error (RED at 19e75d0bd: written into the closed input and lost)',
    on.dropped && on.exited && on.starts === 0 && on.errorEnds === 0, on);
  // THE TRAIN FORM (主开发 r12429): with the end guard removed the line is NOT lost at the train — B-f3d9 W1's follow (ff602c309, r9985)
  // checks the CLI's input before the write (agy-wrapper.js runPrompt, «!child?.stdin?.writable») and puts it back — but it first ends a
  // turn IN ERROR, «Antigravity is not running», said to the person: what this unit's guard adds at the train is that silence
  ok('㉙ RED CONTROL (the end guard removed): at the train the same line still comes back (B-f3d9 W1\'s follow puts it back), but only after a turn ended IN ERROR, «Antigravity is not running», said to the person — what the end guard keeps away',
    off.dropped && off.exited && off.starts === 0 && off.errorEnds >= 1 && off.errorWords.some((x) => /Antigravity is not running/.test(x)), off);
  ok('㉙ r11870 C1: a signal INSIDE the last words\' tail of a CLI that exited by itself changes nothing — the tail ends the wrapper: the turn ended (error), the last line said (RED at 8d56c9b38: the wrapper ended at the signal, the turn never ended, the line dropped)',
    c1.exited && c1.last && c1.end === 'error', c1);
  ok('㉙ r11870 C1 RED CONTROL (the tail guard removed): the same signal ends the wrapper at once — no end of the turn, the last line dropped', c1off.exited && !c1off.last && !c1off.end, c1off);
  ok('㉙ r11870 C4: the same CLI\'s later init naming ANOTHER id drops its confirmed record (RED at 8d56c9b38: it stays, for an id the CLI has left)', c4.before === ASKED2 && c4.gone === true && !c4.after, c4);
  ok('㉙ r11875: a turn that opens and a line that is queued are in the side file AT ONCE — its meta timer stretched to a minute, only the at-once write shows them (RED at a8e8e8f03: on the timer)', ao.turn === true && ao.queued === true, ao);
  ok('㉙ r11875 RED CONTROL (the at-once write scheduled as before): with the timer stretched neither shows', aoRed.turn === false && aoRed.queued === false, aoRed);
}

console.log('— ㉚ B-f3d9 THE USAGE FAULT (lane bl-accounts, 主开发 r9903 / r13999): a step\'s usage is filed under what it counts, never over the conversation\'s total');
{
  // B-f3d9 (主开发 r9903 / r13999): THE USAGE FAULT — a step's usage counts ONE model call; only a result writes the conversation's running
  // total into the sidecar (meta.usage: the attach's odometer, src/acp-message-manager.js sidecarTotals). The measured 1.5.25 turn with its
  // result HELD (the fake agy's $AGY_STUB_RESULT_GATE): the sidecar read between the turn's steps and its result, then after it
  const P0u = '00000001-0000-4000-8000-000000000001';
  const capLines = fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const stepUs = capLines.filter((o) => o.step_update && o.step_update.usage).map((o) => o.step_update);
  const lastStep = stepUs[stepUs.length - 1], resultU = capLines.find((o) => o.event === 'result').result.usage;
  const srcU = fs.readFileSync(WRAPPER, 'utf8');
  const STEP_WRITE = "    if (s.usage && typeof s.usage === 'object') { meta.stepUsage = { ...s.usage, step: Number.isInteger(s.step_index) ? s.step_index : null, at: Date.now() }; scheduleMeta(); }";
  const OVER = path.join(MUTBIN, 'agy-wrapper-f3d9-step-over-total.js');   // the release: a step's usage written over the running total
  fs.writeFileSync(OVER, anchored(srcU, STEP_WRITE, "    if (s.usage && typeof s.usage === 'object') { meta.usage = { ...s.usage, at: Date.now() }; scheduleMeta(); }", 'B-f3d9 a step over the total'));
  const usageRun = async (name, wrapper) => {
    const home = path.join(ROOT, name);
    fs.mkdirSync(path.join(home, '.gemini', 'antigravity-cli', 'brain', P0u, '.system_generated', 'subagents'), { recursive: true });
    const gate = path.join(ROOT, name + '.result-gate');
    const w = startWrapper({ env: { HOME: home, AGY_WEBUI_RESUME_ID: P0u, AGY_WEBUI_SUB_TAIL_MS: '200', AGY_WEBUI_SUB_LOOK_MS: '1000', AGY_STUB_RESULT_GATE: gate }, wrapper });
    const side = () => { try { return JSON.parse(fs.readFileSync(path.join(w.dir, 's.json'), 'utf8')); } catch { return null; } };
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'measured1525', msgId: 'mu1' });
      const mid = await w.until(() => { const m = side(); return m && ((m.stepUsage && m.stepUsage.step === lastStep.step_index) || (m.usage && m.usage.total_tokens === lastStep.usage.total_tokens)) ? m : null; }, 8000, 'the last step on the sidecar').catch(() => side());
      fs.writeFileSync(gate, '1');
      await w.until(() => w.find('prompt_end'), 8000, 'the measured turn');
      const after = await w.until(() => { const m = side(); return m && m.usage && m.usage.total_tokens === resultU.total_tokens ? m : null; }, 3000, 'the result on the sidecar').catch(() => side());
      return { mid, after };
    } finally { await w.stop(); }
  };
  const [U, UR] = await Promise.all([usageRun('f3d9-usage', WRAPPER), usageRun('f3d9-usage-red', OVER)]);
  const odometer = (m) => (m && m.usage ? Number(m.usage.total_tokens) : null);
  ok('B-f3d9 THE USAGE FAULT: between the measured turn\'s steps and its result, the sidecar\'s running total (meta.usage, the odometer a page reads when it attaches) is NOT one step\'s usage — the last step\'s own tokens are filed under stepUsage, what they count',
    !!U.mid && !!U.mid.stepUsage && U.mid.stepUsage.total_tokens === lastStep.usage.total_tokens && U.mid.stepUsage.step === lastStep.step_index && odometer(U.mid) !== lastStep.usage.total_tokens, { mid: U.mid && { usage: U.mid.usage, stepUsage: U.mid.stepUsage } });
  ok('B-f3d9 …and after the result the sidecar\'s usage IS the result\'s running total', odometer(U.after) === Number(resultU.total_tokens), { after: U.after && U.after.usage, want: resultU.total_tokens });
  ok('B-f3d9 RED (the release: a step\'s usage written over the total): mid-turn the sidecar\'s odometer reads ONE call\'s tokens — the figure a page attached then showed as the conversation\'s total', odometer(UR.mid) === Number(lastStep.usage.total_tokens), { mid: UR.mid && UR.mid.usage });
}

console.log('— ㉛ B-f3d9 W3 (lane bl-accounts, 主开发 r9903 / r13999): THE CLOSED TABLE — a reply bubble ends at its own DONE and at a stop; the checkpoint silent by name; an unknown type ONE record a type a process, with its count');
{
  // Every placement is an order the leg holds: the measured 1.5.25 turn whole (its prompt_end read); a Stop sent after the open bubble's
  // chunk was read, the stand-in's gate never written (its DONE never comes); the wrapper's own end waited for to its close
  const P0w = '00000001-0000-4000-8000-000000000001';
  const capW = fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((o) => o.step_update).map((o) => o.step_update);
  const drew = [...new Set(capW.filter((s) => s.step_type === 'agent_response' && s.text_delta).map((s) => s.step_index))];   // the steps whose text opened a bubble: 4, 6, 12
  const lone = [...new Set(capW.filter((s) => s.step_type === 'agent_response').map((s) => s.step_index))].filter((i) => !drew.includes(i));   // the lone DONE steps: 1, 8
  const text4 = capW.filter((s) => s.step_index === drew[0] && s.text_delta).map((s) => s.text_delta).join('');
  const srcW = fs.readFileSync(WRAPPER, 'utf8');
  const w3mut = (name, anchor, to) => { const f = path.join(MUTBIN, `agy-wrapper-f3d9-w3-${name}.js`); fs.writeFileSync(f, anchored(srcW, anchor, to, `B-f3d9 W3 ${name}`)); return f; };
  const NO_DONE_END = w3mut('nodoneend', "      if ((s.state === 'DONE' || s.state === 'ERROR') && openBubbles.has(key)) { openBubbles.delete(key); record('message_end', { sessionId: sid, messageId: key, how: s.state === 'DONE' ? 'done' : 'error' }); }\n", '');   // the release: a bubble ends only with its turn
  const NO_RESTART_END = w3mut('norestartend', "  endBubbles('restart', old);", '  void 0;');   // the restart's own end taken out
  const PER_STEP = w3mut('perstep', '      countUnknownStep(from, s);', "      record('step_unknown', { sessionId: meta.sessionId, stepType: String(s.step_type), count: 1 });");   // a record a step
  const CKPT_LOUD = w3mut('ckptloud', "const SILENT_STEPS = new Set(['user_input', 'system_message', 'error_message', 'checkpoint']);", "const SILENT_STEPS = new Set(['user_input', 'system_message', 'error_message']);");   // the checkpoint an unknown type again
  const amm = fs.readFileSync(path.join(REPO, 'src/acp-message-manager.js'), 'utf8');
  const PageNoEnd = mutantCopies('agy-harness-w3', REPO).load('src/acp-message-manager.js', editAnchor(amm, "      case 'message_end': return this._processMessageEnd(record, emit);", '      // (the release: no end of one bubble)', 'src/acp-message-manager.js'), 'no-message-end').AcpMessageManager;
  const measured = async (name, wrapper) => {
    const home = path.join(ROOT, name);
    fs.mkdirSync(path.join(home, '.gemini', 'antigravity-cli', 'brain', P0w, '.system_generated', 'subagents'), { recursive: true });
    const w = startWrapper({ env: { HOME: home, AGY_WEBUI_RESUME_ID: P0w, AGY_WEBUI_SUB_TAIL_MS: '200', AGY_WEBUI_SUB_LOOK_MS: '1000' }, wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'measured1525', msgId: 'mw3' });
      await w.until(() => w.find('prompt_end'), 8000, 'the measured turn');
      return w.records.filter((r) => r.type === 'acp');
    } finally { await w.stop(); }
  };
  const stopRun = async (name, wrapper) => {
    const home = path.join(ROOT, name); fs.mkdirSync(home, { recursive: true });
    const w = startWrapper({ env: { HOME: home, AGY_STUB_STEP_GATE: path.join(ROOT, name + '.never') }, wrapper });   // the gate is never written: the open step's DONE never comes
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'gatetext please', msgId: 'sw3' });
      const open = await w.until(() => w.find('update', (r) => r.update?.sessionUpdate === 'agent_message_chunk' && r.update.content?.text === 'Working it out'), 8000, 'the open bubble');
      w.send({ type: 'interrupt' });
      await w.until(() => w.find('prompt_end'), 8000, 'the Stop ends the turn');
      const recs = w.records.filter((r) => r.type === 'acp');
      const ends = recs.filter((r) => r.kind === 'message_end' && r.messageId === open.update.messageId);
      return { ends: ends.map((r) => r.how), before: ends.length > 0 && recs.indexOf(ends[0]) < recs.findIndex((r) => r.kind === 'prompt_end') };
    } finally { await w.stop(); }
  };
  const unknownRun = async (name, wrapper) => {
    const home = path.join(ROOT, name); fs.mkdirSync(home, { recursive: true });
    const w = startWrapper({ env: { HOME: home }, wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      for (const m of ['u1', 'u2']) { const n = w.all('prompt_end').length; w.send({ type: 'chat-input', text: 'unknowntype hello there', msgId: m }); await w.until(() => w.all('prompt_end').length > n, 15000, 'a turn of 10 000 steps of the invented type'); }
      w.child.kill('SIGTERM');   // r11718 U1: the wrapper ends its CLI first, then itself — that process's end says its unknown types
      await w.until(() => w.closed, 15000, 'the wrapper ended (its records whole)');
      return w.all('step_unknown').map((r) => ({ stepType: r.stepType, count: r.count, firstStep: r.firstStep }));
    } finally { await w.stop(); }
  };
  // ROUND 324 A1 (主开发 r14040): THE PROCESS's END ONCE ITS OUTPUT IS READ — the stand-in's `tailheld` exits with the reply's last chunk,
  // its DONE and one more step of the invented type still unread (a grandchild holds stdout); the leg releases the holder only after the
  // wrapper LOGGED the exit (an order the leg holds), with the wrapper's pipe wait stretched past it. RED: the end at the exit event, as it
  // stood at 8f76a89cb
  const EXIT_FIRST = w3mut('exitfirst', ' handleEvent(rest, mine); } toolsOver(mine); endOfOutput(mine); });', ' handleEvent(rest, mine); } toolsOver(mine); });');
  fs.writeFileSync(EXIT_FIRST, anchored(fs.readFileSync(EXIT_FIRST, 'utf8'), "    meta.cliEnd = { pid: mine.pid, code: Number.isInteger(code) ? code : null, signal: signal || null, at: Date.now() }; scheduleMeta();\n", "    meta.cliEnd = { pid: mine.pid, code: Number.isInteger(code) ? code : null, signal: signal || null, at: Date.now() }; scheduleMeta();\n    endBubbles('exit', mine); sayUnknownSteps(mine);\n", 'B-f3d9 W3 exit first (2)'));
  const wlogW = (w) => { try { return fs.readFileSync(path.join(w.dir, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const tailRun = async (name, wrapper) => {
    const home = path.join(ROOT, name); fs.mkdirSync(home, { recursive: true });
    const release = path.join(ROOT, name + '.release');
    const w = startWrapper({ env: { HOME: home, AGY_STUB_HOLDER_RELEASE: release, AGY_WEBUI_ERR_TAIL_MS: '8000' }, wrapper });
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'tailheld please', msgId: 'tw3' });
      const exitFirst = await w.until(() => /agy exited \(0\) — its last (stdout|stdout and stderr) words are read first/.test(wlogW(w)), 8000, 'the exit logged with stdout unread').catch(() => false);
      fs.writeFileSync(release, '1');   // now the grandchild writes the reply's last chunk, its DONE and one more step of the invented type
      await w.until(() => w.closed, 15000, 'the wrapper ended (its records whole)');
      const recs = w.records.filter((r) => r.type === 'acp');
      const first = recs.find((r) => r.kind === 'update' && r.update?.sessionUpdate === 'agent_message_chunk' && r.update.content?.text === 'Part one');
      const id = first ? first.update.messageId : null;
      const mm = new AcpMessageManager('w3t');
      for (const r of recs) mm.processLive(r);
      return { exitFirst, ends: recs.filter((r) => r.kind === 'message_end' && r.messageId === id).map((r) => r.how), bubbles: mm.messages.filter((m) => m.role === 'assistant' && m.content?.[0]?.type === 'text').map((m) => m.content[0].text),
        unknown: recs.filter((r) => r.kind === 'step_unknown').map((r) => r.count) };
    } finally { await w.stop(); }
  };
  const [M, MR, S, SR, K, KR, KC, TH, THR] = await Promise.all([measured('f3d9-w3-m', WRAPPER), measured('f3d9-w3-mr', NO_DONE_END), stopRun('f3d9-w3-s', WRAPPER), stopRun('f3d9-w3-sr', NO_RESTART_END), unknownRun('f3d9-w3-k', WRAPPER), unknownRun('f3d9-w3-kr', PER_STEP), unknownRun('f3d9-w3-kc', CKPT_LOUD), tailRun('f3d9-w3-t', WRAPPER), tailRun('f3d9-w3-tr', EXIT_FIRST)]);
  const endsOf = (recs) => recs.filter((r) => r.kind === 'message_end');
  const lastChunkAt = (recs, id) => { let k = -1; recs.forEach((r, i) => { if (r.kind === 'update' && r.update?.sessionUpdate === 'agent_message_chunk' && r.update.messageId === id) k = i; }); return k; };
  const pageAt = (recs, Mgr) => {   // the first reply bubble (step 4's) on a page fed the journal up to step 6's first chunk
    const mm = new Mgr('w3');
    const k6 = recs.findIndex((r) => r.kind === 'update' && r.update?.messageId === `${P0w}:${drew[1]}`);
    for (const r of recs.slice(0, k6 < 0 ? recs.length : k6)) mm.processLive(r);
    const b = mm.messages.find((m) => m.role === 'assistant' && m.content?.[0]?.type === 'text');
    return { status: b ? b.status : null, own: !!b && b.content[0].text === text4, live: mm._turnLive === true, k6 };
  };
  const ME = endsOf(M);
  ok('㉛ the measured 1.5.25 turn: ONE message_end a bubble that drew text — its steps ' + drew.join(', ') + ', each «done» — and none for the lone DONE steps ' + lone.join(', ') + ' (no bubble opened)',
    JSON.stringify(ME.map((r) => r.messageId)) === JSON.stringify(drew.map((i) => `${P0w}:${i}`)) && ME.every((r) => r.how === 'done') && drew.length === 3 && lone.length === 2, ME.map((r) => [r.messageId, r.how]));
  ok('㉛ …each end is the record RIGHT AFTER its DONE line\'s own last chunk (the capture\'s steps carry their final text on the DONE line)',
    ME.length === 3 && ME.every((r) => M.indexOf(r) === lastChunkAt(M, r.messageId) + 1), ME.map((r) => [r.messageId, M.indexOf(r), lastChunkAt(M, r.messageId)]));
  ok('㉛ RED (the release: no end at a DONE — a bubble ends only with its turn): the same turn writes no «done» end', endsOf(MR).every((r) => r.how !== 'done'), endsOf(MR).map((r) => [r.messageId, r.how]));
  const pW = pageAt(M, AcpMessageManager), pR = pageAt(MR, AcpMessageManager), pP = pageAt(M, PageNoEnd);
  ok('㉛ THE PAGE: step ' + drew[0] + '\'s reply, ended before the subagents\' wait, is COMPLETE while the turn still runs — read just before step ' + drew[1] + '\'s first chunk (its pictures draw; it no longer stands in its streaming frame)', pW.own && pW.live && pW.status === 'complete' && pW.k6 > 0, pW);
  ok('㉛ RED (the release\'s journal, no end at a DONE, on this page): at the same point that reply is still «streaming»', pR.own && pR.live && pR.status === 'streaming', pR);
  ok('㉛ RED (this journal on the release\'s page, no end of one bubble): at the same point that reply is still «streaming»', pP.own && pP.live && pP.status === 'streaming', pP);
  ok('㉛ A STOP while a reply bubble is open (its DONE never comes): ONE end for it, «restart», before the turn\'s own end', JSON.stringify(S.ends) === '["restart"]' && S.before, S);
  ok('㉛ RED (the restart\'s own end taken out): the same Stop never ends it «restart» (the turn\'s end does it)', !SR.ends.includes('restart'), SR);
  ok('㉛ AN UNKNOWN TYPE: 10 000 steps of the invented type a turn, two turns, one process — ONE record at that process\'s end, its count 20 000 (never a record a step, nor a turn); the checkpoint each turn sends, silent BY NAME, has none',
    K.length === 1 && K[0].stepType === 'stand_in_unknown_type' && K[0].count === 20000 && Number.isInteger(K[0].firstStep), K);
  ok('㉛ RED (a record a step): the same two turns write 20 000 records', KR.filter((r) => r.stepType === 'stand_in_unknown_type').length === 20000, { records: KR.length });
  ok('㉛ RED (the checkpoint an unknown type again): its own record comes, its count 2 (one a turn)', KC.some((r) => r.stepType === 'checkpoint' && r.count === 2), KC);
  ok('㉛ A1 (r14040): the process EXITS with its reply\'s last chunk and DONE still unread (the exit logged first): exactly ONE end for that bubble («done») and ONE bubble on the page holding the whole reply',
    TH.exitFirst === true && JSON.stringify(TH.ends) === '["done"]' && JSON.stringify(TH.bubbles) === JSON.stringify(['Part one, and the tail.']), TH);
  ok('㉛ A1 …and the step of the invented type read after that exit joins the process\'s ONE record (its count 2), never a second record', JSON.stringify(TH.unknown) === '[2]', TH.unknown);
  ok('㉛ RED (the end at the exit event, as at 8f76a89cb): two ends («exit», then «done»), the reply\'s tail drawn as a SECOND bubble, and a second record with the count split',
    THR.exitFirst === true && JSON.stringify(THR.ends) === '["exit","done"]' && THR.bubbles.length === 2 && JSON.stringify(THR.unknown) === '[1,1]', THR);
}

console.log('— ㉜ B-f3d9 W4 (lane bl-accounts, 主开发 r14068 / r14074): the wait\'s facts in the queue record — the turn\'s own start, its subagent starts, the subagents still working by the tail\'s verdict — said again as they change');
{
  // Every placement is an order the leg holds: the measured turn's result HELD ($AGY_STUB_RESULT_GATE) so the turn stays open; both cards
  // read (the tail follows both subs, their store rows ALIVE); then a person's line queued; then both rows rewritten NOT alive (the tail's
  // verdict: over, no answer, done after its 200 ms answer wait); the result released only after the leg read what it waits for
  const P0q = '00000001-0000-4000-8000-000000000001', S1q = '00000002-0000-4000-8000-000000000002', S2q = '00000003-0000-4000-8000-000000000003';
  const srcQ = fs.readFileSync(WRAPPER, 'utf8');
  const qmut = (name, anchor, to) => { const f = path.join(MUTBIN, `agy-wrapper-f3d9-w4-${name}.js`); fs.writeFileSync(f, anchored(srcQ, anchor, to, `B-f3d9 W4 ${name}`)); return f; };
  const NO_WAITS = qmut('nowaits', 'fresh: true, waitsFor: wait, ', 'fresh: true, ');   // the release: the queue record carries no facts
  const NO_RESAY = qmut('noresay', "  sayWaitIfChanged();   // B-f3d9 W4: a sub's end, or a look that ran out — the wait's facts moved\n", '');   // never said again at a sub's end
  const waitRun = async (name, wrapper) => {
    const home = path.join(ROOT, name), dir = path.join(home, '.gemini', 'antigravity-cli', 'brain', P0q, '.system_generated', 'subagents');
    fs.mkdirSync(dir, { recursive: true });
    const rows = (state) => { for (const [id, role] of [[S1q, 'Probe part00'], [S2q, 'Probe part01']]) fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ conversationId: id, subagentDescriptor: { typeName: 'self', role }, state, spawnStepIndex: id === S1q ? 2 : 3, workspaceUris: ['file:///work/probe'] })); };
    rows('SUBAGENT_STATE_ALIVE');
    const gate = path.join(ROOT, name + '.result-gate');
    const w = startWrapper({ env: { HOME: home, AGY_WEBUI_RESUME_ID: P0q, AGY_WEBUI_SUB_TAIL_MS: '200', AGY_WEBUI_SUB_LOOK_MS: '8000', AGY_WEBUI_SUB_ANSWER_WAIT_MS: '200', AGY_STUB_RESULT_GATE: gate }, wrapper });
    const listed = () => w.all('queue_changed').filter((r) => (r.items || []).some((i) => i.msgId === 'qw1'));
    try {
      await w.until(() => w.find('session'), 8000, 'session');
      w.send({ type: 'chat-input', text: 'measured1525', msgId: 'mq1' });
      const start = await w.until(() => w.find('prompt_start'), 8000, 'the measured turn starts');
      await w.until(() => new Set(w.all('subagent').map((r) => r.subId)).size >= 2, 8000, 'both cards (the tail follows two subs)');
      w.send({ type: 'chat-input', text: 'hello there', msgId: 'qw1' });
      const first = await w.until(() => listed()[0], 5000, 'the line listed while the turn runs');
      rows('SUBAGENT_STATE_IDLE');   // both subs end: their rows no longer alive
      const later = await w.until(() => listed().find((r) => r.waitsFor && r.waitsFor.working === 0), 3000, 'said again: none still working').catch(() => null);
      const last = listed().pop();
      fs.writeFileSync(gate, '1');
      await w.until(() => w.find('prompt_end'), 8000, 'the turn ends');
      return { startTs: Date.parse(start.ts), field: 'waitsFor' in first, first: first.waitsFor || null, later: later ? later.waitsFor : null, last: last && 'waitsFor' in last ? last.waitsFor : 'none' };
    } finally { await w.stop(); }
  };
  const [Q, QR, QS] = await Promise.all([waitRun('f3d9-w4', WRAPPER), waitRun('f3d9-w4-r', NO_WAITS), waitRun('f3d9-w4-s', NO_RESAY)]);
  ok('㉜ W4: a line queued while the measured turn runs: its queue record carries waitsFor — T the turn\'s own start (its prompt_start), started 2 (the two subagent starts), working 2 (the tail follows both, their rows alive)',
    Q.field === true && !!Q.first && Math.abs(Q.first.turnSince - Q.startTs) <= 50 && Q.first.started === 2 && Q.first.working === 2, Q);
  ok('㉜ …both subs end (their rows no longer alive: the tail\'s verdict, never the store\'s ALIVE): the wrapper says it AGAIN while the line waits — the same item, started 2, working 0', !!Q.later && Q.later.started === 2 && Q.later.working === 0 && Q.later.turnSince === Q.first.turnSince, Q.later);
  ok('㉜ RED (the release: the queue record carries no facts): the same scene\'s record has no waitsFor', QR.field === false, QR);
  ok('㉜ RED (never said again at a sub\'s end): the last record before the turn ends still says working 2', !QS.later && QS.last && QS.last.working === 2, QS);
}

console.log('— ㊱ B-2063 A: THE MODE THE CLI NAMED — the wrapper says the running process\'s own word beside the picked one, again when a restart\'s init names another, and none when it names none');
{
  // One conversation, three processes: no mode picked; the bypass picked; Plan picked with an init that names no mode (the stand-in's switch:
  // a file present at that start). Each restart is followed by a turn, so its init was read before that turn's end — an order, never a wait
  const srcN = fs.readFileSync(WRAPPER, 'utf8');
  const nmut = (name, anchor, to) => { const f = path.join(MUTBIN, `agy-wrapper-named-${name}.js`); fs.writeFileSync(f, anchored(srcN, anchor, to, `B-2063 A ${name}`)); return f; };
  const UNSAID = nmut('unsaid', "    if (recorded && modeNamed() !== namedBefore) record('config', { ...configSnapshot(), source: 'init' });\n", '');
  const KEPT = nmut('kept', /^ {4}meta\.agy = \{ \.\.\.\(meta\.agy \|\| \{\}\), permissionMode: typeof init\.permission_mode [^\n]*\n/m, "    if (init.permission_mode) meta.agy = { ...(meta.agy || {}), permissionMode: String(init.permission_mode) };\n");   // the release's line
  const threeStarts = async (wrapper) => {
    const unnamed = path.join(ROOT, `named-${path.basename(wrapper, '.js')}.no-mode`);
    const w = startWrapper({ env: { AGY_STUB_NO_MODE_NAMED_IF: unnamed }, wrapper });
    const said = () => w.all('config', (r) => r.source === 'init').map((r) => [r.mode, r.modeNamed]);
    const pick = async (mode, n) => { w.send({ type: 'set-mode', mode }); w.send({ type: 'chat-input', text: `after start ${n}`, msgId: `n${n}` }); await w.until(() => w.all('prompt_end').length >= n - 1, 8000, `the turn on start ${n}`); };
    try {
      const s = await w.until(() => w.find('session'), 8000, 'session');
      await pick('bypassPermissions', 2);
      const second = said();
      fs.writeFileSync(unnamed, '1');
      await pick('plan', 3);
      return { first: [s.mode, s.modeNamed], second, third: said().slice(second.length), starts: w.stub().filter((x) => x.argv && x.argv.includes('--input-format')).length, picks: w.all('config', (r) => r.source === 'set_mode').map((r) => r.mode) };
    } finally { await w.stop(); }
  };
  const [N, NU, NK] = await Promise.all([threeStarts(WRAPPER), threeStarts(UNSAID), threeStarts(KEPT)]);
  const J = JSON.stringify, scene = (x) => x.starts === 3 && J(x.picks) === J(['bypassPermissions', 'plan']);
  ok('㊱ a start with no mode picked: the `session` record says the mode the init named (request-review) beside the picked one (none)', scene(N) && J(N.first) === J(['', 'request-review']), N);
  ok('㊱ …the restart under the bypass: its init names always-proceed, and one `config` record of source «init» says it', J(N.second) === J([['bypassPermissions', 'always-proceed']]), N.second);
  ok('㊱ RED (the record left out): the same restart tells nobody the new name', scene(NU) && NU.second.length === 0 && J(NU.first) === J(['', 'request-review']), NU);
  ok('㊱ …the restart whose init names no mode takes the name back: the record says none, never the process before it', J(N.third) === J([['plan', null]]), N.third);
  ok('㊱ RED (the release\'s line, a name set only when one is named): the third process still wears the second\'s name — nothing is said', scene(NK) && J(NK.second) === J(N.second) && NK.third.length === 0, NK);
}


console.log('— ⓣ THE ONE TABLE (B-7e49, 主开发 r2347): this file and its twin run disjoint halves of one table of legs, whole');
{
  const OWN = fs.readFileSync(path.join(REPO, FILES.heavy), 'utf8'), OTHER = fs.readFileSync(path.join(REPO, FILES.fast), 'utf8');
  for (const [n, c, e] of [...judge('heavy', LEG, OWN, OTHER), ...controls('heavy', LEG, OWN, OTHER)]) ok(n, verdictOf(c), e);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
