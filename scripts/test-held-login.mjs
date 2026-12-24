#!/usr/bin/env node
// A START NEVER RUNS ON ANOTHER ACCOUNT's SIGN-IN KEPT ON THAT MACHINE (row B-9f45, lane bl-ci).
// With «ship subscription logins» on, a start on an ssh machine sends the account's login into its own folder there, NEWEST WINS per file:
// a login another person had left in that folder, newer than ours, stayed — the conversation ran and billed on it under this account's name.
// The ship now reads the ONE folder it is about to write (creds.heldLook, over the same ssh) and refuses by name when its sign-in is another
// account's, before a login is sent. The REAL src/spawn/ssh.js ladder (terminal, and the chat's keeper road) over a stand-in ssh that runs
// each command by sh in a scratch home whose PATH holds file tools ALONE; the REAL account store, the REAL tar.
//   ① another account's sign-in there, newer or older, Claude and Codex, picked and default ⇒ refused by name, the folder untouched, no
//      login sent. RED (the ship without the look, a copy): the start goes on and that folder's login is the other's
//   ② the same account ⇒ the start goes on, the newer login kept, as before; one address in two organizations ⇒ refused, and an
//      organization only ONE side names refuses nothing; one person in one organization under a changed address ⇒ goes on
//   ③ NO READING ⇒ the start goes on: a machine that did not answer the look, a folder that names nobody, no folder, an account whose own
//      folder names nobody (an address typed for it decides nothing). A login of nobody's name that stays there gets NO settings file of
//      ours beside it. RED (both files sent, a copy): the ship itself makes the state no look can see. One that makes way for ours takes the
//      settings file beside it along. RED (that file left, a copy): the next start is refused over a folder this ship had filled
//   ④ no LOGIN there (none, a wiped file, one a sign-out blanked) beside another's newer settings file ⇒ our account's files land whole,
//      and the next start is taken. RED (that file left, a copy): the next start is refused over a folder this ship had filled. On a
//      Mac the login is in its Keychain: there the settings file is the reading
//   ⑤ THE ACT THE REFUSAL NAMES ENDS IT: a folder with our newer login under another's newer settings file is refused; the REAL page act's
//      command — the REAL sign-in helper, the Codex line, a stand-in program — run there leaves a folder the next start takes. WHICH FORM OF
//      SIGN-IN IT IS: `claude auth login` with CLAUDE_CONFIG_DIR set to that folder (the helper's own spawn), which writes the login AND the
//      settings file that names its account (src/harnesses/claude.js, parseClaudeAuth and seedDir), so the stand-in writes both; a `/login`
//      typed inside a conversation has only its secret store there and writes the login alone. The act is held for that form too: a stand-in
//      that writes the login ALONE leaves no other's name behind. RED (the helper without that, a copy): the next start is refused again. A
//      sign-in somebody cancelled leaves the folder refused as it was, and so does a program that ended well and changed no login. RED (the
//      name taken away first, or at any good end, copies): it runs on the other's login. Killed in between, the other account signed in once
//      more with both files, a program that cannot be started, two of them on one folder: refused, or this account's; and the act's own limit
//   ⑥ WHAT NO LOOK CAN SEE, held so the handbook stays true: another's newer login under OUR settings file goes on as ours; ⑤'s act ends it
//   ⑦ a chat still RUNNING there is attached to, with no login sent; a new one is refused before the sweep that ends other writers, and
//      before the device agent is asked for anything. RED (a copy that refuses at once): the running one is locked out
//   ⑧ the look reads files on that machine alone (its scripts start file tools and nothing else) and no token leaves it; what a start file
//      there printed before the answer does not hide it. RED (an answer without its own line): it was no reading, and the start went on
//   ⑨ the page: the refusal is a button for the one act — on the toast (one for a burst), in the failed window's body, over a brought-back
//      conversation's Resume bar with its reason; the machine's «Add account…» offers it for such an account (the release hid it), and so
//      does each row's ⋯. With shipping off the create's own look knows an account by its own sign-in, not by a typed address alone. A
//      brought-back conversation keeps the account bar's own doors below the act. RED (the act alone, a copy of the lines): they were gone.
//      The act done, that bar is Resume again. RED (the watch that tells no open conversation, a copy): the refusal stood on
//   ⑩ who is told what, and what stays behind: a create with no page (an automation, a For-you reply) hears the code and this account's name,
//      never the other sign-in's address; «in another organization» is said only where the organizations differ; a refusal takes back the
//      conversation's own file it had sent; a look that could not tell leaves one journal line for each of its three codes, by ids alone, and a folder with
//      no login none, on a machine that greets too; a login file there that cannot
//      be read stays; no mark in the folder ⇒ neither rule of ③; a sign-in made between the look and the write. RED copies beside each
//   ⑪ the hub's looks at a machine with NO device agent (src/hosts.js, row B-a69b) count a login only while it holds a token, as the shared
//      module does there. RED (the release's word, a copy): one a sign-out had blanked was signed in
//   ⑫ NO START ENDS A CHAT THAT STILL RUNS THERE UNLESS A PERSON ASKED FOR THAT END (主开发 r16767, r16770; row B-a69b), over both roads as they stand: a press with an
//      account meets it ⇒ refused by name, nothing swept, nothing laid there, nothing started; back into it attaches with no account; its end asked for sweeps
//      and starts; a restart sweeps as before, a start nobody pressed never does; a fork attaches to nobody's run; a look with no answer refuses. RED (the
//      release's look, copies): the press swept the living run and started over it. WHOSE A RUN IS (the hub's real look and the sweep's shared legs, a real sh, stand-in
//      programs): by what its record was started to go on with, never a fork's or one that came from it; a ChatGPT chat BORN there, named by no record, by the history it
//      holds open and the run above that program, never a Codex that a tool of another run started; a sub-agent's thread is neither gone into nor ended. And a run gone
//      into is told as nobody's: who pays, the ledger, the quota readings, the account menu, the held message. RED each. On the very account a start names it is gone into,
//      the payer as that machine's record of it says; and by ssh a terminal that machine holds is met too, by a chat's start and a terminal's (row B-fb3d)
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { readable } from './lib/built-command.mjs';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const { waitEverySave } = require('./lib/accounts-landed.cjs');
const { AccountManager } = require('../src/accounts.js');
waitEverySave(AccountManager);
const SL = require('../src/spawn/ssh.js'), RC = require('../src/remote-command.js'), { heldLoginCard } = require('../src/spawn/line.js');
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
const start = async (acct, home, { Lm = SL, mode = 'terminal', pick = true, data = {}, look = 'answers', keeper = null, agentd = null, spawnAccount = null, mac = false, first = mac ? MAC : null, headless = false, integration = false, hostId = 'ssh-m', nobody = false, words = [], pairs = [], between: meanwhile = null, sweepOpts = null, runPays = null, device = null, rowOf = null } = {}) => {   // `rowOf` = the machines list's row a held terminal is under · `device` = the link of that machine's own agent, else none (all goes by ssh) · `nobody` = no account on the start, as the create hands the way back; `words`, `pairs` = the program's own words and marks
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
  const hosts = new Proxy({ get: () => ({ id: hostId, name: 'the box' }), connectedDevice: () => null, findKeeperFor: async (...a) => { runs++; return typeof keeper === 'function' ? keeper(...a) : keeper; }, invalidateDiscovery: () => { }, ...(device ? { deviceBounded: async () => device } : {}) },
    { get: (t, k) => (k in t ? t[k] : k === 'sshArgs' ? () => ['u@box'] : k === 'sshEnv' ? () => ({}) : typeof k === 'string' ? async () => null : undefined) });
  if (!pick) am.setDefault(acct.id, acct.backend);
  const account = nobody ? null : spawnAccount || am.resolveForSpawn(pick ? acct.id : null, acct.backend, { remote: true });
  if (!pick) am.setDefault(null, acct.backend);
  const session = { agentToken: ['made', 'up'].join('-') }, h = { id: hostId, name: 'the box' }, prog = acct.backend === 'codex' ? 'codex' : 'claude';
  const ctx = { hosts, path, fs, os: require('node:os'), AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: '/n/editor', PORT: 3456, ownerWriteRefusal: () => 'a test root writes no other machine\'s settings', cliConfigPlanB64: () => '',
    serverSetting: (k) => (k === 'accounts.shipSubscriptionToRemote' ? true : undefined), ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: agentd, ...(rowOf ? { dialBridge: { holds: { rowOf } } } : {}) };
  const ans = await Lm[mode]({ ctx, execFileAsync, ws: { send: (m) => said.push(JSON.parse(m)), ...(headless ? { _headless: true } : {}) }, data: { reqId: 7, hostId, ...(pick ? { accountId: acct.id } : {}), ...data }, id: 'sess-1-1', backend: acct.backend, SP: {}, sessionMode: mode, session,
    cwd: '/home/u/p', spawnAccount: account, integrationOn: integration, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: sweepOpts || (() => ({ sweep: (rid, q) => { const word = q(rid); if (/^"\$\d+"$/.test(word)) swept.push(rid); return `: ${word}`; } })), runPays, h, shq, rcmd: prog, rargs: words, spawnCmd: prog, spawnArgs: [], spawnEnvPairs: pairs, spawnCwd: '/home/u/p', laid: (f) => { back = f; } });
  const looks = calls.filter((c) => c.look);
  return { refused: said.find((m) => m.type === 'error') || null, started: !!ans, args: (ans && ans.spawnArgs) || [], line: ans ? String((ans.spawnArgs || []).slice(-1)[0] || '') : '', calls, looks, swept: swept.length, runs, said, back,
    sentLogin: calls.some((c) => (c.prog === 'tar' && c.args.includes(acct.dir)) || (c.script !== null && c.input && c.script.includes('tar -x --keep-newer-files'))) };   // the account's folder packed, or its ship: the chat's own tools go the same way and are no login
};
const isHeld = (r, name, who) => !!r.refused && r.refused.code === 'held_login_other' && !r.started && !r.sentLogin && r.refused.reqId === 7
  && r.refused.message === 'Account error: ' + tt(r.refused.i18n.key, r.refused.i18n.params) && [name, who, 'the box', `Log in on the box as “${name}”…`].every((x) => r.refused.message.includes(x));
const short = (r) => ({ refused: r.refused && (r.refused.code || r.refused.message), started: r.started, sentLogin: r.sentLogin, looks: r.looks.length });

// the RED copies of the ladder
const LOOK = 'const other = await otherLoginThere(h, rc);', EARLY = "if (e && e.code === 'held_login_other') heldBy = e; else {";
const noLook = MC.load(SSH_REL, anchored(SSH_SRC, LOOK, 'const other = null;', 'the ship without its look'), 'no-look');
const bothFiles = MC.load(SSH_REL, anchored(SSH_SRC, '...heal, ...kept,', "...heal, 'set --',", 'the ship that sends the settings file whatever stays there'), 'both-files');
const leavesBeside = MC.load(SSH_REL, anchored(SSH_SRC, 'else rm -f ${beside.map((f) => `"${rdir}/${f}"`).join(\' \')}; ', '', 'the ship that leaves the file beside a login it replaces'), 'leaves-beside');
const refusesAtOnce = MC.load(SSH_REL, anchored(SSH_SRC, EARLY, "if (e && e.code === 'held_login_other') { refuseHeld(e); return; } else {", 'the chat that refuses at once'), 'at-once');

console.log("— ① another account's sign-in in that account's folder there");
{
  const c = claudeAcct(), x = codexAcct();
  const plant = { claude: (d, at) => claudeIn(d, { login: B, cfg: B, at }), codex: (d, at) => codexIn(d, { who: B, at }) };
  const rows = [];
  for (const [acct, name] of [[c, 'Work'], [x, 'Work GPT']]) for (const [age, at] of [['newer', NEW], ['older', OLD]]) for (const mode of ['terminal', 'chat']) for (const pick of [true, false]) {
    const home = machine(), dir = acct.there(home); plant[acct.backend](dir, at);
    const before = snap(dir), r = await start(acct, home, { mode, pick }), hl = (r.refused && r.refused.heldLogin) || {};
    rows.push({ what: `${acct.backend} ${mode} ${pick ? 'picked' : 'default'}, the other's sign-in ${age}`, good: isHeld(r, name, B) && r.looks.length === 1 && JSON.stringify(snap(dir)) === JSON.stringify(before)
      && hl.hostId === 'ssh-m' && hl.hostName === 'the box' && hl.accountId === acct.id && hl.name === name && hl.backend === acct.backend, r: short(r) });
  }
  ok(rows.length === 16 && rows.every((q) => q.good), `refused by name — whose sign-in is there, for which account, on which machine, and the one act — after ONE look, no login sent, the folder untouched: Claude and Codex, terminal and chat, a picked account and the default, the other's newer or older (${rows.length} starts)`, rows.filter((q) => !q.good));
  const reds = [];
  for (const [acct, mode, pick] of [[c, 'terminal', true], [c, 'chat', false], [x, 'terminal', false], [x, 'chat', true]]) { const home = machine(); plant[acct.backend](acct.there(home), NEW); const r = await start(acct, home, { Lm: noLook, mode, pick }); reds.push({ started: r.started, on: runsOn(acct, home), own: readable(r.line).includes(`${acct.id}"`) }); }
  ok(reds.every((q) => q.started && q.on === B && q.own), "RED (the ship without its look, a copy): the start goes ahead under this account's name and its folder there still holds the other's login — what the release did", reds);
}

console.log('— ② the same account there, and organizations');
{
  const c = claudeAcct(), x = codexAcct(), rows = [];
  for (const [acct, age, at, o] of [[c, 'newer', NEW], [c, 'older', OLD], [c, 'newer', NEW, { cfgAt: OLD }], [c, 'newer', NEW, { pretty: true, mcp: true }], [x, 'newer', NEW], [x, 'older', OLD]]) {
    const home = machine(), dir = acct.there(home);
    if (acct === c) claudeIn(dir, { login: A, cfg: A.toUpperCase(), at, ...o }); else codexIn(dir, { who: A, at });
    const main = acct === c ? '.credentials.json' : 'auth.json', r = await start(acct, home), kept = Math.round(fs.statSync(path.join(dir, main)).mtimeMs / 1000);
    rows.push({ what: `${acct.backend} ${age}`, good: r.started && !r.refused && r.sentLogin && kept === (age === 'newer' ? NEW : MID) && runsOn(acct, home) === A, kept, r: short(r) });
  }
  ok(rows.every((q) => q.good), "this account's own sign-in there (one address, whatever its letters' case): the start goes on, a newer login there is kept (a renewal made on that machine; written over many lines, or with its servers' tokens beside it, too), an older one replaced", rows.filter((q) => !q.good));
  // the organization: a Claude account whose own folder names one (its tie noted, as the page's sign-in does), and Codex's workspace
  const co = claudeAcct({ name: 'Seat', org: 'org-1' }), xo = codexAcct({ org: 'ws-1', seat: 'user-1' }), orgs = [];
  for (const [acct, org, want] of [[co, 'org-2', 'refused'], [co, 'org-1', 'on'], [co, null, 'on'], [c, 'org-2', 'on'], [xo, 'ws-2', 'refused'], [xo, 'ws-1', 'on'], [xo, null, 'on'], [x, 'ws-2', 'on']]) {
    const home = machine(), dir = acct.there(home);
    if (acct.backend === 'claude') claudeIn(dir, { login: A, cfg: A, org, at: NEW }); else codexIn(dir, { who: A, org, at: NEW });
    const r = await start(acct, home);
    orgs.push({ what: `${acct.backend} there: ${org}`, good: want === 'on' ? r.started && !r.refused : isHeld(r, acct === co ? 'Seat' : 'Work GPT', A) && / in another organization\./.test(r.refused.message), r: short(r) });
  }
  // one person in one organization, whose address changed; and a login that names ITSELF beside another's settings file: that file's organization is not its own
  for (const [what, acct, plant] of [['Claude, the same person and organization', co, (d) => claudeIn(d, { login: A, cfg: 'renamed@example.invalid', seat: `seat-${A}`, org: 'org-1', at: NEW })],
    ['Codex, the same person and workspace', xo, (d) => codexIn(d, { who: 'renamed@example.invalid', seat: 'user-1', org: 'ws-1', at: NEW })],
    ['a login that names itself', co, (d) => claudeIn(d, { login: A, own: A, cfg: B, org: 'org-2', at: NEW })]]) { const home = machine(); plant(acct.there(home)); const r = await start(acct, home); orgs.push({ what, good: r.started && !r.refused && runsOn(acct, home) !== null, r: short(r) }); }
  ok(orgs.length === 11 && orgs.every((q) => q.good), 'one address in ANOTHER organization is refused, and the sentence says so; an organization only one side names refuses nothing; the same person in the same organization under a changed address goes on; a login that names itself is judged by itself', orgs.filter((q) => !q.good));
}

console.log('— ③ no reading: the start goes on as before');
{
  const c = claudeAcct(), x = codexAcct(), rows = [];
  const nobody = am.createSubscription({ name: 'No name' }); claudeIn(nobody.dir, { login: A, cfg: null });
  const n = { id: nobody.id, dir: nobody.dir, backend: 'claude', there: (home) => path.join(home, '.vibespace', 'subs', nobody.id) };
  const typed = claudeAcct({ cfg: null, name: 'typed@example.invalid' }); am.setEmail(typed.id, 'typed@example.invalid');
  const typo = claudeAcct({ name: 'Typo' }); am.setEmail(typo.id, 'typed@example.invalid');
  for (const [what, acct, plant, o] of [
    ['the machine did not answer the look (Claude)', c, (d) => claudeIn(d, { login: B, cfg: B, at: OLD }), { look: 'no answer' }], ['the machine did not answer the look (Codex)', x, (d) => codexIn(d, { who: B, at: OLD }), { look: 'no answer' }],
    ['an answer that is no reading', c, (d) => claudeIn(d, { login: B, cfg: B, at: OLD }), { look: 'noise' }],
    ['no folder there', c, () => { }, {}], ['no folder there (Codex)', x, () => { }, {}],
    ['a login whose settings file names nobody', c, (d) => claudeIn(d, { login: B, cfg: null, at: OLD }), {}], ['a login with no settings file', c, (d) => claudeIn(d, { login: B, at: OLD }), {}],
    ['a Codex sign-in by key, naming nobody', x, (d) => file(d, 'auth.json', { auth_mode: 'apikey' }, OLD), {}], ['a login file that is no JSON', x, (d) => file(d, 'auth.json', '{"tokens": {"id_token": "', OLD), {}],
    ["a long-lived token beside another's settings file", c, (d) => claudeIn(d, { login: B, cfg: B, refresh: false, at: OLD }), {}],
    ['an account that names nobody itself', n, (d) => claudeIn(d, { login: B, cfg: B, at: OLD }), {}], ['an account whose address was only typed', typed, (d) => claudeIn(d, { login: B, cfg: B, at: OLD }), {}],
    ["an account's own sign-in there, another address typed for it", typo, (d) => claudeIn(d, { login: A, cfg: A, at: OLD }), {}],
  ]) { const home = machine(); plant(acct.there(home)); const r = await start(acct, home, o); rows.push({ what, good: r.started && !r.refused && r.sentLogin && r.looks.length === 1 && runsOn(acct, home) === A && (acct !== c || cfgOf(c, home) === A), r: short(r), cfg: cfgOf(acct, home) }); }
  ok(rows.every((q) => q.good), `never refused on a guess: ${rows.map((q) => q.what).join('; ')} — the login is sent, lands with its settings file, and the start goes on`, rows.filter((q) => !q.good));
  // the login there is NEWER and stays: whose it is the look could not say, so no settings file of ours goes beside it
  const stay = async (Lm) => {
    const out = [];
    for (const [what, plant, look] of [['a login that names nobody', { login: B, cfg: null, at: NEW, cfgAt: OLD }, 'answers'], ['a machine that did not answer', { login: B, cfg: B, at: NEW, cfgAt: OLD }, 'no answer']]) {
      const home = machine(); claudeIn(c.there(home), plant);
      const r1 = await start(c, home, { look, Lm }), named = cfgOf(c, home), r2 = await start(c, home, { Lm }), left = fs.readdirSync(c.there(home)).sort().join();
      out.push({ what, first: r1.started && runsOn(c, home) === B, named, second: r2.refused ? r2.refused.code : r2.started, left });
    }
    return out;
  };
  const kept = await stay(SL), red = await stay(bothFiles);
  ok(kept.every((q) => q.first && q.left === '.claude.json,.credentials.json') && kept[0].named === null && kept[0].second === true && kept[1].named === B && kept[1].second === 'held_login_other',
    "a newer login of nobody's name stays, and our settings file does not go beside it: once the machine answers, the next start says whose it is", kept);
  ok(red.every((q) => q.first && q.named === A && q.second === true), "RED (the settings file sent whatever stays there, a copy): the ship itself puts this account's name beside the other's login, and no later look can tell", red);
  // the login there is NOT newer: ours lands in its place, and the settings file beside it, however new, goes with it
  const lands = async (Lm) => {
    const out = [];
    for (const [what, o, look] of [["a long-lived token, nobody's by the settings file beside it", { refresh: false }, 'answers'], ['a machine that did not answer', {}, 'no answer']]) {
      const home = machine(); claudeIn(c.there(home), { login: B, cfg: B, at: OLD, cfgAt: NEW, ...o });
      const r1 = await start(c, home, { look, Lm }), on = runsOn(c, home), named = cfgOf(c, home), r2 = await start(c, home, { Lm }), left = fs.readdirSync(c.there(home)).sort().join();
      out.push({ what, first: r1.started && on === A, named, second: r2.refused ? r2.refused.code : r2.started, left });
    }
    return out;
  };
  const both = await lands(SL), half = await lands(leavesBeside);
  ok(both.every((q) => q.first && q.named === A && q.second === true && q.left === '.claude.json,.credentials.json'), "an older login makes way for ours with the newer settings file beside it: the folder is this account's whole, and the next start is taken", both);
  ok(half.every((q) => q.first && q.named === B && q.second === 'held_login_other'), "RED (that settings file left where it was, a copy): our login stands beside the other's name, and the next start is refused over a folder this ship had filled", half);
}

console.log("— ④ no login there, another's settings file left behind");
{
  const c = claudeAcct(), rows = [], reds = [], oldMarker = [];
  const there = [['no login file', { login: null }], ['a wiped login file', { wiped: true }], ['a login blanked by a sign-out', { login: '' }], ["…with its MCP servers' tokens left in it", { login: '', mcp: true }]];
  const plant = (d, o) => { claudeIn(d, { login: o.wiped ? null : o.login, mcp: o.mcp, cfg: B, at: NEW }); if (o.wiped) file(d, '.credentials.json', '{}', NEW); };
  for (const [what, o] of there) {
    const home = machine(); plant(c.there(home), o);
    const r1 = await start(c, home), cfg = JSON.parse(fs.readFileSync(path.join(c.there(home), '.claude.json'), 'utf8')), r2 = await start(c, home);
    rows.push({ what, good: r1.started && !r1.refused && runsOn(c, home) === A && cfg.oauthAccount.emailAddress === A && r2.started && !r2.refused, r: [short(r1), short(r2)] });
  }
  ok(rows.every((q) => q.good), `${rows.map((q) => q.what).join('; ')}: the account's login AND its settings file land, and the next start is taken`, rows.filter((q) => !q.good));
  for (const [, o] of there.slice(0, 2)) { const home = machine(); plant(c.there(home), o); const r1 = await start(c, home, { Lm: leavesBeside }), r2 = await start(c, home, { Lm: leavesBeside }); reds.push({ first: r1.started, on: runsOn(c, home), second: isHeld(r2, 'Work', B) }); }
  ok(reds.every((q) => q.first && q.on === A && q.second), "RED (that settings file left where it was, a copy — as the release did): our login lands beside the other's settings file, and the next start is refused over a folder this ship had filled", reds);
  { const home = machine(); plant(c.there(home), { login: '' }); const acct = am.resolveForSpawn(c.id, 'claude', { remote: true }); acct.remoteCreds.probe.marker = 'accessToken'; const r = await start(c, home, { spawnAccount: acct }); oldMarker.push(r.started, runsOn(c, home)); }
  ok(oldMarker[0] === true && oldMarker[1] === '', "RED (the release's mark of a login — the word alone): a login blanked by a sign-out there counted as one, kept ours out, and the start ran signed out", oldMarker);
  const mac = async (cfg, on) => { const home = machine(); claudeIn(c.there(home), { login: null, cfg, at: NEW }); return start(c, home, { mac: on }); };
  const m1 = await mac(B, true), m2 = await mac(A, true), m3 = await mac(B, false);
  ok(isHeld(m1, 'Work', B) && [m2, m3].every((r) => r.started && !r.refused), "on a Mac, whose Keychain holds the login out of sight, the settings file is the reading: another's is refused, this account's goes on; on any other machine the same folder holds no login", [m1, m2, m3].map(short));
}

