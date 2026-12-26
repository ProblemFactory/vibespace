#!/usr/bin/env node
// A CALL THAT ENDED WITHOUT A RESULT OF ITS OWN, ON A REAL PAGE (row B-1b6a). A THROWAWAY hub in a git worktree + headless chrome over raw CDP; a
// fake HOME holds one claude conversation with a call for every name of src/permission-outcome.js CALL_ENDS, each ended by the program's own
// sentence (read off the table, never re-typed), one of an agent, and a run of four: a good one, a skipped one, one without a result, one that failed.
//   ① each kind, light and dark: its words stand in the card's own line, in sight while the fold behind them is closed, in no error colour; opened,
//      the program's sentence is in the neutral colour too. The call that failed is an open red «Error» on the same page
//   ② the run's head counts ONE error of the four
//   ③ news of a call's request alone, on the page as it stands: the head and the line under it change together; a helper's request, a question to
//      the person that ended with no answer known, a message for the person that was skipped, and the mark of the compact look
//   ④ zh: the same page in the Chinese words
// What each sentence is called and what a live card says ⇒ test-call-ends (fast), its red controls with it.
//   SHOTS: a picture of each kind in both themes, the run, one opened, the zh page (--shots <dir> or VS_UI_SHOTS_DIR)
// Run: node scripts/test-call-ends-chrome.mjs   (SKIPs without chrome)
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, scratchDir } from './scratch.mjs';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { startChrome } from './cdp-page-target.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of the browser's start…

const SCRUB_TMP = scratchDir('stmp-call-ends-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // …which drops the run's TMPDIR: this suite's own
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const PO = require(path.join(repo, 'src/permission-outcome.js')), H = require(path.join(repo, 'src/helper-ask.js'));
const ZH = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default;
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('call-ends-chrome'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile');
for (const d of [fakeHome, chromeHome, profile]) fs.mkdirSync(d, { recursive: true });
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-call-ends-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// ── the conversation ──
const sentenceOf = (why) => PO.PERMISSION_OUTCOME_ROWS.find((r) => PO.ROW_ENDS[r.id] === why).text;
const KINDS = PO.CALL_ENDS.map((why) => ({ why, id: `toolu_${why.replace(/-/g, '_')}`, words: H.callEndWords(why) }));
const COMMANDS = ['npm test', 'git push origin main', 'curl -s https://example.org/status', 'make release', 'node scripts/report.mjs', 'python3 tidy.py', 'npm run build', 'git merge topic'];
const SID = '5b5b5b5b-1111-4222-8333-1b6a00000001', cwd = path.join(root, 'proj'); fs.mkdirSync(cwd, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', cwd.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const lines = [];
const put = (type, message) => { const i = lines.length + 1; lines.push({ type, uuid: `u-${i}`, parentUuid: i > 1 ? `u-${i - 1}` : null, timestamp: new Date(1700000000000 + i * 1000).toISOString(), sessionId: SID, cwd, message }); };
const says = (text) => put('assistant', { role: 'assistant', id: `msg-${lines.length + 1}`, model: 'claude-fable-5', content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 } });
const call = (id, name, input, text, isError) => {
  put('assistant', { role: 'assistant', id: `msg-${lines.length + 1}`, model: 'claude-fable-5', content: [{ type: 'tool_use', id, name, input }], usage: { input_tokens: 10, output_tokens: 5 } });
  put('user', { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text, ...(isError ? { is_error: true } : {}) }] });
};
put('user', { role: 'user', content: [{ type: 'text', text: 'ENDS-MARKER run the release steps' }] });
KINDS.forEach((k, i) => { says(`Step ${i + 1}.`); call(k.id, 'Bash', { command: COMMANDS[i % COMMANDS.length] }, sentenceOf(k.why), true); });
says('A helper next.'); call('toolu_agent', 'Agent', { description: 'Survey the tests', prompt: 'Read the tests' }, sentenceOf('not-run'), true);
says('A question.'); call('toolu_question', 'AskUserQuestion', { questions: [{ question: 'Which branch?', header: 'Branch', options: [{ label: 'main', description: 'the default' }, { label: 'next', description: 'the other' }], multiSelect: false }] }, sentenceOf('no-result'), true);
says('A message.'); call('toolu_to_person', 'SendUserMessage', { message: 'The build is done' }, sentenceOf('not-run'), true);
says('Four in one go.');
call('toolu_run_good', 'Bash', { command: 'ls' }, 'README.md', false);
call('toolu_run_skipped', 'Bash', { command: 'npm publish' }, sentenceOf('not-run'), true);
call('toolu_run_noresult', 'Bash', { command: 'git tag v2' }, sentenceOf('no-result'), true);
call('toolu_run_failed', 'Bash', { command: 'make' }, 'Exit code 2\nmake: *** No rule to make target', true);
says('Done.');
fs.writeFileSync(path.join(projDir, `${SID}.jsonl`), lines.map((r) => JSON.stringify(r)).join('\n') + '\n');

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_OPEN: '1' } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${profile}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, polls: 40, everyMs: 250 });
process.on('exit', () => {
  try { chrome.kill('SIGKILL'); } catch { }
  try { hub.stop(); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
});

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, ms = 20000) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v || Date.now() - t0 > ms) return v; await sleep(150); } };
const shot = async (name, box) => { if (!SHOTS || !box) return; const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.max(1, box.w), height: Math.max(1, box.h), scale: 2 } }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };

