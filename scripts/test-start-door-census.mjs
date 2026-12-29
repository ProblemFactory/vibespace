#!/usr/bin/env node
// test-start-door-census — 主开发 r7317: EVERY DOOR THAT STARTS A PROCESS IN A PERSON's FOLDER ASKS THE ONE VERDICT (B-edbe's required
// follow, lane bl-scratch). FAST, in-process, no fs of a person's, no spawn of a job (the start is stopped at the budget's look by a
// stand-in), one child only: cwd-wait's own folder probe (`test -d`, bounded).
//   ① THE CENSUS: every line of the tracked product (server.js, src, data/bin) that STARTS a process handing it a folder (a spawn /
//      execFile / fork / exec / the starter's run / startApp … with `cwd:` on the line) is a ROW of its file, with its count — «asks»
//      (the door is pinned in ②), «asked upstream» (its caller's door asks), or «exempt: why» (the hub's own folders, a wrapper inside a
//      live session, another machine's own); a new line with no row is RED, a row that no longer finds its count is RED.
//      The two roads whose folder travels another way (a conversation's and a shell's: src/ws-create.js; a job's run: its spec file) are
//      pinned in ② by their asks.
//   ② THE FOUR DOORS, pinned (r7317 (1)/(2): one site each, no more): the conversation's and the shell's (src/ws-create.js), a job's run
//      (src/jobs.js), a vault run (src/server/vault-run-door.js), a desktop app this machine launches (src/server/desktop-app-keeper.js →
//      src/desktop-serve.js); the storage's ONE back signal (src/server/mounts-plugins-wiring.js). REDs: a planted fifth start with a
//      folder and no row; a pin cut.
//   ③ THE ONE VERDICT (src/server/cwd-wait.js, a stand-in mounts registration): askNow / ask / doorWords — a storage down on the path
//      refuses at a job's start whether its folder stands or not; a folder elsewhere goes; the conversation's words are the release's.
//   ④ A JOB's RUN (the real JobManager): a timer's fire SKIPPED and SAID on its own row (no For-you item, no run, the next fire judged
//      afresh); a person's press refused at once with the door's sentence; a restart WAITS (said once) and starts at the storage's back;
//      each with its RED in a copy (the gate cut: the start goes on in the bare folder).
// Run: node scripts/test-start-door-census.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();

