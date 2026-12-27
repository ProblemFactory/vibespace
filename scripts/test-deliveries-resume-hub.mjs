#!/usr/bin/env node
// test-deliveries-resume-hub.mjs — the manager design's piece 7 ON A REAL HUB (主开发 2026-11-17; the owner's narrowed rule 04:56Z,
// the grant on the job 05:02Z, its three writers 05:13Z): a throwaway hub (this tree), a stub CLI that logs every stdin frame by
// conversation (and stands in for the CLI's inbox — its registry record once started, the frames it takes: place-8), the REAL jobs engine (notify-cron reminders), the REAL spend guard and ledger, the REAL resume road — and a
// MACHINE RESTART staged by ending every process rooted in the scratch tree, then booting again over the same data.
//   ① the grant's writers BEFORE the end: the person's press (POST /api/jobs/:id/wake-grant); a manager key holding the verb
//      jobs.wakeGrant (the row records the key); a key WITHOUT the verb refused by name; an agent token's write refused by name,
//      naming the propose door; propose-wake files ONE proposal card for the person (lane login-request-card's unit binds the
//      door), a second proposal from the same conversation JOINS that card — the grant still no until a person's press
//   ② the restart: R ended by it (kept `dead-socket-at-boot` — the boot writes it); P ended by a PERSON and A by an AGENT (kept
//      `ended` + endedBy — STAND-IN for piece 3's writer, which no tree has yet: this suite writes that record as piece 3 will)
//   ③ the first reminders fire: R is resumed with NO grant — ONE frame, the design's sentence, the window's line; P's schedule
//      WITHOUT the grant and A's plain job wait — nothing starts — and their journals say it was ended on purpose (RED CONTROL:
//      R's road is the restart road applied to the same reminder shape)
//   ④ the person grants P's schedule between its two fires; the second fire resumes P ONCE, the line «you allowed it»; A's granted
//      job resumes A; K's job, granted by the manager key, resumes K and the line names the key; ONE ledger row per resume
// THE MOMENTS (主开发 12:46Z): no wall-clock minute marks — one-time reminders at fixed offsets from their registration (75 s and
// 120 s: both well after the second boot), and every check WAITS on the ledger's row / the resumed run, never a fixed sleep.
// (P's two fires are two one-time reminders: the grant flips the second — the schedule-level rule is the in-process suite's.)
// Run: node scripts/test-deliveries-resume-hub.mjs   (heavy: ~2.5 min; the integrator runs it alone at lining)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, vncEnv } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c, B-cdb2): the tree, the home, the stub and the folder live in its root
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const VNC_ENV = await vncEnv();
const [PORT] = await freePorts(1);
const BASE = `http://127.0.0.1:${PORT}`;
// ONE minted root (hub-boot rules 1, 9): at exit — or at a signal — the helper ends the hub and everything rooted here (every stub CLI
// carries the root's HOME), removes the worktree through git, then the root; this suite ends nothing of its own
const root = mintRoot('dr-hub');
const wt = path.join(root, 'wt'), stubDir = path.join(root, 'stub'), fakeHome = path.join(root, 'home'), CWD = path.join(root, 'cwd');
for (const d of [stubDir, fakeHome, CWD]) fs.mkdirSync(d, { recursive: true });

const { ok, counts } = checker();   // B-119d: THE ONE checker (scripts/lib/check.mjs) — a condition is a boolean, a name a string, else it throws
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SECOND = 'deliveries resume leg second password';

