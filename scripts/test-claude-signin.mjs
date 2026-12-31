#!/usr/bin/env node
// test-claude-signin — the humane Claude sign-in ORCH over a FAKE claude (lane
// door-signin-card): the hub drives the subscription-login helper in a PTY it
// owns, the PURE src/signin-model.js reads the screen, the pasted code reaches
// ONLY the PTY, and the credential is the helper's (this ORCH never finalizes —
// the client calls the existing /finalize routes).
//   ① start → the fake is spawned as the HELPER (node helperPath --config-dir
//      <account dir> --claude <claude>), cwd a 0700 scratch, env the oat-mint
//      ALLOWLIST (HOME=scratch, CLAUDE_CONFIG_DIR=account dir, no hub secret);
//   ② the URL screen → phase url → waiting-code, the broadcast carries the URL,
//      publicSignin leaks no scratch path / pty / parse;
//   ③ sendCode writes the code (+\r) to the PTY and NOWHERE else → phase connecting;
//   ④ the helper's "subscription credentials saved." → connected + the scratch wiped;
//   ⑤ an error screen → failed with the CLI line;
//   ⑥ exit 0 + the helper's success status file, no "saved" line → connected (backstop);
//   ⑦ one sign-in per account (a second start while live → 409);
//   ⑧ cancel → cancelled + the PTY killed;
//   ⑨ SPY: the pasted code never appears in ANY broadcast;
//   ⑩ the routes refuse an agent bearer by name (human-only).
// THE VERIFY ROUND (lane door-signin-fixes — each leg below was RED on 959d583e):
//   ⑪ claim 2: an ECHOING pty (a tty echoes the pasted code onto the prompt's line) and a CLI that
//      dies SILENTLY after the code → the published error (every broadcast + the GET answer) holds
//      neither the code nor the prompt — a fixed sentence; before any code, a bare prompt line is
//      never published either (the last line is cut at the prompt); oat-mint-model's redact masks
//      what stands after the prompt;
//   ⑫ claim 4: the run is HELD by the page that started it — the holder's socket closing with no
//      re-hold within orphanMs cancels it (PTY killed); a re-hold (a reconnect) keeps it; the
//      module's WS seam (socketHold / socketClosed) reaches the hub instance;
//   ⑬ debris: the REAL AccountManager — three failed attempts leave ONE never-signed-in row (the
//      card's row is reused), a success converts it (the mark cleared, never swept), a marked row
//      past the TTL with no live run is swept at the next start and at boot; a terminal-Add row,
//      a signed-in row and a row with a live run never are;
//   ⑭ REAL node-pty + the REAL helper + a fake `claude` (sh): close (the DELETE route) → helper +
//      grandchild gone ≤ 1.5 s, scratch removed; the holder's socket closing → the same; a fake
//      that READS the code on a real tty (echoed by the line discipline) and exits 1 silently →
//      the published error holds no code.
//   (lane signin-card-real-screen, 2.369.345 — the card never showed a link on a real CLI)
//   ⑮ a stub PTY that prints the REAL 2.1.308 `claude auth login --claudeai` capture (byte-exact,
//      scripts/fixtures/claude-signin/) → waiting-code with the exact URL (base: «starting» forever);
//   ⑯ the raw screen (the owner's fallback): an UNKNOWN screen → rawHint 'stalled' within N of the
//      first output, GET screen = the bytes (never broadcast), the code box takes a code, the login
//      completes; a recognised state later flips the cue off; the echoed code reads as •;
//   ⑰ REAL node-pty + the REAL helper: a fake `claude` that IS the capture (prints its bytes, reads
//      the code, writes the credential) → url → code → connected; an unknown-screen fake → the raw
//      cue within N, the code still logs in; ONE run per account (a second start JOINS); a run's TTL
//      kills its own helper tree only — another PTY on the SAME account dir (the tour's terminal)
//      and another account's run live on.
import './scratch.mjs';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIGNIN = require(path.join(ROOT, 'src/server/claude-signin.js'));
const { create, registerSigninRoutes } = SIGNIN;
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 400)); } };
// a leg that THROWS (a seam the tree does not have yet) is a failed leg, never a crashed suite
const leg = async (name, fn) => { try { await fn(); } catch (e) { fail++; console.log('  ✗ ' + name + ' — threw: ' + String((e && e.message) || e).slice(0, 200)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T_START = Date.now();

const ESC = '\x1b';
const URL = 'https://claude.ai/oauth/authorize?code=true&client_id=9d1c250a&scope=user%3Ainference&state=abcdef0123';
const S_URL = 'Browser didn’t open? Use the url below to sign in (c to copy):\r\r\n\r\r\n' + ESC + ']8;;' + URL + '\x07' + URL + ESC + ']8;;\x07' + '\r\r\n\r\r\nPaste' + ESC + '[2C' + 'code here if prompted >' + ESC + '[1C';
const S_OK = '\r\r\nVibeSpace: subscription credentials saved.\r\r\n';
const S_ERR = '\r\r\nOAuth error: that code was rejected\r\r\n';

function makeFake({ echo = false } = {}) {
  let onData = () => { }, onExit = () => { };
  const fp = { killed: false, writes: [], opts: null,
    onData: (cb) => { onData = cb; }, onExit: (cb) => { onExit = cb; },
    // echo: what is written comes back on the screen, as a real tty's line discipline (or Ink's text field) does
    write: (d) => { fp.writes.push(d); if (echo) onData(String(d).replace(/\r$/, '\r\r\n')); }, kill: () => { fp.killed = true; },
    emit: (d) => onData(d), exit: (code) => onExit({ exitCode: code }) };
  return fp;
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'signin-test-'));
const accDirs = path.join(tmpRoot, 'accts');
const accounts = { get: (id) => (id === 'acc-1' ? { id: 'acc-1', name: 'me' } : null), subDir: (id) => path.join(accDirs, String(id)) };
const SECRET_ENV = { PATH: '/usr/bin:/bin', HOME: '/root', AWS_SECRET_ACCESS_KEY: 'AKIAsecret', ANTHROPIC_API_KEY: 'sk-ant-nope', LANG: 'C.UTF-8' };

function newOrch({ echo = false, ...extra } = {}) {
  const broadcasts = [];
  let fake = null;
  const orch = create({
    accounts, claudeCmd: '/opt/claude', nodeCmd: '/opt/node', helperPath: '/opt/helper.mjs',
    broadcastAll: (m) => broadcasts.push(m), env: SECRET_ENV, tmpRoot,
    spawnPty: (file, args, opts) => { fake = makeFake({ echo }); fake.file = file; fake.args = args; fake.opts = opts; return fake; },
    now: () => Date.now(), log: () => { }, ...extra,
  });
  return { orch, broadcasts, getFake: () => fake };
}

// ①②③④⑨ the happy path
{
  const { orch, broadcasts, getFake } = newOrch();
  const r = orch.start({ accountId: 'acc-1' });
  const fake = getFake();
  ok(gateOf(r.ok) && r.signin.phase === 'starting', '① start ok, phase starting', r);
  ok(fake.file === '/opt/node' && fake.args[0] === '/opt/helper.mjs' && fake.args[1] === '--config-dir' && fake.args[2] === path.join(accDirs, 'acc-1') && fake.args[3] === '--claude' && fake.args[4] === '/opt/claude', '① spawned the helper with the account dir', { file: fake.file, args: fake.args });
  const env = fake.opts.env;
  ok(env.HOME === fake.opts.cwd && env.CLAUDE_CONFIG_DIR === path.join(accDirs, 'acc-1'), '① env: HOME=scratch, CLAUDE_CONFIG_DIR=account dir', { HOME: env.HOME, CCD: env.CLAUDE_CONFIG_DIR, cwd: fake.opts.cwd });
  ok(!('AWS_SECRET_ACCESS_KEY' in env) && !('ANTHROPIC_API_KEY' in env), '① no hub secret in the child env (allowlist)', Object.keys(env));
  ok(fake.opts.cols === 400, '① cols 400 so the URL is never wrapped');

  fake.emit(S_URL);
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'waiting-code' && last.url === URL, '② url screen → waiting-code, URL whole', last);
  ok(!('scratch' in last) && !('dir' in last) && !('pty' in last) && !('parse' in last), '② publicSignin leaks no scratch/dir/pty/parse', Object.keys(last));

  const sc = orch.sendCode('acc-1', '  mycode#state  ');
  ok(gateOf(sc.ok) && sc.signin.phase === 'connecting', '③ sendCode → connecting', sc);
  ok(fake.writes.join('') === 'mycode#state\r', '③ the code (trimmed) + \\r is the ONLY thing written to the PTY', fake.writes);

  const cwd = fake.opts.cwd;
  fake.emit(S_OK);
  const done = broadcasts[broadcasts.length - 1].signin;
  ok(done.phase === 'connected', '④ "credentials saved" → connected', done);
  ok(!fs.existsSync(cwd), '④ the scratch dir is wiped on connected', cwd);

  ok(verdictOf(broadcasts.every((b) => JSON.stringify(b).indexOf('mycode') < 0)), '⑨ SPY: the pasted code is in NO broadcast');
  ok(verdictOf(broadcasts.every((b) => JSON.stringify(b).indexOf('signin-test-') < 0 || JSON.stringify(b).indexOf(cwd) < 0)), '⑨ SPY: no scratch path in a broadcast');
}

// ⑤ an error screen
{
  const { orch, broadcasts, getFake } = newOrch();
  orch.start({ accountId: 'acc-1' });
  getFake().emit(S_URL);
  getFake().emit(S_ERR);
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'failed' && verdictOf(/OAuth error/.test(last.error || '')), '⑤ error screen → failed with the CLI line', last);
}

