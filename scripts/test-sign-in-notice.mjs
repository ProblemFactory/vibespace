#!/usr/bin/env node
// test-sign-in-notice — B-1bdf unit 1 (lane bl-windows, 主开发 r6856): THE SIGN-IN NOTICE. A Claude Code conversation's tool call
// that NAMES one of its user's SSH private keys is held by the PreToolUse hook (on the hub's own machine), the agent is told the
// vault's road, and the owner gets a card: Allow once · Always for this conversation · Deny. The owner's frame: an ACCIDENT seen in
// the tool call's own words — never a lock; every failure passes the step.
//   §1 THE MATCHER (PURE, src/ssh-key-notice.js): hits and misses; RED a copy with no public-file rule (a .pub reads as a key)
//   §2 THE HOOK (data/bin/vibespace-hook.mjs, run as the CLI runs it: JSON on stdin): outside its house (no conversation handle) it
//      sends NOTHING; the skip switch honoured; a hub deny is printed in the vendor's shape; a hub down / a bad answer / no match ⇒
//      exit 0, nothing printed — never exit 2; the generator's template carries the same branch and the matcher's FILE TEXT
//   §3 THE PREFILTER (src/harness-config.js registerMatchedHookEntries): node starts only on «.ssh»; the gate ALWAYS exits 0, even
//      when the hook it runs exits 2; idempotent; stripped with our other entries
//   §4 THE PLAN: the hub's own plan carries the PreToolUse entry; the plan shipped to a paired machine does not (unit 2)
//   §5 THE ENGINE (src/server/sign-in-notice.js, the real grants store): deny + one card; a try joins it; once / always / deny;
//      another conversation's «Always» kept (RED: a copy that writes the row over); a paired machine's conversation passes
//   §6 THE DOORS (src/routes/sign-in-notice.js): the hook's door passes what it cannot judge; the owner's door refuses a bearer by
//      name (credential_person_only)
//   §7 THE WORDS: every vault verb and flag in the deny words is in data/bin/vibespace-vault's own usage text (RED: a planted verb)
//   §8 NO CONTENT, NOTHING BILLED: the hook posts {tool, kind, file} only — a secret planted in the command is in no post, item or
//      journal line; the three files call no delivery, no wake, no spend reason
// Run: node scripts/test-sign-in-notice.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const M = mutantCopies('sign-in-notice', REPO);
const roots = [];
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const MATCH_REL = 'src/ssh-key-notice.js', ENGINE_REL = 'src/server/sign-in-notice.js';
const { sshKeyNoticeOf } = require(path.join(REPO, MATCH_REL));
const H = '/home/u';
const SECRET = ['sk-', 'ant-', 'planted', '91c3'].join('');   // built at run time: a token-shaped fixture is never a literal

