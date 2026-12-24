#!/usr/bin/env node
// test-channel-api-cards — B-2198 part 2 (lane channel-api-ui): ONE raw-API proposal = ONE card in the chat, the Outbox
// and For you (PURE src/channel-api-card.js), resolved together (ORCH src/server/channel-api-cards.js over a fake
// orchestrator + fake For-you store + fake delivery ladder): the For-you item per proposal, the decision answering it
// with the outcome, the receipt on the agent's next turn, the 24 h expiry and the withdrawal by name. ⑤ = patched-copy
// controls: each rule taken out of a mutant copy turns its row red. ④ (lane inline-receipts-compose-api): a proposal whose
// CLI waits on it (`api … --wait` / `api wait`) is read INLINE — its receipt message is never filed; a CLI that stopped
// waiting leaves it to the message road (the fallback).
import { landingWriter } from './scratch.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { verdictOf, gateOf as gateOfGuard } from './lib/check.mjs';
const waitUntil = async (pred, ms, what) => { for (let k = 0, n = Math.ceil(ms / 2); k <= n; k++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 2)); } console.log(`  … waited ${ms} ms of turns for ${what} — it never came`); return null; };   // B-1217 member 17: bounded by a COUNT of turns, says what never came
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 600)); } };
const H = 3600 * 1000, T0 = Date.UTC(2026, 9, 4, 12);
const base = (o = {}) => ({ id: 'api-aaaaaaaaaaaa', status: 'pending', cred: 'lark-1', credLabel: 'Lark · ops', at: T0, conv: 'agent-1', principal: { kind: 'agent', id: 'agent-1', name: 'Builder' }, method: 'POST', host: 'open.feishu.cn', path: '/open-apis/im/v1/messages', query: [['receive_id_type', 'chat_id']], digest: 'd'.repeat(64), sensitive: null, offersAlways: true, body: '{"x":1}', bodyBytes: 7, bodySha: 'e'.repeat(64), headers: { 'Content-Type': 'application/json' }, tier: 'write-ask', shape: 'POST open.feishu.cn/open-apis/im/v1/messages', ...o });

function pureRows(C, tag = '') {
  const R = {};
  const m = C.cardModel(base(), { now: T0 + H });
  R.pending = m.fate === 'pending' && m.actionable && m.outcome.key === 'Waiting for you · expires in {h} h' && m.outcome.params.h === 23;
  R.frozen = m.request.method === 'POST' && m.request.host === 'open.feishu.cn' && m.request.query === 'receive_id_type=chat_id' && m.headers[0] === 'Content-Type: application/json' && m.bodySha === 'e'.repeat(64) && m.bodyBytes === 7 && m.tier === 'write-ask';
  const withBody = (body, o = {}) => C.cardModel(base({ body, ...o })), start = withBody('y'.repeat(4096), { bodyBytes: 5000, bodyCut: 4096 });
  R.body400 = start.body.length === 4096 && start.bodyCut === 4096 && start.bodyBytes === 5000 && withBody('{"a":1}').body === '{\n  "a": 1\n}' && withBody('{"a":1}').bodyCut === 0 && start.sig !== withBody('y'.repeat(4096), { bodyBytes: 5000 }).sig;
  // row B-46db: laid out from its OWN text — an equal key twice, a number longer than a number can hold, 1.0, an escape that spells a character nobody sees
  const nest = '['.repeat(2000) + ']'.repeat(2000), list = `[${Array(30000).fill('0').join(',')}]`;
  R.bodyOwn = withBody('{"to":"one","to":"two","id":12345678901234567890,"n":1.0,"e":{},"l":[ ],"s":"a\\u202eb \\u4f60"}').body === '{\n  "to": "one",\n  "to": "two",\n  "id": 12345678901234567890,\n  "n": 1.0,\n  "e": {},\n  "l": [],\n  "s": "a⟦U+202E⟧b 你"\n}' && withBody(nest).body === nest && withBody(list).body === list && withBody('{"a":1').body === '{"a":1';
  R.queryOwn = C.cardModel(base({ query: [['text', 'hi&channel=C2'], ['a=b', '100%'], ['x', 'a=b+c']] })).address.endsWith('?text=hi%26channel=C2&a%3Db=100%25&x=a=b+c');
  R.alwaysNames = !!m.always && m.always.params.shape === 'POST open.feishu.cn/open-apis/im/v1/messages';
  R.sensitiveNoAlways = C.cardModel(base({ sensitive: 'DELETE', offersAlways: true })).always === null && !!C.cardModel(base({ sensitive: 'DELETE' })).sensitive;
  R.ran = C.cardModel(base({ status: 'ran', result: { status: 200, bytes: 1229 } })).outcome.key === 'Ran · {status} · {size}' && C.outcomeOf(base({ status: 'ran', result: { status: 200, bytes: 1229 } })).params.size === '1.2 KB';
  R.rejected = C.outcomeOf(base({ status: 'rejected', decidedBy: 'user' })).key === 'Rejected by you';
  R.expiredFate = C.fateOf(base({ status: 'rejected', decidedBy: 'expired' })) === 'expired' && C.fateOf(base({ status: 'rejected', decidedBy: 'withdrawn' })) === 'withdrawn';
  R.decidedNotActionable = ['ran', 'rejected', 'failed'].every((s) => !C.cardModel(base({ status: s })).actionable);
  R.sig = C.cardModel(base()).sig === C.cardModel(base()).sig && C.cardModel(base()).sig !== C.cardModel(base({ status: 'rejected', decidedBy: 'user' })).sig;
  const sw = C.sweepVerdicts([base({ id: 'a', at: T0 }), base({ id: 'b', at: T0 + 2 * H }), base({ id: 'c', at: T0 + 2 * H, cred: 'gone' }), base({ id: 'd', at: T0, status: 'ran' })], { now: T0 + 24 * H, live: (p) => (p.cred === 'gone' ? 'the account was removed' : null) });
  R.sweep = sw.length === 2 && sw.find((v) => v.id === 'a').by === 'expired' && sw.find((v) => v.id === 'c').by === 'withdrawn' && sw.find((v) => v.id === 'c').reason === 'the account was removed';
  const fy = C.forYouOf(base());
  R.forYou = fy.origin === 'channels' && fy.action.type === 'channel-api-proposal' && fy.action.id === 'api-aaaaaaaaaaaa' && fy.action.shown === 'd'.repeat(64) && /expires 24 h/.test(fy.detail);
  R.receipts = /RAN — HTTP 200, 1\.2 KB/.test(C.receiptText(base({ status: 'ran', result: { status: 200, bytes: 1229 } }))) && /REJECTED by the user — "not now"/.test(C.receiptText(base({ status: 'rejected', decidedBy: 'user', reason: 'not now' }))) && /EXPIRED — unanswered for 24 h/.test(C.receiptText(base({ status: 'rejected', decidedBy: 'expired' }))) && /WITHDRAWN — the account was removed/.test(C.receiptText(base({ status: 'rejected', decidedBy: 'withdrawn', reason: 'the account was removed' }))) && C.receiptText(base()) === null;
  // r11877 S4: the receipt MESSAGE carries the owed word when its line is not on disk yet (`owed`); a card with nothing to tell stays null
  R.owedWords = /RAN — HTTP 200, 1\.2 KB\..* Its line in the API log is not on disk yet \(the storage did not write it in time\); it is kept and the store writer writes it\.$/.test(C.receiptText(base({ status: 'ran', result: { status: 200, bytes: 1229 } }), { owed: true }) || '') && !/not on disk/.test(C.receiptText(base({ status: 'ran', result: { status: 200, bytes: 1229 } })) || 'not on disk') && C.receiptText(base(), { owed: true }) === null;
  R.sameWords = (() => { const p = base({ status: 'ran', result: { status: 200, bytes: 1229 } }); const f = C.resolvedFactOf(p).apiOutcome, o = C.cardModel(p).outcome; return f.key === o.key && JSON.stringify(f.params) === JSON.stringify(o.params); })();
  return R;
}
const WORDS = { owedWords: 'r11877 S4: the receipt message says the owed word when the card\'s line in the API log is not on disk yet — and nothing of it otherwise; a pending card has no receipt', pending: 'a pending card: Approve-able, says when it expires', frozen: 'the card shows the FROZEN request (method, host, path, query, headers, body size + sha256, tier)', body400: 'the 技术细节 fold draws all of the body its record holds, JSON on lines; a body whose start alone stands there carries how much of it that is', bodyOwn: 'row B-46db: JSON is laid out from its own text: a key written twice stands twice, a long number and 1.0 as they are written, a character an escape spells that is not drawn as its code; a nest too deep to lay out, a list of too many lines and a text that is no JSON stand as they are written', queryOwn: 'a query\'s value that holds a sign of the address (another parameter, its end) stands as the address sends it', alwaysNames: '"always allow" names the shape it will allow (D2)', sensitiveNoAlways: 'a sensitive card has NO always-allow button, says why', ran: 'Ran · 200 · 1.2 KB', rejected: 'Rejected by you', expiredFate: 'the sweep\'s fates are named (expired / withdrawn)', decidedNotActionable: 'a decided card answers nothing', sig: 'the keyed sig changes iff a drawn word changes', sweep: 'sweep: 24 h unanswered ⇒ expired; account gone ⇒ withdrawn by name; decided untouched', forYou: 'ONE For-you item (origin channels): Approve names the proposal + its digest', receipts: 'the next-turn receipt says ran / rejected (by whom) / expired / withdrawn', sameWords: 'the resolved For-you row and the card say the SAME outcome' };

console.log('① PURE card model (src/channel-api-card.js)');
const C = require(path.join(ROOT, 'src/channel-api-card.js'));
const { ownerListed } = require(path.join(ROOT, 'src/channel-api.js'));   // the hub's own rule of what its list holds: no stand-in below lists by another
const R = pureRows(C);
for (const k of Object.keys(WORDS)) ok(verdictOf(R[k]), WORDS[k]);