// ⑥ exit-0 + status file backstop (no "saved" line)
{
  const { orch, broadcasts, getFake } = newOrch();
  orch.start({ accountId: 'acc-1' });
  const fake = getFake();
  fake.emit(S_URL);
  orch.sendCode('acc-1', 'code#x');
  // the helper wrote its success status into the ACCOUNT dir, then exited 0, with no "saved" line captured
  fs.writeFileSync(path.join(accDirs, 'acc-1', '.vibespace-login-status.json'), JSON.stringify({ state: 'success', attempt: 'a1' }));
  fake.exit(0);
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'connected', '⑥ exit 0 + success status (no saved line) → connected', last);
}

// ⑥b exit non-zero → failed
{
  const { orch, broadcasts, getFake } = newOrch();
  orch.start({ accountId: 'acc-1' });
  getFake().emit(S_URL);
  getFake().exit(1);
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'failed', '⑥b exit non-zero → failed', last);
}

// ⑦ one sign-in per account
{
  const { orch, getFake } = newOrch();
  orch.start({ accountId: 'acc-1' });
  getFake().emit(S_URL);
  const first = getFake();
  const again = orch.start({ accountId: 'acc-1' });
  // lane signin-card-real-screen: ONE run per account — a second press / card / the tour's terminal road JOINS it
  ok(gateOf(again.ok) && again.joined === true && again.signin.id === orch.get('acc-1').id && getFake() === first, '⑦ a second start while live JOINS the run (same id, no second helper)', again);
}

// ⑧ cancel kills the PTY
{
  const { orch, broadcasts, getFake } = newOrch();
  orch.start({ accountId: 'acc-1' });
  const fake = getFake();
  fake.emit(S_URL);
  const c = orch.cancel('acc-1');
  ok(gateOf(c.ok) && c.signin.phase === 'cancelled' && verdictOf(fake.killed), '⑧ cancel → cancelled + PTY killed', { phase: c.signin.phase, killed: fake.killed });
  // unknown account
  ok(orch.start({ accountId: 'nope' }).status === 404, '⑧ unknown account → 404');
}

// ⑩ routes refuse an agent bearer
{
  const { orch } = newOrch();
  const routes = {};
  const app = { post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; }, delete: (p, h) => { routes['DELETE ' + p] = h; } };
  registerSigninRoutes(app, { signin: orch, isAgentBearer: () => true });
  let code = 0, body = null;
  const res = { status: (c) => { code = c; return res; }, json: (b) => { body = b; return res; } };
  routes['POST /api/accounts/:id/signin']({ params: { id: 'acc-1' }, body: {} }, res);
  ok(code === 403 && gateOf(body) && body.code === 'agent_forbidden', '⑩ an agent bearer is refused by name', { code, body });
  ok(typeof routes['POST /api/accounts/:id/signin/code'] === 'function' && typeof routes['DELETE /api/accounts/:id/signin'] === 'function' && typeof routes['GET /api/accounts/:id/signin'] === 'function', '⑩ all four routes registered');
}

// ── THE VERIFY ROUND (lane door-signin-fixes) ──
const CODE = 'zq7Lk9#stateXYZ';
const carries = (x, w) => JSON.stringify(x || null).includes(w);

// ⑪ claim 2: the pasted code never rides a failed run's text
await leg('⑪', async () => {
  const { orch, broadcasts, getFake } = newOrch({ echo: true });
  orch.start({ accountId: 'acc-1' });
  getFake().emit(S_URL);
  orch.sendCode('acc-1', CODE);
  ok(getFake().writes.join('') === CODE + '\r', '⑪ (control) the code went to the PTY, which echoed it onto the prompt line');
  getFake().exit(1); // the CLI dies SILENTLY after the code: non-zero, no worded error line
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'failed', '⑪ a silent death after the code → failed', last);
  ok(!broadcasts.some((b) => carries(b, CODE)), '⑪ CLAIM 2: the pasted code is in NO broadcast after a silent death', { error: last.error });
  ok(!carries(orch.get('acc-1'), CODE), '⑪ CLAIM 2: … nor in the GET answer', orch.get('acc-1'));
  ok(!/paste\s+(?:the\s+)?code/i.test(last.error || ''), '⑪ the published error is not the prompt line', last.error);
  ok(verdictOf(/ended before Claude confirmed it/.test(last.error || '')), '⑪ it is the fixed sentence («the sign-in ended before Claude confirmed it — try again»)', last.error);
});
await leg('⑪b', async () => {
  // before any code: the screen's last line is the bare prompt — never published as «why»
  const { orch, broadcasts, getFake } = newOrch({ echo: true });
  orch.start({ accountId: 'acc-1' });
  getFake().emit(S_URL);
  getFake().exit(1);
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'failed' && !/paste\s+(?:the\s+)?code/i.test(last.error || '') && verdictOf(/exit 1/.test(last.error || '')), '⑪b no code sent, a bare prompt last line → the exit sentence, never the prompt (the last line is cut at it)', last);
  // CONTROL: an unmatched error line before any code IS what the backstop says
  const o2 = newOrch({ echo: true });
  o2.orch.start({ accountId: 'acc-1' });
  o2.getFake().emit(S_URL);
  o2.getFake().emit('\r\r\nError: fetch failed (ECONNRESET)\r\r\n');
  o2.getFake().exit(1);
  const l2 = o2.broadcasts[o2.broadcasts.length - 1].signin;
  ok(l2.phase === 'failed' && verdictOf(/fetch failed/.test(l2.error || '')), '⑪b CONTROL: before a code, the CLI’s own last line is still the «why»', l2);
  // CONTROL: a worded error line after the code is that line (no code)
  const o3 = newOrch({ echo: true });
  o3.orch.start({ accountId: 'acc-1' });
  o3.getFake().emit(S_URL);
  o3.orch.sendCode('acc-1', CODE);
  o3.getFake().emit(S_ERR);
  const l3 = o3.broadcasts[o3.broadcasts.length - 1].signin;
  ok(l3.phase === 'failed' && gateOf(/OAuth error/.test(l3.error || '')) && !o3.broadcasts.some((b) => carries(b, CODE)), '⑪b CONTROL: a worded error after the code → that line, no code', l3);
});
await leg('⑪c', async () => {
  const OM = require(path.join(ROOT, 'src/oat-mint-model.js'));
  const line = 'Paste code here if prompted > ' + CODE;
  ok(!OM.redact(line).includes(CODE) && !OM.lastLine('Browser didn’t open?\n' + line).includes(CODE), '⑪c oat-mint-model redact / lastLine mask what stands after the code prompt (the OAT mint’s backstop too)', { redact: OM.redact(line), last: OM.lastLine(line) });
  ok(OM.redact('OAuth error: invalid_grant') === 'OAuth error: invalid_grant', '⑪c CONTROL: a line with no prompt is untouched');
});

