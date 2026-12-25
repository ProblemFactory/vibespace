#!/usr/bin/env node
// THE REMOTE STARTS THROUGH THE ONE BUILDER (B-3972 unit (ii-c), 主开发 r11806 (B) C1 + C2, r11876; lane bl-scratch).
// (ii-c) makes a remote start's line the ONE builder's form (src/remote-command.js): a FIXED script run by sh — holding the hub's own
// session id and its own priority prefix, nothing a person typed — and the inner (the folder, the name, the arguments, the first prompt,
// the stored ids, the prelude) as ONE encoded argument, decoded by that machine's sh. A start past RC.MAX_COMMAND is refused by name.
//   C1 + C2 THE MEASURE AND ITS RATCHET — the REAL src/spawn/ssh.js ladder (its terminal and its chat's keeper road: the roads whose line
//      is an ssh argument), integration ON, every piece the HUB makes at its largest, each from its REAL producer (the integration prelude
//      — the hook register NOT in it: on the train it runs in a bounded call of its own, B-1bdf unit 2a — the browser fragment and its pairs, the session token's assignment, an account's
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
const PRELUDE_ON = require(path.join(REPO, 'src/remote-shell.js')).buildRemoteShellPrelude({ toolsOnPath: true, withNodeFinder: true });   // the integration prelude as the train composes it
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
  if (mode === 'chat') { const text = args.splice(A.flagsEnd(args)); for (const fl of A.chatTransportArgs()) { if (!args.includes(fl[0])) args.push(...fl); } args.push(...text); }   // ws-create's own words: each pair's flag and value, flat (r11915 S5: a spread of the pairs handed the road «--output-format,stream-json»)
  return { args, envPairs: [...envPairs, ...BROWSER_PAIRS] };
};
const codexSpec = (mode, sandboxSupported, initialPrompt = '', sessionName = TYPED.sessionName) => {
  const A = new CODEX.Adapter({ codexCmd: 'codex', codexSandboxSupported: sandboxSupported, chatWrapper: '/w/chat', ptyWrapper: '/w/pty' });
  const spec = A.buildSessionArgs({ ...TYPED, sessionName, mode, model: 'gpt-5.5-codex', effort: 'xhigh', permissionMode: 'safe-yolo', tools: { approval: 'on-failure' }, outputStyle: 'pragmatic', fork: mode === 'chat', resumeId: UUID, initialPrompt });
  return { args: [...spec.args], envPairs: [...Object.entries(spec.env || {}).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`), ...BROWSER_PAIRS] };
};

// THE LADDER, driven as test-session-spawn-line's driveS drives it — integration ON: the real tools folder, an editor helper, a session
// token, the real plan; a machine whose agent names the longest LISTED nice; every execFileAsync call recorded (what was sent there)
const drive = async (mode, backend, { args, envPairs }, { Lm = SL, cwd = TYPED.cwd, data = {}, agentd = null, integration = true, browser = BROWSER_PRE, rcmd = RCMD[backend] } = {}) => {
  const sent = [], calls = [], session = { agentToken: 'vsst_' + 'a'.repeat(24) }, id = newId(); let back = null;   // `back`: what takes back what this start laid, as the create is handed it
  const hosts = new Proxy({ get: () => ({ id: 'ssh-m', name: 'm' }), connectedDevice: () => ({ helloInfo: () => ({ nicePath: '/opt/homebrew/bin/nice', platform: 'darwin' }) }) },
    { get: (t, k) => (k in t ? t[k] : (k === 'sshArgs' ? () => ['-o', 'BatchMode=yes', 'u@ssh-host'] : k === 'sshEnv' ? () => ({}) : (typeof k === 'string' ? async () => null : undefined))) });
  const ctx = { hosts, path, fs, os, AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: path.join(SCR, 'editor', 'code'), PORT: 3456, ownerWriteRefusal: () => null,
    cliConfigPlanB64: () => PLAN, serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: agentd };
  const c = { ctx, execFileAsync: async (prog, a) => { calls.push([prog, ...(a || [])]); return { stdout: '', stderr: '' }; }, ws: { send: (m) => sent.push(JSON.parse(m)) }, data: { reqId: 1, hostId: 'ssh-m', ...data }, id, backend, SP: {}, sessionMode: mode, session,
    cwd, spawnAccount: backend === 'claude' ? ACCOUNT : null, integrationOn: integration, spawnBrowserPre: browser, needsClaudeLoginHelper: false, sweepOpts: () => ({}), h: { id: 'ssh-m', name: 'm' },
    shq, rcmd, rargs: args, laid: (f) => { back = f; }, spawnCmd: rcmd, spawnArgs: args, spawnEnvPairs: envPairs, spawnCwd: cwd };   // rcmd: the ask's answer (N7's terminal: a stand-in CLI in the scene's home)
  const ans = await Lm[mode](c); if (!ans && back) await back();   // …and runs it behind a refusal: HERE THIS DRIVER DOES, in the create's place (that the create does: test-start-laid-there)
  const last = String((ans && ans.spawnArgs || []).slice(-1)[0] || '');
  return { id, sent, calls, session, ans, last, parts: builtParts(last) };
};

console.log('— C1 + C2: each start\'s BUILT line, the hub\'s own text at its largest, against the bound');
const rows = [];
const measure = async (what, mode, backend, spec) => {
  const r = await drive(mode, backend, spec);
  const inner = (r.parts && r.parts.args[0]) || '';
  const row = { what, inner: inner.length, built: r.last.length, isBuilt: RC.isBuilt(r.last), sent: r.sent.length,
    has: { prelude: inner.includes(PRELUDE_ON) && !inner.includes('vibespace-hook-register.mjs'), token: inner.includes(`.tok-${r.id}`), browser: inner.includes(BROWSER_PRE), account: inner.includes(`${ACCOUNT.id}.key`) || backend !== 'claude', nice: (r.parts ? r.parts.script + inner : '').includes('/opt/homebrew/bin/nice') } };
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
const BRM = require(path.join(REPO, 'src/server/boot-restore.js'));
const restoreLine = typeof BRM.restoreScript === 'function' ? RC.remoteCommand(BRM.restoreScript(), [newId(), '__VS_OFFSET__']) : '';
rows.push({ what: 'the restore', inner: restoreLine.length, built: restoreLine.length, isBuilt: RC.isBuilt(restoreLine), sent: 0, has: { found: typeof BRM.restoreScript === 'function', finder: restoreLine.includes('VS_NODE') } });
const formed = rows.every((x) => x.built > 0 && x.isBuilt && !x.sent && Object.values(x.has).every(Boolean));
ok(formed, 'every start formed on the REAL ladder, its line the builder\'s form, with the hub\'s pieces in its inner (the integration prelude, no register in it — its own bounded call on the train, B-1bdf unit 2a —, the session token, the browser fragment, the account key, the hub\'s nice prefix) and the restore\'s own script found', rows.map((x) => ({ what: x.what, isBuilt: x.isBuilt, has: x.has, sent: x.sent })));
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
  "            if (await refusedFirst(tInner, TERMINAL_SCRIPT(id, tPri.priority), tBase)) return;\n", '', 'the bound read first'),
  "RC.remoteCommand(TERMINAL_SCRIPT(id, tPri.priority), [innerT])", "`dtach -A /tmp/vs-${id} -r winch ${priorityArgv(tPri.priority).map((x) => x + ' ').join('')}sh -lc ${shq(innerT)}`", 'the release\'s terminal line'), 'release-terminal');
const tRel = await drive('terminal', 'claude', claudeSpec('terminal', ['--append-system-prompt', HOSTILE_ARG]), { cwd: HOSTILE_DIR, Lm: RELEASE_T });
ok(alike(tHost.last) && alike(kHost.last) && !alike(tRel.last),
  'THE FISH RULE MODEL: the built terminal and keeper lines are read ALIKE by POSIX and by fish — RED (the release\'s terminal line, a copy, the same hostile start): fish reads it otherwise (a backslash before a quote inside a quoted span)');

console.log('— N2 (C3, r11876 (3)): a start too long is its own failure card, and nothing is sent');
const LONG = '漢'.repeat(5000);   // a first prompt of 5,000 Chinese characters: 75,000 encoded
const z = await drive('terminal', 'codex', codexSpec('terminal', true, LONG), { data: { initialPrompt: LONG } });
const card = z.sent[0];
// r11879 W1, r11915 (a): the card speaks in what the person TYPED — the piece's characters as typed and how many of its FIRST characters
// fit; no «encoded»; and the figure holds: a prompt of exactly that many characters starts
const FIT = card && card.i18n && card.i18n.params ? Number(card.i18n.params.fit) : NaN;
const cardRight = z.ans === undefined && z.sent.length === 1 && card && card.type === 'error' && card.code === 'start_too_long' && card.reqId === 1
  && card.i18n && card.i18n.params && card.i18n.params.piece === 'the first prompt' && card.i18n.params.chars === '5000' && FIT > 0 && FIT < 5000 && JSON.stringify(card.i18n.words) === '["piece"]'
  && /not started on m: the first prompt has 5000 characters, and its first \d+ fit in one start to that machine\. Nothing was started\./.test(card.message) && !/encoded|path/.test(card.message);
const zFit = FIT > 0 ? await drive('terminal', 'codex', codexSpec('terminal', true, '漢'.repeat(FIT)), { data: { initialPrompt: '漢'.repeat(FIT) } }) : null;
const fitHolds = !!zFit && zFit.ans !== undefined && !zFit.sent.length && RC.isBuilt(zFit.last);
const left = { calls: z.calls.length, host: z.session.host || null, port: z.session._remotePort || null, keeper: z.session.keeperSid || null };
const zRel = await drive('terminal', 'codex', codexSpec('terminal', true, LONG), { data: { initialPrompt: LONG }, Lm: RELEASE_T });
ok(cardRight && fitHolds && !left.calls && !left.host && !left.port && !left.keeper && zRel.ans !== undefined && !zRel.sent.length,
  `a first prompt of 5,000 Chinese characters: refused as the start's own failure card — ONE message (code start_too_long: «the first prompt has 5000 characters, and its first ${FIT} fit in one start to that machine. Nothing was started.»), and a prompt of exactly ${FIT} starts; no answer to spawn, NOTHING sent to that machine (no ship, no token, no key) and no session state — RED (the release's line, a copy): the start goes ahead`,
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
const WHOLE_RED = MC.load(SSH_REL, anchored(anchored(SSH_SRC, 'const best = sized.filter((x) => x.cost > 0 && x.cost >= over).sort((a, b) => b.cost - a.cost)[0] || null;', 'const best = sized.filter((x) => x.cost > 0 && x.cost >= over).sort((a, b) => b.cost - a.cost)[0] || [...sized].sort((a, b) => b.cost - a.cost)[0] || null;', 'a piece named that is not the cause'),
  'if (!best || fit < 1) return card(START_TOO_LONG_WHOLE, { machine });', 'if (!best) return card(START_TOO_LONG_WHOLE, { machine });', 'a figure of nought said'), 'card-blames');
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
const BR_RED = MC.load(BR_REL, anchored(BR, "    const said = await sshOut(h, RC.ARGV_SCRIPT, probe), out = said.out,", "    const said = await sshOut(h, `K=\"$HOME/.vibespace/run/${meta.keeperSid}.json\"; [ -e \"$K\" ] || exit 3; echo PID=1`, []), out = said.out,", 'the release\'s probe'), 'release-probe');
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
  // the train's re-adoption waits for the roads' fact first (r10918 / r11153 F2): the restore's pass runs before it, as the train's own suites drive
  // it (no survivor here: its last batch at once, the records listed off the loop), the wait bounded so this leg never hangs
  try { await inst.restoreSessions(); await Promise.race([inst.whenRoadsKnown(), new Promise((r) => setTimeout(r, 5000))]); await inst.readoptOrphanKeeperSessions(); } catch (e) { err = String((e && e.stack) || e).slice(0, 600); }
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

