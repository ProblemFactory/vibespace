#!/usr/bin/env node
// OPEN WITH LIBREOFFICE, END TO END (docs/design-desktop-apps.zh.md §7.9; the owner's ruling 2026-09-27 ②: a Word
// file is EDITED in LibreOffice running as a VibeSpace desktop app — the xpra rung). A REAL worktree server, the
// REAL xpra rung and a REAL LibreOffice Writer on this box, a headless Chrome driving the product like a person:
//   §1 the verdict route — GET /api/desktop/open-with: a .docx ⇒ ok / libreoffice-writer; a relative path, a .txt,
//      a display string ("host: /path") ⇒ refused by name, no machine asked;
//   §2 the launch route's machine rule BEFORE any machine is asked — the file on another machine ⇒ 409
//      machine-mismatch, a non-office app ⇒ 400 not-office-app, a typed command + file ⇒ not-office-app; nothing
//      recorded;
//   §3 THE EXPLORER ROW → THE DOOR → THE WINDOW: a file explorer on the fixture folder, a right-click on the .docx
//      shows "Open with LibreOffice" (screenshot), a trusted click opens a desktop-app window; the record's argv is
//      `--writer`, `--nologo`, the session's OWN profile (-env:UserInstallation inside data/desktop-apps/<id>/), and
//      THE PATH LAST as one item (the running process's /proc cmdline agrees), the label is the basename, the rung
//      is xpra; the VibeSpace window's title carries the basename (LibreOffice's own title through the xpra
//      protocol) and its picture is painted (screenshot);
//   §4 after editing: the fixture's mtime bumped while the app runs, Stop through the keeper ⇒ exited, every
//      recorded pid gone, the profile removed (a person's ending), the record says fileChanged, and ONE
//      `file-changed {host: null, path, mtime}` reached a ws client AND the page's window event; CONTROL: a second
//      session on the same file stopped with the file untouched ⇒ fileChanged false, no signal;
//   §4b B-04da ④ AN UNSAVED EDIT IS NEVER SIGNALLED AWAY: an edit typed INTO LibreOffice (xdotool on the session's
//      own display), then Stop ⇒ 409 app-asked, LibreOffice alive with its OWN "Save Document?" prompt up, the record
//      ready + closeAskedAt; a second Stop ⇒ refused again with ONE hand-over (never a stacked prompt); a Scale ▸
//      relaunch ⇒ app-asked, no successor; the window's Stop says it in words (Cancel keeps it running); the person
//      answers Save in the app's window ⇒ the edit is WRITTEN (the suite reads it back) and LibreOffice ends itself;
//      a second edited session stopped through the window's confirm ("Stop and lose the edits") ⇒ exited, stopForced,
//      nothing of it left, the file untouched; (verify r1) a third one relaunched with `force` after its app-asked ⇒
//      200, the old app stopForced and gone, the successor ready (never a 409 with a successor minted anyway);
//   §4c B-04da ⑤ Ctrl+W on the last document (LibreOffice's own close ⇒ its Start Center, measured) ends a FILE session
//      (exited, stoppedBy user); CONTROL: the generic LibreOffice row keeps its Start Center (still ready);
//   (② in §3: this box has LibreOffice without Carlito / Caladea ⇒ the menu offers the faces alone; ⑥ in §3: the door
//      applies the Writer row's remembered share — a Task Group, pixels — like the launcher's untouched row)
//   §5 the code editor honours the signal: an editor on a text file, the file rewritten on disk, a signal naming
//      ANOTHER file changes nothing (CONTROL), the signal naming it reloads the editor at once (never the 15 s poll);
//   §6 A MACHINE WITHOUT LIBREOFFICE (the server rebooted on a scratch PATH that hides libreoffice + soffice — nothing
//      is uninstalled): the verdict route answers app-absent with the install remedy; the explorer's menu says, in
//      one plain sentence, that LibreOffice Writer is not installed on this machine and offers "Install LibreOffice
//      on this machine…" (no greyed row — screenshot); clicking it shows the PLAN first (libreoffice-writer + the
//      Carlito / Caladea faces, nothing run — screenshot); the door answers with the launch dialog in FILE MODE
//      (the sentence + the install offer — screenshot).
// SKIPs with evidence without LibreOffice Writer (none of libreoffice/soffice on PATH, or its libswlo.so absent),
// xpra / xauth / Xvfb, or chrome (the fixture is the suite's own: no python, r9849). Worktree-isolated (own data/, scratch HOME,
// VIBESPACE_SKIP_AGENT_HOOKS=1, per-run singleton-Desktop names — vncEnv, never :7/5901); every app this run starts
// is stopped through the product and the exit sweep reaps by EVIDENCE (the session marker in a process's environ).
// Screenshots go to $VS_OFFICE_SHOTS when set. Run: node scripts/test-office-desktop.mjs
import { execSync, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, vncEnv, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET, withoutVendorKeys, CSP_REPORTS_ENV, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice B1): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { verdictOf, gateOf } from './lib/check.mjs';
import { idOf } from './lib/ends-by-identity.mjs';
import { heldEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r16009): an end goes by the number AND the start, and its answer is read
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = require('../src/desktop-display.js');
const O = require('../src/office-open.js');
const WebSocket = require('ws');
const bin = (n) => D.binOnPath(n, { env: process.env });
const XPRA = bin('xpra'), XAUTH = bin('xauth'), XVFB = bin('Xvfb');
const facts = await D.hostFacts({});
const office = facts.office || {};
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const skipWhy = !office.path ? `LibreOffice is not on PATH (none of ${O.OFFICE_EXECS.join(', ')})` : office.modules && !office.modules.writer ? `LibreOffice Writer is not installed (${path.join(office.program || '?', O.OFFICE_MODULES.writer.lib)} absent)` : !XPRA ? 'xpra not on PATH' : !XAUTH ? 'xauth not on PATH' : !XVFB ? 'Xvfb not on PATH' : !CHROME ? 'no chrome/chromium' : null;
if (skipWhy) { console.log(`SKIP: ${skipWhy}`); process.exit(0); }
let loVersion = '';
try { loVersion = execFileSync(office.path, ['--version'], { encoding: 'utf8', timeout: 20000 }).trim(); } catch { loVersion = '?'; }
console.log(`box: ${loVersion} at ${office.path} (modules ${JSON.stringify(office.modules)}), xpra ${XPRA}, chrome ${CHROME}`);

const VNC_ENV = await vncEnv();
const SHOTS = process.env.VS_OFFICE_SHOTS ? path.resolve(process.env.VS_OFFICE_SHOTS) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('office-desk-srv');
const home = scratchHome('office-desk-home', fs);
const docs = scratch('office-desk-docs');
const chromeDir = scratch('office-desk-chrome');
const nolo = scratch('office-desk-nolo-bin');
fs.mkdirSync(docs, { recursive: true });
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch {} if (v) return v; await sleep(step); } return null; };
const T0 = Date.now();

