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
const waitUntil = async (pred, ms, what) => { for (let k = 0, n = Math.ceil(ms / 2); k <= n; k++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 2)); } console.log(`  … waited ${ms} ms of turns for ${what} — it never came`); return null; };   // B-1217 member 17: bounded by a COUNT of turns, says what never came
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 600)); } };
// r5729 (law 1 of the release laws): a control whose PLANT was not witnessed is a named, COUNTED skip — never a red, never a green
let skipped = 0;
const site8 = (witnessed, name, why, judge) => { if (witnessed) return judge(); skipped++; console.log(`  ⊘ SKIP ${name} — ${why}`); };
const H = 3600 * 1000, T0 = Date.UTC(2026, 9, 4, 12);
const base = (o = {}) => ({ id: 'api-aaaaaaaaaaaa', status: 'pending', cred: 'lark-1', credLabel: 'Lark · ops', at: T0, conv: 'agent-1', principal: { kind: 'agent', id: 'agent-1', name: 'Builder' }, method: 'POST', host: 'open.feishu.cn', path: '/open-apis/im/v1/messages', query: [['receive_id_type', 'chat_id']], digest: 'd'.repeat(64), sensitive: null, offersAlways: true, body: '{"x":1}', bodyBytes: 7, bodySha: 'e'.repeat(64), headers: { 'Content-Type': 'application/json' }, tier: 'write-ask', shape: 'POST open.feishu.cn/open-apis/im/v1/messages', ...o });

function pureRows(C, tag = '') {
  const R = {};
  const m = C.cardModel(base(), { now: T0 + H });
  R.pending = m.fate === 'pending' && m.actionable && m.outcome.key === 'Waiting for you · expires in {h} h' && m.outcome.params.h === 23;
  R.frozen = m.request.method === 'POST' && m.request.host === 'open.feishu.cn' && m.request.query === 'receive_id_type=chat_id' && m.headers[0] === 'Content-Type: application/json' && m.bodySha === 'e'.repeat(64) && m.bodyBytes === 7 && m.tier === 'write-ask';
  R.body400 = C.cardModel(base({ body: 'y'.repeat(5000), bodyBytes: 5000 })).body.length === 2048 && C.cardModel(base({ body: '{"a":1}' })).body === '{\n  "a": 1\n}' && C.cardModel(base({ body: 'y'.repeat(5000) })).bodyMore === true;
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
  R.sameWords = (() => { const p = base({ status: 'ran', result: { status: 200, bytes: 1229 } }); const f = C.resolvedFactOf(p).apiOutcome, o = C.cardModel(p).outcome; return f.key === o.key && JSON.stringify(f.params) === JSON.stringify(o.params); })();
  return R;
}
const WORDS = { pending: 'a pending card: Approve-able, says when it expires', frozen: 'the card shows the FROZEN request (method, host, path, query, headers, body size + sha256, tier)', body400: 'the 技术细节 fold shows the body pretty-printed up to 2 KB and says there is more', alwaysNames: '"always allow" names the shape it will allow (D2)', sensitiveNoAlways: 'a sensitive card has NO always-allow button, says why', ran: 'Ran · 200 · 1.2 KB', rejected: 'Rejected by you', expiredFate: 'the sweep\'s fates are named (expired / withdrawn)', decidedNotActionable: 'a decided card answers nothing', sig: 'the keyed sig changes iff a drawn word changes', sweep: 'sweep: 24 h unanswered ⇒ expired; account gone ⇒ withdrawn by name; decided untouched', forYou: 'ONE For-you item (origin channels): Approve names the proposal + its digest', receipts: 'the next-turn receipt says ran / rejected (by whom) / expired / withdrawn', sameWords: 'the resolved For-you row and the card say the SAME outcome' };

console.log('① PURE card model (src/channel-api-card.js)');
const C = require(path.join(ROOT, 'src/channel-api-card.js'));
const R = pureRows(C);
for (const k of Object.keys(WORDS)) ok(R[k], WORDS[k]);