console.log('— N5 (r11890 M2): the card counts what the hub BUILT — the hub\'s one split, the built length with and without a piece');
// RED (the unit's card, a copy: it split by blanks and counted plain occurrences in the inner)
const CARD_A = SSH_SRC.indexOf('function tooLongCard('), CARD_B = SSH_SRC.indexOf('\nfunction sshLadder(c) {');   // the card's function alone (the module's CUT_CEILING and cutExtraArgs stay: its exports name them)
const OLD_CARD = "/** THE START's OWN FAILURE CARD for a built command past the bound (C3; r11879 W1): it speaks in what the person TYPED. The ONE piece\n *  whose removal ALONE would bring the start under the bound (the largest such) is named, with how many characters it HAS as typed and\n *  ABOUT HOW MANY FIT (rounded down: the room the built command leaves once that piece is out, at the piece's own cost a character \u2014\n *  every copy of it in the inner, encoded). Where no single piece is the cause (several long ones, or a long piece no person typed) it\n *  names none. Its words in the person's language (the card reads `i18n`; `words` = the params that are keys themselves). */\nfunction tooLongCard({ data, cwd, h, inner, bytes }) {\n  const esc = (t) => String(t).split(\"'\").join(\"'\\\\''\");   // a piece as shq writes it inside the inner\n  const textsOf = (k) => (k === 'cwd' ? [String(cwd || '')] : k === 'extraArgs' ? (Array.isArray(data.extraArgs) ? data.extraArgs.map(String) : String(data.extraArgs || '').trim().split(/\\s+/)) : [String(data[k] || '')]).filter(Boolean);\n  const copiesIn = (t) => { const e = esc(t), s = String(inner || ''); let n = 0; for (let i = s.indexOf(e); i >= 0; i = s.indexOf(e, i + e.length)) n++; return n; };\n  const over = Number(bytes) - RC.MAX_COMMAND;\n  const sized = TYPED_PIECES.map(([k, words]) => {\n    const ts = textsOf(k);\n    return { words, chars: ts.reduce((a, t) => a + [...t].length, 0), cost: ts.reduce((a, t) => a + copiesIn(t) * RC.encodeArg(esc(t)).length, 0) };\n  }).filter((x) => x.chars > 0 && x.cost > 0);\n  const fitting = sized.filter((x) => x.cost >= over).sort((a, b) => b.cost - a.cost);\n  const best = fitting[0] || null;\n  const card = (key, params, words) => ({ type: 'error', reqId: data.reqId, code: 'start_too_long', message: key.replace(/\\{(\\w+)\\}/g, (m, k) => (params[k] !== undefined ? params[k] : m)), i18n: { key, params, ...(words ? { words } : {}) } });\n  const machine = String((h && h.name) || '');\n  if (!best) return card(START_TOO_LONG_WHOLE, { machine });\n  const fit = Math.max(0, Math.floor((RC.MAX_COMMAND - (Number(bytes) - best.cost)) / (best.cost / best.chars)));\n  return card(START_TOO_LONG, { machine, piece: best.words, chars: String(best.chars), fit: String(fit) }, ['piece']);\n}\n";
const CARD_RED = MC.load(SSH_REL, anchored(SSH_SRC, SSH_SRC.slice(CARD_A, CARD_B), OLD_CARD, 'the unit\'s card (plain occurrences)'), 'card-occurrences');
const cardOf = (r) => r.sent.find((m) => m && m.code === 'start_too_long') || null;
const startsWith = async (mk, n) => { const r = await mk(n); return r.ans !== undefined && !cardOf(r) && RC.isBuilt(r.last); };
// (a) a QUOTED extra argument, in English and in Chinese, and one whose quote was NEVER closed (r11981 (C)): a start is the FIRST n
// characters of the typed text EXACTLY as a person keeps them — an open quote stays open — read by the hub's ONE split (line.js)
const quoted = (body) => `--append-system-prompt "${body}"`;
const SPLIT = require(path.join(REPO, 'src/spawn/line.js')).splitExtraArgs;
let TYPED_XA = '';
const xaStart = (Lm) => async (n) => { const text = [...TYPED_XA].slice(0, n).join(''); return drive('terminal', 'claude', claudeSpec('terminal', SPLIT(text)), { data: { extraArgs: text }, Lm }); };
// RED (r11981 (C)): the follow's first cut, which CLOSED an open quote before it measured (its card's figure, kept as typed, refused)
const CLOSE_RED = MC.load(SSH_REL, anchored(SSH_SRC, "  return splitExtraArgs(pts.slice(0, n).join(''));\n",
  "  const s = pts.slice(0, n).join('');\n  for (let i = 0; i < s.length;) {\n    if (/\\s/.test(s[i])) { i++; continue; }\n    const q = s[i];\n    if (q === '\"' || q === \"'\") { const j = s.indexOf(q, i + 1); if (j < 0) return splitExtraArgs(s + q); i = j + 1; continue; }\n    while (i < s.length && !/\\s/.test(s[i])) i++;\n  }\n  return splitExtraArgs(s);\n",
  'the cut that closed an open quote'), 'card-closed-quote');
