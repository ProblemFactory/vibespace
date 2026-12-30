#!/usr/bin/env node
// test-data-drive-page — row B-e5ba, cure 2, unit 3 (主开发 r18781), lane hub-loop-stalls: THE DRIVE WITH VIBESPACE ON IT GOES AWAY, AND A PERSON RELOADS THE PAGE. Heavy: a real hub in a worktree of
// its own (scripts/lib/quiet-hub-world.mjs) and the real page in Chrome. The whole install goes away with its data folder, for they lie on one drive as a rule: whatever is asked
// of a file of it beside the hub's thread is taken and does not answer; what is asked ON its thread is written down, for that would hold every page.
//   ① all is well: the page stands with its list and a conversation's window, and no line
//   ② the drive is away: the open page says so, one line, since when; ten minutes later still that one
//   ③ A RELOAD THEN IS WHOLE: the page, its styles and its fonts, the list, the window as it was laid out, the settings, and the line, in seconds; none of the page's first calls stands on the hub's
//     thread; what of them had no answer is said by name; the phone the same
//   ④ the drive answers again: the same line says from when to when, and the conversations' word goes on
// Run: node scripts/test-data-drive-page.mjs   (SKIPs without chrome)
import { freePorts, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { quietHub, sleep, until } from './lib/quiet-hub-world.mjs';
import { startChrome } from './cdp-page-target.mjs';   // the browser door (test-architecture §47h)
import { loadPage } from './cdp-page-load.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
const require = createRequire(import.meta.url), J = JSON.stringify, { ok, report } = checker({ whole: true });
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const { hub, ask, answers, chat, wt, CWD, PORT, end } = await quietHub({ ok, report, name: 'drive-page', drive: true });

// ── the page ──
const [CDP_PORT] = await freePorts(1), PROFILE = scratch('drive-page-chrome'), SHOTS = scratch('drive-page-shots'), TMP = scratch('drive-page-tmp'); for (const d of [SHOTS, TMP]) fs.mkdirSync(d, { recursive: true });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { wait: 'page', suite: 'test-data-drive-page', env: driverEnv(process.env, { runnerNames: false, tmp: TMP }) });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* the scratch root goes with the run */ } });
ok(!!target, 'Chrome shows a page'); if (!target) { end(); report(); }
const cdp = new (require('ws'))(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => cdp.on('open', r));
let seq = 0; const pend = new Map(), asks = new Map();   // every request of the page → { url, at, status, done }
cdp.on('message', (d) => {
  const m = JSON.parse(d); if (m.id) { const p = pend.get(m.id); pend.delete(m.id); if (p) p(m); return; }
  const p = m.params || {};
  if (m.method === 'Network.requestWillBeSent') asks.set(p.requestId, { url: p.request.url, method: p.request.method, at: Date.now(), status: 0, done: 0 });
  else if (m.method === 'Network.responseReceived' && asks.has(p.requestId)) asks.get(p.requestId).status = p.response.status;
  else if ((m.method === 'Network.loadingFinished' || m.method === 'Network.loadingFailed') && asks.has(p.requestId)) { const a = asks.get(p.requestId); a.done = Date.now(); if (m.method.endsWith('Failed')) a.failed = p.errorText; }
});
const call = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); cdp.send(J({ id, method, params })); });
const ev = async (expression) => { const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const r = await call('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
await call('Page.enable'); await call('Network.enable'); await call('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
/** what a person sees of it: the line, the list, the windows, its fonts and its styles */
const LOOK = `(() => { const l = [...document.querySelectorAll('#data-drive-strip')], shown = (e) => !!e && e.getClientRects().length > 0; return {
  lines: l.length, line: l[0] ? l[0].textContent.trim() : '', seen: shown(l[0]), buttons: l[0] ? l[0].querySelectorAll('button').length : 0, over: !!l[0] && l[0].classList.contains('is-over'),
  rows: document.querySelectorAll('.session-item-card').length, windows: [...document.querySelectorAll('.window')].filter(shown).length, splash: !!document.getElementById('loading-screen'), splashSays: (document.getElementById('loading-screen') || { textContent: '' }).textContent.trim().slice(0, 200),
  shelf: ((w) => (w ? { path: w._explorerPath || '', items: w._explorer.items.length, says: (w._explorer.listEl.querySelector('.empty-hint') || { textContent: '' }).textContent.trim() } : null))([...(window.app && app.wm ? app.wm.windows.values() : [])].find((w) => w.type === 'files')),   // a folder window on that drive
  styles: [...document.styleSheets].filter((s) => { try { return s.cssRules.length > 0; } catch { return false; } }).length, wide: document.documentElement.scrollWidth <= innerWidth + 1, settings: !!(window.app && app.settings && app.settings.loaded !== false) }; })()`;
const pathOf = (u) => u.replace(`http://127.0.0.1:${PORT}`, '').replace(/^http:\/\/localhost:\d+/, '').replace(/\?.*$/, '');
/** a load, watched for `ms`: → what the page shows and what of its asks had no answer. A page whose start gives up says so on its first screen and is never `ready`: it is
 *  looked at then as it stands, so that the asks it waited for are named */
const SETTLE = 'Promise.race([app.ready, new Promise((r) => setTimeout(r, 40000))]).then(() => true)';
const load = async (tag, ms = 8000) => {
  asks.clear(); await ask({ do: 'arm', on: true, fresh: true }); const t0 = Date.now(); let booted = 0, why = '';
  try { await loadPage(call, hub.url('/'), { bootMs: 25000, sleep, settle: SETTLE }); booted = Date.now() - t0; } catch (e) { why = e.message.slice(0, 300); }
  await until(async () => { const v = await ev(LOOK).catch(() => null); return v && v.rows > 0 && !v.splash; }, ms); await sleep(1500); const see = await ev(LOOK).catch(() => ({})); await shot(`${tag}.png`).catch(() => { });
  const r = await ask({ do: 'read' }); await ask({ do: 'arm', on: false });
  const first = Object.fromEntries([...asks.values()].filter((a) => a.method === 'GET').reverse().map((a) => [pathOf(a.url), { ms: a.done ? a.done - a.at : null, ok: !!a.done && !a.failed && a.status > 0 && a.status < 400 }]));   // each address, its FIRST ask (a list that is asked every five seconds has one on its way at nearly any moment: the drive away, each waits its two seconds)
  return { booted, why, see, first, open: [...asks.values()].filter((a) => !a.done).map((a) => `${a.method} ${pathOf(a.url)}`), bad: [...asks.values()].filter((a) => a.failed || a.status >= 400).map((a) => `${a.method} ${pathOf(a.url)} ${a.failed || a.status}`), n: asks.size, gets: [...new Set([...asks.values()].filter((a) => a.method === 'GET' && a.url.startsWith(hub.url('/'))).map((a) => a.url))], loop: [...r.calls, ...r.own], held: r.held };
};
const say = (what, r) => { console.log(`\n  ${what}: it stood after ${r.booted} ms, ${r.n} asks; on the hub's thread: ${r.loop.length ? '' : 'nothing'}`); for (const c of r.loop) console.log(`    ${c.key} (line ${c.line}, ${c.n} times): ${c.files.join(', ')} | ${c.at}`); if (r.open.length) console.log(`    without an answer: ${[...new Set(r.open)].join(', ')}`); if (r.bad.length) console.log(`    refused: ${[...new Set(r.bad)].join(', ')}`); };

console.log('① ALL IS WELL');
const SHELF = path.join(wt, 'docs'), well = await load('1-well'); say('a load', well);
await ev(`app.attachSession(${J(chat)}, 'the long turn', ${J(CWD)}, { mode: 'chat' }), app.openFileExplorer(${J(SHELF)}), true`); const laid = await until(async () => { const v = await ev(LOOK); return v.windows > 1 && v.shelf && v.shelf.items > 0 ? v : null; }, 10000); await sleep(5500);   // (a load keeps nothing in its first five seconds)
await ev('(async () => { const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; await lm._doAutoSave(); return true; })()');   // a person's act, as far as the layout goes
const kept = await until(async () => { const l = await (await fetch(hub.url('/api/layouts'))).text(); return l.includes(chat) && l.includes(SHELF); }, 8000);
ok(well.booted > 0 && well.see.rows > 0 && !!laid && laid.lines === 0, 'the page stands with its list, a conversation\'s window and a folder\'s, and no line', { well: well.see, laid });
const again0 = await load('1-again'); ok(!!kept && again0.see.windows === laid?.windows && !!again0.see.shelf && again0.see.shelf.items > 0, 'CONTROL: loaded again while all is well, both windows are there', { kept: !!kept, ...again0.see });

console.log('② THE DRIVE IS AWAY');
const T = / Files not saved yet: [1-9]\d*\. Do not restart VibeSpace before they are\./, L = / Reads and writes waiting for it: [1-9]\d*\.$/, bare = (line) => String(line).replace(L, '').replace(T, '');   // the line without what it says of files not saved yet and of calls that wait: their numbers move
await ask({ do: 'away', on: true, whole: true, threads: true });   // the hub's own threads that ask there stand in it too: the store writer's, the readers'
const looks = await until(async () => (await ask({ do: 'read' })).held.some((h) => /data-drive/.test(h.at + h.key)), 14000);   // its next look goes out by the real clock, within ten seconds
ok(!!looks, 'the hub\'s look at the drive stands there'); for (const ms of [10e3, 11e3]) { await ask({ do: 'jump', ms }); await sleep(400); }
const told = await until(async () => { const v = await ev(LOOK); return v.lines ? v : null; }, 8000), first = told ? bare(told.line) : ''; await shot('2-away.png').catch(() => { });
ok(!!told && told.lines === 1 && told.seen && told.buttons === 0 && /has not answered since .*\d/.test(first), 'the open page says it: one line, since when, nothing to press', told);
for (let i = 0; i < 60; i++) { await ask({ do: 'jump', ms: 10e3 }); await sleep(30); } const later = await ev(LOOK);
ok(later.lines === 1 && bare(later.line) === first, 'ten minutes later it is still that one line, with the same moment', later);
ok(T.test(later.line), '…and it says how many files are not saved yet, and that a restart comes too early', { line: later.line, view: await (await fetch(hub.url('/api/data-drive'))).json() });

/** each question of a load asked once more, by itself and with no browser's six connections about it: → the ones the hub had to answer in the drive's place, and the ones without any answer */
const alone = await Promise.all(well.gets.map(async (u) => { const t0 = Date.now(); try { const r = await fetch(u, { signal: AbortSignal.timeout(9000) }), b = await r.text(); return { u: pathOf(u), ms: Date.now() - t0, away: r.status === 503 && /storage_drive_away/.test(b), status: r.status }; } catch { return { u: pathOf(u), ms: Date.now() - t0, none: true }; } }));
const placed = alone.filter((a) => a.away).map((a) => a.u), dumb = alone.filter((a) => a.none).map((a) => a.u); { const r = await ask({ do: 'read' }); console.log(`\n  the ${alone.length} questions of a load, each by itself: ${alone.length - placed.length - dumb.length} answered by what the hub knows; in the drive's place (503): ${placed.join(', ') || 'none'}; no answer: ${dumb.join(', ') || 'none'}; slowest: ${alone.sort((a, b) => b.ms - a.ms).slice(0, 5).map((a) => `${a.u} ${a.ms} ms ${a.status || ''}`).join(', ')}`); for (const h of r.held) console.log(`    stands: ${h.key}: ${(h.files || []).join(', ')} | ${h.at}`); }
ok(dumb.length === 0 && alone.length > 20, 'each question of a load gets an answer, whatever the drive does', dumb);

console.log('③ A RELOAD');
const FIRST = ['/', '/api/sessions', '/api/layouts', '/api/settings', '/api/data-drive'], judge = (r) => r.booted > 0 && r.see.rows > 0 && !r.see.splash && r.see.lines === 1 && r.see.seen && bare(r.see.line) === first && r.see.wide;
const away = await load('3-reload'); say('a reload while the drive is away', away);
ok(judge(away) && away.see.windows === laid?.windows && away.see.styles >= well.see.styles, 'the page stands with its list, its window, its styles and the line', { ...away.see, why: away.why, before: laid });
ok(FIRST.every((p) => away.first[p]?.ok) && !away.open.some((a) => /\.(?:js|css|woff2)$/.test(a)), 'each of its first calls was answered, and each of its files came', { first: FIRST.map((p) => [p, away.first[p] || null]), open: away.open, bad: away.bad });
const { calls: CLOCKS } = JSON.parse(fs.readFileSync(new URL('./fixtures/quiet-hub-calls.json', import.meta.url), 'utf8')), onLoop = away.loop.filter((c) => !/planted-here/.test(c.key) && !CLOCKS[c.key]);   // (what the hub's own clocks ask there is test-quiet-hub's table)
ok(onLoop.length === 0, 'and none of them stood on the hub\'s thread', onLoop.map((c) => `${c.key} — ${c.files.join(', ')} — ${c.at}`));
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await call('Emulation.setTouchEmulationEnabled', { enabled: true });
ok(!!away.see.shelf && away.see.shelf.path === SHELF && /does not answer/.test(away.see.shelf.says), 'a folder on that drive says why it is not shown, and its window keeps it', away.see.shelf);
const before = (await ask({ do: 'read' })).held.length, phone = await load('3-phone'); say('…on a phone', phone);
ok(phone.booted > 0 && phone.see.lines === 1 && phone.see.seen && bare(phone.see.line) === first && phone.see.wide, 'a phone\'s page stands too, with the line, and nothing runs out of its width', { ...phone.see, why: phone.why });
await call('Emulation.clearDeviceMetricsOverride'); await call('Emulation.setTouchEmulationEnabled', { enabled: false });
const stands = await ask({ do: 'read' }), by = new Map(); for (const h of stands.held) by.set(h.key, (by.get(h.key) || 0) + 1);
console.log(`\n  ${stands.held.length} calls stand at the drive, of the hub's 32 threads: ${[...by].map(([k, n]) => `${n} × ${k}`).join('; ')}`);
console.log(`  threads of the hub that stand there themselves: ${[...new Set(stands.stood.map((h) => `${h.key} (${h.files[0]})`))].join('; ') || 'none'}`);
const twice = [...new Set(stands.held.map((h) => J([h.key, h.files])))].map((k) => [k, stands.held.filter((h) => J([h.key, h.files]) === k).length]).filter(([, n]) => n > 2);
ok(stands.held.length > 0 && twice.length === 0, 'the scene is real, calls stand there, and nobody asks one file again and again while its last call is out', twice);
const view = await (await fetch(hub.url('/api/data-drive'))).json(), line2 = (await ev(LOOK)).line; console.log(`  ${view.waiting ? view.waiting.calls : 0} calls more wait in memory`);
const atGate = stands.held.filter((h) => h.key.startsWith('src/server/drive-gate.js › go ')), past = stands.held.filter((h) => !atGate.includes(h)).map((h) => h.key);
// PAST IT, three readers by name, each with one look out at a time: the one that asks whether a file thread still answers, the one that asks whether this drive does (src/server/data-drive.js, by the gate's `past`), and the stall watchdog's thread,
// which reads the source file of a frame (`naming` there). That third comes only where a hold of the hub's thread was sampled while the drive was away: seldom on a quick machine, seen on a slow one; the page is not made to hold for it here
const READERS = [/^src\/server\/fs-canary-worker\.js › /, /^src\/server\/drive-gate\.js › stat › /, /^src\/server\/sync-fs-witness-worker\.js › readSource › /], tooMany = (keys) => keys.filter((k, i) => { const who = READERS.find((re) => re.test(k)); return !who || keys.findIndex((o) => who.test(o)) !== i; });   // → the calls that are none of the three's, and each second one of a reader
ok(atGate.length > 0 && atGate.length <= 14 && past.length <= 3 && tooMany(past).length === 0 && !!view.waiting && view.waiting.calls > 0 && L.test(line2), 'THE GATE IN FRONT OF THE DRIVE: fourteen of the hub\'s 32 threads stand there at the most, whoever asks, and past it one look each of its three own readers at the most (the third, the stall watchdog\'s, only where a hold was sampled meanwhile); the others wait in memory, and the line says how many', { standing: atGate.length, past, tooMany: tooMany(past), waiting: view.waiting, line2 });
{ const three = ['src/server/fs-canary-worker.js › look › stat', 'src/server/drive-gate.js › stat › stat', 'src/server/sync-fs-witness-worker.js › readSource › stat'], fourth = (k) => tooMany([...three, k]), again = 'src/server/sync-fs-witness-worker.js › readSource › realpath', other = 'src/session-store.js › copyOf › readdir';
  ok(tooMany(three).length === 0 && J(fourth(again)) === J([again]) && J(fourth(three[0])) === J([three[0]]) && J(fourth(other)) === J([other]), 'RED CONTROL: a fourth is named, be it the watchdog\'s second look, a second one of the first reader, or a call that is none of theirs', { again: fourth(again), first: fourth(three[0]), other: fourth(other) }); }
ok(stands.held.length - before <= 4, 'one more load leaves next to nothing more there: what stands is not asked a second time', { before, after: stands.held.length, stand: [...by] });

console.log('④ IT ANSWERS AGAIN');
const n0 = answers(); asks.clear(); await ask({ do: 'away', on: false }); await sleep(1500);
const back = await until(async () => { const v = await ev(LOOK); return v.over ? v : null; }, 90000);   // (what waited lands first: the writer looks every ten seconds, and a page of a slow machine hears it later; 主开发 r19592: null after 25 s at a public run, there at the second)
 await shot('4-back.png').catch(() => { });
ok(!!back && back.lines === 1 && /^The drive answers again\. It was away from .+ to .+\.$/.test(back.line), 'the same line says from when to when', back);
const again = [...asks.values()].map((a) => pathOf(a.url)); ok(['/api/maintenance', '/api/settings', '/api/data-drive'].every((p) => again.includes(p)), 'the page asks again what it may have missed', [...new Set(again)]);
await ev(`[...app.wm.windows.values()].find((w) => w.type === 'files')._explorer.refresh({ attended: true }), true`); const shelf = await until(async () => { const v = (await ev(LOOK)).shelf; return v && v.items > 0 ? v : null; }, 10000);
ok(!!shelf && shelf.path === SHELF, 'the folder is there again at a press of its ↻', shelf || (await ev(LOOK)).shelf);
ok(!!(await until(() => answers() > n0, 10000)) && hub.child.exitCode === null, 'the conversation\'s word goes on', { answers: answers(), n0, log: hub.log().slice(-1200) });
console.log(`  pictures: ${SHOTS}`);
cdp.close(); chrome.kill('SIGKILL'); end();
report();
