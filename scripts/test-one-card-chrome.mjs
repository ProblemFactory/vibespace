#!/usr/bin/env node
// test-one-card-chrome — THE ONE-CARD PAGE IN A REAL BROWSER (heavy, chrome — row B-3dc8 U1, 主开发 r6400: «one heavy chrome
// leg: the real requests counted; the sign-in road back to the card»). A worktree hub (scripts/hub-boot.mjs) with a sign-in
// password and ONE plain ask seeded in its For-you store; a fresh headless Chrome through the door (cdp-page-target startChrome),
// signed out:
//   ① THE SIGN-IN ROAD (item 8): /card.html#foryou/<id> signed out ⇒ the gate's 302 to /login keeps the fragment ⇒ the password
//     sign-in goes back to THAT card (never to the app)
//   ② THE CARD (items 2, 3, 9): the ask drawn as text; the served page carries its three headers (frame-ancestors none, no
//     Referer, no-store); a person's press (the still door's real Input events) on Done after ARM_MS marks it done; Undo reopens it
//   ③ THE REAL REQUESTS COUNTED (item 7): from the card's own load on, exactly the page, the item read, the press and the
//     fresh read — no bundle, no socket, no favicon, nothing else on the wire
//   ④ SIGNED OUT WHILE OPEN (item 4): the cookie ended elsewhere; a typed reply's Send answers 401 ⇒ «signed out», the typed
//     words still in the box, a sign-in link back to the card
// The arming hold itself is held by test-one-card (a stand-in clock; a real one would race the machine's load).
// Run: node scripts/test-one-card-chrome.mjs   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, realClicker, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-one-card-chrome'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('one-card-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
for (const d of [HOME, PROFILE, chromeHome]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIGN_IN = 'one-card-sign-in-4';
const ID = 'ut-0c0c0c0c0c', PID = 'p-onecard-1', PID2 = 'p-onecard-2';   // r6481: a second draft for the Reject road
const RQA = 'rq-onecard-a', RQD = 'rq-onecard-d';   // U2: two open reach requests — one to Approve, one to Deny

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// the plain ask, in the store's own file before the hub reads it (an agent's own ask: via 'ask', no action, its two options)
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'user-todos.json'), JSON.stringify({ items: [{ id: ID, sessionKey: 'claude:one-card-asker', text: 'Ship the release <b>tonight</b>?', detail: 'The gate is green.\nThe notes are written.' + '\nand one more line of the ask, so the card is taller than the screen'.repeat(60), urgency: 'normal', kind: 'action', status: 'open', by: 'agent', sessionName: 'Builder', jobId: null, i18n: null, action: null, expiresAt: null, options: ['Yes', 'Not yet'], reply: null, origin: 'agent', via: 'ask', createdAt: Date.now(), resolvedAt: null, resolvedBy: null }] }));
// U1b: ONE outbox draft awaiting the person, in the store's own file (no account behind it: the read and the drawing are this leg's)
fs.mkdirSync(path.join(wt, 'data', 'channels'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'channels', 'outbox.json'), JSON.stringify({ v: 1, seq: 1, proposals: { [PID]: { id: PID, adapterId: 'agents', convId: 'c-1', key: 'agents/c-1', title: 'Quarterly', state: 'awaiting-approval', text: 'Thanks <b>all</b> — the numbers are in.', at: Date.now(), updatedAt: Date.now(), draftedBy: { kind: 'agent', id: 'agent-1', name: 'Builder' }, sendAs: 'user', policy: { mode: 'review', reasons: ['channel-policy'] }, replyEnvelope: { to: 'dana@x.example', subject: 'Re: Q' } }, [PID2]: { id: PID2, adapterId: 'agents', convId: 'c-1', key: 'agents/c-1', title: 'Quarterly', state: 'awaiting-approval', text: 'A second draft to reject.' + '\nand one more line of it, so the card is taller than the screen'.repeat(70), at: Date.now(), updatedAt: Date.now(), draftedBy: { kind: 'agent', id: 'agent-1', name: 'Builder' }, sendAs: 'user', policy: { mode: 'review', reasons: ['channel-policy'] }, replyEnvelope: { to: 'dana@x.example', subject: 'Re: Q' } } } }));
// U2 (r6483 (5)): the channels index the hub loads at its first start (written before it, so never «appeared»): ONE conversation row
// carrying two open reach requests — a reach card draws its RECORD's facts (no item needed)
{
  const rq = (id, why) => ({ id, principal: { kind: 'agent', id: 'agent-1', name: 'Builder' }, scope: { kind: 'conversation', id: 'mail-x/c-1' }, why, at: Date.now(), status: 'open', todoId: null, decidedAt: null });
  fs.writeFileSync(path.join(wt, 'data', 'channels', 'index.json'), JSON.stringify({ v: 1, conversations: { 'mail-x/c-1': { key: 'mail-x/c-1', id: 'c-1', adapterId: 'mail-x', vendorId: 'c-1', title: 'Quarterly', kind: 'group', access: [], watchers: [], lastAt: null, unread: 0, readAt: 0, createdAt: 0, reachRequests: [rq(RQA, 'to answer the customer'), rq(RQD, 'to read the thread')] } }, updatedAt: 0 }));
}
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: SIGN_IN } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--window-size=420,860', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-one-card-chrome' });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the tree, the home and the profile go with hub-boot.mjs's root
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
const reqs = [], resp = new Map();
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Network.requestWillBeSent') { const u = new URL(m.params.request.url, 'http://x'); reqs.push({ id: m.params.requestId, method: m.params.request.method, path: u.protocol.startsWith('http') ? u.pathname : u.protocol, type: m.params.type }); }
  if (m.method === 'Network.responseReceived') resp.set(m.params.requestId, { status: m.params.response.status, headers: m.params.response.headers });
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const realClick = realClicker({ evalJs, cdp });
/** A PERSON's press on the button that reads `label` (the still door: real Input events, isTrusted — the arm verdict holds these). */
const press = (label) => realClick(`([...document.querySelectorAll('button')].find((b) => b.textContent === ${JSON.stringify(label)}) || null)`);
const bodyText = () => evalJs('document.body.innerText');
/** the card's own arming window over (r6423 (f)): the page drops `.arming` once ARM_MS has passed since its last draw — waited for, never slept */
const armedNow = () => until(`!document.getElementById('c').classList.contains('arming')`, { timeout: 5000 });
const URL_ = hub.url();

