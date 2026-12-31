#!/usr/bin/env node
// test-dialog-yield-chrome — A DIALOG WITH FIELDS NEVER BLOCKS THE CHAT (lane dialog-yield; the owner, 2026-10-26, on his hub:
// «尽可能减少 blocking popup 的使用；带填空的对话框不阻塞聊天；打开别的窗口要让位»). Headless Chrome over a COPY of this tree (src, public,
// server.js; the bundle built by esbuild) in the hosted runner's shape — DejaVu Sans through a scratch fontconfig, the page's CPU
// throttled ×4 (VS_CPU_THROTTLE), a returning user (ONBOARDED_SOURCE) — with a stub `claude` behind the real chat-wrapper keeping
// one chat conversation live. Every press is the realClicker's (measured and pressed as ONE act: the element under the pointer AT
// PRESS TIME, never a synthetic .click()); keys are CDP key events, text is Input.insertText at the focused element.
//   ① Plugins → Install plugin… opens a FORM: a press on the chat behind it brings the chat in front and its composer takes the
//     typed text; the form stays open, behind the chat
//   ② the form back from its taskbar tile holds what was typed into it; a second window (the file explorer) opened over it puts
//     it behind; no .dialog-overlay anywhere while only forms are open
//   ③ the form's 建立… (Set up…) opens Integrations IN FRONT of it, and the Plugin Git credential row's field there takes typed
//     text; the form back from the taskbar still holds its own
//   ④ Escape with the focus in the chat leaves the form open; Escape with the focus inside the form closes it (window + tile gone)
//   ⑤ a form the SYSTEM opened (its caller's `opener: 'system'` — a broadcast, a poll, a wake) opens BEHIND the focused window:
//     the chat stays the active window and keeps the caret, also after the form's own later update (a row drawn, a script's focus)
//   ⑥ CONTROL — a DECISION still blocks: a delete confirm (showConfirmDialog) is a .dialog-overlay, the composer is not under the
//     pointer, a press on its backdrop closes it (answers no)
//   ⑦ the buttons (R3): the install form's action row — Cancel left, the primary right (mounts-btn-primary, the accent fill), the
//     same height as a confirm's footer buttons, radius --radius-sm; the git-only rows hidden for a folder source; the Credential
//     row reads like every other field (its name above, in the labels' size) and its 建立… stands at its select's height
//   ⑩ at a smaller desktop viewport (900 × 620) a press on the form's foot lands, and a scrollIntoView on its foot never scrolls
//     the form's window (its content clips — a dialog shifted above the screen was test-exit-access-ui's 860 px red)
//   ⑨ a form open on the desktop becomes its sheet when the page crosses into the phone tier (a fold, a narrowed browser) —
//     the same element, what was typed kept; its ✕ / remove closes it
//   ⑧ CONTROL — the phone tier (390 × 844, touch): Install plugin… is still the sheet (a .dialog-overlay, no form window)
//   ㊴ (2.369.398) the Plugins MODAL's close ends its broadcast listener at once: opened and closed by its ✕ in ONE task (no
//      socket frame between), the raw handler count is back (2.369.397 left it +1 until the next frame)
// ROUND 2 (acceptance r1): ⑪ typing in the chat, then a form opened with no press since — behind, «hello world» whole; ⑫ ONE
// Escape door — Report a problem's typed note asked about, never lost; ⑬ the OAT sign-in running + Escape — «Cancel the
// sign-in?» over the LIVE dialog, No keeps it; ⑭ the self-update progress (Escape left off) stays; ⑮ the same form opened again
// is RAISED — one window, «AAA» kept, one broadcast handler, its guard still asks; ⑯ a form opened while a danger confirm is up
// waits UNDER it (Delete pressable), the confirm answered — a window, the chat alive; ⑰ a form opened FROM the confirm is its
// sheet and re-hosts as its window when the confirm closes; ⑱ role="dialog" named by its title, no aria-modal; ⑳ 900 × 480 —
// the whole window inside the workspace, the body scrolls, the foot reachable; ⑨ back at 1280 the sheet is its window again;
// ⑲ the welcome never counts a form.
// ROUND 3 (acceptance r2 of c3ed5f0a): ㉑ Rotate… twice ⇒ the new token; a code re-minted ⇒ shown · ㉒ the switcher pA then pB ⇒
// pB in front, pB again raised, one handler · ㉓ the Agents manager twice ⇒ its refresh hook live · ㉔ a dirty form's door asks,
// Discard ⇒ the asked form opens, Keep editing ⇒ never (said); the real Connect storage + Add remote machine side by side · ㉕ a
// running Set up is never closed by a neighbour · ㉖ a select that applied is no draft · ㉗ Publish page's failed re-read says
// so · ㉘ Browse… over a 2.5 s listing ⇒ its sheet on top, again ⇒ raised · ㉙ a system form 1403 ms after a press in New Session
// ⇒ behind · ㉚ typing, then a system form ⇒ behind, «abcdef» · ㉛ an iframe and a scroller re-hosted ⇒ loaded once, still at 150 ·
// ㉜ the keyboard up ⇒ Save above it · ㉝ Reach & policy re-opened ⇒ handlers +0. On c3ed5f0a ㉑–㉝ are RED.
// ㉝ b–h (主开发 r18451): what the person set in Reach & policy stands over a push — whom, the level, a refused policy; the release's as the red copy.
// Round 4 (acceptance r3): ㉞ Set up box2 asked again beside a running box1 ⇒ box2's RAISED (two set-ups, handlers +0) · ㉟ a
// QUEUED «Models — B» (the real dialog) ⇒ Discard ⇒ drawn, its caller answered · ㊱ two mount forms' «mount point» fields (one
// field id) ⇒ two pickers, the second's pick in its own field · ㊲ Remove gimp then Remove inkscape ⇒ the inkscape plan · ㊳ New Session (the static sheet) on the phone with
// the keyboard up ⇒ its header at the top. On 981f70d6 ㉞–㊳ are RED.
// Round 5 (acceptance r4): ㊴ the design window's bottom sheets (Comment · Artboards) on the phone with the keyboard up ⇒ on the
// keyboard, the header on screen · ㊵ two searches («foo», «bar»; two agent cards) ⇒ two forms, «foo» again raised · ㊶ a second
// .deb, a second folder shared onto a one-machine hub, a second helper request ⇒ the second subject's own form · ㊷ Task Detail
// repainted (a tasks-updated broadcast) under row A's open picker ⇒ Browse… raises THE picker, its pick lands in row A; row B
// removed under its picker ⇒ the picker closes, said · ㊸ the open form ended by its caller's overlay.remove() while another
// subject waits ⇒ that one OPENS · ㊹ a person's ask while the open form is dirty BEHIND the chat ⇒ it is raised, its question
// seen · ㊺ a script focus moving WITHIN a form standing behind ⇒ one focusin (the guard bounded). On 37c1b566 ㊴–㊺ are RED.
// Round 6 (acceptance r5): ㊻ the doc editor's Link asked on «design notes», then (its form open) on «tracker» ⇒ two forms, the
// second edits tracker · ㊼ the design sheets with the overlay's backdrop-filter gone ⇒ still on the keyboard (their containing
// block declared) · ㊽ «+ Add a path…» after an add ⇒ the empty-box hint; a kept row painted as the world is now. On 0ae9fbcb ㊻–㊽ are RED.
// Round 7 (acceptance r6): ㊾ «+ Add a path…» across a repaint from another client ⇒ the EMPTY box the person clicked into keeps its
// list open (the same element) — and, its list closed by Escape, its caret; a box emptied after an add that did not apply stays
// empty, no «Not applied» line. On f2c3b9c2 ㊾ is RED.
// Round 8 (B-292f, the r7 acceptance's minors): ㊿ a Task Detail ROW box the person emptied (its list open) across another client's
// edit ⇒ the same element, empty, its list open, the next keys alone in it; a row whose words did not apply, its box emptied and
// left ⇒ its line no longer names the deleted words; Tab out of the Description while a broadcast's repaint waits ⇒ the focus in
// «+ Add a path…». On the .407 release ㊿ is RED (the acceptance's probes rowtrap-probe R1 / tab-trap-probe T1 + T3).
// On 6428c67e (the base — run the file on a `git archive` copy) ①–⑤ and ⑦ are RED; ⑥ and ⑧ hold on both. On da9545e8 (round 1)
// the round-2 legs are RED (⑪–⑳, ⑨'s way back, ⑤'s system opener).
// PNGs: DIALOG_YIELD_PNG_DIR (default: the scratch root) <prefix>-<leg>.png, prefix = DIALOG_YIELD_SHOT_PREFIX (default 'run').
// Requires google-chrome (SKIP without). Run: node scripts/test-dialog-yield-chrome.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, realClicker, fontLegs, runnerFontEnv, boxSans, relayBroadcastJs, CHROME_QUIET, anchored } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): the starts' own temp folder
// B-1279 third slice (主开发 r11039, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-dialog-yield-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;

const VNC_ENV = await vncEnv();
const ROOT = scratch('dialog-yield');
const SHOTS = process.env.DIALOG_YIELD_PNG_DIR || ROOT;
const PREFIX = process.env.DIALOG_YIELD_SHOT_PREFIX || 'run';
const THROTTLE = Number(process.env.VS_CPU_THROTTLE) || 4; // the hosted runner's 2 vCPU, on this box
const BIN = path.join(ROOT, 'bin'), CWD = path.join(ROOT, 'project'), FONTS = path.join(ROOT, 'fonts');
for (const d of [BIN, CWD, SHOTS, FONTS]) fs.mkdirSync(d, { recursive: true });
const chromeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'dialog-yield-h-')), chromeRun = fs.mkdtempSync(path.join(os.tmpdir(), 'dialog-yield-run-'));
fs.chmodSync(chromeRun, 0o700);
const homes = [];
let chrome = null;
const servers = [];
const cleanup = () => {
  try { chrome && chrome.kill('SIGKILL'); } catch { }
  for (const s of servers) { try { s.kill('SIGKILL'); } catch { } }
  for (const r of [ROOT, chromeHome, chromeRun, ...homes]) { try { endRootedProcesses(r); } catch { } }
  for (const d of [ROOT, chromeHome, chromeRun, ...homes]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
const PENDS = new Map();
armWatchdog({ capMs: 420e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });

// ── THE STUB CLI: init, then one short reply per user message ──
const SID = crypto.randomUUID();
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const a = process.argv.slice(2), at = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
if (a.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
if (a.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
if (!a.includes('--output-format')) { setInterval(() => {}, 1e6); return; }
const SID = at('--session-id') || at('--resume') || ${J(SID)};
const out = (o) => process.stdout.write(JSON.stringify({ ...o, session_id: SID }) + '\\n');
setTimeout(() => out({ type: 'system', subtype: 'init', cwd: process.cwd(), model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [], permissionMode: 'default', claude_code_version: '2.1.308' }), 300);
let buf = '', n = 0;
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let m = null; try { m = JSON.parse(line); } catch { }
    if (!m || m.type !== 'user') continue;
    const k = ++n;
    setTimeout(() => {
      out({ type: 'assistant', message: { id: 'msg_dy' + k, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'noted' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } });
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 50, num_turns: 1, result: 'noted', total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } });
    }, 150);
  }
});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── THE TREE: a plain copy of this checkout (no git), its bundle built; a probe bundle exposes the real showConfirmDialog ──
const wt = path.join(ROOT, 'tree');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
execSync('npx esbuild src/doc-editor-entry.js --bundle --outfile=public/doc-editor.js --format=esm --platform=browser --target=es2020', { cwd: wt, stdio: 'ignore' });   // r6: the Link form lives in the doc editor's lazy bundle — the tree's own, never a stale build
{ // r18451: the Reach & policy dialog of the release, as a copy beside the tree's own: every part made anew at each broadcast, the grant's row with them
  const RED = [
    ['const add = addRow();', 'let add = addRow();'],
    ['  function draw() {\n', '  function draw() {\n    { const made = addRow(); add.replaceWith(made); add = made; }\n'],
    ['    if (was && was.says === now) return;\n', ''],
    ["if (!p || (p.kind !== 'everyone' && !rosterFromApp(app).some((x) => x.key === k)))", 'if (!p)'],
    ["showToast(t('{name} is not in the list any more: nothing was granted. Pick again.', { name: who.nameOf(k) }), { type: 'error' }); who.setSelected([]);", "showToast(t('Pick an agent or a group.'), { type: 'error' });"],
    ['if (who.selected()[0] === k) who.setSelected([]);', 'who.setSelected([]);'],
    ["if (r) showToast(t('Policy saved')); else draw();", "if (r) showToast(t('Policy saved'));"],
    [' && live() && n > landed)', ' && live())'],
    ["own = (((now && now.conversation && now.conversation.reach) || {}).entries || []).find((x) => x.origin === 'user' && !(x.scope && x.scope.kind === 'adapter') && x.principal.kind === 'group' && x.principal.id === g.principal.id);", 'own = g;'],
    ["part('reach', teams.node, ", "part('reach', add, "],
  ];
  let old = fs.readFileSync(path.join(wt, 'src/lib/channel-reach-editor.js'), 'utf8');
  for (const [from, to] of RED) old = anchored(old, from, to, 'the release\'s Reach & policy');
  fs.writeFileSync(path.join(wt, 'src/lib/channel-reach-release.js'), old);
}
// r18451, the four editors after it: each file of the release as a copy beside the tree's own — a push or a late answer draws over what is typed
for (const [file, copy, RED] of [
  ['jobs-panel.js', 'jobs-panel-release.js', [
    ["import { registerWindowType } from './window-types.js';\n", 'const registerWindowType = () => {};\n'],   // the tree's own file has named the two window types: a second one of a name is refused, and the whole probe with it
    ["  for (const j of jobs || []) if (ANSWERS.has(j.id) && ANSWERS.get(j.id).cleared !== clearOf(j)) ANSWERS.delete(j.id);   // cleared since\n", "  { root.textContent = ''; make(root, null); return; }\n"],
    ['  ANSWERS.set(jobId, { version, set, before, of, cleared });\n', ''],
    ["  memIn.oninput = () => { if (memIn.value === memoryFieldValue(job)) BOUNDS.delete(job.id); else BOUNDS.set(job.id, memIn.value); };   // typed back to what is stored: nothing of the person's is left in it\n", ''],
    ['stays = !!is && is === shown;', 'stays = false;'],
    ['const no = noAnswer(r2); if (no) { showToast(no,', 'const no = r2?.error; if (no) { showToast(no,'],
  ]],
  // r18646: the tree's own panel with the faults its last reading found planted back (㉝ m)
  ['jobs-panel.js', 'jobs-panel-before.js', [
    ["import { registerWindowType } from './window-types.js';\n", 'const registerWindowType = () => {};\n'],
    ['set = same ? was.set : {};', 'set = was ? was.set : {};'],   // a newer question takes over what was typed for the one before
    ['if (ANSWERS.has(j.id) && ANSWERS.get(j.id).cleared !== clearOf(j))', 'if (ANSWERS.has(j.id) && (j.head || ANSWERS.get(j.id).cleared !== clearOf(j)))'],   // an ended task, folded away, «waits for no answer»
    [": root.querySelector('.jobs-detail .voice-btn.recording, .jobs-detail .voice-btn.waiting')", ': null'],   // only the caret holds a card
    ["            if (!btn.isConnected) return;   // the next question is drawn in its place already\n", ''],
    ["        if (inp.value) markTyped(inp);   // the person's own words, carried into the rebuilt box: they still hold a stale page's reload\n", ''],
    ['bound(r2); if (memIn.isConnected && memIn.value !== typed) memIn.oninput(); else ', ''],   // Set compares with the bound the card was drawn from
    ['  card._told?.(jobs.find((j) => j.id === id));\n', ''],
  ]],
  ['manage-agents.js', 'manage-agents-release.js', [
    ['const stays = adv.form && adv.form.parentNode === body ? adv.form : null;', 'const stays = null;'],
    ["      if (tab === 'instructions' && adv.form) { adv.follow(); if (!stays) body.appendChild(adv.form); }\n      else if (tab === 'instructions') {", "      if (tab === 'instructions') {"],
    ["        if (stale() || surface.signal.aborted) return;\n      }\n", '      }\n'],   // a newer pass (another tab, a push) has drawn while this one waited for its look: without the line it draws the accounts under the instructions
    ["adv.save = async () => { const got = await save.onclick(); return got.every((a) => a === 'landed' || a === null) || (got.includes('failed') && t('the server did not answer')); };", 'adv.save = () => { save.onclick(); return true; };'],
    ['soon = () => queueMicrotask(adv.follow)', 'soon = () => {}'],
  ]],
  ['desktop-app-launcher.js', 'desktop-app-launcher-release.js', [
    ['if (!labelIn.value) labelIn.value =', 'labelIn.value ='],
    ['if (!i.value) i.value = pre', 'i.value = pre'],
    ['addVariant(v, first);', 'addVariant(v);'],
  ]],
  ['browser-new-profile.js', 'browser-new-profile-release.js', [
    ['again = st.cloneFor === h && st.cloneSources;', 'again = null;'],
    ['    if (!picks || st.closed) return;\n', '    return;\n'],
    ["import { layRows } from './person-input.js';", 'const layRows = (list, order) => list.replaceChildren(...order);'],
    ['before = whoBefore ? whoBefore.selected : null;', 'before = null;'],
    ["const gone = whoMode() === 'only' ? sel.filter((k) => !canPick(k)) : [];", 'const gone = [];'],
  ]],
]) {
  let old = fs.readFileSync(path.join(wt, 'src/lib', file), 'utf8');
  for (const [from, to] of RED) old = anchored(old, from, to, `the release's ${file}`);
  fs.writeFileSync(path.join(wt, 'src/lib', copy), old);
}
execSync('npx esbuild --bundle --format=iife --global-name=__dyProbe --platform=browser --target=es2020 --outfile=public/dy-probe.js', { cwd: wt, stdio: ['pipe', 'ignore', 'ignore'], input: "export { showConfirmDialog } from './src/lib/utils.js'; export { showTokenOnce, showPairCodeOnce } from './src/lib/channel-webhook.js'; export { showReachDialog } from './src/lib/channel-reach-editor.js'; export { showReachDialog as showReachRelease } from './src/lib/channel-reach-release.js'; export { openJobsWindow, openInteractWindow } from './src/lib/jobs-panel.js'; export { openJobsWindow as openJobsRelease, openInteractWindow as openInteractRelease } from './src/lib/jobs-panel-release.js'; export { openJobsWindow as openJobsBefore, openInteractWindow as openInteractBefore } from './src/lib/jobs-panel-before.js'; export { wasTyped } from './src/lib/stale-watch.js'; export { installManageAgents } from './src/lib/manage-agents.js'; export { installManageAgents as installManageAgentsRelease } from './src/lib/manage-agents-release.js'; export { showAdoptDialog } from './src/lib/desktop-app-launcher.js'; export { showAdoptDialog as showAdoptRelease } from './src/lib/desktop-app-launcher-release.js'; export { openNewProfileDialog } from './src/lib/browser-new-profile.js'; export { openNewProfileDialog as openNewProfileRelease } from './src/lib/browser-new-profile-release.js'; export { openAccountModelsDialog } from './src/lib/account-models.js'; export { pathField } from './src/lib/path-field.js'; export { showInstallDialog } from './src/lib/desktop-app-launcher.js'; export { openAgentHelp } from './src/lib/app-install-dialog.js';" }); // (r3: the real webhook token / code dialogs and Reach & policy — sheets of the probe's own shell; r4: the real Models dialog, path field and install form; r5: the helper form)

const port = await freePort();
const home = scratchHome('dialog-yield-home', fs); homes.push(home);
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, stdio: 'ignore',
  env: { ...driverEnv({ ...process.env, ...VNC_ENV, PORT: String(port), HOME: home, PATH: `${BIN}:${path.join(wt, 'data/bin')}:${process.env.PATH}`, CLAUDE_CMD: path.join(BIN, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }), TMPDIR: SCRUB_TMP } });
servers.push(srv);
const origin = `http://127.0.0.1:${port}`;
let up = false;
for (let i = 0; i < 160 && !up; i++) { try { await fetch(`${origin}/api/home`); up = true; } catch { await sleep(250); } }
check('the tree\'s server answers', verdictOf(up));

// ── chrome: the runner's face (DejaVu Sans through a scratch fontconfig) where this box has it ──
const font = fontLegs().includes('dejavu') ? 'dejavu' : 'box';
const fontEnv = font === 'dejavu' ? runnerFontEnv(FONTS) : {};
console.log(`  (font: ${font === 'dejavu' ? 'DejaVu Sans — the hosted runner\'s, a scratch fontconfig' : `this box's own (${boxSans() || '?'})`}; the page's CPU throttled ×${THROTTLE})`);
const CDP_PORT = await freePort();
chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars',
  '--password-store=basic', '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ stdio: 'ignore', env: { ...driverEnv({ ...process.env, ...fontEnv }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun, DISPLAY: '' } });
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
if (!target) { console.log('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  sock.send(J({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return !!(await evalJs(expr)); } catch { return false; } };
const realClick = realClicker({ evalJs, cdp });
const shot = async (name) => { try { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${PREFIX}-${name}.png`), Buffer.from(data, 'base64')); } catch { } };
const key = async (k, code, vk) => {
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await sleep(250);
};
const ESC = () => key('Escape', 'Escape', 27);
const typeText = async (text) => { await cdp('Input.insertText', { text }); await sleep(200); };
/** one leg: a throw is a NAMED ✗ with where it threw, and the walk goes on */
const ONLY = String(process.env.DY_ONLY || '').split(',').filter(Boolean);   // (a debugging walk of named legs: DY_ONLY=㉗,㉘)
const step = async (name, fn) => { if (ONLY.length && !ONLY.includes(name)) return; try { await fn(); } catch (e) { check(`${name}: the leg ran to its end`, false, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
// THE SETTLED HANDLER COUNT (hub-sync-holds seam, the .397 train — ㉞ went red on the train with h2 = h1 − 1): a panel's
// broadcast listener may end LAZILY, at the next socket message after its body left the page (src/lib/plugins-ui.js, rank 13:
// «the listener ends with the panel»), so a bare app.ws.globalHandlers.length is decided by whichever message lands in the
// leg's window. Before EVERY reading, ONE synthetic message of a type no handler knows is handed to every global handler over
// a copy, as src/lib/ws.js dispatches: each listener already due to leave leaves, a live one (its body on the page) stays.
// Deterministic — no sleep, no retry. Every reading and every wait on the count goes through it (21 in this suite).
const SETTLED_FN = `() => { const m = { type: 'vs-test-settle' }; ${relayBroadcastJs(`m`, "app.ws.globalHandlers")} return app.ws.globalHandlers.length; }`;
const HANDLERS = `(${SETTLED_FN})()`;

await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'en'); } catch {}" });

// ── page-side probes (installed after every load) ──
const PROBES = `window.__dy = {
  R: (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; },
  winOf: (id) => { const el = document.getElementById(id); return el ? el.closest('.window') : null; },
  z: (el) => { const f = el && (el.closest('.window') || el); return f ? (parseInt(getComputedStyle(f).zIndex, 10) || 0) : null; },
  hitIn: (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60)); return !!h && el.contains(h); },
  shown: () => [...document.querySelectorAll('.dialog-overlay')].filter((o) => !o.classList.contains('hidden') && o.getClientRects().length),
  overlays: () => __dy.shown().map((o) => o.id || o.className),
  tag: (sel, text, name) => { document.querySelectorAll('[data-dy="' + name + '"]').forEach((x) => { delete x.dataset.dy; }); const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.trim() === text && x.getClientRects().length); if (!b) return false; b.dataset.dy = name; return true; },
  chatWin: () => { for (const w of app.wm.windows.values()) if (w.type === 'chat' && w.element.querySelector('textarea.chat-input')) return w; return null; },
  api: () => (window.__dyApi ||= app.pluginClient._hostApi({ id: 'dyprobe', version: '1' }, new AbortController())), // a plugin's dialog door (it says its own kind and opener)
};
true`;
const load = async () => {
  await cdp('Page.navigate', { url: origin + '/' });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 40000) return rej(new Error("no app after 40s")); setTimeout(w, 200); })(); })');
  await waitFor(`!document.getElementById('loading-screen')`, 30000);
  await sleep(900);
  await evalJs(PROBES);
  await evalJs(`(() => { const s = document.createElement('script'); s.src = '/dy-probe.js'; document.head.appendChild(s); return true; })()`);
  if (!(await waitFor('!!window.__dyProbe', 10000))) check('the probe bundle comes up (else every leg over it falls)', false, pageErrors.slice(-2));
};

// ── the live conversation (the real spawn path: the stub CLI behind the real chat-wrapper) ──
const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
await new Promise((r) => ws.on('open', r));
const frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'dy1', name: 'payments' }));
let sid = null;
for (let i = 0; i < 120 && !sid; i++) { const f = frames.find((m) => m?.type === 'created'); if (f) sid = f.sessionId; else await sleep(250); }
check('a live claude chat conversation is created through the real spawn path (stub CLI)', !!sid, frames.slice(-3).map((f) => J(f).slice(0, 160)).join(' | '));

await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await load();
if (THROTTLE > 1) await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
await waitFor(`!!(app.sidebar?._allSessions || []).find((s) => s.webuiId === ${J(sid)} && s.status === 'live')`, 20000);
await evalJs(`app.attachSession(${J(sid)}, 'payments', ${J(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
const opened = await waitFor(`(() => { const i = document.querySelector('.chat-view textarea.chat-input'); return !!i && i.getClientRects().length > 0; })()`, 30000);
check('the running conversation\'s chat window shows its composer (desktop 1280 × 800)', verdictOf(opened));
// the chat fills the left part of the workspace: its title bar and composer stand clear of a form that opens in the middle
await evalJs(`(() => { const w = __dy.chatWin(); if (w) { app.wm.snapToHalf(w.id, 'left'); } return !!w; })()`);
await sleep(800);
await evalJs(`(() => { const w = __dy.chatWin(); w.titleSpan.dataset.dy = 'chat-title'; w.element.querySelector('textarea.chat-input').dataset.dy = 'composer'; return true; })()`);

const formWinId = () => evalJs(`(() => { const w = __dy.winOf('plugin-install-dialog'); if (!w) return null; for (const x of app.wm.windows.values()) if (x.element === w) return x.id; return null; })()`);
const openInstallByClick = async () => {
  // the rail's Plugins panel — opened only when it is not on show (a second openPluginsDialog is the rail's re-click: it folds)
  if (!(await evalJs(`__dy.tag('button', 'Install plugin…', 'install')`))) await evalJs('app.openPluginsDialog(); true');
  const tagged = await waitFor(`__dy.tag('button', 'Install plugin…', 'install')`, 15000);
  if (!tagged) return { ok: false, why: 'no Install plugin… button' };
  const pressed = await realClick('[data-dy="install"]');
  const there = await waitFor(`!!document.querySelector('#plugin-install-dialog .plugin-install-value')`, 10000);
  return { ok: pressed && there, pressed, there, miss: realClick.lastMiss };
};
const composerValue = () => evalJs(`document.querySelector('[data-dy="composer"]')?.value || ''`);
const clearComposer = () => evalJs(`(() => { const c = document.querySelector('[data-dy="composer"]'); if (c) { c.value = ''; c.dispatchEvent(new Event('input', { bubbles: true })); } return true; })()`);
/** the chat brought in front by a press on its title bar, then a press into its composer */
const pressChat = async () => {
  const t = await realClick('[data-dy="chat-title"]'); const tMiss = realClick.lastMiss;
  await sleep(300);
  const c = await realClick('[data-dy="composer"]'); const cMiss = realClick.lastMiss;
  await sleep(300);
  return { t, c, tMiss, cMiss };
};
const taskbarBack = async (id) => {
  if (!id) return false;
  const ok = await realClick(`.taskbar-item[data-win-id="${id}"]`);
  await sleep(500);
  return ok;
};

// ── ① the composer behind an open form takes the typed text ──
const LOC = 'owner/plugin-repo@v1.2.0';
await step('①', async () => {
  const o = await openInstallByClick();
  check('① Plugins → Install plugin… opens by a real press', verdictOf(o.ok), o);
  await realClick('#plugin-install-dialog .plugin-install-value'); await typeText(LOC);
  await shot('1-install-open');
  const before = await evalJs(`({ overlays: __dy.overlays(), win: !!__dy.winOf('plugin-install-dialog') })`);
  check('① the install dialog is a FORM — a window, no .dialog-overlay (a backdrop over the chat)', gateOf(before.win) && before.overlays.length === 0, before);
  await clearComposer();
  const p = await pressChat();
  await typeText('typed while the form is open');
  const v = await composerValue();
  const after = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'), c = __dy.chatWin(); return { formOpen: !!f && f.isConnected, active: app.wm.activeWindowId === c?.id, formZ: __dy.z(f), chatZ: __dy.z(c?.element), focus: document.activeElement?.dataset?.dy || document.activeElement?.className || null }; })()`);
  await shot('1-composer-typed');
  check('① a press on the chat\'s title bar and one into its composer land (nothing over them)', gateOf(p.t) && verdictOf(p.c), p);
  check('① the composer took the text typed while the install form is open', verdictOf(v.includes('typed while the form is open')), { value: v, ...after });
  check('① the form stayed open, BEHIND the chat (the chat is the active window, above it)', gateOf(after.formOpen) && gateOf(after.active) && after.formZ < after.chatZ, after);
});

// ── ② back from the taskbar with its values; a second window over it puts it behind ──
await step('②', async () => {
  const id = await formWinId();
  const back = await taskbarBack(id);
  const s = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { active: app.wm.activeWindowId === ${J(id)}, hit: __dy.hitIn(f?.querySelector('.dialog')), value: f?.querySelector('.plugin-install-value')?.value || null }; })()`);
  await shot('2-form-back');
  check('② the form\'s taskbar tile brings it back in front', !!id && gateOf(back) && gateOf(s.active) && verdictOf(s.hit), { id, back, miss: realClick.lastMiss, ...s });
  check('② …holding what was typed into it', s.value === LOC, s);
  await evalJs('app.openFileExplorer(); true');
  await waitFor(`[...app.wm.windows.values()].some((w) => w.type === 'files')`, 15000);
  await sleep(800);
  const o = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'), fw = [...app.wm.windows.values()].find((w) => w.type === 'files'); return { formOpen: !!f, formZ: __dy.z(f), filesZ: __dy.z(fw?.element), activeFiles: app.wm.activeWindowId === fw?.id, overlays: __dy.overlays() }; })()`);
  await shot('2-window-over-form');
  check('② a second window opened over the form stands in front of it (the form behind, still open)', gateOf(o.formOpen) && gateOf(o.activeFiles) && o.filesZ > o.formZ, o);
  check('② no .dialog-overlay in the page while only forms are open', o.overlays.length === 0, o);
  const back2 = await taskbarBack(id);
  const s2 = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { active: app.wm.activeWindowId === ${J(id)}, value: f?.querySelector('.plugin-install-value')?.value || null }; })()`);
  check('② back again from the taskbar: in front, the typed location intact', gateOf(back2) && gateOf(s2.active) && s2.value === LOC, s2);
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'files') app.wm.closeWindow(w.id); return true; })()`);
});

