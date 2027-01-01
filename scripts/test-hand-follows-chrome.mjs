#!/usr/bin/env node
// THE PAGE FOLLOWS THE HAND, WHATEVER ELSE STANDS ON IT (主开发 r19456, r19473). A key in a box, a pointer moving over an ordinary chat, over a very
// long one, and over the strip beside it: each costs the page what an ordinary conversation costs it, not more because a long one is on show.
//
// The real hub, the real page, a real Chrome that records its own trace. NEVER A NUMBER OF MILLISECONDS IN A VERDICT (a busy machine makes every
// one of them longer): counts (elements in the page, elements whose style is reckoned anew), and the work of one act beside the long
// conversation against the same act beside an ordinary one, taken in turns in one run. No screen and no graphics here: this is the page's own
// part; what the glass costs is not read.
//   ① the strip beside a chat of 26000 turns: its elements, and one message more
//   ② the hand: a key, a move over an ordinary chat, over the long one, over its strip
//   ⑤ words marked in the long one, which is left on another desktop: the pointer pays for them no more, and they stand marked again on the way back
//   ⑥ a chat dragged by its title: a step reckons the style of its frame, never of what is inside it, and it comes along
//   ⑦ the wheel over a chat that covers a pane which takes the wheel for itself: the browser's own list of places has none there that asks the page's thread first
//   ③ RED: the same page with an element for each turn (the release before) fails them, and a window hidden at each step of its drag fails ⑥
//   ④ a conversation compacted hundreds of times, in the compact layout: a red mark under the hand, a press that shakes, the way back to the newest
//     message; a picture at rest and one under the pointer (--shots <dir> or VS_UI_SHOTS_DIR)
// Run: node scripts/test-hand-follows-chrome.mjs   (SKIPs without chrome)
import { anchored, freePorts, scratch, scratchDir, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // THE ONE SCRUB of a browser's start
import { buildClientBundle } from './client-bundle.mjs';
import { elementDragger } from './gutter-drag.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), WebSocket = require('ws'), REPO = path.resolve(new URL('..', import.meta.url).pathname), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { ok, report } = checker(), { fixtureLitter } = require('../src/fixture-guard.js'), REAL = path.join(os.homedir(), '.claude', 'projects'), names = () => { try { return fs.readdirSync(REAL); } catch { return []; } }, realBefore = new Set(names());
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p)); if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-hand-follows-chrome') : null;
const [PORT, CDP] = await freePorts(2), root = mintRoot('hand-follows'), wt = path.join(root, 't'), home = path.join(root, 'home'), CWD = scratch('hand-follows-cwd'), PROJ = path.join(home, '.claude', 'projects', CWD.replace(/[/._]/g, '-')), TMP = scratchDir('hand-follows-tmp'); fs.chmodSync(TMP, 0o700);
for (const d of ['home/.claude/projects', 'home/.claude/sessions', 'home/.config', 'home/.vibespace', 'chrome-home', 't']) fs.mkdirSync(path.join(root, d), { recursive: true }); fs.mkdirSync(PROJ, { recursive: true }); fs.mkdirSync(CWD, { recursive: true });