// 主开发 r9849 (B-4829): THE SUITE NEEDS NOTHING THE TREE DOES NOT HAVE. A .docx (an .odt likewise) is a small ZIP of plain parts: the
// fixture is WRITTEN here — its entries stored, each one's CRC by node:zlib — and a document is READ back by its central directory, the one
// part that holds the words inflated by node:zlib. No python3, no python-docx, no host program beyond the office's own. A part the archive
// does not hold is NAMED (a throw), never read as empty.
const zlibZ = require('zlib');
const zipStored = (files) => {   // [[name, Buffer|string], …] → the archive's bytes (method 0, the DOS date 1980-01-01)
  const locals = [], central = []; let off = 0;
  for (const [name, body] of files) {
    const nm = Buffer.from(name, 'utf8'), data = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8'), crc = zlibZ.crc32(data) >>> 0;
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(0, 8); lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(0, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, nm, data); central.push(ch, nm); off += 30 + nm.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
};
const zipPart = (file, name) => {   // the archive's one part, by its central directory (stored or deflated) → a string; a missing part throws BY NAME
  const b = fs.readFileSync(file);
  let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (b.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error(`${path.basename(file)} is no zip archive (no end of its central directory)`);
  let p = b.readUInt32LE(e + 16); const n = b.readUInt16LE(e + 10);
  for (let k = 0; k < n; k++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error(`${path.basename(file)}: a torn central directory`);
    const method = b.readUInt16LE(p + 10), csize = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), lo = b.readUInt32LE(p + 42);
    if (b.toString('utf8', p + 46, p + 46 + nl) === name) {
      const start = lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28), raw = b.subarray(start, start + csize);
      return (method === 8 ? zlibZ.inflateRawSync(raw) : raw).toString('utf8');
    }
    p += 46 + nl + xl + cl;
  }
  throw new Error(`${path.basename(file)} holds no part ${name}`);
};
const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const wRun = (s) => `<w:r><w:t xml:space="preserve">${s}</w:t></w:r>`, wCell = (s) => `<w:tc><w:p>${wRun(s)}</w:p></w:tc>`;
const DOCX_PARTS = [
  ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
  ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
  ['word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>'],
  ['word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="${W_NS}"><w:body>`
    + `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>${wRun('VibeSpace office fixture')}</w:p>`
    + `<w:p>${wRun('Opened by test-office-desktop — the LibreOffice desktop app.')}</w:p>`
    + `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/></w:tblPr><w:tblGrid><w:gridCol w:w="4320"/><w:gridCol w:w="4320"/></w:tblGrid>`
    + `<w:tr>${wCell('a')}${wCell('b')}</w:tr><w:tr>${wCell('c')}${wCell('d')}</w:tr></w:tbl>`
    + '<w:p/><w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>'],
];
// ── the fixture: a real .docx WRITTEN by the suite (above), a space in its name (the path is ONE argv item) ──
const DOCX = path.join(docs, `Quarterly report ${process.pid}.docx`);
fs.writeFileSync(DOCX, zipStored(DOCX_PARTS));
const NOTES = path.join(docs, `notes ${process.pid}.txt`);
fs.writeFileSync(NOTES, 'first line\n');
check('the fixture .docx exists (written by the suite: a stored ZIP of four plain parts)', fs.statSync(DOCX).size > 1000, fs.statSync(DOCX).size);
// r9849: the suite's own reader reads its own archive back (its words, its table), and a part the archive does NOT hold is NAMED — RED: never
// read as empty (the archive without its document part)
{ const own = (() => { try { return zipPart(DOCX, 'word/document.xml'); } catch (e) { return `(unreadable: ${e.message})`; } })();
  const NOPART = path.join(docs, `no-part ${process.pid}.docx`); fs.writeFileSync(NOPART, zipStored(DOCX_PARTS.filter(([n]) => n !== 'word/document.xml')));
  let named = null; try { zipPart(NOPART, 'word/document.xml'); } catch (e) { named = e.message; } fs.rmSync(NOPART, { force: true });
  check('r9849: the suite reads its own archive back by its central directory — the fixture\'s words and its table', /VibeSpace office fixture/.test(own) && />a</.test(own) && />d</.test(own), own.slice(0, 200));
  check('r9849 RED: a part the archive does not hold is NAMED, never read as empty', /holds no part word\/document\.xml/.test(String(named)), named); }

// ── the worktree server ──
// B-1279 (主开发 r9490, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv over the
// vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the runner's own
// names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
const RUN_TMP = path.join(home, 'tmp'), RUN_XDG = path.join(home, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const oneScrub = (own = null) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, home, chromeDir], tmp: RUN_TMP, xdg: RUN_XDG, ...(own ? { home: own } : {}) });
const srvEnvBase = { ...oneScrub(), ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
let srv = null;
const srvLog = [];
const bootServer = (extra = {}) => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...srvEnvBase, ...extra, ...VNC_ENV }, stdio: ['ignore', 'pipe', 'pipe'] }); srv.stdout.on('data', (d) => srvLog.push(String(d))); srv.stderr.on('data', (d) => srvLog.push(String(d))); return srv; };
const ORIGIN = `http://127.0.0.1:${PORT}`;
const waitServer = async () => { for (let i = 0; i < 120; i++) { try { const r = await fetch(`${ORIGIN}/api/home`); if (r.ok || r.status) return true; } catch { await sleep(250); } } return false; };
const j = async (method, p, body) => { const r = await fetch(`${ORIGIN}${p}`, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); let b = null; try { b = await r.json(); } catch {} return { status: r.status, body: b }; };
const recordedApps = () => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(wt, 'data/desktop-apps.json'), 'utf8')).apps); } catch { return []; } };
// B-a2fc (主开发 r16009): a recorded app's part goes by its number AND the start the keeper wrote beside it (data/desktop-apps.json: pids, starts)
const recordedIds = () => { try { return recordedApps().flatMap((a) => Object.entries(a.pids || {}).filter(([, pid]) => idOf(pid)).map(([part, pid]) => ({ pid: Number(pid), starttime: (a.starts || {})[part] ?? null }))); } catch { return []; } };
const { endKnown } = heldEnds((name, answer) => { check(name, false, answer); process.exitCode = 1; });   // the exit code too: these ends run on the exit's road, where the count is already printed
const appDir = (id) => path.join(wt, 'data', 'desktop-apps', id);
const markerHits = () => {
  const ids = recordedApps().map((a) => a.id).filter(Boolean);
  const needles = [...ids.map((id) => `VIBESPACE_DESKTOP_APP=${id}`), ...ids.map((id) => `XAUTHORITY=${path.join(appDir(id), 'Xauthority')}`)];
  const hit = [];
  if (!needles.length) return hit;
  const carries = (pid) => needles.some((n) => D.environHas(pid, n));
  // B-a2fc (主开发 r16009): → identities. Its start is read once the marker is seen, and the marker read AGAIN on that number: what carries it is that very process
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d) || Number(d) === process.pid || !carries(Number(d))) continue; const id = idOf(d); if (id && carries(id.pid)) hit.push(id); }
  return hit;
};
let chrome = null;
const sockets = [];
const cleanup = () => {
  endsOf([wt, home]);   // B-1279 (r12768, slice B1): the roots first — what the hub started, by identity
  for (const s of sockets) { try { s.close(); } catch {} }
  try { chrome?.kill('SIGKILL'); } catch {}
  try { srv?.kill('SIGKILL'); } catch {}
  for (const id of recordedIds()) endKnown(id, 'a recorded app\'s part');
  const swept = markerHits(), sent = swept.filter((id) => endKnown(id, 'a process still carrying this run\'s marker').ok);
  if (swept.length) console.log(`  (exit sweep: ${swept.length} process(es) still carried this run's marker, the end was sent to ${sent.length}: ${sent.map((id) => id.pid).join(', ') || 'none'})`);
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [home, docs, chromeDir, nolo]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'scripts', 'package.json']) { execSync(`rm -rf '${wt}/${f}' && cp -r '${repo}/${f}' '${wt}/${f}'`); }
fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules')), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
try { execSync('npm run build:bundles', { cwd: wt, stdio: 'pipe' }); } catch (e) { console.error(String(e.stdout || '').split('\n').filter((l) => /✗|Error/.test(l)).slice(0, 20).join('\n')); throw e; }

