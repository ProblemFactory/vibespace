// B-6640 e2e: graduate a REAL ssh machine to dial-out and back.
// Runs a THROWAWAY server in a git worktree (its own data/ — never touches a
// live instance) with the UNCOMMITTED working tree copied in, opens an ssh
// reverse tunnel so the host can genuinely reach it (the shape a NAT'd
// instance gets from the relay), then asserts the whole chain.
// Run: T_HOST=<ip> T_USER=<user> T_KEY=<keyfile> [T_PORT=22] node scripts/test-graduate-dial.mjs
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { freePort, vncEnv, withoutVendorKeys, CSP_REPORTS_ENV, scratch, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice B2): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { verdictOf, gateOf } from './lib/check.mjs';
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const HOST=process.env.T_HOST, USER=process.env.T_USER, KEY=process.env.T_KEY, PORT_SSH=process.env.T_PORT||'22';
if(!HOST){ console.log('SKIP: no T_HOST'); process.exit(0); }
// THROWAWAY git worktree (server.js honours no data-dir env — the worktree's
// own data/ IS the isolation, the project's established smoke pattern) and a
// stripped env (an inherited VIBESPACE_PASSWORD turns auth ON and 401s the
// whole harness).
const WT=fs.mkdtempSync(path.join(os.tmpdir(),'vs-grad-wt-'));
execFileSync('git',['worktree','add','--detach',WT,'HEAD'],{cwd:REPO,stdio:'ignore'});
for (const f of ['node_modules','public/bundle.js','data/bin/vibespace-agentd.js','data/bin/vibespace-agentd-attach.js'])
  { try { fs.symlinkSync(path.join(REPO,f), path.join(WT,f)); } catch {} }
// the worktree is at HEAD — copy the UNCOMMITTED working-tree changes in, or
// the harness tests the previous release instead of the code under review
for (const f of execFileSync('git',['diff','--name-only','HEAD'],{cwd:REPO}).toString().split('\n').filter(Boolean))
  { try { fs.mkdirSync(path.dirname(path.join(WT,f)),{recursive:true}); fs.copyFileSync(path.join(REPO,f), path.join(WT,f)); } catch {} }
// B-1279 (主开发 r9490, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv over the
// vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the runner's own
// names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
const RUN = scratch('grad-run'); const RUN_TMP = path.join(RUN, 'tmp'), RUN_XDG = path.join(RUN, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const env={...driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [WT, RUN], tmp: RUN_TMP, xdg: RUN_XDG })}; delete env.VIBESPACE_PASSWORD; delete env.VIBESPACE_GENERATE_PASSWORD;
// 主开发 r10185 (B-1279): the hub's HOME is a folder of the run's own, never the runner's. Nothing of the link to the machine is found under
// a home: the key reaches the hub through its API (the host record's privateKey, read from T_KEY below), and the hub's ssh pins host keys
// in its own data folder (src/host-keys.js: data/ssh/known_hosts.d/<id>; ssh reads «~» from the passwd entry, never $HOME)
const GRAD_HOME = path.join(RUN, 'home'); fs.mkdirSync(GRAD_HOME, { recursive: true, mode: 0o700 });
const PORT = await freePort(); // per-process (scripts/scratch.mjs)
const srv=spawn('node',[path.join(WT,'server.js')],{cwd:WT,env:{...env, ...VNC_ENV,PORT:String(PORT),VIBESPACE_SKIP_AGENT_HOOKS:'1',VIBESPACE_PUBLIC_URL:`http://127.0.0.1:${PORT}`,HOST:'127.0.0.1',HOME:GRAD_HOME},stdio:['ignore','pipe','pipe']});
process.on('exit', () => { endsOf([WT, RUN]); });   // B-1279 (r12768, slice B2): the exit's road — the roots' end, a crash's too
let log=''; srv.stdout.on('data',d=>{log+=d;}); srv.stderr.on('data',d=>{log+=d;});
const req=(m,p,body)=>new Promise((res,rej)=>{const d=body?JSON.stringify(body):null;
  const r=http.request({host:'127.0.0.1',port:PORT,path:p,method:m,headers:d?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(d),'Sec-Fetch-Site':'same-origin'}:{}},(s)=>{let b='';s.on('data',c=>b+=c);s.on('end',()=>{try{res({status:s.statusCode,json:JSON.parse(b||'{}')})}catch{res({status:s.statusCode,json:{raw:b.slice(0,200)}})}})});
  r.on('error',rej); r.end(d);});
