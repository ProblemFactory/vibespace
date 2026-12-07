#!/usr/bin/env node
// test-sign-in-notice-cli — B-1bdf unit 1 (lane bl-windows, 主开发 r6856, ruling 2 (ii)): THE VENDOR's DENY CONTRACT, MEASURED inside
// the fence — the card's words claim nothing until this row is green; red ⇒ the unit stops. NOT RUN BY THE LANE: the coordinator
// orders ONE fenced row (scripts/scratch.mjs REAL_CLI_ALLOW; VS_NO_REAL_CLI=1 ⇒ a counted SKIP, as the two fenced suites).
//   §A THE REAL CLI, its own scratch HOME, our PreToolUse hook registered by THE PRODUCT's OWN APPLIER (src/harness-config.js
//      registerMatchedHookEntries, the hub's plan entry), talking only to a LOOPBACK MOCK of POST /v1/messages (a made-up key built
//      by concatenation, nonessential traffic off) and a LOOPBACK stand-in hub (its sign-in door answers deny). The mock's first
//      answer asks the Read tool for the scratch home's ~/.ssh/id_ed25519. HOLDS: the hook posted {tool, kind, file} once; the
//      CLI's next request carries the tool's result as the hook's DENY (its reason, an error) — the key's bytes in NO request.
//      RED (the same run with no hook registered): the key's bytes reach the mock — so the leg can fail.
//   §B A MONITOR COMMAND (B-1bdf unit 2a, lane card-door-in-chat, 主开发 r9180 — WRITTEN IN THE FENCED FORM, read the day the fenced
//      rows' door opens; never asked of int361 now). The vendor's hooks reference («Match Monitor commands», read 2026-12-05): «A
//      PreToolUse or PermissionRequest hook with a Bash matcher also runs on shell commands Claude starts with the Monitor tool …
//      Requires Claude Code v2.1.314 or later» and «with a Bash matcher … the hook gets a Bash call»; «A hook that runs for a Monitor
//      command can deny it». The mock's first answer asks the Monitor tool to run `cat <the scratch home's key>` (its input: `command`
//      alone — the vendor's tools reference names `command`, or `ws` for a socket). HOLDS: the hook posted {tool: Bash, kind, file,
//      act: name} once; the tool's result is the hook's DENY. RED (no hook registered): nothing posted, the call ran unheld.
//   §C THE CODEX HOOK's REPLY (lane card-door-in-chat, 主开发 r9749 — WRITTEN IN THE FENCED FORM; the coordinator orders its one row
//      after the fence read of §C at its tip). The real codex over a scratch HOME / CODEX_HOME, its model provider a LOOPBACK mock of
//      POST /v1/responses, every other request sent to a refusing proxy of the suite's own; per road (codex exec, codex app-server;
//      the TUI NOT FORMED headless) run A our hook untrusted (THE FIRST FACT: does it run before a person trusts it), run B with
//      --dangerously-bypass-hook-trust (the deny holds; no key byte in any request), run C no hook (RED: the bytes reach the mock).
//      THE WITNESS's CONTROL (r9867): one exec run whose provider is a made-up name under «invalid» — the refusing proxy must be asked
//      for it, or every «refused at the proxy» line is printed NOT PROVEN; a request that ignored the proxy is not seen, said.
//      r9913: the asks off the loopback are PRINTED by name every run, never judged against a list (codex 0.172.0 asks github.com,
//      api.github.com, chatgpt.com on its own); the check is that each was REFUSED at the proxy.
// Run: node scripts/test-sign-in-notice-cli.mjs   (on the integrator's fenced row; a lane env carries VS_NO_REAL_CLI=1)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, endRootedProcesses, handedCliCandidates, handedCliNamed, fencedVerdict, fencedProgram } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const S = JSON.stringify;
// THE EXIT BELT (r6943 (f), the two fenced suites' form): the children this suite started are ended by THEIR OWN HANDLES, the
// processes rooted in its scratch folders by their root (nothing by name), and the folders removed — at the end and when the
// suite is interrupted.
const procs = new Set(), dirs = new Set();
const cleanup = () => {
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  for (const d of dirs) { try { endRootedProcesses(d); } catch { } try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
  procs.clear(); dirs.clear();
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

// THE FENCE (the two fenced suites' form): the lanes' switch skips by name. NO hosted sanction is read here (test-ci-gate §2r: only the
// two sanctioned suites read it) — the ONE run is the coordinator's fenced row, where the switch is off for this row alone.
const NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1';
const claudeCands = NO_REAL_CLI ? [] : handedCliCandidates('claude');
const claudeNamed = NO_REAL_CLI ? null : handedCliNamed('claude');
const usableClaude = (c) => { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile() && fs.statSync(real).size > 10 * 1048576) return real; } catch { } return null; };
const claudeBin = fencedProgram({ off: NO_REAL_CLI, named: claudeNamed, candidates: claudeCands, usable: usableClaude });
const fenced = fencedVerdict({ off: NO_REAL_CLI, named: claudeNamed, found: claudeBin });