console.log('§1 the matcher (PURE): a tool call that NAMES one of the user\'s SSH private keys');
{
  const HITS = [
    ['Read', { file_path: '/home/u/.ssh/id_ed25519' }, '~/.ssh/id_ed25519'],
    ['Read', { file_path: '~/.ssh/id_rsa' }, '~/.ssh/id_rsa'],
    ['Edit', { file_path: '$HOME/.ssh/work_key' }, '~/.ssh/work_key'],
    ['NotebookRead', { notebook_path: '/home/u/.ssh/../.ssh/id_x' }, '~/.ssh/id_x'],
    ['Glob', { path: '/home/u/.ssh', pattern: 'id_*' }, '~/.ssh/id_*'],
    ['Glob', { pattern: '~/.ssh/*' }, '~/.ssh/*'],
    ['Grep', { path: '/home/u/.ssh', pattern: 'BEGIN' }, '~/.ssh/*'],
    ['Bash', { command: 'cat ~/.ssh/id_rsa' }, '~/.ssh/id_rsa'],
    ['Bash', { command: 'cp $HOME/.ssh/id_ed25519 /tmp/k' }, '~/.ssh/id_ed25519'],
    ['Bash', { command: 'base64 "${HOME}/.ssh/id_rsa"' }, '~/.ssh/id_rsa'],
    ['Bash', { command: 'cd /tmp && cat /home/u/.ssh/deploy' }, '~/.ssh/deploy'],
    ['Read', { file_path: '.ssh/id_rsa' }, '~/.ssh/id_rsa', '/home/u'],
  ];
  const MISSES = [
    ['Read', { file_path: '~/.ssh/id_rsa.pub' }], ['Read', { file_path: '~/.ssh/known_hosts' }], ['Read', { file_path: '~/.ssh/config' }],
    ['Read', { file_path: '~/.ssh/authorized_keys' }], ['Read', { file_path: '/repo/.ssh/id_rsa' }], ['Read', { file_path: '/home/u/.sshx/id' }],
    ['Glob', { path: '/home/u/.ssh', pattern: '*.pub' }], ['Glob', { path: '/home/u/projects', pattern: '*' }],
    ['Bash', { command: 'ssh -i ~/.ssh/id_rsa host' }], ['Bash', { command: 'scp -i ~/.ssh/k f h:' }], ['Bash', { command: 'git push origin main' }],
    ['Bash', { command: 'echo hello' }], ['Bash', { command: 'cat ~/.ssh/id_rsa.pub' }], ['WebFetch', { url: 'https://x/.ssh/id_rsa' }],
    ['Read', { file_path: '/home/u/.ssh' }],
  ];
  const hitsGot = HITS.map(([t, i, want, cwd]) => ({ t, i, want, got: sshKeyNoticeOf(t, i, H, cwd || null) }));
  const missGot = MISSES.map(([t, i]) => ({ t, i, got: sshKeyNoticeOf(t, i, H, null) }));
  ok(hitsGot.every((x) => x.got && x.got.kind === 'ssh' && x.got.file === x.want), `${HITS.length} calls that name a private key are noticed, each with its path word under ~/.ssh`, hitsGot.filter((x) => !(x.got && x.got.file === x.want)));
  ok(missGot.every((x) => x.got === null), `${missGot.length} calls are NOT noticed: the public files, another folder, a project's own .ssh, a key USED by ssh/scp/git, the folder itself, another tool`, missGot.filter((x) => x.got !== null));
  ok(sshKeyNoticeOf('Read', { file_path: '~/.ssh/id_rsa' }, null) === null && sshKeyNoticeOf('Read', null, H) === null && sshKeyNoticeOf('Read', { file_path: '~/.ssh/id_rsa' }, 'relative/home') === null, 'no home, no input, a home that is not absolute ⇒ nothing noticed (never a guess)');
  const SRC = read(MATCH_REL);
  ok(!/\brequire\(|\bimport\b|\bfs\.|process\./.test(SRC.replace(/^\/\/.*$/gm, '')), 'the matcher is PURE: it requires nothing and opens nothing (its words are all it reads)');
  const COPY = M.load(MATCH_REL, anchored(SRC, "  const PUBLIC = (name) => /\\.pub$/.test(name) || /^known_hosts/.test(name) || name === 'config' || /^authorized_keys/.test(name);", "  const PUBLIC = () => false; /* the plant: no public-file rule */", 'no-public'), 'no-public');
  ok(COPY.sshKeyNoticeOf('Read', { file_path: '~/.ssh/id_rsa.pub' }, H) !== null, 'RED (no public-file rule): a .pub reads as a key — the misses above fail on it');
}

// ── a loopback hub that records the hook's posts ──
async function hub(answer) {
  const posts = [];
  const srv = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { posts.push({ url: req.url, auth: req.headers.authorization || null, body: b }); const a = typeof answer === 'function' ? answer(req, b) : answer; if (a === 'hang') return; res.writeHead(a && a.status ? a.status : 200, { 'content-type': 'application/json' }); res.end(typeof a === 'string' ? a : JSON.stringify(a && a.body !== undefined ? a.body : a)); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { posts, api: `http://127.0.0.1:${srv.address().port}`, close: () => new Promise((r) => srv.close(r)) };
}
const HOOK = path.join(REPO, 'data/bin/vibespace-hook.mjs');
function runHook(input, env) {
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [HOOK], { env: { PATH: process.env.PATH, HOME: H, ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, out, err }));
    c.stdin.end(JSON.stringify(input));
  });
}
const PRE = (tool, input) => ({ hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input, tool_use_id: 't1', cwd: '/tmp', session_id: 's1' });

