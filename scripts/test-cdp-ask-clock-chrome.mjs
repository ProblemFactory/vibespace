#!/usr/bin/env node
// THE ASKS' CLOCK over a real Chrome (scripts/cdp-ask-clock.cjs; 主开发 r17704 / r17707). The laws are driven over a stand-in browser by
// test-cdp-ask-clock (fast); here is what only Chrome can say: which words it sends when a page is killed, what still answers when a page is
// held, and what its processes show. Each leg lays a clock of its own with short times, and reads the clock's lines and its ends.
//   ① a promise that settles late: one line, nothing red, the answer arrives
//   ② a page in an endless loop: THE PAGE IS BUSY WITHOUT END
//   ③ a page KILLED, with an ask waiting, and with an ask sent after: red at once, long before the look
//   ④ a page whose process is stopped: THE PAGE STOOD STILL WITHOUT WORK, while a new tab answers
//   ⑤ the whole browser stopped: THE BROWSER STOOD STILL; ended by itself: THE BROWSER IS GONE
//   ⑥ a page the suite closed, or crashed by itself: nothing is said
// The faults come from outside this process's own sockets (a worker thread with its own socket), so the clock cannot take them for the suite's acts.
// WHAT CHROME MUST HAVE SAID OR DONE FIRST IS WAITED FOR, never slept for: the hosted runner's Chrome says a crash 931 to 1293 ms after it, for it
// writes the crash down first, and ⑥ asked after 700 ms (red there twice, 主开发 r17838). A fixed sleep that is left is a quiet time, in which nothing may come, or is tried again (④).
import { scratchDir, freePorts, ASK_CLOCK, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Worker } from 'node:worker_threads';