// ⑫ claim 4 (server): the run is the starting page's
await leg('⑫', async () => {
  const sock = { name: 'page-a' }, other = { name: 'page-b' };
  const { orch, broadcasts, getFake } = newOrch({ orphanMs: 30 });
  orch.start({ accountId: 'acc-1' });
  const fake = getFake(); fake.emit(S_URL);
  const runId = orch.get('acc-1').id;
  ok(orch.hold('acc-1', 'si-not-this-run', sock) === false, '⑫ a hold naming another run is refused');
  ok(orch.hold('acc-1', runId, sock) === true, '⑫ the starting page holds its run');
  orch.releaseSocket(other);
  await sleep(80);
  ok(orch.get('acc-1').phase === 'waiting-code' && !fake.killed, '⑫ another socket closing leaves it alone');
  orch.releaseSocket(sock);
  orch.hold('acc-1', runId, other); // a reconnect re-holds within orphanMs
  await sleep(80);
  ok(orch.get('acc-1').phase === 'waiting-code' && !fake.killed, '⑫ a re-hold within orphanMs (a reconnect) keeps the run');
  orch.releaseSocket(other);
  await sleep(80);
  const last = broadcasts[broadcasts.length - 1].signin;
  ok(last.phase === 'cancelled' && verdictOf(fake.killed), '⑫ CLAIM 4: the last holder’s socket closed, nobody re-held → cancelled + the PTY killed', { phase: last.phase, killed: fake.killed });
  // the WS layer's seam reaches the HUB instance
  const h = newOrch({ orphanMs: 0, hub: true });
  h.orch.start({ accountId: 'acc-1' }); h.getFake().emit(S_URL);
  ok(SIGNIN.socketHold(sock, { accountId: 'acc-1', id: h.orch.get('acc-1').id }) === true, '⑫ socketHold (ws-handler `claude-signin-hold`) holds the hub’s run');
  SIGNIN.socketClosed(sock); await sleep(30);
  ok(h.orch.get('acc-1').phase === 'cancelled' && verdictOf(h.getFake().killed), '⑫ socketClosed (ws-handler close) ends a run nobody holds', h.orch.get('acc-1'));
  const wsSrc = fs.readFileSync(path.join(ROOT, 'src/ws-handler.js'), 'utf8');
  ok(gateOf(/case 'claude-signin-hold':[\s\S]{0,200}socketHold\(ws, data\)/.test(wsSrc)) && verdictOf(/ws\.on\('close'[\s\S]{0,400}socketClosed\(ws\)/.test(wsSrc)), '⑫ wiring: ws-handler hands the hold and the close to the ORCH');
});

// ⑬ debris: the REAL AccountManager
await leg('⑬', async () => {
  const { AccountManager } = require(path.join(ROOT, 'src/accounts.js'));
  const dd = fs.mkdtempSync(path.join(tmpRoot, 'am-'));
  const am = new AccountManager({ dataDir: dd });
  let clock = Date.now();
  let fake = null;
  const mk = () => create({ accounts: am, claudeCmd: '/opt/claude', nodeCmd: '/opt/node', helperPath: '/opt/helper.mjs', broadcastAll: () => { }, env: SECRET_ENV, tmpRoot,
    spawnPty: () => (fake = makeFake()), now: () => clock, log: () => { } });
  const orch = mk();
  const subs = () => am.list().accounts.filter((a) => a.type === 'subscription');
  const attempt = () => { const c = am.pendingSignin({ busy: (aid) => orch.isLive(aid) }); orch.start({ accountId: c.id }); fake.emit(S_URL); fake.exit(1); return c.id; };
  const ids = [attempt(), attempt(), attempt()];
  ok(subs().length === 1 && new Set(ids).size === 1, '⑬ three failed attempts → ONE never-signed-in row (the card’s row is reused)', { rows: subs().map((a) => a.id), ids });
  // a live run on the pending row: the next card gets a row of its own, never the busy one
  const busyId = am.pendingSignin({ busy: () => false }).id; orch.start({ accountId: busyId }); fake.emit(S_URL);
  const second = am.pendingSignin({ busy: (aid) => orch.isLive(aid) });
  const rowsBefore = subs().length;
  ok(second.id === busyId && second.joined === true && subs().length === rowsBefore, '⑬ (lane signin-card-real-screen — the fleet pods: a row per press) a row with a sign-in running is JOINED by the next press, never a new row', { busyId, second });
  orch.cancel(busyId);
  // a success converts it: finalize with a login clears the mark — the next attempt makes a NEW row
  fs.writeFileSync(path.join(am.subDir(busyId), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'at-x', refreshToken: 'rt', expiresAt: Date.now() + 3600e3, email: 'me@co.example' } }));
  const fin = am.finalizeSubscription(busyId);
  ok(gateOf(fin.loggedIn) && !am.pendingSignins().some((p) => p.id === busyId), '⑬ a success converts the row (finalize clears the mark — an account now)', am.pendingSignins());
  ok(am.pendingSignin({ busy: () => false }).id !== busyId, '⑬ … and the next attempt never reuses a signed-in row');
  // the sweep: past the TTL since its mark / its last run, no live run ⇒ removed at the next start; the others stay
  const termRow = am.createSubscription({ name: 'Terminal add' }).id; // the terminal Add flow's row: unmarked
  const liveRow = am.createSubscription({ signinPending: true }).id;
  clock += 11 * 60e3;
  orch.start({ accountId: liveRow }); fake.emit(S_URL); // live ⇒ kept
  const left = new Set(am.list().accounts.map((a) => a.id));
  ok(am.pendingSignins().filter((p) => p.id !== liveRow).length === 0, '⑬ the next start sweeps every marked never-signed-in row past the TTL', am.pendingSignins());
  ok(gateOf(left.has(busyId)) && gateOf(left.has(termRow)) && verdictOf(left.has(liveRow)), '⑬ … never the signed-in row, the terminal-Add row or the row with a live run', [...left]);
  orch.cancel(liveRow);
  // row B-6631: the card closed = nothing left of it; what landed meanwhile stays
  const given = am.pendingSignin({ busy: () => false }).id; orch.start({ accountId: given }); fake.emit(S_URL); const gone = orch.giveUp(given), stood = !!am.get(given);
  const landed = am.createSubscription({ signinPending: true }).id; orch.start({ accountId: landed }); fake.emit(S_URL); fs.writeFileSync(path.join(am.subDir(landed), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'at-y', refreshToken: 'rt', expiresAt: Date.now() + 3600e3 } })); orch.giveUp(landed);
  ok(gone.ok && gone.signin.phase === 'cancelled' && !stood && !am.pendingSignins().some((p) => p.id === given), '⑬ the card closed: its run ends and the line it made goes with it', { gone, stood }); ok(!!am.get(landed), '⑬ … never one whose sign-in landed meanwhile');
  { const left = am.createSubscription({ signinPending: true }).id; orch.start({ accountId: left }); fake.emit(S_URL); orch.cancel(left); ok(!!am.get(left), '⑬ RED (the run ended alone, as before): a line that nobody signed in on stays among the accounts'); am.discardPendingSignin(left); }
  // at boot: a marked row past the TTL goes when the ORCH is created
  const old = am.createSubscription({ signinPending: true }).id;
  clock += 11 * 60e3;
  mk();
  ok(!am.get(old), '⑬ at boot (the ORCH’s creation) a marked row past the TTL is swept');
  const routeSrc = fs.readFileSync(path.join(ROOT, 'src/server/account-usage-routes.js'), 'utf8');
  ok(/app\.delete\('\/api\/accounts\/:id\/signin'[^\n]*signin\.giveUp\(req\.params\.id\)/.test(fs.readFileSync(path.join(ROOT, 'src/server/claude-signin.js'), 'utf8')), '⑬ wiring: the card\'s DELETE gives up, it does not only stop the run');
  ok(verdictOf(/req\.body\.signin === true[\s\S]{0,120}yield\* accounts\.signingIn\(\{ busy: \(aid\) => claudeSignin\.isLive\(aid\) \}\)/.test(routeSrc)), '⑬ wiring: POST /api/accounts/subscription {signin:true} → accounts.signingIn (busy = a live run)');
});