// ── ORCH over fakes ──
function harness(cardsPath = path.join(ROOT, 'src/server/channel-api-cards.js'), opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-apicards-'));
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  let clock = T0;
  const owedIds = new Set();
  const props = {}, creds = [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops', grants: [{ principal: { kind: 'agent', id: 'agent-1' }, tier: 'write-ask' }] }];
  const granted = new Set(['agent-1|lark-1']);
  // r5729 (law 9: a fixture plants a state only through a road the product has): the cards take a proposal's frozen facts from the
  // orchestrator's MEMORY (frozenFactsOf) — the release's harness wrote the proposals' file for the cards to read
  const SHA_X1 = require('crypto').createHash('sha256').update('{"x":1}').digest('hex');
  const api = {
    frozenFactsOf: (id) => (props[id] ? { headers: { 'Content-Type': 'application/json' }, bodySha: SHA_X1, bodyBytes: 7, bodyKind: null } : null),
    ownerView: () => ({ ok: true, creds: creds.slice(), proposals: ownerListed(Object.values(props), clock).map((p) => ({ ...p })) }),
    creds: (ctx) => ({ ok: true, creds: creds.filter((c) => granted.has(`${ctx.id}|${c.id}`)) }),
    reject: (id, { by = 'user', reason = null } = {}) => { const p = props[id]; if (!p || p.status !== 'pending') return { ok: false }; p.status = 'rejected'; p.decidedBy = by; p.reason = reason; p.decidedAt = clock; return { ok: true }; },
    lineOwedOf: (id) => owedIds.has(id),   // r11877 S4: the orchestrator's word — a card's line in the API log not on disk yet
    ran: (id) => { const p = props[id]; p.status = 'ran'; p.decidedBy = 'user'; p.decidedAt = clock; p.result = { status: 200, bytes: 1229 }; },
  };
  const todos = [], answered = [];
  const userTodos = { add: (key, it) => { const x = { id: `t-${todos.length + 1}`, key, ...it, status: 'open' }; todos.push(x); return x; }, resolveAnswered: (ids, by, fact) => { for (const id of ids) { const x = todos.find((t) => t.id === id); if (x && x.status === 'open') { x.status = 'done'; x.resolvedBy = by; x.resolvedFact = fact; answered.push(id); } } return ids; } };
  const delivered = [], stash = [], lifts = [], lands = []; let refuse = false, taken = false, landed = false;
  // r3919: the ladder's answer while its list is unread (`taken`), its peek and its lift's listeners — as the real ladder answers them
  const deliver = { deliverToConversation: async (cid, text, opts) => { delivered.push({ cid, text, opts }); return refuse ? { ok: false } : { ok: true }; }, stashFor: (cid, env) => { stash.push({ cid, env }); return taken ? { stored: false, taken: true, why: 'taken, not on disk: the list of messages waiting for conversations could not be read' } : { stored: true, why: null }; },
    stashPeek: (cid) => stash.filter((x) => x.cid === cid).map((x) => ({ ...x.env })), onStashLift: (fn) => { lifts.push(fn); },
    // r3988 (A): the stash's own word — an entry is IN THE FILE only after a write that LANDED holding it (`landed`)
    stashOnDisk: (cid, ref) => landed && stash.some((x) => x.cid === cid && x.env.ref === ref), onStashLanded: (fn) => { lands.push(fn); } };
  const { create } = require(cardsPath);
  const names = (adapterId, convId) => (adapterId === 'lark-1' && convId === 'oc_known' ? 'Product room' : null);   // the channel store's name ladder
  const cards = create({ dataDir: dir, api, userTodos: opts.userTodos || userTodos, deliver, names, now: () => clock, timer: false, log: { warn() {}, log() {} }, writer: opts.writer || landingWriter(), ...(opts.collectWindowMs ? { collectWindowMs: opts.collectWindowMs } : {}) });
  const add = (o) => { const p = base({ bodySha: undefined, headers: undefined, tier: undefined, shape: undefined, ...o }); props[p.id] = p; return p; };
  const drop = (id) => { delete props[id]; };   // the record lost from the view (a torn record set aside)
  return { owe: (id) => owedIds.add(id), dir, api, cards, add, drop, todos, answered, delivered, stash, creds, granted, setClock: (t) => { clock = t; }, refuse: (v) => { refuse = v; }, taken: (v) => { taken = v; }, lift: ({ wrote = true } = {}) => { landed = wrote; for (const fn of lifts) fn(); }, land: () => { landed = true; for (const fn of lands) fn(); } };
}
async function orchRows(h) {
  const R = {};
  h.add({ id: 'api-1', at: T0 });
  await h.cards.sync(); await h.cards.sync();
  R.oneItem = h.todos.length === 1 && h.todos[0].action.id === 'api-1' && h.todos[0].key === 'channels' && h.todos[0].origin === 'channels';
  const rec = h.cards.records().find((r) => r.id === 'api-1');
  R.record = !!rec && rec.todoId === 't-1' && rec.headers['Content-Type'] === 'application/json' && /^[0-9a-f]{64}$/.test(rec.bodySha || '') && rec.tier === 'write-ask' && rec.shape === 'POST open.feishu.cn/open-apis/im/*/messages';   // the orchestrator's own shapeOf (id-like segments as *)
  h.api.ran('api-1'); await h.cards.sync();
  R.decisionResolves = h.answered.includes('t-1') && h.todos[0].resolvedBy === 'channel-api' && h.todos[0].resolvedFact.apiOutcome.key === 'Ran · {status} · {size}';
  const d1 = h.delivered.find((d) => /api-1/.test(d.text));
  R.receipt = !!d1 && d1.cid === 'agent-1' && d1.opts.noWake === true && d1.opts.spendReason === 'channel-receipt' && /RAN — HTTP 200/.test(d1.text);
  await h.cards.sync();
  R.receiptOnce = h.delivered.filter((d) => /api-1/.test(d.text)).length === 1;
  h.refuse(true); h.add({ id: 'api-2', at: T0 }); await h.cards.sync(); h.setClock(T0 + 24 * H); await h.cards.sync();
  R.expired = h.api.ownerView().proposals.find((p) => p.id === 'api-2').decidedBy === 'expired' && h.stash.some((s) => s.cid === 'agent-1' && s.env.ref === 'api-2' && s.env.source === 'channel-receipt' && /EXPIRED/.test(s.env.text)) && h.todos.find((t) => t.action.id === 'api-2').status === 'done';
  h.refuse(false); h.add({ id: 'api-3', at: T0 + 24 * H }); h.add({ id: 'api-4', at: T0 + 24 * H, cred: 'lark-gone' }); await h.cards.sync();
  h.granted.delete('agent-1|lark-1'); await h.cards.sync();
  const v = h.api.ownerView().proposals;
  R.withdrawnTier = v.find((p) => p.id === 'api-3').decidedBy === 'withdrawn' && /withdrawn/.test(v.find((p) => p.id === 'api-3').reason) && h.delivered.some((d) => /api-3.*WITHDRAWN/s.test(d.text));
  R.withdrawnAccount = v.find((p) => p.id === 'api-4').reason === 'the account was removed';
  h.add({ id: 'api-5', at: T0, body: '{"receive_id":"oc_known","msg_type":"text"}' }); h.add({ id: 'api-6', at: T0, body: '{"receive_id":"oc_unknown","msg_type":"text"}' });
  const r5 = h.cards.records().find((r) => r.id === 'api-5'), r6 = h.cards.records().find((r) => r.id === 'api-6');
  R.objectNamed = !!r5 && r5.objectName === 'Product room' && !!r5.objectConv && r5.objectConv.adapterId === 'lark-1' && r5.objectConv.convId === 'oc_known' && !!r6 && !('objectName' in r6)
    && C.cardModel(r5).head.object.name === 'Product room' && C.cardModel(r6).head.object.short === 'oc_unkno…';
  // r3919 (the class): an API receipt TAKEN while the list of waiting messages is unread — its record carries «not on disk»; at the lift, the
  // list written holds it (by its ref): the mark leaves
  h.refuse(true); h.taken(true); h.add({ id: 'api-7', at: T0 + 24 * H }); await h.cards.sync(); h.api.ran('api-7'); await h.cards.sync(); h.taken(false); h.refuse(false);
  const r7 = () => (h.cards.records().find((r) => r.id === 'api-7') || {}).receipt || {};
  R.takenMarked = r7().how === 'stashed' && r7().notOnDisk === true;
  h.lift({ wrote: false });   // r3988 (A): the list reads, but its one write at the lift FAILS — the entry is in memory only
  R.markStaysOnFailedWrite = r7().notOnDisk === true;
  h.land();   // …the retry LANDS: the stash says the entry is in the file
  R.markLeavesAtLift = r7().how === 'stashed' && !r7().notOnDisk;
  // r11877 S4: a card whose run's line is not on disk yet when its receipt goes — the MESSAGE says the owed word; api-1's (landed) does not
  h.add({ id: 'api-8', at: T0 + 24 * H }); h.owe('api-8'); h.api.ran('api-8'); await h.cards.sync();   // decided before its first sync (this world's tier was withdrawn above: a pending card would end «withdrawn»)
  const d8 = h.delivered.find((d) => /api-8/.test(d.text)), d1b = h.delivered.find((d) => /api-1\b/.test(d.text));
  R.receiptOwed = !!d8 && /RAN — HTTP 200/.test(d8.text) && /Its line in the API log is not on disk yet/.test(d8.text) && !!d1b && !/not on disk yet/.test(d1b.text);
  R.persisted = (() => { const j = JSON.parse(fs.readFileSync(path.join(h.dir, 'channels/api-cards.json'), 'utf8')); return j.items['api-1'].todoId === 't-1' && j.items['api-1'].receipt.how === 'delivered'; })();
  return R;
}
const OWORDS = { receiptOwed: 'r11877 S4: the receipt MESSAGE (the road when the agent does not wait) says the owed word while the card\'s run line is not on disk — the orchestrator\'s lineOwedOf; a receipt whose line landed says nothing of it', markStaysOnFailedWrite: 'r3988 (A): a lift whose write FAILED clears nothing — the API receipt keeps «not on disk» (its entry in memory only)', takenMarked: 'r3919: an API receipt TAKEN while the list of waiting messages is unread carries «not on disk» on its record (how stashed)', markLeavesAtLift: 'r3919 / r3988 (A): when a write LANDS holding it (the stash\'s own word) — the mark leaves', objectNamed: 'a call\'s chat is NAMED from the channel store (+ the conversation it opens); an unknown one keeps its 8-char id chip', oneItem: 'a pending proposal files ONE For-you item (key/origin channels), never twice', record: 'the record carries the frozen headers, the body sha256, the tier, the shape', decisionResolves: 'a decision answers the For-you item WITH the outcome (one record, three surfaces)', receipt: 'the agent is told on its next turn — no wake, spendReason channel-receipt', receiptOnce: 'the receipt is handed once', expired: '24 h unanswered ⇒ expired: nothing ran, item answered, the receipt stashed when the ladder refuses', withdrawnTier: 'the tier withdrawn ⇒ withdrawn by name, the agent told', withdrawnAccount: 'the account removed ⇒ withdrawn "the account was removed"', persisted: 'the item / receipt bookkeeping survives a restart (api-cards.json)' };
console.log('② ORCH over fakes (src/server/channel-api-cards.js)');
const O = await orchRows(harness());
for (const k of Object.keys(OWORDS)) ok(verdictOf(O[k]), OWORDS[k], O);

// ── ④ lane inline-receipts-compose-api: the CLI that waits on a proposal reads its outcome INLINE ──
const MIN = 60 * 1000;
async function inlineRows(h) {
  const R = {};
  const mine = (id) => h.delivered.filter((d) => d.text.includes(id)).length + h.stash.filter((x) => x.env.ref === id).length;
  // A — `api … --wait`: the CLI waits from the moment the proposal is filed; the user decides; its next poll reads it
  h.add({ id: 'api-w1', at: T0 }); await h.cards.sync();
  const c0 = await h.cards.collect('api-w1');
  h.setClock(T0 + 5000); h.api.ran('api-w1'); await h.cards.sync();   // inside the window (the CLI polls every 2 s)
  R.held = c0.collecting === true && mine('api-w1') === 0;
  const c1 = await h.cards.collect('api-w1');
  R.readInline = c1.collected === true && c1.messaged === false && /the user approved it and it RAN — HTTP 200, 1\.2 KB\.$/.test(c1.receiptText || '');
  h.setClock(T0 + 30 * MIN); await h.cards.sync(); await h.cards.sync();
  R.neverFiled = mine('api-w1') === 0 && h.cards.records().find((r) => r.id === 'api-w1').receipt.how === 'inline';
  const it = h.todos.find((t) => t.action.id === 'api-w1');
  R.cardKept = !!it && it.status === 'done' && it.resolvedFact.apiOutcome.key === 'Ran · {status} · {size}';
  // B — the CLI stopped waiting (its --timeout) before the decision: the hold lapses ⇒ the receipt MESSAGES
  h.add({ id: 'api-w2', at: T0 + 30 * MIN }); await h.cards.sync(); await h.cards.collect('api-w2');
  h.setClock(T0 + 31 * MIN); h.api.ran('api-w2'); await h.cards.sync();
  R.lapsed = mine('api-w2') === 1 && h.delivered.some((d) => d.text.includes('api-w2') && d.opts.spendReason === 'channel-receipt' && d.opts.noWake === true);
  // C — decided while held, then the CLI died before reading: once the window ends the receipt MESSAGES (the fallback)
  h.add({ id: 'api-w3', at: T0 + 31 * MIN }); await h.cards.sync(); await h.cards.collect('api-w3');
  h.api.ran('api-w3'); await h.cards.sync();
  const heldC = mine('api-w3') === 0;
  h.setClock(T0 + 32 * MIN); await h.cards.sync();
  R.fallback = heldC && mine('api-w3') === 1;
  // D — no CLI waits (no --wait): the approval-gated proposal keeps its card AND its receipt message (the base road)
  h.add({ id: 'api-w4', at: T0 + 32 * MIN }); await h.cards.sync(); h.api.ran('api-w4'); await h.cards.sync();
  R.gatedMessages = mine('api-w4') === 1;
  // E — `api wait <id>` after the message went: it still reads the outcome, and says the message went
  const c4 = await h.cards.collect('api-w4');
  R.messagedAfter = c4.messaged === true && c4.collected === false && /RAN/.test(c4.receiptText || '') && mine('api-w4') === 1;
  return R;
}
const IWORDS = {
  held: 'a decision landing while its CLI waits (api … --wait) is HELD — no receipt message, no stash',
  readInline: 'the CLI\'s next poll reads it INLINE: the card\'s words (RAN — HTTP 200, 1.2 KB), with no pointer back to `api wait`',
  neverFiled: 'the receipt read inline is never filed as a message (the bookkeeping says inline)',
  cardKept: 'the card stays: its For-you item is answered with the outcome',
  lapsed: 'a CLI that stopped waiting before the decision leaves the receipt to the MESSAGE road (no wake, channel-receipt)',
  fallback: 'decided while held, then the CLI died: once the window ends the receipt MESSAGES (the fallback)',
  gatedMessages: 'an approval-gated proposal no CLI waits on keeps its receipt message',
  messagedAfter: '`api wait` after the message went still reads the outcome — and says it went (messaged)',
};
console.log('④ lane inline-receipts-compose-api: a proposal its CLI waits on is read inline — no second receipt message');
const IR = await inlineRows(harness());
for (const k of Object.keys(IWORDS)) ok(verdictOf(IR[k]), IWORDS[k], IR);
{
  // the fallback's own timer (a real clock, a 60 ms window): nobody syncs — the receipt still goes once the window ends
  const h = harness(undefined, { collectWindowMs: 60 });
  h.setClock(Date.now()); h.add({ id: 'api-t1', at: Date.now() }); await h.cards.sync(); await h.cards.collect('api-t1');
  h.api.ran('api-t1'); await h.cards.sync();
  const held = h.delivered.length === 0;
  h.setClock(Date.now() + 100); await waitUntil(() => h.delivered.length >= 1, 5000, 'the fallback timer\'s receipt');   // (B-1217 member 17, unit 2) the verdict waits for the receipt, never a 300 ms hope
  await new Promise((z) => setTimeout(z, 300));   // …then the old 300 ms as an ABSENCE window: a second receipt (nothing to wait for) would still be seen — nothing loosened
  ok(gateOfGuard(held) && h.delivered.length === 1 && verdictOf(/api-t1/.test(h.delivered[0].text)), 'the fallback is its OWN one-shot timer — a held receipt whose CLI never reads it goes as a message after the window, with no other sync', JSON.stringify(h.delivered.map((d) => d.text.slice(0, 40))));
  h.cards.stop();
}

// ── ②b row B-60d4: AN ITEM FILED BEFORE A CUT WAS SAID is drawn again at the next pass — over the REAL For-you store ──
async function redrawRows(cardsPath) {
  const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
  const cutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-apicards-whole-')), todos = new UserTodoManager({ dataDir: cutDir, expirySweepMs: 0 });
  try {
    const h = harness(undefined, { userTodos: todos }), line = `copy ./a VS:b/${'x'.repeat(3000)}`;
    h.add({ id: 'api-long', at: T0, method: 'RCLONE', host: 'mount:s1', path: line, query: [] }); h.add({ id: 'api-short', at: T0 + 1, conv: 'agent-2', principal: { kind: 'agent', id: 'agent-2', name: 'Other' }, method: 'RCLONE', host: 'mount:s1', path: 'copy ./a VS:b', query: [] });
    h.granted.add('agent-2|lark-1');
    await h.cards.sync();
    const itemOf = (id) => todos.openItems().find((i) => i.action && i.action.id === id), fresh = itemOf('api-long'), saves0 = todos._changes;
    await h.cards.sync();
    const still = todos._changes === saves0;   // an item this version filed is looked at no more
    // as the version before left them: a line that ends early with no word of it, and a link row that knows nothing of the look
    todos.setCard(fresh.id, { ...fresh.card, cut: undefined, tech: [`rclone ${line}`.slice(0, 2000)] });
    const file = path.join(h.dir, 'channels/api-cards.json'), j = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const st of Object.values(j.items)) delete st.whole;
    fs.writeFileSync(file, JSON.stringify(j));
    const again = require(cardsPath).create({ dataDir: h.dir, api: h.api, userTodos: todos, deliver: { deliverToConversation: async () => ({ ok: true }), stashFor: () => ({ stored: true }) }, now: () => T0, timer: false, log: { warn() {}, log() {} }, writer: landingWriter() });
    const before = itemOf('api-long'), n0 = todos.openItems().length;
    todos.isHeldUnread = () => true; await again.sync(); const held = !itemOf('api-long').card.cut; delete todos.isHeldUnread;
    await again.sync(); const after = itemOf('api-long'), c1 = todos._changes; await again.sync();
    return { fresh: !!fresh && fresh.card.cut.length === 1 && fresh.card.cut[0].n === line.length + 7 && !itemOf('api-short').card.cut, still, held, old: !before.card.cut, redrawn: !!after && after.id === before.id && JSON.stringify(after.card) === JSON.stringify(fresh.card), once: todos._changes === c1, noNew: todos.openItems().length === n0 };
  } finally { todos.stop(); fs.rmSync(cutDir, { recursive: true, force: true }); }
}
{
  const r = await redrawRows(path.join(ROOT, 'src/server/channel-api-cards.js'));
  ok(Object.values(r).every((x) => x === true), 'row B-60d4: an item of the version before, whose line ends early and says nothing of it, gets its card again at the next pass, once, the same item (none while For you cannot be read); one filed now is right from the start', r);
}

