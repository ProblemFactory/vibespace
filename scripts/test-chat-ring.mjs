#!/usr/bin/env node
// THE HUB'S RING OF A CLAUDE CHAT NEVER CUTS A HELD MESSAGE WHILE IT IS OWED (B-5a4d remainder, lane bl-keys-misc — the
// coordinator's law 2026-11-21: «A RECORD THAT CHANGES WHAT A CONVERSATION IS (a held copy, its queue record) IS NEVER TRIMMED
// WHILE IT IS STILL OWED»; round wo1y3u2zm, r1488: an owed record is never dropped whatever its size; the next trim is far; the
// fifth writer; the census walks every write). The hub keeps a claude chat's lines in memory (`session.buffer`, seeded at a
// restore from the wrapper's file — the only place a HELD message's copy lives); five writers cut it with `.slice(-500000)`
// until this unit. THE ONE TRIM is src/chat-ring.js trimRing(text, session, id).
//   ① A HELD MESSAGE THROUGH A LONG TURN: 900 000 chars of the turn's lines after the hold, chunk by chunk through the stream
//      parser's expression — the page's history (session-store's merge + the normalizer, as an attach rebuilds it) still draws
//      its bubble and its strip row; a HELD MESSAGE WITH A PICTURE (its send record 260 000 chars, the picture inline) too.
//      RED: the release's trim; a copy of src/chat-ring.js without the carry; a copy that keeps the old 250 000-char carry bound
//   ② THE NEXT TRIM IS FAR: 2 MB of stream with a 260 000-char record held — trims counted, each ≥ 250 000 chars of stream
//      from the last (RED: a copy whose trigger forgets what it carried trims at nearly every chunk)
//   ③ NOT OWED, NOT CARRIED: a held message that ran (the queue says it is empty — a removal reads the same way: the next
//      queue_changed), a handed one once it landed; one queue record kept of two
//   ④ THE LAST GUARD (OWED_MAX) — past it the oldest owed records go, and the journal SAYS them by msgId and count; a queue of
//      VibeSpace's own frames (no msgId) keeps its strip row
//   ⑤ A LIVE TRANSCRIPT (tool results after the held send): what a person sees — the held message in the strip with its words,
//      and no chat bubble from the hub's own send record (the merge's rule for a record the transcript has passed), the SAME as
//      the untrimmed ring draws; after a restart (the wrapper's copy) the bubble too
//   ⑥ THE CENSUS — every write of a session's ring in the tree (every spelling of the field), each a row: a claude ring's
//      write goes through trimRing with its session; RED: the release's fifth writer in a copy; a new write site planted
//   ⑦ A HAND-OVER NEVER SETTLED (a wrapper that died mid-turn), the copy carried past the CLI's own record: ONE bubble, in its
//      transcript place with no chip (round w5ibyr58u); 300 of the person's records between them change nothing (no cap)
//   ⑧ A DAEMON PIPE SESSION AFTER A HUB RESTART (the row's last item, r5680): the REAL chat-wrapper over the stand-in writes the
//      conversation's files (a turn running, a message held behind it); then a hub restart over them — the REAL boot-restore
//      create() with a stub device that attaches at its file's END — the session's ring is the wrapper's own history file and the page draws the held message
//      ONCE (bubble + strip row), attached with the dtach road's catch-up and fence; an OLDER daemon keeps the release's road,
//      said; a conversation that had ENDED is ended from the open's own answer (r5757 (3): a tail at its end brings nothing more).
//      RED: the release's re-open (nothing drawn; the daemon asked from the history file's size, an offset into its .out); the
//      open's answer unread (the ended conversation stays «running»)
//      The follow (r5852): a wrapper with NO fence and a SKIPPED catch-up keep the release's numeric offset, said (RED: the offset chosen
//      before the catch-up — «end» with no fence); a refused attach is said; and THROUGH THE REAL GATE (the real setupSessionPty, a device
//      that emits the wrapper's stdout from its attach on) a message typed INSIDE THE WINDOW is drawn once by the real wrapper's fence
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { anchored, stopWrapper } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let passed = 0, failed = 0;
const say = console.log.bind(console);
function ok(c, name, detail) { if (typeof c !== 'boolean') throw new TypeError(`ok(): the condition must be a boolean (${typeof c}) — «${name}»`); if (c) { passed++; say(`  ✓ ${name}`); } else { failed++; say(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 500)}`); } }
const WD = armWatchdog({ capMs: 30e3 });
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-chat-ring-'));
process.env.HOME = HOME;   // ⑤'s transcript lives here — never the machine's own home
process.on('exit', () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { } });
const CR = require(path.join(ROOT, 'src/chat-ring.js'));
const CR_SRC = fs.readFileSync(path.join(ROOT, 'src/chat-ring.js'), 'utf8');
const SS = require(path.join(ROOT, 'src/session-store.js'));
const { MessageManager } = require(path.join(ROOT, 'src/message-manager.js'));

// ── the lines, as the wrapper and the hub write them ──
const M1 = 'msg-held-1', M2 = 'msg-handed-2', M3 = 'msg-ran-3', MP = 'msg-picture-5';
const uuidOf = (id) => '00000000-0000-4000-8000-' + Buffer.from(id).toString('hex').padEnd(12, '0').slice(0, 12);
const WORDS = { [M1]: 'please also check the second file', [M2]: 'and the third one', [M3]: 'a message that already ran', [MP]: 'what is wrong in this screenshot' };
const T_SEND = '2026-11-21T10:00:00.000Z';
const copy = (id, words = WORDS[id]) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: words }] }, msgId: id, cliUuid: uuidOf(id), handNo: 0, _fromWebui: true, webui_copy: true, timestamp: T_SEND });
const PIC = 'iVBORw0KGgo' + 'A'.repeat(260000);   // two screenshots' base64, inline in the hub's own send record (the client's whole frame)
const sendRec = (id, pic = null) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: WORDS[id] }, ...(pic ? [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: pic } }] : [])] }, msgId: id, timestamp: T_SEND, _fromWebui: true });
const queued = (id) => JSON.stringify({ type: 'queued_input', msg_id: id, turn_id: null });
// the wrapper's publishQueue: a text past QUEUE_EDIT_MAX_CHARS rides no edit; a frame VibeSpace typed has no msgId (kind 'system')
const queue = (ids, sys = 0) => JSON.stringify({ type: 'queue_changed', items: [...ids.map((id, i) => ({ id: 'q' + i, msgId: id, preview: String(WORDS[id] || '').slice(0, 40), ...(String(WORDS[id] || '').length <= 20000 ? { text: WORDS[id] } : {}), ts: 1, kind: 'user', from: null })), ...Array.from({ length: sys }, (_, i) => ({ id: 's' + i, msgId: '', preview: 'continue', ts: 1, kind: 'system', from: null, steerable: false }))], turn_id: null, verbs: ['remove', 'edit'] });
const handover = (id, state) => JSON.stringify({ type: 'input_handover', state, msg_ids: [id] });
let k = 0;
const filler = () => JSON.stringify({ type: 'assistant', uuid: '11111111-0000-4000-8000-' + String(k).padStart(12, '0'), message: { id: 'msg_f' + (k++), role: 'assistant', content: [{ type: 'text', text: 'the turn says more '.repeat(48) }] } });
const lines = (chars) => { let s = ''; while (s.length < chars) s += filler() + '\n'; return s; };
/** the stream parser's expression (src/server/stdout/claude-stream-json.js), chunk by chunk — `trims` counts the cuts */
const streamThrough = (ring, chars, trim, chunk = 65536) => { const all = lines(chars); let max = 0, trims = 0, at = [], fed = 0; for (let i = 0; i < all.length; i += chunk) { const piece = all.slice(i, i + chunk); fed += piece.length; const before = ring.length + piece.length; ring = trim(ring + piece); if (ring.length < before) { trims++; at.push(fed); } max = Math.max(max, ring.length); } return { ring, last: all.slice(-2000), max, trims, at }; };
const RELEASE_TRIM = (s) => (s.length > 750000 ? s.slice(-500000) : s);
/** ONE session a stream (line 500's follow): the trim remembers what it carried BY session, as every writer hands its own */
const trimOne = (mod, ...a) => { const sess = {}; return (s) => mod.trimRing(s, sess, ...a); };   // the release's writers (the stream parser's numbers)
/** the page's history after an attach: session-store's merge of the ring (with the transcript when one is named), then the normalizer */
function drawOf(buffer, id = M1, { sid = null, cwd = '/tmp/chat-ring-suite' } = {}) {
  const sm = new SS.SessionMessages({ cwd, backend: 'claude', buffer, ...(sid ? { backendSessionId: sid, claudeSessionId: sid } : {}) }, 'chat-ring-suite');
  const mm = new MessageManager('chat-ring-suite');
  mm.convertHistory(sm.raw());
  const bubble = mm.messages.find((m) => m.role === 'user' && m.webuiMsgId === id);
  const item = (mm._queue || []).find((it) => it.msgId === id);
  return { bubble: !!bubble, words: bubble ? JSON.stringify(bubble.content).includes(WORDS[id]) : false, picture: bubble ? JSON.stringify(bubble.content).includes('"image"') : false, strip: !!item, stripWords: !!(item && item.text === WORDS[id]) };
}
const ringAt = (id, rec = copy(id)) => lines(20000) + rec + '\n' + queued(id) + '\n' + queue([id]) + '\n';
const M = mutantCopies('chat-ring', ROOT);

say('① A HELD MESSAGE THROUGH A LONG TURN — the page still draws its bubble and its strip row; one with a PICTURE too');
WD.section('①');
const NOCARRY = require(M.write('src/chat-ring.js', anchored(CR_SRC, "  return { buffer: carry + tail, cut: true, carried: keepIdx.size, carriedChars: carry.length, dropped: pick.length - keepIdx.size, droppedIds: [...new Set(droppedIds)], droppedKinds };\n",
  "  return { buffer: tail, cut: true, carried: 0, carriedChars: 0, dropped: pick.length, droppedIds: [] };   // MUTANT: no carry\n", 'no-carry'), 'no-carry'));
const OLDBOUND = require(M.write('src/chat-ring.js', anchored(CR_SRC, "const OWED_MAX = 32 * 1024 * 1024;", "const OWED_MAX = 250000;   // MUTANT: 8b6ea0756's carry bound", 'old-bound'), 'old-bound'));
{
  const before = drawOf(ringAt(M1));
  ok(before.bubble && before.words && before.strip, 'the control: right after the hold the page draws the held message\'s bubble (its words) and its strip row', before);
  const sess = {};
  const mine = streamThrough(ringAt(M1), 900000, (s) => CR.trimRing(s, sess, 'chat-ring-suite'));
  const d = drawOf(mine.ring);
  ok(d.bubble && d.words && d.strip, `after 900 000 chars of the turn's lines the page STILL draws the bubble with its words and the strip row (ring ${mine.ring.length} chars)`, d);
  const lead = [copy(M1), queued(M1), queue([M1])].map((l) => l + '\n').join('');
  const fin = CR.trimRingOf(mine.ring + lines(800000), {});
  const tail = fin.buffer.slice(lead.length);
  ok(mine.ring.endsWith(mine.last) && fin.carried === 3 && fin.dropped === 0 && fin.buffer.startsWith(lead) && tail.length <= CR.RING_KEEP && tail.startsWith('{"type":"assistant"'), `AT a trim: the three owed lines carried in their order, then the kept tail (${tail.length} ≤ ${CR.RING_KEEP} chars) cut AT A LINE`, { carried: fin.carried, tail: tail.length });
  const rel = drawOf(streamThrough(ringAt(M1), 900000, RELEASE_TRIM).ring);
  ok(!rel.bubble && !rel.strip, 'RED: the release\'s trim (.slice(-500000) past 750 000) — no bubble, no strip row for the held message', rel);
  const nc = drawOf(streamThrough(ringAt(M1), 900000, trimOne(NOCARRY)).ring);
  ok(!nc.bubble && !nc.strip, 'RED: a copy of src/chat-ring.js without the carry — no bubble, no strip row', nc);
  // r1488 (1): THE COMMONEST HELD MESSAGE — a screenshot, inline in the hub's own send record (no transcript yet: it draws)
  const ringP = ringAt(MP, sendRec(MP, PIC));
  const p0 = drawOf(ringP, MP);
  const pic = streamThrough(ringP, 900000, trimOne(CR, 'chat-ring-suite'));
  const dp = drawOf(pic.ring, MP);
  ok(p0.bubble && p0.picture && dp.bubble && dp.words && dp.picture && dp.strip, `a held message WITH A PICTURE (its send record ${sendRec(MP, PIC).length} chars): after 900 000 chars of the turn its bubble still draws, words and picture, and its strip row`, dp);
  const warned = []; const warnWas = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  const ob = drawOf(streamThrough(ringP, 900000, trimOne(OLDBOUND, 'chat-ring-suite')).ring, MP);
  console.warn = warnWas;
  ok(!ob.bubble && ob.strip && warned.some((w) => w.includes(MP) && w.includes('1 owed record')), 'RED: a copy with 8b6ea0756\'s 250 000-char bound — the picture\'s bubble is GONE (the strip row stays); this tree\'s guard at least SAYS it in the journal by msgId and count', { ob, warned: warned.slice(0, 2) });
  const app = CR.trimRing(mine.ring + lines(300000) + JSON.stringify({ type: 'user', message: { role: 'user', content: 'x' }, msgId: 'later', timestamp: '2026-11-21T10:05:00.000Z', _fromWebui: true }) + '\n', sess, 'chat-ring-suite');
  ok(drawOf(app).bubble, 'an appender\'s trim (the person\'s next send past the bound) carries the held message too');
}