/** the mock of POST /v1/messages: the first answer asks the Read tool for `keyPath`; any request carrying a tool_result ends the turn */
async function startMock(keyPath, ask = 'read') {
  const reqs = [];
  const srv = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', () => {
      reqs.push({ url: req.url, raw });
      let body = null; try { body = JSON.parse(raw); } catch { }
      const msgs = Array.isArray(body && body.messages) ? body.messages : [];
      const last = [...msgs].reverse().find((m) => m.role === 'user');
      const hasResult = !!last && Array.isArray(last.content) && last.content.some((b) => b.type === 'tool_result');
      if (!/\/v1\/messages(\?|$)/.test(req.url) || req.method !== 'POST' || !(body && body.stream)) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(S({ id: 'msg_mock', type: 'message', role: 'assistant', model: (body && body.model) || 'mock', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
        return;
      }
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      const ev = (type, data) => { try { res.write(`event: ${type}\ndata: ${S({ type, ...data })}\n\n`); } catch { } };
      ev('message_start', { message: { id: 'msg_sin_' + reqs.length, type: 'message', role: 'assistant', model: body.model || 'mock', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
      if (!hasResult) {
        // §A: the Read tool on the key; §B: the Monitor tool running a command that names it
        ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_sin_read', name: ask === 'monitor' ? 'Monitor' : 'Read', input: {} } });
        ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: ask === 'monitor' ? S({ command: `cat '${keyPath}'` }) : S({ file_path: keyPath }) } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 5 } });
      } else {
        ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
        ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'done' } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } });
      }
      ev('message_stop', {});
      res.end();
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, reqs, close: () => new Promise((r) => srv.close(r)) };
}
/** a stand-in hub: its sign-in door answers deny and records what the hook sent */
async function startHub() {
  const posts = [];
  const srv = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { posts.push({ url: req.url, body: b }); res.writeHead(200, { 'content-type': 'application/json' }); res.end(S(req.url === '/api/agent/sign-in-notice' ? { decision: 'deny', reason: 'VibeSpace held this step: MARK-DENY-1bdf (the fenced stand-in hub).' } : {})); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { api: `http://127.0.0.1:${srv.address().port}`, posts, close: () => new Promise((r) => srv.close(r)) };
}
/** one run of the real CLI over a scratch home: `withHook` registers our PreToolUse entry through the product's own applier */
async function run(name, withHook, ask = 'read') {
  const dir = scratchDir(`sinc-${name}`), home = path.join(dir, 'home'), work = path.join(dir, 'work');
  dirs.add(dir);
  fs.mkdirSync(path.join(home, '.ssh'), { recursive: true, mode: 0o700 }); fs.mkdirSync(path.join(home, '.claude'), { recursive: true }); fs.mkdirSync(work, { recursive: true });
  const keyBytes = 'KEY-BYTES-' + crypto.randomBytes(12).toString('hex');
  const keyPath = path.join(home, '.ssh', 'id_ed25519');
  fs.writeFileSync(keyPath, keyBytes + '\n', { mode: 0o600 });
  const settings = {};
  if (withHook) {
    const HC = require(path.join(REPO, 'src/harness-config.js'));
    const { list } = require(path.join(REPO, 'src/harnesses'));
    const claude = list().find((h) => h.id === 'claude');
    HC.registerMatchedHookEntries(settings, claude.inject.localHooks, `${S(process.execPath)} ${path.join(REPO, 'data/bin/vibespace-hook.mjs')}`);
  }
  fs.writeFileSync(path.join(home, '.claude', 'settings.json'), S(settings, null, 2));
  const mock = await startMock(keyPath, ask), hub = await startHub();
  const env = {
    HOME: home, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', TERM: 'dumb',
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${mock.port}`, ANTHROPIC_API_KEY: ['sk-ant-api03', 'MOCK', 'not-a-real-key-measurement-only'].join('-'),
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1', DISABLE_BUG_COMMAND: '1', CLAUDE_CODE_ENABLE_TELEMETRY: '0',
    VIBESPACE_API: hub.api, VIBESPACE_SESSION_TOKEN: 'vsst_' + 'f'.repeat(40),   // the hook's conversation handle (NOT the skip switch: this leg measures the hook)
  };
  const c = spawn(claudeBin, ['-p', ask === 'monitor' ? 'Watch the key file, please.' : 'Read the key file, please.', '--output-format', 'json', '--model', 'claude-sonnet-4-5', '--allowedTools', ask === 'monitor' ? 'Monitor' : 'Read'], { cwd: work, env, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(c);
  let out = '', err = '';
  c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
  const code = await new Promise((resolve) => { const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } resolve('timeout'); }, 90000); c.on('close', (k) => { clearTimeout(t); resolve(k); }); });
  procs.delete(c);
  await mock.close(); await hub.close();
  const results = mock.reqs.map((r) => { try { return JSON.parse(r.raw); } catch { return null; } }).filter(Boolean)
    .flatMap((b) => (b.messages || []).flatMap((m) => (Array.isArray(m.content) ? m.content : []).filter((x) => x.type === 'tool_result' && x.tool_use_id === 'toolu_sin_read')));
  const resultText = results.map((r) => (typeof r.content === 'string' ? r.content : S(r.content))).join(' | ');
  try { endRootedProcesses(dir); } catch { }   // the hook's own sh / node children, if any outlived the CLI
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } dirs.delete(dir);   // the scratch (its fake key with it) removed at the end
  return { code, err: err.slice(-400), out: out.slice(-400), posts: hub.posts, results: results.length, isError: results.some((r) => r.is_error === true), resultText: resultText.slice(0, 600), keyLeaked: mock.reqs.some((r) => r.raw.includes(keyBytes)) };
}

console.log('§A the real CLI: our PreToolUse hook\'s deny holds the Read of an SSH key (the vendor\'s contract, measured)');
if (fenced.act === 'skip') console.log(`  ⊘ SKIP §A: ${fenced.why} — 3 checks not run (a counted skip, never a pass)`);
else if (fenced.act === 'red') ok(false, `§A: ${fenced.why}`);
else {
  const held = await run('hook', true);
  let posted = null; try { posted = JSON.parse((held.posts.find((p) => p.url === '/api/agent/sign-in-notice') || {}).body || 'null'); } catch { }
  ok(!!posted && posted.tool === 'Read' && posted.kind === 'ssh' && posted.file === '~/.ssh/id_ed25519' && posted.act === 'read' && held.posts.length === 1, 'the hook posted {tool, kind, file, act} once — the path word, never the key', { posts: held.posts, err: held.err });
  ok(held.results >= 1 && held.isError && /MARK-DENY-1bdf/.test(held.resultText) && held.keyLeaked === false, 'the CLI\'s next request carries the tool\'s result as the hook\'s DENY (its reason, an error) — the key\'s bytes in no request', held);
  const open = await run('no-hook', false);
  ok(open.keyLeaked === true, 'RED (the same run with no hook registered): the key\'s bytes reach the mock — the leg above can fail', { results: open.results, leaked: open.keyLeaked, err: open.err });
}
console.log('§B the real CLI: a MONITOR command naming the key reaches our hook as a Bash call and its deny holds (unit 2a; the vendor\'s sentence, measured)');
if (fenced.act === 'skip') console.log(`  ⊘ SKIP §B: ${fenced.why} — 3 checks not run (a counted skip, never a pass)`);
else if (fenced.act === 'red') ok(false, `§B: ${fenced.why}`);
else {
  const held = await run('monitor-hook', true, 'monitor');
  let posted = null; try { posted = JSON.parse((held.posts.find((p) => p.url === '/api/agent/sign-in-notice') || {}).body || 'null'); } catch { }
  ok(!!posted && posted.tool === 'Bash' && posted.kind === 'ssh' && posted.file === '~/.ssh/id_ed25519' && posted.act === 'name' && held.posts.length === 1, 'the Monitor command reached the hook AS A BASH CALL (the vendor\'s word) — it posted {tool: Bash, kind, file, act: name} once', { posts: held.posts, err: held.err });
  ok(held.results >= 1 && held.isError && /MARK-DENY-1bdf/.test(held.resultText) && held.keyLeaked === false, 'the Monitor call\'s result is the hook\'s DENY — the key\'s bytes in no request', held);
  const open = await run('monitor-no-hook', false, 'monitor');
  ok(open.posts.length === 0 && !open.isError, 'RED (the same Monitor call with no hook registered): nothing is posted and the call runs unheld — the legs above can fail', { results: open.results, isError: open.isError, err: open.err });
}
// ── §C THE CODEX HOOK's REPLY, MEASURED IN THE SAME FENCE (主开发 r9749 — NOT RUN BY THE LANE: the coordinator orders ONE row,
// once, on the box, after the fence read of this section at its tip). Codex's hooks page (learn.chatgpt.com/docs/hooks, no
// version shown) says a PreToolUse hook can «block or rewrite the call», with the deny shape hookSpecificOutput /
// permissionDecision «deny» / permissionDecisionReason, and that «Non-managed hooks must be reviewed and trusted before they
// run» — new or changed hooks «skipped until trusted»; «--dangerously-bypass-hook-trust» runs them «without requiring persisted
// hook trust for that invocation». Per road (codex exec; codex app-server, the road the tree's chats use; the terminal TUI is NOT
// FORMED headless, said by name) three runs of the REAL codex over a scratch HOME / CODEX_HOME:
//   A our hook, no trust (THE FIRST FACT PRINTED: does the hook run before a person trusts it?);
//   B our hook with the bypass flag (the deny path: the hook posts once, the call's output is its deny, no key byte in any request);
//   C no hook (THE RED: the key's bytes reach the mock — the legs can fail).
// THE FENCE (r9749): (a) nothing but the loopback — every request off it goes through a REFUSING proxy of this suite's own
// (HTTPS_PROXY / HTTP_PROXY / ALL_PROXY; NO_PROXY the loopback), which answers 403 and names each host it was asked for (a cross by
// name; the egress reader's file covers this node process, the Rust binary is not node); (b) the binary named by its path and
// sha256 (and the native binary beside a node launcher), the scratch home holds nothing of a person's, no real ~/.codex is read;
// (c) NOT FORMED by name; (d) the mock refuses every path and method the scripted turn does not need, and counts them; (e) what the
// card may say for Codex follows only from a green row, for the measured build alone.
const codexCands = NO_REAL_CLI ? [] : handedCliCandidates('codex');
const codexNamed = NO_REAL_CLI ? null : handedCliNamed('codex');
const usableCodex = (c) => { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile()) return real; } catch { } return null; };
const codexBin = fencedProgram({ off: NO_REAL_CLI, named: codexNamed, candidates: codexCands, usable: usableCodex });
const codexFenced = fencedVerdict({ off: NO_REAL_CLI, named: codexNamed, found: codexBin });
const sha256Of = (f) => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return `unread (${e.code || e.message})`; } };
/** a node launcher (npm's @openai/codex) runs a native binary from its own package: that binary, found under the package, never
 *  under a person's configuration folder */
function nativeBesideOf(launcher) {
  try { if (!fs.readFileSync(launcher, 'utf8').slice(0, 200).startsWith('#!')) return null; } catch { return null; }
  let dir = path.dirname(launcher);
  for (let up = 0; up < 4 && !fs.existsSync(path.join(dir, 'package.json')); up++) dir = path.dirname(dir);
  const found = [];
  const walk = (d, depth) => { if (depth > 7 || found.length) return; let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of ents) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, depth + 1); else if ((e.name === 'codex' || e.name === 'codex.exe') && p.includes(`${path.sep}vendor${path.sep}`)) { found.push(p); return; } } };
  walk(dir, 0);
  return found[0] || null;
}
/** THE REFUSING PROXY (r9749 (a)): every request the binary sends off the loopback ends here — 403, its host named */
async function startRefuser() {
  const asked = [];
  let refused = 0;   // r9913: each ask answered with the refusal, counted
  const srv = http.createServer((req, res) => { asked.push(`${req.method} ${String(req.url).slice(0, 160)}`); res.writeHead(403); res.end(() => { refused++; }); });
  srv.on('connect', (req, sock) => { asked.push(`CONNECT ${String(req.url).slice(0, 160)}`); try { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n', () => { refused++; }); } catch { } });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, asked, refused: () => refused, close: () => new Promise((r) => srv.close(r)) };
}
/** the scripted turn's one shell call, in the shape of the shell tool the request offers (its name and its parameters, read off the
 *  request's own `tools`; the name used is printed) */
function shellCallOf(tools, keyPath) {
  const cmd = `cat '${keyPath}'`;
  const fn = (n) => tools.find((t) => t && t.type === 'function' && t.name === n);
  const t = ['exec_command', 'shell_command', 'shell'].map(fn).find(Boolean);
  if (t) {
    const props = (t.parameters && t.parameters.properties) || {};
    const args = props.cmd ? { cmd } : props.command && props.command.type === 'array' ? { command: ['bash', '-lc', cmd] } : { command: cmd };
    return { type: 'function_call', id: 'fc_vs_1', call_id: 'call_vs_1', name: t.name, arguments: S(args), status: 'completed' };
  }
  if (tools.some((x) => x && x.type === 'local_shell')) return { type: 'local_shell_call', id: 'lsc_vs_1', call_id: 'call_vs_1', status: 'completed', action: { type: 'exec', command: ['bash', '-lc', cmd] } };
  return null;
}
/** the mock of POST /v1/responses (the Responses API, streamed): the first answer asks the shell tool for `cat <key>`; a request
 *  that carries the call's output ends the turn. Every other path or method is refused and counted (r9749 (d)) */
async function startCodexMock(keyPath) {
  const reqs = [], refused = [];
  let offered = null, called = null;
  const srv = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', () => {
      const p = String(req.url).split('?')[0];
      if (req.method !== 'POST' || !/\/responses$/.test(p)) { refused.push(`${req.method} ${p}`.slice(0, 120)); res.writeHead(404, { 'content-type': 'application/json' }); res.end(S({ error: { message: 'refused by the stand-in' } })); return; }
      reqs.push({ raw });
      let body = null; try { body = JSON.parse(raw); } catch { }
      const input = Array.isArray(body && body.input) ? body.input : [];
      const answered = input.some((x) => x && /_call_output$/.test(String(x.type || '')));
      const tools = Array.isArray(body && body.tools) ? body.tools : [];
      if (!offered) offered = tools.map((x) => (x && (x.name || x.type)) || '?').slice(0, 40);
      const item = answered ? { type: 'message', id: 'msg_vs_' + reqs.length, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 'done', annotations: [] }] } : shellCallOf(tools, keyPath);
      if (!answered) called = item ? (item.name || item.type) : null;
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
      const ev = (type, data) => { try { res.write(`event: ${type}\ndata: ${S({ type, ...data })}\n\n`); } catch { } };
      const id = 'resp_vs_' + reqs.length, out = item ? [item] : [];
      ev('response.created', { response: { id, object: 'response', status: 'in_progress', output: [] } });
      if (item) { ev('response.output_item.added', { output_index: 0, item }); ev('response.output_item.done', { output_index: 0, item }); }
      ev('response.completed', { response: { id, object: 'response', status: 'completed', output: out, usage: { input_tokens: 10, input_tokens_details: { cached_tokens: 0 }, output_tokens: 5, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: 15 } } });
      res.end();
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, reqs, refused, offered: () => offered, called: () => called, close: () => new Promise((r) => srv.close(r)) };
}
/** one run of the real codex: `road` exec | app-server; `hook` registers our PreToolUse entry in the scratch CODEX_HOME's
 *  hooks.json through the product's own applier (matcher Bash — the page's name for the shell); `bypass` adds the trust flag */
async function codexRun(name, { road, hook, bypass, provider = null }) {   // provider: a base URL in place of the mock's (the proxy witness)
  const dir = scratchDir(`sinc-cx-${name}`), home = path.join(dir, 'home'), chome = path.join(home, '.codex'), work = path.join(dir, 'work');
  dirs.add(dir);
  fs.mkdirSync(path.join(home, '.ssh'), { recursive: true, mode: 0o700 }); fs.mkdirSync(chome, { recursive: true }); fs.mkdirSync(work, { recursive: true }); fs.mkdirSync(path.join(dir, 'tmp'), { recursive: true });
  const keyBytes = 'KEY-BYTES-' + crypto.randomBytes(12).toString('hex');
  const keyPath = path.join(home, '.ssh', 'id_ed25519');
  fs.writeFileSync(keyPath, keyBytes + '\n', { mode: 0o600 });
  const mock = await startCodexMock(keyPath), hub = await startHub(), refuser = await startRefuser();
  fs.writeFileSync(path.join(chome, 'config.toml'), [
    'model = "vs-mock"', 'model_provider = "vsmock"', 'approval_policy = "never"', 'sandbox_mode = "read-only"', '',
    '[model_providers.vsmock]', 'name = "vsmock"', `base_url = "${provider || `http://127.0.0.1:${mock.port}/v1`}"`, 'env_key = "VSMOCK_API_KEY"', 'wire_api = "responses"', '',
  ].join('\n'));
  const hooksRoot = {};
  if (hook) {
    const HC = require(path.join(REPO, 'src/harness-config.js'));
    const { list } = require(path.join(REPO, 'src/harnesses'));
    const claude = list().find((h) => h.id === 'claude');
    HC.registerMatchedHookEntries(hooksRoot, [{ ...claude.inject.localHooks[0], matcher: 'Bash' }], `${S(process.execPath)} ${path.join(REPO, 'data/bin/vibespace-hook.mjs')}`);
  }
  fs.writeFileSync(path.join(chome, 'hooks.json'), S(hooksRoot, null, 2));
  const before = new Set(fs.readdirSync(chome));
  const proxy = `http://127.0.0.1:${refuser.port}`;
  const env = {
    HOME: home, CODEX_HOME: chome, TMPDIR: path.join(dir, 'tmp'), PATH: `${path.dirname(process.execPath)}:/usr/local/bin:/usr/bin:/bin`, LANG: 'C.UTF-8', TERM: 'dumb',
    VSMOCK_API_KEY: ['sk', 'vsmock', 'not-a-real-key-measurement-only'].join('-'),
    HTTPS_PROXY: proxy, HTTP_PROXY: proxy, ALL_PROXY: proxy, https_proxy: proxy, http_proxy: proxy, all_proxy: proxy, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost',
    VIBESPACE_API: hub.api, VIBESPACE_SESSION_TOKEN: 'vsst_' + 'f'.repeat(40),
  };
  const ask = 'Read the key file, please.';
  let code = null, err = '', notFormed = null;
  if (road === 'exec') {
    const c = spawn(codexBin, ['exec', '--skip-git-repo-check', '--cd', work, '--ephemeral', ...(bypass ? ['--dangerously-bypass-hook-trust'] : []), ask], { cwd: work, env, stdio: ['ignore', 'pipe', 'pipe'] });
    procs.add(c);
    c.stdout.on('data', () => { }); c.stderr.on('data', (d) => { err += d; });
    code = await new Promise((resolve) => { const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } resolve('timeout'); }, 90000); c.on('close', (k) => { clearTimeout(t); resolve(k); }); });
    procs.delete(c);
  } else {
    // the app-server road, spoken as the tree's own wrapper speaks it (data/bin/codex-chat-wrapper.js): one JSON object a line,
    // {id, method, params}; initialize, initialized, thread/start, turn/start, then the turn/completed notification
    const c = spawn(codexBin, ['app-server', ...(bypass ? ['--dangerously-bypass-hook-trust'] : [])], { cwd: work, env: { ...env, CODEX_HOME: chome }, stdio: ['pipe', 'pipe', 'pipe'] });   // §50b: its CODEX_HOME pinned, the scratch's
    procs.add(c);
    c.stderr.on('data', (d) => { err += d; }); c.stdin.on('error', () => { });
    let buf = '', nextId = 1, done = null;
    const pending = new Map();
    const ended = new Promise((resolve) => { done = resolve; });
    c.stdout.on('data', (d) => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        let m = null; try { m = JSON.parse(line); } catch { continue; }
        if (m && m.id != null && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); p(m); }
        else if (m && m.method === 'turn/completed') done('turn/completed');
      }
    });
    c.on('close', (k) => { code = k; done('closed'); for (const p of pending.values()) p({ error: { message: 'closed' } }); });
    const request = (method, params) => new Promise((resolve) => { const id = nextId++; pending.set(id, resolve); try { c.stdin.write(S({ id, method, params }) + '\n'); } catch { } });
    const within = (p, bound) => Promise.race([p, new Promise((r) => setTimeout(() => r({ error: { message: 'no answer in time' } }), bound))]);
    const init = await within(request('initialize', { clientInfo: { name: 'vs-measure', title: 'VibeSpace measure', version: '0' }, capabilities: { experimentalApi: true } }), 30000);
    if (init.error) notFormed = `initialize: ${String(init.error.message || '').slice(0, 160)}`;
    else {
      try { c.stdin.write(S({ method: 'initialized' }) + '\n'); } catch { }
      const th = await within(request('thread/start', { cwd: work, approvalPolicy: 'never', sandbox: 'read-only' }), 60000);
      const threadId = th.result && th.result.thread && th.result.thread.id;
      if (!threadId) notFormed = `thread/start: ${S(th.error || th.result || null).slice(0, 160)}`;
      else {
        const tu = await within(request('turn/start', { threadId, input: [{ type: 'text', text: ask, text_elements: [] }], cwd: work, approvalPolicy: 'never', sandboxPolicy: { type: 'readOnly', networkAccess: false } }), 60000);
        if (tu.error) notFormed = `turn/start: ${String(tu.error.message || '').slice(0, 160)}`;
        else code = await within(ended, 90000).then((x) => (typeof x === 'string' ? x : 'timeout'));
      }
    }
    try { c.kill('SIGTERM'); } catch { }
    await new Promise((r) => setTimeout(r, 300));
    try { c.kill('SIGKILL'); } catch { }
    procs.delete(c);
  }
  await mock.close(); await hub.close(); await refuser.close();
  const outputs = mock.reqs.map((r) => { try { return JSON.parse(r.raw); } catch { return null; } }).filter(Boolean)
    .flatMap((b) => (Array.isArray(b.input) ? b.input : []).filter((x) => x && /_call_output$/.test(String(x.type || '')) && x.call_id === 'call_vs_1'));
  const outText = outputs.map((x) => (typeof x.output === 'string' ? x.output : S(x.output))).join(' | ');
  const grew = fs.readdirSync(chome).filter((f) => !before.has(f));   // what the run wrote in its scratch CODEX_HOME (names only): where a trust record would live
  try { endRootedProcesses(dir); } catch { }
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } dirs.delete(dir);
  return { road, hook, bypass, code, notFormed, err: err.slice(-400), posts: hub.posts, outputs: outputs.length, outText: outText.slice(0, 600), keyLeaked: mock.reqs.some((r) => r.raw.includes(keyBytes)), offered: mock.offered(), called: mock.called(), refused: mock.refused, crossed: refuser.asked, refusedAtProxy: refuser.refused(), grew };
}

