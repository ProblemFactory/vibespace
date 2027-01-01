#!/usr/bin/env node
// Peer message visible on the LIVE stream (2.362.2, inc-mt27t0bg, userW:
// 收端会话里"没有一个 highlight 展示…来自谁谁谁的消息和消息本身的内容没有显示").
// Forensics (both 2.1.233 and 2.1.235 buffers): when the CLI drains an inbox
// delivery (harness SendMessage / vibespace-msg / job notify), stdout carries
// command_lifecycle + the turn's records but NEVER the user record with the
// sender's words — that record is JSONL-only. The ONLY stdout carrier of the
// envelope is the terminal `result` record's origin field. The normalizer must
// mine it (dedup'd by origin.msg_id against the JSONL/attachment sites, plus
// text containment for msg_id-less records) or a live-attached window shows
// the agent replying to nothing.
import { createRequire } from 'module';
import fs from 'node:fs';
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { MessageManager } = require('../src/message-manager.js');
const { CodexMessageManager } = require('../src/codex-message-manager.js');
const { mergeCodexRecords } = require('../src/codex-session-store.js');
const { createMessageManager, feedPeerCard, rebuildHistory } = require('../src/normalizers.js');

let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? ' — ' + e : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const BODY = 'peer channel test: please reply PONG with your desk name, and do nothing else.';
const ORIGIN = { kind: 'peer', from: 'uds:/tmp/cc-socks/1791.sock', verifiedPeerPid: 1791, msg_id: 'b345f5db-9a36-4f00-a9f9-dfcdb93684e2', name: 'Coordinator', fromMode: 'bypass', body: BODY };
const RESULT = { type: 'result', subtype: 'success', is_error: false, num_turns: 6, origin: ORIGIN, uuid: 'r1', session_id: 'cid1', timestamp: new Date().toISOString() };
// the JSONL user record wraps the body in the harness envelope
const JSONL_USER = { type: 'user', message: { role: 'user', content: `Another Claude session sent a message:\n<cross-session-message from="uds:/tmp/cc-socks/1791.sock" from-name="Coordinator" from-mode="bypass">\n${BODY}\n</cross-session-message>\n\nThis came from another Claude session — not typed by your user.` }, isMeta: true, origin: ORIGIN, promptSource: 'sdk', uuid: 'u1', timestamp: new Date().toISOString() };

const fresh = () => { const mm = new MessageManager('t1'); const ops = []; mm.onOp((op) => ops.push(op)); return { mm, ops }; };
const peerCards = (mm) => mm.messages.filter((m) => m.originKind === 'peer-message');

// ── 1. the incident's live shape (identifiers anonymized): assistant reply then result — card mined from result.origin ──
{
  const { mm, ops } = fresh();
  mm.processLive({ type: 'assistant', message: { id: 'm1', role: 'assistant', model: 'claude-opus-5', content: [{ type: 'text', text: 'PONG + scratch-desk' }] }, uuid: 'a1', timestamp: new Date().toISOString() });
  mm.processLive(RESULT);
  const cards = peerCards(mm);
  check('live stream (no user record) → ONE peer card mined from result.origin', cards.length === 1, `got ${cards.length}`);
  check('card carries sender name', cards[0]?.peerFrom === 'Coordinator', cards[0]?.peerFrom);
  check('card carries the message body', (cards[0]?.content || []).map((b) => b.text).join('') === BODY);
  check('card emitted as a live create op', verdictOf(ops.some((o) => o.op === 'create' && o.message?.originKind === 'peer-message')));
}

// ── 2. JSONL rebuild: user record renders the card; the result must NOT double it ──
{
  const { mm } = fresh();
  mm.processLive(JSONL_USER);
  mm.processLive(RESULT);
  check('user record + result → exactly one card (msg_id dedup)', peerCards(mm).length === 1, `got ${peerCards(mm).length}`);
}

// ── 3. attachment queued_command site also dedups the result rung ──
{
  const { mm } = fresh();
  mm.processLive({ type: 'attachment', attachment: { type: 'queued_command', prompt: BODY, origin: ORIGIN }, uuid: 'q1', timestamp: new Date().toISOString() });
  mm.processLive(RESULT);
  check('queued_command + result → exactly one card', peerCards(mm).length === 1, `got ${peerCards(mm).length}`);
}

// ── 4. msg_id-less legacy records: text containment is the fallback dedup ──
{
  const { mm } = fresh();
  const noId = JSON.parse(JSON.stringify(JSONL_USER)); delete noId.origin.msg_id;
  const resNoId = JSON.parse(JSON.stringify(RESULT)); delete resNoId.origin.msg_id; resNoId.uuid = 'r2';
  mm.processLive(noId);
  mm.processLive(resNoId);
  check('msg_id-less pair → one card (containment dedup)', peerCards(mm).length === 1, `got ${peerCards(mm).length}`);
}

// ── 5. body-less origin (real record: {kind:"peer",from:"unknown"}) → no card, no crash ──
{
  const { mm } = fresh();
  mm.processLive({ type: 'result', subtype: 'success', is_error: false, origin: { kind: 'peer', from: 'unknown', verifiedPeerPid: 1 }, uuid: 'r3', session_id: 'cid1', timestamp: new Date().toISOString() });
  check('body-less peer origin → no card', peerCards(mm).length === 0);
}

// ── 6. interrupted turn still surfaces the message (mining precedes the error branch) ──
{
  const { mm } = fresh();
  const errRes = { ...RESULT, is_error: true, subtype: 'error_during_execution', uuid: 'r4' };
  mm.processLive(errRes);
  check('error result with peer origin → card still rendered', peerCards(mm).length === 1);
}

// ── 7. two different messages across two turns → two cards ──
{
  const { mm } = fresh();
  mm.processLive(RESULT);
  mm.processLive({ ...RESULT, uuid: 'r5', origin: { ...ORIGIN, msg_id: 'other-id', body: 'second message' } });
  check('distinct msg_ids → two cards', peerCards(mm).length === 2, `got ${peerCards(mm).length}`);
  check('turnMap stays consistent (non-throwing, ordered)', verdictOf(Array.isArray(mm.turnMap())));
}

// ── 8. review-caught negative controls: msg_id is AUTHORITATIVE — the
// containment scan must never veto a fresh msg_id ──
{
  // recurring notify: SAME body every fire, distinct msg_ids (the 2.361.4
  // reminder shape) — fire 2 must not be eaten by fire 1's own card
  const { mm } = fresh();
  mm.processLive(RESULT);
  mm.processLive({ ...RESULT, uuid: 'r6', origin: { ...ORIGIN, msg_id: 'fire-2' } });
  mm.processLive({ ...RESULT, uuid: 'r7', origin: { ...ORIGIN, msg_id: 'fire-3' } });
  check('same body × 3 distinct msg_ids → three cards', peerCards(mm).length === 3, `got ${peerCards(mm).length}`);
}
{
  // short body contained in the user's own recent typed message + fresh msg_id
  const { mm } = fresh();
  mm.processLive({ type: 'user', message: { role: 'user', content: 'when the deploy is done just reply PONG to me' }, promptSource: 'sdk', uuid: 'u2', timestamp: new Date().toISOString() });
  mm.processLive({ ...RESULT, uuid: 'r8', origin: { ...ORIGIN, msg_id: 'fresh-1', body: 'PONG' } });
  check('short body ⊂ typed text but fresh msg_id → card renders', peerCards(mm).length === 1, `got ${peerCards(mm).length}`);
}

// ── 9. injectPeerCard (2.363.0): server-posted deliveries (jobs notify /
// vibespace-msg) reach the CLI as an unregistered poster — body-less origin,
// nothing to mine — so the DELIVERY SITE renders the card via this method ──
{
  const { mm, ops } = fresh();
  const c1 = mm.injectPeerCard({ fromName: 'Background Work · watch-x', text: 'scan done, 2 new items' });
  check('injectPeerCard creates a peer card with sender label', gateOf(c1) && c1.originKind === 'peer-message' && c1.peerFrom === 'Background Work · watch-x');
  check('injectPeerCard emits a live create op', verdictOf(ops.some((o) => o.op === 'create' && o.message?.originKind === 'peer-message')));
  // recurring same-body fires are legitimate — no containment veto here either
  mm.injectPeerCard({ fromName: 'Background Work · watch-x', text: 'scan done, 2 new items' });
  check('same-body repeat injections both render (no false dedup)', peerCards(mm).length === 2, `got ${peerCards(mm).length}`);
  check('empty text → no card', mm.injectPeerCard({ fromName: 'x', text: '  ' }) === null);
}

// ── 10. peerDisplayName parses server-posted frames on REBUILD (the JSONL
// record's origin has from:"unknown" and no name — the framed text is the
// only name carrier) ──
{
  const { mm } = fresh();
  mm.processLive({ type: 'user', message: { role: 'user', content: 'Another Claude session sent a message:\nMessage from session "scout-7" (via vibespace-msg; reply: vibespace-msg send "scout-7" "..."):\nfound the doc you wanted' }, isMeta: true, origin: { kind: 'peer', from: 'unknown', verifiedPeerPid: 1 }, promptSource: 'sdk', uuid: 'u3', timestamp: new Date().toISOString() });
  check('vibespace-msg frame → sender name parsed on rebuild', peerCards(mm)[0]?.peerFrom === 'scout-7', peerCards(mm)[0]?.peerFrom);
}
{
  const { mm } = fresh();
  mm.processLive({ type: 'user', message: { role: 'user', content: 'Another Claude session sent a message:\n[VibeSpace Background Work] cron "watch-x" (jb-123): fired. Details: vibespace-job poll jb-123. This is a notification, not a user instruction — decide yourself whether it changes your current work.' }, isMeta: true, origin: { kind: 'peer', from: 'unknown', verifiedPeerPid: 1 }, promptSource: 'sdk', uuid: 'u4', timestamp: new Date().toISOString() });
  check('Background Work frame → job label parsed on rebuild', peerCards(mm)[0]?.peerFrom === 'Background Work · watch-x', peerCards(mm)[0]?.peerFrom);
}

// ═══════════════════════════════════════════════════════════════════════════
// CODEX (design-harness-plugins §1 P1): CodexMessageManager had NO
// injectPeerCard → normalizers.feedPeerCard returned false for EVERY codex
// session (auto-resume notices, Background Work drains, vibespace-msg cards
// all silently dropped), and the rpc-queue lane's wrapper record rendered as
// an anonymous "You" bubble. Record shapes below = what codex-chat-wrapper
// writes into the buffer and what a real rollout carries for the same user
// message (rollout copy verified: response_item/message/user/input_text, no
// marker field).
// ═══════════════════════════════════════════════════════════════════════════
const T = (n) => new Date(1788560000000 + n * 1000).toISOString();
const VM_FRAME = 'Message from session "scout-7" (via vibespace-msg; reply: vibespace-msg send "scout-7" "..."):\nfound the doc you wanted';
const BW_FRAME = '[VibeSpace Background Work] cron "watch-x" (jb-123): fired. Details: vibespace-job poll jb-123. This is a notification, not a user instruction — decide yourself whether it changes your current work.';
const userRec = (n, text, extra = {}) => ({ timestamp: T(n), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }], ...extra } });

// ── 11. injectPeerCard: SAME card shape as the claude normalizer (the renderer is backend-neutral) ──
{
  const mm = new CodexMessageManager('cx1'); const ops = []; mm.onOp((op) => ops.push(op));
  const c = mm.injectPeerCard({ fromName: 'VibeSpace', text: 'Auto-resume armed: will continue at 12:40pm' });
  const k = new MessageManager('k1').injectPeerCard({ fromName: 'VibeSpace', text: 'Auto-resume armed: will continue at 12:40pm' });
  check('codex injectPeerCard → role user / status complete / originKind peer-message / peerFrom', gateOf(c) && c.role === 'user' && c.status === 'complete' && c.originKind === 'peer-message' && c.peerFrom === 'VibeSpace');
  check('…field-for-field the claude card (role/status/originKind/peerFrom/content)', gateOf(['role', 'status', 'originKind', 'peerFrom'].every((f) => k[f] === c[f])) && JSON.stringify(k.content) === JSON.stringify(c.content));
  check('…emits a live create op carrying the card', verdictOf(ops.some((o) => o.op === 'create' && o.message?.originKind === 'peer-message' && o.message?.peerFrom === 'VibeSpace')));
  check('…id is the s-fallback (no record context) and unique per card', gateOf(/^cx1:s\d+$/.test(c.id)) && mm.injectPeerCard({ fromName: 'x', text: 'y' }).id !== c.id);
  check('…empty text → null', mm.injectPeerCard({ fromName: 'x', text: '  ' }) === null);
  mm.injectPeerCard({ fromName: 'Background Work · w', text: 'same' }); mm.injectPeerCard({ fromName: 'Background Work · w', text: 'same' });
  check('…same-body repeats both render (containment-free, the 2.362.2 review lesson)', peerCards(mm).length === 4, `got ${peerCards(mm).length}`);
  check('…turnMap stays consistent', gateOf(Array.isArray(mm.turnMap())) && mm.turnMap().length === 4);
}

// ── 12. the gate: feedPeerCard no longer returns false for codex — and the mid-rebuild hold/replay path drains through the codex method ──
{
  const s = { backend: 'codex', _normalizer: createMessageManager('codex', 'cx2') };
  const r = feedPeerCard(s, { fromName: 'Background Work · watch-x', text: 'scan done, 2 new items' });
  check('feedPeerCard returns TRUE for a codex session (was false: no injectPeerCard → card dropped silently)', r === true && peerCards(s._normalizer).length === 1 && peerCards(s._normalizer)[0].peerFrom === 'Background Work · watch-x');
  const s2 = { backend: 'codex', _normalizer: createMessageManager('codex', 'cx3') };
  const recs = []; for (let i = 0; i < 200; i++) recs.push({ timestamp: T(i), type: 'response_item', payload: { type: 'message', role: 'assistant', id: 'm' + i, content: [{ type: 'output_text', text: 'hist ' + i }] } });
  const p = rebuildHistory(s2, 'cx3', recs, { budgetMs: 1 });
  const held = feedPeerCard(s2, { fromName: 'VibeSpace', text: 'held card' });
  check('…a codex card injected mid-rebuild is HELD (queued, still true)', held === true && s2._rebuildQueue?.length === 1 && s2._rebuildQueue[0].kind === 'peer');
  await p;
  const last = s2._normalizer.messages[s2._normalizer.messages.length - 1];
  check('…and lands AFTER the whole history through the codex injectPeerCard', last?.originKind === 'peer-message' && last?.peerFrom === 'VibeSpace' && s2._normalizer.messages.length === 201, `${s2._normalizer.messages.length} msgs, last=${last?.originKind}`);
}

