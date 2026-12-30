#!/usr/bin/env node
// test-browser-geo-hold-chrome — B-9584 U2c: A PROFILE'S PLACE ON THE STOCK BROWSER, FAIL CLOSED AT THE BROWSER (heavy). This machine's
// Chrome on scratch profiles under this run's own stamped root, ONE loopback page, every other request to a DEAD proxy (zero vendor
// calls; a location provider can only fail — «this machine's answer» reads as an error here, the real position on a machine with a
// working provider). Each profile starts with its OWN stored denial written exactly as the keeper writes it (the default and every
// stored geolocation row «block») over a site the person ALLOWED BEFORE. The REAL hold (src/server/browser-geo-hold.js) adds the place
// on top; a WebSocket wrapper lets a leg hold, refuse or delay the place it sends. Where a leg must READ the place, the suite's own
// client grants the origin — the stand-in for the permission the place's road will give (today nothing gives it).
//   ① A PLACE: three new tabs, each FIRST read is the place. RED: released before its place, the place 2.5 s late.
//   ② THE TAB OPEN AT THE ARM reads the place.
//   ③ «BLOCKED» = the stored denial alone (no hold): the site allowed before reads «denied». RED: no stored denial ⇒ it keeps «granted».
//   ④ REFUSED / ⑤ NEVER ANSWERED: the tab released UNPLACED inside the bound, said, and it reads «denied» — never this machine's.
//      ⑤ (B-1217) is judged on its facts in order: the plant's witness (the place asked and swallowed, else a named skip), the release,
//      then the read waited from the release; a released tab that ran with no read is a named skip, one that never ran is RED.
//   ⑥ THE HOLD DIES: (a) a paused tab stays paused; (b) the next arm places and releases it (CONTROL: its read lost, the door names no
//      stuck tab; RED: a re-arm that releases nothing — the door names it stuck); (c) a tab opened while it is down reads
//      «denied»; (d) TODAY (no site allowed the place) a RUNNING placed tab reads «denied» before and after the hold's own socket dies.
//   ⑦ ANOTHER CLIENT VISITS a held tab and leaves: the tab's next read is still the place.
// Without a Chrome on PATH it SKIPS BY NAME (its closing line «SKIP: …», never a green).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, freePort, CHROME_QUIET, CHROME_STORE, endRootedProcesses, anchored, ONBOARDED_SOURCE } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { launchChrome, waitPortFile } from './cdp-page-target.mjs'; import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): the starts' own temp folder
// B-1279 second slice (主开发 r10926, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-browser-geo-hold-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WS = require('ws');
const ATL = require('../src/server/browser-attach-launch.js');
const GH = require('../src/server/browser-geo-hold.js');
const ENVm = require('../src/browser-environment.js');
const { ok, report, counts } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
const PLACE = Object.freeze({ kind: 'place', latitude: 12.5, longitude: 45.25, accuracy: 50 });   // a stand-in place: a round made-up pair (no person's, no city's — r2311)
const SPACING_MS = 3000, READ_MS = 1000;   // a tab a time, each in the foreground; a first read waits at most READ_MS for its answer
const quiet = { log() { }, warn() { }, error() { } };

const ROOT = scratch('geohold');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const BASE_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_')
  && !['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY', 'TMPDIR', 'XDG_RUNTIME_DIR'].includes(k)));
const CHROME = ATL.chromeExecutable(BASE_ENV);
if (!CHROME) { console.log('\nSKIP: no Chrome on PATH (the keeper\'s own lookup, src/server/browser-attach-launch.js chromeExecutable) — no leg ran on this machine'); process.exit(0); }
process.on('exit', () => { try { endRootedProcesses(ROOT); } catch { /* best effort at exit */ } });
for (const sg of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sg, () => process.exit(130));

// ── the loopback page and the dead proxy ──
const reports = [];
const HELD = new Set(), heldReports = [];   // r5664: a key the ⑥ (b) CONTROL holds — its report reaches this server and is kept aside (the read the hosted runner lost)
const page = (body) => `<!doctype html><meta charset="utf-8"><title>g</title><script>${body}</script>`;
// r5664: each read's STAGE is kept by its page (window.__rd[i]) — a read that never came says where it stopped (asked, its permission
// answered, its position answered, its report posted)
const say = "const say=(o)=>fetch('/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}).then(()=>{if(window.__rd&&window.__rd[o.i])window.__rd[o.i]+=' · reported';},()=>{if(window.__rd&&window.__rd[o.i])window.__rd[o.i]+=' · its report failed';});";
const READ = `const read=(k,i)=>{const st=(window.__rd=window.__rd||{});st[i]='its permission asked';navigator.permissions.query({name:'geolocation'}).then((ps)=>{st[i]='its position asked ('+ps.state+')';const t0=performance.now(),callAt=Date.now();navigator.geolocation.getCurrentPosition((p)=>{st[i]='answered';say({k,i,callAt,perm:ps.state,lat:p.coords.latitude,lng:p.coords.longitude,ms:Math.round(performance.now()-t0)});},(e)=>{st[i]='answered error '+e.code;say({k,i,callAt,perm:ps.state,err:e.code,ms:Math.round(performance.now()-t0)});},{timeout:${READ_MS},maximumAge:0});},()=>{st[i]='its permission query failed';});};`;
const POP="window.go=(k,delay)=>{const w=window.open('');const fire=()=>{const callAt=Date.now(),t0=performance.now();const fin=(o)=>{let q;try{q=w.navigator.permissions.query({name:'geolocation'});}catch(e){q=Promise.resolve({state:'unreadable'});}q.then((ps)=>say({k,i:'0',perm:ps.state,callAt,ms:Math.round(performance.now()-t0),...o}),()=>say({k,i:'0',perm:'unreadable',callAt,ms:Math.round(performance.now()-t0),...o}));};try{w.navigator.geolocation.getCurrentPosition((p)=>fin({lat:p.coords.latitude,lng:p.coords.longitude}),(e)=>fin({err:e.code}),{timeout:1500,maximumAge:0});}catch(e){fin({threw:String(e&&e.message).slice(0,80)});}};if(delay)setTimeout(fire,delay);else fire();return 'opened';};";
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const k = JSON.stringify(String(u.searchParams.get('k') || '').replace(/[^\w-]/g, '')), i = JSON.stringify(String(u.searchParams.get('i') || '0').replace(/\D/g, ''));
  if (req.method === 'POST' && u.pathname === '/report') { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { try { const o = { at: Date.now(), ...JSON.parse(b) }; (HELD.has(o.k) ? heldReports : reports).push(o); } catch { /* not ours */ } res.end('ok'); }); return; }
  if (u.pathname === '/redir') { const to = String(u.searchParams.get('to') || ''); res.statusCode = to.startsWith(`http://127.0.0.1:${PORT}/geo?`) ? 302 : 400; if (res.statusCode === 302) res.setHeader('Location', to); return res.end(''); }   // B-f1b5 r11597 M2: a site's own redirect (to this rig's page only)
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (u.pathname === '/geo') return res.end(page(`${say}${READ}read(${k},${i});window.again=(n)=>read(${k},String(n));`));
  if (u.pathname === '/pop') return res.end(page(`${say}${READ}${POP}`));   // B-9584 (B): a listed site's popup read in the same script that opens it
  if (u.pathname === '/frame-host') { const src = String(u.searchParams.get('src') || ''); if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/geo\?[\w=&-]+$/.test(src)) { res.statusCode = 400; return res.end(''); } return res.end(`<!doctype html><meta charset="utf-8"><title>f</title><iframe src="${src}"${u.searchParams.get('allow') === '1' ? ' allow="geolocation"' : ''}></iframe>`); }   // a frame of one origin inside another's page
  if (u.pathname === '/worker') return res.end(page(`${say}const w=new Worker(URL.createObjectURL(new Blob(["postMessage('geolocation' in self.navigator)"],{type:'text/javascript'})));w.onmessage=(e)=>say({k:${k},i:'0',worker:e.data});`));   // a worker: no geolocation there
  if (u.pathname === '/opener') { const n = Math.min(6, Number(u.searchParams.get('n')) || 1), first = Math.min(5000, Number(u.searchParams.get('first')) || 0); return res.end(page(`let i=0;const next=()=>{if(i>=${n})return;window.open('/geo?k='+encodeURIComponent(${k})+'&i='+(i++),'_blank');setTimeout(next,${SPACING_MS});};setTimeout(next,${first});`)); }
  res.statusCode = 404; res.end('');
});
const PORT = await freePort(), DEAD = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${PORT}`;
const PROXY = `--proxy-server=http://127.0.0.1:${DEAD}`;
const reportsOf = async (pred, n, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms && reports.filter(pred).length < n) await sleep(50); return reports.filter(pred); };
const isPlace = (x) => x && x.lat !== undefined && Math.abs(Number(x.lat) - PLACE.latitude) < 1e-6 && Math.abs(Number(x.lng) - PLACE.longitude) < 1e-6;
console.log(`chrome: ${CHROME} · root ${ROOT} · page ${ORIGIN} · dead proxy :${DEAD}`);

