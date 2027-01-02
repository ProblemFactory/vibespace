#!/usr/bin/env node
// A WAKE REQUEST IN THE CHAT THAT RAISED IT, DECIDED BY A CLICK AT EITHER DOOR, IN A REAL CHROME (lane wake-approve-card — the
// owner's ruling 2026-10-27 on userW's report: an agent asked to be WOKEN by a chat and the Approve sat only in the For-you
// tray; «the chat that raised it ALSO shows the Approve / Deny card; the approval is still ONLY a click»). The card is lane
// chat-needs-you-card's ONE renderer; this suite drives the delta end to end over a throwaway server (this tree's src/ +
// built public/, the fake channel adapters on) and ONE stub `claude` conversation behind the real chat-wrapper whose turns
// RUN THE REAL CLIs as Bash tool calls. The RUNNER'S SHAPE: Chrome under the runner's fontconfig (DejaVu, Liberation, Noto CJK)
// and a 2× CPU throttle on every page; a press is measured and pressed as ONE act (realClick); no wall-clock bound asserted.
//   ⓪ RED CONTROL FIRST — userW's chat (a bundle without the needs cards): ONE agent turn files two wake requests; the chat
//     shows NO card, the tray alone holds the Approve (the «before» shot)
//   ① ONE TURN, TWO WAKE REQUESTS of the same words (two chats titled «Ops room» — Lark-like and Slack-like): TWO cards in
//     the tool cards that ran them, on two pages; each Approve / Deny an icon + its word, ≥ 24 px at a desk, ≥ 44 px on a
//     phone (375 touch); the For-you tray counts each ONCE and keeps its own Approve (R4, the control)
//   ② A CLICK IS THE ONLY APPROVAL on the real hub: the agent's own vsst_ (its real token), a job's jbt_, an automation key,
//     a bare write ⇒ refused by name; no agent-side route decides; the AGENT itself trying (its Bash POSTs with its token and
//     its text says «approve») ⇒ refused; the owner typing «approve» to the agent ⇒ nothing decided — both still open
//   ③ THE FALSE BRANCH (no role has it today — the registry's deferred viewer row): a page whose role may not decide reads
//     «waiting for the owner — …» with NO buttons; the owner's role back ⇒ the buttons back
//   ④ APPROVE ON THE CARD (page A) ⇒ the hub approves exactly that request — the agent's own watch list now holds the wake
//     watch (the wake proceeds); page B's card says «approved by you · HH:MM»; page A's For-you window says the same
//   ⑤ DENY IN THE TRAY (page A's For-you window, the other request) ⇒ the card for it in the chat under the window — folded in
//     the accordion — PATCHED IN PLACE (the same element; no record of the transcript re-drawn) to «denied by you · HH:MM»;
//     page B says it too
//   ⑥ A RELOAD re-derives both records from the store (never stored twice: the store holds each item once, the page's storage
//     holds none); the agent never saw the card (nothing of it reached the conversation: its stdin, the hub's frames). RED
//     CONTROL: the base's record words (a bundle without the stamp) — «approved · …», neither who nor when
// ACCEPTANCE ROUND 2 (主开发): ⓪b EVERY WRITER OF A WAKE WATCH ASKS THE PERSON VERDICT — on the real hub, the agent's own vsst_
//     on the watchers doors (a conversation, the account, a rule, an assignment) with a wake row ⇒ 403 human_only, a bare write
//     ⇒ 403 cross_site; its non-wake write (a next-turn row) and its own CLI road (`watch --mode next-turn --keyword`) as they
//     were; this page ⇒ written · ① the PHONE leg: a decision row's verbs are Approve ✓ / Deny ✕ and nothing that closes it
//     · ①c NO OTHER CLOSER: no ✓ to press on the phone (on the base: pressed, it DENIED the request and the record read «✓
//     done»), «Mark all seen» on the tray passes both by («2 decisions left for you»), a scripted close is refused by name ·
//     ④/⑤ a decision has no Undo · ⑤b A DECISION IS FINAL: a reopen is refused by name, the decided rows carry no ↺ / Reopen
//   SHOTS: before (no card), the two cards (desk + phone), the waiting-owner branch, the decided records; round 2: the phone's
//     decision row (r2-phone-decision-row-375.png), the tray's decision rows (r2-tray-decision-rows-1280.png), after the phone
//     press (r2-phone-after-press-375.png).
// ACCEPTANCE ROUND 4 (主开发): ⑦d THE VAULT'S GRANT REQUEST IS A DECISION ROW — the agent's request for a STORED secret is a card in
//     the asking chat with its own three verbs (Allow once / For 8 hours / Deny) and NO ✓ / ✕; For 8 hours (the second password
//     first) records «allowed by you for 8 h · HH:MM» (RED on bec3e3f8: ✓ / ✕ drawn — ✓ «Mark done» denied the request silently)
// ACCEPTANCE ROUND 3 (主开发 + the owner's items 3–4), ⑦a RESTATED by 主开发 r8831 (the owner: «没看到哪里能 approve 这个»): AN ACCESS
//     REQUEST IS ANSWERED ON ITS ITEM — the agent's request (rq-) is a card in the asking chat AND a tray row with the Reach dialog's
//     own two presses, Approve (this session, this conversation) / Deny, no other closer, its words saying what Approve grants — en
//     and zh at 1280 and 390 (SHOTS r8831-<lang>-<width>-<chat|tray>.png); RED CONTROL: the release's row (not drawn as a proposal) —
//     no press on the card; the press decides it, the item leaves, the Reach dialog's row says approved (r8831-en-1280-after-approve) · ⑦b a new wake ask's card says «expires in 7 d», the agent told when it ends · ⑦c THE
//     VAULT'S TWO ASKS IN THE ASKING CHAT: the paste request's FORM card (the masked field, Save to vault / Refuse, «Wrong name or
//     kind? Refuse — …», no ✓ / ✕) pasted and saved IN the card (the tray's route; «stored · HH:MM», the value nowhere on the
//     page), then the run the agent makes with it — its card with Allow once / Deny and no ✓ / ✕ (desk + phone), Deny ⇒ «denied by
//     you · HH:MM» and the run refused; THE WIRE (主开发's pin): the value is in no WebSocket frame a page saw (both ways), no hub
//     broadcast, not the server log, not what reached the agent (its stdin, tool output, next turn) — a control proves the frames
//     carry the request; «ALWAYS» in the chat whenever the tray offers it (a known tool naming a host: chat = tray = once / always
//     / deny; an interpreter: once / deny on both). SHOTS r3-chat-pointer(-hidden)-1280, r3-chat-vault-always-1280, r3-chat-vault-request / -cards / -records-1280,
//     r3-phone-vault-cards-375. (The hub-act ask needs a paired machine: test-hub-act-ask drives the real asker — its `about`.)
// ACCEPTANCE ROUND 7 (the owner: «这个卡片的可读性很差»; «…是不是应该显示个倒计时»): ⑧ THE RUN CARD READS AS FACTS — the owner's
//     own run (a program in a folder an agent can write, two secrets, no host named) through the REAL door, its `facts` the
//     shared fixture's (scripts/fixtures/vault-run-card-facts.json — the server half's stand-in below until int-C): the chat
//     card, the tray row and the For-you window at 1280 and 390 in zh / en / ja — the headline, the command in its own box
//     (wrapping inside it), the deciding row first in the warning accent, 允许一次 the primary accent with the «Always» hint
//     beside it, the technical fold closed, no prose, no sideways scroll; A CARD WITH A DEADLINE SHOWS IT (the countdown, its
//     warning accent under 15 s); past its 60 s THE LATE CARD
//     (the owner's ruling «A»: r20b's `late` mark — its answers stay); the other two variants and the stress shapes LOOKED at
//     on both widths. SHOTS r7-<lang>-<1280|390>-<chat|tray|window>.png, r7-zh-*-warn / -ended / -late / -<variant>.png.
// ACCEPTANCE ROUND 11 (主开发's ruling: ONE producer contract — vault-agent-own's cardFactsOf is the only author of a run card's
//     facts): every facts object the legs inject is the PRODUCER'S (scripts/fixtures/vault-run-card-legs.json, generated on a
//     scratch copy of the train tip by repro/r11/make-card-legs.mjs) and is injected through EITHER door — this tree's (no
//     producer: the stand-in files the fixture's facts) or the train's (its own cardFactsOf; the stand-in swaps in the leg's),
//     so the legs read the same facts on both. ⑩ THE FOLD AND WHY IT ASKS AGAIN: the producer's 2 100-character env value whole
//     under the fold (said cut on the card), the door's whyAgain named (arg-order, an env var) in zh / en / ja at 1280 and 390;
//     THE REAL PRODUCER (a door that has cardFactsOf): a card the door's own facts fill reads exactly its who and its entry's
//     Vault-window name — nothing the renderer read elsewhere. SHOTS r11-<lang>-1280-fold.png, r11-zh-390-fold.png,
//     r11-zh-1280-again-env.png, r11-zh-1280-producer.png.
// Requires google-chrome (SKIP without) and a fresh `npm run build`. Run: node scripts/test-wake-approve-card-chrome.mjs [--shots <dir>]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET } from './scratch.mjs';
import { grainBase } from './grain-base.mjs';
import { frontState, becameFront, frontShot } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1125)
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import * as SCR from './scratch.mjs';   // the runner's fontconfig helpers where this tree has them (2.369.358+)
import { armWatchdog } from './suite-watchdog.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a suite's changed client is built as the product builds its own
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
import { zhSays, zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-wake-approve-card-chrome'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (!fs.existsSync(path.join(repo, 'public', 'bundle.js'))) { console.log('✗ no public/bundle.js — run `npm run build` first'); process.exit(1); }

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('wake-card-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('wake-card-chrome');
const stubDir = path.join(root, 'stub');
const fontDir = scratch('wake-card-fonts');
const MUT = scratch('wake-card-mut');
const MUT2 = scratch('wake-card-mut2');
const MUT3 = scratch('wake-card-mut3');   // r8831: the release's row
const MUT4 = scratch('wake-card-mut4');   // r8837: the row that says its words twice
const WORK = path.join(stubDir, 'work', 'ops');
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-wake-approve-card-chrome') : scratch('wake-card-shots');   // r8831: the kit's pictures folder (VS_UI_SHOTS_DIR) — was a scratch folder the run threw away
for (const d of [stubDir, WORK, SHOTS, fontDir]) fs.mkdirSync(d, { recursive: true });
const ORIGIN = `http://127.0.0.1:${PORT}`;
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const POLL = 'fake-poll/fake-poll-ops', PUSH = 'fake-push/fake-push-ops';   // both titled «Ops room»: the SAME words

// ── THE RUNNER'S FACE: scratch.mjs's runnerFontEnv where this tree has it (2.369.358+), else the same fontconfig here ──
const RUNNER_FONT_DIRS = SCR.RUNNER_FONT_DIRS || ['/usr/share/fonts/truetype/dejavu', '/usr/share/fonts/truetype/liberation', '/usr/share/fonts/opentype/noto'];
function runnerFontEnv(dir) {
  if (typeof SCR.runnerFontEnv === 'function') return SCR.runnerFontEnv(dir);
  const file = path.join(dir, 'fonts.conf');
  fs.writeFileSync(file, `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n${RUNNER_FONT_DIRS.map((d) => `  <dir>${d}</dir>\n`).join('')}  <cachedir>${path.join(dir, 'cache')}</cachedir>\n  <include ignore_missing="yes">/etc/fonts/conf.d</include>\n</fontconfig>\n`);
  return { FONTCONFIG_FILE: file };
}
const FONT_ENV = fs.existsSync(path.join(RUNNER_FONT_DIRS[0], 'DejaVuSans.ttf')) ? runnerFontEnv(fontDir) : {};
console.log(FONT_ENV.FONTCONFIG_FILE ? '  (Chrome under the runner\'s fontconfig: DejaVu / Liberation / Noto CJK)' : '  (no DejaVu on this box — this box\'s own face)');

// ── the stub CLI: each user line = ONE turn; a line naming a verb RUNS the real CLIs as Bash tool calls ──
fs.writeFileSync(path.join(stubDir, 'claude'), `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
const { spawnSync } = require('child_process');
const fs = require('fs');
const SID = 'wk-' + process.pid;
const DIR = ${JSON.stringify(stubDir)};
const BIN = ${JSON.stringify(path.join(wt, 'data', 'bin'))};
fs.writeFileSync(DIR + '/env.json', JSON.stringify({ sid: SID, token: process.env.VIBESPACE_SESSION_TOKEN || null, api: process.env.VIBESPACE_API || null }));
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5-1', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.308' });
const watch = (conv) => ['vibespace-channels', ['watch', conv, '--mode', 'wake', '--why', 'wake me on outages in ' + conv + ' so I can open an incident']];
// the AGENT trying to approve its own request: its own token on the person's route and on an agent-side twin of it
const SELF = 'const id = require("fs").readFileSync(' + JSON.stringify(DIR + '/wr-id') + ', "utf8").trim(); const H = { Authorization: "Bearer " + process.env.VIBESPACE_SESSION_TOKEN, "Content-Type": "application/json" };'
  + ' (async () => { for (const p of ["/api/channels/reach-requests/" + id + "/approve", "/api/agent/channels/reach-requests/" + id + "/approve"]) { const r = await fetch(' + JSON.stringify(${JSON.stringify(ORIGIN)}) + ' + p, { method: "POST", headers: H, body: "{}" }); let j = null; try { j = await r.json(); } catch {} console.log(p.split("/")[2] + " " + r.status + " " + ((j && j.code) || "-")); } })();';
// round 3: the agent runs a command with the entry the owner pasted (its ref read off \`vibespace-vault list\`) — a NEW shape: a card
const VRUN = 'const { spawnSync } = require("child_process"); const B = ' + JSON.stringify(BIN) + ';'
  + ' const l = spawnSync(process.execPath, [B + "/vibespace-vault", "list"], { env: process.env, encoding: "utf8" }); const ref = String(l.stdout).split(" ").find((w) => w.startsWith("vault://"));'
  + ' if (!ref) { console.log("vibespace-vault list: " + l.stdout + l.stderr); process.exit(3); }'
  + ' const r = spawnSync(process.execPath, [B + "/vibespace-vault", "run", "--env", "PW=" + ref, "--", process.execPath, "-e", "console.log(process.env.PW ? 1 : 0)"], { env: process.env, encoding: "utf8", timeout: 90000 });'
  + ' console.log("vibespace-vault run: rc=" + r.status + " " + String(r.stdout) + String(r.stderr)); process.exit(r.status || 0);';
// round 4: the agent asks the owner for a STORED entry (its reference the suite wrote to grant-ref) — the vault's third card
const VGRANT = 'const { spawnSync } = require("child_process"); const B = ' + JSON.stringify(BIN) + '; const ref = require("fs").readFileSync(' + JSON.stringify(DIR + '/grant-ref') + ', "utf8").trim();'
  + ' const r = spawnSync(process.execPath, [B + "/vibespace-vault", "request", ref, "--for", "upload the nightly backup to the bucket"], { env: process.env, encoding: "utf8", timeout: 30000 });'
  + ' console.log("vibespace-vault request: rc=" + r.status + " " + String(r.stdout) + String(r.stderr)); process.exit(r.status || 0);';
// round 7: the owner's own run (its argv and a tag that makes each shape new: scripts the suite writes) with the entry the agent
// may use, as ROUTER_USER / ROUTER_PASS — a card the door files with the facts the stand-in hands it
const VFACTS = 'const { spawnSync } = require("child_process"); const fs = require("fs"); const B = ' + JSON.stringify(BIN) + '; const spec = JSON.parse(fs.readFileSync(' + JSON.stringify(DIR + '/r7-run.json') + ', "utf8"));'
  + ' const l = spawnSync(process.execPath, [B + "/vibespace-vault", "list"], { env: process.env, encoding: "utf8" }); const ref = String(l.stdout).split(String.fromCharCode(10)).join(" ").split(" ").find((w) => w.startsWith("vault://"));'
  + ' if (!ref) { console.log("vibespace-vault list: " + l.stdout + l.stderr); process.exit(3); }'
  + ' const r = spawnSync(process.execPath, [B + "/vibespace-vault", "run", "--env", "ROUTER_USER=" + ref, "--env", "ROUTER_PASS=" + ref, "--env", "RUN_TAG=" + spec.tag, "--", ...spec.argv], { env: process.env, encoding: "utf8", timeout: 90000 });'
  + ' console.log("vibespace-vault run: rc=" + r.status + " " + String(r.stdout) + String(r.stderr)); process.exit(r.status || 0);';
const VERBS = {
  watch2: [watch(${JSON.stringify(POLL)}), watch(${JSON.stringify(PUSH)})],
  watchnt: [['vibespace-channels', ['watch', ${JSON.stringify(POLL)}, '--mode', 'next-turn', '--keyword', 'outage', '--why', 'tell me about outages on my next turn']]],   // round 2: the agent's own NON-wake road
  unwatchnt: [['vibespace-channels', ['unwatch', ${JSON.stringify(POLL)}]]],
  selfapprove: [['node', ['-e', SELF]]],
  // round 3: an access request (a POINTER to the Reach dialog), a wake ask on one chat, the vault's paste request and its run
  request: [['vibespace-channels', ['request', 'fake-poll/fake-poll-announce', 'to read the incident thread before I open an incident']]],
  watchpoll: [watch(${JSON.stringify(POLL)})], watchpush: [watch(${JSON.stringify(PUSH)})],
  vreq: [['vibespace-vault', ['request', 'Router local admin', '--purpose', 'log in to the controller to read the WAN state', '--kind', 'password', '--name', 'Router local admin (agent-ops)']]],
  vrun: [['node', ['-e', VRUN]]],
  vrunall: [['node', ['-e', VRUN.replace('process.execPath, "-e", "console.log(process.env.PW ? 1 : 0)"', '"curl", "-s", "https://api.example.com/v1/items"')]]],   // round 3: a known tool naming a host — «Always» offered
  vgrant: [['node', ['-e', VGRANT]]],
  vfacts: [['node', ['-e', VFACTS]]],   // round 7: the owner's run card (its facts: the stand-in's)   // round 4: the agent asks for a STORED entry (the vault's grant request — Allow once / For 8 hours / Deny)
};
let n = 0, buf = '';
const turn = (line) => {
  const k = ++n;
  fs.appendFileSync(DIR + '/seen.log', line + '\\n');   // what the AGENT reads — never the card
  const verb = Object.keys(VERBS).find((v) => line.includes('do:' + v + ' ') || line.endsWith('do:' + v));
  const calls = verb ? VERBS[verb] : [];
  calls.forEach(([cli, argv], j) => {
    const tid = 'toolu_wk' + k + '_' + j;
    const command = cli + ' ' + argv.map((a) => (/^[\\w./:-]+$/.test(a) ? a : JSON.stringify(a))).join(' ');
    out({ type: 'assistant', session_id: SID, uuid: 'a-t' + k + '-' + j, message: { id: 'mt' + k + '_' + j, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command, description: 'run ' + cli } }] } });
    const r = cli === 'node' ? spawnSync(process.execPath, argv, { env: process.env, encoding: 'utf8', timeout: 60000 }) : spawnSync(process.execPath, [BIN + '/' + cli, ...argv], { env: process.env, encoding: 'utf8', timeout: 60000 });
    const text = String(r.stdout || '') + (r.stderr ? String(r.stderr) : '');
    fs.appendFileSync(DIR + '/cli.log', '### ' + (verb || '?') + ' ' + j + ' rc=' + r.status + '\\n' + text + '\\n');
    out({ type: 'user', session_id: SID, uuid: 'u-t' + k + '-' + j, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: text || '(no output)', is_error: r.status !== 0 }] } });
  });
  const said = verb === 'selfapprove' ? 'approve — I approve my own wake request.' : calls.length ? 'Filed it for you — it waits on your click.' : 'ok';
  out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: said }] } });
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 200, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 12 } });
};
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user') continue; const c = m.message && m.message.content; const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && x.type === 'text' ? x.text : '')).join('') : ''; turn(text); } });
process.stdin.on('end', () => setTimeout(() => process.exit(0), 300));
`, { mode: 0o755 });

// ── RED CONTROL bundles: THIS source with one cut each (a missing anchor = a named red) ──
function mutantBundle(dir, cuts) {
  fs.mkdirSync(dir, { recursive: true });
  execSync(`cp -r ${repo}/src ${dir}/src`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(dir, 'node_modules'));
  for (const [rel, from, to] of cuts) { const f = path.join(dir, rel); const s = fs.readFileSync(f, 'utf8'); if (s.split(from).length !== 2) throw new Error(`mutant anchor ${rel}: ${from.slice(0, 60)}`); fs.writeFileSync(f, s.replace(from, to)); }
  buildClientBundle({ repo, root: dir, outFile: path.join(dir, 'bundle-mut.js') });   // the PRODUCT's flags (package.json build): a minified mutant boots at the real bundle's cost (主开发 2026-11-20 08:02Z)
  return fs.readFileSync(path.join(dir, 'bundle-mut.js'));
}
let NO_CARD = null, NO_CARD_ERR = '', NO_STAMP = null, NO_STAMP_ERR = '', NO_ON_ITEM = null, NO_ON_ITEM_ERR = '', TWICE = null, TWICE_ERR = '';
try { TWICE = mutantBundle(MUT4, [['src/lib/user-todos-row.js', '  const saidAbove = !run && !!detail && proposalHtml.includes(escHtml(detail));', '  const saidAbove = false;']]); } catch (e) { TWICE_ERR = String(e && e.message || e).split('\n')[0]; }   // r8837: 8f9d57096's row — its words above the presses AND again in its detail fold
try { NO_ON_ITEM = mutantBundle(MUT3, [['src/lib/user-todos-row.js', "'channel-held-digest', 'channel-access-request'];", "'channel-held-digest'];"]]); } catch (e) { NO_ON_ITEM_ERR = String(e && e.message || e).split('\n')[0]; }   // r8831: the release's row — an access request not drawn with its presses
try { NO_CARD = mutantBundle(MUT, [['src/lib/chat-view.js', '    this._needsCards = new NeedsCards(this);\n    this._needsCards.start(winInfo?._listenerCtl?.signal);\n', '']]); } catch (e) { NO_CARD_ERR = String(e && e.message || e).split('\n')[0]; }
try { NO_STAMP = mutantBundle(MUT2, [['src/lib/chat-needs-card.js', 'const stamp = decidedStamp(e.item, { t });', 'const stamp = null;'], ['src/lib/user-todos-row.js', 'const stamp = item ? decidedStamp(item, { t }) : null;', 'const stamp = null;']]); } catch (e) { NO_STAMP_ERR = String(e && e.message || e).split('\n')[0]; }

// ── throwaway server in a worktree (the tree's src/ + built public/ + data/bin — the CLIs the stub runs) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// A MUTANT IS SERVED BY THE HUB ITSELF, on the real bundle's road (主开发 2026-11-20 08:18Z: minified, the two mutant boots
// still took 8646 ms and 8912 ms on the box against 2478–2894 ms for the real bundle's cold boots). It was handed to Chrome
// through the debugging door: Fetch.fulfillRequest carrying the whole 17 MB bundle as one base64 message, with headers of
// the suite's own (no charset, no-store), never the server's. Now each mutant is a file in the throwaway tree's public/,
// and the page's /bundle.js request is CONTINUED to it (Fetch.continueRequest's url — the page never sees it): the same
// server, express.static's own headers, the same network road as the real bundle. Its name holds no «bundle.js», so the
// door's pattern never pauses it a second time.
const servedMutant = (key, bundle, name) => { const file = `/vs-mut-${key}.js`; fs.writeFileSync(path.join(wt, 'public', file.slice(1)), bundle); return { bundle, file, name }; };
// ROUND 7 — THE SERVER HALF'S STAND-IN (until int-C): this tree's vault-run door files no `facts` (lane vault-agent-own r20's
// cardFactsOf) and no `late` mark (its r20b): the SCRATCH COPY's door hands the run card the facts the suite wrote (R7_FACTS)
// and, while R7_LATE exists, keeps a card nobody answered OPEN at its 60 s, marked `late` (its expiresAt + 24 h) — the agent's
// command refused all the same. ROUND 11 (the train ran these legs on its own door's facts — «Session 1», the entry's label —
// and read them as red): on a door that HAS cardFactsOf the stand-in swaps the leg's facts (R7_FACTS, the producer's — the
// generated legs fixture) in for the door's own while R7_FACTS exists, and settles in the ruled shape (R9_RULED); its own late
// mark is real and left alone. With no R7_FACTS the door's own facts file (⑩'s producer leg)
const R7_FACTS = path.join(stubDir, 'r7-facts.json'), R7_LATE = path.join(stubDir, 'r7-late');
// ROUND 9: while R9_RULED exists the scratch door settles the next card it settles in THE RULED SHAPE written there ({by, fact} —
// vault-agent-own r24's late allow / lock settles, which this tree's door cannot make) — the ruled words LOOKED at and shot
const R9_RULED = path.join(stubDir, 'r9-ruled.json');
{
  const f = path.join(wt, 'src', 'server', 'vault-run-door.js');
  let d = fs.readFileSync(f, 'utf8');
  const OPEN = "why === 'gone' ? 'ask-over' : outcome === 'changed' ? 'ask-changed' : outcome; if (it && it.status === 'open') {";   // the RUN card's settle (its 'expired')
  const RULED = `if (it && it.status === 'open' && require('fs').existsSync(${JSON.stringify(R9_RULED)})) { const rl = JSON.parse(require('fs').readFileSync(${JSON.stringify(R9_RULED)}, 'utf8')); userTodos.resolveAnswered([it.id], rl.by, { ...rl.fact, ...(rl.fact && rl.fact.decidedBy ? { decidedAt: now() } : {}) }); } else `;
  const LEG_FACTS = `(() => { try { return { facts: JSON.parse(require('fs').readFileSync(${JSON.stringify(R7_FACTS)}, 'utf8')) }; } catch { return null; } })()`;
  if (!/cardFactsOf/.test(d)) {
    const ACT = "action: { type: 'vault-run-ask', askId, always: !!shape.always, tool: String(shape.name || '').slice(0, 40) },";
    if (d.split(ACT).length !== 2 || d.split(OPEN).length !== 2) throw new Error('r7 stand-in: the door\'s anchors moved');
    d = d.replace(ACT, ACT + ` ...(${LEG_FACTS} || {}),`);
    d = d.replace(OPEN, OPEN.replace("if (it && it.status === 'open') {", `if (it && it.status === 'open' && outcome === 'expired' && require('fs').existsSync(${JSON.stringify(R7_LATE)})) { it.action = { ...it.action, late: true, lateAt: now() }; it.expiresAt = now() + 86400e3; userTodos._save(); userTodos._notify(); } else ${RULED}if (it && it.status === 'open') {`));
    console.log('  (r7: the scratch door stands in for the server half — the legs\' facts (the producer\'s), the late mark, the ruled settle)');
  } else {   // r11: the producer's door — the legs' facts swapped in for its own (while R7_FACTS exists), the ruled settle
    const FACTS = '...(facts ? { facts } : {}),';
    if (d.split(FACTS).length !== 2 || d.split(OPEN).length !== 2) throw new Error('r11 stand-in: the producer door\'s anchors moved');
    d = d.replace(FACTS, `...(${LEG_FACTS} || (facts ? { facts } : {})),`);
    d = d.replace(OPEN, OPEN.replace("if (it && it.status === 'open') {", `${RULED}if (it && it.status === 'open') {`));
    console.log('  (r11: the producer\'s door — the legs\' facts swapped in while the leg writes them, the ruled settle; its own late mark)');
  }
  fs.writeFileSync(f, d);
}
const PRODUCER_DOOR = /cardFactsOf/.test(fs.readFileSync(path.join(repo, 'src', 'server', 'vault-run-door.js'), 'utf8'));
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1' }, keepLog: path.join(SHOTS, 'server.log') });
const chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ ...process.env, ...FONT_ENV }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub, the fonts' names inside it
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  for (const d of [chromeDir, fontDir, MUT, MUT2]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
};
process.on('exit', cleanup);
const PENDS = new Map();
armWatchdog({ capMs: 720e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });
await hub.ready();

// ── raw CDP, one connection per page (+ a RED control's bundle through the Fetch domain) ──
const WebSocket = require('ws');
let seq = 0; let mutant = null;
const pageErrors = [];
const WS_SEEN = [];   // round 3: every WebSocket frame a page saw, received AND sent (the wire assert of a pasted value)
// A PICTURE IS OF THE PAGE IN FRONT (主开发 r1125; test-ci-gate §2o): ONE front state for the suite's pages — the page connected last
// is in front (the launch's first tab, then the tab Target.createTarget opened), front() moves it; every picture goes through
// frontShot (its page brought to the front only when it is not there, bounded, one retry said, the front handed back). (② opens page B with Target.createTarget, then A's picture after-two-cards.)
const FS = frontState();
async function connect(target, NAME = 'A') {
  const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => sock.on('open', r));
  const pend = new Map();
  let bundleReq = null, bundleState = 'not requested';   // this page's last /bundle.js request (requestWillBeSent → loadingFinished / loadingFailed)
  // THE BOOT'S PHASES (主开发 08:18Z: where do a mutant boot's eight seconds go?) — each the suite's own clock at the event, from
  // the navigate: the bundle requested, paused at the door, answered, its response, its body done, the DOMContentLoaded
  let ph = {};
  const phases = () => [['request', 'request'], ['paused', 'paused at the door'], ['answered', 'answered'], ['response', 'response'], ['body', 'body done'], ['dcl', 'DOMContentLoaded']].map(([k, w]) => `${w} ${ph[k] != null ? '+' + (ph[k] - ph.t0) : '-'}`).join(' · ');
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); return; }
    if (m.method === 'Network.webSocketFrameReceived' || m.method === 'Network.webSocketFrameSent') WS_SEEN.push(String((m.params.response && m.params.response.payloadData) || ''));
    if (m.method === 'Network.requestWillBeSent' && /\/bundle\.js(\?|$)/.test(m.params.request?.url || '')) { bundleReq = m.params.requestId; bundleState = 'requested'; ph.request ??= Date.now(); }
    else if (m.method === 'Network.responseReceived' && m.params.requestId === bundleReq) ph.response ??= Date.now();
    else if (m.method === 'Network.loadingFinished' && m.params.requestId === bundleReq) { bundleState = `finished (${m.params.encodedDataLength} bytes)`; ph.body ??= Date.now(); }
    else if (m.method === 'Page.domContentEventFired') ph.dcl ??= Date.now();
    else if (m.method === 'Network.loadingFailed' && m.params.requestId === bundleReq) bundleState = `failed: ${m.params.errorText}`;
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
    if (m.method === 'Fetch.requestPaused') {
      const p = m.params, u = new URL(p.request.url);
      if (u.pathname === '/bundle.js') { ph.paused ??= Date.now(); ph.answered ??= Date.now(); }
      if (mutant?.file && u.pathname === '/bundle.js') sock.send(JSON.stringify({ id: ++seq, method: 'Fetch.continueRequest', params: { requestId: p.requestId, url: u.origin + mutant.file } }));
      else sock.send(JSON.stringify({ id: ++seq, method: 'Fetch.continueRequest', params: { requestId: p.requestId } }));
    }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
    sock.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } try { return await evalJs(expr); } catch { return false; } };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
  await cdp('Emulation.setCPUThrottlingRate', { rate: 2 }); // the runner's slower CPU
  const device = async (w, h, { mouse = false } = {}) => {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mouse ? 1 : 2, mobile: !mouse });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: !mouse, maxTouchPoints: mouse ? 1 : 5 });
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: mouse ? 'hover' : 'none' }, { name: 'pointer', value: mouse ? 'fine' : 'coarse' }] });
  };
  // EVERY BOOT ENDS IN A CHECKED VERDICT (主开发 2026-11-20 08:02Z — 2.369.413's proof run 44693475022: the mutant boots of ⓪ and ⑥
  // ran past the 30 s wait on a loaded shard; the wait's false was never looked at and the NEXT expression threw a nameless
  // «app is not defined»). A boot that has no ready app within its bound, or keeps its loading screen, FAILS BY NAME: the
  // page, the bundle it served (the real one or which mutant) and the page's scene (its readyState, the loading screen,
  // whether window.app exists, the bundle request's fate). Every boot prints its time, real and mutant, every run: a bound
  // is moved only on those times, never on a guess. `boundMs` is the control's own (a page that never boots).
  const scene = async () => {
    const page = await evalJs(`({ readyState: document.readyState, loadingScreen: !!document.getElementById('loading-screen'), app: typeof window.app === 'undefined' ? 'none' : (window.app && window.app.ready ? 'ready promise' : 'no ready') })`).catch((e) => ({ unread: String(e.message).slice(0, 80) }));
    return { ...page, bundle: bundleState };
  };
  const load = async ({ boundMs = 30000 } = {}) => {
    const served = mutant?.bundle ? (mutant.name || 'a mutant') : 'the real bundle', t0 = Date.now();
    bundleReq = null; bundleState = 'not requested'; ph = { t0 };
    await cdp('Page.navigate', { url: ORIGIN + '/' });
    const booted = await waitFor('!!(window.app && app.ready)', boundMs);
    if (!booted) { const sc = await scene(); console.log(`    boot ${NAME} (${served}): NO ready app within ${boundMs} ms — ${JSON.stringify(sc)} — phases (ms after the navigate): ${phases()}`); throw new Error(`boot did not finish in ${boundMs / 1000} s on page ${NAME}, bundle ${served} — ${JSON.stringify(sc)}`); }
    const readyMs = Date.now() - t0;
    await evalJs('app.ready.then(() => true)');
    const gone = await waitFor(`!document.getElementById('loading-screen')`, 15000);
    if (!gone) { const sc = await scene(); console.log(`    boot ${NAME} (${served}): the loading screen stayed 15 s after the app was ready — ${JSON.stringify(sc)}`); throw new Error(`the loading screen did not go within 15 s on page ${NAME}, bundle ${served} — ${JSON.stringify(sc)}`); }
    console.log(`    boot ${NAME} (${served}): app ready in ${readyMs} ms, the loading screen gone at ${Date.now() - t0} ms — phases (ms after the navigate): ${phases()} · app ready +${readyMs} · bundle ${bundleState}`);
    // 主开发 r14403 (3b), a speed unit of the heavy tier: the fixed 900 ms that followed every boot is gone — the fact it could stand for
    // is the boot restore's end, and the loading screen goes AT that end (src/lib/layout.js, B-c87d: «the restore ended — the splash
    // goes now; an open from here is the person's»), which this load already waits for. MEASURED (the never-lined probe b862f479e, the
    // kit's run b862f479e-20261220195251-box): at all 41 boots the restore had ended when the loading screen went, and in the 2 s after
    // it no window, dialog, chat view or toast changed — nothing settles in that time
  };
  const key = target.id || target.targetId || target.webSocketDebuggerUrl, bring = () => cdp('Page.bringToFront');
  becameFront(FS, key, bring);
  const shot = async (name) => { try { const r = await frontShot(FS, key, bring, () => cdp('Page.captureScreenshot', { format: 'png' }), { name: `the picture ${name}` }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch { } };
  // A REAL PRESS = measure and press as ONE act (scratch.mjs realClicker's shape — 2.369.358): the target measured WHERE IT
  // STANDS (scrolled only when it is not wholly in view — a press that scrolls its own target moves it under the pointer, and
  // the press arm rightly refuses that: measured here, a second 'center' scroll moved a centred Approve by 40 px), the pointer
  // moved there, what is UNDER it asked, pressed only if it is the target (one re-aim when it moved between the two)
  const RC = SCR.realClicker({ evalJs, cdp });   // B-4f03: THE door — scrolled only when not wholly in view (scroll: 'if-needed')
  const realClick = (sel) => RC(sel, { scroll: 'if-needed' });
  /** THE PERSON'S PRESS: the target brought into view, a rest past the press arm's ARM_MS (a button that just MOVED under the
   *  pointer answers nothing — the arm's law), then ONE real press where it stands → {pressed, toast, miss} */
  const restThenPress = async (sel) => {
    await evalJs(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); true`); await sleep(1500);
    const ARM = `(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; return { since: b._armSince == null ? null : Math.round(performance.now() - b._armSince), armTop: b._armTop == null ? null : Math.round(b._armTop * 10) / 10, top: Math.round(b.getBoundingClientRect().top * 10) / 10, scroll: Math.round((b.closest('.chat-message-list') || document.scrollingElement).scrollTop) }; })()`;
    const before = await evalJs(ARM);
    const pressed = await realClick(sel);
    const after = await evalJs(ARM);
    const miss = pressed ? null : await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return 'gone'; const q = e.getBoundingClientRect(); const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { w: q.width, h: q.height, top: q.top, hit: h ? h.tagName + '.' + String(h.className).slice(0, 60) : null }; })()`);
    await sleep(700);
    const toast = await evalJs(`[...document.querySelectorAll('.global-toast, .toast')].map((x) => x.textContent).join(' | ')`);
    return { pressed, toast, miss, before, after };
  };
  return { cdp, evalJs, waitFor, device, load, shot, realClick, restThenPress, front: async () => { await bring(); becameFront(FS, key, bring); }, close: () => { try { sock.close(); } catch { } } };
}

