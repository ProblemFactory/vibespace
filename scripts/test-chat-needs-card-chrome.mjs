#!/usr/bin/env node
// WHAT A CONVERSATION ASKS OF YOU IS A CARD IN ITS CHAT, IN A REAL CHROME (lane chat-needs-you-card — the owner 2026-10-26:
// «这个界面里是不是应该有个地方能让我看到需要approve？», on a channel watch the agent set up whose approval sat only in the tray).
// A throwaway server in a git worktree (this tree's src/ + built public/, the fake channel adapters on), ONE stub `claude`
// conversation behind the real chat-wrapper whose turns RUN THE REAL CLIs as Bash tool calls (a tool card + its output):
// `vibespace-ask … --options` (an ask with chips), `vibespace-channels request` (an access request, filed under 'channels'
// + `about`) and `vibespace-channels watch … --mode wake` (THE owner's case: a watch request `wr-…`), and headless Chrome
// over raw CDP:
//   ⓪ RED CONTROL FIRST — a bundle built from this source without the needs cards (the base's chat): the ask is open and
//     its chat shows NO card and NO «waiting for you» chip; the tray alone holds it
//   ① TWO CLIENTS (1280 mouse) with the conversation's chat open, then the watch request filed: the card appears INSIDE
//     the tool card that ran `vibespace-channels watch` within 1 s on BOTH; its words, its Approve / Reject (the tray's own
//     verbs); the ask's card stands in ITS tool card with its option chips; the agent's tool output carries the ONE line
//     «Filed for you: an approval — answer it on the card in this conversation or in … (wr-…)»
//   ② THE CHIP «waiting for you · N» names the kinds; its click lists them (lane needs-card-tail: the chip is the index) and
//     the newest row lands the newest card (in view) and flashes it
//   ②b THE PRESS ARM AND A SCROLL (found here; the owner met it 2026-10-26) — RED CONTROL first: a bundle without the arm's
//     re-stamp on scroll — the transcript scrolls the Approve, it rests 1.5 s, the press is REFUSED «moved under the pointer»
//   ③ the same press on this tree ⇒ ACCEPTED: the watch request is approved on the hub, client B's card becomes the quiet record
//     «approved by you · HH:MM» in its tool card (lane wake-approve-card's stamp) and its tray item is resolved; the chip says the one left
//   ④ A RELOAD keeps the open card at its tool card and the chip
//   ④b an answer from ANOTHER client (a reply posted on A's road while B is in front) — B's card patched IN PLACE (the same
//     element, «you replied»; never the transcript re-rendered)
//   ⑤ THE PHONE (375×812 touch, compact): the card at the touch scale — its words 16 px, every target ≥ 44 × 44, the
//     detail fold a row; the phone page's row for the same item is the same item; a chip answers it and both resolve
//   ⑥ THE ACCORDION (acceptance round 2, P2 — six open items were six whole cards): one agent turn runs vibespace-ask six
//     times ⇒ ONE open card (the newest) + five folded rows — at 375 touch the sheet's row (question + age, ≥ 44 px, nothing
//     else), at 1280 ONE line (the question + « · age», a ≥ 24 px target); a tap / a click / Enter on a folded row opens it
//     IN PLACE (held under the pointer) and folds the open one. RED CONTROL first at both sizes: this source with the open
//     slot cut (the first commit's shape — six whole cards)
//   ⑦ THE CHIP'S HIT SIZE (acceptance round 2, P2 — it was 154×14): measured by hit-testing, ≥ 24 × 24 at 1280 and ≥ 44 × 44
//     at 375 touch; and every visible clickable in the cards ≥ 24 × 24 at 1280 (the .358 mouse-target law)
//   ⑧ THE COUNT IS ONE SOURCE (acceptance round 2, P3 — the chip read 5 beside 6 cards): a frame sampler (every animation
//     frame) while a 7th question is filed ⇒ the chip and the visible cards go 6/6 → 7/7 with no frame between; Mark done on
//     it ⇒ 6/6, likewise
//   ACCEPTANCE ROUND 4 (each RED on c6dd7a6e): ② a pass that changed no card reads NO layout (rects counted over the pass);
//     ④b Esc in a KEPT box ⇒ the card is its one quiet line within a frame (the one exit); ⑥b the tapped TEXT LINE held on a
//     pinned view, the answers inside the list; ⑥c THE BOTTOM EDGE at 1280 mouse + 375 touch — a folded row ON the list's
//     bottom edge opens with its line never dropping and its lowest verb brought inside by the minimum scroll, and a double
//     press there answers nothing (its RED CONTROL last: this source without the card's refusal of a moved verb — the second
//     press answers with the chip the reveal put under it); ⑨ a kept card whose item leaves the snapshot's resolved tail is
//     still patched
//   ACCEPTANCE ROUND 5 (each RED on 4d82ef07): ⑩ a transcript that fits its list — a double press on the second's folded row
//     answers nothing (the refusal keyed on the MEASURED landing), ⑩b the held line's right end (its RED CONTROL: this source
//     without the pressed-row clause); ⑪ a card taller than the list at 375×667 keeps its question inside; ⑫ the room a hold
//     borrowed goes back on every road that ends its need. ROUND 6 (RED on d5e373b8): ⑫ the borrowing card's OWN «detail»
//     opened, then closed, at the live tail — its line never moves (the card's own size neither returns nor needs the room)
//   ⑬–㉒ (the stacked tail, the tail r2, the attention dock, the announce, the pick, the held stack) run in their own heavy
//     suite on the same boot harness, scripts/test-chat-needs-strip-chrome.mjs (B-419b: one 161-leg suite near its 840-s
//     ceiling — a red + its retry ran a 45-min shard out on master 2.369.383); the round-five helpers and the desktop
//     page's load are ONE shared module, scripts/chat-needs-kit.mjs.
//   SHOTS (desktop 1280 + phone 375): the watch request card, the ask with its chips, a resolved card, the accordion.
// Requires google-chrome (SKIP without) and a fresh `npm run build`. Run: node scripts/test-chat-needs-card-chrome.mjs [--shots <dir>]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET } from './scratch.mjs';
import { frontState, becameFront, frontShot } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1125)
import { loadPage } from './cdp-page-load.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a changed bundle is built as the product builds its own (minified)
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { chatNeedsKit, loadDesk, PAGE_CALL_BOUND_MS, pageCallStoodWords } from './chat-needs-kit.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): the starts' own temp folder
// B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-chat-needs-card-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (!fs.existsSync(path.join(repo, 'public', 'bundle.js'))) { console.log('✗ no public/bundle.js — run `npm run build` first'); process.exit(1); }

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('chat-needs-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('chat-needs-chrome');
const stubDir = path.join(root, 'stub');
const MUT = scratch('chat-needs-mut');
const MUT2 = scratch('chat-needs-mut2');
const MUT4 = scratch('chat-needs-mut4');
const MUT5 = scratch('chat-needs-mut5');
const WORK = path.join(stubDir, 'work', 'ops');
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1])  : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-chat-needs-card-chrome') : scratch('chat-needs-shots'); // CI uploads VS_UI_SHOTS_DIR on a failure — each half under its own name
for (const d of [stubDir, WORK, SHOTS]) fs.mkdirSync(d, { recursive: true });
const ORIGIN = `http://127.0.0.1:${PORT}`;
let pass = 0, fail = 0, skipped = 0;
/** a leg whose premise is a FONT fact absent here: said BY NAME with what was measured, never assumed (lane needs-card-tail r13) */
const skip = (n, why) => { skipped++; console.log(`  ○ SKIP ${n} — ${typeof why === 'string' ? why : JSON.stringify(why).slice(0, 1500)}`); };
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CONV = 'fake-poll/fake-poll-ops';

// ── the stub CLI: each user line = ONE turn; a line naming a verb RUNS the real CLI as a Bash tool call (tool_use → the CLI
//    through the hub → tool_result = its output), then one sentence; the CLIs are this tree's data/bin, run by node ──
fs.writeFileSync(path.join(stubDir, 'claude'), `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
const { spawnSync } = require('child_process');
const SID = 'cn-' + process.pid;
const BIN = ${JSON.stringify(path.join(wt, 'data', 'bin'))};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5-1', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.308' });
const VERBS = {
  ask: ['vibespace-ask', ['Which do we ship first?', '--detail', 'A: the payments fix — small, tested. B: the reports page — larger. I recommend A.', '--options', 'A — payments fix|B — reports page']],
  request: ['vibespace-channels', ['request', ${JSON.stringify(CONV)}, 'I watch the ops room for outages while you are away']],
  watch: ['vibespace-channels', ['watch', ${JSON.stringify(CONV)}, '--mode', 'wake', '--why', 'wake me on outages so I can open an incident']],
  tall: ['vibespace-ask', ['Before I merge the reports page tonight, which of the five rollout plans do we take, given that the payments fix already went out this morning, the team is away until Monday, the on-call rota has one person on it, and the last staged rollout took four hours to finish?', '--detail', 'Each plan is written up in the release notes. I recommend B.', '--options', 'Plan A — ship it all|Plan B — staged|Plan C — behind a flag|Plan D — wait a day|Plan E — ask the team']],
  // lane needs-card-tail r10 (⑰): a 400-character question, and one with six options
  big: ['vibespace-ask', ["Before we cut the release tonight, which of the rollout plans do we take for the reports page, given that the payments fix went out this morning, the team is away until Monday, the on-call rota has one person on it, the last staged rollout took four hours to finish, two customers asked for the export button by Friday, the database migration is still running on the replica, and the notes for support are not written yet?", '--detail', 'Plan A ships tonight; plan B waits for Monday. I recommend B.', '--options', 'A — tonight|B — Monday']],
  six: ['vibespace-ask', ['Which region do we open next?', '--detail', 'Six regions are ready; one at a time.', '--options', 'Frankfurt|Tokyo|São Paulo|Sydney|Toronto|Mumbai']],
};
let n = 0, buf = '', chain = Promise.resolve();
const turn = (line) => {
  const k = ++n;
  // lane needs-card-tail: «do:fill150» = 150 steps in this one turn, each a line of text + a tiny tool call (a text record and
  // a tool card — consecutive text alone merges into one record): the history that puts what came before far above the
  // window a chat loads at its tail (the window walks back to 24 text cards)
  const fill = /do:fill(\\d+)(t?)/.exec(line); // (lane needs-card-tail r10: «t» = a tall line — ⑰'s reader 5000 px up)
  if (fill) {
    for (let j = 0; j < Number(fill[1]); j++) {
      out({ type: 'assistant', session_id: SID, uuid: 'a-f' + k + '-' + j, message: { id: 'mf' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: fill[2] ? ('Filler line ' + j + ' of a long history, written long enough to wrap. ').repeat(14) : 'Filler line ' + j + ' of a long history.' }] } });
      out({ type: 'assistant', session_id: SID, uuid: 'a-ft' + k + '-' + j, message: { id: 'mft' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: 'toolu_f' + k + '_' + j, name: 'Bash', input: { command: 'echo ' + j } }] } });
      out({ type: 'user', session_id: SID, uuid: 'u-ft' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_f' + k + '_' + j, content: String(j), is_error: false }] } });
    }
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
    return;
  }
  const verb = Object.keys(VERBS).find((v) => line.includes('do:' + v));
  // the stress shape (acceptance round 2): «do:q3 do:q4 …» = one ask per number, each its own Bash call in this ONE turn
  // (lane needs-card-tail: «do:h73» = a stress question whose tool output keeps the item's id to itself — no record NAMES it)
  const calls = verb ? [[verb, ...VERBS[verb]]] : [...line.matchAll(/do:([qlhu])(\\d+)/g)].map((m) => [m[1] + m[2], 'vibespace-ask', [(m[1] === 'l' ? 'Longer question ' + m[2] + ': ship change ' + m[2] + ' today, once the reports page and the payments fix are both merged and the notes are written?' : 'Stress question ' + m[2] + ': ship change ' + m[2] + ' today?'), '--detail', 'Change ' + m[2] + ' is ready and tested. I recommend yes.', '--options', 'yes|no', ...(m[1] === 'u' ? ['--urgency', 'urgent'] : [])]]); // (r11: «do:u» = urgent — band 1, the announce's)
  // lane needs-card-tail r10 (⑰'s thirty): «do:par» files the turn's asks SIX at a time (one Bash card each, the same
  // records — the results land when their batch has run); a serial turn of 29 real CLI calls took ~90 s of the suite's clock
  if (/do:par/.test(line)) {
    const { spawn } = require('child_process');
    const one = ([vb, cli, argv], j) => new Promise((res) => {
      const tid = 'toolu_cn' + k + '_' + j;
      const command = cli + ' ' + argv.map((a) => (/^[\\w./:-]+$/.test(a) ? a : JSON.stringify(a))).join(' ');
      out({ type: 'assistant', session_id: SID, uuid: 'a-t' + k + '-' + j, message: { id: 'mt' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command, description: 'file it for the user' } }] } });
      const ch = spawn(process.execPath, [BIN + '/' + cli, ...argv], { env: process.env }); let text = '';
      ch.stdout.on('data', (d) => { text += d; }); ch.stderr.on('data', (d) => { text += d; });
      ch.on('close', (code) => { require('fs').appendFileSync(${JSON.stringify(path.join(stubDir, 'cli.log'))}, '### ' + vb + ' rc=' + code + '\\n' + text + '\\n'); out({ type: 'user', session_id: SID, uuid: 'u-t' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: text || '(no output)', is_error: code !== 0 }] } }); res(); });
    });
    return (async () => {
      for (let b = 0; b < calls.length; b += 6) await Promise.all(calls.slice(b, b + 6).map((c, i) => one(c, b + i)));
      out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'Filed them for you — they wait on your answer.' }] } });
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
    })();
  }
  calls.forEach(([vb, cli, argv], j) => {
    const tid = 'toolu_cn' + k + '_' + j;
    const command = cli + ' ' + argv.map((a) => (/^[\\w./:-]+$/.test(a) ? a : JSON.stringify(a))).join(' ');
    out({ type: 'assistant', session_id: SID, uuid: 'a-t' + k + '-' + j, message: { id: 'mt' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command, description: 'file it for the user' } }] } });
    const r = spawnSync(process.execPath, [BIN + '/' + cli, ...argv], { env: process.env, encoding: 'utf8', timeout: 60000 });
    const text = String(r.stdout || '') + (r.stderr ? String(r.stderr) : '');
    require('fs').appendFileSync(${JSON.stringify(path.join(stubDir, 'cli.log'))}, '### ' + vb + ' rc=' + r.status + '\\n' + text + '\\n');
    out({ type: 'user', session_id: SID, uuid: 'u-t' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: vb[0] === 'h' ? 'filed.' : text || '(no output)', is_error: r.status !== 0 }] } });
  });
  out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: calls.length ? 'Filed it for you — it waits on your answer.' : 'ok' }] } });
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
};
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user') continue; const c = m.message && m.message.content; const txt = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x && x.text || '').join(' ') : ''; chain = chain.then(() => new Promise((res) => setTimeout(() => { Promise.resolve(turn(txt)).then(res, res); }, 120))); } });
process.stdin.on('end', () => setTimeout(() => process.exit(0), 300));
`, { mode: 0o755 });

// ── the RED CONTROL's bundle: THIS source without the needs cards (the base's chat — a missing anchor = a named red in ⓪) ──
let MUT_BUNDLE = null, MUT_ERR = '';
try {
  fs.mkdirSync(MUT, { recursive: true });
  execSync(`cp -r ${repo}/src ${MUT}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT, 'node_modules'));
  const sub = (rel, from, to) => { const f = path.join(MUT, rel); const s = fs.readFileSync(f, 'utf8'); if (s.split(from).length !== 2) throw new Error(`mutant anchor ${rel}: ${from.slice(0, 60)}`); fs.writeFileSync(f, s.replace(from, to)); };
  sub('src/lib/chat-view.js', '    this._needsCards = new NeedsCards(this);\n    this._needsCards.start(winInfo?._listenerCtl?.signal);\n', '');
  MUT_BUNDLE = buildClientBundle({ repo, root: MUT, outFile: path.join(MUT, 'bundle-mut.js') }).buf;
} catch (e) { MUT_ERR = String(e && e.message || e).split('\n')[0]; }
// ── ②b's RED CONTROL: THIS source without the press arm's re-stamp on scroll (the old stamp: a row pass only) ──
let ARM_BUNDLE = null, ARM_ERR = '';
try {
  fs.mkdirSync(MUT2, { recursive: true });
  execSync(`cp -r ${repo}/src ${MUT2}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT2, 'node_modules'));
  const f = path.join(MUT2, 'src/lib/user-todos-panel.js'), s = fs.readFileSync(f, 'utf8');
  const from = "    if (want) document.addEventListener('scroll', onArmScroll, { capture: true, passive: true });\n"; // round 3 (m4): armed only while a stamped button is on the page
  if (s.split(from).length !== 2) throw new Error('mutant anchor src/lib/user-todos-panel.js: the scroll re-stamp');
  fs.writeFileSync(f, s.replace(from, '    if (want) void 0; // RED: never listening\n'));
  ARM_BUNDLE = buildClientBundle({ repo, root: MUT2, outFile: path.join(MUT2, 'bundle-mut.js') }).buf;
} catch (e) { ARM_ERR = String(e && e.message || e).split('\n')[0]; }