// ⑭ REAL node-pty + the REAL helper + a fake `claude` (sh), observed through /proc
await leg('⑭', async () => {
  const alive = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return st.split(') ')[1][0] !== 'Z' ? 'alive' : 'zombie'; } catch { return 'gone'; } };
  const childrenOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return []; } };
  const descendants = (pid) => { const out = []; const walk = (p) => { for (const c of childrenOf(p)) { out.push(c); walk(c); } }; walk(pid); return out; };
  const dir = fs.mkdtempSync(path.join(tmpRoot, 'pty-'));
  const screen = `printf 'Browser didn\\342\\200\\231t open? Use the url below to sign in (c to copy):\\r\\n\\r\\n'
printf 'https://claude.ai/oauth/authorize?code=true&client_id=9d1c250a&state=ptystate\\r\\n\\r\\n'
printf 'Paste code here if prompted > '
`;
  const HANG = path.join(dir, 'claude-hang'); fs.writeFileSync(HANG, '#!/bin/sh\n' + screen + 'exec sleep 1000\n', { mode: 0o755 });
  const READ = path.join(dir, 'claude-read'); fs.writeFileSync(READ, '#!/bin/sh\n' + screen + 'read code\nexit 1\n', { mode: 0o755 });
  const HELPER = path.join(ROOT, 'data/bin/vibespace-claude-subscription-login.mjs');
  const accts = path.join(dir, 'accts');
  const acc = { get: (id) => ({ id }), subDir: (id) => path.join(accts, id) };
  const mk = (claudeCmd, extra = {}) => { const bc = []; const o = create({ accounts: acc, claudeCmd, nodeCmd: process.execPath, helperPath: HELPER, broadcastAll: (m) => bc.push(m), env: { PATH: process.env.PATH, HOME: os.homedir(), LANG: 'C.UTF-8' }, tmpRoot: dir, log: () => { }, ...extra }); return { o, bc }; };
  const waitPhase = async (bc, ph, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const l = bc[bc.length - 1]; if (l && l.signin && l.signin.phase === ph) return l.signin; await sleep(25); } return bc[bc.length - 1] && bc[bc.length - 1].signin; };
  const goneWithin = async (pids, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pids.every((p) => alive(p) === 'gone')) return Date.now() - t0; await sleep(25); } return -1; };
  const treeOf = (o, id) => { const m = o._runs.get(id); const pid = m && m.pty && m.pty.pid; return { pid, kids: pid ? descendants(pid) : [], scratch: m && m.scratch }; };
  // close: the card's DELETE (the route's handler) ends the helper AND the fake claude within 1.5 s
  {
    const { o, bc } = mk(HANG);
    const routes = {}; registerSigninRoutes({ post: (p, h) => { routes['POST ' + p] = h; }, get: (p, h) => { routes['GET ' + p] = h; }, delete: (p, h) => { routes['DELETE ' + p] = h; } }, { signin: o, isAgentBearer: () => false });
    let ans = null; const res = { status: () => res, json: (b) => { ans = b; return res; } };
    routes['POST /api/accounts/:id/signin']({ params: { id: 'acc-p1' } }, res);
    const s = await waitPhase(bc, 'waiting-code');
    const t = treeOf(o, 'acc-p1');
    ok(gateOf(s) && s.phase === 'waiting-code' && gateOf(t.pid) && t.kids.length >= 1 && verdictOf([t.pid, ...t.kids].every((p) => alive(p) === 'alive')), '⑭ (setup) a real pty: the helper + the fake claude are up, the screen read to waiting-code', { phase: s && s.phase, t });
    routes['DELETE /api/accounts/:id/signin']({ params: { id: 'acc-p1' } }, res);
    const ms = await goneWithin([t.pid, ...t.kids], 1500);
    ok(ms >= 0 && !fs.existsSync(t.scratch), `⑭ CLAIM 4: close (DELETE …/signin) → helper + grandchild gone in ${ms} ms (≤ 1.5 s), the scratch removed`, { ms, scratch: fs.existsSync(t.scratch), states: [t.pid, ...t.kids].map(alive) });
  }
  // the holder's socket closes and nobody re-holds → the same
  {
    const { o, bc } = mk(HANG, { orphanMs: 0 });
    o.start({ accountId: 'acc-p2' });
    await waitPhase(bc, 'waiting-code');
    const t = treeOf(o, 'acc-p2');
    const sock = { page: 'p2' };
    o.hold('acc-p2', o.get('acc-p2').id, sock);
    o.releaseSocket(sock);
    const ms = await goneWithin([t.pid, ...t.kids], 1500);
    ok(ms >= 0 && !fs.existsSync(t.scratch) && o.get('acc-p2').phase === 'cancelled', `⑭ CLAIM 4: the starting page’s socket closed → helper + grandchild gone in ${ms} ms (≤ 1.5 s), the scratch removed`, { ms, phase: o.get('acc-p2').phase, states: [t.pid, ...t.kids].map(alive) });
  }
  // a REAL tty echoes the code; the fake claude reads it and exits 1 SILENTLY → no code in what is published
  {
    const { o, bc } = mk(READ);
    o.start({ accountId: 'acc-p3' });
    await waitPhase(bc, 'waiting-code');
    o.sendCode('acc-p3', CODE);
    const s = await waitPhase(bc, 'failed');
    ok(gateOf(s) && s.phase === 'failed' && !bc.some((b) => carries(b, CODE)) && !carries(o.get('acc-p3'), CODE), '⑭ CLAIM 2 on a real tty: the code echoed by the line discipline, a silent exit 1 → failed, no broadcast / GET answer holds the code', { error: s && s.error });
  }
});

// ⑮ THE REAL SCREEN through the ORCH (a stub PTY replaying the capture byte-exact, in chunks)
const CAP = fs.readFileSync(path.join(ROOT, 'scripts/fixtures/claude-signin/cli-2.1.308-auth-login.pty'), 'utf8');
const CAP_SCREEN = CAP.slice(0, CAP.indexOf('Session terminated')); // the CLI's bytes (the rest is the capture tool's)
const CAP_URL = /\x1b\]8;;(https:[^\x07]+)\x07/.exec(CAP)[1];
await leg('⑮', async () => {
  for (const size of [1, 64, 4096]) {
    const { orch, broadcasts, getFake } = newOrch();
    orch.start({ accountId: 'acc-1' });
    for (let i = 0; i < CAP_SCREEN.length; i += size) getFake().emit(CAP_SCREEN.slice(i, i + size));
    const g = orch.get('acc-1');
    ok(g.phase === 'waiting-code' && g.url === CAP_URL && gateOf(broadcasts.some((b) => b.signin.phase === 'waiting-code' && b.signin.url === CAP_URL)) && g.rawHint === null, `⑮ the REAL 2.1.308 screen in ${size}-byte chunks → waiting-code with its exact URL, no raw cue (base: «starting», url null, for 10 minutes)`, g);
    orch.cancel('acc-1');
  }
});

