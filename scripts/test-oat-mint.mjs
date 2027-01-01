#!/usr/bin/env node
// THE LONG-LIVED TOKEN MINT (lane oat-mint-flow, owner 2026-10-13): the hub
// runs `claude setup-token` in its own PTY and the token goes from the PTY
// straight into the accounts store (settingOat). §1 the PURE screen reader over the REAL CLI
// 2.1.296 captures (URL step only, scratch config — never a sign-in) and
// synthetic success / error / garbage streams; §2 the ORCH over a FAKE claude
// (scripts/fixtures/oat-mint/fake-claude) through the REAL AccountManager:
// start → url → code → saved, isolation (scratch HOME + CLAUDE_CONFIG_DIR,
// credential env dropped, dir wiped), cancel kills + wipes, TTL, one mint per
// account, the store's refusal kept; §3 the routes (agent token refused by
// name, foreign mint ids 404); §4 THE SECRET'S ONE ROAD — a spy on every
// outbound path (log, console, stdout/stderr, broadcasts, GET answers, FILE
// WRITES) finds neither the token nor the code, and four RED mutant copies of
// the ORCH (token logged / in the GET state / in a broadcast / in a tmp file)
// are caught. oat-verify-fixes: §5 F1 a token is saved only under the account
// it PROVES (sign-in identity / one /usage panel window vs the anchors / else
// the person's pick); §6 F2 the child env is an allowlist (the verify's 28
// planted names, 0 reach; the blocklist = RED control); §7 F3 the boot sweep +
// stopAll on SIGTERM.
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fakeClaudeCmd } from './fixtures/oat-mint/fake-wrap.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const M = require(path.join(REPO, 'src/oat-mint-model.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
waitEverySave(AccountManager);
const FAKE = path.join(REPO, 'scripts/fixtures/oat-mint/fake-claude');
const ORCH = path.join(REPO, 'src/server/oat-mint.js');
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 300) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(25); } return fn(); };
const feedAll = (text, size) => { let s = null; const steps = []; for (let i = 0; i < text.length; i += size) { const r = M.mintStep(s, text.slice(i, i + size)); s = r.state; steps.push(...r.steps); } return { s, steps }; };
// a per-PROCESS tail (lane oat-census-closure): the §4 spy scanned the shared os.tmpdir()'s top level, so a parallel copy of this
// suite (a mutant matrix) writing ITS token there was read as a leak in this one; the fixed part keeps every slice below (since
// B-fe02 each copy's os.tmpdir() is its own folder, and the tail still names its own run)
const TOKEN = ['sk', '-ant-oat01-'].join('') + 'Q7fakeTOKEN_' + require('node:crypto').randomBytes(8).toString('hex') + 'a1B2c3D4e5F6g7H8'.repeat(4) + '-zz';
const CODE = 'fakeAuthCode123#FAKESTATE';

console.log('§1 the PURE screen reader');
{
  const fx = (f) => fs.readFileSync(path.join(REPO, 'scripts/fixtures/oat-mint', f), 'utf8');
  const urls = [];
  for (const f of ['cli-2.1.296-url-80col.raw', 'cli-2.1.296-url-400col.raw']) {
    for (const size of [1, 7, 4096]) {
      const { steps } = feedAll(fx(f), size);
      const kinds = steps.map((x) => x.kind).join(',');
      ok(kinds === 'url,code-prompt', `${f} in ${size}-byte chunks → url then code-prompt (the measured 2.1.296 screen)`, kinds);
      urls.push(steps[0] && steps[0].url);
    }
  }
  ok(verdictOf(urls.every((u) => /^https:\/\/claude\.com\/cai\/oauth\/authorize\?code=true&client_id=[\w-]+&response_type=code&redirect_uri=https%3A%2F%2Fplatform\.claude\.com%2Foauth%2Fcode%2Fcallback&scope=user%3Ainference&code_challenge=[\w-]+&code_challenge_method=S256&state=[\w-]+$/.test(u))),
    'the 80-column capture (URL wrapped over 5 lines) and the 400-column one read the same whole URL shape', urls[0]);
  ok(urls[0] === urls[2] && urls[3] === urls[5], 'chunking never changes the URL');
  const succ = '\x1b[32m✓\x1b[1CLong-lived authentication token created successfully!\r\r\n\r\r\nYour\x1b[1COAuth\x1b[1Ctoken\x1b[1C(valid\x1b[1Cfor\x1b[1C1\x1b[1Cyear):\r\r\n\r\r\n'
    + TOKEN.match(/.{1,40}/g).join('\r\r\n') + '\r\r\n\r\r\nStore\x1b[1Cthis\x1b[1Ctoken\x1b[1Csecurely.\r\r\n';
  for (const size of [1, 13, 9999]) {
    const { steps } = feedAll(succ, size);
    const tk = steps.filter((x) => x.kind === 'token');
    ok(tk.length === 1 && tk[0].token === TOKEN, `success screen in ${size}-byte chunks → ONE token step, the wrapped token re-joined exactly`);
  }
  const partial = succ.slice(0, succ.indexOf('Store'));
  ok(!M.mintStep(null, partial).steps.some((x) => x.kind === 'token'), 'no token step before the closing line arrives (a half-printed token is never saved)');
  ok(verdictOf(M.mintStep(null, partial, { final: true }).steps.some((x) => x.kind === 'token' && x.token === TOKEN)), '… but the process end (final) reads what is there');
  ok(verdictOf(M.mintStep(null, 'blah\n' + TOKEN + '\n').steps.some((x) => x.token === TOKEN)), "another CLI's wording: a line holding the token on its own");
  const r1 = M.mintStep(null, succ);
  ok(r1.state.raw === '' && !JSON.stringify(r1.state).includes('sk-ant'), 'after the token step the parser keeps no copy of the screen');
  const err = M.mintStep(null, 'x\r\r\nOAuth\x1b[1Cerror:\x1b[1CInvalid code ' + TOKEN + ' (rejected)\r\r\n').steps;
  ok(err.length === 1 && err[0].kind === 'error' && gateOf(err[0].line.startsWith('OAuth error: Invalid code')) && !err[0].line.includes(TOKEN.slice(14)), 'an OAuth error line → error, any Anthropic key in it masked', err);
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let g = ''; for (let i = 0; i < 20000; i++) g += String.fromCharCode(Math.floor(rnd() * 0x2ff));
  ok(feedAll(g.replace(/https|sk-ant|paste|oauth|error/gi, ''), 333).steps.length === 0, 'garbage (20k random chars) → no step');
  ok(M.mintStep(null, 'https://claude.example/a?b=c').steps.length === 0, 'a URL with no line after it is not yet a URL (never half a link)');
  ok(M.lastLine('real failure here\n✻\n *\n·\n') === 'real failure here' && M.lastLine('x ' + TOKEN) === ['x sk', '-ant-…'].join(''), 'lastLine skips spinner frames and masks a token');
  const pub = M.publicMint({ id: 'om-1', accountId: 'sub-1', phase: 'url', url: 'https://x', token: TOKEN, _p: {}, code: CODE, error: 'bad ' + TOKEN });
  ok(!JSON.stringify(pub).includes(['sk', '-ant-oat01'].join('')) && !JSON.stringify(pub).includes(CODE) && Object.keys(pub).join() === 'id,accountId,phase,rev,url,localUrl,error,startedAt,endedAt,mintedAt,reason,signedInAs,other,choices,rawHint', 'publicMint is a whitelist (token / code / handles dropped, error masked)', pub);
  // lane heavy3-flake-races: THE verdict before a repaint — an older publication of the SAME run is stale (a late HTTP
  // answer after the WS push of a later phase); another run keeps the older-run rule; equal revisions show
  {
    const V = M.mintShowVerdict, a = { id: 'om-a', phase: 'saved', rev: 4, startedAt: 10 };
    const rows = [[V(null, a), 'show'], [V(a, null), 'show'], [V(a, { ...a, phase: 'minting', rev: 3 }), 'stale'], [V(a, { ...a }), 'show'], [V({ ...a, phase: 'minting', rev: 3 }, a), 'show'],
      [V({ id: 'om-b', phase: 'waiting-code', rev: 2, startedAt: 20 }, a), 'older-run'], [V({ id: 'om-b', phase: 'saved', rev: 9, startedAt: 20 }, a), 'show'], [V(a, { id: 'om-c', phase: 'starting', rev: 1, startedAt: 30 }), 'show']];
    ok(verdictOf(rows.every(([got, want]) => got === want)), 'mintShowVerdict: the same run\'s older revision ⇒ stale (never repaints), equal / newer ⇒ show, another run\'s echo before the live one ⇒ older-run', rows);
  }
  ok(gateOf(M.codeVerdict(' a#b ').ok) && M.codeVerdict(' a#b ').code === 'a#b' && !M.codeVerdict('').ok && !M.codeVerdict('a\nb').ok && !M.codeVerdict('x'.repeat(2001)).ok, 'codeVerdict: one printable line ≤ 2000');
  ok(!/require\(|^import /m.test(fs.readFileSync(path.join(REPO, 'src/oat-mint-model.js'), 'utf8')), 'the model imports nothing (PURE)');
  // lane signin-card-real-screen: THE ONE READER serves both roads — the REAL `claude auth login --claudeai` screen
  // (2.1.308, byte-exact: the prompt on the VERY NEXT line, no blank line) reads here exactly as on the sign-in card
  const auth = fs.readFileSync(path.join(REPO, 'scripts/fixtures/claude-signin/cli-2.1.308-auth-login.pty'), 'utf8');
  const authUrl = /\x1b\]8;;(https:[^\x07]+)\x07/.exec(auth)[1];
  for (const size of [1, 7, 4096]) {
    const { steps } = feedAll(auth, size);
    ok(steps.map((x) => x.kind).join(',') === 'url,code-prompt' && steps[0].url === authUrl, `the REAL 2.1.308 auth-login capture in ${size}-byte chunks → url then code-prompt (the base blank-line rule read code-prompt only)`, steps.map((x) => x.kind));
  }
  const atPrompt = auth.slice(0, auth.indexOf('Session terminated'));
  const unk = (t, size) => { let s = null, any = false; for (let i = 0; i < t.length; i += size) { const r = M.mintStep(s, t.slice(i, i + size)); s = r.state; any = any || r.unknown; } return any; };
  ok(gateOf(['cli-2.1.296-url-80col.raw', 'cli-2.1.296-url-400col.raw'].every((f) => [1, 3, 7, 64, 4096].every((n) => !unk(fx(f), n)))) && verdictOf([1, 7, 4096].every((n) => !unk(atPrompt, n))),
    'the raw-screen flip never fires on a REAL screen (2.1.296 setup-token at 80 / 400 columns, 2.1.308 auth-login), in any chunking — every line is a known row');
  ok(M.mintStep(null, 'Opening browser to sign in…\r\nSomething new arriv').unknown === false && M.mintStep(null, 'Opening browser to sign in…\r\nA screen never seen\r\n').unknown === true && M.mintStep(null, 'A screen never seen\r\n' + fx('cli-2.1.296-url-400col.raw')).unknown === false,
    'screenUnknown: a complete line it cannot place, standing LAST, flips; a line still arriving is no verdict; a recognised screen after it flips back');
  ok(verdictOf([1, 13, 61, 9999].every((n) => !unk(fx('cli-2.1.296-url-400col.raw') + 'Paste code here if prompted > code#s\r\r\n' + succ, n))),
    'the token\'s success screen never flips to the raw screen — its wrapped pieces read as unknown lines until «Store this token» lands (test-oat-mint-ui: the dialog flashed its raw view mid-mint)');
  const echo = 'Paste code here if prompted >\r\r\nlatecode#S0\r\r\n';
  ok(M.mintStep(null, echo).unknown === true && M.mintStep(null, echo, { typed: 'latecode#S0' }).unknown === false,
    'the tty\'s echo of the pasted code on its own line (the prompt ended its line) is a line the reader knows — given the code typed (test-oat-mint-ui: the raw view flashed while minting)');
  // the raw screen: bytes as written, offsets, the 64 KB ring, and the freeze BEFORE a stop line lands
  let scr = M.initialRawScreen();
  scr = M.rawAppend(scr, 'abc'); scr = M.rawAppend(scr, 'def');
  const all = M.rawSince(scr, 0), tail = M.rawSince(scr, 4), bad = M.rawSince(scr, 99);
  ok(all.data === 'abcdef' && all.to === 6 && !all.reset && tail.data === 'ef' && tail.from === 4 && gateOf(bad.reset) && bad.data === 'abcdef', 'rawSince: what a reader at `from` lacks; a stale offset resets to the whole ring', { all, tail, bad });
  let big = M.initialRawScreen(); for (let i = 0; i < 70; i++) big = M.rawAppend(big, 'x'.repeat(1024));
  ok(big.data.length === M.RAW_MAX && big.start === 70 * 1024 - M.RAW_MAX && verdictOf(M.rawSince(big, 0).reset), 'the ring keeps the last 64 KB (an older offset reads from its start)');
  const STOP = /token created successfully|your\s+oauth\s+token|sk-ant-/i;
  let fr = M.rawAppend(M.initialRawScreen(), 'Paste code here > ', { stopRe: STOP });
  fr = M.rawAppend(fr, succ.slice(0, 30), { stopRe: STOP }); fr = M.rawAppend(fr, succ.slice(30), { stopRe: STOP }); fr = M.rawAppend(fr, 'more', { stopRe: STOP });
  ok(gateOf(fr.frozen) && !fr.data.includes(TOKEN.slice(13, 40)) && !/sk-ant/.test(fr.data) && verdictOf(fr.data.startsWith('Paste code here')), 'a stop line FREEZES the raw screen before its chunk lands — the token\'s success screen never enters it, whatever the chunking', fr.data);
}

// ── the spy: every outbound path of one ORCH instance ────────────────────
function spyOn(createFn, extra = {}) {
  const out = { logs: [], casts: [], answers: [] };
  const mint = createFn({ log: (...a) => out.logs.push(a.join(' ')), broadcastAll: (m) => out.casts.push(JSON.stringify(m)), ...extra });
  return { mint, out };
}
function captureStd() {
  const got = []; const keep = {};
  for (const k of ['log', 'error', 'warn', 'info']) { keep[k] = console[k]; console[k] = (...a) => { got.push(a.join(' ')); }; }
  const w1 = process.stdout.write.bind(process.stdout), w2 = process.stderr.write.bind(process.stderr);
  process.stdout.write = (c, ...r) => { got.push(String(c)); return true; }; process.stderr.write = (c, ...r) => { got.push(String(c)); return true; };
  return () => { for (const k of Object.keys(keep)) console[k] = keep[k]; process.stdout.write = w1; process.stderr.write = w2; return got; };
}
// F4: FILE WRITES — every fs write door the ORCH could take, plus a post-run
// scan of this run's dirs (os.tmpdir() among them since B-fe02) for the token's bytes
function spyFiles() {
  const t0 = Date.now(); const got = []; const keep = {};
  const has = (d) => { try { const b = Buffer.isBuffer(d) ? d.toString('latin1') : (ArrayBuffer.isView(d) ? Buffer.from(d.buffer, d.byteOffset, d.byteLength).toString('latin1') : String(d)); return b.includes(TOKEN) || b.includes(TOKEN.slice(13, 40)); } catch { return false; } };
  const doors = ['writeFileSync', 'appendFileSync', 'writeSync', 'writeFile', 'appendFile', 'write'];
  for (const k of doors) { keep[k] = fs[k]; fs[k] = function (a, b, ...r) { if (has(b)) got.push(k + ':' + String(a)); return keep[k].call(this, a, b, ...r); }; }
  for (const k of ['writeFile', 'appendFile']) { keep['p' + k] = fs.promises[k]; fs.promises[k] = function (a, b, ...r) { if (has(b)) got.push('promises.' + k + ':' + String(a)); return keep['p' + k].call(this, a, b, ...r); }; }
  const ws0 = fs.createWriteStream; fs.createWriteStream = function (...a) { const ws = ws0.apply(this, a); const w = ws.write.bind(ws); ws.write = (c, ...r) => { if (has(c)) got.push('stream:' + String(a[0])); return w(c, ...r); }; return ws; };
  return () => {
    for (const k of doors) fs[k] = keep[k];
    for (const k of ['writeFile', 'appendFile']) fs.promises[k] = keep['p' + k];
    fs.createWriteStream = ws0;
    const scan = (d, deep) => { let n = []; try { n = fs.readdirSync(d); } catch { } for (const f of n) { const p = path.join(d, f); let st; try { st = fs.lstatSync(p); } catch { continue; } if (st.isDirectory() && deep) scan(p, deep); else if (st.isFile() && st.mtimeMs >= t0 - 1000 && st.size < 4e6) { try { if (has(fs.readFileSync(p))) got.push('on-disk:' + p); } catch { } } } };
    scan(tmpBase, true);   // os.tmpdir() IS tmpBase/tmp (B-fe02): the suite's own folder, whole — never the shared root
    return got;
  };
}
const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oatmint-'));
// B-fe02: THIS SUITE'S OWN FOLDER IS ITS os.tmpdir(). The spy used to list the SHARED temp root's top level after every mint —
// tens of thousands of entries on a lanes box, the cost §8 paid at each step. Now a path the ORCH (or a planted leak) writes under
// os.tmpdir() lands inside tmpBase, which the spy scans whole; the shared root is never read (a check below says so by fact).
// The mint's default tmpRoot and its boot sweep follow os.tmpdir() too, so no create here can sweep the shared root either.
const SHARED_TMP = os.tmpdir(), OWN_TMP = path.join(tmpBase, 'tmp');
fs.mkdirSync(OWN_TMP, { recursive: true }); process.env.TMPDIR = OWN_TMP;
const am = new AccountManager({ dataDir: path.join(tmpBase, 'data') });
const sub = am.createSubscription({ name: 'Work Max' }).id;
const sub2 = am.createSubscription({ name: 'Second' }).id;
am.setEmail(sub, 'work@example.com'); am.setEmail(sub2, 'second@example.com');
// the oauthAccount the fake CLI writes into the scratch config at sign-in (CLI 2.1.296 itself writes none: ident null)
const IDENT = { work: JSON.stringify({ emailAddress: 'work@example.com', organizationUuid: 'org-work-uuid' }), second: JSON.stringify({ emailAddress: 'second@example.com', organizationUuid: 'org-second-uuid' }), fresh: JSON.stringify({ emailAddress: 'fresh@example.com' }) };
// THE 28 hub names oat-verify planted (lens 3) — none may reach the mint child (F2)
const PLANTED = { ANTHROPIC_API_KEY: ['sk', '-ant-api03-hubkey'].join(''), ANTHROPIC_AUTH_TOKEN: 'x', CLAUDE_CODE_OAUTH_TOKEN: ['sk', '-ant-oat01-hubown'].join(''), ANTHROPIC_BASE_URL: 'http://evil.example', CLAUDE_CONFIG_DIR: '/nonexistent/.claude',
  OPENAI_API_KEY: 'sk-openai', GH_TOKEN: ['gh', 'p_x'].join(''), GITHUB_TOKEN: ['gh', 'p_y'].join(''), AWS_SECRET_ACCESS_KEY: 'aws', FISH_API_KEY: 'fish', GOOGLE_API_KEY: 'g', SLACK_BOT_TOKEN: ['xo', 'xb'].join(''), LARK_APP_SECRET: 'lark',
  VIBESPACE_SESSION_TOKEN: 'vsst_hub', VIBESPACE_JOB_TOKEN: 'jbt_hub', VIBESPACE_TOKEN: 'vt', VIBESPACE_AUTH_TOKEN: 'va', SSH_AUTH_SOCK: '/tmp/ssh-agent.sock', GPG_AGENT_INFO: 'g', CLAUDE_CODE_USE_BEDROCK: '1', ANTHROPIC_VERTEX_PROJECT_ID: 'p', AWS_BEARER_TOKEN_BEDROCK: 'b',
  LD_PRELOAD: '', CLAUDECODE: '1', CLAUDE_CODE_ENTRYPOINT: 'cli', DISPLAY: ':99', XAUTHORITY: '/tmp/xauth-planted', NODE_OPTIONS: '--no-warnings' };