const quotedScene = async (typedText) => {
  TYPED_XA = typedText;
  const n0 = [...typedText].length;
  const r = await xaStart(SL)(n0), c0 = cardOf(r);
  const fit = c0 && c0.i18n && c0.i18n.params ? Number(c0.i18n.params.fit) : NaN;
  const fitStarts = fit > 0 ? await startsWith(xaStart(SL), fit) : false, moreRefused = fit > 0 ? !(await startsWith(xaStart(SL), fit + 2)) : false;
  const rr = await xaStart(CARD_RED)(n0), cr = cardOf(rr), oldFit = cr && cr.i18n && cr.i18n.params ? Number(cr.i18n.params.fit) : NaN;
  const oldWrong = !cr || !cr.i18n.params || cr.i18n.params.piece !== 'the extra arguments' || !(oldFit > 0) || !(await startsWith(xaStart(SL), oldFit)) || oldFit !== fit;
  const rc = await xaStart(CLOSE_RED)(n0), cc = cardOf(rc), closeFit = cc && cc.i18n && cc.i18n.params ? Number(cc.i18n.params.fit) : NaN;
  const closeRefused = closeFit > 0 && !(await startsWith(xaStart(SL), closeFit));
  return { chars: c0 && c0.i18n.params.chars, n0, piece: c0 && c0.i18n.params.piece, fit, fitStarts, moreRefused, old: cr && cr.i18n.params, oldWrong, closeFit, closeRefused };
};
const EN_BODY = 'every word of this long instruction stays inside one quoted argument; '.repeat(1100);
const qEn = await quotedScene(quoted(EN_BODY));
const qZh = await quotedScene(quoted('这一段很长的说明完全在一个带引号的参数里面，'.repeat(250)));
const qOpen = await quotedScene(`--append-system-prompt "${EN_BODY}`);   // its quote NEVER closed (a typo)
ok([qEn, qZh, qOpen].every((q) => q.piece === 'the extra arguments' && q.chars === String(q.n0) && q.fit > 0 && q.fitStarts && q.moreRefused) && qEn.oldWrong && qZh.oldWrong && qEn.closeRefused && qOpen.closeRefused,
  `a QUOTED extra argument (English ${qEn.n0} characters, Chinese ${qZh.n0}) and one whose quote was never closed (${qOpen.n0}): the card names «the extra arguments» with the characters as typed and its first ${qEn.fit} / ${qZh.fit} / ${qOpen.fit} fit — exactly those first characters AS TYPED (an open quote left open) START, two more do not — RED (the unit's card, a copy): its figure untrue; RED (the cut that closed the quote, a copy): its figure ${qEn.closeFit} / ${qOpen.closeFit}, kept as typed, REFUSED`, { qEn, qZh, qOpen });
// (row B-4b24) …typed on both sides of the program's own separator: Claude Code's line has the text at its end, with flags of the hub's own between: the card finds both pieces — RED (they are looked for in one place, a copy): nothing is named
const ONE_PLACE = MC.load(SSH_REL, anchored(SSH_SRC, 'while (xaLast < Math.min(xaRun.length, xaEnd) && base.args[xaEnd - 1 - xaLast] === xaRun[xaRun.length - 1 - xaLast]) xaLast++;', '', 'the typed words looked for in one place'), 'card-one-place');
TYPED_XA = `--verbose -- "${EN_BODY}"`;
const apart = cardOf(await xaStart(SL)([...TYPED_XA].length)), apartFit = apart && apart.i18n.params ? Number(apart.i18n.params.fit) : NaN, onePlace = cardOf(await xaStart(ONE_PLACE)([...TYPED_XA].length));
ok(!!apart && apart.i18n.params.piece === 'the extra arguments' && apart.i18n.params.chars === String([...TYPED_XA].length) && (await startsWith(xaStart(SL), apartFit)) && !(await startsWith(xaStart(SL), apartFit + 2)) && !!onePlace && !(onePlace.i18n.params || {}).piece,
  `extra arguments with a text behind a bare «--» (${[...TYPED_XA].length} characters): the card names them, and their first ${apartFit} start — RED (looked for in one place, a copy): a start that is too long, and no word of what to cut`, { now: apart && apart.i18n.params, red: onePlace && onePlace.i18n.params });
// (b) a one-letter name beside a long prompt OF THAT LETTER: the prompt is named; the name (not in this start's line) is never blamed.
// The unit's card counted the name's letter wherever it stood in the inner — the prompt's every «e» and the line's own — more than the
// prompt's own cost, so it blamed the name (a prompt of other characters, under the overflow, never formed that red)
const LONG_P = 'e'.repeat(70000);
const n1 = await drive('terminal', 'codex', codexSpec('terminal', true, LONG_P, 'e'), { data: { initialPrompt: LONG_P, sessionName: 'e' } });
const n1r = await drive('terminal', 'codex', codexSpec('terminal', true, LONG_P, 'e'), { data: { initialPrompt: LONG_P, sessionName: 'e' }, Lm: CARD_RED });
const c1n = cardOf(n1), c1r = cardOf(n1r);
ok(!!c1n && c1n.i18n.params.piece === 'the first prompt' && !!c1r && (c1r.i18n.params || {}).piece === 'the conversation’s name',
  'a one-letter name («e») beside a 70,000-character prompt of that letter: the card names «the first prompt» — RED (the unit\'s card, a copy): «the conversation’s name» blamed (its letter counted wherever it occurs in the inner)', { now: c1n && c1n.i18n.params, red: c1r && c1r.i18n.params });
