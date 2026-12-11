#!/usr/bin/env node
// test-decision-rule — HEAVY (lane decision-rule, D3 of docs/design-decision-api.zh.md §2.5; in-process + headless
// Chrome; ZERO vendor calls). The `decision` rule over the REAL channels engine + D1's REAL decision engine (the
// integration store's key, the plugin row's switches) + a FAKE decisions provider on loopback that counts calls and
// questions (OpenAI dialect; it answers from the record's own `body:` line):
//   A one predicate rule (agent 3's row) + one ROUTE rule (groups A and B's rows) on one conversation ⇒ ONE call per
//     record carrying BOTH questions; the predicate hit wakes agent 3 with its why line; the route hands the record to
//     group B's member (agent 2) — never group A's — and the next record (billing) to group A's; every wake through
//     the ladder's money door (`channel-message`, no new spend reason);
//   B a re-pass after a restart (a fresh channels store, a new decision engine over the same data) makes NO call — the
//     memo — and still wakes;
//   C the rule's hour cap spent ⇒ no call + ONE journal line (not one per record);
//   D the plugin off ⇒ no call + one journal line per rule; the routing switch off ⇒ only the predicate is asked;
//   G (lane judged-watch-state, B-f42e) a judged rule that CANNOT run is said, never a "no": the Rules switch off ⇒ 0 calls,
//     ONE not-a-hit line to agent 3's next-turn stash (the 2nd skip counted, not said), the door reads rules-off; the switch
//     on ⇒ the owed look judges BOTH skipped messages and they wake; the day's budget spent ⇒ ONE For-you item naming whose
//     rules paused, one line, no wake; RED CONTROL (the base: no skip doors) ⇒ silent, nothing re-judged. C adds the hour
//     cap's line; E / F add the road's chip (live · paused: budget spent · off: rules switch · zh plugin off);
//   E the Notify… dialog's decision row in Chrome (the REAL editor, an esbuild iife over a stub HTTP server): the
//     condition, the route options, the threshold, the cost line from the server's estimate, Save carries the moved
//     threshold and the routes; the plugin OFF is said ON the row with Open Plugins (no greyed control); desk 1100 (en)
//     + phone 390 (zh); PNGs → DECISION_RULE_PNG_DIR (editor.png, phone.png).
//     主开发 r9987: every press goes through the still door (scripts/scratch.mjs stillPresser); the phone row is pressed only after its
//     last draw (the estimate landed); a RED places the hosted first try's condition at will (the estimate landing between a press
//     and its release: the row's door is rebuilt under it) and the cure's road is read on the same held estimate.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET, stillPresser } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): the start's own temp folder
// B-1279 slice 4 (主开发 r11298, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-decision-rule'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = require(path.join(repo, 'src/channel-filter.js'));
const ENG = require(path.join(repo, 'src/server/channels-engine.js'));
const CH = require(path.join(repo, 'src/channels/index.js'));
const { makeRecord, makeConversation } = require(path.join(repo, 'src/channel-record.js'));
const S = require(path.join(repo, 'src/server/integration-store.js'));
const DE = require(path.join(repo, 'src/server/decision-engine.js'));
const { PluginManager } = require(path.join(repo, 'src/plugins.js'));
const DP = require(path.join(repo, 'src/plugins/llm.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.DECISION_RULE_PNG_DIR || '';

// ── the fake provider (OpenAI dialect): it judges the record's own `body:` line ──
const got = [];
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => { b += c; });
  req.on('end', () => {
    let body = null; try { body = JSON.parse(b); } catch { }
    got.push({ path: req.url, raw: b, body });
    const json = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url !== '/v1/decisions' || !body) return json(404, { error: 'no such route' });
    const line = (/\nbody: ([^\n]*)/.exec(body.input) || [])[1] || '';
    const answers = body.questions.map((q) => {
      if (q.type === 'predicate') return { type: 'predicate', name: q.name, probability: /invoice/i.test(line) ? 0.9 : 0.1 };
      const pick = /server|outage/i.test(line) ? 'tech' : 'billing';
      const p = pick === 'tech' ? 0.85 : 0.8;
      return { type: 'choice', name: q.name, choice: pick, probabilities: q.choices.map((c) => ({ value: c.value, probability: c.value === pick ? p : (1 - p) / (q.choices.length - 1) })), confidence: p };
    });
    json(200, { answers, usage: { input_tokens: Math.ceil(b.length / 4) } });
  });
});
const FPORT = await freePort();
await new Promise((r) => fake.listen(FPORT, '127.0.0.1', r));
const BASE = { openai: `http://127.0.0.1:${FPORT}` };

const ROOT = scratch('decision-rule');
fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() {}, warn() {}, error() {} };
const DDIR = path.join(ROOT, 'decision'); fs.mkdirSync(DDIR, { recursive: true });
const SECRET = 'sk-dummy-decision-rule-0001';
let sObj = {}; // lane plugin-settings-p0: the plugin's switches are settings rows — one settings store that outlives a "restart" (data/settings.json does)
function decisionSide() {
  const store = S.create({ dataDir: DDIR, env: {}, log: quiet });
  const eng = DE.create({ dataDir: DDIR, integrations: store, baseUrlFor: BASE, log: quiet });
  const pm = new PluginManager({ dataDir: DDIR, plugins: [DP], decisionEngine: eng, settings: { read: () => sObj, patch: (p) => { sObj = { ...sObj, ...p }; for (const [k, v] of Object.entries(sObj)) if (v === null) delete sObj[k]; } } });
  return { store, eng, pm };
}
let D = decisionSide();
D.store.setIntegration('llm', { provider: 'openai', apiKey: SECRET });
D.pm.setEnabled('llm', true);
D.pm.setConfig('llm', { rules: true, routing: true });

const GA = { kind: 'group', id: 'T-a', name: 'Billing desk' }, GB = { kind: 'group', id: 'T-b', name: 'Tech desk' }, AG3 = { kind: 'agent', id: 'agent-3', name: 'Ledger' };
const PRED = F.validateRule({ kind: 'decision', condition: 'the sender asks me to pay an invoice' }).rule;
const ROUTE = F.validateRule({ kind: 'decision', condition: 'which desk should take this message', question: 'choice', threshold: 0.6, choices: [{ value: 'billing', description: 'money, invoices, refunds', to: GA }, { value: 'tech', description: 'outages, bugs, servers', to: GB }] }).rule;
const LIVE = [{ cid: 'agent-1', name: 'One', groups: ['T-a'] }, { cid: 'agent-2', name: 'Two', groups: ['T-b'] }, { cid: 'agent-3', name: 'Ledger', groups: [] }];