const UR = require(path.join(REPO, 'src/usage-routes.js'));
const readingLag = require(path.join(REPO, 'src/reading-lag.js'));
const PANEL_A = 'Current session: 12% used · resets Oct 14, 3am (UTC)\nCurrent week (all models): 40% used · resets Oct 17, 9am (UTC)\n';
const PANEL_B = 'Current session: 70% used · resets Oct 14, 5am (UTC)\nCurrent week (all models): 22% used · resets Oct 19, 2pm (UTC)\n';
const winOf = (t) => readingLag.windowOf(UR.parseCliUsageText(t));
const rec = path.join(tmpBase, 'fake-record.jsonl');
const readRec = () => (fs.existsSync(rec) ? fs.readFileSync(rec, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const scratchRoot = path.join(tmpBase, 'scratch'); fs.mkdirSync(scratchRoot);
const baseEnv = () => ({ ...process.env, ...PLANTED, VIBESPACE_SECRET_THING: 'x' });
const loadOrch = (src) => {
  if (!src) { delete require.cache[ORCH]; return require(ORCH); }
  const Module = require('node:module');
  const m = new Module(ORCH, null); m.filename = ORCH; m.paths = Module._nodeModulePaths(path.dirname(ORCH)); m._compile(src, ORCH); return m.exports;
};
// the fake's knobs ride in a wrapper (the child env is an allowlist); `probe` = the production probePanel over the same fake
// B-5279: the one panel door asks the usage-refresh row (the production wiring hands serverSetting); `readsOff` stands it at Off
const mk = (O, mode, { ident = IDENT.work, panel = null, probe = false, gate = null, readsOff = false, ...over } = {}) => (spy) => {
  const cmd = fakeClaudeCmd(tmpBase, { MODE: mode, TOKEN, RECORD: rec, IDENTITY: ident, PANEL: panel, GATE: gate });
  const setting = (k) => (readsOff && k === 'accounts.onDemandQuotaRefresh' ? 'off' : undefined);
  return O.create({ accounts: am, claudeCmd: cmd, env: baseEnv(), tmpRoot: scratchRoot, ...(probe ? { probePanel: O.panelProbeVia((o, done) => UR.spawnPanelProbe(cmd, { ...o, setting }, done), UR.parseCliUsageText) } : {}), ...spy, ...over });
};

/** One full mint through an ORCH copy; returns what leaked where. */
let gateN = 0;
async function saveFlow(O, accountId) {
  const restore = captureStd();
  const unspy = spyFiles();
  let res = null;
  try {
    // THE ECHO IS READ BEFORE THE TOKEN'S SCREEN CAN LAND (int403 — B2's third hosted run, fast attempt 1, on master's bytes: the RED
    // control «the raw screen answered unmasked» read an EMPTY spy list. With the main thread held after the CR is handed over, the
    // code's echo and the token's screen arrive in ONE chunk; the raw screen freezes before that chunk, so the echo is dropped whole and
    // an unmasked screen had nothing to leak — B-d24c; a 300 ms hold placed there was red three of three). The fake CLI now holds its
    // token screen behind a gate; the flow reads the raw screen once the echo is in it (a GET answer like any other), then opens the gate.
    const gate = path.join(tmpBase, `gate-${process.pid}-${++gateN}`);
    const { mint, out } = spyOn(mk(O, 'code', { gate }));
    const st = mint.start({ accountId });
    out.answers.push(JSON.stringify(st));
    const id = st.mint.id;
    await until(() => mint.get(id)?.phase === 'waiting-code');
    out.answers.push(JSON.stringify(mint.get(id)));
    if (mint.screen) out.screenBefore = mint.screen(id, 0); // lane signin-card-real-screen: the raw screen is a GET answer too
    out.answers.push(JSON.stringify(mint.sendCode(id, CODE)));
    if (mint.screen) {
      const echoed = () => { const d = mint.screen(id, 0)?.data || ''; return d.includes(CODE) || d.includes('•'.repeat(CODE.length)); };
      await until(echoed);
      out.echoSeen = echoed();
      out.answers.push(JSON.stringify(mint.screen(id, 0)));
    }
    fs.writeFileSync(gate, '');
    await until(() => ['saved', 'failed'].includes(mint.get(id)?.phase));
    out.answers.push(JSON.stringify(mint.get(id)), JSON.stringify(mint.forAccount(accountId)));
    if (mint.screen) out.answers.push(JSON.stringify(mint.screen(id, 0)), JSON.stringify(mint.screen(id, 7)));
    res = { mint, out, id };
  } finally { res && (res.std = restore()); if (!res) restore(); const files = unspy(); if (res) res.files = files; }
  const leaks = [];
  if (res.files.length) leaks.push('file:token');
  for (const [where, list] of [['log', res.out.logs], ['broadcast', res.out.casts], ['GET/answer', res.out.answers], ['console/stdout', res.std]]) {
    for (const s of list) { if (s.includes(TOKEN) || s.includes(TOKEN.slice(13, 40))) leaks.push(where + ':token'); if (s.includes(CODE)) leaks.push(where + ':code'); }
  }
  return { ...res, leaks: [...new Set(leaks)] };
}

console.log('§2 the ORCH over the fake claude, through the REAL AccountManager');
{
  const O = loadOrch();
  const r = await saveFlow(O, sub);
  const m = r.mint.get(r.id);
  ok(m.phase === 'saved' && m.mintedAt > 0, 'start → url → waiting-code → code → saved', m);
  ok(am.getOat(sub) === TOKEN, 'the token landed in the REAL store (accounts.settingOat — the POST /oat save path, its checks run)');
  const phases = r.out.casts.map((c) => JSON.parse(c).mint.phase);
  ok(gateOf(['starting', 'waiting-code', 'minting', 'saved'].every((p) => phases.includes(p))) && verdictOf(r.out.casts.every((c) => JSON.parse(c).type === 'oat-mint')), 'every phase is broadcast as a WS `oat-mint` message', phases);
  const cast = JSON.parse(r.out.casts.find((c) => JSON.parse(c).mint.phase === 'waiting-code')).mint;
  const revs = r.out.casts.map((c) => JSON.parse(c).mint.rev);
  ok(revs.length >= 4 && gateOf(revs.every((v, i) => v === i + 1)) && r.mint.get(r.id).rev === revs[revs.length - 1], 'every publication is a new revision (1, 2, …) and the GET answer carries the last — a page drops an older snapshot (lane heavy3-flake-races)', revs);
  ok(gateOf(/^https:\/\/claude\.example\/cai\/oauth\/authorize\?/.test(cast.url)) && verdictOf(/redirect_uri=http%3A%2F%2Flocalhost/.test(cast.localUrl || '')), 'the screen URL (code page) AND the $BROWSER URL (localhost callback, the zero-copy door) are both carried', cast);
  ok(r.leaks.length === 0, 'THE SPY: neither the token nor the sign-in code on any outbound path (log, console, stdout/stderr, broadcasts, GET answers, file writes)', r.leaks);
  ok(r.out.echoSeen === true, 'the flow read the raw screen with the code\'s echo in it (as •) BEFORE the token\'s screen could land — the fake CLI\'s gate, so §4\'s unmasked mutant always has an echo to leak (int403)');
  const facts = readRec();
  const f = facts.find((x) => x.code === CODE);
  ok(gateOf(f) && gateOf(f.home.startsWith(scratchRoot)) && gateOf(f.config.startsWith(f.home)) && f.home !== os.homedir(), 'the CLI ran with a scratch HOME + CLAUDE_CONFIG_DIR (never the hub\'s ~/.claude)', f);
  ok(gateOf(f) && !f.apiKey && !f.oauthEnv && f.vibespaceVars.length === 0 && verdictOf(f.browser), 'spawn hygiene: agentEnv() + every credential name dropped; $BROWSER is ours', f);
  ok(gateOf(f) && f.code === CODE, 'the pasted code reached the CLI as one line');
  ok(fs.readdirSync(scratchRoot).length === 0, 'the scratch dir is gone after the mint');
  const again = r.mint.start({ accountId: sub });
  ok(verdictOf(again.ok), 'a finished mint never blocks the next one');
  const twice = r.mint.start({ accountId: sub });
  ok(!twice.ok && twice.status === 409 && twice.code === 'mint_running', 'ONE mint per account at a time (409 mint_running)', twice);
  const other = r.mint.start({ accountId: sub2 });
  ok(verdictOf(other.ok), '… another account may mint beside it');
  await until(() => r.mint.get(other.mint.id)?.phase === 'waiting-code');
  const pid = readRec().filter((x) => !x.code).pop().pid;
  r.mint.cancel(again.mint.id); r.mint.cancel(other.mint.id);
  await sleep(150);
  let alive = true; try { process.kill(pid, 0); } catch { alive = false; }
  ok(r.mint.get(other.mint.id).phase === 'cancelled' && !alive, 'cancel → phase cancelled and the CLI process is gone', { phase: r.mint.get(other.mint.id).phase, alive });
  ok(fs.readdirSync(scratchRoot).length === 0, 'cancel wipes the scratch config dir');
  ok(r.mint.sendCode(other.mint.id, 'x').code === 'not_waiting' && r.mint.cancel('om-nope').status === 404, 'a code to a finished mint / an unknown id is refused');
  ok(r.mint.start({ accountId: 'sub-nope' }).status === 404, 'an unknown account is refused before anything runs');
}
{
  const O = loadOrch();
  const { mint, out } = spyOn(mk(O, 'hang', { ttlMs: 400 }));
  const st = mint.start({ accountId: sub2 });
  await until(() => mint.get(st.mint.id)?.phase === 'url');
  await until(() => mint.get(st.mint.id)?.phase === 'failed', 3000);
  ok(mint.get(st.mint.id).phase === 'failed' && verdictOf(/10 minutes/.test(mint.get(st.mint.id).error)), 'TTL: an unfinished sign-in fails by itself (10 min in the product, 400 ms here)', mint.get(st.mint.id));
  ok(fs.readdirSync(scratchRoot).length === 0, '… its process killed and its dir wiped');
  const e1 = spyOn(mk(O, 'error')).mint; const s1 = e1.start({ accountId: sub2 });
  await until(() => e1.get(s1.mint.id)?.phase === 'waiting-code'); e1.sendCode(s1.mint.id, 'bad#code');
  await until(() => e1.get(s1.mint.id)?.phase === 'failed');
  ok(verdictOf(/^OAuth error: Invalid code/.test(e1.get(s1.mint.id).error || '')), 'a refused code → failed with the CLI\'s words', e1.get(s1.mint.id));
  const e2 = spyOn(mk(O, 'exit')).mint; const s2 = e2.start({ accountId: sub2 });
  await until(() => e2.get(s2.mint.id)?.phase === 'failed');
  ok(verdictOf(/sign-in server went away/.test(e2.get(s2.mint.id).error || '')), 'the CLI dying without a token → failed with its last line', e2.get(s2.mint.id));
  const key = am.add({ name: 'An API key', key: ['sk', '-ant-api03-'].join('') + 'k'.repeat(40) });
  am.setEmail(key.id || key, 'work@example.com'); // its identity PROVEN (F1), so the store's own check is what answers
  const e3 = spyOn(mk(O, 'code')).mint; const s3 = e3.start({ accountId: key.id || key });
  if (s3.ok) { await until(() => e3.get(s3.mint.id)?.phase === 'waiting-code'); e3.sendCode(s3.mint.id, CODE); await until(() => ['saved', 'failed'].includes(e3.get(s3.mint.id)?.phase)); }
  const k3 = s3.ok ? e3.get(s3.mint.id) : s3;
  ok(k3.phase === 'failed' && gateOf(/subscription accounts only/.test(k3.error)) && !am.getOat(key.id || key), 'the store\'s own refusal is kept (an API-key account never gets an oat) — said in its words', k3);
  const e4 = spyOn(mk(O, 'code', { claudeCmd: path.join(tmpBase, 'no-such-claude') })).mint; const s4 = e4.start({ accountId: sub2 });
  await until(() => e4.get(s4.mint.id)?.phase === 'failed');
  ok(e4.get(s4.mint.id).phase === 'failed', 'a missing claude binary → failed, said', e4.get(s4.mint.id));
  await sleep(100);
  ok(fs.readdirSync(scratchRoot).length === 0, 'every ending wiped its scratch dir');
}

console.log('§2b the raw screen — the owner\'s fallback (lane signin-card-real-screen)');
{
  // a screen the reader cannot place (no link it reads, no known prompt): the raw screen within N, the code still mints
  const O = loadOrch();
  am.clearOat(sub);
  const { mint, out } = spyOn(mk(O, 'unknown', { rawAfterMs: 300 }));
  const st = mint.start({ accountId: sub });
  const id = st.mint.id;
  const t0 = Date.now();
  await until(() => mint.get(id)?.rawHint === 'stalled', 4000);
  const g = mint.get(id), took = Date.now() - t0;
  ok(g.phase === 'starting' && g.rawHint === 'stalled' && !g.url && took >= 300, `no link read 300 ms (N) after the CLI's first output → rawHint 'stalled' (said after ${took} ms — never before N)`, g);
  const scr = mint.screen(id, 0);
  ok(gateOf(scr) && scr.id === id && gateOf(/never\x1b\[1Cseen/.test(scr.data)) && gateOf(/Your\x1b\[1Canswer:/.test(scr.data)) && !scr.reset, 'GET …/screen answers the bytes the CLI wrote (the person reads them)', scr && scr.data.slice(0, 80));
  ok(gateOf(out.casts.every((c) => !c.includes('never') && !c.includes('answer:'))) && verdictOf(out.logs.every((l) => !l.includes('never'))), 'the raw screen is never broadcast or logged — only its cue (rawHint) rides the snapshot');
  const sc = mint.sendCode(id, CODE);
  ok(gateOf(sc.ok) && mint.get(id).phase === 'minting', 'the code box on the raw screen: a code is taken while the reader placed nothing (starting + the cue)', sc);
  await until(() => ['saved', 'failed', 'confirm'].includes(mint.get(id)?.phase), 8000);
  ok(verdictOf(['saved', 'confirm'].includes(mint.get(id).phase)), 'the pasted code still completes the mint (the token reached the save path)', mint.get(id));
  const after = mint.screen(id, 0);
  ok(!after.data.includes(TOKEN.slice(13, 40)) && !after.data.includes(CODE), 'the raw screen after: the token\'s screen never entered it, the echoed code reads as •', after.data.slice(-120));
  if (mint.get(id).phase === 'confirm') mint.confirm(id, { save: false });
  am.clearOat(sub);
  // the reader recognises a state later ⇒ the cue clears (the parsed view comes back); a real screen never raises it
  const r2 = spyOn(mk(O, 'code', { rawAfterMs: 300 }));
  const s2 = r2.mint.start({ accountId: sub2 });
  await until(() => r2.mint.get(s2.mint.id)?.phase === 'waiting-code');
  await sleep(450);
  ok(r2.mint.get(s2.mint.id).rawHint === null && verdictOf(r2.out.casts.every((c) => JSON.parse(c).mint.rawHint === null)), 'a screen the reader knows never raises the cue (the 2.1.296-shaped fake, past N)', r2.out.casts.map((c) => JSON.parse(c).mint.rawHint));
  r2.mint.cancel(s2.mint.id);
}

console.log('§3 the routes');
{
  const express = require(path.join(REPO, 'node_modules/express'));
  const O = loadOrch();
  const app = express(); app.use(express.json());
  const mint = O.create({ accounts: am, claudeCmd: fakeClaudeCmd(tmpBase, { MODE: 'code', TOKEN, RECORD: rec, IDENTITY: IDENT.second }), env: baseEnv(), tmpRoot: scratchRoot, log: () => { } });
  const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String(req.headers.authorization || ''));
  O.registerMintRoutes(app, { mint, isAgentBearer });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const call = async (method, p, body, auth) => { const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', 'sec-fetch-site': 'same-origin', ...(auth ? { Authorization: auth } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => null) }; };
  const A = `/api/accounts/${sub2}/oat/mint`;
  const agent = await Promise.all([['POST', A], ['GET', A], ['GET', A + '/om-x'], ['POST', A + '/om-x/code', { code: 'a' }], ['DELETE', A + '/om-x'], ['POST', A + '/om-x/confirm', { save: true }]].map(([m, p, b]) => call(m, p, b, 'Bearer vsst_abc')));
  ok(verdictOf(agent.every((r) => r.status === 403 && r.j.code === 'agent_forbidden')), 'all six mint routes (+ confirm) refuse an agent session token by name', agent.map((r) => r.status));
  ok((await call('POST', A, null, 'Bearer jbt_x')).status === 403, '… and a job token');
  const s = await call('POST', A);
  ok(s.status === 200 && s.j.mint.phase === 'starting', 'POST …/oat/mint → {mint: starting}', s.j);
  const id = s.j.mint.id;
  await until(() => mint.get(id)?.phase === 'waiting-code');
  const g = await call('GET', A + '/' + id); const ga = await call('GET', A);
  ok(g.j.mint.phase === 'waiting-code' && ga.j.mint.id === id, 'GET by id and GET the account\'s live mint (a reopened dialog finds it)');
  ok((await call('GET', `/api/accounts/${sub}/oat/mint/${id}`)).status === 404, 'a mint id under ANOTHER account is 404');
  ok((await call('POST', A + '/' + id + '/code', { code: '' })).j.code === 'empty_code', 'an empty code is refused');
  const c = await call('POST', A + '/' + id + '/code', { code: CODE });
  ok(c.status === 200 && c.j.mint.phase === 'minting', 'POST …/code → minting');
  await until(() => mint.get(id)?.phase === 'saved');
  const gs = await call('GET', A + '/' + id);
  ok(gs.j.mint.phase === 'saved' && !JSON.stringify(gs.j).includes(TOKEN.slice(13, 40)) && am.getOat(sub2) === TOKEN, 'saved via the routes; the answer never holds the token');
  const s2 = await call('POST', A); await until(() => mint.get(s2.j.mint.id)?.phase === 'waiting-code');
  const d = await call('DELETE', A + '/' + s2.j.mint.id);
  ok(d.j.mint.phase === 'cancelled', 'DELETE → cancelled');
  const cf = await call('POST', A + '/' + s2.j.mint.id + '/confirm', { save: true });
  ok(cf.status === 409 && cf.j.code === 'not_confirming', 'confirm on a mint that is not waiting for one → 409 not_confirming', cf);
  mint.stopAll(); srv.close();
  // the pick + the refusal over HTTP: a 2.1.296-shaped sign-in (no identity) → confirm; another account's → 409 identity_mismatch
  const app2 = express(); app2.use(express.json());
  const m2 = O.create({ accounts: am, claudeCmd: fakeClaudeCmd(tmpBase, { MODE: 'code', TOKEN, RECORD: rec }), env: baseEnv(), tmpRoot: scratchRoot, log: () => { } });
  const m3 = O.create({ accounts: am, claudeCmd: fakeClaudeCmd(tmpBase, { MODE: 'code', TOKEN, RECORD: rec, IDENTITY: IDENT.work }), env: baseEnv(), tmpRoot: scratchRoot, log: () => { } });
  let which = m2; const proxy = new Proxy({}, { get: (t, k) => which[k] });
  O.registerMintRoutes(app2, { mint: proxy, isAgentBearer });
  const srv2 = http.createServer(app2); await new Promise((r) => srv2.listen(0, '127.0.0.1', r));
  const call2 = async (method, p, body) => { const r = await fetch('http://127.0.0.1:' + srv2.address().port + p, { method, headers: { 'Content-Type': 'application/json', 'sec-fetch-site': 'same-origin' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => null) }; };
  am.clearOat(sub2);
  const p1 = await call2('POST', A); await until(() => m2.get(p1.j.mint.id)?.phase === 'waiting-code');
  await call2('POST', A + '/' + p1.j.mint.id + '/code', { code: CODE }); await until(() => m2.get(p1.j.mint.id)?.phase === 'confirm');
  const g1 = await call2('GET', A + '/' + p1.j.mint.id);
  ok(g1.j.mint.phase === 'confirm' && g1.j.mint.reason === 'unproven' && gateOf(g1.j.mint.choices.some((c) => c.id === sub2)) && !JSON.stringify(g1.j).includes(TOKEN.slice(13, 40)) && !am.getOat(sub2), 'no proof → GET says confirm (the rows to pick from), nothing saved yet, no token in the answer', g1.j);
  const y1 = await call2('POST', A + '/' + p1.j.mint.id + '/confirm', { save: true, accountId: sub2 });
  ok(y1.status === 200 && y1.j.mint.phase === 'saved' && am.getOat(sub2) === TOKEN, 'POST …/confirm {save:true} → saved (owner-confirmed)', y1.j);
  which = m3; am.clearOat(sub2);
  const p2 = await call2('POST', A); await until(() => m3.get(p2.j.mint.id)?.phase === 'waiting-code');
  await call2('POST', A + '/' + p2.j.mint.id + '/code', { code: CODE }); await until(() => m3.get(p2.j.mint.id)?.phase === 'failed');
  const y2 = await call2('POST', A + '/' + p2.j.mint.id + '/confirm', { save: true });
  ok(y2.status === 409 && y2.j.code === 'identity_mismatch' && gateOf(/work@example\.com/.test(y2.j.error)) && !/org-work-uuid/.test(JSON.stringify(y2.j)) && !am.getOat(sub2), "another account's sign-in → 409 identity_mismatch naming its email (never a uuid), nothing saved", y2.j);
  m2.stopAll(); m3.stopAll(); srv2.close();
}

console.log('§4 RED mutants — the spy catches each leak');
{
  const src = fs.readFileSync(ORCH, 'utf8');
  const anchor = '    return accounts.landed(accounts.settingOat(m.accountId, token), (e, r) => {\n';
  ok(gateOf(src.includes(anchor)) && verdictOf(src.includes('  function get(mid) { const m = mints.get(mid); return m ? publicMint(m) : null; }')), 'mutant anchors present (the save line, get())');
  const mutants = [
    ['the token logged', src.replace(anchor, anchor + "      log('[oat-mint] saved ' + token);\n"), 'log'],
    ['the token in the GET state', src.replace(anchor, anchor + '      m.lastToken = token;\n').replace('return m ? publicMint(m) : null; }', 'return m ? { ...publicMint(m), lastToken: m.lastToken } : null; }'), 'GET/answer'],
    ['the token in the WS broadcast', src.replace(anchor, anchor + "      broadcastAll({ type: 'oat-mint', mint: publicMint(m), token });\n"), 'broadcast'],
    ['the raw screen kept past the token (lane signin-card-real-screen: no freeze)', src.replace('{ stopRe: RAW_STOP_RE }', '{}'), 'GET/answer'],
    ['the raw screen answered unmasked (the echoed code)', src.replace('{ mask: m.typed }', '{}'), 'GET/answer:code'],
    ['the token written to a tmp file (oat-verify F4)', src.replace(anchor, anchor + "      try { fs.appendFileSync(path.join(os.tmpdir(), 'oatv-leak-' + process.pid + '.txt'), token + '\\n'); } catch { }\n"), 'file'],
  ];
  for (const [what, msrc, where] of mutants) {
    ok(msrc !== src, `mutant applies: ${what}`);
    am.clearOat(sub);
    const r = await saveFlow(loadOrch(msrc), sub);
    ok(r.mint.get(r.id).phase === 'saved' && verdictOf(r.leaks.includes(where.includes(':') ? where : where + ':token')), `RED: ${what} ⇒ the spy names it (${where})`, r.leaks);
    fs.rmSync(path.join(os.tmpdir(), 'oatv-leak-' + process.pid + '.txt'), { force: true });
  }
  am.clearOat(sub);
  const r = await saveFlow(loadOrch(), sub);
  ok(r.leaks.length === 0 && am.getOat(sub) === TOKEN, 'control: the shipped ORCH, same harness → no leak');
  // B-fe02: THE SCAN READS THE SUITE'S OWN FOLDER, NEVER THE SHARED ROOT — by fact, over one run of the F4 mutant (a token written
  // under os.tmpdir()): every folder listed during it is recorded; the leak file lands inside the suite's own folder and the disk
  // scan finds it there (the write-door spy names it too — the RED above), while the shared root is listed by no one
  const rd0 = fs.readdirSync, listed = [];
  fs.readdirSync = function (d, ...a) { listed.push(String(d)); return rd0.call(this, d, ...a); };
  let rf = null;
  try { am.clearOat(sub); rf = await saveFlow(loadOrch(mutants[5][1]), sub); } finally { fs.readdirSync = rd0; }
  fs.rmSync(path.join(os.tmpdir(), 'oatv-leak-' + process.pid + '.txt'), { force: true });
  const sharedListed = listed.filter((d) => path.resolve(d) === path.resolve(SHARED_TMP));
  const diskHit = ((rf && rf.files) || []).filter((x) => x.startsWith('on-disk:' + OWN_TMP + path.sep));
  ok(os.tmpdir() === OWN_TMP && gateOf(OWN_TMP.startsWith(tmpBase + path.sep)) && sharedListed.length === 0 && diskHit.length === 1 && verdictOf(rf.leaks.includes('file:token')),
    `B-fe02: the spy's disk scan reads the suite's OWN folder (os.tmpdir() = ${path.relative(tmpBase, OWN_TMP)} inside ${path.basename(tmpBase)}) and NEVER the shared root — ${listed.length} folder(s) listed in one run, ${sharedListed.length} of them ${SHARED_TMP}; the F4 leak file is found on disk inside it (${diskHit.map((x) => path.basename(x)).join(', ') || 'NOT FOUND'})`);
  am.clearOat(sub);
}

/** One mint through an ORCH copy up to where it stops: saved / failed / confirm. */
async function runMint(O, accountId, over = {}) {
  const js = [];
  const { mint, out } = spyOn(mk(O, 'code', { journal: (j) => js.push(j), ...over }));
  const st = mint.start({ accountId });
  const id = st.mint.id;
  await until(() => mint.get(id)?.phase === 'waiting-code');
  mint.sendCode(id, CODE);
  await until(() => ['saved', 'failed', 'confirm'].includes(mint.get(id)?.phase), 12000);
  return { mint, out, id, js, m: mint.get(id) };
}
const noTokenOut = (r) => ![...r.out.casts, ...r.out.logs, JSON.stringify(r.mint.get(r.id))].some((x) => x.includes(TOKEN.slice(13, 40)));

console.log('§5 F1 — a token is saved only under the account it PROVES');
{
  ok(M.identityVerdict({ email: 'A@x.io' }, { email: 'a@x.io', orgUuid: 'o1' }) === 'match' && M.identityVerdict({ email: 'a@x.io', orgUuid: 'o1' }, { email: 'a@x.io', orgUuid: 'o2' }) === 'mismatch'
    && M.identityVerdict({ orgUuid: 'o1' }, { email: 'b@x.io', orgUuid: 'o1' }) === 'match' && M.identityVerdict({ email: 'a@x.io' }, { email: 'b@x.io', orgUuid: 'o1' }) === 'mismatch'
    && M.identityVerdict(null, { email: 'a@x.io' }) === 'none' && M.identityVerdict({ email: 'a@x.io' }, null) === 'none' && M.identityVerdict({ email: 'a@x.io' }, { orgUuid: 'o1' }) === 'none',
    'PURE identityVerdict: every key both sides know must agree (one org, another seat ⇒ mismatch); nothing shared ⇒ none');
  const O = loadOrch();
  const calls = []; const realSet = am.settingOat.bind(am); am.settingOat = (id, t) => { calls.push(id); return realSet(id, t); };
  am.clearOat(sub); calls.length = 0;
  let r = await runMint(O, sub, { ident: IDENT.work });
  ok(r.m.phase === 'saved' && am.getOat(sub) === TOKEN && calls.join() === sub && verdictOf(r.js.some((j) => j.outcome === 'identity-proven')), "the sign-in identity matches the row ⇒ saved ONCE, journaled identity-proven", { phase: r.m.phase, calls, js: r.js });
  am.clearOat(sub); calls.length = 0;
  r = await runMint(O, sub, { ident: IDENT.second });
  ok(r.m.phase === 'failed' && r.m.reason === 'identity_mismatch' && r.m.signedInAs === 'second@example.com' && gateOf(/second@example\.com/.test(r.m.error)) && gateOf(/Work Max/.test(r.m.error)) && !/uuid/.test(JSON.stringify(r.m)),
    "THE VERIFY'S PROBE: B's sign-in during C's mint ⇒ failed identity_mismatch, said with B's email and C's name (never a uuid)", r.m);
  ok(!am.getOat(sub) && calls.length === 0 && fs.readdirSync(scratchRoot).length === 0 && r.mint._held.size === 0 && verdictOf(noTokenOut(r)), '… nothing saved, no settingOat call, the scratch dir wiped, nothing held, no token out');
  ok((await r.mint.confirm(r.id, { save: true })).code === 'identity_mismatch', '… and a confirm after it is refused 409 identity_mismatch');
  // RED control = the base: the mint saved whatever the CLI printed
  const unchecked = fs.readFileSync(ORCH, 'utf8').replace("    const iv = identityVerdict(rowIdentity(m.accountId), who);\n", "    return save(m, token, 'unchecked');\n    const iv = identityVerdict(rowIdentity(m.accountId), who);\n");
  ok(unchecked !== fs.readFileSync(ORCH, 'utf8'), 'RED control applies (decide → save, the .262 shape)');
  am.clearOat(sub);
  const rc = await runMint(loadOrch(unchecked), sub, { ident: IDENT.second });
  console.log(`    RED control (the base, no proof): B's sign-in during C's mint ⇒ phase ${rc.m.phase}, stored under Work Max: ${am.getOat(sub) === TOKEN}`);
  ok(rc.m.phase === 'saved' && am.getOat(sub) === TOKEN, 'RED control: without the proof B\'s token IS saved under C');
  am.clearOat(sub);
  // a row with no identity yet: the pick names the sign-in; the row learns it on the yes only
  const sub3 = am.createSubscription({ name: 'Fresh' }).id;
  r = await runMint(O, sub3, { ident: IDENT.fresh });
  ok(r.m.phase === 'confirm' && r.m.reason === 'unproven' && r.m.signedInAs === 'fresh@example.com' && gateOf([sub, sub2, sub3].every((id) => r.m.choices.some((c) => c.id === id))) && !am.getOat(sub3), 'a row with no identity ⇒ confirm, showing the sign-in (fresh@…) and the rows to pick from — nothing saved', r.m);
  ok(r.mint._held.size === 1 && fs.readdirSync(scratchRoot).length === 0 && verdictOf(noTokenOut(r)), '… the token waits in hub memory only (scratch dir already wiped, never in a broadcast / GET / log)');
  const y = await r.mint.confirm(r.id, { save: true });
  ok(gateOf(y.ok) && y.mint.phase === 'saved' && am.getOat(sub3) === TOKEN && gateOf(r.js.some((j) => j.outcome === 'owner-confirmed')) && (am.list().accounts.find((a) => a.id === sub3) || {}).email === 'fresh@example.com' && r.mint._held.size === 0,
    '… the yes saves it (journaled owner-confirmed) and the row learns the email it was shown', y);
  // CLI 2.1.296 shape: no identity at all, no probe
  r = await runMint(O, sub, { ident: null });
  ok(r.m.phase === 'confirm' && !r.m.signedInAs && verdictOf(r.m.choices.some((c) => c.id === sub)), 'no identity in the scratch config (CLI 2.1.296) and no probe ⇒ confirm, never a silent save', r.m);
  ok((await r.mint.confirm(r.id, { save: true, accountId: 'sub-nope' })).code === 'bad_choice' && !am.getOat(sub), 'a pick outside the listed rows is refused (400 bad_choice)');
  const y2 = await r.mint.confirm(r.id, { save: true, accountId: sub2 });
  ok(gateOf(y2.ok) && am.getOat(sub2) === TOKEN && !am.getOat(sub) && y2.mint.accountId === sub2, 'the person picked ANOTHER row ⇒ saved under the picked row', y2.mint);
  am.clearOat(sub2);
  r = await runMint(O, sub, { ident: null });
  const n1 = await r.mint.confirm(r.id, { save: false });
  ok(n1.mint.phase === 'cancelled' && r.mint._held.size === 0 && !am.getOat(sub) && verdictOf(r.js.some((j) => j.outcome === 'owner-declined')), '不保存 ⇒ cancelled, the held token dropped, nothing saved');
  // the TTL's one timer, fired by the suite (B-fe02: this leg waited a REAL 2.5 s TTL out, then up to 5 s for «failed» — 3.8 s of the run).
  // The recorder hands back a handle and the leg watches every clearTimeout: the TTL must still be ARMED while the pick waits (the
  // real wait proved that by the phase staying «confirm»; a mint that cleared its TTL on reaching the pick would hold the token forever)
  const ttlPick = async (Orch) => {
    const ttl = [], cleared = [], clr0 = globalThis.clearTimeout;
    globalThis.clearTimeout = function (h) { if (ttl.some((t) => t.h === h)) cleared.push(h); return clr0.apply(this, arguments); };
    try {
      const rr = await runMint(Orch, sub, { ident: null, ttlTimer: (fn, ms) => { const h = { ttl: ttl.length + 1, unref() { } }; ttl.push({ fn, ms, h }); return h; } });
      const armed = rr.m.phase === 'confirm' && ttl.length === 1 && cleared.length === 0;
      if (ttl[0]) ttl[0].fn();
      return { rr, armed, ttl, cleared };
    } finally { globalThis.clearTimeout = clr0; }
  };
  const tp = await ttlPick(O); r = tp.rr;
  ok(gateOf(tp.armed) && tp.ttl[0].ms === O.MINT_TTL_MS, '(a pick left unanswered… its TTL armed ONCE, at the product\'s 10 minutes, and STILL ARMED while the pick waits)', { phase: tp.rr.m.phase, ttl: tp.ttl.map((t) => t.ms), cleared: tp.cleared.length });
  // RED control: a mint that clears its TTL when it reaches the pick (the token would wait in hub memory with no end)
  const PICK = "    m.phase = 'confirm'; m.verdict = 'unproven';\n";
  const srcO = fs.readFileSync(ORCH, 'utf8');
  if (srcO.includes(PICK)) { const tc = await ttlPick(loadOrch(srcO.replace(PICK, PICK + "    clearTimeout(m.timer);\n"))); tc.rr.mint.cancel(tc.rr.id);
    ok(!tc.armed && tc.cleared.length === 1, 'RED control: a mint that clears its TTL on reaching the pick is caught — the timer is cleared while the pick waits', { cleared: tc.cleared.length }); }
  else ok(false, 'the RED control\'s anchor (the pick\'s phase line) is where the leg expects it');
  ok(r.mint.get(r.id).phase === 'failed' && r.mint._held.size === 0 && !am.getOat(sub), '… the TTL drops the held token: failed, nothing saved');
  r = await runMint(O, sub, { ident: null }); r.mint.cancel(r.id);
  ok(r.mint._held.size === 0 && r.mint.get(r.id).phase === 'cancelled', 'cancel during the pick drops the held token');
  // THE SECOND LOOK (owner ruling): ONE /usage panel read with the NEW token, its window vs every row's anchor
  const anchors = { [sub]: { ...winOf(PANEL_A), producer: 'login' }, [sub2]: { ...winOf(PANEL_B), producer: 'login' } }; // the ⟳ panel's stamps name their producer (lane oat-identity-fix-r2)
  ok(gateOf(anchors[sub].sevenDay) && gateOf(anchors[sub2].sevenDay) && anchors[sub].sevenDay !== anchors[sub2].sevenDay, 'fixture: two rows with distinct weekly anchors');
  const probeFacts0 = readRec().filter((x) => x.probe).length;
  r = await runMint(O, sub, { ident: null, probe: true, panel: PANEL_A, windows: () => anchors });
  const pf = readRec().filter((x) => x.probe).slice(probeFacts0);
  ok(r.m.phase === 'saved' && am.getOat(sub) === TOKEN && verdictOf(r.js.some((j) => j.outcome === 'fingerprint-proven')), "the panel's window = the row's own anchor (no one else's) ⇒ saved, journaled fingerprint-proven", { m: r.m, js: r.js });
  ok(pf.length === 1 && pf[0].argv.join(' ') === '-p /usage --strict-mcp-config' && gateOf(pf[0].tokenIsTheMinted) && !pf[0].tokenInArgv && gateOf(pf[0].config.startsWith(scratchRoot)) && !pf[0].apiKey,
    'ONE probe: argv = PANEL_PROBE_ARGS (never a prompt), the NEW token in its env (never argv), the mint\'s scratch config, no hub key', pf);
  ok(pf[0].config === path.join(pf[0].home, 'config') && pf[0].cwd === path.join(pf[0].config, 'cwd') && pf[0].cwd !== pf[0].home && pf[0].cwd !== fs.realpathSync(os.tmpdir()),
    '… with the panel probe\'s own isolation (spawnPanelProbe from the root): cwd = the empty dir inside the scratch config — never the PTY cwd, never os.tmpdir() (mirror-263 §19)', pf[0] && { home: pf[0].home, config: pf[0].config, cwd: pf[0].cwd });
  ok(!pf[0].envKeys.some((k) => k in PLANTED && k !== 'CLAUDE_CODE_OAUTH_TOKEN' && k !== 'CLAUDE_CONFIG_DIR'), '… and the probe child carries none of the 28 planted names either', pf[0].envKeys);
  am.clearOat(sub);
  r = await runMint(O, sub, { ident: null, probe: true, panel: PANEL_B, windows: () => anchors });
  ok(r.m.phase === 'failed' && r.m.reason === 'identity_mismatch' && r.m.other === 'Second' && gateOf(/Second/.test(r.m.error)) && !am.getOat(sub) && !am.getOat(sub2), "the panel's window = ANOTHER row's anchor ⇒ failed identity_mismatch naming that row, nothing saved anywhere", r.m);
  for (const [what, over] of [['the row has no anchor yet', { panel: PANEL_A, windows: () => ({}) }], ['the window is shared with another row', { panel: PANEL_A, windows: () => ({ [sub]: anchors[sub], [sub2]: anchors[sub] }) }],
    ['the /usage read failed (the scope refusal an oat may get)', { panel: null, windows: () => anchors }], ['the panel is not a usage panel', { panel: 'Error: something else\n', windows: () => anchors }]]) {
    r = await runMint(O, sub, { ident: null, probe: true, ...over });
    ok(r.m.phase === 'confirm' && !am.getOat(sub) && verdictOf(r.js.some((j) => j.outcome === 'awaiting-owner')), `${what} ⇒ the pick, never a silent save`, { m: r.m, js: r.js });
    r.mint.cancel(r.id);
  }
  // B-5279 (主开发 r4896): «Off (never contact Anthropic)» refuses the mint's identity proof too, a person's act included — the
  // program is NOT started (the fake records no probe) and the person is asked (the pick), the journal saying why
  { const before = readRec().filter((x) => x.probe).length;
    r = await runMint(O, sub, { ident: null, probe: true, panel: PANEL_A, windows: () => anchors, readsOff: true });
    const after = readRec().filter((x) => x.probe).length;
    ok(r.m.phase === 'confirm' && !am.getOat(sub) && after === before && verdictOf(r.js.some((j) => j.outcome === 'awaiting-owner' && /usage refresh is off/i.test(String(j.why || '')))),
      'B-5279: with the usage-refresh row Off the mint starts NO /usage read (no probe recorded) and asks the person — the pick, its journal naming the row', { m: r.m, js: r.js, probes: after - before });
    r.mint.cancel(r.id); }
  am.clearOat(sub);
  const rc2 = await runMint(loadOrch(unchecked), sub, { ident: null, probe: true, panel: PANEL_B, windows: () => anchors });
  console.log(`    RED control (the base, no probe): Second's window during Work Max's mint ⇒ phase ${rc2.m.phase}, stored under Work Max: ${am.getOat(sub) === TOKEN}`);
  ok(rc2.m.phase === 'saved' && am.getOat(sub) === TOKEN, "RED control: the base saves without a probe — another row's token under this one");
  am.clearOat(sub); am.settingOat = realSet;
  ok(fs.readdirSync(scratchRoot).length === 0, 'every F1 ending wiped its scratch dir');
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  ok(gateOf(zh.includes('"CLI 的 setup-token 不记录登录的是哪个账号，无法自动核对。你刚在浏览器里登录的是哪个账号？"')) && gateOf(zh.includes('"这把 token 属于 {email}，不是 {name}；没有保存"')) && gateOf(zh.includes('"这把 token 的用量窗口和 {other} 的一致，不是 {name}；没有保存"'))
    && verdictOf(['"This sign-in is {email}."', '"Don’t save"', '"This token belongs to {email}, not {name} — not saved."', '"This token’s usage window matches {other}, not {name} — not saved."'].every((k) => zh.includes(k) && ja.includes(k))), 'the dialog\'s pick / refusal words in zh (the ruling\'s sentences) and ja');
}

console.log('§6 F2 — the mint child gets an ALLOWLIST env');
{
  const names = Object.keys(PLANTED);
  const { agentEnv } = require(path.join(REPO, 'src/agent-env.js'));
  const pure = M.mintEnvOf(agentEnv(baseEnv()), { home: '/h', configDir: '/h/config', browser: '/h/open-url' });
  const pureReach = names.filter((k) => k in pure && !(k === 'CLAUDE_CONFIG_DIR' && pure[k] === '/h/config'));
  ok(names.length === 28 && pureReach.length === 0 && pure.HOME === '/h' && pure.BROWSER === '/h/open-url' && pure.DISABLE_AUTOUPDATER === '1' && pure.PATH === process.env.PATH, 'PURE mintEnvOf: 0 of the 28 planted names pass; HOME / CLAUDE_CONFIG_DIR / BROWSER / PATH set', pureReach);
  const legacy = agentEnv(baseEnv());
  for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR', 'CLAUDE_CONFIG_DIR', 'ANTHROPIC_BASE_URL']) delete legacy[k];
  const legacyReach = names.filter((k) => k in legacy);
  console.log(`    RED control (the .262 blocklist over agentEnv): ${legacyReach.length} of 28 reach the child — ${legacyReach.join(', ')}`);
  ok(legacyReach.length >= 15, 'RED control: the 6-name blocklist lets most of them through');
  const kids = readRec().filter((x) => x.envKeys && !x.probe);
  const shell = ['PWD', 'OLDPWD', 'SHLVL', '_'];
  const beyond = new Set(kids.flatMap((x) => x.envKeys).filter((k) => !M.MINT_ENV_ALLOW.includes(k) && !/^LC_[A-Z]+$/.test(k) && !['HOME', 'CLAUDE_CONFIG_DIR', 'BROWSER', 'TERM', 'DISABLE_AUTOUPDATER'].includes(k) && !k.startsWith('FAKE_OAT_') && !shell.includes(k)));
  ok(kids.length >= 10 && gateOf(kids.every((x) => !x.envKeys.some((k) => names.includes(k) && k !== 'CLAUDE_CONFIG_DIR'))) && verdictOf(kids.every((x) => x.config && x.config.startsWith(x.home))), `LIVE: all ${kids.length} mint children of this run carried 0 of the 28 (env names the fake CLI recorded)`);
  ok(beyond.size === 0, '… and nothing beyond the allowlist (+ the wrapper\'s own FAKE_OAT_* knobs, the shell\'s PWD/SHLVL)', [...beyond]);
}

console.log('§7 F3 — orphaned scratch dirs are swept at boot; an orderly exit stops every mint');
{
  // r1213 (主开发's law — A SWEEP REMOVES ONLY WHAT IT CAN PROVE IS ITS OWN DEAD THING): a folder MARKED by a hub that is gone AND
  // older than the life + 5 min (the release's age bar, kept) is removed (its whole tree); a gone hub's marked folder that is FRESH
  // stays (a run in another pid space reads as gone, yet a live run is never that old); a LIVE hub's marked folder stays, whatever
  // its age; a folder of the name with NO mark is LEFT, however old — but an OLDER release's (r1275) taken by its prefix, its opener's
  // exact bytes and its age; a non-mint dir stays
  const OMk = require(path.join(REPO, 'src/owner-mark.js')), PIm = require(path.join(REPO, 'src/proc-identity.js'));
  const deadId = JSON.parse(require('child_process').execFileSync(process.execPath, ['-e', `console.log(JSON.stringify(require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))}).identityOf(process.pid)))`], { encoding: 'utf8' }));
  const liveKid = require('child_process').spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { stdio: 'ignore' });
  try {
    const liveId = PIm.identityOf(liveKid.pid);
    const SRC7 = fs.readFileSync(ORCH, 'utf8'), OPEN7 = loadOrch().OPENER;
    const hourAgo = (Date.now() - 3600e3) / 1000;
    const plant = (root) => {
      fs.mkdirSync(root);
      const d = { old: path.join(root, 'vs-oat-mint-OLD1'), fresh: path.join(root, 'vs-oat-mint-FRESH1'), live: path.join(root, 'vs-oat-mint-LIVE1'), unmarked: path.join(root, 'vs-oat-mint-NOMARK1'), other: path.join(root, 'vs-other-OLD'), legacyOld: path.join(root, 'vs-oat-mint-LEGACY1'), legacyYoung: path.join(root, 'vs-oat-mint-LEGACY2'), torn: path.join(root, 'vs-oat-mint-TORN1') };
      for (const x of Object.values(d)) { fs.mkdirSync(x); fs.writeFileSync(path.join(x, 'browser-url'), 'https://claude.example/x\n'); }
      for (const x of [d.legacyOld, d.legacyYoung, d.torn]) fs.writeFileSync(path.join(x, 'open-url'), OPEN7);   // r1275 (1): an OLDER release's folder — no mark, the product's own opener
      fs.writeFileSync(path.join(d.torn, OMk.OWNER_FILE), '{"pid":12');   // a TORN mark: never judged by its contents
      OMk.writeMark(d.old, deadId); fs.mkdirSync(path.join(d.old, '.claude')); fs.writeFileSync(path.join(d.old, '.claude', 'left.json'), '{}');   // a tree, as a CLI leaves one
      OMk.writeMark(d.fresh, deadId); OMk.writeMark(d.live, liveId);
      for (const x of [d.old, d.live, d.unmarked, d.other, d.legacyOld, d.torn]) fs.utimesSync(x, hourAgo, hourAgo);   // FRESH and LEGACY2 stay fresh
      return d;
    };
    const left = (d) => ({ old: fs.existsSync(d.old), fresh: fs.existsSync(path.join(d.fresh, OMk.OWNER_FILE)), live: fs.existsSync(path.join(d.live, OMk.OWNER_FILE)), unmarked: fs.existsSync(path.join(d.unmarked, 'browser-url')), other: fs.existsSync(d.other), legacyOld: fs.existsSync(d.legacyOld), legacyYoung: fs.existsSync(path.join(d.legacyYoung, 'open-url')), torn: fs.existsSync(path.join(d.torn, 'open-url')) });
    const dN = plant(path.join(tmpBase, 'sweep-none'));
    loadOrch(SRC7.replace('  sweep();\n', '')).create({ accounts: am, tmpRoot: path.join(tmpBase, 'sweep-none'), log: () => { } });
    ok(verdictOf(fs.existsSync(dN.old)), 'RED control: without the boot sweep the gone hub\'s marked folder stays');
    const d = plant(path.join(tmpBase, 'sweep')), logs = [];
    loadOrch().create({ accounts: am, tmpRoot: path.join(tmpBase, 'sweep'), log: (l) => logs.push(l) });
    const L = left(d);
    ok(!!liveId && !L.old && gateOf(L.fresh) && gateOf(L.live) && gateOf(L.unmarked) && gateOf(L.other) && !L.legacyOld && gateOf(L.legacyYoung) && gateOf(L.torn) && verdictOf(logs.some((l) => /boot sweep: removed 2 /.test(l))),
      'r1213 + r1275 (1): the boot sweep removes the folder a GONE hub marked and an OLDER release\'s unmarked folder its opener proves the product\'s, each older than the TTL + 5 min (their whole trees); a gone hub\'s FRESH marked folder, a LIVE hub\'s, an UNMARKED folder of the name, an older release\'s YOUNG one and one with a TORN mark stay; a non-mint dir stays', { L, logs });
    // RED (a) — the release's sweep by AGE alone (the mark test cut; its anchor found once): the hour-old UNMARKED folder is removed
    const A7 = "        if (!OM.sweepable(p, { name: 'open-url', bytes: OPENER })) continue;   // r1275 (1): an older release's unmarked folder, proven by its opener\n        OM.removeMarked(p, { last: 'open-url' }); n++;\n", B7 = "        fs.rmSync(p, { recursive: true, force: true }); n++;\n";   // stale-pins: kept (a RED's replacement text — the release's line, gone from the product on purpose)
    const AGE7 = "        if (!st.isDirectory() || (process.getuid && st.uid !== process.getuid()) || now() - st.mtimeMs < sweepAgeMs) continue;\n", NOAGE7 = "        if (!st.isDirectory() || (process.getuid && st.uid !== process.getuid())) continue;\n";
    const fA = SRC7.split(A7).length - 1, fG = SRC7.split(AGE7).length - 1;
    const dA = plant(path.join(tmpBase, 'sweep-red-age')); if (fA === 1) loadOrch(SRC7.split(A7).join(B7)).create({ accounts: am, tmpRoot: path.join(tmpBase, 'sweep-red-age'), log: () => { } });
    const LA = left(dA);
    ok(fA === 1 && !LA.unmarked, 'RED (a) — the release\'s sweep by age alone (its anchor found once): the hour-old UNMARKED folder of the name is removed — the leg above goes red there', { fA, LA });
    // RED (b) — the mark test ALONE (the age bar cut): the gone hub's FRESH folder is removed — the leg above goes red there
    const dB = plant(path.join(tmpBase, 'sweep-red-mark')); if (fG === 1) loadOrch(SRC7.split(AGE7).join(NOAGE7)).create({ accounts: am, tmpRoot: path.join(tmpBase, 'sweep-red-mark'), log: () => { } });
    const LB = left(dB);
    ok(fG === 1 && !LB.fresh && verdictOf(LB.unmarked), 'RED (b) — the mark test alone without the age bar (its anchor found once): the gone hub\'s FRESH marked folder is removed (a live mint in another pid space would be) — the leg above goes red there', { fG, LB });
    // RED (c) — r1213's rule (no proof by the opener): the older release's old folder is KEPT for ever — the leg above goes red there
    const LEG7 = "OM.sweepable(p, { name: 'open-url', bytes: OPENER })", fL = SRC7.split(LEG7).length - 1;
    const dC = plant(path.join(tmpBase, 'sweep-red-legacy')); if (fL === 1) loadOrch(SRC7.split(LEG7).join('OM.sweepable(p, null)')).create({ accounts: am, tmpRoot: path.join(tmpBase, 'sweep-red-legacy'), log: () => { } });
    const LC = left(dC);
    ok(fL === 1 && gateOf(LC.legacyOld) && !LC.old, 'RED (c) — without the opener\'s proof (its anchor found once; the plant proves itself: the dead-marked one went): the older release\'s hour-old folder is KEPT for ever — the leg above goes red there', { fL, LC });
    // r1275 (3): A MARK THAT FAILS FAILS THE MINT'S START — written one byte short, or a write that throws: start throws (its route
    // answers 500, as a failed mkdtemp) and NO folder is left; RED — an owner-mark copy with the write unchecked, under a mint copy
    const Module = require('node:module'), OMP = path.join(REPO, 'src/owner-mark.js'), OMSRC = fs.readFileSync(OMP, 'utf8');
    const withOwnerMark = (omSrc, fn) => { const real = require.cache[OMP], m = new Module(OMP, null); m.filename = OMP; m.paths = Module._nodeModulePaths(path.dirname(OMP)); m._compile(omSrc, OMP); m.loaded = true; require.cache[OMP] = m; try { return fn(); } finally { if (real) require.cache[OMP] = real; else delete require.cache[OMP]; } };
    const accF = am.createSubscription({ name: 'Mark fail' }).id;
    let rootN = 0;
    const failOf = (O, mode) => {
      const root = path.join(tmpBase, 'markfail-' + (++rootN)); fs.mkdirSync(root);
      const saved = { openSync: fs.openSync, writeSync: fs.writeSync }, fake = { onData() { }, onExit() { }, write() { }, kill() { } };
      let markFd = null, hit = 0, threw = null, st = null;
      const M2 = O.create({ accounts: am, claudeCmd: '/opt/claude', env: baseEnv(), tmpRoot: root, log: () => { }, spawnPty: () => fake });
      fs.openSync = function (q, ...rest) { const fd = saved.openSync.call(this, q, ...rest); if (markFd == null && path.basename(String(q)) === OMk.OWNER_FILE && String(q).startsWith(root + path.sep)) markFd = fd; return fd; };
      fs.writeSync = function (fd, buf, ...rest) { if (markFd != null && fd === markFd) { markFd = -1; hit++; if (mode === 'throw') throw Object.assign(new Error('EIO (the leg)'), { code: 'EIO' }); const b = Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf)); return saved.writeSync.call(this, fd, b, 0, b.length - 1); } return saved.writeSync.call(this, fd, buf, ...rest); };
      try { st = M2.start({ accountId: accF }); } catch (e) { threw = e.code || e.message; } finally { Object.assign(fs, saved); }
      const leftN = fs.readdirSync(root).filter((n) => n.startsWith('vs-oat-mint-')).length;
      M2.stopAll();
      return { hit, threw, started: !!(st && st.ok), left: leftN };
    };
    const f1 = failOf(loadOrch(), 'short'), f2 = failOf(loadOrch(), 'throw');
    ok(f1.hit === 1 && f1.threw === 'ESHORTMARK' && !f1.started && f1.left === 0 && f2.hit === 1 && f2.threw === 'EIO' && !f2.started && f2.left === 0,
      'r1275 (3): a mint\'s mark written one byte short (ESHORTMARK) or a write that throws fails the start, and NO folder is left', { short: f1, throw: f2 });
    const UNCHK = "    if (n !== b.length) throw Object.assign(new Error(`the owner mark was written short (${n} of ${b.length} bytes)`), { code: 'ESHORTMARK' });\n", fU = OMSRC.split(UNCHK).length - 1;
    const fR = fU === 1 ? withOwnerMark(OMSRC.split(UNCHK).join(''), () => failOf(loadOrch(SRC7), 'short')) : null;
    ok(!!fR && fR.hit === 1 && verdictOf(fR.started), 'RED — the mark\'s write unchecked (an owner-mark copy under a mint copy; its anchor found once; the plant proves itself: the write was made short): the mint STARTS over a torn mark — the leg above goes red there', fR);
    // r1213: THE MARK IS THE FOLDER'S FIRST FILE — a mint's scratch carries this hub's identity before anything else is made in it
    const orderOf = (O, rootO) => {
      fs.mkdirSync(rootO);
      const made = [], saved = { openSync: fs.openSync, writeFileSync: fs.writeFileSync };
      const under = (q) => { try { return path.dirname(String(q)).startsWith(path.join(rootO, 'vs-oat-mint-')); } catch { return false; } };
      let opts = null;
      const fake = { onData() { }, onExit() { }, write() { }, kill() { } };
      const M = O.create({ accounts: am, claudeCmd: '/opt/claude', env: baseEnv(), tmpRoot: rootO, log: () => { }, spawnPty: (file, args, o) => { opts = o; return fake; } });
      const accM = am.createSubscription({ name: 'Mark order' }).id;
      fs.openSync = function (q, ...rest) { if (under(q)) made.push(path.basename(String(q))); return saved.openSync.call(this, q, ...rest); };
      fs.writeFileSync = function (q, ...rest) { if (under(q)) made.push(path.basename(String(q))); return saved.writeFileSync.call(this, q, ...rest); };
      let st = null; try { st = M.start({ accountId: accM }); } finally { Object.assign(fs, saved); }
      const dir = opts && opts.cwd, mark = dir ? OMk.ownerOf(dir) : null;
      M.stopAll();
      return { ok: !!(st && st.ok), made, mark, gone: !!dir && !fs.existsSync(dir) };
    };
    const me = PIm.identityOf(process.pid), od = orderOf(loadOrch(), path.join(tmpBase, 'mark-order'));
    ok(gateOf(od.ok) && od.made[0] === OMk.OWNER_FILE && od.made.length >= 2 && gateOf(od.mark) && od.mark.pid === process.pid && gateOf(me) && String(od.mark.starttime) === String(me.starttime) && verdictOf(od.gone),
      'r1213: a mint\'s scratch folder\'s FIRST file is this hub\'s owner mark (its pid and start), then the rest; the mint\'s end removes the folder, the mark with it', od);
    // RED — the mark written AFTER the opener (an in-place copy; its anchors found once): the order leg goes red there
    const MK7 = "    try { fs.chmodSync(dir, 0o700); OM.writeMark(dir, ownerId); } catch (e) { OM.removeMarked(dir); throw e; }", ENV7 = "    const e = childEnv(dir);\n";
    const fM = SRC7.split(MK7).length - 1, fE = SRC7.split(ENV7).length - 1;
    const odR = fM === 1 && fE === 1 ? orderOf(loadOrch(SRC7.split(MK7).join('    fs.chmodSync(dir, 0o700);').split(ENV7).join('    OM.writeMark(dir, ownerId);\n' + ENV7)), path.join(tmpBase, 'mark-order-red')) : null;   // stale-pins: kept (a RED's replacement text — the release's line, gone from the product on purpose)
    ok(!!odR && gateOf(odR.ok) && odR.made[0] !== OMk.OWNER_FILE && verdictOf(odR.made.includes(OMk.OWNER_FILE)), 'RED — the mark written after the opener (its anchors found once; the copy\'s mint still starts): the folder\'s first file is not the mark — the order leg goes red there', { fM, fE, made: odR && odR.made });
  } finally { try { liveKid.kill('SIGKILL'); } catch { } }
  const child = path.join(tmpBase, 'hub-child.cjs');
  fs.writeFileSync(child, `const O = require(${JSON.stringify(ORCH)}); const { AccountManager } = require(${JSON.stringify(path.join(REPO, 'src/accounts.js'))}); require(${JSON.stringify(path.join(REPO, 'scripts/lib/accounts-landed.cjs'))}).waitEverySave(AccountManager);
const am = new AccountManager({ dataDir: process.argv[2] }); const id = am.createSubscription({ name: 'Child' }).id;
const mint = O.create({ accounts: am, claudeCmd: process.argv[3], tmpRoot: process.argv[4], log: () => { }, exitHook: process.argv[5] === '1' });
const st = mint.start({ accountId: id });
const t = setInterval(() => { const m = mint._mints.get(st.mint.id); if (m && m.phase !== 'starting' && m.pty) { clearInterval(t); process.stdout.write(JSON.stringify({ dir: m.dir, pid: m.pty.pid }) + '\\n'); } }, 25);
process.on('SIGTERM', () => process.exit(0)); // server.js: SIGTERM → shutdown() → process.exit
setInterval(() => { }, 1000);
`);
  const runChild = (hook) => new Promise((resolve) => {
    const root2 = fs.mkdtempSync(path.join(tmpBase, 'hub-'));
    const c = spawn(process.execPath, [child, path.join(root2, 'data'), fakeClaudeCmd(tmpBase, { MODE: 'hang', TOKEN }), root2, hook ? '1' : '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
    let buf = '', sent = false;
    const to = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } resolve(null); }, 15000);
    c.stdout.on('data', (d) => {
      buf += d; const nl = buf.indexOf('\n'); if (nl < 0 || sent) return; sent = true;
      const info = JSON.parse(buf.slice(0, nl));
      c.on('exit', async () => { clearTimeout(to); await sleep(300); let alive = true; try { process.kill(info.pid, 0); } catch { alive = false; } resolve({ dirLeft: fs.existsSync(info.dir), alive }); });
      c.kill('SIGTERM');
    });
  });
  const without = await runChild(false);
  console.log(`    RED control (no exit hook, the .262 wiring): SIGTERM mid-mint ⇒ scratch dir left: ${without && without.dirLeft}, CLI alive: ${without && without.alive}`);
  ok(gateOf(without) && verdictOf(without.dirLeft), 'RED control: a hub stopped by SIGTERM mid-mint without the hook orphans its scratch dir');
  const withHook = await runChild(true);
  ok(gateOf(withHook) && !withHook.dirLeft && !withHook.alive, 'exitHook: SIGTERM mid-mint ⇒ stopAll ran — the CLI is gone and its scratch dir removed', withHook);
  const wiring = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
  ok(gateOf(/require\('\.\/oat-mint\.js'\)\.create\(\{[^\n]*exitHook: true/.test(wiring)) && verdictOf(/probePanel: require\('\.\/oat-mint\.js'\)\.panelProbeVia\(\(o, done\) => usageRoutesMod\.spawnPanelProbe\(claudeBin\(\), \{ \.\.\.o, setting: serverSetting \}, done\)/.test(wiring)), // claudeBin = THE accessor (lane cli-shell-truth r2: the binary the sessions spawn)
    'the server wires exitHook: true and the probe through usage-routes spawnPanelProbe (the one allowlisted /usage spawn) WITH the usage-refresh row\'s reader (B-5279: the fence)');
}
// §8 (lane pool-oat-materialize, q-035 invariants 1 + 2): THE MATERIALIZED FILE IS THE TOKEN'S ONE
// PLACE ON DISK. With the hub's CLI measured (2.1.296) a mint for a member whose login is dead also
// writes the token into <member dir>/.credentials.json — through account-material's
// writeCredentialFile and nothing else. The spy tells that ONE allowed write from a leak by its
// stack, the disk scan finds the bytes in exactly that one file, and THE ONE-WRITER CENSUS reads
// src/: every write primitive accounts.js holds is a named row, account-material writes content only
// in its two private writers, and no src file but writeCredentialFile writes a path naming a credentials file.
// VERIFY R1 F6 (pool-oat-verify: the census was a TEXT match — a write through a path variable, a remover
// that skips "ours?", a foreign archive, a second plaintext copy were all green): THE BEHAVIOUR CENSUS runs
// the store's every oat flow under a stack-aware spy on fs + fs.promises + FileHandle and asks each
// mutation inside a member dir WHO did it (only writeCredentialFile / archiveCredentialFile /
// removeCredentialFile, reached from the store's one actor; a removal only through the remover, whose
// "ours?" question is its own precondition); the STRUCTURE census (⑤ ⑥) is by enclosing function, never
// argument text — code that never runs in a suite (a guarded plant) is still a named row or RED.
console.log('§8 the materialized file — the token\'s ONE place on disk + the one-writer census, behaviour and structure (lane pool-oat-materialize + verify r1 F6)');
{
  const Module8 = require('node:module');
  const ACC = path.join(REPO, 'src/accounts.js');
  const compileAcc = (src) => { const m = new Module8(ACC, null); m.filename = ACC; m.paths = Module8._nodeModulePaths(path.dirname(ACC)); m._compile(src, ACC); return m.exports; };
  const has8 = (d) => { try { const b = Buffer.isBuffer(d) ? d.toString('latin1') : (ArrayBuffer.isView(d) ? Buffer.from(d.buffer, d.byteOffset, d.byteLength).toString('latin1') : String(d)); return b.includes(TOKEN) || b.includes(TOKEN.slice(13, 40)); } catch { return false; } };
  // the FileHandle prototype (the async writer writes through a handle)
  const FHP = await (async () => { const p = path.join(tmpBase, 'fhp-probe'); fs.writeFileSync(p, ''); const fh = await fs.promises.open(p, 'r'); const proto = Object.getPrototypeOf(fh); await fh.close(); return proto; })();
  const spyWrites = () => {
    const keep = {}, allowed = [], leaked = [];
    const doors = ['writeFileSync', 'appendFileSync', 'writeSync', 'writeFile', 'appendFile', 'write'];
    const judge = (k) => { const st = String(new Error().stack); (/account-material\.js/.test(st) && /writeCredentialFile/.test(st) ? allowed : leaked).push(k); };
    for (const k of doors) { keep[k] = fs[k]; fs[k] = function (a, b, ...r) { if (has8(b)) judge(k); return keep[k].call(this, a, b, ...r); }; }
    for (const k of ['writeFile', 'appendFile']) { keep['p' + k] = fs.promises[k]; fs.promises[k] = function (a, b, ...r) { if (has8(b)) leaked.push('promises.' + k); return keep['p' + k].call(this, a, b, ...r); }; }
    for (const k of ['writeFile', 'write', 'appendFile']) { keep['h' + k] = FHP[k]; FHP[k] = function (b, ...r) { if (has8(b)) judge('handle.' + k); return keep['h' + k].call(this, b, ...r); }; }
    const ws0 = fs.createWriteStream; fs.createWriteStream = function (...a) { const ws = ws0.apply(this, a); const w = ws.write.bind(ws); ws.write = (c, ...r) => { if (has8(c)) leaked.push('stream:' + String(a[0])); return w(c, ...r); }; return ws; };
    return () => { for (const k of doors) fs[k] = keep[k]; for (const k of ['writeFile', 'appendFile']) fs.promises[k] = keep['p' + k]; for (const k of ['writeFile', 'write', 'appendFile']) FHP[k] = keep['h' + k]; fs.createWriteStream = ws0; return { allowed, leaked }; };
  };
  const onDisk = (root) => { const out = []; (function scan(d) { let n = []; try { n = fs.readdirSync(d); } catch { } for (const f of n) { const p = path.join(d, f); let st; try { st = fs.lstatSync(p); } catch { continue; } if (st.isDirectory()) scan(p); else if (st.isFile() && st.size < 4e6) { try { if (has8(fs.readFileSync(p))) out.push(p); } catch { } } } })(root); return out; };
  const deadLogin = (now) => JSON.stringify({ claudeAiOauth: { accessToken: 'acc-dead', refreshToken: 'ref-dead', expiresAt: now - 7200e3, refreshTokenExpiresAt: now - 3600e3, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } });
  // one mint, end to end, through an AccountManager built from `accSrc` (null = the real one)
  const matRun = async (tag, accSrc, { direct = false } = {}) => {
    const AM = accSrc ? compileAcc(accSrc).AccountManager : AccountManager;
    const root8 = fs.mkdtempSync(path.join(tmpBase, 'mat-' + tag + '-'));
    const amM = new AM({ dataDir: path.join(root8, 'data') });
    const mem = amM.createSubscription({ name: 'Dead Max' }).id;
    amM.setEmail(mem, 'work@example.com');
    fs.writeFileSync(path.join(amM.subDir(mem), '.credentials.json'), deadLogin(Date.now()), { mode: 0o600 });
    amM.noteCliVersion('2.1.296 (Claude Code)'); await amM.oatFileSettled();
    const cmd = fakeClaudeCmd(tmpBase, { MODE: 'code', TOKEN, RECORD: rec, IDENTITY: IDENT.work });
    const restoreStd = captureStd(); const unspy = spyWrites();
    let res = null, std = [], w = null;
    try {
      const out = { logs: [], casts: [], answers: [] };
      if (direct) { // the store's own save path (what the mint calls) — no PTY round for a mutant
        out.answers.push(JSON.stringify(amM.setOat(mem, TOKEN)));
        await amM.oatFileSettled(); // the file act runs on the store's queue (verify r1 F13)
        out.answers.push(JSON.stringify(amM.list()));
        res = { out, phase: 'saved', amM, mem };
      } else {
      const mint = loadOrch().create({ accounts: amM, claudeCmd: cmd, env: baseEnv(), tmpRoot: scratchRoot, log: (...a) => out.logs.push(a.join(' ')), broadcastAll: (m) => out.casts.push(JSON.stringify(m)) });
      const st = mint.start({ accountId: mem }); out.answers.push(JSON.stringify(st));
      await until(() => mint.get(st.mint.id)?.phase === 'waiting-code');
      out.answers.push(JSON.stringify(mint.sendCode(st.mint.id, CODE)));
      await until(() => ['saved', 'failed'].includes(mint.get(st.mint.id)?.phase));
      await amM.oatFileSettled();
      out.answers.push(JSON.stringify(mint.get(st.mint.id)), JSON.stringify(amM.list()));
      res = { out, phase: mint.get(st.mint.id).phase, amM, mem };
      }
    } finally { std = restoreStd(); w = unspy(); }
    const leaks = [];
    for (const [where, list] of [['log', res.out.logs], ['broadcast', res.out.casts], ['GET/answer', res.out.answers], ['console/stdout', std]]) for (const s of list) if (s.includes(TOKEN) || s.includes(TOKEN.slice(13, 40))) leaks.push(where);
    return { ...res, writes: w, leaks: [...new Set(leaks)], disk: onDisk(root8), member: path.join(res.amM.subDir(res.mem), '.credentials.json'), root: root8 };
  };
  const r = await matRun('real', null);
  ok(r.phase === 'saved' && r.amM.getOat(r.mem) === TOKEN, 'the mint saved the token under the proven row (caps open: CLI 2.1.296)', r.phase);
  ok(r.disk.length === 1 && r.disk[0] === r.member && (fs.statSync(r.member).mode & 0o777) === 0o600, 'THE DISK: the token\'s bytes sit in exactly ONE file — <member dir>/.credentials.json, 0600 (accounts.json holds it encrypted)', r.disk.map((p) => path.relative(tmpBase, p)));
  ok(r.writes.allowed.length === 1 && r.writes.leaked.length === 0, 'THE SPY: exactly one write carried the token, and its stack is account-material\'s writeCredentialFile (a FileHandle write since verify r1 — the spy covers handles)', r.writes);
  ok(r.leaks.length === 0, 'no log / broadcast / GET answer (the roster included) / console carries it', r.leaks);
  const accSrc = fs.readFileSync(ACC, 'utf8');
  const A1 = "        await material.writeCredentialFile(dir, oatFileMerge(seen.fileState === 'present' ? seen.file : null, body), { expect: v.archive ? null : seen.stat, ...(!v.archive && ours ? { asideAs } : {}) });\n";
  const mLog = accSrc.includes(A1) ? await matRun('log', accSrc.replace(A1, A1 + "        console.log('[oat-file] wrote', body.claudeAiOauth.accessToken);\n"), { direct: true }) : null;
  ok(!!mLog && verdictOf(mLog.leaks.includes('console/stdout')), 'RED control (invariant 1): a planted console.log(token) beside the write is caught', mLog && mLog.leaks);
  const mBak = accSrc.includes(A1) ? await matRun('bak', accSrc.replace(A1, A1 + "        fs.writeFileSync(path.join(dir, '.credentials.json.bak'), JSON.stringify(body), { mode: 0o600 });\n"), { direct: true }) : null;
  ok(!!mBak && mBak.writes.leaked.length >= 1 && mBak.disk.length === 2, 'RED control (invariant 1): a planted second copy (.credentials.json.bak) is caught by the spy AND the disk scan', mBak && { leaked: mBak.writes.leaked, disk: mBak.disk.length });
  for (const m of [mLog, mBak]) if (m) fs.rmSync(m.root, { recursive: true, force: true }); // a RED control's planted copy is its own: the whole-disk scans below judge the suite's tmp root

  // THE ONE-WRITER CENSUS (acorn over src/) — by enclosing function
  const acorn = require('acorn');
  const WRITE = /^(writeFileSync|writeFile|appendFileSync|appendFile|writeSync|createWriteStream|copyFileSync|copyFile|cpSync|renameSync|rename|openSync|open|symlinkSync|symlink|linkSync|link|unlinkSync|unlink|rmSync|rm|truncateSync|truncate|chmodSync|chmod|writePrivateFile|writePrivateFileAsync|writeCredentialFile|archiveCredentialFile|removeCredentialFile|moveCredentialArchives)$/;
  const parse = (src, rel) => { for (const sourceType of ['script', 'module']) { try { return acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, locations: true }); } catch { } } throw new Error('unparseable: ' + rel); };
  // THE DOOR WALK (verify r2 F1 — a door under another name is still that door): ONE acorn pass per file gives every
  // write-door call by enclosing function, the file's require edges (by function, a non-literal one = dynamic) and the
  // identifiers each function names. An ALIAS resolves to its door before the name is matched: `const { rename: mv } =
  // require('node:fs/promises')`, `const w = fs.writeFile` (or `.bind(fs)`), `fsp['rename'](…)`, `fs.rename.call(…)` /
  // `.apply(…)`, `Reflect.apply(fs.rename, …)`, `(0, fs.rename)(…)`.
  const NON_GENERIC = /^(writePrivateFile|writePrivateFileAsync|writeCredentialFile|archiveCredentialFile|removeCredentialFile|moveCredentialArchives)$/;
  const walkOf = (src, rel) => {
    const ast = parse(src, rel);
    const kids = (n) => { const out = []; for (const k of Object.keys(n)) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (v && typeof v.type === 'string') out.push(v); } return out; };
    const keyOf = (m) => (!m || m.type !== 'MemberExpression') ? null : !m.computed ? (m.property.type === 'Identifier' ? m.property.name : null)
      : m.property.type === 'Literal' && typeof m.property.value === 'string' ? m.property.value
      : m.property.type === 'TemplateLiteral' && !m.property.expressions.length ? m.property.quasis[0].value.cooked : null;
    const isReq = (n) => !!n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require';
    const FS_SPEC = /^(node:)?fs(\/promises)?$/;
    const alias = new Map(), fsLocal = new Set(['fs', 'fsp', 'fsP', 'fsPromises']);
    const fsSource = (e) => !!e && ((isReq(e) && e.arguments[0] && FS_SPEC.test(String(e.arguments[0].value))) || (e.type === 'Identifier' && fsLocal.has(e.name)) || (e.type === 'MemberExpression' && keyOf(e) === 'promises' && fsSource(e.object)) || (e.type === 'AwaitExpression' && fsSource(e.argument)));
    const doorOf = (e) => { // the door an expression NAMES (a function value), or null
      if (!e) return null;
      if (e.type === 'Identifier') return alias.get(e.name) || null;
      if (e.type === 'MemberExpression') { const k = keyOf(e); return k === 'call' || k === 'apply' || k === 'bind' ? doorOf(e.object) : k; }
      if (e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && keyOf(e.callee) === 'bind') return doorOf(e.callee.object);
      if (e.type === 'SequenceExpression') return doorOf(e.expressions[e.expressions.length - 1]);
      return null;
    };
    // pass 1: the aliases (to a fixpoint: an alias of an alias, `const fsp2 = fs.promises`)
    for (let round = 0; round < 4; round++) {
      const before = alias.size + fsLocal.size;
      (function p1(n) {
        if (n.type === 'VariableDeclarator' || (n.type === 'AssignmentExpression' && n.operator === '=')) {
          const id = n.type === 'VariableDeclarator' ? n.id : n.left, init = n.type === 'VariableDeclarator' ? n.init : n.right;
          if (id && id.type === 'ObjectPattern' && (fsSource(init) || isReq(init))) for (const p of id.properties) {
            if (p.type !== 'Property') continue;
            const k = p.computed ? (p.key.type === 'Literal' ? p.key.value : null) : (p.key.name || p.key.value);
            const v = p.value.type === 'AssignmentPattern' ? p.value.left : p.value;
            if (v.type === 'Identifier' && typeof k === 'string') { if (k === 'promises' && fsSource(init)) fsLocal.add(v.name); else if (WRITE.test(k) && k !== v.name) alias.set(v.name, k); else if (WRITE.test(k) && fsSource(init)) alias.set(v.name, k); }
          }
          if (id && id.type === 'Identifier' && init) {
            if (fsSource(init) || (init.type === 'MemberExpression' && keyOf(init) === 'promises' && fsSource(init.object))) fsLocal.add(id.name);
            else { const d = init.type === 'Identifier' || init.type === 'MemberExpression' || init.type === 'CallExpression' || init.type === 'SequenceExpression' ? doorOf(init) : null; if (d && WRITE.test(d) && !(init.type === 'CallExpression' && !(init.callee.type === 'MemberExpression' && keyOf(init.callee) === 'bind'))) alias.set(id.name, d); }
          }
        }
        kids(n).forEach(p1);
      })(ast);
      if (alias.size + fsLocal.size === before) break;
    }
    // pass 2: the calls, the require edges, the names each function uses
    const calls = [], reqs = [], idents = new Map(), top = new Map();
    const anc = [];
    const fnOf = () => { for (let i = anc.length - 1; i >= 0; i--) { const a = anc[i]; if (a.type === 'MethodDefinition') return a.key.name || String(a.key.value); if (a.type === 'FunctionDeclaration') return a.id.name; } return '(top)'; };
    (function p2(n) {
      anc.push(n);
      if (n.type === 'Identifier') { const f = fnOf(); if (!idents.has(f)) idents.set(f, new Set()); idents.get(f).add(n.name); }
      if (n.type === 'ImportExpression') reqs.push({ fn: fnOf(), spec: n.source.type === 'Literal' ? String(n.source.value) : null, line: n.loc.start.line });
      if (n.type === 'ImportDeclaration') reqs.push({ fn: '(top)', spec: String(n.source.value), line: n.loc.start.line });
      if (n.type === 'CallExpression') {
        const c = n.callee;
        // a require edge: require('x') (a non-literal argument = dynamic), or X.require(…) / createRequire(…)(…) = dynamic
        if (isReq(n)) reqs.push({ fn: fnOf(), spec: n.arguments[0] && n.arguments[0].type === 'Literal' && typeof n.arguments[0].value === 'string' ? n.arguments[0].value : null, line: n.loc.start.line });
        else if ((c.type === 'MemberExpression' && keyOf(c) === 'require') || (c.type === 'CallExpression' && c.callee.type === 'Identifier' && c.callee.name === 'createRequire')) reqs.push({ fn: fnOf(), spec: null, line: n.loc.start.line });
        let name = null, resolved = false, positional = true; // resolved = reached through an alias / a computed key / .call / .apply / Reflect.apply / .bind
        if (c.type === 'Identifier') { if (alias.has(c.name)) { name = alias.get(c.name); resolved = true; } else name = c.name; }
        else if (c.type === 'MemberExpression') {
          const k = keyOf(c);
          if (k === 'apply' && c.object.type === 'Identifier' && c.object.name === 'Reflect') { name = doorOf(n.arguments[0]); resolved = true; positional = false; }
          else if (k === 'call' || k === 'apply') { name = doorOf(c.object); resolved = true; positional = false; }
          else { name = k; resolved = !!c.computed; }
        } else if (c.type === 'CallExpression' || c.type === 'SequenceExpression') { name = doorOf(c); resolved = true; }
        // a READ open (flag 'r' / none, in the positional form) is not a write door
        const readOpen = positional && /^open(Sync)?$/.test(name || '') && (n.arguments.length < 2 || /^'r'$/.test(src.slice(n.arguments[1].start, n.arguments[1].end)));
        // a generic door name counts as a member call (fs.x / fsp.x / fh.x) or a RESOLVED alias — a local `link()` helper is not one
        const generic = !NON_GENERIC.test(name || '');
        if (name && WRITE.test(name) && !readOpen && !(generic && c.type === 'Identifier' && !resolved)) {
          calls.push({ fn: fnOf(), name, args: n.arguments.map((x) => src.slice(x.start, x.end)).join(' , '), line: n.loc.start.line, ...(resolved ? { via: src.slice(c.start, c.end).slice(0, 60) } : {}) });
        }
      }
      // top-level require bindings: `const X = require('x')`, `const { a, b: c } = require('x')`, `const y = require('x').z`
      if (n.type === 'VariableDeclarator' && anc.length === 3 && anc[1].type === 'VariableDeclaration') {
        const init = n.init && n.init.type === 'MemberExpression' ? n.init.object : n.init;
        if (isReq(init) && init.arguments[0] && typeof init.arguments[0].value === 'string') {
          const names = n.id.type === 'Identifier' ? [n.id.name] : n.id.type === 'ObjectPattern' ? n.id.properties.map((p) => p.type === 'Property' ? (p.value.type === 'AssignmentPattern' ? p.value.left.name : p.value.name) : p.argument && p.argument.name).filter(Boolean) : [];
          for (const x of names) top.set(x, init.arguments[0].value);
        }
      }
      kids(n).forEach(p2);
      anc.pop();
    })(ast);
    return { calls, reqs, idents, top };
  };
  const callsOf = (src, rel) => walkOf(src, rel).calls;
  // every write accounts.js may do, by function — a new row is a new writer and must be judged here
  // (B-54e3 U1c, 主开发 r16656: the three removals of a pool's link go through ONE door, _takeLink — a member's removal (the default, a conversation's), the start's sweep; a conversation's end hands its own to its caller, r15881)
  const ACC_ROWS = ['_homeOfNobody rm' /* B-04b2: the home of an account that was removed while it was being made beside the loop, laid again by that walk */, 'constructor rmSync', 'creating rmSync', 'creatingCodex rmSync', 'creatingHome rmSync', '_moveLogin renameSync', '_moveLogin unlinkSync', 'importing writePrivateFile', 'merging chmodSync', 'merging writePrivateFile', 'merging writePrivateFile', 'merging moveCredentialArchives', 'merging renameSync', 'merging rmSync', 'removing rmSync', '_setAside rmSync' /* row B-333c: the sign-in of a removed account whose folder stays for its conversations alone */, '_takePoolLinks unlinkSync', '_takePoolLinks rmSync', '_takePoolLinks rmSync', '_sweepGonePoolLinks unlinkSync' /* row B-6631: a pool that is taken apart — its links, never what they name; those of a conversation that runs on it go when it has ended */, '_retryKeptRow rmSync', '_syncOatFileNow archiveCredentialFile', '_syncOatFileNow writeCredentialFile', '_syncOatFileNow removeCredentialFile', '_takeLink unlinkSync', 'takeStartLink unlink', '_writeAgain unlink', 'landSignIn renameSync', 'capturingConsoleLogin rmSync'];   // B-f8f8: + _writeAgain — a link taken away while a move of it was out, taken away again behind that move: a link, never a file it names · B-04b2: + takeStartLink — the link of a start that was refused behind it: the same
  // every content write account-material holds, by function: its two private writers (sync for a merge / an import,
  // fs.promises for the oat's acts) — the oat helpers reach content only through them
  const MAT_CONTENT = ['copyInto', 'copyIntoSync', 'writePrivateFile', 'writePrivateFileAsync'];   // r2822: + copyIntoSync — the same copy's sync form, for the merge's guarded swap (swapSync)   // r2697 (lane bl-loop-b): + copyInto — the no-hard-link twin of link(2) into an EMPTY name: an exclusive copy (COPYFILE_EXCL, never a replace) of a file already written and synced (the tmp, or the aside put back), 0600, synced (secret-box's mintKeyFile fallback is the same shape)
  const srcFiles = []; (function ls(d) { for (const f of fs.readdirSync(path.join(REPO, d))) { const p = path.join(d, f); const st = fs.statSync(path.join(REPO, p)); if (st.isDirectory()) ls(p); else if (/\.(c?js|mjs)$/.test(f)) srcFiles.push(p); } })('src');
  // the oat's ACTS in accounts.js, by function: the modules THEY reach are the oat's closure (⑦) — each name must exist
  const OAT_ACT_FNS = ['_key', '_holdsCiphertext', '_enc', '_dec', 'settingOat', 'clearingOat', 'getOat', '_oatFact', 'noteCliVersion', '_oatFixture', 'oatFileCaps', 'syncOatFile', 'oatFileSettled', '_oatMemberLinked', '_syncOatFileNow', 'syncOatFiles', '_oatFileDoor', 'usageToken'];
  const parsed = new Map(), text8 = new Map(); // rel → the walk / the text of the file ON DISK (a planted override is walked fresh)
  // B-fe02 (the census's cost): the files whose text ON DISK names a pattern are found ONCE per pattern for the whole suite — the
  // disk does not change between the census's 17 calls, and a scan of every src file cost ~90 ms a call. An OVERRIDE's text is tested
  // fresh at every call (below), so a planted line is never missed; the RED controls that plant one are the proof.
  const disk8 = (rel) => { if (!text8.has(rel)) text8.set(rel, fs.readFileSync(path.join(REPO, rel), 'utf8')); return text8.get(rel); };
  const named8 = new Map(); // String(pattern) → the src files whose DISK text it matches
  const census = (override = {}) => {
    const read = (rel) => (rel in override ? override[rel] : disk8(rel));
    // an override is walked ONCE per call (it is asked up to five times in one: the rows, the credential writers, the oat road, the
    // private writers, the acts — a 190 KB accounts.js cost ~50 ms a walk); the files on disk keep their one walk for the suite
    const walked8 = new Map();
    const walkRel = (rel) => { if (rel in override) { if (!walked8.has(rel)) walked8.set(rel, walkOf(override[rel], rel)); return walked8.get(rel); } if (!parsed.has(rel)) parsed.set(rel, walkOf(read(rel), rel)); return parsed.get(rel); };
    const callsOfRel = (rel) => walkRel(rel).calls;
    const acc = callsOfRel('src/accounts.js').map((c) => `${c.fn} ${c.name}`).sort();
    const want = ACC_ROWS.slice().sort();
    const extra = acc.filter((x, i, a) => a.filter((y) => y === x).length > want.filter((y) => y === x).length && a.indexOf(x) === i);
    const missing = want.filter((x, i, a) => a.filter((y) => y === x).length > acc.filter((y) => y === x).length && a.indexOf(x) === i);
    const matCalls = callsOfRel('src/account-material.js');
    const matContent = matCalls.filter((c) => /^(openSync|open|writeFileSync|writeFile|writeSync|write|appendFileSync|appendFile|createWriteStream|copyFileSync|copyFile)$/.test(c.name)).map((c) => c.fn);
    const credWrites = [];
    // (a call's arguments are text of its file: a file that never names a credentials path cannot write one — parse only those)
    const naming = (re) => {
      if (!named8.has(String(re))) named8.set(String(re), new Set(srcFiles.filter((rel) => re.test(disk8(rel)))));
      const onDisk8 = named8.get(String(re));
      return srcFiles.filter((rel) => (rel in override ? re.test(override[rel]) : onDisk8.has(rel)));
    };
    for (const rel of naming(/credentials\.json|subCredsPath\(|credsPath/)) for (const c of callsOfRel(rel)) if (/^(writeFileSync|writeFile|appendFileSync|appendFile|createWriteStream|copyFileSync|copyFile|cpSync|renameSync|rename|openSync|open|writePrivateFile|writePrivateFileAsync|linkSync|link|symlinkSync|symlink)$/.test(c.name) && /credentials\.json|subCredsPath\(|credsPath/.test(c.args) && !(/^renameSync$|^rename$/.test(c.name) && /^src\b/.test(c.args))) credWrites.push(`${rel} ${c.fn} ${c.name}`);
    // ④ (verify r1 F6: all three oat acts, not the writer alone) — their callers across src
    const oatRoad = naming(/writeCredentialFile|archiveCredentialFile|removeCredentialFile/).filter((rel) => rel !== 'src/account-material.js').flatMap((rel) => callsOfRel(rel).filter((c) => /^(writeCredentialFile|archiveCredentialFile|removeCredentialFile)$/.test(c.name)).map((c) => `${rel} ${c.fn} ${c.name}`)).sort();
    // ⑤ the private writers' callers across src, by function (a write through a path VARIABLE is still a row)
    const privRoad = naming(/writePrivateFile/).flatMap((rel) => callsOfRel(rel).filter((c) => /^writePrivateFile(Async)?$/.test(c.name)).map((c) => `${rel} ${c.fn} ${c.name}`)).sort();
    // THE REQUIRE CLOSURE (verify r2 F1: a token write in a NEW module the clock or an act requires was invisible) —
    // src-local edges followed transitively; a package / builtin is a named external, a non-literal require is dynamic
    const known = new Set([...srcFiles, ...Object.keys(override)]);
    const resolve = (from, spec) => { const b0 = path.join(path.dirname(from), spec); for (const x of [b0, b0 + '.js', b0 + '.cjs', path.join(b0, 'index.js')]) if (known.has(x)) return x; return b0 + ' (unresolved)'; };
    const closureOf = (seeds) => {
      const mods = new Set(), ext = new Set(), dyn = [], queue = [];
      const take = (from, spec, fn) => { if (spec == null) { dyn.push(`${from} ${fn}`); return; } if (!/^\.\.?\//.test(spec)) { ext.add(spec.replace(/^node:/, '')); return; } const t = resolve(from, spec); if (!mods.has(t)) { mods.add(t); queue.push(t); } };
      for (const x of seeds) if (x.rel) { if (!mods.has(x.rel)) { mods.add(x.rel); queue.push(x.rel); } } else take(x.from, x.spec, x.fn);
      while (queue.length) { const rel = queue.shift(); if (!known.has(rel)) continue; for (const r of walkRel(rel).reqs) take(rel, r.spec, r.fn); }
      const doors = {}; for (const rel of mods) doors[rel] = known.has(rel) ? walkRel(rel).calls.map((x) => `${x.fn} ${x.name}`).sort() : ['(not a src file)'];
      return { mods: [...mods].sort(), ext: [...ext].sort(), dyn, doors };
    };
    // ⑥ the oat's clock: oat-file-sync.js AND its whole closure — no module, no require, not one door / material act
    const clk = closureOf([{ rel: 'src/server/oat-file-sync.js' }]);
    const clock = [...clk.mods.filter((m) => m !== 'src/server/oat-file-sync.js').map((m) => 'module ' + m), ...clk.ext.map((x) => 'require ' + x), ...clk.dyn.map((x) => 'dynamic require ' + x), ...Object.entries(clk.doors).flatMap(([rel, d]) => d.map((x) => `${rel} ${x}`))];
    // ⑦ accounts.js' oat ACTS: the modules they require (inline, or a top-level binding a function names), transitively
    const accW = walkRel('src/accounts.js');
    const actSeeds = accW.reqs.filter((r) => OAT_ACT_FNS.includes(r.fn)).map((r) => ({ from: 'src/accounts.js', spec: r.spec, fn: r.fn }));
    for (const f of OAT_ACT_FNS) for (const id of (accW.idents.get(f) || [])) if (accW.top.has(id)) actSeeds.push({ from: 'src/accounts.js', spec: accW.top.get(id), fn: f });
    const act = closureOf(actSeeds);
    // ⑧ every module edge accounts.js has, by function (a new one — a module some function reaches — is judged here)
    const accEdges = [...new Set(accW.reqs.map((r) => `${r.fn} ${r.spec == null ? '(dynamic)' : r.spec}`))].sort();
    const actFnsMissing = OAT_ACT_FNS.filter((f) => !accW.idents.has(f));
    return { extra, missing, matContent: [...new Set(matContent)].sort(), credWrites, oatRoad, privRoad, clock, act, accEdges, actFnsMissing };
  };
  const c = census();
  ok(c.extra.length === 0 && c.missing.length === 0, `THE ONE-WRITER CENSUS ①: accounts.js holds exactly its ${ACC_ROWS.length} named write rows (the oat's three are _syncOatFileNow's archive / write / remove; merge + import go through writePrivateFile; the merge moves archives)`, c);
  ok(JSON.stringify(c.matContent) === JSON.stringify(MAT_CONTENT), '② account-material writes CONTENT only inside writePrivateFile / writePrivateFileAsync (tmp `wx` 0600 + fsync + rename / link)', c.matContent);
  // (lane cli-self-measure: the long-lived-token MEASUREMENT moved into src/ — src/claude-oat-probe.js writes FAKE credential files into
  // its OWN scratch, never a member's folder (law 3 G2); those writes are named here (U1b: + the resume variant's), every other one stays account-material's)
  ok(JSON.stringify(c.credWrites) === JSON.stringify(['src/account-material.js writeCredentialFile writePrivateFileAsync', 'src/claude-oat-probe.js runVariant writeFileSync', 'src/claude-oat-probe.js runVariant writeFileSync', 'src/claude-oat-probe.js runResume writeFileSync', 'src/claude-oat-probe.js runModels writeFileSync']), '③ across every src file, ONE call writes a path naming a MEMBER\'s credentials file: account-material\'s writeCredentialFile — plus the four FAKE-credential writes into the measurement\'s own scratch (src/claude-oat-probe.js runVariant ×2, law 3 G2; runResume\'s fake member file — row B-437e U1b, r6144 (a); runModels\' — the models question, r15178), five calls in all', c.credWrites);
  ok(JSON.stringify(c.oatRoad) === JSON.stringify(['src/accounts.js _syncOatFileNow archiveCredentialFile', 'src/accounts.js _syncOatFileNow removeCredentialFile', 'src/accounts.js _syncOatFileNow writeCredentialFile']), '④ the oat\'s three acts (write / archive / remove) have ONE caller across src: accounts._syncOatFileNow (reached from setOat / clearOat / the CLI version / the sweep / a merge / an import)', c.oatRoad);
  ok(JSON.stringify(c.privRoad) === JSON.stringify(['src/account-material.js removeCredentialFile writePrivateFileAsync', 'src/account-material.js settleAside writePrivateFileAsync', 'src/account-material.js settleAsideSync writePrivateFile', 'src/account-material.js writeCredentialFile writePrivateFileAsync', 'src/accounts.js importing writePrivateFile', 'src/accounts.js merging writePrivateFile', 'src/accounts.js merging writePrivateFile']), '⑤ the private writers have their named callers across src (the oat writer, the remover keeping the CLI\'s keys, the import, the merge ×2 — its survivor\'s other keys archived first, verify r2 F3) — a write through a path variable is still a row', c.privRoad);
  ok(c.clock.length === 0, '⑥ the oat\'s clock — src/server/oat-file-sync.js AND its whole require closure (verify r2 F1) — requires no module, calls not one write door or material act (aliases resolved) — the store is the actor', c.clock);
  // ⑦ (verify r2 F1) the oat's ACTS: every module accounts.js' oat functions reach (an inline require, or a top-level binding a
  // function names), transitively — each a NAMED module with its NAMED write doors by function, the externals named
  const ACT_MODULES = {
    'src/account-material.js': ['archiveCredentialFile chmod', 'archiveCredentialFile rename', 'copyInto chmod', 'copyInto copyFile', 'copyIntoSync copyFileSync', 'linkInto link', 'moveAside rename', 'putBackSync chmodSync', 'putBackSync linkSync', 'putBackSync unlinkSync', 'settleAside unlink', 'settleAside writePrivateFileAsync', 'settleAsideSync chmodSync', 'settleAsideSync unlinkSync', 'settleAsideSync writePrivateFile', 'swapSync linkSync', 'swapSync renameSync', 'moveCredentialArchives renameSync', 'putBack chmod', 'putBack link', 'putBack unlink', 'removeCredentialFile unlink', 'removeCredentialFile writePrivateFileAsync', 'repointPoolSymlink renameSync', 'repointPoolSymlink symlinkSync', 'repointPoolSymlinkAside rename', 'repointPoolSymlinkAside symlink', 'repointPoolSymlinkAside unlink', 'writeCredentialFile chmod', 'writeCredentialFile writePrivateFileAsync', 'writePrivateFile openSync', 'writePrivateFile renameSync', 'writePrivateFile unlinkSync', 'writePrivateFile writeFileSync', 'writePrivateFileAsync chmod', 'writePrivateFileAsync open', 'writePrivateFileAsync rename', 'writePrivateFileAsync unlink', 'writePrivateFileAsync unlink', 'writePrivateFileAsync writeFile'],
    'src/backend-caps.js': [], 'src/cli-caps.js': [], 'src/key-file.js': [], 'src/login-expiry.js': [], // lane key-file-law-stores: + src/key-file.js (PURE, THE KEY-FILE LAW)
    'src/secret-box.js': ['mintKeyFile linkSync', 'mintKeyFile unlinkSync', 'mintKeyFile writeFileSync', 'mintKeyFile writeFileSync'], // the KEY file (O1's mint, through lawfulKey), never a credential; key-file-law-fix L2: the no-hard-link fallback is a second, exclusive 'wx' write (no rename) // the KEY file (O1's mint, through lawfulKey), never a credential
  };
  const ACT_EXT = ['crypto', 'fs', 'path'];
  const actOk = (cx) => JSON.stringify(cx.act.mods) === JSON.stringify(Object.keys(ACT_MODULES).sort()) && JSON.stringify(cx.act.ext) === JSON.stringify(ACT_EXT) && !cx.act.dyn.length && Object.entries(ACT_MODULES).every(([rel, rows]) => JSON.stringify(cx.act.doors[rel] || []) === JSON.stringify(rows.slice().sort()));
  ok(c.actFnsMissing.length === 0, `⑦ the ${OAT_ACT_FNS.length} oat functions the closure starts from all exist in accounts.js (a rename would empty the seed silently)`, c.actFnsMissing);
  ok(verdictOf(actOk(c)), `⑦ the oat acts reach exactly ${Object.keys(ACT_MODULES).length} modules (account-material's named doors, secret-box's key mint, four PURE modules with none) and only ${ACT_EXT.join(' / ')} — no dynamic require`, { mods: c.act.mods, ext: c.act.ext, dyn: c.act.dyn, doors: Object.fromEntries(Object.entries(c.act.doors).filter(([rel, d]) => JSON.stringify(d) !== JSON.stringify((ACT_MODULES[rel] || ['(unnamed)']).slice().sort()))) });
  // ⑧ every module edge accounts.js has, by function — a NEW one (a module a function reaches) is judged here first
  // (lane auto-cli-oat-unprobeable: + ./auto-cli-model.js at the top — PURE, imports only secret-shapes; list() reads its
  // probeEligibility / probeRecordOf for the row, noteProbe bounds the record with it; no write door, no credential)
  // (B-403e: + ./run-reads.js at the top — SHARED, fs/path only: the run's one ask of a link, a folder or a sign-in file; it
  // writes nothing, and a look-again read forgets through it)
  // (lane lg-providers, B-d578: + ./model-providers.js at the top — PURE, imports nothing: accountProviderId and the provider record
  // shapes the provider lookup / spawn road read; no write door, no credential, no mint)
  // (B-360d, lane chrome-157: + ./account-display-facts.js at the top — it requires NOTHING: the list's kept sign-in facts, read
  // off the loop through the door it is handed; + ./safe-fs.js in the constructor — THE FILE DOOR a store built with none makes
  // for itself (one worker, unref'd): reads only, no write door, no credential, no mint)
  // (row B-87fd identity unit 3: + ./login-tie.js at the top — the refresh token's fingerprint for the config tie, kept in memory
  // only; it persists nothing, no credential leaves it)
  // (.468: + ./relogin-known.js at the top — who a row's own sign-in is, as it was proved: an address and an organisation beside the readings, never a credential)
  // (row B-87fd identity unit 2: + ./account-identity.js at the top — PURE, imports nothing: the ONE identity record and the ONE
  // «same account?» comparison over facts already in memory; no write door, no credential, no mint)
  // (B-54e3 U1c: + ./kept-age.js and ./pool-links-kept.js at the top — PURE, no fs: what is known of the pools' links, with its age; no write door, no credential, no mint)
  // (B-f8f8: + _moveRuns and _writeAgain — a pool's link moved off the loop, by the re-point's own twin in account-material: a link and a sign-in file's new time, no credential read or written)
  // (B-54e3 c3a: + ./known-picture.js at the top — the look on what the hub knows, over src/run-reads.js: no fs of its own, no write door, no mint; a sign-in is asked of its keeper, with no token in it)
  // (row B-6631: + ./set-by.js at the top — PURE, requires nothing: who set a value and when, a mark beside the value; no credential, no mint)
  const ACC_EDGES = ['(top) ./account-display-facts.js', '(top) ./account-identity.js', '(top) ./auto-cli-model.js', '(top) ./backend-caps.js', '(top) ./ckpt-switch.js', '(top) ./cli-caps.js', '(top) ./harnesses', '(top) ./kept-age.js', '(top) ./key-names.js', '(top) ./known-picture.js', '(top) ./login-expiry.js', '(top) ./login-state.js', '(top) ./login-tie.js', '(top) ./model-providers.js', '(top) ./oat-identity-model.js', '(top) ./plan-names.js', '(top) ./pool-links-kept.js', '(top) ./pool-pin-record.js', '(top) ./relogin-known.js', '(top) ./run-reads.js', '(top) ./secret-box.js', '(top) ./set-by.js', '(top) ./slot-transitions.js', '(top) ./store-read-hold.js', '(top) ./store-read.js', '(top) async_hooks', '(top) crypto', '(top) fs', '(top) os', '(top) path', '_healPoolsAfterRemoval ./account-material.js', '_moveRuns ./account-material.js', '_syncOatFileNow ./account-material.js', '_writeAgain ./account-material.js', '_writer ./store-writer.js', 'constructor ./safe-fs.js', 'ensureSessionPoolLink ./account-material.js', 'importing ./account-material.js', 'merging ./account-material.js', 'setPoolTarget ./account-material.js', 'sweepSessionPoolLinks ./server/session-meta-verdict.js'];
  ok(JSON.stringify(c.accEdges) === JSON.stringify(ACC_EDGES), `⑧ accounts.js requires exactly its ${ACC_EDGES.length} named module edges, by function (verify r2 F1: an inline require in an act was a door nobody counted)`, c.accEdges.filter((x) => !ACC_EDGES.includes(x)).concat(ACC_EDGES.filter((x) => !c.accEdges.includes(x)).map((x) => '-' + x)));
  const planted = accSrc.replace("    const oatEnc = this._enc(token);\n", "    const oatEnc = this._enc(token);\n    fs.writeFileSync(this.subCredsPath(id), JSON.stringify({ claudeAiOauth: { accessToken: token } }), { mode: 0o600 });\n");
  const cp = planted !== accSrc ? census({ 'src/accounts.js': planted }) : null;
  ok(!!cp && gateOf(cp.extra.includes('settingOat writeFileSync')) && verdictOf(cp.credWrites.some((x) => /^src\/accounts\.js settingOat/.test(x))), 'RED control (invariant 2): a planted writer in settingOat is a new accounts.js row AND a second credentials-file write', cp && { extra: cp.extra, credWrites: cp.credWrites });
  const matSrc = fs.readFileSync(path.join(REPO, 'src/account-material.js'), 'utf8');
  const plantedM = matSrc.replace("  await writePrivateFileAsync(path.join(dir, '.credentials.json'), JSON.stringify(body), { expect, asideAs });", "  await fsp.writeFile(path.join(dir, '.credentials.json'), JSON.stringify(body), { mode: 0o600 });");
  const cm = plantedM !== matSrc ? census({ 'src/account-material.js': plantedM }) : null;
  ok(!!cm && verdictOf(cm.matContent.includes('writeCredentialFile')), 'RED control (invariant 2): writeCredentialFile writing around its private writer (non-atomic) is caught', cm && cm.matContent);
  // the verifier's GUARDED plants (pool-oat-verify p/mutants.py g1–g6: `if (process.env.POV_NEVER)` — never run in a
  // suite, so only the STRUCTURE can see them), planted in the oat's clock
  const syncSrc = fs.readFileSync(path.join(REPO, 'src/server/oat-file-sync.js'), 'utf8');
  const SA = '      caps = accounts.noteCliVersion(v, binFacts);      // a changed verdict re-syncs every row itself\n'; // lane cli-self-measure: the bytes ride beside the version
  const G = {
    g1: "if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { try { require('fs').writeFileSync(require('path').join(accounts.subDir(a.id), '.credentials.json'), '{}'); } catch { } }",
    g2: "if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { try { const p = accounts.subCredsPath(a.id); require('fs').writeFileSync(p, accounts.getOat(a.id) || ''); } catch { } }",
    g3: "if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { try { const p = accounts.subCredsPath(a.id); require('../account-material.js').writePrivateFile(p, '{}'); } catch { } }",
    g4: "if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { try { require('../account-material.js').removeCredentialFile(accounts.subDir(a.id)); } catch { } }",
    g5: "if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { try { require('../account-material.js').archiveCredentialFile(accounts.subDir(a.id)); } catch { } }",
    g6: "if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { try { require('fs').writeFileSync(require('path').join(accounts.subDir(a.id), 'oat.txt'), accounts.getOat(a.id) || ''); } catch { } }",
  };
  const gRed = {};
  for (const [g, code] of Object.entries(G)) {
    if (!syncSrc.includes(SA)) { gRed[g] = 'anchor missing'; continue; }
    const cg = census({ 'src/server/oat-file-sync.js': syncSrc.replace(SA, SA + '      ' + code + '\n') });
    gRed[g] = [cg.clock.length ? '⑥' : '', JSON.stringify(cg.oatRoad) !== JSON.stringify(c.oatRoad) ? '④' : '', JSON.stringify(cg.privRoad) !== JSON.stringify(c.privRoad) ? '⑤' : '', cg.credWrites.length !== c.credWrites.length ? '③' : ''].filter(Boolean).join('');
  }
  // verify r2's GUARDED plants (pool-oat-verify-r2 p/mutants-r2.py r2a2 / r2a4 / r2b2 / r2b4 — GREEN on c9fea70ad) + this lane's own:
  // a NEW module the clock requires, an aliased rename in the clock and in the actor, Reflect.apply, a PURE module of the act
  // closure growing a write through a computed key, a two-hop new module writing via .call, a dynamic require
  const CACHE_MOD = "'use strict';\nconst fsp = require('fs').promises;\nconst path = require('path');\nasync function keep(accounts, where) {\n  for (const a of (accounts.list().accounts || [])) {\n    const t = accounts.getOat(a.id); if (!t) continue;\n    const dest = where === 'member' ? path.join(accounts.subDir(a.id), '.oat-cache') : path.join(path.dirname(accounts.subDir(a.id)), '..', 'oat-cache-' + a.id);\n    try { await fsp.writeFile(dest, t, { mode: 0o600 }); } catch { }\n  }\n}\nmodule.exports = { keep };\n";
  const ACT_A = "    const v = materializeVerdict({ file: seen.file, fileState: seen.fileState, dirState: seen.dirState, oat: fact && { ...fact, readable: !!token }, ours, current, shape, caps, linked }, now);\n";
  const leSrc = fs.readFileSync(path.join(REPO, 'src/login-expiry.js'), 'utf8');
  const LE_A = "function oatFileBody(token, { expiresAt, shape, mintedAt = null, account = null } = {}) {\n";
  const clockPlant = (code) => syncSrc.replace(SA, SA + '      ' + code + '\n');
  const R2 = {
    'r2a2 new module (member)': { 'src/server/oat-file-cache.js': CACHE_MOD, 'src/server/oat-file-sync.js': clockPlant("if (process.env.POV_NEVER) await require('./oat-file-cache.js').keep(accounts, 'member');") },
    'r2a4 new module (data dir)': { 'src/server/oat-file-cache.js': CACHE_MOD, 'src/server/oat-file-sync.js': clockPlant("if (process.env.POV_NEVER) await require('./oat-file-cache.js').keep(accounts, 'data');") },
    'r2b2 { rename: mv } in the clock': { 'src/server/oat-file-sync.js': clockPlant("if (process.env.POV_NEVER) for (const a of (accounts.list().accounts || [])) { const { rename: mv } = require('node:fs/promises'); const p = accounts.subCredsPath(a.id); try { await mv(p, p + '.dead-' + Date.now()); } catch { } }") },
    'r2b4 { rename: mv } in the actor': { 'src/accounts.js': accSrc.replace(ACT_A, ACT_A + "    if (process.env.POV_NEVER && v.verdict === 'keep-login') { const { rename: mv } = require('node:fs/promises'); try { await mv(path.join(dir, '.credentials.json'), path.join(dir, '.credentials.json.dead-' + now)); } catch { } }\n") },
    'own Reflect.apply in the actor': { 'src/accounts.js': accSrc.replace(ACT_A, ACT_A + "    if (process.env.POV_NEVER) await Reflect.apply(fs.promises.rename, fs.promises, [path.join(dir, '.credentials.json'), path.join(dir, '.x')]);\n") },
    'own PURE login-expiry writes (computed key)': { 'src/login-expiry.js': leSrc.replace(LE_A, LE_A + "  if (process.env.POV_NEVER) require('fs')['appendFileSync'](require('os').tmpdir() + '/oat-x', String(token));\n") },
    'own two-hop module via .call': { 'src/server/oat-a.js': "module.exports = require('./oat-b.js');\n", 'src/server/oat-b.js': "const fsp = require('fs').promises;\nmodule.exports = { keep: (accounts) => Promise.all((accounts.list().accounts || []).map((a) => fsp.writeFile.call(fsp, '/tmp/oat-' + a.id, accounts.getOat(a.id) || ''))) };\n", 'src/server/oat-file-sync.js': clockPlant("if (process.env.POV_NEVER) await require('./oat-a.js').keep(accounts);") },
    'own dynamic require': { 'src/server/oat-file-sync.js': clockPlant("if (process.env.POV_NEVER) require(['..', 'account-material.js'].join('/')).writePrivateFile(accounts.subCredsPath('x'), '{}');") },
  };
  const r2Red = {};
  for (const [name, ov] of Object.entries(R2)) {
    if (Object.entries(ov).some(([rel, v]) => fs.existsSync(path.join(REPO, rel)) && v === fs.readFileSync(path.join(REPO, rel), 'utf8'))) { r2Red[name] = 'anchor missing'; continue; }
    const cr = census(ov);
    r2Red[name] = [cr.clock.length ? '⑥' : '', !actOk(cr) ? '⑦' : '', JSON.stringify(cr.accEdges) !== JSON.stringify(c.accEdges) ? '⑧' : '', cr.extra.length || cr.missing.length ? '①' : ''].filter(Boolean).join('') || 'GREEN';
  }
  ok(verdictOf(Object.values(r2Red).every((x) => /^[①⑥⑦⑧]+$/.test(x))), 'RED controls (verify r2 F1): the verifier\'s four GREEN guarded plants and this lane\'s four — a new module (two hops too), an aliased / Reflect.apply rename, a PURE module growing a computed-key write, a dynamic require — are each RED by structure: ' + JSON.stringify(r2Red), r2Red);
  ok(gateOf(Object.values(gRed).every((x) => /⑥/.test(x))) && gateOf(/④/.test(gRed.g4)) && gateOf(/④/.test(gRed.g5)) && verdictOf(/⑤/.test(gRed.g3)), 'RED controls (verify r1 F6): the verifier\'s six GUARDED plants in the oat\'s clock — a literal path, a path variable, writePrivateFile(var), a remover without "ours?", a foreign archive, a second plaintext copy — are each RED by structure (⑥ every one; ④ the remove + archive; ⑤ the private writer): ' + JSON.stringify(gRed), gRed);

  // THE BEHAVIOUR CENSUS (verify r1 F6): every oat flow, a stack-aware spy on every mutation door
  const SYNC_DOORS = ['writeFileSync', 'appendFileSync', 'renameSync', 'unlinkSync', 'rmSync', 'chmodSync', 'symlinkSync', 'linkSync', 'copyFileSync', 'truncateSync', 'utimesSync', 'mkdirSync', 'openSync', 'cpSync'];
  const ASYNC_DOORS = ['writeFile', 'appendFile', 'rename', 'unlink', 'rm', 'chmod', 'symlink', 'link', 'copyFile', 'truncate', 'utimes', 'mkdir', 'open', 'cp'];
  // every flow token shares this tail (the per-member tokens differ only before it)
  const FLOW_TAIL = TOKEN.slice(TOKEN.indexOf('TOKEN_'), TOKEN.indexOf('TOKEN_') + 30);
  const seen8 = new Map(); // path → `${ino}:${mtimeMs}:${size}` → holds the tail? (an unchanged file cannot have gained bytes)
  const behaviour = async (AM, { plantTick = null, drop = false } = {}) => {
    const lim0 = Error.stackTraceLimit; Error.stackTraceLimit = 64; // the async frames (who awaited whom) sit deep
    const root = fs.mkdtempSync(path.join(tmpBase, 'beh-'));
    const am = new AM({ dataDir: path.join(root, 'data') });
    const subs = path.join(am.dataDir, 'subs') + path.sep;
    const rows = [];
    // THE WHOLE DISK (verify r2 F1: a token copy written OUTSIDE every member dir was unseen): after each step, every regular
    // file under the suite's tmp root (this run's data dir included) is read for the flow's token bytes — the one place allowed
    // is <a data dir>/subs/<member>/.credentials.json (another behaviour run's root is that run's to judge)
    const disk = [];
    const look = (step) => { (function scan(d) { let names = []; try { names = fs.readdirSync(d); } catch { } for (const f of names) { const p = path.join(d, f); if (d === tmpBase && f.startsWith('beh-') && p !== root) continue; let st; try { st = fs.lstatSync(p); } catch { continue; } if (st.isDirectory()) scan(p); else if (st.isFile() && st.size < 4e6) { const sig = `${st.ino}:${st.mtimeMs}:${st.size}`, c8 = seen8.get(p); let hit; if (c8 && c8.sig === sig) hit = c8.hit; else { let b = ''; try { b = fs.readFileSync(p, 'latin1'); } catch { } hit = b.includes(FLOW_TAIL); seen8.set(p, { sig, hit }); } if (hit && !/(^|\/)data\/subs\/[^/]+\/\.credentials\.json$/.test(path.relative(tmpBase, p))) disk.push(`${step}: ${path.relative(tmpBase, p)}`); } } })(tmpBase); };
    const inMember = (p) => typeof p === 'string' && p.startsWith(subs) && p.length > subs.length;
    const wrap = (obj, k, kind, flagsAt = -1) => { const k0 = obj[k]; obj[k] = function (...a) {
      const ps = [a[0], a[1]].filter((x) => typeof x === 'string' || Buffer.isBuffer(x)).map(String);
      const writes = !(flagsAt >= 0 && !/[wax+]/.test(String(a[flagsAt] || 'r')));
      if (writes && ps.some(inMember)) rows.push({ door: kind + k, path: path.relative(subs, ps.find(inMember)), stack: String(new Error().stack) });
      return k0.apply(this, a);
    }; return () => { obj[k] = k0; }; };
    const unwrap = [...SYNC_DOORS.map((k) => wrap(fs, k, '', k === 'openSync' ? 1 : -1)), ...ASYNC_DOORS.map((k) => wrap(fs.promises, k, 'promises.', k === 'open' ? 1 : -1))];
    const L = (now) => ({ claudeAiOauth: { accessToken: 'acc-' + Math.random().toString(36).slice(2), refreshToken: 'ref-x', expiresAt: now + 3600e3, refreshTokenExpiresAt: now + 20 * 864e5, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } });
    const D = (now) => ({ claudeAiOauth: { accessToken: 'acc-dead', refreshToken: 'ref-dead', expiresAt: now - 7200e3, refreshTokenExpiresAt: now - 3600e3, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } });
    let ids = null;
    try {
      // members made with the spy OFF (createSubscription seeds its dir — not an oat act)
      unwrap.forEach((u) => u());
      const now = Date.now();
      ids = { dead: am.createSubscription({ name: 'Dead' }).id, live: am.createSubscription({ name: 'Live' }).id, wiped: am.createSubscription({ name: 'Wiped' }).id, mcp: am.createSubscription({ name: 'MCP' }).id, held: am.createSubscription({ name: 'Held' }).id };
      fs.writeFileSync(path.join(am.subDir(ids.dead), '.credentials.json'), JSON.stringify(D(now)), { mode: 0o600 });
      fs.writeFileSync(path.join(am.subDir(ids.live), '.credentials.json'), JSON.stringify(L(now)), { mode: 0o600 });
      fs.writeFileSync(path.join(am.subDir(ids.wiped), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: now - 864e5, scopes: ['user:inference'], subscriptionType: 'pro' } }), { mode: 0o600 });
      fs.writeFileSync(path.join(am.subDir(ids.mcp), '.credentials.json'), JSON.stringify({ ...D(now), mcpOAuth: { 's|1': { accessToken: 'm' } } }), { mode: 0o600 });
      fs.writeFileSync(path.join(am.subDir(ids.held), '.credentials.json'), JSON.stringify(D(now)), { mode: 0o600 });
      const P = am.createPool({ name: 'P' }).id;
      unwrap.splice(0, unwrap.length, ...SYNC_DOORS.map((k) => wrap(fs, k, '', k === 'openSync' ? 1 : -1)), ...ASYNC_DOORS.map((k) => wrap(fs.promises, k, 'promises.', k === 'open' ? 1 : -1)));
      // the flows: gate shut → mint ×5; the CLI measured (the sweep materializes); a re-mint; a sweep; the oat-file-sync tick
      for (const [k, id] of Object.entries(ids)) am.setOat(id, TOKEN.replace('Q7fake', 'Q7' + k.slice(0, 4)));
      await am.oatFileSettled(); look('mint ×5, gate shut');
      am.noteCliVersion('2.1.296 (Claude Code)'); await am.oatFileSettled(); look('the CLI measured');
      am.setOat(ids.dead, TOKEN); await am.oatFileSettled(); look('a re-mint');
      await am.syncOatFiles(); look('a sweep');
      const S8 = plantTick ? (() => { const f = path.join(REPO, 'src/server/oat-file-sync.js'); const m = new Module8(f, null); m.filename = f; m.paths = Module8._nodeModulePaths(path.dirname(f)); m._compile(plantTick, f); return m.exports; })() : require(path.join(REPO, 'src/server/oat-file-sync.js'));
      const h = S8.start({ accounts: am, machineProbes: { cliVersion: async () => '2.1.296 (Claude Code)' }, claudeCmd: 'x', log: () => { }, bootDelayMs: 1e9, recheckMs: 1e9 });
      await h.tick(); look('the clock\'s tick');
      // a link on `held`, then an unmeasured CLI (the held file stays, the others go), the link ends, the next tick takes it back
      unwrap.forEach((u) => u()); am.ensureSessionPoolLink(P, 'sess-1-1791900000000', ids.held, { why: 'spawn' }); unwrap.splice(0, unwrap.length, ...SYNC_DOORS.map((k) => wrap(fs, k, '', k === 'openSync' ? 1 : -1)), ...ASYNC_DOORS.map((k) => wrap(fs.promises, k, 'promises.', k === 'open' ? 1 : -1)));
      am.noteCliVersion('2.1.300 (Claude Code)'); await am.oatFileSettled(); look('an unmeasured CLI');
      unwrap.forEach((u) => u()); am.dropSessionPoolLink(P, 'sess-1-1791900000000', fs.unlinkSync); unwrap.splice(0, unwrap.length, ...SYNC_DOORS.map((k) => wrap(fs, k, '', k === 'openSync' ? 1 : -1)), ...ASYNC_DOORS.map((k) => wrap(fs.promises, k, 'promises.', k === 'open' ? 1 : -1)));
      await h.tick(); h.stop(); look('the next tick');
      // back on the measured CLI, clearOat everywhere (ours only goes; the mcp member keeps its key)
      am.noteCliVersion('2.1.296'); await am.oatFileSettled();
      for (const id of Object.values(ids)) am.clearOat(id);
      await am.oatFileSettled(); look('clearOat ×5');
    } finally { unwrap.forEach((u) => u()); Error.stackTraceLimit = lim0; }
    if (drop) fs.rmSync(root, { recursive: true, force: true });
    const ACT = /(writeCredentialFile|archiveCredentialFile|removeCredentialFile) \([^)\n]*account-material\.js/;
    const judged = rows.map((x) => {
      const actor = /_syncOatFileNow/.test(x.stack) && ACT.test(x.stack);
      const act = (/removeCredentialFile/.test(x.stack) && 'remove') || (/archiveCredentialFile/.test(x.stack) && 'archive') || (/writeCredentialFile/.test(x.stack) && 'write') || null;
      const removal = /unlink|rm$/.test(x.door) && path.basename(x.path) === '.credentials.json'; // (the writer dropping its own tmp is part of the write)
      return { door: x.door, path: x.path.replace(/sub-[0-9a-f]+/, 'sub-…'), ok: actor && (!removal || act === 'remove'), act };
    });
    return { rows: judged, disk, bad: judged.filter((x) => !x.ok), acts: [...new Set(judged.map((x) => x.act))].sort(), live: (() => { try { return JSON.parse(fs.readFileSync(path.join(am.subDir(ids.live), '.credentials.json'), 'utf8')).claudeAiOauth.refreshToken === 'ref-x'; } catch { return false; } })(), mcpKept: (() => { try { return !!JSON.parse(fs.readFileSync(path.join(am.subDir(ids.mcp), '.credentials.json'), 'utf8')).mcpOAuth; } catch { return false; } })() };
  };
  const b = await behaviour(AccountManager);
  ok(b.rows.length >= 10 && b.bad.length === 0 && JSON.stringify(b.acts) === JSON.stringify(['archive', 'remove', 'write']), `THE BEHAVIOUR CENSUS: every flow (mint ×5 gate shut, the CLI measured, a re-mint, a sweep, an oat-file-sync tick, a link + an unmeasured CLI + the link's end, clearOat ×5) — ${b.rows.length} mutations inside member dirs, each by write / archive / remove reached from the store's one actor; every removal through the remover`, { n: b.rows.length, bad: b.bad.slice(0, 4), acts: b.acts });
  ok(gateOf(b.live) && verdictOf(b.mcpKept), '…and through all of it the LIVE login is byte-intact and the CLI\'s mcpOAuth stays in service', { live: b.live, mcp: b.mcpKept });
  ok(b.disk.length === 0, 'THE WHOLE DISK (verify r2 F1): after each of the 9 steps, no regular file under the suite\'s tmp root holds a flow token\'s bytes but a member\'s .credentials.json', b.disk.slice(0, 6));
  // RED controls: plants that RUN (the guarded ones are the structure's), in the clock and in the store
  const bRed = {};
  for (const [name, code] of [
    ['a write through a path variable (c2)', "for (const a of (accounts.list().accounts || [])) { try { const p = accounts.subCredsPath(a.id); require('fs').writeFileSync(p + '.x', '{}'); } catch { } }"],
    ['a rename through a variable (c6)', "for (const a of (accounts.list().accounts || [])) { try { const p = accounts.subCredsPath(a.id); require('fs').renameSync(p, p + '.x'); require('fs').renameSync(p + '.x', p); } catch { } }"],
    ['a second plaintext copy (oat.txt)', "for (const a of (accounts.list().accounts || [])) { try { require('fs').writeFileSync(require('path').join(accounts.subDir(a.id), 'oat.txt'), 'x'); } catch { } }"],
    ['a remover without "ours?" (c4)', "for (const a of (accounts.list().accounts || [])) { try { await require('../account-material.js').removeCredentialFile(accounts.subDir(a.id), { isOurs: () => true }); } catch { } }"],
    // verify r2 r2a3 (GREEN on c9fea70ad): an UNGUARDED copy of every token OUTSIDE every member dir — only the whole-disk scan sees it
    ['a token copy in the data dir (r2a3)', "for (const a of (accounts.list().accounts || [])) { const t = accounts.getOat(a.id); if (t) { try { require('fs').writeFileSync(require('path').join(accounts.subDir(a.id), '..', '..', 'oat-cache-' + a.id), t, { mode: 0o600 }); } catch { } } }"],
  ]) {
    const bb = syncSrc.includes(SA) ? await behaviour(AccountManager, { plantTick: syncSrc.replace(SA, SA + '      ' + code + '\n'), drop: true }) : null;
    bRed[name] = bb ? { bad: bb.bad.length, disk: bb.disk.length } : 'anchor missing';
  }
  ok(gateOf(Object.values(bRed).every((n) => n && typeof n === 'object' && n.bad + n.disk > 0)) && bRed['a token copy in the data dir (r2a3)'].disk > 0, 'RED controls (verify r1 F6 + r2 F1): plants that RUN in the clock — a path-variable write, a rename, a plaintext copy, a remover handed a yes-man "ours?" (stacks not the store\'s actor), a token copy outside every member dir (the whole-disk scan) — are each caught by the behaviour census: ' + JSON.stringify(bRed), bRed);
}
console.log('§ r3763 MUST 2 (b) / r3782 — a mint the HUB proved by itself says «saved» only when accounts.json holds the token');
{
  // NOT the suite's patched save: a copy of src/accounts.js whose class waitEverySave never touched, on a stand-in writer thread whose
  // write of accounts.json is HELD (scripts/fixtures/store-stand-writer.cjs); r3782: the token's save is the synchronous road
  const SWm = require(path.join(REPO, 'src/store-writer.js'));
  const SANDm = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(tmpBase, 'stand-landing'));
  const Wm = SWm.create({ log: { log() { }, warn() { }, error() { } }, workerPath: SANDm.path, durableMs: 4000 });
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MUTL = mutantCopies('acct-landing', REPO);
  const ASRCm = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const tokenOnDisk = (dir, rid) => { try { return !!(JSON.parse(fs.readFileSync(path.join(dir, 'accounts.json'), 'utf8')).accounts.find((a) => a.id === rid) || {}).oatEnc; } catch { return false; } };
  const landingRun = async (AMc) => {
    const dir = path.join(tmpBase, 'data-landing-' + Math.random().toString(36).slice(2, 8));
    const amL = new AMc.AccountManager({ dataDir: dir, storeWriter: Wm });
    const idL = amL.createSubscription({ name: 'Work Max' }).id; amL.setEmail(idL, 'work@example.com'); await amL.persisted();
    const js = [];
    const { mint } = spyOn(mk(loadOrch(), 'code', { journal: (j) => js.push(j), accounts: amL }));
    const st = mint.start({ accountId: idL }); const mid = st.mint.id;
    await until(() => mint.get(mid)?.phase === 'waiting-code');
    // held till it was looked at (r18304: a fact, no pause): a mint that says «saved» with the write still in the thread's hand is read there and then, any other one once it says so
    const said = () => ['saved', 'failed'].includes(mint.get(mid)?.phase); SANDm.clearApplied('accounts.json'); SANDm.holdUntil('accounts.json');
    mint.sendCode(mid, CODE); await until(() => said() || SANDm.applied('accounts.json').length > 0, 12000);
    const early = said(), then = early && tokenOnDisk(dir, idL); SANDm.unhold('accounts.json'); await until(said, 12000);
    const atSaved = early ? then : tokenOnDisk(dir, idL);
    return { phase: mint.get(mid)?.phase, atSaved, proven: js.some((j) => j.outcome === 'identity-proven') };
  };
  const AMc = MUTL.load('src/accounts.js', ASRCm, 'unpatched', { same: true });
  const r = await landingRun(AMc);
  ok(gateOf(r.proven) && r.phase === 'saved' && r.atSaved === true, 'MUST 2 (b): a mint proved by identity, the list\'s write HELD on the writer\'s thread: when it says «saved», accounts.json already holds the token (the sign-in save waited for its landing)', r);
  const cutM = '        this.persisted((ok) => hear(ok ? null : notInFile(step.why, missOf(this.whyNotDurable()))));';   // the one place where the hub's acts wait
  const { anchored: anchoredM } = await import('./scratch.mjs');
  const AMx = MUTL.load('src/accounts.js', anchoredM(ASRCm, cutM, '        hear(null);', 'off-loop-oat'), 'off-loop-oat');
  const rx = AMx ? await landingRun(AMx) : null;
  ok(!!rx && rx.phase === 'saved' && rx.atSaved === false, 'RED CONTROL (an act that goes on without its landing): the mint says «saved» while accounts.json does not hold the token — red', rx);
  // B-574d (主开发 r18248): the yes said, the token on its way to the file (held here), and a cancel in between (a closed dialog): the run says what became of the token
  const lateEnd = async (Orch, ends) => { let ttl = null;
    const dir = path.join(tmpBase, 'data-cancel-' + Math.random().toString(36).slice(2, 8)), amL = new AMc.AccountManager({ dataDir: dir, storeWriter: Wm }), idL = amL.createSubscription({ name: 'Picked' }).id; await amL.persisted();
    const { mint } = spyOn(mk(Orch, 'code', { ident: null, accounts: amL, ttlTimer: (fn) => { ttl = fn; return { unref() { } }; } })), mid = mint.start({ accountId: idL }).mint.id;
    await until(() => mint.get(mid)?.phase === 'waiting-code'); mint.sendCode(mid, CODE); await until(() => ['saved', 'failed', 'confirm'].includes(mint.get(mid)?.phase), 12000);
    SANDm.clearApplied('accounts.json'); SANDm.holdUntil('accounts.json'); const p = mint.confirm(mid, { save: true }); await until(() => SANDm.applied('accounts.json').length > 0);
    ends(mint, mid, ttl); const then = mint.get(mid).phase; SANDm.unhold('accounts.json'); await p;
    return `${then}, then ${mint.get(mid).phase}, the token ${tokenOnDisk(dir, idL) ? 'saved' : 'not saved'}`;
  };
  // …and so for the end of its ten minutes in that moment (r18304): one run hears both, a red copy for each
  const CANCEL = (mint, mid) => mint.cancel(mid), TIME = (mint, mid, ttl) => ttl();
  const lc = await lateEnd(loadOrch(), (...a) => { CANCEL(...a); TIME(...a); }), lcx = await lateEnd(loadOrch(anchoredM(fs.readFileSync(ORCH, 'utf8'), "if (!m.saving) end(m, 'cancelled');", "end(m, 'cancelled');", 'a cancel over the save')), CANCEL);
  ok(lc === 'confirm, then saved, the token saved', 'a cancel and the end of the sign-in\'s time while the token is being saved end nothing: the run says «saved», as it is', lc);
  ok(lcx === 'cancelled, then cancelled, the token saved', 'RED (the cancel ends it all the same): «cancelled», and the token is saved', lcx);
  const tex = await lateEnd(loadOrch(anchoredM(fs.readFileSync(ORCH, 'utf8'), 'if (live(m) && !m.saving) end(', 'if (live(m)) end(', 'the time over the save')), TIME);
  ok(tex === 'failed, then failed, the token saved', 'RED (the time ends it all the same): «failed», and the token is saved', tex);
  // …and the answer to that yes goes out in the landing's own step, so also as the hub stops
  const yesAtStop = async (Orch) => {
    const W = SWm.create({ log: { log() { }, warn() { }, error() { } }, workerPath: SANDm.path, durableMs: 4000 }), dir = path.join(tmpBase, 'data-stop-' + Math.random().toString(36).slice(2, 8)), amL = new AMc.AccountManager({ dataDir: dir, storeWriter: W }), idL = amL.createSubscription({ name: 'Picked' }).id; await amL.persisted();
    const { mint } = spyOn(mk(Orch, 'code', { ident: null, accounts: amL })), mid = mint.start({ accountId: idL }).mint.id; await until(() => mint.get(mid)?.phase === 'waiting-code'); mint.sendCode(mid, CODE); await until(() => ['saved', 'failed', 'confirm'].includes(mint.get(mid)?.phase), 12000);
    let told = null; SANDm.hold('accounts.json', 120); mint.confirm(mid, { save: true }, (r) => { told = r.mint ? r.mint.phase : r.code; }); const before = told; W.beginExit(); W.exitFlush(); const at = `${before || 'waits'}, ${told || 'nobody told'}, the token ${tokenOnDisk(dir, idL) ? 'saved' : 'not saved'}`; SANDm.unhold('accounts.json'); try { W.stop(); } catch { } return at;
  };
  const SAID = 'anchorOf(m, to, probe); reply({ ok: true, mint: publicMint(m) });', ys = await yesAtStop(loadOrch()), ysx = await yesAtStop(loadOrch(anchoredM(fs.readFileSync(ORCH, 'utf8'), SAID, `Promise.resolve().then(() => { ${SAID} });`, 'the yes answered from a promise')));
  ok(ys === 'waits, saved, the token saved', 'the yes said as the hub stops: its answer goes out inside the exit\'s flush, with the token in the file', ys);
  ok(ysx === 'waits, nobody told, the token saved', 'RED (answered from a promise): the token is saved and nobody was told', ysx);
  // …and a program whose last words are the token: it is read at the program's end, so the run is over before the token is in the file, or before anybody said whose it is
  const lastWords = async (Orch, ident) => {
    const dir = path.join(tmpBase, 'data-last-' + Math.random().toString(36).slice(2, 8)), amL = new AMc.AccountManager({ dataDir: dir, storeWriter: Wm }), idL = amL.createSubscription({ name: 'Last words' }).id; amL.setEmail(idL, 'work@example.com'); await amL.persisted();
    const { mint } = spyOn(mk(Orch, 'last', { ident, accounts: amL })), mid = mint.start({ accountId: idL }).mint.id, was = () => mint.get(mid)?.phase, over = () => ['saved', 'failed', 'confirm'].includes(was());
    await until(() => was() === 'waiting-code'); SANDm.clearApplied('accounts.json'); SANDm.holdUntil('accounts.json'); mint.sendCode(mid, CODE); await until(() => over() || SANDm.applied('accounts.json').length > 0, 12000); const then = was();
    SANDm.unhold('accounts.json'); await until(over, 12000); await amL.persisted(); return `${then === was() ? '' : 'being saved, then '}${was()}, the token ${tokenOnDisk(dir, idL) ? 'saved' : 'not saved'}`;
  };
  const ANY_END = () => loadOrch(anchoredM(fs.readFileSync(ORCH, 'utf8'), 'if (live(m) && m.parse) end(', 'if (live(m)) end(', 'the end of the program is the end'));
  const lw = [await lastWords(loadOrch(), IDENT.work), await lastWords(loadOrch(), null)], lwx = [await lastWords(ANY_END(), IDENT.work), await lastWords(ANY_END(), null)];
  ok(lw.join(' | ') === 'being saved, then saved, the token saved | confirm, the token not saved', 'the token was the last thing the program printed: saved and said as saved, or, where nobody proved whose it is, the person is asked', lw);
  ok(lwx.join(' | ') === 'failed, the token saved | failed, the token not saved', 'RED (the program\'s end ends the run): «failed» over a token that is saved, and over one that a person was to be asked about', lwx);
  try { Wm.stop(); } catch { }
}

fs.rmSync(tmpBase, { recursive: true, force: true });
console.log(`\ntest-oat-mint: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