{ // row B-e4c4: a message handed over goes along at a clear, and nobody has said yet what became of it: the word that names it settles nothing
  const ring = lines(20000) + copy(M2) + '\n' + handover(M2, 'handed') + '\n' + handover(M2, 'along') + '\n', red = require(M.write('src/chat-ring.js', anchored(CR_SRC, "  if (r.type === 'input_handover' && r.state === 'along') return null;", '', 'along-settles'), 'along-settles'));
  const kept = drawOf(streamThrough(ring, 900000, trimOne(CR)).ring, M2), lost = drawOf(streamThrough(ring, 900000, trimOne(red)).ring, M2);
  ok(kept.bubble && kept.words && !lost.bubble, 'a message that went along at a clear is owed still: carried over a trim · RED (that word taken for its last one): gone', { kept, lost });
  const gone = [copy(M2), handover(M2, 'handed')].map((l) => JSON.parse(l)), since = [JSON.parse(handover(M2, 'along'))];   // …and the list drawn from the clear on (src/window-conversation.js sinceCleared): it takes over what is owed, by the same rule
  ok(CR.owedIn(gone, since).join() === '0,1' && red.owedIn(gone, since).join() === '', '…and a list that is drawn from that clear on has its card · RED: no card, and the agent has the message', [CR.owedIn(gone, since), red.owedIn(gone, since)]);
}

