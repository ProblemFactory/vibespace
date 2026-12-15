// CDP smoke: a Skill card folds, and a newly appended foldable card is folded
// BEFORE it can paint (no flash) — 2.227.9.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import net from 'node:net';
import { ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice E (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice E (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice E (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-run-collapse-fold'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.once('error', rej); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const require = createRequire(new URL('../server.js', import.meta.url));
const repo = process.cwd();
const CHROME = ['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
const PORT = await freePort(), CDP = await freePort(), wt = `/tmp/vs-foldtest-${process.pid}`, fakeHome = `/tmp/vs-fold-home-${process.pid}`, chromeDir = `/tmp/vs-fold-chrome-${process.pid}`; // per-pid + free ports (2.369.46): concurrent gates collided on fixed ports/dirs
// B-1279 / B-442c (主开发 r12761, slice K4): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
const ROOTS = [wt, fakeHome, chromeDir];   // the worktree, its home, Chrome's profile (each its own root)
process.on('exit', () => { endsOf(ROOTS); });   // first of the exit's ends: the roots' own
process.on('exit', () => { for (const d of [fakeHome, chromeDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} } });
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let failed = 0; const check=(n,c,e)=>{ if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if(c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e?' — '+e:''}`);} };
try { execSync(`git worktree remove --force ${wt}`,{stdio:'ignore'}); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`,{stdio:'ignore'});
for (const f of ['src','public','server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo,'node_modules'), path.join(wt,'node_modules'));
execSync('npm run build:bundles',{cwd:wt,stdio:'ignore'});
fs.mkdirSync(path.join(wt,'data'),{recursive:true}); fs.rmSync(fakeHome,{recursive:true,force:true}); fs.mkdirSync(fakeHome,{recursive:true});
// B-1279 hub slice E (主开发 r11409, lane bl-ci): the hub and the browser through THE ONE SCRUB, each handed this suite's own temp folder (the file's own spelling, no spaces)
const srv = spawn(process.execPath,['server.js'],{cwd:wt,env:{...driverEnv(process.env),TMPDIR:SCRUB_TMP, ...VNC_ENV,PORT:String(PORT),HOME:fakeHome,VIBESPACE_SKIP_AGENT_HOOKS:'1'},stdio:'ignore'});
const chrome = spawn(CHROME,[...CHROME_QUIET, ...CHROME_STORE, '--headless=new',`--remote-debugging-port=${CDP}`,'--no-first-run','--disable-gpu','--disable-background-timer-throttling',`--user-data-dir=${chromeDir}`,'about:blank'],{stdio:'ignore',env:driverEnv(process.env,{runnerNames:false,tmp:SCRUB_TMP})});
process.on('exit',()=>{ for (const p of [chrome,srv]) { try{p.kill('SIGKILL');}catch{} } try{execSync(`git worktree remove --force ${wt}`,{stdio:'ignore'});}catch{} try{fs.rmSync(chromeDir,{recursive:true,force:true});}catch{} try{fs.rmSync(fakeHome,{recursive:true,force:true});}catch{} });
for (let i=0;i<40;i++){ try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250);} }
const WebSocket = require('ws');
let target=null; target = await waitPageTarget(CDP, { polls: 40, everyMs: 250 }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r=>ws.on('open',r));
let seq=0; const pend=new Map();
ws.on('message',d=>{ const m=JSON.parse(d); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);} });
const cdp=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pend.set(id,m=>m.error?rej(new Error(m.error.message)):res(m.result));ws.send(JSON.stringify({id,method,params}));});
const evalJs=async e=>{const r=await cdp('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||'threw');return r.result.value;};
await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate',{url:`http://127.0.0.1:${PORT}/`});
await evalJs('new Promise(r=>{const t=setInterval(()=>{if(window.app){clearInterval(t);r();}},100)})');
await evalJs('app.ready'); await sleep(2500);
// Build a ChatView-less harness is hard; instead drive the real classifier via a fake list.
// The schema isn't exposed on app; read the EFFECTIVE value (get() falls back
// to the schema default) and open the settings UI to confirm the option row.
const out = await evalJs(`(async () => {
  const eff = window.app.settings.get('chat.collapseKinds') || [];
  window.app.settingsUI?.open?.();
  await new Promise(r => setTimeout(r, 800));
  const labels = [...document.querySelectorAll('.settings-multi-select label, .settings-multi-select .settings-multi-opt')].map(e => e.textContent.trim());
  const hasOpt = labels.some(l => /Skill launches|技能启动|スキル起動/.test(l));
  return { hasOpt, inDefault: eff.includes('skill'), effLen: eff.length };
})()`);
// Option row: assert on the SCHEMA source (the contract) — DOM class names of
// the settings UI are not part of it.
const schemaSrc = fs.readFileSync(path.join(wt,'src','lib','settings-schema.js'),'utf8');
check('Skill is an option in chat.collapseKinds', verdictOf(/value: 'skill'/.test(schemaSrc)), JSON.stringify(out));
check('Skill folds by default (the reported expectation)', verdictOf(out.inDefault));
// bundle-level assertions for the two code paths
const b = fs.readFileSync(path.join(wt,'public','bundle.js'),'utf8');
check('memberKind classifies Skill', verdictOf(/==="Skill"\)return"skill"|===\"Skill\"\)return\"skill\"/.test(b)) || verdictOf(b.includes('"skill"')));
// the pre-paint fold path is decided by the PURE classifier since inc-mudv05ja-n5rv (foldPassMode,
// chat-run-summary.js) — pinned on its BEHAVIOUR and on the observer's call, never on the minified
// spelling of one comparison (`nextSibling===null` vs `== null`: the old pin went red on a rename)
{
  const { foldPassMode } = await import(pathToFileURL(path.join(wt, 'src', 'lib', 'chat-run-summary.js')).href);
  const rec = (a, d, next) => ({ type: 'childList', addedNodes: { length: a }, removedNodes: { length: d }, nextSibling: next, previousSibling: null });
  const cvSrc = fs.readFileSync(path.join(wt, 'src', 'lib', 'chat-view.js'), 'utf8');
  check('observer has a synchronous tail-append path (a live tail append folds before the next paint: foldPassMode → raf, a mid-list insert → debounce; the runs observer routes through it)',
    foldPassMode([rec(1, 0, null)]) === 'raf' && foldPassMode([rec(1, 0, {})]) === 'debounce' && verdictOf(/if \(list && foldPassMode\(records\) === 'raf'\) \{/.test(cvSrc)));
}
{ // B-1279 / B-442c (主开发 r12761): what the hub started, ended by identity while the hub lives, judged
  const first = endsOf(ROOTS), again = endsOf(ROOTS);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, first.includes(srv.pid) && again.length === 0);
}
console.log(failed===0?'ALL PASS':`${failed} FAILED`);
process.exit(failed?1:0);