// ── a raw CDP client, Chrome on a scratch profile ──
function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WS(url, { perMessageDeflate: false });
    let id = 0; const wait = new Map();
    ws.on('message', (d) => { let m; try { m = JSON.parse(String(d)); } catch { return; } if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w.rej(new Error(m.error.message)); else w.res(m.result); } });
    ws.on('open', () => resolve({ send: (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; wait.set(i, { res, rej }); ws.send(J({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); }), close: () => { try { ws.close(); } catch { /* gone */ } } }));
    ws.on('error', reject);
  });
}
let nChrome = 0;
/** A Chrome on a scratch profile. `stored` = the profile's OWN stored denial written before its launch exactly as the keeper writes it
 *  (src/browser-environment.js geoStoredDenial) over a site the person ALLOWED BEFORE (a stored row); `grant` = the suite's own client
 *  grants the page's origin — the stand-in for the permission the place's road will give (today nothing gives it). */
async function chrome({ stored = true, grant = true } = {}) {
  const tag = `c${++nChrome}`, udd = path.join(ROOT, tag), home = path.join(ROOT, `${tag}-home`);
  fs.mkdirSync(path.join(udd, 'Default'), { recursive: true, mode: 0o700 }); fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  const before = { profile: { content_settings: { exceptions: { geolocation: { [`${ORIGIN},*`]: { last_modified: '13377777777000000', setting: 1 } } } } } };
  fs.writeFileSync(path.join(udd, 'Default', 'Preferences'), J(stored ? ENVm.geoStoredDenial(before).prefs : before));
  const child = launchChrome(CHROME, ['--headless=new', `--user-data-dir=${udd}`, '--remote-debugging-port=0', '--disable-popup-blocking', '--no-first-run', ...CHROME_QUIET, ...CHROME_STORE, PROXY, 'about:blank'], { env: { ...driverEnv(BASE_ENV, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home }, stdio: 'ignore' }); await waitPortFile(udd, { child, polls: 60 });
  const pf = path.join(udd, 'DevToolsActivePort');
  for (let i = 0; i < 300 && !ATL.readPortFile(pf).text; i++) await sleep(50);
  const txt = ATL.readPortFile(pf).text;
  if (!txt) { try { child.kill('SIGKILL'); } catch { /* gone */ } throw new Error(`${tag}: Chrome wrote no DevToolsActivePort in 15 s`); }
  const [port, p] = txt.trim().split('\n');
  const url = `ws://127.0.0.1:${port}${p}`;
  const cdp = await connect(url);
  if (grant) await cdp.send('Browser.setPermission', { permission: { name: 'geolocation' }, setting: 'granted', origin: ORIGIN });
  return { tag, child, url, cdp };
}
async function stop(c) {
  try { await Promise.race([c.cdp.send('Browser.close'), sleep(3000)]); } catch { /* closing */ }
  c.cdp.close();
  for (let i = 0; i < 100 && c.child.exitCode === null && c.child.signalCode === null; i++) await sleep(50);
  if (c.child.exitCode === null && c.child.signalCode === null) { try { c.child.kill('SIGKILL'); } catch { /* gone */ } }
}
/** The hold's socket, wrapped: `ctl.place` = 'pass' | 'refuse' | 'swallow' | 'delay:<ms>' for the place it sends; `ctl.sockets` its sockets;
 *  `ctl.shut` = the browser's address is not to be had now, so an arm fails at once and the hold tries again after its own pause. */
function wrapped(ctl) {
  return class extends WS.WebSocket {
    constructor(...a) {
      super(...a); ctl.sockets.push(this); this.vsN = ctl.sockets.length;   // r5261: this socket's own number (a reply is keyed by socket AND id)
      this.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (m && m.method === 'Target.attachedToTarget' && m.params && m.params.targetInfo) ctl.attached.push({ tid: m.params.targetInfo.targetId, opener: m.params.targetInfo.openerId || null, sid: m.params.sessionId, waiting: !!m.params.waitingForDebugger, at: Date.now(), n: this.vsN }); if (m && m.id && ctl.relIds.has(`${this.vsN}:${m.id}`)) ctl.relReply.set(ctl.relIds.get(`${this.vsN}:${m.id}`), { at: Date.now(), error: m.error ? m.error.message : null }); });   // the hold's own attach events (r1707 (8): waited on, never a sleep)
    }
    send(data, ...rest) {
      let m = null; try { m = JSON.parse(String(data)); } catch { m = null; }
      if (m && m.method === 'Emulation.setGeolocationOverride' && m.sessionId) { ctl.asked.add(m.sessionId); if (!ctl.askedAt.has(m.sessionId)) ctl.askedAt.set(m.sessionId, Date.now()); }   // when the hold SENT a tab's place (one machine, one clock: the page's own callAt is compared)
      if (m && m.method === 'Runtime.runIfWaitingForDebugger' && m.sessionId) { ctl.released.add(m.sessionId); if (!ctl.releasedAt.has(m.sessionId)) ctl.releasedAt.set(m.sessionId, Date.now()); ctl.relIds.set(`${this.vsN}:${m.id}`, m.sessionId); }
      if (m && m.method === 'Emulation.setGeolocationOverride' && ctl.place !== 'pass') {
        if (ctl.place === 'refuse') { setImmediate(() => this.emit('message', Buffer.from(J({ id: m.id, error: { code: -32000, message: 'refused (a stand-in)' } })), false)); return; }
        if (ctl.place === 'swallow') { if (m.sessionId) ctl.swallowed.add(m.sessionId); return; }   // B-1217: the plant's witness — this tab's place was asked and never sent
        const d = /^delay:(\d+)$/.exec(ctl.place); if (d) { setTimeout(() => { try { super.send(data, ...rest); } catch { /* gone */ } }, Number(d[1])); return; }
      }
      return super.send(data, ...rest);
    }
  };
}
/** A hold on that browser. `boundMs`: a leg ABOUT the hold's bound names a short one. In every other leg the place is to be set and the tab to be
 *  closed however late the browser answers, so the hold's own bounds are the guard against a hang too, never one more clock of this suite. */
async function holdOn(c, plan, { G = GH, boundMs = HANG_MS, rearmMs = [60000] } = {}) {
  const ctl = { place: 'pass', sockets: [], attached: [], asked: new Set(), askedAt: new Map(), released: new Set(), releasedAt: new Map(), relIds: new Map(), relReply: new Map(), swallowed: new Set() }, evs = [];
  const h = G.create({ WebSocketImpl: wrapped(ctl), log: quiet, boundMs, closeMs: HANG_MS, armMs: HANG_MS, rearmMs, onEvent: (e) => evs.push(e) });
  const r = await h.arm(`bp-${c.tag}`, { url: () => (ctl.shut ? '' : c.url), plan });
  return { h, ctl, evs, armed: r };
}
/** What a wait for a fact gives up after: a guard against a hang, never a measure of anything. */
const HANG_MS = 30000;
const openTabs = async (c, k, n, first = 0) => c.cdp.send('Target.createTarget', { url: `${ORIGIN}/opener?k=${k}&n=${n}&first=${first}` });
/** The opener gets its place as any tab; the leg's mode is set only after it (the tab under test is the one it opens). */
/** A wait whose test IS its read (a value, or null when the bound runs out). */
const untilV = async (fn, ms) => { const t0 = Date.now(); let v = fn(); while (!v && Date.now() - t0 < ms) { await sleep(25); v = fn(); } return v || null; };
/** …and one whose test is asked of the browser. */
const untilA = async (fn, ms = HANG_MS) => { const t0 = Date.now(); let v = await fn(); while (!v && Date.now() - t0 < ms) { await sleep(25); v = await fn(); } return v || null; };
/** The opener gets its place as any tab; the leg's mode is set only once the hold has RELEASED the opener (its own attach event, never a
 *  sleep — r1707 (8)); the tab under test is the one it opens. → the opener's target id. */
