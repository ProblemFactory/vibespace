// held-login-world.mjs — THE ONE WORLD of test-held-login's two suites (the ten-second rule of a fast row, 主开发 r14146 / r17197; lane
// bl-paired-term, 2026-12-24): test-held-login (①–⑪) and test-held-login-runs (⑫) import it, and test-ssh-hub-acts for its starts. Every
// line below is moved word for word from the one suite the two were: a machine that is a scratch home with a PATH of file tools alone, the REAL account store with sign-ins as their programs write
// them, and one start on the REAL ssh ladder over a stand-in ssh that runs each command by sh in that home. NOT a test-*.mjs on purpose: the tier
// census would demand a tier.
import { scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');
const { AccountManager } = require('../src/accounts.js');
waitEverySave(AccountManager);
const SL = require('../src/spawn/ssh.js'), RC = require('../src/remote-command.js');
const CREDS = { claude: require('../src/harnesses/claude.js').creds, codex: require('../src/harnesses/codex.js').creds };
const SSH_REL = 'src/spawn/ssh.js', SSH_SRC = fs.readFileSync(path.join(REPO, SSH_REL), 'utf8');
const MC = mutantCopies('held-login', REPO);
const SCR = scratchDir('held-login');
const shq = (x) => `'${String(x).split("'").join(`'\\''`)}'`;
const between = (src, a, b, what) => { const i = src.indexOf(a), j = i < 0 ? -1 : src.indexOf(b, i + a.length); if (i < 0 || j < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`the product's own text is not found once: ${what}`); return src.slice(i, j); };
const tt = (s, p = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? p[k] : m));
process.env.CODEX_HOME = path.join(SCR, 'home-codex');   // a ChatGPT account's folder links the machine's shared one: never this machine's own

// ── the machine: a scratch home, and a PATH of file tools alone (a look that asked a vendor, or ran an agent program, would find none) ──
const which = (c) => cp.spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim();
const BIN = path.join(SCR, 'bin'); fs.mkdirSync(BIN);
for (const t of ['sh', 'tr', 'grep', 'head', 'cut', 'tar', 'mkdir', 'rm', 'ln', 'touch', 'cat', 'chmod', 'mv']) { const w = which(t); if (w.startsWith('/')) fs.symlinkSync(w, path.join(BIN, t)); }
const MAC = path.join(SCR, 'mac'); fs.mkdirSync(MAC); fs.writeFileSync(path.join(MAC, 'uname'), '#!/bin/sh\necho Darwin\n', { mode: 0o755 });   // the same machine, saying it is a Mac
const NOMARK = path.join(SCR, 'nomark'); fs.mkdirSync(NOMARK); fs.writeFileSync(path.join(NOMARK, 'touch'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });   // …and one where no mark can be made
let mseq = 0;
const machine = () => { const home = path.join(SCR, `m${++mseq}`); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true }); return home; };

// ── the accounts, in the real store; a sign-in = the files its program writes, each with its own age ──
const A = 'first@example.invalid', B = 'other@example.invalid', NOW = Math.floor(Date.now() / 1000), OLD = NOW - 7200, MID = NOW - 3600, NEW = NOW - 60;
const am = new AccountManager({ dataDir: path.join(SCR, 'data'), onChange: () => { } });
const file = (dir, name, value, at) => { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, name); fs.writeFileSync(f, typeof value === 'string' ? value : JSON.stringify(value)); fs.utimesSync(f, at, at); };
const jwt = (claims) => ['h', Buffer.from(JSON.stringify(claims)).toString('base64url'), 'SIGNATURE-PART'].join('.');
/** a Claude sign-in: `login` = whose token the login file holds (null: no such file; '' = blanked by a sign-out), `cfg` = whose address its
 *  settings file names, `seat` = that person's id, `refresh: false` = a long-lived token, `mcp` = its MCP servers' tokens beside it, `nth` = the
 *  same account signed in once more (every sign-in is given a token of its own) */