try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  ok(await hub.ready() === true, 'the hub is up (a sign-in password; one plain ask in For you)');

  console.log('① the sign-in road back to the card (item 8)');
  await cdp('Page.navigate', { url: `${URL_}/card.html#foryou/${ID}` });
  const atLogin = await until(`location.pathname === '/login' && location.hash === ${JSON.stringify('#foryou/' + ID)} && !!document.getElementById('pw')`, { timeout: 15000 });
  ok(atLogin === true, 'signed out, the card\'s address lands on the sign-in page WITH the card\'s fragment (the gate\'s 302 keeps it)', await evalJs('location.href'));
  const mark = reqs.length;
  await evalJs(`(() => { document.getElementById('pw').value = ${JSON.stringify(SIGN_IN)}; document.getElementById('f').requestSubmit(); return true; })()`);
  const back = await until(`location.pathname === '/card.html' && location.hash === ${JSON.stringify('#foryou/' + ID)} && !!document.querySelector('h1')`, { timeout: 15000 });
  ok(back === true, 'the password sign-in goes back to THAT card (not to the app)', await evalJs('location.href'));

  console.log('② the card (items 2, 3, 9)');
  await armedNow();
  const drawn = await evalJs(`({ h1: document.querySelector('h1').textContent, b: document.querySelectorAll('b').length, imgs: document.querySelectorAll('img').length, buttons: [...document.querySelectorAll('button')].map((x) => x.textContent), box: !!document.querySelector('textarea') })`);
  ok(drawn.h1 === 'Ship the release <b>tonight</b>?' && drawn.b === 0 && drawn.imgs === 0 && JSON.stringify(drawn.buttons) === JSON.stringify(['Yes', 'Not yet', 'Send', 'Done', 'Dismiss']) && drawn.box === true, 'the ask is drawn as TEXT (its <b> stays letters), its chips, a reply box, Send / Done / Dismiss', drawn);
  const docReq = reqs.slice(mark).find((r) => r.path === '/card.html' && r.type === 'Document');
  const h = (docReq && resp.get(docReq.id) && resp.get(docReq.id).headers) || {};
  const hv = (k) => h[Object.keys(h).find((x) => x.toLowerCase() === k)];
  ok(hv('content-security-policy') === "frame-ancestors 'none'" && hv('referrer-policy') === 'no-referrer' && hv('cache-control') === 'no-store' && hv('cross-origin-opener-policy') === 'same-origin', 'the served page carries its headers: frame-ancestors none, no Referer, no-store (item 3), and Cross-Origin-Opener-Policy same-origin (B-3dc8 P2 U2b — measured here with the sign-in road ① above still passing)', h);
  const loadAt = reqs.indexOf(docReq);
  ok(await press('Done') === true, 'a person\'s press on Done (the still door)', realClick.lastMiss);
  const done = await until(`document.body.innerText.includes('Marked done.') && [...document.querySelectorAll('button')].some((b) => b.textContent === 'Undo')`, { timeout: 10000 });
  ok(done === true, 'after ARM_MS the press marks it done, drawn from a fresh read, with Undo', await bodyText());

  console.log('③ the real requests counted (item 7)');
  const after = reqs.slice(loadAt), seen = after.filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`), dataUrls = after.filter((r) => r.path === 'data:').length;   // a data: address is no request on the wire
  const want = ['GET /card.html', `GET /api/user-todos/${ID}`, `POST /api/user-todos/${ID}`, `GET /api/user-todos/${ID}`];
  ok(loadAt >= 0 && JSON.stringify(seen) === JSON.stringify(want), `from the card's own load: exactly the page, the read, the press and the fresh read — no bundle, no socket, no favicon (${seen.length} requests on the wire; ${dataUrls} data: address)`, seen);
  await armedNow();
  ok(await press('Undo') === true, 'a person\'s press on Undo', realClick.lastMiss);
  const reopened = await until(`document.body.innerText.includes('Open again.') && !!document.querySelector('textarea')`, { timeout: 10000 });
  ok(reopened === true, 'Undo reopens it: the open card is back', await bodyText());

  console.log('④ signed out while the card is open (item 4)');
  await evalJs(`(() => { const t = document.querySelector('textarea'); t.value = 'ship it after the notes'; t.dispatchEvent(new Event('input')); return true; })()`);
  const out = await evalJs(`fetch('/api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.status)`);
  await armedNow();
  ok(await press('Send') === true, 'a person\'s press on Send', realClick.lastMiss);
  const so = await until(`document.body.innerText.includes('Signed out — what you typed is still here.')`, { timeout: 10000 });
  const st = await evalJs(`({ box: document.querySelector('textarea') && document.querySelector('textarea').value, link: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')) })`);
  const s1 = await evalJs(`(() => { window.scrollTo(0, 0); const a = [...document.querySelectorAll('a')].find((x) => x.textContent === 'Sign in'); if (!a) return null; const r = a.getBoundingClientRect(); return { tall: document.documentElement.scrollHeight > innerHeight + 50, top: r.top, bottom: r.bottom, h: innerHeight, inRow: !!a.closest('.act') }; })()`);
  ok(!!s1 && s1.tall && s1.inRow && s1.top >= 0 && s1.bottom <= s1.h + 1, 'r6704 S1 (the real place): a plain ask taller than the screen, signed out at Send, read from the top — «Sign in» stands in view in the sticky row', s1);
  ok(out === 200 && so === true && st.box === 'ship it after the notes' && st.link.includes(`/login#foryou/${ID}`), 'the cookie ended elsewhere: Send answers 401 ⇒ «signed out», the typed words still in the box, a sign-in link back to THIS card', { out, st });

  console.log('⑤ U1b: THE OUTBOX DRAFT CARD — the sign-in road back to it, its rows as text, the real requests counted');
  await cdp('Page.navigate', { url: `${URL_}/card.html#outbox/${PID}` });
  const atLogin2 = await until(`location.pathname === '/login' && location.hash === ${JSON.stringify('#outbox/' + PID)} && !!document.getElementById('pw')`, { timeout: 15000 });
  ok(atLogin2 === true, 'signed out, the outbox card\'s address lands on the sign-in page with its fragment', await evalJs('location.href'));
  const mark2 = reqs.length;
  await evalJs(`(() => { document.getElementById('pw').value = ${JSON.stringify(SIGN_IN)}; document.getElementById('f').requestSubmit(); return true; })()`);
  const back2 = await until(`location.pathname === '/card.html' && location.hash === ${JSON.stringify('#outbox/' + PID)} && document.body.innerText.includes('Approve')`, { timeout: 15000 });
  ok(back2 === true, 'the sign-in goes back to THAT outbox card', await bodyText());
  const o = await evalJs(`({ text: document.body.innerText, b: document.querySelectorAll('b').length, buttons: [...document.querySelectorAll('button')].map((x) => x.textContent) })`);
  ok(o.text.includes('To: dana@x.example') && o.text.includes('Subject: Re: Q') && o.text.includes('Thanks <b>all</b> — the numbers are in.') && o.text.includes('Will send as you') && o.b === 0 && JSON.stringify(o.buttons) === JSON.stringify(['Reject…', 'Edit…', 'Approve']),
    'the draft drawn: its recipient, subject and text AS TEXT, who it sends as; Reject / Edit / Approve', o);
  ok(o.text.includes('The receiving agent sees this as a message posted through VibeSpace on your behalf') && o.buttons.includes('Approve'), 'r6508 MUST C: a draft of an account that EXISTS on this hub (the built-in Agents account) — the hub\'s own view carries its identity warning (the adapter\'s own sentence, as-is, as the app draws it) and Approve is offered', o.text.slice(0, 400));
  await armedNow();
  const before = reqs.length;
  ok(await press('Edit…') === true, 'a person\'s press on Edit…', realClick.lastMiss);
  const ed = await until(`!!document.querySelector('textarea') && document.querySelector('textarea').value.includes('the numbers are in') && [...document.querySelectorAll('button')].some((b) => b.textContent === 'Approve edited')`, { timeout: 5000 });
  ok(ed === true && reqs.length === before, 'Edit opens the text in an editor and asks nothing of the hub; Approve says «Approve edited»');
  const doc2 = reqs.slice(mark2).find((r) => r.path === '/card.html' && r.type === 'Document');
  const seen2 = reqs.slice(reqs.indexOf(doc2)).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  ok(!!doc2 && JSON.stringify(seen2) === JSON.stringify(['GET /card.html', `GET /api/channels/outbox/${PID}`]), `from the outbox card's own load: exactly the page and its one read — no bundle, no socket, nothing else (${seen2.length})`, seen2);
  // r6481: APPROVE over the REAL route — ONE request to the approve route, whatever the hub answers (this stand-in account cannot send),
  // then only reads; never a second press of its own
  await armedNow();
  const ap0 = reqs.length;
  ok(await press('Approve edited') === true, 'a person\'s press on «Approve edited»', realClick.lastMiss);
  await until(`!document.body.innerText.includes('Approve edited') || document.body.innerText.includes('Read it again')`, { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 600));
  const apSeen = reqs.slice(ap0).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  ok(apSeen.filter((x) => x === `POST /api/channels/outbox/${PID}/approve`).length === 1 && apSeen.every((x) => x === `POST /api/channels/outbox/${PID}/approve` || x === `GET /api/channels/outbox/${PID}`), 'APPROVE over the real route: exactly ONE approve request, then only this card\'s reads — never a second send of the page\'s own', { apSeen, text: await bodyText() });
  // r6481: REJECT over the REAL route, on a second draft — ONE reject request with the reason, the card read again: «Rejected»
  await cdp('Page.navigate', { url: `${URL_}/card.html#outbox/${PID2}` });
  await until(`document.body.innerText.includes('A second draft to reject.')`, { timeout: 15000 });
  // r6635 S8 (the real height): a draft taller than the screen — the action row at the screen's lower edge from the first draw; the editor a
  // person focuses scrolls clear of it (never under the row); the Reject step's «Reject» and «Back» in view
  const rowAt = (what) => `(() => { const a = document.querySelector('.act'); if (!a) return null; const r = a.getBoundingClientRect(); return { tall: document.documentElement.scrollHeight > innerHeight + 50, top: r.top, bottom: r.bottom, h: innerHeight, buttons: [...a.querySelectorAll('button')].map((b) => b.textContent)${what} }; })()`;
  const s8a = await evalJs(rowAt(''));
  ok(!!s8a && s8a.tall && s8a.bottom <= s8a.h + 1 && s8a.top < s8a.h && s8a.buttons.includes('Approve'), 'r6635 S8 (the real height): a draft taller than the screen — its action row stands at the screen\'s lower edge from the first draw, Approve in view', s8a);
  await armedNow();
  ok(await press('Edit…') === true, 'a person\'s press on Edit… (the tall draft)', realClick.lastMiss);
  await until(`!!document.querySelector('textarea')`, { timeout: 15000 });
  const boxAt = ", box: (() => { const t = document.querySelector('textarea').getBoundingClientRect(); return { top: t.top, bottom: t.bottom }; })()";
  const s8b = await evalJs(rowAt(boxAt));
  ok(!!s8b && s8b.box.bottom <= s8b.top + 1 && s8b.box.top >= 0 && s8b.bottom <= s8b.h + 1, 'r6635 S8 + r6663 (3) (the real height): the editor the press opened on a tall draft stands in view at once, clear of the action row — never under it, no scroll of the person\'s own', s8b);
  await armedNow();
  ok(await press('Reject…') === true, 'a person\'s press on «Reject…»', realClick.lastMiss);
  const s8c = await evalJs(rowAt(boxAt));
  ok(!!s8c && s8c.bottom <= s8c.h + 1 && s8c.top < s8c.h && s8c.buttons.join() === 'Reject,Back' && s8c.box.top >= 0 && s8c.box.bottom <= s8c.top + 1, 'r6635 S8 (the real height): the Reject step\'s «Reject» and «Back» stand in view on the tall draft', s8c);
  await evalJs(`(() => { const t = document.querySelector('textarea'); t.value = 'not this week'; t.dispatchEvent(new Event('input')); return true; })()`);
  await armedNow();
  const rj0 = reqs.length;
  ok(await press('Reject') === true, 'a person\'s press on «Reject»', realClick.lastMiss);
  const rejected = await until(`document.body.innerText.includes('Rejected')`, { timeout: 15000 });
  const rjSeen = reqs.slice(rj0).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  ok(rejected === true && JSON.stringify(rjSeen) === JSON.stringify([`POST /api/channels/outbox/${PID2}/reject`, `GET /api/channels/outbox/${PID2}`]), 'REJECT over the real route: ONE reject request, then ONE read — drawn «Rejected»', { rjSeen, text: await bodyText() });
  // U2 ⑥ (r6483 (5)): THE REQUEST CARD over the real routes — Approve AND Deny pressed by a person, the requests counted
  console.log('⑥ U2: THE REACH REQUEST CARD — its record\'s facts, Approve and Deny over the real decide route, the requests counted');
  await cdp('Page.navigate', { url: `${URL_}/card.html#request/${RQA}` });
  const drawnA = await until(`document.body.innerText.includes('Builder requests access to') && [...document.querySelectorAll('button')].some((b) => b.textContent === 'Approve')`, { timeout: 15000 });
  ok(drawnA === true, 'the reach card drawn from the request\'s record: who asks, the conversation, Deny / Approve', await bodyText());
  const ra0 = reqs.length;
  await armedNow();
  ok(await press('Approve') === true, 'a person\'s press on «Approve» (r6663 (8): the short label; the card says «this one conversation»)', realClick.lastMiss);
  const approvedA = await until(`[...document.querySelectorAll('p')].some((p) => p.textContent === 'Approved') && !document.body.innerText.includes('Read it again')`, { timeout: 15000 });   // r6714 T2: the page's OWN end, drawn by its last read — never a sleep
  const raSeen = reqs.slice(ra0).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  const recA = await evalJs(`fetch('/api/channels/reach-requests/${RQA}').then((r) => r.json()).then((j) => j.request && j.request.status)`);
  ok(approvedA === true && recA === 'approved' && raSeen.filter((x) => x === `POST /api/channels/reach-requests/${RQA}/approve`).length === 1 && raSeen.every((x) => x === `POST /api/channels/reach-requests/${RQA}/approve` || x === `GET /api/channels/reach-requests/${RQA}`), 'APPROVE over the real decide route (r6714 T2: «Approved» drawn by the page\'s own read AND the record reads approved): exactly ONE request, then only this card\'s reads — never a second press of the page\'s own', { raSeen, text: await bodyText() });
  await cdp('Page.navigate', { url: `${URL_}/card.html#request/${RQD}` });
  await until(`document.body.innerText.includes('to read the thread')`, { timeout: 15000 });
  await armedNow();
  const rd0 = reqs.length;
  ok(await press('Deny') === true, 'a person\'s press on «Deny»', realClick.lastMiss);
  const denied = await until(`document.body.innerText.includes('Denied — nothing changed')`, { timeout: 15000 });
  const rdSeen = reqs.slice(rd0).filter((r) => r.path !== 'data:').map((r) => `${r.method} ${r.path}`);
  ok(denied === true && JSON.stringify(rdSeen) === JSON.stringify([`POST /api/channels/reach-requests/${RQD}/deny`, `GET /api/channels/reach-requests/${RQD}`]), 'DENY over the real decide route: ONE deny request, then ONE read — drawn «Denied — nothing changed»', { rdSeen, text: await bodyText() });
} catch (e) {
  ok(false, 'the run threw', String((e && e.stack) || e));
}
report();