// ⑯ the raw screen over a stub PTY: unknown → stalled within N, the code taken, connected; flip-back; mask
await leg('⑯', async () => {
  const N = 150;
  const { orch, broadcasts, getFake } = newOrch({ rawAfterMs: N, echo: true });
  orch.start({ accountId: 'acc-1' });
  const t0 = Date.now();
  // NEVER BEFORE N, ON THE TIMERS' OWN CLOCK (int403 — B-d24c's twelfth: the .402 release mirror's fast attempt 1 read «said after 149 ms
  // against N = 150»: the leg measured with Date.now() while the product's timer runs on the event loop's monotonic clock). A reference
  // timer for N − 1 ms is set BEFORE the CLI's first output arms the product's timer: Node's setTimeout reads a fresh loop time when it
  // is set, so the reference starts no later than the product's and falls due first (due order) — when it runs, the cue must not be
  // there yet. (The first cure set it AFTER the emit: on a loaded runner the gap between the two arms put the reference's due past the
  // product's — the 2.369.403 second mirror's fast job, «found 'stalled'».)
  let atRef = null; setTimeout(() => { atRef = orch.get('acc-1')?.rawHint ?? 'gone'; }, N - 1);
  getFake().emit('A sign-in screen this VibeSpace has never seen\r\nGo to claude dot example and type what it shows\r\nYour answer: ');
  ok(orch.get('acc-1').rawHint === 'unknown', '⑯ a complete line the reader cannot place → the cue at once (\'unknown\')', orch.get('acc-1'));
  while (Date.now() - t0 < 2000 && orch.get('acc-1').rawHint !== 'stalled') await sleep(10);
  const g = orch.get('acc-1');
  ok(g.rawHint === 'stalled' && g.phase === 'starting' && !g.url && atRef === 'unknown', `⑯ no link N (${N} ms) after the CLI's first output → 'stalled' (the raw screen), said after ${Date.now() - t0} ms — never before N (a timer for N − 1 ms set in the same turn found '${atRef}')`, g);
  const scr = orch.screen('acc-1', 0);
  ok(gateOf(scr) && gateOf(/never seen/.test(scr.data)) && scr.to === scr.data.length && !scr.reset, '⑯ GET …/signin/screen = the bytes the CLI wrote', scr && scr.data.slice(0, 60));
  const tail = orch.screen('acc-1', scr.to - 7);
  ok(tail.data === scr.data.slice(-7) && tail.from === scr.to - 7, '⑯ …from an offset: only what the page lacks');
  ok(verdictOf(broadcasts.every((b) => !JSON.stringify(b).includes('never seen'))), '⑯ the screen itself is never broadcast — only its cue');
  const sc = orch.sendCode('acc-1', CODE);
  ok(gateOf(sc.ok) && orch.get('acc-1').phase === 'connecting' && getFake().writes.join('') === CODE + '\r', '⑯ the raw screen\'s code box: a code is taken while the reader placed nothing (starting + the cue) and reaches the PTY', sc);
  const after = orch.screen('acc-1', 0);
  ok(!after.data.includes(CODE) && verdictOf(after.data.includes('•'.repeat(CODE.length))), '⑯ the tty echoes the code onto the screen — the raw screen reads it as •', after.data.slice(-60));
  getFake().emit(S_OK);
  ok(orch.get('acc-1').phase === 'connected', '⑯ the pasted code still completes the login (connected)', orch.get('acc-1'));
  // flip-back: an unknown line, then the reader recognises the screen ⇒ the cue clears
  const r2 = newOrch({ rawAfterMs: 5000 });
  r2.orch.start({ accountId: 'acc-1' });
  r2.getFake().emit('Some new notice from the CLI\r\n');
  const was = r2.orch.get('acc-1').rawHint;
  r2.getFake().emit(CAP_SCREEN);
  ok(was === 'unknown' && r2.orch.get('acc-1').rawHint === null && r2.orch.get('acc-1').phase === 'waiting-code', '⑯ the parser keeps watching: a state it recognises later flips the parsed view back (cue null)', { was, now: r2.orch.get('acc-1') });
  r2.orch.cancel('acc-1');
  // the route: human-only, no-store, the publicSignin whitelist never carries the screen
  const routes = {}; registerSigninRoutes({ post: () => { }, get: (p, h) => { routes[p] = h; }, delete: () => { } }, { signin: orch, isAgentBearer: (req) => !!req.agent });
  let code = 0, body = null, hdr = {}; const res = { status: (c) => { code = c; return res; }, json: (b) => { body = b; return res; }, set: (k, v) => { hdr[k] = v; return res; } };
  routes['/api/accounts/:id/signin/screen']({ params: { id: 'acc-1' }, query: { from: '0' } }, res);
  ok(gateOf(body) && gateOf(body.screen) && hdr['Cache-Control'] === 'no-store', '⑯ GET …/signin/screen answers the page (no-store)');
  routes['/api/accounts/:id/signin/screen']({ params: { id: 'acc-1' }, query: {}, agent: true }, res);
  ok(code === 403, '⑯ …an agent token is refused by name (the screen is the person\'s own)');
  ok(!('screen' in orch.get('acc-1')) && !JSON.stringify(orch.get('acc-1')).includes('never'), '⑯ publicSignin never carries the screen');
});