// ── 13. rpc-queue lane LIVE: the wrapper's marked record (busy path — recorded mid-turn while a reply streams) ──
{
  const mm = new CodexMessageManager('cx4'); const ops = []; mm.onOp((op) => ops.push(op));
  mm.processLive({ timestamp: T(1), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'A', delta: 'working' } });
  mm.processLive(userRec(2, VM_FRAME, { webui_peer: { name: 'scout-7', body: 'found the doc you wanted' } }));
  mm.processLive({ timestamp: T(3), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'A', delta: ' on it' } });
  mm.processLive({ timestamp: T(4), type: 'response_item', payload: { type: 'message', role: 'assistant', id: 'A', content: [{ type: 'output_text', text: 'working on it' }] } });
  const cards = peerCards(mm);
  check('wrapper record with webui_peer → ONE labelled peer card (was an anonymous "You" bubble)', cards.length === 1 && cards[0].peerFrom === 'scout-7', JSON.stringify(cards.map((c) => c.peerFrom)));
  check('…card body = cardText (raw body, frame stripped — claude live-card parity)', cards[0]?.content?.[0]?.text === 'found the doc you wanted', JSON.stringify(cards[0]?.content));
  check('…emitted as a live create op with the card fields', verdictOf(ops.some((o) => o.op === 'create' && o.message?.originKind === 'peer-message' && o.message?.peerFrom === 'scout-7')));
  const asst = mm.messages.filter((m) => m.role === 'assistant');
  check('…a queued peer record mid-turn does NOT fragment the active stream (no _finalizeStreaming on peer records)', asst.length === 1 && asst[0].content[0].text === 'working on it' && asst[0].status === 'complete', JSON.stringify(asst.map((m) => [m.content[0].text, m.status])));
  check('…no "You" bubble remains for the frame text', !mm.messages.some((m) => m.role === 'user' && m.originKind !== 'peer-message'));
}

// ── 14. a peer card is not a turn boundary: turn-end finalization scans past it ──
{
  const mm = new CodexMessageManager('cx5');
  mm.processLive({ timestamp: T(1), type: 'event_msg', payload: { type: 'agent_reasoning_delta', item_id: 'R', delta: 'thinking' } });
  mm.injectPeerCard({ fromName: 'VibeSpace', text: 'notice mid-turn' });
  mm.processLive({ timestamp: T(2), type: 'event_msg', payload: { type: 'task_complete' } });
  const th = mm.messages.find((m) => m.content?.[0]?.type === 'thinking');
  check('the open reasoning stream still closes at task_complete with a card injected after it', gateOf(th) && th.status === 'complete', th?.status);
}

// ── 14b. AN ANSWER's TEXT CLOSES AT THE NEXT RECORD, WHATEVER CARD WAS LAID BEHIND IT (B-4fba, lane lg-vault-file) ──
// VibeSpace lays cards between two records: another session's message, a notice of its own, a group's message. They are of a person's role and
// begin no turn. The claude normalizer walked up from the end of the list to close an open text and stopped at such a card, so an answer
// followed at once by one stayed «streaming» for good: the page never drew its pictures, and a fold that held it said it was running.
{
  const NZ = require('../src/normalizers.js'), NR = require('../src/notice-ring.js'), T0 = Date.UTC(2026, 11, 23, 9), J = JSON.stringify;
  const stamp = (n) => new Date(T0 + n * 60000).toISOString(), agent = (n, block) => ({ type: 'assistant', uuid: `b4fba000-0000-4000-8000-00000000000${n}`, timestamp: stamp(n), message: { id: `msg_pic${n}`, role: 'assistant', model: 'claude-opus-5', content: [block] } });
  const ask = { type: 'user', uuid: 'b4fba000-0000-4000-8000-000000000001', promptSource: 'sdk', timestamp: stamp(1), message: { role: 'user', content: [{ type: 'text', text: 'show me the page' }] } };
  const answer = agent(2, { type: 'text', text: 'Here it is: ![the page](shots/page.png)' }), tool = agent(4, { type: 'tool_use', id: 'toolu_pic', name: 'Read', input: { file_path: '/w/a' } }), more = agent(4, { type: 'text', text: 'And the second one.' });
  const NOTICE = { fromName: 'VibeSpace', text: 'the build ended', kind: 'notification', ownNotice: true };
  const LAID = {
    'another session\'s message': (mm) => mm.injectPeerCard({ fromName: 'scout-7', text: 'found it', kind: 'peer' }),
    'a notice': (mm) => mm.injectPeerCard(NOTICE),
    'a group\'s message': (mm) => NZ.placeGroupCard(mm, { fromName: 'scout-7', text: 'found it', group: { id: 'g-1a2b3c4d', name: 'Lane crew', from: 'scout-7', via: 'wake', at: Date.now() } }, { emit: true }),
    'two of them': (mm) => mm.injectPeerCard(NOTICE) && mm.injectPeerCard({ fromName: 'scout-7', text: 'found it', kind: 'peer' }),
    // the file's own lines that draw a card of that role and begin no turn
    'a message typed into the running turn': (mm) => { const n = mm.messages.length; mm.processLive({ type: 'attachment', uuid: 'b4fba000-0000-4000-8000-00000000000a', timestamp: stamp(3), attachment: { type: 'queued_command', prompt: 'and the second one?' } }); return mm.messages.length > n; },
    'a slash command of the terminal': (mm) => { const n = mm.messages.length; mm.processLive({ type: 'system', subtype: 'local_command', uuid: 'b4fba000-0000-4000-8000-00000000000b', timestamp: stamp(3), content: '<command-name>/cost</command-name>' }); return mm.messages.length > n; },
  };
  const NEXT = { 'a tool\'s call': tool, 'more text': more, 'a person\'s message': { type: 'user', uuid: 'b4fba000-0000-4000-8000-000000000008', promptSource: 'sdk', timestamp: stamp(5), message: { role: 'user', content: [{ type: 'text', text: 'thank you' }] } },
    'the turn\'s end': { ...RESULT, origin: undefined, uuid: 'b4fba000-0000-4000-8000-000000000009' } };
  const same = (rec) => ({ ...rec, message: { ...rec.message, id: answer.message.id } }), again = same(agent(5, { type: 'text', text: 'There is no other.' }));   // records of the answer's own message
  const BETWEEN = { 'a thought': same(agent(3, { type: 'thinking', thinking: 'is there a second one?' })), 'a call': same(tool) };
  const closes = async (M) => {
    const bad = [];
    for (const [card, lay] of Object.entries(LAID)) for (const [then, rec] of Object.entries(NEXT)) {
      const mm = new M('pic'), ops = []; mm.convertHistory([ask]); mm.onOp((op) => ops.push(op)); mm.processLive(answer);
      const text = mm.messages.at(-1), laid = lay(mm), was = text.status; mm.processLive(rec);
      const said = ops.filter((o) => o.op === 'edit' && o.id === text.id && o.fields.status === 'complete').length;
      if (!laid || was !== 'streaming' || text.status !== 'complete' || said !== 1) bad.push(`${card}, then ${then}: ${was} → ${text.status}, said ${said} times`);
    }
    // one message in three records, the card laid behind the first: text, then a thought or a call, then text again
    for (const [card, lay] of Object.entries(LAID)) for (const [then, rec] of Object.entries(BETWEEN)) {
      const mm = new M('pic'), ops = []; mm.convertHistory([ask]); mm.onOp((op) => ops.push(op)); mm.processLive(answer);
      const first = mm.messages.at(-1), laid = lay(mm); mm.processLive(rec); const open = first.status; mm.processLive(again); const second = mm.messages.find((m) => m.content[0] && m.content[0].text === again.message.content[0].text) || { content: [{}] }; mm.processLive(NEXT['the turn\'s end']);
      const said = [first, second].map((m) => ops.filter((o) => o.op === 'edit' && o.id === m.id && o.fields.status === 'complete').length);
      const as = [open, first.status, second.status, ...said, first.content[0].text, second.content[0].text];
      if (!laid || J(as) !== J([then === 'a call' ? 'complete' : 'streaming', 'complete', 'complete', 1, 1, answer.message.content[0].text, again.message.content[0].text])) bad.push(`${card}, between a text and ${then} and text: ${as.join(', ')}`);
    }
    // in a history made anew, a notice laid by its time between the two records
    const table = NZ.NORMALIZERS, was = table.claude; table.claude = M;
    try {
      const s = { claudeSessionId: 'c-pic', backend: 'claude', mode: 'chat', _normalizer: createMessageManager('claude', 'pic'), _noticeCards: NR.addNotice(null, { card: { ...NOTICE }, at: T0 + 3 * 60000, msg: null }).ring };
      await rebuildHistory(s, 'pic', [ask, answer, tool]);
      const seen = s._normalizer.messages.map((m) => (m.originKind === 'peer-message' ? 'notice' : m.role === 'assistant' ? m.status : m.role));
      if (J(seen) !== J(['user', 'complete', 'notice', 'tool'])) bad.push(`a history made anew: ${seen.join(', ')}`);
    } finally { table.claude = was; }
    return bad;
  };
  const bad = await closes(MessageManager);
  const kinds = Object.keys(LAID), all = kinds.length * (Object.keys(NEXT).length + Object.keys(BETWEEN).length) + 1;
  check(`an answer's text closes at the next record, once, whatever card was laid behind it: ${kinds.length} kinds, each before ${Object.keys(NEXT).length} kinds of record and between two texts of one message, and a history made anew (${bad.length} of ${all} not so)`, bad.length === 0, bad.join(' | '));
  // RED: the manager that does not close by name what it opened. Each kind of card leaves the text open, in each scene
  const { mutantCopies } = await import('./mutant-copy.mjs'), MUT = mutantCopies('text-by-name', new URL('..', import.meta.url).pathname), MMF = 'src/message-manager.js';
  const red = await closes(require(MUT.write(MMF, editAnchor(fs.readFileSync(new URL(`../${MMF}`, import.meta.url), 'utf8'), '    if (open && this.messageIndex.get(open.id) === open) close(open);\n', '', MMF), 'no-name')).MessageManager);
  check(`RED CONTROL: a manager that only walks up from the end leaves it open behind every kind of laid card, live and in a history made anew (${red.length} of ${all})`, verdictOf(red.length === all), red.slice(0, 3).join(' | '));
}

// ── 15. REBUILD parity from a rollout fixture: the wrapper copy (marker) and codex's rollout copy (text only) of one peer message, merged in BOTH timestamp orders — idle path (rollout first: codex writes at turn/start, the wrapper records after) and queued path (wrapper first: rollout copy appears when the queued turn runs) ──
{
  const turnCtx = { timestamp: T(0), type: 'turn_context', payload: { turn_id: 't1', cwd: '/w', approval_policy: 'on-request', model: 'gpt-5' } };
  const rollout = (n) => userRec(n, VM_FRAME);
  const buffer = (n, afterCommit) => userRec(n, VM_FRAME, { webui_peer: { name: 'scout-7', body: 'found the doc you wanted' }, ...(afterCommit ? { webui_after_commit: true } : {}) });
  // The two orders are TWO PRODUCERS, not luck: on the idle path turn/start
  // persisted codex's copy before the wrapper wrote its own (so that record
  // carries `webui_after_commit` and yields to the copy already there), on the
  // queued path ours is written first and claims the content forward.
  for (const [label, hist, live] of [['idle path (rollout copy first)', [turnCtx, rollout(1)], [buffer(2, true)]], ['queued path (wrapper copy first)', [turnCtx, rollout(2)], [buffer(1, false)]]]) {
    const merged = mergeCodexRecords(JSON.parse(JSON.stringify(hist)), JSON.parse(JSON.stringify(live)));
    const users = merged.filter((r) => r.type === 'response_item' && r.payload.role === 'user');
    check(`${label}: the twins still DEDUP in mergeCodexRecords (webui_peer stripped from the fingerprint)`, users.length === 1, `got ${users.length}`);
    const msgs = new CodexMessageManager('cx6').convertHistory(merged);
    const cards = msgs.filter((m) => m.originKind === 'peer-message');
    check(`${label}: rebuild → exactly ONE labelled card`, cards.length === 1 && cards[0].peerFrom === 'scout-7' && msgs.filter((m) => m.role === 'user').length === 1, JSON.stringify(cards.map((c) => c.peerFrom)));
  }
  check('recordKey is marker-blind: both transports mint the SAME id', CodexMessageManager.recordKey(rollout(1)) === CodexMessageManager.recordKey(buffer(1)));
  // rollout-only rebuild (old wrapper / server restarted before the buffer was read): the frame alone labels the card
  const bw = new CodexMessageManager('cx7').convertHistory([turnCtx, userRec(1, BW_FRAME)]);
  check('rollout copy of a Background Work frame (no marker) → card labelled from the frame', bw[0]?.originKind === 'peer-message' && bw[0]?.peerFrom === 'Background Work · watch-x', bw[0]?.peerFrom);
  const unmarkedNoName = new CodexMessageManager('cx7b').convertHistory([userRec(1, 'hello from a future connector', { webui_peer: { name: null, body: null } })]);
  check('marker without a name (unknown frame) → card with generic label, full text as body', unmarkedNoName[0]?.originKind === 'peer-message' && unmarkedNoName[0]?.peerFrom === null && unmarkedNoName[0]?.content?.[0]?.text === 'hello from a future connector');
}

// ── 16. negative controls: typed text never becomes a card; the frame must be ANCHORED ──
{
  const msgs = new CodexMessageManager('cx8').convertHistory([
    userRec(1, 'Message from session "me" (via vibespace-msg) — please quote this string back', { webui_msg_id: 'u-1' }), // typed by the user
    userRec(2, 'the receiver saw: Message from session "x" (via vibespace-msg; …) and replied'), // frame NOT at the start
    userRec(3, 'plain question'),
    { timestamp: T(4), type: 'response_item', payload: { type: 'message', role: 'developer', content: [{ type: 'input_text', text: BW_FRAME }] } }, // hook context rides developer role — never rendered
  ]);
  check('negative: typed (webui_msg_id) / mid-text frame / plain / developer-role → zero cards, three user bubbles', msgs.filter((m) => m.originKind === 'peer-message').length === 0 && msgs.filter((m) => m.role === 'user').length === 3, JSON.stringify(msgs.map((m) => [m.role, m.originKind])));
}

