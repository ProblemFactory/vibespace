#!/usr/bin/env node
// test-urgent-notices-chrome — URGENT NOTICES AND PACKETS, AS A PERSON MEETS THEM (row B-8c64): a throwaway hub in a git worktree over a ledger whose day is used up, a stand-in for `claude` behind the
// REAL chat-wrapper that serves an inbox as the CLI does, a job of its conversation that announces with the agent's own tool, and one page, looked at three times: 1280 px in English and in Chinese,
// 390 px in Japanese. The rules by a clock of their own are test-urgent-and-packets and test-urgent-notices (quick).
//   ① the ordinary word waits, and its sender reads when it goes; the urgent one goes in at once and takes it along
//   ② Settings: each limit says how it stands, in the page's language, inside its row
//   ③ the limit set to 0 on the page: an urgent one is held, its sender reads that the user sees it now, and For you has the item with its words and why; the limit given back, it is heard and the item goes by itself
//   ④ the job's card says how many were called urgent and what they started; a real press takes the word away, the next one is told so, and a second press gives it back
//   ⑤ the same line in Session Properties
//   --shots <dir> (or VS_UI_SHOTS_DIR): settings-, item-, job- and properties- for en, zh and ja-390
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-urgent-notices-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';

const TMP = scratchDir('stmp-urgent-notices-chrome'); fs.chmodSync(TMP, 0o700);   // the browser's own temp folder (B-1279)
const require = createRequire(import.meta.url), J = (x) => JSON.stringify(x), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report, counts } = checker({ whole: true });
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed: a session cannot be created here'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-urgent-notices-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2), VNC_ENV = await vncEnv(), BASE = `http://127.0.0.1:${PORT}`;
const root = mintRoot('urgent-notices-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), stub = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), CWD = path.join(home, 'work');
for (const d of ['.claude/sessions', '.config', '.vibespace', 'work'].map((x) => path.join(home, x)).concat(stub, chromeHome)) fs.mkdirSync(d, { recursive: true });

// ── the stand-in: it says which conversation it is, answers each frame it takes, and serves an inbox as the CLI does (its record, its key, its socket) ──
fs.writeFileSync(path.join(stub, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), net = require('net'), crypto = require('crypto'), args = process.argv.slice(2), DIR = ${J(stub)}, HOME = ${J(home)};
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const sid = crypto.randomUUID();
fs.writeFileSync(DIR + '/env-' + process.pid + '.json', JSON.stringify({ pid: process.pid, sid, token: process.env.VIBESPACE_SESSION_TOKEN || null }));
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: sid, model: 'claude-fable-5', cwd: process.cwd(), tools: [], permissionMode: 'default', claude_code_version: '2.1.274' }) + '\\n');
const took = (line, by) => { let m = null; try { m = JSON.parse(line); } catch { } if (!m || m.type !== 'user') return; fs.appendFileSync(DIR + '/took-' + sid, by + ' ' + line + '\\n'); process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, session_id: sid, result: 'ok' }) + '\\n'); };
const reader = (on) => { let b = ''; return (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); if (l.trim()) on(l); } }; };
const reg = path.join(HOME, '.claude', 'sessions'), sock = DIR + '/in-' + process.pid + '.sock', key = crypto.randomBytes(16).toString('hex'), st = fs.readFileSync('/proc/self/stat', 'utf8'), procStart = st.slice(st.lastIndexOf(')') + 2).split(' ')[19];
net.createServer((c) => { let authed = false; c.on('data', reader((l) => { let m = null; try { m = JSON.parse(l); } catch { } if (m && m.type === 'auth') authed = m.token === key; else if (authed) took(l, 'inbox'); })); c.on('error', () => { }); })
  .listen(sock, () => { fs.writeFileSync(path.join(reg, process.pid + '.' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16) + '.key'), key, { mode: 0o600 }); fs.writeFileSync(path.join(reg, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: sid, messagingSocketPath: sock, procStart, startedAt: Date.now() })); });
