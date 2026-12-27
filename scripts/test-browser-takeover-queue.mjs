#!/usr/bin/env node
// test-browser-takeover-queue — FAST, in-process (lane browser-takeover-queue — a fleet power user, 2026-10-23: 「我觉得可以在
// browser 这个里面加一个像 Chatbot 的 outbox 一样的功能。…所有等待我 take over 的都在这里集中一下，然后这样我多个 task 并行的时候
// 都可以在这集中处理这些需要 take over 的东西」). ASK A PERSON — ONE request per lease, end to end:
//   the REAL keeper (the request record's ONE writer, its own data dir) + the browser routes in-process + the REAL handback
//   announcer over a REAL For-you store (UserTodoManager) + the SHIPPED CLI (data/bin/vibespace-browser) over the fake
//   `agent-browser` of test-browser-takeover (a real `sleep` daemon per browser):
//   · ask-human files ONE request (waiting) — the queue, the broadcast, data/browser-takeovers.json, ONE urgent For-you item
//     naming it; a second ask on the same lease RE-ASSERTS (the same id, the same item, the new words)
//   · a page verb while it waits: 409 human_asked + the request; a takeover moves it to taken and the verb's browser_paused
//     carries it; a handback nobody chose (the view closed) puts it back to waiting; the EXPLICIT handback resolves it — its
//     ONE delivery names the request, its item resolved by the handback; the next verb runs
//   · the person's Done without a takeover tells the agent ONCE (a second Done: closed); Done on a taken request IS the
//     explicit handback; an agent's bearer never reads the queue or presses Done; another conversation never reads it
//   · the agent's withdraw; a dismissal PARKS it (band 4, still listed, the SAME item); a reply through the item reopens it
//     and wakes the CLI's long-poll (`replied`); the item's ✓ is the person's Done
//   · the CLI: usage, the verb's line, --status, a page verb that WAITS (through the takeover) and runs after the handback,
//     the BOUNDED wait (the server's budget — the gate's 3 s: still waiting ⇒ nothing ran, exit 1), --withdraw, the usage text
//   · the lease going away withdraws it (lease-gone, its item resolved); a restart is a handback (taken ⇒ waiting at load)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, deadPort, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-in below starts is held by its own birth, pid AND start, and ended by it
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81) // lane H: copiesCensus; lane J r2: the stale sweep's patched-copy control
const require = createRequire(import.meta.url);
const B = require('../src/browser-profiles.js');
const K = require('../src/server/browser-keeper.js');
const H = require('../src/server/browser-handback.js');
const express = require('express');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + extra : '')); } return !!c; };
const REPO = new URL('..', import.meta.url).pathname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 3000, every = 20) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(every); } return pred(); };