// ── ③ 建立… opens Integrations in front of the form; its credential field takes text ──
await step('③', async () => {
  await evalJs(`(() => { const s = document.querySelector('#plugin-install-dialog .plugin-install-source'); s.value = 'git'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await sleep(500);
  const pressed = await realClick('#plugin-install-dialog .plugin-install-cred-open');
  const card = await waitFor(`!!document.querySelector('.integ-card[data-integ="plugin-git"]')`, 15000);
  await sleep(900);
  const s = await evalJs(`(() => { const iw = [...app.wm.windows.values()].find((w) => w.type === 'integrations'), f = document.getElementById('plugin-install-dialog');
    return { iw: !!iw, active: app.wm.activeWindowId === iw?.id, iz: __dy.z(iw?.element), fz: __dy.z(f), hit: __dy.hitIn(iw?.element), overlays: __dy.overlays() }; })()`);
  await shot('3-integrations-front');
  check('③ 建立… (Set up…) is pressed in the form', verdictOf(pressed), realClick.lastMiss);
  check('③ Integrations opens IN FRONT of the install form (the active window, above it, under the pointer)', gateOf(card) && gateOf(s.iw) && gateOf(s.active) && s.iz > s.fz && verdictOf(s.hit), s);
  const setBtn = await evalJs(`(() => { const b = document.querySelector('.integ-card[data-integ="plugin-git"] .integ-replace'); if (!b) return false; b.dataset.dy = 'cred-set'; return true; })()`);
  const p2 = setBtn ? await realClick('[data-dy="cred-set"]') : false;
  await sleep(400);
  await typeText('example-host.invalid');
  const typed = await evalJs(`(() => { const i = document.querySelector('.integ-card[data-integ="plugin-git"] .integ-editing .integ-input'); return i ? { value: i.value, focused: document.activeElement === i } : null; })()`);
  await shot('3-credential-typed');
  check('③ the Plugin Git credential row\'s field there takes typed text (the credential form it opens)', gateOf(p2) && !!typed && typed.value === 'example-host.invalid', { setBtn, p2, miss: realClick.lastMiss, typed });
  await evalJs(`(() => { const c = [...document.querySelectorAll('.integ-card[data-integ="plugin-git"] .integ-editing .mounts-btn')].find((b) => b.textContent.trim() === 'Cancel'); c?.click(); return true; })()`);
  const id = await formWinId();
  const back = await taskbarBack(id);
  const s3 = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { active: app.wm.activeWindowId === ${J(id)}, value: f?.querySelector('.plugin-install-value')?.value || null, src: f?.querySelector('.plugin-install-source')?.value || null }; })()`);
  check('③ the install form back from the taskbar still holds its own (location + the git source)', gateOf(back) && gateOf(s3.active) && s3.value === LOC && s3.src === 'git', s3);
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'integrations') app.wm.closeWindow(w.id); return true; })()`);
});

// ── ④ Escape: from the chat it leaves the form; from inside the form it closes it ──
await step('④', async () => {
  const id = await formWinId();
  const p = await pressChat();
  await ESC();
  const a = await evalJs(`({ open: !!document.getElementById('plugin-install-dialog'), focus: document.activeElement?.dataset?.dy || null })`);
  check('④ Escape with the focus in the chat leaves the form open', gateOf(p.c) && gateOf(a.open) && a.focus === 'composer', { ...a, p });
  await taskbarBack(id);
  await realClick('#plugin-install-dialog .plugin-install-value');
  await ESC();
  // round 2: the form holds what was typed (the location) — its ONE Escape door ASKS before it drops it; Discard closes it
  const q = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); const d = f?.querySelector('.dialog-unsaved-discard'); if (d) d.dataset.dy = 'discard'; return { open: !!f, asked: !!f?.querySelector('.dialog-unsaved'), value: f?.querySelector('.plugin-install-value')?.value || null }; })()`);
  check('④ Escape with the focus inside the form is ITS door: the location typed into it is asked about (Discard / Keep editing), never dropped', gateOf(q.open) && gateOf(q.asked) && q.value === LOC, q);
  const dp = await realClick('[data-dy="discard"]');
  await sleep(400);
  const b = await evalJs(`({ open: !!document.getElementById('plugin-install-dialog'), win: app.wm.windows.has(${J(id)}), tile: !!document.querySelector('.taskbar-item[data-win-id="${id}"]') })`);
  check('④ …Discard closes it (its window and its taskbar tile gone)', !!id && gateOf(dp) && !b.open && !b.win && !b.tile, { id, dp, ...b });
  await evalJs(`(() => { document.getElementById('plugin-install-dialog')?.remove(); return true; })()`);
});

// ── ⑤ a form the SYSTEM opened (its caller says opener: 'system' — a broadcast, a poll, a wake) opens BEHIND the focused window and never takes the caret ──
await step('⑤', async () => {
  await pressChat();
  await sleep(1200); // (no typing since: the person's last act was a press)
  await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'probe', title: 'A form the system opened', kind: 'form', opener: 'system', escapeToClose: true }); sh.body.innerHTML = '<label>Name <input class="dy-probe-in"></label>'; window.__dyProbeShell = sh; return true; })()`);
  await waitFor(`!!document.getElementById('plugin-dyprobe-probe')`, 10000);
  await sleep(1200);
  const s = await evalJs(`(() => { const f = document.getElementById('plugin-dyprobe-probe'), c = __dy.chatWin(); return { open: !!f, win: !!f && !!f.closest('.window'), active: app.wm.activeWindowId === c?.id, fz: __dy.z(f), cz: __dy.z(c?.element), focus: document.activeElement?.dataset?.dy || document.activeElement?.className || null, overlays: __dy.overlays() }; })()`);
  await shot('5-opened-behind');
  check('⑤ a form the SYSTEM opened (opener: \'system\') opens BEHIND the focused chat (the chat stays the active window, above it)', gateOf(s.open) && gateOf(s.win) && gateOf(s.active) && s.fz < s.cz && s.overlays.length === 0, s);
  check('⑤ …and the caret stays in the chat\'s composer', s.focus === 'composer', s);
  await evalJs(`(() => { const f = document.getElementById('plugin-dyprobe-probe'); const i = document.createElement('input'); i.className = 'dy-late'; f.querySelector('.dialog-body').appendChild(i); i.focus(); return true; })()`); // its own later update (a row drawn) and a script's focus into it
  await sleep(1500);
  const u = await evalJs(`(() => { const f = document.getElementById('plugin-dyprobe-probe'), c = __dy.chatWin(); return { active: app.wm.activeWindowId === c?.id, fz: __dy.z(f), cz: __dy.z(c?.element), focus: document.activeElement?.dataset?.dy || null }; })()`);
  check('⑤ the form\'s later update (a row drawn, a script\'s focus into it) neither raises it nor takes the caret', gateOf(u.active) && u.fz < u.cz && u.focus === 'composer', u);
  await evalJs(`(() => { window.__dyProbeShell?.close(); return true; })()`);
  await sleep(300);
});

// ── ⑥ CONTROL: a decision still blocks, and its backdrop closes it ──
await step('⑥', async () => {
  await evalJs(`(() => { window.__dyAns = 'pending'; __dyProbe.showConfirmDialog({ title: 'Delete “payments-old”?', message: 'The conversation and its history go away.', confirmText: 'Delete', danger: true }).then((v) => { window.__dyAns = v; }); return true; })()`);
  await waitFor(`__dy.overlays().length === 1`, 5000);
  await sleep(300);
  const blocked = await realClick('[data-dy="composer"]');
  const s = await evalJs(`(() => { const o = document.querySelector('.dialog-overlay:not(.hidden)'); return { overlays: __dy.overlays(), z: o ? getComputedStyle(o).zIndex : null, miss: null }; })()`);
  await shot('6-decision-blocks');
  check('⑥ CONTROL: a delete confirm is a DECISION — a .dialog-overlay over everything (z 99998)', s.overlays.length === 1 && s.z === '99998', s);
  check('⑥ CONTROL: …the composer is not under the pointer while it is open (the press is refused)', !blocked, realClick.lastMiss);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 8, y: 400 });
  const under = await evalJs(`document.elementFromPoint(8, 400)?.classList.contains('dialog-overlay')`);
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 8, y: 400, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 8, y: 400, button: 'left', clickCount: 1 });
  await sleep(500);
  const g = await evalJs(`({ overlays: __dy.overlays(), ans: window.__dyAns })`);
  check('⑥ CONTROL: a press on its backdrop closes it and answers no', gateOf(under) && g.overlays.length === 0 && g.ans === false, { under, ...g });
});

// ── ⑦ the buttons of the install form's action row ──
await step('⑦', async () => {
  const o = await openInstallByClick();
  if (!o.ok) { await evalJs(`(() => { document.getElementById('plugin-install-dialog')?.remove(); app._pluginInstallDialog(() => {}); return true; })()`); await waitFor(`!!document.getElementById('plugin-install-dialog')`, 10000); } // the row is measured whatever the door did
  await sleep(500);
  const m = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); const c = f.querySelector('.plugin-install-cancel'), g = f.querySelector('.plugin-install-go');
    const probe = document.createElement('div'); probe.style.cssText = 'background: var(--accent); position: fixed; width: 1px; height: 1px; left: -9px'; document.body.appendChild(probe);
    const accent = getComputedStyle(probe).backgroundColor; probe.style.borderRadius = 'var(--radius-sm)'; const rsm = getComputedStyle(probe).borderTopLeftRadius; probe.remove();
    const cs = (e) => getComputedStyle(e);
    return { cancel: { ...__dy.R(c), radius: cs(c).borderTopLeftRadius, font: cs(c).fontSize }, go: { ...__dy.R(g), radius: cs(g).borderTopLeftRadius, font: cs(g).fontSize, bg: cs(g).backgroundColor, primary: g.classList.contains('mounts-btn-primary') }, accent, rsm }; })()`);
  await shot('7-buttons');
  // a confirm's footer — THE dialog button the rest of the app draws
  await evalJs(`(() => { window.__dyAns = 'pending'; __dyProbe.showConfirmDialog({ title: 'Delete?', message: 'x', confirmText: 'Delete' }).then((v) => { window.__dyAns = v; }); return true; })()`);
  await waitFor(`!!__dy.shown().pop()?.querySelector('.dialog-footer .btn-create')`, 5000); // the confirm's own overlay (the static #dialog-overlay is hidden)
  const f = await evalJs(`(() => { const o = __dy.shown().pop(), ok = o.querySelector('.dialog-footer .btn-create'), no = o.querySelector('.dialog-footer .btn-cancel'); return { ok: __dy.R(ok).h, no: __dy.R(no).h, font: getComputedStyle(ok).fontSize }; })()`);
  await evalJs(`(() => { __dy.shown().pop()?.querySelector('.dialog-footer .btn-cancel')?.click(); return true; })()`);
  const fac = { install: o, ...m, footer: f };
  check('⑦ Cancel stands LEFT of the primary', m.cancel.l < m.go.l, fac);
  check('⑦ the primary is mounts-btn-primary in the accent fill', gateOf(m.go.primary) && m.go.bg === m.accent, fac);
  check('⑦ both buttons stand at the dialog button\'s height (a confirm\'s footer) and its font size', Math.abs(m.cancel.h - f.ok) <= 0.5 && Math.abs(m.go.h - f.ok) <= 0.5 && m.go.font === f.font && m.cancel.font === f.font, fac);
  check('⑦ both radii are --radius-sm', m.cancel.radius === m.rsm && m.go.radius === m.rsm, fac);
  // the 建立… row (the owner's other odd shape): hidden for a folder source; for git it reads like every other field
  const g0 = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); const shown = (sel) => { const e = f.querySelector(sel); return !!e && e.getClientRects().length > 0; }; return { src: f.querySelector('.plugin-install-source').value, cred: shown('.plugin-install-cred-row'), hint: shown('.plugin-install-cred-hint'), ref: shown('.plugin-install-ref-row') }; })()`);
  check('⑦ the git-only rows (Ref, Credential, its hint) are not shown for a folder source', g0.src === 'path' && !g0.cred && !g0.hint && !g0.ref, g0);
  await evalJs(`(() => { const s = document.querySelector('#plugin-install-dialog .plugin-install-source'); s.value = 'git'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await sleep(600);
  const g = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); const sel = f.querySelector('.plugin-install-cred'), b = f.querySelector('.plugin-install-cred-open'), name = f.querySelector('.plugin-install-cred-row > span'), src = f.querySelector('.plugin-install-source').closest('label').querySelector('span');
    return { sel: __dy.R(sel).h, btn: __dy.R(b).h, nameFont: getComputedStyle(name).fontSize, srcFont: getComputedStyle(src).fontSize, nameAbove: __dy.R(name).b <= __dy.R(sel).t + 0.5, radius: getComputedStyle(b).borderTopLeftRadius }; })()`);
  await shot('7-credential-row');
  check('⑦ the Credential row reads like every other field: its name above the select, in the labels\' size', gateOf(g.nameAbove) && g.nameFont === g.srcFont, g);
  check('⑦ …and 建立… (Set up…) stands at its select\'s height, radius --radius-sm', Math.abs(g.sel - g.btn) <= 0.5 && g.radius === m.rsm, g);
  const id = await formWinId();
  if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`); else await evalJs(`document.getElementById('plugin-install-dialog')?.remove(); true`);
});


// ════ ROUND 2 (acceptance r1 — lane dialog-yield r2) ════
// ── ⑪ typing in the chat, then a form opened with no press since: it never takes the keys from that field ──
await step('⑪', async () => {
  await clearComposer();
  await pressChat();
  await cdp('Input.insertText', { text: 'hello wor' });
  await sleep(300);
  await evalJs(`(() => { app._pluginInstallDialog(() => {}); return true; })()`); // the caller's default (the person's) — yet the person was TYPING
  await cdp('Input.insertText', { text: 'ld' });
  await waitFor(`!!document.getElementById('plugin-install-dialog')`, 8000);
  await sleep(700);
  const s = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'), c = __dy.chatWin(); return { composer: document.querySelector('[data-dy="composer"]')?.value || '', loc: f?.querySelector('.plugin-install-value')?.value || '', open: !!f, active: app.wm.activeWindowId === c?.id, fz: __dy.z(f), cz: __dy.z(c?.element) }; })()`);
  await shot('11-typing-kept');
  check('⑪ typing in the chat, then a form opened 300 ms later with no press since: it opens BEHIND — «hello world» whole in the composer, nothing in the form', gateOf(s.open) && s.composer === 'hello world' && s.loc === '' && gateOf(s.active) && s.fz < s.cz, s);
  const id = await formWinId(); if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`);
  await sleep(300);
});

// ── ⑫ ONE Escape door: Report a problem with a typed note + Escape ⇒ the shell ASKS, the note kept ──
await step('⑫', async () => {
  await sleep(1200);
  await evalJs(`(() => { app.captureIncident(); return true; })()`);
  await waitFor(`(() => { const n = [...document.querySelectorAll('textarea.dialog-input')].find((x) => /freezes the whole scene/.test(x.closest('.dialog')?.textContent || '')); if (!n) return false; n.dataset.dy = 'note'; return true; })()`, 10000);
  await sleep(400);
  const pressed = await realClick('[data-dy="note"]');
  await typeText('the export froze');
  await ESC();
  const a = await evalJs(`(() => { const n = document.querySelector('[data-dy="note"]'); const root = n && n.closest('.dialog'); return { open: !!n && n.isConnected, note: n?.value || null, asked: !!root?.querySelector('.dialog-unsaved'), buttons: [...(root?.querySelectorAll('.dialog-unsaved-actions button') || [])].map((b) => b.textContent.trim()) }; })()`);
  await shot('12-escape-asks');
  check('⑫ Report a problem with a typed note + Escape ⇒ the shell ASKS (Discard / Keep editing) — the form open, the note kept', gateOf(pressed) && gateOf(a.open) && gateOf(a.asked) && a.note === 'the export froze' && a.buttons.join('|') === 'Discard|Keep editing', { pressed, ...a });
  await ESC(); // Escape on the question = Keep editing
  const b = await evalJs(`(() => { const n = document.querySelector('[data-dy="note"]'); const root = n && n.closest('.dialog'); return { open: !!n && n.isConnected, note: n?.value || null, asked: !!root?.querySelector('.dialog-unsaved') }; })()`);
  check('⑫ …a second Escape is Keep editing: the question goes, the note stays', gateOf(b.open) && !b.asked && b.note === 'the export froze', b);
  await evalJs(`(() => { const w = document.querySelector('[data-dy="note"]')?.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.closeWindow(x.id); return true; })()`);
  await sleep(300);
});

// ── ⑬ the OAT sign-in running + Escape ⇒ «Cancel the sign-in?» over the LIVE dialog; No keeps it ──
await step('⑬', async () => {
  await sleep(1200);
  await evalJs(`(() => { app._oatDialog('acc-dy', { name: 'Work Max' }, () => {}); return true; })()`);
  await waitFor(`!!document.getElementById('oat-dialog')`, 10000);
  await sleep(600);
  await evalJs(`(() => { ${relayBroadcastJs(`{ type: 'oat-mint', mint: { id: 'mint-dy', accountId: 'acc-dy', phase: 'waiting-code', rev: 9, url: 'https://example.invalid/oauth/authorize' } }`, "app.ws.globalHandlers")} return true; })()`);
  const live = await waitFor(`document.querySelector('#oat-mint')?.dataset.phase === 'waiting-code'`, 8000);
  await evalJs(`(() => { const r = document.getElementById('oat-dialog'); const i = r.querySelector('#oat-code') || r.querySelector('input:not([type=hidden]), button') || r; i.focus(); return true; })()`);
  await ESC();
  await sleep(500);
  const a = await evalJs(`(() => { const r = document.getElementById('oat-dialog'); const conf = __dy.shown().find((o) => /Cancel the sign-in/.test(o.textContent)); const no = conf?.querySelector('.dialog-footer .btn-cancel'); if (no) no.dataset.dy = 'oat-no'; return { oat: !!r && r.isConnected, inWindow: !!r?.closest('.window'), confirm: !!conf }; })()`);
  await shot('13-oat-asks');
  check('⑬ the OAT sign-in running + Escape ⇒ «Cancel the sign-in?» asked over the LIVE dialog (still open in its window)', gateOf(live) && gateOf(a.oat) && gateOf(a.inWindow) && verdictOf(a.confirm), { live, ...a });
  const pressed = await realClick('[data-dy="oat-no"]');
  await sleep(500);
  const b = await evalJs(`(() => { const r = document.getElementById('oat-dialog'); return { oat: !!r && r.isConnected, confirm: __dy.shown().some((o) => /Cancel the sign-in/.test(o.textContent)), phase: document.querySelector('#oat-mint')?.dataset.phase || null }; })()`);
  check('⑬ …No keeps the sign-in dialog (and its running phase)', gateOf(pressed) && gateOf(b.oat) && !b.confirm && b.phase === 'waiting-code', { pressed, ...b });
  await evalJs(`(() => { const w = document.getElementById('oat-dialog')?.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.closeWindow(x.id); document.getElementById('oat-dialog')?.remove(); return true; })()`);
  await sleep(300);
});

// ── ⑭ the self-update progress (its caller left Escape off) + Escape ⇒ it stays ──
await step('⑭', async () => {
  await sleep(600);
  await evalJs(`(() => { if (!window.__dyFetch) { window.__dyFetch = window.fetch; window.fetch = (u, o) => { const s = String((u && u.url) || u); const j = (x) => Promise.resolve(new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json' } })); if (/\\/api\\/self-update\\/status/.test(s)) return j({ log: 'Pulling the update…\\n' }); if (/\\/api\\/self-update/.test(s)) return j({ success: true }); return window.__dyFetch(u, o); }; } app._runSelfUpdate(); return true; })()`); // (the update itself stubbed in the page: nothing runs on the scratch server)
  await waitFor(`!!document.getElementById('self-update-dialog')`, 10000);
  await sleep(900);
  await evalJs(`(() => { const r = document.getElementById('self-update-dialog'); r.focus(); return document.activeElement === r; })()`);
  await ESC();
  await sleep(500);
  const a = await evalJs(`(() => { const r = document.getElementById('self-update-dialog'); return { open: !!r && r.isConnected, inWindow: !!r?.closest('.window') }; })()`);
  check('⑭ the self-update progress + Escape from inside it ⇒ it STAYS (its caller left Escape off — the update runs on)', verdictOf(a.open), a);
  await evalJs(`(() => { const w = document.getElementById('self-update-dialog')?.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.closeWindow(x.id); document.getElementById('self-update-dialog')?.remove(); if (window.__dyFetch) { window.fetch = window.__dyFetch; delete window.__dyFetch; } return true; })()`);
  await sleep(300);
});

// ── ⑮ the same form opened again is RAISED, never replaced: what was typed, its handlers and its guard stay ──
await step('⑮', async () => {
  await sleep(1200);
  const o = await openInstallByClick();
  await realClick('#plugin-install-dialog .plugin-install-value'); await typeText('AAA');
  const id1 = await formWinId();
  await pressChat(); // the form goes behind the chat
  const again = await openInstallByClick(); // its opener pressed a second time
  await sleep(600);
  const s = await evalJs(`(() => { const all = [...app.wm.windows.values()].filter((w) => w.type === 'form' && w.element.dataset.form === 'plugin-install-dialog'); const f = document.getElementById('plugin-install-dialog'); return { windows: all.length, same: all[0]?.id === ${J(id1)}, active: app.wm.activeWindowId === all[0]?.id, value: f?.querySelector('.plugin-install-value')?.value || null, roots: document.querySelectorAll('#plugin-install-dialog').length }; })()`);
  await shot('15-raised');
  check('⑮ the same form opened again (its opener pressed a second time): ONE window — the same one, raised in front — holding «AAA»', gateOf(o.ok) && gateOf(again.pressed) && s.windows === 1 && gateOf(s.same) && gateOf(s.active) && s.roots === 1 && s.value === 'AAA', { o, again, ...s });
  { const id = await formWinId(); if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`); }
  // a form whose open registers a broadcast handler (the Browser switcher), opened twice
  const h0 = await evalJs(HANDLERS);
  await evalJs(`(() => { app.openBrowserSwitcher({ profileId: 'bp-dy' }); return true; })()`);
  await waitFor(`!!document.getElementById('browser-switcher-dialog')`, 8000);
  const h1 = await evalJs(HANDLERS);
  await evalJs(`(() => { app.openBrowserSwitcher({ profileId: 'bp-dy' }); return true; })()`);
  await sleep(500);
  const h2 = await evalJs(`({ n: ${HANDLERS}, wins: [...app.wm.windows.values()].filter((w) => w.type === 'form' && w.element.dataset.form === 'browser-switcher-dialog').length })`);
  await evalJs(`(() => { const w = document.getElementById('browser-switcher-dialog')?.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.closeWindow(x.id); return true; })()`);
  await sleep(300);
  const h3 = await evalJs(HANDLERS);
  check('⑮ …a form whose open registers a broadcast handler, opened twice: ONE window and ONE handler (the second open\'s released at once); closed: back where it was', h1 === h0 + 1 && h2.n === h1 && h2.wins === 1 && h3 === h0, { h0, h1, h2, h3 });
  // a GUARDED form opened again keeps what was typed AND its guard
  const mk = `(() => { const sh = __dy.api().createModalShell({ id: 'guarded', title: 'A guarded form', kind: 'form', escapeToClose: true, unsaved: { isDirty: () => !!document.querySelector('#plugin-dyprobe-guarded .g-in')?.value, save: async () => true } }); if (!sh.raised) sh.body.innerHTML = '<label>Name <input class="g-in"></label>'; return true; })()`; // (a re-open is RAISED: its caller reads \`raised\` and draws nothing — r3)
  await evalJs(mk);
  await waitFor(`!!document.querySelector('#plugin-dyprobe-guarded .g-in')`, 5000);
  await realClick('#plugin-dyprobe-guarded .g-in'); await typeText('AAA');
  await evalJs(mk); // the same form again
  await sleep(500);
  const g = await evalJs(`(() => { const all = [...app.wm.windows.values()].filter((w) => w.type === 'form' && w.element.dataset.form === 'plugin-dyprobe-guarded'); if (all[0]) app.wm.requestClose(all[0].id); const f = document.getElementById('plugin-dyprobe-guarded'); return { windows: all.length, value: f?.querySelector('.g-in')?.value || null, asked: !!f?.querySelector('.dialog-unsaved'), open: !!f && f.isConnected }; })()`); // its window's ✕ (the person's close)
  check('⑮ …a GUARDED form opened again keeps what was typed and its guard: its window\'s ✕ asks (Save / Discard / Keep editing)', g.windows === 1 && g.value === 'AAA' && gateOf(g.asked) && verdictOf(g.open), g);
  await evalJs(`(() => { document.querySelector('#plugin-dyprobe-guarded .dialog-unsaved-discard')?.click(); document.getElementById('plugin-dyprobe-guarded')?.remove(); return true; })()`);
  await sleep(300);
});

// ── ⑯ a form opened while a danger confirm is up (not from it) waits UNDER it; the confirm answered, the form is a window, the chat alive ──
await step('⑯', async () => {
  await sleep(1200);
  await evalJs(`(() => { window.__dyAns = 'pending'; __dyProbe.showConfirmDialog({ title: 'Delete “payments-old”?', message: 'The conversation and its history go away.', confirmText: 'Delete', danger: true }).then((v) => { window.__dyAns = v; }); return true; })()`);
  await waitFor(`__dy.overlays().length === 1`, 5000);
  await sleep(400);
  await evalJs(`(() => { app._pluginInstallDialog(() => {}); return true; })()`); // a form opened while the confirm stands — not by a press in it
  await waitFor(`!!document.getElementById('plugin-install-dialog')`, 8000);
  await sleep(700);
  const s = await evalJs(`(() => { const o = __dy.shown().find((x) => /payments-old/.test(x.textContent)); const del = o?.querySelector('.dialog-footer .btn-create'), no = o?.querySelector('.dialog-footer .btn-cancel'); if (no) no.dataset.dy = 'confirm-no'; const f = document.getElementById('plugin-install-dialog'); return { sheet: !!f?.classList.contains('dialog-overlay'), win: !!f?.closest('.window'), delHit: del ? __dy.hitIn(del) : false, focusInConfirm: !!o && o.contains(document.activeElement) }; })()`);
  await shot('16-under-the-confirm');
  check('⑯ a form opened while a danger confirm is up waits UNDER it — a window, not a sheet: the confirm\'s Delete is under the pointer and keeps the focus', gateOf(s.win) && !s.sheet && gateOf(s.delHit) && verdictOf(s.focusInConfirm), s);
  const pressedNo = await realClick('[data-dy="confirm-no"]');
  await sleep(600);
  await clearComposer();
  const p = await pressChat();
  await typeText('alive');
  const a = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { overlays: __dy.overlays(), win: !!f?.closest('.window'), composer: document.querySelector('[data-dy="composer"]')?.value || '', ans: window.__dyAns }; })()`);
  await shot('16-confirm-answered');
  check('⑯ …the confirm answered: the form is a window, no blocking layer left — a press on the chat lands and its composer takes the text', gateOf(pressedNo) && a.ans === false && a.overlays.length === 0 && gateOf(a.win) && gateOf(p.c) && verdictOf(a.composer.includes('alive')), { pressedNo, p, ...a });
  { const id = await formWinId(); if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`); else await evalJs(`document.getElementById('plugin-install-dialog')?.remove(); true`); }
  await sleep(300);
});

// ── ⑰ a form opened FROM a blocking layer (a press inside it) is its sheet above it — and re-hosts as its window the moment the layer closes ──
await step('⑰', async () => {
  await sleep(1200);
  await evalJs(`(() => { window.__dyAns = 'pending'; __dyProbe.showConfirmDialog({ title: 'Pick the plugin first?', message: 'Its install form opens from here.', confirmText: 'OK' }).then((v) => { window.__dyAns = v; }); return true; })()`);
  await waitFor(`__dy.overlays().length === 1`, 5000);
  await evalJs(`(() => { const o = __dy.shown().pop(); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn-cancel'; b.textContent = 'Install plugin…'; b.dataset.dy = 'from-layer'; b.onclick = () => app._pluginInstallDialog(() => {}); o.querySelector('.dialog-body').appendChild(b); return true; })()`);
  await sleep(300);
  const pressed = await realClick('[data-dy="from-layer"]');
  await waitFor(`!!document.getElementById('plugin-install-dialog')`, 8000);
  await sleep(600);
  const s = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { sheet: !!f && f.classList.contains('dialog-overlay') && f.classList.contains('form-sheet'), onTop: __dy.hitIn(f?.querySelector('.dialog')) }; })()`);
  check('⑰ a form opened FROM a blocking layer (a press inside it) is its SHEET, above it', gateOf(pressed) && gateOf(s.sheet) && verdictOf(s.onTop), { pressed, ...s });
  await realClick('#plugin-install-dialog .plugin-install-value'); await typeText('from/layer');
  await evalJs(`(() => { __dy.shown().find((o) => /Pick the plugin first/.test(o.textContent))?.querySelector('.dialog-footer .btn-cancel')?.click(); return true; })()`); // the layer closes (answered by its own door)
  await waitFor(`!!document.getElementById('plugin-install-dialog')?.closest('.window')`, 6000);
  await sleep(500);
  const a = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { win: !!f?.closest('.window'), dialogForm: !!f?.classList.contains('dialog-form'), value: f?.querySelector('.plugin-install-value')?.value || null, overlays: __dy.overlays() }; })()`);
  await shot('17-rehosted');
  check('⑰ …the layer closed: the sheet RE-HOSTS as its window (what was typed kept) and nothing blocks the chat', gateOf(a.win) && gateOf(a.dialogForm) && a.value === 'from/layer' && a.overlays.length === 0, a);
  { const id = await formWinId(); if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`); else await evalJs(`document.getElementById('plugin-install-dialog')?.remove(); true`); }
  await sleep(300);
});

// ── ⑱ the form is a NON-MODAL dialog for assistive tech ──
await step('⑱', async () => {
  const o = await openInstallByClick();
  await sleep(400);
  const d = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); const lb = f?.getAttribute('aria-labelledby'); return { role: f?.getAttribute('role') || null, modal: f?.getAttribute('aria-modal') || null, label: lb ? document.getElementById(lb)?.textContent || null : null }; })()`);
  let ax = null;
  try { const doc = await cdp('DOM.getDocument', { depth: 0 }); const q = await cdp('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#plugin-install-dialog' }); const tr = await cdp('Accessibility.getPartialAXTree', { nodeId: q.nodeId, fetchRelatives: false }); const n = (tr.nodes || []).find((x) => !x.ignored) || (tr.nodes || [])[0]; ax = { role: n?.role?.value || null, name: n?.name?.value || null }; } catch (e) { ax = { error: String((e && e.message) || e) }; }
  check('⑱ the form is a NON-MODAL dialog for assistive tech: role="dialog", named by its title (aria-labelledby), no aria-modal — the accessibility tree reads «dialog · Install plugin»', gateOf(o.ok) && d.role === 'dialog' && d.modal === null && d.label === 'Install plugin' && gateOf(ax) && ax.role === 'dialog' && ax.name === 'Install plugin', { d, ax });
  { const id = await formWinId(); if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`); }
  await sleep(300);
});

check('no page error on the desktop walk', pageErrors.length === 0, pageErrors.slice(0, 4));

// ── ⑩ a smaller desktop viewport and a press on the form's foot: the form stays inside the screen, its content never scrolled ──
await step('⑩', async () => {
  const o = await openInstallByClick();
  await evalJs(`(() => { const s = document.querySelector('#plugin-install-dialog .plugin-install-source'); s.value = 'git'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 900, height: 620, deviceScaleFactor: 1, mobile: false });
  await sleep(900);
  const pressed = await realClick('#plugin-install-dialog .plugin-install-cancel'); // the realClicker scrolls its target into view first
  await sleep(400);
  const st = await evalJs(`(() => { const w = __dy.winOf('plugin-install-dialog'); const f = document.getElementById('plugin-install-dialog'); return { open: !!f, win: !!w }; })()`);
  // the press was Cancel — the form closed; open it again at this size and read where it stands, then press its foot without closing it
  const o2 = await openInstallByClick();
  await evalJs(`(() => { const s = document.querySelector('#plugin-install-dialog .plugin-install-source'); s.value = 'git'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('#plugin-install-dialog .plugin-install-go').scrollIntoView({ block: 'center' }); return true; })()`);
  await sleep(500);
  const g = await evalJs(`(() => { const w = __dy.winOf('plugin-install-dialog'); const d = document.querySelector('#plugin-install-dialog .dialog'), r = d.getBoundingClientRect(), c = w && w.querySelector('.window-content');
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, scrolled: c ? c.scrollTop : null, inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 }; })()`);
  await shot('10-small-desktop');
  check('⑩ at 900 × 620 a press on the form\'s foot lands and closes it (Cancel)', gateOf(o.ok) && gateOf(pressed) && !st.open && !st.win, { o, pressed, miss: realClick.lastMiss, ...st });
  check('⑩ …and a scrollIntoView on its foot never scrolls the form\'s window: the dialog stays inside the screen', gateOf(o2.ok) && g.scrolled === 0 && verdictOf(g.inside), g);
  const id = await formWinId();
  if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(600);
});

// ── ⑳ at 900 × 480 (below ~585 px of viewport height) a long form's WHOLE window stays inside the workspace: the dialog capped, its body scrolls, its foot reachable ──
await step('⑳', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 900, height: 480, deviceScaleFactor: 1, mobile: false });
  await sleep(1000);
  await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'long', title: 'A long form', kind: 'form', escapeToClose: true }); sh.body.innerHTML = '<label>Name <input class="dy-l-in"></label><div style="height: 900px; flex: none">a long list</div>'; const foot = document.createElement('div'); foot.className = 'dialog-footer'; const go = document.createElement('button'); go.className = 'btn-create dy-l-go'; go.textContent = 'Save'; foot.append(go); sh.dialog.appendChild(foot); window.__dyLong = sh; return true; })()`);
  await waitFor(`!!document.getElementById('plugin-dyprobe-long')?.closest('.window')`, 8000);
  await sleep(1200);
  const g = await evalJs(`(() => { const f = document.getElementById('plugin-dyprobe-long'), w = f.closest('.window'), ws = app.wm.workspace.getBoundingClientRect(), r = w.getBoundingClientRect(), d = f.querySelector('.dialog').getBoundingClientRect(), b = f.querySelector('.dialog-body'), go = f.querySelector('.dy-l-go'), c = w.querySelector('.window-content');
    return { vh: innerHeight, wsTop: Math.round(ws.top), wsBottom: Math.round(ws.bottom), top: Math.round(r.top), bottom: Math.round(r.bottom), dBottom: Math.round(d.bottom), bodyScrolls: b.scrollHeight > b.clientHeight + 1, goHit: __dy.hitIn(go), scrolled: c ? c.scrollTop : null }; })()`);
  await shot('20-short-viewport');
  check('⑳ at 900 × 480 a long form\'s WHOLE window stays inside the workspace (the dialog capped at the workspace less the title bar)', g.top >= g.wsTop - 0.5 && g.bottom <= g.wsBottom + 0.5 && g.dBottom <= g.wsBottom + 0.5, g);
  check('⑳ …its body scrolls and its foot (Save) is under the pointer without scrolling the window', gateOf(g.bodyScrolls) && gateOf(g.goHit) && g.scrolled === 0, g);
  await evalJs(`(() => { window.__dyLong?.close(); return true; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(800);
});