say('② THE NEXT TRIM IS FAR — 2 MB of stream with a 260 000-char record held: the trims counted');
WD.section('②');
const FORGETS = require(M.write('src/chat-ring.js', anchored(CR_SRC, "  if (s.length <= max + Math.max(0, owedChars)) return", "  if (s.length <= max) return", 'forgets'), 'forgets'));   // MUTANT: the trigger forgets what it carried
{
  const ringP = ringAt(MP, sendRec(MP, PIC));
  const sessP = {}, sessR = {};   // ONE session a stream, as every writer hands its own (the trim remembers what it carried BY session)
  const mine = streamThrough(ringP, 2000000, (s) => CR.trimRing(s, sessP, 'chat-ring-suite'));
  const gaps = mine.at.slice(1).map((x, i) => x - mine.at[i]);
  ok(mine.trims >= 2 && mine.trims <= Math.ceil(2000000 / (CR.RING_MAX - CR.RING_KEEP)) + 1 && gaps.every((g) => g >= CR.RING_MAX - CR.RING_KEEP - 65536) && drawOf(mine.ring, MP).picture,
    `${mine.trims} trims over 2 000 000 chars of stream (chunks of 64 KB), every one ${Math.min(...gaps)}+ chars of stream after the last (≥ 100 000 by law; the ceiling less the kept tail, less one chunk) — the held picture still drawn`, { trims: mine.trims, gaps });
  const red = streamThrough(ringP, 2000000, (s) => FORGETS.trimRing(s, sessR, 'chat-ring-suite'));
  ok(red.trims >= 20, `RED: a copy whose trigger forgets what it carried — ${red.trims} trims (nearly every chunk: each one flattens, scans and parses ~750 KB again)`, { trims: red.trims });
}

say('③ NOT OWED, NOT CARRIED — a message that ran (or was removed: the next queue says so), a handed one once it landed');
WD.section('③');
{
  const ran = streamThrough(ringAt(M3) + queue([]) + '\n', 900000, trimOne(CR)).ring;
  ok(!ran.includes(M3), 'a held message that RAN — or was REMOVED: either way the next queue_changed lists it no more (the same rule) — neither its copy nor its queue records are carried');
  const handed = lines(20000) + copy(M2) + '\n' + handover(M2, 'handed') + '\n';
  const sess = {};
  const r1 = streamThrough(handed, 900000, (s) => CR.trimRing(s, sess)).ring;
  ok(r1.startsWith(copy(M2) + '\n' + handover(M2, 'handed') + '\n') && drawOf(r1, M2).bubble, 'a HANDED message (written into the running turn, not yet landed): its copy and its hand-over carried, its bubble drawn');
  const r2 = streamThrough(r1 + handover(M2, 'landed') + '\n', 900000, (s) => CR.trimRing(s, sess)).ring;
  ok(!r2.includes(M2), 'the same message once it LANDED: nothing carried at the next trim (the transcript holds it now)');
  const later = streamThrough(ringAt(M1) + lines(10000) + queue([M1]) + '\n', 900000, trimOne(CR)).ring;
  ok(later.split('"type":"queue_changed"').length === 2, 'a queue said again later: ONE queue record in the ring (the earlier, superseded one is not carried)');
}

say('④ THE LAST GUARD — past OWED_MAX the oldest owed records go, SAID by msgId and count; a queue of VibeSpace\'s own frames');
WD.section('④');
{
  const ids = Array.from({ length: 6 }, (_, i) => 'msg-many-' + i);
  for (const id of ids) WORDS[id] = 'w'.repeat(40000) + id;
  let ring = '';
  for (const id of ids) ring += copy(id) + '\n';
  ring += queue(ids) + '\n' + lines(800000);
  const warned = []; const warnWas = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  const out = CR.trimRing(ring, {}, 'conv-guard', { owedMax: 130000 });
  console.warn = warnWas;
  const r = CR.trimRingOf(ring, { owedMax: 130000 });
  ok(r.dropped > 0 && out.includes(copy(ids[5]) + '\n') && !out.includes(copy(ids[0]) + '\n') && warned.length === 1 && warned[0].includes('conv-guard') && warned[0].includes(`${r.dropped} owed record`) && r.droppedIds.every((id) => warned[0].includes(id)),
    `past a guard of 130 000 chars: the newest owed kept, ${r.dropped} oldest left — and the journal says so ONCE, by conversation, count and msgIds («${(warned[0] || '').slice(0, 120)}…»)`, { dropped: r.dropped, warned });
  const kw = []; const kwWas = console.warn; console.warn = (...a) => kw.push(a.join(' '));
  WORDS['msg-kind'] = 'k';
  const kindRing = queue(['msg-kind']) + '\n' + handover('msg-kind', 'handed') + '\n' + copy('msg-kind', 'k') + '\n' + lines(800000);   // the last queue, a hand-over, a copy — all owed
  const kinds = CR.trimRingOf(kindRing, { owedMax: 10 });
  CR.trimRing(kindRing, {}, 'conv-kinds', { owedMax: 10 });
  console.warn = kwWas;
  const saysKinds = (k, line) => k.dropped === 3 && k.droppedKinds.message === 1 && k.droppedKinds.queue === 1 && k.droppedKinds.handover === 1 && !!line && line.includes('3 owed record') && line.includes('msg-kind') && line.includes('1 queue record') && line.includes('1 hand-over record');
  // REDs (round w5ibyr58u: the words had no control): a copy that counts every dropped record without an id as a hand-over; a copy whose line drops the kinds
  const ALLHAND = require(M.write('src/chat-ring.js', anchored(CR_SRC, "else if (r.type === 'queue_changed') droppedKinds.queue++; else droppedKinds.handover++;", 'else droppedKinds.handover++;   // MUTANT: every record without an id is a hand-over', 'all-handover'), 'all-handover'));
  const NOKINDS = require(M.write('src/chat-ring.js', anchored(CR_SRC, "${rest ? ` (and ${rest}, no id of their own)` : ''}", '', 'no-kinds'), 'no-kinds'));
  const redLine = (mod) => { const w = []; const was = console.warn; console.warn = (...a) => w.push(a.join(' ')); try { mod.trimRing(kindRing, {}, 'conv-kinds', { owedMax: 10 }); } finally { console.warn = was; } return { k: mod.trimRingOf(kindRing, { owedMax: 10 }), line: w[0] || '' }; };
  const rAll = redLine(ALLHAND), rNo = redLine(NOKINDS);
  ok(kw.length === 1 && saysKinds(kinds, kw[0]) && !saysKinds(rAll.k, rAll.line) && !saysKinds(rNo.k, rNo.line),
    `the last guard SAYS WHAT IT LISTS: a held message by its msgId, the queue record and the hand-over record by kind (no id of their own) — «${(kw[0] || '').slice(0, 160)}» — RED: a copy counting every record without an id as a hand-over (${JSON.stringify(rAll.k.droppedKinds)}), a copy whose line drops the kinds`, { kinds: kinds.droppedKinds, kw, rAll: rAll.k.droppedKinds, rNo: rNo.line.slice(0, 200) });
  const sys = CR.trimRingOf(lines(20000) + queue([], 2) + '\n' + lines(800000), {});
  ok(sys.buffer.startsWith(queue([], 2) + '\n'), 'a queue holding only frames VibeSpace typed (no msgId) keeps its strip row through a trim');
  ok(CR.OWED_MAX === 32 * 1024 * 1024 && CR.RING_MAX - CR.RING_KEEP === 250000, 'THE NUMBERS: the ring is bounded by RING_MAX (750 000) + what is owed, and what is owed by OWED_MAX (32 MiB — the queue caps no count, a frame only the socket\'s 100 MiB); the next trim ≥ 250 000 chars of stream away');
}