process.stdin.on('data', reader((l) => took(l, 'typed'))); process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── the hub over the tree's own files; its ledger holds a day of 2000 turns, both limits of a day stand at 2000, and one conversation of another account waits already ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const DAY_KEY = 'spend.unattendedPerIdentityDay', CAP = 2000;
{
  const now = Date.now(), rows = Array.from({ length: CAP }, (_, i) => ({ at: now - 23 * 3600e3 + i * 40e3, reason: 'peer-message', c: i % 4 ? 'aaaaaa' : 'bbbbbb' }));
  fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
  fs.writeFileSync(path.join(wt, 'data', 'spend-budget.json'), J({ v: 1, seq: 1, budget: { v: 1, identities: { 'acct-made-up': rows }, instance: rows.slice(), notices: {}, attended: [], line: [{ cid: 'c0ffee00-0000-4000-8000-00000000000a', key: 'acct-made-up', since: now }] } }));
  fs.writeFileSync(path.join(wt, 'data', 'settings.json'), J({ [DAY_KEY]: CAP, 'spend.unattendedPerInstanceDay': CAP, 'agents.stopBookkeepingNudge': false }));
}
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(stub, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });
const until = async (is, ms = 20000) => { for (const t0 = Date.now(); ;) { const v = await is(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(150); } };
const answers = async (p) => { try { const r = await fetch(`${BASE}${p}`); return r.status === 200 ? await r.json() : null; } catch { return null; } };
const born = () => fs.readdirSync(stub).filter((f) => f.startsWith('env-')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(stub, f), 'utf8')); } catch { return null; } }).filter((x) => x && x.token)[0] || null;
const tool = (args, token) => new Promise((res) => { const p = spawn(process.execPath, [path.join(wt, 'data/bin/vibespace-job'), ...args], { env: { PATH: process.env.PATH, HOME: home, VIBESPACE_API: BASE, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => res({ code, out: out.trim() })); });

// ── the browser: one page, drawn anew for each look ──
let chrome = null, ws = null, cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome?.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);
const pend = new Map(), pageErrors = []; let seq = 0;
armWatchdog({ capMs: 480e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
const WebSocket = require('ws');
const LOOKS = [['en', false], ['zh', false], ['ja', true]], tag = ([lang, phone]) => (phone ? `${lang}-390` : lang);
async function pageOn(url) {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error(`cdp timeout: ${method}`)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); if (m.error) rej(new Error(m.error.message)); else res(m.result); }); sock.send(J({ id, method, params })); });
  const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result.value; };
  const waitFor = async (expr, ms = 15000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } return false; };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  const p = { evalJs, waitFor, press: realClicker({ evalJs, cdp }) };
  p.clear = () => evalJs('(() => { for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id); return true; })()');
  p.as = async ([lang, phone]) => {
    await cdp('Emulation.setTouchEmulationEnabled', phone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    if (p.up) await evalJs(`localStorage.setItem('vibespace.lang', ${J(lang)}); true`);
    await evalJs('window.vsLeft = true'); await cdp('Page.navigate', { url: `${BASE}/` });   // (the page that is left has an app of its own: the new one is told from it by this word)
    if (!await waitFor('!window.vsLeft && !!window.app && Promise.resolve(app.ready).then(() => true)', 30000)) throw new Error('no app after 30 s');
    if (!p.up) { p.up = true; return p.as([lang, phone]); }
    await waitFor(`(app.sidebar._allSessions || []).some((s) => s.webuiId)`); await p.clear();
  };
  /** what a person sees of each row the page's own expression `find` names: its words, whether it lies on the page whole, and whether it is what lies there. A window that is told something new
   *  draws itself anew, at any moment, and a row found before that is off the page: rows are found and measured in ONE look, which counts once every row it measured still stands (15 s at most, a guard against a hang) */
  p.look = (find) => evalJs(`(async () => { const rows = () => ${find}.filter((e) => e.checkVisibility()); for (const t0 = Date.now(); ;) { const seen = rows(), out = []; for (const e of seen) { e.scrollIntoView({ block: 'center' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const r = e.getClientRects()[0], b = e.getBoundingClientRect(), hit = r && document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + r.height / 2); out.push({ text: e.textContent, fits: b.left >= -1 && b.right <= innerWidth + 1 && (!e.clientWidth || e.scrollWidth <= e.clientWidth + 1), there: !!hit && (hit === e || e.contains(hit) || hit.contains(e)) }); }
    const now = rows(); if ((now.length === seen.length && now.every((e, i) => e === seen[i])) || Date.now() - t0 > 15000) return out; } })()`);
  p.drawn = (sel) => p.look(`[...document.querySelectorAll(${J(sel)})]`);
  p.shot = async (name) => { if (!SHOTS) return; await sleep(500); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(r.data, 'base64')); };
  return p;
}
try {
  const up = await hub.ready({ ms: 60000 }) && !!await until(() => answers('/api/jobs'), 60000), frames = [];   // (a hub that just booted answers «starting» for a moment)
  if (!ok(!!up, 'the hub is up', hub.log().slice(-900))) throw new Error('NOT FORMED: no hub');
  ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); ws.on('message', (d) => { try { const m = JSON.parse(String(d)); if (m.type === 'created' || m.type === 'error') frames.push(m); } catch { } });
  ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'un-1', name: 'Harbour', sessionName: 'Harbour' }));
  const made = await until(() => frames.find((m) => m.reqId === 'un-1')), who = await until(born), wid = made && made.sessionId, registered = who && await until(() => fs.existsSync(path.join(home, '.claude/sessions', `${who.pid}.json`)));
  const run = who && await tool(['run', 'sleep 900', '--name', 'harbour watch', '--context', 'a made-up watch'], who.token), id = (/jb-[0-9a-f]{8}/.exec((run && run.out) || '') || [])[0];
  if (!ok(!!wid && !!registered && !!id, 'a conversation of the stand-in, its inbox open, and a job of it', { made, who: !!who, run: run && run.out })) throw new Error('NOT FORMED: no conversation with a job');
  const says = (...a) => tool(['announce', id, ...a], who.token), took = (words) => { try { return fs.readFileSync(path.join(stub, `took-${who.sid}`), 'utf8').split('\n').filter((l) => l.startsWith('inbox ') && l.includes(words)); } catch { return []; } };
  const urgent = async () => ((await answers(`/api/urgent/${who.sid}`)) || {}).urgent || null, capNow = async () => ((await answers('/api/spend/limits-now')) || {}).now || null;
  let nth = 0; const { child, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${wt}-chrome`, 'about:blank'],
    { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome }, suite: 'test-urgent-notices-chrome' }); chrome = child; if (!target) throw new Error('chrome never exposed a CDP page target');
  const page = await pageOn(target.webSocketDebuggerUrl);
  /** one part after another, each to its own end: one that throws is a red of its own, and the next runs (with --shots the page is pictured as a red leaves it) */
  const part = async (name, fn) => { const had = counts.fail; nth++; console.log(name); try { await fn(); } catch (e) { ok(false, `part ${nth} ran to its end`, String((e && e.stack) || e)); } if (counts.fail > had) { try { await page.shot(`red-${nth}`); } catch { } } };

  await part('① what waits, and what does not', async () => {
    const plain = await says('two rooms are lost'), early = took('two rooms are lost').length, alarm = await says('--urgent', 'raid on the north base'), got = await until(() => took('raid on the north base')[0]);
    ok(/not heard yet: .*sent by itself in \d+ min, together with what else waits there\. What cannot wait: --urgent/.test(plain.out) && early === 0, 'the ordinary word at a limit that is used up: its sender reads when it goes, and nothing went', { plain, early });
    ok(/it went in at once/.test(alarm.out) && !!got && got.includes('two rooms are lost') && took('raid on the north base').length === 1, 'the urgent one goes in at once, and what waited rides in the same turn', { alarm, got: got && got.slice(0, 1200) });
    ok((await capNow()).perInstanceDay.used === CAP, 'the limits count it not', await capNow());
  });
  let wentAt = Date.now();   // the last turn there

  await part('② each limit says how it stands', async () => {
    let en = null;
    for (const look of LOOKS) {
      await page.as(look); await page.evalJs(`(app.openSettingAt(${J(DAY_KEY)}), true)`);
      const there = await page.waitFor(`[...document.querySelectorAll('[data-spend-now]')].filter((e) => /\\d/.test(e.textContent)).length === 3`), rows = await page.drawn('[data-spend-now]'), day = rows.find((r) => r.text.includes(String(CAP)));
      if (look[0] === 'en') en = rows.map((r) => r.text);
      ok(there && rows.length === 3 && rows.every((r) => r.fits && r.there) && !!day && (look[0] === 'en' ? /^Right now: 2000 of 2000 used on the account that used most · used up/.test(day.text) : rows.every((r, i) => r.text !== en[i] && !/Right now/.test(r.text))), `Settings, ${tag(look)}: the three limits each say what is used, in the page's language and inside their rows`, { rows });
      await page.evalJs(`(document.querySelector('[data-spend-now=${J(DAY_KEY)}]').scrollIntoView({ block: 'center' }), true)`); await page.shot(`settings-${tag(look)}`);
    }
  });

  let firstId = null;
  await part('③ what cannot go in is shown', async () => {
    await page.as(LOOKS[0]); await page.evalJs(`(app.settings.set(${J(DAY_KEY)}, 0), true)`); const shut = await until(async () => { const n = await capNow(); return n && n.perIdentityDay.cap === 0; });
    await sleep(Math.max(0, wentAt + 32000 - Date.now()));   // (the thirty seconds between two turns have passed: what holds this one is the limit alone)
    const held = await says('--urgent', 'the wall is down'), item = await until(async () => (((await answers('/api/user-todos')) || {}).todos?.open || []).find((i) => i.action && i.action.type === 'urgent-unheard'));
    ok(!!shut && /NOT heard yet: the limit for turns nobody typed is set to 0.*The user sees it now, on every open page and in For you/.test(held.out) && took('the wall is down').length === 0, 'a limit of 0 holds the urgent one too, and its sender reads that the user sees it now', { shut, held });
    firstId = item && item.id; ok(!!item && item.text === 'Not heard yet: the job «harbour-watch» has something urgent for «Harbour»', 'For you has the one item', item);
    let en = '';
    for (const look of item ? LOOKS : []) {
      await page.as(look); await page.evalJs(`(app.openInbox({ itemId: ${J(item.id)} }), true)`); await page.waitFor(`[...document.querySelectorAll('.iw-item')].some((e) => e.checkVisibility() && e.textContent.includes('the wall is down'))`); await sleep(600);
      const seen = (await page.drawn('.iw-item')).find((r) => r.text.includes('the wall is down')) || null, words = seen ? seen.text : ''; if (look[0] === 'en') en = words;
      ok(!!seen && seen.fits && seen.there && words.includes('harbour-watch') && !/Allow or Deny|允许|許可/.test(words) && (look[0] === 'en' ? words.includes('It says: the wall is down') && words.includes('is set to 0') && words.includes('Open the conversation') : words !== en && !words.includes('Not heard yet')), `For you, ${tag(look)}: what was not heard, its words, why, and the way there`, { seen });
      await page.shot(`item-${tag(look)}`);
    }
    await page.evalJs(`(app.settings.set(${J(DAY_KEY)}, ${CAP}), true)`); const heard = await until(() => took('the wall is down')[0], 60000), over = await until(async () => (((await answers('/api/user-todos')) || {}).todos?.resolved || []).find((i) => item && i.id === item.id), 60000);
    wentAt = Date.now(); ok(!!heard && took('the wall is down').length === 1 && !!over, 'the limit is given back on the page: it is heard once, and the item goes by itself', { heard: !!heard, over: over && [over.status, over.resolvedBy] });
  });

  const LINE = `.jobs-win .jobs-card[data-job="${id}"] .jobs-urgent`, card = async () => { await page.evalJs('(app.openJobs({ forceWindow: true }), true)'); const row = `.jobs-win .jobs-card[data-job="${id}"]`; await page.waitFor(`!!document.querySelector(${J(row)})`); if (!await page.evalJs(`!!document.querySelector(${J(`${row}.jobs-open`)})`)) await page.press(`${row} .jobs-name`); return page.waitFor(`!!document.querySelector(${J(LINE)})`); };
  await part('④ the count on the job\'s card, and the person\'s press', async () => {
    const n = await urgent(); ok(!!n && n.n === 2 && n.turns === 2 && n.off === false, 'two were called urgent, and each started a turn', n);
    let en = '';
    for (const look of LOOKS) { await page.as(look); const there = await card(), rows = await page.drawn(LINE), text = rows[0] ? rows[0].text : ''; if (look[0] === 'en') en = text;
      ok(there && rows.length === 1 && rows[0].fits && rows[0].there && (look[0] === 'en' ? text === 'Urgent in 24 hours: 2 from this conversation and its jobs, 2 turns started No longer urgent from here' : text !== en && !/Urgent/.test(text)), `the job's card, ${tag(look)}: how many, what they started, and the press`, { rows }); await page.shot(`job-${tag(look)}`); }
    await page.as(LOOKS[0]); await card(); const p1 = await page.press(`${LINE} button`), gone = await until(async () => { const u = await urgent(); return u && u.off === true; }), said = await page.waitFor(`/^Urgent: taken away from this conversation and its jobs/.test(document.querySelector(${J(LINE)})?.textContent || '')`), next = await says('--urgent', 'the gate is open');
    ok(p1 === true && !!gone && said && /not as urgent: the user took that word away from this conversation and its jobs/.test(next.out), 'one press takes the word away: the line says so, and so is the next sender told', { p1, gone, said, next, miss: page.press.lastMiss }); await page.shot('job-en-taken-away');
    const p2 = await page.press(`${LINE} button`), back = await until(async () => { const u = await urgent(); return u && u.off === false; }); ok(p2 === true && !!back, 'and a second one gives it back', { p2, back, miss: page.press.lastMiss });
  });

  await part('⑤ Session Properties', async () => {
    let en = '';
    for (const look of LOOKS) { await page.as(look); await page.evalJs(`(app.openSessionProps((app.sidebar._allSessions || []).find((s) => s.webuiId === ${J(wid)}), {}), true)`);
      const VALUE = `[...document.querySelectorAll('.session-detail-value')].filter((e) => e.checkVisibility() && e.querySelector('.task-detail-btn') && /^\\D*(24|2)\\D/.test(e.textContent) && / 2 | 2|2 /.test(e.textContent)).slice(0, 1)`;   // (never by a mark set on it: the next draw of the window has a row without one)
      const there = await page.waitFor(`${VALUE}.length === 1`), rows = await page.look(VALUE), text = rows[0] ? rows[0].text : ''; if (look[0] === 'en') en = text;
      ok(there && rows.length === 1 && rows[0].fits && rows[0].there && (look[0] === 'en' ? text.startsWith('Urgent in 24 hours: 2 from this conversation and its jobs, 2 turns started') : text !== en && !/Urgent/.test(text)), `Session Properties, ${tag(look)}: the same line`, { rows, text: there ? null : await page.evalJs(`[...document.querySelectorAll('.session-detail-value')].map((e) => e.textContent.slice(0, 80)).slice(0, 30)`) }); await page.shot(`properties-${tag(look)}`); }
  });
  await part('⑥ a second one is news again, and its button opens the conversation', async () => {
    await page.as(LOOKS[0]); await page.evalJs(`(app.settings.set(${J(DAY_KEY)}, 0), true)`); await until(async () => { const n = await capNow(); return n && n.perIdentityDay.cap === 0; }); await sleep(Math.max(0, wentAt + 32000 - Date.now()));   // (as in ③)
    const muted = await page.evalJs(`(() => { const s = (app.sidebar._allSessions || []).find((x) => x && x.webuiId === ${J(wid)}); if (!s) return null; app.mutes.mute(s, true); return app.mutes.quiet(s); })()`);   // round 1034: from a conversation that is muted too
    const held = await says('--urgent', 'the mole is breached'), item = await until(async () => (((await answers('/api/user-todos')) || {}).todos?.open || []).find((i) => i.action && i.action.type === 'urgent-unheard')), card = !!item && await page.waitFor(`!!document.querySelector('.ut-announce .uta-card[data-id="${item.id}"]')`);
    ok(muted === true && /The user sees it now/.test(held.out) && !!item && !!firstId && item.id !== firstId && card, 'the open page shows its arrival, as it did the first one\'s, though the conversation is muted', { muted, held, id: item && item.id, firstId, card }); await page.shot('arrival-en');
    await page.evalJs(`(() => { const s = (app.sidebar._allSessions || []).find((x) => x && x.webuiId === ${J(wid)}); if (s) app.mutes.mute(s, false); return true; })()`);
    await page.evalJs(`(app.openInbox({ itemId: ${J(item && item.id)} }), true)`); const BUTTON = `([...document.querySelectorAll('.iw-act-primary')].find((e) => e.checkVisibility() && e.textContent.trim() === 'Open the conversation'))`, there = await page.waitFor(`!!${BUTTON}`);   // (found by the press itself, never by a mark: For you draws itself anew too)
    const before = await page.evalJs(`[...app.sessions.values()].some((v) => v && v.sessionId === ${J(wid)})`), p1 = await page.press(BUTTON), open = await page.waitFor(`[...app.sessions.values()].some((v) => v && v.sessionId === ${J(wid)})`), jobs = await page.evalJs(`!!document.querySelector('.jobs-win')`);
    ok(there && !before && p1 === true && open && !jobs, 'a press of «Open the conversation» opens that conversation, and not the job in Background Work', { there, before, p1, open, jobs, miss: page.press.lastMiss }); await page.shot('opened-en');
    await page.evalJs(`(app.settings.set(${J(DAY_KEY)}, ${CAP}), true)`); const over = await until(async () => (((await answers('/api/user-todos')) || {}).todos?.resolved || []).find((i) => item && i.id === item.id), 60000); ok(!!over && over.resolvedBy === 'heard', '…and it closes as heard once the limit is given back', over && [over.status, over.resolvedBy]);
  });
  ok(pageErrors.length === 0, 'the page threw nothing', pageErrors.slice(0, 5));
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
try { ws?.close(); } catch { }
report();