// ── ⑨ a crossing into the phone tier (a fold, a narrowed browser) turns an open form into its sheet, what was typed kept ──
await step('⑨', async () => {
  const o = await openInstallByClick();
  if (o.ok) { await realClick('#plugin-install-dialog .plugin-install-value'); await typeText('kept/across@fold'); }
  const was = await evalJs(`({ win: !!__dy.winOf('plugin-install-dialog') })`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await waitFor(`!!document.getElementById('plugin-install-dialog')?.classList.contains('dialog-overlay')`, 8000);
  await sleep(600);
  const s = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); if (!f) return { gone: true }; const d = f.querySelector('.dialog'), r = d.getBoundingClientRect(), x = f.querySelector('.dialog-close').getBoundingClientRect();
    return { overlay: f.classList.contains('dialog-overlay'), inWindow: !!f.closest('.window'), forms: [...app.wm.windows.values()].filter((w) => w.type === 'form').length, value: f.querySelector('.plugin-install-value').value, inside: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.width > 0, close: x.width > 0 }; })()`);
  await shot('9-crossing-sheet');
  check('⑨ a form open on the desktop becomes its SHEET when the page crosses into the phone tier (a .dialog-overlay, no form window, its ✕ shown, inside the screen)', gateOf(o.ok) && gateOf(was.win) && gateOf(s.overlay) && !s.inWindow && s.forms === 0 && gateOf(s.close) && verdictOf(s.inside), { o, was, ...s });
  check('⑨ …holding what was typed into it', s.value === 'kept/across@fold', s);
  // round 2: …and BACK (390 → 1280): a sheet exists only while what made it holds — the dirty form is its window again, its value kept
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const home = await waitFor(`!!document.getElementById('plugin-install-dialog')?.closest('.window')`, 10000);
  await sleep(700);
  const k = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { win: !!f?.closest('.window'), form: !!f?.classList.contains('dialog-form'), sheet: !!f?.classList.contains('dialog-overlay'), value: f?.querySelector('.plugin-install-value')?.value || null, overlays: __dy.overlays(), hit: __dy.hitIn(f?.querySelector('.dialog')) }; })()`);
  await shot('9-crossing-back');
  check('⑨ …and back at a desktop width (390 → 1280) the sheet is its WINDOW again — no blocking overlay left, what was typed kept', gateOf(home) && gateOf(k.win) && gateOf(k.form) && !k.sheet && k.overlays.length === 0 && k.value === 'kept/across@fold', k);
  await evalJs(`(() => { document.getElementById('plugin-install-dialog')?.remove(); return true; })()`);
  await sleep(300);
  const gone = await evalJs(`!document.getElementById('plugin-install-dialog')`);
  check('⑨ …and its ✕ path (the root\'s remove) closes the sheet', verdictOf(gone));
});

// ════ ROUND 3 (acceptance r2 of c3ed5f0a) — a form's identity is its caller's KEY; a caller never gets a detached shell; «from a
// layer» is captured at the press; an undismissable form is never closed by a neighbour (each leg RED on c3ed5f0a) ════
const formsOpen = () => evalJs(`[...document.querySelectorAll('.dialog-form, .dialog-overlay.form-sheet')].filter((r) => r.isConnected).map((r) => ({ id: r.id, h3: r.querySelector('.dialog-header h3')?.textContent || '', sheet: r.classList.contains('form-sheet'), win: !!r.closest('.window') }))`);
const closeForms = () => evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'form') { w.onCloseRequest = null; app.wm.closeWindow(w.id); } document.querySelectorAll('.dialog-overlay.form-sheet').forEach((e) => e.remove()); return true; })()`);
const tagIn = (rootExpr, sel, name) => evalJs(`(() => { document.querySelectorAll('[data-dy="${name}"]').forEach((x) => { delete x.dataset.dy; }); const r = ${rootExpr}; const e = r && r.querySelector(${J(sel)}); if (!e) return false; e.dataset.dy = ${J(name)}; return true; })()`);
const byTitle = (t) => `[...document.querySelectorAll('.dialog-form, .dialog-overlay')].find((r) => r.isConnected && r.querySelector(':scope > .dialog > .dialog-header h3')?.textContent === ${J(t)})`;

// ── ㉑ Rotate… twice on one caller ⇒ the NEW token is drawn; a pairing code re-minted after «Expired» ⇒ the new code (the real showTokenOnce / showPairCodeOnce) ──
await step('㉑', async () => {
  const r = await evalJs(`(async () => {
    const tick = () => new Promise((res) => setTimeout(res, 80));
    const shown = () => [...document.querySelectorAll('[data-wh-token]')].filter((c) => c.isConnected).map((c) => c.textContent);
    __dyProbe.showTokenOnce({ caller: { name: 'bot', auth: 'bearer', id: 'c1' }, token: 'tok_ONE', rotated: true }); await tick();
    const first = shown();
    __dyProbe.showTokenOnce({ caller: { name: 'bot', auth: 'bearer', id: 'c1' }, token: 'tok_TWO', rotated: true }); await tick();
    const second = shown(), roots = document.querySelectorAll('#chan-wh-token').length;
    __dyProbe.showPairCodeOnce({ code: 'vswp_OLD', expiresAt: Date.now() - 1000, path: 'inbox' }); await tick();
    const pc1 = { code: document.querySelector('[data-wh-pair-code]')?.textContent, clock: document.querySelector('[data-wh-pair-clock]')?.dataset.whPairClock };
    __dyProbe.showPairCodeOnce({ code: 'vswp_NEW', expiresAt: Date.now() + 600000, path: 'inbox' }); await tick();
    const pc2 = { codes: [...document.querySelectorAll('[data-wh-pair-code]')].filter((c) => c.isConnected).map((c) => c.textContent), clock: document.querySelector('[data-wh-pair-clock]')?.dataset.whPairClock, roots: document.querySelectorAll('#chan-wh-paircode').length };
    for (const id of ['chan-wh-token', 'chan-wh-paircode']) document.querySelector('#' + id + ' .dialog-close')?.click();
    await tick();
    return { first, second, roots, pc1, pc2, left: document.querySelectorAll('#chan-wh-token, #chan-wh-paircode').length };
  })()`);
  check('㉑ Rotate… twice on one caller ⇒ ONE dialog showing the NEW token (tok_TWO) — never the one rotated away (c3ed5f0a: tok_ONE, tok_TWO into a detached shell)', J(r.first) === J(['tok_ONE']) && J(r.second) === J(['tok_TWO']) && r.roots === 1, r);
  check('㉑ …a pairing code re-minted after «Expired — make a new code» ⇒ the new code shown, its clock running (c3ed5f0a: «—», expired)', r.pc1.clock === 'expired' && J(r.pc2.codes) === J(['vswp_NEW']) && r.pc2.clock === 'running' && r.pc2.roots === 1 && r.left === 0, r);
});

// ── ㉒ the Browser switcher for pA, then pB (the title says «Browser» for both) ⇒ pB's switcher in front; pB again ⇒ raised, one handler ──
await step('㉒', async () => {
  const r = await evalJs(`(async () => {
    const wait = () => new Promise((res) => setTimeout(res, 400));
    const h0 = ${HANDLERS};
    const a = app.openBrowserSwitcher({ profileId: 'pA' }); await wait();
    const h1 = ${HANDLERS};
    const b = app.openBrowserSwitcher({ profileId: 'pB' }); await wait();
    const h2 = ${HANDLERS};
    const root = document.getElementById('browser-switcher-dialog');
    const bLive = !!b && !!b.overlay && b.overlay === root && root.isConnected;
    const w = root && root.closest('.window');
    const b2 = app.openBrowserSwitcher({ profileId: 'pB' }); await wait();
    const h3 = ${HANDLERS};
    return { h0, h1, h2, h3, aClosed: a.state().closed, bClosed: b.state().closed, bLive, front: !!w && w.classList.contains('window-active'), same: !!b2 && b2.overlay === root, roots: document.querySelectorAll('#browser-switcher-dialog').length };
  })()`);
  check('㉒ the switcher for pA, then for pB ⇒ pB\'s switcher is the one open and in front, pA\'s closed through its door (c3ed5f0a: pA raised, pB\'s handle closed)', !r.bClosed && gateOf(r.aClosed) && gateOf(r.bLive) && gateOf(r.front) && r.roots === 1, r);
  check('㉒ …pB again ⇒ RAISED (its handle back, one window) and the broadcast handlers stay ONE per open switcher', gateOf(r.same) && r.h1 === r.h0 + 1 && r.h2 === r.h1 && r.h3 === r.h2, r);
  await closeForms(); await sleep(300);
});

// ── ㉓ the Agents manager opened twice ⇒ raised, its refresh hook bound to the LIVE body ──
await step('㉓', async () => {
  await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return true; })()`);
  await waitFor(`!!document.getElementById('agents-dialog-overlay')`, 10000);
  await sleep(800);
  await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return true; })()`);
  await sleep(800);
  const r = await evalJs(`({ hook: app._agentsRefreshHook ? app._agentsRefreshHook() : null, roots: document.querySelectorAll('#agents-dialog-overlay').length, forms: [...app.wm.windows.values()].filter((w) => w.type === 'form').length })`);
  check('㉓ the Agents manager opened twice ⇒ ONE manager, raised, and _agentsRefreshHook() answers true — it refreshes the live one (c3ed5f0a: false, bound to a detached body)', r.hook === true && r.roots === 1 && r.forms === 1, r);
  await closeForms(); await sleep(300);
});

// ── ㉔ another subject under the same id while the open one is DIRTY ⇒ its door asks; Discard ⇒ the asked form OPENS; Keep editing ⇒ it never does (said: its onClose, ready null) ──
await step('㉔', async () => {
  const openA = async () => {
    await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'q', key: 'A', title: 'Notes', kind: 'form', escapeToClose: true }); sh.body.innerHTML = '<label>Note <input class="dy-q-in"></label>'; return true; })()`);
    await waitFor(`!!document.querySelector('#plugin-dyprobe-q .dy-q-in')`, 5000);
    await realClick('#plugin-dyprobe-q .dy-q-in'); await typeText('draft');
  };
  const openB = () => evalJs(`(() => { window.__dyQB = 'open'; window.__dyQReady = 'pending'; const b = __dy.api().createModalShell({ id: 'q', key: 'B', title: 'Notes', kind: 'form', escapeToClose: true, onClose: () => { window.__dyQB = 'closed'; } }); b.body.innerHTML = '<p class="dy-q-b">B\\'s content</p>'; if (b.ready) b.ready.then((x) => { window.__dyQReady = x ? 'open' : 'null'; }); return { asked: !!b.asked, raised: !!b.raised }; })()`);
  await openA();
  const asked = await openB();
  await sleep(400);
  const a1 = await evalJs(`({ ask: !!document.querySelector('#plugin-dyprobe-q .dialog-unsaved'), bShown: !!document.querySelector('.dy-q-b')?.isConnected })`);
  if (a1.ask) await realClick('#plugin-dyprobe-q .dialog-unsaved-discard');
  await sleep(600);
  const d = await evalJs(`({ bShown: !!document.querySelector('.dy-q-b')?.isConnected, bWin: !!document.querySelector('.dy-q-b')?.closest('.window'), aGone: !document.querySelector('.dy-q-in'), ready: window.__dyQReady, roots: document.querySelectorAll('#plugin-dyprobe-q').length })`);
  check('㉔ another subject under the id while the open one is dirty ⇒ its door ASKS first, the new one waits (asked)', gateOf(asked.asked) && !asked.raised && gateOf(a1.ask) && !a1.bShown, { asked, a1 });
  check('㉔ …Discard ⇒ the form the person asked for OPENS with its content (c3ed5f0a: dropped — no form left)', gateOf(d.bShown) && gateOf(d.bWin) && gateOf(d.aGone) && d.ready === 'open' && d.roots === 1, d);
  await closeForms(); await sleep(300);
  await openA();
  await openB();
  await sleep(400);
  const k0 = await evalJs(`!!document.querySelector('#plugin-dyprobe-q .dialog-unsaved')`);
  if (k0) await realClick('#plugin-dyprobe-q .dialog-unsaved-keep');
  await sleep(500);
  const k = await evalJs(`({ bShown: !!document.querySelector('.dy-q-b')?.isConnected, b: window.__dyQB, ready: window.__dyQReady, kept: document.querySelector('.dy-q-in')?.value || null })`);
  check('㉔ …Keep editing ⇒ the asked form never opens, and that is SAID to its caller (its onClose ran, ready → null); the draft stays', gateOf(k0) && !k.bShown && k.b === 'closed' && k.ready === 'null' && k.kept === 'draft', { k0, ...k });
  await closeForms(); await sleep(300);
  // the real pair: a dirty «Connect storage», then «Add remote machine» — each its own id now: both open, nothing asked, nothing lost
  await evalJs(`(() => { app.sidebar._showAddMountDialog(); return true; })()`);
  await waitFor(`!!${byTitle('Connect storage')}?.querySelector('input[placeholder="my-mount"]')`, 10000);
  await tagIn(byTitle('Connect storage'), 'input[placeholder="my-mount"]', 'cs-name');
  await realClick('[data-dy="cs-name"]'); await typeText('nas1');
  await evalJs(`(() => { app.sidebar._showAddHostDialog({ key: { exists: true } }); return true; })()`);
  await sleep(800);
  const p1 = await evalJs(`({ ask: !!document.querySelector('.dialog-unsaved'), titles: [...document.querySelectorAll('.dialog-form, .dialog-overlay')].filter((r) => r.isConnected).map((r) => r.querySelector('.dialog-header h3')?.textContent) })`);
  if (p1.ask) { await evalJs(`(() => { const b = document.querySelector('.dialog-unsaved-discard'); if (b) b.dataset.dy = 'disc'; return true; })()`); await realClick('[data-dy="disc"]'); await sleep(700); }
  const p2 = await evalJs(`({ titles: [...document.querySelectorAll('.dialog-form, .dialog-overlay')].filter((r) => r.isConnected).map((r) => r.querySelector('.dialog-header h3')?.textContent), name: ${byTitle('Connect storage')}?.querySelector('input[placeholder="my-mount"]')?.value || null })`);
  check('㉔ the real pair — a dirty «Connect storage», then «Add remote machine» ⇒ Add remote machine is open, Connect storage beside it with «nas1» (c3ed5f0a: one shared id — asked, and after Discard nothing open)', gateOf(p2.titles.includes('Add remote machine')) && gateOf(p2.titles.includes('Connect storage')) && p2.name === 'nas1' && !p1.ask, { p1, p2 });
  await closeForms(); await sleep(300);
});

// ── ㉕ a running «Set up <machine>» (no Escape, no backdrop) is never closed by a neighbour: Connect storage opens BESIDE it, its live-log handler kept ──
await step('㉕', async () => {
  const h0 = await evalJs(HANDLERS);
  await evalJs(`(() => { app.sidebar._showBootstrapDialog({ id: 'h-dy', name: 'box1' }); return true; })()`);
  const shown = await waitFor(`!!${byTitle('Set up box1')}?.querySelector('.bs-start')`, 10000);
  await waitFor(`${HANDLERS} > ${h0}`, 6000);   // (its live-log handler registers after the view is drawn)
  const h1 = await evalJs(HANDLERS);
  await evalJs(`(() => { app.sidebar._showAddMountDialog(); return true; })()`);
  await waitFor(`!!${byTitle('Connect storage')}`, 10000);
  await sleep(600);
  const r = await evalJs(`({ setup: !!${byTitle('Set up box1')}, storage: !!${byTitle('Connect storage')}, h2: ${HANDLERS} })`);
  check('㉕ «Set up box1» running, then «Connect storage» ⇒ BOTH open and the set-up\'s live-log handler kept (c3ed5f0a: the shared id\'s door closed the set-up, handlers 28 → 27)', gateOf(shown) && gateOf(r.setup) && gateOf(r.storage) && h1 === h0 + 1 && r.h2 === h1, { shown, h0, h1, ...r });
  await closeForms(); await sleep(400);
});

// ── ㉖ a select that applies at once is no draft: Escape closes, nothing asked (the vault Filter's Sort) ──
await step('㉖', async () => {
  await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'filt', title: 'Filter', kind: 'form', escapeToClose: true }); sh.body.innerHTML = '<label>Sort <select class="dy-f-sel"><option value="name">Name</option><option value="recent">Recent</option></select></label>'; window.__dySort = null; sh.body.querySelector('.dy-f-sel').onchange = (e) => { window.__dySort = e.target.value; }; return true; })()`);
  await waitFor(`!!document.querySelector('#plugin-dyprobe-filt .dy-f-sel')`, 5000);
  await evalJs(`(() => { const s = document.querySelector('#plugin-dyprobe-filt .dy-f-sel'); s.focus(); s.value = 'recent'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);   // (the pick, applied at once)
  await ESC(); await sleep(400);
  const r = await evalJs(`({ open: !!document.getElementById('plugin-dyprobe-filt'), ask: !!document.querySelector('#plugin-dyprobe-filt .dialog-unsaved'), sort: window.__dySort })`);
  check('㉖ a select that applied at once (the vault Filter\'s Sort) + Escape ⇒ the form closes, nothing asked (c3ed5f0a: «You have unsaved changes»)', !r.open && !r.ask && r.sort === 'recent', r);
  await closeForms(); await sleep(300);
});

// ── ㉗ Publish page: the re-read at the answer FAILED (a 502) ⇒ «could not re-check — try again», the person's Unpublish still theirs ──
await step('㉗', async () => {
  await evalJs(`(() => { window.__dyPubFetch = window.fetch; window.__dyPubFail = false; window.__dyDel = 0; window.fetch = (u, o) => { const s = String((u && u.url) || u); if (/\\/api\\/pages\\/by-path/.test(s)) { window.__dyPubN = (window.__dyPubN || 0) + 1; return !window.__dyPubFail ? Promise.resolve(new Response(JSON.stringify({ page: { id: 'pg1', url: '/p/pg1', name: 'notes', public: false } }), { headers: { 'Content-Type': 'application/json' } })) : Promise.resolve(new Response('<html><body>502 Bad Gateway</body></html>', { status: 502, headers: { 'Content-Type': 'text/html' } })); } if (/\\/api\\/pages\\/pg1/.test(s) && o && o.method === 'DELETE') { window.__dyDel++; return Promise.resolve(new Response(JSON.stringify({ ok: true }))); } return window.__dyPubFetch(u, o); }; window.__dyFx = app.openFileExplorer(${J(CWD)}); window.__dyFx._explorer._publishPageDialog(${J(CWD + '/notes.html')}, 'notes.html'); return true; })()`);   // stale-pins: kept — the suite's own fetch stub in the page, not a pin
  const drawn = await waitFor(`!!document.querySelector('#pp-unpub')`, 8000);
  const d0 = await evalJs(`({ n: window.__dyPubN || 0, h3: document.querySelector('#publish-page-dialog .dialog-header h3')?.textContent || null, text: (document.getElementById('publish-page-dialog')?.innerText || '').slice(0, 160), html: (document.getElementById('publish-page-dialog')?.innerHTML || '').slice(0, 400) })`);
  d0.errors = pageErrors.slice(-3).map((x) => String(x).slice(0, 300));
  await sleep(400);
  await evalJs(`(() => { window.__dyPubFail = true; return true; })()`);   // the hub hiccups now: the re-read at the answer gets a 502 (the explorer reads by-path itself — armed only now)
  await realClick('#pp-unpub');
  await sleep(1000);
  const r = await evalJs(`({ unpub: !!document.querySelector('#pp-unpub'), title: document.querySelector('#pp-unpub')?.closest('.dialog')?.querySelector('.dialog-header h3')?.textContent || null, said: document.body.innerText.includes('Could not re-check this page'), false: document.body.innerText.includes('unpublished elsewhere'), deleted: window.__dyDel, fx: !!window.__dyFx, ex: !!window.__dyFx?._explorer, root: !!document.getElementById('publish-page-dialog'), forms: [...document.querySelectorAll('.dialog-form')].map((f) => f.id), n: window.__dyPubN || 0 })`);
  r.drawn = drawn; r.d0 = d0;
  check('㉗ Publish page, the re-read at Unpublish gets a 502 ⇒ «Could not re-check this page — try again», the form still the Published page with its Unpublish, nothing deleted (c3ed5f0a: «unpublished elsewhere», the form redrawn as Publish page)', gateOf(r.said) && !r.false && gateOf(r.unpub) && r.deleted === 0, r);
  await evalJs(`(() => { window.fetch = window.__dyPubFetch; delete window.__dyPubFetch; const w = window.__dyFx; if (w) app.wm.closeWindow(w.id); return true; })()`);
  await closeForms(); await sleep(400);
});

// ── ㉘ «from the layer» is captured AT THE PRESS: Browse… in New Session over a remote listing that takes 2.5 s ⇒ the picker is its sheet ON TOP; Browse… again ⇒ raised ──
await step('㉘', async () => {
  await evalJs(`(() => { window.__dyNsFetch = window.fetch; window.fetch = (u, o) => { const s = String((u && u.url) || u); if (/\\/api\\/hosts\\/hx\\/dir-complete/.test(s)) { (window.__dyDc ||= []).push(Math.round(performance.now())); return new Promise((res) => setTimeout(() => res(new Response(JSON.stringify({ listing: { home: '/home/u', machine: 'hx', dirs: { '~': { kids: ['work'] }, '~/work': { kids: [] } }, links: {}, localized: {}, mounts: [] } }), { headers: { 'Content-Type': 'application/json' } })), 3000)); } return window.__dyNsFetch(u, o); }; app.showNewSessionDialog(); return true; })()`);
  await waitFor(`!document.getElementById('dialog-overlay').classList.contains('hidden') && !!document.querySelector('#dialog-new-session .pf-pick')`, 8000);
  await evalJs(`(() => { const s = document.getElementById('input-host'); if (![...s.options].some((o) => o.value === 'hx')) { const o = document.createElement('option'); o.value = 'hx'; o.textContent = 'box-x'; s.appendChild(o); } s.value = 'hx'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await sleep(1500);   // (the machine list lands and sets the select again — the person's pick comes after it)
  const hostSet = await evalJs(`(() => { const s = document.getElementById('input-host'); if (![...s.options].some((o) => o.value === 'hx')) { const o = document.createElement('option'); o.value = 'hx'; o.textContent = 'box-x'; s.appendChild(o); } s.value = 'hx'; s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; })()`);
  await sleep(300);
  await evalJs(`(() => { window.__dyPickAt = 0; window.__dyPickerAt = 0; document.addEventListener('pointerdown', () => { window.__dyPickAt = Math.round(performance.now()); }, { capture: true, once: true }); new MutationObserver((_, mo) => { if (document.querySelector('.dialog.pf-picker')) { window.__dyPickerAt = Math.round(performance.now()); mo.disconnect(); } }).observe(document.body, { childList: true, subtree: true }); return true; })()`);
  await realClick('#dialog-new-session .pf-pick');
  const appeared = await waitFor(`!!document.querySelector('.dialog.pf-picker')`, 10000);
  await sleep(500);
  const g = await evalJs(`(() => { const d = document.querySelector('.dialog.pf-picker'); if (!d) return { picker: false }; const r = d.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60)); return { picker: true, sheet: d.parentElement.classList.contains('form-sheet'), onTop: !!h && !!h.closest('.pf-picker'), focusIn: d.contains(document.activeElement), afterPress: window.__dyPickerAt && window.__dyPickAt ? window.__dyPickerAt - window.__dyPickAt : null, listings: (window.__dyDc || []).map((t) => t - window.__dyPickAt), host: document.getElementById('input-host').value }; })()`);
  g.hostSet = hostSet;
  await shot('28-browse-late');
  check(`㉘ Browse… in New Session over a 3 s remote listing (the picker opened ${g.afterPress} ms after the press) ⇒ it is its SHEET on top, under the pointer (c3ed5f0a: a window BEHIND the New Session sheet, unreachable)`, gateOf(appeared) && gateOf(g.picker) && g.afterPress > 1500 && gateOf(g.sheet) && verdictOf(g.onTop), g);
  await evalJs(`(() => { document.querySelector('#dialog-new-session .pf-pick').click(); return true; })()`);   // the button again (its press is under the sheet: the act itself)
  await sleep(600);
  const a = await evalJs(`({ pickers: document.querySelectorAll('.dialog.pf-picker').length, onTop: (() => { const d = document.querySelector('.dialog.pf-picker'); if (!d) return false; const r = d.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 60)); return !!h && !!h.closest('.pf-picker'); })() })`);
  check('㉘ …Browse… again ⇒ the open picker raised (ONE picker, on top) — never a dead button', a.pickers === 1 && verdictOf(a.onTop), a);
  await evalJs(`(() => { document.querySelector('.dialog.pf-picker .dialog-close')?.click(); return true; })()`);
  await sleep(400);
});

// ── ㉙ a SYSTEM form 1403 ms after a press inside the New Session sheet ⇒ behind (never a sheet over it); ㉚ typing in its name field, then a system form ⇒ behind, the keys stay in the field ──
await step('㉙', async () => {
  await evalJs(`(() => { window.__dyPressAt = 0; document.addEventListener('pointerdown', () => { window.__dyPressAt = performance.now(); }, { capture: true, once: true }); return true; })()`);
  await realClick('#dialog-new-session label');
  const dt = await evalJs(`new Promise((res) => { const wait = Math.max(0, 1403 - (performance.now() - window.__dyPressAt)); setTimeout(() => { const sh = __dy.api().createModalShell({ id: 'sys1', title: 'From the system', kind: 'form', opener: 'system', escapeToClose: true }); sh.body.innerHTML = '<p>news</p>'; res(Math.round(performance.now() - window.__dyPressAt)); }, wait); })`);
  await sleep(400);
  const r = await evalJs(`(() => { const f = document.getElementById('plugin-dyprobe-sys1'); const ns = document.getElementById('dialog-new-session'); const r2 = ns.getBoundingClientRect(); const h = document.elementFromPoint(r2.left + r2.width / 2, r2.top + 30); return { sheet: !!f?.classList.contains('form-sheet'), win: !!f?.closest('.window'), nsOnTop: !!h && !!h.closest('#dialog-new-session') }; })()`);
  check(`㉙ a SYSTEM form ${dt} ms after a press inside the New Session sheet ⇒ BEHIND it (a window), never a sheet over it (c3ed5f0a: a sheet covering New Session)`, dt >= 1300 && !r.sheet && gateOf(r.win) && verdictOf(r.nsOnTop), { dt, ...r });
  await closeForms(); await sleep(300);
});
await step('㉚', async () => {
  await realClick('#input-session-name'); await evalJs(`(() => { const i = document.getElementById('input-session-name'); i.value = ''; return true; })()`);
  await typeText('abc');
  await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'sys2', title: 'Also from the system', kind: 'form', opener: 'system', escapeToClose: true }); sh.body.innerHTML = '<p>news</p>'; return true; })()`);
  await sleep(120);
  await typeText('def');
  await sleep(300);
  const r = await evalJs(`(() => { const f = document.getElementById('plugin-dyprobe-sys2'); return { sheet: !!f?.classList.contains('form-sheet'), win: !!f?.closest('.window'), value: document.getElementById('input-session-name').value, focus: document.activeElement?.id || document.activeElement?.className || null }; })()`);
  await shot('30-typing-system');
  check('㉚ typing in New Session\'s name field, then a SYSTEM form ⇒ behind (no sheet over the field), the keys stay in the field: «abcdef» (c3ed5f0a: a sheet covered the field being typed in)', !r.sheet && gateOf(r.win) && r.value === 'abcdef' && r.focus === 'input-session-name', r);
  await closeForms();
  await evalJs(`(() => { if (window.__dyNsFetch) { window.fetch = window.__dyNsFetch; delete window.__dyNsFetch; } app.hideDialogs?.(); return true; })()`);
  await sleep(500);
});