// ── the page: `V` its history view, `cardOf` the drawn card of a call ──
const IN = `const V = app.sessions.get(window.__ends), L = V && V._messageList; const cardOf = (id) => L && [...L.querySelectorAll('.chat-msg')].find((e) => e._rawMsg && e._rawMsg.toolCallId === id) || null;
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };`;
const inPage = (body) => evalJs(`(() => { ${IN} ${body} })()`);
const openPage = async (lang) => {
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await until('!!(window.app && app.wm)', 30000); await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
  await cdp('Page.reload'); await until('!!(window.app && app.wm)', 30000); await evalJs('app.ready'); await until(`!document.getElementById('loading-screen')`, 30000);
  await evalJs(`(async () => { const before = new Set(app.wm.windows.keys()); app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(cwd)}, 'ends', { backend: 'claude', backendSessionId: ${JSON.stringify(SID)} });
    window.__ends = [...app.wm.windows.keys()].find((k) => !before.has(k)); for (let i = 0; i < 200 && !app.sessions.get(window.__ends); i++) await new Promise((r) => setTimeout(r, 50)); return true; })()`);
  const drawn = await until(`(() => { ${IN} return !!cardOf('toolu_run_failed') && !!cardOf(${JSON.stringify(KINDS[0].id)}) && L.querySelectorAll('.chat-run-header').length >= ${KINDS.length + 1}; })()`, 60000);
  const label = await inPage(`const c = cardOf('toolu_run_failed'); let h = c; while (h && !h.classList.contains('chat-run-header')) h = h.previousElementSibling; return h ? h.querySelector('.chat-run-label').textContent : null;`);
  await inPage(`V._noteUserNav('picture'); V._setPinned(false, 'picture'); for (const h of [...L.querySelectorAll('.chat-run-header')]) if (!h.classList.contains('open')) h.click(); return true;`);   // every run opened, as a press does
  await until(`(() => { ${IN} return ${JSON.stringify(KINDS.map((k) => k.id))}.every((id) => cardOf(id) && cardOf(id).getBoundingClientRect().height > 0); })()`);
  return { drawn: drawn === true, label };
};
const wear = async (theme) => { await evalJs(`app.themeManager.apply(${JSON.stringify(theme)}, { store: false }); true`); await sleep(400); };
/** one card, scrolled into sight and at rest → what the person sees of its end */
const look = async (id) => {
  await inPage(`const c = cardOf(${JSON.stringify(id)}); V._noteUserNav('picture'); V._setPinned(false, 'picture'); V._scrollElStable(c, { fit: true }); return true;`);
  let last = null;
  for (let i = 0, still = 0; i < 40 && still < 4; i++) { const y = await inPage(`return box(cardOf(${JSON.stringify(id)})).y;`); still = y === last ? still + 1 : 0; last = y; await sleep(100); }
  return inPage(`const c = cardOf(${JSON.stringify(id)}), lb = box(L), cb = box(c), end = c.querySelector('summary.chat-agent-stopped, div.chat-agent-stopped'), err = c.querySelector('.chat-tool-error-label'), head = end || err, hb = head && box(head), d = head && head.closest('details');
    return { text: head ? head.textContent : null, grey: !!end && !err, red: !!err && !end, open: !!(d && d.open), color: head ? getComputedStyle(head).color : null, words: d ? getComputedStyle(d.querySelector('pre')).color : null,
      seen: !!hb && hb.h > 0 && hb.w > 0 && hb.y >= lb.y - 1 && hb.y + hb.h <= lb.y + lb.h + 1, box: { x: cb.x, y: cb.y, w: Math.min(cb.w, lb.w), h: cb.h } };`);
};