bootServer();
check('worktree server boots', verdictOf(await waitServer()));
// a ws client of our own: every broadcast this run causes
const wsMsgs = [];
const wsc = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); sockets.push(wsc);
wsc.on('message', (d) => { try { const m = JSON.parse(d); if (m && m.type === 'file-changed') wsMsgs.push({ ...m, at: Date.now() }); } catch {} });
await new Promise((r) => { wsc.once('open', r); wsc.once('error', r); });

// ── chrome ──
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--disable-background-timer-throttling', '--window-size=1400,900', `--user-data-dir=${chromeDir}`, 'about:blank'], { env: oneScrub(path.join(home, 'chrome-home')), stdio: 'ignore' });   // under the hub's home, which stands: driverEnv refuses a home whose standing part is under no root
const cdpTargets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json());
async function page(tg) {
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  sockets.push(ws);
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails))); return r.result.value; };
  await cdp('Page.enable');
  return { ws, cdp, evalJs };
}
const openPage = async (p) => { await p.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await p.cdp('Page.navigate', { url: `${ORIGIN}/` }); await sleep(1000); await p.evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })'); await until(() => p.evalJs('app.layoutManager && app.layoutManager._restoring === false'), 12000, 250); };
const shot = async (p, name) => { if (!SHOTS) return; const r = await p.cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); console.log(`    (screenshot ${path.join(SHOTS, name)})`); };
const trustedClick = async (p, sel) => {
  const r = await p.evalJs(`(() => { const el = ${sel}; if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`);
  if (!r) throw new Error(`trustedClick: nothing clickable for ${sel}`);
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  return r;
};
/** Open a file explorer on the fixture folder and right-click `name` (a real contextmenu at the row's centre). */
const explorerMenuOn = async (p, name) => {
  // a scratch page: every window a layout replay restored goes (programmatic closes), then ONE explorer on the fixture
  // folder, and the row is found INSIDE that window, at a point the page itself says is the row (never another window)
  await p.evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); for (const id of [...app.wm.windows.keys()]) { try { app.wm.closeWindow(id); } catch {} } window.__exp = app.openFileExplorer(${JSON.stringify(docs)}).id; return true; })()`);
  const at = await until(() => p.evalJs(`(() => { const w = app.wm.windows.get(window.__exp); if (!w) return null; const el = [...w.element.querySelectorAll('.file-item')].find((e) => e.dataset.name === ${JSON.stringify(name)}); if (!el) return null; const r = el.getBoundingClientRect(); if (!(r.width > 0)) return null; const x = r.x + 30, y = r.y + r.height / 2; const hit = document.elementFromPoint(x, y); return hit && el.contains(hit) ? { x, y } : null; })()`), 15000, 200);
  if (!at) return null;
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'right', clickCount: 1 });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'right', clickCount: 1 });
  return until(() => p.evalJs(`(() => { const m = document.querySelector('.context-menu'); if (!m) return null; return [...m.children].map((e) => ({ cls: e.className, key: e.dataset.key || null, text: e.textContent })); })()`), 5000, 100);
};
const MENU_ROWS = `(() => { const m = document.querySelector('.context-menu'); if (!m) return null; return [...m.children].map((e) => ({ cls: e.className, key: e.dataset.key || null, text: e.textContent })); })()`;
const WIN = (appId) => `(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(appId)}); if (!w) return null; const v = w._desktopAppView; const cv = v && v.pane ? [...v.pane.querySelectorAll('canvas')].find((c) => c.width > 200 && c.height > 200) : null; let bright = 0, n = 0; if (cv) { try { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 0; i < d.length; i += 400) { n++; if (d[i] + d[i + 1] + d[i + 2] > 60) bright++; } } catch {} } return { title: w.title || (w.el && w.el.querySelector('.window-title')?.textContent) || '', status: v && v.status ? v.status.textContent : null, canvas: cv ? { w: cv.width, h: cv.height, brightFrac: n ? bright / n : 0 } : null }; })()`;

const target = await until(async () => (await cdpTargets()).find((t) => t.type === 'page'), 20000, 250);
const p1 = await page(target);
await openPage(p1);
await p1.evalJs(`(() => { window.__fc = []; window.addEventListener('vibespace:file-changed', (e) => window.__fc.push(e.detail)); return true; })()`);

console.log('§1 the verdict route (GET /api/desktop/open-with)');
{
  const ok1 = await j('GET', `/api/desktop/open-with?path=${encodeURIComponent(DOCX)}`);
  check('a .docx on this machine ⇒ ok, the Writer row, the basename as its label', ok1.status === 200 && gateOf(ok1.body) && ok1.body.ok === true && ok1.body.catalogId === 'libreoffice-writer' && ok1.body.module === 'writer' && ok1.body.label === path.basename(DOCX) && ok1.body.file === DOCX, ok1.body);
  const rel = await j('GET', `/api/desktop/open-with?path=${encodeURIComponent('report.docx')}`);
  const disp = await j('GET', `/api/desktop/open-with?path=${encodeURIComponent(`devbox: ${DOCX}`)}`);
  const txt = await j('GET', `/api/desktop/open-with?path=${encodeURIComponent(NOTES)}`);
  check('refused by name, answered 200 (a question): a relative path and a host-labelled display string ⇒ relative-path, a .txt ⇒ not-office-file', rel.body?.code === 'relative-path' && disp.body?.code === 'relative-path' && txt.body?.code === 'not-office-file' && verdictOf([rel, disp, txt].every((r) => r.status === 200 && r.body.ok === false)), [rel.body, disp.body, txt.body].map((b) => b && b.code));
}

console.log('§2 the launch route\'s machine rule — before any machine is asked');
{
  const before = recordedApps().length;
  const mm = await j('POST', '/api/desktop/apps', { file: DOCX, fileHost: 'otherbox' });
  const na = await j('POST', '/api/desktop/apps', { appId: 'xterm', file: DOCX });
  const typed = await j('POST', '/api/desktop/apps', { exec: '/usr/bin/libreoffice', file: DOCX });
  check('the file on another machine ⇒ 409 machine-mismatch (the app runs where the file is)', mm.status === 409 && mm.body?.code === 'machine-mismatch', mm);
  check('a non-office catalog app with a file ⇒ 400 not-office-app; a typed command with a file ⇒ not-office-app', na.status === 400 && na.body?.code === 'not-office-app' && typed.status === 400 && typed.body?.code === 'not-office-app', [na.body, typed.body]);
  check('nothing was recorded by the refused requests', recordedApps().length === before, recordedApps().length);
}

// B-04da ⑥: the Writer row REMEMBERS a share (a Task Group, pixels) — the door must apply it like the launcher's untouched row
const shareGrp = await j('POST', '/api/tasks', { title: 'Office door share' });
const shareGid = shareGrp.body && shareGrp.body.task && shareGrp.body.task.id;
await j('PATCH', '/api/user-state', { desktopAppReach: { 'libreoffice-writer': { principals: [{ kind: 'group', id: shareGid, name: 'Office door share' }], mode: 'pixels' } } });

console.log('§3 the explorer row → the door → the window');
let recId = null;
{
  const rows = await explorerMenuOn(p1, path.basename(DOCX));
  const openRow = rows && rows.find((r) => r.key === 'office-open');
  check('the context menu of the .docx carries "Open with LibreOffice" (one row, keyed, a real item — not a note)', !!openRow && gateOf(/context-menu-item/.test(openRow.cls)) && openRow.text === 'Open with LibreOffice' && rows.filter((r) => (r.key || '').startsWith('office')).length === 1, rows && rows.map((r) => r.text));
  await sleep(600); // the verdict answered meanwhile: the row stays (Writer is here)
  const rows2 = await p1.evalJs(MENU_ROWS);
  check('the verdict arrived and the row is still "Open with LibreOffice" (Writer is installed here)', !!rows2 && verdictOf(rows2.some((r) => r.key === 'office-open')), rows2 && rows2.map((r) => r.text));
  // B-04da ②: LibreOffice is here — and when the Calibri / Cambria look-alikes are not, the menu offers them alone
  // the box's faces measured HERE (fontconfig), never by the code under test
  let families = '';
  try { families = execFileSync('fc-list', [':', 'family'], { encoding: 'utf8', timeout: 10000 }); } catch { families = ''; }
  const fontsMissing = families ? ['Carlito', 'Caladea'].filter((f) => !new RegExp(`^${f}$`, 'm').test(families)) : [];
  const fontsRow = rows2 && rows2.find((r) => r.key === 'office-fonts');
  check(fontsMissing.length ? `② this box has LibreOffice WITHOUT ${fontsMissing.join(' / ')} ⇒ the menu offers the faces alone ("${fontsRow && fontsRow.text}")` : '② the faces are installed here ⇒ no fonts row', fontsMissing.length ? !!fontsRow && gateOf(/context-menu-item/.test(fontsRow.cls)) && verdictOf(/Calibri \/ Cambria/.test(fontsRow.text)) : !fontsRow, rows2 && rows2.map((r) => [r.key, r.text]));
  await shot(p1, 'explorer-row.png');
  const t0 = Date.now();
  await trustedClick(p1, `[...document.querySelectorAll('.context-menu [data-key="office-open"]')][0]`);
  const rec = await until(() => recordedApps().find((a) => a.file === DOCX), 15000, 150);
  recId = rec && rec.id;
  check('a trusted click on the row launched a desktop app recording THE FILE', !!rec, recordedApps().map((a) => [a.id, a.label]));
  if (rec) {
    const args = rec.args || [];
    const prof = args.find((a) => a.startsWith('-env:UserInstallation='));
    check('the argv: --writer first, --nologo, the session\'s OWN profile, THE PATH LAST as one item', args[0] === '--writer' && gateOf(args.includes('--nologo')) && args[args.length - 1] === DOCX && args.filter((a) => a === DOCX).length === 1 && !!prof, args);
    check('the profile is the session\'s own dir (data/desktop-apps/<id>/profile, a file URL, percent-encoded)', prof === O.userInstallationArg(path.join(appDir(rec.id), 'profile')) && rec.profileDir === path.join(appDir(rec.id), 'profile'), { prof, profileDir: rec.profileDir });
    check('the label is the file\'s basename; the rung is xpra; appId = the Writer row; office = writer', rec.label === path.basename(DOCX) && rec.backend === 'xpra' && rec.appId === 'libreoffice-writer' && rec.office === 'writer' && verdictOf(Number.isFinite(rec.fileMtimeAtLaunch)), { label: rec.label, backend: rec.backend, appId: rec.appId, office: rec.office });
    check('no display string reaches the argv (every item is the flag set, the profile URL or the real path)', verdictOf(args.every((a) => a.startsWith('-') || a === DOCX)), args);
    const ready = await until(async () => { const r = (await j('GET', `/api/desktop/apps/${rec.id}`)).body; if (r && (r.state === 'failed' || r.state === 'exited')) throw new Error(`${rec.id} ${r.state}: ${r.lastError}`); return r && r.state === 'ready' ? r : null; }, 45000, 250);
    check(`ready on the xpra rung (${ready ? Date.now() - t0 : '—'} ms from the click)`, !!ready, (await j('GET', `/api/desktop/apps/${rec.id}`)).body);
    const pid = ready && ready.pids && ready.pids.app;
    let cmd = [];
    try { cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean); } catch {}
    check('the RUNNING process\'s argv ends with the path as ONE item (LibreOffice\'s own launcher, /proc)', cmd.length > 1 && cmd[cmd.length - 1] === DOCX, cmd);
    // LibreOffice's window through the xpra protocol: the VibeSpace window's title carries the file's basename
    const w = await until(async () => { const x = await p1.evalJs(WIN(rec.id)); return x && x.title && x.title.includes(path.basename(DOCX)) && x.canvas && x.canvas.brightFrac > 0.3 ? x : null; }, 60000, 500);
    check('the VibeSpace window shows LibreOffice\'s own title with the basename, its picture painted', !!w, await p1.evalJs(WIN(rec.id)));
    await sleep(1500);
    await shot(p1, 'writer-window.png');
    // the app's own display agrees (xdotool reads COMPOUND_TEXT titles as well)
    const xenv = { ...process.env, DISPLAY: ready && ready.display, XAUTHORITY: path.join(appDir(rec.id), 'Xauthority') };
    let xw = '';
    try { xw = execFileSync(bin('xdotool') || 'xdotool', ['search', '--name', path.basename(DOCX)], { env: xenv, encoding: 'utf8', timeout: 10000 }).trim(); } catch (e) { xw = ''; }
    check('on the app\'s own display a window is named after the file (xdotool search --name)', !!xw, xw || '(none)');
    const reach = await j('GET', `/api/desktop/apps/${rec.id}/reach`);
    check('⑥ the door applied the Writer row\'s REMEMBERED share (the Task Group, pixels) — as the launcher\'s untouched row does', !!shareGid && gateOf(reach.body) && reach.body.mode === 'pixels' && verdictOf((reach.body.rows || []).some((r) => r.principal && r.principal.id === shareGid)), reach.body);
  }
}

console.log('§4 after editing: the file-changed signal');
{
  const rec = recordedApps().find((a) => a.id === recId);
  if (!rec) check('the §3 session exists', false);
  else {
    const t = Date.now() / 1000 + 5;
    fs.utimesSync(DOCX, t, t);
    const bumped = fs.statSync(DOCX).mtimeMs;
    const stopAt = Date.now();
    const st = await j('POST', `/api/desktop/apps/${rec.id}/stop`, {});
    check('Stop through the keeper ⇒ exited, stoppedBy user', st.status === 200 && st.body?.state === 'exited' && st.body?.stoppedBy === 'user', st.body && { state: st.body.state, stoppedBy: st.body.stoppedBy, lastError: st.body.lastError });
    const after = await until(() => { const r = recordedApps().find((a) => a.id === rec.id); return r && r.fileSignalledAt ? r : null; }, 10000, 150) || recordedApps().find((a) => a.id === rec.id);
    check('the machine recorded the file changed (mtime at the end ≠ at launch)', gateOf(after) && after.fileChanged === true && after.fileMtimeAtEnd === bumped, after && { fileChanged: after.fileChanged, fileMtimeAtEnd: after.fileMtimeAtEnd, bumped, fileEndError: after.fileEndError });
    const msg = await until(() => wsMsgs.find((m) => m.appId === rec.id), 8000, 100);
    check(`ONE file-changed {host: null, path, mtime} reached a ws client (${msg ? msg.at - stopAt : '—'} ms after Stop)`, !!msg && msg.host === null && msg.path === DOCX && msg.mtime === bumped && msg.by === 'desktop-app' && wsMsgs.filter((m) => m.appId === rec.id).length === 1, wsMsgs);
    const fc = await until(() => p1.evalJs(`window.__fc.filter((d) => d.appId === ${JSON.stringify(rec.id)})`).then((x) => (x && x.length ? x : null)), 5000, 100);
    check('…and the page\'s window event (the relay: vibespace:file-changed)', !!fc && fc.length === 1 && fc[0].path === DOCX && fc[0].host === null, fc);
    const gone = await until(() => Object.values(rec.pids || {}).filter(Boolean).every((p) => { try { process.kill(p, 0); return false; } catch { return true; } }), 10000, 200);
    check('every recorded pid of the session is gone', !!gone, rec.pids);
    const retired = await until(() => { const r = recordedApps().find((a) => a.id === rec.id); return r && (r.profileRemovedAt || r.profileKept) ? r : null; }, 10000, 200);
    check('the session\'s LibreOffice profile is removed (a person\'s ending)', !!retired && !!retired.profileRemovedAt && !fs.existsSync(rec.profileDir), retired && { removed: retired.profileRemovedAt, kept: retired.profileKeptWhy, err: retired.profileError });
    // LibreOffice ended by a signal leaves `.~lock.<name>#` (measured: SIGTERM, ~130 ms, the lock stays) — the machine
    // removes it after the clean teardown ONLY because it names this session's own profile (the witness)
    const lock = O.lockFileOf(DOCX);
    const recL = recordedApps().find((a) => a.id === rec.id);
    // B-04da ④: Stop now ASKS LibreOffice to quit (its own File ▸ Exit) — an unmodified document closes and LibreOffice
    // removes its own lock; the witness rule stays the belt for a session that had to be signalled
    check('no stale LibreOffice lock file is left beside the document (the next open is not "in use") — LibreOffice\'s own quit removed it, or the machine by its witness', !fs.existsSync(lock) && gateOf(recL) && (!!recL.fileLockRemovedAt || recL.fileLockDone === true), { exists: fs.existsSync(lock), removedAt: recL && recL.fileLockRemovedAt, done: recL && recL.fileLockDone, kept: recL && recL.fileLockKept });
    check('B-04da ④: that Stop ASKED first — LibreOffice quit on its own (no `closeAskedAt`, no force)', gateOf(recL) && !recL.closeAskedAt && !recL.stopForced && verdictOf(/LibreOffice quit on its own when asked/.test(srvLog.join(''))), recL && { closeAskedAt: recL.closeAskedAt, stopForced: recL.stopForced });
    // CONTROL: the same file opened again and stopped UNTOUCHED ⇒ no signal
    const r2 = await j('POST', '/api/desktop/apps', { file: DOCX, fileHost: 'local' });
    const id2 = r2.body && r2.body.id;
    const ready2 = id2 && await until(async () => { const r = (await j('GET', `/api/desktop/apps/${id2}`)).body; return r && r.state === 'ready' ? r : null; }, 45000, 250);
    const lockUp = await until(() => (fs.existsSync(lock) ? fs.readFileSync(lock, 'utf8') : null), 20000, 200); // LibreOffice has the document open (it never writes an unmodified one)
    const ownUrl = O.userInstallationArg(path.join(appDir(id2), 'profile')).slice('-env:UserInstallation='.length);
    check('the running session\'s lock names ITS OWN profile (the witness the machine reads)', !!lockUp && verdictOf(lockUp.trim().endsWith(`,${ownUrl};`)), lockUp);
    // CONTROL for the lock rule: the lock rewritten to name ANOTHER LibreOffice (the user's own, say) is KEPT and said
    const foreign = ',someone,elsewhere,27.09.2026 12:00,file:///home/someone/.config/libreoffice/4;\n';
    if (lockUp) fs.writeFileSync(lock, foreign);
    const s2 = id2 && await j('POST', `/api/desktop/apps/${id2}/stop`, {});
    // the stop's record as it LANDED (data/desktop-apps.json is written off the loop since B-0248 — a once-read after a sleep judged
    // whatever had landed by then): its end facts, the lock's verdict and then the profile's retire (the stop's last step), waited on
    // the file, bounded, failing by name with what it holds
    let rec2 = null;
    const ended2 = await until(() => { rec2 = recordedApps().find((a) => a.id === id2) || null; return rec2 && (rec2.fileLockDone || rec2.fileLockKept) && (rec2.profileRemovedAt || rec2.profileKept) ? rec2 : null; }, 10000, 150);
    check('the stop\'s end facts land on disk within 10 s (the lock\'s verdict, then the profile\'s retire)', !!ended2, rec2 && { state: rec2.state, fileChanged: rec2.fileChanged, fileLockDone: rec2.fileLockDone, fileLockKept: rec2.fileLockKept, profileRemovedAt: rec2.profileRemovedAt, profileKept: rec2.profileKept });
    await until(() => wsMsgs.some((m) => m.appId === id2), 2500, 100);   // a file-changed for THIS session must not come: a quiet window, ended early by one
    check('CONTROL: a session stopped with its file untouched ⇒ fileChanged false and NO file-changed', !!ready2 && gateOf(s2) && s2.status === 200 && gateOf(rec2) && rec2.fileChanged === false && !wsMsgs.some((m) => m.appId === id2), { ready: !!ready2, stop: s2 && { status: s2.status, code: s2.body && s2.body.code, error: s2.body && s2.body.error }, fileChanged: rec2 && rec2.fileChanged, msgs: wsMsgs.filter((m) => m.appId === id2) });
    check('CONTROL: a lock naming another LibreOffice is KEPT (never removed on a guess) and the record says why', gateOf(fs.existsSync(lock)) && fs.readFileSync(lock, 'utf8') === foreign && gateOf(rec2) && !rec2.fileLockRemovedAt && verdictOf(/another LibreOffice/.test(rec2.fileLockKept || '')), { exists: fs.existsSync(lock), kept: rec2 && rec2.fileLockKept });
    try { fs.unlinkSync(lock); } catch {}
  }
}

