#!/usr/bin/env node
// test-conversation-delete-chrome — HEAVY (a real hub in a tree of its own, a stand-in for claude, the real page in Chrome; no real CLI): «DELETE THIS CONVERSATION…», PRESSED BY A PERSON (row B-333c; 主开发 r19514; lane lg-vault-file).
// Three conversations that have ended stand in the list, and one that runs. A made-up word stands in everything the first left: its program's files, its window's, the hub's own stores, a layout, the search.
//   ① the entry is the menu's last, and stands for no conversation that runs; the door refuses that one by name
//   ② THE QUESTION says what goes and what stays; the box is on; off, it says that the conversation stays in the list; Cancel takes nothing away
//   ③ DELETED: its window closes on both pages, its card goes, the word stands in no file of this hub and of the program, nor does it after the next start; the one beside it is as it was
//   ④ nothing begins it again; and one that ran in this very hub, ended by a person, leaves nothing either · ⑤ A PHONE: the same question fits; with the box off the conversation stays in the list
// Run: node scripts/test-conversation-delete-chrome.mjs   (SKIPs without chrome)
import { freePorts, scratch, vncEnv, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // the browser door (test-architecture §47h)
import { loadPage } from './cdp-page-load.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify, { ok, report } = checker({ whole: true });
const CHROME = [process.env.VS_CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (fn, ms = 15000, step = 120) => { const end = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { v = null; } if (v || Date.now() > end) return v; await sleep(step); } };

// ── the tree, the home, what the four conversations left ──
const root = mintRoot('conv-delete'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), DATA = path.join(wt, 'data'), BUF = path.join(DATA, 'session-buffers'), PROJ = path.join(HOME, 'proj'); for (const d of ['.claude/projects', '.config', '.vibespace', 'proj']) fs.mkdirSync(path.join(HOME, d), { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: ['ignore', 'ignore', 'pipe'] });
for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin'), 'docs']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const id = (n) => `5e551000-0000-4000-8000-00000000${n}`, A = id('a1a1'), B = id('b2b2'), C = id('c3c3'), LIVE = id('d4d4'), WORD = 'quartzfinch', OTHER = 'marblewren', THIRD = 'coppersnail', RAN = 'slateheron', CWD = '/opt/conv-delete/work';   // (a folder that is nowhere: src/fixture-guard.js hides those under the temp root)
const put = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); }, walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f, out); else if (e.isFile()) out.push(f); } return out; };
const holding = (...words) => [DATA, path.join(HOME, '.claude'), path.join(HOME, '.vibespace')].filter((d) => fs.existsSync(d)).flatMap((d) => walk(d)).concat(path.join(root, 'hub.log')).filter((f) => words.some((w) => f.includes(w) || fs.readFileSync(f).includes(w))).map((f) => path.relative(root, f)).sort();
const line = (sid, o, n) => J({ cwd: CWD, sessionId: sid, uuid: `${sid.slice(0, 24)}${String(n).padStart(12, '0')}`, timestamp: `2026-12-20T12:00:0${n}.000Z`, ...o }) + '\n';
for (const [sid, w, win] of [[A, WORD, 'sess-1-2'], [B, OTHER, 'sess-1-20'], [C, THIRD, 'sess-1-3']]) {
  const dir = path.join(HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
  put(path.join(dir, `${sid}.jsonl`), line(sid, { type: 'user', message: { role: 'user', content: `Please look at the ${w}` } }, 1) + line(sid, { type: 'assistant', message: { id: `msg_${sid.slice(-4)}`, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `The ${w} is ready.` }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } }, 2));
  put(path.join(dir, sid, 'subagents', 'agent-a1.jsonl'), J({ sessionId: sid, said: w }) + '\n'); put(path.join(HOME, '.claude', 'todos', `${sid}-agent-${sid}.json`), J([w]));
  put(path.join(DATA, 'exit-tombs', `${win}.meta.json`), J({ pid: 1, conversation: sid, goal: w })); put(path.join(DATA, 'exit-tombs', `${win}.wrapper.log`), `${w}\n`);
  put(path.join(DATA, 'chat-attachments', win, 'conversation.json'), J({ v: 1, conv: win, backend: 'claude', tx: sid })); put(path.join(DATA, 'chat-attachments', win, 'files', `${w}.png`), 'x'); put(path.join(DATA, 'session-meta', `cw-${win.slice(5)}.json.stopped`), J({ webuiSessionId: win, backend: 'claude', backendSessionId: sid, claudeSessionId: sid, name: w, cwd: CWD, mode: 'chat', status: 'stopped', stoppedAt: Date.now() - 60000 })); put(path.join(DATA, 'rewind-kept', `claude-${sid}`, 'lines.jsonl'), J({ w }) + '\n');
}
{
  const at = (rel) => require(path.join(repo, rel)), quiet = () => { }, status = new (at('src/session-status.js').SessionStatusManager)({ dataDir: DATA, onChange: quiet }), todos = new (at('src/user-todos.js').UserTodoManager)({ dataDir: DATA, onChange: quiet }), sent = at('src/server/sent-record.js').create({ dataDir: DATA }), waits = {};
  for (const [sid, w] of [[A, WORD], [B, OTHER], [C, THIRD]]) { status.setByAgent(`claude:${sid}`, { state: 'review', detail: `the ${w}` }); todos.add(`claude:${sid}`, { text: `May I sell the ${w}?`, sessionName: w, origin: 'agent' }); sent.note({ conv: sid, text: `the ${w} is due`, kind: 'peer' }); waits[sid] = [{ source: 'a colleague', kind: 'peer', text: `the ${w} waits`, ts: Date.now() - 60000 }]; }
  at('src/store-writer.js').storeWriter().flushSync(); put(path.join(DATA, 'msg-stash.json'), J(waits)); todos.stop?.();
}
const stub = path.join(root, 'claude'); fs.writeFileSync(stub, `#!${process.execPath}
const args = process.argv.slice(2); if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); } if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const sid = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : ${J(LIVE)}; require('fs').appendFileSync(${J(path.join(root, 'ran.txt'))}, sid + '\\n');
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: sid, model: 'claude-fable-5', cwd: process.cwd(), tools: ['Bash'], permissionMode: 'default', claude_code_version: '2.1.281' }) + '\\n');
const fs = require('fs'), dir = ${J(path.join(HOME, '.claude', 'projects', PROJ.replace(/[/._]/g, '-')))}; let n = 0;
process.stdin.on('data', (d) => { if (!/"type":"user"/.test(String(d))) return; n++; const said = String(d).slice(0, 4000), answer = 'I heard: ' + (/\\b[a-z]*heron\\b/.exec(said) || ['nothing'])[0]; fs.mkdirSync(dir, { recursive: true });
  const row = (o) => fs.appendFileSync(dir + '/' + sid + '.jsonl', JSON.stringify({ cwd: process.cwd(), sessionId: sid, timestamp: new Date().toISOString(), uuid: 'u' + n + o.type, ...o }) + '\\n'); row({ type: 'user', message: { role: 'user', content: answer } });
  const m = { id: 'msg_' + n, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: answer }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }; row({ type: 'assistant', message: m });
  process.stdout.write(JSON.stringify({ type: 'assistant', session_id: sid, message: m }) + '\\n' + JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: answer, session_id: sid, duration_ms: 1, num_turns: 1, usage: { input_tokens: 1, output_tokens: 1 } }) + '\\n'); });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const [PORT, CDP_PORT] = await freePorts(2), env = { ...strippedEnv(), ...(await vncEnv()), HOME, CLAUDE_CMD: stub, CODEX_CMD: stub, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
let hub = startHub({ root, tree: wt, port: PORT, env });
const get = async (p) => { const r = await fetch(hub.url(p), { headers: { 'sec-fetch-site': 'same-origin' } }); return { status: r.status, body: await r.json().catch(() => null) }; }, send = async (p, body, method = 'POST') => { const r = await fetch(hub.url(p), { method, headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${PORT}`, 'sec-fetch-site': 'same-origin' }, body: J(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
const listed = async () => { const l = (await get('/api/sessions')).body; return (Array.isArray(l) ? l : (l && l.sessions) || []).map((s) => s.backendSessionId || s.sessionId || s.claudeSessionId); };
if (!await hub.ready({ ms: 90000 }) || !await until(async () => (await get('/api/jobs')).status === 200, 30000)) { ok(false, 'the hub answers', hub.log().slice(-3000)); report(); }

// ── the page ──
const PROFILE = scratch('conv-delete-chrome'), SHOTS = process.env.VS_UI_SHOTS_DIR || scratch('conv-delete-shots'), TMP = scratch('conv-delete-tmp'), CHOME = path.join(root, 'chrome-home'); for (const d of [SHOTS, TMP, CHOME]) fs.mkdirSync(d, { recursive: true });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: CHOME } });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* the scratch root goes with the run */ } });
ok(!!target, 'Chrome shows a page'); if (!target) { hub.stop(); report(); }
const pageOf = async (wsUrl) => {
  const ws = new (require('ws'))(wsUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r)); let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d), p = m.id && pend.get(m.id); if (p) { pend.delete(m.id); p(m); } });
  const call = (method, params = {}) => new Promise((res, rej) => { const n = ++seq; pend.set(n, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(J({ id: n, method, params })); });
  const ev = async (expression) => { const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  await call('Page.enable'); await call('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  return { call, ev, shot: async (n) => { await call('Page.bringToFront'); const r = await call('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n), Buffer.from(r.data, 'base64')); }, load: () => loadPage(call, hub.url('/'), { bootMs: 40000, sleep }) };
};
const P = await pageOf(target.webSocketDebuggerUrl); await P.load();
const CARD = (w) => `[...document.querySelectorAll('.session-item-card')].find((c) => c.textContent.includes(${J(w)}))`, cards = (p, w) => p.ev(`!!${CARD(w)}`);
/** the card's menu, opened as a person does → its entries' words */
const menu = async (p, w) => { await p.ev(`(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const c = ${CARD(w)}; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); c.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 10 })); })()`); return until(() => p.ev(`(() => { const m = [...document.querySelectorAll('.context-menu')].filter((e) => e.getClientRects().length).pop(), l = m ? [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()).filter(Boolean) : []; return l.length ? l : null; })()`)); };
/** the last entry pressed → the question as it stands */
const QUESTION = `(() => { const o = [...document.querySelectorAll('.dialog-delete-own')].pop(), d = o && o.closest('.dialog, .modal-dialog, [role=dialog]') || (o && o.parentElement.parentElement); if (!d) return null; const r = d.getBoundingClientRect(), hint = o.querySelector('.dialog-check-hint, p'); return { text: d.textContent, on: o.querySelector('input').checked, can: !o.querySelector('input').disabled, off: hint.getClientRects().length ? hint.textContent : '', inLine: !o.querySelector('.dialog-check-hint') || Math.abs(o.querySelector('.dialog-check-hint').getBoundingClientRect().left - o.querySelector('label > span').getBoundingClientRect().left) < 1, wide: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, focus: document.activeElement && document.activeElement.textContent.trim() }; })()`;
const press = (p) => p.ev(`[...[...document.querySelectorAll('.context-menu')].filter((e) => e.getClientRects().length).pop().querySelectorAll('.context-menu-item')].pop().click()`), button = (p, words) => p.ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && x.textContent.trim() === ${J(words)}).pop(); if (b) b.click(); return !!b; })()`);
const tick = (p) => p.ev(`document.querySelector('.dialog-delete-own input').click()`), closed = (p) => until(async () => !(await p.ev(QUESTION)), 5000);

try {
  ok(!!await until(async () => await cards(P, WORD) && await cards(P, OTHER) && await cards(P, THIRD)), 'three conversations that have ended stand in the list');
  await P.ev(`(async () => { const s = [...app.sidebar._allSessions].find((x) => (x.backendSessionId || x.sessionId) === ${J(A)}); app.viewSession(s.sessionId, s.cwd, ${J(`my ${WORD}`)}, { backend: 'claude', backendSessionId: ${J(A)} }); return true; })()`).catch((e) => ok(false, 'its history opens', e.message));
  await until(() => P.ev(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.backendSessionId === ${J(A)})`)); await until(async () => { await P.ev('(async () => { const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; await lm._doAutoSave(); return true; })()'); return holding(WORD).some((f) => /layouts/.test(f)); }, 15000, 500);   // (a page that is still putting its windows back saves nothing)
  await send('/api/search/rebuild', {}); const found = await until(async () => J((await get(`/api/search?q=${WORD}`)).body || '').includes(A), 60000, 500), before = holding(WORD);
  ok(!!found && before.some((f) => /layouts/.test(f)) && before.some((f) => /msg-stash/.test(f)) && before.some((f) => /user-todos/.test(f)) && before.length >= 12, 'CONTROL: the word stands in the program\'s files, its window\'s, the hub\'s stores, a layout, and the search finds it', { found: !!found, before });

  console.log('① WHERE IT STANDS');
  const items = await menu(P, WORD); ok(!!items && items.at(-1) === 'Delete this conversation…', 'it is the last entry of the menu of a conversation that has ended', items);
  const ws = new (require('ws'))(`ws://127.0.0.1:${PORT}/ws`), frames = []; await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(d)); } catch { /* no frame */ } });
  const create = async (reqId, m) => { ws.send(J({ type: 'create', reqId, cwd: PROJ, cols: 80, rows: 24, backend: 'claude', mode: 'chat', ...m })); return until(() => frames.find((x) => x.reqId === reqId && /^(created|error)$/.test(x.type)), 20000); };
  const runs = await create('q-live', {}); await until(() => fs.existsSync(path.join(root, 'ran.txt'))); const no = await until(async () => { const r = (await send('/api/conversation-delete/read', { backend: 'claude', id: LIVE })).body; return r && r.no ? r : null; }), refused = await send('/api/conversation-delete', { backend: 'claude', id: LIVE, own: true });
  ok(runs?.type === 'created' && no?.no?.code === 'runs' && refused.status === 409 && refused.body.code === 'runs', 'one that runs is not deleted: the door says so before the press and at it', { no, refused });