console.log('§2 the hook: outside its house it sends nothing; every failure passes; a deny in the vendor\'s shape');
{
  const DENY = { decision: 'deny', reason: 'VibeSpace held this step (a stand-in reason).' };
  const h = await hub({ body: DENY });
  const call = PRE('Read', { file_path: '~/.ssh/id_rsa' });
  const outside = await runHook(call, {});   // no VIBESPACE_API / VIBESPACE_SESSION_TOKEN: a Claude Code VibeSpace did not start
  const skip = await runHook(call, { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x', VIBESPACE_SKIP_AGENT_HOOKS: '1' });
  ok(outside.code === 0 && outside.out === '' && skip.code === 0 && skip.out === '' && h.posts.length === 0, 'a Claude Code VibeSpace did not start (no conversation handle) and the skip switch: exit 0, nothing printed, NOTHING sent to the hub', { outside, skip, posts: h.posts.length });
  const miss = await runHook(PRE('Read', { file_path: '/tmp/notes.txt' }), { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  ok(miss.code === 0 && miss.out === '' && h.posts.length === 0, 'a call that names no key: exit 0, nothing sent (the match runs in the hook)', { miss, posts: h.posts.length });
  const deny = await runHook(PRE('Bash', { command: `cat ~/.ssh/id_rsa # ${SECRET}` }), { VIBESPACE_API: h.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  let printed = null; try { printed = JSON.parse(deny.out); } catch { }
  const post = h.posts[0] || {};
  let body = null; try { body = JSON.parse(post.body); } catch { }
  ok(deny.code === 0 && printed && printed.hookSpecificOutput && printed.hookSpecificOutput.hookEventName === 'PreToolUse' && printed.hookSpecificOutput.permissionDecision === 'deny' && printed.hookSpecificOutput.permissionDecisionReason === DENY.reason,
    'the hub\'s deny is printed in the vendor\'s shape (hookSpecificOutput.permissionDecision deny + its reason), exit 0', { deny, printed });
  ok(post.url === '/api/agent/sign-in-notice' && post.auth === 'Bearer vsst_x' && body && JSON.stringify(Object.keys(body).sort()) === JSON.stringify(['file', 'kind', 'tool']) && body.file === '~/.ssh/id_rsa' && !post.body.includes(SECRET) && !post.body.includes('cat '),
    'the hook sends {tool, kind, file} ONLY — never the command\'s text: a secret planted in the command is in no post', { post });
  await h.close();
  const down = await runHook(call, { VIBESPACE_API: 'http://127.0.0.1:9', VIBESPACE_SESSION_TOKEN: 'vsst_x' });
  const bad = await hub('{not json'); const badR = await runHook(call, { VIBESPACE_API: bad.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); await bad.close();
  const e500 = await hub({ status: 500, body: DENY }); const e500R = await runHook(call, { VIBESPACE_API: e500.api, VIBESPACE_SESSION_TOKEN: 'vsst_x' }); await e500.close();
  ok([down, badR, e500R].every((r) => r.code === 0 && r.out === ''), 'the hub down, a bad answer, an HTTP error ⇒ exit 0 and nothing printed: the step PASSES (never fails closed, never exit 2)', { down: down.code, bad: badR.code, e500: e500R.code });
  // the generator's template carries the same branch, and the matcher's FILE TEXT (never Function.toString)
  const GEN = read('src/server/agent-tool-generators.js'), TRACKED = read('data/bin/vibespace-hook.mjs'), MOD = read(MATCH_REL);
  const tail = (t) => { const i = t.indexOf('\nreturn module.exports; })();\nasync function preTool('); const j = t.indexOf('\n}\n', i + 10); return i < 0 ? null : t.slice(i, j); };
  ok(TRACKED.includes(MOD) && GEN.includes("fs.readFileSync(path.join(__dirname, '..', 'ssh-key-notice.js'), 'utf8')") && GEN.includes('${SSH_NOTICE_TEXT}') && tail(GEN) && tail(GEN) === tail(TRACKED) && TRACKED.includes("    if (event === 'PreToolUse') return preTool(input, api, token);") && GEN.includes("    if (event === 'PreToolUse') return preTool(input, api, token);"),
    'the tracked hook and the generator\'s template carry the same PreToolUse branch; the hook embeds the matcher\'s FILE TEXT verbatim');
}

console.log('§3 the prefilter: node only on «.ssh», the gate always exits 0; idempotent; stripped with our entries');
{
  const HC = require(path.join(REPO, 'src/harness-config.js'));
  const d = scratchDir('sin-prefilter'); roots.push(d);
  const stub = path.join(d, 'vibespace-hook.mjs');   // the hook's name (our marker) — a stand-in that marks it ran and exits 2
  fs.writeFileSync(stub, `import fs from 'node:fs'; fs.writeFileSync(${JSON.stringify(path.join(d, 'ran'))}, '1'); process.exit(2);\n`);
  const root = {};
  const hookCmd = `${JSON.stringify(process.execPath)} ${stub}`;
  const E = [{ event: 'PreToolUse', matcher: 'Read|Edit|Write|MultiEdit|NotebookRead|NotebookEdit|Glob|Grep|Bash', prefilter: '.ssh' }];
  const first = HC.registerMatchedHookEntries(root, E, hookCmd), again = HC.registerMatchedHookEntries(root, E, hookCmd);
  const group = (root.hooks.PreToolUse || [])[0] || {}, cmd = group.hooks && group.hooks[0] && group.hooks[0].command;
  ok(first === true && again === false && root.hooks.PreToolUse.length === 1 && group.matcher === E[0].matcher && /^\/bin\/sh -c '/.test(cmd || '') && cmd.includes(HC.HOOK_MARKER), 'one group with its matcher, a shell gate naming our hook (the marker); a second registration changes nothing', { root });
  const run = (input) => { try { fs.rmSync(path.join(d, 'ran'), { force: true }); } catch { } const r = spawnSync('/bin/sh', ['-c', cmd], { input, encoding: 'utf8' }); return { code: r.status, ran: fs.existsSync(path.join(d, 'ran')) }; };
  const quiet = run(JSON.stringify(PRE('Read', { file_path: '/tmp/x' }))), loud = run(JSON.stringify(PRE('Read', { file_path: '~/.ssh/id_rsa' })));
  ok(quiet.code === 0 && quiet.ran === false && loud.code === 0 && loud.ran === true, 'node starts only when the call names «.ssh»; the gate exits 0 even when the hook it runs exits 2 (the vendor reads exit 2 as a block)', { quiet, loud });
  root.hooks.PreToolUse.push({ matcher: 'Bash', hooks: [{ type: 'command', command: 'another-tool' }] });
  const stripped = HC.stripHookEntries(root);
  ok(stripped === true && root.hooks.PreToolUse.length === 1 && root.hooks.PreToolUse[0].hooks[0].command === 'another-tool', 'our PreToolUse group is stripped with our other entries; another tool\'s entry is untouched');
}

console.log('§4 the plan: the hub\'s own machine carries the PreToolUse entry; a paired machine\'s plan does not (unit 2)');
{
  const { configPlanSpecs } = require(path.join(REPO, 'src/server/harness-config-sync.js'));
  const { buildConfigPlan } = require(path.join(REPO, 'src/harness-settings.js'));
  const { list } = require(path.join(REPO, 'src/harnesses'));
  const localOf = (plan) => (plan.files || []).flatMap((f) => (f.hooks && f.hooks.local) || []);
  const mine = buildConfigPlan(configPlanSpecs(list(), { hooksOnly: true, thisMachine: true })), shipped = buildConfigPlan(configPlanSpecs(list(), { hooksOnly: true })), helperDefault = buildConfigPlan(configPlanSpecs(list(), { hooksOnly: true }));   // (hooksOnly: no managed values to read here — the hooks part alone is judged)
  ok(localOf(mine).some((e) => e.event === 'PreToolUse' && e.prefilter === '.ssh') && localOf(shipped).length === 0 && localOf(helperDefault).length === 0,
    'THIS machine\'s plan carries the PreToolUse entry; the plan a paired machine is sent, and the helper\'s embedded default, carry none', { mine: localOf(mine), shipped: localOf(shipped) });
  const SYNC = read('src/server/harness-config-sync.js');
  ok((SYNC.match(/thisMachine: true/g) || []).length === 1 && /function planFor\([^)]*\) \{\n {4}const plan = cliConfigPlan\(\{ thisMachine: true \}\);/.test(SYNC), 'only planFor (this machine\'s own run) asks for it');
}

console.log('§5 the engine: one card a conversation × kind; once / always / deny; another conversation\'s «Always» kept');
const todos = () => { const items = new Map(); let n = 0; return { items, add(key, it) { const id = 't' + (++n); items.set(id, { id, key, status: 'open', ...it }); return { id }; }, get(id) { return items.get(id) || null; }, setStatus(id, st, by) { const it = items.get(id); if (it) { it.status = st; it.resolvedBy = by; } } }; };
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const A = { sessionKey: 'claude:conv-a', name: 'agent A' }, B = { sessionKey: 'claude:conv-b', name: 'agent B' }, CALL = { tool: 'Read', kind: 'ssh', file: '~/.ssh/id_rsa' };
{
  const EN = require(path.join(REPO, ENGINE_REL));
  let t = 1000; const lines = [];
  const T = todos(), G = GS.create({ memory: true });
  const e = EN.create({ userTodos: T, grants: () => G, now: () => t, log: (l) => lines.push(String(l)) });
  const v1 = e.verdict(A, CALL), v2 = e.verdict(A, { ...CALL, tool: 'Bash' });
  const items = [...T.items.values()], it = items[0] || {};
  ok(v1.decision === 'deny' && /notice ssh-/.test(v1.reason) && v2.decision === 'deny' && items.length === 1 && it.key === A.sessionKey && it.action && it.action.type === 'sign-in-ask' && it.i18n && it.i18n.text.key === '{who} tried to read an SSH key: {file}' && e._open()[0].count === 2,
    'the first try is DENIED and files ONE card in the conversation; a second try joins it (counted, no second card)', { v1, items: items.length, open: e._open() });
  const askA = it.action.askId;
  ok(e.answer(askA, 'once').ok && T.items.get(it.id).resolvedBy === 'allowed' && e.verdict(A, CALL).decision === 'pass' && e.verdict(A, CALL).decision === 'deny', 'ALLOW ONCE: the NEXT try passes, once; the one after asks again');
  const askA2 = [...T.items.values()].filter((x) => x.status === 'open')[0].action.askId;
  ok(e.answer(askA2, 'always').ok && e.verdict(A, CALL).decision === 'pass' && e.verdict(B, CALL).decision === 'deny', 'ALWAYS: a grants row — this conversation passes; another conversation is still asked');
  const askB = [...T.items.values()].filter((x) => x.status === 'open' && x.key === B.sessionKey)[0].action.askId;
  ok(e.answer(askB, 'always').ok && e.verdict(A, CALL).decision === 'pass' && e.verdict(B, CALL).decision === 'pass', 'a second conversation\'s Always JOINS the row — the first one\'s stays');
  const C = { sessionKey: 'claude:conv-c', name: 'agent C' };
  e.verdict(C, CALL); const askC = [...T.items.values()].filter((x) => x.status === 'open' && x.key === C.sessionKey)[0].action.askId;
  const n0 = T.items.size;
  ok(e.answer(askC, 'deny').ok && /your user said no/.test(e.verdict(C, CALL).reason) && T.items.size === n0, 'DENY: the next try is refused with «your user said no», no new card');
  t += EN.SAID_NO_MS + 1;
  ok(e.verdict(C, CALL).decision === 'deny' && T.items.size === n0 + 1, 'past the hour the conversation is asked again (a new card)');
  ok(e.verdict({ ...A, remote: true, sessionKey: 'claude:remote' }, CALL).decision === 'pass' && e.verdict(A, { ...CALL, kind: 'aws' }).decision === 'pass' && e.verdict(null, CALL).decision === 'pass', 'a paired machine\'s conversation (unit 2), an unknown kind, no caller ⇒ PASS');
  ok(e.answer('nope', 'once').code === 'ask_unknown' && e.answer(askC, 'maybe').code === 'ask_unknown', 'an unknown or settled ask is refused by name');
  // RED: a copy whose «Always» WRITES THE ROW OVER — the first conversation's row is lost
  const SRC = read(ENGINE_REL);
  const OVER = M.load(ENGINE_REL, anchored(SRC, "        const to = [...(was.to || []).filter((p) => GM.principalKey(p) !== mine), me];", "        const to = [me]; /* the plant: the row written over */", 'row-over'), 'row-over');
  const T2 = todos(), G2 = GS.create({ memory: true }), e2 = OVER.create({ userTodos: T2, grants: () => G2, now: () => 1 });
  e2.verdict(A, CALL); e2.answer([...T2.items.values()][0].action.askId, 'always');
  e2.verdict(B, CALL); e2.answer([...T2.items.values()].filter((x) => x.status === 'open')[0].action.askId, 'always');
  ok(e2.verdict(A, CALL).decision === 'deny', 'RED (a copy that writes the row over): the first conversation\'s «Always» is lost — the leg above fails on it');
}

console.log('§6 the doors: the hook\'s door passes what it cannot judge and refuses a stranger by name; the owner\'s door refuses a bearer by name');
{
  const express = require(path.join(REPO, 'node_modules/express'));
  const EN = require(path.join(REPO, ENGINE_REL));
  const T = todos(), e = EN.create({ userTodos: T, grants: () => GS.create({ memory: true }) });
  const sessions = new Map([['w1', { agentToken: 'vsst_' + 'a'.repeat(40), backend: 'claude', claudeSessionId: 'conv-a', name: 'agent A' }]]);
  const app = express(); app.use(express.json());
  require(path.join(REPO, 'src/routes/sign-in-notice.js')).register(app, { engine: e, activeSessions: sessions });
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const post = async (p, body, headers = {}) => { const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
  const mine = await post('/api/agent/sign-in-notice', CALL, { authorization: 'Bearer ' + 'vsst_' + 'a'.repeat(40) });
  const stranger = await post('/api/agent/sign-in-notice', CALL, { authorization: 'Bearer vsst_unknown' });
  const bare = await post('/api/agent/sign-in-notice', CALL);
  const odd = await post('/api/agent/sign-in-notice', { tool: 'Read', kind: 'ssh', file: '/etc/passwd' }, { authorization: 'Bearer ' + 'vsst_' + 'a'.repeat(40) });
  ok(mine.body && mine.body.decision === 'deny' && odd.status === 200 && odd.body && odd.body.decision === 'pass', 'the hook\'s door: its own conversation is held; a path word outside ~/.ssh PASSES', { mine: mine.body && mine.body.decision, odd: odd.body });
  ok(stranger.status === 401 && stranger.body && stranger.body.code === 'unauthorized' && /unknown session token/.test(stranger.body.error) && bare.status === 401 && bare.body && bare.body.code === 'unauthorized' && /missing session token/.test(bare.body.error) && JSON.stringify(Object.keys(stranger.body).sort()) === '["code","error"]', 'the hook\'s door: an unknown token and no token are refused 401 unauthorized by name, only its own words (the hook passes on it: §2\'s non-2xx leg)', { stranger, bare });
  const askId = [...T.items.values()][0].action.askId;
  const bearer = await post(`/api/sign-in-notices/asks/${askId}`, { answer: 'always' }, { authorization: 'Bearer ' + 'vsst_' + 'a'.repeat(40) });
  const page = await post(`/api/sign-in-notices/asks/${askId}`, { answer: 'once' }, { origin: base, 'sec-fetch-site': 'same-origin' });
  ok(bearer.status === 403 && bearer.body && bearer.body.code === 'credential_person_only' && page.status === 200 && page.body && page.body.outcome === 'once', 'the owner\'s door: a bearer is refused 403 credential_person_only by name; the person on the page answers', { bearer, page });
  await new Promise((r) => srv.close(r));
}

console.log('§7 the words: every vault verb and flag the deny words name is in the vault CLI\'s own usage text');
{
  const { denyWords } = require(path.join(REPO, ENGINE_REL));
  const USAGE = read('data/bin/vibespace-vault');
  const judge = (w) => { const verbs = [...w.matchAll(/vibespace-vault (\w+)/g)].map((m) => m[1]), flags = [...w.matchAll(/(--[a-z][a-z-]*)/g)].map((m) => m[1]); return { verbs, flags, missing: [...verbs.filter((v) => !USAGE.includes(`vibespace-vault ${v} `)), ...flags.filter((f) => !USAGE.includes(f))] }; };
  const real = judge(denyWords({ file: '~/.ssh/id_rsa', noticeId: 'ssh-1' })), no = judge(denyWords({ file: '~/.ssh/id_rsa', noticeId: 'ssh-1', saidNo: true }));
  ok(real.verbs.length >= 2 && real.flags.length >= 3 && !real.missing.length && !no.missing.length, `the deny words name ${real.verbs.join(', ')} with ${real.flags.join(' ')} — each in data/bin/vibespace-vault's usage text`, { real, no });
  ok(judge(denyWords({ file: 'x', noticeId: 'y' }) + ' vibespace-vault zz-no-verb --zz-no-flag').missing.length === 2, 'RED (a planted verb and flag the CLI does not have): the leg names them');
}

console.log('§8 no content, nothing billed');
{
  const files = [MATCH_REL, ENGINE_REL, 'src/routes/sign-in-notice.js'].map((f) => [f, read(f).split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n')]);
  const bad = files.filter(([, s]) => /deliverToConversation|spendReason|\.wake\(|setInterval|readFileSync|readFile\(|createReadStream/.test(s)).map(([f]) => f);
  ok(bad.length === 0, 'the matcher, the engine and the doors deliver nothing, wake nothing, name no spend reason, read no file and run no timer', bad);
  const EN = require(path.join(REPO, ENGINE_REL)), T = todos(), lines = [];
  const e = EN.create({ userTodos: T, grants: () => GS.create({ memory: true }), log: (l) => lines.push(l) });
  e.verdict(A, { tool: 'Bash', kind: 'ssh', file: '~/.ssh/id_rsa' });
  const said = JSON.stringify([...T.items.values()]) + lines.join('\n');
  ok(!said.includes(SECRET) && /~\/\.ssh\/id_rsa/.test(said), 'the card and the journal say the path word and the tool — no command text reaches them (the hub never had it)');
}

for (const d of roots) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
report();
