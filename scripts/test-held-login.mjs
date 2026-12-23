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

/** one start on the real ladder → { refused, started, line, calls, looks, sentLogin, swept }; `headless` = no page behind it, `first` = a folder ahead
 *  of the machine's PATH, `integration` = VibeSpace's tools go along, `between` = what happens there once the look has answered */
const start = async (acct, home, { Lm = SL, mode = 'terminal', pick = true, data = {}, look = 'answers', keeper = null, agentd = null, spawnAccount = null, mac = false, first = mac ? MAC : null, headless = false, integration = false, hostId = 'ssh-m', between: meanwhile = null } = {}) => {
  const calls = [], said = [], swept = [], descr = CREDS[acct.backend];
  const isLook = (s) => s.includes(descr.heldLook.script);
  const execFileAsync = (prog, args, { input, encoding = 'buffer' } = {}) => new Promise((res, rej) => {
    const script = prog === 'ssh' ? String(args[args.length - 1]) : null, call = { prog, args, script, look: script !== null && isLook(script), input: input != null, out: '' };
    calls.push(call);
    if (call.look && look === 'no answer') { rej(new Error('ssh: connect to host: Connection timed out')); return; }
    const p = cp.execFile(script === null ? prog : path.join(BIN, 'sh'), script === null ? args : ['-c', script], { encoding, timeout: 20000, maxBuffer: 1 << 26, env: script === null ? process.env : { HOME: home, PATH: first ? `${first}:${BIN}` : BIN } },
      (e, out) => { call.out = String(out || ''); if (call.look && meanwhile) meanwhile(); if (e) rej(e); else res(!call.look || look === 'answers' ? out : look === 'noise' ? Buffer.from('Welcome to this machine\n') : Buffer.from(`Welcome to this machine${out}`)); });
    p.stdin.on('error', () => { }); p.stdin.end(input != null ? input : undefined);
  });
  const hosts = new Proxy({ get: () => ({ id: hostId, name: 'the box' }), connectedDevice: () => null, findKeeperFor: async () => keeper },
    { get: (t, k) => (k in t ? t[k] : k === 'sshArgs' ? () => ['u@box'] : k === 'sshEnv' ? () => ({}) : typeof k === 'string' ? async () => null : undefined) });
  if (!pick) am.setDefault(acct.id, acct.backend);
  const account = spawnAccount || am.resolveForSpawn(pick ? acct.id : null, acct.backend, { remote: true });
  if (!pick) am.setDefault(null, acct.backend);
  const session = { agentToken: ['made', 'up'].join('-') }, h = { id: hostId, name: 'the box' }, prog = acct.backend === 'codex' ? 'codex' : 'claude';
  const ctx = { hosts, path, fs, os: require('node:os'), AGENT_BIN_DIR: path.join(REPO, 'data', 'bin'), EDITOR_CMD: '/n/editor', PORT: 3456, ownerWriteRefusal: () => 'a test root writes no other machine\'s settings', cliConfigPlanB64: () => '',
    serverSetting: (k) => (k === 'accounts.shipSubscriptionToRemote' ? true : undefined), ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: agentd };
  const ans = await Lm[mode]({ ctx, execFileAsync, ws: { send: (m) => said.push(JSON.parse(m)), ...(headless ? { _headless: true } : {}) }, data: { reqId: 7, hostId, ...(pick ? { accountId: acct.id } : {}), ...data }, id: 'sess-1-1', backend: acct.backend, SP: {}, sessionMode: mode, session,
    cwd: '/home/u/p', spawnAccount: account, integrationOn: integration, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: () => ({ sweep: (rid, q) => { swept.push(rid); return `: ${q(rid)}`; } }), h, shq, rcmd: prog, rargs: [], spawnCmd: prog, spawnArgs: [], spawnEnvPairs: [], spawnCwd: '/home/u/p' });
  const looks = calls.filter((c) => c.look);
  return { refused: said.find((m) => m.type === 'error') || null, started: !!ans, args: (ans && ans.spawnArgs) || [], line: ans ? String((ans.spawnArgs || []).slice(-1)[0] || '') : '', calls, looks, swept: swept.length,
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
const refusesAtOnce = MC.load(SSH_REL, anchored(SSH_SRC, EARLY, "if (e && e.code === 'held_login_other') { await refuseHeld(e, ra); return; } else {", 'the chat that refuses at once'), 'at-once');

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
  writes(wrong, 'wrong', ['.credentials.json', '.claude.json']); writes(wrongAlone, 'wrong', ['.credentials.json']); fs.writeFileSync(path.join(killed, 'claude'), '#!/bin/sh\nkill -9 $PPID\n', { mode: 0o755 });   // Ctrl+C in the terminal ends the helper too: nothing of it runs after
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
  ok([a1, a2].every((r) => r.started && !r.refused && !r.sentLogin && r.swept === 0) && /vibespace-remote-keeper" run '?sess-9-9'? /.test(said1) && !said1.includes('--caps mayrun -- ') && cfg2.sid === 'sess-8-8' && !('spawn' in cfg2),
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
  // what a refused start had sent: the conversation's own file goes again
  const noTakeBack = MC.load(SSH_REL, anchored(SSH_SRC, 'other: e.other, ws }))); await dropShipped(ra0); };', 'other: e.other, ws }))); };', 'the refusal that takes nothing back'), 'no-take-back');
  const its = async (o) => { const r = await asks(c, other, { integration: true, ...o }); return { held: isHeld(r, 'Work', B), sent: r.calls.some((q) => q.prog === 'tar' && q.args.includes('.tok-sess-1-1')), takenBack: r.calls.filter((q) => q.script && RC.isBuilt(q.script) && q.script.includes('rm -f "$HOME/.vibespace/bin/$t"') && q.script.includes('.tok-sess-1-1')).length, left: fs.existsSync(path.join(r.home, '.vibespace', 'bin', '.tok-sess-1-1')), tools: fs.existsSync(path.join(r.home, '.vibespace', 'bin', 'vibespace-docs')) }; };
  const t1 = await its({}), t2 = await its({ mode: 'chat', pick: false }), t3 = await its({ Lm: noTakeBack });
  ok([t1, t2].every((q) => q.held && q.sent && q.takenBack === 1 && !q.left && q.tools) && t3.held && t3.sent && t3.left === true, "with VibeSpace's tools going along, a refused start takes back the conversation's own file it had sent, by one built command; RED (a copy that takes nothing back): the file stays on that machine", { t1, t2, t3 });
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
report();
