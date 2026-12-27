#!/usr/bin/env node
// AGENT BROWSER P0 r5 — WHAT SURVIVES A HEADLESS RESTART AND A KILL
// (docs/design-agent-browser-v2.zh.md §3.2.1 + D1; the round-4 verifier's two
// MEDIUM findings, each reproduced on a real worktree server before the fix).
//
// TWO PROMISES THE PRODUCT MADE THAT ONLY A REAL SERVER CAN CHECK:
//
//   ① D1's degrade notice reaches the user EVEN WHEN NOBODY WAS CONNECTED AT
//     BOOT. The systemd / `update.sh` restart shape is exactly that: the boot
//     probe fires at +3 s into an empty `wss.clients`, and round 4 latched
//     `floorAnnounced = true` BEFORE `serverNotice` said whether anyone got it
//     — so the notice was broadcast to nobody and never retried for the life
//     of the process (measured: a client connecting at Ready+6.3 s received
//     ZERO server-notice frames while the journal carried the line). The
//     manual's "the user has already been told" was untrue. Now the latch is
//     the DELIVERY, and the next client to connect is asked again.
//   ② §3.2.1's `conversation` rung fires across the product's OWN Terminate →
//     Resume. `priorKeyFor` read only `data/session-meta`, and both the kill
//     path and the pty-exit path UNLINK that file — so every resume of a
//     stopped conversation minted a NEW key (`resume-unknown` on every resume,
//     the previous namespace's daemon + chromium orphaned until the idle
//     timeout). The binding now lives in a store that outlives the webui
//     session (`data/browser-env/bindings.json`, written at the ONE meta choke
//     point), consulted first.
//
//   ⑤ (B-f7ab) a session spawned while per-session browsers were OFF has no key (r2: its record witnesses its pin ladder's pick); turned ON, its FIRST agent browser
//     route mints one through the REAL wiring (browser-key.js → persistSessionMeta → the writeSessionMeta choke point),
//     bound to THAT conversation, and its next Terminate → Resume spawns on the same key.
//
//   ③b (主开发 r15104 (c)) a conversation resumed while ANOTHER live session still uses its browser key (that session's process ran it
//     before) gets a new key for that run, and the same one at that run's restarts while the other session lives; its binding stays, and it
//     has its own browser back at its next resume after the other session has ended.
//
// HEAVY TIER since B-f4cb (it boots a server — THE TIER RULE in ci.mjs), and deterministic: a free port, a scratch worktree with its own
// data/, a scratch HOME (a spawned server can only discover what lives under
// its own home — 2026-09-09's 79,533-row lesson), a FAKE `agent-browser` on
// PATH that reports 0.30.0 (no browser is ever launched; the floor probe is
// `--version` only), and a FAKE `claude` on CLAUDE_CMD (a shell that sleeps —
// no CLI, no vendor call, no transcript; the browser key is decided BEFORE the
// spawn, which is the whole reason this can be measured without one).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, vncEnv, endRootedProcesses } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-browser-continuity'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const { fixtureLitter } = require('../src/fixture-guard.js');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const done = () => {
  console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed' + (skipped ? ', ' + skipped + ' skipped' : '') + ')' : 'ALL PASS (' + pass + (skipped ? ', ' + skipped + ' skipped' : '') + ')'}`);
  process.exit(fail ? 1 : 0);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(every); } return pred(); };

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = scratch('browser-cont');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const fakeHome = scratchHome('browser-cont-home', fs);
// THE REAL HOME IS CENSUSED, NOT TRUSTED (the 2026-09-09 lesson): nothing here
// writes a transcript — the fake claude is a shell that sleeps — but a suite
// that boots a server owes the proof, so the real ~/.claude/projects is listed
// before and diffed after, through the sweeper's own rule.
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const wt = path.join(ROOT, 'wt');
const BIN = path.join(ROOT, 'bin');
fs.mkdirSync(BIN, { recursive: true });
// The fake binaries. `agent-browser --version` is the ONLY thing the product
// runs against the browser CLI at boot; a version below the floor is the
// finding's shape. `claude` just has to be a process the pty can hold — and in
// CHAT mode (the wrapper adds `--output-format stream-json`, the only mode
// whose stdout is parsed) it announces a DIFFERENT conversation id one second
// after it starts: claude's IMPLICIT fork on a locked resume (2.219.0), the
// r7 shape of §③. A random id, not the `e2e00000-…` fixture family — no
// transcript is ever written under it. It prints the real CLI's FIRST TWO
// lines — a `system/hook_started` that already carries the session id, then
// the init frame — because dtach's attach preamble (`\e[H\e[J`, no newline)
// is glued onto whatever the wrapper relays first and the consumer parses
// that glued line as noise: with the real CLI the second id-bearing line
// adopts; a one-line fake lost its only record (measured: session A survived
// only because a stdin write's `_stdin_ack` absorbed the preamble first, B
// and C had no such write). The wrapper drops empty and non-JSON child lines,
// so the sacrificial line has to be a real record.
fs.writeFileSync(path.join(BIN, 'agent-browser'), '#!/bin/sh\ncase "$1" in --version) echo "agent-browser 0.30.0";; *) echo "fake agent-browser: $*" >&2; exit 1;; esac\n', { mode: 0o755 });
const ANNOUNCED_ID = crypto.randomUUID();
const hookLine = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: ANNOUNCED_ID, hook_name: 'SessionStart' });
const initLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: ANNOUNCED_ID, cwd: ROOT, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n%s\\n' '${hookLine}' '${initLine}';; esac\necho "$CLAUDE_WEBUI_SESSION_ID $$" >> '${path.join(ROOT, 'fake-claude.pids')}'\nexec sleep 600\n`, { mode: 0o755 });
// B-1279 (主开发 r8061): a session's spawned environment, read back from THE FAKE CLI's own process — the pid it recorded when it
// started (its exec keeps the pid), never a listing that opens every process's environment
const envOf = (webuiId) => {
  let rows = []; try { rows = fs.readFileSync(path.join(ROOT, 'fake-claude.pids'), 'utf8').split('\n').map((l) => l.trim().split(' ')).filter((x) => x[0] === webuiId && Number(x[1]) > 1); } catch { }
  for (const [, pid] of rows) {
    let e; try { e = fs.readFileSync(`/proc/${pid}/environ`, 'utf8'); } catch { continue; }
    if (!e.includes(`CLAUDE_WEBUI_SESSION_ID=${webuiId}`)) continue;
    return Object.fromEntries(e.split('\0').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)]; }));
  }
  return null;
};