// ── B-04da: a session with its window open in p1 (the active pane), and an edit typed INTO LibreOffice ──
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// §4b's document: an .odt beside the .docx (LibreOffice converts it with a throwaway profile) — its Save writes at once
// (a .docx would ask "Keep current format?" as a second question)
const ODT = DOCX.replace(/\.docx$/, '.odt');
try { execFileSync(office.path, ['--headless', `-env:UserInstallation=file://${path.join(docs, '.conv-profile')}`, '--convert-to', 'odt', '--outdir', docs, DOCX], { timeout: 60000, stdio: 'ignore' }); } catch { /* checked below */ }
try { fs.rmSync(path.join(docs, '.conv-profile'), { recursive: true, force: true }); } catch {}
const odtText = (f) => { try { return zipPart(f, 'content.xml').replace(/<[^>]+>/g, ' '); } catch (e) { return `(unreadable: ${e.message})`; } };   // r9849: node:zlib, no python
const handoversOf = (id) => fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)).filter((d) => { try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); return c.includes('.uno:Quit') && c.includes(`desktop-apps/${id}/profile`); } catch { return false; } });
async function openSession(body, { title = null } = {}) {
  const r = await j('POST', '/api/desktop/apps', body);
  const id = r.body && r.body.id;
  const ready = id && await until(async () => { const x = (await j('GET', `/api/desktop/apps/${id}`)).body; return x && x.state === 'ready' ? x : null; }, 45000, 250);
  if (!ready) return { id, ready: null };
  await p1.evalJs(`(() => { app.openDesktopApp(${JSON.stringify(id)}); return true; })()`);
  const w = await until(async () => { const x = await p1.evalJs(WIN(id)); return x && x.canvas && x.canvas.brightFrac > 0.3 && (!title || (x.title || '').includes(title)) ? x : null; }, 60000, 500);
  const xenv = { ...process.env, DISPLAY: ready.display, XAUTHORITY: path.join(appDir(id), 'Xauthority') };
  const xdo = (args) => { try { return execFileSync(bin('xdotool') || 'xdotool', args, { env: xenv, encoding: 'utf8', timeout: 10000 }).trim(); } catch { return ''; } };
  await sleep(1500);
  return { id, ready, w, xdo };
}
const typeEdit = async (s, text, file = DOCX) => {
  const win = await until(() => s.xdo(['search', '--name', path.basename(file)]).split('\n')[0] || null, 20000, 300);
  if (win) { s.xdo(['windowfocus', '--sync', win]); s.xdo(['type', '--delay', '40', text]); }
  await sleep(1200);
  return !!win;
};
const dialogOf = (p) => p.evalJs(`(() => { const o = [...document.querySelectorAll('.modal-overlay, .dialog-overlay, .dialog')].reverse().find((e) => /has unsaved changes/.test(e.textContent)); if (!o) return null; const b = [...o.querySelectorAll('button')]; return { text: o.textContent.slice(0, 400), buttons: b.map((x) => x.textContent) }; })()`);
const clickDialog = (p, label) => trustedClick(p, `[...document.querySelectorAll('button')].find((b) => b.textContent === ${JSON.stringify(label)} && b.offsetParent)`);