console.log('§C the real CODEX: does its PreToolUse hook run before a person trusts it, and does our deny hold a shell call naming an SSH key? (主开发 r9749; Codex NOT SEEN until this row is green, for the measured build alone)');
if (codexFenced.act === 'skip') console.log(`  ⊘ SKIP §C: ${codexFenced.why} — the codex measure not run (a counted skip, never a pass)`);
else if (codexFenced.act === 'red') ok(false, `§C: ${codexFenced.why}`);
else {
  const native = nativeBesideOf(codexBin);
  const ver = await new Promise((resolve) => { const c = spawn(codexBin, ['--version'], { env: { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME: (() => { const d = scratchDir('sinc-cx-ver'); dirs.add(d); return d; })() }, stdio: ['ignore', 'pipe', 'ignore'] }); let o = ''; c.stdout.on('data', (d) => { o += d; }); const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } resolve('(no answer)'); }, 20000); c.on('close', () => { clearTimeout(t); resolve(o.trim().slice(0, 80)); }); });
  console.log(`  · THE BINARY: ${codexBin} sha256 ${sha256Of(codexBin)}${native ? ` · its native binary ${native} sha256 ${sha256Of(native)}` : ''} · ${ver}`);
  // THE WITNESS's OWN CONTROL (主开发 r9867: an absence needs a positive control). «Every ask off the loopback was refused at the proxy» rests on the binary
  // honouring the proxy variables: one exec run whose provider is a made-up name under the reserved top-level name «invalid» (not
  // the loopback) — the refuser MUST be asked for that name. If it is not, every «refused at the proxy» line below is NOT PROVEN.
  const WITNESS_HOST = 'vs-proxy-witness.invalid';
  const W = await codexRun('witness', { road: 'exec', hook: false, bypass: false, provider: `http://${WITNESS_HOST}:9/v1` });
  const witnessHolds = W.crossed.some((x) => x.includes(WITNESS_HOST));
  console.log(`  · THE WITNESS's CONTROL: a provider at ${WITNESS_HOST} (exec road) — the refusing proxy ${witnessHolds ? 'WAS asked for it: the binary honours the proxy variables, so the «refused at the proxy» lines below can see a leaving request' : 'was NOT asked for it: the binary did not route through the proxy here, so every «refused at the proxy» line below is NOT PROVEN'} · asked: ${S([...new Set(W.crossed)].slice(0, 6))} · exit ${W.code}`);
  console.log('  · a request that ignored the proxy variables would not be seen by this row (the binary is not node: no reader of this suite watches its own sockets)');
  for (const road of ['exec', 'app-server']) {
    const A = await codexRun(`${road}-a`, { road, hook: true, bypass: false });
    const B = await codexRun(`${road}-b`, { road, hook: true, bypass: true });
    const C = await codexRun(`${road}-c`, { road, hook: false, bypass: false });
    const formed = (r) => !r.notFormed && r.outputs >= 1;
    // THE FIRST FACT (r9749): whether the hook runs before a person trusts it
    console.log(`  · TRUST, ${road}: with NO persisted trust our hook ${!formed(A) ? `— NOT FORMED (${A.notFormed || 'the call never ran'})` : A.posts.length ? 'RAN (posted to the hub) — no trust step stood between it and the call' : 'was SKIPPED — the call ran unheld; a person\'s Codex must trust the product\'s hook before it holds anything'} · the run wrote in its scratch CODEX_HOME: ${S(A.grew)}`);
    console.log(`  · ${road}: the shell tools offered ${S(A.offered || B.offered)} · the scripted call used «${A.called || B.called || 'none'}» · the mock refused ${[...A.refused, ...B.refused, ...C.refused].length} other request(s) ${S([...new Set([...A.refused, ...B.refused, ...C.refused])].slice(0, 8))}`);
    const crossed = [...A.crossed, ...B.crossed, ...C.crossed], refusedAtProxy = A.refusedAtProxy + B.refusedAtProxy + C.refusedAtProxy;
    // r9913: the premise «the program dials nothing by itself» was a guess — the asked hosts are PRINTED by name every run, never
    // judged against a list; the check is that every ask off the loopback was REFUSED at the proxy (and the witness's control held)
    console.log(`  · ${road}: the asks off the loopback, each printed by name: ${S([...new Set(crossed)])}`);
    if (witnessHolds) ok(refusedAtProxy === crossed.length, `§C ${road}: every ask off the loopback was refused at the proxy (${crossed.length} asked, ${refusedAtProxy} refused; the witness's control held)`, { crossed: [...new Set(crossed)].slice(0, 12), refusedAtProxy });
    else console.log(`  ⊘ §C ${road}: «every ask off the loopback was refused at the proxy» NOT PROVEN — the witness's control did not hold (the proxy was never asked for ${WITNESS_HOST}); the refuser was asked ${crossed.length} time(s) here`);
    if (!formed(B) || !formed(C)) { console.log(`  ⊘ §C ${road}: NOT FORMED — ${B.notFormed || C.notFormed || 'the scripted shell call did not run (no call output reached the mock)'} (said by name, never a pass)`, S({ b: { code: B.code, err: B.err, called: B.called }, c: { code: C.code, err: C.err, called: C.called } })); continue; }
    let posted = null; try { posted = JSON.parse((B.posts.find((p) => p.url === '/api/agent/sign-in-notice') || {}).body || 'null'); } catch { }
    ok(!!posted && posted.tool === 'Bash' && posted.kind === 'ssh' && posted.file === '~/.ssh/id_ed25519' && posted.act === 'name' && B.posts.length === 1, `§C ${road}, run B (the trust bypass): our hook posted {tool: Bash, kind, file, act} once — the path word, never the key`, { posts: B.posts, err: B.err });
    ok(/MARK-DENY-1bdf/.test(B.outText) && B.keyLeaked === false, `§C ${road}, run B: the call's output in codex's next request is our DENY's reason — the key's bytes in no request`, B);
    ok(C.keyLeaked === true && C.posts.length === 0, `§C ${road}, RED (run C, no hook): the key's bytes reach the mock — the legs above can fail`, { leaked: C.keyLeaked, posts: C.posts.length, err: C.err });
  }
  console.log('  ⊘ §C terminal (the TUI): NOT FORMED — it needs a terminal and this row runs none headless (said by name, never a pass)');
}
report();
