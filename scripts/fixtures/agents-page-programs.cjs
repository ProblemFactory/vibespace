'use strict';
// THE STAND-INS of the four agent programs, npm and curl, in one file (row B-6631; laid by scripts/lib/agents-page-world.mjs): node <this file> <stand folder> <program> <the file that was started> <args…>.
// Nothing here leaves the computer: a sign-in is a file with made-up letters in the folder it was started for, an install lays another such file. <stand folder>/knobs.json steers it, ran.txt has every start.
const fs = require('fs'), path = require('path'), { spawnSync, execFileSync } = require('child_process');
const [D, NAME, SELF, ...A] = process.argv.slice(2), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const knobs = () => { try { return JSON.parse(fs.readFileSync(path.join(D, 'knobs.json'), 'utf8')); } catch { return {}; } }, K = knobs(), out = (s) => process.stdout.write(s);
const env = process.env, HOME = env.HOME || '/nowhere', real = (() => { try { return fs.realpathSync(SELF); } catch { return SELF; } })();
fs.appendFileSync(path.join(D, 'ran.txt'), J({ at: Date.now(), name: NAME, args: A, home: HOME, dir: env.CLAUDE_CONFIG_DIR || env.CODEX_HOME || '', key: !!env.ANTHROPIC_API_KEY, base: env.ANTHROPIC_BASE_URL || '' }) + '\n');
const versionFile = real + '.v', FIRST = { claude: '2.1.355', codex: '0.152.0', agy: '1.5.19', opencode: '2.7.0' }, version = () => { try { return fs.readFileSync(versionFile, 'utf8').trim(); } catch { } const m = /versions\/([\d.]+)$/.exec(real); return m ? m[1] : FIRST[NAME]; };
const says = { claude: (v) => `${v} (Claude Code)`, codex: (v) => `codex-cli ${v}`, agy: (v) => v, opencode: (v) => v };
const shim = (file, name) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `#!/bin/sh\nexec '${process.execPath}' '${__filename}' '${D}' ${name} "$0" "$@"\n`, { mode: 0o755 }); };
/** the person who signs in next: the first of knobs.next, else a name made of the folder's */
const who = (dir) => { const k = knobs(), n = (k.next || []).shift(); if (n) fs.writeFileSync(path.join(D, 'knobs.json'), J(k)); return n || { email: 'new.person@example.com' }; };
const jwt = (o) => ['e30', Buffer.from(J(o)).toString('base64url'), 'x'].join('.');
const claudeIn = (dir, p) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, '.credentials.json'), J({ claudeAiOauth: { accessToken: ['sk-ant', 'oat01', 'made-up', Date.now()].join('-'), refreshToken: ['sk-ant', 'ort01', 'made-up', Date.now()].join('-'), expiresAt: Date.now() + 8 * 36e5, refreshTokenExpiresAt: Date.now() + (p.days || 28) * 864e5, subscriptionType: p.plan || 'max', rateLimitTier: p.tier || 'default_claude_max_5x', scopes: ['user:inference', 'user:profile'] } }), { mode: 0o600 });
  const at = env.CLAUDE_CONFIG_DIR ? path.join(dir, '.claude.json') : path.join(HOME, '.claude.json'); let was = {}; try { was = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { } fs.writeFileSync(at, J({ ...was, hasCompletedOnboarding: true, oauthAccount: { emailAddress: p.email, accountUuid: p.uuid || 'made-up-' + p.email, organizationUuid: p.org || 'org-' + p.email, organizationName: p.orgName || `${p.email}'s Organization` } }), { mode: 0o600 }); };