// ── ③ patched-copy controls ──
console.log('③ patched-copy controls (each rule taken out ⇒ its row red)');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-apicards-mut-'));
let mutN = 0;
function mutant(rel, from, to) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (!src.includes(from)) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`);
  const d = path.join(tmp, `m${++mutN}`, path.dirname(rel)); fs.mkdirSync(d, { recursive: true });
  // every relative require resolved to the REAL file beside the module (r5809: a copy that could not load ./groups-hold.js swept nothing)
  let s = src.replace(from, to).replace(/require\('(\.{1,2}\/[\w./-]+\.js)'\)/g, (m0, rq) => `require(${JSON.stringify(path.join(ROOT, path.dirname(rel), rq))})`)
    .replace(/require\('\.\.\/channel-policy\.js'\)/g, () => `require(${JSON.stringify(path.join(ROOT, 'src/channel-policy.js'))})`)
    .replace(/require\('\.{1,2}\/api-call-words\.js'\)/g, () => `require(${JSON.stringify(path.join(ROOT, 'src/api-call-words.js'))})`);
  const f = path.join(d, path.basename(rel)); fs.writeFileSync(f, s); return f;
}
const pm = (from, to, row) => { const f = mutant('src/channel-api-card.js', from, to); ok(!!f && pureRows(require(f))[row] === false, `CONTROL: ${row} red without its rule`); };
pm("now - (Number(p.at) || 0) >= TTL_MS", 'false', 'sweep');
pm('return text && owed ? `${text} ${RECEIPT_LOG_OWED}` : text;', 'return text;', 'owedWords');   // r11877 S4: the release's receipt (no owed word)
pm('p.offersAlways && !p.sensitive && p.shape', 'p.offersAlways && p.shape', 'sensitiveNoAlways');
pm('laidOut(s) || s, TEXT_MARKS', 's, TEXT_MARKS', 'body400');
pm('  const tk = s.match(', '  return JSON.stringify(JSON.parse(s), null, 2);   /* MUTANT: the parse and its print */\n  const tk = s.match(', 'bodyOwn');
pm(' || lines > BODY_LAID_LINES', '', 'bodyOwn');
pm('inQuery(v, /[%&#]/g)', 'v', 'queryOwn');
pm('return HC.revealHidden(laidOut(s) || s, TEXT_MARKS);', 'return laidOut(s) || s;', 'bodyOwn');
pm("shown: p.digest || null", 'shown: null', 'forYou');
const om = async (from, to, row) => { const f = mutant('src/server/channel-api-cards.js', from, to); ok(!!f && (await orchRows(harness(f)))[row] === false, `CONTROL: ${row} red without its rule`); };
await om("userTodos.resolveAnswered([st.todoId], 'channel-api', C.resolvedFactOf(p));", '', 'decisionResolves');
await om("if ((st.todoId && !st.moved) || !todos('add')) continue;", "if (!todos('add')) continue;", 'oneItem');
{
  // row B-46db: the For-you list cannot take the end just then (it is held unread): the item is not marked as ended, the next pass ends it
  const held = async (cardsPath) => {
    let unread = true; const ended = [], ut = { add: (key, it) => ({ id: 't-1', key, ...it }), resolveAnswered: (ids) => { if (unread) throw Object.assign(new Error('the list is held unread'), { code: 'store-blocked' }); ended.push(...ids); return ids; } };
    const h = harness(cardsPath, { userTodos: ut }); h.add({ id: 'api-1', at: T0 }); await h.cards.sync(); h.api.ran('api-1'); await h.cards.sync();
    const during = ended.length; unread = false; await h.cards.sync(); await h.cards.sync();
    return { during, ended: ended.join(), receipts: h.delivered.length };
  };
  const r = await held(), red = await held(mutant('src/server/channel-api-cards.js', 'catch (e) { log.warn(`[channel-api-cards] ${p.id}: its For-you item did not end', 'catch (e) { st.answered = true; log.warn(`[channel-api-cards] ${p.id}: its For-you item did not end'));
  ok(r.during === 0 && r.ended === 't-1' && r.receipts === 1, 'row B-46db: a decided call whose item cannot be ended just then (the For-you list is held unread): ended at the next pass, once, and its receipt goes once', r);
  ok(red.ended === '' && red.receipts === 1, 'CONTROL (marked as ended although it was not): the item keeps its Approve for good', red);
}
await om("{ await receiptFor(p, st); dirty = true; }", '{ dirty = true; }', 'receipt');
{ const r = await redrawRows(mutant('src/server/channel-api-cards.js', 'if (st.todoId && !st.moved && redrawCut(p, st)) dirty = true;', '')); ok(r.old && !r.redrawn && r.fresh, 'CONTROL (the pass that does not look): the item of the version before keeps its line, and nothing says that it ends early', r); }   // row B-60d4
await om('const text = C.receiptText(p, { owed });', 'const text = C.receiptText(p);', 'receiptOwed');   // r11877 S4: the release's receipt road (the word not asked)
await om("try { const st0 = deliver.stashFor(to,", 'try { const st0 = 0 && deliver.stashFor(to,', 'expired');
await om("fate: C.fateOf(p), ...(r && r.notOnDisk ? { notOnDisk: true } : {}) };", 'fate: C.fateOf(p) };', 'takenMarked');   // r3919: the record without its mark
await om("for (const [id, st] of marked) { const p = byId.get(id); if (p && p.conv && deliver.stashOnDisk(st.receipt.to || p.conv, id)) { delete st.receipt.notOnDisk; n++; } }", '', 'markLeavesAtLift');   // r3919: a clearer that never clears
await om("if (p && p.conv && deliver.stashOnDisk(st.receipt.to || p.conv, id)) { delete st.receipt.notOnDisk; n++; }", 'if (p && p.conv) { delete st.receipt.notOnDisk; n++; }', 'markStaysOnFailedWrite');   // r3988: a clearer that does not ask the stash's word
{
  // RED CONTROL (the base): without the hold a decision its CLI waits on is ALSO filed as a receipt message
  const f = mutant('src/server/channel-api-cards.js', ' && heldInline(p)) continue;', ' && false) continue;');
  const R0 = f ? await inlineRows(harness(f)) : null;
  ok(!!R0 && R0.held === false && R0.neverFiled === false, 'CONTROL (the base): without the hold, the outcome the CLI read inline ALSO arrives as a "[Channels · API]" receipt message — the ④ rows would be RED', R0);
}
await om("todoId: (state.items[p.id] || {}).todoId || null, receipt: (state.items[p.id] || {}).receipt || null, ...objectOf(p),", 'todoId: (state.items[p.id] || {}).todoId || null, receipt: (state.items[p.id] || {}).receipt || null,', 'objectNamed');

// ── r3059 (主开发, MG1): THE GRANTS UNREAD IS A WALL FOR EVERY REMOVER — a grants.json there and unread answers every reader «no one
// granted» (right for access: refused), and the removers judged by it removed: the channel stash gate (every agent's waiting channel
// message, «it no longer reaches the channel») and the api cards' sweep (every pending proposal, «API access … was withdrawn»). One
// read-only fact, the channels grants reader's `unread()`, asked by both: unknown removes and withdraws NOTHING. The store's read is
// a PLACED refusal (fs.readFileSync answers EIO for grants.json at its load — never a mount, never a mode change); each with its red.
{
  console.log('r3059 the grants unread: the removers remove nothing');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const MUTG = mutantCopies('apicards-grants-wall', ROOT);
  const GS = require(path.join(ROOT, 'src/server/grants-store.js'));
  const CGM = require(path.join(ROOT, 'src/server/channels-grants.js'));
  const unreadStore = () => {
    const d = fs.mkdtempSync(path.join(tmp, 'grants-')), f = path.join(d, 'grants.json');
    fs.writeFileSync(f, JSON.stringify({ v: 1, rows: [] }));
    const real = fs.readFileSync;
    fs.readFileSync = function (p0, ...a) { if (String(p0) === f) throw Object.assign(new Error(`EIO: a placed refusal of the read, '${p0}'`), { code: 'EIO' }); return real.call(this, p0, ...a); };
    try { return { d, s: GS.create({ dataDir: d, log: () => { } }) }; } finally { fs.readFileSync = real; }
  };
  const u = unreadStore(), CG = CGM.create({ grants: u.s });
  const readable = GS.create({ dataDir: fs.mkdtempSync(path.join(tmp, 'grants-ok-')), log: () => { } });
  ok(CG.unread() === true && CG.rowOf(CG.DOORS.reach, 'conversation:fake/c1').to.length === 0 && CGM.create({ grants: readable }).unread() === false,
    'r3059 the scene is real: the store\'s read refused (EIO) — the channels grants reader says unread, and every row reads «no one» (access refused); a readable store is not unread');
  // (1) THE CHANNEL STASH GATE (src/server/channels-outbound.js stashGate → conversation-deliver's ladder)
  const OUT_SRC = fs.readFileSync(path.join(ROOT, 'src/server/channels-outbound.js'), 'utf8');
  const WALL = "    if (CG && typeof CG.unread === 'function' && CG.unread()) return { keep: true };";
  const gateOf = (mod) => mod.create({ store: { wallHeld: () => false, outbox: { snapshot: () => ({ proposals: {} }) } }, liveSessions: () => [{ cid: 'agent-1', name: 'Builder', groups: [], inherited: [] }], adapterRecords: () => ({ adapters: [] }), registry: { get: () => ({}) }, stillSees: () => false, CG }).stashGate;
  const entry = { source: 'channel', text: 'a message for the agent', about: { keys: ['fake/c1'], groups: [], inherited: [] } };
  const g1 = gateOf(require(path.join(ROOT, 'src/server/channels-outbound.js')))('agent-1', entry);
  ok(!!(g1 && g1.keep === true && !g1.drop && !g1.text), 'r3059 (1) THE CHANNEL STASH GATE with the grants unread: the waiting message is KEPT — neither removed nor its words replaced', g1);
  const NoWallOut = MUTG.load('src/server/channels-outbound.js', anchored(OUT_SRC, WALL, '    // (r3059 red: no wall)', 'the stash gate without its grants wall'), 'outbound-no-wall');
  const g1r = gateOf(NoWallOut)('agent-1', entry);
  ok(!!(g1r && g1r.drop === true), 'r3059 (1) RED without the wall (today): the unread grants read «it no longer reaches the channel» — the message is REMOVED', g1r);
  // (2) THE API CARDS' SWEEP (src/server/channel-api-cards.js liveness)
  const CARDS_SRC = fs.readFileSync(path.join(ROOT, 'src/server/channel-api-cards.js'), 'utf8');
  const CWALL = '      { let gu = true; try { gu = grantsUnread() === true; } catch { gu = true; } if (gu) return null; }';
  const sweep = async (mod, wired) => {
    const ends = [], p = { id: 'api-bbbbbbbbbbbb', status: 'pending', cred: 'lark-1', at: Date.now(), conv: 'agent-1', principal: { kind: 'agent', id: 'agent-1', name: 'Builder' }, method: 'GET', host: 'open.feishu.cn', path: '/x' };
    const api = { ownerView: () => ({ proposals: ends.length ? [] : [p], creds: [{ id: 'lark-1', grants: [] }] }), creds: () => ({ ok: true, creds: [] }), reject: (id, o) => { ends.push({ id, ...o }); } };   // «no one granted»: what the unread store answers
    const cards = mod.create({ dataDir: fs.mkdtempSync(path.join(tmp, 'sweep-')), api: () => api, timer: false, log: { warn() { }, log() { }, error() { } }, ...(wired ? { grantsUnread: () => CG.unread() } : {}) });
    await cards.sync(); cards.stop();
    return ends;
  };
  const e2 = await sweep(require(path.join(ROOT, 'src/server/channel-api-cards.js')), true);
  ok(e2.length === 0, 'r3059 (2) THE API CARDS\' SWEEP with the grants unread: the pending proposal stays pending — nothing withdrawn', e2);
  const NoWallCards = MUTG.load('src/server/channel-api-cards.js', anchored(CARDS_SRC, CWALL, '      // (r3059 red: no wall)', 'the api cards\' sweep without its grants wall'), 'cards-no-wall');
  const e2r = await sweep(NoWallCards, true);
  ok(e2r.length === 1 && verdictOf(/withdrawn/.test(e2r[0].reason || '')), 'r3059 (2) RED without the wall (today): the unread grants read «API access … was withdrawn» — the proposal is ended', e2r);
  const WIRING = fs.readFileSync(path.join(ROOT, 'src/server/channels-wiring.js'), 'utf8'), ENG_SRC = fs.readFileSync(path.join(ROOT, 'src/server/channels-engine.js'), 'utf8');
  ok(gateOfGuard(WIRING.includes("grantsUnread: () => (typeof channels.grantsUnread === 'function' ? channels.grantsUnread() : false)")) && verdictOf(ENG_SRC.includes('    grantsUnread: () => CG.unread(),')),
    'r3059 PIN: the hub wires the sweep to the engine\'s grants reader (channels-wiring → channels.grantsUnread → CG.unread)');
}

// ── B-574d slice «channels-small-stores» (lane nl-journals, 主开发 r4939): THE CARDS' STATE THROUGH THE STORE WRITER — a sweep's save hands
// the file to the writer under its timed-sync row (the bytes made at the write: the newest state), and NOTHING is written on the hub's loop;
// a sweep that changed nothing hands nothing; a writer that refuses the hand-off throws nothing out of the sweep. RED: the release's save
console.log('⑥ B-574d the cards\' state through the store writer');
{
  const recWriter = ({ refuse = false } = {}) => { const calls = []; return { calls, dirty(file, o) { if (refuse) throw Object.assign(new Error('EIO: a placed refusal of the hand-off'), { code: 'EIO' }); calls.push({ file, name: o.name, makeDir: !!o.makeDir, bytes: o.produce ? o.produce() : null }); }, durable: () => Promise.resolve(true), pending: () => false, flushSync: () => ({ written: [], left: [] }), forget() { } }; };
  // a mutant copy sits in a temp folder: its OWN relative requires (the groups' hold the sweep reads, the store writer) are re-rooted at the
  // tree's files — else the sweep throws before any save (its catch says «sync failed») and a red is red for the wrong reason
  const mutant6 = (from, to) => { const f = mutant('src/server/channel-api-cards.js', from, to); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/require\('(\.{1,2}\/[^']+)'\)/g, (m0, p0) => `require(${JSON.stringify(path.join(ROOT, 'src/server', p0))})`)); return f; };
  const loopWrites = async (h, fn) => { const f = path.join(h.dir, 'channels', 'api-cards.json'), o = { writeFileSync: fs.writeFileSync, renameSync: fs.renameSync }, seen = [];
    fs.writeFileSync = function (p0, ...a) { if (String(p0).startsWith(f)) seen.push('write'); return o.writeFileSync.call(this, p0, ...a); };
    fs.renameSync = function (a0, ...a) { if (String(a0).startsWith(f)) seen.push('rename'); return o.renameSync.call(this, a0, ...a); };
    try { await fn(); } finally { Object.assign(fs, o); } return seen; };
  const cardsOf = async (cardsPath) => {
    const w = recWriter(), h = harness(cardsPath, { writer: w });
    const loop = await loopWrites(h, async () => { h.add({ id: 'api-w1', at: T0 }); await h.cards.sync(); });
    const handed = w.calls.length, last = w.calls[w.calls.length - 1] || {};
    await h.cards.sync();
    return { loop: loop.join(' '), handed, again: w.calls.length - handed, name: last.name, makeDir: last.makeDir, holds: !!last.bytes && JSON.parse(last.bytes).items['api-w1'] !== undefined, file: last.file === path.join(h.dir, 'channels', 'api-cards.json') };
  };
  const g = await cardsOf(undefined);
  ok(g.loop === '' && g.handed >= 1 && g.name === 'channel-api-cards.write' && gateOfGuard(g.makeDir) && gateOfGuard(g.holds) && verdictOf(g.file), '⑥ a sweep\'s save HANDS the cards\' file to the store writer under its row (channel-api-cards.write) — the bytes made at the write hold the new proposal\'s item; nothing is written on the hub\'s loop', g);
  ok(g.again === 0, '⑥ …a sweep that changed nothing hands nothing (no write when nothing changed)', g);
  let threw = null; const hr = harness(undefined, { writer: recWriter({ refuse: true }) });
  try { hr.add({ id: 'api-w2', at: T0 }); await hr.cards.sync(); } catch (e) { threw = e.message; }
  ok(threw === null && hr.todos.length === 1, '⑥ a writer that refuses the hand-off throws nothing out of the sweep — the For-you item is still filed', { threw, todos: hr.todos.length });
  const f = mutant6("  function save() { try { SW().dirty(stateFile, { name: 'channel-api-cards.write', makeDir: true, produce: () => JSON.stringify(state) }); } catch (e) { log.warn('[channel-api-cards] the state write was not handed to the store writer:', e && e.message); } }\n",
    "  function save() { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(stateFile + '.tmp', JSON.stringify(state)); fs.renameSync(stateFile + '.tmp', stateFile); } catch (e) { log.warn('[channel-api-cards] state write failed:', e && e.message); } }\n");   // stale-pins: kept (the release's save — this red control's own text)
  const r = await cardsOf(f);
  // r5729 (restated): the cards' frozen facts (the headers, the body's sha256) come from the ORCHESTRATOR's MEMORY — never a read of its
  // file (r4939 read the writer's owed bytes first, then the file: the newest state — the memory is the newest too, and no megabytes are
  // read and parsed at every sweep). RED: the release's reader (the proposals' file) in a copy: with no file on disk, no headers
  const memOf = async (cardsPath) => {
    const ho = harness(cardsPath, { writer: recWriter() });
    ho.add({ id: 'api-o1', at: T0 });
    const pf = path.join(ho.dir, 'channels', 'api-proposals.json');
    await ho.cards.sync();
    const rec = ho.cards.records().find((r) => r.id === 'api-o1');
    return { rec: !!rec, file: fs.existsSync(pf), headers: rec ? rec.headers : null, sha: rec ? rec.bodySha : null };
  };
  const ow = await memOf(undefined);
  ok(gateOfGuard(ow.rec) && ow.file === false && !!ow.headers && ow.headers['Content-Type'] === 'application/json' && verdictOf(/^[0-9a-f]{64}$/.test(ow.sha || '')), '⑥ the cards\' frozen facts come from the orchestrator\'s MEMORY: no proposals\' file on disk at all, the card shows its headers and its sha256', ow);
  const owr = await memOf(mutant6("      const f = fz(p.id);\n", "      const f0 = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'api-proposals.json'), 'utf8')).proposals || {}; } catch { return {}; } })()[p.id], f = f0 && f0.frozen ? { headers: f0.frozen.headers || {}, bodySha: null } : null;   /* MUTANT: the release's reader */\n"));
  ok(gateOfGuard(owr.rec) && (!owr.headers || owr.headers['Content-Type'] !== 'application/json'), 'RED ⑥ the release\'s reader (the proposals\' file) in a copy: the card is there, and with no file on disk it shows no headers', owr);
  ok(gateOfGuard(/write/.test(r.loop)) && gateOfGuard(/rename/.test(r.loop)) && r.handed === 0, 'RED ⑥ the release\'s save: the cards\' file written and renamed ON the hub\'s loop at every sweep that changed it, nothing handed to the writer', r);
}

// ── ⑦ r5729 (lane hub-loop-stalls — the owner's incident: a dozen pending upload cards, every Approve lagging, the hub stuttering; measured
//     by the coordinator on real data) ── A PROPOSAL's BODY IS NEVER DECODED, COPIED OR BELTED BEYOND WHAT A PERSON IS SHOWN, and a frozen
//     proposal's view is made ONCE. Over the REAL orchestrator (src/server/channel-api.js) and the REAL cards, a dozen proposals filed
//     through the agent's own call road with bodies of 1 MiB each (the fence's BODY_MAX; made-up bytes): the owner's list (GET
//     /api/channels/api's own work, its JSON included) and a card's draw (records) decode NOTHING once their views are made, and each holds
//     the loop under a 4th of the release's own code measured in the same run (the probe zz-probe-capi-hold, never lined: the release read
//     151–223 ms for the list and 104–122 ms for a draw, a dozen 1 MiB bodies in a 16.8 MB record, machine 2 at load 50); a body that is not text (an upload) is its KIND and SIZE, its
//     shown text never made; a text body shows the release's very text. RED (in a copy): the release's view and the cards' file reader
console.log('⑦ r5729 a dozen pending 1 MiB bodies: the list and a card\'s draw decode only what is shown, once — each under its bound');
// the reader round wdfd8f27c (test-ci-gate-scripts: no literal wall-clock bound under 1000 ms in a fast suite): each hold is judged against a
// CONTROL MEASURED IN THE SAME RUN — the release's own code in a copy, on the same bodies — the cure under a quarter of it (SLACK 4: the probe
// read the cure 25× under the release on the list); the work itself (base64 decoded, the record file read) is counted exactly
const SLACK = 4;
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored, scratchDir } = await import('./scratch.mjs');
  const MUT7 = mutantCopies('apicards-r5729', ROOT);
  const root7 = scratchDir('apicards-r5729'); let n7 = 0;   // ONE scratch root (removed at the exit), a subfolder a world
  // the views are judged — no file is written: a writer that takes the hand-off and writes nothing (a dozen filings each rewriting a
  // record of megabytes would be the release's own cost, and ⑧'s to judge)
  const nullW = () => ({ dirty() { }, flushSync: () => ({ written: [], left: [] }), durable: () => Promise.resolve(true), pending: () => false, forget() { }, whyNotDurable: () => null });
  // the reader round's MUST 1: the RED world's record LANDS (once, after the filings) — the cards' release reader has its bytes to parse
  const landOnce = () => { const owed = new Map(); return { ...nullW(), dirty(f, o) { owed.set(f, o); }, land(f) { const o = owed.get(f); if (!o) return; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, o.produce()); } }; };
  const ORCHP = path.join(ROOT, 'src/server/channel-api.js'), CARDSP = path.join(ROOT, 'src/server/channel-api-cards.js');
  const ORCH = require(ORCHP), CARDS7 = require(CARDSP), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js')), F = require(path.join(ROOT, 'src/channel-api.js'));
  const { toAgentText } = require(path.join(ROOT, 'src/peer-text.js'));
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const MB = 1024 * 1024;
  const bodyOf = (i, text = false, size = MB) => { if (text) return Buffer.from('{"title":"' + 'é'.repeat(3) + 'x'.repeat(size - 32) + '"}'); const b = Buffer.alloc(size); for (let j = 0; j < size; j++) b[j] = (j * 131 + i * 7) & 0xff; return b; };
  // the TIP's own world files its bodies as FILES (each written once, synced): its views come from the record's facts, whatever the
  // bodies' size — 64 KiB bodies there (a dozen synced 1 MiB files cost the fast tier seconds and judge nothing more); the dozen 1 MiB
  // bodies are the OLDER record's world (its views read the base64) and the release's
  const SMALL = 64 * 1024;
  const world7 = async (Orch = ORCH, Cards = CARDS7, { n = 12, lands = false, size = MB, quick = false } = {}) => {
    const W7 = lands ? landOnce() : nullW();
    const dataDir = path.join(root7, String(++n7)); fs.mkdirSync(dataDir, { recursive: true });
    const e = { rows: [] };
    e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
    e.apiGrants = () => e.rows;
    e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
    e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
    e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-7', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
    let cards = null;
    const api = Orch.create({ dataDir, engine: e, fetchFn: async () => new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }), broadcast: (m) => { if (cards) cards.onUpdate(m); }, writer: W7, log: quiet });
    const todos = []; cards = Cards.create({ dataDir, api, userTodos: { add: (k, it) => { const x = { id: 't' + todos.length, ...it }; todos.push(x); return x; }, resolveAnswered() {} }, deliver: null, writer: nullW(), timer: false, log: quiet });
    const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
    await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }, { principal: B, tier: 'write-ask' }], { by: 'user' });
    const ids = [], text = [];
    for (let i = 0; i < n; i++) {
      const isText = i === 0;   // ONE text body (a JSON of 1 MiB), the rest uploads (multipart)
      const r = await api.call(i % 2 ? B : A, { cred: 'lark-1', method: 'POST', path: isText ? '/open-apis/docx/v1/documents/dox7/blocks' : '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': isText ? 'application/json' : 'multipart/form-data; boundary=zz7' }, body: bodyOf(i, isText, size) });
      if (r.proposal) { ids.push(r.proposal.id); if (isText) text.push(r.proposal.id); }
    }
    if (lands) W7.land(path.join(dataDir, 'channels', 'api-proposals.json'));
    if (!quick) await cards.sync();   // (the release's world: its reader parses the whole record at every records() — read only where judged)
    return { dataDir, api, cards, ids, text };
  };
  // the base64 a view decodes, counted at Buffer.from (the only decoder of a frozen body)
  const counted = (fn) => { const BF = Buffer.from; let n = 0; Buffer.from = function (v, enc, ...r) { if (enc === 'base64' && typeof v === 'string') n += v.length; return BF.call(this, v, enc, ...r); }; try { const t = performance.now(); const out = fn(); return { out, ms: performance.now() - t, decoded: n }; } finally { Buffer.from = BF; } };
  const reads = (dataDir, fn) => { const o = fs.readFileSync, f = path.join(dataDir, 'channels', 'api-proposals.json'); let n = 0; fs.readFileSync = function (p0, ...a) { if (String(p0) === f) n++; return o.call(this, p0, ...a); }; try { return { out: fn(), n }; } finally { fs.readFileSync = o; } };
  const list = (W) => JSON.stringify({ ...W.api.ownerView(), cards: W.cards.records() });
  const judge = async (Orch, Cards, o = {}) => {
    const W = await world7(Orch, Cards, o), rounds = o.rounds || 3;
    if (!o.quick) counted(() => list(W));   // the first listing makes the views (once) — the release makes them at every listing
    const L = [], D = []; let decoded = 0, fileReads = 0;
    for (let k = 0; k < rounds; k++) { const a = counted(() => reads(W.dataDir, () => list(W))); L.push(a.ms); decoded += a.decoded; fileReads += a.out.n; const b = counted(() => W.cards.records()); D.push(b.ms); decoded += b.decoded; }
    const v = W.api.ownerView().proposals, up = v.find((p) => p.id === W.ids[1]), tx = v.find((p) => p.id === W.text[0]);
    const rec = W.cards.records().find((r) => r.id === W.ids[1]);
    return { W, n: W.ids.length, listMs: Math.max(...L), drawMs: Math.max(...D), decoded, fileReads, up: up && { body: up.body, kind: up.bodyKind, bytes: up.bodyBytes }, tx: tx && { shown: tx.body, kind: tx.bodyKind || null, bytes: tx.bodyBytes }, rec: rec && { sha: rec.bodySha, ct: rec.headers['content-type'] } };
  };
  const cur = await judge(ORCH, CARDS7, { size: SMALL });
  const relShownOf = (size) => toAgentText(bodyOf(0, true, size).toString('utf8').slice(0, F.SHOWN_BODY_MAX), { max: F.SHOWN_BODY_MAX });   // the release's own text: the whole body as a string, then cut
  const shaOf = (size) => require('crypto').createHash('sha256').update(bodyOf(1, false, size)).digest('hex');
  const relShown = relShownOf(MB), sha1 = shaOf(MB);
  ok(cur.n === 12 && gateOfGuard(cur.up) && cur.up.body === null && cur.up.kind === 'multipart/form-data' && cur.up.bytes === SMALL && gateOfGuard(cur.tx) && cur.tx.shown === relShownOf(SMALL) && cur.tx.kind === null && cur.tx.bytes === bodyOf(0, true, SMALL).length && gateOfGuard(cur.rec) && cur.rec.sha === shaOf(SMALL) && cur.rec.ct === 'multipart/form-data; boundary=zz7',
    '⑦ a body that is not text (an upload, multipart) is its KIND and SIZE — no shown text made; a text body shows the release\'s very text (a prefix decoded, cut to the same length); the card\'s sha256 and headers are the frozen request\'s', { up: cur.up, tx: cur.tx && { ...cur.tx, shown: String(cur.tx.shown).slice(0, 40) }, rec: cur.rec });
  ok(cur.decoded === 0 && cur.fileReads === 0, `⑦ once made, a dozen proposals' views decode NOTHING at the owner's list or a card's draw (decoded ${cur.decoded} base64 characters), and the cards read the proposals' file ${cur.fileReads} times — the frozen facts come from the orchestrator's memory`, { decoded: cur.decoded, fileReads: cur.fileReads });
  // RED: the release's view (the WHOLE body decoded and made a string before the cut, every view) and the cards' release reader (the
  // proposals' whole file read and parsed, every body hashed again, every records())
  const OSRC = fs.readFileSync(ORCHP, 'utf8'), CSRC = fs.readFileSync(CARDSP, 'utf8');
  // r5729 (the reader round's MUST 1): commit one's law is judged on an OLDER RECORD too — the record the tip must still read, its bodies
  // INSIDE it: the tip's code with the release's filing (the body inside the record, no body file written), in a copy
  const INLINE = anchored(anchored(OSRC, "    const frozen = bodyFile && req.body ? { ...fz, body: null, bodyFile, bodyFacts: rawFacts(req.headers, req.body) } : fz;   // r5729: the body is its own file\n",
    "    const frozen = fz;   /* the OLDER record's shape (the release's filing): the body inside it */\n", 'r5729 the older record'), "      if (req.body && req.body.length) {\n        filing.add(nid);", "      if (false) {   /* the release wrote no body file */\n        filing.add(nid);", 'r5729 no body file');
  const InlineOrch = MUT7.load('src/server/channel-api.js', INLINE, 'orch-older-record');
  const inl = await judge(InlineOrch, CARDS7);
  ok(inl.n === 12 && gateOfGuard(inl.up) && inl.up.body === null && inl.up.kind === 'multipart/form-data' && inl.up.bytes === MB && gateOfGuard(inl.tx) && inl.tx.shown === relShown && inl.tx.bytes === bodyOf(0, true).length && gateOfGuard(inl.rec) && inl.rec.sha === sha1
    && inl.decoded === 0 && inl.fileReads === 0,
    `⑦ an OLDER RECORD (its bodies inside it): the same facts from its base64 — the size by its length, the release's very text from a prefix, the sha256 once; then NOTHING decoded at a list or a draw, and the list holds ${inl.listMs.toFixed(1)} ms / a draw ${inl.drawMs.toFixed(1)} ms`, { up: inl.up, decoded: inl.decoded, listMs: inl.listMs, drawMs: inl.drawMs });
  const RelOrch = MUT7.load('src/server/channel-api.js', anchored(INLINE, "      body: bf ? bf.shown : null, bodyBytes: bf ? bf.bytes : 0, ...(bf && bf.kind ? { bodyKind: bf.kind } : {}),\n",
    "      body: f.body ? toAgentText(Buffer.from(f.body, 'base64').toString('utf8').slice(0, F.SHOWN_BODY_MAX), { max: F.SHOWN_BODY_MAX }) : null, bodyBytes: f.body ? Buffer.from(f.body, 'base64').length : 0,   /* MUTANT: the release's view */\n", 'r5729 the release\'s view'), 'orch-release-view');
  const RelCards = MUT7.load('src/server/channel-api-cards.js', anchored(CSRC, "      const f = fz(p.id);\n",
    "      const f0 = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'api-proposals.json'), 'utf8')).proposals || {}; } catch { return {}; } })()[p.id], ff = f0 && f0.frozen, f = ff ? { headers: ff.headers || {}, bodySha: ff.body ? require('crypto').createHash('sha256').update(Buffer.from(ff.body, 'base64')).digest('hex') : null } : null;   /* MUTANT: the release's reader */\n", 'r5729 the cards\' release reader'), 'cards-release-reader');
  const rel = await judge(RelOrch, RelCards, { lands: true, rounds: 1, quick: true });   // the older record, its file LANDED for the cards' release reader
  ok(rel.decoded > 12 * MB && rel.fileReads >= 1,
    `CONTROL ⑦ (the release's view and the cards' release reader, in a copy): every listing decodes the bodies again (${(rel.decoded / MB).toFixed(1)} MB of base64 in a listing and a draw), the cards read the proposals' file ${rel.fileReads} times, and the list holds ${rel.listMs.toFixed(1)} ms / a draw ${rel.drawMs.toFixed(1)} ms — red`, { listMs: rel.listMs, drawMs: rel.drawMs, decoded: rel.decoded, fileReads: rel.fileReads });
  const under = (x) => x.listMs * SLACK < rel.listMs && x.drawMs * SLACK < rel.drawMs;
  ok(gateOfGuard(under(cur)) && verdictOf(under(inl)), `⑦ a dozen bodies pending (the older record's 1 MiB each; the tip's own files 64 KiB — its views never read them): the owner's list holds the loop ${cur.listMs.toFixed(1)} ms (the older record ${inl.listMs.toFixed(1)}) and a card's draw ${cur.drawMs.toFixed(1)} ms (${inl.drawMs.toFixed(1)}) — each under a ${SLACK}th of the release's own code measured in this run (${rel.listMs.toFixed(1)} / ${rel.drawMs.toFixed(1)} ms; the probe read the release 151–223 / 104–122 ms on machine 2)`, { cur: [cur.listMs, cur.drawMs], inl: [inl.listMs, inl.drawMs], rel: [rel.listMs, rel.drawMs] });
  for (const x of [cur, inl, rel]) { try { x.W.api.close(); x.W.cards.stop(); } catch { } }
}

// ── ⑧ 主开发 r5809's should (lane bl-proposals): ONE pointer item a card of many — the waiting calls of one conversation and account
// that make a card of two or more are ONE For-you item (its door opens the account's API access, where the card waits; its one closer
// hides it); a card of one keeps the call's own item. Over the REAL For-you store (src/user-todos.js: the re-file by `itemKey` is its own)
console.log('⑧ r5809 ONE pointer item a card of many — a card of one keeps the call\'s own item; the item follows the card and ends with it');
const FA8 = require(path.join(ROOT, 'src/foryou-actions.js')), G8 = require(path.join(ROOT, 'src/channel-api-group.js'));
const { UserTodoManager: UTM8 } = require(path.join(ROOT, 'src/user-todos.js'));
async function cardItemRows(cardsPath) {
  const R = {};
  const tdir = path.join(tmp, `todos-${++mutN}`); fs.mkdirSync(tdir, { recursive: true });   // under ③'s scratch root (no root of its own)
  const ut = new UTM8({ dataDir: tdir, writer: landingWriter(), expirySweepMs: 0 });
  const h = harness(cardsPath, { userTodos: ut });
  const open = () => ut.snapshot().open.filter((i) => i.sessionKey === 'channels');
  const own = (id) => open().filter((i) => i.action && i.action.type === 'channel-api-proposal' && i.action.id === id);
  const card = () => open().filter((i) => i.action && i.action.type === 'channel-api-card');
  h.add({ id: 'api-1', at: T0 }); await h.cards.sync();
  const first = own('api-1')[0];
  R.alone = open().length === 1 && !!first && card().length === 0;
  h.add({ id: 'api-2', at: T0 + 1 }); await h.cards.sync(); await h.cards.sync();
  const c2 = card();
  R.oneCard = open().length === 1 && c2.length === 1 && c2[0].action.cred === 'lark-1' && c2[0].action.conv === 'agent-1' && c2[0].i18n.text.key === G8.WORDS.heading && c2[0].i18n.text.params.n === 2 && c2[0].i18n.text.params.account === 'Lark · ops';
  R.moved = !!first && ut.get(first.id).status === 'done' && ut.get(first.id).resolvedBy === 'channel-api' && ut.get(first.id).resolvedFact.apiOutcome.key === G8.WORDS.moved;
  R.door = c2.length === 1 && FA8.isPointer(c2[0]) && FA8.doorOf(c2[0]).opens === 'apiAccess' && FA8.doorOf(c2[0]).verb === 'Open the card';
  h.add({ id: 'api-3', at: T0 + 2 }); h.add({ id: 'api-9', at: T0 + 3, conv: 'agent-2' }); await h.cards.sync();
  const c3 = card();
  R.follows = c3.length === 1 && c2.length === 1 && c3[0].id === c2[0].id && c3[0].i18n.text.params.n === 3 && own('api-3').length === 0;
  R.otherPair = own('api-9').length === 1 && open().length === 2;   // another conversation's one call: its own item
  h.api.ran('api-2'); h.api.ran('api-3'); await h.cards.sync();
  R.shrinks = card().length === 0 && c2.length === 1 && ut.get(c2[0].id).status !== 'open';
  R.reopens = !!first && own('api-1').length === 1 && own('api-1')[0].id === first.id && ut.get(first.id).status === 'open';   // the card of one is the call's own item again
  h.api.ran('api-1'); await h.cards.sync();
  R.endsOwn = !!first && ut.get(first.id).status === 'done' && ut.get(first.id).resolvedFact.apiOutcome.key === 'Ran · {status} · {size}';
  // the list lost (a torn record set aside: the view names none of the card's calls): the person's item stays open, its link row goes
  const ut2 = new UTM8({ dataDir: path.join(tdir, 'lost'), writer: landingWriter(), expirySweepMs: 0 });
  const h2 = harness(cardsPath, { userTodos: ut2 });
  h2.add({ id: 'api-21', at: T0 }); h2.add({ id: 'api-22', at: T0 + 1 }); await h2.cards.sync();
  const lostItem = ut2.snapshot().open.find((i) => i.action && i.action.type === 'channel-api-card');
  h2.drop('api-21'); h2.drop('api-22'); await h2.cards.sync();
  R.lostList = !!lostItem && ut2.get(lostItem.id).status === 'open' && (() => { try { return Object.keys(JSON.parse(fs.readFileSync(path.join(h2.dir, 'channels/api-cards.json'), 'utf8')).cards || {}).length === 0; } catch { return false; } })();
  R.persisted = (() => { try { const j = JSON.parse(fs.readFileSync(path.join(h.dir, 'channels/api-cards.json'), 'utf8')); return !!j.cards && Object.keys(j.cards).length === 0 && !!j.items['api-1'] && !j.items['api-1'].moved; } catch { return false; } })();   // no file = nothing was written: false, never a crash
  return R;
}
const CWORDS = {
  alone: 'a card of ONE keeps the call\'s own item (its Approve / Reject, as before)',
  oneCard: 'ONE pointer item a card of many: two calls of one conversation and account ⇒ one open item, worded by its keys («{agent} is waiting on you: {n} calls through {account}»)',
  moved: 'the call\'s own item filed before its card grew is closed by THIS producer with that fact («Moved onto one card …»), never left open beside the card',
  door: 'the item is a POINTER (its one closer hides it) and its door opens the account\'s API access («Open the card»)',
  follows: 'a third call re-files THE SAME item (its itemKey): the count follows, no item for the new call',
  otherPair: 'another conversation\'s one call keeps its own item beside the card',
  shrinks: 'the card back to one call ⇒ its item ends',
  reopens: '…and the remaining call\'s own item is open again (the same item, reopened)',
  endsOwn: 'a decision then answers that item with its outcome, as before',
  persisted: 'the cards\' state is written with the items (an ended card leaves it; a call\'s «moved» mark goes when it is filed again)',
  lostList: 'a list that names none of the card\'s calls (a torn record set aside) drops the link row only: the person\'s item stays open, never closed on it',
};
const CI = await cardItemRows(path.join(ROOT, 'src/server/channel-api-cards.js'));
for (const k of Object.keys(CWORDS)) ok(verdictOf(CI[k]), CWORDS[k], CI);
const cm = async (from, to, row) => { const f = mutant('src/server/channel-api-cards.js', from, to); ok(!!f && (await cardItemRows(f))[row] === false, `CONTROL ⑧: ${row} red without its rule`); };
await cm('if (onCard.has(String(p.id))) {', 'if (false) {', 'oneCard');
await cm("      if (cards.has(k)) continue;\n", '      continue;\n', 'shrinks');
await cm("if ((st.todoId && !st.moved) || !todos('add')) continue;", "if (st.todoId || !todos('add')) continue;", 'reopens');
await cm('const known = Array.isArray(cs.ids) && cs.ids.some((id) => held.has(id));', 'const known = true;', 'lostList');

// ── ⑨ row B-46db: A CALL BEHIND SIXTY NEWER ONES IS TOLD HOW IT ENDED — the REAL orchestrator, the REAL cards module and the REAL For-you store.
// A call that waits is listed whatever its age; decided, it stays listed until its cards have told it, and a press whose landing is awaited
// reads as waiting however long that takes. RED: a list that keeps such a call only while it waits · an hour counted from the press and not from
// the landing · a record that drops an ended call by its rank alone (in a copy that keeps the newest twenty)
console.log('⑨ row B-46db: a call behind sixty newer ones: approved, rejected, ended by the clock — its item ends with the outcome, its agent gets one receipt');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored, scratchDir } = await import('./scratch.mjs');
  const M9 = mutantCopies('apicards-b46db', ROOT), root9 = scratchDir('apicards-b46db'), ORCHP = path.join(ROOT, 'src/server/channel-api.js'), SRC = fs.readFileSync(ORCHP, 'utf8'); let n9 = 0;
  const CARDS9 = require(path.join(ROOT, 'src/server/channel-api-cards.js')), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js')), quiet = { log() {}, info() {}, warn() {}, error() {} };
  const behind = async (Orch) => {
    const dataDir = path.join(root9, String(++n9)); fs.mkdirSync(dataDir, { recursive: true });
    let clock = T0, gate = null, cards = null;
    const now = () => clock, W0 = landingWriter(), delivered = [], who = (id) => ({ kind: 'agent', id, name: id, groups: [] });
    const writer = { ...W0, durable: (f, o) => (gate ? gate.then(() => W0.durable(f, o)) : W0.durable(f, o)) };   // `gate`: a storage that has not answered yet
    const e = { rows: [], apiAccounts: () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }], apiGrants: () => e.rows, apiTierFor: (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows),
      setApiGrants: async (cred, rows) => { e.rows = rows; return { ok: true, rows }; },
      apiCredential: (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-9', gate: () => null, charge: () => {}, rateLimited: () => {} } : null) };
    const api = Orch.create({ dataDir, engine: e, fetchFn: async () => new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }), broadcast: (m) => { if (cards) cards.onUpdate(m); }, writer, log: quiet, now });
    const ut = new UTM8({ dataDir, writer: landingWriter(), expirySweepMs: 0, now });
    cards = CARDS9.create({ dataDir, api, userTodos: ut, deliver: { deliverToConversation: async (cid, text) => { delivered.push({ cid, text }); return { ok: true }; } }, writer: landingWriter(), timer: false, log: quiet, now });
    const first = ['conv-run', 'conv-no', 'conv-late'].map(who), others = ['conv-x', 'conv-y', 'conv-z'].map(who);
    await api.setTiers('lark-1', [...first, ...others].map((principal) => ({ principal, tier: 'write-ask' })), { by: 'user' });
    const ask = async (a, i = 0) => (await api.call(a, { cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/messages', headers: { 'content-type': 'application/json' }, body: Buffer.from(`{"i":${i}}`) })).proposal;
    const mine = []; for (const a of first) mine.push(await ask(a));
    clock += H; let filed = 0;
    for (const a of others) for (let i = 0; i < 20; i++) if (await ask(a, i)) filed++;
    await cards.sync();
    const items = mine.map((p) => p && ut.snapshot().open.find((i) => i.action && i.action.id === p.id)), listed = (p) => (api.ownerView().proposals.find((x) => x.id === p.id) || {}).status || null;
    const told = (k) => { const it = items[k] && ut.get(items[k].id), got = delivered.filter((d) => d.text.includes(mine[k].id)); return { item: it && it.status, says: (it && it.resolvedFact && it.resolvedFact.apiOutcome && it.resolvedFact.apiOutcome.key) || null, receipts: got.length, to: got.map((d) => d.cid).join(), word: ((got[0] || {}).text || '').match(/RAN — HTTP 200|REJECTED|EXPIRED/)?.[0] || null }; };
    clock += H;
    const ran = await api.approve(mine[0].id, { by: 'user', digest: mine[0].digest }), more = await ask(others[0], 21), waits = api.proposalFor(first[0], mine[0].id);   // one more call comes before the agent asks for its outcome
    await cards.sync();
    let go = null; gate = new Promise((r) => { go = r; });
    const press = api.reject(mine[1].id, { by: 'user' }); clock += 2 * H; await cards.sync();
    const landing = { listed: listed(mine[1]), item: told(1).item, receipts: told(1).receipts };
    gate = null; go(); const no = await press; await cards.sync();
    clock = T0 + 24 * H; await cards.sync(); await cards.sync();
    const out = { filed, items: items.filter(Boolean).length, more: !!more, ran: ran.ok === true, no: no.ok === true, waits: (waits.proposal || {}).status || waits.code, landing, told: [told(0), told(1), told(2)], listed: mine.map(listed), n: api.ownerView().proposals.length };
    try { api.close(); cards.stop(); } catch { }
    return out;
  };
  const OPEN = JSON.stringify({ item: 'open', says: null, receipts: 0, to: '', word: null });
  const right = [{ item: 'done', says: 'Ran · {status} · {size}', receipts: 1, to: 'conv-run', word: 'RAN — HTTP 200' }, { item: 'done', says: 'Rejected by you', receipts: 1, to: 'conv-no', word: 'REJECTED' }, { item: 'done', says: 'Expired — unanswered for 24 h, nothing ran', receipts: 1, to: 'conv-late', word: 'EXPIRED' }].map((x) => JSON.stringify(x));
  const same = (r) => r.told.map((x, k) => JSON.stringify(x) === right[k]);
  const g = await behind(require(ORCHP));
  ok(g.filed === 60 && g.items === 3 && g.more && g.ran && g.no && g.waits === 'ran' && same(g).every((x) => x === true), 'three calls behind sixty newer ones, one approved, one rejected, one ended by the clock: each item is resolved with its outcome, and one receipt goes to its agent', g);
  ok(g.landing.listed === 'pending' && g.landing.item === 'open' && g.landing.receipts === 0, 'a press whose landing is awaited two hours: listed as waiting, its item open, nothing told — and told once it has landed (above)', g.landing);
  ok(g.listed[0] === null && g.listed[1] === null && g.listed[2] === 'rejected', 'once told they leave: the two decided the day before are listed no more, the one that ended now is', g.listed);
  const old = await behind(M9.load('src/server/channel-api.js', anchored(SRC, 'const ownerListed = () => F.ownerListed(Object.values(state.proposals), now(), (p) => shownOf(p).status);', "const ownerListed = () => Object.values(state.proposals).sort((a, b) => b.at - a.at).filter((p, i) => i < F.OWNER_LIST_MAX || p.status === 'pending' || p.status === 'running');   /* RED: listed only while it waits */", 'listed only while it waits'), 'orch-while-it-waits'));
  ok(old.filed === 60 && old.items === 3 && old.ran && old.no && old.told.every((x) => JSON.stringify(x) === OPEN) && old.landing.listed === null, 'RED (listed only while it waits): each decided call leaves the list in that moment, its item keeps its Approve for good, and its agent hears nothing', { told: old.told, landing: old.landing });
  const press = await behind(M9.load('src/server/channel-api.js', anchored(SRC, 'if (p && p.endedAt) p.endedAt = now(); } };', '} };   /* RED: the hour counted from the press */', 'the hour from the press'), 'orch-from-the-press'));
  ok(press.no && JSON.stringify(same(press)) === '[true,false,true]' && JSON.stringify(press.told[1]) === OPEN, 'RED (the hour counted from the press): a press that took two hours to land is never told', press.told);
  // the record's own bound, in copies that keep the newest twenty (two hundred calls would be filed for the same)
  const few = anchored(SRC, 'const PROPOSALS_KEEP = 200;', 'const PROPOSALS_KEEP = 20;', 'the newest twenty kept');
  const kept = await behind(M9.load('src/server/channel-api.js', few, 'orch-twenty')), lost = await behind(M9.load('src/server/channel-api.js', anchored(few, '!F.callStays(p, now(), shownOf(p).status)', "p.status !== 'pending' && p.status !== 'running'", 'dropped by rank'), 'orch-dropped-by-rank'));
  ok(kept.waits === 'ran' && same(kept).every((x) => x === true), 'past the record\'s own bound the same: a call that just ended stays in the record when the next one is filed, and its agent\'s wait reads the outcome', { waits: kept.waits, told: kept.told });
  ok(lost.ran && lost.waits === 'not-found', 'RED (a record that drops an ended call by its rank alone): the agent\'s wait finds no such proposal, a moment after it ran', lost.waits);
  // the rule itself, over a list whose newest sixty ended long ago
  const x = (o, shown) => ownerListed([{ id: 'x', at: 0, status: 'ran', ...o }, ...Array.from({ length: 60 }, (_, i) => ({ id: `n${i}`, at: i + 1, status: 'ran', endedAt: 1 }))], T0, shown).some((p) => p.id === 'x');
  const rule = [x({ status: 'pending' }), x({ status: 'running' }), x({ endedAt: T0 - 59 * MIN }), x({ decidedAt: T0 - 59 * MIN }), x({ decidedAt: T0 - 20 * H, endedAt: T0 - 59 * MIN }), x({ status: 'rejected', endedAt: T0 - 5 * H }, (p) => (p.id === 'x' ? 'pending' : p.status))], not = [x({ endedAt: T0 - 61 * MIN }), x({ decidedAt: T0 - 61 * MIN }), x({})];
  ok(rule.every((v) => v === true) && not.every((v) => v === false), 'the rule: a call that waits, that runs, that ended less than an hour ago (by its end, when it ran long after its press; by its decision where a version before kept no end), or whose press is still landing; any other past the newest fifty is not listed', { rule, not });
}

console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