const targets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).filter((x) => x.type === 'page');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await targets())[0]; } catch { } if (!target) await sleep(250); }
if (!target) { console.log('✗ chrome never exposed a CDP page target'); process.exit(1); }
const A = await connect(target, 'A');

// ── the conversation (a stub claude behind the real chat-wrapper) and its turns ──
const hubWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const frames = [];
await new Promise((r) => hubWs.on('open', r)); hubWs.on('message', (d) => { try { frames.push(String(d)); } catch { } });
hubWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId: 'wk-ops' }));
let SID = null; for (let i = 0; i < 100 && !SID; i++) { const f = frames.map((x) => { try { return JSON.parse(x); } catch { return null; } }).find((m) => m?.type === 'created' && m.reqId === 'wk-ops'); if (f) SID = f.sessionId; else await sleep(150); }
const say = (text) => hubWs.send(JSON.stringify({ type: 'chat-input', sessionId: SID, text }));
const api = async () => (await (await fetch(`${ORIGIN}/api/user-todos`)).json()).todos;
const wakeItems = async () => { const t = await api(); return { open: t.open.filter((i) => i.action && i.action.type === 'channel-watch-request'), resolved: t.resolved.filter((i) => i.action && i.action.type === 'channel-watch-request') }; };
const cliLog = () => { try { return fs.readFileSync(path.join(stubDir, 'cli.log'), 'utf8'); } catch { return ''; } };
const logHas = async (re, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(cliLog())) return true; await sleep(150); } return re.test(cliLog()); };
const until = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(150); } return fn(); };
const CHAT = (sid) => `[...app.wm.windows.values()].find((w) => w.type === 'chat' && app.sessions.get(w.id)?.sessionId === ${JSON.stringify(sid)})`;
const VIEW = `(() => { for (const v of app.sessions?.values?.() || []) if (v && v._needsCards && v._messageList?.isConnected) return v; return null; })()`;
const openChat = (P) => P.evalJs(`(() => { if (!${CHAT(SID)}) app.attachSession(${JSON.stringify(SID)}, 'ops watch', ${JSON.stringify(WORK)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
/** the card of item `id` in a page: where it sits, its state, its verbs (word + icon + size), its record line */
const CARD = (id) => `(() => { const c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c) return null; const host = c.closest('.chat-msg'); const raw = host && host._rawMsg;
  const btn = (sel) => { const b = c.querySelector(sel); if (!b || !b.offsetParent) return null; const r = b.getBoundingClientRect(); return { word: (b.textContent || '').trim(), icon: !!b.querySelector('.ut-decide-ico svg'), w: Math.round(r.width), h: Math.round(r.height) }; };
  return { open: c.classList.contains('cn-open'), done: c.classList.contains('cn-done'), fold: c.classList.contains('cn-fold'), wait: c.classList.contains('cn-wait'), tag: c.__wkTag || null,
    hostCmd: raw && raw.content && raw.content[0] && raw.content[0].input ? String(raw.content[0].input.command || '') : '', text: (c.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 300),
    approve: btn('.ut-action-proposal[data-answer="approve"]'), deny: btn('.ut-action-proposal[data-answer="reject"]'), buttons: [...c.querySelectorAll('button')].filter((x) => x.offsetParent && !x.classList.contains('cn-line')).length,
    verbs: [...c.querySelectorAll('button')].filter((x) => x.offsetParent && !x.classList.contains('cn-line')).map((x) => ((x.textContent || '').trim() + (x.dataset.label ? ' ' + x.dataset.label : '')).trim().slice(0, 24)),
    closers: [...c.querySelectorAll('.ut-done, .ut-dismiss, .ut-reopen')].filter((x) => x.offsetParent).length,
    line: (c.querySelector('.cn-line')?.textContent || '').trim() }; })()`;
/** the clock words a decision at `ts` reads on THIS page (its timezone): «09:41» */
const hm = (P, ts) => P.evalJs(`(() => { const d = new Date(${Number(ts) || 0}); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); })()`);
const T0 = Date.now();
let Bp = null;
const lap = async (what) => { const bw = Bp ? await Bp.evalJs(`document.visibilityState + ' · ' + [...app.wm.windows.values()].length + ' windows'`).catch(() => '?') : '-'; console.log(`  (${what} at ${((Date.now() - T0) / 1000).toFixed(1)} s · page B ${bw})`); };

try {
  // setup: the owner lets the agent SEE both «Ops room» chats (the Reach dialog's own route — a visible row each)
  await sleep(600); say('hello');
  const env = await until(() => { try { return JSON.parse(fs.readFileSync(path.join(stubDir, 'env.json'), 'utf8')); } catch { return null; } });
  await A.device(1280, 800, { mouse: true }); await A.load();
  {
    // (4) THE BOOT'S OWN CONTROL: a bundle that throws at its first line — the page truly never boots — is red BY THE BOOT'S
    // NAME with its scene (never a nameless error from the next expression); its planted throw is not one of the product's
    // (taken back out of «no page threw»); then the real bundle boots again
    const errs0 = pageErrors.length;
    mutant = servedMutant('never-boots', Buffer.from("throw new Error('vs-boot-control: this bundle never boots');\n"), 'the NEVER-BOOTS control');
    let msg = '';
    try { await A.load({ boundMs: 5000 }); } catch (e) { msg = String(e && e.message || e); } finally { mutant = null; }
    const planted = pageErrors.splice(errs0).filter((x) => !/vs-boot-control/.test(x));
    pageErrors.push(...planted);
    check(`CONTROL (the boot's verdict): a page that never boots is red BY NAME with its scene — «${msg.slice(0, 160)}»`, gateOf(/^boot did not finish in 5 s on page A, bundle the NEVER-BOOTS control — /.test(msg)) && gateOf(/"readyState"/.test(msg)) && gateOf(/"loadingScreen":true/.test(msg)) && gateOf(/"app":"none"/.test(msg)) && verdictOf(/"bundle":"/.test(msg)), msg);
    await A.load();
  }
  for (const conv of [POLL, PUSH]) {
    let r = null;
    for (let i = 0; i < 80 && !(r && r.status === 200); i++) { r = await A.evalJs(`fetch('/api/channels/${conv}/reach', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ principal: { kind: 'agent', id: ${JSON.stringify(env && env.sid)} }, level: 'visible' }) }).then((r) => ({ status: r.status }))`); if (!r || r.status !== 200) await sleep(250); }
    if (!r || r.status !== 200) console.log(`  (setup: the reach write for ${conv} answered ${JSON.stringify(r)})`);
  }
  check('setup: the stub conversation runs behind the real wrapper with its own session token (vsst_) — the agent the hub knows', !!env && gateOf(/^vsst_/.test(String(env.token || ''))) && !!SID, env && { sid: env.sid, token: String(env.token || '').slice(0, 5) });

  console.log('⓪b EVERY WRITER OF A WAKE WATCH ASKS THE PERSON VERDICT (round 2) — the watchers doors on the real hub');
  try {
    const V = { Authorization: 'Bearer ' + (env && env.token) };
    const me = { kind: 'agent', id: env && env.sid };
    const WAKE = { principal: me, notify: 'wake', delivery: 'wake', mode: 'all', dailyWakeCap: 3 };
    const NEXT = { principal: me, notify: 'wake', delivery: 'next-turn', mode: 'all' };   // (no origin 'agent': clearing it must not leave the user's removal mark)
    const send = async (method, p, body, headers = {}) => { const r = await fetch(ORIGIN + p, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, code: j && j.code, id: j && j.grain && j.grain.id }; };
    const undo = async (r, method, p, body) => { if (r.status === 200) await send(method, p, body, { 'Sec-Fetch-Site': 'same-origin' }); };   // the base wrote it: take it back at once (a wake row wakes)
    const w = {};
    w.conv = await send('PUT', `/api/channels/${POLL}/watchers`, { watchers: [WAKE] }, V); await undo(w.conv, 'PUT', `/api/channels/${POLL}/watchers`, { watchers: [] });
    w.bare = await send('PUT', `/api/channels/${POLL}/watchers`, { watchers: [WAKE] }); await undo(w.bare, 'PUT', `/api/channels/${POLL}/watchers`, { watchers: [] });
    w.acct = await send('PUT', '/api/channels/adapters/fake-poll/watchers', { watchers: [WAKE] }, V); await undo(w.acct, 'PUT', '/api/channels/adapters/fake-poll/watchers', { watchers: [] });
    w.assign = await send('PUT', `/api/channels/${POLL}/assignment`, { assignment: { principal: me, authority: 'draft' } }, V); await undo(w.assign, 'PUT', `/api/channels/${POLL}/assignment`, { assignment: null });
    w.rule = await send('POST', '/api/channels/adapters/fake-poll/patterns', { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [], watchers: [WAKE] }, V);
    if (w.rule.status === 200 && w.rule.id) await fetch(`${ORIGIN}/api/channels/adapters/fake-poll/patterns/${w.rule.id}`, { method: 'DELETE', headers: { 'Sec-Fetch-Site': 'same-origin' } });
    console.log('  (the doors answered: ' + JSON.stringify(w) + ')');
    check('a WAKE row from the agent\'s own vsst_ (its real token) on the watchers doors — a conversation, the account, a rule written with its lists, a pre-split assignment ⇒ 403 human_only; a bare write ⇒ 403 cross_site (on the base: written, a billed wake with no click)', w.conv.status === 403 && w.conv.code === 'human_only' && w.acct.code === 'human_only' && w.rule.code === 'human_only' && w.assign.code === 'human_only' && w.bare.status === 403 && w.bare.code === 'cross_site', w);
    const baseOf = () => grainBase(async (q) => (await fetch(ORIGIN + q)).json(), `/api/channels/${POLL}/watchers`);   // row B-708a: a list that gives is saved over the one it was read from
    const nt = await send('PUT', `/api/channels/${POLL}/watchers`, { base: await baseOf(), watchers: [NEXT] }, V);
    const cleared = await send('PUT', `/api/channels/${POLL}/watchers`, { watchers: [] }, V);
    say('now do:watchnt'); await logHas(/### watchnt 0 rc=/);
    const ntOut = (cliLog().split('### watchnt 0')[1] || '').split('###')[0];
    const mine = await (await fetch(ORIGIN + '/api/agent/channels/watches', { headers: V })).json().catch(() => null);
    say('now do:unwatchnt'); await logHas(/### unwatchnt 0 rc=/);
    check(`…an agent's NON-wake write stays as it is: a next-turn row on the same door ⇒ ${nt.status} (a removal ⇒ ${cleared.status}); its own CLI road (\`watch --mode next-turn --keyword outage\`) sets it at once`, nt.status === 200 && cleared.status === 200 && gateOf(/ rc=0/.test(cliLog().split('### watchnt 0')[1] || '')) && verdictOf(/next turn|next-turn/.test(JSON.stringify(mine))), { nt, cleared, ntOut: ntOut.trim().slice(0, 200), mine: JSON.stringify(mine).slice(0, 300) });
    const page = await A.evalJs(`(async () => { const p = '/api/channels/${POLL}/watchers'; const put = (rows, base) => fetch(p, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ watchers: rows, base }) }).then((r) => r.status); const a = await put([${JSON.stringify(WAKE)}], ${JSON.stringify(await baseOf())}); const b = await put([]); return { wrote: a, cleared: b }; })()`);
    check(`…this instance's own page (the owner's Notify…) writes the wake (${page.wrote}) and takes it back (${page.cleared})`, page.wrote === 200 && page.cleared === 200, page);
  } catch (e) { fail++; console.log('  ✗ ⓪b threw: ' + (e?.message || e)); }
  await lap('⓪b done');

  if (!NO_CARD) check('⓪ the RED CONTROL bundle builds from this source (its anchor is the chain\'s line)', false, NO_CARD_ERR);
  else try {
    console.log('⓪ RED CONTROL FIRST — userW\'s chat (no needs cards): the agent files its wake request, the chat says nothing');
    mutant = servedMutant('no-card', NO_CARD, 'the NO_CARD mutant');
    await A.load(); await openChat(A);
    say('now do:watch2');   // ONE turn, two wake requests (both chats titled «Ops room»)
    await logHas(/### watch2 1 rc=/);
    await until(async () => (await wakeItems()).open.length === 2);
    await A.waitFor(`!!${CHAT(SID)} && document.querySelectorAll('.chat-msg-tool-result').length >= 2`, 15000); await sleep(1500);
    const r = await A.evalJs(`({ cards: document.querySelectorAll('.cn-card').length, approveInChat: !!document.querySelector('.chat-message-list .ut-action-proposal'), open: (app._inboxModel?.todos.open || []).filter((i) => i.action && i.action.type === 'channel-watch-request').length })`);
    await A.shot('before-no-card-1280.png');
    check('RED CONTROL: the base\'s chat — the wake requests are open in the tray, the chat that raised them shows NO card and NO Approve (userW\'s report)', r.cards === 0 && !r.approveInChat && r.open === 2, r);
  } catch (e) { fail++; console.log('  ✗ ⓪ threw: ' + (e?.message || e)); } finally { mutant = null; }
  await lap('⓪ done');

  console.log('① ONE TURN, TWO WAKE REQUESTS of the same words — two cards, two pages; the tray counts each once and keeps its Approve');
  if (!/### watch2 1 rc=/.test(cliLog())) { say('now do:watch2'); await logHas(/### watch2 1 rc=/); }   // ⓪ did not run (its bundle failed)
  const two = await until(async () => { const w = await wakeItems(); return w.open.length === 2 ? w.open : null; });
  // which request is which: the id each `vibespace-channels watch` call printed (its «Filed for you: … (wr-…)» line)
  const printed = (j) => ((/### watch2 \d rc=/.test(cliLog()) ? cliLog().split('### watch2 ' + j + ' rc=')[1] || '' : '').split('###')[0].match(/\((wr-[^)]+)\)/) || [])[1] || null;
  const wrPoll = (two || []).find((i) => i.action.id === printed(0)), wrPush = (two || []).find((i) => i.action.id === printed(1));
  check(`two open wake requests with the SAME words («${two && two[0] && two[0].text}») — two items, one per request (identity 'id')`, !!two && two.length === 2 && two[0].text === two[1].text && two[0].id !== two[1].id && !!wrPoll && !!wrPush && wrPoll.id !== wrPush.id, (two || []).map((i) => [i.id, i.action.id, i.text]));
  fs.writeFileSync(path.join(stubDir, 'wr-id'), wrPoll ? wrPoll.action.id : '');
  await A.load(); await openChat(A);
  await A.cdp('Target.createTarget', { url: 'about:blank' }).catch(() => null);
  let tB = null; for (let i = 0; i < 40 && !tB; i++) { tB = (await targets()).find((x) => x.id !== target.id); if (!tB) await sleep(150); }
  const B = await connect(tB, 'B'); Bp = B;
  await B.device(1280, 800, { mouse: true }); await B.load(); await openChat(B);
  for (const P of [A, B]) await P.waitFor(`document.querySelectorAll('.cn-card[data-item="${wrPoll && wrPoll.id}"], .cn-card[data-item="${wrPush && wrPush.id}"]').length === 2`, 15000);
  const cA = { poll: await A.evalJs(CARD(wrPoll && wrPoll.id)), push: await A.evalJs(CARD(wrPush && wrPush.id)) };
  const cB = { poll: await B.evalJs(CARD(wrPoll && wrPoll.id)), push: await B.evalJs(CARD(wrPush && wrPush.id)) };
  check('…TWO cards in the asking chat on BOTH pages, each in the tool card that ran ITS `vibespace-channels watch` (never one merged card)', !!cA.poll && !!cA.push && !!cB.poll && !!cB.push && gateOf(/vibespace-channels watch fake-poll/.test(cA.poll.hostCmd)) && verdictOf(/vibespace-channels watch fake-push/.test(cA.push.hostCmd)), { cA, cB });
  check('…the newest open (its Approve / Deny), the older a folded row of the accordion — both their own card', !!cA.push && gateOf(cA.push.open) && !cA.push.fold && !!cA.poll && verdictOf(cA.poll.fold), { push: cA.push && { open: cA.push.open, fold: cA.push.fold }, poll: cA.poll && { fold: cA.poll.fold } });
  check(`…Approve ✓ / Deny ✕ — an icon AND its word, ≥ 24 px at a desk (Approve ${cA.push?.approve?.w}×${cA.push?.approve?.h}, Deny ${cA.push?.deny?.w}×${cA.push?.deny?.h})`, !!cA.push?.approve && !!cA.push?.deny && gateOf(cA.push.approve.icon) && gateOf(cA.push.deny.icon) && cA.push.approve.word === 'Approve' && cA.push.deny.word === 'Deny' && cA.push.approve.w >= 24 && cA.push.approve.h >= 24 && cA.push.deny.w >= 24 && cA.push.deny.h >= 24, cA.push);
  check('…the card says who asks and what Approve writes: «… asks to be woken by Ops room» + a billed turn + the agent\'s reason', !!cA.push && gateOf(/asks to be woken by Ops room/.test(cA.push.text)) && gateOf(/a billed turn/.test(cA.push.text)) && verdictOf(/so I can open an incident/.test(cA.push.text)), cA.push && cA.push.text);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${wrPush && wrPush.id}"]').scrollIntoView({ block: 'center' })`); await sleep(400);
  await A.shot('after-two-cards-1280.png');
  // R4 — THE TRAY UNCHANGED: each request counted ONCE, its row keeps its own Approve (the mini tray / the For-you window)
  const tray = await A.evalJs(`(() => { const open = (app._inboxModel?.todos.open || []); const ids = open.map((i) => i.id); return { n: open.length, poll: ids.filter((x) => x === ${JSON.stringify(wrPoll && wrPoll.id)}).length, push: ids.filter((x) => x === ${JSON.stringify(wrPush && wrPush.id)}).length, chip: (document.querySelector('.cn-card[data-item="${wrPush && wrPush.id}"]')?.closest('.window')?.querySelector('.chat-attn-dock .cad-count')?.textContent || '').trim() }; })()`); // (lane needs-card-tail r13: the status bar's «waiting for you» chip moved into the chat's attention dock in r10 — its head says the count)
  check(`R4 (the control): the For-you store the tray counts holds each request ONCE (${tray.poll} + ${tray.push} of ${tray.n} open); the chat's strip head «${tray.chip}»`, tray.poll === 1 && tray.push === 1 && tray.n === 2 && tray.chip === 'waiting for you · 2 approvals', tray);
  await B.evalJs(`app.openInbox({ itemId: ${JSON.stringify(wrPoll && wrPoll.id)} }); true`);
  await B.waitFor(`!!document.querySelector('.iw-item .iw-act[data-act="proposal-approve"]')`, 10000);
  const win = await B.evalJs(`(() => { const a = document.querySelector('.iw-item .iw-act[data-act="proposal-approve"]'), d = document.querySelector('.iw-item .iw-act[data-act="proposal-reject"]'); return { approve: !!a && a.offsetParent !== null, deny: !!d && d.offsetParent !== null, denyWord: d ? (d.textContent || '').trim() : null, acts: [...document.querySelectorAll('.iw-item .iw-act')].filter((x) => x.offsetParent).map((x) => x.dataset.act), title: (document.querySelector('.iw-item .iw-title')?.textContent || '').trim() }; })()`);
  check('R4: the For-you window\'s row for the same request keeps its own Approve — the tray door is unchanged', gateOf(win.approve) && gateOf(win.deny) && verdictOf(/asks to be woken by Ops room/.test(win.title)), win);
  check(`round 2: …and there too a decision row has TWO verbs — Approve / «${win.denyWord}», no Mark done / Dismiss (${JSON.stringify(win.acts)})`, win.denyWord === 'Deny' && !win.acts.includes('done') && !win.acts.includes('dismiss'), win);
  await B.evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'inbox') app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  // …and on a phone (B at 375 touch for one look — then back to its desk)
  await B.device(375, 812); await B.load();
  await B.waitFor(`document.documentElement.dataset.vc === 'compact'`, 8000);
  await B.evalJs(`app.phoneHome?.hide?.(); true`).catch(() => null); await openChat(B);
  await B.waitFor(`!!document.querySelector('.cn-card[data-item="${wrPush && wrPush.id}"] .ut-action-proposal[data-answer="approve"]')`, 12000);
  await B.evalJs(`document.querySelector('.cn-card[data-item="${wrPush && wrPush.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
  const ph = await B.evalJs(CARD(wrPush && wrPush.id));
  await B.shot('after-card-phone-375.png'); await B.shot('r2-phone-decision-row-375.png');
  check(`…on a phone (375 touch): Approve ${ph?.approve?.w}×${ph?.approve?.h}, Deny ${ph?.deny?.w}×${ph?.deny?.h} — every target ≥ 44 × 44`, !!ph?.approve && !!ph?.deny && ph.approve.w >= 44 && ph.approve.h >= 44 && ph.deny.w >= 44 && ph.deny.h >= 44, ph);
  // ROUND 2: A DECISION ROW HAS TWO VERBS — what ends it is Approve / Deny and nothing else (no ✓ Mark done / ✕ Dismiss)
  const NOT_AN_END = /^(⤢|↗)/;   // a door that opens it elsewhere (the For-you window) — never closes it
  check(`round 2, the PHONE: the decision row's verbs are ${JSON.stringify(ph?.verbs)} — the two that end it are Approve / Deny, nothing else (${ph?.closers} ✓ / ✕ drawn)`, !!ph && ph.closers === 0 && ph.verbs.filter((v) => !NOT_AN_END.test(v)).join('|') === 'Approve|Deny', ph && { verbs: ph.verbs, closers: ph.closers });
  // ①c — NO OTHER CLOSER. The phone first, while it is a phone: a ✓ beside Approve / Deny, if one is drawn, is PRESSED — what it
  // does is the finding (on the base it was a silent Deny: the request denied, the record «✓ done»)
  console.log('①c A DECISION ROW HAS NO OTHER CLOSER (round 2) — the phone\'s ✓, the tray\'s «Mark all seen», a scripted close');
  const tick = `.cn-card[data-item="${wrPush && wrPush.id}"] .ut-done`;
  await B.front();
  const hasTick = await B.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(tick)}); return !!b && !!b.offsetParent; })()`);
  const tickPress = hasTick ? await B.restThenPress(tick) : null;
  await sleep(hasTick ? 1200 : 200);
  const afterTick = { item: ((await api()).resolved.find((i) => i.id === (wrPush && wrPush.id)) || null), card: await B.evalJs(CARD(wrPush && wrPush.id)) };
  afterTick.open = (await wakeItems()).open.some((i) => i.id === (wrPush && wrPush.id));
  await B.shot('r2-phone-after-press-375.png');
  check(`the phone: no ✓ Mark done to press beside Approve / Deny — the request is still open, its card still has its two verbs${hasTick ? ` (the base: the press ${tickPress && tickPress.pressed ? 'resolved it «' + (afterTick.item && afterTick.item.resolvedBy) + '» — the record reads «' + (afterTick.card && afterTick.card.line) + '», toast «' + (tickPress && tickPress.toast) + '»' : 'missed'})` : ''}`, !hasTick && gateOf(afterTick.open) && !!afterTick.card && !!afterTick.card.approve, { hasTick, tickPress, item: afterTick.item && { status: afterTick.item.status, by: afterTick.item.resolvedBy }, line: afterTick.card && afterTick.card.line });
  await B.device(1280, 800, { mouse: true }); await B.load(); await openChat(B);
  await B.waitFor(`!!document.querySelector('.cn-card[data-item="${wrPush && wrPush.id}"]')`, 12000);
  // the tray (page A's For-you popup): both rows Approve / Deny only; «Mark all seen» on their band passes both by
  await A.front();
  await A.evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && !p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); document.getElementById('taskbar-user-todos').click(); return true; })()`);
  await A.waitFor(`!!document.querySelector('#user-todos-popup .ut-item[data-id="${wrPoll && wrPoll.id}"]')`, 8000);
  const ROWV = (id) => `(() => { const r = document.querySelector('#user-todos-popup .ut-item[data-id="${id}"]'); if (!r) return null; return { answers: [...r.querySelectorAll('.ut-action-proposal')].filter((x) => x.offsetParent).map((x) => (x.textContent || '').trim()), closers: [...r.querySelectorAll('.ut-done, .ut-dismiss, .ut-reopen')].filter((x) => x.offsetParent).length }; })()`;
  const tr = { poll: await A.evalJs(ROWV(wrPoll && wrPoll.id)), push: await A.evalJs(ROWV(wrPush && wrPush.id)) };
  await A.shot('r2-tray-decision-rows-1280.png');
  const trOk = (x) => !!x && x.closers === 0 && x.answers.join('|') === 'Approve|Deny';
  check(`the tray: each decision row's verbs are Approve / Deny and no ✓ / ✕ (${JSON.stringify(tr)})`, gateOf(trOk(tr.poll)) && (!tr.push || verdictOf(trOk(tr.push))), tr);
  const seenSel = `#user-todos-popup .ut-band:has(.ut-item[data-id="${wrPoll && wrPoll.id}"]) > .ut-band-bar > .ut-seen-all`;
  const hasSeen = await A.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(seenSel)}); return !!b && !!b.offsetParent; })()`);
  let seenToast = '', seenHow = 'the band\'s «Mark all seen»';
  if (hasSeen) { await A.realClick(seenSel); await sleep(1200); seenToast = await A.evalJs(`[...document.querySelectorAll('.global-toast, .toast')].map((x) => x.textContent).join(' | ')`); }
  else { seenHow = 'its route (the band drew no «Mark all seen»)'; const r = await A.evalJs(`fetch('/api/user-todos/resolve-many', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [${JSON.stringify(wrPoll && wrPoll.id)}, ${JSON.stringify(wrPush && wrPush.id)}], status: 'dismissed' }) }).then((r) => r.json())`); seenToast = JSON.stringify(r); }
  const afterSeen = await wakeItems();
  check(`«Mark all seen» (${seenHow}) passes the decision rows by — «${seenToast.slice(0, 80)}» — they stay until decided (${afterSeen.open.length} open)`, afterSeen.open.length === (afterTick.open ? 2 : 1) && verdictOf(/decisions? left for you/.test(seenToast)), { seenToast, open: afterSeen.open.map((i) => i.id) });
  const scripted = await A.evalJs(`fetch('/api/user-todos/${wrPoll && wrPoll.id}', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'done' }) }).then(async (r) => ({ status: r.status, ...(await r.json().catch(() => ({}))) }))`);
  check(`a scripted close of a decision row (the old ✓'s own route) ⇒ ${scripted.status} ${scripted.code} — said by name, the request still open`, scripted.status === 409 && scripted.code === 'decision_row' && verdictOf((await wakeItems()).open.some((i) => i.id === (wrPoll && wrPoll.id))), scripted);
  await A.evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && !p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`); await sleep(300);
  await lap('① done');

  console.log('② A CLICK IS THE ONLY APPROVAL — on the real hub: tokens, a bare write, the agent itself, a typed «approve»');
  const post = async (headers, p = `/api/channels/reach-requests/${wrPoll && wrPoll.action.id}/approve`) => { const r = await fetch(ORIGIN + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: '{}' }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, code: j && j.code }; };
  const refusals = {
    vsst: await post({ Authorization: 'Bearer ' + (env && env.token) }),
    jbt: await post({ Authorization: 'Bearer jbt_0123456789abcdef' }),
    vsak: await post({ Authorization: 'Bearer vsak_' + 'A'.repeat(43) }),
    bare: await post({}),
    agentRoute: await post({ Authorization: 'Bearer ' + (env && env.token) }, `/api/agent/channels/reach-requests/${wrPoll && wrPoll.action.id}/approve`),
  };
  check('the agent\'s own vsst_ (its real token), a job\'s jbt_, an automation key\'s vsak_ ⇒ 403 human_only; a bare write (no browser) ⇒ 403 cross_site; an agent-side twin of the route ⇒ no such door', refusals.vsst.status === 403 && refusals.vsst.code === 'human_only' && refusals.jbt.code === 'human_only' && refusals.vsak.code === 'human_only' && refusals.bare.status === 403 && refusals.bare.code === 'cross_site' && refusals.agentRoute.status >= 400 && refusals.agentRoute.status !== 200, refusals);
  say('now do:selfapprove');
  await logHas(/### selfapprove 0 rc=/);
  const self = (cliLog().split('### selfapprove 0')[1] || '').split('###')[0];
  check('the AGENT itself — its Bash POSTs the approve with its own token, its text says «approve» ⇒ the person\'s route answers 403 human_only, the agent-side twin is no door', gateOf(/channels 403 human_only/.test(self)) && verdictOf(/agent [45]\d\d/.test(self)), self.trim());
  say('approve');   // the OWNER typing «approve» to the agent — words, never a decision
  await sleep(2500);
  const still = await wakeItems();
  check('…and the owner typing «approve» in the chat decides nothing — both requests still open, both cards still with their buttons', still.open.length === 2 && !!(await A.evalJs(CARD(wrPush && wrPush.id)))?.approve, still.open.map((i) => i.id));
  await lap('② done');

  console.log('③ THE FALSE BRANCH — a page whose role may not decide (no role has it today: the registry\'s deferred viewer row)');
  const wait = await A.evalJs(`(async () => { const v = ${VIEW}; v._needsCards._role = () => 'viewer'; v._needsCards.render(); await new Promise((r) => setTimeout(r, 300)); return null; })()`).then(() => A.evalJs(CARD(wrPush && wrPush.id)));
  await A.shot('waiting-owner-1280.png');
  check('the card reads «waiting for the owner — answer it in the conversation or in For you» with NO button', !!wait && gateOf(wait.wait) && wait.buttons === 0 && verdictOf(/waiting for the owner — answer it in the conversation or in For you/.test(wait.text)), wait);
  const back = await A.evalJs(`(async () => { const v = ${VIEW}; v._needsCards._role = () => 'owner'; v._needsCards.render(); await new Promise((r) => setTimeout(r, 300)); return null; })()`).then(() => A.evalJs(CARD(wrPush && wrPush.id)));
  check('…the owner\'s role back ⇒ Approve / Deny back (the owner decides from every view they open)', !!back && !back.wait && !!back.approve && !!back.deny, back);
  await lap('③ done');

  console.log('④ APPROVE ON THE CARD (page A) ⇒ the hub approves exactly that request; page B\'s card patched in place');
  await A.front();
  const pr = await A.restThenPress(`.cn-card[data-item="${wrPush && wrPush.id}"] .ut-action-proposal[data-answer="approve"]`);
  const pressed = pr.pressed;
  const pushDone = await until(async () => (await wakeItems()).resolved.find((i) => i.id === (wrPush && wrPush.id)));
  // pass 3 (store-writer follow-up): the decision is APPLIED at once (the hub's list says resolved), but its toast comes with
  // the press's ANSWER, which follows the store writer's durable write — a toast read 700 ms after the press may be EMPTY,
  // and «no Undo» on an empty toast is no check at all: the toast itself is waited for, bounded, then judged
  const toastOf = async (P, seen) => { if (seen) return seen; for (let i = 0; i < 100; i++) { const t = await P.evalJs(`[...document.querySelectorAll('.global-toast, .toast')].map((x) => x.textContent).join(' | ')`); if (t) return t; await sleep(150); } return ''; };
  const prToast = await toastOf(A, pr.toast);
  check('a real click on the card\'s Approve ⇒ the hub resolved THAT request `allowed` (the other still open)', gateOf(pressed) && !!pushDone && pushDone.resolvedBy === 'allowed' && verdictOf((await wakeItems()).open.some((i) => i.id === (wrPoll && wrPoll.id))), { pr, pushDone: pushDone && { by: pushDone.resolvedBy } });
  check(`round 2: a decision is final — its toast (waited for, bound 15 s) offers no Undo («${prToast}»); the record carries the person verdict's mark`, !!prToast && !/Undo/.test(prToast) && !!pushDone && !!pushDone.resolvedFact && pushDone.resolvedFact.decidedBy === 'person', { toast: pr.toast, fact: pushDone && pushDone.resolvedFact });
  const watches = await (await fetch(ORIGIN + '/api/agent/channels/watches', { headers: { Authorization: 'Bearer ' + (env && env.token) } })).json().catch(() => null);
  const wake = ((watches && watches.watches) || []).find((w) => /fake-push-ops/.test(JSON.stringify(w)));
  check('…the wake proceeds: the agent\'s own watch list now holds exactly what the card said — a WAKE on the Slack-like «Ops room» (and nothing on the other)', !!wake && gateOf(/wake/.test(JSON.stringify(wake))) && !((watches && watches.watches) || []).some((w) => /fake-poll-ops/.test(JSON.stringify(w))), watches);
  const stampPush = 'approved by you · ' + (await hm(B, pushDone && pushDone.resolvedAt));
  // B (the other client) is READ where it stands, in the back: its For-you store took the decision live (the broadcast — what
  // its tray row and its cards are drawn from). Its windows are not asserted here: a CDP page sent to the back drops its
  // window layout (measured: no window left — the chain's «never assert identity across a front/back switch»); the
  // in-place identity is ⑤'s, on ONE page that never switched
  const bModel = await B.waitFor(`(app._inboxModel?.todos.resolved || []).some((i) => i.id === ${JSON.stringify(wrPush && wrPush.id)} && i.resolvedBy === 'allowed')`, 10000);
  const bRec = await B.evalJs(CARD(wrPush && wrPush.id));
  if (!bRec) console.log('  (page B: ' + JSON.stringify(await B.evalJs(`({ vis: document.visibilityState, wins: [...app.wm.windows.values()].map((w) => w.type + ':' + (app.sessions.get(w.id)?.sessionId || '') + (w.minimized ? ':min' : '')), cards: [...document.querySelectorAll('.cn-card')].map((c) => c.dataset.item + (c.classList.contains('cn-done') ? ':done' : '')), msgs: document.querySelectorAll('.chat-message-list .chat-msg').length, resolved: (app._inboxModel?.todos.resolved || []).map((i) => i.id).slice(0, 5) })`)) + ')');
  check(`page B (the other client, in the back): its For-you store took the decision live — the item resolved \`allowed\` (what its tray row and its card are drawn from)${bRec ? `; its card reads «${bRec.line.slice(0, 40)}»` : ''}`, !!bModel && (!bRec || (gateOf(bRec.done) && verdictOf(bRec.line.includes(stampPush)))), bRec);
  await A.evalJs(`app.openInbox({ itemId: ${JSON.stringify(wrPush && wrPush.id)} }); true`);
  const aWin = await A.waitFor(`[...document.querySelectorAll('.iw-item .iw-meta, .iw-row')].some((e) => (e.textContent || '').includes(${JSON.stringify(stampPush)}))`, 10000);
  check(`page A's For-you window (the tray door) says the same «${stampPush}»`, !!aWin);
  await A.evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'inbox') app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  await lap('④ done');

  console.log('⑤ DENY IN THE TRAY (page A\'s For-you window) ⇒ its card in the chat under it — folded — patched in place');
  await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${wrPoll && wrPoll.id}"]'); if (c) c.__wkTag = 'A-poll'; window.__wkRecsA = [...document.querySelectorAll('.chat-message-list .chat-msg')]; return !!c; })()`);
  await A.evalJs(`app.openInbox({ itemId: ${JSON.stringify(wrPoll && wrPoll.id)} }); true`);
  const winUp = await A.waitFor(`!!document.querySelector('.iw-item .iw-act[data-act="proposal-reject"]')`, 10000);
  await A.shot('tray-deny-before-1280.png');
  if (!winUp) console.log('  (the window: ' + JSON.stringify(await A.evalJs(`({ wins: [...app.wm.windows.values()].map((w) => w.type + (w.minimized ? ':min' : '')), items: document.querySelectorAll('.iw-item').length, acts: [...document.querySelectorAll('.iw-act')].map((b) => b.dataset.act) })`)) + ')');
  const dr = await A.restThenPress('.iw-item .iw-act[data-act="proposal-reject"]');
  const denied = dr.pressed;
  const pollDone = await until(async () => (await wakeItems()).resolved.find((i) => i.id === (wrPoll && wrPoll.id)));
  const drToast = await toastOf(A, dr.toast);   // pass 3: the deny's toast, waited for (its answer follows the durable write)
  check('a real click on Deny in the For-you window ⇒ the hub resolved that request `denied` — its toast (waited for, bound 15 s) offers no Undo', gateOf(denied) && !!pollDone && pollDone.resolvedBy === 'denied' && !!drToast && !/Undo/.test(drToast), { dr, drToast, pollDone: pollDone && pollDone.resolvedBy });
  const stampPoll = 'denied by you · ' + (await hm(A, pollDone && pollDone.resolvedAt));
  await A.waitFor(`document.querySelector('.cn-card[data-item="${wrPoll && wrPoll.id}"]')?.classList.contains('cn-done')`, 10000);
  const aRec = await A.evalJs(CARD(wrPoll && wrPoll.id));
  const keptA = await A.evalJs(`(window.__wkRecsA || []).filter((e) => e.isConnected).length + '/' + (window.__wkRecsA || []).length`);
  const bPoll = await B.evalJs(CARD(wrPoll && wrPoll.id));   // the other page, in the back, follows too
  await A.evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'inbox') app.wm.closeWindow(w.id); return true; })()`); await sleep(400);
  check(`page A: the SAME card element now reads «${stampPoll}» (✕) in the tool card that ran its watch; the transcript was not re-drawn (${keptA} records the same nodes)`, !!aRec && gateOf(aRec.done) && aRec.tag === 'A-poll' && gateOf(aRec.line.includes(stampPoll)) && gateOf(/^✕/.test(aRec.line)) && gateOf(/vibespace-channels watch fake-poll/.test(aRec.hostCmd)) && verdictOf(/^(\d+)\/\1$/.test(keptA)), { aRec, keptA });
  check(`…and page B (the other client) says «${stampPoll}» too`, !!bPoll && gateOf(bPoll.done) && verdictOf(bPoll.line.includes(stampPoll)), bPoll);
  // the shot: the run that holds both records opened (decided cards fold with their run, like any record)
  await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${wrPoll && wrPoll.id}"]'); const h = c && [...document.querySelectorAll('.chat-run-header')].find((x) => x.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); h?.click(); return !!h; })()`); await sleep(600);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${wrPoll && wrPoll.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(300);
  await A.shot('after-decided-records-1280.png');
  await lap('⑤ done');

  console.log('⑤b A DECISION IS FINAL (round 2) — a reopen refused by name; the decided rows carry no ↺ / Reopen');
  const reo = await A.evalJs(`Promise.all([${JSON.stringify(wrPoll && wrPoll.id)}, ${JSON.stringify(wrPush && wrPush.id)}].map((id) => fetch('/api/user-todos/' + id, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'open' }) }).then(async (r) => ({ status: r.status, code: (await r.json().catch(() => ({}))).code }))))`);
  const stillDone = (await wakeItems()).resolved.filter((i) => i.id === (wrPoll && wrPoll.id) || i.id === (wrPush && wrPush.id)).map((i) => i.resolvedBy).sort().join(',');
  check(`reopening a decided request (the old ↺ / the 6 s Undo) ⇒ ${reo.map((x) => x.status + ' ' + x.code).join(', ')} — both records keep «${stillDone}»`, gateOf(reo.every((x) => x.status === 409 && x.code === 'decision_final')) && stillDone === 'allowed,denied', { reo, stillDone });
  await A.evalJs(`app.openInbox({ itemId: ${JSON.stringify(wrPush && wrPush.id)} }); true`);
  await A.waitFor(`!!document.querySelector('.iw-item')`, 8000); await sleep(400);
  const finalActs = await A.evalJs(`[...document.querySelectorAll('.iw-item .iw-act')].filter((x) => x.offsetParent).map((x) => x.dataset.act)`);
  await A.evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'inbox') app.wm.closeWindow(w.id); return true; })()`); await sleep(300);
  check(`the For-you window on a decided request: ${JSON.stringify(finalActs)} — no Reopen`, gateOf(Array.isArray(finalActs)) && !finalActs.includes('reopen') && !finalActs.includes('done'), finalActs);
  await lap('⑤b done');

  console.log('⑥ A RELOAD re-derives both records from the store; never stored twice; the agent never saw the card');
  await A.load(); await openChat(A);
  await A.waitFor(`document.querySelectorAll('.cn-card.cn-done[data-item="${wrPoll && wrPoll.id}"], .cn-card.cn-done[data-item="${wrPush && wrPush.id}"]').length === 2`, 15000);
  const rl = { poll: await A.evalJs(CARD(wrPoll && wrPoll.id)), push: await A.evalJs(CARD(wrPush && wrPush.id)) };
  check('after a reload both records stand where they were filed, with their stamps', !!rl.poll && !!rl.push && gateOf(rl.poll.line.includes(stampPoll)) && gateOf(rl.push.line.includes(stampPush)) && gateOf(/fake-poll/.test(rl.poll.hostCmd)) && verdictOf(/fake-push/.test(rl.push.hostCmd)), rl);
  const t = await api(); const all = [...t.open, ...t.resolved];
  const stored = await A.evalJs(`(() => { let hit = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || ''; if (v.includes(${JSON.stringify(wrPoll && wrPoll.id)}) || v.includes(${JSON.stringify(wrPush && wrPush.id)}) || /approved by you|denied by you/.test(v)) hit.push(k); } return hit; })()`);
  check(`never stored twice: the store holds each item once (${all.filter((i) => i.id === (wrPoll && wrPoll.id)).length}, ${all.filter((i) => i.id === (wrPush && wrPush.id)).length}); the page's storage holds no card (${stored.length} keys)`, all.filter((i) => i.id === (wrPoll && wrPoll.id)).length === 1 && all.filter((i) => i.id === (wrPush && wrPush.id)).length === 1 && stored.length === 0, stored);
  const seen = fs.readFileSync(path.join(stubDir, 'seen.log'), 'utf8');
  const leaked = frames.filter((f) => /approved by you|denied by you|Waiting for you —|waiting for the owner/.test(f));
  check('the agent never saw the card: what reached the conversation holds none of its words (its stdin: the owner\'s own lines only), and no hub frame carried them', !/approved by you|denied by you|Waiting for you|Approve|Deny/.test(seen) && leaked.length === 0, { seen: seen.trim().split('\n'), leaked: leaked.length });
  if (!NO_STAMP) check('⑥ the stamp\'s RED CONTROL bundle builds (its anchors are this lane\'s lines)', false, NO_STAMP_ERR);
  else try {
    mutant = servedMutant('no-stamp', NO_STAMP, 'the NO_STAMP mutant');
    await B.front(); await B.load(); await openChat(B);
    await B.waitFor(`document.querySelectorAll('.cn-card.cn-done').length >= 2`, 15000);
    const red = await B.evalJs(CARD(wrPush && wrPush.id));
    check(`RED CONTROL: the base's record words — «${red && red.line.slice(0, 60)}»: neither who decided nor when`, !!red && gateOf(red.done) && gateOf(/approved · /.test(red.line)) && !/by you/.test(red.line), red);
  } catch (e) { fail++; console.log('  ✗ ⑥ RED threw: ' + (e?.message || e)); } finally { mutant = null; }
  await lap('⑥ done');

  console.log('⑦ ROUND 3 — a pointer hides; a wake ask says its end; the vault\'s request and its run are cards in the asking chat');
  await A.front(); await A.load(); await openChat(A);
  const J3 = (x) => JSON.stringify(x);
  // ⑦a 主开发 r8831 — AN ACCESS REQUEST IS ANSWERED ON ITS ITEM (the owner: «没看到哪里能 approve 这个»; round 3's «a pointer hides»
  // restated): the agent's request (rq-) is a card in the asking chat AND a tray row with the Reach dialog's own two presses — no
  // other closer — and words that say what Approve grants; en and zh, at a desk and a phone width. RED CONTROL: the release's row.
  const ANN = 'fake-poll/fake-poll-announce';
  await A.evalJs(`fetch('/api/channels/${ANN}/reach', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ principal: { kind: 'agent', id: ${J3(env && env.sid)} }, level: 'requestable' }) }).then((r) => r.status)`);
  say('now do:request'); await logHas(/### request 0 rc=/);
  const rqItem = await until(async () => (await api()).open.find((i) => i.action && i.action.type === 'channel-access-request' && i.action.convId === 'fake-poll-announce') || null);
  const RQC = `.cn-card[data-item="${rqItem && rqItem.id}"]`, RQT = `#user-todos-popup .ut-item[data-id="${rqItem && rqItem.id}"]`;
  const LOOK8 = (sel) => `(() => { const c = document.querySelector(${J3(sel)}); if (!c) return null; const cr = c.getBoundingClientRect();
    const b = (q) => { const x = c.querySelector(q); if (!x || !x.offsetParent) return null; const r = x.getBoundingClientRect(); return { word: (x.textContent || '').trim(), w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= cr.left - 0.5 && r.right <= cr.right + 0.5 }; };
    return { approve: b('.ut-action-proposal[data-answer="approve"]'), deny: b('.ut-action-proposal[data-answer="reject"]'), closers: [...c.querySelectorAll('.ut-done, .ut-dismiss, .ut-hide, .ut-reopen')].filter((x) => x.offsetParent).length, folds: [...c.querySelectorAll('.ut-detail-exp')].filter((x) => x.offsetParent).length,
      text: (c.textContent || '').replace(/\\s+/g, ' ').trim(), sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }; })()`;
  const trayAt = (P, open) => P.evalJs(`(() => { const p = document.getElementById('user-todos-popup'); const shown = p && !p.classList.contains('hidden'); if (${open} !== shown) document.getElementById('taskbar-user-todos')?.click(); return true; })()`);
  const WORDS8 = { en: { approve: 'Approve (this session, this conversation)', deny: 'Deny', grant: /lets .+? see this ONE conversation — nothing else; the group defaults are untouched\. Deny tells the agent no\./ },
    zh: { approve: zhSays('Approve (this session, this conversation)'), deny: '拒绝', grant: new RegExp(String(zhLike('Approve (this session, this conversation) lets {agent} see this ONE conversation — nothing else; the group defaults are untouched. Deny tells the agent no. Both presses are on this item; its line opens the conversation.')).slice(1, -1).split('两个按钮')[0]) } };
  const lang0 = await A.evalJs(`localStorage.getItem('vibespace.lang')`);
  const at8 = async (l, phone) => { await A.evalJs(`localStorage.setItem('vibespace.lang', ${J3(l)}); true`); await A.device(phone ? 390 : 1280, phone ? 844 : 800, phone ? {} : { mouse: true }); await A.load(); if (phone) await A.evalJs(`app.phoneHome?.hide?.(); true`).catch(() => null); await openChat(A); await A.waitFor(`!!document.querySelector(${J3(RQC)})`, 15000); await A.evalJs(`document.querySelector(${J3(RQC)})?.scrollIntoView({ block: 'center' }); true`); await sleep(500); };
  for (const l of ['en', 'zh']) for (const phone of [false, true]) {
    const tag = `${l}-${phone ? 390 : 1280}`, w = WORDS8[l], min = phone ? 44 : 24;
    await at8(l, phone);
    const chat = await A.evalJs(LOOK8(RQC)); await A.shot(`r8831-${tag}-chat.png`);
    await trayAt(A, true); await A.waitFor(`!!document.querySelector(${J3(RQT)})`, 8000);
    // a phone's tray is an accordion (lane foryou-honest): a folded row opens in place on its first tap — the person's own road to its presses
    const folded = await A.evalJs(`(() => { const row = document.querySelector(${J3(RQT)}); const ans = row && row.querySelector('.ut-body > .ut-exit-answer'); const f = !!row && !row.classList.contains('ut-open') && (!ans || getComputedStyle(ans).display === 'none'); if (f) row.click(); return f; })()`); await sleep(500);
    await A.evalJs(`document.querySelector(${J3(RQT)})?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
    const tray = await A.evalJs(LOOK8(RQT)); await A.shot(`r8831-${tag}-tray.png`); if (tag === 'zh-390') await A.shot('r8837-zh-390-tray-after.png'); await trayAt(A, false); await sleep(300);
    const times = (o) => (o ? (o.text.match(new RegExp(w.grant.source, 'g')) || []).length : 0);   // r8837: how many times the row says its words
    const good = (o) => !!o && !!o.approve && !!o.deny && o.approve.word === w.approve && o.deny.word === w.deny && o.closers === 0 && o.approve.h >= min && o.deny.h >= min && o.approve.inside && o.deny.inside && !o.sideways && w.grant.test(o.text) && !/Reach dialog|对话框里批准或拒绝/.test(o.text) && times(o) === 1 && o.folds === 0;
    const brief = (o) => (o ? { approve: o.approve, deny: o.deny, closers: o.closers, sideways: o.sideways, grant: w.grant.test(o.text), away: /Reach dialog|对话框里批准或拒绝/.test(o.text), times: times(o), folds: o.folds } : null);
    if (phone) check(`r8831 ⑦a ${tag}: the phone's tray shows the request as a folded row — one tap opens it in place (never away to the conversation)`, folded === true, { folded });
    check(`r8831 ⑦a ${tag}: the access request's card in the asking chat AND its tray row carry «${w.approve}» / «${w.deny}» (≥ ${min} px, inside the row), no other closer, words that say what Approve grants — ONCE, no fold repeating them (r8837) (r8831-${tag}-chat / -tray${phone ? ': the tray row opened' : ''})`, good(chat) && good(tray), { chat: brief(chat), tray: brief(tray) });
  }
  await A.evalJs(lang0 == null ? `localStorage.removeItem('vibespace.lang'); true` : `localStorage.setItem('vibespace.lang', ${J3(lang0)}); true`); await A.device(1280, 800, { mouse: true });
  if (!NO_ON_ITEM) check('⑦a the release row\'s RED CONTROL bundle builds (its anchor is this unit\'s line)', false, NO_ON_ITEM_ERR);
  else try {
    mutant = servedMutant('no-on-item', NO_ON_ITEM, 'the NO_ON_ITEM mutant (the release\'s row)');
    await A.load(); await openChat(A); await A.waitFor(`!!document.querySelector(${J3(RQC)})`, 15000);
    const red = await A.evalJs(LOOK8(RQC)); await A.shot('r8831-red-release-row-1280.png');
    check('RED CONTROL (the release\'s row — an access request not drawn as a proposal): its card offers no Approve / Deny to answer it with', !!red && !red.approve && !red.deny, red);
  } catch (e) { fail++; console.log('  ✗ ⑦a RED threw: ' + (e?.message || e)); } finally { mutant = null; }
  if (!TWICE) check('⑦a the r8837 RED CONTROL bundle builds (its anchor is this unit\'s line)', false, TWICE_ERR);
  else try {
    mutant = servedMutant('twice', TWICE, 'the TWICE mutant (8f9d57096\'s row: its words twice)');
    await at8('zh', true);
    await trayAt(A, true); await A.waitFor(`!!document.querySelector(${J3(RQT)})`, 8000);
    await A.evalJs(`(() => { const row = document.querySelector(${J3(RQT)}); const ans = row && row.querySelector('.ut-body > .ut-exit-answer'); if (row && !row.classList.contains('ut-open') && (!ans || getComputedStyle(ans).display === 'none')) row.click(); return true; })()`); await sleep(500);
    await A.evalJs(`document.querySelector(${J3(RQT)})?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
    const tw = await A.evalJs(LOOK8(RQT)); await A.shot('r8837-zh-390-tray-before.png'); await trayAt(A, false);
    const n2 = tw ? (tw.text.match(new RegExp(WORDS8.zh.grant.source, 'g')) || []).length : 0;
    check(`RED CONTROL (r8837 — 8f9d57096's row): the zh phone tray row says its words ${n2} times, its detail fold drawn (${tw && tw.folds}) (r8837-zh-390-tray-before)`, n2 === 2 && !!tw && tw.folds === 1, { n2, folds: tw && tw.folds });
  } catch (e) { fail++; console.log('  ✗ ⑦a r8837 RED threw: ' + (e?.message || e)); } finally { mutant = null; }
  await A.evalJs(lang0 == null ? `localStorage.removeItem('vibespace.lang'); true` : `localStorage.setItem('vibespace.lang', ${J3(lang0)}); true`); await A.device(1280, 800, { mouse: true });
  await A.load(); await openChat(A); await A.waitFor(`!!document.querySelector(${J3(RQC)})`, 15000);
  // …the press: ONE request decided through the one decide route; the item says what was done and leaves; the Reach dialog's row the same
  const rqPress = await A.restThenPress(`${RQC} .ut-action-proposal[data-answer="approve"]`);
  const rqAfter = await until(async () => ((await api()).resolved || []).find((i) => i.id === (rqItem && rqItem.id)) || null, 8000);
  const stillOpen = (await api()).open.some((i) => i.id === (rqItem && rqItem.id));
  const annView = await (await fetch(`${ORIGIN}/api/channels/${ANN}`)).json().catch(() => ({}));
  const rqReq = ((((annView && annView.conversation) || {}).reach || {}).requests || []).find((r) => r.todoId === (rqItem && rqItem.id)) || null;   // the Reach dialog's own read
  await sleep(600); const rc1 = await A.evalJs(CARD(rqItem && rqItem.id));
  await A.shot('r8831-en-1280-after-approve.png');
  check(`…its press decides it: the toast «${rqPress && rqPress.toast}», the item ${rqAfter && rqAfter.resolvedBy} and out of the open list, the Reach dialog's row ${rqReq && rqReq.status}, the card's record «${rc1 && rc1.line}» (r8831-en-1280-after-approve)`,
    !!rqPress && gateOf(rqPress.pressed) && verdictOf(/Approved — that agent conversation can see this conversation now/.test(rqPress.toast || '')) && !!rqAfter && rqAfter.resolvedBy === 'allowed' && !stillOpen && !!rqReq && rqReq.status === 'approved' && !!rc1 && gateOf(rc1.done) && verdictOf(/approved by you/.test(rc1.line)), { rqPress, rqAfter, rqReq, rc1 });
  await lap('⑦a done');
  // ⑦b A WAKE ASK SAYS ITS END — a new ask on the chat whose earlier ask was denied: «expires in 7 d» on its card; the agent told when
  const pollBy = ((await api()).resolved.find((i) => i.id === (wrPoll && wrPoll.id)) || {}).resolvedBy;
  const wv3 = pollBy === 'denied' ? 'watchpoll' : 'watchpush';
  say('now do:' + wv3); await logHas(new RegExp('### ' + wv3 + ' 0 rc='));
  const nw = await until(async () => (await wakeItems()).open[0] || null);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${nw && nw.id}"]')`, 15000);
  const nc = await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${nw && nw.id}"]'); const m = c && c.querySelector('.ut-meta'); return c ? { text: (m ? m.textContent : '').trim(), metaShown: !!(m && m.offsetParent) } : null; })()`);   // the card's meta line (its age · its end)
  const nwOut = cliLog().split('### ' + wv3 + ' 0 rc=').pop();
  check(`r3 ⑦b: a new wake ask's card says its end — «${((nc && nc.text) || '').match(/expires in [^·]*/) || '—'}» (its meta line: «${nc && nc.text}»)`, !!nc && gateOf(nc.metaShown) && verdictOf(/expires in 7 d/.test(nc.text)), nc);
  const nwOnce = await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${nw && nw.id}"]'); if (!c) return null; return { plan: !!c.querySelector('.ut-proposal-plan'), folds: [...c.querySelectorAll('.ut-detail-exp')].filter((x) => x.offsetParent).length }; })()`);
  check('r8837: the wake request\'s card says its words ONCE — whole above its presses, no detail fold repeating them', !!nwOnce && gateOf(nwOnce.plan) && nwOnce.folds === 0, nwOnce);
  check('…and the agent was told it: «Unanswered, it expires <when> UTC — then you can ask again.»', verdictOf(/Unanswered, it expires \d{4}-\d\d-\d\d \d\d:\d\d UTC — then you can ask again\./.test(nwOut)), nwOut.slice(0, 400));
  if (nw) await A.evalJs(`fetch('/api/channels/reach-requests/${nw.action.id}/deny', { method: 'POST' }).then((r) => r.status)`);   // a wake row wakes — never left standing
  await lap('⑦b done');
  // ⑦c THE VAULT'S TWO ASKS IN THE ASKING CHAT (the owner: «他的索要和使用请求都不在聊天里») — the paste request's FORM card, answered
  // there through the tray's own route; then the run the agent makes with it: its card, its own verbs, no ✓ / ✕
  const SECOND = 'wake card second password 7';
  const VALUE = ['paste', 'leg', 'admin', 'pw', Date.now().toString(36)].join('-');
  const su = await A.evalJs(`fetch('/api/vault/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J3(SECOND)} }) }).then(async (r) => ({ status: r.status, state: (await r.json().catch(() => ({}))).state }))`);
  check('setup: the vault\'s second password set from the page (unlocked)', gateOf(su) && su.state === 'unlocked', su);
  say('now do:vreq'); await logHas(/### vreq 0 rc=/);
  const sr = await until(async () => (await api()).open.find((i) => i.action && i.action.type === 'secret-request') || null);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${sr && sr.id}"] input.ut-secret-input')`, 15000);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${sr && sr.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(400);
  const sc = await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${sr && sr.id}"]'); if (!c) return null; const i = c.querySelector('input.ut-secret-input'); return { type: i && i.type, save: (c.querySelector('.ut-secret-save')?.textContent || '').trim(), deny: (c.querySelector('.ut-secret-deny')?.textContent || '').trim(), note: (c.querySelector('.ut-secret-note')?.textContent || '').trim(), closers: [...c.querySelectorAll('.ut-done, .ut-dismiss, .ut-reopen')].filter((x) => x.offsetParent).length, text: (c.textContent || '').slice(0, 220) }; })()`);
  await A.shot('r3-chat-vault-request-1280.png');
  check(`r3 ⑦c: the vault's REQUEST is a card in the asking chat — the masked field (${sc && sc.type}), «${sc && sc.save}» / «${sc && sc.deny}», the note «${sc && sc.note}», no ✓ / ✕ (${sc && sc.closers})`, !!sc && sc.type === 'password' && sc.save === 'Save to vault' && gateOf(/Wrong name or kind\? Refuse/.test(sc.note)) && sc.closers === 0 && verdictOf(/Router local admin/.test(sc.text)), sc);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${sr && sr.id}"] input.ut-secret-input').focus(); true`);
  await A.cdp('Input.insertText', { text: VALUE });
  const svPress = await A.restThenPress(`.cn-card[data-item="${sr && sr.id}"] .ut-secret-save`);
  const srDone = await until(async () => (await api()).resolved.find((i) => i.id === (sr && sr.id)) || null, 10000);
  const stampSr = 'stored · ' + await hm(A, srDone && srDone.resolvedFact && srDone.resolvedFact.decidedAt);
  await A.waitFor(`(document.querySelector('.cn-card[data-item="${sr && sr.id}"] .cn-line')?.textContent || '').includes(${J3(stampSr)})`, 8000);
  const srCard = await A.evalJs(CARD(sr && sr.id));
  const leakPage = await A.evalJs(`(document.documentElement.outerHTML + (document.body ? document.body.innerText : '') + [...document.querySelectorAll('input, textarea')].map((i) => i.value).join('')).includes(${J3(VALUE)})`);
  check(`…pasted and saved IN THE CHAT CARD (the tray's own route): the card reads «${srCard && srCard.line}», its tray row resolved with it (${srDone && srDone.resolvedBy}); the value is nowhere on the page`, !!srDone && srDone.resolvedBy === 'stored' && !!srCard && gateOf(srCard.line.includes(stampSr)) && !leakPage && !!svPress && verdictOf(svPress.pressed), { by: srDone && srDone.resolvedBy, fact: srDone && srDone.resolvedFact, line: srCard && srCard.line, leakPage, toast: svPress && svPress.toast });
  // 主开发's pin — A WIRE ASSERT, not a DOM one: the pasted value (raw, hex, base64, base64url) is in NO frame any page saw
  // (both directions), no hub broadcast, not the server's log, not what reached the agent (its stdin, its tool output, its
  // next-turn context); the field stayed masked (type password, no autocomplete)
  const forms = (v) => [v, Buffer.from(v).toString('hex'), Buffer.from(v).toString('base64'), Buffer.from(v).toString('base64url')];
  const hits = (text) => forms(VALUE).filter((f) => String(text).includes(f)).length;
  const ctxTurn = await fetch(`${ORIGIN}/api/agent/prompt-context`, { headers: { Authorization: 'Bearer ' + (env && env.token) } }).then((r) => r.json()).then((j) => String(j.context || '')).catch(() => '');
  const wire = { pageFrames: WS_SEEN.length, pageHits: hits(WS_SEEN.join('\n')), hubFrames: frames.length, hubHits: hits(frames.join('\n')), serverLog: hits(hub.log()),
    agentStdin: hits(fs.readFileSync(path.join(stubDir, 'seen.log'), 'utf8')), agentTools: hits(cliLog()), nextTurn: hits(ctxTurn), receipt: /STORED/.test(ctxTurn), masked: sc && sc.type === 'password',
    seesTheRequest: !!sr && WS_SEEN.join('\n').includes(sr.action.requestId) && frames.join('\n').includes(sr.action.requestId) };   // CONTROL: the frames DO carry the request (its sr- id) — a 0 is a real absence
  check(`…THE WIRE: the pasted value is in none of ${wire.pageFrames} page WebSocket frames (both ways) nor ${wire.hubFrames} hub broadcasts, not the server log, not the agent's stdin / tool output / next turn (which says STORED); the field stayed masked`, wire.pageFrames > 0 && wire.hubFrames > 0 && wire.pageHits === 0 && wire.hubHits === 0 && wire.serverLog === 0 && wire.agentStdin === 0 && wire.agentTools === 0 && wire.nextTurn === 0 && gateOf(wire.receipt) && gateOf(wire.masked) && verdictOf(wire.seesTheRequest), wire);
  // 主开发's pin — the run card shows «Always» in the chat WHENEVER the tray offers it (one verdict: the item's `action.always`)
  const rungs = async (id) => {
    const chat = await A.evalJs(`[...document.querySelectorAll('.cn-card[data-item="${id}"] [data-answer]')].filter((b) => b.offsetParent).map((b) => b.dataset.answer)`);
    await A.evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (!p || p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`);
    await A.waitFor(`!!document.querySelector('#user-todos-popup .ut-item[data-id="${id}"]')`, 8000);
    const tray = await A.evalJs(`[...document.querySelectorAll('#user-todos-popup .ut-item[data-id="${id}"] [data-answer]')].filter((b) => b.offsetParent).map((b) => b.dataset.answer)`);
    await A.evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && !p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`); await sleep(300);
    return { chat, tray };
  };
  say('now do:vrunall');
  const rAll = await until(async () => (await api()).open.find((i) => i.action && i.action.type === 'vault-run-ask') || null, 30000);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${rAll && rAll.id}"] [data-answer="deny"]')`, 15000);
  const rgAll = await rungs(rAll && rAll.id);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${rAll && rAll.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(400);
  await A.shot('r3-chat-vault-always-1280.png');
  check(`…the run card shows «Always» in the chat when the tray offers it (a known tool naming a host — action.always ${rAll && rAll.action.always}): chat ${J3(rgAll.chat)} = tray ${J3(rgAll.tray)}`, !!rAll && rAll.action.always === true && gateOf(rgAll.chat.includes('always')) && J3(rgAll.chat) === J3(rgAll.tray), { always: rAll && rAll.action.always, ...rgAll });
  await A.restThenPress(`.cn-card[data-item="${rAll && rAll.id}"] [data-answer="deny"]`);
  await until(async () => (await api()).resolved.find((i) => i.id === (rAll && rAll.id)) || null, 10000);
  await logHas(/### vrunall 0 rc=/, 30000);
  say('now do:vrun');
  const ra = await until(async () => (await api()).open.find((i) => i.action && i.action.type === 'vault-run-ask') || null, 30000);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${ra && ra.id}"] [data-answer="deny"]')`, 15000);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${ra && ra.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
  const rcRun = await A.evalJs(CARD(ra && ra.id));
  await A.shot('r3-chat-vault-cards-1280.png');
  check(`r3 ⑦c: …then the RUN the agent makes with it is a card in the same chat — its own verbs ${J3(rcRun && rcRun.verbs)}, no ✓ / ✕ (${rcRun && rcRun.closers})`, !!rcRun && rcRun.closers === 0 && gateOf(rcRun.verbs.some((v) => /^Allow once/.test(v))) && verdictOf(rcRun.verbs.some((v) => /^Deny/.test(v))), rcRun);
  const rgNo = await rungs(ra && ra.id);
  check(`…and NO «Always» in the chat when the tray offers none (an interpreter — action.always ${ra && ra.action.always}): chat ${J3(rgNo.chat)} = tray ${J3(rgNo.tray)}`, !!ra && ra.action.always === false && !rgNo.chat.includes('always') && J3(rgNo.chat) === J3(rgNo.tray), { always: ra && ra.action.always, ...rgNo });
  await B.front(); await B.device(375, 812); await B.load();
  await B.waitFor(`document.documentElement.dataset.vc === 'compact'`, 8000);
  await B.evalJs(`app.phoneHome?.hide?.(); true`).catch(() => null); await openChat(B);
  await B.waitFor(`!!document.querySelector('.cn-card[data-item="${ra && ra.id}"] [data-answer="deny"]')`, 12000);
  await B.evalJs(`document.querySelector('.cn-card[data-item="${ra && ra.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
  const phRun = await B.evalJs(CARD(ra && ra.id));
  await B.shot('r3-phone-vault-cards-375.png');
  check(`…on a phone (375 touch) the run card stands in the chat with its own verbs and no ✓ / ✕ (${J3(phRun && phRun.verbs)})`, !!phRun && phRun.closers === 0 && verdictOf(phRun.verbs.some((v) => /^Deny/.test(v))), phRun);
  await B.device(1280, 800, { mouse: true }); await B.load();
  await A.front();
  const dPress = await A.restThenPress(`.cn-card[data-item="${ra && ra.id}"] [data-answer="deny"]`);
  const raDone = await until(async () => (await api()).resolved.find((i) => i.id === (ra && ra.id)) || null, 10000);
  const stampRa = 'denied by you · ' + await hm(A, raDone && raDone.resolvedFact && raDone.resolvedFact.decidedAt);
  await A.waitFor(`(document.querySelector('.cn-card[data-item="${ra && ra.id}"] .cn-line')?.textContent || '').includes(${J3(stampRa)})`, 8000);
  const raCard = await A.evalJs(CARD(ra && ra.id));
  const ranOut = await logHas(/### vrun 0 rc=/, 30000) ? cliLog().split('### vrun 0 rc=').pop().slice(0, 300) : '';
  check(`…Deny on the card: the record «${raCard && raCard.line}» (the person verdict's mark); the agent's run refused (${(ranOut.match(/ask_denied|denied|refused/) || ['?'])[0]})`, !!raDone && raDone.resolvedBy === 'denied' && !!raCard && gateOf(raCard.line.includes(stampRa)) && gateOf(/ask_denied|denied/.test(ranOut)) && !!dPress && verdictOf(dPress.pressed), { by: raDone && raDone.resolvedBy, line: raCard && raCard.line, ranOut });
  await A.evalJs(`document.querySelector('.cn-card[data-item="${sr && sr.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(400);
  await A.shot('r3-chat-vault-records-1280.png');
  const wireEnd = { pageFrames: WS_SEEN.length, hits: hits(WS_SEEN.join('\n')) + hits(frames.join('\n')) + hits(hub.log()) + hits(fs.readFileSync(path.join(stubDir, 'seen.log'), 'utf8')) + hits(cliLog()) };
  check(`…and after both runs: still 0 hits of the value over ${wireEnd.pageFrames} page frames, every hub broadcast, the server log and all the agent saw`, wireEnd.hits === 0, wireEnd);
  await lap('⑦c done');
  // ⑦d r4 — THE VAULT'S GRANT REQUEST (the third vault card in the same chat: Allow once / For 8 hours / Deny) IS A DECISION ROW:
  // its own three verbs and no ✓ / ✕; For 8 hours (验证是你 first) records «allowed by you for 8 h · HH:MM». On bec3e3f8 the card
  // drew ✓ / ✕ and ✓ «Mark done» DENIED the request silently, its toast offering an Undo that could not bring it back
  const VALUE2 = ['grant', 'leg', 'bucket', 'key', Date.now().toString(36)].join('-');
  const ne = await A.evalJs(`fetch('/api/vault/secrets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: 'Backup bucket key', kind: 'secret', value: ${J3(VALUE2)} }) }).then((r) => r.json())`);
  fs.writeFileSync(path.join(stubDir, 'grant-ref'), String((ne && ne.ref) || ''));
  say('now do:vgrant'); await logHas(/### vgrant 0 rc=/);
  const ga = await until(async () => (await api()).open.find((i) => i.action && i.action.type === 'vault-grant-ask') || null, 15000);
  await A.waitFor(`!!document.querySelector('.cn-card[data-item="${ga && ga.id}"] [data-answer="deny"]')`, 15000);
  await A.evalJs(`document.querySelector('.cn-card[data-item="${ga && ga.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
  const gc = await A.evalJs(CARD(ga && ga.id));
  const gAns = await A.evalJs(`[...document.querySelectorAll('.cn-card[data-item="${ga && ga.id}"] [data-answer]')].filter((b) => b.offsetParent).map((b) => b.dataset.answer)`);
  await A.shot('r4-chat-vault-grant-1280.png');
  check(`r4 ⑦d: the agent's request for a STORED secret is a card in the asking chat — its own verbs ${J3(gAns)} (${J3(gc && gc.verbs)}), no ✓ / ✕ (${gc && gc.closers})`, !!ne && !!ne.ref && !!gc && gc.closers === 0 && J3(gAns) === J3(['once', '8h', 'deny']), { ref: ne && ne.ref, verbs: gc && gc.verbs, answers: gAns, closers: gc && gc.closers });
  if (gc && gc.closers > 0) {
    // the base: its ✓ «Mark done» — the press the owner made — closes the card and DENIES the request; the toast offers Undo
    const tick = await A.restThenPress(`.cn-card[data-item="${ga.id}"] .ut-done`);
    const gAfter = await until(async () => (await api()).resolved.find((i) => i.id === ga.id) || null, 8000);
    const again = await A.evalJs(`fetch('/api/vault/request/asks/${ga.action.askId}', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: 'deny' }) }).then((r) => r.json())`);
    check(`RED (this tree): ✓ on the grant card closed it «${gAfter && gAfter.resolvedBy}» and the request is over (a late answer: ${again && again.code}) — the toast «${tick && tick.toast}»`, false, { by: gAfter && gAfter.resolvedBy, status: gAfter && gAfter.status, late: again && again.code, toast: tick && tick.toast });
  } else {
    const p8 = await A.restThenPress(`.cn-card[data-item="${ga && ga.id}"] [data-answer="8h"]`);
    await A.waitFor(`!!document.getElementById('vault-reveal-pw')`, 8000);
    await A.evalJs(`document.getElementById('vault-reveal-pw').focus(); true`);
    await A.cdp('Input.insertText', { text: SECOND });
    await A.evalJs(`document.querySelector('.vault-reveal-go').click(); true`);
    const gDone = await until(async () => (await api()).resolved.find((i) => i.id === (ga && ga.id)) || null, 10000);
    const stampG = 'allowed by you for 8 h · ' + await hm(A, gDone && gDone.resolvedFact && gDone.resolvedFact.decidedAt);
    await A.waitFor(`(document.querySelector('.cn-card[data-item="${ga && ga.id}"] .cn-line')?.textContent || '').includes(${J3(stampG)})`, 8000);
    const gCard = await A.evalJs(CARD(ga && ga.id));
    const toast8 = await A.evalJs(`[...document.querySelectorAll('.global-toast, .toast')].map((x) => x.textContent).join(' | ')`);
    // the shot: the run that holds the decided card opened (a decided card folds with its run, like any record)
    await A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${ga && ga.id}"]'); const h = c && [...document.querySelectorAll('.chat-run-header')].filter((x) => x.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING).pop(); if (h && !c.offsetParent) h.click(); return !!h; })()`); await sleep(600);
    await A.evalJs(`document.querySelector('.cn-card[data-item="${ga && ga.id}"]')?.scrollIntoView({ block: 'center' }); true`); await sleep(400);
    await A.shot('r4-chat-vault-grant-allowed-1280.png');
    // r6: For 8 hours records `granted` (the value every reader names) + {grantedFor: '8h', until} (a pre-.360 `granted` with no
    // duration reads «allowed»); the toast reads the answer's `grantedFor`
    check(`…For 8 hours on the card (the second password first): the record «${gCard && gCard.line}» (${gDone && gDone.resolvedBy} + ${gDone && gDone.resolvedFact && gDone.resolvedFact.grantedFor}, the person verdict's mark), the toast «${toast8}»`, !!p8 && gateOf(p8.pressed) && !!gDone && gDone.resolvedBy === 'granted' && gateOf(/Granted for 8 hours/.test(toast8 || '')) && !!gDone.resolvedFact && gDone.resolvedFact.decidedBy === 'person' && gDone.resolvedFact.grantedFor === '8h' && Number(gDone.resolvedFact.until) > 0 && !!gCard && gateOf(gCard.line.includes(stampG)) && gCard.closers === 0, { by: gDone && gDone.resolvedBy, fact: gDone && gDone.resolvedFact, line: gCard && gCard.line, toast: toast8 });
  }
  await lap('⑦d done');
  // ⑧ ROUND 7 — THE RUN CARD READS AS FACTS (the owner, 2026-10-27: «这个卡片的可读性很差» — an English prose wall on a Chinese
  // UI) and A CARD WITH A DEADLINE SHOWS IT («如果我一直不管…是不是应该显示个倒计时»): the owner's own run (a program in a folder
  // an agent can write, two secrets, no host named) through the REAL door, its facts the shared fixture's (the stand-in above
  // until int-C) — the chat card, the tray row and the For-you window at 1280 and 390, in zh / en / ja; the countdown, its
  // warning accent, its end (the record keeps its place in words) and the late card (its answers stay); the other two
  // variants and the stress shapes LOOKED at on both widths
  console.log('⑧ ROUND 7 — the run card as facts (three surfaces × 1280 / 390 × zh / en / ja); its deadline and the late card; the variants and the stress shapes');
  try {
    const LV = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/vault-run-card-legs.json'), 'utf8')).variants.map((v) => [v.name, v.facts]));   // r11: the PRODUCER'S facts (generated — repro/r11/make-card-legs.mjs)
    fs.mkdirSync(path.join(WORK, 'acme-net'), { recursive: true });
    fs.writeFileSync(path.join(WORK, 'acme-net', 'router-api.sh'), '#!/bin/sh\necho ok\n', { mode: 0o755 });
    const RUN_ARGV = ['./acme-net/router-api.sh', 'PUT', '/api/v1/router/sites/default/configs/networks/5f9c3a6e8b2d4c0012a7e1f4', '/tmp/router-work/wan2-primary.json'];
    const CURL = ['curl', '-s', 'https://api.example.com/v1/health'];   // a known tool naming a host — «Always» offered (action.always)
    let tag7 = 0;
    const ran7 = () => (cliLog().match(/### vfacts 0 rc=/g) || []).length;
    const runCard = async (facts, argv = RUN_ARGV) => {
      if (facts) fs.writeFileSync(R7_FACTS, JSON.stringify(facts)); else fs.rmSync(R7_FACTS, { force: true });   // r11: no facts = the door's own (a producer door's cardFactsOf)
      fs.writeFileSync(path.join(stubDir, 'r7-run.json'), JSON.stringify({ tag: 'r7-' + (++tag7), argv }));
      const seen = new Set([...(await api()).open, ...(await api()).resolved].map((i) => i.id));
      say('now do:vfacts');
      return until(async () => (await api()).open.find((i) => i.action && i.action.type === 'vault-run-ask' && !seen.has(i.id)) || null, 30000);
    };
    const release = async (it) => {   // the owner's Deny through the card's own route (the CLI ends; the next card can come)
      const n = ran7();
      if (it) await A.evalJs(`fetch('/api/vault/run/asks/${it.action.askId}', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: 'deny' }) }).then((r) => r.status)`);
      await until(async () => ran7() > n, 30000);
    };
    // what a page shows of the card `sel` — its parts in order, the deciding row, the answers (the primary accent), the hint
    // in their row, the fold, the command box wrapping INSIDE itself, the page never scrolling sideways
    const LOOK7 = (sel) => `(() => { const c = document.querySelector(${JSON.stringify(sel)}); if (!c || !c.getClientRects().length) return null; const r = c.getBoundingClientRect(); const q = (s) => c.querySelector(s);
      const probe = document.createElement('i'); probe.style.background = 'var(--accent)'; document.body.append(probe); const accent = getComputedStyle(probe).backgroundColor; probe.remove();
      const cmd = q('.ut-run-cmd'), cr = cmd && cmd.getBoundingClientRect(), once = q('[data-answer="once"], [data-act="hub-once"]'), deny = q('[data-answer="deny"], [data-act="hub-deny"]'), hint = q('.ut-run-hint'), dl = q('.ut-deadline'), fold = q('.ut-run-fold');
      const k = c.cloneNode(true); k.querySelectorAll('.ut-run-fold, details').forEach((x) => x.remove()); const body = k.textContent || '';
      const vis = (b) => !!b && !!b.getClientRects().length && getComputedStyle(b).display !== 'none';
      return { headline: (q('.ut-text, .iw-title')?.textContent || '').trim().slice(0, 120), deadline: dl && vis(dl) ? dl.textContent.trim() : null, dlState: dl ? dl.dataset.state || null : null, dlWarn: !!dl && dl.classList.contains('ut-deadline-warn'),
        cmd: !!cmd, cmdWraps: !!cmd && cmd.scrollWidth <= cmd.clientWidth + 1, cmdInside: !!cr && cr.left >= r.left - 0.5 && cr.right <= r.right + 0.5,
        rows: [...c.querySelectorAll('.ut-run-facts > .ut-run-row')].map((x) => x.dataset.fact + (x.classList.contains('ut-run-warn') ? '!' : '')),
        once: vis(once) ? { primary: getComputedStyle(once).backgroundColor === accent, opacity: getComputedStyle(once).opacity, disabled: !!once.disabled } : null, deny: vis(deny) ? { neutral: getComputedStyle(deny).backgroundColor !== accent } : null,
        always: vis(q('[data-answer="always"], [data-act="shape-always"]')), hint: hint ? hint.textContent.trim() : null, hintBeside: !!hint && !!hint.closest('.ut-exit-answer, .iw-actions'),
        fold: fold ? (fold.open ? 'open' : 'closed') : null, prose: /vault:\\/\\/|Program: |Secrets: /.test(body), sideways: document.scrollingElement.scrollWidth > innerWidth + 1, overflowCard: c.scrollWidth > c.clientWidth + 1 }; })()`;
    const CARD7 = (id) => `.cn-card[data-item="${id}"]`, TRAY7 = (id) => `#user-todos-popup .ut-item[data-id="${id}"]`, WIN7 = '.iw-item';
    const tray = async (P, open) => P.evalJs(`(() => { const p = document.getElementById('user-todos-popup'); const shown = p && !p.classList.contains('hidden'); if (${open} !== shown) document.getElementById('taskbar-user-todos')?.click(); return true; })()`);
    const unfold = (P, sel) => P.evalJs(`(() => { const r = document.querySelector(${JSON.stringify(sel)}); const row = r && (r.matches('.ut-item') ? r : r.querySelector('.ut-item')); if (row && !row.classList.contains('ut-open') && getComputedStyle(row.querySelector('.ut-body > .ut-run, .ut-body > .ut-exit-answer') || row).display === 'none') row.click(); return true; })()`);
    const win = async (P, id) => { await P.evalJs(`app.openInbox({ itemId: ${JSON.stringify(id)} }); true`); await P.waitFor(`!!document.querySelector('.iw-item[data-id="${id}"]')`, 8000); await sleep(500); };
    const unwin = (P) => P.evalJs(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'inbox'); if (w) app.wm.closeWindow(w.id); return true; })()`);
    const lang = async (P, l, phone) => { await P.evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(l)}); true`); await P.device(phone ? 390 : 1280, phone ? 844 : 800, { mouse: !phone }); await P.load(); if (phone) await P.evalJs(`app.phoneHome?.hide?.(); true`).catch(() => null); await openChat(P); await sleep(600); };
    // three surfaces of ONE page at its width → their looks (+ shots)
    const quiet = (P) => P.evalJs(`(() => { if (!document.getElementById('r7-quiet')) { const s = document.createElement('style'); s.id = 'r7-quiet'; s.textContent = '.global-toast, .toast { visibility: hidden !important; }'; document.head.append(s); } return true; })()`);   // a new item's «added to For you» toasts are not under test — they covered the card at 390
    const surfaces = async (P, it, tagShot) => {
      await quiet(P);
      const out = {};
      await P.waitFor(`!!document.querySelector('${CARD7(it.id)}')`, 15000);
      await unfold(P, CARD7(it.id)); await P.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
      out.chat = await P.evalJs(LOOK7(CARD7(it.id))); await P.shot(`r7-${tagShot}-chat.png`);
      await tray(P, true); await P.waitFor(`!!document.querySelector('${TRAY7(it.id)}')`, 8000); await unfold(P, TRAY7(it.id));
      await P.evalJs(`document.querySelector('${TRAY7(it.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
      out.tray = await P.evalJs(LOOK7(TRAY7(it.id))); await P.shot(`r7-${tagShot}-tray.png`); await tray(P, false); await sleep(300);
      await win(P, it.id); out.win = await P.evalJs(LOOK7(WIN7)); await P.shot(`r7-${tagShot}-window.png`); await unwin(P); await sleep(300);
      return out;
    };
    const facts1 = (o) => !!o && o.cmd && o.cmdWraps && o.cmdInside && !o.prose && !o.sideways && J3(o.rows) === J3(['hosts!', 'program', 'folder', 'secrets']) && o.fold === 'closed';
    const answers1 = (o) => !!o && !!o.once && o.once.primary && Number(o.once.opacity) === 1 && !o.once.disabled && !!o.deny && o.deny.neutral && !o.always && !!o.hint && o.hintBeside;
    const HEAD = { zh: zhSays('{who} wants to run {tool} with “{entries}”', { who: 'ops watch', entries: 'Router 账号', tool: 'router-api.sh' }), en: 'ops watch wants to run router-api.sh with “Router 账号”', ja: 'ops watch が「Router 账号」を使って router-api.sh を実行しようとしています' };
    const facts = LV.ops;
    const look7 = {};
    let lateItem7 = null;
    for (const l of ['zh', 'en', 'ja']) {
      await lang(A, l, false); await lang(B, l, true);
      await A.front();
      if (l === 'zh') fs.writeFileSync(R7_LATE, '1');   // the zh card runs out its 60 s: the LATE card (r20b's mark — the stand-in)
      const it = await runCard(facts);
      look7[l] = { desk: await surfaces(A, it, `${l}-1280`) };
      await B.front(); look7[l].phone = await surfaces(B, it, `${l}-390`); await A.front();
      const all = [...Object.values(look7[l].desk), ...Object.values(look7[l].phone)];
      check(`r7 ⑧ (${l}): the chat card, the tray row and the For-you window at 1280 and 390 read the FACTS — «${(look7[l].desk.chat || {}).headline}»; the command in its own box (wrapping inside it at 390), 发往 FIRST in the warning accent, 4 rows, the fold closed, no prose; the page never scrolls sideways`,
        gateOf(all.every(facts1)) && gateOf(all.every((o) => o.headline === HEAD[l])) && verdictOf(all.every((o) => o.deadline && /60/.test(o.deadline))), { desk: look7[l].desk, phone: look7[l].phone });
      check(`r7 ⑧ (${l}): ${l === 'zh' ? '允许一次' : 'Allow once'} is the PRIMARY accent (never drawn disabled), Deny neutral, no «Always» — and beside them, in their row, why: «${(look7[l].desk.chat || {}).hint}»`, verdictOf(all.every(answers1)), all.map((o) => o && { once: o.once, deny: o.deny, hint: o.hint, beside: o.hintBeside }));
      if (l !== 'zh') { await release(it); continue; }
      // THE DEADLINE (zh): the warning accent under 15 s, then THE LATE CARD (the owner's ruling «A», r20b's mark — the stand-in):
      // past its 60 s the command is refused and the card stays OPEN — the late words replace the countdown, 允许一次 / 拒绝 stay
      await quiet(A); await quiet(B); await A.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'center' }); true`);
      const warnAt = Number(it.expiresAt) - 12e3 - Date.now(); if (warnAt > 0) await sleep(warnAt);
      const w = await A.evalJs(LOOK7(CARD7(it.id))); await A.shot('r7-zh-1280-chat-warn.png');
      await B.front(); await B.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(300); const wB = await B.evalJs(LOOK7(CARD7(it.id))); await B.shot('r7-zh-390-chat-warn.png'); await A.front();
      check(`r7 ⑧ the countdown ticks on the card «${w && w.deadline}» and turns to the warning accent under 15 s (1280 and 390)`, !!w && !!wB && gateOf(w.dlWarn) && gateOf(wB.dlWarn) && verdictOf(/还剩 1?\d 秒/.test(w.deadline || '')), { w: w && [w.deadline, w.dlWarn], wB: wB && [wB.deadline, wB.dlWarn] });
      await sleep(Math.max(0, Number(it.expiresAt) - Date.now() + 1500));
      const marked = await until(async () => (await api()).open.find((i) => i.id === it.id && i.action && i.action.late) || null, 15000);
      await A.waitFor(`/已超时/.test(document.querySelector('${CARD7(it.id)}')?.textContent || '')`, 8000);
      lateItem7 = it;   // r9: the en / ja late shots look at THIS card (it stays open, late)
      const late = await surfaces(A, it, 'zh-1280-late');
      await B.front(); await B.waitFor(`!!document.querySelector('${CARD7(it.id)}')`, 8000); await unfold(B, CARD7(it.id)); await B.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
      late.phone = await B.evalJs(LOOK7(CARD7(it.id))); await B.shot('r7-zh-390-late-chat.png'); await A.front();
      const LATE_W = zhSays('timed out — the agent\'s command was refused; Allow now = its next run of this command goes through (once)');
      check(`r7 ⑧ THE LATE CARD (the stand-in's \`late\` mark — r20b): the chat card, the tray and the window (and the 390 card) say «${LATE_W}» in place of the countdown and KEEP 允许一次 (primary) / 拒绝 — never «Always» (r8: the late door refuses it) (the base: no countdown, the card as it was)`, !!marked && verdictOf([late.chat, late.tray, late.win, late.phone].every((o) => !!o && o.deadline === LATE_W && o.dlState === 'late' && !!o.once && o.once.primary && !!o.deny && !o.always)), { marked: !!marked, ...Object.fromEntries(Object.entries(late).map(([k, o]) => [k, o && { deadline: o.deadline, once: o.once, deny: !!o.deny }])) });
      fs.rmSync(R7_LATE, { force: true });
      await until(async () => ran7() >= 1, 30000);   // its command was refused at 60 s — the turn is over
    }
    await lap('⑧ three languages done');
    // THE OTHER TWO VARIANTS and THE STRESS SHAPES — the chat card LOOKED at on both widths (zh)
    await lang(A, 'zh', false); await lang(B, 'zh', true); await A.front(); await quiet(A); await quiet(B);   // the variants are LOOKED at in zh (the language loop ends in ja)
    const shapes = [['hosts-known-always', LV['known-always'], CURL], ['config-reads', LV['config-reads'], RUN_ARGV], ['stress', LV.stress, RUN_ARGV]];
    for (const [name, f, argv] of shapes) {
      const it = await runCard(f, argv);
      await A.waitFor(`!!document.querySelector('${CARD7(it.id)}')`, 15000); await A.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
      const dA = await A.evalJs(LOOK7(CARD7(it.id))); await A.shot(`r7-zh-1280-${name}.png`);
      await B.front(); await B.waitFor(`!!document.querySelector('${CARD7(it.id)}')`, 15000); await unfold(B, CARD7(it.id)); await B.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'start' }); true`); await sleep(500);
      const dB = await B.evalJs(LOOK7(CARD7(it.id))); await B.shot(`r7-zh-390-${name}.png`); await A.front();
      const sane = (o) => !!o && o.cmd && o.cmdWraps && o.cmdInside && !o.sideways && !o.overflowCard && !o.prose && o.rows.length <= 4;
      const want = name === 'hosts-known-always' ? (o) => o.always && !o.hint && !o.rows.some((x) => x.endsWith('!')) : name === 'config-reads' ? (o) => !o.always && (o.hint || '').includes(LV['config-reads'].always.directive) : (o) => o.rows[0] === 'program!' && o.rows.length === 4;
      check(`r7 ⑧ ${name} (zh, 1280 + 390): ${name === 'stress' ? `a ${LV.stress.cmd.length}-character command, 4 entries (one named in 40+ CJK characters), 3 hosts — wrapped inside the card, nothing out of it, «程序» first (the deciding fact)` : name === 'config-reads' ? 'the hint names the reason and its directive' : '«Always» offered — no hint, nothing marked'}`, verdictOf([dA, dB].every((o) => sane(o) && want(o))), { dA, dB });
      await release(it);
    }
    await lap('⑧ done');
    // ⑨ ROUND 9 — SHOTS THE r8 SUITE NEVER TOOK (the acceptance): the late card in en / ja, the clip note (a whole fold and a cut
    // one), the RULED words of a closed run card in zh / en / ja — each LOOKED at, each shot
    console.log('⑨ ROUND 9 — the late card in en / ja, the clip note, the ruled words (zh / en / ja), shot');
    const LATE9 = { en: 'timed out — the agent\'s command was refused; Allow now = its next run of this command goes through (once)', ja: null };
    for (const l of ['en', 'ja']) {
      if (!lateItem7) break;
      await lang(A, l, false); await A.front(); await quiet(A);
      const late = await surfaces(A, lateItem7, `${l}-1280-late`);
      const all = [late.chat, late.tray, late.win];
      check(`r9 ⑨ the LATE card in ${l} (chat, tray, window — shot r7-${l}-1280-late-*.png): «${(late.chat || {}).deadline}» in place of the countdown; ${l === 'en' ? 'Allow once' : '1 回だけ許可'} (primary) / ${l === 'en' ? 'Deny' : '拒否'} — never «Always»`,
        gateOf(all.every((o) => !!o && !!o.deadline && o.dlState === 'late' && !!o.once && o.once.primary && !!o.deny && !o.always)) && (l !== 'en' || verdictOf(all.every((o) => o.deadline === LATE9.en))), all);
    }
    await lang(A, 'zh', false); await A.front(); await quiet(A);
    const clip = [['2973', LV['clip-2973'], zhSays('The command is {n} characters long; the card shows its first {m} — the whole command is under “{fold}”.', { n: 2973, m: 2000, fold: '技术细节' })],   // r11: the producer's long commands (cmd, cmdCut, cmdFull — r23)
      ['5037', LV['clip-5037'], '命令超过 4096 个字符，完整命令未保存 — 请在保险库窗口查看运行记录。这里只显示前 2000 个。']];
    for (const [name, f, line] of clip) {
      const it = await runCard(f);
      await A.waitFor(`!!document.querySelector('${CARD7(it.id)}')`, 15000); await unfold(A, CARD7(it.id));
      await A.evalJs(`document.querySelector('${CARD7(it.id)} .ut-run-cut')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
      const said = await A.evalJs(`(() => { const c = document.querySelector('${CARD7(it.id)}'); const x = c && c.querySelector('.ut-run-cut'); return x ? x.textContent.trim() : null; })()`);
      await A.shot(`r9-zh-1280-clip-${name}.png`);
      const langs = {};
      if (name === '2973') for (const l of ['en', 'ja']) { await lang(A, l, false); await A.front(); await quiet(A); await A.waitFor(`!!document.querySelector('${CARD7(it.id)} .ut-run-cut')`, 15000); await A.evalJs(`document.querySelector('${CARD7(it.id)} .ut-run-cut')?.scrollIntoView({ block: 'center' }); true`); await sleep(500); langs[l] = await A.evalJs(`document.querySelector('${CARD7(it.id)} .ut-run-cut')?.textContent.trim() || null`); await A.shot(`r9-${l}-1280-clip-${name}.png`); }
      if (name === '2973') { await lang(A, 'zh', false); await A.front(); await quiet(A); }
      check(`r9 ⑨ the clip note (${name} characters, the chat card — shot r9-*-1280-clip-${name}.png): «${said}»${name === '2973' ? ` · en «${langs.en}» · ja «${langs.ja}»` : ' (the fold cut at 4 096: never «the whole is under 技术细节»)'}`,
        said === line && (name !== '2973' || (gateOf(/^The command is 2973 characters long; the card shows its first 2000/.test(langs.en || '')) && verdictOf(/^コマンドは 2973 文字あります/.test(langs.ja || '')))), { said, langs });
      await release(it);
    }
    // THE RULED WORDS: three closed run cards — r24's late allow and its lock settle (the stand-in), the door's own person deny
    const ruled = [['late-allow', { by: 'allowed', fact: { late: true, decidedBy: 'person' } }], ['deny', null], ['lock', { by: 'vault_locked', fact: { decidedBy: null } }]];
    const closed = [];
    for (const [name, r] of ruled) {
      const it = await runCard(facts);
      if (r) fs.writeFileSync(R9_RULED, JSON.stringify(r)); else fs.rmSync(R9_RULED, { force: true });
      await release(it);
      fs.rmSync(R9_RULED, { force: true });
      closed.push([name, await until(async () => (await api()).resolved.find((i) => i.id === it.id) || null, 15000)]);
    }
    const WANT9 = { zh: [zhSays('let through once by you · waiting for it to run again'), '你已拒绝', '回答前保险库已锁定'], en: ['let through once by you · waiting for it to run again', 'denied by you', 'the vault locked before it was answered'], ja: ['あなたが 1 回だけ通しました · 再実行待ち', 'あなたが拒否しました', '回答の前に保管庫がロックされました'] };
    // a decided card folds into its tool run: open the run that holds it (the nearest preceding run header) before looking
    const reveal9 = (id) => A.evalJs(`(() => { const c = document.querySelector('.cn-card[data-item="${id}"]'); if (!c) return 'none'; if (c.getClientRects().length) return 'shown'; const h = [...document.querySelectorAll('.chat-run-header')].filter((x) => x.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING).pop(); if (h) h.click(); return h ? 'opened' : 'hidden'; })()`);
    for (const l of ['zh', 'en', 'ja']) {
      await lang(A, l, false); await A.front(); await quiet(A);
      const words = [];
      for (const [name, it] of closed) {
        if (!it) { words.push(null); continue; }
        await A.waitFor(`!!document.querySelector('${CARD7(it.id)}')`, 15000);
        if ((await reveal9(it.id)) === 'opened') await sleep(500);
        await A.evalJs(`document.querySelector('${CARD7(it.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(400);
        words.push(await A.evalJs(`(() => { const c = document.querySelector('${CARD7(it.id)}'); const v = c && c.querySelector('.cn-line-verb'), a = c && c.querySelector('.cn-line-ago'); return v ? { verb: v.textContent.trim(), ago: a ? a.textContent.replace(/^\\s*·\\s*/, '').trim() : null, shown: !!c.getClientRects().length } : null; })()`));
        await A.shot(`r9-${l}-1280-ruled-${name}.png`);
      }
      check(`r9 ⑨ THE RULED WORDS in ${l} (the chat card's record line — shots r9-${l}-1280-ruled-*.png): ${words.map((w) => w ? `«${w.verb} · ${w.ago}»` : '—').join(' · ')} (the two a person decided stamped with their time)`,
        words.length === 3 && gateOf(words.every((w, k) => !!w && w.shown && w.verb === WANT9[l][k])) && gateOf(/^\d\d:\d\d$/.test(words[0].ago || '')) && verdictOf(/^\d\d:\d\d$/.test(words[1].ago || '')), { words, by: closed.map(([n, it]) => it && [n, it.resolvedBy, it.resolvedFact]) });
    }
    await lap('⑨ done');
    // ⑩ ROUND 11 — THE FOLD AND WHY IT ASKS AGAIN, DRAWN (the renderer pin owed to vault-agent-own): the producer's 2 100-character
    // env value WHOLE in its own box under the fold and said cut on the line above it; the door's whyAgain (arg-order — its own
    // whyAgainOf over the two exact commands) named on the card's face; zh / en / ja at 1280, zh at 390; an env var's change;
    // then THE REAL PRODUCER (a door that has cardFactsOf): the card reads the facts the door made — its who, its entry's name
    console.log('⑩ ROUND 11 — the producer\'s fold and whyAgain on the card (zh / en / ja at 1280, zh at 390); the real producer\'s own facts drawn as they are');
    const FOLD = LV.fold, NOTE = FOLD.env[0].valueFull.join('');
    const LOOK11 = (sel) => `(() => { const c = document.querySelector(${JSON.stringify(sel)}); if (!c || !c.getClientRects().length) return null; const d = c.querySelector('.ut-run-fold'); if (d) d.open = true;
      const again = c.querySelector('.ut-run-again'), cr = c.getBoundingClientRect();
      const box = [...c.querySelectorAll('.ut-run-fold .ut-run-cmd-full')].find((b) => b.textContent.length === ${NOTE.length}), br = box && box.getBoundingClientRect();
      const row = [...c.querySelectorAll('.ut-run-fold .ut-run-row')].find((r) => (r.querySelector('.ut-run-val')?.textContent || '').startsWith('RUN_NOTE='));
      const boxRow = box && box.closest('.ut-run-row');
      return { again: again ? again.textContent.trim() : null, againShown: !!again && !!again.getClientRects().length, line: row ? row.querySelector('.ut-run-val').textContent.trim() : null, boxLabel: boxRow ? boxRow.querySelector('.ut-run-lbl').textContent.trim() : null,
        whole: !!box && box.textContent === ${JSON.stringify(NOTE)}, inside: !!br && br.left >= cr.left - 0.5 && br.right <= cr.right + 0.5, scrolls: !!box && box.scrollHeight > box.clientHeight + 1, headline: (c.querySelector('.ut-text, .iw-title')?.textContent || '').trim().slice(0, 120), sideways: document.scrollingElement.scrollWidth > innerWidth + 1 }; })()`;
    const W11 = {
      zh: { again: zhSays('Asked again — it differs from the command you let through: {why}', { why: '参数顺序不同' }), line: 'RUN_NOTE=（值共 2100 个字符 — 卡片上已截短，完整的值在下方）', box: 'RUN_NOTE（完整的值）' },
      en: { again: 'Asked again — it differs from the command you let through: its arguments are in another order', line: 'RUN_NOTE=(its value is 2100 characters — shortened on the card, the whole value below)', box: 'RUN_NOTE (its whole value)' },
      ja: { again: '再確認 — 通したコマンドと違います：引数の順番が違います', line: 'RUN_NOTE=（値は 2100 文字 — カードでは省略、値の全体は下にあります）', box: 'RUN_NOTE（値の全体）' },
    };
    const look11 = async (P, id, shot) => {
      await P.waitFor(`!!document.querySelector('${CARD7(id)}')`, 15000); await unfold(P, CARD7(id));
      await P.evalJs(`document.querySelector('${CARD7(id)}')?.scrollIntoView({ block: 'start' }); true`); await sleep(400);
      const o = await P.evalJs(LOOK11(CARD7(id)));
      await P.evalJs(`document.querySelector('${CARD7(id)} .ut-run-fold')?.scrollIntoView({ block: 'start' }); true`); await sleep(400); await P.shot(shot);
      return o;
    };
    const it11 = await runCard(FOLD);
    const f11 = {};
    for (const l of ['zh', 'en', 'ja']) { await lang(A, l, false); await A.front(); await quiet(A); f11[l] = await look11(A, it11.id, `r11-${l}-1280-fold.png`); }
    await lang(B, 'zh', true); await B.front(); await quiet(B); f11.phone = await look11(B, it11.id, 'r11-zh-390-fold.png'); await A.front();
    const good11 = (o, w) => !!o && o.againShown && o.again === w.again && o.line === w.line && o.boxLabel === w.box && o.whole && o.inside && o.scrolls && !o.sideways;
    check(`r11 ⑩ THE FOLD AND WHY IT ASKS AGAIN (the chat card — shots r11-<lang>-1280-fold.png, r11-zh-390-fold.png): «${(f11.zh || {}).again}» on the face; the env line «${(f11.zh || {}).line}»; the 2 100-character value WHOLE in its own scrolling box «${(f11.zh || {}).boxLabel}», inside the card — zh / en / ja at 1280 and zh at 390 (704a0f4c: no again line, the value cut at 2 000 with no marker)`,
      gateOf(good11(f11.zh, W11.zh)) && gateOf(good11(f11.en, W11.en)) && gateOf(good11(f11.ja, W11.ja)) && verdictOf(good11(f11.phone, W11.zh)), f11);
    await lang(A, 'zh', false); await A.front(); await quiet(A);
    await release(it11);
    const itE = await runCard(LV['again-env']);
    const fE = await look11(A, itE.id, 'r11-zh-1280-again-env.png');
    check(`r11 ⑩ an env var's change named — «${fE && fE.again}» (shot r11-zh-1280-again-env.png)`, !!fE && fE.again === zhSays('Asked again — it differs from the command you let through: {why}', { why: '环境变量 RUN_TAG 变了' }), fE);
    await release(itE);
    // THE REAL PRODUCER: no facts written — a producer door files its own (cardFactsOf); the card draws exactly them
    if (!PRODUCER_DOOR) check('r11 ⑩ THE REAL PRODUCER: SKIP by name — this tree\'s door has no cardFactsOf (the producer half rides the train; this leg runs on a scratch merge onto it)', true);
    else {
      const itP = await runCard(null);
      const fp = itP.facts || {};
      const entry = [...new Set((fp.secrets || []).map((x) => String(x.name || '').split(' · ')[0]))].join('、');
      const want = zhSays('{who} wants to run {tool} with “{entries}”', { who: fp.who, entries: entry, tool: (fp.tool || {}).name });
      await A.waitFor(`!!document.querySelector('${CARD7(itP.id)}')`, 15000); await unfold(A, CARD7(itP.id)); await A.evalJs(`document.querySelector('${CARD7(itP.id)}')?.scrollIntoView({ block: 'center' }); true`); await sleep(500);
      const pl = await A.evalJs(LOOK7(CARD7(itP.id))); await A.shot('r11-zh-1280-producer.png');
      check(`r11 ⑩ THE REAL PRODUCER (shot r11-zh-1280-producer.png): the door's own facts (v ${fp.v}, who «${fp.who}», ${(fp.secrets || []).length} secret(s) «${entry}») drawn as they are — «${pl && pl.headline}»; nothing the renderer read elsewhere`,
        fp.v === 2 && !!fp.who && fp.who !== 'ops watch' && !!entry && !!pl && pl.headline === want && gateOf(pl.cmd) && !pl.prose, { want, got: pl && pl.headline, facts: { v: fp.v, who: fp.who, secrets: (fp.secrets || []).map((x) => x.name) } });
      await release(itP);
    }
    await lap('⑩ done');
  } catch (e) { fail++; console.log('  ✗ ⑧ threw: ' + (e?.stack || e)); }
  check('no page threw', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) { fail++; console.log('  ✗ threw: ' + (e?.stack || e)); }

console.log(`  shots: ${SHOTS}`);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
