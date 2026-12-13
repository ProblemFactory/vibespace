#!/usr/bin/env node
// THE STARTS' INNER AGAINST THE BUILDER'S BOUND (B-3972 unit (ii-c), 主开发 r11806 (B) C1 + C2; lane bl-scratch).
// (ii-c) makes a remote start's inner command ride the ONE builder (src/remote-command.js) as one ENCODED argument; a start past
// RC.MAX_COMMAND is refused by name. C1: MEASURE FIRST — the REAL src/spawn/ssh.js ladder (its terminal and its chat's keeper road,
// the roads whose inner is an ssh argument), integration ON, every piece the HUB makes at its largest, each taken from its REAL
// producer (never a hand-typed string): the integration prelude with the hook-register line and the real config plan, the browser
// fragment and its pairs, the session token's assignment, the account's key assignment, the adapter's own flags and env (Claude:
// resume + fork + ask-rule mode + ultracode + worktree + the prompt-cache rows + the tool pick + the statusline + the account key;
// Codex: a degraded sandbox row + a tool pick, and the sandboxed terminal), the chat transport flags, the hub's nice prefix of the
// longest listed path; and the restore's hand-built inner (src/server/boot-restore.js) with a hub-made keeper id. What a person
// TYPES is minimal (no extra arguments, a short folder, a one-letter name) — the hub's own text alone.
// Each start's inner is encoded as the builder encodes an argument and printed against the bound.
// C2: THE RATCHET — the hub's own maximum, encoded, stays UNDER HALF the bound: a later growth of the prelude, the browser fragment
// or the settings table goes red HERE, never as a refusal on a person's machine.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 4000) : ''}`); } };

const RC = require(path.join(REPO, 'src/remote-command.js'));
const SL = require(path.join(REPO, 'src/spawn/ssh.js'));
const B = require(path.join(REPO, 'src/browser-profiles.js'));
const CLAUDE = require(path.join(REPO, 'src/harnesses/claude.js'));
const CODEX = require(path.join(REPO, 'src/harnesses/codex.js'));
const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
const SYNC = require(path.join(REPO, 'src/server/harness-config-sync.js')).create({ serverSetting: () => undefined, harnesses, adapterRegistry: { get: () => null }, activeSessions: new Map(), hookRegistrationSafe: () => true, runner: { last: () => null }, log() { }, warn() { } });
const BOUND = RC.MAX_COMMAND, HALF = Math.floor(BOUND / 2);
const enc = (s) => RC.encodeArg(String(s)).length;
const shq = (x) => `'${String(x).split("'").join(`'\\''`)}'`;
const unshq = (q) => (q.startsWith("'") && q.endsWith("'") ? q.slice(1, -1).split(`'\\''`).join("'") : null);

// THE HUB-MADE VALUES at their largest (each from its producer, or the producer's own shape where the hub mints it)
const SCR = scratchDir('start-inner');
fs.mkdirSync(path.join(SCR, 'editor'), { recursive: true }); fs.writeFileSync(path.join(SCR, 'editor', 'code'), '#!/bin/sh\n', { mode: 0o755 });   // the boot-made editor helper (data/bin/editor/code is made at boot, not tracked)
const ID = `sess-999999-${Date.now()}`;                       // ws-create's own id shape: 'sess-' + seq + '-' + Date.now()
const UUID = '0123abcd-4567-89ef-0123-456789abcdef';           // a resume / fork-at id: the CLI's own uuid
const BROWSER_KEY = 'bk-0011aabb';                             // browser-profiles' key shape (fixed length)
const BROWSER_PRE = B.remoteBrowserPrelude({ browserKey: BROWSER_KEY });   // production's socket base (/tmp): the instance passes none
const BROWSER_PAIRS = [...(B.browserEnvFor({ browserKey: BROWSER_KEY, variant: B.VARIANTS.H }) || [])];   // its «NAME=value» pairs (variant H: the remote one)
const ACCOUNT = { id: 'sub-0123456789ab', secret: { var: 'CLAUDE_CODE_OAUTH_TOKEN', value: 'never-in-the-line' } };   // the longest key assignment found (an oat; 73)
const PLAN = SYNC.cliConfigPlanB64();                           // the built-in harnesses' plan: their defaults ARE its largest
const RCMD = { claude: '/home/u/.local/bin/claude', codex: '/home/u/.local/bin/codex' };   // the machine's own login-shell answer (its fact, not the hub's)
const TYPED = { cwd: '/home/u/p', sessionName: 'n' };          // what a person types: minimal