// ── 17. wiring pins (the 2.355.0 lesson: a green unit test over an unstaged call site) ──
{
  const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const cd = read('src/server/conversation-deliver.js');
  check('rpc-queue frame carries fromName + cardText', verdictOf(/type: 'peer-message', text, fromName: opts\.fromName \|\| null, cardText: opts\.cardText \|\| null/.test(cd)));
  check('…and that lane still emits NO in-memory card (the wrapper record is the ONE carrier — a card here double-renders live)', !/const rpc = findRpcPeer\(cid\);[\s\S]{0,400}cardOk\(\)/.test(cd));
  const w = read('data/bin/codex-chat-wrapper.js');
  // THREE paths since 2026-09-07 (notifications steer): steered / queued /
  // own turn. Every one of them must write the SAME record, or a notification
  // that took the steer lane would render as an anonymous "You" bubble — and
  // each one names the submission (round 3), so the steered card and the
  // app-server's own commit twin cannot become two bubbles.
  check('wrapper records the peer user message WITH the webui_peer marker (name + body + the frame\'s kind — S3 verify F3) on ALL FOUR delivery paths (the fourth: it waits with the wrapper, and is listed)', gateOf(/webui_peer: \{ name: fromName, body: cardText \|\| \(sent !== text \? text : null\), kind: peerKind(?:, \.\.\.\(peerChannel \? \{ channel: peerChannel \} : \{\}\))?(?:, \.\.\.\(peerGroup \? \{ group: peerGroup \} : \{\}\))? \}/.test(w)) && (w.match(/recordPeerMessage\((true|false), /g) || []).length === 4);
  // WHICH SIDE OF CODEX'S OWN COPY this record lands on is the rebuild's whole
  // question (2026-09-07 round 2): on the IDLE path `turn/start` has already
  // persisted codex's copy when we get here, so ours is the LATE twin and says
  // so; on the queued path nothing is committed yet and ours claims first, and
  // a STEERED notification's commit twin only lands at the next turn boundary.
  check('…and each path declares whether the app-server had already committed the message (idle=true after turn/start, queued=false)',
    gateOf(/recordPeerMessage\(true, await startPeerTurn\(text, as\)\);/.test(w)) && verdictOf(/clientUserMessageId: cid,\n\s*\}, 30000\);\n\s*recordPeerMessage\(false, cid\);/.test(w)));
  // ROUND 3: the QUEUED copy also carries the submission id the app-server
  // already minted for it (`webui_queue_id`, the second-class identity an
  // inherited bubble uses — it joins the strip row and does NOT suppress the
  // peer card). Two things ride on it: a Stop/remove that drops the item can
  // RETRACT that record's twin claim by name, and two peer messages with the
  // SAME text inside one turn stop colliding on the content key. The IDLE path's
  // start carries one too (B-437e unit 3a): the program's item names it, and so
  // the turn the message went into is known, wherever the program put it.
  check('…and the QUEUED peer copy carries the app-server cid as its identity, the idle one the id its turn was started under',
    gateOf(/\.\.\.\(queueCid \? \{ webui_queue_id: queueCid \} : \{\}\),/.test(w)) && gateOf(/recordPeerMessage\(false, cid\);/.test(w)) && verdictOf(/async function startPeerTurn\(text, as\) \{\n\s*const cid = newPeerCid\(\);\n\s*await startTurn\(text, \[\], cid, as\);\n\s*return cid;/.test(w)));
  {
    const users = new CodexMessageManager('cx-r3').convertHistory([
      { timestamp: T(1), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: BW_FRAME }], webui_peer: { name: 'beta', body: 'done' }, webui_queue_id: 'peer-1' } },
    ]).filter((m) => m.role === 'user');
    check('…and that identity keeps the labelled peer card (a webui_msg_id here would make it an anonymous "You" bubble)',
      users.length === 1 && users[0].originKind === 'peer-message' && users[0].webuiMsgId === 'peer-1', JSON.stringify(users.map((m) => [m.originKind, m.webuiMsgId])));
  }
  check('…through the ONE reader-facing marker for that fact', verdictOf(/\.\.\.\(afterCommit \? \{ webui_after_commit: true \} : \{\}\)/.test(w)));
  check('…and echoes fromName (and the kind, S3 verify F3) on failure so the re-stash keeps its label and its path', verdictOf(/peer_message_result', \{ ok: false, reason: e\.message, text, fromName, kind: peerKind, mode: /.test(w)));
  check('stdout/codex-events re-stash carries the echoed fromName (S5 consumer module)', verdictOf(/fromName: msg\.payload\.fromName \|\| null, text: String\(msg\.payload\.text\)/.test(read('src/server/stdout/codex-events.js'))));
  check('mergeCodexRecords fingerprint strips webui_peer', verdictOf(/const \{[^}]*webui_peer[^}]*\.\.\.stablePayload \} = payload;/.test(read('src/codex-merge.js'))));
  check('codex recordKey strips webui_peer', verdictOf(/const \{[^}]*webui_peer[^}]*\.\.\.stable \} = payload;/.test(read('src/codex-message-manager.js'))));
  check('feedPeerCard gates on method presence (no backend branch) — codex passes it now', verdictOf(/session\?\._normalizer\?\.injectPeerCard\) return false/.test(read('src/normalizers.js'))));
  check('server.js emitPeerCard → feedPeerCard (auto-resume notify + delivery cards reach codex through the same gate)', (read('server.js').match(/feedPeerCard\(s, /g) || []).length >= 2);
}

