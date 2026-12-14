#!/usr/bin/env node
// THE REMOTE STARTS THROUGH THE ONE BUILDER (B-3972 unit (ii-c), 主开发 r11806 (B) C1 + C2, r11876; lane bl-scratch).
// (ii-c) makes a remote start's line the ONE builder's form (src/remote-command.js): a FIXED script run by sh — holding the hub's own
// session id and its own priority prefix, nothing a person typed — and the inner (the folder, the name, the arguments, the first prompt,
// the stored ids, the prelude) as ONE encoded argument, decoded by that machine's sh. A start past RC.MAX_COMMAND is refused by name.
//   C1 + C2 THE MEASURE AND ITS RATCHET — the REAL src/spawn/ssh.js ladder (its terminal and its chat's keeper road: the roads whose line
//      is an ssh argument), integration ON, every piece the HUB makes at its largest, each from its REAL producer (the integration prelude
//      with the hook register and the real config plan, the browser fragment and its pairs, the session token's assignment, an account's
//      key assignment, the adapters' own flags and env, the chat transport flags, the hub's nice prefix of its longest listed path); and
//      the restore's line with a hub-made keeper id. What a person TYPES is minimal. The BUILT command — what the machine receives — is
//      measured against the bound (r11876 (2)), and the hub's own largest stays UNDER HALF of it: a later growth of the prelude, the
//      browser fragment or the settings table goes red HERE, never as a refusal on a person's machine.
//   N1 (r11876 (1)) THE FIXED SCRIPTS HOLD NOTHING A PERSON TYPED: a hostile folder and argument (quotes, a newline, «$(…)», a trailing
//      backslash) in the same start ride in the encoded argument and nowhere else; the script is the hub's own text; every shell this
//      machine holds hands the inner on byte for byte (a stand-in dtach first on the PATH writes what it got). RED (the release's line, a
//      copy) by the fish RULE MODEL (no test machine holds fish): a backslash before a quote is read otherwise — the built line is read
//      alike by both models.
//   N2 (C3, r11876 (3)) THE REFUSAL: a first prompt too long for one start is refused as the start's OWN failure card and nothing else —
//      code start_too_long, its words in three languages naming the ONE largest typed piece — before ANYTHING is sent (no tool ship, no
//      token file, no key, no session state); a start refused only after its ship (the device road fell back to the keeper) removes its
//      own token file. RED (the release's line, a copy): the start goes ahead.
//   N3 THE PLACEHOLDER: «__VS_OFFSET__» survives the encoding (letters and underscores); the wrappers' own text replace, applied to the
//      built line, hands the keeper the offset.
//   N4 (r11876 (4)) THE RESTORE: an orphan whose keeper id is in no alphabet of the hub's (a quote, a space, «$(…)») is probed and
//      ATTACHED — the real re-adopt, a stand-in ssh that runs the built probe under sh in a scratch home, a stand-in dtach — its line
//      decoding to the id whole and the placeholder. RED (the release's probe, a copy): the marker made, the conversation not attached.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { builtParts } from './lib/built-command.mjs';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 4000) : ''}`); } };
const skipped = [];
const notFormed = (tag, why) => { skipped.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };

const RC = require(path.join(REPO, 'src/remote-command.js'));
const SL = require(path.join(REPO, 'src/spawn/ssh.js'));
const B = require(path.join(REPO, 'src/browser-profiles.js'));
const CLAUDE = require(path.join(REPO, 'src/harnesses/claude.js'));
const CODEX = require(path.join(REPO, 'src/harnesses/codex.js'));
const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
const SYNC = require(path.join(REPO, 'src/server/harness-config-sync.js')).create({ serverSetting: () => undefined, harnesses, adapterRegistry: { get: () => null }, activeSessions: new Map(), hookRegistrationSafe: () => true, runner: { last: () => null }, log() { }, warn() { } });
const MC = mutantCopies('start-inner-bound', REPO);
const SSH_REL = 'src/spawn/ssh.js', SSH_SRC = fs.readFileSync(path.join(REPO, SSH_REL), 'utf8');
const BOUND = RC.MAX_COMMAND, HALF = Math.floor(BOUND / 2);
const shq = (x) => `'${String(x).split("'").join(`'\\''`)}'`;
const has = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const MARK = 'VS-B3972-MARK';

// THE HUB-MADE VALUES at their largest (each from its producer, or the producer's own shape where the hub mints it)
const SCR = scratchDir('start-inner');
fs.mkdirSync(path.join(SCR, 'editor'), { recursive: true }); fs.writeFileSync(path.join(SCR, 'editor', 'code'), '#!/bin/sh\n', { mode: 0o755 });   // the boot-made editor helper (data/bin/editor/code is made at boot, not tracked)
let seq = 0;
const newId = () => `sess-${999000 + (++seq)}-${Date.now()}`;   // ws-create's own id shape: 'sess-' + seq + '-' + Date.now()
const UUID = '0123abcd-4567-89ef-0123-456789abcdef';           // a resume / fork-at id: the CLI's own uuid
const BROWSER_KEY = 'bk-0011aabb';                             // browser-profiles' key shape (fixed length)
const BROWSER_PRE = B.remoteBrowserPrelude({ browserKey: BROWSER_KEY });   // production's socket base (/tmp): the instance passes none
const BROWSER_PAIRS = [...(B.browserEnvFor({ browserKey: BROWSER_KEY, variant: B.VARIANTS.H }) || [])];   // its «NAME=value» pairs (variant H: the remote one)
const ACCOUNT = { id: 'sub-0123456789ab', secret: { var: 'CLAUDE_CODE_OAUTH_TOKEN', value: 'never-in-the-line' } };   // the longest key assignment found (an oat; 73)
const PLAN = SYNC.cliConfigPlanB64();                           // the built-in harnesses' plan: their defaults ARE its largest
const RCMD = { claude: '/home/u/.local/bin/claude', codex: '/home/u/.local/bin/codex' };   // the machine's own login-shell answer (its fact, not the hub's)
const PREFIX = '/opt/homebrew/bin/nice -n 5';                   // the hub's own prefix of its longest listed path
const TYPED = { cwd: '/home/u/p', sessionName: 'n' };          // what a person types: minimal

const claudeSpec = (mode, extraArgs = []) => {
  const A = new CLAUDE.Adapter({ claudeCmd: '/opt/bin/claude', chatWrapper: '/w/chat', ptyWrapper: '/w/pty', buffersDir: '/b', supportsName: true });
  const bag = { ...SYNC.harnessSpawnSettings('claude'), brief: true, systemPromptSnapshot: 'off', excludeDynamicSystemPromptSections: true, autocompact: '1000000', disableModelFallback: true, tuiRenderer: 'classic' };
  const spec = A.buildSessionArgs({ ...TYPED, mode, model: 'claude-opus-5-5[1m]', permissionMode: 'acceptEdits', resumeId: UUID, fork: true, forkAt: UUID, effort: 'ultracode', outputStyle: 'Explanatory',
    tools: { allow: ['Bash'], deny: ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'WebFetch', 'WebSearch', 'NotebookEdit'] }, worktree: true, neutralizeKeyHelper: true, entryLabel: 'vibespace', settings: bag, extraArgs });
  let args = [...spec.args];
  const envPairs = Object.entries(spec.env || {}).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`);
  if (mode === 'terminal') { args = CLAUDE.spawn.statusline(args, '"$HOME"/.vibespace/bin/vibespace-usage'); envPairs.push(`VIBESPACE_ACCOUNT_KEY=${ACCOUNT.id}`); }   // ws-create's remote-terminal lines
  if (mode === 'chat') args = [...args, ...A.chatTransportArgs()];
  return { args, envPairs: [...envPairs, ...BROWSER_PAIRS] };
};
const codexSpec = (mode, sandboxSupported, initialPrompt = '', sessionName = TYPED.sessionName) => {
  const A = new CODEX.Adapter({ codexCmd: 'codex', codexSandboxSupported: sandboxSupported, chatWrapper: '/w/chat', ptyWrapper: '/w/pty' });
  const spec = A.buildSessionArgs({ ...TYPED, sessionName, mode, model: 'gpt-5.5-codex', effort: 'xhigh', permissionMode: 'safe-yolo', tools: { approval: 'on-failure' }, outputStyle: 'pragmatic', fork: mode === 'chat', resumeId: UUID, initialPrompt });
  return { args: [...spec.args], envPairs: [...Object.entries(spec.env || {}).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`), ...BROWSER_PAIRS] };
};

// THE LADDER, driven as test-session-spawn-line's driveS drives it — integration ON: the real tools folder, an editor helper, a session
// token, the real plan; a machine whose agent names the longest LISTED nice; every execFileAsync call recorded (what was sent there)
const drive = async (mode, backend, { args, envPairs }, { Lm = SL, cwd = TYPED.cwd, data = {}, agentd = null } = {}) => {
  const sent = [], calls = [], session = { agentToken: 'vsst_' + 'a'.repeat(24) }, id = newId();
  const hosts = new Proxy({ get: () => ({ id: 'ssh-m', name: 'm' }), connectedDevice: () => ({ helloInfo: () => ({ nicePath: '/opt/homebrew/bin/nice', platform: 'darwin' }) }) },
    { get: (t, k) => (k in t ? t[k] : (k === 'sshArgs' ? () => ['-o', 'BatchMode=yes', 'u@ssh-host'] : k === 'sshEnv' ? () => ({}) : (typeof k === 'string' ? async () => null : undefined))) });
  const ctx = { hosts, path, fs, os, AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: path.join(SCR, 'editor', 'code'), PORT: 3456, ownerWriteRefusal: () => null,
    cliConfigPlanB64: () => PLAN, serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: agentd };
  const c = { ctx, execFileAsync: async (prog, a) => { calls.push([prog, ...(a || [])]); return { stdout: '', stderr: '' }; }, ws: { send: (m) => sent.push(JSON.parse(m)) }, data: { reqId: 1, hostId: 'ssh-m', ...data }, id, backend, SP: {}, sessionMode: mode, session,
    cwd, spawnAccount: backend === 'claude' ? ACCOUNT : null, integrationOn: true, spawnBrowserPre: BROWSER_PRE, needsClaudeLoginHelper: false, sweepOpts: () => ({}), h: { id: 'ssh-m', name: 'm' },
    shq, rcmd: RCMD[backend], rargs: args, spawnCmd: RCMD[backend], spawnArgs: args, spawnEnvPairs: envPairs, spawnCwd: cwd };
  const ans = await Lm[mode](c);
  const last = String((ans && ans.spawnArgs || []).slice(-1)[0] || '');
  return { id, sent, calls, session, ans, last, parts: builtParts(last) };
};

console.log('— C1 + C2: each start\'s BUILT line, the hub\'s own text at its largest, against the bound');
const rows = [];
const measure = async (what, mode, backend, spec) => {
  const r = await drive(mode, backend, spec);
  const inner = (r.parts && r.parts.args[0]) || '';
  const row = { what, inner: inner.length, built: r.last.length, isBuilt: RC.isBuilt(r.last), sent: r.sent.length,
    has: { prelude: inner.includes('vibespace-hook-register.mjs') && inner.includes(PLAN), token: inner.includes(`.tok-${r.id}`), browser: inner.includes(BROWSER_PRE), account: inner.includes(`${ACCOUNT.id}.key`) || backend !== 'claude', nice: (r.parts ? r.parts.script + inner : '').includes('/opt/homebrew/bin/nice') } };
  rows.push(row);
  return r;
};
await measure('Claude, the ssh terminal', 'terminal', 'claude', claudeSpec('terminal'));
const kChat = await measure('Claude, the ssh chat (the keeper road)', 'chat', 'claude', claudeSpec('chat'));
await measure('Codex, the ssh terminal (sandboxed)', 'terminal', 'codex', codexSpec('terminal', true));
await measure('Codex, the ssh chat (the keeper road, a degraded sandbox row)', 'chat', 'codex', codexSpec('chat', false));
await measure('Codex, the ssh chat (the keeper road, sandboxed)', 'chat', 'codex', codexSpec('chat', true));
// THE RESTORE: its line built as src/server/boot-restore.js builds it, the source's own script text, a hub-made keeper id
const BR = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
const rm = BR.match(/const restoreScript = `([^`]*)`\s*\n\s*\+ `\$\{RC\.decodeArg\('k', 1\)\}; \$\{RC\.decodeArg\('o', 2\)\}; ([^`]*)`;/);
const restoreLine = rm ? RC.remoteCommand(`${rm[1]}${RC.decodeArg('k', 1)}; ${RC.decodeArg('o', 2)}; ${rm[2]}`, [newId(), '__VS_OFFSET__']) : '';
rows.push({ what: 'the restore', inner: restoreLine.length, built: restoreLine.length, isBuilt: RC.isBuilt(restoreLine), sent: 0, has: { found: !!rm } });
const formed = rows.every((x) => x.built > 0 && x.isBuilt && !x.sent && Object.values(x.has).every(Boolean));
ok(formed, 'every start formed on the REAL ladder, its line the builder\'s form, with the hub\'s pieces in its inner (the integration prelude with the hook register and the real plan, the session token, the browser fragment, the account key, the hub\'s nice prefix) and the restore\'s own script found', rows.map((x) => ({ what: x.what, isBuilt: x.isBuilt, has: x.has, sent: x.sent })));
const top = rows.reduce((a, b) => (b.built > a.built ? b : a), rows[0]);
for (const x of rows) console.log(`    ${x.what}: the inner ${x.inner} → the built line ${x.built} (${(100 * x.built / BOUND).toFixed(1)} % of ${BOUND})`);
ok(top.built <= HALF, `C2 THE RATCHET: the hub's own largest start, BUILT (what the machine receives), is ${top.built} — under HALF the bound (${HALF}): «${top.what}»`, rows.map((x) => [x.what, x.built]));

console.log('— N1 (r11876 (1)): the fixed scripts hold nothing a person typed');
const HOSTILE_DIR = `/home/u/p'q"r $(touch ${MARK}) \`touch ${MARK}\`\n\\`;   // a quote of each kind, «$(…)», a backquote, a newline, a trailing backslash
const HOSTILE_ARG = `x'\\"; touch ${MARK}; #\\`;
const tHost = await drive('terminal', 'claude', claudeSpec('terminal', ['--append-system-prompt', HOSTILE_ARG]), { cwd: HOSTILE_DIR });
const kHost = await drive('chat', 'claude', claudeSpec('chat', ['--append-system-prompt', HOSTILE_ARG]), { cwd: HOSTILE_DIR });
const scriptClean = (r, expected) => !!r.parts && r.parts.script === expected && ![HOSTILE_DIR, HOSTILE_ARG, MARK, '\n', '$(touch', '`'].some((t) => r.parts.script.includes(t));
const tExpected = `${RC.decodeArg('i', 1)}; exec dtach -A /tmp/vs-${tHost.id} -r winch ${PREFIX} sh -lc "$i"`;
const kExpected = `${RC.decodeArg('i', 1)}; exec sh -c "$i"`;
const inArg = (r) => !!r.parts && r.parts.args.length === 1 && r.parts.args[0].includes(shq(HOSTILE_DIR)) && r.parts.args[0].includes(shq(HOSTILE_ARG));
ok(RC.isBuilt(tHost.last) && RC.isBuilt(kHost.last) && scriptClean(tHost, tExpected) && scriptClean(kHost, kExpected) && inArg(tHost) && inArg(kHost),
  'a hostile folder and argument in the same start (quotes, «$(…)», a backquote, a newline, a trailing backslash): each line is the builder\'s form, its script the hub\'s own text exactly (the session id and the priority prefix, nothing typed), the typed pieces whole in the ONE encoded argument and nowhere else',
  { t: tHost.parts && tHost.parts.script, k: kHost.parts && kHost.parts.script });
// every shell this machine holds hands the inner on byte for byte: the built terminal line run by each LOGIN shell, a stand-in dtach first
const SHELL_LIST = [['sh', ['sh']], ['dash', ['dash']], ['bash', ['bash']], ['zsh', ['zsh']], ['ksh', ['ksh']], ['mksh', ['mksh']], ['busybox sh', ['busybox', 'sh']], ['busybox ash', ['busybox', 'ash']]];
const SHELLS = SHELL_LIST.filter(([, argv]) => !!has(argv[0]) && (argv[0] !== 'busybox' || cp.spawnSync(argv[0], [argv[1], '-c', 'true']).status === 0));
const byShell = [];
for (const [name, argv] of SHELLS) {
  const d = scratchDir(`n1-${name.replace(/\W+/g, '-')}`), bin = path.join(d, 'bin'), got = path.join(d, 'got');
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'dtach'), `#!/bin/sh\nfor a; do last=$a; done\nprintf '%s' "$last" > '${got}'\n`, { mode: 0o755 });   // the stand-in: the inner it was handed, and nothing run
  const r = cp.spawnSync(argv[0], [...argv.slice(1), '-c', tHost.last], { cwd: d, env: { PATH: `${bin}:${process.env.PATH}`, HOME: d, LANG: 'C.UTF-8' }, encoding: 'utf8', timeout: 20000 });
  const inner = fs.existsSync(got) ? fs.readFileSync(got, 'utf8') : null;
  byShell.push({ name, status: r.status, same: inner === tHost.parts.args[0], marked: fs.existsSync(path.join(d, MARK)) });
}
if (!SHELLS.length) notFormed('N1 every shell', 'no shell found on this machine');
else ok(byShell.every((x) => x.status === 0 && x.same && !x.marked), `the built terminal line run by every shell this machine holds (${byShell.map((x) => x.name).join(', ')}): the stand-in dtach got the inner byte for byte, no marker made`, byShell);
// THE FISH RULE MODEL (no test machine holds fish): inside single quotes fish reads «\'» as a quote and «\\» as a backslash; POSIX reads
// both literally. A line is read ALIKE when both models give the same words.
const words = (line, fish) => {
  const out = []; let w = null, i = 0;
  const push = () => { if (w !== null) out.push(w); w = null; };
  while (i < line.length) {
    const ch = line[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') { push(); i++; continue; }
    w = w || '';
    if (ch === "'") { i++; for (;;) { if (i >= line.length) return out.concat(['<UNCLOSED>']); const c = line[i]; if (c === "'") { i++; break; } if (fish && c === '\\' && (line[i + 1] === "'" || line[i + 1] === '\\')) { w += line[i + 1]; i += 2; continue; } w += c; i++; } continue; }
    if (ch === '"') { i++; for (;;) { if (i >= line.length) return out.concat(['<UNCLOSED>']); const c = line[i]; if (c === '"') { i++; break; } if (c === '\\' && '$`"\\\n'.includes(line[i + 1])) { w += line[i + 1]; i += 2; continue; } w += c; i++; } continue; }
    if (ch === '\\' && i + 1 < line.length) { w += line[i + 1]; i += 2; continue; }
    w += ch; i++;
  }
  push(); return out;
};
const alike = (line) => JSON.stringify(words(line, false)) === JSON.stringify(words(line, true));
const RELEASE_T = MC.load(SSH_REL, anchored(anchored(SSH_SRC,
  "            if (await refusedFirst(tInner, TERMINAL_SCRIPT(id, tPri.priority))) return;\n", '', 'the bound read first'),
  "RC.remoteCommand(TERMINAL_SCRIPT(id, tPri.priority), [innerT])", "`dtach -A /tmp/vs-${id} -r winch ${priorityArgv(tPri.priority).map((x) => x + ' ').join('')}sh -lc ${shq(innerT)}`", 'the release\'s terminal line'), 'release-terminal');
const tRel = await drive('terminal', 'claude', claudeSpec('terminal', ['--append-system-prompt', HOSTILE_ARG]), { cwd: HOSTILE_DIR, Lm: RELEASE_T });
ok(alike(tHost.last) && alike(kHost.last) && !alike(tRel.last),
  'THE FISH RULE MODEL: the built terminal and keeper lines are read ALIKE by POSIX and by fish — RED (the release\'s terminal line, a copy, the same hostile start): fish reads it otherwise (a backslash before a quote inside a quoted span)');

console.log('— N2 (C3, r11876 (3)): a start too long is its own failure card, and nothing is sent');
const LONG = '漢'.repeat(5000);   // a first prompt of 5,000 Chinese characters: 75,000 encoded
const z = await drive('terminal', 'codex', codexSpec('terminal', true, LONG), { data: { initialPrompt: LONG } });
const card = z.sent[0];
// r11879 W1: the card speaks in what the person TYPED — the piece's characters as typed and ABOUT HOW MANY FIT (rounded down); no
// «encoded»; and the figure holds: a prompt of exactly that many characters starts
const FIT = card && card.i18n && card.i18n.params ? Number(card.i18n.params.fit) : NaN;
const cardRight = z.ans === undefined && z.sent.length === 1 && card && card.type === 'error' && card.code === 'start_too_long' && card.reqId === 1
  && card.i18n && card.i18n.params && card.i18n.params.piece === 'the first prompt' && card.i18n.params.chars === '5000' && FIT > 0 && FIT < 5000 && JSON.stringify(card.i18n.words) === '["piece"]'
  && /not started on m: the first prompt has 5000 characters, and about \d+ fit in one start to that machine\. Nothing was started\./.test(card.message) && !/encoded|path/.test(card.message);
const zFit = FIT > 0 ? await drive('terminal', 'codex', codexSpec('terminal', true, '漢'.repeat(FIT)), { data: { initialPrompt: '漢'.repeat(FIT) } }) : null;
const fitHolds = !!zFit && zFit.ans !== undefined && !zFit.sent.length && RC.isBuilt(zFit.last);
const left = { calls: z.calls.length, host: z.session.host || null, port: z.session._remotePort || null, keeper: z.session.keeperSid || null };
const zRel = await drive('terminal', 'codex', codexSpec('terminal', true, LONG), { data: { initialPrompt: LONG }, Lm: RELEASE_T });
ok(cardRight && fitHolds && !left.calls && !left.host && !left.port && !left.keeper && zRel.ans !== undefined && !zRel.sent.length,
  `a first prompt of 5,000 Chinese characters: refused as the start's own failure card — ONE message (code start_too_long: «the first prompt has 5000 characters, and about ${FIT} fit in one start to that machine. Nothing was started.»), and a prompt of exactly ${FIT} starts; no answer to spawn, NOTHING sent to that machine (no ship, no token, no key) and no session state — RED (the release's line, a copy): the start goes ahead`,
  { card, left, fit: { FIT, started: !!(zFit && zFit.ans), sent: zFit && zFit.sent }, rel: { ans: !!zRel.ans, sent: zRel.sent.length } });
const LONG_NAME = '名'.repeat(5000);
const kLong = await drive('chat', 'codex', codexSpec('chat', true, '', LONG_NAME), { data: { sessionName: LONG_NAME }, agentd: { lockedWhy: () => null, agentdDir: path.join(SCR, 'agentd'), attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => { throw new Error('provisioning refused (a stand-in)'); } } });
// (the device road may carry a long start, so the bound is read where its keeper fallback builds: AFTER the ship — its own token file goes)
const rmCall = kLong.calls.map((cl) => builtParts(String(cl[cl.length - 1]))).find((p) => p && /rm -f "\$HOME\/\.vibespace\/bin\/\$t"/.test(p.script));
const named = (cs) => cs.find((m) => m && m.code === 'start_too_long');
const kCard = named(kLong.sent);
ok(!!kCard && kCard.i18n.params.piece === 'the conversation’s name' && kLong.ans === undefined && !!rmCall && rmCall.args[0] === `.tok-${kLong.id}`,
  'a start refused only after its ship (the device road fell back to the keeper, a name of 5,000 characters): the same card, naming «the conversation’s name», and its OWN token file removed on that machine (one built command, the file named in its encoded argument)',
  { card: kCard, rm: rmCall, calls: kLong.calls.length });
// r11879 W1: a start too long by a piece NO PERSON TYPED (a stored value in its env): taking any typed piece away whole would still not fit,
// so the card names NONE — RED (a copy that names the largest typed piece anyway, as the unit's first card did): a piece blamed that is not the cause
const WHOLE_RED = MC.load(SSH_REL, anchored(SSH_SRC, 'const best = fitting[0] || null;', "const best = fitting[0] || [...sized].sort((a, b) => b.cost - a.cost)[0] || { words: TYPED_PIECES[0][1], chars: 0, cost: 0 };", 'a piece named that is not the cause'), 'card-blames');
const stored = () => { const sp = claudeSpec('terminal'); return { ...sp, envPairs: [...sp.envPairs, `X_STORED=${'v'.repeat(70000)}`] }; };
const w0 = await drive('terminal', 'claude', stored()), w1 = await drive('terminal', 'claude', stored(), { Lm: WHOLE_RED });
const c0 = w0.sent[0], c1 = w1.sent[0];
ok(!!c0 && c0.code === 'start_too_long' && w0.ans === undefined && !w0.calls.length && !(c0.i18n.params || {}).piece && /^This conversation was not started on m: the start is too long to send to that machine in one go\. Nothing was started\.$/.test(c0.message)
  && !!c1 && c1.code === 'start_too_long' && !!(c1.i18n.params || {}).piece,
  'a start too long by a stored value no person typed (70,000 characters in its env): the card names NO piece («the start is too long to send to that machine in one go»), nothing sent — RED (a copy naming the largest typed piece anyway): a piece blamed that is not the cause',
  { c0, c1: c1 && { piece: c1.i18n.params.piece, chars: c1.i18n.params.chars } });
const WHOLE_KEY = 'This conversation was not started on {machine}: the start is too long to send to that machine in one go. Nothing was started.';
const dicts = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default));
const KEYS = [card && card.i18n && card.i18n.key, WHOLE_KEY, 'the extra arguments', 'the first prompt', 'the folder', 'the conversation’s name'];
const missing = dicts.flatMap((d, i) => KEYS.filter((k) => !k || typeof d[k] !== 'string' || !d[k].trim()).map((k) => `${['zh', 'ja'][i]}: ${String(k).slice(0, 40)}`));
ok(!missing.length && dicts.every((d) => ['{machine}', '{piece}', '{chars}', '{fit}'].every((x) => d[KEYS[0]].includes(x)) && d[WHOLE_KEY].includes('{machine}')), 'its words in three languages: the card\'s two sentences and the four pieces it may name, in zh and ja, every parameter kept', missing);