// (c) «its first N fit» with a quote in it and mixed text: a prompt of exactly N STARTS, two characters more do not
const MIXED = [...'a "quoted" word, 漢字 and l\'apostrophe — mixed; '.repeat(700)].join('');
const mixStart = async (n) => drive('terminal', 'codex', codexSpec('terminal', true, [...MIXED].slice(0, n).join('')), { data: { initialPrompt: [...MIXED].slice(0, n).join('') } });
const m0 = await mixStart([...MIXED].length), cm = cardOf(m0), mFit = cm && cm.i18n.params ? Number(cm.i18n.params.fit) : NaN;
ok(!!cm && cm.i18n.params.piece === 'the first prompt' && mFit > 0 && (await startsWith(mixStart, mFit)) && !(await startsWith(mixStart, mFit + 2)),
  `«its first N fit» with quotes and mixed text (${[...MIXED].length} characters): its first ${mFit} fit — a prompt of exactly ${mFit} STARTS, ${mFit + 2} does not`, cm && cm.i18n.params);
// (d) r11915 (a): a prompt whose HEAD is Chinese and whose TAIL is English (the ordinary shape): the figure is one that STARTS, two
// characters more do not — RED (the follow's first card, a copy, scripts/fixtures/b3972-card-average.txt: the AVERAGE over the whole
// piece): cut to its figure, the start is refused (a person trimming the end to that number is refused again)
const AVG_RED = MC.load(SSH_REL, anchored(SSH_SRC, SSH_SRC.slice(CARD_A, CARD_B), fs.readFileSync(path.join(REPO, 'scripts/fixtures/b3972-card-average.txt'), 'utf8'), 'the follow\'s first card (the average)'), 'card-average');
const HEAD_TAIL = '漢'.repeat(3000) + 'and an english tail of plain words '.repeat(1500);
const htStart = (Lm) => async (n) => { const p = [...HEAD_TAIL].slice(0, n).join(''); return drive('terminal', 'codex', codexSpec('terminal', true, p), { data: { initialPrompt: p }, Lm }); };
const h0 = await htStart(SL)([...HEAD_TAIL].length), ch = cardOf(h0), hFit = ch && ch.i18n.params ? Number(ch.i18n.params.fit) : NaN;
const ha = await htStart(AVG_RED)([...HEAD_TAIL].length), cha = cardOf(ha), aFit = cha && cha.i18n.params ? Number(cha.i18n.params.fit) : NaN;
const hStarts = hFit > 0 && (await startsWith(htStart(SL), hFit)), hMore = hFit > 0 && !(await startsWith(htStart(SL), hFit + 2)), aRefused = aFit > 0 && !(await startsWith(htStart(SL), aFit));
ok(!!ch && ch.i18n.params.piece === 'the first prompt' && hStarts && hMore && aFit > hFit && aRefused,
  `a prompt of 3,000 Chinese characters then an English tail (${[...HEAD_TAIL].length} characters): its first ${hFit} fit — a prompt of exactly ${hFit} STARTS, ${hFit + 2} does not — RED (the follow's first card, a copy: the average over the whole piece): «about ${aFit} fit», and cut to ${aFit} the start is refused`,
  { tip: ch && ch.i18n.params, average: cha && cha.i18n.params, hStarts, hMore, aRefused });
// (e) r11916 W1: THE HALVING'S WORK IS BOUNDED BY THE BOUND, NOT BY WHAT WAS TYPED — a first prompt far past the bound (a paste of a
// megabyte), the card driven with a COUNTING lengthOf (the road's own measure, here the builder's sum): one computation a typed piece
// and at most CUT_CEILING more, and no cut composed longer than the bound plus one character; its figure one that fits and one more
// that does not — RED (the delta's first halving, a copy: its upper count the piece's whole length): a cut of half a megabyte composed
const CARD_HI_RED = MC.load(SSH_REL, anchored(SSH_SRC, 'let lo = 0, hi = Math.min(best.chars, RC.MAX_COMMAND + 1);', 'let lo = 0, hi = best.chars;', 'the halving from the typed length'), 'card-hi-typed');
const PASTE = 'a'.repeat(1024 * 1024), PASTE_BASE = { cwd: '/home/u/p', args: ['--model', 'x', PASTE], envPairs: [] };
const sumLen = (o) => 1000 + o.args.reduce((n, a) => n + 3 + RC.encodeArg(String(a)).length, 0);
const cardWork = (TL) => {
  // the HALVING's own compositions: those whose prompt is a cut (neither the whole paste — the unit's own first composition of another
  // piece emptied, named not this delta's (r11916) — nor the prompt emptied)
  let calls = 0, cuts = 0, widest = 0;
  const lengthOf = (o) => { calls++; const p = String(o.args[2]); if (p.length > 0 && p.length < PASTE.length) { cuts++; widest = Math.max(widest, p.length); } return sumLen(o); };
  const c = TL({ data: { reqId: 1, initialPrompt: PASTE }, h: { name: 'm' }, bytes: sumLen(PASTE_BASE), base: PASTE_BASE, lengthOf });
  const fit = c && c.i18n && c.i18n.params ? Number(c.i18n.params.fit) : NaN, at = (n) => sumLen({ args: ['--model', 'x', PASTE.slice(0, n)] });
  return { calls, cuts, widest, piece: c && c.i18n && c.i18n.params && c.i18n.params.piece, fit, fits: fit > 0 && at(fit) <= RC.MAX_COMMAND, oneMore: fit > 0 && at(fit + 1) > RC.MAX_COMMAND };
};
const wTip = cardWork(SL.tooLongCard), wRed = cardWork(CARD_HI_RED.tooLongCard);
ok(Number.isInteger(SL.CUT_CEILING) && SL.CUT_CEILING > 0 && wTip.piece === 'the first prompt' && wTip.cuts <= SL.CUT_CEILING && wTip.calls <= 2 + SL.CUT_CEILING && wTip.widest <= RC.MAX_COMMAND + 1 && wTip.fits && wTip.oneMore
  && wRed.widest > 4 * RC.MAX_COMMAND,
  `a first prompt of a megabyte (${PASTE.length} characters): the card's own work is bounded by the bound — ${wTip.calls} length computations (a typed piece one each, then ${wTip.cuts} cuts, at most ${SL.CUT_CEILING}), the longest cut composed ${wTip.widest} characters (the bound ${RC.MAX_COMMAND} plus one at most); its first ${wTip.fit} fit and one more does not — RED (the delta's first halving, a copy, from the typed length): a cut of ${wRed.widest} characters composed`,
  { tip: wTip, red: wRed });
// (f) r11981 (B): THE EXTRA ARGUMENTS ARE SPLIT ONCE — a paste of 600,000 characters of extra arguments through the card, every read of
// the WHOLE typed text counted (each String() of it: the hub's split reads it so): two reads (its characters, its one split) however
// many steps the halving takes — RED (the follow's card, a copy from git: scripts/fixtures/b3972-card-split-each-step.txt): a split a step
const SPLIT_RED = MC.load(SSH_REL, anchored(SSH_SRC, SSH_SRC.slice(CARD_A, CARD_B), fs.readFileSync(path.join(REPO, 'scripts/fixtures/b3972-card-split-each-step.txt'), 'utf8'), 'the card splitting the whole text each step'), 'card-split-each-step');
const XA_BIG = quoted('w '.repeat(300000));
const splitReads = (TL) => {
  let reads = 0; const xa = { toString() { reads++; return XA_BIG; } };
  const base = { cwd: '/home/u/p', args: ['--model', 'x', ...SPLIT(XA_BIG)], envPairs: [] };
  const c = TL({ data: { reqId: 1, extraArgs: xa }, h: { name: 'm' }, bytes: sumLen(base), base, lengthOf: sumLen });
  return { reads, piece: c && c.i18n && c.i18n.params && c.i18n.params.piece, fit: c && c.i18n && c.i18n.params ? Number(c.i18n.params.fit) : NaN };
};
const sTip = splitReads(SL.tooLongCard), sRed = splitReads(SPLIT_RED.tooLongCard);
ok(sTip.piece === 'the extra arguments' && sTip.fit > 0 && sTip.reads <= 2 && sRed.reads >= 10,
  `the extra arguments split ONCE (${XA_BIG.length} characters through the card): the whole typed text read ${sTip.reads} times (its characters, its one split) — RED (the follow's card, a copy: a split each step of the halving): ${sRed.reads} reads`,
  { tip: sTip, red: sRed });