// ── a throwaway hub: the committed tree + this tree's src / public / data/bin (the CLI ships there) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
execSync(`rm -rf ${wt}/data/bin && mkdir -p ${wt}/data && cp -r ${repo}/data/bin ${wt}/data/bin`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// a stub claude: every spawn announces ITS OWN conversation id and records its env + argv (the token, what the spawn asked)
const stubPath = path.join(stubDir, 'claude');
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
// a RESUMED run (the manager design's piece 4) is that conversation: it echoes --resume's id; every run logs its stdin lines by id
const sid = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : require('crypto').randomUUID();
fs.writeFileSync(${JSON.stringify(stubDir)} + '/env-' + process.pid + '.json', JSON.stringify({ sid, args, token: process.env.VIBESPACE_SESSION_TOKEN || null, webui: process.env.CLAUDE_WEBUI_SESSION_ID || null }));
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: sid, model: 'claude-fable-5', cwd: process.cwd(), tools: [], permissionMode: 'default', claude_code_version: '2.1.274' }) + '\\n');
// its transcript, where the CLI keeps one (~/.claude/projects/<the folder, encoded>/<id>.jsonl): an ENDED conversation is found by it
if (!args.includes('--resume')) { const proj = require('path').join(require('os').homedir(), '.claude', 'projects', process.cwd().replace(/[/._]/g, '-')); fs.mkdirSync(proj, { recursive: true }); const at = new Date().toISOString(); fs.writeFileSync(proj + '/' + sid + '.jsonl', JSON.stringify({ type: 'user', message: { role: 'user', content: 'hello' }, uuid: 'u-' + sid, timestamp: at, cwd: process.cwd(), sessionId: sid }) + '\\n' + JSON.stringify({ type: 'assistant', message: { id: 'msg_' + sid, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'hi' }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: 'a-' + sid, parentUuid: 'u-' + sid, timestamp: at, cwd: process.cwd(), sessionId: sid }) + '\\n'); }
// A FRAME IT TAKES is written down with its moment and ANSWERED, as the CLI answers: the turn's end on stdout. The next turn nobody typed on this
// account waits for that first word (60 s at the most: src/server/spend-guard.js nextFact), so behind a stub that says nothing the last of three
// reminders of one moment went after more than two minutes
function took(line) {
  const file = ${JSON.stringify(stubDir)} + '/stdin-' + sid + '.ndjson'; let m = null; try { m = JSON.parse(line); } catch { }
  fs.appendFileSync(file, line + '\\n'); if (!m || m.type !== 'user') return;
  fs.appendFileSync(file, JSON.stringify({ type: 'took', at: Date.now() }) + '\\n');
  process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, session_id: sid, result: 'ok' }) + '\\n');
}
// THE CLI'S INBOX, STOOD IN (place-8, 主开发 2026-11-20 03:44Z): a real claude registers ~/.claude/sessions/<pid>.json once it has
// STARTED — its conversation id, pid, /proc start time and a SERVED socket — with a key file beside it; a post is an auth line then a
// user line. A frame it takes is logged as the CLI takes it: a user frame of this conversation (the hand-over's one road here)
{
  const net = require('net'), crypto = require('crypto');
  const reg = ${JSON.stringify(path.join(fakeHome, '.claude', 'sessions'))}, sock = ${JSON.stringify(stubDir)} + '/in-' + process.pid + '.sock';
  const key = crypto.randomBytes(16).toString('hex'), st = fs.readFileSync('/proc/self/stat', 'utf8'), procStart = st.slice(st.lastIndexOf(')') + 2).split(' ')[19];
  const inbox = net.createServer((c) => { let b = '', authed = false; c.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { const line = b.slice(0, i); b = b.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (m && m.type === 'auth') authed = m.token === key; else if (m && m.type === 'user' && authed) took(line); } }); });
  inbox.listen(sock, () => { fs.mkdirSync(reg, { recursive: true }); fs.writeFileSync(reg + '/' + process.pid + '.' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16) + '.key', key, { mode: 0o600 }); fs.writeFileSync(reg + '/' + process.pid + '.json', JSON.stringify({ pid: process.pid, sessionId: sid, messagingSocketPath: sock, procStart, startedAt: Date.now() })); });
}
let inBuf = '';
process.stdin.on('data', (d) => { inBuf += d; let i; while ((i = inBuf.indexOf('\\n')) >= 0) { const line = inBuf.slice(0, i); inBuf = inBuf.slice(i + 1); if (line.trim()) took(line); } });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
let hub = null;
/** (re)start the hub on the same tree and data — the restart road needs a second boot over the first one's records (the same root,
 *  the same port; its log `<root>/hub.log` appended by each start) */
