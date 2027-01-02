#!/usr/bin/env node
// AN ANTIGRAVITY CONVERSATION'S STATUS BAR, ON A REAL PAGE (lane agy-status-bar-facts, heavy; the owner 2026-10-21: «agy 的
// chatview 缺少很多信息啊 什么 context 啊，cache rate，产物啊啥的下面都没有了»). A THROWAWAY server in a git worktree (own data/,
// a scratch HOME) + headless chrome over raw CDP (test-artifacts-chrome's skeleton). The agy is the FAKE agy
// (scripts/fixtures/antigravity-agy) behind the REAL agy-wrapper — the measured usage semantics and agy's own transcript
// under the scratch HOME; the claude is a stub behind the real chat-wrapper. No vendor, no real login.
//   ① an Antigravity chat (gemini-4-argon-high) created the way a user does; ONE turn that WRITES reports/summary.md ⇒ the
//     bar shows the context % against the model's documented window, ⚡ the cache hit rate, Σ the token total, the model,
//     the turn's time — and the Artifacts chip lists the file; no «not reported» chip (agy reports all five);
//   ② a RELOAD shows the same facts (the attach's chatStatus replays the journal's `usage` record);
//   ③ a claude chat on the same page: its context + cache, and ONE «not reported» chip naming what claude's stream does
//     not give the bar (the token total, the turn time) — never a blank, never a Σ it does not have.
//   ④ A CARD SHOWS AN EXPANDER ONLY WHERE THERE IS SOMETHING TO OPEN (lane ci-351-reds — the owner 2026-10-24 on two agy
//     Read cards: 「这俩为啥无法展开」): agy's read answers the ONE-LINE «N lines, M bytes» (the fake's `read the summary`,
//     through the real wrapper), its card a static status line — not inside a <details>, no ▸, a REAL click opens nothing,
//     the path still a link; the claude Read card (the file's text) keeps its ▸ and a real click opens it (▾, the text
//     shown). CONTROL: the shipped caret rule as it was (on every .chat-diff-summary) puts the ▸ back on the agy line.
//   ⑤ THE MODE CHIP THROUGH THE RING AND A RESUME (lane agy-harness-fixes-2 — the owner 2026-10-25): a REAL press opens the
//     🔒 chip's four agy modes, a real press picks «bypassPermissions» (the wrapper restarts on it), a 1.2 MB reply cuts the
//     journal's head (no `session` record left), a reload over it still shows the mode and a press still opens the four; a
//     status saying `permissionModes: []` leaves the declared list; then the page's own restart (it names the run it ended, the
//     hub hands that run's mode on) ⇒ the resumed chat says bypassPermissions, agy replies under always-proceed
//     (--dangerously-skip-permissions), and no line explains it; then a plain Resume by the window's button with no pick saved ⇒
//     nobody asks for a mode, agy runs in the conversation's own and the chat says why in one line.
//   ⑥ THE MODELS ANTIGRAVITY REPORTED (lane agy-models-report — the owner 2026-11-10: «不应该从 Antigravity 自己汇报吗？»):
//     data/cli-models.json planted before the server started = the machine's own login reported 16 rows (Gemini, Claude,
//     GPT-OSS — agy's order) 5 min ago, so the floor holds. The New Session model field draws EXACTLY those rows under
//     Default, then «Custom…» and «Refresh from Antigravity», with ONE line «As reported by Antigravity Nmin ago»; a REAL
//     press on the field sends ONE POST /api/cli-models/open (answered «floor» — agy is not asked) and no GET carries a
//     list; at 1280 and 390 px the line wraps inside the dialog, nothing sideways; a chat's model menu (a real press on
//     its model chip) says the same line over the reported rows and offers the Refresh row. Round 2 law E: a SAVED default the
//     report does not list stays selected under Default, said «… — not in Antigravity’s report».
//   ⑨ THE DIVIDING LINE OF CLAUDE's MODEL MENU (主开发 r15580; run between ⑥ and ⑦): the stub claude's bytes carry no source text (the shape of 2.1.354),
//     an earlier build's list and this build's own answer stand in the hub's two records, planted before it started ⇒ a chat's menu and the
//     New Session field draw the answered rows first, then ONE heading and VibeSpace's own rows under it; a press on the heading picks nothing;
//     a saved alias is chosen as the alias, a saved id an alias means as itself, one no row is with its mark. Nobody is asked. A list the browser draws
//     has the SHORT heading (one line); another machine's stopped conversation; a name that is markup; the menu at 390 px. Its pictures, dark
//     and light: the kit's shots folder ⇒ agy-status-bar-chrome/claude-models-{chat,new-session}-{dark,light}.png.
//   ⑦ B-882d (主开发 r7697 / r7701): an Antigravity conversation STOPPED AFTER THE VENDOR's ERROR, en then zh — REAL: the fake agy's
//     NOT_FOUND then its own exit 3 behind the real wrapper ⇒ ONE notice worded by the page (no promise of a start), the hub's kept record
//     on disk, the stopped row and the window's bar sentence from it; PLANTS, said: the wake row (the row's `waiting` + start mark handed
//     to the bar's own renderer) and the one start's line (the hub's line shape handed to the composer's own setResumedBy). Its pictures:
//     the kit's shots folder (VS_UI_SHOTS_DIR) ⇒ agy-status-bar-chrome/agy-after-error-*.png, agy-stopped-again-*.png, agy-started-once-*.png.
//   ⑧ B-882d's wider gap (lane bl-chat-c, 主开发 r9145 / r9147 (4)): a conversation whose process ENDED BY ITSELF, zh then en — REAL: the fake agy's
//     `crash` (exit 1, nothing printed) behind the real wrapper (its last record: the pair) ⇒ the LIVE window says how and when in place of a
//     bare «Session ended.», the hub's kept record on disk, the window's bar from the stopped row; PLANTS, said: the other three sentences (a
//     signal by its name, exit 0's own form, «not known») from the row's record through the bar's own renderer. Desktop and 390 px. Its pictures:
//     the kit's shots folder ⇒ agy-status-bar-chrome/by-itself-{exit1,signal,zero,none}-{zh,en}[-390].png.
//   ⑨ THE WINDOW'S SETTING FROM THE CHAT (row B-8a5c, 主开发 r15289 (2)), en then zh — REAL presses on a claude chat: the context chip's panel
//     ends with «Auto-compact window size», its value said as the setting's; a press opens Settings on that row; an Antigravity chat's panel has
//     no such row. Its pictures: the kit's shots folder ⇒ agy-status-bar-chrome/compact-{panel,setting}-{en,zh}.png.
// PNG: $VS_AGY_BAR_PNG (the bar after ①); $VS_READ_CARDS_DIR ⇒ agy-read.png, claude-read-open.png, agy-read-control.png (④); $VS_AGY_MODELS_PNG_DIR ⇒ ns-1280.png, ns-390.png, chat-menu.png (⑥). Run: node scripts/test-agy-status-bar-chrome.mjs   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { writeStandIn } from './claude-catalog-stand-in.mjs';   // ⑨: an earlier Claude Code whose bytes state a list
import { verdictOf, gateOf } from './lib/check.mjs';
import { wrapperWords } from '../src/lib/notice-words.js';   // ⑤: a sentence of the wrapper's, as an English page says it
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): the start's own temp folder
// B-1279 slice 3 (主开发 r11149, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-agy-status-bar-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const VNC_ENV = await vncEnv();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('agy-bar-chrome-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub');
fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'proj');
fs.mkdirSync(CWD, { recursive: true });
const SUMMARY = path.join(CWD, 'reports', 'summary.md');
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin', 'scripts/fixtures/antigravity-agy', 'scripts/fixtures/antigravity-cli-1.4.3.json']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(path.join(wt, f))} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// ⑥ the machine's own login reported these 5 min ago (src/server/cli-models-door.js's cache shape): the floor holds, agy is never asked
const REPORTED = [['gemini-4-carbon-medium', 'Gemini 4 Carbon (Medium)'], ['gemini-4-carbon-high', 'Gemini 4 Carbon (High)'], ['gemini-4-carbon-low', 'Gemini 4 Carbon (Low)'],
  ['gemini-4-argon-high', 'Gemini 4 Argon (High)'], ['gemini-4-argon-medium', 'Gemini 4 Argon (Medium)'], ['gemini-4-argon-low', 'Gemini 4 Argon (Low)'],
  ['gemini-3.8-flash-high', 'Gemini 3.8 Flash (High)'], ['gemini-3.8-flash-medium', 'Gemini 3.8 Flash (Medium)'], ['gemini-3.8-flash-low', 'Gemini 3.8 Flash (Low)'],
  ['claude-opus-5-5-high', 'Claude Opus 5.5 (High)'], ['claude-opus-5-5-medium', 'Claude Opus 5.5 (Medium)'], ['claude-opus-5-5-low', 'Claude Opus 5.5 (Low)'],
  ['claude-sonnet-5-5-high', 'Claude Sonnet 5.5 (High)'], ['claude-sonnet-5-5-medium', 'Claude Sonnet 5.5 (Medium)'], ['claude-sonnet-5-5-low', 'Claude Sonnet 5.5 (Low)'],
  ['gpt-oss-120b-medium', 'GPT-OSS 120B (Medium)']];
fs.writeFileSync(path.join(wt, 'data', 'cli-models.json'), JSON.stringify({ schema: 1, harnesses: { antigravity: { machine: { rows: REPORTED.map(([id, label]) => ({ id, label })), listedAt: Date.now() - 5 * 60000, cli: null, lastError: null } } } }), { mode: 0o600 });

// the agy: the FAKE agy itself (the measured stream + usage semantics + agy's own transcript under its HOME)
const agyPath = path.join(stubDir, 'agy');
fs.writeFileSync(agyPath, `#!${process.execPath}\nrequire(${JSON.stringify(path.join(wt, 'scripts/fixtures/antigravity-agy'))});\n`, { mode: 0o755 });
// the claude: one turn of the real stream-json shapes — an assistant message with its usage, a result naming the window
const CLAUDE_SID = '5c3a0000-0000-4000-8000-0000000ab001';
const claudePath = path.join(stubDir, 'claude'), STARTS9 = path.join(stubDir, 'claude-starts');   // ⑨: every start of it that is no question about itself
fs.writeFileSync(claudePath, `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (!args.includes('--help')) try { require('fs').appendFileSync(${JSON.stringify(STARTS9)}, args.join(' ') + '\\n'); } catch {}
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const SID = ${JSON.stringify(CLAUDE_SID)};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: ${JSON.stringify(CWD)}, tools: [], permissionMode: 'default', claude_code_version: '2.1.274' });
let buf = '';
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let m = null; try { m = JSON.parse(line); } catch {}
    if (!m || m.type !== 'user') continue;
    const said = typeof m.message?.content === 'string' ? m.message.content : (m.message?.content || []).map((b) => (b && b.text) || '').join(' ');
    if (/read the summary/.test(said)) { // ④ (lane ci-351-reds): a real Read — the tool_use, its tool_result (the file's text, numbered), the answer
      setTimeout(() => {
        const U = { input_tokens: 2100, cache_read_input_tokens: 48000, cache_creation_input_tokens: 0, output_tokens: 30 };
        let body = ''; try { body = require('fs').readFileSync(${JSON.stringify(SUMMARY)}, 'utf8'); } catch {}
        out({ type: 'assistant', session_id: SID, uuid: 'cl-r1', message: { id: 'msg_clr1', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_clr1', name: 'Read', input: { file_path: ${JSON.stringify(SUMMARY)} } }], stop_reason: 'tool_use', usage: U } });
        out({ type: 'user', session_id: SID, uuid: 'cl-r2', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_clr1', content: body.replace(/\\n$/, '').split('\\n').map((l, i) => String(i + 1).padStart(6) + '\\t' + l).join('\\n'), is_error: false }] } });
        out({ type: 'assistant', session_id: SID, uuid: 'cl-r3', message: { id: 'msg_clr2', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Claude read the summary.' }], usage: U } });
        out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 400, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage: { input_tokens: 2100, output_tokens: 30 }, modelUsage: { 'claude-fable-5': { inputTokens: 2100, outputTokens: 30, cacheReadInputTokens: 48000, cacheCreationInputTokens: 0, contextWindow: 200000, costUSD: 0 } } });
      }, 120);
      continue;
    }
    setTimeout(() => {
      out({ type: 'assistant', session_id: SID, uuid: 'cl-a1', message: { id: 'msg_cl1', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Claude answered.' }], usage: { input_tokens: 2000, cache_read_input_tokens: 48000, cache_creation_input_tokens: 0, output_tokens: 40 } } });
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 900, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage: { input_tokens: 2000, output_tokens: 40 }, modelUsage: { 'claude-fable-5': { inputTokens: 2000, outputTokens: 40, cacheReadInputTokens: 48000, cacheCreationInputTokens: 0, contextWindow: 200000, costUSD: 0 } } });
    }, 120);
  }
});
process.stdin.on('end', () => process.exit(0));
// claude-sonnet-5-6 claude-sonnet-5-6 Sonnet 5.6
// 2.1.274 (built 2026-12-01T00:00:00Z)
`, { mode: 0o755 });   // ⑨: the two sentences (--version's and this last one) and no catalog literal = a build with no source text (src/claude-level-signal.js); it NAMES one model beyond every list
// ⑨ a claude conversation an hour old, stopped, in a folder of its own (its «Session parameters» draw the same list). Its store folder's NAME is no
// encoding of a path under the temp roots: the list leaves such a folder out as a suite's own (src/fixture-guard.js); the record names the real folder
const KEPT9 = '5c3a0000-0000-4000-8000-0000000ab009', KEPT9_CWD = path.join(fakeHome, 'kept');
{
  const d = path.join(fakeHome, '.claude', 'projects', '-kiln-notes'), at = (s) => new Date(Date.now() - 3600e3 + s * 1000).toISOString(); fs.mkdirSync(KEPT9_CWD, { recursive: true }); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, KEPT9 + '.jsonl'), [{ type: 'user', uuid: 'k9-u', timestamp: at(0), message: { role: 'user', content: 'Audit the kiln notes.' } }, { type: 'assistant', uuid: 'k9-a', timestamp: at(5), message: { id: 'msg_k9', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: 'Audited.' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 } } }].map((r) => JSON.stringify({ ...r, sessionId: KEPT9, cwd: KEPT9_CWD })).join('\n') + '\n');
}
// ⑨ the hub's two records, as an earlier start left them: 2.1.270 stated its list, 2.1.274's own cannot be read, and its program answered 5 min ago
const SAID9 = [['default', 'claude-opus-5-6', 'Default (recommended)', 'Opus 5.6 · For complex work and everyday tasks'], ['opus', 'claude-opus-5-6', 'Opus', 'Opus 5.6 · For complex work and everyday tasks'], ['fable', 'claude-fable-5-2', 'Fable', 'Fable 5.2 · For your toughest challenges'],
  ['sonnet', 'claude-sonnet-5-6', 'Sonnet', 'Sonnet 5.6 · Most efficient for simpler tasks'], ['haiku', 'claude-haiku-5-5', 'Haiku', 'Haiku 5.5 · Fastest for quick answers']];
{
  const CAT = require(path.join(repo, 'src/server/cli-model-catalog.js')), D = path.join(wt, 'data'), early = writeStandIn(path.join(stubDir, 'claude-270'), { version: '2.1.270', builtAt: '2026-11-20T00:00:00Z', catalog: JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/claude-model-catalog-2.1.321.json'), 'utf8')) });
  for (const [cmd, version] of [[early, '2.1.270'], [claudePath, '2.1.274']]) await CAT.noteBinary({ cmd, version, dataDir: D, which: (c) => c, event: () => { }, log: () => { } });
  await CAT._saveNow();
  const bin = await require(path.join(repo, 'src/machine-probes.js')).cliBinaryIdentity(claudePath), sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(claudePath)).digest('hex'), ago = Date.now() - 5 * 60000;
  fs.writeFileSync(path.join(D, 'cli-self-measure.json'), JSON.stringify({ schema: 1, binaries: {}, ckpt: {}, models: { '2.1.274': { [sha]: { cli: '2.1.274', sha256: sha, file: bin.identity, reader: require(path.join(repo, 'src/claude-model-catalog.js')).ANSWER_READER, startedAt: ago, endedAt: ago, state: 'read', refused: 0, models: SAID9.map(([value, id, name, about]) => ({ value, id, name, about })) } } } }));
}

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: claudePath, ANTIGRAVITY_CMD: agyPath, AGY_STUB_TRANSCRIPT: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
// B-1279 slice 3 (主开发 r11149, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
};
process.on('exit', cleanup);
await hub.ready();

