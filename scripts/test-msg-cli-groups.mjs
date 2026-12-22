#!/usr/bin/env node
// THE AGENT GROUPS CLI (docs/design-communication-panel.zh.md §22.5, chunk
// g2; gate row `test-msg-cli-groups`, fast). The model + engine are gated by
// test-channel-groups; THIS suite gates what an agent types and reads:
//
//   §1 data/bin/vibespace-msg against a STUB server (a free port, owned by
//      this process): every verb's request (method, path, body/query, the
//      bearer), THE WAKE ECHO ("woke N agents = N billed turns" — said even
//      when N is 0), a typed refusal printed with its code + candidates +
//      remedy and exit 1, 2 outside a session, 3 when the server is gone,
//      and the JOB fence: under VIBESPACE_JOB_TOKEN a membership verb is
//      refused LOCALLY and no request leaves (control: the same command with
//      a session token DOES reach the stub).
//   §2 the ROUTES over the REAL groups engine + REAL channel store + REAL
//      delivery ladder with a recording authorizer (setupAgentRoutes on a
//      fake app): a member name two reachable sessions share is refused
//      `ambiguous` WITH both conversation ids and writes nothing (control: a
//      unique name creates + wakes once, reason peer-message); an ambiguous
//      GROUP name never falls through to a session lookup; a jbt_ token may
//      list / read / post into an EXISTING group or pair but `group create`
//      and a first `send <agent>` answer `job-token` and create nothing
//      (control: the owner conversation's own session token makes the pair).
//   §3 the words: the manual's Groups section, the docs index line, and the
//      ONE groups pointer line in the Reporting-back teaching — present,
//      ≤ 300 B, and a patched copy without it is caught by the same judge.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const CLI = path.join(REPO, 'data/bin/vibespace-msg');
const ROOT = scratch('msg-cli-groups');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });

console.log('§1 the CLI against a stub server');
ok(gateOf(fs.existsSync(CLI)) && (fs.statSync(CLI).mode & 0o111) !== 0, 'data/bin/vibespace-msg exists and is executable');
ok(verdictOf(require(path.join(REPO, 'src/hosts.js')).HostManager.AGENT_TOOLS.includes('vibespace-msg')), 'it is in HostManager.AGENT_TOOLS (ships to remote hosts)');
{
  const src = fs.readFileSync(CLI, 'utf-8').replace(/^\s*\/\/.*$/gm, '');
  const reqs = [...src.matchAll(/require\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]);
  // lane worker-dispatch: `dispatch --file` reads the brief with node's own fs — a BUILTIN needs no checkout; anything else does
  // lane cli-one-text-arg: …and the ONE-text rule the four free-text CLIs share — src/agent-cli-text.js in a checkout, its
  // boot-time copy ./agent-cli-text.js beside the CLI on a host (it ships in AGENT_TOOLS; PURE: it requires nothing itself)
  // lane cli-call-timeouts: …and THE ONE CALL every agent CLI makes to its hub (src/cli-call.js / its boot-time copy ./cli-call.js; node builtins only)
  const RULE = new Set(['../../src/agent-cli-text.js', './agent-cli-text.js', '../../src/cli-call.js', './cli-call.js']);
  const deps = reqs.filter((r) => !require('node:module').isBuiltin(r) && !RULE.has(r));
  ok(deps.length === 0 && verdictOf(reqs.every((r) => r.startsWith('node:') || RULE.has(r))), 'it is dependency-free — node builtins only, spelled node:* (a host has no checkout) — but for the ONE-text rule it ships with', reqs.join(','));
  ok(gateOf(require(path.join(REPO, 'src/hosts.js')).HostManager.AGENT_TOOLS.includes('agent-cli-text.js')) && !/require\(/.test(fs.readFileSync(path.join(REPO, 'src/agent-cli-text.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'the ONE-text rule it requires ships beside it (AGENT_TOOLS) and requires nothing itself');
}

const seen = [];
let override = null;   // (method, path) => {status, body} | null
const REPLIES = {
  'POST /api/agent/msg/group': (b) => ({
    ok: true, op: b.op,
    group: { id: 'g-0000abcd', name: b.op === 'rename' ? b.name : 'api', archived: b.op === 'archive', members: [{ name: 'alpha' }, { name: 'beta' }, { name: 'gamma' }] },
    added: b.op === 'invite' ? ['delta'] : null, already: b.op === 'invite' ? ['beta'] : null,
    woke: b.quiet ? [] : (b.op === 'create' ? ['beta', 'gamma'] : b.op === 'invite' ? ['delta'] : []),
    refused: [], quiet: !!b.quiet, archived: false, noop: null, notify: b.notify || null,
  }),
  'POST /api/agent/msg/send': (b) => (b.wake
    ? { posted: true, group: { id: 'g-0000abcd', name: 'api', pair: false }, pairCreated: false, woke: ['beta', 'gamma'], refused: [], nextTurn: [] }
    : { posted: true, group: { id: 'g-0000ffff', name: 'alpha & beta', pair: true }, pairCreated: true, woke: [], refused: [], nextTurn: ['beta'] }),
  // lane group-pending: `delivery` = where each message stands (one row per recipient); an older server sends none
  'GET /api/agent/msg/read': () => ({ ok: true, group: { id: 'g-0000abcd', name: 'api' }, records: [
    { at: 7, from: 'alpha', kind: 'message', text: 'hello', delivery: [{ member: 'cid-b', name: 'beta', state: 'waiting', at: null }] },
    { at: 8, from: 'beta', kind: 'message', text: 'hi', delivery: [{ member: 'cid-a', name: 'alpha', state: 'handed', at: Date.UTC(2026, 9, 1, 12, 41) }, { member: 'cid-c', name: 'gamma', state: 'waiting', at: null }, { member: 'cid-d', name: 'delta', state: 'muted', at: null }, { member: 'cid-e', name: 'eps', state: 'left', at: 9 }] },
    { at: 12, from: 'alpha', kind: 'message', text: 'legacy read', delivery: [{ member: 'cid-b', name: 'beta', state: 'handed', at: null }] },
    { at: 13, from: 'alpha', kind: 'message', text: 'clocked read', delivery: [{ member: 'cid-b', name: 'beta', state: 'handed', at: Date.UTC(2026, 9, 1, 12, 41) }] },
    { at: 9, from: 'eps', kind: 'leave', text: 'eps left', delivery: null },
    { at: 10, from: 'alpha', kind: 'message', text: 'old server' },
    { at: 11, from: 'alpha', kind: 'message', text: 'nobody', delivery: [] },
  ] }),
  'GET /api/agent/msg/groups': () => ({ groups: [{ id: 'g-0000abcd', name: 'api', pair: false, archived: false, unread: 3, notify: 'mention', members: [{ name: 'alpha', notify: 'next-turn', live: true }] }] }),
  'GET /api/agent/msg/peers': () => ({ peers: [{ name: 'beta', conversationId: 'cid-b', level: 'messageable', state: 'working' }] }),
};
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const u = new URL(req.url, 'http://x');
    const b = body ? JSON.parse(body) : null;
    seen.push({ method: req.method, path: u.pathname, query: Object.fromEntries(u.searchParams), body: b, auth: req.headers.authorization || null });
    const key = req.method + ' ' + u.pathname;
    const o = override ? override(key, b) : null;
    const status = o ? o.status : REPLIES[key] ? 200 : 404;
    const out = o ? o.body : REPLIES[key] ? REPLIES[key](b || {}) : { error: 'no stub' };
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${srv.address().port}`;
// ASYNC: the stub lives in THIS process — a spawnSync would block the loop that answers it
const run = (args, env = { VIBESPACE_SESSION_TOKEN: 'vsst_cli' }, api = API) => new Promise((resolve) => {
  execFile(process.execPath, [CLI, ...args], { encoding: 'utf-8', env: { PATH: process.env.PATH, VIBESPACE_API: api, ...env }, timeout: 15000 },
    (err, stdout, stderr) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: stdout || '', err: stderr || '' }));
});
const last = () => seen[seen.length - 1];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
{
  const noEnv = spawnSync(process.execPath, [CLI, 'group', 'list'], { encoding: 'utf-8', env: { PATH: process.env.PATH }, timeout: 15000 });
  ok(noEnv.status === 2 && verdictOf(/not inside a VibeSpace session/.test(noEnv.stderr)), 'outside a session: exit 2, said');

  let r = await run(['group', 'create', 'api', 'beta', 'gamma', '--context', 'we split the API work here']);
  ok(r.code === 0 && last().method === 'POST' && last().path === '/api/agent/msg/group' && gateOf(same(last().body, { op: 'create', name: 'api', members: ['beta', 'gamma'], context: 'we split the API work here' })) && last().auth === 'Bearer vsst_cli',
    'group create <name> <member…> --context ⇒ POST /group {op, name, members, context} with the session bearer (never argv)', JSON.stringify(last()));
  ok(verdictOf(/woke 2 invitees = 2 billed turns: beta, gamma/.test(r.out)), 'THE WAKE ECHO: create says "woke 2 invitees = 2 billed turns" and names them', r.out);

  r = await run(['group', 'invite', 'g-0000abcd', 'delta', 'beta', '--context', 'you own the schema', '--quiet']);
  ok(verdictOf(same(last().body, { op: 'invite', group: 'g-0000abcd', members: ['delta', 'beta'], context: 'you own the schema', quiet: true })), 'group invite <group> <member…> --context --quiet ⇒ {op, group, members, context, quiet:true}', JSON.stringify(last().body));
  ok(gateOf(/woke 0 invitees = 0 billed turns/.test(r.out)) && gateOf(/added to "api": delta/.test(r.out)) && verdictOf(/already members \(nothing done\): beta/.test(r.out)), '--quiet says the ZERO count; a duplicate invitee is named as a no-op', r.out);
  r = await run(['group', 'invite', 'g-0000abcd', 'delta']);
  ok(!('quiet' in last().body) && verdictOf(/woke 1 invitee = 1 billed turn: delta/.test(r.out)), 'an invite without --quiet wakes: "woke 1 invitee = 1 billed turn" (singular spelled right)', r.out);

  r = await run(['group', 'leave', 'g-0000abcd']);
  ok(r.code === 0 && verdictOf(same(last().body, { op: 'leave', group: 'g-0000abcd' })), 'group leave <group> ⇒ {op, group}', JSON.stringify(last().body));
  r = await run(['group', 'kick', 'api', 'delta']);
  ok(verdictOf(same(last().body, { op: 'kick', group: 'api', member: 'delta' })), 'group kick <group> <member> ⇒ {op, group, member}', JSON.stringify(last().body));
  r = await run(['group', 'rename', 'g-0000abcd', 'api', 'v2', 'lane']);
  ok(gateOf(same(last().body, { op: 'rename', group: 'g-0000abcd', name: 'api v2 lane' })) && verdictOf(/renamed to "api v2 lane"/.test(r.out)), 'group rename <group> <name…> ⇒ the words joined into ONE name', JSON.stringify(last().body));
  r = await run(['group', 'notify', 'g-0000abcd', 'always']);
  ok(gateOf(same(last().body, { op: 'notify', group: 'g-0000abcd', notify: 'always' })) && verdictOf(/now always/.test(r.out)), 'group notify <group> <mode> ⇒ ONLY the caller\'s own mode (no member field)', JSON.stringify(last().body));
  r = await run(['group', 'archive', 'g-0000abcd']);
  ok(verdictOf(same(last().body, { op: 'archive', group: 'g-0000abcd' })), 'group archive <group> ⇒ {op, group}');

  const before = seen.length;
  r = await run(['group', 'list']);
  const r2 = await run(['groups']);
  ok(seen.length === before + 2 && gateOf(seen.slice(-2).every((x) => x.method === 'GET' && x.path === '/api/agent/msg/groups')) && r.out === r2.out, '`group list` and `groups` are the same GET /groups', JSON.stringify(seen.slice(-2)));
  ok(verdictOf(/g-0000abcd  "api" — 3 unread · your notify: mention/.test(r.out)), 'group list prints id · name · unread · the caller\'s mode', r.out);
  // B-b17f's remainder cure (主开发 21:43Z, should 2): a count the hub's start has not made yet (null) is SAID — never «null unread»
  override = (key) => (key === 'GET /api/agent/msg/groups' ? { status: 200, body: { groups: [{ id: 'g-0000abcd', name: 'api', pair: false, archived: false, unread: null, notify: 'mention', members: [{ name: 'alpha', notify: 'next-turn', live: true }] }] } } : null);
  const rn = await run(['group', 'list']);
  override = null;
  ok(gateOf(/g-0000abcd  "api" — unread not counted yet \(the hub just started\) · your notify: mention/.test(rn.out)) && !/null/.test(rn.out), 'a count the hub has not made yet (null at its start) is said — never «null unread»', rn.out);

  r = await run(['read', 'api', '--before', '1700000000000', '--limit', '20']);
  ok(last().path === '/api/agent/msg/read' && verdictOf(same(last().query, { group: 'api', before: '1700000000000', limit: '20' })), 'read <group> --before <ts> --limit n ⇒ the query', JSON.stringify(last().query));
  ok(verdictOf(/older: vibespace-msg read g-0000abcd --before 7/.test(r.out)), 'read prints the next --before pointer');
  // lane group-pending: the trailing clause = the server's `delivery` rows (the ONE rule, worded here — never a second one)
  {
    const lines = r.out.split('\n');
    ok(verdictOf(lines.some((l) => l === "- [7] alpha: hello — waiting for beta's next turn")), 'read: a message waiting for its one recipient ends " — waiting for beta\'s next turn"', JSON.stringify(lines));
    ok(verdictOf(lines.some((l) => l === '- [8] beta: hi — waiting: gamma · read: alpha 12:41Z · muted: delta · left: eps')), 'read: a group message lists its recipients by state (waiting · read · muted · left), a read one with its hand-over clock', JSON.stringify(lines));
    ok(gateOf(lines.some((l) => l === '- [12] alpha: legacy read — read by beta')) && verdictOf(lines.some((l) => l === '- [13] alpha: clocked read — read by beta 12:41Z')), 'read: a handed row says WHEN (UTC HH:MMZ, like the CLI\'s other instants); a legacy row without the clock says no time', JSON.stringify(lines));
    ok(gateOf(lines.some((l) => l === '- [9] (leave) eps left')) && gateOf(lines.some((l) => l === '- [10] alpha: old server')) && verdictOf(lines.some((l) => l === '- [11] alpha: nobody')), 'read: a system record, an older server\'s record (no rows) and a message with no recipient carry NO clause', JSON.stringify(lines));
    const usage = await run([]);
    ok(verdictOf(/each message ends with where it\n\s+stands: "waiting for <name>'s next turn"/.test(usage.out)), 'the usage says a read line ends with where the message stands');
  }

  r = await run(['send', 'beta', 'the schema is in /tmp/s.sql']);
  ok(verdictOf(same(last().body, { to: 'beta', text: 'the schema is in /tmp/s.sql', wake: false })), 'send <agent> "…" ⇒ {to, text, wake:false}', JSON.stringify(last().body));
  ok(gateOf(/your direct group "alpha & beta"/.test(r.out)) && gateOf(/created just now/.test(r.out)) && gateOf(/woke 0 agents = 0 billed turns/.test(r.out)) && verdictOf(/on their next turn \(free\): beta/.test(r.out)), 'a plain send SAYS the zero count and who gets it on their next turn, free', r.out);
  r = await run(['send', 'api', 'ship it', '--wake']);
  ok(last().body.wake === true && verdictOf(/woke 2 agents = 2 billed turns: beta, gamma/.test(r.out)), 'send <group> --wake ⇒ wake:true, echoed "woke 2 agents = 2 billed turns"', r.out);

  // ── r2 finding 1: a wide wake is confirmed BEFORE the act ──
  override = (key) => (key === 'POST /api/agent/msg/send' ? { status: 409, body: { error: 'this would wake 25 agents now = 25 billed turns — confirm with --yes', code: 'confirm-wakes', wakes: 25 } } : null);
  r = await run(['send', 'api', 'everyone up', '--wake']);
  ok(r.code === 1 && gateOf(/refused \[confirm-wakes\]/.test(r.err)) && gateOf(/25 billed turns/.test(r.err)) && gateOf(/→ .*--yes/.test(r.err)) && !r.out.includes('posted'), 'a send that would wake many is refused [confirm-wakes] with the COUNT and the --yes remedy — nothing claimed posted', r.err);
  override = null;
  r = await run(['send', 'api', 'everyone up', '--wake', '--yes']);
  ok(last().body.yes === true && last().body.wake === true, 'send … --wake --yes ⇒ {wake:true, yes:true}', JSON.stringify(last().body));
  r = await run(['group', 'create', 'big', 'beta', 'gamma', '--yes']);
  ok(last().body.yes === true && last().body.op === 'create', 'group create … --yes ⇒ yes:true', JSON.stringify(last().body));
  r = await run(['group', 'invite', 'g-0000abcd', 'delta']);
  ok(!('yes' in last().body), 'CONTROL: without --yes no yes field is sent', JSON.stringify(last().body));
  // ── typed refusals ──
  override = (key) => (key === 'POST /api/agent/msg/send' ? { status: 400, body: { error: 'ambiguous name "beta" — 2 sessions you can message are called that: cid-b1, cid-b2; name one by its conversation id', code: 'ambiguous', candidates: [{ name: 'beta', conversationId: 'cid-b1' }, { name: 'beta', conversationId: 'cid-b2' }] } } : null);
  r = await run(['send', 'beta', 'hi']);
  ok(r.code === 1 && gateOf(/refused \[ambiguous\]/.test(r.err)) && gateOf(/\n\s+cid-b1\s+"beta"/.test(r.err)) && gateOf(/\n\s+cid-b2\s+"beta"/.test(r.err)) && gateOf(/→ repeat the command with one of the ids above/.test(r.err)) && !r.out.includes('posted'),
    'AMBIGUITY: exit 1, the code, EVERY candidate id on its own line, and the remedy — nothing claimed posted', r.err);
  override = (key) => (key === 'POST /api/agent/msg/group' ? { status: 404, body: { error: 'no agent session "zed" you can message (not found, not live, or outside your reach — vibespace-msg list shows it)', code: 'unreachable' } } : null);
  r = await run(['group', 'invite', 'api', 'zed']);
  ok(r.code === 1 && gateOf(/refused \[unreachable\]/.test(r.err)) && verdictOf(/→ vibespace-msg list shows every session you can message/.test(r.err)), 'unreachable: exit 1 + the remedy line', r.err);
  // lane paced-wake-retry (D8): after a paced wake falls, `read` names the cause — no wake cap was reached
  override = (key) => (key === 'GET /api/agent/msg/read' ? { status: 200, body: { ok: true, group: { id: 'g-0000abcd', name: 'api' }, records: [{ at: 1700000000000, from: 'alpha', kind: 'message', text: 'q1', await: { state: 'held', at: 1700000000001, fell: 'paced-out' } }, { at: 1700000000002, from: 'alpha', kind: 'message', text: 'q2', await: { state: 'held', at: 1700000000003, paced: true } }, { at: 1700000000004, from: 'alpha', kind: 'message', text: 'q3', await: { state: 'held', at: 1700000000005 } }] } } : null);
  r = await run(['read', 'api']);
  ok(r.code === 0 && gateOf(/q1[^\n]*\(reply waiting — the wake could not land within its hour\)/.test(r.out)) && gateOf(/q2[^\n]*\(reply paced — sent when the window ends\)/.test(r.out)) && verdictOf(/q3[^\n]*\(reply waiting — your wake cap reached\)/.test(r.out)), 'read: a fall names its own cause; a paced reply and a real cap keep their words', r.out);
  // P9: EVERY cause the engine can write has its own words here, from the ONE list; a new cause without a row is red by name
  {
    const causes = [...new Set([...require(path.join(REPO, 'src/channel-groups.js')).AWAIT_FELL, 'mode-changed', 'left', 'may-have-landed'])];   // the amendment's own causes named too, so a list that lost them is red here as well
    override = (key) => (key === 'GET /api/agent/msg/read' ? { status: 200, body: { ok: true, group: { id: 'g-0000abcd', name: 'api' }, records: causes.map((fell, i) => ({ at: 1700000000000 + i, from: 'alpha', kind: 'message', text: 'cause-' + fell, await: { state: 'held', at: 1700000000000 + i, fell } })) } } : null);
    r = await run(['read', 'api']);
    const lines = r.out.split('\n');
    const bad = causes.filter((c) => { const l = lines.find((x) => x.includes('cause-' + c)) || ''; return !/\(reply waiting — /.test(l) || /wake cap/.test(l) || /the wake was not sent\)/.test(l); });
    ok(r.code === 0 && bad.length === 0, 'read: every fall cause in the ONE list has its own words, none says «wake cap», none the fallback', JSON.stringify(bad) + ' ' + r.out);
  }
  // lane paced-wake-retry (law 2): a wake the pace held is told as held — «paced — sent in N s» — never «refused … next turn»
  const PACED = { name: 'beta', reason: 'paced — sent in 25 s (rate floor: one wake per target per 30s (a wake is a billed turn))', parked: true, retryInMs: 25000, retryAt: 1790000030000 };
  override = (key) => (key === 'POST /api/agent/msg/send' ? { status: 200, body: { posted: true, group: { id: 'g-00000001', name: 'api', pair: false }, pairCreated: false, woke: [], refused: [PACED, { name: 'gamma', reason: 'spend budget: hour cap' }], nextTurn: [], chars: 5 } } : null);
  r = await run(['send', 'api', 'hello', '--wake']);
  ok(r.code === 0 && gateOf(/1 wake held \(not billed yet\) — beta: paced — sent in 25 s/.test(r.out)) && gateOf(/1 wake refused \(not billed\) — gamma: spend budget/.test(r.out)) && !/beta: [^\n]*next turn instead/.test(r.out), 'a paced wake prints «paced — sent in N s»; a refused one keeps its own line', r.out);
  override = (key) => (key === 'POST /api/agent/msg/group' ? { status: 200, body: { ok: true, op: 'invite', group: { id: 'g-00000001', name: 'api', archived: false, members: [] }, added: ['beta'], already: [], woke: [], refused: [PACED], quiet: false } } : null);
  r = await run(['group', 'invite', 'api', 'beta']);
  ok(r.code === 0 && gateOf(/1 wake held \(not billed yet\) — beta: paced — sent in 25 s/.test(r.out)) && !/they see it on their next turn/.test(r.out), 'an invite prints it too', r.out);
  override = (key) => (key === 'POST /api/agent/msg/dispatch' ? { status: 200, body: { posted: true, group: { id: 'g-00000002', name: 'pair', pair: true }, pairCreated: false, woke: [], refused: [PACED], nextTurn: [], dispatched: true, replay: false, attempt: null, record: { target: { cid: 'c', name: 'beta' }, compacted: 'skipped', compactionCounted: false, why: 'the wake pace said no: paced — sent in 25 s — not compacted', wake: { billed: false, identity: null, delivered: 'paced', retryInMs: 25000, reason: PACED.reason } } } } : null);
  r = await run(['dispatch', 'beta', 'the brief']);
  ok(r.code === 0 && gateOf(/held, not billed yet — paced — sent in 25 s/.test(r.out)) && !/the brief reaches it on its next turn/.test(r.out), 'dispatch prints «paced — sent in N s»', r.out);
  override = (key) => (key === 'POST /api/agent/msg/send' ? { status: 429, body: { error: 'rate floor: one --wake per target per 30s' } } : null);
  r = await run(['send', 'api', 'again', '--wake']);
  ok(r.code === 1 && verdictOf(/refused \[rate-floor\] — rate floor/.test(r.err)), 'a code-less 429 is still a typed refusal ([rate-floor]), exit 1', r.err);
  override = (key) => (key === 'GET /api/agent/msg/groups' ? { status: 500, body: {} } : null);
  r = await run(['group', 'list']);
  ok(r.code === 1 && gateOf(/refused \[error\]/.test(r.err)) && verdictOf(/HTTP 500/.test(r.err)), 'a non-2xx with no body is a refusal (exit 1), never silently "no groups"', r.err);
  override = null;
  r = await run(['group', 'list'], { VIBESPACE_SESSION_TOKEN: 'vsst_cli' }, 'http://127.0.0.1:1');
  ok(r.code === 3 && verdictOf(/server unreachable/.test(r.err)), 'server gone: exit 3, said');

  // ── the job fence ──
  const n0 = seen.length;
  r = await run(['group', 'create', 'x', 'beta'], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
  ok(r.code === 1 && gateOf(/refused \[job-token\]/.test(r.err)) && gateOf(/never creates a group or changes membership/.test(r.err)) && seen.length === n0, 'JOB FENCE: under VIBESPACE_JOB_TOKEN `group create` is refused LOCALLY (exit 1, job-token) and NO request leaves', r.err);
  for (const op of [['invite', 'api', 'beta'], ['leave', 'api'], ['kick', 'api', 'beta'], ['rename', 'api', 'y'], ['archive', 'api'], ['notify', 'api', 'mute']]) {
    const rr = await run(['group', ...op], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
    ok(rr.code === 1 && gateOf(/job-token/.test(rr.err)) && seen.length === n0, `…and so is \`group ${op[0]}\``, rr.err);
  }
  r = await run(['group', 'create', 'x', 'beta'], { VIBESPACE_SESSION_TOKEN: 'vsst_cli', VIBESPACE_JOB_TOKEN: 'jbt_job1' });
  ok(r.code === 0 && seen.length === n0 + 1 && last().auth === 'Bearer vsst_cli', 'CONTROL: a session token (even beside a job token) DOES reach the stub — the fence is the token, not the verb');
  r = await run(['send', 'api', 'batch done'], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
  ok(r.code === 0 && last().path === '/api/agent/msg/send' && last().auth === 'Bearer jbt_job1', 'a job may SEND (the jbt_ bearer)', JSON.stringify(last()));
  r = await run(['read', 'api'], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
  ok(r.code === 0 && last().path === '/api/agent/msg/read' && last().auth === 'Bearer jbt_job1', '…and READ');
  r = await run(['group', 'list'], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
  ok(r.code === 0 && last().path === '/api/agent/msg/groups', '…and LIST its owner\'s groups');

  // ── B-0ec4: `withdraw` — the sender takes its own unread messages back ──
  {
    const TB = require(path.join(REPO, 'src/channel-groups.js')).TAKE_BACK_NO;
    const at = Date.UTC(2026, 11, 22, 3, 20);
    const answer = (messages, extra = {}) => { override = (key) => (key === 'POST /api/agent/msg/withdraw' ? { status: 200, body: { ok: true, group: { id: 'g-0000ffff', name: 'alpha & beta', pair: true }, messages, ...extra } } : null); };
    answer([{ at: 7, text: 'the old order', of: [{ name: 'beta', state: 'taken-back', at }] }, { at: 8, text: 'the older one', of: [{ name: 'beta', state: 'too-late', why: 'read', at }] }]);
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && last().method === 'POST' && last().path === '/api/agent/msg/withdraw' && gateOf(same(last().body, { to: 'beta' })) && last().auth === 'Bearer vsst_cli', 'withdraw <agent> ⇒ POST /withdraw {to} with the session bearer — no list of messages names none: what nobody has read yet', JSON.stringify(last()));
    ok(gateOf(/"alpha & beta" \(g-0000ffff\): 1 message taken back\n/.test(r.out)) && gateOf(r.out.includes('- [7] the old order — taken back from beta\n')) && gateOf(r.out.includes('- [8] the older one — too late for beta: read already 03:20Z\n')) && verdictOf(/nobody is woken for it; a wake you already paid for stays paid/.test(r.out)), 'one line a message with what became of it, the count at the head, and that nothing is given back', r.out);
    r = await run(['withdraw', 'api', '7', '8']);
    ok(verdictOf(same(last().body, { to: 'api', ids: ['7', '8'] })), 'withdraw <group> <message>… ⇒ {to, ids}: the numbers `read` prints in brackets', JSON.stringify(last().body));
    // every reason of the hub's closed set has its own words (a new one without a row is red by name)
    answer(TB.map((why, i) => ({ at: 100 + i, text: 'reason-' + why + '.', of: [{ name: 'beta', state: 'too-late', why }] })));
    r = await run(['withdraw', 'beta']);
    const said = TB.map((why) => (r.out.split('\n').find((l) => l.includes('reason-' + why + '.')) || '').split(' — ').slice(1).join(' — '));
    ok(r.code === 0 && gateOf(/nothing was taken back\n/.test(r.out)) && gateOf(said.every((w) => w.length > 5)) && new Set(said).size === TB.length && !/stays paid/.test(r.out), `each of the ${TB.length} reasons the hub can give has words of its own; with nothing taken the head says so and no money line follows`, JSON.stringify(said));
    answer([{ at: 7, text: 'kept in memory', of: [{ name: 'beta', state: 'taken-back', at }] }], { notOnDisk: true });
    r = await run(['withdraw', 'beta', '7']);
    ok(r.code === 0 && gateOf(/1 message taken back/.test(r.out)) && gateOf(/not on disk yet: the storage has not written it/.test(r.out)), 'taken back, and the storage has not written it: both are said', r.out);
    const noOlder = !/older of yours/.test(r.out); answer([{ at: 7, text: 'one of many', of: [{ name: 'beta', state: 'taken-back', at }] }], { older: 3 });
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && noOlder && gateOf(r.out.includes('  3 older of yours still wait there — run it again for them, or name them by number\n')), 'more waited than one call takes: how many are left is said, with what to do; without them no such line', r.out);
    answer([{ at: 7, text: 'one that stays', of: [{ name: 'beta', state: 'too-late', why: 'on-its-way' }] }], { older: 3 });
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && gateOf(r.out.includes('  3 older of yours still wait there — name them by number\n')) && !/run it again/.test(r.out), '…a call that took nothing back would meet the same ones again: it says to name the older ones by number, never to run it again', r.out);
    answer([{ at: null, text: '', unknown: true, ref: '999', of: [] }, { at: 9, text: 'asked for', of: [{ name: 'beta', state: 'asked' }, { name: 'gamma', state: 'taken-back', at, maybe: true }] }]);
    r = await run(['withdraw', 'api', '999', '9']);
    ok(gateOf(r.out.includes('- [999] is none of your messages there')) && gateOf(/asked back from beta's queue, no answer yet — vibespace-msg read g-0000ffff/.test(r.out)) && gateOf(/taken back from gamma \(it had gone out once — it may have read it\)/.test(r.out)) && verdictOf(/1 message taken back \(1 may have been read\) · 1 message asked back/.test(r.out)), 'a number that names no message of the caller, a copy asked back with no answer yet, and one nobody can vouch for: each said', r.out);
    answer([{ at: 7, text: 'asked twice', of: [{ name: 'beta', state: 'too-late', why: 'already', at, maybe: true }, { name: 'gamma', state: 'too-late', why: 'already', at }] }]);
    r = await run(['withdraw', 'api', '7']);
    ok(gateOf(r.out.includes('taken back from beta before 03:20Z (it may have read it) · taken back from gamma before 03:20Z\n')), 'one taken back earlier that nobody could vouch for is not said as certain the second time', r.out);
    answer([], { latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'handed', at }] } });
    r = await run(['withdraw', 'beta']);
    ok(r.code === 0 && gateOf(r.out.includes('no message of yours waits in "alpha & beta" (g-0000ffff) that nobody has read yet\n')) && verdictOf(/your newest message there: \[12\] the newest — read by beta 03:20Z/.test(r.out)), 'nothing waiting: said, with what became of the newest one; a pair has no others, so no word of them', r.out);
    answer([], { group: { id: 'g-0000ffff', name: 'the lane', pair: false }, latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'waiting', at: null }, { name: 'gamma', state: 'left', at }] } });
    r = await run(['withdraw', 'g-0000ffff']);
    ok(r.code === 0 && gateOf(r.out.includes('no message of yours waits in "the lane" (g-0000ffff) that nobody has read yet — one that some have read is taken back from the others by its number\n')) && gateOf(r.out.includes('the newest — waiting: beta · left: gamma\n')), '…in a group it says how one that some have read is taken back, and a receiver that left is said as left', r.out);
    answer([], { latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'waiting', at: null, maybe: true }] } }); const mayOne = (await run(['withdraw', 'beta'])).out;
    answer([], { latest: { at: 12, text: 'the newest', of: [{ name: 'beta', state: 'waiting', at: null, maybe: true }, { name: 'gamma', state: 'handed', at }] } }); const mayTwo = (await run(['withdraw', 'beta'])).out;
    ok(gateOf(mayOne.includes("the newest — waiting for beta's next turn — it may have read it\n")) && gateOf(mayTwo.includes('the newest — waiting: beta (it may have read it) · read: gamma 03:20Z\n')), 'the newest one went out once and nobody confirmed it: it waits, and may have been read — both are said', JSON.stringify([mayOne, mayTwo]));
    const saysOf = async (...of) => { answer([], { latest: { at: 12, text: 'the newest', of } }); return ((await run(['withdraw', 'beta'])).out.split('the newest — ')[1] || '').trim(); }, may = { name: 'beta', maybe: true }, sure = { name: 'beta' };
    const M = await saysOf({ ...may, state: 'muted' }), Mx = await saysOf({ ...sure, state: 'muted' }), E = await saysOf({ ...may, state: 'undeliverable', why: 'gone' }), Ex = await saysOf({ ...sure, state: 'undeliverable', why: 'gone' }), D = await saysOf({ ...may, state: 'undeliverable', why: 'dropped' }), L = await saysOf({ ...may, state: 'undeliverable', why: 'gone' }, { name: 'gamma', state: 'undeliverable', why: 'dropped', maybe: true });
    ok(gateOf(M === 'beta is muted — it may have read it' && E === "beta's conversation is gone — it may have read it" && D === 'the copy for beta was dropped — it may have read it' && L.includes('gamma (it may have read it)') && L.includes('beta (it may have read it)')), 'one that may have been read is never told as not read in the same line: muted since, ended since, dropped since', JSON.stringify([M, E, D, L]));
    ok(gateOf(Mx === 'beta is muted (never reads it)' && Ex === "not delivered — beta's conversation is gone"), 'CONTROL: the same rows without the doubt say it plainly', JSON.stringify([Mx, Ex]));
    override = (key) => (key === 'POST /api/agent/msg/withdraw' ? { status: 404, body: {} } : null);
    r = await run(['withdraw', 'beta']);
    ok(r.code === 1 && gateOf(/older than the verb «vibespace-msg withdraw» — nothing was taken back/.test(r.err)), 'a hub without the route: said by name, exit 1', r.err);
    override = (key) => (key === 'POST /api/agent/msg/withdraw' ? { status: 404, body: { error: 'no agent session "zed" you can message', code: 'unreachable' } } : null);
    r = await run(['withdraw', 'zed']);
    ok(r.code === 1 && gateOf(/refused \[unreachable\]/.test(r.err)) && !/older than/.test(r.err), 'CONTROL: a typed 404 keeps its own words', r.err);
    override = null;
    const nW = seen.length;
    r = await run(['withdraw', 'beta', '--wake']);
    ok(r.code === 2 && seen.length === nW && verdictOf(/--wake/.test(r.err)), 'a flag the verb does not take is refused by name, exit 2, nothing sent', r.err);
    // the text doors leave the words before the flag law reads them: `--text "the old order"` would vanish with its value, and a take-back that names no message is «all of them»
    const doored = []; for (const words of [['--text', 'the old order'], ['--text=the old order'], ['--text-file', '/nowhere'], ['--text']]) { r = await run(['withdraw', 'beta', ...words]); doored.push(`${r.code} ${seen.length - nW} ${/--text/.test(r.err) && /not an option of vibespace-msg withdraw/.test(r.err)}`); }
    ok(verdictOf(doored.every((x) => x === '2 0 true')), 'a text flag is refused by name too, in each of its forms: never dropped, never «take back everything»', JSON.stringify(doored));
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs'), MB = mutantCopies('msg-cli-bin', REPO);
    const oldLaw = MB.write('data/bin/vibespace-msg', editAnchor(fs.readFileSync(CLI, 'utf-8'), 'argv: texts ? argv : process.argv.slice(2),', 'argv,', 'data/bin/vibespace-msg'), 'old-law', { esm: false });
    answer([]); const bare = await new Promise((resolve) => execFile(process.execPath, [oldLaw, 'withdraw', 'beta', '--text', 'the old order'], { encoding: 'utf-8', env: { PATH: process.env.PATH, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: 'vsst_cli' }, timeout: 15000 }, (e, out, err) => resolve({ code: e ? e.code : 0, out, err }))); override = null;
    ok(bare.code === 0 && seen.length === nW + 1 && gateOf(same(last().body, { to: 'beta' })), 'CONTROL: the law asked of the words without their doors lets it through, and the ask names no message: every one of them', JSON.stringify([bare, last().body]));
    for (const c of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 1, label: 'withdraw flag control: ' })) ok(verdictOf(c.pass), c.name, c.detail);
    const nW2 = seen.length;
    r = await run(['withdraw', 'beta'], { VIBESPACE_JOB_TOKEN: 'jbt_job1' });
    ok(r.code === 1 && seen.length === nW2 && verdictOf(/refused \[job-token\]/.test(r.err)), 'inside a job it is refused here, no request leaves', r.err);
    // the read clause, and the count a send says
    override = (key) => (key === 'GET /api/agent/msg/read' ? { status: 200, body: { ok: true, group: { id: 'g-0000abcd', name: 'api' }, records: [
      { at: 7, from: 'alpha', kind: 'message', text: 'one', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha' }] },
      { at: 8, from: 'alpha', kind: 'message', text: 'two', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha', maybe: true }] },
      { at: 9, from: 'alpha', kind: 'message', text: 'three', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha' }, { member: 'c', name: 'gamma', state: 'handed', at }] },
      { at: 10, from: 'alpha', kind: 'message', text: 'four', delivery: [{ member: 'b', name: 'beta', state: 'taken-back', at, by: 'alpha', maybe: true }, { member: 'c', name: 'gamma', state: 'taken-back', at, by: 'alpha' }] }] } } : null);
    r = await run(['read', 'api']);
    ok(gateOf(r.out.includes('- [7] alpha: one — taken back from beta 03:20Z\n')) && gateOf(r.out.includes('- [8] alpha: two — taken back from beta 03:20Z — it may have read it\n')) && verdictOf(r.out.includes('- [9] alpha: three — read: gamma 03:20Z · taken back from: beta 03:20Z\n')) && verdictOf(r.out.includes('- [10] alpha: four — taken back from: beta 03:20Z (it may have read it), gamma 03:20Z\n')), 'read: a copy taken back is said, in a direct group and among others; one that may have been read says so in both', r.out);
    const sent = (n, more = false) => { override = (key) => (key === 'POST /api/agent/msg/send' ? { status: 200, body: { posted: true, group: { id: 'g-0000ffff', name: 'alpha & beta', pair: true }, pairCreated: false, woke: [], refused: [], nextTurn: ['beta'], chars: 2, ...(n == null ? {} : { yourUnread: n, ...(more ? { yourUnreadMore: true } : {}) }) } } : null); };
    sent(3); r = await run(['send', 'beta', 'hi']);
    ok(verdictOf(/3 of your messages wait there unread — no longer meant\? vibespace-msg withdraw g-0000ffff asks for them back and says what became of each/.test(r.out)), 'send: the count of the sender\'s own unread messages, with the verb, and no promise', r.out);
    const exact = r.out; sent(100, true); r = await run(['send', 'beta', 'hi']);
    ok(gateOf(r.out.includes('  at least 100 of your messages wait there unread — ')) && !/at least/.test(exact), 'a count whose look was full is said as «at least»; one that saw them all is not', r.out);
    sent(1); const one = await run(['send', 'beta', 'hi']); sent(null); const none = await run(['send', 'beta', 'hi']);
    ok(!/wait there unread/.test(one.out) && !/wait there unread/.test(none.out) && gateOf(/posted to/.test(one.out)), 'CONTROL: one message, or no count at all, says nothing', one.out);
    override = null;
  }

  r = await run(['help-me']);
  ok(gateOf(/group list/.test(r.out)) && gateOf(/ambiguous name is refused with the candidates/.test(r.out)) && verdictOf(/Inside a Background Work job: list \/ group list \/ read \/ send only/.test(r.out)), 'the usage names group list, the ambiguity rule and the job fence', r.out);
  { const one = /naming no message takes back what nobody has read yet/i, flat = (s) => s.replace(/\s+/g, ' '); ok(gateOf(one.test(flat(r.out))) && gateOf(one.test(flat(fs.readFileSync(path.join(REPO, 'docs/agent/msg-manual.md'), 'utf-8')))) && ['docs/kb-features.md', 'docs/kb-api.md', 'docs/kb-file-structure.md'].every((f) => gateOf(one.test(flat(fs.readFileSync(path.join(REPO, f), 'utf-8'))))), 'the help, the manual and the kb say in one sentence which messages an ask that names none takes back'); }
}
srv.close();

console.log('§2 the routes over the REAL engine + store + ladder');
{
  const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
  const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
  const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
  const AR = require(path.join(REPO, 'src/agent-routes.js'));
  const A = 'aaaaaaaa-1111-4000-8000-000000000001';
  const B1 = 'bbbbbbbb-2222-4000-8000-000000000002';
  const B2 = 'bbbbbbbb-2222-4000-8000-000000000003';
  const C = 'cccccccc-3333-4000-8000-000000000004';
  const dataDir = path.join(ROOT, 'routes');
  fs.mkdirSync(dataDir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dataDir, 'channels') });
  const roster = [
    { cid: A, name: 'alpha', groups: ['tg1'], reachability: null },
    { cid: B1, name: 'beta', groups: ['tg1'], reachability: null },
    { cid: B2, name: 'beta', groups: ['tg1'], reachability: null },
    { cid: C, name: 'gamma', groups: ['tg1'], reachability: null },
  ];
  const sessions = new Map();
  for (const r of roster) sessions.set('w-' + r.cid.slice(-4), { claudeSessionId: r.cid, name: r.name, mode: 'chat', cwd: '/tmp', agentToken: 'vsst_' + r.cid.slice(-4) });
  const auths = [], posts = [];
  const deliver = DELIVER.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
    emitPeerCard: () => {},
    authorizeSpend: (req) => { auths.push({ reason: req.reason, cid: req.cid }); return refuseSpend ? { ok: false, why: 'hour-cap', detail: 'hour cap reached', limits: { perIdentityHour: 1 } } : { ok: true, identity: { key: 'slot-1' } }; },
    noteSpend: () => {}, releaseSpend: () => {},
  });
  let refuseSpend = false;
  let t = Date.UTC(2026, 8, 22, 10, 0, 0);
  const eng = GE.create({ store, deliver, broadcast: () => {}, now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
  const jobs = { j1: { id: 'j1', owner: { conversation: { id: A } } } };
  const jm = { ready: true, jobByToken: (tok) => (tok === 'jbt_owned' ? jobs.j1 : null), jobs: new Map() };
  const routes = {};
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
  AR.setupAgentRoutes({
    app, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined,
    integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver,
    getGroups: () => eng,
  });
  const call = (method, p, { token, body, query } = {}) => new Promise((resolve) => {
    let status = 200;
    const res = { status(s) { status = s; return this; }, json(o) { resolve({ status, body: o }); } };
    const h = routes[method + ' ' + p];
    if (!h) return resolve({ status: 0, body: { error: 'no route ' + p } });
    h({ headers: { authorization: 'Bearer ' + token }, body: body || {}, query: query || {} }, res);
  });
  const groupCount = () => Object.keys(store.groups.live().groups).length;
  const TA = 'vsst_' + A.slice(-4);

  let r = await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'create', name: 'lane', members: ['beta'] } });
  ok(r.status === 400 && r.body.code === 'ambiguous' && gateOf(Array.isArray(r.body.candidates)) && r.body.candidates.map((c) => c.conversationId).sort().join(',') === [B1, B2].sort().join(',') && gateOf(r.body.error.includes(B1)) && verdictOf(r.body.error.includes(B2)),
    'AMBIGUITY: a member name two reachable sessions share ⇒ 400 `ambiguous` WITH both conversation ids (in `candidates` and in the words)', JSON.stringify(r));
  ok(groupCount() === 0 && auths.length === 0, '…and nothing is created, nobody is woken');
  r = await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'create', name: 'lane', members: ['gamma', B1], context: 'we split it' } });
  ok(r.status === 200 && gateOf(r.body.ok) && r.body.woke.length === 2 && auths.length === 2 && verdictOf(auths.every((x) => x.reason === 'peer-message')),
    'CONTROL: a unique name + a conversation id resolve — the create wakes 2, the ladder\'s authorizer asked twice with reason peer-message', JSON.stringify(r.body));
  const laneId = r.body.group ? r.body.group.id : null;

  // an ambiguous GROUP name never falls through to a session lookup
  await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'create', name: 'dup', members: [C], quiet: true } });
  await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'create', name: 'dup', members: [B1], quiet: true } });
  const n1 = groupCount();
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'dup', text: 'which one?' } });
  ok(r.status === 400 && r.body.code === 'ambiguous' && r.body.candidates.length === 2 && gateOf(r.body.candidates.every((c) => /^g-[0-9a-f]{8}$/.test(c.groupId))) && groupCount() === n1,
    'an ambiguous GROUP name ⇒ `ambiguous` with the group ids — no post, no session lookup, no pair created', JSON.stringify(r.body));

  // ── the job fence at the route ──
  const n2 = groupCount();
  r = await call('POST', '/api/agent/msg/group', { token: 'jbt_owned', body: { op: 'create', name: 'jobgroup', members: ['gamma'] } });
  ok(r.status === 403 && r.body.code === 'job-token' && gateOf(/never creates a group or changes membership/.test(r.body.error)) && groupCount() === n2, 'jbt_ `group create` ⇒ 403 job-token, the refusal SAYS what a job may do, nothing created', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/group', { token: 'jbt_owned', body: { op: 'notify', group: laneId, notify: 'mute' } });
  ok(r.status === 403 && r.body.code === 'job-token', 'jbt_ `group notify` ⇒ job-token too (membership is the conversation\'s own act)');
  const aBefore = auths.length;
  r = await call('POST', '/api/agent/msg/send', { token: 'jbt_owned', body: { to: 'gamma', text: 'batch finished' } });
  ok(r.status === 403 && r.body.code === 'job-token' && groupCount() === n2 && r.body.why === 'no-pair' && !!r.body.target && r.body.target.name === 'gamma' && typeof r.body.target.conversationId === 'string' && r.body.pairs === 0,
    'jbt_ `send <agent>` with NO existing pair ⇒ job-token, no pair created — and the ROUTE\'s answer names the target, the reason and the owner\'s direct groups (0) (fb-f48717393b)', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'gamma', text: 'hello gamma' } });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.pairCreated === true && groupCount() === n2 + 1, 'CONTROL: the owner conversation\'s OWN session token makes the pair', JSON.stringify(r.body));
  const pairId = r.body.group.id;
  r = await call('POST', '/api/agent/msg/send', { token: 'jbt_owned', body: { to: 'gamma', text: 'batch finished' } });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.group.id === pairId && r.body.pairCreated === false && auths.length === aBefore, 'jbt_ `send <agent>` into the EXISTING pair posts as the owner (next-turn default: zero authorizations)', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/send', { token: 'jbt_owned', body: { to: laneId, text: 'into the lane' } });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.group.id === laneId, 'jbt_ `send <group>` into a group the owner belongs to posts');
  r = await call('GET', '/api/agent/msg/groups', { token: 'jbt_owned' });
  ok(r.status === 200 && gateOf(r.body.groups.some((g) => g.id === pairId)) && verdictOf(r.body.groups.some((g) => g.id === laneId)), 'jbt_ `group list` = the owner conversation\'s groups');
  r = await call('GET', '/api/agent/msg/read', { token: 'jbt_owned', query: { group: pairId } });
  ok(r.status === 200 && verdictOf(r.body.records.some((x) => x.text === 'batch finished' && x.from === 'alpha')), 'jbt_ `read` returns the log; the job\'s post is signed by its OWNER', JSON.stringify(r.body.records));
  // lane group-pending: the read answer carries where each message stands, from the REAL engine's markers
  const batch = r.body.records.find((x) => x.text === 'batch finished');
  ok(gateOf(batch) && JSON.stringify(batch.delivery) === JSON.stringify([{ member: C, name: 'gamma', state: 'waiting', at: null }]) && verdictOf(r.body.records.filter((x) => x.kind !== 'message').every((x) => x.delivery === null)), 'read: a message to a next-turn member carries `delivery` [gamma: waiting]; a system record carries none', JSON.stringify(batch && batch.delivery));
  await eng.commitReports(C, eng.reportsForTurn(C).marks);   // gamma's next turn handed the report out
  r = await call('GET', '/api/agent/msg/read', { token: 'jbt_owned', query: { group: pairId } });
  const handedRow = r.body.records.find((x) => x.text === 'batch finished').delivery[0];
  ok(handedRow.state === 'handed' && gateOf(Number.isFinite(handedRow.at)) && handedRow.at > batch.at, '…and after gamma\'s turn start the same message reads `handed` WITH the hand-over clock (the engine stamped `reportedAt` beside the marker)', JSON.stringify(handedRow));
  r = await call('GET', '/api/agent/msg/peers', { token: 'jbt_owned' });
  ok(r.status === 200 && gateOf(Array.isArray(r.body.peers)) && !r.body.peers.some((p) => p.conversationId === A), 'jbt_ `list` answers (the owner itself not listed as a peer)', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/send', { token: 'jbt_nobody', body: { to: 'gamma', text: 'x' } });
  ok(r.status === 401 && r.body.code === 'auth', 'an unknown job token ⇒ 401 `auth`');
  jm.ready = false;
  r = await call('GET', '/api/agent/msg/groups', { token: 'jbt_owned' });
  jm.ready = true;
  ok(r.status === 503 && r.body.code === 'unavailable', 'a jobs engine that is not ready ⇒ 503 `unavailable` (never a misleading "unknown token")', JSON.stringify(r));
  r = await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'invite', group: pairId, members: [B1] } });
  ok(r.status === 409 && r.body.code === 'pair-group', 'a typed refusal keeps its code + status through the route (pair-group 409)', JSON.stringify(r.body));

  // ── PACING: every wake the post would cause is floored per (sender, RESOLVED target) ──
  const D = 'dddddddd-4444-4000-8000-000000000005';
  roster.push({ cid: D, name: 'delta', groups: ['tg1'], reachability: null });
  sessions.set('w-' + D.slice(-4), { claudeSessionId: D, name: 'delta', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_' + D.slice(-4) });
  const E = 'eeeeeeee-5555-4000-8000-000000000006';
  roster.push({ cid: E, name: 'eps', groups: ['tg1'], reachability: null });
  sessions.set('w-' + E.slice(-4), { claudeSessionId: E, name: 'eps', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_' + E.slice(-4) });
  r = await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'create', name: 'pace', members: ['eps'], quiet: true } });   // quiet: no wake yet, so no floor
  const paceId = r.body.group.id;
  const aPace = auths.length;
  const pace = [];
  for (let i = 0; i < 5; i++) pace.push(call('POST', '/api/agent/msg/send', { token: TA, body: { to: paceId, text: `@eps ping ${i}` } }));
  const paced = await Promise.all(pace);
  const wokeN = paced.reduce((n, x) => n + ((x.body.woke || []).length), 0);
  const flooredN = paced.reduce((n, x) => n + ((x.body.refused || []).filter((w) => /rate floor/.test(w.reason)).length), 0);
  ok(gateOf(paced.every((x) => x.status === 200 && x.body.posted)) && wokeN === 1 && flooredN === 4 && auths.length === aPace + 1,
    'five `@eps` messages in a second ⇒ ONE wake + four floored (every message posted; the authorizer asked once)', JSON.stringify({ wokeN, flooredN, auths: auths.length - aPace, answers: paced.map((x) => x.status + ':' + JSON.stringify(x.body.refused)) }));
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'delta', text: 'urgent one', wake: true } });
  ok(r.status === 200 && r.body.woke.length === 1, 'CONTROL: the first --wake to delta (by NAME) wakes', JSON.stringify(r.body));
  const aId = auths.length;
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: D, text: 'urgent two', wake: true } });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.woke.length === 0 && r.body.refused.length === 1 && gateOf(/rate floor/.test(r.body.refused[0].reason)) && auths.length === aId,
    'the same target by its conversation ID right after ⇒ FLOORED (the key is the resolved target, never the `to` spelling); the message still posts', JSON.stringify(r.body));

  // ── a group NAMED like a session is never a silent shadow ──
  r = await call('POST', '/api/agent/msg/group', { token: TA, body: { op: 'create', name: 'delta', members: ['gamma'], quiet: true } });
  const shadowId = r.body.group.id;
  const beforeShadow = store.readTail('groups', shadowId, { limit: 50 }).length;
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'delta', text: 'who gets this?' } });
  ok(r.status === 400 && r.body.code === 'ambiguous' && gateOf(r.body.candidates.some((c) => c.groupId === shadowId)) && gateOf(r.body.candidates.some((c) => c.conversationId === D)) && store.readTail('groups', shadowId, { limit: 50 }).length === beforeShadow,
    'a bare name that is BOTH one of my groups and a messageable session ⇒ `ambiguous` with both candidates (group id + conversation id), nothing posted', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: shadowId, text: 'to the group by id' } });
  ok(r.status === 200 && r.body.group.id === shadowId, 'CONTROL: `send g-<id>` routes to the group');
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: D, text: 'to delta by id' } });
  ok(r.status === 200 && r.body.group.pair === true && r.body.group.id !== shadowId, 'CONTROL: `send <conversation id>` routes to the session (its direct group)', JSON.stringify(r.body));

  // ── a caller with no conversation id never takes the pre-groups direct lane ──
  sessions.set('w-nocid', { claudeSessionId: null, backendSessionId: null, name: 'fresh', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_nocid' });
  const g1 = [...sessions.values()].find((x) => x.claudeSessionId === C);
  g1._msgReachability = 'messageable';   // the legacy lane would reach gamma
  const nPosts = posts.length, nAuth = auths.length, nGroups = groupCount();
  r = await call('POST', '/api/agent/msg/send', { token: 'vsst_nocid', body: { to: 'gamma', text: 'before my first turn' } });
  ok(r.status === 409 && r.body.code === 'bad-member' && posts.length === nPosts && auths.length === nAuth && groupCount() === nGroups,
    'with the groups engine present, a session WITHOUT a conversation id ⇒ 409 bad-member — no delivery, no authorization, no group (D2 is never bypassed)', JSON.stringify(r));
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'gamma', text: 'before my first turn' } });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.group.pair === true && posts.length === nPosts, 'CONTROL: the same body from a session WITH a conversation id is posted into the pair (next-turn: nobody woken)', JSON.stringify(r.body));

  // ── r2 finding 8: a wake the authorizer REFUSES (not billed) does not spend the floor ──
  const F = 'ffffffff-6666-4000-8000-000000000007';
  roster.push({ cid: F, name: 'phi', groups: ['tg1'], reachability: null });
  sessions.set('w-' + F.slice(-4), { claudeSessionId: F, name: 'phi', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_' + F.slice(-4) });
  refuseSpend = true;
  const aPhi = auths.length;
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'phi', text: 'first, refused', wake: true } });
  ok(r.status === 200 && r.body.woke.length === 0 && r.body.refused.length === 1 && !/rate floor/.test(r.body.refused[0].reason), 'FIXTURE: the authorizer refuses the first --wake to phi (not billed)', JSON.stringify(r.body));
  refuseSpend = false;
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'phi', text: 'second, allowed', wake: true } });
  ok(r.status === 200 && r.body.woke.length === 1 && auths.length === aPhi + 2, 'a refused wake does NOT consume the 30 s floor: the next --wake a second later WAKES (the authorizer asked twice)', JSON.stringify({ body: r.body, asked: auths.length - aPhi }));

  // ── r2 finding 1: one command never spends a slot's hour ──
  const BOSS = '0b055000-7777-4000-8000-000000000008';
  roster.push({ cid: BOSS, name: 'boss', groups: ['tg1'], reachability: null });
  sessions.set('w-boss', { claudeSessionId: BOSS, name: 'boss', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_boss' });
  const many = [];
  for (let i = 0; i < 25; i++) {
    const cid = `0c0c0c${String(i).padStart(2, '0')}-8888-4000-8000-0000000000${String(i).padStart(2, '0')}`;
    roster.push({ cid, name: 'm' + String(i).padStart(2, '0'), groups: ['tg1'], reachability: null });
    sessions.set('w-m' + i, { claudeSessionId: cid, name: 'm' + String(i).padStart(2, '0'), mode: 'chat', cwd: '/tmp', agentToken: 'vsst_m' + i });
    many.push(cid);
  }
  const nWide = groupCount(), aWide = auths.length;
  r = await call('POST', '/api/agent/msg/group', { token: 'vsst_boss', body: { op: 'create', name: 'wide', members: many } });
  ok(r.status === 409 && r.body.code === 'confirm-wakes' && r.body.wakes === 25 && gateOf(/25 billed turns/.test(r.body.error)) && gateOf(/--yes/.test(r.body.error)) && groupCount() === nWide && auths.length === aWide,
    'a create that would wake 25 is refused BEFORE the act — `confirm-wakes`, the count (25 billed turns) and the --yes remedy; nothing created, nobody asked', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/group', { token: 'vsst_boss', body: { op: 'create', name: 'wide', members: many, yes: true } });
  const wideId = r.body.group ? r.body.group.id : null;
  const floorRefused = (r.body.refused || []).filter((w) => /rate floor/.test(w.reason));
  ok(r.status === 200 && r.body.woke.length === 8 && floorRefused.length === 17 && auths.length === aWide + 8,
    'with --yes: ONE sender wakes at most 8 per minute — 8 woken, 17 floored (posted, not billed; they read it next turn); the authorizer asked 8 times, not 25', JSON.stringify({ woke: (r.body.woke || []).length, floored: floorRefused.length, asked: auths.length - aWide }));
  const auditFloor = store.auditTail({ limit: 5000 }).filter((a) => a.kind === 'group-wake' && a.groupId === wideId && a.refused === 'rate-floor');
  ok(auditFloor.length === 17 && verdictOf(auditFloor.every((a) => /per sender|a minute|per minute/.test(a.reason))), 'every floored wake is AUDITED with the sender-budget reason', JSON.stringify(auditFloor.slice(0, 2)));
  for (const cid of many) await eng.setNotify({ by: 'user', group: wideId, member: cid, notify: 'always' });
  const aAlways = auths.length;
  r = await call('POST', '/api/agent/msg/send', { token: 'vsst_boss', body: { to: wideId, text: 'plain post into 25 always-members' } });
  ok(r.status === 409 && r.body.code === 'confirm-wakes' && r.body.wakes === 25 && auths.length === aAlways, 'a PLAIN post that would wake 25 `always` members is refused before the act too (the count said first)', JSON.stringify(r.body));
  r = await call('POST', '/api/agent/msg/send', { token: 'vsst_boss', body: { to: wideId, text: 'plain post into 25 always-members', yes: true } });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.woke.length === 0 && r.body.refused.length === 25 && auths.length === aAlways, '…confirmed, inside the same minute: 0 woken, 25 floored (the sender\'s minute is spent) — posted, never billed', JSON.stringify({ woke: r.body.woke, refused: (r.body.refused || []).length }));
  r = await call('POST', '/api/agent/msg/send', { token: TA, body: { to: 'gamma', text: 'a small one', wake: true } });
  ok(r.status === 200 && verdictOf(r.body.posted), 'CONTROL: a ≤ 5-wake send needs no --yes', JSON.stringify(r.body));

  // ── r2 finding 6: the floor survives a restart (a fresh routes module + engine over the SAME store dir) ──
  try { deliver.flush(); } catch {}
  store.close();
  const store2 = createChannelStore({ dir: path.join(dataDir, 'channels') });
  const eng2 = GE.create({ store: store2, deliver, broadcast: () => {}, now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
  const arPath = require.resolve(path.join(REPO, 'src/agent-routes.js'));
  delete require.cache[arPath];
  const AR2 = require(arPath);
  const routes2 = {};
  const app2 = { get: (p, h) => { routes2['GET ' + p] = h; }, post: (p, h) => { routes2['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
  AR2.setupAgentRoutes({
    app: app2, activeSessions: sessions,
    tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined,
    integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver,
    getGroups: () => eng2,
  });
  const aRestart = auths.length;
  r = await new Promise((resolve) => { let status = 200; routes2['POST /api/agent/msg/send']({ headers: { authorization: 'Bearer ' + TA }, body: { to: 'phi', text: 'after the restart', wake: true }, query: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } }); });
  ok(r.status === 200 && gateOf(r.body.posted) && r.body.woke.length === 0 && r.body.refused.length === 1 && gateOf(/rate floor/.test(r.body.refused[0].reason)) && auths.length === aRestart,
    'after a RESTART (fresh routes module + engine over the same store) the same sender → phi --wake is STILL floored — the floor is persisted, not an in-memory Map', JSON.stringify(r.body));
  try { deliver.flush(); } catch {}
  store2.close();

  // ── channel-withdraw verify r4 (2026-09-27): A PENDING FORK IS NOT ITS PARENT — a fork still carrying its
  // parent's conversation id (`_forkRequested`, nothing adopted yet) sent as the parent: the pair group held the
  // PARENT's id, the target's reply woke the PARENT (a billed turn on the wrong conversation, the pair bound for
  // good). Refused by name before the groups engine; the control (a patched copy whose msgCaller answers the raw
  // id) makes the pair under the parent's id.
  {
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
    const M = mutantCopies('msg-cli-fork', REPO);
    const P = 'dddddddd-4444-4000-8000-000000000009', T = 'eeeeeeee-5555-4000-8000-000000000010';
    async function forkLeg(ARmod, name) {
      const dir = path.join(ROOT, name); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      const st = createChannelStore({ dir: path.join(dir, 'channels') });
      const ros = [{ cid: P, name: 'parent', groups: ['tg1'], reachability: null }, { cid: T, name: 'target', groups: ['tg1'], reachability: null }];
      const ss = new Map([
        ['w-P', { claudeSessionId: P, name: 'parent', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P' }],
        ['w-F', { claudeSessionId: P, name: 'parent (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true }],   // the pending fork: the parent's id
        ['w-T', { claudeSessionId: T, name: 'target', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_T' }],
      ]);
      const posted = [], asked = [];
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async (peer) => { posted.push(peer.name); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
        emitPeerCard: () => {}, authorizeSpend: (req) => { asked.push(req.cid); return { ok: true, identity: { key: 'slot-1' } }; }, noteSpend: () => {}, releaseSpend: () => {} });
      let tt = Date.UTC(2026, 8, 27, 10, 0, 0);
      const ge = GE.create({ store: st, deliver: dl, broadcast: () => {}, now: () => (tt += 1000), roster: () => ros, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x) => 'claude:' + x.claudeSessionId, serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: dl, getGroups: () => ge });
      const c = (p, token, body) => new Promise((resolve) => { let status = 200; rts[p]({ headers: { authorization: 'Bearer ' + token }, body, query: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } }); });
      const s1 = await c('POST /api/agent/msg/send', 'vsst_F', { to: 'target', text: 'hello from the fork', wake: true, yes: true });
      const groups = Object.values(st.groups.live().groups);
      const wokeBySend = posted.length, askedBySend = asked.length;
      const s2 = await c('POST /api/agent/msg/send', 'vsst_T', { to: P, text: 'reply', wake: true, yes: true });
      const lst = await c('GET /api/agent/msg/groups', 'vsst_F', {});
      try { dl.flush(); } catch {}
      st.close();
      return { send: `${s1.status}:${s1.body.code || 'ok'}`, sentence: s1.body.error || '', pairHoldsParent: groups.some((g) => g.pair && (g.members || []).some((m) => (m.member || m.cid) === P)), groups: groups.length, wokeBySend, askedBySend, reply: `${s2.status}:${s2.body.code || 'ok'}`, woke: posted.slice(), list: `${lst.status}:${lst.body.code || 'ok'}` };
    }
    const fk = await forkLeg(AR, 'fork');
    ok(fk.send === '409:bad-member' && gateOf(/a fork that has not announced its own conversation id yet/.test(fk.sentence)) && fk.groups === 0 && fk.wokeBySend === 0 && fk.askedBySend === 0 && fk.list === '409:bad-member',
      `a PENDING fork's \`send --wake\` ⇒ 409 bad-member by name; no pair, nobody woken, the authorizer never asked; its \`groups\` list is refused the same way (${fk.send}; the target's own later message to the parent by id is its own act: ${fk.reply})`, JSON.stringify(fk));
    const arsrc = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    const LINE = "  const own = ownConversationIdOf(s);\n  return { job: null, cid: own.cid, cidWhy: own.why, s, id, myGroups: _myGroupIds(s, id) };";
    ok(arsrc.split(LINE).length === 2, 'the own-id line of msgCaller is present once (the control answers the raw, possibly borrowed, id)');
    const ARc = M.load('src/agent-routes.js', editAnchor(arsrc, LINE, "  return { job: null, cid: s.claudeSessionId || s.backendSessionId || null, s, id, myGroups: _myGroupIds(s, id) };", "src/agent-routes.js"), 'msgcaller-raw-id');
    const fkc = await forkLeg(ARc, 'fork-ctl');
    ok(fkc.send === '200:ok' && gateOf(fkc.pairHoldsParent) && fkc.reply === '200:ok' && verdictOf(fkc.woke.includes(P)),
      `CONTROL: the routes whose msgCaller answers the raw id let the pending fork make the pair under the PARENT's id and the target's reply WAKES THE PARENT (${JSON.stringify(fkc.woke)}) — the leg would go red`, JSON.stringify(fkc));
    for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'r4 fork control: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  }

  // ── B-0ec4 unit 2: THE ROUTE of `vibespace-msg withdraw` over the real engine — the author is the caller's own conversation, whatever
  // the body says; a job and a pending fork are refused; an empty list is a mistake, never «all»; the same text may go again after it
  {
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
    const MW = mutantCopies('msg-cli-withdraw', REPO);
    let legNo = 0;
    async function withdrawLeg(ARmod, name, GEmod = GE, hang = false) {
      const [P, T] = ['dddddddd-4444-4000-8000-0000000003', 'eeeeeeee-5555-4000-8000-0000000003'].map((x) => x + String(legNo).padStart(2, '0')); legNo++;   // each leg its own two: the routes' floor map outlives a leg, and one leg's words are no repeat of another's
      const dir = path.join(ROOT, name); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      const st = createChannelStore({ dir: path.join(dir, 'channels') });
      const ros = [{ cid: P, name: 'pilot', groups: ['tg1'], reachability: null }, { cid: T, name: 'target', groups: ['tg1'], reachability: null }];
      const ss = new Map([
        ['w-P', { claudeSessionId: P, name: 'pilot', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P' }],
        ['w-F', { claudeSessionId: P, name: 'pilot (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true }],
        ['w-T', { claudeSessionId: T, name: 'target', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_T' }],
      ]);
      const posted = [], asked = [];
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async (peer) => { posted.push(peer.name); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
        emitPeerCard: () => {}, authorizeSpend: (req) => { asked.push(req.cid); return { ok: true, identity: { key: 'slot-1' } }; }, noteSpend: () => {}, releaseSpend: () => {} });
      let tt = Date.UTC(2026, 11, 22, 3, 0, 0);
      const ge = GEmod.create({ store: st, deliver: dl, broadcast: () => {}, now: () => (tt += 1000), roster: () => ros, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } }); let cur = ge;
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x) => 'claude:' + x.claudeSessionId, serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => ({ ready: true, jobByToken: (tok) => (tok === 'jbt_P' ? { id: 'j', owner: { conversation: { id: P } } } : null), jobs: new Map() }), deliver: dl, getGroups: () => cur });
      const c = (p, token, body, query = {}) => new Promise((resolve) => { let status = 200; rts[p]({ headers: { authorization: 'Bearer ' + token }, body, query }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } }); });
      const W = 'POST /api/agent/msg/withdraw', S = 'POST /api/agent/msg/send';
      const states = (x) => (x.body.messages || []).map((m) => `${m.text}:${m.unknown ? 'unknown' : m.of.map((d) => d.name + '=' + d.state + (d.why ? '/' + d.why : '')).join(',')}`).join(' | ');
      const o = {};
      o.never = await c(W, 'vsst_P', { to: 'target' });
      const s1 = await c(S, 'vsst_P', { to: 'target', text: 'do the first thing' });
      const s2 = await c(S, 'vsst_P', { to: 'target', text: 'do the second thing' });
      const s3 = await c(S, 'vsst_T', { to: 'pilot', text: 'a word of the target' });
      o.counts = [s1, s2, s3].map((x) => x.body.yourUnread || 0).join(',');
      const gid = s1.body.group.id;
      o.job = await c(W, 'jbt_P', { to: 'target' }); o.fork = await c(W, 'vsst_F', { to: 'target' }); o.empty = await c(W, 'vsst_P', { to: 'target', ids: [] }); o.noTo = await c(W, 'vsst_P', {});
      o.asOther = await c(W, 'vsst_T', { to: gid, by: P, from: P });   // the target names the pilot in the body: only the target's own message goes
      o.asOtherSaid = states(o.asOther);
      const read = async (tok, limit) => (await c('GET /api/agent/msg/read', tok, {}, { group: gid, ...(limit ? { limit } : {}) })).body.records;
      const first = (await read('vsst_P')).find((r) => r.text === 'do the first thing');
      const word = (await read('vsst_T', 1)).find((r) => r.text === 'a word of the target');   // its own newest line alone: a page that showed it the pilot's messages would be their reading
      o.others = states(await c(W, 'vsst_P', { to: gid, ids: [word ? word.at : 0] }));   // the target's message, named by the pilot
      o.byNumber = states(await c(W, 'vsst_P', { to: 'target', ids: [String(first.at)] }));
      o.again = (await c(S, 'vsst_P', { to: 'target', text: 'do the second thing' })).status;   // still waiting there: not resent
      o.rest = states(await c(W, 'vsst_P', { to: 'target' }));
      const seenByT = (await read('vsst_T')).filter((r) => r.kind === 'message' && r.from === 'pilot');
      o.record = seenByT.length === 2 && seenByT.every((r) => /^\[taken back by pilot at .*, before you read it\]$/.test(r.text)) && JSON.stringify(seenByT).indexOf('thing') < 0;
      const seenByP = (await read('vsst_P')).find((r) => r.at === first.at);
      o.own = seenByP.text === 'do the first thing' && seenByP.delivery[0].state === 'taken-back' && seenByP.delivery[0].by === 'pilot';
      o.resend = (await c(S, 'vsst_P', { to: 'target', text: 'do the second thing' })).status;
      // one nobody can vouch for (the index holds `maybe`, as the engine writes it for a copy that had gone out once): said so by the read and by a second ask
      await st.groups.update((gr) => { for (const t of Object.values(gr.groups[gid].takenBack)) if (t.of[T]) t.of[T].maybe = true; });
      const rowU = (await read('vsst_P')).find((r) => r.at === first.at).delivery[0], askU = (await c(W, 'vsst_P', { to: 'target', ids: [String(first.at)] })).body.messages[0].of[0];
      o.unsure = `${rowU.state} ${rowU.maybe === true} · ${askU.why} ${askU.maybe === true}`;
      // the floor stands for one message, asked as it is now: words the belt changed on their way in; a copy that came back after the answer; another message of the same words that still waits
      const say = (text, tok = 'vsst_P') => c(S, tok, { to: 'target', text }), at = async (text) => (await read('vsst_P')).filter((r) => r.kind === 'message' && r.from === 'pilot' && r.text.includes(text)).map((r) => String(r.at));
      const KEYED = 'rotate ' + ['gh', 'p_' + 'a1B2'.repeat(9)].join('') + ' and ' + ['xo', 'xb-1234567890-' + 'abcdefghij'.repeat(2)].join('') + ' now';
      const k1 = await say(KEYED), kept = ge.read({ by: P, group: gid }).records.pop().text; await c(W, 'vsst_P', { to: 'target' });
      o.belted = `${k1.status} ${kept !== KEYED} ${(await say(KEYED)).status}`;
      const f1 = await say('do the fourth thing'), r4 = (await at('do the fourth thing')).pop(), id4 = ge.read({ by: P, group: gid }).records.find((r) => String(r.at) === r4).vendorId; o.stands = (await say('do the fourth thing')).status;
      await st.groups.update((gr) => { const g = gr.groups[gid]; g.takenBack = { ...g.takenBack, [id4]: { by: P, of: { [T]: { at: Number(r4) + 1 } } } }; });   // the queue's own answer, after the ask was answered «asked»
      o.later = `${f1.status} ${(await say('do the fourth thing')).status}`;
      const m1 = (await at('do the fourth thing')).pop(); await say('something else'); const again = (await say('do the fourth thing')).status; await c(W, 'vsst_P', { to: 'target', ids: [m1] });
      o.twice = `${again} ${(await say('do the fourth thing')).status}`;   // the older of two is gone; the newer waits
      const ofJob = await say('a word of the job', 'jbt_P'), ofSelf = await say('a word of its own'); o.jobTold = `${ofJob.status} ${ofJob.body.yourUnread === undefined} ${Number(ofSelf.body.yourUnread) >= 2}`;
      if (hang) {   // the log that the count is read from hangs: «posted» is answered without it. The bound is read off the timer the route sets beside the ask (in the same step), and met by hand
        let release = null, bound = null; const order = [], timer = globalThis.setTimeout;
        cur = { ...ge, ownUnread: () => { globalThis.setTimeout = (fn, ms, ...with_) => { bound = { ms, meet: () => fn(...with_) }; globalThis.setTimeout = timer; return null; }; queueMicrotask(() => { globalThis.setTimeout = timer; }); return new Promise((r) => { release = r; }); } };
        const p = say('a word while the log hangs').then((x) => order.push(`${x.status} ${x.body.yourUnread || 'no count'}`)), turns = async (n) => { for (let i = 0; i < n && !order.length; i++) await new Promise((r) => setImmediate(r)); };
        for (let i = 0; i < 20000 && !release; i++) await new Promise((r) => setImmediate(r)); if (!release) throw new Error('NOT FORMED: the count was never asked');
        await turns(50); order.push(bound ? `the bound of ${bound.ms} ms` : 'no bound'); if (bound) { const n = order.length; bound.meet(); for (let i = 0; i < 2000 && order.length === n; i++) await new Promise((r) => setImmediate(r)); }
        order.push('the log answers'); release({ n: 5, more: false }); await p; cur = ge; o.hung = order.join(' · ');
      }
      const look = async (more) => { cur = { ...ge, ownUnread: async () => ({ n: 3, more }) }; const x = (await say(`a word more, ${more}`)).body; cur = ge; return `${x.yourUnread}${x.yourUnreadMore === undefined ? '' : `/${x.yourUnreadMore}`}`; }; o.more = `${await look(true)} ${await look(false)}`;   // a look that was full says so on its way out
      o.quiet = posted.length === 0 && asked.length === 0;
      const broke = []; for (const e of [Object.assign(new Error('EIO: /the/data/groups.json'), { code: 'E-LOG' }), new TypeError('of /the/data'), null]) { cur = { ...ge, takeBack: async () => { throw e; } }; const x = await c(W, 'vsst_P', { to: 'target' }); broke.push(`${x.status} ${x.body.error}`); } cur = ge; o.broke = broke.join(' · ');
      try { dl.flush(); } catch {}
      st.close();
      return o;
    }
    const w = await withdrawLeg(AR, 'withdraw');
    ok(w.never.status === 200 && w.never.body.group === null && w.never.body.messages.length === 0, 'withdraw where nothing was ever sent: a plain empty answer, no group made', JSON.stringify(w.never.body));
    ok(w.counts === '0,2,0', 'the send answer names the count from the second waiting message on, and never the other side\'s', w.counts);
    ok(w.job.status === 403 && w.job.body.code === 'job-token' && w.fork.status === 409 && w.fork.body.code === 'bad-member', 'a job token and a pending fork are refused by name', JSON.stringify([w.job.body, w.fork.body]));
    ok(w.empty.status === 400 && w.empty.body.code === 'bad-request' && w.noTo.status === 400, 'an empty list of messages is refused, never read as «all of them»', JSON.stringify([w.empty.body, w.noTo.body]));
    ok(w.asOtherSaid === 'a word of the target:pilot=taken-back', 'the author is the caller\'s own conversation: a sender named in the body changes nothing', w.asOtherSaid);
    ok(w.others === ':unknown', 'a message of somebody else, named by its number, is no message of the caller', w.others);
    ok(w.byNumber === 'do the first thing:target=taken-back' && w.rest === 'do the second thing:target=taken-back', 'by its number one goes and the other stays; unnamed, the rest goes', JSON.stringify([w.byNumber, w.rest]));
    ok(w.record && w.own, 'the receiver\'s read keeps both rows as taken back, without a word of them; the sender still reads them, with the state', JSON.stringify([w.record, w.own]));
    ok(w.again === 429 && w.resend === 200, 'the same text is not resent while it waits there, and goes again at once after it was taken back', JSON.stringify([w.again, w.resend]));
    ok(w.unsure === 'taken-back true · already true', 'a copy that may have been read is told so by the read\'s row and by a second take-back: an uncertain case never reads as certain', w.unsure);
    ok(w.quiet, 'nobody was woken and nothing was asked of the spend guard in the whole scene');
    const src = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    const cBody = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'c.ge.takeBack({ by: c.cid, to,', 'c.ge.takeBack({ by: req.body.by || c.cid, to,', 'src/agent-routes.js'), 'by-from-body'), 'withdraw-ctl-by');
    ok(/do the (first|second) thing:target=taken-back/.test(cBody.asOtherSaid), 'CONTROL: a route that reads the author from the body lets the target take the pilot\'s messages back', cBody.asOtherSaid);
    const cAlways = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(editAnchor(src, 'if (own && own.n >= 2) r = {', 'if (own) r = {', 'src/agent-routes.js'), ', ...(r.yourUnreadMore ? { yourUnreadMore: true } : {})', '', 'src/agent-routes.js'), 'count-always'), 'withdraw-ctl-count');
    ok(cAlways.counts === '1,2,1', 'CONTROL: a route that always says the count says it at one', cAlways.counts);
    ok(w.more === '3/true 3' && cAlways.more === '3 3', 'a look that was full reaches the sender beside the count, and only then — CONTROL (left out of the answer): «3» said of three or more', JSON.stringify([w.more, cAlways.more]));
    ok(w.belted === '200 true 200' && w.stands === 429 && w.later === '200 200', 'a text the belt changed on its way in, and a copy its queue gave back after the answer: the same text goes again; one that stands is not repeated', JSON.stringify([w.belted, w.stands, w.later]));
    ok(w.twice === '200 429', 'the older of two messages of the same words taken back: the newer still waits, and a third is not sent', w.twice);
    ok(w.jobTold === '200 true true', 'a job that sends is not told of the verb it may not run; its conversation is', w.jobTold);
    const cFloor = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, ' && !takenBackSince(ge, rate)) return', ') return', 'src/agent-routes.js'), 'floor-kept'), 'withdraw-ctl-floor');
    ok(cFloor.resend === 429 && cFloor.belted === '200 true 429' && cFloor.later === '200 429', 'CONTROL: with the identical-text floor kept, the text taken back cannot be sent again', JSON.stringify([cFloor.resend, cFloor.belted, cFloor.later]));
    const cAny = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'ge.takenBackWhole(rate.gid, rate.rec) === true; }', 'Object.keys(ge.get(rate.gid).takenBack || {}).length > 0; }', 'src/agent-routes.js'), 'floor-any'), 'withdraw-ctl-any');
    ok(cAny.twice === '200 200', 'CONTROL: a floor that any take-back lifts sends the words a third time while the second still waits', cAny.twice);
    const cJob = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, "const own = !who.job && typeof ge.ownUnread === 'function'", "const own = typeof ge.ownUnread === 'function'", 'src/agent-routes.js'), 'job-told'), 'withdraw-ctl-job');
    ok(cJob.jobTold === '200 false true', 'CONTROL: a route that does not ask who sends tells a job to run a verb it is refused', cJob.jobTold);
    const hung = await withdrawLeg(AR, 'withdraw-hung', GE, true), cHung = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'await within(ge.ownUnread(r.group.id, myCid), OWN_UNREAD_WAIT_MS, null)', 'await ge.ownUnread(r.group.id, myCid)', 'src/agent-routes.js'), 'waits-for-the-count'), 'withdraw-ctl-hung', GE, true);
    ok(hung.hung === 'the bound of 1000 ms · 200 no count · the log answers' && cHung.hung === 'no bound · the log answers · 200 5', 'a message that was posted is answered at the bound, one second, though the count beside it never comes — CONTROL (the count waited for): the sender hears nothing until the log answers, and would send it again', JSON.stringify([hung.hung, cHung.hung]));
    ok(w.broke === "500 the take-back failed (E-LOG) · 500 the take-back failed (TypeError) · 500 the take-back failed (an error)", 'an engine that fails: the agent hears the error\'s code, else its name, never its message', w.broke);
    const FORK = "  const own = ownConversationIdOf(s);\n  return { job: null, cid: own.cid, cidWhy: own.why, s, id, myGroups: _myGroupIds(s, id) };";
    const cFence = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(editAnchor(editAnchor(src, "  if (c.job) return res.status(403).json({ error: JOB_NO_WITHDRAW, code: 'job-token' });\n", '', 'src/agent-routes.js'), FORK, "  return { job: null, cid: s.claudeSessionId || s.backendSessionId || null, s, id, myGroups: _myGroupIds(s, id) };", 'src/agent-routes.js'), "the take-back failed (${(err && (err.code || err.name)) || 'an error'})", 'the take-back failed (${err && err.message})', 'src/agent-routes.js'), 'no-fence'), 'withdraw-ctl-fence');
    ok(cFence.job.status === 200 && /do the (first|second) thing/.test(JSON.stringify(cFence.job.body)) && cFence.fork.status === 200 && /\/the\/data/.test(cFence.broke), 'CONTROLS (the job not asked; a fork\'s borrowed id taken; the error by its message): a job takes back what its conversation wrote, a fork passes for its parent, a path stands in the answer', JSON.stringify([cFence.job.status, cFence.fork.status, cFence.broke]));
    const cEmpty = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, 'ids.length > 0 && ids.length <= 200 &&', 'ids.length <= 200 &&', 'src/agent-routes.js'), 'empty-list'), 'withdraw-ctl-empty');
    ok(cEmpty.empty.status === 200, 'CONTROL: without the length check an empty list is taken as an ask', JSON.stringify(cEmpty.empty.body));
    const cSure = await withdrawLeg(MW.load('src/agent-routes.js', editAnchor(src, "...(d.by ? { by: msgName(d.by) } : {}), ...(d.maybe ? { maybe: true } : {}) })));", "...(d.by ? { by: msgName(d.by) } : {}) })));", 'src/agent-routes.js'), 'maybe-dropped'), 'withdraw-ctl-maybe');
    ok(cSure.unsure === 'taken-back false · already true', 'CONTROL: a read row without the mark reads as certain', cSure.unsure);
    const cSecond = await withdrawLeg(AR, 'withdraw-ctl-second', MW.load('src/server/groups-engine.js', editAnchor(fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf-8'), "...(Number.isFinite(v.at) ? { at: v.at } : {}), ...(v.maybe ? { maybe: true } : {}) }); continue; }", "...(Number.isFinite(v.at) ? { at: v.at } : {}) }); continue; }", 'src/server/groups-engine.js'), 'second-ask-certain'));
    ok(cSecond.unsure === 'taken-back true · already false', 'CONTROL: an engine that drops the mark of an earlier take-back says the second time that it is certain', cSecond.unsure);
    for (const c of copiesCensus(MW.files, MW.dir, REPO, { minCopies: 8, label: 'withdraw controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  }

  // ── channel-withdraw verify r5 (2026-09-27): THE OTHER SIDE OF THE FORK RULE — a pending fork as a TARGET, as a
  // JOB OWNER, as a WINDOW-SHARE target. r4 guarded the fork as a SENDER; the roster (server.js `liveSessions`,
  // agent-routes `_msgEndpoints`) still listed it under its PARENT's id with its own name: with the parent not
  // live, a third session's `send --wake "<fork>"` minted the pair under the PARENT's id and authorized a billed
  // turn on the parent (reproduced over the real engine); with the parent live, every message to the parent was
  // refused `ambiguous`. `jobsCaller` read the raw status key: a job the fork made was OWNED by the parent, every
  // notification a billed turn on the parent, for good. ONE predicate now — claude-lock-capture's `addressableId`.
  {
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
    const M5 = mutantCopies('msg-cli-fork-r5', REPO);
    const LC = require(path.join(REPO, 'src/claude-lock-capture.js'));
    const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
    const P = 'aaaaaaaa-1111-4000-8000-000000000021', T = 'bbbbbbbb-2222-4000-8000-000000000022';
    const rosterOf = (LCmod, ss) => () => { const out = []; for (const [id, s] of ss) { const cid = LCmod.addressableId(s); if (!cid) continue; out.push({ cid, name: s.name || null, groups: ['tg1'], webuiId: id, reachability: null }); } return out; };   // server.js's liveSessions shape, through the SAME predicate
    async function targetLeg(ARmod, LCmod, name, { parentLive, held = false }) {
      const dir = path.join(ROOT, name); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      const st = createChannelStore({ dir: path.join(dir, 'channels') });
      const ss = new Map([
        ...(parentLive ? [['w-P', { claudeSessionId: P, backend: 'claude', name: 'parent', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P', _initialGroupId: 'tg1' }]] : []),
        ['w-F', { claudeSessionId: P, backend: 'claude', name: 'parent (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true, _initialGroupId: 'tg1' }],
        ['w-T', { claudeSessionId: T, backend: 'claude', name: 'target', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_T', _initialGroupId: 'tg1' }],
      ]);
      const asked = [];
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: (cid) => (cid === P && !parentLive ? null : { name: cid, socketPath: '/dev/null' }), postToPeer: async () => ({ ok: true }), postChannelEvent: async () => ({ ok: false }) },
        emitPeerCard: () => {}, authorizeSpend: (req) => { asked.push(req.cid); return { ok: true, identity: { key: 'slot-1' } }; }, noteSpend: () => {}, releaseSpend: () => {} });
      let tt = Date.UTC(2026, 8, 27, 10, 0, 0);
      const ge = GE.create({ store: st, deliver: dl, broadcast: () => {}, now: () => (tt += 1000), roster: rosterOf(LCmod, ss), groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
      const tasks = { groupsForSession: ({ initialGroupId }) => (initialGroupId ? [{ id: initialGroupId }] : []), _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => ({ externalVisibility: 'none' }),
        ...(held ? { unreadRefusal: (act) => `Task Groups: ${act} was refused — task-groups.json in VibeSpace's data folder could not be read (EIO) (a stand-in)` } : {}) };   // B-0248 step 3 (d): the store HELD unread
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks,
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x, id) => (x.claudeSessionId ? 'claude:' + x.claudeSessionId : 'webui:' + id), serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: dl, getGroups: () => ge });
      const c = (p, token, body) => new Promise((resolve) => { let status = 200; Promise.resolve(rts[p]({ headers: { authorization: 'Bearer ' + token }, body, query: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } })).catch((e) => resolve({ status: 500, body: { error: e.message } })); });
      const peers = await c('GET /api/agent/msg/peers', 'vsst_T', {});
      const forkListed = (peers.body.peers || []).some((x) => x.name === 'parent (fork)');
      const s1 = await c('POST /api/agent/msg/send', 'vsst_T', { to: 'parent (fork)', text: 'for the fork', wake: true, yes: true });
      const s2 = parentLive ? await c('POST /api/agent/msg/send', 'vsst_T', { to: P, text: 'for the parent by id', wake: true, yes: true }) : { status: 0, body: {} };
      const groups = Object.values(st.groups.live().groups);
      try { dl.flush(); } catch {}
      st.close();
      return { forkListed, toFork: `${s1.status}:${s1.body.code || 'ok'}`, toForkWords: String(s1.body.error || ''), toParent: `${s2.status}:${s2.body.code || 'ok'}`, pairHoldsParent: groups.some((g) => g.pair && (g.members || []).some((m) => m.member === P)), askedOnParent: asked.filter((x) => x === P).length };
    }
    const dead = await targetLeg(AR, LC, 'r5-target-dead', { parentLive: false });
    ok(!dead.forkListed && dead.toFork === '404:unreachable' && !dead.pairHoldsParent && dead.askedOnParent === 0,
      `the parent NOT live: a pending fork is not a peer, a wake to it by name is \`unreachable\`, no pair under the parent's id, the authorizer never asked for the parent (${JSON.stringify(dead)})`);
    // B-0248 step 3 (d, r1443): THE SAME MISS while the Task Groups store is HELD unread — reach is judged on the groups, and those are
    // UNKNOWN then, never «no groups»: the held line by name (503 TASK_GROUPS_UNREAD), reach still closed (no pair, nobody asked).
    // RED (anchored): a copy without the held line answers «outside your reach» (404 unreachable), the release's words
    const heldL = await targetLeg(AR, LC, 'r5-target-held', { parentLive: false, held: true });
    ok(heldL.toFork === '503:TASK_GROUPS_UNREAD' && gateOf(/Task Groups: this message \(who it can reach is judged by Task Group\) was refused — task-groups\.json/.test(heldL.toForkWords)) && !heldL.pairHoldsParent && heldL.askedOnParent === 0,
      `a reach miss while the Task Groups store is held says the held line by name (503 TASK_GROUPS_UNREAD), never «outside your reach»; reach stays closed (${JSON.stringify(heldL)})`);
    const arSrcH = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    const { anchored } = await import('./scratch.mjs');   // already loaded by mutant-copy above: no new effect
    const ARheldOff = M5.load('src/agent-routes.js', anchored(arSrcH, "  if (code === 'unreachable' && heldReach(res)) return;\n", '', 'the held reach line'), 'held-off');
    const heldX = await targetLeg(ARheldOff, LC, 'r5-target-held-red', { parentLive: false, held: true });
    ok(heldX.toFork === '404:unreachable', `CONTROL (a copy without the held line): the held store's miss reads «outside your reach» (404 unreachable — red) (${heldX.toFork})`);
    // r1699 (2): THE LEGACY DIRECT LANE (an instance with no groups engine) says the same held line — RED (anchored): the cut line
    const legacyLeg = async (ARmod, held) => {
      const ss = new Map([['w-S', { claudeSessionId: T, backend: 'claude', name: 'sender', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_S', _initialGroupId: 'tg1' }]]);
      const tasks = { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null,
        ...(held ? { unreadRefusal: (act) => `Task Groups: ${act} was refused — task-groups.json in VibeSpace's data folder could not be read (EIO) (a stand-in)` } : {}) };
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks,
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x, id) => (x.claudeSessionId ? 'claude:' + x.claudeSessionId : 'webui:' + id), serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: { deliverToConversation: async () => ({ ok: false, reason: 'a stand-in' }) }, getGroups: () => null });
      const r = await new Promise((resolve) => { let status = 200; Promise.resolve(rts['POST /api/agent/msg/send']({ headers: { authorization: 'Bearer vsst_S' }, body: { to: 'nobody here', text: 'hello' }, query: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } })).catch((e) => resolve({ status: 500, body: { error: e.message } })); });
      return `${r.status}:${r.body.code || (r.body.error ? 'error' : 'ok')}`;
    };
    const lg = await legacyLeg(AR, true), lgOpen = await legacyLeg(AR, false);
    ok(lg === '503:TASK_GROUPS_UNREAD' && lgOpen === '404:error', `the legacy direct lane (no groups engine): a miss while the store is held says the held line (503 TASK_GROUPS_UNREAD); not held it is the release's 404 (${lg} / ${lgOpen})`);
    const ARlegacyOff = M5.load('src/agent-routes.js', anchored(arSrcH, "  if (!reachable.length) { if (heldReach(res)) return; return res.status(404)", "  if (!reachable.length) { return res.status(404)", 'the legacy lane\'s held line'), 'legacy-held-off');
    const lgX = await legacyLeg(ARlegacyOff, true);
    ok(lgX === '404:error', `CONTROL (a copy without the legacy lane's held line): the held store's miss reads «not visible to you» (404 — red) (${lgX})`);
    const live = await targetLeg(AR, LC, 'r5-target-live', { parentLive: true });
    ok(!live.forkListed && live.toFork === '404:unreachable' && live.toParent === '200:ok' && live.askedOnParent === 1,
      `the parent live: the fork is not a peer and the PARENT is reachable by id (it was \`ambiguous\` beside its pending fork) — its own wake is its own (${JSON.stringify(live)})`);
    const lcsrc = fs.readFileSync(path.join(REPO, 'src/claude-lock-capture.js'), 'utf-8');
    const PRED = "  return cid && !liveForkPending(session) ? cid : null;";
    ok(lcsrc.split(PRED).length === 2, 'addressableId\'s own-id line is present once (the control answers the raw, possibly borrowed, id)');
    const LCc = M5.load('src/claude-lock-capture.js', editAnchor(lcsrc, PRED, "  return cid;", "src/claude-lock-capture.js"), 'addressable-raw');
    const arsrc5 = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    const EP = "    const cid = addressableId(t);\n    if (!cid) continue;";
    ok(arsrc5.split(EP).length === 2, '_msgEndpoints reads the endpoint id through addressableId, once');
    const ARc5 = M5.load('src/agent-routes.js', editAnchor(arsrc5, EP, "    const cid = t.claudeSessionId || t.backendSessionId;\n    if (!cid) continue;", "src/agent-routes.js"), 'endpoints-raw');
    const deadC = await targetLeg(ARc5, LCc, 'r5-target-dead-ctl', { parentLive: false });
    ok(gateOf(deadC.forkListed) && deadC.toFork === '200:ok' && gateOf(deadC.pairHoldsParent) && deadC.askedOnParent === 1,
      `CONTROL: the raw-id roster + endpoints list the fork under the parent's id, mint the pair under the PARENT and authorize a billed turn on it (${JSON.stringify(deadC)}) — the leg would go red`);
    const liveC = await targetLeg(ARc5, LCc, 'r5-target-live-ctl', { parentLive: true });
    ok(liveC.toParent === '400:ambiguous', `CONTROL: with the raw roster the parent itself is \`ambiguous\` beside its pending fork (${liveC.toParent})`);
    // server.js's roster reads the SAME predicate (the suite cannot boot server.js: the line is pinned by name)
    const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf-8');
    ok(gateOf(/for \(const \[id, s\] of sessions\(\)\) \{\n(?:\s*\/\/[^\n]*\n)*\s*const cid = addressableId\(s\);\n\s*if \(!cid\) continue;/.test(fs.readFileSync(path.join(REPO, 'src/server/roster-pass.js'), 'utf-8'))) && gateOf(/sessionRoster\(\{ sessions: \(\) => activeSessions, tasks: \(\) => tasks, addressableId, /.test(srv)) && verdictOf(/const \{ addressableId \} = require\('\.\/src\/claude-lock-capture'\)/.test(srv)), 'PIN: server.js\'s liveSessions roster (the groups engine\'s + the channels engine\'s) reads each row\'s id through addressableId (lane roster-per-pass: the builder is src/server/roster-pass.js sessionRoster, handed server.js\'s addressableId)');

    // THE JOB OWNER: a pending fork's `vibespace-job run` — refused by name; the control records the parent as the owner
    async function jobLeg(ARmod, name) {
      const dir = path.join(ROOT, name); fs.mkdirSync(dir, { recursive: true });
      const ss = new Map([
        ['w-P', { claudeSessionId: P, backend: 'claude', name: 'parent', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P', _initialGroupId: 'tg1', createdAt: 1 }],
        ['w-F', { claudeSessionId: P, backend: 'claude', name: 'parent (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true, _initialGroupId: 'tg1', createdAt: 2 }],
      ]);
      const posted = [];
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: (cid) => ({ name: cid, socketPath: '/dev/null' }), postToPeer: async (peer) => { posted.push(peer.name); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
        emitPeerCard: () => {}, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' } }), noteSpend: () => {}, releaseSpend: () => {} });
      const jm = new JobManager({ dataDir: dir, broadcast() {}, notifyUser() {}, log() {}, deliverToConversation: (cid, text, o) => dl.deliverToConversation(cid, text, o), groupNotifyFor: () => null, notifyGlobal: () => true });
      jm.init();
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks: { groupsForSession: ({ initialGroupId }) => (initialGroupId ? [{ id: initialGroupId }] : []), _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x, id) => (x.claudeSessionId ? 'claude:' + x.claudeSessionId : 'webui:' + id), serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver: dl, getGroups: () => null });
      const c = (p, token, body) => new Promise((resolve) => { let status = 200; Promise.resolve(rts[p]({ headers: { authorization: 'Bearer ' + token }, body, query: {}, params: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } })).catch((e) => resolve({ status: 500, body: { error: e.message } })); });
      const r = await c('POST /api/agent/jobs', 'vsst_F', { kind: 'cron', name: 'fork-job', schedule: { everyMs: 3600000 }, action: { type: 'notify', text: 'tick' } });
      const job = r.body && r.body.job ? jm.jobs.get(r.body.job.id) : null;
      if (job) { jm._notifyOwner(job, { what: 'an event' }); await new Promise((z) => setTimeout(z, 30)); }
      const rP = await c('POST /api/agent/jobs', 'vsst_P', { kind: 'cron', name: 'parent-job', schedule: { everyMs: 3600000 }, action: { type: 'notify', text: 'tick' } });
      jm.shutdown(); for (const t of jm._timers) clearInterval(t);
      try { dl.flush(); } catch {}
      return { create: `${r.status}:${r.body.code || (r.body.success ? 'ok' : r.body.error)}`, sentence: r.body.error || '', ownerIsParent: !!(job && job.owner && job.owner.conversation && job.owner.conversation.id === P), postedOnParent: posted.filter((x) => x === P).length, parentCreates: `${rP.status}:${rP.body.success ? 'ok' : rP.body.error}`, parentOwner: rP.body && rP.body.job && rP.body.job.owner ? rP.body.job.owner.conversation : null };
    }
    const jb = await jobLeg(AR, 'r5-job');
    ok(jb.create === '409:bad-member' && gateOf(/a fork that has not announced its own conversation id yet/.test(jb.sentence)) && !jb.ownerIsParent && jb.postedOnParent === 0 && jb.parentCreates === '200:ok',
      `a PENDING fork's job creation ⇒ 409 bad-member by name — no job owned by the parent, no billed notification on the parent; the parent's own creation stands (${JSON.stringify(jb)})`);
    // B-55dc ⋈ B-70f9 (lg-text-legs-3, the -moved2 meeting; 主开发 23:42Z: one leg that throws on the SECOND entry and reads the
    // named reply): the create route is entered AGAIN once the creator's membership was READ — readMembership defers the first
    // entry while tasks.membershipRead's promise is open. A throw on the second entry is answered by name (500 create-failed,
    // B-70f9's sentence) because the re-entry goes through the same door (answersEveryThrow). RED: a copy whose re-entry calls
    // the bare handler — the throw goes nowhere (an unhandled rejection) and no reply ever comes. No clock: the leg ends on the
    // reply or on that rejection, whichever comes.
    async function reentryLeg(ARmod, name) {
      const dir = path.join(ROOT, name); fs.mkdirSync(dir, { recursive: true });
      const ss = new Map([['w-R', { claudeSessionId: 'c-reentry', backend: 'claude', name: 'reentry', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_R', createdAt: 1 }]]);
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) },
        emitPeerCard: () => {}, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' } }), noteSpend: () => {}, releaseSpend: () => {} });
      const jm = new JobManager({ dataDir: dir, broadcast() {}, notifyUser() {}, log() {}, deliverToConversation: () => ({ ok: true }), groupNotifyFor: () => null, notifyGlobal: () => true });
      jm.init();
      let creates = 0, reads = 0;
      jm.create = () => { creates++; throw new Error('the store refused on the second entry'); };
      const tasks = { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null,
        membershipRead: () => { reads++; return reads === 1 ? new Promise((z) => setImmediate(z)) : null; } };   // the first ask: still being read
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks,
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x, id) => 'claude:' + (x.claudeSessionId || id), serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver: dl, getGroups: () => null });
      const stray = []; let onRej = null; const warn = console.warn; console.warn = () => {};
      try {
        const reply = await new Promise((resolve) => {
          onRej = (e) => { stray.push(String((e && e.message) || e)); resolve(null); };
          process.on('unhandledRejection', onRej);
          let status = 200;
          rts['POST /api/agent/jobs']({ headers: { authorization: 'Bearer vsst_R' }, body: { kind: 'cron', name: 'reentry-job', schedule: { everyMs: 3600000 }, action: { type: 'notify', text: 'tick' } }, query: {}, params: {} },
            { headersSent: false, status(x) { status = x; return this; }, json(o) { this.headersSent = true; resolve({ status, body: o }); return this; } });
        });
        return { reply, reads, creates, stray };
      } finally { process.off('unhandledRejection', onRej); console.warn = warn; jm.shutdown(); for (const t of jm._timers) clearInterval(t); try { dl.flush(); } catch {} }
    }
    const re = await reentryLeg(AR, 'b55-reentry');
    ok(gateOf(re.reply) && re.reply.status === 500 && re.reply.body.code === 'create-failed' && gateOf(/^the job create failed on the hub: the store refused on the second entry/.test(re.reply.body.error)) && re.reads === 1 && re.creates === 1 && re.stray.length === 0,
      `B-55dc ⋈ B-70f9: a throw on the create route's SECOND entry (after the membership read) is answered by name — ${re.reply ? re.reply.status + ' ' + re.reply.body.code : 'no reply'} (${JSON.stringify(re)})`);
    const RE = 'readMembership(req, res, answersEveryThrow(jobsCreateRoute), a.session, a.sessionId)';
    const MR = mutantCopies('msg-cli-reentry', REPO);   // the plant proves itself: a copy that changes nothing fails by name
    const ARbare = MR.load('src/agent-routes.js', editAnchor(arsrc5, RE, 'readMembership(req, res, jobsCreateRoute, a.session, a.sessionId)', "src/agent-routes.js"), 'reentry-bare');
    const reRed = await reentryLeg(ARbare, 'b55-reentry-red');
    ok(reRed.reply === null && reRed.creates === 1 && verdictOf(reRed.stray.some((m) => /the store refused on the second entry/.test(m))),
      `RED CONTROL: the re-entry through the bare handler — the throw is an unhandled rejection, no reply ever comes (${JSON.stringify(reRed)})`);
    for (const c of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: 'B-55dc re-entry control: ' })) ok(verdictOf(c.pass), c.name, c.detail);
    const JC = "  const own = ownConversationIdOf(s);\n  return {\n    conversationId: own.cid, borrowed: own.cid ? null : (own.why === FORK_PENDING ? own.why : null),";
    ok(arsrc5.split(JC).length === 2, 'jobsCaller reads the caller\'s conversation through ownConversationIdOf, once (the control reads the raw status key)');
    const ARj = M5.load('src/agent-routes.js', editAnchor(arsrc5, JC, "  return {\n    conversationId: key.startsWith('webui:') ? null : key.slice(key.indexOf(':') + 1), borrowed: null,", "src/agent-routes.js"), 'jobscaller-raw');
    const jbc = await jobLeg(ARj, 'r5-job-ctl');
    ok(jbc.create === '200:ok' && gateOf(jbc.ownerIsParent) && jbc.postedOnParent === 1, `CONTROL: the raw-key jobsCaller records the PARENT as the fork's job owner and its first notification is a billed post on the parent (${JSON.stringify(jbc)}) — the leg would go red`);

    // THE WINDOW-SHARE REQUEST (the owner's "ask <agent> to take control"): a pending fork is refused by name — the wake and the stash landed on the parent
    {
      const WR = require(path.join(REPO, 'src/server/window-request.js'));
      const ss = new Map([['w-F', { claudeSessionId: P, backend: 'claude', name: 'parent (fork)', _forkRequested: true }], ['w-P', { claudeSessionId: P, backend: 'claude', name: 'parent' }]]);
      const stashed = [];
      const engine = { reachOf: () => ({ handle: 'h1', label: 'Calc' }), grantReach: () => ({ granted: { changed: true }, modeInfo: {} }), endHold: () => false };
      const dlv = { stashFor: (cid) => { stashed.push(cid); return { stored: true }; }, deliverToConversation: async () => ({ ok: true }) };
      const wr = WR.create({ engine, deliver: dlv, activeSessions: ss, log: { log() {}, warn() {} } });
      let err = null; try { await wr.request({ handle: 'h1', sessionId: 'w-F', wake: true }); } catch (e) { err = e; }
      const rp = await wr.request({ handle: 'h1', sessionId: 'w-P', wake: false });
      ok(gateOf(err) && err.code === 'fork_pending' && gateOf(/fork that has not announced/.test(err.message)) && stashed.length === 1 && gateOf(rp.ok) && rp.delivered === 'next-turn', `a window-share request to a pending fork is refused by its OWN code (verify r6: the client worded no_conversation as "say something to it first"); the parent's own is served (${err && err.code}: ${err && err.message.slice(0, 60)})`);
      const wsrc = fs.readFileSync(path.join(REPO, 'src/server/window-request.js'), 'utf-8');
      const WL = "    if (liveForkPending(s)) throw namedError('fork_pending',";
      ok(wsrc.split(WL).length === 2, 'the window-request guard is present once');
      const WRc = M5.load('src/server/window-request.js', editAnchor(wsrc, WL, "    if (false) throw namedError('fork_pending',", "src/server/window-request.js"), 'winreq-raw');
      const stashed2 = [];
      const wr2 = WRc.create({ engine, deliver: { stashFor: (cid) => { stashed2.push(cid); return { stored: true }; }, deliverToConversation: async () => ({ ok: true }) }, activeSessions: ss, log: { log() {}, warn() {} } });
      const r2 = await wr2.request({ handle: 'h1', sessionId: 'w-F', wake: false });
      ok(gateOf(r2.ok) && stashed2[0] === P, 'CONTROL: without the guard the fork\'s request is stashed for the PARENT\'s conversation — the leg would go red');
    }
    // THE FOR-YOU ITEM (`vibespace-ask`): a pending fork's item was keyed under the PARENT's status key for good — the
    // owner's reply (typed by the item's key) went into the parent. Keyed under the fork's own placeholder now.
    {
      const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
      async function askLeg(ARmod, name) {
        const dir = path.join(ROOT, name); fs.mkdirSync(dir, { recursive: true });
        const ut = new UserTodoManager({ dataDir: dir });
        const ss = new Map([
          ['w-P', { claudeSessionId: P, backend: 'claude', name: 'parent', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P', pty: {} }],
          ['w-F', { claudeSessionId: P, backend: 'claude', name: 'parent (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true, pty: {} }],
        ]);
        const key = (x, id) => (x.claudeSessionId ? 'claude:' + x.claudeSessionId : 'webui:' + id);
        const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
        ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null },
          sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: ut, sessionStatusKey: key, serverSetting: () => undefined,
          integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getGroups: () => null });
        const c = (token, body) => new Promise((resolve) => { let status = 200; Promise.resolve(rts['POST /api/agent/user-todo']({ headers: { authorization: 'Bearer ' + token }, body, query: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } })).catch((e) => resolve({ status: 500, body: { error: e.message } })); });
        const r = await c('vsst_F', { add: { text: 'which branch?', kind: 'action' } });
        const item = r.body && r.body.item;
        if (!item) return { status: r.status, error: r.body && r.body.error };
        // the reply route's own resolver (routes/user-todos-reply.js sessionForItem): which live session the item names
        const UTR = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
        const hit = item ? UTR.sessionForItem(item, ss, key) : null;
        return { status: r.status, key: item && item.sessionKey, repliesTo: hit ? hit[0] : null };
      }
      const a = await askLeg(AR, 'r5-ask');
      ok(a.status === 200 && a.key === 'webui:w-F' && a.repliesTo === 'w-F', `a pending fork's For-you item is keyed under its own placeholder and the owner's reply reaches the FORK (${JSON.stringify(a)})`);
      const AL = "  const key = liveForkPending(s) ? `webui:${id}` : sessionStatusKey(s, id);";
      // the user-todo route lives in the status / todos family (src/agent-routes/status.js, lane dc-seams-server): a CLOSED
      // WORLD — the patched family copy, and an agent-routes copy whose one registration line requires it
      const sts5 = fs.readFileSync(path.join(REPO, 'src/agent-routes/status.js'), 'utf-8'), REG5 = "require('./agent-routes/status.js')";
      ok(sts5.split(AL).length === 2 && arsrc5.split(REG5).length === 2, 'the user-todo key line is present once (the control keys by the raw status key)');
      const stsC = M5.write('src/agent-routes/status.js', editAnchor(sts5, AL, "  const key = sessionStatusKey(s, id);", "src/agent-routes/status.js"), 'ask-raw-key-status');
      const ARa = M5.load('src/agent-routes.js', editAnchor(arsrc5, REG5, `require(${JSON.stringify(stsC)})`, "src/agent-routes.js"), 'ask-raw-key');
      const ac = await askLeg(ARa, 'r5-ask-ctl');
      ok(ac.key === 'claude:' + P && ac.repliesTo === 'w-P', `CONTROL: keyed by the raw status key the item is the PARENT's and the reply is typed into the parent (${JSON.stringify(ac)}) — the leg would go red`);
    }
    for (const c of copiesCensus(M5.files, M5.dir, REPO, { minCopies: 1, label: 'r5 fork control: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  }

  // ── channel-withdraw verify r6 (2026-09-27): THE LADDER'S OWN LOOKUPS and THE GROUP-REPORT DRAIN. r5 put the one
  // predicate behind the rosters and the caller resolvers; the delivery ladder still found "the live local session
  // carrying this conversation" by the RAW id at three sites (rung 0's channel socket, rung 1.5's codex wrapper, the
  // identity a turn is CHARGED to + the machine-turn stamp) — a frame addressed to the PARENT was written into the
  // PENDING FORK's wrapper (a billed turn on the fork; reproduced with the parent stopped, the sidecar written the
  // way codex-chat-wrapper writes it at boot, before thread/fork answers) and, with the fork restored first, the
  // parent's turn was charged to the fork's credential slot. And prompt-context's next-turn GROUP REPORTS read the
  // raw id: a pending fork's user turn rendered the PARENT's pending group messages into its own prompt and moved
  // the parent's markers — the parent never saw them.
  {
    const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
    const M6 = mutantCopies('msg-cli-fork-r6', REPO);
    const P = 'aaaaaaaa-1111-4000-8000-000000000031', T = 'bbbbbbbb-2222-4000-8000-000000000032', FOWN = 'cccccccc-3333-4000-8000-000000000033';
    const LC = require(path.join(REPO, 'src/claude-lock-capture.js'));
    const rosterOf = (LCmod, ss) => () => { const out = []; for (const [id, s] of ss) { const cid = LCmod.addressableId(s); if (!cid) continue; out.push({ cid, name: s.name || null, groups: ['tg1'], webuiId: id, reachability: null }); } return out; };
    const fakePty = () => { const writes = []; return { writes, write: (x) => writes.push(x) }; };
    const sidecar = (dir, wid) => { fs.mkdirSync(path.join(dir, 'session-buffers'), { recursive: true }); fs.writeFileSync(path.join(dir, 'session-buffers', wid + '.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), caps: { peerMessage: true, frameFile: true, threadScoped: true, inputQueue: true, queueVerbs: ['steer', 'queue-add'], responseStyle: true, permissionRules: true, queueResync: true } })); };
    // THE LADDER: (a) codex, the parent stopped, the fork pending — where does a frame for the parent go, who is charged
    async function ladderLeg(DLmod, name, { shape }) {
      const dir = path.join(ROOT, name); fs.mkdirSync(dir, { recursive: true });
      const F = { backendSessionId: P, claudeSessionId: shape === 'codex' ? null : P, backend: shape, name: 'parent (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true, _forkSourceId: P, createdAt: 2, _acct: 'slot-FORK', _registry: FOWN, pty: fakePty(), socketPath: null };
      const Ps = { backendSessionId: P, claudeSessionId: shape === 'codex' ? null : P, backend: shape, name: 'parent', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P', createdAt: 1, _acct: 'slot-PARENT', _registry: P, pty: fakePty(), socketPath: null };
      // codex: the parent STOPPED (only the fork carries P); claude: BOTH live, the FORK FIRST (a boot restore's listing order)
      const ss = shape === 'codex' ? new Map([['w-F', F]]) : new Map([['w-F', F], ['w-P', Ps]]);
      if (shape === 'codex') sidecar(dir, 'w-F');
      const auths = [], posts = [];
      const dl = DLmod.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined,
        peerMsg: { findPeer: (cid) => { for (const [, x] of ss) if (x._registry === cid) return { name: cid, socketPath: '/dev/null' }; return null; }, postToPeer: async (peer) => { posts.push(peer.name); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },   // the CLI registry names the process's OWN id
        emitPeerCard: () => {}, authorizeSpend: (req) => { const x = ss.get('w-P'); const id = (() => { for (const [, y] of ss) if (y === req.session) return y._acct; return null; })(); auths.push({ cid: req.cid, identity: id }); void x; return { ok: true, identity: { key: id || 'none' } }; }, noteSpend: () => {}, releaseSpend: () => {} });
      const r = await dl.deliverToConversation(P, 'for the parent', { kind: 'notification', spendReason: 'job-notification', fromName: 'Background Work · j' });
      try { dl.flush(); } catch {}
      return { ok: !!r.ok, lane: r.lane || null, forkFrames: F.pty.writes.filter((w) => /"peer-message"/.test(w)).length, parentFrames: Ps.pty.writes.length, posts: posts.map((x) => x.slice(0, 8)), charged: auths.map((a) => a.identity), stashedForParent: dl.stashCount(P), forkStamped: !!F._machineInputAt, parentStamped: !!Ps._machineInputAt };
    }
    const lc = await ladderLeg(DELIVER, 'r6-ladder-codex', { shape: 'codex' });
    ok(!lc.ok && lc.forkFrames === 0 && !lc.charged.includes('slot-FORK'), `codex, the parent stopped: a frame for the PARENT is never written into the pending FORK's wrapper and never charged to the fork's slot — it falls to the stash (${JSON.stringify(lc)})`);
    const lk = await ladderLeg(DELIVER, 'r6-ladder-claude', { shape: 'claude' });
    ok(gateOf(lk.ok) && lk.posts.join() === P.slice(0, 8) && gateOf(lk.charged.every((x) => x === 'slot-PARENT')) && gateOf(lk.parentStamped) && !lk.forkStamped, `claude, both live, the fork first: the frame reaches the PARENT's inbox, is charged to the PARENT's slot and stamps the parent's machine turn (${JSON.stringify(lk)})`);
    const dlsrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf-8');
    const RPC = "        if (addressableId(s) !== cid) continue;   // verify r6: a pending fork (its parent's id) is never the wrapper this frame is written into";
    const LOC = "      for (const [, s] of activeSessions) if (addressableId(s) === cid) return s;";
    ok(dlsrc.split(RPC).length === 2 && dlsrc.split(LOC).length === 2 && !/\(s\.backendSessionId \|\| s\.claudeSessionId\) (!==|===) cid/.test(dlsrc), 'the ladder reads every "which session carries this conversation" through addressableId (rung 1.5, the charged identity — rung 0, the channel socket, was removed in B-df40) — no raw read remains');
    const DLc = M6.load('src/server/conversation-deliver.js', editAnchor(editAnchor(dlsrc, RPC, "        if ((s.backendSessionId || s.claudeSessionId) !== cid) continue;", "src/server/conversation-deliver.js"), LOC, "      for (const [, s] of activeSessions) if ((s.backendSessionId || s.claudeSessionId) === cid) return s;", "src/server/conversation-deliver.js"), 'ladder-raw');
    const lcC = await ladderLeg(DLc, 'r6-ladder-codex-ctl', { shape: 'codex' });
    ok(gateOf(lcC.ok) && lcC.lane === 'rpc-queue' && lcC.forkFrames === 1 && verdictOf(lcC.charged.includes('slot-FORK')), `CONTROL: with the raw lookups the parent's frame is written into the FORK's wrapper and charged to the fork's slot (${JSON.stringify(lcC)}) — the leg would go red`);
    const lkC = await ladderLeg(DLc, 'r6-ladder-claude-ctl', { shape: 'claude' });
    ok(gateOf(lkC.charged.includes('slot-FORK')) && verdictOf(lkC.forkStamped), `CONTROL: with the raw lookups the parent's turn is charged to the FORK's slot and the fork is stamped (${JSON.stringify(lkC)})`);
    // server.js's peer-card site reads the same predicate (pinned by name — the suite cannot boot server.js)
    const srv6 = fs.readFileSync(path.join(REPO, 'server.js'), 'utf-8');
    ok(verdictOf(/if \(addressableId\(s\) !== cid \|\| !s\._normalizer\) continue;/.test(srv6)), 'PIN: server.js\'s emitPeerCard draws the card in the window that OWNS the conversation (addressableId), never a pending fork\'s');

    // THE GROUP REPORTS on a pending fork's prompt: the parent's pending report stays the parent's
    async function reportLeg(ARmod, name) {
      const dir = path.join(ROOT, name); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      const st = createChannelStore({ dir: path.join(dir, 'channels') });
      const F = { claudeSessionId: P, backendSessionId: P, backend: 'claude', name: 'parent (fork)', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_F', _forkRequested: true, _forkSourceId: P, _initialGroupId: 'tg1', createdAt: 2, _toolsIntroSeen: true, _mgrIntroSeen: true };
      const ss = new Map([
        ['w-P', { claudeSessionId: P, backendSessionId: P, backend: 'claude', name: 'parent', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_P', _initialGroupId: 'tg1', createdAt: 1, _toolsIntroSeen: true, _mgrIntroSeen: true }],
        ['w-F', F],
        ['w-T', { claudeSessionId: T, backendSessionId: T, backend: 'claude', name: 'target', mode: 'chat', cwd: '/tmp', agentToken: 'vsst_T', _initialGroupId: 'tg1', createdAt: 3, _toolsIntroSeen: true, _mgrIntroSeen: true }],
      ]);
      const dl = DELIVER.create({ dataDir: dir, activeSessions: ss, serverSetting: () => undefined, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) }, emitPeerCard: () => {}, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' } }), noteSpend: () => {}, releaseSpend: () => {} });
      let tt = Date.UTC(2026, 8, 27, 10, 0, 0);
      const ge = GE.create({ store: st, deliver: dl, broadcast: () => {}, now: () => (tt += 1000), roster: rosterOf(LC, ss), groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
      const tasks = { groupsForSession: ({ initialGroupId }) => (initialGroupId ? [{ id: initialGroupId, injectContext: false }] : []), _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => ({ externalVisibility: 'none' }) };
      const rts = {}; const ap = { get: (p, h) => { rts['GET ' + p] = h; }, post: (p, h) => { rts['POST ' + p] = h; }, put() {}, delete() {}, use() {} };
      ARmod.setupAgentRoutes({ app: ap, activeSessions: ss, tasks,
        sessionStatus: { consumeNotices: () => [], get: () => null, rekey() {} }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (x, id) => (x.claudeSessionId ? 'claude:' + x.claudeSessionId : 'webui:' + id), serverSetting: () => undefined,
        integrationEnabled: () => true, scheduleCtxSync() {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: dl, getGroups: () => ge });
      const c = (p, token, body) => new Promise((resolve) => { let status = 200; Promise.resolve(rts[p]({ headers: { authorization: 'Bearer ' + token }, body, query: {} }, { status(x) { status = x; return this; }, json(o) { resolve({ status, body: o }); } })).catch((e) => resolve({ status: 500, body: { error: e.message } })); });
      const s1 = await c('POST /api/agent/msg/send', 'vsst_T', { to: 'parent', text: 'a message for the parent only' });
      const fc = await c('GET /api/agent/prompt-context', 'vsst_F', {});
      const pc = await c('GET /api/agent/prompt-context', 'vsst_P', {});
      const gid = s1.body.group && s1.body.group.id;
      const mP = gid && st.groups.live().groups[gid].members.find((m) => m.member === P);
      // after adoption: nothing of the parent's
      F.claudeSessionId = FOWN; F.backendSessionId = FOWN; F.forkedFrom = [P]; F._forkRequested = false;
      const s2 = await c('POST /api/agent/msg/send', 'vsst_T', { to: 'parent', text: 'a second message for the parent' });
      const fc2 = await c('GET /api/agent/prompt-context', 'vsst_F', {});
      try { dl.flush(); } catch {}
      st.close();
      return { posted: s1.status, forkGot: /Group messages since your last turn/.test(fc.body.context || ''), parentGot: /Group messages since your last turn/.test(pc.body.context || ''), markerMovedBeforeParent: !!(mP && mP.reportedUpTo), afterAdoption: s2.status === 200 && /second message/.test(fc2.body.context || '') };
    }
    const rp = await reportLeg(AR, 'r6-report');
    ok(rp.posted === 200 && !rp.forkGot && gateOf(rp.parentGot) && !rp.afterAdoption, `a pending fork's prompt never carries the PARENT's group report; the parent's own next prompt does; an adopted fork hears nothing of the parent's (${JSON.stringify(rp)})`);
    const arsrc6 = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    // B-c198 (lane for-you-jobs) moved the block up — the report is DECIDED FIRST — and assigns the hoisted `myCid`
    const GR = "      myCid = ownConversationIdOf(s).cid;\n";   // lane stash-any-turn: the any-turn comment now sits between it and the `if`
    ok(arsrc6.split(GR).length === 2, 'the next-turn group-report block reads the caller through ownConversationIdOf, once (the control reads the raw id)');
    const ARr = M6.load('src/agent-routes.js', editAnchor(arsrc6, GR, "      myCid = s.claudeSessionId || s.backendSessionId || null;\n", "src/agent-routes.js"), 'reports-raw');
    const rpC = await reportLeg(ARr, 'r6-report-ctl');
    ok(gateOf(rpC.forkGot) && !rpC.parentGot, `CONTROL: with the raw id the FORK's prompt carries the parent's report and the parent's own prompt is empty (${JSON.stringify(rpC)}) — the leg would go red`);
    for (const c of copiesCensus(M6.files, M6.dir, REPO, { minCopies: 1, label: 'r6 fork control: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  }
}

// ── channel-withdraw verify r7 (2026-09-27): THE ADDRESSING-READ CENSUS AS A GATE. Six rounds each found ONE more
// reader that named / billed / granted / recorded a conversation by the RAW `(x.claudeSessionId||x.backendSessionId)`
// while a fork still carried its parent's id. r7 decides the class is CLOSED by census, not by another example: every
// occurrence of the "which live session carries this conversation id" IDIOM — `(x.claudeSessionId||x.backendSessionId)
// === <cid>` (either field order, === or !==) — across src/ + server.js + data/bin (never src/lib, never the generated
// agentd bundle) is classified in a CHECKED-IN table. An unlisted occurrence FAILS; a patched copy that adds a raw
// addressing read on a fresh site fails. The CORRECT sites (the ladder's three lookups, emitPeerCard) read
// `addressableId(s) === cid` — no `||`, so the idiom regex never matches them; reverting one to the raw form re-adds
// an unlisted idiom hit and the census goes red.
console.log('§2c the addressing-read census (r7): every raw "which session carries this cid" idiom is classified');
{
  // THE IDIOM: (x.claudeSessionId || x.backendSessionId) === <cid>   /   (x.backendSessionId || x.claudeSessionId) !== <cid>
  const IDIOM = /\(\s*\w+\.(?:claudeSessionId|backendSessionId)\s*\|\|\s*\w+\.(?:backendSessionId|claudeSessionId)\s*\)\s*(?:===|!==)/;
  const censusOf = (root) => {
    const files = [];
    const walk = (d) => {
      let ents; try { ents = fs.readdirSync(path.join(root, d), { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        const p = d ? d + '/' + e.name : e.name;
        if (e.isDirectory()) { if (['node_modules', '.git', 'src/lib'].includes(p) || p.startsWith('src/lib/')) continue; walk(p); }
        else if (/\.(js|mjs|cjs)$/.test(e.name) && !/vibespace-agentd(-attach)?\.js$/.test(e.name)) files.push(p);
      }
    };
    walk('src'); walk('data/bin');
    if (fs.existsSync(path.join(root, 'server.js'))) files.push('server.js');
    const hits = [];
    for (const f of files) { let s; try { s = fs.readFileSync(path.join(root, f), 'utf-8'); } catch { continue; } s.split('\n').forEach((ln, i) => { if (IDIOM.test(ln)) hits.push({ file: f, line: i + 1, text: ln.trim() }); }); }
    return hits;
  };
  // THE CLASSIFICATION TABLE — {file, needle (a stable substring of the matched line), verdict, why}.
  // verdict 'predicate' = the addressing decision is fenced by the fork predicate on the SAME line/context;
  // 'harmless' = it does not name/bill/grant/record on the parent (display, a shared read, a user-explicit
  // stale-id fallback, or the real-usage odometer which keys the pool MEMBER by webuiId, not by the cid).
  const TABLE = [
    { file: 'src/agent-routes.js', needle: '=== cid && !liveForkPending(t)', verdict: 'predicate', why: '_msgEndpoints finder — a pending fork is excluded by !liveForkPending on the same line (r4)' },
    { file: 'src/server/jobs-wiring.js', needle: '=== ownerCid', verdict: 'harmless', why: 'display name only; ownerCid is the job\'s OWN owner conversation, recorded fork-aware at create via jobsCaller (r5)' },
    { file: 'src/server/jobs-wiring.js', needle: '=== cid) { sessName = s.name', verdict: 'harmless', why: 'display name only (B-dfb4; B-6721: the «notices wait» item, the same read): the dropped-notifications notice is FILED under claude:<cid> — the conversation whose stash overflowed; the live session found here only names it in For you' },
    { file: 'src/server/unexpected-exit.js', needle: 'sid !== entry.deadId && s && (s.claudeSessionId || s.backendSessionId) === entry.cid', verdict: 'harmless', why: 'lane unexpected-exit liveCarrier (composed at the 2.369.202 integration): a READ — does another live session (a resume, a fork sharing the cid) carry the conversation again? Any carrier means do NOT respawn the dead one; it names, bills, grants and records nothing' },
    { file: 'src/server/mounts-plugins-wiring.js', needle: 'if (s && cid && (s.backendSessionId || s.claudeSessionId) === cid) return true', verdict: 'harmless', why: 'lane vault-run-door liveOf — a READ: is the conversation that asked a run card still running (an Allow for an ended one runs nothing); a pending fork sharing the cid only keeps that answer alive — it names, bills, grants and records nothing' },
    { file: 'src/transcript-service.js', needle: '(s.backendSessionId || s.claudeSessionId) === r.sessionId;', verdict: 'harmless', why: 'serves the transcript; a pending fork SHARES the parent\'s file until adoption, so either session returns the same bytes (read) — a request that NAMES its webui id (Properties, B-952b smalls) gets that session first; while a fork shares the parent\'s thread id the one Properties window of that key shows the row the sidebar lists first' },
    { file: 'src/server/conversation-ops.js', needle: 'data.backendSessionId && (session.backendSessionId', verdict: 'harmless', why: 'rename-session fallback, reached only when the client\'s own webui id is stale (missing from activeSessions); user-explicit, renames a display name, self-heals at adoption' },
    { file: 'src/ws-handler.js', needle: 'data.sessionId = eid; break', verdict: 'harmless', why: 'kill fallback on a stale webui id; user-explicit, no bill/grant/record; a fork/parent id ambiguity here is the same transient class as any two sessions momentarily sharing an id' },
    { file: 'src/server/usage-attribution.js', needle: '=== sid && s2._accountId === acct', verdict: 'harmless', why: 'recordUsageAttribution — the REAL inference odometer (reading-attribution campaign, slot-transitions/reading-repair), NOT the addressing lane; the pool MEMBER is chosen by poolMemberOfSession keyed on the found session\'s webuiId, and requests share the parent\'s transcript rid pre-adoption' },
    { file: 'src/server/mounts-plugins-wiring.js', needle: 'if (s && cid && (s.claudeSessionId || s.backendSessionId) === cid) return s.name || null', verdict: 'harmless', why: 'B-a08e (lane vault-job-approval) nameOf — display name only: a Background job\'s approval card names the conversation that owns the job («<name> asks to let…»; unknown ⇒ «a conversation»); a pending fork sharing the cid names the same conversation — nothing named for billing, granted or recorded by it' },
    { file: 'src/server/mounts-plugins-wiring.js', needle: "(s.backendSessionId || s.claudeSessionId) === tx) return s.cwd || ''", verdict: 'harmless', why: 'lane chat-attachments-persist (the cut): the picture route reads the cwd of a LOCAL live session whose transcript is `tx` — only to aim the harness\'s own locate (a pending fork shares its parent\'s file, so either cwd finds the same transcript); it names, bills, grants and records nothing' },
  ];
  const hits = censusOf(REPO);
  ok(hits.length === 12, `the tree holds exactly the 12 known addressing-idiom sites — B-6721: + the «notices wait» item's display-name read in src/server/jobs-wiring.js (noticeWakeWaiting), classified by the existing «display name only» row; B-a08e: + the vault job card's display-name read in src/server/mounts-plugins-wiring.js (nameOf), its own «display name only» row (found ${hits.length}: ${hits.map((h) => h.file + ':' + h.line).join(', ')})`);
  let classified = 0, unlisted = [];
  for (const h of hits) {
    const row = TABLE.find((r) => r.file === h.file && h.text.includes(r.needle));
    if (row) classified++; else unlisted.push(`${h.file}:${h.line}: ${h.text.slice(0, 90)}`);
  }
  ok(unlisted.length === 0, `every addressing-idiom site is classified (unlisted: ${unlisted.join(' | ') || 'none'})`);
  ok(classified === hits.length && verdictOf(TABLE.every((r) => hits.some((h) => h.file === r.file && h.text.includes(r.needle)))), 'the classification table has no dead rows (every needle matches a live site)');
  // the ONE guarded (addressing) site really carries the predicate; the rest are non-addressing
  const guarded = TABLE.filter((r) => r.verdict === 'predicate');
  ok(guarded.length === 1 && guarded[0].file === 'src/agent-routes.js', 'exactly one raw idiom is an ADDRESSING decision, and it is fenced by liveForkPending; every other is harmless with a stated reason');
  // the CORRECT ladder sites read the predicate, not the idiom (a revert to raw would re-add unlisted idiom hits)
  const dl = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf-8');
  ok(!IDIOM.test(dl) && (dl.match(/addressableId\(s\) (?:===|!==) cid/g) || []).length === 2, 'the delivery ladder\'s two cid→session lookups (rung 1.5, the charged identity — rung 0\'s went with the channel socket, B-df40) read addressableId(s), never the raw idiom (a revert re-reddens §2c)');
  const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf-8');
  ok(verdictOf(/if \(addressableId\(s\) !== cid \|\| !s\._normalizer\) continue;/.test(srv)), 'emitPeerCard reads addressableId(s), never the raw idiom');
  // NEGATIVE CONTROL: a fresh raw addressing read on a NEW site is caught (a synthetic src file under a scratch root)
  const ctlRoot = scratch('msg-cli-census-ctl');
  fs.mkdirSync(path.join(ctlRoot, 'src', 'server'), { recursive: true });
  fs.writeFileSync(path.join(ctlRoot, 'src', 'server', 'new-feature.js'), 'function f(cid){ for (const [,s] of activeSessions) if ((s.claudeSessionId || s.backendSessionId) === cid) return s; }\n');
  const ctlHits = censusOf(ctlRoot);
  const ctlUnlisted = ctlHits.filter((h) => !TABLE.find((r) => r.file === h.file && h.text.includes(r.needle)));
  ok(ctlHits.length === 1 && ctlUnlisted.length === 1 && ctlUnlisted[0].file === 'src/server/new-feature.js', `NEGATIVE CONTROL: a new module's raw addressing read is an UNLISTED census hit (${ctlUnlisted.map((h) => h.file).join(',') || 'MISSED'}) — the gate would go red`);
  try { fs.rmSync(ctlRoot, { recursive: true }); } catch {}
}

console.log('§3 the words');
{
  const man = fs.readFileSync(path.join(REPO, 'docs/agent/msg-manual.md'), 'utf-8');
  const sec = (man.split(/^## Groups$/m)[1] || '').split(/^## /m)[0];
  ok(sec.length > 0, 'docs/agent/msg-manual.md has a "## Groups" section');
  const musts = [
    [/exist only because somebody made one/, 'explicit groups'],
    [/NO automatic group per Task\s+Group/, 'no automatic group per Task Group'],
    [/direct message is a two-member group/, 'DM = pair'],
    [/`next-turn`[\s\S]*costs nothing/, 'next-turn costs nothing'],
    [/Waking is a billed turn/, 'a wake is billed'],
    [/--context/, 'invite context'],
    [/`--quiet`/, '--quiet'],
    [/read <group> --before <ts>/, 'read --before for history'],
    [/woke 2 agents = 2 billed turns/, 'the wake echo'],
  ];
  for (const [re, what] of musts) ok(verdictOf(re.test(sec)), `…Groups section says: ${what}`);
  ok(gateOf(/job-token/.test(man)) && verdictOf(/candidates/.test(man)), 'the manual names the job fence and the ambiguity candidates');
  const idx = fs.readFileSync(path.join(REPO, 'docs/agent/index-manual.md'), 'utf-8');
  // lane cli-registry: the index table is the registry's render — the msg row names groups and points at its manual
  ok(verdictOf(/\| `vibespace-msg` \|[^\n]*\bgroups\b[^\n]*`vibespace-docs msg`/.test(idx)), 'the vibespace-docs index line names groups and points at `vibespace-docs msg`');
  ok(require(path.join(REPO, 'src/agent-routes.js')).AGENT_DOC_TOPICS.msg === 'msg-manual.md', 'the docs route serves the msg topic');

  // the ONE pointer line in the budgeted Reporting-back teaching
  const TG = require(path.join(REPO, 'src/task-groups.js'));
  const proto = (TG.TaskGroupManager || TG).prototype;
  const judge = (parts) => parts.filter((l) => /vibespace-msg/.test(l) && /group create/.test(l) && /vibespace-docs msg/.test(l));
  const one = proto._toolsSectionParts.call({}, '', false);
  const multi = proto._toolsSectionParts.call({}, '--group <id> ', true);
  const hits = judge(one);
  ok(hits.length === 1 && judge(multi).length === 1, 'the Reporting-back block carries exactly ONE groups pointer line (single- and multi-group)', hits.join(' | '));
  ok(hits.length === 1 && Buffer.byteLength(hits[0], 'utf-8') <= 300, `…within its budget (≤ 300 B; measured ${hits.length ? Buffer.byteLength(hits[0], 'utf-8') : '—'} B)`);
  ok(hits.length === 1 && gateOf(/no cost/.test(hits[0])) && verdictOf(/billed/.test(hits[0])), '…and it says the default is free and a wake is billed');
  const allOff = proto._toolsSectionParts.call({}, '', false, { status: false, ask: false, task: false, jobs: false });
  ok(allOff.length === 0, 'every tool toggled off ⇒ no block at all (the pointer rides the block, never alone)');
  // NEGATIVE CONTROL: a patched copy of the teaching without the line (lane cli-registry: the line is the msg row's, in
  // src/agent-cli-registry.js; a task-groups copy requires the patched registry)
  const src = fs.readFileSync(path.join(REPO, 'src/agent-cli-registry.js'), 'utf-8');
  const patched = editAnchor(src, /(\n\s*)sessionStart: \(\) => 'Other agents: `vibespace-msg send[^\n]*/, '$1sessionStart: null,', "src/agent-cli-registry.js");
  ok(patched !== src, 'CONTROL setup: the patch removed the line from a copy');
  const tmpReg = path.join(ROOT, 'agent-cli-registry.patched.cjs');
  fs.writeFileSync(tmpReg, patched);
  const tgSrc = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf-8');
  const tmp = path.join(ROOT, 'task-groups.patched.cjs');
  fs.writeFileSync(tmp, editAnchor(tgSrc, "require('./agent-cli-registry.js')", `require(${JSON.stringify(tmpReg)})`, "src/task-groups.js").replace(/require\((['"])\.\//g, `require($1${path.join(REPO, 'src')}/`));
  const P = require(tmp);
  ok(judge((P.TaskGroupManager || P).prototype._toolsSectionParts.call({}, '', false)).length === 0, 'NEGATIVE CONTROL: the same judge finds NO pointer in the patched copy');
  // the whole baseline intro (no-task sessions) still under the inline cap
  const intro = AR_intro();
  ok(gateOf(intro) && Buffer.byteLength(intro, 'utf-8') < 9600, `the no-task tools intro stays under the 9600 B inline cap (${Buffer.byteLength(intro || '', 'utf-8')} B)`);
}
function AR_intro() {
  try { return require(path.join(REPO, 'src/agent-routes.js')).sessionToolsIntro({ status: true, ask: true, task: true, jobs: true }, {}); } catch (e) { return ''; }
}

// ── lane pair-group-fate + B-eba8: the CLI says an ended addressee, lists a closed group, takes --await (pinned) ──
{
  const cliSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-msg'), 'utf-8');
  ok(gateOf(cliSrc.includes("a === '--await'")) && gateOf(cliSrc.includes('if (flags.await) body.await = true;')) && verdictOf(cliSrc.includes("'  --await: will wake you once on the first reply (one billed turn, within 2 h)'")), 'CLI: send --await sends `await: true` and echoes the one billed turn it may cost');
  ok(gateOf(cliSrc.includes("${g.closed ? ' (closed)' : g.archived ? ' [archived]' : ''}")) && verdictOf(cliSrc.includes("ended: 'nothing was sent — that conversation ended")), 'CLI: group list shows (closed); the `ended` refusal has its hint');
  { // K9 (lane queued-is-not-woke follow-up 2026-11-13): in a GROUP clause a copy dropped before a turn read it is not an ended
    // conversation — said apart, with its door; the CLI's own clause function, evaluated from its source
    const cli = fs.readFileSync(CLI, 'utf8'); const i0 = cli.indexOf('const deliveryClause = '), j0 = cli.indexOf('\n};\n', i0);
    const clause = (0, eval)('(' + cli.slice(i0 + 'const deliveryClause = '.length, j0 + 2) + ')');
    const words = clause([{ name: 'beta', state: 'handed', at: Date.parse('2026-11-13T01:00:00Z') }, { name: 'gamma', state: 'undeliverable', why: 'dropped' }, { name: 'delta', state: 'undeliverable', why: 'archived', at: Date.parse('2026-11-12T10:00:00Z') }]);
    ok(gateOf(/not delivered \(dropped before a turn read it — send it again\): gamma/.test(words)) && gateOf(/not delivered \(ended\): delta/.test(words)) && !/\(ended\): [^·]*gamma/.test(words), 'K9: a group\'s clause says a live member\'s DROPPED copy apart («dropped before a turn read it — send it again»), never «not delivered (ended)»; an archived member stays «ended»', words);
  }
  ok(verdictOf(["`not delivered — ${x.name}'s conversation ${x.why === 'gone' ? 'is gone' : 'was archived' + day(x.at)}`", "`${x.name} is stopped — delivered when it resumes`", "' (awaiting reply)'", "` (woke you ${hm(a.at)})`", "' (await expired)'"].every((n) => cliSrc.includes(n))), 'CLI: read\'s trailing clauses — not delivered (ended) / stopped / awaiting reply / woke you / await expired');
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
