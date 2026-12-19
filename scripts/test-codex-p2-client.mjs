#!/usr/bin/env node
// Codex P2 client-side rows (docs/design-harness-plugins.md §1, 2.369.21):
// onboarding readiness counts codex named accounts, the billing switcher
// shows codex quota, whole-thread fork is exposed for codex (thread/fork is
// wired: wrapper ← CODEX_WEBUI_FORK ← server _forkRequested per harness
// caps), and the permission-mode dropdown seeds per backend.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { stopWrapper } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
// B-b403 (lane bl-scratch, 2026-11-17): a stub app-server keeps itself alive (setInterval) and used to outlive its wrapper —
// adopted by the user manager after every run. Each stub now ends when its stdin closes (the wrapper's pipe), as the real
// app-server over stdio does; a leg reads the wrapper's child before the stop and asks that it is gone after.
const stubOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return []; } };
const stubGone = async (pids) => { const live = (p) => { try { return !/^\d+ \([^)]*\) [ZX]/.test(fs.readFileSync(`/proc/${p}/stat`, 'utf8')); } catch { return false; } }; const end = Date.now() + 5000; while (pids.some(live) && Date.now() < end) await new Promise((r) => setTimeout(r, 50)); return pids.length > 0 && !pids.some(live); };
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

// ── fork: the real wrapper forks when asked (stub app-server records the RPC) ──
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cxfork-'));
  const SID = 'sess-3-1700000000003';
  const buf = path.join(dir, SID + '.buf'), meta = path.join(dir, SID + '.json'), rpcLog = path.join(dir, 'rpc.jsonl');
  const STUB = `const fs=require('fs');let b='';process.stdin.setEncoding('utf8');process.stdin.on('end',()=>process.exit(0));process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))!==-1){const line=b.slice(0,i);b=b.slice(i+1);if(!line.trim())continue;let m;try{m=JSON.parse(line)}catch{continue}if(m.id!==undefined&&m.method){fs.appendFileSync(${JSON.stringify(rpcLog)},line+'\\n');const result=m.method==='thread/fork'?{thread:{id:'th-forked'}}:m.method==='thread/start'?{thread:{id:'th-new'}}:{};process.stdout.write(JSON.stringify({id:m.id,result})+'\\n');}}});setInterval(()=>{},1e3);`;
  const w = spawn(process.execPath, [path.join(REPO, 'data/bin/codex-chat-wrapper.js'), buf, meta, process.execPath, '-e', STUB], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, CODEX_WEBUI_CWD: dir, CODEX_WEBUI_RESUME_ID: 'th-old', CODEX_WEBUI_FORK: '1', VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1' },
  });
  w.stdout.on('data', () => {}); w.stderr.on('data', () => {});
  const rpc = () => { try { return read(rpcLog).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const readAbs = (p) => fs.readFileSync(p, 'utf8');
  const rpcAbs = () => { try { return readAbs(rpcLog).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  let t0 = Date.now(); while (Date.now() - t0 < 8000 && !rpcAbs().some((m) => m.method === 'thread/fork')) await sleep(100);
  const fk = rpcAbs().find((m) => m.method === 'thread/fork');
  ok(!!fk && fk.params.threadId === 'th-old', 'CODEX_WEBUI_FORK=1 + resume id → the wrapper sends thread/fork for the parent thread (not thread/resume)');
  ok(!rpcAbs().some((m) => m.method === 'thread/resume' || m.method === 'thread/start'), 'no resume/start alongside the fork (one writer, a NEW thread id comes back)');
  t0 = Date.now(); while (Date.now() - t0 < 5000 && (() => { try { return JSON.parse(readAbs(meta)).threadId !== 'th-forked'; } catch { return true; } })()) await sleep(100);
  ok(verdictOf((() => { try { return JSON.parse(readAbs(meta)).threadId === 'th-forked'; } catch { return false; } })()), 'the forked thread id is adopted into the sidecar (discovery/forkedFrom chain sees the child)');
  const stubs = stubOf(w.pid);
  await stopWrapper(w, { dir });
  ok(verdictOf(await stubGone(stubs)), `B-b403: the stub app-server ends with its wrapper (${stubs.length} child)`);
}

// ── wiring pins ──
const caps = require(path.join(REPO, 'src/backend-caps.js'));
ok(caps.capsOf('claude').fork === true && caps.capsOf('codex').fork === true && caps.capsOf('shell').fork === false && caps.capsOf('nope').fork === false, 'backend-caps carries fork per harness (claude/codex yes, shell/unknown no)');
const wsc = read('src/ws-create.js');
// 主开发 r13787: the create asks WHO MINTS (forkMinterHere over src/backend-caps.js forkMinterOfSession — the harness's row), never a claude-only branch
ok(gateOf(/_forkRequested: !!data\.fork && !!forkMinterHere\(data, backend\)/.test(wsc)) && verdictOf(/forkMinterOfSession \} = require\('\.\/backend-caps'\)/.test(wsc)) && verdictOf(/const who = forkMinterOfSession\(backend, /.test(wsc)), 'ws-create honours a fork request per harness caps (no claude-only branch)');
const metaSrc = read('src/lib/agent-meta.js');
const { BACKEND_META } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
{
  const c = BACKEND_META.codex.caps;
  // 2.369.58: the `outputStyle` BOOLEAN is gone — codex CAN be styled, it just
  // speaks a different vocabulary, so the caps row carries {live, values} and
  // the chip/menu gate on those (never on a backend id).
  // 2026-09-08: the `autoResume` BOOLEAN is gone the same way — auto-resume is
  // generic, so the row carries {signal, resume, supported} DERIVED from the
  // descriptor's two hooks, and every surface gates on `supported` + the verb
  // FORM rather than on a truthy flag that only claude and codex could have.
  // lane effort-menu-per-harness: caps.effort is gone — the effort menu is the declared ui.effortLevels (hasEffortMenu)
  ok(c.fork === true && !('effort' in c) && BACKEND_META.codex.ui.effortLevels === 'model-catalog' && c.review === true && c.autoResume?.supported === true && c.autoResume?.resume === 'turn-start' && c.accounts === true && BACKEND_META.codex.caps.quotaRefresh === 'session-rpc'
    && c.responseStyle?.live === true && JSON.stringify(c.responseStyle?.values) === JSON.stringify(['none', 'friendly', 'pragmatic']) && !('outputStyle' in c),
    'client META: codex caps.fork is true (the fork button/menu shows) + a LIVE responseStyle row', JSON.stringify(c));
}
ok(gateOf(/permissionModes: \['default', 'read-only', 'safe-yolo', 'yolo'\]/.test(metaSrc)) && verdictOf(/permissionModes: \['default', 'acceptEdits', 'bypassPermissions', 'plan', 'auto'\]/.test(metaSrc)), 'client META carries a permission-mode seed per backend');
const sb = read('src/lib/chat-status-bar.js');
// The SUBSTANCE is the seed expression + the fact that the names come from
// agent-meta. Pinning the whole import list verbatim made every new helper a
// false failure (2.369.62: effortDisplay/noteModelCatalog), so name only what
// this assertion is actually about.
ok(gateOf(/BACKEND_META\[backend\]\?\.permissionModes/.test(sb)) && verdictOf(/import \{[^}]*\bBACKEND_META\b[^}]*\} from '\.\/agent-meta\.js'/.test(sb)), 'the status bar seeds its permission dropdown from META (never claude modes on a codex chat before the first status)');
const sf = read('src/lib/setup-flows.js');
ok(gateOf(/const named = b\.namedLoggedIn \|\| 0;/.test(sf)) && !/key === 'claude' \? \(b\.namedLoggedIn/.test(sf) && verdictOf(/const acctBtn = b\.installed\n/.test(sf)), 'onboarding counts named accounts and offers the accounts door for every installed backend');
// The route moved OUT of server.js into src/server/backend-status-route.js
// (2026-09-13, to pay the size ratchet for the channels wiring stanza). A
// source pin follows the code it pins — the RULE is unchanged, only its home.
const sv = read('src/server/backend-status-route.js');
ok(verdictOf(/out\.codex\.namedLoggedIn = \(l\.accounts \|\| \[\]\)\.filter\(\(a\) => a\.backend === 'codex' && a\.loggedIn\)\.length/.test(sv)), '/api/backend-status reports codex.namedLoggedIn');
ok(verdictOf(/require\('\.\/src\/server\/backend-status-route\.js'\)\.create\(/.test(read('server.js'))), '…and server.js still wires that route (a rule with no call site is a rule nobody runs)');
const sl = read('src/lib/session-lifecycle.js');
ok(gateOf(/return accountUsageStore\(this, a\.backend \|\| 'claude'\)\?\.\[a\.id\];/.test(sl)) && verdictOf(/codexAccounts: '_codexAccountUsage'/.test(read('src/lib/agent-meta.js'))), 'billing switcher: codex account rows read the persisted codex quota buckets');
ok(verdictOf(/!bill\.machineUsage \? \(rHostId \? '' : usageHint\(accountUsageStore\(this, backend\)\?\.\[bill\.globalUsageKey\]/.test(sl)), 'billing switcher: the ChatGPT-login row shows the global codex quota');
ok(gateOf(/_doForkSession\(sessionInfo/.test(sl)) && verdictOf(/fork: true,/.test(sl)), 'fork flows send fork:true for every backend (extraArgs stay claude-only: --fork-session)');

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
