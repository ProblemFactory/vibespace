#!/usr/bin/env node
// LANE L ON A REAL PAGE — first-run friction the naive-user study 2 found
// (2026-09-25, SharedContext/vibespace-naive-study-2-collab-20260925.md), each
// leg against a worktree server, a stub `claude` behind the REAL chat-wrapper,
// and headless chrome over raw CDP (test-inbox-reply-ui's skeleton). No vendor
// call: the stub answers every turn itself.
//
//   A  the New Session dialog
//     A1 opening it twice never carries the name ("S11 chromeS12 first…"); the
//        folder never carries either (lane door-day-one-landing — the naive-user
//        studies: a later dialog pre-filled the PREVIOUS area's folder; testers
//        retyped it 5/5 and 3/3 times) — the field reopens EMPTY
//     A1b the folder chips: the home's folder WITH files first («work (3 files)»),
//        then «the last one you used»; a chip fills the field
//     A2 Escape with the permission <select>'s picker OPEN closes only the
//        picker; the next Escape closes the dialog. CONTROL: Escape from a text
//        field closes the dialog at once (the leg can say no)
//     A3 Escape with the cwd suggestion list open hides the list, not the dialog
//     A4 the permission modes read as words with the raw value as a hint (en +
//        zh); the option VALUES are the protocol strings
//   B  the spawn: the stub's own argv carries --settings permissions.allow =
//      the rule table; CONTROL: `claude.allowAgentTools` off ⇒ a new session
//      carries none
//   C  the permission cards (the stub asks like the CLI does, with the CLI's
//      own two-word suggestions)
//     C1 a `vibespace-browser open <url>` card wears the browser's face and
//        says "Open <url>"; its Always Allow names Bash(vibespace-browser:*)
//     C2 ONE real click on Always Allow ⇒ the stub receives `updatedPermissions`
//        with the WIDENED rule and no `permission_updates`
//     C3 the hovered Allow stays green (CONTROL: the hovered Deny changes), the
//        button does not move for 1.5 s, and ONE real click answers the card —
//        exactly one control_response, the card resolved
//     C4 `close --all; sleep 3; pgrep …` stays a Bash card that says what it
//        does, names pgrep and states the close --all scope
//     C5 CONTROL: `git status` is a plain Bash card, its Always Allow unwidened
//   D  THE MODEL MENU FOLLOWS THE ACCOUNT'S PROVIDER (lane models-at-session, design q-053 r1 §3 / §6 P0c): the machine's
//      login ⇒ claude's own list; an ACCOUNT SWITCH to a third-party account (providerId) ⇒ the menu REDRAWN to exactly its
//      entered rows, its default picked; D8 Create pressed before the picked account's list is here (held in the page), or when it got no
//      answer, or before the page has its accounts ⇒ never the account before's model; D8b a form closed, opened and pressed again, or turned to another harness while its folder is being made; D9 a default saved by hand stands in the field from the start; D11 a default not used on the machine picked: the login the start runs on is said under the account, a paired machine's refusal holds Create; a provider with NONE ⇒ ONE line (CONTROL: no menu under it), Create says why and
//      spawns nothing, one real click opens the account's models; back to Default ⇒ claude's list
//   E  THE RUNNING BADGE PER SESSION (the §6 chrome leg): three live conversations — the machine's login lists claude's
//      models, the DeepSeek one exactly its rows ("DeepSeek · Entered by you"), the Empty one ONE line + its door; a pick is
//      RE-RESOLVED against the provider: Custom… "fast" (its alias) ⇒ the CLI gets set_model deepseek-chat; "gpt-9" ⇒
//      refused by name, nothing sent
//   F  THE ROWS FOLLOW THE BACKEND THE DIALOG OPENS WITH (lane new-session-account-follows-backend, inc-mvi2cv4b-hdwv:
//      「创建过一次 Antigravity 对话后，再次创建对话的时候默认正确加载了 Claude 的信息，除了可选账号依然是 Antigravity 的」 —
//      the open SET the select, which fires no `change`, after the account row had been filled from the previous open's
//      value). Create is stubbed in the page (app.createSession records what the real Create click sends — no agy, no
//      claude spawned). F1 pick Antigravity ⇒ the account row lists only Antigravity's; F2 Create, open again ⇒ Claude
//      AND Claude's account row (the default selected) AND Claude's model menu, and Create sends no Antigravity account;
//      F3 the inverse (Claude + an account, then an open on Antigravity); F4 a programmatic applyBackend('codex') refills
//      every derived row (the shell hides them); every apply names its cause in the op ring
//   G  … AND THE MACHINE (the same hole: the host list lands after the rows were filled, and its programmatic set fired
//      no `change`) — the host list stubbed in the page: G1 an open on a machine ⇒ the account row speaks that machine;
//      G2 the next open on this one ⇒ this machine's words
//   H  THE NEW SESSION FORM IN TWO COLUMNS (lane new-session-form — the owner accepted POC v2.2, 2026-10-23): H1 both columns
//      (built-in rows locked on; the name above the folder), H2 the header's kind switch Agent | Terminal (no Browser kind;
//      the Mode row gone; a plain shell has no Agent), H3 the 可用工具 row per backend by REAL clicks (Claude's chips — Bash
//      never ✗; Codex's sandbox + approval at the mode's default; none for a plain shell), H4 THE FOLD BY DATA (no machine
//      used ⇒ folded; two accounts ⇒ the account row stands; a git folder ⇒ the worktree tick; a paired machine used two days
//      ago ⇒ the machine row; the footer's chips with a folded one dashed; a chip opens its row; the toggle is remembered),
//      H5 several Task Groups in the order picked, H6 only the browser profiles the picked groups ADMIT (the server's
//      mayAttach), H7 Create sends taskIds + the tools pick (the name = the folder's), H8 the refusal in words before Create,
//      H9 a REAL create: the spawn's --allowedTools / --disallowedTools, and the ticked fake account holds ONE access row
//      {agent: that conversation, draft} once its id exists (the tools pick latched as its config), 无 | 已选 | 全部, H10 the
//      phone stacks LEFT then RIGHT
//   K  THE v3 FORM (lane new-session-layout-v3-build — the owner nodded the POC 2026-10-23): K1 the LEFT order (name → 任务组
//      → folder → backend → model·effort → permission → tools → more) and Agent | Terminal at the header's right; K2 the 任务组
//      row none / one / two (its sentence; the chips keyed and patched in place) and the right column's 「会话」 READING it (no
//      picker there; «Change on the left ↖»); K3 Terminal = a login shell (the backend card not drawn, the fold = the
//      machine, the right column 「会话」 + one sentence, Create opens a shell); K4 the harness's own terminal UI = the fold's
//      tick (default folded; ticked ⇒ mode terminal; the Settings default ticks + unfolds it); K5 the removals; K6 频道's
//      ticks with a group grant's 除了; K7 zh / ja; K8 THE PHONE at 390×844 (a full-screen sheet with the header and the footer
//      fixed, the footer's chips on their own wrapping row above the buttons (P1-5), the right column an accordion with summaries, the picker a bottom sheet, the census — no
//      input under 16 px / 42 px, no tap target under 32 px — with planted RED controls, the list in the flow, the backend a
//      native select)
//   I  A PAIRED MACHINE THAT CANNOT BE REACHED (lane hub-dies-dead-ssh-host — the .346 verify round's HIGH: picking it
//      killed the hub): a machine record added over the API (my-mac @ mac.example.test) and a stub `ssh` first on the
//      server's PATH that exits 255 at once (never a real machine). I1 picked in the host row ⇒ the folder field's own
//      line says «my-mac cannot be reached — use a path on this machine or try again later» (state `unreachable`), its
//      list offers nothing there; I2 the footer refuses Create with the same words; I3 typing on spawns nothing; the rung asks ONE
//      ssh for the whole walk (the verdict kept a minute); I4 back to This machine ⇒ the field is usable again; I5 the hub
//      answers the next request; I6 (ci-355-red — the 2.369.355 runner's I1/I2 red, both tries) the machine picked while the
//      dialog's machine list is STILL IN FLIGHT stays picked when the list lands: CDP Fetch holds GET /api/hosts until after the
//      pick and the machine's own answers (recent-cwds / dir-complete) until after the landing — the slow runner's order, every run
//   RED CONTROL = the base's open order (the account row filled from the select's previous value, then a programmatic
//      set; the machine set only when the list lands), rebuilt from a PATCHED COPY of today's app.js in the throwaway
//      worktree (one esbuild — never the repository's history): F2 / F3 / G1 red; the real bundle back ⇒ F2 green; the same
//      copy's landing puts the open's machine back (the .355 line) ⇒ I6 red: the pick becomes This machine, «Choose a folder first»
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-new-session-dialog.mjs
import { execSync, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, realClicker, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { grainBase } from './grain-base.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { markTimedOut, never } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 third slice (主开发 r11039, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-new-session-dialog'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for the server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — a chat session cannot be created here'); process.exit(0); }
const { claudeAllowRules } = require(path.join(repo, 'src/agent-tool-rules.js'));
// the hub's listing reuse window (src/dir-collect.js since r1636 — the design; A3's premise names it), read from the module's own line
const LIST_FRESH_MS = Number((fs.readFileSync(path.join(repo, 'src/dir-collect.js'), 'utf8').match(/^const LIST_FRESH_MS = (\d+);/m) || [])[1]);

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('new-session-dialog-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub');
fs.rmSync(stubDir, { recursive: true, force: true });
fs.mkdirSync(stubDir, { recursive: true });
const sshDir = scratch('new-session-dialog-ssh'); // I: a stub ssh for a machine that cannot be reached (never a real one)
fs.rmSync(sshDir, { recursive: true, force: true }); fs.mkdirSync(sshDir, { recursive: true });
const SSH_CALLS = path.join(sshDir, 'calls.log');
fs.writeFileSync(path.join(sshDir, 'ssh'), `#!/bin/sh\nfor a; do last="$a"; done\necho "\${last%%[[:space:]]*}" >> '${SSH_CALLS}'\necho "ssh: Could not resolve hostname mac.example.test: Name or service not known" >&2\nexit 255\n`, { mode: 0o755 });
const sshLines = () => { try { return fs.readFileSync(SSH_CALLS, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const sshCalls = () => sshLines().length; // each line = the remote command's first word (`true` = the reachability probe)
const CWD = path.join(fakeHome, 'proj');
fs.mkdirSync(CWD, { recursive: true });
// A3's two folders, PLANTED BEFORE ANY DIALOG LISTS THEIR PARENT (主开发 r207 — the hosted K46 red, 44744546209): the hub reuses a
// listing for LIST_FRESH_MS (src/server/dir-slice.js, the design: a folder made inside that window after a listing is not in the rows
// until it passes — test-dir-complete states it by name); a plant made after a dialog listed ~/proj was hidden from A3's rows
fs.mkdirSync(path.join(CWD, 'alpha'), { recursive: true });
fs.mkdirSync(path.join(CWD, 'alps'), { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the stub CLI: argv recorded, stdin logged, a scripted run of permission asks ──
const STEPS = [
  { command: 'vibespace-browser open https://example.com', description: 'Open the page', suggest: ['vibespace-browser open *'] },
  { command: "vibespace-browser click @e1 2>&1 | grep -v '^note:'; vibespace-browser snapshot", description: 'Click and read', suggest: ['vibespace-browser click *', 'vibespace-browser snapshot *'] },
  { command: 'vibespace-browser close --all; sleep 3; pgrep -f "user-data-dir=/tmp/x"', description: 'Close the browser, check leftovers', suggest: ['vibespace-browser close *', 'pgrep -f *'] },
  { command: 'git status', description: 'Show the tree', suggest: ['git status *'] },
];
const stubPath = path.join(stubDir, 'claude');
const STDIN_LOG = path.join(stubDir, 'stdin.ndjson');
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]\\n  --permission-mode <mode>              Permission mode to use for the session\\n                                        (choices: "acceptEdits", "auto",\\n                                        "bypassPermissions", "manual",\\n                                        "dontAsk", "plan")\\n  --effort <level>                      Effort level for the current session\\n                                        (low, medium, high, xhigh, max)'); process.exit(0); }
fs.writeFileSync(${JSON.stringify(stubDir)} + '/argv-' + process.pid + '.json', JSON.stringify(args));
const SID = '0e1a0000-0000-4000-8000-' + String(process.pid).padStart(12, '0');
const STEPS = ${JSON.stringify(STEPS)};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: ${JSON.stringify(CWD)}, tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.281' });
let k = -1, buf = '';
const ask = () => {
  const s = STEPS[k];
  const id = 'toolu_lane_' + k;
  out({ type: 'assistant', message: { id: 'msg_lane_' + k, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: s.command, description: s.description } }], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'lane-a-' + k });
  out({ type: 'control_request', request_id: 'req-lane-' + k, request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: s.command, description: s.description }, permission_suggestions: [{ type: 'addRules', rules: s.suggest.map((r) => ({ toolName: 'Bash', ruleContent: r })), behavior: 'allow', destination: 'localSettings' }], tool_use_id: id } });
};
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    fs.appendFileSync(${JSON.stringify(STDIN_LOG)}, line + '\\n');
    let m = null; try { m = JSON.parse(line); } catch {}
    if (!m) continue;
    if (m.type === 'user' && k < 0) { k = 0; setTimeout(ask, 300); continue; }
    if (m.type === 'control_response' && m.response && m.response.request_id === 'req-lane-' + k) {
      const allowed = m.response.response && m.response.response.behavior === 'allow';
      const id = 'toolu_lane_' + k;
      out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: allowed ? 'ok' : 'The user doesn\\'t want to proceed with this tool use.', is_error: !allowed }] }, session_id: SID, uuid: 'lane-u-' + k });
      k++;
      if (k < STEPS.length) setTimeout(ask, 400);
      else {
        out({ type: 'assistant', message: { id: 'msg_lane_end', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'done' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'lane-a-end' });
        out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 10, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } });
      }
    }
  }
});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── throwaway server in a worktree (overlays the working src/ + the built public/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// lane models-at-session (D / E): two claude API keys that NAME a third-party provider (`providerId` — the field Train 2's wizard
// writes and the pool's member lookup reads) + the records they name (data/providers.json): DeepSeek (entered rows, an alias)
// and Empty (none). The keys are sealed the way the store seals them (data/.accounts-key, aes-256-gcm iv:tag:data).
{
  const D = path.join(wt, 'data'), crypto = require('node:crypto'), k = crypto.randomBytes(32);
  fs.writeFileSync(path.join(D, '.accounts-key'), k.toString('hex'), { mode: 0o600 });
  const seal = (text) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', k, iv), e = Buffer.concat([c.update(text, 'utf-8'), c.final()]); return `${iv.toString('hex')}:${c.getAuthTag().toString('hex')}:${e.toString('hex')}`; };
  const k1 = 'sk-ant-api03-' + 'd'.repeat(40), k2 = 'sk-ant-api03-' + 'e'.repeat(40), k3 = 'sk-ant-api03-' + 'f'.repeat(40), k4 = 'sk-ant-api03-' + 'g'.repeat(40);
  const rowsDs = [{ id: 'deepseek-chat', label: 'DeepSeek Chat', context: 128000, caps: ['tools'] }, { id: 'deepseek-reasoner', label: 'deepseek-reasoner', context: null, caps: ['reasoning'] }];
  fs.writeFileSync(path.join(D, 'accounts.json'), JSON.stringify({ version: 1, accounts: [
    { id: 'acct-lane-ds', name: 'DeepSeek key', type: 'api', backend: 'claude', keyEnc: seal(k1), tail: k1.slice(-8), providerId: 'pv-lane-ds' },
    { id: 'acct-lane-empty', name: 'Empty provider', type: 'api', backend: 'claude', keyEnc: seal(k2), tail: k2.slice(-8), providerId: 'pv-lane-empty' },
    { id: 'acct-lane-twin', name: 'DeepSeek twin', type: 'api', backend: 'claude', keyEnc: seal(k3), tail: k3.slice(-8), providerId: 'pv-lane-twin' },   // D6: the very same rows, another default
    { id: 'acct-lane-own', name: 'Own words', type: 'api', backend: 'claude', keyEnc: seal(k4), tail: k4.slice(-8), providerId: 'pv-lane-own' },   // D6: its list has «opus» too, beside its own default
    // lane new-session-account-follows-backend (F): an Antigravity account signed in (its root holds agy's token file —
    // a stat, never read) and a codex one that is not (no usage probe can run on it)
    { id: 'agy-lane-follow', name: 'Agy work', type: 'subscription', backend: 'antigravity' },
    { id: 'codex-lane-follow', name: 'Codex work', type: 'subscription', backend: 'codex' },
  ] }), { mode: 0o600 });
  const agyTok = path.join(D, 'agy-subs', 'agy-lane-follow', '.gemini', 'antigravity-cli', 'antigravity-oauth-token');
  fs.mkdirSync(path.dirname(agyTok), { recursive: true, mode: 0o700 });
  fs.writeFileSync(agyTok, 'lane-fixture-not-a-token', { mode: 0o600 });
  fs.writeFileSync(path.join(D, 'providers.json'), JSON.stringify({ v: 1, providers: [
    { id: 'pv-lane-ds', kind: 'self-hosted', label: 'DeepSeek', auth: 'x-api-key', modelsSource: 'configured', models: rowsDs, aliases: { fast: 'deepseek-chat' }, defaultModel: 'deepseek-reasoner' },
    { id: 'pv-lane-empty', kind: 'self-hosted', label: 'Empty', modelsSource: 'none' },
    { id: 'pv-lane-twin', kind: 'self-hosted', label: 'Twin', auth: 'x-api-key', modelsSource: 'configured', models: rowsDs, defaultModel: 'deepseek-chat' },
    { id: 'pv-lane-own', kind: 'self-hosted', label: 'Own', auth: 'x-api-key', modelsSource: 'configured', models: [{ id: 'opus', label: 'opus', context: null, caps: [] }, { id: 'own-large', label: 'own-large', context: null, caps: [] }], defaultModel: 'own-large' },
    { id: 'pv-lane-real', kind: 'self-hosted', label: 'Real row', wire: 'anthropic-messages', baseUrl: 'http://127.0.0.1:9/anthropic', auth: 'x-api-key', modelsSource: 'configured', models: rowsDs, defaultModel: 'deepseek-chat' },   // D8: it fits claude, so the hub lists it as a row of its own (type «provider»)
  ] }), { mode: 0o600 });
  // D6: the hub's own reading of the stand-in's bytes (they state no list), as an earlier start left it — the report under which a choice is HELD stands
  // from this hub's first answer (its own first look comes 20 s after its start)
  const CAT = require(path.join(repo, 'src/server/cli-model-catalog.js'));
  await CAT.noteBinary({ cmd: stubPath, version: '2.1.281', dataDir: D, which: (c) => c, event: () => { }, log: () => { } });
  await CAT._saveNow();
}
// the hub's ONE start (主开发 r6284: ⓛ starts a hub again over a planted keys file — the same env, a log of its own)
const hubStart = (log = 'hub') => startHub({ root, tree: wt, port: PORT, log, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1' /* H: the fake channel accounts the form's 「账号 · 以你的身份」 lists */, PATH: `${sshDir}:${process.env.PATH}` /* I: the stub ssh */ } });
let hub = hubStart();
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  // the hub and every process it caused end with hub-boot.mjs's root (no pattern kill — rule five)
};
process.on('exit', cleanup);
await hub.ready();

// ── raw CDP ─────────────────────────────────────────────────────────────────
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
// THE PAGE'S NAVIGATIONS (主开发 r4861: the second hosted proof's Node 24 try read «Inspected target navigated or closed» before
// its first check). Every main-frame commit is recorded. The suite's own Page.navigate / Page.reload opens a BOOT window that
// waitApp closes at the app's ready: only inside it is an evaluate cut by a navigation re-asked (the navigation's own commit
// is waited on first). A main-frame commit while no boot window is open is a NAMED red that prints its address, never swallowed.
// The window starts OPEN (r4899): Chrome's own first document may commit between Page.enable and the suite's first navigate —
// before any app exists, never «after the app was up»; the first waitApp closes it.
const nav = { commits: [], booting: true, asked: 0 };
const lastNav = () => { const c = nav.commits[nav.commits.length - 1]; return c ? `${c.url} (loader ${c.loaderId}, commit ${nav.commits.length})` : 'none since the suite began'; };
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Page.frameNavigated' && m.params && m.params.frame && !m.params.frame.parentId) {
    nav.commits.push({ url: m.params.frame.url, loaderId: m.params.frame.loaderId });
    if (!nav.booting) check(`the page navigates only when the suite asks — it navigated to ${lastNav()} after the app was up`, false);
  }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
});
// every DevTools call has a bound of its own and fails BY NAME; the link's close fails every waiting call at once (r4861)
sock.on('close', (code) => { for (const [id, f] of pend) { pend.delete(id); f({ error: { message: `the DevTools link closed (code ${code}) — chrome exit ${chrome.exitCode}, signal ${chrome.signalCode}` } }); } });
const cdp = (method, params = {}, bound = 30000) => new Promise((res, rej) => {
  const id = ++seq;
  // the suite's own navigate / reload: its commit is waited on in waitApp. The method is matched by a PATTERN, never by its quoted
  // name: test-architecture §47 reads every quoted navigate name, in text order, as a navigate that needs ONBOARDED_SOURCE first,
  // and this wrapper navigates nothing — the suite's real navigates stay quoted calls after its pre-set (r4914)
  if (/^Page\.(navigate|reload)$/.test(method)) { nav.booting = true; nav.asked = nav.commits.length; }
  const timer = setTimeout(() => { if (pend.delete(id)) rej(new Error(`DevTools ${method} had no answer in ${bound} ms (its own bound)`)); }, bound);
  pend.set(id, (m) => { clearTimeout(timer); if (m.error) rej(new Error(`${method}: ${m.error.message}` + (/navigated or closed|context was destroyed|Cannot find context/i.test(m.error.message) ? ` — the page's last navigation: ${lastNav()}` : ''))); else res(m.result); });
  if (sock.readyState !== 1) { pend.get(id)({ error: { message: `the DevTools link is closed — chrome exit ${chrome.exitCode}, signal ${chrome.signalCode}` } }); pend.delete(id); return; }
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr, bound) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, bound);
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evalJs(expr)) return true; await sleep(120); } return evalJs(expr); };
const APP_WAIT = 'new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })';
/** The app up after the suite's own navigate / reload: ① THAT navigation's commit (a main-frame commit after the ask, 20 s
 *  bound), ② the app's ready; an evaluate a navigation cuts during this boot is re-asked (the app's own reload while it boots),
 *  each re-ask printed with the page's address, all within 45 s; at the ready the boot window closes (any later navigation is red).
 *  THE APP WAIT'S OWN BOUND (r4899): the page's loop bounds only window.app's arrival (20 s) — the app's READY it then awaits has
 *  no inner bound — so its evaluate takes the wait's whole budget, 45 s, not the 30 s every other DevTools call has: a slow
 *  runner's boot is waited out as the old suite waited, and a boot past 45 s is a named red («Runtime.evaluate had no answer»). */