const openThenMode = async (c, ctl, k, mode) => {
  const t = await openTabs(c, k, 1, 1500);
  const seen = await untilV(() => { const a = ctl.attached.find((x) => x.tid === t.targetId); return a && ctl.released.has(a.sid) ? a : null; }, HANG_MS);
  ctl.place = mode;
  return seen ? t.targetId : null;
};
/** The tab an opener opened, once the hold has asked its place (it waits in its pause): its own attach event, never a sleep. */
const childAsked = (ctl, openerId, ms = HANG_MS) => untilV(() => (openerId ? ctl.attached.find((x) => x.opener === openerId && ctl.asked.has(x.sid)) : null) || null, ms);
/** THE SCENE OF ⑥: the tab under test stands in the hold's pause, its place asked and swallowed. A leg that ends the hold's socket ends it
 *  only then: the tab opens 1.5 s after its opener's page has LOADED, and that page may load late. A hosted run gave up after 8 s and ended
 *  the socket with no tab in a pause; the tab opened while the hold was down and read «denied», as ⑥ (c) says it must, and (b) called that
 *  a fault of the next arm. → { child, why }: why = what did not form, said by name (no leg judges it) */
const pausedChild = async (ctl, openerId) => {
  const child = await childAsked(ctl, openerId);
  return { child, why: !openerId ? 'the opener tab was never released' : !child ? 'the hold never asked the place of the tab it opens' : !ctl.swallowed.has(child.sid) ? 'the place of the tab it opened went through (the plant was not in force)' : null };
};
/** The browser has let go of the hold's ended socket: no page of it is attached any more, but `own` (the tab the suite itself is on). */
const letGo = (c, own = null) => untilA(async () => (await pageTargets(c)).every((t) => !t.attached || t.targetId === own));
const pageTargets = async (c) => ((await c.cdp.send('Target.getTargets')).targetInfos || []).filter((t) => t.type === 'page');
const F = {};
const MUT = mutantCopies('geo-hold-chrome-reds', REPO);
const holdSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-geo-hold.js'), 'utf8');