// ── ⑥'s RED CONTROL: THIS source with the accordion's open slot cut — every waiting card whole (the first commit's shape) ──
const MUT3 = scratch('chat-needs-mut3');
let FOLD_BUNDLE = null, FOLD_ERR = '';
try {
  fs.mkdirSync(MUT3, { recursive: true });
  execSync(`cp -r ${repo}/src ${MUT3}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT3, 'node_modules'));
  const f = path.join(MUT3, 'src/lib/chat-needs-card.js'), s = fs.readFileSync(f, 'utf8');
  const from = 'fold: x.item.id !== openSlot';
  if (s.split(from).length !== 2) throw new Error('mutant anchor src/lib/chat-needs-card.js: the open slot');
  fs.writeFileSync(f, s.replace(from, 'fold: false'));
  FOLD_BUNDLE = buildClientBundle({ repo, root: MUT3, outFile: path.join(MUT3, 'bundle-mut.js') }).buf;
} catch (e) { FOLD_ERR = String(e && e.message || e).split('\n')[0]; }
// ── ⑥c's guard's RED CONTROL: THIS source without the card's refusal of a verb an open moved under the pointer (round 4) ──
let GUARD_BUNDLE = null, GUARD_ERR = '';
try {
  fs.mkdirSync(MUT4, { recursive: true });
  execSync(`cp -r ${repo}/src ${MUT4}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT4, 'node_modules'));
  const f = path.join(MUT4, 'src/lib/chat-needs-card.js'), s = fs.readFileSync(f, 'utf8');
  const from = 'if (unfold(ev) || card._openedAt == null';
  if (s.split(from).length !== 2) throw new Error('mutant anchor src/lib/chat-needs-card.js: the moved-verb refusal');
  fs.writeFileSync(f, s.replace(from, 'if (unfold(ev) || true'));
  GUARD_BUNDLE = buildClientBundle({ repo, root: MUT4, outFile: path.join(MUT4, 'bundle-mut.js') }).buf;
} catch (e) { GUARD_ERR = String(e && e.message || e).split('\n')[0]; }

// ── throwaway server in a worktree (the tree's src/ + built public/ + data/bin — the CLIs the stub runs) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', NO_AUTO_OPEN: '1' }, keepLog: path.join(SHOTS, 'server.log') });
const chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  for (const d of [chromeDir, MUT, MUT2, MUT3, MUT4, MUT5]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
};
process.on('exit', cleanup);
const PENDS = new Map();
const STOOD = [];   // r5959: the page calls that ran out their bound (the suite ends at its next page call)
// run bare (no gate) the suite assumes its ci.mjs row's budget (budgetFor: a chrome heavy row, 900 s) and says so — lane
// needs-card-tail r5: a run by hand took the 300 s default, and its own clock fired at 270 s, 23 s into ⑬, on a suite that
// runs ~430 s alone (int361's direct run of 497beb03; the gate's runs were green)
const BARE = !process.env.VIBESPACE_SUITE_BUDGET_MS;
// B-419b (int361, .386): this half (⓪–⑫) measured 251.4 s ALONE on the box under the lock; its own ceiling = 1.5 × that × 1.21
// (the runner's factor, 757–803 s vs 663 s for the whole suite at 8b3fdb6ab), up to 30 s = 480 s, inside its row's 540 s budget less the
// watchdog's 30 s (the whole suite's 840 s / 900 s before the split; lane needs-card-tail r10 had lifted it 600 → 840 s)
const WD = armWatchdog({ capMs: 480e3, env: BARE ? { ...process.env, VIBESPACE_SUITE_BUDGET_MS: '540000' } : process.env, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });
console.log(`watchdog: ${Math.round(WD.deadline.ms / 1000)} s (${WD.deadline.capped ? "the suite's own ceiling" : 'the budget − 30 s'}; the budget ${Math.round(WD.deadline.budgetMs / 1000)} s — ${BARE ? "a bare run: its ci.mjs row's" : "the gate's"})`);
await hub.ready();

// ── raw CDP, one connection per page (+ the RED control's bundle through the Fetch domain) ──
const WebSocket = require('ws');
const FA = require(path.join(repo, 'src/foryou-actions.js')); // r11: newestFirst — the stack's and the dock's ONE order
let seq = 0; let mutant = null;
const pageErrors = [];
// A PICTURE IS OF THE PAGE IN FRONT (主开发 r1125; test-ci-gate §2o): ONE front state for the suite's pages — the page connected last
// is in front (the launch's first tab, then the tab Target.createTarget opened), front() moves it; every picture goes through
// frontShot (its page brought to the front only when it is not there, bounded, one retry said, the front handed back). (① opens page B with Target.createTarget, then A's pictures.)
const FS = frontState();
async function connect(target) {
  const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => sock.on('open', r));
  const pend = new Map();
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
    if (m.method === 'Fetch.requestPaused') {
      const p = m.params, u = new URL(p.request.url);
      if (mutant?.bundle && u.pathname === '/bundle.js') sock.send(JSON.stringify({ id: ++seq, method: 'Fetch.fulfillRequest', params: { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: mutant.bundle.toString('base64') } }));
      else sock.send(JSON.stringify({ id: ++seq, method: 'Fetch.continueRequest', params: { requestId: p.requestId } }));
    }
  });
  // A PAGE CALL HAS A BOUND OF ITS OWN (主开发 r5959; scripts/chat-needs-kit.mjs PAGE_CALL_BOUND_MS): a call the page does not answer in
  // it is a NAMED red at its bound (the call rejects with it) and the suite ends at its NEXT page call — never the first machine's one
  // heavy lock held until the watchdog's ceiling; the end is the suite's own flow, never a self-kill on a timer (test-ci-gate-watchdog)
  // `bound` / `onStood` are the control's (a shorter bound, its witness in place of the red); `bound: null` = a call its CALLER
  // bounds and may leave unanswered on purpose (frontShot: 10 s, then one retry) — no bound of this suite's own
  const cdp = (method, params = {}, { bound = PAGE_CALL_BOUND_MS, onStood = null } = {}) => new Promise((res, rej) => {
    if (STOOD.length) { console.log(`\n${fail} FAILED (${pass} passed${skipped ? `, ${skipped} skipped` : ''}) — the suite ends at its next page call after one stood still (r5959)`); process.exit(1); }
    const id = ++seq, at = Date.now(); PENDS.set(id, { method, at });
    const timer = bound == null ? null : setTimeout(() => {
      if (!pend.has(id)) return;
      pend.delete(id); PENDS.delete(id);
      if (onStood) { onStood({ method, ms: Date.now() - at }); rej(new Error(method + ': stood still')); return; }
      const words = pageCallStoodWords(method, params, Date.now() - at, [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`));
      fail++; STOOD.push(method); console.log('  ✗ ' + words);
      rej(new Error(words));
    }, bound);
    pend.set(id, (m) => { if (timer) clearTimeout(timer); return m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); });
    sock.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } try { return await evalJs(expr); } catch { return false; } };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
  // every card's FIRST sighting, stamped on the page's clock (= the hub's: one machine) — the «within 1 s» judge
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__cnSeen = {}; new MutationObserver(() => { for (const c of document.querySelectorAll('.cn-card[data-item]')) if (!window.__cnSeen[c.dataset.item]) window.__cnSeen[c.dataset.item] = Date.now(); }).observe(document, { childList: true, subtree: true });` });
  const device = async (w, h, { mouse = false } = {}) => {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mouse ? 1 : 2, mobile: !mouse });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: !mouse, maxTouchPoints: mouse ? 1 : 5 });
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: mouse ? 'hover' : 'none' }, { name: 'pointer', value: mouse ? 'fine' : 'coarse' }] });
  };
  const load = async () => {
    const lp = await loadPage(cdp, ORIGIN + '/');   // B-1217 (13): the wait is tied to THIS navigation's document; a timeout is a named red (scripts/cdp-page-load.mjs)
    // (主开发 r1291) a load of a suite-built bundle PRINTS its time and its asks, so the margin shows on a green run
    if (mutant?.bundle) console.log(`  · a mutant load (the suite's own ${mutant.bundle.length}-byte bundle): the app booted in ${lp.ms} ms (${lp.asks} ask(s))`);
    await waitFor(`!document.getElementById('loading-screen')`, 15000); await sleep(900);
  };
  const tapAt = async (x, y) => {
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(60);
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(350);
  };
  const clickAt = async (x, y) => {
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(30);
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await sleep(40);
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await sleep(350);
  };
  const centre = (sel) => evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView?.({ block: 'nearest' }); const b = e.getBoundingClientRect(); return b.width && b.height ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; })()`);
  const press = async (sel, { touch = true } = {}) => { const p = await centre(sel); if (!p) throw new Error('press: nothing at ' + sel); await (touch ? tapAt(p.x, p.y) : clickAt(p.x, p.y)); };
  const key = target.id || target.targetId || target.webSocketDebuggerUrl, bring = () => cdp('Page.bringToFront', {}, { bound: null });   // frontShot bounds it (r5959: no bound of the suite's own)
  becameFront(FS, key, bring);
  const shot = async (name) => { try { const r = await frontShot(FS, key, bring, () => cdp('Page.captureScreenshot', { format: 'png' }, { bound: null }), { name: `the picture ${name}` }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch { } };
  return { cdp, evalJs, waitFor, device, load, tapAt, clickAt, press, shot, front: async () => { await bring(); becameFront(FS, key, bring); }, close: () => { try { sock.close(); } catch { } } };
}
// ── ⑩b's RED CONTROL: THIS source without the pressed-row clause of the moved-verb stamp (round 5 — the line alone) ──
let ROW_BUNDLE = null, ROW_ERR = '';
try {
  fs.mkdirSync(MUT5, { recursive: true });
  execSync(`cp -r ${repo}/src ${MUT5}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT5, 'node_modules'));
  const f = path.join(MUT5, 'src/lib/chat-needs-card.js'), s = fs.readFileSync(f, 'utf8');
  const from = 'Math.abs(landed - before) > 1 || under) el._openedAt';
  if (s.split(from).length !== 2) throw new Error('mutant anchor src/lib/chat-needs-card.js: the pressed-row clause');
  fs.writeFileSync(f, s.replace(from, 'Math.abs(landed - before) > 1) el._openedAt'));
  ROW_BUNDLE = buildClientBundle({ repo, root: MUT5, outFile: path.join(MUT5, 'bundle-mut.js') }).buf;
} catch (e) { ROW_ERR = String(e && e.message || e).split('\n')[0]; }

const targets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).filter((x) => x.type === 'page');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await targets())[0]; } catch { } if (!target) await sleep(250); }
if (!target) { console.log('✗ chrome never exposed a CDP page target'); process.exit(1); }
const A = await connect(target);
// THE PAGE CALL's BOUND, its control (主开发 r5959): a call the page never answers — an evaluate awaiting a promise nothing settles,
// the stuck page PLANTED — is still unanswered after 1 s (the plant in force: its witness) and is NAMED at its bound (here 1.5 s, the
// control's own; every other call of this suite carries PAGE_CALL_BOUND_MS). Without the bound it would wait until the watchdog
{ const st = { answered: false, stood: null };
  A.cdp('Runtime.evaluate', { expression: 'new Promise(() => { })', awaitPromise: true }, { bound: 1500, onStood: (x) => { st.stood = x; } }).then(() => { st.answered = true; }, () => { });
  await sleep(1000); const unanswered = !st.answered && !st.stood;
  await sleep(1500);
  check(`THE PAGE CALL's BOUND (r5959): a page call nothing answers (an evaluate awaiting a promise nothing settles, planted) is unanswered after 1 s (${unanswered}: the plant in force) and NAMED at its bound (${st.stood ? st.stood.method + ' after ' + st.stood.ms + ' ms' : 'never'}); the suite's own calls carry ${PAGE_CALL_BOUND_MS / 1000} s — a stuck page is a red in seconds`,
    gateOf(unanswered) && !st.answered && !!st.stood && st.stood.method === 'Runtime.evaluate' && st.stood.ms >= 1400 && st.stood.ms < 3000, st); }