// THE DAY EDGE (lane bl-mail, 主开发 r5556): a world's clock is the wall clock at its start plus 61 s at each ingest, and the engine
// counts «skipped today» by the LOCAL day (src/server/channels-engine.js dayOfNow / noteSkips / judgedRoadFor). A run that started in
// the last minutes of its zone's day crossed the edge inside a world: the hosted run at 23:57Z UTC skipped section C's second record on
// one day and its third on the next (the door read 1 where the leg wants 2; the skip said twice where it wants one line). THE LAW: no
// world of this suite lets its own clock cross its zone's day edge inside a run. The base stays the wall clock (the records, the caps
// and the estimates read the wall clock beside it), STEPPED BACK only when the suite's whole span would cross the edge. THE SPAN, as
// measured: the longest world ingests 3 records (3 × 61 s = 183 s; sections C and D), and the suite ran 5.1 s and 6.7 s on the hosted
// runner (both tries) — RUN_BOUND_MS bounds it at 60 s. Every world's crossing is witnessed (one line at the end, red by name).
const INGEST_STEP_MS = 61e3, MAX_INGESTS = 3, RUN_BOUND_MS = 60e3;
const SPAN_MS = MAX_INGESTS * INGEST_STEP_MS + RUN_BOUND_MS;
const dayEdgeAfter = (t) => { const d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); };   // the next local midnight
const localDay = (t) => new Date(t).toDateString();
const T0 = Date.now(), EDGE0 = dayEdgeAfter(T0);
const STEP_MS = T0 + SPAN_MS >= EDGE0 ? T0 + SPAN_MS - EDGE0 + 1000 : 0;
const crossed = [];
async function world(name, { watchers, decisionEngine = D.eng, ENGM = ENG, base: baseAt = null }) {
  const A = 'dr', OPS = 'ops';
  const recs = [];
  const mint = (vid, text) => makeRecord({ adapterId: A, convId: OPS, vendorId: vid, at: Date.now() + recs.length, author: { id: 'u-ada', name: 'Ada', isSelf: false, isBot: false }, text, mentions: [], attachments: [], replyTo: null, threadKey: OPS, raw: {} });
  const mod = {
    kind: A,
    caps: { receive: 'poll', history: 'page', pollInterval: { hot: 30, cold: 300, floor: 10 }, listConversations: true, sendAs: ['user'], identityMarking: 'none', identityMarkingWhere: null, identityMarkingText: null, tosRisk: 'none', idempotency: 'key', threading: 'thread-id', editSent: false, readReceipts: false, attachments: 'metadata' },
    create() {
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['fake'], why: null }; } },
        async listConversations() { return { conversations: [makeConversation({ id: OPS, vendorId: OPS, title: 'Ops room', kind: 'group', participants: 'Ada', lastAt: null })], cursor: null, complete: true }; },
        async convCaps() { return { read: 'yes', sendAs: ['user'], why: null, at: Date.now() }; },
        async history(convId, { anchor = null, limit = 50 } = {}) {
          let idx = 0;
          if (anchor) { const at = recs.findIndex((r) => r.vendorId === anchor); idx = at >= 0 ? at + 1 : 0; }
          const anchorFound = !anchor || idx > 0;
          const pending = recs.slice(idx), page = pending.slice(0, limit), drained = page.length === pending.length;
          return { records: page, anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: anchorFound && drained, complete: anchorFound && drained };
        },
        async send() { return { ok: true, vendorMessageId: 'x', at: Date.now(), sentAs: 'user' }; },
        async reconcile() { return { unknown: true }; },
      };
    },
  };
  const ladder = { calls: [], stash: [],
    async deliverToConversation(cid, text, opts) { ladder.calls.push({ cid, text, opts }); return { ok: true, lane: 'message' }; },
    stashFor(cid, env) { ladder.stash.push({ cid, ...env }); },
    registerStashGate(fn) { ladder.gate = fn; return () => { ladder.gate = null; }; } };   // the real ladder asks this gate at every read of the stash
  const lines = [];
  const log = { log: (s) => lines.push(String(s)), warn: (s) => lines.push(String(s)), error: (s) => lines.push(String(s)) };
  const dataDir = path.join(ROOT, name);
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: A, label: 'DR chat', enabled: true, linkedAt: 1, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: null, scan: null }] }));
  const registry = CH.createChannelRegistry(); registry.register(mod);
  const base = baseAt !== null ? baseAt : Date.now() - STEP_MS; let offset = 0;   // a PLACED base (the day edge's control) or the wall clock, stepped back by STEP_MS only near the edge
  const e = ENGM.create({ dataDir, env: {}, registry, broadcast: () => {}, log, deliver: ladder, userTodos: { add() { return { id: 'x' }; }, get() { return null; }, setStatus() {} }, serverSetting: () => undefined, liveSessions: () => LIVE, now: () => base + offset, decisionEngine });
  await e.pass(A, { force: true });
  const OPSC = { kind: 'conversation', convId: OPS };
  const a = await e.setAccess(A, OPSC, [{ principal: AG3, authority: 'draft' }, { principal: GA, authority: 'draft' }, { principal: GB, authority: 'draft' }]);
  const s = await e.setWatchers(A, OPSC, watchers);
  const ingest = async (vid, text) => { offset += INGEST_STEP_MS; if (baseAt === null && localDay(base + offset) !== localDay(base)) crossed.push(name); recs.push(mint(vid, text)); await e.pass(A, { force: true }); await e.settleWakes(); };
  return { e, ladder, lines, ingest, set: { a, s }, stop: () => { try { e.stop && e.stop(); } catch { } } };
}
const W = (principal, rules) => ({ principal, notify: 'wake', delivery: 'wake', mode: 'filtered', filter: { match: 'any', rules } });
const callsTo = (w, cid) => w.ladder.calls.filter((c) => c.cid === cid);