console.log('§4b B-04da ④ an unsaved edit is never signalled away');
{
  check('the .odt fixture exists (LibreOffice converted the .docx)', verdictOf(fs.existsSync(ODT)), ODT);
  const s = await openSession({ file: ODT, fileHost: 'local' }, { title: path.basename(ODT) });
  check('a session on the fixture is ready with its window open (the active pane)', !!s.ready && !!s.w, { id: s.id, w: s.w });
  const mtime0 = fs.statSync(ODT).mtimeMs;
  const typed = s.ready && await typeEdit(s, 'EDITED ', ODT);
  const appPid = s.ready && s.ready.pids.app;
  const st1 = await j('POST', `/api/desktop/apps/${s.id}/stop`, {});
  const prompt = await until(() => s.xdo(['search', '--name', 'Save Document']) || null, 5000, 200);
  check('Stop of a session holding an unsaved edit ⇒ 409 app-asked, said for a person', gateOf(typed) && st1.status === 409 && st1.body?.code === 'app-asked' && verdictOf(/asking in its own window whether to save/.test(st1.body?.error || '')), { typed, status: st1.status, body: st1.body });
  check('…LibreOffice still runs and its OWN "Save Document?" prompt is up on its display (nothing was signalled)', !!appPid && gateOf(alive(appPid)) && !!prompt, { alive: alive(appPid), prompt });
  const rec3 = (await j('GET', `/api/desktop/apps/${s.id}`)).body;
  check('…the record stays ready and says it asked (closeAskedAt, closeAskedBy user)', gateOf(rec3) && rec3.state === 'ready' && gateOf(Number.isFinite(rec3.closeAskedAt)) && rec3.closeAskedBy === 'user', rec3 && { state: rec3.state, closeAskedAt: rec3.closeAskedAt, closeAskedBy: rec3.closeAskedBy });
  const st2 = await j('POST', `/api/desktop/apps/${s.id}/stop`, {});
  check('a second Stop while the prompt is up ⇒ app-asked again with ONE hand-over (never a second prompt stacked)', st2.status === 409 && st2.body?.code === 'app-asked' && handoversOf(s.id).length === 1, { st2: st2.body, handovers: handoversOf(s.id) });
  const n0 = recordedApps().length;
  const rl = await j('POST', `/api/desktop/apps/${s.id}/relaunch`, { scale: 2 });
  check('a Scale ▸ relaunch ⇒ 409 app-asked as well — no successor recorded, the app still running', rl.status === 409 && rl.body?.code === 'app-asked' && recordedApps().length === n0 && verdictOf(alive(appPid)), { status: rl.status, body: rl.body, n: recordedApps().length, n0 });
  // the window's own Stop: the words, and Cancel keeps it running
  await p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(s.id)}); w._desktopAppStop(); return true; })()`);
  const dlg = await until(() => dialogOf(p1), 8000, 150);
  check('the window\'s Stop asks in words: "… has unsaved changes", answer it in the app\'s window or "Stop and lose the edits"', !!dlg && gateOf(/asking in its own window whether to save/.test(dlg.text)) && verdictOf(dlg.buttons.includes('Stop and lose the edits')), dlg);
  await shot(p1, 'unsaved-edits-confirm.png');
  if (dlg) await clickDialog(p1, 'Cancel');
  await sleep(800);
  check('…Cancel keeps it running (nothing signalled)', gateOf(alive(appPid)) && (await j('GET', `/api/desktop/apps/${s.id}`)).body?.state === 'ready', { alive: alive(appPid) });
  // the person answers Save in LibreOffice's own window: a real pointer click (XTEST) on its Save button — the rightmost
  // of Don't Save / Cancel / Save along the prompt's bottom row (measured on this box: ~85 % across, ~73 % down)
  const t0 = Date.now();
  let clicked = null;
  while (Date.now() - t0 < 20000 && alive(appPid)) {
    const dlgWin = s.xdo(['search', '--name', 'Save Document']).split('\n').filter(Boolean)[0];
    const g = dlgWin && Object.fromEntries(s.xdo(['getwindowgeometry', '--shell', dlgWin]).split('\n').map((l) => l.split('=')).filter((kv) => kv.length === 2).map(([k, v]) => [k, Number(v)]));
    if (g && g.WIDTH > 100) { clicked = { x: Math.round(g.X + g.WIDTH * 0.85), y: Math.round(g.Y + g.HEIGHT * 0.73), g }; s.xdo(['mousemove', '--sync', String(clicked.x), String(clicked.y)]); s.xdo(['click', '1']); }
    await sleep(2000);
  }
  const ended = await until(async () => { const x = (await j('GET', `/api/desktop/apps/${s.id}`)).body; return x && x.state === 'exited' ? x : null; }, 15000, 250);
  const text = odtText(ODT);
  check('answering Save in the app\'s window WRITES the edit (read back from the .odt) and LibreOffice ends by itself', !!ended && !ended.stoppedBy && fs.statSync(ODT).mtimeMs !== mtime0 && verdictOf(/EDITED/.test(text)), { clicked, ended: ended && { state: ended.state, stoppedBy: ended.stoppedBy, lastError: ended.lastError }, changed: fs.statSync(ODT).mtimeMs !== mtime0, text: text.replace(/\s+/g, ' ').slice(0, 200), windows: s.xdo(['search', '--onlyvisible', '--name', '.']).split('\n').map((w) => s.xdo(['getwindowname', w])) });
  check('…its hand-over ended with it', handoversOf(s.id).length === 0, handoversOf(s.id));
  if (alive(appPid)) await j('POST', `/api/desktop/apps/${s.id}/stop`, { force: true }); // the net: never a session left holding the file for the legs below

  // a second edited session, ended through the window's confirm — the person chose to lose the edit
  const s2 = await openSession({ file: ODT, fileHost: 'local' }, { title: path.basename(ODT) });
  const mtime1 = fs.statSync(ODT).mtimeMs;
  const typed2 = s2.ready && await typeEdit(s2, 'DISCARDED ', ODT);
  await p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(s2.id)}); w._desktopAppStop(); return true; })()`);
  const dlg2 = await until(() => dialogOf(p1), 10000, 150);
  if (dlg2) await clickDialog(p1, 'Stop and lose the edits');
  const ended2 = await until(async () => { const x = (await j('GET', `/api/desktop/apps/${s2.id}`)).body; return x && x.state === 'exited' ? x : null; }, 20000, 250);
  const pids2 = Object.values((s2.ready && s2.ready.pids) || {}).filter(Boolean);
  check('"Stop and lose the edits" ⇒ exited, stoppedBy user, stopForced — every recorded pid and the hand-over gone', gateOf(typed2) && !!dlg2 && !!ended2 && ended2.stoppedBy === 'user' && ended2.stopForced === true && gateOf(pids2.every((p) => !alive(p))) && handoversOf(s2.id).length === 0, { typed2, dlg2: !!dlg2, ended2: ended2 && { stoppedBy: ended2.stoppedBy, stopForced: ended2.stopForced }, left: pids2.filter(alive), handovers: handoversOf(s2.id) });
  check('…the file is untouched (the person chose to lose that edit) and no lock is left beside it', fs.statSync(ODT).mtimeMs === mtime1 && !/DISCARDED/.test(odtText(ODT)) && !fs.existsSync(O.lockFileOf(ODT)), { changed: fs.statSync(ODT).mtimeMs !== mtime1, lock: fs.existsSync(O.lockFileOf(ODT)) });
  // verify r1: a third edited session, relaunched at another scale AFTER the person confirmed losing the edit (`force`)
  // — the old app ends (stopForced), its profile carries, the successor runs; never a 409 with a successor minted anyway
  const s3 = await openSession({ file: ODT, fileHost: 'local' }, { title: path.basename(ODT) });
  const mtime3 = fs.statSync(ODT).mtimeMs;
  const typed3 = s3.ready && await typeEdit(s3, 'RESCALED ', ODT);
  const rl3a = await j('POST', `/api/desktop/apps/${s3.id}/relaunch`, { scale: 2 });
  const rl3 = await j('POST', `/api/desktop/apps/${s3.id}/relaunch`, { scale: 2, force: true });
  const old3 = (await j('GET', `/api/desktop/apps/${s3.id}`)).body;
  const pids3 = Object.values((s3.ready && s3.ready.pids) || {}).filter(Boolean);
  const succ3 = rl3.body && rl3.body.app && await until(async () => { const x = (await j('GET', `/api/desktop/apps/${rl3.body.app.id}`)).body; return x && x.state === 'ready' ? x : null; }, 45000, 250);
  check('a FORCED Scale ▸ relaunch of an edited session (after its app-asked) ⇒ 200: the old app exited stopForced, every pid and the hand-over gone, the successor ready', gateOf(typed3) && rl3a.status === 409 && rl3a.body?.code === 'app-asked' && rl3.status === 200 && gateOf(old3) && old3.state === 'exited' && old3.stopForced === true && old3.replacedBy === (rl3.body.app && rl3.body.app.id) && gateOf(pids3.every((x) => !alive(x))) && handoversOf(s3.id).length === 0 && !!succ3, { typed3, first: rl3a.status, status: rl3.status, body: rl3.body && (rl3.body.code || rl3.body.error), old: old3 && { state: old3.state, stopForced: old3.stopForced, replacedBy: old3.replacedBy }, left: pids3.filter(alive), succ: !!succ3 });
  check('…the file is untouched (that edit was given up)', fs.statSync(ODT).mtimeMs === mtime3 && !/RESCALED/.test(odtText(ODT)), { changed: fs.statSync(ODT).mtimeMs !== mtime3 });
  if (succ3) await j('POST', `/api/desktop/apps/${succ3.id}/stop`, { force: true });
  if (s3.id && pids3.some(alive)) await j('POST', `/api/desktop/apps/${s3.id}/stop`, { force: true });
}