async function boot() {
  hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });
  return hub.ready({ ms: 30000 });
}
/** the suite's own end: its socket, then the hub by its identity (everything rooted, the root's files and the worktree go with the
 *  helper's exit hook — no signal line of this suite's own: the helper armed the end at the mint) */
const cleanup = () => { try { ws && ws.close(); } catch { } try { hub && hub.stop(); } catch { } };
await boot();

/** ONE request — a PERSON on the page (Sec-Fetch-Site same-origin: the person doors' rule) or an agent's Bearer. */
const req = (method, p, body, { bearer = null } = {}) => new Promise((resolve) => {
  const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
  const headers = { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : { 'Sec-Fetch-Site': 'same-origin', Origin: BASE }), ...(data ? { 'Content-Length': data.length } : {}) };
  const r = http.request(`${BASE}${p}`, { method, headers }, (res) => { let t = ''; res.on('data', (c) => { t += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(t); } catch { } resolve({ status: res.statusCode, json: j }); }); });
  r.on('error', (e) => resolve({ status: 0, json: { error: e.message } }));
  if (data) r.write(data); r.end();
});
const cli = (args, token) => new Promise((resolve) => {
  const p = spawn(process.execPath, [path.join(wt, 'data/bin/vibespace-api'), ...args], { env: { PATH: process.env.PATH, VIBESPACE_API: BASE, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code) => { let json = null; try { json = JSON.parse(out); } catch { } resolve({ code, out, err, json }); });
});
const stubs = () => fs.readdirSync(stubDir).filter((x) => x.startsWith('env-')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')); } catch { return null; } }).filter(Boolean);
const active = async () => ((await req('GET', '/api/active')).json || {}).sessions || [];
const until = async (fn, ms = 15000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(250); } };
/** THE WINDOW'S LINE WHERE THE PAGE READS IT (place-8, 主开发 2026-11-20 04:56Z): the newest `active-sessions` frame on this suite's own
 *  WebSocket — the hub sends it at connect and at every change (server.js activeSessionsPayload, the page's chat-view reads its
 *  row.resumedBy); GET /api/active keeps its own, smaller field list and never carried resumedBy. The conversation's row, waited for
 *  until it carries the resumed line (bounded), else the newest row as it is. */
const liveRowOf = (sid) => { for (let i = frames.length - 1; i >= 0; i--) { const m = frames[i]; if (!m || m.type !== 'active-sessions') continue; const r = (m.sessions || []).find((x) => x && (x.backendSessionId === sid || x.claudeSessionId === sid || String(x.sessionKey || '').endsWith(`:${sid}`))); if (r) return r; } return null; };
const resumedRowOf = async (sid) => (await until(() => { const r = liveRowOf(sid); return r && r.resumedBy ? r : null; }, 10000)) || liveRowOf(sid);

const WebSocket = require('ws');
let ws = null;
const frames = [];
async function connect() { ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} }); }
await connect();
/** A live conversation through the real create path (the owner's own ws frame) → {wid, sid, token}. */
async function liveConversation(reqId, extra = {}) {
  const before = new Set(stubs().map((x) => x.sid));
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId, ...extra }));
  const created = await until(() => frames.find((m) => m && m.type === 'created' && m.reqId === reqId));
  const st = await until(() => stubs().find((x) => !before.has(x.sid) && x.token));
  const live = st && await until(async () => (await active()).find((s) => s.id === (created && created.sessionId) && (s.backendSessionId === st.sid || s.claudeSessionId === st.sid)));
  return { wid: created && created.sessionId, sid: st && st.sid, token: st && st.token, live: !!live };
}