const wait=async(fn,ms=60000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await fn())return true}catch{}await new Promise(r=>setTimeout(r,1500))}return false};
// B-7a99: the ssh reverse tunnel this suite starts, held HERE where the end sees it (it was declared inside the try: the end's
// `tun?.kill()` threw, its catch swallowed it, and every run that reached the tunnel left an ssh process behind)
let tun=null;
let pass=0,fail=0; const ck=(n,c,extra='')=>{ if (typeof c !== 'boolean') throw new TypeError(`ck: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if(c){pass++;console.log('  ✓ '+n)}else{fail++;console.log('  ✗ '+n+(extra?' — '+extra:''))} };
try{
  ck('server booted', verdictOf(await wait(async()=>(await req('GET','/api/home')).status===200, 60000)));
  const add=await req('POST','/api/hosts',{name:'gradtest',host:HOST,user:USER,port:Number(PORT_SSH),privateKey:fs.readFileSync(KEY,'utf-8')});
  const hid=add.json?.host?.id||add.json?.id; ck('ssh host added',!!hid, JSON.stringify(add.json).slice(0,150));
  const t=await req('POST',`/api/hosts/${hid}/test`); ck('ssh reachable', t.status===200 && !t.json?.error, JSON.stringify(t.json).slice(0,120));
  // Give the HOST a genuinely reachable path back to this throwaway server:
  // an ssh reverse tunnel (the same shape a NAT'd instance gets from the frp
  // relay). Without it the precheck correctly refuses — which is itself the
  // NAT guard working, but we want to exercise the whole chain here.
  tun=spawn('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=8','-o','ExitOnForwardFailure=yes','-o','StrictHostKeyChecking=accept-new','-i',KEY,'-p',PORT_SSH,'-N','-R',`${PORT}:127.0.0.1:${PORT}`,`${USER}@${HOST}`],{stdio:'ignore'});
  await new Promise(r=>setTimeout(r,4000));
  console.log('  … graduating (installs the daemon as a service over ssh; up to 5min)');
  const g=await req('POST',`/api/hosts/${hid}/graduate-dial`,{serverUrl:`http://127.0.0.1:${PORT}`});
  ck('graduate route succeeded', g.json?.success===true, JSON.stringify(g.json).slice(0,300));
  const live=await wait(async()=>{const l=await req('GET','/api/hosts');const h=(l.json.hosts||[]).find(x=>x.id===hid);return h?.graduated&&h?.dialLive;},90000);
  const lNow=await req('GET','/api/hosts'); const hNow=(lNow.json.hosts||[]).find(x=>x.id===hid);
  ck('host reports graduated + dialLive', verdictOf(live), 'record: '+JSON.stringify({graduated:hNow?.graduated,dialLive:hNow?.dialLive,deviceId:hNow?.deviceId,transport:hNow?.transport}));
  const fi=await req('GET',`/api/file/info?path=${encodeURIComponent('~')}&host=${hid}`);
  ck('data-plane op works while graduated', fi.status===200, JSON.stringify(fi.json).slice(0,120));
  ck('server log shows the dial-in', verdictOf(/dialed in/.test(log)));
  const rm=await req('POST',`/api/hosts/${hid}/graduate-dial`,{remove:true});
  ck('remove rolled it back', rm.json?.removed===true, JSON.stringify(rm.json).slice(0,150));
  const l2=await req('GET','/api/hosts'); const h2=(l2.json.hosts||[]).find(x=>x.id===hid);
  ck('record is a plain ssh machine again', !!h2 && !h2.graduated && !h2.deviceId);
  const t2=await req('POST',`/api/hosts/${hid}/test`); ck('ssh still works after removal', t2.status===200 && !t2.json?.error, JSON.stringify(t2.json).slice(0,120));
}catch(e){ console.log('  ✗ HARNESS THREW:', e.message); fail++; }
// B-7a99: THE TUNNEL ENDED, PROVED — THE KILL LAW: only the child this suite spawned and holds (its own handle, a real pid, still
// running) is signalled, never a pid read from anywhere; its exit is HEARD, then signal 0 to that pid is refused (ESRCH)
if(tun&&Number.isInteger(tun.pid)&&tun.pid>1){
  const running=()=>tun.exitCode===null&&tun.signalCode===null;
  const ended=running()?new Promise(r=>{tun.once('exit',()=>r(true));setTimeout(()=>r(false),5000);}):Promise.resolve(true);
  if(running()){ try{ tun.kill('SIGTERM'); }catch{} }
  const heard=await ended;
  if(!heard&&running()){ try{ tun.kill('SIGKILL'); }catch{} await new Promise(r=>{tun.once('exit',r);setTimeout(r,3000);}); }
  let alive=true; try{ process.kill(tun.pid,0); }catch(e){ alive=e.code!=='ESRCH'; }
  ck('the ssh tunnel this suite started is gone (its exit heard after SIGTERM, its pid answers no signal)', gateOf(heard)&&!alive, `pid ${tun.pid}`);
}
{ // B-1279 / B-442c (主开发 r12768, slice B2): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([WT, RUN]), again = endsOf([WT, RUN]);
  ck(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
}
console.log(fail?`${fail} FAILED (${pass} passed)`:`ALL PASS (${pass})`);
if(fail) console.log('--- server log tail ---\n'+log.slice(-2500));
srv.kill(); try{ execFileSync('git',['worktree','remove','--force',WT],{cwd:REPO,stdio:'ignore'}); }catch{} process.exit(fail?1:0);