// ── ORCH over fakes ──
function harness(cardsPath = path.join(ROOT, 'src/server/channel-api-cards.js'), opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-apicards-'));
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  let clock = T0;
  const props = {}, creds = [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops', grants: [{ principal: { kind: 'agent', id: 'agent-1' }, tier: 'write-ask' }] }];
  const granted = new Set(['agent-1|lark-1']);
  // r5729 (law 9: a fixture plants a state only through a road the product has): the cards take a proposal's frozen facts from the
  // orchestrator's MEMORY (frozenFactsOf) — the release's harness wrote the proposals' file for the cards to read
  const SHA_X1 = require('crypto').createHash('sha256').update('{"x":1}').digest('hex');
  const api = {
    frozenFactsOf: (id) => (props[id] ? { headers: { 'Content-Type': 'application/json' }, bodySha: SHA_X1, bodyBytes: 7, bodyKind: null } : null),
    ownerView: () => ({ ok: true, creds: creds.slice(), proposals: Object.values(props).sort((a, b) => b.at - a.at).map((p) => ({ ...p })) }),
    creds: (ctx) => ({ ok: true, creds: creds.filter((c) => granted.has(`${ctx.id}|${c.id}`)) }),
    reject: (id, { by = 'user', reason = null } = {}) => { const p = props[id]; if (!p || p.status !== 'pending') return { ok: false }; p.status = 'rejected'; p.decidedBy = by; p.reason = reason; p.decidedAt = clock; return { ok: true }; },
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
  const cards = create({ dataDir: dir, api, userTodos, deliver, names, now: () => clock, timer: false, log: { warn() {}, log() {} }, writer: opts.writer || landingWriter(), ...(opts.collectWindowMs ? { collectWindowMs: opts.collectWindowMs } : {}) });
  const add = (o) => { const p = base({ bodySha: undefined, headers: undefined, tier: undefined, shape: undefined, ...o }); props[p.id] = p; return p; };
  return { dir, api, cards, add, todos, answered, delivered, stash, creds, granted, setClock: (t) => { clock = t; }, refuse: (v) => { refuse = v; }, taken: (v) => { taken = v; }, lift: ({ wrote = true } = {}) => { landed = wrote; for (const fn of lifts) fn(); }, land: () => { landed = true; for (const fn of lands) fn(); } };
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
  R.persisted = (() => { const j = JSON.parse(fs.readFileSync(path.join(h.dir, 'channels/api-cards.json'), 'utf8')); return j.items['api-1'].todoId === 't-1' && j.items['api-1'].receipt.how === 'delivered'; })();
  return R;
}
const OWORDS = { markStaysOnFailedWrite: 'r3988 (A): a lift whose write FAILED clears nothing — the API receipt keeps «not on disk» (its entry in memory only)', takenMarked: 'r3919: an API receipt TAKEN while the list of waiting messages is unread carries «not on disk» on its record (how stashed)', markLeavesAtLift: 'r3919 / r3988 (A): when a write LANDS holding it (the stash\'s own word) — the mark leaves', objectNamed: 'a call\'s chat is NAMED from the channel store (+ the conversation it opens); an unknown one keeps its 8-char id chip', oneItem: 'a pending proposal files ONE For-you item (key/origin channels), never twice', record: 'the record carries the frozen headers, the body sha256, the tier, the shape', decisionResolves: 'a decision answers the For-you item WITH the outcome (one record, three surfaces)', receipt: 'the agent is told on its next turn — no wake, spendReason channel-receipt', receiptOnce: 'the receipt is handed once', expired: '24 h unanswered ⇒ expired: nothing ran, item answered, the receipt stashed when the ladder refuses', withdrawnTier: 'the tier withdrawn ⇒ withdrawn by name, the agent told', withdrawnAccount: 'the account removed ⇒ withdrawn "the account was removed"', persisted: 'the item / receipt bookkeeping survives a restart (api-cards.json)' };
console.log('② ORCH over fakes (src/server/channel-api-cards.js)');
const O = await orchRows(harness());
for (const k of Object.keys(OWORDS)) ok(O[k], OWORDS[k], O);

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
for (const k of Object.keys(IWORDS)) ok(IR[k], IWORDS[k], IR);
{
  // the fallback's own timer (a real clock, a 60 ms window): nobody syncs — the receipt still goes once the window ends
  const h = harness(undefined, { collectWindowMs: 60 });
  h.setClock(Date.now()); h.add({ id: 'api-t1', at: Date.now() }); await h.cards.sync(); await h.cards.collect('api-t1');
  h.api.ran('api-t1'); await h.cards.sync();
  const held = h.delivered.length === 0;
  h.setClock(Date.now() + 100); await waitUntil(() => h.delivered.length >= 1, 5000, 'the fallback timer\'s receipt');   // (B-1217 member 17, unit 2) the verdict waits for the receipt, never a 300 ms hope
  await new Promise((z) => setTimeout(z, 300));   // …then the old 300 ms as an ABSENCE window: a second receipt (nothing to wait for) would still be seen — nothing loosened
  ok(held && h.delivered.length === 1 && /api-t1/.test(h.delivered[0].text), 'the fallback is its OWN one-shot timer — a held receipt whose CLI never reads it goes as a message after the window, with no other sync', JSON.stringify(h.delivered.map((d) => d.text.slice(0, 40))));
  h.cards.stop();
}

// ── ③ patched-copy controls ──
console.log('③ patched-copy controls (each rule taken out ⇒ its row red)');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-apicards-mut-'));
let mutN = 0;
function mutant(rel, from, to) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (!src.includes(from)) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`);
  const d = path.join(tmp, `m${++mutN}`, path.dirname(rel)); fs.mkdirSync(d, { recursive: true });
  let s = src.replace(from, to).replace(/require\('\.\.\/channel-api(-card)?\.js'\)/g, (m0, g) => `require(${JSON.stringify(path.join(ROOT, `src/channel-api${g || ''}.js`))})`)
    .replace(/require\('\.\.\/channel-policy\.js'\)/g, () => `require(${JSON.stringify(path.join(ROOT, 'src/channel-policy.js'))})`)
    .replace(/require\('\.{1,2}\/api-call-words\.js'\)/g, () => `require(${JSON.stringify(path.join(ROOT, 'src/api-call-words.js'))})`);
  const f = path.join(d, path.basename(rel)); fs.writeFileSync(f, s); return f;
}
const pm = (from, to, row) => { const f = mutant('src/channel-api-card.js', from, to); ok(!!f && pureRows(require(f))[row] === false, `CONTROL: ${row} red without its rule`); };
pm("now - (Number(p.at) || 0) >= TTL_MS", 'false', 'sweep');
pm('p.offersAlways && !p.sensitive && p.shape', 'p.offersAlways && p.shape', 'sensitiveNoAlways');
pm("String(prettyBody(p.body)).slice(0, BODY_SHOWN)", 'String(prettyBody(p.body))', 'body400');
pm("shown: p.digest || null", 'shown: null', 'forYou');
const om = async (from, to, row) => { const f = mutant('src/server/channel-api-cards.js', from, to); ok(!!f && (await orchRows(harness(f)))[row] === false, `CONTROL: ${row} red without its rule`); };
await om("userTodos.resolveAnswered([st.todoId], 'channel-api', C.resolvedFactOf(p));", '', 'decisionResolves');
await om("if (st.todoId || !userTodos", 'if (!userTodos', 'oneItem');
await om("{ await receiptFor(p, st); dirty = true; }", '{ dirty = true; }', 'receipt');
await om("try { const st0 = deliver.stashFor(p.conv,", 'try { const st0 = 0 && deliver.stashFor(p.conv,', 'expired');
await om("fate: C.fateOf(p), ...(r && r.notOnDisk ? { notOnDisk: true } : {}) };", 'fate: C.fateOf(p) };', 'takenMarked');   // r3919: the record without its mark
await om("for (const [id, st] of marked) { const p = byId.get(id); if (p && p.conv && deliver.stashOnDisk(p.conv, id)) { delete st.receipt.notOnDisk; n++; } }", '', 'markLeavesAtLift');   // r3919: a clearer that never clears
await om("if (p && p.conv && deliver.stashOnDisk(p.conv, id)) { delete st.receipt.notOnDisk; n++; }", 'if (p && p.conv) { delete st.receipt.notOnDisk; n++; }', 'markStaysOnFailedWrite');   // r3988: a clearer that does not ask the stash's word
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
  ok(e2r.length === 1 && /withdrawn/.test(e2r[0].reason || ''), 'r3059 (2) RED without the wall (today): the unread grants read «API access … was withdrawn» — the proposal is ended', e2r);
  const WIRING = fs.readFileSync(path.join(ROOT, 'src/server/channels-wiring.js'), 'utf8'), ENG_SRC = fs.readFileSync(path.join(ROOT, 'src/server/channels-engine.js'), 'utf8');
  ok(WIRING.includes("grantsUnread: () => (typeof channels.grantsUnread === 'function' ? channels.grantsUnread() : false)") && ENG_SRC.includes('    grantsUnread: () => CG.unread(),'),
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
  ok(g.loop === '' && g.handed >= 1 && g.name === 'channel-api-cards.write' && g.makeDir && g.holds && g.file, '⑥ a sweep\'s save HANDS the cards\' file to the store writer under its row (channel-api-cards.write) — the bytes made at the write hold the new proposal\'s item; nothing is written on the hub\'s loop', g);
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
  ok(ow.rec && ow.file === false && !!ow.headers && ow.headers['Content-Type'] === 'application/json' && /^[0-9a-f]{64}$/.test(ow.sha || ''), '⑥ the cards\' frozen facts come from the orchestrator\'s MEMORY: no proposals\' file on disk at all, the card shows its headers and its sha256', ow);
  const owr = await memOf(mutant6("      const f = fz(p.id);\n", "      const f0 = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'api-proposals.json'), 'utf8')).proposals || {}; } catch { return {}; } })()[p.id], f = f0 && f0.frozen ? { headers: f0.frozen.headers || {}, bodySha: null } : null;   /* MUTANT: the release's reader */\n"));
  ok(owr.rec && (!owr.headers || owr.headers['Content-Type'] !== 'application/json'), 'RED ⑥ the release\'s reader (the proposals\' file) in a copy: the card is there, and with no file on disk it shows no headers', owr);
  ok(/write/.test(r.loop) && /rename/.test(r.loop) && r.handed === 0, 'RED ⑥ the release\'s save: the cards\' file written and renamed ON the hub\'s loop at every sweep that changed it, nothing handed to the writer', r);
}

// ── ⑦ r5729 (lane hub-loop-stalls — the owner's incident: a dozen pending upload cards, every Approve lagging, the hub stuttering; measured
//     by the coordinator on real data) ── A PROPOSAL's BODY IS NEVER DECODED, COPIED OR BELTED BEYOND WHAT A PERSON IS SHOWN, and a frozen
//     proposal's view is made ONCE. Over the REAL orchestrator (src/server/channel-api.js) and the REAL cards, a dozen proposals filed
//     through the agent's own call road with bodies of 1 MiB each (the fence's BODY_MAX; made-up bytes): the owner's list (GET
//     /api/channels/api's own work, its JSON included) and a card's draw (records) decode NOTHING once their views are made, and each holds
//     the loop under its bound — the bounds MEASURED at the release first (the probe zz-probe-capi-hold, never lined: the release read
//     151–223 ms for the list and 104–122 ms for a draw, a dozen 1 MiB bodies in a 16.8 MB record, machine 2 at load 50); a body that is not text (an upload) is its KIND and SIZE, its
//     shown text never made; a text body shows the release's very text. RED (in a copy): the release's view and the cards' file reader
console.log('⑦ r5729 a dozen pending 1 MiB bodies: the list and a card\'s draw decode only what is shown, once — each under its bound');
const LIST_MS = 40, DRAW_MS = 30;
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored, scratchDir } = await import('./scratch.mjs');
  const MUT7 = mutantCopies('apicards-r5729', ROOT);
  const root7 = scratchDir('apicards-r5729'); let n7 = 0;   // ONE scratch root (removed at the exit), a subfolder a world
  // the views are judged — no file is written: a writer that takes the hand-off and writes nothing (a dozen filings each rewriting a
  // record of megabytes would be the release's own cost, and ⑧'s to judge)
  const nullW = () => ({ dirty() { }, flushSync: () => ({ written: [], left: [] }), durable: () => Promise.resolve(true), pending: () => false, forget() { }, whyNotDurable: () => null });
  const ORCHP = path.join(ROOT, 'src/server/channel-api.js'), CARDSP = path.join(ROOT, 'src/server/channel-api-cards.js');
  const ORCH = require(ORCHP), CARDS7 = require(CARDSP), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js')), F = require(path.join(ROOT, 'src/channel-api.js'));
  const { toAgentText } = require(path.join(ROOT, 'src/peer-text.js'));
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const MB = 1024 * 1024;
  const bodyOf = (i, text = false) => { if (text) return Buffer.from('{"title":"' + 'é'.repeat(3) + 'x'.repeat(MB - 32) + '"}'); const b = Buffer.alloc(MB); for (let j = 0; j < MB; j++) b[j] = (j * 131 + i * 7) & 0xff; return b; };
  const world7 = async (Orch = ORCH, Cards = CARDS7, { n = 12 } = {}) => {
    const dataDir = path.join(root7, String(++n7)); fs.mkdirSync(dataDir, { recursive: true });
    const e = { rows: [] };
    e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
    e.apiGrants = () => e.rows;
    e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
    e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
    e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-7', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
    let cards = null;
    const api = Orch.create({ dataDir, engine: e, fetchFn: async () => new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }), broadcast: (m) => { if (cards) cards.onUpdate(m); }, writer: nullW(), log: quiet });
    const todos = []; cards = Cards.create({ dataDir, api, userTodos: { add: (k, it) => { const x = { id: 't' + todos.length, ...it }; todos.push(x); return x; }, resolveAnswered() {} }, deliver: null, writer: nullW(), timer: false, log: quiet });
    const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
    await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }, { principal: B, tier: 'write-ask' }], { by: 'user' });
    const ids = [], text = [];
    for (let i = 0; i < n; i++) {
      const isText = i === 0;   // ONE text body (a JSON of 1 MiB), the rest uploads (multipart)
      const r = await api.call(i % 2 ? B : A, { cred: 'lark-1', method: 'POST', path: isText ? '/open-apis/docx/v1/documents/dox7/blocks' : '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': isText ? 'application/json' : 'multipart/form-data; boundary=zz7' }, body: bodyOf(i, isText) });
      if (r.proposal) { ids.push(r.proposal.id); if (isText) text.push(r.proposal.id); }
    }
    await cards.sync();
    return { dataDir, api, cards, ids, text };
  };
  // the base64 a view decodes, counted at Buffer.from (the only decoder of a frozen body)
  const counted = (fn) => { const BF = Buffer.from; let n = 0; Buffer.from = function (v, enc, ...r) { if (enc === 'base64' && typeof v === 'string') n += v.length; return BF.call(this, v, enc, ...r); }; try { const t = performance.now(); const out = fn(); return { out, ms: performance.now() - t, decoded: n }; } finally { Buffer.from = BF; } };
  const reads = (dataDir, fn) => { const o = fs.readFileSync, f = path.join(dataDir, 'channels', 'api-proposals.json'); let n = 0; fs.readFileSync = function (p0, ...a) { if (String(p0) === f) n++; return o.call(this, p0, ...a); }; try { return { out: fn(), n }; } finally { fs.readFileSync = o; } };
  const list = (W) => JSON.stringify({ ...W.api.ownerView(), cards: W.cards.records() });
  const judge = async (Orch, Cards) => {
    const W = await world7(Orch, Cards);
    counted(() => list(W));   // the first listing makes the views (once)
    const L = [], D = []; let decoded = 0, fileReads = 0;
    for (let k = 0; k < 3; k++) { const a = counted(() => reads(W.dataDir, () => list(W))); L.push(a.ms); decoded += a.decoded; fileReads += a.out.n; const b = counted(() => W.cards.records()); D.push(b.ms); decoded += b.decoded; }
    const v = W.api.ownerView().proposals, up = v.find((p) => p.id === W.ids[1]), tx = v.find((p) => p.id === W.text[0]);
    const rec = W.cards.records().find((r) => r.id === W.ids[1]);
    return { W, n: W.ids.length, listMs: Math.max(...L), drawMs: Math.max(...D), decoded, fileReads, up: up && { body: up.body, kind: up.bodyKind, bytes: up.bodyBytes }, tx: tx && { shown: tx.body, kind: tx.bodyKind || null, bytes: tx.bodyBytes }, rec: rec && { sha: rec.bodySha, ct: rec.headers['content-type'] } };
  };
  const cur = await judge(ORCH, CARDS7);
  const relShown = toAgentText(bodyOf(0, true).toString('utf8').slice(0, F.SHOWN_BODY_MAX), { max: F.SHOWN_BODY_MAX });   // the release's own text: the whole body as a string, then cut
  const sha1 = require('crypto').createHash('sha256').update(bodyOf(1)).digest('hex');
  ok(cur.n === 12 && cur.up && cur.up.body === null && cur.up.kind === 'multipart/form-data' && cur.up.bytes === MB && cur.tx && cur.tx.shown === relShown && cur.tx.kind === null && cur.tx.bytes === bodyOf(0, true).length && cur.rec && cur.rec.sha === sha1 && cur.rec.ct === 'multipart/form-data; boundary=zz7',
    '⑦ a body that is not text (an upload, multipart) is its KIND and SIZE — no shown text made; a text body shows the release\'s very text (a prefix decoded, cut to the same length); the card\'s sha256 and headers are the frozen request\'s', { up: cur.up, tx: cur.tx && { ...cur.tx, shown: String(cur.tx.shown).slice(0, 40) }, rec: cur.rec });
  ok(cur.decoded === 0 && cur.fileReads === 0, `⑦ once made, a dozen proposals' views decode NOTHING at the owner's list or a card's draw (decoded ${cur.decoded} base64 characters), and the cards read the proposals' file ${cur.fileReads} times — the frozen facts come from the orchestrator's memory`, { decoded: cur.decoded, fileReads: cur.fileReads });
  ok(cur.listMs < LIST_MS && cur.drawMs < DRAW_MS, `⑦ the owner's list holds the loop ${cur.listMs.toFixed(1)} ms (bound ${LIST_MS} ms) and a card's draw ${cur.drawMs.toFixed(1)} ms (bound ${DRAW_MS} ms), a dozen 1 MiB bodies pending`, { listMs: cur.listMs, drawMs: cur.drawMs });
  // RED: the release's view (the WHOLE body decoded and made a string before the cut, every view) and the cards' release reader (the
  // proposals' whole file read and parsed, every body hashed again, every records())
  const OSRC = fs.readFileSync(ORCHP, 'utf8'), CSRC = fs.readFileSync(CARDSP, 'utf8');
  const RelOrch = MUT7.load('src/server/channel-api.js', anchored(OSRC, "      body: bf ? bf.shown : null, bodyBytes: bf ? bf.bytes : 0, ...(bf && bf.kind ? { bodyKind: bf.kind } : {}),\n",
    "      body: f.body ? toAgentText(Buffer.from(f.body, 'base64').toString('utf8').slice(0, F.SHOWN_BODY_MAX), { max: F.SHOWN_BODY_MAX }) : null, bodyBytes: f.body ? Buffer.from(f.body, 'base64').length : 0,   /* MUTANT: the release's view */\n", 'r5729 the release\'s view'), 'orch-release-view');
  const RelCards = MUT7.load('src/server/channel-api-cards.js', anchored(CSRC, "      const f = fz(p.id);\n",
    "      const f0 = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'api-proposals.json'), 'utf8')).proposals || {}; } catch { return {}; } })()[p.id], ff = f0 && f0.frozen, f = ff ? { headers: ff.headers || {}, bodySha: ff.body ? require('crypto').createHash('sha256').update(Buffer.from(ff.body, 'base64')).digest('hex') : null } : null;   /* MUTANT: the release's reader */\n", 'r5729 the cards\' release reader'), 'cards-release-reader');
  const rel = await judge(RelOrch, RelCards);
  ok(rel.decoded > 12 * MB && rel.fileReads >= 3 && (rel.listMs >= LIST_MS || rel.drawMs >= DRAW_MS),
    `CONTROL ⑦ (the release's view and the cards' release reader, in a copy): every listing decodes the bodies again (${(rel.decoded / MB).toFixed(1)} MB of base64 in 3 listings and 3 draws), the cards read the proposals' file ${rel.fileReads} times, and the list holds ${rel.listMs.toFixed(1)} ms / a draw ${rel.drawMs.toFixed(1)} ms — over a bound — red`, { listMs: rel.listMs, drawMs: rel.drawMs, decoded: rel.decoded, fileReads: rel.fileReads });
  for (const x of [cur, rel]) { try { x.W.api.close(); x.W.cards.stop(); } catch { } }
}

// ── ⑧ r5729 (2 of 2) ── A PERSON's PRESS WRITES A RECORD WHOSE SIZE DOES NOT GROW WITH THE BODIES WAITING: a body is its proposal's OWN
//     FILE (channels/api-bodies/<id>.body, mode 0600) — written once, off the loop, before the record names it; re-read at the send and
//     checked against the approved digest byte for byte; removed with its proposal; an older record with a body inside still reads, and its
//     body moves to its file once (the digest unchanged). The storage is placed SLOW by the stand-in writer's own thread (its `rate`: 40 ms
//     per MiB written — the release's 16.8 MB record took 640 ms a write there), never load: a press (the route's look-up, Approve, the
//     sync its broadcast runs) holds the loop under its bound — the release read 1946–2018 ms there (zz-probe-capi-hold, machine 2) — and
//     stays durable before it answers (r5041). RED (in a copy): the release's record, the bodies inside it
console.log('⑧ r5729 a body is its proposal\'s own file: the record stays small, a press holds the loop under its bound on slow storage, the send re-reads the bytes and checks them');
const PRESS_MS = 100;
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored, scratchDir } = await import('./scratch.mjs');
  const MUT8 = mutantCopies('apicards-r5729b', ROOT);
  const root8 = scratchDir('apicards-r5729b'); let n8 = 0;   // ONE scratch root (removed at the exit), a subfolder a world
  const sub8 = (tag) => { const d = path.join(root8, `${tag}-${++n8}`); fs.mkdirSync(d, { recursive: true }); return d; };
  const ORCHP = path.join(ROOT, 'src/server/channel-api.js');
  const ORCH = require(ORCHP), CARDS8 = require(path.join(ROOT, 'src/server/channel-api-cards.js')), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js'));
  const SW = require(path.join(ROOT, 'src/store-writer.js')), STAND = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs'));
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const MB = 1024 * 1024;
  const bodyOf = (i, text = false) => { if (text) return Buffer.from('{"title":"' + 'x'.repeat(MB - 32) + '"}'); const b = Buffer.alloc(MB); for (let j = 0; j < MB; j++) b[j] = (j * 131 + i * 7) & 0xff; return b; };
  const RelOrch = MUT8.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), "    const frozen = bodyFile && req.body ? { ...fz, body: null, bodyFile, bodyFacts: rawFacts(req.headers, req.body) } : fz;   // r5729: the body is its own file\n",
    "    const frozen = fz;   /* MUTANT: the release's record — the body inside it */\n", 'r5729 the release\'s record'), 'orch-release-record');
  const world8 = async (Orch, { writer = null, dataDir = null, n = 12, file = true } = {}) => {
    dataDir = dataDir || sub8('d');
    const e = { rows: [] }, sent = [];
    e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
    e.apiGrants = () => e.rows;
    e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
    e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
    e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-8', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
    let cards = null;
    const W = writer || landingWriter();
    const api = Orch.create({ dataDir, engine: e, fetchFn: async (url, init) => { sent.push(init.body ? Buffer.from(init.body) : null); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: (m) => { if (cards) cards.onUpdate(m); }, writer: W, log: quiet });
    cards = CARDS8.create({ dataDir, api, userTodos: { add: (k, it) => ({ id: 't-' + it.title, ...it }), resolveAnswered() {} }, deliver: null, writer: W, timer: false, log: quiet });
    const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
    await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }, { principal: B, tier: 'write-ask' }], { by: 'user' });
    const ids = [], bodies = {};
    for (let i = 0; i < n && file; i++) {
      const isText = i === 0, body = bodyOf(i, isText);
      const r = await api.call(i % 2 ? B : A, { cred: 'lark-1', method: 'POST', path: isText ? '/open-apis/docx/v1/documents/dox8/blocks' : '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': isText ? 'application/json' : 'multipart/form-data; boundary=zz8' }, body });
      if (r.proposal) { ids.push(r.proposal.id); bodies[r.proposal.id] = body; }
    }
    await cards.sync();
    return { dataDir, api, cards, ids, bodies, sent, A, B };
  };
  const monitor = () => { let last = performance.now(), max = 0, on = true; const tick = () => { const t = performance.now(); if (t - last > max) max = t - last; last = t; if (on) setImmediate(tick); }; setImmediate(tick); return () => { on = false; const t = performance.now(); if (t - last > max) max = t - last; return max; }; };
  const press = async (Wd, id) => { const stop = monitor(); const cur = (Wd.api.ownerView().proposals || []).find((p) => p.id === id); const r = await Wd.api.approve(id, { by: 'user', digest: cur.digest }); await Wd.cards.sync(); return { hold: stop(), ok: r.ok, notOnDisk: !!r.notOnDisk, code: r.code || null }; };
  const recFile = (d) => path.join(d, 'channels', 'api-proposals.json');
  // (a) the record and the files
  const W1 = await world8(ORCH);
  const rec1 = JSON.parse(fs.readFileSync(recFile(W1.dataDir), 'utf8'));
  const files = W1.ids.map((id) => ({ id, f: W1.api.bodyFileOf(id) })).map((x) => ({ ...x, st: x.f && fs.existsSync(x.f) ? fs.statSync(x.f) : null }));
  ok(W1.ids.length === 12 && fs.statSync(recFile(W1.dataDir)).size < 256 * 1024 && Object.values(rec1.proposals).every((p) => p.frozen.body === null && /\.body$/.test(p.frozen.bodyFile))
    && files.every((x) => x.st && (x.st.mode & 0o777) === 0o600 && fs.readFileSync(x.f).equals(W1.bodies[x.id])),
    `⑧ a dozen 1 MiB bodies: the record holds none of them (${fs.statSync(recFile(W1.dataDir)).size} bytes — the release's was 16.8 MB), each is its proposal's OWN FILE, mode 0600, byte for byte what will be sent, found by its proposal (bodyFileOf)`, { size: fs.statSync(recFile(W1.dataDir)).size, files: files.map((x) => ({ f: x.f && path.basename(x.f), mode: x.st ? (x.st.mode & 0o777).toString(8) : null })) });
  // (c) the send: exactly the bytes; a byte changed on disk, or the file gone, runs nothing
  const s1 = await W1.api.approve(W1.ids[1], { by: 'user', digest: W1.api.ownerView().proposals.find((p) => p.id === W1.ids[1]).digest });
  const exact = s1.ok && W1.sent.length === 1 && W1.sent[0].equals(W1.bodies[W1.ids[1]]);
  const f3 = W1.api.bodyFileOf(W1.ids[3]); { const b = fs.readFileSync(f3); b[100] ^= 1; fs.writeFileSync(f3, b); }
  const s3 = await W1.api.approve(W1.ids[3], { by: 'user', digest: W1.api.ownerView().proposals.find((p) => p.id === W1.ids[3]).digest });
  fs.rmSync(W1.api.bodyFileOf(W1.ids[5]));
  const s5 = await W1.api.approve(W1.ids[5], { by: 'user', digest: W1.api.ownerView().proposals.find((p) => p.id === W1.ids[5]).digest });
  const v5 = W1.api.ownerView().proposals.find((p) => p.id === W1.ids[5]);
  ok(exact && s3.code === 'api_frozen_mismatch' && s5.code === 'api_frozen_mismatch' && /not on disk any more/.test(v5.reason || '') && W1.sent.length === 1,
    '⑧ Approve sends EXACTLY the body\'s bytes (re-read from its file); a body changed by one byte on disk after the card was drawn runs nothing (the digest, byte for byte), and one whose file is gone runs nothing and says so («not on disk any more»)', { exact, s3: s3.code, s5: s5.code, r5: v5.reason, sent: W1.sent.length });
  // (b) THE PRESS on slow storage (placed), and its red
  const pressWorld = async (Orch) => {
    const ctl = sub8('ctl'), S = STAND.make(ctl);
    const W = SW.create({ log: quiet, workerPath: S.path });
    const Wd = await world8(Orch, { writer: W });
    await new Promise((r) => setTimeout(r, 200));   // the filings' handed writes land (fast storage) before the storage turns slow
    S.rate('api-proposals.json', 40);
    const runs = [];
    for (let k = 0; k < (Orch === ORCH ? 3 : 1); k++) runs.push(await press(Wd, Wd.ids[2 + k]));
    const applied = S.applied('api-proposals.json').filter((x) => x.startsWith('rate:'));
    try { W.stop(); } catch { }
    return { Wd, runs, hold: Math.max(...runs.map((x) => x.hold)), landed: runs.every((x) => x.ok && !x.notOnDisk), applied, size: fs.statSync(recFile(Wd.dataDir)).size };
  };
  const pc = await pressWorld(ORCH);
  ok(pc.landed && pc.applied.length >= 1 && pc.hold < PRESS_MS,
    `⑧ a person's press on storage placed slow (40 ms per MiB written, witnessed: ${pc.applied.slice(-3).join(' ')}) holds the loop ${pc.hold.toFixed(1)} ms at most over 3 presses (bound ${PRESS_MS} ms — the record ${pc.size} bytes), each durable before its answer (r5041)`, { runs: pc.runs, applied: pc.applied, size: pc.size });
  const pr = await pressWorld(RelOrch);
  const wit = pr.applied.some((x) => Number(x.split(':')[1]) >= 300);
  site8(wit, 'CONTROL ⑧ (the release\'s record — the bodies inside it — in a copy)', `the storage's rate was not applied to a release-sized record (${pr.applied.join(' ')})`, () => ok(pr.hold >= PRESS_MS,
    `CONTROL ⑧ (the release's record, the bodies inside it, in a copy): the record is ${(pr.size / MB).toFixed(1)} MB and a press holds the loop ${pr.hold.toFixed(1)} ms on the same slow storage (witnessed: ${pr.applied.slice(-2).join(' ')}) — over the bound — red`, { runs: pr.runs, size: pr.size }));
  // (d) an older record (filed by the release's own road: the body inside) still reads, and its body MOVES to its file — the digest unchanged
  const old = await world8(RelOrch, { n: 2 });
  const oldRec = JSON.parse(fs.readFileSync(recFile(old.dataDir), 'utf8')), oid = old.ids[1], odig = oldRec.proposals[oid].frozen.digest;
  try { old.api.close(); old.cards.stop(); } catch { }
  const now8 = await world8(ORCH, { dataDir: old.dataDir, file: false });
  await now8.api.moveBodies();
  const movedRec = JSON.parse(fs.readFileSync(recFile(old.dataDir), 'utf8')), mp = movedRec.proposals[oid];
  const mf = now8.api.bodyFileOf(oid);
  const sm = await now8.api.approve(oid, { by: 'user', digest: odig });
  ok(typeof oldRec.proposals[oid].frozen.body === 'string' && mp.frozen.body === null && mp.frozen.digest === odig && !!mf && (fs.statSync(mf).mode & 0o777) === 0o600 && fs.readFileSync(mf).equals(old.bodies[oid]) && sm.ok && now8.sent.length === 1 && now8.sent[0].equals(old.bodies[oid]),
    '⑧ an OLDER record (the release\'s road: the body inside it) still reads: its body moves to its own file once (0600, byte for byte), the record keeps the same digest — the card drawn before is the card — and Approve sends exactly those bytes', { was: typeof oldRec.proposals[oid].frozen.body, now: mp.frozen.body, same: mp.frozen.digest === odig, ok: sm.ok, sent: now8.sent.length });
  // (e) REMOVED WITH ITS PROPOSAL: the record keeps the 200 newest; an older decided one leaves with its file
  const many = await world8(ORCH, { n: 0 });
  for (let round = 0; round < 21; round++) {
    for (let i = 0; i < 10; i++) { const r = await many.api.call(many.A, { cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz8' }, body: Buffer.from([round, i]) }); if (r.proposal) many.ids.push(r.proposal.id); }
    for (const id of many.ids.slice(-10)) many.api.reject(id, { by: 'user' });
  }
  let left = -1; for (let k = 0; k < 100; k++) { left = fs.readdirSync(path.join(many.dataDir, 'channels', 'api-bodies')).filter((x) => /\.body$/.test(x)).length; if (left <= 200) break; await new Promise((r) => setTimeout(r, 10)); }
  const kept = Object.keys(JSON.parse(fs.readFileSync(recFile(many.dataDir), 'utf8')).proposals).length;
  ok(many.ids.length === 210 && kept === 200 && left === 200 && many.api.bodyFileOf(many.ids[0]) === null,
    `⑧ a body is removed with its proposal: 210 filed and decided, the record keeps the 200 newest (${kept}) and ${left} body files remain — the 10 oldest left with their files`, { filed: many.ids.length, kept, left });
  for (const x of [W1, pc.Wd, pr.Wd, now8, many]) { try { x.api.close(); x.cards.stop(); } catch { } }
}

console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