let srv = null;
// B-1279 / B-442c (主开发 r12761, slice K3): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
const cleanup = () => {
  endsOf([ROOT, fakeHome]);   // first: the roots' own (the worktree, the fake binaries and the session folder lie under ROOT)
  try { srv?.kill('SIGKILL'); } catch { }
  try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

if (!fs.existsSync('/proc/self/environ')) { console.log('\nbrowser continuity'); skip('no /proc — the spawned session\'s environment cannot be read back'); done(); }
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!dtachOk) { console.log('\nbrowser continuity'); skip('dtach is not installed — a local terminal session cannot be created here'); done(); }

const PORT = await freePort();
execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
// Overlay the WORKING TREE (a worktree checks out HEAD, so a pre-commit run
// would otherwise test the previous release). data/ stays the worktree's own.
for (const f of ['src', 'public', 'server.js', 'package.json']) {
  execFileSync('rm', ['-rf', path.join(wt, f)]);
  execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]);
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));

let journal = '';
const baseEnv = { ...process.env, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude') };
for (const k of Object.keys(baseEnv)) if (k.startsWith('AGENT_BROWSER_')) delete baseEnv[k];
srv = spawn('node', ['server.js'], {
  cwd: wt,
  env: { ...driverEnv(baseEnv), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
srv.stdout.on('data', (d) => { journal += d; });
srv.stderr.on('data', (d) => { journal += d; });
const readyAt = await new Promise((res, rej) => {
  const t = setInterval(() => { if (journal.includes('Ready.')) { clearInterval(t); res(Date.now()); } }, 50);
  setTimeout(() => { clearInterval(t); rej(new Error('boot timeout\n' + journal.slice(-1200))); }, 40000);
}).catch((e) => { ok(false, 'setup: ' + e.message); done(); });

const { WebSocket } = await import('ws');
const connect = async () => {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const msgs = []; ws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  return { ws, msgs };
};
// B-ae8c (主开发 r12012 / r12071): the journal says a notice by its KEY (the code and the id its caller keyed it by), never the
// person's sentence — the sentence rides the client's frame, read below (the honest sentence leg)
const NOTICE_RE = /\[notice\] agent-browser-floor\b/g;
const noticeLines = () => (journal.match(NOTICE_RE) || []).length;

// ═══ ① the floor notice after a HEADLESS boot ═══════════════════════════════
console.log('\n① the D1 degrade notice reaches the first client to connect after a headless boot');
{
  // The boot probe fires ~3 s after the ws handler registered, into an empty
  // client set. Wait for its journal line FIRST — that is the control that the
  // shape under test is the headless one (the server said it to nobody).
  const said = await until(() => noticeLines() >= 1, 15000);
  ok(verdictOf(said), `the server journalled the too-old notice with NO client connected (${noticeLines()} line(s), ${Math.round(Date.now() - readyAt)} ms after Ready)`);
  const a = await connect();
  const got = await until(() => a.msgs.some((m) => m.type === 'server-notice' && m.key === 'agent-browser-floor'), 4000);
  const frame = a.msgs.find((m) => m.type === 'server-notice' && m.key === 'agent-browser-floor');
  ok(verdictOf(got), `THE FINDING: a client connecting ${Math.round(Date.now() - readyAt)} ms after Ready receives the notice (${frame ? JSON.stringify(frame.text).slice(0, 90) + '…' : 'ZERO server-notice frames — the latch was set before anyone was there'})`);
  ok(!!frame && gateOf(/too old for shared profiles/.test(frame.text)) && verdictOf(/isolation is on and working/.test(frame.text)), 'and it is the honest sentence (names the floor, says what still works)');
  // NEGATIVE CONTROL: the retry is not a nag loop — once DELIVERED, a later
  // client is not told again (serverNotice burns the key, and the resolver's
  // latch is now the delivery itself).
  const b = await connect();
  await sleep(1200);
  ok(!b.msgs.some((m) => m.type === 'server-notice' && m.key === 'agent-browser-floor'), 'NEGATIVE CONTROL: a second client, connecting after the delivery, is NOT told again (one honest notice, not one per connection)');
  try { a.ws.close(); b.ws.close(); } catch { }
}

// ═══ ② the conversation keeps its browser key across Terminate → Resume ═════
console.log('\n② Terminate → Resume of one conversation keeps ONE browser key (§3.2.1)');
{
  // A random conversation id, NOT the `e2e00000-…` fixture family: that family
  // exists so production readers refuse a synthetic TRANSCRIPT by name, and
  // this suite writes none — the id lives only in the scratch worktree's
  // data/ (session-meta, bindings.json) and in the fake claude's argv.
  const sid = crypto.randomUUID();
  const { ws, msgs } = await connect();
  const metaDir = path.join(wt, 'data', 'session-meta');
  const metaFor = (conv) => {
    for (const f of (fs.existsSync(metaDir) ? fs.readdirSync(metaDir) : [])) {
      if (!f.endsWith('.json')) continue;
      try { const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')); if (m.claudeSessionId === conv) return { file: f, meta: m }; } catch { }
    }
    return null;
  };
  const create = async (reqId, extra = {}) => {
    const before = msgs.filter((m) => m.type === 'created').length;
    ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'terminal', cwd: ROOT, cols: 80, rows: 24, reqId, resume: true, resumeId: sid, ignoreNoConvo: true, ...extra }));
    await until(() => msgs.filter((m) => m.type === 'created').length > before || msgs.some((m) => m.type === 'error' && m.reqId === reqId), 20000);
    const err = msgs.find((m) => m.type === 'error' && m.reqId === reqId) || null;
    const made = msgs.filter((m) => m.type === 'created');
    return { err, created: made.length > before ? made[made.length - 1] : null };
  };
  const unknownLines = () => (journal.match(new RegExp(`\\[browser\\] sess-\\d+-\\d+: resuming ${sid.slice(0, 8)} but no previous browser key was recorded`, 'g')) || []).length;

  const c1 = await create('r1');
  if (ok(!c1.err && !!c1.created, `session 1 created as a RESUME of ${sid} (${c1.err ? 'error: ' + JSON.stringify(c1.err).slice(0, 160) : c1.created?.sessionId})`)) {
    const s1 = c1.created.sessionId;
    await until(() => !!metaFor(sid)?.meta?.browserKey, 5000);
    const m1 = metaFor(sid);
    const k1 = m1?.meta?.browserKey || '';
    ok(verdictOf(/^bk-[0-9a-f]{8}$/.test(k1)), `session-meta ${m1?.file} records browserKey ${k1} for the conversation`);
    // POSITIVE CONTROL for the journal line: the FIRST resume of a conversation
    // nobody has seen before IS a resume-unknown, and the server says so. Its
    // absence on the second create below is therefore a measurement.
    ok(unknownLines() === 1, `the first resume of a never-seen conversation says \`resume-unknown\` once (${unknownLines()} line(s)) — the control that the line is observable`);
    await until(() => !!envOf(s1)?.AGENT_BROWSER_SESSION, 5000);
    const e1 = envOf(s1);
    ok(e1?.AGENT_BROWSER_SESSION === 'vs-' + k1, `and the spawned process really carries AGENT_BROWSER_SESSION=vs-${k1}`);
    // lane browser-resume (§3.9): the config the process names gives its conversation's OWN kept directory — a login
    // planted there must be there again after the product's Terminate → Resume
    const keptDir1 = path.join(wt, 'data', 'browser-profiles', k1);
    let cfg1 = null; try { cfg1 = JSON.parse(fs.readFileSync(e1?.AGENT_BROWSER_CONFIG || '', 'utf8')); } catch { }
    ok(!!cfg1 && cfg1.profile === keptDir1 && verdictOf(fs.statSync(keptDir1).isDirectory()), `lane browser-resume: its generated config names its OWN kept directory data/browser-profiles/${k1} (${cfg1 && cfg1.profile})`);
    try { fs.mkdirSync(path.join(keptDir1, 'Default'), { recursive: true }); fs.writeFileSync(path.join(keptDir1, 'Default', 'Cookies'), 'a login of this conversation'); } catch { }

    // Terminate — the product's own kill path, which UNLINKS the meta file.
    ws.send(JSON.stringify({ type: 'kill', sessionId: s1 }));
    const killed = await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === s1), 10000);
    const kf = msgs.find((m) => m.type === 'killed' && m.sessionId === s1);
    ok(gateOf(killed) && kf?.ok === true, `session 1 killed through the ws kill path (${JSON.stringify(kf)})`);
    const gone = await until(() => !metaFor(sid), 5000);
    ok(verdictOf(gone), 'the kill path really unlinked the session-meta file (the shape the finding named: nothing under data/session-meta names this conversation now)');
    await until(() => !envOf(s1), 5000);

    // Resume the SAME conversation.
    const c2 = await create('r2');
    if (ok(!c2.err && !!c2.created && c2.created.sessionId !== s1, `session 2 created as a resume of the same conversation (${c2.err ? 'error: ' + JSON.stringify(c2.err).slice(0, 160) : c2.created?.sessionId})`)) {
      const s2 = c2.created.sessionId;
      await until(() => !!metaFor(sid)?.meta?.browserKey, 5000);
      const k2 = metaFor(sid)?.meta?.browserKey || '';
      ok(k2 === k1, `THE FINDING: the resumed conversation keeps its browser key (${k2} vs ${k1}) — no orphaned namespace, daemon or chromium per resume`);
      ok(unknownLines() === 1, `and the second create did NOT say \`resume-unknown\` (${unknownLines()} line(s) in total: the rung fired)`);
      await until(() => !!envOf(s2)?.AGENT_BROWSER_SESSION, 5000);
      const e2 = envOf(s2);
      ok(e2?.AGENT_BROWSER_SESSION === 'vs-' + k1, `and session 2's process carries the SAME AGENT_BROWSER_SESSION=vs-${k1} (${e2?.AGENT_BROWSER_SESSION || 'none'}) — the browser identity survived the product's own Terminate → Resume`);
      let cfg2 = null; try { cfg2 = JSON.parse(fs.readFileSync(e2?.AGENT_BROWSER_CONFIG || '', 'utf8')); } catch { }
      let cookie = null; try { cookie = fs.readFileSync(path.join(keptDir1, 'Default', 'Cookies'), 'utf8'); } catch { }
      ok(!!cfg2 && cfg2.profile === keptDir1 && cookie === 'a login of this conversation', `lane browser-resume: the resumed session's regenerated config names the SAME kept directory and the login planted there survived the Terminate (${cfg2 && cfg2.profile}, ${cookie === null ? 'gone' : 'kept'})`);
      // The durable store is the reason: it names the conversation after the
      // meta file is gone, and it names it ONCE (the second create re-recorded
      // the same key, not a new entry).
      const bindF = path.join(wt, 'data', 'browser-env', 'bindings.json');
      let bind = null; try { bind = JSON.parse(fs.readFileSync(bindF, 'utf8')); } catch { }
      ok(!!bind && bind.byConversation?.[sid]?.key === k1, `data/browser-env/bindings.json binds ${sid.slice(0, 8)}… → ${k1} (the record that outlives the webui session)`);
      ws.send(JSON.stringify({ type: 'kill', sessionId: s2 }));
      await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === s2), 10000);
      await until(() => !metaFor(sid), 5000);
      await until(() => !envOf(s2), 5000);

      // ═══ THE FORK LEG (r6 — the round-5 verifier's HIGH, reproduced here on
      // the unfixed tree before the fix: bindings[X] moved to the fork's key
      // within 500 ms of the fork's create, and the parent's next resume
      // carried the FORK's AGENT_BROWSER_SESSION). ═══
      // A claude fork is created with claudeSessionId = the PARENT's id (the
      // fork's own id is announced by the CLI's init frame, later — in this
      // fixture, never) and it mints a NEW browser key (D15). Its FIRST meta
      // write therefore carries {claudeSessionId: <parent>, browserKey: <fork
      // key>}, and the choke point's r5 hook bound the PARENT conversation to
      // the FORK's browser: two conversations on one browser (`close --all`
      // from either closes the other's tabs — the incident P0 exists to stop,
      // D15 reversed), the parent's own daemon + chromium orphaned under its
      // old namespace, and NOT ONE journal line, because rung 1 then answered
      // confidently. The record now SAYS which conversation it was forked
      // from (`forkSourceId`), and a record never binds that id.
      const bindingOf = () => { try { return JSON.parse(fs.readFileSync(bindF, 'utf8')).byConversation?.[sid]?.key || ''; } catch { return ''; } };
      const cf = await create('f1', { fork: true });
      if (ok(!cf.err && !!cf.created && cf.created.sessionId !== s2, `a FORK of ${sid.slice(0, 8)} created (${cf.err ? 'error: ' + JSON.stringify(cf.err).slice(0, 160) : cf.created?.sessionId})`)) {
        const sf = cf.created.sessionId;
        // The fork's meta names the PARENT's conversation id until an init
        // frame adopts the fork's own — the fake claude never sends one, so
        // this is the window the incident lived in, held open.
        await until(() => !!metaFor(sid)?.meta?.browserKey, 5000);
        const mf = metaFor(sid);
        const kf = mf?.meta?.browserKey || '';
        ok(gateOf(/^bk-[0-9a-f]{8}$/.test(kf)) && kf !== k1, `the fork minted its OWN key ${kf} ≠ ${k1} (D15) while its meta still names the parent's conversation id — the shape that bound the parent to it`);
        ok(mf?.meta?.forkSourceId === sid, `and the record SAYS which conversation it was forked from (forkSourceId=${String(mf?.meta?.forkSourceId).slice(0, 8)}) — the fact the choke point asks`);
        await until(() => !!envOf(sf)?.AGENT_BROWSER_SESSION, 5000);
        const ef = envOf(sf);
        ok(ef?.AGENT_BROWSER_SESSION === 'vs-' + kf && ef?.AGENT_BROWSER_SESSION !== 'vs-' + k1, `the fork's process carries AGENT_BROWSER_SESSION=vs-${kf}, not the parent's (${ef?.AGENT_BROWSER_SESSION || 'none'})`);
        await sleep(800); // the pre-fix overwrite landed within 500 ms of the create (measured)
        ok(bindingOf() === k1, `THE FINDING: bindings.json STILL binds the parent ${sid.slice(0, 8)}… → ${k1} (now: ${bindingOf() || 'nothing'}) — the fork's meta writes did not re-bind the parent`);
        ok(!/refused to move the browser binding/.test(journal), 'and it was the choke-point rule that held, not the store\'s belt (no refusal line in the journal — the belt is the second layer, driven in test-browser-profiles §⑳)');
        ws.send(JSON.stringify({ type: 'kill', sessionId: sf }));
        await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === sf), 10000);
        await until(() => !metaFor(sid), 5000);
        await until(() => !envOf(sf), 5000);

        // Resume the PARENT after the fork: its own key, its own browser.
        const c3 = await create('r3');
        if (ok(!c3.err && !!c3.created, `session 3 created as a resume of the parent after the fork (${c3.err ? 'error: ' + JSON.stringify(c3.err).slice(0, 160) : c3.created?.sessionId})`)) {
          const s3 = c3.created.sessionId;
          await until(() => !!metaFor(sid)?.meta?.browserKey, 5000);
          const k3 = metaFor(sid)?.meta?.browserKey || '';
          ok(k3 === k1, `THE FINDING, the parent's side: resuming the parent after a fork lands on the parent's OWN key (${k3} vs ${k1}), never the fork's ${kf}`);
          await until(() => !!envOf(s3)?.AGENT_BROWSER_SESSION, 5000);
          const e3 = envOf(s3);
          ok(e3?.AGENT_BROWSER_SESSION === 'vs-' + k1, `and its process carries AGENT_BROWSER_SESSION=vs-${k1} (${e3?.AGENT_BROWSER_SESSION || 'none'}) — not the fork's namespace`);
          ok(unknownLines() === 1, `still exactly one \`resume-unknown\` line for the conversation (${unknownLines()}) — the fork neither re-minted the parent nor made its resume look unknown`);
          const seen = new Set([e1?.AGENT_BROWSER_SESSION, e2?.AGENT_BROWSER_SESSION, e3?.AGENT_BROWSER_SESSION]);
          ok(seen.size === 1 && verdictOf(seen.has('vs-' + k1)), `across all three carriers of the parent conversation exactly ONE namespace was ever spawned (${[...seen].join(', ')}) — no third namespace for a daemon to be orphaned under`);
          ws.send(JSON.stringify({ type: 'kill', sessionId: s3 }));
          await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === s3), 10000);
          await until(() => !metaFor(sid), 5000);
        }
      }
    }
  }
  try { ws.close(); } catch { }
}