// ── the conversation (a stub claude behind the real chat-wrapper) and its turns ──
const hubWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const frames = [];
await new Promise((r) => hubWs.on('open', r)); hubWs.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
hubWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId: 'cn-ops' }));
let SID = null; for (let i = 0; i < 100 && !SID; i++) { const f = frames.find((m) => m?.type === 'created' && m.reqId === 'cn-ops'); if (f) SID = f.sessionId; else await sleep(150); }
const say = (text) => hubWs.send(JSON.stringify({ type: 'chat-input', sessionId: SID, text }));
const api = async () => (await (await fetch(`${ORIGIN}/api/user-todos`)).json()).todos;
const findOpen = async (pred, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const it = (await api()).open.find(pred); if (it) return it; await sleep(150); } return null; };
const cliLog = () => { try { return fs.readFileSync(path.join(stubDir, 'cli.log'), 'utf8'); } catch { return ''; } };
/** the CLI's output lands in the log when the CLI EXITS — a moment after its item is on the hub */
const logHas = async (re, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(cliLog())) return true; await sleep(120); } return re.test(cliLog()); };
const CHAT = (sid) => `[...app.wm.windows.values()].find((w) => w.type === 'chat' && app.sessions.get(w.id)?.sessionId === ${JSON.stringify(sid)})`;
const openChat = (P) => P.evalJs(`(() => { if (!${CHAT(SID)}) app.attachSession(${JSON.stringify(SID)}, 'ops watch', ${JSON.stringify(WORK)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
/** The card of item `id` in page P: where it sits (the record's command), its kind, its verbs, its words, its rect. */
const CARD = (id) => `(() => { const c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c) return null; const host = c.closest('.chat-msg'); const raw = host && host._rawMsg; const b = c.getBoundingClientRect(); const lr = c.closest('.chat-message-list')?.getBoundingClientRect();
  return { open: c.classList.contains('cn-open'), done: c.classList.contains('cn-done'), kind: c.dataset.kind, hostRole: raw && raw.role, hostCmd: raw && raw.content && raw.content[0] && raw.content[0].input ? String(raw.content[0].input.command || '') : '', head: c.querySelector('.cn-head')?.textContent || '', text: c.querySelector('.ut-text')?.textContent || '', verb: c.querySelector('.cn-line-verb')?.textContent || '', line: c.querySelector('.cn-line')?.textContent || '',
    verbs: [...c.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => (x.getAttribute('data-label') || x.textContent || '').trim()), chips: [...c.querySelectorAll('.ut-opt')].map((x) => (x.getAttribute('aria-label') || x.textContent)), approve: !!c.querySelector('.ut-action-proposal[data-answer="approve"]'),
    rect: { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }, list: lr ? { top: Math.round(lr.top), bottom: Math.round(lr.bottom) } : null, flash: c.classList.contains('chat-ask-flash'), el: !!c }; })()`;
/** the conversation's ChatView in the page (its needs cards, its list) */
const VIEW = `(() => { for (const v of app.sessions?.values?.() || []) if (v && v._needsCards && v._messageList?.isConnected) return v; return null; })()`;
// lane phone-dock-restore: the phone's strip is ONE row until tapped — a phone leg that reads the item's answers opens it first
// (a tap on its «View»), then waits the press arm (what the open moved under the finger answers nothing for ARM_MS)
const OPENSTRIP = `(() => { const d = [...document.querySelectorAll('.chat-attn-dock:not([hidden])')].find((x) => x.getClientRects().length), b = d && d.querySelector(':scope > .cad-look'); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;
const openStrip = async (P) => { const at = await P.evalJs(OPENSTRIP); if (at) { await P.tapAt(at.x, at.y); await sleep(800); } return !!at; };
/** lane needs-card-tail r10: THE ATTENTION DOCK's count (the strip above the message box — the bar's chip is gone) */
const CHIP = `(() => { const c = document.querySelector('.chat-attn-dock:not([hidden]) .cad-count'); if (!c || !c.offsetParent) return null; return { text: c.textContent.trim(), title: c.title, clickable: !!c.closest('.chat-attn-dock').querySelector('.cad-rows .ut-text[role="button"]') }; })()`;
/** THE PERSON'S PRESS AFTER A SCROLL: the transcript moves the card's Approve (the row pass stamped it before), rests 1.5 s
 *  (past ARM_MS), then a real click where it stands — → {moved, at, toast} */
const scrollThenPress = async (P, id) => {
  const sel = `.cn-card[data-item="${id}"] .ut-action-proposal[data-answer="approve"]`;
  const m = await P.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; const l = b.closest('.chat-message-list'); const t0 = b.getBoundingClientRect().top; b.scrollIntoView({ block: 'center' }); if (Math.abs(b.getBoundingClientRect().top - t0) < 2) { l.scrollTop = Math.max(0, l.scrollTop - 60); if (Math.abs(b.getBoundingClientRect().top - t0) < 2) l.scrollTop += 120; } return { moved: Math.round(b.getBoundingClientRect().top - t0) }; })()`);
  await sleep(1500);
  const at = m && await P.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (at) await P.clickAt(at.x, at.y);
  await sleep(700);
  const toast = await P.evalJs(`[...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | ')`);
  return { ...(m || {}), at, toast };
};
const T0 = Date.now();
const lap = (what) => console.log(`  (${what} at ${((Date.now() - T0) / 1000).toFixed(1)} s)`);

try {
  // setup: turn 1 files the ask (with its chips), turn 2 the access request; the owner approves the access (the reach route)
  await sleep(600); say('please do:ask');
  const ask = await findOpen((i) => i.text === 'Which do we ship first?');
  // the owner makes the ops room REQUESTABLE for this agent (the Reach dialog's own route) — its access request is then a real one
  await loadDesk(A);
  const cid = ask ? ask.sessionKey.slice(ask.sessionKey.indexOf(':') + 1) : '';
  let reach = null; // the fake adapter lists its rooms a moment after boot — the write answers not-found until then
  for (let i = 0; i < 80 && !(reach && reach.status === 200); i++) { reach = await A.evalJs(`fetch('/api/channels/fake-poll/fake-poll-ops/reach', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ principal: { kind: 'agent', id: ${JSON.stringify(cid)} }, level: 'requestable' }) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }))`); if (!reach || reach.status !== 200) await sleep(250); }
  if (!reach || reach.status !== 200) console.log('  (setup: the reach write answered ' + JSON.stringify(reach).slice(0, 300) + ')');
  say('now do:request');
  const acc = await findOpen((i) => /requests access to/.test(i.text));
  check('setup: the stub ran the real CLIs — an ask with options (vibespace-ask) and an access request (vibespace-channels request, filed under \'channels\' + about)', !!ask && gateOf(Array.isArray(ask.options)) && ask.options.length === 2 && !!acc && acc.sessionKey === 'channels' && acc.about === ask.sessionKey, { ask, acc, cli: cliLog().slice(-1200) });
  await logHas(/\(rq-[^)]+\)/);
  check('setup: the agent\'s ONE line after each filing — «Filed for you: … — answer it on the card in this conversation or in …»', gateOf(/Filed for you: a question — answer it on the card in this conversation or in the “For you” tray \(ut-[0-9a-f]{10}\)/.test(cliLog())) && verdictOf(/Filed for you: an approval — answer it on the card in this conversation or in the “For you” tray \(rq-/.test(cliLog())), cliLog().slice(-1500));

  if (!MUT_BUNDLE) check('⓪ the RED CONTROL bundle builds from this source (its anchor is this lane\'s line)', false, MUT_ERR);
  else try {
    console.log('⓪ RED CONTROL FIRST — the base\'s chat (no needs cards): the ask is open, its chat says nothing');
    mutant = { bundle: MUT_BUNDLE };
    await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A);
    await A.waitFor(`!!${CHAT(SID)} && document.querySelectorAll('.chat-msg-tool-result').length >= 2`, 15000); await sleep(1500);
    const r = await A.evalJs(`({ cards: document.querySelectorAll('.cn-card').length, chip: !!document.querySelector('.chat-attn-dock:not([hidden]) .cad-count'), open: (app._inboxModel?.todos.open || []).length })`);
    await A.shot('red-desktop-1280-no-card.png');
    check('RED CONTROL: the base\'s chat shows NO card and NO «waiting for you» strip while its ask is open in the tray (the owner\'s gap)', r.cards === 0 && !r.chip && r.open >= 1, r);
  } catch (e) { fail++; console.log('  ✗ ⓪ threw: ' + (e?.message || e)); } finally { mutant = null; }
  lap('⓪ done');

  console.log('① TWO CLIENTS with the chat open, then THE OWNER\'S CASE filed live: the watch request\'s card in its tool card within 1 s on both');
  await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A);
  await A.cdp('Target.createTarget', { url: 'about:blank' }).catch(() => null);
  let tB = null; for (let i = 0; i < 40 && !tB; i++) { tB = (await targets()).find((x) => x.id !== target.id); if (!tB) await sleep(150); }
  const B = await connect(tB);
  await B.device(1280, 800, { mouse: true }); await B.load(); await openChat(B);
  for (const P of [A, B]) await P.waitFor(`!!${CHAT(SID)} && !!document.querySelector('.cn-card[data-item="${ask.id}"]')`, 15000);
  const askA = await A.evalJs(CARD(ask.id));
  check('the ask\'s card stands IN the tool card that ran vibespace-ask, with its two option chips and the tray\'s verbs', !!askA && gateOf(askA.open) && askA.hostRole === 'tool' && gateOf(/vibespace-ask/.test(askA.hostCmd)) && askA.chips.length === 2 && gateOf(askA.chips.every((c) => /^Reply: [AB] — /.test(c))) && askA.kind === 'question' && verdictOf(/Waiting for you — a question/.test(askA.head)), askA);
  const accA = await A.evalJs(CARD(acc.id));
  check('the access request (filed under \'channels\', addressing this conversation) is a card in ITS tool card — an approval', !!accA && gateOf(accA.open) && gateOf(/vibespace-channels request/.test(accA.hostCmd)) && accA.kind === 'approval', accA);
  await A.shot('desktop-1280-ask-chips.png');
  // the owner grants the access from its own door (the reach route — the Reach dialog's), then the agent asks to be woken
  const rqId = (/\((rq-[^)]+)\)/.exec(cliLog()) || [])[1] || '';
  const g = rqId ? await A.evalJs(`fetch('/api/channels/reach-requests/${rqId}/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.json())`) : null;
  const accDone = await (async () => { for (let i = 0; i < 40; i++) { const r = (await api()).resolved.find((x) => x.id === acc.id); if (r) return r; await sleep(150); } return null; })();
  check('the owner approved the access request — its item resolves `allowed` (its card\'s record says «approved»)', !!accDone && accDone.resolvedBy === 'allowed', { rqId, g, accDone });
  await A.waitFor(`document.querySelector('.cn-card[data-item="${acc.id}"]')?.classList.contains('cn-done')`, 6000);
  const accRec = await A.evalJs(CARD(acc.id));
  check('…and on the page its card is the quiet one-line record «approved by you · HH:MM» in the same place (lane wake-approve-card: a person-only decision says who and when)', !!accRec && gateOf(accRec.done) && accRec.verb === 'approved by you' && verdictOf(/vibespace-channels request/.test(accRec.hostCmd)), accRec);
  say('then do:watch');
  const wr = await findOpen((i) => i.action && i.action.type === 'channel-watch-request');
  const seen = {};
  for (const [nm, P] of [['A', A], ['B', B]]) { await P.waitFor(`!!document.querySelector('.cn-card[data-item="${wr && wr.id}"]')`, 8000); seen[nm] = await P.evalJs(`window.__cnSeen[${JSON.stringify(wr && wr.id)}] || null`); }
  const lagA = seen.A && wr ? seen.A - wr.createdAt : null, lagB = seen.B && wr ? seen.B - wr.createdAt : null;
  check(`THE OWNER'S CASE: the watch request (wr-…, filed under 'channels' + about) is a card on BOTH clients within 1 s of its filing (A ${lagA} ms, B ${lagB} ms)`, !!wr && wr.sessionKey === 'channels' && wr.about === ask.sessionKey && lagA != null && lagB != null && lagA <= 1000 && lagB <= 1000, { wr, seen });
  const wA = await A.evalJs(CARD(wr && wr.id));
  check('…inside the tool card that ran `vibespace-channels watch … --mode wake`, saying who asks and what Approve writes, with the tray\'s Approve / Reject', !!wA && gateOf(wA.open) && gateOf(/vibespace-channels watch/.test(wA.hostCmd)) && gateOf(/asks to be woken by/.test(wA.text)) && gateOf(wA.approve) && wA.kind === 'approval' && verdictOf(/Waiting for you — an approval/.test(wA.head)), wA);
  await logHas(/### watch rc=/);
  check('…and the agent\'s tool output carries the ONE line to quote: «Filed for you: an approval — answer it on the card in this conversation or in … (wr-…)»', verdictOf(new RegExp('Filed for you: an approval — answer it on the card in this conversation or in the “For you” tray \\(' + (wr && wr.action.id) + '\\)').test(cliLog())), cliLog().slice(-900));
  await A.evalJs(`document.querySelector('.cn-card[data-item="${wr && wr.id}"]').scrollIntoView({ block: 'center' })`); await sleep(300);
  await A.shot('desktop-1280-watch-request.png');
  // …and the same card on a phone (client B at 375 touch for one look — then back to its desk)
  await B.front(); await B.device(375, 812); await B.load();
  await B.waitFor(`document.documentElement.dataset.vc === 'compact'`, 8000);
  await B.evalJs(`app.phoneHome?.hide?.(); true`).catch(() => null); await openChat(B);
  const onPhone = await B.waitFor(`!!document.querySelector('.cn-card[data-item="${wr && wr.id}"]') && document.querySelector('.cn-card[data-item="${wr && wr.id}"]').getClientRects().length > 0`, 12000);
  await B.evalJs(`document.querySelector('.cn-card[data-item="${wr && wr.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
  await B.shot('phone-375-watch-request.png');
  check('the watch request\'s card on a phone (375 touch): in its tool card, Approve / Reject 44 px tall', gateOf(onPhone) && (verdictOf(await B.evalJs(`(() => { const b = document.querySelector('.cn-card[data-item="${wr && wr.id}"] .ut-action-proposal[data-answer="approve"]'); return !!b && b.getBoundingClientRect().height >= 43.5; })()`))));
  await B.device(1280, 800, { mouse: true }); await B.load(); await openChat(B);
  await B.waitFor(`!!document.querySelector('.cn-card[data-item="${wr && wr.id}"]')`, 12000);
  // ④b's law reads THIS view later: the one that saw both filings open (its open slot the newest, the watch request) — marked, so
  // ④b knows whether it is still the same view or one built again since (a page sent to the back may rebuild its views)
  check('① client B\'s chat view is marked — the view that saw both filings open (④b reads the accordion on it)', (await B.evalJs(`(() => { const v = ${VIEW}; if (v) v.__ncBothSeen = 1; return !!v; })()`)) === true);
  await A.front();
  lap('① done');

  console.log('② THE STRIP «waiting for you · N» (lane needs-card-tail r10 — the attention dock above the message box): the kinds named, a tap on its question lands the newest card and flashes it');
  const chip = await A.evalJs(CHIP);
  check('the strip above the message box: «waiting for you · 2» naming an approval and a question; its question a button', !!chip && chip.text === 'waiting for you · 2' && gateOf(/an approval/.test(chip.title)) && gateOf(/a question/.test(chip.title)) && verdictOf(chip.clickable), chip);
  await A.evalJs(`(() => { const l = ${CHAT(SID)} && app.sessions.get(${CHAT(SID)}.id)._messageList; l.scrollTop = 0; return true; })()`); await sleep(500);
  const shown = await A.evalJs(`(document.querySelector('.chat-attn-dock:not([hidden]) .cad-rows > .ut-item') || {}).dataset?.id || null`);
  await A.press('.chat-attn-dock .cad-jump', { touch: false }) /* the landing is its own worded door (lane ui-phone-and-fit pick 0: the question now opens the item in place) */; await sleep(700);
  const land = await A.evalJs(CARD(wr && wr.id));
  check('…the strip shows the NEWEST (the watch request) and a tap on its question lands its card in view and flashes it (THE ONE LANDING)', shown === (wr && wr.id) && !!land && gateOf(land.flash) && gateOf(land.list) && land.rect.top >= land.list.top - 2 && land.rect.bottom <= land.list.bottom + 2, { shown, land });
  // acceptance round 4 (#3): A PASS THAT CHANGED NO CARD READS NO LAYOUT — the pass a broadcast runs, over cards already what
  // the store says (the watch request's Approve on screen): every rect read during it counted (the first three commits'
  // reconcile re-stamped every Allow of the page, a rect per hit, inside every card's patch)
  const reads = await A.evalJs(`(() => { const v = ${VIEW}; if (!v) return null; v._needsCards.render(); const P = Element.prototype, g = P.getBoundingClientRect, gc = P.getClientRects; let n = 0;
    const who = []; const note = (el) => { n++; if (who.length < 4) who.push(String(el.className || el.tagName).slice(0, 40) + ' ← ' + String(new Error().stack).split('\\n').slice(2, 5).map((s) => s.trim().replace(/^at /, '')).join(' ← ')); };
    P.getBoundingClientRect = function () { note(this); return g.call(this); }; P.getClientRects = function () { note(this); return gc.call(this); };
    try { v._needsCards.render(); } finally { P.getBoundingClientRect = g; P.getClientRects = gc; }
    return { n, who, approve: !!document.querySelector('.cn-card .ut-action-proposal.ut-proposal-approve'), cards: document.querySelectorAll('.cn-card').length }; })()`);
  check(`RED-able (round 4, #3): a pass that changed no card reads NO layout — ${reads && reads.n} rect reads over the pass (an Approve on screen, ${reads && reads.cards} cards)`, !!reads && gateOf(reads.approve) && reads.cards >= 2 && reads.n === 0, reads);
  lap('② done');

  if (!ARM_BUNDLE) check('②b the press arm\'s RED CONTROL bundle builds from this source (its anchor is this lane\'s line)', false, ARM_ERR);
  else try {
    console.log('②b THE PRESS ARM AND A SCROLL — RED first: the old stamp (a row pass only) refuses the first Approve after a scroll');
    mutant = { bundle: ARM_BUNDLE };
    await A.front(); await A.load(); await openChat(A);
    await A.waitFor(`!!document.querySelector('.cn-card[data-item="${wr && wr.id}"] .ut-action-proposal[data-answer="approve"]')`, 12000); await sleep(1200);
    const r = await scrollThenPress(A, wr && wr.id);
    const still = (await api()).open.some((i) => i.id === (wr && wr.id));
    check(`RED CONTROL: the old stamp — the transcript scrolled the Approve ${r.moved} px, it rested 1.5 s, the press is REFUSED («moved under the pointer») and the request stays open (the owner met it today)`, gateOf(r.moved) && gateOf(/moved under the pointer/.test(r.toast)) && verdictOf(still), { r, still });
  } catch (e) { fail++; console.log('  ✗ ②b threw: ' + (e?.message || e)); } finally { mutant = null; }
  console.log('③ Approve on client A after a scroll ⇒ accepted, approved on the hub; client B\'s card a quiet record, its tray item resolved');
  // the SAME person's press as ②b's RED: the transcript scrolls the Approve, it rests, a click where it stands — now ACCEPTED
  await A.front(); await A.load(); await openChat(A);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${wr && wr.id}"] .ut-action-proposal[data-answer="approve"]')`, 12000); await sleep(1200);
  const apAt = await scrollThenPress(A, wr && wr.id);
  const wrDone = await (async () => { for (let i = 0; i < 40; i++) { const r = (await api()).resolved.find((x) => x.id === (wr && wr.id)); if (r) return r; await sleep(150); } return null; })();
  check(`THE PRESS ARM: scrolled ${apAt && apAt.moved} px, rested, pressed ⇒ ACCEPTED — the hub approved the watch request (its item resolved \`allowed\`), no «moved under the pointer»`, !!wrDone && wrDone.status === 'done' && wrDone.resolvedBy === 'allowed' && !!apAt && !!apAt.moved && !/moved under the pointer/.test(apAt.toast || ''), { wrDone, apAt });
  await B.front();
  await B.waitFor(`document.querySelector('.cn-card[data-item="${wr && wr.id}"]')?.classList.contains('cn-done')`, 8000);
  const wB = await B.evalJs(CARD(wr && wr.id));
  check('client B: the watch request\'s card is now the quiet record «approved by you · HH:MM», still in its tool card', !!wB && gateOf(wB.done) && wB.verb === 'approved by you' && verdictOf(/vibespace-channels watch/.test(wB.hostCmd)), wB);
  const trayB = await B.evalJs(`(() => { const it = app._inboxModel?.byId(${JSON.stringify(wr && wr.id)}); return it ? it.status : null; })()`);
  check('client B\'s tray (the For-you store) holds it resolved; the chip says the one left', trayB === 'done' && (await B.evalJs(CHIP))?.text === 'waiting for you · a question', { trayB, chip: await B.evalJs(CHIP) });
  await B.evalJs(`document.querySelector('.cn-card[data-item="${wr && wr.id}"]').scrollIntoView({ block: 'center' })`); await sleep(300);
  await B.shot('desktop-1280-resolved.png');
  lap('③ done');

  console.log('④ A RELOAD keeps the open card at its tool card, and the chip');
  await A.front();
  await A.waitFor(`String(app.layoutManager._lastSentJson || '').includes(${CHAT(SID)}?.id || '§') && !app.layoutManager._unacked.length`, 12000);
  await A.load();
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${ask.id}"]')`, 15000);
  const ra = await A.evalJs(CARD(ask.id)), rw = await A.evalJs(CARD(wr && wr.id));
  check('after a reload: the ask\'s card is back OPEN in its tool card (its chips), the chip «waiting for you · a question» stands, the watch request\'s record «approved» in its own', !!ra && gateOf(ra.open) && gateOf(/vibespace-ask/.test(ra.hostCmd)) && ra.chips.length === 2 && (await A.evalJs(CHIP))?.text === 'waiting for you · a question' && !!rw && gateOf(rw.done) && rw.verb === 'approved by you', { ra, rw, chip: await A.evalJs(CHIP) });
  lap('④ done');

  console.log('④b ANSWERED ON ANOTHER CLIENT: the card patched in place');
  await B.front(); await B.waitFor(`!!document.querySelector('.cn-card[data-item="${ask.id}"].cn-open')`, 10000); await sleep(800);
  // THE ACCORDION ON THE SECOND PAGE (the 2.369.410 train's hosted red, 2026-11-18: this leg pressed Reply on a FOLDED card — cn-open
  // only says «unresolved», and a folded card's actions have no box). B's view saw the ask AND the watch request open (①), so its
  // open slot is the newest, the watch request; A resolved it (③) and a resolution never moves the slot — on that view the ask is
  // FOLDED, and ONE press on its row opens it in place. The law is read on the view ① marked (pinned there; a view built again
  // after ③ takes the only open item, the ask — one built between ① and ③ saw both and folds it the same — and the leg says
  // which view it judged); the press is proved to open THE card it pressed (marked before, the same element and view after);
  // then the leg does what a person does — a folded card is opened by a press on its row, the Reply pressed past the press arm
  const accB = await B.evalJs(`(() => { const v = ${VIEW}, c = document.querySelector('.cn-card[data-item="${ask.id}"]'); return { same: !!v && v.__ncBothSeen === 1, slot: v && v._needsCards ? v._needsCards._slot : null, open: !!c && c.classList.contains('cn-open'), fold: !!c && c.classList.contains('cn-fold') }; })()`);
  const OPENED = `(() => { const c = document.querySelector('.cn-card[data-item="${ask.id}"]'), b = c && c.querySelector('.ut-reply-btn'), r = b && b.getBoundingClientRect(); return !!c && c.classList.contains('cn-open') && !c.classList.contains('cn-fold') && !!r && r.width > 0 && r.height > 0; })()`;
  let unfolded = null;
  if (accB && accB.fold) {
    await B.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${ask.id}"]'); if (c) c.dataset.lawFold = '1'; return !!c; })()`);
    await B.press(`.cn-card[data-item="${ask.id}"] .ut-item > .ut-body > .ut-text`, { touch: false });
    unfolded = !!(await B.waitFor(`${OPENED} && document.querySelector('.cn-card[data-item="${ask.id}"]').dataset.lawFold === '1' && ${accB.same ? `(${VIEW})?.__ncBothSeen === 1` : 'true'}`, 4000));
  }
  check(`THE LAW ON THE SECOND PAGE (${accB && accB.same ? 'the view that saw both filings — not built again since ①' : 'a view built again since ①'}): the ask's card is folded exactly when the open slot is not the ask${accB && accB.same ? ' — here the slot stayed on the NEWER request the first client resolved, so the ask is FOLDED' : ''}; a folded card opens with ONE press on its row — THAT card, in place: open, not folded, its Reply with a box`,
    !!accB && gateOf(accB.open) && accB.fold === (accB.slot !== ask.id) && (!accB.same || (accB.slot === (wr && wr.id) && gateOf(accB.fold))) && (!accB.fold || unfolded === true), { accB, unfolded });
  // the Reply below is pressed on an OPEN card (whatever road opened it), past the press arm (ARM_MS 700: what an open moved under
  // the pointer answers nothing that long)
  if (!(await B.waitFor(OPENED, 6000))) throw new Error('④b: the ask\'s card on B is not OPEN and NOT FOLDED with a Reply that has a box — ' + JSON.stringify(await B.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${ask.id}"]'), b = c && c.querySelector('.ut-reply-btn'), r = b && b.getBoundingClientRect(); return { cls: c ? c.className : null, reply: !!b, w: r ? r.width : 0, h: r ? r.height : 0 }; })()`)));
  await sleep(900);
  // ANSWERED ELSEWHERE, PATCHED IN PLACE: B in front (a page sent to the back may rebuild its views on its return — not
  // this card's doing); «another client» (page A's own road, evaluated in the back — no input) answers the ask with its label
  await B.evalJs(`(() => { for (const c of document.querySelectorAll('.cn-card[data-item="${ask.id}"]')) c.dataset.probe = 'before'; return true; })()`);
  // acceptance round 3 (#4): the person on B is TYPING three lines in the card's reply box when A answers — the box, its text
  // and its focus survive (THE row's keep rule; the first two commits replaced the card's words with the quiet line)
  const TYPED = 'B is typing a longer answer —\nline two of it\nline three, not sent yet';
  await B.press(`.cn-card[data-item="${ask.id}"] .ut-reply-btn`, { touch: false });
  await B.waitFor(`document.activeElement === document.querySelector('.cn-card[data-item="${ask.id}"] .ut-reply textarea')`, 4000);
  await B.cdp('Input.insertText', { text: TYPED }); await sleep(200);
  const typed = await B.evalJs(`document.querySelector('.cn-card[data-item="${ask.id}"] .ut-reply textarea')?.value || ''`);
  const rep = await A.evalJs(`fetch('/api/user-todos/' + encodeURIComponent(${JSON.stringify(ask.id)}) + '/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'B — reports page' }) }).then((r) => r.status)`);
  await B.waitFor(`document.querySelector('.cn-card[data-item="${ask.id}"]')?.classList.contains('cn-done')`, 6000); await sleep(300);
  const same = await B.evalJs(`(() => { const all = [...document.querySelectorAll('.cn-card[data-item="${ask.id}"]')]; const ta = all[0]?.querySelector('.ut-reply textarea'); return { n: all.length, marked: all.filter((c) => c.dataset.probe === 'before').length, verb: all[0]?.querySelector('.cn-line-verb')?.textContent || '', box: !!ta, text: ta ? ta.value : null, focus: !!ta && document.activeElement === ta }; })()`);
  check('an answer from ANOTHER client: B\'s ask card becomes «you replied» — the SAME element, patched in place (never the transcript re-rendered)', rep === 200 && same.n === 1 && same.marked === 1 && same.verb === 'you replied', { rep, same });
  check(`RED-able (round 3, #4): B was typing three lines in that card's box — the box, the ${typed.split('\n').length} lines and the focus SURVIVE the answer (the quiet line above it)`, typed === TYPED && gateOf(same.box) && same.text === TYPED && verdictOf(same.focus), { typed, same });
  // acceptance round 4 (#2): EVERY road out of a kept box is ONE exit — B presses Esc in it (the panel's fold of a reply box):
  // the card is its one quiet line by the next frame, the text a draft (the first three commits left the line, the resolved
  // row and .cn-kept up — the record out of the run — until an unrelated broadcast)
  for (const type of ['keyDown', 'keyUp']) await B.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  const esc = await B.evalJs(`new Promise((res) => { let done = false; const read = (by) => { if (done) return; done = true; const c = document.querySelector('.cn-card[data-item="${ask.id}"]');
    res(c ? { by, line: !!c.querySelector(':scope > .cn-line'), rows: !!c.querySelector(':scope > .cn-rows'), kept: c.classList.contains('cn-kept'), box: !!c.querySelector('.ut-reply'), kids: c.children.length, draft: app._inboxModel.drafts?.get?.(${JSON.stringify(ask.id)}) || null } : null); };
    requestAnimationFrame(() => read('frame')); setTimeout(() => read('timer'), 400); })`);
  check(`RED-able (round 4, #2): Esc in the kept box — by the next ${esc && esc.by} the card is its ONE quiet line (no row, no box, not kept) and the three lines a draft`, !!esc && esc.by === 'frame' && gateOf(esc.line) && !esc.rows && !esc.kept && !esc.box && esc.kids === 1 && esc.draft === TYPED, esc);

  console.log('⑤ THE PHONE (375×812 touch): the card at the touch scale; the phone page\'s row is the same item; a chip answers both');
  await B.close();
  await A.cdp('Target.closeTarget', { targetId: tB.id }).catch(() => null); // one page left — a background page stalls CDP input
  await A.front();
  say('once more do:ask'); // the same words REOPEN the same item (the store's idempotent re-file) — its card moves to the new tool card
  await findOpen((i) => i.id === ask.id);
  await A.device(375, 812); await A.load();
  await A.waitFor(`document.documentElement.dataset.vc === 'compact'`, 8000);
  const homeRow = await A.waitFor(`!!document.querySelector('#phone-home .ut-item[data-id="${ask.id}"]')`, 6000);
  // the phone page's row IS the item: its «Chat» door goes to the conversation (and the page steps aside)
  const door = await A.evalJs(`(() => { const g = document.querySelector('#phone-home .ut-item[data-id="${ask.id}"] .ut-go'); if (!g) return null; const b = g.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (door) await A.tapAt(door.x, door.y);
  await A.waitFor(`!app.phoneHome?.shown?.()`, 6000);
  await openChat(A);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${ask.id}"]') && document.querySelector('.cn-card[data-item="${ask.id}"]').getClientRects().length > 0`, 12000); await sleep(800);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${ask.id}"]').scrollIntoView({ block: 'center' })`); await sleep(400);
  const sz = await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${ask.id}"]'); const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const small = [...c.querySelectorAll('button, summary, textarea, .ut-opt')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { n: e.className || e.tagName, w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 43.5 || x.h < 43.5);
    const tiny = []; const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.data.trim() || !vis(n.parentElement)) continue; const f = parseFloat(getComputedStyle(n.parentElement).fontSize); if (f < 13.95) tiny.push(n.parentElement.className + ' ' + f); }
    const sum = c.querySelector('.ut-detail-exp > summary'); const sr = sum && sum.getBoundingClientRect(), cr = c.querySelector('.ut-body').getBoundingClientRect();
    return { text: parseFloat(getComputedStyle(c.querySelector('.ut-text')).fontSize), small, tiny, foldRow: !!sr && sr.width >= cr.width - 2 && sr.height >= 43.5 }; })()`);
  await A.shot('phone-375-ask-chips.png');
  check(`the phone: the card's words 16 px, every target ≥ 44 × 44 (${sz.small.length} under), no text under 14 px (${sz.tiny.length}), the detail fold a full-width row`, sz.text >= 16 && !sz.small.length && !sz.tiny.length && verdictOf(sz.foldRow), sz);
  check('the phone page (its first screen) lists the SAME item the card shows; its «Chat» door lands on the conversation with the card', !!homeRow && !!door && !(await A.evalJs(`!!app.phoneHome?.shown?.()`)), { homeRow, door });
  const tapAim = await A.evalJs(`(() => { const e = document.querySelector('.cn-card[data-item="${ask.id}"] .ut-opt[data-idx="0"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, hit: hit ? (hit.className || hit.tagName) : null, isChip: !!(hit && hit.closest('.ut-opt')), disabled: e.disabled }; })()`);
  if (tapAim) await A.tapAt(tapAim.x, tapAim.y);
  const askDone = await (async () => { for (let i = 0; i < 40; i++) { const r = (await api()).resolved.find((x) => x.id === ask.id && x.reply && x.reply.text === 'A — payments fix'); if (r) return r; await sleep(150); } return null; })();
  await A.waitFor(`document.querySelector('.cn-card[data-item="${ask.id}"]')?.classList.contains('cn-done')`, 5000);
  const homeResolved = await A.evalJs(`(() => { const it = app._inboxModel.byId(${JSON.stringify(ask.id)}); return it && it.status; })()`);
  check('a chip on the phone card ANSWERS it (the reply is its label) — the card turns «you replied», the store (the phone page\'s row) resolved', !!askDone && askDone.status === 'done' && gateOf(askDone.reply) && gateOf(/^A — payments fix$/.test(askDone.reply.text)) && homeResolved === 'done' && (await A.evalJs(CARD(ask.id)))?.verb === 'you replied', { askDone, homeResolved, tapAim, toasts: await A.evalJs(`[...document.querySelectorAll('.global-toast, .toast')].map((x) => x.textContent).slice(-3)`) });
  await A.evalJs(`document.querySelector('.cn-card[data-item="${ask.id}"]').scrollIntoView({ block: 'center' })`); await sleep(300);
  await A.shot('phone-375-resolved.png');
  lap('⑤ done');

  console.log('⑥ THE ACCORDION: six open items ⇒ ONE open card + five folded rows (375 touch, 1280 mouse); a tap opens one in place');
  say('six at once do:q1 do:q2 do:q3 do:q4 do:q5 do:q6');
  const STRESS = /^Stress question \d+:/;
  const stress = async (n) => { const t0 = Date.now(); let o = []; while (Date.now() - t0 < 30000) { o = (await api()).open.filter((i) => STRESS.test(i.text)); if (o.length >= n) break; await sleep(200); } return (o.length >= n ? o : markTimedOut(o, 30000, `stress (${n} stress questions open)`)).sort((a, b) => a.createdAt - b.createdAt); };   // a wait that runs out says so (r1372; test-ci-gate §2p)
  const six = await stress(6);
  await logHas(/### q6 rc=/, 20000);
  check('setup: ONE agent turn ran vibespace-ask six times — six open questions of this conversation', six.length === 6 && verdictOf(six.every((i) => i.sessionKey === ask.sessionKey)), six.map((i) => i.text));
  const q = (k) => (six[k - 1] && six[k - 1].id) || '§';
  /** every waiting card on the page, as the person sees it (a card in a hidden record is not seen) */
  const ACC = `(() => { const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
    return [...document.querySelectorAll('.cn-card.cn-open')].filter(vis).map((c) => { const r = c.getBoundingClientRect(), row = c.querySelector('.ut-item'), tx = c.querySelector('.ut-text'), me = c.querySelector('.ut-meta');
      const cs = getComputedStyle(tx), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4, tr = tx.getBoundingClientRect(), mr = me.getBoundingClientRect();
      return { id: c.dataset.item, fold: c.classList.contains('cn-fold'), open: row.classList.contains('ut-open'), h: Math.round(r.height), top: Math.round(r.top), rowH: Math.round(row.getBoundingClientRect().height), textLines: Math.round(tr.height / lh), sameLine: Math.abs((tr.top + tr.bottom) / 2 - (mr.top + mr.bottom) / 2) < lh / 2, meta: (me.textContent || '').trim(), verbs: [...c.querySelectorAll('button, .ut-opt, summary, textarea')].filter(vis).length, head: vis(c.querySelector('.cn-head')), role: row.getAttribute('role') }; }); })()`;
  const sixUp = (P) => P.waitFor(`document.querySelectorAll('.cn-card.cn-open').length >= 6 && [...document.querySelectorAll('.cn-card.cn-open')].every((c) => c.getClientRects().length > 0)`, 15000);
  const toPhoneChat = async (P) => { // the phone's first screen stands over the chat after a load — its «Chat» door is the way in
    await P.waitFor(`document.documentElement.dataset.vc === 'compact' && !!document.querySelector('#phone-home .ut-item .ut-go')`, 10000);
    const d = await P.evalJs(`(() => { const ids = ${JSON.stringify(six.map((i) => i.id))}; const g = [...document.querySelectorAll('#phone-home .ut-item .ut-go')].find((x) => ids.includes(x.closest('.ut-item').dataset.id)); if (!g) return null; g.scrollIntoView({ block: 'center' }); const b = g.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
    if (d) await P.tapAt(d.x, d.y);
    await P.waitFor(`!app.phoneHome?.shown?.()`, 6000); await openChat(P);
  };
  const HIT = `(() => { const c = document.querySelector('.chat-attn-dock:not([hidden]) .cad-rows .ut-text'); if (!c || !c.offsetParent) return null; const r = c.getBoundingClientRect(); const on = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === c || c.contains(h)); };
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2; let up = 0, dn = 0, lf = 0, rt = 0; while (up < 60 && on(cx, cy - up - 1)) up++; while (dn < 60 && on(cx, cy + dn + 1)) dn++; while (lf < 400 && on(cx - lf - 1, cy)) lf++; while (rt < 400 && on(cx + rt + 1, cy)) rt++;
    return { text: (document.querySelector('.chat-attn-dock .cad-count') || {}).textContent || '', box: Math.round(r.width) + '×' + Math.round(r.height), hitW: lf + rt + 1, hitH: up + dn + 1, centre: on(cx, cy), bar: Math.round((document.querySelector('.chat-view .chat-status-bar') || c).getBoundingClientRect().height) }; })()`;
  /** the .358 mouse-target census (test-desktop-small-chrome ⑧), over the cards and the chip */
  const CARD_HITS = `(() => { const out = []; const clickable = (e) => { const cs = getComputedStyle(e); return cs.cursor === 'pointer' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none'; };
    for (const e of document.querySelectorAll('.cn-cards button, .cn-cards [role=button], .chat-attn-dock button, .chat-attn-dock [role=button]')) { if (!clickable(e) || e.disabled) continue; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || (hit !== e && !e.contains(hit) && !hit.contains(e))) continue; if (r.width >= 23.5 && r.height >= 23.5) continue;
      let a = e.parentElement, ok = false; while (a && a !== document.body) { const ar = a.getBoundingClientRect(); if ((a.tagName === 'BUTTON' || a.getAttribute('role') === 'button') && clickable(a) && ar.width >= 24 && ar.height >= 24) { ok = true; break; } a = a.parentElement; }
      if (!ok) out.push(String(e.className || e.tagName).split(' ').slice(0, 2).join('.') + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); }
    return out; })()`;
  // the point a person taps on a folded row: its question's line (round 4, #1 — the open holds THAT line, not the card's box)
  const aimAt = (P, id) => P.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c) return null; c.scrollIntoView({ block: 'center' }); const tx = c.querySelector('.cn-rows .ut-text') || c; const b = tx.getBoundingClientRect(); const x = b.left + Math.min(b.width / 2, 120), y = b.top + Math.min(b.height / 2, 9); const hit = document.elementFromPoint(x, y); return { x, y, top: b.top, onRow: !!(hit && hit.closest('.cn-card') === c) }; })()`);
  const topOf = (P, id) => P.evalJs(`(document.querySelector('.cn-card[data-item="${id}"] .cn-rows .ut-text') || document.querySelector('.cn-card[data-item="${id}"]'))?.getBoundingClientRect().top ?? null`);
  const openOnes = (cs) => cs.filter((c) => !c.fold);
  const at = (cs, id) => cs.find((c) => c.id === id) || {};

  // 375 touch — RED first (the open slot cut), then this tree
  if (!FOLD_BUNDLE) check('⑥ the accordion\'s RED CONTROL bundle builds from this source (its anchor is this lane\'s line)', false, FOLD_ERR);
  else try {
    mutant = { bundle: FOLD_BUNDLE };
    await A.device(375, 812); await A.load(); await toPhoneChat(A); await sixUp(A); await sleep(800);
    const r = await A.evalJs(ACC);
    check(`RED CONTROL (375): the first commit's shape — the six waiting cards all whole (${openOnes(r).length} open, ${r.reduce((s, c) => s + c.h, 0)} px of cards)`, r.length === 6 && openOnes(r).length === 6 && verdictOf(r.every((c) => c.verbs > 0)), r);
  } catch (e) { fail++; console.log('  ✗ ⑥ RED (375) threw: ' + (e?.message || e)); } finally { mutant = null; }
  await A.device(375, 812); await A.load(); await toPhoneChat(A); await sixUp(A); await sleep(800);
  const p = await A.evalJs(ACC), pf = p.filter((c) => c.fold);
  check(`375 touch: ONE open card — the newest — and five folded rows, each the sheet's row: the question on one line + its age, nothing else (rows ${pf.map((c) => c.h).join('/')} px, targets ${pf.map((c) => c.rowH).join('/')} px)`, p.length === 6 && openOnes(p).length === 1 && openOnes(p)[0].id === q(6) && openOnes(p)[0].verbs > 0 && gateOf(openOnes(p)[0].open) && pf.length === 5 && verdictOf(pf.every((c) => c.h <= 60 && c.rowH >= 43.5 && c.textLines === 1 && c.verbs === 0 && !c.head && c.role === 'button' && !c.open && /ago|now/.test(c.meta))), p);
  const hp = await A.evalJs(HIT);
  check(`⑦ THE STRIP's question at 375 touch (r10 — the chip's place): a ≥ 44 × 44 target by hit-testing (${hp && hp.hitW}×${hp && hp.hitH}; box ${hp && hp.box}, the bar ${hp && hp.bar} px)`, !!hp && gateOf(hp.centre) && hp.hitW >= 44 && hp.hitH >= 44 && verdictOf(/waiting for you · 6 questions/.test(hp.text)), hp);
  // acceptance round 3 (m3): the bar grew 40 → 44 the instant a filing landed (the composer 4 px under a finger) — it keeps its
  // 40 px (the one-line bar of test-turn-truth-ui) with the chip on show, the 44 px hit area reaching past its edges
  // (lane mask-value-shape, the strip's step two: the phone bar is the strip's TWO rows now — ≤ 84 px, test-turn-truth-ui's bound)
  check(`m3 the phone's status bar stays ${hp && hp.bar} px (the strip's two rows, ≤ 84 — r10: nothing that waits on the person rides it; the strip above the message box carries it), the strip's target 44 tall`, !!hp && hp.bar <= 84 && hp.hitH >= 44, hp);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${q(1)}"]')?.scrollIntoView({ block: 'start' }); true`); await sleep(300);
  await A.shot('phone-375-accordion.png');
  const a3 = await aimAt(A, q(3)); await sleep(250);
  if (a3) await A.tapAt(a3.x, a3.y);
  await sleep(400);
  const p2 = await A.evalJs(ACC), t3 = await topOf(A, q(3));
  // r13 (the .365 runner, both tries: «-15 px»): THE RULE IS openCard's, MEASURED — the line is held under the finger when the
  // opened card's verbs fit above the list's bottom; when they would not (the fonts decide its lines: the runner's DejaVu wraps
  // one more), it moves up by exactly the planned reveal (never past the list's top) — the room is measured here, never assumed
  const room3 = await A.evalJs(`(() => { const v = ${VIEW}, l = v && v._messageList, el = document.querySelector('.cn-card[data-item="${q(3)}"]'); if (!l || !el) return null; const lr = l.getBoundingClientRect();
    const vs = [...el.querySelectorAll(':scope > .cn-rows :is(button, textarea)')].filter((b) => b.getClientRects().length); return { listTop: lr.top, listBottom: lr.bottom, low: vs.length ? Math.max(...vs.map((b) => b.getBoundingClientRect().bottom)) : null }; })()`);
  const moved3 = a3 && t3 != null ? t3 - a3.top : null;
  const need3 = room3 && room3.low != null && moved3 != null ? Math.max(0, Math.min(Math.ceil(room3.low - moved3 - room3.listBottom), Math.floor(a3.top - room3.listTop))) : null;
  check(`375: a tap on a folded row (the third) opens it ${need3 ? `with the planned reveal of ${need3} px (its verbs would end ${need3} px under the list at this font — the line moved ${Math.round(moved3)} px, exactly that)` : `IN PLACE (its line held under the finger: ${moved3 != null ? Math.round(moved3) : '?'} px)`} and folds the newest — still ONE open, its verbs back`,
    !!a3 && gateOf(a3.onRow) && openOnes(p2).length === 1 && openOnes(p2)[0].id === q(3) && at(p2, q(3)).verbs > 0 && gateOf(at(p2, q(6)).fold) && need3 != null && Math.abs(moved3 + need3) <= 2, { a3, t3, moved3, need3, room3, p2 });
  await A.shot('phone-375-accordion-opened.png');
  lap('⑥ 375 done');

  // 1280 mouse — RED first, then this tree
  if (FOLD_BUNDLE) try {
    mutant = { bundle: FOLD_BUNDLE };
    await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A); await sixUp(A); await sleep(800);
    const r = await A.evalJs(ACC);
    check(`RED CONTROL (1280): the first commit's shape — the six waiting cards all whole (${openOnes(r).length} open, ${r.reduce((s, c) => s + c.h, 0)} px of cards)`, r.length === 6 && openOnes(r).length === 6 && verdictOf(r.every((c) => c.verbs > 0)), r);
  } catch (e) { fail++; console.log('  ✗ ⑥ RED (1280) threw: ' + (e?.message || e)); } finally { mutant = null; }
  await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A); await sixUp(A); await sleep(800);
  const d = await A.evalJs(ACC), df = d.filter((c) => c.fold);
  check(`1280: ONE open card — the newest — and five ONE-LINE rows: the question and « · age» on one line, no verb, no head, the row a ≥ 24 px target (rows ${df.map((c) => c.h).join('/')} px)`, d.length === 6 && openOnes(d).length === 1 && openOnes(d)[0].id === q(6) && openOnes(d)[0].verbs > 0 && df.length === 5 && verdictOf(df.every((c) => c.h <= 30 && c.rowH >= 23.5 && c.textLines === 1 && c.sameLine && c.verbs === 0 && !c.head && c.role === 'button' && /ago|now/.test(c.meta))), d);
  const hd = await A.evalJs(HIT), census = await A.evalJs(CARD_HITS);
  check(`⑦ THE STRIP's question at 1280: a ≥ 24 × 24 target by hit-testing (${hd && hd.hitW}×${hd && hd.hitH}; box ${hd && hd.box}) — and every visible clickable in the cards and the strip ≥ 24 × 24 (${census.length} under)`, !!hd && gateOf(hd.centre) && hd.hitW >= 24 && hd.hitH >= 24 && census.length === 0, { hd, census });
  const a2 = await aimAt(A, q(2)); await sleep(250);
  if (a2) await A.clickAt(a2.x, a2.y);
  await sleep(300);
  const d2 = await A.evalJs(ACC), t2 = await topOf(A, q(2));
  check(`1280: a click on a folded row (the second) opens it IN PLACE (its line held: ${a2 && t2 != null ? Math.round(t2 - a2.top) : '?'} px) and folds the newest — ONE open`, !!a2 && gateOf(a2.onRow) && openOnes(d2).length === 1 && openOnes(d2)[0].id === q(2) && gateOf(at(d2, q(6)).fold) && Math.abs(t2 - a2.top) <= 2, { a2, t2, d2 });
  await A.evalJs(`(() => { const r = document.querySelector('.cn-card[data-item="${q(4)}"] .ut-item'); r.scrollIntoView({ block: 'center' }); r.focus(); return document.activeElement === r; })()`);
  await A.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await A.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(300);
  const d3 = await A.evalJs(ACC), focus3 = await A.evalJs(`(() => { const a = document.activeElement; return a ? { card: a.closest('.cn-card')?.dataset.item || null, cls: String(a.className || a.tagName) } : null; })()`);
  check('1280: Enter on a focused folded row (the fourth) opens it and folds the one open before — ONE open; the focus moves to its first answer', openOnes(d3).length === 1 && openOnes(d3)[0].id === q(4) && gateOf(at(d3, q(2)).fold) && !!focus3 && focus3.card === q(4) && verdictOf(/ut-opt|ut-act/.test(focus3.cls)), { d3, focus3 });
  await A.evalJs(`document.querySelector('.cn-card[data-item="${q(1)}"]')?.scrollIntoView({ block: 'start' }); true`); await sleep(300);
  await A.shot('desktop-1280-accordion.png');
  lap('⑥⑦ 1280 done');

  /** THE OPEN BY THE PERSON, MEASURED (round 4, #1): the folded row's question line — its point, the line's top every frame
   *  for ~0.9 s from the press (a bottom-follow chain lands a frame or ten after it), then where the opened card's lowest verb
   *  and the list's bottom are. `held`: the line never dropped, the answers are inside the list, and the line either stayed
   *  (the card fits) or rose by exactly what brought the lowest verb to the bottom edge (the minimum) */
  const LINE = (id) => `document.querySelector('.cn-card[data-item="${id}"] .cn-rows .ut-text')`;
  const spot = (P, id) => P.evalJs(`(() => { const v = ${VIEW}; const c = document.querySelector('.cn-card[data-item="${id}"]'), tx = ${LINE(id)}; if (!v || !c || !tx) return null; const r = tx.getBoundingClientRect(), lr = v._messageList.getBoundingClientRect(); const x = r.left + Math.min(r.width / 2, 120), y = r.top + Math.min(r.height / 2, 9); const hit = document.elementFromPoint(x, y); return { x, y, top: r.top, seen: r.top >= lr.top && y <= lr.bottom, onRow: !!(hit && hit.closest('.cn-card') === c), fold: c.classList.contains('cn-fold') }; })()`);
  const track = (P, id) => P.evalJs(`(() => { window.__cnTrack = []; const t0 = performance.now(); const f = () => { const tx = ${LINE(id)}; if (tx) window.__cnTrack.push(Math.round(tx.getBoundingClientRect().top * 10) / 10); if (performance.now() - t0 < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); return true; })()`);
  const opened = async (P, id, s) => { await sleep(950); return P.evalJs(`(() => { const v = ${VIEW}, l = v._messageList, c = document.querySelector('.cn-card[data-item="${id}"]'), tx = ${LINE(id)}; const tr = window.__cnTrack || [], lr = l.getBoundingClientRect(), r1 = (x) => Math.round(x * 10) / 10;
    const verbs = [...c.querySelectorAll('.cn-rows button')].filter((b) => b.getClientRects().length); const low = verbs.length ? Math.max(...verbs.map((b) => b.getBoundingClientRect().bottom)) : null; const head = c.querySelector(':scope > .cn-head');
    return { drop: tr.length ? r1(Math.max(...tr) - ${s.top}) : null, end: r1(tx.getBoundingClientRect().top - ${s.top}), low: low == null ? null : r1(low), bottom: r1(lr.bottom), head: !!head && head.getClientRects().length > 0 && head.getBoundingClientRect().bottom <= tx.getBoundingClientRect().top + 1, open: !c.classList.contains('cn-fold'), pinned: v._pinned }; })()`); };
  const held = (o) => !!o && o.open && o.head && o.drop != null && o.drop <= 1 && o.low != null && o.low <= o.bottom + 1 && (Math.abs(o.end) <= 1 || (o.end < 0 && Math.abs(o.low - o.bottom) <= 2));
  const how = (o) => { if (!o) return '?'; const inside = Math.round((o.bottom - o.low) * 10) / 10, v = inside >= 0 ? `its lowest verb ${inside} px inside` : `its lowest verb ${-inside} px BELOW the list`;
    return Math.abs(o.end) <= 1 ? `held ${o.end} px, ${v}` : o.end > 0 ? `DROPPED ${o.end} px, ${v}` : `rose ${-o.end} px, ${v}`; };

  console.log('⑥b THE TAP HOLDS ITS ROW ON A PINNED VIEW (acceptance round 3, #2; round 4, #1: the TEXT LINE held, the answers inside)');
  // THE FONT PASS (the .400 hosted red — 主开发 18:47Z): the runner's default sans is DejaVu Sans, WIDER than this box's Noto Sans;
  // pick 0 draws a card's options whole, so there an opened card is a line taller. The same presses run again with the chat
  // drawn in DejaVu Sans (installed here — the runner note: injecting the face on the measured element gives the runner's
  // positions), so this box sees the runner's wrap. The face is read back first (a canvas width against monospace).
  const pinnedHold = async (face) => {
    await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A);
    if (face) {
      const has = await A.evalJs(`(() => { const c = document.createElement('canvas').getContext('2d'), w = (f) => { c.font = f; return c.measureText('Reply options wrap whole 回复').width; }; return w('16px "${face}", monospace') !== w('16px monospace'); })()`);
      check(`⑥b font pass: «${face}» is installed and drawn (a canvas width that is not the fallback's)`, verdictOf(has));
      await A.evalJs(`(() => { const st = document.createElement('style'); st.id = 'vs-font-pass'; st.textContent = '.chat-view, .chat-view * { font-family: "${face}", "Noto Sans CJK SC", sans-serif !important; }'; document.head.appendChild(st); return true; })()`);
    }
    await sixUp(A); await sleep(1500);
    // THE ROW IT PRESSES IS WHOLLY IN VIEW, BY ITS OWN GEOMETRY (the .400 font repro, 主开发 19:10Z: in the runner's wider face the
    // newest card — its options whole — stood a line taller and pushed the folded row above it until its text line began above
    // the list's top; the press still landed, but a row a person cannot see proves nothing, so «seen» stays a precondition).
    // At the live tail no row above the newest is seen if that one is not, so the WINDOW grows by what is missing (it keeps its
    // share of the workspace; the pinned view follows its tail) — never a scroll, never a count; on this box's face it grows 0
    let grown = 0;
    for (let k = 0; k < 4; k++) {
      const miss = await A.evalJs(`(() => { const v = ${VIEW}, tx = ${LINE(q(5))}; if (!v || !tx) return null; return Math.ceil(v._messageList.getBoundingClientRect().top - tx.getBoundingClientRect().top); })()`);
      if (miss == null || miss <= 0) break;
      grown += miss + 24; await A.device(1280, 800 + grown, { mouse: true }); await sleep(900);
    }
    const pinned0 = await A.evalJs(`${VIEW}?._pinned === true`);
    const s5 = await spot(A, q(5));
    if (s5) { await track(A, q(5)); await A.clickAt(s5.x, s5.y); }
    const o5 = s5 ? await opened(A, q(5), s5) : null;
    const s6 = await spot(A, q(6));
    if (s6) { await track(A, q(6)); await A.clickAt(s6.x, s6.y); }
    const o6 = s6 ? await opened(A, q(6), s6) : null;
    const after = await A.evalJs(ACC), pinned1 = await A.evalJs(`${VIEW}?._pinned`), tail1 = await A.evalJs(`(() => { const l = ${VIEW}._messageList; return l.scrollHeight - l.scrollTop - l.clientHeight < 50; })()`);
    // the pin follows the landing (the chat's own law, PINNED ⇔ AT THE LIVE TAIL < 50 px — round 4: a line held at the very
    // end leaves the view AT the tail, pinned; an open that grew the card past the edge leaves it a reader's position)
    check(`RED-able${face ? ' (' + face + ' — the hosted runner\'s face)' : ''}: on a PINNED view (the live tail, never scrolled) a click on the folded row above the newest holds its TEXT LINE under the pointer (${how(o5)}, every frame for 0.9 s; its card fits) — then the one below it: ${how(o6)} — never dropped, the answers inside; the pin follows the landing (${pinned1 ? 'pinned' : 'unpinned'}, ${tail1 ? 'at' : 'off'} the live tail) [every conjunct, so a hosted red names its own (.400 mirror 2): worst frame ${o5 && o5.drop} / ${o6 && o6.drop} px · the window grown ${grown} px for the row to be wholly seen · rows seen-on-folded ${!!s5 && s5.seen && s5.onRow && s5.fold} / ${!!s6 && s6.seen && s6.onRow && s6.fold} · heads ${o5 && o5.head} / ${o6 && o6.head} · opened ${o5 && o5.open} / ${o6 && o6.open} · pinned before ${pinned0} · open now ${openOnes(after).map((c) => c.id).join(',') || 'none'}]`, gateOf(pinned0) && !!s5 && gateOf(s5.seen) && gateOf(s5.onRow) && gateOf(s5.fold) && gateOf(held(o5)) && Math.abs(o5.end) <= 1 && !!s6 && gateOf(s6.seen) && gateOf(s6.onRow) && gateOf(s6.fold) && gateOf(held(o6)) && pinned1 === tail1 && openOnes(after).length === 1 && openOnes(after)[0].id === q(6), { pinned0, s5, o5, s6, o6, pinned1, tail1, open: openOnes(after).map((c) => c.id) });
  };
  await pinnedHold('DejaVu Sans');   // first: the box's own pass reloads the page after it, so ⑥c and every leg after
  await pinnedHold(null);            // it start from the box's face, exactly as before
  await A.device(1280, 800, { mouse: true }); await sleep(300); // (the box's pass grows nothing — 1280 × 800 for ⑥c, as before)

  lap('⑥b done');

  console.log('⑥c THE BOTTOM EDGE (acceptance round 4, #1): a folded row ON the list\'s bottom edge — the line never drops, the answers come inside');
  /** the person's pick open (the fifth) ⇒ the one after it a folded row, the transcript moved so that row sits ON the bottom edge */
  const toEdge = async (P, pick = q(5), id = q(6)) => { const ok = await P.evalJs(`(() => { const v = ${VIEW}; if (!v) return false; v._needsCards.openCard(${JSON.stringify(pick)}); const l = v._messageList, c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c || !c.classList.contains('cn-fold')) return false; l.scrollTop += c.getBoundingClientRect().bottom - (l.getBoundingClientRect().bottom - 2); return true; })()`); await sleep(900); return ok; };
  /** two presses at one point, as a double click / a double tap — then what the point holds now, and the toasts */
  const twice = async (P, s, touch, id) => {
    if (touch) { for (let k = 0; k < 2; k++) { await P.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s.x, y: s.y }] }); await sleep(40); await P.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(110); } }
    else { await P.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s.x, y: s.y }); for (let k = 1; k <= 2; k++) { await P.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: s.x, y: s.y, button: 'left', clickCount: k }); await sleep(30); await P.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: s.x, y: s.y, button: 'left', clickCount: k }); await sleep(90); } }
    await sleep(900);
    return P.evalJs(`(() => { const h = document.elementFromPoint(${s.x}, ${s.y}); const b = h && h.closest('button'); return { verb: b ? String(b.className).split(' ').slice(0, 3).join('.') : null, inCard: !!(h && h.closest('.cn-card[data-item="${id}"]')), toast: [...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | ') }; })()`);
  };
  const edge = async (P, touch, size) => {
    const ok = await toEdge(P);
    const s = ok ? await spot(P, q(6)) : null;
    if (s) { await track(P, q(6)); await (touch ? P.tapAt(s.x, s.y) : P.clickAt(s.x, s.y)); }
    const o = s ? await opened(P, q(6), s) : null;
    check(`RED-able (${size}): the folded row ON the bottom edge — a ${touch ? 'tap' : 'click'} opens it with its line never dropping (${o && o.drop} px at worst) and its lowest verb brought inside by the minimum scroll (${how(o)})`, gateOf(ok) && !!s && gateOf(s.seen) && gateOf(s.onRow) && gateOf(s.fold) && gateOf(held(o)) && o.end < -1, { ok, s, o });
    // …and a DOUBLE press there: the second lands on what the reveal moved under the pointer — and answers nothing (the card
    // refuses its verbs for ARM_MS, the press arm's law; this tree's own guard of the move it makes)
    const ok2 = await toEdge(P);
    const s2 = ok2 ? await spot(P, q(6)) : null;
    const under = s2 ? await twice(P, s2, touch, q(6)) : null;
    const it6 = (await api()).open.find((i) => i.id === q(6));
    check(`(${size}) a DOUBLE ${touch ? 'tap' : 'click'} there: the second press lands on ${under && under.verb ? 'its verb ' + under.verb : 'no verb'} — and answers nothing (the item still waiting, no reply${under && under.verb ? ', «moved under the pointer» said' : ''})`, gateOf(ok2) && !!s2 && !!under && gateOf(under.inCard) && !!it6 && !it6.reply && (!under.verb || verdictOf(/moved under the pointer/.test(under.toast))), { s2, under, it6: it6 && { status: it6.status, reply: it6.reply || null } });
  };
  await A.device(375, 812); await A.load(); await toPhoneChat(A); await sixUp(A); await sleep(800);
  await edge(A, true, '375 touch');
  await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A); await sixUp(A); await sleep(800);
  await edge(A, false, '1280 mouse');
  lap('⑥c done');

  console.log('⑧ THE COUNT IS ONE SOURCE: a frame sampler while a 7th question is filed, then Mark done on it');
  const SAMPLE = `(() => { window.__cnFrames = []; let last = ''; window.__cnSampling = true; const gen = (window.__cnGen = (window.__cnGen || 0) + 1); // one sampler at a time
    const tick = () => { const c = document.querySelector('.chat-attn-dock:not([hidden]) .cad-count'); const s = c && c.offsetParent ? c.textContent.trim() : ''; const m = /· (\\d+)/.exec(s); const n = !s ? 0 : m ? Number(m[1]) : 1;
      const cards = [...document.querySelectorAll('.cn-card.cn-open')].filter((x) => x.getClientRects().length > 0).length; const k = n + '/' + cards;
      if (k !== last) { last = k; window.__cnFrames.push(k); } if (window.__cnSampling && window.__cnGen === gen) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); return true; })()`;
  const frames = async () => { await sleep(600); return A.evalJs(`(() => { window.__cnSampling = false; return window.__cnFrames; })()`); };
  await A.evalJs(SAMPLE);
  say('one more do:q7');
  const seven = await stress(7);
  const q7 = seven.find((i) => /^Stress question 7:/.test(i.text));
  await A.waitFor(`document.querySelectorAll('.cn-card.cn-open').length >= 7 && /· 7 /.test(document.querySelector('.chat-attn-dock:not([hidden]) .cad-count')?.textContent || '')`, 10000);
  const f1 = await frames();
  const op7 = openOnes(await A.evalJs(ACC));
  check(`a filing ⇒ the chip and the cards move TOGETHER, frame by frame (${f1.join(' → ')}): 6/6 → 7/7, never one without the other — and the new one takes the open slot`, !!q7 && f1.length >= 2 && f1[0] === '6/6' && f1[f1.length - 1] === '7/7' && gateOf(f1.every((k) => k.split('/')[0] === k.split('/')[1])) && op7.length === 1 && op7[0].id === q7.id, { f1, op7, q7: q7 && q7.id });
  await A.evalJs(SAMPLE);
  await A.press(`.cn-card[data-item="${q7 && q7.id}"] .ut-done`, { touch: false });
  const q7Done = await (async () => { for (let i = 0; i < 40; i++) { const r = (await api()).resolved.find((x) => x.id === (q7 && q7.id)); if (r) return r; await sleep(150); } return null; })();
  await A.waitFor(`document.querySelector('.cn-card[data-item="${q7 && q7.id}"]')?.classList.contains('cn-done') && /· 6 /.test(document.querySelector('.chat-attn-dock:not([hidden]) .cad-count')?.textContent || '')`, 8000);
  const f2 = await frames();
  check(`Mark done on it ⇒ both N again in the same frame (${f2.join(' → ')}): 7/7 → 6/6`, !!q7Done && f2.length >= 2 && f2[0] === '7/7' && f2[f2.length - 1] === '6/6' && verdictOf(f2.every((k) => k.split('/')[0] === k.split('/')[1])), { f2, q7Done: q7Done && q7Done.status });
  lap('⑧ done');

  console.log('⑧b THE OPEN SLOT MOVES ONLY ON A FILING (acceptance round 3, #3): the newest answered elsewhere, then the pick itself');
  {
    const a2b = await aimAt(A, q(2)); await sleep(250);
    if (a2b) await A.clickAt(a2b.x, a2b.y);
    await sleep(300);
    const picked = openOnes(await A.evalJs(ACC));
    const resolve = (id) => A.evalJs(`fetch('/api/user-todos/' + encodeURIComponent(${JSON.stringify(id)}), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'done' }) }).then((r) => r.status)`);
    const st6 = await resolve(q(6)); // another client / the tray / the expiry / the agent — the route every one of them reaches
    await A.waitFor(`document.querySelector('.cn-card[data-item="${q(6)}"]')?.classList.contains('cn-done')`, 8000); await sleep(400);
    const r1 = await A.evalJs(ACC);
    check(`RED-able: the person opened the second; the NEWEST is answered elsewhere (POST ${st6}) — the second STAYS open, nothing else opens (${openOnes(r1).map((c) => c.id === q(2) ? 'q2' : c.id).join(', ') || 'none'} open)`, picked.length === 1 && picked[0].id === q(2) && st6 === 200 && openOnes(r1).length === 1 && openOnes(r1)[0].id === q(2) && r1.length === 5, { picked: picked.map((c) => c.id), r1 });
    const st2 = await resolve(q(2));
    await A.waitFor(`document.querySelector('.cn-card[data-item="${q(2)}"]')?.classList.contains('cn-done')`, 8000); await sleep(400);
    const r2 = await A.evalJs(ACC), line2 = await A.evalJs(`!!document.querySelector('.cn-card[data-item="${q(2)}"].cn-done > .cn-line')`);
    check(`RED-able: the pick ITSELF answered (POST ${st2}) — its quiet line stays where it was and the next card is NOT opened by itself (${openOnes(r2).length} open of ${r2.length} waiting)`, st2 === 200 && gateOf(line2) && r2.length === 4 && openOnes(r2).length === 0 && verdictOf(r2.every((c) => c.fold)), { line2, r2 });
  }
  console.log('⑨ A KEPT CARD STAYS IN THE PASS (acceptance round 4, #4): its item leaves the snapshot\'s resolved tail while the box is in use');
  {
    const id3 = q(3), TYPED3 = 'A is still typing this one';
    const a3b = await aimAt(A, id3); await sleep(250);
    if (a3b) await A.clickAt(a3b.x, a3b.y);
    await sleep(900);
    await A.press(`.cn-card[data-item="${id3}"] .ut-reply-btn`, { touch: false });
    await A.waitFor(`document.activeElement === document.querySelector('.cn-card[data-item="${id3}"] .ut-reply textarea')`, 4000);
    await A.cdp('Input.insertText', { text: TYPED3 }); await sleep(200);
    const st3 = await A.evalJs(`fetch('/api/user-todos/' + encodeURIComponent(${JSON.stringify(id3)}), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'done' }) }).then((r) => r.status)`);
    await A.waitFor(`document.querySelector('.cn-card[data-item="${id3}"]')?.classList.contains('cn-kept')`, 8000); await sleep(400);
    // THE TAIL MOVES ON: the store's snapshot keeps the newest 15 resolved + the last hour (src/user-todos.js RESOLVED_TAIL /
    // RESOLVED_RECENT_MS) — an hour is not a suite's to wait, so page A's copy becomes the snapshot that no longer lists it
    // (what the next broadcast would carry), and the page's clock moves on three minutes; the next pass must patch the kept
    // card («3min ago») — the first three commits left it frozen («just now») for as long as the box was in use
    const aged = await A.evalJs(`new Promise((res) => { const m = app._inboxModel, v = ${VIEW}; m.todos.resolved = m.todos.resolved.filter((i) => i.id !== ${JSON.stringify(id3)});
      const real = Date.now; window.__cnRealNow = real; Date.now = () => real() + 3 * 60e3; v._needsCards.schedule();
      setTimeout(() => { const c = document.querySelector('.cn-card[data-item="${id3}"]'), ta = c && c.querySelector('.ut-reply textarea'); res({ listed: !!m.byId(${JSON.stringify(id3)}), ago: c ? (c.querySelector('.cn-line-ago')?.textContent || '') : null, kept: !!c && c.classList.contains('cn-kept'), text: ta ? ta.value : null, focus: !!ta && document.activeElement === ta }); }, 300); })`);
    check(`RED-able (round 4, #4): the kept card's item left the snapshot's tail while A types in its box — the card is STILL patched («${aged && aged.ago}» three minutes on), its box, text and focus kept`, st3 === 200 && !!aged && !aged.listed && gateOf(/3\s?min ago/.test(aged.ago || '')) && gateOf(aged.kept) && aged.text === TYPED3 && verdictOf(aged.focus), { st3, aged });
    // …and once A LEAVES the box (a blur — through the panel's one exit), the normal removal applies
    await A.evalJs(`document.activeElement?.blur?.(); true`);
    const gone = await A.waitFor(`!document.querySelector('.cn-card[data-item="${id3}"]')`, 4000);
    const draft = await A.evalJs(`app._inboxModel.drafts?.get?.(${JSON.stringify(id3)}) || null`);
    await A.evalJs(`(() => { if (window.__cnRealNow) Date.now = window.__cnRealNow; return true; })()`);
    check('…and once A leaves the box (a blur — the panel\'s one exit), the normal removal applies: the card goes (its item no longer listed), the typed text a draft', gateOf(gone) && draft === TYPED3, { gone, draft });
  }
  // ⑥c's guard's RED CONTROL, LAST (it answers an item): THIS source without the card's refusal of a moved verb — the reveal
  // at the bottom edge puts a verb under the pointer, and a double click's second press answers with it (the press arm alone
  // covers an Allow / an Approve — never a chip, a Mark done)
  if (!GUARD_BUNDLE) check('⑥c the guard\'s RED CONTROL bundle builds from this source (its anchor is this lane\'s line)', false, GUARD_ERR);
  else try {
    mutant = { bundle: GUARD_BUNDLE };
    await A.device(1280, 800, { mouse: true }); await A.load(); await openChat(A);
    await A.waitFor(`!!document.querySelector('.cn-card[data-item="${q(5)}"]') && !!document.querySelector('.cn-card[data-item="${q(4)}"]')`, 15000); await sleep(800);
    const ok = await toEdge(A, q(4), q(5));
    const s = ok ? await spot(A, q(5)) : null;
    // lane ui-phone-and-fit pick 0 (THE OPTIONS LAW: «Reply:» once, then wrapping pills): the reveal no longer puts a verb on
    // the exact point — the control's second press goes to the verb the reveal moved onto the POINTER'S ROW (the nearest on
    // its line), right after the first: without the refusal it answers, as the release's point did
    const twiceNear = async (P, p, id) => {
      await P.clickAt(p.x, p.y); await sleep(90);
      const n = await P.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c) return null; const vs = [...c.querySelectorAll('.cn-rows button')].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom, cls: String(b.className).split(' ')[0] }; }).filter((b) => ${p.y} >= b.top - 14 && ${p.y} <= b.bottom + 14).sort((a, b) => Math.abs(a.x - ${p.x}) - Math.abs(b.x - ${p.x})); return vs[0] || null; })()`);
      if (!n) return { verb: null, inCard: false, toast: '', near: null };
      await P.clickAt(n.x, n.y); await sleep(900);
      return { verb: n.cls, inCard: true, toast: '', near: n };
    };
    const under = s ? await twiceNear(A, s, q(5)) : null;
    const t5 = await api(), r5 = t5.resolved.find((i) => i.id === q(5)) || t5.open.find((i) => i.id === q(5));
    // (the card answered is a quiet line by then — what the point holds afterwards is no longer the verb it pressed)
    check(`RED CONTROL: without the card's refusal, a double click on the folded row at the bottom edge ANSWERS it with what the reveal moved under the pointer (the fifth ${r5 && r5.status}${r5 && r5.reply ? `, replied «${r5.reply.text}»` : ''} — the first press only opened it)`, gateOf(ok) && !!s && !!under && !!r5 && (r5.status !== 'open' || !!r5.reply), { ok, s, under, r5: r5 && { status: r5.status, reply: r5.reply || null } });
  } catch (e) { fail++; console.log('  ✗ ⑥c guard RED threw: ' + (e?.message || e)); } finally { mutant = null; }
  // ── ROUND 5: three short conversations of their own (a window each; the others closed — one list, its own geometry) ──
  const { J, newConv, sayTo, byText, openOnly, toConv } = chatNeedsKit({ hubWs, WORK, api, sleep, CHAT }); // scripts/chat-needs-kit.mjs (shared with the strip half)
  const lineTop = (P, id) => P.evalJs(`${LINE(id)}?.getBoundingClientRect().top ?? null`);
  const fits = (P) => P.evalJs(`(() => { const l = ${VIEW}?._messageList; return l ? { sh: l.scrollHeight, ch: l.clientHeight, fits: l.scrollHeight <= l.clientHeight + 1 } : null; })()`);

  console.log('⑩ A HOLD THE LIST CANNOT HONOUR (acceptance round 5, #1): a transcript that fits its list, two asks — the refusal keyed on the MEASURED landing');
  // the candidates: a desk window's width (the second's question wraps — its chips stand lower) / a phone's height
  const DESK = [560, 640, 480, 760, 900, 420].map((ww) => ({ w: 1280, h: 800, win: { w: ww, h: 720 }, says: `a ${ww} px window` }));
  const PHONE = [812, 900, 1000, 740, 1100, 1200, 1300, 1400].map((hh) => ({ w: 375, h: hh, win: false, says: `375×${hh}` }));
  for (const [size, touch, n1, n2, cands] of [['1280 mouse', false, 'q51', 'l52', DESK], ['375 touch', true, 'q53', 'q54', PHONE]]) {
    try {
      const sid = await newConv('fit-' + n1); await sleep(600);
      sayTo(sid, `two at once do:${n1} do:${n2}`);
      const two = await byText(new RegExp(`^(Stress|Longer) question (${n1.slice(1)}|${n2.slice(1)}):`), 2);
      const [Q1, Q2] = [two[0] && two[0].id, two[1] && two[1].id];
      // THE GEOMETRY THE FINDING IS ABOUT (the whole folded row is the tap target): a dry run — the first open, then the
      // second opened and read — chosen where (1) the transcript fits its list (nothing to scroll: the hold cannot land), (2)
      // the opened card would fit below its line had the hold landed (a PLANNED reveal of 0: a refusal keyed on the plan
      // stamps nothing), (3) an answering verb of it (a chip / Mark done / Dismiss) stands inside the row that was pressed —
      // the press goes there. A desk window's width / a phone's height is chosen so; the fonts decide the lines.
      const DRY = `(() => { const n = ${VIEW}._needsCards, l = ${VIEW}._messageList, sel = '.cn-card[data-item="${Q2}"]', lineOf = () => document.querySelector(sel + ' .cn-rows .ut-text').getBoundingClientRect().top;
        const fit = l.scrollHeight <= l.clientHeight + 1; n.openCard(${J(Q1)}); const row = document.querySelector(sel).getBoundingClientRect(), line = lineOf();
        n.openCard(${J(Q2)}); const landed = lineOf(), lr = l.getBoundingClientRect(); const all = [...document.querySelectorAll(sel + ' .cn-rows :is(button, textarea)')].filter((b) => b.getClientRects().length);
        const planLow = Math.max(...all.map((b) => b.getBoundingClientRect().bottom)) + (line - landed), noReveal = planLow <= lr.bottom;
        const vs = [...document.querySelectorAll(sel + ' .cn-rows :is(.ut-opt, .ut-done, .ut-dismiss)')].filter((b) => b.getClientRects().length).map((b) => ({ r: b.getBoundingClientRect(), c: String(b.className).split(' ').slice(0, 2).join('.') }));
        n.openCard(${J(Q1)}); const back = document.querySelector(sel).getBoundingClientRect(); n.openCard(${J(Q2)});
        const base = { fit, noReveal, moved: Math.round(landed - line), same: Math.abs(back.top - row.top) < 1, line };
        for (const { r, c } of vs) { const t = Math.max(r.top, row.top), b = Math.min(r.bottom, row.bottom), lf = Math.max(r.left, row.left), rt = Math.min(r.right, row.right); if (b - t >= 4 && rt - lf >= 6) return { ...base, x: (lf + rt) / 2, y: (t + b) / 2, verb: c }; }
        return { ...base, none: true, verbs: vs.map((v) => v.c + '@' + Math.round(v.r.top)), row: Math.round(row.top) + '–' + Math.round(row.bottom) }; })()`;
      let aim = null, at = null; const tried = [];
      for (const c of cands) {
        await toConv(A, sid, [Q1, Q2], c.w, c.h, touch, c.win);
        const r = await A.evalJs(DRY); tried.push({ at: c.says, ...r });
        if (r && !r.none && r.same && r.fit && r.noReveal) { aim = r; at = c; break; }
      }
      // a FRESH page for the person's presses (the dry run's opens leave nothing behind — a room a base never returns would
      // change the geometry the presses meet): the newest open, the first folded, the transcript fitting its list
      if (at) await toConv(A, sid, [Q1, Q2], at.w, at.h, touch, at.win);
      const room = await fits(A);
      // the person opens the first (the second folds) — then, past ARM_MS, a double press on the second's row: its first
      // press folds the first above it (the line moves UP) and opens it (its head above the line); the list cannot scroll
      // (it fits), so the line does not land where the pointer is — the second press lands on what stands there now
      const s1 = at ? await spot(A, Q1) : null;
      if (s1) await (touch ? A.tapAt(s1.x, s1.y) : A.clickAt(s1.x, s1.y));
      await sleep(1200);
      const s2 = s1 ? await spot(A, Q2) : null;
      const under = s2 ? await twice(A, { ...s2, x: aim.x, y: aim.y }, touch, Q2) : null;
      const t2 = await lineTop(A, Q2);
      const it2 = (await api()).open.find((i) => i.id === Q2), gone = (await api()).resolved.find((i) => i.id === Q2) || null;
      if (!at) skip(`RED-able (${size}): a transcript that fits its list with the opened card fitting below its held line — NO such geometry at this font (r13: the .365 runner's DejaVu, every candidate measured)`, { tried });
      else check(`RED-able (${size}${at ? ', ' + at.says : ', NO geometry found'}): the transcript fits its list (${room && room.sh} ≤ ${room && room.ch} px) and the opened card would fit below its held line (a planned reveal of 0) — a double ${touch ? 'tap' : 'click'} on the second's folded row: the line could not land (${s2 && t2 != null ? Math.round(t2 - s2.top) : aim ? aim.moved : '?'} px), the second press lands on ${under && under.verb ? 'its verb ' + under.verb : aim && aim.verb ? aim.verb : 'no verb'} — REFUSED («moved under the pointer»), nothing answered${gone ? ` (it ANSWERED: ${gone.status}${gone.reply ? ', replied «' + gone.reply.text + '»' : ''})` : ''}`,
        !!at && !!room && gateOf(room.fits) && !!s1 && gateOf(s1.fold) && !!s2 && gateOf(s2.fold) && gateOf(s2.onRow) && Math.abs(s2.top - aim.line) < 1 && t2 != null && Math.abs(t2 - s2.top) > 1 && !!under && gateOf(under.inCard) && !!under.verb && gateOf(/moved under the pointer/.test(under.toast)) && !!it2 && !it2.reply && !gone, { tried, room, s1, s2, aim, t2, under, it2: it2 ? { status: it2.status, reply: it2.reply || null } : null, gone: gone ? { status: gone.status, reply: gone.reply || null } : null });
      // ⑩b (a desk) THE LINE HELD, AND STILL A VERB UNDER THE POINTER: Mark done / Dismiss share the question's line at its
      // right end — a double click on the right end of a folded row (the first now folded above the open one) lands its second
      // press on them though the line landed exactly; what the pressed row now holds is measured too
      if (!touch) {
        await sleep(1200);
        const e1 = await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${Q1}"]'), tx = ${LINE(Q1)}; if (!c || !tx || !c.classList.contains('cn-fold')) return null; const r = c.getBoundingClientRect(), t = tx.getBoundingClientRect(); return { x: r.right - 14, y: t.top + Math.min(t.height / 2, 9), top: t.top, fold: true }; })()`);
        const u1 = e1 ? await twice(A, e1, false, Q1) : null;
        const t1 = await lineTop(A, Q1);
        const it1 = (await api()).open.find((i) => i.id === Q1), gone1 = (await api()).resolved.find((i) => i.id === Q1) || null;
        check(`RED-able (${size}): the line HELD (${e1 && t1 != null ? Math.round(t1 - e1.top) : '?'} px) — a double click on the right end of the first's folded row lands its second press on ${u1 && u1.verb ? 'its verb ' + u1.verb : 'no verb'} (Mark done / Dismiss share the line) — REFUSED, nothing answered${gone1 ? ` (it ANSWERED: ${gone1.status})` : ''}`,
          !!e1 && t1 != null && Math.abs(t1 - e1.top) <= 1 && !!u1 && gateOf(u1.inCard) && gateOf(/ut-done|ut-dismiss/.test(u1.verb || '')) && gateOf(/moved under the pointer/.test(u1.toast)) && !!it1 && !gone1, { e1, t1, u1, gone1: gone1 ? { status: gone1.status } : null });
        // …its RED CONTROL: THIS source without the pressed-row clause (the measured line alone) — the same double click ANSWERS
        if (!ROW_BUNDLE) check('⑩b the pressed-row RED CONTROL bundle builds from this source (its anchor is this lane\'s line)', false, ROW_ERR);
        else try {
          mutant = { bundle: ROW_BUNDLE };
          await toConv(A, sid, [Q1, Q2], at.w, at.h, false, at.win); // a fresh page: the newest open, the first folded
          const m1 = await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${Q1}"]'), tx = ${LINE(Q1)}; if (!c || !tx || !c.classList.contains('cn-fold')) return null; const r = c.getBoundingClientRect(), t = tx.getBoundingClientRect(); return { x: r.right - 14, y: t.top + Math.min(t.height / 2, 9), top: t.top, fold: true }; })()`);
          const mu = m1 ? await twice(A, m1, false, Q1) : null;
          const g1 = (await api()).resolved.find((i) => i.id === Q1) || null;
          check(`RED CONTROL: without the pressed-row clause (the line alone, which held), the same double click on the row's right end ANSWERS the first with its ${g1 ? (g1.status === 'dismissed' ? 'Dismiss' : 'Mark done') : '?'} (${g1 ? g1.status : 'still open'})`, !!m1 && !!g1 && g1.status !== 'open', { m1, mu, g1: g1 ? { status: g1.status } : null });
        } catch (e) { fail++; console.log('  ✗ ⑩b RED threw: ' + (e?.message || e)); } finally { mutant = null; }
      }
    } catch (e) { fail++; console.log(`  ✗ ⑩ (${size}) threw: ` + (e?.message || e)); }
  }
  lap('⑩ done');

  console.log('⑪ A CARD TALLER THAN THE LIST (acceptance round 5, #2): 375×667 — the reveal never takes the question past the list\'s top');
  try {
    const sid = await newConv('tall'); await sleep(600);
    sayTo(sid, 'please do:tall');
    const tall = (await byText(/^Before I merge the reports page tonight/, 1))[0];
    sayTo(sid, 'and do:q72');
    const q72 = (await byText(/^Stress question 72:/, 1))[0];
    await toConv(A, sid, [tall && tall.id, q72 && q72.id], 375, 667, true);
    // its folded row near the TOP of the list (where a person reaches it, scrolling up to it)
    await A.evalJs(`(() => { const v = ${VIEW}, l = v._messageList, c = document.querySelector('.cn-card[data-item="${tall && tall.id}"]'); v._noteUserNav?.('suite'); v._setPinned(false, 'suite'); l.scrollTop += c.getBoundingClientRect().top - (l.getBoundingClientRect().top + 24); return true; })()`); await sleep(600);
    const s = await spot(A, tall && tall.id);
    if (s) { await track(A, tall.id); await A.tapAt(s.x, s.y); }
    const o = s ? await opened(A, tall.id, s) : null;
    const g = await A.evalJs(`(() => { const v = ${VIEW}, l = v._messageList, c = document.querySelector('.cn-card[data-item="${tall && tall.id}"]'), tx = ${LINE(tall && tall.id)}; const lr = l.getBoundingClientRect(), r = tx.getBoundingClientRect(), cr = c.getBoundingClientRect(); const x = r.left + Math.min(r.width / 2, 60), y = r.top + 6; const hit = document.elementFromPoint(x, y);
      return { list: Math.round(lr.height), card: Math.round(cr.height), line: Math.round(r.top - lr.top), lineSeen: r.top >= lr.top - 1 && r.top < lr.bottom, onLine: !!(hit && (hit === tx || tx.contains(hit))), chips: c.querySelectorAll('.ut-opt').length }; })()`);
    check(`RED-able (375×667): a tap on the folded row of a card TALLER than the list (${g && g.card} px open, the list ${g && g.list} px, ${g && g.chips} chips) — its question line stays INSIDE the list (${g && g.line} px below its top, seen at the point: ${g && g.onLine}); ${how(o)} — the person scrolls to its verbs`,
      !!s && gateOf(s.fold) && gateOf(s.onRow) && !!o && gateOf(o.open) && o.drop != null && o.drop <= 1 && !!g && g.card > g.list && g.chips === 5 && gateOf(g.lineSeen) && verdictOf(g.onLine), { s, o, g });
    await A.shot('phone-375x667-tall-card.png');
  } catch (e) { fail++; console.log('  ✗ ⑪ threw: ' + (e?.message || e)); }
  lap('⑪ done');

  console.log('⑫ THE ROOM A HOLD BORROWED (acceptance round 5, #3): every road that ends its need returns it — one _giveBack');
  try {
    const sid = await newConv('room'); await sleep(600);
    for (const k of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']) { sayTo(sid, 'a padding turn ' + k); await sleep(250); }
    sayTo(sid, 'two at once do:q61 do:q62');
    const two = await byText(/^Stress question (61|62):/, 2);
    const [R1, R2] = [two[0] && two[0].id, two[1] && two[1].id];
    await toConv(A, sid, [R1, R2], 1280, 800, false);
    await A.waitFor(`(() => { const l = ${VIEW}?._messageList; return !!l && l.scrollHeight > l.clientHeight + 200 && ${VIEW}._pinned; })()`, 8000); await sleep(600);
    const ROOM = `(() => { const v = ${VIEW}, l = v._messageList, n = v._needsCards; return { lent: Math.round(n._lent || 0), pad: l.style.paddingBottom || '', padPx: Math.round(parseFloat(getComputedStyle(l).paddingBottom)), pinned: v._pinned, below: Math.round(l.scrollHeight - l.scrollTop - l.clientHeight) }; })()`;
    const lastBottom = () => A.evalJs(`(() => { const l = ${VIEW}._messageList, m = [...l.querySelectorAll(':scope > .chat-msg')].pop(); return m ? Math.round(l.getBoundingClientRect().bottom - m.getBoundingClientRect().bottom) : null; })()`);
    // the hold at the live tail (the newest open below folds; the line held): the room is borrowed
    const s1 = await spot(A, R1);
    if (s1) await A.clickAt(s1.x, s1.y);
    await sleep(900);
    const r0 = await A.evalJs(ROOM);
    check(`setup: a click on the folded row above the newest at the live tail borrows room to hold its line (${r0.lent} px, padding «${r0.pad}»), the view pinned`, !!s1 && gateOf(s1.fold) && r0.lent > 0 && !!r0.pad && verdictOf(r0.pinned), { s1, r0 });
    // (a0) THE CARD'S OWN SIZE (acceptance round 6): the card that borrowed opens its «detail» fold (it grows below its line),
    //      then closes it (it shrinks back) — neither is the content the room was lent for (the tail, the list's edge): the
    //      room stays, and the line stays within 1 px every frame (d5e373b8 returned the room on the growth, so the shrink
    //      clamped the scroll and dropped the line by it)
    const SUM = `(() => { const c = document.querySelector('.cn-card[data-item="${R1}"]'), s = c && c.querySelector('.cn-rows .ut-detail-exp > summary'), tx = ${LINE(R1)}; if (!s || !tx) return null; const r = s.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 30), y: r.top + r.height / 2, top: tx.getBoundingClientRect().top, h: Math.round(c.getBoundingClientRect().height), open: !!c.querySelector('.cn-rows .ut-detail-exp[open]') }; })()`;
    const own0 = await A.evalJs(SUM);
    await A.evalJs(`(() => { window.__cnOwn = []; const t0 = performance.now(); const f = () => { const tx = ${LINE(R1)}; if (tx) window.__cnOwn.push(tx.getBoundingClientRect().top); if (performance.now() - t0 < 2600) requestAnimationFrame(f); }; requestAnimationFrame(f); return true; })()`);
    if (own0) await A.clickAt(own0.x, own0.y);
    await sleep(900);
    const own1 = await A.evalJs(SUM), room1 = await A.evalJs(ROOM);
    if (own1) await A.clickAt(own1.x, own1.y);
    await sleep(1100);
    const own2 = await A.evalJs(SUM), room2 = await A.evalJs(ROOM);
    await sleep(700);
    const ownTr = await A.evalJs(`window.__cnOwn || []`);
    const ownDev = own0 && ownTr.length ? Math.round(Math.max(...ownTr.map((y) => Math.abs(y - own0.top))) * 10) / 10 : null;
    check(`RED-able (round 6): the card that borrowed opens its «detail» (${own0 && own0.h} → ${own1 && own1.h} px) and closes it again (→ ${own2 && own2.h} px) at the live tail — its line moved at most ${ownDev} px over ${ownTr.length} frames (the room ${r0.lent} → ${room1.lent} → ${room2.lent} px: the card's own size neither returns nor needs it)`,
      !!own0 && !own0.open && !!own1 && gateOf(own1.open) && own1.h > own0.h + 4 && !!own2 && !own2.open && Math.abs(own2.h - own0.h) <= 1 && ownTr.length > 20 && ownDev != null && ownDev <= 1 && room2.lent === r0.lent, { own0, own1, own2, room1, room2, ownDev, frames: ownTr.length });
    // (a) A RECORD LANDS on the pinned view while the room stands: the follow is answered by the room first — the new records
    //     fill it (nothing moves for them), never a blank band followed below the last record
    sayTo(sid, 'a turn that lands while the room stands');
    await A.waitFor(`[...document.querySelectorAll('.chat-msg')].some((m) => /a turn that lands while the room stands/.test(m.textContent))`, 8000); await sleep(1200);
    const ra = await A.evalJs(ROOM), la = await lastBottom();
    check(`RED-able (round 5, #3): a record landing on the pinned view while ${r0.lent} px of room stand fills it — ${r0.lent} → ${ra.lent} px, the last record ${la} px above the list's bottom (its padding, ${ra.padPx} px: no blank band beyond the room left), the view at its bottom, pinned`, ra.lent < r0.lent && gateOf(ra.pinned) && ra.below <= 1 && la != null && Math.abs(la - ra.padPx) <= 2, { r0, ra, la });
    // a second hold at the live tail: two more asks at the end, the folded one above the newest
    sayTo(sid, 'two more do:q63 do:q64');
    const more = await byText(/^Stress question (63|64):/, 2);
    const [R3, R4] = [more[0] && more[0].id, more[1] && more[1].id];
    await A.waitFor(`!!document.querySelector('.cn-card[data-item="${R3}"].cn-fold') && !!document.querySelector('.cn-card[data-item="${R4}"].cn-open:not(.cn-fold)') && ${VIEW}._pinned`, 10000); await sleep(1200);
    const s3 = await spot(A, R3);
    if (s3) await A.clickAt(s3.x, s3.y);
    await sleep(900);
    const rb0 = await A.evalJs(ROOM);
    // (b) A SCROLL UP INSIDE THE ROOM: what left the view below goes back at once — the view stays at its very bottom and
    //     pinned (the content's end is in sight): the room never counts toward the view's unpin band
    const d = Math.max(2, Math.min(8, rb0.lent - 4));
    await A.evalJs(`(() => { ${VIEW}._messageList.scrollTop -= ${d}; return true; })()`); await sleep(500);
    const rb = await A.evalJs(ROOM);
    check(`RED-able (round 5, #3): a scroll up by ${d} px inside the room (${rb0.lent} px) returns what left the view (${rb0.lent} → ${rb.lent} px) — the view at its very bottom (${rb.below} px below), pinned (${rb.pinned})`, !!s3 && gateOf(s3.fold) && rb0.lent > d && rb.lent <= rb0.lent - d + 1 && rb.below <= 1 && verdictOf(rb.pinned), { s3, rb0, d, rb });
    // (c) THE CARD THAT BORROWED RESOLVES (another client): the room goes with it — the briefed RED control
    const st = await A.evalJs(`fetch('/api/user-todos/' + encodeURIComponent(${J(R3)}), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'done' }) }).then((r) => r.status)`);
    await A.waitFor(`document.querySelector('.cn-card[data-item="${R3}"]')?.classList.contains('cn-done')`, 8000); await sleep(400);
    const rc = await A.evalJs(ROOM);
    check(`RED-able (round 5, #3): the card that borrowed RESOLVES (POST ${st}) — the room is returned (${rb.lent} → ${rc.lent} px, padding «${rc.pad}»)`, st === 200 && rb.lent > 0 && rc.lent === 0 && rc.pad === '', { rb, rc });
    // (d) THE VIEW DISPOSED (its window closed) with room borrowed: nothing borrowed outlives it
    const rd = await A.evalJs(`(() => { const v = ${VIEW}, l = v._messageList, n = v._needsCards; if (!n._lent) n._lend(l, 30, document.querySelector('.cn-card[data-item="${R4}"]')); const lent = Math.round(n._lent || 0); app.wm.closeWindow(${CHAT(sid)}.id); return { lent, pad: l.style.paddingBottom || '', disposed: !!v._disposed }; })()`);
    check(`the view disposed with ${rd.lent} px borrowed: returned (padding «${rd.pad}»)`, rd.lent > 0 && gateOf(rd.disposed) && rd.pad === '', rd);
  } catch (e) { fail++; console.log('  ✗ ⑫ threw: ' + (e?.message || e)); }
  lap('⑫ done');

  // ⑫z THE ROOM AT A ZOOM NOT 1 (主开发 r5808 A, lane bl-chat-a — the zoom units' missed site): _roomGeom measured the card's end
  // and its height as RECTS (zoomed px) and set them against layout values (the scroll, the padding, the room). At a chat font of
  // 16 (the list's own zoom) or a UI scale not 100 % (the body's) the card's own size change read as a change of the room: at
  // 125 % a person opens the card that borrowed at the live tail, opens its «detail» and closes it, and the held line dropped by
  // about 94 painted px (at 80 % on the growth). Round 6's scene (a0) at each zoom — the person's own setting, read at the page's
  // boot (localStorage, removed after) — its line read every frame; a zoom that did not take, or a hold that borrowed no room, is
  // a named skip. Two painted px of play (a layout px at 125 % is 1.25 painted; the fault is tens of px)
  console.log('⑫z THE ROOM AT A ZOOM NOT 1 (r5808 A): the card that borrowed opens and closes its «detail» at chat font 16, UI scale 125 % and 80 % — its line holds');
  for (const [label, store, q] of [['chat font 16', { termFontSize: '16' }, 81], ['UI scale 125 %', { 'vibespace.uiScale': '125' }, 83], ['UI scale 80 %', { 'vibespace.uiScale': '80' }, 85]]) {
    const setStore = (on) => A.evalJs(`(() => { ${Object.keys(store).map((k) => on ? `localStorage.setItem(${J(k)}, ${J(store[k])});` : `localStorage.removeItem(${J(k)});`).join(' ')} return true; })()`);
    try {
      await setStore(true);
      const sid = await newConv('roomz' + q); await sleep(600);
      for (const k of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']) { sayTo(sid, 'a padding turn ' + k); await sleep(250); }
      sayTo(sid, `two at once do:q${q} do:q${q + 1}`);
      const two = await byText(new RegExp(`^Stress question (${q}|${q + 1}):`), 2);
      const [Z1, Z2] = [two[0] && two[0].id, two[1] && two[1].id];
      await toConv(A, sid, [Z1, Z2], 1280, 800, false);
      await A.waitFor(`(() => { const l = ${VIEW}?._messageList; return !!l && l.scrollHeight > l.clientHeight + 200 && ${VIEW}._pinned; })()`, 8000); await sleep(600);
      const zoom = await A.evalJs(`(() => { const l = ${VIEW}._messageList; return Math.round(Number(l.style.zoom || 1) * Number(document.body.style.zoom || 1) * 1000) / 1000; })()`);
      const ROOMZ = `(() => { const v = ${VIEW}, l = v._messageList, n = v._needsCards; return { lent: Math.round(n._lent || 0), pad: l.style.paddingBottom || '', pinned: v._pinned, below: Math.round(l.scrollHeight - l.scrollTop - l.clientHeight) }; })()`;
      const SUMZ = `(() => { const c = document.querySelector('.cn-card[data-item="${Z1}"]'), s = c && c.querySelector('.cn-rows .ut-detail-exp > summary'), tx = ${LINE(Z1)}; if (!s || !tx) return null; const r = s.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 30), y: r.top + r.height / 2, top: tx.getBoundingClientRect().top, h: Math.round(c.getBoundingClientRect().height), open: !!c.querySelector('.cn-rows .ut-detail-exp[open]') }; })()`;
      const s1 = await spot(A, Z1);
      if (s1) await A.clickAt(s1.x, s1.y);
      await sleep(900);
      const r0 = await A.evalJs(ROOMZ), own0 = await A.evalJs(SUMZ);
      if (zoom === 1 || !s1 || !s1.fold || !(r0.lent > 0) || !own0 || own0.open) {
        skip(`⑫z ${label}: the room at a zoom not 1`, `the scene did not form (zoom ${zoom}; ${!s1 || !s1.fold ? 'no folded row above the newest' : !(r0.lent > 0) ? 'the hold borrowed no room' : 'no closed «detail» on the card'})`);
        continue;
      }
      await A.evalJs(`(() => { window.__cnOwnZ = []; const t0 = performance.now(); const f = () => { const tx = ${LINE(Z1)}; if (tx) window.__cnOwnZ.push(tx.getBoundingClientRect().top); if (performance.now() - t0 < 2600) requestAnimationFrame(f); }; requestAnimationFrame(f); return true; })()`);
      await A.clickAt(own0.x, own0.y);
      await sleep(900);
      const own1 = await A.evalJs(SUMZ), room1 = await A.evalJs(ROOMZ);
      if (own1) await A.clickAt(own1.x, own1.y);
      await sleep(1100);
      const own2 = await A.evalJs(SUMZ), room2 = await A.evalJs(ROOMZ);
      await sleep(700);
      const ownTr = await A.evalJs(`window.__cnOwnZ || []`);
      const ownDev = ownTr.length ? Math.round(Math.max(...ownTr.map((y) => Math.abs(y - own0.top))) * 10) / 10 : null;
      check(`RED-able (r5808 A, ${label}, zoom ${zoom}): the card that borrowed opens its «detail» (${own0.h} → ${own1 && own1.h} px) and closes it (→ ${own2 && own2.h} px) at the live tail — its line moved at most ${ownDev} painted px over ${ownTr.length} frames (the room ${r0.lent} → ${room1 && room1.lent} → ${room2 && room2.lent} layout px: the card's own size neither returns nor needs it at a zoom not 1)`,
        !!own1 && gateOf(own1.open) && own1.h > own0.h + 4 && !!own2 && !own2.open && Math.abs(own2.h - own0.h) <= 1 && ownTr.length > 20 && ownDev != null && ownDev <= 2 && !!room2 && Math.abs(room2.lent - r0.lent) <= 1, { zoom, own0, own1, own2, r0, room1, room2, ownDev, frames: ownTr.length });
    } catch (e) { fail++; console.log(`  ✗ ⑫z ${label} threw: ` + (e?.message || e)); }
    finally { await setStore(false).catch(() => 0); }
  }
  lap('⑫z done');

  check('the shots are written (desktop 1280 + phone 375)', verdictOf(['desktop-1280-watch-request.png', 'desktop-1280-ask-chips.png', 'desktop-1280-resolved.png', 'phone-375-watch-request.png', 'phone-375-ask-chips.png', 'phone-375-resolved.png', 'phone-375-accordion.png', 'phone-375-accordion-opened.png', 'desktop-1280-accordion.png'].every((f) => fs.existsSync(path.join(SHOTS, f))))); // (+ lane needs-card-tail r10: the strip's and the announce's shots — the UI verdict is visual)
  check('no page error', pageErrors.length === 0, pageErrors.slice(0, 5));
} catch (e) { fail++; console.log('  ✗ threw: ' + (e?.stack || e)); }

console.log(`\nshots: ${SHOTS}`);
console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? `, ${skipped} skipped` : ''})` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