const claudeIn = (dir, { login, cfg, org = null, at = MID, cfgAt = at, own = null, pretty = false, seat = `seat-${cfg}`, refresh = true, mcp = false, nth = '' }) => {
  const say = (v) => (pretty ? JSON.stringify(v, null, 2) : v);
  if (login !== null) file(dir, '.credentials.json', say({ claudeAiOauth: { accessToken: login ? `access-of-${login}${nth}` : '', refreshToken: login && refresh ? `refresh-of-${login}` : '', expiresAt: login ? (NOW + 3600) * 1000 : 0, refreshTokenExpiresAt: (NOW + 9e5) * 1000, scopes: ['user:inference'], ...(own ? { email: own } : {}) }, ...(mcp ? { mcpOAuth: { 'srv|1': { serverName: 'srv', accessToken: 'access-of-a-server' } } } : {}) }), at);
  if (cfg !== undefined) file(dir, '.claude.json', say({ hasCompletedOnboarding: true, projects: { '/x': { oauthAccount: 'a decoy' } }, ...(cfg ? { oauthAccount: { accountUuid: seat, emailAddress: cfg, ...(org ? { organizationUuid: org } : {}) } } : {}) }), cfgAt);
};
const codexIn = (dir, { who, org = null, seat = null, at = MID }) => file(dir, 'auth.json', { auth_mode: 'chatgpt', tokens: { id_token: jwt({ email: who, 'https://api.openai.com/auth': { chatgpt_account_id: org || undefined, chatgpt_user_id: seat || undefined } }), access_token: `access-of-${who}`, refresh_token: `refresh-of-${who}` } }, at);
const claudeAcct = (o = {}) => { const s = am.createSubscription({ name: o.name || 'Work' }); claudeIn(s.dir, { login: A, cfg: A, ...o }); if (o.org) am._noteLoginTie(s.id, { fresh: true }); return { id: s.id, dir: s.dir, backend: 'claude', there: (home) => path.join(home, '.vibespace', 'subs', s.id) }; };
const codexAcct = (o = {}) => { const s = am.createCodexSubscription({ name: 'Work GPT' }); codexIn(s.dir, { who: A, ...o }); return { id: s.id, dir: s.dir, backend: 'codex', there: (home) => path.join(home, '.vibespace', 'codex-subs', s.id) }; };
const snap = (dir) => { try { return fs.readdirSync(dir).sort().map((f) => { const p = path.join(dir, f), st = fs.lstatSync(p); return [f, st.mtimeMs, st.isFile() ? fs.readFileSync(p, 'utf8') : fs.readlinkSync(p)]; }); } catch { return null; } };
/** whose login the program would read in that folder now */
const runsOn = (acct, home) => { try { const j = JSON.parse(fs.readFileSync(path.join(acct.there(home), acct.backend === 'codex' ? 'auth.json' : '.credentials.json'), 'utf8')); return String(acct.backend === 'codex' ? j.tokens.access_token : j.claudeAiOauth.accessToken).replace(/^access-of-|~\d$/g, ''); } catch { return null; } };

/** whose address the settings file there names now (a Claude folder) */
const cfgOf = (acct, home) => { try { return JSON.parse(fs.readFileSync(path.join(acct.there(home), '.claude.json'), 'utf8')).oauthAccount?.emailAddress || null; } catch { return null; } };

/** one start on the real ladder → { refused, started, line, calls, looks, sentLogin, swept: its sweeps by ssh (the same text is made for the device link before it, which stands nowhere here) }; `headless` = no page behind it, `first` = a folder ahead
 *  of the machine's PATH, `integration` = VibeSpace's tools go along, `between` = what happens there once the look has answered; `back` = the take-back the ladder handed the create */
