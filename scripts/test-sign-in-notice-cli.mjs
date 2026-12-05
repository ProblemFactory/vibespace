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
report();