const APP_WAIT_MS = 45000;
const waitApp = async () => {
  const t0 = Date.now();
  while (nav.booting && nav.commits.length <= nav.asked && Date.now() - t0 < 20000) await sleep(50);
  if (nav.booting && nav.commits.length <= nav.asked) throw new Error(`waitApp: the suite's navigation never committed in 20 s (the page's last navigation: ${lastNav()})`);
  for (;;) {
    try { await evalJs(APP_WAIT, APP_WAIT_MS); break; } catch (e) {
      if (!nav.booting || !/navigated or closed|context was destroyed|Cannot find context/i.test(String(e && e.message)) || Date.now() - t0 > APP_WAIT_MS) throw e;
      console.log(`  · waitApp: a navigation cut the app wait during boot — re-asked (the page's last navigation: ${lastNav()})`);
      await sleep(100);
    }
  }
  nav.booting = false;
};
const key = async (k, code, vk) => {
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
};
const escape = () => key('Escape', 'Escape', 27);
const centerOf = (sel) => evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, w: q.width, h: q.height, hits: !!hit && (hit === e || e.contains(hit)) }; })()`);
// B-4f03 (lane bl-tests-e): the ONE real-click door, scratch.mjs realClicker — measure, wait until it holds still, the point
// proven at press time (a target that moved is re-aimed once), the landing checked; false = no press or a missed one (`.lastMiss` says why).
const realClick = realClicker({ evalJs, cdp });
const dialogVisible = `!document.getElementById('dialog-overlay').classList.contains('hidden') && !document.getElementById('dialog-new-session').classList.contains('hidden')`;
const stdinFrames = () => (fs.existsSync(STDIN_LOG) ? fs.readFileSync(STDIN_LOG, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : []);
const responsesFor = (rid) => stdinFrames().filter((m) => m.type === 'control_response' && m.response?.request_id === rid);
// A WAIT THAT RUNS OUT SAYS SO (主开发 r1141; test-ci-gate §2p): the stub's answers to a request, MARKED when none came — its judges say
// that by name («the state never came»), never «the CLI got the wrong answer» as a verdict on the product
const responsesWhen = async (rid) => { for (let i = 0; i < 50; i++) { const r = responsesFor(rid); if (r.length) return r; await sleep(100); } return markTimedOut(responsesFor(rid), 50 * 100, `responsesWhen (an answer to ${rid})`); };
const argvFiles = () => fs.readdirSync(stubDir).filter((f) => f.startsWith('argv-')).map((f) => ({ f, t: fs.statSync(path.join(stubDir, f)).mtimeMs, argv: JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')) })).sort((a, b) => a.t - b.t);
const settingsOfArgv = (argv) => { const i = argv.indexOf('--settings'); if (i < 0) return null; try { return JSON.parse(argv[i + 1]); } catch { return 'unparseable'; } };

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(600);

  // ═══ A the New Session dialog ═══════════════════════════════════════════
  console.log('A1 the name never carries over');
  {
    fs.mkdirSync(path.join(fakeHome, 'work'), { recursive: true });   // A1b: the person's files (before the first open — the hub keeps its answer 10 s)
    for (const f of ['a.txt', 'b.txt', 'c.txt']) fs.writeFileSync(path.join(fakeHome, 'work', f), 'x');
    await evalJs(`app.showNewSessionDialog(); true`);
    check('the dialog opens', verdictOf(await waitFor(dialogVisible, 5000)));
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').focus(); true`);
    await cdp('Input.insertText', { text: 'S11 chrome' });
    check('a name typed into the field', (await evalJs(`document.getElementById('input-session-name').value`)) === 'S11 chrome');
    await realClick('#dialog-new-session .btn-cancel');
    check('Cancel closes it', !(await evalJs(dialogVisible)));
    await evalJs(`app.showNewSessionDialog(); true`);
    await waitFor(dialogVisible, 5000);
    check('THE FINDING: reopened, the name field is EMPTY (was "S11 chrome")', (await evalJs(`document.getElementById('input-session-name').value`)) === '', await evalJs(`document.getElementById('input-session-name').value`));
    await evalJs(`document.getElementById('input-session-name').focus(); true`);
    await cdp('Input.insertText', { text: 'S12 first (example.com)' });
    check('typing a new name gives exactly that name (never "S11 chromeS12 first…")', (await evalJs(`document.getElementById('input-session-name').value`)) === 'S12 first (example.com)');
    check('THE FINDING (lane door-day-one-landing): the folder typed last time is NOT carried — the field reopens EMPTY', (await evalJs(`document.getElementById('input-cwd').value`)) === '', await evalJs(`document.getElementById('input-cwd').value`));
  }

  console.log('A1b the folder chips');
  {
    await waitFor(`[...document.querySelectorAll('#cwd-recent .cwd-recent-chip')].some((c) => c.dataset.kind === 'files')`, 8000);
    const chips = await evalJs(`[...document.querySelectorAll('#cwd-recent .cwd-recent-chip')].map((c) => ({ kind: c.dataset.kind, text: c.textContent, path: c.dataset.path }))`);
    const work = (chips || []).find((c) => c.path === path.join(fakeHome, 'work'));
    check('the home\u2019s folder with files is a chip: «work (3 files)»', !!work && work.kind === 'files' && work.text === 'work (3 files)', chips);
    // lane new-session-group-folder-link: ONE row — the name typed above (A1) gives its 由名字 chip first, then the day-one chips
    const day = (chips || []).filter((c) => c.kind !== 'name');
    check('… the folders WITH files lead the day-one chips', day.findIndex((c) => c.kind !== 'files') > day.findIndex((c) => c.kind === 'files'), chips && chips.map((c) => c.kind));
    check('… after the name\u2019s own chip (the name typed above: ~/S12 first (example.com))', !!chips && chips[0].kind === 'name' && chips[0].path === path.join(fakeHome, 'S12 first (example.com)') && chips.filter((c) => c.kind === 'name').length === 1, chips && chips.slice(0, 2));
    await evalJs(`document.querySelector('#cwd-recent .cwd-recent-chip[data-path=' + JSON.stringify(${JSON.stringify(path.join(fakeHome, 'work'))}) + ']').click(); true`);
    check('a chip fills the field', (await evalJs(`document.getElementById('input-cwd').value`)) === path.join(fakeHome, 'work'));
    // (B-d833, 主开发 r174: the one consumer that could lean on a blur commit) a REAL press on a chip after another folder was typed and judged:
    // the dialog's folder is the CHIP's — the field's own chips row is not leaving it, so the old text is never committed first
    await evalJs(`(() => { const i = document.getElementById('input-cwd'); i.focus(); i.value = ${JSON.stringify(path.join(fakeHome, 'proj'))}; i.dispatchEvent(new Event('input')); return true; })()`);
    await waitFor(`/= ~\\/proj/.test((document.querySelector('#dialog-new-session .pf-under') || {}).innerText || '')`, 5000);
    // typing opened the suggestion list, which floats over the chips row: a person closes it first (Escape — A3: it hides only the list,
    // the field keeps its focus and text), then presses the chip; what lies under the press point is printed and must be that chip
    await escape(); await waitFor(`(() => { const l = document.getElementById(document.getElementById('input-cwd').getAttribute('aria-controls')); return !l || l.hidden; })()`, 3000);
    const chipSel = '#cwd-recent .cwd-recent-chip[data-path=' + JSON.stringify(path.join(fakeHome, 'work')) + ']';
    console.log(`  · A1b the ~/work chip at the press: ${JSON.stringify(await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(chipSel)}); if (!e) return null; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); return { x: Math.round(x), y: Math.round(y), under: hit && (hit.id || String(hit.className)), same: !!hit && (hit === e || e.contains(hit)), active: document.activeElement && (document.activeElement.id || String(document.activeElement.className)) }; })()`))}`);
    await realClick(chipSel);
    const afterChip = await waitFor(`document.getElementById('input-cwd').value === ${JSON.stringify(path.join(fakeHome, 'work'))} && /= ~\\/work/.test((document.querySelector('#dialog-new-session .pf-under') || {}).innerText || '')`, 5000);
    check('a REAL press on a chip after another folder was typed: the dialog\'s folder is the chip\'s (the chips row is the field\'s own — no blur commit of the old folder first)', !!afterChip, { value: await evalJs(`document.getElementById('input-cwd').value`), line: await evalJs(`(document.querySelector('#dialog-new-session .pf-under') || {}).innerText || ''`) });
    await evalJs(`document.getElementById('input-cwd').value = ''; true`);
  }

  console.log('A2 Escape with the permission picker open closes only the picker');
  {
    // CONTROL FIRST: a text field focused, Escape closes the dialog at once
    await evalJs(`document.getElementById('input-session-name').focus(); true`);
    await escape();
    check('CONTROL: Escape from a text field closes the dialog on the first press (the leg can say no)', verdictOf(await waitFor(`!(${dialogVisible})`, 2000)));
    await evalJs(`app.showNewSessionDialog(); true`);
    await waitFor(dialogVisible, 5000);
    const clicked = await realClick('#input-permission');
    await sleep(300);
    const openNow = await evalJs(`(() => { const s = document.getElementById('input-permission'); try { return s.matches(':open'); } catch { return 'no :open'; } })()`);
    check('a real click opens the permission picker (`:open` is the fact the handler reads)', gateOf(clicked) && openNow === true, { clicked, openNow });
    await escape();
    await sleep(300);
    check('THE FINDING: Escape with the picker open leaves the dialog OPEN', verdictOf(await evalJs(dialogVisible)));
    check('…and the picker itself is closed', (await evalJs(`document.getElementById('input-permission').matches(':open')`)) === false);
    await escape();
    check('a second Escape (picker closed, focus on the select) closes the dialog', verdictOf(await waitFor(`!(${dialogVisible})`, 2000)));
    // A2b — CONSTRUCTED: headless chrome's open picker consumes a real Escape
    // itself (measured: the leg above is green on the pre-fix build too), so the
    // shape where the page DOES receive the key while the picker is open (another
    // browser, a customizable select) is dispatched to the select directly —
    // the handler's own decision, on both builds.
    await evalJs(`app.showNewSessionDialog(); true`);
    await waitFor(dialogVisible, 5000);
    await realClick('#input-permission');
    await sleep(300);
    const probe = await evalJs(`(() => { const s = document.getElementById('input-permission'); const open = s.matches(':open'); s.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); return { open, dialog: ${dialogVisible} }; })()`);
    check('A2b an Escape that REACHES the page while the picker is open leaves the dialog open', probe.open === true && probe.dialog === true, probe);
    await escape(); await sleep(150);
    if (await evalJs(dialogVisible)) await escape();
    check('A2b (the dialog then closes on a plain Escape)', verdictOf(await waitFor(`!(${dialogVisible})`, 2000)));
  }

  console.log('A3 Escape with the cwd suggestions open hides the suggestions only');
  {
    // (its two folders are planted at the start, before any dialog listed ~/proj — see CWD above; the red's words say that premise)
    await evalJs(`app.showNewSessionDialog(); true`);
    await waitFor(dialogVisible, 5000);
    // THE LEG'S PREMISE (the coordinator, 2026-11-20 04:44Z — hosted run 44671418588 red then green): it proves typing opens the list on
    // a machine that answers INSIDE its budget. A tap on the page's fetch records each dir-complete reply for the typed text and its
    // `partial` mark; when the list does not open, the red SAYS the premise it saw — no whole reply (the 450 ms budget missed, the field's
    // bounded ask-again gave up) or a whole reply and still no list (the product's fault). Never a bare false; nothing loosened.
    const TYPED = path.join(fakeHome, 'proj', 'al');
    await evalJs(`(() => { if (!window.__dcTap) { window.__dcTap = []; const f0 = window.fetch; window.fetch = function (...a) { const p = f0.apply(this, a); try { const u = String((a[0] && a[0].url) || a[0] || ''); if (u.includes('/dir-complete')) p.then((r) => r.clone().json()).then((j) => window.__dcTap.push({ path: new URL(u, location.href).searchParams.get('path'), partial: !!(j && j.partial), took: j && j.took }), () => {}); } catch { } return p; }; } window.__dcTap.length = 0; return true; })()`);
    await evalJs(`(() => { const i = document.getElementById('input-cwd'); i.value = ''; i.focus(); return true; })()`);
    await cdp('Input.insertText', { text: TYPED });
    // lane path-field: the list is THE path field's (src/lib/path-field.js) — the input names it (aria-controls)
    const LIST = `document.getElementById(document.getElementById('input-cwd').getAttribute('aria-controls'))`;
    const shown = await waitFor(`(() => { const l = ${LIST}; return !!l && !l.hidden && l.querySelectorAll('.pf-item').length > 0; })()`, 5000);
    const seen = shown ? null : await evalJs(`(() => { const rs = (window.__dcTap || []).filter((x) => x.path === ${JSON.stringify(TYPED)}); const w = document.getElementById('input-cwd').closest('.path-field'); const u = (w && w.querySelector('.pf-under')) || document.querySelector('.pf-under'); return { replies: rs.length, partial: rs.filter((x) => x.partial).length, whole: rs.filter((x) => !x.partial).length, last: rs.length ? rs[rs.length - 1] : null, line: u ? u.innerText.slice(0, 200) : '', pending: !!(w && w.dataset.pending) }; })()`);
    check('typing a path opens the suggestion list', verdictOf(shown), seen && (seen.whole === 0
      ? `PREMISE NOT MET — the machine did not answer in its budget: ${seen.partial} partial replies of ${seen.replies}, no whole reply (the field's bounded ask-again ended); the field's line: «${seen.line}»${seen.pending ? ' (pending)' : ''}; the last reply: ${JSON.stringify(seen.last)}`
      : `a WHOLE reply came (${seen.whole} of ${seen.replies}) and the list did not open — the product's fault (its premise: ~/proj/alpha and ~/proj/alps were planted at the suite's start, before any dialog listed ~/proj, so no listing reused inside the hub's ${LIST_FRESH_MS} ms window predates them); the field's line: «${seen.line}»; the last reply: ${JSON.stringify(seen.last)}`));
    await escape();
    await sleep(250);
    check('THE FINDING: Escape hides the list …', verdictOf(await evalJs(`(() => { const l = ${LIST}; return !l || l.hidden; })()`)));
    check('… and the dialog stays open', verdictOf(await evalJs(dialogVisible)));
    await escape();
    check('the next Escape closes the dialog', verdictOf(await waitFor(`!(${dialogVisible})`, 2000)));
  }

  console.log('A4 the permission modes in plain words');
  {
    await evalJs(`app.showNewSessionDialog(); true`);
    await waitFor(dialogVisible, 5000);
    await waitFor(`[...document.querySelectorAll('#input-permission option')].some((o) => o.value === 'dontAsk')`, 8000);
    const opts = await evalJs(`[...document.querySelectorAll('#input-permission option')].map((o) => ({ v: o.value, t: o.textContent }))`);
    const nonEmpty = opts.filter((o) => o.v);
    check('the options come from the CLI\'s modes (dontAsk / bypassPermissions / plan among them)', verdictOf(['dontAsk', 'bypassPermissions', 'plan'].every((v) => opts.some((o) => o.v === v))), opts);
    check('no option reads as a bare protocol value — each is words, then its raw value as a hint', nonEmpty.length >= 5 && verdictOf(nonEmpty.every((o) => o.t !== o.v && o.t.endsWith(' · ' + o.v))), nonEmpty);
    check('bypassPermissions reads "Allow everything, never ask · bypassPermissions"', opts.find((o) => o.v === 'bypassPermissions')?.t === 'Allow everything, never ask · bypassPermissions');
    check('the values stay the protocol strings (what --permission-mode takes)', verdictOf(opts.every((o) => o.v === '' || /^[a-zA-Z]+$/.test(o.v))));
    await escape();
    await evalJs(`localStorage.setItem('vibespace.lang', 'zh'); true`);
    await cdp('Page.reload', {});
    await sleep(500);
    await waitApp();
    await evalJs(`app.showNewSessionDialog(); true`);
    await waitFor(dialogVisible, 5000);
    await waitFor(`[...document.querySelectorAll('#input-permission option')].some((o) => o.value === 'dontAsk')`, 8000);
    const zh = await evalJs(`[...document.querySelectorAll('#input-permission option')].find((o) => o.value === 'bypassPermissions')?.textContent`);
    check('zh: the same option reads "全部放行，不问 · bypassPermissions"', zh === `${zhSays('Allow everything, never ask')} · bypassPermissions`, zh);
    await escape();
    await evalJs(`localStorage.setItem('vibespace.lang', 'en'); true`);
    await cdp('Page.reload', {});
    await sleep(500);
    await waitApp();
  }

  // ═══ B the spawn carries the rules ═════════════════════════════════════
  console.log('B the stub CLI\'s own argv');
  const liveWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => liveWs.on('open', r));
  const frames = [];
  liveWs.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  const create = async (reqId) => {
    const before = frames.filter((m) => m?.type === 'created').length;
    const argvBefore = argvFiles().length;
    liveWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId }));
    let sid = null;
    for (let i = 0; i < 80 && !sid; i++) { const made = frames.filter((m) => m?.type === 'created'); if (made.length > before) sid = made[made.length - 1].sessionId; else await sleep(250); }
    for (let i = 0; i < 80 && argvFiles().length <= argvBefore; i++) await sleep(150);
    const files = argvFiles();
    return { sid, argv: files.length > argvBefore ? files[files.length - 1].argv : null };
  };
  const RULES = claudeAllowRules();
  const on = await create('lane-on');
  check('a chat session is created through the real spawn path (stub CLI behind the real wrapper)', !!on.sid && !!on.argv, frames.slice(-3).map((f) => JSON.stringify(f).slice(0, 200)).join('\n'));
  const sOn = on.argv ? settingsOfArgv(on.argv) : null;
  check('THE FIX REACHES THE CLI: the spawned CLI\'s --settings carries permissions.allow = the rule table', !!sOn && JSON.stringify(sOn.permissions?.allow) === JSON.stringify(RULES), sOn);
  check('…including the two the study needed first (vibespace-browser, vibespace-status)', !!sOn?.permissions?.allow?.includes?.('Bash(vibespace-browser:*)') && verdictOf(sOn.permissions.allow.includes('Bash(vibespace-status:*)')));
  const patch = await fetch(`http://127.0.0.1:${PORT}/api/settings`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'claude.allowAgentTools': false }) });
  check('the setting is turned off through the settings route', patch.status === 200);
  const off = await create('lane-off');
  const sOff = off.argv ? settingsOfArgv(off.argv) : null;
  check('CONTROL: with claude.allowAgentTools off, a new session\'s CLI gets NO allow rules (only the other defaults)', !!off.argv && !!sOff && typeof sOff === 'object' && !('permissions' in sOff), sOff);
  await fetch(`http://127.0.0.1:${PORT}/api/settings`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'claude.allowAgentTools': null }) });
  if (off.sid) liveWs.send(JSON.stringify({ type: 'kill', sessionId: off.sid }));

  // ═══ B2 the effort picker keeps Ultracode (lane effort-ultracode) ═════════════════
  // /api/session-options used to REPLACE the dialog's effort list with the
  // CLI's parsed --effort levels, which never carry ultracode (not an
  // --effort value) — the row vanished the moment the fetch landed.
  console.log('B2 the dialog\'s effort select after /api/session-options');
  const sopts = await (await fetch(`http://127.0.0.1:${PORT}/api/session-options`)).json();
  check('the server answers the CLI\'s parsed levels and the declared extras apart', JSON.stringify(sopts.effortLevels) === JSON.stringify(['low', 'medium', 'high', 'xhigh', 'max']) && (sopts.effortExtras || []).map((x) => x.value).join() === 'ultracode', sopts);
  await evalJs(`app.showNewSessionDialog(); document.getElementById('input-backend').value = 'claude'; document.getElementById('input-backend').dispatchEvent(new Event('change')); true`);
  const landed = await waitFor(`[...document.getElementById('input-effort').options].some((o) => o.value === 'xhigh' && o.textContent === 'Xhigh')`); // 'Xhigh' = the fetched list ('XHigh' = the static seed)
  const effortRows = await evalJs(`JSON.stringify([...document.getElementById('input-effort').options].map((o) => [o.value, o.textContent]))`);
  check('THE BUG: after the fetch landed the dialog\'s effort select still lists Ultracode — Auto, the parsed levels, then the declared extra', gateOf(landed) && JSON.stringify(JSON.parse(effortRows).map((r) => r[0])) === JSON.stringify(['', 'low', 'medium', 'high', 'xhigh', 'max', 'ultracode']), effortRows);
  check('…labelled with its hint the way codex\'s ultra is', verdictOf(JSON.parse(effortRows).some((r) => r[0] === 'ultracode' && /^Ultracode — xhigh effort/.test(r[1]))), effortRows);
  const argvBeforeU = argvFiles().length;
  await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-mode').value = 'chat'; document.getElementById('input-effort').value = 'ultracode'; true`);
  await realClick('#dialog-new-session .btn-create');
  for (let i = 0; i < 80 && argvFiles().length <= argvBeforeU; i++) await sleep(150);
  const uFiles = argvFiles();
  const uArgv = uFiles.length > argvBeforeU ? uFiles[uFiles.length - 1].argv : null;
  const uSet = uArgv ? settingsOfArgv(uArgv) : null;
  check('picking Ultracode spawns the CLI with --effort xhigh + the ultracode settings key (never --effort ultracode)', !!uArgv && uArgv[uArgv.indexOf('--effort') + 1] === 'xhigh' && !uArgv.includes('ultracode') && uSet?.ultracode === true, uArgv);

  // 主开发 r5979 M2 (lane lg-providers): New Session's ONE effort listener judges a pick as the harness the dialog holds NOW — filled as
  // Claude, switched to Codex, a level only Codex offers picked: it STAYS (at 02a929e5f the listener judged it as Claude and dropped it)
  await evalJs(`(() => { app.hideDialogs(); app.showNewSessionDialog(); const s = document.getElementById('input-backend'); s.value = 'claude'; s.dispatchEvent(new Event('change')); return true; })()`);
  await waitFor(`document.getElementById('input-effort').options.length > 1`);
  await evalJs(`(() => { const s = document.getElementById('input-backend'); s.value = 'codex'; s.dispatchEvent(new Event('change')); return true; })()`);
  await waitFor(`document.getElementById('input-backend').value === 'codex' && document.getElementById('input-effort').options.length > 1`);
  const m2 = JSON.parse(await evalJs(`(() => { const e = document.getElementById('input-effort'); const own = ['low', 'medium', 'high', 'xhigh', 'max', 'ultracode']; const v = [...e.options].map((o) => o.value).find((x) => x && !own.includes(x)) || ''; if (v) { e.value = v; e.dispatchEvent(new Event('change')); } return JSON.stringify({ v, now: e.value, offered: [...e.options].map((o) => o.value) }); })()`));
  if (!m2.v) console.log(`  ⊘ SKIP M2 (r5979): Codex here offers no level Claude lacks (${m2.offered.join(', ')}), so a pick judged as the wrong harness cannot be told apart`);
  else {
    check('M2 (r5979): filled as Claude, switched to Codex, Codex\'s own «' + m2.v + '» picked — the pick STAYS (judged as the harness the dialog holds now)', m2.now === m2.v, m2);
    // r6090 (3): THE EFFORT IN THE CREATED FRAME — the page's own create frame, read as it leaves (the hub's answer is not the point)
    // the create frame is CAUGHT as it leaves and never reaches the hub (no Codex conversation opens over the page the next scenes
    // read); the socket's own send is put back at once
    await evalJs(`(() => { const had = new Set(app.wm.windows.keys()), st = window.setTimeout; let wait15 = null; window.__m2Wins = () => [...app.wm.windows.keys()].filter((id) => !had.has(id)); window.__m2Timer = st; window.setTimeout = (f, ms, ...a) => { if (ms === 15000) wait15 = f; return st.call(window, f, ms, ...a); };
      const say = app.ws.send; app.ws.send = function (d) { if (d && d.type === 'create') window.__m2Late = wait15; return say.call(this, d); };   // the request sets its timer, then hands the frame over: the last one set is its own
      window.__m2Sent = []; window.__m2Late = null; window.__m2Orig = WebSocket.prototype.send; const os = window.__m2Orig; WebSocket.prototype.send = function (d) { try { const f = JSON.parse(d); if (f && f.type === 'create') { window.__m2Sent.push(f); return; } } catch { } return os.call(this, d); }; document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-mode').value = 'chat'; return true; })()`);
    await realClick('#dialog-new-session .btn-create');
    await waitFor(`window.__m2Sent.length > 0`, 8000);
    const sent = JSON.parse(await evalJs(`(() => { WebSocket.prototype.send = window.__m2Orig; window.setTimeout = window.__m2Timer; delete app.ws.send; return JSON.stringify(window.__m2Sent.slice(-1)[0] || null); })()`));
    // …and nobody answers it: 15 s after the press its window says so, over whatever scene stands by then (主开发 r18141: the hosted look read those words over D8's form opened anew). So that window is closed here, and its
    // wait ends with it. That wait's own timer is run at will: it says the words each time while the window stands, and never once it is closed
    const late = JSON.parse(await evalJs(`(() => { const says = () => { window.__m2Late?.(); const t = [...document.querySelectorAll('#global-toasts .global-toast')].filter((x) => x.textContent.startsWith('Creating the session is taking unusually long')); t.forEach((x) => x.remove()); return t.length; };
      const wins = window.__m2Wins(), stands = [says(), says()]; wins.forEach((id) => app.wm.closeWindow(id)); return JSON.stringify({ wins: wins.length, stands, closed: says(), left: window.__m2Wins().length }); })()`));
    check('M2 (r6090): the CREATE FRAME carries Codex\'s own «' + m2.v + '» — the start sends the pick the dialog shows; its window, which nobody answers, is closed here, so its «taking unusually long» is said over no later scene (that wait\'s timer run by hand: the words each time while the window stands, none once it is closed)', !!sent && sent.backend === 'codex' && sent.effort === m2.v && late.wins === 1 && late.stands.join() === '1,1' && late.closed === 0 && late.left === 0, { sent: sent && { backend: sent.backend, effort: sent.effort }, late });
    // ITS RED, kept as a copy in this document: the release's listener judged the pick as the FIRST harness it saw (Claude)
    await evalJs(`(() => { app.hideDialogs(); app.showNewSessionDialog(); const s = document.getElementById('input-backend'); s.value = 'claude'; s.dispatchEvent(new Event('change')); return true; })()`);
    await waitFor(`document.getElementById('input-effort').options.length > 1`);
    await evalJs(`(() => { const s = document.getElementById('input-backend'); s.value = 'codex'; s.dispatchEvent(new Event('change')); return true; })()`);
    await waitFor(`document.getElementById('input-backend').value === 'codex' && [...document.getElementById('input-effort').options].some((o) => o.value === ${JSON.stringify(m2.v)})`);
    const red = await evalJs(`(() => { const e = document.getElementById('input-effort'); e.value = ${JSON.stringify(m2.v)}; app._effortJudging = true; app._effortNote = null; app._judgeSessionEffort('claude', { person: true }); app._effortJudging = false; return e.value; })()`);
    check('RED CONTROL M2 (the release\'s listener: the pick judged as Claude, the first harness): Codex\'s «' + m2.v + '» is LOST — the leg above is red there', red !== m2.v, red);
  }
  await evalJs(`app.hideDialogs(); true`);

  // ═══ C the permission cards ════════════════════════════════════════════
  console.log('C the permission cards (the stub asks like the CLI)');
  const sid = on.sid;
  await evalJs(`app.attachSession(${JSON.stringify(sid)}, 'lane L', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
  check('the chat window attaches', verdictOf(await waitFor(`!!document.querySelector('.chat-view .chat-input')`, 20000)));
  liveWs.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text: 'fill the form' }));
  const card = (k) => `[data-request-id="req-lane-${k}"]`;
  const msgOf = (k) => `document.querySelector('${card(k)}')?.closest('.chat-msg')`;

  // C1 — the browser card
  check('card 1 (vibespace-browser open) asks', verdictOf(await waitFor(`!!document.querySelector('${card(0)} .chat-perm-allow')`, 15000)));
  const c1 = await evalJs(`(() => { const m = ${msgOf(0)}; const s = document.querySelector('${card(0)}'); return { head: m?.querySelector('.chat-tool-label')?.textContent || '', label: s?.querySelector('.chat-permission-label')?.textContent || '', what: s?.querySelector('.chat-permission-what')?.textContent || '', always: s?.querySelector('.chat-perm-always')?.title || '', svg: !!m?.querySelector('.chat-tool-label svg') }; })()`);
  check('C1 the card wears the browser\'s face: "Agent browser" + "Open https://example.com" in its head (was "Bash")', gateOf(/Agent browser/.test(c1.head)) && gateOf(/Open https:\/\/example\.com/.test(c1.head)) && verdictOf(c1.svg), c1);
  check('C1 the permission label says "Permission: Agent browser" and the what-line "Open https://example.com"', gateOf(/Permission: Agent browser/.test(c1.label)) && c1.what === 'Open https://example.com', c1);
  check('C1 Always Allow names the WHOLE tool rule (the CLI suggested "vibespace-browser open *")', c1.always === 'Always allow: Bash(vibespace-browser:*)', c1.always);

  // C2 — Always Allow sends the widened rule under the CLI's own field name
  check('C2 one real click on Always Allow', verdictOf(await realClick(`${card(0)} .chat-perm-always`)));
  const got1 = await responsesWhen('req-lane-0');
  const resp1 = got1[0]?.response?.response || {};
  check('C2 THE FINDING: the stub receives `updatedPermissions` (the CLI\'s schema) …' + never(got1), gateOf(Array.isArray(resp1.updatedPermissions)) && resp1.behavior === 'allow', resp1);
  check('C2 … carrying the widened rule Bash(vibespace-browser:*) to localSettings' + never(got1), JSON.stringify(resp1.updatedPermissions?.[0]?.rules) === JSON.stringify([{ toolName: 'Bash', ruleContent: 'vibespace-browser:*' }]) && resp1.updatedPermissions?.[0]?.destination === 'localSettings', resp1.updatedPermissions);
  check('C2 … and never `permission_updates` (a key the CLI strips — why Always Allow never stuck)', !('permission_updates' in resp1));
  check('C2 exactly ONE response for that card', got1.length === 1, got1.length);

  // C3 — hover, stability, one click
  check('card 2 (click + snapshot) asks', verdictOf(await waitFor(`!!document.querySelector('${card(1)} .chat-perm-allow')`, 15000)));
  const c2 = await evalJs(`(() => { const m = ${msgOf(1)}; return { head: m?.querySelector('.chat-tool-label')?.textContent || '', always: document.querySelector('${card(1)} .chat-perm-always')?.title || '' }; })()`);
  check('C3 the two-verb line reads "Click @e1 · Read the page" under the browser\'s name', gateOf(/Agent browser/.test(c2.head)) && verdictOf(/Click @e1 · Read the page/.test(c2.head)), c2);
  check('C3 its Always Allow collapses both CLI suggestions into one rule', c2.always === 'Always allow: Bash(vibespace-browser:*)', c2.always);
  const green = await evalJs(`(() => { const p = document.createElement('div'); p.style.background = 'var(--green)'; document.body.appendChild(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c; })()`);
  const r0 = await centerOf(`${card(1)} .chat-perm-allow`);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r0.x, y: r0.y });
  await sleep(250);
  const hov = await evalJs(`(() => { const b = document.querySelector('${card(1)} .chat-perm-allow'); return { hover: b.matches(':hover'), bg: getComputedStyle(b).backgroundColor }; })()`);
  check('C3 THE S9-68 "DEAD BUTTON": a HOVERED Allow keeps its green background', gateOf(hov.hover) && hov.bg === green, { hov, green });
  const rd = await centerOf(`${card(1)} .chat-perm-deny`);
  const denyIdle = await evalJs(`getComputedStyle(document.querySelector('${card(1)} .chat-perm-deny')).backgroundColor`);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rd.x, y: rd.y });
  await sleep(250);
  const denyHov = await evalJs(`getComputedStyle(document.querySelector('${card(1)} .chat-perm-deny')).backgroundColor`);
  check('C3 CONTROL: the hovered Deny DOES change (the measurement sees :hover)', denyHov !== denyIdle, { denyIdle, denyHov });
  const ra = await centerOf(`${card(1)} .chat-perm-allow`);
  await sleep(1500);
  const rb = await centerOf(`${card(1)} .chat-perm-allow`);
  check('C3 the Allow button does not move for 1.5 s (a click aimed from a screenshot lands)', gateOf(ra) && gateOf(rb) && Math.abs(ra.x - rb.x) < 1 && Math.abs(ra.y - rb.y) < 1, { ra, rb });
  check('C3 ONE real click on Allow', verdictOf(await realClick(`${card(1)} .chat-perm-allow`)));
  const got2 = await responsesWhen('req-lane-1');
  check('C3 the stub is answered by that ONE click (no second click needed)' + never(got2), got2.length === 1 && got2[0].response?.response?.behavior === 'allow' && !got2[0].response?.response?.updatedPermissions, got2);
  // lane-mirror-198 (the Actions mirror of 2.369.198, red on both attempts): the click renders "✓ Allowed" AT ONCE
  // (the optimistic overlay in the click handler), then the stub's tool_result COMPLETES the card and renderToolMsg
  // drops the overlay BY RULE (resolved + complete ⇒ no overlay — the ✓ label and the output say it ran), taking
  // `data-request-id` with it. The old judge asserted that transient through `data-request-id` and lost the race to
  // the completion edit under the runner's load (two orders: the judge's first sample vs the round trip
  // click → stdin → tool_result → edit → swap). The judge now keys the MESSAGE (its id `<sid>:t:<toolUseId>` rides
  // the swap) and waits on the card's own settled evidence — its buttons gone AND (the overlay says Allowed OR the
  // card is complete) — then on the completed card, each with a deadline.
  const msg1 = `.chat-msg[data-msg-id$=":t:toolu_lane_1"]`;
  const cardFacts = `(() => { const m = document.querySelector(${JSON.stringify(msg1)}); if (!m) return null; return { buttons: !!m.querySelector('.chat-perm-btn'), allowedChip: /Allowed/.test(m.querySelector('.chat-permission-resolved')?.textContent || ''), pending: !!m.querySelector('.chat-tool-output-pending'), overlay: !!m.querySelector('.chat-permission-inline') }; })()`;
  check('C3 the card shows it resolved, its buttons gone (✓ Allowed while the result is pending, the completed card once it lands)', verdictOf(await waitFor(`(() => { const f = ${cardFacts}; return !!f && !f.buttons && (f.allowedChip || !f.pending); })()`, 10000)), await evalJs(cardFacts));
  check('C3 …and it COMPLETES on the stub\'s tool_result (the ✓ card, no overlay, no buttons — the rule the old judge raced)', verdictOf(await waitFor(`(() => { const f = ${cardFacts}; return !!f && !f.buttons && !f.pending && !f.overlay; })()`, 10000)), await evalJs(cardFacts));
  check('C3 CONTROL: the old judge\'s transient (`data-request-id` + "Allowed") reads FALSE on the completed card — the race it lost', !(await evalJs(`!document.querySelector('${card(1)} .chat-perm-allow') && /Allowed/.test(document.querySelector('${card(1)}')?.textContent || '')`)));
  await sleep(800);
  check('C3 and it stays exactly one response (nothing re-sent)', responsesFor('req-lane-1').length === 1);

  // C4 — the S5-26 card
  check('card 3 (close --all; sleep; pgrep) asks', verdictOf(await waitFor(`!!document.querySelector('${card(2)} .chat-perm-allow')`, 15000)));
  const c3 = await evalJs(`(() => { const m = ${msgOf(2)}; const s = document.querySelector('${card(2)}'); return { head: m?.querySelector('.chat-tool-label')?.textContent || '', label: s?.querySelector('.chat-permission-label')?.textContent || '', what: s?.querySelector('.chat-permission-what')?.textContent || '', scope: s?.querySelector('.chat-permission-scope')?.textContent || '' }; })()`);
  check('C4 a line that also runs pgrep stays a BASH card (never dressed as the browser)', gateOf(/Permission: Bash/.test(c3.label)) && !/Agent browser/.test(c3.head), c3);
  check('C4 … that says what it does and names the other command', gateOf(/Close this conversation's browser/.test(c3.what)) && verdictOf(/also runs: pgrep/.test(c3.what)), c3.what);
  check('C4 THE FINDING: it states the close --all scope ("only this conversation\'s browser")', verdictOf(/Closes only this conversation's browser — browsers of other sessions are not touched\./.test(c3.scope)), c3.scope);
  await realClick(`${card(2)} .chat-perm-deny`);
  check('C4 Deny answers it (one response, behavior deny)', verdictOf(await (async () => { for (let i = 0; i < 50; i++) { const r = responsesFor('req-lane-2'); if (r.length) return r.length === 1 && r[0].response?.response?.behavior === 'deny'; await sleep(100); } return false; })()));

  // C5 — the control card
  check('card 4 (git status) asks', verdictOf(await waitFor(`!!document.querySelector('${card(3)} .chat-perm-allow')`, 15000)));
  const c4 = await evalJs(`(() => { const m = ${msgOf(3)}; const s = document.querySelector('${card(3)}'); return { head: m?.querySelector('.chat-tool-label')?.textContent || '', label: s?.querySelector('.chat-permission-label')?.textContent || '', what: !!s?.querySelector('.chat-permission-what'), always: s?.querySelector('.chat-perm-always')?.title || '' }; })()`);
  check('C5 CONTROL: `git status` is a plain Bash card — no browser face, no what-line', gateOf(/Permission: Bash/.test(c4.label)) && !/Agent browser/.test(c4.head) && !c4.what, c4);
  check('C5 CONTROL: its Always Allow is the CLI\'s own suggestion, unwidened', c4.always === 'Always allow: Bash(git status *)', c4.always);
  await realClick(`${card(3)} .chat-perm-always`);
  const got4 = await responsesWhen('req-lane-3');
  check('C5 its Always Allow sends the CLI\'s rule as-is' + never(got4), JSON.stringify(got4[0]?.response?.response?.updatedPermissions?.[0]?.rules) === JSON.stringify([{ toolName: 'Bash', ruleContent: 'git status *' }]), got4);
  check('the run finishes (the stub\'s final "done")', verdictOf(await waitFor(`[...document.querySelectorAll('.chat-msg')].some((m) => m.textContent.trim().endsWith('done'))`, 8000)));
  // ═══ D the model menu follows the account's provider (lane models-at-session, design q-053 r1 §3 + §6 P0c) ═══════
  // the seeded accounts (before the boot, below the stub): two claude API keys that NAME a third-party provider
  // (`providerId`) — DeepSeek (entered rows + an alias) and Empty (none)
  console.log('D the New Session model menu follows the account\'s provider');
  const menu = `(() => { const s = document.getElementById('input-model'); const none = document.querySelector('#row-model .ns-models-none'); return { provider: document.getElementById('row-model').dataset.provider || '', ids: [...s.options].map((o) => o.value), labels: [...s.options].map((o) => o.textContent), value: s.value, selectShown: s.offsetParent !== null && s.getBoundingClientRect().height > 0, line: none && none.offsetParent !== null && none.getBoundingClientRect().height > 0 ? none.textContent : null }; })()`; // judged by LAYOUT, never by a class (this project has no global .hidden — a class alone hides nothing)
  const pickAcct = (id) => evalJs(`(() => { const a = document.getElementById('input-account'); a.value = ${JSON.stringify(id)}; a.dispatchEvent(new Event('change')); return a.value; })()`);
  const shot = async (name) => { if (!process.env.NSD_PNG_DIR) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(process.env.NSD_PNG_DIR, name + '.png'), Buffer.from(r.data, 'base64')); }; // optional evidence (NSD_PNG_DIR)
  {
    await evalJs(`app.hideDialogs(); app.showNewSessionDialog(); document.getElementById('input-backend').value = 'claude'; document.getElementById('input-backend').dispatchEvent(new Event('change')); true`);
    await waitFor(dialogVisible, 5000);
    check('D the account row lists the two third-party accounts', verdictOf(await waitFor(`['acct-lane-ds', 'acct-lane-empty'].every((v) => [...document.querySelectorAll('#input-account option')].some((o) => o.value === v))`, 8000)));
    check('D1 on the machine\'s login the menu is claude\'s own list under Anthropic subscription (Default first, Custom… stays)', verdictOf(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.ids[0] === '' && m.ids.includes('opus') && m.ids.includes('__custom__') && m.selectShown && m.line === null; })()`, 8000)), await evalJs(menu));
    await pickAcct('acct-lane-ds');
    check('D2 THE SWITCH: picking the DeepSeek account REDRAWS the menu to exactly its entered rows (no claude alias, no Custom…), its default selected', verdictOf(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-ds' && JSON.stringify(m.ids) === JSON.stringify(['deepseek-chat', 'deepseek-reasoner']) && m.value === 'deepseek-reasoner' && m.selectShown && m.line === null; })()`, 8000)), await evalJs(menu));
    check('D2 …each row by the label it was entered with ("DeepSeek Chat")', (await evalJs(menu)).labels[0] === 'DeepSeek Chat', await evalJs(menu));
    await shot('d2-configured');
    await pickAcct('acct-lane-empty');
    check('D3 NONE ⇒ THE ONE LINE: the select is gone and ONE line says "No models configured for this provider — set up"', verdictOf(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-empty' && m.line === 'No models configured for this provider — set up' && !m.selectShown; })()`, 8000)), await evalJs(menu));
    check('D3 CONTROL: …and there is no menu under the line (the select holds no model at all — never a silent empty menu)', (await evalJs(menu)).ids.length === 0, await evalJs(menu));
    await shot('d3-none-line');
    const argvBeforeD = argvFiles().length;
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-mode').value = 'chat'; true`);
    await realClick('#dialog-new-session .btn-create');
    await sleep(900);
    const toasts = await evalJs(`[...document.querySelectorAll('#global-toasts .global-toast')].map((x) => x.textContent).join(' | ')`);
    check('D3 Create says why and spawns nothing (the dialog stays open)', argvFiles().length === argvBeforeD && (gateOf(await evalJs(dialogVisible))) && verdictOf(/provider has no models/.test(toasts)), { toasts, argv: argvFiles().length - argvBeforeD });
    check('D4 ONE real click on the line opens that account\'s models (its provider\'s section)', (gateOf(await realClick('#row-model .ns-models-none'))) && verdictOf(await waitFor(`!!document.getElementById('account-models-dialog') && /Models — Empty provider/.test(document.getElementById('account-models-dialog').textContent) && /No models configured for this provider/.test(document.getElementById('account-models-dialog').textContent)`, 6000)));
    await evalJs(`document.querySelector('#account-models-dialog .dialog-close').click(); true`);
    check('D4 closing it comes back to the New Session dialog (the menu asked again: still the line — nothing was entered)', gateOf(await waitFor(`!document.getElementById('account-models-dialog') && (${menu}).line !== null`, 6000)) && (verdictOf(await evalJs(dialogVisible))));
    await pickAcct('');
    check('D5 back to Default ⇒ claude\'s list again, the line gone', verdictOf(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.ids.includes('opus') && m.selectShown && m.line === null; })()`, 8000)), await evalJs(menu));
    // D6 (主开发 r15580's reader, lane bl-ci): straight from the third party's account to the machine's login — the third party's model is no choice there,
    // whether its list put it in the field or a person picked it (it stood there, «not in this list», and Create would have sent it to that login)
    await evalJs(`(() => { const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); return true; })()`);   // a folder: the footer shows the run's chips, not the refusal
    const foot6 = `(document.querySelector('#ns-foot-info [data-chip="model"]')?.textContent || '')`, seen6 = [];
    // the report that HOLDS a choice (the stand-in's bytes state no list; planted before the hub's start): before it the old field fell to «Default» as
    // well, so nothing below could go red
    const line6 = `(() => { const l = document.querySelector('#row-model .ns-models-src'); return l && !l.classList.contains('hidden') ? l.textContent : ''; })()`, KEPT6 = /^VibeSpace’s list — the model list of the installed Claude Code \S+ cannot be read$/, isKept6 = `new RegExp(${JSON.stringify(KEPT6.source)}).test(${line6})`;
    await pickAcct('');
    const held6 = !!(await waitFor(isKept6, 8000));
    check('D6 the login\'s menu says whose list it is (the installed build\'s cannot be read): the report under which a choice is held', held6, await evalJs(line6));
    for (const pick of [null, 'deepseek-chat']) {
      await pickAcct('acct-lane-ds');
      await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-ds' && m.value === 'deepseek-reasoner' && ${foot6} === 'deepseek-reasoner'; })()`, 8000);
      if (pick) await evalJs(`(() => { const s = document.getElementById('input-model'); s.value = ${JSON.stringify(pick)}; s.dispatchEvent(new Event('change')); return true; })()`);
      const there = await evalJs(`${foot6} + ' / ' + document.getElementById('input-model').value`);
      await pickAcct('');
      await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.ids.includes('opus') && ${foot6} === 'Default model'; })()`, 8000);
      seen6.push({ there, ...(await evalJs(`(() => { const m = ${menu}; return { value: m.value, theirs: m.ids.filter((i) => /deepseek/.test(i)), foot: ${foot6}, line: ${line6} }; })()`)) });
    }
    check('D6 from the DeepSeek account straight to Default: the field stands on Default, no DeepSeek model in it or picked — its own default or one a person picked — and the footer says the same', seen6.length === 2 && seen6[0].there === 'deepseek-reasoner / deepseek-reasoner' && / \/ deepseek-chat$/.test(seen6[1].there) && seen6.every((x) => x.value === '' && x.theirs.length === 0 && x.foot === 'Default model' && KEPT6.test(x.line)), seen6);
    // …and between two providers of the VERY SAME rows: the second's own default, never the model the first's list put there (no row changed, so the
    // field was not drawn at all and Create would have sent the first's default to the second)
    const twin6 = [];
    for (const [id, want] of [['acct-lane-ds', 'deepseek-reasoner'], ['acct-lane-twin', 'deepseek-chat'], ['acct-lane-ds', 'deepseek-reasoner']]) {
      await pickAcct(id);
      await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-' + ${JSON.stringify(id)}.slice(5) && m.value === ${JSON.stringify(want)} && ${foot6} === ${JSON.stringify(want)}; })()`, 8000);
      twin6.push({ want, ...(await evalJs(`(() => { const m = ${menu}; return { provider: m.provider, ids: m.ids, value: m.value, foot: ${foot6} }; })()`)) });
    }
    check('D6 two providers of the very same rows: each picked account\'s OWN default stands in the field and in the footer', JSON.stringify(twin6.map((x) => x.provider)) === JSON.stringify(['pv-lane-ds', 'pv-lane-twin', 'pv-lane-ds']) && twin6.every((x) => JSON.stringify(x.ids) === JSON.stringify(['deepseek-chat', 'deepseek-reasoner']) && x.value === x.want && x.foot === x.want), twin6);
    await pickAcct('');
    await waitFor(`(${menu}).provider === 'pv-anthropic-subscription'`, 8000);
    // …and before any list was drawn (the harness applied, an account picked in the same moment): what stands in the field is the harness's own seed — a saved
    // «opus» there is this login's, nobody's pick for a provider whose list has the word too
    const seed6 = await evalJs(`(() => { app.settings.set('claude.defaultModel', 'opus'); app.applyBackend('claude'); const s = document.getElementById('input-model'), a = document.getElementById('input-account'), seed = s.value, list = s.dataset.list || ''; a.value = 'acct-lane-own'; a.dispatchEvent(new Event('change')); return { seed, list, acct: a.value }; })()`);
    await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-own' && m.ids.length === 2; })()`, 8000);
    const own6 = await evalJs(menu);
    // …and THE SAVED DEFAULT IS ASKED FIRST THERE TOO (主开发 r15971): a closed list that has the very model starts on it, in the field, in the footer and in what Create sends
    const at6 = await waitFor(`${foot6} === 'opus'`, 5000);
    await evalJs(`(() => { window.__sent6 = []; app.createSession = (o) => { window.__sent6.push([o.accountId || '', o.model || '']); }; return true; })()`);
    const press6 = await realClick('#dialog-new-session .btn-create');
    await waitFor(`window.__sent6.length > 0`, 8000);
    const sent6 = await evalJs('window.__sent6.slice()');
    await evalJs('delete app.createSession; true');
    check('D6 a saved default that a closed provider lists, its account picked before any list was drawn: the field and the footer stand on it, and Create sends it', seed6.seed === 'opus' && seed6.list === '' && seed6.acct === 'acct-lane-own' && JSON.stringify(own6.ids) === JSON.stringify(['opus', 'own-large']) && own6.value === 'opus' && !!at6 && !!press6 && JSON.stringify(sent6) === JSON.stringify([['acct-lane-own', 'opus']]), { seed6, own6, at6, press6, sent6 });
    // …one it does not list is none there: its own default stands
    await evalJs(`app.hideDialogs(); app.settings.set('claude.defaultModel', 'fable'); app.showNewSessionDialog(); document.getElementById('input-backend').value = 'claude'; document.getElementById('input-backend').dispatchEvent(new Event('change')); true`);
    const on6 = !!(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.value === 'fable'; })()`, 8000));
    await pickAcct('acct-lane-own');
    await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-own' && m.value === 'own-large'; })()`, 8000);
    const not6 = await evalJs(menu);
    check('D6 …from the login, whose field stands on another saved default, to that account, which does not list it: its own default, never a word of another list', on6 && not6.provider === 'pv-lane-own' && not6.value === 'own-large' && JSON.stringify(not6.ids) === JSON.stringify(['opus', 'own-large']), { on6, not6 });
    // …AND ONE LINE UNDER THE FIELD SAYS SO (主开发 r16017): which model that list does not have, and which stands in its place — until a person picks
    const aside6 = [await evalJs(line6)];
    aside6.push(await evalJs(`(() => { const s = document.getElementById('input-model'); s.value = 'opus'; s.dispatchEvent(new Event('change')); const l = ${line6}; delete s.dataset.touched; return l; })()`));   // (the pick is forgotten again: what follows starts as before)
    const says6 = (m) => `${m} is not in this account’s list — own-large is chosen`;
    check('D6 …and the line under the field names both: the saved one this account\'s list does not have, and the one chosen; a pick by hand takes the line away', aside6[0] === says6('fable') && aside6[1] === '', aside6);
    // …the same of a person's pick: a row picked at the login, a model typed there under «Custom…» — and one typed that this account's list has stands in the field
    const login6 = (v) => waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.value === ${JSON.stringify(v)}; })()`, 8000), own6is = (v, l) => waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-own' && m.value === ${JSON.stringify(v)} && ${line6} === ${JSON.stringify(l)}; })()`, 8000);
    const hand6 = [];
    for (const [typed, model, value, line] of [[false, 'sonnet', 'own-large', says6('sonnet')], [true, 'typed-by-hand', 'own-large', says6('typed-by-hand')], [true, 'opus', 'opus', '']]) {
      await pickAcct(''); await login6('fable');
      const stood = await evalJs(`(() => { const s = document.getElementById('input-model'), c = document.getElementById('input-model-custom'); s.value = ${JSON.stringify(typed ? '__custom__' : model)}; s.dispatchEvent(new Event('change')); if (${typed}) { c.value = ${JSON.stringify(model)}; c.dispatchEvent(new Event('input')); } return s.value; })()`);
      await pickAcct('acct-lane-own');
      hand6.push({ model, stood, as: !!(await own6is(value, line)), ...(await evalJs(`(() => ({ value: document.getElementById('input-model').value, line: ${line6} }))()`)) });
    }
    check('D6 …a model picked or typed by hand is named the same way, never dropped without a word; a typed one this account\'s list has stands in the field, nothing said', hand6.every((x) => x.as) && hand6[0].stood === 'sonnet' && hand6[1].stood === '__custom__', hand6);
    // …the line is said of the account picked NOW: gone the moment another is picked (its list is still on its way, the old rows stand), back with the account it is about
    await evalJs(`document.getElementById('input-model-custom').value = ''; delete document.getElementById('input-model').dataset.touched; true`);   // (the typed «opus» is a pick this login's list has too: forgotten)
    await pickAcct(''); await login6('fable'); await pickAcct('acct-lane-own'); const stands6 = !!(await own6is('own-large', says6('fable')));
    await evalJs(`(() => { const real = window.fetch; window.__land6 = null; window.fetch = function (u, o) { if (!/\\/api\\/available-models\\?.*account=(&|$)/.test(String(u))) return real.call(window, u, o); window.fetch = real; return new Promise((r) => { window.__land6 = () => r(real.call(window, u, o)); }); }; return true; })()`);
    await pickAcct(''); const asked6 = !!(await waitFor('!!window.__land6', 6000)), away6 = await evalJs(`(() => ({ value: document.getElementById('input-model').value, line: ${line6} }))()`);
    await pickAcct('acct-lane-own'); const home6 = !!(await own6is('own-large', says6('fable'))); await evalJs('window.__land6(); true');
    check('D6 …said of the account picked now: while another one\'s list is on its way the rows of before stand and the line is gone; back at the account it is about, it is back', stands6 && asked6 && away6.value === 'own-large' && away6.line === '' && home6, { stands6, asked6, away6, home6, at: await evalJs(line6) });
    // …an account with no models at all: the line goes with the list it was about
    await pickAcct('acct-lane-empty');
    const bare6 = !!(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-empty' && m.line !== null; })()`, 8000)), bareLine6 = await evalJs(line6);
    check('D6 …and an account with no models: no line about another account\'s list under it', bare6 && bareLine6 === '', { bare6, bareLine6 });
    // …a name the provider itself puts on one of its rows is that row: it stands in the field, and nothing is said
    await evalJs(`app.settings.set('claude.defaultModel', 'fast'); true`);
    await pickAcct(''); const word6 = !!(await login6('fast')); await pickAcct('acct-lane-ds');
    const fast6 = !!(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-ds' && m.value === 'deepseek-chat' && ${line6} === ''; })()`, 8000));
    check('D6 …a saved word that is the provider\'s own name for one of its models: that model stands in the field, no line', word6 && fast6, { word6, fast6, at: await evalJs(menu), line: await evalJs(line6) });
    // …the same word typed by hand, another default saved; and the line names what is chosen in the field's own words, over a drawing of the very same list too (a pick it did not take is still the pick)
    await evalJs(`app.settings.set('claude.defaultModel', 'fable'); true`);
    await pickAcct(''); const typed6 = !!(await login6('fable'));
    await evalJs(`(() => { const s = document.getElementById('input-model'), c = document.getElementById('input-model-custom'); s.value = '__custom__'; s.dispatchEvent(new Event('change')); c.value = 'fast'; c.dispatchEvent(new Event('input')); return true; })()`);
    await pickAcct('acct-lane-ds');
    const there6 = !!(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-lane-ds' && m.value === 'deepseek-chat' && ${line6} === ''; })()`, 8000)), at6h = await evalJs(`(() => ({ value: document.getElementById('input-model').value, line: ${line6} }))()`);
    check('D6 …that word typed under «Custom…»: the same model stands in the field, no line', typed6 && there6, { typed6, there6, at6h });
    await evalJs(`document.getElementById('input-model-custom').value = ''; delete document.getElementById('input-model').dataset.touched; true`);
    await pickAcct(''); await login6('fable');
    await evalJs(`(() => { const s = document.getElementById('input-model'); s.value = 'sonnet'; s.dispatchEvent(new Event('change')); return true; })()`);
    await pickAcct('acct-lane-twin');
    const TWIN6 = 'sonnet is not in this account’s list — DeepSeek Chat is chosen', twin1 = !!(await waitFor(`(${menu}).provider === 'pv-lane-twin' && ${line6} === ${JSON.stringify(TWIN6)}`, 8000)), was6 = await evalJs(line6);
    await evalJs('app._modelMenuSig = null; app._refreshModelMenu(); true');
    const drawn6 = !!(await waitFor('app._modelMenuSig !== null', 8000)), twin2 = await evalJs(line6);
    check('D6 …the line names the chosen model as the field shows it, and stays about the person\'s pick when the same list is drawn again', twin1 && drawn6 && twin2 === TWIN6, { was6, drawn6, twin2 });
    await evalJs(`app.settings.reset('claude.defaultModel'); true`);
    await pickAcct('');
    await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.value === ''; })()`, 8000);
    // D7: an account with NO models, then straight back: that login's list is drawn again (its rows were «unchanged», and the field stayed hidden) — and
    // a harness applied anew shows its own list at once, without the line or the «no models» of the one before (its answer may be slow, or never come)
    const none7 = `(() => { const m = ${menu}; return m.provider === 'pv-lane-empty' && m.line !== null && !m.selectShown; })()`, seed7 = `(() => { app.applyBackend('claude'); const m = ${menu}; return { line: ${line6}, none: m.line, shown: m.selectShown, opus: m.ids.includes('opus') }; })()`;
    await pickAcct('acct-lane-empty');
    const at7 = { none: !!(await waitFor(none7, 8000)), line: await evalJs(line6) };
    await pickAcct('');
    at7.back = !!(await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.ids.includes('opus') && m.selectShown && m.line === null; })()`, 8000));
    check('D7 from an account with no models straight to Default: its list again, the «no models» gone; while that stood, no line of the list before it', at7.none && at7.line === '' && at7.back, { at7, menu: await evalJs(menu) });
    const held7 = await waitFor(isKept6, 8000), first7 = await evalJs(seed7);
    await pickAcct('acct-lane-empty');
    const again7 = await waitFor(none7, 8000), second7 = await evalJs(seed7);
    check('D7 the harness applied anew: its own list stands at once, the line and the «no models» of the list before are gone until the answer', !!held7 && !!again7 && [first7, second7].every((x) => x.line === '' && x.none === null && x.shown === true && x.opus === true), { held7, again7, first7, second7 });
    // D8 (lane bl-ci): THE PRESS BEFORE THE ANSWER. The page's own ask for the menu is held (or fails) here; what Create would send is recorded.
    await evalJs(`(() => { window.__sent8 = []; app.createSession = (o) => { window.__sent8.push(o.model || '(none)'); window.__acct8 = o.accountId || ''; window.__told8 = o.defaultTold || ''; window.__pick8 = !(o.untouched || ['account']).includes('account'); }; const real = window.fetch; window.__gate8 = { mode: '', held: [], mkdir: null, real };
      window.fetch = function (u, o) { const g = window.__gate8, s = String(u); if (g.accts && /\\/api\\/accounts$/.test(s) && !(o && o.method)) return g.accts === 'fail' ? Promise.reject(new Error('the suite: no accounts')) : new Promise((r) => { const made = g.accts === 'late' && real.call(window, u, o); if (made) made.then(() => { g.made = true; }); g.land = () => r(made || real.call(window, u, o)); }); if (g.hosts && /\\/api\\/hosts$/.test(s)) return new Promise((r) => g.hosts.push(() => r(new Response(JSON.stringify({ hosts: [] }), { headers: { 'Content-Type': 'application/json' } })))); if (g.status && /\\/api\\/hosts\\/host-d8c\\/accounts-status$/.test(s)) return new Promise((r, no) => { g.verdict = (v, ownLogins) => (v ? r(new Response(JSON.stringify({ verdicts: v, ownLogins }), { headers: { 'Content-Type': 'application/json' } })) : no(new Error('the suite: not reached'))); }); if (g.mode === 'mkdir' && /\\/api\\/mkdir$/.test(s)) return new Promise((r) => { g.mkdir = () => r(new Response('{\\"ok\\":true}', { headers: { 'Content-Type': 'application/json' } })); });
        if (!['hold', 'fail', 'hang', 'unread'].includes(g.mode) || !/\\/api\\/available-models\\?/.test(s)) return real.call(window, u, o); return g.mode === 'fail' ? Promise.reject(new Error('the suite: no answer')) : g.mode === 'unread' ? Promise.resolve(new Response(JSON.stringify({ error: 'the suite: the accounts could not be read', code: 'accounts_unread' }), { status: 503, headers: { 'Content-Type': 'application/json' } })) : g.mode === 'hang' ? new Promise((r, no) => { if (o && o.signal) o.signal.addEventListener('abort', () => no(o.signal.reason)); }) : new Promise((r) => g.held.push(() => r(real.call(window, u, o)))); }; return true; })()`);
    const at8 = async () => evalJs(`({ sent: window.__sent8.join(), open: ${dialogVisible}, field: document.getElementById('input-model').value, foot: document.getElementById('ns-foot-info').textContent, toast: [...document.querySelectorAll('#global-toasts .global-toast')].map((x) => x.textContent).join(' | ') })`);
    const mode8 = (m) => evalJs(`(() => { const g = window.__gate8; g.mode = ${JSON.stringify(m)}; if (!g.mode) for (const f of g.held.splice(0)) f(); return true; })()`);
    const press8 = async (done) => { await evalJs(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); true`); await realClick('#dialog-new-session .btn-create'); await waitFor(done, 8000); return at8(); };
    const list8 = (p, v) => waitFor(`(() => { const m = ${menu}; return m.provider === ${JSON.stringify(p)} && m.value === ${JSON.stringify(v)} && document.getElementById('input-model').dataset.list === ${JSON.stringify(p === OWN8 ? 'harness' : 'provider ' + p)} && app._modelsState() === 'ok'; })()`, 8000);   // `dataset.list`: an ANSWER drew these rows, not the seed
    const OWN8 = 'pv-anthropic-subscription', SENT8 = 'window.__sent8.length > 0', SAID8 = `!!document.querySelector('#global-toasts .global-toast')`;
    const form8 = async () => { await mode8(''); await evalJs(`(() => { app.hideDialogs(); app._nsKept = null; window.__sent8.length = 0; app.showNewSessionDialog(); app.applyBackend('claude'); return true; })()`); await waitFor(`[...document.querySelectorAll('#input-account option')].some((o) => o.value === 'acct-lane-ds')`, 8000); await pickAcct(''); await list8(OWN8, '');
      await evalJs(`(() => { const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); return true; })()`); };
    // the DeepSeek account's list stands in the field, then «Default» is picked while the page's ask is held or fails
    const away8 = async (mode) => { await form8(); await pickAcct('acct-lane-ds'); await list8('pv-lane-ds', 'deepseek-reasoner'); await mode8(mode); await pickAcct(''); };
    await away8('hold'); await waitFor('window.__gate8.held.length > 0', 6000); const early8 = await press8(SAID8); await mode8(''); await list8(OWN8, ''); const then8 = await press8(SENT8);
    check('D8 the account picked and Create pressed before its list is here: Create says that it is still being read and starts nothing; the list lands, and the next press names no DeepSeek model', early8.sent === '' && early8.open && early8.field === 'deepseek-reasoner' && /still being read — press Create again/.test(early8.toast) && /Cannot create yet: This account’s models are still being read/.test(early8.foot) && then8.sent === '(none)', { early8, then8 });
    await away8('fail'); const foot8 = await waitFor(`/could not be read/.test(document.getElementById('ns-foot-info').textContent)`, 8000), fail8 = await press8(SAID8); await mode8(''); await press8(SAID8); await list8(OWN8, ''); const back8 = await press8(SENT8);
    check('D8 no answer for the picked account: the footer says that its models could not be read, Create starts nothing and asks again; once they are here it starts', !!foot8 && fail8.sent === '' && fail8.open && /could not be read — reading them again/.test(fail8.toast) && back8.sent === '(none)', { foot8, fail8, back8 });
    // …an ask that hangs ends by its own bound (15 s, cut short here) as «no answer»: the next press asks again, nothing is «still being read» for good
    await form8(); await pickAcct('acct-lane-ds'); await list8('pv-lane-ds', 'deepseek-reasoner'); await evalJs(`(() => { const t = AbortSignal.timeout; AbortSignal.timeout = (ms) => t.call(AbortSignal, ms === 15000 ? 300 : ms); window.__bound8 = () => { AbortSignal.timeout = t; }; return true; })()`);
    await mode8('hang'); await pickAcct(''); const hung8 = await waitFor(`app._modelAsk.failed === true && app._modelsState() === 'unread'`, 6000); await evalJs('window.__bound8(); true'); await mode8('');
    check('D8 an ask that hangs ends as «no answer»', !!hung8, await at8());
    // …and the other way: from the harness's own list to a provider's own row (as the hub lists one: type «provider»)
    await form8(); await mode8('fail'); const row8 = await pickAcct('pv-lane-real'); await waitFor(`app._modelsState() === 'unread'`, 6000); const third8 = await press8(SAID8);
    await mode8(''); await press8(SAID8); await list8('pv-lane-real', 'deepseek-chat'); const third8b = await press8(SENT8);
    check('D8 a provider\'s row whose list did not come: this login\'s models are not sent there; once its list is here it starts on its own default', row8 === 'pv-lane-real' && third8.sent === '' && third8.open && /could not be read — reading them again/.test(third8.toast) && third8b.sent === 'deepseek-chat', { row8, third8, third8b });
    // …and an API key whose record names its provider (type «api»): the hub's row says so; RED the same row without that word (the release's)
    await form8(); await mode8('fail'); const word8 = await pickAcct('acct-lane-ds'); await waitFor(`app._modelsState() === 'unread'`, 6000); const key8 = await press8(SAID8);
    const said8 = await evalJs(`(() => { window.__accts8 = app._accounts; const rows = app._accounts.accounts; app._accounts = { ...app._accounts, accounts: rows.map(({ providerId, ...a }) => a) }; return ['acct-lane-ds', 'pv-lane-real'].map((id) => rows.find((a) => a.id === id)).map((a) => [a.type, a.providerId || ''].join(' ')).join(', '); })()`);
    const blind8 = await press8(SENT8), blindTo8 = await evalJs('window.__acct8'); await evalJs('app._accounts = window.__accts8; true'); await mode8('');
    check('D8 another provider\'s API key whose list did not come: the hub\'s row names the provider, so this login\'s models are not sent there', word8 === 'acct-lane-ds' && said8 === 'api pv-lane-ds, provider pv-lane-real' && key8.sent === '' && key8.open && /could not be read — reading them again/.test(key8.toast), { word8, said8, key8 });
    check('D8 RED (a row that does not name it — the release\'s): the same press goes to that key with this login\'s models', blind8.sent === '(none)' && blindTo8 === 'acct-lane-ds', { blind8, blindTo8 });
    // an account removed on another page while this form stands open on it, its list still on its way: the pick stands and holds the press, the form as it was filled in. RED without that question (the tip before): the press goes to the hub, and the form with it
    await form8(); await evalJs(`fetch('/api/hosts').then((r) => r.text()).then(() => true)`);   // (the open's own machine list has landed: it draws the account row anew)
    await mode8('hold'); const at8b = await pickAcct('acct-lane-twin'); await waitFor('window.__gate8.held.length > 0', 6000);
    await evalJs(`fetch('/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'acct-lane-twin', backend: 'claude' }) }).then((r) => r.status)`);   // the harness's default too: its removal changes what «Default» names
    const row8b = () => evalJs(`(() => { const s = document.getElementById('input-account'), o = s.selectedOptions[0]; return [s.options[0].textContent, s.value, o ? o.textContent : '', !!o && o.disabled].join('|'); })()`); await waitFor(`document.getElementById('input-account').options[0].textContent === 'Default (DeepSeek twin)'`, 8000); const was8b = await row8b();
    const del8 = await evalJs(`fetch('/api/accounts/acct-lane-twin', { method: 'DELETE' }).then((r) => r.status)`); await waitFor(`!app._accounts.accounts.some((a) => a.id === 'acct-lane-twin')`, 8000);
    const stays8b = await row8b(); await mode8(''); await waitFor(`app._modelAsk.failed === true`, 6000); const lost8 = await press8(SAID8); await evalJs(`app._acctRefused = () => ''; window.__acct8 = null; true`); const lost8r = await press8(SENT8), acct8 = await evalJs('window.__acct8');
    await evalJs(`delete app._acctRefused; document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); app.showNewSessionDialog(); app.applyBackend('claude'); true`); const anew8b = [await evalJs(`document.getElementById('input-account').value`), (await at8()).toast];
    // CONTROL the hub holds its accounts UNREAD: the page's list is empty then, and the account exists all the same — no press sends it the DeepSeek model
    await form8(); await pickAcct('acct-lane-ds'); await list8('pv-lane-ds', 'deepseek-reasoner'); await mode8('unread'); await evalJs(`(() => { window.__accts8 = app._accounts; app._accounts = { ...app._accounts, accounts: [], held: { why: 'the suite' }, answered: true }; return true; })()`);
    const at8c = await pickAcct('acct-lane-empty'); await waitFor(`app._modelAsk.failed === true`, 6000); const unread8 = await press8(SAID8); await evalJs('app._accounts = window.__accts8; true'); await mode8('');
    check('D8 CONTROL the accounts held unread (the page\'s list is empty): the account is not taken for a removed one, nothing starts', at8c === 'acct-lane-empty' && unread8.sent === '' && unread8.open && unread8.field === 'deepseek-reasoner' && /could not be read — reading them again/.test(unread8.toast), { at8c, unread8 });
    check('D8 an account removed elsewhere while the form stood open: the pick is not turned to Default, its row says «account removed» and «Default» names the login it is now, and Create starts nothing and says so, the form open; RED without that question: the press goes to the hub, which refuses it', del8 === 200 && at8b === 'acct-lane-twin' && was8b.startsWith('Default (DeepSeek twin)|acct-lane-twin|DeepSeek twin') && was8b.endsWith('|false') && stays8b === 'Default (Subscription)|acct-lane-twin|DeepSeek twin — account removed|true' && lost8.sent === '' && lost8.open && /Cannot create yet: DeepSeek twin — account removed/.test(lost8.toast) && /Cannot create yet: DeepSeek twin — account removed/.test(lost8.foot) && lost8r.sent === '(none)' && !lost8r.open && acct8 === 'acct-lane-twin', { del8, at8b, was8b, stays8b, lost8, lost8r, acct8 });
    // …and a create that names it all the same (a page that has not heard): the hub's words are a new conversation's — no id, no Session Properties
    const refuses8 = async (accountId) => { const reqId = 'lane-gone-' + accountId; liveWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId, accountId })); for (let i = 0; i < 40; i++) { const m = frames.find((x) => x?.type === 'error' && x.reqId === reqId); if (m) return m.message; await sleep(200); } return ''; };
    const word9 = await refuses8('acct-lane-twin'); check('D8 a new conversation asked for with an account that is gone: the hub says so and names the way on', word9 === 'Account error: the picked account was removed — pick another account in the New Session form.', word9);
    // …a page that missed the push of the removal lists the account still: its models' answer («no such account») has it read the accounts again, and the press is held. RED without that read: the press goes to the hub
    const ghost9 = async (red) => { await form8(); await evalJs(`(() => { const a = app._accounts; ${red ? 'app.refreshAccounts = () => Promise.resolve();' : ''} app._accounts = { ...a, accounts: [...a.accounts, { ...a.accounts.find((x) => x.id === 'acct-lane-ds'), id: 'acct-lane-ghost', name: 'Ghost' }] }; app._nsFollowAccounts(); window.__acct8 = null; return true; })()`);
      const at = await pickAcct('acct-lane-ghost'); await waitFor(red ? 'app._modelAsk.gone === true' : `document.getElementById('input-account').selectedOptions[0]?.dataset.refused === '1'`, 8000); const one = await press8(red ? SENT8 : SAID8), who = await evalJs('window.__acct8');
      await evalJs(`(() => { delete app.refreshAccounts; app._accounts = { ...app._accounts, accounts: app._accounts.accounts.filter((x) => x.id !== 'acct-lane-ghost') }; return true; })()`); return { at, one, who }; };
    const ghost = await ghost9(false), ghostR = await ghost9(true);
    check('D8 an account removed elsewhere that this page still lists: the page reads its accounts again and Create starts nothing, the form open; RED without that read: the press goes to the hub', ghost.at === 'acct-lane-ghost' && ghost.one.sent === '' && ghost.one.open && /Cannot create yet: Ghost — account removed/.test(ghost.one.toast) && ghost.who === null && ghostR.at === 'acct-lane-ghost' && ghostR.one.sent !== '' && ghostR.who === 'acct-lane-ghost', { ghost, ghostR });
    check('D8 …a form opened anew after that stands on Default and says nothing of it: no account was picked in it', anew8b[0] === '' && anew8b[1] === '', anew8b);
    // THE ACCOUNT ROW STANDS ON DEFAULT AT EACH OPENING (row B-8604, the owner 2026-12-24): an account picked, the conversation started on it; the next form shows Default, and left alone it names no account and states no pick.
    // RED the row as the release leaves it: that form starts on the account of the form before, which nobody picked in it. CONTROL a form closed and KEPT is the same form: it comes back as it was left, the pick too
    const opensA8 = async (how) => { await form8(); await pickAcct('acct-lane-ds'); await list8('pv-lane-ds', 'deepseek-reasoner'); const goes = async () => { const at = await press8(SENT8); return [at.sent !== '', at.open, await evalJs('window.__acct8'), await evalJs('window.__pick8')].join('|'); }, one = how === 'kept' ? null : await goes();
      await evalJs(`(() => { window.__sent8.length = 0; window.__acct8 = window.__pick8 = null; ${how === 'kept' ? 'app.hideDialogs({ keepNs: true });' : ''} ${how === 'red' ? "app._applySessionBackendOptions = function (...a) { const s = document.getElementById('input-account'), v = s.value, r = Object.getPrototypeOf(app)._applySessionBackendOptions.apply(this, a); s.value = v; return r; };" : ''} app.showNewSessionDialog(); delete app._applySessionBackendOptions; const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); return true; })()`);
      const drawn = !!(await (how ? list8('pv-lane-ds', 'deepseek-reasoner') : list8(OWN8, ''))), row = await evalJs(`document.getElementById('input-account').value`); return { one, drawn, row, two: await goes() }; };
    const again = await opensA8(''), againR = await opensA8('red'), againK = await opensA8('kept');
    check('D8 an account is picked and the conversation started on it; the form opened again stands on Default, and left alone it names no account and states no pick', again.one === 'true|false|acct-lane-ds|true' && again.drawn && again.row === '' && again.two === 'true|false||false', again);
    check('D8 RED (the row as the release leaves it): the form opened again starts on the account of the form before, which nobody picked in it', againR.one === again.one && againR.drawn && againR.row === 'acct-lane-ds' && againR.two === 'true|false|acct-lane-ds|false', againR);
    check('D8 CONTROL a form closed and kept comes back as it was left: the account picked stands, and is that conversation\'s pick', againK.drawn && againK.row === 'acct-lane-ds' && againK.two === 'true|false|acct-lane-ds|true', againK);
    // the form closed and KEPT while the answer failed, the menu told to read again meanwhile (hidden: it asks nothing): the form comes back, asks, and starts with its own
    await away8('fail'); await waitFor(`app._modelsState() === 'unread'`, 6000); await evalJs(`app.hideDialogs({ keepNs: true }); app._refreshModelMenu(); true`); await sleep(100); await mode8('');
    const kept8 = await evalJs(`(() => { app.showNewSessionDialog(); return { state: app._modelsState(), line: !!document.querySelector('.ns-kept'), field: document.getElementById('input-model').value }; })()`); await list8(OWN8, ''); const kept8b = await press8(SENT8);
    check('D8 the form kept over a failed answer: opened again it asks by itself, and starts with this login\'s own', kept8.line && kept8.state !== 'ok' && kept8.field === 'deepseek-reasoner' && kept8b.sent === '(none)', { kept8, kept8b });
    await form8(); await mode8('fail'); await evalJs(`app.applyBackend('claude'); true`); await waitFor(`app._modelAsk.failed === true`, 6000); const own8 = await press8(SENT8);
    check('D8 CONTROL the harness\'s own list on its own login: a menu that does not answer stops no start', own8.sent === '(none)', own8);
    await away8('hold'); await evalJs(`app._modelsState = () => 'ok'; true`); const old8 = await press8(SENT8); await evalJs('delete app._modelsState; true');
    check('D8 RED (the press without its question — the release\'s): the same press sends the DeepSeek model to the machine\'s login', old8.sent === 'deepseek-reasoner', old8);
    // the DEFAULT account is another provider's: chosen on another page while this form stands open, the form follows — its account row, the models, its footer
    const default8 = async (id) => { const s = await evalJs(`window.__gate8.real.call(window, '/api/accounts/default', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ${JSON.stringify(id)}, backend: 'claude' }) }).then((r) => r.status)`); return s === 200 && !!(await waitFor(`app._accounts.answered === true && (app._accounts.defaultAccountId || null) === ${JSON.stringify(id)}`, 8000)); };
    const acctRow8 = () => evalJs(`(() => { const s = document.getElementById('input-account'); return document.getElementById('row-account').style.display === 'none' ? '(hidden)' : [s.value, s.options[0].textContent].join('|'); })()`);
    await form8(); const heard8 = await default8('acct-lane-ds'), drawn8 = !!(await list8('pv-lane-ds', 'deepseek-reasoner')), named8 = await acctRow8(), foot8c = (await at8()).foot, there8 = await press8(SENT8), whose8 = await evalJs('window.__acct8');
    check('D8 another page makes a DeepSeek key the default account while the form is open: the form follows by itself — the account row names it, its own models stand — and Create sends one of them', heard8 && drawn8 && named8 === '|Default (DeepSeek key)' && !/still being read/.test(foot8c) && there8.sent === 'deepseek-reasoner' && whose8 === '', { heard8, drawn8, named8, foot8c, there8, whose8 });
    await default8(null); await form8(); await default8('acct-lane-ds'); await list8('pv-lane-ds', 'deepseek-reasoner'); await evalJs('app._nsFollowAccounts = () => {}; true'); const deaf8 = await default8(null); await sleep(400);
    const stale8 = await evalJs(`({ state: app._modelsState(), asked: app._modelAsk.key === app._modelAskOf('claude').key, row: document.getElementById('input-account').options[0].textContent })`); await evalJs('delete app._nsFollowAccounts; true');
    check('D8 RED (a form that does not follow — the release\'s): «still being read» with no ask on its way, and the account row names the default of before', deaf8 && stale8.state === 'reading' && stale8.asked === false && stale8.row === 'Default (DeepSeek key)', { deaf8, stale8 });
    // THE PICK STANDS: the account picked signs out while the form is open ⇒ its row stays, selected and worded; a form opened anew stands on Default, where nothing was picked, and says nothing. CONTROL signed in again, or left by a switch to another harness
    const says8 = () => evalJs(`(() => { const s = document.getElementById('input-account'), o = s.selectedOptions[0]; return [s.value, o ? o.textContent : '', !!o && o.disabled].join('|'); })()`), quiet8 = () => evalJs(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); true`);
    await form8(); const signed8 = (on) => evalJs(`(() => { app._accounts = { ...app._accounts, accounts: window.__accts8.accounts.map((a) => (a.id === 'acct-lane-own' ? { id: a.id, name: a.name, backend: 'claude', type: 'subscription', loggedIn: ${on}, facts: { state: 'read' } } : a)) }; app._nsFollowAccounts(); return true; })()`);
    await evalJs(`window.__accts8 = app._accounts; true`); await signed8(true); await quiet8(); await pickAcct('acct-lane-own'); const in8 = [await says8()]; await signed8(false); in8.push(await says8()); await signed8(true); in8.push(await says8()); const told8 = [(await at8()).toast];
    await signed8(false); await evalJs(`(() => { app.hideDialogs(); app._nsKept = null; app.showNewSessionDialog(); app.applyBackend('claude'); return true; })()`); told8.push((await at8()).toast, await evalJs(`document.getElementById('input-account').value`));
    await evalJs(`app._accounts = window.__accts8; app._nsFollowAccounts(); true`); await quiet8(); await pickAcct('acct-lane-own'); await evalJs(`app.applyBackend('codex'); true`); told8.push((await at8()).toast);
    check('D8 the account picked signs out while the form is open: it stays picked, worded «signed out», and nothing falls to Default; signed in again it is offered as before; a form opened anew stands on Default and says nothing, and so does a switch to another harness', in8.join(' ') === 'acct-lane-own|Own words (subscription)|false acct-lane-own|Own words — signed out|true acct-lane-own|Own words (subscription)|false' && told8[0] === '' && told8[1] === '' && told8[2] === '' && told8[3] === '', { in8, told8 });
    // …the harness's only account, removed: it stands all the same; a form opened anew stands on Default, and neither that nor a switch to another harness says anything
    const last9 = async (then) => { await form8(); await evalJs(`window.__accts8 = app._accounts; true`); await pickAcct('acct-lane-own'); await quiet8(); await evalJs(`app._accounts = { ...app._accounts, accounts: [] }; app._nsFollowAccounts(); true`); const out = [await says8(), (await at8()).toast];
      await evalJs(then); out.push(await evalJs(`document.getElementById('input-account').value`), (await at8()).toast); await evalJs(`app._accounts = window.__accts8; app._refillNewSessionRows(); true`); return out; };
    const opens9 = await last9(`app.hideDialogs(); app._nsKept = null; app.showNewSessionDialog(); app.applyBackend('claude'); true`), turns9 = await last9(`app.applyBackend('codex'); true`);
    check('D8 the only account of the harness, picked and removed elsewhere: its row stands and says so; a form opened anew stands on Default and says nothing, and so does a switch to another harness', opens9.join(' / ') === 'acct-lane-own|Own words — account removed|true /  /  / ' && turns9.join(' / ') === 'acct-lane-own|Own words — account removed|true /  /  / ', { opens9, turns9 });
    // …and refused by the machine it was picked for (the machine's own answer lands with the form open): the same. RED the row drawn as for other choices (the rule before): it falls to Default
    const machine8 = async (red) => { await evalJs('app._nsHosts = null; true'); await form8(); await waitFor('Array.isArray(app._nsHosts)', 8000); await signed8(true); await pickAcct('acct-lane-own'); await quiet8();
      await evalJs(`(() => { const h = document.getElementById('input-host'), g = window.__gate8; g.status = true; g.verdict = null; if (app._hostAcctWarmState) delete app._hostAcctWarmState['host-d8c']; if (app._hostVerdicts) delete app._hostVerdicts['host-d8c']; h.appendChild(new Option('a third machine', 'host-d8c')); h.value = 'host-d8c'; app._refillNewSessionRows(); return true; })()`);
      const asked = !!(await waitFor('!!window.__gate8.verdict', 6000)), before = await says8(); if (red) await evalJs(`document.getElementById('input-account')._drawnFor = ''; true`);
      await evalJs(`window.__gate8.verdict({ 'acct-lane-own': { usable: false, reason: 'not-logged-in' } }); true`); await waitFor(`!!app._hostVerdicts?.['host-d8c']`, 6000); await sleep(100); const after = await says8(), toast = (await at8()).toast;
      await evalJs(`(() => { const h = document.getElementById('input-host'); window.__gate8.status = false; h.querySelector('option[value="host-d8c"]')?.remove(); h.value = ''; app._accounts = window.__accts8; app._refillNewSessionRows(); return true; })()`); return { asked, before, after, toast }; };
    const mach8 = await machine8(false), mach8r = await machine8(true);
    check('D8 the machine answers that the account picked is not signed in there: it stays picked and says so; RED the rule before: it falls to Default', mach8.asked && mach8.before === 'acct-lane-own|Own words — checking host-d8c…|true' && mach8.after === 'acct-lane-own|Own words — not logged in on host-d8c|true' && mach8.toast === '' && mach8r.after.startsWith('|Default (') && /isn’t available for this session/.test(mach8r.toast), { mach8, mach8r });
    // D11 (row B-a69b, 主开发 r16701 (B) / (C)): WHAT «DEFAULT» MEANS ON ANOTHER MACHINE, BEFORE THE PRESS — a sign-in that is not sent there is not used: one line under the account names the login the start runs on, as
    // that machine's answer names it (until then it says that the machine is being asked); a pick, or this machine again, takes the line away. On a paired machine with logins sent the start would refuse it: Default is not offered, and a press starts nothing and says so
    const there11 = () => evalJs(`(() => { const e = document.getElementById('ns-acct-there'), q = e.getBoundingClientRect(), s = document.getElementById('input-account'), r = document.getElementById('row-account').getBoundingClientRect(); return { line: e.hidden ? '' : e.textContent, seen: q.height > 8 && q.width > 100 && q.top >= r.top, row: s.options[0].textContent + '|' + s.options[0].disabled }; })()`);
    await evalJs('app._nsHosts = null; true'); await form8(); await waitFor('Array.isArray(app._nsHosts)', 8000); await signed8(true); await quiet8();
    await evalJs(`(() => { const h = document.getElementById('input-host'), g = window.__gate8; g.status = true; g.verdict = null; for (const m of [app._hostAcctWarmState, app._hostVerdicts, app._hostOwnLogins, app._hostUnheard]) if (m) delete m['host-d8c']; app._accounts = { ...app._accounts, defaultAccountId: 'acct-lane-own' }; h.appendChild(new Option('a third machine', 'host-d8c')); h.value = 'host-d8c'; app._refillNewSessionRows(); return true; })()`);
    const ask11 = !!(await waitFor('!!window.__gate8.verdict', 6000)), before11 = await there11(); await evalJs(`window.__gate8.verdict({}, { claude: { email: 'w@example.invalid' } }); true`);
    await waitFor(`/w@example\\.invalid/.test(document.getElementById('ns-acct-there').textContent)`, 6000); const after11 = await there11(); await shot('d11-default-there');
    await pickAcct('subscription'); const picked11 = await there11(); await pickAcct('');
    await evalJs(`(() => { const g = window.__gate8, f = app._cwdField; g.was11 = [f.commit, f.ensure]; g.verdict = null; g.land = null; g.accts = 'hold'; app._hostSends = () => ({ ships: true, paired: true }); f.commit = async () => ({ status: 'ok', path: ${JSON.stringify(CWD)} }); app._refillNewSessionRows(); return true; })()`); const paired11 = await there11(), no11 = await press8(SAID8);
    // that refusal rests on no word of the machine's (nothing it says lets a sign-in be sent there): the held press reads the accounts again and asks no machine. That read never lands here: the form's list is this scene's own
    await sleep(100); no11.asked = await evalJs(`(() => { const g = window.__gate8, a = ['accounts ' + !!g.land, 'machine ' + !!g.verdict].join(); g.accts = ''; g.land = null; app._acctAsk++; return a; })()`);
    // AT THE PRESS THAT MACHINE IS ASKED ANEW (主开发 r16770): the same login still there and the create goes, carrying whose the line named; ANOTHER one there by then, and the form stands with the new line and nothing sent; the next press goes under it
    await evalJs(`(() => { const f = app._cwdField, at = { status: 'ok', path: ${JSON.stringify(CWD)} }; delete app._hostSends; f.commit = async () => at; f.ensure = async () => true; Object.defineProperty(app._ns, 'cwd', { configurable: true, get: () => at, set() {} }); app._refillNewSessionRows(); return true; })()`); const back11 = await there11();
    const press11 = async (who, done) => { await quiet8(); await waitFor(`app._modelsState() === 'ok'`, 6000); await evalJs(`window.__gate8.verdict = null; window.__sent8.length = 0; window.__told8 = null; true`); await realClick('#dialog-new-session .btn-create'); const asks = !!(await waitFor('!!window.__gate8.verdict', 6000)), during = !!(await waitFor(`document.getElementById('ns-acct-there').textContent === 'host-d8c is being asked whose login is there: this conversation would run on that login.'`, 3000));
      await evalJs(`window.__gate8.verdict?.({}, { claude: { email: ${JSON.stringify(who)} } }); true`); await waitFor(done, 8000); return { asks, during, line: (await there11()).line, told: await evalJs('window.__told8'), ...(await at8()) }; };
    const moved11 = await press11('n@example.invalid', SAID8); await shot('d11-another-login'); const goes11 = await press11('n@example.invalid', SENT8);
    await evalJs(`(() => { const h = document.getElementById('input-host'), g = window.__gate8; delete app._hostSends; [app._cwdField.commit, app._cwdField.ensure] = g.was11; g.status = false; for (const m of [app._hostAcctWarmState, app._hostVerdicts, app._hostOwnLogins, app._hostUnheard]) if (m) delete m['host-d8c']; h.querySelector('option[value="host-d8c"]')?.remove(); h.value = ''; app._refillNewSessionRows(); return true; })()`);
    const home11 = await there11(); await evalJs('app._accounts = window.__accts8; app._refillNewSessionRows(); true'); const L11 = (who) => `Your default, “Own words”, is not used on host-d8c: this conversation runs on host-d8c’s own login (${who}).`;
    check('D11 a default that is not sent to the machine picked: one line under the account says that the machine is being asked, then that the default is not used there, and names the login the conversation runs on by its address; another pick, or this machine, takes it away',
      ask11 && before11.line === 'host-d8c is being asked whose login is there: this conversation would run on that login.' && before11.seen && after11.line === L11('w@example.invalid') && after11.seen && after11.row === 'Default (Own words)|false' && picked11.line === '' && home11.line === '', { ask11, before11, after11, picked11, home11 });
    check('D11 a paired machine, logins sent: such a Default is not offered, and a press starts nothing and says why, with what runs there; it reads the accounts again and asks no machine', paired11.line === '' && paired11.row === 'Default (Own words) — not used on host-d8c|true' && no11.sent === '' && no11.open && no11.toast.includes('Cannot create yet: Your default, “Own words”, is not used on host-d8c: a sign-in is never sent to a paired machine') && no11.asked === 'accounts true,machine false', { paired11, no11 });
    check('D11 the press asks that machine anew: another login there by then, and nothing is sent — the form stands with the new line and says it; the next press goes, its create carrying the login the line names', back11.line === L11('w@example.invalid') && moved11.asks && moved11.during && moved11.sent === '' && moved11.open && moved11.line === L11('n@example.invalid') && moved11.toast.includes('Cannot create yet: ' + L11('n@example.invalid')) && goes11.asks && goes11.sent !== '' && goes11.told === 'email:n@example.invalid', { back11, moved11, goes11 });
    // …the account picked, CARRIED OVER in the same form onto a machine that answers «not signed in there»: one press starts nothing and the form stands with its name and folder, no folder made; Default picked, the next press starts.
    // RED the press without that question (the tip before): it goes, and the form with it. CONTROL the machine still being asked is no answer: that press goes, as in the release
    // THE MACHINE IS ASKED ANEW BY THE HELD PRESS («anew»: somebody signed in there a moment ago — the next press starts on that account; RED «stale»: its answer kept for its two minutes, the next press is held on words no longer true);
    // «lost»: that newer ask fails — an answer from before is none then, and the press goes, as in the release; RED «kept»: the answer from before holds it
    const carry9 = async (how) => { const goes = how === 'red' || how === 'asking'; await evalJs('app._nsHosts = null; true'); await form8(); await waitFor('Array.isArray(app._nsHosts)', 8000); await signed8(true); await pickAcct('acct-lane-own'); await quiet8();
      await evalJs(`(() => { const g = window.__gate8; g.status = true; g.verdict = null; for (const m of [app._hostAcctWarmState, app._hostAcctWarmAt, app._hostAcctWarmErr, app._hostVerdicts]) if (m) delete m['host-d8c']; ${how === 'red' ? "app._acctRefused = () => '';" : ''} const h = document.getElementById('input-host'); h.appendChild(new Option('host-d8c', 'host-d8c')); h.value = 'host-d8c'; app._refillNewSessionRows(); return true; })()`);
      const asked = !!(await waitFor('!!window.__gate8.verdict', 6000)), before = await says8();
      await evalJs(`(() => { const f = app._cwdField, g = window.__gate8, at = { status: 'ok', path: ${JSON.stringify(CWD)} }; g.was = [f.commit, f.ensure]; g.made = 0; f.commit = async () => at; f.ensure = async () => { g.made++; return true; }; Object.defineProperty(app._ns, 'cwd', { configurable: true, get: () => at, set() {} }); document.getElementById('input-session-name').value = 'carried 9'; document.getElementById('input-cwd').value = at.path; window.__acct8 = null; return true; })()`);   // that machine is none: its folder is taken as good
      if (how !== 'asking') { await evalJs(`window.__gate8.verdict({ 'acct-lane-own': { usable: false, reason: 'not-logged-in' } }); true`); await waitFor(`!!app._hostVerdicts?.['host-d8c']`, 6000); }
      await waitFor(`app._modelsState() === 'ok'`, 6000); await sleep(100); if (!goes) await evalJs(`(() => { window.__gate8.verdict = null; ${how === 'stale' ? "Object.defineProperty(app._hostAcctWarmAt, 'host-d8c', { configurable: true, get: () => Date.now(), set() {} });" : ''}${how === 'kept' ? "Object.defineProperty(app, '_hostAcctWarmErr', { configurable: true, get: () => undefined, set() {} });" : ''} return true; })()`);
      const row = await says8(), one = await press8(goes ? SENT8 : SAID8), who = await evalJs('window.__acct8');
      const stands = await evalJs(`[document.getElementById('input-session-name').value, document.getElementById('input-cwd').value === ${JSON.stringify(CWD)}, document.getElementById('input-host').value, window.__gate8.made, document.activeElement?.id, !!document.querySelector('#ns-foot-info [data-chip="account"]')].join('|')`);
      let two = null, whose = null, anew = null; if (how && !goes) { const asks = !!(await waitFor('!!window.__gate8.verdict', how === 'stale' ? 600 : 6000)); if (asks) await evalJs(`window.__gate8.verdict(${how === 'anew' ? "{ 'acct-lane-own': { usable: true, how: 'host-login' } }" : 'null'}); true`);
        if (asks) await waitFor(how === 'anew' ? `!document.getElementById('input-account').selectedOptions[0].disabled` : `app._hostAcctWarmState['host-d8c'] === 'error'`, 6000); await quiet8(); anew = { asks, row: await says8(), ...(await press8(how === 'anew' || how === 'lost' ? SENT8 : SAID8)), who: await evalJs('window.__acct8') }; }
      if (!how) { await pickAcct(''); await waitFor(`app._modelsState() === 'ok'`, 6000); const foot = (await at8()).foot; two = { foot, ...(await press8(SENT8)) }; whose = await evalJs('window.__acct8'); }
      await evalJs(`(() => { const h = document.getElementById('input-host'), f = app._cwdField, g = window.__gate8; delete app._acctRefused; [f.commit, f.ensure] = g.was; g.status = false; g.verdict?.({}); ${how === 'kept' ? 'delete app._hostAcctWarmErr;' : ''} for (const m of [app._hostAcctWarmState, app._hostAcctWarmAt, app._hostAcctWarmErr, app._hostVerdicts]) if (m) delete m['host-d8c']; h.querySelector('option[value="host-d8c"]')?.remove(); h.value = ''; app._accounts = window.__accts8; app._refillNewSessionRows(); return true; })()`); return { asked, before, row, one, who, stands, two, whose, anew }; };
    const carry = await carry9(''), carryR = await carry9('red'), carryA = await carry9('asking');
    check('D8 an account carried over onto a machine that is not signed in to it: one press starts nothing, says why and leads to the account, the form stands with its name and folder and none is made; Default picked, the next press starts', carry.asked && carry.before === 'acct-lane-own|Own words — checking host-d8c…|true' && carry.row === 'acct-lane-own|Own words — not logged in on host-d8c|true' && carry.one.sent === '' && carry.one.open && /Cannot create yet: Own words — not logged in on host-d8c\. host-d8c is being asked again — press Create again in a moment/.test(carry.one.toast) && /Cannot create yet: Own words — not logged in on host-d8c/.test(carry.one.foot) && carry.who === null && carry.stands === 'carried 9|true|host-d8c|0|input-account|true' && !/Cannot create yet/.test(carry.two.foot) && carry.two.sent !== '' && carry.whose === '', carry);
    check('D8 RED (the press without that question — the tip before): it goes to the hub, which refuses it, and the form with everything typed is gone', carryR.asked && carryR.row === carry.row && carryR.one.sent !== '' && !carryR.one.open && carryR.who === 'acct-lane-own', carryR);
    check('D8 CONTROL the machine still being asked: no answer, so that press goes and the hub says', carryA.asked && carryA.row === 'acct-lane-own|Own words — checking host-d8c…|true' && carryA.one.sent !== '' && carryA.who === 'acct-lane-own', carryA);
    const carryN = await carry9('anew'), carryS = await carry9('stale'), carryL = await carry9('lost'), carryK = await carry9('kept'), held9 = (c) => c.asked && c.row === carry.row && c.one.sent === '' && c.one.open && c.who === null;
    check('D8 a held press asks its machine anew: somebody signed in there since, and the next press starts on that account; RED the answer before kept for its two minutes: nothing is asked and the next press is held too', held9(carryN) && carryN.anew.asks && carryN.anew.row.endsWith('|false') && carryN.anew.sent !== '' && carryN.anew.who === 'acct-lane-own' && held9(carryS) && !carryS.anew.asks && carryS.anew.sent === '' && carryS.anew.open, { carryN, carryS });
    check('D8 …and where that newer ask fails, the answer before is none: the press goes and the hub says; RED that answer taken still: held', held9(carryL) && carryL.anew.asks && carryL.anew.row === carry.row && carryL.anew.sent !== '' && carryL.anew.who === 'acct-lane-own' && held9(carryK) && carryK.anew.asks && carryK.anew.sent === '' && carryK.anew.open, { carryL, carryK });
    // …and by the machine list of an opening that is over, landing late: it moves nothing in the form opened since. RED every opening's list taken: the form goes to that machine, and the pick to Default
    const late9 = async (red) => { await form8(); if (red) await evalJs(`window.__gate8.opening = 0; Object.defineProperty(app, '_nsOpening', { configurable: true, get: () => window.__gate8.opening, set() {} }); true`);   // both openings are number one
      await evalJs(`(() => { const g = window.__gate8; g.hosts = []; app.hideDialogs(); app._nsKept = null; app.showNewSessionDialog({ hostId: 'host-d8e' }); app.hideDialogs(); app._nsKept = null; app.showNewSessionDialog(); app.applyBackend('claude'); g.opening = 1; return true; })()`);
      const pick = await pickAcct('pv-lane-real'), asks = await evalJs('window.__gate8.hosts.length'); await evalJs('for (const f of window.__gate8.hosts.slice(0, -1)) f(); true'); await sleep(150);   // all but the open form's own
      const at = await evalJs(`[document.getElementById('input-host').value, document.getElementById('input-account').value].join('|')`);
      await evalJs(`(() => { const g = window.__gate8; for (const f of g.hosts.splice(0)) f(); g.hosts = null; return true; })()`); await sleep(100); await evalJs(`(() => { ${red ? 'delete app._nsOpening; app._nsOpening = 1000; ' : ''}const h = document.getElementById('input-host'); h.querySelector('option[value="host-d8e"]')?.remove(); h.value = ''; app._refillNewSessionRows(); return true; })()`); return { pick, asks, at }; };
    const early9 = await late9(false), early9r = await late9(true);
    check('D8 the machine list asked for by an opening that is over lands in the form opened since: its machine and the account picked stand; RED every opening\'s list taken: that machine, and Default', early9.pick === 'pv-lane-real' && early9.asks >= 2 && early9.at === '|pv-lane-real' && early9r.asks >= 2 && early9r.at === 'host-d8e|', { early9, early9r });
    // …for good, through the hub: the planted Antigravity account loses its sign-in, the hub reads that and pushes its list; one press then starts nothing, the form open. RED the rule before
    const AGY8 = 'agy-lane-follow', agyTok8 = path.join(wt, 'data', 'agy-subs', AGY8, '.gemini', 'antigravity-cli', 'antigravity-oauth-token');
    const signs8 = async (on) => { if (on) fs.writeFileSync(agyTok8, 'lane-fixture-not-a-token', { mode: 0o600 }); else fs.rmSync(agyTok8); const s = await evalJs(`window.__gate8.real.call(window, '/api/accounts/home-subscription/${AGY8}/finalize', { method: 'POST' }).then((r) => r.status)`);
      const seen = !!(await waitFor(`app._accounts.accounts.some((a) => a.id === '${AGY8}' && !!a.loggedIn === ${on})`, 8000)); signs8.said = [s, seen].join(); return s === 200 && seen; };
    const agy8 = async () => { await form8(); await evalJs(`app.applyBackend('antigravity'); true`); await waitFor(`[...document.querySelectorAll('#input-account option')].some((o) => o.value === '${AGY8}' && !o.disabled)`, 8000); await pickAcct(AGY8); await waitFor(`app._modelsState() === 'ok' && !/Cannot create yet/.test(document.getElementById('ns-foot-info').textContent)`, 8000); await quiet8(); await evalJs(`window.__acct8 = null; true`); };
    const before8 = `document.getElementById('input-account')._drawnFor = ''; true`;   // RED: the row drawn as for other choices — the rule before this one
    const leaves8 = async (red) => { await agy8(); const was = await says8(); if (red) await evalJs(before8); const off = await signs8(false), row = await says8(), foot = (await at8()).foot, toast = (await at8()).toast, { sent, open, toast: said } = await press8(red ? SENT8 : SAID8), who = await evalJs('window.__acct8'); return { was, off, row, foot, toast, sent, open, said, who, on: await signs8(true), how: signs8.said }; };
    const leave8 = await leaves8(false), leave8r = await leaves8(true);
    check('D8 the account picked signs out on the hub, and its list lands under the open form: the pick stands («signed out», in the footer too), and the press starts nothing and says so, the form open; nothing starts on Default', leave8.off && leave8.on && leave8.was.startsWith(AGY8 + '|Agy work') && leave8.was.endsWith('|false') && leave8.row === AGY8 + '|Agy work — signed out|true' && /Cannot create yet: Agy work — signed out/.test(leave8.foot) && leave8.toast === '' && leave8.sent === '' && leave8.open && /Cannot create yet: Agy work — signed out/.test(leave8.said) && leave8.who === null, leave8);
    // …signed in again while the list the held press asked for is still on its way, made before that sign-in: the hub's push of it came first, and stands. RED the list laid
    // whatever its word says (the release's): «signed out» again, until the next push
    const passed8 = async (red) => { await agy8(); const off = await signs8(false); await evalJs(`Object.assign(window.__gate8, { accts: 'late', made: false, land: null }); true`); const one = await press8(SAID8), made = !!(await waitFor('window.__gate8.made && !!window.__gate8.land', 8000));
      const on = await signs8(true), at = [await says8()]; await evalJs(`(() => { const g = window.__gate8; g.accts = ''; ${red ? 'delete app._accounts.gen; ' : ''}g.land(); g.land = null; return true; })()`); if (red) await waitFor(`document.getElementById('input-account').selectedOptions[0].disabled`, 8000); else await sleep(500);
      at.push(await says8()); await evalJs('app.refreshAccounts().then(() => true)'); at.push(await says8()); return { off, sent: one.sent, made, on, at }; };
    const tardy8 = await passed8(false), tardy8r = await passed8(true), in8a = AGY8 + '|Agy work (subscription)|false';
    check('D8 a list asked for before a sign-in and landing after the hub\'s own push of it changes nothing: the account stays offered; RED that older list laid: signed out again', tardy8.off && tardy8.made && tardy8.on && tardy8.sent === '' && tardy8.at.every((x) => x === in8a) && tardy8r.made && tardy8r.on && tardy8r.at[0] === in8a && tardy8r.at[1] === AGY8 + '|Agy work — signed out|true' && tardy8r.at[2] === in8a, { tardy8, tardy8r });
    // …the page took no notice of a sign-in on THIS computer (a missed push): the held press has it read its accounts again, and the next one starts on that account. RED without that read: held for good
    const deaf9 = async (red) => { await agy8(); await evalJs(`(() => { ${red ? 'app.refreshAccounts = () => Promise.resolve();' : ''} app._accounts = { ...app._accounts, accounts: app._accounts.accounts.map((a) => (a.id === '${AGY8}' ? { ...a, loggedIn: false } : a)) }; app._nsFollowAccounts(); return true; })()`);
      const row = await says8(), one = await press8(SAID8); await waitFor(`!document.getElementById('input-account').selectedOptions[0].disabled`, red ? 600 : 8000); const two = await press8(red ? SAID8 : SENT8), who = await evalJs('window.__acct8');
      await evalJs(`(() => { delete app.refreshAccounts; return app.refreshAccounts().then(() => true); })()`); return { row, one, two, who }; };
    const deaf = await deaf9(false), deafR = await deaf9(true);
    check('D8 a held press on this computer reads the accounts again: a sign-in the page had missed, and the next press starts on that account; RED without that read: held again', deaf.row === AGY8 + '|Agy work — signed out|true' && deaf.one.sent === '' && deaf.one.open && /Cannot create yet: Agy work — signed out/.test(deaf.one.toast) && !/being asked again/.test(deaf.one.toast) && deaf.two.sent !== '' && deaf.who === AGY8 && deafR.one.sent === '' && deafR.two.sent === '' && deafR.two.open && deafR.who === null, { deaf, deafR });
    // …signed in here and picked for another machine while the setting let logins be sent there, turned off since: it says that it runs on this machine only, and holds the press too
    // (a ChatGPT account: an Antigravity one is never sent anywhere, and is not offered there at all)
    const GPT8 = 'codex-lane-follow'; await form8(); await evalJs(`(() => { window.__accts8 = app._accounts; app._accounts = { ...app._accounts, accounts: app._accounts.accounts.map((a) => (a.id === '${GPT8}' ? { ...a, loggedIn: true } : a)) }; app.applyBackend('codex'); const h = document.getElementById('input-host'); app.settings.set('accounts.shipSubscriptionToRemote', true); h.appendChild(new Option('a third machine', 'host-d8c')); h.value = 'host-d8c'; app._refillNewSessionRows(); return true; })()`); await pickAcct(GPT8); const ship9 = [await says8()];
    await evalJs(`app.settings.set('accounts.shipSubscriptionToRemote', false); app._nsFollowAccounts(); true`); ship9.push(await says8(), await evalJs('app._acctRefused()')); await evalJs(`(() => { const h = document.getElementById('input-host'); app.settings.reset('accounts.shipSubscriptionToRemote'); h.querySelector('option[value="host-d8c"]')?.remove(); h.value = ''; app._accounts = window.__accts8; app._refillNewSessionRows(); return true; })()`);
    check('D8 an account picked for another machine that is no more sent there says why it cannot be used', ship9[0].startsWith(GPT8 + '|Codex work') && ship9[0].endsWith('|false') && ship9[1] === GPT8 + '|Codex work — this machine only|true' && ship9[2] === 'Codex work — this machine only', ship9);
    check('D8 RED (the rule before: the pick falls to Default with a word): the same press starts on Default\'s login', leave8r.off && leave8r.on && leave8r.row.startsWith('|Default (') && /isn’t available for this session/.test(leave8r.toast) && leave8r.sent !== '' && leave8r.who === '', leave8r);
    // a page whose accounts are not here yet (their first read held, or failed), the harness's default another provider's: «Default» is nobody known — nothing starts until they are here
    const fresh8 = async (accts) => { await default8(null); await form8(); const set = await default8('acct-lane-ds'); await list8('pv-lane-ds', 'deepseek-reasoner');
      await evalJs(`(() => { app.hideDialogs(); app._nsKept = null; const g = window.__gate8; g.accts = ${JSON.stringify(accts)}; g.land = null; window.__accts8 = app._accounts; app._acctPressed = false; app._accounts = { accounts: [], defaultAccountId: null, subscription: {}, cliKey: {} }; app.refreshAccounts(); app.showNewSessionDialog(); app.applyBackend('claude'); const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); return true; })()`);
      return set && !!(await waitFor(`app._modelsState() === ${JSON.stringify(accts === 'hold' ? 'accounts-reading' : 'accounts-unread')} && document.getElementById('input-model').dataset.list === 'harness'`, 8000)); };
    const none8 = await fresh8('hold'), hid8 = await acctRow8(), wait8 = await press8(SAID8); await evalJs(`(() => { const g = window.__gate8; g.accts = ''; g.land(); return true; })()`); const lands8 = !!(await list8('pv-lane-ds', 'deepseek-reasoner')), shown8 = await acctRow8(), after8 = await press8(SENT8);
    check('D8 Create pressed before the page has its accounts (the default is another provider\'s): still being read, nothing starts; they land, the account row comes, its own models stand, and the next press sends one', none8 && hid8 === '(hidden)' && wait8.sent === '' && wait8.open && /Your accounts are still being read — press Create again/.test(wait8.toast) && /Cannot create yet: Your accounts are still being read/.test(wait8.foot) && lands8 && shown8 === '|Default (DeepSeek key)' && after8.sent === 'deepseek-reasoner', { none8, hid8, wait8, lands8, shown8, after8 });
    const lost9 = await fresh8('fail'), sad8 = await waitFor(`/Your accounts could not be read/.test(document.getElementById('ns-foot-info').textContent)`, 6000); await evalJs(`window.__gate8.accts = ''; true`); const asks8 = await press8(SAID8), reads8 = !!(await list8('pv-lane-ds', 'deepseek-reasoner')), then9 = await press8(SENT8);
    check('D8 the accounts could not be read: the footer says so, Create starts nothing and asks for them again; once they are here it starts', lost9 && !!sad8 && asks8.sent === '' && asks8.open && /Your accounts could not be read — reading them again/.test(asks8.toast) && reads8 && then9.sent === 'deepseek-reasoner', { lost9, asks8, reads8, then9 });
    await fresh8('hold'); await evalJs(`app._accounts = { ...app._accounts, answered: true }; true`); const gone9 = await press8(SENT8); await evalJs(`(() => { const g = window.__gate8; g.accts = ''; g.land(); return true; })()`); await waitFor(`app._accounts.defaultAccountId === 'acct-lane-ds'`, 8000);
    check('D8 RED (accounts not read taken for «none» — the release\'s): the same press leaves with this login\'s models for the DeepSeek key', gone9.sent === '(none)', gone9);
    // …and read again by that press, they fail once more: the next press is no dead end — it goes as in the release, on whatever the hub's default is. RED the press that is not remembered
    const twice9 = async (red) => { const at = await fresh8('fail'); if (red) await evalJs(`Object.defineProperty(app, '_acctPressed', { configurable: true, get: () => false, set() {} }); true`);
      const first = await press8(SAID8); await waitFor(`app._accounts.answered === false`, 6000); await evalJs('window.__acct8 = null; true'); const foot = (await at8()).foot, second = await press8(red ? SAID8 : SENT8), who = await evalJs('window.__acct8'); await evalJs(`delete app._acctPressed; window.__gate8.accts = ''; app.refreshAccounts().then(() => true)`); return { at, first, foot, second, who }; };
    const fails9 = await twice9(false), fails9r = await twice9(true);
    check('D8 the accounts cannot be read, and the read that Create asked for fails too: the second press starts; RED (the first press not remembered): every press says the same, for good', fails9.at && fails9.first.sent === '' && fails9.first.open && !/Cannot create yet/.test(fails9.foot) && fails9.second.sent === '(none)' && fails9.who === '' && fails9r.at && fails9r.second.sent === '' && fails9r.second.open && /Your accounts could not be read — reading them again/.test(fails9r.second.toast), { fails9, fails9r });
    const plain8 = await default8(null);
    // D8b: the folder is still being made (its answer held): Cancel ends the press; a form turned to another harness is said
    const made8 = async (then, done = null, form = form8) => { await form(); await evalJs(`(() => { const f = app._cwdField; window.__ensure8 = f.ensure; f.ensure = async () => { const r = await window.fetch('/api/mkdir', { method: 'POST' }); return (await r.json()).ok === true; }; window.__gate8.mode = 'mkdir'; window.__gate8.mkdir = null; return true; })()`);
      await realClick('#dialog-new-session .btn-create'); await waitFor('!!window.__gate8.mkdir', 8000); await (typeof then === 'function' ? then() : evalJs(then)); await evalJs('window.__gate8.mkdir(); true'); if (done) await waitFor(done, 6000); else await sleep(400); const r = await at8(); await evalJs('app._cwdField.ensure = window.__ensure8; true'); return r; };
    const gone8 = await made8('app.hideDialogs(); app.showNewSessionDialog(); true'), turned8 = await made8(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); app.applyBackend('codex'); true`, SAID8), stays8 = await made8('true', SENT8);
    // RED the look taken out (the form's turn never moves): the closed form's press starts its conversation after all
    const turn8 = await evalJs('app._nsTurn'), red8b = await made8(`(() => { const n = app._nsTurn; Object.defineProperty(app, '_nsTurn', { configurable: true, get: () => n, set() {} }); app.hideDialogs(); return true; })()`, SENT8); await evalJs(`delete app._nsTurn; app._nsTurn = ${JSON.stringify(turn8)} + 100; true`);
    check('D8b RED (without the look at whether the form is still that one — the release\'s): Cancel while the folder is being made, and the conversation starts all the same', plain8 && red8b.sent === '(none)' && !red8b.open, { plain8, red8b });
    // the other rows are read when the start leaves: a model picked while the folder is being made is what goes
    const late8 = await made8(`(() => { const s = document.getElementById('input-model'); s.value = 'sonnet'; s.dispatchEvent(new Event('change')); return true; })()`, SENT8); await evalJs(`delete document.getElementById('input-model').dataset.touched; true`);
    // the form kept, opened again and Create pressed again while the first press's folder is still being made: the first press says nothing, the second starts the conversation; RED the first press's words without that look
    const twice8 = async (red) => { await form8(); await evalJs(`(() => { const f = app._cwdField; window.__ensure8 = f.ensure; f.ensure = async () => { const r = await window.fetch('/api/mkdir', { method: 'POST' }); return (await r.json()).ok === true; }; window.__gate8.mode = 'mkdir'; window.__gate8.mkdir = null; return true; })()`);
      await realClick('#dialog-new-session .btn-create'); await waitFor('!!window.__gate8.mkdir', 8000);
      await evalJs(`(() => { const g = window.__gate8; g.first = g.mkdir; g.mkdir = null; g.press = app._nsPress; app.hideDialogs({ keepNs: true }); app.showNewSessionDialog(); document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
      await realClick('#dialog-new-session .btn-create'); const second = !!(await waitFor('!!window.__gate8.mkdir', 8000)); if (red) await evalJs('app._nsPress = window.__gate8.press; true');
      await evalJs('window.__gate8.first(); true'); await sleep(400); const mid = await at8(); await evalJs('window.__gate8.mkdir(); true'); await waitFor(SENT8, 6000); const end = await at8(); await evalJs('app._cwdField.ensure = window.__ensure8; true'); return { second, mid, end }; };
    const again8 = await twice8(false), again8r = await twice8(true);
    check('D8b the kept form opened again and Create pressed again while the first folder is still being made: «Nothing was started» is not said, and one conversation starts', again8.second && again8.mid.sent === '' && again8.mid.open && again8.mid.toast === '' && again8.end.sent === '(none)' && again8.end.toast === '', again8);
    check('D8b RED (the first press not told of the second): it says «Nothing was started» right before the conversation starts', again8r.second && /Nothing was started/.test(again8r.mid.toast) && again8r.end.sent === '(none)', again8r);
    // …the account picked signs out on the hub meanwhile: the press under way starts nothing and says so, the form open; it never goes to Default. RED the rule before
    const under9 = async (red) => { let off = false; const r = await made8(async () => { if (red) await evalJs(before8); off = await signs8(false); }, red ? SENT8 : SAID8, agy8); return { off, sent: r.sent, open: r.open, toast: r.toast, who: await evalJs('window.__acct8'), on: await signs8(true) }; };
    const goes9 = await under9(false), goes9r = await under9(true);
    check('D8b the account picked signs out while the folder is being made: that press starts nothing and says so, the form open', goes9.off && goes9.on && goes9.sent === '' && goes9.open && goes9.who === null && /Cannot create yet: Agy work — signed out/.test(goes9.toast), goes9);
    check('D8b RED (the rule before): the press under way starts on Default\'s login', goes9r.off && goes9r.on && goes9r.sent !== '' && goes9r.who === '', goes9r);
    // …turned to another machine (picked and the folder's answer in one go), and another dialog opened over the form
    const other8 = await made8(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); (() => { const h = document.getElementById('input-host'); h.appendChild(new Option('another machine', 'host-d8b')); h.value = 'host-d8b'; window.__gate8.mkdir(); })(); true`, SAID8); await evalJs(`(() => { const h = document.getElementById('input-host'); h.querySelector('option[value="host-d8b"]')?.remove(); h.value = ''; return true; })()`);
    const under8 = await made8(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); app._showDialog('dialog-fork'); true`, SAID8);
    const aside8 = await made8(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); app.hideDialogs({ keepNs: true }); true`, SAID8), anew8 = await made8('app._nsKept = null; app.showNewSessionDialog(); true');
    // Cancel while the path itself is still being judged: no folder is made for a form that is gone
    await form8(); await evalJs(`(() => { const f = app._cwdField, g = window.__gate8; g.was = [f.commit, f.ensure]; g.commit = null; g.made = 0; f.commit = async () => { const r = await g.was[0](); await new Promise((go) => { g.commit = go; }); return r; }; f.ensure = async () => { g.made++; return true; }; return true; })()`);
    await realClick('#dialog-new-session .btn-create'); const held8 = !!(await waitFor('!!window.__gate8.commit', 8000)); await evalJs('app.hideDialogs(); window.__gate8.commit(); true'); await sleep(400);
    const early8b = { held8, made: await evalJs('window.__gate8.made'), ...(await at8()) }; await evalJs(`(() => { const f = app._cwdField; [f.commit, f.ensure] = window.__gate8.was; return true; })()`);
    check('D8b a click beside the form (it is kept): the press ends and says so; «Start empty» ends it too, and the form begun anew stays', aside8.sent === '' && !aside8.open && /Nothing was started/.test(aside8.toast) && anew8.sent === '' && anew8.open, { aside8, anew8 });
    check('D8b Cancel before the path is judged: no folder is made, nothing starts', held8 && early8b.made === 0 && early8b.sent === '' && !early8b.open, early8b);
    check('D8b Cancel while the folder is still being made: that press starts nothing, and the form opened since stays open', gone8.sent === '' && gone8.open, gone8);
    check('D8b the machine changed meanwhile, or another dialog opened over the form: said, and nothing starts', other8.sent === '' && other8.open && /The agent or the machine was changed/.test(other8.toast) && under8.sent === '' && !under8.open && /Nothing was started/.test(under8.toast), { other8, under8 });
    check('D8b the harness changed meanwhile: said, and nothing starts; CONTROL left alone, the same press starts; a model picked meanwhile is the one that goes', turned8.sent === '' && turned8.open && /The agent or the machine was changed/.test(turned8.toast) && stays8.sent === '(none)' && late8.sent === 'sonnet', { turned8, stays8, late8 });
    // D9: a default saved by hand is no row of any list: the field stands on it at once — with no answer at all too — and Create sends it
    await evalJs(`(() => { app.hideDialogs(); app.settings.set('claude.defaultModel', 'my-own-model'); return true; })()`);
    await mode8('fail'); await evalJs(`(() => { window.__sent8.length = 0; app.showNewSessionDialog(); app.applyBackend('claude'); const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); return true; })()`);
    const seed9 = await evalJs(menu), sent9 = await press8(SENT8);
    await mode8(''); await evalJs(`(() => { app.showNewSessionDialog(); app.applyBackend('claude'); return true; })()`);
    const drawn9 = await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && document.getElementById('input-model').dataset.list === 'harness' && m.value === 'my-own-model' && m.ids[1] === 'my-own-model'; })()`, 8000);   // the answer's rows, not the seed's
    check('D9 a default model saved by hand: the field stands on it from the start and after the answer, and Create sends it where no answer came (the harness\'s own list stands)', seed9.value === 'my-own-model' && seed9.labels[1] === 'my-own-model — not in this list' && sent9.sent === 'my-own-model' && !!drawn9, { seed9: [seed9.value, seed9.ids.slice(0, 3)], sent9, drawn: await evalJs(menu) });
    await evalJs(`(() => { app.settings.reset('claude.defaultModel'); window.fetch = window.__gate8.real; delete app.createSession; app.hideDialogs(); app.showNewSessionDialog(); app.applyBackend('claude'); return true; })()`);
    await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription' && m.value === ''; })()`, 8000);
    await pickAcct('');
    await evalJs(`app.hideDialogs(); true`);
  }

  // ═══ E the running badge: THIS conversation's provider's list, per session (the chrome leg of §6 P0c) ═══════════
  console.log('E the mid-session model badge lists the conversation\'s own provider');
  {
    const createOn = async (reqId, accountId) => {
      const before = frames.filter((m) => m?.type === 'created').length;
      liveWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId, ...(accountId ? { accountId } : {}) }));
      for (let i = 0; i < 80; i++) { const made = frames.filter((m) => m?.type === 'created'); if (made.length > before) return made[made.length - 1].sessionId; await sleep(250); }
      return null;
    };
    const sA = await createOn('lane-badge-a', null), sB = await createOn('lane-badge-b', 'acct-lane-ds'), sC = await createOn('lane-badge-c', 'acct-lane-empty');
    check('E three conversations: the machine\'s login, the DeepSeek account, the Empty one', !!sA && !!sB && !!sC, { sA, sB, sC });
    const openBadge = async (sid, label) => {
      await evalJs(`document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(label)}, ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
      await waitFor(`!!document.querySelector('.window-active .chat-view .chat-status-model')`, 20000);
      await evalJs(`document.querySelector('.window-active .chat-view .chat-status-model').click(); true`);
      await waitFor(`(() => { const d = document.querySelector('.window-active .chat-status-dropdown'); return !!d && !/Loading/.test(d.textContent) && d.children.length > 1; })()`, 8000);
      return evalJs(`(() => { const d = document.querySelector('.window-active .chat-status-dropdown'); const h = d.querySelector('.chat-status-provider'); return { head: h ? h.textContent : '', provider: h ? h.dataset.provider : '', models: [...d.querySelectorAll('[data-model]')].map((x) => x.dataset.model), custom: !!d.querySelector('.chat-status-model-custom'), none: d.querySelector('.chat-status-models-none')?.textContent || null }; })()`);
    };
    const a = await openBadge(sA, 'lane badge A');
    check('E1 on the machine\'s login: the badge names Anthropic subscription and lists claude\'s models (+ Custom…)', a.provider === 'pv-anthropic-subscription' && gateOf(a.models.includes('opus')) && gateOf(a.models.includes('claude-fable-5')) && gateOf(a.custom) && a.none === null, a);
    const b = await openBadge(sB, 'lane badge B');
    check('E2 PER SESSION: the DeepSeek conversation\'s badge lists exactly ITS provider\'s rows, under "DeepSeek · Entered by you"', b.provider === 'pv-lane-ds' && JSON.stringify(b.models) === JSON.stringify(['deepseek-chat', 'deepseek-reasoner']) && gateOf(/^DeepSeek · Entered by you$/.test(b.head)) && verdictOf(b.custom), b);
    await shot('e2-badge-deepseek');
    // the pick RE-RESOLVED against the provider: an alias lands on its row; an id it does not serve is refused by name
    const setModels = () => stdinFrames().filter((m) => m.type === 'control_request' && m.request?.subtype === 'set_model').map((m) => m.request.model);
    const customPick = async (text) => {
      await realClick('.window-active .chat-status-model-custom');
      await waitFor(`!!document.activeElement && document.activeElement.tagName === 'INPUT' && !!document.activeElement.closest('.dialog-overlay, .dialog-form')`, 4000); // (lane dialog-yield r2: showInputDialog — Set model — is a FORM)
      await cdp('Input.insertText', { text });
      await key('Enter', 'Enter', 13);
    };
    await customPick('fast');
    const sentFast = await (async () => { for (let i = 0; i < 60; i++) { if (setModels().includes('deepseek-chat')) return true; await sleep(150); } return false; })();
    check('E3 Custom… "fast" (the provider\'s alias) ⇒ the CLI is told the ROW\'S id: set_model deepseek-chat', gateOf(sentFast) && !setModels().includes('fast'), setModels());
    await openBadge(sB, 'lane badge B');
    await customPick('gpt-9');
    await sleep(900);
    const t2 = await evalJs(`[...document.querySelectorAll('#global-toasts .global-toast')].map((x) => x.textContent).join(' | ')`);
    check('E4 Custom… "gpt-9" (not served by DeepSeek) ⇒ refused by name, NOTHING sent to the CLI', gateOf(/DeepSeek does not serve the model “gpt-9”/.test(t2)) && !setModels().includes('gpt-9'), { t2, sent: setModels() });
    const c = await openBadge(sC, 'lane badge C');
    check('E5 the Empty conversation\'s badge: ONE line that says so (no model row, never a silent empty list)', c.provider === 'pv-lane-empty' && c.models.length === 0 && c.none === 'No models configured for this provider — set up' && !c.custom, c);
    await shot('e5-badge-none');
    await realClick('.window-active .chat-status-models-none');
    check('E5 …and the line opens that account\'s models', verdictOf(await waitFor(`!!document.getElementById('account-models-dialog') && /Models — Empty provider/.test(document.getElementById('account-models-dialog').textContent)`, 6000)));
    await evalJs(`document.querySelector('#account-models-dialog .dialog-close')?.click(); true`);
    for (const s of [sA, sB, sC]) if (s) liveWs.send(JSON.stringify({ type: 'kill', sessionId: s }));
  }

  // ═══ F the rows follow the backend the dialog opens with (lane new-session-account-follows-backend) ═══════════════
  console.log('F the New Session rows follow the backend the dialog opens with');
  const AGY = 'agy-lane-follow', CODEX = 'codex-lane-follow', CLAUDE_ACCTS = ['acct-lane-ds', 'acct-lane-empty'];
  const acctRowJs = `(() => { const s = document.getElementById('input-account'), row = document.getElementById('row-account'); return { shown: row.style.display !== 'none', ids: [...s.options].map((o) => o.value), labels: [...s.options].map((o) => o.textContent), value: s.value }; })()`;
  const rows = async () => ({ backend: await evalJs(`document.getElementById('input-backend').value`), acct: await evalJs(acctRowJs), menu: await evalJs(menu), effortShown: await evalJs(`!document.getElementById('row-effort').classList.contains('hidden')`) });
  const claudeRow = (a) => a.shown && CLAUDE_ACCTS.every((v) => a.ids.includes(v)) && !a.ids.includes(AGY) && !a.ids.includes(CODEX) && a.labels[0] === 'Default (Subscription)' && a.labels[1] === 'Subscription (Pro/Max login)';
  const agyRow = (a) => a.shown && a.ids.includes(AGY) && !CLAUDE_ACCTS.some((v) => a.ids.includes(v)) && !a.ids.includes(CODEX) && a.labels[0] === 'Default (Google login)';
  const claudeMenu = (m) => m.provider === 'pv-anthropic-subscription' && m.ids.includes('opus') && m.selectShown;
  const pickBackend = (b) => evalJs(`(() => { const s = document.getElementById('input-backend'); s.value = ${JSON.stringify(b)}; s.dispatchEvent(new Event('change')); return s.value; })()`);
  // the Create door stubbed IN THE PAGE: the real Create click runs (the cwd check, every row read) and what it would send is recorded
  const stubCreate = () => evalJs(`(() => { window.__nsCreated = []; app.createSession = (o) => { window.__nsCreated.push(JSON.parse(JSON.stringify(o))); }; window.__nsOps = []; const op = window.__vsOp; window.__vsOp = (n, d) => { if (n === 'ns-backend') window.__nsOps.push({ ...d }); return op?.(n, d); }; return true; })()`);
  const createNow = async () => {
    const n = await evalJs('window.__nsCreated.length');
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; true`);
    await realClick('#dialog-new-session .btn-create');
    await waitFor(`window.__nsCreated.length > ${n} && !(${dialogVisible})`, 6000);
    return evalJs(`window.__nsCreated.length > ${n} ? window.__nsCreated.at(-1) : null`);
  };
  const openNs = async (args = {}) => { await evalJs(`app.hideDialogs(); app.showNewSessionDialog(${JSON.stringify(args)}); true`); await waitFor(dialogVisible, 5000); };
  // I6 (ci-355-red): the machine picked while the dialog's machine list is in flight. The runner's order, made deterministic —
  // CDP Fetch holds GET /api/hosts until AFTER the pick (and the press on the folder field), and the machine's own answers
  // (recent-cwds / dir-complete) until AFTER the list landed; the base's landing put the open's machine (This machine) back
  const heldPick = async (hid, words) => {
    const held = { list: [], verdict: [] }, order = [];
    const onPaused = (d) => {
      const m = JSON.parse(d); if (m.method !== 'Fetch.requestPaused') return;
      const u = new URL(m.params.request.url).pathname, id = m.params.requestId;
      if (u === '/api/hosts' && m.params.request.method === 'GET') { held.list.push(id); order.push('list'); }
      else if (/^\/api\/hosts\/[^/]+\/(recent-cwds|dir-complete)$/.test(u)) { held.verdict.push(id); order.push('verdict'); }
      else cdp('Fetch.continueRequest', { requestId: id }).catch(() => {});
    };
    const release = async (ids) => { for (const id of ids.splice(0)) await cdp('Fetch.continueRequest', { requestId: id }).catch(() => {}); };
    sock.on('message', onPaused);
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/hosts*', requestStage: 'Request' }] });
    try {
      await evalJs('app._nsHosts = null; true'); // the landing's own record (an earlier open left one)
      await openNs();
      const t0 = Date.now(); while (!held.list.length && Date.now() - t0 < 5000) await sleep(20);
      await evalJs(`(() => { const s = document.getElementById('input-host'); if (![...s.options].some((o) => o.value === ${JSON.stringify(hid)})) s.add(new Option('my-mac (me@mac.example.test)', ${JSON.stringify(hid)})); s.value = ${JSON.stringify(hid)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      await realClick('#input-cwd'); await sleep(300);
      const premise = { listHeld: held.list.length, landedBeforePick: await evalJs(`(app._nsHosts || []).some((h) => h.id === ${JSON.stringify(hid)})`) };
      await release(held.list);
      const landed = await waitFor(`(app._nsHosts || []).some((h) => h.id === ${JSON.stringify(hid)})`, 5000);
      await sleep(200); await release(held.verdict);
      await cdp('Fetch.disable'); await release(held.verdict);
      const said = await waitFor(`(document.querySelector('#input-cwd').closest('[data-state]')?.dataset.state === 'unreachable') && (document.querySelector('#input-cwd').closest('[data-state]').querySelector('.pf-under')?.textContent || '').includes(${JSON.stringify(words)})`, 6000);
      const foot = await evalJs(`document.getElementById('ns-foot-info').innerText`);
      const host = await evalJs(`document.getElementById('input-host').value`);
      return { premise: { ...premise, landed, order: [...new Set(order)] }, said, host: host === hid ? 'my-mac' : (host || 'This machine'), foot };
    } finally { sock.off('message', onPaused); await cdp('Fetch.disable').catch(() => {}); }
  };
  // the owner's sequence: a conversation on Antigravity, then the next dialog (F1 + F2); the inverse (F3)
  const ownerSequence = async (tag) => {
    const out = {};
    await openNs();
    await pickBackend('antigravity');
    await waitFor(`(${acctRowJs}).ids.includes(${JSON.stringify(AGY)})`, 5000);
    out.f1 = await rows();
    await pickAcct(AGY);
    out.made1 = await createNow();
    await openNs(); // the next dialog: nothing passed, so it opens on the designed default — Claude
    await waitFor(`(() => { const m = ${menu}; return m.provider === 'pv-anthropic-subscription'; })()`, 8000); await sleep(300);
    out.f2 = await rows();
    await evalJs(`document.getElementById('row-account').scrollIntoView({ block: 'center' }); true`);
    await shot('f2-' + tag.replace(/\W+/g, '-')); // the dialog the owner saw (base) / sees now (fix): Backend + Account in view
    out.made2 = await createNow();
    await openNs();
    await pickAcct('acct-lane-ds');
    await waitFor(`(${menu}).provider === 'pv-lane-ds'`, 8000);
    out.made3 = await createNow();
    await openNs({ backend: 'antigravity' }); // an open that names its backend (the `backend` parameter — test-worktree-userchan-ui opens so)
    await sleep(500);
    out.f3 = await rows();
    out.made4 = await createNow();
    console.log(`    [${tag}] ` + JSON.stringify({ f2acct: out.f2.acct.ids, f2value: out.f2.acct.value, made2: out.made2 && { backend: out.made2.backend, accountId: out.made2.accountId || null }, f3acct: out.f3.acct.ids, made4: out.made4 && { backend: out.made4.backend, accountId: out.made4.accountId || null } }));
    return out;
  };
  await stubCreate();
  {
    const o = await ownerSequence('fix');
    check('F1 a pick of Antigravity ⇒ the account row lists ONLY Antigravity\'s (Default (Google login), its signed-in account; no Claude or codex account)', o.f1.backend === 'antigravity' && verdictOf(agyRow(o.f1.acct)), o.f1.acct);
    check('F1 Create sends the Antigravity session on the Antigravity account', o.made1?.backend === 'antigravity' && o.made1?.accountId === AGY, o.made1);
    check('F2 THE FINDING: the next dialog opens on Claude AND its account row is Claude\'s (Default (Subscription), the two Claude keys; NO Antigravity account)', o.f2.backend === 'claude' && verdictOf(claudeRow(o.f2.acct)), o.f2.acct);
    check('F2 …the DEFAULT account selected (never the previous open\'s Antigravity pick)', o.f2.acct.value === '', o.f2.acct.value);
    check('F2 …and the model menu is Claude\'s (Anthropic subscription, opus among them), the effort row shown — the rows the owner saw right stay right', gateOf(claudeMenu(o.f2.menu)) && verdictOf(o.f2.effortShown), o.f2.menu);
    check('F2 Create sends a Claude session with NO account named (the default) — never the Antigravity account', o.made2?.backend === 'claude' && !o.made2?.accountId, o.made2);
    check('F3 the inverse: Claude on the DeepSeek key, then an open on Antigravity ⇒ Antigravity\'s row, the default selected', o.made3?.backend === 'claude' && o.made3?.accountId === 'acct-lane-ds' && o.f3.backend === 'antigravity' && gateOf(agyRow(o.f3.acct)) && o.f3.acct.value === '', { made3: o.made3, f3: o.f3.acct });
    check('F3 …and its Create names no Claude account', o.made4?.backend === 'antigravity' && !o.made4?.accountId, o.made4);
    await openNs();
    await evalJs(`app.applyBackend('codex', { why: 'lane-test' }); true`);
    await waitFor(`(${menu}).provider !== 'pv-anthropic-subscription' && (${acctRowJs}).labels[0] === 'Default (ChatGPT login)'`, 8000);
    const cx = await rows();
    check('F4 a PROGRAMMATIC applyBackend(\'codex\') refills every derived row: the select, codex\'s account row (Default (ChatGPT login); no Claude or Antigravity account), codex\'s model menu (no opus)', cx.backend === 'codex' && gateOf(cx.acct.shown) && cx.acct.labels[0] === 'Default (ChatGPT login)' && !cx.acct.ids.some((v) => v === AGY || CLAUDE_ACCTS.includes(v)) && !cx.menu.ids.includes('opus') && cx.menu.provider !== 'pv-anthropic-subscription', cx);
    await evalJs(`app.applyBackend('shell', { why: 'lane-test' }); true`);
    const sh = await evalJs(`({ acct: document.getElementById('row-account').style.display, model: document.getElementById('row-model').classList.contains('hidden'), perm: document.getElementById('row-permission').classList.contains('hidden'), profile: document.getElementById('row-browser-profile').style.display })`);
    check('F4 …applyBackend(\'shell\') hides them (no account, model or permission row; no browser profile)', sh.acct === 'none' && gateOf(sh.model) && gateOf(sh.perm) && sh.profile === 'none', sh);
    const ops = await evalJs('window.__nsOps');
    check('F5 every apply names its cause in the op ring (ns-backend: open / pick / the caller\'s word)', gateOf(['open', 'pick', 'lane-test'].every((w) => ops.some((x) => x.why === w))) && gateOf(ops.some((x) => x.backend === 'antigravity' && x.why === 'pick')) && verdictOf(ops.some((x) => x.backend === 'codex' && x.why === 'lane-test')), ops);
    await evalJs(`app.applyBackend('claude', { why: 'lane-test' }); app.hideDialogs(); true`);
  }

  // ═══ G … and the machine: the host list lands after the rows were filled ═════════════════════════════════════════
  console.log('G the New Session rows follow the machine the dialog opens on');
  await evalJs(`(() => { if (window.__nsHostsStub) return true; window.__nsHostsStub = true; const f = window.fetch; window.fetch = (u, o) => (String(u) === '/api/hosts' ? Promise.resolve(new Response(JSON.stringify({ hosts: [{ id: 'h-lane', name: 'lanebox', user: 'lane', host: 'lanebox.invalid', transport: 'ssh' }] }), { headers: { 'Content-Type': 'application/json' } })) : f(u, o)); return true; })()`);
  const subLabel = `(() => { const o = [...document.getElementById('input-account').options].find((x) => x.value === 'subscription'); return { host: document.getElementById('input-host').value, label: o ? o.textContent : null }; })()`;
  const machineSequence = async () => {
    await openNs({ hostId: 'h-lane' });
    await waitFor(`(${subLabel}).host === 'h-lane'`, 5000); await sleep(600);
    const g1 = await evalJs(subLabel);
    await openNs();
    await sleep(1500); // the list lands, any probe of the other machine answers
    const g2 = await evalJs(subLabel);
    await evalJs('app.hideDialogs(); true');
    return { g1, g2 };
  };
  {
    const { g1, g2 } = await machineSequence();
    check('G1 an open on a machine ⇒ once its list lands the account row speaks THAT machine ("CLI login @ lanebox (Pro/Max)")', g1.host === 'h-lane' && g1.label === 'CLI login @ lanebox (Pro/Max)', g1);
    check('G2 the next open on this machine ⇒ this machine\'s words ("Subscription (Pro/Max login)")', g2.host === '' && g2.label === 'Subscription (Pro/Max login)', g2);
  }
  check('no page error during the run', pageErrors.length === 0, pageErrors);

  // ═══ H THE NEW SESSION FORM IN TWO COLUMNS (lane new-session-form; the owner accepted POC v2.2) ═══════════════════
  console.log('H the New Session form in two columns: the fold, the chips, the groups, the tools, the profiles, the ticks');
  {
    const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); try { return await r.json(); } catch { return null; } };
    // the data the form reads: two Task Groups, a profile kept to one of them + one for everyone, a git folder, the fake channel accounts
    const gIR = (await api('POST', '/api/tasks', { title: 'Investor relations', folders: [path.join(fakeHome, 'work')] }))?.task?.id;
    const gPay = (await api('POST', '/api/tasks', { title: 'Payments', folders: [] }))?.task?.id;
    const pIR = (await api('POST', '/api/browser/profiles', { label: 'IR portal', use: { mode: 'only', who: [{ kind: 'task', id: gIR }] } }))?.profile?.id;
    const pAll = (await api('POST', '/api/browser/profiles', { label: 'Everyday' }))?.profile?.id;
    const REPO_DIR = path.join(fakeHome, 'repo'); fs.mkdirSync(REPO_DIR, { recursive: true }); execSync('git init -q', { cwd: REPO_DIR });
    check('H0 the fixtures: two Task Groups, a profile kept to one group + one for every conversation', !!gIR && !!gPay && !!pIR && !!pAll, { gIR, gPay, pIR, pAll });
    await waitFor(`!!app.sidebar._taskById(${JSON.stringify(gIR)}) && !!app.sidebar._taskById(${JSON.stringify(gPay)}) && (app._browserProfiles?.profiles || []).some((p) => p.id === ${JSON.stringify(pIR)})`, 10000);
    await stubCreate();
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    await openNs();
    await sleep(800);
    const where = (id) => evalJs(`(() => { const r = document.getElementById(${JSON.stringify(id)}); return r ? (r.closest('#ns-more-body') ? 'fold' : r.closest('#ns-card-where') ? 'where' : r.closest('#ns-card-backend') ? 'backend' : r.closest('#ns-right') ? 'right' : 'elsewhere') : null; })()`);
    // H1 both columns
    const cols = await evalJs(`(() => { const L = document.querySelector('#dialog-new-session .ns-left').getBoundingClientRect(), R = document.getElementById('ns-right').getBoundingClientRect(), d = document.getElementById('dialog-new-session').getBoundingClientRect(); return { L: [L.left, L.right, L.top], R: [R.left, R.right, R.top], dw: d.width, grid: getComputedStyle(document.querySelector('#dialog-new-session .ns-cols')).display, heads: [...document.querySelectorAll('#dialog-new-session .ns-col-h b')].map((b) => b.textContent), cards: [...document.querySelectorAll('#ns-right .ns-card-h')].map((h) => h.textContent.trim()) }; })()`);
    check('H1 two columns at 1280 px: LEFT «Where and how it runs» beside RIGHT «What it may use»', cols.grid === 'grid' && cols.R[0] >= cols.L[1] - 1 && Math.abs(cols.R[2] - cols.L[2]) < 40 && cols.heads[0] === 'Where and how it runs' && cols.heads[1] === 'What it may use', cols);
    check('H1 the right column: built-in (always on) · VibeSpace — v3: no separate «Accounts · as you» card, no MCP empty row', cols.cards.length === 2 && verdictOf(['Built in · always on', 'VibeSpace'].every((h, i) => (cols.cards[i] || '').startsWith(h))), cols.cards);
    const order = await evalJs(`[...document.querySelectorAll('#ns-card-where > label')].map((l) => l.id).filter((id) => id !== 'row-host')`);
    check('H1 会话名称 sits above 工作目录 (the name first)', order[0] === 'row-session-name' && order[1] === 'row-cwd', order);
    const builtins = await evalJs(`[...document.querySelectorAll('#ns-right [data-builtin]')].map((r) => r.dataset.builtin + ':' + r.classList.contains('locked') + ':' + !!r.querySelector('.ns-on'))`);
    check('H1 built-in rows are locked on: Artifacts · Feedback · Page publishing', builtins.join() === 'artifacts:true:true,feedback:true:true,pages:true:true', builtins);
    // H2 the kind switch (Agent | Terminal) — it replaces the Mode row; a plain shell has no Agent
    const kind = () => evalJs(`({ mode: document.getElementById('input-mode').value, backend: document.getElementById('input-backend').value, on: [...document.querySelectorAll('#ns-kind-seg button')].filter((b) => b.classList.contains('on')).map((b) => b.dataset.kind), agentDisabled: document.querySelector('#ns-kind-seg [data-kind="chat"]').disabled, rowMode: getComputedStyle(document.getElementById('row-mode')).display, kinds: [...document.querySelectorAll('#ns-kind-seg button')].map((b) => b.dataset.kind) })`);
    const k0 = await kind();
    check('H2 the header\'s kind switch: Agent | Terminal (no «Browser»: no New Session road to a browser-only session), Agent on, the Mode row gone', k0.mode === 'chat' && k0.on.join() === 'chat' && k0.kinds.join() === 'chat,terminal' && k0.rowMode === 'none', k0);
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); true`);   // a folder: the footer shows the run's chips, not the refusal
    await realClick('#ns-kind-seg [data-kind="terminal"]');
    const k1 = await kind();
    // (B-d833's fourth shape: the footer shows the run's chips only once the machine's verdict for the typed folder has landed — waited for
    // with its own bound, its words printed, never read in the input's own tick)
    const h2t0 = Date.now(), h2foot = () => evalJs(`document.querySelector('#ns-foot-info [data-chip="backend"]')?.textContent || ''`);
    const h2ok = await waitFor(`/Terminal · login shell/.test(document.querySelector('#ns-foot-info [data-chip="backend"]')?.textContent || '')`, 5000), h2ms = Date.now() - h2t0;
    check('H2 one real click on Terminal ⇒ a login shell (v3: Terminal = no harness — the backing select holds the shell), mode terminal, the footer says «Terminal · login shell»', k1.mode === 'terminal' && k1.on.join() === 'terminal' && k1.backend === 'shell' && !!h2ok, { ...k1, footer: await h2foot(), footInfo: await evalJs(`document.getElementById('ns-foot-info').innerText`), msToFooter: h2ms });
    await realClick('#ns-kind-seg [data-kind="chat"]');
    check('H2 …and Agent brings the harness back (Claude)', (await kind()).backend === 'claude', await kind());
    // H3 the 可用工具 row per backend
    const tools = () => evalJs(`(() => { const r = document.getElementById('row-tools'); return { shown: !r.classList.contains('hidden') && r.offsetParent !== null, kind: r.dataset.kind, chips: [...r.querySelectorAll('[data-tool]')].map((c) => c.dataset.tool), keep: [...r.querySelectorAll('[data-tool]')].filter((c) => c.querySelector('.ns-keep')).map((c) => c.dataset.tool), codex: [...r.querySelectorAll('[data-codex]')].map((b) => b.dataset.codex + '=' + b.dataset.v + (b.classList.contains('on') ? '*' : '')), flags: document.getElementById('ns-tool-flags')?.textContent || '' }; })()`);
    const t0 = await tools();
    check('H3 Claude: the 可用工具 row with the harness\'s own tool chips; Bash marked as kept', gateOf(t0.shown) && t0.kind === 'tools' && t0.chips.join() === 'Read,Edit,Write,Bash,Glob,Grep,WebFetch,WebSearch,NotebookEdit' && t0.keep.join() === 'Bash', t0);
    await realClick('#row-tools [data-tool="Read"]');
    await realClick('#row-tools [data-tool="WebFetch"]'); await realClick('#row-tools [data-tool="WebFetch"]');
    await realClick('#row-tools [data-tool="Bash"]'); await realClick('#row-tools [data-tool="Bash"]');
    const t1 = await tools();
    check('H3 real clicks: ✓ Read, ✗ WebFetch, and Bash goes ✓ → default (never ✗) — the line shows the command line', gateOf(/--allowedTools Read --disallowedTools WebFetch/.test(t1.flags)) && JSON.stringify(await evalJs('app._nsToolPick()')) === JSON.stringify({ allow: ['Read'], deny: ['WebFetch'] }), t1);
    await pickBackend('codex'); await sleep(300);
    const t2 = await tools();
    check('H3 Codex: sandbox + approval, the permission mode\'s default marked on', gateOf(t2.shown) && t2.kind === 'sandbox' && gateOf(t2.codex.includes('sandbox=workspace-write*')) && gateOf(t2.codex.includes('approval=on-request*')) && verdictOf(/--sandbox workspace-write/.test(t2.flags)), t2);
    await realClick('#ns-kind-seg [data-kind="terminal"]'); await sleep(300);
    const t3 = await tools(); const k3 = await kind();
    check('H3 Terminal (a login shell): no 可用工具 row, Terminal on (v3: the Agent door stays pressable — it brings the harness back)', !t3.shown && !k3.agentDisabled && k3.mode === 'terminal' && k3.on.join() === 'terminal', { t3, k3 });
    await realClick('#ns-kind-seg [data-kind="chat"]'); await sleep(300);
    check('H3 Agent after Codex → Terminal ⇒ Codex again (the harness picked is kept for the way back)', (await kind()).backend === 'codex', await kind());
    await pickBackend('claude'); await sleep(300);
    check('H3 back to Claude: the pick made on Claude is still the one shown', JSON.stringify(await evalJs('app._nsToolPick()')) === JSON.stringify({ allow: ['Read'], deny: ['WebFetch'] }));
    // H4 the fold, by the person's own data
    const fold0 = { host: await where('row-host'), account: await where('row-account'), args: await where('row-extra-args'), worktree: await where('row-worktree'), names: await evalJs(`document.getElementById('ns-more-names').textContent`), note: await evalJs(`document.querySelector('#row-account .ns-auto-note')?.textContent || ''`) };
    check('H4 no machine used lately ⇒ the machine row folds; the arguments and the worktree tick (no git folder) fold too', fold0.host === 'fold' && fold0.args === 'fold' && fold0.worktree === 'fold' && verdictOf(/Machine/.test(fold0.names)), fold0);
    check('H4 four accounts for Claude (four planted, one of them removed in D8; a provider that serves by itself is a row too) ⇒ the account row stands in its card and says why', fold0.account === 'backend' && verdictOf(/you have 4 accounts/.test(fold0.note)), fold0);
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(REPO_DIR)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); document.getElementById('input-cwd').dispatchEvent(new Event('blur')); true`);
    await waitFor(`!!document.getElementById('row-worktree').closest('#ns-card-backend')`, 6000);
    check('H4 a git folder ⇒ the worktree tick unfolds by itself ("this folder is a git repository")', await where('row-worktree') === 'backend' && verdictOf(/git repository/.test(await evalJs(`document.querySelector('#row-worktree .ns-auto-note')?.textContent || ''`))));
    check('H4 the name\'s placeholder is the folder\'s own name', await evalJs(`document.getElementById('input-session-name').placeholder`) === 'repo');
    await evalJs(`app.sidebar._allSessions.push({ sessionId: 'lane-h-remote', host: 'h-lane', startedAt: Date.now() - 2 * 86400000, mode: 'chat' }); app._nsRender(); true`);
    const hostUp = await where('row-host');
    await evalJs(`app.sidebar._allSessions = app.sidebar._allSessions.filter((s) => s.sessionId !== 'lane-h-remote'); app._nsRender(); true`);
    check('H4 a paired machine used two days ago ⇒ the machine row unfolds by itself; without it, it folds again', hostUp === 'where' && await where('row-host') === 'fold', hostUp);
    const chips = await evalJs(`[...document.querySelectorAll('#ns-foot-info [data-chip]')].map((c) => c.dataset.chip + (c.classList.contains('folded') ? '~' : ''))`);
    check('H4 the footer\'s chips carry every value — a folded row\'s chip dashed, never hidden', verdictOf(['backend', 'model', 'permission', 'tools', 'host~', 'account'].every((c) => chips.includes(c))), chips);
    await evalJs(`localStorage.setItem('vs.newSession.moreOpen', '0'); document.getElementById('ns-more-toggle').setAttribute('aria-expanded', 'false'); true`);
    await realClick('#ns-foot-info [data-chip="host"]');
    await sleep(300);
    check('H4 one real click on the folded «This machine» chip opens the fold and focuses the machine row', verdictOf(await evalJs(`document.getElementById('ns-more-toggle').getAttribute('aria-expanded') === 'true' && document.activeElement?.id === 'input-host'`)));
    await openNs(); await sleep(300);
    const closedAgain = await evalJs(`document.getElementById('ns-more-toggle').getAttribute('aria-expanded') === 'false'`);
    await realClick('#ns-more-toggle');
    await openNs(); await sleep(300);
    check('H4 the fold\'s open state is remembered on this device: a chip\'s peek is not, the toggle is (the next open: still open)', gateOf(closedAgain) && verdictOf(await evalJs(`document.getElementById('ns-more-toggle').getAttribute('aria-expanded') === 'true' && localStorage.getItem('vs.newSession.moreOpen') === '1'`)));
    await realClick('#ns-more-toggle');
    // H5 several Task Groups, in the order picked
    await realClick('#row-task-groups [data-tg-add]'); await sleep(200);
    await realClick(`.ns-tg-menu [data-tg="${gPay}"]`); await sleep(150);
    await realClick(`.ns-tg-menu [data-tg="${gIR}"]`); await sleep(300);
    await evalJs(`document.querySelectorAll('.ns-tg-menu, .ns-tg-scrim').forEach((m) => m.remove()); true`);
    const tg = await evalJs(`[...document.querySelectorAll('#row-task-groups .ns-tg-chip')].map((c) => c.querySelector('.ns-tg-name').textContent)`);
    check('H5 real clicks pick two Task Groups (v3: on the LEFT, under the name); the chips stand in the order picked', tg.join(' | ') === 'Payments | Investor relations', tg);
    const reach = await evalJs(`[...document.querySelectorAll('#ns-right [data-row="sessions"] .ns-pv-via')].map((x) => x.textContent)`);
    check('H5 the sessions row READS the left: one sentence naming both groups (v3)', reach.length === 1 && verdictOf(/^Joined “Payments”, “Investor relations” — can see and message/.test(reach[0])), reach);
    // H6 the profiles the picked groups admit (the server's mayAttach)
    const profs = () => evalJs(`({ opts: [...document.querySelectorAll('#input-browser-profile option')].map((o) => o.value), line: document.querySelector('#ns-right [data-row="bprof"] .ns-pv-via')?.textContent || '' })`);
    await waitFor(`[...document.querySelectorAll('#input-browser-profile option')].some((o) => o.value === ${JSON.stringify(pIR)})`, 6000);
    const pWith = await profs();
    await realClick(`#row-task-groups .ns-tg-chip[data-tg-chip="${gIR}"] [data-tg-x]`);
    await waitFor(`![...document.querySelectorAll('#input-browser-profile option')].some((o) => o.value === ${JSON.stringify(pIR)})`, 6000);
    const pWithout = await profs();
    check('H6 with «Investor relations» picked the profile kept to it is offered; without it, it is not — and the row says one more is not open to it', gateOf(pWith.opts.includes(pIR)) && gateOf(pWith.opts.includes(pAll)) && !pWithout.opts.includes(pIR) && gateOf(pWithout.opts.includes(pAll)) && verdictOf(/1 more are not open to it/.test(pWithout.line)), { pWith, pWithout });
    // H7 Create sends the groups in order + the tools pick; an empty name is the folder's own (every open starts on the harness's own tools: pick again)
    await realClick('#row-tools [data-tool="Read"]');
    await realClick('#row-tools [data-tool="WebFetch"]'); await realClick('#row-tools [data-tool="WebFetch"]');
    await evalJs(`document.getElementById('input-session-name').value = ''; document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; true`);
    const n0 = await evalJs('window.__nsCreated.length');
    await realClick('#dialog-new-session .btn-create');
    await waitFor(`window.__nsCreated.length > ${n0}`, 6000);
    const made = await evalJs(`window.__nsCreated.at(-1)`);
    check('H7 Create sends taskIds in the order picked (taskId = the first, for older servers) and the 可用工具 pick', JSON.stringify(made?.taskIds) === JSON.stringify([gPay]) && made?.taskId === gPay && JSON.stringify(made?.tools) === JSON.stringify({ allow: ['Read'], deny: ['WebFetch'] }), made && { taskIds: made.taskIds, taskId: made.taskId, tools: made.tools });
    check('H7 an empty name is the chosen folder\'s own name (the placeholder said so)', made?.name === path.basename(CWD), made?.name);
    // H8 the refusal in words BEFORE Create
    await openNs(); await sleep(300);
    const refuse = await evalJs(`document.getElementById('ns-foot-info').innerText`);
    const n1 = await evalJs('window.__nsCreated.length');
    await realClick('#dialog-new-session .btn-create'); await sleep(900);
    check('H8 an empty folder: the footer says «Cannot create yet: Choose a folder first», and Create sends nothing', gateOf(/Cannot create yet: Choose a folder first/.test(refuse)) && await evalJs('window.__nsCreated.length') === n1 && verdictOf(await evalJs(dialogVisible)), refuse);
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); true`);
    // (B-d833's fourth shape, the coordinator's r146: the footer refuses until the machine's verdict for the typed folder lands — what a person
    // sees in that window is printed, with the time from the input to the verdict, and the wait has its own bound)
    const h8t0 = Date.now(), h8during = await evalJs(`document.getElementById('ns-foot-info').innerText`);
    const h8gave = await waitFor(`!/Cannot create yet/.test(document.getElementById('ns-foot-info').innerText)`, 5000), h8ms = Date.now() - h8t0;
    const h8after = await evalJs(`document.getElementById('ns-foot-info').innerText`), h8line = await evalJs(`(document.querySelector('#dialog-new-session .pf-under') || {}).innerText || ''`);
    console.log(`  · H8 the typed folder's verdict landed in ${h8ms} ms; the footer meanwhile «${String(h8during).slice(0, 120)}», the field's line «${String(h8line).slice(0, 80)}»`);
    check('H8 a folder typed ⇒ the refusal gives way to the run\'s chips', !!h8gave, { during: h8during, after: h8after, line: h8line, msToVerdict: h8ms });
    // H8b a Create pressed INSIDE that window (the folder typed, its verdict not yet landed) is OWED and SERVED — never lost
    await escape(); await sleep(200); if (await evalJs(dialogVisible)) await escape();
    await openNs(); await sleep(300);
    const n8 = await evalJs('window.__nsCreated.length');
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); true`);
    const h8bDuring = await evalJs(`document.getElementById('ns-foot-info').innerText`);
    await realClick('#dialog-new-session .btn-create');
    const h8bServed = await waitFor(`window.__nsCreated.length > ${n8}`, 8000);
    const h8bMade = await evalJs(`window.__nsCreated.slice(${n8}).map((o) => o.cwd || o.path || null)`);
    check('H8b a Create pressed while the typed folder\'s verdict is still out is OWED and SERVED: one create, for that folder', !!h8bServed && h8bMade.length === 1 && String(h8bMade[0] || '').replace(/\/+$/, '') === String(CWD).replace(/\/+$/, ''), { footerWhenPressed: h8bDuring, made: h8bMade });
    // (H9 goes on in the state H8 left: a fresh dialog with the folder typed — restored)
    await openNs(); await sleep(300);
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); true`);
    await waitFor(`!/Cannot create yet/.test(document.getElementById('ns-foot-info').innerText)`, 5000);
    // H9 a ticked account becomes ONE access row once the conversation's id exists (a REAL create through the stub claude)
    await evalJs('delete app.createSession; true');
    await waitFor(`!!document.querySelector('#ns-right input[data-acc="fake-poll"]')`, 8000);
    const acc0 = await evalJs(`document.querySelector('#ns-right input[data-acc="fake-poll"]').checked`);
    await realClick('#ns-right input[data-acc="fake-poll"]'); await sleep(200);
    const tick = await evalJs(`({ ticks: app._nsChannelTicks().map((x) => x.id), inChan: !!document.querySelector('#ns-right [data-row="chan"] [data-acc-row="fake-poll"]'), words: document.querySelector('#ns-right [data-acc-row="fake-poll"] .ns-pv-via')?.textContent || '' })`);
    check('H9 the fake account is unticked by default; one real click ticks it (one tick per account, inside 频道 — v3) and says what create will write', !acc0 && tick.ticks.join() === 'fake-poll' && gateOf(tick.inChan) && verdictOf(/Written into the channel assignment at create/.test(tick.words)), tick);
    await realClick('#row-tools [data-tool="Read"]');
    await realClick('#row-tools [data-tool="WebFetch"]'); await realClick('#row-tools [data-tool="WebFetch"]');
    const winsBefore = await evalJs(`JSON.stringify([...app.sessions.keys()])`);
    const argvBefore = new Set(argvFiles().map((a) => a.f));
    await evalJs(`document.getElementById('input-session-name').value = 'lane H real'; true`);
    await realClick('#dialog-new-session .btn-create');
    let spawned = null;
    for (let i = 0; i < 80 && !spawned; i++) { spawned = argvFiles().find((a) => !argvBefore.has(a.f)) || null; if (!spawned) await sleep(250); }
    const SID = spawned ? '0e1a0000-0000-4000-8000-' + spawned.f.replace(/^argv-|\.json$/g, '').padStart(12, '0') : null;
    const ai = spawned ? spawned.argv.indexOf('--allowedTools') : -1;
    check('H9 the real spawn carries --allowedTools Read --disallowedTools WebFetch', ai >= 0 && spawned.argv[ai + 1] === 'Read' && spawned.argv[ai + 2] === '--disallowedTools' && spawned.argv[ai + 3] === 'WebFetch', spawned && spawned.argv.join(' '));
    let row = null;
    for (let i = 0; i < 60 && !row; i++) { const v = await api('GET', '/api/channels/adapters/fake-poll/view'); row = (v?.adapter?.accountGrain?.access || []).find((r) => r.principal?.kind === 'agent') || null; if (!row) await sleep(500); }
    check('H9 …and once the conversation\'s own id exists, the ticked account holds ONE access row {agent: that conversation, draft} — the Channels window\'s own store', !!row && row.principal.id === SID && row.authority === 'draft', { row, SID });
    // (the hub keeps the picked tools a moment after the account's row, row B-604a: they are waited for, then read)
    const CFG = `app.sidebar.getSessionConfig({ backend: 'claude', backendSessionId: ${JSON.stringify(SID)} })`; await waitFor(`!!(${CFG} || {}).tools`, 15000);
    const cfg = await evalJs(`JSON.stringify(${CFG})`);
    check('H9 the 可用工具 pick became the conversation\'s own config (a resume re-passes it)', gateOf(JSON.parse(cfg || '{}').tools) && JSON.stringify(JSON.parse(cfg).tools) === JSON.stringify({ allow: ['Read'], deny: ['WebFetch'] }), cfg);
    await evalJs(`(() => { const was = new Set(${winsBefore}); for (const [w, v] of app.sessions) if (!was.has(w) && v?.sessionId) { try { app.killSession(v.sessionId); } catch {} } return true; })()`);
    await stubCreate();
    // H10 the phone stacks LEFT then RIGHT; the kind switch is a full-width row
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await openNs(); await sleep(500);
    const phone = await evalJs(`(() => { const L = document.querySelector('#dialog-new-session .ns-left').getBoundingClientRect(), R = document.getElementById('ns-right').getBoundingClientRect(), H = document.querySelector('#dialog-new-session .ns-head').getBoundingClientRect(), K = document.getElementById('ns-kind-seg').getBoundingClientRect(); return { L: [Math.round(L.left), Math.round(L.width), Math.round(L.bottom)], R: [Math.round(R.left), Math.round(R.width), Math.round(R.top)], K: [Math.round(K.width), Math.round(H.width)], grid: getComputedStyle(document.querySelector('#dialog-new-session .ns-cols')).display }; })()`);
    check('H10 the phone: LEFT above RIGHT, one width; the kind switch spans the header', phone.grid !== 'grid' && phone.R[2] >= phone.L[2] - 1 && Math.abs(phone.L[0] - phone.R[0]) < 2 && Math.abs(phone.L[1] - phone.R[1]) < 2 && phone.K[0] >= phone.K[1] - 40, phone);
    await evalJs('app.hideDialogs(); true');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    check('H no page error during the form\'s legs', pageErrors.length === 0, pageErrors);
  }

  // ═══ J the folder follows the Task Group until the person edits; the 由名字 chips under the field, live ═════════════════
  // (lane new-session-group-folder-link — the owner, 2026-10-23: 「选了一个任务组会自动填充一个 path，但此时我删掉重新选择其他
  // 任务组，这个 path 不会改变。另外之前说的自动在下面按照任务名推荐 path 也没有，必须点开 path autocomplete 列表才行」)
  console.log('J the folder follows the Task Group until the person edits; the name\'s chips under the field (lane new-session-group-folder-link)');
  {
    const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); try { return await r.json(); } catch { return null; } };
    const STUDIO = path.join(fakeHome, 'workspace', 'studio'), OTHER = path.join(fakeHome, 'other-area');
    for (const d of [STUDIO, OTHER]) fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(STUDIO, 'notes.md'), '# lane fixture\n');
    const gWork = (await api('POST', '/api/tasks', { title: '工作', folders: [STUDIO] }))?.task?.id;
    const gOther = (await api('POST', '/api/tasks', { title: 'Other area', folders: [OTHER] }))?.task?.id;
    check('J0 the fixtures: two Task Groups, each with its own folder', !!gWork && !!gOther, { gWork, gOther });
    await waitFor(`!!app.sidebar._taskById(${JSON.stringify(gWork)}) && !!app.sidebar._taskById(${JSON.stringify(gOther)}) && app.sidebar._folderPaths(app.sidebar._taskById(${JSON.stringify(gOther)}))[0] === ${JSON.stringify(OTHER)}`, 10000);
    await stubCreate();
    const field = `document.getElementById('input-cwd')`;
    const facts = `(() => { const i = ${field}, w = i.closest('.path-field'); return { value: i.value, line: (w?.querySelector('.pf-under')?.innerText || '').trim(), state: w?.dataset.state || '' }; })()`;
    const pick = async (id) => { await realClick('#row-task-groups [data-tg-add]'); await sleep(200); const ok = await realClick(`.ns-tg-menu [data-tg="${id}"]`); await sleep(250); await evalJs(`document.querySelectorAll('.ns-tg-menu, .ns-tg-scrim').forEach((m) => m.remove()); true`); return ok; };
    const unpick = (id) => realClick(`#row-task-groups .ns-tg-chip[data-tg-chip="${id}"] [data-tg-x]`);   // lane new-session-layout-v3-build: the 任务组 row is on the LEFT
    const FROM = (n) => `(from Task Group «${n}»)`;
    await openNs(); await sleep(400);
    check('J1 opened from nowhere: the folder is empty', (await evalJs(facts)).value === '', await evalJs(facts));
    // J1 the owner's sequence: pick 工作 → its folder; × 工作; pick another → the folder changes with it
    await pick(gWork);
    const j1 = await waitFor(`(() => { const f = ${facts}; return f.value === ${JSON.stringify(STUDIO)} && f.line.includes(${JSON.stringify('= ~/workspace/studio' + FROM('工作'))}); })()`, 6000);
    check('J1 real clicks pick 工作 ⇒ the folder is its folder, and the line says where it came from «= ~/workspace/studio(from Task Group «工作»)»', verdictOf(j1), await evalJs(facts));
    await unpick(gWork);
    check('J1 × 工作 ⇒ the folder it gave goes with it (the field is empty again)', verdictOf(await waitFor(`(${facts}).value === ''`, 4000)), await evalJs(facts));
    await pick(gOther);
    check('J1 THE FINDING: then picking another group ⇒ the folder is THAT group\'s (was: 工作\'s stayed)', verdictOf(await waitFor(`(() => { const f = ${facts}; return f.value === ${JSON.stringify(OTHER)} && f.line.includes(${JSON.stringify(FROM('Other area'))}); })()`, 4000)), await evalJs(facts));
    // J2 two groups: the first picked gives the folder; removing it hands over to the next
    await pick(gWork);
    check('J2 two groups ⇒ the FIRST picked one\'s folder stays (Other area\'s)', gateOf(await waitFor(`(${facts}).value === ${JSON.stringify(OTHER)}`, 3000)) && (await evalJs(facts)).value === OTHER, await evalJs(facts));
    await unpick(gOther);
    check('J2 × the first ⇒ the next picked group\'s folder (工作\'s), said so', verdictOf(await waitFor(`(() => { const f = ${facts}; return f.value === ${JSON.stringify(STUDIO)} && f.line.includes(${JSON.stringify(FROM('工作'))}); })()`, 4000)), await evalJs(facts));
    // J3 the person types a folder ⇒ the groups never move it again
    await evalJs(`(() => { const i = ${field}; i.focus(); i.select(); return true; })()`);
    await cdp('Input.insertText', { text: CWD }); await sleep(300); await escape();
    await realClick('#input-session-name'); await sleep(700);
    const typed = await evalJs(facts);
    check('J3 a folder typed over it is the person\'s: the line no longer names a group', typed.value === CWD && !typed.line.includes('from Task Group'), typed);
    await pick(gOther); await unpick(gWork); await sleep(500);
    check('J3 then adding and removing groups never moves it', (await evalJs(facts)).value === CWD, await evalJs(facts));
    // J4 cleared and left empty ⇒ the groups fill it again (never under the caret)
    await evalJs(`(() => { const i = ${field}; i.focus(); i.select(); return true; })()`);
    await key('Backspace', 'Backspace', 8); await sleep(250);
    check('J4 cleared: nothing refills while the caret is in it', (await evalJs(facts)).value === '', await evalJs(facts));
    await escape(); await realClick('#input-session-name');
    check('J4 …leaving it empty ⇒ the picked group\'s folder again, said so', verdictOf(await waitFor(`(() => { const f = ${facts}; return f.value === ${JSON.stringify(OTHER)} && f.line.includes(${JSON.stringify(FROM('Other area'))}); })()`, 4000)), await evalJs(facts));
    // J5 the 由名字 chips: under the field, live with the name, 新建 for a folder not there; a press is a pick
    await unpick(gOther); await pick(gWork); await sleep(300);
    const nameChips = `[...document.querySelectorAll('#cwd-recent .cwd-name-chip')].map((c) => ({ path: c.dataset.path, isNew: c.dataset.new === '1', text: c.textContent }))`;
    const oneRow = await evalJs(`(() => { const r = document.querySelectorAll('#dialog-new-session .cwd-recent'); return { n: r.length, inField: !!document.getElementById('cwd-recent')?.closest('.path-field') }; })()`);
    check('J5 ONE chips row, inside the field (the path field\'s own — #cwd-recent adopted)', oneRow.n === 1 && verdictOf(oneRow.inField), oneRow);
    check('J5 the name empty ⇒ no 由名字 chip', (await evalJs(nameChips)).length === 0, await evalJs(nameChips));
    await realClick('#input-session-name');
    for (const ch of ['测', '试']) { await cdp('Input.insertText', { text: ch }); await sleep(120); }
    const c1 = await waitFor(`(() => { const c = ${nameChips}; return c.length === 2 && c[0].path === ${JSON.stringify(path.join(STUDIO, '测试'))} && c[1].path === ${JSON.stringify(path.join(fakeHome, '测试'))} && c.every((x) => x.isNew); })()`, 6000);
    check('J5 typing the name 测试 ⇒ under the field, without opening the list: «New ~/workspace/studio/测试», «New ~/测试»', gateOf(c1) && !(await evalJs(`!!document.querySelector('.pf-list:not([hidden]) .pf-item')`)), await evalJs(nameChips));
    await evalJs(`document.getElementById('row-cwd').scrollIntoView({ block: 'center' }); true`); await shot('j5-name-chips'); // the owner's screen: 工作 picked, its folder named on the line, the name's chips under the field
    await cdp('Input.insertText', { text: '2' });
    check('J5 one more keystroke ⇒ the chips follow it (…/测试2)', verdictOf(await waitFor(`(${nameChips})[0]?.path === ${JSON.stringify(path.join(STUDIO, '测试2'))}`, 4000)), await evalJs(nameChips));
    check('J5 the field itself still holds the group\'s folder (the name never moves the folder)', (await evalJs(facts)).value === STUDIO, await evalJs(facts));
    await realClick('#cwd-recent .cwd-name-chip');
    const picked = await waitFor(`(() => { const f = ${facts}; return f.value === '~/workspace/studio/测试2' && f.state === 'missing'; })()`, 5000);
    check('J5 a press on the chip fills the field with it — a pick (no group named on the line), ticked to be made at Create', gateOf(picked) && !(await evalJs(facts)).line.includes('from Task Group') && verdictOf(await evalJs(`!!document.querySelector('#dialog-new-session .pf-under input[data-act="tick"]')?.checked`)), await evalJs(facts));
    await pick(gOther); await sleep(400);
    check('J5 …so a group change leaves it alone', (await evalJs(facts)).value === '~/workspace/studio/测试2', await evalJs(facts));
    check('J5 nothing was made before Create', !fs.existsSync(path.join(STUDIO, '测试2')));
    const n0 = await evalJs('window.__nsCreated.length');
    await realClick('#dialog-new-session .btn-create');
    await waitFor(`window.__nsCreated.length > ${n0}`, 6000);
    const made = await evalJs('window.__nsCreated.at(-1)');
    check('J5 Create makes the folder and starts the session there, in both groups (the order picked)', made?.cwd === path.join(STUDIO, '测试2') && gateOf(fs.existsSync(path.join(STUDIO, '测试2'))) && JSON.stringify(made?.taskIds) === JSON.stringify([gWork, gOther]), made && { cwd: made.cwd, taskIds: made.taskIds });
    // J6 opened FROM a group (the sidebar's «New session in this task»): derived — it follows
    await openNs({ taskId: gWork, cwd: STUDIO }); await sleep(500);
    check('J6 opened from 工作 ⇒ its folder, named on the line', verdictOf(await waitFor(`(() => { const f = ${facts}; return f.value === ${JSON.stringify(STUDIO)} && f.line.includes(${JSON.stringify(FROM('工作'))}); })()`, 4000)), await evalJs(facts));
    await unpick(gWork); await pick(gOther);
    check('J6 × 工作, + Other area ⇒ Other area\'s folder', verdictOf(await waitFor(`(${facts}).value === ${JSON.stringify(OTHER)}`, 4000)), await evalJs(facts));
    // J7 opened on a folder (a folder's «+»): the person's place — a group pick never replaces it
    await openNs({ cwd: CWD }); await sleep(400);
    await pick(gWork); await sleep(400);
    check('J7 opened on a folder ⇒ picking a group keeps that folder (the place the person opened it on)', (await evalJs(facts)).value === CWD, await evalJs(facts));
    // J8 the phone: the same linkage, the chips under the field
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await openNs({ taskId: gWork, cwd: STUDIO }); await sleep(500);
    await evalJs(`(() => { const n = document.getElementById('input-session-name'); n.value = 'phone'; n.dispatchEvent(new Event('input')); return true; })()`);
    const ph = await waitFor(`(() => { const c = document.querySelector('#cwd-recent .cwd-name-chip'); if (!c) return false; const r = c.getBoundingClientRect(), f = document.getElementById('input-cwd').getBoundingClientRect(); return r.width > 0 && r.top >= f.bottom && r.right <= innerWidth + 1 && c.dataset.path === ${JSON.stringify(path.join(STUDIO, 'phone'))}; })()`, 5000);
    check('J8 the phone: the name\'s chip sits under the field, inside the screen', verdictOf(ph), await evalJs(nameChips));
    await evalJs(`document.getElementById('row-cwd').scrollIntoView({ block: 'center' }); true`); await shot('j8-phone-field');
    await unpick(gWork);
    check('J8 the phone: × 工作 ⇒ the folder it gave goes with it', verdictOf(await waitFor(`(${facts}).value === ''`, 4000)), await evalJs(facts));
    await shot('j8-phone');
    await evalJs('app.hideDialogs(); true');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    check('J no page error during the folder legs', pageErrors.length === 0, pageErrors);
  }

  // ═══ K THE v3 FORM (lane new-session-layout-v3-build — the owner nodded the POC, 2026-10-23 「都按你推荐吧 没啥问题了 手机版
  // 也顺便研究下优化」): the LEFT column's order with 任务组 under the name; ONE mode door (Agent | Terminal) — Terminal = a
  // login shell (the backend card not drawn, the fold keeps the machine, the right column 「会话」 + one sentence); the
  // harness's own terminal UI = the fold's tick (mode terminal); the right column READS the left; the removals; 频道's
  // ticks with a group grant's 除了; zh / ja; THE PHONE (390×844: a full-screen sheet, the footer one line, the accordion,
  // the picker as a bottom sheet, no input under 16 px, no tap target under 32 px — a census with planted RED controls)
  console.log('K the v3 form: the order, one mode door, the terminal-UI tick, the right column reads the left, the phone (lane new-session-layout-v3-build)');
  {
    const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); try { return await r.json(); } catch { return null; } };
    const WK = path.join(fakeHome, 'k-roadshow'); fs.mkdirSync(WK, { recursive: true });
    const gA = (await api('POST', '/api/tasks', { title: 'Roadshow', folders: [WK] }))?.task?.id;
    const gB = (await api('POST', '/api/tasks', { title: 'Contracts', folders: [] }))?.task?.id;
    const grant = await api('PUT', '/api/channels/adapters/fake-push/access', { base: await grainBase((q) => api('GET', q), '/api/channels/adapters/fake-push/access'), access: [{ principal: { kind: 'group', id: gA }, authority: 'draft' }], except: [{ kind: 'conversation', key: 'claude:0e1a0000-0000-4000-8000-00000000beef', name: 'Q3 board pack' }] });
    check('K0 the fixtures: two Task Groups, the fake-push account granted to «Roadshow» with one member left out (除了)', !!gA && !!gB && grant?.ok === true, { gA, gB, grant: grant && (grant.ok || grant.error) });
    await waitFor(`!!app.sidebar._taskById(${JSON.stringify(gA)}) && !!app.sidebar._taskById(${JSON.stringify(gB)})`, 10000);
    await stubCreate();
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    const pickL = async (id) => { await realClick('#row-task-groups [data-tg-add]'); await sleep(200); const ok = await realClick(`.ns-tg-menu [data-tg="${id}"]`); await sleep(250); await evalJs(`document.querySelectorAll('.ns-tg-menu, .ns-tg-scrim').forEach((m) => m.remove()); true`); return ok; };
    const left = `(() => { const ids = ['row-session-name', 'row-task-groups', 'row-cwd', 'row-backend', 'row-model', 'row-effort', 'row-permission', 'row-tools', 'ns-more']; return ids.map((id) => { const e = document.getElementById(id); const r = e && e.offsetParent !== null ? e.getBoundingClientRect() : null; return r ? [id, Math.round(r.top), Math.round(r.left)] : [id, null]; }); })()`;
    await openNs(); await sleep(600);
    // K1 the order (each row below the one before; effort beside model) and the switch in the header's top right
    const L = await evalJs(left);
    const tops = L.filter(([id]) => id !== 'row-effort').map((x) => x[1]);
    check('K1 the LEFT column at 1280: 会话名称 → 任务组 → 工作目录 → 后端 → 模型·强度 → 权限模式 → 可用工具 → 更多选项 (each below the one before)', verdictOf(tops.every((t, i) => t != null && (i === 0 || t > tops[i - 1]))), L);
    const eff = L.find((x) => x[0] === 'row-effort'), mod = L.find((x) => x[0] === 'row-model');
    check('K1 推理强度 sits beside 模型 (one row)', eff[1] === mod[1] && eff[2] > mod[2], { mod, eff });
    const sw = await evalJs(`(() => { const k = document.getElementById('ns-kind-seg').getBoundingClientRect(), h = document.querySelector('#dialog-new-session .ns-head').getBoundingClientRect(), x = document.querySelector('#dialog-new-session .dialog-close').getBoundingClientRect(), t = document.querySelector('#dialog-new-session .ns-head h3').getBoundingClientRect(); return { inHead: k.top >= h.top && k.bottom <= h.bottom, right: Math.round(x.left - k.right), titleLeft: k.left > t.right, words: [...document.querySelectorAll('#ns-kind-seg button')].map((b) => b.textContent.trim()), icons: document.querySelectorAll('#ns-kind-seg .ns-kind-ic svg').length }; })()`);
    check('K1 Agent | Terminal is in the header, at its right (just left of ×), with its icons', gateOf(sw.inHead) && gateOf(sw.titleLeft) && sw.right >= 0 && sw.right < 24 && sw.words.join() === 'Agent,Terminal' && sw.icons === 2, sw);
    check('K1 the title says «New Session» (not «New Agent Session»: Terminal is a session too)', await evalJs(`document.querySelector('#dialog-new-session .ns-head h3').textContent`) === 'New Session');
    // K2 the 任务组 row: none / one / two; the right column READS it
    const tgFacts = `(() => { const r = document.getElementById('row-task-groups'); const why = r.querySelector('.ns-tg-reason'); return { shown: r.offsetParent !== null, chips: [...r.querySelectorAll('.ns-tg-chip')].map((c) => c.querySelector('.ns-tg-name').textContent), why: why.textContent, dim: why.classList.contains('dim'), reach: document.querySelector('#ns-right [data-reach]')?.textContent || '', rightPicker: document.querySelectorAll('#ns-right [data-tg-add], #ns-right .ns-tg-chip, #ns-right [data-tg-x]').length }; })()`;
    const n0 = await evalJs(tgFacts);
    check('K2 none picked: the row says «No Task Group: listed only under «Sessions», with its own folder and context» in grey (no warning)', gateOf(n0.shown) && n0.chips.length === 0 && gateOf(n0.dim) && n0.why === 'No Task Group: listed only under «Sessions», with its own folder and context', n0);
    check('K2 …and the right column\'s 「会话」 reads it — no picker on the right', gateOf(/^No Task Group — it only reaches the sessions it starts itself/.test(n0.reach)) && gateOf(/Pick Task Groups on the left ↖/.test(n0.reach)) && n0.rightPicker === 0, n0);
    await shot('k2-none-1280');
    await pickL(gA);
    const n1 = await evalJs(tgFacts);
    check('K2 one picked: «It will be listed in this group and get its context; the folder below is suggested from its folders ↓»', n1.chips.join() === 'Roadshow' && !n1.dim && verdictOf(/^It will be listed in this group/.test(n1.why)), n1);
    check('K2 …the right column: «Joined “Roadshow” — can see and message the N session(s) in this group…» + «Change on the left ↖»', gateOf(/^Joined “Roadshow” — can see and message the \d+ session\(s\) in this group; groups it did not join only reach the sessions it starts itself/.test(n1.reach)) && verdictOf(/Change on the left ↖/.test(n1.reach)), n1.reach);
    check('K2 one group picked ⇒ the folder is its folder (the link lane\'s model, fed from the LEFT row)', verdictOf(await waitFor(`document.getElementById('input-cwd').value === ${JSON.stringify(WK)}`, 4000)), await evalJs(`document.getElementById('input-cwd').value`));
    await shot('k2-one-1280');
    await evalJs(`(() => { const c = [...document.querySelectorAll('#row-task-groups .ns-tg-chip')].find((x) => x.dataset.tgChip === ${JSON.stringify(gA)}); c.__kept = 'yes'; return true; })()`);
    await pickL(gB);
    const n2 = await evalJs(tgFacts);
    check('K2 two picked: chips in the order picked, «…these 2 groups…»; the right column names both', n2.chips.join() === 'Roadshow,Contracts' && gateOf(/^It will be listed in these 2 groups/.test(n2.why)) && verdictOf(/^Joined “Roadshow”, “Contracts” — can see and message the \d+ session\(s\) in these 2 groups/.test(n2.reach)), n2);
    await shot('k2-two-1280');
    await realClick(`#row-task-groups .ns-tg-chip[data-tg-chip="${gA}"] [data-tg-x]`); await sleep(250);
    await pickL(gA);
    const kept = await evalJs(`(() => { const c = [...document.querySelectorAll('#row-task-groups .ns-tg-chip')]; return { order: c.map((x) => x.dataset.tgChip), keptB: c[0]?.dataset.tgChip === ${JSON.stringify(gB)} }; })()`);
    check('K2 × «Roadshow», + «Roadshow» ⇒ Contracts, then Roadshow (in place)', gateOf(kept.keptB) && kept.order.join() === `${gB},${gA}`, kept);
    await realClick('#ns-right [data-goto-groups]'); await sleep(300);
    check('K2 «Change on the left ↖» takes the person to the 任务组 row (its «+» focused)', verdictOf(await evalJs(`!!document.activeElement?.matches('#row-task-groups [data-tg-add]')`)));
    // the chips are KEYED and patched in place: a group still picked keeps its node through other picks
    await openNs(); await sleep(400); await pickL(gA);
    await evalJs(`(() => { document.querySelector('#row-task-groups .ns-tg-chip').__kept = 'yes'; return true; })()`);
    await pickL(gB);
    check('K2 the chips are keyed and patched in place (a picked group\'s chip is the SAME node after another pick)', verdictOf(await evalJs(`document.querySelector('#row-task-groups .ns-tg-chip').__kept === 'yes'`)));
    // K3 one mode door: Terminal = a login shell
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); true`);
    await realClick('#ns-kind-seg [data-kind="terminal"]'); await sleep(400);
    const T = await evalJs(`(() => { const vis = (id) => { const e = document.getElementById(id); return !!e && e.offsetParent !== null; }; return { card: vis('ns-card-backend'), cardH: vis('ns-card-backend-h'), model: vis('row-model'), perm: vis('row-permission'), tools: vis('row-tools'), more: document.getElementById('ns-more-names').textContent, right: [...document.querySelectorAll('#ns-right .ns-pv-name')].map((e) => e.textContent), plain: document.querySelector('#ns-right .ns-plain')?.textContent || '', chip: document.getElementById('ns-be-chip').textContent, foot: [...document.querySelectorAll('#ns-foot-info [data-chip]')].map((c) => c.textContent), sub: document.getElementById('ns-left-sub').textContent, groups: vis('row-task-groups') }; })()`);
    check('K3 Terminal: the backend card is not drawn (no backend / model / permission / tools), 更多选项 keeps only the machine', !T.card && !T.cardH && !T.model && !T.perm && !T.tools && T.more === 'Machine', T);
    check('K3 Terminal: the right column keeps 「会话」 + one sentence (no channels / browser / vault)', T.right.join() === 'Sessions' && verdictOf(/^A Terminal has no agent/.test(T.plain)), T);
    check('K3 Terminal: no backend chip in the header; the footer says «Terminal · login shell»; the 任务组 row stays', T.chip === '' && T.foot[0] === 'Terminal · login shell' && gateOf(T.groups) && T.sub === 'Prefilled from last time · a login shell, no harness', T);
    await shot('k3-terminal-1280');
    await evalJs(`window.__nsShell = []; app.__realShell = app.__realShell || app.openShellTerminal; app.openShellTerminal = (cwd, o) => { window.__nsShell.push({ cwd, hostId: o && o.hostId }); }; true`);
    const c0 = await evalJs('window.__nsCreated.length');
    await realClick('#dialog-new-session .btn-create');
    await waitFor(`window.__nsShell.length > 0`, 6000);
    check('K3 Create in Terminal ⇒ a login shell in that folder (openShellTerminal), no agent created', JSON.stringify(await evalJs('window.__nsShell')) === JSON.stringify([{ cwd: CWD }]) && await evalJs('window.__nsCreated.length') === c0, await evalJs('window.__nsShell'));
    await evalJs(`app.openShellTerminal = app.__realShell; true`);
    // K4 the harness's own terminal UI = the fold's tick (the owner's ①: default folded)
    await openNs(); await sleep(400);
    const tui0 = await evalJs(`({ fold: !!document.getElementById('row-tui').closest('#ns-more-body'), on: document.getElementById('input-tui').checked, names: document.getElementById('ns-more-names').textContent })`);
    check('K4 «Run in the harness’s own terminal UI» is folded by default, unticked, and named on the fold', gateOf(tui0.fold) && !tui0.on && verdictOf(/Terminal UI/.test(tui0.names)), tui0);
    await realClick('#ns-more-toggle'); await sleep(200);
    await realClick('#row-tui'); await sleep(300);
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-cwd').dispatchEvent(new Event('input')); true`);   // a folder: the footer shows the run's chips
    await realClick('#input-session-name'); await waitFor(`!!document.querySelector('#ns-foot-info [data-chip]')`, 6000);   // the field's list closed, its verdict in
    const tui1 = await evalJs(`({ on: document.getElementById('input-tui').checked, mode: document.getElementById('input-mode').value, chip: !!document.querySelector('#ns-foot-info [data-chip="tui"]'), kind: [...document.querySelectorAll('#ns-kind-seg button.on')].map((b) => b.dataset.kind).join() })`);
    check('K4 one real click ticks it ⇒ mode terminal (the backing value), a «Harness terminal UI» chip, and the header still says Agent', gateOf(tui1.on) && tui1.mode === 'terminal' && gateOf(tui1.chip) && tui1.kind === 'chat', tui1);
    await shot('k4-tui-1280');
    const c1 = await evalJs('window.__nsCreated.length');
    await realClick('#dialog-new-session .btn-create'); await waitFor(`window.__nsCreated.length > ${c1}`, 6000);
    const madeT = await evalJs('window.__nsCreated.at(-1)');
    check('K4 Create sends mode «terminal» with the harness (ws-create\'s pty-wrapper road — the server contract unchanged)', madeT?.mode === 'terminal' && madeT?.backend === 'claude', madeT && { mode: madeT.mode, backend: madeT.backend });
    await evalJs(`app.settings.set('session.defaultMode', 'terminal'); true`);
    await openNs(); await sleep(400);
    const tui2 = await evalJs(`({ on: document.getElementById('input-tui').checked, up: !!document.getElementById('row-tui').closest('#ns-card-backend'), note: document.querySelector('#row-tui .ns-auto-note')?.textContent || '' })`);
    check('K4 the person\'s default (Settings: sessions start in the terminal) ⇒ ticked AND standing in the card, saying why', gateOf(tui2.on) && gateOf(tui2.up) && verdictOf(/start in the terminal by default/.test(tui2.note)), tui2);
    await evalJs(`app.settings.set('session.defaultMode', 'chat'); true`);
    await openNs(); await sleep(300);
    check('K4 the default back to chat ⇒ unticked and folded again', verdictOf(await evalJs(`!document.getElementById('input-tui').checked && !!document.getElementById('row-tui').closest('#ns-more-body')`)));
    // K5 the removals
    const gone = await evalJs(`({ tickAll: document.querySelectorAll('#dialog-new-session [data-tick-all], #dialog-new-session .ns-tick-seg').length, mcp: /MCP/.test(document.getElementById('ns-right').innerText), outside: document.querySelectorAll('#ns-right [data-fact="group"]').length + (/Outside · notifications/.test(document.getElementById('ns-right').innerText) ? 1 : 0), accCard: document.querySelectorAll('#ns-right [data-card="accounts"]').length + (/Accounts · as you/.test(document.getElementById('ns-right').innerText) ? 1 : 0), shellChip: [...document.querySelectorAll('#ns-be-seg button, #ns-be-phone option')].filter((b) => b.dataset?.backend === 'shell' || b.value === 'shell' || /plain shell/i.test(b.textContent)).length })`);
    check('K5 gone: 无 | 已选 | 全部, the MCP empty row, 「对外 · 通知」, the separate 「账号 · 以你的身份」 card, the «Terminal (plain shell)» backend chip', gone.tickAll === 0 && !gone.mcp && gone.outside === 0 && gone.accCard === 0 && gone.shellChip === 0, gone);
    // K6 频道: one tick per account; a group grant ticked + locked with its 除了
    await pickL(gA);
    await waitFor(`!!document.querySelector('#ns-right [data-row="chan"] [data-acc-row="fake-push"] .ns-exc')`, 8000);
    const notLive = await evalJs(`document.querySelector('#ns-right [data-acc-row="fake-push"] .ns-exc')?.textContent || ''`);
    check('K6 a 除了 member that is not live is said so («Except: a conversation not live now» — the access store keeps no names)', notLive === 'Except: a conversation not live now', notLive);
    await evalJs(`(() => { app.sidebar._allSessions.push({ sessionId: 'k-q3', backendSessionId: '0e1a0000-0000-4000-8000-00000000beef', backend: 'claude', name: 'Q3 board pack', cwd: '/tmp/q3' }); app._nsPaintRight(); return true; })()`);
    const ch = await evalJs(`(() => { const r = document.querySelector('#ns-right [data-acc-row="fake-push"]'); const x = r.querySelector('input'); return { inChan: !!r.closest('[data-row="chan"]'), checked: x.checked, disabled: x.disabled, via: r.querySelector('.ns-pv-via').textContent, door: r.querySelector('[data-door="chan"]')?.textContent || '' }; })()`);
    check('K6 a group-granted account: ticked + locked inside 频道, says «Through Task Group “Roadshow” · draft only» and its 除了 «Except: Q3 board pack»', gateOf(ch.inChan) && gateOf(ch.checked) && gateOf(ch.disabled) && gateOf(/^Through Task Group “Roadshow” · draft only/.test(ch.via)) && gateOf(/Except: Q3 board pack/.test(ch.via)) && verdictOf(/^Except… ›/.test(ch.door)), ch);
    await shot('k6-chan-1280');
    await evalJs(`(() => { app.sidebar._allSessions = app.sidebar._allSessions.filter((s) => s.sessionId !== 'k-q3'); return true; })()`);
    // K7 zh / ja
    for (const [lang, words] of [['zh', { title: zhSays('New Session'), term: '终端', tg: '任务组', none: zhSays('No Task Group: listed only under «Sessions», with its own folder and context'), tui: '终端界面', nameHint: zhSays('also the name the folder suggestions are built from') }], ['ja', { title: '新規セッション', term: 'ターミナル', tg: 'タスクグループ', none: 'タスクグループに入れない：「セッション」にだけ並び、自分のフォルダと文脈を使います', tui: 'ターミナル画面', nameHint: 'フォルダの「名前から」提案にも使う名前' }]]) {
      await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
      await cdp('Page.reload'); await waitApp(); await sleep(800); await stubCreate();
      await openNs(); await sleep(600);
      const w = await evalJs(`({ title: document.querySelector('#dialog-new-session .ns-head h3').textContent, term: document.querySelector('#ns-kind-seg [data-kind="terminal"]').textContent.trim(), tg: document.querySelector('#row-task-groups .ns-tg-lab')?.textContent, none: document.querySelector('#row-task-groups .ns-tg-reason')?.textContent, more: document.getElementById('ns-more-names').textContent, nameHint: document.querySelector('#row-session-name .ns-lab-hint')?.textContent })`);
      check(`K7 ${lang}: the header, the switch, the 任务组 row and its sentence, the fold\'s 终端界面, the name\'s hint in ${lang}`, w.title === words.title && w.term === words.term && w.tg === words.tg && w.none === words.none && gateOf(w.more.includes(words.tui)) && w.nameHint === words.nameHint, w);
      await shot(`k7-${lang}-1280`);
    }
    await evalJs(`localStorage.setItem('vibespace.lang', 'en'); true`);
    // K8 THE PHONE at 390×844 (the page loaded AT phone width: app.isMobile is read once, at boot — as on a real phone)
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp('Page.reload'); await waitApp(); await sleep(800); await stubCreate();
    await openNs(); await sleep(600);
    await evalJs(`(() => { const n = document.getElementById('input-session-name'); n.value = 'roadshow-q3'; n.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await pickL(gA); await pickL(gB); await sleep(400);
    await shot('k8-phone-top-390');
    const geo = () => evalJs(`(() => { const d = document.getElementById('dialog-new-session').getBoundingClientRect(), h = document.querySelector('#dialog-new-session .ns-head').getBoundingClientRect(), f = document.querySelector('#dialog-new-session .ns-foot').getBoundingClientRect(), b = document.querySelector('#dialog-new-session .ns-body'); return { d: [Math.round(d.left), Math.round(d.top), Math.round(d.width), Math.round(d.height)], headTop: Math.round(h.top), footBottom: Math.round(f.bottom), footH: Math.round(f.height), scrolls: b.scrollHeight > b.clientHeight + 50, chipTops: [...new Set([...document.querySelectorAll('#ns-foot-info .ns-chip')].map((c) => Math.round(c.getBoundingClientRect().top)))], nChips: document.querySelectorAll('#ns-foot-info .ns-chip').length, vw: innerWidth, vh: innerHeight, info: (() => { const i = document.getElementById('ns-foot-info'), r = i.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), sideways: i.scrollWidth > i.clientWidth + 1 }; })(), btnTops: ['.btn-cancel', '.btn-create'].map((s) => Math.round(document.querySelector('#dialog-new-session .ns-foot ' + s).getBoundingClientRect().top)), chipsOut: [...document.querySelectorAll('#ns-foot-info .ns-chip')].filter((c) => { const r = c.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5 || c.scrollWidth > c.clientWidth + 1; }).length }; })()`);
    const g0 = await geo();
    check('K8 phone: a FULL-SCREEN sheet (0, 0, 390 × 844), its middle scrolls', g0.d.join() === `0,0,${g0.vw},${g0.vh}` && verdictOf(g0.scrolls), g0);
    await evalJs(`(() => { const b = document.querySelector('#dialog-new-session .ns-body'); b.scrollTop = b.scrollHeight; return true; })()`); await sleep(200);
    const g1 = await geo();
    check('K8 phone: scrolled to the end, the header is still at the top and the footer at the bottom (fixed)', g1.headTop === 0 && g1.footBottom === g1.vh, g1);
    // lane phone-refusal-wrap (P1-5): the footer was ONE line whose chips scrolled sideways behind a hidden bar — at 382 / 385 px the
    // refusal read «✕ Cannot create yet: Ch». Now the chips / the refusal take the footer's own full-width row above Cancel / Create and WRAP
    check('K8 phone: the footer\'s chips take their OWN full-width row above Cancel / Create and wrap — nothing scrolls sideways, every chip whole on the screen (P1-5)', g1.nChips >= 4 && g1.info.w >= g1.vw - 24 && gateOf(g1.btnTops.every((t) => t >= g1.info.bottom)) && !g1.info.sideways && g1.chipsOut === 0, g1);
    await evalJs(`document.querySelector('#dialog-new-session .ns-body').scrollTop = 0; true`);
    // the right column as an accordion with a summary per resource
    const acc = () => evalJs(`[...document.querySelectorAll('#ns-right .ns-res')].map((r) => ({ k: r.querySelector('[data-res-tog]').dataset.resTog, open: r.classList.contains('open'), sum: r.querySelector('.ns-res-t small').textContent, badge: r.querySelector('.ns-badge, .ns-on')?.textContent || '', body: r.querySelector('.ns-res-body').offsetParent !== null }))`);
    const a0 = await acc();
    const A = Object.fromEntries(a0.map((x) => [x.k, x]));
    check('K8 phone: the right column is an ACCORDION — built-in · sessions · channels · browser · vault · keys, each one line, all closed', gateOf(['builtin', 'sessions', 'chan', 'vault', 'keys'].every((k) => A[k] && !A[k].open && !A[k].body)) && a0[0].k === 'builtin' && a0[1].k === 'sessions', a0);
    check('K8 phone: the lines summarize — «Joined “Roadshow”, “Contracts” · N session(s)», «1 account(s) through Task Groups · N more to tick» with its yellow mark', gateOf(/^Joined “Roadshow”, “Contracts” · \d+ session\(s\)$/.test(A.sessions.sum)) && gateOf(/^1 account\(s\) through Task Groups · \d+ more to tick$/.test(A.chan.sum)) && verdictOf(/^\d+ to tick$/.test(A.chan.badge)), { s: A.sessions, c: A.chan });
    await realClick('#ns-right [data-res-tog="chan"]'); await sleep(300);
    const a1 = Object.fromEntries((await acc()).map((x) => [x.k, x]));
    check('K8 phone: one tap opens 频道 — its account rows (the granted one with its 除了) and its door', gateOf(a1.chan.open) && gateOf(a1.chan.body) && verdictOf(await evalJs(`!!document.querySelector('#ns-right .ns-res.open [data-acc-row="fake-push"] .ns-exc') && !!document.querySelector('#ns-right .ns-res.open [data-door="chan"]')`)), a1.chan);
    await shot('k8-phone-chan-390');
    // the picker as a bottom sheet
    await evalJs(`document.querySelector('#dialog-new-session .ns-body').scrollTop = 0; true`);
    await realClick('#row-task-groups [data-tg-add]'); await sleep(400);
    const sh = await evalJs(`(() => { const m = document.querySelector('.ns-tg-menu'); if (!m) return null; const r = m.getBoundingClientRect(); const items = [...m.querySelectorAll('[data-tg]')]; return { sheet: m.classList.contains('ns-tg-sheet'), l: Math.round(r.left), w: Math.round(r.width), bottom: Math.round(r.bottom), minH: Math.min(...items.map((i) => Math.round(i.getBoundingClientRect().height))), ticks: items.filter((i) => i.querySelector('.ns-tg-tick')?.textContent === '✓').map((i) => i.dataset.tg), scrim: !!document.querySelector('.ns-tg-scrim'), done: !!m.querySelector('[data-tg-done]') }; })()`);
    check('K8 phone: the 任务组 picker is a BOTTOM SHEET — full width, at the bottom, 50 px rows, ✓ on the picked, 完成', gateOf(sh) && gateOf(sh.sheet) && sh.l === 0 && sh.w === 390 && sh.bottom === 844 && sh.minH >= 50 && gateOf(sh.ticks.includes(gA)) && gateOf(sh.ticks.includes(gB)) && gateOf(sh.scrim) && verdictOf(sh.done), sh);
    await shot('k8-phone-picker-390');
    await realClick('.ns-tg-menu [data-tg-done]'); await sleep(250);
    check('K8 phone: 完成 closes the sheet (and its scrim)', verdictOf(await evalJs(`!document.querySelector('.ns-tg-menu') && !document.querySelector('.ns-tg-scrim')`)));
    // the census: every input ≥ 16 px (iOS never zooms), every tap target ≥ 32 px (a group chip's × 30 px) — the fold and
    // every accordion row open, so nothing hides from it
    await evalJs(`(() => { document.getElementById('ns-more-toggle').setAttribute('aria-expanded', 'true'); for (const k of ['builtin', 'sessions', 'chan', 'browser', 'vault', 'keys']) app._ns.open[k] = true; app._nsPaintRight(); return true; })()`); await sleep(300);
    const CENSUS = `(() => { const dlg = document.getElementById('dialog-new-session'); const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
      const name = (e) => (e.id || e.dataset.chip || e.dataset.tool || e.dataset.tg || e.dataset.resTog || e.className || e.tagName) + ':' + (e.innerText || e.value || '').slice(0, 24);
      const inputs = [...dlg.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), select')].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16 || e.getBoundingClientRect().height < 41.5).map(name);
      const taps = [...dlg.querySelectorAll('button, select, input:not([type="checkbox"]):not([type="radio"]), label.dialog-check-row, label.ns-acc, .pf-tickrow, [role="option"]')].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return e.matches('[data-tg-x]') ? (r.height < 30 || r.width < 30) : r.height < 31.5; }).map((e) => name(e) + '@' + Math.round(e.getBoundingClientRect().height));
      const n = dlg.querySelectorAll('button, select, input, [role="option"]').length; return { inputs, taps, n }; })()`;
    const cen = await evalJs(CENSUS);
    check(`K8 phone census: no input or select under 16 px / 42 px (${cen.n} controls)`, cen.inputs.length === 0, cen.inputs);
    check('K8 phone census: no tap target under 32 px (a group chip\'s × ≥ 30 px)', cen.taps.length === 0, cen.taps);
    await shot('k8-phone-open-390');
    // RED CONTROLS: the census must be able to say no — a planted 18 px button and a planted 12 px input are caught
    await evalJs(`(() => { const b = document.createElement('button'); b.id = 'k8-plant-btn'; b.textContent = 'x'; b.style.cssText = 'height:18px;min-height:0;padding:0;font-size:10px'; const i = document.createElement('input'); i.id = 'k8-plant-in'; i.type = 'text'; i.setAttribute('style', 'font-size:12px !important;min-height:0 !important;height:24px'); document.querySelector('#dialog-new-session .ns-body').prepend(b, i); return true; })()`);
    const red = await evalJs(CENSUS);
    check('K8 RED CONTROL: a planted 18 px button and a planted 12 px input are caught by the census', gateOf(red.taps.some((x) => x.startsWith('k8-plant-btn'))) && verdictOf(red.inputs.some((x) => x.startsWith('k8-plant-in'))), red);
    await evalJs(`document.getElementById('k8-plant-btn')?.remove(); document.getElementById('k8-plant-in')?.remove(); true`);
    // the recommendation list sits IN THE FLOW under the field (L1's phone rule), the backend is a native select
    await realClick('#input-cwd'); await cdp('Input.insertText', { text: 'k-r' }); await sleep(900);
    const fl = await evalJs(`(() => { const l = document.querySelector('#row-cwd .pf-list'); const f = document.getElementById('input-cwd').getBoundingClientRect(); if (!l || l.hidden) return { list: false }; const r = l.getBoundingClientRect(); return { list: true, float: l.classList.contains('pf-float'), pos: getComputedStyle(l).position, below: r.top >= f.bottom - 1, inField: !!l.closest('#row-cwd') }; })()`);
    check('K8 phone: the folder suggestions sit IN THE FLOW under the field (not floating)', gateOf(fl.list) && !fl.float && fl.pos !== 'fixed' && gateOf(fl.below) && verdictOf(fl.inField), fl);
    await escape();
    const be = await evalJs(`({ seg: document.getElementById('ns-be-seg').offsetParent !== null, sel: document.getElementById('ns-be-phone').offsetParent !== null, opts: [...document.querySelectorAll('#ns-be-phone option')].map((o) => o.value), pair: (() => { const m = document.getElementById('row-model').getBoundingClientRect(), e = document.getElementById('row-effort').getBoundingClientRect(); return e.top > m.top; })() })`);
    check('K8 phone: the backend is a native select of harnesses (no shell), model / effort / permission one per row', !be.seg && gateOf(be.sel) && !be.opts.includes('shell') && gateOf(be.opts.includes('claude')) && verdictOf(be.pair), be);
    await evalJs(`(() => { const s = document.getElementById('ns-be-phone'); s.value = 'codex'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(300);
    check('K8 phone: picking Codex in the native select is the backend (the ONE road)', verdictOf(await evalJs(`document.getElementById('input-backend').value === 'codex'`)));
    await evalJs(`(() => { const s = document.getElementById('ns-be-phone'); s.value = 'claude'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(200);
    // the phone in Terminal: the same rules, the accordion keeps 「会话」 + the sentence
    await realClick('#ns-kind-seg [data-kind="terminal"]'); await sleep(400);
    check('K8 phone Terminal: the backend card is not drawn; the right column keeps 「会话」 + one sentence', verdictOf(await evalJs(`document.getElementById('ns-card-backend').offsetParent === null && [...document.querySelectorAll('#ns-right .ns-res')].map((r) => r.querySelector('[data-res-tog]').dataset.resTog).join() === 'sessions' && /^A Terminal has no agent/.test(document.querySelector('#ns-right .ns-plain')?.textContent || '')`)));
    await shot('k8-phone-terminal-390');
    await realClick('#ns-kind-seg [data-kind="chat"]'); await sleep(200);
    await evalJs('app.hideDialogs(); true');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.reload'); await waitApp(); await sleep(800);
    check('K no page error during the v3 legs', pageErrors.length === 0, pageErrors);
  }

  // ═══ ⓚ A ROAD NEVER COSTS A PERSON WHAT THEY ENTERED (主开发 r5746, the owner's incident 2026-11-28) ════════════════════
  // The owner pressed «Automation keys ›» in a half-filled form: the dialog closed and every entry was gone. Now every road but the
  // form's own Create / Cancel / ✕ / Escape KEEPS the form: reopened the way a person does (New Session), every field reads as
  // entered, with the kept line and «Start empty»; Cancel, Escape and Create keep nothing. RED: the release's door put back.
  console.log('ⓚ a door of the right column keeps what was entered (r5746)');
  {
    const SNAP = `(() => { const v = (id) => { const e = document.getElementById(id); return e ? (e.type === 'checkbox' ? e.checked : e.value) : null; };
      return { cwd: v('input-cwd'), name: v('input-session-name'), permission: v('input-permission'), effort: v('input-effort'), extra: v('input-extra-args'), backend: v('input-backend'), groups: (app._nsTaskIds?.() || []).join(',') }; })()`;
    const keptLine = `(() => { const l = document.querySelector('#dialog-new-session .ns-kept'); return l ? { text: l.innerText, empty: !!l.querySelector('.ns-kept-empty') } : null; })()`;
    const fill = async (name) => {
      await openNs({});
      await evalJs(`(() => { const c = document.getElementById('input-cwd'); c.value = ${JSON.stringify(CWD)}; c.dispatchEvent(new Event('input')); return true; })()`);
      await evalJs(`document.getElementById('input-session-name').focus(); document.getElementById('input-session-name').value = ''; true`);
      await cdp('Input.insertText', { text: name });
      await evalJs(`(() => { for (const id of ['input-permission', 'input-effort']) { const s = document.getElementById(id); if (s && s.options.length > 1) { s.value = s.options[s.options.length - 1].value; s.dispatchEvent(new Event('change')); } }
        const x = document.getElementById('input-extra-args'); if (x) { x.value = '--lane-kept'; x.dispatchEvent(new Event('input')); }
        const ids = (app.sidebar?._tasks || []).slice(0, 3).map((g) => g.id); if (ids.length) app._nsSetGroups?.(ids); return true; })()`);
      await sleep(300);
      return evalJs(SNAP);
    };
    const newWindows = async (before) => evalJs(`(() => { const b = new Set(${JSON.stringify(before)}); for (const w of [...app.wm.windows.values()]) if (!b.has(w.id)) app.wm.closeWindow(w.id); return true; })()`);
    const winIds = () => evalJs(`[...app.wm.windows.values()].map((w) => w.id)`);
    // a door kind may be drawn twice (its row's end, its folded body): the press goes to the first one SHOWN, marked just before it
    const pressDoor = async (kind) => { await evalJs(`(() => { document.querySelectorAll('[data-kpress]').forEach((e) => e.removeAttribute('data-kpress')); const d = [...document.querySelectorAll('#ns-right [data-door="${kind}"]')].find((x) => x.getClientRects().length); if (d) d.setAttribute('data-kpress', '1'); return !!d; })()`); return realClick('#ns-right [data-kpress="1"]'); };
    // every door kind the right column draws (the first one SHOWN of each), each pressed for real
    const kinds = await (async () => { await openNs({}); await sleep(400); return evalJs(`[...new Set([...document.querySelectorAll('#ns-right [data-door]')].filter((d) => d.getClientRects().length).map((d) => d.dataset.door))]`); })();
    check('ⓚ the right column draws its doors (keys, vault, channels…)', gateOf(Array.isArray(kinds)) && gateOf(kinds.includes('keys')) && kinds.length >= 2, kinds);
    const roads = [];
    for (const kind of kinds || []) {
      const want = await fill(`ⓚ kept ${kind}`), before = await winIds();
      await pressDoor(kind);
      const closed = await waitFor(`!(${dialogVisible})`, 4000);
      await newWindows(before);
      await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000); await sleep(300);
      const got = await evalJs(SNAP), line = await evalJs(keptLine);
      roads.push({ kind, closed, same: JSON.stringify(got) === JSON.stringify(want), line: !!line && line.empty, want, got });
    }
    check(`ⓚ EVERY DOOR of the right column (${(kinds || []).join(', ')}): the dialog closed, and reopened the form is AS ENTERED — folder, name, permission, effort, arguments, groups — with its kept line and «Start empty»`,
      roads.length > 0 && verdictOf(roads.every((r) => r.closed && r.same && r.line)), roads.map((r) => ({ kind: r.kind, closed: r.closed, same: r.same, line: r.line, ...(r.same ? {} : { want: r.want, got: r.got }) })));
    // the backdrop (a press that starts on it) keeps it too
    { const want = await fill('ⓚ kept backdrop');
      await evalJs(`(() => { const o = document.getElementById('dialog-overlay'); o.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); o.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; })()`);
      const closed = await waitFor(`!(${dialogVisible})`, 3000);
      await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000); await sleep(200);
      const got = await evalJs(SNAP), line = await evalJs(keptLine);
      check('ⓚ the backdrop: closed, reopened AS ENTERED with the kept line', gateOf(closed) && JSON.stringify(got) === JSON.stringify(want) && !!line, { closed, want, got, line });
      // «Start empty»: the form afresh, the line gone
      await realClick('#dialog-new-session .ns-kept-empty'); await sleep(300);
      const after = await evalJs(SNAP), gone = await evalJs(keptLine);
      check('ⓚ «Start empty»: the name and the folder empty again, the kept line gone', after.name === '' && after.cwd === '' && !gone, { after, gone }); }
    // nothing is kept past a Cancel, an Escape or a Create
    for (const [how, close] of [['Cancel', () => realClick('#dialog-new-session .btn-cancel')], ['Escape', async () => { await evalJs(`document.getElementById('input-session-name').focus(); true`); await escape(); }]]) {
      await fill(`ⓚ dropped ${how}`); await close(); await waitFor(`!(${dialogVisible})`, 3000);
      await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000); await sleep(200);
      const got = await evalJs(SNAP), line = await evalJs(keptLine);
      check(`ⓚ ${how} keeps nothing: reopened, the name and the folder are empty and no kept line`, got.name === '' && got.cwd === '' && !line, { got, line });
    }
    { await stubCreate(); await fill('ⓚ dropped create'); const made = await createNow();
      await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000); await sleep(200);
      const got = await evalJs(SNAP), line = await evalJs(keptLine);
      check('ⓚ a Create keeps nothing: it sent the name, and reopened the form is empty with no kept line', !!made && made.name === 'ⓚ dropped create' && got.name === '' && !line, { made: made && made.name, got, line }); }
    // RED CONTROL: the release's door put back in the page (its first act, hideDialogs() alone) — the plant witnessed by its own count
    { await evalJs(`(() => { window.__releaseDoor = 0; app._nsDoor = function (door, ds = {}) { window.__releaseDoor++; this.hideDialogs(); }; return true; })()`);
      const want = await fill('ⓚ release door');
      await pressDoor('keys'); await waitFor(`!(${dialogVisible})`, 3000);
      await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000); await sleep(200);
      const got = await evalJs(SNAP), ran = await evalJs('window.__releaseDoor');
      await evalJs(`(() => { delete app._nsDoor; return true; })()`);
      check('ⓚ RED CONTROL — the release\'s door (hideDialogs alone, its press witnessed): reopened, the name and the folder are GONE — the leg above would be red', ran === 1 && want.name === 'ⓚ release door' && got.name === '' && got.cwd === '', { ran, want, got }); }
    await evalJs('app.hideDialogs(); true');
  }

  // ═══ ⓛ THE KEYS AT CREATE (主开发 r5756 — the owner's «可以» to the mock: r5746 unit two) ═════════════════════════════════
  // The right column's «Automation keys» row is ticks: one a key, none ticked by a default; a key the picked Task Group grants is
  // ticked and LOCKED with its source and gets no second grant; a ticked key becomes the store's own grant for the new conversation
  // on the person's Create press only (the real Create, the real spawn: ONE grant, subject session:<its id>, reach opened); a kept
  // reopen reads the store again and keeps the ticks; the vault locked and the store unreadable are said by name, the conversation
  // created either way; a grant refused after the create is said once by name. The fixtures: the vault set up, the keys minted and
  // granted, the Task Group made — each by its product road (the page's own doors); the damaged store is a disk fault (no product
  // road makes one) planted where the product reads it (r6284: under a running hub, which serves memory; at a hub's start, over
  // a file whose read fails), and put back by the good bytes and the person's own «Read again now».
  console.log('ⓛ the automation keys ticked at Create (r5756 — r5746 unit two)');
  {
    const papi = (method, p, body) => evalJs(`fetch(${JSON.stringify(p)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))`);
    const keysNow = async () => (((await papi('GET', '/api/automation/keys')).json || {}).keys || []);
    const KEYROWS = `[...document.querySelectorAll('#ns-right [data-key-row]')].filter((r) => r.getClientRects().length).map((r) => { const i = r.querySelector('input'); return { id: r.dataset.keyRow, name: (r.querySelector('.ns-acc-n') || {}).textContent || '', ticked: !!(i && i.checked), locked: !!(i && i.disabled), text: r.textContent }; })`;
    const SAY = `(() => { const s = document.querySelector('#ns-right [data-key-say]'); return s ? { kind: s.dataset.keySay, text: s.textContent } : null; })()`;
    // a key's box pressed and SEEN ticked: what the legs below lean on
    const boxOf = (id) => `#ns-right input[data-key-tick="${id}"]`, tickKey = async (id) => await realClick(boxOf(id)) && !!(await waitFor(`!!document.querySelector('${boxOf(id)}:checked')`, 3000));
    // A PRESS THAT AN ANSWER MEETS: what the hub answers to `read` is held in the page until the press lets it go (at its mousedown), so all that hangs on that answer runs before the release.
    // Pressed through the one door as every other press. → { pressed, stood }: was the pressed element still in the page at the release
    const pressOver = async (sel, read) => {
      await evalJs(`(async () => { const real = window.fetch, W = window.__nsOver = { stood: null, met: false }; let out = 0; const gate = new Promise((r) => { W.go = r; });
        window.fetch = async (...a) => { out++; const r = await real(...a), body = await r.json(); out--; await gate; return { ok: r.ok, status: r.status, headers: r.headers, json: async () => body }; };
        try { W.read = ${read}; } finally { window.fetch = real; }
        for (let i = 0; i < 400 && out; i++) await new Promise((r) => setTimeout(r, 20));
        document.addEventListener('mousedown', () => { W.met = !out; W.go(); }, { once: true }); document.addEventListener('mouseup', () => { W.stood = window.__vsRealClickEl.isConnected; }, { once: true, capture: true }); return true; })()`);
      const pressed = await realClick(sel); await evalJs('(() => { window.__nsOver.go(); return window.__nsOver.read.then(() => true); })()');
      const { stood, met } = await evalJs('({ stood: window.__nsOver.stood, met: window.__nsOver.met })'); return { pressed: pressed && met, stood };
    };
    const su = await papi('POST', '/api/vault/setup', { password: 'ⓛ lane second password' });
    const gOps = (await (await fetch(`http://127.0.0.1:${PORT}/api/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Ops lane', folders: [] }) })).json())?.task?.id;
    const mint = async (name) => ((await papi('POST', '/api/automation/keys', { name, scopes: ['conversations.rename'] })).json || {}).key || null;
    const kDeploy = await mint('Deploy bot'), kNightly = await mint('Nightly report'), kFleet = await mint('Fleet notices');
    const gF = await papi('POST', `/api/automation/keys/${kFleet && kFleet.id}/grants`, { subjects: [`group:${gOps}`] });
    check('ⓛ the fixtures by their product roads: the vault set up, a Task Group, three keys minted, «Fleet notices» granted to the group', su.status === 200 && !!gOps && !!kDeploy && !!kNightly && !!kFleet && gF.status === 200, { su: su.status, gOps, keys: [kDeploy, kNightly, kFleet].map((k) => k && k.id), gF: gF.status });
    await waitFor(`!!app.sidebar._taskById(${JSON.stringify(gOps)})`, 10000);
    await openNs({ taskIds: [gOps] });
    await waitFor(`${KEYROWS}.length === 3`, 8000);
    const r0 = await evalJs(KEYROWS), by0 = Object.fromEntries(r0.map((r) => [r.id, r]));
    check('ⓛ the row is TICKS — one a key, none ticked by a default; «Fleet notices», which the picked group grants, ticked and LOCKED with its source', r0.length === 3
      && gateOf(by0[kFleet.id]) && gateOf(by0[kFleet.id].ticked) && gateOf(by0[kFleet.id].locked) && gateOf(/Through Task Group/.test(by0[kFleet.id].text)) && gateOf(by0[kFleet.id].text.includes('Ops lane'))
      && verdictOf([kDeploy.id, kNightly.id].every((id) => by0[id] && !by0[id].ticked && !by0[id].locked)), r0);
    check('ⓛ no value is drawn: the row shows names and verbs only (no vsak_ anywhere in the dialog)', !(await evalJs(`document.getElementById('dialog-new-session').innerHTML.includes('vsak_')`)));
    // the person ticks «Deploy bot»; a door keeps the form; the kept reopen reads the store again (a key minted meanwhile shows) and keeps the tick
    await tickKey(kDeploy.id);
    await evalJs(`(() => { const d = [...document.querySelectorAll('#ns-right [data-door="keys"]')].find((x) => x.getClientRects().length); d && d.click(); return !!d; })()`);
    await waitFor(`!(${dialogVisible})`, 4000);
    for (const w of await evalJs(`[...app.wm.windows.values()].filter((w) => w.type === 'vault').map((w) => w.id)`)) await evalJs(`app.wm.closeWindow(${JSON.stringify(w)}); true`);
    const kLate = await mint('Late key');
    await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000);
    await waitFor(`${KEYROWS}.length === 4`, 8000);
    const r1 = await evalJs(KEYROWS), by1 = Object.fromEntries(r1.map((r) => [r.id, r]));
    check('ⓛ the kept reopen read the store AGAIN (the key minted meanwhile is a row) and KEPT the tick («Deploy bot» still ticked)', !!kLate && r1.length === 4 && !!by1[kLate.id] && gateOf(by1[kDeploy.id]) && gateOf(by1[kDeploy.id].ticked) && !by1[kLate.id].ticked, r1);
    // THE CREATE — the real one (the stub of the earlier rows taken away): the spawn, its own id, then the grant
    await evalJs('delete app.createSession; true');
    // (r5943 (5)) the create's OWN reply witnessed — its webui id — so the grant is matched to the conversation THIS press made; and what the create itself says of the ticks (row B-604a: the hub gives them)
    await evalJs(`(() => { window.__nsReply = []; window.__nsTicked = []; const o = app.createSession; app.createSession = function (a) { window.__nsTicked.push(a.ticked || null); return o.call(this, { ...a, onCreateResult: (okd, msg) => { window.__nsReply.push(msg && msg.sessionId); a.onCreateResult?.(okd, msg); } }); }; return true; })()`);
    await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').value = 'ⓛ keys at create'; true`);
    await realClick('#dialog-new-session .btn-create');
    const t0 = Date.now(); let ks = [];
    while (Date.now() - t0 < 30000) { ks = await keysNow(); if ((ks.find((k) => k.id === kDeploy.id) || { grants: [] }).grants.some((g) => /^session:/.test(g.subject))) break; await sleep(250); }
    const gOfNow = (list, id) => (list.find((k) => k.id === id) || { grants: [] }).grants;
    const gOf = (id) => gOfNow(ks, id);
    const dep = gOf(kDeploy.id).filter((g) => /^session:/.test(g.subject));
    const STORE = path.join(wt, 'data', 'automation-keys.json');
    // the reach by its STORED shape (lane grants-unify: a grant's WHO and REACH are rows of THE grants store, data/grants.json; the keys
    // record keeps the rest): its use row names this conversation, and the narrowest reach («opened») is NO reach row at all
    const GRANTS = path.join(wt, 'data', 'grants.json');
    const rowsOf = (id) => { try { return (JSON.parse(fs.readFileSync(GRANTS, 'utf8')).rows || []).filter((r) => r && r.resource === id); } catch { return null; } };
    let st0 = null; for (const t1 = Date.now(); dep.length && !(st0 = rowsOf(dep[0].id) || [])[0] && Date.now() - t1 < 15000;) await sleep(100);   // (the page hears of a grant from memory; its row is in the file as its write lands)
    const sid = dep.length ? dep[0].subject.slice(8) : '';
    check(`ⓛ Create: «Deploy bot» became the store's OWN grant for the new conversation — ONE grant (${dep.map((g) => g.subject).join(', ')}), the narrowest reach by its STORED shape (listed «opened»; in the grants store its use row names this conversation and there is NO reach row)`,
      dep.length === 1 && dep[0].reach === 'opened' && gateOf(Array.isArray(st0)) && gateOf(st0.some((r) => r.door === 'automation-key-use' && (r.to || []).some((e) => e && e.kind === 'conversation' && String(e.key || '').endsWith(sid)))) && !st0.some((r) => r.door === 'automation-key-reach'), { dep, st0 });
    check('ⓛ nothing else was written: the unticked keys have no grant; «Fleet notices» (reached through its group) got NO second grant', gOf(kNightly.id).length === 0 && gOf(kLate.id).length === 0 && gOf(kFleet.id).length === 1 && gOf(kFleet.id)[0].subject === `group:${gOps}`, { nightly: gOf(kNightly.id), late: gOf(kLate.id), fleet: gOf(kFleet.id) });
    const cid = dep.length ? dep[0].subject.slice(8) : null;
    const reply = (await evalJs('window.__nsReply || []')).at(-1) || null, sentTicks = (await evalJs('window.__nsTicked || []')).at(-1) || null; await evalJs('delete app.createSession; true');
    check('ⓛ the create carries the ticks by their ids alone (row B-604a: the hub gives them once the conversation has its own id)', !!sentTicks && JSON.stringify(sentTicks.keys) === JSON.stringify([kDeploy.id]) && Array.isArray(sentTicks.channels), sentTicks);
    check('ⓛ the grant names the conversation THIS Create made: the create reply\'s own webui id is the live row whose own id the grant names', !!cid && !!reply && verdictOf(await waitFor(`(app.sidebar?._webuiSessions || []).some((s) => s.id === ${JSON.stringify(reply)} && (s.backendSessionId || s.claudeSessionId) === ${JSON.stringify(cid)})`, 8000)), { cid, reply });
    // RED CONTROL: the release's Create (it sent no keys — its call witnessed by its own count): the ticked key gets NO grant
    { await evalJs(`(() => { window.__releaseKeys = 0; app._nsKeyTicks = function () { window.__releaseKeys++; return []; }; return true; })()`);
      await openNs({ taskIds: [gOps] }); await waitFor(`${KEYROWS}.length === 4`, 8000);
      const ticked = await tickKey(kLate.id);
      await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').value = 'ⓛ release create'; true`);
      const ids0 = await evalJs(`(app.sidebar?._webuiSessions || []).map((s) => s.id)`);
      await realClick('#dialog-new-session .btn-create');
      // its OWN id announced — the hub gives what a start's form had ticked in the same pass (src/server/start-ticks.js): the red is read after it
      const made = await waitFor(`(app.sidebar?._webuiSessions || []).some((s) => !${JSON.stringify(ids0)}.includes(s.id) && (s.backendSessionId || s.claudeSessionId))`, 20000);
      await sleep(1500);
      const ran = await evalJs('window.__releaseKeys'), late = gOfNow(await keysNow(), kLate.id);
      await evalJs('(() => { delete app._nsKeyTicks; return true; })()');
      check('ⓛ RED CONTROL — the release\'s Create (no keys sent, its call witnessed): the conversation is made and the ticked key has NO grant — the leg above would be red', ticked && ran === 1 && gateOf(made) && late.length === 0, { ticked, ran, made, late }); }
    { // 主开发 r19322: A NOTICE KEEPS OFF AN OPEN DIALOG'S FOOT, in the order of the press that was lost: the lock of the vault says itself in For you, by a toast, and then the form opens under it. On a page this low
      // the form is as high as it may be, and the toast's own place (beside the For-you button) reaches its buttons: read where the toast stands, what it would meet there, and Cancel is pressed beside it
      const secs = await evalJs(`app.settings.get('taskbar.toastSeconds') ?? null`), noToasts = `document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); true`;
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 600, deviceScaleFactor: 1, mobile: false });
      await evalJs(`app.hideDialogs(); app.settings.set('taskbar.toastSeconds', 60); ${noToasts}`);
      await papi('POST', '/api/vault/lock');
      const came = await waitFor(`!!document.querySelector('#global-toasts .global-toast[data-todo-id]')`, 8000);
      await openNs({ taskIds: [gOps] }); await waitFor(`${KEYROWS}.length === 4`, 8000);
      const at = await evalJs(`(async () => { for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
        const st = document.getElementById('global-toasts'), dlg = document.getElementById('dialog-new-session'), forYou = document.getElementById('taskbar-user-todos'), foot = [...dlg.querySelectorAll('.btn-cancel, .btn-create')].filter((b) => b.getClientRects().length); if (!st || !forYou || foot.length !== 2) return null;
        const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const read = () => ({ stack: box(st), drawn: st.getBoundingClientRect().height > 0, meets: foot.some((b) => meets(st.getBoundingClientRect(), b.getBoundingClientRect())) });
        const now = read(), was = [st.style.top, st.style.bottom]; st.style.top = 'auto'; st.style.bottom = (innerHeight - forYou.getBoundingClientRect().top + 8) + 'px'; const own = read(); [st.style.top, st.style.bottom] = was;
        return { now, own, foot: foot.map(box), dialog: box(dlg), page: innerHeight }; })()`);
      const cancelled = await realClick('#dialog-new-session .btn-cancel'), shut = !!(await waitFor(`!(${dialogVisible})`, 3000));
      check('ⓛ a toast that stood before the form opened stands clear of its buttons, and Cancel takes its press beside it (主开发 r19322). RED (its own place, where nothing moved it from while a dialog was open): it lies over them', gateOf(came) && gateOf(at) && gateOf(at.own.drawn) && gateOf(at.own.meets) && gateOf(at.now.drawn) && verdictOf(!at.now.meets) && gateOf(cancelled) && gateOf(shut), { at, cancelled, miss: cancelled ? null : realClick.lastMiss && realClick.lastMiss.why, shut });
      await evalJs(`app.settings.set('taskbar.toastSeconds', ${JSON.stringify(secs == null ? 6 : secs)}); ${noToasts}`); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
    }
    // THE VAULT LOCKED: said by name, the ticks still offered (a ticked key is granted now, works after the unlock)
    await openNs({ taskIds: [gOps] });
    await waitFor(`(${SAY} || {}).kind === 'locked'`, 8000);
    const locked = await evalJs(SAY), r2 = await evalJs(KEYROWS);
    check('ⓛ the vault locked: the row says so BY NAME — a key ticked here is granted now and works once the vault is unlocked; the ticks are still offered', !!locked && gateOf(/vault is locked/.test(locked.text)) && verdictOf(r2.some((r) => !r.locked)), { locked, n: r2.length });
    { // …and Create REALLY pressed while it is locked (r5943 (5)): the ticked key's grant is written through the page's own door
      const ticked = await tickKey(kLate.id);
      await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').value = 'ⓛ locked create'; true`);
      const pressed = await realClick('#dialog-new-session .btn-create');
      let late = []; const t1 = Date.now();
      while (Date.now() - t1 < 30000) { late = gOfNow(await keysNow(), kLate.id).filter((g) => /^session:/.test(g.subject)); if (late.length) break; await sleep(250); }
      check('ⓛ the vault locked, Create pressed: the ticked key\'s ONE grant is written to the new conversation (it works once the vault opens)', ticked && gateOf(pressed) && late.length === 1 && late[0].reach === 'opened', { ticked, pressed, miss: pressed ? null : realClick.lastMiss && realClick.lastMiss.why, late });
      const kept = () => { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')).grants.some((g) => g.id === late[0].id); } catch { return false; } }; for (const t2 = Date.now(); late.length && !kept() && Date.now() - t2 < 15000;) await sleep(100);   // (the page hears of it from memory; the scene below takes the file's bytes and writes over them, so what is owed lands first: B-574d)
      await openNs({ taskIds: [gOps] });
    }
    { // A PRESS THAT AN ANSWER MEETS: the form's own read of the keys is answered between the press and its release. The column drawn at that answer puts another box there, and no click comes
      const meets = async () => { await openNs({ taskIds: [gOps] }); await waitFor(`!!document.querySelector('${boxOf(kLate.id)}')`, 8000); await evalJs('Promise.all([app._nsLoadAccounts(), app._nsLoadKeys()]).then(() => true)');
        const by = await pressOver(boxOf(kLate.id), 'app._nsLoadKeys()'), ticked = !!(await waitFor(`!!document.querySelector('${boxOf(kLate.id)}:checked')`, 2000)); return { ...by, ticked, sends: await evalJs('app._nsKeyTicks().map((k) => k.id)'), drawn: !(await evalJs('window.__vsRealClickEl.isConnected')) }; };
      const now = await meets();
      check('ⓛ an answer that lands between a press and its release: the pressed box stands until the release, the key is ticked and goes with Create, and the column is drawn after it', now.pressed && now.stood === true && now.ticked && JSON.stringify(now.sends) === JSON.stringify([kLate.id]) && now.drawn, now);
      await evalJs('(() => { window.__nsHold = app._nsHold; app._nsHold = null; return true; })()'); const was = await meets(); await evalJs('(() => { app._nsHold = window.__nsHold; delete window.__nsHold; return true; })()');
      check('ⓛ RED CONTROL (nothing waits, as in 2.369.460): the same press over the same answer ticks nothing, and nothing says so', was.pressed && was.stood === false && !was.ticked && was.sends.length === 0, was);
      await openNs({ taskIds: [gOps] });
    }
    // THE STORE UNREADABLE (主开发 r6284). Since the key store's law (d04adfd38) the file is read ONCE, at the hub's START, and from
    // then on the record in memory is the store. Two scenes:
    // (a) torn bytes written under a RUNNING hub change nothing the person sees: the list answers from memory, the ticks are offered.
    // (b) A person meets «could not be read» where a hub STARTS over a file it cannot read. Torn bytes at a start do not do it: the
    //     store-read law copies them aside and the store starts EMPTY (src/server/automation-engine.js, the forms a read meets). So the
    //     start's plant is a read that FAILS: a folder in the file's place (EISDIR under any user id; a disk fault: no product road
    //     makes one). The hub alone is stopped (its sessions outlive it, as at a production restart), the plant is made, and a hub is
    //     started over it by the suite's own harness. The premise is witnessed by that hub's own list answer (held, automation_unread,
    //     EISDIR), else a red by the scene's name. Then the row says so by name with its why and offers no tick, and Create pressed
    //     makes the conversation and writes nothing over the file. PUT BACK: the good bytes in place, then the person's own «Read again
    //     now» press (POST /api/held-lists/read-again) lifts the hold; the legs below read the four keys again
    const good = fs.existsSync(STORE) ? fs.readFileSync(STORE) : null;
    if (!good) check('ⓛ the store unreadable: the keys file is where the hub keeps it (its good bytes are what is put back after the plants)', false, STORE);
    else {
      const TORN = Buffer.from('{"keys": [ — a torn write');
      const grants0 = JSON.parse(good.toString('utf8')).grants.length;
      // (a) torn bytes under the RUNNING hub
      fs.writeFileSync(STORE, TORN, { mode: 0o600 });
      const lsA = await papi('GET', '/api/automation/keys');
      await openNs({ taskIds: [gOps] });
      await waitFor(`${KEYROWS}.length === 4 && (${SAY} || {}).kind === 'locked'`, 8000);
      const sayA = await evalJs(SAY), rA = await evalJs(KEYROWS), stood = fs.readFileSync(STORE).equals(TORN);
      check('ⓛ torn bytes written under a RUNNING hub change nothing the person sees: the list answers from memory (its four keys, no hold) and the row offers the ticks (the vault\'s lock said, never «could not be read»)',
        gateOf(stood) && lsA.status === 200 && !!lsA.json && !lsA.json.held && (lsA.json.keys || []).length === 4 && rA.length === 4 && gateOf(rA.some((r) => !r.locked)) && !!sayA && sayA.kind === 'locked',
        { stood, status: lsA.status, held: lsA.json && lsA.json.held, keys: ((lsA.json && lsA.json.keys) || []).length, sayA, rows: rA.length });
      await evalJs('app.hideDialogs(); true');
      fs.writeFileSync(STORE, good, { mode: 0o600 });
      // (b) a hub STARTED over a keys file whose read fails. The page leaves the hub first (its own reconnect then navigates nothing
      // unasked), and the suite's socket to the hub is closed (the stop cuts it)
      await cdp('Page.navigate', { url: 'about:blank' });
      for (let i = 0; i < 200 && nav.commits.length <= nav.asked; i++) await sleep(50);
      if (nav.commits.length <= nav.asked) throw new Error(`ⓛ the store unreadable: the page never left the hub before its stop (about:blank did not commit in 10 s; the page's last navigation: ${lastNav()})`);
      liveWs.on('error', () => { });   // the stop below cuts this socket by design: its error is no red of the suite
      liveWs.close();
      hub.stop({ hubOnly: true });   // the hub alone: the conversations it started outlive it, as at a production restart
      for (let n = 0; n < 200; n++) { try { process.kill(hub.pid, 0); } catch { break; } await sleep(25); }   // its port free before the next start
      fs.unlinkSync(STORE);
      fs.mkdirSync(STORE);
      hub = hubStart('hub-unread');
      if (!(await hub.ready())) throw new Error('ⓛ the store unreadable: the hub did not start again over the planted keys file (its log: hub-unread.log in the root)');
      await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
      await waitApp();
      await sleep(600);
      const lsU = await papi('GET', '/api/automation/keys'), heldU = lsU.json && lsU.json.held;
      const formed = lsU.status === 200 && !!heldU && heldU.code === 'automation_unread' && /could not be read \(EISDIR\)/.test(String(heldU.why || ''));
      check('ⓛ SCENE «a hub started over a keys file it cannot read»: the hub came up over the plant and its own list says HELD (automation_unread, «could not be read (EISDIR)») — the scene the legs below judge', verdictOf(formed), { status: lsU.status, held: heldU || null });
      if (formed) {
        await waitFor(`!!app.sidebar._taskById(${JSON.stringify(gOps)})`, 10000);
        await openNs({ taskIds: [gOps] });
        await waitFor(`(${SAY} || {}).kind === 'unread'`, 8000);
        const un = await evalJs(SAY), r3 = await evalJs(KEYROWS);
        check('ⓛ the store unreadable (a hub started over it): the row says so BY NAME with its why — this conversation is created without them; no tick is offered', !!un && gateOf(/could not be read/.test(un.text)) && gateOf(/created without them/.test(un.text)) && r3.length === 0, { un, r3 });
        // …and Create REALLY pressed (r5943 (5)): the conversation is made; nothing is written for any key, nothing over the file
        await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').value = 'ⓛ unread create'; true`);
        const idsU = await evalJs(`(app.sidebar?._webuiSessions || []).map((s) => s.id)`);
        await realClick('#dialog-new-session .btn-create');
        const madeU = await waitFor(`(app.sidebar?._webuiSessions || []).some((s) => !${JSON.stringify(idsU)}.includes(s.id) && (s.backendSessionId || s.claudeSessionId))`, 20000);
        await sleep(1500);
        const untouched = fs.statSync(STORE).isDirectory() && fs.readdirSync(STORE).length === 0;
        await evalJs('app.hideDialogs(); true');
        fs.rmdirSync(STORE);
        fs.writeFileSync(STORE, good, { mode: 0o600 });
        const ra = await papi('POST', '/api/held-lists/read-again');
        const lifted = (l) => !!l && l.status === 200 && !!l.json && !l.json.held;
        let lsB = null; const tB = Date.now();
        while (Date.now() - tB < 10000) { lsB = await papi('GET', '/api/automation/keys'); if (lifted(lsB)) break; await sleep(250); }
        if (!lifted(lsB)) lsB = markTimedOut(lsB || {}, 10000, 'the keys list after the Read again press (its hold to lift)');
        const back = lifted(lsB) && (lsB.json.keys || []).length === 4;
        const grantsU = back ? lsB.json.keys.reduce((n, k) => n + k.grants.length, 0) : null;
        check('ⓛ the store unreadable, Create pressed: the conversation is created all the same (its own id announced), nothing is written over the file (the planted folder as it was) and no grant is written', gateOf(madeU) && gateOf(untouched) && grantsU === grants0, { madeU, untouched, grantsU, grants0 });
        check(`ⓛ PUT BACK: the good bytes in place, the person's «Read again now» pressed — the hold lifts: the four keys listed again with no hold (the legs below read a readable store)${never(lsB)}`, ra.status === 200 && verdictOf(back),
          { press: ra.status, held: lsB && lsB.json && lsB.json.held, keys: ((lsB && lsB.json && lsB.json.keys) || []).length });
      } else {
        // the scene did not form: the file is put back all the same, so the legs below meet the store they were written for
        if (fs.existsSync(STORE) && fs.statSync(STORE).isDirectory()) fs.rmdirSync(STORE);
        fs.writeFileSync(STORE, good, { mode: 0o600 });
        await papi('POST', '/api/held-lists/read-again');
      }
    }
    // A GRANT REFUSED AFTER THE CREATE: the key revoked (its product door) between the person's tick and the Create — told WITH the
    // conversation, by the key's name; the conversation stays. (A key with no grant: its revoke moves no grant row, so the open form still draws
    // it ticked — the scene's witness, read right before the press; a scene that did not form is a named skip.)
    await papi('POST', '/api/vault/unlock', { password: 'ⓛ lane second password' });
    await openNs({ taskIds: [gOps] });
    await waitFor(`${KEYROWS}.length === 4`, 8000);
    check('ⓛ the vault open again: a key\'s box pressed is ticked (what the next scene stands on)', await tickKey(kNightly.id));
    const rv = await papi('POST', `/api/automation/keys/${kNightly.id}/revoke`);
    await sleep(400);
    const formed = rv.status === 200 && await evalJs(`!!document.querySelector('#ns-right input[data-key-tick="${kNightly.id}"]:checked')`);
    if (!formed) console.log(`  ⊘ SKIP ⓛ a grant refused after the create: the scene did not form (revoke ${rv.status}; the form no longer drew the key ticked at the press)`);
    else {
      await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').value = 'ⓛ refused grant'; true`);
      const idsR = await evalJs(`(app.sidebar?._webuiSessions || []).map((s) => s.id)`);
      await realClick('#dialog-new-session .btn-create');
      // (row B-604a) THE HUB gives what was ticked once the conversation has its own id, and here it finds the key revoked: the tick is kept with the
      // conversation, one line on its row of the list; that line's press opens its properties, which name the key and why
      const NEWS = `(app.sidebar?._webuiSessions || []).find((s) => !${JSON.stringify(idsR)}.includes(s.id) && (s.backendSessionId || s.claudeSessionId))`;
      const LINE = `(() => { const s = ${NEWS}; const c = s && [...document.querySelectorAll('.session-item-card')].find((x) => x._webuiId === s.id); return c ? c.querySelector('[data-start="offered"]') : null; })()`;
      const made = await waitFor(`!!${NEWS}`, 20000), told = await waitFor(`!!${LINE}`, 15000), line = await evalJs(`(${LINE} || {}).textContent || null`);
      await evalJs(`(() => { const b = (${LINE} || document.createElement('i')).querySelector('button'); if (b) b.click(); return !!b; })()`);
      const PROPS_SHUT = async () => { for (const w of await evalJs(`[...app.wm.windows.values()].filter((w) => w._sessionPropsKey).map((w) => w.id)`)) await evalJs(`app.wm.closeWindow(${JSON.stringify(w)}); true`); };
      const TOLD = `[...document.querySelectorAll('.session-props-may-use .mu-tick')].map((r) => ({ why: r.dataset.why, text: r.querySelector('.mu-tick-words').textContent, acts: [...r.querySelectorAll('[data-tick-act]')].map((b) => b.dataset.tickAct) }))`;
      const shown = await waitFor(`${TOLD}.length > 0`, 15000), rows = await evalJs(TOLD);
      const none = gOfNow(await keysNow(), kNightly.id).length === 0;
      check('ⓛ a grant refused after the create (the key revoked between the tick and the press): the conversation stays and nothing is written; ONE line on its row of the list says that something ticked is not given, and its press opens its properties, which name the key ONCE and why, with nothing left to give', gateOf(made) && gateOf(told) && /not given: 1/.test(line || '') && gateOf(shown)
        && rows.length === 1 && rows[0].why === 'gone' && /Nightly report/.test(rows[0].text) && /not there any more/.test(rows[0].text) && JSON.stringify(rows[0].acts) === '["no"]' && verdictOf(none), { made, told, line, shown, rows, none });
      if (shown) await realClick('.session-props-may-use .mu-tick [data-tick-act="no"]');
      const rowGone = await waitFor(`${TOLD}.length === 0`, 10000), lineGone = await waitFor(`!${LINE}`, 10000);
      check('ⓛ «Do not give» pressed on it: the row leaves the properties and the line leaves the list; still nothing is written', gateOf(shown) && gateOf(rowGone) && verdictOf(lineGone) && gOfNow(await keysNow(), kNightly.id).length === 0, { rowGone, lineGone, left: await evalJs(TOLD) });
      await PROPS_SHUT();
      // WHAT THE FORM SAYS BEFORE A TICK, and one «Give it» really pressed: an argument that brings an older conversation back turns the sentence above the rows and the ticked row's own words
      const LATE = boxOf(kLate.id), ABOVE = `[...document.querySelectorAll('#ns-right [data-tick-say]')].filter((x) => x.getClientRects().length).map((x) => x.dataset.tickSay + ': ' + x.textContent)`;
      const ITS = `((${KEYROWS}.find((r) => r.id === ${JSON.stringify(kLate.id)}) || {}).text || '')`, FOOT = `(document.querySelector('#ns-right .ns-reach-foot') || {}).textContent || ''`, args = async (v, is) => { await evalJs(`(() => { const x = document.getElementById('input-extra-args'); x.value = ${JSON.stringify(v)}; x.dispatchEvent(new Event('input')); return true; })()`); await waitFor(is, 5000); return { above: await evalJs(ABOVE), row: await evalJs(ITS), foot: await evalJs(FOOT) }; };
      await openNs({ taskIds: [gOps] }); await waitFor(`!!document.querySelector('${LATE}')`, 8000); await tickKey(kLate.id);
      const said = { plain: { above: await evalJs(ABOVE), row: await evalJs(ITS), foot: await evalJs(FOOT) } };
      const LATER = (kind) => `${ABOVE}.some((x) => x.includes('begins later in this ${kind} '))`, OLDER = `${ABOVE}.some((x) => /^back: /.test(x))`;
      await evalJs(`document.getElementById('input-tui').click(); true`); await waitFor(LATER('terminal'), 5000); said.terminal = { above: await evalJs(ABOVE), row: await evalJs(ITS), foot: await evalJs(FOOT) }; await evalJs(`document.getElementById('input-tui').click(); true`); await waitFor(LATER('chat'), 5000);
      said.back = await args('--continue', OLDER); said.cleared = await args('', `!${OLDER}`); said.again = await args('--continue', OLDER);
      const NOW = /Given to this conversation at create/;
      const CHAT = /^next: .*each conversation that begins later in this chat \(after \/clear\)/;   // row B-8656: a chat that is cleared goes on with the next one
      check('ⓛ above the rows it is said that the later conversations have it too, of a chat and of the program\'s own terminal, each in its words; with --continue that the older conversation is only offered it, and the ticked row says the same, not «at create»; the argument taken out, the words are as before', said.plain.above.length === 1 && CHAT.test(said.plain.above[0]) && NOW.test(said.plain.row)
        && said.terminal.above.length === 1 && /^next: .*each conversation that begins later in this terminal/.test(said.terminal.above[0]) && said.back.above.length === 2 && /^back: .*bring an older conversation back/.test(said.back.above[0]) && CHAT.test(said.back.above[1]) && /Offered after the start/.test(said.back.row) && !NOW.test(said.back.row) && said.cleared.above.length === 1 && CHAT.test(said.cleared.above[0]) && NOW.test(said.cleared.row) && said.again.above.length === 2, said);
      // THE FOOT BESIDE THE ROW (主开发 r17917), in each state the form knows. The two the scene has no session for are set in the form's own fields and drawn anew, then taken back: nothing is asked of any machine
      const drawnWith = async (set, back) => { await evalJs(`(() => { const h = document.getElementById('input-host'), b = document.getElementById('input-backend'), m = document.getElementById('input-mode'), a = document.getElementById('input-extra-args'); window.__foot = [h.value, b.value, m.value, a.value]; a.value = ''; ${set}; app._nsPaintRight(); return true; })()`);
        const out = { row: await evalJs(ITS), foot: await evalJs(FOOT) }; await evalJs(`(() => { const [h, b, m, a] = window.__foot; document.getElementById('input-host').value = h; document.getElementById('input-backend').value = b; document.getElementById('input-mode').value = m; document.getElementById('input-extra-args').value = a; ${back}; app._nsPaintRight(); return true; })()`); return out; };
      said.there = await drawnWith(`h.add(new Option('another machine', 'host-foot')); h.value = 'host-foot'`, `document.querySelector('#input-host option[value="host-foot"]').remove()`);
      said.noId = await drawnWith(`if (![...b.options].some((o) => o.value === 'antigravity')) { const o = new Option('Antigravity', 'antigravity'); o.dataset.foot = '1'; b.add(o); } b.value = 'antigravity'; m.value = 'terminal'`, `document.querySelector('#input-backend option[data-foot]')?.remove()`);
      const WRITTEN = /what you tick here is written into the same permission record/, KNOWN = /once it is known that the conversation began there/, OFFER = /what you tick here is offered after it, not given by itself/;
      check('ⓛ the foot of the rows says what the ticked row says: written where the row says «at create»; offered after the start with --continue; once it is known on another machine; and where no conversation can be told, no row to tick and no word of a tick', [said.plain, said.terminal, said.cleared].every((x) => NOW.test(x.row) && WRITTEN.test(x.foot) && !KNOWN.test(x.foot)) && [said.back, said.again].every((x) => /Offered after the start/.test(x.row) && OFFER.test(x.foot) && !WRITTEN.test(x.foot))
        && /Given once it is known/.test(said.there.row) && WRITTEN.test(said.there.foot) && KNOWN.test(said.there.foot) && said.noId.row === '' && /its Task Groups already grant/.test(said.noId.foot) && !/tick/.test(said.noId.foot), said);
      await evalJs(`document.getElementById('input-cwd').value = ${JSON.stringify(CWD)}; document.getElementById('input-session-name').value = 'ⓛ an older one brought back'; true`);
      idsR.splice(0, idsR.length, ...await evalJs(`(app.sidebar?._webuiSessions || []).map((s) => s.id)`));
      const NEW2 = `(app.sidebar?._webuiSessions || []).find((s) => !${JSON.stringify(idsR)}.includes(s.id) && (s.backendSessionId || s.claudeSessionId))`, LINE2 = `(() => { const s = ${NEW2}; const c = s && [...document.querySelectorAll('.session-item-card')].find((x) => x._webuiId === s.id); return c ? c.querySelector('[data-start="offered"]') : null; })()`;
      const had = gOfNow(await keysNow(), kLate.id).map((g) => g.subject);
      await realClick('#dialog-new-session .btn-create');
      const made2 = await waitFor(`!!${NEW2}`, 20000), told2 = await waitFor(`!!${LINE2}`, 15000), cid2 = await evalJs(`(${NEW2} || {}).backendSessionId || (${NEW2} || {}).claudeSessionId || null`), before = gOfNow(await keysNow(), kLate.id).map((g) => g.subject);
      await evalJs(`(() => { const b = (${LINE2} || document.createElement('i')).querySelector('button'); if (b) b.click(); return !!b; })()`);
      const shown2 = await waitFor(`${TOLD}.length > 0`, 15000), rows2 = await evalJs(TOLD);
      // (pressed while the section's own read is answered: its rows wait for the release as the form's do)
      const { stood: stood2 = null } = shown2 ? await pressOver('.session-props-may-use .mu-tick [data-tick-act="give"]', '[...app.wm.windows.values()].find((w) => w._mayUse)._mayUse.refresh()') : {};
      const gone2 = await waitFor(`${TOLD}.length === 0 && !${LINE2}`, 15000), after = gOfNow(await keysNow(), kLate.id).map((g) => g.subject);
      check('ⓛ a start with --continue: the ticked key is not given to the conversation it brings back; it is offered in that one\'s properties, and «Give it» pressed there, the section read again before the release, writes the ONE grant and takes the row and the line away', gateOf(made2) && gateOf(told2) && JSON.stringify(before) === JSON.stringify(had) && gateOf(shown2) && rows2.length === 1 && rows2[0].why === 'older' && JSON.stringify(rows2[0].acts) === '["give","no"]' && stood2 === true && verdictOf(gone2) && after.length === had.length + 1 && after.includes(`session:${cid2}`), { made2, told2, had, before, after, rows2, stood2, gone2, cid2 });
      await PROPS_SHUT();
    }
    // r5943 (2): A CREATE IN A MODE THAT SHOWS NO KEYS ROW SENDS NO TICKS — a tick made under Agent, the header switched to Terminal:
    // no keys row and nothing for Create to send; back to Agent, the tick is there again
    { await openNs({ taskIds: [gOps] }); await waitFor(`${KEYROWS}.length >= 1`, 8000);
      await tickKey(kDeploy.id);
      const agentSends = await evalJs('app._nsKeyTicks().map((k) => k.id)');
      await realClick('#ns-kind-seg [data-kind="terminal"]'); await sleep(400);
      const termRows = await evalJs(`${KEYROWS}.length`), termSends = await evalJs('app._nsKeyTicks().map((k) => k.id)');
      await realClick('#ns-kind-seg [data-kind="chat"]'); await sleep(400);
      const backSends = await evalJs('app._nsKeyTicks().map((k) => k.id)');
      check('ⓛ Terminal: the keys row is not drawn and Create would send NO ticks (none waits for an id a shell never announces); back to Agent the tick is sent again', gateOf(agentSends.includes(kDeploy.id)) && termRows === 0 && termSends.length === 0 && verdictOf(backSends.includes(kDeploy.id)), { agentSends, termRows, termSends, backSends }); }
    // r5943 (3): A TICK THAT VANISHED IS SAID — a key ticked, the form kept by a door, the key revoked meanwhile: the kept reopen names it
    { const kV = await mint('Vanishing key');
      await openNs({ taskIds: [gOps] }); await waitFor(`!!document.querySelector('#ns-right input[data-key-tick="${kV && kV.id}"]')`, 8000);
      await tickKey(kV.id);
      await evalJs(`(() => { const d = [...document.querySelectorAll('#ns-right [data-door="keys"]')].find((x) => x.getClientRects().length); d && d.click(); return !!d; })()`);
      await waitFor(`!(${dialogVisible})`, 4000);
      for (const w of await evalJs(`[...app.wm.windows.values()].filter((w) => w.type === 'vault').map((w) => w.id)`)) await evalJs(`app.wm.closeWindow(${JSON.stringify(w)}); true`);
      const rvV = await papi('POST', `/api/automation/keys/${kV.id}/revoke`);
      await evalJs(`app.showNewSessionDialog(); true`); await waitFor(dialogVisible, 5000);
      const gone = await waitFor(`(() => { const g = document.querySelector('#ns-right [data-key-say="gone"]'); return !!g && g.textContent.includes('Vanishing key'); })()`, 8000);
      const sends = await evalJs('app._nsKeyTicks().map((k) => k.id)');
      check('ⓛ a key ticked, the form kept, the key revoked meanwhile: the kept reopen SAYS it by name (not given) — never a tick dropped silently; nothing is sent for it', rvV.status === 200 && gateOf(gone) && !sends.includes(kV.id), { rv: rvV.status, gone, sends }); }
    await evalJs('app.hideDialogs(); true');
  }

  // ═══ I a paired machine that cannot be reached: the refusal in the field, the hub lives ══════════════════════════
  console.log('I the host row with a machine that cannot be reached (lane hub-dies-dead-ssh-host)');
  let iHost = null, iWords = null; // I6's machine + words, for the RED CONTROL's run of the same leg
  {
    const add = await (await fetch(`http://127.0.0.1:${PORT}/api/hosts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'my-mac', user: 'me', host: 'mac.example.test', port: 22 }) })).json();
    const hid = add.id;
    const s0 = sshCalls();
    await openNs();
    await evalJs(`(() => { const s = document.getElementById('input-host'); if (![...s.options].some((o) => o.value === ${JSON.stringify(hid)})) s.add(new Option('my-mac (me@mac.example.test)', ${JSON.stringify(hid)})); s.value = ${JSON.stringify(hid)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await realClick('#input-cwd');
    const WORDS = 'my-mac cannot be reached — use a path on this machine or try again later';
    // the press OPENS the list (a timer after the pointerdown) — wait for it: the verdict alone can be in before the press (the
    // machine's recent-folders answer says «unreachable» at the host change), and a read before the open counted the rows a
    // CLOSED list still held from an earlier leg (lane new-session-group-folder-link: measured 1 run in 4 under load, the
    // press's setTimeout(0) not yet run at the read)
    const said = await waitFor(`(document.querySelector('#input-cwd').closest('[data-state]')?.dataset.state === 'unreachable') && (document.querySelector('#input-cwd').closest('[data-state]').querySelector('.pf-under')?.textContent || '').includes(${JSON.stringify(WORDS)}) && document.getElementById('input-cwd').getAttribute('aria-expanded') === 'true'`, 10000);
    const listNow = await evalJs(`(() => { const l = document.querySelector('.pf-list'); return { rows: l ? l.querySelectorAll('.pf-item').length : -1, empty: (l?.querySelector('.pf-empty')?.textContent || '').trim(), hidden: !!l?.hidden, expanded: document.getElementById('input-cwd').getAttribute('aria-expanded'), focus: document.activeElement?.id || document.activeElement?.className || '' }; })()`);
    check('I1 picked in the host row ⇒ the folder field\'s own line says «my-mac cannot be reached — …» (state unreachable); its list offers nothing there', !!said && listNow.rows === 0, { said, listNow, under: await evalJs(`(document.querySelector('.pf-under')?.textContent || '').trim()`) });
    check('I2 the footer refuses Create with the same words', verdictOf(await waitFor(`document.getElementById('ns-foot-info').innerText.includes(${JSON.stringify('Cannot create yet: ' + WORDS)})`, 5000)), await evalJs(`document.getElementById('ns-foot-info').innerText`));
    await sleep(1500); const s1 = sshCalls();
    for (const ch of 'Docs') { await cdp('Input.insertText', { text: ch }); await sleep(200); }
    await sleep(1500);
    const probes = sshLines().slice(s0).filter((w) => w === 'true').length;
    check('I3 typing on spawns nothing (0 ssh for four keystrokes) — the host rung asked ONE probe for the whole walk (the verdict is kept a minute)', sshCalls() === s1 && probes === 1, { duringTyping: sshCalls() - s1, probes, all: sshLines().slice(s0) });
    await evalJs(`(() => { const s = document.getElementById('input-host'); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    check('I4 back to This machine ⇒ the field is usable again (its state is not the refusal; the footer drops it)', verdictOf(await waitFor(`document.querySelector('#input-cwd').closest('[data-state]')?.dataset.state !== 'unreachable' && !document.getElementById('ns-foot-info').innerText.includes('cannot be reached')`, 5000)), await evalJs(`document.querySelector('#input-cwd').closest('[data-state]')?.dataset.state`));
    const next = await fetch(`http://127.0.0.1:${PORT}/api/home`).then((r) => r.status, (e) => 'NO ANSWER ' + e.message);
    check('I5 the hub answers the next request', next === 200, next);
    await evalJs('app.hideDialogs(); true');
    const h6 = await heldPick(hid, WORDS);
    check('I6 premise: the machine list was held until after the pick, the machine\'s answers until after the list landed', h6.premise.listHeld >= 1 && !h6.premise.landedBeforePick && verdictOf(h6.premise.landed), h6.premise);
    check('I6 a machine picked while the list is in flight STAYS picked when it lands — the field says «my-mac cannot be reached — …» and the footer refuses with the same words (the runner\'s I1 / I2)', h6.host === 'my-mac' && gateOf(h6.said) && verdictOf(h6.foot.includes('Cannot create yet: ' + WORDS)), h6);
    iHost = hid; iWords = WORDS;
    await evalJs('app.hideDialogs(); true');
  }

  // ═══ RED CONTROL: the base's open order, from a patched copy of today's app.js (one esbuild) ═══════════════════════
  console.log('RED CONTROL — the base\'s open order (a patched copy of today\'s app.js in the throwaway worktree; one esbuild)');
  {
    const A = path.join(wt, 'src/lib/app.js');
    const src = fs.readFileSync(A, 'utf8');
    const EDITS = [
      // the base filled the profile row and the account row from the select's PREVIOUS value, then SET the select (no `change`)
      ["    this.applyBackend(b, { why: 'open' }); // THIS open's backend: the session options, the account row, the profile row, the model menu\n",
        "    this._fillBrowserProfileRow(document.getElementById('input-task')?.value || ''); updateAcctRow(); document.getElementById('input-backend').value = b; this._applySessionBackendOptions(b, { applyDefaults: true });\n"],
      ["    if (hostSel) hostSel.value = hostId || '';\n", ''], // the base set the machine only when the list landed…
      ["        if (hostSel.value !== was) this._refillNewSessionRows(); // the machine landed only now — a programmatic set fires no `change`\n", ''], // …and its rows never followed
      // ci-355-red (I6): the .355 landing put the open's machine back over the person's pick
      ["        hostSel.value = this._nsHostPicked ? was : (hostId || '');\n        if (hostSel.selectedIndex < 0) hostSel.value = hostId || '';\n", "        hostSel.value = hostId || '';\n"],
      // row B-8604: the account row kept what stood on it from one open to the next (it stands on «Default» at each one now)
      ["if (a) { a.value = ''; delete a.dataset.stated; }", 'if (a) delete a.dataset.stated;'],
    ];
    check('the five edits the control makes are each spelled exactly once in app.js', verdictOf(EDITS.every(([a]) => src.split(a).length === 2)), EDITS.map(([a]) => src.split(a).length - 1));
    fs.writeFileSync(A, EDITS.reduce((x, [a, b]) => editAnchor(x, a, b, "the text a fold hands its step"), src));
    const esbuild = path.join(repo, 'node_modules', '.bin', 'esbuild');
    const rebuild = () => execFileSync(esbuild, ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify', '--log-level=error'], { cwd: wt, stdio: 'ignore' });
    const reboot = async () => { await cdp('Page.reload', { ignoreCache: true }); await sleep(500); await waitApp(); await sleep(600); await stubCreate(); };
    rebuild();
    await reboot();
    const o = await ownerSequence('base');
    check('CONTROL F2 the base: the next dialog says Claude but its account row is STILL Antigravity\'s (the incident)', o.f2.backend === 'claude' && gateOf(agyRow(o.f2.acct)) && !claudeRow(o.f2.acct), o.f2.acct);
    check('CONTROL F2 the base: its Create sends a CLAUDE session naming the ANTIGRAVITY account', o.made2?.backend === 'claude' && o.made2?.accountId === AGY, o.made2);
    check('CONTROL F3 the base: an open on Antigravity after Claude keeps Claude\'s row and its DeepSeek pick', o.f3.backend === 'antigravity' && !agyRow(o.f3.acct) && o.made4?.accountId === 'acct-lane-ds', { f3: o.f3.acct, made4: o.made4 });
    await evalJs(`app.applyBackend('claude', { why: 'lane-test' }); app.hideDialogs(); true`); // the machine alone differs (as in G)
    await evalJs(`(() => { const f = window.fetch; window.fetch = (u, x) => (String(u) === '/api/hosts' ? Promise.resolve(new Response(JSON.stringify({ hosts: [{ id: 'h-lane', name: 'lanebox', user: 'lane', host: 'lanebox.invalid', transport: 'ssh' }] }), { headers: { 'Content-Type': 'application/json' } })) : f(u, x)); return true; })()`);
    const g = await machineSequence();
    check('CONTROL G1 the base: an open on a machine keeps THIS machine\'s words after the list lands', g.g1.host === 'h-lane' && g.g1.label === 'Subscription (Pro/Max login)', g.g1);
    if (iHost) {
      await reboot(); // the G leg's fetch stub off: the real machine list, held by CDP as in I6
      const c6 = await heldPick(iHost, iWords);
      check('CONTROL I6 the base: the same held order loses the pick — This machine, «Choose a folder first», never the machine\'s words', c6.premise.listHeld >= 1 && !c6.premise.landedBeforePick && gateOf(c6.premise.landed) && c6.host === 'This machine' && !c6.said && verdictOf(/Choose a folder first/.test(c6.foot)), c6);
    } else check('CONTROL I6 ran (the I leg gave it its machine)', false);
    fs.writeFileSync(A, src);
    fs.copyFileSync(path.join(repo, 'public', 'bundle.js'), path.join(wt, 'public', 'bundle.js'));
    await reboot();
    const back = await ownerSequence('fix again');
    check('the real bundle back: F2 green again — Claude\'s row, the default, a Create naming no account (the fix, not the reload)', back.f2.backend === 'claude' && gateOf(claudeRow(back.f2.acct)) && back.f2.acct.value === '' && back.made2?.backend === 'claude' && !back.made2?.accountId, { acct: back.f2.acct, made2: back.made2 });
  }
  try { liveWs.send(JSON.stringify({ type: 'kill', sessionId: sid })); liveWs.close(); } catch {}
} catch (e) {
  failed++;
  console.error('✗ suite threw: ' + (e && e.stack || e));
}
console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}`);
cleanup();
process.exit(failed ? 1 : 0);