const PRESSER = 'human:0123456789ab';   // the person of the page's socket, where a page stands behind the start (src/ws-handler.js); a start nobody pressed carries who asked, if anybody (`by`)
const start = async (acct, home, { Lm = SL, mode = 'terminal', pick = true, data = {}, look = 'answers', keeper = null, agentd = null, spawnAccount = null, mac = false, first = mac ? MAC : null, headless = false, integration = false, hostId = 'ssh-m', nobody = false, words = [], pairs = [], between: meanwhile = null, sweepOpts = null, runPays = null, device = null, rowOf = null, by = undefined, extra = {} } = {}) => {   // `extra` = more of the machines' store (its asker of the Hub automation list, test-ssh-hub-acts) · `rowOf` = the machines list's row a held terminal is under · `device` = the link of that machine's own agent, else none (all goes by ssh) · `nobody` = no account on the start, as the create hands the way back; `words`, `pairs` = the program's own words and marks
  const calls = [], said = [], swept = [], descr = CREDS[acct.backend]; let runs = 0, back = null;
  const isLook = (s) => s.includes(descr.heldLook.script);
  const execFileAsync = (prog, args, { input, encoding = 'buffer' } = {}) => new Promise((res, rej) => {
    const script = prog === 'ssh' ? String(args[args.length - 1]) : null, call = { prog, args, script, look: script !== null && isLook(script), input: input != null, out: '' };
    calls.push(call);
    if (call.look && look === 'no answer') { rej(new Error('ssh: connect to host: Connection timed out')); return; }
    const p = cp.execFile(script === null ? prog : path.join(BIN, 'sh'), script === null ? args : ['-c', script], { encoding, timeout: 20000, maxBuffer: 1 << 26, env: script === null ? process.env : { HOME: home, PATH: first ? `${first}:${BIN}` : BIN } },
      (e, out) => { call.out = String(out || ''); if (call.look && meanwhile) meanwhile(); if (e) rej(e); else res(!call.look || look === 'answers' ? out : look === 'noise' ? Buffer.from('Welcome to this machine\n') : Buffer.from(`Welcome to this machine${out}`)); });
    p.stdin.on('error', () => { }); p.stdin.end(input != null ? input : undefined);
  });
  const hosts = new Proxy({ get: () => ({ id: hostId, name: 'the box' }), connectedDevice: () => null, findKeeperFor: async (...a) => { runs++; return typeof keeper === 'function' ? keeper(...a) : keeper; }, invalidateDiscovery: () => { }, ...(device ? { deviceBounded: async () => device } : {}), ...extra },
    { get: (t, k) => (k in t ? t[k] : k === 'sshArgs' ? () => ['u@box'] : k === 'sshEnv' ? () => ({}) : k === 'held' ? () => false : typeof k === 'string' ? async () => null : undefined) });
  if (!pick) am.setDefault(acct.id, acct.backend);
  const account = nobody ? null : spawnAccount || am.resolveForSpawn(pick ? acct.id : null, acct.backend, { remote: true });
  if (!pick) am.setDefault(null, acct.backend);
  const session = { agentToken: ['made', 'up'].join('-') }, h = { id: hostId, name: 'the box' }, prog = acct.backend === 'codex' ? 'codex' : 'claude';
  const ctx = { hosts, path, fs, os: require('node:os'), AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: '/n/editor', PORT: 3456, ownerWriteRefusal: () => 'a test root writes no other machine\'s settings', cliConfigPlanB64: () => '',
    serverSetting: (k) => (k === 'accounts.shipSubscriptionToRemote' ? true : undefined), ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: agentd, ...(rowOf ? { dialBridge: { holds: { rowOf } } } : {}) };
  const ans = await Lm[mode]({ ctx, execFileAsync, ws: { send: (m) => said.push(JSON.parse(m)), _actBy: by === undefined ? (headless ? null : PRESSER) : by, ...(headless ? { _headless: true } : {}) }, data: { reqId: 7, hostId, ...(pick ? { accountId: acct.id } : {}), ...data }, id: 'sess-1-1', backend: acct.backend, SP: {}, sessionMode: mode, session,
    cwd: '/home/u/p', spawnAccount: account, integrationOn: integration, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: sweepOpts || (() => ({ sweep: (rid, q) => { const word = q(rid); if (/^"\$\d+"$/.test(word)) swept.push(rid); return `: ${word}`; } })), runPays, h, shq, rcmd: prog, rargs: words, spawnCmd: prog, spawnArgs: [], spawnEnvPairs: pairs, spawnCwd: '/home/u/p', laid: (f) => { back = f; } });
  const looks = calls.filter((c) => c.look);
  return { refused: said.find((m) => m.type === 'error') || null, started: !!ans, args: (ans && ans.spawnArgs) || [], line: ans ? String((ans.spawnArgs || []).slice(-1)[0] || '') : '', calls, looks, swept: swept.length, runs, said, back, warned: (session._resumeWarning || {}).text || null, notice: (session._noticeThere || {}).why || null, pressAt: Number(session._agentPressAt) || 0,
    sentLogin: calls.some((c) => (c.prog === 'tar' && c.args.includes(acct.dir)) || (c.script !== null && c.input && c.script.includes('tar -x --keep-newer-files'))) };   // the account's folder packed, or its ship: the chat's own tools go the same way and are no login
};
const isHeld = (r, name, who) => !!r.refused && r.refused.code === 'held_login_other' && !r.started && !r.sentLogin && r.refused.reqId === 7
  && r.refused.message === 'Account error: ' + tt(r.refused.i18n.key, r.refused.i18n.params) && [name, who, 'the box', `Log in on the box as “${name}”…`].every((x) => r.refused.message.includes(x));
const short = (r) => ({ refused: r.refused && (r.refused.code || r.refused.message), started: r.started, sentLogin: r.sentLogin, looks: r.looks.length });

export { REPO, SL, RC, CREDS, SSH_REL, SSH_SRC, MC, SCR, shq, between, tt, which, BIN, NOMARK, machine, A, B, NOW, OLD, MID, NEW, am, file, claudeIn, codexIn, claudeAcct, codexAcct, snap, runsOn, cfgOf, PRESSER, start, isHeld, short };