console.log('A one call per record carrying both questions; the predicate wakes, the route picks group B');
const R1 = 'Invoice 42 is overdue and the server is down — please pay the hosting bill today.';
{
  const w = await world('a', { watchers: [W(AG3, [PRED]), W(GA, [ROUTE]), W(GB, [ROUTE])] });
  ok(gateOf(w.set.a.ok) && gateOf(w.set.s.ok) && w.set.s.watchers.length === 3, 'setup: three access rows, three watchers (agent 3: the predicate; groups A and B: the same route rule)', w.set.s);
  await w.ingest('dr-1', R1);
  const q = got[got.length - 1];
  ok(got.length === 1 && q.body.questions.length === 2 && q.body.questions.map((x) => x.type).join() === 'predicate,choice', `ONE call for the record with BOTH questions (the route rule on two rows = one question): ${got.length} call, ${q && q.body.questions.length} questions`, got.map((g) => g.body && g.body.questions.map((x) => x.name)));
  const ch = q.body.questions.find((x) => x.type === 'choice');
  ok(gateOf(ch) && ch.choices.map((c) => c.value).join() === 'billing,tech,none' && gateOf(/money, invoices/.test(ch.choices[0].description)) && verdictOf(q.body.questions[0].instructions.includes(PRED.condition)), 'the questions carry the conditions; the choice offers billing / tech / none with the person\'s descriptions', ch);
  ok(!q.raw.includes(SECRET) && gateOf(q.body.input.includes('body: Invoice 42 is overdue')) && !q.body.input.includes(PRED.condition), 'the input = the record (the condition rides the question, paid once); no key in the body');
  const c3 = callsTo(w, 'agent-3'), c2 = callsTo(w, 'agent-2'), c1 = callsTo(w, 'agent-1');
  ok(c3.length === 1 && verdictOf(c3[0].text.includes('decision: the sender asks me to pay an invoice → 0.90')), 'the predicate hit (p 0.90 ≥ 0.70) wakes agent 3 — the wake block names the condition and the probability', c3.map((c) => c.text.slice(0, 600)));
  ok(c2.length === 1 && gateOf(c2[0].text.includes('decision: which desk should take this message → Tech desk 0.85')) && c1.length === 0, 'the ROUTE hands the record to group B\'s member (agent 2) — group A\'s member (agent 1) gets nothing', { c1: c1.length, c2: c2.map((c) => c.text.slice(0, 400)) });
  ok(verdictOf(w.ladder.calls.every((c) => c.opts && c.opts.spendReason === 'channel-message')), 'every wake rides the ladder\'s existing money door (spendReason channel-message — no new spend reason)');
  await w.ingest('dr-2', 'Could you refund the duplicate charge on my card?');
  const q2 = got[got.length - 1];
  ok(got.length === 2 && q2.body.questions.length === 2 && callsTo(w, 'agent-1').length === 1 && gateOf(callsTo(w, 'agent-1')[0].text.includes('→ Billing desk 0.80')) && callsTo(w, 'agent-3').length === 1 && callsTo(w, 'agent-2').length === 1, 'the next record: one more call; billing ⇒ group A\'s member is woken, the predicate (p 0.10) wakes nobody');
  const st = D.eng.status().today.byUse;
  ok(gateOf(st.routing) && st.routing.calls === 2 && !st.rule, 'D1 counts the two calls under `routing` (a call that carries a route is the routing use)', st);
  w.stop();
}

console.log('B a re-pass after a restart makes NO call (the memo) and still wakes');
{
  D = decisionSide();   // a new decision engine over the same data: the memo is read back from data/decision-memo.json
  const n = got.length;
  const w = await world('b', { watchers: [W(AG3, [PRED]), W(GA, [ROUTE]), W(GB, [ROUTE])], decisionEngine: D.eng });
  await w.ingest('dr-1', R1);
  ok(got.length === n && callsTo(w, 'agent-3').length === 1 && callsTo(w, 'agent-2').length === 1 && callsTo(w, 'agent-1').length === 0, `the same record judged again after a restart: 0 new calls (${got.length - n}); agent 3 and group B are still woken from the memo's answers`);
  w.stop();
}