// ── scratch world ──
const ROOT = scratch('browser-tq');
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const BORN = suiteBirths(ROOT, (c, n, d) => ok(c, n, d && JSON.stringify(d)));   // the stand-in writes the birth of what it starts there; the end of the suite reads them all
const NODE_DIR = path.dirname(process.execPath);
const PATH_ENV = `${BIN}:${NODE_DIR}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
// The FAKE agent-browser (the handles suite's, plus `confirm`/`deny` which log
// the env they ran under — the suite asserts the lease's SESSION name).
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
${BORN.src}
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'wait') { setTimeout(() => { out({ success: true, data: { waited: Number(b) || 0 } }); process.exit(0); }, Number(b) || 0); return; }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + ns); s = { pid: c.pid, profile: process.env.AGENT_BROWSER_PROFILE || null }; writeState(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s }) + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid) && signalBorn(s.pid, 'SIGKILL')) closed = 1; try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
// lane browser-viewport-answer (⑪): \`set viewport W H\` / \`set device NAME\` resize the fake page the fake CDP endpoint answers for
{ const vi = argv.indexOf('set'); if (vi >= 0 && (argv[vi + 1] === 'viewport' || argv[vi + 1] === 'device')) { fs.appendFileSync(path.join(st, 'sets.log'), JSON.stringify({ ns, argv: argv.slice(vi) }) + '\\n'); const pg = argv[vi + 1] === 'device' ? { w: 390, h: 844 } : { w: Number(argv[vi + 2]), h: Number(argv[vi + 3]) }; let prev = {}; try { prev = JSON.parse(fs.readFileSync(path.join(st, 'vp-page.json'), 'utf8')); } catch { } fs.writeFileSync(path.join(st, 'vp-page.json'), JSON.stringify({ ...prev, ...pg })); out({ success: true, data: { width: pg.w, height: pg.h } }); process.exit(0); } }
if (a === 'confirm' || a === 'deny') { fs.appendFileSync(path.join(st, 'confirms.log'), JSON.stringify({ verb: a, id: b, ns, session: process.env.AGENT_BROWSER_SESSION || null, profile: process.env.AGENT_BROWSER_PROFILE || null }) + '\\n'); if (b === 'c_gone') { out({ success: false, data: null, error: 'No pending confirmation' }); process.exit(1); } out({ success: true, data: { confirmed: a === 'confirm', id: b }, error: null }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const confirms = () => { try { return fs.readFileSync(path.join(AB_STATE, 'confirms.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const servers = [];
function cleanup() { for (const s of servers) { try { s.close(); } catch { } } fs.rmSync(ROOT, { recursive: true, force: true }); }
BORN.arm(cleanup);   // every road out (an exit, a throw, a signal): what still runs is ended by its birth first, then the folder goes

const KEY_A = 'bk-0000000a', KEY_B = 'bk-0000000b';
const rtEnv = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME };
const F = require('../src/browser-facts.js');
let clock = 1_000_000;
const now = () => clock;

const settings = { 'browser.takeoverIdleMs': 30000, 'browser.idleTimeoutMs': 600000 };

// ═══ lane browser-takeover-queue: ASK A PERSON — ONE request per lease, its ONE For-you item, the CLI's verb + its wait ═══
// A fleet power user (2026-10-23): 「…所有等待我 take over 的都在这里集中一下…」. The REAL keeper (its own data dir) + the
// routes in-process + the REAL announcer over a REAL For-you store + the shipped CLI: ask → waiting (a page verb refused
// human_asked, the CLI waits) → taken (browser_paused WITH the request) → the explicit handback ends it (the delivery names
// it, the item resolved) · a handback nobody chose puts it back to waiting · Done without a takeover tells the agent once ·
// withdraw · a re-ask re-asserts (ONE row, the SAME item) · a dismissal parks it (band 4, still listed) · a reply reopens
// the item and wakes the wait · the lease ending withdraws it · a restart is a handback (taken ⇒ waiting).
console.log('— lane browser-takeover-queue: ask-human — one request per lease, its one For-you item, the CLI\'s verb + its wait');
{
  const R = require('../src/routes/browser.js');
  const TQ = require('../src/browser-takeover-request.js');
  const { UserTodoManager } = require('../src/user-todos.js');
  const D12 = path.join(ROOT, 'data12'); fs.mkdirSync(D12, { recursive: true });
  const KEY_C = 'bk-0000000c', KEY_D = 'bk-0000000d';
  let clock12 = 5_000_000;
  const bc12 = [];
  const quiet = { log() { }, warn() { }, error() { } };
  const mkKeeper = () => K.create({ dataDir: D12, homeDir: HOME, env: () => rtEnv, broadcast: (m) => bc12.push(m), serverSetting: (k) => settings[k], serverNotice: null, getTelemetry: () => null,
    liveKeys: () => new Set([KEY_C, KEY_D]), runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: quiet, now: () => clock12, install: false, askWaitMs: 3000 });
  const k12 = mkKeeper();
  const p = k12.createProfile({ label: 'Bank' }, { owner: { kind: 'session', id: KEY_C } });
  await k12.attach({ profileId: p.id, browserKey: KEY_C, sessionId: 'sess-c' });
  const TOKEN = 'vsst_' + 'c'.repeat(24), TOKEN_D = 'vsst_' + 'd'.repeat(24);
  const sessC = { agentToken: TOKEN, _browserKey: KEY_C, name: 'Bank reconcile', _browserEnv: [], claudeSessionId: 'conv-c' };
  const active = new Map([['sess-c', sessC], ['sess-d', { agentToken: TOKEN_D, _browserKey: KEY_D, name: 'other', _browserEnv: [], claudeSessionId: 'conv-d' }]]);
  const UT = new UserTodoManager({ dataDir: path.join(ROOT, 'ut12'), onChange: () => { }, expirySweepMs: 0 });
  const delivered = [];
  const deliver = { deliverToConversation: async (cid, text, opts) => { delivered.push({ cid, text, opts }); return { ok: true, via: 'test' }; }, stashFor: () => ({ stored: true }) };
  const ann = H.create({ keeper: k12, deliver, serverSetting: () => undefined, userTodos: UT, activeSessions: active, sessionKeyFor: (s, id) => 'claude:' + (s.claudeSessionId || id), notice: () => { }, log: quiet });
  ann.install();
  R.setup({ keeper: k12, activeSessions: active, browserEnv: () => null, notice: () => { } });
  const app = express(); app.use(express.json()); app.use(R.router);
  const srv = http.createServer(app); const PORT = await freePort(); await new Promise((r) => srv.listen(PORT, '127.0.0.1', r)); servers.push(srv);
  const API = `http://127.0.0.1:${PORT}`;
  const call = async (method, p0, body, headers = {}) => { const r = await fetch(API + p0, { method, headers: { 'Content-Type': 'application/json', ...headers }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }); return { status: r.status, json: await r.json() }; };
  const asC = { Authorization: 'Bearer ' + TOKEN }, asD = { Authorization: 'Bearer ' + TOKEN_D };
  const items = () => UT._state.items.filter((i) => i.action && i.action.type === 'browser-takeover');
  const settle = () => sleep(30); // the announcer's tellDone / delivery are awaited off the event

  // ask
  const e0 = await call('POST', '/api/agent/browser/takeover-request', { text: '   ' }, asC);
  ok(e0.status === 400 && e0.json.code === 'empty', 'an ask with no words is refused empty (400)');
  const a1 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Log in to the bank and solve the captcha' }, asC);
  const id = a1.json.request && a1.json.request.id;
  ok(a1.status === 200 && gateOf(TQ.ID_RE.test(String(id))) && a1.json.request.state === 'waiting' && !a1.json.reasserted && gateOf(/asked a human to take over the "Bank" browser/.test(a1.json.line)) && verdictOf(/waits until they hand back or you withdraw/.test(a1.json.line)), 'ask-human files ONE request (waiting) and answers the agent\'s line (where the person sees it, the next verb waits)', JSON.stringify(a1.json).slice(0, 300));
  const q1 = k12.takeoverRequests();
  ok(q1.length === 1 && q1[0].id === id && q1[0].profileId === p.id && q1[0].browserKey === KEY_C && q1[0].sessionId === 'sess-c' && q1[0].conversationName === 'Bank reconcile' && q1[0].profileLabel === 'Bank', 'the keeper\'s queue lists it: the lease (browser key × profile), the session, the conversation\'s and the profile\'s names');
  const bcLast = bc12.filter((m) => m.type === 'browser-takeovers-updated').pop();
  ok(gateOf(bcLast) && bcLast.requests.length === 1 && bcLast.requests[0].id === id && !('takenBy' in bcLast.requests[0]), 'broadcast with the change (`browser-takeovers-updated`, the owner\'s queue — no viewer id)');
  if (typeof k12._recordsLanded === 'function') k12._recordsLanded();   // B-574d browser-stores 8/8: an agent's ask is handed to the store writer, never awaited — on disk once it landed
  const disk = JSON.parse(fs.readFileSync(path.join(D12, 'browser-takeovers.json'), 'utf8'));
  ok(disk.version === 1 && disk.requests.length === 1 && disk.requests[0].id === id && disk.requests[0].state === 'waiting', 'persisted (data/browser-takeovers.json, on the store writer)');
  const it1 = items();
  ok(it1.length === 1 && it1[0].status === 'open' && it1[0].urgency === 'urgent' && it1[0].action.requestId === id && it1[0].sessionKey === 'claude:conv-c' && it1[0].origin === 'browser' && it1[0].i18n.text.params.words === 'Log in to the bank and solve the captcha', 'the SAME request rides ONE For-you item: urgent (band 1), action browser-takeover naming it, under the conversation\'s key');
  ok(k12.takeoverRequest(id).itemId === it1[0].id && k12.takeoverRequest(id).conversationKey === 'claude:conv-c', 'the record knows its item (one record, two places)');
  // a second ask on the same lease RE-ASSERTS
  clock12 += 60000;
  const a2 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Also accept the cookie banner' }, asC);
  ok(a2.json.request.id === id && gateOf(a2.json.reasserted) && k12.takeoverRequests().length === 1 && k12.takeoverRequest(id).asks === 2 && verdictOf(/the same request/.test(a2.json.line)), 'a second ask on the same lease re-asserts it — the same id, asks 2, never a second row');
  ok(items().length === 1 && items()[0].id === it1[0].id && items()[0].i18n.text.params.words === 'Also accept the cookie banner', '…and the SAME For-you item carries the new words');
  // row B-b134 (主开发 r15565 (3)): the page the card names leaves it (the person drives another, or its tab is gone) — the SAME item says so
  const H1SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-handback.js'), 'utf8'), PAGE_OLD = " || ev.kind === 'page' /* row B-b134: its page changed — the same item, its words anew */";
  let hears = null; const deaf = mutantCopies('takeover-page-kind', REPO).load('src/server/browser-handback.js', anchored(H1SRC, PAGE_OLD, '', 'page-unheard'), 'page-unheard');
  const paged = { ...k12.takeoverRequest(id), url: 'https://bank.example/login', title: 'Sign in', targetId: 'B134' + 'C'.repeat(28) }, detail = () => String(items()[0].detail || '');
  const again = () => k12.requestTakeover({ browserKey: KEY_C, profileId: p.id, sessionId: 'sess-c', text: 'Also accept the cookie banner', url: paged.url, title: paged.title, targetId: paged.targetId });
  again(); const named = detail(), dropped = k12.dropRequestPage(id), unnamed = detail();
  ok(/bank\.example\/login/.test(named) && dropped === true && !/bank\.example/.test(unnamed) && unnamed.includes(TQ.PAGE_UNKNOWN) && items().length === 1 && items()[0].status === 'open', 'row B-b134: a page taken off the request leaves its For-you item too — the same item, open, saying that the page is not known', { named, unnamed });
  again(); deaf.create({ keeper: { ...k12, onTakeoverRequest: (fn) => { hears = fn; return () => {}; } }, deliver, serverSetting: () => undefined, userTodos: UT, activeSessions: active, sessionKeyFor: (s, sid) => 'claude:' + (s.claudeSessionId || sid), notice: () => { }, log: quiet }).install();
  if (hears) hears({ kind: 'page', request: TQ.pageGone(k12.takeoverRequest(id)) });
  ok(typeof hears === 'function' && /bank\.example\/login/.test(detail()), 'RED (the page kind not heard): the item goes on naming a page that the person does not see', detail());
  k12.dropRequestPage(id);
  // a page verb while it waits
  const rz1 = await call('POST', '/api/agent/browser/resolve', { handle: '', wrapper: true }, asC);
  ok(rz1.status === 409 && rz1.json.code === 'human_asked' && gateOf(rz1.json.request) && rz1.json.request.id === id && rz1.json.request.waitMs === 3000 && verdictOf(/did NOT run yet/.test(rz1.json.error)), 'a page verb while a person is asked: 409 human_asked + the request (the CLI waits on it)');
  // the other conversation sees nothing of it
  const g0 = await call('GET', `/api/agent/browser/takeover-request?id=${id}`, undefined, asD);
  const own = await call('GET', '/api/browser/takeovers', undefined, asC);
  ok(g0.status === 404 && own.status === 403 && own.json.code === 'agent_forbidden', 'another conversation cannot read the request (404); an agent\'s bearer never reads the queue (403 agent_forbidden)');
  const owner = await call('GET', '/api/browser/takeovers');
  ok(owner.status === 200 && owner.json.requests.length === 1 && owner.json.requests[0].id === id, 'the owner\'s GET /api/browser/takeovers lists it');
  // the person takes over: taken; the verb answers browser_paused WITH the request
  k12.takeover({ browserKey: KEY_C, profileId: p.id, viewerId: 61, sessionId: 'sess-c' });
  const rz2 = await call('POST', '/api/agent/browser/resolve', { handle: '', wrapper: true }, asC);
  ok(k12.takeoverRequest(id).state === 'taken' && rz2.status === 409 && rz2.json.code === 'browser_paused' && gateOf(rz2.json.request) && rz2.json.request.state === 'taken', 'a takeover moves it to taken (the keeper\'s own takeover road); the verb answers browser_paused WITH the request (the CLI keeps waiting)');
  // a handback nobody chose (the view closed): waiting again, still listed, the item still open
  k12.handback({ browserKey: KEY_C, profileId: p.id, cause: 'viewer-left' });
  ok(k12.takeoverRequest(id).state === 'waiting' && k12.takeoverRequests().length === 1 && items()[0].status === 'open', 'a handback nobody chose (the live view closed) puts it back to WAITING — still listed, the item still open');
  // the explicit handback ends it: done, the delivery names it, the item resolved
  k12.takeover({ browserKey: KEY_C, profileId: p.id, viewerId: 62, sessionId: 'sess-c' });
  clock12 += 1000;
  const h1 = await call('POST', '/api/browser/handback', { sessionId: 'sess-c' }, { 'Sec-Fetch-Site': 'same-origin' });   // lane owner-press-attended r2: the person's page (the door mints the PRESS)
  await settle();
  const r1 = k12.takeoverRequest(id);
  ok(h1.status === 200 && r1.state === 'done' && r1.how === 'handback' && k12.takeoverRequests().length === 0, 'the explicit Hand back resolves it (done, by the handback) — it leaves the queue');
  const dv = delivered.filter((d) => d.cid === 'conv-c').pop();
  ok(gateOf(dv) && gateOf(/The user handed .*"Bank" browser.* back to you after/.test(dv.text)) && gateOf(dv.text.includes(`This answers your request ${id} ("Also accept the cookie banner") — it is done.`)) && dv.opts.spendReason === 'browser-handback', 'the handback\'s ONE delivery names the request it answers (src/browser-interrupt.js\'s words + the request\'s id)', dv && dv.text);
  ok(items()[0].status === 'done' && items()[0].resolvedBy === 'handed-back', '…and its For-you item is resolved by the handback (never by a dismissal)');
  const rz3 = await call('POST', '/api/agent/browser/resolve', { handle: '', wrapper: true }, asC);
  ok(rz3.status === 200 && verdictOf(rz3.json.ok), 'the agent\'s next verb runs');
  // a NEW ask on the same lease (the old one is closed) is a new request; the person's Done without a takeover tells the agent once
  const a3 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Approve the payment in the bank app' }, asC);
  const id3 = a3.json.request.id;
  ok(id3 !== id && k12.takeoverRequests().length === 1, 'an ask after the request closed is a NEW request (its own id)');
  const n0 = delivered.length;
  const d1 = await call('POST', `/api/browser/takeovers/${id3}/done`, {});
  await settle();
  ok(d1.status === 200 && d1.json.how === 'done' && k12.takeoverRequest(id3).state === 'done' && k12.takeoverRequest(id3).how === 'done', 'the person\'s Done on a waiting request resolves it (no takeover)');
  ok(delivered.length === n0 + 1 && verdictOf(/marked your browser request .* done from the Agent browser window/.test(delivered[delivered.length - 1].text)), '…and the agent is told ONCE (the announcer\'s one ladder site)', delivered.slice(n0).map((d) => d.text).join(' | '));
  const d2 = await call('POST', `/api/browser/takeovers/${id3}/done`, {});
  ok(d2.status === 409 && d2.json.code === 'closed' && delivered.length === n0 + 1, 'CONTROL: a second Done is refused closed — nothing is told twice');
  const dAgent = await call('POST', `/api/browser/takeovers/${id3}/done`, {}, asC);
  ok(dAgent.status === 403 && dAgent.json.code === 'agent_forbidden', 'an agent\'s bearer never presses Done');
  // B-574d «browser-stores» 8/8 (lane nl-migrations, 主开发 r5101): the takeover queue on the store writer — an agent's ask handed, never
  // awaited; a PERSON's Done answers after its landing (the writer's answer road), and a landing that fails answers notOnDisk — the
  // Done is in effect (the request closed), never a false refusal — and the writer's retry lands it. RED (an anchored copy of the
  // routes mounted beside them): the Done answered before its landing — the failed landing answered as plain done
  {
    const QF = path.join(D12, 'browser-takeovers.json');
    const doneOver = async (callFn) => {
      const a = await callFn('POST', '/api/agent/browser/takeover-request', { text: 'Sign the form' }, asC);
      const rid = a.json && a.json.request && a.json.request.id;
      k12._recordsLanded();
      fs.rmSync(QF, { force: true }); fs.mkdirSync(QF);   // the queue's name taken by a folder: its next landing fails
      const d = await callFn('POST', `/api/browser/takeovers/${rid}/done`, {});
      const WQ = require('../src/store-writer.js').storeWriter();
      const failedNow = () => !!((WQ.stats().find((x) => x.file === QF) || {}).failures > 0);
      const planted = failedNow() || ((await WQ.durable(QF, { timeoutMs: 8000 })) === false && failedNow());   // the real route answered at the failure; a copy that answers first waits for the write's try   // 主开发 r5135 law 1: the plant's witness — the queue's write with the folder in its name failed
      fs.rmSync(QF, { recursive: true, force: true });   // the writer retries over the freed name
      k12._recordsLanded();
      let landed = null; try { const doc = JSON.parse(fs.readFileSync(QF, 'utf8')); const row = (doc.requests || []).find((x) => x.id === rid); landed = row ? row.state : 'absent'; } catch (e) { landed = 'unread:' + (e.code || e.message); }
      return { planted, ask: a.status, status: d.status, how: d.json && d.json.how, notOnDisk: !!(d.json && d.json.notOnDisk), landed, rid };
    };
    const skip8 = (name, why) => console.log(`  SKIP ${name}: ${why} — its plant was never read (主开发 r5135 law 1): not judged`);
    const D8 = await doneOver(call);
    if (!D8.planted) skip8('8/8', 'the folder in the queue\'s name: the writer\'s write of it never failed'); else ok(D8.ask === 200 && D8.status === 200 && D8.how === 'done' && D8.notOnDisk === true && D8.landed === 'done', 'B-574d browser-stores 8/8: a person\'s Done answers after the takeover queue LANDED — a landing that fails answers notOnDisk (the Done in effect, never a false refusal), and the writer\'s retry lands the request done', D8);
    const MR = mutantCopies('takeover-done-8', REPO), RSRC = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
    const R2 = MR.load('src/routes/browser.js', anchored(RSRC, "  if (typeof k.requestsAnswer !== 'function') return res.json(body);", '  return res.json(body);   // MUTANT: the Done answered before its landing', 'the Done waits for its landing'), 'done-unwaited');
    R2.setup({ keeper: k12, activeSessions: active, browserEnv: () => null, notice: () => { } });
    const app2 = express(); app2.use(express.json()); app2.use(R2.router);
    const srv2 = http.createServer(app2), P2 = await freePort(); await new Promise((r) => srv2.listen(P2, '127.0.0.1', r)); servers.push(srv2);
    const call2 = async (method, p0, body, headers = {}) => { const r = await fetch(`http://127.0.0.1:${P2}` + p0, { method, headers: { 'Content-Type': 'application/json', ...headers }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }); let json = null; try { json = await r.json(); } catch { json = null; } return { status: r.status, json }; };
    const D8x = await doneOver(call2);
    R.setup({ keeper: k12, activeSessions: active, browserEnv: () => null, notice: () => { } });   // the real routes' own setup again for the legs after
    if (!D8x.planted) skip8('8/8 RED', 'the folder in the queue\'s name: the writer\'s write of it never failed'); else ok(D8x.status === 200 && D8x.notOnDisk === false, 'RED (anchored copy of the routes: the Done answered before its landing): the failed landing is answered as plain done — 8/8 goes red', D8x);
  }
  // Done on a TAKEN request = the explicit handback
  const a4 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Pick the right account' }, asC);
  k12.takeover({ browserKey: KEY_C, profileId: p.id, viewerId: 63, sessionId: 'sess-c' });
  clock12 += 1000;
  const d4 = await call('POST', `/api/browser/takeovers/${a4.json.request.id}/done`, {});
  ok(d4.json.how === 'handback' && k12.inputStateFor(KEY_C, p.id).input === 'agent' && k12.takeoverRequest(a4.json.request.id).how === 'handback', 'Done on a TAKEN request is the explicit handback (the controls go back to the agent, the request done by it)');
  // withdraw
  const a5 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Solve the puzzle' }, asC);
  const w5 = await call('POST', '/api/agent/browser/takeover-request', { withdraw: true }, asC);
  await settle();
  ok(w5.status === 200 && gateOf(/withdrew request/.test(w5.json.line)) && k12.takeoverRequest(a5.json.request.id).state === 'withdrawn' && items().find((i) => i.action.requestId === a5.json.request.id).resolvedBy === 'agent', 'the agent withdraws its request (withdrawn; its item resolved by the agent)');
  const w6 = await call('POST', '/api/agent/browser/takeover-request', { withdraw: true }, asC);
  ok(w6.status === 409 && w6.json.code === 'no_request', 'nothing open ⇒ the withdraw is refused no_request');
  // a dismissal parks it (band 4, still listed); a reply reopens the item and wakes the CLI's wait; the ✓ is the person's Done
  const a7 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Enter the SMS code' }, asC);
  const id7 = a7.json.request.id;
  const it7 = items().find((i) => i.action.requestId === id7);
  UT.setStatus(it7.id, 'dismissed', 'user');
  ok(k12.takeoverRequest(id7).state === 'waiting' && k12.takeoverRequest(id7).parked === true && UT.get(it7.id).status === 'open' && UT.get(it7.id).urgency === 'normal' && k12.takeoverRequests().length === 1, 'a dismissal of the item PARKS the request — still listed, the SAME item open at band 4 (normal), never resolved by it');
  const A_ = require('../src/attention-model.js');
  ok(A_.bandOfRow(A_.rowOf(UT.get(it7.id), clock12), clock12) === 4 && TQ.takeoverBadge(k12.takeoverRequests(), clock12, { bands: A_.settingsPolicy(() => undefined), needsMe: A_.needsMe }) === 1, '…its item is a band-4 row now and the rail still counts it');
  const poll = call('GET', `/api/agent/browser/takeover-request?id=${id7}&wait=5000`, undefined, asC);
  await sleep(150);
  UT.resolveByReply(it7.id, 'The code is on its way — wait a minute');
  const pr = await poll;
  ok(pr.status === 200 && pr.json.replied === true && pr.json.open === true && gateOf(/the person replied to your request/.test(pr.json.line)) && UT.get(it7.id).status === 'open' && k12.takeoverRequest(id7).state === 'waiting', 'a reply through the item reopens it (the request still stands) and wakes the agent\'s wait (`replied`)', JSON.stringify(pr.json).slice(0, 300));
  const poll2 = call('GET', `/api/agent/browser/takeover-request?id=${id7}&wait=5000`, undefined, asC);
  await sleep(150);
  UT.setStatus(it7.id, 'done', 'user');
  const pr2 = await poll2;
  await settle();
  ok(pr2.json.open === false && gateOf(/the person is done/.test(pr2.json.line)) && k12.takeoverRequest(id7).state === 'done' && k12.takeoverRequest(id7).how === 'done', 'the item\'s ✓ is the person\'s Done: the request done, the wait answers at once');
  // the shipped CLI: the verb, its --status, a page verb that WAITS for the handback, the bounded wait, --withdraw
  const cliEnv = { TMPDIR: cliTmpOf(ROOT), PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB_STATE, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: TOKEN };
  const runCli = (argv) => new Promise((resolve) => {
    const ch = spawn(process.execPath, [path.join(REPO, 'data/bin/vibespace-browser'), ...argv], { env: cliEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    ch.stdout.on('data', (d) => { stdout += d; }); ch.stderr.on('data', (d) => { stderr += d; });
    const t = setTimeout(() => { try { ch.kill('SIGKILL'); } catch { } }, 30000);
    ch.on('close', (status, signal) => { clearTimeout(t); resolve({ status, signal, stdout, stderr }); });
  });
  const c0 = await runCli(['ask-human']);
  ok(c0.status === 2 && verdictOf(/usage: vibespace-browser ask-human/.test(c0.stderr)), 'CLI: `ask-human` with no words prints its usage (exit 2)');
  const c1 = await runCli(['ask-human', 'Log in to Gmail as the shared mailbox, then hand back']);
  const cid = k12.takeoverRequests()[0] && k12.takeoverRequests()[0].id;
  ok(c1.status === 0 && gateOf(/asked a human to take over the "Bank" browser: "Log in to Gmail as the shared mailbox, then hand back" \(request tr-[0-9a-f]{8}\)/.test(c1.stdout)) && verdictOf(TQ.ID_RE.test(String(cid))), 'CLI: `vibespace-browser ask-human "<words>"` files the request and prints the server\'s line', c1.stdout + c1.stderr);
  const c2 = await runCli(['ask-human', '--status']);
  ok(c2.status === 0 && gateOf(/waiting for a person/.test(c2.stdout)) && verdictOf(c2.stdout.includes(cid)), 'CLI: `ask-human --status` reads it');
  const t0 = Date.now();
  const cw = runCli(['wait', '10']);
  await sleep(1200);
  clock12 += 1000;
  k12.takeover({ browserKey: KEY_C, profileId: p.id, viewerId: 64, sessionId: 'sess-c' });
  await sleep(300);
  clock12 += 1000;
  k12.handback({ browserKey: KEY_C, profileId: p.id, cause: 'explicit' });
  const w = await cw;
  ok(w.status === 0 && gateOf(/waiting for the person \(request tr-/.test(w.stderr)) && gateOf(/note: the person is done \(request tr-[0-9a-f]{8}, handed back\) — re-read the page first; your command runs now/.test(w.stderr)) && Date.now() - t0 >= 1200, 'CLI: a page verb run while the person is asked WAITS (through the takeover too) and runs after the handback', `status ${w.status} ${w.stderr.slice(0, 400)}`);
  const c3 = await runCli(['ask-human', 'One more thing: close the pop-up']);
  const t1 = Date.now();
  const cs = await runCli(['wait', '10']);
  ok(cs.status === 1 && gateOf(/\[human_asked\]/.test(cs.stderr)) && gateOf(/still waiting for the person after 3 s/.test(cs.stderr)) && gateOf(/End your turn: their handback arrives as a message/.test(cs.stderr)) && Date.now() - t1 >= 2900 && !/note: the person is done/.test(cs.stderr), 'CLI: the wait is BOUNDED (the server\'s budget) — still waiting ⇒ nothing ran, exit 1, the line says end the turn', `status ${cs.status} ${cs.stderr.slice(0, 400)}`);
  const c4 = await runCli(['ask-human', '--withdraw']);
  ok(c3.status === 0 && c4.status === 0 && gateOf(/withdrew request/.test(c4.stdout)) && k12.takeoverRequests().length === 0, 'CLI: `ask-human --withdraw` ends it');
  const c5 = await runCli(['wait', '10']);
  ok(c5.status === 0 && !/human_asked/.test(c5.stderr), 'CLI: …and the next verb runs at once');
  const c6 = await runCli(['help']);
  ok(gateOf(/ask-human "<what you need>"/.test(c6.stdout)) && verdictOf(/your next page verb WAITS until they hand back/.test(c6.stdout)), 'CLI: the verb is in the usage');
  // row B-8656 (主开发 r18314): THE CONVERSATION THAT ASKED IS LEFT in its window (a clear), and the browser goes on with the next one: what it had asked a person is over, and nobody is told or woken; the person's hold stands
  {
    const pD = k12.createProfile({ label: 'Mail' }, { owner: { kind: 'session', id: KEY_D } }); await k12.attach({ profileId: pD.id, browserKey: KEY_D, sessionId: 'sess-d' });
    const asked = (bk, text) => k12.requestTakeover({ browserKey: bk, profileId: bk === KEY_C ? p.id : pD.id, sessionId: bk === KEY_C ? 'sess-c' : 'sess-d', text }).request.id, state = (x) => { const q = k12.takeoverRequest(x); return `${q.state} ${q.how}`; };
    const itemOf = (x) => items().find((i) => i.action.requestId === x), heard = [], off = k12.onConfirmation((ev) => { heard.push(`${ev.kind} ${ev.decision || ''}`); });
    const other = asked(KEY_D, 'Approve the sign-in'), first = asked(KEY_C, 'Log in once more'), told0 = delivered.length;
    k12.notePending({ browserKey: KEY_C, profileId: p.id, sessionId: 'sess-c', confirmation: { id: 'c_left', action: 'click', at: clock12, expiresAt: clock12 + 60000 } });
    const early = k12.conversationLeft(KEY_C, { before: clock12 - 1 }), stood = [state(first), k12.pendingFor(KEY_C, p.id).length];
    ok(early === 0 && stood[0] === 'waiting null' && stood[1] === 1, 'a conversation left before the ask was made: the ask is the next one\'s, and stands', { early, stood });
    const n = k12.conversationLeft(KEY_C); await settle();
    ok(n === 2 && state(first) === 'withdrawn left' && itemOf(first).status === 'done' && itemOf(first).resolvedBy === 'went-on' && k12.pendingFor(KEY_C, p.id).length === 0 && heard.join() === 'pending ,resolved left' && delivered.length === told0, 'the conversation that asked is left: its request and the act that waited for a yes are over, each by its own end, and nobody is told', { n, first: state(first), item: itemOf(first).resolvedBy, heard, told: delivered.length - told0 });
    ok(state(other) === 'waiting null' && itemOf(other).status === 'open' && k12.conversationLeft(KEY_C) === 0, '…another conversation\'s stands, and there is nothing to end a second time');
    // the person is driving at that moment
    clock12 += 1000; k12.setInFlightReader(() => [{ id: 'c1', verb: 'fill', at: clock12 }]);
    const second = asked(KEY_C, 'And once more'); k12.takeover({ browserKey: KEY_C, profileId: p.id, viewerId: 66, sessionId: 'sess-c' });
    const verbs = () => (k12.interruptionOf(KEY_C, p.id) || { verbs: null }).verbs, was = JSON.stringify(verbs()); clock12 += 1000; k12.conversationLeft(KEY_C);
    ok(was === '["fill"]' && JSON.stringify(verbs()) === '[]' && state(second) === 'withdrawn left' && k12.inputStateFor(KEY_C, p.id).input === 'user' && k12.leasesFor(KEY_C).some((l) => l.profileId === p.id), 'a person who drives at that moment goes on driving, over the same browser; what was cut off then is nobody\'s to run again', { was, now: verbs(), state: state(second), input: k12.inputStateFor(KEY_C, p.id).input });
    k12.setInFlightReader(null); k12.handback({ browserKey: KEY_C, profileId: p.id, cause: 'viewer-left' }); off(); k12.detach({ profileId: pD.id, browserKey: KEY_D, by: 'user' }); await settle();
  }
  // the lease ending withdraws it; a restart is a handback (taken ⇒ waiting)
  const a8 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Last one' }, asC);
  k12.takeover({ browserKey: KEY_C, profileId: p.id, viewerId: 65, sessionId: 'sess-c' });
  k12.requestTakeover({ browserKey: KEY_C, profileId: p.id, sessionId: 'sess-c', text: 'Last one', url: 'https://bank.example/login', title: 'Sign in' }); // row B-b134: as the release wrote it — a page, and no tab
  k12._recordsLanded();   // B-574d browser-stores 8/8: the queue is the store writer's record — a restart in one process reads it after its landing (a process's exit lands it)
  const k12b = mkKeeper();
  ok(k12b.takeoverRequest(a8.json.request.id).state === 'waiting', 'a restart is a handback by construction: a request TAKEN at shutdown waits again at load (nobody said it is done)');
  ok(k12.takeoverRequest(a8.json.request.id).url === 'https://bank.example/login' && k12b.takeoverRequest(a8.json.request.id).url === '', 'row B-b134: a request written with a page and no tab names no page after the restart');
  k12b.shutdown();
  k12.handback({ browserKey: KEY_C, profileId: p.id, cause: 'explicit' }); // (its own handback ends it on this keeper)
  const a9 = await call('POST', '/api/agent/browser/takeover-request', { text: 'Gone with the lease' }, asC);
  k12.detach({ profileId: p.id, browserKey: KEY_C, by: 'user' });
  await settle();
  const r9 = k12.takeoverRequest(a9.json.request.id);
  ok(r9.state === 'withdrawn' && r9.how === 'lease-gone' && items().find((i) => i.action.requestId === r9.id).resolvedBy === 'conversation-gone', 'the lease going away withdraws its request (lease-gone) and resolves its item');
  const nb = await call('POST', '/api/agent/browser/takeover-request', { text: 'x', handle: 'nope' }, asC);
  ok(nb.status === 404 && nb.json.code === 'not_attached', 'an ask naming a browser this conversation does not hold is refused (not_attached)');
  ann.shutdown(); k12.shutdown();
}

BORN.sceneEnd('ask a person: the requests, the item, the CLI', { last: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