// ── ① THE CENSUS ──
console.log('① the census: every start that hands a process a folder is a row');
const START = /\b(?:spawn|execFile|fork|exec|spawnSync|execFileSync|execSync|spawnDetached|startApp|spawnImpl|run)\s*\(/;
// 主开发 r8170 (6): THE RULE READS THE CALL, NOT THE LINE — every start call (not a definition) whose ARGUMENT TEXT, to its matching close
// paren and across lines, carries a `cwd` KEY of an object literal: `cwd:` or the shorthand (`{ cwd }`, `, cwd,`). Comments and string
// contents are blanked first (positions kept), so neither a comment nor a string's words count, and a git argv's `'-C', cwd` is no key.
// (The lane's replica of this rule, read-only: nl-mounts/work/startcensus.py — the same steps.)
// (lane nl-mounts, its own find at the line: the character loop over every file read 7.5 s on the box) ONE native expression, the
// same tokens as before: a line comment and a block comment blanked whole (an open one to the end), a string's contents blanked between
// its kept quotes (an escape with its character; an unclosed string to the end); newlines kept, so every position stays
const blankOut = (t) => String(t).replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:\\[\s\S]|[^'\\])*(?:'|$)|"(?:\\[\s\S]|[^"\\])*(?:"|$)|`(?:\\[\s\S]|[^`\\])*(?:`|$)/g, (m) => {
  if (m[0] === '/') return m.replace(/[^\n]/g, ' ');
  const closed = m.length > 1 && m[m.length - 1] === m[0] && !/\\$/.test(m.slice(0, -1).replace(/\\[\s\S]/g, ''));
  return m[0] + (closed ? m.slice(1, -1) : m.slice(1)).replace(/[^\n]/g, ' ') + (closed ? m[0] : '');
});
const argsAt = (b, i) => { let d = 0; for (let j = i; j < Math.min(b.length, i + 6000); j++) { if (b[j] === '(') d++; else if (b[j] === ')' && --d === 0) return b.slice(i, j + 1); } return b.slice(i, i + 6000); };
const hasCwdKey = (a) => {
  for (const m of a.matchAll(/\bcwd\b/g)) {
    let k = m.index - 1; while (k >= 0 && /\s/.test(a[k])) k--;
    let e = m.index + 3; while (e < a.length && /\s/.test(a[e])) e++;
    if (k < 0 || !'{,'.includes(a[k]) || e >= a.length || !':,}'.includes(a[e])) continue;
    const st = []; for (const ch of a.slice(0, m.index)) { if ('([{'.includes(ch)) st.push(ch); else if (')]}'.includes(ch) && st.length) st.pop(); }
    if (st[st.length - 1] === '{') return true;
  }
  return false;
};
const START_G = new RegExp(START.source, 'g');
const startsIn = (text) => { const b = blankOut(String(text)); let n = 0; for (const m of b.matchAll(START_G)) { if (/\bfunction\s*\*?\s*$/.test(b.slice(Math.max(0, m.index - 24), m.index))) continue; if (hasCwdKey(argsAt(b, m.index + m[0].length - 1))) n++; } return n; };
const SELF = "the hub's own folder";
const ROWS = [
  ['data/bin/acp-wrapper.js', 1, 'exempt', 'a wrapper restarting its own child INSIDE a live session (its conversation asked the door at its start; r7317 (3): a running process is never touched)'],
  ['data/bin/agy-wrapper.js', 1, 'exempt', 'the same: a wrapper\'s own child inside a live session'],
  ['data/bin/vibespace-browser', 3, 'exempt', 'the agent browser\'s daemon and its two bounded asks (a read-back, the tab list), in its own run folder (the hub\'s, never a person\'s)'],
  ['data/bin/vibespace-remote-keeper', 2, 'exempt', 'the keeper\'s own daemon and its program, on its own machine (r7317 (4): a paired machine\'s own storage stays outside)'],
  ['src/codex-reset-helper.js', 1, 'exempt', SELF],
  ['src/desktop-display.js', 2, 'asked upstream', 'the app\'s start and its display: its launch asked the door (src/desktop-serve.js, the keeper\'s gate — ②)'],
  ['src/desktop-serve.js', 1, 'asks', 'the app\'s start: asked at its launch through the keeper\'s gate (②)'],
  ['src/opencode-serve.js', 1, 'exempt', SELF],
  ['src/routes/files.js', 4, 'exempt', 'the Files window\'s archive tools: bounded, on a path the files routes\' own guard (src/mount-door.js) judged first — no start a person keeps running; the packed folder road\'s own tar on THIS machine (主开发 r13934 FORM H: the pack runs INSIDE the source folder, the extract INSIDE the stage folder the hub made — a copy\'s pipe, ended with its transfer)'],
  ['src/routes/vault.js', 1, 'asked upstream', 'the vault run: its door asks (src/server/vault-run-door.js run — ②)'],
  ['src/server/browser-attach-launch.js', 1, 'exempt', 'a browser profile\'s own folder under the data folder'],
  ['src/server/browser-cli-install.js', 1, 'exempt', 'the hub\'s own install prefix'],
  ['src/server/browser-installs.js', 1, 'exempt', 'the hub\'s own install folder'],
  ['src/server/child-starter-proc.js', 1, 'exempt', 'the ONE starter: the door is its caller\'s (a conversation\'s at src/ws-create.js — ②; its other callers run in the hub\'s own folders)'],
  ['src/server/child-starter.js', 2, 'exempt', 'the same: the starter\'s own spawn, and the folder that a caller of its execFile shape hands on (its door is the caller\'s)'],
  ['src/server/cli-update.js', 1, 'asked upstream', 'a program asked its version in the folder it starts in next (主开发 r19497): the conversation\'s create asked the door before (src/ws-create.js — ②); every other look hands no folder'],
  ['src/server/claude-signin.js', 1, 'exempt', SELF],
  ['src/server/git-identity.js', 1, 'exempt', 'the root folder (a read of git\'s own config)'],
  ['src/server/oat-mint.js', 1, 'exempt', SELF],
  ['src/server/plugin-loader.js', 1, 'exempt', 'a plugin\'s own folder under the data folder'],
  ['src/server/provider-test.js', 1, 'exempt', 'its own mkdtemp run folder'],
  ['src/server/vault-run-door.js', 1, 'asks', 'the vault run: asked before its spawn (②)'],
  ['src/mounts.js', 1, 'asks', 'B-1e09 (主开发 r14130 M4): a storage\'s direct rclone run in the caller\'s ABSOLUTE folder — the sweep\'s block, then the ONE verdict (cwd-wait ask) before its spawn, as the vault run door asks (②)'],
  ['src/usage-routes.js', 1, 'exempt', 'the usage probe\'s own folder'],
  ['data/bin/chat-wrapper.js', 1, 'asked upstream', 'the agent CLI the wrapper starts in the conversation\'s folder: the conversation\'s create asked the door (src/ws-create.js — ②)'],
  ['data/bin/codex-chat-wrapper.js', 1, 'asked upstream', 'the same for a Codex conversation: the conversation\'s create asked the door (src/ws-create.js — ②)'],
  ['data/bin/job-wrapper.js', 1, 'asked upstream', 'a job\'s run in its folder: its start asked the door (src/jobs.js _storageGate, before the wrapper is started — ②)'],
  ['data/bin/interactive-wrapper.js', 1, 'asked upstream', 'an interactive conversation\'s program in its folder (row B-1c52): nothing starts it yet but its suites; its create will ask the door as every other'],
  ['data/bin/pty-wrapper.js', 1, 'asked upstream', 'a terminal\'s program in its folder: the create asked the door (src/ws-create.js, a shell included — ②)'],
  ['data/bin/vibespace-opencode-op', 1, 'exempt', 'the OpenCode serve in its own folder (opencode-serve-cwd under its base)'],
  ['src/agentd/agentd.js', 2, 'exempt', 'the device agent\'s starts on its own machine (r7317 (4): a paired machine\'s own storage stays outside)'],
  ['src/app-serve.js', 1, 'exempt', 'the app system\'s bounded helper (its callers hand the hub\'s own folders)'],
  ['src/claude-oat-probe.js', 1, 'exempt', 'the measurement\'s own temp folder'],
  ['src/node-runtime.js', 1, 'exempt', 'the node install\'s own bounded children (tar, --version) in the hub\'s install folder'],
  ['src/server/boot-restore.js', 1, 'exempt', 'the readopt of a REMOTE conversation: its local dtach runs ssh in the hub\'s home; the program runs on the other machine'],
  ['src/server/cli-models-door.js', 1, 'exempt', 'an agent CLI asked for its models in its own folder (the door\'s cwdOf: the CLI\'s home)'],
  ['src/server/cli-usage-door.js', 1, 'exempt', 'the same for its usage'],
  ['src/server/connection-engine.js', 1, 'exempt', 'a Connection\'s sign-in child (the person\'s press, record 2964): its folder is the hub\'s own HOME (homeOf: env.HOME), never a folder a person names nor one of a storage that can be down or parked — it asks no gate (主开发 r8573, lane nl-mounts)'],
  ['src/server/ops-routes.js', 1, 'exempt', SELF + ' (the checkout: the update\'s own script)'],
  ['src/ws-create.js', 1, 'asks', 'a conversation and a SHELL: the preflight asks the one verdict before the spawn (②)'],
];
let TRACKED = null;   // one listing a run (the planted censuses read the same tree)
const tracked = () => TRACKED || (TRACKED = String(spawnSync('git', ['ls-files', '-z', 'server.js', 'src', 'data/bin'], { cwd: ROOT, encoding: 'utf8' }).stdout || '').split('\0').filter((f) => f && (/\.js$/.test(f) || f.startsWith('data/bin/'))));
const COUNTS = new Map();   // each tracked file read and counted ONCE a run — a planted census counts only its planted file anew
const countOf = (f) => { if (!COUNTS.has(f)) { let text = null; try { text = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { } COUNTS.set(f, text == null ? 0 : startsIn(text)); } return COUNTS.get(f); };
const census = (patch = {}) => {
  const by = new Map();
  for (const f of [...new Set([...tracked(), ...Object.keys(patch)])]) {
    const n = patch[f] !== undefined ? startsIn(patch[f]) : countOf(f); if (n) by.set(f, n);
  }
  const rows = new Map(ROWS.map((r) => [r[0], r]));
  return { by, unrowed: [...by].filter(([f]) => !rows.has(f)).map(([f, n]) => `${f} ×${n}`), moved: [...rows].filter(([f, r]) => (by.get(f) || 0) !== r[1]).map(([f, r]) => `${f} ${r[1]} → ${by.get(f) || 0}`) };
};
const C1 = census();
ok(C1.by.size >= 15 && ROWS.every((r) => ['asks', 'asked upstream', 'exempt'].includes(r[2]) && String(r[3]).length > 8), `① the census is non-vacuous (${C1.by.size} files, ${[...C1.by.values()].reduce((a, b) => a + b, 0)} starts with a folder) and every row names its verdict and its why`);
ok(!C1.unrowed.length && !C1.moved.length, `① every start that hands a folder is a row with its count${C1.unrowed.length ? ' — NEW: ' + C1.unrowed.join(', ') : ''}${C1.moved.length ? ' — MOVED: ' + C1.moved.join(', ') : ''}`, C1);
const planted = census({ 'src/server/new-door.js': "'use strict';\nconst { spawn } = require('child_process');\nmodule.exports = (cwd) => spawn('sh', ['-c', 'make'], { cwd: cwd, stdio: 'ignore' });\n" });
ok(planted.unrowed.join() === 'src/server/new-door.js ×1', '① RED: a planted FIFTH start with a person\'s folder and no row is named by its file', planted.unrowed);
const planted2 = census({ 'src/server/new-door2.js': "'use strict';\nconst { spawn } = require('child_process');\nmodule.exports = (cwd, env) => spawn('sh', ['-c', 'make'], {\n  cwd,\n  env,\n});\n// a comment that says spawn('x', { cwd: here }) is no start\nconst s = 'execFile(a, { cwd: b })';\nconst g = (cwd) => require('child_process').execFile('git', ['-C', cwd, 'status'], { timeout: 1 });\n" });
ok(planted2.unrowed.join() === 'src/server/new-door2.js ×1', '① RED (主开发 r8170 (6)): a planted start in the SHORTHAND across lines (`{\\n cwd,\\n env }`) is named — and a comment, a string and a git argv\'s `-C cwd` count nothing', planted2.unrowed);

// ── ② THE DOORS, pinned ──
console.log('② the four doors and the storage\'s back, pinned (one site each)');
const PINS = [
  ['src/ws-create.js', '} else {   // 主开发 r7317 (6): a SHELL asks the start door too', 'the conversation\'s preflight opened to the shell'],
  ['src/ws-create.js', 'let w = CW.verdict(cwd, { missing });', 'a conversation and a shell ask the one verdict'],
  ['src/ws-create.js', 'const dirMissing = () => require(\'./server/cwd-wait.js\').missingAt(cwd, { label: `the start of ${id}` });', 'the one folder probe'],
  ['src/jobs.js', 'if (this._storageGate(job, trigger, fire) === false) return;', 'a job\'s run asks at its ONE spawn, before the budget'],
  ['src/jobs.js', 'w = CW.askNow(String(cwd));', 'the run\'s gate asks the one verdict'],
  ['src/server/vault-run-door.js', 'w = await CW.ask(place, { label: `a vault run of ${caller.conversationId}` }); if (w) { note(\'storage_blocked\');', 'a vault run asks before its spawn — AFTER its own fence (r8170 (9)), of the fenced folder'],
  ['src/mounts.js', 'try { w = await (this._cwdAsk || CW.ask)(cwd, { label: `a run on storage ${id}` }); } catch { w = null; } if (w) return { ok: false, code: \'storage_blocked\'', 'a storage\'s direct run asks before its spawn (B-1e09, r14130 M4; _cwdAsk: a suite\'s seam)'],
  ['src/server/desktop-app-keeper.js', 'const localCwdGate = async (cwd, appId) => { const CW = require(\'./cwd-wait.js\'), w = await CW.ask(String(cwd), { label: `the start of the desktop app ${appId}` });', 'this machine\'s ONE gate of an app\'s folder, asked by the app\'s id (r15452 (1))'],
  ['src/server/desktop-app-keeper.js', 'o.cwdGate = localCwdGate;', 'a launch hands it'],
  ['src/server/desktop-app-keeper.js', 'cwdGate: localCwdGate });', 'a Scale ▸ RELAUNCH hands it too (r8170 (5))'],
  ['src/desktop-serve.js', 'if (typeof cwdGate === \'function\') lopts.cwdGate = cwdGate;', 'the relaunch\'s successor starts through the same gate'],
  ['src/desktop-serve.js', 'if (cwdAsked && opts && typeof opts.cwdGate === \'function\') { const no = await opts.cwdGate(cwdAsked, row.id); if (no) throw storageBlocked(no); }', 'the shared launch asks the gate it is handed — BEFORE the folder\'s own stat (its second read)'],
  ['src/desktop-serve.js', 'if (typeof cwdGate === \'function\' && rec.cwd) { const no = await cwdGate(rec.cwd, id); if (no) throw storageBlocked(no); }', 'a relaunch asks it BEFORE the app is asked to quit (r8170 (5), its read)'],
  ['src/server/mounts-plugins-wiring.js', "mounts.onBack = (m, how) => storageBackToJobs.tell(", 'the storage\'s ONE back signal re-judges the waiting runs'],
  ['src/mounts.js', "if (why === 'back') this._backSignal(m, 'back');", 'a parked storage back by itself is the back signal'],
  ['src/mounts.js', "if ((first || (was && was !== 'alive') || this._wentDown?.has(m.id)) && m.desired === 'mounted' && !m.parked) this._backSignal(m, 'answered');", 'its first answer, EVERY alive verdict after one that was not, and the first while a turn\'s mark stands (r8170 (1))'],
  ['src/mounts.js', 'this._markDown(m);   // 主开发 r8170 (1), its read: a connect that really starts', 'a connect that really starts begins a turn to live (its read)'],
  ['src/mounts.js', "if (prow.mount) { const r = await prow.mount(id, this); if (m.desired === 'mounted' && !m.parked && this.isMounted(m)) this._backSignal(m, 'mounted'); return r; }", 'a row with its OWN mount (CephFS, a sync worker) ends its turn to live (its read)'],
  ['src/mounts.js', "if (!accErr && m.desired === 'mounted' && !m.parked && this.isMounted(m)) {", 'EVERY mount that answers its first check, whoever caused it (r8170 (1))'],
  ['src/mounts.js', "try { this.onBack?.({ id: null, name: 'the storage list' }, 'list-read'); } catch { }", 'the mounts list read at last (r8170 (7))'],
  ['src/server/mounts-plugins-wiring.js', "require('../machine-mounts.js').onPullLive((mp) => storageBackToJobs.tell(", 'a PULLED machine folder\'s turn to live (r8170 (1))'],
  ['src/server/mounts-plugins-wiring.js', "require('../machine-mounts.js').onListRead(() => storageBackToJobs.tell(", 'the machine folders list read again (r8170 (7), its read)'],
  ['src/machine-mounts.js', 'for (const f of listReadListeners) { try { f(); } catch { } }', 'its lift tells (r8170 (7), its read)'],
  ['src/server/jobs-wiring.js', '...(r.storage ? { storage: r.storage } : {}) });   // storage: 主开发 r8170 (4), its read', 'a create refused for its storage carries it to the page'],
  // the box's read of the pictures suite at a5d700780: a press refused for its storage reached the page WITHOUT the storage (the act route
  // named only error / code / stopped / budget / version), so the page fell to the hub's English sentence with no door
  ['src/server/jobs-wiring.js', '...(r.storage ? { storage: r.storage } : {}),', 'a press refused for its storage carries that storage through the act route'],
  ['src/lib/jobs-panel.js', "if (r?.error && r.code === 'storage_down' && r.storage) {", 'the page words that refusal by its code and its storage, with the storage\'s door'],
];
const pinned = (patch = {}) => PINS.map(([f, needle, why]) => { const t = patch[f] !== undefined ? patch[f] : fs.readFileSync(path.join(ROOT, f), 'utf8'); return { f, why, n: t.split(needle).length - 1 }; });
const P1 = pinned();
ok(P1.every((p) => p.n === 1), `② every door asks, ONE site each: ${P1.map((p) => `${p.f} ${p.n}`).join(' · ')}`, P1.filter((p) => p.n !== 1));
const JOBS_SRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const cut = pinned({ 'src/jobs.js': anchored(JOBS_SRC, '    if (this._storageGate(job, trigger, fire) === false) return;\n', '', 'the run\'s gate') });
ok(cut.some((p) => p.f === 'src/jobs.js' && p.n === 0), '② RED: the job\'s gate cut (a copy) is named by its pin', cut.filter((p) => p.n !== 1));
const WIRING_SRC = fs.readFileSync(path.join(ROOT, 'src/server/jobs-wiring.js'), 'utf8');
const dropped = pinned({ 'src/server/jobs-wiring.js': anchored(WIRING_SRC, '...(r.storage ? { storage: r.storage } : {}), ', '', 'the route\'s storage') });
ok(dropped.some((p) => p.f === 'src/server/jobs-wiring.js' && p.n === 0), '② RED: the act route dropping the refusal\'s storage (the release\'s answer, in a copy) is named by its pin', dropped.filter((p) => p.n !== 1));

// 主开发 r8170 (9): the vault run asks its OWN FENCE first (an agent never makes the hub probe a folder outside it), then the storage's probe
// of the fenced folder
const VRS = fs.readFileSync(path.join(ROOT, 'src/server/vault-run-door.js'), 'utf8');
const iFence = VRS.indexOf("const place = fenced(String(cwd || ''), caller.cwd, caller.checkout);"), iAsk = VRS.indexOf('w = await CW.ask(place, {');
ok(iFence > 0 && iAsk > iFence, '② r8170 (9): the vault run\'s own fence FIRST, then the storage\'s probe of the fenced folder', { iFence, iAsk });
// 主开发 r8170 (10): THE PAGE's ONE SENTENCE for a start refused for its storage (src/lib/mount-page-verdicts.js storageRefusalText): a storage
// being connected says so, never «not connected»; the jobs panel, the app launcher and the app's relaunch read it, the route carries the storage
const MPV = await import(pathToFileURL(path.join(ROOT, 'src/lib/mount-page-verdicts.js')).href);
const tId = (k, q) => String(k).replace(/\{(\w+)\}/g, (_, x) => (q && q[x] != null ? q[x] : `{${x}}`));
const wDown = MPV.storageRefusalText({ why: 'mount_down', name: 'OneDrive' }, tId), wConn = MPV.storageRefusalText({ why: 'mount_starting', name: 'OneDrive' }, tId), wLock = MPV.storageRefusalText({ why: 'vault_locked', name: 'OneDrive' }, tId);
const readers = ['src/lib/jobs-panel.js', 'src/lib/desktop-app-launcher.js', 'src/lib/desktop-app-window.js'].flatMap((f) => Array(fs.readFileSync(path.join(ROOT, f), 'utf8').split('storageRefusalText(r.storage, t)').length - 1).fill(f));
const ZH = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-ja.js')).href)).default;
const KCONN = 'Not started: its folder is on {name}, which is being connected right now — start it again in a moment.';
const ROUTE = fs.readFileSync(path.join(ROOT, 'src/routes/desktop-apps.js'), 'utf8');
ok(/which is not connected right now/.test(wDown) && /which is being connected right now/.test(wConn) && !/not connected/.test(wConn) && /after the vault is unlocked/.test(wLock) && readers.length === 4 && !!ZH[KCONN] && !!JA[KCONN]
  && ROUTE.includes('...(e && e.storage ? { storage: e.storage } : {})'),
  `② r8170 (10): ONE page sentence, three cases (a storage being connected says so: «${wConn}»), read by ${readers.length} page doors (a job's press, a task's create, an app's launch, its relaunch), its zh / ja rows; the route carries the storage`, { readers });

// ── ③ THE ONE VERDICT ──
console.log('③ the one verdict: askNow / ask / doorWords');
const CW = require(path.join(ROOT, 'src/server/cwd-wait.js'));
const ST = '/vs-start-door/OneDrive';
const under = (p) => p === ST || String(p).startsWith(ST + '/');
const stand = { down: true, parked: null };
CW.register({ mounts: {
  shadowedBy: (p) => (stand.down && under(p) ? { id: 'od', name: 'OneDrive', desired: 'mounted' } : null),
  waitFacts: () => ({}), pathOf: () => ST, parkedAt: (p) => (stand.parked && under(p) ? stand.parked : null) },
  vault: { facts: () => ({ state: 'unlocked', unlockedSince: 0 }) } });
const RUNCWD = path.join(ST, 'proj');
const v1 = CW.askNow(RUNCWD), v2 = CW.askNow('/tmp');
ok(v1 && v1.why === 'mount_down' && v1.name === 'OneDrive' && v2 === null, `③ askNow: a storage down on the path refuses a job's start (whether its folder stands or not: no probe on its road) — «${v1 && v1.why}»; a folder elsewhere goes`, { v1, v2 });
const v3 = await CW.ask(RUNCWD);
ok(v3 && v3.why === 'mount_down', `③ ask: the folder probe (a child, bounded) and the verdict — «${v3 && v3.why}»`, v3);
stand.parked = { id: 'od', name: 'OneDrive', mp: ST, nextAt: Date.now() + 30 * 60e3, trying: false, stopped: null };
const vp = CW.askNow(RUNCWD); stand.parked = null;
const w1 = CW.doorWords(v1, RUNCWD, 'the job was not started'), w0 = CW.downWords(RUNCWD, v1), wp = CW.doorWords(vp, RUNCWD, 'this fire was skipped');
ok(/the folder \S+ is on OneDrive, which is not mounted right now — the job was not started and nothing was made there/.test(w1)
  && w0 === `the folder ${RUNCWD} is on OneDrive, which is not mounted right now — nothing was started and nothing was made there (an empty folder would hide the mount); resume once it is back`
  && vp && vp.parked && /\(this fire was skipped\)$/.test(wp),
  `③ ONE sentence a door, its own tail: «${w1}»; the conversation's words are the release's; a parked storage says the door's own sentence — «${wp}»`);

// 主开发 r8170 (2): THE ONE RULE — a folder STANDING under a storage that is down (its bare mount point: an internal teardown waiting out its
// back-off, a refused sign-in) is refused on the probing road too (a shell, a vault run, a desktop application, a conversation) —
// RED: the release's verdict (a standing folder there let in) in a copy
const MC3 = mutantCopies('start-door-census-3', ROOT);
const SD = scratch('start-door-standing'); fs.rmSync(SD, { recursive: true, force: true }); fs.mkdirSync(path.join(SD, 'proj'), { recursive: true });
const standing = (mod) => { mod.register({ mounts: { shadowedBy: (p) => (p === SD || String(p).startsWith(SD + '/') ? { id: 'od2', name: 'OneDrive', desired: 'mounted' } : null), waitFacts: () => ({}), pathOf: () => SD, parkedAt: () => null }, vault: { facts: () => ({ state: 'unlocked', unlockedSince: 0 }) } }); };
const CW_SRC = fs.readFileSync(path.join(ROOT, 'src/server/cwd-wait.js'), 'utf8');
const CWR = require(MC3.write('src/server/cwd-wait.js', anchored(CW_SRC, "  return { why: 'mount_down', ...at };   // 主开发 r8170 (2)", "  return missing ? { why: 'mount_down', ...at } : null;   // the release", 'a standing folder let in'), 'standing-red'));
standing(CW); standing(CWR);
const s1 = await CW.ask(path.join(SD, 'proj')), s2 = CW.verdict(path.join(SD, 'proj'), { missing: false }), s3 = await CWR.ask(path.join(SD, 'proj'));
ok(s1 && s1.why === 'mount_down' && s2 && s2.why === 'mount_down' && s3 === null,
  `③ r8170 (2): a folder that STANDS under a storage that is down is refused on the probing road too — ask «${s1 && s1.why}», the conversation's verdict «${s2 && s2.why}»; RED (the release's verdict, a copy): let in (${s3})`, { s1, s2, s3 });
// (7) THE MOUNTS LIST NOT READ: the job's road (askNow) names it for ANY folder — never «fine»; the probing road keeps its rule (a standing
// folder outside every known mount goes; a missing one is held)
CW.register({ mounts: { shadowedBy: () => null, waitFacts: () => ({}), pathOf: () => null, parkedAt: () => null, unreadWords: () => 'mounts.json could not be read' } });
const h1 = CW.askNow('/srv/anywhere'), h2 = await CW.ask(os.tmpdir());
ok(h1 && h1.why === 'mount_down' && h1.held === true && h2 === null, `③ r8170 (7): the mounts list NOT READ — a job's start is never «fine» («${h1 && h1.name}», held); the probing road's standing folder goes (${h2})`, { h1, h2 });
// (8) THE PROBE THAT CANNOT BE ENDED: the service environment; its own bound (here 150 ms) past which it reads «not read»; while that one
// child lives no other probe starts (said once); once it ends, a probe starts again
const FB = scratch('start-door-probe-bin'); fs.rmSync(FB, { recursive: true, force: true }); fs.mkdirSync(FB, { recursive: true });
const PLOG = path.join(FB, 'log');
fs.writeFileSync(path.join(FB, 'test'), `#!/bin/sh\necho start >> '${PLOG}'\nsleep 0.25\necho end >> '${PLOG}'\nexit 1\n`, { mode: 0o755 });
const lines = (w) => { try { return fs.readFileSync(PLOG, 'utf8').split('\n').filter((l) => l === w).length; } catch { return 0; } };
const starts = () => lines('start');
const settle = async (n) => { for (let i = 0; i < 100 && lines('end') < n; i++) await new Promise((r) => setTimeout(r, 30)); };   // the stand-ins' own ends (a fact, bounded)
const PATH0 = process.env.PATH; process.env.PATH = FB + ':' + PATH0;
const warned = []; const STEP = 'the start of sess-a-suite';
let p1, p2, p3, w1s, n2, w3, nPlain, hHeld, nHeld, red, pK, pK2, nK, nK2, cool;
try {
  // its read (SHOULD 3): TWO asks AT ONCE — the first child outlives its bound (here 100 ms), the second waits its turn behind it and,
  // the first being wedged, starts NO child (the release of the first cure started one per ask inside the bound)
  [p1, p2] = await Promise.all([CW.missingAt('/srv/wedged', { label: STEP, bound: 100, warn: (m) => warned.push(m) }), CW.missingAt('/srv/other', { bound: 100, warn: (m) => warned.push(m) })]);
  w1s = CW.probeWedged();
  await settle(1); for (let i = 0; i < 50 && CW.probeWedged(); i++) await new Promise((r) => setTimeout(r, 20));
  n2 = starts();
  p3 = await CW.missingAt('/srv/again', { bound: 5000 }); w3 = starts();
  // a door's ask with NO list held and no storage down asks no probe (a storage's verdict needs none, (2)); with the list held it asks one
  CW.register({ mounts: { shadowedBy: () => null, waitFacts: () => ({}), pathOf: () => null, parkedAt: () => null, unreadWords: () => null } });
  await CW.ask('/srv/plain'); nPlain = starts();
  CW.register({ mounts: { shadowedBy: () => null, waitFacts: () => ({}), pathOf: () => null, parkedAt: () => null, unreadWords: () => 'mounts.json could not be read' } });
  hHeld = await CW.ask('/srv/held-missing'); nHeld = starts();
  // RED: the probe without its line (a copy) — two asks at once start TWO children on the wedged path
  fs.writeFileSync(PLOG, '');
  const CWQ = require(MC3.write('src/server/cwd-wait.js', anchored(CW_SRC, '  const p = probeLine.then(() => probeOnce(cwd, opts));\n', '  const p = probeOnce(cwd, opts);\n', 'no line'), 'noline-red'));
  await Promise.all([CWQ.missingAt('/srv/wedged', { bound: 100, warn: () => { } }), CWQ.missingAt('/srv/other', { bound: 100, warn: () => { } })]);
  await settle(2); red = starts();
  // its second read: a probe ENDED BY ITS OWN TIMEOUT (a path that blocks until killed) cools the line — the next ask starts no child
  const FB2 = scratch('start-door-probe-slow'); fs.rmSync(FB2, { recursive: true, force: true }); fs.mkdirSync(FB2, { recursive: true });
  const SLOG = path.join(FB2, 'log');
  fs.writeFileSync(path.join(FB2, 'test'), `#!/bin/sh\necho start >> '${SLOG}'\nexec sleep 0.3\n`, { mode: 0o755 });
  process.env.PATH = FB2 + ':' + PATH0;
  const slowStarts = () => { try { return fs.readFileSync(SLOG, 'utf8').split('\n').filter((l) => l === 'start').length; } catch { return 0; } };
  const warnedK = [];
  pK = await CW.missingAt('/srv/slow', { timeout: 80, bound: 3000, warn: (m) => warnedK.push(m) }); nK = slowStarts();
  pK2 = await CW.missingAt('/srv/slow-after', { bound: 3000, warn: (m) => warnedK.push(m) }); nK2 = slowStarts(); cool = warnedK.length;
  ok(p1 === false && !!w1s && w1s.step === STEP && p2 === false && n2 === 1 && warned.length === 1 && w3 === 2 && p3 === true && nPlain === 2 && nHeld === 3 && hHeld && hHeld.held === true && red === 2 && pK === false && nK === 1 && pK2 === false && nK2 === 1 && cool === 1 && CW.PROBE_COOL_MS === 30000,
    `③ r8170 (8): ONE probe child at a time — two asks at once, the first past its bound reads «not read» (said once), the second starts NO child while it lives (${n2}); once it ended a probe starts again (${w3}); a door's ask with no list held asks none (${nPlain}), with the list held one (${nHeld}, held: ${hHeld && hHeld.held}) — RED (no line, a copy): ${red} children; a probe its own timeout ended cools the line (the next ask: ${nK2 - nK} child, said ${cool}×)`, { p1, p2, p3, n2, w3, nPlain, nHeld, red, pK, pK2, nK, nK2, cool, warned });
  // B-ae8c: THE WORDS OF A PROBE NAME THE ASKING STEP — a start and a vault run by the conversation's id —, never the folder a person
  // chose; a caller that names none is said by the probe's own door. RED: the folder handed on as the step (the release's words, a copy)
  const CWF = require(MC3.write('src/server/cwd-wait.js', anchored(CW_SRC, "stepOf(opts, 'a folder (missingAt)')", 'String(cwd)', 'the asking step'), 'folder-red'));
  const warnedF = []; await CWF.missingAt('/srv/slow', { label: STEP, timeout: 80, bound: 3000, warn: (m) => warnedF.push(m) });
  ok(warned.length === 1 && warned[0].includes(STEP) && !warned[0].includes('/srv/') && warnedK.length === 1 && warnedK[0].includes('a folder (missingAt)') && !warnedK[0].includes('/srv/') && warnedF.length === 1 && warnedF[0].includes('/srv/slow'),
    `③ B-ae8c: a probe past its bound and one its own timeout ended are said by the step that asked («${STEP}»; none named: the probe's own door), never by the folder — RED (the folder handed on, a copy): the folder stands in the journal`, { warned, warnedK, warnedF });
} finally { process.env.PATH = PATH0; }
// the stand-in of the rest of the suite
CW.register({ mounts: {
  shadowedBy: (p) => (stand.down && under(p) ? { id: 'od', name: 'OneDrive', desired: 'mounted' } : null),
  waitFacts: () => ({}), pathOf: () => ST, parkedAt: (p) => (stand.parked && under(p) ? stand.parked : null), unreadWords: () => null },
  vault: { facts: () => ({ state: 'unlocked', unlockedSince: 0 }) } });

// ── ④ A JOB's RUN ──
console.log('④ a job\'s run: a timer\'s fire skipped and said, a press refused, a restart waits for the storage\'s back');
const MC = mutantCopies('start-door-census', ROOT);
const NOGATE = MC.write('src/jobs.js', anchored(JOBS_SRC, '    if (this._storageGate(job, trigger, fire) === false) return;\n', '', 'the run\'s gate'), 'nogate');
const world = (modPath, tag) => {
  const d = scratch('start-door-' + tag); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  const { JobManager } = require(modPath);
  const notes = [], reached = [];
  const jm = new JobManager({ dataDir: d, broadcast: () => { }, notifyUser: (...a) => { notes.push(a); return { ok: true }; }, log() { }, archivePolicy: () => ({ doneAfterHours: 0, failedAfterDays: 7 }) });
  jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
  // THE START STOPPED at the budget's look (the first thing after the door): reaching it IS «the run started» — no wrapper is spawned
  jm._budgetVerdict = (job) => { reached.push(job.id); throw Object.assign(new Error('the stand-in: the start reached the budget'), { code: 'test-reached' }); };
  return { jm, notes, reached, d };
};
const TASK = (cwd) => ({ type: 'spawn-task', task: { cmd: { argv: ['sh', '-c', 'true'], cwd } } });
const cronIn = (jm, cwd) => { const id = 'jb-sdcron01'; jm.jobs.set(id, { id, kind: 'cron', name: 'nightly', state: 'up', owner: {}, access: { conversations: [] }, action: TASK(cwd), schedule: { every: 3600e3 }, desiredUp: true, runs: [], createdAt: Date.now() - 1000, nextFireAt: Date.now() }); return jm.jobs.get(id); };
const taskIn = (jm, cwd, id = 'jb-sdtask01') => { jm.jobs.set(id, { id, kind: 'task', name: 'build', state: 'down', owner: {}, access: { conversations: [] }, cmd: { argv: ['sh', '-c', 'true'], cwd }, runs: [], createdAt: Date.now() - 1000 }); return jm.jobs.get(id); };
const eventsOf = (jm, id) => jm.events.filter((e) => e.jobId === id).map((e) => e.what);
{
  // (b) a timer's fire on a storage that is down: SKIPPED and SAID on its own row; no run; no For-you item; the next fire judged afresh
  stand.down = true;
  const L = world(path.join(ROOT, 'src/jobs.js'), 'fire'), cron = cronIn(L.jm, RUNCWD);
  let threw = null; try { L.jm._fireCron(cron, 'cron'); } catch (e) { threw = e; }
  const said = eventsOf(L.jm, cron.id);
  const R = world(NOGATE, 'fire-red'), rcron = cronIn(R.jm, RUNCWD);
  let rthrew = null; try { R.jm._fireCron(rcron, 'cron'); } catch (e) { rthrew = e; }
  ok(!threw && !L.reached.length && said.some((w) => /^fire skipped — the folder \S+ is on OneDrive, which is not mounted right now — this fire was skipped; the next one is judged again/.test(w)) && !L.notes.length && !cron.missedSlot
    && rthrew && rthrew.code === 'test-reached' && R.reached.length === 1,
    `④ a timer's fire: skipped and said on its own row («${said[said.length - 1] || ''}»), no run, no For-you item, no catch-up owed; RED (the gate cut, a copy): the fire STARTED in the bare folder`, { said, rthrew: rthrew && rthrew.message });
  // the next fire with the storage back: it starts (reaches the budget's look)
  stand.down = false; let t2 = null; try { L.jm._fireCron(cron, 'cron'); } catch (e) { t2 = e; }
  ok(t2 && t2.code === 'test-reached' && L.reached.length === 1, '④ the next fire, the storage back: judged afresh — it starts');
}
{
  // a person's press: refused AT ONCE with the door's sentence
  stand.down = true;
  const L = world(path.join(ROOT, 'src/jobs.js'), 'press'), job = taskIn(L.jm, RUNCWD);
  let e1 = null; try { L.jm._spawn(job, 'manual'); } catch (e) { e1 = e; }
  ok(e1 && e1.code === 'storage_down' && /the job was not started — start it again once it is back/.test(e1.message) && !L.reached.length && job.state !== 'waiting',
    `④ a person's press: refused at once, by name — «${e1 && e1.message}»`);
}
{
  // (c) a restart WAITS (said once), and starts at the storage's ONE back signal (storageBack); RED (the gate cut): it starts at once
  stand.down = true;
  const L = world(path.join(ROOT, 'src/jobs.js'), 'wait'), job = taskIn(L.jm, RUNCWD);
  L.jm._spawn(job, 'restart-policy'); L.jm._spawn(job, 'restart-policy');
  const waited = { state: job.state, waitFor: job.waitFor, said: eventsOf(L.jm, job.id) };
  L.jm.storageBack('the stand-in: still down'); const still = L.reached.length;
  stand.down = false; L.jm.storageBack('the stand-in: back');
  const R = world(NOGATE, 'wait-red'), rjob = taskIn(R.jm, RUNCWD); stand.down = true;
  let rt = null; try { R.jm._spawn(rjob, 'restart-policy'); } catch (e) { rt = e; }
  ok(waited.state === 'waiting' && waited.waitFor === 'storage' && waited.said.filter((w) => /the run waits and starts when it is back/.test(w)).length === 1 && still === 0
    && L.reached.length === 1 && rt && rt.code === 'test-reached',
    `④ a restart: WAITS, said once («${waited.said[0] || ''}»); a back signal while still down starts nothing; the storage's back starts it; RED (the gate cut, a copy): it started at once in the bare folder`, waited);
}
{
  // 主开发 r8170 (3): A SERVICE's PRESS REFUSED FOR ITS STORAGE — the direct road answers WITH its storage and undoes the press (desiredUp
  // back: no boot replay starts what the person was told did not start); the deferred road (its last run's reap first) tells each presser
  // (a person: a For-you item naming the storage) and undoes it too — RED (the release's catch, a copy): silent, still wanted up
  stand.down = true;
  const svcIn = (jm, id) => { jm.jobs.set(id, { id, kind: 'service', name: 'web', state: 'down', owner: {}, access: { conversations: [] }, cmd: { argv: ['sh', '-c', 'true'], cwd: RUNCWD }, desiredUp: false, supervise: { consecutiveFails: 0, parkedAt: null }, runs: [], createdAt: Date.now() - 1000 }); return jm.jobs.get(id); };
  const L = world(path.join(ROOT, 'src/jobs.js'), 'svc'), svc = svcIn(L.jm, 'jb-sdsvc001');
  const a1 = L.jm.start(svc, { caller: { isUser: true } });
  ok(a1 && a1.code === 'storage_down' && a1.storage && a1.storage.name === 'OneDrive' && svc.desiredUp === false && !L.reached.length,
    `④ r8170 (3) a service's press, the direct road: refused WITH its storage («${a1 && a1.storage && a1.storage.name}» — the page's door), the press undone (wanted up: ${svc.desiredUp})`, a1);
  const deferred = async (modPath, tag) => {
    const D = world(modPath, tag), sv = svcIn(D.jm, 'jb-sdsvc002'), fy = [];
    D.jm._forYou = (j, c) => { fy.push(c); return { ok: true }; };
    D.jm._pending = () => true; D.jm._clearBefore = async () => true;   // its last run's reap first: the answer goes before the start
    const ans = D.jm.start(sv, { caller: { isUser: true } });
    if (sv._starting) await sv._starting.catch(() => { });
    return { ans, fy: fy.map((c) => c && c.fact), names: fy.map((c) => c && c.words && c.words.params && c.words.params.storage), up: sv.desiredUp };
  };
  const dg = await deferred(path.join(ROOT, 'src/jobs.js'), 'svc-def');
  const SILENT = MC.write('src/jobs.js', anchored(JOBS_SRC, "        if (e && (e.code === 'memory-budget' || e.code === 'storage_down')) {   // 主开发 r8170 (3)", "        if (e && e.code === 'memory-budget') {   // the release", 'the deferred refusal silent'), 'silent');
  const dr = await deferred(SILENT, 'svc-def-red');
  ok(dg.ans && dg.ans.ok === true && dg.fy.join() === 'refused-storage' && dg.names.join() === 'OneDrive' && dg.up === false && dr.fy.length === 0 && dr.up === true,
    `④ r8170 (3) the deferred road: the person told by name (a For-you item «refused-storage» naming ${dg.names.join()}), the press undone — RED (the release's catch, a copy): silent, still wanted up`, { dg, dr });
  // its read: the For-you words of the refusal's OWN cause — a locked vault's storage, one being connected (never «not connected»), the list
  // not read (no storage to name); each with its zh / ja rows
  const JMOD = require(path.join(ROOT, 'src/job-model.js'));
  const fyKey = (why) => { const c = JMOD.forYouCopy({ id: 'jb-sdsvc003', name: 'web' }, 'refused-storage', { storage: 'OneDrive', why }); return { key: c && c.words && c.words.key, params: c && c.words && c.words.params }; };
  const K = { down: fyKey('mount_down'), locked: fyKey('vault_locked'), conn: fyKey('mount_starting'), held: fyKey('held') };
  ok(/which is not connected right now/.test(K.down.key) && /opens after the vault is unlocked/.test(K.locked.key) && /being connected right now/.test(K.conn.key) && !/not connected/.test(K.conn.key)
    && /cannot read its list of mounts/.test(K.held.key) && !('storage' in (K.held.params || {})) && Object.values(K).every((k) => !!ZH[k.key] && !!JA[k.key]),
    '④ r8170 (3), its read: the deferred refusal\'s For-you words name ITS cause — not connected / opens after the unlock / being connected / the list not read — each with its zh and ja rows', K);
  // (4) a task CREATED and started at once in that folder: the same refusal with its storage — NOTHING created (never a «failed» record)
  const C = world(path.join(ROOT, 'src/jobs.js'), 'create'); C.jm._budgetVerdict = () => ({ refused: false });
  const n0 = C.jm.jobs.size, cr = C.jm.create({ kind: 'task', name: 'built here', cmd: { argv: ['true'], cwd: RUNCWD } }, {});
  ok(cr && cr.code === 'storage_down' && cr.storage && cr.storage.name === 'OneDrive' && cr.created === false && C.jm.jobs.size === n0 && !/spawn failed/.test(String(cr.error)),
    `④ r8170 (4) a task created in that folder: refused by name with its storage, nothing created («${cr && cr.error}»)`, cr);
}
{
  // 主开发 r8170 (7): THE MOUNTS LIST NOT READ, at the job's gate — a person's press refused by name; a restart and a timer's fire WAIT for
  // the read (said); past the bound a fire's run is settled «skipped» and said, a restart waits on (said once more); the list read: it starts
  CW.register({ mounts: { shadowedBy: () => null, waitFacts: () => ({}), pathOf: () => null, parkedAt: () => null, unreadWords: () => 'mounts.json could not be read' } });
  const H = world(path.join(ROOT, 'src/jobs.js'), 'held'), rjob = taskIn(H.jm, RUNCWD, 'jb-sdheld01'), pjob = taskIn(H.jm, RUNCWD, 'jb-sdheld02'), cron = cronIn(H.jm, RUNCWD);
  H.jm._spawn(rjob, 'restart-policy');
  const armed = !!H.jm._heldBoundT && typeof H.jm._heldBoundT.hasRef === 'function' && !H.jm._heldBoundT.hasRef();   // ONE engine timer, never holding the hub open
  let pe = null; try { H.jm._spawn(pjob, 'manual'); } catch (e) { pe = e; }
  let fe = null; try { H.jm._fireCron(cron, 'cron'); } catch (e) { fe = e; }
  const child = [...H.jm.jobs.values()].find((j) => j.cronParent === cron.id) || null;
  const waits = { r: rjob.state, rFor: rjob.waitFor, child: child && child.state, childFor: child && child.waitFor };
  rjob._heldSince = 1; if (child) child._heldSince = 1;   // the bound passed (HELD_WAIT_MS) — judged at the engine's one timer: asked here directly
  H.jm.storageBack('the held bound');
  const bound = { r: rjob.state, child: child && child.state, rSaid: eventsOf(H.jm, rjob.id).filter((w) => /^still waiting: /.test(w)).length, childSaid: child ? eventsOf(H.jm, child.id).some((w) => /this fire was skipped after its bound/.test(w)) : false, cronSaid: eventsOf(H.jm, cron.id).filter((w) => /^fire skipped — .*this fire was skipped after its bound/.test(w)).length, skips: cron._storageSkips };
  // its second read: a fire whose run WAITS for the unread list is not «delivered» — the next skip at the bound is counted, never a second alarm
  let fe2 = null; try { H.jm._fireCron(cron, 'cron'); } catch (e) { fe2 = e; }
  const child2 = [...H.jm.jobs.values()].find((j) => j.cronParent === cron.id) || null; const w2 = child2 && child2.state;
  if (child2) child2._heldSince = 1;
  H.jm.storageBack('the held bound, again');
  const again = { fe2: fe2 && fe2.message, w2, skips: cron._storageSkips, alarms: eventsOf(H.jm, cron.id).filter((w) => /^fire skipped — /.test(w)).length, counted: eventsOf(H.jm, cron.id).some((w) => /^fire skipped again \(2 in a row\) — /.test(w)) };
  CW.register({ mounts: { shadowedBy: () => null, waitFacts: () => ({}), pathOf: () => null, parkedAt: () => null, unreadWords: () => null } });   // the list read
  H.jm.storageBack('the storage list answered');
  clearTimeout(H.jm._heldBoundT); H.jm._heldBoundT = null;
  ok(pe && pe.code === 'storage_down' && pe.held === true && /resume once it reads/.test(pe.message) && pe.message.split('once it reads').length === 2 && !fe && armed && bound.cronSaid === 1 && bound.skips === 1 && !again.fe2 && again.w2 === 'waiting' && again.skips === 2 && again.alarms === 1 && again.counted && waits.r === 'waiting' && waits.rFor === 'storage' && waits.child === 'waiting'
    && bound.r === 'waiting' && bound.rSaid === 1 && bound.child !== 'waiting' && bound.childSaid && H.reached.includes(rjob.id),
    `④ r8170 (7) the mounts list NOT READ: a press refused by name; a restart and a fire WAIT; past the bound the fire's run is settled «skipped», said on its own record AND on the cron's row (one alarm), the restart waits on, said once more; a second fire's wait is not «delivered»: its skip is counted (${again.skips}), one alarm (${again.alarms}); the bound is ONE unref'd engine timer; the list read — it starts`, { waits, bound, again, armed, reached: H.reached });
  CW.register({ mounts: {
    shadowedBy: (p) => (stand.down && under(p) ? { id: 'od', name: 'OneDrive', desired: 'mounted' } : null),
    waitFacts: () => ({}), pathOf: () => ST, parkedAt: (p) => (stand.parked && under(p) ? stand.parked : null), unreadWords: () => null } });
}
report();