// ── made-up conversations: the long one, two ordinary ones (one under the hand, one where the long one stood), and one compacted again and again ──
const TURNS = 26000, LONG = fixtureSid('1'), HAND = fixtureSid('2'), OTHER = fixtureSid('3'), PRESSED = fixtureSid('4');
const user = (i, at, content, more = {}) => J({ type: 'user', message: { role: 'user', content }, uuid: `u-${i}`, timestamp: at, ...more }), agent = (i, at, text) => J({ type: 'assistant', message: { id: `m-${i}`, role: 'assistant', model: 'claude-opus-4-1', content: [{ type: 'text', text }], usage: { input_tokens: 5, output_tokens: 3 } }, uuid: `a-${i}`, timestamp: at });
const write = (sid, n, words) => { const lines = []; let t = Date.now() - (n + 1) * 60e3; const at = () => new Date(t += 30e3).toISOString(); for (let i = 0; i < n; i++) lines.push(user(i, at(), `question ${i}`, { promptSource: 'typed' }), agent(i, at(), `answer ${i} ${'word '.repeat(words)}`)); fs.writeFileSync(path.join(PROJ, sid + '.jsonl'), lines.join('\n') + '\n'); };
write(LONG, TURNS, 3); write(HAND, 60, 40); write(OTHER, 60, 40);
const COMPACTIONS = (() => { // twelve busy days, in each of them notices nobody typed, the person now and then, and more and more compactions; long enough on the disk to be drawn by the whole file's map
  const lines = [], N = 4200, begin = Date.now() - 12 * 864e5; let pressed = 0;
  for (let i = 0; i < N; i++) { const day = Math.floor(i / N * 12), t = begin + day * 864e5 + ((i / N * 12) % 1) ** 1.4 * 9 * 36e5, at = (s) => new Date(t + s * 1000).toISOString();
    if (i % 90 === 7) lines.push(user(i, at(0), `what the person asked, ${i}`, { promptSource: 'typed' })); else if (i % (day > 6 ? 6 : 14) === 3 && pressed < 500) { pressed++; lines.push(user(i, at(0), 'This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion.', { isCompactSummary: true })); } else lines.push(user(i, at(0), `<task-notification>\n<task-id>t${i}</task-id>\n<summary>the run ${i} came home</summary>\n</task-notification>`, { origin: { kind: 'task-notification' } }));
    lines.push(agent(i, at(5), `${'What came of it is told at some length, so that each of its lines reaches the right edge of the window. '.repeat(i > N - 40 ? 4 : 90)}(${i})`)); }
  fs.writeFileSync(path.join(PROJ, PRESSED + '.jsonl'), lines.join('\n') + '\n'); return pressed; })();

// ── the tree: a plain copy of this checkout; its bundle is built here, once as it is and once with an element for each turn ──
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) fs.cpSync(path.join(REPO, f), path.join(wt, f), { recursive: true }); fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(REPO, 'package.json')).version)};\n`);
const build = () => buildClientBundle({ repo: REPO, root: wt, outFile: path.join(wt, 'public/bundle.js') }); build();
const STRIP = path.join(wt, 'src/lib/chat-minimap.js'), anElementATurn = () => { fs.writeFileSync(STRIP, anchored(fs.readFileSync(STRIP, 'utf8'), '    this._light(this._litTurn);\n  }\n', "    this._light(this._litTurn);\n    this._minimap.querySelectorAll('.planted').forEach((e) => e.remove());\n    for (const p of at) if (p !== null) { const e = document.createElement('div'); e.className = 'planted'; e.style.cssText = `position:absolute;width:100%;height:2px;background:var(--accent);opacity:.4;top:${p * 100}%`; this._minimap.appendChild(e); }\n  }\n", 'an element for each turn')); build(); };
const FEED = path.join(wt, 'src/lib/drag-feed.js'), hiddenAtEachStep = () => fs.writeFileSync(FEED, anchored(fs.readFileSync(FEED, 'utf8'), "const hit = look('pointerEvents', 'none');", "const hit = look('visibility', 'hidden');", 'the look under a dragged window'));

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...await vncEnv(), HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
// A MOUSE, as a desk has one (test-feedback-ui's): a headless Chrome on a machine with none answers «hover: none», and the strip then takes no pointer
const REAL_MOUSE = '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, REAL_MOUSE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: path.join(root, 'chrome-home') } });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } try { fs.rmSync(CWD, { recursive: true, force: true }); } catch { } });

const open = async (url) => { const ws = new WebSocket(url, { maxPayload: 1 << 29 }); await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); }); let seq = 0; const pend = new Map(), on = {}; ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method && on[m.method]) on[m.method](m.params); });
  return { on, send: (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(J({ id, method, params })); }) }; };
let P, B; const ev = async (e) => { const r = await P.send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(J(r.result.exceptionDetails).slice(0, 500)); return r.result?.result?.value; };
const until = async (e, ms = 60000) => { const t = Date.now(); for (;;) { const v = await ev(e).catch(() => null); if (v || Date.now() - t > ms) return v; await sleep(200); } };
/** what the page's main thread did for `act`, n times → { work: of one, all the parts of a frame together, the thread's own time (not what a busy machine made it wait); styled: elements whose style was reckoned; walks: how often the browser looked for the drawn place of a selection's end } */
const PARTS = ['EventDispatch', 'LayoutView::HitTest', 'UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit'];
const CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink'];
const traced = async (act, n = 1, cats = CATS) => {
  const got = []; let done; const end = new Promise((r) => { done = r; }); B.on['Tracing.dataCollected'] = (p) => { got.push(...p.value); }; B.on['Tracing.tracingComplete'] = () => done();
  await B.send('Tracing.start', { traceConfig: { includedCategories: cats, excludedCategories: ['*'] }, transferMode: 'ReportEvents' });
  for (let i = 0; i < n; i++) { await act(i); await ev('__painted()'); } await B.send('Tracing.end'); await end; const mine = got.filter((e) => e.ph === 'X' && PARTS.includes(e.name));
  return { work: mine.reduce((s, e) => s + (e.tdur ?? e.dur ?? 0), 0) / 1000 / n, styled: mine.filter((e) => e.name === 'UpdateLayoutTree').reduce((s, e) => s + ((e.args && e.args.elementCount) || 0), 0), walks: got.filter((e) => e.name === 'VisibleUnits::canonicalPosition').length };
};
const mid = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)], round = (x) => Math.round(x * 100) / 100, mouse = (x, y) => P.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
const view = (sid) => `[...app.sessions.values()].find((v) => v && v._messageList && v._getSessionIds && (v._getSessionIds().backendSessionId === ${J(sid)} || v._getSessionIds().sessionId === ${J(sid)}))`, middle = (sid) => ev(`(() => { const r = ${view(sid)}._messageList.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
let first = true; const fresh = async () => { if (first) await P.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); first = false; await P.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); if (!await until('!!(window.app && window.app.ready && window.app.wm)')) throw new Error('NOT FORMED: the page never stood');
  // the page is laid out again and its loading screen is gone: until then that screen lies over everything, and no press and no wheel reaches a chat
  if (!await until(`Promise.resolve(app.ready).then(() => !document.getElementById('loading-screen'))`)) throw new Error('NOT FORMED: the loading screen never went');
  await ev(`window.__painted = () => new Promise((r) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => r(1); c.port2.postMessage(0); })), 1`); await sleep(800); };
