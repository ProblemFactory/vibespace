#!/usr/bin/env node
// test-desktop-switch-cost-chrome — WHAT A SWITCH OF DESKTOPS COSTS, MEASURED IN A BROWSER (lane bl-storage, «the page follows the hand»). A hub of this
// tree, headless Chrome, two desktops with windows of the kinds a person has. The browser's own trace names every style and layout pass that a script
// FORCED (it read a size while something was still to be laid out: the pass runs in the middle of the click) between the press and the end of its turn:
//   ① a switch to a desktop whose windows stand, there and back: at most one forced pass
//   ② a press on another window of it: none
//   ③ RED: the same presses on a client that reads the size for every window, says «windows changed» as often as it is told, and measures the task bar at once
// The client is not minified: a red names the functions that forced a pass. Run: node scripts/test-desktop-switch-cost-chrome.mjs
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, scratchDir, stillPresser } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c, B-cdb2)
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR
import { buildClientBundleApi } from './client-bundle.mjs';   // 主开发 r1291: the suite's client is built as the product builds its own
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's browser start
const SCRUB_TMP = scratchDir('stmp-switch-cost'); fs.chmodSync(SCRUB_TMP, 0o700);   // B-1279: the start's own temp folder
const VNC_ENV = await vncEnv(), require = createRequire(import.meta.url), { WebSocket } = require('ws');
const { ok, counts } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = mintRoot('switch-ui'), CONV = fs.mkdtempSync(path.join(os.tmpdir(), 'switch-conv-')); let hub = null, chrome = null, sock = null;
process.on('exit', () => { try { sock?.close(); } catch { } try { chrome?.kill('SIGKILL'); } catch { } try { hub?.stop(); } catch { } try { fs.rmSync(CONV, { recursive: true, force: true }); } catch { } });
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('  ⊘ SKIP no chrome/chromium on this box — every leg needs one'); process.exit(0); }