const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {}
  if (!target) await sleep(250);
}
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evalJs(expr)) return true; await sleep(150); } return evalJs(expr); };
const waitApp = () => evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
const viewOf = (sidVar) => `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.${sidVar}))`;
// the bar's facts, as a person reads them: each chip's visible text + its title
// lane mask-value-shape (the strip's step two): the details (⚡ cache, Σ, the turn time, «not reported») are ROWS of the context
// door now (the bar's _doorRows, drawn in its panel); the context door's face is the ring + «Context» + %, its [used/total] in data-*
const facts = (sidVar) => evalJs(`(() => { const v = ${viewOf(sidVar)}; const el = v && v._statusBar && v._statusBar.element; if (!el) return null; const c = (k) => { const e = el.querySelector('[data-chip="' + k + '"]'); return e ? { text: e.textContent.replace(/\\s+/g, ' ').trim(), title: e.getAttribute('title') || '', used: e.getAttribute('data-used'), total: e.getAttribute('data-total') } : null; };
  const rows = v._statusBar._doorRows || []; const r = (k) => { const x = rows.find((y) => y.key === k); if (!x) return null; const d = document.createElement('div'); d.innerHTML = x.html; return { text: d.textContent.replace(/\\s+/g, ' ').trim(), title: x.title || '' }; };
  return { ctx: c('ctx'), unknown: c('ctx-unknown'), cache: r('cache'), odometer: r('odometer'), time: r('turn-time'), model: c('model'), unreported: r('unreported'), artifacts: el.querySelector('.chat-status-artifacts-text')?.textContent || null }; })()`);