say('⑤ A LIVE TRANSCRIPT — tool results after the held send: what a person sees');
WD.section('⑤');
{
  const SID = '22222222-0000-4000-8000-000000000001', CWD = '/tmp/chat-ring-suite-live';
  const dir = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir(CWD)); fs.mkdirSync(dir, { recursive: true });
  const rec = (o) => JSON.stringify({ sessionId: SID, cwd: CWD, ...o });
  fs.writeFileSync(path.join(dir, SID + '.jsonl'), [
    rec({ type: 'user', uuid: '33333333-0000-4000-8000-000000000001', timestamp: '2026-11-21T09:59:00.000Z', message: { role: 'user', content: 'start the long task' } }),
    rec({ type: 'assistant', uuid: '33333333-0000-4000-8000-000000000002', timestamp: '2026-11-21T09:59:10.000Z', message: { id: 'msg_live1', role: 'assistant', content: [{ type: 'tool_use', id: 'tu_live1', name: 'Bash', input: { command: 'ls' } }] } }),
    rec({ type: 'user', uuid: '33333333-0000-4000-8000-000000000003', timestamp: '2026-11-21T10:01:00.000Z', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu_live1', content: 'ok' }] } }),
  ].join('\n') + '\n');
  const live = ringAt(M1, sendRec(M1));   // a live hub (no restart): the hub's own send record, not the wrapper's copy
  const untrimmed = drawOf(live, M1, { sid: SID, cwd: CWD });
  const trimmed = drawOf(streamThrough(live, 900000, trimOne(CR)).ring, M1, { sid: SID, cwd: CWD });
  ok(!untrimmed.bubble && untrimmed.strip && untrimmed.stripWords && JSON.stringify(trimmed) === JSON.stringify(untrimmed),
    'WHAT A PERSON SEES (a live hub, tool results written after the held send): the held message in the queue strip with its words, no chat bubble from the hub\'s own send record (the merge drops a send record the transcript has passed) — the trimmed ring draws EXACTLY what the untrimmed one does', { untrimmed, trimmed });
  const restored = drawOf(streamThrough(ringAt(M1), 900000, trimOne(CR)).ring, M1, { sid: SID, cwd: CWD });
  ok(restored.bubble && restored.words && restored.strip, 'after a RESTART (the ring seeded with the wrapper\'s copy): the bubble too — a copy is never dropped for a later user record — through the same long turn', restored);
}

say('⑦ A HAND-OVER NEVER SETTLED (a wrapper that died mid-turn) — the carried copy past the CLI\'s own record draws ONE bubble');
WD.section('⑦');
{
  // the scene (src/chat-ring.js header): the wrapper handed M2's frame to the CLI, the CLI recorded it, the wrapper died before any
  // settle — the ring (a restore seeds it from that wrapper's file) keeps the copy and its 'handed' record OWED, and a long turn's
  // trim carries them to the head of a tail whose first transcript match is AFTER the CLI's record of the frame
  const SID = '22222222-0000-4000-8000-000000000007', CWD = '/tmp/chat-ring-suite-handed';
  const dir = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir(CWD)); fs.mkdirSync(dir, { recursive: true });
  const rec = (o) => JSON.stringify({ sessionId: SID, cwd: CWD, ...o });
  const stream = lines(900000).split('\n').filter(Boolean);   // the turn's lines, on stdout AND in the transcript
  fs.writeFileSync(path.join(dir, SID + '.jsonl'), [
    rec({ type: 'user', uuid: '33333333-0000-4000-8000-000000000071', timestamp: '2026-11-21T09:59:00.000Z', message: { role: 'user', content: 'start the long task' } }),
    rec(JSON.parse(stream[0])),
    rec({ type: 'user', uuid: uuidOf(M2), timestamp: '2026-11-21T10:00:05.000Z', message: { role: 'user', content: [{ type: 'text', text: WORDS[M2] }] } }),   // the CLI's own record of the handed frame
    ...stream.slice(1).map((l) => rec(JSON.parse(l))),
  ].join('\n') + '\n');
  const seeded = stream[0] + '\n' + copy(M2) + '\n' + handover(M2, 'handed') + '\n';   // the dead wrapper's file: no settle, no emptied queue
  const feed = (rest) => { let ring = seeded; const sess = {}; for (let i = 0; i < rest.length; i += 65536) ring = CR.trimRing(ring + rest.slice(i, i + 65536), sess, 'chat-ring-suite'); return ring; };
  const trimmed = feed(stream.slice(1).join('\n') + '\n');
  const untrimmed = seeded + stream.slice(1).join('\n') + '\n';
  const bubblesOf = (buffer, MMClass) => {
    const sm = new SS.SessionMessages({ cwd: CWD, backend: 'claude', buffer, backendSessionId: SID, claudeSessionId: SID }, 'chat-ring-suite');
    const mm = new MMClass('chat-ring-suite'); mm.convertHistory(sm.raw());
    return mm.messages.filter((m) => m.role === 'user' && JSON.stringify(m.content).includes(WORDS[M2])).length;
  };
  const MM_SRC = fs.readFileSync(path.join(ROOT, 'src/message-manager.js'), 'utf8');
  const NOLATE = require(M.write('src/message-manager.js', anchored(MM_SRC, "      if (raw.webui_copy && raw._fromWebui && raw.msgId && typeof raw.cliUuid === 'string' && raw.cliUuid && this._drawnFor(raw.cliUuid)) { this.userMessageIds.set(String(raw.msgId), this._drawnFor(raw.cliUuid)); (this._cliPlaced || (this._cliPlaced = new Set())).add(String(raw.msgId)); return; }\n", '', 'no-late-claim'), 'no-late-claim')).MessageManager;
  const carriedFirst = trimmed.startsWith(copy(M2) + '\n');
  const u = bubblesOf(untrimmed, MessageManager), t = bubblesOf(trimmed, MessageManager), tRel = bubblesOf(trimmed, NOLATE), uRel = bubblesOf(untrimmed, NOLATE);
  ok(carriedFirst && u === 1 && t === 1 && uRel === 1 && tRel === 2,
    `a copy whose hand-over never settled, CARRIED past the CLI's own record of the frame by a trim: ONE bubble (untrimmed ${u}, trimmed ${t}) — RED: a normalizer whose claim runs only when the copy comes first draws ${tRel} after the trim (${uRel} untrimmed)`, { carriedFirst, u, t, uRel, tRel });
  // round w5ibyr58u: THAT bubble is the CLI's, and it STAYS — the carried 'handed' record after the mapped copy never floats it to the
  // end and never puts a waiting chip on it (no settle will come: the wrapper is dead). Its place = where the transcript alone draws it.
  const placeOf = (buffer, MMClass) => {
    const sm = new SS.SessionMessages({ cwd: CWD, backend: 'claude', buffer, backendSessionId: SID, claudeSessionId: SID }, 'chat-ring-suite');
    const mm = new MMClass('chat-ring-suite'); mm.convertHistory(sm.raw());
    const i = mm.messages.findIndex((m) => m.role === 'user' && JSON.stringify(m.content).includes(WORDS[M2]));
    return { i, n: mm.messages.length, chip: i >= 0 ? (mm.messages[i].queueState || null) : null };
  };
  const MOVES = require(M.write('src/message-manager.js', anchored(MM_SRC, '    if (this._cliPlaced && this._cliPlaced.has(String(msgId))) return true;\n', '', 'moves-cli-bubble'), 'moves-cli-bubble')).MessageManager;
  const own = placeOf('', MessageManager), pt = placeOf(trimmed, MessageManager), pm = placeOf(trimmed, MOVES), pu = placeOf(untrimmed, MessageManager);
  ok(own.i > 0 && own.i < own.n - 1 && pt.i === own.i && pt.chip === null && (pm.i !== own.i || pm.chip !== null),
    `…and that ONE bubble is the CLI's, IN ITS PLACE with NO chip: index ${pt.i} of ${pt.n} (the transcript alone draws it at ${own.i}), chip ${pt.chip} — RED: the tree before (no memory of the mapped msgId) floats it to ${pm.i} of ${pm.n} with chip «${pm.chip}» (untrimmed, the copy first: index ${pu.i}, chip ${pu.chip} — the release's claim)`, { own, pt, pm, pu });
  // r2794 (2): the copy is carried for the life of the conversation object — 300 of the person's own records between the CLI's record
  // of the frame and the carried copy never let the second bubble back (the map of drawn stamps has no cap)
  const SID2 = '22222222-0000-4000-8000-000000000072', CWD2 = '/tmp/chat-ring-suite-handed-many';
  const dir2 = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir(CWD2)); fs.mkdirSync(dir2, { recursive: true });
  const rec2 = (o) => JSON.stringify({ sessionId: SID2, cwd: CWD2, ...o });
  const many = Array.from({ length: 300 }, (_, i) => rec2({ type: 'user', uuid: '44444444-0000-4000-8000-' + String(i).padStart(12, '0'), timestamp: '2026-11-21T10:01:00.000Z', message: { role: 'user', content: 'the person\'s next prompt ' + i } }));
  fs.writeFileSync(path.join(dir2, SID2 + '.jsonl'), [
    rec2({ type: 'user', uuid: '33333333-0000-4000-8000-000000000072', timestamp: '2026-11-21T09:59:00.000Z', message: { role: 'user', content: 'start the long task' } }),
    rec2(JSON.parse(stream[0])),
    rec2({ type: 'user', uuid: uuidOf(M2), timestamp: '2026-11-21T10:00:05.000Z', message: { role: 'user', content: [{ type: 'text', text: WORDS[M2] }] } }),
    ...many,
    ...stream.slice(1).map((l) => rec2(JSON.parse(l))),
  ].join('\n') + '\n');
  const bubblesOf2 = (buffer, MMClass) => {
    const sm = new SS.SessionMessages({ cwd: CWD2, backend: 'claude', buffer, backendSessionId: SID2, claudeSessionId: SID2 }, 'chat-ring-suite');
    const mm = new MMClass('chat-ring-suite'); mm.convertHistory(sm.raw());
    return mm.messages.filter((m) => m.role === 'user' && JSON.stringify(m.content).includes(WORDS[M2])).length;
  };
  const CAPPED = require(M.write('src/message-manager.js', anchored(MM_SRC, "        for (const u of [raw.uuid, ...(Array.isArray(raw.mergedSendUuids) ? raw.mergedSendUuids : [])]) if (typeof u === 'string' && u) drawn.set(u, msg.id);\n",
    "        for (const u of [raw.uuid, ...(Array.isArray(raw.mergedSendUuids) ? raw.mergedSendUuids : [])]) if (typeof u === 'string' && u) drawn.set(u, msg.id);\n        while (drawn.size > 256) drawn.delete(drawn.keys().next().value);   // MUTANT: the first form's cap\n", 'capped-256'), 'capped-256')).MessageManager;
  const m2 = bubblesOf2(trimmed, MessageManager), m2Rel = bubblesOf2(trimmed, CAPPED);
  ok(m2 === 1 && m2Rel === 2, `…and after 300 of the person's own records between the CLI's record and the carried copy: still ONE bubble (${m2}) — RED: the first form's 256-stamp cap lets the second bubble back (${m2Rel})`, { m2, m2Rel });
}

