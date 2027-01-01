// A REAL SCRATCH HUB WITH A HEAVY USER'S ACCOUNTS (row B-6631): the contents of the accepted sample (scripts/fixtures/agents-page-plant.js), laid into the hub's own stores by the hub's own routes; three computers of one kind (the hub's own and
// two that are played by this tree's device agent), each with a home, a login shell and stand-in programs of its own (scripts/fixtures/agents-page-programs.cjs, agents-page-chat.cjs). No agent program is started, no vendor is asked: a preload in
// the hub, the machines' agents and every stand-in refuses each address that is not this computer's and writes it down (agents-page-fence.cjs; `beyond()`). THE HUB RUNS ON A NODE OF THE STAND'S OWN: it looks for copies of a program beside the node that
// runs it, and beside the real one lies whatever this person has installed: that copy stood in the page's list, with its path, and one press would have taken it off. Used by scripts/test-agents-page-chrome.mjs.
//   stand(name, { claude, flags, env (its PATH: what lies behind the hub's own node), log }) → X: { W (scripts/pairing-ui-harness.mjs), D, P (the sample), ids (the sample's id → the hub's), api, until, data, knobs, ran, beyond, mini, gpu, converse, hands, end }
//   X.hands({ width, height, theme, side, phone }) → a page and what a person does on it: rows, cards, menus, presses at their place, what stands written
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, scratchHome, endDaemonsAndWait } from '../scratch.mjs';
import { bootWorld, sleep, MOUSE } from '../pairing-ui-harness.mjs';
import { standInsOnly } from './standin-reach.mjs';   // a stand-in is declared and proven (主开发 r19540)

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), FIX = path.join(REPO, 'scripts/fixtures'), J = JSON.stringify, require = createRequire(import.meta.url), WebSocket = require('ws');
/** the contents of the sample, read off its page script in a box of its own */
export function sample() { const box = { window: {}, localStorage: { setItem() { }, getItem() { return null; } }, location: { origin: '' }, Response: class { }, setTimeout, Date, URLSearchParams, console }; box.window.WebSocket = class { }; box.window.fetch = () => { }; vm.runInNewContext(fs.readFileSync(path.join(FIX, 'agents-page-plant.js'), 'utf8'), Object.assign(box, { window: Object.assign(box.window, {}) })); return box.window.__plant; }
export async function stand(name, { claude = '2.1.335', flags = [], env = {}, log = console.log } = {}) {
  const D = scratchDir(name + '-stand'), HOME = scratchHome(name + '-home', fs), NODE = path.join(D, 'node/bin/node'), AG = path.join(D, 'programs.cjs'), NAMES = ['claude', 'codex', 'agy', 'opencode'];
  fs.mkdirSync(path.dirname(NODE), { recursive: true }); fs.copyFileSync(process.execPath, NODE, fs.constants.COPYFILE_FICLONE); fs.chmodSync(NODE, 0o755); fs.copyFileSync(path.join(FIX, 'agents-page-programs.cjs'), AG);
  const knobs = (o) => { let k = {}; try { k = JSON.parse(fs.readFileSync(path.join(D, 'knobs.json'), 'utf8')); } catch { } fs.writeFileSync(path.join(D, 'knobs.json'), J({ ...k, ...o })); }; knobs({ repo: REPO, signInMs: 1500 }); fs.writeFileSync(path.join(D, 'ran.txt'), '');
  const shim = (file, w) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `#!/bin/sh\nexec '${NODE}' '${AG}' '${D}' ${w} "$0" "$@"\n`, { mode: 0o755 }); };
  const TOOLS = path.join(D, 'tools'); fs.mkdirSync(TOOLS); shim(path.join(TOOLS, 'curl'), 'curl'); shim(path.join(TOOLS, 'wget'), 'curl');
  /** the programs of one computer: { claude, codex, agy, opencode: a version or nothing } */
  const stage = (home, has, npm = path.join(home, '.npm-global')) => {
    const lb = path.join(home, '.local/bin'); fs.mkdirSync(lb, { recursive: true }); shim(path.join(npm, 'bin/npm'), 'npm'); fs.mkdirSync(path.join(npm, 'lib/node_modules'), { recursive: true });
    const lay = (pkg, w, v) => { const dir = path.join(npm, 'lib/node_modules', pkg), f = path.join(dir, 'bin', w); shim(f, w); fs.writeFileSync(f + '.v', v); fs.writeFileSync(path.join(dir, 'package.json'), J({ name: pkg, version: v, bin: { [w]: 'bin/' + w } })); fs.symlinkSync(path.join('..', 'lib/node_modules', pkg, 'bin', w), path.join(npm, 'bin', w)); };
    for (const v of [].concat(has.claude || [])) shim(path.join(home, '.local/share/claude/versions', v), 'claude'); if (has.claude) fs.symlinkSync(path.join(home, '.local/share/claude/versions', [].concat(has.claude)[0]), path.join(lb, 'claude'));
    if (has.codex) lay('@openai/codex', 'codex', has.codex); if (has.agy) { shim(path.join(lb, 'agy'), 'agy'); fs.writeFileSync(path.join(lb, 'agy.v'), has.agy); } if (has.opencode) lay('@opencode/cli', 'opencode', has.opencode); if (has.npmClaude) { lay('@anthropic-ai/claude-code', 'claude', has.npmClaude); }
    const shell = path.join(home, '.login-shell'); fs.writeFileSync(shell, `#!/bin/sh\nPATH='${[lb, path.join(npm, 'bin'), TOOLS].join(':')}:/usr/bin:/bin'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exec /bin/sh -i\n`, { mode: 0o755 });
    return { home, lb, npm, shell, path: `${lb}:${path.join(npm, 'bin')}:${TOOLS}:/usr/bin:/bin`, cmds: { CLAUDE_CMD: path.join(lb, 'claude'), CODEX_CMD: path.join(npm, 'bin/codex'), ANTIGRAVITY_CMD: path.join(lb, 'agy'), OPENCODE_CMD: path.join(npm, 'bin/opencode') } };
  };
  const hub = stage(HOME, { claude: [claude], codex: '0.152.0', agy: '1.5.19', npmClaude: '2.1.358' });
  const mini = stage(path.join(D, 'mini/home'), { claude: ['2.1.358'], codex: '0.152.0' }), gpu = stage(path.join(D, 'gpu/home'), { claude: ['2.1.341'] });
  const FENCE = path.join(D, 'fence.cjs'), LOG = path.join(D, 'beyond.txt'), HUBPATH = `${path.dirname(NODE)}:${env.PATH || '/usr/bin:/bin'}`, fence = { NODE_OPTIONS: `--require ${FENCE}`, VS_FENCE_LOG: LOG }; for (const k of ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', ...NAMES.map((n) => n.toUpperCase() + '_CMD')]) delete process.env[k];
  fs.copyFileSync(path.join(FIX, 'agents-page-fence.cjs'), FENCE);
  standInsOnly({ names: NAMES, searchPath: [HUBPATH + ':/usr/local/bin:/snap/bin:/usr/local/sbin:/usr/sbin:/sbin', hub.path, mini.path, gpu.path], roots: [D, HOME] });
  // the end, armed before the first start: every agent of these machines by its own birth record, whatever became of the walk
  let W = null; const kids = [];
  process.on('exit', () => { for (const c of kids) { try { c.kill('SIGCONT'); } catch { } } try { if (W) endDaemonsAndWait(W.devDir); } catch { } });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
  const P = sample(), now = Date.now(), H = 36e5, D1 = 864e5, ids = {}; W = await bootWorld(name, { node: NODE, flags: [MOUSE, ...flags], env: { ...fence, SHELL: hub.shell, PATH: HUBPATH, VS_NO_REAL_CLI: '1', NO_AUTO_UPDATE: '1', LANG: 'C.UTF-8', VIBESPACE_FORCE_AGENT_HOOKS: '1', VS_MADE_UP_NAME: '工作站', ...hub.cmds, ...env, PATH: HUBPATH }, before: (wt) => {
    require('esbuild').buildSync({ entryPoints: [path.join(REPO, 'src/agentd/attach-cli.js')], bundle: true, platform: 'node', outfile: path.join(wt, 'data/bin/vibespace-agentd-attach.js'), logLevel: 'error' });
    const c = path.join(wt, 'data/usage-cache'); fs.mkdirSync(c, { recursive: true }); const { name: _n, ...u } = P.usage.hosts['h-mini']; fs.writeFileSync(path.join(c, 'host-host-dial-mini.json'), J(u)); } });
  fs.copyFileSync(path.join(FIX, 'agents-page-chat.cjs'), path.join(D, 'chat'));   // the conversation's stand-in, for the program that an account's start finds
  const data = path.join(W.wt, 'data'), api = async (m, p, b, h = {}) => { const r = await W.api(m, p, b, { Origin: W.BASE, ...h }); return r.j; }, until = async (f, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(150)) { const r = await (async () => f())().catch(() => null); if (r) return r; } return null; };
  /** a machine whose agent dials in */
  const machine = async (id, s, label) => {
    const p = await W.pairDevice(id, { start: false }), begin = () => {
      const c = spawn(NODE, [W.bundle, '--dial', p.dialUrl, '--dial-token', p.dialToken], { stdio: 'ignore', env: { ...fence, HOME: s.home, SHELL: s.shell, PATH: HUBPATH, LANG: 'C.UTF-8', VIBESPACE_AGENTD_ROOT: p.root, VIBESPACE_DEVICE_ROOT: p.root, VIBESPACE_NODE_MODULES: path.join(REPO, 'node_modules'), VS_NO_REAL_CLI: '1', ...s.cmds } });
      kids.push(c); return c;
    };
    const child = begin(), h = await until(async () => { const r = await W.hostRow(id); return r && r.online ? r : null; }, 30000); if (!h) throw new Error(id + ' did not come');
    if (label) await api('PATCH', `/api/hosts/${h.id}`, { name: label }); return { id: h.id, child, begin, ...s };
  };
  const out = { W, D, P, api, until, data, hub, knobs, ids, NODE, kids, TOOLS, shim, machine, stage, ran: () => fs.readFileSync(path.join(D, 'ran.txt'), 'utf8').trim().split('\n').filter(Boolean).map((l) => { const x = JSON.parse(l); return { ...x, args: x.args.map((a) => a.slice(0, 40)) }; }), beyond: () => { try { return [...new Set(fs.readFileSync(LOG, 'utf8').trim().split('\n'))]; } catch { return []; } } };
  const creds = (o) => J({ claudeAiOauth: { accessToken: ['sk-ant', 'oat01', 'made-up'].join('-'), refreshToken: ['sk-ant', 'ort01', 'made-up'].join('-'), expiresAt: now + 5 * H, refreshTokenExpiresAt: o.until, subscriptionType: o.plan || 'max', ...(o.tier ? { rateLimitTier: o.tier } : {}), scopes: ['user:inference', 'user:profile'] } });
  const claudeAs = (dir, email, o, at = path.join(dir, '.claude.json')) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, '.credentials.json'), creds(o), { mode: 0o600 }); let was = {}; try { was = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { } fs.writeFileSync(at, J({ ...was, hasCompletedOnboarding: true, oauthAccount: { emailAddress: email, accountUuid: 'made-up-' + email, organizationUuid: 'org-' + email, organizationName: email } }), { mode: 0o600 }); };
  const jwt = (o) => ['e30', Buffer.from(J(o)).toString('base64url'), 'x'].join('.'), codexAuth = (email, plan) => J({ auth_mode: 'chatgpt', tokens: { id_token: jwt({ email, 'https://api.openai.com/auth': { chatgpt_plan_type: plan, chatgpt_account_id: 'acc-' + email } }), access_token: jwt({ exp: Math.floor(now / 1000) + 9 * 86400 }), refresh_token: 'made-up', account_id: 'acc-' + email }, last_refresh: new Date().toISOString() });
  Object.assign(out, { claudeAs, codexAuth, creds });
  /** the stand-ins of this stand that run now (their own file is on the line that started them), as the system lists them */
  const running = () => fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).map((n) => { try { return fs.readFileSync(`/proc/${n}/cmdline`, 'utf8').split('\0'); } catch { return []; } }).filter((c) => c.includes(AG)).map((c) => c.slice(c.indexOf(AG) + 2).join(' ').slice(0, 160));
  /** what runs on a machine outlives that machine's agent: the hub ends each of them, as a person closes it; then the agents, by their handles. → what still runs (none) */
  const end = async () => {
    let left = ['the hub was not asked'];
    try {
      const ws = new WebSocket(W.BASE.replace('http', 'ws') + '/ws'); await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); setTimeout(no, 3000); });
      for (const x of (await api('GET', '/api/active')).sessions || []) ws.send(J({ type: 'kill', sessionId: x.id }));
      left = await until(() => (running().length ? null : []), 15000) || running(); ws.close();   // (one moment with none is the answer: the hub may ask a program its version once more after it)
    } catch { }
    for (const c of kids) { try { c.kill('SIGCONT'); c.kill('SIGTERM'); } catch { } } W.cleanup(); return left;
  };
  Object.assign(out, { running, end, converse: (o, how) => converse(out, o, how), hands: (o) => hands(out, o) });
  // ── the accounts ──
  out.password = ['a', 'made', 'up', 'second', 'word', '77'].join('-'); await api('POST', '/api/vault/setup', { password: out.password });
  const TOKEN = (id) => ['sk-ant', 'oat01', 'made-up-' + id].join('-') + 'x'.repeat(60); let i = 0;
  const wanted = P.accounts;
  for (const a of wanted.filter((x) => !x.pooled)) {
    let r = null;
    if (a.type === 'api') { r = a.source === 'cli-import' ? null : await api('POST', '/api/accounts', { name: a.name, key: ['sk-ant', 'api03', 'made', 'up', a.id, 'Wm3k'].join('-') }); if (!r) continue; ids[a.id] = (r.account || {}).id; }
    else if (a.backend === 'claude') { r = await api('POST', '/api/accounts/subscription', { name: a.name }); ids[a.id] = r.id; claudeAs(path.join(data, 'subs', r.id), a.email, { until: (a.loginState || {}).refreshExpiresAt || now + 24 * D1, plan: a.subscriptionType, tier: a.rateLimitTier }); await api('POST', `/api/accounts/subscription/${r.id}/finalize`, {}); if (a.oat) { const t = await api('POST', `/api/accounts/${r.id}/oat`, { token: TOKEN(a.id), expiresAt: a.oatExpiresAt }); if (!t.success && !i++) log('oat:', J(t).slice(0, 300)); } }
    else if (a.backend === 'codex') { r = await api('POST', '/api/accounts/codex-subscription', { name: a.name }); ids[a.id] = r.id || (r.account || {}).id; const dir = r.dir || path.join(data, 'codex-subs', ids[a.id]); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'auth.json'), codexAuth(a.email, a.subscriptionType), { mode: 0o600 }); await api('POST', `/api/accounts/codex-subscription/${ids[a.id]}/finalize`, {}); }
    else { r = await api('POST', '/api/accounts/home-subscription', { backend: 'antigravity', name: a.name }); ids[a.id] = r.id || (r.account || {}).id; out.agy = r; const f = path.join(data, 'antigravity-subs', ids[a.id], '.gemini/antigravity-cli/antigravity-oauth-token'); out.agyDirs = fs.readdirSync(data).filter((x) => /agy|antigrav|home/.test(x)); for (const d of out.agyDirs) { const g = path.join(data, d, ids[a.id]); if (fs.existsSync(g)) { const x = path.join(g, '.gemini/antigravity-cli/antigravity-oauth-token'); fs.mkdirSync(path.dirname(x), { recursive: true }); fs.writeFileSync(x, 'made-up', { mode: 0o600 }); } } await api('POST', `/api/accounts/home-subscription/${ids[a.id]}/finalize`, {}); await api('PATCH', `/api/accounts/${ids[a.id]}`, { email: a.email }); }
    if (!ids[a.id]) log('not made:', a.id, J(r).slice(0, 300));
  }
  // ── the machines ──
  {
    claudeAs(path.join(mini.home, '.claude'), 'mini@example.com', { until: now + 20 * D1 }, path.join(mini.home, '.claude.json')); fs.mkdirSync(path.join(mini.home, '.codex'), { recursive: true }); fs.writeFileSync(path.join(mini.home, '.codex/auth.json'), codexAuth('gpt.one@example.com', 'pro'), { mode: 0o600 });
    const spare = path.join(mini.home, '.vibespace/subs', ids['sub-spare']); claudeAs(spare, 'beiyong@example.com', { until: now + 20 * D1 });
    claudeAs(path.join(HOME, '.claude'), 'zhuli@example.com', { until: now + 24 * D1, tier: 'default_claude_max_20x' }, path.join(HOME, '.claude.json')); fs.mkdirSync(path.join(HOME, '.codex'), { recursive: true }); fs.writeFileSync(path.join(HOME, '.codex/auth.json'), codexAuth('gpt.one@example.com', 'pro'), { mode: 0o600 });
    out.mini = await machine('mini', mini, '书房的 Mac mini'); out.gpu = await machine('gpu-box', gpu);
    // the key that Claude Code used on the Mac, taken into the list by the page's own route
    const mj = path.join(mini.home, '.claude.json'), wasM = fs.readFileSync(mj, 'utf8'); fs.writeFileSync(mj, J({ ...JSON.parse(wasM), primaryApiKey: ['sk-ant', 'api03', 'made', 'up', 'client', 'q9Td'].join('-') })); const k = await api('POST', '/api/accounts/import-cli-host', { hostId: out.mini.id }); fs.writeFileSync(mj, wasM); ids['key-client'] = (k.account || {}).id; if (!ids['key-client']) log('key-client:', J(k).slice(0, 300)); else await api('PATCH', `/api/accounts/${ids['key-client']}`, { name: '客户项目' });
  }
  { await api('POST', '/api/agent-hooks/install', {}); for (const m of [out.mini, out.gpu]) await api('POST', `/api/hosts/${m.id}/agent-tools/install`, {}); }
  // ── the pools, the keys of third parties, the notes, the defaults ──
  for (const p of wanted.filter((x) => x.pooled)) { const r = await api('POST', '/api/accounts/pool', { name: p.name, backend: p.backend, members: p.members.map((m) => ids[m]).filter(Boolean) }); ids[p.id] = r.id || (r.account || {}).id; if (!ids[p.id]) log('pool:', J(r).slice(0, 300)); }
  for (const v of P.providers) { const r = await api('POST', '/api/providers', { preset: v.preset, label: v.label, key: ['made', 'up', v.preset, v.tail].join('-'), region: 'global', ...(v.preset === 'openrouter' ? { defaultModel: v.defaultModel } : {}) }); ids[v.id] = (r.provider || {}).id; if (!ids[v.id]) log('provider:', J(r).slice(0, 300)); }
  for (const a of wanted) if (P.NOTES[a.id] && ids[a.id]) { const r = await api('PATCH', `/api/accounts/${ids[a.id]}`, { note: P.NOTES[a.id] }); if (!r.success) log('note:', a.id, J(r).slice(0, 200)); }
  for (const [k, b] of [['pool-main', 'claude'], ['cxp-main', 'codex'], ['agy-home', 'antigravity']]) if (ids[k]) await api('POST', '/api/accounts/default', { id: ids[k], backend: b });
  // ── what was read, and the ledger of a fortnight ──
  const cache = path.join(data, 'usage-cache'); fs.mkdirSync(cache, { recursive: true });
  for (const [k, u] of [...Object.entries(P.usage.accounts), ...Object.entries(P.usage.codexAccounts), ...Object.entries(P.usage.homeAccounts)]) if (ids[k]) fs.writeFileSync(path.join(cache, ids[k] + '.json'), J(u));
  {
    const dir = path.join(data, 'usage-history'); fs.mkdirSync(dir, { recursive: true }); let n = 0; const rows = {}, mid = (back) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime(); }, minis = out.mini.id, gpus = out.gpu.id, H_ = { 'h-mini': minis, 'h-gpu': gpus };
    const LP = { 'sub-main': 'pool-main', 'sub-work': 'pool-main', 'sub-studio': 'pool-main', 'sub-weekend': 'pool-main', 'sub-side': 'pool-main', 'sub-night': 'pool-batch', 'sub-small': 'pool-batch', 'sub-team': 'pool-batch', 'sub-spare': 'pool-main', 'cxs-one': 'cxp-main', 'cxs-two': 'cxp-main' };
    const put = (key, back, usd, host, be, poolId) => { if (!(usd > 0)) return; const from = mid(back), to = back ? from + D1 : now, k = Math.max(1, Math.min(4, Math.round(usd / 6))); for (let q = 0; q < k; q++) { const ts = Math.round(from + (to - from) * (q + .5) / k), a = P.accounts.find((x) => x.id === key), acct = key === 'h-mini' ? minis : ids[key]; if (!acct) return; const gptIn = be === 'codex'; (rows[new Date(ts).toISOString().slice(0, 7)] ||= []).push(J({ ts, rid: `req_made${++n}`, mid: `msg_made${n}`, sid: 'made-' + (n % 40), cwd: '/home/me/space', model: gptIn ? 'gpt-5.5' : 'claude-sonnet-4-5', be, acct, atype: key === 'h-mini' ? 'host' : key.startsWith('pv-') ? 'provider' : a.type === 'api' ? 'api' : 'subscription', ...(host ? { host } : {}), ...(poolId ? { pool: ids[poolId] } : {}), mode: 'default', origin: 'main', i: 0, o: Math.round(usd / k / (gptIn ? 30 : 15) * 1e6), cw5: 0, cw1: 0, cr: 0 })); } };
    for (const [key, days] of Object.entries(P.days)) { if (/^pool-|^cxp-/.test(key)) continue; const a = P.accounts.find((x) => x.id === key), be = a ? a.backend : 'claude', W2 = P.where[key] || {}; for (let d = 0; d < 14; d++) { const usd = days[13 - d]; let left = 1; for (const [h, part] of Object.entries(W2)) { put(key, d, usd * part, H_[h], be, null); left -= part; } for (const [prog, part] of Object.entries(P.shares[key] || { [be]: 1 })) put(key, d, usd * left * part, null, prog, LP[key]); } }
    for (const [m, l] of Object.entries(rows)) fs.appendFileSync(path.join(dir, `events-${m}.ndjson`), l.sort((a, b) => JSON.parse(a).ts - JSON.parse(b).ts).join('\n') + '\n');
  }
  return out;
}
/** a conversation, by the hub's own door; `say`: one turn of it → the hub's word (`created`, with its id) */
async function converse(X, o, { say = null } = {}) {
  const ws = new WebSocket(X.W.BASE.replace('http', 'ws') + '/ws'); await new Promise((r) => ws.on('open', r));
  const got = [], reqId = 'c' + Math.random().toString(36).slice(2, 8), cwd = o.cwd || path.join(X.W.home, 'work'); ws.on('message', (d) => { try { got.push(JSON.parse(String(d))); } catch { } });
  if (!o.hostId) fs.mkdirSync(cwd, { recursive: true }); ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd, reqId, ...o }));
  const f = await X.until(() => got.find((m) => (m.type === 'created' || m.type === 'create-failed' || m.type === 'error') && (!m.reqId || m.reqId === reqId)), 25000);
  if (say && f && f.type === 'created') { ws.send(J({ type: 'chat-input', sessionId: f.sessionId, text: say })); await sleep(600); } ws.close(); return f;
}
/** a page and the hands of a person on it: each press at its place (the harness's own door), each sentence as it stands written */
async function hands(X, { width = 1440, height = 1000, theme = null, side = null, phone = false, lang = 'zh' } = {}) {
  const P = await X.W.openPage({ width, height, lang, mobile: phone }), ev = P.evalJs, seen = (s) => `[...document.querySelectorAll(${J(s)})].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')`;
  if (theme || side) { await ev(`(() => { ${theme ? `localStorage.setItem('theme', ${J(theme)});` : ''} ${side ? `localStorage.setItem('sidebarWidth', '${side}');` : ''} return 1; })()`); await P.cdp('Page.reload'); await sleep(1500); await P.waitApp(); await sleep(800); }
  const Q = { P, ev, seen, key: P.key, type: P.type };
  Q.ROW = (id) => `${seen(`.acct-key-row[data-id="${X.ids[id] || id}"], .acct-key-row[data-provider="${X.ids[id] || id}"]`)}[0]`; Q.OWN = (m, k = 'claude') => `${seen(`.prog-card[data-program="${k}"] .acct-own-row`)}.find((r) => r.dataset.machine === ${J(m)})`;
  Q.IN = (row, sel) => `(${row})?.querySelector(${J(sel)})`; Q.CARD = (k) => `${seen(`.prog-card[data-program="${k}"]`)}[0]`; Q.PAGE = `${seen('.agents-dialog-body')}[0]`;
  Q.ITEM = (w) => `${seen('.context-menu .context-menu-item, .context-menu [role=menuitem]')}.filter((e) => e.textContent.includes(${J(w)})).at(-1)`;
  Q.BTN = (w) => `${seen('button, .dialog [role=button]')}.filter((e) => e.textContent.trim().replace(/\\s+/g, ' ')${w instanceof RegExp ? `.search(${w}) >= 0` : ` === ${J(w)}`} && !e.closest('.taskbar')).at(-1)`;
  // (the page draws itself anew when the hub says that something changed: a target that left the page before the press was MADE is looked for again; a press that was made is never made twice. The new block takes the place of the old one in one
  // step, so a press made in that moment lands on the very same control of the new one: that is a press that was made)
  Q.press = async (sel, ms = 6000) => {
    const at = `(() => { try { return ${sel}; } catch { return null; } })()`;   // (its card may be away for that moment too)
    for (const t = Date.now(); ;) {
      await P.waitFor(`!!${at}`, 5000).catch(() => { }); await ev(`(window.__downs || (window.__downs = 1, document.addEventListener('pointerdown', (e) => { window.__downOn = e.target; }, true)), ${at}?.scrollIntoView?.({ block: 'center' }), 1)`); if (await P.realClick(`(${at})`, ms)) break;
      const g = P.realClick.lastGiveUp || {}; if (g.made && await ev(`(() => { const e = ${at}, d = window.__downOn; return !!e && !!d && (e === d || e.contains(d)); })()`)) break; if (g.made || Date.now() - t > 2 * ms) throw new Error(`not pressed: ${sel.slice(0, 220)} · ${J(g.why || '')}`); await sleep(300);
    }
    await sleep(250); return true;
  };
  Q.text = (sel, n = 1500) => ev(`(() => { try { return ${sel}; } catch { return null; } })()?.innerText?.replace(/\\s+/g, ' ').trim().slice(0, ${n}) ?? null`); Q.menu = () => ev(`${seen('.context-menu')}.at(-1)?.innerText.replace(/\\n+/g, ' | ') || null`);
  Q.toast = (re, ms = 10000) => X.until(() => ev(`[...document.querySelectorAll('.global-toast')].map((e) => e.innerText.replace(/\\s+/g, ' ')).find((x) => ${re}.test(x)) || null`), ms);
  Q.asked = () => ev(`${seen('.dialog, .form-window')}.filter((e) => !e.classList.contains('agents-dialog')).map((d) => d.innerText.replace(/\\s+/g, ' ').slice(0, 1500)).at(-1) || null`);
  /** whatever lies over the page is put away: menus, small lists, toasts, a question (by its no) */
  Q.clear = async () => { for (let k = 0; k < 3; k++) { const n = await ev(`(() => { document.querySelectorAll('.global-toast, .context-menu, .prog-pop').forEach((x) => x.remove()); const x = ${seen('.dialog-form, .dialog-overlay')}.filter((e) => e.id !== 'agents-dialog-overlay').at(-1); if (!x) return 0; const no = [...x.querySelectorAll('button')].find((b) => /^(放弃|不保存|Discard)/.test(b.textContent.trim())); (no || x.querySelector('.dialog-close') || x.querySelector('.btn-cancel') || { click() { x.remove(); } }).click(); return 1; })()`); if (!n) break; await sleep(250); } };
  Q.fill = async (v) => { await ev(`document.activeElement && document.activeElement.select && document.activeElement.select()`); await P.type(v); };
  const opened = async (go, m) => { await ev(`(() => { localStorage.setItem('vibespace.agentsTab', 'accounts'); localStorage.setItem('vibespace.agentsMachine', ${J(m)}); ${go}; return 1; })()`); await P.waitFor(`${seen('.agents-dialog-body .prog-card')}.length >= 4 && !document.querySelector('.agents-dialog-body .ob-loading')`, 25000); await sleep(900); };
  Q.window = (m = 'all') => opened('app._showAgentsFor(null, { forceModal: true })', m); Q.side = (m = 'all') => opened("app.sidebar._railShow('agents')", m);
  Q.menuOf = async (id, w) => { await Q.press(Q.IN(Q.ROW(id), '.acct-menu')); await Q.press(Q.ITEM(w)); await sleep(400); }; Q.add = async (k, w) => { await Q.press(`${Q.CARD(k)}.querySelector('.acct-add')`); await Q.press(Q.ITEM(w)); await sleep(500); };
  Q.signs = (id) => ev(`[...(${Q.ROW(id)})?.querySelectorAll('.acct-flag') || []].map((e) => e.dataset.f)`); Q.close = () => P.cdp('Page.close').catch(() => { });
  return Q;
}