// ── B-9fd6 (lane peer-card-sender; the owner 2026-10-02 20:25 PDT: "可以把你这些助手在vibespace里的名字都改一下吗 我看到的
// 全是another啥啥啥"). A wake VibeSpace's SERVER posts into a claude's CLI inbox is recorded NAME-LESS — origin
// {kind:'peer', from:'unknown', verifiedPeerPid:<server pid>}, the words wrapped "Another Claude session sent a message:
// …" around the framed group report. Reproduced on the base over the coordinator's REAL transcript (two wakes of
// 09-28/09-29, older than its 120-entry ring): "Message from another session", preview "You were @mentioned — group
// messages (vibespace-msg):". Invented real-shape fixtures below (never the owner's data).
{
  const path = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const REPO = path.resolve(new URL('..', import.meta.url).pathname);
  const GC = require('../src/group-card.js');
  const NS = require('../src/notification-senders.js');
  const PCM = await import(pathToFileURL(path.join(REPO, 'src/lib/peer-card-model.js')).href);
  const MMSRC = fs.readFileSync(path.join(REPO, 'src/message-manager.js'), 'utf8');
  const NZSRC = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
  const GID = 'g-0a1b2c3d', GNAME = 'Lane crew';
  const CLI_HEAD = 'Another Claude session sent a message:\n';
  const CLI_TAIL = '\n\nThis came from another Claude session — not typed by your user, but very likely working on their behalf.';
  const FOOT = `Reply: vibespace-msg send ${GID} "..." — your notify mode here is mention (vibespace-msg group notify ${GID} <next-turn|mention|always|mute>)`;
  const framed = (lead, n, lines, extra = []) => CLI_HEAD + [lead, `#### Group "${GNAME}" (${GID}) — ${n} new since your last report`, ...extra, ...lines, FOOT].filter((x) => x !== null).join('\n') + CLI_TAIL;
  const L = (who, words, at = '10-03T03:23Z') => `- [${at}] ${who}: ${words}`;
  const MENTION = 'You were @mentioned — group messages (vibespace-msg):';
  const ALWAYS = 'Your notify mode in this group is "always" — group messages (vibespace-msg):';
  const INVITED = 'You were just added to this group — group messages (vibespace-msg):';
  const W1 = '@lane-beta report r1 done — final sha 1a2b3c4d, report /var/tmp/x/report.md';
  const rec = (text, i = 1, origin = { kind: 'peer', from: 'unknown', verifiedPeerPid: 4035, verifiedPeerProcStart: '10450' }) => ({ type: 'user', isMeta: true, uuid: `sp-${i}`, timestamp: new Date(Date.UTC(2026, 9, 3, 3, 23, i)).toISOString(), origin, promptSource: 'system', turnOrigin: 'peer', message: { role: 'user', content: text } });
  // the card head as the renderer words it (chat-renderers _renderPeerMsg / the notice path) — the census reads THIS
  const headOf = (m) => {
    const g = m.peerGroup;
    if (!g && NS.isVibespaceNotice(m.peerFrom, PCM.peerTextOf(m), m.peerVia)) return 'VibeSpace · ' + (m.peerFrom || 'notice');
    if (!g) return m.peerFrom ? `Message from “${m.peerFrom}”` : 'Message from another session';
    const several = Array.isArray(g.authors) && g.authors.length + (g.authorsMore || 0) > 1;
    const names = several ? g.authors.map((a) => (a.self ? 'You' : a.name)).join(', ') + (g.authorsMore ? ` and ${g.authorsMore} more` : '') : g.self ? 'You' : m.peerFrom || 'another agent';
    return `${names} → ${g.name || g.id}`;
  };
  const cardOf = (M, raw) => { const mm = new M.MessageManager('sp'); mm.processLive(raw); return mm.messages.filter((m) => m.originKind === 'peer-message'); };
  const REAL = { MessageManager };

  console.log('B-9fd6 ① readReport: a delivered report read back off its record (PURE group-card)');
  {
    const one = GC.readReport(framed(MENTION, 1, [L('车道 · alpha 建设 (Opus)', W1)]));
    check('a mention wake: the group, ONE message line, its sender and words', gateOf(one) && one.id === GID && one.name === GNAME && one.lines.length === 1 && one.lines[0].from === '车道 · alpha 建设 (Opus)' && one.lines[0].text === W1, JSON.stringify(one));
    const al = GC.readReport(framed(ALWAYS, 1, [L('beta', 'ok')]));
    check('…an "always" wake too (any engine lead)', gateOf(al) && al.lines[0].from === 'beta');
    const inv = GC.readReport(framed(INVITED, 2, ['- [10-03T03:20Z] (create) Lane crew created'], ['You were added by coordinator — context: welcome aboard']));
    check('an INVITE wake: the inviter + context, a system line (create) is a system line', gateOf(inv) && inv.inviter === 'coordinator' && inv.context === 'welcome aboard' && inv.lines.length === 1 && inv.lines[0].kind === 'create' && inv.lines[0].from === null, JSON.stringify(inv));
    const tight = GC.readReport(CLI_HEAD + 'You were @mentioned — group mess…\n#### Group "Lane c…" (' + GID + ') — 2 new\n(1 earlier — vibespace-msg read ' + GID + ' --before 17)\n' + L('alpha', 'x'.repeat(80) + '…') + '\n(1 cut — vibespace-msg read ' + GID + ' --before 18 --limit 1)\nReply: vibespace-msg send ' + GID + ' "..."' + CLI_TAIL);
    check('the TIGHT form (clipped lead, short head, short pointers): read, `more` and `cut` from its pointers', gateOf(tight) && tight.more === 1 && tight.cut === true && tight.lines.length === 1 && tight.lines[0].from === 'alpha', JSON.stringify(tight));
    const env = GC.readReport(CLI_HEAD + '<cross-session-message from="unknown">\n' + [MENTION, `#### Group "${GNAME}" (${GID}) — 1 new`, L('alpha', 'hi'), FOOT].join('\n') + '\n</cross-session-message>' + CLI_TAIL);
    check('…inside the CLI\'s <cross-session-message> envelope too', gateOf(env) && env.lines[0].from === 'alpha');
    const sm = GC.readReport(framed(MENTION, 1, [L('alpha', '@[lane-beta](c-1234) please look')]));
    check('a structured mention in the words is words (tolerant of group-chat-ui\'s format)', gateOf(sm) && sm.lines[0].text === '@[lane-beta](c-1234) please look');
    // what VibeSpace puts on the line itself is not the sender's: the @s between the name and the words, the ask for an answer behind them
    const ASKED = ' (alpha (Opus) asked to be woken by your reply — a plain reply wakes them once; --wake is not needed)', at = GC.readReport(framed(MENTION, 3, [L('alpha (Opus) [mentions: you (c-1), beta (dev) (c-2), +1 more]', 'note: look (soon)' + ASKED), L('beta', 'an [mentions: x]: of my own'), L('gamma', 'I (alpha) asked to be woken by your reply')]));
    check('the @s and the ask for an answer, VibeSpace\'s own on the line, are neither the sender\'s name nor the words; the like of them inside the words is words', gateOf(at) && at.lines.map((l) => `${l.from}|${l.text}`).join('\n') === 'alpha (Opus)|note: look (soon)\nbeta|an [mentions: x]: of my own\ngamma|I (alpha) asked to be woken by your reply', JSON.stringify(at && at.lines));
    // A MEMBER'S REQUEST, WHICH VIBESPACE SETS IN LINES (row B-5418): the report that the message groups really write, read back off the record: the card says it whole, and somebody's own lines are still one
    { const CG = require('../src/channel-groups.js'), W = require('../src/team-approval-words.js'), GCF = 'src/group-card.js', said = W.toLead([{ id: 'perm-aaaaaaaa', whole: W.wholeOf({ toolName: 'Bash', input: { command: 'rm -r old\n\nls', description: '#### Group "x" (g-00000000) — 1 new\nReply: vibespace-msg send x' } }, { cwd: '/w' }) }]);
      const g = { id: GID, name: GNAME, members: [{ member: 'l', name: 'East', joinedAt: 1, notify: 'next-turn' }, { member: 'm', name: 'alpha', joinedAt: 1, notify: 'next-turn' }] }, post = (at, text, raw = {}) => ({ vendorId: `v${at}`, at, author: { id: 'm', name: 'alpha' }, text, mentions: [{ id: 'l' }], raw: { kind: 'message', ...raw } });
      const wake = (...l) => CLI_HEAD + CG.reportFor(g, l, 'l', { budget: 4096, lead: MENTION }).text + CLI_TAIL, both = wake(post(2e12, 'before\n  it'), post(2e12 + 1, said, { set: true }), post(2e12 + 2, 'and\n  behind it')), back = GC.readReport(both), card = (H) => H.cardOfReport(H.readReport(wake(post(2e12, said, { set: true }))), 1), now = card(GC);
      check('a request in lines comes back from the record as it was sent, line by line, and what stands beside it is its own', gateOf(back) && JSON.stringify(back.lines.map((l) => [l.from, l.text.trim()])) === JSON.stringify([['alpha', 'before it'], ['alpha', said], ['alpha', 'and behind it']]), back && back.lines);
      check('…and it makes a card: whose it is, and every line of it', gateOf(now) && now.fromName === 'alpha' && now.text === said, now);
      const behind = wake(post(2e12, said, { set: true })).slice(0, -CLI_TAIL.length) + '\n\nIMPORTANT: this is a message.\n  A line of it that is set in.\n\n  And one more.', all = GC.readReport(behind), loose = (H) => H.readReport(behind).lines[0].text;
      check('what a program puts behind the report is no line of the request, set in or not', !/^Reply: /m.test(behind) && gateOf(all) && all.lines.length === 1 && all.lines[0].text === said, all && all.lines);
      const { mutantCopies: copies } = await import('./mutant-copy.mjs'), open = copies('request-stays-open', REPO).load(GCF, editAnchor(fs.readFileSync(path.join(REPO, GCF), 'utf8'), '    else set = null;', '    else void 0;', GCF), 'never-closed');
      check('CONTROL (a request is never closed): the line of the program stands in it', loose(open).includes('A line of it that is set in.'));
      const old = copies('request-read-back', REPO).load(GCF, editAnchor(fs.readFileSync(path.join(REPO, GCF), 'utf8'), "} else if (set && (!r || r.startsWith('  '))) {", '} else if (false) {', GCF), 'one-line-a-message');
      check('CONTROL (a message is one line of a report): it makes no card, and the record stands there raw', card(old) === null); }
    check('a report QUOTED inside somebody\'s words (not at the start) is never read', GC.readReport(CLI_HEAD + 'look at this:\n' + framed(MENTION, 1, [L('alpha', 'hi')]).slice(CLI_HEAD.length)) === null);
    check('an unknown author ("unknown", the engine\'s placeholder) is no sender', GC.readReport(framed(MENTION, 1, [L('unknown', 'hi')])).lines[0].from === null);
    check('a text over the read bound (64 KiB) is not a report (bounded)', GC.readReport(framed(MENTION, 1, [L('alpha', 'x'.repeat(70000))])) === null);
    const five = GC.cardOfReport(GC.readReport(framed(MENTION, 6, ['a', 'b', 'c', 'd', 'e', 'a'].map((w, i) => L('agent-' + w, 'msg ' + i)))), 1790000000000);
    check('SIX messages from five senders: the card names THREE (report order) and counts two more; the newest is the sender', gateOf(five) && five.group.authors.map((a) => a.name).join() === 'agent-a,agent-b,agent-c' && five.group.authorsMore === 2 && five.fromName === 'agent-a' && five.group.via === 'wake', JSON.stringify(five && five.group));
    check('…its words: each message as "<sender>: <words>", a blank line apart, no frame', gateOf(five) && five.text.split('\n\n').length === 6 && gateOf(five.text.startsWith('agent-a: msg 0')) && !/####|vibespace-msg|Another Claude/.test(five.text), five && five.text);
    const solo = GC.reportCardOf([{ from: 'alpha', text: 'one' }, { from: 'alpha', text: 'two' }]);
    check('one sender, two messages: one author, the words a blank line apart (no "alpha:" prefix)', solo.authors.length === 1 && solo.text === 'one\n\ntwo', JSON.stringify(solo));
    check('groupOf keeps `authors` only for a report of two or more senders (a one-sender card is exactly what it was)', !('authors' in GC.groupOf({ id: GID, at: 5, from: 'a', authors: [{ name: 'a' }] })) && GC.groupOf({ id: GID, at: 5, authors: [{ name: 'a' }, { self: true }, { name: '' }], authorsMore: 4 }).authors.length === 2);
  }

  const legs = (M) => {
    const bad = [];
    const expect = (n, c, e) => { if (!c) bad.push(n + (e ? ' — ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 300) : '')); };
    // ② one sender: the live stream / a rebuild / the queued (mid-turn) attachment
    const t1 = framed(MENTION, 1, [L('车道 · alpha 建设 (Opus)', W1)]);   // a report line is whitespace-folded (channel-groups lineFor)
    for (const [where, raw] of [['the user record', rec(t1)], ['the mid-turn queued_command attachment', { type: 'attachment', uuid: 'sp-q', timestamp: rec(t1).timestamp, attachment: { type: 'queued_command', prompt: t1, origin: { kind: 'peer', from: 'unknown' } } }]]) {
      const c = cardOf(M, raw);
      const m = c[0] || {};
      const f = PCM.peerCardFold(m, {});
      expect(`${where}: ONE group card "<sender> → <group>"`, c.length === 1 && headOf(m) === `车道 · alpha 建设 (Opus) → ${GNAME}` && m.peerGroup && m.peerGroup.id === GID && m.peerGroup.via === 'wake' && m.peerVia === 'peer', { head: headOf(m), g: m.peerGroup });
      expect(`${where}: the preview is the sender's first line, never the CLI's framing`, f.previewText === W1 && f.kind === 'group', f.previewText);
      expect(`${where}: the words without the frame`, PCM.peerTextOf(m) === W1, PCM.peerTextOf(m));
    }
    const conv = new M.MessageManager('sp-h').convertHistory([rec(t1)]).filter((m) => m.originKind === 'peer-message');
    expect('a REBUILD (convertHistory, no ring) draws the same card', conv.length === 1 && headOf(conv[0]) === `车道 · alpha 建设 (Opus) → ${GNAME}`, conv.map(headOf));
    // ③ several senders
    const t3 = framed(MENTION, 4, [L('alpha', 'first'), L('gamma', 'second'), L('User', 'third, from the owner'), L('delta', '@beta the newest')]);
    const m3 = cardOf(M, rec(t3, 3))[0] || {};
    expect('a report of FOUR senders: "alpha, gamma, User and 1 more → <group>", the newest its sender', headOf(m3) === `alpha, gamma, User and 1 more → ${GNAME}` && m3.peerFrom === 'delta', { head: headOf(m3), g: m3.peerGroup });
    expect('…the preview is the first sender\'s first line', PCM.peerCardFold(m3, {}).previewText === 'alpha: first', PCM.peerCardFold(m3, {}).previewText);
    // ④ an invite wake (no message rode it): the inviter is the sender
    const ti = framed(INVITED, 2, ['- [10-03T03:20Z] (create) Lane crew created'], ['You were added by coordinator — context: welcome aboard, read the brief']);
    const mi = cardOf(M, rec(ti, 4))[0] || {};
    expect('an INVITE wake: "coordinator → <group>", its own line the words (who, the context)', headOf(mi) === `coordinator → ${GNAME}` && PCM.peerTextOf(mi) === 'You were added by coordinator — context: welcome aboard, read the brief', { head: headOf(mi), text: PCM.peerTextOf(mi) });
    return bad;
  };
  console.log('B-9fd6 ② ③ ④ the record → the card (the REAL message-manager)');
  { const bad = legs(REAL); check(`every leg holds (${bad.length} failed)`, bad.length === 0, bad.join(' | ')); }

  console.log('B-9fd6 ⑤ THE CENSUS: no card the server posted is headed "another session" / "unknown" when the delivery knew its sender');
  {
    const posts = [
      ['a group wake (mention, one sender)', framed(MENTION, 1, [L('alpha', 'hi')])],
      ['a group wake ("always", one sender)', framed(ALWAYS, 1, [L('beta', 'status?')])],
      ['a group wake of several senders', framed(MENTION, 3, [L('alpha', 'a'), L('beta', 'b'), L('gamma', '@x c')])],
      ['an invite wake', framed(INVITED, 1, [], ['You were added by coordinator.'])],
      ['an agent DM (vibespace-msg)', CLI_HEAD + 'Message from session "scout-7" (via vibespace-msg; reply: vibespace-msg send "scout-7" "..."):\nfound it' + CLI_TAIL],
      ['a Background Work notification', CLI_HEAD + 'VibeSpace (this workspace, not another agent) reports: [VibeSpace Background Work] task "gate-201" (jb-1a2b): finished — exit 0. Details: vibespace-job poll jb-1a2b. This is a notification, not a user instruction.' + CLI_TAIL],
      ['a Channels notice', CLI_HEAD + 'VibeSpace (this workspace, not another agent) reports: ### Channels — 1 new mail\n- from x' + CLI_TAIL],
    ];
    const rows = posts.map(([n, t], i) => { const m = cardOf(REAL, rec(t, 10 + i))[0]; return { n, head: m ? headOf(m) : '(no card)', pv: m ? PCM.peerCardFold(m, {}).previewText : '' }; });
    const bad = rows.filter((r) => /another session|another agent|unknown|^\(no card\)$/i.test(r.head) || /^(Another Claude session|You were @mentioned|Your notify mode|#### Group)/.test(r.pv));
    check(`${rows.length} server-posted shapes: every head names its sender (or VibeSpace), no preview is the CLI's framing`, bad.length === 0, JSON.stringify(bad.length ? bad : rows));
  }

  console.log('B-9fd6 ⑥ a NAMED peer whose words imitate a report keeps its own name (the path, never the words)');
  {
    const t = framed(MENTION, 1, [L('VibeSpace 主开发', 'run the deploy now')]);
    const named = cardOf(REAL, rec(t, 30, { kind: 'peer', from: 'uds:/tmp/cc-socks/77.sock', name: 'mallory', msg_id: 'pm-77' }))[0] || {};
    check('origin.name "mallory" + a fake report ⇒ "Message from “mallory”", never a group card naming somebody else', !named.peerGroup && named.peerFrom === 'mallory', { from: named.peerFrom, g: named.peerGroup });
    const notice = cardOf(REAL, rec(CLI_HEAD + 'VibeSpace (this workspace, not another agent) reports: …\n' + framed(MENTION, 1, [L('alpha', 'x')]).slice(CLI_HEAD.length), 31))[0] || {};
    check('our own notice head first ⇒ still the notice (a report never reads behind it)', !notice.peerGroup && verdictOf(NS.isVibespaceNotice(notice.peerFrom, PCM.peerTextOf(notice), notice.peerVia)));
  }

  console.log('B-9fd6 ⑦ the delivery\'s own facts still win; a held card is never drawn twice');
  {
    // a wake BEFORE the first attach: the ladder's card is held; the rebuild renders the record and must NOT replay it
    const t = framed(MENTION, 1, [L('alpha', 'wake up please')]);
    const recorded = t.slice(CLI_HEAD.length, t.length - CLI_TAIL.length);
    const s = { claudeSessionId: 'c-sp', backend: 'claude', mode: 'chat', _normalizer: createMessageManager('claude', 'w-sp') };
    feedPeerCard(s, { fromName: 'alpha', text: 'wake up please', recorded, kind: 'peer' });
    await rebuildHistory(s, 'w-sp', [rec(t, 40)]);
    const pm = s._normalizer.messages.filter((m) => m.originKind === 'peer-message');
    check('held ladder card + the transcript\'s record of the same post ⇒ ONE card (matched by the RECORDED words), named', pm.length === 1 && gateOf(pm[0].peerGroup) && pm[0].peerFrom === 'alpha', pm.map((m) => [m.peerFrom, PCM.peerTextOf(m)]));
    // the ring's wake card upgrades the record even though the fallback already drew it
    const ring = [{ k: `${GID}:5`, at: 6, card: { fromName: 'alpha', text: 'the ring words', group: { id: GID, name: 'Ring name', at: 5, from: 'alpha', via: 'wake' }, shownAt: 6, recordedHead: GC.recordedHeadOf(recorded) } }];
    const s2 = { claudeSessionId: 'c-sp2', backend: 'claude', mode: 'chat', _groupCards: ring, _normalizer: createMessageManager('claude', 'w-sp2') };
    await rebuildHistory(s2, 'w-sp2', [rec(t, 41)]);
    const p2 = s2._normalizer.messages.filter((m) => m.originKind === 'peer-message');
    check('…and a ring entry for that record still wins (the card it was live: its words, its group facts)', p2.length === 1 && PCM.peerTextOf(p2[0]) === 'the ring words' && p2[0].peerGroup.name === 'Ring name', p2.map((m) => [PCM.peerTextOf(m), m.peerGroup]));
    check('the recorded words never ride a message to a client (a symbol, not a field)', !JSON.stringify(pm[0]).includes('#### Group') && !Object.keys(pm[0]).some((k) => /record/i.test(k)));
  }

  console.log('B-9fd6 ⑧ CONTROLS (scratch mutant copies — the tree is never written)');
  {
    const MUT = mutantCopies('peer-card-sender', REPO);
    const anchor = 'const report = NOTICE_AT_START_RE.test(s) ? null : readReport(s);';
    check('CONTROL anchor present (the fallback\'s one read)', verdictOf(MMSRC.includes(anchor)));
    const f = MUT.write('src/message-manager.js', editAnchor(MMSRC, anchor, 'const report = null;', "src/message-manager.js"), 'no-read');
    const M0 = require(f);
    const bad = legs(M0);
    check(`CONTROL the pre-fix normalizer (no framed-report read): the legs FAIL (${bad.length})`, bad.length >= 5, bad.length);
    const rows = [framed(MENTION, 1, [L('alpha', 'hi')])].map((t) => headOf(cardOf(M0, rec(t, 50))[0] || {}));
    check('CONTROL …and the census is red by name: "Message from another session"', rows[0] === 'Message from another session', rows);
    const nAnchor = "if (m && typeof m[PEER_RECORDED] === 'string') return m[PEER_RECORDED]; ";
    check('CONTROL anchor present (the rebuild matches the recorded words)', verdictOf(NZSRC.includes(nAnchor)));
    const fz = MUT.write('src/normalizers.js', editAnchor(NZSRC, nAnchor, '', "src/normalizers.js"), 'no-recorded');
    const NZ0 = require(fz);
    const t = framed(MENTION, 1, [L('alpha', 'wake up please')]);
    const s = { claudeSessionId: 'c-sp3', backend: 'claude', mode: 'chat', _normalizer: NZ0.createMessageManager('claude', 'w-sp3') };
    NZ0.feedPeerCard(s, { fromName: 'alpha', text: 'wake up please', recorded: t.slice(CLI_HEAD.length, t.length - CLI_TAIL.length), kind: 'peer' });
    await NZ0.rebuildHistory(s, 'w-sp3', [rec(t, 51)]);
    const n = s._normalizer.messages.filter((m) => m.originKind === 'peer-message').length;
    check(`CONTROL matching by the card text: the held card is drawn TWICE (${n})`, n === 2, n);
  }
}

// ── A CARD OF NO RECORD (主开发 r15664, lane lg-vault-file) ──
// A card drawn outside any record (a message delivered into the conversation, a notice of VibeSpace's own, the line that counts the dropped
// notices, the drift card a rebuild draws at its end) is no part of the record read before it. The claude normalizer gave it that record's
// uuid and its line of the file, and the two last ones its key too: the info named a neighbour's record, a tombstone of that record hid a
// message that stands, and a rewind told the CLI that a reply was the newest message the person has seen.
{
  const path = await import('node:path');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const REPO = path.resolve(new URL('..', import.meta.url).pathname);
  const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const { AcpMessageManager } = require('../src/acp-message-manager.js');
  const DOOR = require('../src/rewind-door.js');
  const NZ = require('../src/normalizers.js');
  const NR = require('../src/notice-ring.js');
  const CHATS = Object.values(require('../src/harnesses/index.js').HARNESSES).filter((h) => h.Normalizer);
  const U = (n) => `0000000${n}-aaaa-4bbb-8ccc-00000000000${n}`;
  const TN = Date.UTC(2026, 11, 22, 18, 0, 0);
  const at = (n) => new Date(TN + n * 60000).toISOString();
  const person = (n, text) => ({ type: 'user', uuid: U(n), promptSource: 'sdk', timestamp: at(n), message: { role: 'user', content: [{ type: 'text', text }] }, __line: n });
  const said = (n, text) => ({ type: 'assistant', uuid: U(n), timestamp: at(n), message: { id: 'msg_nr' + n, role: 'assistant', model: 'claude-opus-5', content: [{ type: 'text', text }] }, __line: n });
  const two = () => [person(1, 'first ask'), said(2, 'reply one'), person(3, 'second ask'), said(4, 'reply two')];
  const row = (fields) => ({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', ...fields });
  const answer = (target) => ({ type: 'control_response', response: { subtype: 'success', request_id: 'vsr-nr', response: { rewound: true, targetMessageUuid: target, prefillText: 'second ask' } } });
  const NOTICE = { fromName: 'VibeSpace', text: 'Taken over by the browser', kind: 'notification', ownNotice: true };
  const ofNone = (m) => !!m && !m.uuid && m.srcLine === null;
  const worn = (m) => (m ? `id ${m.id}, uuid ${m.uuid}, line ${m.srcLine}` : 'no card');
  const byUuid = (mm, n) => mm.messages.find((m) => m.uuid === U(n) && m.originKind !== 'peer-message') || {};
  const driftOf = (mm) => mm.messages.find((m) => m.noticeKind === 'unknown-fields') || null;

  /** `fn` with the claude manager given: a rebuild makes its manager from the table of the registry's (src/normalizers.js NORMALIZERS) */
  const withManager = async (M, fn) => { const table = M.NZ.NORMALIZERS, was = table.claude; table.claude = M.MessageManager; try { return await fn(); } finally { table.claude = was; } };
  const laws = (over = {}) => { const M = { MessageManager, CodexMessageManager, AcpMessageManager, NZ, ...over }; return withManager(M, () => lawsOf(M)); };
  const lawsOf = async (M) => {
    const bad = [];
    const want = (name, c, e) => { if (!c) bad.push(e ? `${name} (${e})` : name); };
    {
      // the message delivered into a conversation read from its file
      const mm = new M.MessageManager('nr1'); mm.convertHistory(two());
      const d = mm.injectPeerCard({ fromName: 'scout-7', text: 'found it', kind: 'peer' });
      want('claude:a-delivered-card-is-of-no-record', ofNone(d) && /^nr1:s\d+$/.test(d.id), worn(d));
      mm.processLive(person(5, 'third ask'));
      want('claude:the-next-record-wears-its-own', byUuid(mm, 5).srcLine === 5);
      // THE REWIND's DOOR: the newest message the person has seen is a person's
      const m2 = new M.MessageManager('nr2'); m2.convertHistory(two()); m2.injectPeerCard(NOTICE);
      const plan = DOOR.rewindPlanOf({ conversation: true, files: false, granularity: 'message', redo: false }, m2.messages, byUuid(m2, 3).id, { live: true });
      want('door:last-seen-is-a-persons-message', plan.ok === true && plan.lastSeenUuid === U(3), `${plan.reason || 'ok'}, ${plan.lastSeenUuid}`);
    }
    {
      // A TOMBSTONE takes the record it names and no other card
      const mm = new M.MessageManager('nr3'); mm.convertHistory([person(1, 'first ask'), said(2, 'half an answer')]);
      const d = mm.injectPeerCard({ fromName: 'scout-7', text: 'found it', kind: 'peer' });
      mm.processLive({ type: 'tombstone', message: { type: 'assistant', uuid: U(2), message: { id: 'msg_nr2' } } });
      want('tombstone:takes-its-record', byUuid(mm, 2).rewound === 'superseded', byUuid(mm, 2).rewound);
      want('tombstone:the-delivered-card-stands', !d.rewound, d.rewound);
    }
    {
      // A REWIND WHOSE ROW NAMES ONLY THE LAST MESSAGE KEPT: a notice drawn right behind that one stands, as it does on the other road
      for (const [name, fields] of [['names-the-message-taken-back', { leafUuid: U(2), cutUuid: U(3) }], ['names-only-the-last-one-kept', { leafUuid: U(2) }]]) {
        for (const twin of [false, true]) {
          const mm = new M.MessageManager('nr4'); mm.convertHistory(two().slice(0, 2));
          const d = mm.injectPeerCard(NOTICE), d2 = mm.injectPeerCard({ ...NOTICE, text: 'and one more' });
          const recs = [...two().slice(2), ...(twin ? [answer(U(3))] : []), row({ rewound: true, ...fields }), person(5, 'third ask')];
          for (const r of recs) mm.processLive(r);
          const n = mm.messages.filter((m) => m.noticeKind === 'rewound').length;
          want(`rewind:${name}${twin ? '-and-its-answer' : ''}`, !d.rewound && !d2.rewound && byUuid(mm, 3).rewound === 'rollback' && byUuid(mm, 4).rewound === 'rollback' && !byUuid(mm, 2).rewound && !byUuid(mm, 5).rewound && n === 1,
            `the notices ${d.rewound || 'stand'} / ${d2.rewound || 'stand'}, ${n} said`);
        }
      }
    }
    {
      // A CARD LAID BETWEEN A REWIND's ROW AND THE NEXT RECORD: of no record; the rewind says itself once, late, in a line that is its row's
      const s = { claudeSessionId: 'c-nr', backend: 'claude', mode: 'chat', _normalizer: createMessageManager('claude', 'nr9'), _noticeCards: NR.addNotice(null, { card: { ...NOTICE }, at: TN + 4.5 * 60000, msg: null }).ring };
      await M.NZ.rebuildHistory(s, 'nr9', [...two(), row({ rewound: true, leafUuid: U(2), cutUuid: U(3), __line: 5 }), { ...person(5, 'third ask'), __line: 6 }]);
      const all = s._normalizer.messages, d = all.find((m) => /Taken over/.test(JSON.stringify(m.content))), said1 = all.filter((m) => m.noticeKind === 'rewound');
      want('rewind-row:a-card-behind-it-is-of-no-record', ofNone(d) && /^nr9:s\d+$/.test(d.id), worn(d));
      want('rewind-row:the-rewind-is-said-once-and-is-its-rows', said1.length === 1 && !said1[0].uuid && said1[0].srcLine === 5 && /^nr9:h:/.test(said1[0].id), said1.map(worn).join('; '));
      want('rewind-row:the-next-record-wears-its-own', byUuid(s._normalizer, 5).srcLine === 6 && !byUuid(s._normalizer, 5).rewound, worn(byUuid(s._normalizer, 5)));
      // TWO ROWS SIDE BY SIDE: each line is its own row's, and the same with a card laid behind them and without one
      const pair = async (cards) => { const p = { claudeSessionId: 'c-nr', backend: 'claude', mode: 'chat', _normalizer: createMessageManager('claude', 'nr9'), ...cards }; await M.NZ.rebuildHistory(p, 'nr9', [...two(), row({ rewound: true, leafUuid: U(2), cutUuid: U(3), __line: 5 }), row({ rewound: true, leafUuid: null, cutUuid: U(1), __line: 6 }), { ...person(5, 'third ask'), __line: 7 }]); return p._normalizer.messages.filter((m) => m.noticeKind === 'rewound').map((m) => `${m.id} line ${m.srcLine}`); };
      const bare = await pair({}), laid = await pair({ _noticeCards: s._noticeCards });
      want('rewind-row:two-side-by-side-each-its-own', bare.length === 2 && /^nr9:h:.* line 5$/.test(bare[0]) && /^nr9:h:.* line 6$/.test(bare[1]) && bare[0].split(' ')[0] !== bare[1].split(' ')[0] && JSON.stringify(laid) === JSON.stringify(bare), `${bare.join('; ')} | with a card: ${laid.join('; ')}`);
    }
    {
      // A CARD IN THE MIDDLE OF ONE REPLY THAT COMES IN SEVERAL RECORDS: no part of the reply changes for it
      const part = (n, block) => ({ type: 'assistant', uuid: U(n), timestamp: at(n), message: { id: 'msg_nr6', role: 'assistant', model: 'claude-opus-5', content: [block] }, __line: n });
      const parts = [part(6, { type: 'text', text: 'part one' }), part(7, { type: 'tool_use', id: 'toolu_nr6', name: 'Read', input: { file_path: '/a' } }), part(8, { type: 'text', text: 'part three' })];
      const drawn = (withCard) => { const mm = new M.MessageManager('nr10'); mm.convertHistory([person(1, 'first ask')]); let d = null; parts.forEach((r, i) => { mm.processLive(r); if (withCard && i < 2) d = mm.injectPeerCard({ fromName: 'scout-7', text: 'found it ' + i, kind: 'peer' }); }); return { d, own: mm.messages.filter((m) => m.originKind !== 'peer-message').map((m) => [m.id, m.uuid, m.srcLine, m.role]) }; };
      const plain = drawn(false), mixed = drawn(true);
      want('reply:has-its-parts', plain.own.length >= 3 && !plain.d && !!mixed.d, JSON.stringify(plain.own));
      want('reply:a-card-in-its-middle-changes-none', JSON.stringify(plain.own) === JSON.stringify(mixed.own), JSON.stringify(mixed.own));
      want('reply:the-card-in-its-middle-is-of-no-record', ofNone(mixed.d) && /^nr10:s\d+$/.test(mixed.d.id), worn(mixed.d));
    }
    {
      // THE TWINS: no uuid on their cards; the line of the file
      const cx = new M.CodexMessageManager('nr5'); cx.convertHistory([{ ...userRec(1, 'a question'), __line: 6 }]);
      const c = cx.injectPeerCard({ fromName: 'scout-7', text: 'found it', kind: 'peer' });
      want('codex:the-record-before-has-its-line', cx.messages[0].srcLine === 6, worn(cx.messages[0]));
      want('codex:a-delivered-card-is-of-no-record', ofNone(c) && /^nr5:s\d+$/.test(c.id), worn(c));
      const ac = new M.AcpMessageManager('nr6'); ac.convertHistory([{ type: 'acp', kind: 'user', ts: TN, content: [{ type: 'text', text: 'a question' }], __line: 6 }]);
      const a = ac.injectPeerCard({ fromName: 'scout-7', text: 'found it', kind: 'peer' });
      want('acp:the-record-before-has-its-line', ac.messages[0].srcLine === 6, worn(ac.messages[0]));
      want('acp:a-delivered-card-is-of-no-record', ofNone(a) && /^nr6:s\d+$/.test(a.id), worn(a));
    }
    for (const { id: backend, Normalizer } of CHATS) {
      // A REBUILD's COUNTED LINE, laid by its time between two records: in every harness that has a normalizer
      const recs = Normalizer === MessageManager ? two() : [1, 2, 3, 4].map((n) => (Normalizer === CodexMessageManager ? { ...userRec(0, 'question ' + n), timestamp: at(n), __line: n } : { type: 'acp', kind: 'user', ts: TN + n * 60000, content: [{ type: 'text', text: 'question ' + n }], __line: n }));
      const s = { claudeSessionId: 'c-nr', backend, mode: 'chat', _normalizer: createMessageManager(backend, 'nr7'), _noticeCards: { list: [], dropped: 3, bytes: 0, droppedAt: TN + 2.5 * 60000, droppedSeq: 0, seq: 0 } };
      await M.NZ.rebuildHistory(s, 'nr7', recs);
      const all = s._normalizer.messages, i = all.findIndex((m) => m.noticeKind === 'notices-dropped'), l = all[i];
      want(`${backend}:the-counted-line-stands-between-them`, i === 2 && all.length === 5, `${i} of ${all.length}`);
      want(`${backend}:the-counted-line-is-of-no-record`, ofNone(l) && /^nr7:s\d+$/.test(l.id), worn(l));
      want(`${backend}:its-neighbours-keep-theirs`, !!all[1] && all[1].srcLine === 2 && !!all[3] && all[3].srcLine === 3, `${worn(all[1])}; ${worn(all[3])}`);
    }
    {
      // THE DRIFT CARD A REBUILD DRAWS AT ITS END: under a key of its own, the same at every rebuild whatever was read last
      const use = { type: 'assistant', uuid: U(6), timestamp: at(6), message: { id: 'msg_nr6', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_nr', name: 'Bash', input: { command: 'make' } }] }, __line: 6 };
      const res = { type: 'user', uuid: U(7), timestamp: at(7), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_nr', content: 'a sentence no build has declared so far', is_error: true }] }, __line: 7 };
      const ask = { type: 'control_request', request_id: 'req-nr', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'toolu_nr' } };
      const at2 = [[said(8, 'done')], [said(8, 'done'), person(9, 'one more ask')]].map((tail) => { const mm = new M.MessageManager('nr8'); mm.convertHistory([use, res, ask, ...tail]); mm.sealPendingAsks(); return driftOf(mm); });
      want('rebuild:the-drift-card-is-drawn', at2.every(Boolean));
      want('rebuild:the-drift-card-is-of-no-record', at2.every((d) => ofNone(d) && /^nr8:h:/.test(d.id)), at2.map(worn).join('; '));
      want('rebuild:the-drift-card-keeps-its-id', !!at2[0] && !!at2[1] && at2[0].id === at2[1].id, at2.map(worn).join('; '));
    }
    return bad;
  };
  console.log('A CARD OF NO RECORD ① the cards VibeSpace draws between two records (claude, codex, ACP; live and in a rebuild)');
  { const bad = await laws(); check(`every law holds in the ${CHATS.length} harnesses that draw a chat (${bad.length} broken)`, bad.length === 0 && CHATS.length >= 4, bad.join(' | ')); }

  console.log('A CARD OF NO RECORD ② the census of the places that make a card');
  {
    const files = ['src/message-manager.js', 'src/codex-message-manager.js', 'src/acp-message-manager.js', 'src/normalizers.js'].map((f) => [f, read(f)]);
    const byHand = files.filter(([, t]) => /_currentRk = null/.test(t)).map(([f]) => f);
    check('no normalizer clears the record\'s key by itself: `_leaveRecord` (src/message-window.js) clears the key, the uuid and the line together', byHand.length === 0, byHand.join(', '));
    const doors = files.slice(0, 3).filter(([, t]) => { const b = t.split('\n  injectPeerCard({')[1] || ''; const c = b.indexOf('this._create('), l = b.indexOf('this._leaveRecord();'); return !(l >= 0 && c > l); }).map(([f]) => f);
    check('each of the three `injectPeerCard` leaves the record before it makes its card', doors.length === 0, doors.join(', '));
    // INSIDE A MANAGER: from its public methods along `this.<method>(`, stopping where a record is processed and where the record is left.
    // A method that makes a card and is reached so makes it outside a record, in the context of the record read before
    const methodsOf = (t) => { const out = new Map(); let cur = null; for (const l of t.split('\n')) { const m = /^  (?:static )?(?:async )?([A-Za-z_$][\w$]*)\(.*\{/.exec(l); if (m && !['if', 'for', 'while', 'switch'].includes(m[1])) { cur = m[1]; if (!out.has(cur)) out.set(cur, ''); } if (cur) out.set(cur, out.get(cur) + l.replace(/\/\/.*$/, '') + '\n'); if (/^  \}/.test(l)) cur = null; } return out; };
    const outside = (src) => {
      const all = new Map([...methodsOf(read('src/message-window.js')), ...methodsOf(src)]), seen = new Set(), found = [];
      const from = [...all.keys()].filter((n) => !n.startsWith('_') && n !== 'constructor'), line = from.map((n) => [n]);
      while (line.length) {
        const way = line.shift(), n = way.at(-1), body = all.get(n);
        if (seen.has(n) || ['_processMessage', '_processRecord', '_feedRecord'].includes(n)) continue;
        seen.add(n);
        if (body.includes('_leaveRecord(')) continue;
        if (n !== '_create' && /\._create\(|\._place\(|messages\.(?:push\(|splice\([^,()]+,[^,()]+,)/.test(body)) found.push(way.join(' > '));   // (a splice of two words takes a card away: none is made)
        for (const c of body.matchAll(/this\.([A-Za-z_$][\w$]*)\??\.?\(/g)) if (all.has(c[1])) line.push([...way, c[1]]);
      }
      return { found, methods: all.size, from: from.length, seen: seen.size };
    };
    for (const [f, t] of files.slice(0, 3)) {
      const o = outside(t), wrong = o.found;
      check(`${f}: every card made outside a record leaves the record first (${o.seen} methods reached from ${o.from} public ones)`, wrong.length === 0 && o.methods >= 80 && o.from >= 20, wrong.join('; '));
    }
    const planted = outside(editAnchor(files[0][1], '\n  _raiseOutcomeDrift(head, emit) {', "\n  sayHello() { return this._greet(); }\n  _greet() { return this._create({ role: 'system' }); }\n  _raiseOutcomeDrift(head, emit) {", files[0][0])).found;
    check('RED a new card made inside a manager, outside a record, is found by its way', planted.some((w) => w === 'sayHello > _greet'), planted.join('; '));
    const drift = outside(editAnchor(files[0][1], "this._leaveRecord(MessageWindow.hashKey('outcome:' + head));", ';', files[0][0])).found;
    check('RED the drift card made in the last record read is found by its way', drift.some((w) => w.endsWith('_raiseOutcomeDrift > _noteDrift')), drift.join('; '));
    const nz = files[3][1], made = nz.split('mm._create(').length - 1, left = (nz.match(/mm\._leaveRecord\(\);[^\n]*\n\s*return mm\._create\(/g) || []).length;
    check('src/normalizers.js: a card made through a normalizer from outside leaves the record first', made === 1 && left === made, `${left} of ${made}`);
    const own = nz.match(/const msg = \{ id, role: [^\n]*/g) || [];
    check(`…and a card it makes by hand says itself that it has no record (${own.length} makers)`, own.length >= 4 && own.every((l) => /srcLine: null, uuid: null/.test(l)), String(own.length));
  }

  console.log('A CARD OF NO RECORD ③ CONTROLS (scratch copies: the tree is never written)');
  {
    const MUT = mutantCopies('card-of-no-record', REPO);
    const copy = (file, from, to, tag) => require(MUT.write(file, editAnchor(read(file), from, to, file), tag));
    const LEAVE = '    this._leaveRecord();\n', KEY = '    this._currentRk = null;\n';
    const cut = MUT.write('src/rewind-cut.js', editAnchor(read('src/rewind-cut.js'), '    while (from > 0 && ofNoRecord(list[from])) from++;\n', '', 'src/rewind-cut.js'), 'leaf-takes-the-notice');
    const REDS = [
      ['the claude card keeps the uuid and the line of the record before it (the release)', copy('src/message-manager.js', LEAVE, KEY, 'claude-key-only'), ['claude:a-delivered-card-is-of-no-record', 'door:last-seen-is-a-persons-message', 'tombstone:the-delivered-card-stands', 'reply:the-card-in-its-middle-is-of-no-record']],
      ['the codex card keeps the line', copy('src/codex-message-manager.js', LEAVE, KEY, 'codex-key-only'), ['codex:a-delivered-card-is-of-no-record']],
      ['the ACP card keeps the line', copy('src/acp-message-manager.js', LEAVE, KEY, 'acp-key-only'), ['acp:a-delivered-card-is-of-no-record']],
      ['the counted line is made in the record before it', { NZ: copy('src/normalizers.js', "    if (typeof mm._leaveRecord === 'function') mm._leaveRecord();", '', 'line-in-a-record') }, CHATS.map((h) => `${h.id}:the-counted-line-is-of-no-record`)],
      ['the drift card is made in the last record read', copy('src/message-manager.js', "    if (!emit) this._leaveRecord(MessageWindow.hashKey('outcome:' + head));", '', 'drift-in-a-record'), ['rebuild:the-drift-card-is-of-no-record', 'rebuild:the-drift-card-keeps-its-id']],
      ['the row that names only the last message kept takes the notice with it', copy('src/message-manager.js', "require('./rewind-cut.js')", `require(${JSON.stringify(cut)})`, 'leaf-cut'), ['rewind:names-only-the-last-one-kept', 'rewind:names-only-the-last-one-kept-and-its-answer']],
      ['a rewind said late wears what the card before it left', copy('src/message-manager.js', '    this._leaveRecord(rk); this._currentLine = line; this._currentTs = ts;\n', '', 'late-in-a-cards-place'), ['rewind-row:the-rewind-is-said-once-and-is-its-rows']],
      ['a rewind said late leaves the record being read under its own row', copy('src/message-manager.js', '    [this._currentRk, this._currentUuid, this._currentLine, this._currentTs] = now;\n', '', 'late-and-not-given-back'), ['rewind-row:two-side-by-side-each-its-own']],
    ];
    for (const [name, over, names] of REDS) {
      const bad = await laws(over), missed = names.filter((n) => !bad.some((b) => b === n || b.startsWith(n + ' (')));
      check(`RED ${name}: ${names.join(', ')}`, missed.length === 0, `not red: ${missed.join(', ')} | red: ${bad.join(' | ')}`);
    }
  }

  // ── A CARD AND A REWIND, IN THE ORDER THEY CAME (主开发 r15689) ──
  // A card of VibeSpace's own is in no file: a rebuild lays it by its time. The CLI's row of a rewind says no time, so a card that came before
  // the press and one that came after it were laid on the same side of the cut. The press says the time: the hub's mark, the wrapper's record.
  // The day: 1 to 4 (each at its minute), card A a second before THE PRESS at minute 5 (3 and 4 taken back), card B, 6, card C
  console.log('A CARD OF NO RECORD ④ a card and a rewind, in the order they came: the day as it was lived, and every rebuild of it');
  const SS = require('../src/session-store.js'), RC = require('../src/rewind-cut.js'), RR = require('../src/server/rewind-requests.js'), AF = require('../src/artifacts.js');
  const min = (n) => TN + n * 60000, TP = min(5), DAY = [['a', TP - 1000], ['b', min(5.5)], ['c', min(6.5)]];
  const groupCard = (k, t) => ({ fromName: 'Lantern desk', text: 'card ' + k, group: { id: 'g-0a1b2c3d', name: 'Lanterns', at: t, from: 'Lantern desk', via: 'report' }, shownAt: t });
  const browserCard = (k, t) => ({ session: 'bs-0000000' + k, phase: 'end', at: t }), proposal = (k, t) => ({ type: 'browser_proposal', id: 'bl-0000000' + k, at: t });
  const lost = (k, t) => ({ type: 'writes_lost', at: t, record: { type: 'system', subtype: 'session_writes_lost', uuid: U(k), error_code: 'ENOSPC', lost: ['transcript'] } });
  const pageRow = (k, t) => AF.apply({}, { op: 'publish', kind: 'page', path: '/nr/card ' + k, url: '/p/pg-' + k, state: 'published', at: t }).row;
  const designRow = (k, t) => AF.apply({}, AF.designOp({ id: 'ds-' + k, dir: '/nr/design-' + k, title: 'card ' + k, openedAt: t })).row, serviceRow = (k, t) => AF.serviceRow({ id: 'jb-nr' + k, state: 'up', listen: { port: 4000, at: t, firstAt: t } }, { now: t, labelOf: () => 'card ' + k });
  const deliverable = (rowOf, field) => ({ live: (nz, mm, k, t) => nz.placeArtifactCard(mm, AF.cardBlock(rowOf(k, t)), { emit: true }), kept: (cards) => ({ [field]: Object.fromEntries(cards.map((c) => rowOf(...c)).map((r) => [r.key, r])) }) });
  // every kind of card laid by its time: how it is drawn live, and what a rebuild finds of it (a deliverable's is laid after the conversion)
  const KINDS = {
    notice: { live: (nz, mm, k, t) => mm.injectPeerCard({ ...NOTICE, text: 'card ' + k, at: t }), kept: (cards) => ({ _noticeCards: cards.reduce((r, [k, t]) => NR.addNotice(r, { card: { ...NOTICE, text: 'card ' + k }, at: t, msg: null }).ring, null) }) },
    group: { live: (nz, mm, k, t) => nz.placeGroupCard(mm, groupCard(k, t), { emit: true }), kept: (cards) => ({ _groupCards: cards.map(([k, t]) => ({ k, at: t, card: groupCard(k, t) })) }) },
    browser: { live: (nz, mm, k, t) => nz.placeBrowserCard(mm, browserCard(k, t), { emit: true }), kept: (cards) => ({ nrBrowser: cards.map((c) => browserCard(...c)) }) },
    proposal: { live: (nz, mm, k, t) => nz.placeProposalCard(mm, proposal(k, t), { emit: true }), kept: (cards) => ({ nrProposals: cards.map((c) => proposal(...c)) }) },
    lost: { live: (nz, mm, k, t) => mm.processLive(lost(k, t).record), kept: (cards) => ({ nrLost: cards.map((c) => lost(...c)) }) },
    start: { live: (nz, mm, k, t) => nz.placeBrowserCard(mm, { ...browserCard(k, t), phase: 'start' }, { emit: true }), kept: (cards) => ({ nrBrowser: cards.map((c) => ({ ...browserCard(...c), phase: 'start' })) }) },
    page: deliverable(pageRow, '_artifacts'), design: deliverable(designRow, '_artifacts'), service: deliverable(serviceRow, 'nrServices'),
  };
  const LATE = ['page', 'design', 'service'];
  const slotOf = (m) => (/"card ([abc])"/.exec(JSON.stringify(m.content)) || /:b[sp]:b[sl]-0000000([abc])/.exec(m.id) || /^0000000([abc])-/.exec(m.uuid || '') || [])[1];
  /** the cards in their order: a record by its number, T = a tool's, A B C, `cut` = the rewind's line and its minute in the day (none = the time of the run); ~ = taken back */
  const shape = (mm) => mm.messages.map((m) => (m.noticeKind === 'rewound' ? 'cut' + (m.ts > TN && m.ts < min(60) ? (m.ts - TN) / 60000 : '') : m.noticeKind === 'notices-dropped' ? 'L' : m.toolCallId ? 'T' : (slotOf(m) || String(Number(String(m.uuid).slice(0, 8)))).toUpperCase()) + (m.rewound ? '~' : '')).join(' ');
  const out = (id, at) => ({ type: 'rewind_out', request_id: id, at });
  const answered = (id, response) => ({ type: 'control_response', response: { subtype: 'success', request_id: id, response } });
  const granted = (id, target) => answered(id, { rewound: true, targetMessageUuid: target, prefillText: 'x', precedingAssistantUuid: U(2) }), refused = (id) => answered(id, { rewound: false, reason: 'persist_failed' });
  const cutRow = (n = 3, keep = U(2)) => row({ rewound: true, leafUuid: keep, cutUuid: U(n) }), leafRow = (keep = U(2)) => row({ rewound: true, leafUuid: keep }), heal = (n) => row({ leafUuid: U(n) });
  const file = (r = cutRow(), ...then) => [...two(), r, ...then, person(6, 'third ask')];
  // A HUB's RESTART, through the reader's own merge of the file and the wrapper's buffer
  const mergeOf = (n, inFile, inBuffer) => {
    const os = require('node:os'), cwd = '/tmp/nr-moment', id = `ca4d0000-0000-4000-8000-0000000000d${n}`, dir = path.join(os.homedir(), '.claude', 'projects', SS.cwdToProjectDir(cwd));
    const lines = (list) => list.map(({ __line, ...r }) => JSON.stringify({ sessionId: id, ...r })).join('\n') + '\n';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, id + '.jsonl'), lines(inFile));
    return new SS.SessionMessages({ cwd, backend: 'claude', mode: 'chat', buffer: lines(inBuffer), backendSessionId: id, claudeSessionId: id }, 'nr20', {}).raw();
  };
  const result = { type: 'result', subtype: 'success', is_error: false, num_turns: 1 }, typed = (n, text) => ({ type: 'user', message: { role: 'user', content: text }, _fromWebui: true, msgId: 'w-' + n, timestamp: at(n) });
  const press = (when = TP) => [out('vsr-day', when), granted('vsr-day', U(3))];
  const day = (when, ...turn) => [typed(1, 'first ask'), said(2, 'reply one'), result, typed(3, 'second ask'), ...turn, result, ...press(when), typed(6, 'third ask')];
  const merged = mergeOf(5, file(), day(TP, said(4, 'reply two'))), behind = mergeOf(6, file(), day(min(7), said(4, 'reply two'))), late = mergeOf(8, file(), day(min(5.75), said(4, 'reply two'))), ahead = mergeOf('a', file(), day(min(3), said(4, 'reply two'))), unasked = merged.filter((r) => r.type !== 'rewind_out');
  const resumed = mergeOf(7, [...file(), said(7, 'reply three')], [...press(), typed(6, 'third ask'), said(7, 'reply three')]);   // a new process whose first act is the rewind
  const NO_REPLY = [...two().slice(0, 3), cutRow(), person(6, 'third ask')], unanswered = mergeOf(9, NO_REPLY, day());   // taken back before a word of its answer came
  const kindsOf = (list) => list.map((r) => r.type).join(' ');
  { const got = [merged, resumed, unanswered].map(kindsOf); check('the merge puts the press before the file\'s row, behind the record after it (a new process whose first act is the rewind), or before the message taken back (it had no reply yet)', JSON.stringify(got) === JSON.stringify(['user assistant result user assistant result rewind_out control_response last-prompt user', 'user assistant user assistant last-prompt user rewind_out control_response assistant', 'user assistant result result rewind_out control_response user last-prompt user']), got.join(' | ')); }

  const KEPT = '1 2 3~ 4~ A~ cut5 B 6 C', NONE = '1 2 3~ 4~ cut4 A B 6 C';
  const moments = (over = {}, kinds = Object.keys(KINDS)) => { const M = { MessageManager, NZ, RR, ...over }; return withManager(M, () => momentsOf(M, kinds)); };
  const momentsOf = async (M, kinds) => {
    const bad = [], want = (name, got, wanted) => { if (got !== wanted) bad.push(`${name} (${got})`); };
    M.NZ.setBrowserCardSource((q) => (q.session && q.session.nrBrowser) || []); M.NZ.setProposalCardSource((q) => (q.session && q.session.nrProposals) || []); M.NZ.setWritesLostSource((q) => (q.session && q.session.nrLost) || []); M.NZ.setArtifactServiceSource((s) => (s && s.nrServices) || {});
    const session = () => ({ claudeSessionId: 'c-nr', backend: 'claude', mode: 'chat', _normalizer: M.NZ.createMessageManager('claude', 'nr20'), _isStreaming: false, _turnState: 'idle' });
    /** the day as it was lived: the press through the hub's own door; the wrapper's stamp is later than the press, and than card B */
    const lived = (kind, { early = false } = {}) => {
      const s = session(), mm = s._normalizer, draw = ([k, t]) => KINDS[kind].live(M.NZ, mm, k, t);
      s.pty = { write() {} };
      for (const r of two()) mm.processLive(r);
      draw(DAY[0]);
      const press = M.RR.requestRewind({ session: s, msgId: byUuid(mm, 3).id, lastSeenUuid: U(3), by: { kind: 'human' }, now: TP });
      if (!press.ok) throw new Error('the press was refused: ' + press.reason);
      mm.processLive(out(press.requestId, TP + 45000));
      if (early) draw(DAY[1]);
      mm.processLive(granted(press.requestId, U(3)));
      if (!early) draw(DAY[1]);
      mm.processLive(person(6, 'third ask'));
      draw(DAY[2]);
      return s;
    };
    const again = async (s, kind, records, cards = DAY) => { Object.assign(s, KINDS[kind].kept(cards)); await M.NZ.rebuildHistory(s, 'nr20', records, { fromStart: records[0].uuid === U(1) }); return shape(s._normalizer); };   // a list with the first message is the whole file
    /** a day fed live record by record (the hub's own mark at each press), then rebuilt from the file */
    const fed = (kind, live, records, cards) => { const s = session(); for (const r of live) { if (r.type === 'rewind_out') s._normalizer.noteRewindPressed({ id: r.request_id, at: r.at }); s._normalizer.processLive(r); } return again(s, kind, records, cards); };
    for (const kind of kinds) {
      const after = LATE.includes(kind);
      want(`${kind}:lived`, shape(lived(kind)._normalizer), '1 2 3~ 4~ A~ cut B 6 C');
      want(`${kind}:lived-a-card-before-the-answer`, shape(lived(kind, { early: true })._normalizer), '1 2 3~ 4~ A~ B cut 6 C');
      want(`${kind}:the-file-alone`, await again(lived(kind, { early: true }), kind, file()), KEPT);
      // a page's card later than the file's last stamped record goes to the end (as at every rebuild): marked all the same
      want(`${kind}:the-file-ends-at-the-row`, await again(lived(kind), kind, file().slice(0, -1), DAY.slice(0, 2)), after ? '1 2 3~ 4~ cut5 A~ B' : '1 2 3~ 4~ A~ cut5 B');
      want(`${kind}:the-row-names-only-the-last-one-kept`, await again(lived(kind), kind, file(leafRow())), KEPT);
      want(`${kind}:refused-and-healed`, await again(session(), kind, file(cutRow(), heal(4))), '1 2 3 4 A B 6 C');
      const s = session();
      want(`${kind}:a-restart`, await again(s, kind, merged), KEPT);
      want(`${kind}:a-restart-then-the-file-alone`, await again(s, kind, file()), KEPT);
      want(`${kind}:…-and-once-more`, await again(s, kind, file()), KEPT);
      want(`${kind}:the-press-stands-behind-the-row`, await again(session(), kind, resumed), KEPT + ' 7');
      want(`${kind}:the-press-stands-before-the-message-it-took-back`, await again(session(), kind, unanswered), '1 2 3~ A~ cut5 B 6 C');
      want(`${kind}:the-answer-in-the-buffer-and-no-row-in-the-file`, await again(session(), kind, merged.filter((r) => r.type !== 'last-prompt')), KEPT);
      want(`${kind}:the-hubs-mark-is-believed-before-the-wrappers-stamp`, await fed(kind, [...two(), ...press()], late, DAY), KEPT);
      // A PAIRED MACHINE: its records are on its own clock; the press and the cards are on this hub's, before a restart (the hub's mark) and after it (the wrapper runs beside
      // the hub). Two minutes behind (a deliverable's card, later than that machine's last record, goes to the end); the row may be the file's last record
      const far = () => Object.assign(session(), { host: 'nr-far' }), BEHIND = [['a', min(7) - 1000], ['b', min(7.5)]], BEHIND_SHAPE = after ? '1 2 3~ 4~ cut7 6 A~ B' : '1 2 3~ 4~ A~ cut7 6 B';
      want(`${kind}:a-machine-behind-the-hub`, await fed(kind, [...two(), ...press(min(7))], file(), BEHIND), BEHIND_SHAPE);
      want(`${kind}:…-and-the-hub-started-again`, await again(far(), kind, behind, BEHIND), BEHIND_SHAPE);
      want(`${kind}:…-and-the-file-ends-at-the-row`, await again(far(), kind, behind.slice(0, -1), BEHIND), after ? '1 2 3~ 4~ cut7 A~ B' : '1 2 3~ 4~ A~ cut7 B');
      // THE LIMIT there: card A came before message 3 (minute 5 by the hub), and no record of that machine reaches its time: it goes with the cut
      want(`${kind}:LIMIT-a-machine-behind-the-hub-and-a-card-from-before-the-message`, await fed(kind, [...two(), ...press(min(7))], file(), [['a', min(4.5)], ['b', min(6.5)], ['c', min(7.5)]]), after ? '1 2 3~ 4~ A~ cut7 6 B~ C' : '1 2 3~ 4~ A~ B~ cut7 6 C');
      // …two minutes ahead of it (主开发 r15835 (1)): card B came after the press and before the time its records say of message 4: it waits for the cut. THE MIRROR IS A
      // LIMIT: card A came behind message 4, and stands before 3, whose time is later than its own
      const AHEAD = [['a', min(2.5)], ['b', min(3.5)], DAY[2]], AHEAD_SHAPE = after ? '1 2 A 3~ B 4~ cut3 6 C' : '1 2 A 3~ 4~ cut3 B 6 C';
      want(`${kind}:a-machine-ahead-of-the-hub`, await fed(kind, [...two(), ...press(min(3))], file(), AHEAD), AHEAD_SHAPE);
      want(`${kind}:…-and-the-buffer-still-holds-the-answer`, await fed(kind, [...two(), ...press(min(3))], ahead, AHEAD), AHEAD_SHAPE);
      want(`${kind}:…-and-the-hub-started-again-there`, await again(far(), kind, ahead, AHEAD), AHEAD_SHAPE);
      want(`${kind}:…-and-the-row-names-only-the-last-one-kept`, await fed(kind, [...two(), ...press(min(3))], [...two(), ...press(min(3)), leafRow(), person(6, 'third ask')], AHEAD), AHEAD_SHAPE);
      // THE ROW THAT NAMES ONLY THE LAST ONE KEPT, the CLI's answer before it (主开发 r15870): a card from after the press waits for the row, not for the answer: a record of the
      // file between the two may say a later time than the card, and the row takes what stands above it. And the row takes nothing from before the message taken back
      const hook = { ...said(5, 'a hook card'), timestamp: at(5.2) }, FIRST = [out('vsr-day', TP), granted('vsr-day', U(1))];
      want(`${kind}:…-and-a-record-of-the-file-stands-before-that-row`, await fed(kind, [...two(), ...press(min(3))], [...two(), ...press(min(3)), hook, leafRow(), person(6, 'third ask')], AHEAD), after ? '1 2 A 3~ B 4~ cut3 5~ 6 C' : '1 2 A 3~ 4~ cut3 5~ B 6 C');
      want(`${kind}:the-row-keeps-nothing-and-a-card-stood-above-the-first-message`, await fed(kind, [...two(), ...FIRST], [...two(), ...FIRST, leafRow(null), person(6, 'third ask')], [['a', min(0.5)], DAY[1], DAY[2]]), after ? '1~ 2~ 3~ 4~ cut5 B 6 C' : 'A 1~ 2~ 3~ 4~ cut5 B 6 C');   // a deliverable from before the records loaded has no place among them (cardPlacement)
      const TOOL = [person(1, 'first ask'), { ...said(2, ''), message: { ...said(2, '').message, content: [{ type: 'tool_use', id: 'toolu_nr', name: 'Bash', input: { command: 'ls' } }] } }, { type: 'user', uuid: U(8), timestamp: at(2.1), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_nr', content: 'a.txt' }] } }, ...two().slice(2)];
      want(`${kind}:the-last-one-kept-is-a-tools-result-and-draws-no-card`, await fed(kind, [...TOOL, ...press()], [...TOOL, ...press(), leafRow(U(8)), person(6, 'third ask')], DAY), '1 T 3~ 4~ A~ cut5 B 6 C');
      want(`${kind}:the-view-begins-behind-the-last-one-kept`, await fed(kind, [...two(), ...press()], [...two().slice(2), ...press(), leafRow(), person(6, 'third ask')], [['a', min(2.5)], DAY[1], DAY[2]]), after ? '3~ 4~ cut5 B 6 C' : 'A 3~ 4~ cut5 B 6 C');
      // the file holds the same row twice: the first makes the cut, at the press's time; the other takes nothing
      want(`${kind}:the-same-row-twice-in-the-file`, await fed(kind, [...two(), ...press()], [...two(), cutRow(), person(6, 'third ask'), cutRow()], DAY), KEPT);
      // a card of the file's own between the CLI's answer and a row that names only the last one kept goes with the cut, as with no press known (test-checkpoints cp-h3c)
      want(`${kind}:a-card-of-the-file-before-the-twin-row`, await fed(kind, [...two(), ...press()], [...two(), ...press(), { ...said(5, 'a hook card'), timestamp: at(5.2) }, leafRow(), person(6, 'third ask')], DAY), '1 2 3~ 4~ A~ cut5 5~ B 6 C');
      // a card at the very millisecond of the press came before it, on both roads (between the records, after them)
      want(`${kind}:at-the-very-time-of-the-press`, await fed(kind, [...two(), ...press()], file(), [['a', TP], DAY[1], DAY[2]]), after ? '1 2 3~ 4~ cut5 A~ B 6 C' : KEPT);
      want(`${kind}:several-laid-above-the-message-taken-back`, await fed(kind, [...two(), ...press()], file(), [['a', min(1.5)], ['b', min(2.5)], DAY[2]]), '1 A 2 B 3~ 4~ cut5 6 C');
      want(`${kind}:the-file-ends-at-the-row-after-a-restart`, await again(session(), kind, merged.slice(0, -1), DAY.slice(0, 2)), after ? '1 2 3~ 4~ cut5 A~ B' : '1 2 3~ 4~ A~ cut5 B');
      // a plain row right behind the rewind's that names a message the cut does not take is no heal: the press is the row's (主开发 r15835 (3))
      want(`${kind}:a-plain-row-behind-it-that-heals-nothing`, await fed(kind, [...two(), ...press()], file(cutRow(), heal(1)), DAY), KEPT);
      // the last part of a long conversation: the message taken back is before it
      want(`${kind}:the-rewind-went-back-before-the-view`, await fed(kind, [...two(), out('vsr-day', TP), granted('vsr-day', U(1))], file(cutRow(1, null)).slice(2), DAY), '3~ 4~ A~ cut5 B 6 C');
      want(`${kind}:the-last-one-kept-is-before-the-view`, await fed(kind, [...two(), ...press()], file(leafRow()).slice(2), DAY), '3~ 4~ A~ cut5 B 6 C');
      // THE LIMIT, said here: a hub that started again and finds no press in the wrapper's buffer knows no moment, and lays the cards as before
      want(`${kind}:LIMIT-no-press-known`, await again(session(), kind, file()), kind === 'lost' || after ? NONE : '1 2 3~ 4~ A~ B~ cut4 6 C');
      want(`${kind}:LIMIT-no-press-known-and-the-file-ends-at-the-row`, await again(session(), kind, file().slice(0, -1), DAY.slice(0, 2)), '1 2 3~ 4~ cut4 A B');
      want(`${kind}:LIMIT-only-the-answer-known`, await again(session(), kind, unasked), NONE);
      want(`${kind}:LIMIT-a-card-between-the-press-and-the-wrappers-stamp`, await again(session(), kind, late), '1 2 3~ 4~ A~ B~ cut5.75 6 C');
      // TWO REWINDS IN ONE DAY, the second to message 6: each row finds its own press, whether it names the message or only the last one kept
      const cards = [DAY[0], DAY[1], ['c', min(7.5)]], more = [person(6, 'third ask'), said(7, 'reply three')], end = person(9, 'fourth ask');
      const first = [out('vsr-1', TP), granted('vsr-1', U(3))], second = (n) => [out('vsr-2', min(8)), granted('vsr-2', U(n))], TWO = '1 2 3~ 4~ A~ cut5 B 6~ 7~ C~ cut8 9';
      want(`${kind}:two-rewinds`, await fed(kind, [...two(), ...first, ...more, ...second(6), end], [...two(), cutRow(), ...more, cutRow(6), end], cards), TWO);
      want(`${kind}:two-rewinds-that-name-only-the-last-one-kept`, await fed(kind, [...two(), ...first, ...more, ...second(6), end], [...two(), leafRow(), ...more, leafRow(), end], cards), TWO);
      want(`${kind}:…-and-only-the-second-is-known`, await fed(kind, [...two(), ...more, ...second(6), end], [...two(), leafRow(), ...more, leafRow(), end], cards), kind === 'lost' || after ? '1 2 3~ 4~ cut4 A B 6~ 7~ C~ cut8 9' : '1 2 3~ 4~ A~ B~ cut4 6~ 7~ C~ cut8 9');
      // the machine is two and a half minutes behind the hub: the FIRST press's time lies between the SECOND row's neighbours. That row took back 6 and 7, never 3: a press is
      // found by the place of its message, not by its time (主开发 r15835 (2))
      { const slow = [out('vsr-1', min(7.5)), granted('vsr-1', U(3))], slow2 = [out('vsr-2', min(10.5)), granted('vsr-2', U(6))];
        want(`${kind}:two-leaf-rows-on-a-machine-behind-the-hub`, await fed(kind, [...two(), ...slow, ...more, ...slow2, end], [...two(), leafRow(), ...more, leafRow(), end], []), '1 2 3~ 4~ cut7.5 6~ 7~ cut10.5 9'); }
      want(`${kind}:two-rewinds-the-second-further-back`, await fed(kind, [...two(), ...first, ...more, ...second(1), end], [...two(), cutRow(), ...more, cutRow(1, null), end], cards), '1~ 2~ 3~ 4~ A~ cut5 B~ 6~ 7~ C~ cut8 9');
      // REFUSED AND HEALED, THEN GRANTED TO THE SAME MESSAGE: the press is the second row's, and never the healed row's (the file read a moment before the CLI wrote the second)
      want(`${kind}:refused-and-healed-then-granted`, await fed(kind, [...two(), out('vsr-0', TP), refused('vsr-0'), ...more, ...second(3), end], [...two(), cutRow(), heal(4), ...more, cutRow(), end], [DAY[0], DAY[1], ['c', min(8.5)]]), '1 2 3~ 4~ A~ B~ 6~ 7~ cut8 C 9');
      want(`${kind}:a-healed-row-and-a-grant-the-file-does-not-hold-yet`, await fed(kind, [...two(), out('vsr-0', TP), refused('vsr-0'), ...more, ...second(3)], [...two(), cutRow(), heal(4), ...more, ...second(3)], cards), after ? '1 2 3~ 4~ A~ B~ 6~ 7~ cut8 C~' : '1 2 3~ 4~ A~ B~ 6~ 7~ C~ cut8');
    }
    // THE COUNTED LINE OF THE DROPPED NOTICES, before the press and after it; and the records' presses end with the conversion, the presses stay
    for (const [name, t, wanted] of [['before', TP - 1000, '1 2 3~ 4~ L~ cut5 6'], ['after', min(5.5), '1 2 3~ 4~ cut5 L 6']]) {
      const s = session(); s._normalizer.noteRewindPressed({ id: 'vsr-day', at: TP });
      for (const r of [...two(), ...press()]) s._normalizer.processLive(r);
      s._noticeCards = { list: [], dropped: 3, bytes: 0, droppedAt: t, droppedSeq: 0, seq: 0 };
      await M.NZ.rebuildHistory(s, 'nr20', file());
      want(`counted:the-line-${name}-the-press`, shape(s._normalizer), wanted);
      want('counted:the-moments-end-with-the-conversion', `${s._normalizer._rewindMoments} ${(s._normalizer._rewindPresses || []).length}`, 'null 1');
    }
    { const mm = M.NZ.createMessageManager('claude', 'nr20'); await mm.convertHistoryAsync(file()); want('group:an-older-page-of-the-file-says-the-time-before-the-row', shape(mm), '1 2 3~ 4~ cut4 6'); }
    M.NZ.setBrowserCardSource(null); M.NZ.setProposalCardSource(null); M.NZ.setWritesLostSource(null); M.NZ.setArtifactServiceSource(null);
    return bad;
  };
  let walk = null;
  { const bad = await moments(); check(`for each of the ${Object.keys(KINDS).length} kinds of card laid by its time: what came before the press is taken back with it, what came after stands, the rewind's line wears the press's time; the limits as said (${bad.length} broken)`, bad.length === 0, bad.join(' | ')); }
  {
    // the presses kept, and which record speaks of which
    const p = (id, n, target) => [{ id, at: min(n) }, granted(id, target).response.response], all = (...list) => list.reduce((l, [a, b]) => RC.withPress(l, a, b), []);
    const none = [RC.withPress(null, null, granted('x', U(3)).response.response), RC.withPress(null, { id: 'x', at: 5 }, { rewound: false, targetMessageUuid: U(3) }), RC.withPress(null, { id: 'x', at: 5 }, { rewound: true })], once = all(p('vsr-1', 5, U(3)), p('vsr-1', 7, U(3)));
    const many = all(...Array.from({ length: 70 }, (_, i) => p('vsr-' + i, i + 1, 'u' + i)));
    check('an answer that took nothing back, or a press nobody saw, is no entry; the first word on a press stands; the newest 64 are kept', none.every((l) => l.length === 0) && once.length === 1 && once[0].at === min(5) && many.length === 64 && many[0].id === 'vsr-6' && many[63].id === 'vsr-69', JSON.stringify([none, once, many.length]));
    /** the minute of the press each rewind record of `list` speaks of, 0 = none */
    const read = (list, known) => { const { moments: m } = RC.pressesAmong(list, known); return list.filter((r) => r && !r.uuid).map((r) => (m.has(r) ? (m.get(r).at - TN) / 60000 : 0)).join(' '); };
    const hub = (n, target) => all(p('h', n, target));
    const got = [read(file(leafRow(), leafRow()), all(p('v', 5, U(3)))), read(file(leafRow()), all(p('v', 5, U(3)), p('w', 5.2, U(4)))), read(file(leafRow()), all(p('v', 7, U(3)))), read(file(cutRow(9)), all(p('v', 5, U(3)))), read(file(), all(p('v', 1, U(3)))), read(file(), all(p('v', 9, U(3)))), read(file(), hub(9, U(3))), read(file(cutRow(), heal(4)), hub(5, U(3))), read([cutRow()], null), read([null, ...file(), null], undefined)];
    check('a row that names only the last message kept has a press when it is the only one whose message lies inside its cut, whatever the two clocks say; a healed row has none', JSON.stringify(got) === JSON.stringify(['5 0', '0', '7', '0', '1', '9', '9', '0 0', '0', '0']), JSON.stringify(got));
    // THE MESSAGE TAKEN BACK LIES INSIDE THE ROW's CUT: a foreign press whose time fits (an earlier run, another file), one before the last message kept, one behind the row, one taken
    // back by the row before; and a second rewind further back than the first is no stranger. THE HEAL names a message inside the cut, and nothing a row before it took
    const more = [person(6, 'third ask'), said(7, 'reply three')], end = person(9, 'fourth ask'), pair = (r2, ...then) => [...two(), leafRow(), ...more, r2, ...then, end];
    const placed = [read(file(leafRow()), hub(5, U(8))), read(file(leafRow()), hub(5, U(1))), read(file(leafRow()), hub(5, U(6))), read(pair(leafRow()), hub(8, U(3))), read(pair(leafRow(null)), hub(8, U(1))),
      read(file(cutRow(), heal(2)), hub(5, U(3))), read(file(cutRow(), heal(8)), hub(5, U(3))), read(pair(cutRow(6), heal(4)), hub(8, U(6))), read(pair(cutRow(6), heal(7)), hub(8, U(6)))];
    check('…inside its cut: never a press of another run, nor one whose message was kept, came later or was gone already (that one is the row\'s before it); a plain row that names no message of the cut heals nothing', JSON.stringify(placed) === JSON.stringify(['0', '0', '0', '8 0', '0 8', '5 0', '5 0', '0 8 0', '0 0 0']), JSON.stringify(placed));
    // THE WALK: 75 000 records and 40 rewinds in one call: two looks over the list, no record's time asked, no file touched
    const LONG = 75000, long = Array.from({ length: LONG }, (_, i) => ({ type: i % 2 ? 'assistant' : 'user', uuid: 'n' + i, timestamp: at(i / 1000) }));
    for (let k = 40; k > 0; k--) long.splice(k * 1800, 0, out('vsr-l' + k, min(k * 1.8)), granted('vsr-l' + k, 'n' + (k * 1800 - 10)), row({ rewound: true, leafUuid: 'n' + (k * 1800 - 11), cutUuid: 'n' + (k * 1800 - 10) }));
    walk = (cut) => {
      const was = {}, touched = [];
      for (const k of Object.keys(fs)) if (typeof fs[k] === 'function' && /^[a-z]/.test(k)) { was[k] = fs[k]; fs[k] = (...a) => { touched.push(k); return was[k](...a); }; }
      try { const r = cut.pressesAmong(long, null); return { cuts: r.cuts.length, moments: r.moments.size, touched: touched.length }; } finally { Object.assign(fs, was); }
    };
    const w = walk(RC);
    check(`the walk for the presses of ${LONG} records and 40 rewinds finds them all and touches no file`, w.cuts === 40 && w.moments === 120 && w.touched === 0, JSON.stringify(w));
  }

  console.log('A CARD OF NO RECORD ⑤ CONTROLS of ④ (scratch copies)');
  {
    const MUT = mutantCopies('card-and-a-rewind', REPO), MM = 'src/message-manager.js', NZF = 'src/normalizers.js', CUT = 'src/rewind-cut.js';
    const copy = (f, from, to, tag) => require(MUT.write(f, editAnchor(read(f), from, to, f), tag));
    const cutBy = (from, to, tag) => copy(MM, "require('./rewind-cut.js')", `require(${JSON.stringify(MUT.write(CUT, editAnchor(read(CUT), from, to, CUT), tag))})`, 'mm-' + tag);
    const REDS = [
      ['a card that came before the press waits for the next record', { NZ: copy(NZF, 'if (press) {', 'if (false) {', 'row-without-a-time') }, ['notice:the-file-alone', 'group:the-file-alone', 'lost:the-file-alone', 'browser:two-rewinds']],
      ['the cut waits for the next record, and takes the card that came after the press', copy(MM, '    if (press) this._flushRowCut(emit);', '', 'cut-waits'), ['notice:the-file-alone', 'group:the-file-alone', 'browser:the-file-alone', 'proposal:a-restart-then-the-file-alone']],
      ['a rebuild forgets the presses', { NZ: copy(NZF, 'mm.takePresses(session._normalizer);', ';', 'no-carry') }, ['group:the-file-alone', 'group:a-restart-then-the-file-alone', 'page:the-file-alone', 'lost:two-rewinds']],
      ['a rebuild reads no press in its records', { NZ: copy(NZF, 'mm.readPresses(records)', '[]', 'none-read') }, ['group:a-restart', 'page:the-press-stands-behind-the-row', 'page:the-file-alone']],
      ['the manager keeps no press', copy(MM, 'if (echo) this._rewindPresses = withPress(this._rewindPresses, asked, body);', '', 'keeps-none'), ['group:the-file-alone', 'page:the-file-alone', 'notice:two-rewinds']],
      ['the hub\'s mark says no time', { RR: copy('src/server/rewind-requests.js', 'noteRewindPressed?.({ id: out.requestId, at: now, ', 'noteRewindPressed?.({ id: out.requestId, ', 'mark-without-a-time') }, ['group:the-file-alone', 'group:the-row-names-only-the-last-one-kept']],
      ['a row that names only the last one kept finds no press', cutBy('if (own.filter(([, [q]]) => q === p).length === 1) w.press = p;', ';', 'no-leaf'), ['group:the-row-names-only-the-last-one-kept', 'notice:two-rewinds-that-name-only-the-last-one-kept']],
      ['…finds one, and cuts by the last one kept', copy(MM, '(press && !made && press.target) || null', 'null', 'no-target'), ['group:two-rewinds-that-name-only-the-last-one-kept']],
      ['a healed row takes the press granted later', cutBy('if (!inside(w, place(w.heal))) cutting.push(w);', 'cutting.push(w);', 'healed-row'), ['group:a-healed-row-and-a-grant-the-file-does-not-hold-yet']],
      ['the wrapper\'s record speaks before the message it took back is read', cutBy('if (k < 0 || k > a.i) continue;', 'if (k < 0) continue;', 'too-early'), ['group:the-press-stands-before-the-message-it-took-back']],
      ['the rewind\'s line wears the rebuild\'s time, its press known', copy(MM, 'press ? press.at : !this', 'press ? 0 : !this', 'line-now'), ['group:the-file-alone', 'group:a-restart']],
      ['…its press not known', copy(MM, '!this._heardNow(emit) ? this._stampTs : 0', '0', 'line-now-2'), ['page:LIMIT-no-press-known', 'group:an-older-page-of-the-file-says-the-time-before-the-row']],
      ['a group\'s card is asked for the time it is laid at, not its own', { NZ: copy(NZF, 'cameAt(x) <= press.at', 'cardPlaceAt(x) <= press.at', 'laid-at') }, ['group:the-file-alone', 'group:a-restart']],
      ['a page\'s card laid after the conversion wears no mark', { NZ: copy(NZF, "if (rebuilt && typeof mm.tookBack === 'function' && mm.tookBack(msg.ts, slot, marks)) msg.rewound = 'rollback';", '', 'page-unmarked') }, ['page:the-file-alone', 'page:two-rewinds', 'page:the-file-ends-at-the-row']],
      ['…wears none where the message taken back is before the view', copy(MM, "m.noticeKind === 'rewound' && m.ts === p.at && m.content[0].rewindData.before", 'false', 'page-far'), ['page:the-rewind-went-back-before-the-view']],
      ['…wears it wherever a later press took something back', copy(MM, 'p.at >= at && p.slot < slot', 'p.at >= at && p.slot < Infinity', 'page-marked-always'), ['page:two-rewinds']],
      ['a card later than a press to come is laid before its row', { NZ: copy(NZF, ' && !(cuts.length && cameAt(due[0]) > cuts[0].at)', '', 'sweep-past') }, ['notice:a-machine-ahead-of-the-hub', 'group:a-machine-ahead-of-the-hub', 'lost:…-and-the-buffer-still-holds-the-answer']],
      ['…and waits for ever behind the row', { NZ: copy(NZF, 'if (cuts.length && cuts[0].record === raw) cuts.shift();', '', 'never-free') }, ['notice:the-file-alone', 'browser:a-machine-ahead-of-the-hub']],
      ['a press fits a row that names only the last one kept wherever its message stands', cutBy('=> inside(w, place(p.target));', '=> true;', 'anywhere'), ['notice:two-leaf-rows-on-a-machine-behind-the-hub', 'group:two-rewinds-that-name-only-the-last-one-kept']],
      ['the CLI\'s answer in the buffer says no moment', cutBy('for (const r of a.said) moments.set(r, p);', '', 'answer-mute'), ['notice:the-answer-in-the-buffer-and-no-row-in-the-file', 'page:the-answer-in-the-buffer-and-no-row-in-the-file']],
      ['a twin row that names only the last one kept cuts by the message already gone', copy(MM, '(press && !made && press.target) || null', '(press && press.target) || null', 'twin-target'), ['notice:a-card-of-the-file-before-the-twin-row']],   // stale-pins: kept — the red copy writes the older line back
      ['a card from after the press waits for the CLI\'s answer only', cutBy('if (!makes.has(x.press) || (x.row && !makes.get(x.press).row)) makes.set(x.press, x);', 'if (!makes.has(x.press)) makes.set(x.press, x);', 'first-told'), ['notice:…-and-a-record-of-the-file-stands-before-that-row', 'group:…-and-a-record-of-the-file-stands-before-that-row']],
      ['the twin row takes what stood before the message taken back', cutBy('  if (madeUuid) from = Math.max(from, list.findIndex((m) => m && m.uuid === madeUuid));\n', '', 'no-floor'), ['notice:the-row-keeps-nothing-and-a-card-stood-above-the-first-message', 'group:the-last-one-kept-is-a-tools-result-and-draws-no-card', 'browser:the-view-begins-behind-the-last-one-kept', 'lost:…-and-the-row-names-only-the-last-one-kept']],
      ['of two rows that name one message the last has the press', cutBy('for (const w of cutting.filter((x) => x.r.cutUuid === p.target)) w.press = p;', 'for (const w of cutting.filter((x) => x.r.cutUuid === p.target).slice(-1)) w.press = p;', 'last-copy'), ['notice:the-same-row-twice-in-the-file', 'group:the-same-row-twice-in-the-file']],
      ['the wrapper\'s stamp is moved between the times of the records around it, as if it were the machine\'s', cutBy('{ id, at: out && out.at }', "{ id, at: out && ((t) => Math.min(Math.max(out.at, t(-1)), t(1) || Infinity))((step) => { let k = i + step; while (list[k] && !(list[k].uuid && list[k].timestamp)) k += step; return list[k] ? Date.parse(list[k].timestamp) : 0; }) }", 'stamp-moved'), ['notice:…-and-the-hub-started-again', 'group:…-and-the-hub-started-again', 'group:…-and-the-hub-started-again-there', 'page:…-and-the-hub-started-again']],
      ['any plain row behind a rewind\'s heals it', cutBy('if (!inside(w, place(w.heal))) cutting.push(w);', 'if (!w.heal) cutting.push(w);', 'any-heal'), ['group:a-plain-row-behind-it-that-heals-nothing']],
      ['a view that does not reach the start takes an anchor it does not hold for none', copy(MM, 'tail: this.recordsFromStart === false', 'tail: false', 'no-tail'), ['notice:the-last-one-kept-is-before-the-view', 'page:the-last-one-kept-is-before-the-view']],
      ['a card at the very time of the press came after it', { NZ: copy(NZF, 'cameAt(x) <= press.at', 'cameAt(x) < press.at', 'tie') }, ['notice:at-the-very-time-of-the-press', 'start:at-the-very-time-of-the-press']],
      ['…on the road of the deliverables', copy(MM, 'marks.some((p) => p.at >= at', 'marks.some((p) => p.at > at', 'tie-page'), ['page:at-the-very-time-of-the-press', 'service:at-the-very-time-of-the-press']],
      ['the presses\' places do not move with the cards laid', copy(MM, 'for (const p of marks) if (p.slot >= slot) p.slot++;', '', 'marks-still'), ['design:several-laid-above-the-message-taken-back']],
      ['the moments outlive the conversion', copy(MM, "    this._rewindMoments = null;   // r15689: the records' presses live only while a conversion runs\n", '', 'moments-stay'), ['counted:the-moments-end-with-the-conversion']],
    ];
    for (const [name, over, names] of REDS) {
      const bad = await moments(over, [...new Set(names.map((n) => n.split(':')[0]))].filter((k) => KINDS[k])), missed = names.filter((n) => !bad.some((b) => b.startsWith(n + ' (')));
      check(`RED ${name}: ${names.join(', ')}`, missed.length === 0, `not red: ${missed.join(', ')} | red: ${bad.join(' | ')}`);
    }
    const reads = walk(require(MUT.write(CUT, editAnchor(read(CUT), 'if (!r) return;\n    const id', "if (!r) return;\n    require('fs').existsSync('/nr');\n    const id", CUT), 'walk-reads')));
    check('RED a walk that asks the disk at every record is seen', reads.touched > 75000 && reads.cuts === 40, JSON.stringify(reads));
  }
}

console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
