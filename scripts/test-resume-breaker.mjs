import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
import { freePort, scratch, vncEnv, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K2): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-resume-breaker'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(new URL('../server.js', import.meta.url));
const repo = process.cwd(); const PORT = await freePort(); // per-process (scripts/scratch.mjs)
const wt = scratch('brk-smoke'), fakeHome = scratch('brk-home');
const CWD = scratch('brk-work'); const SID = '88880000-1111-2222-3333-444455556666';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (n,c,e)=>{ if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if(c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e?' — '+e:''}`);} };
try { execSync(`git worktree remove --force ${wt}`, { stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { stdio: 'ignore' });
for (const f of ['src','public','server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo,'node_modules'), path.join(wt,'node_modules'));
fs.mkdirSync(path.join(wt,'data'), { recursive:true });
fs.rmSync(fakeHome,{recursive:true,force:true}); fs.mkdirSync(CWD,{recursive:true});
// transcript EXISTS under the fake HOME (the "known" case)
const projDir = path.join(fakeHome,'.claude','projects', CWD.replace(/[/._]/g,'-'));
fs.mkdirSync(projDir,{recursive:true});
fs.writeFileSync(path.join(projDir, `${SID}.jsonl`), JSON.stringify({type:'user',uuid:'u1',timestamp:new Date().toISOString(),sessionId:SID,cwd:CWD,message:{role:'user',content:[{type:'text',text:'precious 46MB conversation'}]}})+'\n');
// THE CLI IS A STUB (the 2.369.196 integration: the gate runs with `claude` hidden from PATH — zero vendor calls — and
// this suite had silently needed the machine's real binary: every create spawned it). The stub keeps the one CLI fact
// the server reads here: a `--resume` of an id with no transcript under <HOME>/.claude/projects/<cwd, [/._]→-> says
// "No conversation found with session ID: <id>" (a stream-json error result on stdout — the buffer the breaker scans —
// and the plain line on stderr) and exits 1; any other start announces itself and lives until stdin closes.
const STUB = path.join(fakeHome, '.stub-bin', 'claude'); // inside the fixture HOME: removed with it at exit
fs.mkdirSync(path.dirname(STUB), { recursive: true });
fs.writeFileSync(STUB, `#!${process.execPath}
const fs = require('fs'), path = require('path'), os = require('os');
const a = process.argv.slice(2);
if (a.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (a.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const at = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
const rid = at('--resume');
if (rid && !fs.existsSync(path.join(os.homedir(), '.claude', 'projects', process.cwd().replace(/[/._]/g, '-'), rid + '.jsonl'))) {
  const msg = 'No conversation found with session ID: ' + rid;
  process.stdout.write(JSON.stringify({ type: 'result', subtype: 'error_during_execution', is_error: true, errors: [msg] }) + '\\n');
  process.stderr.write(msg + '\\n');
  process.exit(1);
}
const SID = at('--session-id') || rid || ('0e1a0000-0000-4000-8000-' + String(process.pid).padStart(12, '0'));
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: process.cwd(), tools: [], permissionMode: 'default', claude_code_version: '2.1.281' }) + '\\n');
process.stdin.on('data', () => {}); process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const srv = spawn(process.execPath,['server.js'],{cwd:wt,env:{...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV,PORT:String(PORT),HOME:fakeHome,VIBESPACE_SKIP_AGENT_HOOKS:'1',CLAUDE_CMD:STUB},stdio:'ignore'});
process.on('exit',()=>{ endsOf([wt, fakeHome]); try{srv.kill('SIGKILL');}catch{}; try{execSync(`git worktree remove --force ${wt}`,{stdio:'ignore'});}catch{}; try{fs.rmSync(fakeHome,{recursive:true,force:true});}catch{}; try{fs.rmSync(CWD,{recursive:true,force:true});}catch{} });
for (let i=0;i<40;i++){ try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250);} }
// arm the breaker directly (same map the onExit path writes)
const { noConvoRef } = require(path.join(wt,'src','ws-handler.js'));
const WebSocket = require('ws');
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise(r=>ws.on('open',r));
const pend = new Map();
ws.on('message',(d)=>{ const m=JSON.parse(d); const cb=pend.get(m.reqId); if(cb && ['created','error'].includes(m.type)) cb(m); });
const send=(msg)=>new Promise(res=>{ pend.set(msg.reqId,res); ws.send(JSON.stringify(msg)); });
// force the breaker via the server's own module instance: use a spawn that fails
// (simplest: resume an id whose transcript is absent AND arm through a real death)
// → instead assert the KNOWN-transcript wording by arming through the HTTP-side map is not reachable;
// so drive it the real way: resume a bogus id in a valid cwd (claude will fail fast), then re-resume.
const BOGUS = '99990000-dead-beef-0000-000000000000';
await send({type:'create',backend:'claude',mode:'chat',resume:true,resumeId:BOGUS,cwd:CWD,reqId:'b1',cols:80,rows:24});
await sleep(6000); // let it die + arm the breaker
const r2 = await send({type:'create',backend:'claude',mode:'chat',resume:true,resumeId:BOGUS,cwd:CWD,reqId:'b2',cols:80,rows:24});
check('breaker refuses with structured code', r2.type==='error' && r2.code==='no-convo-breaker', JSON.stringify(r2).slice(0,140));
check('absent transcript → transcriptKnown false', r2.transcriptKnown === false);
check('message never says "start a new session instead"', !/start a new session instead/i.test(r2.message||''), r2.message);
check('message says nothing was deleted', verdictOf(/nothing has been deleted/i.test(r2.message||'')), r2.message);
// KNOWN case: arm for the id whose transcript exists
await send({type:'create',backend:'claude',mode:'chat',resume:true,resumeId:SID,cwd:scratch('brk-wrongdir'),recreateCwd:true,reqId:'k1',cols:80,rows:24});
await sleep(6000);
const r4 = await send({type:'create',backend:'claude',mode:'chat',resume:true,resumeId:SID,cwd:CWD,reqId:'k2',cols:80,rows:24});
if (r4.type==='error' && r4.code==='no-convo-breaker') {
  check('known transcript → transcriptKnown true', r4.transcriptKnown===true, JSON.stringify(r4).slice(0,140));
  check('known wording says NOT lost', verdictOf(/is NOT lost/i.test(r4.message||'')), r4.message);
} else { console.log('  (known-case breaker not armed — resume succeeded, acceptable)'); }
// bypass flag must be honored
const r5 = await send({type:'create',backend:'claude',mode:'chat',resume:true,resumeId:BOGUS,cwd:CWD,ignoreNoConvo:true,reqId:'b3',cols:80,rows:24});
check('ignoreNoConvo bypasses the breaker', r5.type==='created', JSON.stringify(r5).slice(0,140));
{ // B-1279 / B-442c (主开发 r12768, slice K2): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, fakeHome]), again = endsOf([wt, fakeHome]);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
}
console.log(failed===0?'ALL PASS':`${failed} FAILED`); process.exit(failed?1:0);