// ⑰ REAL node-pty + the REAL helper: a fake claude that IS the capture; an unknown-screen fake; one run; the TTL's scope
await leg('⑰', async () => {
  const alive = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return st.split(') ')[1][0] !== 'Z' ? 'alive' : 'zombie'; } catch { return 'gone'; } };
  const childrenOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return []; } };
  const descendants = (pid) => { const out = []; const walk = (p) => { for (const c of childrenOf(p)) { out.push(c); walk(c); } }; walk(pid); return out; };
  const comm = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return st.slice(st.indexOf('(') + 1, st.lastIndexOf(')')); } catch { return 'gone'; } };
  // B-71a1: the stand-in prints its screen with `cat`, then execs sleep — a tree read the instant the prompt shows can hold the
  // printer, which then ends BY ITSELF (Node 22 under a 4-cpu load: 3 of 20). A tree is judged once it is settled: only the stand-in left
  const settled = (pid) => until(() => { const k = descendants(pid); return k.length >= 1 && k.every((c) => comm(c) === 'sleep') && k; }, 5000).then((k) => k || descendants(pid));
  const dir = fs.mkdtempSync(path.join(tmpRoot, 'real-'));
  const capFile = path.join(dir, 'screen.bin'); fs.writeFileSync(capFile, CAP_SCREEN);
  // the fake `claude auth login --claudeai`: prints the capture (or an unknown screen), reads the code, writes the credential, exits 0
  const fakeJs = path.join(dir, 'fake-claude.js');
  fs.writeFileSync(fakeJs, `const fs = require('fs'), path = require('path');
const unknown = process.argv.includes('--unknown-screen');
process.stdout.write(unknown ? 'A sign-in screen this VibeSpace has never seen\\r\\nType what the page shows: ' : fs.readFileSync(${JSON.stringify(capFile)}, 'utf8'));
let buf = '';
process.stdin.on('data', (d) => { buf += d; if (!/[\\r\\n]/.test(buf)) return;
  const dir = process.env.CLAUDE_CONFIG_DIR; fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'at-fake', refreshToken: 'rt-fake', expiresAt: Date.now() + 3600e3, scopes: ['user:inference'], subscriptionType: 'max' } }));
  process.stdout.write('\\r\\nLogin successful.\\r\\n'); setTimeout(() => process.exit(0), 50); });
`);
  const REAL = path.join(dir, 'claude-real'); fs.writeFileSync(REAL, `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(fakeJs)} "$@"\n`, { mode: 0o755 });
  const UNK = path.join(dir, 'claude-unknown'); fs.writeFileSync(UNK, `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(fakeJs)} "$@" --unknown-screen\n`, { mode: 0o755 });
  const HANG = path.join(dir, 'claude-hang'); fs.writeFileSync(HANG, `#!/bin/sh\ncat ${JSON.stringify(capFile)}\nexec sleep 1000\n`, { mode: 0o755 });
  const HELPER = path.join(ROOT, 'data/bin/vibespace-claude-subscription-login.mjs');
  const accts = path.join(dir, 'accts');
  const acc = { get: (id) => ({ id }), subDir: (id) => path.join(accts, id) };
  const mk = (claudeCmd, extra = {}) => { const bc = []; const o = create({ accounts: acc, claudeCmd, nodeCmd: process.execPath, helperPath: HELPER, broadcastAll: (m) => bc.push(m), env: { PATH: process.env.PATH, HOME: os.homedir(), LANG: 'C.UTF-8' }, tmpRoot: dir, log: () => { }, ...extra }); return { o, bc }; };
  const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(25); } return fn(); };
  // the capture through a REAL tty: url → code → connected
  {
    const { o, bc } = mk(REAL);
    o.start({ accountId: 'acc-r1' });
    const s = await until(() => o.get('acc-r1').phase === 'waiting-code' && o.get('acc-r1'));
    ok(gateOf(s) && s.url === CAP_URL && s.rawHint === null, '⑰ a REAL tty + the REAL helper over a fake that prints the 2.1.308 capture → waiting-code, the exact URL', o.get('acc-r1'));
    o.sendCode('acc-r1', CODE);
    const c = await until(() => o.get('acc-r1').phase === 'connected' && o.get('acc-r1'));
    ok(gateOf(c) && c.phase === 'connected' && !bc.some((b) => carries(b, CODE)), '⑰ …the code typed into it → the helper saves the credential → connected (no broadcast holds the code)', o.get('acc-r1'));
  }
  // an UNKNOWN screen through a REAL tty: the cue within N, the code still logs in
  {
    const N = 400;
    const { o } = mk(UNK, { rawAfterMs: N });
    const t0 = Date.now();
    o.start({ accountId: 'acc-r2' });
    const s = await until(() => o.get('acc-r2').rawHint === 'stalled' && o.get('acc-r2'), 5000);
    ok(gateOf(s) && s.phase === 'starting' && Date.now() - t0 >= N, `⑰ an unknown screen on a real tty → the raw cue ('stalled') ${Date.now() - t0} ms after start (N = ${N} ms after the first output)`, o.get('acc-r2'));
    ok(verdictOf(/never seen/.test((o.screen('acc-r2', 0) || {}).data || '')), '⑰ …its raw screen holds what the CLI printed');
    o.sendCode('acc-r2', CODE);
    const c = await until(() => o.get('acc-r2').phase === 'connected' && o.get('acc-r2'));
    ok(gateOf(c) && c.phase === 'connected', '⑰ …and the code pasted under the raw screen completes the login', o.get('acc-r2'));
  }
  // ONE run per account + the TTL's scope (主开发's hypothesis for the naive41 dead terminal): a run's TTL kills its OWN
  // helper tree only — a second PTY on the SAME account dir (the tour's terminal road) and another account's run live on.
  // B-3dbd (lane bl-tests-e, 主开发 r5680): THE ORDER IS THE SCENE'S FACTS, NOT A RACE WITH THE TTL. The release started acc-t1's
  // 700 ms TTL first, then spawned the real twin and waited up to 5 s for its prompt: under load the TTL ended the run before the
  // twin printed — the leg read its pty after that (null: «Cannot read properties of null (reading 'pid')», 4 one-zone reds in
  // 72 h on the second machine) and, worse, a TTL that fired before the twin existed could not have killed it anyway. Now the
  // other account's run and the twin are UP and SETTLED first (their prompts printed, their trees settled), THEN acc-t1 starts with
  // its TTL; its run's pid is read at its start (start() spawns it synchronously) and its tree collected until the run fails —
  // the TTL fires while the twin and the other run are alive, by construction. The twin's print is held 1 s (PLACED: a stand-in
  // that sleeps before printing), longer than the TTL, every run: the order holds whatever the machine's load.
  const HANG_SLOW = path.join(dir, 'claude-hang-slow'); fs.writeFileSync(HANG_SLOW, `#!/bin/sh\nsleep 1\ncat ${JSON.stringify(capFile)}\nexec sleep 1000\n`, { mode: 0o755 });
  const pty = require('node-pty');
  const twinOf = (id, cmd) => { const t = pty.spawn(process.execPath, [HELPER, '--config-dir', acc.subDir(id), '--claude', cmd], { name: 'xterm-256color', cols: 120, rows: 30, cwd: dir, env: { PATH: process.env.PATH, HOME: dir, LANG: 'C.UTF-8', TERM: 'xterm-256color' } }); const w = { t, out: '' }; t.onData((d) => { w.out += d; }); return w; };
  {
    const { o } = mk(HANG, { ttlMs: 700 });
    const { o: other } = mk(HANG);
    other.start({ accountId: 'acc-t2' });
    const tw = twinOf('acc-t1', HANG_SLOW), twin = tw.t;
    const up = await until(() => other.get('acc-t2').phase === 'waiting-code' && /Paste code here/.test(tw.out), 10000);
    if (!up) ok(false, '⑰ the scene did not come up: the other account\'s run and the twin never both showed their prompt (the ceiling of 10 s)');
    const theirs = other._runs.get('acc-t2').pty.pid, theirKids = await settled(theirs);
    const twinKids = await settled(twin.pid);
    const seen = new Map([twin.pid, ...twinKids, theirs, ...theirKids].map((q) => [q, comm(q)])); // the names as settled — a red names what went
    o.start({ accountId: 'acc-t1' });
    const j = o.start({ accountId: 'acc-t1' });
    ok(gateOf(j.ok) && j.joined === true, '⑰ a second start on the live account JOINS (one helper, one PTY)');
    const mine = o._runs.get('acc-t1').pty.pid, mineSeen = new Set([mine]);   // its own tree, read from its start until it fails
    const watch = setInterval(() => { for (const k of descendants(mine)) mineSeen.add(k); }, 5);
    await until(() => o.get('acc-t1').phase === 'failed', 5000);
    clearInterval(watch);
    const mineAll = [...mineSeen];
    await until(() => mineAll.every((p) => alive(p) !== 'alive'), 3000);   // its tree's end: the fact, not a fixed 400 ms
    ok(o.get('acc-t1').phase === 'failed' && verdictOf(mineAll.every((p) => alive(p) !== 'alive')), '⑰ the TTL ends its own run: its helper + grandchild gone', mineAll.map(alive));
    ok(gateOf([twin.pid, ...twinKids].every((p) => alive(p) === 'alive')) && twinKids.length >= 1, '⑰ a TTL never kills another PTY on the SAME account dir (the same helper script, the same config dir)', [twin.pid, ...twinKids].map((p) => `${seen.get(p)}:${alive(p)}`));
    ok(gateOf([theirs, ...theirKids].every((p) => alive(p) === 'alive')) && other.get('acc-t2').phase === 'waiting-code', '⑰ …nor another account\'s run', [theirs, ...theirKids].map((p) => `${seen.get(p)}:${alive(p)}`));
    try { twin.kill('SIGKILL'); } catch { }
    other.cancel('acc-t2');
  }
  // RED CONTROL — the release's order (the TTL first, then the twin), its twin's print held the same 1 s (PLACED, never load):
  // the leg reads acc-x1's pty after the TTL ended the run — it throws, as on the loaded machine. WITNESS: the run had already
  // failed when the twin printed (else the scene did not form: a named skip)
  {
    const { o } = mk(HANG, { ttlMs: 700 });
    const { o: other } = mk(HANG);
    o.start({ accountId: 'acc-x1' });
    other.start({ accountId: 'acc-x2' });
    await until(() => o.get('acc-x1').phase === 'waiting-code' && other.get('acc-x2').phase === 'waiting-code');
    const tw = twinOf('acc-x1', HANG_SLOW);
    await until(() => /Paste code here/.test(tw.out), 5000);
    const formed = o.get('acc-x1').phase === 'failed';   // the witness: the TTL ended the run before the twin printed
    let threw = null; try { void o._runs.get('acc-x1').pty.pid; } catch (e) { threw = (e && e.message) || String(e); }
    try { tw.t.kill('SIGKILL'); } catch { }
    other.cancel('acc-x2');
    if (!formed) console.log(`  ⊘ SKIP ⑰ RED CONTROL — the scene did not form: acc-x1's run was ${o.get('acc-x1').phase} (not failed) when the held twin printed — not judged`);
    else ok(!!threw && verdictOf(/reading 'pid'/.test(threw)), `⑰ RED CONTROL (witnessed: the TTL had ended the run when the held twin printed): the release's order reads the run's pty after its TTL — it throws «${threw}»`, threw);
  }
});

