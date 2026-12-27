#!/usr/bin/env node
// test-channel-api-cli — the Channels RAW API's command line, `vibespace-channels api …`, end to end. FAST. Sections ④ and ⑨ of
// test-channel-api, moved whole and line for line (主开发 r15341: a fast suite at nine seconds or more ALONE is cut in two): both
// start the real CLI against a loopback agent surface over the REAL orchestrator, and both wait on its poll (one every 2 s).
//  ④ every verb once: creds, docs, a read, a refusal with its code, a pending write, `api wait`, the log.
//  ⑨ the receipt road: a CLI that waits on its proposal reads the outcome inline; one that does not gets ONE message.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { landingWriter } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ACL = require(path.join(REPO, 'src/channel-acl.js'));
const ORCH = require(path.join(REPO, 'src/server/channel-api.js'));
const LARK = require(path.join(REPO, 'src/channels/lark.js'));
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); } };
const MUT = mutantCopies('channel-api-cli', REPO);
// the loopback stub vendor: every path answers 200 with what it was asked (its refusals and redirects are test-channel-api ② ⑦'s)
const seen = [];
const vendor = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    seen.push({ method: req.method, url: req.url, body: Buffer.concat(chunks).toString() });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ code: 0, data: { echo: req.method + ' ' + req.url } }));
  });
});
vendor.keepAliveTimeout = 120e3;
await new Promise((r) => vendor.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${vendor.address().port}`;
const fetchFn = (url, init) => { const u = new URL(url); return fetch(base + u.pathname + u.search, init); };
const LW = landingWriter;   // the store writer's contract at the call: this suite reads the record right after its doors
const mkOrch = (Mod, eng, dataDir) => Mod.create({ dataDir, engine: eng, fetchFn, broadcast: () => {}, writer: LW() });
function fakeEngine() {
  const e = { rows: [] };
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark (test)' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark (test)', source: 'channels', bearer: async () => 'u-TOKEN-SECRET', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  return e;
}
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-chapi-cli-'));
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] };

// ── ④ THE CLI end to end ──
console.log('④ vibespace-channels api … end to end');
{
  const eng = fakeEngine();
  const api = mkOrch(ORCH, eng, fs.mkdtempSync(path.join(tmpRoot, 'd-')));
  await api.setTiers('lark-1', [{ principal: { kind: 'agent', id: 'conv-A' }, tier: 'write-ask' }]);
  const asked = []; let modeNo = null, filed = null;   // what each call and each wait said of a file; the hub's answer for the conversation's permission mode (src/mode-reach.js: the route's, scripts/test-mode-doors.mjs)
  const srv = http.createServer((req, res) => {
    const chunks = []; req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const u = new URL(req.url, 'http://x');
      const send = (r) => { const { touch, ...o } = r; res.writeHead(o.ok ? 200 : o.code === 'api_pending' ? 202 : 400, { 'content-type': 'application/json' }); res.end(JSON.stringify(o.ok ? o : { ...o, error: o.error || 'refused' })); };
      if (req.headers.authorization !== 'Bearer vsst_test') { res.writeHead(401); return res.end('{"error":"no"}'); }
      if (u.pathname === '/api/agent/channels/api' && req.method === 'POST') { const b = JSON.parse(Buffer.concat(chunks).toString() || '{}'); asked.push(`${b.path} ${b.saves}`); if (b.rclone) return send(await filed()); return send(await api.call(A, { ...b, modeSays: () => modeNo, body: b.bodyBase64 ? Buffer.from(b.bodyBase64, 'base64') : null })); }
      if (u.pathname === '/api/agent/channels/api/creds') return send(api.creds(A));
      if (u.pathname === '/api/agent/channels/api/docs') return send(api.docs(A, u.searchParams.get('cred')));
      if (u.pathname === '/api/agent/channels/api/log') return send(api.logFor(A, u.searchParams.get('cred')));
      const m = /^\/api\/agent\/channels\/api\/proposals\/([^/]+)$/.exec(u.pathname);
      if (m) { asked.push(`wait ${u.searchParams.get('saves')}`); return send(api.proposalFor(A, decodeURIComponent(m[1]))); }
      res.writeHead(404); res.end('{"error":"not found"}');
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const env = { ...process.env, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_test' };
  const CLI = path.join(REPO, 'data/bin/vibespace-channels');
  const run = (args, input, cli = CLI) => new Promise((resolve) => { const p = spawn(process.execPath, [cli, ...args], { env }); let out = '', err = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; }); if (input !== undefined) p.stdin.end(input); else p.stdin.end(); p.on('close', (code) => resolve({ code, out, err })); });
  let c = await run(['api', 'creds']);
  ok(c.code === 0 && gateOf(/"lark-1"/.test(c.out)) && verdictOf(/write-ask/.test(c.out)), 'api creds lists the granted credential with its tier', c);
  c = await run(['api', 'docs', 'lark-1']);
  ok(c.code === 0 && gateOf(/open\.feishu\.cn\/document/.test(c.out)) && gateOf(/sensitive/.test(c.out)) && verdictOf(/perMin/.test(c.out)), 'api docs prints the vendor\'s own reference + the fence summary', c.err);
  c = await run(['api', 'lark-1', 'GET', '/open-apis/im/v1/chats?page_size=2']);
  ok(c.code === 0 && gateOf(/"status": 200/.test(c.out)) && !/u-TOKEN-SECRET/.test(c.out + c.err), 'api <cred> GET /path prints the vendor answer; the token never appears', c);
  c = await run(['api', 'lark-1', 'GET', '/x', '--header', 'Authorization: Bearer x']);
  ok(c.code === 1 && verdictOf(/api_header_refused/.test(c.err)), 'a refusal is printed with its code', c);
  c = await run(['api', 'lark-1', 'POST', '/open-apis/docx/v1/documents', '--body', '-'], '{"title":"cli"}');
  const pidC = (/api-[0-9a-f]{12}/.exec(c.err) || [])[0];
  ok(c.code === 4 && gateOf(pidC) && verdictOf(/api wait/.test(c.err)), 'a write under "ask each" prints api_pending with the wait recipe (exit 4)', c);
  setTimeout(() => { api.approve(pidC, { digest: api.ownerView().proposals.find((x) => x.id === pidC).digest }); }, 300);
  c = await run(['api', 'wait', pidC, '--timeout', '20']);
  ok(c.code === 0 && gateOf(/"outcome": "ran"/.test(c.out)) && gateOf(/"status": 200/.test(c.out)) && seen[seen.length - 1].body === '{"title":"cli"}', 'api wait <id> prints the outcome once the user approves (the stdin body ran)', c);
  // an answer kept in a file: the tool says so in its call, so the hub can ask the conversation's permission mode before the vendor is reached
  const GET = ['api', 'lark-1', 'GET', '/open-apis/im/v1/chats'], kept = path.join(tmpRoot, 'kept.json'), never = path.join(tmpRoot, 'never.json'), told = () => asked.splice(0).join();
  told(); c = await run([...GET, '--out', kept]); const saved = [c.code, told(), fs.existsSync(kept)].join(' '); c = await run(GET); const printed = [c.code, told()].join(' ');
  c = await run(['api', 'wait', pidC, '--timeout', '20', '--out', kept]); const waited = [c.code, told()].join(' ');
  modeNo = { code: 'mode_changes_nothing', error: 'Nothing was asked for and nothing was saved' }; const n = seen.length; c = await run([...GET, '--out', never]); const refused = [c.code, /Nothing was asked for and nothing was saved \[mode_changes_nothing\]/.test(c.err), fs.existsSync(never), seen.length - n].join(' ');
  told(); c = await run([...GET, '--stream', '--out', never]); const streamed = [c.code, told(), fs.existsSync(never), seen.length - n].join(' '); modeNo = null;
  ok(saved === '0 /open-apis/im/v1/chats true true' && printed === '0 /open-apis/im/v1/chats undefined' && waited === '0 wait 1' && refused === '1 true false 0' && streamed === '1 /open-apis/im/v1/chats true false 0', 'api … --out says in its call that it saves the answer in a file, with --stream and at a wait too, and a call without it says nothing; refused for the mode: the words and the code, no file, the vendor not reached', { saved, printed, waited, refused, streamed });
  // row B-e14b: a storage's command that was let in, and whose level was lowered before it started, waits for a card now: the hub says so in its answer, and a tool that goes on to wait for the card says it before it waits. (The card here is one of the account above, denied at once)
  filed = async () => { const r = await api.call(A, { cred: 'lark-1', method: 'DELETE', path: '/open-apis/drive/v1/files/f1' }); await api.reject(r.proposal.id); return { ...r, error: 'LOWERED. Judged anew: it waits', lowered: true }; };
  const CMD = ['copy', './a', 'VS:b/a'], tell = async (cli, wait) => { const x = await run(['api', 'mount:s1', ...wait, 'rclone', ...CMD], undefined, cli); return [x.err.split('LOWERED. Judged anew: it waits').length - 1, /"outcome": "rejected"/.test(x.out)].join(' '); };
  const mute = fs.readFileSync(CLI, 'utf8').split("if (pid && r.lowered && args.includes('--wait')) console.error(r.error);"), waitsFor = ['--wait', '--timeout', '20'], tells = [await tell(CLI, waitsFor), await tell(CLI, []), mute.length === 2 ? await tell(MUT.write('data/bin/vibespace-channels', mute.join(''), 'api-lowered-unsaid'), waitsFor) : 'no such line'];
  ok(tells.join() === '1 true,1 false,0 true', 'api <storage> --wait rclone …: that its level was lowered before it started is printed once, and then the outcome; without --wait once, and nothing more; RED (the line left out, in a copy): the outcome alone', tells);
  c = await run(['api', 'log', 'lark-1']);
  ok(c.code === 0 && verdictOf(/"verdict": "approved"/.test(c.out)), 'api log prints this conversation\'s own audit lines', c.err);
  srv.close();
}

// ── ⑨ lane inline-receipts-compose-api: THE API RECEIPT ROAD — the CLI that waits on its proposal reads the outcome
// INLINE (the card's words), and no "[Channels · API]" receipt message is filed for it; a proposal no CLI waits on keeps
// its card AND its receipt message; a CLI that stops waiting leaves it to the message road (the fallback after the
// window). The REAL orchestrator + the REAL cards (src/server/channel-api-cards.js) behind a loopback copy of the two
// agent routes (src/agent-routes.js: POST api's `collect` and GET api/proposals/:id?collect=1); the delivery ladder is a fake.
// lane channel-api-control-race: no leg judges on a clock — the user approves once the command is WAITING (its first poll
// arrived), the receipts are read after the cards' own serialized pass, the fallback is waited for as an effect
// (bounded, 15 s), and «decided inside the window» is the cards' clock held at the CLI's last poll (the product's `now`).
console.log('⑨ the API receipt road (lane inline-receipts-compose-api): api … --wait reads it inline · no CLI ⇒ the message · the fallback');
{
  const CARDS = require(path.join(REPO, 'src/server/channel-api-cards.js'));
  async function roadServer({ windowMs = 20000 } = {}) {
    const eng = fakeEngine();
    const delivered = [], stash = [], calls = [];
    const deliver = { deliverToConversation: async (cid, text, opts) => { delivered.push({ cid, text, opts }); return { ok: true }; }, stashFor: (cid, env) => { stash.push({ cid, env }); } };
    let cards = null;
    const dir = fs.mkdtempSync(path.join(tmpRoot, 'road-'));
    const api = ORCH.create({ dataDir: dir, engine: eng, fetchFn, broadcast: (m) => { if (cards) cards.onUpdate(m); }, writer: LW() });
    let frozenAt = null;   // the cards' clock (the product's `now` seam): null = the wall clock
    cards = CARDS.create({ dataDir: dir, api, userTodos: null, deliver, timer: false, collectWindowMs: windowMs, log: { warn() {}, log() {} }, now: () => (frozenAt === null ? Date.now() : frozenAt) });
    await api.setTiers('lark-1', [{ principal: { kind: 'agent', id: 'conv-A' }, tier: 'write-ask' }]);
    const srv = http.createServer((req, res) => {
      const chunks = []; req.on('data', (c) => chunks.push(c));
      req.on('end', async () => {
        const u = new URL(req.url, 'http://x');
        const send = (r) => { const { touch, ...o } = r; res.writeHead(o.ok ? 200 : o.code === 'api_pending' ? 202 : 400, { 'content-type': 'application/json' }); res.end(JSON.stringify(o.ok ? o : { ...o, error: o.error || 'refused' })); };
        if (u.pathname === '/api/agent/channels/api' && req.method === 'POST') {
          const b = JSON.parse(Buffer.concat(chunks).toString() || '{}');
          calls.push({ post: true, collect: b.collect });
          const r = await api.call(A, { ...b, body: b.bodyBase64 ? Buffer.from(b.bodyBase64, 'base64') : null });
          if (r && r.code === 'api_pending' && r.proposal && b.collect === true) await cards.collect(r.proposal.id);   // the route's line
          return send(r);
        }
        const m = /^\/api\/agent\/channels\/api\/proposals\/([^/]+)$/.exec(u.pathname);
        if (m) {
          calls.push({ poll: true, collect: u.searchParams.get('collect'), at: Date.now() });
          const r = api.proposalFor(A, decodeURIComponent(m[1]));
          if (r && r.ok && u.searchParams.get('collect') === '1') Object.assign(r, await cards.collect(decodeURIComponent(m[1])));   // the route's line
          return send(r);
        }
        res.writeHead(404); res.end('{"error":"not found"}');
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const env = { ...process.env, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_test' };
    const run = (cli, args, input) => new Promise((resolve) => { const p = spawn(process.execPath, [cli, ...args], { env }); let out = '', err = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; }); p.stdin.end(input === undefined ? '' : input); p.on('close', (code) => resolve({ code, out, err })); });
    // the user approves WHILE the command waits — once its first poll arrived (it holds the id and polls) — never «300 ms
    // after the spawn»: a CLI slower to start on a loaded runner had filed nothing yet, so nothing was approved and it
    // printed «pending» at its --timeout (the 2.369.340 mirror run's red); a wait that runs out says what it saw
    const approveWhenWaiting = async () => {
      const pd = await until(() => calls.some((x) => x.poll) && api.ownerView().proposals.find((x) => x.status === 'pending'));
      if (!pd) return { approved: false, saw: { after: '15 s', posts: calls.filter((x) => x.post).length, polls: calls.filter((x) => x.poll).length, proposals: api.ownerView().proposals.map((x) => ({ id: x.id, status: x.status })) } };
      const r = await api.approve(pd.id, { digest: pd.digest });
      return { approved: !!(r && r.ok), id: pd.id, status: r && r.proposal ? r.proposal.status : r && r.code };
    };
    const receiptsOf = (id) => delivered.filter((d) => d.text.includes(id)).length + stash.filter((x) => x.env.ref === id).length;
    const lastPollAt = () => { const p = calls.filter((x) => x.poll).pop(); return p ? p.at : null; };
    const clock = { freeze: (t) => { frozenAt = t; }, thaw: () => { frozenAt = null; } };
    return { api, cards, srv, run, approveWhenWaiting, receiptsOf, lastPollAt, clock, calls, delivered };
  }
  const CLI = path.join(REPO, 'data/bin/vibespace-channels');
  const WRITE = ['api', 'lark-1', 'POST', '/open-apis/docx/v1/documents', '--body', '-'];
  const pidOf = (c) => (/"proposal": "(api-[0-9a-f]{12})"/.exec(c.out) || /(api-[0-9a-f]{12})/.exec(c.err) || [])[1];
  // wait for the EFFECT, bounded (15 s) — never a clock: what the predicate saw, or null once the bound ran out
  const until = async (seen, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = seen(); if (v || Date.now() > end) return v || null; await new Promise((z) => setTimeout(z, 25)); } };
  const legInline = async (ok) => {
    // A — `api … --wait`: the user approves while the command waits ⇒ the outcome is the command's own answer
    const S = await roadServer();
    const [c, approve] = await Promise.all([S.run(CLI, [...WRITE, '--wait', '--timeout', '30'], '{"title":"inline"}'), S.approveWhenWaiting()]);
    await S.cards.sync();   // the cards' serialized pass: every receipt the decision files is on the record after it
    const pid = pidOf(c);
    ok(c.code === 0 && /"outcome": "ran"/.test(c.out) && /"status": 200/.test(c.out) && /"bytes": \d+/.test(c.out) && /"receipt": "API proposal api-[0-9a-f]{12} \(POST open\.feishu\.cn\/open-apis\/docx\/v1\/documents on Lark \(test\)\): the user approved it and it RAN — HTTP 200, [\d.]+ (B|KB)\."/.test(c.out), 'api … --wait: the approved call\'s outcome is the command\'s own answer — status, bytes and the card\'s words («the user approved it and it RAN — HTTP 200, …»)', { ...c, approve });
    ok(!!pid && S.receiptsOf(pid) === 0, 'api … --wait: NO "[Channels · API]" receipt message is filed for the outcome the command already printed (no delivery, no stash)', { pid, delivered: S.delivered.map((d) => d.text.slice(0, 80)) });
    ok(S.calls[0].post && S.calls[0].collect === true && S.calls.filter((x) => x.poll).every((x) => x.collect === '1'), 'the command says it waits (`collect` on the call) and every poll is the collect door (?collect=1)', S.calls);
    const rec = S.cards.records().find((r) => r.id === pid);
    ok(!!rec && rec.status === 'ran' && rec.receipt && rec.receipt.how === 'inline', 'the card stays (the record, ran) and says its receipt was read inline', rec && rec.receipt);
    S.srv.close();
  };
  const legNoWait = async (ok) => {
    // B — no --wait: the approval-gated proposal keeps its card AND its receipt message (the agent learns it next turn)
    const S = await roadServer();
    const c = await S.run(CLI, WRITE, '{"title":"later"}');
    const pid = pidOf(c);
    ok(c.code === 4 && !!pid && S.calls[0].collect === false, 'api … (no --wait): api_pending, exit 4 — the command does not wait (collect false)', c);
    const pd = S.api.ownerView().proposals.find((x) => x.id === pid);
    await S.api.approve(pid, { digest: pd.digest }); await S.cards.sync();
    ok(S.receiptsOf(pid) === 1 && S.delivered.some((d) => d.text.includes(pid) && d.opts.spendReason === 'channel-receipt' && d.opts.noWake === true), 'no CLI waited ⇒ the decision reaches the agent as ONE receipt message (no wake, channel-receipt)', S.delivered.map((d) => d.text.slice(0, 80)));
    S.srv.close();
  };
  const legTimeout = async (ok) => {
    // C — the timeout road: the command stops waiting (--timeout) before the user decides ⇒ the message after the window
    const S = await roadServer({ windowMs: 1000 });
    const c = await S.run(CLI, [...WRITE, '--wait', '--timeout', '1'], '{"title":"slow"}');
    const pid = pidOf(c);
    ok(c.code === 0 && /"outcome": "pending"/.test(c.out) && !!pid, 'api … --wait --timeout 1: the command stops waiting and says the call is still pending', c);
    // the user decides INSIDE the window: the cards' clock is held at the CLI's last poll while the decision lands — the
    // wall clock from that poll to here (the CLI's exit seen by a loaded runner) is this box's, not the product's
    const pd = S.api.ownerView().proposals.find((x) => x.id === pid), polledAt = S.lastPollAt();
    S.clock.freeze(polledAt);
    await S.api.approve(pid, { digest: pd.digest }); await S.cards.sync();
    const heldNow = S.receiptsOf(pid);
    S.clock.thaw();
    // the window's end: the cards' own fallback timer hands it to the message road — waited for as an effect, then once more
    const filed = await until(() => S.receiptsOf(pid) >= 1);
    await S.cards.sync();
    ok(heldNow === 0 && !!filed && S.receiptsOf(pid) === 1, 'the hold ends with the window — the CLI is gone, so the receipt MESSAGES (the fallback; never lost, never twice)', { heldNow, after: S.receiptsOf(pid), polledAt, proposal: (S.api.ownerView().proposals.find((x) => x.id === pid) || {}).status });
    S.srv.close();
  };
  const legBase = async (ok) => {
    // RED CONTROL (the base): the base CLI's wait (no collect on the call, no collect door) ⇒ the outcome it printed ALSO
    // arrives as a receipt message on the next turn
    const CLI_SRC = fs.readFileSync(CLI, 'utf-8');
    const baseCli = CLI_SRC.replace(", collect: args.includes('--wait') }, args.includes('--stream') ? { ms: STREAM_CALL_MS } : {});", " }, args.includes('--stream') ? { ms: STREAM_CALL_MS } : {});").replace("/api/agent/channels/api/proposals/${encodeURIComponent(pid)}?collect=1`", '/api/agent/channels/api/proposals/${encodeURIComponent(pid)}`');
    ok(baseCli.split('collect').length < CLI_SRC.split('collect').length - 1, 'the control CLI drops exactly the api verb\'s two collect points');
    const S = await roadServer();
    const [c, approve] = await Promise.all([S.run(MUT.write('data/bin/vibespace-channels', baseCli, 'api-no-collect'), [...WRITE, '--wait', '--timeout', '30'], '{"title":"twice"}'), S.approveWhenWaiting()]);
    await S.cards.sync();
    const pid = pidOf(c), rec = pid && S.api.ownerView().proposals.find((x) => x.id === pid);
    ok(/"outcome": "ran"/.test(c.out) && !!pid && S.receiptsOf(pid) === 1, 'CONTROL (the base): the command printed the outcome AND a receipt message for it was filed — the ⑨ A legs would be RED', { out: c.out.slice(0, 120), approve, proposal: rec ? rec.status : null, receipts: pid && S.receiptsOf(pid) });
    S.srv.close();
  };
  // the four legs wait on real CLI polls (every 2 s) — run them side by side (each has its own server), report in order
  const rowsOf = await Promise.all([legInline, legNoWait, legTimeout, legBase].map(async (leg) => { const rows = []; await leg((c, n, i) => rows.push([c, n, i])); return rows; }));
  for (const rows of rowsOf) for (const [c, n, i] of rows) ok(verdictOf(c), n, i);
}

for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 1, label: '' })) ok(verdictOf(c.pass), c.name, c.detail);
vendor.close();
fs.rmSync(tmpRoot, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