// ── ㉛ a re-host MOVES the element: a form holding an iframe and a scrolled list, across desktop → phone → desktop ⇒ the iframe loaded ONCE, the list where it was ──
await step('㉛', async () => {
  await evalJs(`(() => { window.__dyLoads = 0; const sh = __dy.api().createModalShell({ id: 'frm', title: 'A page and a list', kind: 'form', escapeToClose: true }); sh.body.innerHTML = '<div class="dy-scr" style="height: 120px; overflow: auto; flex: none"><div style="height: 900px">rows</div></div>'; const f = document.createElement('iframe'); f.className = 'dy-if'; f.style.height = '80px'; f.addEventListener('load', () => { window.__dyLoads++; }); f.srcdoc = '<p>a page</p>'; sh.body.appendChild(f); return true; })()`);
  await waitFor(`window.__dyLoads === 1 && !!document.getElementById('plugin-dyprobe-frm')?.closest('.window')`, 8000);
  await sleep(300);
  await evalJs(`(() => { document.querySelector('#plugin-dyprobe-frm .dy-scr').scrollTop = 150; return true; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await waitFor(`!!document.getElementById('plugin-dyprobe-frm')?.classList.contains('dialog-overlay')`, 8000);
  await sleep(700);
  const ph = await evalJs(`({ loads: window.__dyLoads, scroll: document.querySelector('#plugin-dyprobe-frm .dy-scr')?.scrollTop, sheet: !!document.getElementById('plugin-dyprobe-frm')?.classList.contains('form-sheet') })`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await waitFor(`!!document.getElementById('plugin-dyprobe-frm')?.closest('.window')`, 10000);
  await sleep(800);
  const dk = await evalJs(`({ loads: window.__dyLoads, scroll: document.querySelector('#plugin-dyprobe-frm .dy-scr')?.scrollTop, win: !!document.getElementById('plugin-dyprobe-frm')?.closest('.window') })`);
  check('㉛ a form holding an iframe and a scrolled list, desktop → phone → desktop ⇒ re-hosted each way, the iframe loaded ONCE and the list still at 150 (c3ed5f0a: loads 1 → 2 → 3, scrollTop 150 → 0)', gateOf(ph.sheet) && gateOf(dk.win) && ph.loads === 1 && dk.loads === 1 && Math.round(ph.scroll) === 150 && Math.round(dk.scroll) === 150, { ph, dk });
  await closeForms(); await sleep(300);
});

// ── ㉜ the phone (390 × 844) with the on-screen keyboard up (a 400 px visual viewport) ⇒ a sheet's foot (Save) stays above it ──
await step('㉜', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(900);
  await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'kb', title: 'A form on the phone', kind: 'form', escapeToClose: true }); sh.body.innerHTML = '<label>Name <input class="dy-kb-in"></label><div style="height: 520px; flex: none">a long list</div>'; const foot = document.createElement('div'); foot.className = 'dialog-footer'; const go = document.createElement('button'); go.className = 'btn-create dy-kb-go'; go.textContent = 'Save'; foot.append(go); sh.dialog.appendChild(foot); return true; })()`);
  await waitFor(`!!document.getElementById('plugin-dyprobe-kb')?.classList.contains('dialog-overlay')`, 8000);
  await sleep(400);
  const before = await evalJs(`Math.round(document.querySelector('#plugin-dyprobe-kb .dy-kb-go').getBoundingClientRect().bottom)`);
  await evalJs(`(() => { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => 400 }); window.visualViewport.dispatchEvent(new Event('resize')); return true; })()`);
  await sleep(700);
  const r = await evalJs(`(() => { const go = document.querySelector('#plugin-dyprobe-kb .dy-kb-go'), b = go.getBoundingClientRect(); return { kbOpen: document.documentElement.classList.contains('vs-kb-open'), inset: getComputedStyle(document.documentElement).getPropertyValue('--kb-inset').trim(), top: Math.round(b.top), bottom: Math.round(b.bottom) }; })()`);
  await shot('32-keyboard');
  check('㉜ the phone with a 400 px visual viewport (the keyboard up) ⇒ the sheet\'s Save stays above the keyboard (c3ed5f0a: 744–770, under it)', gateOf(r.kbOpen) && r.bottom <= 400 && r.top >= 0, { before, ...r });
  await evalJs(`(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); return true; })()`);
  await closeForms();
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(800);
});

// ── ㉝ Reach & policy re-opened for the same conversation ⇒ RAISED, its broadcast handlers +0 (the real showReachDialog) ──
await step('㉝', async () => {
  await evalJs(`(() => { window.__dyReFetch = window.fetch; window.fetch = (u, o) => { const s = String((u && u.url) || u); if (/\\/api\\/channels\\/lark\\/c-dy(\\?|$)/.test(s) && (!o || !o.method || o.method === 'GET')) return Promise.resolve(new Response(JSON.stringify({ conversation: { adapterId: 'lark', id: 'c-dy', title: 'ops', policy: null, reach: { entries: [], requests: [] } } }), { headers: { 'Content-Type': 'application/json' } })); return window.__dyReFetch(u, o); }; return true; })()`);
  const h0 = await evalJs(HANDLERS);
  await evalJs(`(() => { __dyProbe.showReachDialog(app, { adapterId: 'lark', id: 'c-dy', title: 'ops' }); return true; })()`);
  await waitFor(`!!document.getElementById('chan-reach-dialog')`, 8000);
  await sleep(500);
  const h1 = await evalJs(HANDLERS);
  await evalJs(`(() => { __dyProbe.showReachDialog(app, { adapterId: 'lark', id: 'c-dy', title: 'ops' }); return true; })()`);
  await sleep(800);
  const h2 = await evalJs(HANDLERS);
  const roots = await evalJs(`document.querySelectorAll('#chan-reach-dialog').length`);
  await evalJs(`(() => { document.querySelector('#chan-reach-dialog .dialog-close')?.click(); return true; })()`);
  await sleep(500);
  const h3 = await evalJs(HANDLERS);
  check('㉝ Reach & policy re-opened for the same conversation ⇒ RAISED (one dialog) and the broadcast handlers +0; closed ⇒ back to where they were (c3ed5f0a: +1 per re-open, re-fetching into a detached body)', h1 > h0 && h2 === h1 && roots === 1 && h3 === h0, { h0, h1, h2, h3, roots });
  await evalJs(`(() => { window.fetch = window.__dyReFetch; delete window.__dyReFetch; return true; })()`);
});

// ── ㉝ b–h (主开发 r18451) WHAT THE PERSON SET IN Reach & policy STANDS OVER A PUSH, by real presses and keys; the release's dialog beside each as the red copy ──
await step('㉝ b–h', async () => {
  // the page's own world for this dialog: its conversation, its roster, its socket (the hub's broadcasts would write over a planted roster)
  await evalJs(`(() => {
    const json = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
    const rp = window.__rp = { real: window.fetch, H: [] };
    rp.reset = () => {
      Object.assign(rp, { H: [], asked: 0, answered: 0, sent: [], refuse: false, holdGet: 0, holdPut: false, held: [] });
      rp.conv = { adapterId: 'lark', id: 'c-rp', title: 'ops', policy: { mode: 'review', source: 'conversation', declared: 'review', inherits: { mode: 'review', source: 'account' } }, reach: { entries: [], requests: [] } };
      rp.app = { settings: app.settings, ws: { onGlobal: (h) => rp.H.push(h), offGlobal: (h) => { rp.H = rp.H.filter((x) => x !== h); } },
        sidebar: { _webuiSessions: [{ id: 'w1', backendSessionId: 'dy-ann', name: 'Ann', cwd: '/x/a', backend: 'claude' }, { id: 'w2', backendSessionId: 'dy-bo', name: 'Bo', cwd: '/x/b', backend: 'claude' }], _tasks: [{ id: 'dy-g1', title: 'Ops team' }] } };
      document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove());
    };
    rp.say = (m) => { for (const h of [...rp.H]) h(m); };
    rp.push = () => rp.say({ type: 'channels-updated', partial: true, changedKeys: ['lark/c-rp'] });
    rp.entry = (id, name) => ({ id: 'e-' + id, principal: { kind: 'agent', id, name }, level: 'visible', origin: 'user' });
    rp.group = (level) => ({ id: 'e-g1', principal: { kind: 'group', id: 'dy-g1', name: 'Ops team' }, level, origin: 'user' });
    rp.toasts = () => [...document.querySelectorAll('#global-toasts .global-toast-body')].map((x) => x.textContent).filter((w) => !/started listening on ports? /.test(w));   // (what another program on this computer opened meanwhile is no word of the form)
    rp.read = () => { const d = document.getElementById('chan-reach-dialog'); const q = (s) => d && d.querySelector(s); return d && {
      who: q('.chan-reach-add .pp-trigger-name')?.textContent, level: q('.chan-reach-add select')?.value, policy: q('.chan-policy-pick')?.value, rows: [...d.querySelectorAll('.chan-reach-row')].map((x) => x.dataset.grant),
      stays: { add: q('.chan-reach-add')?.dataset.dyWas === '1', policy: q('.chan-policy-pick')?.dataset.dyWas === '1', row: q('.chan-reach-row')?.dataset.dyWas === '1' }, asked: rp.asked, answered: rp.answered, sent: rp.sent.slice(), toasts: rp.toasts() }; };
    rp.mark = () => { for (const s of ['.chan-reach-add', '.chan-policy-pick', '.chan-reach-row']) { const e = document.querySelector('#chan-reach-dialog ' + s); if (e) e.dataset.dyWas = '1'; } return true; };
    window.fetch = (u, o) => {
      const p = String((u && u.url) || u), m = (o && o.method) || 'GET';
      if (!p.includes('/api/channels/lark/c-rp')) return rp.real(u, o);
      if (m === 'GET') {
        rp.asked++;
        const text = JSON.stringify({ conversation: rp.conv });
        const answer = () => { rp.answered++; return new Response(text, { headers: { 'Content-Type': 'application/json' } }); };
        return rp.holdGet > 0 && rp.holdGet-- ? new Promise((res) => rp.held.push(() => res(answer()))) : Promise.resolve(answer());
      }
      rp.sent.push({ to: p.split('c-rp')[1], ...JSON.parse(o.body) });
      const said = json(rp.refuse ? { error: 'refused by the scene', code: 'scene' } : { ok: true });
      return rp.holdPut ? new Promise((res) => rp.held.push(() => res(said))) : Promise.resolve(said);
    };
    return true; })()`);
  const D = '#chan-reach-dialog ', read = () => evalJs('__rp.read()'), push = async (change = '') => { const n = await evalJs(`(() => { const c = __rp.conv; ${change} const was = __rp.answered; __rp.push(); return was; })()`); await waitFor(`__rp.answered > ${n}`, 5000); await sleep(250); };
  // a press that did not land, or an answer that was not held, is said by name with the form's own line; the scene goes on
  let missed = []; const press = async (sel) => { const hit = await realClick(sel); if (!hit) missed.push(`${sel}: ${(realClick.lastMiss && realClick.lastMiss.why) || 'no such element'}`); return hit; };
  const pick = async (k) => (await press(`${D}.chan-reach-add .pp-trigger`)) && (await waitFor(`(() => { const r = document.querySelector('.pp-pop .pp-row[data-key="${k}"]'); return !!r && getComputedStyle(r).visibility === 'visible'; })()`, 5000)) && await press(`.pp-pop .pp-row[data-key="${k}"]`);   // (the list is hidden until its first drawn frame)
  const letGo = async () => { const was = await evalJs('(() => { const a = __rp.held.shift(); if (a) a(); return !!a; })()'); if (!was) missed.push('nothing was held'); return was; };
  const down = async (s) => { await evalJs(`(() => { document.querySelector(${J(D + s)}).focus(); return true; })()`); await key('ArrowDown', 'ArrowDown', 40); };
  const grant = async () => { const hit = await press(`${D}.chan-reach-add .mounts-btn-primary`); await sleep(250); return hit; };
  const seen = {};
  for (const form of ['showReachRelease', 'showReachDialog']) {
    const s = seen[form] = {}; missed = s.missed = [];
    const open = async () => { await evalJs(`(() => { document.querySelector('${D}.dialog-close')?.click(); return true; })()`); await closeForms(); await evalJs(`(() => { __rp.reset(); __dyProbe.${form}(__rp.app, { adapterId: 'lark', id: 'c-rp', title: 'ops' }); return true; })()`); await waitFor(`!!document.querySelector('${D}.chan-reach-add .pp-trigger')`, 8000); await sleep(500); };
    // b: whom and the level, a push that changes the list, Grant
    await open(); s.bPicked = await pick('agent:dy-ann'); await down('.chan-reach-add select'); s.b0 = await read(); await evalJs('__rp.mark()');
    await push(`c.reach.entries = [__rp.entry('dy-cy', 'Cy')];`); s.b1 = await read(); s.bGrant = await grant(); s.b2 = await read();
    if (form === 'showReachDialog') await shot('33b-reach-pick-stands');
    // c: a push that says nothing new leaves every part where it is
    await evalJs('__rp.mark()'); await push(); s.c = await read();
    // d: the picked group has left the list
    await open(); s.dPicked = await pick('group:dy-g1'); s.d0 = await read(); await evalJs(`(() => { __rp.app.sidebar._tasks = [{ id: 'dy-g1', title: 'Ops team', archived: true }]; __rp.say({ type: 'active-sessions' }); return true; })()`); await sleep(300); s.d1 = await read(); s.dGrant = await grant(); s.d2 = await read();
    s.dOffers = (await press(`${D}.chan-reach-add .pp-trigger`)) && (await waitFor(`!!document.querySelector('.pp-pop .pp-row')`, 5000)) && await evalJs(`[...document.querySelectorAll('.pp-pop .pp-row')].map((x) => x.dataset.key)`);
    // d too: the picked agent's conversation has ended
    await open(); s.d3Picked = await pick('agent:dy-ann'); await evalJs(`(() => { __rp.app.sidebar._webuiSessions = __rp.app.sidebar._webuiSessions.filter((x) => x.name !== 'Ann'); __rp.say({ type: 'active-sessions' }); return true; })()`); await sleep(300); s.d3 = await read(); await grant(); s.d4 = await read();
    // e: somebody else picked while a grant is on its way
    await open(); await pick('agent:dy-ann'); await evalJs('(() => { __rp.holdPut = true; return true; })()'); await grant(); s.ePicked = await pick('agent:dy-bo'); s.e0 = await read(); await letGo(); await waitFor(`__rp.toasts().includes('Reach granted')`, 5000); await sleep(200); s.e1 = await read();
    // f: a policy the hub refuses
    await open(); await evalJs('(() => { __rp.refuse = true; return true; })()'); s.f0 = await read(); await down('.chan-policy-pick'); await waitFor('__rp.toasts().length > 0', 5000); await sleep(250); s.f1 = await read();
    // g: two answers, the older one last
    await open(); await evalJs(`(() => { __rp.holdGet = 1; __rp.conv.reach.entries = [__rp.entry('dy-cy', 'Cy')]; __rp.push(); return true; })()`); await push(`c.reach.entries = [];`); s.g0 = await read(); await letGo(); await sleep(400); s.g1 = await read();
    // h: a policy saved, its news here before its answer; then a push that says nothing new
    await open(); await evalJs('(() => { __rp.holdPut = true; return true; })()'); await down('.chan-policy-pick'); await push(`c.policy = { ...c.policy, mode: 'direct', declared: 'direct' };`); await letGo(); await waitFor(`__rp.toasts().includes('Policy saved')`, 5000); await sleep(200); await evalJs('__rp.mark()'); await push(); s.h = await read();
    // m (r18502): «this group only» pressed when the level has moved since its row was drawn, no push of it here yet; then a row that is gone
    const only = async (now) => { await open(); await push(`c.reach.entries = [__rp.group('visible')];`); await evalJs(`(() => { __rp.conv.reach.entries = ${now}; return true; })()`); await press(`${D}.chan-reach-only`); await waitFor('__rp.sent.length + __rp.toasts().length > 0', 5000); await sleep(250); return read(); };
    s.m = await only(`[__rp.group('requestable')]`); s.m2 = await only('[]'); s.m2Free = await evalJs(`document.querySelector('${D}.chan-reach-only')?.disabled === false`);
    // n (r18502): three rows more by a push: where Grant stands
    const at = () => evalJs(`(() => { const top = (s) => document.querySelector('${D}' + s).getBoundingClientRect().top; return Math.round(top('.chan-reach-add .mounts-btn-primary') - top('.dialog')); })()`);   // in the dialog: a centred sheet moves as a whole when it grows
    await open(); s.n0 = await at(); await push(`c.reach.entries = ['Cy', 'Di', 'Ed'].map((x) => __rp.entry('dy-' + x, x));`); s.n1 = await at(); s.nRows = (await read()).rows.length;
    if (form === 'showReachDialog') await shot('33n-reach-grant-stands');
    console.log(`  ㉝ b–h ${form}: ` + J(s));
  }
  check('㉝ b–h premise, both forms: every press landed and every answer the scene held was held', [seen.showReachDialog, seen.showReachRelease].every((s) => s.missed.length === 0), { N: seen.showReachDialog.missed, O: seen.showReachRelease.missed });
  const N = seen.showReachDialog, O = seen.showReachRelease, ann = (x, level) => x.length === 1 && x[0].to === '/reach' && x[0].principal.kind === 'agent' && x[0].principal.id === 'dy-ann' && x[0].level === level;
  check('㉝b premise, both forms: Ann picked and «may request» set by the person, then a push that changes the list (one row more), then Grant pressed', [N, O].every((s) => verdictOf(s.bPicked) && verdictOf(s.bGrant) && s.b0.who === 'Ann' && s.b0.level === 'requestable' && s.b0.rows.length === 0 && J(s.b1.rows) === J(['e-dy-cy']) && s.b2.sent.length === 1), { N: [N.b0, N.b1, N.b2], O: [O.b0, O.b1, O.b2] });
  check('㉝b whom and the level stand over the push, and Grant sends them as they stood', N.b1.who === 'Ann' && N.b1.level === 'requestable' && gateOf(N.b1.stays.add) && ann(N.b2.sent, 'requestable'), { read: N.b1, sent: N.b2.sent });
  check('㉝b RED, the release\'s dialog: the level the person set is gone after the push, and Grant sends the other one', O.b1.who === 'Ann' && O.b1.level === 'visible' && !O.b1.stays.add && ann(O.b2.sent, 'visible'), { read: O.b1, sent: O.b2.sent });
  check('㉝b granted ⇒ the picker is empty again and the level stays as set', N.b2.who === 'Grant reach to…' && N.b2.level === 'requestable' && N.b2.toasts.includes('Reach granted'), N.b2);
  check('㉝c a push that says nothing new (it was read and answered) leaves the policy, the list and the grant\'s row where they are; RED: the release makes all three anew', [N, O].every((s) => s.c.answered > s.b2.answered) && [N.c.stays.add, N.c.stays.policy, N.c.stays.row].every((x) => x === true) && [O.c.stays.add, O.c.stays.policy, O.c.stays.row].every((x) => x === false), { N: N.c, O: O.c });
  check('㉝d whoever was picked and has left the list since: still named on the button, Grant sends nothing and says so by name, and the pick is empty', gateOf(N.dPicked) && gateOf(N.dGrant) && N.d0.who === 'Ops team' && N.d1.who === 'Ops team' && N.d2.sent.length === 0 && N.d2.toasts.some((x) => x.includes('Ops team is not in the list any more')) && N.d2.who === 'Grant reach to…' && [N, O].every((s) => Array.isArray(s.dOffers) && s.dOffers.includes('agent:dy-ann') && !s.dOffers.includes('group:dy-g1')), { d1: N.d1, d2: N.d2, offers: N.dOffers });
  check('㉝d an agent picked whose conversation has ended since: named, nothing sent, the pick empty (as the release\'s dialog, whose words name nobody)', [N, O].every((s) => verdictOf(s.d3Picked) && s.d4.sent.length === 0 && s.d4.toasts.length === 1) && N.d3.who === 'Ann' && N.d4.toasts[0].includes('Ann is not in the list any more') && N.d4.who === 'Grant reach to…' && !O.d4.toasts[0].includes('Ann'), { N: [N.d3, N.d4], O: [O.d3, O.d4] });
  check('㉝d RED, the release\'s dialog: the grant goes out to a group the list no longer has', O.d2.sent.length === 1 && O.d2.sent[0].principal.id === 'dy-g1', O.d2.sent);
  check('㉝e somebody picked while a grant is on its way stands when its answer comes; RED: the release empties the pick', gateOf(N.ePicked) && N.e0.who === 'Bo' && [N, O].every((s) => !s.e0.toasts.includes('Reach granted') && s.e1.toasts.includes('Reach granted')) && N.e1.who === 'Bo' && ann(N.e1.sent, 'visible') && gateOf(O.ePicked) && O.e0.who === 'Bo' && O.e1.who === 'Grant reach to…', { N: [N.e0.who, N.e1.who], O: [O.e0.who, O.e1.who], sent: N.e1.sent });
  check('㉝f a policy the hub refused is not left standing in its box; RED: the release leaves it', [N, O].every((s) => s.f0.policy === 'review' && s.f1.sent.length === 1 && s.f1.sent[0].mode === 'direct') && N.f1.policy === 'review' && O.f1.policy === 'direct', { N: N.f1, O: O.f1 });
  check('㉝g an answer that comes after a newer one is not drawn over it; RED: the release draws the older list', [N, O].every((s) => s.g0.rows.length === 0 && s.g1.answered === s.g0.answered + 1) && N.g1.rows.length === 0 && J(O.g1.rows) === J(['e-dy-cy']), { N: N.g1, O: O.g1 });
  check('㉝h a policy whose news came before its answer is drawn once: the push after it leaves the row where it is; RED: the release makes it anew', [N, O].every((s) => s.h.policy === 'direct' && s.h.sent.length === 1 && s.h.toasts.includes('Policy saved')) && gateOf(N.h.stays.policy) && O.h.stays.policy === false, { N: N.h, O: O.h });
  const only = (x, level) => x.length === 1 && x[0].to === '/reach' && x[0].principal.id === 'dy-g1' && x[0].principal.only === true && x[0].level === level;
  check('㉝m «this group only» keeps the level that stands at the press, not the one its row was drawn with; RED: the release writes the older one back', only(N.m.sent, 'requestable') && only(O.m.sent, 'visible'), { N: N.m.sent, O: O.m.sent });
  check('㉝m …pressed on a row that is gone by then: said by name, nothing sent, the switch free again; RED: the release grants it anew', N.m2.sent.length === 0 && N.m2.toasts.some((x) => x.includes('Ops team is not in this list any more')) && gateOf(N.m2Free) && only(O.m2.sent, 'visible'), { N: [N.m2.sent, N.m2.toasts, N.m2Free], O: O.m2.sent });
  check(`㉝n a list that grows does not move Grant (${N.n0} → ${N.n1}); RED: the release pushes it down (${O.n0} → ${O.n1})`, [N, O].every((s) => s.nRows === 3) && Math.abs(N.n1 - N.n0) <= 1 && O.n1 > O.n0 + 20, { N: [N.n0, N.n1, N.nRows], O: [O.n0, O.n1, O.nRows] });
  await evalJs(`(() => { document.querySelector('${D}.dialog-close')?.click(); return true; })()`); await closeForms(); await sleep(300);
  await evalJs(`(() => { window.fetch = __rp.real; delete window.__rp; return true; })()`);
});