let liveWs = null;
const createChat = async (sidVar, opts) => {
  const before = await evalJs(`[...app.sessions.values()].filter((v) => v && v._messageList).map((v) => v.sessionId)`);
  await evalJs(`app.createSession(${JSON.stringify(opts)}); true`);
  let sid = null;
  for (let i = 0; i < 80 && !sid; i++) { sid = await evalJs(`([...app.sessions.values()].find((v) => v && v._messageList && !${JSON.stringify(before)}.includes(v.sessionId))?.sessionId) || null`); if (!sid) await sleep(250); }
  if (sid) await evalJs(`window.${sidVar} = ${JSON.stringify(sid)}; true`);
  return sid;
};
const turn = async (sid, sidVar, text, doneRe) => {
  liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text }));
  return waitFor(`(() => { const v = ${viewOf(sidVar)}; return !!v && [...v._messageList.querySelectorAll('.chat-msg')].some((e) => ${doneRe}.test(e.textContent)); })()`, 20000);
};
try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(800);
  liveWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => liveWs.on('open', r));

  console.log('① an Antigravity chat: one turn that writes a file ⇒ the bar\'s five facts + the Artifacts chip');
  const agySid = await createChat('__agy', { cwd: CWD, name: 'agy-facts', mode: 'chat', backend: 'antigravity', model: 'gemini-4-argon-high' });
  check('an Antigravity chat is created through the page\'s own createSession (the fake agy behind the real agy-wrapper)', !!agySid);
  check('the turn played (the fake agy wrote reports/summary.md)', gateOf(await turn(agySid, '__agy', 'please write the summary', /Antigravity \(gemini-4-argon-high/)) && verdictOf(fs.existsSync(SUMMARY)));
  // (lane mask-value-shape) 产出 is ALWAYS drawn now: the gate waits for the COUNT, never the chip's presence («Artifacts · 0»
  // stands before the list's fetch lands — the hosted run read it)
  await waitFor(`(() => { const v = ${viewOf('__agy')}; const el = v && v._statusBar && v._statusBar.element; return !!el && !!(v._statusBar._doorRows || []).some((y) => y.key === 'odometer') && !!el.querySelector('[data-chip="ctx"]') && el.querySelector('.chat-status-artifacts-text')?.textContent === 'Artifacts · 1'; })()`, 15000);
  const a = await facts('__agy');
  check('context: a % of the model\'s DOCUMENTED window (1.0m, gemini-4-argon) — the title names the window\'s source (the door\'s face the %, its [used/total] in data-*)', gateOf(a?.ctx) && gateOf(/\d+%/.test(a.ctx.text)) && a.ctx.total === '1.0m' && gateOf(/^\d+(\.\d+)?k?$/.test(a.ctx.used || '')) && gateOf(/documented window/.test(a.ctx.title)) && !a.unknown, a);
  check('⚡ the cache hit rate of the turn\'s last call (a row of the context door)', gateOf(a?.cache) && gateOf(/\d+%/.test(a.cache.text)) && verdictOf(/Prompt cache hit rate/.test(a.cache.title)), a?.cache);
  check('Σ the conversation\'s token total, as agy counts it, with the thinking share (a row of the context door)', gateOf(a?.odometer) && gateOf(/^Σ\d+$/.test(a.odometer.text)) && verdictOf(/thinking \d+ = \d+% of the total/.test(a.odometer.title)), a?.odometer);
  check('the model it ran on + the turn\'s own time', gateOf(a?.model) && gateOf(/gemini-4-argon-high/.test(a.model.text)) && gateOf(a?.time) && gateOf(/\d+s/.test(a.time.text)) && verdictOf(/^The last turn took \d+s · it spent \d+ tokens \(in \d+, cached \d+, out \d+\) over (one model call|\d+ model calls)$/.test(a.time.title)), { model: a?.model, time: a?.time });
  check('the Artifacts chip lists the file agy wrote (write_file, its absolute Path)', a?.artifacts === 'Artifacts · 1', a?.artifacts);
  check('…and no «not reported» row: agy reports all five', !!a && !a.unreported && !!a.cache, a?.unreported);
  { // the person's road to them: a press on the context door opens its panel — the window, then ⚡, Σ and the turn time
    const v = viewOf('__agy');
    await evalJs(`(() => { document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); ${v}._statusBar.element.querySelector('[data-chip="ctx"]').click(); return true; })()`);
    const p = await evalJs(`(() => { const d = document.querySelector('.chat-status-dropdown'); return d ? [...d.querySelectorAll('.chat-status-ctx-row')].map((x) => x.className.replace(/.*chat-status-ctx-row /, '') + '=' + x.textContent.trim()) : null; })()`);
    check('the context door\'s panel says the window, then the cache, Σ and the turn time — each its own sentence (moved, not lost)', !!p && gateOf(/^chat-status-ctx-window=/.test(p[0])) && verdictOf(['cache', 'odometer', 'turn-time'].every((k) => p.some((x) => x.startsWith('chat-status-ctx-' + k + '=') && /\d/.test(x)))), p);
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); true`);
  }
  const listed = await evalJs(`fetch('/api/artifacts?sessionId=' + encodeURIComponent(window.__agy)).then((r) => r.json()).then((j) => JSON.stringify(j)).catch((e) => String(e))`);
  check('the server\'s Artifacts list names reports/summary.md (the ONE registry)', verdictOf(listed.includes('summary.md')), listed.slice(0, 400));
  if (process.env.VS_AGY_BAR_PNG) {
    const r = await evalJs(`(() => { const v = ${viewOf('__agy')}; const b = v._statusBar.element.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`);
    const shot = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: Math.max(0, r.y - 4), width: Math.min(r.w, 1500), height: r.h + 8, scale: 1 } });
    fs.writeFileSync(process.env.VS_AGY_BAR_PNG, Buffer.from(shot.data, 'base64'));
  }

  console.log('② a reload: the same facts from the journal (the attach\'s chatStatus)');
  await cdp('Page.reload', {}); // the onboarded preset added before the first navigate rides every reload
  await waitApp();
  await sleep(1000);
  // this harness restores no window on a reload (test-artifacts-chrome's precedent): the chat is re-attached by hand
  await evalJs(`window.__agy = ${JSON.stringify(agySid)}; if (!${viewOf('__agy')}) app.attachSession(${JSON.stringify(agySid)}, 'agy-facts', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'antigravity' }); true`);
  await waitFor(`(() => { const v = ${viewOf('__agy')}; const el = v && v._statusBar && v._statusBar.element; return !!el && !!(v._statusBar._doorRows || []).some((y) => y.key === 'odometer') && !!el.querySelector('[data-chip="ctx"]'); })()`, 20000);
  const b = await facts('__agy');
  check('after the reload: the same context %, cache, Σ and turn time', !!b?.cache && !!b?.odometer && !!b?.time && b?.ctx?.text === a?.ctx?.text && b?.ctx?.used === a?.ctx?.used && b?.cache?.text === a?.cache?.text && b?.odometer?.text === a?.odometer?.text && b?.time?.text === a?.time?.text, { before: a, after: b });

  console.log('③ a claude chat: its context + cache, and «not reported» for what its stream does not give the bar');
  const clSid = await createChat('__cl', { cwd: CWD, name: 'claude-facts', mode: 'chat', backend: 'claude' });
  check('a claude chat is created (stub CLI behind the real chat-wrapper)', !!clSid);
  check('its turn played', verdictOf(await turn(clSid, '__cl', 'hello', /Claude answered/)));
  await waitFor(`(() => { const v = ${viewOf('__cl')}; const el = v && v._statusBar && v._statusBar.element; return !!el && !!el.querySelector('[data-chip="ctx"]') && !!(v._statusBar._doorRows || []).some((y) => y.key === 'unreported'); })()`, 15000);
  const c = await facts('__cl');
  check('claude: context 25% of the window its result names, ⚡96%', gateOf(c?.ctx) && gateOf(/25%/.test(c.ctx.text)) && gateOf(c?.cache) && verdictOf(/96%/.test(c.cache.text)), c);
  check('claude: ONE «not reported» row naming the token total and the turn time — no Σ, no time row', c?.unreported?.text === 'not reported' && c.unreported.title === 'Not reported by this harness: token total, turn time' && !c.odometer && !c.time, c);

  console.log('④ a card shows an expander only where there is something to open (the owner 2026-10-24: 「这俩为啥无法展开」)');
  // the newest Read card of a chat over summary.md, as a person meets it: its status line, where it sits, its caret
  const readCard = (sidVar) => evalJs(`(() => { const v = ${viewOf(sidVar)}; if (!v) return null;
    const cards = [...v._messageList.querySelectorAll('.chat-tool-use')].filter((c) => /\\bRead\\b/.test((c.querySelector('.chat-tool-label') || {}).textContent || '') && /summary\\.md/.test(c.textContent));
    const c = cards[cards.length - 1]; if (!c) return { n: 0 };
    const s = c.querySelector('.chat-diff-summary'); if (!s) return { n: cards.length };
    s.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = s.getBoundingClientRect(), d = s.closest('details'), body = d && d.querySelector(':scope > :not(summary)');
    const px = r.left + Math.min(12, r.width / 2), py = r.top + r.height / 2, at = document.elementFromPoint(px, py);
    const cr = c.getBoundingClientRect();
    return { n: cards.length, tag: s.tagName, text: s.textContent.replace(/\\s+/g, ' ').trim(), inDetails: !!d, open: !!(d && d.open), details: c.querySelectorAll('details').length,
      caret: getComputedStyle(s, '::before').content, cursor: getComputedStyle(s).cursor, x: px, y: py, hit: !!at && s.contains(at),
      bodyH: body ? body.getBoundingClientRect().height : 0, html: c.outerHTML, link: !!c.querySelector('.chat-tool-label .chat-link-path[data-path$="summary.md"]'),
      box: { x: Math.max(0, cr.left - 6), y: Math.max(0, cr.top - 6), width: Math.min(cr.width + 12, 1400), height: Math.min(cr.height + 12, 600) } }; })()`);
  const press = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await sleep(300); };
  const shot = async (name, box) => { if (!process.env.VS_READ_CARDS_DIR || !box) return; const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(process.env.VS_READ_CARDS_DIR, name), Buffer.from(r.data, 'base64')); };
  const CARET = /\u25B8|\u25BE/;
  // as a person gets to the card: its chat's window raised, and the run fold it sits in opened by a REAL click on the fold's head
  const reveal = async (sidVar) => {
    await evalJs(`(() => { const v = ${viewOf(sidVar)}; for (const [id, w] of app.wm.windows) if (w.element && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; } return true; })()`);
    await sleep(250);
    const h = await evalJs(`(() => { const v = ${viewOf(sidVar)}; const cards = [...v._messageList.querySelectorAll('.chat-tool-use')].filter((c) => /summary\\.md/.test(c.textContent)); let el = cards[cards.length - 1]; if (!el) return null;
      while (el.parentElement && el.parentElement !== v._messageList) el = el.parentElement;
      if (!el.classList.contains('chat-run-collapsed')) return null;
      let h = el.previousElementSibling; while (h && !h.classList.contains('chat-run-header')) h = h.previousElementSibling; if (!h) return null;
      h.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = h.getBoundingClientRect(); return { x: r.left + Math.min(30, r.width / 2), y: r.top + r.height / 2 }; })()`);
    if (h) await press(h.x, h.y);
    let prev = '';   // the fold opens with a re-layout: wait until the card's box is the same on two reads (never a guess)
    for (let i = 0; i < 40; i++) { const b = JSON.stringify((await readCard(sidVar))?.box || null); if (b === prev && b !== 'null') break; prev = b; await sleep(100); }
    return !!h;
  };
  check('agy: the read turn played (the fake agy\'s read_file through the real wrapper)', verdictOf(await turn(agySid, '__agy', 'please read the summary', /Antigravity \([^)]*\): [\s\S]*read the summary/)));
  await waitFor(`(() => { const v = ${viewOf('__agy')}; return !!v && [...v._messageList.querySelectorAll('.chat-tool-use .chat-diff-summary')].some((e) => /\\d+ lines · \\d+ B/.test(e.textContent)); })()`, 15000);
  const foldedA = await reveal('__agy');
  const g1 = await readCard('__agy');
  const lines = fs.readFileSync(SUMMARY, 'utf8').replace(/\n$/, '').split('\n').length, bytes = Buffer.byteLength(fs.readFileSync(SUMMARY, 'utf8'));
  check(`agy Read (its window raised${foldedA ? ', its run fold opened by a click' : ''}): ONE status line «✓ ${lines} lines · ${bytes} B» over the clickable path — ON SCREEN (the press point is the line itself), a line, not inside a <details>, no ▸ (caret: ${g1 && g1.caret}), no pointer`,
    !!g1 && g1.box.width > 100 && gateOf(g1.hit) && g1.text === `✓ ${lines} lines · ${bytes} B` && !g1.inDetails && g1.details === 0 && !CARET.test(g1.caret || '') && g1.cursor !== 'pointer' && verdictOf(g1.link), g1 && { ...g1, html: g1.html.slice(0, 600) });
  await shot('agy-read.png', (await readCard('__agy'))?.box);
  if (g1 && g1.x) await press(g1.x, g1.y);
  const g2 = await readCard('__agy');
  check('agy Read: a REAL click on that line opens nothing — the card is the same markup, still no <details>, no caret', !!g2 && g2.html === g1.html && g2.details === 0 && !CARET.test(g2.caret || ''), g2 && g2.html.slice(0, 400));
  // CONTROL: the caret rule as it shipped (every .chat-diff-summary) — the static line wears the ▸ again: the leg above can go red
  await evalJs(`(() => { const st = document.createElement('style'); st.id = '__caret_control'; st.textContent = ".chat-diff-summary::before { content: '\\\\25B8  '; }"; document.head.appendChild(st); return true; })()`);
  const gc = await readCard('__agy');
  check(`CONTROL: the pre-fix caret rule (on every .chat-diff-summary) puts a ▸ on the agy line that opens nothing (caret: ${gc && gc.caret})`, !!gc && gateOf(CARET.test(gc.caret || '')) && !gc.inDetails, gc && gc.caret);
  await shot('agy-read-control.png', (await readCard('__agy'))?.box);
  await evalJs(`document.getElementById('__caret_control').remove(); true`);
  check('claude: the read turn played (a stub Read tool_use + its tool_result through the real chat-wrapper)', verdictOf(await turn(clSid, '__cl', 'please read the summary', /Claude read the summary/)));
  await waitFor(`(() => { const v = ${viewOf('__cl')}; return !!v && !!v._messageList.querySelector('.chat-tool-use details.chat-diff > summary.chat-diff-summary'); })()`, 15000);
  const foldedC = await reveal('__cl');
  const k1 = await readCard('__cl');
  check(`claude Read (its window raised${foldedC ? ', its run fold opened by a click' : ''}): its «✓ N lines» is the summary of a <details> — ON SCREEN (the press point is the summary itself), closed, with ▸ (caret: ${k1 && k1.caret})`, !!k1 && k1.box.width > 100 && gateOf(k1.hit) && k1.tag === 'SUMMARY' && gateOf(k1.inDetails) && !k1.open && gateOf(/\u25B8/.test(k1.caret || '')) && verdictOf(/^✓ \d+ lines$/.test(k1.text)), k1 && { ...k1, html: k1.html.slice(0, 600) });
  if (k1 && k1.x) await press(k1.x, k1.y);
  const k2 = await readCard('__cl');
  check(`claude Read: a REAL click opens it — ▾ and the file's text shown (${k2 && Math.round(k2.bodyH)} px)`, !!k2 && gateOf(k2.open) && gateOf(/\u25BE/.test(k2.caret || '')) && k2.bodyH > 10 && verdictOf(/Written by the fake agy/.test(k2.html)), k2 && { open: k2.open, caret: k2.caret, bodyH: k2.bodyH });
  await shot('claude-read-open.png', (await readCard('__cl'))?.box);

  console.log('⑤ THE MODE CHIP (lane agy-harness-fixes-2): picked in the chip, through a reply that cuts the journal\'s head, a reload, a Resume');
  const BUFS = path.join(wt, 'data', 'session-buffers');
  const FOUR = ['accept-edits', 'auto', 'plan', 'bypassPermissions'];
  // a mode row = the value VERBATIM (.chat-status-perm-value) + what it does in the reader's words (.chat-status-perm-words —
  // ui-language's permission menu, the protocol values ruling 2026-11-14): the four are read from the value, never the row's whole text
  const sideOf = (sid) => { try { return JSON.parse(fs.readFileSync(path.join(BUFS, sid + '.json'), 'utf8')); } catch { return null; } };
  // the chip as a person meets it: its window raised, its box on screen; a REAL press opens the menu
  const permChip = (sidVar) => evalJs(`(() => { const v = ${viewOf(sidVar)}; const el = v && v._statusBar && v._statusBar.element; const c = el && el.querySelector('[data-chip="perm"]'); if (!c) return null;
    for (const [id, w] of app.wm.windows) if (w.element && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; }
    c.scrollIntoView({ block: 'nearest' }); const r = c.getBoundingClientRect(); return { text: c.textContent.replace(/\\s+/g, ' ').trim(), raw: c.getAttribute('data-raw'), x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; })()`);   // raw = the mode (its face is worded — the cure of 644a67ec2)
  const openMenu = async (sidVar) => {
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); true`);
    const c = await permChip(sidVar);
    if (!c || !c.w) return { chip: c, items: null };
    await press(c.x, c.y);
    await waitFor(`!!document.querySelector('.chat-status-dropdown')`, 3000);
    return { chip: c, items: await evalJs(`(() => { const d = document.querySelector('.chat-status-dropdown'); return d ? [...d.querySelectorAll('.chat-status-dropdown-item')].map((i) => (i.querySelector('.chat-status-perm-value') || i).textContent.trim()) : null; })()`) };
  };
  const chipSays = (sidVar, re) => waitFor(`(() => { const v = ${viewOf(sidVar)}; const c = v && v._statusBar && v._statusBar.element && v._statusBar.element.querySelector('[data-chip="perm"]'); return !!c && ${re}.test(c.getAttribute('data-raw') || c.textContent); })()`, 20000);
  const mSid = await createChat('__agym', { cwd: CWD, name: 'agy-mode', mode: 'chat', backend: 'antigravity', model: 'gemini-4-argon-high' });
  check('an Antigravity chat for the mode (the fake agy behind the real agy-wrapper)', !!mSid);
  await waitFor(`(() => { const v = ${viewOf('__agym')}; return !!v && !!v._statusBar?.element?.querySelector('[data-chip="perm"]') && !!${JSON.stringify(mSid)} && true; })()`, 15000);
  for (let i = 0; i < 40 && !sideOf(mSid)?.sessionId; i++) await sleep(250); // the wrapper adopted agy's conversation
  const m1 = await openMenu('__agym');
  check(`a REAL press on the 🔒 chip («${m1.chip && m1.chip.text}») opens agy's FOUR modes`, JSON.stringify(m1.items) === JSON.stringify(FOUR), m1);
  const row = await evalJs(`(() => { const it = [...document.querySelectorAll('.chat-status-dropdown .chat-status-dropdown-item')].find((i) => (i.querySelector('.chat-status-perm-value') || i).textContent.trim() === 'bypassPermissions'); if (!it) return null; const r = it.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (row) await press(row.x, row.y);
  for (let i = 0; i < 60 && sideOf(mSid)?.agentMode !== 'bypassPermissions'; i++) await sleep(250);
  const s1 = sideOf(mSid);
  check('…a real press on «bypassPermissions» reaches the wrapper: its sidecar says agentMode + meta.modes {the four, current bypassPermissions}', s1?.agentMode === 'bypassPermissions' && s1?.modes?.currentModeId === 'bypassPermissions' && JSON.stringify((s1.modes.availableModes || []).map((m) => m.id)) === JSON.stringify(FOUR), s1 && { agentMode: s1.agentMode, modes: s1.modes });
  check('a 1.2 MB reply played (300 bubbles) under always-proceed', verdictOf(await turn(mSid, '__agym', 'a bulk reply', /always-proceed\): [\s\S]*a bulk reply/)));
  let cutBuf = '';
  for (let i = 0; i < 40; i++) { try { cutBuf = fs.readFileSync(path.join(BUFS, mSid + '.buf'), 'utf8'); } catch { } if (cutBuf.length > 700000 && !cutBuf.includes('"kind":"session"') && cutBuf.includes('"kind":"prompt_end"')) break; await sleep(250); }
  // ITS SIZE (row B-333c): a ring whose lines have numbers is cut once it passes RING_MOST, down to RING_KEEPS, and its file holds it and at most REWRITE_AFTER behind it; the lines that left it stand in a file of their own, whole
  const SJ = require(path.join(wt, 'src/said-journal.js')), fileMost = SJ.RING_MOST + SJ.REWRITE_AFTER; let gone = ''; try { gone = fs.readFileSync(SJ.overOf(path.join(BUFS, mSid + '.buf')), 'utf8'); } catch { }
  check(`the wrapper's journal lost its head to the ring (${cutBuf.length} chars ≤ ${fileMost}): no \`session\` and no \`config\` record in it; they went to the file of what leaves the ring (${gone.length} chars)`, cutBuf.length > 700000 && cutBuf.length <= fileMost && !cutBuf.includes('"kind":"session"') && !cutBuf.includes('"kind":"config"') && gone.includes('"kind":"session"'), { file: cutBuf.length, left: gone.length });
  await cdp('Page.reload', {});
  await waitApp();
  await sleep(1000);
  await evalJs(`window.__agym = ${JSON.stringify(mSid)}; if (!${viewOf('__agym')}) app.attachSession(${JSON.stringify(mSid)}, 'agy-mode', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'antigravity' }); true`);
  await chipSays('__agym', '/bypassPermissions/');
  const m2 = await openMenu('__agym');
  check(`after a RELOAD over the cut journal: the chip says «${m2.chip && m2.chip.text}» and a real press opens the four (the attach's chatStatus reads the sidecar)`, gateOf(/bypassPermissions/.test(m2.chip?.raw || m2.chip?.text || '')) && JSON.stringify(m2.items) === JSON.stringify(FOUR), m2);
  await evalJs(`(() => { const v = ${viewOf('__agym')}; v._statusBar.applyStatus({ permissionModes: [] }); v._statusBar.render(); return true; })()`);
  const m3 = await openMenu('__agym');
  check('a status saying permissionModes: [] (what a cut journal used to send) leaves the declared list: a real press still opens the four', JSON.stringify(m3.items) === JSON.stringify(FOUR), m3);
  await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); true`);
  // THE RESTART, by the page's own road: restartConversationInPlace = kill → (exited) → resumeSession, which names the run it ended:
  // the hub lays that run's mode over the new start (主开发 r15027, src/resume-continuity.js restartCarry)
  const cid = sideOf(mSid)?.sessionId || null;
  const before = await evalJs(`[...app.sessions.values()].filter((v) => v && v._messageList).map((v) => v.sessionId)`);
  await evalJs(`app.restartConversationInPlace({ webuiId: ${JSON.stringify(mSid)}, backendSessionId: ${JSON.stringify(cid)}, backend: 'antigravity', cwd: ${JSON.stringify(CWD)}, webuiMode: 'chat' }); true`);
  let rSid = null;
  for (let i = 0; i < 120 && !rSid; i++) { rSid = await evalJs(`([...app.sessions.values()].find((v) => v && v._messageList && !${JSON.stringify(before)}.includes(v.sessionId))?.sessionId) || null`); if (!rSid) await sleep(250); }
  if (rSid) await evalJs(`window.__agyr = ${JSON.stringify(rSid)}; true`);
  check('RESUME through the page\'s own restart (a NEW session on the same conversation)', !!cid && !!rSid && rSid !== mSid, { cid, rSid });
  let fact = null; try { fact = JSON.parse(fs.readFileSync(path.join(BUFS, 'agy-conversation-modes', cid + '.json'), 'utf8')); } catch { }
  for (let i = 0; i < 40 && sideOf(rSid)?.agentMode !== 'bypassPermissions'; i++) await sleep(250);
  // the old session's sidecar is NOT the source (another wid; the hub's teardown deletes it — measured here: an agy one can
  // still be on disk after the restart); the resumed session's OWN sidecar says the mode, and the conversation's mode file holds it
  check('…a NEW session (its own sidecar, another wid) whose sidecar says bypassPermissions, as the conversation\'s mode file does {mode: bypassPermissions} — never the old session\'s', rSid !== mSid && sideOf(rSid)?.agentMode === 'bypassPermissions' && sideOf(rSid)?.sessionId === cid && fact?.mode === 'bypassPermissions', { resumed: sideOf(rSid) && { agentMode: sideOf(rSid).agentMode, sessionId: sideOf(rSid).sessionId }, fact, oldSidecarOnDisk: fs.existsSync(path.join(BUFS, mSid + '.json')) });
  await chipSays('__agyr', '/bypassPermissions/');
  const rc = await permChip('__agyr');
  const said = /bypassPermissions/.test(rc?.raw || rc?.text || '') ? null : await evalJs(`fetch('/api/session-messages?backend=antigravity&backendSessionId=' + encodeURIComponent(${JSON.stringify(cid)}) + '&cwd=' + encodeURIComponent(${JSON.stringify(CWD)}) + '&withStatus=1').then((r) => r.json()).then((j) => ({ status: j.chatStatus, n: (j.messages || []).length, bar: (() => { const v = ${viewOf('__agyr')}; return v ? { perm: v._statusBar._statusPermMode, list: v._statusBar._permissionModes } : null; })() })).catch((e) => String(e))`);
  check(`the resumed chat's chip says «${rc && rc.text}» — its own mode, never «default»`, verdictOf(/bypassPermissions/.test(rc?.raw || rc?.text || '')), { rc, said, sidecars: fs.readdirSync(BUFS).filter((f) => f.endsWith('.json')).map((f) => [f, sideOf(f.slice(0, -5))?.agentMode, sideOf(f.slice(0, -5))?.sessionId === cid]) });
  check('…and agy really runs with every tool approved: the next reply comes under always-proceed (--dangerously-skip-permissions)', verdictOf(await turn(rSid, '__agyr', 'after the resume', /always-proceed\): [\s\S]*after the resume/)));
  // the wrapper sends the notice as a code with its facts, and the page names the mode as its own menu does; any such line counts, whatever mode it names
  const OWN = "Resumed in this conversation's own mode: ", OWN_SAID = wrapperWords({ code: 'agy-own-mode', mode: 'bypassPermissions' }, (k, p = {}) => k.replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m)), null, 'antigravity');
  const drawnTimes = (words) => `(() => { const v = ${viewOf('__agyr')}; return v ? v._messageList.textContent.split(${JSON.stringify(words)}).length - 1 : -1; })()`, ownLines = drawnTimes(OWN);
  const handed = hub.log().split('\n').filter((l) => l.includes(`[session] restart antigravity ${String(cid).slice(0, 8)}: `)), quiet = await evalJs(ownLines);
  check('…and that start was HANDED the mode, the ended run\'s own (the hub\'s line of the restart says so): nothing to explain, so the chat says no line', handed.length === 1 && gateOf(handed[0].includes(': permission=bypassPermissions(run) ')) && quiet === 0, { handed, quiet });
  // A PLAIN RESUME THAT ASKS FOR NO MODE: that run ended, then its window's own button, a REAL press (no run named). The chip's pick is saved with the
  // conversation and a Resume asks for it (主开发 r15027), so it is taken away first by the writer the gear's «Default» uses: the wrapper is asked for nothing
  const KEY = JSON.stringify({ backend: 'antigravity', backendSessionId: cid }), pickOf = `((app.sidebar.getSessionConfig(${KEY}) || {}).permission || '')`;
  const picked = await evalJs(pickOf);
  await evalJs(`app.killSession(${JSON.stringify(rSid)}, ${JSON.stringify(cid)}); true`);
  const over = await waitFor(`(() => { const v = ${viewOf('__agyr')}; return !!(v && v._resumeBar && v._resumeBar.querySelector('.chat-resume-btn')); })()`, 20000);
  await evalJs(`app.sidebar.setSessionConfig(${KEY}, { ...(app.sidebar.getSessionConfig(${KEY}) || {}), permission: '' }); true`);
  const left = await evalJs(pickOf);
  await sleep(500);   // the ended program's files flushed (the page's own restart waits 400 ms there)
  const known = await evalJs(`[...app.sessions.values()].filter((v) => v && v._messageList).map((v) => v.sessionId)`);
  const rb = over ? await evalJs(`(() => { const v = ${viewOf('__agyr')}; for (const [id, w] of app.wm.windows) if (w.element && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; }
    const r = v._resumeBar.querySelector('.chat-resume-btn').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; })()`) : null;
  if (rb && rb.w) await press(rb.x, rb.y);
  let pSid = null;
  for (let i = 0; i < 120 && !pSid; i++) { pSid = await evalJs(`([...app.sessions.values()].find((v) => v && v._messageList && !${JSON.stringify(known)}.includes(v.sessionId))?.sessionId) || null`); if (!pSid) await sleep(250); }
  if (pSid) await evalJs(`window.__agyr = ${JSON.stringify(pSid)}; true`);   // the conversation's window from here on (⑥ presses its model chip)
  for (let i = 0; i < 40 && sideOf(pSid)?.agentMode !== 'bypassPermissions'; i++) await sleep(250);
  check('A PLAIN RESUME by the window\'s own button, the saved pick (it was bypassPermissions) taken away first: a NEW session, in the conversation\'s own mode — read from its mode file, for nobody asked',
    picked === 'bypassPermissions' && left === '' && !!pSid && pSid !== rSid && sideOf(pSid)?.agentMode === 'bypassPermissions' && sideOf(pSid)?.sessionId === cid, { picked, left, over, rb, pSid, resumed: sideOf(pSid) && { agentMode: sideOf(pSid).agentMode, sessionId: sideOf(pSid).sessionId } });
  const why = gateOf(await waitFor(`${drawnTimes(OWN_SAID)} === 1`, 8000)), whyLines = await evalJs(ownLines);
  check(`…and the chat says why, ONE line, the mode by its name: «${OWN_SAID}»`, why && whyLines === 1 && OWN_SAID.startsWith(OWN) && !OWN_SAID.includes('bypassPermissions'), { said: await evalJs(drawnTimes(OWN_SAID)), whyLines });
  console.log('⑥ the models Antigravity reported (the New Session field + a chat\'s model menu)');
  const PNGD = process.env.VS_AGY_MODELS_PNG_DIR || null;
  const shotTo = async (name) => { if (!PNGD) return; fs.mkdirSync(PNGD, { recursive: true }); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNGD, name), Buffer.from(r.data, 'base64')); };
  await evalJs(`(() => { window.__cm = []; const of = window.fetch; window.fetch = (u, o) => { const url = String(u && u.url || u); const p = of(u, o); if (/\\/api\\/(cli-models|available-models)/.test(url)) p.then((r) => r.clone().json().then((j) => window.__cm.push({ url, method: (o && o.method) || 'GET', status: r.status, code: j && j.code, keys: j && typeof j === 'object' ? Object.keys(j).slice(0, 10).join(',') : typeof j, models: Array.isArray(j && j.models) ? j.models.length : -1 }))).catch(() => { }); return p; }; return true; })()`);
  // the CHAT's menu first, at the desktop width: a viewport-class switch (the 390 → 1500 px return below) removes every
  // [data-popover] by design (src/lib/viewport-switch.js) — a menu read after it would be measuring the switch, not the menu
  await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); window.__cm.length = 0; true`);
  // the Antigravity chat on screen (⑤'s resumed one is in front by now; ①'s may be off screen): its window raised, its model
  // chip the topmost thing at its own centre — the press is a person's, where they would press
  const mc = await evalJs(`(() => { for (const sv of ['__agyr', '__agym', '__agy']) { const v = window[sv] && ${viewOf('__SV__')}; const el = v && v._statusBar && v._statusBar.element; const c0 = el && el.querySelector('[data-chip="model"]'); const c = c0 && (c0.querySelector('.chat-status-model-label') || c0); if (!c) continue;   // the model's own label: the model door also holds the thinking level (lane mask-value-shape)
    for (const [id, w] of app.wm.windows) if (w.element && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; }
    c.scrollIntoView({ block: 'nearest' }); const r = c.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const at = document.elementFromPoint(x, y);
    if (r.width && at && c.contains(at)) return { sv, x, y, w: r.width }; } return null; })()`.replace("window.__SV__", "window[sv]"));
  check('an Antigravity chat\'s model chip is on screen and topmost at its centre (the press lands on it)', !!(mc && mc.w), mc);
  // the dropdown's life, as the page lives it (an added / removed panel, when) — a red says which happened
  await evalJs(`(() => { window.__dd = []; const t0 = performance.now(); new MutationObserver((ms) => { for (const m of ms) { for (const n of m.addedNodes) if (n.classList && n.classList.contains('chat-status-dropdown')) window.__dd.push(['+', Math.round(performance.now() - t0)]); for (const n of m.removedNodes) if (n.classList && n.classList.contains('chat-status-dropdown')) window.__dd.push(['-', Math.round(performance.now() - t0), n.textContent.slice(0, 120)]); } }).observe(document.body, { childList: true, subtree: true }); return true; })()`);
  if (mc && mc.w) await press(mc.x, mc.y);
  await waitFor(`!!document.querySelector('.chat-status-dropdown .chat-status-models-src')`, 6000);
  const menu = await evalJs(`(() => { const d = document.querySelector('.chat-status-dropdown'); return d ? [...d.querySelectorAll('.chat-status-dropdown-item')].map((i) => i.textContent.trim()) : null; })()`);
  await shotTo('chat-menu.png');
  const cm2 = await evalJs(`window.__cm.slice()`);
  const at = (menu || []).findIndex((x) => /^As reported by Antigravity \d+min ago$/.test(x));
  check('a chat\'s model menu (a real press on its chip): the same line, then EXACTLY the reported rows, Custom… and «Refresh from Antigravity»; its opening = ONE POST open (floor), then ONE GET', at >= 0 && JSON.stringify(menu.slice(at + 1, at + 1 + REPORTED.length)) === JSON.stringify(REPORTED.map((r) => r[1])) && gateOf(menu.includes('Custom\u2026')) && menu.at(-1) === 'Refresh from Antigravity'
    && cm2.filter((c) => /cli-models\/open/.test(c.url) && c.code === 'floor').length === 1 && cm2.filter((c) => /available-models\?session=/.test(c.url)).length === 1, { menu, cm2, dd: await evalJs('window.__dd'), sv: mc && mc.sv, direct: await evalJs(`fetch('/api/available-models?session=' + encodeURIComponent(window[${JSON.stringify((mc && mc.sv) || '__agyr')}])).then((r) => r.json()).then((j) => ({ keys: Object.keys(j).join(','), models: Array.isArray(j.models) ? j.models.length : -1, report: j.report || null, err: j.error || null })).catch((e) => String(e))`) });
  await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); true`);
  await evalJs(`app.showNewSessionDialog({ backend: 'antigravity' }); true`);
  const want = JSON.stringify(['Default', ...REPORTED.map((r) => r[1]), 'Custom\u2026', 'Refresh from Antigravity']);
  await waitFor(`JSON.stringify([...document.querySelectorAll('#input-model option')].map((o) => o.textContent)) === ${JSON.stringify(want)}`, 15000);
  const ns = await evalJs(`(() => { const sel = document.getElementById('input-model'); const src = document.querySelector('#row-model .ns-models-src'); return { opts: [...sel.options].map((o) => [o.value, o.textContent]), line: src && !src.classList.contains('hidden') ? src.textContent : null, warn: !!(src && src.classList.contains('ns-models-src-warn')) }; })()`);
  check(`the New Session field for Antigravity = EXACTLY the reported rows (agy's order and labels) under Default, then Custom… and «Refresh from Antigravity»`, JSON.stringify(ns.opts.map((o) => o[1])) === want && ns.opts[0][0] === '' && ns.opts.at(-1)[0] === '__refresh__' && ns.opts.at(-2)[0] === '__custom__' && ns.opts[10][0] === 'claude-opus-5-5-high', ns.opts.map((o) => o[0]));
  check(`…under ONE line «${ns.line}» — as reported by Antigravity, the moment by the client's relative-time helper`, gateOf(/^As reported by Antigravity \d+min ago$/.test(ns.line || '')) && !ns.warn, ns);
  const fr = await evalJs(`(() => { const sel = document.getElementById('input-model'); sel.scrollIntoView({ block: 'center' }); const r = sel.getBoundingClientRect(); window.__cm.length = 0; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await press(fr.x, fr.y);
  for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await waitFor(`window.__cm.some((c) => /cli-models\\/open/.test(c.url))`, 5000);
  await sleep(300);
  const cm = await evalJs(`window.__cm.slice()`);
  check('a REAL press on the field = THE OPENING: ONE POST /api/cli-models/open, answered «floor» (agy not asked — reported 5 min ago); no GET carries a list', cm.filter((c) => /cli-models\/open/.test(c.url)).length === 1 && cm.find((c) => /cli-models\/open/.test(c.url)).method === 'POST' && cm.find((c) => /cli-models\/open/.test(c.url)).code === 'floor' && !cm.some((c) => /list=/.test(c.url)), cm);
  // round 2 law E: a SAVED default the report does not list stays selected, said — never a silent fall to «Default»
  await evalJs(`app.hideDialogs(); app.settings.set('antigravity.defaultModel', 'gemini-9-saved-high'); app.showNewSessionDialog({ backend: 'antigravity' }); true`);
  // the account's answer, not the harness's first seed: the saved default stands in the field from the open on, there with the words «not in this list»
  await waitFor(`(() => { const s = document.getElementById('input-model'), l = document.querySelector('#row-model .ns-models-src'); return s.dataset.list === 'harness' && !!l && !l.classList.contains('hidden') && !!s.querySelector('option[value="gemini-9-saved-high"]'); })()`, 15000);
  const sv = await evalJs(`(() => { const sel = document.getElementById('input-model'); const o = sel.querySelector('option[value="gemini-9-saved-high"]'); return { value: sel.value, text: o && o.textContent, index: o ? [...sel.options].indexOf(o) : -1 }; })()`);
  check('E: a SAVED default the report does not list STAYS selected, right under Default, said «gemini-9-saved-high — not in Antigravity’s report» — never a silent fall to «Default»', sv.value === 'gemini-9-saved-high' && sv.text === 'gemini-9-saved-high — not in Antigravity’s report' && sv.index === 1, sv);
  await evalJs(`app.hideDialogs(); app.settings.reset('antigravity.defaultModel'); app.showNewSessionDialog({ backend: 'antigravity' }); true`);
  await waitFor(`JSON.stringify([...document.querySelectorAll('#input-model option')].map((o) => o.textContent)) === ${JSON.stringify(want)}`, 15000);
  const fit = (w) => evalJs(`(() => { const src = document.querySelector('#row-model .ns-models-src'); const body = document.querySelector('#dialog-new-session .dialog-body') || document.getElementById('dialog-new-session'); const r = src.getBoundingClientRect(); return { w: ${w}, right: Math.round(r.right), height: Math.round(r.height), docW: document.documentElement.scrollWidth, bodyOver: body.scrollWidth - body.clientWidth }; })()`);
  await shotTo('ns-1280.png');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  const f1280 = await fit(1280);
  await shotTo('ns-1280.png');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  const f390 = await fit(390);
  await shotTo('ns-390.png');
  check(`at 1280 and 390 px the line stays inside the dialog (right ${f1280.right} / ${f390.right}), nothing sideways (page ${f1280.docW} / ${f390.docW})`, f1280.right <= 1280 && f1280.docW <= 1280 && f1280.bodyOver <= 1 && f390.right <= 390 && f390.docW <= 390 && f390.bodyOver <= 1, { f1280, f390 });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
  await evalJs(`app.hideDialogs(); true`); // the app's own close: the overlay goes with the dialog (a press must reach the chat)
  await waitFor(`document.getElementById('dialog-overlay').classList.contains('hidden')`, 3000);
  console.log('⑨ the dividing line of Claude\'s model menu: what the program in use answered above, VibeSpace\'s own list below');
  {
    const starts9 = () => (fs.existsSync(STARTS9) ? fs.readFileSync(STARTS9, 'utf8').split('\n').filter(Boolean) : []), from9 = starts9();   // what the program was started with till now
    const HEAD9 = 'VibeSpace’s list, from Claude Code 2.1.270 — not among the choices 2.1.274 reported', SHORT9 = 'VibeSpace’s list · Claude Code 2.1.270', WORDS9 = [...SAID9.slice(1).map(([v, id, , about]) => `${v} · ${about} · ${id}`), 'Sonnet 5.6 — named by Claude Code 2.1.274'], IDS9 = [...SAID9.slice(1).map(([v]) => v), 'claude-sonnet-5-6'], LINE9 = /^As reported by Claude Code 2\.1\.274 \d+min ago$/;
    const DIR9 = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'agy-status-bar-chrome') : null, was9 = await evalJs(`document.documentElement.getAttribute('data-theme')`);
    // the switch back from 390 px settles after the resize and then closes every open panel by design (src/lib/viewport-switch.js): the menu is opened after it
    const desk9 = await waitFor(`app._vc === 'desktop' && !app._viewportSwitch.pending()`, 8000);
    // one picture a theme: the box named by a selector, a little air around it
    const both9 = async (name, sel) => { for (const th of ['dark', 'light']) {
      await evalJs(`document.documentElement.setAttribute('data-theme', '${th}'); true`); await sleep(150);
      const b = await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: Math.min(r.width + 16, 1500), height: Math.min(r.height + 16, 900) }; })()`);
      if (DIR9 && b && b.width) { fs.mkdirSync(DIR9, { recursive: true }); const s = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...b, scale: 1 } }); fs.writeFileSync(path.join(DIR9, `${name}-${th}.png`), Buffer.from(s.data, 'base64')); } }
      await evalJs(`document.documentElement.setAttribute('data-theme', ${JSON.stringify(was9 || 'dark')}); true`); };
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); window.__cl = ${JSON.stringify(clSid)}; if (!${viewOf('__cl')}) app.attachSession(${JSON.stringify(clSid)}, 'claude-facts', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
    await waitFor(`(() => { const v = ${viewOf('__cl')}; return !!(v && v._statusBar && v._statusBar.element.querySelector('[data-chip="model"]')); })()`, 15000);
    // …and after the switch the page makes room for the rail at its left: #main-wrapper slides there for 0.2 s (public/style.css), the window with it. A label measured on the way
    // stands somewhere else when the press comes (44 px further at the end): it is measured once nothing that holds it moves
    const LABEL9 = `((v) => { const c = v && v._statusBar.element.querySelector('[data-chip="model"]'); return c && (c.querySelector('.chat-status-model-label') || c); })(${viewOf('__cl')})`, left9 = () => evalJs(`(() => { const c = ${LABEL9}; return c ? c.getBoundingClientRect().left : null; })()`);
    await evalJs(`(() => { const v = ${viewOf('__cl')}; for (const [id, w] of app.wm.windows) if (w.element && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; } return true; })()`);
    const still9 = await waitFor(`!document.getAnimations().some((a) => { const e = a.effect && a.effect.target; return !!e && e.contains(${LABEL9}); })`, 8000), from9x = await left9();
    const at9 = await evalJs(`(() => { const c = ${LABEL9};
      c.scrollIntoView({ block: 'nearest' }); const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y); window.__cm.length = 0; return { x, y, on: !!(r.width && at && c.contains(at)) }; })()`);
    if (at9.on) await press(at9.x, at9.y);
    const menu9 = await waitFor(`!!document.querySelector('.chat-status-dropdown .chat-status-models-head')`, 8000), to9x = await left9();
    check('a real press on a claude chat\'s model label opens its menu: the label stood still when it was measured, and stands there after the press (what follows reads that menu)', still9 === true && at9.on === true && menu9 === true && from9x === to9x, { still9, at9, menu9, from9x, to9x });
    const read9 = () => evalJs(`(() => { const d = document.querySelector('.chat-status-dropdown'); if (!d) return null; const xs = [...d.querySelectorAll('.chat-status-dropdown-item')].filter((i) => !i.classList.contains('chat-status-dropdown-lock')); const h = d.querySelector('.chat-status-models-head'); if (h) h.scrollIntoView({ block: 'nearest' }); const r = h && h.getBoundingClientRect(), b = d.getBoundingClientRect(), hx = r ? r.left + r.width / 2 : 0, hy = r ? r.top + r.height / 2 : 0, at = r && document.elementFromPoint(hx, hy);
      return { rows: xs.map((i) => i.textContent.trim()), ids: xs.map((i) => i.dataset.model || ''), heads: d.querySelectorAll('.chat-status-models-head').length, over: d.scrollWidth - d.clientWidth, head: r && { x: hx, y: hy, on: !!at && h.contains(at), inside: r.left >= b.left - 1 && r.right <= b.right + 1 }, active: xs.filter((i) => i.classList.contains('active')).map((i) => i.textContent.trim()) }; })()`);
    const c9 = await read9(), h9 = c9 ? c9.rows.indexOf(HEAD9) : -1;
    check('a claude chat\'s model menu (a real press on its chip): whose report it is, the answered rows in the program\'s order and words, the model it only names, ONE heading, VibeSpace\'s own rows under it, Custom…', desk9 === true && at9.on === true && !!c9 && c9.rows.some((x) => LINE9.test(x)) && c9.heads === 1 && JSON.stringify(c9.rows.slice(h9 - 5, h9)) === JSON.stringify(WORDS9) && JSON.stringify(c9.ids.slice(h9 - 5, h9)) === JSON.stringify(IDS9) && c9.rows.at(-1) === 'Custom…', { desk9, at9, c9 });
    check('…nothing left it: the 1M words, the pinned ids and the earlier list\'s own models stand under the heading, each word once, «default» nowhere', !!c9 && ['fable[1m]', 'opus[1m]', 'claude-fable-5-2', 'claude-fable-5-2[1m]', 'claude-opus-5-5'].every((id) => c9.ids.indexOf(id) > h9) && c9.ids.filter(Boolean).length === new Set(c9.ids.filter(Boolean)).size && !c9.ids.includes('default'), c9 && c9.ids);
    check('…the heading wraps inside the menu, nothing sideways; the menu asked nobody: one GET, no opening', !!c9 && !!c9.head && c9.head.inside === true && c9.over <= 1 && await evalJs(`window.__cm.filter((c) => /available-models\\?session=/.test(c.url)).length === 1 && !window.__cm.some((c) => /cli-models/.test(c.url))`) === true, { c9: c9 && [c9.head, c9.over], cm: await evalJs('window.__cm.slice()') });
    await both9('claude-models-chat', '.chat-status-dropdown');
    const h2 = (await read9())?.head || null;
    if (h2) await press(h2.x, h2.y);
    const p9 = await read9();
    check('a REAL press on the heading (it is what stands at that point) picks nothing: the menu stands open, the running model — one row, named — as it was', !!h2 && h2.on === true && c9.active.length === 1 && (c9.ids[c9.rows.indexOf(c9.active[0])] || c9.active[0].split(' ')[0]) === 'claude-fable-5' && !!p9 && JSON.stringify(p9.rows) === JSON.stringify(c9.rows) && JSON.stringify(p9.active) === JSON.stringify(c9.active), { head: h2, before: c9 && c9.active, after: p9 && p9.active });
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); app.showNewSessionDialog({ backend: 'claude' }); true`);
    // the ANSWER's own line is waited for: the seed list has the rows and the group too (src/lib/app.js), and the line of the harness before was hidden with it
    const field9 = async (want) => { await waitFor(`(() => { const s = document.getElementById('input-model'), l = document.querySelector('#row-model .ns-models-src'); return !!s && !!s.querySelector('optgroup') && s.value === ${JSON.stringify(want)} && !!l && !l.classList.contains('hidden') && new RegExp(${JSON.stringify(LINE9.source)}).test(l.textContent); })()`, 15000);
      return evalJs(`(() => { const s = document.getElementById('input-model'), src = document.querySelector('#row-model .ns-models-src'); return { top: [...s.children].map((c) => (c.tagName === 'OPTGROUP' ? ['GROUP', c.label] : [c.value, c.textContent])), under: [...s.querySelectorAll('optgroup option')].map((o) => o.value), value: s.value, picked: s.selectedOptions[0] && s.selectedOptions[0].textContent, line: src && !src.classList.contains('hidden') ? src.textContent : null }; })()`); };
    const n9 = await field9('');
    check('the New Session field: Default, the answered rows, then ONE group with every other row under the short heading (a list the browser draws has one line for it), then Custom… — under the same line; no «Refresh from …»', JSON.stringify(n9.top) === JSON.stringify([['', 'Default'], ...IDS9.map((v, i) => [v, WORDS9[i]]), ['GROUP', SHORT9], ['__custom__', 'Custom…']]) && JSON.stringify(n9.under) === JSON.stringify((c9 ? c9.ids.slice(h9 + 1) : []).filter(Boolean)) && LINE9.test(n9.line || ''), n9);
    // BEFORE THE ANSWER, another machine chosen: the very models the hub answers for that machine a moment later — nothing this machine's program stated
    // or names, nor a model an earlier build's list alone has (all in one step of the page: no answer comes between; then this machine again, whose
    // answer is waited for below)
    const seed9 = await evalJs(`(() => { const h = document.getElementById('input-host'), rows = () => { app.applyBackend('claude'); return [...document.querySelectorAll('#input-model option')].map((o) => [o.value, o.textContent]); }; const o = new Option('box-9', 'h-9'); h.add(o); const was = h.value, here = rows(); h.value = 'h-9'; const there = rows(), set = h.value; h.value = was; o.remove(); app.applyBackend('claude'); return { here, there, set, heads: document.querySelectorAll('#input-model optgroup').length }; })()`);
    const told9 = await evalJs(`fetch('/api/available-models?backend=claude&account=&host=h-9').then((r) => r.json()).then((j) => (j.models || []).map((m) => m.id))`);
    const [here9, there9] = [seed9.here, seed9.there].map((rows) => rows.map(([v]) => v)), gone9 = here9.filter((v) => !there9.includes(v));
    check('the New Session field before its answer, another machine chosen: the models the hub answers for that machine and no other — the one this program names and those an earlier build\'s list alone has are left out —, an alias by its name alone, no word of this program', seed9.set === 'h-9' && seed9.heads === 1 && seed9.here.some(([v, w]) => v === 'opus' && w === WORDS9[0]) && told9.length > 8 && JSON.stringify([...there9].sort()) === JSON.stringify([...told9, '__custom__'].sort()) && ['claude-sonnet-5-6', 'claude-opus-5-5'].every((v) => gone9.includes(v)) && ['claude-fable-5-2', 'claude-opus-5', 'opus[1m]'].every((v) => there9.includes(v)) && ['opus', 'fable', 'sonnet', 'haiku'].every((i) => seed9.there.some(([v, w]) => v === i && w === i)) && !seed9.there.some(([, w]) => /2\.1\.274/.test(w)), { set: seed9.set, heads: seed9.heads, there9, told9, gone9 });
    await field9('');
    // the field as an open list, for its picture alone: a native popup is no part of a page's picture, and it is as wide as its longest row — the form
    // stands wide for it, the field alone in its line; the styles go back after
    await evalJs(`(() => { const by = (i) => document.getElementById(i), s = by('input-model'); window.__css9 = ['input-model', 'dialog-new-session', 'ns-model-pair', 'row-effort'].map((i) => [i, by(i).style.cssText]); s.size = 24; s.style.height = 'auto'; Object.assign(by('dialog-new-session').style, { width: '1300px', maxWidth: 'none' }); by('ns-model-pair').style.display = 'block'; by('row-effort').style.display = 'none'; s.scrollIntoView({ block: 'center' }); return true; })()`);
    await both9('claude-models-new-session', '#row-model');
    await evalJs(`(() => { document.getElementById('input-model').size = 0; for (const [i, css] of window.__css9) document.getElementById(i).style.cssText = css; return true; })()`);
    for (const [saved, words, why] of [['opus', WORDS9[0], 'a saved ALIAS is chosen as the alias — the id it means today stands beside it, never in its place'], ['claude-opus-5-6', 'claude-opus-5-6', 'a saved id that an alias means today: shown as itself, chosen, no mark'], ['my-own-model', 'my-own-model — not in Claude Code’s report', 'a saved model no row is: shown, chosen, with its mark']]) {
      await evalJs(`app.hideDialogs(); app.settings.set('claude.defaultModel', ${JSON.stringify(saved)}); app.showNewSessionDialog({ backend: 'claude' }); true`);
      const s9 = await field9(saved);
      check(`${why}: «${s9.picked}»`, s9.value === saved && s9.picked === words && await evalJs(`app.settings.get('claude.defaultModel')`) === saved, { value: s9.value, picked: s9.picked });
    }
    // WHAT CREATE SENDS (r15579 (2): an alias stays an alias): the alias's own row picked by a person; the Create door is recorded here, nothing starts
    await evalJs(`app.hideDialogs(); app.settings.reset('claude.defaultModel'); app.showNewSessionDialog({ backend: 'claude' }); window.__sent9 = []; app.createSession = (o) => { window.__sent9.push(o.model || '(none)'); }; true`);
    await field9('');
    await evalJs(`(() => { const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); const s = document.getElementById('input-model'); s.value = 'opus'; s.dispatchEvent(new Event('change')); return true; })()`);
    const go9 = await evalJs(`(() => { const b = document.querySelector('#dialog-new-session .btn-create'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y); return { x, y, on: !!at && b.contains(at) }; })()`);
    if (go9.on) await press(go9.x, go9.y);
    await waitFor('window.__sent9.length > 0', 8000);
    const sent9 = await evalJs('window.__sent9.slice()');
    check('the row «opus» picked, Create pressed: the conversation is asked for with the word «opus», not with the id it means today', go9.on === true && JSON.stringify(sent9) === JSON.stringify(['opus']), { go9, sent9 });
    await evalJs(`delete app.createSession; app.hideDialogs(); true`);
    await waitFor(`document.getElementById('dialog-overlay').classList.contains('hidden')`, 3000);
    // THE TWO PLACES THAT HOLD THE WHOLE LIST (r15579 (3)): ⚙'s default model, a stopped conversation's «Session parameters» — the same rows, the same
    // short heading, and the menus' own line under them
    const all9 = (sel) => evalJs(`(() => { const s = document.querySelector(${JSON.stringify(sel)}); return s && { top: [...s.children].map((c) => (c.tagName === 'OPTGROUP' ? ['GROUP', c.label] : [c.value, c.textContent])), under: [...s.querySelectorAll('optgroup option')].map((o) => o.value), value: s.value }; })()`), TOP9 = [['', 'Default'], ...IDS9.map((v, i) => [v, WORDS9[i]]), ['GROUP', SHORT9], ['__custom__', 'Custom…']], UNDER9 = (c9 ? c9.ids.slice(h9 + 1) : []).filter(Boolean);
    const whole9 = (x) => !!x && JSON.stringify(x.top) === JSON.stringify(TOP9) && JSON.stringify(x.under) === JSON.stringify(UNDER9);
    const lineOf9 = (sel) => evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return e && e.getClientRects().length ? e.textContent : null; })()`);
    await evalJs(`app._settingsUI.open({ focusKey: 'claude.defaultModel' }); true`);
    const ROW9 = '.settings-row[data-path="claude.defaultModel"]';
    await waitFor(`!!document.querySelector(${JSON.stringify(ROW9 + ' select optgroup')})`, 10000);
    const g9 = await all9(ROW9 + ' select'), gl9 = await lineOf9(ROW9 + ' .settings-row-models');
    check('⚙ the default model: the same rows under the same short heading, Default chosen, and the same line of whose list it is', whole9(g9) && g9.value === '' && LINE9.test(gl9 || ''), { gl9, g9 });
    await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'settings') app.wm.closeWindow(w.id); app.sidebar.toggle(true); return true; })()`);
    const CARD9 = `[...document.querySelectorAll('.session-item-card')].find((c) => c._sessionId === ${JSON.stringify(KEPT9)})`;
    // its folder opened as «Locate in sidebar» opens it (a folded or not yet drawn one holds no card)
    const card9 = await waitFor(`(() => { app.sidebar._openFolderOf(${JSON.stringify(KEPT9)}); return !!${CARD9}; })()`, 30000);
    await evalJs(`(() => { const c = ${CARD9}, b = c && c.querySelector('.session-expand-btn'); if (b && !c.classList.contains('expanded')) b.click(); return !!b; })()`);
    const gear9 = await waitFor(`(() => { const c = ${CARD9}, g = c && [...c.querySelectorAll('button')].find((b) => b.title === 'Session parameters'); if (!g) return false; if (!document.querySelector('.session-config-popover')) g.click(); return !!document.querySelector('.session-config-popover select optgroup'); })()`, 10000);
    const POP9 = '.session-config-popover .session-config-row', s9p = await all9(POP9 + ' select'), sl9 = await lineOf9(POP9 + ' .session-config-note');
    check('a stopped conversation\'s «Session parameters»: the same rows under the same short heading, and the same line of whose list it is', card9 === true && gear9 === true && whole9(s9p) && LINE9.test(sl9 || ''), { card9, gear9, sl9, s9p, list: card9 ? null : await evalJs(`({ tab: app.sidebar._activeTab, open: app.sidebar.isOpen, vc: app._vc, groups: [...document.querySelectorAll('.folder-group')].map((g) => [g.textContent.trim().slice(0, 60), g.className]) })`) });
    await evalJs(`document.querySelectorAll('.session-config-popover').forEach((p) => p.remove()); true`);
    // THE SAME WINDOW OF A CONVERSATION THAT RAN ON ANOTHER MACHINE: the card's own row said to be that machine's for the one press, then as it was (one
    // step of the page: no list comes between). The list is drawn first: a card holds the row it was drawn from, and a later list has rows of its own
    let far9 = null;   // (a list read again at that moment may have no such row: looked at again)
    for (let i = 0; i < 20 && !(far9 && far9.rows); i++) { if (i) await sleep(250); far9 = await evalJs(`(() => { app.sidebar._render(); const c = ${CARD9}, row = (app.sidebar._allSessions || []).find((x) => x.sessionId === ${JSON.stringify(KEPT9)}), g = c && [...c.querySelectorAll('button')].find((b) => b.title === 'Session parameters'); if (!row || !g) return { row: !!row, gear: !!g };
      const was = [row.host, row.hostName]; row.host = 'h-9'; row.hostName = 'box-9'; try { g.click(); } finally { [row.host, row.hostName] = was; }
      const p = document.querySelector('.session-config-popover'), s = p && p.querySelector('.session-config-row select'), n = p && p.querySelector('.session-config-row .session-config-note'), out = s && { rows: [...s.options].map((o) => [o.value, o.textContent]), heads: s.querySelectorAll('optgroup').length, line: n && n.textContent }; if (p) p.remove(); return out; })()`); }
    const all9ids = [...IDS9, ...UNDER9], named9 = WORDS9.at(-1);
    check('…of a conversation on another machine: every row, no heading, an alias by its name alone, no word this machine\'s program stated — a model its file names stays, with whose word it is — and the line says that nobody asked there', !!far9 && !!far9.rows && far9.heads === 0 && far9.line === 'On box-9: VibeSpace’s list — that machine’s Claude Code was not asked for its models' && JSON.stringify(far9.rows.map(([v]) => v).sort()) === JSON.stringify(['', '__custom__', ...all9ids].sort()) && SAID9.slice(1).every(([v]) => far9.rows.some(([i, w]) => i === v && w === v)) && far9.rows.filter(([, w]) => /2\.1\.274/.test(w)).map(([, w]) => w).join() === named9, far9);
    // THE PROGRAM'S WORDS ARE ANOTHER PROGRAM'S: a name and a description that are markup, in the hub's answer to this page — text in the chat's menu and in the field
    const TAGS9 = '<img src="x9" onerror="window.__markup9 = 1">', MARK9 = [`haiku · <b>Haiku</b> · ${TAGS9} · claude-haiku-5-5`, '<i>Sonnet</i> — named by Claude Code 2.1.274'];
    await evalJs(`(() => { window.__markup9 = 0; const f = window.__f9 = window.fetch; window.fetch = async (u, o) => { const r = await f(u, o); if (!/\\/api\\/available-models\\?/.test(String((u && u.url) || u))) return r; const j = await r.clone().json().catch(() => null); if (!j || !Array.isArray(j.models)) return r;
      for (const m of j.models) { if (m.id === 'haiku' && m.stated) Object.assign(m.stated, { name: '<b>Haiku</b>', about: ${JSON.stringify(TAGS9)} }); if (m.named) m.label = '<i>Sonnet</i>'; } return new Response(JSON.stringify(j), { status: r.status, headers: { 'Content-Type': 'application/json' } }); }; return true; })()`);
    // the claude chat's menu, opened by its own chip (the press by hand is judged above)
    const open9 = async () => { await evalJs(`(() => { document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); const v = ${viewOf('__cl')}, c0 = v._statusBar.element.querySelector('[data-chip="model"]'); for (const [id, w] of app.wm.windows) if (w.element && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; } (c0.querySelector('.chat-status-model-label') || c0).click(); return true; })()`);
      return await waitFor(`!!document.querySelector('.chat-status-dropdown .chat-status-models-head')`, 8000) === true; };
    const m9 = await open9() ? await read9() : null, inMenu9 = await evalJs(`document.querySelectorAll('img[src="x9"]').length`);
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); app.showNewSessionDialog({ backend: 'claude' }); true`);
    await waitFor(`[...document.querySelectorAll('#input-model option')].some((o) => /<img/.test(o.textContent))`, 8000);
    const w9 = await evalJs(`[...document.querySelectorAll('#input-model option')].map((o) => o.textContent)`);
    await sleep(300);   // an element made of it would have asked for its picture by now
    const made9 = await evalJs(`(() => { window.fetch = window.__f9; app.hideDialogs(); return { ran: window.__markup9, elements: document.querySelectorAll('img[src="x9"]').length }; })()`);
    check('a name and a description of the program that are markup: the chat\'s menu and the New Session field show them as written, no element is made of them and nothing in them runs', !!m9 && MARK9.every((x) => m9.rows.includes(x) && w9.includes(x)) && made9.ran === 0 && inMenu9 === 0 && made9.elements === 0, { menu: m9 && m9.rows, field: w9, inMenu9, made9 });
    await waitFor(`document.getElementById('dialog-overlay').classList.contains('hidden')`, 3000);
    // AT A PHONE'S WIDTH: the full sentence stands in the chat's own menu, whole; a list the browser draws has one line, and the short heading fits it there
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const phone9 = await waitFor(`app._vc !== 'desktop' && !app._viewportSwitch.pending()`, 8000), opened9 = await open9(), p390 = opened9 ? await read9() : null;
    const box9 = await evalJs(`(() => { const d = document.querySelector('.chat-status-dropdown'), h = d && d.querySelector('.chat-status-models-head'); if (!h) return null; const r = h.getBoundingClientRect(), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(document.getElementById('input-model')).font; const w = (x) => Math.ceil(c.measureText(x).width);
      return { left: Math.round(r.left), right: Math.round(r.right), text: h.textContent, cut: h.scrollWidth - h.clientWidth, lines: Math.round(h.clientHeight / (parseFloat(getComputedStyle(h).lineHeight) || 16)), page: document.documentElement.scrollWidth, short: w(${JSON.stringify(SHORT9)}), full: w(${JSON.stringify(HEAD9)}) }; })()`);
    check('at 390 px: the chat\'s menu shows the whole heading, wrapped inside the menu, nothing sideways; the short one of the browser\'s own list fits the screen, where the full sentence did not', phone9 === true && !!p390 && !!box9 && box9.text === HEAD9 && p390.head.inside === true && p390.over <= 1 && box9.cut <= 1 && box9.left >= 0 && box9.right <= 390 && box9.page <= 390 && box9.short <= 390 && box9.full > 390, { phone9, opened9, box9, head: p390 && [p390.head, p390.over] });
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); true`);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
    const back9 = await waitFor(`app._vc === 'desktop' && !app._viewportSwitch.pending()`, 8000);
    check('…and the page is back at its desktop width for what follows', back9 === true, await evalJs(`({ vc: app._vc, pending: app._viewportSwitch.pending() })`));
    check('through all of it the program was started for this suite\'s own claude conversation alone: no menu, field or settings row starts it', from9.length > 0 && JSON.stringify(starts9()) === JSON.stringify(from9), { from9, now: starts9() });
  }
  // ⑦ B-882d (主开发 r7697 / r7701 (6)): AN ANTIGRAVITY CONVERSATION THAT STOPPED AFTER THE VENDOR's ERROR — en, then zh (a reload into the
  // other language, a conversation of its own). REAL: the notice (the fake agy's NOT_FOUND then its own exit 3, behind the real wrapper, on
  // this hub), the kept record on disk, the stopped row and the bar's sentence from it. PLANTS, said: the wake row (the row's `waiting` and
  // its start mark — the hub's facts after a start and a second stop — handed to the page's own renderer) and the one start's line (the
  // hub's line shape, src/delivery-wake.js resumedLine, handed to the composer's own setResumedBy): no delivery runs in this suite
  console.log('⑦ B-882d: stopped after the vendor\'s error — the notice and the row\'s sentence (REAL), the wake row and the one start\'s line (PLANTS)');
  const ZH = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default;
  const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p[k] != null ? String(p[k]) : `{${k}}`));
  const NF = 'NOT_FOUND (code 404): Requested entity was not found.';
  const K = { notice: "Antigravity stopped after the vendor's error: «{error}». Resume it to continue.", once: "Stopped after the vendor's error: «{error}». A message waiting for it may start it once.",
    again: "Stopped again after the vendor's error before any turn of it ended well — only your Resume starts it.", waiting: '{n} notices are waiting — they go when you resume it', waiting1: '1 notice is waiting: it goes when you resume it',
    started: "Started {when} after the vendor's error to deliver: {what} — once; if it stops the same way again, only your Resume starts it" };
  const say = (lang, k, p = {}) => fill(lang === 'zh' ? (ZH[K[k]] || `«no zh row for ${K[k]}»`) : K[k], p);
  const findStopped = (dir) => { const out = []; const walk = (d, depth) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const f = path.join(d, e.name); if (e.isDirectory() && depth < 2) walk(f, depth + 1); else if (e.name.endsWith('.json.stopped')) out.push(f); } }; walk(dir, 0); return out; };
  const recordOf = (bsid) => { for (const f of findStopped(path.join(wt, 'data'))) { try { const m = JSON.parse(fs.readFileSync(f, 'utf8')); if (m.backendSessionId === bsid && m.stopReason === 'exited-after-error') return m; } catch { } } return null; };
  const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'agy-status-bar-chrome') : null; })();
  const shotView = async (sidVar, name) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    const r = await evalJs(`(() => { const v = ${viewOf(sidVar)}; const c = v && v._container; if (!c) return null; const b = c.getBoundingClientRect(); return { x: Math.max(0, b.left), y: Math.max(0, b.top), w: b.width, h: b.height }; })()`);
    if (!r || !r.w || !r.h) return;
    const s = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: Math.min(r.w, 1500), height: Math.min(r.h, 900), scale: 1 } });
    fs.writeFileSync(path.join(SHOTS, name), Buffer.from(s.data, 'base64'));
  };
  // the suite's waitFor answers TRUE once its expression is truthy — this scene compares the VALUE found, so its wait hands that back
  const waitVal = async (expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await evalJs(expr); if (v) return v; await sleep(150); } return evalJs(expr); };
  const afterErrorScene = async (lang) => {
    const sv = `__nf_${lang}`, st = `__st_${lang}`;
    const sid = await createChat(sv, { cwd: CWD, name: `agy-notfound-${lang}`, mode: 'chat', backend: 'antigravity', model: 'gemini-4-argon-high' });
    check(`⑦ ${lang}: an Antigravity chat (the fake agy behind the real agy-wrapper)`, !!sid);
    if (!sid) return;
    // the PREMISE, as a fact: the window learned its conversation's id (the sidebar's backfill of its spec, app.js) — the bar finds its row by it
    const known = await waitFor(`(() => { const v = ${viewOf(sv)}; const s = v && v.winInfo && v.winInfo._openSpec; return !!(s && s.backendSessionId); })()`, 20000);
    check(`⑦ ${lang}: premise — the window knows its conversation's id before the turn (its spec, backfilled from the list)`, known === true);
    liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text: 'notfound please' }));
    const NOTICE = say(lang, 'notice', { error: NF });
    const got = await waitVal(`(() => { const v = ${viewOf(sv)}; if (!v) return null; const t = [...v._messageList.querySelectorAll('.chat-harness-notice .chat-system-text')].map((x) => x.textContent.trim()); return t.find((x) => x === ${JSON.stringify(NOTICE)}) || null; })()`, 25000);
    const notices = await evalJs(`(() => { const v = ${viewOf(sv)}; return v ? [...v._messageList.querySelectorAll('.chat-harness-notice .chat-system-text')].filter((x) => x.textContent.trim() === ${JSON.stringify(NOTICE)}).length : -1; })()`);
    const logWords = await evalJs(`(() => { const v = ${viewOf(sv)}; return !!v && [...v._messageList.querySelectorAll('.chat-msg')].some((e) => /agy-wrapper\\.log/.test(e.textContent)); })()`);
    check(`⑦ ${lang}: REAL — the vendor's NOT_FOUND ended the turn and agy exited 3 by itself: ONE notice, worded by the page from the wrapper's facts: 「${NOTICE}」 — no promise of a start, no «see agy-wrapper.log»`, got === NOTICE && notices === 1 && logWords === false, { got, notices, logWords });
    const bsid = await evalJs(`(() => { try { return ${viewOf(sv)}._getSessionIds().backendSessionId || null; } catch { return null; } })()`);
    let rec = null; for (let i = 0; i < 100 && !rec; i++) { rec = bsid ? recordOf(bsid) : null; if (!rec) await sleep(100); }
    check(`⑦ ${lang}: REAL — the hub kept its record on disk (exited-after-error, the vendor's words, count 1, not started)`, !!rec && rec.afterError && rec.afterError.count === 1 && !rec.afterError.startedAt && /NOT_FOUND/.test(rec.afterError.error), rec && rec.afterError);
    const ONCE = say(lang, 'once', { error: NF });
    const note = await waitVal(`(() => { const v = ${viewOf(sv)}; const n = v && v._resumeBar && v._resumeBar.querySelector('.chat-resume-note'); return n && n.textContent.startsWith(${JSON.stringify(ONCE)}) ? n.textContent : null; })()`, 25000);
    check(`⑦ ${lang}: REAL — the stopped row reached the page and the window's bar says its ONE sentence from the record: 「${ONCE}」`, typeof note === 'string' && note.startsWith(ONCE), note);
    await shotView(sv, `agy-after-error-${lang}.png`);
    // PLANT (said): the hub's facts after the one start and a second stop SEEN by its teardown — the row's count 2, ONE message waiting refused «stopped again»
    const AGAIN = say(lang, 'again'), WAIT = say(lang, 'waiting1');   // r7847 (f): the bar's sentence says the cause once; the waiting row only what waits — r7934 (4): one notice is ONE
    const planted = await evalJs(`(() => { const v = ${viewOf(sv)}; const r = (app.sidebar._allSessions || []).find((x) => x && x.backend === 'antigravity' && x.backendSessionId === ${JSON.stringify(bsid)} && x.status === 'stopped'); if (!v || !r) return null; r.afterError = { ...(r.afterError || {}), count: 2 }; r.waiting = { n: 1, code: 'stopped_again' }; v._refreshResumeNote(); const n = v._resumeBar.querySelector('.chat-resume-note'); const w = n.querySelector('.chat-resume-waiting'); return { head: n.firstChild ? n.firstChild.nodeValue : '', wait: w ? w.textContent : null }; })()`);
    check(`⑦ ${lang}: PLANT — the wake row, drawn by the page's own bar from the hub's facts: 「${AGAIN}」 and 「${WAIT}」`, !!planted && planted.head.startsWith(AGAIN) && planted.wait === WAIT, planted);
    await shotView(sv, `agy-stopped-again-${lang}.png`);
    // PLANT (said): the one start's line on a live conversation's composer — the hub's line shape handed to its own setResumedBy
    const sid2 = await createChat(st, { cwd: CWD, name: `agy-started-${lang}`, mode: 'chat', backend: 'antigravity', model: 'gemini-4-argon-high' });
    const line = sid2 ? await waitVal(`(() => { const v = ${viewOf(st)}; if (!v || !v._chatInput) return null; v._chatInput.setResumedBy({ key: ${JSON.stringify(K.started)}, params: { what: 'lane-a' }, at: Date.now(), afterError: true }); const el = v._container.querySelector('.chat-resumed-line'); return el && !el.hidden ? el.textContent : null; })()`, 15000) : null;
    const tail = say(lang, 'started', { what: 'lane-a', when: '\u0000' }).split('\u0000')[1];
    check(`⑦ ${lang}: PLANT — the one start's line, drawn by the composer's own renderer: «…${tail}»`, typeof line === 'string' && line.endsWith(tail) && line.length > tail.length, line);
    // the pictures' own find (zh: the line shared the box's row and crushed it): the line has a row of its own, the box keeps its width
    const geo = await evalJs(`(() => { const v = ${viewOf(st)}; const el = v && v._container.querySelector('.chat-resumed-line'); const ta = v && v._container.querySelector('textarea'); if (!el || !ta) return null; const a = el.parentElement.getBoundingClientRect(), l = el.getBoundingClientRect(), b = ta.getBoundingClientRect(); return { area: Math.round(a.width), line: Math.round(l.width), box: Math.round(b.width), above: l.bottom <= b.top + 1 }; })()`);
    check(`⑦ ${lang}: the one start's line takes a row of its own above the box — the box keeps its width (box ${geo && geo.box} of ${geo && geo.area} px)`, !!geo && geo.above === true && geo.box >= 0.5 * geo.area, geo);
    await shotView(st, `agy-started-once-${lang}.png`);
  };
  await afterErrorScene('en');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}` });
  await cdp('Page.reload', {});
  await waitApp();
  await sleep(800);
  await afterErrorScene('zh');
  // ⑧ B-882d's wider gap (lane bl-chat-c, 主开发 r9145 / r9147 (4) / (7)): A CONVERSATION WHOSE PROCESS ENDED BY ITSELF — zh (the page is zh now),
  // then en (a reload into the other language). REAL: the fake agy's `crash` (it exits 1 by itself: no result, nothing printed) behind the real
  // wrapper, whose last record carries the pair ⇒ the hub's teardown keeps «exited-by-itself» (exit code 1, when) and its 'exited' frame says it:
  // the live window's line, the record on disk, the stopped row reaching the page by the list's own road, the window's bar from it. PLANTS, said:
  // the other three sentences — a signal by its name, exit 0's own form, «not known» — the row's record (the hub's facts of those ends) handed
  // to the bar's own renderer: no stand-in here dies by a signal or exits 0 mid-turn
  console.log('⑧ B-882d\'s wider gap: ended BY ITSELF — the live window, the record, the row and the bar (REAL: exit 1); the other three sentences (PLANTS); desktop and 390 px');
  const KB = { code: 'Ended by itself at {time}: exit code {code}.', signal: 'Ended by itself at {time}: it was killed by {signal}.', zero: 'Its program exited at {time} with exit code 0.', none: 'Ended by itself at {time}; how is not known (its wrapper left no record).' };
  // the time is the page's own (its zone, its language): each sentence is judged around it — what comes before it and what after
  const ends = (lang, k, p = {}) => { const parts = fill(lang === 'zh' ? (ZH[KB[k]] || `«no zh row for ${KB[k]}»`) : KB[k], { ...p, time: '\u0000' }).split('\u0000'); return { head: parts[0], tail: parts[1] || '' }; };
  const hasEnd = (txt, e) => typeof txt === 'string' && txt.startsWith(e.head) && txt.indexOf(e.tail) > e.head.length;
  const recordBy = (bsid) => { for (const f of findStopped(path.join(wt, 'data'))) { try { const m = JSON.parse(fs.readFileSync(f, 'utf8')); if (m.backendSessionId === bsid && m.stopReason === 'exited-by-itself') return m; } catch { } } return null; };
  const at390 = async (sidVar, name) => {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(600);
    const fit = await evalJs(`(() => { const v = ${viewOf(sidVar)}; const n = v && v._resumeBar && v._resumeBar.querySelector('.chat-resume-note'); const b = n ? n.getBoundingClientRect() : null; return { right: b ? Math.round(b.right) : null, docW: document.documentElement.scrollWidth }; })()`);
    await shotView(sidVar, name);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    return fit;
  };
  const byItselfScene = async (lang) => {
    const sv = `__bi_${lang}`;
    const sid = await createChat(sv, { cwd: CWD, name: `agy-by-itself-${lang}`, mode: 'chat', backend: 'antigravity', model: 'gemini-4-argon-high' });
    check(`⑧ ${lang}: an Antigravity chat (the fake agy behind the real agy-wrapper)`, !!sid);
    if (!sid) return;
    const known = await waitFor(`(() => { const v = ${viewOf(sv)}; const s = v && v.winInfo && v.winInfo._openSpec; return !!(s && s.backendSessionId); })()`, 20000);
    check(`⑧ ${lang}: premise — the window knows its conversation's id before the turn (the bar finds its row by it)`, known === true);
    liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text: 'crash please' }));
    const E1 = ends(lang, 'code', { code: '1' });
    const live = await waitVal(`(() => { const v = ${viewOf(sv)}; if (!v) return null; const t = [...v._messageList.querySelectorAll('.chat-msg-system .chat-system')].map((x) => x.textContent.trim()); return t.find((x) => x.startsWith(${JSON.stringify(E1.head)}) && x.includes(${JSON.stringify(E1.tail)})) || null; })()`, 25000);
    const BARE = lang === 'zh' ? (ZH['Session ended.'] || 'Session ended.') : 'Session ended.';
    const bare = await evalJs(`(() => { const v = ${viewOf(sv)}; return !!v && [...v._messageList.querySelectorAll('.chat-msg-system .chat-system')].some((x) => x.textContent.trim() === ${JSON.stringify(BARE)}); })()`);
    check(`⑧ ${lang}: REAL — agy ended BY ITSELF (exit 1): the LIVE window says how and when in place of a bare «${BARE}»: 「${live}」`, hasEnd(live, E1) && bare === false, { live, bare });
    const bsid = await evalJs(`(() => { try { return ${viewOf(sv)}._getSessionIds().backendSessionId || null; } catch { return null; } })()`);
    let rec = null; for (let i = 0; i < 100 && !rec; i++) { rec = bsid ? recordBy(bsid) : null; if (!rec) await sleep(100); }
    check(`⑧ ${lang}: REAL — the hub kept its record on disk (exited-by-itself, exit code 1, when): the wrapper's pair, read by the teardown`, !!rec && !!rec.byItself && rec.byItself.code === 1 && Number(rec.byItself.at) > 0, rec && rec.byItself);
    const note = await waitVal(`(() => { const v = ${viewOf(sv)}; const n = v && v._resumeBar && v._resumeBar.querySelector('.chat-resume-note'); return n && n.textContent.startsWith(${JSON.stringify(E1.head)}) && n.textContent.includes(${JSON.stringify(E1.tail)}) ? n.textContent : null; })()`, 25000);
    check(`⑧ ${lang}: REAL — the stopped row reached the page by the list's own road and the window's bar says the row's sentence: 「${note}」`, hasEnd(note, E1), note);
    await shotView(sv, `by-itself-exit1-${lang}.png`);
    const f1 = await at390(sv, `by-itself-exit1-${lang}-390.png`);
    check(`⑧ ${lang}: at 390 px the bar's sentence stays inside the page (right ${f1 && f1.right}, page ${f1 && f1.docW})`, !!f1 && f1.docW <= 390 && (f1.right === null || f1.right <= 390), f1);
    for (const [k, b, p] of [['signal', { signal: 'SIGKILL' }, { signal: 'SIGKILL' }], ['zero', { code: 0 }, {}], ['none', { notKnown: 'unfinalized' }, {}]]) {
      const E = ends(lang, k, p);
      const got = await evalJs(`(() => { const v = ${viewOf(sv)}; const r = (app.sidebar._allSessions || []).find((x) => x && x.backend === 'antigravity' && x.backendSessionId === ${JSON.stringify(bsid)} && x.status === 'stopped'); if (!v || !r) return null; r.byItself = { by: 'itself', at: (r.byItself && r.byItself.at) || Date.now(), ...${JSON.stringify(b)} }; v._refreshResumeNote(); const n = v._resumeBar.querySelector('.chat-resume-note'); return n ? n.textContent : null; })()`);
      check(`⑧ ${lang}: PLANT — the bar from the row's record (${k}): 「${got}」`, hasEnd(got, E), got);
      await shotView(sv, `by-itself-${k}-${lang}.png`);
      const f = await at390(sv, `by-itself-${k}-${lang}-390.png`);
      check(`⑧ ${lang}: …at 390 px (${k}) it stays inside the page (right ${f && f.right}, page ${f && f.docW})`, !!f && f.docW <= 390 && (f.right === null || f.right <= 390), f);
    }
  };
  await byItselfScene('zh');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'en'); } catch {}` });
  await cdp('Page.reload', {});
  await waitApp();
  await sleep(800);
  // the reload restores the earlier scenes' stopped windows: the Resume-all offer may open over the page (the after-error rows are in it;
  // an end BY ITSELF is not, 主开发 r9147) — declined, as a person would, so the pictures show the window (none ⇒ nothing pressed)
  for (let i = 0; i < 30; i++) {
    const seen = await evalJs(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => /Resume interrupted sessions/.test(x.textContent)); if (!d) return false; const b = [...d.querySelectorAll('button')].find((x) => !/Resume all/.test(x.textContent)); if (b) b.click(); return true; })()`);
    if (seen) { await sleep(300); break; }
    await sleep(100);
  }
  await byItselfScene('en');
  // ⑨ THE WINDOW'S SETTING FROM THE CHAT (row B-8a5c, the owner 2026-12-22: «加入配置选项，放在设置里，然后可以从chatview的上下文菜单点进去调»): en
  // (the page is en), then zh (a reload). REAL presses on a claude chat: the context chip opens its panel, whose last row is the setting with
  // its value; a press on that row opens Settings ON claude.autocompact, marked, its seven choices in the order of size; the Antigravity chat's
  // panel has no such row. Its pictures: the kit's shots folder ⇒ agy-status-bar-chrome/compact-{panel,setting}-{en,zh}.png
  const compactScene = async (lang) => {
    const W = (k, p) => fill(lang === 'zh' ? (ZH[k] || `«no zh row for ${k}»`) : k, p), KEY = 'claude.autocompact', sv = `__cw_${lang}`;
    await evalJs(`app.settings.set(${JSON.stringify(KEY)}, '400k'); true`);
    const sid = await createChat(sv, { cwd: CWD, name: `claude-window-${lang}`, mode: 'chat', backend: 'claude' });
    check(`⑨ ${lang}: a claude chat whose turn played`, !!sid && verdictOf(await turn(sid, sv, 'hello', /Claude answered/)));
    const doorAt = (v) => evalJs(`(() => { const v = ${viewOf(v)}; for (const [id, w] of app.wm.windows) if (w.element && v && w.element.contains(v._messageList)) { app.wm.focusWindow(id); break; } document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); const c = v && v._statusBar.element.querySelector('.chat-status-ctx'); if (!c) return null; const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y); return { x, y, hit: !!at && c.contains(at) }; })()`);
    // the panel as it is DRAWN: its rows, the setting's row (the last), its two words on one line, and whether a press at its middle meets it
    const panel = () => evalJs(`(() => { const d = document.querySelector('.chat-status-dropdown'); if (!d) return null; const kids = [...d.children], row = d.querySelector('.chat-status-ctx-setting'); if (!row) return { rows: kids.length, row: null };
      const r = row.getBoundingClientRect(), D = d.getBoundingClientRect(), [a, b] = [...row.children].map((x) => x.getBoundingClientRect()), x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y);
      return { rows: kids.length, last: kids[kids.length - 1] === row, words: [...row.children].map((x) => x.textContent), apart: a.right <= b.left, inside: r.left >= D.left && r.right <= D.right + 0.5 && r.height >= 16, x, y, hit: !!at && row.contains(at) }; })()`);
    await waitFor(`(() => { const v = ${viewOf(sv)}; return !!v && !!v._statusBar.element.querySelector('[data-chip="ctx"]'); })()`, 15000);
    await sleep(400);
    const c1 = await doorAt(sv);
    if (c1) await press(c1.x, c1.y);
    const p1 = await panel(), want = [W('Auto-compact window size'), W('Setting: {value}', { value: '400k' }) + ' ›'];
    check(`⑨ ${lang}: a real press on the context chip opens its panel; the last row is the setting with its value: ${want.join(' · ')} — drawn on one line, inside the panel`,
      !!c1 && c1.hit === true && !!p1 && p1.rows > 1 && p1.last === true && JSON.stringify(p1.words) === JSON.stringify(want) && p1.apart === true && p1.inside === true && p1.hit === true, { c1, p1 });
    await shotView(sv, `compact-panel-${lang}.png`);
    if (p1 && p1.hit) await press(p1.x, p1.y);
    const setting = () => evalJs(`(() => { const row = [...document.querySelectorAll('.settings-row')].find((r) => r.dataset.path === ${JSON.stringify(KEY)}); if (!row) return null; const sel = row.querySelector('select'), r = row.getBoundingClientRect(), at = document.elementFromPoint(r.left + 12, r.top + 12);
      return { marked: row.classList.contains('settings-row-focus'), hit: !!at && row.contains(at), value: sel && sel.value, opts: sel ? [...sel.options].map((o) => o.textContent) : null, text: row.textContent, panelGone: !document.querySelector('.chat-status-dropdown') }; })()`);
    await waitFor(`!!document.querySelector('.settings-row.settings-row-focus')`, 5000);
    const s1 = await setting(), OPTS = ['CLI default', 'Auto', '100k', '200k', '400k', '500k', '1M'];
    check(`⑨ ${lang}: a real press on that row closes the panel and opens Settings on it — marked, on the screen, 400k picked, its sizes in order`,
      !!s1 && s1.marked === true && s1.hit === true && s1.panelGone === true && s1.value === '400k' && JSON.stringify(s1.opts.slice(0, OPTS.length)) === JSON.stringify(OPTS.map((o) => (lang === 'zh' ? ZH[o] || o : o))), s1);
    // the row whole for a reader: its fold opened, the mark gone, the row in the middle — the picture takes the row, not the window
    const box = await evalJs(`(() => { const row = [...document.querySelectorAll('.settings-row')].find((r) => r.dataset.path === ${JSON.stringify(KEY)}); if (!row) return null; row.classList.remove('settings-row-focus'); for (const d of row.querySelectorAll('details')) d.open = true; row.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = row.getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: r.width + 16, height: r.height + 16, folds: row.querySelectorAll('details').length }; })()`);
    const s2 = await setting();
    check(`⑨ ${lang}: the row says what the program does by itself, what 1M costs and when a change counts, and names no flag`, !!s2 && !!box && box.folds === 1 && [/2\.1\.334/, /400K/, /367K/, /1M/].every((re) => re.test(s2.text)) && s2.text.includes(W("How long a Claude Code conversation gets before it is compacted: a summary takes the place of what came before. A smaller size compacts sooner, and each request costs less. It counts at a conversation's next start or Restart.")) && !/--autocompact/.test(s2.text), s2 && s2.text);
    if (SHOTS && box) { await sleep(300); const { folds, ...clip } = box; const s = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...clip, height: Math.min(clip.height, 900 - clip.y), scale: 1 } }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `compact-setting-${lang}.png`), Buffer.from(s.data, 'base64')); }
    await evalJs(`for (const [id, w] of [...app.wm.windows]) if (w.type === 'settings') app.wm.closeWindow(id); app.settings.reset(${JSON.stringify(KEY)}); true`);
    const ag = await createChat(`__ca_${lang}`, { cwd: CWD, name: `agy-window-${lang}`, mode: 'chat', backend: 'antigravity', model: 'gemini-4-argon-high' });
    await waitFor(`(() => { const v = ${viewOf(`__ca_${lang}`)}; return !!v && !!v._statusBar.element.querySelector('.chat-status-ctx'); })()`, 15000);
    await sleep(400);
    const c2 = ag ? await doorAt(`__ca_${lang}`) : null;
    if (c2) await press(c2.x, c2.y);
    const p2 = await panel();
    check(`⑨ ${lang}: an Antigravity chat's panel opens and has no such row (its table names none)`, !!c2 && c2.hit === true && !!p2 && p2.rows >= 1 && p2.row === null, { c2, p2 });
    await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); true`);
  };
  console.log('⑨ B-8a5c: the auto-compact window\'s setting from the context chip\'s panel — the row, the press, Settings on it (REAL), en then zh');
  await compactScene('en');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}` });
  await cdp('Page.reload', {});
  await waitApp();
  await sleep(800);
  for (let i = 0; i < 30; i++) {   // the Resume-all offer declined, as after ⑧ (its zh words; none ⇒ nothing pressed)
    const seen = await evalJs(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.textContent.includes(${JSON.stringify(ZH['Resume interrupted sessions?'])})); if (!d) return false; const b = [...d.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(ZH.Cancel)}); if (b) b.click(); return true; })()`);
    if (seen) { await sleep(300); break; }
    await sleep(100);
  }
  await compactScene('zh');
  check('no page error on the way', pageErrors.length === 0, pageErrors);
} catch (e) {
  failed++; console.error('✗ threw: ' + (e && e.stack || e));
} finally {
  try { liveWs?.close(); } catch {}
}
console.log(failed ? `\n${failed} FAILED (${passed} passed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