const stands = async (sid, x) => { await ev(`app.viewSession(${J(sid)}, ${J(CWD)}, ${J('chat ' + sid.slice(-4))}), 1`); if (!await until(`(() => { const v = ${view(sid)}; return !!v && v._messageList.querySelectorAll('.chat-msg').length > 5 && v._chatMinimap && !v._chatMinimap._minimap.classList.contains('hidden'); })()`, 120000)) throw new Error('NOT FORMED: a chat, or its strip, never stood: ' + sid);
  await ev(`(() => { const s = ${view(sid)}.winInfo.element.style; Object.assign(s, { left: '${x}px', top: '20px', width: '660px', height: '760px' }); })(), 1`);
  if (!await until(`(() => { const v = ${view(sid)}, m = v._chatMinimap; return Math.abs(m._height - v._messageList.clientHeight) <= 4; })()`, 10000)) throw new Error('NOT FORMED: a strip was never drawn for the size of its window: ' + sid); };

/** the page anew: the chat under the hand on the left; on the right the long one and an ordinary one, one of them on show */
const scene = async () => {
  await fresh(); for (const [sid, x] of [[HAND, 10], [LONG, 700], [OTHER, 700]]) await stands(sid, x);
  const show = async (sid) => { await ev(`(() => { const id = (s) => (s).winInfo.id; app.wm.minimize(id(${view(sid === LONG ? OTHER : LONG)})); app.wm.restore(id(${view(sid)})); app.wm.focusWindow(id(${view(HAND)})); })(), 1`); await sleep(700); };
  const strip = (sid) => `${view(sid)}._chatMinimap`, facts = (sid) => ev(`(() => { const m = ${strip(sid)}; return [m.stripState().turns.length, m._minimap.querySelectorAll('*').length]; })()`), [known, elements] = await facts(LONG), [fewKnown, few] = await facts(OTHER);
  await show(LONG); const at = await middle(HAND), spot = await middle(LONG), bar = await ev(`(() => { const r = ${strip(LONG)}._minimap.getBoundingClientRect(); return { x: r.right - 7, y: r.top + r.height / 2 }; })()`);
  const more = (sid) => traced(() => ev(`(() => { const m = ${strip(sid)}; m.addTurn({ role: 'user', startIdx: m._total, ts: Date.now(), preview: 'one more' }, m._total + 1); })(), 1`)), styled = (await more(LONG)).styled;
  await ev(`(() => { const t = document.createElement('textarea'); t.id = '__box'; t.style.cssText = 'position:absolute;left:20px;bottom:6px;width:300px;height:40px;z-index:99999'; document.body.appendChild(t); return 1; })()`);
  const wander = (p, dy) => (i) => mouse(p.x + (i % 5), p.y + (i % 2 ? dy : -dy)), key = (i) => P.send('Input.dispatchKeyEvent', { type: 'char', text: 'abcde'[i % 5] }), ACTS = { hover: [at, 60], over: [spot, 60], strip: [bar, 150] };
  const got = Object.fromEntries(['hover', 'over', 'strip', 'key'].map((w) => [w, { long: [], other: [] }]));
  for (let r = 0; r < 5; r++) for (const [k, sid] of r % 2 ? [['other', OTHER], ['long', LONG]] : [['long', LONG], ['other', OTHER]]) {
    await show(sid);
    for (const [w, [p, dy]] of Object.entries(ACTS)) { await mouse(p.x, p.y); await ev('__painted()'); const under = await ev(`(() => { const e = document.elementFromPoint(${p.x}, ${p.y}), v = ${view(w === 'hover' ? HAND : sid)}; return !!e && ${w === 'strip' ? 'v._chatMinimap._minimap' : 'v._messageList'}.contains(e); })()`); if (!under) throw new Error(`NOT FORMED: the pointer is not over its ${w} (${k})`); got[w][k].push((await traced(wander(p, dy), 30)).work); }
    await mouse(690, 5); await ev(`document.getElementById('__box').focus(), 1`); got.key[k].push((await traced(key, 25)).work); const typed = await ev(`(() => { const b = document.getElementById('__box'), n = b.value.length; b.value = ''; return n; })()`); if (typed !== 25) throw new Error(`NOT FORMED: ${typed} of 25 keys reached the box`);
  }
  return { known, elements, fewKnown, few, styled, times: Object.fromEntries(Object.entries(got).map(([w, g]) => [w, round(mid(g.long) / mid(g.other))])), ms: Object.fromEntries(Object.entries(got).map(([w, g]) => [w, [round(mid(g.long)), round(mid(g.other))]])) };
};
/** a chat dragged by its title, 20 steps of it traced → { styled: elements whose style is reckoned anew, a step; inside: elements it holds; came: how far it came along } */
const dragged = async (sid) => { const w = `${view(sid)}.winInfo`, at = await ev(`(() => { app.wm.focusWindow(${w}.id); const r = ${w}.titleSpan.getBoundingClientRect(); return { x: r.left + Math.min(30, r.width / 2), y: r.top + r.height / 2, inside: ${w}.content.getElementsByTagName('*').length }; })()`), left = () => ev(`${w}.element.getBoundingClientRect().left`), hand = elementDragger({ evalJs: ev, cdp: (method, params) => P.send(method, params) });
  const down = await hand.down(`${w}.titleSpan`, at.x, at.y); await hand.move(at.x + 10, at.y + 8); await ev('__painted()'); const from = await left(), t = await traced((i) => hand.move(at.x + 16 + i * 6, at.y + 8 + (i % 8) * 3), 20), came = await left() - from; await hand.up(at.x + 130, at.y + 20); await sleep(500); return { hit: down.ok, ...(down.ok ? {} : { why: down.why }), styled: Math.round(t.styled / 20), inside: at.inside, came: Math.round(came) }; };