const require = createRequire(import.meta.url), C = require('./cdp-ask-clock.cjs'), WS = require('ws');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (ASK_CLOCK) ASK_CLOCK.off();   // this suite's own clock would end it at the first page it kills: each leg lays its own
const { ok, report } = checker(), root = scratchDir('ask-clock-chrome'), [P1, P2] = await freePorts(2);
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const until = async (fn, ms = 20000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (fn()) return true; await sleep(20); } return !!fn(); };
const start = async (port, n) => {
  const home = path.join(root, `home${n}`), TMP = path.join(root, `tmp${n}`); fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(TMP, { recursive: true, mode: 0o700 });
  return (await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${path.join(root, `profile${n}`)}`, 'about:blank'],
    { stdio: 'ignore', suite: 'test-cdp-ask-clock-chrome', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: home } })).child;
};
/** One DevTools order from outside: a worker thread has its own sockets, no clock is laid under them. */
const OUTSIDE = "const { workerData: d, parentPort: p } = require('node:worker_threads'); const w = new WebSocket(d.url); w.onopen = () => { w.send(JSON.stringify({ id: 1, method: d.method })); setTimeout(() => { p.postMessage('sent'); w.close(); }, 300); }; w.onerror = () => p.postMessage('no socket');";
const outside = (url, method) => new Promise((res) => { const w = new Worker(OUTSIDE, { eval: true, workerData: { url, method } }); w.on('message', res); w.on('error', (e) => res(e.message)); });

let port = P1;
const json = async (p, method = 'GET') => (await fetch(`http://127.0.0.1:${port}${p}`, { method })).json();
/** A tab with a driver as the suites have it: its wait has no end. `heard` = each word that came, in order. */
async function tab() {
  const t = await json('/json/new?about:blank', 'PUT'), ws = new WS(t.webSocketDebuggerUrl), pend = new Map(), heard = [], t0 = Date.now(); let seq = 0;
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  ws.on('message', (d) => { const m = JSON.parse(String(d)); heard.push([Date.now() - t0, m.id || m.method, m.error ? m.error.message : '']); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  ws.on('close', () => heard.push([Date.now() - t0, 'closed', '']));
  return { id: t.id, url: t.webSocketDebuggerUrl, ws, heard, cdp: (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); }) };
}
const evaluate = (d, expression, more = {}) => d.cdp('Runtime.evaluate', { expression, returnByValue: true, ...more });
const NEVER = { awaitPromise: true };
const CHROME_MS = 10000;   // the longest wait for a word or a deed of Chrome's
const hasSaid = (d, word) => d.heard.some(([, w]) => w === word), says = (d, word) => until(() => hasSaid(d, word), CHROME_MS);
const CRASHED = 'Inspector.targetCrashed';
/** One leg under a clock of its own. */
async function under(times, fn) {
  const out = path.join(root, `out-${Math.random().toString(36).slice(2)}`), fd = fs.openSync(out, 'w'), ends = [], t0 = Date.now();
  const K = C.installAskClock({ WS, out: fd, end: () => ends.push(Date.now() - t0), everyMs: 50, lookMs: 1500, ownMs: 2000, crashMs: 300, burstMs: 400, ...times });
  const said = () => fs.readFileSync(out, 'utf8').split('\n').filter((l) => l.trim());
  try { return await fn({ ends, said, last: () => (said().at(-1) || '').trim(), red: () => ends.length > 0 }); } finally { K.off(); fs.closeSync(fd); }
}
/** What each page process of this suite's browsers worked in `ms`: [{ pid, share }], the busiest first. */
const worked = async (ms) => { const at = () => C.browserProcs().filter((x) => x.kind === 'page'), a = at(), t0 = Date.now(); await sleep(ms); const over = (Date.now() - t0) / 1000; return at().map((x) => ({ pid: x.pid, share: (x.ticks - ((a.find((y) => y.pid === x.pid) || x).ticks)) / 100 / over })).sort((x, y) => y.share - x.share); };
const show = (S) => { for (const l of S.said()) console.log('    | ' + l.trim()); };

let chrome = await start(P1, 1);
try {
  console.log('① a promise that settles late');
  await under({}, async (S) => {
    const d = await tab(), long = evaluate(d, 'new Promise((r) => { window.__go = r; })', NEVER);
    await until(() => S.said().length > 0); await sleep(3500);   // two more looks
    ok(!S.red() && S.said().length === 1 && /its page answers \((?:visible|hidden), complete; its timers run\): a promise the suite waits for, nothing is judged$/.test(S.last()), `① one line, nothing red: ${S.last()}`, S.said());
    await evaluate(d, 'window.__go("at last")'); const got = await Promise.race([long, sleep(5000)]);
    ok(!!got && got.result.result.value === 'at last' && d.heard.every(([, id]) => id === 1 || id === 2), '① the late answer arrives, and the suite heard its own two numbers alone', d.heard);
    d.ws.close();
  });

  console.log('② a page in an endless loop');
  await under({}, async (S) => {
    const d = await tab(); evaluate(d, 'for (;;) { }');
    await until(S.red); show(S);
    ok(S.red() && /^✗ \[asks' clock\] THE PAGE IS BUSY WITHOUT END, the browser is not: a new tab answers, and a page process worked \d+ % of the time/.test(S.last()), '② the last line: the page works without end, the browser does not', S.last());
    const w = await worked(500); ok(w.length > 0 && w[0].share > 0.5, `② CONTROL: the loop is one page process at work (${w.map((x) => Math.round(x.share * 100) + ' %').join(', ')})`, w);
    d.ws.close(); if (w.length) { endId(idOf(w[0].pid)); await until(() => !C.browserProcs().some((x) => x.pid === w[0].pid), CHROME_MS); }   // the loop ends with its process, or ④ would find two at work
  });

  console.log('③ a page that is killed');
  for (const [when, waits] of [['with an ask waiting', true], ['with an ask sent after', false]]) {
    await under({ lookMs: 60000 }, async (S) => {
      const d = await tab(); await evaluate(d, '1'); let answered = null;
      if (waits) { evaluate(d, 'new Promise(() => { })', NEVER).then((m) => { answered = m; }); await evaluate(d, '2'); }   // the small ask behind it is answered: the long one is at the page
      const t0 = Date.now(), sent = await outside(d.url, 'Page.crash');
      if (!waits) { await says(d, CRASHED); evaluate(d, '1 + 1').then((m) => { answered = m; }); }
      await until(S.red, 15000); show(S);
      console.log(`    · what Chrome said (${sent}): ${JSON.stringify(d.heard.slice(1))}; the ask ${answered ? 'was answered: ' + JSON.stringify(answered).slice(0, 160) : 'was never answered'}`);
      ok(S.red() && Date.now() - t0 < 15000 && /^✗ \[asks' clock\] THE PAGE CRASHED, by the browser's own word; the browser lives\. The ask: Runtime\.evaluate/.test(S.last()), `③ killed ${when}: red ${Date.now() - t0} ms after, where the look is a minute away`, S.last());
      d.ws.close();
    });
  }

  console.log('④ a page whose process is stopped');
  await under({}, async (S) => {
    const d = await tab(), alone = (x) => x.length > 0 && x[0].share > 0.6 && (x.length === 1 || x[1].share < 0.3); let w = [];
    for (let n = 0; n < 5 && !alone(w); n++) { const busy = evaluate(d, '(() => { for (const t = Date.now(); Date.now() - t < 1500;) { } })()'); await sleep(200); w = await worked(800); await busy; }   // a loop that began late is asked for again
    const id = w.length ? idOf(w[0].pid) : null;
    ok(!!id && alone(w), `④ CONTROL: the page's own process is known by its work (${w.map((x) => Math.round(x.share * 100) + ' %').join(', ')})`, w);
    endId(id, 'SIGSTOP');
    try { evaluate(d, '1'); await until(S.red); show(S); } finally { endId(id, 'SIGCONT'); }
    ok(S.red() && /^✗ \[asks' clock\] THE PAGE STOOD STILL WITHOUT WORK, the browser did not: a new tab answers, and no page process worked more than \d+ % of the time/.test(S.last()), '④ the last line: the page stood still without work, a new tab answers', S.last());
    d.ws.close();
  });

  console.log('⑤ the browser itself');
  await under({}, async (S) => {
    const d = await tab(), id = idOf(chrome.pid); await evaluate(d, '1');
    endId(id, 'SIGSTOP');
    try { evaluate(d, '2'); await until(S.red); show(S); } finally { endId(id, 'SIGCONT'); }
    ok(S.red() && /^✗ \[asks' clock\] THE BROWSER STOOD STILL: its own port gave no answer either/.test(S.last()), '⑤ stopped: the last line names the browser', S.last());
    d.ws.close();
  });
  await under({}, async (S) => {
    const d = await tab(), v = await json('/json/version'); evaluate(d, 'new Promise(() => { })', NEVER); await evaluate(d, '1');
    const sent = await outside(v.webSocketDebuggerUrl, 'Browser.crash');
    await until(S.red); show(S);
    ok(S.red() && /^✗ \[asks' clock\] THE BROWSER IS GONE: its port takes no connection/.test(S.last()), `⑤ ended by itself (${sent}): the last line says that the browser is gone`, S.last());
  });

  console.log('⑥ a page the suite closed');
  port = P2; chrome = await start(P2, 2);
  await under({ lookMs: 800 }, async (S) => {
    const root0 = new WS((await json('/json/version')).webSocketDebuggerUrl); await new Promise((r) => { root0.on('open', r); });
    for (const how of ['its socket', 'its tab, over the browser\'s socket', 'its tab, over /json/close', 'by its own Page.close']) {
      const d = await tab(); evaluate(d, 'new Promise(() => { })', NEVER); await evaluate(d, '1');
      if (how === 'its socket') d.ws.close(); else if (/browser's socket/.test(how)) root0.send(JSON.stringify({ id: 1, method: 'Target.closeTarget', params: { targetId: d.id } })); else if (/json/.test(how)) await fetch(`http://127.0.0.1:${port}/json/close/${d.id}`); else d.cdp('Page.close');
      await says(d, 'closed');
    }
    await sleep(2500);
    ok(!S.red() && S.said().length === 0, '⑥ closed four ways by the suite itself: nothing is said, nothing is red', S.said());
    root0.close();
  });
  // The look is a minute away: a wait for Chrome's word longer than the look would be a suite that stands, and the clock would be right to look at it.
  await under({ lookMs: 60000, killMs: 0 }, async (S) => {
    const d = await tab(), id = idOf(chrome.pid); await evaluate(d, '1'); evaluate(d, 'new Promise(() => { })', NEVER); await evaluate(d, '2');
    endId(id, 'SIGSTOP'); let early = null;
    try { d.cdp('Page.crash'); await sleep(700); early = hasSaid(d, CRASHED); } finally { endId(id, 'SIGCONT'); }
    const t0 = Date.now(), came = await says(d, CRASHED), ms = Date.now() - t0;
    ok(early === false && came, `⑥ CONTROL: a Chrome held for 700 ms has said nothing by then, where a fixed sleep would have asked it; waited for, it says so (${ms} ms after it went on)`, d.heard);
    await sleep(700);
    ok(hasSaid(d, CRASHED) && !S.red() && S.said().length === 0, '⑥ a page the suite crashed by itself: Chrome says so, and nothing is said, nothing is red', { heard: d.heard, said: S.said() });
    d.ws.close();
  });
} finally { chrome.kill('SIGKILL'); }
report();