console.log('— N3: the placeholder survives the encoding');
const WRAPPER_REPLACE = "args.map((a) => a.split('__VS_OFFSET__').join(String(remoteOffset)))";
const wrappersHold = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8').includes(WRAPPER_REPLACE) && fs.readFileSync(path.join(REPO, 'data/bin/chat-wrapper.js'), 'utf8').includes("args.map(a => a.split('__VS_OFFSET__').join(String(remoteOffset)))");
const replaced = (line) => line.split('__VS_OFFSET__').join('4096');   // the wrappers' own replace, on the built line
const kAfter = builtParts(replaced(kChat.last)), rAfter = builtParts(replaced(restoreLine));
ok(wrappersHold && kChat.last.includes('__VS_OFFSET__') && !!kAfter && / 4096 --caps mayrun/.test(kAfter.args[0]) && !kAfter.args[0].includes('__VS_OFFSET__') && !!rAfter && rAfter.args[1] === '4096',
  'the wrappers\' text replace (both wrappers, read in their source) finds «__VS_OFFSET__» in the BUILT keeper and restore lines; the decoded inner hands the keeper the offset', { k: kAfter && kAfter.args[0].slice(-120), r: rAfter && rAfter.args });

console.log('— N4 (r11876 (4)): a restore whose keeper id is in no alphabet of the hub\'s is probed and ATTACHED');
const BR_REL = 'src/server/boot-restore.js';
const BR_RED = MC.load(BR_REL, anchored(BR, "const probe = `${RC.decodeArg('k', 1)}; K=\"$HOME/.vibespace/run/$k.json\"; [ -e \"$K\" ] || exit 3; `", "const probe = `K=\"$HOME/.vibespace/run/${meta.keeperSid}.json\"; [ -e \"$K\" ] || exit 3; `", 'the release\'s probe'), 'release-probe');
const readopt = async (BRm, sid) => {
  const d = scratchDir(`n4-${BRm === BR_RED ? 'red' : 'tip'}`), meta = path.join(d, 'meta'), bufs = path.join(d, 'bufs'), socks = path.join(d, 'socks'), home = path.join(d, 'home'), bin = path.join(d, 'bin'), got = path.join(d, 'dtach-argv');
  for (const x of [meta, bufs, socks, path.join(home, '.vibespace', 'run'), bin]) fs.mkdirSync(x, { recursive: true });
  fs.writeFileSync(path.join(home, '.vibespace', 'run', `${sid}.json`), JSON.stringify({ childPid: process.pid }));   // the keeper's record: its child alive
  fs.writeFileSync(path.join(meta, 'cw-n4.json.orphan'), JSON.stringify({ host: 'ssh-m', keeperSid: sid, mode: 'chat', backend: 'claude', claudeSessionId: 'c1d2e3f4-0000-4000-8000-000000000001', name: 'n4' }));
  fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\nfor a; do last=$a; done\ncd '${d}' && HOME='${home}' exec sh -c "$last"\n`, { mode: 0o755 });   // a stand-in machine: runs the command it was handed
  const dtach = path.join(bin, 'dtach-standin'); fs.writeFileSync(dtach, `#!/bin/sh\nprintf '%s\\0' "$@" > '${got}'\nsleep 1\n`, { mode: 0o755 });
  const activeSessions = new Map(), h = { id: 'ssh-m', name: 'm' };
  const hosts = { held: () => false, get: () => h, sshArgs: () => ['-o', 'BatchMode=yes', 'u@ssh-host'], sshEnv: () => ({ ...process.env, PATH: `${bin}:${process.env.PATH}` }) };
  const inst = BRm.create({ rootDir: d, PORT: 3456, BUFFERS_DIR: bufs, META_DIR: meta, SOCKETS_DIR: socks, DTACH_CMD: dtach, NODE_CMD: process.execPath, CHAT_WRAPPER: '/w/chat-wrapper.js', activeSessions, sessionCounterRef: { value: 0 },
    attachToDtach: () => { }, setupSessionPty: () => { }, readSessionMeta: () => null, writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { },
    refreshWebuiPids: () => { }, getHosts: () => hosts, getDialBridge: () => null, agentEnv: () => ({ PATH: process.env.PATH }) });
  let err = null;
  try { await inst.readoptOrphanKeeperSessions(); } catch (e) { err = String((e && e.stack) || e).slice(0, 600); }
  for (let k = 0; k < 100 && !fs.existsSync(got); k++) await new Promise((r) => setTimeout(r, 20));   // the stand-in dtach's own write (the pty starts it)
  const argv = fs.existsSync(got) ? fs.readFileSync(got, 'utf8').split('\0') : [];
  const line = argv.find((a) => a.startsWith("sh -c '")) || null;
  const s = [...activeSessions.values()][0] || null;
  return { err, attached: activeSessions.size, keeperSid: s ? s.keeperSid : null, parts: line ? builtParts(line) : null, marked: fs.existsSync(path.join(d, MARK)) || fs.existsSync(path.join(home, MARK)) };
};
const SID = `k"x '$(touch ${MARK}) y`;   // a hand-edited record: a double and a single quote, «$(…)», spaces — outside every alphabet of the hub's
let n4 = null, n4r = null;
try { n4 = await readopt(require(path.join(REPO, BR_REL)), SID); n4r = await readopt(BR_RED, SID); } catch (e) { n4 = { threw: String((e && e.stack) || e).slice(0, 800) }; }
ok(!!n4 && !n4.threw && !n4.err && n4.attached === 1 && n4.keeperSid === SID && !!n4.parts && n4.parts.args[0] === SID && n4.parts.args[1] === '__VS_OFFSET__' && !n4.marked && !!n4r && n4r.attached === 0,
  'the real re-adopt, a keeper id in no alphabet of the hub\'s: probed by the built probe (the record found under that very name) and ATTACHED — the conversation registered, its line decoding to the id whole and the placeholder, no marker — RED (the release\'s probe, a copy): the conversation not attached',
  { n4: n4 && { ...n4, parts: n4.parts && n4.parts.args }, red: n4r && { attached: n4r.attached, marked: n4r.marked, err: n4r.err } });

const NUMBERS = rows.map((x) => `${x.what.replace(/^(\w+), the ssh /, '$1 ').replace(/ \(.*\)$/, '')} ${x.built}`).join(' · ');
const NF = skipped.length ? `, ${skipped.length} NOT FORMED: ${skipped.join('; ')}` : '';
console.log(fail ? `\n${fail} FAILED (${pass} passed${NF}) — ${NUMBERS}` : `\nALL PASS (${pass}${NF}) — built of ${BOUND}: ${NUMBERS}`);
process.exit(fail ? 1 : 0);