// ⑱ r1213 — THE SCRATCH'S OWNER MARK (主开发's law — A SWEEP REMOVES ONLY WHAT IT CAN PROVE IS ITS OWN DEAD THING): a sign-in's
//    scratch folder's FIRST file is this hub's mark; the start sweep removes only a folder a GONE hub marked that is older than the
//    life + 5 min (the release's age bar, kept) — a gone hub's FRESH folder, a LIVE hub's marked folder and an UNMARKED one of the
//    name stay; a run's end removes its own folder, the mark last. r1275: (1) an OLDER release's unmarked folder is proven the
//    product's by its opener's EXACT bytes, and the age bar takes it as the release did — a torn mark is never judged; (3) a mark
//    written short, or a write that throws, fails the start and leaves no folder
await leg('⑱', async () => {
  const OMk = require(path.join(ROOT, 'src/owner-mark.js')), PIm = require(path.join(ROOT, 'src/proc-identity.js'));
  const Module = require('node:module'), ORCHP = path.join(ROOT, 'src/server/claude-signin.js'), SRC = fs.readFileSync(ORCHP, 'utf8');
  const OMP = path.join(ROOT, 'src/owner-mark.js'), OMSRC = fs.readFileSync(OMP, 'utf8');
  const compileAt = (file, src) => { const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); m.loaded = true; return m; };
  const copyOf = (src) => compileAt(ORCHP, src).exports;
  // a sign-in copy whose require('../owner-mark.js') meets ANOTHER owner-mark (the cache entry swapped while the copy loads)
  const withOwnerMark = (omSrc, fn) => { const real = require.cache[OMP]; require.cache[OMP] = compileAt(OMP, omSrc); try { return fn(); } finally { if (real) require.cache[OMP] = real; else delete require.cache[OMP]; } };
  // the order: the first file made in the folder is the mark
  const orderOf = (mod, root = tmpRoot) => {
    const made = [], saved = { openSync: fs.openSync, writeFileSync: fs.writeFileSync };
    const under = (q) => { try { return path.dirname(String(q)).startsWith(path.join(root, SIGNIN.SCRATCH_PREFIX)); } catch { return false; } };
    let fake = null;
    const orch = mod.create({ accounts, claudeCmd: '/opt/claude', nodeCmd: '/opt/node', helperPath: '/opt/helper.mjs', env: SECRET_ENV, tmpRoot: root, spawnPty: (file, args, opts) => { fake = makeFake(); fake.opts = opts; return fake; }, log: () => { } });
    fs.openSync = function (q, ...rest) { if (under(q)) made.push(path.basename(String(q))); return saved.openSync.call(this, q, ...rest); };
    fs.writeFileSync = function (q, ...rest) { if (under(q)) made.push(path.basename(String(q))); return saved.writeFileSync.call(this, q, ...rest); };
    let r = null; try { r = orch.start({ accountId: 'acc-1' }); } finally { Object.assign(fs, saved); }
    const scratch = fake && fake.opts && fake.opts.cwd, mark = scratch ? OMk.ownerOf(scratch) : null;
    orch.cancel('acc-1');
    return { ok: !!(r && r.ok), made, mark, gone: !!scratch && !fs.existsSync(scratch) };
  };
  const me = PIm.identityOf(process.pid), od = orderOf(SIGNIN);
  ok(gateOf(od.ok) && od.made[0] === OMk.OWNER_FILE && gateOf(od.made.includes('open-url')) && gateOf(od.mark) && od.mark.pid === process.pid && gateOf(me) && String(od.mark.starttime) === String(me.starttime) && verdictOf(od.gone),
    '⑱ r1213: the scratch folder\'s FIRST file is this hub\'s owner mark (its pid and start), then the opener; the run\'s end removes the folder, the mark with it', od);
  const MK = "    try { OM.writeMark(scratch, ownerId); } catch (e) { OM.removeMarked(scratch); throw e; }", ENV = "    const e = mintEnvOf(agentEnv(env), { home: scratch, configDir: dir, browser: opener });\n";
  const fM = SRC.split(MK).length - 1, fE = SRC.split(ENV).length - 1;
  const odR = fM === 1 && fE === 1 ? orderOf(copyOf(SRC.split(MK).join('').split(ENV).join('    OM.writeMark(scratch, ownerId);\n' + ENV))) : null;
  ok(!!odR && gateOf(odR.ok) && odR.made[0] !== OMk.OWNER_FILE && verdictOf(odR.made.includes(OMk.OWNER_FILE)), '⑱ RED — the mark written after the opener (its anchors found once; the copy\'s run still starts): the folder\'s first file is not the mark — the order leg goes red there', { fM, fE, made: odR && odR.made });
  // r1275 (3): A MARK THAT FAILS FAILS THE START — written one byte short, or a write that throws: the start throws (its route answers
  // 500, as a failed mkdtemp) and leaves NO folder behind
  const failOf = (mod, mode) => {
    const root = fs.mkdtempSync(path.join(tmpRoot, 'markfail-')), saved = { openSync: fs.openSync, writeSync: fs.writeSync };
    let markFd = null, hit = 0, threw = null, r = null;
    const orch = mod.create({ accounts, claudeCmd: '/opt/claude', nodeCmd: '/opt/node', helperPath: '/opt/helper.mjs', env: SECRET_ENV, tmpRoot: root, spawnPty: () => makeFake(), log: () => { } });
    fs.openSync = function (q, ...rest) { const fd = saved.openSync.call(this, q, ...rest); if (markFd == null && path.basename(String(q)) === OMk.OWNER_FILE && String(q).startsWith(root + path.sep)) markFd = fd; return fd; };
    fs.writeSync = function (fd, buf, ...rest) { if (markFd != null && fd === markFd) { markFd = -1; hit++; if (mode === 'throw') throw Object.assign(new Error('EIO (the leg)'), { code: 'EIO' }); const b = Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf)); return saved.writeSync.call(this, fd, b, 0, b.length - 1); } return saved.writeSync.call(this, fd, buf, ...rest); };
    try { r = orch.start({ accountId: 'acc-1' }); } catch (e) { threw = e.code || e.message; } finally { Object.assign(fs, saved); }
    const left = fs.readdirSync(root).filter((n) => n.startsWith(SIGNIN.SCRATCH_PREFIX));
    if (r && r.ok) orch.cancel('acc-1');
    return { hit, threw, started: !!(r && r.ok), left: left.length };
  };
  const fs1 = failOf(SIGNIN, 'short'), fs2 = failOf(SIGNIN, 'throw');
  ok(fs1.hit === 1 && fs1.threw === 'ESHORTMARK' && !fs1.started && fs1.left === 0 && fs2.hit === 1 && fs2.threw === 'EIO' && !fs2.started && fs2.left === 0,
    '⑱ r1275 (3): a mark written one byte short (ESHORTMARK) or a write that throws fails the start, and NO folder is left', { short: fs1, throw: fs2 });
  const UNCHK = "    if (n !== b.length) throw Object.assign(new Error(`the owner mark was written short (${n} of ${b.length} bytes)`), { code: 'ESHORTMARK' });\n";
  const fU = OMSRC.split(UNCHK).length - 1;
  const fsR = fU === 1 ? withOwnerMark(OMSRC.split(UNCHK).join(''), () => failOf(copyOf(SRC), 'short')) : null;
  ok(!!fsR && fsR.hit === 1 && verdictOf(fsR.started), '⑱ RED — the mark\'s write unchecked (an owner-mark copy under the sign-in copy; its anchor found once; the plant proves itself: the write was made short): the start GOES over a torn mark — the leg above goes red there', fsR);
  // the sweep: only a GONE hub's marked folder past the age bar, or an OLDER release's folder its opener proves the product's
  const deadId = JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', `console.log(JSON.stringify(require(${JSON.stringify(path.join(ROOT, 'src/proc-identity.js'))}).identityOf(process.pid)))`], { encoding: 'utf8' }));
  const liveKid = require('child_process').spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { stdio: 'ignore' });
  try {
    const liveId = PIm.identityOf(liveKid.pid), P = SIGNIN.SCRATCH_PREFIX, hourAgo = (Date.now() - 3600e3) / 1000;
    const plant = (pre) => {
      const sw = fs.mkdtempSync(path.join(tmpRoot, pre));
      const d = { sw };
      for (const k of ['dead', 'fresh', 'live', 'unmarked', 'legacyOld', 'legacyYoung', 'torn']) d[k] = path.join(sw, P + k.toUpperCase());
      d.other = path.join(sw, 'vs-other-OLD');
      for (const k of ['dead', 'fresh', 'live', 'unmarked', 'other']) { fs.mkdirSync(d[k]); fs.writeFileSync(path.join(d[k], 'open-url'), '#!/bin/sh\n'); }
      for (const k of ['legacyOld', 'legacyYoung', 'torn']) { fs.mkdirSync(d[k]); fs.writeFileSync(path.join(d[k], 'open-url'), SIGNIN.OPENER); fs.writeFileSync(path.join(d[k], '.claude.json'), '{"left":"by an older release"}'); }
      OMk.writeMark(d.dead, deadId); fs.mkdirSync(path.join(d.dead, '.claude')); fs.writeFileSync(path.join(d.dead, '.claude', 'left.json'), '{}');
      OMk.writeMark(d.fresh, deadId); OMk.writeMark(d.live, liveId);
      fs.writeFileSync(path.join(d.torn, OMk.OWNER_FILE), '{"pid":12');   // a TORN mark: never judged by its contents
      for (const k of ['dead', 'live', 'unmarked', 'other', 'legacyOld', 'torn']) fs.utimesSync(d[k], hourAgo, hourAgo);   // FRESH and legacyYoung stay fresh
      return d;
    };
    const left = (d) => ({ dead: fs.existsSync(d.dead), fresh: fs.existsSync(path.join(d.fresh, OMk.OWNER_FILE)), live: fs.existsSync(path.join(d.live, OMk.OWNER_FILE)), unmarked: fs.existsSync(path.join(d.unmarked, 'open-url')), other: fs.existsSync(d.other), legacyOld: fs.existsSync(d.legacyOld), legacyYoung: fs.existsSync(path.join(d.legacyYoung, 'open-url')), torn: fs.existsSync(path.join(d.torn, 'open-url')) });
    const mk = (mod, d, log = () => { }) => mod.create({ accounts, claudeCmd: '/opt/claude', nodeCmd: '/opt/node', helperPath: '/opt/helper.mjs', env: SECRET_ENV, tmpRoot: d.sw, spawnPty: () => makeFake(), log });
    const d = plant('sweep-'), logs = []; mk(SIGNIN, d, (l) => logs.push(l));
    const L = left(d);
    ok(!!liveId && !L.dead && gateOf(L.fresh) && gateOf(L.live) && gateOf(L.unmarked) && gateOf(L.other) && !L.legacyOld && gateOf(L.legacyYoung) && gateOf(L.torn) && verdictOf(logs.some((l) => /boot sweep: removed 2 /.test(l))),
      '⑱ r1213 + r1275 (1): the start sweep removes the folder a GONE hub marked and an OLDER release\'s unmarked folder its opener proves the product\'s, each older than the life + 5 min (their whole trees); a gone hub\'s FRESH folder, a LIVE hub\'s, an unmarked one of another opener, an older release\'s YOUNG one and one with a TORN mark stay; a non-sign-in dir stays', { L, logs });
    // RED (a) — the release's sweep by AGE alone (the mark test cut; its anchor found once): the hour-old UNMARKED folder is removed
    const A = "        if (!OM.sweepable(p, { name: 'open-url', bytes: OPENER })) continue;   // r1275 (1): an older release's unmarked folder, proven by its opener\n        OM.removeMarked(p, { last: 'open-url' }); n++;\n", B = "        fs.rmSync(p, { recursive: true, force: true }); n++;\n";   // stale-pins: kept (B is the release's line, this RED's replacement)
    const AGE = "        if (!st.isDirectory() || (process.getuid && st.uid !== process.getuid()) || now() - st.mtimeMs < sweepAgeMs) continue;\n", NOAGE = "        if (!st.isDirectory() || (process.getuid && st.uid !== process.getuid())) continue;\n";
    const LEG1 = "OM.sweepable(p, { name: 'open-url', bytes: OPENER })";
    const fA = SRC.split(A).length - 1, fG = SRC.split(AGE).length - 1, fL = SRC.split(LEG1).length - 1;
    const dA = plant('sweep-red-age-'); if (fA === 1) mk(copyOf(SRC.split(A).join(B)), dA);
    const LA = left(dA);
    ok(fA === 1 && !LA.unmarked, '⑱ RED (a) — the release\'s sweep by age alone (its anchor found once): the hour-old UNMARKED folder of the name is removed — the leg above goes red there', { fA, LA });
    // RED (b) — the mark test ALONE (the age bar cut): the gone hub's FRESH folder is removed
    const dB = plant('sweep-red-mark-'); if (fG === 1) mk(copyOf(SRC.split(AGE).join(NOAGE)), dB);
    const LB = left(dB);
    ok(fG === 1 && !LB.fresh && verdictOf(LB.unmarked), '⑱ RED (b) — the mark test alone without the age bar (its anchor found once): the gone hub\'s FRESH marked folder is removed (a live run in another pid space would be) — the leg above goes red there', { fG, LB });
    // RED (c) — r1213's rule (no proof by the opener): the older release's old folder is KEPT for ever — the leg above goes red there
    const dC = plant('sweep-red-legacy-'); if (fL === 1) mk(copyOf(SRC.split(LEG1).join('OM.sweepable(p, null)')), dC);
    const LC = left(dC);
    ok(fL === 1 && gateOf(LC.legacyOld) && !LC.dead, '⑱ RED (c) — without the opener\'s proof (its anchor found once; the plant proves itself: the dead-marked one went): the older release\'s hour-old folder is KEPT for ever — the leg above goes red there', { fL, LC });
    // THE TORN MARK, on the helper itself: never judged by contents — RED: an owner-mark copy without that line takes it by its opener
    const TORN = "  try { fs.lstatSync(path.join(dir, OWNER_FILE)); return false; } catch (e) { if (!e || e.code !== 'ENOENT') return false; }   // a mark that does not parse (or cannot be told absent): kept, never judged by contents\n";
    const fT = OMSRC.split(TORN).length - 1, legacy = { name: 'open-url', bytes: SIGNIN.OPENER };
    const tornCopy = fT === 1 ? compileAt(OMP, OMSRC.split(TORN).join('')).exports : null;
    const d2 = plant('sweep-torn-');
    ok(OMk.sweepable(d2.torn, legacy) === false && OMk.sweepable(d2.legacyOld, legacy) === true && !!tornCopy && tornCopy.sweepable(d2.torn, legacy) === true,
      '⑱ r1275 (1): a TORN mark is never judged by contents (sweepable false; the same folder without the mark is true) — RED: an owner-mark copy without that line takes it by its opener', { fT });
    // r1275's read: AN OLDER RELEASE'S FOLDER KEEPS ITS PROOF UNTIL LAST — a removal cut short (one entry that will not go) leaves the
    // opener in place, so the next start takes the rest; RED: the removal without `last` loses the opener first and keeps the rest for ever
    const halfOf = (mod, pre) => {
      const sw = fs.mkdtempSync(path.join(tmpRoot, pre)), h = path.join(sw, P + 'HALF1');
      fs.mkdirSync(path.join(h, '.claude'), { recursive: true }); fs.writeFileSync(path.join(h, '.claude', 'x.json'), '{}'); fs.writeFileSync(path.join(h, 'open-url'), SIGNIN.OPENER);
      fs.utimesSync(h, hourAgo, hourAgo);
      const rm0 = fs.rmSync; let refused = 0;
      fs.rmSync = function (q, ...rest) { if (String(q) === path.join(h, '.claude')) { refused++; throw Object.assign(new Error('EBUSY (the leg refuses this one removal)'), { code: 'EBUSY' }); } return rm0.call(this, q, ...rest); };
      try { mk(mod, { sw }); } finally { fs.rmSync = rm0; }
      const after1 = { opener: fs.existsSync(path.join(h, 'open-url')), rest: fs.existsSync(path.join(h, '.claude')) };
      fs.utimesSync(h, hourAgo, hourAgo);   // aged again: the second start judges by the proof alone
      mk(mod, { sw });
      return { refused, after1, gone: !fs.existsSync(h) };
    };
    const hf = halfOf(SIGNIN, 'sweep-half-');
    const LASTL = "        OM.removeMarked(p, { last: 'open-url' }); n++;\n", fH = SRC.split(LASTL).length - 1;
    const hfR = fH === 1 ? halfOf(copyOf(SRC.split(LASTL).join("        OM.removeMarked(p); n++;\n")), 'sweep-half-red-') : null;   // stale-pins: kept (the removal without `last`: this RED's replacement)
    ok(hf.refused === 1 && gateOf(hf.after1.opener) && gateOf(hf.after1.rest) && verdictOf(hf.gone), '⑱ r1275 (its read): an older release\'s folder whose removal was cut short KEEPS its opener (taken second to last), so the next start takes the rest', hf);
    ok(!!hfR && hfR.refused === 1 && !hfR.after1.opener && gateOf(hfR.after1.rest) && !hfR.gone, '⑱ RED — the removal without `last` (its anchor found once): the opener goes first, the rest is unproven and KEPT for ever — the leg above goes red there', { fH, hfR });
  } finally { try { liveKid.kill('SIGKILL'); } catch { } }
});

try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch { }
console.log(`\ntest-claude-signin: ${pass} passed, ${fail} failed (${Date.now() - T_START} ms)`);
process.exit(fail ? 1 : 0);