console.log('§4c B-04da ⑤ closing the last document inside LibreOffice ends a file session');
{
  const s = await openSession({ file: DOCX, fileHost: 'local' }, { title: path.basename(DOCX) });
  const win = s.ready && await until(() => s.xdo(['search', '--name', path.basename(DOCX)]).split('\n')[0] || null, 20000, 300);
  if (win) { s.xdo(['windowfocus', '--sync', win]); s.xdo(['key', 'ctrl+w']); }
  const ended = await until(async () => { const x = (await j('GET', `/api/desktop/apps/${s.id}`)).body; return x && x.state === 'exited' ? x : null; }, 20000, 250);
  check('Ctrl+W on the last document (LibreOffice\'s Start Center takes the window) ⇒ the file session ends: exited, stoppedBy user', !!win && !!ended && ended.stoppedBy === 'user' && !ended.stopForced, { win, ended: ended && { state: ended.state, stoppedBy: ended.stoppedBy, lastError: ended.lastError }, now: (await j('GET', `/api/desktop/apps/${s.id}`)).body?.state });
  const g = await openSession({ appId: 'libreoffice' });
  await sleep(4000);
  const gv = g.id && await p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(g.id)}); return w ? (w._desktopStartCenter || null) : 'no-window'; })()`);
  const gr = g.id && (await j('GET', `/api/desktop/apps/${g.id}`)).body;
  check('CONTROL: the generic LibreOffice row (no file) keeps its Start Center — the verdict says no-file, still ready', !!gr && gr.state === 'ready' && gateOf(gv) && gv.why === 'no-file', { state: gr && gr.state, verdict: gv });
  if (g.id) await j('POST', `/api/desktop/apps/${g.id}/stop`, {});
}

console.log('§5 the code editor honours the signal (never waits for its 15 s poll)');
{
  await p1.evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); app.openEditor(${JSON.stringify(NOTES)}, ${JSON.stringify(path.basename(NOTES))}); return true; })()`);
  const DOCTEXT = `(() => { const w = [...document.querySelectorAll('.window')].find((w) => w.querySelector('.cm-content') && (w.textContent || '').includes(${JSON.stringify(path.basename(NOTES))})); const c = w && w.querySelector('.cm-content'); return c ? c.textContent : null; })()`;
  const loaded = await until(() => p1.evalJs(DOCTEXT).then((x) => (x && x.includes('first line') ? x : null)), 15000, 200);
  check('the editor loaded the text file', !!loaded, loaded);
  await sleep(1200); // its disk baseline taken
  const t = Date.now() / 1000 + 7;
  fs.writeFileSync(NOTES, 'second line\n'); fs.utimesSync(NOTES, t, t);
  const t0 = Date.now();
  await p1.evalJs(`(() => { window.dispatchEvent(new CustomEvent('vibespace:file-changed', { detail: { host: null, path: ${JSON.stringify(NOTES + '.other')}, mtime: 1 } })); return true; })()`);
  await sleep(1500);
  const still = await p1.evalJs(DOCTEXT);
  check('CONTROL: a signal naming ANOTHER file changes nothing', gateOf(still) && gateOf(still.includes('first line')) && !still.includes('second line'), still);
  await p1.evalJs(`(() => { window.dispatchEvent(new CustomEvent('vibespace:file-changed', { detail: { host: null, path: ${JSON.stringify('/' + NOTES)}, mtime: 1 } })); return true; })()`); // `//…` — the explorer's own spelling at the root folds to the same file
  const re = await until(() => p1.evalJs(DOCTEXT).then((x) => (x && x.includes('second line') ? x : null)), 5000, 100);
  check(`the signal naming it reloads the clean editor at once (${re ? Date.now() - t0 : '—'} ms after the rewrite, well inside the 15 s poll)`, !!re && Date.now() - t0 < 10000, re);
}