// ── ㉝ i–l (主开发 r18451) FOUR MORE EDITORS A PUSH OR A LATE ANSWER DREW OVER, by real presses and typing; the release's file beside each as the red copy ──
await step('㉝ i–l', async () => {
  // the page's own world for these forms: their routes answered here, an answer held where the scene says so
  await evalJs(`(() => {
    const ty = window.__ty = { real: window.fetch };
    ty.reset = () => {
      Object.assign(ty, { H: [], sent: [], asked: {}, answered: {}, hold: null, late: null, slow: null, told: (j) => j, held: [], dead: false });
      ty.app = { settings: app.settings, wm: app.wm, isMobile: false, ws: { onGlobal: (h) => { ty.H.push(h); return () => {}; }, offGlobal: (h) => { ty.H = ty.H.filter((x) => x !== h); } }, sidebar: { _tasks: [], _webuiSessions: [], _allSessions: [] } };
      ty.job = { id: 'job-ty1', kind: 'service', name: 'deploy', state: 'awaiting-user', createdAt: Date.now() - 60000, owner: { groups: [] }, access: { view: 'all', control: 'all' }, memoryMb: 4096, memorySource: 'default', context: { payload: 'the words of the ask' }, ports: [],
        interaction: { pending: { version: 1, panel: { title: 'Where to', blocks: [{ type: 'input', id: 'where', label: 'Which machine' }, { type: 'choice', id: 'how', label: 'How', options: ['slow', 'fast'] }, { type: 'checkbox', id: 'sure', label: 'Really' }, { type: 'buttons', options: [{ id: 'go', label: 'Go', style: 'primary' }] }] } } } };
      ty.jobs = [ty.job];
      ty.machines = ty.fresh = [{ hostId: 'local' }];
      ty.browsers = [{ id: 'chromium', buildChoice: true, control: { ok: true } }, { id: 'cdp', control: { ok: true } }];
      ty.clones = [{ id: 'p-work', label: 'Work', state: 'stopped' }, { id: 'p-shop', label: 'Shop', state: 'stopped' }];
      document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove());
    };
    ty.say = (m) => { for (const h of [...ty.H]) h(m); };
    ty.toasts = () => [...document.querySelectorAll('#global-toasts .global-toast-body')].map((x) => x.textContent).filter((w) => !/started listening on ports? /.test(w));
    const answers = (p, fresh, heads) => {
      if (p === '/api/user-state') return {};
      if (p === '/api/jobs') return { jobs: heads ? ty.jobs.map(ty.told) : ty.jobs, archivedCount: 0 };
      if (p === '/api/jobs/' + ty.job.id) return { job: ty.job };
      if (p === '/api/jobs-escapes') return { systemd: [], crontab: [] };
      if (p === '/api/desktop/apps/adopt-prefill') return { ok: true, label: 'Read by the machine', launch: [{ id: 'open', label: 'Open', exec: '/opt/x/run', args: [] }], remove: { exec: '/opt/x/away', args: [] }, witness: 'its own menu' };
      if (p === '/api/browser/providers') return { providers: ty.browsers };
      if (p === '/api/desktop/machines') return { machines: fresh ? ty.fresh : ty.machines };
      if (p === '/api/browser/clone-sources') return { sources: ty.clones };
      if (p === '/api/browser/builds') return { listing: { ok: true, builds: [] } };
      return null;
    };
    window.fetch = (u, o) => {
      const url = new URL(String((u && u.url) || u), location.origin), p = url.pathname, m = (o && o.method) || 'GET', a = ty.on ? answers(p, url.searchParams.has('fresh'), url.searchParams.has('heads')) : null;
      if (ty.dead && m !== 'GET') return Promise.reject(new TypeError('the scene: no hub'));
      if (ty.on && m !== 'GET' && /^\\/api\\/(jobs|browser|desktop|user-state)/.test(p)) { const body = JSON.parse(o.body || '{}'), mb = parseInt(body.value, 10) * 1024 || 4096; ty.sent.push({ to: p, ...body }); if (ty.next) { const a = JSON.stringify(ty.next); ty.next = null; return Promise.resolve(new Response(a, { headers: { 'Content-Type': 'application/json' } })); } const said = () => new Response(JSON.stringify(/\\/profiles$/.test(p) ? { error: 'refused by the scene', code: 'scene' } : { ok: true, memoryMb: mb, memoryAskedMb: mb, memorySource: 'job' }), { headers: { 'Content-Type': 'application/json' } }); return ty.slow === p ? new Promise((res) => ty.held.push(() => res(said()))) : Promise.resolve(said()); }
      if (ty.refuse && m === 'POST' && p === '/api/settings') { const no = () => new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } }); return ty.refuse === 'later' ? new Promise((res) => ty.held.push(() => res(no()))) : Promise.resolve(no()); }
      if (ty.late === p) return new Promise((res) => ty.held.push(() => res(ty.real(u, o))));   // the hub's own answer, later
      if (!a) return ty.real(u, o);
      ty.asked[p] = (ty.asked[p] || 0) + 1;
      const text = JSON.stringify(a), answer = () => { ty.answered[p] = (ty.answered[p] || 0) + 1; return new Response(text, { headers: { 'Content-Type': 'application/json' } }); };
      return ty.hold === p ? new Promise((res) => ty.held.push(() => res(answer()))) : Promise.resolve(answer());
    };
    return true; })()`);
  const focusKept = (sel) => evalJs(`(() => { const e = document.querySelector(${J(sel)}); return !!e && e === document.activeElement; })()`);
  const val = (sel) => evalJs(`document.querySelector(${J(sel)})?.value ?? null`);
  let missed = []; const press = async (sel) => { const hit = await realClick(sel); if (!hit) missed.push(`${sel}: ${(realClick.lastMiss && realClick.lastMiss.why) || 'no such element'}`); return hit; };   // said by name, the scene goes on
  const seen = {};
  for (const form of ['release', 'tree']) {
    const s = seen[form] = {}, N = form === 'tree'; missed = s.missed = [];
    await evalJs(`(() => { __ty.reset(); __ty.on = true; return true; })()`);
    // ── i: a job's card in the rail's list: an answer typed while another job's news comes, then sent
    const BOX = '#dy-ty-rail ';
    const draw = `(() => { document.getElementById('dy-ty-rail')?.remove(); const c = document.createElement('div'); c.id = 'dy-ty-rail'; c.className = 'rail-panel rail-panel-jobs'; c.style.cssText = 'position:fixed;right:20px;top:60px;width:420px;height:560px;overflow:auto;z-index:99999;background:var(--bg-main)'; document.body.appendChild(c); __dyProbe.${N ? 'openJobsWindow' : 'openJobsRelease'}.renderRail(__ty.app, c); return true; })()`;
    // a push, as the rail takes it: the panel that stands draws its list anew (the release: a new panel in its place)
    const push = async (change = '') => {
      await evalJs(`(() => { ${change} document.querySelectorAll('${BOX}.jobs-sec-head').forEach((x) => { x.dataset.dyOld = '1'; }); const c = document.getElementById('dy-ty-rail'); if (c._jobsRedraw && ${N}) c._jobsRedraw(); else ${draw}; return true; })()`);
      const drawn = await waitFor(`!!document.querySelector('${BOX}.jobs-sec-head') && !document.querySelector('${BOX}.jobs-sec-head[data-dy-old]') && !!document.querySelector('${BOX}.jobs-inline-panel input')`, 8000); await sleep(250); return drawn;
    };
    const IN = BOX + '.jobs-inline-panel input:not([type=checkbox])', MEM = BOX + '.jobs-memory-input', GO = BOX + '.jobs-inline-panel .jobs-btn-ok';
    await evalJs(draw); await waitFor(`!!document.querySelector('${BOX}.jobs-card')`, 8000);
    s.iOpen = await press(BOX + '.jobs-card .jobs-name') && await waitFor(`!!document.querySelector(${J(IN)})`, 8000);
    s.iIn = await press(IN); await typeText('the one ');
    await evalJs(`(() => { document.querySelector(${J(IN)}).dataset.dyWas = '1'; return true; })()`);
    s.iPush = await push(`__ty.jobs = [{ ...__ty.job, id: 'job-ty0', name: 'another', interaction: null, state: 'up' }, __ty.job];`);
    s.iRows = await evalJs(`[...document.querySelectorAll('${BOX}.jobs-card')].map((x) => x.dataset.job)`); s.iFocus = await focusKept(IN); await typeText('upstairs'); s.iWords = await val(IN); s.iSame = await evalJs(`document.querySelector(${J(IN)}).dataset.dyWas === '1'`);
    if (N) await shot('33i-job-answer-stands');
    // …the choice and the tick set, the focus elsewhere, one more push: drawn anew, with what was set
    await evalJs(`(() => { const x = document.querySelector('${BOX}.jobs-inline-panel select'); x.focus(); return true; })()`); await key('ArrowDown', 'ArrowDown', 40); await press(BOX + '.jobs-inline-panel input[type=checkbox]');
    await evalJs('(() => { document.activeElement.blur(); return true; })()'); s.iPush2 = await push(`__ty.jobs = [__ty.job];`);
    s.iGo = await press(GO); await waitFor('__ty.sent.length > 0', 5000); s.iSent = await evalJs('__ty.sent.splice(0)');
    // the memory bound typed, not set yet
    await push(); s.mIn = await press(MEM); await key('End', 'End', 35); await evalJs(`(() => { document.querySelector(${J(MEM)}).select(); return true; })()`); await typeText('8G'); await evalJs('(() => { document.activeElement.blur(); return true; })()'); await push(); s.mWords = await val(MEM);
    s.mGo = await press(BOX + '.jobs-memory .jobs-btn'); await sleep(400); s.mSent = await evalJs('__ty.sent.splice(0)');
    // …a bound typed and typed back, then another device's: the box shows that one
    await push(); await press(MEM); await typeText('9'); await key('Backspace', 'Backspace', 8); s.bBack = await val(MEM); await evalJs('(() => { document.activeElement.blur(); return true; })()');
    await push(`__ty.job = { ...__ty.job, memoryMb: 16384, memoryAskedMb: 16384, memorySource: 'job' }; __ty.jobs = [__ty.job];`); s.bNew = await val(MEM); await push(`__ty.job = { ...__ty.job, memoryMb: 4096, memoryAskedMb: undefined, memorySource: 'default' }; __ty.jobs = [__ty.job];`);
    // …no hub behind the press: it is said, and what was typed stands
    await push(); await press(IN); await typeText('kept'); await evalJs(`(() => { __ty.dead = true; document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); const c = document.getElementById('dy-ty-rail'); __ty.saw = false; new MutationObserver(() => { if (c.textContent.includes('Submitted')) __ty.saw = true; }).observe(c, { childList: true, subtree: true }); return true; })()`);
    s.xGo = await press(GO); await sleep(500); s.x = { words: await val(IN), toasts: await evalJs('__ty.toasts()'), submitted: await evalJs('__ty.saw') };   // (said for a moment: the list is drawn anew behind it)
    if (N) { await press(MEM); await evalJs(`(() => { document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); document.querySelector(${J(MEM)}).select(); return true; })()`); await typeText('6G'); s.xSet = await press(BOX + '.jobs-memory .jobs-btn'); await sleep(500); await evalJs('(() => { document.activeElement.blur(); return true; })()'); await push(); s.xMem = { bound: await val(MEM), words: await val(IN), toasts: await evalJs('__ty.toasts()') }; }
    await evalJs(`(() => { __ty.dead = false; document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
    // …a job whose content was cleared once, and that asks again: its answer stands over a push as any other's
    await push(`__ty.job = { ...__ty.job, clearedAt: 1000 }; __ty.jobs = [__ty.job];`); s.oIn = await press(IN); await typeText('after '); s.oPush = await push(); s.oFocus = await focusKept(IN); await typeText('the clear'); s.oWords = await val(IN);
    s.o2Push = await push(`__ty.job = { ...__ty.job, reclearedAt: 2000 }; __ty.jobs = [__ty.job];`); s.o2 = await val(IN);   // cleared once more, with no new words in the record: the later stamp alone says so
    // …a question that went unanswered (a list drawn with none open), and later one of the same words: its box is empty
    await press(IN); await typeText('old code'); await evalJs('(() => { document.activeElement.blur(); return true; })()'); const asks = await evalJs('JSON.stringify(__ty.job.interaction)');
    const drawnWith = async (js, want) => { await evalJs(`(() => { ${js}; __ty.jobs = [__ty.job]; const c = document.getElementById('dy-ty-rail'); if (c._jobsRedraw && ${N}) c._jobsRedraw(); else ${draw}; return true; })()`); const ok = await waitFor(`!!document.querySelector('${BOX}.jobs-card .jobs-meta') && !!document.querySelector(${J(IN)}) === ${want}`, 8000); await sleep(250); return ok; };
    s.qGone = await drawnWith(`__ty.job = { ...__ty.job, interaction: null, pendingPanel: false }`, false); s.qNew = await drawnWith(`__ty.job = { ...__ty.job, interaction: ${asks}, pendingPanel: true }; __ty.job.interaction.pending.version = 7`, true); s.qWords = await val(IN); s.qBefore = await evalJs(`document.querySelector('${BOX}.jobs-inline-panel .jobs-payload')?.textContent ?? null`);
    // a cleared job's words leave the page, also from under the hand
    // …and at once: the clear's news is here, the list has not answered yet
    const words = () => evalJs(`(() => { const x = document.querySelector('#dy-ty-rail').textContent; return { ask: x.includes('the words of the ask'), panel: x.includes('Where to'), cards: document.querySelectorAll('${BOX}.jobs-card').length }; })()`);
    await press(IN); await typeText('x'); s.clearedBefore = await words(); await evalJs(`(() => { __ty.hold = '/api/jobs'; const c = document.getElementById('dy-ty-rail'); if (c._jobsRedraw && ${N}) c._jobsRedraw(['job-ty1']); else ${draw}; return true; })()`); await sleep(200); s.clearedNow = await words();
    await evalJs(`(() => { __ty.hold = null; for (const go of __ty.held.splice(0)) go(); return true; })()`); await sleep(400); await press(IN); await typeText('x');
    await evalJs(`(() => { __ty.job = { ...__ty.job, clearedAt: Date.now(), name: '', context: null, interaction: null }; __ty.jobs = [__ty.job]; document.querySelectorAll('${BOX}.jobs-sec-head').forEach((x) => { x.dataset.dyOld = '1'; }); const c = document.getElementById('dy-ty-rail'); if (c._jobsRedraw && ${N}) c._jobsRedraw(); else ${draw}; return true; })()`);
    await waitFor(`!!document.querySelector('${BOX}.jobs-sec-head') && !document.querySelector('${BOX}.jobs-sec-head[data-dy-old]')`, 8000); await sleep(400);
    s.cleared = await words();
    await evalJs(`(() => { document.getElementById('dy-ty-rail').remove(); return true; })()`);
    // …the same answer in its own window (a page with no rail)
    await evalJs(`(() => { __ty.reset(); const w = __dyProbe.${N ? 'openInteractWindow' : 'openInteractRelease'}(__ty.app, 'job-ty1', { forceWindow: true }); w.element.dataset.dyTy = '1'; return true; })()`);
    const WIN = '[data-dy-ty] input:not([type=checkbox])'; await waitFor(`!!document.querySelector(${J(WIN)})`, 8000); s.wIn = await press(WIN); await typeText('the one ');
    await evalJs(`(() => { const n = __ty.answered['/api/jobs/job-ty1']; __ty.was = n; __ty.say({ type: 'jobs-updated', id: 'job-ty1' }); return true; })()`); s.wRead = await waitFor(`__ty.answered['/api/jobs/job-ty1'] > __ty.was`, 5000); await sleep(300); await typeText('upstairs'); s.wWords = await val(WIN);
    // …and the job asks anew (another panel): its boxes are empty, what was typed for the one before stands over them to read
    s.wTick = await press('[data-dy-ty] input[type=checkbox]'); await evalJs(`(() => { const j = JSON.parse(JSON.stringify(__ty.job)); j.interaction.pending.version = 2; j.interaction.pending.panel.blocks.unshift({ type: 'checkbox', id: 'more', label: 'Asked again' }); __ty.job = j; __ty.say({ type: 'jobs-updated', id: 'job-ty1' }); return true; })()`);
    s.wAnew = await waitFor(`document.querySelector('[data-dy-ty]').textContent.includes('Asked again')`, 5000); s.w2 = { words: await val(WIN), before: await evalJs(`document.querySelector('[data-dy-ty] .jobs-payload')?.textContent ?? null`), tick: await evalJs(`[...document.querySelectorAll('[data-dy-ty] input[type=checkbox]')].some((x) => x.checked)`) };
    await evalJs(`(() => { const j = JSON.parse(JSON.stringify(__ty.job)); j.interaction.pending.version = 3; j.interaction.pending.panel.title = 'What to delete'; __ty.job = j; __ty.say({ type: 'jobs-updated', id: 'job-ty1' }); return true; })()`);
    s.wOther = await waitFor(`document.querySelector('[data-dy-ty]').textContent.includes('What to delete')`, 5000); s.w3 = { words: await val(WIN), before: await evalJs(`document.querySelector('[data-dy-ty] .jobs-payload')?.textContent ?? null`) };   // another one, before anything was typed for the second
    await closeForms(); await evalJs(`(() => { const w = [...app.wm.windows.values()].find((x) => x.element.dataset.dyTy === '1'); if (w) app.wm.closeWindow(w.id); return true; })()`); await sleep(300);
    // ── j: the agents' instructions: an accounts push while they are typed, a look at another tab
    // (the probe's own shell draws a sheet, which closeForms does not see: closed by its ✕, and Discard where it asks)
    const closeAgents = async () => { for (let i = 0; i < 3 && await evalJs(`!!document.querySelector('#agents-dialog-overlay')`); i++) { await evalJs(`(() => { const o = document.querySelector('#agents-dialog-overlay'); if (!o.querySelector('.dialog-unsaved')) o.querySelector('.dialog-close').click(); o.querySelector('.dialog-unsaved-discard')?.click(); return true; })()`); await sleep(200); } };
    // (its third box is drawn while a save of it is still on its way: it follows what is saved elsewhere as any other)
    await evalJs(`(() => { __ty.on = false; localStorage.setItem('vibespace.agentsTab', 'instructions'); app.settings.set('agents.stopNudgeExtra', ''); const C = { prototype: Object.create(app) }; __dyProbe.${N ? 'installManageAgents' : 'installManageAgentsRelease'}(C, {}); __ty.agents = C.prototype; C.prototype._showAgentsDialog({ forceModal: true }); return true; })()`);
    const TA = '#agents-dialog-overlay .agents-adv textarea';
    s.jOpen = await waitFor(`document.querySelectorAll(${J(TA)}).length === 3`, 15000); s.jIn = await press(TA); await typeText('Always answer ');
    const again = async (how) => { await evalJs(`(() => { document.querySelector('#agents-dialog-overlay .agents-tabs').dataset.dyOld = '1'; ${how}; return true; })()`); const ok = await waitFor(`!!document.querySelector('#agents-dialog-overlay .agents-tabs') && !document.querySelector('#agents-dialog-overlay .agents-tabs[data-dy-old]')`, 10000); await sleep(300); return ok; };
    s.jPush = await again(`app.settings.set('agents.stopNudgeExtra', 'said elsewhere'); __ty.agents._agentsRefreshHook({ byItself: true })`); s.jFocus = await focusKept(TA); await typeText('in one line'); s.jWords = await val(TA);
    s.jOther = await evalJs(`[...document.querySelectorAll(${J(TA)})].map((x) => x.value)`);
    if (N) await shot('33j-instructions-stand');
    s.jAway = await again(`document.querySelectorAll('#agents-dialog-overlay .agents-tab')[0].click()`); s.jHidden = await evalJs(`(() => { const t = document.querySelector(${J(TA)}); return { on: !!t, shown: !!t && t.getClientRects().length > 0, holds: app._pageHoldsWork() }; })()`); s.jBack = await again(`document.querySelectorAll('#agents-dialog-overlay .agents-tab')[1].click()`); s.jWords2 = await val(TA);
    // …a look at the accounts whose read answers only when the instructions are on the page again: nothing of it lands under them
    await evalJs(`(() => { __ty.late = '/api/backend-status'; document.querySelectorAll('#agents-dialog-overlay .agents-tab')[0].click(); return true; })()`); s.jMach = await waitFor('__ty.held.length > 0', 8000); s.jMachBack = await again(`document.querySelectorAll('#agents-dialog-overlay .agents-tab')[1].click()`);
    s.jLate = await evalJs(`(() => { __ty.late = null; const n = __ty.held.length; for (const f of __ty.held.splice(0)) f(); return n; })()`); await sleep(1500); s.jUnder = await evalJs(`[...document.querySelectorAll('#agents-dialog-overlay .agents-machine-sec, #agents-dialog-overlay .acct-money')].length`); s.jWords4 = await val(TA);
    if (N) {
      // …a Save the hub did not take, then a reconnect's read of the settings: the words stand; closing asks, from another tab too
      const D = '#agents-dialog-overlay ', adv = (k) => `app.settings.${k}('agents.injectPreamble')`, asked = () => evalJs(`!!document.querySelector('${D}.dialog-unsaved')`);
      await evalJs(`(() => { app.settings.set('agents.injectPreamble', 'older words'); return true; })()`); s.jOlder = await waitFor(`${adv('saveStateOf')} === 'saved' && ${adv('serverValue')} === 'older words'`, 8000);   // what the hub holds: another door's, older than what is typed here
      await evalJs(`(() => { __ty.refuse = true; return true; })()`); s.jSave = await press(D + '.agents-adv-actions .agent-btn'); s.jRefused = await waitFor(`${adv('saveStateOf')} === 'failed'`, 8000);
      await evalJs(`(async () => { __ty.refuse = false; document.querySelector(${J(TA)}).blur(); await app.settings.refetch(); return true; })()`); s.jServer = await evalJs(`${adv('get')} || ''`);
      s.jAway2 = await again(`document.querySelectorAll('${D}.agents-tab')[0].click()`); s.jBack2 = await again(`document.querySelectorAll('${D}.agents-tab')[1].click()`); s.jWords3 = await val(TA);
      await again(`document.querySelectorAll('${D}.agents-tab')[0].click()`); await evalJs(`(() => { document.querySelector('${D}.dialog-close').click(); return true; })()`); await sleep(400); s.jAsks = await asked();
      await evalJs(`(() => { document.querySelector('${D}.dialog-unsaved-discard')?.click(); return true; })()`); s.jGone = await waitFor(`!document.querySelector('#agents-dialog-overlay')`, 5000);
      // …the form made anew from words the hub refused (a side panel left and entered again), then a reconnect's read, then Save: the words go out
      const show = async () => { await evalJs(`(() => { localStorage.setItem('vibespace.agentsTab', 'instructions'); __ty.agents._showAgentsDialog({ forceModal: true }); return true; })()`); return waitFor(`document.querySelectorAll(${J(TA)}).length === 3`, 15000); };
      const SAVE = D + '.agents-adv-actions .agent-btn'; await show(); await press(TA); await evalJs(`(() => { document.querySelector(${J(TA)}).select(); return true; })()`); await typeText('Once more'); await evalJs(`(() => { __ty.refuse = true; return true; })()`); await press(SAVE); await waitFor(`${adv('saveStateOf')} === 'failed'`, 8000);
      await closeAgents(); s.jAnew = await show(); s.jAnew0 = await val(TA); await evalJs(`(async () => { __ty.refuse = false; await app.settings.refetch(); return true; })()`); s.jAnew1 = await evalJs(`${adv('get')} || ''`);
      s.jAnewGo = await press(SAVE); s.jAnewSaved = await waitFor(`${adv('saveStateOf')} === 'saved'`, 8000); s.jAnew2 = { box: await val(TA), hub: await evalJs(adv('serverValue')) };
      // …and one drawn while its words are on their way, which the hub then refuses: they stay the person's over a reconnect's read
      await press(TA); await evalJs(`(() => { __ty.refuse = 'later'; document.querySelector(${J(TA)}).select(); return true; })()`); await typeText('On its way'); await press(SAVE); await waitFor(`${adv('saveStateOf')} === 'saving' && __ty.held.length > 0`, 8000); await closeAgents();
      s.jWay = await show() && await evalJs(`${adv('saveStateOf')} === 'saving'`); s.jWay0 = await val(TA); await evalJs(`(() => { __ty.refuse = false; for (const f of __ty.held.splice(0)) f(); return true; })()`); s.jWayNo = await waitFor(`${adv('saveStateOf')} === 'failed'`, 8000);
      await evalJs('(async () => { await app.settings.refetch(); return true; })()'); s.jWay1 = await evalJs(`${adv('get')} || ''`); await again(`document.querySelectorAll('${D}.agents-tab')[0].click()`); await again(`document.querySelectorAll('${D}.agents-tab')[1].click()`); s.jWay2 = await val(TA); await closeAgents();
      await evalJs(`(() => { app.settings.set('agents.injectPreamble', ''); return true; })()`); await waitFor(`${adv('saveStateOf')} === 'saved' && !${adv('serverValue')}`, 8000); await closeAgents();
      // …a number changed, its Save refused: closing asks for it after a reconnect's read too; typed back to what it was, Save sends what the box says
      const NUM = D + '.agents-cond-num', num = (k) => `app.settings.${k}('agents.stopNudgeStaleMinutes')`, setNum = async (v) => { await press(NUM); await evalJs(`(() => { document.querySelector(${J(NUM)}).select(); return true; })()`); await typeText(v); };
      await show(); s.jNum0 = await val(NUM); await setNum('33'); await evalJs(`(() => { __ty.refuse = true; return true; })()`); await press(SAVE); s.jNumNo = await waitFor(`${num('saveStateOf')} === 'failed'`, 8000); await evalJs(`(async () => { __ty.refuse = false; await app.settings.refetch(); document.querySelector('${D}.dialog-close').click(); return true; })()`); await sleep(400);
      s.jNumAsks = await asked(); await evalJs(`(() => { document.querySelector('${D}.dialog-unsaved-keep')?.click(); return true; })()`); await setNum(s.jNum0); await press(SAVE); s.jNumSaved = await waitFor(`${num('saveStateOf')} === 'saved'`, 8000); s.jNum = { box: await val(NUM), hub: String(await evalJs(num('serverValue'))) }; await closeAgents();
      // …and boxes nobody touched, changed elsewhere while another tab is looked at: closing asks nothing
      await evalJs(`(() => { localStorage.setItem('vibespace.agentsTab', 'instructions'); __ty.agents._showAgentsDialog({ forceModal: true }); return true; })()`); s.jOpen2 = await waitFor(`document.querySelectorAll(${J(TA)}).length === 3`, 15000);
      await again(`document.querySelectorAll('${D}.agents-tab')[0].click()`); await evalJs(`(() => { app.settings.set('agents.stopNudgeExtra', 'newer elsewhere'); document.querySelector('${D}.dialog-close').click(); return true; })()`); await sleep(400);
      s.jQuiet = await evalJs(`({ asked: !!document.querySelector('${D}.dialog-unsaved'), open: !!document.querySelector('#agents-dialog-overlay'), stored: app.settings.get('agents.stopNudgeExtra') })`);
    }
    // …the «unsaved changes» sheet's own Save: refused, then (the tree) pressed again and held on its way
    const AG = '#agents-dialog-overlay ', pre = (k) => `app.settings.${k}('agents.injectPreamble')`, fresh = async () => { await closeAgents(); await evalJs(`(() => { localStorage.setItem('vibespace.agentsTab', 'instructions'); __ty.agents._showAgentsDialog({ forceModal: true }); return true; })()`); return waitFor(`document.querySelectorAll(${J(TA)}).length === 3`, 15000); };
    await fresh(); await press(TA); await evalJs(`(() => { document.querySelector(${J(TA)}).select(); return true; })()`); await typeText('From the sheet');
    await evalJs(`(() => { __ty.refuse = true; document.querySelector('${AG}.dialog-close').click(); return true; })()`); await waitFor(`!!document.querySelector('${AG}.dialog-unsaved-save')`, 5000);
    // (what earlier refusals said lies over the sheet's buttons for as long as a toast stands: taken away in front of each press)
    const noToasts = () => evalJs(`(() => { document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
    await noToasts(); s.jSheet = await press(AG + '.dialog-unsaved-save'); s.jSheetNo = await waitFor(`${pre('saveStateOf')} === 'failed'`, 8000); await sleep(400);
    s.jSheetIs = await evalJs(`(() => { const o = document.querySelector('#agents-dialog-overlay'), e = o?.querySelector('.dialog-unsaved-err'); return { open: !!o, said: e && !e.hidden ? e.textContent : null, words: document.querySelector(${J(TA)})?.value ?? null }; })()`);
    await evalJs(`(() => { __ty.refuse = false; return true; })()`);
    if (N) {
      await shot('33j-sheet-not-saved'); await evalJs(`(() => { __ty.late = '/api/settings'; return true; })()`); await noToasts(); s.jSheetGo = await press(AG + '.dialog-unsaved-save') && await waitFor('__ty.held.length > 0', 8000); s.jSheetOn = await evalJs(`!!document.querySelector('#agents-dialog-overlay')`);
      await evalJs(`(() => { __ty.late = null; for (const f of __ty.held.splice(0)) f(); return true; })()`); s.jSheetGone = await waitFor(`!document.querySelector('#agents-dialog-overlay')`, 8000); s.jSheetHub = await evalJs(pre('serverValue'));
    }
    // …another page's save arrives while the form stands: the box nobody touched takes it, the one in use does not
    await evalJs(`(() => { app.settings.set('agents.injectPreamble', ''); app.settings.set('agents.stopNudgeExtra', ''); return true; })()`); await waitFor(`${pre('saveStateOf')} === 'saved' && !${pre('serverValue')}`, 8000); await fresh(); await press(TA); await typeText('typed here');
    const doc = await (await fetch(`${origin}/api/settings`)).json(); await fetch(`${origin}/api/settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ ...doc, 'agents.stopNudgeExtra': 'from the phone' }) });
    s.jPhone = await waitFor(`app.settings.get('agents.stopNudgeExtra') === 'from the phone'`, 8000); await sleep(200); s.jPhoneIs = await evalJs(`(() => { const x = [...document.querySelectorAll(${J(TA)})].map((e) => e.value); return [x[0], x[2]]; })()`);
    await evalJs(`(() => { app.settings.set('agents.stopNudgeExtra', ''); localStorage.setItem('vibespace.agentsTab', 'accounts'); return true; })()`); await closeAgents(); await closeForms(); await sleep(300);
    // ── k: Add … to VibeSpace: typed while the machine is still read
    await evalJs(`(() => { __ty.reset(); __ty.on = true; __ty.hold = '/api/desktop/apps/adopt-prefill'; __dyProbe.${N ? 'showAdoptDialog' : 'showAdoptRelease'}({ id: 'seen-ty', name: 'x', label: 'x', exec: '/opt/x/run', args: [] }, {}); return true; })()`);
    const AD = '#desktop-adopt-dialog '; await waitFor(`!!document.querySelector('${AD}.desktop-adopt-label') && __ty.held.length > 0`, 8000);
    s.kIn = await press(AD + '.desktop-adopt-label'); await typeText('My tool'); s.kIn2 = await press(AD + '.desktop-adopt-remove'); await typeText('rm -r /opt/mine');
    s.kAdd = await press(AD + '.desktop-adopt-add-variant'); await evalJs('(() => { document.activeElement.select(); return true; })()'); await typeText('Mine');
    s.kHeld = await evalJs('(() => { const a = __ty.held.shift(); if (a) a(); return !!a; })()'); await waitFor(`!document.querySelector('${AD}.desktop-adopt-go').disabled`, 5000); await sleep(300);
    s.k = { label: await val(AD + '.desktop-adopt-label'), remove: await val(AD + '.desktop-adopt-remove'), variants: await evalJs(`[...document.querySelectorAll('${AD}.desktop-adopt-variant')].map((x) => [x.querySelector('.desktop-adopt-vlabel').value, x.querySelector('.desktop-adopt-vcmd').value])`), focus: await evalJs(`document.activeElement.classList.contains('desktop-adopt-vlabel') && document.activeElement.value === 'Mine'`) };
    await evalJs(`(() => { document.querySelector('${AD}.dialog-close')?.click(); return true; })()`); await closeForms(); await sleep(300);
    // ── l: New profile: «Copy logins from» picked, a push, Create; then a push that takes the picked profile away
    await evalJs(`(() => { __ty.reset(); __dyProbe.${N ? 'openNewProfileDialog' : 'openNewProfileRelease'}(__ty.app, { label: 'mine' }); document.querySelector('.bnew-dialog').parentElement.dataset.dyNew = '1'; return true; })()`);
    const NP = '[data-dy-new] ', CL = (k) => `${NP}.bnew-clone[data-key="${k}"] input`, picked = () => evalJs(`document.querySelector('${NP}.bnew-clone input:checked')?.value ?? null`), said = () => evalJs(`document.querySelector('${NP}.bnew-refusal')?.textContent || ''`);
    const news = async (change = '') => { await evalJs(`(() => { ${change} __ty.was = __ty.answered['/api/browser/clone-sources'] || 0; __ty.say({ type: 'browser-profiles-updated' }); return true; })()`); const ok = await waitFor(`__ty.answered['/api/browser/clone-sources'] > __ty.was`, 5000); await sleep(300); return ok; };
    await waitFor(`!!document.querySelector(${J(CL('p-work'))})`, 8000); s.lIn = await press(CL('p-work')); s.l0 = await picked(); s.lPush = await news(); s.l1 = await picked();
    s.lGo = await press(NP + '.bnew-create'); await sleep(400); s.lSent = await evalJs('__ty.sent.splice(0)');
    await press(CL('p-work')); await news(`__ty.clones = [__ty.clones[1]];`); s.l2 = { picked: await picked(), said: await said() }; if (N) await shot('33l-picked-profile-gone');
    await press(`${NP}.bnew-provider[data-provider="cdp"] input`); await press(`${NP}.bnew-provider[data-provider="chromium"] input`); s.l2b = await said();   // a press in another list is no answer to it
    await press(NP + '.bnew-create'); await sleep(400); s.l3 = { sent: await evalJs('__ty.sent.splice(0)'), said: await said() };
    await press(NP + '.bnew-create'); await sleep(400); s.l4 = await evalJs('__ty.sent.splice(0)');
    // …the browser itself picked, and gone from the list at the next push
    const PV = `${NP}.bnew-provider[data-provider="cdp"]`; s.l5In = await press(PV + ' input'); s.l5 = { name: await evalJs(`document.querySelector(${J(PV + ' .bwho-answer-head')})?.textContent || ''`) };
    s.l5Push = await news(`__ty.browsers = [__ty.browsers[0]];`); s.l5.now = await evalJs(`document.querySelector('${NP}.bnew-provider input:checked')?.value ?? null`); s.l5.said = await said(); await press(NP + '.bnew-create'); await sleep(400); s.l5.sent = await evalJs('__ty.sent.splice(0).length');
    // …a machine whose agent did not run: the pick starts it, and it turns out too old to run a browser
    s.l6Push = await news(`__ty.machines = [{ hostId: 'local' }, { hostId: 'h-ty', label: 'Lab', agentHeld: true }]; __ty.fresh = [{ hostId: 'local' }, { hostId: 'h-ty', label: 'Lab', connected: true, capabilities: [] }];`);
    await evalJs(`(() => { __ty.was = __ty.answered['/api/desktop/machines']; return true; })()`); s.l6In = await press(`${NP}.bnew-machine[data-host="h-ty"] input`); s.l6Read = await waitFor(`__ty.answered['/api/desktop/machines'] > __ty.was`, 5000); await sleep(400);
    s.l6 = { now: await evalJs(`document.querySelector('${NP}.bnew-machine input:checked')?.value ?? null`), said: await said() }; await press(NP + '.bnew-create'); await sleep(400); s.l6.sent = await evalJs('__ty.sent.splice(0).length');
    // …a path typed into its box over a push: the caret stays
    s.l7In = await press(NP + '.bbuild-path'); await typeText('/opt/'); s.l7Push = await news(); await typeText('chrome'); s.l7 = await val(NP + '.bbuild-path');
    await evalJs(`(() => { document.querySelector('${NP}.dialog-close')?.click(); return true; })()`); await closeForms(); await sleep(300);
    // ── o (r18626): who can use it: the list a person narrowed, over the form being opened anew; then somebody on it who has ended
    await evalJs(`(() => { __ty.reset(); __ty.app.sidebar._webuiSessions = [['w1', 'Ann'], ['w2', 'Bo'], ['w3', 'Cy']].map(([id, name]) => ({ id, name, webuiName: name, cwd: '/x/' + id, backend: 'claude', backendSessionId: 'c-' + id })); __dyProbe.${N ? 'openNewProfileDialog' : 'openNewProfileRelease'}(__ty.app, { label: 'ours', fromSession: { webuiId: 'w1', webuiName: 'Ann', adoptKeeps: false } }); return true; })()`);
    const WHO = '.bnew-dialog ', chips = () => evalJs(`[...document.querySelectorAll('${WHO}.bwho-pick .pp-chip')].map((x) => x.dataset.key)`), oSaid = () => evalJs(`document.querySelector('${WHO}.bnew-refusal')?.textContent || ''`);
    await waitFor(`!!document.querySelector('${WHO}.pp-chip[data-key="everyone:*"] .pp-chip-x')`, 8000); await sleep(400); await press(`${WHO}.pp-chip[data-key="everyone:*"] .pp-chip-x`); await press(`${WHO}.pp-row[data-key="session:w2"]`); s.p0 = await chips();
    await evalJs(`(() => { document.querySelector('.bnew-dialog').dataset.dyWas = '1'; __ty.next = { error: 'changed', code: 'adopt_form_changed', now: 'keep' }; return true; })()`); await press(WHO + '.bnew-create');
    s.pAnew = await waitFor(`!!document.querySelector('.bnew-dialog:not([data-dy-was]) .pp-chip')`, 8000); await sleep(400); s.pFirst = await evalJs('__ty.sent.splice(0)'); s.p1 = await chips();
    if (N) await shot('33o-who-stands');
    await evalJs(`(() => { __ty.app.sidebar._webuiSessions = __ty.app.sidebar._webuiSessions.filter((x) => x.id !== 'w2'); __ty.say({ type: 'active-sessions' }); return true; })()`); await sleep(400);
    if (N) { await press(WHO + '.bnew-create'); await sleep(400); s.p2 = { sent: await evalJs('__ty.sent.splice(0)'), said: await oSaid(), chips: await chips() }; }
    await press(WHO + '.bnew-create'); await sleep(500); s.p3 = await evalJs('__ty.sent.splice(0)');
    await evalJs(`(() => { document.querySelector('${WHO}.dialog-close')?.click(); return true; })()`); await closeForms(); await sleep(300);
    console.log(`  ㉝ i–o ${form}: ` + J(s));
  }
  const N = seen.tree, O = seen.release, both = (f) => [N, O].every(f), answered = (x) => x.length === 1 && x[0].to === '/api/jobs/job-ty1/answer' ? x[0].answers : null;
  check('㉝ i–l premise, both forms: every press landed, and the answer the scene held was held', both((s) => s.missed.length === 0 && gateOf(s.kHeld)), { N: [N.missed, N.kHeld], O: [O.missed, O.kHeld] });
  check('㉝i premise, both forms: the card opened by a press, words typed into its answer, a push that adds a job, and Go pressed', both((s) => gateOf(s.iOpen) && gateOf(s.iIn) && gateOf(s.iPush) && gateOf(s.iPush2) && gateOf(s.iGo) && J(s.iRows) === J(['job-ty0', 'job-ty1']) && !!answered(s.iSent)), { N: [N.iOpen, N.iIn, N.iPush, N.iPush2, N.iGo, N.iRows, N.iSent], O: [O.iOpen, O.iIn, O.iPush, O.iPush2, O.iGo, O.iRows, O.iSent] });
  check('㉝i a job\'s answer stands over the push: the same box, still in use, and Go sends the words, the choice and the tick', gateOf(N.iSame) && gateOf(N.iFocus) && N.iWords === 'the one upstairs' && answered(N.iSent).where === 'the one upstairs' && answered(N.iSent).how === 'fast' && answered(N.iSent).sure === true, { words: N.iWords, sent: N.iSent });
  check('㉝i RED, the release: the box is another one, empty, and Go sends no words', O.iSame === false && O.iFocus === false && O.iWords === '' && answered(O.iSent).where === undefined, { words: O.iWords, sent: O.iSent });
  check('㉝i a typed memory bound stands over a push and is what Set sends; RED: the release puts the stored one back and Set sends nothing', both((s) => gateOf(s.mIn) && gateOf(s.mGo)) && N.mWords === '8G' && N.mSent.length === 1 && N.mSent[0].value === '8G' && O.mWords !== '8G' && O.mSent.length === 0, { N: [N.mWords, N.mSent], O: [O.mWords, O.mSent] });
  check('㉝i a job cleared once that asks again keeps what is typed over a push as well', both((s) => gateOf(s.oIn) && gateOf(s.oPush)) && gateOf(N.oFocus) && N.oWords === 'after the clear' && O.oFocus === false && O.oWords === '', { N: [N.oFocus, N.oWords], O: [O.oFocus, O.oWords] });
  check('㉝i no hub behind the press: it is said and the words stand; RED: the release says «Submitted» and they are gone', both((s) => gateOf(s.xGo)) && N.x.words === 'kept' && N.x.submitted === false && N.x.toasts.includes('server unreachable') && O.x.words === '' && O.x.submitted === true && !O.x.toasts.includes('server unreachable'), { N: N.x, O: O.x });
  check('㉝i …a memory bound as well, over the next push', gateOf(N.xSet) && N.xMem.bound === '6G' && N.xMem.words === 'kept' && N.xMem.toasts.includes('server unreachable'), N.xMem);
  check('㉝i a job cleared once more, with no new words in its record: what was typed goes with it', both((s) => gateOf(s.o2Push) && s.o2 === ''), { N: N.o2, O: O.o2 });
  check('㉝i a clear takes a job\'s words off the page before the list has answered, as the release did', both((s) => s.clearedBefore.panel === true && s.clearedNow.ask === false && s.clearedNow.panel === false && s.clearedNow.cards === 0), { N: [N.clearedBefore, N.clearedNow], O: [O.clearedBefore, O.clearedNow] });
  check('㉝i a cleared job\'s words leave the page also from under the hand (the card in use is not held then)', both((s) => s.cleared.ask === false && s.cleared.panel === false && s.cleared.cards === 1), { N: N.cleared, O: O.cleared });
  check('㉝i the answer in its own window stands over the job\'s own news; RED: the release draws it empty', both((s) => gateOf(s.wIn) && gateOf(s.wRead)) && N.wWords === 'the one upstairs' && O.wWords === '', { N: N.wWords, O: O.wWords });
  check('㉝i a job that asks anew: every box and tick of the new question is empty, and what was typed for the one before stands over it to read, over a third one too', gateOf(N.wTick) && gateOf(N.wAnew) && J(N.w2) === J({ words: '', before: 'the one upstairs', tick: false }) && gateOf(N.wOther) && J(N.w3) === J({ words: '', before: 'the one upstairs' }), [N.w2, N.wOther, N.w3]);
  check('㉝i a question that went unanswered puts nothing in the box of a later one of the same words; what was typed for it is there to read', both((s) => gateOf(s.qGone) && gateOf(s.qNew) && s.qWords === '') && N.qBefore === 'old code' && O.qBefore === null, { N: [N.qGone, N.qNew, N.qWords, N.qBefore], O: [O.qGone, O.qNew, O.qWords, O.qBefore] });
  check('㉝i a memory bound typed and typed back is nobody\'s: the box takes the one another device sets', both((s) => s.bBack === '' && s.bNew === '16G'), { N: [N.bBack, N.bNew], O: [O.bBack, O.bNew] });
  check('㉝j the agents\' instructions stand over an accounts push, still in use, and a box nobody touched takes what was saved elsewhere', both((s) => gateOf(s.jOpen) && gateOf(s.jIn) && gateOf(s.jPush)) && gateOf(N.jFocus) && N.jWords === 'Always answer in one line' && N.jOther[2] === 'said elsewhere', { N: [N.jFocus, N.jWords, N.jOther] });
  check('㉝j …and over a look at another tab; RED: the release loses them at the push', both((s) => gateOf(s.jAway) && gateOf(s.jBack)) && N.jWords2 === 'Always answer in one line' && O.jFocus === false && O.jWords === '' && O.jWords2 === '', { N: N.jWords2, O: [O.jFocus, O.jWords, O.jWords2] });
  check('㉝j a look at the accounts whose read answers late draws nothing under the instructions; RED: without the pass\'s own question whether it is still the newest, the accounts stand there', both((s) => gateOf(s.jMach) && gateOf(s.jMachBack) && s.jLate >= 1) && N.jUnder === 0 && N.jWords4 === 'Always answer in one line' && O.jUnder >= 1, { N: [N.jMach, N.jMachBack, N.jLate, N.jUnder, N.jWords4], O: [O.jMach, O.jMachBack, O.jLate, O.jUnder] });
  check('㉝j a Save the hub did not take leaves the words the person\'s: they stand over a reconnect\'s read and a look at another tab, and closing from there asks', gateOf(N.jOlder) && gateOf(N.jSave) && gateOf(N.jRefused) && gateOf(N.jAway2) && gateOf(N.jBack2) && N.jServer === 'older words' && N.jWords3 === 'Always answer in one line' && gateOf(N.jAsks) && gateOf(N.jGone), { refused: N.jRefused, server: N.jServer, words: N.jWords3, asks: N.jAsks, gone: N.jGone });
  check('㉝j a form made anew from words the hub refused, a reconnect\'s read behind it, then Save: the hub gets the words, never the older ones with «Saved»', gateOf(N.jAnew) && N.jAnew0 === 'Once more' && N.jAnew1 === 'older words' && gateOf(N.jAnewGo) && gateOf(N.jAnewSaved) && N.jAnew2.box === 'Once more' && N.jAnew2.hub === 'Once more', [N.jAnew0, N.jAnew1, N.jAnewSaved, N.jAnew2]);
  check('㉝j a form drawn while its words are on their way, which the hub then refuses: they stand over a reconnect\'s read as typed ones do', gateOf(N.jWay) && N.jWay0 === 'On its way' && gateOf(N.jWayNo) && N.jWay1 === 'Once more' && N.jWay2 === 'On its way', [N.jWay, N.jWay0, N.jWayNo, N.jWay1, N.jWay2]);
  check('㉝j Save on the «unsaved changes» sheet, refused by the hub: the form stays with its words and says so; RED: it closes before the hub has answered', both((s) => gateOf(s.jSheet) && gateOf(s.jSheetNo)) && gateOf(N.jSheetIs.open) && N.jSheetIs.said === 'Not saved: the server did not answer' && N.jSheetIs.words === 'From the sheet' && O.jSheetIs.open === false, { N: N.jSheetIs, O: O.jSheetIs });
  check('㉝j …pressed again with the hub there: it lands, and only then is the form gone', gateOf(N.jSheetGo) && N.jSheetOn === true && gateOf(N.jSheetGone) && N.jSheetHub === 'From the sheet', [N.jSheetGo, N.jSheetOn, N.jSheetGone, N.jSheetHub]);
  check('㉝j a box nobody touched takes what another page saves as it arrives, with nothing drawn anew, and a box somebody types in stands; RED: it shows the older words', both((s) => gateOf(s.jPhone)) && J(N.jPhoneIs) === J(['typed here', 'from the phone']) && O.jPhoneIs[1] !== 'from the phone', { N: N.jPhoneIs, O: O.jPhoneIs });
  check('㉝j under another tab the instructions are hidden, not gone: what is typed in them holds a stale page\'s reload; RED: the release has let go of both', N.jHidden.on === true && N.jHidden.shown === false && gateOf(N.jHidden.holds) && O.jHidden.on === false, { N: N.jHidden, O: O.jHidden });
  check('㉝j a number whose Save was refused: closing asks for it, and typed back to what it was Save sends that, never the refused one', gateOf(N.jNumNo) && gateOf(N.jNumAsks) && gateOf(N.jNumSaved) && N.jNum.box === N.jNum0 && N.jNum.hub === N.jNum0 && N.jNum0 !== '33', [N.jNum0, N.jNumNo, N.jNumAsks, N.jNumSaved, N.jNum]);
  check('㉝j instructions nobody touched, changed elsewhere meanwhile: closing from another tab asks nothing and writes nothing back', gateOf(N.jOpen2) && N.jQuiet.asked === false && N.jQuiet.open === false && N.jQuiet.stored === 'newer elsewhere', N.jQuiet);
  check('㉝k Add … to VibeSpace: a name and a recipe typed while the machine is read stand, the rest is filled in; RED: the release writes over both', both((s) => gateOf(s.kIn) && gateOf(s.kIn2) && gateOf(s.kAdd) && s.k.variants.some((v) => v[1] === '/opt/x/run')) && N.k.label === 'My tool' && N.k.remove === 'rm -r /opt/mine' && gateOf(N.k.focus) && O.k.label === 'Read by the machine' && O.k.remove === '/opt/x/away', { N: N.k, O: O.k });
  check('㉝k …a variant added meanwhile stands after the machine\'s own, still in use (the first one is what a press on the card opens); RED: the release puts the machine\'s behind it', J(N.k.variants) === J([['Open', '/opt/x/run'], ['Mine', '']]) && J(O.k.variants) === J([['Mine', ''], ['Open', '/opt/x/run']]), { N: N.k.variants, O: O.k.variants });
  check('㉝l New profile: the profile picked to copy from stands over a push, and Create sends it; RED: the release goes back to «Don\'t copy» and sends none', both((s) => gateOf(s.lIn) && gateOf(s.lPush) && gateOf(s.lGo) && s.l0 === 'p-work' && s.lSent.length === 1) && N.l1 === 'p-work' && N.lSent[0].cloneFrom === 'p-work' && O.l1 === 'none' && !O.lSent[0].cloneFrom, { N: [N.l1, N.lSent], O: [O.l1, O.lSent] });
  check('㉝l a picked profile that has left the list is said by name, Create sends nothing the first time and says so, the second press goes on; RED: the release says nothing and sends', N.l2.picked === 'none' && N.l2.said.includes('“Work” is no longer on offer') && N.l2b.includes('“Work” is no longer on offer') && N.l3.sent.length === 0 && N.l3.said.includes('Nothing was created') && N.l4.length === 1 && !N.l4[0].cloneFrom && !O.l2.said.includes('Work') && O.l3.sent.length === 1, { N: [N.l2, N.l3, N.l4], O: [O.l2, O.l3] });
  check('㉝l a picked browser that has left the list is said by name as well, and Create sends nothing the first time; RED: the release says nothing and sends', both((s) => gateOf(s.l5In) && gateOf(s.l5Push) && s.l5.name.length > 0 && s.l5.now === 'chromium') && N.l5.said.includes(`“${N.l5.name}” is no longer on offer`) && N.l5.sent === 0 && !O.l5.said.includes('no longer on offer') && O.l5.sent === 1, { N: N.l5, O: O.l5 });
  check('㉝l a picked machine that cannot run a browser after all: said by name, Create makes nothing on this computer in its place; RED: the release says nothing and sends', both((s) => gateOf(s.l6Push) && gateOf(s.l6In) && gateOf(s.l6Read) && s.l6.now === 'local') && N.l6.said.includes('“Lab” is no longer on offer') && N.l6.sent === 0 && !O.l6.said.includes('no longer on offer') && O.l6.sent === 1, { N: N.l6, O: O.l6 });
  const whoOf = (x) => x.length === 1 && x[0].to === '/api/browser/adopt' ? (x[0].use ? x[0].use.who.map((w) => w.session) : 'everyone') : null;
  check('㉝o premise, both forms: the list narrowed to Ann and Bo by presses, Create sent it, and the form was opened anew', both((s) => J(s.p0) === J(['session:w1', 'session:w2']) && gateOf(s.pAnew) && J(whoOf(s.pFirst)) === J(['w1', 'w2'])), { N: [N.p0, N.pAnew, N.pFirst], O: [O.p0, O.pAnew, O.pFirst] });
  check('㉝o the narrowed list stands in the form opened anew; RED: the release opens it as everyone', J(N.p1) === J(['session:w1', 'session:w2']) && O.p1.includes('everyone:*'), { N: N.p1, O: O.p1 });
  check('㉝o somebody picked who has ended: said by name, nothing created; the next Create goes on with the rest; RED: the release makes it for everyone', N.p2.sent.length === 0 && N.p2.said.includes('Bo cannot be picked any more') && J(N.p2.chips) === J(['session:w1']) && J(whoOf(N.p3)) === J(['w1']) && whoOf(O.p3) === 'everyone', { N: [N.p2, N.p3], O: O.p3 });
  check('㉝l a path being typed keeps its caret over a push; RED: the release takes the box out and in again', both((s) => gateOf(s.l7In) && gateOf(s.l7Push)) && N.l7 === '/opt/chrome' && O.l7 === '/opt/', { N: N.l7, O: O.l7 });
});

// ── ㉝ m (主开发 r18646) WHERE TYPED WORDS GO when the question is another one, ends unseen, or folds away; beside it the tree's own panel with those faults planted back ──
await step('㉝ m', async () => {
  const seen = {}, BOX = '#dy-ty-rail ', Q = BOX + '.jobs-inline-panel ', IN = Q + 'textarea', MEM = BOX + '.jobs-memory-input', SET = BOX + '.jobs-memory .jobs-btn', GO = Q + '.jobs-btn-ok', GROUP = BOX + '.jobs-group';
  const tell = (js) => evalJs(`(() => { ${js}; return true; })()`), blur = () => tell('document.activeElement.blur()');
  const read = () => evalJs(`(() => { const b = document.querySelector(${J(IN)}); return { box: b?.value ?? null, before: document.querySelector('${Q}.jobs-payload')?.textContent ?? null, held: !!b && __dyProbe.wasTyped(b) }; })()`);
  for (const form of ['before', 'tree']) {
    const s = seen[form] = { missed: [] }, press = async (sel) => { const hit = await realClick(sel); if (!hit) s.missed.push(`${sel}: ${(realClick.lastMiss && realClick.lastMiss.why) || 'no such element'}`); return hit; };
    const type = async (sel, words) => { await press(sel); await tell(`document.querySelector(${J(sel)}).select()`); await typeText(words); };
    const draw = async (js = '') => { await tell(`${js}; __ty.jobs = [__ty.job]; document.querySelectorAll('${BOX}.jobs-sec-head').forEach((x) => { x.dataset.dyOld = '1'; }); document.getElementById('dy-ty-rail')._jobsRedraw()`); await waitFor(`!!document.querySelector('${BOX}.jobs-sec-head') && !document.querySelector('${BOX}.jobs-sec-head[data-dy-old]')`, 8000); await sleep(250); };
    const sent = async (what) => (await evalJs('__ty.sent.splice(0)')).filter((x) => x.to.endsWith(what)), release = (js = '') => tell(`${js}; __ty.slow = null; for (const f of __ty.held.splice(0)) f()`);
    // a question with a text over its box; what ended before it stands in the job's own record
    await tell(`__ty.reset(); __ty.on = true; __ty.ask = (version, text, answers = []) => ({ answers, pending: { version, panel: { title: 'Deploy approval', blocks: [{ type: 'md', text }, { type: 'textarea', id: 'note', label: 'Comment' }, { type: 'buttons', options: [{ id: 'go', label: 'Go', style: 'primary' }] }] } } });
      __ty.job = { ...__ty.job, id: 'job-ty2', memoryAskedMb: 4096, memorySource: 'job', pendingPanel: true, interaction: __ty.ask(1, 'Deploy build 512?') }; __ty.jobs = [__ty.job];
      const c = document.createElement('div'); c.id = 'dy-ty-rail'; c.className = 'rail-panel rail-panel-jobs'; c.style.cssText = 'position:fixed;right:20px;top:60px;width:420px;height:560px;overflow:auto;z-index:99999;background:var(--bg-main)'; document.body.appendChild(c); __dyProbe.${form === 'tree' ? 'openJobsWindow' : 'openJobsBefore'}.renderRail(__ty.app, c)`);
    await waitFor(`!!document.querySelector('${BOX}.jobs-card')`, 8000); s.open = await press(BOX + '.jobs-card .jobs-name') && await waitFor(`!!document.querySelector(${J(IN)})`, 8000);
    // the same title and label under another text, in the place of the one still open
    await type(IN, 'not before the backup'); await blur(); await draw(`__ty.job = { ...__ty.job, interaction: __ty.ask(2, 'Deploy build 513?') }`); s.other = await read(); if (form === 'tree') await shot('33m-question-before'); await press(GO); await waitFor('__ty.sent.length > 0', 5000); s.otherSent = await sent('/answer');
    // a question that ran out while nothing drew a list, and the next one, word for word the same
    await draw(); await type(IN, 'for the old one'); await blur(); await draw(`__ty.job = { ...__ty.job, interaction: __ty.ask(3, 'Deploy build 513?', [{ expired: true, version: 2 }]) }`); s.over = await read(); await press(GO); await waitFor('__ty.sent.length > 0', 5000); s.overSent = await sent('/answer');
    // the box filled anew is one somebody typed in
    await draw(); await type(IN, 'half a thought'); await blur(); await draw(); s.again = await read();
    // typed on while Set is on its way, back to the bound of before; and typed after it landed, in the card that stayed under the hand
    const bound = `document.querySelector(${J(MEM)})?.value ?? null`, land = `__ty.job = { ...__ty.job, memoryMb: 8192, memoryAskedMb: 8192 }; __ty.jobs = [__ty.job]`, back = `__ty.job = { ...__ty.job, memoryMb: 4096, memoryAskedMb: 4096 }`, setTo = async (v) => { await type(MEM, v); await tell(`__ty.slow = '/api/jobs/job-ty2/memory'`); await press(SET); return waitFor('__ty.held.length > 0', 5000); }, landed = () => waitFor(`__ty.toasts().some((x) => x.startsWith('Memory bound: 8 GB'))`, 5000);
    s.set1 = await setTo('8G'); await type(MEM, '4G'); await release(land); s.landed1 = await landed(); await sleep(300); await blur(); await draw(); s.bound = await evalJs(bound); await press(SET); await sleep(400); s.boundSent = (await sent('/memory')).map((x) => x.value);
    await draw(back); await tell(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove())`); s.set2 = await setTo('8G'); await press(MEM); await release(land); s.landed2 = await landed(); await sleep(300); await type(MEM, '4G'); await press(SET); await sleep(400); s.heldSent = (await sent('/memory')).map((x) => x.value);
    await draw(back); await press(MEM); await draw(land); await type(MEM, '4G'); await press(SET); await sleep(400); s.otherDevice = (await sent('/memory')).map((x) => x.value);
    // a microphone listening for the answer, the caret nowhere: another job's news leaves its box on the page
    await draw(back); await blur(); await tell(`const x = document.querySelector(${J(IN)}); x.dataset.dyMic = '1'; x.parentElement.querySelector('.voice-btn').classList.add('recording')`); await draw(); s.mic = await evalJs(`document.querySelector(${J(IN)})?.dataset.dyMic === '1'`); await tell(`document.querySelectorAll('${Q}.voice-btn').forEach((x) => x.classList.remove('recording'))`);
    // an ended task whose question is still open: half typed, its group folded and opened again
    await tell(`__ty.told = (j) => ({ id: j.id, head: true, kind: j.kind, name: j.name, state: j.state, createdAt: j.createdAt, clearedAt: null, reclearedAt: null, run: j.run, ack: j.ack })`); await blur();
    await draw(`${back}; __ty.job = { ...__ty.job, kind: 'task', state: 'done', run: { startedAt: Date.now() - 50000, endedAt: Date.now() - 1000 }, ack: { acked: true }, interaction: __ty.ask(4, 'Keep the log?') }`);
    const shown = (on) => waitFor(`!!document.querySelector(${J(IN)}) === ${on}`, 8000); s.folded = await shown(false); await press(GROUP); s.unfolded = await shown(true); await sleep(250);
    await type(IN, 'half typed'); await blur(); await press(GROUP); s.folded2 = await shown(false); await press(GROUP); s.unfolded2 = await shown(true); await sleep(250); s.ended = await read();
    await tell(`document.getElementById('dy-ty-rail').remove()`);
    // the answer in its own window: the press is still on its way when the next question is drawn, and words are typed to that one
    const WIN = '[data-dy-ty] '; await tell(`__ty.told = (j) => j; __ty.job = { ...__ty.job, id: 'job-ty3', interaction: __ty.ask(1, 'Deploy build 600?') }; __ty.jobs = [__ty.job]; const w = __dyProbe.${form === 'tree' ? 'openInteractWindow' : 'openInteractBefore'}(__ty.app, 'job-ty3', { forceWindow: true }); w.element.dataset.dyTy = '1'`);
    s.win = await waitFor(`!!document.querySelector('${WIN}textarea')`, 8000); await type(WIN + 'textarea', 'for 600'); await tell(`__ty.slow = '/api/jobs/job-ty3/answer'`); await press(WIN + '.jobs-btn-ok'); s.winHeld = await waitFor('__ty.held.length > 0', 5000);
    await tell(`__ty.job = { ...__ty.job, interaction: __ty.ask(2, 'Deploy build 601?') }; __ty.say({ type: 'jobs-updated', id: 'job-ty3' })`); s.winNext = await waitFor(`document.querySelector('[data-dy-ty]').textContent.includes('build 601')`, 5000); await type(WIN + 'textarea', 'for 601'); await release(); await sleep(600);
    s.late = await evalJs(`(() => { const b = document.querySelector('${WIN}textarea'); return { box: b?.value ?? null, focus: !!b && b === document.activeElement }; })()`); s.lateSent = await sent('/answer');
    await tell(`const w = [...app.wm.windows.values()].find((x) => x.element.dataset.dyTy === '1'); if (w) app.wm.closeWindow(w.id)`); await sleep(300); console.log(`  ㉝ m ${form}: ` + J(s));
  }
  const N = seen.tree, O = seen.before, both = (f) => [N, O].every(f), note = (x) => x.length === 1 ? [x[0].answers.version, x[0].answers.note ?? null] : x;
  check('㉝m premise, both forms: every press landed, the card opened, both Sets were held and landed, and the group folded and opened', both((s) => s.missed.length === 0 && gateOf(s.open) && [s.set1, s.landed1, s.set2, s.landed2, s.folded, s.unfolded, s.folded2, s.unfolded2, s.win, s.winHeld, s.winNext].every((x) => gateOf(x))), { N, O });
  check('㉝m the same title and label under another text: the box is empty, what was typed for the question before is there to read, and the press sends none of it; RED: it goes out for the other build', N.other.box === '' && N.other.before === 'not before the backup' && J(note(N.otherSent)) === J([2, null]) && O.other.box === 'not before the backup' && J(note(O.otherSent)) === J([2, 'not before the backup']), { N: [N.other, N.otherSent], O: [O.other, O.otherSent] });
  check('㉝m a question that ended with no list drawn between it and the next one, the same word for word: nothing of it in the box nor in the press; RED: both have it', N.over.box === '' && N.over.before === 'for the old one' && J(note(N.overSent)) === J([3, null]) && O.over.box === 'for the old one' && J(note(O.overSent)) === J([3, 'for the old one']), { N: [N.over, N.overSent], O: [O.over, O.overSent] });
  check('㉝m a box filled anew with typed words is marked as typed, so a stale page does not reload over it; RED: it is not', both((s) => s.again.box === 'half a thought' && s.again.before === null) && N.again.held === true && O.again.held === false, { N: N.again, O: O.again });
  check('㉝m a bound typed on while Set is on its way, back to the one of before, stands over the landing and is what the next Set sends; RED: the box takes the landed one and nothing goes out', N.bound === '4G' && J(N.boundSent) === J(['8G', '4G']) && O.bound === '8G' && J(O.boundSent) === J(['8G']), { N: [N.bound, N.boundSent], O: [O.bound, O.boundSent] });
  check('㉝m …typed after the landing in the card that stayed under the hand: Set compares with the bound that landed; RED: with the one of before, and sends nothing', J(N.heldSent) === J(['8G', '4G']) && J(O.heldSent) === J(['8G']), { N: N.heldSent, O: O.heldSent });
  check('㉝m …another device\'s bound comes while the box is in use: what is typed then is what Set sends; RED: it is taken for unchanged, and nothing goes out', J(N.otherDevice) === J(['4G']) && J(O.otherDevice) === J([]), { N: N.otherDevice, O: O.otherDevice });
  check('㉝m a microphone listens for the answer, the caret nowhere: its box stays on the page over another job\'s news; RED: it is taken away, and the recording with it', N.mic === true && O.mic === false, { N: N.mic, O: O.mic });
  check('㉝m a press whose answer comes after the next question was drawn: that one stays, its words and the caret too; RED: the page says «Submitted» in its place', J(N.late) === J({ box: 'for 601', focus: true }) && O.late.box === null && both((s) => J(note(s.lateSent)) === J([1, 'for 600'])), { N: [N.late, N.lateSent], O: [O.late, O.lateSent] });
  check('㉝m an ended task whose question is still open: the half typed answer stands over its group folded and opened again, and so do the words of the question before; RED: a folded row counts as one that waits for no answer', N.ended.box === 'half typed' && N.ended.before === 'half a thought' && O.ended.box === '', { N: N.ended, O: O.ended });
  await evalJs(`(() => { window.fetch = __ty.real; delete window.__ty; return true; })()`);
});

// ── ㉞ (r4) a form opened BESIDE an undismissable one is found by its key: Set up box1 running, Set up box2 beside it, Set up box2 again ⇒ box2's RAISED (two set-ups, handlers +0) ──
await step('㉞', async () => {
  const setups = `[...document.querySelectorAll('.dialog-form, .dialog-overlay')].filter((r) => r.isConnected && /^Set up /.test(r.querySelector(':scope > .dialog > .dialog-header h3')?.textContent || '')).map((r) => r.id + '=' + r.querySelector(':scope > .dialog > .dialog-header h3').textContent)`;
  const h0 = await evalJs(HANDLERS);
  await evalJs(`(() => { app.sidebar._showBootstrapDialog({ id: 'h-dy1', name: 'box1' }); return true; })()`);
  await waitFor(`!!${byTitle('Set up box1')}?.querySelector('.bs-start')`, 10000);
  await waitFor(`${HANDLERS} > ${h0}`, 6000);
  await evalJs(`(() => { app.sidebar._showBootstrapDialog({ id: 'h-dy2', name: 'box2' }); return true; })()`);
  await waitFor(`!!${byTitle('Set up box2')}?.querySelector('.bs-start')`, 10000);
  await waitFor(`${HANDLERS} > ${h0 + 1}`, 6000);
  const h1 = await evalJs(HANDLERS);
  await evalJs(`(() => { app.sidebar._showBootstrapDialog({ id: 'h-dy2', name: 'box2' }); return true; })()`);
  await sleep(1200);
  const r = await evalJs(`({ setups: ${setups}, h2: ${HANDLERS}, front: (() => { const w = app.wm.windows.get(app.wm.activeWindowId); return w ? w.title : null; })() })`);
  await shot('34-beside-raised');
  check('㉞ Set up box1 running, Set up box2 beside it, then Set up box2 AGAIN ⇒ box2\'s set-up RAISED — two set-up forms, its live-log handler not doubled (981f70d6: a third «host-setup-dialog-3», a second Start and handler for box2)', r.setups.length === 2 && r.setups.filter((x) => /=Set up box2$/.test(x)).length === 1 && r.h2 === h1, { h0, h1, ...r });
  // ㉞ CONTROL (the shape 981f70d6 had — «a second Start and handler for box2»): box2 asked under ANOTHER key is not raised,
  // so a second set-up form for box2 registers its own live-log handler — the settled count reads +1: the settling takes only
  // a listener already due to leave, never a live one, so the leg can still go red
  await evalJs(`(() => { app.sidebar._showBootstrapDialog({ id: 'h-dy2-twin', name: 'box2' }); return true; })()`);
  await waitFor(`${HANDLERS} > ${r.h2}`, 6000);
  const hc = await evalJs(HANDLERS);
  check('㉞ CONTROL: box2 opened again under another key (not raised — the 981f70d6 shape) ⇒ its second live-log handler counts: the settled count reads h2 + 1', hc === r.h2 + 1, { h2: r.h2, hc });
  await closeForms(); await sleep(400);
});

// ── ㉟ (r4) a QUEUED form's caller is told: «Models — A» with an edit, then «Models — B» (the real openAccountModelsDialog) ⇒ A asks; Discard ⇒ B OPENS DRAWN (its models), its caller answered ──
await step('㉟', async () => {
  await evalJs(`(() => { window.__dyAmFetch = window.fetch; window.fetch = (u, o) => { const s = String((u && u.url) || u); const m = /\\/api\\/accounts\\/(acct-[AB])\\/models$/.exec(s); if (m && (!o || !o.method || o.method === 'GET')) { const id = m[1].slice(5); return Promise.resolve(new Response(JSON.stringify({ provider: { id: 'p-' + id, kind: 'self-hosted', label: 'Self-hosted or other', models: [{ id: 'model-' + id, label: 'model-' + id, context: 200000, caps: [] }], modelsSource: 'configured', aliases: {} }, editable: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })); } return window.__dyAmFetch(u, o); }; return true; })()`);   // stale-pins: kept — the suite's own fetch stub in the page, not a pin
  await evalJs(`(() => { __dyProbe.openAccountModelsDialog({ accountId: 'acct-A', name: 'A' }); return true; })()`);
  await waitFor(`!!document.querySelector('#account-models-dialog input.am-id')`, 8000);
  await tagIn(`document.getElementById('account-models-dialog')`, 'input.am-id', 'am-a');
  await realClick('[data-dy="am-a"]'); await typeText('-edited');
  await evalJs(`(() => { window.__dyAmB = 'pending'; __dyProbe.openAccountModelsDialog({ accountId: 'acct-B', name: 'B' }).then((v) => { window.__dyAmB = v === null ? 'null' : typeof v; }); return true; })()`);
  await sleep(700);
  const asked = await evalJs(`!!document.querySelector('#account-models-dialog .dialog-unsaved-discard')`);
  if (asked) { await tagIn(`document.getElementById('account-models-dialog')`, '.dialog-unsaved-discard', 'am-disc'); await realClick('[data-dy="am-disc"]'); }
  await sleep(1000);
  const r = await evalJs(`({ asked: ${asked}, roots: [...document.querySelectorAll('#account-models-dialog')].map((o) => ({ title: o.querySelector('h3')?.textContent, ids: [...o.querySelectorAll('input.am-id')].map((i) => i.value), loading: /Loading…/.test(o.querySelector('.dialog-body')?.textContent || '') })), caller: window.__dyAmB })`);
  await shot('35-queued-drawn');
  check('㉟ «Models — A» edited, then «Models — B» ⇒ A asks; Discard ⇒ B opens DRAWN (model-B) and its caller is answered (981f70d6: B stuck on «Loading…», the call returned null)', gateOf(r.asked) && r.roots.length === 1 && r.roots[0].title === 'Models — B' && r.roots[0].ids.join() === 'model-B' && !r.roots[0].loading && r.caller === 'object', r);
  await closeForms(); await evalJs(`(() => { document.querySelectorAll('#account-models-dialog').forEach((o) => o.remove()); return true; })()`); await sleep(300);   // (the probe bundle's own shell draws sheets: closeForms never sees them)
  await evalJs(`(() => { window.fetch = window.__dyAmFetch; delete window.__dyAmFetch; return true; })()`);
});

// ── ㊱ (r4) a picker's key is the field INSTANCE: two mount forms open at once, each with its 'mounts:mountpoint' field (Share a folder onto box1 · Mount a folder from box1), Browse… on each ⇒ two pickers; the second one's pick lands in ITS field ──
await step('㊱', async () => {
  await evalJs(`(() => { window.__dyMpFetch = window.fetch; window.fetch = (u, o) => { const s = String((u && u.url) || u); if (/\\/api\\/hosts\\/h-dy\\/dir-complete/.test(s)) return Promise.resolve(new Response(JSON.stringify({ listing: { home: '/home/u', machine: 'h-dy', dirs: { '~': { kids: ['work'] }, '~/work': { kids: [] } }, links: {}, localized: {}, mounts: [] } }), { headers: { 'Content-Type': 'application/json' } })); return window.__dyMpFetch(u, o); }; return true; })()`);
  const h = `{ id: 'h-dy', name: 'box1', transport: 'ssh', user: 'me' }`;
  const SHARE = 'Share a folder onto "box1"', PULL = 'Mount a folder from "box1" into this VibeSpace';
  await evalJs(`(() => { app.sidebar._showHostMountDialog(${h}); app.sidebar._showMachinePullDialog(${h}); return true; })()`);
  await waitFor(`!!${byTitle(SHARE)}?.querySelector('.pf-pick') && !!${byTitle(PULL)}?.querySelector('.pf-pick')`, 10000);
  // THE FIELD BY ITS IDENTITY (checkpoint 61's hosted red: the plain-words chain reworded both placeholders — src/lib/sidebar-mounts.js
  // — and the find by their old words came back empty, the step threw before its control): the INPUT whose controlled list's id
  // begins with the field's key — path-field.js sets `aria-controls` = `pf-list-<key>-…` on the input from its build (the list itself
  // is detached until it is opened) — inside the form found by its title; an empty find is a NAMED red
  const mpOf = (title, key) => `(() => { const r = ${byTitle(title)}; return r ? r.querySelector('input[aria-controls^=${JSON.stringify('pf-list-' + key + '-')}]') : null; })()`;
  const mp = (title) => mpOf(title, 'mounts:mountpoint');
  const found = await evalJs(`(() => { const a = ${mp(SHARE)}, b = ${mp(PULL)}; if (!a || !b) return { share: !!a, pull: !!b }; a.closest('.path-field').querySelector('.pf-pick').dataset.dy = 'mp-a'; b.closest('.path-field').querySelector('.pf-pick').dataset.dy = 'mp-b'; return { share: true, pull: true, same: a === b }; })()`);
  check(`㊱ each form's «mount point» field found by its identity — the path field keyed 'mounts:mountpoint', inside the form found by its title (share ${found.share}, pull ${found.pull})`, gateOf(found.share) && gateOf(found.pull) && !found.same, found);
  const none = await evalJs(`(() => { const a = ${mpOf(SHARE, 'mounts:no-such-field')}, b = ${mpOf(PULL, 'mounts:no-such-field')}; return { share: !!a, pull: !!b }; })()`);
  check(`㊱ CONTROL: the same finder asked for a field the forms do not have ('mounts:no-such-field') comes back EMPTY (share ${none.share}, pull ${none.pull}) — the finder can fail`, !none.share && !none.pull, none);
  const oldWords = await evalJs(`[...document.querySelectorAll('input[placeholder^="default: ~/vibespace-"]')].length`);
  check(`㊱ CONTROL: the base's find by the placeholder's old words comes back EMPTY on this page (${oldWords}) — the field's key, not its words, is what finds it`, oldWords === 0, oldWords);
  if (!(found.share && found.pull)) { await closeForms(); await evalJs(`(() => { window.fetch = window.__dyMpFetch; delete window.__dyMpFetch; return true; })()`); return; }
  const front = (title) => evalJs(`(() => { const r = ${byTitle(title)}; const w = r && r.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.revealWindow(x.id); return true; })()`);
  let firstOpened = false;
  for (let i = 0; i < 2 && !firstOpened; i++) { await front(SHARE); await sleep(400); await realClick('[data-dy="mp-a"]'); firstOpened = await waitFor(`document.querySelectorAll('.dialog.pf-picker').length >= 1`, 8000); }
  check('㊱ (control) the first form\'s Browse… opens its picker', verdictOf(firstOpened));
  await sleep(500);
  await front(PULL); await sleep(300);
  await realClick('[data-dy="mp-b"]');
  await sleep(1200);
  const n2 = await evalJs(`document.querySelectorAll('.dialog.pf-picker').length`);
  // the picker in front is the one the second Browse… opened (or, on 981f70d6, the first one raised by it): its «go» picks
  await evalJs(`(() => { const w = app.wm.windows.get(app.wm.activeWindowId); const go = w && w.element.querySelector('.pf-picker [data-act="go"]'); if (go) go.dataset.dy = 'go-b'; return !!go; })()`);
  await shot('36-two-pickers');
  await realClick('[data-dy="go-b"]');
  await sleep(800);
  const r = await evalJs(`({ pickers: ${n2}, share: ${mp(SHARE)}?.value ?? null, pull: ${mp(PULL)}?.value ?? null })`);
  check('㊱ two mount forms open at once, each with its «mount point» field (the same field id \'mounts:mountpoint\') ⇒ Browse… on each opens ITS picker (two), and the second one\'s pick lands in ITS field — the first untouched (981f70d6: the second Browse… raised the first picker, the pick went into the other form — Task Detail\'s rows the same)', r.pickers === 2 && !!r.pull && !r.share, r);
  await closeForms(); await sleep(300);
  await evalJs(`(() => { window.fetch = window.__dyMpFetch; delete window.__dyMpFetch; return true; })()`);
});

// ── ㊲ (r4) an app request's key is the request: Remove gimp, then Remove inkscape (the real showInstallDialog) ⇒ the inkscape plan, asked and shown ──
await step('㊲', async () => {
  await evalJs(`(() => { window.__dyInsFetch = window.fetch; window.__dyPlans = []; window.fetch = (u, o) => { const s = String((u && u.url) || u); if (/\\/api\\/apps\\/plan$/.test(s)) { const b = JSON.parse((o && o.body) || '{}'); window.__dyPlans.push(b.request && b.request.entryId); return Promise.resolve(new Response(JSON.stringify({ plan: { ok: true, canRun: true, commands: ['sudo apt-get remove -y ' + (b.request && b.request.entryId)] }, request: b.request, digest: 'd-' + (b.request && b.request.entryId) }), { status: 200, headers: { 'Content-Type': 'application/json' } })); } return window.__dyInsFetch(u, o); }; return true; })()`);   // stale-pins: kept — the suite's own fetch stub in the page, not a pin
  await evalJs(`__dyProbe.showInstallDialog({ hostId: 'local', label: null }, { what: 'app', request: { kind: 'remove', entryId: 'gimp' } }).then(() => true)`);
  await sleep(500);
  await evalJs(`__dyProbe.showInstallDialog({ hostId: 'local', label: null }, { what: 'app', request: { kind: 'remove', entryId: 'inkscape' } }).then(() => true)`);
  await sleep(800);
  const r = await evalJs(`({ shown: [...document.querySelectorAll('[id^="desktop-install-dialog"]')].map((o) => ({ title: o.querySelector('h3')?.textContent, commands: o.querySelector('.desktop-install-pre')?.textContent })), plans: window.__dyPlans })`);
  await shot('37-install-inkscape');
  check('㊲ Remove gimp, then Remove inkscape ⇒ the inkscape plan is asked for and shown — its Remove runs apt-get remove inkscape (981f70d6: «Remove gimp» raised, the inkscape plan never fetched)', r.shown.length === 1 && gateOf(/inkscape/.test(r.shown[0].title || '')) && gateOf(/remove -y inkscape/.test(r.shown[0].commands || '')) && r.plans.join() === 'gimp,inkscape', r);
  await closeForms(); await evalJs(`(() => { document.querySelectorAll('[id^="desktop-install-dialog"]').forEach((o) => o.remove()); return true; })()`); await sleep(300);   // (the probe's own sheets)
  await evalJs(`(() => { window.fetch = window.__dyInsFetch; delete window.__dyInsFetch; return true; })()`);
});

// ── ㊳ (r4) the phone keyboard rule is the yield law's: New Session (the STATIC sheet) at 390 × 844 with the keyboard up ⇒ its header stays on screen at the top ──
await step('㊳', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(900);
  await evalJs(`(() => { app.showNewSessionDialog(); return true; })()`);
  await waitFor(`!document.getElementById('dialog-overlay').classList.contains('hidden') && !!document.querySelector('#dialog-new-session .ns-head')`, 8000);
  await sleep(500);
  const before = await evalJs(`(() => { const h = document.querySelector('#dialog-new-session .ns-head').getBoundingClientRect(); return [Math.round(h.top), Math.round(h.bottom)]; })()`);
  await evalJs(`(() => { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => 400 }); window.visualViewport.dispatchEvent(new Event('resize')); return true; })()`);
  await sleep(700);
  const r = await evalJs(`(() => { const h = document.querySelector('#dialog-new-session .ns-head').getBoundingClientRect(); return { kbOpen: document.documentElement.classList.contains('vs-kb-open'), head: [Math.round(h.top), Math.round(h.bottom)] }; })()`);
  await shot('38-newsession-keyboard');
  check('㊳ New Session (the static sheet) on the phone with the keyboard up ⇒ its header stays at the top, on screen (981f70d6: −172..−78 — the sheets\' keyboard rule shrank the static overlay)', gateOf(r.kbOpen) && r.head[0] >= 0 && r.head[0] <= 4 && r.head[1] > r.head[0], { before, ...r });
  await evalJs(`(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); app.hideDialogs(); return true; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(800);
});

// ── ㊴ (r5) the design window's BOTTOM SHEETS on the phone (390 × 844) with the keyboard up (344): they stand ON the keyboard, the header on screen ──
await step('㊴', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(900);
  const out = {};
  for (const [cls, title] of [['design-composer-sheet', 'Comment on this element'], ['design-sheet', 'Artboards']]) {
    await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'r5-${cls}', title: ${J(title)}, kind: 'form', escapeToClose: true, dialogClass: '${cls}' });
      if ('${cls}' === 'design-sheet') { for (let i = 0; i < 40; i++) { const r = document.createElement('div'); r.className = 'design-sheet-row'; r.textContent = 'board ' + i; sh.body.append(r); } }
      else { const ta = document.createElement('textarea'); ta.rows = 4; sh.body.append(ta); const f = document.createElement('div'); f.className = 'design-composer-foot'; const b = document.createElement('button'); b.className = 'btn-create dy-r5-send'; b.textContent = 'Send'; f.append(b); sh.body.append(f); }
      window.__dyR5Sheet = sh; return true; })()`);
    await waitFor(`!!document.getElementById('plugin-dyprobe-r5-${cls}')?.classList.contains('form-sheet')`, 8000);
    await sleep(400);
    await evalJs(`(() => { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => 500 }); window.visualViewport.dispatchEvent(new Event('resize')); return true; })()`);
    await sleep(700);
    out[cls] = await evalJs(`(() => { const sh = window.__dyR5Sheet; const R = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; }; return { kbOpen: document.documentElement.classList.contains('vs-kb-open'), inset: getComputedStyle(document.documentElement).getPropertyValue('--kb-inset').trim(), root: sh.dialog.parentElement.className, dialog: R(sh.dialog), head: R(sh.dialog.querySelector('.dialog-header')), send: R(sh.dialog.querySelector('.dy-r5-send')) }; })()`);
    await shot(`39-${cls}-keyboard`);
    await evalJs(`(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); window.__dyR5Sheet.close(); return true; })()`);
    await sleep(400);
  }
  const on = (o) => o.kbOpen && o.inset === '344px' && o.head && o.head[0] >= 0 && o.dialog && Math.abs(o.dialog[1] - 500) <= 8;
  check('㊴ the design window\'s bottom sheets on the phone with the keyboard up (344) ⇒ each stands ON the keyboard (its foot at 500), its header on screen, Send above the keyboard — no band (37c1b566: the composer at −52..156, Artboards −336..156 — the inset counted twice)', gateOf(on(out['design-composer-sheet'])) && out['design-composer-sheet'].send[1] <= 500 && verdictOf(on(out['design-sheet'])), out);
  await closeForms();
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(800);
});

// ── ㊵ (r5) a search's key is its subject: «foo» then «bar» (the panel's), two agent cards ⇒ two forms; «foo» again ⇒ raised (the real app.openChannelSearch) ──
await step('㊵', async () => {
  await evalJs(`(() => { window.__dySrFetch = window.fetch; window.fetch = (u, o) => { const s = String((u && u.url) || u); let body = null;
    if (s.startsWith('/api/channels/search/full')) body = { results: [], next: null };
    else if (s.startsWith('/api/channels/search')) { const q = new URL(s, location.origin).searchParams.get('q'); body = { results: [{ record: { at: Date.now(), text: 'hit for ' + q, id: 'r-' + q }, convId: 'c1', convTitle: 'Conv 1' }], coverage: { scanned: 1, total: 1 } }; }
    else if (/^\\/api\\/channels(\\?|$)/.test(s)) body = { adapters: [{ id: 'lark-1', label: 'Lark A', kind: 'lark' }, { id: 'slack-1', label: 'Slack B', kind: 'slack' }] };
    if (body) return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })); return window.__dySrFetch(u, o); }; return true; })()`);
  const snap = `[...document.querySelectorAll('.dialog-form[id^="chan-search-dialog"], .dialog-overlay[id^="chan-search-dialog"]')].filter((r) => r.isConnected).map((r) => r.querySelector('input[type=search]')?.value)`;   // (the roots — a title's id is <id>-title)
  await evalJs(`app.openChannelSearch({ adapterIds: ['lark-1', 'slack-1'], q: 'foo' }).then(() => true)`); await sleep(700);
  await evalJs(`app.openChannelSearch({ adapterIds: ['lark-1', 'slack-1'], q: 'bar' }).then(() => true)`); await sleep(700);
  const two = await evalJs(snap);
  await evalJs(`app.openChannelSearch({ adapterIds: ['lark-1', 'slack-1'], q: 'foo' }).then(() => true)`); await sleep(700);
  const again = await evalJs(`({ forms: ${snap}, front: (() => { const w = app.wm.windows.get(app.wm.activeWindowId); return w ? w.element.querySelector('input[type=search]')?.value : null; })() })`);
  await shot('40-two-searches');
  await closeForms(); await sleep(300);
  await evalJs(`app.openChannelSearch({ adapterIds: ['lark-1'], q: 'deploy', convId: 'c1', convTitle: 'Conv 1', memo: 'm1', searchedAt: 11 }).then(() => true)`); await sleep(700);
  await evalJs(`app.openChannelSearch({ adapterIds: ['lark-1'], q: 'rollback', convId: 'c1', convTitle: 'Conv 1', memo: 'm2', searchedAt: 12 }).then(() => true)`); await sleep(700);
  const cards = await evalJs(snap);
  check('㊵ the panel\'s «Search messages for "foo"», then "bar" ⇒ two forms, each its own words; «foo» again ⇒ raised (still two, foo\'s in front); two agent cards ⇒ two forms (37c1b566: one form keyed «undefined:» — bar raised foo\'s results, the second card showed the first\'s)', two.length === 2 && two.slice().sort().join() === 'bar,foo' && again.forms.length === 2 && again.front === 'foo' && cards.length === 2 && cards.slice().sort().join() === 'deploy,rollback', { two, again, cards });
  await closeForms(); await sleep(300);
  await evalJs(`(() => { window.fetch = window.__dySrFetch; delete window.__dySrFetch; return true; })()`);
});

// ── ㊶ (r5) a key names the value its caller PREFILLS: a second .deb, a second folder shared onto a one-machine hub, a second helper request ⇒ the second subject's own form ──
await step('㊶', async () => {
  await evalJs(`(() => { window.__dyPfFetch = window.fetch; window.__dyPf = []; window.fetch = (u, o) => { const s = String((u && u.url) || u); window.__dyPf.push(s + (o && o.body ? ' ' + o.body : ''));
    if (/\\/api\\/apps\\/(plan|helper-prompt)/.test(s)) return Promise.resolve(new Response(JSON.stringify({ error: 'stub' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    return window.__dyPfFetch(u, o); }; return true; })()`);
  const vals = (sel) => `[...document.querySelectorAll(${J(sel)})].filter((i) => i.isConnected).map((i) => i.value)`;
  await evalJs(`(() => { app.openDebInstall({ path: '/home/u/a.deb' }); return true; })()`); await sleep(600);
  await evalJs(`(() => { app.openDebInstall({ path: '/home/u/b.deb' }); return true; })()`); await sleep(800);
  const deb = await evalJs(vals('.app-deb-path'));
  await closeForms(); await sleep(300);
  const h = `{ id: 'h-dy5', name: 'box5' }`;
  await evalJs(`(() => { app.sidebar._showHostMountDialog(${h}, '/data/F1'); return true; })()`); await sleep(600);
  await evalJs(`(() => { app.sidebar._showHostMountDialog(${h}, '/data/F2'); return true; })()`); await sleep(800);
  const share = await evalJs(`[...document.querySelectorAll('.dialog-form[id^="share-onto-dialog"], .dialog-overlay[id^="share-onto-dialog"]')].filter((r) => r.isConnected).map((r) => r.querySelector('input')?.value)`);
  await closeForms(); await sleep(300);
  await evalJs(`(() => { __dyProbe.openAgentHelp(app, { hostId: 'local', label: null }, { request: 'gimp' }); return true; })()`); await sleep(400);
  await evalJs(`(() => { __dyProbe.openAgentHelp(app, { hostId: 'local', label: null }, { request: 'inkscape' }); return true; })()`); await sleep(600);
  const help = await evalJs(vals('.app-help-request'));
  await shot('41-prefilled-subjects');
  await evalJs(`(() => { document.querySelectorAll('[id^="app-help-dialog"]').forEach((o) => o.remove()); return true; })()`);   // (the probe's own sheets)
  check('㊶ a second .deb (Files → Install this package…), a second folder shared onto a one-machine hub, a second helper request ⇒ the SECOND subject\'s form (the first, untouched, gave way through its door) (37c1b566: the first form raised — b.deb planned a.deb, F2 mounted F1, «inkscape» started a helper on «gimp»)', deb.join() === '/home/u/b.deb' && share.join() === '/data/F2' && help.join() === 'inkscape', { deb, share, help });
  await closeForms(); await sleep(300);
  await evalJs(`(() => { window.fetch = window.__dyPfFetch; delete window.__dyPfFetch; return true; })()`);
});

// ── ㊷ (r5) Task Detail repainted under an open picker: rows are KEYED (the field and its picker carried over); a pick lands; a row removed under its picker closes it, said ──
await step('㊷', async () => {
  for (const d of ['dy-rowA', 'dy-rowB', 'dy-rowC']) fs.mkdirSync(path.join(home, d), { recursive: true });
  const row = (d) => ({ path: path.join(home, d), note: '', tell: null, tags: [], share: null });
  const mk = await (await fetch(`${origin}/api/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ title: 'DY rows' }) })).json();
  const tid = mk && mk.task && mk.task.id;
  const patchT = async (body) => (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J(body) })).json();
  await patchT({ ctx: [row('dy-rowA'), row('dy-rowB')] });
  await waitFor(`!!app.sidebar._taskById(${J(tid)}) && (app.sidebar._taskById(${J(tid)}).ctx || []).length === 2`, 10000);
  await evalJs(`(() => { app.openTaskDetail(${J(tid)}, { tab: 'settings' }); return true; })()`);
  await waitFor(`document.querySelectorAll('.ctx-row[data-row] .ctx-path-input').length === 2`, 10000);
  await sleep(600);
  const tagA = `(() => { document.querySelectorAll('[data-dy="row-a-pick"]').forEach((x) => { delete x.dataset.dy; }); const i = [...document.querySelectorAll('.ctx-path-input')].find((x) => x.value.endsWith('dy-rowA')); const b = i && i.closest('.path-field')?.querySelector('.pf-pick'); if (!b) return false; b.dataset.dy = 'row-a-pick'; i.dataset.dyKept = i.dataset.dyKept || 'A'; return true; })()`;
  await evalJs(tagA);
  await realClick('[data-dy="row-a-pick"]');
  const opened = await waitFor(`document.querySelectorAll('.dialog.pf-picker').length === 1 && !!document.querySelector('.dialog.pf-picker .pf-tn')`, 10000);
  await evalJs(`(() => { const p = document.querySelector('.dialog.pf-picker'); p.dataset.dyOld = '1'; return true; })()`);
  // a tasks-updated broadcast (row B's note changed elsewhere) repaints Task Detail under the open picker
  await patchT({ ctx: [row('dy-rowA'), { ...row('dy-rowB'), note: 'changed elsewhere' }] });
  await waitFor(`[...document.querySelectorAll('.ctx-note-input')].some((x) => x.value === 'changed elsewhere')`, 8000);
  await sleep(500);
  const kept = await evalJs(`(() => { const i = [...document.querySelectorAll('.ctx-path-input')].find((x) => x.value.endsWith('dy-rowA')); return !!i && i.dataset.dyKept === 'A'; })()`);
  await evalJs(tagA);
  const front = (sel) => evalJs(`(() => { const r = document.querySelector(${J(sel)}); const w = r && r.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.revealWindow(x.id); return true; })()`);
  await evalJs(`(() => { const w = [...app.wm.windows.values()].find((x) => x.element.querySelector('.ctx-path-input')); if (w) app.wm.revealWindow(w.id); return true; })()`); await sleep(300);
  await realClick('[data-dy="row-a-pick"]');
  await sleep(1200);
  const pickers = await evalJs(`document.querySelectorAll('.dialog.pf-picker').length`);
  // the pick in the picker that was open BEFORE the repaint: ~/dy-rowC, «Choose this folder»
  await front('.dialog.pf-picker[data-dy-old]'); await sleep(300);
  let found = await tagIn(`document.querySelector('.dialog.pf-picker[data-dy-old]')`, '[data-sel$="dy-rowC"]', 'pk-c');
  if (!found) { await tagIn(`document.querySelector('.dialog.pf-picker[data-dy-old]')`, '.pf-pk-q', 'pk-q'); await realClick('[data-dy="pk-q"]'); await typeText('dy-rowC'); await sleep(1200); found = await tagIn(`document.querySelector('.dialog.pf-picker[data-dy-old]')`, '[data-sel$="dy-rowC"]', 'pk-c'); }
  if (found) await realClick('[data-dy="pk-c"]'); await sleep(500);
  await tagIn(`document.querySelector('.dialog.pf-picker[data-dy-old]')`, '[data-act="go"]', 'pk-go');
  await realClick('[data-dy="pk-go"]'); await sleep(1200);
  const rows1 = (await (await fetch(`${origin}/api/tasks`)).json()).tasks.find((x) => x.id === tid).ctx.map((r) => path.basename(r.path));
  await closeForms(); await sleep(400);
  // row B removed (elsewhere) while ITS picker is open ⇒ the picker closes, said
  await evalJs(`(() => { const w = [...app.wm.windows.values()].find((x) => x.element.querySelector('.ctx-path-input')); if (w) app.wm.revealWindow(w.id); document.querySelectorAll('[data-dy="row-b-pick"]').forEach((x) => { delete x.dataset.dy; }); const i = [...document.querySelectorAll('.ctx-path-input')].find((x) => x.value.endsWith('dy-rowB')); const b = i && i.closest('.path-field')?.querySelector('.pf-pick'); if (b) b.dataset.dy = 'row-b-pick'; return !!b; })()`);
  await sleep(300);
  await realClick('[data-dy="row-b-pick"]');
  await waitFor(`document.querySelectorAll('.dialog.pf-picker').length === 1`, 10000);
  const cur = (await (await fetch(`${origin}/api/tasks`)).json()).tasks.find((x) => x.id === tid).ctx;
  await patchT({ ctx: cur.filter((r) => !r.path.endsWith('dy-rowB')) });
  await sleep(1500);
  const gone = await evalJs(`({ pickers: document.querySelectorAll('.dialog.pf-picker').length, toast: [...document.querySelectorAll('.toast, .global-toast, [class*="toast"]')].map((x) => x.textContent).filter((x) => /picker was for is gone/.test(x)).length })`);
  await shot('42-task-detail-rows');
  check('㊷ Task Detail repainted by a tasks-updated broadcast under row A\'s open picker ⇒ row A\'s field is KEPT (the same element), Browse… again RAISES the one picker, and its pick (~/dy-rowC) lands in row A (37c1b566: a second picker opened, the first one\'s pick wrote nothing, in silence)', gateOf(opened) && gateOf(kept) && pickers === 1 && rows1[0] === 'dy-rowC', { opened, kept, pickers, rows1 });
  check('㊷ row B removed elsewhere while ITS picker is open ⇒ the picker closes and SAYS so (37c1b566: the picker stayed, its pick dropped in silence)', gone.pickers === 0 && gone.toast >= 1, gone);
  await closeForms(); await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.element.querySelector('.ctx-path-input')) app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  await fetch(`${origin}/api/tasks/${tid}`, { method: 'DELETE' });
});

// ── ㊸ (r5) the open form ended by its caller's overlay.remove() while another subject waits behind its ask ⇒ that one OPENS (ready answered, the end named) ──
await step('㊸', async () => {
  const r = await evalJs(`(async () => {
    const tick = (ms) => new Promise((res) => setTimeout(res, ms));
    window.__dyDirty = true;
    const open = (k) => __dy.api().createModalShell({ id: 'r5q', key: k, title: 'Queue ' + k, escapeToClose: true, kind: 'form', unsaved: { isDirty: () => k === 'A' && window.__dyDirty, save: async () => true } });
    const A = open('A'); A.body.innerHTML = '<input class="dy-r5q">';
    await tick(400);
    const B = open('B'); let st = 'pending'; B.ready.then((v) => { st = v ? 'opened' : 'null'; });
    await tick(500);
    const asked = { asked: !!B.asked, question: !!A.dialog.querySelector('.dialog-unsaved') };
    A.overlay.remove(); await tick(700);
    return { ...asked, bReady: st, aEndedBy: A.endedBy === undefined ? '(none)' : A.endedBy, bLive: B.live(), bWindow: !!B.overlay.closest('.window') };
  })()`);
  await shot('43-remove-opens-queued');
  check('㊸ A (unsaved) asks before B opens; A\'s caller ends it with overlay.remove() ⇒ B OPENS in its window (ready answered), A\'s end named «removed» (37c1b566: B\'s ready pending for ever, asking B again a silent no-op)', gateOf(r.asked) && gateOf(r.question) && r.bReady === 'opened' && gateOf(r.bLive) && gateOf(r.bWindow) && r.aEndedBy === 'removed', r);
  await closeForms(); await sleep(300);
});

// ── ㊹ (r5) a person's ask while the open form is DIRTY and stands BEHIND the chat ⇒ that form is raised, its «unsaved changes» question seen ──
await step('㊹', async () => {
  await evalJs(`(() => { window.__dyDirty2 = true; const A = __dy.api().createModalShell({ id: 'r5cov', key: 'A', title: 'Covered A', escapeToClose: true, kind: 'form', unsaved: { isDirty: () => window.__dyDirty2, save: async () => true } }); A.body.innerHTML = '<input class="dy-r5cov">'; window.__dyCovA = A; return true; })()`);
  await sleep(600);
  await evalJs(`(() => { const c = __dy.chatWin(); if (c) app.wm.revealWindow(c.id); return true; })()`);
  await sleep(600);
  const before = await evalJs(`({ active: (() => { const w = app.wm.windows.get(app.wm.activeWindowId); return w ? w.type : null; })() })`);
  await evalJs(`(() => { window.__dyCovB = __dy.api().createModalShell({ id: 'r5cov', key: 'B', title: 'Covered B', escapeToClose: true, kind: 'form' }); return true; })()`);
  await sleep(900);
  const r = await evalJs(`(() => { const A = window.__dyCovA; const q = A.dialog.querySelector('.dialog-unsaved'); const w = app.wm.windows.get(app.wm.activeWindowId); return { question: !!q, activeIsA: !!w && w.element.contains(A.overlay), seen: !!q && __dy.hitIn(q.querySelector('.dialog-unsaved-card') || q), bAsked: !!window.__dyCovB.asked }; })()`);
  await shot('44-covered-question-raised');
  check('㊹ «Covered A» has unsaved edits and stands BEHIND the chat; the person asks for B (another subject, the same id) ⇒ A is RAISED — the active window — and its «unsaved changes» question is SEEN (hit-testable), B waits on it (37c1b566: A stayed behind the chat, the question drawn in a window the person was not in, the keys still the chat\'s)', before.active === 'chat' && gateOf(r.question) && gateOf(r.activeIsA) && gateOf(r.seen) && verdictOf(r.bAsked), { before, ...r });
  await evalJs(`(() => { window.__dyDirty2 = false; return true; })()`);
  await closeForms(); await sleep(300);
});

// ── ㊺ (r5) a script focus moving WITHIN a form that stands behind (the focus already inside it) ⇒ ONE focusin, no bounce (the guard is bounded) ──
await step('㊺', async () => {
  await evalJs(`(() => { const A = __dy.api().createModalShell({ id: 'r5fg', title: 'Focus guard', escapeToClose: true, kind: 'form' }); A.body.innerHTML = '<input class="dy-fg1"><input class="dy-fg2">'; window.__dyFg = A; return true; })()`);
  await waitFor(`!!document.querySelector('.dy-fg1')?.closest('.window')`, 8000);
  await sleep(500);
  await realClick('.dy-fg1');
  await sleep(300);
  await evalJs(`(() => { const c = __dy.chatWin(); if (c) app.wm.focusWindow(c.id); return true; })()`);   // another window active — the DOM focus stays in the form
  await sleep(300);
  const r = await evalJs(`(() => { const A = window.__dyFg; const pre = { inside: A.overlay.contains(document.activeElement), activeIsA: (() => { const w = app.wm.windows.get(app.wm.activeWindowId); return !!w && w.element.contains(A.overlay); })() };
    let n = 0; const count = () => { n++; }; document.addEventListener('focusin', count, true);
    const t0 = performance.now(); let threw = null; try { document.querySelector('.dy-fg2').focus(); } catch (e) { threw = String(e).slice(0, 80); }
    const ms = Math.round(performance.now() - t0); document.removeEventListener('focusin', count, true);
    return { ...pre, focusins: n, ms, threw, now: document.activeElement && document.activeElement.className }; })()`);
  check('㊺ the focus inside a form standing behind; a script focus moves WITHIN it ⇒ ONE focusin, the move allowed (37c1b566: the guard sent it back to the field it came from, whose focusin sent it back again — 43 focusins here and the move refused; the acceptance\'s run overflowed the stack)', gateOf(r.inside) && !r.activeIsA && r.focusins === 1 && !r.threw && r.now === 'dy-fg2', r);
  await closeForms(); await sleep(300);
});

// ── ㊻ (r6) the doc editor's Link form: its subject is the LINK — Link on «design notes», then (that form open) on «tracker» ⇒ two forms, the second edits tracker ──
await step('㊻', async () => {
  const LP = path.join(home, 'dy-links.md');
  fs.writeFileSync(LP, '# Links\n\nRead the [design notes](https://example.com/design) before you start.\n\nThe [tracker](https://tracker.example.org/board) has the rest.\n');
  await evalJs(`(() => { app.openFile(${J(LP)}, 'dy-links.md', {}); return true; })()`);
  const up = await waitFor(`(() => { for (const w of app.wm.windows.values()) { const pm = w.content && w.content.querySelector('.doc-page .ProseMirror'); if (pm && pm.querySelectorAll('a[href]').length >= 2) return true; } return false; })()`, 20000);
  await sleep(800);
  const tagA = (txt, name) => evalJs(`(() => { document.querySelectorAll('[data-dy="${name}"]').forEach((x) => { delete x.dataset.dy; }); const a = [...document.querySelectorAll('.doc-page .ProseMirror a')].find((x) => x.textContent === ${J(txt)}); if (!a) return false; a.dataset.dy = ${J(name)}; return true; })()`);
  const ctrlK = async () => { await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 }); await sleep(700); };
  const forms = `[...document.querySelectorAll('.doc-link-dialog')].map((d) => ({ href: (d.querySelector('input.doc-link-href') || {}).value, text: (d.querySelector('input.doc-link-text') || {}).value }))`;
  await tagA('design notes', 'dy-la'); await realClick('[data-dy="dy-la"]'); await sleep(400);
  await ctrlK();
  const first = await evalJs(forms);
  // the form yields: the person goes back into the document, the caret on the OTHER link, and asks again
  await tagA('tracker', 'dy-lb'); await realClick('[data-dy="dy-lb"]'); await sleep(500);
  await ctrlK();
  const second = await evalJs(forms);
  await evalJs(`(() => { const d = [...document.querySelectorAll('.doc-link-dialog')].find((x) => (x.querySelector('input.doc-link-text') || {}).value === 'tracker') || [...document.querySelectorAll('.doc-link-dialog')].pop(); const i = d.querySelector('input.doc-link-href'); i.focus(); i.select(); return true; })()`);
  await typeText('https://example.com/NEW'); await key('Enter', 'Enter', 13); await sleep(900);
  const links = await evalJs(`[...document.querySelectorAll('.doc-page .ProseMirror a')].map((a) => [a.textContent, a.getAttribute('href')])`);
  // the first link asked again ⇒ ITS form, raised (one form for one link)
  await tagA('design notes', 'dy-la'); await realClick('[data-dy="dy-la"]'); await sleep(400);
  await ctrlK();
  const again = await evalJs(forms);
  await shot('46-doc-link-two');
  console.log('  ㊻ ' + J({ first, second, links, again }));
  check('㊻ Link on «design notes», then — its form open — on «tracker» ⇒ a second form, prefilled with TRACKER\'s address, beside the first; its Apply rewrites «tracker», «design notes» untouched; «design notes» asked again ⇒ its own form raised, one per link (0ae9fbcb: the key was the document — the second ask raised the first form, still showing design\'s address, and Apply rewrote «design notes»)',
    gateOf(up) && first.length === 1 && first[0].href === 'https://example.com/design' && second.length === 2 && gateOf(second.some((f) => f.text === 'tracker' && f.href === 'https://tracker.example.org/board'))
    && gateOf(links.some(([t, h]) => t === 'tracker' && h === 'https://example.com/NEW')) && gateOf(links.some(([t, h]) => t === 'design notes' && h === 'https://example.com/design')) && again.length === 1 && again[0].text === 'design notes', { up, first, second, links, again });
  await closeForms(); await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.content && w.content.querySelector('.doc-page')) { w.onCloseRequest = null; app.wm.closeWindow(w.id); } return true; })()`); await sleep(400);
});

// ── ㊼ (r6) the design sheets' containing block is DECLARED: absolute in their fixed overlay — with the overlay's backdrop-filter gone (Safari before 18) they still stand on the keyboard ──
await step('㊼', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(900);
  const out = {};
  for (const cls of ['design-composer-sheet', 'design-sheet']) {
    await evalJs(`(() => { const sh = __dy.api().createModalShell({ id: 'r6-${cls}', title: 'Sheet', kind: 'form', escapeToClose: true, dialogClass: '${cls}' }); const f = document.createElement('div'); f.className = 'design-composer-foot'; const b = document.createElement('button'); b.className = 'btn-create dy-r6-send'; b.textContent = 'Send'; f.append(b); sh.body.append(f); window.__dyR6Sheet = sh; return true; })()`);
    await waitFor(`!!document.getElementById('plugin-dyprobe-r6-${cls}')?.classList.contains('form-sheet')`, 8000);
    await sleep(400);
    await evalJs(`(() => { Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => 500 }); window.visualViewport.dispatchEvent(new Event('resize')); return true; })()`);
    await sleep(700);
    out[cls] = await evalJs(`(() => { const sh = window.__dyR6Sheet, ov = sh.dialog.parentElement; const R = (e) => { const q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; };
      const read = () => ({ dialog: R(sh.dialog), send: R(sh.dialog.querySelector('.dy-r6-send')) });
      const withFilter = read(); const cs = getComputedStyle(sh.dialog);
      const o = { position: cs.position, offsetParentIsOverlay: sh.dialog.offsetParent === ov, overlayPosition: getComputedStyle(ov).position, withFilter };
      ov.style.backdropFilter = 'none'; ov.style.webkitBackdropFilter = 'none';   // the engine that drops the unprefixed property
      o.filterNow = getComputedStyle(ov).backdropFilter; o.withoutFilter = read(); return o; })()`);
    await shot(`47-${cls}-no-filter`);
    await evalJs(`(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); window.__dyR6Sheet.close(); return true; })()`);
    await sleep(400);
  }
  console.log('  ㊼ ' + J(out));
  const on = (o) => o.position === 'absolute' && o.offsetParentIsOverlay && o.overlayPosition === 'fixed' && o.filterNow === 'none' && Math.abs(o.withoutFilter.dialog[1] - 500) <= 8 && o.withoutFilter.send[1] <= 500 && o.withoutFilter.dialog[0] >= 0 && Math.abs(o.withFilter.dialog[1] - 500) <= 8;
  check('㊼ the design window\'s bottom sheets on the phone, keyboard up (344): each sheet\'s containing block is its FIXED overlay by declaration (position: absolute, offsetParent = the overlay) — with the overlay\'s backdrop-filter gone it still stands on the keyboard, Send above it (0ae9fbcb: position fixed, its containing block the filter\'s side effect — without it the composer fell to 727..844, under the keyboard)', gateOf(on(out['design-composer-sheet'])) && verdictOf(on(out['design-sheet'])), out);
  await closeForms();
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(800);
});

// ── ㊽ (r6) Task Detail's «+ Add a path…» after an add ⇒ an empty box with its empty-box hint (never the added path's facts); a kept row is painted as the world is now ──
await step('㊽', async () => {
  for (const d of ['dy-addA', 'dy-addB']) fs.mkdirSync(path.join(home, d), { recursive: true });
  fs.writeFileSync(path.join(home, 'dy-addB', 'a.txt'), 'x');
  const row = (d) => ({ path: path.join(home, d), note: '', tell: null, tags: [], share: null });
  const mk = await (await fetch(`${origin}/api/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ title: 'DY add' }) })).json();
  const tid = mk && mk.task && mk.task.id;
  await (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ ctx: [row('dy-addA')] }) })).json();
  await waitFor(`!!app.sidebar._taskById(${J(tid)}) && (app.sidebar._taskById(${J(tid)}).ctx || []).length === 1`, 10000);
  await evalJs(`(() => { app.openTaskDetail(${J(tid)}, { tab: 'settings' }); return true; })()`);
  await waitFor(`document.querySelectorAll('.ctx-row[data-row] .ctx-path-input').length === 1 && !!document.querySelector('.ctx-add-input')`, 10000);
  await sleep(800);
  const under0 = await evalJs(`(() => { const i = document.querySelector('.ctx-add-input'); i.dataset.dyOld = '1'; i.dataset.dy = 'dy-add'; return i.closest('.path-field').querySelector('.pf-under').textContent; })()`);
  await realClick('[data-dy="dy-add"]');
  await typeText(path.join(home, 'dy-addB'));
  // (B-ckpt61 THE CLASS: the line read once the machine ANSWERED for the typed text — the field's own state «ok» (the folder
  // found, its facts on the line), never a fixed 1.8 s and never the model's first paint; the bound only ends a wait that never comes)
  await waitFor(`document.querySelector('.ctx-add-input').closest('.path-field').dataset.state === 'ok'`, 15000);
  const underTyped = await evalJs(`document.querySelector('.ctx-add-input').closest('.path-field').querySelector('.pf-under').textContent`);
  await key('Enter', 'Enter', 13);
  await waitFor(`(app.sidebar._taskById(${J(tid)}).ctx || []).length === 2 && document.querySelectorAll('.ctx-row[data-row] .ctx-path-input').length === 2`, 10000);
  await sleep(2000);
  const after = await evalJs(`(() => { const all = [...document.querySelectorAll('.ctx-add-input')]; const i = all[0]; const w = i && i.closest('.path-field'); const a = [...document.querySelectorAll('.ctx-path-input')].find((x) => x.value.endsWith('dy-addA')); return { n: all.length, parent: i && i.parentElement ? i.parentElement.className : null, value: i ? i.value : null, focused: !!i && document.activeElement === i, state: w ? w.dataset.state : null, under: w ? w.querySelector('.pf-under').textContent : null, rowA: a ? a.closest('.path-field').querySelector('.pf-under').textContent : null }; })()`);
  await shot('48-add-row-after');
  console.log('  ㊽ ' + J({ under0, underTyped, after }));
  check('㊽ «+ Add a path…» typed ~/dy-addB, Enter, the row added (the tasks-updated repaint ran) ⇒ the add box is EMPTY, focused, its line the empty-box hint again (0ae9fbcb: the kept field kept «= ~/dy-addB ✓ 1 file» under an empty box, state ok)', gateOf(/dy-addB/.test(underTyped)) && after.value === '' && gateOf(after.focused) && after.under === under0 && after.state !== 'ok', { under0, underTyped, after });
  check('㊽ the kept row A is painted against the world as it is now — it never says its existing folder «does not exist» after the repaint (0ae9fbcb: the kept field was never repainted)', after.rowA !== null && !/does not exist/.test(after.rowA) && !/Asking the machine/.test(after.rowA), after);   // (B-ckpt61: nor stuck asking)
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.element.querySelector('.ctx-path-input')) app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  await fetch(`${origin}/api/tasks/${tid}`, { method: 'DELETE' });
});

// ── ㊾ (r7) «+ Add a path…» across a repaint from ANOTHER client: the empty box the person is in keeps its list open; one they
// emptied after an add that did not apply stays empty (f2c3b9c2 rebuilt the first, refilled the second from its stale words) ──
await step('㊾', async () => {
  fs.mkdirSync(path.join(home, 'dy-r7A'), { recursive: true });
  const mk = await (await fetch(`${origin}/api/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ title: 'DY add r7' }) })).json();
  const tid = mk && mk.task && mk.task.id;
  await (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ ctx: [{ path: path.join(home, 'dy-r7A'), note: '', tell: null, tags: [], share: null }] }) })).json();
  await waitFor(`!!app.sidebar._taskById(${J(tid)}) && (app.sidebar._taskById(${J(tid)}).ctx || []).length === 1`, 10000);
  await evalJs(`(() => { app.openTaskDetail(${J(tid)}, { tab: 'settings' }); return true; })()`);
  await waitFor(`document.querySelectorAll('.ctx-row[data-row] .ctx-path-input').length === 1 && !!document.querySelector('.ctx-add-input')`, 10000);
  await sleep(900);
  const read = `(() => { const i = document.querySelector('.ctx-add-input'); if (!i) return null; const w = i.closest('.ctx-add'); const lists = [...document.querySelectorAll('.pf-list')].filter((l) => !l.hidden && l.getClientRects().length); return { value: i.value, focused: document.activeElement === i, expanded: i.getAttribute('aria-expanded'), lists: lists.length, warn: w ? [...w.querySelectorAll('.ctx-warn')].map((x) => x.textContent).join(' | ') : null, same: i.dataset.dyOld === '1' }; })()`;
  const mark = () => evalJs(`(() => { const i = document.querySelector('.ctx-add-input'); i.dataset.dyOld = '1'; i.dataset.dy = 'dy-add7'; return true; })()`);
  const repaint = async (tag) => { await (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ objective: tag }) })).json(); const ok = await waitFor(`(document.querySelector('.task-detail-objective') || {}).value === ${J(tag)}`, 10000); await sleep(900); return ok; };
  // (a) a press into the EMPTY box (its list opens), then another client edits the description
  await mark(); await realClick('[data-dy="dy-add7"]'); await sleep(1500);
  const a1 = await evalJs(read); const rpA = await repaint('dy r7 repaint a'); const a2 = await evalJs(read);
  await shot('49a-add-list-open-after-repaint');
  // (a') Escape closes the list, the caret stays in the empty box — another client's edit again
  await mark(); await key('Escape', 'Escape', 27); await sleep(500);   // (marked again: this check stands on its own, whatever (a) did)
  const c1 = await evalJs(read); const rpC = await repaint('dy r7 repaint c'); const c2 = await evalJs(read);
  // (b) an add that does not apply (Enter on a path that is not there), the box emptied and left, then another client's edit
  await evalJs(`(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); return true; })()`); await sleep(600);
  await mark(); await realClick('[data-dy="dy-add7"]'); await typeText(path.join(home, 'dy-r7-nope')); await sleep(1500);
  await key('Enter', 'Enter', 13); await sleep(1800);
  const b1 = await evalJs(read);
  await evalJs(`(() => { const i = document.querySelector('.ctx-add-input'); i.focus(); i.select(); return true; })()`); await key('Backspace', 'Backspace', 8); await sleep(500);
  await evalJs(`(() => { const l = [...document.querySelectorAll('.task-detail-label')].find((x) => x.getClientRects().length); l.dataset.dy = 'dy-label7'; return true; })()`); await realClick('[data-dy="dy-label7"]'); await sleep(1500);
  const b2 = await evalJs(read); const rpB = await repaint('dy r7 repaint b'); const b3 = await evalJs(read);
  await shot('49b-add-emptied-after-repaint');
  console.log('  ㊾ ' + J({ a1, rpA, a2, c1, rpC, c2, b1, b2, rpB, b3 }));
  check('㊾ the EMPTY «+ Add a path…» box the person pressed into — its suggestion list open — is the same element across a repaint from another client, the caret in it, the list still open (f2c3b9c2: a new element, the list closed under the person)', gateOf(rpA) && gateOf(a1) && a1.expanded === 'true' && a1.lists >= 1 && gateOf(a2) && gateOf(a2.same) && gateOf(a2.focused) && a2.expanded === 'true' && a2.lists >= 1, { a1, a2 });
  check('㊾ the empty box with the caret in it, its list closed by Escape, is the same element across another client\'s edit, the caret still in it (the active element is read before the body is emptied)', gateOf(rpC) && gateOf(c1) && gateOf(c1.same) && gateOf(c1.focused) && c1.expanded === 'false' && gateOf(c2) && gateOf(c2.same) && verdictOf(c2.focused), { c1, c2 });
  check('㊾ a box the person EMPTIED after an add that did not apply stays empty across a repaint, no «Not applied» line under it (f2c3b9c2: refilled with the deleted path, «Not applied … was not found»)', gateOf(rpB) && gateOf(b1) && gateOf(/dy-r7-nope/.test(b1.value)) && gateOf(b2) && b2.value === '' && gateOf(b3) && b3.value === '' && !b3.warn, { b1, b2, b3 });
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.element.querySelector('.ctx-path-input')) app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  await fetch(`${origin}/api/tasks/${tid}`, { method: 'DELETE' });
});

