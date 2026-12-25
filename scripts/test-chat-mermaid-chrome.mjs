#!/usr/bin/env node
// A MERMAID DIAGRAM DRAWS, WITH A REAL CHROME (lane chat-mermaid, 2.369.351 — the owner, about an Antigravity reply that
// carried a flowchart: 「能不能展示 flowchart？」). HEAVY: a scratch worktree hub (private HOME) + headless Chrome over raw
// CDP, zh, OUTBOUND BLOCKED (scratch.mjs's names rule: no name resolves but the hub's) and every request the page makes LOGGED.
//   ① a reply in a conversation's history with a 6-node flowchart ⇒ a `.chat-diagram` card INSIDE the message: an <svg> of
//     ≥ 6 node groups, its labels as text, no foreignObject / on* / foreign id, every CSS rule under the picture's scope;
//     the toolbar says 图 · 源码 · 复制 · 放大 · the first-render time measured
//   ② 源码 shows the source (the picture hidden), 图 brings it back · ③ 复制 copies the SOURCE · ④ 放大 opens a viewer
//     window over the picture (an <img> of it, zoom + pan) whose openSpec carries the source
//   ⑤ a broken diagram ⇒ the card shows the source BY ITSELF, 「渲染失败 · 第 3 行」 + mermaid's words, line 3 marked
//   ⑥ streaming: an OPEN fence stays a code block; the frame its fence closes draws it; the finished message keeps it;
//     an EDIT re-draws it
//   ⑦ THE XSS PROBE — a label `<img src=x onerror=…>`, click directives (javascript:, call), a javascript: link label and a
//     `%%{init}%%` turning HTML labels on: no on* attribute, no javascript:, no <a>, no foreignObject, no handler ran (a
//     window flag). CONTROLS: (a) the same label through marked.parse + raw insertion (a blank tab) carries the
//     attribute and RUNS; (b) the same diagram through mermaid WITHOUT the secure keys draws foreignObject; (c) a hostile
//     SVG through the real sanitizer vs DOMPurify's plain SVG profile (a blank tab): what each keeps
//   ⑧ the editor's Markdown preview of a .md with the same flowchart draws it · ⑨ the file viewer's markdown (by URL) too
//   ⑬ (r5721, the owner: «let the preview show pictures») the editor's Markdown preview of a .md naming local pictures —
//     beside it, in a parent folder, absolute, under the tilde — PAINTS each through /api/file/raw, sized to the pane (a 3000 px
//     wide one fits), a press opens the image viewer, a missing file and a non-picture each say why in place (no broken icon),
//     and nothing is asked at the page's own address · ⑭ the file viewer's markdown served by URL draws no picture from a disk
//     and says why · ⑮ the Doc window draws the tilde's picture (r5724: the one resolver) · ⑯ (r5721 unit two, 主开发 r5882)
//     a chat reply's pictures from the conversation's folder; a hub route or a text file named as a picture asks nothing;
//     12 a message (the 13th named, a press opens it); a peer's message draws none; a path growing across stream frames:
//     nothing while streaming, ONE request at the closed frame
//   ⑩ the light theme re-draws the cards light · ⑪ a diagram naming a picture on another host is NOT drawn and fetches
//     nothing · ⑫ every request the page made went to the hub (mermaid.js once, stamped ?v=) · zero CSP reports (scratch.mjs) but
//     ⑦'s own: a browser that reports a dropped inline handler (Chrome ≥ 156) files the probe's — expected by its payload,
//     and THE HUB'S VERDICT on it is the sanitizer's parse (kind sanitizer-parse, no notice, For you empty, Diagnostics'
//     sanitizer count +1); an older one files none
//   ⑰ more tags nobody closes than a text may have, and XML with no fence round it, as a person sees them: at a desk in English, on a phone in Chinese
// PNGs: $VS_UI_SHOTS_DIR (the kit's `--shots`) or $VIBESPACE_CMM_PNG_DIR /{chat-dark,chat-source,chat-failed,chat-light,editor-preview,zoom-window}.png, and ⑰'s {tags-under,tags-past,xml-no-fence}-<language>-<width>.png
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { freePorts, scratch, scratchHome, fixtureSid, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, evalInBlankTab, cspReportLines, takeProbeCspReport, probeVerdictFault, REPORTS_DROPPED_HANDLER, CHROME_STORE, CHROME_QUIET, chromeNames, anchored } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv, SOCKET_BASE_ENV } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts, and the name of the run's own socket folder
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the starts' own temp folder
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-chat-mermaid-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const J = JSON.stringify;
const ZH = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default; // ⑬ ⑭ read a refusal's words by the dictionary's value (r5841 (4))
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const PNG_DIR = process.env.VS_UI_SHOTS_DIR || process.env.VIBESPACE_CMM_PNG_DIR || null;
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const wt = scratch('cmm-chrome');
const fakeHome = scratchHome('cmm-home', fs);
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const NOW = Date.now(), DAY = 86400e3;
const SID = fixtureSid('c0a001');
const ORIGIN = `http://127.0.0.1:${PORT}`;

const FLOW = 'flowchart TD\n  A[Start] --> B{Is it?}\n  B -->|Yes| C[OK]\n  C --> D[Rethink]\n  D --> B\n  B ---->|No| E[End]\n  E --> F((Done))';
const LABELS = ['Start', 'Is it?', 'OK', 'Rethink', 'End', 'Done'];
const BAD = 'flowchart TD\n  A --> B\n  B --> [oops\n  C --> D';
const PROBE = '%%{init: {"flowchart": {"htmlLabels": true}, "htmlLabels": true, "securityLevel": "loose", "themeCSS": "body{display:none}"}}%%\nflowchart LR\n  A["<img src=x onerror=window.__pwned=1>"] --> B[b]\n  B --> C["<a href=\'javascript:window.__pwned=2\'>c</a>"]\n  click A "javascript:window.__pwned=3"\n  click B call alert(1)\n  click C href "javascript:window.__pwned=4"';
const PROBE_HANDLER = /onerror=([^>"]+)>/.exec(PROBE)[1]; // the label's handler — what a browser that reports a dropped one samples (⑫)
const PICTURE = 'flowchart LR\n  A@{ img: "https://pictures.example.invalid/x.png", label: "pic", pos: "t", w: 60, h: 60 } --> B[next]';
const fence = (code, lead = 'Here is the flow:') => `${lead}\n\n\`\`\`mermaid\n${code}\n\`\`\`\n\nThat is all.`;

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'scripts', 'docs']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const tBuild = Date.now();
try { execSync('npm run build:bundles', { cwd: wt, stdio: 'pipe' }); } catch (e) { console.error(String(e.stdout || '').split('\n').filter((l) => /✗|FAIL|rror/.test(l)).slice(0, 8).join('\n')); throw e; }
const MERMAID_JS = path.join(wt, 'public', 'mermaid.js');
check(`the build made public/mermaid.js (${Math.round((Date.now() - tBuild) / 1000)} s build)`, verdictOf(fs.existsSync(MERMAID_JS)));
const rawBytes = fs.statSync(MERMAID_JS).size, gzBytes = require('node:zlib').gzipSync(fs.readFileSync(MERMAID_JS), { level: 9 }).length;
console.log(`  · public/mermaid.js ${rawBytes} bytes raw · ${gzBytes} bytes gzip -9 · public/bundle.js ${fs.statSync(path.join(wt, 'public', 'bundle.js')).size} bytes`);
fs.writeFileSync(path.join(wt, 'public', 'vs-cmm-flow.md'), '# Flow\n\n' + fence(FLOW) + '\n');

// the conversation: a reply that carries the flowchart (the owner's Antigravity case, as a transcript)
const CWD = path.join(fakeHome, 'work', 'diagrams'); fs.mkdirSync(CWD, { recursive: true });
fs.writeFileSync(path.join(CWD, 'flow.md'), '# Flow\n\n' + fence(FLOW) + '\n');
// ⑬–⑮ (r5721): real PNG files of known sizes in four places a Markdown file names a picture by, plus a missing one and a text file
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
const pngOf = (w, h, [r, g, b]) => { const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; const row = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; } return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', require('node:zlib').deflateSync(Buffer.concat(Array(h).fill(row)))), chunk('IEND', Buffer.alloc(0))]); };
const PICS = { beside: path.join(CWD, 'pic.png'), parent: path.join(fakeHome, 'work', 'shots', 'b.png'), absolute: path.join(fakeHome, 'abs', 'c.png'), tilde: path.join(fakeHome, 'pics', 'd.png'), far: path.join(CWD, 'far.png') };
const PIC_SIZES = { beside: [3000, 24], parent: [120, 80], absolute: [90, 60], tilde: [64, 48], far: [50, 40] };
for (const [k, f] of Object.entries(PICS)) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, pngOf(...PIC_SIZES[k], [40, 160, 220])); }
fs.writeFileSync(path.join(CWD, 'notes.txt'), 'not a picture\n');
for (let i = 1; i <= 13; i++) { const f = path.join(CWD, 'many', `p${i}.png`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, pngOf(20, 20, [200, 60 + i * 10, 40])); } // ⑯ the cap
fs.mkdirSync(path.join(CWD, 'shots'), { recursive: true }); fs.writeFileSync(path.join(CWD, 'shots', 'grow.png'), pngOf(30, 20, [90, 200, 90])); // ⑯ the growing path
fs.writeFileSync(path.join(CWD, 'held-pic.png'), pngOf(64, 48, [220, 120, 40])); // ⑯ (r6161 (5)): a small picture whose request is held, measured before it loads
const PICS_MD = ['# A flow with its pictures', '', '![beside](pic.png)', '', '![parent](../shots/b.png)', '', `![absolute](${PICS.absolute})`, '', '![tilde](~/pics/d.png)', '', '![gone](gone.png)', '', '![text](notes.txt)', '',
  '![drive](C:\\shots\\a.png)', '', // r5841 (1): a Windows drive's picture (on this Linux machine: no such file — the words prove the road)
  ...Array.from({ length: 400 }, (_, i) => `Step ${i + 1} of the flow.\n`), '![far](far.png)', ''].join('\n'); // r5841 (2): a picture far below is asked for only once it comes into view
fs.writeFileSync(path.join(CWD, 'pics.md'), PICS_MD);
fs.writeFileSync(path.join(wt, 'public', 'vs-cmm-pics.md'), ['# Pictures by URL', '', '![beside](pic.png)', '', `![absolute](${PICS.absolute})`, ''].join('\n')); // ⑭: served by URL (no machine, no folder)
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const rec = (i, role, text) => JSON.stringify(role === 'user'
  ? { type: 'user', uuid: `u-cmm-${i}`, timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: SID, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: `a-cmm-${i}`, timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: SID, cwd: CWD, message: { role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 10 } } });
fs.writeFileSync(path.join(projDir, SID + '.jsonl'), [rec(1, 'user', 'Can you show the review flow as a flowchart?'), rec(2, 'assistant', fence(FLOW))].join('\n') + '\n');

// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the hub's base through THE ONE SCRUB (it drops the session names the suite cut by hand), TMPDIR this
// suite's own folder; the names the scrub keeps stay dropped inside the one function, each with its reason; THE LEG reads a copy
// built with every name the old code dropped PLANTED (an absence read that can fail on every runner)
const HUB_DROPPED = ['ANTHROPIC_API_KEY'];   // the vendor's key: a hub in a suite never holds a real one, and the scrub keeps it
const HUB_OLD_DROPS = ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'ANTHROPIC_API_KEY'];   // what the old hand cut dropped: each must be gone in the planted build
const baseOf = (plant = {}) => { const e = { ...driverEnv({ ...process.env, ...plant }), TMPDIR: SCRUB_TMP }; for (const k of HUB_DROPPED) delete e[k]; return e; };
const baseEnv = { ...baseOf() };
const plantedBase = baseOf(Object.fromEntries(HUB_OLD_DROPS.map((k) => [k, 'planted'])));
check('B-1279 hub slice C: the hub\'s base built on the one scrub from a copy with every name the old code dropped PLANTED drops each of them, names this suite\'s own TMPDIR and gains the run\'s own socket folder', HUB_OLD_DROPS.every((k) => !(k in plantedBase)) && plantedBase.TMPDIR === SCRUB_TMP && !!plantedBase[SOCKET_BASE_ENV], { left: HUB_OLD_DROPS.filter((k) => k in plantedBase), ownTmp: plantedBase.TMPDIR === SCRUB_TMP, socketFolder: !!plantedBase[SOCKET_BASE_ENV] });
const srvEnv = { ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
const srvLog = [];
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
const srvHeld = holdGroup(srv);
srv.stdout.on('data', (d) => srvLog.push(String(d))); srv.stderr.on('data', (d) => srvLog.push(String(d)));
// OUTBOUND BLOCKED: no host name resolves but the hub's own address (a diagram that reaches out fails, never leaks)
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const client = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1280,900', chromeNames(), `--user-data-dir=${scratch('cmm-client')}`, 'about:blank'], { stdio: 'ignore', detached: true, env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const clientHeld = holdGroup(client);
// the end's answer is READ: an end not sent is a red by name (B-a2fc slice C)
const endHeld = (rec, what) => { const r = endGroup(rec); if (!r.ok) check(`END NOT SENT: SIGKILL to the group of ${what} — ${r.why}`, false, r); return r; };
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  endHeld(clientHeld, 'the browser');
  endHeld(srvHeld, 'the hub');
  for (const root of [wt, fakeHome]) { try { endRootedProcesses(root); } catch { } }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

// in-page helpers: the card's facts, the drawn-event log, the clipboard spy, the XSS flag stays unset
const PAGE = `(() => {
  window.__drawn = []; document.addEventListener('diagram-drawn', (e) => window.__drawn.push({ t: performance.now(), ok: e.detail.ok, ms: e.detail.ms }), true);
  try { const c = navigator.clipboard; if (c) c.writeText = (t) => { window.__copied = t; return Promise.resolve(); }; } catch {}
  window.__cardFacts = (card) => {
    if (!card) return null;
    const svg = card.querySelector('.chat-diagram-figure > svg'); const all = svg ? [svg, ...svg.querySelectorAll('*')] : []; const scope = svg ? svg.id : '';
    const rules = svg ? [...svg.querySelectorAll('style')].flatMap((s) => [...(s.sheet ? s.sheet.cssRules : [])]) : [];
    const r = card.getBoundingClientRect(), sr = svg ? svg.getBoundingClientRect() : null;
    const lines = [...card.querySelectorAll('.chat-diagram-line')].map((e) => e.textContent);
    return { state: card.dataset.diagram, view: card.dataset.view, theme: card.dataset.theme || '', svg: !!svg, scope,
      nodes: svg ? svg.querySelectorAll('g.mmd-node').length : 0, labels: svg ? [...svg.querySelectorAll('text')].map((t) => t.textContent.trim()).filter(Boolean) : [],
      fo: svg ? svg.querySelectorAll('foreignObject').length : 0, anchors: svg ? svg.querySelectorAll('a').length : 0,
      onAttrs: all.flatMap((e) => [...e.attributes].filter((a) => /^on/i.test(a.name)).map((a) => e.tagName + ' ' + a.name)),
      jsAttrs: all.flatMap((e) => [...e.attributes].filter((a) => /javascript:/i.test(a.value)).map((a) => e.tagName + ' ' + a.name)),
      idsOff: all.filter((e) => e.id && e.id !== scope && !e.id.startsWith(scope + '-') && !e.id.startsWith(scope + '_')).map((e) => e.id).slice(0, 5),
      rules: rules.length, rulesOff: rules.filter((x) => x.type !== 1 || !String(x.selectorText).startsWith('#' + scope)).map((x) => String(x.selectorText || x.cssText).slice(0, 60)).slice(0, 5),
      classesOff: all.flatMap((e) => [...e.classList].filter((c) => !c.startsWith('mmd-'))).slice(0, 5),
      figVisible: !!card.querySelector('.chat-diagram-figure').offsetParent, srcVisible: !!card.querySelector('pre.chat-diagram-source').offsetParent,
      lines, err: card.querySelector('.chat-diagram-error').hidden ? '' : card.querySelector('.chat-diagram-error').textContent,
      bad: [...card.querySelectorAll('.chat-diagram-line-bad')].map((e) => e.textContent),
      btns: [...card.querySelectorAll('.chat-diagram-bar button')].map((b) => b.textContent),
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, svgSize: sr ? { w: Math.round(sr.width), h: Math.round(sr.height) } : null };
  };
})();`;

try {
  const up = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`${ORIGIN}/api/home`); return 'up'; }, 120000, 250);
  check('the scratch hub answers (private HOME)', up === 'up', srvLog.join('').slice(-600));
  if (up !== 'up') throw new Error('no server');
  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map(); const pageErrors = []; const requests = [], asked = []; // asked: { url, method } (r5841 (2): the head of a failed picture)
  cdp.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Network.requestWillBeSent') { requests.push(m.params.request.url); asked.push({ url: m.params.request.url, method: m.params.request.method }); }
  });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const at = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
  const sess = at.result.sessionId; const S = (m, p) => send(m, p, sess);
  await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable');
  await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'zh'); localStorage.setItem('theme', 'dark'); } catch {}` });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: PAGE });
  await S('Page.navigate', { url: `${ORIGIN}/` });
  const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : undefined; };
  const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.sidebar) && !document.getElementById('loading-screen')"), 60000, 300);
  check('the app is up (zh, dark)', !!ready);
  const shot = async (f, clip) => { if (!PNG_DIR) return null; const r = await S('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { x: Math.max(0, clip.x - 8), y: Math.max(0, clip.y - 8), width: clip.w + 16, height: clip.h + 16, scale: 1 } } : {}) }); if (!r.result) return null; fs.mkdirSync(PNG_DIR, { recursive: true }); const out = path.join(PNG_DIR, f); fs.writeFileSync(out, Buffer.from(r.result.data, 'base64')); return out; };
  const press = async (sel) => {
    const r = await ev(`(() => { const e = ${sel}; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    if (!r || r.__err) return false;
    for (const type of ['mousePressed', 'mouseReleased']) await S('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
    return true;
  };
  const WIN = `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.backendSessionId === ${JSON.stringify(SID)} && w._openSpec.action === 'viewSession')`;
  const VIEW = `app.sessions.get((${WIN}).id)`;
  const cardIn = (msgSel) => `(() => { const w = ${WIN}; const m = w && w.element.querySelector(${JSON.stringify(msgSel)}); return m ? m.querySelector('.chat-diagram') : null; })()`;
  const facts = (cardExpr) => ev(`window.__cardFacts(${cardExpr})`);
  const liveMsg = (id, text, status = 'complete') => `(${VIEW}._onCreateMessage({ id: ${JSON.stringify(id)}, role: 'assistant', status: ${JSON.stringify(status)}, content: [{ type: 'text', text: ${JSON.stringify(text)} }], ts: Date.now() }), true)`;
  const msgSel = (id) => `[data-msg-id="${id}"]`;

  // ════ ① the history ════
  console.log('── ① a reply in the history carries the flowchart ──');
  await ev(`(app.wm.windows.forEach((w) => app.wm.closeWindow(w.id)), window.__t0 = performance.now(), app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(CWD)}, 'Diagrams', { backend: 'claude', backendSessionId: ${JSON.stringify(SID)} }), true)`);
  await until(() => ev(`!!(${WIN})`), 20000);
  await ev(`(() => { const w = ${WIN}; if (w && !w.isMaximized) app.wm.toggleMaximize(w.id); return true; })()`);
  const HIST = `(() => { const w = ${WIN}; return w ? [...w.element.querySelectorAll('.chat-msg .chat-text .chat-diagram')][0] || null : null; })()`;
  const f1 = await until(async () => { const f = await facts(HIST); return f && f.state === 'ok' ? f : null; }, 60000);
  check('the reply\'s fence is a .chat-diagram card INSIDE the message (.chat-msg .chat-text), drawn', !!f1, await facts(HIST));
  check(`an <svg> of ≥ 6 node groups (${f1 && f1.nodes}) with every label as text`, !!f1 && f1.nodes >= 6 && verdictOf(LABELS.every((l) => f1.labels.includes(l))), f1 && { nodes: f1.nodes, labels: f1.labels });
  check('no foreignObject, no on* attribute, no javascript:, no <a> in the picture', !!f1 && f1.fo === 0 && !f1.onAttrs.length && !f1.jsAttrs.length && f1.anchors === 0, f1);
  check(`every id is the picture's own scope (${f1 && f1.scope}), every class mmd-, every CSS rule (${f1 && f1.rules}) starts at #scope`, !!f1 && gateOf(/^vsd/.test(f1.scope)) && !f1.idsOff.length && !f1.classesOff.length && f1.rules > 10 && !f1.rulesOff.length, f1 && { idsOff: f1.idsOff, classesOff: f1.classesOff, rulesOff: f1.rulesOff, rules: f1.rules });
  check('the toolbar says 图 · 源码 · 复制 · 放大, the picture is shown and the source hidden', !!f1 && JSON.stringify(f1.btns) === '["图","源码","复制","放大"]' && f1.view === 'diagram' && gateOf(f1.figVisible) && !f1.srcVisible, f1 && { btns: f1.btns, view: f1.view });
  check('the dark page draws the dark diagram, at a readable size', !!f1 && f1.theme === 'dark' && gateOf(f1.svgSize) && f1.svgSize.w >= 200 && f1.svgSize.h >= 400, f1 && { theme: f1.theme, svgSize: f1.svgSize });
  const timing = await ev(`(() => { const d = window.__drawn[0]; const res = performance.getEntriesByType('resource').filter((e) => /\\/mermaid\\.js/.test(e.name)); return { first: d ? Math.round(d.t - window.__t0) : null, renderMs: d ? d.ms : null, res: res.map((e) => ({ name: e.name.replace(location.origin, ''), ms: Math.round(e.duration), transfer: e.transferSize, body: e.encodedBodySize, decoded: e.decodedBodySize })) }; })()`);
  console.log(`  · first render: ${timing && timing.first} ms from opening the conversation to the drawn card (mermaid.js fetch ${timing && timing.res[0] && timing.res[0].ms} ms, its first render ${timing && timing.renderMs} ms incl. initialize) · ${JSON.stringify(timing && timing.res)}`);
  check('the library came from THIS origin, stamped ?v=<mtime> (index.html\'s link), once', !!timing && timing.res.length === 1 && verdictOf(/^\/mermaid\.js\?v=\d+$/.test(timing.res[0].name)), timing);
  if (f1) await shot('chat-dark.png', f1.rect);

  // ════ ② 源码 / 图 ════
  console.log('── ② 源码 shows the source ──');
  await press(`${HIST}.querySelector('[data-v="source"]')`);
  const f2 = await until(async () => { const f = await facts(HIST); return f && f.view === 'source' ? f : null; }, 5000);
  check('源码: the source shows, the picture hides', !!f2 && gateOf(f2.srcVisible) && !f2.figVisible, f2);
  check('the source shown is the diagram as written', !!f2 && f2.lines.join('\n') === FLOW, f2 && f2.lines);
  if (f2) await shot('chat-source.png', f2.rect);
  await press(`${HIST}.querySelector('[data-v="diagram"]')`);
  const f2b = await until(async () => { const f = await facts(HIST); return f && f.view === 'diagram' ? f : null; }, 5000);
  check('图 brings the picture back', !!f2b && gateOf(f2b.figVisible) && !f2b.srcVisible, f2b);

  // ════ ③ 复制 ════
  console.log('── ③ 复制 copies the source ──');
  await press(`${HIST}.querySelector('.chat-diagram-copy')`);
  const copied = await until(() => ev('window.__copied || null'), 5000);
  check('复制 put the diagram\'s SOURCE on the clipboard', copied === FLOW, copied);
  const copiedWord = await until(() => ev(`(() => { const b = ${HIST}.querySelector('.chat-diagram-copy'); return b && b.textContent === '已复制' ? b.textContent : null; })()`), 3000, 100);
  check('the button says 已复制 for a moment', copiedWord === '已复制', copiedWord);

  // ════ ④ 放大 ════
  console.log('── ④ 放大 opens the picture at full size ──');
  await press(`${HIST}.querySelector('.chat-diagram-zoom')`);
  const ZW = `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.action === 'openDiagram')`;
  const zoom = await until(() => ev(`(() => { const w = ${ZW}; const img = w && w.element.querySelector('.file-viewer-diagram img.media-image'); if (!img || !img.complete || !img.naturalWidth) return null;
    return { type: w.type, code: w._openSpec.code, src: img.src.slice(0, 5), nw: img.naturalWidth, nh: img.naturalHeight, tools: [...w.element.querySelectorAll('.media-toolbar button')].map((b) => b.textContent), rect: (() => { const r = w.element.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() }; })()`), 20000);
  check('a viewer window shows the picture as an image (blob:, natural size ≥ the drawn one) with zoom + pan tools', !!zoom && zoom.type === 'viewer' && zoom.src === 'blob:' && zoom.nw >= 230 && zoom.nh >= 600 && gateOf(zoom.tools.includes('+')) && verdictOf(zoom.tools.includes('1:1')), zoom);
  check('its openSpec carries the SOURCE (a reload / another client re-draws it through the one door)', !!zoom && zoom.code === FLOW);
  if (zoom) await shot('zoom-window.png', zoom.rect);
  await ev(`(() => { const w = ${ZW}; if (w) app.wm.closeWindow(w.id); return true; })()`);

  // ════ ⑤ the failure ════
  console.log('── ⑤ a broken diagram shows its source and the line ──');
  await ev(liveMsg('cmm-bad', fence(BAD, 'This one is broken:')));
  const f5 = await until(async () => { const f = await facts(cardIn(msgSel('cmm-bad'))); return f && f.state === 'failed' ? f : null; }, 30000);
  check('the card did not draw — it shows the SOURCE by itself (no picture, no bomb)', !!f5 && f5.view === 'source' && gateOf(f5.srcVisible) && !f5.figVisible && !f5.svg, f5);
  check('it says 「渲染失败 · 第 3 行」 + mermaid\'s own words', !!f5 && gateOf(/^渲染失败 · 第 3 行 — Parse error on line 3/.test(f5.err)) && verdictOf(/Expecting/.test(f5.err)), f5 && f5.err);
  check('line 3 of the source is the marked one', !!f5 && JSON.stringify(f5.bad) === JSON.stringify(['  B --> [oops']) && f5.lines.join('\n') === BAD, f5 && f5.bad);
  if (f5) await shot('chat-failed.png', f5.rect);

  // ════ ⑥ streaming + edit ════
  console.log('── ⑥ streaming: an open fence stays code; the frame it closes draws it; an edit re-draws ──');
  const OPEN = 'Drawing it now:\n\n```mermaid\nflowchart LR\n  A[Plan] --> B[Build]';
  await ev(liveMsg('cmm-stream', OPEN, 'streaming'));
  await ev(`(${VIEW}._onEditMessage('cmm-stream', { content: [{ type: 'text', text: ${JSON.stringify(OPEN + '\n  B --> C[Ship]')} }] }), true)`);
  const open6 = await until(() => ev(`(() => { const w = ${WIN}; const m = w && w.element.querySelector('${msgSel('cmm-stream')}'); if (!m) return null; const pre = m.querySelector('pre[data-fence-open]'); return pre && /Ship/.test(pre.textContent) ? { card: !!m.querySelector('.chat-diagram'), pre: true } : null; })()`), 5000, 100);
  check('mid-stream, the OPEN fence is a code block (marked data-fence-open), no card', !!open6 && gateOf(open6.pre) && !open6.card, open6);
  const CLOSED = OPEN + '\n  B --> C[Ship]\n```\n\nStill typing';
  await ev(`(${VIEW}._onEditMessage('cmm-stream', { content: [{ type: 'text', text: ${JSON.stringify(CLOSED)} }] }), true)`);
  const f6 = await until(async () => { const f = await facts(cardIn(msgSel('cmm-stream'))); return f && f.state === 'ok' ? f : null; }, 30000);
  check('the frame the fence closes in draws it — while the reply is still streaming', !!f6 && gateOf(['Plan', 'Build', 'Ship'].every((l) => f6.labels.includes(l))) && (await ev(`${VIEW}._messages.find((m) => m.id === 'cmm-stream').status`)) === 'streaming', f6);
  await ev(`(${VIEW}._onEditMessage('cmm-stream', { status: 'complete', content: [{ type: 'text', text: ${JSON.stringify(CLOSED.replace('Still typing', 'Done.'))} }] }), true)`);
  const f6b = await until(async () => { const f = await facts(cardIn(msgSel('cmm-stream'))); return f && f.state === 'ok' && f.labels.includes('Ship') ? f : null; }, 15000);
  check('the finished message keeps the diagram', !!f6b);
  await ev(`(${VIEW}._onEditMessage('cmm-stream', { status: 'complete', content: [{ type: 'text', text: ${JSON.stringify(CLOSED.replace('C[Ship]', 'C[Release]').replace('Still typing', 'Edited.'))} }] }), true)`);
  const f6c = await until(async () => { const f = await facts(cardIn(msgSel('cmm-stream'))); return f && f.state === 'ok' && f.labels.includes('Release') ? f : null; }, 15000);
  check('an EDIT of the message re-draws the diagram (Ship → Release)', !!f6c && !f6c.labels.includes('Ship'), f6c || await facts(cardIn(msgSel('cmm-stream'))));

  // ════ ⑦ the XSS probe ════
  console.log('── ⑦ the XSS probe ──');
  await ev('(window.__pwned = undefined, true)');
  const cspBefore = await ev("fetch('/api/csp-reports').then((r) => r.json())"); // the count Diagnostics shows, before the probe (⑫)
  await ev(liveMsg('cmm-xss', fence(PROBE, 'A hostile one:')));
  const f7 = await until(async () => { const f = await facts(cardIn(msgSel('cmm-xss'))); return f && f.state !== 'loading' ? f : null; }, 30000);
  await sleep(800);
  const pwned = await ev('window.__pwned === undefined ? null : window.__pwned');
  check('the probe draws (3 nodes) and its hostile label survives as TEXT (mermaid\'s strict pass already shows `<img src="x">` without its handler; no element of it exists)', !!f7 && f7.state === 'ok' && f7.nodes === 3 && gateOf(f7.labels.some((l) => /^<img src="x">$/.test(l))) && (await ev(`!${cardIn(msgSel('cmm-xss'))}.querySelector('img, foreignObject, a, script')`)) === true, f7);
  check('no on* attribute, no javascript: value, no <a>, no foreignObject (the %%{init}%% htmlLabels door stayed shut)', !!f7 && !f7.onAttrs.length && !f7.jsAttrs.length && f7.anchors === 0 && f7.fo === 0, f7);
  check('no handler ran (window.__pwned never set) and the page is still visible (themeCSS body{display:none} refused)', pwned === null && (await ev('getComputedStyle(document.body).display')) !== 'none', pwned);
  // CONTROL (a): the same label through marked.parse + RAW insertion carries the attribute and runs (a blank tab — no app CSP)
  const { marked } = require(path.join(repo, 'node_modules', 'marked'));
  const rawHtml = marked.parse('<img src=x onerror="window.__pwned=1"> and <a href="javascript:window.__pwned=2">c</a>');
  const ctlA = await evalInBlankTab(CDP_PORT, `(async () => { const d = document.createElement('div'); d.innerHTML = ${JSON.stringify(rawHtml)}; document.body.appendChild(d); await new Promise((r) => setTimeout(r, 400)); return { onerror: d.querySelectorAll('[onerror]').length, js: d.querySelectorAll('a[href^="javascript:"]').length, ran: window.__pwned === 1 }; })()`);
  check('CONTROL (a): the same label through marked.parse + raw insertion CARRIES onerror + a javascript: link, and the handler RAN — the test can see it', !!ctlA && ctlA.onerror === 1 && ctlA.js === 1 && ctlA.ran === true, ctlA);
  // CONTROL (b): mermaid WITHOUT the secure keys lets the diagram's own directive turn HTML labels on
  const ctlB = await ev(`(async () => { const m = (await import(new URL(document.querySelector('link[rel="vs-lazy-bundle"]').getAttribute('href'), location.origin).href)).default;
    m.initialize({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false, flowchart: { htmlLabels: false }, suppressErrorRendering: true });
    const r = await m.render('vsdcontrolb1', ${JSON.stringify(PROBE)}); return { fo: (r.svg.match(/<foreignObject/g) || []).length }; })()`);
  check('CONTROL (b): the same diagram through mermaid WITHOUT the secure keys draws foreignObject (HTML labels) — the secure list is what shut it', !!ctlB && ctlB.fo >= 1, ctlB);
  // CONTROL (c): a hostile SVG through the REAL sanitizer (safe-html.js, bundled here) vs DOMPurify's plain SVG profile
  const esbuild = require(path.join(repo, 'node_modules', 'esbuild'));
  const SAFE_JS = esbuild.buildSync({ stdin: { contents: "export { sanitizeDiagramSvg } from './src/lib/safe-html.js'; export { default as DOMPurify } from 'dompurify';", resolveDir: wt, loader: 'js' }, bundle: true, format: 'iife', globalName: '__SAFE', platform: 'browser', write: false, logLevel: 'error' }).outputFiles[0].text;
  const SC = 'vsdfixture01';
  const HOSTILE = `<svg id="${SC}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" onload="window.__pwned=10"><style>#${SC} .node rect{fill:#333;stroke:#999} body{display:none} #${SC} ~ *{color:red} @font-face{font-family:x;src:url(https://example.invalid/f.woff)} #${SC} .a{fill:url(https://example.invalid/p.svg#g)} #${SC} .b{fill:url(#grad)} @keyframes spin{to{opacity:0}}</style>`
    + '<defs><linearGradient id="grad"><stop offset="0" stop-color="#fff"/></linearGradient><marker id="' + SC + '_arrow"/></defs>'
    + '<g class="node chat-agent-view-btn" id="actor0" data-id="x" tabindex="0" onclick="window.__pwned=11"><rect width="10" height="10" style="fill:#f00;background:url(https://example.invalid/s.png)"/><text>Start label</text></g>'
    + '<a href="javascript:window.__pwned=12"><text>link label</text></a>'
    + '<foreignObject width="50" height="20"><div xmlns="http://www.w3.org/1999/xhtml"><img src="x" onerror="window.__pwned=13"/>html label</div></foreignObject>'
    + '<image href="https://example.invalid/i.png" width="10" height="10"/><use href="https://example.invalid/u.svg#a"/><animate attributeName="href" to="javascript:window.__pwned=14"/><set attributeName="onclick" to="window.__pwned=15"/>'
    + `<path d="M0 0L10 10" marker-end="url(#${SC}_arrow)" stroke="url(#grad)"/><script>window.__pwned=16</script></svg>`;
  const ctlC = await evalInBlankTab(CDP_PORT, `(async () => { ${SAFE_JS}
    const judge = (html) => { const d = document.createElement('div'); d.innerHTML = html; document.body.appendChild(d); const svg = d.querySelector('svg'); const all = svg ? [svg, ...svg.querySelectorAll('*')] : [];
      const style = svg && svg.querySelector('style') ? svg.querySelector('style').textContent : '';
      const out = { tags: [...new Set(all.map((e) => e.tagName))].sort(), on: all.flatMap((e) => [...e.attributes].filter((a) => /^on/i.test(a.name)).map((a) => a.name)), js: /javascript:/i.test(d.innerHTML), external: /example\\.invalid/.test(d.innerHTML),
        bodyRule: /body\\s*\\{/.test(style), sibling: /~/.test(style), fontFace: /@font-face/.test(style), keyframes: /@keyframes/.test(style), ruleKept: style.includes('#${SC} .mmd-node rect'), gradRef: style.includes('url(#${SC}-grad)'),
        ids: all.map((e) => e.id).filter(Boolean), cls: (svg && svg.querySelector('g') || {}).className && svg.querySelector('g').className.baseVal, dataId: !!(svg && svg.querySelector('[data-id]')), tab: !!(svg && svg.querySelector('[tabindex]')),
        rectStyle: (svg && svg.querySelector('rect') || { getAttribute: () => '' }).getAttribute('style'), stroke: (svg && svg.querySelector('path') || { getAttribute: () => '' }).getAttribute('stroke'), marker: (svg && svg.querySelector('path') || { getAttribute: () => '' }).getAttribute('marker-end'),
        texts: svg ? [...svg.querySelectorAll('text')].map((t) => t.textContent) : [], html: /html label/.test(d.textContent) };
      d.remove(); return out; };
    const mine = judge(__SAFE.sanitizeDiagramSvg(${JSON.stringify(HOSTILE)}, '${SC}'));
    const plain = judge(__SAFE.DOMPurify(window).sanitize(${JSON.stringify(HOSTILE)}, { USE_PROFILES: { svg: true, svgFilters: true } }));
    await new Promise((r) => setTimeout(r, 300));
    return { mine, plain, ran: window.__pwned === undefined ? null : window.__pwned }; })()`);
  const mine = ctlC && ctlC.mine, plain = ctlC && ctlC.plain;
  check('the wall keeps the picture: its labels as text, the scoped rule (classes mmd-), the gradient and marker references re-pointed', !!mine && JSON.stringify(mine.texts) === '["Start label","link label"]' && gateOf(mine.ruleKept) && gateOf(mine.gradRef) && mine.stroke === `url(#${SC}-grad)` && mine.marker === `url(#${SC}_arrow)` && mine.cls === 'mmd-node mmd-chat-agent-view-btn', mine);
  check('…and drops every door: no on*, no javascript:, nothing from example.invalid, no foreignObject / a / image / use / animate / set / script, no data-id, no tabindex', !!mine && !mine.on.length && !mine.js && !mine.external && !mine.tags.some((x) => /^(foreignObject|a|image|use|animate|set|script)$/i.test(x)) && !mine.dataId && !mine.tab && !mine.html, mine);
  check('…its CSS: no body rule, no sibling selector, no @font-face / @keyframes; ids scoped (actor0 → scope-actor0, grad → scope-grad); style= keeps fill, loses the url()', !!mine && !mine.bodyRule && !mine.sibling && !mine.fontFace && !mine.keyframes && gateOf(mine.ids.includes(`${SC}-actor0`)) && gateOf(mine.ids.includes(`${SC}-grad`)) && gateOf(mine.ids.includes(SC)) && gateOf(/fill/.test(mine.rectStyle || '')) && !/url/.test(mine.rectStyle || ''), mine);
  check('CONTROL (c): DOMPurify\'s plain SVG profile KEEPS the body rule, the off-picture url()s, the product class and the bare ids — the hooks and the config are the wall', !!plain && gateOf(plain.bodyRule) && gateOf(plain.external) && gateOf(/chat-agent-view-btn/.test(plain.cls || '')) && gateOf(plain.ids.includes('actor0')) && verdictOf(plain.dataId), plain);
  check('no handler ran in the control tab either (the sanitizers parse inertly)', !!ctlC && ctlC.ran === null, ctlC && ctlC.ran);

  // ════ ⑦c FORMATTING TAGS NOBODY CLOSES (row B-45c9; safe-html.js `fewOpen`) — this browser is the judge of what it opens anew ════
  {
    const FEW_JS = esbuild.buildSync({ stdin: { contents: "export { fewOpen, OPEN_SUM, sanitizeHtml } from './src/lib/safe-html.js';", resolveDir: wt, loader: 'js' }, bundle: true, format: 'iife', globalName: '__FEW', platform: 'browser', write: false, logLevel: 'error' }).outputFiles[0].text;
    // Some eighteen thousand documents in all, and a slow machine is a good many times slower than a quick one: so they are asked for in parts, each in a tab of its own, and what each took is said
    const WORDS = `const TAIL = '<div class="tail">x</div>'.repeat(12), page = (html) => new DOMParser().parseFromString(html, 'text/html'), behind = (html, what) => { const d = page('<article>' + html + '</xmp></template></article>' + TAIL), t = d.querySelectorAll('.tail').length; return t ? d.querySelectorAll(what).length / t : null; }, anew = (html) => behind(html, '.tail *:not(a)'), links = (html) => behind(html, '.tail a');   // null: something in it took the blocks behind it for words. Links by themselves: a browser opens one of them anew, and one more for each time that eight blocks stood open inside one as the next began
      const OUTLIVES = '<svg><font><foreignObject><span></font><font><nobr><span><nobr></nobr></span></nobr></font>';   // the first font is the drawing's and stays open past its end; the second one's end is taken for it
      const PIECES = ['</b>', '</b>', '</i>', '</a>', '</font>', '<b>', '<i>', '</p>', '<p>', '<div>', '</div>', '<h3>', '</h3>', '<ul><li>', '</li></ul>', '<blockquote>', '</blockquote>', '<section>', '</section>', '<table><tr><td>', '</td></tr></table>', '<table>', '</table>', '<tr>', '<td></b></td>', '<caption>', '</caption>', '<textarea></b></textarea>', '<title></b></title>', '<xmp></b></xmp>', '<style></b></style>', '<script></b></scr' + 'ipt>', '<select></b></select>',
        '<!-- </b> -->', '<!-- </b> --!>', '<!x </b>', '</1 </b>', '<? </b> ?>', '</>', '<i "></i>', '<i t="</b>">', "<i t='</b>'>", '<i t=</b>', '<i ="></b>', '<i a = "></b>">', '<i a"b></i>', '<i/></i>', '<b/>', '<svg></b></svg>', '<svg><title></b></title></svg>', '<svg><g>', '</g></svg>', '<svg><![CDATA[</b>]]></svg>', '<math><mi></b></mi></math>', '<button></b></button>', '<template></b></template>', '<iframe></b></iframe>', '<noembed></b></noembed>', '<noscript></b></noscript>', '<object>', '</object>', '<marquee>', '</marquee>', '<applet></b></applet>',
        '<Thing>', '</Thing>', '<span>', '</span>', '<br>', '<img src>', '<nobr>', '</nobr>', '<form>', '</form>', '<fieldset>', '</fieldset>', '<details><summary>', '</summary></details>', '<dialog>', '</dialog>', '<ruby><rt></b></rt></ruby>', '<center>', '</center>', 'w',
        '<!-- <b t=" -->', '<!-->', '<!--->', '<!---->', '<!-- -- > -->', '<title><b t="</title>', '<textarea><b t="</textarea>', '<style><b t="</style>', '<title></title t="<b t=">', '<svg><![CDATA[><b t="]]>', '<svg><style><b t="</style>', '<select><iframe><b t="</iframe>', '<script><!--<script></scr' + 'ipt><b t="--></scr' + 'ipt>', '"', '">', '<', 'b>', '<![CDATA[><b t="]]>', '<!doctype "><b t=">', '<div>'.repeat(9), '</div>'.repeat(9), '<template><col>', '</template>', '<xmp>', '</xmp>', '</stri\u212ae>', '<b/></b>', '<svg><a>', '<svg><font>', '<math><mi>', '</p>w', '<foreignObject>', '</foreignObject>', '<desc>', '<mi>', '</mi>', '<svg><font><foreignObject><span>', '<math><a><mi><span>', '<svg><desc>', '<annotation-xml encoding=text/html>', '<form><object></form></object></form>', '<form><table></form></table></form>', '<!-- x -->', '<nobr><span><nobr></nobr></span></nobr>', '<ul>', '<li>', '</li>', '<h2>', '</h2>'];
      const SURE = ['<b>w</b>', '<b x=K>w</b>', '<i><b>w</b></i>', '<a x=K>w</a>', '<a><a>w</a></a>', '<nobr><nobr>w</nobr></nobr>', '<strike x=K><span>w</strike>', '<b><b><b>w</b></b></b>', '<font x=K><Thing><q>w</q></font>', '<b><b><i><b>w</b></i></b></b>', '<a x=K>w<br>w<img src=i></a>', '<a x=K><div><h3>t</h3><p>w</p></div></a>', '<b x=K><ul><li>w</li></ul></b>', '<font x=K><p>w</p></font>', '<font x=K><nobr><span><nobr></nobr></span></nobr></font>', '<nobr x=K><section><nobr>w</nobr></section></nobr>', '<i x=K><h4><h5>w</h5></h4></i>'];   // what is taken for closed
      let k = 0; const draw = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; }, NAMES = ['b', 'b', 'i', 'font', 'a', 'code', 'u', 'nobr'];
      const of3 = (all) => Array.from({ length: 1 + draw(3) }, () => all[draw(all.length)]), made = (h) => page(h).querySelectorAll('*').length;`;
    const MIXES = `const mixes = Array.from({ length: 250 }, () => { const few = of3(PIECES), sure = of3(SURE); return Array.from({ length: 90 }, () => [() => '<' + NAMES[draw(NAMES.length)] + (draw(4) ? ' x=' + ++k : '') + '>', () => few[draw(few.length)], () => sure[draw(sure.length)].replace('K', () => ++k)][draw(3)]()).join(''); });
      const raw = mixes.map(anew), rawLinks = Math.max(...mixes.map(links)), now = [0, 5].map((may) => { const few = mixes.map((s) => __FEW.fewOpen(s, may)), left = few.map(anew), most = Math.max(...left); return { may, most, links: Math.max(...few.map(links)), both: Math.max(...few.map((h, i) => left[i] + links(h))), read: left.filter((x) => x !== null).length, worst: most > may ? mixes[left.indexOf(most)].slice(0, 900) : '' }; });
      return { now, rawLinks, over: raw.filter((x) => x > 5).length, most: Math.max(...raw) };`;
    const LEFT_OPEN = `const words = (h) => page(h).body.textContent, LEFT = '<div>' + Array.from({ length: 2000 }, (_, i) => '<b x=' + i + '>w').join('') + '</div>' + '<div>x</div>'.repeat(500), kept = __FEW.fewOpen(LEFT), t0 = performance.now(), safe = __FEW.sanitizeHtml(LEFT), ms = Math.round(performance.now() - t0);
      const steps = (n, one = '') => '<a x=f>' + Array.from({ length: 40 }, (_, i) => 'w' + (one || '<div>').repeat(n) + '<a x=' + i + '>' + (one ? '' : '</div>'.repeat(n))).join('');
      return { outlives: [OUTLIVES, __FEW.fewOpen(OUTLIVES, 0)].map(anew), steps: [steps(8), steps(7), steps(8, '<form><object></form></object></form>')].map((h) => [h, __FEW.fewOpen(h, 5)].map(links).join(' → ')), made: made(kept), sum: __FEW.OPEN_SUM, tags: LEFT.split('<').length, stay: kept.split('<b x=').length - 1, ms, words: words(kept).replace(/<b x=[0-9]+>/g, '') === 'w'.repeat(2000) + 'x'.repeat(500), safe: safe.length > 0 };`;   // (as it was written it is a million elements: no browser is asked for that)
    const CLOSED = `const BLOCKS = ['p', 'div', 'h3', 'h5', 'section', 'ul', 'li', 'blockquote', 'span', 'q'], TAGS = ['b', 'i', 'u', 'code', 'font', 's', 'strong', 'small'], nest = (d) => Array.from({ length: 1 + draw(4) }, () => { const r = draw(5), n = r < 3 ? TAGS[draw(TAGS.length)] : BLOCKS[draw(BLOCKS.length)]; return !d || !r ? 'w' : ('<' + n + (r === 1 ? ' x=' + ++k : '') + '>' + nest(d - 1) + '</' + n + '>').repeat(r === 4 ? 1 + draw(6) : 1); }).join('');
      const more = (h) => page(h).querySelectorAll(TAGS.join()).length - (h.match(new RegExp('<(' + TAGS.join('|') + ')[ >]', 'g')) || []).length, nests = Array.from({ length: 125 }, () => nest(5)), linked = nests.map((h, i) => i % 2 ? h.replaceAll('<small', '<a').replaceAll('</small', '</a') : h.replaceAll('<s>', '<nobr>').replaceAll('<s x', '<nobr x').replaceAll('</s>', '</nobr>')), linkTags = (h) => (h.match(/<(a|nobr)[ >]/g) || []).length, bounded = linked.map((h) => __FEW.fewOpen(h, 0, 40)), closed = { raw: Math.max(...nests.map(more)), now: Math.max(...nests.map((h) => more(__FEW.fewOpen(h, 0, 40)))), linked: Math.max(...bounded.map((h) => more(h) - 8 * linkTags(h))), linkedAsRead: Math.max(...bounded.map(more)), whole: nests.filter((h) => __FEW.fewOpen(h, 0) === h).length };
      return closed;`;   // closed ones, opened anew by the blocks before their end
    const TWICE = (k) => `const T = ['b', 'big', 'code', 'em', 'font', 'i', 's', 'small', 'strike', 'strong', 'tt', 'u'].flatMap((t) => [t, t, t]), O = T.map((t) => '<' + t + '>').join(''), C = [...T].reverse().map((t) => '</' + t + '>').join(''), round = (a, z) => a + O + '<div>x</div>'.repeat(6000) + C + z, ends = (a, m, z) => '<q>'.repeat(4000) + O + a + '<q>'.repeat(4000) + m + '</q>w'.repeat(4000) + z + C;
      const h = [() => round('<p>', '</p>'), () => ends('<p>', '<div></div>', '</p>'), () => ends('<a>', '<a></a>', '</a>'), () => round('<p><object>', '</object></p>')][${k}](), d = document.createElement('div'), t0 = performance.now(); d.innerHTML = __FEW.sanitizeHtml(h); const ms = Math.round(performance.now() - t0);
      return { ms, raw: made(h), safe: d.querySelectorAll('*').length, most: 2 * h.split('<').length + __FEW.OPEN_SUM + Math.max(__FEW.OPEN_SUM, 2 * h.split('<').length) };`;   // …and as a page gets them: read, cleaned and read again (the cleaning takes the object away and keeps what is in it)
    const took = [], ask = async (name, seed, what) => {
      const t0 = Date.now();
      try { return await evalInBlankTab(CDP_PORT, `(async () => { ${FEW_JS}\n let seed = ${seed}; ${WORDS}\n ${what} })()`, { ms: 90000 }); } catch (e) { throw new Error(`${name}, question ${seed}: ${e.message}; before it ${JSON.stringify(took)}`); } finally { took.push([name, Date.now() - t0]); }
    };
    const parts = async (name, n, what) => { const all = []; for (let i = 0; i < n; i++) all.push(await ask(name, 7 + i, typeof what === 'function' ? what(i) : what)); return all; };
    const mixes = await parts('mixtures', 12, MIXES), nests = await parts('closed ones', 6, CLOSED), twice = await parts('as a page gets them', 4, TWICE), few = { ...await ask('two thousand', 7, LEFT_OPEN), twice };
    const most = (all, k) => Math.max(...all.map((x) => x[k])), sum = (all, k) => all.reduce((n, x) => n + x[k], 0);
    few.now = [0, 1].map((at) => { const all = mixes.map((m) => m.now[at]); return { may: all[0].may, most: most(all, 'most'), links: most(all, 'links'), both: most(all, 'both'), read: sum(all, 'read'), worst: (all.find((x) => x.worst) || {}).worst || '' }; }); few.over = sum(mixes, 'over'); few.most = most(mixes, 'most'); few.rawLinks = most(mixes, 'rawLinks');
    few.closed = Object.fromEntries(['raw', 'now', 'linked', 'linkedAsRead'].map((k) => [k, most(nests, k)])); few.closed.whole = sum(nests, 'whole');
    console.log(`  (⑦c: ${took.length} questions, ${Math.round(took.reduce((n, x) => n + x[1], 0) / 1000)} s; ${JSON.stringify(took)})`);
    check(`formatting tags nobody closes: in 3 000 mixtures of tags with those that count as closed, where ${few?.now?.map((r) => r.may).join(' and ')} others may stay, this browser opens at most ${few?.now?.map((r) => r.most).join(' and ')} anew in each block behind them, and of the links nobody closes ${few?.now?.map((r) => r.links).join(' and ')} (up to ${few?.rawLinks} as they were written; forty with eight blocks open inside each ${few?.steps?.[0]}, with seven ${few?.steps?.[1]}, with eight forms whose end inside an object did nothing ${few?.steps?.[2]}); as they were written more than five in ${few?.over} of them, up to ${few?.most}; an end that is taken for a drawing's own: ${few?.outlives?.join(', now ')}`, !!few && few.now.every((r) => r.most <= r.may && r.links <= Math.max(1, r.may) && r.both <= r.may + 1 && r.read > 2000) && few.rawLinks > 1 && few.steps.join() === '41 → 5,1 → 1,41 → 5' && few.outlives.join() === '1,0' && few.now[1].most > 0 && few.over > 500, few);
    // (`raw` > 40: more than the forty that may be, which is what the rule is for. How far over it they come hangs on the draws alone: fifteen hundred of one seed went over two hundred, these 750 of six seeds come to 72)
    check(`closed ones that stand around blocks: in 750 mixtures, each tag closed in its order, where forty may be opened anew, at most ${few?.closed?.now} are (where some are links ${few?.closed?.linkedAsRead}: a link that begins inside another ends that one and what stands in it is opened anew, eight elements a link; without those ${few?.closed?.linked}); as they were written up to ${few?.closed?.raw}, and at the sum of any text ${few?.closed?.whole} stay as they are; thirty-six around six thousand blocks, around four thousand plain elements behind a block, and behind a second link, and with an object that the cleaning takes away, as a page gets them: ${few?.twice?.map((r) => r.safe).join(', ')} elements (at most ${few?.twice?.map((r) => r.most).join(', ')}) in ${few?.twice?.map((r) => r.ms).join(', ')} ms, as they were written ${few?.twice?.slice(0, 3).map((r) => r.raw).join(', ')}`, !!few && few.closed.now <= 40 && few.closed.linked <= 40 && few.closed.raw > 40 && few.closed.whole > 500 && few.twice.every((r) => r.safe > 6000 && r.safe <= r.most) && few.twice.slice(0, 3).every((r) => r.raw > r.most), few);
    check(`…two thousand before five hundred blocks: ${few?.stay} stay, ${few?.made} elements are made (at most ${few?.sum} more than the ${few?.tags} tags there are), every word is there; read and cleaned in ${few?.ms} ms`, !!few && few.stay === Math.floor(few.sum / few.tags) && few.made < few.sum + few.tags && few.words === true && few.safe === true, few);
  }

  // ════ ⑦d WHAT A REFUSED ELEMENT HOLDS (row B-e95a; safe-html.js `insideOut`): moved out, not copied, and the text is the one DOMPurify makes by itself ════
  {
    const OUT_SRC = fs.readFileSync(path.join(wt, 'src/lib/safe-html.js'), 'utf8');
    const bundleOf = (src) => esbuild.buildSync({ stdin: { contents: src + "\nexport { default as DOMPurify } from 'dompurify';", resolveDir: path.join(wt, 'src/lib'), loader: 'js' }, bundle: true, format: 'iife', globalName: '__OUT', platform: 'browser', write: false, logLevel: 'error' }).outputFiles[0].text;
    // every element and word that is copied is counted, by the very function DOMPurify takes, and every one that is moved (a copy stands nowhere yet as it is laid down); `doors` reads a text anew (as a body: a style in front would stand in the head) and names each element that has no place here, on-handler, script's address or refused word in it, whatever DOMPurify says; `plain` is DOMPurify with all of ours but the step; a document that is read into answers for one of its words as a picture of that name makes it do in some browsers
    const COUNTED = (src, seed) => `let copied = 0, moved = 0; const all = (n) => { const w = document.createTreeWalker(n); let k = 1; while (w.nextNode()) k++; return k; }, own = Node.prototype.cloneNode; Node.prototype.cloneNode = function (deep) { const c = own.call(this, deep); copied += deep ? all(c) : 1; return c; };
      const lay = Node.prototype.insertBefore, stands = Object.getOwnPropertyDescriptor(Node.prototype, 'parentNode').get; Node.prototype.insertBefore = function (one, next) { if (stands.call(one)) moved += all(one); return lay.call(this, one, next); };
      const asDoc = DOMParser.prototype.parseFromString; DOMParser.prototype.parseFromString = function (...a) { return Object.defineProperty(asDoc.apply(this, a), 'createTreeWalker', { value: null }); };
      const given = (h) => [...asDoc.call(new DOMParser(), h, 'text/html').querySelectorAll('button, fieldset, input, object, output, select, textarea')].some((f) => f.form && !Node.prototype.contains.call(f.form, f) && !f.hasAttribute('form'));
      ${bundleOf(src)}
      const plain = __OUT.DOMPurify(window); plain.addHook('uponSanitizeAttribute', __OUT.onAttribute); plain.addHook('afterSanitizeAttributes', __OUT.afterAttributes); plain.setConfig(__OUT.SAFE_HTML_CONFIG);
      let allowed = {}; plain.addHook('uponSanitizeElement', (_, it) => { allowed = it.allowedTags; });
      const words = Element.prototype.getAttributeNames, doors = (text) => [...asDoc.call(new DOMParser(), '<body>' + text, 'text/html').querySelectorAll('body *')].filter((e) => !allowed[e.localName] || __OUT.FORBID_TAGS.includes(e.localName) || words.call(e).some((a) => /^on/.test(a) || __OUT.FORBID_ATTR.includes(a) || /^\\s*javascript:/i.test(Element.prototype.getAttribute.call(e, a)))).map((e) => '<' + e.localName + ' ' + words.call(e).join(' ') + '>');
      const priced = (say, h) => { copied = moved = 0; const t0 = performance.now(); let text; try { text = say(h); } catch (e) { text = 'threw ' + e.message; } return { text, copied, moved, ms: Math.round(performance.now() - t0) }; }, asPlain = (h) => plain.sanitize(__OUT.fewOpen(h));
      let seed = ${seed}; const draw = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };`;
    const PRICE = `return [['XML', '<config>\\n' + Array.from({ length: 1500 }, (_, i) => '  <item key="k' + i + '"/>\\n').join('') + '</config>'], ['labels', '<label>w '.repeat(1500)], ['closed', ('<Row><Cell>a</Cell><Cell><b>b</b></Cell></Row>').repeat(700)], ['forms', '<form><x></form>'.repeat(300) + '<i></i>'.repeat(2000)], ['by turns', '<x><div>'.repeat(750)]].map(([name, h]) => { const now = priced(__OUT.sanitizeHtml, h), was = priced(asPlain, h); return { name, tags: h.split('<').length, now: now.copied, moved: now.moved, was: was.copied, ms: now.ms, wasMs: was.ms, same: now.text === was.text, words: now.text.length }; });`;
    const SAME = `const PIECES = ['<Item/>', '<Item/>\\n', '<item x=1>', '</item>', '<x-card>', '</x-card>', '<form>', '</form>', '<input name=nodeName>', '<input name=firstElementChild>', '<input name=parentNode>', '<input name=childNodes>', '<input name=ownerDocument>', '<input name=nextSibling>', '<input name=insertBefore>', '<input name=replaceChildren>', '<form id=f>', '<input form=f name=nodeName>', '<form><input name=firstElementChild><input name=firstElementChild>&lt;b&gt;</form>', '<select><option>o<b>k</b></option><selectedcontent></selectedcontent></select>', '<select><option>o</option><selectedcontent></selectedcontent></select>', '<img name=createTreeWalker src=x>', '<label>', '</label>', '<button>', '</button>', '<select><option>o</select>', '<fieldset><legend>l</legend>', '</fieldset>', '<desc>', '</desc>', '<mi>w<item>g</item></mi>', '<annotation-xml>', '</annotation-xml>', '<title>t</title>', '<svg><g>w</g></svg>', '<svg><foreignObject><item>', '</foreignObject></svg>', '<math><mi>w</mi></math>', '<!-- c -->', '<!-- <b> -->', '<? pi ?>', '<xmp><i></xmp>', '<noscript><i>n</i></noscript>', '<template><item>t</item></template>', '<object>', '</object>', '<slot>', '</slot>', '<b>', '</b>', '<p>', '</p>', '<div style="top:0">', '</div>', '<table><tr><td>', '</td></tr></table>', '<table><thead><tr><th>h</th></tr></thead>', '<colgroup><col>', '<a href=#x>', '<a href="https://x.test/">', '</a>', '<img src=x>', '<img src="https://x.test/a.png">', '<h3 id=k class=z>', '</h3>', '<item>&lt;b&gt;</item>', '<item><!-- c -->&lt;b&gt;</item>', '<item>&lt;b&gt;<b>k</b></item>', '<item>&lt;b&gt;<label></label></item>', '<code class="language-js ut-x">', '</code>', '<audio><source src=x>w</audio>', '<video>', '</video>', '<ul><li>', '</li></ul>', 'w', ' \\n', '<item>'.repeat(4), '</item>'.repeat(3),
        '<img src=x onerror=alert(1)>', '<item onclick=alert(1)>', '<item onclick=alert(1)>w</item>', '<a href="javascript:alert(1)">', '<iframe srcdoc="&lt;b&gt;"></iframe>', '<style>b{}</style>', '<script>s()</scr' + 'ipt>', '<textarea>t</textarea>', '<details open ontoggle=alert(1)>', '</details>'];
      const mixes = Array.from({ length: 1500 }, () => { const few = Array.from({ length: 2 + draw(8) }, () => PIECES[draw(PIECES.length)]); return Array.from({ length: 3 + draw(30) }, () => few[draw(few.length)]).join(''); }), read = mixes.map((h) => { const now = priced(__OUT.sanitizeHtml, h), was = priced(asPlain, h); return { h, now: now.text, was: was.text, fewer: now.copied < was.copied, more: now.copied + now.moved > was.copied, given: given(h), doors: doors(now.text) }; }), off = read.filter((r) => r.now !== r.was && (!r.given || /^threw /.test(r.now)));
      return { off: off.length, given: read.filter((r) => r.given).length, fewer: read.filter((r) => r.fewer).length, more: read.filter((r) => r.more && !r.given).length, bad: read.filter((r) => r.doors.length).length, door: (read.find((r) => r.doors.length) || { doors: [] }).doors.slice(0, 5), plain: doors('<style></style><item onclick=x>w</item><a href=" javascript:x">w</a><b style="top:0">w</b><i>w</i>').length, words: read.filter((r) => r.was.length > 20).length, first: off.length ? { h: off[0].h.slice(0, 600), now: off[0].now.slice(0, 400), was: off[0].was.slice(0, 400) } : null };`;
    const t7d = Date.now(), asks = (src, what, seed = 7) => evalInBlankTab(CDP_PORT, `(async () => { ${COUNTED(src, seed)}\n ${what} })()`, { ms: 90000 });
    const price = await asks(OUT_SRC, PRICE), same = []; for (const seed of [7, 8, 9]) same.push(await asks(OUT_SRC, SAME, seed));
    const DETAILS = `const d = '<details name="a" open><summary>s</summary>w</details>', h = '<item>' + d + '</item>'; return { now: priced(__OUT.sanitizeHtml, h).text, was: priced(asPlain, h).text, bare: priced(asPlain, d).text, shuts: 'name' in HTMLDetailsElement.prototype, theirs: ['<x><div><div><form><i></i>words</div><input name=nodeName></div></x>', '<x><div><div><form><!--c-->&lt;b&gt;</div><input name=firstElementChild></div></x>'].map((f) => ({ given: given(f), now: priced(__OUT.sanitizeHtml, f).text, was: priced(asPlain, f).text })) };`, one = await asks(OUT_SRC, DETAILS);
    const [xml, labels, closed, forms, turns] = price, sumOf = (k) => same.reduce((n, x) => n + x[k], 0);
    check(`XML with no fence round it: of ${xml?.tags} elements, each inside the one before, ${xml?.now} parts are copied in ${xml?.ms} ms (DOMPurify by itself ${xml?.was}, ${xml?.wasMs} ms); labels ${labels?.now} (${labels?.was}); closed rows ${closed?.now} (${closed?.was}); forms, each inside the one before, ${forms?.now} in ${forms?.ms} ms (${forms?.was}, ${forms?.wasMs} ms); the text is the same in each`, price.length === 5 && price.every((r) => r.same && r.words > 1000 && r.now <= r.tags) && [xml, labels, forms, turns].every((r) => r.was > 100 * (r.now + 1)), price);
    check(`…what is moved is counted too: each part once where refused elements stand in a row (XML ${xml?.moved}, labels ${labels?.moved}, closed rows ${closed?.moved}); once a level, and never more than DOMPurify would copy, where they stand by turns with others (${turns?.moved} of ${turns?.was}, ${turns?.ms} ms) or are forms (${forms?.moved} of ${forms?.was})`, [xml, labels, closed].every((r) => r.moved > 0 && r.moved <= 3 * r.tags) && [forms, turns].every((r) => r.moved > 0 && r.moved <= r.was), price);
    check(`…and in 4 500 mixtures of what is refused, what goes with all it holds, what stays, and forms and pictures whose names answer for them: ${sumOf('off')} differ from DOMPurify's own text, letter for letter (${sumOf('given')} not judged, where the parser gives a form a field that does not stand in it); ${sumOf('fewer')} of them take fewer copies, and ${sumOf('more')} cost more with what is moved counted in`, sumOf('off') === 0 && sumOf('given') < 1500 && sumOf('fewer') > 1000 && sumOf('more') === 0 && sumOf('words') > 2000, same);
    check(`…and read anew, none of the 4 500 holds an element that has no place here, an on-handler, a script's address, a frame's text or a style (${sumOf('bad')}; the ones not judged by the letter are read too, and the reader names four of five in a text that has them, a style in front of all too)`, sumOf('bad') === 0 && same.every((x) => x.plain === 4), same);
    check(`a copy differs in two things. A <details> that stands open and has a name stays open in a refused element, as it does in none; ${one?.shuts ? 'the copy DOMPurify makes is shut by its original' : 'this browser shuts none'}`, !!one && one.now === one.bare && / open/.test(one.now) && / open/.test(one.was) === !one.shuts, one);
    const theirForm = !!one && one.theirs.some((f) => f.given);   // the standard has it so; not every browser does
    check(`…and a field the parser gave to a form it does not stand in goes on answering for it: ${theirForm ? 'that form goes with its words, or keeps words that DOMPurify\'s copy loses' : 'this browser gives a form none, and the text is the one DOMPurify makes'}; nothing but words either way`, !!one && one.theirs.every((f) => f.given === theirForm && !/<(?:form|x)[ >]/.test(f.now) && (theirForm || f.now === f.was)) && (!theirForm || JSON.stringify(one.theirs.map((f) => [f.now, f.was].map((x) => /words|&lt;b&gt;/.test(x)))) === '[[false,true],[true,false]]'), one && one.theirs);
    const RED = [
      ['with no such step', "  p.addHook('uponSanitizeElement', insideOut);\n", '', PRICE, (r) => r[0].now === r[0].was && r[0].same],
      ['by what is not allowed alone', '(FORBIDDEN.has(name) || !allowed[name])', '!allowed[name]', PRICE, (r) => r[1].now === r[1].was && r[0].now === xml.now],
      ['a form left to it', 'if (!holdsMore(node, allowedTags)) return;', 'if (node instanceof HTMLFormElement || !holdsMore(node, allowedTags)) return;', PRICE, (r) => r[3].now > 1000 * (forms.now + 1) && r[0].now === xml.now],
      ['a form inside not left for its own turn', '!(at instanceof HTMLFormElement) && ', '', SAME, (r) => r.off > 0],
      ['a form asked for the next one by its own field', 'next = own.next.call(node)', 'next = node.nextSibling', SAME, (r) => r.off > 0 && /^threw /.test(r.first.now)],
      ['a form asked by its own field', 'own.home.call(node)', 'node.ownerDocument', SAME, (r) => r.off > 0 && /^threw /.test(r.first.now)],
      ['the text\'s document asked by its own word', 'Document.prototype.createTreeWalker.call(own.home.call(node), node)', 'own.home.call(node).createTreeWalker(node)', SAME, (r) => r.off > 0 && /^threw /.test(r.first.now)],
      ['a form two of whose fields answer taken apart', 'if (!(node.firstElementChild instanceof Node) && /<[/\\w!]/', 'if (false && /<[/\\w!]/', SAME, (r) => r.off > 0 && !/^threw /.test(r.first.now)],
      ['what goes with all it holds kept', ' && !INSIDE_GOES.has(name);', ';', SAME, (r) => r.off > 0],
      ['words alone taken out too', '!own.child.call(node)', '!node.firstChild', SAME, (r) => r.off > 0 && !/^threw /.test(r.first.now)],
      ['laid down in front of it, where DOMPurify has been and looks no more', 'Node.prototype.insertBefore.call(parent, one, next)', 'Node.prototype.insertBefore.call(parent, one, node)', SAME, (r) => r.bad > 0 && r.off > 0],
      ['a form asked for its parent by its own field', 'parent = own.parent.call(node)', 'parent = node.parentNode', SAME, (r) => r.off > 0],
      ['one level at a time', '    if (!(at instanceof HTMLFormElement) && holdsMore(at, allowedTags)) { at = walk.firstChild(); continue; }\n', '', PRICE, (r) => r[0].moved > 100 * xml.moved && r[0].now === xml.now && r[0].same],
    ];
    for (const [name, from, to, what, red] of RED) { const r = await asks(anchored(OUT_SRC, from, to, name), what); check(`RED (${name}): ${JSON.stringify(Array.isArray(r) ? r.map((x) => [x.now, x.moved]) : r && { off: r.off, bad: r.bad, door: r.door, first: r.first }).slice(0, 300)}`, red(r), r); }
    console.log(`  (⑦d: ${Math.round((Date.now() - t7d) / 1000)} s)`);
  }

  // ════ ⑧ the editor's preview ════
  console.log('── ⑧ the editor\'s Markdown preview ──');
  await ev(`(app.openEditor(${JSON.stringify(path.join(CWD, 'flow.md'))}, 'flow.md'), true)`);
  const EW = `[...app.wm.windows.values()].find((w) => w.type === 'editor' && w._filePath === ${JSON.stringify(path.join(CWD, 'flow.md'))})`;
  const prevBtn = await until(() => ev(`(() => { const w = ${EW}; const b = w && [...w.element.querySelectorAll('button')].find((x) => x.textContent === '预览' && x.style.display !== 'none'); return !!b; })()`), 20000);
  // lane file-preview-mount: the toggle is worded in the page's language now (the release drew the English «Preview» on a zh page)
  check('the editor opened the .md with its Preview button — «预览» on this zh page', !!prevBtn);
  await press(`[...(${EW}).element.querySelectorAll('button')].find((x) => x.textContent === '预览')`);
  const EC = `(() => { const w = ${EW}; return w ? w.element.querySelector('.markdown-preview .chat-diagram') : null; })()`;
  const f8 = await until(async () => { const f = await facts(EC); return f && f.state === 'ok' ? f : null; }, 30000);
  check('the preview draws the same flowchart (≥ 6 nodes, every label) through the one door — no CDN script', !!f8 && f8.nodes >= 6 && gateOf(LABELS.every((l) => f8.labels.includes(l))) && !f8.onAttrs.length && f8.fo === 0, f8 || await facts(EC));
  if (f8) await shot('editor-preview.png', await ev(`(() => { const r = (${EW}).element.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })()`));
  await ev(`(() => { const w = ${EW}; if (w) app.wm.closeWindow(w.id); return true; })()`);

  // ════ ⑨ the file viewer ════
  console.log('── ⑨ the file viewer\'s markdown ──');
  await ev(`(app.openFile({ rawUrl: '/vs-cmm-flow.md', fileName: 'flow.md', title: 'flow.md' }), true)`);
  const FC = `(() => { const c = document.querySelector('.file-viewer-md .chat-diagram'); return c || null; })()`;
  const f9 = await until(async () => { const f = await facts(FC); return f && f.state === 'ok' ? f : null; }, 30000);
  check('the file viewer\'s markdown (a file served by URL) draws it too', !!f9 && f9.nodes >= 6, f9 || await facts(FC));
  await ev(`(() => { for (const w of [...app.wm.windows.values()]) if (w._openSpec && w._openSpec.action === 'openFile') app.wm.closeWindow(w.id); return true; })()`);

  // ════ ⑬ the editor's preview draws its local pictures (r5721) ════
  console.log('── ⑬ the editor\'s Markdown preview shows its pictures ──');
  const PMD = path.join(CWD, 'pics.md');
  const reqBefore = requests.length, askedBefore = asked.length;
  await ev(`(app.openEditor(${JSON.stringify(PMD)}, 'pics.md'), true)`);
  const PW = `[...app.wm.windows.values()].find((w) => w.type === 'editor' && w._filePath === ${JSON.stringify(PMD)})`;
  const pBtn = await until(() => ev(`(() => { const w = ${PW}; const b = w && [...w.element.querySelectorAll('button')].find((x) => x.textContent === '预览' && x.style.display !== 'none'); return !!b; })()`), 20000);
  if (pBtn) await press(`[...(${PW}).element.querySelectorAll('button')].find((x) => x.textContent === '预览')`);
  const picFacts = () => ev(`(() => { const w = ${PW}; const body = w && w.element.querySelector('.markdown-preview'); if (!body) return null;
    const imgs = [...body.querySelectorAll('img')].map((i) => ({ path: i.dataset.mdPath || '', local: i.classList.contains('md-local-img'), src: i.getAttribute('src') || '', complete: i.complete, nw: i.naturalWidth, nh: i.naturalHeight, w: Math.round(i.getBoundingClientRect().width) }));
    return { paneW: body.clientWidth, imgs, notes: [...body.querySelectorAll('.md-image-note')].map((n) => n.textContent) }; })()`);
  const f13 = await until(async () => { const f = await picFacts(); return f && f.imgs.filter((i) => i.local && i.complete && i.nw > 0).length >= 4 && f.notes.length >= 3 ? f : null; }, 30000);
  const got13 = f13 || await picFacts();
  const painted = (want) => got13 && got13.imgs.find((i) => i.local && i.path === want && i.complete && i.nw > 0);
  const want13 = { beside: path.join(CWD, 'pic.png'), parent: PICS.parent, absolute: PICS.absolute, tilde: '~/pics/d.png' };
  check('⑬ the preview PAINTS each local picture — beside the file, a parent folder, absolute, under the tilde — through /api/file/raw', !!got13 && gateOf(Object.values(want13).every((p) => painted(p))) && verdictOf(got13.imgs.filter((i) => i.local).every((i) => /^\/api\/file\/raw\?path=/.test(i.src))), got13);
  check('⑬ each at its own size, the 3000 px wide one SIZED TO THE PANE (never wider)', !!got13 && gateOf(painted(want13.beside)) && painted(want13.beside).nw === 3000 && painted(want13.beside).w <= got13.paneW && (painted(want13.parent) || {}).nw === 120 && (painted(want13.tilde) || {}).nw === 64, got13 && { paneW: got13.paneW, imgs: got13.imgs });
  const gone = path.join(CWD, 'gone.png'), txt = path.join(CWD, 'notes.txt');
  check('⑬ a missing file and a non-picture each SAY WHY in place (the path named) — no broken icon', !!got13 && gateOf(got13.notes.some((n) => n.includes(gone) && n.includes(ZH['no such file']))) && gateOf(got13.notes.some((n) => n.includes(txt) && n.includes(ZH['that file is not a picture']))) && !got13.imgs.some((i) => i.local && i.complete && i.nw === 0), got13 && got13.notes);
  // r5841 (1): the real road — marked writes «C:%5Cshots%5Ca.png», the one sanitizer sets it aside, the resolver reads a drive
  // path and the route is asked for it (this Linux machine has none: «no such file», the drive path named — never «it names no picture»)
  check('⑬ a Windows drive\'s picture reaches the resolver through the parser and the sanitizer — its note names «C:\\shots\\a.png» and the route\'s answer', !!got13 && gateOf(got13.notes.some((n) => n.includes('C:\\shots\\a.png') && n.includes(ZH['no such file']))) && !got13.notes.some((n) => n.includes(ZH['it names no picture'])), got13 && got13.notes);
  const raw13 = (name) => asked.slice(askedBefore).filter((r) => r.url.includes('/api/file/raw?path=') && decodeURIComponent(r.url).includes(name));
  const heads = { gone: raw13(gone), txt: raw13(txt) };
  check('⑬ a picture that failed is asked WHY by the HEAD of its address — one GET, one HEAD, never a second GET', verdictOf(['gone', 'txt'].every((k) => heads[k].filter((r) => r.method === 'GET').length === 1 && heads[k].filter((r) => r.method === 'HEAD').length === 1)), heads);
  const rel = requests.slice(reqBefore).filter((u) => /\/(pic\.png|gone\.png|notes\.txt)(\?|$)/.test(u) && !/\/api\/file\/raw\?/.test(u));
  check('⑬ nothing was asked at the page\'s own address (a local source is never written into markup)', rel.length === 0, rel);
  // r5841 (2): THE BOUNDS OF AN OPEN — the picture 400 paragraphs below is not asked for at the open; it is once it is in view
  await sleep(1500);
  const farAsked = () => asked.slice(askedBefore).filter((r) => r.url.includes('/api/file/raw?path=') && decodeURIComponent(r.url).includes(PICS.far));
  const farAtOpen = farAsked().length;
  await ev(`(() => { const i = (${PW}).element.querySelector('.markdown-preview img.md-local-img[data-md-path=${JSON.stringify(PICS.far).replace(/"/g, '\\"')}]'); if (i) i.scrollIntoView({ block: 'center' }); return !!i; })()`);
  const farPainted = await until(() => ev(`(() => { const i = (${PW}).element.querySelector('.markdown-preview img.md-local-img[data-md-path=${JSON.stringify(PICS.far).replace(/"/g, '\\"')}]'); return !!i && i.complete && i.naturalWidth === 50; })()`), 15000);
  check('⑬ a picture far below is asked for only when it comes into view (lazy) — none at the open, painted once scrolled to', farAtOpen === 0 && !!farPainted && farAsked().length >= 1, { farAtOpen, farPainted, asked: farAsked() });
  if (got13) await shot('editor-pictures.png', await ev(`(() => { const r = (${PW}).element.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })()`));
  await press(`(${PW}).element.querySelector('.markdown-preview img.md-local-img[data-md-path="${PICS.parent}"]')`);
  const viewer = await until(() => ev(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.path === ${JSON.stringify(PICS.parent)})`), 15000);
  check('⑬ a press on a picture opens it in the product\'s own viewer', !!viewer);
  await ev(`(() => { for (const w of [...app.wm.windows.values()]) if (w._openSpec && (w._openSpec.path === ${JSON.stringify(PICS.parent)} || w._filePath === ${JSON.stringify(PMD)})) app.wm.closeWindow(w.id); return true; })()`);

  // r5883 (3) / r5882: THE REAL SANITIZER — the page's own DOMPurify, through the chat's own renderMarkdown: an author's own copy
  // of the noted attribute never survives (on an image, on another element, beside a local source of its own; the follow's old
  // name too); the only copies are the sanitizer's, of each image's own LOCAL source (a remote one keeps its src); a local
  // source holding a character the value checks refuse is removed and never noted
  const FORGED = '<img src="pic.png" data-md-src="C:\\evil1.png" alt="a"> <span data-md-src="C:\\evil2.png">t</span> <img src="https://x.test/a.png" data-md-src="C:\\evil3.png" alt="r"> <img src="C:\\real\\b.png" data-md-src="C:\\evil4.png" alt="b"> <img src="C:\\a<b.png" alt="c"> <img src="/api/cmm-route-probe" data-md-drive="C:\\evil5.png" alt="d">';
  const forged = await ev(`${VIEW}._renderers.renderMarkdown(${JSON.stringify(FORGED)})`);
  const noted = [...String(forged || '').matchAll(/data-md-src="([^"]*)"/g)].map((m) => m[1]);
  check('⑬ THE REAL SANITIZER: an author\'s own data-md-src (on an image, on a span) and the old data-md-drive come out without it; the only copies are the sanitizer\'s, of each local source; a remote source keeps its src; a source with «<» is never noted', typeof forged === 'string' && J(noted) === J(['pic.png', 'C:\\real\\b.png', '/api/cmm-route-probe']) && !/evil|data-md-drive/.test(forged) && gateOf(/src="https:\/\/x\.test\/a\.png"/.test(forged)) && !/\ssrc="(pic\.png|C:|\/api)/.test(forged) && verdictOf(/<span[^>]*>t<\/span>/.test(forged)), { noted, forged: String(forged || '').slice(0, 700) });

  // ════ ⑭ the file viewer's markdown by URL draws none from a disk ════
  console.log('── ⑭ a markdown file served by URL draws no picture from a disk ──');
  const reqB14 = requests.length;
  await ev(`(app.openFile({ rawUrl: '/vs-cmm-pics.md', fileName: 'pics.md', title: 'pics.md' }), true)`);
  const f14 = await until(() => ev(`(() => { const b = document.querySelector('.file-viewer-md'); if (!b) return null; const notes = [...b.querySelectorAll('.md-image-note')].map((n) => n.textContent); return notes.length >= 2 ? { notes, imgs: b.querySelectorAll('img').length } : null; })()`), 20000);
  check('⑭ each local picture says why in place (served by URL: no machine, no folder) and none is drawn', !!f14 && f14.imgs === 0 && verdictOf(f14.notes.every((n) => n.includes(ZH['this file was opened from an address, not from a machine, so no picture on a disk is looked for']))), f14);
  check('⑭ …and nothing was asked of the files route for it', !requests.slice(reqB14).some((u) => /\/api\/file\/raw/.test(u)), requests.slice(reqB14));
  await ev(`(() => { for (const w of [...app.wm.windows.values()]) if (w._openSpec && w._openSpec.action === 'openFile') app.wm.closeWindow(w.id); return true; })()`);

  // ════ ⑮ the Doc window draws the tilde's picture (r5724: the one resolver) ════
  console.log('── ⑮ the Doc window draws a picture under the tilde ──');
  await ev(`(app.openDoc({ path: ${JSON.stringify(PMD)} }), true)`);
  const f15 = await until(() => ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'doc' && x._filePath === ${JSON.stringify(PMD)}); const figs = w ? [...w.element.querySelectorAll('figure.doc-fig')] : []; const t = figs.find((f) => f.querySelector('img') && f.querySelector('img').alt === 'tilde'); if (!t) return null; const i = t.querySelector('img'); return i.complete && i.naturalWidth > 0 ? { nw: i.naturalWidth, src: i.getAttribute('src'), broken: t.classList.contains('doc-img-broken') } : null; })()`), 30000);
  check('⑮ the Doc window PAINTS «~/pics/d.png» (the release read it as a folder named ~ beside the file: a dashed box)', !!f15 && f15.nw === 64 && !f15.broken && verdictOf(/path=~%2Fpics%2Fd\.png/.test(f15.src)), f15);
  // r5841 (1): the Doc window's figure resolves FIRST (safeImageSrc read «C:\\…» as a scheme and refused it): the drive's figure asks the route
  const f15d = await ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'doc' && x._filePath === ${JSON.stringify(PMD)}); const f = w && [...w.element.querySelectorAll('figure.doc-fig')].find((x) => x.querySelector('img') && x.querySelector('img').alt === 'drive'); return f ? { src: f.querySelector('img').getAttribute('src') || '', loading: f.querySelector('img').loading } : null; })()`);
  check('⑮ the Doc window\'s drive figure is asked of the files route (the one resolver, not the dashed box at once), at the open — never lazily (r6016)', !!f15d && gateOf(/^\/api\/file\/raw\?path=C%3A%5Cshots%5Ca\.png$/.test(f15d.src)) && f15d.loading !== 'lazy', f15d);
  // r5948 (2): THE DOC WINDOW SAYS WHY TOO — the same reasons as the preview, in the figure (never a dashed box with no words)
  const f15w = await until(() => ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'doc' && x._filePath === ${JSON.stringify(PMD)}); const whys = w ? [...w.element.querySelectorAll('figure.doc-fig .doc-img-why')].map((n) => n.textContent) : []; return whys.length >= 3 ? whys : null; })()`), 20000);
  check('⑮ the Doc window SAYS WHY too: a missing file, a text file and the drive\'s picture each name their path and the reason in their figure', !!f15w && gateOf(f15w.some((x) => x.includes('gone.png') && x.includes(ZH['no such file']))) && gateOf(f15w.some((x) => x.includes('notes.txt') && x.includes(ZH['that file is not a picture']))) && verdictOf(f15w.some((x) => x.includes('C:\\shots\\a.png') && x.includes(ZH['no such file']))), f15w);
  await ev(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'doc') app.wm.closeWindow(w.id); return true; })()`);

  // ════ ⑯ the chat's Markdown shows its pictures (r5721 unit two, 主开发 r5882) ════
  console.log('── ⑯ a chat reply shows its pictures from the conversation\'s folder ──');
  const askedB16 = asked.length;
  const CHAT_PICS = 'The flow:\n\n![beside](pic.png)\n\n![tilde](~/pics/d.png)\n\n![route](/api/cmm-route-probe)\n\n![routepng](/api/cmm-route-probe.png)\n\n![raw](/api/file/raw?path=%2Fetc%2Fhostname)\n\n![text](notes.txt)\n\n![h](http:/api/cmm-route-probe-http)\n\n![h2](https:cmm-probe-https.png)\n\n<video poster="/api/cmm-route-probe-poster"></video>\n\n<table background="/api/cmm-route-probe-bg"><tr><td>t</td></tr></table>\n\n<picture><source srcset="/api/cmm-route-probe-srcset 1x"><img src="far.png" alt="pictured"></picture>\n';
  await ev(liveMsg('cmm-pics', CHAT_PICS));
  const chatFacts = (id) => ev(`(() => { const w = ${WIN}; const m = w && w.element.querySelector('${msgSel(id)}'); if (!m) return null; return { imgs: [...m.querySelectorAll('img.md-local-img')].map((i) => ({ path: i.dataset.mdPath, nw: i.naturalWidth, complete: i.complete, src: i.getAttribute('src'), h: Math.round(i.getBoundingClientRect().height) })), notes: [...m.querySelectorAll('.md-image-note')].map((n) => n.textContent), capped: m.querySelectorAll('.md-image-capped').length, raw: m.querySelectorAll('img[data-md-src]').length }; })()`);
  const f16 = await until(async () => { const f = await chatFacts('cmm-pics'); return f && f.imgs.filter((i) => i.complete && i.nw > 0).length >= 2 && f.notes.length >= 4 ? f : null; }, 30000);
  const got16 = f16 || await chatFacts('cmm-pics');
  check('⑯ a reply\'s pictures are drawn from the CONVERSATION\'s folder (its record) — beside it and under the tilde — through /api/file/raw', !!got16 && gateOf(got16.imgs.some((i) => i.path === path.join(CWD, 'pic.png') && i.nw === 3000)) && verdictOf(got16.imgs.some((i) => i.path === '~/pics/d.png' && i.nw === 64)), got16);
  const NAME_WORDS = ZH["its name does not end as a picture's does (png, jpg, gif, webp, bmp, avif)"];
  const hubAsked = asked.slice(askedB16).filter((r) => /\/api\/cmm-route-probe|cmm-probe-https/.test(r.url.split('?')[0]) || /path=%2Fetc%2Fhostname/.test(r.url) || /\/api\/file\/raw\?path=[^&]*notes\.txt/.test(r.url));
  // the route-shaped picture (a disk path the files route answers «no such file») is lazy in its held box below the fold since
  // the cure's (c): brought into view, its note is read
  await ev(`(() => { const m = (${WIN}).element.querySelector('${msgSel('cmm-pics')}'); const i = m && m.querySelector('img.md-local-img[data-md-path$="cmm-route-probe.png"]'); if (i) i.scrollIntoView({ block: 'center' }); return true; })()`);
  const got16b = (await until(async () => { const f = await chatFacts('cmm-pics'); return f && f.notes.some((n) => n.includes('cmm-route-probe.png')) ? f : null; }, 10000)) || await chatFacts('cmm-pics');
  check('⑯ THE LAW: a picture naming one of the hub\'s own routes, or a text file, asks NOTHING by itself — its name and one reason in place', !!got16 && hubAsked.length === 0 && got16.notes.filter((n) => n.includes(NAME_WORDS)).length === 3 && gateOf(got16b.notes.some((n) => n.includes('cmm-route-probe.png') && n.includes(ZH['no such file']))) && got16.raw === 0, { hubAsked, notes: got16 && got16.notes });
  // r5882 cure (M1, M2): the legacy background, a poster, a source set, and a scheme with NO pair of slashes ask NOTHING
  check('⑯ THE LAW, the cure: a table\'s background, a video\'s poster, a source set and «http:/…» / «https:x.png» (resolved against the hub) ask nothing — the two schemes name no path, said', !!got16 && hubAsked.length === 0 && got16.notes.filter((n) => n.includes(ZH['its address names neither a file nor a picture on another site'])).length === 2, { hubAsked, notes: got16 && got16.notes });
  // r5882 cure (c): A LATE PICTURE MOVES NOTHING — every drawn chat picture holds the same box, loaded or not
  check('⑯ a chat picture holds a fixed box before and after it loads (200 px: a late picture moves nothing)', !!got16 && got16.imgs.length >= 3 && verdictOf(got16.imgs.every((i) => i.h === 200)), got16 && got16.imgs);
  // r6161 (5): THE BOX IS HELD BEFORE THE PICTURE LOADS — the moment the law is about: a picture's request HELD (Fetch, this
  // suite's own browser), its box measured while asked, then let go and measured again
  const heldIds = []; const onHeld = (d) => { const m = JSON.parse(d); if (m.method === 'Fetch.requestPaused') heldIds.push(m.params.requestId); };
  cdp.on('message', onHeld);
  await S('Fetch.enable', { patterns: [{ urlPattern: '*held-pic.png*', requestStage: 'Request' }] });
  let held = null;
  try {
    await ev(liveMsg('cmm-held', 'Held:\n\n![held](held-pic.png)'));
    const pausedOk = await until(() => heldIds.length > 0, 10000);
    const boxOf = () => ev(`(() => { const m = (${WIN}).element.querySelector('${msgSel('cmm-held')}'); const i = m && m.querySelector('img.md-local-img'); return i ? { h: Math.round(i.getBoundingClientRect().height), complete: i.complete, nw: i.naturalWidth } : null; })()`);
    const before = await boxOf();
    for (const id of heldIds) await S('Fetch.continueRequest', { requestId: id });
    const after = await until(async () => { const b = await boxOf(); return b && b.complete && b.nw > 0 ? b : null; }, 10000);
    held = { pausedOk, before, after };
  } finally { await S('Fetch.disable').catch(() => { }); cdp.off('message', onHeld); }
  check('⑯ the box is held BEFORE the picture loads (its request held): 200 px while it is asked, 200 px once it is in — a 64 px picture at its own size inside', !!held && !!held.pausedOk && !!held.before && held.before.h === 200 && !held.before.nw && !!held.after && held.after.h === 200 && held.after.nw === 64, held);
  const MANY = Array.from({ length: 13 }, (_, i) => `![p${i + 1}](many/p${i + 1}.png)`).join('\n\n');
  await ev(liveMsg('cmm-many', MANY));
  const f16b = await until(async () => { const f = await chatFacts('cmm-many'); return f && f.capped === 1 && f.imgs.length === 12 ? f : null; }, 20000);
  check('⑯ at most 12 pictures a message; the 13th names itself and one reason (no control reveals «the rest»)', !!f16b && verdictOf(f16b.notes.some((n) => n.includes('p13.png') && n.includes(ZH['more pictures than one message draws (12): press to open it']))), f16b || await chatFacts('cmm-many'));
  await press(`(${WIN}).element.querySelector('${msgSel('cmm-many')} .md-image-capped')`);
  const P13 = path.join(CWD, 'many', 'p13.png');
  const v16 = await until(() => ev(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.path === ${JSON.stringify(P13)})`), 15000);
  check('⑯ a press on the capped picture opens it in the product\'s own viewer', !!v16);
  await ev(`(() => { for (const w of [...app.wm.windows.values()]) if (w._openSpec && w._openSpec.path === ${JSON.stringify(P13)}) app.wm.closeWindow(w.id); return true; })()`);
  await ev(`(${VIEW}._onCreateMessage({ id: 'cmm-peer', role: 'user', originKind: 'peer-message', peerFrom: 'lane probe', status: 'complete', content: [{ type: 'text', text: 'A peer wrote:\\n\\n![peerpic](pic.png)' }], ts: Date.now() }), true)`);
  const f16c = await until(async () => { const f = await chatFacts('cmm-peer'); return f && f.notes.length >= 1 ? f : null; }, 15000);
  check('⑯ a peer\'s message draws none and says why (its folder is not the text\'s to name)', !!f16c && f16c.imgs.length === 0 && verdictOf(f16c.notes.some((n) => n.includes(ZH["pictures on a disk are shown only in this conversation's agent's own messages"]))), f16c || await chatFacts('cmm-peer'));
  // r5882 cure (b): ONLY THE CONVERSATION's OWN AGENT's TEXT MOUNTS — a mail body on the person's side, a job's output
  await ev(`(${VIEW}._onCreateMessage({ id: 'cmm-mail', role: 'user', status: 'complete', content: [{ type: 'text', text: 'A mail you were sent:\\n\\n![m](pic.png)' }], ts: Date.now() }), true)`);
  await ev(`(${VIEW}._onCreateMessage({ id: 'cmm-job', role: 'user', originKind: 'peer-message', peerFrom: 'VibeSpace', status: 'complete', content: [{ type: 'text', text: 'A background job ended; its output:\\n\\n![j](pic.png)' }], ts: Date.now() }), true)`);
  const f16m = await until(async () => { const a = await chatFacts('cmm-mail'), b = await chatFacts('cmm-job'); return a && b && a.notes.length && b.notes.length ? { a, b } : null; }, 15000);
  check('⑯ a mail body on the person\'s side and a job\'s output draw no picture and say why (only the agent\'s own text mounts — the cure\'s (b))', !!f16m && f16m.a.imgs.length === 0 && f16m.b.imgs.length === 0 && gateOf(f16m.a.notes.some((n) => n.includes(ZH["pictures on a disk are shown only in this conversation's agent's own messages"]))) && verdictOf(f16m.b.notes.some((n) => n.includes(ZH["pictures on a disk are shown only in this conversation's agent's own messages"]))), f16m || { a: await chatFacts('cmm-mail'), b: await chatFacts('cmm-job') });
  // r5882 (5): a source that may be half written is never asked for — a path that grows across frames: ONE request, the whole path
  const askedG = asked.length, growP = path.join(CWD, 'shots', 'grow.png');
  await ev(liveMsg('cmm-grow', 'Look: ![g](sho', 'streaming'));
  await sleep(400);
  await ev(`(${VIEW}._onEditMessage('cmm-grow', { content: [{ type: 'text', text: 'Look: ![g](shots/gr' }] }), true)`);
  await sleep(400);
  await ev(`(${VIEW}._onEditMessage('cmm-grow', { content: [{ type: 'text', text: 'Look: ![g](shots/grow.png) and' }] }), true)`);
  await until(() => ev(`(() => { const m = (${WIN}).element.querySelector('${msgSel('cmm-grow')}'); return !!m && !!m.querySelector('img[data-md-src]'); })()`), 8000); // the frame with the whole source painted (set aside)
  await sleep(300);
  const growAsked = () => asked.slice(askedG).filter((r) => r.url.includes('/api/file/raw?path=') && /\/shots|\/sho/.test(decodeURIComponent(r.url)));
  const whileStreaming = growAsked().length;
  await ev(`(${VIEW}._onEditMessage('cmm-grow', { status: 'complete', content: [{ type: 'text', text: 'Look: ![g](shots/grow.png) and done.' }] }), true)`);
  const g16 = await until(async () => { const f = await chatFacts('cmm-grow'); return f && f.imgs.some((i) => i.complete && i.nw === 30) ? f : null; }, 15000);
  const ga = growAsked();
  check('⑯ while a turn\'s text is still arriving nothing is asked; at the closed frame ONE request, for the whole path', whileStreaming === 0 && !!g16 && ga.length === 1 && verdictOf(decodeURIComponent(ga[0].url).includes(growP)), { whileStreaming, asked: ga, g16 });

  // ════ ⑩ the light theme ════
  console.log('── ⑩ the light theme ──');
  await ev(`(app.themeManager.apply('light'), true)`);
  const f10 = await until(async () => { const f = await facts(HIST); return f && f.state === 'ok' && f.theme === 'default' ? f : null; }, 20000);
  check('a theme change re-draws the drawn cards in the light theme (mermaid default)', !!f10 && f10.nodes >= 6, f10 || await facts(HIST));
  if (f10) { await ev(`(${HIST}.scrollIntoView({ block: 'start' }), true)`); await shot('chat-light.png', (await facts(HIST)).rect); }
  await ev(`(app.themeManager.apply('dark'), true)`);

  // ════ ⑪ a picture from elsewhere ════
  console.log('── ⑪ a diagram naming a picture on another host ──');
  const before = requests.length;
  await ev(liveMsg('cmm-pic', fence(PICTURE, 'With a picture:')));
  const f11 = await until(async () => { const f = await facts(cardIn(msgSel('cmm-pic'))); return f && f.state === 'failed' ? f : null; }, 20000);
  await sleep(500);
  check('it is NOT drawn: the source shows with the reason (VibeSpace draws nothing from outside)', !!f11 && f11.view === 'source' && gateOf(/pictures\.example\.invalid/.test(f11.err)) && verdictOf(/不从外部加载/.test(f11.err)), f11);
  check('…and nothing was requested for it', !requests.slice(before).some((u) => /example\.invalid/.test(u)), requests.slice(before));

  // ════ ⑫ the network ════
  console.log('── ⑫ every request went to the hub ──');
  const off = requests.filter((u) => !(u.startsWith(ORIGIN + '/') || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('ws://127.0.0.1:' + PORT)));
  const mjs = requests.filter((u) => /\/mermaid\.js(\?|$)/.test(u));
  check(`all ${requests.length} requests the page made went to the scratch hub (data:/blob: aside)`, off.length === 0, off.slice(0, 8));
  check('mermaid.js was requested ONCE, at its stamped address', mjs.length === 1 && verdictOf(/\/mermaid\.js\?v=\d+$/.test(mjs[0])), mjs);
  // ⑦'S OWN PROBE IS NOT THE APP'S (lane ci-mirror-hygiene, 2.369.362 — the mirror's Chrome 156 ran this suite red on
  // 2.369.361, both tries): mermaid's sanitizer parses the probe's label in an inert document, and since Chrome 156 the
  // handler it drops is reported when its attribute is SET — nothing ran (⑦ «no handler ran»). That ONE report is
  // expected, keyed by the probe's payload (scripts/scratch.mjs takeProbeCspReport): Chrome 154 files none, 156 exactly
  // it; any other line stays for the next leg and the teardown, red by name. THE HUB'S VERDICT on it (lane
  // csp-mermaid-sites r2 — the take alone passed a NOTICED line too): it is mermaid's own DOMPurify's parse, so the
  // sanitizer's — kind sanitizer-parse, no notice, no page-security notice in For you, Diagnostics' sanitizer count +1
  // and the app page's +0 (scratch.mjs probeVerdictFault); a browser that reports none counts none.
  const browser = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`).then((r) => r.json()).then((v) => v.Browser, () => 'this browser');
  const major = Number((/\/(\d+)\./.exec(browser) || [])[1]) || 0;   // printed only: the leg judges what it SAW (r13170)
  let cspAfter = await ev("fetch('/api/csp-reports').then((r) => r.json())");
  const forYou = await ev("fetch('/api/user-todos').then((r) => r.json()).then((j) => ((j.todos && j.todos.open) || []).filter((x) => x.sessionKey === 'csp-report').map((x) => ({ text: x.text, status: x.status })))"); // the sink's NOTICE_KEY
  // 主开发 r13170 (lane bl-tests-a; the K1 follow's form, r12849 / r12851): JUDGED BY WHAT IT SAW, never by the browser's major — Chrome
  // 159.0.8154.58 on the kit's first machine sends no report for the dropped handler (run fab9b46e5-20261216202224-box, both tries),
  // and the hosted runner's image moves by itself. A report SEEN is judged as the sanitizer's (exactly one, kind sanitizer-parse, no
  // notice, Diagnostics' sanitizer +1 / app page +0); NONE SEEN in the first look ⇒ ONE further bounded wait (6 s), a MEASURE print
  // of what it saw then, and the none form (no line, no notice, +0 / +0) — the hub's naming of that report NOT READ here (read with no
  // browser by test-csp-report §③d, a made report through the sink). The shared helper keeps its two forms; the form is chosen by
  // what was seen. WHAT WAS MEASURED: 154 none (the comment above); 156 a report (lane ci-mirror-hygiene, the mirror); 159.0.8154.58
  // none (that run). Nothing is claimed for another major
  const PROBE_KEY = { directive: 'script-src-attr', blocked: 'inline', sample: PROBE_HANDLER.slice(0, 40), source: `${ORIGIN}/mermaid.js`, document: `${ORIGIN}/` };
  let probe = await takeProbeCspReport(PROBE_KEY), late7 = null;
  if (!probe.taken.length) {
    const t7 = Date.now();
    const again = await takeProbeCspReport(PROBE_KEY, { ms: 6000 });
    cspAfter = await ev("fetch('/api/csp-reports').then((r) => r.json())");
    late7 = { taken: again.taken.length, after: Date.now() - t7, sanitizer: (cspAfter?.sanitizer?.lines ?? NaN) - (cspBefore?.sanitizer?.lines ?? NaN) };
    console.log(`  · ⑦ MEASURE: ${browser} — the probe's report after one further wait of 6 s (none in the first look): ${again.taken.length ? `it CAME LATE — ${again.taken.length} taken, ${late7.after} ms into the wait` : `none within ${late7.after} ms`}; Diagnostics' sanitizer count +${late7.sanitizer}`);
    probe = again;
  }
  const p0 = probe.taken[0], seen7 = probe.taken.length > 0;
  const fault = probeVerdictFault(probe, { major: seen7 ? REPORTS_DROPPED_HANDLER : REPORTS_DROPPED_HANDLER - 1, forYou: Array.isArray(forYou) ? forYou : [{ text: `For you unread: ${JSON.stringify(forYou).slice(0, 200)}` }], count: { before: cspBefore, after: cspAfter } });   // the helper's form by what was SEEN
  check(`⑦'s own probe: ${browser} ${p0 ? `reported its dropped handler — EXPECTED, taken (script-src-attr inline «${p0.sample}», set by ${p0.source} at ${p0.line}:${p0.column}); THE HUB'S VERDICT: ${probe.kind ? `kind ${probe.kind}` : 'the app page\'s'}, ${probe.noticed ? 'filed as a notice' : 'no notice'}, For you ${forYou && forYou.length ? `${forYou.length} page-security notice(s)` : 'empty'}, Diagnostics' sanitizer count +${(cspAfter?.sanitizer?.lines ?? NaN) - (cspBefore?.sanitizer?.lines ?? NaN)}` : `sent none (NONE SEEN, its first look and ${late7 ? late7.after : 0} ms more): this Chrome sent none — the hub's naming of it NOT READ here (read with no browser by test-csp-report §③d); Diagnostics' sanitizer count +${(cspAfter?.sanitizer?.lines ?? NaN) - (cspBefore?.sanitizer?.lines ?? NaN)}`}`, gateOf(probe.ok) && !fault, fault || probe.taken);
  const csp = cspReportLines(); // this suite's report lines less what it took (scratch.mjs — the take never rewrites the hub's file, B-c327)
  check('the app page reported nothing ELSE to its CSP (script-src \'self\': every script came from this origin)', csp.length === 0, csp.slice(0, 4));
  // ════ ⑰ more tags nobody closes than a text may have, as a person sees it (safe-html.js `fewOpen`) ════
  // Last of all, for it opens the page anew: under the bound, past it, and the XML of ⑦d; at a desk in English and on a phone in Chinese
  console.log('── ⑰ a message with more tags nobody closes than it may have ──');
  {
    const points = (n) => ['The notes, pasted as they came:', '', ...Array.from({ length: n }, (_, i) => `- <b>Point ${i + 1}: what was changed there`)].join('\n'), XML = ['The settings:', '', '<config>', ...Array.from({ length: 30 }, (_, i) => `  <item key="k${i + 1}"/> value ${i + 1}`), '</config>', '', 'That is all.'].join('\n');
    const SEEN = (id) => `(() => { const w = ${WIN}, m = w && w.element.querySelector(${JSON.stringify(msgSel(id))}), t = m && m.querySelector('.chat-text'); if (!t) return null; const items = [...t.querySelectorAll('li')].map((e) => e.textContent.trim()), at = items.findIndex((x) => x.startsWith('<b>')); return { items: items.length, at, words: items.filter((x) => x.startsWith('<b>')).length, in: items.every((x, i) => x === (x.startsWith('<b>') ? '<b>' : '') + 'Point ' + (i + 1) + ': what was changed there'), bold: t.querySelectorAll('b').length, text: t.textContent.replace(/\\s+/g, ' ').trim().slice(0, 700) }; })()`;
    for (const [lang, width, height] of [['en', 1280, 900], ['zh', 390, 844]]) {
      await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 }); await S('Emulation.setTouchEmulationEnabled', { enabled: width < 600 });
      await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', '${lang}'); } catch {}` });
      await ev('(window.__before = true)'); await S('Page.navigate', { url: `${ORIGIN}/` });
      const there = await until(() => ev("!window.__before && !!(window.app && window.app.wm && app.ws && app.sidebar) && !document.getElementById('loading-screen')"), 60000, 300);
      await ev(`(app.wm.windows.forEach((w) => app.wm.closeWindow(w.id)), app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(CWD)}, 'Diagrams', { backend: 'claude', backendSessionId: ${JSON.stringify(SID)} }), true)`);
      await until(() => ev(`!!(${WIN}) && !!${VIEW} && (${WIN}).element.querySelectorAll('.chat-msg').length > 1`), 20000);
      if (width >= 600) await ev(`(() => { const w = ${WIN}; if (w && !w.isMaximized) app.wm.toggleMaximize(w.id); return true; })()`);
      for (const [id, text] of [['cmm-under', points(100)], ['cmm-past', points(200)], ['cmm-xml', XML]]) await ev(liveMsg(id, text));
      const under = await until(() => ev(SEEN('cmm-under')), 15000), past = await until(() => ev(SEEN('cmm-past')), 15000), xml = await until(() => ev(SEEN('cmm-xml')), 15000);
      check(`${lang}, ${width} wide: a hundred points, a tag in each that nobody closes, are drawn as ever; of two hundred the later ones show the tag as it was typed (from point ${past && past.at + 1} on), and no word is missing`, !!there && !!under && under.items === 100 && under.words === 0 && under.in && !!past && past.items === 200 && past.at > 50 && past.words === 200 - past.at && past.in, { under, past });
      check('…and XML with no fence round it shows every word between its tags, in its order', !!xml && xml.text === `The settings: ${Array.from({ length: 30 }, (_, i) => `value ${i + 1}`).join(' ')} That is all.`, xml);
      const page = await ev(`(() => { const said = [...(${WIN}).element.querySelectorAll('button[title]')].map((b) => b.title); return { width: innerWidth, said: said.length, zh: said.filter((x) => /[\\u4e00-\\u9fff]/.test(x)).length }; })()`);
      check(`…on a page ${width} wide whose buttons speak ${lang}`, !!page && page.width === width && page.said > 0 && (lang === 'zh' ? page.zh > 0 : page.zh === 0), page);
      // the window follows its end: a message further up is gone to as the view's own jumps go there, and is looked for before the picture is taken
      const show = async (id, item, name) => { const IT = `const v = ${VIEW}, m = (${WIN}).element.querySelector(${JSON.stringify(msgSel(id))}), e = m.querySelectorAll('li')[${item}] || m.querySelector('.chat-text');`; await ev(`(() => { ${IT} v._noteUserNav('picture'); v._setPinned(false, 'picture'); v._scrollElStable(e, { fit: true }); return true; })()`); await sleep(1200); const seen = await ev(`(() => { ${IT} const l = v._messageList.getBoundingClientRect(), r = e.getBoundingClientRect(); return { in: r.height > 0 && r.top >= l.top - 1 && r.bottom <= l.bottom + 1, says: e.textContent.trim().slice(0, 24) }; })()`); await shot(`${name}-${lang}-${width}.png`); return seen; };
      const seen = [await show('cmm-under', 90, 'tags-under'), await show('cmm-past', past ? past.at : 0, 'tags-past'), await show('cmm-xml', -1, 'xml-no-fence')];
      check('…and each of the three stands in the window as its picture is taken', seen.every((x) => !!x && x.in) && seen[0].says.startsWith('Point 91:') && seen[1].says.startsWith('<b>Point') && seen[2].says.startsWith('The settings:'), seen);
    }
  }

  check('no uncaught page error', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++; console.error('  ✗ the suite threw: ' + (e && e.stack || e));
}
cleanup();
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