// ═══ ③ the IMPLICIT fork (r7): a resume whose CLI announces a DIFFERENT id ═══
console.log('\n③ a resume whose CLI announces a DIFFERENT conversation id (the implicit fork) never binds that id to the resumed conversation\'s key (r7)');
{
  // A `claude --resume X` whose conversation is LOCKED by another live claude
  // silently forks to a NEW id Y (claude's own double-writer protection) and
  // the stream consumer ADOPTS it (2.219.0: claudeSessionId ← Y, forkedFrom ←
  // [X]). The record then names Y beside the key that was decided for X, and
  // r6's rule — "is this the conversation you were forked FROM" — bound Y to
  // X's key: two conversations on one browser for ever, no fork flag, no
  // journal line (the round-6 verifier's MEDIUM). The origin write now states
  // `browserKeyFor` = X, the choke point binds nothing for Y and SAYS so once,
  // and Y's next resume mints its own key. Chat mode, because only chat
  // stdout is parsed; the fake claude announces ANNOUNCED_ID after 1 s.
  const X = crypto.randomUUID(), Y = ANNOUNCED_ID;
  const { ws, msgs } = await connect();
  const metaDir = path.join(wt, 'data', 'session-meta');
  const metaFor = (conv) => {
    for (const f of (fs.existsSync(metaDir) ? fs.readdirSync(metaDir) : [])) {
      if (!f.endsWith('.json')) continue;
      try { const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')); if (m.claudeSessionId === conv) return { file: f, meta: m }; } catch { }
    }
    return null;
  };
  const metaOf = (conv, webuiId) => { const m = metaFor(conv); return m && m.meta.webuiSessionId === webuiId ? m : null; };
  const bindF = path.join(wt, 'data', 'browser-env', 'bindings.json');
  const bindingOf = (conv) => { try { return JSON.parse(fs.readFileSync(bindF, 'utf8')).byConversation?.[conv]?.key || ''; } catch { return ''; } };
  const create = async (reqId, resumeId, mode = 'chat') => {
    const before = msgs.filter((m) => m.type === 'created').length;
    ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode, cwd: ROOT, cols: 80, rows: 24, reqId, resume: true, resumeId, ignoreNoConvo: true }));
    await until(() => msgs.filter((m) => m.type === 'created').length > before || msgs.some((m) => m.type === 'error' && m.reqId === reqId), 20000);
    const err = msgs.find((m) => m.type === 'error' && m.reqId === reqId) || null;
    const made = msgs.filter((m) => m.type === 'created');
    return { err, created: made.length > before ? made[made.length - 1] : null };
  };
  const killAndWait = async (webuiId, conv) => {
    ws.send(JSON.stringify({ type: 'kill', sessionId: webuiId }));
    await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === webuiId), 10000);
    const gone = await until(() => !metaOf(conv, webuiId), 8000);
    ok(verdictOf(gone), `${webuiId} killed and its session-meta unlinked`);
    await until(() => !envOf(webuiId), 5000);
  };
  const unknownLines = (conv) => (journal.match(new RegExp(`\\[browser\\] sess-\\d+-\\d+: resuming ${conv.slice(0, 8)} but no previous browser key was recorded`, 'g')) || []).length;
  const implicitLines = () => (journal.match(new RegExp(`\\[browser\\] cw-\\d+-\\d+: the harness announced conversation ${Y.slice(0, 8)} while its browser key bk-[0-9a-f]{8} was decided for ${X.slice(0, 8)}`, 'g')) || []).length;

  const c1 = await create('i1', X);
  if (ok(!c1.err && !!c1.created, `session A created as a CHAT resume of ${X.slice(0, 8)}… (${c1.err ? 'error: ' + JSON.stringify(c1.err).slice(0, 160) : c1.created?.sessionId})`)) {
    const sA = c1.created.sessionId;
    // The origin write lands before the fake announces (1 s); the adoption
    // write then re-names the record. Either record carries the key.
    await until(() => !!(metaFor(X) || metaFor(Y))?.meta?.browserKey, 8000);
    const kX = (metaFor(X) || metaFor(Y))?.meta?.browserKey || '';
    ok(verdictOf(/^bk-[0-9a-f]{8}$/.test(kX)), `the resume of a never-seen conversation minted ${kX} for ${X.slice(0, 8)}… (resume-unknown lines for it: ${unknownLines(X)})`);
    const adopted = await until(() => !!metaOf(Y, sA), 8000);
    const mY = metaOf(Y, sA);
    ok(gateOf(adopted) && !!mY, `the consumer ADOPTED the announced id: a session-meta now names ${Y.slice(0, 8)}… (${mY?.file || 'none'}) — the implicit-fork shape, reproduced through the real stream consumer`);
    ok(gateOf(Array.isArray(mY?.meta?.forkedFrom)) && gateOf(mY.meta.forkedFrom.includes(X)) && !mY.meta.forkSourceId, `and its record says forkedFrom=[${X.slice(0, 8)}…] with NO forkSourceId (this was a resume, not a fork — r6's rule cannot see it)`);
    ok(mY?.meta?.browserKey === kX && mY?.meta?.browserKeyFor === X, `the adopted record still carries key ${kX} AND states browserKeyFor=${String(mY?.meta?.browserKeyFor).slice(0, 8)}… — the conversation the key was DECIDED for (r7's fact, spread forward by the adoption write)`);
    await sleep(800); // the pre-fix bind landed on the adoption write, within the same second
    ok(bindingOf(X) === kX, `bindings.json binds the RESUMED conversation ${X.slice(0, 8)}… → ${kX}`);
    ok(bindingOf(Y) === '', `THE FINDING: the ANNOUNCED conversation ${Y.slice(0, 8)}… is NOT bound to ${kX} (now: ${bindingOf(Y) || 'nothing'}) — two conversations do not share one browser for ever`);
    ok(implicitLines() === 1, `and the choke point SAID it, once (${implicitLines()} line): the harness announced ${Y.slice(0, 8)} while its key was decided for ${X.slice(0, 8)}`);
    ok(!/refused to move the browser binding|refused to bind conversation/.test(journal), 'it was the choke-point rule that held, not the store\'s belt (no refusal line)');
    await until(() => !!envOf(sA)?.AGENT_BROWSER_SESSION, 5000);
    const eA = envOf(sA);
    ok(eA?.AGENT_BROWSER_SESSION === 'vs-' + kX, `HONEST BOUNDARY: the running process keeps the browser it spawned with (AGENT_BROWSER_SESSION=${eA?.AGENT_BROWSER_SESSION || 'none'}) — a spawn env is immutable; the fix is that nothing outlives it`);
    await killAndWait(sA, Y);

    // Resume the ANNOUNCED conversation: it gets its OWN key (resume-unknown,
    // said out loud), never X's — the fake announces Y again, which is its own
    // id, so nothing is adopted.
    const c2 = await create('i2', Y);
    if (ok(!c2.err && !!c2.created, `session B created as a resume of the announced conversation ${Y.slice(0, 8)}… (${c2.err ? 'error: ' + JSON.stringify(c2.err).slice(0, 160) : c2.created?.sessionId})`)) {
      const sB = c2.created.sessionId;
      await until(() => !!metaOf(Y, sB)?.meta?.browserKey, 8000);
      const kY = metaOf(Y, sB)?.meta?.browserKey || '';
      ok(gateOf(/^bk-[0-9a-f]{8}$/.test(kY)) && kY !== kX, `THE FINDING, the other side: ${Y.slice(0, 8)}… minted its OWN key ${kY} ≠ ${kX} — it never inherited ${X.slice(0, 8)}…'s cookies`);
      ok(unknownLines(Y) === 1, `and said \`resume-unknown\` once for it (${unknownLines(Y)}) — the honest line, not a silent inheritance`);
      ok(metaOf(Y, sB)?.meta?.browserKeyFor === Y, 'its record states browserKeyFor = itself');
      ok(verdictOf(await until(() => metaOf(Y, sB)?.meta?.sawFirstId === true, 8000)), `session B's consumer saw its first id line (sawFirstId persisted: ${metaOf(Y, sB)?.meta?.sawFirstId})`);
      await until(() => !!envOf(sB)?.AGENT_BROWSER_SESSION, 5000);
      ok(envOf(sB)?.AGENT_BROWSER_SESSION === 'vs-' + kY, `and its process carries AGENT_BROWSER_SESSION=vs-${kY}`);
      await sleep(500);
      ok(bindingOf(Y) === kY && bindingOf(X) === kX, `bindings.json: ${Y.slice(0, 8)}… → ${kY}, ${X.slice(0, 8)}… → ${kX} — one key per conversation`);
      await killAndWait(sB, Y);

      // Resume X again: the fake announces Y AGAIN (the lock is still there in
      // this fixture). X keeps its key, Y keeps its own — the rule refuses
      // before the belt ever sees a move.
      const c3 = await create('i3', X);
      if (ok(!c3.err && !!c3.created, `session C created as a second resume of ${X.slice(0, 8)}… (${c3.err ? 'error: ' + JSON.stringify(c3.err).slice(0, 160) : c3.created?.sessionId})`)) {
        const sC = c3.created.sessionId;
        if (!ok(verdictOf(await until(() => !!metaOf(Y, sC), 8000)), `session C adopted the announced id too (${metaOf(Y, sC)?.file || 'no meta names it'})`)) {
          // Diagnostics for a red: what the server said, what the meta dir holds, what the fake printed.
          console.log('    journal tail:\n' + journal.split('\n').slice(-40).map((l) => '      ' + l.slice(0, 220)).join('\n'));
          for (const f of (fs.existsSync(metaDir) ? fs.readdirSync(metaDir) : [])) { try { const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')); console.log(`    meta ${f}: webui=${m.webuiSessionId} claude=${String(m.claudeSessionId).slice(0, 8)} key=${m.browserKey} for=${String(m.browserKeyFor).slice(0, 8)} sawFirstId=${m.sawFirstId} resumeSpawn=${m.resumeSpawn}`); } catch { } }
          const bufDir = path.join(wt, 'data', 'session-buffers');
          for (const f of (fs.existsSync(bufDir) ? fs.readdirSync(bufDir) : [])) { if (!f.includes(sC.replace(/^sess-/, '')) && f !== 'chat-wrapper.log') continue; try { console.log(`    buffer ${f}: ` + fs.readFileSync(path.join(bufDir, f), 'utf8').slice(-900).replace(/\n/g, ' | ')); } catch { } }
          // B-1279: the session's own processes from its own records — each meta's wrapper pid naming this session, and that wrapper's
          // parent (the dtach master) — never a listing of /proc
          for (const f of (fs.existsSync(metaDir) ? fs.readdirSync(metaDir) : [])) {
            if (!f.includes(sC.replace(/^sess-/, ''))) continue;
            let wp = 0; try { wp = Number(JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')).pid) || 0; } catch { }
            let pp = 0; try { pp = Number(fs.readFileSync(`/proc/${wp}/stat`, 'utf8').split(') ').pop().split(' ')[1]) || 0; } catch { }
            for (const d of [wp, pp].filter((x) => x > 1)) {
              let c = ''; try { c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').replace(/\0/g, ' '); } catch { }
              let st = ''; try { st = fs.readFileSync(`/proc/${d}/stat`, 'utf8').split(') ').pop().split(' ').slice(0, 2).join(' '); } catch { }
              console.log(`    proc ${d} [${st}]: ${c.slice(0, 200)}`);
            }
          }
          const before = msgs.length;
          ws.send(JSON.stringify({ type: 'attach', sessionId: sC }));
          await until(() => msgs.slice(before).some((m) => m.type === 'attached' && m.sessionId === sC), 5000);
          const att = msgs.slice(before).find((m) => m.type === 'attached' && m.sessionId === sC);
          console.log(`    attached: ${att ? JSON.stringify({ keys: Object.keys(att), messages: att.messages?.length, buffer: (att.buffer || '').length, chatStatus: att.chatStatus }).slice(0, 400) : 'NO REPLY'}`);
        }
        await until(() => implicitLines() >= 2, 3000);
        await until(() => !!envOf(sC)?.AGENT_BROWSER_SESSION, 5000);
        ok(envOf(sC)?.AGENT_BROWSER_SESSION === 'vs-' + kX, `the second resume of ${X.slice(0, 8)}… spawned on its OWN key again (${envOf(sC)?.AGENT_BROWSER_SESSION || 'none'})`);
        ok(unknownLines(X) === 1, `exactly one \`resume-unknown\` line for ${X.slice(0, 8)}… in its whole life (${unknownLines(X)})`);
        await sleep(800);
        ok(bindingOf(X) === kX && bindingOf(Y) === kY, `after a second implicit fork both bindings are unchanged (${X.slice(0, 8)}… → ${bindingOf(X)}, ${Y.slice(0, 8)}… → ${bindingOf(Y)})`);
        ok(implicitLines() === 2 && !/refused to move the browser binding|refused to bind conversation/.test(journal), `the choke point said it once more for the new session (${implicitLines()} lines) and the belt was never reached`);

        // ③b (主开发 r15104 (c)) THE KEY IN USE: session C runs Y and its process keeps X's browser. X is resumed WHILE C lives (a terminal:
        // the fake announces nothing, the record names X) — the resume took X's key too, two live conversations on one browser. Now this
        // run gets a new key, X's binding stays, and X has its own browser back once C has ended.
        const besideLines = () => (journal.match(new RegExp(`\\[browser\\] sess-\\d+-\\d+: resuming ${X.slice(0, 8)}, whose browser ${kX} is in use by session ${sC} — minted bk-[0-9a-f]{8} for this run`, 'g')) || []).length;
        const c4 = await create('i4', X, 'terminal');
        if (ok(!c4.err && !!c4.created, `session D created as a resume of ${X.slice(0, 8)}… while session C (which runs ${Y.slice(0, 8)}…) holds its key (${c4.err ? 'error: ' + JSON.stringify(c4.err).slice(0, 160) : c4.created?.sessionId})`)) {
          const sD = c4.created.sessionId;
          await until(() => !!metaOf(X, sD)?.meta?.browserKey, 8000);
          await until(() => !!envOf(sD)?.AGENT_BROWSER_SESSION, 5000);
          const mD = metaOf(X, sD)?.meta || {}, kD = mD.browserKey || '';
          ok(gateOf(!!envOf(sC)) && gateOf(/^bk-[0-9a-f]{8}$/.test(kD)) && kD !== kX && kD !== kY && envOf(sD)?.AGENT_BROWSER_SESSION === 'vs-' + kD && envOf(sC)?.AGENT_BROWSER_SESSION === 'vs-' + kX,
            `THE FINDING: with session C still running, session D's process has a browser of its own (${envOf(sD)?.AGENT_BROWSER_SESSION || 'none'}), not session C's vs-${kX}`);
          await sleep(800);
          ok(mD.browserKeyFor === 'no conversation' && bindingOf(X) === kX && bindingOf(Y) === kY && besideLines() === 1 && !/refused to move the browser binding|refused to bind conversation/.test(journal),
            `its record says the key was decided for no conversation, ${X.slice(0, 8)}… stays bound to ${kX} (${bindingOf(X)}), and the journal says it once by ids (${besideLines()} line) — by the rule, never the store's belt`);
          // r15142 (2): D ends and X is resumed again while C still lives — the SAME browser it was given, never a third one
          await killAndWait(sD, X);
          const backLines = () => (journal.match(new RegExp(`\\[browser\\] sess-\\d+-\\d+: resuming ${X.slice(0, 8)}, whose browser ${kX} is in use by session ${sC} — back on ${kD}, the one it was given beside it`, 'g')) || []).length;
          const c4b = await create('i4b', X, 'terminal');
          if (ok(!c4b.err && !!c4b.created, `session D again: a second resume of ${X.slice(0, 8)}… while session C lives (${c4b.err ? 'error: ' + JSON.stringify(c4b.err).slice(0, 160) : c4b.created?.sessionId})`)) {
            const sD2 = c4b.created.sessionId;
            await until(() => !!envOf(sD2)?.AGENT_BROWSER_SESSION, 5000);
            await until(() => backLines() > 0 && !!metaOf(X, sD2)?.meta?.browserKey, 3000);
            ok(gateOf(!!envOf(sC)) && envOf(sD2)?.AGENT_BROWSER_SESSION === 'vs-' + kD && besideLines() === 1 && backLines() === 1 && metaOf(X, sD2)?.meta?.browserKeyFor === 'no conversation' && bindingOf(X) === kX,
              `its restart came back to the browser it was given (${envOf(sD2)?.AGENT_BROWSER_SESSION || 'none'}) — minted once (${besideLines()}), said as back (${backLines()}), its record still for no conversation; ${X.slice(0, 8)}… stays bound to ${bindingOf(X)}`);
            await killAndWait(sD2, X);
          }
          await killAndWait(sC, Y);
          const c5 = await create('i5', X, 'terminal');
          if (ok(!c5.err && !!c5.created, `session E created as a resume of ${X.slice(0, 8)}… after both ended (${c5.err ? 'error: ' + JSON.stringify(c5.err).slice(0, 160) : c5.created?.sessionId})`)) {
            const sE = c5.created.sessionId;
            await until(() => !!envOf(sE)?.AGENT_BROWSER_SESSION, 5000);
            ok(envOf(sE)?.AGENT_BROWSER_SESSION === 'vs-' + kX && besideLines() === 1, `${X.slice(0, 8)}… has its own browser back (${envOf(sE)?.AGENT_BROWSER_SESSION || 'none'})`);
            await killAndWait(sE, X);
          }
        } else await killAndWait(sC, Y);
      }
    }
  }
  try { ws.close(); } catch { }
}

// ═══ ⑤ B-f7ab THE LATE KEY on a real server: a session spawned while per-session browsers were OFF has no key; the
//    first agent route after they are turned ON mints one through the REAL wiring (server.js readSessionMetaOf →
//    mounts-plugins-wiring → src/server/browser-key.js → persistSessionMeta → THE writeSessionMeta choke point), bound
//    to THAT conversation — and the next Terminate → Resume of it spawns on the same key (the late key is a real one) ═══
console.log('\n⑤ a session with no browser key gets one on its first browser use — through the real wiring, kept across Terminate → Resume (B-f7ab)');
{
  const Z = crypto.randomUUID();
  const setIso = async (v) => (await fetch(`http://127.0.0.1:${PORT}/api/settings`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'browser.isolateSessions': v }) })).ok;
  const { ws, msgs } = await connect();
  const metaDir = path.join(wt, 'data', 'session-meta');
  const metaOf = (webuiId) => { for (const f of (fs.existsSync(metaDir) ? fs.readdirSync(metaDir) : [])) { if (!f.endsWith('.json')) continue; try { const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')); if (m.webuiSessionId === webuiId) return m; } catch { } } return null; };
  // item 7 (store-writer follow-up): THE LIVE RECORD, from the server's memory. A later version of session-meta is the
  // writer's paced store (100 ms): a key a route minted lands on disk AFTER that route's answer, so a disk read right after
  // the answer can only say «no key» / «the same key». The server cannot be flushed from here, and its stop would take the
  // session's file with it (the kill unlinks it) — but a NEW socket is answered at once with the active-sessions payload
  // built from the live sessions, `browserKey` = the session's own key, which the mint sets BEFORE it persists. That is the
  // newest state, read after the answer (bounded: no payload within 5 s is red by name).
  const liveKeyOf = async (webuiId) => {
    const c = await connect();
    try {
      await until(() => c.msgs.some((m) => m.type === 'active-sessions'), 5000, 20);
      const frame = c.msgs.find((m) => m.type === 'active-sessions');
      if (!frame) return { seen: false, key: null, why: 'NO active-sessions payload within 5 s' };
      const s = (frame.sessions || []).find((x) => x && (x.id === webuiId || x.sessionId === webuiId));
      return s ? { seen: true, key: s.browserKey || null } : { seen: false, key: null, why: `the payload names no session ${webuiId}` };
    } finally { try { c.ws.close(); } catch { } }
  };
  const create = async (reqId) => {
    const before = msgs.filter((m) => m.type === 'created').length;
    ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'terminal', cwd: ROOT, cols: 80, rows: 24, reqId, resume: true, resumeId: Z, ignoreNoConvo: true }));
    await until(() => msgs.filter((m) => m.type === 'created').length > before || msgs.some((m) => m.type === 'error' && m.reqId === reqId), 20000);
    const made = msgs.filter((m) => m.type === 'created');
    return made.length > before ? made[made.length - 1].sessionId : null;
  };
  const agent = async (token, method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, json: j }; };
  const bindF = path.join(wt, 'data', 'browser-env', 'bindings.json');
  const bindingOf = (conv) => { try { return JSON.parse(fs.readFileSync(bindF, 'utf8')).byConversation?.[conv]?.key || ''; } catch { return ''; } };
  const mintLines = () => (journal.match(new RegExp(`had no browser key \\(it started before per-session browsers, while they were off, or on a disk that did not answer\\) — minted bk-[0-9a-f]{8} for conversation ${Z.slice(0, 8)}`, 'g')) || []).length;
  ok(verdictOf(await setIso(false)), 'setup: per-session browsers switched OFF (the pre-feature spawn shape)');
  const s1 = await create('l1');
  if (ok(!!s1, `a session spawned as a resume of ${Z.slice(0, 8)}… while they were off (${s1})`)) {
    await until(() => metaOf(s1)?.claudeSessionId === Z, 8000);
    await until(() => !!envOf(s1)?.VIBESPACE_SESSION_TOKEN, 8000);
    const e1 = envOf(s1);
    const tok = e1?.VIBESPACE_SESSION_TOKEN || '';
    ok(gateOf(metaOf(s1)) && !metaOf(s1).browserKey && gateOf(e1) && !e1.AGENT_BROWSER_SESSION && verdictOf(tok.startsWith('vsst_')), 'it has NO browser key: its record names none, its process carries no browser pairs (what the owner\'s 2026-09-17 chat had)');
    // verify r2: a keyless spawn WITNESSES its pin ladder's pick at the start (no default is configured here ⇒ the empty
    // witness, dated at the start, with the group cap in force) — the late key restores exactly this, never the default
    // the user has by then (a default reaches a conversation only at its start)
    { const w = metaOf(s1)?.browserPinAtStart; ok(gateOf(w) && typeof w === 'object' && w.origin === 'harness' && w.profileId === '' && gateOf(Number.isFinite(w.at)) && Math.abs(w.at - metaOf(s1).createdAt) < 5000 && 'cap' in w, `the keyless spawn's record carries its pin WITNESS (browserPinAtStart: ${JSON.stringify(w)}) — what its ladder picked at the start`); }
    let r = await agent(tok, 'GET', '/api/agent/browser/status');
    const live0 = await liveKeyOf(s1);   // item 7 (store-writer follow-up): «nothing minted» read off the live record, after the answer
    ok(r.status === 409 && r.json?.code === 'no_browser_key' && r.json?.why === 'isolation_off' && gateOf(/Give each session its own agent browser/.test(r.json?.error || '')) && gateOf(live0.seen) && !live0.key && !metaOf(s1).browserKey, `while they are still off its browser command is refused BY NAME — isolation_off, naming the setting (${r.status} ${r.json?.code}/${r.json?.why}); nothing minted (the server's live record: ${live0.seen ? live0.key || 'no key' : live0.why})`);
    ok(verdictOf(await setIso(true)), 'per-session browsers switched back ON');
    r = await agent(tok, 'GET', '/api/agent/browser/status');
    await until(() => !!metaOf(s1)?.browserKey, 5000);
    const m1 = metaOf(s1);
    const kL = m1?.browserKey || '';
    ok(r.status === 200 && gateOf(/^bk-[0-9a-f]{8}$/.test(kL)) && m1.browserKeyFor === Z && m1.browserVariant === 'D' && verdictOf(fs.existsSync(path.join(wt, 'data', 'browser-env', kL + '.json'))),
      `THE FIX: its FIRST browser route after that mints ${kL} through the real wiring — the record (the SAME file, kept whole: webui ${m1?.webuiSessionId}) now carries it with browserKeyFor=${String(m1?.browserKeyFor).slice(0, 8)}…, rung D's config is on disk (${r.status})`);
    await sleep(300);
    ok(bindingOf(Z) === kL && mintLines() === 1, `bindings.json binds ${Z.slice(0, 8)}… → ${bindingOf(Z)} (THE choke point wrote it), and the server said so once (${mintLines()} line)`);
    r = await agent(tok, 'GET', '/api/agent/browser/status');
    const live2 = await liveKeyOf(s1);   // item 7 (store-writer follow-up): a second mint is in the live record at once; its file lands paced
    ok(r.status === 200 && gateOf(live2.seen) && live2.key === kL && metaOf(s1)?.browserKey === kL && mintLines() === 1, `a second route mints nothing — the same key (the server's live record: ${live2.seen ? live2.key || 'no key' : live2.why}), still one line`);
    ok(!envOf(s1)?.AGENT_BROWSER_SESSION, 'HONEST BOUNDARY: the running process\'s environment is unchanged (immutable) — the CLI builds its child env from /resolve\'s answer, which is why no restart is needed');
    ws.send(JSON.stringify({ type: 'kill', sessionId: s1 }));
    await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === s1), 10000);
    await until(() => !metaOf(s1), 5000);
    await until(() => !envOf(s1), 5000);
    const s2 = await create('l2');
    if (ok(!!s2, `Terminate → Resume of ${Z.slice(0, 8)}… (${s2})`)) {
      await until(() => !!envOf(s2)?.AGENT_BROWSER_SESSION, 8000);
      ok(envOf(s2)?.AGENT_BROWSER_SESSION === 'vs-' + kL && metaOf(s2)?.browserKey === kL, `the resumed conversation spawns on the late key (${envOf(s2)?.AGENT_BROWSER_SESSION || 'none'}) — the key minted on first use is the conversation's for good, never a second one`);
      ws.send(JSON.stringify({ type: 'kill', sessionId: s2 }));
      await until(() => msgs.some((m) => m.type === 'killed' && m.sessionId === s2), 10000);
      await until(() => !envOf(s2), 5000);
    }
  }
  try { ws.close(); } catch { }
}