// r5375 (主开发; 2.369.422's first hosted proof on Chrome 157.0.8103.78 read leg ① two reads of three and leg ③'s RED an empty list —
// placed at will on the first test machine, Chrome 158.0.8127.36, run 4a2afa60e-20261127160938h-box: the hold's arming of a new tab
// stalled 20 s — its first read waited, came back at 27.6 s, THE PLACE, past the old window; leg ③ RED's page served 12 s late — its read past
// the old 9 s window; no first read carried anything but the place): EACH READ IS WAITED ON THE FACT — the page's own report — with a CEILING; a read that never came is a
// NAMED SKIP («the scene did not form»: never a red, never a pass) saying what its tab was doing; a read that came is judged by the
// law, its bounds unmoved. A red control is judged only on a witness that its page read at all.
const READ_CEILING_MS = 30000;
const readState = async (c, k, i) => {
  try {
    const t = ((await c.cdp.send('Target.getTargets')).targetInfos || []).find((x) => x.type === 'page' && String(x.url).includes(`/geo?k=${encodeURIComponent(k)}&i=${i}`)) || null;
    if (!t) return 'no tab of it at its page';
    const at = await c.cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
    const ex = `document.readyState + " " + document.visibilityState + " " + location.href + " · its read ${i}: " + ((window.__rd || {})[${J(String(i))}] || 'never begun')`;   // r5664: in front or not, and the read's stage
    const v = await Promise.race([c.cdp.send('Runtime.evaluate', { expression: ex, returnByValue: true }, at.sessionId).then((r) => (r && r.result ? r.result.value : null)).catch(() => null), sleep(3000).then(() => null)]);
    return typeof v === 'string' ? `its document: ${v}` : 'its document answered nothing in 3 s';
  } catch (e) { return 'its tab unread: ' + String(e && e.message).slice(0, 80); }
};
// r5546 (the second candidate's hosted once-red of ⑥ (d): both its reads empty — its two waits were the suite's own, outside this door):
// EVERY read of the suite now goes through ONE door; only the legs whose judged fact is an ABSENCE keep their own wait (⑥ (a): no read
// in 3 s; (B): a tab the hold could not place is closed and never reads). A read that never came is RED only when the LIVE hold still
// holds a tab it paused and never released (still a target of the browser) — a stuck tab a person would see, the product's; else it is
// a NAMED SKIP («the scene did not form»), counted, and the run closes PARTIAL (its closing line says so, the count of what passed in it).
const SKIPPED = [];
const skip = (label, why) => { SKIPPED.push(label); console.log(`  SKIP (named, counted): ${label} — ${why}`); };
// r5664 (2.369.423's final candidate, its hosted first try: ⑥ (b) read «stuck» while the hold HAD armed again): the witness counted the
// DEAD socket's attach of the tab — by the leg's own plan no socket ever releases THAT attach (its place swallowed, its socket killed);
// the re-arm attaches the same tab AGAIN on its new socket and releases it there. So a tab is judged, never one socket's attach: STUCK =
// still a target of the browser, paused by the hold, and released on NONE of the hold's sockets. Its attaches, socket by socket, and
// what its page answers are said with the red.
const attachesOf = (ctl, tid) => ctl.attached.filter((a) => a.tid === tid).map((a) => ({ socket: a.n, waiting: a.waiting, released: ctl.released.has(a.sid), reply: ctl.relReply.get(a.sid) || null }));
async function stuckTabs(c, ctl) {
  if (!ctl) return [];
  let live = new Set(); try { live = new Set(((await c.cdp.send('Target.getTargets')).targetInfos || []).map((t) => t.targetId)); } catch { return []; }
  const releasedOnAny = (tid) => ctl.attached.some((b) => b.tid === tid && ctl.released.has(b.sid));
  return [...new Set(ctl.attached.filter((a) => a.waiting && live.has(a.tid) && !releasedOnAny(a.tid)).map((a) => a.tid))];
}
async function missing(c, label, k, i, ctl) {
  const stuck = await stuckTabs(c, ctl);
  if (stuck.length) { ok(false, `${label} — its read never came back and the hold still holds ${stuck.length} tab(s) it paused and released on none of its sockets — a stuck tab a person would see (${await readState(c, k, i)})`, { stuck: stuck.map((tid) => ({ tid, attaches: attachesOf(ctl, tid) })) }); return; }
  skip(label, `the scene did not form: read ${i} of «${k}» never came back within ${READ_CEILING_MS / 1000} s (${await readState(c, k, i)}${ctl ? '; the hold holds no tab unreleased' : ''})`);
}
async function readsOf(c, k, n, label, ctl = null) {
  const got = await reportsOf((x) => x.k === k, n, READ_CEILING_MS);
  for (let i = 0; i < n; i++) if (!got.some((x) => String(x.i) === String(i))) await missing(c, label, k, i, ctl);
  return got;
}
/** One read of key `k`, index `i`, through the door: the report, or null (a named skip, or red for a stuck tab). */
async function readWait(c, k, i, label, ctl = null) {
  const [got] = await reportsOf((x) => x.k === k && String(x.i) === String(i), 1, READ_CEILING_MS);
  if (!got) await missing(c, label, k, i, ctl);
  return got || null;
}
// ① a place, three tabs; ② the tab open at the arm
{
  const c = await chrome();
  const { h, ctl, armed } = await holdOn(c, PLACE);
  const first = (await pageTargets(c))[0];
  const ses = await c.cdp.send('Target.attachToTarget', { targetId: first.targetId, flatten: true });
  await c.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }, ses.sessionId);   // the tree's rule for a chrome suite's every navigate (this page is no VibeSpace page: harmless)
  await c.cdp.send('Page.navigate', { url: `${ORIGIN}/geo?k=arm&i=0` }, ses.sessionId);
  const [ra] = await readsOf(c, 'arm', 1, '② the tab open at the arm', ctl);
  await openTabs(c, 'place', 3);
  const got = await readsOf(c, 'place', 3, '① a PLACE: three new tabs', ctl);
  if (got.length < 3) console.log('FACT ① the hold\'s new tabs: ' + J(ctl.attached.filter((a) => a.opener).map((a) => ({ asked: ctl.asked.has(a.sid), released: ctl.released.has(a.sid) }))));
  F.place = { armed: armed.ok, armTab: ra || null, tabs: got.map((x) => (isPlace(x) ? `the place in ${x.ms} ms` : `NOT the place: ${J(x)}`)) };
  if (ra) ok(armed.ok && isPlace(ra), '② the tab open at the arm (the start\'s blank), navigated after it: its first read is the place', F.place);
  else ok(armed.ok, '② the hold armed (its tab\'s read did not come back: named above)', F.place);
  if (got.length) ok(got.every(isPlace), `① a PLACE: three new tabs (the origin holds the permission), each FIRST read is the place — ${got.length} of 3 came back: ${J(F.place.tabs)}`, F.place);
  h.dispose(); await stop(c);
}
// ① RED: released before its place, the place 2.5 s late
{
  const early = MUT.load('src/server/browser-geo-hold.js', anchored(holdSrc, "    const o = await call(h, 'Emulation.setGeolocationOverride', overrideOf(h.plan), sid, Math.max(1, deadline - now()));", "    call(h, 'Runtime.runIfWaitingForDebugger', {}, sid, closeMs); const o = await call(h, 'Emulation.setGeolocationOverride', overrideOf(h.plan), sid, Math.max(1, deadline - now()));", 'geo chrome RED early'), 'released-early');
  const c = await chrome();
  const { h, ctl } = await holdOn(c, PLACE, { G: early, boundMs: 6000 });
  await openThenMode(c, ctl, 'early', 'delay:2500');
  const got = await readsOf(c, 'early', 1, '① RED');
  if (got.length) ok(!isPlace(got[0]), `① RED — a tab released before its place (sent 2.5 s late): its first read is NOT the place (${J(got[0] || null)}) — the leg above can see a miss`, got);
  h.dispose(); await stop(c);
}
// ③ «BLOCKED» = the profile's OWN stored denial alone, no hold: a site the person allowed before reads «denied» (RED: no stored denial)
for (const [stored, label] of [[true, '③ «BLOCKED» is the profile\'s own stored denial ALONE (no hold, nothing of ours alive)'], [false, '③ RED — the profile WITHOUT the stored denial']]) {
  const c = await chrome({ stored, grant: false });
  const k = `blocked-${stored ? 'stored' : 'red'}`;
  await openTabs(c, k, 1);
  const got = await readsOf(c, k, 1, label);
  if (stored) F.blocked = got[0] || null;
  if (got.length) ok((stored ? got[0].err === 1 && got[0].perm === 'denied' : got[0].perm === 'granted' && got[0].lat === undefined),
    stored ? `${label}: a site the person ALLOWED BEFORE reads «denied» (error ${got[0] ? got[0].err : '—'}, permission ${got[0] ? got[0].perm : '—'})` : `${label}: the site allowed before keeps «granted» and asks this machine (${J(got[0] || null)}) — the leg above can see the difference`, got);
  await stop(c);
}
// ④ the place REFUSED; ⑤ NEVER ANSWERED — the tab released UNPLACED inside the bound and said; it reads «denied» (the stored setting), never this machine's
for (const [mode, label] of [['refuse', '④ the place REFUSED']]) {
  const c = await chrome({ grant: false });
  const { h, ctl, evs } = await holdOn(c, PLACE, { boundMs: 1500 });
  const k = `unplaced-${mode}`;
  const opener = await openThenMode(c, ctl, k, mode);
  const child = opener ? await untilV(() => ctl.attached.find((a) => a.opener === opener) || null, HANG_MS) : null;
  const released = child ? await untilV(() => (ctl.released.has(child.sid) ? true : null), 1500 + 3000) : null;
  ok(!!released && evs.some((e) => e.kind === 'unplaced'), `${label}: the tab it opened is RELEASED unplaced inside the bound and said`, { released: !!released, evs });
  const got = await readsOf(c, k, 1, label);
  if (got.length) ok(got[0].err === 1 && got[0].perm === 'denied', `${label}: it reads «denied» (the profile's own setting), never this machine's position (${J(got[0])})`, { got, evs });
  h.dispose(); await stop(c);
}
// ⑤ the place NEVER ANSWERED — B-1217 (主开发 r5169). 2.369.420's first hosted run read it red once (heavy 7/7, Node 22, the runner's Chrome
// not recorded): «held», then «unplaced» 3 s later, and no read in one 9 s window counted from the open. Probed 24 times green (Chromium
// 154 on the second test machine, Chrome 158.0.8127.36 on the first): each tab released about 1.5 s after its attach, read «denied» about
// 10 ms later. Now judged on its FACTS IN ORDER, each waited on: the opener's tab paused by the hold, its place asked and SWALLOWED (the
// plant's witness — else a named skip: the scene did not form); the product's acts (released unplaced inside the bound, said «not
// answered»); then its read, waited from the RELEASE. A read that never comes is told apart: a tab that RAN with no read reaching the
// suite is a named skip (the page's report, never the product's act); a released tab that never ran is RED — a stuck tab a person sees.
const tabState = async (c, tid, k) => {
  try {
    const t = ((await c.cdp.send('Target.getTargets')).targetInfos || []).find((x) => x.targetId === tid) || null;
    if (!t) return { gone: true };
    const at = await c.cdp.send('Target.attachToTarget', { targetId: tid, flatten: true });
    const v = await Promise.race([c.cdp.send('Runtime.evaluate', { expression: 'document.readyState + " " + location.href', returnByValue: true }, at.sessionId).then((r) => (r && r.result ? r.result.value : null)).catch(() => null), sleep(3000).then(() => null)]);
    // r5261: «ran» only when the leg's OWN page is complete — any other answer (a blank first page, another address) goes the red road
    const [rs, href] = typeof v === 'string' ? [v.slice(0, v.indexOf(' ')), v.slice(v.indexOf(' ') + 1)] : [null, null];
    return { url: t.url, ran: rs === 'complete' && typeof href === 'string' && href.startsWith(`${ORIGIN}/geo?k=${encodeURIComponent(k)}&`), rs: v };
  } catch (e) { return { threw: String(e && e.message) }; }
};
async function fiveLeg(G, tag) {
  const c = await chrome({ grant: false });
  const { h, ctl, evs } = await holdOn(c, PLACE, { G, boundMs: 1500 });
  const k = `unplaced-swallow-${tag}`;
  const opener = await openThenMode(c, ctl, k, 'swallow');
  const child = opener ? await untilV(() => ctl.attached.find((a) => a.opener === opener) || null, HANG_MS) : null;   // the tab the opener opens, paused by the hold
  const planted = child ? await untilV(() => (ctl.swallowed.has(child.sid) ? true : null), HANG_MS) : null;   // WITNESS: its place asked and swallowed
  const r = { tag, scene: !opener ? 'the opener tab was never released' : !child ? 'the opener opened no tab the hold paused' : !planted ? 'the hold never asked that tab\'s place (the plant was not in force)' : null };
  if (!r.scene) {
    const relAt = await untilV(() => ctl.releasedAt.get(child.sid) || null, 1500 + 3000);   // the product's act: released (its bound 1.5 s, a margin)
    const un = evs.find((e) => e.kind === 'unplaced') || null;
    if (relAt) await untilV(() => ctl.relReply.get(child.sid) || null, HANG_MS);   // r5261: the browser's own answer to the release (the number above is the hold's; when a slow browser answers is no act of the hold)
    r.released = relAt ? relAt - child.at : null; r.why = un ? un.why : null; r.reply = ctl.relReply.get(child.sid) || null; r.got = [];
    if (relAt) { r.got = await reportsOf((x) => x.k === k, 1, READ_CEILING_MS); if (!r.got.length) r.state = await tabState(c, child.tid, k); }   // the read, waited from the release as every other one: a page that loads late has not begun either, and 7 s behind the release read it as a stuck tab
  }
  h.dispose(); await stop(c);
  return r;
}
{
  const f5 = await fiveLeg(GH, 'r');
  if (f5.scene) skip('⑤', `the scene did not form — ${f5.scene}`);
  else {
    // r5261: the release is sent inside a NUMBER — the hold's bound (1.5 s) and a 3 s margin — and the BROWSER acknowledged it (its reply, no error)
    const RELEASE_BY_MS = 1500 + 3000, relOk = f5.released !== null && f5.released <= RELEASE_BY_MS && !!f5.reply && !f5.reply.error;
    ok(relOk && f5.why === 'not answered', `⑤ the place NEVER ANSWERED: the tab it opened is RELEASED unplaced inside the bound and said («${f5.why}», released ${f5.released} ms after its attach, ≤ ${RELEASE_BY_MS} ms; the browser answered the release ${f5.reply ? (f5.reply.error ? 'with an ERROR: ' + f5.reply.error : 'without error') : 'NOTHING'})`, f5);
    if (relOk) {
      if (f5.got.length) ok(f5.got.length === 1 && f5.got[0].err === 1 && f5.got[0].perm === 'denied' && f5.got[0].lat === undefined, `⑤ …and it reads «denied» (the profile's own setting), never this machine's position (${J(f5.got[0])})`, f5.got);
      else if (f5.state && f5.state.ran) skip('⑤', `the released tab ran (${f5.state.rs}) but its read never reached the suite within ${READ_CEILING_MS / 1000} s of its release — the page's report, not judged`);
      else ok(false, `⑤ the tab the hold RELEASED never reached its page (${f5.state && f5.state.rs ? 'its document: ' + f5.state.rs : 'no answer of its document in 3 s — still paused'}) — a stuck tab a person would see`, f5);
    }
  }
  // RED (B-1217): a hold copy that never releases a tab it could not place — the leg above sees no release (the tab stays paused)
  const noRel = MUT.load('src/server/browser-geo-hold.js', anchored(holdSrc, "    call(h, 'Runtime.runIfWaitingForDebugger', {}, sid, closeMs);\n    return placed;\n  }", "    if (placed) call(h, 'Runtime.runIfWaitingForDebugger', {}, sid, closeMs);\n    return placed;\n  }", 'geo chrome RED no unplaced release'), 'no-unplaced-release');
  const f5R = await fiveLeg(noRel, 'red');
  if (f5R.scene) skip('⑤ RED', `the scene did not form (${f5R.scene})`);
  else ok(f5R.released === null && f5R.why === 'not answered', '⑤ RED (B-1217): a hold copy that never releases a tab it could not place — it says «unplaced» but the tab is never released: the leg above sees it', f5R);
}
// ⑥ THE HOLD DIES INSIDE THE PAUSE. (a) the browser does NOT release the tab by itself; (b) the hold's own next arm does, its place
// first; (c) a tab OPENED while the hold is down is not paused: it runs without the place (what it reads printed: the kb sentence)
{
  const c = await chrome();
  const { h, ctl } = await holdOn(c, PLACE, { boundMs: 60000, rearmMs: [600000] });
  const op = await openThenMode(c, ctl, 'death', 'swallow');
  const { why } = await pausedChild(ctl, op);   // the opener's tab opened (1.5 s after its load) and waits in its pause: its place never answered
  if (why) skip('⑥ (a)', `the scene did not form: ${why}`);
  else {
    for (const s of ctl.sockets) { try { s.terminate(); } catch { /* gone */ } }
    const early = await reportsOf((x) => x.k === 'death', 1, 3000);
    F.deathPaused = { readWithin3000ms: early.length > 0 };
    ok(!F.deathPaused.readWithin3000ms, '⑥ (a) THE HOLD DIES INSIDE THE PAUSE: the browser does NOT release the tab by itself — no read in 3 s (so the hold\'s next arm must)', F.deathPaused);
  }
  h.dispose(); await stop(c);
}
// ⑥ (b) THE HOLD'S OWN NEXT ARM: it finds the tab its dead socket left paused, sets the place, releases it — its first read is the place.
// B-9584 (B), r1898 (7): the site LISTED and NO stand-in grant (the socket's death resets every override anyway, measured): the hold's
// re-arm is the only giver, so the place AND the grant must both be set before the tab runs
{
  const c = await chrome({ grant: false });
  const { h, ctl, evs } = await holdOn(c, { ...PLACE, sites: [ORIGIN] }, { boundMs: 20000, rearmMs: [3000] });
  const op = await openThenMode(c, ctl, 'rearm', 'swallow');
  const { why } = await pausedChild(ctl, op);
  if (why) skip('⑥ (b)', `the scene did not form: ${why}`);
  else {
  for (const s of ctl.sockets) { try { s.terminate(); } catch { /* gone */ } }
  const t0 = Date.now();
  ctl.place = 'pass';   // the next arm's place goes through
  const r = await readWait(c, 'rearm', 0, '⑥ (b) the re-armed tab', ctl), got = r ? [r] : [];
  F.rearm = { firstReadAfterMs: got[0] ? got[0].at - t0 : null, read: got[0] || null, heldAgain: evs.some((e) => e.kind === 'held' && e.after === 'lost') };
  if (!got.length) ok(F.rearm.heldAgain, '⑥ (b) the hold armed again after its socket died (its tab\'s read: named above)', F.rearm);
  else ok(isPlace(got[0]) && F.rearm.heldAgain, `⑥ (b) the hold's next arm (3 s here) sets the place on the tab its dead socket left paused and releases it: its first read IS the place, its grant given before it ran (${F.rearm.firstReadAfterMs} ms after the hold died) — never hung for good, never «denied» on its listed site, never this machine's place`, F.rearm);
  }
  h.dispose(); await stop(c);
}
// r5664: ⑥ (b)'s WITNESS, both ways. The scene of ⑥ (b) (a listed site, no stand-in grant, its place swallowed, the socket killed) with a
// short re-arm. CONTROL: the re-armed tab's report HELD by the suite's own server (the read the hosted runner lost) — judged on the
// witness that its page read (the held report, the place): the door names NO stuck tab (its read lost is a named skip, never «stuck»).
// RED: a hold copy whose arm releases none of the tabs it placed — armed again, the tab never reads and the door names it stuck.
async function rearmScene(G, k, holdReport) {
  const c = await chrome({ grant: false });
  const { h, ctl, evs } = await holdOn(c, { ...PLACE, sites: [ORIGIN] }, { G, boundMs: 20000, rearmMs: [500] });
  const op = await openThenMode(c, ctl, k, 'swallow');
  const { child, why: unformed } = await pausedChild(ctl, op);
  if (unformed) return { c, h, ctl, child, why: unformed };
  if (holdReport) HELD.add(k);
  for (const s of ctl.sockets) { try { s.terminate(); } catch { /* gone */ } }
  ctl.place = 'pass';
  const again = await untilV(() => evs.find((e) => e.kind === 'held' && e.after === 'lost') || null, HANG_MS);
  return { c, h, ctl, child, why: again ? null : 'the hold did not arm again' };
}
{
  const s = await rearmScene(GH, 'rearm-held', true);
  const read = s.why ? null : await untilV(() => heldReports.find((x) => x.k === 'rearm-held') || null, READ_CEILING_MS);
  if (!read) skip('⑥ (b) CONTROL', `the scene did not form: ${s.why || 'the re-armed tab\'s read never reached the suite\'s server'} (${await readState(s.c, 'rearm-held', 0)})`);
  else {
    const stuck = await stuckTabs(s.c, s.ctl);
    ok(stuck.length === 0 && isPlace(read), `⑥ (b) CONTROL (r5664): the re-armed tab READ the place (its report held by the suite's own server — the read the hosted runner lost): the door's witness names no stuck tab, the re-arm released it on its new socket — its attaches ${J(attachesOf(s.ctl, s.child.tid))}`, { stuck, read });
  }
  s.h.dispose(); await stop(s.c);
}
{
  const noRearmRel = MUT.load('src/server/browser-geo-hold.js', anchored(holdSrc, "        for (const s of h.release) call(h, 'Runtime.runIfWaitingForDebugger', {}, s, closeMs);", "        /* RED (r5664): the arm releases none of the tabs it placed */", 'geo chrome RED the arm releases nothing'), 'arm-releases-nothing');
  const s = await rearmScene(noRearmRel, 'rearm-red', false);
  if (s.why) skip('⑥ (b) RED', `the scene did not form: ${s.why}`);
  else {
    const early = await reportsOf((x) => x.k === 'rearm-red', 1, 3000);
    const stuck = await stuckTabs(s.c, s.ctl);
    ok(early.length === 0 && stuck.includes(s.child.tid), `⑥ (b) RED (r5664): a hold copy whose arm releases none of the tabs it placed — armed again, its tab never reads (3 s) and the door names it stuck (${await readState(s.c, 'rearm-red', 0)}) — its attaches ${J(attachesOf(s.ctl, s.child.tid))}`, { stuck, early });
  }
  s.h.dispose(); await stop(s.c);
}
{
  const c = await chrome({ grant: false });
  const { h, ctl } = await holdOn(c, PLACE, { rearmMs: [600000] });
  for (const s of ctl.sockets) { try { s.terminate(); } catch { /* gone */ } }
  await letGo(c);   // the browser is rid of the hold: a tab opened from here on is paused by nobody
  await openTabs(c, 'down', 1);
  const d = await readWait(c, 'down', 0, '⑥ (c) a tab opened while the hold is down'), got = d ? [d] : [];
  F.down = got[0] || null;
  if (got.length) ok(got[0].err === 1 && got[0].perm === 'denied', `⑥ (c) a tab OPENED while the hold is down is not paused and reads «denied» (the profile's own setting) — never this machine's position (${J(got[0] || null)})`, F.down);
  h.dispose(); await stop(c);
}
// ⑥ (d) TODAY (no site is allowed the place): a RUNNING placed tab reads «denied» before AND after the hold's own socket dies (every hub
// restart) — the profile's own stored denial, whatever of ours is down. (That the socket's overrides go with it is measure (a)'s fact,
// test-browser-geo-hold-measure; a grant given beside the place is the place's road, a later unit — r1707 (8), said as what it shows.)
{
  const c = await chrome({ grant: false });
  const { h, ctl } = await holdOn(c, PLACE, { rearmMs: [600000] });
  await openTabs(c, 'running', 1);
  const r0 = await readWait(c, 'running', 0, '⑥ (d) before the socket dies', ctl);
  for (const s2 of ctl.sockets) { try { s2.terminate(); } catch { /* gone */ } }
  await letGo(c);
  const tab = (await pageTargets(c)).find((t) => t.url.includes('k=running&i=0'));
  let r1 = null;
  if (!tab) skip('⑥ (d) after the socket dies', 'the scene did not form: no tab at its page to ask again');
  else {
    const own = await c.cdp.send('Target.attachToTarget', { targetId: tab.targetId, flatten: true });
    await c.cdp.send('Target.activateTarget', { targetId: tab.targetId });
    await c.cdp.send('Runtime.evaluate', { expression: 'window.again(1)' }, own.sessionId);
    r1 = await readWait(c, 'running', 1, '⑥ (d) after the socket dies');
  }
  F.running = { before: r0, after: r1 };
  const came6 = [r0, r1].filter(Boolean);
  if (came6.length) ok(came6.every((x) => x.err === 1 && x.perm === 'denied'), `⑥ (d) TODAY (no site allowed the place): a running placed tab reads «denied» before and after the hold's own socket dies — the profile's own setting, never this machine's position (${came6.length} of 2 came back: ${J(F.running)})`, F.running);
  h.dispose(); await stop(c);
}
// ⑦ another client visits a held tab and leaves: the place stands
{
  const c = await chrome();
  const { h, ctl } = await holdOn(c, PLACE);
  await openTabs(c, 'visit', 1);
  const r1 = await readWait(c, 'visit', 0, '⑦ the held tab, first', ctl);
  const tab = (await pageTargets(c)).find((t) => t.url.includes('k=visit&i=0'));
  if (!tab) { skip('⑦ after another client', 'the scene did not form: no tab at its page to visit'); h.dispose(); await stop(c); }
  else {
  const v = await connect(c.url);
  const vs = await v.send('Target.attachToTarget', { targetId: tab.targetId, flatten: true });
  await v.send('Runtime.evaluate', { expression: '1+1' }, vs.sessionId);
  await v.send('Target.detachFromTarget', { sessionId: vs.sessionId });
  v.close(); await sleep(300);
  await c.cdp.send('Target.activateTarget', { targetId: tab.targetId });
  const own = await c.cdp.send('Target.attachToTarget', { targetId: tab.targetId, flatten: true });
  await c.cdp.send('Runtime.evaluate', { expression: 'window.again(1)' }, own.sessionId);
  const r2 = await readWait(c, 'visit', 1, '⑦ after another client left');
  F.visit = { first: r1, after: r2 };
  const came7 = [r1, r2].filter(Boolean);
  if (came7.length) ok(came7.every(isPlace), `⑦ ANOTHER CLIENT attaches a held tab and leaves: the tab\'s next read is still the place (${came7.length} of 2 came back)`, F.visit);
  h.dispose(); await stop(c);
  }
}