// ── ㊿ (r8, B-292f) a ROW box the person is in survives another client's repaint; an emptied row drops its stale line; the
// keyboard road into «+ Add a path…» keeps its focus (r7 read the active element after the body was emptied, and inside a focusout) ──
await step('㊿', async () => {
  const dirA = path.join(home, 'dy-r8A'); fs.mkdirSync(dirA, { recursive: true });
  const mk = await (await fetch(`${origin}/api/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ title: 'DY rows r8' }) })).json();
  const tid = mk && mk.task && mk.task.id;
  await (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ ctx: [{ path: dirA, note: '', tell: null, tags: [], share: null }] }) })).json();
  await waitFor(`!!app.sidebar._taskById(${J(tid)}) && (app.sidebar._taskById(${J(tid)}).ctx || []).length === 1`, 10000);
  await evalJs(`(() => { app.openTaskDetail(${J(tid)}, { tab: 'settings' }); return true; })()`);
  await waitFor(`document.querySelectorAll('.ctx-row[data-row] .ctx-path-input').length === 1 && !!document.querySelector('.ctx-add-input')`, 10000);
  await sleep(900);
  const ROW = '.ctx-row[data-row] .ctx-path-input';
  const read = `(() => { const i = document.querySelector(${J(ROW)}); if (!i) return null; const row = i.closest('.ctx-row'), res = row && row.querySelector('.ctx-res'); const lists = [...document.querySelectorAll('.pf-list')].filter((l) => !l.hidden && l.getClientRects().length); return { value: i.value, focused: document.activeElement === i, expanded: i.getAttribute('aria-expanded'), lists: lists.length, same: i.dataset.dyOld === '1', res: res ? res.textContent : null, warn: !!(res && res.classList.contains('ctx-warn')) }; })()`;
  const repaint = async (tag) => { await (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ objective: tag }) })).json(); const ok = await waitFor(`(document.querySelector('.task-detail-objective') || {}).value === ${J(tag)}`, 10000); await sleep(900); return ok; };
  const leave = async () => { await evalJs(`(() => { const l = [...document.querySelectorAll('.task-detail-label')].find((x) => x.getClientRects().length); l.dataset.dy = 'dy-label8'; return true; })()`); await realClick('[data-dy="dy-label8"]'); await sleep(1500); };
  // (a) row A's box: pressed into, emptied (select all + Backspace — its list opens), then another client edits the description
  await evalJs(`(() => { const i = document.querySelector(${J(ROW)}); i.dataset.dyOld = '1'; i.dataset.dy = 'dy-row8'; return true; })()`);
  await realClick('[data-dy="dy-row8"]'); await sleep(600);
  await evalJs(`(() => { const i = document.querySelector('[data-dy="dy-row8"]'); i.focus(); i.select(); return true; })()`);
  await key('Backspace', 'Backspace', 8); await sleep(1200);
  const a1 = await evalJs(read); const rpA = await repaint('dy r8 repaint a'); const a2 = await evalJs(read);
  await shot('50a-row-emptied-after-repaint');
  await typeText('zz'); await sleep(600);
  const a3 = await evalJs(read);
  await key('Escape', 'Escape', 27); await leave(); await repaint('dy r8 settle a'); await sleep(600);
  // (b) row A: a path that does not apply (Enter), the box left (the held repaint draws «Not applied»), then emptied and left
  await evalJs(`(() => { const i = document.querySelector(${J(ROW)}); i.dataset.dy = 'dy-row8b'; return true; })()`);
  await realClick('[data-dy="dy-row8b"]');
  await evalJs(`(() => { const i = document.querySelector('[data-dy="dy-row8b"]'); i.focus(); i.select(); return true; })()`);
  await typeText(path.join(home, 'dy-r8-nope')); await sleep(1500);
  await key('Enter', 'Enter', 13); await sleep(1800);
  await (await fetch(`${origin}/api/tasks/${tid}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ objective: 'dy r8 held b0' }) })).json();
  const rpB0 = await waitFor(`(app.sidebar._taskById(${J(tid)}) || {}).objective === 'dy r8 held b0'`, 10000); await sleep(600);   // the broadcast reached the page; its repaint HELD (the box is typed in)
  await leave();
  const b1 = await evalJs(read);
  await evalJs(`(() => { const i = document.querySelector(${J(ROW)}); i.focus(); i.select(); return true; })()`);
  await key('Backspace', 'Backspace', 8); await sleep(500);
  await leave();
  const b2 = await evalJs(read);
  await shot('50b-row-emptied-line');
  // (c) Tab out of the Description while a broadcast's repaint waits (a group with NO rows: the next stop is «+ Add a path…»)
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.element.querySelector('.ctx-path-input, .ctx-add-input')) app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  const mk2 = await (await fetch(`${origin}/api/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ title: 'DY tab r8' }) })).json();
  const tid2 = mk2 && mk2.task && mk2.task.id;
  await waitFor(`!!app.sidebar._taskById(${J(tid2)})`, 10000);
  await evalJs(`(() => { app.openTaskDetail(${J(tid2)}, { tab: 'settings' }); return true; })()`);
  await waitFor(`!!document.querySelector('.ctx-add-input') && !!document.querySelector('.task-detail-objective')`, 10000); await sleep(900);
  await evalJs(`(() => { document.querySelector('.task-detail-objective').dataset.dy = 'dy-obj8'; document.querySelector('.ctx-add-input').dataset.dyOld = '1'; return true; })()`);
  await realClick('[data-dy="dy-obj8"]'); await sleep(300); await typeText('dy r8 words'); await sleep(300);
  await (await fetch(`${origin}/api/tasks/${tid2}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: J({ title: 'DY tab r8 renamed elsewhere' }) })).json();
  const landed = await waitFor(`(app.sidebar._taskById(${J(tid2)}) || {}).title === 'DY tab r8 renamed elsewhere'`, 10000);
  await key('Tab', 'Tab', 9);
  const readTab = `(() => { const ae = document.activeElement, add = document.querySelector('.ctx-add-input'); return { onAdd: !!add && ae === add, same: !!(add && add.dataset.dyOld === '1'), active: ae === document.body ? 'BODY' : (ae && (ae.className || ae.tagName)) }; })()`;
  const c1 = await evalJs(readTab); await sleep(1500); const c2 = await evalJs(readTab);
  console.log('  ㊿ ' + J({ a1, rpA, a2, a3, rpB0, b1, b2, landed, c1, c2 }));
  check('㊿ a ROW box the person EMPTIED (the caret in it, its list open) is the same element across another client\'s edit — empty, focused, its list open (the release: refilled with the row\'s path, the list closed)', gateOf(rpA) && gateOf(a1) && a1.value === '' && gateOf(a1.focused) && gateOf(a2) && gateOf(a2.same) && gateOf(a2.focused) && a2.value === '' && a2.expanded === 'true', { a1, a2 });
  check('㊿ …and what the person types next is what the box holds (the release: appended to the path the repaint wrote back)', !!a3 && a3.value === 'zz', a3);
  check('㊿ a row whose words did not apply, its box EMPTIED and left — its line no longer names the deleted words (the release: «Not applied: …/dy-r8-nope …» under an empty box until another client\'s edit)', gateOf(rpB0) && gateOf(b1) && gateOf(b1.warn) && gateOf(/dy-r8-nope/.test(b1.res || '')) && gateOf(b2) && b2.value === '' && !b2.warn && !/dy-r8-nope/.test(b2.res || ''), { b1, b2 });
  check('㊿ Tab out of the Description while another client\'s repaint waits ⇒ the focus is in «+ Add a path…», the same element (the release: the repaint ran inside the focusout with <body> active — the box rebuilt, the Tab lost)', gateOf(landed) && gateOf(c1) && gateOf(c1.onAdd) && gateOf(c1.same) && gateOf(c2) && verdictOf(c2.onAdd), { c1, c2 });
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.element.querySelector('.ctx-add-input')) app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  await fetch(`${origin}/api/tasks/${tid}`, { method: 'DELETE' }); await fetch(`${origin}/api/tasks/${tid2}`, { method: 'DELETE' });
});