console.log('— ⑤ the act the refusal names ends it');
const { getBackendMeta } = await import('../src/lib/agent-meta.js');
const MA_SRC = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8'), SLC_SRC = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
/** the REAL page act (src/lib/manage-agents.js _loginOnHostAs) over a stand-in terminal → what it opened, watched and said */
const act = (args) => {
  const got = { opened: [], watched: [], said: [] };
  const commands = between(MA_SRC, 'function remoteHomeLoginCommand(row, id) {', '\n// ── THE PER-ACCOUNT', 'the two sign-in commands');
  const body = between(MA_SRC, '  _loginOnHostAs({', '  _watchHostLogin(', 'the act');
  const page = new Function('t', 'showToast', 'getBackendMeta', `${commands}\nreturn {${body}};`)(tt, (m) => got.said.push(m), getBackendMeta);
  page._watchHostLogin = (...a) => got.watched.push(a); page.openSignInTerminal = (_, o) => got.opened.push(o);
  page._loginOnHostAs(args);
  return got;
};
{
  // the machine with its program: a stand-in that writes a sign-in's files where the real one writes them (CLAUDE_CONFIG_DIR / CODEX_HOME)
  const prog = path.join(SCR, 'prog'), SEED = path.join(SCR, 'seed'); fs.mkdirSync(prog);
  claudeIn(path.join(SEED, 'claude'), { login: A, cfg: A, at: NOW }); codexIn(path.join(SEED, 'codex'), { who: A, at: NOW });
  fs.writeFileSync(path.join(prog, 'claude'), `#!/bin/sh\n[ "$1 $2" = "auth login" ] || exit 9\ncat '${SEED}/claude/.credentials.json' > "$CLAUDE_CONFIG_DIR/.credentials.json"\ncat '${SEED}/claude/.claude.json' > "$CLAUDE_CONFIG_DIR/.claude.json"\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(prog, 'codex'), `#!/bin/sh\n[ "$1 $2" = "login --device-auth" ] || exit 9\ncat '${SEED}/codex/auth.json' > "$CODEX_HOME/auth.json"\n`, { mode: 0o755 });
  fs.symlinkSync(process.execPath, path.join(prog, 'node'));
  const c = claudeAcct({ at: NEW, cfgAt: OLD }), x = codexAcct(), rows = [], HELPER = 'data/bin/vibespace-claude-subscription-login.mjs', HELPER_SRC = fs.readFileSync(path.join(REPO, HELPER), 'utf8');
  /** the button's own command run on that machine: `ahead` = another stand-in program before the one above, `helper` = the sign-in helper's text */
  const press = (home, hl, { ahead = null, helper = HELPER_SRC } = {}) => {
    fs.mkdirSync(path.join(home, '.vibespace', 'bin'), { recursive: true }); fs.writeFileSync(path.join(home, '.vibespace', 'bin', path.basename(HELPER)), helper);
    const done = act({ hostId: hl.hostId, hostLabel: hl.hostName, id: hl.accountId, name: hl.name, backend: hl.backend }), opened = done.opened[0] || {};
    return { done, opened, run: cp.spawnSync('sh', ['-c', String(opened.initialCommand || 'exit 8')], { env: { HOME: home, PATH: `${ahead ? ahead + ':' : ''}${prog}:${BIN}` }, encoding: 'utf8', timeout: 20000 }) };
  };
  for (const [acct, plant, unseen] of [[c, (d) => claudeIn(d, { login: A, cfg: B, at: MID, cfgAt: NEW })], [c, (d) => claudeIn(d, { login: B, cfg: B, at: NEW })], [x, (d) => codexIn(d, { who: B, at: NEW })],
    [c, (d) => claudeIn(d, { login: B, cfg: A, at: NOW - 30 }), true]]) {   // the last: ⑥'s folder, which no look refuses — the same act from the machine's menu
    const home = machine(), dir = acct.there(home); plant(dir);
    const r1 = await start(acct, home), was = runsOn(acct, home), hl = unseen ? { hostId: 'ssh-m', hostName: 'the box', accountId: acct.id, name: 'Work' } : (r1.refused && r1.refused.heldLogin) || {};
    const { done, opened, run } = press(home, hl);
    const r2 = await start(acct, home), r3 = await start(acct, home, { mode: 'chat', pick: false });
    rows.push({ good: (unseen ? r1.started && was === B : !!r1.refused && r1.refused.code === 'held_login_other') && opened.hostId === 'ssh-m' && done.watched.length === (acct === c ? 1 : 0) && run.status === 0 && r2.started && !r2.refused && r3.started && !r3.refused && runsOn(acct, home) === A && (acct !== c || cfgOf(c, home) === A),
      what: acct.backend, r: [short(r1), run.status, run.stderr.slice(0, 200), short(r2), short(r3)] });
  }
  ok(rows.length === 4 && rows.every((q) => q.good === true), "the button's own command, run on that machine (the real sign-in helper; the Codex line; a stand-in program that writes a sign-in's files): the folder is this account's again and the next starts are taken — from our newer login under another's newer settings file, from the other's sign-in whole, Codex, and the one state no look can see", rows.filter((q) => q.good !== true));
  // a program that writes the login ALONE, and one somebody cancelled
  const other = (d) => claudeIn(d, { login: B, cfg: B, at: NOW - 30 }), hl = { hostId: 'ssh-m', hostName: 'the box', accountId: c.id, name: 'Work', backend: 'claude' };
  const alone = path.join(SCR, 'alone'), cancelled = path.join(SCR, 'cancelled'), idle = path.join(SCR, 'idle'), killed = path.join(SCR, 'killed'), wrong = path.join(SCR, 'wrong'), wrongAlone = path.join(SCR, 'wrong-alone'); for (const d of [alone, cancelled, idle, killed, wrong, wrongAlone]) fs.mkdirSync(d);
  claudeIn(path.join(SEED, 'wrong'), { login: B, cfg: B, at: NOW, nth: '~2' });
  const writes = (dir, from, files) => fs.writeFileSync(path.join(dir, 'claude'), ['#!/bin/sh', ...files.map((f) => `cat '${SEED}/${from}/${f}' > "$CLAUDE_CONFIG_DIR/${f}"`), ''].join('\n'), { mode: 0o755 });
  writes(wrong, 'wrong', ['.credentials.json', '.claude.json']); writes(wrongAlone, 'wrong', ['.credentials.json']); fs.writeFileSync(path.join(killed, 'claude'), `#!/bin/sh\nc=$(tr '\\0' ' ' < /proc/$PPID/cmdline 2>/dev/null || PATH=/bin:/usr/bin ps -o args= -p $PPID)\ncase "$c" in *'${path.basename(HELPER)}'*) kill -9 $PPID;; esac\nexit 0\n`, { mode: 0o755 });   // Ctrl+C in the terminal ends the helper too: nothing of it runs after. It ends the helper alone: a parent whose command line does not name that file stays
  fs.writeFileSync(path.join(idle, 'claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  claudeIn(path.join(SEED, 'again'), { login: A, at: NOW, nth: '~2' });
  fs.writeFileSync(path.join(alone, 'claude'), `#!/bin/sh\ncat '${SEED}/again/.credentials.json' > "$CLAUDE_CONFIG_DIR/.credentials.json"\n`, { mode: 0o755 }); fs.writeFileSync(path.join(cancelled, 'claude'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  const after = async (plant, o) => { const home = machine(); plant(c.there(home)); const p = press(home, hl, o), left = fs.readFileSync(path.join(c.there(home), '.claude.json'), 'utf8'), named = cfgOf(c, home), r2 = await start(c, home), r3 = await start(c, home, { mode: 'chat', pick: false });
    return { exit: p.run.status, named, marked: left.includes('vibespaceBeforeSignIn'), kept: left.includes('hasCompletedOnboarding'), next: [r2, r3].map((r) => (r.refused ? r.refused.code : r.started)).join(), on: runsOn(c, home) }; };
  const DROPS = "if (now && now !== had && (had || platform !== 'darwin')) delete file.oauthAccount; else delete named[BEFORE];";
  const keepsName = anchored(HELPER_SRC, DROPS, 'delete named[BEFORE];', 'the helper that leaves the name from before'), anyEnd = anchored(HELPER_SRC, DROPS, 'if (code === 0) delete file.oauthAccount; else delete named[BEFORE];', 'the helper that drops the name at any good end'), takesFirst = anchored(HELPER_SRC, '{ named[BEFORE] = true; return true; }', '{ delete file.oauthAccount; return true; }', 'the helper that takes the name away first');
  const f1 = await after(other, { ahead: alone }), f2 = await after((d) => claudeIn(d, { login: A, cfg: B, at: MID, cfgAt: NEW }), { ahead: alone }), f3 = await after(other, { ahead: alone, helper: keepsName });
  ok([f1, f2].every((q) => q.exit === 0 && q.named === null && !q.marked && q.kept && q.next === 'true,true' && q.on === A) && f3.exit === 0 && f3.next === 'held_login_other,held_login_other' && f3.on === A,
    "a program that writes the login alone leaves nobody else's name there: the settings file keeps the rest, and the next starts are taken; RED (the helper that leaves that name, a copy): both refused again, over a sign-in that is right", { f1, f2, f3 });
  const g1 = await after(other, { ahead: cancelled }), g2 = await after(other, { ahead: cancelled, helper: takesFirst });
  ok(g1.exit === 1 && g1.named === B && !g1.marked && g1.next === 'held_login_other,held_login_other' && g2.exit === 1 && g2.next === 'true,true' && g2.on === B,
    "a sign-in somebody cancelled leaves the folder as it was, still refused by name; RED (the name taken away before the program runs, a copy): the next starts run on the other's login, and no look can tell", { g1, g2 });
  const i1 = await after(other, { ahead: idle }), i2 = await after(other, { ahead: idle, helper: anyEnd });
  ok(i1.exit === 0 && i1.named === B && !i1.marked && i1.next === 'held_login_other,held_login_other' && i2.exit === 0 && i2.named === null && i2.next === 'true,true' && i2.on === B,
    "a program that ended well and signed nobody in leaves that name too, and the next starts are refused by it; RED (the name dropped at any good end, a copy): they run on the other's login", { i1, i2 });
  const kh = machine(), marked = () => fs.readFileSync(path.join(c.there(kh), '.claude.json'), 'utf8').includes('vibespaceBeforeSignIn'); other(c.there(kh));
  const k1 = press(kh, hl, { ahead: killed }), k2 = [marked(), cfgOf(c, kh)], k3 = await start(c, kh), k4 = press(kh, hl, { ahead: alone }), kn = cfgOf(c, kh), k5 = await start(c, kh);
  ok(k1.run.status !== 0 && k2[0] && k2[1] === B && isHeld(k3, 'Work', B) && k4.run.status === 0 && !marked() && k5.started && !k5.refused && runsOn(c, kh) === A && kn === null,
    'the helper killed between the mark and its end leaves both, and the folder is refused by the same name; the next press ends it, for a program that writes the login alone too', { exit: k1.run.status, k2, k3: short(k3), kn, k5: short(k5) });
  const e1 = await after(other, { ahead: wrong }), e2 = await after(other, { ahead: wrongAlone }), said = [fs.readFileSync(path.join(REPO, 'docs/accounts.md'), 'utf8').includes('pick **this**'), fs.readFileSync(path.join(REPO, 'docs/kb-features.md'), 'utf8').includes('or leave an equal name untouched, the name goes and the next start runs on it')];
  ok(e1.exit === 0 && e1.named === B && !e1.marked && e1.next === 'held_login_other,held_login_other' && e1.on === B, 'the other account signed in once more (the wrong one picked in the browser), both files written: refused again by its name', e1);
  ok(e2.exit === 0 && e2.named === null && e2.next === 'true,true' && e2.on === B && said.every(Boolean), "THE ACT'S OWN LIMIT, as docs/accounts.md and the handbook say it: that same sign-in by a program that writes the login alone takes the name away, and the next starts run on it", { e2, said });
  // on a Mac the login is in the Keychain (`had` before the program ran, null = it told none; `now` after): the file beside the settings file is a copy, here an older one
  const { runLogin } = await import(pathToFileURL(path.join(REPO, HELPER)).href);
  const inFolder = (go) => { const d = path.join(SCR, `in-${++mseq}`); claudeIn(d, { login: B, cfg: B, at: MID }); const args = (spawn) => ({ configDir: d, claudeCmd: 'claude', forgetBefore: true, platform: 'linux', env: {}, spawn, output() { } }); let code = null; try { go(args, d); } catch (e) { code = e.loginCode || String(e); }
    const left = JSON.parse(fs.readFileSync(path.join(d, '.claude.json'), 'utf8')), login = JSON.parse(fs.readFileSync(path.join(d, '.credentials.json'), 'utf8')).claudeAiOauth.accessToken; return [code, left.oauthAccount ? left.oauthAccount.emailAddress : null, JSON.stringify(left).includes('vibespaceBeforeSignIn'), login.replace(/^access-of-|~\d$/g, '')].join(); };
  const plain = path.join(SCR, 'plain.mjs'); fs.writeFileSync(plain, anchored(HELPER_SRC, '  } finally {\n    if (forgetBefore)', '  } catch (e) { throw e; }\n  {\n    if (forgetBefore)', 'the helper that settles the name only where the sign-in came back'));
  const cannot = (args) => args(() => ({ error: new Error('not found') })), plainRun = (await import(pathToFileURL(plain).href)).runLogin, s1 = inFolder((a) => runLogin(cannot(a))), s2 = inFolder((a) => plainRun(cannot(a)));
  ok(s1 === `claude-start,${B},false,${B}` && s2 === `claude-start,${B},true,${B}`, 'a program that cannot be started: the mark comes out and the name stays; RED (settled only where the sign-in came back, a copy): the mark was left', { s1, s2 });
  const two = (outer, inner) => inFolder((args, d) => { const end = (how) => { if (how === 'signed in') claudeIn(d, { login: A, at: NOW, nth: '~2' }); return { status: how === 'signed in' ? 0 : 1 }; }; runLogin(args(() => { runLogin(args(() => end(inner))); return end(outer); })); });
  const t1 = two('cancelled', 'signed in'), t2 = two('signed in', 'cancelled');
  ok(t1 === `,,false,${A}` && t2 === `,${B},false,${A}`, 'two of them on one folder, the login written alone: the one cancelled last changes nothing, and one cancelled first takes the shared mark, so the name stays and the next start is refused once more — never the other account\'s login without its name', { t1, t2 });
  const onMac = (had, now) => { const d = path.join(SCR, `mac-${++mseq}`), told = [had, now]; claudeIn(d, { login: B, cfg: B, at: MID });
    const exit = runLogin({ configDir: d, claudeCmd: 'claude', forgetBefore: true, platform: 'darwin', env: {}, spawn: () => ({ status: 0 }), readKeychain: () => { const w = told.shift(); if (!w) throw new Error('no such entry'); return { claudeAiOauth: { accessToken: `access-of-${w}` } }; }, output() { } });
    const left = JSON.parse(fs.readFileSync(path.join(d, '.claude.json'), 'utf8')); return [exit, left.oauthAccount ? left.oauthAccount.emailAddress : null, JSON.stringify(left).includes('vibespaceBeforeSignIn')]; };
  const macs = [onMac(B + '~2', A), onMac(null, A), onMac(B + '~2', B + '~2')];
  ok(JSON.stringify(macs) === JSON.stringify([[0, null, false], [0, B, false], [0, B, false]]), "on a Mac the name goes where the Keychain's login was replaced by a new one, and stays where it told none before, and where nothing changed though the file beside it was an older copy", macs);
}

console.log('— ⑥ what no look can see');
{
  const c = claudeAcct(), home = machine(); claudeIn(c.there(home), { login: B, cfg: A, at: NEW });
  const r = await start(c, home), own = machine(); claudeIn(c.there(own), { login: B, cfg: A, own: B, at: NEW });
  const r2 = await start(c, own), kb = fs.readFileSync(path.join(REPO, 'docs/kb-features.md'), 'utf8');
  ok(r.started && !r.refused && runsOn(c, home) === B && kb.includes('Only a new sign-in for that account ON that machine ends it'), "another's newer login under a settings file that names THIS account goes on as ours: Claude's login file names no account, so nothing there tells it from a renewal — the limit the handbook names, with what ends it", short(r));
  ok(isHeld(r2, 'Work', B), "a login file that DOES name its account is believed over the settings file: the same folder is refused then", short(r2));
}

console.log('— ⑦ a conversation still running there');
{
  const c = claudeAcct(), held = () => { const home = machine(); claudeIn(c.there(home), { login: B, cfg: B, at: NEW }); return home; };
  const RESUME = { resume: true, resumeId: 'fade0000-0000-4000-8000-0000000b9f45' };
  const attach = { data: { ...RESUME, keeperSid: 'sess-9-9' }, mode: 'chat' };
  const agentd = { lockedWhy: () => null, ensureAgentdOnHost: async () => { }, agentdDir: path.join(SCR, 'agentd'), attachBundle: '/n/attach.js' };
  const a1 = await start(c, held(), attach), a2 = await start(c, held(), { mode: 'chat', pick: false, data: RESUME, keeper: { sid: 'sess-8-8', kind: 'agentd' }, agentd });
  const said1 = readable(a1.line), cfg2 = JSON.parse(fs.readFileSync(a2.args[a2.args.indexOf('--config') + 1], 'utf8'));
  let setUp = 0; const n0 = await start(c, held(), { mode: 'chat', pick: false, data: RESUME, agentd: { ...agentd, ensureAgentdOnHost: async () => { setUp++; } } });
  const n1 = await start(c, held(), { mode: 'chat', data: RESUME }), mine = machine(); claudeIn(c.there(mine), { login: A, cfg: A, at: NEW });
  const n2 = await start(c, mine, { mode: 'chat', data: RESUME }), red = await start(c, held(), { ...attach, Lm: refusesAtOnce });
  ok([a1, a2].every((r) => r.started && !r.refused && !r.sentLogin && r.swept === 0) && a2.looks.length === 0 && /vibespace-remote-keeper" run '?sess-9-9'? /.test(said1) && !said1.includes('--caps mayrun -- ') && cfg2.sid === 'sess-8-8' && !('spawn' in cfg2),
    'a chat still RUNNING there is attached to — that very conversation, by the card or by the look for it: no login is sent, nothing swept, and no program starts', [short(a1), said1.slice(-160), short(a2), cfg2.sid]);
  ok(isHeld(n0, 'Work', B) && n0.swept === 0 && setUp === 0, 'on the device road a new start is refused before the device agent is asked for', [short(n0), setUp]);
  ok(isHeld(n1, 'Work', B) && n1.swept === 0 && n2.started && !n2.refused && n2.swept > 0, 'a new start of it is refused BEFORE the sweep that ends its other writers (the same start on our own sign-in sweeps)', [short(n1), n1.swept, short(n2), n2.swept]);
  ok(!!red.refused && red.refused.code === 'held_login_other' && !red.started, 'RED (a copy that refuses at once): the running chat is locked out', short(red));
}

console.log('— ⑧ what the look reads, and what leaves that machine');
{
  const c = claudeAcct(), x = codexAcct(), rows = [];
  for (const [acct, plant] of [[c, (d) => claudeIn(d, { login: B, cfg: B, org: 'org-2', at: NEW, pretty: true })], [x, (d) => codexIn(d, { who: B, at: NEW })]]) {
    const home = machine(); plant(acct.there(home));
    const r = await start(acct, home), look = r.looks[0] || {};
    rows.push({ built: RC.isBuilt(look.script || ''), read: CREDS[acct.backend].heldLook.who(look.out || ''), leak: /access-of|refresh-of|SIGNATURE-PART/.test(look.out || ''), refused: isHeld(r, acct === c ? 'Work' : 'Work GPT', B) });
  }
  ok(rows.every((q) => q.built && !q.leak && q.refused && q.read.email === B), "the look's answer names the account and holds no token and no signature; its line is the one builder's form (any login shell reads it alike); a file written over many lines is read too", rows);
  // a start file of that machine that printed words with no line end before the answer
  const glued = [];
  for (const [acct, plant] of [[c, (d) => claudeIn(d, { login: B, cfg: B, at: NEW })], [x, (d) => codexIn(d, { who: B, at: NEW })]]) {
    const home = machine(); plant(acct.there(home)); const r = await start(acct, home, { look: 'glued' }), out = (r.looks[0] || {}).out || '', who = (s) => CREDS[acct.backend].heldLook.who(s);
    glued.push({ refused: isHeld(r, acct === c ? 'Work' : 'Work GPT', B), read: (who(`Welcome${out}`) || {}).email, red: who(`Welcome${out.replace(/^\n/, '')}`) });
  }
  ok(glued.every((q) => q.refused && q.read === B && q.red === null), "words a start file there printed without a line end do not hide the answer: refused by name, Claude and Codex; RED (the same answer without the line end it begins with): no reading, so the start went on", glued);
  // every word that stands where sh starts a program (a line's start, after | ; & ( and the keywords), assignments aside: file tools and the
  // shell's own, nothing else — a form, not a list of what is forbidden
  const FILE_TOOLS = ['tr', 'grep', 'head', 'cut', 'uname', 'printf', 'if', 'then', 'elif', 'else', 'fi', 'exit'];
  const startsOf = (script) => [...new Set([...script.matchAll(/(?<=(?:^|[|;&(]|\b(?:if|then|elif|else|do)\b)\s*)([a-z][\w./-]*)(?![\w./-]*=)/g)].map((m) => m[1]))];
  const run = [startsOf(CREDS.claude.heldLook.script), startsOf(CREDS.codex.heldLook.script)], planted = startsOf(`${CREDS.codex.heldLook.script} | curl -d @- x`);
  ok(run.every((w) => w.includes('tr') && w.includes('grep') && w.every((x) => FILE_TOOLS.includes(x))) && planted.includes('curl'), 'it reads files on that machine alone: its scripts start file tools and nothing else (a planted line that sends the answer away is seen)', { run, planted });
}

console.log("— ⑨ the page: the refusal's button, and the machine's own menu");
{
  const card = heldLoginCard({ reqId: 1, h: { id: 'ssh-m', name: 'the box' }, account: { id: 'sub-1', name: 'Work' }, backend: 'claude', other: { email: B } });
  const DOOR = between(SLC_SRC, "        const held = msg.code === 'held_login_other'", '        // r11208 S3', "the refusal's button");
  const doorOf = (msg) => { const got = []; const d = new Function('msg', 't', `${DOOR}\nreturn heldDoor;`).call({ _loginOnHostAs: (a) => got.push(a) }, msg, tt); if (d) d.run(); return { label: d && d.label, got }; };
  const d1 = doorOf(card), d2 = doorOf({ type: 'error', code: 'mount_down' });
  ok(d1.label === 'Log in on the box as “Work”…' && card.message.includes(`“${d1.label}”`) && JSON.stringify(d1.got) === JSON.stringify([{ hostId: 'ssh-m', hostLabel: 'the box', id: 'sub-1', name: 'Work', backend: 'claude' }]) && !d2.label,
    "the refusal's button carries the act's own name as the sentence says it, and starts that act for that account on that machine; another refusal has none", { d1, d2 });
  // where it stands: the toast (ONE for a burst of refused starts), the failed window's body, over the Resume bar of a conversation brought back as history
  const toasts = [], TOAST = between(SLC_SRC, '        else if (heldDoor) {', "        else if (msg.code === 'cli-missing')", 'the toast').trim().replace(/^else /, '');
  const toast = new Function('heldDoor', 'held', 'text', 'showToast', TOAST), page = {};
  for (const [h, a] of [['ssh-m', 'sub-1'], ['ssh-m', 'sub-1'], ['ssh-m', 'sub-2'], ['ssh-n', 'sub-1']]) toast.call(page, { label: 'L', run() { } }, { hostId: h, accountId: a }, card.message, (m, o) => toasts.push(o.action.label === 'L' && m === card.message));
  const el = (tag) => ({ tag, kids: [], style: {}, parentNode: null, get isConnected() { return !!this.parentNode; }, append(...k) { for (const q of k) { q.parentNode = this; this.kids.push(q); } }, appendChild(q) { this.append(q); }, insertBefore(q, b) { q.parentNode = this; this.kids.splice(b ? this.kids.indexOf(b) : this.kids.length, 0, q); }, remove() { if (this.parentNode) this.parentNode.kids.splice(this.parentNode.kids.indexOf(this), 1); this.parentNode = null; } });
  const doc = { createElement: el }, door = { label: 'L', run() { } }, content = el('div');
  new Function('heldDoor', 'winInfo', 'document', between(SLC_SRC, "        if (heldDoor) { const d = document.createElement('div');", '\n', "the failed window's body"))(door, { content }, doc);
  const inBody = content.kids[0] && content.kids[0].kids[0], BACK = between(SLC_SRC, '          if (heldDoor) this.sessions.get(winInfo.id)', '\n          return true;\n', 'the brought-back window'), CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  const bars = new Function('document', 'resumeAccountBar', `return {${between(CV, '  _showActBar(act) {', '\n  }\n', "the act's bar")}\n  },\n${between(CV, '  _signInDone(of) {', '\n', 'the word of a finished sign-in')},\n${between(CV, '  _showAccountRefusalBar(verdict, ids) {', '\n  }\n', "the account's bar")}\n  }};`)(doc, () => el('another account'));
  /** the lines that follow the rescue, over a window whose bars are the real ones; `serves` = what the page's own account check answers */
  const brought = async (text, d, serves) => {
    const box = el('div'), resume = el('resume'), status = el('status'), view = Object.assign(Object.create(bars), { _container: box, _resumeBar: resume, _statusBar: { element: status }, app: {}, ws: { onGlobal() { }, offGlobal() { } } }); box.append(resume, status);
    if (d) view._showActBar({ label: 'an older one', run() { } });
    new Function('heldDoor', 'winInfo', 'text', 'msg', 'backend', 'resumeId', 'hostId', text).call({ sessions: new Map([['w1', view]]), _winIs: () => true, resumeAccountCheck: async () => ({ ok: serves }) }, d, { id: 'w1' }, card.message, card, 'claude', 'fade0000', 'ssh-m');
    await new Promise((r) => setImmediate(r)); return { order: box.kids.map((k) => k.tag).join(), kids: box.kids };
  };
  const b1 = await brought(BACK, door, true), b2 = await brought(BACK, door, false), b3 = await brought(BACK, null, false), order = b1.order, [why, inBar] = b1.kids[0].kids;
  const actAlone = await brought(anchored(BACK, "?._showActBar?.({ ...heldDoor, why: text });", "?._showActBar?.({ ...heldDoor, why: text }); if (heldDoor) return;", 'the act alone'), door, false);
  ok(b2.order === 'div,another account,status' && b2.kids[0].kids[1].onclick === door.run && b3.order === 'another account,status' && actAlone.order === 'div,resume,status',
    "a conversation brought back keeps both ways on: the sign-in act, and below it the account bar's own doors (resume on another account) where the page's check says this account cannot serve; RED (the act alone, a copy of the lines): those doors were gone", { b2: b2.order, b3: b3.order, red: actAlone.order });
  // the act done: the watch's own answer reaches the bar of the conversation that was refused
  const WATCH = between(MA_SRC, '  _watchHostLogin(hostId, hostLabel, accountId = null', '\n  },\n', 'the sign-in watch'), TELLS = 'for (const v of this.sessions?.values?.() || []) v?._signInDone?.(of);';
  /** `known` = the page had that machine's verdicts, so the account bar stands too; `right` = the account serves there afterwards; `of` = the act bar's own machine and account */
  const signedIn = async (text, { known = true, right = true, of = 'ssh-m sub-1' } = {}) => {
    const box = el('div'), resume = el('resume'), status = el('status'), ticks = [], seen = [], verdict = (usable) => ({ 'sub-1': { usable } });
    const app = { _hostVerdicts: { 'ssh-m': verdict(false), 'ssh-n': verdict(false) }, _hostLabel: () => 'the box', _agentsRefreshHook: () => true, _resumeAccountVerdict: (q) => ({ ok: app._hostVerdicts[q.hostId]['sub-1'].usable }) };
    const view = Object.assign(Object.create(bars), { _container: box, _resumeBar: resume, _statusBar: { element: status }, app, ws: { onGlobal() { }, offGlobal() { } }, _showResumeBar() { this._resumeBar = el('resume'); box.insertBefore(this._resumeBar, status); } });
    box.append(resume, status); view._showActBar({ ...door, of }); if (known) view._showAccountRefusalBar({ ok: false }, { backend: 'claude', hostId: 'ssh-m' }); app.sessions = new Map([['w1', view], ['w2', {}]]);
    const answers = [{ state: 'running', ok: false }, { state: 'success', ok: right }], order = () => box.kids.map((k) => k.tag).join();
    new Function('t', 'showToast', 'fetchJson', 'setInterval', 'clearInterval', 'sayHostFoldUnjudged', `return {${text}\n  }};`)(tt, () => { }, async () => { const a = answers.shift(); return { verdicts: verdict(a.ok), hostSubLoginStatus: { 'sub-1': { state: a.state, attempt: 'try-0001' } } }; }, (f) => ticks.push(f), () => { }, () => { })
      ._watchHostLogin.call(app, 'ssh-m', 'the box', 'sub-1', 'try-0001');
    for (let i = 0; i < 2; i++) { seen.push(order()); await ticks[0](); } seen.push(order());
    return { seen, other: app._hostVerdicts['ssh-n']['sub-1'].usable };
  };
  const w1 = await signedIn(WATCH), w2 = await signedIn(anchored(WATCH, TELLS, '', 'the watch that tells no open conversation'));
  const w3 = await signedIn(WATCH, { known: false }), w4 = await signedIn(WATCH, { right: false }), w5 = await signedIn(WATCH, { known: false, of: 'ssh-m sub-2' });
  ok(w1.seen.join(' | ') === 'div,another account,status | div,another account,status | resume,status' && w1.other === false && w2.seen[2] === 'div,another account,status',
    "the sign-in done, the refused conversation's bar is Resume again by the watch's own answer, for that machine alone; RED (the watch that tells no open conversation, a copy): the refusal stood on", { w1, w2 });
  ok(w3.seen[1] === 'div,resume,status' && w3.seen[2] === 'resume,status' && w4.seen[2] === 'div,another account,status' && w5.seen[2] === 'div,resume,status',
    "…and the act's own bar goes with it, also where the page had not asked that machine; both stand where the answer still says no, and another account's act stays", { w3, w4, w5 });
  ok(toasts.length === 3 && toasts.every(Boolean) && !!inBody && inBody.textContent === 'L' && inBody.onclick === door.run
    && order === 'div,resume,status' && why.textContent === card.message && why.className === 'chat-resume-note' && inBar.textContent === 'L' && inBar.onclick === door.run, "it stands on the toast (one for a burst, one for each account and machine), in the failed window's body, and over the Resume bar of a conversation brought back as history — there with its reason beside it, for each window of the burst", { toasts, inBody: !!inBody, order, why: why && why.textContent });
  const LOOP = between(MA_SRC, "        for (const sa of claudeAccts.filter((x) => x.type === 'subscription')) {", "        items.push({ label: t('New subscription — log in on {host}…'", "the machine's menu");
  const OTHER = '          if (!other && hostSubIds.includes(sa.id)) continue;', OLD_SKIP = '          if (hostSubIds.includes(sa.id)) continue;';
  const own = { 'sub-1': 'here@example.invalid', 'sub-4': 'here@example.invalid' };   // the machine's OWN login: of the refused account's address, and of one that has no folder there
  const menu = (text) => { const items = [], acts = []; new Function('items', 'claudeAccts', 'hostSubIds', 'hostOwnEmail', 'acctEmailOf', 'racct', 't', 'done', 'hostLabel', 'selectedHost', text)
    .call({ _loginOnHostAs: (a) => acts.push(a) }, items, [{ id: 'sub-1', name: 'Work', type: 'subscription' }, { id: 'sub-2', name: 'Home', type: 'subscription' }, { id: 'sub-3', name: 'New', type: 'subscription' }, { id: 'sub-4', name: 'Own', type: 'subscription' }], ['sub-1', 'sub-2'], 'here@example.invalid', (a) => own[a.id] || null,
      { verdicts: { 'sub-1': { usable: false, reason: 'held-identity-mismatch' }, 'sub-2': { usable: true } } }, tt, () => { }, 'the box', 'ssh-m'); for (const i of items) i.action(); return { labels: items.map((i) => i.label), acts }; };
  const m1 = menu(LOOP), m2 = menu(anchored(LOOP, OTHER, OLD_SKIP, "the release's skip"));
  ok(m1.labels.join() === 'Log in on the box as “Work”…,Log in on the box as “New”…' && m1.acts[0].id === 'sub-1' && m1.acts[0].hostId === 'ssh-m' && m2.labels.join() === 'Log in on the box as “New”…',
    "the machine's «Add account…» offers the act for an account whose folder there holds another's sign-in, and still not for one that is right there or is the machine's own login; RED (the release's skip): it was hidden exactly then", { m1, m2 });
  // each account row's ⋯ on that machine: a Claude row's (whoever its folder there is signed in as) and a ChatGPT row's
  const rowItem = (a, o) => { const items = [{ label: 'Check' }], acts = []; new Function('items', 'a', 'id', 'isSub', 'selectedHost', 'hostLabel', 't', 'done', 'ctx', 'allowSubRemote', (o.edit || ((x) => x))(between(MA_SRC, a, '   // B-9f45', "a row's ⋯"))).call({ _loginOnHostAs: (x) => acts.push(x), sidebar: { _hostsData: { hosts: [{ id: 'ssh-m', transport: o.transport || 'ssh' }] } } }, items, { name: 'Work', ...o.row }, 'sub-1', true, o.host, 'the box', tt, () => { }, { racct: o.host ? { verdicts: { 'sub-1': { usable: true, how: o.how || 'ship' } } } : null }, !!o.shipping);
    const it = items.find((x) => x.label !== 'Check'); if (it) it.action(); return { label: it ? it.label : null, act: acts[0] || null }; };
  const CLAUDE_ROW = 'if (isSub && selectedHost && !a?.pooled) items.splice(1, 0,', CODEX_ROW = "const how = selectedHost ? ctx.racct?.verdicts?.[id]?.how : null, sent = how === 'ship' ||";
  const rowsOf = [CLAUDE_ROW, CODEX_ROW].map((a) => [rowItem(a, { host: 'ssh-m' }), rowItem(a, { host: null }), rowItem(a, { host: 'ssh-m', row: { pooled: true }, how: 'pool-local-only' })]);
  // a ChatGPT account the machine's OWN login is too: with shipping on over ssh the create sends its login all the same, into that folder
  const own1 = { host: 'ssh-m', how: 'host-login' }, linkedGpt = { on: rowItem(CODEX_ROW, { ...own1, shipping: true }).label, off: rowItem(CODEX_ROW, own1).label, paired: rowItem(CODEX_ROW, { ...own1, shipping: true, transport: 'dial' }).label,
    red: rowItem(CODEX_ROW, { ...own1, shipping: true, edit: (x) => anchored(x, "how === 'host-login' && allowSubRemote", 'false', 'the verdict «ship» alone') }).label };
  ok(rowsOf.every(([on, here, pool]) => on.label === 'Log in on the box as “Work”…' && on.act && on.act.id === 'sub-1' && on.act.hostId === 'ssh-m' && here.label === null && pool.label === null) && rowsOf[0][0].act.backend === undefined && rowsOf[1][0].act.backend === 'codex' && linkedGpt.on === 'Log in on the box as “Work”…' && linkedGpt.off === null && linkedGpt.paired === null && linkedGpt.red === null && !MA_SRC.includes("t('Log in on {host} as this account…'"),
    "each account row's ⋯ on that machine offers the same act by the one name the refusal says, Claude's and ChatGPT's — ChatGPT's only where a start uses that folder (its login is sent) — with shipping on over ssh also where the machine's own login is that account (RED, the verdict «ship» alone: hidden, and the refusal names it), never with shipping off or on a paired machine; on this machine, or for a pool, it does not", { rowsOf, linkedGpt });
  const wc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  ok((wc.match(/\bheldLoginCard\(\{ reqId: data\.reqId, h: hosts\.get\(data\.hostId\), account: (?:accounts\.get\(data\.accountId\)|spawnAccount), backend, other: \{ email: v\.dirEmail \}, ws \}\)/g) || []).length === 2 && !/actually belongs to \$\{/.test(wc), "the create's own look (shipping off) says the same refusal, with the same act, at both its places");
  // …and that look hands the RAW record, whose address is only ever typed: an account signed in here with nothing typed is known by its sign-in
  const ACC = 'src/accounts.js', typedOnly = MC.load(ACC, anchored(fs.readFileSync(path.join(REPO, ACC), 'utf8'), 'norm((!authNow.oatFile && authNow.email) || a.email || ', 'norm(a.email || ', "the verdict's typed address"), 'typed-only').AccountManager;
  const c = claudeAcct(), at = (email) => ({ subscription: {}, codex: {}, hostSubs: [c.id], hostSubEmails: { [c.id]: email }, transport: 'ssh' }), raw = am.get(c.id);
  const v1 = am.evaluateOnHost(raw, at(B), {}), v2 = am.evaluateOnHost(raw, at(A), {}), v3 = typedOnly.prototype.evaluateOnHost.call(am, raw, at(B), {});
  ok(!raw.email && v1.usable === false && v1.reason === 'held-identity-mismatch' && v1.dirEmail === B && v2.usable && v2.how === 'host-held' && v2.heldVerified, "with shipping off, an account signed in here with nothing typed is refused over another's sign-in there, and runs on its own", { v1, v2 });
  ok(v3.usable === true && v3.how === 'host-held', "RED (the release's look, the typed address alone): that start ran on the other's sign-in", v3);
  // OUR long-lived-token file is no sign-in, and a settings file beside it may name whoever signed in there before: the typed address counts
  const k = claudeAcct({ name: 'Long', login: null, cfg: B }), there = (email) => ({ ...at(email), hostSubs: [k.id], hostSubEmails: { [k.id]: email } });
  file(k.dir, '.credentials.json', { claudeAiOauth: { accessToken: 'long-of-first', expiresAt: (NOW + 9e5) * 1000, scopes: ['user:inference'] }, vibespaceOat: { v: 1, mintedAt: 1, account: k.id } }, MID); am.setEmail(k.id, A);
  const fileNamed = MC.load(ACC, anchored(fs.readFileSync(path.join(REPO, ACC), 'utf8'), '(!authNow.oatFile && authNow.email)', 'authNow.email', 'the settings file beside our own file'), 'file-named').AccountManager;
  const k1 = am.evaluateOnHost(am.get(k.id), there(A), {}), k2 = am.evaluateOnHost(am.get(k.id), there(B), {}), k3 = fileNamed.prototype.evaluateOnHost.call(am, am.get(k.id), there(A), {});
  ok(k1.usable && k1.how === 'host-held' && k2.reason === 'held-identity-mismatch' && k3.usable === false && k3.reason === 'held-identity-mismatch', "an account whose folder here holds only our long-lived token goes by its typed address, not by an older settings file beside it; RED (that file read as its sign-in): its own sign-in there was refused", { k1, k2, k3 });
}

console.log('— ⑩ who is told what, and what stays behind');
{
  const c = claudeAcct(), co = claudeAcct({ name: 'Seat', org: 'org-1' }), other = (d) => claudeIn(d, { login: B, cfg: B, at: NEW }), plain = (r) => JSON.stringify(r.refused || null);
  const asks = async (acct, plant, o = {}) => { const home = machine(); plant(acct.there(home)); return { home, ...(await start(acct, home, o)) }; };
  // a create with no page behind it
  const quiet = [await asks(c, other, { headless: true }), await asks(c, other, { headless: true, mode: 'chat', pick: false }), await asks(co, (d) => claudeIn(d, { login: A, cfg: A, org: 'org-2', at: NEW }), { headless: true })], page = await asks(c, other);
  const L_REL = 'src/spawn/line.js', saysAll = MC.load(L_REL, anchored(fs.readFileSync(path.join(REPO, L_REL), 'utf8'), '!(ws && ws._headless === true) && ', '', 'the refusal that asks nothing about its caller'), 'says-all').heldLoginCard({ ws: { _headless: true }, reqId: 7, h: { id: 'ssh-m', name: 'the box' }, account: { id: c.id, name: 'Work' }, backend: 'claude', other: { email: B } });
  const sinks = ['src/server/conversation-ops.js', 'src/server/inbox-reopen.js'].map((f) => (fs.readFileSync(path.join(REPO, f), 'utf8').match(/\b_headless: true\b/g) || []).length);
  ok(quiet.every((r) => r.refused && r.refused.code === 'held_login_other' && !r.started && !plain(r).includes('@') && r.refused.message.includes('belongs to another account') && !('other' in r.refused.i18n.params) && !/\{\w+\}/.test(r.refused.message)) && quiet[0].refused.message.includes('“Work”') && quiet[2].refused.message.includes('“Seat”') && isHeld(page, 'Work', B) && sinks.join() === '1,1',
    "a create with no page (an automation's, a For-you reply's) is told the code and this account's name, never the other sign-in's address; the owner's page is told whose it is", { quiet: quiet.map(plain), sinks });
  ok(saysAll.message.includes(B), 'RED (the refusal that asks nothing about its caller, a copy): the address went to that caller', saysAll.message);
  // the organization's sentence, by the verdict's own reason
  const seatOnly = (d) => claudeIn(d, { login: A, cfg: A, seat: 'seat-of-somebody-else', org: 'org-1', at: NEW }), byAddress = MC.load(SSH_REL, anchored(SSH_SRC, 'otherOrg: sameAddress && !!a.org && !!b.org && a.org !== b.org }', 'otherOrg: sameAddress }', 'the sentence by an equal address alone'), 'by-address');
  const s1 = await asks(co, seatOnly), s2 = await asks(co, seatOnly, { Lm: byAddress });
  ok(!!s1.refused && !s1.started && s1.refused.message.includes('belongs to another account') && !/another organization/.test(plain(s1)) && !!s2.refused && /in another organization/.test(plain(s2)),
    'one address and one organization, another person: refused as another account, not «in another organization»; RED (the sentence chosen by an equal address alone, a copy): it said so', [plain(s1), plain(s2)]);
  // what a refused start had sent: the conversation's own file goes again, by the take-back the ladder handed the create (主开发 r16862 (4); that the create runs it on this way out too: test-start-laid-there ②)
  const noTakeBack = MC.load(SSH_REL, anchored(SSH_SRC, " if (typeof laid === 'function') laid(takeBack);", '', 'the ladder that hands no take-back'), 'no-take-back');
  const its = async (o) => { const r = await asks(c, other, { integration: true, ...o }); if (r.back) await r.back(); return { held: isHeld(r, 'Work', B), handed: !!r.back, sent: r.calls.some((q) => q.prog === 'tar' && q.args.includes('.tok-sess-1-1')), takenBack: r.calls.filter((q) => q.script && RC.isBuilt(q.script) && q.script.includes('rm -f "$HOME/.vibespace/bin/$t"') && q.script.includes('.tok-sess-1-1')).length, left: fs.existsSync(path.join(r.home, '.vibespace', 'bin', '.tok-sess-1-1')), tools: fs.existsSync(path.join(r.home, '.vibespace', 'bin', 'vibespace-docs')) }; };
  const t1 = await its({}), t2 = await its({ mode: 'chat', pick: false }), t3 = await its({ Lm: noTakeBack });
  ok([t1, t2].every((q) => q.held && q.sent && q.handed && q.takenBack === 1 && !q.left && q.tools) && t3.held && t3.sent && !t3.handed && t3.left === true, "with VibeSpace's tools going along, a refused start's take-back removes the conversation's own file it had sent, by one built command; RED (a copy that hands no take-back): the file stays on that machine", { t1, t2, t3 });
  // a look that gave no reading (the start's own priority line, said once a machine by src/server/spawn-priority.js, is another matter's: every line but that one is counted)
  const heard = async (o, acct = c, plant = other) => { const out = [], was = console.warn; console.warn = (...a) => { const l = a.join(' '); if (!l.startsWith('[spawn-priority] ')) out.push(l); }; try { await asks(acct, plant, { hostId: 'ssh-q', ...o }); } finally { console.warn = was; } return out; };
  const j = [await heard({ look: 'no answer' }), await heard({ look: 'no answer', mode: 'chat' }), await heard({ look: 'noise' }), await heard({ look: 'no answer', hostId: 'ssh-r' }), await heard({}), await heard({ look: 'noise' })];
  const line = (code, m, id = c.id) => `[remote] ${code}: machine ${m}, account ${id} — whether another account's sign-in is kept there could not be told, the start went on`;
  ok(JSON.stringify(j) === JSON.stringify([[line('held_look_no_answer', 'ssh-q')], [], [line('held_look_no_reading', 'ssh-q')], [line('held_look_no_answer', 'ssh-r')], [], []]),
    'a look that gave no reading leaves ONE journal line for a machine and a code — the code, the machine\'s id and the account\'s, no address and not the fault\'s own words; a look that was read leaves none', j);
  // a machine whose start file greets, and no login there: nothing to say, and the one line stays for a true one
  const x = codexAcct(), empty = () => { }, greets = { hostId: 'ssh-g', look: 'glued' }, g = [await heard(greets, c, empty), await heard(greets, x, empty), await heard({ hostId: 'ssh-g', look: 'noise' }, c, empty)], alone = [c, x].map((a) => CREDS[a.backend].heldLook.who('Welcome to this machine\n'));
  ok(JSON.stringify(g) === JSON.stringify([[], [], [line('held_look_no_reading', 'ssh-g')]]) && alone.every((w) => w === null), "no login in the folder of a machine that greets leaves no line, Claude and Codex, and a later answer that is none still leaves its own; RED (the greeting alone, the answer without the look's own word for it): no reading, so the line was false and spent", { g, alone });
  // a side that names nobody
  const nobody = am.createSubscription({ name: 'No name' }); claudeIn(nobody.dir, { login: A, cfg: null });
  const n = { id: nobody.id, dir: nobody.dir, backend: 'claude', there: (home) => path.join(home, '.vibespace', 'subs', nobody.id) }, noName = (d) => claudeIn(d, { login: B, cfg: null, at: NEW });
  const mute = MC.load(SSH_REL, anchored(SSH_SRC, "if (!there.none && !(named(a) && named(b))) sayNoLook('held_look_unnamed', h, spawnAccount); ", '', 'the look that says nothing of a side without a name'), 'mute');
  const thrown = async () => { am._shippedAs = () => { throw new Error('not read'); }; try { return await heard({ hostId: 'ssh-u4' }); } finally { delete am._shippedAs; } };
  const un = [await heard({ hostId: 'ssh-u1' }, c, noName), await heard({ hostId: 'ssh-u2' }, n), await heard({ hostId: 'ssh-u3' }, x, (d) => file(d, 'auth.json', { auth_mode: 'apikey' }, NEW)), await thrown(), await heard({ hostId: 'ssh-u5' }, n, empty), await heard({ hostId: 'ssh-u6' }, c, (d) => claudeIn(d, { login: A, cfg: A, org: 'org-1', at: NEW })), await heard({ hostId: 'ssh-u7', Lm: mute }, c, noName)];
  ok(JSON.stringify(un) === JSON.stringify([[line('held_look_unnamed', 'ssh-u1')], [line('held_look_unnamed', 'ssh-u2', n.id)], [line('held_look_unnamed', 'ssh-u3', x.id)], [line('held_look_unnamed', 'ssh-u4')], [], [], []]),
    "a login there that names nobody, an account here that names nobody, or whose own sign-in could not be read: one line by its own code; none where no login is there, nor where both sides name one address; RED (a copy without it): no trace", un);
  const many = []; new Function('console', `${between(SSH_SRC, 'const LOOKS_SAID = new Set();', 'function sshLadder(c) {', "the look's journal line")}\nfor (let i = 0; i < 2000; i++) sayNoLook('held_look_no_answer', { id: 'm' + i }, { id: 'a' });`)({ warn: (x) => many.push(x) });
  ok(many.length === 500, 'those lines are bounded for the life of the hub', many.length);
  // a login file there that cannot be read is no «no login»
  if (typeof process.getuid === 'function' && process.getuid() === 0) console.log('    · SKIP a login file that cannot be read — root reads a 000 file');
  else {
    const byName = MC.load(SSH_REL, anchored(SSH_SRC, 'if [ -r "${rdir}/${rc.probe.file}" ] && !', 'if [ -f "${rdir}/${rc.probe.file}" ] && !', 'the heal that asks only for a file'), 'by-name');
    const shut = async (Lm) => { const home = machine(), f = path.join(c.there(home), '.credentials.json'); other(c.there(home)); fs.chmodSync(f, 0o000); const r = await start(c, home, { Lm }), st = fs.statSync(f); fs.chmodSync(f, 0o600); return { started: r.started, mode: st.mode & 0o777, at: Math.round(st.mtimeMs / 1000) === NEW, on: runsOn(c, home) }; };
    const u1 = await shut(SL), u2 = await shut(byName);
    ok(u1.started && u1.mode === 0 && u1.at && u1.on === B && u2.started && u2.on === A, 'a login file there that cannot be read stays as it is; RED (the heal that asks only for a file, a copy): it was deleted as one that holds no login', { u1, u2 });
  }
  // no mark in the folder ⇒ neither rule: nothing is left out of the send, nothing there is taken away
  const blind = MC.load(SSH_REL, anchored(SSH_SRC, 'if TZ=UTC touch -t ${ours} "$o"; then if [', 'TZ=UTC touch -t ${ours} "$o"; if :; then if [', 'the rule that goes on without its mark'), 'blind');
  const unmarked = async (Lm) => { const o = await asks(c, (d) => claudeIn(d, { login: B, cfg: B, refresh: false, at: OLD, cfgAt: NEW }), { Lm, first: NOMARK }), n = await asks(c, (d) => claudeIn(d, { login: B, at: NEW }), { Lm, first: NOMARK }); return [o.started, runsOn(c, o.home), cfgOf(c, o.home), n.started, runsOn(c, n.home), cfgOf(c, n.home)].join(); };
  const n1 = await unmarked(SL), n2 = await unmarked(blind);
  ok(n1 === `true,${A},${B},true,${B},${A}` && n2 !== n1, 'where no mark can be made in that folder each file goes by its own age, as before this rule: none left out, none taken away; RED (the rule that goes on without its mark, a copy): one of the two happens', { n1, n2 });
  // a sign-in made there between the look and the write
  const gap = machine(), m1 = await start(c, gap, { between: () => { if (!fs.existsSync(c.there(gap))) other(c.there(gap)); } }), on = runsOn(c, gap), named = cfgOf(c, gap), m2 = await start(c, gap), kb = fs.readFileSync(path.join(REPO, 'docs/kb-features.md'), 'utf8');
  ok(m1.started && !m1.refused && on === B && named === B && isHeld(m2, 'Work', B) && kb.includes('made there between the look and the write'), 'a sign-in made there between the look and the write stays, that one start runs on it, and the next is refused by name — said in the handbook', [short(m1), on, named, short(m2)]);
}

console.log('— ⑪ a machine with no device agent: a login there is one only while it holds a token');
{
  const HOSTS_REL = 'src/hosts.js', HOSTS_SRC = fs.readFileSync(path.join(REPO, HOSTS_REL), 'utf8'), { HostManager } = require('../src/hosts.js'), { credsFacts } = require('../src/machine-probes.js');
  const MORE = path.join(SCR, 'more'); fs.mkdirSync(MORE);
  for (const f of ['find', 'stat', 'sed', 'uname']) { const w = which(f); if (w.startsWith('/')) fs.symlinkSync(w, path.join(MORE, f)); }
  const SHAPES = [['a login', (d) => claudeIn(d, { login: A, cfg: A }), true], ['a login written over many lines', (d) => claudeIn(d, { login: A, cfg: A, pretty: true }), true],
    ["blanked by a sign-out, its MCP servers' tokens kept", (d) => claudeIn(d, { login: '', cfg: A, mcp: true }), false], ['wiped', (d) => file(d, '.credentials.json', '{}', MID), false]];
  /** the REAL looks of the hub where no device agent answers, each run by sh over a scratch home: the machine's own login is `own`, and one account's folder stands there for each shape */
  const looks = async (own, HM = HostManager) => {
    const home = machine(), asked = [], sh = (script) => { const r = cp.spawnSync(path.join(BIN, 'sh'), ['-c', script], { env: { HOME: home, PATH: `${BIN}:${MORE}` }, encoding: 'utf8', timeout: 20000 }); return r.stdout; };
    own(path.join(home, '.claude')); SHAPES.forEach(([, plant], i) => plant(path.join(home, '.vibespace', 'subs', `sub-${i}`)));
    const H = Object.create(HM.prototype); H.get = () => ({ id: 'ssh-m', name: 'the box' }); H.deviceBounded = async () => { throw new Error('no device agent there'); };
    H._hostShell = async (h, script) => sh(script);
    const a = await H.accountsStatus('ssh-m');
    H._hostShell = async (h, script) => { asked.push(script); return ''; }; await H.backendStatus('ssh-m');   // its other lines start programs by name: of this one, the login's ladder alone is run
    const s = asked[0] || '', to = 'else echo "claude-login|no"; fi', j = s.indexOf(to), i = s.lastIndexOf('; if ', s.indexOf('echo "claude-login|yes|oauth"'));
    if (i < 0 || j < 0) throw new Error("the second look's login lines are not found");
    const was = process.env.HOME; let f; process.env.HOME = home; try { f = await credsFacts(); } finally { process.env.HOME = was; }
    return { own: a.subscription.loggedIn, folders: a.hostSubs.slice().sort().join(), ladder: sh(s.slice(i + 2, j + to.length)).trim(), shared: [f.subscription.loggedIn, f.hostSubs.join()] };
  };
  const byWord = MC.load(HOSTS_REL, anchored(HOSTS_SRC, "| grep -qE '${require('./harnesses').get('claude').creds.probe.marker}'`", '| grep -q accessToken`', "the release's word"), 'by-word').HostManager, got = [];
  for (const [what, plant, held] of SHAPES) got.push({ what, held, now: await looks(plant), red: await looks(plant, byWord) });
  ok(got.every(({ held, now }) => now.own === held && now.folders === 'sub-0,sub-1' && now.ladder === (held ? 'claude-login|yes|oauth' : 'claude-login|no') && now.shared[0] === held && now.shared[1] === 'sub-0,sub-1'),
    "both looks of a machine with no device agent (the accounts' and the start's) count a login only while it holds a token, the machine's own and each account's folder, as the shared module does on the machine itself: " + SHAPES.map(([w]) => w).join('; '), got);
  ok(got[2].red.own === true && got[2].red.ladder === 'claude-login|yes|oauth' && got.every((q) => q.red.folders === 'sub-0,sub-1,sub-2'), "RED (the release's word, a copy): a login a sign-out had blanked was «signed in there», the machine's own and an account's folder", got.map((q) => q.red));
}
console.log('— ⑫ no start ends a chat that still runs there, unless a person asked for that end');
{
  const CONV = 'fade0000-0000-4000-8000-0000000ba69b', RESUME = { resume: true, resumeId: CONV }, LIVES = { sid: 'sess-8-8', kind: 'agentd' };
  let laid = 0; const agentd = { lockedWhy: () => null, ensureAgentdOnHost: async () => { laid++; }, agentdDir: path.join(SCR, 'agentd-12'), attachBundle: '/n/attach.js' };
  const withCfg = (r) => { let cfg = null; try { cfg = JSON.parse(fs.readFileSync(r.args[r.args.indexOf('--config') + 1], 'utf8')); } catch { } return { ...r, cfg }; };   // read at once: the next start writes the same file
  // by ssh: the harness above; a paired machine: its own road over a stand-in link (its writers' sweep is a command of that link)
  const c = claudeAcct(), mine = () => { const home = machine(); claudeIn(c.there(home), { login: A, cfg: A, at: NEW }); return home; };
  const bySsh = async (data, o = {}) => withCfg(await start(c, mine(), { mode: 'chat', agentd, keeper: LIVES, data: { ...RESUME, ...data }, ...o }));
  const DL = require('../src/spawn/dial.js'), DIAL_REL = 'src/spawn/dial.js', DIAL_SRC = fs.readFileSync(path.join(REPO, DIAL_REL), 'utf8');
  // a machine's link whose every act its Hub automation list judges: the REAL asker (src/server/hub-act-ask.js) at the REAL send point (src/agentd/client.js), over a stand-in wire; `sent` = who each command that travelled was sent by.
  // `mode`: the list, «nobody» (Never) or «ask» (nobody answers: its minute is over at once)
  const { DeviceManager } = require('../src/agentd/client.js'), HAA = require('../src/server/hub-act-ask.js'), listed = (mode) => {
    const sent = [], asker = HAA.create({ hosts: { get: () => ({ id: 'p-m', name: 'the box', exit: { hub: { mode } } }) }, instanceKind: 'local', timers: { set: (fn) => { setImmediate(fn); return 0; }, clear: () => { } } });
    const conn = { nextId: 1, nextChan: 2, pending: new Map(), sessions: new Map(), info: { capabilities: [], platform: 'linux', posixShells: ['sh'], daemonVersion: '0' } };
    conn.mux = { control: (m) => { sent.push(m.by); setImmediate(() => { const r = conn.pending.get(m.id); conn.pending.delete(m.id); r({ id: m.id, code: 0, stdout: '', stderr: '' }); }); }, onControl: () => { }, data: () => true, closeChan: () => { } };
    const dm = new DeviceManager({ dataDir: SCR, bundlePath: path.join(SCR, 'no-bundle.js'), version: '0', log: () => { }, onAct: () => { }, actGate: { check: (p, o) => asker.check('p-m', p, o), verdict: (p, o) => asker.verdict('p-m', p, o) } });
    dm.connect = async () => conn; dm._conn = conn; return { dm, sent };
  };
  const WSO = require('../src/resume-store.js').writerSweepOpts;
  const paired = async (data, { Lm = DL, mode = 'chat', keeper = LIVES, headless = false, holds = undefined, SP = {}, backend = 'claude', sweepOpts = backend === 'claude' ? () => ({ sweep: () => 'true' }) : () => WSO(backend, new Map(), 'p-m'), list = null, runPays = null } = {}) => {   // `list`: that machine's Hub automation list, judged by the real asker
    const said = [], dev = list ? listed(list) : null, frame = { reqId: 7, hostId: 'p-m', ...RESUME, backend, ...data }; let swept = 0, runs = 0;
    const link = { runCmd: async (cmd, args, o) => { if (o && o.by === 'system:writer-sweep') { await dev?.dm.runCmd(cmd, args, o); swept++; } return { stdout: '' }; }, helloInfo: () => null, status: () => ({ info: null }) };
    const hosts = { get: () => ({ id: 'p-m', name: 'the box', transport: 'dial' }), connectedDevice: () => link, device: async () => link, deviceBounded: async () => link, invalidateDiscovery: () => { }, findKeeperFor: async (_id, _conv, o) => { runs++; return typeof keeper === 'function' ? keeper(o) : keeper; } };
    const ctx = { hosts, path, fs, os: require('node:os'), AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: '/n/editor', PORT: 3456, serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: agentd, dialBridge: { ensure: async () => 4567, close: () => { }, holds } };
    const ans = await Lm[mode]({ ctx, execFileAsync: async () => '', ws: { send: (m) => said.push(JSON.parse(m)), ...(headless ? { _headless: true } : {}) }, data: frame, id: 'sess-2-2', backend, SP, sessionMode: mode, session: {}, cwd: '/home/u/p', spawnAccount: null, integrationOn: false,
      spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts, runPays, h: { id: 'p-m', name: 'the box', transport: 'dial', deviceId: 'd1' }, shq, rcmd: 'claude', rargs: [], spawnCmd: 'claude', spawnArgs: [], spawnEnvPairs: [], spawnCwd: '/home/u/p' });
    return withCfg({ refused: said.find((m) => m.type === 'error') || null, started: !!ans, args: (ans && ans.spawnArgs) || [], swept, runs, frame });
  };
  const MUTE12 = require('../src/spawn/dial-hold.js').heldMute({ name: 'the box' }).message;   // the one word of every look that was not answered
  // the rule as it was judged before: whether the start goes into the run first, the end a person named after it
  const LN_REL = 'src/spawn/line.js', LN_SRC = fs.readFileSync(path.join(REPO, LN_REL), 'utf8'), NAMED1 = '  if (asked) { data._endsRun = true; return null; }', overRule = (rel, src, text, tag) => MC.load(rel, anchored(src, "require('./line.js')", `require(${JSON.stringify(MC.write(LN_REL, text, `${tag}-rule`))})`, `${rel}: ${tag}`), tag);
  const lateEnd = (rel, src, tag) => overRule(rel, src, anchored(anchored(LN_SRC, NAMED1, '', 'the named end not judged first'), '  return stands(that, ', `${NAMED1}\n  return stands(that, `, 'the named end judged last'), tag), unminded = (rel, src, tag) => overRule(rel, src, anchored(LN_SRC, 'data._endsRun = true; return null;', 'return null;', 'nobody keeps in mind that it was seen alive'), tag);
  const stands = (r) => !!r.refused && r.refused.code === 'held-running' && r.refused.heldSid === 'sess-8-8' && r.refused.heldIn === 'chat' && ['ssh-m', 'p-m'].includes(r.refused.hostId) && r.refused.reqId === 7 && r.refused.message === tt(r.refused.i18n.key, r.refused.i18n.params) && /^This conversation still runs (?:in a chat )?on the box/.test(r.refused.message) && !r.started && r.swept === 0;
  const attached = (r) => { const q = r.cfg; return r.started && !r.refused && r.swept === 0 && !!q && q.sid === 'sess-8-8' && !('spawn' in q); };
  const anew = (r) => { const q = r.cfg; return r.started && !r.refused && r.swept > 0 && !!q && q.sid !== 'sess-8-8' && 'spawn' in q; };
  const brief = (r) => ({ refused: r.refused && [r.refused.code, r.refused.heldSid, r.refused.message].join(' · '), started: r.started, swept: r.swept, runs: r.runs, sid: (r.cfg || {}).sid });
  // WHOSE RUN IT IS (row B-8604, 主开发 r16968): this hub's real word for that one run, the note it takes as the run's window goes. What is saved with the conversation is the start's own pick: asked of nobody
  const OPS12 = require('../src/server/conversation-ops.js'), THAT_SEAT = { _accountId: c.id, _billingHow: 'host-held' }, THAT_LOGIN = { _accountId: null, _billingHow: 'cli-login' };
  const paysOf12 = (run) => { const live = new Map(); if (run) OPS12.noteRun(live, run.id || LIVES.sid, { backend: 'claude', mode: 'chat', claudeSessionId: CONV, backendSessionId: CONV, _permissionMode: 'plan', ...run }); return (sid) => OPS12.runPays(live, sid, { backend: 'claude', conversationId: CONV }); };
  const ANYPICK = '(await runPays(runFor(k, data).sid)) || \'\'', byThePick = (rel, src, tag) => overRule(rel, src, anchored(LN_SRC, ANYPICK, 'data.accountId', 'the start compared with its own pick'), tag);
  for (const [road, run, pick] of [['by ssh', bySsh, { accountId: c.id }], ['a paired machine', paired, { accountId: 'subscription' }]]) {
    laid = 0; const met = await run(pick), before = laid;
    ok(stands(met) && before === 0 && met.runs === 1 && (met.calls || []).length === 0, `${road}: a press with an account meets the conversation's own run ⇒ refused by name (which run it is, for the page), nothing swept, nothing laid there, nothing started`, [brief(met), before]);
    const back = await run({ heldSid: 'sess-8-8' }, road === 'by ssh' ? { pick: false, nobody: true } : {}), over = await run({ ...pick, endHeld: 'sess-8-8' });
    ok(attached(back) && anew(over), `${road}: then each of the two ways — back into it attaches to that run, no program started, nothing swept; its end asked for sweeps it and starts anew`, [brief(back), brief(over)]);
    const gone = await run({ heldSid: 'sess-8-8' }, { ...(road === 'by ssh' ? { pick: false, nobody: true } : {}), keeper: null }), other = await run({ ...pick, endHeld: 'sess-1-0' });
    ok(!!gone.refused && gone.refused.code === 'held-gone' && !gone.started && gone.swept === 0 && stands(other), `${road}: the run is over by the time of the press back into it ⇒ said, and nothing starts; the end of ANOTHER run was asked for ⇒ refused again, by the one that stands now`, [brief(gone), brief(other)]);
    // THE END IS ASKED FOR BY THAT RUN'S NAME, and the start names no account, or only the login the hub's own rule laid: ended and started anew, never answered by going into the run
    const bare = road === 'by ssh' ? { pick: false, nobody: true } : {}, LAID = { ...pick, _loginSaid: true }, ends12 = [await run({ endHeld: 'sess-8-8' }, bare), await run({ ...LAID, endHeld: 'sess-8-8' })], into12 = [await run({ endHeld: 'sess-1-0' }, bare), await run({ endHeld: 'sess-8-8' }, { ...bare, headless: true })];
    const LATE = road === 'by ssh' ? lateEnd(SSH_REL, SSH_SRC, 'ssh-named-end-last') : lateEnd(DIAL_REL, DIAL_SRC, 'dial-named-end-last'), red12 = [await run({ endHeld: 'sess-8-8' }, { ...bare, Lm: LATE }), await run({ ...LAID, endHeld: 'sess-8-8' }, { Lm: LATE })];
    ok(ends12.every((r) => anew(r) && r.runs === 1) && into12.every(attached), `${road}: the end a person asks for by that run's name is carried out by a start with no account too, and by one on the login the hub's own rule laid: swept, and started anew; a yes that names another program (the held terminal beside it), and the same words of a start nobody pressed, end nothing: gone into as ever`, { ends: ends12.map(brief), into: into12.map(brief) });
    ok(red12.every(attached), `${road}: RED (whether it goes into the run judged first, a copy: the order as it was): the yes goes back INTO the run it was to end, and nobody is told`, red12.map(brief));
    // A RUN WHOSE OWN RECORD HERE NAMES THE VERY ACCOUNT THE START NAMES (row B-8604) is gone into as with none: the payer does not move, so there is nothing to ask, of a person or of a start nobody pressed
    const seat = { accountId: c.id }, login = { accountId: 'subscription' }, by = (named, o) => run(named, { ...(road === 'by ssh' && named.accountId === 'subscription' ? { nobody: true } : {}), ...o }), ELSE = { ...THAT_SEAT, _accountId: 'sub-of-another' };
    const same12 = [], other12 = [], notKnown12 = [], ended12 = [];
    for (const [named, is] of [[seat, THAT_SEAT], [login, THAT_LOGIN]]) {
      const pays = paysOf12(is); same12.push(await by(named, { runPays: pays }), await by(named, { runPays: pays, headless: true })); ended12.push(await by({ ...named, endHeld: 'sess-8-8' }, { runPays: pays }));
      for (const o of [is === THAT_SEAT ? THAT_LOGIN : THAT_SEAT, ELSE]) other12.push(await by(named, { runPays: paysOf12(o) }), await by(named, { runPays: paysOf12(o), headless: true }));
      // not known: no note of it; a window that went into a program that ran already, which says at most whose account it is; a note of another run; the note of a run that was another conversation's
      for (const o of [null, { ...is, _valuesNotKnown: named === login ? 'own-login' : true }, { ...is, id: 'sess-9-9' }, { ...is, claudeSessionId: 'c-other', backendSessionId: 'c-other' }]) notKnown12.push(await by(named, { runPays: paysOf12(o) }));
    }
    // …nor where its record names the account and the program has none of that account's own sign-in (主开发 r17014): it was that machine's own login as the run began, and whoever signs in there since pays; or where it does not say how it billed
    const linked12 = []; for (const how of ['host-login', null]) linked12.push(await by(seat, { runPays: paysOf12({ ...THAT_SEAT, _billingHow: how }) }), await by(seat, { runPays: paysOf12({ ...THAT_SEAT, _billingHow: how }), headless: true }));
    ok(linked12.every(stands), `${road}: …and on that very account by its record's name alone (it was that machine's own login as the run began: the login there may be another one's by now; or nothing says how it billed): refused by name, by a press and by nobody's`, linked12.map(brief));
    const onLogin12 = [await by(login, { runPays: paysOf12({ ...THAT_SEAT, _billingHow: 'host-login' }) }), await by(login, { runPays: paysOf12({ ...THAT_SEAT, _billingHow: 'host-login' }), headless: true })];
    ok(onLogin12.every(attached), `${road}: …while a start that names that machine's own login goes into a run that was on just that login as it began: whoever is signed in there pays, now as before (主开发 r17050)`, onLogin12.map(brief));
    const PICKED = road === 'by ssh' ? byThePick(SSH_REL, SSH_SRC, 'ssh-by-the-pick') : byThePick(DIAL_REL, DIAL_SRC, 'dial-by-the-pick'), redPick = [await by(seat, { runPays: paysOf12(ELSE), Lm: PICKED }), await by(login, { runPays: paysOf12(THAT_SEAT), Lm: PICKED })];
    ok(same12.length === 4 && same12.every((r) => attached(r) && r.runs === 1 && (road !== 'by ssh' || r.sentLogin === false)) && ended12.every(anew), `${road}: a start that names an account meets this conversation's run, whose own record here names that very one (an account's; that machine's own login): it goes in, asked nothing, by a press or by nobody's, no program started, ${road === 'by ssh' ? 'no sign-in sent, ' : ''}nothing swept; its end asked for by name goes first, as ever`, { same: same12.map(brief), ended: ended12.map(brief) });
    ok(other12.length === 8 && other12.every(stands) && notKnown12.length === 8 && notKnown12.every(stands), `${road}: …on another account than the start names, and where who pays is not known (no record of it; a window that had gone into it, whatever that one says; another run's record; another conversation's): refused by name as before, nothing swept, nothing started`, { other: other12.map(brief), notKnown: notKnown12.map(brief) });
    ok(redPick.every(attached), `${road}: RED (the start compared with what is saved with the conversation, a copy): that is the pick itself, so it always agrees, and the window opens under an account its program is not on`, redPick.map(brief));
    // …AND THE SWEEP THAT IS TO END IT BREAKS: nobody knows whether that run ended, so nothing starts beside it; where the look saw none, the start goes on as ever and says that it could not sweep
    const broken = { sweepOpts: () => ({ sweep: () => { throw new Error('the link is slow'); } }) }, UNMINDED = road === 'by ssh' ? unminded(SSH_REL, SSH_SRC, 'ssh-end-unminded') : unminded(DIAL_REL, DIAL_SRC, 'dial-end-unminded');
    const beside = [await run({ endHeld: 'sess-8-8' }, { ...bare, ...broken }), await run({ ...pick, endHeld: 'sess-8-8' }, broken)], asEver = await run(pick, { keeper: null, ...broken }), redBeside = await run({ endHeld: 'sess-8-8' }, { ...bare, ...broken, Lm: UNMINDED });
    ok(beside.every((r) => !!r.refused && r.refused.code === 'keeper-probe-failed' && r.refused.message === MUTE12 && r.refused.reqId === 7 && !r.started && !r.cfg) && asEver.started && !asEver.refused && redBeside.started && !redBeside.refused, `${road}: the end asked for by that run's name, and the sweep that is to end it breaks: refused, nothing started beside a run that was seen alive; where none was seen, the start goes on as ever. RED (nobody keeps in mind that it was seen alive, a copy): a second program writes the same conversation`, { beside: beside.map(brief), asEver: brief(asEver), red: brief(redBeside) });
    const restart = await run({ ...pick, endHeld: true }), unpressed = await run({ ...pick, endHeld: true }, { headless: true }), free = await run(pick, { keeper: null });
    ok(anew(restart) && restart.runs === 0 && stands(unpressed) && anew(free) && free.runs === 1, `${road}: a restart asks for whatever stands and sweeps as before; the same words of a start nobody pressed end nothing; where no run stands the start goes as before`, [restart, unpressed, free].map(brief));
    const deaf = await run(pick, { keeper: { error: true, reason: 'timeout' } });
    ok(!!deaf.refused && deaf.refused.code === 'keeper-probe-failed' && deaf.refused.message === tt(deaf.refused.i18n.key, deaf.refused.i18n.params) && deaf.refused.message === MUTE12 && !deaf.started && deaf.swept === 0, `${road}: that machine did not say whether it runs ⇒ refused in the reader's language, never taken for «nothing runs there»`, brief(deaf));
    // …and where this hub could not even ask: its own vault is locked (the link's proof and its own keys lie in it), or its own gate threw: no word is said of that machine
    const KEPT_SHUT = [{ code: 'vault_locked' }, { code: 'agent_hmac_required', vault: true }].map((f) => ({ error: true, reason: f.code, ...f })), LOCKED12 = require('../src/spawn/dial-hold.js').heldLocked({ name: 'the box' }).message, locked = [], lockedRed = [];
    const DH_REL = 'src/server/dial-holds.js', DH_SRC = fs.readFileSync(path.join(REPO, DH_REL), 'utf8'), OVER = (a, b, tag) => overRule(road === 'by ssh' ? SSH_REL : DIAL_REL, road === 'by ssh' ? SSH_SRC : DIAL_SRC, anchored(LN_SRC, "require('../server/dial-holds.js')", `require(${JSON.stringify(MC.write(DH_REL, anchored(DH_SRC, a, b, tag), `${road.slice(0, 2)}-${tag}`))})`, tag), `${road === 'by ssh' ? 'ssh' : 'dial'}-${tag}`);
    const UNLOCKED = OVER("if (code === 'vault_locked' || (e && e.vault === true)) return HOLD.heldLocked(h);", '', 'vault-not-said'), THREW = OVER(" && e?.ask !== 'error'", '', 'a-gate-that-threw');
    for (const keeper of KEPT_SHUT) { locked.push(await run(pick, { keeper })); lockedRed.push(await run(pick, { keeper, Lm: UNLOCKED })); }
    const gateOut = { error: true, reason: 'hub_act_denied', code: 'hub_act_denied', ask: 'error' }, threw = await run(pick, { keeper: gateOut }), threwRed = await run(pick, { keeper: gateOut, Lm: THREW });
    ok(locked.every((r) => !!r.refused && r.refused.code === 'vault_locked' && r.refused.message === LOCKED12 && r.refused.message === tt(r.refused.i18n.key, r.refused.i18n.params) && !r.started && r.swept === 0) && !!threw.refused && threw.refused.code === 'keeper-probe-failed' && threw.refused.message === MUTE12 && !threw.started && threw.swept === 0, `${road}: this hub's own vault is locked ⇒ that is said, with what to do, never that the machine is silent; a gate of this hub that threw ⇒ not answered just now, never told as that machine's list; nothing is swept or started`, [...locked, threw].map(brief));
    ok(lockedRed.every((r) => !!r.refused && r.refused.code !== 'vault_locked' && r.refused.message !== LOCKED12) && !!threwRed.refused && threwRed.refused.code === 'hub_act_denied', `${road}: RED, each a copy: the locked vault told as that machine's silence, or as a link the two do not accept; the thrown gate told as that machine's own list`, [...lockedRed, threwRed].map(brief));
    const fork = await run({ fork: true }, road === 'by ssh' ? { pick: false, nobody: true } : {}), q = fork.cfg;
    ok(fork.started && fork.swept === 0 && fork.runs === 0 && !!q && 'spawn' in q && q.sid !== 'sess-8-8', `${road}: a fork of a conversation that runs there is a start of its own: attached to nobody's run, its parent's left alone`, brief(fork));
  }
  // THE END A PERSON's PRESS ASKED FOR GOES PAST THAT MACHINE's Hub automation LIST, as the look before it does: else the yes ended nothing there, and a second program was started. A sweep nobody asked for by a press asks as the hub
  const ASHUB = MC.load(DIAL_REL, anchored(DIAL_SRC, ', consent: !!endAsked });', ' });', 'the sweep that says nobody pressed'), 'sweep-as-the-hub');
  for (const [list, code] of [['nobody', 'hub_act_denied'], ['ask', 'ask_expired']]) {
    const gate12 = [await paired({ endHeld: 'sess-8-8' }, { list }), await paired({ endHeld: true }, { list }), await paired({}, { list, keeper: null }), await paired({ endHeld: 'sess-8-8' }, { list, Lm: ASHUB })];
    ok(gate12.slice(0, 2).every(anew) && gate12[2].started && !gate12[2].refused && gate12[2].swept === 0 && !gate12[3].started && gate12[3].refused?.code === code && gate12[3].refused.message === require('../src/spawn/dial-hold.js').heldUnasked({ name: 'the box' }, code).message,
      `a machine whose Hub automation list says «${list}», judged by the hub's real asker: the end asked for by a press, of one run or of whatever stands, is carried out and the start goes; a start that asked for no end sweeps as the hub, is not let in, and says so as ever. RED (the sweep says nobody pressed, a copy): that end is never carried out, and the refusal names that list`, gate12.map(brief));
  }
  // …and by ssh, where the agent of that machine is asked first: that press goes past the list there too, on the agent's own link
  const byLink = listed('nobody'), hubLink = listed('nobody'), HUBSSH = MC.load(SSH_REL, anchored(SSH_SRC, ', consent: !!endAskedOf(data, { press }) });', ' });', 'by ssh, the sweep that says nobody pressed'), 'ssh-sweep-as-the-hub');
  const linkX = await bySsh({ accountId: c.id, endHeld: 'sess-8-8' }, { device: byLink.dm }), linkRed = await bySsh({ accountId: c.id, endHeld: 'sess-8-8' }, { device: hubLink.dm, Lm: HUBSSH });
  ok(linkX.started && !linkX.refused && linkX.cfg?.sid !== 'sess-8-8' && !!linkX.cfg?.spawn && linkX.swept === 0 && byLink.sent.join() === 'system:writer-sweep' && hubLink.sent.length === 0 && linkRed.swept === 1, "by ssh, on a machine with an agent whose list says «Never»: the end asked for by a press is carried out on the agent's own link. RED (the sweep says nobody pressed, a copy): the agent's link refuses it, and it is done by the older road alone", { now: [byLink.sent, brief(linkX)], red: [hubLink.sent, brief(linkRed)] });
  // THE ACCOUNT THE RUN IS ON (主开发 r16834 / r16850, row B-fb3d): the machine's own record of the run names it. A start that names an account goes into a run on that very one
  const RULED = (rel, src, a, b, tag) => MC.load(rel, anchored(src, "require('./line.js')", `require(${JSON.stringify(MC.write(LN_REL, anchored(LN_SRC, a, b, tag), `${tag}-line`))})`, `${rel}: ${tag}`), `${rel.slice(10, 13)}-${tag}`), SAME = 'const onThatLogin = (data, x) => !!data.accountId && (';
  const says = (r, words) => stands(r) && r.refused.message.includes(words), OTHERS = 'on another account than the one chosen for it', DIM = 'on an account VibeSpace does not know';
  for (const [road, run, rel, src] of [['by ssh', bySsh, SSH_REL, SSH_SRC], ['a paired machine', paired, DIAL_REL, DIAL_SRC]]) {
    const on = (x) => ({ ...LIVES, ...x, all: [{ ...LIVES, ...x }] }), pick = { accountId: c.id }, mineOn = on({ account: c.id }), otherOn = on({ account: 'sub-0f0f' }), ownOn = on({ own: true });
    const very = await run(pick, { keeper: mineOn }), other = await run(pick, { keeper: otherOn }), dims = [await run(pick, { keeper: ownOn }), await run(pick, { keeper: on({}) })];
    ok(attached(very) && very.runs === 1 && !very.sentLogin && says(other, OTHERS) && dims.every((r) => says(r, DIM)), `${road}: a start with an account meets the conversation's run: on that very account ⇒ gone into, no login sent, nothing swept; on another ⇒ refused, and the sentence says so; on that machine's own login, whoever is signed in there by now (主开发 r17014), or on an account nobody knows ⇒ refused as that, never told as another one`, [very, other, ...dims].map(brief));
    const byWord = await run({ accountId: 'subscription' }, { keeper: ownOn }), wordOther = await run({ accountId: 'subscription' }, { keeper: otherOn });
    ok(attached(byWord) && says(wordOther, OTHERS), `${road}: a start that names that machine's own login goes into a run on it; a run on an account of ours is not`, [byWord, wordOther].map(brief));
    const two = await run(pick, { keeper: { ...LIVES, sid: 'sess-6-6', account: 'sub-0f0f', all: [{ ...LIVES, sid: 'sess-6-6', account: 'sub-0f0f' }, { ...LIVES, account: c.id }] } }), byNobody = await run(pick, { keeper: mineOn, headless: true }), ended = await run({ ...pick, endHeld: 'sess-8-8' }, { keeper: mineOn });
    ok(attached(two) && attached(byNobody) && anew(ended), `${road}: of two runs of it the one on that account is gone into; so it is by a start nobody pressed; an end a person asked for by its name is carried out all the same`, [two, byNobody, ended].map(brief));
    const any = RULED(rel, src, SAME, 'const onThatLogin = (data, x) => !!data.accountId || (', 'any-login'), none = RULED(rel, src, SAME, 'const onThatLogin = (data, x) => false && (', 'no-login');
    const redAny = await run(pick, { keeper: otherOn, Lm: any }), redNone = await run(pick, { keeper: mineOn, Lm: none });
    // A RUN ANOTHER AGENT OF THAT MACHINE KEEPS (its other hub's road, or an agent of before the pairing): it lives, and this road has no way into it
    const bare = road === 'by ssh' ? { pick: false, nobody: true } : {}, off = (x) => on({ ...x, apart: true }), shut = (r) => stands(r) && r.refused.noBack === true && r.refused.message.includes('that chat cannot be opened from here'), beside = { ...LIVES, sid: 'sess-6-6', account: c.id };
    const apart = [await run({}, { ...bare, keeper: off({}) }), await run(pick, { keeper: off({ account: c.id }) }), await run({ heldSid: 'sess-8-8' }, { ...bare, keeper: off({}) })], near = await run(pick, { keeper: { ...off({ account: c.id }), all: [{ ...LIVES, account: c.id, apart: true }, beside] } }), apartEnd = await run({ ...pick, endHeld: 'sess-8-8' }, { keeper: off({}) });
    ok(apart.every(shut) && near.started && !near.refused && near.swept === 0 && near.cfg.sid === 'sess-6-6' && !('spawn' in near.cfg) && anew(apartEnd), `${road}: a run kept by another agent of that machine ⇒ refused by name, account or none, also the way back into it, its end the one way offered; one of this road beside it is gone into; its end asked for is carried out`, [...apart, near, apartEnd].map(brief));
    const noWay = RULED(rel, src, 'here = all.filter((x) => !x.apart)', 'here = all', 'any-agent'), wayIn = RULED(rel, src, '(way ? (way.apart ? null : way) : here[0])', '(way || here[0])', 'any-way-back');
    const redApart = [await run({}, { ...bare, keeper: off({}), Lm: noWay }), await run(pick, { keeper: off({ account: c.id }), Lm: noWay }), await run({ heldSid: 'sess-8-8' }, { ...bare, keeper: off({}), Lm: wayIn })];
    ok(redApart.every(attached), `${road}: RED, each a copy: whose folder a run is kept in not asked ⇒ the window goes for a run its agent does not have, with nothing to start in its place`, redApart.map(brief));
    ok(attached(redAny) && stands(redNone), `${road}: RED, each a copy: whose login it is on not asked ⇒ the window named one account over a run on another; never the same ⇒ the very account it runs on is refused, as before`, [redAny, redNone].map(brief));
  }
  // A TERMINAL THAT MACHINE HOLDS, opened through its pairing, met over its ssh road (主开发 r16834): no window of this road reaches it, so nothing is started beside it and nothing ends it
  {
    const T0 = { live: [], lost: [], unread: [], noid: [], pids: {} }, held = (t) => ({ all: [], terminals: { ...T0, ...t } }), LIVE = held({ live: ['h-7'], pids: { 'h-7': 41 } }), DESK = async () => ({ id: 'dial-m1', name: 'desk' });
    const terminal = async (data, o = {}) => start(c, mine(), { mode: 'terminal', agentd, keeper: null, data: { ...RESUME, ...data }, ...o }), NOBODY = { pick: false, nobody: true };
    const heldBy = (r, words) => !!r.refused && r.refused.code === 'held-running' && !r.refused.heldSid && r.refused.reqId === 7 && r.refused.message === tt(r.refused.i18n.key, r.refused.i18n.params) && r.refused.message.startsWith('This conversation still runs in a terminal on the box') && r.refused.message.includes(words) && !r.started && r.swept === 0 && r.runs === 1 && (r.calls || []).length === 0;
    for (const [kind, run] of [['a chat', bySsh], ['a terminal', terminal]]) {
      const rows = [await run({}, { ...NOBODY, keeper: LIVE, rowOf: DESK }), await run({ accountId: c.id }, { keeper: held({ lost: ['h-7'] }), rowOf: DESK }), await run({}, { ...NOBODY, keeper: LIVE, rowOf: DESK, headless: true })];
      const nobodys = await run({}, { ...NOBODY, keeper: LIVE, rowOf: async () => null }), unread = await run({}, { ...NOBODY, keeper: LIVE, rowOf: async () => undefined }), noRecords = await run({}, { ...NOBODY, keeper: LIVE });
      ok(rows.every((r) => heldBy(r, 'listed under the machine desk')) && heldBy(nobodys, 'This VibeSpace has no window for that terminal') && [unread, noRecords].every((r) => heldBy(r, 'You can go back into it from its window')), `${kind} by ssh meets a terminal of this conversation the machine holds ⇒ refused before anything is laid there, nothing swept: the sentence names the row of the machines list it is under; one this hub knows nothing of is said as that; records not read claim neither. The same with an account, for one nobody can read, and for a start nobody pressed`, [...rows, nobodys, unread, noRecords].map(brief));
      const unjudged = await run({}, { ...NOBODY, keeper: held({ unread: ['h-7'], pids: { 'h-7': 41 } }) }), mute = await run({}, { ...NOBODY, keeper: held({ unread: ['h-7'] }) }), deaf = await run({}, { ...NOBODY, keeper: { error: true, reason: 'timeout' } }), noid = await run({}, { ...NOBODY, keeper: held({ noid: ['h-9'] }) });
      ok(!!unjudged.refused && unjudged.refused.code === 'resume-writer-unproven' && /41/.test(unjudged.refused.message) && [mute, deaf].every((r) => !!r.refused && r.refused.code === 'keeper-probe-failed' && r.refused.message === MUTE12) && [unjudged, mute, deaf].every((r) => !r.started && r.swept === 0) && noid.started && !noid.refused, `${kind} by ssh: a held program that could not be judged ⇒ refused with its number, as beside any writer nobody could judge; no answer ⇒ refused as that; a terminal whose conversation nobody can tell stands in nobody's way`, [unjudged, mute, deaf, noid].map(brief));
      const asked = await run({ endHeld: true }, { ...NOBODY, keeper: LIVE }), otherYes = await run({ endHeld: 'sess-1-0' }, { ...NOBODY, keeper: LIVE, rowOf: DESK });
      ok(asked.started && !asked.refused && asked.runs === 0 && asked.swept === 1 && heldBy(otherYes, 'listed under the machine desk'), `${kind} by ssh: a press that asked for the end of whatever runs there looks for none, sweeps once and starts; a yes to another program's end is none to this one's`, [asked, otherYes].map(brief));
    }
    // …and a TERMINAL's start by ssh beside a chat's run there: today's roads show no chat in a terminal, so it is refused, whatever account it is on
    const on = (x) => ({ ...LIVES, ...x, all: [{ ...LIVES, ...x }] }), beside = [await terminal({}, { ...NOBODY, keeper: on({}) }), await terminal({ accountId: c.id }, { keeper: on({ account: c.id }) })], another = await terminal({ accountId: c.id }, { keeper: on({ account: 'sub-0f0f' }) });
    const yes = await terminal({ endHeld: 'sess-8-8' }, { ...NOBODY, keeper: on({}) }), free = await terminal({}, NOBODY), lone = await terminal({}, { ...NOBODY, agentd: null, keeper: on({}) }), fork = await terminal({ fork: true }, { ...NOBODY, keeper: on({}) });
    ok(beside.every((r) => says(r, 'still runs in a chat on the box')) && says(another, OTHERS), "a terminal's start by ssh beside a chat's run ⇒ refused, nothing swept, nothing started: the sentence says it runs in a chat; on another account, that", [...beside, another].map(brief));
    ok(yes.started && yes.swept === 1 && free.started && free.swept === 0 && lone.started && lone.runs === 0 && lone.swept === 0 && fork.started && fork.runs === 0 && fork.swept === 0, 'the end a person asked for by that run\'s name is swept, once, and it starts; where nothing stands it starts and sweeps nothing, as before; so with the agent tools off, and a fork asks for nobody', [yes, free, lone, fork].map(brief));
    const ENDS_IF = '(data._endsRun === true || endAskedOf(data, { press }) === true) && hasWriterSweep(backend);', late = [await terminal({ endHeld: 'sess-8-8' }, NOBODY), await terminal({ endHeld: 'sess-1-0' }, NOBODY)], lateRed = await terminal({ endHeld: 'sess-8-8' }, { ...NOBODY, Lm: MC.load(SSH_REL, anchored(SSH_SRC, ENDS_IF, '!!endAskedOf(data, { press }) && hasWriterSweep(backend);', 'a late yes that sweeps whatever is there'), 'ssh-late-yes') });
    ok(late.every((r) => r.started && !r.refused && r.runs === 1 && r.swept === 0) && lateRed.started && lateRed.swept === 1, "a terminal's start whose yes named a run that is gone meanwhile (a dialog may stand for hours): it starts and sweeps nothing, for whatever writes there now is none the person was shown. RED (any yes taken for whichever, a copy): it is swept", [...late, lateRed].map(brief));
    const NOSWEEP = MC.load(SSH_REL, anchored(SSH_SRC, "const { locksOf, hasWriterSweep } = require('../resume-store');", "const { locksOf } = require('../resume-store'), hasWriterSweep = () => false;", 'a harness that declares no sweep'), 'ssh-no-sweep'), bareEnd = await terminal({ endHeld: true }, { ...NOBODY, Lm: NOSWEEP });
    ok(bareEnd.started && !bareEnd.refused && bareEnd.swept === 0, "…a Restart of a harness that declares no sweep has nothing to sweep with: it starts, and no «could not make sure» is said of it", brief(bareEnd));
    const NOLOOK = MC.load(SSH_REL, anchored(SSH_SRC, 'const stands = await standsThere({ terminal: true });', 'const stands = null;', "a terminal's start that asks nothing"), 'ssh-terminal-asks-nothing'), NOTERM = MC.load(SSH_REL, anchored(SSH_SRC, 'const card = await terminalStands(', 'const card = await (async () => null)(', 'a look that leaves the held terminals out'), 'ssh-no-terminals'), SWEEPS = MC.load(SSH_REL, anchored(SSH_SRC, 'if (ends && await sweepFirst(ra)) return;', 'if (await sweepFirst(ra)) return;', "a terminal's start that sweeps unasked"), 'ssh-terminal-sweeps');
    const redLook = await terminal({}, { ...NOBODY, keeper: on({}), Lm: NOLOOK }), redHeld = await bySsh({}, { ...NOBODY, keeper: LIVE, Lm: NOTERM }), redSweep = await terminal({}, { ...NOBODY, Lm: SWEEPS });
    ok(redLook.started && redLook.runs === 0 && anew(redHeld) && redSweep.started && redSweep.swept === 1, 'RED, each a copy: a terminal\'s start that asks nothing runs beside the chat; a chat\'s start that leaves the held terminals out sweeps, which ends the program in that terminal, and starts over it; a terminal\'s start that sweeps unasked ends what nobody asked to end', [redLook, redHeld, redSweep].map(brief));
  }
  // A RESTART NOBODY PRESSED (a pool's move to another account; 主开发 r16850) ends its own run first, and that end is out as the window's row goes (src/ws-handler.js, `hosts.endOut`): the start
  // that follows waits for it by the real look, and never meets its own remains as somebody's run
  {
    const { HostManager: HM } = require('../src/hosts.js'), { RUN_LOOK_END: END12 } = require('../src/writer-sweep.js');
    const after = async (road, run, noted) => {
      let up = true, home = () => { }, looks = 0;
      const m = { endOutMs: 30000, get: () => ({ id: 'ssh-m', name: 'the box' }), endOut: HM.prototype.endOut, findKeeperFor: HM.prototype.findKeeperFor, _hostShell: async () => { looks++; const out = `${up ? 'agentd|sess-8-8|@sub-0f0f\n' : ''}${END12}\nVS-HOLD-FIND END\n`; setImmediate(() => { up = false; home(); }); return out; } };
      if (noted) m.endOut('ssh-m', 'sess-8-8', new Promise((res) => { home = res; }));
      return { ...await run({ accountId: c.id, restartOf: { run: 'sess-8-8' } }, { headless: true, keeper: (...a) => m.findKeeperFor('ssh-m', CONV, road === 'by ssh' ? a[2] : a[0]) }), looks };
    };
    for (const [road, run] of [['by ssh', bySsh], ['a paired machine', paired]]) {
      const waited = await after(road, run, true), red = await after(road, run, false);
      ok(anew(waited) && waited.looks === (road === 'by ssh' ? 2 : 3) && says(red, OTHERS) && red.looks === 1, `${road}: a restart nobody pressed, whose own run is still going down, waits for that end, looks again (a paired machine once more, right before its sweep: that wait may have been long) and starts on the account it moves to. RED (that end not noted): it meets its own run as another account's, and nothing starts`, [waited, red].map((r) => ({ ...brief(r), looks: r.looks })));
    }
  }
  // WHICH RUN IS A CONVERSATION'S OWN: the hub's real look (src/hosts.js findKeeperFor) and its real sh over scratch homes, stand-in programs that hold the history open, the scan of open
  // files narrowed to those. Each run's record names the sh its program runs under, with that sh's own birth
  {
    const { HostManager } = require('../src/hosts.js'), { RUN_LOOK_END, sweepSharedLegs } = require('../src/writer-sweep.js'), { birthToken, bootToken } = require('../src/proc-identity.js'), x = codexAcct(), kids = [];
    const STOP = path.join(SCR, 'stop-12'), dir = path.join(SCR, 'codex-12'), bin = path.join(dir, 'codex'), prog = path.join(dir, 'stand-in.js'), shimAt = path.join(dir, 'node_modules/@openai/codex/bin/codex.js'), ROLL = `.codex/sessions/2026/12/23/rollout-2026-12-23T00-00-00-${CONV}.jsonl`;
    fs.mkdirSync(dir); fs.symlinkSync(process.execPath, bin);
    // a stand-in for a Codex: it holds the history it is given, starts the tool it is given, and ends when it is told to
    fs.writeFileSync(prog, `const f = require('fs'), [, , stop, mark, held, ...tool] = process.argv; if (held !== '-') f.openSync(held, 'r'); f.writeFileSync(mark, String(process.pid));
setInterval(() => { if (f.existsSync(stop)) process.exit(0); }, 40); setTimeout(() => process.exit(0), 180000); const kid = tool[0] === 'direct' ? tool.slice(1) : ['sh', '-c', '"$@"; :', 'sh', ...tool]; if (tool.length) require('child_process').spawn(kid[0], kid.slice(1), { stdio: 'ignore' });\n`);
    fs.mkdirSync(path.dirname(shimAt), { recursive: true }); fs.copyFileSync(prog, shimAt);   // …and the form npm installs: a script that starts the program itself, which holds the history
    const put = (home, rel, text) => { const p = path.join(home, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); return p; };
    // (the folder of the agent this road reaches: a run in another agent's lives, and is no window's to go into; that one's legs stand above)
    const record = (home, sid, cmd, o = {}, where = '.vibespace/agentd/state/sessions') => put(home, `${where}/${sid}.json`, JSON.stringify({ childPid: process.pid, cmd, startTime: birthToken(process.pid), ...o }));
    const APP = ['sh', '-lc', "'CODEX_WEBUI_RESUME_ID=' codex app-server"], { CLAUDE_WEBUI_SESSION_ID: _none, ...bare } = process.env;
    const stand = async (name, { cmd = APP, tool = false, mark = false, shim = false } = {}) => {
      const home = machine(), held = put(home, ROLL, '{"type":"session_meta","payload":{"thread_source":"user"}}\n'), marks = [1, 2].slice(0, tool || shim ? 2 : 1).map((n) => path.join(dir, `${name}-${n}`)), one = (n, file) => [bin, prog, STOP, marks[n], file];
      const up = cp.spawn('sh', ['-c', '"$@"; :', 'sh', ...(tool ? [...one(0, '-'), ...one(1, held)] : shim ? [process.execPath, shimAt, STOP, marks[0], '-', 'direct', ...one(1, held)] : one(0, held))], { stdio: 'ignore', env: { ...bare, ...(mark ? { CLAUDE_WEBUI_SESSION_ID: LIVES.sid } : {}) } }); kids.push(up);
      const read = () => marks.map((f) => { try { return Number(fs.readFileSync(f, 'utf8')) || 0; } catch { return 0; } }); let pids = read();
      for (let i = 0; i < 750 && pids.includes(0); i++) { await new Promise((r) => setTimeout(r, 20)); pids = read(); }
      if (pids.includes(0)) throw new Error(`NOT FORMED: the stand-in of «${name}» never said that it runs`);
      const say = (o = {}) => record(home, LIVES.sid, cmd, { childPid: up.pid, startTime: birthToken(up.pid), ...o }); say();
      return { home, pids, say, sent: [] };
    };
    const NOBIRTH = (cmd) => anchored(cmd, RC.encodeArg('if [ -n "$cst" ]; then vs_same_proc "$2" "$cst" "$cbt" || [ "$VS_SAME_WHY" = unknown ]'), RC.encodeArg('if false; then :'), 'a run lives while its pid does');
    const E = RC.encodeArg, SCAN = '/proc/[0-9]*; do', cutTo = (from, to, what) => (cmd) => anchored(cmd, E(from), E(to), what);
    const THERE12 = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^VIBESPACE_.*_ROOT$/.test(k)));   // what a login there hands on: none of this run's own agent folders, by which the look tells its own agent's runs
    const look = (w, o = {}, edit = (cmd) => cmd, cutShort = false, HM = HostManager) => HM.prototype.findKeeperFor.call({ get: () => ({ id: 'ssh-m', name: 'the box' }), _hostShell: (_h, cmd, opt) => new Promise((res, rej) => {
      w.sent.push({ built: RC.isBuilt(cmd), consent: opt.consent, ms: opt.timeoutMs });
      const text = edit(cmd.includes(E(SCAN)) ? anchored(cmd, E(SCAN), E(`${(w.pids || []).map((p) => `/proc/${p}`).join(' ')}; do`), 'the scan narrowed to the stand-ins') : cmd);
      cp.execFile('sh', ['-c', text], { env: { ...THERE12, HOME: w.home }, timeout: 20000 }, (e, out) => (e ? rej(e) : res(cutShort ? String(out).replace(RUN_LOOK_END, '') : String(out))));
    }) }, 'ssh-m', o.id || CONV, { backend: 'codex', ...o });
    const mineX = () => { const home = machine(); codexIn(x.there(home), { who: A, at: NEW }); return home; };
    const startX = async (w, { data = {}, ...o } = {}) => withCfg(await start(x, mineX(), { mode: 'chat', agentd, ...(w ? { keeper: (_id, _conv, q) => look(w, q) } : {}), data: { ...RESUME, ...data }, ...o }));
    const isRun = (k, sid = LIVES.sid) => !!k && !k.error && k.kind === 'agentd' && k.sid === sid && !k.part && k.all.length === 1;
    try {
      const [born, npm, nested, inside] = await Promise.all([stand('born'), stand('npm', { shim: true }), stand('nested', { tool: true, mark: true }), stand('inside', { cmd: ['sh', '-lc', "cd '/home/u/app-server' && exec env claude --output-format stream-json"], mark: true })]);
      const [seen, byNobody, noHarness, claudes, ours, cutOff, met] = await Promise.all([look(born, { press: true }), look(born), look(born, { backend: null }), look(born, { backend: 'claude' }), look(born, { protectSids: [LIVES.sid] }), look(born, {}, undefined, true), startX(born)]);
      ok(isRun(seen) && born.sent.every((q) => q.built) && born.sent[0].consent === true && born.sent[0].ms === 20000 && stands(met), 'a ChatGPT chat BORN on that machine, named by no record there and with no mark of a session in its environment (the agent tools off), is seen by the history it holds open: the look names the run whose record names a parent of that program, and a press with an account is refused by name, nothing swept', { seen, sent: born.sent, met: brief(met) });
      ok(isRun(byNobody) && born.sent[1].consent === false && noHarness === null && claudes === null && ours === null && !!cutOff && cutOff.error === true, "…only a person's press carries consent past that machine's own answer; a harness that says no such thing is asked nothing more; a run this hub has a window on, holding this thread too, is not this conversation's; a look cut short is a look that failed, never «nothing runs there»", { byNobody, sent: born.sent, noHarness, claudes, ours, cutOff });
      const [tool, inClaude, redTool, redClaude] = await Promise.all([look(nested), look(inside), look(nested, {}, cutTo('[ -z "$gap" ] || return 0', ':', 'another Codex above is asked nothing')), look(inside, {}, cutTo(`grep -q "[ '\\"]app-server[ '\\"]" "$d"`, 'grep -q app-server "$d"', "a Codex run by the word anywhere in its record"))]);
      ok(tool === null && inClaude === null && isRun(redTool) && isRun(redClaude), "a Codex that a TOOL of another run started, inside a ChatGPT chat or a Claude one, bears that run's mark in its environment and is none of VibeSpace's: no run of this conversation is told, though the Claude one stands in a folder named app-server. RED (what stands above it not asked; the program's word anywhere in the record: copies): the other conversation's run was named, and a press could have ended it", { tool, inClaude, redTool, redClaude });
      const NEAR = 'else gap=1; fi', FAR = 'fi; gap=1', [byShim, metShim, redShim] = await Promise.all([look(npm), startX(npm), look(npm, {}, cutTo(NEAR, FAR, 'a Codex between counts as another program'))]);
      ok(isRun(byShim) && stands(metShim) && redShim === null, "a Codex as npm installs it, a script that starts the program which holds the history: the look names the run above the two, and a press with an account is refused by name, nothing swept. RED (the script counted as another program between, a copy): no run was told, and the start would have swept it", { byShim, met: brief(metShim), redShim });
      const blindX = MC.load(SSH_REL, anchored(SSH_SRC, 'data.resumeId, { backend, protectSids: sweepOpts(h.id).onOther?.(data.resumeId), press, by: ws && ws._actBy, terminals: data.heldSid ? null : locksOf(backend), ...endWaitOf(data, ws, h.name) })', 'data.resumeId, { backend: null })', 'ssh: the look that asks the records alone'), 'ssh-records-alone'), swept = await startX(born, { Lm: blindX });
      ok(anew(swept), 'RED (the records alone asked, a copy): nothing is found, and the start sweeps the living run and starts over it', brief(swept));
      // …no account on the start: it goes INTO that run, and no login is laid there for it
      const lays = MC.load(SSH_REL, anchored(SSH_SRC, 'if (!data._wentInto) try { acctEnv', 'try { acctEnv', 'ssh: the login laid for a run it goes into'), 'ssh-lays'), into = await startX(born, { pick: false }), laidThere = await startX(born, { pick: false, Lm: lays });
      ok(attached(into) && !into.sentLogin && into.looks.length === 0 && attached(laidThere) && laidThere.sentLogin, "a resume that names no account goes into the run, and the default's sign-in is not sent to that machine for it. RED (a copy): it was sent, for a program that never read it", [brief(into), into.sentLogin, brief(laidThere), laidThere.sentLogin]);
      born.say({ startTime: 'l1' }); const recycled = await look(born), redBirth = await look(born, {}, NOBIRTH); born.say({ exited: 0 }); const ended = await look(born); born.say();
      ok(recycled === null && ended === null && isRun(redBirth), "a run whose recorded birth is not its process's any more (the pid belongs to another program since), or whose record says that it ended, is none. RED (the pid alone asked, a copy): the first one still ran", { recycled, ended, redBirth });
      // A SUB-AGENT'S THREAD: the run holds it beside its own
      put(born.home, ROLL, '{"type":"session_meta","payload":{"thread_source":"subagent"}}\n');
      const part = await look(born), redPart = await look(born, {}, cutTo('vs_helpers_thread "$1" && how=part', ':', "a sub-agent's thread is not told")), said = [await startX(born), await startX(born, { pick: false, nobody: true }), await startX(born, { pick: false, nobody: true, data: { heldSid: LIVES.sid } }), await startX(born, { data: { endHeld: LIVES.sid } })];
      ok(!!part && part.part === true && isRun(redPart) && said.every((r) => !!r.refused && r.refused.code === 'held-running' && !('heldSid' in r.refused) && r.refused.message.startsWith('This is a sub-agent’s conversation, and the one that started it still runs on the box') && r.refused.message === tt(r.refused.i18n.key, r.refused.i18n.params) && !r.started && r.swept === 0 && !r.sentLogin),
        "the thread of a sub-agent that a living run holds beside its own: refused by name with an account, with none, and with either way named (the run is another conversation's: it is neither gone into nor ended from here). RED (its first line not read, a copy): the parent's run was offered as this conversation's own", { part, redPart, said: said.map(brief) });
      // THE RECORD'S START LINE NAMES A CONVERSATION IT ONLY READS TOO: a fork its parent, a resumed ChatGPT conversation the ones it came from. The lines are the real adapters' through the real ladder
      const CL = new (require('../src/adapters/claude-code.js').ClaudeCodeAdapter)({ claudeCmd: 'claude' }), CX = new (require('../src/adapters/codex.js').CodexAdapter)({ codexCmd: 'codex' }), OTHER = 'fade0000-0000-4000-8000-00000000beef';
      const lineOf = async (acct, home, A2, o, more = {}) => { const q = A2.buildSessionArgs({ mode: 'chat', cwd: '/home/u/p', permissionMode: 'default', ...o }), r = withCfg(await start(acct, home, { mode: 'chat', agentd, words: q.args, pairs: Object.entries({ ...(q.env || {}), ...more }).map(([k, v]) => `${k}=${v == null ? '' : v}`) })); return [r.cfg.spawn.cmd, ...r.cfg.spawn.args]; };
      const FROM = { CODEX_WEBUI_RESUME_FILE: `/home/u/${ROLL}` }, lines = {
        claude: await lineOf(c, mine(), CL, { resumeId: CONV }), 'claude-fork': await lineOf(c, mine(), CL, { resumeId: CONV, fork: true, forkAt: '0123abcd-0000-4000-8000-000000000001' }),
        gpt: await lineOf(x, mineX(), CX, { resumeId: CONV }, FROM), 'gpt-fork': await lineOf(x, mineX(), CX, { resumeId: CONV, fork: true }, FROM), 'gpt-came-from': await lineOf(x, mineX(), CX, { resumeId: OTHER }, { CODEX_WEBUI_FORKED_FROM: `${OTHER},${CONV}` }) };
      // A START THAT NAMES THE ACCOUNT THAT RUN IS ON (row B-8604), by the real look of the hub, over both roads: a Claude chat resumed on that machine, its record as an older hub's road wrote it, which does not say whose login it is on, so this hub's record is all there is
      const r8 = { home: machine(), sent: [] }, look8 = (q) => look(r8, { ...q, backend: 'claude' }), unsaid8 = lines.claude.map((w) => w.replace("VIBESPACE_HANDED='", "VIBESPACE_BEFORE='")); record(r8.home, LIVES.sid, unsaid8);
      const into8 = [await bySsh({ accountId: c.id }, { keeper: (_id, _conv, q) => look8(q), runPays: paysOf12(THAT_SEAT) }), await paired({ accountId: 'subscription' }, { keeper: look8, runPays: paysOf12(THAT_LOGIN) })], not8 = [await bySsh({ accountId: c.id }, { keeper: (_id, _conv, q) => look8(q), runPays: paysOf12(THAT_LOGIN) }), await paired({ accountId: 'subscription' }, { keeper: look8, runPays: paysOf12(THAT_SEAT) })];
      ok(unsaid8.join() !== lines.claude.join() && into8.every(attached) && not8.every(stands) && r8.sent.length === 4 && r8.sent.every((q) => q.built), "that machine's own answer names the run, and this hub's record of that run whose account it is on: by ssh and on a paired machine the start on that very account goes into it, one on another is refused by name", { unsaid: unsaid8.join() !== lines.claude.join(), into: into8.map(brief), not: not8.map(brief), asked: r8.sent.length });
      const all = Object.keys(lines), t = { home: machine(), sent: [] }; for (const k of all) record(t.home, k, lines[k]);
      // the old keeper's record: the words themselves, the id behind --resume once more beside them, the birth under its own name with the machine's boot
      const kept = (home, k, fork, o = {}) => record(home, k, ['claude', '--output-format', 'stream-json', '--resume', CONV, ...(fork ? ['--fork-session'] : [])], { startTime: undefined, childStart: birthToken(process.pid), bootId: bootToken(), resumeId: CONV, ...o }, '.vibespace/run');
      kept(t.home, 'old'); kept(t.home, 'old-fork', true); kept(t.home, 'old-over', false, { childStart: 'l1' }); kept(t.home, 'old-boot', false, { bootId: 'another-boot' });
      const names = (k) => (k && k.all ? k.all.map((q) => q.sid).sort().join(' ') : JSON.stringify(k)), PLAIN = 'grep -q -e "$RID" "$1"', told = names(await look(t)), redTold = names(await look(t, {}, cutTo('vs_rec_names "$1" "$RID"', PLAIN, 'the id anywhere in the record'))), redKept = names(await look(t, {}, cutTo(`-e 's/"resumeId":"[^"]*"//g' `, '', "the keeper's second word of it"))), redOver = names(await look(t, {}, NOBIRTH));
      ok(all.every((k) => JSON.stringify(lines[k]).includes(CONV)) && told === 'claude gpt old' && redTold === [...all, 'old', 'old-fork'].sort().join(' '), "a run is a conversation's own by the one it was started to go on with: the run of a FORK of it, and of a conversation that came from it, name it in their records and are none of its. RED (the id anywhere in the record, a copy, the release's rule): each was", { told, redTold });
      ok(redKept === 'claude gpt old old-fork' && redOver === 'claude gpt old old-boot old-over', "…the old keeper's records too, whose second word of the id a fork's carries as well, and whose birth is asked with its machine's boot: a pid of another program since, or of an earlier boot, is no run. RED each", { redKept, redOver });
      put(born.home, ROLL, '{"type":"session_meta","payload":{"thread_source":"user"}}\n'); born.say({ cmd: await lineOf(x, mineX(), CX, {}) }); const realLine = await look(born);
      ok(isRun(realLine), '…and the start line of a ChatGPT chat born there, as the real adapter and the real ladder write it, is known for a Codex run', realLine);
      // …and the sweep before a start ends by the same rule: the shared legs, over programs of this suite's own that only sleep
      const sweepOver = async (text) => {
        const home = machine(), pids = all.map((k) => { const kid = cp.spawn('sleep', ['30'], { stdio: 'ignore' }); kids.push(kid); record(home, k, lines[k], { childPid: kid.pid, startTime: birthToken(kid.pid) }); return [k, kid.pid]; });
        put(home, '.vibespace/bin/vibespace-remote-keeper', "require('fs').appendFileSync(process.env.HOME + '/stopped', process.argv[3] + '\\n');\n"); kept(home, 'old'); kept(home, 'old-fork', true);
        const out = await new Promise((res, rej) => cp.execFile('sh', ['-c', `RID=${CONV}\n${text}`], { env: { ...process.env, HOME: home, PATH: `${path.dirname(process.execPath)}:${process.env.PATH}` }, timeout: 20000 }, (e, o) => (e ? rej(e) : res(String(o).split('\n')))));
        const stopped = path.join(home, 'stopped');
        return [...pids.filter(([, pid]) => out.includes(`SWEPT:${pid}`)).map(([k]) => k), ...(fs.existsSync(stopped) ? fs.readFileSync(stopped, 'utf8').trim().split('\n') : [])].sort().join(' ');
      };
      const LEGS = sweepSharedLegs(), [ends, redEnds] = await Promise.all([sweepOver(LEGS), sweepOver(anchored(LEGS, 'vs_rec_names "$kf" "$RID"', 'grep -q "$RID" "$kf"', "the release's rule of the sweep", { count: 2 }))]);
      ok(ends === 'claude gpt old' && redEnds === [...all, 'old', 'old-fork'].sort().join(' '), "…and what a start ends before it: the runs of that conversation, and never a fork's or one that came from it. RED (the release's rule, a copy): resuming a conversation ended the living runs of its forks", { ends, redEnds });
      // A LIVE WINDOW OF THIS HUB THAT RUNS ANOTHER CONVERSATION NOW (主开发 r16848): its start line still names the one it was to resume, which the CLI copied by itself. «claude» is such a
      // window's run; the run «old» is held by a window that went back into it and runs the very conversation
      const RSM = require('../src/resume-store.js'), RS_REL = 'src/resume-store.js', HO_REL = 'src/hosts.js', win = new Map([['claude', { backend: 'claude', host: 'ssh-m', claudeSessionId: OTHER, backendSessionId: OTHER, _cliSaidId: OTHER }], ['w-2', { backend: 'claude', host: 'ssh-m', keeperSid: 'old', claudeSessionId: CONV, backendSessionId: CONV }],
        ['cleared', { backend: 'claude', host: 'ssh-m', claudeSessionId: OTHER, backendSessionId: OTHER, _cliSaidId: CONV }], ['not-said', { backend: 'claude', host: 'ssh-m', claudeSessionId: null, backendSessionId: null }]]);   // …one whose CLI went on in this conversation (its card still goes by the first), and one whose id nobody has said
      const RS_SRC = fs.readFileSync(path.join(REPO, RS_REL), 'utf8'), listOf = (M) => M.writerSweepOpts('claude', win, 'ssh-m').onOther(CONV), listRed = (from, to, tag) => listOf(MC.load(RS_REL, anchored(RS_SRC, from, to, tag), tag.replace(/\W+/g, '-')));
      const others = listOf(RSM), redOthers = listRed('live.filter(([, es]) => another(es, id))', 'live', 'every live window'), redCard = listRed('es.backendSessionId, es._cliSaidId]', 'es.backendSessionId]', "the card's id alone"), redUnsaid = listRed('idsOf(es).length > 0 && ', '', 'an id nobody said is another one');
      const HO_SRC = fs.readFileSync(path.join(REPO, HO_REL), 'utf8'), KEEPS = 'm && (!protectSids.includes(m[2]) || /^(?:lock|part)$/.test(m[3]))', hubOf = (to, tag) => MC.load(HO_REL, anchored(HO_SRC, KEEPS, to, tag), tag.replace(/\W+/g, '-')).HostManager;
      const heldOnly = hubOf('m && !(m[3] && protectSids.includes(m[2]))', 'a live window by its open history alone'), everyRun = hubOf('m && !protectSids.includes(m[2])', 'every run of a listed window');
      const [stands1, redLook, redAll] = (await Promise.all([look(t, { backend: 'claude', protectSids: others }), look(t, { backend: 'claude', protectSids: others }, undefined, false, heldOnly), look(t, { backend: 'claude', protectSids: redOthers })])).map(names);
      ok(others.join() === 'claude' && redCard.join() === 'claude,cleared' && redUnsaid.join() === 'claude,not-said', "which of this hub's windows run ANOTHER conversation now: the one whose every known id is another. RED (two copies): one whose CLI went on in this very conversation after a /clear, and one whose id nobody has said yet, counted as another's, and the start ended them", { others, redCard, redUnsaid });
      ok(stands1 === 'gpt old' && redLook === 'claude gpt old' && redAll === 'gpt', "a run whose start line names this conversation, in a live window of this hub that runs a copy of it now, is no run of it; the run of a window that runs the very conversation is still found, and gone into. RED (two copies): the look named the window's run as this conversation's, to go into or to end; and with every live window left out, a run that is this conversation's was not seen", { others, redOthers, stands1, redLook, redAll });
      put(born.home, ROLL, '{"type":"session_meta","payload":{"thread_source":"subagent"}}\n'); const LISTED = { protectSids: [LIVES.sid] }, [helper, redHelper] = await Promise.all([look(born, LISTED), look(born, LISTED, undefined, false, everyRun)]); put(born.home, ROLL, '{"type":"session_meta","payload":{"thread_source":"user"}}\n');
      ok(!!helper && helper.part === true && redHelper === null, "a sub-agent's thread that such a window's run holds is still told as one: the resume is refused by its own sentence. RED (a copy, every run of a listed window left out): nothing was told, and a second program started on that thread", { helper, redHelper });
      // …but one that CAME BACK to this conversation before the hub heard of it: its program's own lock file says so now, and is asked before its start line. The end a person asks for by that
      // run's name reaches it: the create takes the run named out of the list its sweep passes over
      const again = { home: machine(), sent: [] }, lockAt = (id) => put(again.home, `.claude/sessions/${process.pid}.json`, JSON.stringify({ pid: process.pid, sessionId: id })); record(again.home, 'claude', lines.claude); lockAt(OTHER);
      const awayStill = names(await look(again, { backend: 'claude', protectSids: others })); lockAt(CONV);
      const [cameBack, redBack] = (await Promise.all([look(again, { backend: 'claude', protectSids: others }), look(again, { backend: 'claude', protectSids: others }, cutTo('if ! vs_rec_forks "$1" "$RID" && grep', 'if ! vs_rec_names "$1" "$RID" && ! vs_rec_forks "$1" "$RID" && grep', 'the start line asked first'))])).map(names);
      const OPTS = between(fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), '          const sweepOpts = ', '\n', "the create's own lists of the sweep"), listFor = (M, endHeld) => new Function('writerSweepOpts', 'backend', 'activeSessions', 'data', `${OPTS}\nreturn sweepOpts;`)(M.writerSweepOpts, 'claude', win, { endHeld })('ssh-m').onOther(CONV).join();
      const passes = [listFor(RSM, 'claude'), listFor(RSM), listFor(RSM, true), listFor(MC.load(RS_REL, anchored(RS_SRC, '.filter((sid) => sid !== ends)', '', 'the run named by the press'), 'the-run-named'), 'claude')].join(' | ');
      ok(awayStill === 'null' && cameBack === 'claude' && redBack === 'null', "a listed window's program whose own lock file names this conversation again is its run; while the lock names another one it is none. RED (its start line asked first, a copy): nothing was found, and a second program started beside it", { awayStill, cameBack, redBack });
      ok(passes === ' | claude | claude | claude', "…and the end asked for by that run's name ends it (the sweep of the leg below with no list), while any other start still passes over it. RED (a copy): the sweep passed over the very run whose end was asked for", passes);
      // …both roads hand their machine's look that list, for the conversation asked for
      const askS = async (Lm) => { let q = null; await start(c, mine(), { mode: 'chat', agentd, keeper: (_id, _conv, o) => { q = o; return null; }, data: RESUME, sweepOpts: () => ({ sweep: () => ':', protectSids: ['all'], onOther: (id) => [`none of ${id}`] }), ...(Lm ? { Lm } : {}) }); return q && String(q.protectSids); };
      const askD = async (Lm) => { let q = null; await paired({}, { keeper: (o) => { q = o; return null; }, sweepOpts: () => ({ sweep: () => 'true', protectSids: ['all'], onOther: (id) => [`none of ${id}`] }), ...(Lm ? { Lm } : {}) }); return q && String(q.protectSids); };
      const HAND = 'sweepOpts(h.id).onOther?.(data.resumeId)', WHOLE = 'sweepOpts(h.id).protectSids';
      const handed = [await askS(), await askD(), await askS(MC.load(SSH_REL, anchored(SSH_SRC, HAND, WHOLE, 'ssh: every live window'), 'ssh-whole-list')), await askD(MC.load(DIAL_REL, anchored(DIAL_SRC, HAND, WHOLE, 'paired: every live window'), 'dial-whole-list'))];
      const asks = ['src/ws-create.js', 'src/ws-handler.js', ...fs.readdirSync(path.join(REPO, 'src/spawn')).map((f) => `src/spawn/${f}`)].flatMap((f) => fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => /hosts\.findKeeperFor\(/.test(l) && !/^\s*(\/\/|\*)/.test(l)));
      ok(JSON.stringify(handed) === JSON.stringify([`none of ${CONV}`, `none of ${CONV}`, 'all', 'all']) && asks.length === 4 && fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8').includes('const met = runVerdict(k, { data, h: hosts.get(owners[0]),') && asks.every((l) => /protectSids: sweepOpts\([\w.[\]]+\)\.onOther\?\.\(data\.resumeId\)/.test(l)), "…and both roads ask with the windows that run another conversation than the one asked for, as the lines of the two others do (the create that finds the machine by itself, where what the look found is judged by the same rule, and the one that names a run for a dialog). RED (two copies): with every live window", { handed, asks: asks.length });
      // …and the sweep leaves such a window's run alone, in both of its legs that go by a record: Claude's own text, whole, its scan of open files narrowed to this program
      const CSW = require('../src/harnesses/index.js').harnessOf('claude').store.writerSweep, narrow = (text) => anchored(text, SCAN, `/proc/${process.pid}; do`, 'the scan narrowed to this suite'), whole = narrow(CSW(CONV, shq, { protectSids: ['gpt'], otherSids: ['claude', 'old'] })), GUARD = '  vs_others_run "$kf" && continue\n';
      const oneCut = (n) => { const at = whole.split(GUARD); if (at.length !== 3) throw new Error(`the live windows' line stands ${at.length - 1} times`); return n === 0 ? at[0] + at[1] + GUARD + at[2] : at[0] + GUARD + at[1] + at[2]; };
      const [left, redStore, redKeeper, redNoList] = await Promise.all([sweepOver(whole), sweepOver(oneCut(0)), sweepOver(oneCut(1)), sweepOver(anchored(whole, "OTHERS='claude old'", "OTHERS=''", 'a list that never came'))]);
      ok(left === 'gpt' && redStore === 'claude gpt' && redKeeper === 'gpt old' && redNoList === 'claude gpt old', "…and the sweep before a start ends no run of a live window that runs another conversation, by the agent's record or by the old keeper's; the run of one that runs this very conversation (its end was asked for) is ended. RED (each leg without its line, and the text without the list): the window's turn was ended by another conversation's resume", { left, redStore, redKeeper, redNoList });
      // A FORK THAT WAITS FOR ITS FIRST MESSAGE (主开发 r16850): Claude's own lock file still names its source. Its record is not asked for its lock; the lock of a run that came to this
      // conversation by itself is
      const TITLE = "fix the '--fork-session' flag", titled = await lineOf(c, mine(), new CL.constructor({ claudeCmd: 'claude', supportsName: true }), { resumeId: CONV, sessionName: TITLE }), T = { home: machine(), sent: [] }; record(T.home, 'titled', titled); kept(T.home, 'titled-old', false, { cmd: ['claude', '--resume', CONV, '--name', TITLE] });
      const byTitle = names(await look(T, { backend: 'claude' })), redTitle = names(await look(T, { backend: 'claude' }, cutTo(`s/--resume[^0-9A-Za-z]*[0-9A-Za-z_-]*['\\", ]*--fork-session//g`, '/--fork-session/s/--resume[^0-9A-Za-z]*[0-9A-Za-z_-]*//g', "the flag's word anywhere")));
      ok(JSON.stringify(titled).includes('--fork-session') && byTitle === 'titled titled-old' && redTitle === 'null', "a conversation whose TITLE names the fork's flag, quoted even, is no fork: its run is its own, in either record. RED (the word anywhere in the record, a copy): nothing was found, and a second program started beside it", { titled, byTitle, redTitle });
      const waits = { home: machine(), sent: [] }, came = await lineOf(c, mine(), CL, { resumeId: OTHER }), lock = (home, pid) => put(home, `.claude/sessions/${pid}.json`, JSON.stringify({ pid, sessionId: CONV }));
      record(waits.home, 'claude-fork', lines['claude-fork']); kept(waits.home, 'old-fork', true); record(waits.home, 'came', came); lock(waits.home, process.pid);
      const [waiting, redWaiting] = (await Promise.all([look(waits, { backend: 'claude' }), look(waits, { backend: 'claude' }, cutTo('! vs_rec_forks "$1" "$RID" && ', '', "a fork's lock asked too"))])).map(names);
      const stays = names(await look(waits, { backend: 'claude', protectSids: ['came'] })), redStays = names(await look(waits, { backend: 'claude', protectSids: ['came'] }, undefined, false, everyRun));
      ok(stays === 'came' && redStays === 'null', "a program whose own lock says that it came to this conversation by itself is its run, whatever the hub last heard of its window (a /clear before the hub was restarted). RED (a copy, every run of a listed window left out): nothing was found, and a second program started beside it", { stays, redStays });
      ok(waiting === 'came' && redWaiting === 'came claude-fork old-fork', "a fork that waits for its first message shows its source's id in its own lock file, and is no run of its source; a run whose lock says that it came to this conversation is one. RED (a copy): the fork was gone into, or ended, as its source's own run", { waiting, redWaiting });
      // …nor does Claude's own leg by the lock files end it, by VibeSpace's record of it or by the program's own arguments; nor the program of a live window that copied this conversation by
      // itself, by its record or, on this machine, by its arguments and the window's mark. Each stand-in's lock names this conversation. ENDED: a writer; a fork whose OWN conversation it is
      // («own»); one that only speaks of the flag («titled»); one whose number an earlier program's record holds («over»); two that came here by themselves though their windows are listed
      // («back», «returned»); one whose number stands in a record that holds no birth, so nothing proves it that run's («unborn»); one that a tool of the window «here» started («nested», it bears the mark too), and one that went on by itself after its tool had ended («loose»)
      const cbin = path.join(dir, 'claude'), idle = path.join(dir, 'idle.js'), wrap = path.join(dir, 'chat-wrapper.js'), upOf = (k) => path.join(dir, `up-${k}`), told3 = (k) => { try { return Number(fs.readFileSync(upOf(k), 'utf8')) || 0; } catch { return 0; } }; fs.symlinkSync(process.execPath, cbin);
      fs.writeFileSync(idle, `const f = require('fs'), [, , mark, stop] = process.argv, { T12, ...env } = process.env; f.writeFileSync(mark, String(process.pid)); setInterval(() => { if (f.existsSync(stop)) process.exit(0); }, 40);
setTimeout(() => process.exit(0), 180000); if (T12) require('child_process').spawn('sh', ['-c', '"$@"; :', 'sh', ...JSON.parse(T12)], { stdio: 'ignore', env });\n`);
      fs.writeFileSync(wrap, "require('child_process').spawn(process.argv[2], process.argv.slice(3), { stdio: 'ignore' }).once('exit', () => process.exit(0));\n");
      const FORK = ['--resume', CONV, '--fork-session'], WRITES = ['--resume', CONV], HERE = { CLAUDE_WEBUI_SESSION_ID: 'here' }, argsOf = (k, words) => [cbin, idle, upOf(k), STOP, ...words];
      const CAST = { writer: [WRITES], own: [['--resume', OTHER, '--fork-session']], titled: [[...WRITES, 'why does --fork-session hang']], over: [[]], back: [['--resume', OTHER], HERE, [process.execPath, wrap]], returned: [[]], unborn: [[]], nested: null, loose: [WRITES, HERE], fork: [FORK], hidden: [[]], moved: [[]], here: [WRITES, { ...HERE, T12: JSON.stringify(argsOf('nested', WRITES)) }, [process.execPath, wrap]] };
      for (const [k, v] of Object.entries(CAST)) if (v) { const [bin3, ...rest] = [...(v[2] || []), ...argsOf(k, v[0])]; kids.push(cp.spawn(bin3, rest, { stdio: 'ignore', env: { ...bare, ...(v[1] || {}) } })); }
      const cast = Object.keys(CAST), pid3 = {}; for (let i = 0; i < 750 && !cast.every((k) => (pid3[k] = told3(k))); i++) await new Promise((r) => setTimeout(r, 20));
      if (!cast.every((k) => pid3[k])) throw new Error('NOT FORMED: a stand-in for a Claude never said that it runs');
      const REC = { over: [lines['claude-fork'], { startTime: 'l1' }], returned: [came], unborn: [lines['claude-fork'], { startTime: undefined }], hidden: [lines['claude-fork']], moved: [lines.claude] };
      const sweptOf = async (text, ks) => {
        const home = machine(); for (const k of ks) { lock(home, pid3[k]); if (REC[k]) record(home, k, REC[k][0], { childPid: pid3[k], startTime: birthToken(pid3[k]), ...(REC[k][1] || {}) }); }
        const out = await new Promise((res, rej) => cp.execFile('sh', ['-c', text], { env: { ...process.env, HOME: home }, timeout: 20000 }, (e, o) => (e ? rej(e) : res(String(o).split('\n'))))); return ks.filter((k) => out.includes(`SWEPT:${pid3[k]}`)).join(' ');
      };
      const own3 = narrow(CSW(CONV, shq, { otherSids: ['moved', 'returned', 'here'] })), ENDS = 'kill -TERM "$1" 2>/dev/null && echo', saidOnly = (from, to, what) => anchored(anchored(own3, from, to, what), ENDS, 'echo', 'told, not ended');
      const [redUnborn, redArgs, redMark, redRecord, redLine, redWords, redAbove, redLoose] = await Promise.all([sweptOf(saidOnly(' && [ -n "$cst" ]', '', 'a record that holds no birth'), ['unborn']), sweptOf(saidOnly('fork) return 0;; ', '', 'a fork by its arguments not asked'), ['fork']), sweptOf(saidOnly(' resume) vs_marked_other "$1" && return 0;;', '', "the window's mark not asked"), ['here']),
        sweptOf(saidOnly('  vs_spared_run "$1" claude && return 0\n', '', 'the records not asked'), ['hidden', 'moved']), sweptOf(saidOnly('vs_others_run "$1" && vs_rec_names "$1" "$RID"', 'vs_others_run "$1"', 'a listed window whatever its start line'), ['back', 'returned', 'nested']),
        sweptOf(saidOnly('resume) vs_marked_other', '*) vs_marked_other', 'the mark whatever the arguments'), ['back', 'returned', 'nested']), sweptOf(saidOnly('if vs_is_cli "$up" claude; then', 'if false; then', 'what stands above it not asked'), ['back', 'returned', 'nested']), sweptOf(saidOnly('  done\n  return 1\n}\nvs_spared() {', '  done\n  return 0\n}\nvs_spared() {', 'the mark without its wrapper'), ['nested', 'loose'])]);
      // A FORK RESUMED BY ITS OWN ID WHILE ITS PARENT RUNS ON: each program's lock names its own conversation by now; the fork's start line and arguments go on naming the parent
      const FORKED = 'fade0000-0000-4000-8000-00000000f0cc', pair = { home: machine(), sent: [] }; for (const [k, id, sid, line] of [['writer', CONV, 'parent', lines.claude], ['fork', FORKED, 'its-fork', lines['claude-fork']]]) { put(pair.home, `.claude/sessions/${pid3[k]}.json`, JSON.stringify({ pid: pid3[k], sessionId: id })); record(pair.home, sid, line, { childPid: pid3[k], startTime: birthToken(pid3[k]) }); }
      const apart = async (id, cut = (q) => q) => { const out = await new Promise((res, rej) => cp.execFile('sh', ['-c', [ENDS, ENDS.replace('$1', '$cpid')].reduce((q, end) => anchored(q, end, 'echo', 'told, not ended'), cut(narrow(CSW(id, shq))))], { env: { ...process.env, HOME: pair.home }, timeout: 20000 }, (e, o) => (e ? rej(e) : res(String(o).split('\n'))))); return ['writer', 'fork'].filter((k) => out.includes(`SWEPT:${pid3[k]}`)).join(' '); };
      const ownIds = [names(await look(pair, { backend: 'claude', id: FORKED })), names(await look(pair, { backend: 'claude' })), await apart(FORKED), await apart(CONV), await apart(FORKED, (q) => anchored(q, 'if (r) print', 'if (r || f) print', 'a fork, whosever it is'))].join(' | ');
      const byLock = await sweptOf(own3, cast), gone = () => ['writer', 'own', 'titled', 'over', 'back', 'returned', 'unborn', 'nested', 'loose'].every((k) => { try { process.kill(pid3[k], 0); return false; } catch { return true; } }); for (let i = 0; i < 500 && !gone(); i++) await new Promise((r) => setTimeout(r, 20));
      ok(ownIds === 'its-fork | parent | fork | writer | ', "a fork resumed by its own id while its parent runs on: the look and the sweep reach the fork's run and never the parent's, and the parent's own resume the parent's alone. RED (any fork's arguments spare it, a copy): the fork's program went on beside the new one", ownIds);
      ok(redUnborn === '', 'RED (a record that holds no birth is taken at its number, a copy): the program that has that number now was left writing beside the new one', { redUnborn });
      ok(byLock === 'writer own titled over back returned unborn nested loose' && gone(), "…and the sweep's leg by the lock files ends every program that writes this conversation, and none of the four that only seem to: a fork that waits, by its arguments or by VibeSpace's record of it, and a live window's program that runs a copy, by its record or by the window's mark", byLock);
      ok(redArgs === 'fork' && redMark === 'here' && redRecord === 'hidden moved', 'RED (three copies: the arguments, the mark, the records not asked): each of the four was ended by this conversation\'s resume', { redArgs, redMark, redRecord });
      ok(redLine === 'back nested' && redWords === 'returned nested' && redAbove === 'back returned' && redLoose === 'nested', 'RED (four copies: a listed window\'s program spared whatever its start line, whatever its arguments, whatever Claude stands above it, with no wrapper of the window above it): a true writer went on beside the new program', { redLine, redWords, redAbove, redLoose });
      // …the same for a ChatGPT run of a live window that went on in another thread and holds this one's history open, with no mark in its environment (the agent tools off)
      const XSW = require('../src/harnesses/index.js').harnessOf('codex').store.writerSweep, overOnly = (pids, lists, ps = "printf '' |") => [[SCAN, `${pids.map((p) => `/proc/${p}`).join(' ')}; do`], ['ps -eo pid=,args= 2>/dev/null |', ps], [ENDS, 'echo']].reduce((q, [from, to]) => anchored(q, from, to, 'the ChatGPT sweep over the stand-ins alone'), XSW(CONV, shq, lists)), WINDOWS = { protectSids: [LIVES.sid], otherSids: [LIVES.sid] }, x3 = overOnly(born.pids, WINDOWS), npm3 = overOnly(npm.pids, WINDOWS);
      const held3 = async (text, w = born) => new Promise((res, rej) => cp.execFile('sh', ['-c', text], { env: { ...process.env, HOME: w.home }, timeout: 20000 }, (e, o) => (e ? rej(e) : res(w.pids.filter((p) => String(o).split('\n').includes(`SWEPT:${p}`)).length))));
      const [stands3, redHeld] = await Promise.all([held3(x3), held3(anchored(x3, '  vs_spared_run "$1" codex && return 0\n', '', 'the record of the run it stands in not asked'))]);
      ok(stands3 === 0 && redHeld === 1, "a live ChatGPT window's program that still holds this thread's history open is not ended by a resume of it, with the agent tools off too. RED (the record of its run not asked, a copy): the window's turn was ended", { stands3, redHeld });
      const shim3 = await Promise.all([held3(npm3, npm), held3(anchored(npm3, NEAR, FAR, 'a Codex between counts as another program'), npm)]);
      ok(shim3.join() === '0,1', "…the same for a Codex as npm installs it. RED (the script counted as another program between, a copy): the window's program was ended", shim3);
      // …and its leg by the start lines: a fork's names its parent, and is no writer of it. The lines are the real adapter's, told of two stand-ins' numbers
      const listed = { home: machine(), pids: [born.pids[0], npm.pids[0]] }; put(listed.home, 'ps', [lines['gpt-fork'], lines.gpt].map((l, i) => `${listed.pids[i]} ${l.join(' ').replace(/\s+/g, ' ')}\n`).join(''));
      const byLine = overOnly([0], {}, 'cat "$HOME/ps" |'), endsOf = async (text) => { const o = await new Promise((res, rej) => cp.execFile('sh', ['-c', text], { env: { ...process.env, HOME: listed.home }, timeout: 20000 }, (e, out) => (e ? rej(e) : res(String(out).split('\n'))))); return ['fork', 'resume'].filter((_, i) => o.includes(`SWEPT:${listed.pids[i]}`)).join(' '); };
      const lineLeg = [await endsOf(byLine), await endsOf(anchored(byLine, '|*CODEX_WEBUI_FORK=1*)', ')', "a fork's line asked as a resume's"))].join(' | ');
      ok(lineLeg === 'resume | fork resume', "a ChatGPT conversation's resume ends the program whose start line resumes it, and passes over a fork's, whose line names it as its parent. RED (the fork's word not asked, a copy): the living fork's program was ended when its parent was resumed", lineLeg);
      // …the arguments read on their own, where the machine gives them apart (/proc) and where it gives one line (ps)
      const ASKS = between(CSW(CONV, shq), 'vs_args_say() {', '\nvs_mark() {', "Claude's own question of its arguments"), P = '/proc/$1/cmdline', at = path.join(dir, 'words'), asked = (words, ps) => { fs.writeFileSync(at, words.join('\0') + '\0'); return cp.spawnSync('sh', ['-c', `RID=${CONV}\nps() { tr '\\000' ' ' < "$WORDS"; }\n${ASKS.split(P).join(ps ? path.join(dir, 'no-such-file') : at)}\nvs_args_say 7`], { env: { ...process.env, WORDS: at }, encoding: 'utf8', timeout: 20000 }).stdout.trim() || '-'; };
      const rows = [['claude', ...FORK], ['claude', '--fork-session', `--resume=${CONV}`], ['claude', '-r', CONV, '--fork-session'], ['claude', '--resume', CONV], ['claude', '--resume', OTHER, '--fork-session'], ['claude', '--resume', CONV, 'why does --fork-session hang'], ['claude', '--resume', CONV, '--name', 'x', '--fork-session']], said3 = [false, true].map((ps) => rows.map((w) => asked(w, ps)).join(' '));
      ok(ASKS.split(P).length === 3 && said3[0] === 'fork fork fork resume - resume fork' && said3[1] === 'fork fork fork - - - -', '…a fork by each way its arguments can say it; a flag inside a sentence is none. Where the machine gives one line alone (no /proc), only the two side by side are taken for a fork', said3);
    } finally { fs.writeFileSync(STOP, ''); for (const k of kids.filter((q) => q.spawnfile === 'sleep')) k.kill(); }
  }
  // …AND WHO PAYS FOR A RUN GONE BACK INTO IS NOT KNOWN: the hub's own word (server.js sessionAuth) over the two harnesses' answers, which read a blank as that machine's login
  {
    const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), a0 = SRV.indexOf('function sessionAuth(s) {'), AUTH = a0 < 0 ? '' : SRV.slice(a0, SRV.indexOf('\n}\n', a0) + 2);
    const authOf = (text) => new Function('hosts', 'accounts', 'require', `${text}\nreturn sessionAuth;`)({ get: () => ({ name: 'the box' }) }, { get: (id) => (id === 'sub-here' ? { id, type: 'subscription', name: 'Here' } : null) }, (p) => require(path.join(REPO, p)));
    const LINE = 's._valuesNotKnown === true && !listed()', now = authOf(AUTH), red = authOf(anchored(AUTH, LINE, 'false', 'the payer of a run nobody has read'));
    const ran = [{ backend: 'claude', _apiKeySource: 'none' }, { backend: 'codex' }].map((s) => ({ host: 'ssh-m', _accountId: null, ...s })), back = ran.map((s) => ({ ...s, _valuesNotKnown: true })), src = (f, l) => l.map((s) => { const r = f(s); return `${r.source} @ ${r.hostName}`; });
    const got = [src(now, back), src(now, ran), src(red, back)];
    ok(JSON.stringify(got) === JSON.stringify([['unknown @ the box', 'unknown @ the box'], ['subscription @ the box', 'codex-cli @ the box'], ['subscription @ the box', 'codex-cli @ the box']]), "back in a run that stood there: the window says that who pays is not known, for either harness; a start of its own there still names that machine's login; RED (each harness asked alone): that machine's own login, told of a run on another account", got);
    // …and where its record names the payer, that account is told while it is in this hub's list; one that was removed since is not known, never «API key»
    const paidOn = (id) => back.map((s) => ({ ...s, _accountId: id })), keyed = authOf(anchored(AUTH, '!listed()', '!s._accountId', 'the account alone')), whose = [src(now, paidOn('sub-here')), src(now, paidOn('sub-gone')), src(keyed, paidOn('sub-gone'))];
    ok(JSON.stringify(whose) === JSON.stringify([['subscription @ the box', 'codex-subscription @ the box'], ['unknown @ the box', 'unknown @ the box'], ['api-key @ the box', 'codex-subscription @ the box']]), 'back in a run that an account of this hub pays: the window names it; one whose account was removed since says that who pays is not known. RED (the account not looked up): «API key», told of a run on a subscription', whose);
    // …told to nothing else either as somebody's: the create's own line, the ledger's writer, the two readers of whose quota a reading is, the account menu's tick, and the window's held message
    const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), lineOf = (rel, head) => between(srcOf(rel), head, '\n', `${rel}: ${head.trim().slice(0, 40)}`);
    const LAYS = lineOf('src/ws-create.js', '            if (data.heldSid || data._wentInto || data.keeperSid) {'), WAS = { _accountId: 'acct-of-the-create', _billingHow: 'explicit', _authAtSpawn: 'x', _permissionMode: 'plan', _effort: 'high', _modelOrigin: 'm', _effortOrigin: 'e' };
    const laysOn = (text, data) => { const s = { ...WAS }; new Function('data', 'session', text)(data, s); return [s._accountId, s._permissionMode, s._valuesNotKnown === true].join(','); };
    const lays = [{ heldSid: 'r', _wentInto: true }, { _wentInto: true }, {}, { _wentInto: true, accountId: 'subscription', _loginSaid: true }].map((d) => laysOn(LAYS, d)), layRed = laysOn(anchored(LAYS, ' || data._wentInto', '', 'the way back alone'), { _wentInto: true }), MODE_LEFT = anchored(LAYS, ", '_permissionMode', ...(", ', ...(', 'the mode of this start left on'), modeRed = laysOn(MODE_LEFT, { _wentInto: true });
    ok(JSON.stringify(lays) === JSON.stringify([',,true', ',,true', 'acct-of-the-create,plan,false', ',,true']) && layRed === 'acct-of-the-create,plan,false' && modeRed === ',plan,true', "a create that named no account and met a run there went into THAT run: its own account is told as nobody's and its own permission mode as nobody's, as on the way back; RED (the way back alone): the window named this start's account, on a program that runs on another; RED (the mode left on): it named this start's mode; the same where the account was that machine's own login, laid by a restart's rule and stated by nobody", { lays, layRed, modeRed });
    const byCard = [laysOn(LAYS, { keeperSid: 'r' }), laysOn(LAYS, { keeperSid: 'r', _paysThere: 'a-1' }), laysOn(anchored(LAYS, ' || data.keeperSid) {', ') {', 'a run its card named'), { keeperSid: 'r' })];
    ok(JSON.stringify(byCard) === JSON.stringify([',,true', 'a-1,,true', 'acct-of-the-create,plan,false']), "a run entered by its card's own name, with no look: the same. RED (that way in left out, a copy): the window names this start's account and mode, on a program nobody read", byCard);
    // …BUT WHO PAYS is told and kept where that run's own record here says it (row B-8604, `_paysThere`), whatever brought the start in (主开发 r17050): that account, or that machine's own login; how it bills, the token it spends and its mode are nobody's
    const goesIn8 = (pays, text = LAYS, way = { accountId: pays }) => { const s = { backend: 'claude', host: 'ssh-m', claudeSessionId: CONV, backendSessionId: CONV, ...WAS, _oatRoad: 'env', _oatGen: 3 }; new Function('data', 'session', text)({ _wentInto: true, ...way, _paysThere: pays }, s); return s; };
    const shows8 = new Function('hosts', 'accounts', 'require', `${AUTH}\nreturn sessionAuth;`)({ get: () => ({ name: 'the box' }) }, { get: (id) => ({ id, name: `«${id}»`, type: 'subscription' }) }, (p) => require(path.join(REPO, p)));   // the hub's own word again, over a list that holds the accounts
    const tells8 = (s) => { const v = require('../src/resume-continuity.js').runValuesOf(s) || {}, b = shows8(s); return `${s._permissionMode || '-'} ${s._billingHow || '-'} ${s._oatRoad || '-'} ${s._oatGen || '-'} · ${b.source} ${b.name || '-'} · ${v.accountId || '-'} ${v.accountOnly === true ? 'alone' : v.permission || '-'}`; };
    const WAYS8 = [undefined, { heldSid: 'r' }, {}], each8 = (pays, text) => [...new Set(WAYS8.map((w) => tells8(goesIn8(pays, text, w))))].join(' | '), seat8 = each8('sub-1'), login8 = each8('subscription');   // named by the start · the way back · a start that names none
    const red8 = tells8(goesIn8('sub-1', anchored(LAYS, ' || data._wentInto', '', "the start's own values left on"))), redLogin8 = tells8(goesIn8('subscription', anchored(LAYS, "own ? 'own-login' : true", 'true', 'that login told as not known'))), redBlank8 = tells8(goesIn8('sub-1', anchored(LAYS, 'data._paysThere || null', 'null', 'who pays left blank'), { heldSid: 'r' }));
    ok(seat8 === '- - - - · subscription «sub-1» · sub-1 alone' && login8 === '- - - - · subscription - · subscription alone', "a start that went into a run whose own record here says who pays, on the very account it names, by the way back, or naming none: the window says it, that account or that machine's own login, and a restart of it knows as much and no more; its permission mode, how it bills and the token it spends are nobody's word", { seat8, login8 });
    ok(red8 === 'plan explicit env 3 · subscription «acct-of-the-create» · acct-of-the-create plan' && redLogin8 === '- - - - · unknown - · - -' && redBlank8 === redLogin8, "RED (the start's own values left on, a copy): the window claimed this start's permission mode for a run nobody read; RED (that machine's own login told as not known; on the way back, who pays left blank: two copies): nobody could say who pays, though the record does", { red8, redLogin8, redBlank8 });
    // …so an ask of that run reaches the person: the hub answers one by itself where the record says full access, and that was the mode SAVED with the conversation, never the run's
    const answered = (text) => { const s = { ...WAS, mode: 'chat', _permissionMode: 'bypassPermissions' }; new Function('data', 'session', text)({ _wentInto: true }, s); return !!require('../src/server/bypass-auto-allow.js').judge(s, { type: 'control_request', request_id: 'r1', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'ls' } } }); };
    ok(answered(LAYS) === false && answered(MODE_LEFT) === true, 'an ask of a run met by a resume that named no account is put before the person, also where full access is saved with the conversation; RED (the mode left on): the hub allowed it by itself, on a mode that run was never given', { now: answered(LAYS), red: answered(MODE_LEFT) });
    // …and the page is told that nobody has read the mode, by both answers a window gets (the creator's, an attach's), until the run's own word or a person's pick stands on the record (主开发 r16880)
    const MNR = require('../src/resume-continuity.js').modeNotRead, says = ['src/ws-create.js', 'src/ws-handler.js'].map((rel) => { const m = [...srcOf(rel).matchAll(/permissionNotKnown: (\S+\(session\)),/g)]; ok(m.length === 1, `setup: ${rel} says it at one place`); return new Function('session', 'modeNotRead', 'require', `return ${m[0][1]};`); });
    const RUNS = [{ _valuesNotKnown: true, _permissionMode: null }, { _valuesNotKnown: true, _permissionMode: 'plan' }, { _permissionMode: null }], hears = (rule) => says.map((f) => RUNS.map((s) => f(s, rule, () => ({ modeNotRead: rule }))).join(' ')).join(' / ');
    const RULE = lineOf('src/resume-continuity.js', 'const modeNotRead = '), byPayer = new Function(`${anchored(RULE, ' && !s._permissionMode', '', 'a mode that stands on the record')}\nreturn modeNotRead;`)();
    ok(hears(MNR) === 'true false false / true false false' && hears(byPayer) === 'true true false / true true false', 'the window of such a run is told that its permission mode is not known, by the creator\'s answer and by an attach\'s; one whose mode the run named or a person set is not, nor a start of its own that names none. RED (by the payer alone, a copy): a window whose mode a person set was told so again', { now: hears(MNR), red: hears(byPayer) });
    // THE CREATE ITSELF: a way back carries nothing of the page's; one that names no run, or is no resume of a chat on another machine, is refused by name
    const WC = srcOf('src/ws-create.js'), BACK = between(WC, '          delete data._wentInto;', '          // ...and the guard below waves a request through', 'the way back at the create'), LN = require('../src/spawn/line.js'), HOLDS = require('../src/spawn/dial-hold.js');
    const creates = (more, text = BACK, on = { name: 'the box' }) => { const said = [], data = { mode: 'chat', hostId: 'ssh-m', resume: true, resumeId: CONV, heldSid: 'sess-8-8', ...more };
      const how = new Function('data', 'ws', 'wayBackOf', 'HOLD', 'spawnFor', 'hosts', `for (;;) { ${text}\nreturn 'goes on'; } return 'ends there';`)(data, { send: (m) => said.push(JSON.parse(m).code) }, LN.wayBackOf, HOLDS, require('../src/spawn/index.js').spawnFor, { get: () => on });
      return [how, ...said, Object.keys(data).filter((k) => data[k] !== undefined).sort().join(' ')].join(': '); };
    const PAGE = { accountId: 'sub-1', poolPin: 'sub-2', restartOf: { run: 'w' }, endHeld: true, keeperSid: 'k', keeperKind: 'agentd', modelLock: true, lockModel: 'm', lockContext: 1, permissionMode: 'bypassPermissions', _wentInto: true };
    const taken = creates(PAGE), redTaken = creates(PAGE, anchored(BACK, ", 'permissionMode']", ']', "the page's own permission left on")), LEFT = 'heldSid hostId ignoreNoConvo mode resume resumeId';
    const bad = [{ heldSid: 'a run' }, { heldSid: 7 }, { heldSid: '' }, { fork: true }, { mode: 'terminal' }, { hostId: undefined }, { resumeId: undefined }], badSaid = bad.map((m) => creates(m)), redBad = creates(bad[0], anchored(BACK, 'if (!way.sid)', 'if (false)', 'a way back that names no run'));
    ok(taken === `goes on: ${LEFT}` && redTaken === `goes on: ${LEFT.replace('mode ', 'mode permissionMode ')}`, "the create takes the page's account, pin, model lock, permission and every other word on a run off the way back: what is left names the run and the conversation. RED (the permission left on, a copy)", { taken, redTaken });
    ok(badSaid.every((s) => s.startsWith('ends there: held-gone: ')) && redBad.startsWith('goes on: '), '…and one that names no run by a lawful id, a fork, a terminal of a machine that holds none, one of this machine or of no conversation is refused by name, nothing started. RED (not asked, a copy): it went on', { badSaid, redBad });
    // …AND A CARD'S OWN NAME OF A RUN (`keeperSid`) that is no lawful id names none: every road passes it by, so the start is a start, never told as one that entered a run
    const cards = [{ keeperSid: 'sess-8-8' }, { keeperSid: 'a run' }, { keeperSid: ['sess-8-8'] }, { keeperSid: '' }].map((m) => ({ heldSid: undefined, ...m })), carded = cards.map((m) => creates(m)), redCard = creates(cards[1], anchored(BACK, 'if (data.keeperSid != null && ', 'if (false && ', 'a card\'s name of a run taken as it is'));
    ok(carded.join(' | ') === ['goes on: hostId keeperSid mode resume resumeId', ...Array(3).fill('goes on: hostId mode resume resumeId')].join(' | ') && redCard === 'goes on: hostId keeperSid mode resume resumeId', "a create that names a run by no lawful id names none: the word is taken off before anything reads it. RED (left on, a copy): the window would tell a start of its own as a run nobody knows", { carded, redCard });
    // …A TERMINAL'S ON A PAIRED MACHINE (B-fb3d) goes by the same block: it names its holder as the process it takes, and no account goes along
    const byTerm = creates({ mode: 'terminal', accountId: 'sub-1', endHeld: true }, BACK, { name: 'the box', transport: 'dial' });
    ok(byTerm === 'goes on: heldSid hostId ignoreNoConvo keeperSid mode resume resumeId', "a held terminal's way back is judged at the same place, by its mode: it goes on with its holder named and no account", byTerm);
    // …AND A PRESS THAT ASKED FOR THE END OF WHATEVER RUNS THERE, refused for another cause: the refusal names the one that runs, so the yes of a dialog that stands for hours ends that one alone
    const names4 = (data, { runs = { sid: 'sess-8-8', kind: 'agentd' }, holder = null, headless = false, text = BACK } = {}) => new Function('data', 'ws', 'wayBackOf', 'HOLD', 'spawnFor', 'hosts', 'dialBridge', 'endAskedOf', 'sweepOpts', 'backend', 'endWaitOf', 'machineNameOf', `return (async () => { for (;;) { ${text}\nreturn (await endNamed()).heldSid || '-'; } })();`)(
      { mode: 'chat', hostId: 'ssh-m', resume: true, resumeId: CONV, endHeld: true, ...data }, { send() { }, ...(headless ? { _headless: true } : {}) }, LN.wayBackOf, HOLDS, () => ({ id: 'ssh' }), { get: () => ({ name: 'the box' }), findKeeperFor: async () => { if (runs === 'throws') throw new Error('no answer'); return runs; } }, { holds: { holderOf: async () => holder } }, LN.endAskedOf, () => ({}), 'claude', LN.endWaitOf, () => 'the box');
    const named4 = [await names4({}), await names4({}, { holder: 'h-7' }), await names4({ endHeld: undefined }), await names4({ endHeld: 'sess-1-0' }), await names4({}, { headless: true }), await names4({}, { runs: null }), await names4({}, { runs: { sid: 'sess-8-8', part: true } }), await names4({}, { runs: { error: true } }), await names4({}, { runs: 'throws' })].join(' ');
    const red4 = await names4({}, { text: anchored(BACK, '|| (await hosts.findKeeperFor(data.hostId,', '|| (await (async () => null)(data.hostId,', "a refusal that names a held terminal's holder alone") });
    const soon = async (answers, text = BACK) => { let t = null; const asked = new Function('data', 'ws', 'wayBackOf', 'HOLD', 'spawnFor', 'hosts', 'dialBridge', 'endAskedOf', 'sweepOpts', 'backend', 'endWaitOf', 'machineNameOf', `return (async () => { for (;;) { ${text}\nreturn (await endNamedSoon(40)).heldSid || 'none named'; } })();`)(
      { mode: 'chat', hostId: 'ssh-m', resume: true, resumeId: CONV, endHeld: true }, { send() { } }, LN.wayBackOf, HOLDS, () => ({ id: 'ssh' }), { get: () => ({ name: 'the box' }), findKeeperFor: () => (answers ? Promise.resolve({ sid: 'sess-8-8' }) : new Promise(() => { })) }, { holds: { holderOf: async () => null } }, LN.endAskedOf, () => ({}), 'claude', LN.endWaitOf, () => 'the box');
      try { return await Promise.race([asked, new Promise((r) => { t = setTimeout(r, 1500, 'waits'); })]); } finally { clearTimeout(t); } };
    const soons = [await soon(true), await soon(false), await soon(false, anchored(BACK, 'return await Promise.race([endNamed(), late]);', 'return await endNamed();', 'a refusal that waits for the machine'))];
    ok(soons.join(' · ') === 'sess-8-8 · none named · waits' && WC.split('await endNamedSoon()').length === 2, "…at the refusal for a conversation that is not found, which no machine has a word in, the person waits for that name a bounded time: a machine that is away names none. RED (not bounded, a copy): the refusal waits as long as the machine is away", soons);
    ok(named4 === 'sess-8-8 h-7 - - - - - - -' && red4 === '-', "…it names this conversation's chat that runs there, or its held terminal's holder; to a press that asked for no end, or for one program's by name, to a start nobody pressed, of a helper's thread and of a machine that did not answer it names none. RED (the chat's run not looked for, a copy): a Restart asked again could not end the run it was pressed for", { named4, red4 });
    // …KEPT ACROSS A RESTART OF THE HUB (the record it writes, read back at its start), and by a person's Restart of it, which takes what is saved and never «that machine's own login»
    const KEPT = 'valuesNotKnown: session._valuesNotKnown || undefined', READ = lineOf('src/server/boot-restore.js', '    _valuesNotKnown: meta.valuesNotKnown'), RCY = require('../src/resume-continuity.js');
    const after = (text) => { const s = { ...WAS }; new Function('data', 'session', LAYS)({ heldSid: 'r' }, s); const meta = JSON.parse(JSON.stringify(new Function('session', `return { ${KEPT} };`)(s)));
      const back2 = { backend: 'claude', host: 'ssh-m', _apiKeySource: 'none', _accountId: null, claudeSessionId: CONV, backendSessionId: CONV, ...new Function('meta', `return { ${text}\n};`)(meta) }, carry = RCY.restartCarry({ backend: 'claude', resumeId: CONV, restartOf: { run: 'w-1', states: [] } }, RCY.runValuesOf(back2), { accounts: true, strictest: 'default' });
      return `${now(back2).source} · ${carry.data.accountId || 'what is saved'}`; };
    const kept2 = [after(READ), after(anchored(READ, 'meta.valuesNotKnown || false', 'false', 'the word not read back'))];
    ok(WC.split(KEPT).length === 3 && kept2.join(' | ') === 'unknown · what is saved | subscription · subscription', "who pays is still not known after a restart of the hub, and a Restart of that window takes what is saved with the conversation. RED (the word not read back, a copy): that machine's own login was named, and a Restart moved the conversation onto it", kept2);
    const UA_REL = 'src/server/usage-attribution.js', UNREAD = 'if (!acct && meta.valuesNotKnown) return;', noted = (mod) => { const rec = [], U = mod.create({ activeSessions: new Map(), accounts: { get: () => null }, usageHistory: { recordAttribution: (q) => rec.push(q) } }); for (const [k, more] of [['c-1', { valuesNotKnown: true }], ['c-2', {}], ['c-3', { valuesNotKnown: true, accountId: 'sub-1' }]]) U.recordUsageAttribution({ claudeSessionId: k, ...more }); return rec.map((q) => Object.values(q).find((v) => /^c-\d$/.test(String(v)))).join(' '); };
    const ledger = noted(require(path.join(REPO, UA_REL))), ledgerRed = noted(MC.load(UA_REL, anchored(srcOf(UA_REL), UNREAD, '', 'the ledger line of a run nobody read'), 'ua-unread'));
    const EN = srcOf('src/server/usage-pool-engine.js'), KEYS = between(EN, 'function resolveUsageKey(session) {', 'function writeUsageCacheForKey(', 'whose quota a reading is') + between(EN, 'function liveQuotaKeyFor(session) {', '/** B-87fd follow', 'whose quota a live ask reads');
    const keysOf = (text) => { const f = new Function('accounts', 'accountsHeld', 'globalUsageKey', `${text}\nreturn [resolveUsageKey, liveQuotaKeyFor];`)({ get: () => null }, () => false, (b) => `machine:${b}`); return [{ backend: 'codex', _valuesNotKnown: true }, { backend: 'codex' }, { backend: 'codex', _valuesNotKnown: true, _accountId: 'sub-1' }].map((s) => f.map((g) => String(g(s))).join('/')).join(' '); };
    const quota = keysOf(KEYS), quotaRed = keysOf(anchored(anchored(KEYS, 'if (!session._accountId && session._valuesNotKnown === true) return null;', '', 'a live ask for a run nobody read'), 'session?._valuesNotKnown === true ? null : ', '', 'a reading of a run nobody read'));
    ok(ledger === 'c-2 c-3' && ledgerRed === 'c-1 c-2 c-3' && quota === 'null/null machine:codex/machine:codex sub-1/sub-1' && quotaRed === 'machine:codex/machine:codex machine:codex/machine:codex sub-1/sub-1', "…its requests write no line in the ledger (a line with no account IS that machine's own login, and the log only appends) and its quota readings are filed nowhere; a start of its own there, and one whose account is known since, as before. RED (three copies): both went to that machine's own login", { ledger, ledgerRed, quota, quotaRed });
    const LIFE = 'src/lib/session-lifecycle.js', TICK = lineOf(LIFE, '    const currentId = live?.webuiId ? '), tick = (text, live, host) => String(new Function('live', 'hostOfSwitch', 'heldAcct', 'savedAcct', `${text}\nreturn currentId;`)(live, host, null, null)), W = (source) => ({ webuiId: 'w', accountId: null, auth: { source } });
    const ticks = [tick(TICK, W('unknown'), 'h'), tick(TICK, W('subscription'), 'h'), tick(TICK, W('unknown'), null), tick(anchored(TICK, "(hostOfSwitch && live.auth?.source === 'unknown' ? undefined : null)", 'null', 'the tick of a run nobody read'), W('unknown'), 'h')].join(' ');
    const FIRST = lineOf(LIFE, '          const firstWords = () => {'), sends = (heldSid, text = FIRST) => { const said = []; new Function('heldSid', 'chatView', 'msg', 'initialMessage', `${text}\nfirstWords();`).call({ _sendChatMessage: (id, w) => said.push(`sent to ${id}: ${w}`) }, heldSid, { _chatInput: { _wordsBack: (w) => said.push(`in the box: ${w}`) } }, { sessionId: 's1' }, 'go on'); return said.join(); };
    const words = [sends('sess-8-8'), sends(undefined), sends('sess-8-8', anchored(FIRST, 'if (heldSid)', 'if (false)', 'the message of the refused start'))];
    ok(ticks === 'undefined null null null' && JSON.stringify(words) === JSON.stringify(['in the box: go on', 'sent to s1: go on', 'sent to s1: go on']), "…the account menu ticks no account for it, so that machine's own login is a pick like the others (RED: it stood as the one in use, and could not be picked); and the message the refused start was to send stands in the box, unsent (RED: it went into a run nobody had looked at)", { ticks, words });
    const { writerSweepOpts } = require('../src/resume-store.js'), guards = writerSweepOpts('codex', new Map([['sess-5', { backend: 'codex', host: 'h', keeperSid: 'sess-8-8' }], ['sess-6', { backend: 'codex', host: 'h' }], ['sess-7', { backend: 'codex', host: 'other', keeperSid: 'sess-9-9' }]]), 'h').protectSids;
    ok(JSON.stringify(guards) === JSON.stringify(['sess-5', 'sess-8-8', 'sess-6']), "…and a window that went back into a run stands for that run's own id too, where the sweep and the look leave this hub's windows alone", guards);
  }
  const RULE_S = 'if (!(agentdRemote || data.heldSid) ||', RULE_D = 'asksRun(data, { press, ...o })', blindS = MC.load(SSH_REL, anchored(SSH_SRC, RULE_S, 'if (data.accountId ||', "ssh: the release's look"), 'ssh-blind'), blindD = MC.load(DIAL_REL, anchored(DIAL_SRC, `if (!${RULE_D}) return null;`, `if (data.accountId || !${RULE_D}) return null;`, "paired: the release's look"), 'dial-blind');
  const redS = await bySsh({ accountId: c.id }, { Lm: blindS }), redD = await paired({ accountId: 'subscription' }, { Lm: blindD });
  ok(anew(redS) && anew(redD) && redS.runs === 0 && redD.runs === 0, "RED (the release: no look on a start with an account), both roads: the press swept the living run, a turn in flight with it, and started over it", [brief(redS), brief(redD)]);
  // A TERMINAL'S START ON A PAIRED MACHINE MEETS THE SAME RUN (主开发 r16850): its own look knows the held terminals alone, and its sweep of writers would end the chat. It attaches to none
  const term = (data = {}, o = {}) => paired(data, { mode: 'terminal', ...o }), fresh = (r) => r.started && !r.refused && r.swept > 0 && !!r.cfg && !!r.cfg.pty;
  const KEPT12 = { keeperSid: 'k-other' }, tMeets = [await term(), await term({ accountId: 'subscription' }), await term({ endHeld: 'sess-1-0' }), await term({ endHeld: true }, { headless: true }), await term(KEPT12)], tGoes = [await term({ endHeld: 'sess-8-8' }), await term({ endHeld: true }), await term({}, { keeper: null })], tDeaf = await term({}, { keeper: { error: true, reason: 'timeout' } });
  const blindT = MC.load(DIAL_REL, anchored(DIAL_SRC, 'if (!heldSid) { const run = await chatThere({ terminal: true });', 'if (!heldSid) { const run = null;', "a terminal's start that looks for no chat"), 'dial-terminal-blind'), tRed = await term({}, { Lm: blindT });
  ok(tMeets.every(stands) && tGoes.every(fresh) && tGoes.map((r) => r.runs).join() === '1,0,1' && !!tDeaf.refused && tDeaf.refused.code === 'keeper-probe-failed' && !tDeaf.started && tDeaf.swept === 0, "«Resume in Terminal» on a paired machine where this conversation's chat still runs: refused by name with its two ways, account or none, nothing swept and nothing started, also by a start nobody pressed whatever its words; that very run's end asked for, a restart, or no run there: it starts as ever; a machine that did not answer is not «nothing runs there»", { meets: tMeets.map(brief), goes: tGoes.map(brief), deaf: brief(tDeaf) });
  const keptC = await paired(KEPT12), tKept = await term(KEPT12, { Lm: MC.load(DIAL_REL, anchored(DIAL_SRC, `if (!${RULE_D}) return null;`, 'if (!asksRun(data, { press })) return null;', "a terminal's start excused by its card's run"), 'dial-terminal-excused') });
  ok(keptC.started && keptC.runs === 0 && !!keptC.cfg && keptC.cfg.sid === 'k-other' && fresh(tKept) && tKept.runs === 0, "…a card that names a run is no way round that look for a terminal, which attaches to none; a chat's goes into the run its card names, and nothing is asked. RED (one excuse for both, a copy): the terminal starts beside the chat that runs, its sweep ending it", { chat: brief(keptC), red: brief(tKept) });
  // A HARNESS WHOSE CHATS THE PAIRED ROAD DOES NOT CARRY (ChatGPT): its chat there was begun over ssh, on a machine that is on both lists. No door offers what the press refuses: the card says so
  const DEAF_CHAT = { deviceChatRefusal: () => 'no chat here' }, only = await term({}, { SP: DEAF_CHAT }), onlyEnds = await term({ endHeld: 'sess-8-8' }, { SP: DEAF_CHAT }), onlyRed = await term({}, { SP: DEAF_CHAT, Lm: MC.load(DIAL_REL, anchored(DIAL_SRC, ", noBack: typeof SP.deviceChatRefusal === 'function'", '', 'the way back offered on every road'), 'dial-back-always') });
  ok(!!only.refused && only.refused.code === 'held-running' && only.refused.noBack === true && only.refused.heldSid === 'sess-8-8' && only.refused.message.startsWith('This conversation still runs in a chat on the box, and that chat cannot be opened from here') && only.refused.message === tt(only.refused.i18n.key, only.refused.i18n.params) && !only.started && only.swept === 0 && fresh(onlyEnds) && !('noBack' in tMeets[0].refused), "a terminal's start that meets a chat this road cannot open: refused with that said, its end the one way offered, and that end works", { only: brief(only), ends: brief(onlyEnds) });
  ok(stands(onlyRed) && !('noBack' in onlyRed.refused), 'RED (not said, a copy): the way back into it is offered, and the press is then refused', brief(onlyRed));
  // A PROGRAM WHOSE RUNS NOTHING HERE CAN END (it declares no sweep; two do): the yes that names its run is refused by name, a chat's start and a terminal's, on both roads, and no door offers that end at all
  const HX = require('../src/harnesses/index.js'), NOEND = { backend: 'opencode' }, keeps = (r) => !!r.refused && r.refused.code === 'held-running' && r.refused.noEnd === true && !('noBack' in r.refused) && r.refused.heldSid === 'sess-8-8' && r.refused.heldIn === 'chat' && r.refused.reqId === 7 && r.refused.message.startsWith('This conversation still runs in a chat on the box, and VibeSpace cannot end a run of this program from here') && r.refused.message === tt(r.refused.i18n.key, r.refused.i18n.params) && !r.started && r.swept === 0 && !r.cfg;
  const YES = { endHeld: 'sess-8-8' }, sshTerm = (data, o = {}) => start(c, mine(), { mode: 'terminal', agentd, pick: false, nobody: true, keeper: LIVES, data: { ...RESUME, ...data }, ...o }), no12 = [await paired(YES, NOEND), await paired({ accountId: 'subscription', ...YES }, NOEND), await term(YES, NOEND), await bySsh({ accountId: c.id, ...YES, ...NOEND }), await sshTerm({ ...YES, ...NOEND })], first12 = [await paired({ accountId: 'subscription' }, NOEND), await term({}, NOEND), await bySsh({ accountId: c.id, ...NOEND })], in12 = await paired({}, NOEND);
  const ENDSALL = overRule(DIAL_REL, DIAL_SRC, anchored(LN_SRC, "!require('../resume-store.js').hasWriterSweep(data.backend || 'claude')", 'false', 'every run can be ended from here'), 'dial-ends-all'), allT = await term(YES, { ...NOEND, Lm: ENDSALL }), allC = await paired(YES, { ...NOEND, Lm: ENDSALL });
  ok(no12.every(keeps) && first12.every(keeps) && attached(in12), "a program that declares no way to end a run from here: a yes that names its run starts nothing beside it, whichever start carries it, a chat's or a terminal's, on both roads, with an account or none; it reads that this run cannot be ended from here and what to do, and the first refusal offers the way back alone; a plain resume goes into the run as ever", { no: no12.map(brief), first: first12.map(brief), into: brief(in12) });
  ok(allT.started && !allT.refused && allT.swept === 0 && !!allT.cfg && !allC.started && allC.refused?.message === MUTE12, 'RED (as it was, a copy): the terminal starts beside the living run, and the chat is told that the machine is not responding, though it answered', [brief(allT), brief(allC)]);
  ok(HX.list().filter((d) => typeof d.store?.writerSweep === 'function').map((d) => d.id).sort().join() === 'claude,codex' && HX.list().every((d) => typeof HX.spawnOf(d.id)?.deviceChatRefusal !== 'function' || typeof d.store?.writerSweep === 'function'), 'the two that declare one are Claude and Codex; a program whose chats a paired machine cannot open always has its runs ended from here: some way on is offered at each refusal of a run this road keeps');
  // …and one that ANOTHER agent of that machine keeps can neither be opened nor ended from here: it is said, with where to end it, and no way is offered that would only be refused at its press
  const AWAY = { ...LIVES, apart: true, all: [{ ...LIVES, apart: true }] }, NEITHER = overRule(DIAL_REL, DIAL_SRC, anchored(LN_SRC, 'noEnd && (noBack || x.apart) ?', 'false ?', 'a way offered that is none'), 'dial-neither-way'), stuck = [await paired({}, { ...NOEND, keeper: AWAY }), await paired(YES, { ...NOEND, keeper: AWAY }), await term({}, { ...NOEND, keeper: AWAY }), await bySsh({ accountId: c.id, ...NOEND }, { keeper: AWAY })], stuckRed = await paired({}, { ...NOEND, keeper: AWAY, Lm: NEITHER });
  ok(stuck.every((r) => !!r.refused && r.refused.code === 'held-running' && r.refused.reqId === 7 && !('heldSid' in r.refused) && !('noEnd' in r.refused) && r.refused.message.startsWith('This conversation still runs in a chat on the box, and VibeSpace can neither open that chat nor end a run of this program from here') && r.refused.message === tt(r.refused.i18n.key, r.refused.i18n.params) && ['zh', 'ja'].every((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8').split(`\n  ${JSON.stringify(r.refused.i18n.key)}:`).length === 2) && !r.started && r.swept === 0 && !r.cfg), 'a run of such a program that another agent of that machine keeps: refused by a sentence of its own in three languages, which says where to end it; it names no run to go back into, for no press here could', stuck.map(brief));
  ok(!!stuckRed.refused && stuckRed.refused.heldSid === 'sess-8-8' && /Go back into it as it runs/.test(stuckRed.refused.message), 'RED (the two told apart no more, a copy): the person is sent back into a chat this road cannot open', brief(stuckRed));
  // …ON WHICH MACHINE, in every one of these answers: a page that named none keeps its window by it
  const LNOW = require('../src/spawn/line.js'), where = async (L) => { const h = { id: 'm-1', name: 'the box' }, data = { reqId: 7, mode: 'chat', resume: true, resumeId: CONV, backend: 'opencode' }, all = [L.runVerdict({ sid: 'r', part: true }, { data, h }), L.runVerdict({ sid: 'r', apart: true }, { data, h }), ...[['h-7'], []].map((live) => ({ live, lost: [], unread: ['h-9'], noid: [], pids: {} })).reduce((l, t) => l.concat({ later: L.terminalStands(t, { data, h }) }), []), L.runVerdict({ error: true, reason: 'timeout' }, { data, h }), L.runVerdict(null, { data: { ...data, heldSid: 'r' }, h }), { card: L.endUnheard({ ...data, _endsRun: true }, h, new Error('x')) }]; const out = []; for (const x of all) { const m = x.card || await x.later; out.push(`${m.code} ${m.hostId} ${'heldSid' in m}`); } return out.join(', '); };
  const NOWHERE = MC.load(LN_REL, anchored(anchored(anchored(anchored(LN_SRC, 'reqId: data.reqId, hostId: h && h.id, ...m }', 'reqId: data.reqId, ...m }', 'every verdict'), 'hostId: h && h.id, ...heldElsewhere(', '...heldElsewhere(', 'a held terminal'), 'hostId: h && h.id, ...(!m', '...(!m', 'one nobody could judge'), '{ ...unheard(h, lookBroke(e)), hostId: h && h.id }', 'unheard(h, lookBroke(e))', 'a sweep that broke'), 'no-machine'), named16 = await where(LNOW), unnamed16 = await where(NOWHERE);
  const codes16 = ['held-running', 'held-running', 'held-running', 'keeper-probe-failed', 'keeper-probe-failed', 'held-gone', 'keeper-probe-failed'], each16 = (id) => codes16.map((x) => `${x} ${id} false`).join(', ');
  ok(named16 === each16('m-1') && unnamed16 === each16('undefined'), "a refusal that offers no way back names its machine too: a helper's thread, a run neither way is open to, a held terminal seen over ssh, one nobody could judge, a machine that did not answer, a run that is gone, a sweep that broke. RED (not said, four copies in one): a page that named no machine does not know it", { named16, unnamed16 });
  // THE END A PERSON ASKED FOR COMES LAST, by ssh as on a paired machine: the account is judged first, by a terminal's start as by a chat's; and what a start had sent goes again where its sweep refuses it
  const theirs16 = () => { const home = machine(); claudeIn(c.there(home), { login: B, cfg: B, at: NEW }); return home; }, ends16 = (mode, home, o = {}) => start(c, home, { mode, agentd, keeper: LIVES, data: { ...RESUME, ...YES }, ...o });
  const SOONER = MC.load(SSH_REL, anchored(anchored(SSH_SRC, "            if (ends && await sweepFirst(ra)) return;   // the last thing before the start, as a chat's", '            //', 'the sweep behind the account'), 'hasWriterSweep(backend);\n            const ra = await remoteAgentSetup();', 'hasWriterSweep(backend);\n            if (ends && await sweepFirst()) return;\n            const ra = await remoteAgentSetup();', 'before it'), 'ssh-terminal-ends-first');
  const last16 = [await ends16('terminal', theirs16()), await ends16('chat', theirs16())], does16 = await ends16('terminal', mine()), sooner16 = await ends16('terminal', theirs16(), { Lm: SOONER });
  ok(last16.every((r) => isHeld(r, 'Work', B) && r.swept === 0) && does16.started && !does16.refused && does16.swept === 1, "by ssh, a person's yes to a run's end on an account whose folder there holds another one's sign-in: refused by that name and nothing has ended, a terminal's start as a chat's; on one that can start, that run is ended and the start comes", { last: last16.map(brief), does: brief(does16) });
  ok(sooner16.refused?.code === 'held_login_other' && !sooner16.started && sooner16.swept === 1, 'RED (the end first, a copy): the run is ended for a start that could never begin', brief(sooner16));
  const barred = async (mode, Lm = SL) => { const home = mine(), r = await ends16(mode, home, { Lm, integration: true, sweepOpts: () => ({ sweep: (rid, q) => { q(rid); return 'echo UNPROVEN:41'; } }) }); return [r.refused?.code, r.started, r.calls.some((q) => q.prog === 'tar' && q.args.includes('.tok-sess-1-1')), fs.existsSync(path.join(home, '.vibespace', 'bin', '.tok-sess-1-1'))].join(' '); };
  const bar16 = [await barred('terminal'), await barred('chat')], barRed16 = await barred('terminal', MC.load(SSH_REL, anchored(SSH_SRC, '...sweepRefused })); await dropShipped(ra0); return true; }', '...sweepRefused })); return true; }', 'a refused sweep that takes nothing back'), 'sweep-no-take-back'));
  ok(bar16.every((s) => s === 'resume-writer-unproven false true false') && barRed16 === 'resume-writer-unproven false true true', "a start whose sweep is refused takes back the conversation's own file it had sent, a terminal's as a chat's. RED (it does not, a copy): the file stays on that machine", { bar16, barRed16 });
  const SHUT16 = { ...agentd, lockedWhy: () => 'the vault is locked' }, LOCK16 = between(SSH_SRC, "            if (agentdRemote && (data.keeperKind === 'agentd' ||", '\n', 'the vault asked first') + '\n', SWEPT16 = '!data.keeperSid && /^[\\w-]+$/.test(data.resumeId) && await sweepFirst(ra)) return;\n';
  const shut16 = await ends16('chat', mine(), { agentd: SHUT16 }), shutRed16 = await ends16('chat', mine(), { agentd: SHUT16, Lm: MC.load(SSH_REL, anchored(anchored(SSH_SRC, LOCK16, '', 'the vault asked first'), SWEPT16, SWEPT16 + LOCK16, 'the vault asked behind the sweep'), 'ssh-vault-last') });
  ok(shut16.refused?.code === 'vault_locked' && !shut16.started && shut16.swept === 0 && !shut16.sentLogin, "by ssh, a person's yes to a run's end while this hub's vault is locked: refused by that name, the run lives, nothing was laid there", brief(shut16));
  ok(shutRed16.refused?.code === 'vault_locked' && !shutRed16.started && shutRed16.swept === 1, 'RED (as it was, a copy): the run is ended, and the start is refused', brief(shutRed16));
  const unlaid = async (mode, Lm = SL) => { const home = machine(); fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true }); fs.writeFileSync(path.join(home, '.vibespace', 'subs'), ''); const r = await start(c, home, { mode, agentd, integration: true, Lm }); return [/^Failed to place the account key on the box/.test(r.refused?.message || ''), r.started, r.calls.some((q) => q.prog === 'tar' && q.args.includes('.tok-sess-1-1')), fs.existsSync(path.join(home, '.vibespace', 'bin', '.tok-sess-1-1'))].join(' '); };
  const UNLAID = "heldBy = e; else { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'Failed to place the account key on ' + h.name + ': ' + e.message })); await dropShipped(ra);", unlaid16 = [await unlaid('terminal'), await unlaid('chat')], unlaidRed16 = await unlaid('chat', MC.load(SSH_REL, anchored(SSH_SRC, UNLAID, UNLAID.replace(' await dropShipped(ra);', ''), 'an account that cannot be laid takes nothing back'), 'unlaid-no-take-back'));
  ok(unlaid16.every((s) => s === 'true false true false') && unlaidRed16 === 'true false true true', "a start whose account's files cannot be laid on that machine takes the conversation's own file back too, a terminal's as a chat's. RED (it does not, a copy): the file stays there", { unlaid16, unlaidRed16 });
  ok(fresh(tRed) && tRed.runs === 0, 'RED (that look taken out, a copy): the terminal starts and its sweep ENDS the chat, a turn in flight with it', brief(tRed));
  // WHERE BOTH STAND, a held terminal that went over to this conversation beside its chat: each is said once, each yes ends the one it names, and the start comes
  const both = async (Lm = DL) => { let term = true, end = null, r = null; const said = [], holds = { find: async (_h, _c, o) => { if (term && o.end !== true && o.end !== 'h-7') return { held: 'h-7' }; term = false; return {}; } };
    for (let i = 0; i < 6; i++) { r = await paired({ accountId: 'subscription', ...(end ? { endHeld: end } : {}) }, { holds, Lm }); if (!r.refused) break; end = r.refused.heldSid; said.push(`${end} ${r.refused.heldIn}`); }
    return { said: said.join(', '), starts: anew(r), term }; };
  const FIRST7 = 'const heldFirst = !!endAsked || !goesInto(data);', RUN7 = 'let run = endAsked ? undefined : await chatThere();', b7 = await both(), b7Red = await both(MC.load(DIAL_REL, anchored(anchored(DIAL_SRC, FIRST7, 'const heldFirst = false;', "the chat's run said first"), RUN7, 'let run = await chatThere();', '…and asked about first'), 'dial-chat-first'));
  let asked7 = 0; const into7 = await paired({}, { holds: { find: async () => { asked7++; return { held: 'h-7' }; } } });
  ok(b7.said === 'h-7 terminal, sess-8-8 chat' && b7.starts && !b7.term && attached(into7) && asked7 === 0, "a held terminal and a chat of one conversation both run there, and a resume names an account: the terminal is said first and its yes ends it, then the chat's, and the start comes; with no account the resume goes into its chat, the terminal left alone", { b7, into: brief(into7), asked7 });
  // …AND THE YES ABOUT THE TERMINAL, a start with no account behind it: it ends the terminal and goes into the chat's run, which nobody asked about then. The window says so, with how to end it
  let left8 = true; const b8 = await paired({ endHeld: 'h-7' }, { holds: { find: async (_h, _c, o) => { if (o.end === 'h-7') left8 = false; return left8 ? { held: 'h-7' } : {}; } } });
  const srcText = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), lineAt = (rel, head) => between(srcText(rel), head, '\n', `${rel}: ${head.trim().slice(0, 40)}`), PAGE12 = 'src/lib/session-lifecycle.js';
  const TOLD8 = lineAt('src/ws-create.js', '            backInRun: '), toldOf = (data) => new Function('data', `return ({ ${TOLD8.replace(/\/\/.*$/, '')} }).backInRun;`)(data), told8 = [b8.frame, { _wentInto: true }, { endHeld: 'h-7' }, { _wentInto: true, heldSid: 'r' }, { _wentInto: { sid: 'run-1' }, endHeld: 'h-7' }].map(toldOf);   // (whatever stands for «it went into a run»: the answer is a yes or a no)
  const SAYS8 = lineAt(PAGE12, '          const saysBack = () => {'), says8 = (msg, name = 'the box') => { const out = []; new Function('msg', 'chatView', 't', 'hostId', `${SAYS8}\nsaysBack();`).call({ _hostLabel: () => name }, msg, { _renderers: { appendSystem: (s) => out.push(s) } }, tt, 'p-m'); return out.join(); };
  ok(attached(b8) && !left8 && told8.join() === 'true,false,false,false,true' && says8({ backInRun: true }) === 'Nothing new was started: this conversation still ran in a chat on the box, and this window is back in that run. To end it, terminate this session, then start the conversation again.' && says8({ backInRun: true }, '').includes(' in a chat on another machine,') && says8({ backInRun: false }) === '' && says8({}) === '' && srcText(PAGE12).split('chatView.noteHistoryInFlight(false); saysBack(); if (initialMessage) firstWords(); });').length === 2, "a yes about the held terminal, on a resume with no account: the terminal is ended, the start goes into the chat's run that still stands, and the window says that nothing new was started, where it is, and how to end it, once its history is drawn; no other start says it", { b8: brief(b8), told8, says: says8({ backInRun: true }) });
  // WORDS A RESUME CARRIED WHERE IT STARTS NOTHING (its presses: test-dial-terminal-back): in the live window's box of this page, said where they stand; anywhere else they are said whole, until the ✕
  const KEPT8 = between(srcText(PAGE12), '  _wordsUnsent(serverId, words) {', '\n  },\n', 'the words nobody was sent');
  const kept8 = (put, { sid = 'live-1', over = false, copies = null } = {}) => { const did = [], box = (name, answer) => ({ _chatInput: { _wordsBack: (w) => { did.push(`${name}: ${w}`); return answer; } } });
    const says = (s, o) => { did.push(`${o.type || 'told'} ${s}${o.pinned ? ' (until its ✕)' : ''}`); if (o.action) press = o.action; return { classList: { add: (c) => did.push(c) } }; }; let press = null;
    const page = Object.assign(new Function('showToast', 't', 'copyText', `return { ${KEPT8}\n} };`)(says, tt, (w) => ({ then: (f) => { did.push(`copied ${w}`); f(copies); } })), { sessions: new Map([['w0', { sessionId: 'another', ...box('the wrong box', 'restored') }], ['w1', { sessionId: 'live-1', _readOnly: over, ...(put ? box('box', put) : {}) }]]) });
    page._wordsUnsent(sid, 'go on'); if (copies !== null && press) { did.push(press.label); press.run(); }
    return did.join(' | '); };
  const WHOLE = 'error Your message was not sent:\ngo on (until its ✕) | global-toast-words', INBOX = 'box: go on | error Your message was not sent; it is ', words8 = [kept8('restored'), kept8('prefixed'), kept8('stashed'), kept8('none'), kept8(''), kept8('restored', { over: true }), kept8('restored', { sid: null }), kept8('restored', { sid: 'elsewhere' }), kept8('', { copies: true }), kept8('', { copies: false })];
  ok(JSON.stringify(words8) === JSON.stringify([`${INBOX}back in the box.`, `${INBOX}back in the box.`, `${INBOX}in your draft, not in the queued message you are editing.`, `box: go on | ${WHOLE}`, WHOLE, WHOLE, WHOLE, WHOLE, `${WHOLE} | Copy | copied go on | told Copied`, `${WHOLE} | Copy | copied go on | ${WHOLE}`]) && srcText(PAGE12).split("          showToast(t('Already running — opened the live session instead'));\n          if (initialMessage) this._wordsUnsent(msg.existingId, initialMessage);").length === 2, "a resume that carried words and meets its conversation in a live window keeps them: in that window's box where this page shows one that can be written in, and the person reads where they stand there; beside a terminal, an ended view, a window of another page, or a box that took none, they are said whole and stay, with a Copy, which says them again where it failed", words8);
  ok(!b7Red.starts && b7Red.term && b7Red.said.startsWith('sess-8-8 chat, h-7 terminal, sess-8-8 chat, h-7 terminal'), "RED (the chat's run asked about first, a copy): each yes is met by the other one's refusal, for ever, and nothing is ended", b7Red);
  // …AND THE CHAT'S RUN IS ON THE VERY ACCOUNT THE START NAMES (row B-8604): what is known of a run is asked of a run, so it is looked for before the terminal is asked about, and that one answer serves both questions
  const beside8 = async (is, Lm = DL) => { let asked = 0; const r = await paired({ accountId: 'subscription' }, { Lm, runPays: paysOf12(is), holds: { find: async () => { asked++; return { held: 'h-7' }; } } }); return `${attached(r) ? 'in' : r.refused ? `${r.refused.heldSid} ${r.refused.heldIn}` : 'started'} · runs ${r.runs} · terminal ${asked}`; };
  const unhanded = MC.load(DIAL_REL, anchored(DIAL_SRC, RUN7, 'let run = undefined;', 'the terminal asked about before the run is known'), 'dial-run-unhanded'), at8 = [await beside8(THAT_LOGIN), await beside8(THAT_SEAT), await beside8(null), await beside8(THAT_LOGIN, unhanded)];
  ok(at8[0] === 'in · runs 1 · terminal 0' && at8[1] === 'h-7 terminal · runs 1 · terminal 1' && at8[2] === at8[1], "a held terminal beside a chat's run on the very account the start names: it goes into that run, as with no account, and the terminal is left alone; on another account, or not known, the terminal is said first, as before; each machine is looked over once", at8);
  ok(at8[3] === 'h-7 terminal · runs 0 · terminal 1', 'RED (the terminal asked about before anything is known of a run, a copy): the start is refused for a terminal nobody asked about', at8[3]);
  // …AND THE TERMINAL'S END IS STILL OUT: it is waited for (`bound`, as the real look asks for it), and a chat of this conversation stands there by then. What the first look had said is as old as that wait
  const AGAIN = 'if (run === undefined || (!run && endWaited(data))) run = await chatThere();', once = MC.load(DIAL_REL, anchored(DIAL_SRC, AGAIN, 'if (run === undefined) run = await chatThere();', 'looked for once, before the wait'), 'dial-run-old-answer');
  const meanwhile = async (is, { waits = true, Lm = DL, data = { accountId: 'subscription' } } = {}) => { let come = false; const r = await paired(data, { Lm, runPays: paysOf12(is), keeper: () => (come ? LIVES : null), holds: { find: async (_h, _c, o) => { if (waits) { o.bound(30000); come = true; } return {}; } } }); return `${attached(r) ? 'in' : r.refused ? `${r.refused.heldSid} ${r.refused.heldIn}` : 'started'} · runs ${r.runs} · swept ${r.swept > 0}`; };
  const late8 = [await meanwhile(THAT_SEAT), await meanwhile(THAT_LOGIN), await meanwhile(THAT_SEAT, { waits: false }), await meanwhile(THAT_SEAT, { Lm: once })], NONE8 = { data: {} }, bare12 = [await meanwhile(null, NONE8), await meanwhile(null, { ...NONE8, waits: false }), await meanwhile(null, { ...NONE8, Lm: once })];
  ok(late8.slice(0, 3).join(' | ') === 'sess-8-8 chat · runs 2 · swept false | in · runs 2 · swept false | started · runs 1 · swept true', "a start that names an account waits for a terminal's end, and a chat of the conversation stands there by then: the machine is looked over again before the sweep, and that chat is refused by name, or gone into where it is on the very account; with no wait one look is enough", late8);
  ok(late8[3] === 'started · runs 1 · swept true', 'RED (the answer from before the wait, a copy): the sweep ends a program that nobody was asked about', late8[3]);
  ok(bare12.join(' | ') === 'in · runs 2 · swept false | started · runs 1 · swept true | started · runs 1 · swept true', 'a start with no account, which looks for the run first: the same wait, and it goes into the chat that stands there by then; with no wait one look is enough. RED (the same copy): the sweep ends that chat too', bare12);
}

report();