console.log('C the rule\'s hour cap spent ⇒ no call + ONE journal line');
{
  const P1 = { ...PRED, perHour: 1 };
  const w = await world('c', { watchers: [W(AG3, [P1])] });
  const n = got.length;
  await w.ingest('dr-c1', 'Invoice 7 is due Friday.');
  await w.ingest('dr-c2', 'Invoice 8 is due Monday.');
  await w.ingest('dr-c3', 'Invoice 9 is due Tuesday.');
  const said = w.lines.filter((l) => /decision rule d[0-9a-f]{16} not judged — per-hour/.test(l));
  ok(got.length === n + 1 && callsTo(w, 'agent-3').length === 1, `perHour 1: the first record is judged (1 call), the next two are not (${got.length - n} call in all) — no wake for them`);
  ok(said.length === 1, `ONE journal line for the spent hour, not one per record (${said.length})`, w.lines);
  const hl = w.ladder.stash.filter((s) => s.cid === 'agent-3' && /matched nothing today/.test(s.text));
  const hr = w.e.judgedRoadFor({ match: 'any', rules: [P1] }, { cid: 'agent-3' });
  ok(hl.length === 1 && gateOf(/^1 message matched nothing today because your judged rules could not run: the rule used its judgments for this hour\./.test(hl[0].text)) && gateOf(hr) && hr.state.why === 'hour-cap' && verdictOf(/\(1 an hour\) — the rule is saved and starts in the next hour \(the rule's own --per-hour cap\) — 2 messages matched nothing today because of it$/.test(hr.line)),
    'lane judged-watch-state: the hour cap is SAID — agent 3 gets ONE not-a-hit line (the second skip counted, not said); the door reads hour-cap with today\'s 2', { hl: hl.map((s) => s.text), hr });
  w.stop();
}

console.log('C2 THE DAY EDGE, PLACED (主开发 r5556 / r5560): section C\'s world with the local midnight between its second and third records');
{
  // CONTROL: the same rule and three records, the local midnight placed BETWEEN the second record (base + 2 steps) and the third
  // (base + 3 steps) — the only window where the leg goes red (主开发 r5560: a base 183 s to 122 s before midnight; a later base puts
  // both skips on the new day): the base 2.5 steps before it. The second skip is on one day, the third on the next: the door counts
  // today's 1, and the third skip is the new day's first, said again
  const P1 = { ...PRED, perHour: 1 };
  const edge = dayEdgeAfter(Date.now());
  const w = await world('c-edge', { watchers: [W(AG3, [P1])], base: edge - 2.5 * INGEST_STEP_MS });   // midnight halfway between the 2nd and 3rd records
  await w.ingest('dr-e1', 'Invoice 17 is due Friday.');
  await w.ingest('dr-e2', 'Invoice 18 is due Monday.');
  await w.ingest('dr-e3', 'Invoice 19 is due Tuesday.');
  const hl = w.ladder.stash.filter((s) => s.cid === 'agent-3' && /matched nothing today/.test(s.text));
  const hr = w.e.judgedRoadFor({ match: 'any', rules: [P1] }, { cid: 'agent-3' });
  ok(hl.length === 2 && gateOf(hr) && hr.state.why === 'hour-cap' && verdictOf(/— 1 message matched nothing today because of it$/.test(hr.line)),
    `C2 CONTROL, THE DAY EDGE PLACED: a world whose clock crosses its local midnight inside section C's three records — the stash holds ${hl.length} not-a-hit lines and the door reads «1 message matched nothing today»: section C's two wants both broken, red by name`, { hl: hl.map((s) => s.text), hr });
  w.stop();
}

console.log('D the plugin off ⇒ no call; the routing switch off ⇒ only the predicate is asked');
{
  D.pm.setEnabled('llm', false);
  const w = await world('d', { watchers: [W(AG3, [PRED]), W(GB, [ROUTE])] });
  const n = got.length;
  await w.ingest('dr-d1', 'Invoice 11 — the server is down.');
  await w.ingest('dr-d2', 'Invoice 12 — the server is down again.');
  const off = w.lines.filter((l) => /not judged — plugin-off/.test(l));
  ok(got.length === n && !w.ladder.calls.length && off.length === 2, `plugin off: 0 calls, 0 wakes, one journal line per rule (${off.length}) — not per record`, w.lines);
  D.pm.setEnabled('llm', true);
  D.pm.setConfig('llm', { routing: false });
  await w.ingest('dr-d3', 'Invoice 13 — the server is down for good.');
  const q = got[got.length - 1];
  ok(got.length === n + 1 && q.body.questions.length === 1 && q.body.questions[0].type === 'predicate' && callsTo(w, 'agent-3').length === 1 && !callsTo(w, 'agent-2').length && verdictOf(w.lines.some((l) => /not judged — feature-off/.test(l))), 'routing off: the call carries ONLY the predicate (rules on); the route is said feature-off and routes nothing');
  D.pm.setConfig('llm', { routing: true });
  w.stop();
}

console.log('G a judged rule that cannot run is SAID and never a "no" (lane judged-watch-state, B-f42e): the agent once a day, the owner once, re-judged when the road returns + the RED base');
{
  const { UserTodoManager } = require(path.join(repo, 'src/user-todos.js'));
  fs.mkdirSync(path.join(ROOT, 'g-todos'), { recursive: true });
  const todos = new UserTodoManager({ dataDir: path.join(ROOT, 'g-todos') });
  D.eng.attachInbox(todos, { tickMs: 0 });   // the owner's For-you store (the server wires the user-todos manager here)
  D.pm.setConfig('llm', { rules: false });
  const w = await world('g', { watchers: [W(AG3, [PRED])] });
  const n = got.length;
  await w.ingest('dr-g1', 'Invoice 21 is overdue — please pay it today.');
  await w.ingest('dr-g2', 'Invoice 22 is overdue too.');
  const told = w.ladder.stash.filter((s) => s.cid === 'agent-3' && /matched nothing today/.test(s.text));
  ok(got.length === n && !w.ladder.calls.length, 'the Rules switch off: 0 calls, no wake');
  ok(told.length === 1 && gateOf(/^1 message matched nothing today because your judged rules could not run: the LLM plugin's Rules switch is off\./.test(told[0].text)) && told[0].kind === 'notification' && verdictOf(/not a "no"/.test(told[0].text)),
    'the agent that armed the rule gets ONE line through its next-turn stash (never a wake); the second skip the same day is counted, not said again', w.ladder.stash.map((s) => s.text));
  ok(told[0].source === 'channel' && JSON.stringify(told[0].about && told[0].about.keys) === JSON.stringify(['dr/ops']) && w.ladder.gate('agent-3', told[0]) === null,
    'lane ci-337-reds: the line files `about` like the engine\'s other stash producers — the conversation its count came from (dr/ops) — and the stash gate keeps it while agent 3 still sees ops', told[0].about);
  const rd = w.e.judgedRoadFor({ match: 'any', rules: [PRED] }, { cid: 'agent-3' });
  ok(gateOf(rd) && !rd.state.live && rd.state.why === 'rules-off' && verdictOf(/— 2 messages matched nothing today because of it$/.test(rd.line)), 'the door reads the same road: rules-off, with today\'s 2 skips', rd);
  ok(!todos.openItems().some((i) => i.plugin === 'llm'), 'a switch the owner turned off is no budget pause: nothing in For you');
  D.pm.setConfig('llm', { rules: true });
  const handed = await w.e.owedPass(); await w.e.settleWakes();
  const c3 = callsTo(w, 'agent-3');
  ok(handed === 2 && got.length === n + 2 && gateOf(c3.some((c) => /Invoice 21/.test(c.text))) && verdictOf(c3.some((c) => /Invoice 22/.test(c.text))), `the switch on ⇒ the owed look judges BOTH skipped messages (${got.length - n} calls) and their hits wake agent 3 — a skip was never a "no"`, { handed, c3: c3.map((c) => c.text.slice(0, 300)) });
  const again = await w.e.owedPass();
  ok(again === 0 && got.length === n + 2 && verdictOf(w.e.judgedRoadFor({ rules: [PRED] }).state.live), 'nothing is owed twice (0 handed back, 0 calls); the road reads live');
  // lane ci-337-reds: the owner removes agent 3 from ops before its next turn ⇒ the waiting line is withheld (the gate reads `about`)
  const rv = await w.e.setAccess('dr', { kind: 'conversation', convId: 'ops' }, [{ principal: GA, authority: 'draft' }, { principal: GB, authority: 'draft' }]);
  const gone = w.ladder.gate('agent-3', told[0]);
  ok(gateOf(rv) && gateOf(rv.ok) && gateOf(gone) && gone.drop === true, 'agent 3\'s access to ops removed ⇒ the stash gate withholds its waiting judged-rules line (the count of a conversation it no longer sees)', { rv: rv && rv.ok, gone });
  ok(w.ladder.gate('agent-3', { ...told[0], about: undefined }) === null, 'RED CONTROL (the cut 4da1464c): the same line without `about` is KEPT by the gate — the revoked agent would read it on its next turn');
  w.stop();
  // the day's budget spent: the judge refuses (its journal line), the agent is told once, the owner ONCE in For you
  D.pm.setConfig('llm', { dailyBudgetCents: 0 });
  const w2 = await world('g2', { watchers: [W(AG3, [PRED]), W(GB, [ROUTE])] });
  const n2 = got.length;
  await w2.ingest('dr-g3', 'Invoice 31 — the server is down.');
  await w2.ingest('dr-g4', 'Invoice 32 — the server is still down.');
  const items = todos.openItems().filter((i) => i.plugin === 'llm');
  ok(got.length === n2 && items.length === 1 && gateOf(/Paused today: Ledger, Tech desk\./.test(items[0].detail)) && items[0].urgency === 'low' && items[0].origin === 'plugin', 'the budget spent: 0 calls, ONE For-you item for the owner naming whose rules paused (agent 3, group B) — two batches, one item', items.map((i) => [i.text, i.detail]));
  const bl = w2.ladder.stash.filter((s) => s.cid === 'agent-3' && /today's LLM budget is spent/.test(s.text));
  ok(bl.length === 1 && !w2.ladder.calls.length && verdictOf(w2.lines.some((l) => /not judged — daily-budget/.test(l))), 'agent 3 is told once (the budget) and nobody is woken — the judge\'s own refusal is journalled as before', w2.ladder.stash.map((s) => s.text));
  D.pm.setConfig('llm', { dailyBudgetCents: 100 });
  w2.stop();
  // RED CONTROL = the base: without the skip's doors a rule armed with its switch off answers nothing, the skip is silent
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MC = mutantCopies('decision-rule-road', repo);
  const esrc = fs.readFileSync(path.join(repo, 'src/server/channels-engine.js'), 'utf8');
  const A0 = '    if (!skips.length) return;\n';
  ok(esrc.split(A0).length === 2, 'control anchor present (the skip doors\' entry)');
  const SILENT = MC.load('src/server/channels-engine.js', editAnchor(esrc, A0, '    return;\n', "src/server/channels-engine.js"), 'silent');
  D.pm.setConfig('llm', { rules: false });
  const wc = await world('gc', { watchers: [W(AG3, [PRED])], ENGM: SILENT });
  await wc.ingest('dr-gc1', 'Invoice 41 is overdue.');
  D.pm.setConfig('llm', { rules: true });
  const hc = await wc.e.owedPass(); await wc.e.settleWakes();
  ok(!wc.ladder.stash.length && hc === 0 && !callsTo(wc, 'agent-3').length, 'RED CONTROL (the base): no line, nothing owed, nothing judged when the switch comes back — the legs above are RED on it');
  wc.stop(); todos.stop();
}

// ── E the Notify… dialog's decision row in headless Chrome ───────────────────
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP the editor leg: no chrome/chromium'); finish(); }
const express = require(path.join(repo, 'node_modules/express'));
const esbuild = require(path.join(repo, 'node_modules/esbuild'));
const web0 = path.join(ROOT, 'web'); fs.mkdirSync(web0, { recursive: true });
const DLG_OPTS = { stdin: { contents: `import { showNotifyDialog } from ${JSON.stringify(path.join(repo, 'src/lib/channel-filter-editor.js'))};
window.app = { isMobile: innerWidth < 600, wm: { windows: new Map() }, sidebar: { _webuiSessions: [{ backendSessionId: 'agent-3', name: 'Ledger' }], _tasks: [{ id: 'T-a', title: 'Billing desk' }, { id: 'T-b', title: 'Tech desk' }] }, openPluginsDialog() { window.__plugins = (window.__plugins || 0) + 1; }, _settingsUI: { open(o) { (window.__settingsOpened = window.__settingsOpened || []).push(o); } } };
window.__open = () => showNotifyDialog(window.app, { kind: 'conversation', conv: { adapterId: 'dr', id: 'ops', title: 'Ops room' } });
window.__open();`, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(web0, 'dlg.js'), loader: { '.css': 'empty' }, logLevel: 'error',
  plugins: [{ name: 'stamp', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'stamp', namespace: 'stamp' })); b.onLoad({ filter: /.*/, namespace: 'stamp' }, () => ({ contents: 'export const BUILD_VERSION = "test";', loader: 'js' })); } }] };
await esbuild.build(DLG_OPTS);
// 主开发 r10034 (2): the RED's page — the same bundle with the editor's row refresh as it was (its off line and door rebuilt at every
// landing), swapped in memory for that one file; nothing is written into the tree
const EDITOR = path.join(repo, 'src/lib/channel-filter-editor.js');
const EDITOR_TEXT = fs.readFileSync(EDITOR, 'utf8');
const EDITOR_REDS = {
  refresh: editAnchor(EDITOR_TEXT, '    if (off.dataset.offKey !== offKey) {', '    if (true) {   // RED: the refresh as it was, the off line and its door built again at every landing', 'src/lib/channel-filter-editor.js'),
  order: editAnchor(EDITOR_TEXT, '  box.append(off, cost);', '  box.append(cost, off);   // RED (r10036 (3)): the cost line above the door, as it was', 'src/lib/channel-filter-editor.js'),
};
for (const [name, text] of Object.entries(EDITOR_REDS)) await esbuild.build({ ...DLG_OPTS, outfile: path.join(web0, `dlg-${name}.js`), plugins: [...DLG_OPTS.plugins, { name: 'editor-red', setup(b) { b.onLoad({ filter: /channel-filter-editor\.js$/ }, () => ({ contents: text, loader: 'js', resolveDir: path.dirname(EDITOR) })); } }] });
const HIST = Array.from({ length: 140 }, (_, i) => makeRecord({ adapterId: 'dr', convId: 'ops', vendorId: `h${i}`, at: Date.now() - i * 1.2 * 3600e3, author: { id: 'u-ada', name: 'Ada', isSelf: false, isBot: false }, text: `message ${i}`, mentions: [], attachments: [], replyTo: null, threadKey: 'ops', raw: {} }));
const saved = [];
let convRules = null;   // lane dm-reply-infers (F): the reply rule's row instead of the two decision rules
const conv = () => ({ id: 'ops', adapterId: 'dr', title: 'Ops room', own: { access: [{ principal: AG3, authority: 'draft' }, { principal: GA, authority: 'draft' }, { principal: GB, authority: 'draft' }], watchers: [{ ...W(AG3, convRules || [PRED, ROUTE]), dailyWakeCap: 40, digestMinutes: 30 }] }, eligibleAbove: [], authorityCaps: { offersSend: false, sendWhy: 'read-only-adapter', policyRequiresReview: true }, stats: { msgs7d: 140 } });
const web = express();
web.use(express.json());
web.get('/', (req, res) => res.type('html').send(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style.css"><style>body{margin:0;background:var(--bg-root)}</style></head><body><script>${req.query.lang ? `localStorage.setItem('vibespace.lang', ${JSON.stringify(String(req.query.lang))});` : ''}</script><script src="${EDITOR_REDS[String(req.query.red || '')] ? `/dlg-${req.query.red}.js` : '/dlg.js'}"></script></body></html>`));
web.get('/dlg.js', (req, res) => res.type('js').send(fs.readFileSync(path.join(web0, 'dlg.js'))));
web.get(/^\/dlg-(refresh|order)\.js$/, (req, res) => res.type('js').send(fs.readFileSync(path.join(web0, `dlg-${req.params[0]}.js`))));   // 主开发 r10034 (2) / r10036 (3): the reds' pages
web.get('/style.css', (req, res) => res.type('css').send(fs.readFileSync(path.join(repo, 'public/style.css'))));
web.get('/api/plugins', (req, res) => res.json({ plugins: D.pm.list() }));
web.get('/api/channels/dr/ops', (req, res) => res.json({ conversation: conv(), adapter: { id: 'dr', auth: { user: 'me' } } }));
let estHold = null;   // 主开发 r9987's red: while an array, the stub's estimate answers are HELD here until the red lets them go
web.post('/api/channels/dr/ops/estimate', (req, res) => { const answer = () => res.json({ ok: true, estimate: F.estimate(req.body.filter, HIST, { now: Date.now() }) }); if (estHold) estHold.push(answer); else answer(); });
web.post('/api/channels/dr/ops/rules/preview', (req, res) => res.json({ ok: true, matches: [], total: 0 }));
web.put('/api/channels/dr/ops/watchers', (req, res) => { saved.push(req.body); res.json({ ok: true, watchers: req.body.watchers }); });
web.use((req, res) => res.status(404).json({ error: 'not in this harness' }));
const PORT = await freePort();
const srv = await new Promise((r) => { const s = web.listen(PORT, '127.0.0.1', () => r(s)); });
const CDP_PORT = await freePort();
const chromeDir = scratch('decision-rule-chrome');
// B-1279 slice 4 (主开发 r11298, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { srv.close(); fake.close(); } catch {} for (const d of [chromeDir, ROOT]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const WebSocket = require(path.join(repo, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
async function page(w, h, lang, ready = `document.querySelectorAll('.chan-af-decision').length === 2`, { red = false } = {}) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  const until = async (expr, n = 80) => { for (let i = 0; i < n; i++) { await sleep(150); if (await ev(expr).catch(() => false)) return true; } return false; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?lang=${lang}${red ? `&red=${red}` : ''}` });
  await until(ready);
  // 主开发 r9987 (the release 2.369.437's hosted first try: «Open Plugins on the row» opened nothing): EVERY PRESS GOES THROUGH THE ONE
  // DOOR — the still press (scripts/scratch.mjs: the still look, the aim, the landing checked and a miss named), the target first
  // scrolled to the middle. The release's own press (one look, its centre, the mouse there) is kept for the red only: aimOf + mouse
  const still = stillPresser({ evalJs: ev, cdp });
  const press = async (sel, opts) => { const there = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); return true; })()`); return there ? still(sel, opts) : false; };
  const aimOf = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
  const mouse = (type, at) => cdp('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 });
  const shot = async (file, sel) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'start' })`); await sleep(200); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64')); };
  return { ev, until, press, still, aimOf, mouse, shot, close: () => { try { ws.close(); } catch {} } };
}
// 主开发 r9987: both decision rows' cost lines LANDED (the estimate's answer drawn: «≈ …», never «estimating…») — the row's last draw
const LANDED = `(() => { const c = [...document.querySelectorAll('.chan-dec-cost')]; return c.length === 2 && c.every((x) => /≈/.test(x.textContent)); })()`;
const ROW = `(() => {
  const rows = [...document.querySelectorAll('.chan-af-decision')];
  return rows.map((b) => ({ cond: b.querySelector('.chan-dec-cond')?.value, q: b.querySelector('.chan-dec-q')?.value, th: b.querySelector('.chan-dec-thv')?.textContent, ph: b.querySelector('.chan-dec-ph')?.value,
    opts: [...b.querySelectorAll('.chan-dec-opt')].map((o) => [o.querySelector('.chan-dec-val')?.value, o.querySelector('.chan-dec-to')?.value].join('>')), cost: b.querySelector('.chan-dec-cost')?.textContent,
    off: b.querySelector('.chan-dec-off')?.textContent || null, chip: (() => { const x = b.querySelector('.chan-road-chip'); return x && !x.hidden ? [x.dataset.road, x.textContent] : null; })(), disabled: [...b.querySelectorAll('input,select,textarea')].some((x) => x.disabled) })).concat([{ sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }]);
})()`;
{
  const pg = await page(1100, 1000, 'en');
  await pg.until(`/judgments\\/day/.test(document.querySelector('.chan-dec-cost')?.textContent || '')`);
  const R = await pg.ev(ROW);
  const [p, c] = R;
  ok(gateOf(p) && p.cond === PRED.condition && p.q === 'predicate' && p.th === '0.70' && p.ph === '20' && !p.opts.length, 'desk (en): the predicate row — the condition, yes/no, threshold 0.70, 20 an hour', p);
  ok(gateOf(c) && c.q === 'choice' && c.th === '0.60' && c.opts.join() === 'billing>group:T-a,tech>group:T-b', 'desk: the route row — one of billing → group A, tech → group B', c);
  const est = F.estimate({ rules: [PRED] }, HIST, { now: Date.now() });
  const want = F.decisionCost({ recordsPerDay: est.decision.judgedPerDay, perHour: 20, tokensPerCall: 1500, pricePerMtok: 0.1, budgetCents: 100 });
  ok(gateOf(new RegExp(`^≈ ${want.judgmentsPerDay} judgments/day ≈ \\$${want.usdPerDay.toFixed(4).replace('.', '\\.')} at the current price — within your \\$1\\.00 daily budget\\. How often`).test(p.cost)) && verdictOf(/known only once it runs/.test(p.cost)), `desk: the COST LINE from the server's estimate × D1's ceiling × the price ("${p.cost}")`, { want, cost: p.cost });
  ok(!p.off && !c.off && !p.disabled && !c.disabled, 'desk: the plugin on with a key and both switches ⇒ no off line; nothing greyed');
  ok(gateOf(p.chip) && p.chip[0] === 'live' && p.chip[1] === 'judged: live' && gateOf(c.chip) && c.chip[0] === 'live', 'lane judged-watch-state: the road\'s chip beside each judged row — «judged: live» (rule and route)', [p.chip, c.chip]);
  await pg.shot('editor.png', '.chan-af-list');
  await pg.ev(`(() => { const r = document.querySelectorAll('.chan-dec-th')[1]; r.value = '0.8'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const saveSel = await pg.ev(`(() => { const b = [...document.querySelectorAll('#chan-notify-dialog button, .chan-notify button')].find((x) => /^Save/.test(x.textContent.trim())); if (b) b.setAttribute('data-test-save', '1'); return !!b; })()`);
  ok(gateOf(saveSel) && gateOf(await pg.press('[data-test-save]')) && gateOf(await pg.until(`true`, 6)) && saved.length === 1, 'desk: Save sends the watchers', saved.length);
  const sw = saved[0] && saved[0].watchers && saved[0].watchers[0];
  const sr = sw && sw.filter && sw.filter.rules;
  ok(gateOf(sr) && sr.length === 2 && sr[1].kind === 'decision' && sr[1].threshold === 0.8 && sr[1].choices.map((o) => `${o.value}>${o.to.kind}:${o.to.id}`).join() === 'billing>group:T-a,tech>group:T-b' && verdictOf(F.validateFilter(sw.filter).ok), 'desk: the saved row carries the moved threshold (0.80) and both routes — and passes the server\'s validator', sw);
  pg.close();
  // lane judged-watch-state: the chip follows THE verdict over the plugin row — the day's budget spent, then the Rules switch off
  D.pm.setConfig('llm', { dailyBudgetCents: 0 });
  const pb = await page(1100, 1000, 'en', `!!document.querySelector('.chan-road-chip:not([hidden])')`);
  const B = await pb.ev(ROW);
  ok(gateOf(B[0].chip) && B[0].chip[0] === 'budget-spent' && B[0].chip[1] === 'paused: budget spent' && gateOf(B[1].chip) && B[1].chip[0] === 'budget-spent', 'the day\'s budget spent ⇒ «paused: budget spent» on both judged rows', [B[0].chip, B[1].chip]);
  await pb.shot('chip-budget.png', '.chan-af-decision');
  pb.close();
  D.pm.setConfig('llm', { dailyBudgetCents: 100, rules: false });
  const pr = await page(1100, 1000, 'en', `!!document.querySelector('.chan-road-chip:not([hidden])')`);
  const Rr = await pr.ev(ROW);
  ok(gateOf(Rr[0].chip) && Rr[0].chip[0] === 'rules-off' && Rr[0].chip[1] === 'off: rules switch' && gateOf(Rr[1].chip) && Rr[1].chip[0] === 'live', 'the Rules switch off ⇒ «off: rules switch» on the yes/no rule; the route rule rides Routing and stays «judged: live»', [Rr[0].chip, Rr[1].chip]);
  pr.close();
  D.pm.setConfig('llm', { rules: true });
  D.pm.setEnabled('llm', false);
  const ph = await page(390, 844, 'zh');
  await ph.until(`!!document.querySelector('.chan-dec-off')`);
  // 主开发 r9987: THE ROW's LAST DRAW before any look or press. Each estimate landing REBUILDS a decision row's off line (its Open Plugins
  // door: a new node) under a cost line that grows from «estimating…» to its whole sentence (channel-filter-editor.js, the row's
  // refresh); the estimate is asked 250 ms after the draw. The desk scene waited for that line; this one did not, and on the hosted
  // runner its press met the landing
  const landedPh = await ph.until(LANDED);
  const Z = await ph.ev(ROW);
  const fit = Z[Z.length - 1];
  ok(gateOf(Z[0].off) && gateOf(/LLM 插件已关闭/.test(Z[0].off)) && gateOf(Z[1].off) && !Z[0].disabled && !Z[1].disabled, `phone (zh): the plugin OFF is said on the row ("${Z[0].off}") — the controls stay live, never greyed`, Z);
  ok(fit.sw <= fit.vw + 1, `phone 390: the dialog fits (scrollWidth ${fit.sw} ≤ ${fit.vw})`, fit);
  ok(gateOf(Z[0].chip) && Z[0].chip[0] === 'plugin-off' && Z[0].chip[1] === '未生效：LLM 插件没开', `phone (zh): the chip says the plugin is off in Chinese ("${Z[0].chip && Z[0].chip[1]}")`, Z[0].chip);
  const pressedPh = await ph.press('.chan-dec-open'), openedPh = await ph.until(`window.__plugins === 1`, 10);
  ok(landedPh === true && gateOf(pressedPh) && verdictOf(openedPh), 'phone: Open Plugins on the row opens the Plugins card (app.openPluginsDialog) — pressed after the row\'s last draw, through the still door', { landedPh, press: ph.still.last, plugins: await ph.ev('window.__plugins || 0') });
  await ph.shot('phone.png', '.chan-af-decision');
  ph.close();
  {   // 主开发 r9987 THE RED, AT WILL: the hosted first try's condition placed — the stub HOLDS the estimate's answer (the row stands drawn,
      // its door under «estimating…»), and the answer lands while a press is out
    const heldPage = async ({ red = false } = {}) => { estHold = []; const pg = await page(390, 844, 'zh', undefined, { red }); await pg.until(`!!document.querySelector('.chan-dec-off')`); for (let i = 0; i < 80 && !estHold.length; i++) await sleep(150); return { pg, held: estHold.length > 0 }; };
    const letGo = () => { const n = estHold ? estHold.length : 0; for (const f of (estHold || []).splice(0)) f(); return n; };
    // 主开发 r10034 (2): A PERSON's PRESS IS NOT LOST TO A DOOR REBUILT UNDER IT — the release's own press (one look, its centre, the mouse
    // there), the estimate's answer landing between its press and its release: the editor keeps the door's node (its words did not change)
    // and the card opens ONCE. RED: the refresh as it was (the off line and door built again at every landing) — the hosted first try's
    // condition, made at will. Each prints the door's place and whether its node is the one pressed, before and after the landing
    const DOOR = `(() => { const e = document.querySelector('.chan-dec-open'); if (!e) return null; if (!window.__vsDoor) window.__vsDoor = e; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), height: Math.round(b.height), same: window.__vsDoor === e }; })()`;
    const pressDuringLanding = async ({ red = false } = {}) => {
      const T = await heldPage({ red });
      const aim = await T.pg.aimOf('.chan-dec-open');
      const before = await T.pg.ev(DOOR);
      if (aim) await T.pg.mouse('mousePressed', aim);
      const lets = letGo(); estHold = null;
      const landed = await T.pg.until(LANDED);
      const after = await T.pg.ev(DOOR);
      if (aim) await T.pg.mouse('mouseReleased', aim);
      await T.pg.until(`window.__plugins >= 1`, 10);
      const plugins = await T.pg.ev('window.__plugins || 0');
      T.pg.close();
      return { held: T.held, aim, lets, landed, before, after, plugins };
    };
    const K = await pressDuringLanding();
    ok(K.held && gateOf(K.aim) && K.lets >= 1 && K.landed === true && gateOf(K.before) && gateOf(K.after) && K.after.same === true && K.after.top === K.before.top && K.plugins === 1, `phone (r10034 / r10036) a person's press is not lost to the estimate's landing: the release's own press, the answer landing between its press and its release — the door's node kept and its place still (${K.before && K.after ? `its top ${K.before.top} → ${K.after.top} px` : 'not read'}: drawn before the cost line) and the card opened ONCE (${K.plugins} opens)`, K);
    const KR = await pressDuringLanding({ red: 'refresh' });
    ok(KR.held && gateOf(KR.aim) && KR.lets >= 1 && KR.landed === true && gateOf(KR.after) && KR.after.same === false && KR.plugins === 0, `phone RED «the refresh as it was» (r9987's condition, made at will): the door built again under the press — ${KR.before && KR.after ? `its top ${KR.before.top} → ${KR.after.top} px, a NEW node` : 'not read'} — and the card did NOT open (${KR.plugins} opens)`, KR);
    const KO = await pressDuringLanding({ red: 'order' });
    ok(KO.held && gateOf(KO.aim) && KO.lets >= 1 && KO.landed === true && gateOf(KO.before) && gateOf(KO.after) && KO.after.same === true && KO.after.top !== KO.before.top && KO.plugins === 0, `phone RED «the node kept, the door moved» (r10036 (3): the cost line above the door, as it was): the same node, but the landing cost line wrapped and moved the door (${KO.before && KO.after ? `its top ${KO.before.top} → ${KO.after.top} px` : 'not read'}) — the release came off it and the card did NOT open (${KO.plugins} opens)`, KO);
    // THE CURE's ROAD on the same condition: it waits for the row's last draw, so nothing is pressed while the answer is held; once it
    // lands, the still door presses and the card opens, once
    const C = await heldPage();
    const road = (async () => { const l = await C.pg.until(LANDED); return { landed: l, pressed: l ? await C.pg.press('.chan-dec-open') : false }; })();
    const early = await C.pg.until(`window.__plugins >= 1`, 4);
    const letC = letGo(); estHold = null;
    const cured = await road, openedC = await C.pg.until(`window.__plugins === 1`, 10);
    ok(C.held && early === false && letC >= 1 && cured.landed === true && cured.pressed === true && openedC === true, 'phone (r9987) THE CURE\'s ROAD on the same held estimate: nothing pressed while the answer was held; after the row\'s last draw the still door pressed and the card opened, once', { held: C.held, early, letC, cured, press: C.pg.still.last });
    C.pg.close();
  }
  D.pm.setEnabled('llm', true);
}
// ── F lane dm-reply-infers (B-6b4b): the reply rule's «Also judge plain replies» box — opt-in, saved as `infer`, the plugin
//    off SAID on it (the marker road works either way) ──
{
  const INFER = `(() => { const b = document.querySelector('.chan-af-infer'); if (!b) return null; const tick = b.querySelector('.chan-af-infer-tick'); const note = b.querySelector('.chan-af-infer-note');
    const chip = b.querySelector('.chan-road-chip');
    return { chip: chip && !chip.hidden ? [chip.dataset.road, chip.textContent] : null, on: !!(tick && tick.checked), label: b.querySelector('.chan-af-infer-on')?.textContent || '', note: note && !note.hidden ? note.textContent : null, words: note && !note.hidden ? (note.querySelector('.need-words')?.textContent || '') : null, door: (() => { const d = note && !note.hidden ? note.querySelector(':scope > .need-doors > button[data-door="settings:channels.replyInferHours"]') : null; return d ? { label: d.textContent, title: d.title } : null; })(), off: b.querySelector('.chan-dec-off')?.textContent || null, sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }; })()`;
  const saveNow = async (pg) => { await pg.ev(`(() => { const b = [...document.querySelectorAll('#chan-notify-dialog button, .chan-notify button')].find((x) => /^Save/.test(x.textContent.trim())); if (b) b.setAttribute('data-test-save', '1'); return !!b; })()`); return pg.press('[data-test-save]'); };
  const n0 = saved.length;
  convRules = [{ kind: 'reply-to-sent' }];
  const pg = await page(1100, 1000, 'en', `!!document.querySelector('.chan-af-infer')`);
  const r0 = await pg.ev(INFER);
  ok(gateOf(r0) && !r0.on && gateOf(/Also judge plain replies \(LLM plugin\)/.test(r0.label)) && r0.note === null && !r0.off, 'F desk (en): the reply rule\'s row carries the box — OFF by default, its note folded, nothing said about the plugin', r0);
  await pg.press('.chan-af-infer-tick');
  await pg.until(`document.querySelector('.chan-af-infer-tick').checked`, 10);
  const r1 = await pg.ev(INFER);
  // the block's hosted proof (checkpoint 61; stale, the product right): the ui-needs-a-button chain (pick 5) took the menu path out
  // of the note's words and put a door on the note's own line (channel-filter-editor.js inferBlock: settingsDoor
  // 'channels.replyInferHours', «How long after…»; this page's app now carries _settingsUI.open, as the real app does). THE LAW: the
  // words say what is judged and that it is judged once, with no menu path; the window is reached through that door, and a REAL
  // press opens Settings at that setting. RED CONTROLS: the same rule over the note without its door, and over the old menu-path words.
  const legF = (r) => !!r && r.on && /judged once: is it an answer to it\?/.test(r.words || '') && !/Settings ›/.test(r.note || '') && !!r.door && r.door.label === 'How long after…' && !!r.door.title && !r.off;
  ok(verdictOf(legF(r1)), 'F desk: ticked ⇒ the note says what is judged, once — no menu path in its words — and its own line carries the «How long after…» door to the window\'s setting; the plugin on ⇒ no off line', r1);
  const pressed = await pg.press('.chan-af-infer-note .need-doors [data-door="settings:channels.replyInferHours"]');
  const landed = await pg.until(`(window.__settingsOpened || []).length > 0`, 20);
  const opened = await pg.ev(`(window.__settingsOpened || []).slice(-1)[0] || null`);
  ok(pressed !== null && pressed !== false && verdictOf(landed), 'F desk: the door was found and pressed, and Settings was asked to open', { pressed, landed });
  ok(!!opened && opened.search === 'Judge a plain reply to an agent\'s message for (hours)' && opened.search === r1.door.title, 'F desk: a REAL press on that door opens Settings searched for the setting\'s own label («Judge a plain reply to an agent\'s message for (hours)»)', opened);
  ok(gateOf(legF(r1)) && !legF({ ...r1, door: null }) && !legF({ ...r1, note: r1.note + ' How long after the agent\'s message: Settings › Channels.' }), 'F desk RED CONTROLS: the rule fails on the note without its door (a page with no Settings door — the hosted red) and on the old words with the menu path');
  ok(!r0.chip && gateOf(r1.chip) && r1.chip[0] === 'live' && r1.chip[1] === 'judged: live', 'lane judged-watch-state: unticked ⇒ no chip; ticked ⇒ «judged: live»', [r0.chip, r1.chip]);
  await pg.shot('infer.png', '.chan-af-list');
  ok(gateOf(await saveNow(pg)) && gateOf(await pg.until('true', 6)) && saved.length === n0 + 1, 'F desk: Save sends the row', saved.length - n0);
  const sr = saved[n0] && saved[n0].watchers && saved[n0].watchers[0] && saved[n0].watchers[0].filter;
  ok(gateOf(sr) && JSON.stringify(sr.rules) === JSON.stringify([{ kind: 'reply-to-sent', infer: true }]) && verdictOf(F.validateFilter(sr).ok), 'F desk: the saved rule is `{kind: reply-to-sent, infer: true}` — the one grammar the CLI\'s --infer writes', sr);
  pg.close();
  convRules = [{ kind: 'reply-to-sent', infer: true }];
  const p2 = await page(1100, 1000, 'en', `!!document.querySelector('.chan-af-infer')`);
  const r2 = await p2.ev(INFER);
  await p2.press('.chan-af-infer-tick');
  await p2.until(`!document.querySelector('.chan-af-infer-tick').checked`, 10);
  ok(gateOf(r2) && gateOf(r2.on) && gateOf(await saveNow(p2)) && gateOf(await p2.until('true', 6)) && saved.length === n0 + 2 && JSON.stringify(saved[n0 + 1].watchers[0].filter.rules) === JSON.stringify([{ kind: 'reply-to-sent' }]), 'F desk: a stored `infer: true` draws ticked; unticked and saved ⇒ the rule is `{kind}` alone again (the marker-only row, byte for byte)', saved[n0 + 1] && saved[n0 + 1].watchers[0].filter);
  p2.close();
  D.pm.setEnabled('llm', false);
  const p3 = await page(390, 844, 'zh', `!!document.querySelector('.chan-af-infer .chan-dec-off')`);
  const r3 = await p3.ev(INFER);
  ok(gateOf(r3) && gateOf(r3.chip) && r3.chip[0] === 'plugin-off' && gateOf(/也判定普通回复/.test(r3.label)) && !/未生效/.test(r3.label), 'F phone (zh): the ticked box\'s chip says the plugin is off — beside the label, never inside it', r3 && r3.chip);
  ok(gateOf(r3) && gateOf(r3.on) && gateOf(/也判定普通回复/.test(r3.label)) && gateOf(/LLM 插件已关闭/.test(r3.off || '')) && gateOf(/引用和话题里的回复照常通知/.test(r3.off || '')) && r3.sw <= r3.vw + 1, `F phone 390 (zh): the plugin OFF is said on the ticked box ("${r3 && r3.off}") — quotes and topic replies still notify; the dialog fits`, r3);
  ok(gateOf(await p3.press('.chan-af-infer .chan-dec-open')) && verdictOf(await p3.until('window.__plugins >= 1', 10)), 'F phone: Open Plugins on the box opens the Plugins card');
  await p3.shot('infer-phone.png', '.chan-af-infer');
  p3.close();
  D.pm.setEnabled('llm', true);
  convRules = null;
}
ok(crossed.length === 0, `harness: no world's own clock crossed its zone's day edge inside the run (the base stepped back ${STEP_MS} ms: the span ${SPAN_MS / 1000} s from ${new Date(T0).toTimeString().slice(0, 8)} local) — the crossed worlds: ${JSON.stringify(crossed)}`);
finish();
function finish() {
  console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
  process.exit(fail ? 1 : 0);
}