const bearer = (path1) => fetch(hub.url(path1), { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${PORT}`, 'sec-fetch-site': 'same-origin', authorization: 'Bearer vsst_made-up' }, body: J({ backend: 'claude', id: B }) }).then(async (x) => [x.status, (await x.json()).code]), nobody = [await bearer('/api/conversation-delete'), await bearer('/api/conversation-delete/read')], site = await fetch(hub.url('/api/conversation-delete'), { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://elsewhere.example', 'sec-fetch-site': 'cross-site' }, body: J({ backend: 'claude', id: B }) }), plain = await fetch(hub.url('/api/conversation-delete/read'), { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${PORT}` }, body: J({ backend: 'claude', id: B }) });
  ok(nobody.every(([st, code]) => st === 403 && code === 'credential_person_only') && site.status === 403 && plain.status === 200, 'nobody but a person on this page asks or deletes: no token, no other site; over plain http this page is served too', { nobody, site: site.status, plain: plain.status });

  console.log('② THE QUESTION');
  await menu(P, WORD); await press(P); const q = await until(() => P.ev(QUESTION)); await P.shot('1-question.png');
  ok(!!q && q.on && q.can && /one list of what you typed/.test(q.off) && q.wide && /This cannot be undone\./.test(q.text) && /Messages it sent to others and files it wrote to your folders are kept\./.test(q.text) && /Also delete this conversation in Claude/.test(q.text) && /Usage data, activity records and browser screenshots are kept as well\./.test(q.text) && q.text.includes(WORD), 'it names the conversation, what goes, that nothing brings it back, what stays; the box is on, by the name of its program, and beside it what that one keeps all the same', q);
  ok(!!q && q.focus === 'Cancel', 'and Cancel has the focus: no stray Enter deletes', q?.focus);
  await P.ev(`document.querySelector('.dialog-delete-own .dialog-check-hint').click()`); ok((await P.ev(QUESTION)).on === true, 'a press on the small line under the box ticks nothing', null);
  await tick(P); const off = await P.ev(QUESTION); await P.shot('2-box-off.png'); ok(!off.on && /stays in the list and in the search, and can be opened again/.test(off.off) && !/one list of what you typed/.test(off.off), 'with the box off it says that the conversation stays in the list', off.off);
  await button(P, 'Cancel'); await closed(P); ok(J(holding(WORD).filter((f) => !/search|layout/.test(f))) === J(before.filter((f) => !/search|layout/.test(f))), 'Cancel takes nothing away', null);

  console.log('③ DELETED');
  const t2 = (await P.call('Target.createTarget', { url: 'about:blank' })).targetId, P2 = await pageOf(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${t2}`); await P2.load(); const two = await until(() => P2.ev(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.backendSessionId === ${J(A)})`), 15000);
  await menu(P, WORD); await press(P); await until(() => P.ev(QUESTION)); await sleep(1200); ok(await button(P, 'Delete'), 'Delete is pressed', null);
  const said = await until(() => P.ev(`(() => { const x = [...document.querySelectorAll('.global-toast, .toast')].map((e) => e.textContent.trim()).find((e) => /deleted/i.test(e)); return x || null; })()`), 60000); await P.shot('3-deleted.png');
  ok(/^The conversation is deleted\.\u2715?$/.test(said || ''), 'the page says so, in one line', said);
  const gone = await until(async () => !(await cards(P, WORD)) && !(await cards(P2, WORD)) && !(await P.ev(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.backendSessionId === ${J(A)})`)) && !(await P2.ev(`[...app.wm.windows.values()].some((w) => w._openSpec && w._openSpec.backendSessionId === ${J(A)})`)), 20000);
  ok(!!two && !!gone, 'its window and its card are gone on this page and on the other one', { two, gone }); ok(await cards(P, OTHER) && await cards(P, THIRD), 'the ones beside it stand', null);
  const left = await until(async () => { const l = holding(WORD); return l.length ? null : []; }, 30000, 1000); ok(J(left) === '[]', 'the word stands in no file of the program and of this hub, its log among them', holding(WORD));
  ok(!J((await get(`/api/search?q=${WORD}`)).body || '').includes(A) && J((await get(`/api/search?q=${OTHER}`)).body || '').includes(B), 'the search finds it no more, and the one beside it as before', null);

  console.log('④ NOTHING BEGINS IT AGAIN');
  const again = await create('q-again', { resume: true, resumeId: A }), ran = fs.readFileSync(path.join(root, 'ran.txt'), 'utf8'); ok(again?.type === 'error' && again.code === 'conversation-deleted' && !ran.includes(A), 'a Resume of it is refused by its name, and no program starts', again);
  const other = await until(async () => { const l = await listed(); return l.includes(B) && !l.includes(A) ? l : null; }); ok(!!other, 'the list has the other and, once the hub has made it anew, not this one', await listed());

  if (runs?.type === 'created') {   // the one that ran here: said a word, ended by a person, deleted
    ws.send(J({ type: 'attach', sessionId: runs.sessionId })); ws.send(J({ type: 'chat-input', sessionId: runs.sessionId, text: `the ${RAN} sings` })); const spoke = await until(() => holding(RAN).some((f) => /projects/.test(f)) && frames.some((f) => J(f).includes(`I heard: ${RAN}`)), 20000);
    ws.send(J({ type: 'kill', sessionId: runs.sessionId })); await until(() => frames.some((f) => f.sessionId === runs.sessionId && /^(killed|exited)$/.test(f.type)), 15000); await sleep(1500); const stood = holding(RAN);
    const del = await until(async () => { const x = await send('/api/conversation-delete', { backend: 'claude', id: LIVE, own: true }); return x.body && (x.body.ok || !/^(runs|ending)$/.test(x.body.code)) ? x : null; }, 30000, 1000), after = await until(async () => { const l = holding(RAN); return l.length ? null : []; }, 20000, 1000);
    ok(!!spoke && stood.length >= 2 && del?.status === 200 && del.body.file === 'gone' && J(after) === '[]', 'one that ran in this hub and was ended leaves nothing: its last words, its record and its file are gone', { spoke: !!spoke, stood, del: del?.body, after: holding(RAN) });
  }

  console.log('⑤ A PHONE, THE BOX OFF');
  await P2.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await P2.call('Emulation.setTouchEmulationEnabled', { enabled: true }); await P2.call('Page.bringToFront'); await P2.load(); await until(() => cards(P2, THIRD));
  await menu(P2, THIRD); await press(P2); const small = await until(() => P2.ev(QUESTION)); await tick(P2); await sleep(1200); const smallOff = await P2.ev(QUESTION); await P2.shot('4-phone.png'); ok(!!small && small.wide && small.inLine && smallOff.wide && !!smallOff.off, 'the question fits a phone, with its sentence for the box off, in line with the words of the box', { small, smallOff });
  await button(P2, 'Delete'); const kept = await until(() => P2.ev(`(() => { const x = [...document.querySelectorAll('.global-toast, .toast')].map((e) => e.textContent.trim()).find((e) => /stays in the list/.test(e)); return x || null; })()`), 60000); await P2.shot('5-phone-kept.png');
  const rest = await until(async () => { const l = holding(THIRD).filter((f) => !/search/.test(f)); return l.length && l.every((f) => f.startsWith('home/.claude/')) ? l : null; }, 30000, 1000);   // (the program's own files stand, so the search may read it again)
  ok(!!kept && !!rest && (await listed()).includes(C), 'what VibeSpace kept of it is gone, its program\'s file stands, and it stays in the list', { kept, rest: holding(THIRD) });

  console.log('⑥ THE NEXT START');
  ws.close(); hub.stop(); const still = holding(WORD); hub = startHub({ root, tree: wt, port: PORT, env, log: 'hub-2' }); const up = await hub.ready({ ms: 90000 }), l = await until(async () => { const x = await listed(); return x.includes(B) ? x : null; }, 30000);
  ok(!still.length && !!up && !!l && !l.includes(A) && l.includes(C) && !holding(WORD).length, 'after the next start it is in no list and the word in no file', { still, l, now: holding(WORD) });
} catch (e) { ok(false, 'the suite threw', String((e && e.stack) || e).split('\n').slice(0, 6).join(' | ')); console.log(hub.log().slice(-2500)); }
hub.stop(); report();