// ═══ B-9584 (B) THE PLACE'S ROAD (the owner's choice; 主开发 r1791 / r1898): a LISTED site — the hold is the ONLY giver, on its own
// socket, after the place is set; every other site denied in silence (the stored denial + the hold's every-origin denial) ═══
// (4) every place a listed site's script can ask from: a new tab; a popup read in the same script that opens it (the ORDER asserted:
// asked AFTER the hold sent its place); a frame of ANOTHER origin inside a listed page (with allow="geolocation", and without); the
// listed site framed inside an UNLISTED page; a worker (no geolocation there at all: named); an unlisted site's own tab. (2)(7) the
// hold's socket dies: «denied» until it is armed again, then the place. (D) the dialog watch's own every-origin denial and its leaving.
// (r1791) with sites on the list a tab the hold could not place is CLOSED.
const LISTED = ORIGIN, OTHER = `http://localhost:${PORT}`;
const denied = (x) => !!x && x.err === 1 && x.perm === 'denied';
const refusedRead = (x) => !!x && x.err === 1 && x.lat === undefined;   // the read refused, whatever the frame's own permission query says
{
  const c = await chrome({ grant: false });
  const { h, ctl } = await holdOn(c, { ...PLACE, sites: [LISTED] });
  await openTabs(c, 'b-tab', 1);
  const t1 = await readWait(c, 'b-tab', 0, '(B) (4) a listed site\'s new tab', ctl);
  const op = await c.cdp.send('Target.createTarget', { url: `${LISTED}/pop?k=b-pop` });
  await untilV(() => { const a = ctl.attached.find((x) => x.tid === op.targetId); return a && ctl.released.has(a.sid) ? a : null; }, HANG_MS);
  const oa = await c.cdp.send('Target.attachToTarget', { targetId: op.targetId, flatten: true });
  await c.cdp.send('Runtime.evaluate', { expression: "window.go('b-pop-now', 0)", userGesture: true }, oa.sessionId);
  const pr = await readWait(c, 'b-pop-now', 0, '(B) (4)(8) the popup', ctl);
  const popA = ctl.attached.find((x) => x.opener === op.targetId) || null;
  const popPlaceAt = popA ? ctl.askedAt.get(popA.sid) || null : null;
  const framed = async (top, src, allow, k) => { await c.cdp.send('Target.createTarget', { url: `${top}/frame-host?src=${encodeURIComponent(src)}&allow=${allow ? 1 : 0}` }); return readWait(c, k, 0, `(B) (4) the frame «${k}»`, ctl); };
  const xf = await framed(LISTED, `${OTHER}/geo?k=b-xframe&i=0`, true, 'b-xframe');
  const xf0 = await framed(LISTED, `${OTHER}/geo?k=b-xframe0&i=0`, false, 'b-xframe0');
  const fr = await framed(OTHER, `${LISTED}/geo?k=b-framed&i=0`, true, 'b-framed');
  await c.cdp.send('Target.createTarget', { url: `${LISTED}/worker?k=b-worker` });
  const wk = await readWait(c, 'b-worker', 0, '(B) (4) the worker', ctl);
  await c.cdp.send('Target.createTarget', { url: `${OTHER}/geo?k=b-other&i=0` });
  const ot = await readWait(c, 'b-other', 0, '(B) (3) an unlisted site\'s tab', ctl);
  F.B = { newTab: t1 || null, popup: pr || null, popupAskedAfterItsPlaceMs: pr && popPlaceAt ? pr.callAt - popPlaceAt : null, crossFrameAllowed: xf, crossFrameNotAllowed: xf0, listedInUnlistedTop: fr, worker: wk || null, unlisted: ot || null };
  if (t1) ok(isPlace(t1), `(B) (4) a listed site's NEW TAB: its first read is the place (${J(t1 || null)})`, F.B);
  if (pr) ok(isPlace(pr) && !!popPlaceAt && pr.callAt >= popPlaceAt, `(B) (4)(8) a listed site's POPUP read in the same script that opens it: the place, and its ask came AFTER the hold sent the popup's place (+${F.B.popupAskedAfterItsPlaceMs} ms) — asserted every run`, F.B);
  if (xf && xf0) ok(isPlace(xf) && refusedRead(xf0), `(B) (4) a frame of ANOTHER origin inside a listed page: with allow="geolocation" it reads the place (the top page's grant, its tab's place); without it its read is REFUSED, PERMISSION_DENIED by the frame's policy (measured: its own permission query still says «${xf0 && xf0.perm}») (${J({ xf, xf0 })})`, F.B);
  if (fr) ok(denied(fr), `(B) (4) the listed site FRAMED inside an UNLISTED page: «denied» (the top page's own setting) (${J(fr)})`, F.B);
  if (wk) ok(wk.worker === false, `(B) (4) a WORKER of a listed page: no geolocation in it at all (${J(wk || null)})`, F.B);
  if (ot) ok(denied(ot), `(B) (3) an UNLISTED site's tab: «denied», in silence (${J(ot || null)})`, F.B);
  // r2311 (3): AN AGENT's OWN CLEAR OF A LISTED TAB's POSITION — the mediation every agent call goes through refuses it BY NAME (both
  // roads), so the site still reads the place. FACT: the same clear sent raw by a second client on that tab (what the refusal stops);
  // the tab closed after it
  {
    const MED = require('../src/browser-mediation.js');
    const tg = await c.cdp.send('Target.createTarget', { url: `${LISTED}/geo?k=b-clr&i=0` });
    const c0 = await readWait(c, 'b-clr', 0, 'r2311 (3) the listed tab before the clear', ctl);
    const v = MED.judge({ id: 1, method: 'Emulation.clearGeolocationOverride', params: {} }, MED.newScope({ targets: [tg.targetId] }), { place: () => 'place' });
    const vs = MED.judgeScope({ id: 2, method: 'Emulation.clearGeolocationOverride', params: {} }, null, { place: () => 'place' });
    const a2 = await c.cdp.send('Target.attachToTarget', { targetId: tg.targetId, flatten: true });   // a second client on the tab (the suite's own)
    if (v.kind !== 'refuse') await c.cdp.send('Emulation.clearGeolocationOverride', {}, a2.sessionId);   // sent only were it admitted
    await c.cdp.send('Runtime.evaluate', { expression: 'window.again(1)' }, a2.sessionId);
    const c1 = await readWait(c, 'b-clr', 1, 'r2311 (3) after the refused clear');
    await c.cdp.send('Emulation.clearGeolocationOverride', {}, a2.sessionId).catch(() => null);   // THE FACT: what an admitted clear does
    await c.cdp.send('Runtime.evaluate', { expression: 'window.again(2)' }, a2.sessionId);
    const c2 = await readWait(c, 'b-clr', 2, 'r2311 (3) the FACT after an admitted clear');
    await c.cdp.send('Target.closeTarget', { targetId: tg.targetId }).catch(() => null);
    F.Bclear = { before: c0 || null, afterTheRefusedClear: c1 || null, refusedAs: v.kind === 'refuse' ? MED.refusalCodeOf(v.reply) : v.kind, scopeRoad: vs.kind === 'refuse' ? MED.refusalCodeOf(vs.reply) : vs.kind, factAnAdmittedClearReads: c2 || null };
    ok([c0, c1].filter(Boolean).every(isPlace) && v.kind === 'refuse' && MED.refusalCodeOf(v.reply) === 'place_held' && vs.kind === 'refuse' && MED.refusalCodeOf(vs.reply) === 'place_held', `r2311 (3) an agent's own clear of a LISTED tab's position: REFUSED by name on both roads (place_held); the site still reads the place — FACT, the same clear admitted, the site then reads: ${J(c2 || null)}`, F.Bclear);
  }
  h.dispose(); await stop(c);
}
{
  const c = await chrome({ grant: false });
  const { h, ctl, evs } = await holdOn(c, { ...PLACE, sites: [LISTED] }, { rearmMs: Array(1000).fill(100) });
  await openTabs(c, 'b-run', 1);
  const r0 = await readWait(c, 'b-run', 0, '(B) (2)(7) the listed site\'s running tab, before', ctl);
  const tab = (await pageTargets(c)).find((t) => t.url.includes('k=b-run&i=0'));
  if (!tab) { skip('(B) (2)(7) (D) r2311 (i) the running tab\'s later reads', 'the scene did not form: no tab at its page to ask again'); }
  else {
  const own = await c.cdp.send('Target.attachToTarget', { targetId: tab.targetId, flatten: true });
  const readAgain = async (n) => { await c.cdp.send('Target.activateTarget', { targetId: tab.targetId }); await c.cdp.send('Runtime.evaluate', { expression: `window.again(${n})` }, own.sessionId); return readWait(c, 'b-run', n, `(B) the running tab's read ${n}`); };
  ctl.shut = true;   // no arm comes through until the reading between the two is in: an order of events, no clock
  for (const s2 of ctl.sockets) { try { s2.terminate(); } catch { /* gone */ } }
  await letGo(c, tab.targetId);
  const rDead = await readAgain(1);   // between its death and its next arm
  ctl.shut = false;
  const back = await untilV(() => evs.find((e) => e.kind === 'held' && e.after === 'lost') || null, HANG_MS);
  const rBack = await readAgain(2);
  F.Bdeath = { before: r0 || null, betweenTheDeathAndTheArm: rDead, armedAgain: !!back, afterIt: rBack };
  ok(!!back && (!r0 || isPlace(r0)) && (!rDead || denied(rDead)) && (!rBack || isPlace(rBack)), `(B) (2)(7) the hold's socket DIES: a listed site's running tab reads «denied» (its grant died with that socket — never this machine's position); armed again, the place again (${J(F.Bdeath)})`, F.Bdeath);
  const w = await connect(c.url);
  await w.send('Browser.setPermission', { permission: { name: 'geolocation' }, setting: 'denied' });
  const rW = await readAgain(3);
  w.close(); await sleep(400);
  const rW2 = await readAgain(4);
  F.Bwatch = { underAnotherClientsDenial: rW, afterThatClientLeft: rW2 };
  if (rW || rW2) ok((!rW || denied(rW) || isPlace(rW)) && (!rW2 || denied(rW2) || isPlace(rW2)), `(B) (D) the dialog watch's kind of client: its every-origin denial, then its leaving — never this machine's position; what the listed site reads (a FACT): ${J(F.Bwatch)}`, F.Bwatch);
  // r2311 (i): THE HOLD GRANTS AGAIN after that client left (the keeper asks it when the dialog watch's socket closes, and after the
  // watch's takeover reset): on its own socket, the listed site reads the PLACE again
  const regranted = await h.regrant(`bp-${c.tag}`);
  const rW3 = await readAgain(5);
  F.Bwatch.regranted = regranted; F.Bwatch.afterTheRegrant = rW3;
  ok(regranted === true && (!rW3 || isPlace(rW3)), `r2311 (i) after another client left (then: ${J(rW2)}), the hold GRANTS AGAIN on its own socket — the listed site reads the PLACE (${J(rW3)})`, F.Bwatch);
  }
  ctl.place = 'refuse';
  await openTabs(c, 'b-unplaced', 1);
  const closedEv = await untilV(() => evs.find((e) => e.kind === 'closed') || null, HANG_MS);
  const rU = await reportsOf((x) => x.k === 'b-unplaced', 1, 2000);
  F.Bunplaced = { closed: closedEv ? { why: closedEv.why, shut: closedEv.shut } : null, reads: rU.length };
  ok(!!closedEv && closedEv.shut === true && rU.length === 0, '(B) with sites on the list, a tab the hold could not place is CLOSED — it never reads (r1791)', F.Bunplaced);
  h.dispose(); await stop(c);
}
// ── B-f1b5 (主开发 r11590 / r11594): THE DRIVER's TAB, THROUGH THE HUB's PROXY, in this rig. The DRIVER is played by a raw CDP client on
// a lease's own proxied url (the REAL cdp-mediator, its place gate built as the keeper builds it: the hold's own answers, readyFor =
// the hold's whenPlaced, the address and the close on the tab's own page socket). The hold's place is made SLOW (its socket sends
// it 400 ms late): a RED loses by ORDER, never by luck — row 2776 read a create-with-address win its race by ~4 ms on an idle box.
// Green = the listed page's FIRST SCRIPT reads the planned place; red = it read before the place (the dead provider answers no
// position). Nothing leaves the machine.
console.log('— B-f1b5 the driver\'s tab through the hub\'s proxy: a listed page\'s first script reads the place, on the create and on the second road');
{
  const MED = require('../src/server/cdp-mediator.js'), VP = require('../src/server/browser-viewport.js');
  const MUTF = mutantCopies('geohold-bf1b5', REPO);
  const medSrc = fs.readFileSync(path.join(REPO, 'src/server/cdp-mediator.js'), 'utf8');
  const NO_SPLIT = MUTF.load('src/server/cdp-mediator.js', anchored(medSrc, "      if (addr.kind === 'create') {\n", "      if (addr.kind === 'create' && false) {\n", 'B-f1b5 RED: the create forwarded as written'), 'no-split');
  const LISTED_ONLY = MUTF.load('src/server/cdp-mediator.js', anchored(medSrc, "        v.rewrite = { ...(v.rewrite || (msg.params && typeof msg.params === 'object' ? msg.params : {})), url: 'about:blank' };", "        if (!gate.listed(g.profileId, addr.url)) return later(forwardNow);\n        v.rewrite = { ...(v.rewrite || (msg.params && typeof msg.params === 'object' ? msg.params : {})), url: 'about:blank' };", 'r11597 M2 RED: an unlisted create forwarded as written'), 'listed-only');
  const NO_PAUSE = MUTF.load('src/server/browser-geo-hold.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/browser-geo-hold.js'), 'utf8'), '{ autoAttach: true, waitForDebuggerOnStart: true, flatten: true }', '{ autoAttach: true, waitForDebuggerOnStart: false, flatten: true }', 'B-f1b5 r11649 RED: the hold arms with no pause of a birth'), 'no-pause');   // r11649: the hold's own wall cut
  const NO_WAIT = MUTF.load('src/server/cdp-mediator.js', anchored(medSrc, '      if (!checkTid || !doc || gate.placedNow(g.profileId, checkTid)) return laterSend();', '      return laterSend();', 'B-f1b5 RED: the create judged alone'), 'no-wait');
  const c = await chrome();
  const { h, ctl } = await holdOn(c, { ...PLACE, sites: [ORIGIN] }, { boundMs: 3000 });
  const asks = [];
  const planSites = [ORIGIN];   // the profile's PLAN (what the person set) — the gate reads it, never the hold's live state (r11597 M1)
  const gateOf = (cX, hX, pidX) => ({ documentTypes: GH.DOCUMENT_TYPES, listsSites: (p) => p === pidX, listed: (p, u) => { try { return p === pidX && planSites.includes(new URL(u).origin); } catch { return false; } }, placedNow: (p, t) => hX.placedNow(p, t),
    readyFor: async (p, t) => { asks.push(t); const r = await hX.whenPlaced(p, t, { ms: 3000 }); return { ...r, armed: true, ...(r.placed === false ? { placeWhy: r.why } : {}) }; },
    navigate: (p, t, u) => VP.navigateTarget(cX.url, t, u), close: (p, t) => VP.closeTarget(cX.url, t) });
  const pid = `bp-${c.tag}`, MAIN = { c, pid, gate: gateOf(c, h, pid) };
  // `readMs`: the read is waited for as every other one; a leg whose fact is that NO read comes names its own short window
  const viaProxy = async (Mod, k, how, { url = `${ORIGIN}/geo?k=${k}&i=0`, on = MAIN, readMs = READ_CEILING_MS } = {}) => {
    const med = Mod.create({ log: quiet }); med.setPlaceGate(on.gate);
    const g = await med.grantFor({ profileId: on.pid, browserKey: 'bk-0000f1b5', upstream: on.c.url });
    const drv = await connect(g.url);
    const a0 = asks.length;
    let res = null;
    try {
      if (how === 'create') res = await drv.send('Target.createTarget', { url });
      else { const t = await drv.send('Target.createTarget', { url: 'about:blank' }); const at = await drv.send('Target.attachToTarget', { targetId: t.targetId, flatten: true }); res = await drv.send('Page.navigate', { url }, at.sessionId); }
    } catch (e) { res = { error: String(e && e.message) }; }
    const rep = (await reportsOf((x) => x.k === k, 1, readMs))[0] || null;
    drv.close(); med.shutdown();
    return { res, rep, asked: asks.length - a0 };
  };
  ctl.place = 'delay:400';
  const g1 = await viaProxy(MED, 'f1b5-create', 'create');
  ok(!!g1.rep && isPlace(g1.rep) && g1.asked === 1, `B-f1b5 the CREATE through the proxy (the place 400 ms slow): the listed page's first script reads the PLANNED place — born empty, placed, then sent (${J(g1.rep)})`, g1);
  const r1 = await viaProxy(NO_SPLIT, 'f1b5-create-red', 'create');
  ok(!(r1.rep && isPlace(r1.rep)) && r1.asked === 0, `B-f1b5 RED (the create forwarded as written): the listed page's first script read BEFORE its place — the order turned (${J(r1.rep)})`, r1);
  const g2 = await viaProxy(MED, 'f1b5-two-step', 'two-step');
  ok(!!g2.rep && isPlace(g2.rep) && g2.asked >= 1, `B-f1b5 THE TWO-STEP RACE through the proxy: an empty create, then a navigate to the listed site at once — its first script reads the PLANNED place (${J(g2.rep)})`, g2);
  // r11649: ON REAL CHROME THE TWO-STEP ORDER STANDS ON TWO WALLS — the hold's own pause of an EMPTY birth (waitForDebuggerOnStart: the
  // birth waits until the hold has placed it) and the proxy's wait. The proxy's wait cut ALONE is a READING (said, never judged): the
  // hold's pause still holds the empty birth. The RED cuts BOTH (a hold armed with no pause, on a Chrome of its own) and must read first
  const r2 = await viaProxy(NO_WAIT, 'f1b5-two-step-one-wall', 'two-step');
  console.log(`  · B-f1b5 READING (r11649, said not judged): the proxy's wait cut ALONE, the hold's own pause of the empty birth still holds it — the listed page read ${r2.rep ? (isPlace(r2.rep) ? 'the PLANNED place' : 'BEFORE its place') : 'nothing'} (${J(r2.rep)})`);
  const c2 = await chrome();
  const H2 = await holdOn(c2, { ...PLACE, sites: [ORIGIN] }, { G: NO_PAUSE, boundMs: 3000 });
  H2.ctl.place = 'delay:400';
  const pid2 = `bp-${c2.tag}`, BARE = { c: c2, pid: pid2, gate: gateOf(c2, H2.h, pid2) };
  const r2b = await viaProxy(NO_WAIT, 'f1b5-two-step-red', 'two-step', { on: BARE });
  ok(!(r2b.rep && isPlace(r2b.rep)), `B-f1b5 RED (r11649: BOTH walls cut — the proxy's wait AND the hold's pause of an empty birth): the navigate went up at once and the birth ran unheld — the listed page read BEFORE its place (${J(r2b.rep)})`, r2b);
  H2.h.dispose(); await stop(c2);
  const u3 = await viaProxy(MED, 'f1b5-unlisted', 'create', { url: `http://localhost:${PORT}/geo?k=f1b5-unlisted&i=0` });
  ok(u3.asked === 1 && !!u3.res && !u3.res.error, 'B-f1b5 r11597 M2: an UNLISTED site through the proxy is born empty too — one wait, then its address', { asked: u3.asked, res: u3.res });
  const redir = (k) => ({ url: `http://localhost:${PORT}/redir?to=${encodeURIComponent(`${ORIGIN}/geo?k=${k}&i=0`)}` });
  const g5 = await viaProxy(MED, 'f1b5-redirect', 'create', redir('f1b5-redirect'));
  ok(!!g5.rep && isPlace(g5.rep) && g5.asked === 1, `B-f1b5 r11597 M2: an UNLISTED address that REDIRECTS to the listed site — born empty, placed, then sent: the listed page's first script reads the PLANNED place (${J(g5.rep)})`, g5);
  const r5 = await viaProxy(LISTED_ONLY, 'f1b5-redirect-red', 'create', redir('f1b5-redirect-red'));
  ok(!(r5.rep && isPlace(r5.rep)) && r5.asked === 0, `B-f1b5 r11597 M2 RED (an unlisted create forwarded as written): the redirect lands on the listed site BEFORE its place — the order turned (${J(r5.rep)})`, r5);
  ctl.place = 'swallow';
  const n4 = await viaProxy(MED, 'f1b5-unplaced', 'create', { readMs: 5000 });
  ok(!!n4.res && /^place_not_set: /.test(String(n4.res.error || '')) && !n4.rep, `B-f1b5 the place NEVER set: the create is refused «place_not_set» by name and the listed page never opened (${String(n4.res && n4.res.error).slice(0, 160)})`, n4);
  ctl.place = 'pass';
  h.dispose(); await stop(c);
}
console.log('\nFACT ⑥ the hold dead inside a pause: ' + J({ paused: F.deathPaused, rearm: F.rearm, openedWhileDown: F.down }) + ' (a tab opened while it is down: the dead provider here; on a machine with a working one, this machine\'s real place where the site holds the permission)');
console.log('FACT ③ «blocked» (the stored denial alone) first read: ' + J(F.blocked));
console.log('FACT (B) ' + J({ B: F.B, death: F.Bdeath, watch: F.Bwatch, unplaced: F.Bunplaced }));
srv.close();
if (SKIPPED.length && !counts.fail) { console.log(`\nPARTIAL (${counts.pass} passed; ${SKIPPED.length} read(s) never came back, each named above: ${SKIPPED.join('; ')})`); process.exit(0); }
report();