const claudeSpec = (mode) => {
  const A = new CLAUDE.Adapter({ claudeCmd: '/opt/bin/claude', chatWrapper: '/w/chat', ptyWrapper: '/w/pty', buffersDir: '/b', supportsName: true });
  const bag = { ...SYNC.harnessSpawnSettings('claude'), brief: true, systemPromptSnapshot: 'off', excludeDynamicSystemPromptSections: true, autocompact: '1000000', disableModelFallback: true, tuiRenderer: 'classic' };
  const spec = A.buildSessionArgs({ ...TYPED, mode, model: 'claude-opus-5-5[1m]', permissionMode: 'acceptEdits', resumeId: UUID, fork: true, forkAt: UUID, effort: 'ultracode', outputStyle: 'Explanatory',
    tools: { allow: ['Bash'], deny: ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'WebFetch', 'WebSearch', 'NotebookEdit'] }, worktree: true, neutralizeKeyHelper: true, entryLabel: 'vibespace', settings: bag });
  let args = [...spec.args];
  const envPairs = Object.entries(spec.env || {}).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`);
  if (mode === 'terminal') { args = CLAUDE.spawn.statusline(args, '"$HOME"/.vibespace/bin/vibespace-usage'); envPairs.push(`VIBESPACE_ACCOUNT_KEY=${ACCOUNT.id}`); }   // ws-create's remote-terminal lines
  if (mode === 'chat') args = [...args, ...A.chatTransportArgs()];
  return { args, envPairs: [...envPairs, ...BROWSER_PAIRS] };
};
const codexSpec = (mode, sandboxSupported) => {
  const A = new CODEX.Adapter({ codexCmd: 'codex', codexSandboxSupported: sandboxSupported, chatWrapper: '/w/chat', ptyWrapper: '/w/pty' });
  const spec = A.buildSessionArgs({ ...TYPED, mode, model: 'gpt-5.5-codex', effort: 'xhigh', permissionMode: 'safe-yolo', tools: { approval: 'on-failure' }, outputStyle: 'pragmatic', fork: mode === 'chat', resumeId: UUID });
  return { args: [...spec.args], envPairs: [...Object.entries(spec.env || {}).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`), ...BROWSER_PAIRS] };
};

// THE LADDER, driven as test-session-spawn-line's driveS drives it — integration ON: the real tools folder, an editor helper, a
// session token, the real plan; a machine whose agent names the longest LISTED nice (the hub's own prefix at its longest)
const drive = async (mode, backend, { args, envPairs }) => {
  const sent = [], session = { agentToken: 'vsst_' + 'a'.repeat(24) };
  const hosts = new Proxy({ get: () => ({ id: 'ssh-m', name: 'm' }), connectedDevice: () => ({ helloInfo: () => ({ nicePath: '/opt/homebrew/bin/nice', platform: 'darwin' }) }) },
    { get: (t, k) => (k in t ? t[k] : (k === 'sshArgs' ? () => ['-o', 'BatchMode=yes', 'u@ssh-host'] : k === 'sshEnv' ? () => ({}) : (typeof k === 'string' ? async () => null : undefined))) });
  const ctx = { hosts, path, fs, os, AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: path.join(SCR, 'editor', 'code'), PORT: 3456, ownerWriteRefusal: () => null,
    cliConfigPlanB64: () => PLAN, serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: null };
  const c = { ctx, execFileAsync: async () => ({ stdout: '', stderr: '' }), ws: { send: (m) => sent.push(m) }, data: { reqId: 1, hostId: 'ssh-m' }, id: ID, backend, SP: {}, sessionMode: mode, session,
    cwd: TYPED.cwd, spawnAccount: backend === 'claude' ? ACCOUNT : null, integrationOn: true, spawnBrowserPre: BROWSER_PRE, needsClaudeLoginHelper: false, sweepOpts: () => ({}), h: { id: 'ssh-m', name: 'm' },
    shq, rcmd: RCMD[backend], rargs: args, spawnCmd: RCMD[backend], spawnArgs: args, spawnEnvPairs: envPairs, spawnCwd: TYPED.cwd };
  const ans = await SL[mode](c);
  const last = String((ans && ans.spawnArgs || []).slice(-1)[0] || '');
  // the terminal's inner rides quoted inside its dtach line («… sh -lc '<inner>'»); the keeper road's IS the ssh command's last word
  const inner = mode === 'terminal' ? unshq(last.slice(last.indexOf(' sh -lc ') + ' sh -lc '.length)) : last;
  return { sent, last, inner };
};