try {
  ok(await hub.ready().then(() => true, () => false), 'the hub boots');
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  const en = await openPage('en');
  ok(en.drawn, `the conversation is drawn: a call for each of the ${KINDS.length} names, one of an agent, a run of four`);
  for (const theme of ['light', 'dark']) {
    console.log(`① ${theme}`);
    await wear(theme);
    const failed = await look('toolu_run_failed');
    ok(failed.red === true && failed.open === true && /Error/.test(failed.text) && failed.seen === true, 'the call that failed is an open red «Error»', failed);
    for (const k of KINDS) {
      const c = await look(k.id);
      ok(c.text === `${k.words.icon} ${k.words.text}` && c.grey === true && c.open === false && c.seen === true && c.color !== failed.color, `${k.why}: «${c.text}» in the card's own line, its fold closed, not in the error's colour`, c);
      await shot(`${theme}-${k.why}.png`, c.box);
    }
    const agent = await look('toolu_agent');
    ok(agent.text === '✗ Not run' && agent.grey === true && agent.open === false && agent.seen === true && agent.color !== failed.color, 'an agent that was never started: the same line', agent);
    await shot(`${theme}-agent.png`, agent.box);
    const skipped = KINDS.find((k) => k.why === 'not-run');
    await inPage(`cardOf(${JSON.stringify(skipped.id)}).querySelector('summary.chat-agent-stopped').click(); return true;`);
    const opened = await look(skipped.id);
    ok(opened.open === true && opened.words !== failed.color && opened.words !== null, 'opened, the program\'s sentence is in the neutral colour', opened);
    await shot(`${theme}-opened.png`, opened.box);
    await inPage(`cardOf(${JSON.stringify(skipped.id)}).querySelector('summary.chat-agent-stopped').click(); return true;`);
    const last = await look('toolu_run_good'), end = await inPage(`return box(cardOf('toolu_run_failed'));`), top = await inPage(`let h = cardOf('toolu_run_good'); while (h && !h.classList.contains('chat-run-header')) h = h.previousElementSibling; return h ? box(h) : null;`);
    await shot(`${theme}-run.png`, top && { x: last.box.x, y: top.y, w: last.box.w, h: Math.min(end.y + end.h, 900) - top.y });
  }
  console.log('② the run\'s head');
  ok(/ · 1 ✗(?: · |$)/.test(en.label || ''), `four calls — a good one, a skipped one, one without a result, one that failed: «${en.label}»`, en.label);
  console.log('③ the request');
  await wear('light');
  const NOT = 'Not run — the request was withdrawn or the turn ended before an answer', wordsOf = (why) => { const w = H.callEndWords(why); return `${w.icon} ${w.text}`; };
  // an edit as the hub sends one, through the page's own handler → what stands on the card then
  const news = async (id, fields) => { await inPage(`V._onEditMessage(cardOf(${JSON.stringify(id)})._rawMsg.id, ${JSON.stringify(fields)}); return true;`); return inPage(`const c = cardOf(${JSON.stringify(id)}), w = (q) => { const e = c.querySelector(q); return e ? e.textContent.trim() : null; }; return { head: w('summary.chat-agent-stopped, div.chat-agent-stopped'), line: w('.chat-permission-resolved'), red: !!c.querySelector('.chat-tool-error-label') };`); };
  const req = (more) => ({ permission: { requestId: 'r-1', toolName: 'Bash', input: { command: 'x' }, suggestions: [], ...more } }), idOf = (why) => KINDS.find((k) => k.why === why).id;
  const back = await news(idOf('cut-off'), req({ resolved: 'cancelled' })), let_ = await news(idOf('cut-off'), req({ resolved: 'cancelled', letRun: true, endedWhy: 'cut-off' }));
  ok(back.head === '✗ Not run' && back.line === '✗ ' + NOT, 'a call that was cut off, and then its request taken back: head and line say that it did not run', back);
  ok(let_.head === wordsOf('cut-off') && let_.line === wordsOf('cut-off'), '…let go by a rule: both say that it stopped before it finished', let_);
  const open_ = await news(idOf('no-result'), req({ resolved: 'unknown', endedWhy: 'no-result' })), late = await news(idOf('not-run'), req({ resolved: 'allowed', late: { state: 'waiting' } }));
  ok(open_.head === wordsOf('no-result') && open_.line === wordsOf('no-result'), 'no result came: the same words in both', open_);
  const wait = H.lateAllowWords({ state: 'waiting' }); ok(late.head === `${wait.icon} ${wait.text}` && late.line === late.head, 'allowed late: both wait for the agent\'s word', late);
  const asked = await news('toolu_question', { permission: { ...req({ resolved: 'unknown', endedWhy: 'no-result' }).permission, toolName: 'AskUserQuestion', kind: 'user_input', questions: [] } });
  ok(asked.line === wordsOf('no-result') && asked.head === wordsOf('no-result'), 'a question to the person, no answer known: how it ended, never «Answered»', asked);
  const helper = await news('toolu_agent', { helperAsks: [{ requestId: 'r-h', toolName: 'Bash', toolUseId: 'toolu_theirs', input: { command: 'make' }, resolved: 'unknown', endedWhy: 'session-ended' }] });
  ok(!!helper.line && helper.line.startsWith(wordsOf('session-ended') + ' · Bash'), 'a helper\'s request on its card says why', helper);
  const message = await look('toolu_to_person');
  ok(message.text === '✗ Not run' && message.grey === true && message.seen === true && await inPage(`return !cardOf('toolu_to_person').querySelector('.chat-userchan-error, .chat-userchan-failed');`), 'a message for the person that was skipped: not run, and no failure', message);
  await shot('light-message.png', message.box);
  const marks = await inPage(`const R = V._renderers, was = R._compact; R._compact = true; try { return [${JSON.stringify(idOf('by-plugin'))}, 'toolu_run_skipped', 'toolu_run_failed', 'toolu_run_good'].map((id) => R.renderToolMsg(cardOf(id)._rawMsg).querySelector('.chat-role-tool').textContent); } finally { R._compact = was; }`);
  ok(marks.join(' ') === '? ✗ ✗ ✓', 'the compact look\'s mark goes by the same words', marks);
  console.log('④ zh');
  const zh = await openPage('zh'); await wear('light');
  const wordsZh = [];
  for (const k of KINDS) { const c = await look(k.id), key = k.why === 'not-run' ? 'call::Not run' : k.words.text; wordsZh.push({ why: k.why, ok: typeof ZH[key] === 'string' && c.text === `${k.words.icon} ${ZH[key]}` && c.seen === true, text: c.text }); await shot(`zh-${k.why}.png`, c.box); }
  ok(zh.drawn && wordsZh.every((x) => x.ok), 'every kind in its Chinese words', wordsZh);
  const names = [...['light', 'dark'].flatMap((th) => [...KINDS.map((k) => `${th}-${k.why}.png`), `${th}-agent.png`, `${th}-opened.png`, `${th}-run.png`]), 'light-message.png', ...KINDS.map((k) => `zh-${k.why}.png`)];
  if (SHOTS) ok(names.every((f) => fs.existsSync(path.join(SHOTS, f))), `the ${names.length} pictures are written`);
} catch (e) {
  ok(false, 'the run did not throw', e && e.stack);
}
console.log(SHOTS ? `shots: ${SHOTS}` : '');
report();