// ═══ ④ the fixture left nothing under the real home ════════════════════════
console.log('\n④ hygiene: the server and its sessions ran under the fixture HOME');
{
  let srvHome = null;
  try { srvHome = (fs.readFileSync(`/proc/${srv.pid}/environ`, 'utf8').split('\0').find((kv) => kv.startsWith('HOME=')) || '').slice(5); } catch { }
  ok(srvHome === fakeHome, `the server process's HOME is the scratch one (${srvHome}) — a spawned server discovers only what lives under its own home, so nothing here can reach the developer's ~/.claude`);
  ok(verdictOf(String(fakeHome).startsWith(scratch('browser-cont-home'))), 'and it is a vs- fixture path every production reader refuses by name');
  // The per-suite census over the REAL home, through the sweeper's own rule
  // (no grace: these entries are diffed against the pre-run listing).
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name))
    .map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  ok(lit.offenders.length === 0, `the REAL ~/.claude/projects gained no fixture entry during this run (${added.length} new entries, ${lit.offenders.length} offenders)`);
}

// ═══ ⑤ B-1279: what the hub started, ended by identity ═══════════════════════
console.log('\n⑤ B-1279: what the hub started is ended by identity, judged (主开发 r12761)');
{
  const first = endsOf([ROOT, fakeHome]), again = endsOf([ROOT, fakeHome]);
  ok(first.includes(srv.pid) && again.length === 0, `what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`);
}

done();