console.log('— C1: each start\'s inner, the hub\'s own text at its largest, encoded against the bound');
const rows = [];
const measure = async (what, mode, backend, spec) => {
  const r = await drive(mode, backend, spec);
  const inner = r.inner || '';
  const row = { what, raw: inner.length, encoded: enc(inner), today: r.last.length, sent: r.sent.length,
    has: { prelude: inner.includes('vibespace-hook-register.mjs') && inner.includes(PLAN), token: inner.includes(`.tok-${ID}`), browser: inner.includes(BROWSER_PRE), account: inner.includes(`${ACCOUNT.id}.key`) || backend !== 'claude', nice: inner.includes('/opt/homebrew/bin/nice') || r.last.includes('/opt/homebrew/bin/nice') } };
  rows.push(row);
  return row;
};
await measure('Claude, the ssh terminal', 'terminal', 'claude', claudeSpec('terminal'));
await measure('Claude, the ssh chat (the keeper road)', 'chat', 'claude', claudeSpec('chat'));
await measure('Codex, the ssh terminal (sandboxed)', 'terminal', 'codex', codexSpec('terminal', true));
await measure('Codex, the ssh chat (the keeper road, a degraded sandbox row)', 'chat', 'codex', codexSpec('chat', false));
await measure('Codex, the ssh chat (the keeper road, sandboxed)', 'chat', 'codex', codexSpec('chat', true));
// THE RESTORE: its inner is built by hand today (src/server/boot-restore.js) — the source's own text, the hub-made keeper id in its place
const BR = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
const rm = BR.match(/const inner = `(export PATH=[^`]*)`\s*\n\s*\+ `([^`]*--caps mayrun)`;/);
const restore = rm ? (rm[1] + rm[2]).split('${meta.keeperSid}').join(ID) : '';
rows.push({ what: 'the restore (its hand-built inner)', raw: restore.length, encoded: enc(restore), today: restore.length, sent: 0, has: { found: !!rm } });

const formed = rows.slice(0, 5).every((x) => x.raw > 0 && !x.sent && Object.values(x.has).every(Boolean)) && !!rm;
ok(formed, `every start formed on the REAL ladder with the hub's pieces in its inner (the integration prelude with the hook register and the real plan, the session token, the browser fragment, the account key, the hub's nice prefix) and the restore's own text found`, rows.map((x) => ({ what: x.what, has: x.has, sent: x.sent })));
const top = rows.reduce((a, b) => (b.encoded > a.encoded ? b : a), rows[0]);
for (const x of rows) console.log(`    ${x.what}: inner ${x.raw} raw → ${x.encoded} encoded (${(100 * x.encoded / BOUND).toFixed(1)} % of ${BOUND}; the release's command ${x.today} raw)`);
// C2: THE RATCHET
ok(top.encoded <= HALF, `C2 THE RATCHET: the hub's own largest start, encoded, is ${top.encoded} — under HALF the bound (${HALF}): «${top.what}»`, rows.map((x) => [x.what, x.encoded]));
const NUMBERS = rows.map((x) => `${x.what.replace(/^(\w+), the ssh /, '$1 ').replace(/ \(.*\)$/, '')} ${x.encoded}`).join(' · ');
console.log(fail ? `\n${fail} FAILED (${pass} passed) — ${NUMBERS}` : `\nALL PASS (${pass}) — encoded of ${BOUND}: ${NUMBERS}`);
process.exit(fail ? 1 : 0);