const codexIn = (dir, p) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'auth.json'), J({ auth_mode: 'chatgpt', tokens: { id_token: jwt({ email: p.email, 'https://api.openai.com/auth': { chatgpt_plan_type: p.plan || 'plus', chatgpt_account_id: 'acc-' + p.email } }), access_token: jwt({ exp: Math.floor(Date.now() / 1000) + 9 * 86400 }), refresh_token: 'made-up-' + Date.now(), account_id: 'acc-' + p.email }, last_refresh: new Date().toISOString() }), { mode: 0o600 }); };
const line = () => new Promise((r) => { let b = ''; process.stdin.on('data', (d) => { b += d; if (/[\r\n]/.test(b)) r(b.trim()); }); process.stdin.resume(); });
const lay = (prefix, pkg, word, v) => { const dir = path.join(prefix, 'lib/node_modules', pkg), f = path.join(dir, 'bin', word); shim(f, word); fs.writeFileSync(f + '.v', v); fs.writeFileSync(path.join(dir, 'package.json'), J({ name: pkg, version: v, bin: { [word]: 'bin/' + word } })); fs.mkdirSync(path.join(prefix, 'bin'), { recursive: true }); const l = path.join(prefix, 'bin', word); try { fs.unlinkSync(l); } catch { } fs.symlinkSync(path.relative(path.dirname(l), f), l); };
const PKG = { '@openai/codex': ['codex', '0.153.0'], '@opencode/cli': ['opencode', '2.7.0'], '@anthropic-ai/claude-code': ['claude', '2.1.358'] };
const native = (home, v) => { const f = path.join(home, '.local/share/claude/versions', v), l = path.join(home, '.local/bin/claude'); shim(f, 'claude'); fs.mkdirSync(path.dirname(l), { recursive: true }); try { fs.unlinkSync(l); } catch { } fs.symlinkSync(f, l); };
if (module.parent) { module.exports = { shim, lay, native, claudeIn, codexIn }; } else (async () => {
  if (NAME === 'curl') { const u = A.find((x) => /^https?:/.test(x)) || ''; const w = /claude\.ai\/install/.test(u) ? 'claude' : /antigravity/.test(u) ? 'agy' : null; if (!w) { process.stderr.write(`curl: (6) Could not resolve host: ${u}\n`); process.exit(6); } out(`'${process.execPath}' '${__filename}' '${D}' install-${w} x\n`); return; }
  if (NAME === 'install-claude' || NAME === 'install-agy') { const w = NAME.slice(8); out(`Installing ${w}…\n`); if (K.installFails) { process.stderr.write('Error: ENOSPC: no space left on device\n'); process.exit(1); } await sleep(K.installMs || 1500); if (w === 'claude') native(HOME, '2.1.358'); else shim(path.join(HOME, '.local/bin/agy'), 'agy'); out(`✔ ${w} successfully installed!\n`); return; }
  if (NAME === 'npm') {
    const at = A.indexOf('--prefix'), prefix = at >= 0 ? A[at + 1] : path.resolve(path.dirname(SELF), '..');
    if (A[0] === '--version' || A[0] === '-v') return out('11.0.0\n'); if (A[0] === 'prefix') return out(prefix + '\n'); if (A[0] === 'root') return out(path.join(prefix, 'lib/node_modules') + '\n');
    if (A[0] === 'config' || A[0] === 'get') return out(prefix + '\n');
    const spec = A.find((x, i) => i && /^@?[\w-]+\//.test(x) && A[i - 1] !== '--prefix') || '', pkg = spec.replace(/@[^@/]*$/, ''), p = PKG[pkg];
    if (A[0] === 'view') return out((p ? (knobs().latest || {})[p[0]] || p[1] : '1.0.0') + '\n');
    if (A[0] === 'install' || A[0] === 'i') { if (!p) { process.stderr.write(`npm error 404 ${pkg}\n`); process.exit(1); } if (K.installFails) { out('npm warn tar TAR_ENTRY_ERROR ENOSPC: no space left on device, write\n'); process.stderr.write('npm error code ENOSPC\nnpm error nospc no space left on device\n'); process.exit(228); } const n = K.installMs || 1500; for (let i = 1; i <= 5; i++) { out(`fetching ${i * 40} of 214\n`); await sleep(n / 5); } const want = /@(\d[\w.]*)$/.exec(spec); lay(prefix, pkg, p[0], want ? want[1] : p[1]); out('added 1 package in 2s\n'); return; }
    if (A[0] === 'uninstall' || A[0] === 'rm') { if (p) { fs.rmSync(path.join(prefix, 'lib/node_modules', pkg), { recursive: true, force: true }); fs.rmSync(path.join(prefix, 'bin', p[0]), { force: true }); } out('removed 1 package\n'); return; }
    return;
  }
  if (A[0] === '--version' || A[0] === '-V' || A[0] === '-v') return out(says[NAME](version()) + '\n');
  if (A[0] === '--help') return out(`Usage: ${NAME} [options] [command]\n`);
  if (NAME === 'claude') {
    const dir = env.CLAUDE_CONFIG_DIR || path.join(HOME, '.claude');
    if (A[0] === 'update' || A[0] === 'upgrade') { out(`Current version: ${version()}\nChecking for updates\n`); await sleep(K.updateMs || 1200); if (/versions\//.test(real)) native(HOME, '2.1.358'); else fs.writeFileSync(versionFile, '2.1.358'); out('Successfully updated from ' + version() + ' to version 2.1.358\n'); return; }
    if (A[0] === 'auth' && A[1] === 'login') {
      const con = A.includes('--console'); out('Opening browser to sign in…\r\n'); out(`If the browser didn't open, visit: https://claude.example/${con ? 'console' : 'cai'}/oauth/authorize?code=true&client_id=made-up&state=${process.pid}\r\n`); out('Paste code here if prompted > ');
      const got = await Promise.race([line(), ...(K.browserHere === false ? [] : [sleep(K.signInMs || 1500).then(() => 'local')])]); if (/bad/.test(got)) { out('\r\nOAuth error: Invalid code. Please make sure the full code was copied\r\n'); process.exit(1); }
      if (con) { const p = who(dir); fs.mkdirSync(dir, { recursive: true }); const at = env.CLAUDE_CONFIG_DIR ? path.join(dir, '.claude.json') : path.join(HOME, '.claude.json'); let was = {}; try { was = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { } fs.writeFileSync(at, J({ ...was, hasCompletedOnboarding: true, primaryApiKey: ['sk-ant', 'api03', 'made', 'up', 'console', '88aa'].join('-'), oauthAccount: { emailAddress: p.email, organizationName: 'Example Lab' } }), { mode: 0o600 }); } else claudeIn(dir, who(dir));
      out('\r\nLogin successful.\r\n'); process.exit(0);
    }
    if (A[0] === 'setup-token') { const fake = path.join(K.repo, 'scripts/fixtures/oat-mint/fake-claude'); process.env.FAKE_OAT_MODE = K.mintMode || 'code'; process.env.FAKE_OAT_TOKEN = ['sk-ant', 'oat01', 'MADE'].join('-') + 'x'.repeat(92); process.env.FAKE_OAT_IDENTITY = J({ emailAddress: (K.mintFor || {}).email || 'lab@example.com', organizationUuid: 'org-' + ((K.mintFor || {}).email || 'lab@example.com'), organizationName: 'x', accountUuid: 'made-up-' + ((K.mintFor || {}).email || 'lab@example.com') }); process.argv.splice(2, process.argv.length - 2, 'setup-token'); require(fake); return; }
    if (A[0] === '-p' || A.includes('/usage')) { const p = (K.panel || {})[path.basename(dir)] || (K.panel || {}).any || null; if (!p) { process.stderr.write('not available\n'); process.exit(1); } return out(p); }
    if (A[0] === 'mcp') return out('No MCP servers configured. Use `claude mcp add` to add a server.\n');
    const chat = path.join(D, 'chat'); if (A.includes('stream-json') && fs.existsSync(chat)) { process.argv.splice(1, process.argv.length - 1, chat, ...A); require(chat); return; }
    if (A.length === 0 || !A.includes('stream-json')) { out('Claude Code (a stand-in)\r\n> '); if (!fs.existsSync(path.join(dir, '.credentials.json')) || (K.loginHere || {})[HOME]) { await sleep(K.slowMs || 1200); claudeIn(dir, who(dir)); out('\r\nLogin successful. Press Enter to continue\r\n'); } process.stdin.resume(); setInterval(() => { }, 1e6); return; }
  }
  if (NAME === 'codex') {
    const dir = env.CODEX_HOME || path.join(HOME, '.codex');
    if (A[0] === 'login' && A[1] !== 'status') { out('Follow these steps to sign in with ChatGPT:\n1. Open https://auth.example/device\n2. Enter this one-time code: MADE-UP77\n'); await sleep(K.signInMs || 1500); codexIn(dir, who(dir)); out('Successfully logged in\n'); return; }
    if (A[0] === 'login') return out('Logged in using ChatGPT\n'); if (A[0] === 'mcp') return out(A.includes('--json') ? '[{"name":"docs","enabled":true,"disabled_reason":null,"transport":{"type":"stdio","command":"docs-mcp","args":[],"env":null,"env_vars":[],"cwd":null},"startup_timeout_sec":null,"tool_timeout_sec":null,"auth_status":"unsupported"}]\n' : 'Name  Command\ndocs  docs-mcp\n');
    if (A[0] === 'features') return out('web_search_request  stable  true\nmulti_agent  stable  true\n'); if (A[0] === 'update') { fs.writeFileSync(versionFile, '0.153.0'); return out('Updated to 0.153.0\n'); }
    if (A.includes('app-server')) {   // the suites' own stand-in speaks for a conversation; what is left of the limits, and a stored reset, are told here
      const kid = require('child_process').spawn(process.execPath, [path.join(K.repo, 'scripts/fixtures/codex-stand-in-app-server.cjs'), ...A], { stdio: ['pipe', 'pipe', 'inherit'] }), file = path.join(D, 'codex-limits.json'), key = path.basename(dir), all = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } }, its = () => ({ five: 31, week: 44, credits: 0, ...(all()[key] || {}) });
      kid.stdout.pipe(process.stdout); kid.on('exit', () => process.exit(0)); process.stdin.on('end', () => kid.stdin.end()); const reply = (m, result) => out(J({ id: m.id, result }) + '\n'), at = (h) => Math.floor(Date.now() / 1000 + h * 3600);
      let b = ''; process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let m = null; try { m = JSON.parse(l); } catch { }
        if (m && m.method === 'account/rateLimits/read') { const x = its(); reply(m, { rateLimits: { limitId: 'codex', planType: 'plus', primary: { usedPercent: x.five, windowDurationMins: 300, resetsAt: x.fiveAt || at(2) }, secondary: { usedPercent: x.week, windowDurationMins: 10080, resetsAt: x.weekAt || at(100) } }, rateLimitResetCredits: { availableCount: x.credits, credits: null } }); }
        else if (m && m.method === 'account/rateLimitResetCredit/consume') { fs.writeFileSync(file, J({ ...all(), [key]: { five: 0, week: 0, credits: 0, weekAt: at(168) } })); reply(m, { outcome: 'reset' }); }
        else kid.stdin.write(l + '\n'); } }); return; }
    process.stdin.resume(); setInterval(() => { }, 1e6); return;
  }
  if (NAME === 'agy') {
    if (A[0] === 'update') { fs.writeFileSync(versionFile, '1.5.25'); return out('Updated to 1.5.25\n'); }
    if (A.includes('/usage')) { const p = K.agyPanel; if (!p) { process.stderr.write('not signed in\n'); process.exit(1); } return out(p); }
    if (!A.length) { out('Antigravity CLI (a stand-in)\r\nOpen https://accounts.example/o/oauth2 and paste the code\r\n'); await sleep(K.signInMs || 1500); const f = path.join(HOME, '.gemini/antigravity-cli/antigravity-oauth-token'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'made-up ' + Date.now(), { mode: 0o600 }); out('Signed in\r\n'); process.stdin.resume(); setInterval(() => { }, 1e6); return; }
    process.exit(1);
  }
  if (NAME === 'opencode') { if (A[0] === 'auth') { out('┌  Add credential\r\n│\r\n◆  Select provider\r\n'); process.stdin.resume(); setInterval(() => { }, 1e6); return; } if (A[0] === 'upgrade') { fs.writeFileSync(versionFile, '2.7.1'); return out('Upgraded to 2.7.1\n'); } process.exit(1); }
})();