console.log('§6 a machine WITHOUT LibreOffice (a scratch PATH hides libreoffice + soffice — nothing uninstalled)');
{
  // the scratch PATH: every command of the real PATH linked into one dir, EXCEPT LibreOffice's two names
  fs.mkdirSync(nolo, { recursive: true });
  const hidden = new Set(O.OFFICE_EXECS);
  let linked = 0;
  for (const dir of String(process.env.PATH || '').split(':')) {
    let names = [];
    try { names = fs.readdirSync(dir); } catch { continue; }
    for (const n of names) {
      if (hidden.has(n) || fs.existsSync(path.join(nolo, n))) continue;
      try { fs.symlinkSync(path.join(dir, n), path.join(nolo, n)); linked++; } catch { /* a name twice */ }
    }
  }
  const envNo = { ...srvEnvBase, PATH: nolo };
  check(`the scratch PATH has ${linked} commands and neither of ${O.OFFICE_EXECS.join(', ')}`, linked > 100 && gateOf(O.OFFICE_EXECS.every((e) => !fs.existsSync(path.join(nolo, e)))) && !!D.binOnPath('xpra', { env: envNo, now: () => Date.now() + 3600e3 }));
  try { srv.kill('SIGTERM'); } catch {}
  await until(() => srv.exitCode !== null || srv.signalCode !== null, 10000, 100);
  bootServer({ PATH: nolo });
  check('the server rebooted on that PATH', verdictOf(await waitServer()));
  const v = await j('GET', `/api/desktop/open-with?path=${encodeURIComponent(DOCX)}`);
  check('the verdict route: app-absent with the install remedy (libreoffice-writer + the Carlito / Caladea faces)', gateOf(v.body) && v.body.ok === false && v.body.code === 'app-absent' && gateOf(v.body.remedy) && v.body.remedy.what === 'libreoffice-writer' && gateOf(v.body.remedy.packages.includes('libreoffice-writer')) && verdictOf(v.body.remedy.packages.includes('fonts-crosextra-carlito')), v.body);
  await openPage(p1);
  const rows = await explorerMenuOn(p1, path.basename(DOCX));
  const patched = await until(() => p1.evalJs(MENU_ROWS).then((r) => (r && r.some((x) => x.key === 'office-install') ? r : null)), 8000, 100);
  if (!patched) console.log('    (debug) verdict in page:', await p1.evalJs(`app.officeVerdictFor(null, ${JSON.stringify(DOCX)}).promise.then((v) => JSON.stringify(v))`), await p1.evalJs(MENU_ROWS).then((r) => JSON.stringify(r && r.map((x) => x.key))));
  const note = patched && patched.find((r) => r.key === 'office-note');
  const inst = patched && patched.find((r) => r.key === 'office-install');
  check('the menu says it in ONE plain sentence (a note, not a greyed control) and offers "Install LibreOffice on this machine…"', !!note && gateOf(/context-menu-note/.test(note.cls)) && note.text === 'LibreOffice Writer is not installed on this machine' && !!inst && gateOf(/context-menu-item/.test(inst.cls)) && inst.text === 'Install LibreOffice on this machine…' && !patched.some((r) => r.key === 'office-open'), { first: rows && rows.map((r) => r.text), patched: patched && patched.map((r) => [r.key, r.text]) });
  const noteStyle = await p1.evalJs(`(() => { const n = document.querySelector('.context-menu [data-key="office-note"]'); if (!n) return null; const s = getComputedStyle(n); return { opacity: s.opacity, cursor: s.cursor, color: s.color, pointer: s.pointerEvents }; })()`);
  check('the note is not greyed out (full opacity, the text colour) and not a control (no pointer cursor)', gateOf(noteStyle) && Number(noteStyle.opacity) === 1 && noteStyle.cursor !== 'pointer', noteStyle);
  await shot(p1, 'absent-machine-menu.png');
  await trustedClick(p1, `document.querySelector('.context-menu [data-key="office-install"]')`);
  const plan = await until(() => p1.evalJs(`(() => { const d = document.getElementById('desktop-install-dialog'); if (!d) return null; const pre = d.querySelector('.desktop-install-pre'); const go = [...d.querySelectorAll('button')].find((b) => b.textContent === 'Install'); return pre && pre.textContent ? { title: d.querySelector('.dialog-header h3')?.textContent, commands: pre.textContent, note: d.querySelector('.desktop-install-note')?.textContent, go: !!go } : null; })()`), 15000, 200);
  check('"Install LibreOffice on this machine…" shows the PLAN first — the packages, nothing run', !!plan && gateOf(/Install LibreOffice on this machine/.test(plan.title || '')) && gateOf(/apt-get .*install -y libreoffice-writer fonts-crosextra-carlito fonts-crosextra-caladea/.test(plan.commands)) && verdictOf(plan.go), plan);
  await shot(p1, 'absent-machine-install-plan.png');
  await p1.evalJs(`(() => { document.getElementById('desktop-install-dialog')?.remove(); return true; })()`);
  // the door itself: refused ⇒ the launch dialog in FILE MODE, the sentence + the install offer
  const before = recordedApps().length;
  await p1.evalJs(`(() => { app.openWithDesktopApp({ file: ${JSON.stringify(DOCX)}, host: null }); return true; })()`);
  const dlg = await until(() => p1.evalJs(`(() => { const d = document.getElementById('desktop-launch-dialog'); if (!d) return null; const box = d.querySelector('.desktop-launch-office-absent'); if (!box) return null; return { intro: d.querySelector('.desktop-launch-intro')?.textContent, said: box.querySelector('.desktop-launch-office-absent-text')?.textContent, btn: box.querySelector('.desktop-launch-office-install')?.textContent, advHidden: getComputedStyle(d.querySelector('.desktop-launch-adv')).display === 'none', browsersHidden: getComputedStyle(d.querySelector('.desktop-launch-browsers-sec')).display === 'none' }; })()`), 15000, 200);
  check('the door answers with the launch dialog in FILE MODE: the document named, the sentence, "Install LibreOffice on this machine…", no browsers / Advanced', !!dlg && gateOf(dlg.intro.includes(path.basename(DOCX))) && dlg.said === 'LibreOffice Writer is not installed on this machine' && dlg.btn === 'Install LibreOffice on this machine…' && gateOf(dlg.advHidden) && verdictOf(dlg.browsersHidden), dlg);
  check('…and nothing was launched', recordedApps().length === before, recordedApps().length);
  await shot(p1, 'absent-machine-file-mode.png');
}

// the run's own apps are all stopped through the product; the exit sweep is the belt
for (const a of recordedApps()) if (a.state === 'ready' || a.state === 'launching') { try { await j('POST', `/api/desktop/apps/${a.id}/stop`, {}); } catch {} }
const left = markerHits();
check('nothing of this run\'s sessions is left running (the marker census)', left.length === 0, left);
{ // B-1279 / B-442c (主开发 r12768, slice B1): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, home]), again = endsOf([wt, home]);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
}
console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'} (${Math.round((Date.now() - T0) / 1000)} s)`);
if (failed) console.log(srvLog.join('').split('\n').filter((l) => /desktop|office|LibreOffice/i.test(l)).slice(-40).join('\n'));
process.exit(failed ? 1 : 0);