await (async () => {
  const home = path.join(ROOT, 'home'), wt = path.join(ROOT, 'wt'); fs.mkdirSync(path.join(home, '.config'), { recursive: true }); const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
  const unminified = 'a red names the functions that forced a pass, read off the browser\'s trace';
  await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js'), unminified });
  // ③ the client with these lines as they were
  const old = path.join(ROOT, 'old'); fs.mkdirSync(old); execFileSync('cp', ['-r', path.join(wt, 'src'), path.join(old, 'src')]); fs.symlinkSync(path.join(repo, 'node_modules'), path.join(old, 'node_modules'));
  for (const [rel, from, to] of [['src/lib/window.js', '    if (this._go) return () => { };\n', '    return () => { };\n'], ['src/lib/taskbar.js', 'function fitSoon(app) { if (_fitRaf) return;', 'function fitSoon(app) { if (app) { fitTaskbarStrip(app); return; }'], ['src/lib/taskbar.js', 'if (container._fitKey !== structKey + textKey) {', 'if (container) {'], ['src/lib/desktop-manager.js', '    if (this.app.isMobile || !this._form || typeof', '    if (container || typeof']]) {
    const f = path.join(old, rel), text = fs.readFileSync(f, 'utf8'); if (text.split(from).length !== 2) throw new Error(`the red client: ${rel} has not once ${from.slice(0, 70)}`); fs.writeFileSync(f, text.replace(from, () => to)); }
  await buildClientBundleApi({ repo, entry: path.join(old, 'src/client.js'), outFile: path.join(old, 'bundle.js'), unminified }); const OLD = fs.readFileSync(path.join(old, 'bundle.js')).toString('base64');
  // three stopped conversations, a transcript each under the HOME; a text, a page of notes
  const talks = ['harbor', 'orchard', 'ferry'].map((name, i) => { const id = `c0ffee35-0000-4000-8000-00000000c05${i}`, cwd = path.join(CONV, name), dir = path.join(home, '.claude/projects', cwd.replace(/[/._]/g, '-')); fs.mkdirSync(cwd, { recursive: true }); fs.mkdirSync(dir, { recursive: true });
    const rows = []; let up = null; for (let k = 0; k < 40; k++) for (const [type, message] of [['user', { role: 'user', content: `${name}, question ${k}` }], ['assistant', { id: `msg_${name}_${k}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `${name}, answer ${k}. `.repeat(12) }] }]]) { const uuid = `${type === 'user' ? 'a' : 'b'}${i}0000${String(k).padStart(2, '0')}-0000-4000-8000-00000000c050`; rows.push(J({ type, cwd, sessionId: id, uuid, parentUuid: up, timestamp: new Date(Date.UTC(2026, 10, 28, 10, k, type === 'user' ? 0 : 5)).toISOString(), message })); up = uuid; }
    fs.writeFileSync(path.join(dir, id + '.jsonl'), rows.join('\n') + '\n'); return { name, id, cwd }; });
  const files = path.join(ROOT, 'files'); fs.mkdirSync(files); fs.writeFileSync(path.join(files, 'notes.txt'), 'one line\n'.repeat(400)); fs.writeFileSync(path.join(files, 'report.md'), '# A report\n\n' + 'A line of it.\n\n'.repeat(80));
  fs.rmSync(path.join(wt, 'data'), { recursive: true, force: true }); fs.mkdirSync(path.join(wt, 'data')); execFileSync('cp', ['-r', path.join(repo, 'data', 'bin'), path.join(wt, 'data', 'bin')]);
  hub = startHub({ root: ROOT, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' } });
  if (!ok(!!(await until(() => hub.log().includes('Ready.'), 60000)), 'the hub is up', hub.log().slice(-600))) return;

  const CDP = await freePort(), xdg = fs.mkdtempSync(path.join(ROOT, 'xdg-')); fs.chmodSync(xdg, 0o700);
  chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1600,1000', `--user-data-dir=${path.join(ROOT, 'profile')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home, XDG_RUNTIME_DIR: xdg } });
  const target = await waitPageTarget(CDP, { polls: 120, everyMs: 250, child: chrome }); if (!ok(!!target, 'a browser page is there')) return;
  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 }); await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
  let seq = 0, traced = [], traceOver = null, red = false; const pend = new Map(), send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Tracing.dataCollected') traced.push(...m.params.value); else if (m.method === 'Tracing.tracingComplete') traceOver?.(); else if (m.method === 'Fetch.requestPaused') send(...(red ? ['Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: OLD }] : ['Fetch.continueRequest', { requestId: m.params.requestId }])).catch(() => { }); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 500)); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: '*/bundle.js*', requestStage: 'Request' }] }); await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const start = async (screen) => { await send('Emulation.setDeviceMetricsOverride', screen); await send('Emulation.setTouchEmulationEnabled', screen.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false }); await ev('(window.__old = true)').catch(() => { }); await send('Page.navigate', { url: `${BASE}/?n=${++seq}` }); return until(async () => { try { return await ev('!!(!window.__old && window.app && app.wm && app.desktopManager && app.desktopManager.activeDesktopId && document.documentElement.dataset.vc) && app.ready.then(() => true)'); } catch { return false; } }, 40000); };
  const turn = (ms = 250) => ev(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(true), ${ms}))))`), still = stillPresser({ evalJs: ev, cdp: send });
  /** a press on `sel`, traced: the passes a script forced in the tasks of its press and its release → [{ what, n: elements, by: who, innermost first }] */
  const press = async (sel) => { await turn(); traced = []; const over = new Promise((r) => { traceOver = r; }); await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] } });
    const hit = await still(sel, { click: 'any' }); await turn(700); await send('Tracing.end'); await over;
    const acts = traced.filter((e) => e.name === 'EventDispatch' && /^(pointerdown|mousedown|pointerup|mouseup|click)$/.test(e.args?.data?.type)), all = traced.filter((e) => /^(UpdateLayoutTree|Layout)$/.test(e.name));
    const forced = all.filter((e) => (e.args?.beginData?.stackTrace || e.args?.data?.stackTrace) && acts.some((a) => a.pid === e.pid && a.tid === e.tid && e.ts >= a.ts && e.ts <= a.ts + (a.dur || 0))).map((e) => ({ what: e.name, n: e.args.elementCount ?? e.args.beginData?.dirtyObjects ?? null, ms: Math.round((e.dur || 0) / 100) / 10, by: (e.args.beginData?.stackTrace || e.args.data?.stackTrace || []).slice(0, 5).map((f) => f.functionName || '·').join(' < ') }));
    return { hit, acts: acts.length, passes: all.length, most: Math.max(0, ...all.map((e) => e.args?.elementCount || 0)), sum: all.reduce((n, e) => n + (e.name === 'UpdateLayoutTree' ? e.args?.elementCount || 0 : 0), 0), forced, ms: Math.round(Math.max(0, ...acts.map((a) => a.dur || 0)) / 100) / 10 }; };

  if (!ok(await start({ width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false }), 'the page is up')) return;
  await ev(`(async () => { const d = app.desktopManager; while (d.desktops.length < 2) await d.createDesktop?.('Second'); return true; })()`); const desks = await ev('app.desktopManager.desktops.map((d) => d.id)');
  const fill = (n) => ev(`(async () => { const wm = app.wm, T = ${J(talks)}, had = wm.windows.size, opens = [() => app.viewSession(T[${n}].id, T[${n}].cwd, T[${n}].name, { backend: 'claude', backendSessionId: T[${n}].id }), () => app.openFileExplorer(${J(files)}), () => app.openFile(${J(path.join(files, 'notes.txt'))}, 'notes.txt'), () => app.openFile(${J(path.join(files, 'report.md'))}, 'report.md'), () => app.openSearch?.(), () => app.openUsage?.()];
    for (const open of ${n} ? opens.slice(0, 4) : opens) { const k = wm.windows.size; open(); const t = Date.now(); while (wm.windows.size === k && Date.now() - t < 8000) await new Promise((r) => setTimeout(r, 50)); } const here = [...wm.windows.values()].filter((w) => w._desktopId === app.desktopManager.activeDesktopId); here.forEach((w, i) => { if (w.isMaximized) wm.toggleMaximize(w.id); w.gridBounds = { left: 0.02 + (i % 3) * 0.3, top: 0.02 + Math.floor(i / 3) * 0.42, width: 0.3, height: 0.4 }; wm._applyGridBounds(w); }); await new Promise((r) => setTimeout(r, 1500)); return here.length; })()`);
  const here = [await fill(0)]; await ev(`app.desktopManager.switchTo(${J(desks[1])}).then(() => new Promise((r) => setTimeout(() => r(true), 1500)))`); here.push(await fill(1));
  const goes = async (d) => { const p = await press(`.desktop-preview[data-desktop-id="${d}"]`); await sleep(1300); return { ...p, at: await ev('app.desktopManager.activeDesktopId') }; };
  const tell = (name, p) => { console.log(`  · ${name}: ${p.forced.length} forced (${p.passes} passes in all style ${p.sum} elements, the largest ${p.most}), the longest act ${p.ms} ms`); for (const f of p.forced) console.log(`      ${f.what} ${f.n} elements ${f.ms} ms — ${f.by}`); };
  /** both ways and back once more, every window built; then a press on each window whose head can be reached */
  const measure = async (say) => { await goes(desks[0]); await goes(desks[1]); const trips = [await goes(desks[0]), await goes(desks[1]), await goes(desks[0])]; trips.forEach((p, i) => tell(`${say}switch ${i + 1}`, p));
    const others = await ev(`(() => { const wm = app.wm, out = []; for (const w of wm.windows.values()) { if (w._desktopId !== app.desktopManager.activeDesktopId || w.isMinimized) continue; const r = w.titleSpan.getBoundingClientRect(); if (w.element.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) out.push({ id: w.id, type: w.type }); } return out.slice(0, 4); })()`), hits = [];
    for (const o of others) hits.push({ ...(await press(`JS:app.wm.windows.get(${J(o.id)}).titleSpan`)), want: o.id, type: o.type, front: await ev('app.wm.activeWindowId') }); hits.slice(1).forEach((p) => tell(`${say}a press on the ${p.type}`, p));
    return { trips, hits, went: J(trips.map((t) => t.at)) === J([desks[0], desks[1], desks[0]]) && trips.every((t) => t.acts > 0 && t.passes > 0) && hits.length >= 3 && hits.every((h) => h.front === h.want), styles: trips.map((p) => p.forced.filter((f) => f.what === 'UpdateLayoutTree').length), pressed: hits.slice(1).map((p) => p.forced.length) }; };
  const now = await measure(''), seen = (m) => ({ here, trips: m.trips.map(({ forced, ...t }) => ({ ...t, n: forced.length })), fronts: m.hits.map((h) => [h.want, h.front]) });
  ok(here[0] >= 5 && here[1] >= 4 && now.went, `the scene: ${here.join(' and ')} windows on two desktops, each press on a preview goes there, each press on a window brings it to the front, and the trace has the passes`, seen(now));
  ok(now.styles.every((n) => n <= 1), 'each switch forces at most one style pass', now.styles); ok(now.pressed.every((n) => n === 0), 'a press on another window forces none', now.pressed);
  // ② a chat that comes back is styled at its frame alone (style.css, data-undrawn): the marks that hide it do not pass to what is inside
  const there = await ev(`(() => { const out = [...app.wm.windows.values()].filter((w) => w.type === 'chat' && w._hiddenByDesktop).map((w) => { const b = w.content.getBoundingClientRect(), hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { frame: getComputedStyle(w.element).visibility, inside: getComputedStyle(w.content).visibility, shows: w.content.checkVisibility({ visibilityProperty: true }), hit: w.element.contains(hit), cards: w.content.querySelectorAll('.chat-msg').length }; }); return out; })()`);
  ok(there.length > 0 && there.every((x) => x.frame === 'hidden' && x.inside === 'visible' && x.shows === false && x.hit === false && x.cards > 20), 'a chat on another desktop: its frame is hidden, what is inside keeps its own word, and it is neither shown nor hit', there);
  // …and a caret left in its box is not there any more: no key goes into a conversation nobody sees
  const CARET = `(() => { const a = document.activeElement, w = [...app.wm.windows.values()].find((x) => x.type === 'chat' && x._desktopId === ${J(desks[0])}); return { in: !!w && w.content.contains(a), what: a ? a.tagName : null, hidden: !!w && !!w._hiddenByDesktop }; })()`;
  await ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'chat' && x._desktopId === ${J(desks[0])}); const f = document.createElement('textarea'); w.content.append(f); f.focus(); return true; })()`);   // (a stopped conversation has no box of its own)
  const caret = [await ev(CARET)]; await goes(desks[1]); caret.push(await ev(CARET)); await goes(desks[0]);
  ok(caret[0].in && !caret[0].hidden && caret[1].hidden && !caret[1].in, 'a caret in a chat leaves it with the desktop', caret);
  await ev(`(() => { const s = document.createElement('style'); s.id = 'as-it-was'; s.textContent = '.window[data-undrawn] > .window-titlebar, .window[data-undrawn] > .window-content { visibility: inherit; pointer-events: inherit; }'; document.head.append(s); return true; })()`);
  const passed = await measure('the marks pass down, '), sum = (m) => m.trips.map((t) => t.sum); ok(sum(now).every((n, i) => n + there[0].cards < sum(passed)[i]), 'a return to a desktop styles fewer elements, all its passes together, by all the cards of its chat. RED: with marks that pass down each card is styled anew', { now: sum(now), red: sum(passed), largest: [now, passed].map((m) => m.trips.map((t) => t.most)), cards: there.map((x) => x.cards) });
  await sleep(2500); red = true; if (!ok(await start({ width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false }), 'the page is up with the older lines')) return;
  // the start of a page with stopped conversations asks whether they shall go on: the person says no, or the question lies over every press
  const no = `(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => /Resume interrupted sessions/.test(x.textContent)); return d ? [...d.querySelectorAll('button')].find((x) => !/Resume all/.test(x.textContent) && x.textContent.trim().length > 1) || null : null; })()`;
  if (await until(() => ev(`!!${no}`), 8000)) { await still('JS:' + no, { click: 'any' }); if (!ok(await until(async () => !(await ev(`!!${no}`)), 4000), 'its question about the stopped conversations is answered with no')) return; }
  const was = await measure('older lines, ');
  const forced = (m) => m.trips.map((t) => t.forced.length); ok(was.went && forced(was).every((n, i) => n > forced(now)[i]) && was.pressed.every((n) => n > 0), 'RED: with the older lines each switch forces more, and a press on another window some too', { ...seen(was), now: forced(now), styles: was.styles, pressed: was.pressed });
})().catch((e) => ok(false, 'the suite threw', String((e && e.stack) || e).slice(0, 900)));
console.log(`\n${counts.fail ? `${counts.fail} FAILED` : 'ALL PASS'} (${counts.pass} passed)`); process.exit(counts.fail ? 1 : 0);