const STYLED_MAX = 100, TIMES_MAX = 2, judged = (s) => ({ elements: s.elements === s.few, styled: s.styled <= STYLED_MAX, ...Object.fromEntries(Object.entries(s.times).map(([w, x]) => [w, x <= TIMES_MAX])) });
const picture = async (name, clip) => { const r = await P.send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 2 } }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.result.data, 'base64')); console.log(`  picture ${name}`); };
try {
  await hub.ready(); const target = await waitPageTarget(CDP, { polls: 60, everyMs: 250, child: chrome }); P = await open(target.webSocketDebuggerUrl); B = await open((await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json()).webSocketDebuggerUrl);
  await P.send('Runtime.enable'); await P.send('Page.enable');
  const now = await scene(), is = judged(now); console.log('  measured ' + J(now));
  console.log('① the strip');
  ok(now.known >= TURNS && now.fewKnown >= 60, `the long conversation's strip knows all of its ${now.known} turns, the ordinary one's its ${now.fewKnown}`, now);
  ok(is.elements, `both are drawn with the same ${now.few} elements`, now.elements); ok(is.styled, `one message more in the long one: the style of ${now.styled} elements is reckoned anew, at most ${STYLED_MAX}`);
  console.log('② the hand (beside the long conversation against an ordinary one, in turns)');
  const WORDS = { key: 'a key in a box', hover: 'a move over another chat', over: 'a move over the chat itself', strip: 'a move along its strip' };
  for (const [w, words] of Object.entries(WORDS)) ok(is[w], `${words}: ${now.times[w]} times the work, at most ${TIMES_MAX}`, now.ms[w]);

  const outline = await ev(`(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), m = ${view(LONG)}._chatMinimap, texts = () => [...document.querySelectorAll('.chat-minimap-toc-text')].map((e) => e.textContent); m._tocBtn.click(); await wait(300); const first = texts(), f = document.querySelector('.chat-minimap-toc-filter'), l = document.querySelector('.chat-minimap-toc-list'), end = l.scrollTop + l.clientHeight >= l.scrollHeight - 2, long = l.scrollHeight / l.querySelector('.chat-minimap-toc-row').offsetHeight; l.scrollTop = 0; await wait(200); const more = texts().length, oldest = l.scrollTop === 0 ? texts()[0] : null; l.scrollTop = Math.round(l.scrollHeight / 2); await wait(200); const mid = document.elementFromPoint(l.getBoundingClientRect().left + 40, l.getBoundingClientRect().top + 30)?.closest('.chat-minimap-toc-row')?.textContent || null; f.value = 'question 1234'; f.dispatchEvent(new Event('input')); await wait(200); const found = texts(); document.querySelectorAll('.chat-minimap-toc').forEach((p) => p.remove()); return { n: first.length, last: first.at(-1), end, long: Math.round(long), more, oldest, mid, found: found.length, has: found.includes('question 1234'), says: f.placeholder }; })()`);
  ok(outline.n === 300 && outline.last === 'one more' && outline.end && outline.long > now.known / 2 && outline.more <= 600 && outline.oldest === 'question 0' && /question \d+/.test(outline.mid || '') && outline.found === 11 && outline.has && outline.says.includes(String(now.known + 1)), 'the outline of the long one opens at its newest 300 rows, one pull reaches the first message, and one the middle; its filter asks them all', outline);
  console.log('④ compacted hundreds of times');
  await fresh(); await stands(PRESSED, 60); const s = `${view(PRESSED)}._chatMinimap`; await until(`!!${s}._fullExtent && !document.getElementById('loading-screen')`, 60000);
  const shown = await ev(`(() => { const m = ${s}, of = (k) => m._rows.filter((r) => r.kind === k), v = ${view(PRESSED)}; return { whole: !!m._fullExtent, compact: v._container.classList.contains('chat-compact'), marks: of('compact').length, stands: of('compact').reduce((n, r) => n + r.n, 0), own: of('own').length, height: m._height, rest: getComputedStyle(m._paths.compact).fillOpacity }; })()`);
  ok(shown.whole && shown.compact && shown.stands === COMPACTIONS && shown.marks <= shown.height / 6 + 1 && shown.own > 20, `drawn by the whole file's map, in the compact layout: ${shown.marks} red marks for ${shown.stands} compactions, the person's messages beside them`, shown);
  const box = await ev(`(() => { const r = ${view(PRESSED)}.winInfo.element.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; })()`), bar = await ev(`(() => { const r = ${s}._minimap.getBoundingClientRect(); return { x: r.right - 3, y: r.top + r.height * 0.8 }; })()`);
  // A RED MARK IS UNDER THE HAND (r19532): pointed at where it stands beside the band it says itself, and stays there; a press goes to its compaction, one jump with a hand that shakes. Between two marks lies the text's own line
  const spots = await ev(`(() => { const m = ${s}, b = m._minimap.getBoundingClientRect(), k = b.height / m._height, reds = m._rows.filter((x) => x.kind === 'compact'), r = reds.at(-20), x = b.left - 6, on = (y) => { const e = document.elementFromPoint(x, y); return { text: !!e && ${view(PRESSED)}._messageList.contains(e), mark: e === m._paths.compact }; }, y = b.top + (r.y + 1.5) * k, gap = b.top + (r.y + 4.5) * k; window.__went = []; window.__wasJump = m._jumpToTime; m._jumpToTime = (ts, line, turn) => window.__went.push(m._fullExtent.fullTurns.indexOf(turn)); return { x, y, of: r.of, at: on(y), between: on(gap) }; })()`);
  ok(spots.at.mark && !spots.at.text && spots.between.text && !spots.between.mark, 'a red mark takes the pointer, the text between two of them is the text\'s', spots);
  await mouse(spots.x, spots.y); await sleep(500); const named = await ev(`(() => { const m = ${s}; return { says: [...m._label.children].map((e) => e.textContent), shown: !m._label.classList.contains('hidden'), lit: m._lit.dataset.kind, still: document.elementFromPoint(${spots.x}, ${spots.y}) === m._paths.compact }; })()`);
  const hand = elementDragger({ evalJs: ev, cdp: (method, params) => P.send(method, params) }), down = await hand.down(`${s}._minimap`, spots.x, spots.y); for (const dy of [1, -1, 2]) { await hand.move(spots.x, spots.y + dy); await sleep(30); } await hand.up(spots.x, spots.y + 2); await sleep(300); const went = await ev(`(() => { ${s}._jumpToTime = window.__wasJump; return window.__went; })()`);
  ok(named.shown && named.lit === 'compact' && named.still && named.says.slice(1).join() === ['Context compacted', ...(spots.of.length > 1 ? [`${spots.of.length} compactions here`] : [])].join(), 'pointed at, it says that the conversation was compacted there, and how often', { named, of: spots.of.length });
  ok(down.ok && went.length === 1 && spots.of.includes(went[0]), 'a press on it that shakes goes to that compaction, once', { down, went, of: spots.of });
  // THE WAY BACK: a press at a tenth of the strip, then the arrow; nobody scrolls, and the window's place on the strip is at its end again
  const thumb = () => ev(`(() => { const m = ${s}, b = m._minimap.getBoundingClientRect(), r = m._thumb.getBoundingClientRect(), v = ${view(PRESSED)}; return { top: (r.top - b.top) / b.height, bottom: (r.bottom - b.top) / b.height, away: !!v._teleported, pinned: !!v._pinned }; })()`);
  const away = async () => { const p = await ev(`(() => { const r = ${s}._minimap.getBoundingClientRect(); return { x: r.right - 3, y: r.top + r.height * 0.1 }; })()`); await hand.down(`${s}._minimap`, p.x, p.y); await hand.up(p.x, p.y); await until(`!!${view(PRESSED)}._teleported`); await sleep(1500); return thumb(); };
  const back = async () => { const p = await ev(`(() => { const r = ${view(PRESSED)}._scrollBtn.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`), hit = await hand.down(`${view(PRESSED)}._scrollBtn`, p.x, p.y); await hand.up(p.x, p.y); await until(`(() => { const v = ${view(PRESSED)}; return v._pinned && !v._teleported; })()`); await sleep(700); return { hit, ...await thumb() }; };
  const gone1 = await away(), back1 = await back(), gone2 = await away(); await ev(`${view(PRESSED)}._placeShown = () => { }, 1`); const back0 = await back(); await ev(`(() => { const v = ${view(PRESSED)}; delete v._placeShown; v._placeShown(); })(), 1`);   // …and said again: the pictures show the page as it is
  ok(gone1.away && gone1.top < 0.3 && back1.hit.ok && back1.pinned && back1.bottom >= 0.97 && back1.top > 0.9, 'back at the newest message by the arrow, the window\'s place stands at the strip\'s end at once', { gone1, back1 });
  ok(gone2.top < 0.3 && back0.pinned && back0.bottom < 0.5, 'RED (nobody says where it ended): the place stays where the reader had been', { gone2, back0 });
  await mouse(900, 900); await sleep(400); if (SHOTS) await picture('strip-compactions-at-rest.png', box); await mouse(bar.x, bar.y); await sleep(500); if (SHOTS) await picture('strip-compactions-hover.png', box);
  const hovered = await ev(`getComputedStyle(${s}._paths.compact).fillOpacity`); ok(Number(shown.rest) <= 0.33 && Number(hovered) >= 0.8, 'the red marks, which lie over the ends of the text there, are pale at rest and full under the pointer', { rest: shown.rest, hovered });

  console.log('⑤ words marked in a chat that is left on another desktop');
  const D = 'app.desktopManager', left = async (cured) => {
    await fresh(); const first = await ev(`${D}._activeId`); await stands(LONG, 10); await sleep(800); const second = await ev(`${D}.createDesktop('two')`);
    const go = async (d, hidden) => { await until(`!${D}._restoring`, 5000); await ev(`Promise.resolve(${D}.switchTo(${J(d)})).then(() => 1)`); if (!await until(`${D}._activeId === ${J(d)} && !${D}._restoring`, 8000)) throw new Error('NOT FORMED: the desktop did not come'); await sleep(600); await ev(`(() => { const w = ${view(LONG)}.winInfo; if (!!w._hiddenByDesktop !== ${hidden}) { w._desktopId = ${J(first)}; ${D}.${hidden ? '_hideWin' : '_showWin'}(w); } })(), 1`); if (await ev(`getComputedStyle(${view(LONG)}.winInfo.element).visibility === 'hidden'`) !== hidden) throw new Error('NOT FORMED: the long chat is not ' + (hidden ? 'hidden' : 'shown')); };
    await go(second, true); await stands(OTHER, 10); await go(first, false); if (!cured) await ev('app.wm._marksOf = () => { }, 1');
    const said = await ev(`(() => { const e = ${view(LONG)}._messageList.querySelector('.chat-msg:nth-last-child(2)'), r = document.createRange(); document.activeElement?.blur?.(); r.selectNodeContents(e); getSelection().removeAllRanges(); getSelection().addRange(r); return String(getSelection()); })()`);
    await go(second, true); const gone = await ev('getSelection().rangeCount'), p = await middle(OTHER); await mouse(p.x, p.y); await ev('__painted()'); const walks = (await traced((i) => mouse(p.x + (i % 5), p.y + (i % 2 ? 60 : -60)), 40, [...CATS, 'cc', 'loading', 'benchmark', 'rail', 'input', 'blink.debug', 'disabled-by-default-blink.debug', 'disabled-by-default-blink.debug.layout', 'disabled-by-default-blink.debug.display_lock'])).walks;
    await go(first, false); return { gone, walks, words: said.length, back: await ev('String(getSelection())') === said };
  };
  const freed = await left(true), stuck = await left(false);
  console.log('  measured ' + J({ freed, stuck }));
  ok(freed.words > 10 && freed.gone === 0 && freed.walks === 0 && freed.back, 'they are let go with their window: no move of the pointer looks for their place, and on the way back the same words are marked', freed);
  ok(stuck.gone === 1 && stuck.walks > 0 && stuck.back, `RED (they stay): the browser walks for their place ${stuck.walks} times in 40 moves over another chat`, stuck);

  console.log('⑥ a chat dragged by its title');
  await fresh(); await stands(HAND, 10); const drag = await dragged(HAND); console.log('  measured ' + J(drag));
  ok(drag.hit && drag.came > 60 && drag.inside > 5 * STYLED_MAX && drag.styled <= STYLED_MAX, `each step reckons the style of ${drag.styled} elements, at most ${STYLED_MAX}, of a window that holds ${drag.inside}, and it comes along`, drag);

  console.log('⑦ the wheel over a chat that covers a pane which takes the wheel for itself');
  const PIC = path.join(CWD, 'dot.png'); fs.writeFileSync(PIC, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
  await fresh(); await ev(`app.openFile(${J(PIC)}, 'dot.png'), 1`); const WIN = `[...app.wm.windows.values()].find((w) => w.content.querySelector('img[src*="dot.png"], img[src^="blob:"]'))`, PANE = `${WIN}.content.querySelector('img[src*="dot.png"], img[src^="blob:"]').parentElement`; if (!await until(`!!(${WIN})`, 20000)) throw new Error('NOT FORMED: the picture never stood');
  await ev(`(() => { Object.assign(${WIN}.element.style, { left: '10px', top: '20px', width: '660px', height: '760px' }); })(), 1`); await stands(HAND, 10); const over = await middle(HAND); await mouse(over.x, over.y); await sleep(800);
  const covers = await ev(`(() => { const [x, y] = [${over.x}, ${over.y}], p = (${PANE}).getBoundingClientRect(), e = document.elementFromPoint(x, y); return x > p.left && x < p.right && y > p.top && y < p.bottom && ${view(HAND)}._messageList.contains(e); })()`);
  /** THE BROWSER'S OWN WORD FOR IT: of each layer it keeps the places where a turn of the wheel has to ask the page's thread first (a listener there may forbid it), whatever covers them → in how many layers such a place holds the point. (Turned while
   *  the thread is held, a list shows nothing of it here, not even on a page without any listener: this browser has no screen of its own) */
  const asks = async (x, y) => {
    let layers = []; P.on['LayerTree.layerTreeDidChange'] = (t) => { if (t.layers) layers = t.layers; }; await P.send('LayerTree.enable');
    await ev(`(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;background:red;z-index:999999'; document.body.append(d); return new Promise((r) => setTimeout(() => { d.remove(); setTimeout(() => r(1), 300); }, 300)); })()`); await P.send('LayerTree.disable');
    if (!layers.some((l) => l.drawsContent)) throw new Error('NOT FORMED: the browser told nothing of its layers');
    return layers.filter((l) => (l.scrollRects || []).some((r) => { const at = [l.offsetX + (l.transform ? l.transform[12] : 0) + r.rect.x, l.offsetY + (l.transform ? l.transform[13] : 0) + r.rect.y]; return r.type === 'WheelEventHandler' && x >= at[0] && x < at[0] + r.rect.width && y >= at[1] && y < at[1] + r.rect.height; })).length;
  };
  if (!covers) throw new Error('NOT FORMED: the chat does not lie over the picture where the wheel turns');
  const goes = await (async () => { const top = () => ev(`${view(HAND)}._messageList.scrollTop`), was = await top(); await P.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: over.x, y: over.y, deltaX: 0, deltaY: -400 }); await sleep(900); return Math.round(was - await top()); })(), free = await asks(over.x, over.y);
  await ev(`(${PANE}).addEventListener('wheel', () => { }, { passive: false }), 1`); await sleep(300); const waits = await asks(over.x, over.y);
  console.log('  measured ' + J({ goes, free, waits }));
  ok(goes > 100 && free === 0, 'over the chat the browser asks nobody: the list goes with the wheel, whatever the page is doing', { goes, free }); ok(waits > 0, 'RED (a listener that stands on the covered pane): every turn over the chat asks the page first', waits);

  console.log('③ RED: an element for each turn');
  hiddenAtEachStep(); anElementATurn(); const old = await scene(), was = judged(old); console.log('  measured ' + J(old));
  const olds = await (async () => { await fresh(); await stands(HAND, 10); return dragged(HAND); })(); ok(olds.hit && olds.came > 60 && olds.styled > olds.inside, `a window hidden at each step of its drag: the style of ${olds.styled} elements a step, of a window that holds ${olds.inside}`, olds);
  ok(!was.elements && !was.styled && !was.key && !was.over, `the same page with an element for each turn: ${old.elements} elements, ${old.styled} styled for one message more, a key ${old.times.key} times, a move over the chat ${old.times.over} times the work`, old.ms);
} catch (e) { ok(false, 'the suite ran to its end', e && e.stack); }
// THE REAL HOME IS UNTOUCHED: the hub ran under its own
const added = names().filter((d) => !realBefore.has(d)).map((name) => ({ name, mtimeMs: Date.now() })), litter = fixtureLitter(added); ok(litter.offenders.length === 0, `the real ~/.claude/projects gained no fixture entry (${added.length} new from others)`, litter.offenders.slice(0, 3));
report();
