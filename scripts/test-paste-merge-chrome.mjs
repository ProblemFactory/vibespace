#!/usr/bin/env node
// test-paste-merge-chrome — B-e0df ROUND 3 AND ITS SECOND FOLLOW IN A REAL BROWSER (heavy, chrome — 主开发 r7340 / r7516: the pictures of
// the paste a person makes, made by its own suite's shots, and kept as a guard: its legs judge the DRAWN words and the bytes on disk).
// A worktree hub (scripts/hub-boot.mjs) over a scratch folder tree of THIS machine (no other machine, no mount, no device agent) and a
// headless Chrome through the door (cdp-page-target startChrome); the Files window's own copy / cut and paste (its selection, its
// clipboard, its paste — the calls its menu and keys make). Each scene in English and Chinese, at a desktop and a phone:
//   ① THE ONE QUESTION, with the merge's words: a folder pasted where a folder of its name stands asks ONCE, «Overwrite?», the merge said
//      (same-name files replaced, every other file stays); the SAME question for a Cut; after «Overwrite» the destination holds the
//      source's files and keeps its own (after the Cut, the source is gone)
//   ② THE KIND REFUSAL, by name in the page's language: a folder where a FILE stands, a file where a FOLDER stands — nothing replaced
//   ③ A STOP THAT SAYS WHAT LANDED: the source's b.jpg unreadable (mode 000) — ONE sentence «landed N of 2 in <the folder pasted into>:
//      b.jpg: permission denied», never the system's raw words, a source path or a partial's name; the destination's own b.jpg untouched
//   ④ A CANCEL's ANSWER: a merge of thousands of files — ONE progress row in the listing where the paste was made, its head «Copying» in
//      the Upload popover; its Cancel pressed while it runs: «Cancelled: landed N of M in …: …: cancelled» (never a failure), what landed
//      stays, nothing more lands after the press. The count M is picked from this machine's own measure of a staged copy (≥ 3000 files),
//      so the merge outlives the row's 400 ms and the press
//   ⑤ (主开发 r7889) a Cancel pressed on the row of a copy that had ENDED whole: «mid had already finished — there was nothing to cancel»
//   ⑥ (主开发 r7989 (ii)) ONE file copied to a NEW name, its row's Cancel pressed WHILE the file is written in one piece: «the Cancel came while
//      one.bin was being written in one piece and could not stop it — it has landed», the row at 100 % — never «had already finished»
// ④ and ⑤ form by the copy's PACE the suite hands the hub (VIBESPACE_TEST_MERGE_PACE_MS), ⑥ by its HOLD on one named file's write
// (VIBESPACE_TEST_MERGE_HOLD_FILE, 2 s), never by a size against the machine's speed;
// a scene that does not form says NOT FORMED in one line
// NOT FORMED HERE: ④ as a Cut — on one file system a move is ONE rename, over before any Cancel can be pressed; «the move kept its source»
// stays the fast suites' scene (test-same-host-merge, test-remote-copies-synced). ③ SKIPs by name when the suite runs as root (a file of
// mode 000 stays readable to root: the plant's own witness says so).
// Run: node scripts/test-paste-merge-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-paste-merge-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('paste-merge-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
for (const d of [HOME, PROFILE, chromeHome]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-paste-merge-chrome') : path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));

// THE SCRATCH TREE (the recipe's): src/photos {a, b}, dest/photos {b (other bytes), c}; dest/site a FILE, src/site a FOLDER; srcf/photos a
// FILE; dest/big a folder of its own (keep.txt) and srcbig/big a folder of M small files
const W = path.join(root, 'w'), SRC = path.join(W, 'src'), DEST = path.join(W, 'dest'), SRCF = path.join(W, 'srcf'), BIGP = path.join(root, 'srcbig'), BIG = path.join(BIGP, 'big'), DBIG = path.join(DEST, 'big');
const ONE_BYTES = 'one file, written in one piece\n'.repeat(512);   // ⑥'s one file
const BYTES = { a: 'A from the source\n', b: 'B from the source\n', bDest: 'B of the destination\n', c: 'C only here\n', site: 'site is a file here\n', keep: 'only here\n' };
const plantPhotos = () => {
  for (const d of [path.join(SRC, 'photos'), path.join(DEST, 'photos')]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
  fs.writeFileSync(path.join(SRC, 'photos', 'a.jpg'), BYTES.a); fs.writeFileSync(path.join(SRC, 'photos', 'b.jpg'), BYTES.b);
  fs.writeFileSync(path.join(DEST, 'photos', 'b.jpg'), BYTES.bDest); fs.writeFileSync(path.join(DEST, 'photos', 'c.jpg'), BYTES.c);
};
const plant = () => {
  fs.rmSync(W, { recursive: true, force: true });
  for (const d of [path.join(SRC, 'site'), SRCF, DBIG]) fs.mkdirSync(d, { recursive: true });
  plantPhotos();
  fs.writeFileSync(path.join(SRC, 'site', 'index.html'), '<p>site</p>\n'); fs.writeFileSync(path.join(DEST, 'site'), BYTES.site);
  fs.writeFileSync(path.join(SRCF, 'photos'), 'photos is a file here\n'); fs.writeFileSync(path.join(DBIG, 'keep.txt'), BYTES.keep);
};
const rd = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return `(${e.code})`; } };
const names = (d) => { try { return fs.readdirSync(d).sort(); } catch { return null; } };
const isDir = (p) => { try { return fs.lstatSync(p).isDirectory(); } catch { return null; } };
// ④'s merge: a FIXED 3000 files, PACED by the hub's test switch (VIBESPACE_TEST_MERGE_PACE_MS, 5 ms a file: ~15 s on any machine) —
// 主开发 r7889 (i): the scene forms by a hold placed in the copy, never by its size against the machine's speed (its read at 8ff94e7be on
// the box: 30000 files landed inside the count's own wait); ⑤'s copy: 200 files (~1 s, its row drawn after 400 ms)
const BIG_N = 3000, MID_N = 200, MID = path.join(BIGP, 'mid');
fs.mkdirSync(BIG, { recursive: true }); fs.mkdirSync(MID, { recursive: true });
for (let i = 0; i < BIG_N; i++) fs.writeFileSync(path.join(BIG, `f${String(i).padStart(5, '0')}.txt`), `${i}\n`);
for (let i = 0; i < MID_N; i++) fs.writeFileSync(path.join(MID, `m${String(i).padStart(4, '0')}.txt`), `${i}\n`);
fs.writeFileSync(path.join(BIGP, 'one.bin'), ONE_BYTES);   // ⑥: ONE file, its write held 2 s by the hub's test hold (never its size)

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_TEST_MERGE_PACE_MS: '5', VIBESPACE_TEST_MERGE_HOLD_FILE: 'one.bin:2000' } });   // r7889 (i): the copy's pace (src/safe-fs-worker.js testPace) · r7989 (ii): ⑥'s hold on one.bin's write
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-paste-merge-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the tree, the home and the profile go with hub-boot.mjs's root
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
// r7823: a picture waits for the page's FINITE animations to end (a toast fades in over 0.18 s: its first read pictured 3-stop's
// toast half-way in, dark on dark); an endless spinner is not waited for, 3 s at most
const settled = () => until(`document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity))`, { timeout: 3000, step: 100 });
const shot = async (name) => { try { await settled(); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name.replace(/[^\w.-]+/g, '_')), Buffer.from(r.data, 'base64')); } catch (e) { console.log(`  (shot ${name}: ${e.message})`); } };
const desk = async () => { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }] }); };
const phone = async () => { await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }); };
const URL_ = hub.url('/');
const load = async (lang) => {
  await evalJs(`(() => { try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {} return true; })()`).catch(() => null);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before every navigation (the onboarded preset)
  await loadPage(cdp, URL_, { bootMs: 60000 });
  await until(`!document.getElementById('loading-screen')`, { timeout: 30000 });
  await until(`typeof window.app === 'object' && !!window.app && typeof window.app.openFileExplorer === 'function'`, { timeout: 15000 });   // r7823 (5): the fact the old 800 ms waited for
};
// the Files window's own calls: its listing, its selection + clipboard (what its menu's Copy / Cut and Ctrl+C / Ctrl+X call), its paste
const EX = 'window.__pmx._explorer';
const nav = async (dir, name) => { await evalJs(`(async () => { await ${EX}.navigate(${J(dir)}); return true; })()`); return until(`${EX}.currentPath === ${J(dir)} && Array.isArray(${EX}.items) && ${EX}.items.some((i) => i.name === ${J(name)})`, { timeout: 15000 }); };
const pick = (name, op) => evalJs(`(() => { const x = ${EX}; x._selection = new Set([${J(name)}]); x._applySelectionClasses(); x._clipboardSet(${J(op)}); return !!(app._fileClipboard && app._fileClipboard.op === ${J(op)} && app._fileClipboard.paths.length === 1); })()`);
const clean = () => evalJs(`(() => { document.querySelectorAll('#global-toasts > .global-toast, .upload-popover').forEach((e) => e.remove()); return true; })()`);
// each paste starts on a listing whose earlier transfers have ended their rows (a success's row goes 1.2 s after, a stop's 3 s): every
// picture shows its own scene's row and toast only (the first read's ③ picture still held ②'s two «Failed» rows)
const paste = async () => { await until(`${EX}._activeUploads.size === 0 && !document.querySelector('.file-list .file-item.file-uploading')`, { timeout: 15000 }); return evalJs(`(() => { ${EX}._paste(); return true; })()`); };
const question = () => until(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.querySelector('.dialog-footer .btn-create.danger')); return d ? { title: ((d.querySelector('.dialog-header h3') || {}).textContent || '').trim(), hint: (d.querySelector('.dialog-hint') || {}).textContent || '', yes: ((d.querySelector('.dialog-footer .btn-create.danger') || {}).textContent || '').trim() } : null; })()`, { timeout: 15000 });
const answer = () => evalJs(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.querySelector('.dialog-footer .btn-create.danger')); const b = d && d.querySelector('.dialog-footer .btn-create.danger'); if (b) b.click(); return !!b; })()`);
const toast = (starts, { timeout = 30000 } = {}) => until(`(() => { const t = [...document.querySelectorAll('#global-toasts .global-toast')].map((x) => ({ body: ((x.querySelector('.global-toast-body') || x).textContent || '').trim(), error: x.classList.contains('global-toast-error') })).find((x) => ${J(starts)}.some((s) => x.body.startsWith(s))); return t || null; })()`, { timeout });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORDS = {
  en: { title: 'Overwrite?', yes: 'Overwrite', merge: 'files with the same name are replaced; every other file in it stays', done: ['Pasted ', 'Cancelled'], pasted: 'Pasted 1 item', failed: 'Pasted 0, failed 1 — ',
    kindFile: 'site is a file, not a folder — nothing was replaced', kindFolder: 'photos is a folder, not a file — nothing was replaced',
    denied: (dest) => new RegExp(`^Pasted 0, failed 1 — landed ([01]) of 2 in ${esc(dest)}: b\\.jpg: permission denied$`), copying: 'Copying big…', head: 'Copying', rowCancelled: 'Cancelled', late: 'mid had already finished — there was nothing to cancel',
    copyingOne: 'Copying one.bin…', uncarried: 'Pasted 1 item — the Cancel came while one.bin was being written in one piece and could not stop it — it has landed', finishedSaid: 'had already finished',
    cancel: (dest) => new RegExp(`^Cancelled: landed (\\d+) of (\\d+) in ${esc(dest)} — stopped at (f\\d{5}\\.txt)$`) },
  zh: { title: '要覆盖吗？', yes: '覆盖', merge: '同名文件被替换，文件夹里的其他文件保持不变', done: ['已粘贴', '已取消'], pasted: '已粘贴 1 个项目', failed: '已粘贴 0 个，失败 1 个 — ',
    kindFile: 'site 是文件，不是文件夹——什么都没有替换', kindFolder: 'photos 是文件夹，不是文件——什么都没有替换',
    denied: (dest) => new RegExp(`^已粘贴 0 个，失败 1 个 — 已在 ${esc(dest)} 落地 ([01])/2 个：b\\.jpg：没有权限$`), copying: '正在复制 big…', head: '正在复制', rowCancelled: '已取消', late: 'mid 已经完成 —— 没有可取消的了',
    copyingOne: '正在复制 one.bin…', uncarried: '已粘贴 1 个项目 — 按下取消时 one.bin 正在一次性写入，取消无法中途停止它——它已完整落地', finishedSaid: '已经完成',
    cancel: (dest) => new RegExp(`^已取消：已在 ${esc(dest)} 落地 (\\d+)/(\\d+) 个 — 停在 (f\\d{5}\\.txt)$`) },
};
const RAW = /EACCES|EPERM|vs-partial|copyfile|cpSync|\/w\/src\//;   // the system's raw words, a partial's name, the call's own words, a source path
const scene = async (label, fn) => { try { await fn(); } catch (e) { ok(false, `${label}: the scene threw — ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } finally { await evalJs(`(() => { document.querySelectorAll('.dialog-overlay').forEach((e) => e.remove()); return true; })()`).catch(() => null); await clean().catch(() => null); } };
// the plant's own witness for ③: a file of mode 000 is unreadable to this user (root reads it anyway)
const deniedWitness = () => { const p = path.join(root, 'witness'); fs.writeFileSync(p, 'x'); fs.chmodSync(p, 0); try { fs.readFileSync(p); return false; } catch (e) { return e.code === 'EACCES'; } finally { fs.chmodSync(p, 0o644); fs.rmSync(p, { force: true }); } };
const CAN_DENY = deniedWitness();

try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  ok(await hub.ready() === true, 'the hub is up over a scratch folder tree of this machine (no other machine, no mount)');
  for (const lang of ['en', 'zh']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      plant(); await size(); await load(lang);
      const tag = `${lang}.${form}`, Wd = WORDS[lang];
      await evalJs(`(() => { window.__pmx = app.openFileExplorer(${J(SRC)}); return !!(window.__pmx && window.__pmx._explorer); })()`);
      ok(await nav(SRC, 'photos'), `${tag}: the Files window lists the source folder`);

      for (const op of ['copy', 'cut']) await scene(`① ${tag} ${op}`, async () => {
        console.log(`① the one question, the merge's words (${tag}, ${op})`);
        plantPhotos(); await nav(SRC, 'photos');
        ok(await pick('photos', op), `① ${tag} ${op}: photos is on the clipboard (${op})`);
        await nav(DEST, 'photos'); await clean(); await paste();
        const q = await question();
        await shot(`1-question.${op}.${tag}.png`);
        ok(!!q && q.title === Wd.title && q.yes === Wd.yes && q.hint.includes(Wd.merge),
          `① ${tag} ${op}: ONE question «${q && q.title}» with the merge's words and its button «${q && q.yes}» — «${q && q.hint}»`);
        await answer();
        const t = await toast(Wd.done);
        await shot(`1-done.${op}.${tag}.png`);
        const asked = await evalJs(`[...document.querySelectorAll('.dialog')].filter((x) => x.querySelector('.dialog-footer .btn-create.danger')).length`);
        const dp = path.join(DEST, 'photos');
        ok(!!t && t.body === Wd.pasted && !t.error && asked === 0 && J(names(dp)) === J(['a.jpg', 'b.jpg', 'c.jpg']) && rd(path.join(dp, 'a.jpg')) === BYTES.a && rd(path.join(dp, 'b.jpg')) === BYTES.b && rd(path.join(dp, 'c.jpg')) === BYTES.c
          && (op === 'cut' ? !names(SRC).includes('photos') : J(names(path.join(SRC, 'photos'))) === J(['a.jpg', 'b.jpg'])),
          `① ${tag} ${op}: «${t && t.body}» — the destination holds the source's a.jpg and b.jpg and keeps its own c.jpg${op === 'cut' ? '; the source is gone' : '; the source stands'} (${J(names(dp))}), no second question`);
      });

      await scene(`② ${tag}`, async () => {
        console.log(`② the kind refusal, by name (${tag})`);
        plantPhotos();
        for (const [from, name, words, tagK] of [[SRC, 'site', Wd.kindFile, 'folder-onto-file'], [SRCF, 'photos', Wd.kindFolder, 'file-onto-folder']]) {
          await nav(from, name); ok(await pick(name, 'copy'), `② ${tag} ${tagK}: ${name} is on the clipboard`);
          await nav(DEST, name); await clean(); await paste();
          ok(!!(await question()), `② ${tag} ${tagK}: the question asks (a name stands)`);
          await answer();
          const t = await toast(Wd.done);
          await shot(`2-kind.${tagK}.${tag}.png`);
          ok(!!t && t.error && t.body === Wd.failed + words && rd(path.join(DEST, 'site')) === BYTES.site && isDir(path.join(DEST, 'photos')) === true && J(names(path.join(DEST, 'photos'))) === J(['b.jpg', 'c.jpg']),
            `② ${tag} ${tagK}: «${t && t.body}» — the refusal names what stands, in the page's language; nothing moved (dest/site still the file, dest/photos still the folder)`);
        }
      });

      await scene(`③ ${tag}`, async () => {
        console.log(`③ a stop that says what landed (${tag})`);
        if (!CAN_DENY) { console.log(`SKIP ③ ${tag}: the suite runs as root — a file of mode 000 stays readable to it, the stop cannot form (the plant's witness)`); return; }
        plantPhotos(); const bsrc = path.join(SRC, 'photos', 'b.jpg'); fs.chmodSync(bsrc, 0);
        try {
          await nav(SRC, 'photos'); ok(await pick('photos', 'copy'), `③ ${tag}: photos is on the clipboard`);
          await nav(DEST, 'photos'); await clean(); await paste();
          ok(!!(await question()), `③ ${tag}: the question asks`);
          await answer();
          const t = await toast(Wd.done);
          await shot(`3-stop.${tag}.png`);
          const dp = path.join(DEST, 'photos'), m = t && Wd.denied(dp).exec(t.body), n = m ? Number(m[1]) : -1, now = names(dp);
          ok(!!m && t.error && !RAW.test(t.body), `③ ${tag}: ONE sentence — what landed, of how many, in the folder pasted into, the file and the reason in plain words; no raw words, no source path, no partial's name — «${t && t.body}»`);
          ok(rd(path.join(dp, 'b.jpg')) === BYTES.bDest && rd(path.join(dp, 'c.jpg')) === BYTES.c && (n === 1 ? rd(path.join(dp, 'a.jpg')) === BYTES.a : !now.includes('a.jpg')) && !now.some((x) => x.includes('.vs-partial-')),
            `③ ${tag}: the destination's own b.jpg untouched, c.jpg kept, a.jpg there exactly when the sentence counts it (${n}), no partial left — ${J(now)}`);
        } finally { fs.chmodSync(bsrc, 0o644); }
      });

      await scene(`④ ${tag}`, async () => {
        console.log(`④ a Cancel's answer, mid-merge of ${BIG_N} files (${tag})`);
        fs.rmSync(DBIG, { recursive: true, force: true }); fs.mkdirSync(DBIG); fs.writeFileSync(path.join(DBIG, 'keep.txt'), BYTES.keep);
        const notFormed = (why) => { ok(false, `④ ${tag}: NOT FORMED — ${why} (the scene needs a copy still running at the press)`); };
        await nav(BIGP, 'big'); ok(await pick('big', 'copy'), `④ ${tag}: big is on the clipboard`);
        // the transfers of ①–③ end their rows by themselves (1.2 s after a success, 3 s after a stop): ④ starts on a listing with none
        // left, so the row and the popover it judges are this paste's own (its first read met ③'s «Failed» row and pressed ITS Cancel)
        ok(!!(await until(`${EX}._activeUploads.size === 0 && !document.querySelector('.file-list .file-item.file-uploading')`, { timeout: 15000 })), `④ ${tag}: the earlier transfers' rows are gone before the paste`);
        await nav(DEST, 'big'); await clean(); await paste();
        ok(!!(await question()), `④ ${tag}: the question asks (dest/big stands)`);
        await answer();
        const BIGROW = `[...document.querySelectorAll('.file-list .file-item.file-uploading')].find((r) => ((r.querySelector('.file-name') || {}).textContent || '').trim() === ${J(Wd.copying)})`;   // THIS paste's row, by its own name
        const row = await until(`(() => { const r = [...document.querySelectorAll('.file-list .file-item.file-uploading')], b = ${BIGROW}; return b ? { n: r.length, name: ((b.querySelector('.file-name') || {}).textContent || '').trim(), pct: ((b.querySelector('.file-upload-pct') || {}).textContent || '').trim(), where: ${EX}.currentPath } : null; })()`, { timeout: 20000, step: 50 });
        if (!row) return notFormed('the copy ended before its row was drawn');
        // r7516 (3): A COUNT THAT MOVES — the hub measures what landed every 1.2 s (attachDuPoll): two different readings above zero on the
        // row before its pictures and the press (its first read pictured and pressed before the first reading: «0%», «0 B»)
        const COUNT = `(() => { const r = ${BIGROW}, p = r && r.querySelector('.file-upload-pct'); return p ? p.textContent.trim() : null; })()`;
        const moved = (c) => !!c && /[1-9]/.test(c.replace(/^\d+%/, ''));   // a size past its percent, above zero
        const c1 = await until(`(() => { const c = ${COUNT}; return c && /[1-9]/.test(c.replace(/^\\d+%/, '')) ? c : null; })()`, { timeout: 8000, step: 100 });
        const c2 = c1 && await until(`(() => { const c = ${COUNT}; return c && c !== ${J(c1)} && /[1-9]/.test(c.replace(/^\\d+%/, '')) ? c : null; })()`, { timeout: 8000, step: 100 });
        if (!c2 && !(await evalJs(`!!(${BIGROW})`))) return notFormed(`the copy ended before its count moved twice («${c1}»)`);
        ok(moved(c1) && moved(c2) && c1 !== c2, `④ ${tag}: its count MOVES while it runs — «${c1}», then «${c2}»`);
        await shot(`4-row.${tag}.png`);
        ok(!!row && row.n === 1 && row.name === Wd.copying && row.where === DEST, `④ ${tag}: ONE row where the paste was made (${row && row.where}), «${row && row.name}», its count «${row && row.pct}»`);
        const pop = await evalJs(`(() => { const x = ${EX}; x._triggerUpload(x._uploadBtn); const p = document.querySelector('.upload-popover'); return p ? { head: ((p.querySelector('.upload-menu-label') || {}).textContent || '').trim(), items: p.querySelectorAll('.upload-active-item').length, size: ((p.querySelector('.upload-active-size') || {}).textContent || '').trim() } : null; })()`);
        await shot(`4-popover.${tag}.png`);
        ok(!!pop && pop.head === Wd.head && pop.items === 1, `④ ${tag}: the Upload popover heads it «${pop && pop.head}», the transfer listed ONCE (${pop && pop.items}), its count «${pop && pop.size}»`);
        await evalJs(`(() => { document.querySelectorAll('.upload-popover').forEach((e) => e.remove()); return true; })()`);
        const landedAt = () => (names(DBIG) || []).filter((x) => x !== 'keep.txt' && !x.includes('.vs-partial-')).length;
        const before = landedAt();
        // 主开发 r7954 (row 2307): the ended row is read AS THE LISTING's OWN REDRAW DREW IT — by that redraw itself, never by a span. The
        // explorer's _renderItems is watched from before the press: the first render that draws the transfer's KEPT «cancelled» state
        // records the row it drew (its words and classes, in that render's turn). On the box the paste's refresh drew the listing
        // before the suite saw its toast, so a «row drawn after my mark» never came and every read was null
        await evalJs(`(() => { const x = ${EX}; if (!x.__pmxWatch) { const orig = x._renderItems; x._renderItems = function (...a) { const out = orig.apply(this, a); try { if (!this.__pmxEndedRow && [...this._activeUploads.values()].some((u) => u.status === 'cancelled' && (u.displayNames || []).includes('big'))) { const r = [...this.listEl.querySelectorAll('.file-item.file-uploading')].find((e) => ((e.querySelector('.file-name') || {}).textContent || '').trim() === 'big'); this.__pmxEndedRow = r ? { word: ((r.querySelector('.file-upload-pct') || {}).textContent || '').trim(), dim: r.classList.contains('file-upload-cancelled'), red: r.classList.contains('file-upload-error') } : { word: null, dim: null, red: null, none: true }; } } catch { } return out; }; x.__pmxWatch = true; } x.__pmxEndedRow = null; return true; })()`);
        const pressed = await evalJs(`(() => { const r = ${BIGROW}, b = r && r.querySelector('.file-upload-cancel'); if (b) b.click(); return !!b; })()`);
        if (!pressed) return notFormed(`its row was gone before the press (${before} of ${BIG_N} landed)`);
        ok(pressed, `④ ${tag}: the row's own Cancel pressed while it runs (${before} of ${BIG_N} landed at the press)`);
        const t = await toast(Wd.done, { timeout: 60000 });
        if (t && t.body.startsWith(Wd.done[0])) return notFormed(`the copy ended whole before the press took («${t.body}»)`);
        // r7823 (4) / (5): an ENDED row says its item's own name («big»), never «Copying big…» — read from the listing's own redraw of the
        // transfer's kept state (the watch above): a state that only the end's first paint holds would read «Failed» there. Bounded by the
        // 3 s a stopped row stands (the row's own expiry): no redraw of it in that time reads «none» — the product's, said by the leg
        const rowSays = await until(`(() => { const x = ${EX}; return x.__pmxEndedRow || null; })()`, { timeout: 3000, step: 50 });
        await shot(`4-cancelled.${tag}.png`);
        // the window after the op's end: its toast came AFTER the worker returned — a write still in flight would land inside 1.5 s (a
        // bounded window, said: there is no fact for «nothing more»)
        const k1 = landedAt(); await sleep(1500); const k2 = landedAt(), m = t && Wd.cancel(DBIG).exec(t.body), n = m ? Number(m[1]) : -1;
        ok(!!m && !t.error && Number(m[2]) === BIG_N, `④ ${tag}: a Cancel said as a Cancel with its count, never a failure — «${t && t.body}»`);
        ok(n >= before && n < BIG_N && n === k1 && k1 === k2 && rd(path.join(DBIG, 'keep.txt')) === BYTES.keep && !(names(DBIG) || []).some((x) => x.includes('.vs-partial-')),
          `④ ${tag}: what landed stays and NOTHING more lands after the press — the sentence counts ${n}, the folder holds ${k1}, then ${k2}; the destination's own keep.txt stays; no partial left`);
        ok(!!rowSays && rowSays.word === Wd.rowCancelled && rowSays.dim && !rowSays.red, `④ ${tag}: the ended row, drawn again by the listing, reads «big» and «${rowSays && rowSays.word}», its bar dim (${rowSays && rowSays.dim}), never the error red (${rowSays && rowSays.red})`, rowSays);
        fs.rmSync(DBIG, { recursive: true, force: true }); fs.mkdirSync(DBIG); fs.writeFileSync(path.join(DBIG, 'keep.txt'), BYTES.keep);
      });

      // 主开发 r7889 (ii): a Cancel pressed on the row of a copy that had ENDED whole — answered plainly, never nothing, never a failure
      await scene(`⑤ ${tag}`, async () => {
        console.log(`⑤ a Cancel pressed after the copy ended whole (${tag})`);
        const DMID = path.join(DEST, 'mid'); fs.rmSync(DMID, { recursive: true, force: true });
        await nav(BIGP, 'mid'); ok(await pick('mid', 'copy'), `⑤ ${tag}: mid is on the clipboard`);
        ok(!!(await until(`${EX}._activeUploads.size === 0 && !document.querySelector('.file-list .file-item.file-uploading')`, { timeout: 15000 })), `⑤ ${tag}: the earlier transfers' rows are gone before the paste`);
        await nav(DEST, 'big'); await clean(); await paste();   // a NEW name: no question
        const ENDED5 = `[...document.querySelectorAll('.file-list .file-item.file-uploading.file-upload-done')].find((r) => ((r.querySelector('.file-name') || {}).textContent || '').trim() === 'mid')`;
        if (!(await until(`!!(${ENDED5})`, { timeout: 20000, step: 50 }))) { ok(false, `⑤ ${tag}: NOT FORMED — the copy's ended row was never drawn`); return; }
        const pressed = await evalJs(`(() => { const r = ${ENDED5}, b = r && r.querySelector('.file-upload-cancel'); if (b) b.click(); return !!b; })()`);
        const t = await toast([Wd.late], { timeout: 5000 });
        await shot(`5-late-cancel.${tag}.png`);
        ok(pressed && !!t && !t.error && t.body === Wd.late && (names(DMID) || []).length === MID_N,
          `⑤ ${tag}: a Cancel pressed on the row of a copy that had ENDED whole — «${t && t.body}» (never nothing, never a failure); the copy stands whole (${(names(DMID) || []).length} of ${MID_N})`);
      });

      // 主开发 r7989 (ii): ONE file copied to a NEW name, its row's Cancel pressed WHILE the file is written in one piece (the hub's test hold
      // on one.bin's write, after the Cancel's last look before it): the press reaches the hub while the copy runs and cannot stop it — the
      // page says THAT (the hub's own fact, cancelUncarried), never «had already finished»; the row ends at 100 %
      await scene(`⑥ ${tag}`, async () => {
        console.log(`⑥ ONE file copied to a new name, its Cancel pressed while it is written (${tag})`);
        const DONE = path.join(DEST, 'one.bin'); fs.rmSync(DONE, { force: true });
        await nav(BIGP, 'one.bin'); ok(await pick('one.bin', 'copy'), `⑥ ${tag}: one.bin is on the clipboard`);
        ok(!!(await until(`${EX}._activeUploads.size === 0 && !document.querySelector('.file-list .file-item.file-uploading')`, { timeout: 15000 })), `⑥ ${tag}: the earlier transfers' rows are gone before the paste`);
        await nav(DEST, 'big'); await clean(); await paste();   // a NEW name: no question
        const ROW6 = `[...document.querySelectorAll('.file-list .file-item.file-uploading')].find((r) => ((r.querySelector('.file-name') || {}).textContent || '').trim() === ${J(Wd.copyingOne)})`;
        if (!(await until(`!!(${ROW6})`, { timeout: 8000, step: 50 }))) { ok(false, `⑥ ${tag}: NOT FORMED — the copy's running row was never drawn`); return; }
        const pressed = await evalJs(`(() => { const r = ${ROW6}, b = r && r.querySelector('.file-upload-cancel'); if (b) b.click(); return !!b; })()`);
        if (!pressed) { ok(false, `⑥ ${tag}: NOT FORMED — its running row was gone before the press`); return; }
        // the ended row as the end paints it (a fact: the done class drawn), read before it leaves (1.2 s after a success)
        const ENDED6 = `[...document.querySelectorAll('.file-list .file-item.file-uploading.file-upload-done')].find((r) => ((r.querySelector('.file-name') || {}).textContent || '').trim() === 'one.bin')`;
        const ended = await until(`(() => { const r = ${ENDED6}; return r ? { word: ((r.querySelector('.file-upload-pct') || {}).textContent || '').trim(), fill: ((r.querySelector('.file-upload-fill') || {}).style || {}).width || '' } : null; })()`, { timeout: 8000, step: 50 });
        const t = await toast([Wd.pasted], { timeout: 10000 });
        await shot(`6-one-file-cancel.${tag}.png`);
        if (t && t.body.includes(Wd.finishedSaid)) { ok(false, `⑥ ${tag}: NOT FORMED — the press reached the hub after the copy had ended («${t.body}»)`); return; }
        ok(!!t && !t.error && t.body === Wd.uncarried && !!ended && ended.word === '100%' && ended.fill === '100%' && rd(DONE) === ONE_BYTES,
          `⑥ ${tag}: a Cancel pressed while ONE file was written in one piece — «${t && t.body}»; the row at «${ended && ended.word}»; one.bin landed whole`);
      });
    }
  }
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
} finally {
  console.log(`(shots: ${SHOTS})`);
  try { ws.close(); } catch { }
}
report();