console.log('— N6 (r11890 M1): under plain sh node is found — the keeper road with integration OFF, and the restore, under dash');
const DASH = has('dash');
const nvmHome = (tag) => {
  const d = scratchDir(`n6-${tag}`), H = path.join(d, 'home'), bin = path.join(d, 'bin'), got = path.join(d, 'node-argv');
  const nodeDir = path.join(H, '.nvm', 'versions', 'node', 'v20.0.0', 'bin');
  for (const x of [nodeDir, path.join(H, '.vibespace', 'bin'), path.join(H, 'p'), bin]) fs.mkdirSync(x, { recursive: true });
  // nvm.sh finds its own folder by the shell's source variable, as the real one does: under dash it does nothing
  fs.writeFileSync(path.join(H, '.nvm', 'nvm.sh'), '[ -n "${BASH_SOURCE:-}" ] || return 0\nexport PATH="$(dirname "${BASH_SOURCE}")/versions/node/v20.0.0/bin:$PATH"\n');
  fs.writeFileSync(path.join(nodeDir, 'node'), `#!/bin/sh\nprintf '%s\\0' "$@" > '${got}'\n`, { mode: 0o755 });   // the stand-in node: what it was asked to run
  fs.writeFileSync(path.join(H, '.vibespace', 'bin', 'vibespace-remote-keeper'), '// the keeper (the stand-in node only names it)\n');
  for (const c of ['ls', 'sort', 'tail', 'dirname', 'env', 'cat', 'mkdir', 'rm', 'grep', 'sed', 'awk', 'tr', 'head', 'uname', 'find', 'chmod', 'id', 'stat', 'date', 'touch', 'printf', 'basename']) { const w = has(c); if (w) fs.symlinkSync(w, path.join(bin, c)); }
  if (DASH) fs.symlinkSync(DASH, path.join(bin, 'sh'));   // the machine's sh IS dash (Debian, Ubuntu)
  return { H, bin, got };
};
const runUnder = (shellPath, line, home) => {
  const r = cp.spawnSync(shellPath, ['-c', line], { cwd: home.H, env: { PATH: home.bin, HOME: home.H, LANG: 'C.UTF-8' }, encoding: 'utf8', timeout: 20000 });
  const argv = fs.existsSync(home.got) ? fs.readFileSync(home.got, 'utf8').split('\0').filter((x, i, a) => i < a.length - 1) : null;
  return { status: r.status, argv, err: String(r.stderr || '').slice(0, 300) };
};
const KEEPER_RED = MC.load(SSH_REL, anchored(SSH_SRC, 'pre: integrationOn ? ra0.prelude : KEEPER_PRELUDE,', 'pre: ra0.prelude,', 'the keeper road without the node finder'), 'keeper-no-finder');
const RESTORE_RELEASE = `export PATH="$HOME/.vibespace/bin:$HOME/.local/bin:$PATH"; [ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1; ${RC.decodeArg('k', 1)}; ${RC.decodeArg('o', 2)}; exec node "$HOME/.vibespace/bin/vibespace-remote-keeper" run "$k" "$o" --caps mayrun`;   // the unit's own restore line (0b453e03b)
const KSPEC = claudeSpec('chat', ['--append-system-prompt', HOSTILE_ARG]);
if (!DASH) notFormed('N6 under dash', 'no dash on this machine');
else {
  const hk = nvmHome('keeper'), hkr = nvmHome('keeper-red'), hr = nvmHome('restore'), hrr = nvmHome('restore-red');
  const kOff = await drive('chat', 'claude', KSPEC, { integration: false, browser: '', cwd: path.join(hk.H, 'p') });
  const kOffRed = await drive('chat', 'claude', KSPEC, { integration: false, browser: '', cwd: path.join(hkr.H, 'p'), Lm: KEEPER_RED });
  const kRun = runUnder(DASH, kOff.last, hk), kRunRed = runUnder(DASH, kOffRed.last, hkr);
  const SID = 'k-restore-1';
  const rRun = runUnder(DASH, RC.remoteCommand(BRM.restoreScript(), [SID, '__VS_OFFSET__']), hr), rRunRed = runUnder(DASH, RC.remoteCommand(RESTORE_RELEASE, [SID, '__VS_OFFSET__']), hrr);
  const keeperOf = (home) => path.join(home.H, '.vibespace', 'bin', 'vibespace-remote-keeper');
  ok(!!kRun.argv && kRun.argv[0] === keeperOf(hk) && kRun.argv[1] === 'run' && kRun.argv[2] === kOff.id && !!rRun.argv && JSON.stringify(rRun.argv) === JSON.stringify([keeperOf(hr), 'run', SID, '__VS_OFFSET__', '--caps', 'mayrun'])
    && !kRunRed.argv && !rRunRed.argv,
    'a machine whose node comes ONLY from nvm (its nvm.sh finds itself by bash\'s source variable: nothing under dash): the BUILT keeper line with integration OFF and the BUILT restore line, each run under dash, find node through the one node finder and start the keeper — RED (the unit\'s own lines, copies): node not found, nothing started',
    { kRun, kRunRed, rRun, rRunRed });
  // S5: the keeper's BUILT line under every shell present — the keeper handed its run byte for byte (a hostile argument among them)
  const want = (id) => ['run', id, '__VS_OFFSET__', '--caps', 'mayrun', '--', ...PREFIX.split(' '), RCMD.claude, ...KSPEC.args];
  const byShellK = [];
  for (const [name, argv] of SHELLS) {
    const hs = nvmHome(`s5-${name.replace(/\W+/g, '-')}`), k = await drive('chat', 'claude', KSPEC, { integration: false, browser: '', cwd: path.join(hs.H, 'p') });
    const r = argv[0] === 'busybox' ? cp.spawnSync(has('busybox'), [argv[1], '-c', k.last], { cwd: hs.H, env: { PATH: hs.bin, HOME: hs.H, LANG: 'C.UTF-8' }, encoding: 'utf8', timeout: 20000 }) : null;
    const res = r ? { status: r.status, argv: fs.existsSync(hs.got) ? fs.readFileSync(hs.got, 'utf8').split('\0').slice(0, -1) : null } : runUnder(has(argv[0]), k.last, hs);
    const gotK = res.argv ? res.argv.slice(1) : null, wantK = want(k.id), same = !!gotK && JSON.stringify(gotK) === JSON.stringify(wantK);
    const at = gotK && !same ? Math.max(0, wantK.findIndex((x, i) => gotK[i] !== x)) : -1;   // a red names its FIRST differing word, both sides
    byShellK.push({ name, same, ...(gotK ? {} : { status: res.status, err: res.err }), ...(at >= 0 ? { at, got: gotK[at] === undefined ? '(none)' : String(gotK[at]).slice(0, 160), want: wantK[at] === undefined ? '(none)' : String(wantK[at]).slice(0, 160), words: [gotK.length, wantK.length] } : {}) });
  }
  ok(byShellK.length > 0 && byShellK.every((x) => x.same), `the keeper's BUILT line run by every login shell this machine holds (${byShellK.map((x) => x.name).join(', ')}): the keeper handed its run byte for byte, a hostile argument among them`, byShellK);
}