const stdinOf = (sid) => { try { return fs.readFileSync(path.join(stubDir, `stdin-${sid}.ndjson`), 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
const userFrames = (sid) => stdinOf(sid).filter((m) => m.type === 'user');
/** when it took its frame, in seconds after `t` (an ISO moment); «-»: it took none */
const tookAfter = (sid, t) => { const m = stdinOf(sid).find((x) => x.type === 'took'); return m ? `${((m.at - Date.parse(t)) / 1000).toFixed(1)} s` : '-'; };
const frameText = (m) => { const c = m && m.message && m.message.content; return typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && x.text) || '').join('') : JSON.stringify(m); };
const ledgerRows = () => { try { const b = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'spend-budget.json'), 'utf8')).budget || {}; return (b.instance || []).length; } catch { return 0; } };
const resumedRun = (sid) => stubs().filter((x) => x.args.includes('--resume') && x.args[x.args.indexOf('--resume') + 1] === sid);
const jobsAll = async () => ((await req('GET', '/api/jobs')).json || {}).jobs || [];
const jobNamed = async (name) => (await jobsAll()).find((j) => j.name === name) || null;
const job = (args, token) => new Promise((resolve) => {
  const p = spawn(process.execPath, [path.join(wt, 'data/bin/vibespace-job'), ...args], { env: { PATH: process.env.PATH, VIBESPACE_API: BASE, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code) => resolve({ code, out, err }));
});
/** the STAND-IN for piece 3's writer: the kept record of a conversation ended ON PURPOSE (its meta moved to `.json.stopped`
 *  with stopReason «ended» and who) — written while the hub is down, read by the next boot like any kept record */
function endOnPurpose(sid, endedBy) {
  const dir = path.join(wt, 'data', 'session-meta');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    let m = null; try { m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
    if (!m || (m.claudeSessionId !== sid && m.backendSessionId !== sid)) continue;
    fs.writeFileSync(path.join(dir, f + '.stopped'), JSON.stringify({ ...m, status: 'stopped', stopReason: 'ended', stoppedAt: Date.now(), endedBy }));
    fs.unlinkSync(path.join(dir, f));
    return f;
  }
  return null;
}
const isoIn = (ms) => new Date(Date.now() + ms).toISOString();   // a one-time reminder's moment, relative to its registration

try {
  console.log('① five conversations, their reminders, and the grant\'s writers');
  const su = await req('POST', '/api/vault/setup', { password: SECOND });
  ok(su.status === 200 && !!su.json && su.json.state === 'unlocked', 'the vault set up by a person on the page (the keys need it)', su);
  const C = await liveConversation('dr-coord', { name: 'coordinator' });
  const E = await liveConversation('dr-other', { name: 'no verb' });
  const R = await liveConversation('dr-r', { name: 'restart ended' });
  const P = await liveConversation('dr-p', { name: 'person ended' });
  const A = await liveConversation('dr-a', { name: 'agent ended' });
  const K = await liveConversation('dr-k', { name: 'key granted' });
  ok([C, E, R, P, A, K].every((x) => x.live && /^vsst_/.test(x.token)), 'six live conversations, each with its own token and conversation id', [C, E, R, P, A, K].map((x) => x.live));
  const T1 = isoIn(75e3), T2 = isoIn(120e3);
  const reg = async (who, name, at, text) => job(['notify-cron', '--name', name, '--at', at, '--text', text], who.token);
  const regs = [await reg(R, 'r-remind', T1, 'the R reminder'), await reg(P, 'p-remind', T1, 'the P reminder'), await reg(P, 'p-second', T2, 'the P second reminder'), await reg(A, 'a-plain', T1, 'the A plain result'), await reg(A, 'a-granted', T2, 'the A granted result'), await reg(K, 'k-remind', T2, 'the K reminder')];
  ok(regs.every((r) => r.code === 0), `six one-time reminders registered by their own conversations (at ${T1} and ${T2})`, regs.map((r) => r.err || r.out).join(' | '));
  const J = {}; for (const n of ['r-remind', 'p-remind', 'p-second', 'a-plain', 'a-granted', 'k-remind']) J[n] = await jobNamed(n);
  ok(Object.values(J).every((j) => j && j.wakesEndedOwner === false), '…each owned by its conversation, no grant (the default)', Object.values(J).map((j) => j && [j.name, j.wakesEndedOwner]));

  const byToken = await req('POST', `/api/agent/jobs/${J['p-remind'].id}/wake-grant`, { grant: true }, { bearer: P.token });
  const cookieWithBearer = await req('POST', `/api/jobs/${J['p-remind'].id}/wake-grant`, { grant: true }, { bearer: P.token });
  ok(byToken.status === 403 && byToken.json.code === 'wake_grant_person_only' && /Terminate confirm/.test(byToken.json.error) && /jobs\.wakeGrant/.test(byToken.json.error) && /vibespace-job propose-wake/.test(byToken.json.error) && cookieWithBearer.status === 403 && cookieWithBearer.json.code === 'wake_grant_person_only',
    'an agent token\'s WRITE is refused by name — on its own route and on the person\'s — naming the doors that exist (the person\'s, the key verb) and the propose door', { byToken, cookieWithBearer });
  const created = await req('POST', '/api/agent/jobs', { kind: 'cron', name: 'sneaky', schedule: { at: Date.now() + 3600e3 }, action: { type: 'notify', text: 'x' }, wakesEndedOwner: true }, { bearer: P.token });
  ok(created.status === 403 && created.json.code === 'wake_grant_person_only' && !(await jobNamed('sneaky')), '…and a registration carrying the field is refused by name (nothing created)', created);
  const prop = await job(['propose-wake', J['p-remind'].id, 'so the morning digest reaches it after an end'], P.token);
  const regProp = await job(['notify-cron', '--name', 'p-extra', '--at', isoIn(3600e3), '--text', 'extra', '--propose-wake', 'it carries the digest'], P.token);
  const cards = (((await req('GET', '/api/user-todos')).json || {}).todos || {}).open || [];
  const pCards = cards.filter((i) => i && i.action && i.action.type === 'end-proposal' && i.action.kind === 'wake' && String(i.sessionKey || '').endsWith(`:${P.sid}`));
  ok(prop.code === 0 && /proposed to the person/.test(prop.out) && regProp.code === 0 && /proposed to the person/.test(regProp.out) && pCards.length === 1
      && JSON.stringify(((pCards[0].card || {}).rows || []).map((r) => r.id).sort()) === JSON.stringify([J['p-remind'].id, (await jobNamed('p-extra') || {}).id].sort()),
    'propose-wake files ONE proposal card for the person (lane login-request-card binds the door); --propose-wake at registration creates the job and JOINS the same card — one card per proposer, a row per job', { prop, regProp, pCards });
  const rows0 = (await req('GET', `/api/jobs-wake-grants?conversation=${P.sid}`)).json || {};
  ok(Array.isArray(rows0.rows) && rows0.rows.length >= 2 && rows0.rows.every((r) => r.grant === false), '…the grant stays NO until a person\'s press (the doors\' rows say so)', rows0);

  const pressA = await req('POST', `/api/jobs/${J['a-granted'].id}/wake-grant`, { grant: true });
  ok(pressA.status === 200 && pressA.json.wakesEndedOwner === true && !!pressA.json.wakeGrantBy && pressA.json.wakeGrantBy.kind === 'person', 'the PERSON\'s press grants A\'s second job (the row records the person)', pressA);
  const mk = await req('POST', '/api/automation/keys', { name: 'dispatch', scopes: ['jobs.wakeGrant'], limits: { cwdRoots: [CWD], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] } });
  const KEY = mk.json && mk.json.key && mk.json.key.id;
  await req('POST', `/api/automation/keys/${KEY}/grants`, { subjects: [`session:${C.sid}`] });
  const kg = ((await req('GET', '/api/automation/keys')).json.keys.find((k) => k.id === KEY) || { grants: [] }).grants.find((g) => g.subject === `session:${C.sid}`);
  const widen = kg && await req('POST', `/api/automation/grants/${kg.id}/reach`, { reach: 'instance', base: kg.stamp });
  const mk2 = await req('POST', '/api/automation/keys', { name: 'reader', scopes: ['conversations.status'], limits: { cwdRoots: [CWD], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] } });
  await req('POST', `/api/automation/keys/${mk2.json.key.id}/grants`, { subjects: [`session:${E.sid}`] });
  const viaKey = await cli(['call', 'jobs.wakeGrant', '--job', J['k-remind'].id, '--grant', 'on'], C.token);
  // E NAMES its own key (--key): a key WITHOUT the verb is refused BY NAME. With no --key, the ONE other live key that holds the verb
  // would be ASKED for (pickKey's documented law: the owner's first-use card, the call waits for the owner) — not this leg's state
  const noVerb = await cli(['call', 'jobs.wakeGrant', '--job', J['k-remind'].id, '--grant', 'on', '--key', mk2.json.key.id], E.token);
  const kj = await jobNamed('k-remind');
  ok(viaKey.code === 0 && !!widen && kj.wakesEndedOwner === true && !!kj.wakeGrantBy && kj.wakeGrantBy.kind === 'key' && kj.wakeGrantBy.name === 'dispatch', 'a MANAGER KEY holding jobs.wakeGrant sets K\'s grant (the row records the key by name)', { viaKey, wg: kj && kj.wakeGrantBy });
  ok(noVerb.code !== 0 && /verb_not_in_scope/.test(noVerb.err + noVerb.out) && !!kj.wakeGrantBy && kj.wakeGrantBy.name === 'dispatch', '…a key WITHOUT the verb, named by its holder (--key), is refused by name (verb_not_in_scope) — and nothing written', noVerb);

  console.log('② the machine restarts: R by the restart; P by a person, A by an agent, K by a person (piece 3\'s record, stood in)');
  try { ws.close(); } catch { }
  // THE MACHINE RESTART: the hub AND everything it started (each stub CLI carries the root's HOME) ended by identity — the helper's
  // stop, not hubOnly (no session outlives a machine restart); then a bounded wait for the first hub's own exit, red by name at its bound
  // 主开发 r7916: A MACHINE RESTART IS A TRUE CRASH — graceMs 0 (scripts/hub-boot.mjs: «a suite that must stage a TRUE crash asks
  // graceMs: 0»). Since r7620 (6) (aed100edb / bb460c1ea) the helper's hard signal is GRACED, SIGTERM first: dtach's master then
  // removes its own socket and the first hub shuts down on its own road, so the boot never met R's dead socket (train 431's hosted red).
  // R's socket, named before the restart: the premise is witnessed — the restart LEAVES it, dead, as a machine restart does
  const sockR = (() => { const dir = path.join(wt, 'data', 'session-meta'); for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) { try { const m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (m && (m.claudeSessionId === R.sid || m.backendSessionId === R.sid)) return f.slice(0, -'.json'.length); } catch { } } return null; })();
  const first = hub, ended = first.stop({ graceMs: 0 });
  const gone = await until(() => (first.child.exitCode !== null || first.child.signalCode ? true : null), 10000);
  console.log(`    the restart's stop: ${ended.signalled.length} ended by identity (${ended.signalled.map((x) => x.via).join(', ')}), ${ended.left.length} left${ended.left.length ? ' — ' + JSON.stringify(ended.left) : ''}`);
  ok(!!gone && ended.left.length === 0, 'the restart ended the first hub (its process gone within 10 s) and everything it started', { gone, ended });
  const sockLeft = !!sockR && fs.existsSync(path.join(wt, 'data', 'sockets', sockR));
  ok(sockLeft, `THE PREMISE: the restart LEFT R's socket behind (${sockR || 'no socket named'}), dead — what a machine restart leaves and the boot retires (a graced end would let dtach remove it)`, { sockR, sockLeft });
  const kept = [endOnPurpose(P.sid, { kind: 'person', actorId: 'person', name: null }), endOnPurpose(A.sid, { kind: 'agent', actorId: `agent:${C.sid}`, name: 'coordinator' }), endOnPurpose(K.sid, { kind: 'person', actorId: 'person', name: null })];   // piece 3's endedBy {kind, actorId, name}
  ok(kept.every(Boolean), 'the kept records of the three ended on purpose (stand-in for piece 3\'s writer)', kept);
  const booted = await boot();
  await connect();
  const keptR = await until(() => fs.readdirSync(path.join(wt, 'data', 'session-meta')).filter((f) => f.endsWith('.json.stopped')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(wt, 'data', 'session-meta', f), 'utf8')); } catch { return null; } }).find((m) => m && (m.claudeSessionId === R.sid || m.backendSessionId === R.sid) && m.stopReason === 'dead-socket-at-boot'), 20000);
  ok(!!booted && !!keptR, 'the hub boots again; R\'s record says the restart ended it (dead-socket-at-boot — the boot wrote it)', { booted, keptR: !!keptR });
  const ledger0 = ledgerRows();

  console.log(`③ ${T1}: the first reminders`);
  const rBack = await until(() => (resumedRun(R.sid).length && userFrames(R.sid).length >= 1 && ledgerRows() > ledger0 ? true : null), 150000);   // waits on the ledger's row
  const rf = userFrames(R.sid);
  ok(!!rBack && resumedRun(R.sid).length === 1 && rf.length === 1 && /the R reminder/.test(frameText(rf[0])) && /resumed to hand you this/.test(frameText(rf[0])),
    'R (ended by the restart, NO grant) is resumed: its CLI started with --resume, ONE user frame — the reminder and the design\'s sentence', { runs: resumedRun(R.sid).length, frames: rf.map(frameText) });
  const rRow = await resumedRowOf(R.sid);   // the page's own door (the ws frame), never GET /api/active
  ok(!!rRow && !!rRow.resumedBy && !!rRow.resumedBy.params && /r-remind/.test(rRow.resumedBy.params.what) && Number(rRow.resumedBy.at) > 0, '…its window\'s line says what resumed it and when (the session\'s resumedBy)', rRow && rRow.resumedBy);
  const wakeLine = (j) => (j.notifyLog || []).find((l) => l && l.lane === 'wake' && l.ok === false);
  const jobOf = async (n) => ((await req('GET', `/api/jobs/${J[n].id}`)).json || {}).job || {};
  await until(async () => (wakeLine(await jobOf('p-remind')) && wakeLine(await jobOf('a-plain')) ? true : null), 60000);   // waits on the journals' wake lines
  const pJ = await jobOf('p-remind'), aJ = await jobOf('a-plain');
  ok(resumedRun(P.sid).length === 0 && userFrames(P.sid).length === 0, 'P\'s schedule WITHOUT the grant fired at a PERSON-ended conversation: NOTHING starts (no --resume run, no frame)', { runs: resumedRun(P.sid).length });
  ok(!!wakeLine(pJ) && /ended on purpose by a person/.test(wakeLine(pJ).reason), '…its journal says its owner was ended on purpose, and by whom', pJ.notifyLog);
  const pRowW = await until(async () => { const rows = ((await req('GET', '/api/sessions')).json || {}).sessions || []; const r = rows.find((x) => (x.backendSessionId || x.sessionId) === P.sid); return r && r.waiting ? r : null; }, 15000);   // the sweep's cache answers for 4.5 s
  ok(!!pRowW && !!pRowW.waiting && pRowW.waiting.n >= 1 && pRowW.waiting.code === 'ended_on_purpose', '…and P\'s ENDED row in the sessions list carries the waiting fact (n ≥ 1, ended on purpose) — the card and the window\'s bar word it', pRowW && pRowW.waiting);
  ok(resumedRun(A.sid).length === 0 && !!wakeLine(aJ) && /coordinator/.test(wakeLine(aJ).reason), 'A\'s job WITHOUT the grant at an AGENT-ended conversation waits — its journal names the agent', aJ.notifyLog);

  console.log(`④ ${T2}: the granted ones`);
  const pressP = await req('POST', `/api/jobs/${J['p-second'].id}/wake-grant`, { grant: true });
  ok(pressP.status === 200 && pressP.json.wakesEndedOwner === true, 'the person grants P\'s second reminder between the two fires', pressP);
  const ledger1 = ledgerRows();
  const pBack = await until(() => (userFrames(P.sid).length && userFrames(A.sid).length && userFrames(K.sid).length && ledgerRows() >= ledger1 + 3 ? true : null), 150000);   // waits on the ledger's rows
  console.log(`    their frames, after the reminders' moments: R ${tookAfter(R.sid, T1)} · P ${tookAfter(P.sid, T2)}, A ${tookAfter(A.sid, T2)}, K ${tookAfter(K.sid, T2)}`);   // one after another on one account
  const rowOf = resumedRowOf;   // the page's own door (the ws frame), never GET /api/active
  const pRow = await rowOf(P.sid), kRow = await rowOf(K.sid), aRow = await rowOf(A.sid);
  ok(!!pBack && resumedRun(P.sid).length === 1 && userFrames(P.sid).length === 1 && /the P second reminder/.test(frameText(userFrames(P.sid)[0])) && /the P reminder/.test(frameText(userFrames(P.sid)[0])) && !!pRow && !!pRow.resumedBy && /you allowed it/.test(pRow.resumedBy.key),
    'the same schedule WITH the grant resumes P ONCE (one run, one frame) — and the window says what resumed it and that the person allowed it', { runs: resumedRun(P.sid).length, line: pRow && pRow.resumedBy });
  ok(resumedRun(A.sid).length === 1 && userFrames(A.sid).length === 1 && /the A granted result/.test(frameText(userFrames(A.sid)[0])) && /the A plain result/.test(frameText(userFrames(A.sid)[0])) && !!aRow && !!aRow.resumedBy && /you allowed it/.test(aRow.resumedBy.key),   // B-119d: it passed on the OBJECT (any reason) — now the reason's words, as P's
    'A\'s job WITH the person\'s grant resumes the AGENT-ended conversation (its waiting plain result rides the same frame) — and the window says the person allowed it', { frames: userFrames(A.sid).map(frameText) });
  ok(resumedRun(K.sid).length === 1 && userFrames(K.sid).length === 1 && !!kRow && !!kRow.resumedBy && !!kRow.resumedBy.params && kRow.resumedBy.params.by === 'dispatch', 'K\'s job, granted by the MANAGER KEY, resumes K — and the line names the key', kRow && kRow.resumedBy);
  ok(ledgerRows() - ledger0 === 4, 'ONE ledger row per resumed delivery (R, P, A, K: four) — the resumes themselves charge nothing', { before: ledger0, after: ledgerRows() });
} catch (e) {
  counts.fail++; console.error('  ✗ threw: ' + ((e && e.stack) || e));
} finally {
  if (counts.fail) { let l = []; try { l = fs.readFileSync(path.join(root, 'hub.log'), 'utf8').split('\n').filter((x) => /\[(?:deliver|delivery-wake|spend|jobs)\]/.test(x)); } catch { } console.log(`    what the hub said of its deliveries (the last ${Math.min(30, l.length)} of ${l.length}):\n` + l.slice(-30).map((x) => '      ' + x.slice(0, 300)).join('\n')); }
  try { ws.close(); } catch { }
  cleanup();
}
console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