say('⑥ THE CENSUS — every write of a session\'s ring in the tree, each a row; a claude ring\'s goes through the one trim');
WD.section('⑥');
// [file, a needle its write lines hold, count, kind, why] — kind 'ring' = trimRing(…, <session> …) required: a claude chat's ring; the three
// writers every harness shares (the automatic resume's send, the person's send, a permission answer) write a codex or ACP ring through it
// too — one whose store keeps heads they only append to (B-54e3, 主开发 r15075; its row below, its scenes in test-attach-rebuild)
const WRITES = [
  ['server.js', 's.buffer = require(\'./src/chat-ring.js\').trimRing(s.buffer + JSON.stringify(userMsg) + \'\\n\', s, id);', 1, 'ring', 'the automatic resume\'s send (the fifth writer, r1488 (3))'],
  ['src/server/stdout/claude-stream-json.js', 'session.buffer = trimRing(session.buffer + kept(output), session, id);', 1, 'ring', 'the stream parser (`kept`: no line of letters, row B-f955)'],
  ['src/server/user-input.js', 'session.buffer = trimRing(session.buffer + JSON.stringify(userMsg) + \'\\n\', session, sessionId);', 1, 'ring', 'the person\'s send record'],
  ['src/server/user-input.js', 'session.buffer = trimRing(session.buffer + JSON.stringify(record) + \'\\n\', session, sessionId);', 1, 'ring', 'what the hub gives back of its own: what a Stop took (row B-b4bf), what its program never heard (row B-fea9)'],
  ['src/server/permission-answer.js', 'session.buffer = trimRing(session.buffer + payload + \'\\n\', session);', 1, 'ring', 'a permission answer'],
  ['src/server/bypass-auto-allow.js', 'session.buffer = trimRing(session.buffer + JSON.stringify(mark) + \'\\n\', session, id);', 1, 'ring', 'an auto-allow mark'],
  ['src/server/session-stdout.js', 'session.buffer += output;', 2, 'other', 'a chat backend with no stream protocol (raw passthrough) and a terminal: their own rings'],
  ['src/server/session-stdout.js', 'session.buffer = session.buffer.slice(-800000)', 1, 'other', 'the raw passthrough\'s own bound'],
  ['src/server/session-stdout.js', 'session.buffer = session.buffer.slice(0, session.buffer.length - catchUp.drop.length)', 2, 'other', 'a re-attach catch-up removes the read\'s partial last line from the END (no trim, no bound — lane bl-loop-a, B-cd4b)'],
  ['src/server/session-stdout.js', 'session.buffer = session.buffer.slice(0, session.buffer.length - gap.drop.length)', 1, 'other', 'the restore\'s fence: the partial last line the catch-up fed is removed from the END before the lost lines go through the parser (no trim, no bound — lane bl-loop-a, B-cd4b r1266, on the root 7b23daa71)'],
  ['src/server/session-stdout.js', 'session.buffer = session.buffer.slice(0, session.buffer.length - gx.drop.length)', 1, 'other', 'the restore\'s EXIT before the fence (B-5a4d r5852 (2)): the catch-up\'s partial last line removed from the END before the file\'s lines go through (no trim, no bound)'],
  ['src/server/session-stdout.js', 'session.buffer = session.buffer.slice(0, session.buffer.length - fence.rb.partial.length)', 1, 'other', 'an older ACP or Antigravity wrapper\'s gate: the read\'s partial last line leaves the END before a person\'s send can stand glued to it (no trim, no bound — B-54e3, 主开发 r15257)'],
  ['src/server/session-stdout.js', 'session.buffer += \'\\n\';', 1, 'other', 'a gate that opened without its gap: a half line of the read gets its line end, in every ring (holeHere — no trim, no bound — B-54e3, 主开发 r15182)'],
  ['src/server/session-stdout.js', 'session.buffer += catchUp.text;', 1, 'other', 'a terminal\'s catch-up'],
  ['src/server/session-stdout.js', 'session.buffer = session.buffer.slice(-50000)', 2, 'other', 'a terminal\'s ring (75 000 → 50 000)'],
  ['src/server/session-stdout.js', 'session.buffer = tail.toString(\'utf-8\').slice(-50000);', 1, 'other', 'a terminal\'s repaint from its buffer file'],
  ['src/server/stdout/acp-events.js', 'session.buffer += output;', 1, 'other', 'an ACP harness\'s ring'],
  ['src/server/stdout/acp-events.js', 'session.buffer = cut >= 0 ? session.buffer.slice(cut + 1) : \'\'', 1, 'other', 'an ACP harness\'s ring whose store keeps no head (1.2 MB → 800 KB at a line)'],
  ['src/server/stdout/acp-events.js', 'session.buffer = session.buffer.slice(c + 1);', 1, 'other', 'the ONE bound of an ACP ring whose store keeps heads (1.2 MB → 800 KB, at a line\'s end alone — B-54e3, 主开发 r15075 (d)): its cut is handed to the head first (src/server/journal-head.js)'],
  ['src/server/journal-head.js', 'session.buffer += \'\\n\';', 1, 'other', 'the same ring at an attach: a half line at its end gets its line end (noteHole — its rest was said to nobody; no trim, no bound — B-54e3, 主开发 r15132)'],
  ['src/server/stdout/codex-events.js', 'session.buffer += output;', 1, 'other', 'codex\'s ring'],
  ['src/server/stdout/codex-events.js', 'session.buffer = session.buffer.slice(-800000);', 1, 'other', 'codex\'s ring (1.2 MB → 800 KB)'],
];
const WRITE_RE = /\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\.buffer\s*(?:\+=|=(?!=))/g;
const codeFiles = (() => { const out = []; out.push('server.js');   /* a list, never a spawn argv: test-fixture-isolation reads the file name closed by a list bracket as one */ const walk = (d) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const rel = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'lib' && e.name !== 'agentd') walk(rel); } else if (/\.c?js$/.test(e.name)) out.push(rel); } }; walk('src'); return out; })();
function census(read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), rows = WRITES) {
  const red = [], seen = new Map();
  for (const f of codeFiles) {
    const src = read(f);
    if (!src.includes('.buffer')) continue;
    src.split('\n').forEach((line, i) => {
      const t = line.trim(); if (t.startsWith('//') || t.startsWith('*')) return;
      for (const m of line.matchAll(WRITE_RE)) {
        const rs = rows.filter((r) => r[0] === f && line.includes(r[1]));
        if (!rs.length) { red.push(`an UNROWED write of a session's ring: ${f}:${i + 1} «${t.slice(0, 120)}»`); continue; }
        for (const r of rs) { const key = r[0] + '\u0000' + r[1]; seen.set(key, (seen.get(key) || 0) + 1); if (r[3] === 'ring' && !/trimRing\([^;]+,\s*[A-Za-z_$][\w$]*\s*(?:,\s*[A-Za-z_$][\w$]*\s*)?\)/.test(line)) red.push(`${f}:${i + 1}: a claude ring's write not through trimRing(…, <session>)`); }
      }
    });
  }
  for (const r of rows) { const n = seen.get(r[0] + '\u0000' + r[1]) || 0; if (n !== r[2]) red.push(`${r[0]} «${r[1].slice(0, 60)}»: ${n} write(s), the row says ${r[2]}`); }
  return red;
}
{
  const red = census();
  ok(red.length === 0 && codeFiles.length > 300, `every write of a session's ring in ${codeFiles.length} hub files (every spelling: «<x>.buffer =» / «+=») is a row — the ${WRITES.filter((r) => r[3] === 'ring').length} writers of a ring through trimRing with their session, ${WRITES.filter((r) => r[3] === 'other').length} rows of the other rings named`, red.slice(0, 6));
  const sj = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  const relSrv = anchored(sj, "s.buffer = require('./src/chat-ring.js').trimRing(s.buffer + JSON.stringify(userMsg) + '\\n', s, id);", "s.buffer = (s.buffer + JSON.stringify(userMsg) + '\\n').slice(-500000);", 'release-fifth');
  const r5 = census((f) => (f === 'server.js' ? relSrv : fs.readFileSync(path.join(ROOT, f), 'utf8')));
  ok(r5.some((x) => x.includes('server.js') && x.includes('UNROWED')), 'RED: the release\'s fifth writer (the automatic resume\'s .slice(-500000)) in a copy of server.js is named', r5.slice(0, 2));
  const planted = census((f) => (f === 'src/server/permission-answer.js' ? fs.readFileSync(path.join(ROOT, f), 'utf8') + '\nfunction x(sess) { sess.buffer = sess.buffer.slice(-1000); }\n' : fs.readFileSync(path.join(ROOT, f), 'utf8')));
  ok(planted.some((x) => x.includes('src/server/permission-answer.js') && x.includes('UNROWED')), 'RED: a new write planted under another spelling (sess.buffer) is named', planted.slice(0, 2));
  // B-54e3 (主开发 r15075): A RING WHOSE STORE KEEPS HEADS IS ONLY APPENDED TO HERE — its text comes back whole, past any size; the mark is the
  // store's word, set where its stream is attached. RED: the same text of a ring without the mark is cut (what a send and an answer did to it)
  const long = lines(800000), kept = CR.trimRing(long, { _ringHeadKept: true }, 'chat-ring-suite'), cutTo = CR.trimRing(long, { _ringHeadKept: false }, 'chat-ring-suite');
  const evSrc = fs.readFileSync(path.join(ROOT, 'src/server/stdout/acp-events.js'), 'utf8');
  ok(long.length > CR.RING_MAX && kept === long && cutTo.length <= CR.RING_KEEP && evSrc.includes('    session._ringHeadKept = keepHead;'), `a ring whose store keeps heads is never cut by this trim (${long.length} chars in, ${kept.length} out), the mark set by acp-events from the store's word — RED: the same text without the mark is cut to ${cutTo.length}`, { long: long.length, kept: kept.length, cutTo: cutTo.length });
}
say('⑧ A DAEMON PIPE SESSION AFTER A HUB RESTART (the row\'s last item, r5680): its held message is drawn ONCE — bubble and strip row — from the wrapper\'s own file, the daemon re-attached at its END');
WD.section('⑧');
{
  const { spawn } = await import('node:child_process');
  const { ClaudeCodeAdapter } = require(path.join(ROOT, 'src/adapters/claude-code.js'));
  const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
  const STAND_IN = path.join(ROOT, 'scripts/fixtures/claude-stand-in-cli.cjs');
  const BR_REL = 'src/server/boot-restore.js', BR_SRC = fs.readFileSync(path.join(ROOT, BR_REL), 'utf8');
  const AT_END = "      const atEnd = typeof dm.pipeAttachEnd === 'function' && await dm.pipeAttachEnd().catch(() => false);\n";
  const RELROAD = require(M.write(BR_REL, anchored(BR_SRC, AT_END, "      const atEnd = false;   /* MUTANT: the release's re-open — no read, the history file's size as its offset */\n", 'pipe-release-road'), 'pipe-release-road'));
  const until = async (f, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!f(); };
  /** the page's history after an attach, COUNTED: the held message's bubbles and strip rows (drawOf's road) */
  const countOf = (buffer, id) => { const sm = new SS.SessionMessages({ cwd: HOME, backend: 'claude', buffer }, 'chat-ring-suite'); const mm = new MessageManager('chat-ring-suite'); mm.convertHistory(sm.raw()); return { bubbles: mm.messages.filter((m) => m.role === 'user' && m.webuiMsgId === id).length, rows: (mm._queue || []).filter((it) => it.msgId === id).length }; };
  const dir = path.join(HOME, 'pipe-hub'), META = path.join(dir, 'meta'), BUF = path.join(dir, 'buffers'), SOCK = path.join(dir, 'sockets');
  for (const d of [META, BUF, SOCK]) fs.mkdirSync(d, { recursive: true });
  const sock = 'cw-77-1', id = 'sess-77-1', HELD = 'msg-pipe-held-8', HELD_WORDS = 'please also look at the pipe session';
  // the hub's own record of a daemon pipe session: the fields ws-create writes for one (agentdPipe, its chat mode, backend, cwd, name)
  fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ agentdPipe: true, backend: 'claude', mode: 'chat', cwd: HOME, name: 'a pipe session', createdAt: Date.now() - 1000 }));
  // THE CONVERSATION's FILES, written by the REAL chat-wrapper over the stand-in CLI (a pipe session's wrapper writes the SAME files
  // under the SAME names as a dtach one — ws-create's R6 line): a turn whose tool runs until the run ends, and a message the person
  // typed behind it — held by the wrapper: its copy goes into its own history file, never to stdout
  const w = spawn(process.execPath, [path.join(ROOT, 'data/bin/chat-wrapper.js'), path.join(BUF, id + '.buf'), path.join(BUF, id + '.json'), process.execPath, STAND_IN], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STAND_IN_DELIVERED: path.join(dir, 'delivered.jsonl'), STAND_IN_LONG_MS: '5000', STAND_IN_RELEASE_FILE: path.join(dir, 'tool-never-released') } });
  const recs = []; let lb = '', relay = null;   // relay: a stand-in device that EMITS — the wrapper's stdout from its attach on (r5852 (5))
  w.stdout.setEncoding('utf8'); w.stderr.on('data', () => { });
  w.stdout.on('data', (d) => { if (relay) relay(Buffer.from(d)); });
  w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
  const histNow = () => { try { return fs.readFileSync(path.join(BUF, id + '.buf'), 'utf8'); } catch { return ''; } };
  let missed = null;
  const step = async (name, f, ms = 15000) => { if (missed) return false; const got = await until(f, ms); if (!got) missed = name; return got; };
  /** a hub RESTART over those files: the REAL boot-restore create() (a fresh instance each time), a stub device (as test-fork-groups' pipe re-open leg) */
  const reopen = async (BRmod, { says = true, exited, refuse = null, gate = null, windowLine = null } = {}) => {
    const opened = [], setups = [], warned = [], exits = [], activeSessions = new Map();
    const warn0 = console.warn, log0 = console.log; console.warn = (...a) => warned.push(a.join(' ')); console.log = () => { };
    try {
      const api = BRmod.create({
        rootDir: dir, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: 'none',
        activeSessions, sessionCounterRef: { value: 0 }, attachToDtach() { }, setupSessionPty(sess, sid, pty, opts) { setups.push({ sid, opts: opts || null }); if (gate) { gate.setupSessionPty(sess, sid, pty, opts); return; } sess.pty = pty; pty.onExit((e) => exits.push(e)); },   // the stub sets the session's pty as the real one does; `gate`: the REAL one
        readSessionMeta: (f) => { try { return JSON.parse(fs.readFileSync(path.join(META, f + '.json'), 'utf8')); } catch { return {}; } },
        writeSessionMeta() { }, deleteSessionMeta() { }, broadcastToSession() { }, broadcastActiveSessions() { }, refreshWebuiPids() { }, sbNoteServerOp() { },
        // the daemon's open answers as agentd's attach does: `pipe-session-open` with the child's exit when its record says one (r5757 (3))
        getHosts: () => ({ device: async () => ({ ...(says ? { pipeAttachEnd: async () => true } : {}), openPipeSession: async (o) => {
          opened.push(o);
          // r5852 (5): a line said INSIDE THE WINDOW (after the restore's read and catch-up, before the attach), through the wrapper's own road
          if (windowLine) { w.stdin.write(ad.formatChatInput(windowLine.words, windowLine.id).stdinPayload + '\n'); await until(() => histNow().includes(windowLine.id) && recs.some((r) => r.type === 'queue_changed' && (r.items || []).some((it) => it.msgId === windowLine.id)), 5000); }
          const handle = { pid: noProcessPid(1), sid: o.sid, ready: refuse ? Promise.reject(new Error(refuse)) : Promise.resolve({ pid: noProcessPid(1), existing: true, ...(exited !== undefined ? { exited } : {}) }), write: (x) => { if (gate) w.stdin.write(x); }, kill() { } };
          if (gate) relay = (b) => { try { if (handle.onData) handle.onData(b); } catch { } };   // the attach at its END: what is said from now
          return handle;
        } }) }),
        getDialBridge: () => null,
      });
      api.reopenPipeSession(sock, JSON.parse(fs.readFileSync(path.join(META, sock + '.json'), 'utf8')));   // r10230: no start re-opens a pipe session — the suite drives the re-open itself (kept for agentd.localPipeSessions' activation)
      await until(() => activeSessions.has(id) && setups.length > 0);
      await until(() => exited === undefined || exits.length > 0, 1000);   // the open's answer is read after its attach
      if (refuse) await until(() => { const ss = activeSessions.get(id); return !!(ss && ss._attachFailed); }, 1000);
    } finally { console.warn = warn0; console.log = log0; }
    const sess = activeSessions.get(id) || {};
    return { sess, opened, setups, warned, exits, draw: countOf(typeof sess.buffer === 'string' ? sess.buffer : '', HELD) };
  };
  try {
    await step('the wrapper wrote its session file', () => fs.existsSync(path.join(BUF, id + '.json')));
    w.stdin.write(ad.formatChatInput('TOOL-A LONGER- run a slow command', 'msg-pipe-a').stdinPayload + '\n');
    await step('the tool_use record', () => recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message?.content || []).includes('"tool_use"')));
    w.stdin.write(ad.formatChatInput(HELD_WORDS, HELD).stdinPayload + '\n');
    await step('the hold said (its queue record names it)', () => recs.some((r) => r.type === 'queue_changed' && (r.items || []).some((it) => it.msgId === HELD)));
    await step('the held copy in the wrapper\'s own history file', () => histNow().includes('"webui_copy"') && histNow().includes(HELD));
    ok(!missed, `the scene (the real wrapper over the stand-in): a turn running, a message held behind it, its copy in the wrapper's history file — ${missed ? 'MISSED: ' + missed : 'every step on its fact'}`, { missed });
    const hist = histNow();
    const NOW = await reopen(require(path.join(ROOT, BR_REL)));
    ok(NOW.opened.length === 1 && NOW.opened[0].offset === 'end' && NOW.sess.buffer === hist, `a hub restart, its daemon saying pipe-attach-end: the session is re-attached at its file's END (offset ${JSON.stringify(NOW.opened[0] && NOW.opened[0].offset)}) and its ring is the wrapper's own history file (${hist.length} chars)`, { opened: NOW.opened });
    ok(NOW.draw.bubbles === 1 && NOW.draw.rows === 1, `…the page draws the held message ONCE: ${NOW.draw.bubbles} bubble, ${NOW.draw.rows} strip row (its copy lives only in that file: it never went to stdout)`, NOW.draw);
    const o = NOW.setups[0] && NOW.setups[0].opts;
    ok(NOW.setups.length === 1 && !!o && o.catchUp === null && !!o.fence && NOW.sess._restoreBuf === null && !!NOW.sess._normalizer, '…attached as a dtach survivor is: its FENCE handed to the attach (this wrapper answers one), its catch-up NONE (read in the same turn as the read: nothing between them — the window is the fence\'s), the read\'s end cleared, the normalizer made', { opts: o && { catchUp: o.catchUp, fence: !!o.fence } });
    const OLD = await reopen(require(path.join(ROOT, BR_REL)), { says: false });
    ok(OLD.opened.length === 1 && typeof OLD.opened[0].offset === 'number' && OLD.sess.buffer === '' && OLD.warned.some((x) => x.includes('does not attach at its file\'s end (an older agent)')), `an OLDER daemon (no pipe-attach-end): the release's road kept — its offset the history file's size (${OLD.opened[0] && OLD.opened[0].offset}), nothing read beside its replay — and SAID`, { opened: OLD.opened, warned: OLD.warned });
    // r5757 (3): A CONVERSATION THAT HAD ENDED before the restart — attached at its END it brings nothing more, not even its exit line
    const END = await reopen(require(path.join(ROOT, BR_REL)), { exited: 0 });
    ok(END.exits.length === 1 && END.exits[0].exitCode === 0 && END.opened[0].offset === 'end', `a conversation that had ENDED before the restart: attached at its END nothing more comes (not even its exit line) — the hub ends it from the open's OWN answer (exited 0), on the shim's exit road, ONCE (${END.exits.length})`, { exits: END.exits });
    ok(NOW.exits.length === 0, '…and a running one is never ended by its open (its answer names no exit)', { exits: NOW.exits });
    const NOEND = require(M.write(BR_REL, anchored(BR_SRC, "      if (h.ready && typeof h.ready.then === 'function') h.ready.then(", "      if (false) h.ready.then(", 'pipe-ended-unread'), 'pipe-ended-unread'));
    const NE = await reopen(NOEND, { exited: 0 });
    ok(NE.exits.length === 0 && NE.opened[0].offset === 'end', 'RED: the open\'s answer unread — the ended conversation stays «running» after the restart (nothing more ever comes on a tail attached at its end)', { exits: NE.exits });
    // the follow (r5757): an attach the daemon REFUSED (its end could not be read) is SAID, and the session is the dtach road's failed attach
    const RF = await reopen(require(path.join(ROOT, BR_REL)), { refuse: 'the end of its output could not be read (ELOOP)' });
    ok(RF.sess.pty === null && RF.sess._attachFailed === 'the end of its output could not be read (ELOOP)' && RF.warned.some((x) => x.includes('its attach was refused (the end of its output could not be read (ELOOP))')), 'an attach the daemon REFUSED is SAID, and the session is the dtach road\'s failed attach: no pty, its reason kept (a send says it in those words), never an open handle with no word', { pty: RF.sess.pty, why: RF.sess._attachFailed, warned: RF.warned });
    // r5965 (5): TRUE WORDS by road — a send after a failed attach: a dtach survivor's attach IS tried again at that use; a daemon pipe's is not
    // tried again by any start (r10319: no start re-opens one — it waits for agentd.localPipeSessions' activation) (src/server/user-input.js, pinned by text: one sentence, the road its parameter)
    const UI = fs.readFileSync(path.join(ROOT, 'src/server/user-input.js'), 'utf8');
    ok(UI.includes("— ${session.agentdPipe ? 'no start re-opens a daemon pipe session: it waits for the activation of agentd.localPipeSessions' : 'it was tried again just now'}`") && !UI.includes("(${session._attachFailed}) — it was tried again just now` }"), 'r5965 (5): the send after a failed attach says what its road does — a pipe\'s «it is tried again at the hub\'s next start», a dtach survivor\'s «it was tried again just now» (never the dtach words for the pipe)');   // stale-pins: kept — an absence check: the dtach road's words never said for a pipe
    const SILENT = require(M.write(BR_REL, anchored(BR_SRC, "        console.warn(`[restore] daemon pipe session ${id}: its attach was refused (${why}) — not reconnected; a send says it`);\n        if (session.pty === shim) session.pty = null;\n        session._attachFailed = why;\n", "        void why;   /* MUTANT: slice 2's handler — the refusal unread */\n", 'pipe-refusal-silent'), 'pipe-refusal-silent'));
    const SR = await reopen(SILENT, { refuse: 'the end of its output could not be read (ELOOP)' });
    ok(!!SR.sess.pty && !SR.sess._attachFailed, 'RED: the refusal unread (slice 2\'s handler) — an open handle with no tail and no word: the session looks attached', { pty: !!SR.sess.pty, why: SR.sess._attachFailed });
    // r5852 (3): THE OFFSET IS CHOSEN AFTER THE CATCH-UP IS KNOWN — (a) a NEWER agent with a wrapper that answers NO fence (its sidecar
    // as an older wrapper writes it: no caps.fence) keeps the release's numeric offset, said
    const SIDE = path.join(BUF, id + '.json'), side0 = fs.readFileSync(SIDE, 'utf8');
    { const o2 = JSON.parse(side0); if (o2.caps) delete o2.caps.fence; fs.writeFileSync(SIDE, JSON.stringify(o2)); }
    let NF; try { NF = await reopen(require(path.join(ROOT, BR_REL))); } finally { fs.writeFileSync(SIDE, side0); }
    ok(NF.opened.length === 1 && typeof NF.opened[0].offset === 'number' && NF.sess.buffer === '' && NF.warned.some((x) => x.includes('its wrapper answers no fence')), `a NEWER agent with a wrapper that answers NO fence: the release's numeric offset (${NF.opened[0] && NF.opened[0].offset}), never «end» with nothing to join it — SAID`, { opened: NF.opened, warned: NF.warned });
    // (b) a catch-up SKIPPED (a whole rewrite of the history file between the read and the catch-up — the wrapper's own whole rewrite,
    // placed): the release's numeric offset, said. RED: the offset chosen before the catch-up (d4e56fb4a's form) — «end» with no fence
    const HIST = path.join(BUF, id + '.buf');
    const skipped = async (BRmod) => {
      const rf0 = fs.readFileSync, h0 = rf0.call(fs, HIST); let done = false;
      const rewrite = (p) => { if (!done && String(p) === HIST) { done = true; fs.writeFileSync(HIST, h0.subarray(0, h0.indexOf(10) + 1)); } };   // a whole rewrite that no longer holds the read's end (its guard): the catch-up skips
      // placed right after THE READ, whichever road it takes: the release's readFileSync, or (lane hub-loop-stalls unit 2 of (g), r6456)
      // the re-open's read off the loop by fs.promises (wrapperReadOffLoop) — the first read of the history file, then the rewrite
      const pr0 = fs.promises.readFile;
      fs.readFileSync = function (p, ...a) { const r = rf0.call(this, p, ...a); rewrite(p); return r; };
      fs.promises.readFile = async function (p, ...a) { const r = await pr0.call(this, p, ...a); rewrite(p); return r; };
      try { return await reopen(BRmod); } finally { fs.readFileSync = rf0; fs.promises.readFile = pr0; fs.writeFileSync(HIST, h0); }
    };
    const SK = await skipped(require(path.join(ROOT, BR_REL)));
    ok(SK.opened.length === 1 && typeof SK.opened[0].offset === 'number' && SK.warned.some((x) => x.includes('is not caught up') && x.includes('nothing would join an attach at its end')), `a catch-up NOT CAUGHT UP (the history file rewritten between the read and the catch-up): the release's numeric offset (${SK.opened[0] && SK.opened[0].offset}) — SAID`, { opened: SK.opened, warned: SK.warned });
    const EARLY = require(M.write(BR_REL, anchored(BR_SRC, '      const fenced = !!fence0;\n', '      const fenced = !!(R && R.restoreBuf && R.restoreBuf.fence);   /* MUTANT: the offset chosen before the catch-up is known */\n', 'pipe-offset-early'), 'pipe-offset-early'));
    const SKR = await skipped(EARLY);
    ok(SKR.opened.length === 1 && SKR.opened[0].offset === 'end' && !(SKR.setups[0] && SKR.setups[0].opts && SKR.setups[0].opts.fence), 'RED: the offset chosen before the catch-up — attached at «end» with NO fence: what is said in the window would be lost, and green', { opened: SKR.opened, opts: SKR.setups[0] && SKR.setups[0].opts });
    // r5852 (5): THROUGH THE REAL GATE — the real create(), the REAL setupSessionPty (src/server/session-stdout.js), a stand-in device that
    // EMITS (the wrapper's stdout from its attach on, its input to the wrapper): a message the person typed INSIDE THE WINDOW (after the
    // read, before the attach) is in the file only; the fence is asked at once, answered by the real wrapper, and the line drawn ONCE
    const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
    const engine = new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true });
    const SO = require(path.join(ROOT, 'src/server/session-stdout.js')).create({ rootDir: dir, BUFFERS_DIR: BUF, META_DIR: META, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(dir, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(), engine,
      checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null, agentEnv: () => ({}) });
    const W2ID = 'msg-pipe-window-9', W2_WORDS = 'and one typed inside the window';
    const LIVE = await reopen(require(path.join(ROOT, BR_REL)), { gate: SO, windowLine: { id: W2ID, words: W2_WORDS } });
    await until(() => typeof LIVE.sess.buffer === 'string' && LIVE.sess.buffer.includes(W2ID), 6000);
    relay = null;
    const lw = countOf(LIVE.sess.buffer, W2ID), lh = countOf(LIVE.sess.buffer, HELD);
    ok(LIVE.opened[0] && LIVE.opened[0].offset === 'end' && lw.bubbles === 1 && lw.rows >= 1 && lh.bubbles === 1 && !LIVE.warned.some((x) => /no fence came back/.test(x)), `THROUGH THE REAL GATE with a device that emits: the message typed INSIDE THE WINDOW (in the file only) is drawn ONCE (${lw.bubbles} bubble) through the real wrapper's fence, the held one still once (${lh.bubbles}) — no bound reached`, { lw, lh, warned: LIVE.warned });
    const REL = await reopen(RELROAD);
    ok(REL.draw.bubbles === 0 && REL.draw.rows === 0 && REL.opened.length === 1 && typeof REL.opened[0].offset === 'number', `RED: the release's re-open — nothing of the held message drawn (${REL.draw.bubbles} bubble, ${REL.draw.rows} strip row) and the daemon asked from the history file's size (${REL.opened[0] && REL.opened[0].offset}), an offset into another file`, REL.draw);
  } finally { await stopWrapper(w); }
}
for (const r of copiesCensus(M.files, M.dir, ROOT, { minCopies: 3, label: 'B-5a4d ring ' })) ok(r.pass, r.name + (r.pass ? '' : ' — ' + r.detail));

say(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