console.log('— N7 (r11981 (A), r12036 (M)): the version manager\'s node only ever RAISES the node — every sh, the BUILT lines of three roads');
{
  // THE LAW (M1): WHAT STARTED AT THE RELEASE STILL STARTS — under sh a start never gets a node older than the one the release would
  // have run there (r12036 (M)). THE ROADS, each its BUILT line (built once; a scene is the home it runs in): the chat's KEEPER road with
  // integration OFF, the RESTORE, and the TERMINAL with integration ON (its dtach a stand-in that hands its inner to «sh -c»: the
  // machine's own /etc/profile, which a login sh reads first, is not this scene's). THE SHELLS: every line's own «sh» is a link named sh
  // to the shell under test — sh, dash, bash (its POSIX mode), zsh (emulating sh), busybox sh and ash, each STARTED AS sh — and bash and
  // zsh STARTED AS THEMSELVES, handed the line's inner (as an ssh login shell is handed the hub's other finder lines, src/hosts.js). A
  // stand-in node writes who it is and what it ran; a «--version» it answers is the PATH node's version, read.
  const RS = require(path.join(REPO, 'src/remote-shell.js'));
  const RUNG_RE = /if \[ -d "\$HOME\/\.nvm\/versions\/node" \][\s\S]*?;; esac; fi; /;
  const NEW_NF = RS.nodeFinder(), NEW_RUNG = (NEW_NF.match(RUNG_RE) || [''])[0];
  const fx = (f) => fs.readFileSync(path.join(REPO, 'scripts/fixtures', f), 'utf8').replace(/\n$/, '');
  const LOAD_GATE = 'command -v nvm >/dev/null 2>&1 || ';
  const DIGITS = 'vs_n() { case "$1" in ([0-9]|[0-9][0-9]|[0-9][0-9][0-9]|[0-9][0-9][0-9][0-9]) ;; (*) return 1;; esac; }; ';
  const RUNGS = {
    tip: NEW_RUNG,
    lowers: fx('b3972-nvm-rung-lowers.txt'),   // RED: the second follow's rung (2b4635e69, from git) — the manager's newest over ANY node on PATH
    release: '',                                // RED: the rung taken out — the release's finder
    noLoad: NEW_RUNG.split(LOAD_GATE).join(''), // RED: the bar without its (a) — the manager's own function standing changes nothing
    noDigits: NEW_RUNG.split(DIGITS).join('vs_n() { [ "$1" -ge 0 ]; }; '),   // RED: the second follow's numeric test where the digits-only one stands
  };
  const nfOf = (v) => NEW_NF.split(NEW_RUNG).join(RUNGS[v]);
  const SID = 'k-n7-1', CLI = '"$HOME/.local/bin/vs-cli"';   // the terminal's CLI: a `#!/usr/bin/env node` stand-in in the scene's home
  const k7 = await drive('chat', 'claude', KSPEC, { integration: false, browser: '' });
  const t7 = await drive('terminal', 'claude', claudeSpec('terminal'), { integration: true, browser: '', rcmd: CLI });
  const kp = k7.parts, tp = t7.parts, rs7 = BRM.restoreScript();
  const kIn = (kp && kp.args[0]) || '', tIn = (tp && tp.args[0]) || '';
  const once = (x) => x.split(NEW_NF).length === 2;
  const formedN7 = !!NEW_RUNG && once(kIn) && once(tIn) && once(rs7) && NEW_NF.split(NEW_RUNG).length === 2 && NEW_RUNG.split(LOAD_GATE).length === 2
    && NEW_RUNG.split(DIGITS).length === 2 && RUNGS.lowers !== NEW_RUNG && RUNG_RE.test(RUNGS.lowers) && tIn.includes(CLI) && !!tp && /exec dtach /.test(tp.script);
  // each road and variant: the BUILT line (its «sh» the link), and the text a shell started as itself is handed
  const ROADS = {
    keeper: (v) => { const i = kIn.split(NEW_NF).join(nfOf(v)); return { line: RC.remoteCommand(kp.script, [i]), text: i, args: [] }; },
    restore: (v) => { const r = rs7.split(NEW_NF).join(nfOf(v)); return { line: RC.remoteCommand(r, [SID, '__VS_OFFSET__']), text: r, args: ['sh', SID, '__VS_OFFSET__'] }; },
    terminal: (v) => { const i = tIn.split(NEW_NF).join(nfOf(v)); return { line: RC.remoteCommand(tp.script, [i]), text: i, args: [] }; },
  };
  // THE SCENES (r12036's four, then r11981's kept): each with the start it must get and its RED
  const SCENES = [
    { key: 'new', say: 'a NEW node on PATH (v22.1.0) beside the manager\'s v9 and v16: the PATH node runs', pathNode: { ver: 'v22.1.0' }, folders: ['v9.0.0', 'v16.0.0'], who: 'path', versions: 1, red: 'lowers', redWho: 'v16.0.0' },
    { key: 'old', say: 'an OLD node on PATH (v12.22.9, failing as on a modern operator) beside the manager\'s v9 and v20: v20 runs', pathNode: { ver: 'v12.22.9', fail: true }, folders: ['v9.0.0', 'v20.0.0'], who: 'v20.0.0', versions: 1, red: 'release', redWho: 'path' },
    { key: 'loaded', say: 'the manager\'s own function standing (a stand-in nvm.sh the prelude sources), an old manager folder (v9) beside a PATH node (v22.1.0): the PATH node stays and its version read is NOT started', pathNode: { ver: 'v22.1.0' }, folders: ['v9.0.0'], nvmFn: true, who: 'path', versions: 0, red: 'lowers', redWho: 'v9.0.0', red2: 'noLoad' },
    { key: 'unread', say: 'a PATH node whose version line is not three numbers («v22.1») beside the manager\'s v9 and v20: the PATH node stays', pathNode: { ver: 'v22.1' }, folders: ['v9.0.0', 'v20.0.0'], who: 'path', versions: 1, red: 'lowers', redWho: 'v20.0.0' },
    { key: 'word', say: 'a manager folder named by a WORD (vVS_NINETY.0.0, a name the shell holds as 99) and one whose part has a BLANK before its digits («v 99.0.0»), beside v9 and a PATH node (v22.1.0): the PATH node stays — every part digits-only before any compare', pathNode: { ver: 'v22.1.0' }, folders: ['vVS_NINETY.0.0', 'v 99.0.0', 'v9.0.0'], who: 'path', versions: 1, red: 'noDigits', redWho: 'v_99.0.0', digits: true },
    { key: 'only', say: 'the manager\'s folder alone (v9, v20, no node on PATH): v20, never v9 by text, nothing read', pathNode: null, folders: ['v9.0.0', 'v20.0.0'], who: 'v20.0.0', versions: 0, red: 'release', redWho: 'v9.0.0' },
    { key: 'none', say: 'no manager\'s folder (an old node on PATH): the release\'s run — the same node, PATH and programs started, nothing read', pathNode: { ver: 'v12.22.9', fail: true }, folders: null, who: 'path', versions: 0, red: 'release', same: true },
  ];
  const HAS = new Map(), has1 = (c) => { if (!HAS.has(c)) HAS.set(c, has(c)); return HAS.get(c); };   // each program looked up once
  const homeN7 = (tag, shPath, sc) => {
    const d = scratchDir(`n7-${tag}`), H = path.join(d, 'home'), bin = path.join(d, 'bin'), sysb = path.join(d, 'sysbin'), log = path.join(d, 'log'), pathf = path.join(d, 'path'), runs = path.join(d, 'runs');
    for (const x of [path.join(H, '.vibespace', 'bin'), path.join(H, '.local', 'bin'), path.join(H, 'p'), bin, sysb]) fs.mkdirSync(x, { recursive: true });
    const node = (who, ver, fail) => `#!/bin/sh\nprintf '%s %s\\n' '${who}' "$1" >> '${log}'\n[ "$1" = --version ] && { printf '%s\\n' '${ver}'; exit 0; }\nprintf '%s' "$PATH" > '${pathf}'\n${fail ? 'exit 1\n' : ''}`;
    if (sc.pathNode) fs.writeFileSync(path.join(sysb, 'node'), node('path', sc.pathNode.ver, !!sc.pathNode.fail), { mode: 0o755 });
    if (sc.folders) { fs.mkdirSync(path.join(H, '.nvm', 'versions', 'node'), { recursive: true }); for (const v of sc.folders) { const b = path.join(H, '.nvm', 'versions', 'node', v, 'bin'); fs.mkdirSync(b, { recursive: true }); fs.writeFileSync(path.join(b, 'node'), node(v.replace(/\s+/g, '_'), v), { mode: 0o755 }); } }   // its «who» one word
    if (sc.nvmFn) fs.writeFileSync(path.join(H, '.nvm', 'nvm.sh'), 'nvm() { :; }\n');   // the manager LOADED: its function stands, its «system» default leaves PATH as it is
    fs.writeFileSync(path.join(H, '.vibespace', 'bin', 'vibespace-remote-keeper'), '// the keeper (the stand-in node only names it)\n');
    fs.writeFileSync(path.join(H, '.local', 'bin', 'vs-cli'), '#!/usr/bin/env node\n', { mode: 0o755 });   // a CLI run by the first node on PATH
    for (const c of ['ls', 'sort', 'tail', 'dirname']) { const w = has1(c); if (w) fs.writeFileSync(path.join(bin, c), `#!/bin/sh\necho ${c} >> '${runs}'\nexec '${w}' "$@"\n`, { mode: 0o755 }); }   // the programs a finder may start, counted
    for (const c of ['env', 'cat', 'mkdir', 'rm', 'grep', 'sed', 'awk', 'tr', 'head', 'uname', 'find', 'chmod', 'id', 'stat', 'date', 'touch', 'printf', 'basename']) { const w = has1(c); if (w) fs.symlinkSync(w, path.join(bin, c)); }
    fs.writeFileSync(path.join(bin, 'dtach'), '#!/bin/sh\nfor a; do last=$a; done\nexec sh -c "$last"\n', { mode: 0o755 });   // the stand-in dtach: its inner to the scene's sh
    fs.symlinkSync(shPath, path.join(bin, 'sh'));   // THE sh under test (busybox named «sh» runs its sh)
    return { H, bin, sysb, log, pathf, runs };
  };
  const runAsync = (file, args, env, cwd) => new Promise((res) => {
    let err = '', c;
    try { c = cp.spawn(file, args, { cwd, env, stdio: ['ignore', 'ignore', 'pipe'] }); } catch (e) { res({ status: null, err: String(e && e.message) }); return; }
    const tm = setTimeout(() => c.kill('SIGKILL'), 20000);
    c.stderr.on('data', (b) => { if (err.length < 300) err += b; });
    c.on('error', (e) => { clearTimeout(tm); res({ status: null, err: String(e && e.message) }); });
    c.on('close', (status) => { clearTimeout(tm); res({ status, err: err.slice(0, 300) }); });
  });
  const runIn = async (hm, form, road, v) => {
    for (const f of [hm.log, hm.pathf, hm.runs]) fs.rmSync(f, { force: true });
    const r = ROADS[road](v), pre = form.busybox ? [form.busybox] : [];
    const x = await runAsync(form.file, form.self ? [...pre, '-c', r.text, ...r.args] : [...pre, '-c', r.line], { PATH: `${hm.sysb}:${hm.bin}`, HOME: hm.H, LANG: 'C.UTF-8', VS_NINETY: '99' }, hm.H);
    const log = fs.existsSync(hm.log) ? fs.readFileSync(hm.log, 'utf8').split('\n').filter(Boolean) : [];
    const starts = log.filter((l) => !/ --version$/.test(l)).map((l) => l.split(' ')[0]);
    return { who: [...new Set(starts)].join('+') || null, versions: log.length - starts.length, cli: log.some((l) => / \S*\/vs-cli$/.test(l)), path: fs.existsSync(hm.pathf) ? fs.readFileSync(hm.pathf, 'utf8') : null,
      runs: fs.existsSync(hm.runs) ? fs.readFileSync(hm.runs, 'utf8').split('\n').filter(Boolean).sort().join(',') : '', ...(x.status === null ? { err: x.err } : {}) };
  };
  const FORMS = [];
  for (const [name, argv] of SHELLS) FORMS.push({ name: `${name} as sh`, file: has(argv[0]), busybox: argv[0] === 'busybox' ? argv[1] : null, self: false, bashTest: name === 'bash' });
  for (const name of ['bash', 'zsh']) if (has(name)) FORMS.push({ name: `${name} as ${name}`, file: has(name), busybox: null, self: true, bashTest: name === 'bash' });
  for (const name of ['dash', 'zsh', 'busybox sh', 'busybox ash']) if (!SHELLS.some(([n]) => n === name)) notFormed(`N7 under ${name}`, 'not on this machine');
  for (const name of ['ksh', 'mksh']) if (!SHELLS.some(([n]) => n === name)) notFormed(`N7 under ${name}`, 'on no machine of ours (r12036: named, not formed)');
  // the runs: each (scene, form) its own home, its runs one after another; four homes at a time
  const jobs = [];
  for (const sc of SCENES) for (const form of FORMS) jobs.push({ sc, form });
  const results = new Map();
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const j = jobs[next++], hm = homeN7(`${j.sc.key}-${j.form.name.replace(/\W+/g, '-')}`, j.form.file, j.sc), out = {};
      for (const road of Object.keys(ROADS)) {
        out[road] = { tip: await runIn(hm, j.form, road, 'tip'), red: await runIn(hm, j.form, road, j.sc.red) };
        if (j.sc.red2) out[road].red2 = await runIn(hm, j.form, road, j.sc.red2);
      }
      results.set(j, out);
    }
  };
  await Promise.all([0, 1, 2, 3].map(() => worker()));
  const sameRun = (a, b) => a.who === b.who && a.path === b.path && a.runs === b.runs && a.versions === b.versions;
  if (!FORMS.length) notFormed('N7 the version manager\'s node', 'no shell found on this machine');
  else for (const sc of SCENES) {
    const bad = [], bashForms = FORMS.filter((f) => f.bashTest), redIn = new Set(), wordIn = new Set();
    for (const j of jobs.filter((x) => x.sc === sc)) for (const [road, o] of Object.entries(results.get(j) || {})) {
      const tipOk = o.tip.who === sc.who && o.tip.versions === sc.versions && (road !== 'terminal' || o.tip.cli);   // the terminal: the CLI itself started, on that node
      if (sc.digits && o.red.who === sc.redWho) redIn.add(j.form.name);
      if (sc.digits && o.red.who === 'vVS_NINETY.0.0') wordIn.add(j.form.name);
      const redOk = sc.same ? sameRun(o.tip, o.red) : sc.digits ? (!j.form.bashTest || o.red.who === sc.redWho) : o.red.who === sc.redWho;   // the digits red: REQUIRED under bash (its test builtin reads « 99» as 99), measured and named elsewhere
      const red2Ok = !sc.red2 || (o.red2.who === 'path' && o.red2.versions === 1);
      if (!tipOk || !redOk || !red2Ok) bad.push({ form: j.form.name, road, tip: o.tip, red: o.red, ...(sc.red2 ? { red2: o.red2 } : {}) });
    }
    if (sc.digits && !bashForms.length) notFormed('N7 the digits-only red', 'no bash on this machine (the shell whose test builtin certainly reads a blank-led number as a number)');
    const redSay = { lowers: 'the second follow\'s rung (from git)', release: 'the release\'s finder (the rung taken out)', noDigits: 'the second follow\'s numeric test in place of the digits-only one' }[sc.red];
    ok(formedN7 && results.size === jobs.length && bad.length === 0,
      `${sc.say} — under ${FORMS.map((f) => f.name).join(', ')}, on the built keeper line (integration off), restore line and terminal line (integration on) — RED (${redSay}): ${sc.same ? 'the same run, as the release' : sc.digits ? `the blank-led folder runs where the shell's test builtin reads « 99» as 99 — required under bash, formed here under ${[...redIn].join(', ') || 'none'}; the WORD's folder under ${[...wordIn].join(', ') || 'no shell here (each one\'s [ refuses a word as a number — zsh\'s [ reads base-10 integers only, its arithmetic is [[ ]]\'s: measured at 416091fb0)'}` : sc.redWho}${sc.red2 ? '; RED (the bar without its (a)): the PATH node\'s version read is started' : ''}`,
      bad.slice(0, 4));
  }
  // r11993: A LOGIN SHELL THAT REFUSES AN UNMATCHED GLOB — NATIVE zsh (not as sh), the manager's folder standing EMPTY: the built keeper
  // line's inner, read by it as a login shell reads it, COMPLETES — the rungs after the loop run and the keeper starts on the PATH's node
  // — RED (the second follow's first text, scripts/fixtures/b3972-nvm-rung-bare-glob.txt: the loop a bare glob): «no matches found», it ends there
  const ZSH = has('zsh');
  if (!ZSH) notFormed('N7 the rung under native zsh', 'no zsh on this machine');
  else {
    const hz = homeN7('zsh-native-empty', ZSH, { pathNode: { ver: 'v12.22.9', fail: true }, folders: [] });   // the manager installed, no node under it
    const OLD_RUNG = fx('b3972-nvm-rung-bare-glob.txt');
    const runZ = async (inner) => { for (const f of [hz.log, hz.pathf]) fs.rmSync(f, { force: true }); const r = await runAsync(ZSH, ['-c', inner], { PATH: `${hz.sysb}:${hz.bin}`, HOME: hz.H, LANG: 'C.UTF-8' }, hz.H);
      return { who: fs.existsSync(hz.log) ? fs.readFileSync(hz.log, 'utf8').split('\n').filter((l) => l && !/ --version$/.test(l)).map((l) => l.split(' ')[0])[0] || null : null, err: r.err }; };
    const zTip = await runZ(kIn), zRed = await runZ(kIn.split(NEW_RUNG).join(OLD_RUNG));
    ok(formedN7 && zTip.who === 'path' && zRed.who === null && /no matches found/.test(zRed.err),
      `native zsh (a login shell that refuses an unmatched glob), the manager's folder empty: the built keeper line's inner completes — the rungs after the loop run, the keeper starts on the PATH's node (${zTip.who}) — RED (the loop a bare glob, the second follow's first text): «no matches found», nothing after it ran (${JSON.stringify(zRed)})`,
      { zTip, zRed });
  }
}