// ── ⑲ the welcome never counts a form: the last chat closed with a form open, then the form — the empty desktop shows its welcome ──
await step('⑲', async () => {
  await evalJs(`(() => { app._pluginInstallDialog(() => {}); return true; })()`);
  const o = { ok: await waitFor(`!!document.getElementById('plugin-install-dialog')?.closest('.window')`, 8000) };
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type !== 'form') app.wm.closeWindow(w.id); return true; })()`); // the chat closed (its conversation runs on)
  await sleep(700);
  const a = await evalJs(`!document.getElementById('welcome').classList.contains('hidden')`);
  { const id = await formWinId(); if (id) await evalJs(`app.wm.closeWindow(${J(id)}); true`); }
  await sleep(700);
  const b = await evalJs(`({ welcome: !document.getElementById('welcome').classList.contains('hidden'), windows: app.wm.windows.size })`);
  await shot('19-welcome');
  check('⑲ the welcome never counts a form: the last chat closed while a form is open, then the form — the empty desktop shows its welcome', gateOf(o.ok) && gateOf(b.welcome) && b.windows === 0, { o, a, ...b });
});

// ── ⑧ CONTROL: the phone tier keeps the sheet ──
await step('⑧', async () => {
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await load();
  await evalJs(`app._pluginInstallDialog(() => {}); true`);
  await waitFor(`!!document.getElementById('plugin-install-dialog')`, 10000);
  await sleep(600);
  const s = await evalJs(`(() => { const f = document.getElementById('plugin-install-dialog'); return { isMobile: !!app.isMobile, overlay: !!f && f.classList.contains('dialog-overlay'), inWindow: !!f && !!f.closest('.window'), forms: [...app.wm.windows.values()].filter((w) => w.type === 'form').length }; })()`);
  await shot('8-phone-sheet');
  check('⑧ CONTROL: on the phone tier (390 × 844, touch) Install plugin… is still the sheet — a .dialog-overlay, no form window', gateOf(s.isMobile) && gateOf(s.overlay) && !s.inWindow && s.forms === 0, s);
});

// ── ㊴ (2.369.398) the Plugins MODAL's close ends its broadcast listener AT ONCE — no frame sent, the count already back ──
await step('㊴', async () => {
  // still the phone tier (⑧ set it): openPluginsDialog is the modal here, never the sidebar rail
  await evalJs(`(() => { document.querySelector('#plugin-install-dialog .dialog-close')?.click(); return true; })()`);
  await sleep(300);
  // ONE synchronous task: a socket frame is a task of its own, so none can be dispatched between these readings — the count is
  // the RAW length, never the settled one (a listener that waits for the next frame would still be there)
  const r = await evalJs(`(() => { const n = () => app.ws.globalHandlers.length; const h0 = n(); app.openPluginsDialog(); const d = document.getElementById('plugins-dialog'); const h1 = n(); const x = d && d.querySelector('.dialog-close'); if (x) x.click(); return { mobile: !!app.isMobile, opened: !!d, closer: !!x, h0, h1, h2: n(), gone: !(d && d.isConnected) }; })()`);
  check('㊴ the Plugins modal (the phone tier) opened, then closed by its ✕ in ONE task with no socket frame between ⇒ its broadcast listener left AT THE CLOSE — the count is back (2.369.397: +1 until the next frame came)', gateOf(r.mobile) && gateOf(r.opened) && gateOf(r.closer) && gateOf(r.gone) && r.h1 === r.h0 + 1 && r.h2 === r.h0, r);
});

// ── B-3b8e ② (the row's item (2), 2026-11-18): a Plugin Git credential SAVED while Install plugin… stands open ENABLES its option
// at once — the gap that let «not set» live ~100 releases (the dialog read the status once per open). LAST: it sets up a vault.
// What it rests on (rule (d)), said plainly: SEEN in a run — the lane's picture walk on this dialog (bl-keys-misc logs/pics-look2.log,
// 2026-11-18 05:39–05:40Z): POST /api/vault/setup 200 and PUT /api/integrations/plugin-git 200 from the page, and the option read as
// `.plugin-install-cred option[value="plugin-git"]` (its text and `disabled`, with the vault locked, in a dialog opened after a
// reload). NOT seen in any run, read from the code (src/lib/plugins-ui.js drawCred + its `integrations-updated` listener): the
// first read redrawing the markup's bare option, the option enabling while the dialog stays open, the «— {host} ({kind})» words —
// this leg's PROVE run is their first fact. The CONTROL waits for the first read to land (the markup's bare option redrawn, still
// disabled) before anything is saved, so the enable below can only come from the broadcast (rule (b)).
await step('B-3b8e②', async () => {
  const api = (method, p, body) => evalJs(`fetch(${J(p)}, { method: ${J(method)}, headers: { 'content-type': 'application/json' }, body: ${body ? J(JSON.stringify(body)) : 'undefined'} }).then((r) => ({ status: r.status }), (e) => ({ status: 0, error: String(e) }))`);
  await evalJs(`(() => { document.getElementById('plugin-install-dialog')?.remove(); app._pluginInstallDialog(() => {}); return true; })()`);
  await waitFor(`!!document.querySelector('#plugin-install-dialog .plugin-install-source')`, 10000);
  await evalJs(`(() => { const s = document.querySelector('#plugin-install-dialog .plugin-install-source'); s.value = 'git'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  const OPT = `document.querySelector('#plugin-install-dialog .plugin-install-cred option[value="plugin-git"]')`;
  const seen = await waitFor(`!!${OPT}`, 8000);
  const read = () => evalJs(`(() => { const o = ${OPT}; return o ? { text: o.textContent, disabled: !!o.disabled } : null; })()`);
  const MARKUP = 'Plugin Git credential';   // the option's own text in the dialog's markup (plugins-ui.js), before any read
  const firstRead = seen && await waitFor(`(() => { const o = ${OPT}; return !!o && o.disabled && o.textContent !== ${J(MARKUP)}; })()`, 10000);
  const before = seen ? await read() : null;
  check('B-3b8e ② CONTROL first: the first read LANDED (the bare markup option redrawn) and, before any save, the Plugin Git option stands DISABLED', !!firstRead && !!before && before.disabled === true && before.text !== MARKUP, before);
  const su = await api('POST', '/api/vault/setup', { password: 'dy-pass-' + 'not-real-3b8e' });
  const sv = await api('PUT', '/api/integrations/plugin-git', { values: { host: 'example-host.invalid', username: 'x-access-token', token: 'dy-' + 'token-not-real' } });
  const live = await waitFor(`(() => { const o = ${OPT}; return !!o && !o.disabled && /example-host\\.invalid/.test(o.textContent); })()`, 10000);
  const after = await read();
  await shot('b3b8e-saved-enables');
  check('B-3b8e ② a Plugin Git credential SAVED while Install plugin… stands open ENABLES its option at once, the host in its words — no reopen', su.status === 200 && sv.status === 200 && gateOf(live) && !!after && after.disabled === false, { su, sv, after });
  await api('DELETE', '/api/integrations/plugin-git');
  await evalJs(`(() => { document.querySelector('#plugin-install-dialog .dialog-close')?.click(); return true; })()`);
});

console.log(`\n${fail ? '✗' : '✓'} test-dialog-yield-chrome: ${pass} passed, ${fail} failed${fail ? '' : ' — ALL PASS'}`);
process.exit(fail ? 1 : 0);