console.log('— N8 (r12036 (S1)): the ssh chat\'s road — the ONE verdict the CLI ask is told is the road the ladder takes, and its prelude');
{
  // THE ASK ASKS WITH THE PRELUDE OF THE SPAWN THAT WILL RUN (src/ws-create.js → src/server/remote-cli.js): integration OFF, the REAL ssh
  // ladder driven with a stand-in device agent that provisions — the start goes the DEVICE road (the agent's pipe session: its spawn
  // spec written to the session's config file) and its line carries the BASE prelude, no node finder (the child's PATH is the agent's:
  // its own node's folder ahead only where the line's login sh keeps it, and that node is not the manager's newest — so the two roads CAN
  // differ); with no device agent it goes the KEEPER road, whose inner carries the finder. src/spawn/line.js sshChatRoad names exactly
  // those roads, and a surviving keeper (its sid by the real road's shape test) or a device agent's own sid.
  const LINE = require(path.join(REPO, 'src/spawn/line.js')), RSx = require(path.join(REPO, 'src/remote-shell.js'));
  const AG = { lockedWhy: () => null, agentdDir: path.join(SCR, 'agentd-s1'), attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => { } };
  const dev = await drive('chat', 'claude', KSPEC, { integration: false, browser: '', agentd: AG }), kee = await drive('chat', 'claude', KSPEC, { integration: false, browser: '' });
  const cfgF = path.join(AG.agentdDir, `session-${dev.id}.json`), cfg = fs.existsSync(cfgF) ? JSON.parse(fs.readFileSync(cfgF, 'utf8')) : null;
  // the device line: the last argument of the spec's «sh -lc» (after the hub's priority prefix)
  const devLine = String((cfg && cfg.spawn && Array.isArray(cfg.spawn.args) && cfg.spawn.args[cfg.spawn.args.length - 1]) || ''), keeIn = (kee.parts && kee.parts.args[0]) || '';
  const verdict = { device: LINE.sshChatRoad(AG, {}), keeper: LINE.sshChatRoad(null, {}), keeperKept: LINE.sshChatRoad(AG, { keeperSid: 'k-1', keeperKind: 'keeper' }), agentdKept: LINE.sshChatRoad(AG, { keeperSid: 'k-1', keeperKind: 'agentd' }), oddSid: LINE.sshChatRoad(AG, { keeperSid: 'k 1', keeperKind: 'keeper' }) };
  ok(verdict.device === 'device' && verdict.keeper === 'keeper' && verdict.keeperKept === 'keeper' && verdict.agentdKept === 'device' && verdict.oddSid === 'device'
    && !!dev.ans && Array.isArray(dev.ans.spawnArgs) && dev.ans.spawnArgs.includes(cfgF) && !!devLine && devLine.includes(RSx.REMOTE_PRELUDE) && !devLine.includes('VS_NODE=')
    && RC.isBuilt(kee.last) && keeIn.includes(RSx.nodeFinder()),
    `the ssh chat with integration off: the verdict «${verdict.device}» with a device agent — the ladder takes the device road (its spec in the session's config file), its line the BASE prelude with no node finder; «${verdict.keeper}» with none — the keeper road, its inner carrying the finder; a surviving keeper «${verdict.keeperKept}», the agent's own sid «${verdict.agentdKept}», a sid of another shape «${verdict.oddSid}»`,
    { verdict, cfg: !!cfg, finderOnDevice: devLine.includes('VS_NODE=') });
}

const NUMBERS = rows.map((x) => `${x.what.replace(/^(\w+), the ssh /, '$1 ').replace(/ \(.*\)$/, '')} ${x.built}`).join(' · ');
const NF = skipped.length ? `, ${skipped.length} NOT FORMED: ${skipped.join('; ')}` : '';
console.log(fail ? `\n${fail} FAILED (${pass} passed${NF}) — ${NUMBERS}` : `\nALL PASS (${pass}${NF}) — built of ${BOUND}: ${NUMBERS}`);
process.exit(fail ? 1 : 0);
