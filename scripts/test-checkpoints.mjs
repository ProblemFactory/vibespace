#!/usr/bin/env node
// test-checkpoints (fast, PURE — B-437e, docs/design-harness-features.md §3.2: REWIND A CHAT CONVERSATION IN PLACE, tier
// one = the conversation). The owner ruled «conversation 与 files 都做» on 2026-09-07; this suite gates the door's model:
//   §1 THE ROW — src/backend-caps.js `checkpoints` on every harness (and NO_CAPS / a contributed harness): the closed key
//      set, files false everywhere (tier one never touches the working tree), a true row names its granularity and its
//      verb, a false row names neither; the client mirror (src/lib/agent-meta.js) carries the row on every caps literal
//      — the page's row is DERIVED from the server's (agent-meta reads capsOf), and the values are compared here (U2 entry
//      condition 1: a page still reading «off» when claude's row is on is red)
//   §2 THE VERDICT — src/rewind-door.js rewindVerdict over a table: every refusal reason reached, in its order; the drawn
//      door (rewindPointOf) agrees with the verdict on an idle live conversation
//   §3 THE PLAN — the cut is BEFORE the target (it and all after it go), rewound messages skipped, the newest person's
//      uuid named, the words for the composer; for the 'turn' road the plan's cut equals src/rewind-ops.js's own cut
//      for the same number of turns (what codex's record marks is what the press marked)
//   §4 THE ANSWER — the 13 refusal reasons read from the claude 2.1.322 binary, each with its class and the binary's own
//      «may be sent again»; an unknown reason and an error reply keep their text; the JSON-RPC road
//   §5 RED CONTROLS — four planted defects in a scratch copy of the module, each RED on the law it breaks; the release
//      b06f36e90 has no row (a COUNTED skip without git)
//   §6 THE CLAUDE ROAD (U2), in process over the REAL normalizer, adapter and server door: the wrapper's frame_stamp puts
//      the CLI record uuid on the person's bubble; the door refuses by name (a running / paused turn, a compaction, the
//      queue, no process, another harness, an agent card, no uuid) and writes NOTHING then; a yes writes ONE
//      rewind_conversation naming the target + the newest uuid; the CLI's answer cuts exactly the plan, ONE notice, ONE
//      rewind-answer with the composer words; a refusal / an error keep their reason and text and cut nothing; an answer
//      that is not ours is not read; the RELOAD — the CLI's transcript row last-prompt {rewound, cutUuid | leafUuid} cuts
//      the same, the twin records of one rewind cut once, an anchor this view lacks is SAID and marks nothing, a plain
//      last-prompt row is still no card
//   §7 THE REAL WRAPPER (data/bin/chat-wrapper.js against a stand-in CLI): an idle person frame reaches the CLI with a
//      uuid and the wrapper says it (frame_stamp, same uuid); a frame without a message id or with an origin is untouched
//   §8 RED CONTROLS (U2) — the release's wrapper stamps no idle frame; a normalizer copy that does not read our answer,
//      one that leaves last-prompt ignored — each RED on its law
//   §9 THE PAGE'S DOOR (U4), DOM-free: the REAL methods lifted out of src/lib/chat-renderers.js and src/lib/chat-view.js
//      over fake elements — the button only on a rewind point (the person's own message with its uuid, a harness with the
//      row, never a sub-agent viewer, never a message taken back), drawn when the uuid arrives, gone when struck; a click
//      while a turn runs says so and opens no dialog; the confirm names the count and that files stay; ONE ws frame; the
//      answer puts the words back only into an empty box; every refusal reason has its words; every word in zh + ja; the
//      CSS slot and the touch rule
//   §10 THE PERSON's GOAL PRESS behind the same fence (主开发 r2682): src/ws-handler.js's own set-goal case, lifted over stand-ins —
//      while a rewind is out a set, a clear and a resume are refused BY NAME (rewind-out, the seconds left) and NOTHING is written to
//      the CLI; reading the goal is never stopped; free again once the rewind answers or its minute has passed; the page gives the
//      typed /goal back into a free box and says why (the composer's and the view's own methods, lifted) — RED: the case unfenced
//   §9 also (row B-437e's follow, 主开发 r6573 + r6799): the four silent refusals of the typing road answered BY NAME (the real ws case:
//      one send-refused frame each; the page: the words back, the reason's sentence first, as text); words back ONCE (one refusal
//      twice; the connection-lost road then a refusal); the caret only in the box the person is in; three pictures during an open
//      edit wait out of the tray and come in when it closes; the edit cancelled after a stash; the three first-words lines — each
//      with its red
//   §9 also (主开发 r11325): G1 a send whose write failed leaves nothing that says it went (the real sender; RED this tip's order);
//      G2 one test of a scoped refusal on both sides (RED this tip's count); G3 a refused press never reads as a «message», for each
//      reason with the hub's own words; pictures given back alone say where they are (REDS this tip's words)
//   §9 also (主开发 r11400, G4 points 5 and 6): the sends the connection lost, judged at a resume once its replay is applied — landed,
//      queued, held by the socket, a press: kept; the rest given back once in G3's words; no drop or another answer: nothing judged
//      (REDS: the give-back before the replay; the queue row not read; the socket's held sends not read; the doubt kept)
//   §9 also (主开发 r11504, THE G4 FOLLOW): the judgement stands on a FACT FROM THE HUB — the resume names its doubtful ids, the hub's
//      answer (the real noteTaken / takenAnswerOf) lists those it took and its reach; a taken send whose create was dropped stays; an id
//      older than the reach and an answer with no field judge nothing; the take kept by the real sender; the codex goal filter spares a
//      person's send (REDS: the judgement on the ring alone; no reach; the take not kept; the filter unspared)
//   §9 also (主开发 r11607, T1–T4): the take kept where the write succeeded (a feed that throws after it: still TAKEN); the named ids
//      bounded before they are tested; a negative age not judged and the hub's reach on a clock that does not step; the goal filter
//      reads every spelling of a person's send id (REDS: the take after the feed; test then bound; the negative age judged; the
//      reach on the wall clock; the filter reading one spelling)
//   §9 also (主开发 r11634, the dead socket's early give-back): a pending send's words WAIT for the hub's word — out of the box at the
//      drop, the composer's own line says so, the draft store keeps them; not taken: back once; taken: nothing back, the pin cleared;
//      the hub cannot say: today's road once; text typed meanwhile never replaced; the bound counted only while the socket is dead
//      (REDS: the release's road at the drop; a bound that counts while the socket is up)
//   §9 also (主开发 r11684, the dead-socket unit's SHORT round): the wait's line stands through the view's own drop handler; the store
//      keeps the waiting words in front of what is typed (typed through the box's real input event) and no end puts them nowhere; the
//      bound counts only while the socket is really dead (the view's reconnect road: an attach in flight gives nothing back, an attach
//      never answered ends at the re-attach's own 30 s safety); awake and visible seconds only (hidden, slept: a wake's grace); a
//      closed window ends its wait; two waits (REDS: the unit's hideTyping; the store writing the box alone; the box left alone; the
//      pin alone at a take; today's re-attach reason; no end at the safety; hidden time counted; no wake grace; a late timer obeyed;
//      a dispose that leaves the wait)
//   §9 also (主开发 r11782): the wrapped writer is idempotent (a refused in-chat action during a wait, then taken: the store empty); the
//      wait's start writes the words whatever the box holds (REDS: the unit's wrapper; the unit's skip of a blank box)
//   §9 also (主开发 r11715): several sends given back at one judgement stand in the box in the order they were sent, what was typed
//      since last (RED: oldest first, each in front: the box reads them backwards)
import './scratch.mjs';   // FIRST (B-ba47): a suite that reads a home or loads a module that does takes the re-home before any of its code (§113 THE ROW: a NEW one takes the import)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice two (主开发 r12382): a group only through its record
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'b06f36e90'; // 2.369.407 — no checkpoints row, no door
const require = createRequire(import.meta.url);
let passed = 0, failed = 0, skipped = 0;
const ok = (c, msg, why = '') => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log('  ✓ ' + msg); } else { failed++; console.log('  ✗ ' + msg + (why ? ' — ' + why : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const say = (s) => console.log(s);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

const caps = require(path.join(REPO, 'src/backend-caps.js'));
const door = require(path.join(REPO, 'src/rewind-door.js')), { wordsBack } = require(path.join(REPO, 'src/assistant-note.js'));
const ops = require(path.join(REPO, 'src/rewind-ops.js'));

// The two shapes the roads declare (U2 claude, U3 codex) — the model is proven on them.
const MSG_ROW = Object.freeze({ conversation: true, files: false, granularity: 'message', redo: false, verb: 'rewind_conversation' });
const TURN_ROW = Object.freeze({ conversation: true, files: false, granularity: 'turn', redo: false, verb: 'thread/revert' });
const KEYS = ['conversation', 'files', 'granularity', 'redo', 'verb'];

say('— §1 the row');
{
  const ids = Object.keys(caps.BACKEND_CAPS);
  const rows = ids.map((id) => [id, caps.capsOf(id).checkpoints]);
  rows.push(['(unknown backend → NO_CAPS)', caps.capsOf('no-such-harness').checkpoints]);
  const contributed = caps.contributeCaps('test-checkpoints-plugin', { fork: false });
  rows.push(['(a contributed harness)', contributed.checkpoints]);
  caps.contributeCaps('test-checkpoints-plugin', null);
  for (const [id, row] of rows) {
    const shape = row && typeof row === 'object' && JSON.stringify(Object.keys(row)) === JSON.stringify(KEYS);
    const law = shape && row.files === false && row.redo === false
      && (row.conversation === true
        ? door.GRANULARITIES.includes(row.granularity) && typeof row.verb === 'string' && row.verb.length > 0
        : row.conversation === false && row.granularity === null && row.verb === null);
    ok(verdictOf(law), `${id}: checkpoints has the closed key set, files:false (tier one), a true row names granularity + verb, a false row neither`, JSON.stringify(row));
  }
  ok(ids.length >= 5 && verdictOf(['claude', 'codex', 'opencode', 'antigravity', 'shell'].every((id) => ids.includes(id))), 'the census saw every declared harness', ids.join(','));
  // A row turns true with its road (never a dead control): claude's is rewind_conversation, codex's thread/revert.
  ok(caps.capsOf('claude').checkpoints === caps.CLAUDE_CHECKPOINTS && JSON.stringify(caps.CLAUDE_CHECKPOINTS) === JSON.stringify(MSG_ROW),
    'claude offers the door — the row is the shape the model was proven on (message granularity, rewind_conversation)');
  ok(caps.capsOf('codex').checkpoints === caps.CODEX_CHECKPOINTS && JSON.stringify(caps.CODEX_CHECKPOINTS) === JSON.stringify(TURN_ROW),
    'codex offers the door — by the turn a message began, thread/revert (its road: test-codex-rewind-turns ⑨)');
  ok(verdictOf(rows.filter(([id]) => id !== 'claude' && id !== 'codex').every(([, r]) => r && r.conversation === false)), 'every other harness is off until its road is built');
  const bent = caps.contributeCaps('test-checkpoints-bent', { checkpoints: { conversation: true, files: true, granularity: 'message', redo: false, verb: 'x' } });
  const partial = caps.contributeCaps('test-checkpoints-partial', { checkpoints: { conversation: true } });
  const fine = caps.contributeCaps('test-checkpoints-fine', { checkpoints: { conversation: true, files: false, granularity: 'turn', redo: false, verb: 'x/revert' } });
  caps.contributeCaps('test-checkpoints-bent', null); caps.contributeCaps('test-checkpoints-partial', null); caps.contributeCaps('test-checkpoints-fine', null);
  ok(bent.checkpoints === caps.NO_CHECKPOINTS && partial.checkpoints === caps.NO_CHECKPOINTS && fine.checkpoints === caps.NO_CHECKPOINTS
    && caps.checkpointsRowOf({ conversation: true, files: false, granularity: 'turn', redo: false, verb: 'x/revert' }).conversation === true
    && caps.checkpointsRowOf({ conversation: true, files: true, granularity: 'message', redo: false, verb: 'x' }) === caps.NO_CHECKPOINTS
    && caps.setVerifiedCap('opencode', 'checkpoints', { conversation: true }) === false && caps.capsOf('opencode').checkpoints === caps.NO_CHECKPOINTS,
    'a contributed harness\'s row stays OFF (the page has no road for it yet); the shape judge keeps only a well-formed row; no prober flips a row (setVerifiedCap refuses)');
  ok(gateOf(Object.isFrozen(caps.NO_CHECKPOINTS)) && caps.capsOf('opencode').checkpoints === caps.NO_CHECKPOINTS,
    'the off row is ONE frozen object (opencode: its revert takes the FILES with the messages — no conversation-only door)');
  // ONE TABLE, NOT TWO (entry condition 1): the page's row IS the server's — compared by value over every page row
  const { BACKEND_META, backendFeatureCaps } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const metaIds = Object.keys(BACKEND_META).filter((id) => BACKEND_META[id].caps);
  caps.contributeCaps('test-checkpoints-page', { checkpoints: MSG_ROW });
  const off = [...metaIds, 'test-checkpoints-page'].filter((id) => backendFeatureCaps(id).checkpoints !== caps.capsOf(id).checkpoints);
  caps.contributeCaps('test-checkpoints-page', null);
  ok(metaIds.length >= 4 && off.length === 0 && backendFeatureCaps('no-such-harness').checkpoints === caps.capsOf('no-such-harness').checkpoints
    && backendFeatureCaps('claude').checkpoints.conversation === true,
    `the page's row is the server's, by value, on every page row (${metaIds.join(', ')}) and for an unknown harness — claude's is on there too`, off.join(','));
  const meta = read('src/lib/agent-meta.js');
  const literals = meta.split('\n').filter((l) => /^\s+caps: \{/.test(l));
  ok(literals.length >= 4 && verdictOf(literals.every((l) => /\bcheckpoints: serverCapsOf\('[a-z-]+'\)\.checkpoints,/.test(l))),
    `the page's caps literals DERIVE the row (checkpoints: serverCapsOf(<id>).checkpoints) — never a second copy (${literals.length})`,
    literals.filter((l) => !/serverCapsOf\('[a-z-]+'\)\.checkpoints/.test(l)).map((l) => l.trim().slice(0, 70)).join(' | '));
}

// A conversation as the normalizer holds it: the person's messages carry the CLI record uuid ('message') and the turn
// id ('turn'); agent cards, a notice, a mid-turn steer and a companion line are not rewind points.
const convo = () => [
  { id: 'c:1', role: 'user', uuid: 'U-a', turnId: 'T-1', content: [{ type: 'text', text: 'first ask' }] },
  { id: 'c:2', role: 'assistant', uuid: 'A-1', content: [{ type: 'text', text: 'ok' }] },
  { id: 'c:3', role: 'user', uuid: 'U-b', turnId: 'T-2', content: [{ type: 'text', text: 'second ask' }, { type: 'image', src: 'x' }] },
  { id: 'c:4', role: 'assistant', uuid: 'A-2', content: [{ type: 'tool_call', toolName: 'Edit' }] },
  { id: 'c:5', role: 'user', uuid: 'U-s', midTurn: true, content: [{ type: 'text', text: 'a steer into the turn' }] },
  { id: 'c:6', role: 'system', noticeKind: 'compacted', content: [{ type: 'text', text: 'note' }] },
  { id: 'c:7', role: 'user', uuid: 'U-c', turnId: 'T-3', content: [{ type: 'text', text: 'third ask' }] },
  { id: 'c:8', role: 'assistant', uuid: 'A-3', content: [{ type: 'text', text: 'done' }] },
];

const SUMMARY_WORDS = 'This session is being continued from a previous conversation that ran out of context.';
// The laws, as a function of the module — §5 runs the same checks against planted defects.
function laws(D) {
  const bad = [];
  const m = convo();
  const idle = { live: true };
  const cases = [
    ['ok', MSG_ROW, m[2], idle, null],
    ['not-offered', caps.NO_CHECKPOINTS, m[2], idle, 'not-offered'],
    ['not-offered beats every state', caps.NO_CHECKPOINTS, m[2], { live: false, turnRunning: true }, 'not-offered'],
    ['an agent card', MSG_ROW, m[1], idle, 'not-a-point'],
    ['a notice', MSG_ROW, m[5], idle, 'not-a-point'],
    ['a mid-turn steer', MSG_ROW, m[4], idle, 'not-a-point'],
    ['afloat (held by the wrapper)', MSG_ROW, { ...m[2], afloat: true }, idle, 'not-a-point'],
    ['a companion line', MSG_ROW, { ...m[2], startsTurn: false }, idle, 'not-a-point'],
    ['a synthetic record', MSG_ROW, { ...m[2], synthetic: true }, idle, 'not-a-point'],
    ['a peer\'s message', MSG_ROW, { ...m[2], originKind: 'peer-message' }, idle, 'not-a-point'],
    ['a task notification', MSG_ROW, { ...m[2], originKind: 'task-notification' }, idle, 'not-a-point'],
    ['a compaction\'s summary, by its record\'s mark', MSG_ROW, { ...m[2], summary: true }, idle, 'not-a-point'],
    ['the summary\'s words with no word of who typed them (a paste in a terminal)', MSG_ROW, { ...m[2], content: [{ type: 'text', text: SUMMARY_WORDS }] }, idle, null],
    ['the same words, typed by the person', MSG_ROW, { ...m[2], typed: true, content: [{ type: 'text', text: SUMMARY_WORDS }] }, idle, null],
    ['the auto-resume continue', MSG_ROW, { ...m[2], originKind: 'auto-resume' }, idle, 'not-a-point'],
    ['an earlier member of a batch the CLI ran as one record', MSG_ROW, { ...m[2], batchOf: 'U-z' }, idle, 'not-a-point'],
    ['taken back beats not-a-point', MSG_ROW, { ...m[1], rewound: 'rollback' }, idle, 'already-rewound'],
    ['one that a compaction left behind, whatever the conversation does', MSG_ROW, { ...m[2], compacted: true }, { live: true, turnRunning: true, compacting: true }, 'compacted-away'],
    ['one taken back before it', MSG_ROW, { ...m[2], compacted: true, rewound: 'rollback' }, idle, 'already-rewound'],
    ['no uuid beats stopped', MSG_ROW, { ...m[2], uuid: null }, { live: false }, 'no-target-id'],
    ['a running turn beats a compaction', MSG_ROW, m[2], { live: true, turnRunning: true, compacting: true, queued: 1 }, 'turn-running'],
    ['a compaction beats the queue', MSG_ROW, m[2], { live: true, compacting: true, queued: 1 }, 'compacting'],
    ['no state said is stopped (fail closed)', MSG_ROW, m[2], {}, 'stopped'],
    ['taken back already', MSG_ROW, { ...m[2], rewound: 'rollback' }, idle, 'already-rewound'],
    ['no uuid yet', MSG_ROW, { ...m[2], uuid: null }, idle, 'no-target-id'],
    ['turn road without a turn id', TURN_ROW, { ...m[2], turnId: undefined }, idle, 'no-target-id'],
    ['turn road ok', TURN_ROW, m[2], idle, null],
    ['stopped', MSG_ROW, m[2], { live: false }, 'stopped'],
    ['stopped beats busy', MSG_ROW, m[2], { live: false, turnRunning: true }, 'stopped'],
    ['turn running', MSG_ROW, m[2], { live: true, turnRunning: true }, 'turn-running'],
    ['compacting', MSG_ROW, m[2], { live: true, compacting: true }, 'compacting'],
    ['queued', MSG_ROW, m[2], { live: true, queued: 2 }, 'queued'],
  ];
  const reached = new Set();
  for (const [name, row, msg, st, want] of cases) {
    const v = D.rewindVerdict(row, msg, st);
    const got = v.ok ? null : v.reason;
    if (got !== want) bad.push(`verdict:${name} (want ${want}, got ${got})`);
    if (!v.ok) { reached.add(v.reason); if (!D.ANSWER_CLASSES.includes(v.cls)) bad.push(`verdict-class:${name}`); }
    if (JSON.stringify(st) === JSON.stringify(idle) && D.rewindPointOf(row, msg) !== v.ok) bad.push(`point-agrees:${name}`);
  }
  for (const r of Object.keys(D.REWIND_REFUSALS)) if (!D.DOOR_REASONS.includes(r) && !reached.has(r)) bad.push(`refusal-unreached:${r}`);
  // the plan
  const p = D.rewindPlanOf(MSG_ROW, m, 'c:3', { live: true });
  if (!p.ok) bad.push('plan:ok');
  else {
    if (JSON.stringify(p.ids) !== JSON.stringify(['c:3', 'c:4', 'c:5', 'c:6', 'c:7', 'c:8'])) bad.push(`plan:cut-before-target (${p.ids})`);
    if (p.prompts !== 2) bad.push(`plan:prompts (${p.prompts})`);
    if (p.turns !== 2) bad.push(`plan:turns (${p.turns})`);
    const pn = D.rewindPlanOf(MSG_ROW, [...m, { id: 'c:9', role: 'user', originKind: 'task-notification', content: [{ type: 'text', text: '<task-notification>' }] }], 'c:3', { live: true });
    if (pn.turns !== 3 || pn.prompts !== 2) bad.push(`plan:every-turn-counted (${pn.turns}/${pn.prompts})`);
    if (p.targetId !== 'U-b' || p.targetMsgId !== 'c:3') bad.push('plan:target');
    if (p.lastSeenUuid !== 'U-c') bad.push(`plan:last-seen (${p.lastSeenUuid})`);
    if (p.prefillText !== 'second ask') bad.push(`plan:prefill (${p.prefillText})`);
    if (p.count !== p.ids.length) bad.push('plan:count');
  }
  // THE NEWEST MESSAGE THAT GOES, named to a reader who is not at the end: the person's own or the agent's, in one short line. A step of the agent without words and a row no
  // person wrote are passed over; a message of the person's without words (a picture alone) ends the look: an older one is never called the newest
  {
    const c = (id, role, text, over = {}) => ({ id, role, content: [text === null ? { type: 'tool_use', name: 'Read' } : { type: 'text', text }], ...over });
    const l = [c('k1', 'user', 'ask'), c('k2', 'assistant', 'the answer'), c('k3', 'user', 'and\n  then'), c('k4', 'assistant', null), c('k5', 'user', '<task-notification>', { originKind: 'task-notification' })];
    const of = (ids, from = 'k1', list = l) => { const n = D.newestGoingOf(list, ids, from, (m) => (m.originKind ? null : m.content.filter((x) => x.type === 'text').map((x) => x.text).join('\n'))); return n ? `${n.yours ? 'yours' : 'agent'}:${n.text}${n.behind ? ' (behind)' : ''}` : '-'; }, every = l.map((x) => x.id);
    const got = [of(every), of(['k1', 'k2']), of(every, 'k3'), of(['k1']), of([])].join(' | '), cut = of(['k1', 'k2'], 'k1', [l[0], c('k2', 'assistant', '\u{1F600}'.repeat(500))]), bare = of(['k1', 'k2', 'k6'], 'k1', [l[0], l[1], { id: 'k6', role: 'user', content: [{ type: 'image' }] }]);
    if (got !== 'yours:and then | agent:the answer | agent:the answer | - | -') bad.push(`plan:the-newest-that-goes (${got})`);
    if (cut !== `agent:${'\u{1F600}'.repeat(119)}…`) bad.push(`plan:the-newest-in-one-short-line (${[...cut].length})`);
    if (bare !== '-') bad.push(`plan:a-picture-alone-is-the-newest (${bare})`);
    // …the one SAID last: two from above the list's begin stand behind it in the list
    const up = [c('k8', 'user', 'the first of all', { saidAbove: true, ts: 1 }), c('k9', 'user', 'the second', { saidAbove: true, ts: 2 })], late = of(['k8', 'k9', 'k1', 'k2'], 'k8', [l[0], l[1], ...up]);
    if (!/^agent:the answer( \(behind\))?$/.test(late)) bad.push(`plan:the-newest-that-goes-is-the-last-said (${late})`);
    // …and that the end of the list does not show it is said with it; one that stands last there is shown by it
    const last = of(['k8', 'k9', 'k1', 'k2', 'k7'], 'k8', [l[0], l[1], ...up, c('k7', 'user', 'and last')]);
    if (!late.endsWith(' (behind)') || last !== 'yours:and last') bad.push(`plan:the-newest-is-not-at-the-end (${late} | ${last})`);
  }
  // after the cut is marked (the view's own marking), a second press skips what is gone and names the newest LIVE uuid
  const m2 = convo();
  ops.applyRewound(m2, ['c:7', 'c:8'], 'rollback');
  const p2 = D.rewindPlanOf(MSG_ROW, m2, 'c:1', { live: true });
  if (!p2.ok || JSON.stringify(p2.ids) !== JSON.stringify(['c:1', 'c:2', 'c:3', 'c:4', 'c:5', 'c:6'])) bad.push(`plan:skips-rewound (${p2.ids})`);
  if (p2.ok && p2.lastSeenUuid !== 'U-s') bad.push(`plan:last-seen-live (${p2.lastSeenUuid})`);
  const p3 = D.rewindPlanOf(MSG_ROW, m2, 'c:7', { live: true });
  if (p3.ok || p3.reason !== 'already-rewound') bad.push('plan:rewound-target');
  // a compaction's summary (主开发 r16544, r16555: the program keeps it) stands behind the target, last in the list: not taken, not counted, and not the newest message
  // read; the page that shows no more than the summary has missed nothing, one whose newest is the question before is behind
  const paste = { id: 'c:sum', role: 'user', uuid: 'U-sum', content: [{ type: 'text', text: SUMMARY_WORDS }] }, mS = [...m, { ...paste, summary: true }];
  const pS = D.rewindPlanOf(MSG_ROW, mS, 'c:3', { live: true });
  if (!pS.ok || JSON.stringify(pS.ids) !== JSON.stringify(p.ids) || pS.prompts !== 2 || pS.turns !== 2 || pS.count !== p.count) bad.push(`plan:the-summary-stands (${pS.ids}, ${pS.prompts}/${pS.turns})`);
  if (pS.lastSeenUuid !== 'U-c') bad.push(`plan:the-summary-is-no-last-seen (${pS.lastSeenUuid})`);
  const page = (u) => { const r = D.rewindPlanOf(MSG_ROW, mS, 'c:3', { live: true, pageLastSeenUuid: u }); return r.ok ? 'ok' : r.reason; };
  const pT = D.rewindPlanOf(MSG_ROW, mS, 'c:sum', { live: true });
  if (pT.ok || pT.reason !== 'not-a-point') bad.push(`plan:the-summary-is-no-target (${pT.ok ? pT.ids : pT.reason})`);
  if (page('U-sum') !== 'ok' || page('U-c') !== 'ok') bad.push(`plan:a-page-of-the-end-alone (${page('U-sum')}, ${page('U-c')})`);
  // …and behind the newest question may stand one from above the list's begin: a page that names it has drawn the end
  const pU = D.rewindPlanOf(MSG_ROW, [...m, { id: 'c:up', role: 'user', uuid: 'U-up', saidAbove: true, content: [{ type: 'text', text: 'an older one' }] }, mS.at(-1)], 'c:3', { live: true, pageLastSeenUuid: 'U-up' });
  if (!pU.ok || pU.lastSeenUuid !== 'U-c') bad.push(`plan:a-page-of-the-end-alone (one from above: ${pU.ok ? pU.lastSeenUuid : pU.reason})`);
  // …the press on that one takes what was said after it, and that is drawn above it: the plan says so. Nothing there that goes, another target, or a turn whose own cards stand there: no
  const upper = { id: 'c:up', role: 'user', uuid: 'U-up', saidAbove: true, ts: 1, content: [{ type: 'text', text: 'an older one' }] }, tells = (list, id, row = MSG_ROW, more = {}) => { const x = D.rewindPlanOf(row, list, id, { live: true, ...more }); return x.ok ? x.above === true : x.reason; };
  const above = [tells([...m, upper], 'c:up'), tells([mS.at(-1), upper], 'c:up'), tells([...m, upper], 'c:3'), tells(m, 'c:3', TURN_ROW, { takenFrom: () => ({ ids: ['c:1', 'c:3'], turns: 1 }) })].join();
  if (above !== 'true,false,false,false') bad.push(`plan:what-goes-is-drawn-above-it (${above})`);
  // …a summary by its record's mark, whatever its words, and by its words where the stream says no more than that nobody typed it
  for (const [as, card] of [['its mark', { ...paste, summary: true, content: [{ type: 'text', text: 'other words' }] }], ['the stream', { ...paste, synthetic: true }]]) {
    const r = D.rewindPlanOf(MSG_ROW, [...m, card], 'c:3', { live: true });
    if (!r.ok || JSON.stringify(r.ids) !== JSON.stringify(p.ids) || r.lastSeenUuid !== 'U-c') bad.push(`plan:a-summary-by-${as} (${r.ids}, ${r.lastSeenUuid})`);
  }
  // …and the same words with neither are a message of the person's (主开发 r16613): taken, counted, and the newest one read
  const pP = D.rewindPlanOf(MSG_ROW, [...m, paste], 'c:3', { live: true });
  if (!pP.ok || JSON.stringify(pP.ids) !== JSON.stringify([...p.ids, 'c:sum']) || pP.prompts !== 3 || pP.lastSeenUuid !== 'U-sum') bad.push(`plan:a-paste-is-a-message (${pP.ids}, ${pP.prompts}, ${pP.lastSeenUuid})`);
  if (page('U-s') !== 'page-behind' || page(null) !== 'page-behind') bad.push(`plan:a-page-behind (${page('U-s')}, ${page(null)})`);
  const p4 = D.rewindPlanOf(MSG_ROW, m, 'c:404', { live: true });
  if (p4.ok || p4.reason !== 'target-not-found') bad.push('plan:not-found');
  const p5 = D.rewindPlanOf(MSG_ROW, m, 'c:3', { live: true, turnRunning: true });
  const p6 = D.rewindPlanOf(MSG_ROW, m, 'c:3', {});
  if (p6.ok || p6.reason !== 'stopped') bad.push('plan:fails-closed');
  if (p5.ok || p5.reason !== 'turn-running') bad.push('plan:verdict-inside');
  // the turn road: the target is named by its turn id, the cut is the target and all after it (the mid-turn steer goes
  // with its turn); the newest message is named by OUR id of it, since the harness asks for none. (rewind-ops' rewoundByTurns — the
  // reader of an older codex's rollback record — counts a steered message as a turn; the turn road names the turn by its id.)
  const pt = D.rewindPlanOf(TURN_ROW, m, 'c:3', { live: true });
  if (!pt.ok || pt.targetId !== 'T-2' || JSON.stringify(pt.ids) !== JSON.stringify(['c:3', 'c:4', 'c:5', 'c:6', 'c:7', 'c:8']) || pt.prompts !== 2) bad.push(`plan:turn-road (${pt.ids})`);
  if (pt.lastSeenUuid !== 'c:7') bad.push(`plan:turn-last-seen (${pt.lastSeenUuid})`);
  // …and where the harness's own reader knows which cards a turn takes with it, that is the plan: never the place on the page
  const po = D.rewindPlanOf(TURN_ROW, m, 'c:3', { live: true, takenFrom: (t) => (t === 'T-2' ? { ids: ['c:3', 'c:6'], turns: 5 } : null) });
  if (!po.ok || JSON.stringify(po.ids) !== '["c:3","c:6"]' || po.count !== 2 || po.turns !== 5) bad.push(`plan:turn-own-cards (${po.ids}, ${po.turns})`);
  const pw = D.rewindPlanOf(TURN_ROW, mS, 'c:3', { live: true, takenFrom: () => ({ ids: ['c:3', 'c:sum'], turns: 1 }) });
  if (!pw.ok || JSON.stringify(pw.ids) !== '["c:3","c:sum"]') bad.push(`plan:turn-own-cards-whatever-they-are (${pw.ids})`);
  const behind = (seen) => D.rewindPlanOf(TURN_ROW, m, 'c:3', { live: true, pageLastSeenUuid: seen });
  if (behind('c:3').reason !== 'page-behind' || behind(null).reason !== 'page-behind' || !behind('c:7').ok) bad.push('plan:turn-page-behind');
  // …from an older part of the conversation the page names the newest CARD it has shown as well: none of the person's messages may stand past it
  for (const [row, seen] of [[TURN_ROW, 'c:3'], [MSG_ROW, 'U-b']]) {
    const part = (shownTo) => { const x = D.rewindPlanOf(row, m, 'c:3', { live: true, pageLastSeenUuid: seen, pageShownTo: shownTo }); return x.ok ? 'ok' : x.reason; }, got = ['c:8', 'c:7', 'c:6', 'c:404', null].map(part).join();
    if (got !== 'ok,ok,page-behind,page-behind,page-behind') bad.push(`plan:shown-to-the-newest-card (${got})`);
    // …«past it» as the page is drawn: one from above the list's begin, said before them all, stands behind the newest card shown; a compaction's summary there is no message of theirs
    const past = (card, shownTo) => { const x = D.rewindPlanOf(row, [...m, card], 'c:3', { live: true, pageLastSeenUuid: seen, pageShownTo: shownTo }); return x.ok ? 'ok' : x.reason; }, up = { id: 'c:up', role: 'user', uuid: 'U-up', turnId: 'T-0', saidAbove: true, ts: 1, content: [] };
    if (past(up, 'c:8') !== 'page-behind' || past(up, 'c:up') !== 'ok') bad.push(`plan:shown-to-one-from-above (${past(up, 'c:8')}, ${past(up, 'c:up')})`);
    if (past({ ...paste, summary: true }, 'c:8') !== 'ok') bad.push(`plan:shown-to-before-the-summary (${past({ ...paste, summary: true }, 'c:8')})`);
    // …and a page that draws the end names what stands last there, by either name
    const end = D.rewindPlanOf(row, [...m, up], 'c:3', { live: true, pageLastSeenUuid: row === TURN_ROW ? 'c:up' : 'U-up' });
    if (!end.ok) bad.push(`plan:${row === TURN_ROW ? 'turn-' : ''}a-page-of-the-end-alone (${end.reason})`);
  }
  // the answer
  const okA = D.rewindAnswerOf('message', { rewound: true, targetMessageUuid: 'U-b', prefillText: 'second ask', precedingAssistantUuid: 'A-1' });
  if (!okA.ok || okA.prefillText !== 'second ask' || okA.targetUuid !== 'U-b') bad.push('answer:ok');
  for (const [r, row] of Object.entries(MEASURED)) {
    const a = D.rewindAnswerOf('message', { rewound: false, prefillText: null, precedingAssistantUuid: null, error: row.text, reason: r });
    if (a.ok || a.reason !== r || a.retry !== row.retry || a.cls !== row.cls || a.text !== row.text) bad.push(`answer:${r}`);
  }
  const lim = D.rewindAnswerOf('message', { rewound: false, error: 'usage limited', reason: 'usage_limited', target_not_found: true });
  if (lim.ok || lim.reason !== 'usage_limited' || lim.targetNotFound !== true) bad.push('answer:usage-limited-keeps-target-not-found');
  const un = D.rewindAnswerOf('message', { rewound: false, error: 'a new reason', reason: 'brand_new' });
  if (un.ok || un.reason !== 'cli-other' || un.cliReason !== 'brand_new' || un.text !== 'a new reason' || un.cls !== 'other') bad.push('answer:unknown-kept');
  const er = D.rewindAnswerOf('message', { error: 'Unsupported control request subtype: rewind_conversation' });
  if (er.ok || er.reason !== 'cli-error' || !/Unsupported/.test(er.text || '')) bad.push('answer:error-text');
  const none = D.rewindAnswerOf('message', null);
  if (none.reason !== 'no-answer' || none.retry !== false) bad.push('answer:none-is-not-resent');
  if (!D.rewindAnswerOf('turn', { result: { thread: {} } }).ok) bad.push('answer:rpc-ok');
  const re = D.rewindAnswerOf('turn', { error: { code: -32600, message: 'thread/revert only supports paginated threads' } });
  if (re.ok || re.reason !== 'cli-error' || !/paginated/.test(re.text || '')) bad.push('answer:rpc-error');
  // our own wrapper asked nothing: it names one of OUR reasons, and a word this door does not know is kept
  const rf = D.rewindAnswerOf('turn', { refused: 'turn-running' }), rq = D.rewindAnswerOf('turn', { refused: 'queue-unread' }), rw = D.rewindAnswerOf('turn', { refused: 'a-new-word' });
  if (rf.ok || rf.reason !== 'turn-running' || rf.cls !== 'busy' || rf.retry !== true || rq.ok || rq.cls !== 'failed' || rq.retry !== false) bad.push('answer:refused-by-our-wrapper');
  if (rw.ok || rw.reason !== 'cli-other' || rw.text !== 'a-new-word') bad.push('answer:refused-unknown-kept');
  for (const a of [un, er, re, rf, rq, rw]) if (!D.ANSWER_CLASSES.includes(a.cls)) bad.push(`answer:class-closed (${a.cls})`);
  return bad;
}

// THE CAPTURED ORACLE (entry condition 2): what claude 2.1.322 states about its rewind_conversation — read from its
// program file as BYTES by scripts/measure-claude-rewind.mjs (never run), with the version and the file's sha256. The
// module's table is judged against it; our CLASS for each reason is ours (src/rewind-door.js), the CLI's words and its
// «may be sent again» are the capture's.
const CAPTURE = JSON.parse(read('scripts/fixtures/claude-cli/2.1.322-rewind-conversation.json'));
const MEASURED = Object.fromEntries(Object.entries(CAPTURE.reasons).map(([k, v]) => [k, { cls: (door.CLAUDE_REWIND_REASONS[k] || {}).cls, retry: v.retry, text: v.text }]));

say('— §2–§4 the verdict, the plan, the answer');
{
  const bad = laws(door);
  ok(bad.length === 0, 'every law holds on the tree: the verdict table (each refusal reached; two reasons at once say the first in order; only the person\'s own messages; the drawn door agrees), the plan (cut before the target, rewound skipped, newest live uuid, the composer words, no stated state = stopped; the turn road by turn id), the answer (13 measured reasons with the CLI\'s own words, unknown + error texts kept, no answer is never resent, the JSON-RPC road)', bad.join(' | '));
  ok(JSON.stringify(Object.keys(door.CLAUDE_REWIND_REASONS).sort()) === JSON.stringify(Object.keys(CAPTURE.reasons).sort())
    && verdictOf(Object.entries(CAPTURE.reasons).every(([k, v]) => door.CLAUDE_REWIND_REASONS[k].retry === v.retry)),
    `the module's reasons and their «may be sent again» are exactly the CAPTURE's (${CAPTURE.cli}, sha256 ${String(CAPTURE.programSha256).slice(0, 12)}) — no more, none missing, none moved`, Object.keys(door.CLAUDE_REWIND_REASONS).join(','));
  ok(CAPTURE.cli === '2.1.322' && gateOf(/^[0-9a-f]{64}$/.test(CAPTURE.programSha256)) && CAPTURE.request.subtype === caps.CLAUDE_CHECKPOINTS.verb
    && gateOf(['target_message_uuid', 'last_seen_user_message_uuid', 'interrupt_if_running'].every((f) => CAPTURE.request.fields.includes(f)))
    && gateOf(['rewound', 'targetMessageUuid', 'prefillText'].every((f) => CAPTURE.reply.done.includes(f))) && gateOf(['rewound', 'reason', 'error'].every((f) => CAPTURE.reply.refused.includes(f)))
    && CAPTURE.persist.row === 'last-prompt' && CAPTURE.persist.writtenBeforeTheLastCheck === true && CAPTURE.persist.healRow.explicit === true && gateOf(/^tengu_/.test(CAPTURE.persist.cutUuidFlag))
    && typeof CAPTURE.persist.healRow.writtenBy === 'string' && CAPTURE.persist.ordinaryRowExplicit === false && gateOf(CAPTURE.persist.writers.some((w) => w.explicit && w.leafUuid === 'null'))
    && verdictOf(CAPTURE.request.fields.includes('expires_at')),
    'the capture names the verb the claude row names, the request fields the door writes, the reply fields the normalizer reads, the transcript row it cuts from and the heal row after it');
  ok(gateOf(/MEASURED by scripts\/measure-claude-rewind\.mjs/.test(CAPTURE._note)) && gateOf(fs.existsSync(path.join(REPO, 'scripts/measure-claude-rewind.mjs'))) && !/child_process|worker_threads|\b(?:spawn|spawnSync|execFile|execFileSync|execSync|fork)\(/.test(read('scripts/measure-claude-rewind.mjs')),
    'the capture is the measuring script\'s (it READS the program file; it starts no process)');
  ok(gateOf(Object.values(door.REWIND_REFUSALS).every((c) => door.ANSWER_CLASSES.includes(c))) && verdictOf(Object.values(door.CLAUDE_REWIND_REASONS).every((r) => door.ANSWER_CLASSES.includes(r.cls))),
    'every refusal and every CLI reason lands in the closed class set the page words');
  const src = read('src/rewind-door.js');
  const reqs = [...src.replace(/^\s*\/\/.*$/gm, '').matchAll(/require\('([^']+)'\)/g)].map((x) => x[1]);
  const cutSrc = read('src/rewind-cut.js');
  ok(JSON.stringify(reqs) === '["./rewind-cut.js"]' && JSON.stringify([...cutSrc.replace(/^\s*\/\/.*$/gm, '').matchAll(/require\('([^']+)'\)/g)].map((x) => x[1])) === '["./assistant-note.js"]' && !/\bbackend\b\s*[!=]==/.test(src + cutSrc),
    'PURE: the door requires only src/rewind-cut.js, which requires only src/assistant-note.js (who wrote a card); neither asks a backend id', reqs.join(','));
}

say('— §5 red controls');
{
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-checkpoints-'));
  process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });
  const DOOR_FILES = ['src/rewind-door.js', 'src/rewind-cut.js'];   // the door and the one file it requires: a copy beside a copy; what that one requires is the product's own
  const NOTE = "require('./assistant-note.js')", beside = (f, s) => (f === 'src/rewind-cut.js' ? editAnchor(s, NOTE, `require(${JSON.stringify(path.join(REPO, 'src/assistant-note.js'))})`, f) : s);
  const MUTANTS = [
    ['the verdict forgets a running turn', "  if (state.turnRunning) return no('turn-running');\n", '', 'verdict:turn running'],
    ['the cut lands AFTER the target', '  for (let i = goes ? 0 : at < 0 ? early : at; i < list.length; i++) {', '  for (let i = goes ? 0 : at + 1; i < list.length; i++) {', 'plan:cut-before-target'],
    ['the newest uuid counts a taken-back message', "const wasRead = (m, by = 'uuid') => !!m && m.role === 'user' && !m.rewound &&", "const wasRead = (m, by = 'uuid') => !!m && m.role === 'user' &&", 'plan:last-seen-live', 'src/rewind-cut.js'],
    ['any card the page has shown is taken for the newest', '!(shownTo >= 0 && newestAt() <= shownTo)', '!(shownTo >= 0)', 'plan:shown-to-the-newest-card'],
    ['a page that has not drawn a message from above the begin has shown all', 'const i = newestSeenAt(checkpoints, drawn);', 'const i = newestSeenAt(checkpoints, list);', 'plan:shown-to-one-from-above'],   // stale-pins: kept — the red copy's own text
    ['a page that has not drawn a compaction\'s summary is behind', ' if (wasRead(drawn[i], by) && !isSummary(drawn[i])) return i;', ' if (wasRead(drawn[i], by)) return i;', 'plan:shown-to-before-the-summary'],
    ['a row no person wrote ends the look for the newest that goes', 'if (words === null) continue;', 'if (words === null) return null;', 'plan:the-newest-that-goes'],
    ['an older message is called the newest where a picture alone goes last', '    if (yours) return null;\n', '', 'plan:a-picture-alone-is-the-newest'],
    ['a card that stays is named as the newest that goes', ' || !goes.has(m.id)', '', 'plan:the-newest-that-goes'],
    ['the newest that goes is the last in the list, not the last said', 'list = inSaidOrder(drawn), goes', 'list = drawn, goes', 'plan:the-newest-that-goes-is-the-last-said'],   // stale-pins: kept — the red copy's own text
    ['nothing says that the end does not show the newest that goes', "list !== drawn && drawn.slice(", "false && drawn.slice(", 'plan:the-newest-is-not-at-the-end'],
    ['…or it is said wherever the list has one from above', "drawn.slice(drawn.indexOf(m) + 1).some((x) => x && x.saidAbove === true)", "true", 'plan:the-newest-is-not-at-the-end'],
    ['the plan says of every message from above that later ones stand over it', " && ((left && left.count) || drawn.slice(0, drawn.indexOf(target)).some((m) => m && ids.includes(m.id)))", '', 'plan:what-goes-is-drawn-above-it'],
    ['…and of a turn\'s own cards that they were said after it', "...(target.saidAbove === true && ((left", "...(((left", 'plan:what-goes-is-drawn-above-it'],
    ['the plan takes a compaction\'s summary back', '(goes ? !goes.has(m.id) : isSummary(m))) continue;', '(goes && !goes.has(m.id))) continue;', 'plan:the-summary-stands'],   // stale-pins: kept — the red copy's own text
    ['the summary\'s rule goes before what the harness says a turn takes', '(goes ? !goes.has(m.id) : isSummary(m))) continue;', 'isSummary(m) || (goes && !goes.has(m.id))) continue;', 'plan:turn-own-cards-whatever-they-are'],
    ['a compaction\'s summary may be rewound to', 'const isPoint = (msg) => isPersonPrompt(msg) && !isSummary(msg) && msg.beforeClear !== true;', 'const isPoint = (msg) => isPersonPrompt(msg) && msg.beforeClear !== true;', 'plan:the-summary-is-no-target'],
    ['the button stands on a compaction\'s summary', '  return hasDoor(checkpoints) && isPoint(msg) &&', '  return hasDoor(checkpoints) && isPersonPrompt(msg) &&', 'point-agrees:a compaction\'s summary, by its record\'s mark'],   // stale-pins: kept — the red copy's own text
    ['a compaction\'s summary is named as the newest message read', "if (wasRead(list[i], by) && !isSummary(list[i])) return", "if (wasRead(list[i], by)) return", 'plan:the-summary-is-no-last-seen', 'src/rewind-cut.js'],
    ['a summary the stream hands on is a message like any', " || (m.synthetic === true && personRow({ ...m, synthetic: false }).why === 'compact')", '', 'plan:a-summary-by-the stream', 'src/rewind-cut.js'],
    ['a summary goes by its words alone', '(m.summary === true || ', '(', 'plan:a-summary-by-its mark', 'src/rewind-cut.js'],
    ['a message is taken for a summary by its words alone', '(m.synthetic === true && personRow(', '(personRow(', 'plan:a-paste-is-a-message', 'src/rewind-cut.js'],
    ['a page whose newest is the summary, or one from above, is behind', "    if (m.saidAbove !== true && !isSummary(m)) break;", "    break;", 'plan:a-page-of-the-end-alone', 'src/rewind-cut.js'],
    ['a page that names any message at all is never behind', "    if (m.saidAbove !== true && !isSummary(m)) break;\n", "", 'plan:a-page-behind', 'src/rewind-cut.js'],
    ['a page that names its newest by our own id is behind', 'newestShown(drawn, seenBy(checkpoints))', 'newestShown(drawn)', 'plan:turn-a-page-of-the-end-alone'],
    ['an unknown CLI reason is dropped', "reason: row ? why : 'cli-other'", 'reason: row ? why : null', 'answer:unknown-kept'],
  ];
  let i = 0;
  for (const [name, from, to, law, file = 'src/rewind-door.js'] of MUTANTS) {
    if (read(file).split(from).length !== 2) { ok(false, `mutant «${name}»: its anchor is in the module exactly once`); continue; }
    const dir = path.join(T, `m${++i}`);
    fs.mkdirSync(dir);
    for (const f of DOOR_FILES) fs.writeFileSync(path.join(dir, path.basename(f)), beside(f, f === file ? editAnchor(read(f), from, to, f, 'join') : read(f)));
    const bad = laws(require(path.join(dir, 'rewind-door.js')));
    ok(verdictOf(bad.some((b) => b.startsWith(law))), `RED CONTROL «${name}» ⇒ the law «${law}» is red`, bad.join(' | ') || 'all green');
  }
  const g = spawnSync('git', ['-C', REPO, 'show', `${BASE}:src/backend-caps.js`], { encoding: 'utf8', maxBuffer: 16 << 20 });
  if (g.status === 0 && g.stdout) ok(!/\bcheckpoints\b/.test(g.stdout), `RED CONTROL the release ${BASE} has no checkpoints row (§1 is red there)`);
  else { skipped++; say(`  - SKIP the release ${BASE} control: not in this clone`); }
}

// ── §6–§8: the claude road ───────────────────────────────────────────────────────────────────────────────────────────
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const H = require(path.join(REPO, 'src/harnesses/index.js'));
const HUMAN = Object.freeze({ kind: 'human', actBy: null });
const { requestRewind, rewindOut, rewindFenceLeft } = require(path.join(REPO, 'src/server/rewind-requests.js'));
const { createUserInputSender } = require(path.join(REPO, 'src/server/user-input.js'));
const DOOR = { requestRewind, rewindOut, rewindFenceLeft, createUserInputSender };
const U = (n) => `e2e00000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const REC = {
  send: (text, msgId) => ({ type: 'user', message: { role: 'user', content: text }, msgId, timestamp: '2026-11-17T23:00:00.000Z', _fromWebui: true }),
  stamp: (msgId, uuid) => ({ type: 'frame_stamp', msg_id: msgId, cli_uuid: uuid }),
  person: (text, uuid) => ({ type: 'user', uuid, promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text }] } }),
  said: (text, uuid) => ({ type: 'assistant', uuid, message: { id: 'msg_' + uuid.slice(-4), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text }] } }),
  result: () => ({ type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' }),
  answer: (requestId, body) => ({ type: 'control_response', response: { subtype: 'success', request_id: requestId, response: body } }),
  error: (requestId, text) => ({ type: 'control_response', response: { subtype: 'error', request_id: requestId, error: text } }),
  anchor: (fields) => ({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: 's', ...fields }),
  rewindOut: (id, at) => ({ type: 'rewind_out', request_id: id, at }),
};
const struck = (mm) => mm.messages.filter((m) => m.rewound === 'rollback').map((m) => m.id);
const notices = (mm) => mm.messages.filter((m) => m.noticeKind === 'rewound');
const cards = (mm) => mm.messages.filter((m) => m.noticeKind === 'unknown-record' || /unknown/i.test(String(m.noticeKind || '')));
/** A live conversation: two person messages sent from the page, each stamped by the wrapper, each answered. */
function liveTwo(MM = createMessageManager, id = 'cp-live') {
  const mm = MM('claude', id);
  const ops = []; mm.onOp((o) => ops.push(o));
  for (const r of [REC.send('first ask', 'm-1'), REC.stamp('m-1', U(1)), REC.said('reply one', U(2)), REC.result(),
    REC.send('second ask', 'm-2'), REC.stamp('m-2', U(3)), REC.said('reply two', U(4)), REC.result()]) mm.processLive(r);
  return { mm, ops };
}
function roadLaws(MM = createMessageManager, D = DOOR) {
  const { requestRewind, rewindOut, rewindFenceLeft, createUserInputSender } = D;
  const bad = [];
  const { mm, ops } = liveTwo(MM);
  const p1 = mm.messages.find((m) => m.webuiMsgId === 'm-1'), p2 = mm.messages.find((m) => m.webuiMsgId === 'm-2');
  if (!p1 || p1.uuid !== U(1) || !p2 || p2.uuid !== U(3)) bad.push(`stamp:uuid-on-bubble (${p1 && p1.uuid}, ${p2 && p2.uuid})`);
  if (!ops.some((o) => o.op === 'edit' && o.id === (p2 && p2.id) && o.fields && o.fields.uuid === U(3))) bad.push('stamp:edit-op');
  mm.processLive(REC.stamp('m-2', U(9)));
  if (p2 && p2.uuid !== U(3)) bad.push('stamp:never-repointed');
  mm.processLive(REC.stamp('m-404', U(8)));
  // the door
  const written = [];
  const session = { mode: 'chat', backend: 'claude', pty: { write: (l) => written.push(l) }, _normalizer: mm, _isStreaming: false, _turnState: 'idle' };
  const refusals = [
    ['a running turn', { _isStreaming: true }, p2 && p2.id, 'turn-running'],
    ['a turn paused on the person', { _turnState: 'requires_action' }, p2 && p2.id, 'turn-running'],
    ['a compaction', { _streamingKind: 'compacting' }, p2 && p2.id, 'compacting'],
    ['no process', { pty: null }, p2 && p2.id, 'stopped'],
    ['another harness (its row is off)', { backend: 'opencode' }, p2 && p2.id, 'not-offered'],
    ['an agent card', {}, mm.messages.find((m) => m.role === 'assistant')?.id, 'not-a-point'],
    ['a message nobody holds', {}, 'nope', 'target-not-found'],
  ];
  for (const [name, patch, msgId, want] of refusals) {
    const r = requestRewind({ by: HUMAN, session: { ...session, ...patch }, msgId, lastSeenUuid: U(3) });
    if (r.ok || r.reason !== want) bad.push(`door:${name} (want ${want}, got ${r.ok ? 'ok' : r.reason})`);
  }
  mm._queue = [{ id: 'q1', msgId: 'm-9' }];
  const rq = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(3) });
  if (rq.ok || rq.reason !== 'queued') bad.push(`door:queued (${rq.reason})`);
  mm._queue = [];
  const rm = requestRewind({ by: HUMAN, session: null, msgId: p2 && p2.id, lastSeenUuid: U(3) });
  if (rm.ok || rm.reason !== 'stopped') bad.push(`door:an-ended-conversation-is-stopped (${rm.reason})`);
  const rb = requestRewind({ by: HUMAN, session: { ...session, _rebuildPromise: Promise.resolve() }, msgId: p2 && p2.id, lastSeenUuid: U(3) });
  if (rb.ok || rb.reason !== 'rebuilding') bad.push(`door:rebuilding (${rb.reason})`);
  const rp = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(1) });
  if (rp.ok || rp.reason !== 'page-behind') bad.push(`door:page-behind (${rp.reason})`);
  const part = [mm.messages[mm.messages.length - 1].id, p1.id].map((shownTo) => { const x = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(1), shownTo, dryRun: true }); return x.ok ? 'ok' : x.reason; }).join();
  if (part !== 'ok,page-behind') bad.push(`door:the-newest-card-shown (${part})`);
  const rn = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id });
  if (rn.ok || rn.reason !== 'page-behind') bad.push(`door:no-page-uuid-is-behind (${rn.reason})`);
  if (written.length) bad.push(`door:refusal-writes-nothing (${written.length})`);
  // WHO (entry condition 4): only the person's own press — an agent, an automation key or nobody named is refused
  for (const by of [null, { kind: 'agent', cid: 'c1' }, { kind: 'automation', key: 'k1', subject: 'external' }]) {
    const x = requestRewind({ by, session, msgId: p2 && p2.id, lastSeenUuid: U(3) });
    if (x.ok || x.reason !== 'not-the-person') bad.push(`door:only-the-person (${JSON.stringify(by)} → ${x.reason})`);
  }
  // …and «the person» is PROVEN at the /ws handshake (sign-in off lets any local process in): no bearer and the strict
  // page verdict — the real header shapes
  const { personOfUpgrade } = require(path.join(REPO, 'src/server/rewind-requests.js'));
  const up = (headers, encrypted = false) => personOfUpgrade({ headers: { host: 'hub.example', ...headers }, socket: { encrypted } });
  if (!(up({ 'sec-fetch-site': 'same-origin' }) && up({ origin: 'http://hub.example' }) && !up({ origin: 'http://hub.example:9' }) && !up({ origin: 'https://hub.example' })
    && !up({}) && !up({ 'sec-fetch-site': 'cross-site' }) && !up({ origin: 'http://evil.example' })
    && !up({ 'sec-fetch-site': 'same-origin', authorization: ['Bearer', 'vsst_' + 'x'].join(' ') })
    && !up({ 'sec-fetch-site': 'same-origin', authorization: ['Bearer', 'jbt_' + 'x'].join(' ') })
    && !up({ 'sec-fetch-site': 'same-origin', authorization: 'Bearer anything' }))) bad.push('door:the-person-proven-at-the-handshake');
  // THE ROAD (entry condition 3): the harness's descriptor's own — none ⇒ not offered; a second harness with a «message»
  // row is sent ITS request, never claude's
  const nr = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(3), roadOf: () => null });
  if (nr.ok || nr.reason !== 'not-offered') bad.push('door:no-road-not-offered');
  caps.BACKEND_CAPS['test-checkpoints-plug'] = { ...caps.capsOf('no-such-harness'), checkpoints: MSG_ROW };
  const plugWrites = [];
  const pr = requestRewind({ by: HUMAN, session: { ...session, backend: 'test-checkpoints-plug', pty: { write: (l) => plugWrites.push(l) } }, msgId: p2 && p2.id, lastSeenUuid: U(3),
    roadOf: (id) => (id === 'test-checkpoints-plug' ? { request: () => ({ line: 'THE-PLUGIN-REQUEST', requestId: 'vsr-plug' }) } : null) });
  delete caps.BACKEND_CAPS['test-checkpoints-plug'];
  if (!pr.ok || JSON.stringify(plugWrites) !== '["THE-PLUGIN-REQUEST\\n"]') bad.push(`door:a-plugin-is-sent-its-own-request (${JSON.stringify(plugWrites)})`);
  session._rewindOut = null;
  // THE WORDS BEFORE THE PRESS (entry condition 5): a dry run answers the plan's count, turns and the row's files fact,
  // and writes nothing
  const dr = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(3), dryRun: true });
  if (!dr.ok || dr.dryRun !== true || dr.files !== false || dr.turns !== 1 || dr.taken !== rewindPlan(mm, p2).count || written.length || rewindOut(session)) bad.push(`door:dry-run-says-the-plan (${JSON.stringify(dr)})`);
  // …and the newest message that goes beside the pressed one, from the hub's own list: the page's window may not hold it
  const drOf = (m) => { const x = requestRewind({ by: HUMAN, session, msgId: m && m.id, lastSeenUuid: U(3), dryRun: true }); return x.newest ? `${x.newest.yours ? 'yours' : 'agent'}:${x.newest.text}` : x.newest; };
  if (drOf(p2) !== 'agent:reply two' || drOf(p1) !== 'agent:reply two') bad.push(`door:dry-run-names-the-newest-that-goes (${drOf(p2)}, ${drOf(p1)})`);
  // …and, of a message from above the list's begin, that later ones are drawn above it, and that the end does not show the newest; of any other nothing
  const upOf = () => { const n = mm.messages.length; mm.messages.push({ id: 'late-up', role: 'user', uuid: U(97), saidAbove: true, ts: 1, content: [{ type: 'text', text: 'an older one' }] }); try { return ['late-up', p2 && p2.id].map((msgId) => { const x = requestRewind({ by: HUMAN, session, msgId, lastSeenUuid: U(3), dryRun: true }); return x.ok ? `${x.above} ${x.newest && x.newest.behind}` : x.reason; }).join(); } finally { mm.messages.length = n; } }, ups = upOf();
  if (ups !== 'true true,undefined true') bad.push(`door:a-dry-run-says-what-is-drawn-above (${ups})`);
  // …whose it is, by the tree's one verdict (personRow): a stop's mark, a reminder of VibeSpace's own and a message taken out of the queue are nobody's words; an answer to a card is the answer itself
  const late = (...rows) => { const n = mm.messages.length; rows.forEach(([text, over], i) => mm.messages.push({ id: `late-${i}`, role: 'user', content: [{ type: 'text', text }], ...over })); try { return drOf(p2); } finally { mm.messages.length = n; } };
  const whose = [late(['[Request interrupted by user]'], ['<vibespace-reminder>keep the board</vibespace-reminder>']), late(['[For you reply #ut-0123456789]\n> Which one?\n\nthe blue one'])].join(' | ');
  if (whose !== 'agent:reply two | yours:the blue one') bad.push(`door:whose-the-newest-is (${whose})`);
  // …one that never reached the agent is passed over; one that had started when Stop came did reach it; of one that may not have arrived nothing is said
  const reached = [...['removed', 'undelivered', 'dismissed', 'resent', 'queued'].map((queueState) => late(['not read', { queueState }])), late(['had started', { queueState: 'stopped' }]), late(['perhaps', { queueState: 'unconfirmed' }])].join(' | ');
  if (reached !== `${'agent:reply two | '.repeat(5)}yours:had started | `) bad.push(`door:only-what-reached-the-agent-is-the-newest (${reached})`);
  // …a character that turns the line round or is not drawn stands as its code, whoever wrote it; a joiner stays
  const turned = [{}, { role: 'assistant' }].map((over) => late(['pay \u202e000,1\u202c now\u200b \u{1F468}\u200d\u{1F4BB}', over])).join(' | '), spelled = 'pay \u27e6U+202E\u27e7000,1\u27e6U+202C\u27e7 now\u27e6U+200B\u27e7 \u{1F468}\u200d\u{1F4BB}';
  if (turned !== `yours:${spelled} | agent:${spelled}`) bad.push(`door:the-newest-shows-what-turns-its-line (${JSON.stringify(turned)})`);
  // …and one that waits keeps the confirm itself shut: no plan is drawn while the queue holds it
  mm._queue = [{ id: 'q1', msgId: 'm-9' }];
  const shut = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(3), dryRun: true });
  mm._queue = [];
  if (shut.ok || shut.reason !== 'queued' || 'newest' in shut) bad.push(`door:no-confirm-while-a-message-waits (${shut.reason})`);
  // …and nothing where whose words they are cannot be said: Codex's own note stands in a user's record, in a turn it did not begin, as a message steered in by another program does; one this instance sent is known
  const unsure = [late(['<turn_aborted> the note of a stop', { startsTurn: false }]), late(['into the running turn', { startsTurn: false, webuiMsgId: 'w-1' }])].join(' | ');
  if (unsure !== ' | yours:into the running turn') bad.push(`door:the-programs-own-note-is-nobodys-words (${unsure})`);
  // …an answer to a card that is a picture alone has no words: the card's own are not the person's
  const pictured = late(['[For you reply #ut-0123456789]\n> Which one?\n\n']);
  if (pictured !== null) bad.push(`door:a-picture-alone-answers-a-card (${pictured})`);
  // the press carries the numbers its confirm said: a conversation that changed in between is refused, nothing written
  const cs = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(3), expectTaken: dr.taken + 1 });
  if (cs.ok || cs.reason !== 'changed-since' || written.length) bad.push(`door:changed-since (${cs.reason})`);
  const plan = rewindPlan(mm, p2);
  const T0 = Date.now();
  const r = requestRewind({ by: HUMAN, session, msgId: p2 && p2.id, lastSeenUuid: U(3), expectTaken: dr.taken, now: T0, reqId: 'rw-t0press' });
  const r2 = requestRewind({ by: HUMAN, session, msgId: p1 && p1.id, lastSeenUuid: U(3) });
  if (r2.ok || r2.reason !== 'pending') bad.push(`door:one-at-a-time (${r2.reason})`);
  // ONE LIFE (REWIND_LIFE_MS): the mark holds to its last ms and lapses at it; it is the SESSION's (a history rebuild's
  // new normalizer keeps it until that normalizer replays the answer); a new process is never held by an old request
  const LIFE = door.REWIND_LIFE_MS;
  const dryAt = (ms, sess = session) => requestRewind({ by: HUMAN, session: sess, msgId: p1 && p1.id, lastSeenUuid: U(3), dryRun: true, now: T0 + ms });
  if (dryAt(LIFE - 1).reason !== 'pending' || !dryAt(LIFE).ok) bad.push(`door:the-mark-lives-one-life (${dryAt(LIFE - 1).reason}, ${dryAt(LIFE).reason})`);
  const rebuilt = { ...session, _normalizer: MM('claude', 'cp-rebuilt') };
  if (!rewindOut(rebuilt, T0 + 5)) bad.push('door:the-mark-survives-a-rebuild');
  rebuilt._normalizer.processLive(REC.answer(r.requestId, { rewound: false, reason: 'state_changed', error: 'state changed' }));
  if (rewindOut(rebuilt, T0 + 5)) bad.push('door:the-rebuilt-normalizer-replays-the-answer');
  if (!rewindOut({ ...session, pty: { write() { } } }, T0 + 5)) bad.push('door:a-reattached-client-is-the-same-cli');
  if (r.requestId !== door.REWIND_REQUEST_PREFIX + 'rw-t0press') bad.push(`door:the-request-is-named-by-the-page-id (${r.requestId})`);
  let req = null; try { req = JSON.parse(written[0]); } catch { }
  if (!r.ok || written.length !== 1 || !req || req.type !== 'control_request' || req.request.subtype !== 'rewind_conversation'
    || req.request.target_message_uuid !== U(3) || req.request.last_seen_user_message_uuid !== U(3) || req.request.interrupt_if_running !== undefined
    || req.request_id !== r.requestId || !r.requestId.startsWith(door.REWIND_REQUEST_PREFIX)
    || !new RegExp(CAPTURE.expiry.pattern).test(String(req.request.expires_at)) || Math.abs(Date.parse(req.request.expires_at) - (T0 + LIFE)) > 2000
    || Object.keys(req.request).some((k) => k !== 'subtype' && !CAPTURE.request.fields.includes(k))) bad.push(`door:writes-one-request (${written[0]})`);
  if (r.taken !== plan.count || r.turns !== 1 || r.files !== false) bad.push(`door:says-the-plan (${r.taken}/${plan.count}, ${r.turns}, ${r.files})`);
  // a road that cannot build the request, a pipe that cannot take it: refused by name, NO mark noted
  const sx = { ...session, _rewindOut: null };
  const rNoReq = requestRewind({ by: HUMAN, session: sx, msgId: p2 && p2.id, lastSeenUuid: U(3), roadOf: () => ({ request: () => { throw new Error('no uuid'); } }) });
  const sw = { ...session, _rewindOut: null, pty: { write() { throw new Error('EPIPE'); } } };
  const rNoPipe = requestRewind({ by: HUMAN, session: sw, msgId: p2 && p2.id, lastSeenUuid: U(3) });
  if (rNoReq.ok || rNoReq.reason !== 'no-target-id' || sx._rewindOut || rNoPipe.ok || rNoPipe.reason !== 'stopped' || sw._rewindOut) bad.push(`door:an-unwritable-press-notes-nothing (${rNoReq.reason}, ${rNoPipe.reason})`);
  // ONE LIFE FOR A REQUEST (lg-rewind on 2.369.410): the WRAPPER'S RECORD holds the hub's mark while the request lives —
  // past the minute, across a hub restart (the session's own mark gone, a new normalizer fed the buffer), until the CLI's
  // answer; a new wrapper (its buffer starts empty) holds nothing
  mm.processLive(REC.rewindOut(r.requestId, T0));
  const heldIn = dryAt(LIFE - 1), heldPast = dryAt(LIFE);   // inside the minute: wait; AT it and past: wait OR stop the conversation
  if (heldIn.ok || heldIn.reason !== 'pending' || heldPast.ok || heldPast.reason !== 'pending-long') bad.push(`door:held-while-the-request-lives (${heldIn.reason}, ${heldPast.reason})`);
  const restarted = { ...session, _rewindOut: null, _normalizer: MM('claude', 'cp-restart') };
  restarted._normalizer.processLive(REC.rewindOut(r.requestId, T0));
  if (!rewindOut(restarted, T0 + 10 * LIFE)) bad.push('door:a-hub-restart-reads-the-mark-back');
  if (rewindOut({ ...session, _rewindOut: null, _normalizer: MM('claude', 'cp-new-wrapper') }, T0 + 5)) bad.push('door:a-new-wrapper-holds-nothing');
  restarted._normalizer.processLive(REC.answer(r.requestId, { rewound: false, reason: 'state_changed', error: 'state changed' }));
  if (rewindOut(restarted, T0 + 10 * LIFE)) bad.push('door:the-answer-ends-it-after-a-restart');
  // A LATE ANSWER (the one-life cure, three readers' scene): the CLI answers after the minute; between, the person sent M
  // and the hub drew it — the CLI ran M AFTER the rewind, so the cut ends at the last message that stood when the request
  // went out (the wrapper's record noted it); M and its reply stand
  // — (press) the bound the PRESS noted, with NO record (a wrapper older than the record); (record) the record's own bound
  // after a hub restart (a new normalizer, no press note)
  const lateLaw = (which, ml, requestId) => {
    for (const x of [REC.send('sent after the minute', 'm-late'), REC.stamp('m-late', U(81)), REC.said('its reply', U(82)), REC.result()]) ml.processLive(x);
    ml.processLive(REC.answer(requestId, { rewound: true, targetMessageUuid: U(3), prefillText: 'second ask' }));
    const by = (u) => ml.messages.find((m) => m.uuid === u);
    if (by(U(3))?.rewound !== 'rollback' || by(U(4))?.rewound !== 'rollback' || by(U(81))?.rewound || by(U(82))?.rewound) bad.push(`answer:a-late-answer-never-strikes-a-later-send (${which}: ${[3, 4, 81, 82].map((n) => by(U(n))?.rewound || '-')})`);
  };
  { const { mm: ml } = liveTwo(MM, 'cp-late');
    const pl = ml.messages.find((m) => m.webuiMsgId === 'm-2');
    const rl = requestRewind({ by: HUMAN, session: { ...session, _rewindOut: null, _normalizer: ml, pty: { write() { } } }, msgId: pl && pl.id, lastSeenUuid: U(3) });
    if (!rl.ok) bad.push(`answer:a-late-answer-never-strikes-a-later-send (press: ${rl.reason})`); else lateLaw('press', ml, rl.requestId); }
  { const { mm: ml2 } = liveTwo(MM, 'cp-late2');
    ml2.processLive(REC.rewindOut('vsr-late2', Date.now()));
    lateLaw('record', ml2, 'vsr-late2'); }
  // the CLI's answer
  const before = ops.length;
  mm.processLive(REC.answer(r.requestId, { rewound: true, targetMessageUuid: U(3), prefillText: 'second ask', precedingAssistantUuid: U(2) }));
  const after = ops.slice(before);
  if (JSON.stringify(struck(mm)) !== JSON.stringify(plan.ids)) bad.push(`answer:cuts-the-plan (${struck(mm)} vs ${plan.ids})`);
  if (notices(mm).length !== 1 || notices(mm)[0].content[0].rewindData.taken !== plan.count) bad.push('answer:one-notice');
  const rw = after.filter((o) => o.op === 'meta' && o.subtype === 'rewound');
  if (rw.length !== 1 || JSON.stringify(rw[0].data.ids) !== JSON.stringify(plan.ids) || rw[0].data.kind !== 'rollback') bad.push('answer:one-rewound-op');
  const an = after.filter((o) => o.op === 'meta' && o.subtype === 'rewind-answer');
  const aw = an[0] ? door.rewindAnswerOf('message', an[0].data.answer) : null;
  if (an.length !== 1 || an[0].data.requestId !== r.requestId || !aw || aw.ok !== true || aw.prefillText !== 'second ask' || an[0].data.taken !== plan.count) bad.push('answer:rewind-answer');
  if (rewindOut(session, T0 + 5)) bad.push('answer:clears-the-pending-press');
  if (!p1 || p1.rewound) bad.push('answer:keeps-before-target');
  // the same answer read again (a rebuild reads the buffer) cuts nothing more
  mm.processLive(REC.answer(r.requestId, { rewound: true, targetMessageUuid: U(3), prefillText: 'second ask' }));
  if (notices(mm).length !== 1) bad.push('answer:twice-cuts-once');
  // the CLI names the cut's ECHO of the target (2.1.322 `targetMessageUuid: cut.echoUuid`): one this view does not hold
  // cuts NOTHING live and says no notice (a rebuild's transcript row cuts it) — an answer never guesses
  const { mm: me } = liveTwo(MM, 'cp-echo');
  const pe = me.messages.find((m) => m.webuiMsgId === 'm-2');
  const se = { ...session, _rewindOut: null, _normalizer: me, pty: { write: () => { } } }; // its own conversation: no mark of the press above
  const re = requestRewind({ by: HUMAN, session: se, msgId: pe && pe.id, lastSeenUuid: U(3) });
  me.processLive(REC.answer(re.requestId, { rewound: true, targetMessageUuid: U(55), prefillText: 'second ask' }));
  if (!re.ok || !pe || pe.rewound || notices(me).length !== 0 || rewindOut(se)) bad.push('answer:an-unheld-echo-cuts-nothing-live');
  // a refusal, an error, an answer that is not ours
  const { mm: m2, ops: o2 } = liveTwo(MM, 'cp-refuse');
  m2.processLive(REC.answer('vsr-r1', { rewound: false, prefillText: null, precedingAssistantUuid: null, error: 'turn running', reason: 'turn_running' }));
  m2.processLive(REC.error('vsr-r2', 'Unsupported control request subtype: rewind_conversation'));
  m2.processLive(REC.answer('vsu-other', { rewound: true, targetMessageUuid: U(3) }));
  const a2 = o2.filter((o) => o.op === 'meta' && o.subtype === 'rewind-answer').map((o) => door.rewindAnswerOf('message', o.data.answer));
  if (struck(m2).length || notices(m2).length) bad.push('refusal:cuts-nothing');
  if (a2.length !== 2 || a2[0].reason !== 'turn_running' || a2[0].retry !== true || a2[0].text !== 'turn running'
    || a2[1].reason !== 'cli-error' || !/Unsupported/.test(a2[1].text || '')) bad.push(`refusal:said (${JSON.stringify(a2)})`);
  // THE RELOAD — the CLI's transcript, its anchor row in record order
  const rows = [REC.person('first ask', U(1)), REC.said('reply one', U(2)), REC.person('second ask', U(3)), REC.said('reply two', U(4))];
  const h = MM('claude', 'cp-h1'); h.convertHistory([...rows, REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) })]);
  const hp = h.messages.filter((m) => m.role === 'user');
  if (struck(h).length !== 2 || !hp[1] || hp[1].rewound !== 'rollback' || hp[0].rewound || notices(h).length !== 1) bad.push(`reload:cuts-from-cutUuid (${struck(h).length})`);
  const h2 = MM('claude', 'cp-h2'); h2.convertHistory([...rows, REC.anchor({ leafUuid: U(2), rewound: true })]);
  if (struck(h2).length !== 2 || notices(h2).length !== 1 || !notices(h2)[0].content[0].rewindData.placed) bad.push('reload:leaf-only-cuts-after-anchor');
  const h3 = MM('claude', 'cp-h3'); h3.convertHistory([...rows, REC.answer('vsr-a', { rewound: true, targetMessageUuid: U(3), prefillText: 'second ask' }), REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) }), REC.said('a new reply', U(5))]);
  if (struck(h3).length !== 2 || notices(h3).length !== 1 || h3.messages.find((m) => m.uuid === U(5))?.rewound) bad.push('reload:twins-cut-once');
  // a rebuild drew the cut from the row FIRST; the live answer then finds it drawn: ONE rewind-answer saying `already`
  const htw = MM('claude', 'cp-twin-answer'); htw.convertHistory([...rows, REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) })]);
  const otw = []; htw.onOp((o) => otw.push(o)); htw.processLive(REC.answer('vsr-tw', { rewound: true, targetMessageUuid: U(3), prefillText: 'second ask' }));
  const atw = otw.filter((o) => o.op === 'meta' && o.subtype === 'rewind-answer');
  if (atw.length !== 1 || atw[0].data.already !== true || atw[0].data.taken !== 0 || notices(htw).length !== 1) bad.push(`answer:a-twin-says-already (${JSON.stringify(atw.map((o) => o.data))})`);
  const h3c = MM('claude', 'cp-h3c'); h3c.convertHistory([...rows, REC.answer('vsr-c', { rewound: true, targetMessageUuid: U(3) }), REC.said('a hook card', U(9)), REC.anchor({ leafUuid: U(2), rewound: true }), REC.said('a new reply', U(5))]);
  if (struck(h3c).length !== 3 || notices(h3c).length !== 1 || h3c.messages.find((m) => m.uuid === U(9))?.rewound !== 'rollback' || h3c.messages.find((m) => m.uuid === U(5))?.rewound) bad.push(`reload:a-card-after-the-cut-is-no-second-rewind (${struck(h3c).length}, ${notices(h3c).length})`);
  const h3b = MM('claude', 'cp-h3b'); h3b.convertHistory([...rows, REC.answer('vsr-a', { rewound: true, targetMessageUuid: U(3) }), REC.anchor({ leafUuid: U(2), rewound: true }), REC.said('a new reply', U(5))]);
  if (struck(h3b).length !== 2 || notices(h3b).length !== 1) bad.push('reload:leaf-only-twin-cuts-once');
  const two = [...rows, REC.anchor({ leafUuid: U(2), rewound: true }), REC.person('third ask', U(5)), REC.said('reply three', U(6)), REC.anchor({ leafUuid: U(2), rewound: true })];
  const hb = MM('claude', 'cp-h-second'); hb.convertHistory(two);
  const cutIds = (h, ...us) => us.map((u) => h.messages.find((m) => m.uuid === u)?.rewound);
  if (notices(hb).length !== 2 || JSON.stringify(cutIds(hb, U(3), U(4), U(5), U(6))) !== '["rollback","rollback","rollback","rollback"]' || cutIds(hb, U(1), U(2)).some(Boolean))
    bad.push(`reload:a-second-rewind-to-the-same-leaf (${notices(hb).length} notices, ${cutIds(hb, U(3), U(4), U(5), U(6))})`);
  const h4 = MM('claude', 'cp-h4'); h4.convertHistory([...rows, REC.anchor({ leafUuid: U(77), rewound: true })]);
  if (struck(h4).length !== 0 || notices(h4).length !== 1 || notices(h4)[0].content[0].rewindData.placed !== false) bad.push('reload:unplaced-said-not-guessed');
  const h5 = MM('claude', 'cp-h5'); h5.convertHistory([...rows, REC.anchor({ leafUuid: null, rewound: true })]);
  if (struck(h5).length !== 4) bad.push('reload:to-the-start');
  // the CLI's HEAL: a rewind row then a plain explicit row naming the uncut tip (2.1.322 wrote the row, then its last check
  // failed: «state changed», rewound:false) — no cut; a later bookkeeping row (not explicit) lets a cut stand
  const hh = MM('claude', 'cp-heal'); hh.convertHistory([...rows, REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) }), REC.anchor({ leafUuid: U(4) }), REC.said('more', U(6))]);
  if (struck(hh).length || notices(hh).length) bad.push('reload:heal-row-cancels');
  const hs = MM('claude', 'cp-stand'); hs.convertHistory([...rows, REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) }), { type: 'last-prompt', lastPrompt: 'x', leafUuid: U(2), sessionId: 's' }]);
  if (struck(hs).length !== 2 || notices(hs).length !== 1) bad.push('reload:a-bookkeeping-row-lets-it-stand');
  // a rebuild reads the buffered answer (its echo not held, no asked target) and the transcript row: ONE cut, ONE notice
  const hEcho = MM('claude', 'cp-h-echo'); hEcho.convertHistory([...rows, REC.answer('vsr-e', { rewound: true, targetMessageUuid: U(66), prefillText: 'x' }), REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) })]);
  if (struck(hEcho).length !== 2 || notices(hEcho).length !== 1 || notices(hEcho)[0].content[0].rewindData.placed !== true) bad.push('reload:an-unheld-echo-leaves-it-to-the-row');
  // the BATCH: two frames the CLI ran as one record under the last uuid — the first is no point; the cut takes both
  const mb = MM('claude', 'cp-batch');
  for (const x of [REC.send('part a', 'm-a'), REC.stamp('m-a', U(41)), REC.send('part b', 'm-b'), REC.stamp('m-b', U(42)),
    { type: 'system', subtype: 'init', session_id: 's', model: 'claude-sonnet-4-5', tools: [], cwd: '/tmp', user_message_uuids: [U(41), U(42)] },
    REC.said('reply ab', U(43)), REC.result()]) mb.processLive(x);
  const ba = mb.messages.find((x) => x.webuiMsgId === 'm-a'), bb = mb.messages.find((x) => x.webuiMsgId === 'm-b');
  mb.processLive(REC.answer('vsr-b', { rewound: true, targetMessageUuid: U(42), prefillText: 'part a\npart b' }));
  if (!ba || ba.batchOf !== U(42) || door.isPersonPrompt({ ...ba, rewound: undefined }) || !bb || ba.rewound !== 'rollback' || bb.rewound !== 'rollback') bad.push(`batch:earlier-member-goes-with-the-record (${ba && ba.batchOf})`);
  // an explicit row that names NOTHING inside the cut (2.1.322's leaf withdrawal: leafUuid null) is no heal: the cut stands
  const hx = MM('claude', 'cp-heal-x'); hx.convertHistory([...rows, REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) }), REC.anchor({ leafUuid: null }), REC.said('more', U(6))]);
  if (struck(hx).length !== 2 || notices(hx).length !== 1) bad.push('reload:an-explicit-row-outside-the-cut-is-no-heal');
  // THE UNCUT TIP IS OFTEN A TOOL RESULT's RECORD, which draws no card of its own (lane lg-vault-file, 2026-12-22): the heal that names it is a heal all the same, with a system
  // record behind it too; one that names such a record from before the cut is none
  const call = [{ type: 'assistant', uuid: U(51), message: { id: 'msg_cp_call', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: 'toolu_cp_tip', name: 'Bash', input: { command: 'ls' } }] } },
    { type: 'user', uuid: U(52), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_cp_tip', content: 'a.txt' }] } }], cutTo3 = REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) });
  for (const [name, list, taken] of [['the-uncut-tip-is-a-tool-results-record', [...rows, ...call, cutTo3, REC.anchor({ leafUuid: U(52) }), REC.said('more', U(6))], 0],
    ['…-and-a-system-record-stands-behind-it', [...rows, ...call, { type: 'system', subtype: 'turn_duration', uuid: U(53), durationMs: 5 }, cutTo3, REC.anchor({ leafUuid: U(52) }), REC.said('more', U(6))], 0],
    ['…-and-the-file-ends-there', [...rows, ...call, cutTo3, REC.anchor({ leafUuid: U(52) })], 0],
    ['a-helpers-record-behind-it-hides-nothing', [...rows, ...call, { ...REC.said('of a helper', U(54)), isSidechain: true, parent_tool_use_id: 'toolu_cp_helper' }, cutTo3, REC.anchor({ leafUuid: U(52) }), REC.said('more', U(6))], 0],
    ['a-tool-results-record-before-the-cut-is-no-heal', [...rows.slice(0, 1), ...call, ...rows.slice(1), cutTo3, REC.anchor({ leafUuid: U(52) }), REC.said('more', U(6))], 2]]) {
    const h = MM('claude', 'cp-heal-tip'); h.convertHistory(list);
    if (struck(h).length !== taken || notices(h).length !== (taken ? 1 : 0)) bad.push(`reload:${name} (${struck(h).length}, ${notices(h).length})`);
  }
  const h6 = MM('claude', 'cp-h6'); h6.convertHistory([...rows, REC.anchor({ leafUuid: U(4) })]);
  if (struck(h6).length || notices(h6).length || cards(h6).length || h6.messages.length !== 4) bad.push('reload:plain-last-prompt-is-no-card');
  // THE PERSON'S FENCE (主开发 20:05Z): while a rewind is out the person's send is refused by name — only inside the stated
  // expiry, with its door — and nothing is written; after the expiry it goes through (the hub's mark still holds a rewind);
  // the WINDOW between the press's write and the wrapper's record is the press's own mark (proven by a stall: the record held
  // back while a send arrives); an agent's dispatch is not fenced
  const { mm: msd } = liveTwo(MM, 'cp-send');
  const typed = [];
  const sendS = { mode: 'chat', backend: 'claude', pty: { write: (l) => typed.push(l) }, _normalizer: msd, _isStreaming: false, _turnState: 'idle' };
  const typing = createUserInputSender({ activeSessions: new Map([['cp-send', sendS]]), adapterRegistry: { get: () => null }, BUFFERS_DIR: os.tmpdir(), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty: () => false, ptyQuietSince: () => null, log() { } });
  const typeIt = (text, opts = {}) => typing.send('cp-send', text, { msgId: 'mx-' + text, ...opts });
  const s0 = typeIt('before');                         // nothing out: past the fence (no adapter here, so send_failed)
  const p2s = msd.messages.find((m) => m.webuiMsgId === 'm-2');
  const ps = requestRewind({ by: HUMAN, session: sendS, msgId: p2s && p2s.id, lastSeenUuid: U(3) });
  const s1 = typeIt('in-the-window');                  // THE STALL: the wrapper's record is held back — the press's own mark
  msd.processLive(REC.rewindOut(ps.requestId, Date.now()));
  const s2 = typeIt('with-the-record');
  { const ahead = MM('claude', 'cp-ahead'); ahead.processLive(REC.rewindOut('vsr-ahead', Date.now() + 10 * LIFE));   // a wrapper clock running ahead
    const sa = { ...sendS, _rewindOut: null, _normalizer: ahead }, t0 = Date.now();           // after a hub restart: no press mark
    const f0 = rewindFenceLeft(sa, t0), f1 = rewindFenceLeft(sa, t0 + LIFE + 5);
    if (!(f0 > 0 && f0 <= LIFE) || f1 !== 0) bad.push(`send:the-fence-ends-a-minute-after-the-hub-saw-the-request (${f0}, ${f1})`);
    msd.processLive(REC.rewindOut(ps.requestId, Date.now() + 10 * LIFE));                    // the same, with the press's own mark:
    if (!(rewindFenceLeft(sendS) > 0 && rewindFenceLeft(sendS) <= LIFE)) bad.push('send:the-press-own-time-rules-its-fence');
    msd.processLive(REC.rewindOut(ps.requestId, Date.now()));
    const sf = { ...sendS, _rewindOut: { id: 'vsr-future', at: Date.now() + 10 * LIFE }, _normalizer: MM('claude', 'cp-future') };
    if (rewindFenceLeft(sf) > LIFE) bad.push(`send:the-fence-never-says-more-than-the-minute (${rewindFenceLeft(sf)})`); }
  const s3 = typeIt('/compact', { origin: 'dispatch' });
  if (s0.code !== 'send_failed') bad.push(`send:free-before-a-rewind (${s0.code})`);
  if (!ps.ok || typed.length !== 1) bad.push(`send:the-press-wrote-one-request (${ps.reason}, ${typed.length})`);
  if (s1.code !== 'rewind_out' || !(s1.left > 0 && s1.left <= LIFE / 1000) || !/at the latest\)\.$/.test(s1.error || '')
    || !s1.i18n || s1.i18n.key !== 'A rewind is on its way — your message was not sent. Send it after the rewind answers (in {s} s at the latest).' || s1.i18n.params.s !== s1.left) bad.push(`send:the-window-before-the-record (${s1.code}, ${s1.left})`);
  if (s2.code !== 'rewind_out' || typed.length !== 1) bad.push(`send:refused-inside-the-minute (${s2.code}, ${typed.length})`);
  if (s3.code === 'rewind_out') bad.push('send:an-agent-dispatch-is-not-fenced');
  // the stated expiry has passed (the press and its record a minute ago): the person's send goes through, the hub's mark holds
  if (sendS._rewindOut) sendS._rewindOut.at = Date.now() - LIFE - 1;   // (a mutant may mark nothing: never a throw)
  msd.processLive(REC.rewindOut(ps.requestId, Date.now() - LIFE - 1));
  const s4 = typeIt('after-the-minute');
  if (s4.code === 'rewind_out' || !rewindOut(sendS) || rewindFenceLeft(sendS) !== 0) bad.push(`send:goes-through-after-the-expiry (${s4.code})`);
  msd.processLive(REC.answer(ps.requestId, { rewound: false, reason: 'state_changed', error: 'state changed' }));
  if (typeIt('after-the-answer').code !== 'send_failed' || rewindOut(sendS)) bad.push('send:free-after-the-answer');
  return bad;
}
const rewindPlan = (mm, target) => door.rewindPlanOf(caps.capsOf('claude').checkpoints, mm.messages, target && target.id, { live: true });

say('— §6 the claude road');
{
  const bad = roadLaws();
  ok(bad.length === 0, 'the road holds: stamp → uuid on the bubble (once, never re-pointed), the door refuses by name and writes nothing, ONE request naming the target + the newest uuid, the answer cuts exactly the plan (one notice, one rewound op, one rewind-answer with the composer words), twice cuts once, a refusal / an error keep reason + text, not-ours unread; the reload cuts the same from the transcript row (cutUuid, leaf-only, twins once, unplaced said, to the start), a plain last-prompt row is still no card', bad.join(' | '));
  let threw = false; try { ClaudeCodeAdapter.rewindRequest({ targetId: null }); } catch { threw = true; }
  ok(verdictOf(threw), 'the claude request refuses to be built with no target uuid');
  const named = ClaudeCodeAdapter.rewindRequest({ targetId: U(3) }, { id: 'rw-ok123' }).requestId, own = ClaudeCodeAdapter.rewindRequest({ targetId: U(3) }, { id: 'bad id!' }).requestId;
  ok(named === door.REWIND_REQUEST_PREFIX + 'rw-ok123' && verdictOf(/^vsr-[a-z0-9]+$/.test(own)), 'the request is named by the page\'s own id (so the page binds it before it sends); a malformed id is never sent — the adapter names its own', `${named} · ${own}`);
  // THE ROAD IS THE DESCRIPTOR'S: every built-in row on ⇔ its descriptor names a road; validate() refuses a row on without one
  const roads = H.chatHarnessIds().map((id) => [id, caps.capsOf(id).checkpoints.conversation === true, !!H.rewindRoad(id)]);
  let refused = null;
  try { H.assertRewindContract({ id: 'test-plug', caps: { checkpoints: MSG_ROW } }); } catch (e) { refused = e.message; }
  ok(gateOf(roads.every(([, on, road]) => on === road)) && gateOf(H.rewindRoad('claude')) && H.get('claude').rewind.request === H.rewindRoad('claude').request
    && gateOf(/declares a conversation rewind .* but no rewind\.request road/.test(refused || '')) && verdictOf((() => { try { H.assertRewindContract({ id: 'x', caps: { checkpoints: caps.NO_CHECKPOINTS } }); return true; } catch { return false; } })()),
    `the road is the harness descriptor's: row on ⇔ road (${roads.map(([id, on, rd]) => `${id} ${on ? 'on' : 'off'}/${rd ? 'road' : 'none'}`).join(', ')}); a row on without one is refused at registration`, refused || '');
  // WHO MAY ASK (entry condition 4): the ONE caller is the owner's /ws case with the socket's own person; no automation
  // verb, no route, no agent door names a rewind. B-437e files tier: the files door (src/server/rewind-files-door.js) presses
  // the conversation step of «both» through this door — its one caller is its own /ws case, with the same person
  const callers = spawnSync('git', ['-C', REPO, 'grep', '-l', '-F', 'requestRewind(', '--', 'src', 'server.js'], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
  const wsCase = read('src/ws-handler.js').split("case 'rewind': {")[1]?.split('break;')[0] || '';
  const filesCase = read('src/ws-handler.js').split("case 'rewind-files': {")[1]?.split('break;')[0] || '';
  const filesCallers = spawnSync('git', ['-C', REPO, 'grep', '-l', '-E', "require\\(['\"][^'\"]*rewind-files-door(\\.js)?['\"]\\)", '--', 'src', 'server.js'], { encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
  const verbs = require(path.join(REPO, 'src/automation-keys.js')).VERBS || [];
  // a road that PRESSES one (the door, its module, the CLI verb, the ws frame) — the For-you reply route only maps the typing
  // path's refusal code `rewind_out` (one life), it presses nothing
  // (…and a door that only asks whether a person's page sent the request, by the proof this module gives, presses none: the settings' doors, row B-4492)
  const routeHits = spawnSync('git', ['-C', REPO, 'grep', '-n', '-F', '-e', 'requestRewind', '-e', 'rewind-requests', '-e', 'rewind_conversation', '-e', "type: 'rewind'", '-e', 'type: "rewind"', '-e', 'rewindRoad', '-e', 'rewindRequest', '-e', 'buildRewind', '-e', 'REWIND_REQUEST_PREFIX', '-e', 'rewind_files', '-e', 'REWIND_FILES_PREFIX', '-e', 'rewindFilesRoad', '-e', 'rewindFilesRequest', '--', 'src/routes', 'src/server/automation-engine.js', 'data/bin/vibespace-msg', 'data/bin/vibespace-task'], { encoding: 'utf8' }).stdout.split('\n').filter((l) => l && !(l.includes("require('../server/rewind-requests.js').personOfUpgrade(req)") && l.split('rewind-requests').length === 2)).join('\n');
  ok(JSON.stringify(callers.sort()) === JSON.stringify(['src/server/rewind-files-door.js', 'src/server/rewind-requests.js', 'src/ws-handler.js']) && gateOf(/by: ws\._personPage === true \? byOfWs\(ws\) : null/.test(wsCase))
    && gateOf(/by = ws\._personPage === true \? byOfWs\(ws\) : null/.test(filesCase)) && JSON.stringify(filesCallers) === '["src/ws-handler.js"]'
    && gateOf(/reqId: typeof data\.reqId === 'string' \? data\.reqId : null/.test(wsCase))
    && gateOf(/ws\._personPage = require\('\.\/server\/rewind-requests\.js'\)\.personOfUpgrade\(req\)/.test(read('src/ws-handler.js')))
    && verbs.length > 5 && !verbs.some((v) => /rewind/i.test(v)) && routeHits === '',
    'the door\'s ONE caller is the owner\'s /ws case with the socket\'s person (byOfWs, only on a socket personOfUpgrade proved at its handshake) — and the files door, whose one caller is its own /ws case with the same person; no automation verb, no route and no agent CLI names a rewind', `${callers.join(',')} | files door: ${filesCallers.join(',')} | verbs ${verbs.filter((v) => /rewind/i.test(v))} | ${routeHits}`);
}

ok(gateOf(/'queue_settle', 'frame_stamp', 'rewind_out',/.test(read('server.js'))) && gateOf(/fail\(res, code, \(r && r\.error\) \|\| 'the reply was not sent', r && r\.i18n \? \{ i18n: r\.i18n \} : null\)/.test(read('src/routes/user-todos-reply.js')))
  && verdictOf(/\.\.\.\(r && r\.i18n \? \{ i18n: r\.i18n \} : \{\}\), reopened: true/.test(read('src/routes/user-todos-reply.js'))),
  'the claude stream knows the wrapper\'s two rewind records (frame_stamp, rewind_out: no «unhandled type» breadcrumb); BOTH For-you reply roads (a live conversation, a reopened one) carry the refusal\'s words as an i18n key');

// THE GROUP HAND-OVER MEETS THE FENCE (B-02a3 — int361's must-check while seaming line 87, 2026-11-19): during the minute a
// rewind is out, a person's hand-over is refused by the typing path — nothing written, the group messages NOT committed
// (they keep waiting for the agent's next turn), the presser told so. It runs where line 87 meets B-02a3 (the train); a
// tree without the hand-over SKIPS it by name (counted)
if (!/async function handOverGroups\(/.test(read('src/server/stash-handover.js'))) { skipped++; say('  - SKIP the group hand-over leg: B-02a3 is not in this tree (it runs where line 87 meets it, the 2.369.412 train)'); }
else {
  const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
  const WO = require(path.join(REPO, 'src/write-origin.js'));
  const { mm: mg } = liveTwo(createMessageManager, 'cp-group');
  const typedG = [];
  const sg = { mode: 'chat', backend: 'claude', backendSessionId: 'cid-group', claudeSessionId: 'cid-group', pty: { write: (l) => typedG.push(l) }, _normalizer: mg, _isStreaming: false, _turnState: 'idle' };
  const p2g = mg.messages.find((m) => m.webuiMsgId === 'm-2');
  const rg = requestRewind({ by: HUMAN, session: sg, msgId: p2g && p2g.id, lastSeenUuid: U(3) });   // pressed while idle…
  sg._isStreaming = true; sg._turnState = 'running';                                              // …then a turn runs (the hand-over's door)
  const typingG = createUserInputSender({ activeSessions: new Map([['w-group', sg]]), adapterRegistry: { get: () => null }, BUFFERS_DIR: os.tmpdir(), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty: () => false, ptyQuietSince: () => null, log() { } });
  let commits = 0;
  const sh = SH.create({ activeSessions: new Map([['w-group', sg]]), getGroups: () => ({ reportsForTurn: () => ({ text: 'a message posted in a group', marks: [{ cards: [1] }] }), commitReports: async () => { commits++; } }),
    getSpendGuard: () => ({ authorize: () => ({ ok: true, identity: 'x' }), note() { } }), getSendUserInput: () => typingG.send, log: { warn() { }, log() { } }, groupHandedWaitMs: 50, schedule: (fn, ms) => { const t = setTimeout(fn, Math.min(ms, 60)); if (t && t.unref) t.unref(); return t; } });
  const pressed = WO.pressOf({ headers: { host: 'hub.example', 'sec-fetch-site': 'same-origin' }, socket: {} });
  let hg = null;
  try { hg = await sh.handOverGroups('w-group', { pressed }); } catch (e) { hg = { threw: e.message }; }
  ok(gateOf(rg.ok) && !!pressed && typedG.length === 1 && gateOf(hg) && hg.ok === false && commits === 0 && !sg._groupHandover && verdictOf(/keep waiting|ride its next turn/.test(String(hg.error || ''))),   // the fence's words, or the hand-over's own if a seam puts its turn check first
    'the group hand-over meets the fence: refused while a rewind is out — nothing written, the group messages NOT committed (they keep waiting for the next turn), the presser told so', JSON.stringify({ rg: rg.reason, hg, commits, typed: typedG.length }));
  try { sh.close && sh.close(); } catch { }
}

say('— §7 the real wrapper stamps every person frame');
async function wrapperLaws(wrapperFile, { absent = 3000 } = {}) {   // `absent`: how long to wait for a record the wrapper may never say
  const bad = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-checkpoints-w-'));
  const SID = 'sess-9-1700000000437';
  const buf = path.join(dir, SID + '.buf'), meta = path.join(dir, SID + '.json'), cap = path.join(dir, 'child-got.txt');
  const fake = path.join(dir, 'fake-claude.sh');
  fs.writeFileSync(fake, `#!/bin/bash\nwhile IFS= read -r l; do printf '%s\\n' "$l" >> ${cap}; printf '{"type":"result","subtype":"success"}\\n'; done\n`, { mode: 0o755 });
  const w = spawn(process.execPath, [wrapperFile, buf, meta, fake], { stdio: ['pipe', 'pipe', 'pipe'], detached: true, env: { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
  const wG = holdGroup(w);   // r12382: the wrapper's group by its record, taken in the spawn's own run
  const killGroup = () => { if (wG) endGroup(wG, 'SIGKILL'); else { try { w.kill('SIGKILL'); } catch { } } };   // no record (said): its own handle
  process.on('exit', killGroup); // a suite killed mid-leg leaves no wrapper and no stand-in behind
  let out = '';
  w.stdout.on('data', (d) => { out += d; });
  const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 25)); } return false; };
  const capLines = () => { const t = fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8') : ''; const nl = t.lastIndexOf('\n'); return nl < 0 ? [] : t.slice(0, nl).split('\n').filter(Boolean); };
  const outRecs = () => out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  try {
    if (!await until(() => fs.existsSync(meta))) { bad.push('wrapper:boot'); return bad; }
    const send = async (o, n) => { w.stdin.write(JSON.stringify(o) + '\n'); return until(() => capLines().length >= n); };
    const results = () => outRecs().filter((r) => r.type === 'result').length;
    await send({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'an idle ask' }] }, webui_msg_id: 'm-idle' }, 1);
    await until(() => results() >= 1);
    await send({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'a peer said' }] }, webui_msg_id: 'm-peer', webui_origin: 'peer' }, 2);
    await until(() => results() >= 2);
    const plain = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'no id' }] } };
    await send(plain, 3);
    await until(() => results() >= 3);
    // two frames in ONE write: the second arrives while the first's turn runs ⇒ HELD, sent at that turn's end
    const f1 = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'h one' }] }, webui_msg_id: 'm-h1' };
    const f2 = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'h two' }] }, webui_msg_id: 'm-h2' };
    w.stdin.write(JSON.stringify(f1) + '\n' + JSON.stringify(f2) + '\n');
    await until(() => capLines().length >= 5 && results() >= 5, 4000);
    await until(() => outRecs().filter((r) => r.type === 'frame_stamp').length >= 3, absent); // m-idle, m-h1, m-h2: the records, not a sleep
    const got = capLines().map((l) => { try { return JSON.parse(l); } catch { return null; } });
    const recs = outRecs(), st = recs.filter((r) => r.type === 'frame_stamp');
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!got[0] || !UUID.test(String(got[0].uuid || '')) || !capLines()[0].startsWith('{"uuid":')) bad.push(`wrapper:idle-frame-stamped (${capLines()[0] && capLines()[0].slice(0, 60)})`);
    const s0 = st.find((x) => x.msg_id === 'm-idle');
    if (!s0 || !got[0] || s0.cli_uuid !== got[0].uuid || 'uuid' in s0) bad.push(`wrapper:frame_stamp-says-it (${JSON.stringify(st)})`);
    if (!got[1] || got[1].uuid !== undefined || st.some((x) => x.msg_id === 'm-peer')) bad.push('wrapper:origin-frame-untouched');
    if (capLines()[2] !== JSON.stringify(plain)) bad.push('wrapper:no-id-frame-verbatim');
    const q2 = recs.findIndex((x) => x.type === 'queued_input' && x.msg_id === 'm-h2'), s2 = recs.findIndex((x) => x.type === 'frame_stamp' && x.msg_id === 'm-h2');
    const g4 = got.find((x) => x && x.webui_msg_id === 'm-h2');
    if (q2 < 0 || s2 < 0 || s2 < q2 || !g4 || recs[s2].cli_uuid !== g4.uuid) bad.push(`wrapper:a-held-frame-is-stamped-when-it-reaches-the-cli (queued ${q2}, stamp ${s2})`);
    if (s0) {
      await until(() => fs.existsSync(buf) && fs.readFileSync(buf, 'utf8').includes('"frame_stamp"'), 2600);
      if (!(fs.existsSync(buf) && fs.readFileSync(buf, 'utf8').includes('"frame_stamp"'))) bad.push('wrapper:stamp-in-the-buffer');
    }
    // ONE LIFE: OUR rewind request (vsr-) is SAID as it reaches the CLI — on stdout and in the buffer (a hub restart reads it
    // back); another control request is not (last: the stand-in answers every line with a result)
    // a NEW wrapper says nothing is out (its buffer starts empty): no rewind_out before our request
    if (outRecs().some((x) => x.type === 'rewind_out') || (fs.existsSync(buf) && fs.readFileSync(buf, 'utf8').includes('"rewind_out"'))) bad.push('wrapper:a-new-wrapper-says-nothing-out');
    const nCap = capLines().length;
    await send({ type: 'control_request', request_id: 'vsr-rw-wrap1', request: { subtype: 'rewind_conversation', target_message_uuid: '00000000-0000-4000-8000-000000000001' } }, nCap + 1);
    await send({ type: 'control_request', request_id: 'other-ctl-1', request: { subtype: 'set_permission_mode', mode: 'default' } }, nCap + 2);
    await until(() => outRecs().some((x) => x.type === 'rewind_out'), absent);
    const ro = outRecs().filter((x) => x.type === 'rewind_out');
    if (ro.length !== 1 || ro[0].request_id !== 'vsr-rw-wrap1' || !Number.isFinite(ro[0].at) || capLines().length !== nCap + 2) bad.push(`wrapper:rewind-out-said (${JSON.stringify(ro)})`);
    if (ro.length) await until(() => fs.existsSync(buf) && fs.readFileSync(buf, 'utf8').includes('"rewind_out"'), 2600);   // said: its buffer write follows (250 ms – 2 s)
    if (!(fs.existsSync(buf) && fs.readFileSync(buf, 'utf8').includes('"rewind_out"'))) bad.push('wrapper:rewind-out-in-the-buffer');
  } finally {
    try { w.stdin.end(); } catch { }
    killGroup();
    process.off('exit', killGroup);
    await new Promise((r) => { if (w.exitCode !== null || w.signalCode) r(); else { w.once('exit', r); setTimeout(r, 2000); } });
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
  }
  return bad;
}
{
  const bad = await wrapperLaws(path.join(REPO, 'data/bin/chat-wrapper.js'));
  const wsrc = read('data/bin/chat-wrapper.js');
  const sh = wsrc.slice(wsrc.indexOf('function steerHeld(entry, op) {'), wsrc.indexOf('\n}\n', wsrc.indexOf('function steerHeld(entry, op) {')));
  if (!((wsrc.match(/record\('frame_stamp'/g) || []).length === 1 && /function sayStamp\(msgId, uuid\) \{\n  if \(\(child && !childDead && child\.stdin && child\.stdin\.writable\) \|\| OFFSET_MODE\) record\('frame_stamp'/.test(wsrc)
    && /if \(entry\.stamp\) sayStamp\(entry\.msgId, entry\.stamp\);[^\n]*\n\s+if \(turnBusy \|\| cliOwesTurn\) handOver\(entry\.line/.test(sh))) bad.push('wrapper:every-road-to-the-cli-says-its-stamp');
  if (!/if \(parsed\.type === 'control_request' && \/\^vsr-\/\.test\(String\(parsed\.request_id \|\| ''\)\) && \(\(child && !childDead && child\.stdin && child\.stdin\.writable\) \|\| OFFSET_MODE\)\) record\('rewind_out'/.test(wsrc)) bad.push('wrapper:a-dropped-frame-is-never-said');
  ok(bad.length === 0, 'the REAL wrapper: an idle person frame reaches the CLI with a uuid (its first key) and frame_stamp says the same uuid as cli_uuid (stdout and the buffer; never a top-level uuid); a HELD frame is stamped only when it reaches the CLI (after its queued_input, at the drain); a frame with an origin and one with no message id reach it untouched', bad.join(' | '));
}

say('— §8 red controls (U2)');
{
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-checkpoints-r-'));
  process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });
  // the release's wrapper (its src beside it, as the wrapper requires ../../src)
  const g = spawnSync('git', ['-C', REPO, 'show', `${BASE}:data/bin/chat-wrapper.js`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (g.status === 0 && g.stdout) {
    fs.mkdirSync(path.join(T, 'old/data/bin'), { recursive: true });
    fs.writeFileSync(path.join(T, 'old/data/bin/chat-wrapper.js'), g.stdout);
    fs.symlinkSync(path.join(REPO, 'src'), path.join(T, 'old/src'));
    fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(T, 'old/node_modules'));
    const bad = await wrapperLaws(path.join(T, 'old/data/bin/chat-wrapper.js'), { absent: 400 });   // its source says none of them (proven below): no full wait
    // the control proves its plant first: the release's wrapper says no rewind_out
    if (/record\('rewind_out'/.test(g.stdout) || /record\('frame_stamp'/.test(g.stdout)) bad.length = 0;   // BOTH absent, or the brief waits prove nothing
    ok(gateOf(bad.some((b) => b.startsWith('wrapper:idle-frame-stamped'))) && gateOf(bad.some((b) => b.startsWith('wrapper:frame_stamp-says-it'))) && gateOf(bad.some((b) => b.startsWith('wrapper:a-held-frame'))) && verdictOf(bad.some((b) => b.startsWith('wrapper:rewind-out-said'))), `RED CONTROL the release ${BASE}'s wrapper sends an idle frame unstamped, says no stamp and no rewind_out`, bad.join(' | ') || 'all green');
  } else { skipped++; say(`  - SKIP the release ${BASE} wrapper control: not in this clone`); }
  // normalizer mutants: a scratch copy of src/ with one line changed
  const MSRC = read('src/message-manager.js');
  const NM = [
    ['the normalizer does not read our answer', "    if (String(requestId).startsWith(REWIND_REQUEST_PREFIX)) return this._processRewindAnswer(raw.response, emit); // B-437e: ours\n", '', 'answer:cuts-the-plan'],
    ['last-prompt left ignored', "      case 'last-prompt': return this._processLastPrompt(raw, emit);", "      case 'last-prompt-x': return this._processLastPrompt(raw, emit);", 'reload:cuts-from-cutUuid'],
    ['a heal that names a tool result\'s record is none', "    if (leafUuid === this._tipUuid || leafUuid === this._tipTurnUuid) return true;", '', 'reload:the-uncut-tip-is-a-tool-results-record'],
    ['…where a record of no turn stands behind it', "if (leafUuid === this._tipUuid || leafUuid === this._tipTurnUuid) return true;", "if (leafUuid === this._tipUuid) return true;", 'reload:…-and-a-system-record-stands-behind-it'],
    ['the CLI\'s heal row not read', "    if (this._pendingRowCut && this._healsThePendingCut(raw)) { this._pendingRowCut = null; return; }", '', 'reload:heal-row-cancels'],
    ['the stamp is not read', "      case 'frame_stamp': return this._processFrameStamp(raw, emit);", "      case 'frame_stamp-x': return this._processFrameStamp(raw, emit);", 'stamp:uuid-on-bubble'],
    ['the wrapper\'s record is not read', "      case 'rewind_out': if (typeof raw.request_id === 'string') this._rewindAsked = { id: raw.request_id, at: Number(raw.at) || 0, seenAt: Date.now(), lastId: (this.messages[this.messages.length - 1] || {}).id || null }; return;", '', 'door:a-hub-restart-reads-the-mark-back'],
    ['every user row is the person\'s words', " || !personRow(m).person) return null;", ") return null;", 'door:whose-the-newest-is', 'src/server/rewind-requests.js'],
    ['one that never reached the agent is the newest', " || NEVER_REACHED.has(m.queueState)", '', 'door:only-what-reached-the-agent-is-the-newest', 'src/server/rewind-requests.js'],
    ['the program\'s own note is the person\'s words', " || (m.startsTurn === false && !m.webuiMsgId)", '', 'door:the-programs-own-note-is-nobodys-words', 'src/server/rewind-requests.js'],
    ['a card\'s own words are the answer', "  if (who.why === 'tray-answer' && !said) return null;", '', 'door:a-picture-alone-answers-a-card', 'src/assistant-note.js'],
    ['the newest that goes with its hidden characters drawn', "personWords, quoted, plan.newestLeft)", "personWords, undefined, plan.newestLeft)", 'door:the-newest-shows-what-turns-its-line', 'src/server/rewind-requests.js'],
    ['the dry run names nothing', "const newest = newestGoingOf(messages, plan.ids, plan.targetMsgId, personWords, quoted, plan.newestLeft);", "const newest = null;", 'door:dry-run-names-the-newest-that-goes', 'src/server/rewind-requests.js'],
    ['the dry run keeps to itself that later messages stand above', ", ...(plan.above ? { above: true } : {}) };", " };", 'door:a-dry-run-says-what-is-drawn-above', 'src/server/rewind-requests.js'],
    ['the hub\'s mark lapses at the minute', "  if (said) return said;", "  if (said && now - said.at < REWIND_LIFE_MS) return said;", 'door:held-while-the-request-lives', 'src/server/rewind-requests.js'],
    ['the press marks nothing before its record', "  session._rewindOut = { id: out.requestId, at: now }; // one rewind at a time (rewindOut)", '', 'send:the-window-before-the-record', 'src/server/rewind-requests.js'],
    ['a late answer strikes what was sent after the request', "    const cut = echo && (this.messages.some((m) => m && m.uuid === echo) || this._leftAt(echo) >= 0) ? this._processRewindCut({ targetUuid: echo, untilId: asked && asked.lastId }, emit) : null;",
      "    const cut = echo && (this.messages.some((m) => m && m.uuid === echo) || this._leftAt(echo) >= 0) ? this._processRewindCut({ targetUuid: echo, untilId: null }, emit) : null;", 'answer:a-late-answer-never-strikes-a-later-send'],
    ['the fence trusts a wrapper clock running ahead', "  return Math.min(Number(o && o.at) || 0, Number(o && o.seenAt) || Infinity);", "  return Number(o && o.at) || 0;", 'send:the-fence-ends-a-minute-after-the-hub-saw-the-request', 'src/server/rewind-requests.js'],
    ['the fence says more than the minute (a clock stepped back)', "  return o ? Math.min(REWIND_LIFE_MS, Math.max(0, outAt(session, o) + REWIND_LIFE_MS - now)) : 0;", "  return o ? Math.max(0, outAt(session, o) + REWIND_LIFE_MS - now) : 0;", 'send:the-fence-never-says-more-than-the-minute', 'src/server/rewind-requests.js'],
    ['the fence is never up — judged ONLY through the typing path (proves the typing copy sees the mutated door)', "  return o ? Math.min(REWIND_LIFE_MS, Math.max(0, outAt(session, o) + REWIND_LIFE_MS - now)) : 0;", "  return 0;", 'send:refused-inside-the-minute', 'src/server/rewind-requests.js'],
    ['the press notes no bound for a late answer', "  try { session._normalizer.noteRewindPressed?.({ id: out.requestId, at: now, lastId: (messages[messages.length - 1] || {}).id || null }); } catch { } // the late answer's bound, and the moment", '', 'answer:a-late-answer-never-strikes-a-later-send (press', 'src/server/rewind-requests.js'],
    ['the person\'s send is not fenced', "    if (fence > 0) { const left = Math.ceil(fence / 1000); return { ok: false, code: 'rewind_out', left, i18n: { key: 'A rewind is on its way — your message was not sent. Send it after the rewind answers (in {s} s at the latest).', params: { s: left } }, error: `A rewind is on its way — this message was not sent. Send it after the rewind answers (in ${left} s at the latest).` }; }", '', 'send:refused-inside-the-minute', 'src/server/user-input.js'],
    ['the person\'s fence outlives the expiry', "  return o ? Math.min(REWIND_LIFE_MS, Math.max(0, outAt(session, o) + REWIND_LIFE_MS - now)) : 0;", "  return o ? 1 : 0;", 'send:goes-through-after-the-expiry', 'src/server/rewind-requests.js'],
    ['an earlier rewind\'s struck run reads as a twin', "  if (targetUuid == null && from < end && !take.some(startsATurn)) return { ids: take.map((m) => m.id), placed: true, already: true };",
      "  if (targetUuid == null && list.slice(from).some((m) => m && m.rewound)) return { ids: [], placed: true, already: true };", 'reload:a-second-rewind-to-the-same-leaf', 'src/rewind-cut.js'], // stale-pins: kept — the mutant PLANTS the old rule
    ['a card after the cut reads as a second rewind', "  if (targetUuid == null && from < end && !take.some(startsATurn)) return { ids: take.map((m) => m.id), placed: true, already: true };",
      "  if (targetUuid == null && from < list.length && !take.length) return { ids: [], placed: true, already: true };", 'reload:a-card-after-the-cut-is-no-second-rewind', 'src/rewind-cut.js'],
  ];
  // EACH MUTANT COMPILED IN PLACE (the one-life cure — the suite's fast time): ONE file's source changed and compiled under
  // its own path, so every other require is the real, already-loaded module — no scratch copy of src/, no module graph
  // reloaded per mutant; a file a mutant does not touch that requires the mutated one is compiled over it (`overrides`)
  const NodeModule = require('module');
  const compileAt = (rel, src, overrides = {}) => {
    const filename = path.join(REPO, rel);
    const m = new NodeModule(filename, null);
    m.filename = filename; m.paths = NodeModule._nodeModulePaths(path.dirname(filename));
    const real = m.require.bind(m);
    m.require = (id) => (Object.prototype.hasOwnProperty.call(overrides, id) ? overrides[id] : real(id));
    m._compile(src, filename);
    return m.exports;
  };
  const realDoor = require(path.join(REPO, 'src/server/rewind-requests.js'));
  for (const [name, from, to, law, file = 'src/message-manager.js'] of NM) {
    const FSRC = read(file);
    if (FSRC.split(from).length !== 2) { ok(false, `mutant «${name}»: its anchor is in ${file} exactly once`); continue; }
    const planted = FSRC.split(from).join(to);
    // A RED CONTROL PROVES ITS PLANT FIRST: the mutated source holds the planted line and no longer the anchor
    if (planted.includes(from) || (to && !planted.includes(to))) { ok(false, `mutant «${name}»: its plant is where it claims (${file})`); continue; }
    let bad;
    try {
      const cut = file === 'src/rewind-cut.js' ? compileAt(file, planted) : null;
      const mmMod = file === 'src/message-manager.js' ? compileAt(file, planted) : cut ? compileAt('src/message-manager.js', read('src/message-manager.js'), { './rewind-cut.js': cut }) : null;
      const MM = mmMod ? (backend, id, opts) => new mmMod.MessageManager(id, opts) : createMessageManager;
      const door = file === 'src/server/rewind-requests.js' ? compileAt(file, planted)
        : file === 'src/assistant-note.js' ? compileAt('src/server/rewind-requests.js', read('src/server/rewind-requests.js'), { '../assistant-note.js': compileAt(file, planted) }) : realDoor;
      const ui = compileAt('src/server/user-input.js', file === 'src/server/user-input.js' ? planted : read('src/server/user-input.js'), { './rewind-requests.js': door });
      bad = roadLaws(MM, { requestRewind: door.requestRewind, rewindOut: door.rewindOut, rewindFenceLeft: door.rewindFenceLeft, createUserInputSender: ui.createUserInputSender });
    } catch (e) { bad = [`threw: ${e.message}`]; }
    ok(verdictOf(bad.some((b) => b.startsWith(law))), `RED CONTROL «${name}» ⇒ the law «${law}» is red`, bad.join(' | ') || 'all green');
  }
}

say('— §9 the page\'s door');
{
  // lift a block of methods out of a class body in a real file (between two method heads), as a class over injected names
  const lift = (file, from, to, deps, edit = null) => {
    const src = edit ? anchored(read(file), ...edit) : read(file);
    const a = src.indexOf(from), b = src.indexOf(to, a + 1);
    if (a < 0 || b < 0) throw new Error(`lift: ${from} … ${to} not found in ${file}`);
    const names = Object.keys(deps);
    return new Function(...names, `return class { ${src.slice(a, b)} }`)(...names.map((k) => deps[k]));
  };
  const said = [];
  const T = (k, o) => String(k).replace(/\{(\w+)\}/g, (_, n) => (o && n in o ? String(o[n]) : `{${n}}`));
  const el = (cls = '') => {
    const kids = [], classes = new Set(String(cls).split(/\s+/).filter(Boolean));
    const e = { className: cls, children: kids, title: '', innerHTML: '', attrs: {}, onclick: null, removed: false,
      classList: { contains: (c) => classes.has(c), add: (c) => classes.add(c) },
      setAttribute(k, v) { this.attrs[k] = String(v); }, appendChild(c) { kids.push(c); c.parent = this; return c; },
      remove() { this.removed = true; const p = this.parent; if (p) { const j = p.children.indexOf(this); if (j >= 0) p.children.splice(j, 1); } },
      querySelector(sel) { const m = /^:scope > \.([\w-]+)$/.exec(sel); return m ? kids.find((k) => String(k.className).split(/\s+/).includes(m[1])) || null : null; } };
    return e;
  };
  const doc = { createElement: () => el() };
  const TURN_ROW = Object.freeze({ conversation: true, files: false, granularity: 'turn', redo: false, verb: 'thread/revert' });
  const metaCaps = (b) => ({ checkpoints: b === 'turn-harness' ? TURN_ROW : caps.capsOf(b).checkpoints });
  const R = lift('src/lib/chat-renderers.js', '  addRewindBtn(el, msg) {', '  extractMsgText(msg) {',
    { rewindPointOf: door.rewindPointOf, backendFeatureCaps: metaCaps, UI_ICONS: { rewind: '<svg/>' }, t: T, document: doc });
  const r = new R();
  const clicked = [];
  let live = true;
  Object.assign(r, { _onRewind: (m) => clicked.push(m.id), _canRewind: () => live, backend: 'claude', sessionId: 'sess-1' });
  const person = { id: 'p1', role: 'user', uuid: U(31), content: [{ type: 'text', text: 'ask' }] };
  const drawn = (msg, patch = {}, cls = 'chat-msg') => { const host = el(cls); host._rawMsg = msg; Object.assign(r, patch); r.addRewindBtn(host, msg); Object.assign(r, { backend: 'claude', sessionId: 'sess-1' }); return host.querySelector(':scope > .chat-rewind-btn'); };
  const btn = drawn(person);
  const bad = [];
  if (!btn || !/chat-open-editor-btn/.test(btn.className) || !/Rewind to here/.test(btn.title) || btn.innerHTML !== '<svg/>') bad.push('button:drawn-on-the-person');
  if (btn) { btn.onclick({ stopPropagation() { } }); if (JSON.stringify(clicked) !== '["p1"]') bad.push('button:click-asks-the-view'); }
  if (drawn({ ...person, uuid: null })) bad.push('button:no-uuid-no-door');
  if (drawn({ ...person, role: 'assistant' })) bad.push('button:agent-card');
  if (drawn({ ...person, originKind: 'peer-message' })) bad.push('button:peer');
  if (drawn({ ...person, rewound: 'rollback' })) bad.push('button:struck');
  if (drawn({ ...person, batchOf: U(99) })) bad.push('button:batch-member');
  if (drawn(person, { backend: 'opencode' })) bad.push('button:row-off-harness');
  if (drawn(person, { backend: 'codex' }) || drawn({ ...person, turnId: 'T-1', startsTurn: false }, { backend: 'codex' }) || !drawn({ ...person, turnId: 'T-1' }, { backend: 'codex' })) bad.push('button:by-turn-only-where-one-began');
  if (drawn(person, { sessionId: 'sub-x' })) bad.push('button:sub-agent-viewer');
  if (drawn(person, {}, 'chat-msg chat-gap-msg')) bad.push('button:gap-slab-copy');
  live = false; if (drawn(person)) bad.push('button:read-only-view'); live = true;
  { const host = el('chat-msg'); const m = { ...person, uuid: null }; host._rawMsg = m; r.addRewindBtn(host, m);
    m.uuid = U(32); r.patchRewindBtn(host, m); const b1 = host.querySelector(':scope > .chat-rewind-btn');
    r.patchRewindBtn(host, m); const n1 = host.children.filter((c) => /chat-rewind-btn/.test(c.className)).length;
    m.batchOf = U(33); r.patchRewindBtn(host, m);
    if (!b1 || n1 !== 1 || host.querySelector(':scope > .chat-rewind-btn')) bad.push('button:follows-the-uuid-and-the-batch'); }
  // the view: the click, the confirm, the frame, the answer, the refusals
  const clock = { now: 0, timers: [], n: 0 };
  const stubSet = (fn, ms) => { const id = ++clock.n; clock.timers.push({ id, fn, at: clock.now + ms, ms }); return id; };
  const stubClear = (id) => { clock.timers = clock.timers.filter((x) => x.id !== id); };
  const advance = (ms) => { clock.now += ms; for (const x of clock.timers.filter((y) => y.at <= clock.now)) { stubClear(x.id); x.fn(); } };
  let held = null;   // view._yes === 'hold': the confirm stays open until held(yes)
  const store = { m: new Map(), dead: false, getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { if (!this.dead) this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); }, get length() { return this.m.size; }, key(i) { return [...this.m.keys()][i] ?? null; } };
  const LIFTED = ['src/lib/chat-view.js', '  _rewindFromMessage(msg) {', '  // Fork a new session from a specific assistant message (the chat fork button).',
    { backendFeatureCaps: metaCaps, rewindPointOf: door.rewindPointOf, newestSeenOf: door.newestSeenOf, inSaidOrder: door.inSaidOrder, isSummary: door.isSummary, rewindPlanOf: door.rewindPlanOf, rewindAnswerOf: door.rewindAnswerOf, t: T,
      REWIND_LIFE_MS: door.REWIND_LIFE_MS, POINT_FIELDS: door.POINT_FIELDS, REWIND_REQUEST_PREFIX: door.REWIND_REQUEST_PREFIX, textOf: door.textOf, wordsBack, setTimeout: stubSet, clearTimeout: stubClear, sessionStorage: store,
      // B-c87d: chat-view's rewind answer focuses the composer through the late-focus door (its own gate: test-late-focus); here a
      // stand-in door that takes the keys, over the scene's clock
      openClock: () => clock.now, lastPersonAct: () => (box.actAt === undefined ? null : { at: box.actAt, target: box.actOn || null }), PAGE_START: 0, lateFocus: (v) => { if (v && typeof v.focus === 'function') v.focus(); return true; },
      showToast: (m, o) => said.push([m, o && o.type]),
      sendRefusedWords: new Function('t', 'return ' + (() => { const cv0 = read('src/lib/chat-view.js'), a = cv0.indexOf('function sendRefusedWords(m) {'); return cv0.slice(a, cv0.indexOf('\n}\n', a) + 2); })())(T),
      pressRefusedWords: new Function('t', 'return ' + (() => { const cv0 = read('src/lib/chat-view.js'), a = cv0.indexOf('function pressRefusedWords(m) {'); return cv0.slice(a, cv0.indexOf('\n}\n', a) + 2); })())(T),   // 主开发 r11325 G3
      showConfirmDialog: (o) => { said.push(['confirm', o]); return view._yes === 'hold' ? new Promise((res) => { held = res; }) : Promise.resolve(view._yes); } }];
  const noFloor = (C) => Object.assign(C.prototype, { _floorAt: () => 0 }) && C;   // a list from its first card on (chat-floor.js)
  const V = noFloor(lift(...LIFTED)), redV = (...edit) => noFloor(lift(...LIFTED, edit));
  const reqs = [];
  const view = new V();
  // the real ChatInput.putBack, lifted, over a fake textarea
  // row B-437e (r6527): the refused words' landing is the Stop put-back's own (src/queue-putback.js); a draft save is recorded
  const QPB = require(path.join(REPO, 'src/queue-putback.js')), drafts = [];
  const DOC = { activeElement: null };   // row B-437e's follow (r6573 (2)): the caret moves only in the box the person is in
  const CI = lift('src/lib/chat-input.js', '  putBack(text) {', '  setDisconnected(disconnected) {', { landDraftPrepend: QPB.landDraftPrepend, PUTBACK_SEP: QPB.PUTBACK_SEP, saveDraft: (k, id, v) => drafts.push(v), document: DOC });
  const box = new CI(); box._textarea = { value: '', dispatchEvent() { } }; box.isStreaming = false; box.focus = () => { };
  Object.assign(view, { sessionId: 'sess-1', _readOnly: false, _disposed: false, _yes: true, _chatInput: box,
    _getSessionIds: () => ({ backend: 'claude' }),
    ws: { connected: true, request: (msg, match, opts) => { const q = { msg, match, opts, done: false }; reqs.push(q); return () => { q.done = true; }; } } });
  const convo2 = [person, { id: 'a1', role: 'assistant', uuid: U(33), content: [] }, { id: 'p2', role: 'user', uuid: U(34), content: [{ type: 'text', text: 'two' }] }];
  view._messages = convo2;
  const tick = () => new Promise((res) => setTimeout(res, 0));
  box.isStreaming = true; said.length = 0; view._rewindFromMessage(person); await tick();
  if (said.length !== 1 || !/Stop the current answer first/.test(said[0][0]) || reqs.length) bad.push('view:busy-says-so-no-dialog');
  box.isStreaming = false;
  view._readOnly = true; said.length = 0; view._rewindFromMessage(person); await tick();
  if (said.length !== 1 || !/Resume this conversation first/.test(said[0][0]) || reqs.length) bad.push('view:read-only-says-resume');
  view._readOnly = false; said.length = 0;
  view._rewindFromMessage(person); await tick();
  // FIRST the server's plan (a dry run) — the confirm is worded from IT (the turns that go, the row's files fact)
  const qd = reqs[0];
  if (reqs.length !== 1 || !qd || qd.msg.dryRun !== true || said.some((x) => x[0] === 'confirm')) bad.push('view:asks-the-server-plan-first');
  qd && qd.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qd.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false });
  await tick();
  const conf = said.find((x) => x[0] === 'confirm');
  if (!conf || !/taken back — 2 turns/.test(conf[1].message) || !/Files on disk are not rolled back/.test(conf[1].message) || conf[1].danger !== true || !conf[1].confirmText) bad.push(`view:confirm-worded-from-the-server-plan (${conf && conf[1].message})`);
  const q = reqs[1];
  if (reqs.length !== 2 || !q || q.msg.dryRun || q.msg.type !== 'rewind' || q.msg.msgId !== 'p1' || q.msg.sessionId !== 'sess-1' || !q.msg.reqId || q.msg.lastSeenUuid !== U(34)
    || q.msg.expectTaken !== 3 || q.msg.expectTurns !== 2
    || q.opts.timeoutMs !== 15000 || typeof q.opts.isAlive !== 'function' || q.opts.isAlive() !== true) bad.push(`view:then-one-press-with-the-page-newest-uuid (${q && JSON.stringify(q.msg)})`);
  // a second press while the first is out: said, no second request, no dialog
  said.length = 0; view._rewindFromMessage(person); await tick();
  if (reqs.length !== 2 || !said.length || !/already on its way/.test(said[0][0])) bad.push('view:one-at-a-time');
  const matched = q && q.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: q.msg.reqId, ok: true, requestId: 'vsr-1', taken: 3, prompts: 2 });
  const wd = clock.timers.find((x) => x.ms === door.REWIND_LIFE_MS);
  if (!matched || !view._rewindBound?.has('vsr-1') || view._rewindLive !== 'vsr-1' || !wd) bad.push('view:result-arms-the-answer-for-one-life');
  if (q && q.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: 'someone-else' })) bad.push('view:another-result-is-not-ours');
  view._onRewindAnswer({ requestId: 'vsr-other', answer: { rewound: true, prefillText: 'x' }, taken: 3 });
  if (box._textarea.value) bad.push('view:another-answer-is-not-ours');
  said.length = 0;
  view._onRewindAnswer({ requestId: 'vsr-1', answer: { rewound: true, targetMessageUuid: U(31), prefillText: 'ask' }, taken: 3 });
  if (box._textarea.value !== 'ask' || view._rewindInFlight || !said.some((x) => /Rewound — 3 messages taken back\. Your words are back in the box\./.test(x[0]))) bad.push('view:answer-puts-words-back');
  // the box was in use: the real putBack keeps it, and the toast says so
  view._rewindBound.set('vsr-2', { taken: 1, text: 'ask', granularity: 'message' }); box._textarea.value = 'typing'; said.length = 0;
  view._onRewindAnswer({ requestId: 'vsr-2', answer: { rewound: true, prefillText: 'ask' }, taken: 1 });
  if (box._textarea.value !== 'typing' || !said.some((x) => /1 message taken back\. The box already had text/.test(x[0]))) bad.push('view:busy-box-kept');
  box._textarea.value = '';
  // the CLI refused: its reason, its words
  view._rewindBound.set('vsr-3', { taken: 1, text: 'ask', granularity: 'message' }); said.length = 0;
  view._onRewindAnswer({ requestId: 'vsr-3', answer: { rewound: false, reason: 'unseen_later_turn', error: 'unseen later turn', prefillText: null }, taken: 0 });
  if (!said[0] || !/changed meanwhile/.test(said[0][0])) bad.push('view:cli-refusal-said');
  // EVERY reason, its OWN words (a fallback line is not words)
  const WORDS = {
    'not-offered': /cannot be rewound/, 'not-a-point': /cannot be rewound/, 'already-rewound': /cannot be rewound/, 'compacted-away': /^The conversation was compacted after this message, so the agent no longer has it\. It cannot be rewound to\.$/, 'no-target-id': /does not know this message by an id/,
    'target-not-found': /changed meanwhile/, stopped: /Resume this conversation first/, 'turn-running': /Stop the current answer first/, queued: /waiting in the queue/,
    compacting: /being compacted\. When it is done, most messages before it can no longer be rewound to\.$/, pending: /already on its way/, 'pending-long': /no answer for over a minute — wait for it, or terminate this conversation and resume it, then rewind\.$/, rebuilding: /still loading/, 'page-behind': /not shown the newest messages/,
    commands_queued: /waiting in the queue/, prompt_pending: /Answer what the agent is asking/, turn_running: /Stop the current answer first/,
    target_not_found: /^The agent does not have this message, so the conversation was not rewound\.$/, stale_target: /changed meanwhile/, unseen_later_turn: /changed meanwhile/, state_changed: /changed meanwhile/,
    poll_tool_result_target: /cannot be rewound/, target_splits_tool_call: /cannot be rewound/, delivered_poll_events_in_range: /cannot be rewound/,
    persist_failed: /did not go through/, expired: /did not go through/, usage_limited: /usage limit/, 'cli-error': /refused the rewind: the CLI words/, 'no-answer': /did not go through/,
    'not-the-person': /Only you can rewind/, 'changed-since': /changed while you decided/,
    'older-kind': /kept in an older form that cannot be rewound/, 'older-program': /Terminate it and resume it, then rewind\.$/, 'kind-unsaid': /^It is not known yet whether this conversation can be rewound\./, 'queue-unread': /did not go through/, unanswered: /was not answered/, ended: /^The conversation ended before the rewind was answered\. To keep the words of the message you pressed, copy them now\. Then resume the conversation/,
    'turn-due': /^The next turn is about to begin, so nothing was taken back\. Try again in a moment\.$/, 'not-connected': /^VibeSpace is not connected to this conversation right now, so nothing was sent\. Try again in a moment\.$/,
  };
  const classOf = (r) => door.REWIND_REFUSALS[r] || (door.CLAUDE_REWIND_REASONS[r] || {}).cls || (r === 'cli-error' ? 'other' : 'failed');
  for (const [reason, rx] of Object.entries(WORDS)) {
    said.length = 0; view._sayRewindRefusal(reason, classOf(reason), 'the CLI words');
    if (!said[0] || said[0][1] !== 'error' || !rx.test(said[0][0])) bad.push(`view:refusal-words:${reason} (${said[0] && said[0][0]})`);
  }
  said.length = 0; view._sayRewindRefusal('cli-other', 'other', null);
  if (!said[0] || /cli-other/.test(said[0][0])) bad.push('view:no-internal-id-in-words');
  const allReasons = [...Object.keys(door.REWIND_REFUSALS), ...Object.keys(door.CLAUDE_REWIND_REASONS)];
  // the harness can, this one conversation cannot: said at the press, nothing asked
  { const n = reqs.length; view._rewindInFlight = false; view._rewindOff = 'older-kind'; said.length = 0; view._rewindFromMessage(person); await tick();
    if (reqs.length !== n || view._rewindInFlight || said.length !== 1 || !/older form/.test(said[0][0])) bad.push('view:a-conversation-that-cannot-says-so'); view._rewindOff = null; }
  if (allReasons.some((x) => !(x in WORDS))) bad.push(`view:a-reason-without-pinned-words (${allReasons.filter((x) => !(x in WORDS))})`);
  // cancel sends nothing; a closed view's late answer says nothing
  const n0 = reqs.length; view._yes = false; view._rewindInFlight = false; view._rewindFromMessage(person); await tick();
  const qc = reqs[n0]; qc && qc.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qc.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false }); await tick();
  if (reqs.length !== n0 + 1 || !qc || qc.msg.dryRun !== true) bad.push('view:cancel-sends-only-the-dry-run');
  // a dry run the server refuses is said, and no press follows
  view._yes = true; said.length = 0; view._rewindFromMessage(person); await tick();
  const qr = reqs[n0 + 1]; qr && qr.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qr.msg.reqId, ok: false, reason: 'not-the-person', cls: 'cannot' }); await tick();
  if (reqs.length !== n0 + 2 || !said.some((x) => /Only you can rewind/.test(x[0])) || said.some((x) => x[0] === 'confirm') || view._rewindInFlight) bad.push('view:a-refused-dry-run-is-said');
  // the socket is down: nothing is queued for the reconnect — said, no request
  view._disposed = false; view._rewindInFlight = false; view.ws.connected = false; said.length = 0;
  const nd = reqs.length; view._rewindFromMessage(person); await tick();
  if (reqs.length !== nd || !said.some((x) => /Not connected — nothing was sent/.test(x[0]))) bad.push('view:not-while-disconnected');
  view.ws.connected = true;
  // a dry run with no answer is CANCELLED at its timeout (never answered late into a confirm out of nowhere)
  said.length = 0; view._rewindFromMessage(person); await tick();
  const qt = reqs[reqs.length - 1]; qt && qt.opts.onTimeout();
  if (!qt || !qt.done || view._rewindInFlight || !said.some((x) => /No answer to the rewind yet/.test(x[0]))) bad.push('view:a-silent-dry-run-is-cancelled');
  // a plan that does not SAY files roll back keeps the caveat (an older server sends no `files`)
  said.length = 0; view._yes = false; view._rewindFromMessage(person); await tick();
  const qf = reqs[reqs.length - 1]; qf && qf.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qf.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2 }); await tick();
  const cf = said.find((x) => x[0] === 'confirm');
  if (!cf || !/Files on disk are not rolled back/.test(cf[1].message)) bad.push('view:the-caveat-unless-the-plan-says-files-roll-back');
  // the view closed while the confirm stood open: the press is SAID, nothing sent
  view._yes = true; said.length = 0; view._rewindFromMessage(person); await tick();
  const qx = reqs[reqs.length - 1]; const nx = reqs.length;
  qx && qx.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qx.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false });
  view._disposed = true; await tick();
  if (reqs.length !== nx || !said.some((x) => /The window was closed — nothing was sent/.test(x[0]))) bad.push('view:a-press-in-a-closed-view-is-said');
  // the CLI's «not to be sent again» reaches the words (no «Try again» for unseen_later_turn / stale_target)
  said.length = 0; view._sayRewindRefusal('unseen_later_turn', 'moved', 'unseen later turn', false);
  if (!said[0] || !/changed meanwhile — nothing was taken back\.$/.test(said[0][0])) bad.push(`view:no-try-again-when-not-resendable (${said[0] && said[0][0]})`);
  const n1 = reqs.length; view._rewindInFlight = false; view._rewindFromMessage(person); await tick();
  if (reqs.length !== n1) bad.push('view:a-closed-view-sends-nothing');
  view._disposed = false;
  // ONE LIFE on the page: the watchdog fires at REWIND_LIFE_MS (not before), SAYS it, frees the door — and the press stays
  // BOUND: an answer after the life still says the success and puts the words back (a local CLI never expires a request)
  const press = async (requestId, taken = 3, msg = person) => {
    view._yes = true; view._rewindInFlight = false; said.length = 0; view._rewindFromMessage(msg); await tick();
    const d = reqs[reqs.length - 1]; d.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: d.msg.reqId, ok: true, dryRun: true, taken, turns: 2, files: false }); await tick();
    const pq = reqs[reqs.length - 1]; pq.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: pq.msg.reqId, ok: true, requestId, taken, prompts: 2 });
  };
  view._behindSaid = true; await press('vsr-late'); if (view._behindSaid !== false) bad.push('view:a-page-the-hub-took-is-behind-no-more');
  said.length = 0; advance(door.REWIND_LIFE_MS - 1);
  if (said.length || !view._rewindInFlight) bad.push('view:no-word-before-the-life-ends');
  advance(1);
  if (!said.some((x) => /^The rewind did not answer within a minute — nothing has been taken back yet\. Messages can be sent again; a new rewind waits until this one answers\.$/.test(x[0])) || view._rewindInFlight || !view._rewindBound.has('vsr-late')) bad.push('view:the-life-ends-said-and-still-bound');
  said.length = 0; box._textarea.value = '';
  view._onRewindAnswer({ requestId: 'vsr-late', answer: { rewound: true, targetMessageUuid: U(31), prefillText: 'ask' }, taken: 3 });
  if (box._textarea.value !== 'ask' || !said.some((x) => /Rewound — 3 messages taken back\. Your words are back in the box\./.test(x[0])) || view._rewindBound.has('vsr-late')) bad.push('view:a-late-answer-binds');
  // …and over a page that is out of touch, or did not get what came meanwhile: nothing here says that it was not taken back
  for (const over of [{ _disconnected: true }, { _missed: { known: 1, out: false } }]) {
    await press('vsr-apart'); said.length = 0; Object.assign(view, over); advance(door.REWIND_LIFE_MS); const told = said.map((x) => x[0]).join(' ');
    if (!/The rewind was not answered\. If messages are still taken back, they are marked here then\.$/.test(told) || /nothing has been taken back/.test(told)) bad.push(`view:a-minute-over-out-of-touch (${told})`);
    Object.assign(view, { _disconnected: false, _missed: null }); view._onRewindAnswer({ requestId: 'vsr-apart', answer: { refused: 'unanswered' }, taken: 0 }); said.length = 0; box._textarea.value = '';
  }
  // never «0 messages»: an echo the hub does not hold cuts nothing live (the next history load draws it) — said so; no
  // words from the CLI ⇒ the message's own
  await press('vsr-zero', 4); said.length = 0; box._textarea.value = '';
  view._onRewindAnswer({ requestId: 'vsr-zero', answer: { rewound: true, targetMessageUuid: U(77), prefillText: null }, taken: 0 });
  if (box._textarea.value !== 'ask' || !said.some((x) => /^Rewound to before your message\. This window could not mark what was taken back; it is marked after VibeSpace restarts or this conversation is resumed\. Your words are back in the box\.$/.test(x[0])) || said.some((x) => /\b0 messages/.test(x[0])) || clock.timers.length) bad.push(`view:no-zero-count-and-the-message-words (${said.map((x) => x[0])}, «${box._textarea.value}»)`);
  // a twin's answer (the cut was drawn by a rebuild first): a plain success, never «could not mark»
  await press('vsr-twin', 3); said.length = 0; box._textarea.value = '';
  view._onRewindAnswer({ requestId: 'vsr-twin', answer: { rewound: true, targetMessageUuid: U(31), prefillText: 'ask' }, taken: 0, already: true });
  if (!said.some((x) => /^Rewound to before your message\. Your words are back in the box\.$/.test(x[0])) || said.some((x) => /could not mark/.test(x[0]))) bad.push(`view:a-twin-answer-is-a-plain-success (${said.map((x) => x[0])})`);
  // A MESSAGE WHOSE ROW IS ON ITS WAY TO THE HUB (主开发 r18380; src/server/short-load.js): the hub holds the answer back; the page says so once it takes longer than a blink, and the question then comes by itself, unless the person went on: then that is said
  {
    view._yes = false;   // the question comes, and is answered with no: what goes out behind a yes is told of elsewhere
    const older = { ...person, id: 'above-1', inRows: true }, notes = [], WAITS = /still being read/, WENT = /^You went on with something else, .* Nothing was taken back\.$/, heard = new Set(), scene = async (of, { after = 0, act = null, on = null, click = false, answer = {}, msg = older, doors = [] } = {}) => {
      Object.assign(of, { _messages: convo2, _yes: false, _rewindInFlight: false, _disposed: false, _filesCheckNote: null, _messageList: { contains: (x) => x === 'a message' || x?.inList === true, querySelectorAll: () => doors, addEventListener: (_, go) => heard.add(go), removeEventListener: (_, go) => heard.delete(go) } }); said.length = 0; notes.length = 0; box.actAt = clock.now; clock.now += 5; const was = clock.timers.length;
      of._rewindFromMessage(msg); await tick();
      const q = reqs[reqs.length - 1], early = said.filter((x) => WAITS.test(x[0])).length;
      advance(after); if (act !== null) { box.actAt = clock.now + act; box.actOn = on; } if (click) for (const go of [...heard]) go({ target: on });
      const note = said.filter((x) => WAITS.test(x[0])).length;
      if (answer) q.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: q.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false, ...answer }); else q.opts.onTimeout();
      await tick(); const timers = clock.timers.length - was + heard.size; delete box.actAt; delete box.actOn;
      return JSON.stringify([early, note, notes.length ? notes.every((n) => n.gone) : null, of._filesCheckNote === null, said.some((x) => x[0] === 'confirm'), said.some((x) => /No answer to the rewind yet/.test(x[0])), of._rewindInFlight, timers]);
    };
    const noting = LIFTED.map((x) => (x && x.showToast ? { ...x, showToast: (m, o) => { said.push([m, o && o.type]); const n = { gone: false, remove() { this.gone = true; }, contains: (x) => x === 'the note' }; if (WAITS.test(m)) notes.push(n); return n; } } : x)), viewOf = (...edit) => Object.assign(new (noFloor(lift(...noting, ...(edit.length ? [edit] : []))))(), view);
    const v = viewOf(), got = { quick: await scene(v, { after: 300 }), slow: await scene(v, { after: 900 }), gone: await scene(v, { after: 900, act: -10 }), scrolled: await scene(v, { after: 900, act: -2000 }), quickAct: await scene(v, { after: 300, act: -10 }), never: await scene(v, { after: 900, answer: false }), known: await scene(v, { after: 900, act: -10, msg: { ...older, rowAt: -40 } }) };
    const want = { quick: '[0,0,null,true,true,false,false,0]', slow: '[0,1,true,true,true,false,false,0]', gone: '[0,1,true,true,false,false,false,0]', scrolled: '[0,1,true,true,true,false,false,0]', quickAct: '[0,0,null,true,true,false,false,0]', never: '[0,1,true,true,false,true,false,0]', known: '[0,0,null,true,true,false,false,0]' };
    for (const k of Object.keys(want)) if (got[k] !== want[k]) bad.push(`view:a-row-on-its-way-${k} (${got[k]})`);
    // gone on: said in a line of its own. The same button once more, a finger on the conversation, the note itself: no going on
    const words = () => said.map((x) => x[0]), HERE = '(!(act?.at > pressed) || !!act.target &&', stays = async (of, on, click = false) => { const s = await scene(of, { after: 900, act: -10, on, click }); return [s === want.slow, words().some((x) => WENT.test(x))]; };
    await scene(v, { after: 900, act: -10, on: 'the box' }); const went = words().filter((x) => WENT.test(x)).length, on = (...is) => ({ inList: true, closest: (q) => (q.split(', ').some((x) => is.includes(x)) ? {} : null) }), here = [await stays(v, 'a message'), await stays(v, 'the note'), await stays(v, on('button', '.chat-rewind-btn'), true)], far = await stays(viewOf(HERE, '(!(act?.at > pressed) || false &&'), 'a message');
    // a finger that scrolls comes down on a card's head, or on a link, and clicks neither; whoever opens one, or writes in a card, has gone on
    const slid = [await stays(v, on('summary')), await stays(v, on('.chat-link'))], opens = [await stays(v, on('summary'), true), await stays(v, on('.chat-link'), true), await stays(v, on('textarea'))], down = await stays(viewOf('&& !writes(act.target)', "&& !act.target.closest?.('summary')"), on('summary'));
    if (went !== 1 || JSON.stringify(here) !== '[[true,false],[true,false],[true,false]]' || JSON.stringify([slid, opens, far, down]) !== '[[[true,false],[true,false]],[[false,true],[false,true],[false,true]],[false,true],[false,true]]') bad.push(`view:who-goes-on-is-told-and-who-stays-is-asked (${JSON.stringify([went, here, slid, opens, far, down])})`);
    // «Rewind to here» on another message meanwhile: that is the press, and its question the one that comes; and the connection goes meanwhile: said, and the door is free
    const second = async (of) => {
      Object.assign(of, { _messages: convo2, _yes: false, _rewindInFlight: false, _disposed: false, _filesCheckNote: null, _rowWait: null, _messageList: { contains: () => false, querySelectorAll: () => [] } }); said.length = 0; notes.length = 0; box.actAt = clock.now; clock.now += 5; const was = clock.timers.length;
      of._rewindFromMessage(older); await tick(); const a = reqs[reqs.length - 1]; advance(900); of._rewindFromMessage({ ...older, id: 'above-2' }); await tick(); const b = reqs[reqs.length - 1], out = [b.msg.msgId, a.done, notes.length > 0 && notes[0].gone];
      b.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: b.msg.reqId, ok: true, dryRun: true, taken: 1, turns: 1, files: false }); await tick();
      const asked = said.filter((x) => x[0] === 'confirm').length; clock.timers.length = was; delete box.actAt; return JSON.stringify([...out, asked]);
    };
    const newest = await second(v), first = await second(viewOf('if (this._rowWait && this._rowWait.id !== msg.id) this._rowWait.leave();', ''));
    if (newest !== '["above-2",true,true,1]' || first === newest || !first.startsWith('["above-1",false')) bad.push(`view:another-message-pressed-meanwhile (${newest} ${first})`);
    await scene(v, { after: 0, answer: false }); said.length = 0; box.actAt = clock.now; v._rewindFromMessage(older); await tick(); const lone = reqs[reqs.length - 1]; advance(900); v._rowWait?.leave(true); const gone2 = [lone.done, v._rewindInFlight, v._rowWait, said.filter((x) => /No answer to the rewind yet/.test(x[0])).length, notes.every((n) => n.gone)]; delete box.actAt;
    if (JSON.stringify(gone2) !== '[true,false,null,1,true]') bad.push(`view:the-connection-goes-while-it-waits (${JSON.stringify(gone2)})`);
    // …told by the window's own handler of its connection, as it was made (round 917)
    const HAND = read('src/lib/chat-view.js').split('    this._stateHandler = (connected) => {')[1].split('\n    };')[0], ENDS = '        this._rowWait?.leave(true);\n', left = (src) => { const left2 = [], w = { _hideTyping() { }, _connNotice: { down() { }, up() { } }, _rowWait: { leave: (x) => left2.push(x) }, _reconnectAttach() { } }; new Function('connected', 'container', src).call(w, false, { classList: { toggle() { } } }); return JSON.stringify(left2); };
    if (left(HAND) !== '[true]' || left(anchored(HAND, ENDS, '')) !== '[]') bad.push(`view:a-lost-connection-ends-the-wait (${left(HAND)})`);
    // not yet, after twelve seconds; and no row comes at all: said so, and the button goes from every message that was drawn on that account, from no other
    const drawn = (rec) => { const el = { classList: { contains: (c) => c === 'chat-gap-msg' }, _rawMsg: rec, door: true, querySelector: () => ({ remove() { el.door = false; } }) }; return el; }, doors = [older, { ...older, id: 'above-2' }, { ...older, id: 'above-3', rowAt: -40 }, { ...person, id: 'held', inList: true }].map((rec) => drawn({ ...rec }));
    await scene(v, { after: 900, answer: { ok: false, reason: 'rebuilding', cls: 'busy' }, doors }); const later = [words().filter((x) => /still loading/.test(x)).length, doors.filter((el) => el.door).length];
    await scene(v, { after: 900, answer: { ok: false, reason: 'target-not-found', cls: 'moved' }, doors }); const lone2 = [words().filter((x) => /too far back/.test(x)).length, doors.filter((el) => el.door).length];   // this one alone has none (主开发 r19331): its button goes, and no other
    if (JSON.stringify(lone2) !== '[1,3]') bad.push(`view:the-rows-came-and-not-this-one (${JSON.stringify(lone2)})`);
    await scene(v, { after: 900, answer: { ok: false, reason: 'target-not-found', cls: 'moved', noRows: true }, doors }); const none = [words().filter((x) => /too far back/.test(x)).length, JSON.stringify(doors.map((el) => [el.door, el._rawMsg.inRows === true])), v._rewindInFlight];
    if (JSON.stringify([later, none]) !== JSON.stringify([[1, 4], [1, '[[false,false],[false,false],[true,true],[true,false]]', false]])) bad.push(`view:a-row-that-does-not-come (${JSON.stringify([later, none])})`);
    const pushy = await scene(viewOf(HERE, '(true ||'), { after: 900, act: -10 }), mute = await scene(viewOf('due ? this._awaitRow(msg.id, () => { this._rewindCancel?.(); free(); }) : () => true;', '() => true;'), { after: 900 });
    if (pushy === want.gone || mute === want.slow) bad.push('CONTROL:view:a-row-on-its-way');
    view._yes = true;
  }
  // THE HUB HOLDS NO LIST OF IT YET (`notLoaded`): a window that a Resume opened drew its first page by itself. It attaches, and the question comes by itself once the list is there: once a press, and where that list cannot be read, or the person went on, that is said
  {
    const LATE = { type: 'rewind-result', sessionId: 'sess-1', ok: false, reason: 'rebuilding', cls: 'busy', notLoaded: true }, NAMED = { ...LATE, reason: 'target-not-found', cls: 'moved', notLoaded: undefined }, again = async (of, { loaded = true, first = LATE, msg = person, second = { ok: true, dryRun: true, taken: 3, turns: 2, files: false }, act = null, hears = true } = {}) => {
      let went = 0; Object.assign(of, { _messages: [msg, ...convo2.slice(1)], _yes: false, _rewindInFlight: false, _rewindAgain: null, _rewindListCame: null, _rowWait: null, _disposed: false, _filesCheckNote: null, _messageList: { contains: () => false, querySelectorAll: () => [], addEventListener() { }, removeEventListener() { } }, _reattach() { went++; } });
      said.length = 0; box.actAt = clock.now; clock.now += 5; const n = reqs.length, was = clock.timers.length; of._rewindFromMessage(msg); await tick(); const a = reqs[reqs.length - 1]; a.match({ ...first, reqId: a.msg.reqId }); await tick(); advance(900); const waits = [went, of._rewindInFlight, said.filter((x) => /still being read/.test(x[0])).length]; if (act !== null) box.actAt = clock.now + act;
      if (hears) { of._resetPending = {}; of._rewindListCame?.(loaded); await tick(); of._messages = [{ ...person, id: 'sess-1:u:p' }, ...convo2.slice(1)]; of._resetPending = null; if (loaded) advance(100); } else advance(60000); await tick(); const b = reqs.length > n + 1 ? reqs[reqs.length - 1] : null; if (b && b.msg.msgId !== 'sess-1:u:p') bad.push(`view:the-hub-holds-no-list-yet-under-its-name (${b.msg.msgId})`); if (b) { b.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: b.msg.reqId, ...second }); await tick(); }
      delete box.actAt; return JSON.stringify([...waits, reqs.length - n, went, said.some((x) => x[0] === 'confirm'), said.filter((x) => /still loading/.test(x[0])).length, said.filter((x) => /^You went on with something else/.test(x[0])).length, said.filter((x) => /No answer to the rewind yet/.test(x[0])).length, of._rewindInFlight, of._rewindListCame, clock.timers.length - was]);
    };
    view._yes = false; const v = new V(); Object.assign(v, view); const got = { asks: await again(v), twice: await again(v, { second: { ...LATE } }), unread: await again(v, { loaded: false }), left: await again(v, { act: -10 }), mute: await again(v, { hears: false }), named: await again(v, { first: NAMED, msg: { ...person, id: 'api:u:p' } }), gone: await again(v, { first: NAMED }) }, want = { asks: '[1,true,1,2,1,true,0,0,0,false,null,0]', twice: '[1,true,1,2,1,false,1,0,0,false,null,0]', unread: '[1,true,1,1,1,false,1,0,0,false,null,0]', left: '[1,true,1,1,1,false,0,1,0,false,null,0]', mute: '[1,true,1,1,1,false,0,0,1,false,null,0]', named: '[1,true,1,2,1,true,0,0,0,false,null,0]', gone: '[0,false,0,1,0,false,0,0,0,false,null,0]' };   // (`named`: another page's attach had the list read; the cards here still have the names of the page's own read)
    for (const k of Object.keys(want)) if (got[k] !== want[k]) bad.push(`view:the-hub-holds-no-list-yet-${k} (${got[k]})`);
    const C = redV("if (!again && (m.notLoaded === true || (m.reason === 'target-not-found' && /^api:/.test(msg.id)))) { this._rewindOnceLoaded(msg, free); return true; }", ''), red = Object.assign(new C(), view); if (await again(red) === want.asks) bad.push('CONTROL:view:the-hub-holds-no-list-yet');
    view._yes = true;
  }
  // BOUND BEFORE IT IS SENT: the result frame never comes (lost in a drop) — the CLI's answer under the page's own id binds
  view._yes = true; view._rewindInFlight = false; said.length = 0; view._rewindFromMessage(person); await tick();
  { const d = reqs[reqs.length - 1]; d.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: d.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false }); await tick(); }
  const ql = reqs[reqs.length - 1]; ql.opts.onTimeout(); said.length = 0; box._textarea.value = '';
  view._onRewindAnswer({ requestId: door.REWIND_REQUEST_PREFIX + ql.msg.reqId, answer: { rewound: true, targetMessageUuid: U(31), prefillText: 'ask' }, taken: 3 });
  if (box._textarea.value !== 'ask' || !said.some((x) => /Rewound — 3 messages taken back\./.test(x[0])) || view._rewindInFlight || clock.timers.length) bad.push('view:bound-before-it-is-sent');
  {
    view._yes = true; view._rewindInFlight = false; view._rewindFromMessage(person); await tick();
    const d = reqs[reqs.length - 1]; d.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: d.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false }); await tick();
    const qa = reqs[reqs.length - 1];
    view._onRewindAnswer({ requestId: door.REWIND_REQUEST_PREFIX + qa.msg.reqId, answer: { rewound: true, prefillText: 'ask' }, taken: 3 });
    view._yes = 'hold'; view._rewindFromMessage(person); await tick();      // the next press's dry run is out
    const qn = reqs[reqs.length - 1]; said.length = 0;
    qa.opts.onTimeout();                                                      // the answered press's own wait ends
    if (!qa.done || qn.done || said.length || !view._rewindInFlight) bad.push('view:an-answered-press-timeout-touches-nothing-else');
    qn.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qn.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false }); await tick();
    held && held(false); await tick();
  }
  // the answer is read by the ROW's granularity: a press through a 'turn' row (its JSON-RPC error keeps its words)
  const turnMsg = { id: 'pt', role: 'user', turnId: 'T-1', content: [{ type: 'text', text: 'turn ask' }] };
  const keepIds = view._getSessionIds, keepMsgs = view._messages;
  view._getSessionIds = () => ({ backend: 'turn-harness' }); view._messages = [turnMsg];
  await press('vsr-turn', 1, turnMsg); said.length = 0;
  view._onRewindAnswer({ requestId: 'vsr-turn', answer: { error: { message: 'boom' } }, taken: 0 });
  if (!said[0] || !/refused the rewind: boom/.test(said[0][0])) bad.push(`view:read-by-the-row-granularity (${said[0] && said[0][0]})`);
  // Codex cuts first and may fail after it, or do it late: the message of a press that ended so is struck all the same — said then, the words back
  box._textarea.value = ''; said.length = 0; view._settleLateRewind({ ids: ['another'] });
  if (said.length || box._textarea.value) bad.push('view:a-late-cut-of-another-message-says-nothing');
  view._settleLateRewind({ ids: ['pt', 'at'] });
  if (box._textarea.value !== 'turn ask' || !said.some((x) => /^Rewound to before your message\. Your words are back in the box\.$/.test(x[0]))) bad.push(`view:a-late-cut-gives-the-words-back (${said.map((x) => x[0])}, «${box._textarea.value}»)`);
  box._textarea.value = ''; said.length = 0; view._settleLateRewind({ ids: ['pt'] });
  if (said.length || box._textarea.value) bad.push('view:…once');
  for (const [id, answer, owed] of [['vsr-silent', { refused: 'unanswered' }, true], ['vsr-busy', { refused: 'turn-running' }, false], ['vsr-old', { refused: 'unanswered' }, false]]) {
    await press(id, 1, turnMsg); view._onRewindAnswer({ requestId: id, answer, taken: 0 }); if (id === 'vsr-old' && view._rewindLate) view._rewindLate.until = 0;
    box._textarea.value = ''; said.length = 0; view._settleLateRewind({ ids: ['pt'] });
    if ((box._textarea.value === 'turn ask') !== owed || (said.length > 0) !== owed) bad.push(`view:a-late-cut-after ${id} (${said.map((x) => x[0])}, «${box._textarea.value}»)`);
  }
  await press('vsr-one', 1, turnMsg); view._onRewindAnswer({ requestId: 'vsr-one', answer: { refused: 'unanswered' }, taken: 0 }); await press('vsr-two', 1, turnMsg);   // a new press: the one before is over for this box
  box._textarea.value = ''; said.length = 0; view._settleLateRewind({ ids: ['pt'] }); if (said.length || box._textarea.value) bad.push('view:a-new-press-ends-the-late-one');
  view._onRewindAnswer({ requestId: 'vsr-two', answer: { result: {} }, taken: 1 }); box._textarea.value = '';
  // a minute and no answer, on a page in touch: Codex cuts before its word comes, and the wrapper's own asks may take longer than the minute
  const minute = async (id, by = {}) => { await press(id, 1, turnMsg); Object.assign(view, by); said.length = 0; advance(door.REWIND_LIFE_MS); const told = said.map((x) => x[0]).join(' '); for (const k of Object.keys(by)) delete view[k]; view._onRewindAnswer({ requestId: id, answer: { refused: 'turn-running' }, taken: 0 }); said.length = 0; return told; };
  const min1 = await minute('vsr-min'), min2 = await minute('vsr-min-red', { _sayMinuteOver: redV("bound?.granularity === 'turn' || ", '').prototype._sayMinuteOver });
  if (!/The rewind was not answered\. If messages are still taken back, they are marked here then\.$/.test(min1)) bad.push(`view:a-minute-over-where-the-cut-comes-first (${min1})`);
  if (!/nothing has been taken back yet/.test(min2)) bad.push(`view:RED CONTROL it says that nothing went (${min2})`);
  // SOMEBODY ELSE's cut takes the same message (another page's press, Codex's own terminal): nothing is given back, and the wait is over
  view._messages = [{ ...turnMsg, id: 'early', turnId: 'T-0' }, { id: 'line', role: 'system', content: [] }, turnMsg];
  for (const [what, cut, owed] of [['it names the press it answers', { ids: ['pt'], requestId: 'vsr-theirs' }, false], ['it begins at an earlier message', { ids: ['early', 'line', 'pt'] }, false], ['it begins above what this page holds', { ids: ['unloaded', 'pt'] }, false], ['a line of its own turn stands before it', { ids: ['line', 'pt'] }, true]]) {
    await press('vsr-mine', 1, turnMsg); view._onRewindAnswer({ requestId: 'vsr-mine', answer: { refused: 'unanswered' }, taken: 0 }); const waited = !!view._rewindLate;
    box._textarea.value = ''; said.length = 0; view._settleLateRewind(cut);
    if (!waited || view._rewindLate || (box._textarea.value === 'turn ask') !== owed || (said.length > 0) !== owed) bad.push(`view:whose-cut-it-is: ${what} (${waited}, ${said.map((x) => x[0])}, «${box._textarea.value}»)`);
  }
  // …and a press that met NO answer is over with it too, so no history gives its words back later. One still out keeps its own answer, and so does the one the cut names
  for (const [what, live, by, stays] of [['no answer in its minute', false, 'vsr-theirs', false], ['still out', true, 'vsr-theirs', true], ['the cut answers it', false, 'vsr-lost', true]]) {
    await press('vsr-lost', 1, turnMsg); if (!live) view._rewindLive = null; view._settleLateRewind({ ids: ['pt'], requestId: by }); const has = view._rewindBound.has('vsr-lost'), kept = view._keptRewindIds().includes('vsr-lost');
    if (has !== stays || kept !== stays) bad.push(`view:a-press-with-no-answer-is-over-at-their-cut: ${what} (${has}, ${kept})`);
    view._rewindBound.delete('vsr-lost'); view._keepRewind('vsr-lost', null); stubClear(view._rewindAnswerTimer); view._rewindLive = null; view._rewindInFlight = false;
  }
  // …one that the tab alone keeps as well (this page was loaded again since the press). RED: the presses this page bound, alone
  for (const [what, View, want] of [['kept by the tab', V, false], ['RED CONTROL', redV('for (const [id, b] of this._pressesOut()) if', 'for (const [id, b] of (this._rewindBound || [])) if'), true]]) {
    await press('vsr-tab', 1, turnMsg); view._rewindBound = new Map(); view._rewindLive = null; stubClear(view._rewindAnswerTimer); View.prototype._settleLateRewind.call(view, { ids: ['pt'], requestId: 'vsr-theirs' });
    if (view._keptRewindIds().includes('vsr-tab') !== want) bad.push(`view:a-press-the-tab-keeps-is-over-at-their-cut: ${what}`);
    view._keepRewind('vsr-tab', null); view._rewindInFlight = false;
  }
  // A MINUTE AND NO ANSWER, where the view was built again meanwhile and begins below the pressed message: never «nothing has been taken back yet»
  await press('vsr-gone', 1, turnMsg); { const was = view._messages; view._messages = [{ id: 'later', role: 'assistant', content: [] }]; said.length = 0; advance(door.REWIND_LIFE_MS); view._messages = was; }
  if (said.length !== 1 || !/^The rewind was not answered\. If messages are still taken back, they are marked here then\.$/.test(said[0][0]) || view._rewindInFlight || !view._rewindBound.has('vsr-gone')) bad.push(`view:a-minute-over-below-its-message (${said.map((x) => x[0])})`);
  view._rewindBound.delete('vsr-gone'); view._keepRewind('vsr-gone', null); said.length = 0;
  // THE HUB STARTED AGAIN, or this page was loaded again, between the press and its answer: the history read then holds the message struck, and no op says so any more
  {
    const struck = (m) => ({ ...m, rewound: 'rollback' }), CUTLINE = { id: 'cut', role: 'system', noticeKind: 'rewound', content: [] }, first = { ...turnMsg, id: 'early', turnId: 'T-0' };
    const again = (v2, from) => { const b = new CI(); b._textarea = { value: '', dispatchEvent() { } }; b.focus = () => { }; return Object.assign(v2, { sessionId: 'sess-1', _readOnly: false, _disposed: false, _chatInput: b, _getSessionIds: view._getSessionIds, ws: view.ws, _messages: from }); };
    /** one press (`how` it stands when the history comes), the history → [the words in the box, how often it is said, whether a press is still out], then the same history once more */
    const read2 = async (how, history, { View = V, reloaded = false, twice = false, start = 0, minutes = 0 } = {}) => {
      store.m.delete('vs-rewind:sess-1'); view._rewindBound = new Map(); view._rewindLate = null; view._rewindLive = null; view._messages = [first, turnMsg];
      if (twice) await press('vsr-older', 1, turnMsg);   // it met no answer
      await press('vsr-h', 1, turnMsg); if (how) view._onRewindAnswer({ requestId: 'vsr-h', answer: how, taken: how.result ? 1 : 0 });
      if (minutes) for (const b of view._rewindBound.values()) b.at -= minutes * 60000;
      const v = reloaded ? again(new View(), history) : Object.assign(view, { _messages: history }); v._windowStart = start; v._chatInput._textarea.value = ''; said.length = 0;
      const settle = View === V ? () => v._settleStruck() : () => View.prototype._settleStruck.call(v); settle();
      const got = [v._chatInput._textarea.value, said.length, !!v._rewindInFlight]; settle(); if (said.length !== got[1]) got.push('said again'); stubClear(view._rewindAnswerTimer); view._rewindInFlight = false; return JSON.stringify(got);
    };
    const GAVE = '["turn ask",1,false]', NOTHING = '["",0,false]', here = [first, struck(turnMsg), CUTLINE], above = [struck({ id: 'line', role: 'system', content: [] }), struck(turnMsg), CUTLINE], NO = { refused: 'unanswered' };
    const upper = [struck({ id: 'later', role: 'user', content: [] }), struck({ id: 'answer', role: 'assistant', content: [] }), struck({ ...turnMsg, saidAbove: true, ts: 2 }), CUTLINE], SUM = { id: 'sum', role: 'user', summary: true, content: [] };
    for (const [what, got, want] of [
      ['the press still out, its message struck', await read2(null, here), GAVE], ['…on a page loaded again', await read2(null, here, { reloaded: true }), GAVE],
      ['a press that met no answer', await read2(NO, here), GAVE], ['its message stands: the press is still out', await read2(null, [first, turnMsg]), '["",0,true]'],
      ['the cut began at an earlier message: somebody else\'s, and this press is over', await read2(null, [struck(first), struck(turnMsg), CUTLINE]), NOTHING],
      ['an earlier message was struck by another cut before it', await read2(null, [struck(first), { ...CUTLINE, id: 'cut0' }, struck(turnMsg), CUTLINE]), GAVE],
      ['answered with a yes: said already, an older press on the same message with it', await read2({ result: {} }, here, { twice: true }), NOTHING],
      ['pressed six minutes ago, on a page left open', await read2(null, here, { minutes: 6 }), NOTHING], ['four minutes ago', await read2(null, here, { minutes: 4 }), GAVE],
      ['struck from the first card this page was given, with more above it: where that cut began is not known', await read2(null, above, { start: 7 }), NOTHING], ['the same cards, and nothing above them', await read2(null, above), GAVE], ['more above, and the cut begins here', await read2(null, here, { start: 7 }), GAVE],
      ['a message from above the list\'s begin: what its cut took with it was said after it, and is drawn before it', await read2(null, upper, { start: 7 }), GAVE],
      ['…and the cut began at an older one from above', await read2(null, [...upper.slice(0, 3), struck({ ...first, saidAbove: true, ts: 1 }), CUTLINE], { start: 7 }), NOTHING],
      ['the first card this page was given is a summary, which stands inside any cut: where this one began is not known', await read2(null, [SUM, struck(turnMsg), CUTLINE], { start: 1 }), NOTHING],
      ['…or one from above the list\'s begin, said before the cut', await read2(null, [{ ...first, saidAbove: true, ts: 1 }, struck(turnMsg), CUTLINE], { start: 1 }), NOTHING],
      ['…behind the summary one that stands: the cut begins here', await read2(null, [SUM, first, struck(turnMsg), CUTLINE], { start: 1 }), GAVE],
      ['a message from above the list\'s begin, the first card this page was given: an older one of them may be missing', await read2(null, [struck({ ...turnMsg, saidAbove: true, ts: 2 }), upper[0], CUTLINE], { start: 7 }), NOTHING],
      ['…struck from this page\'s first card on, one from above with it', await read2(null, [struck(turnMsg), { ...above[0], saidAbove: true, ts: 1 }, CUTLINE], { start: 7 }), NOTHING],
    ]) if (got !== want) bad.push(`view:the-history-settles-a-press: ${what} (${got})`);
    await read2(null, [first, turnMsg]); const kept = JSON.parse(store.getItem('vs-rewind:sess-1') || '{}'); for (const k of Object.keys(kept)) kept[k].at = Date.now() - 6 * door.REWIND_LIFE_MS; store.setItem('vs-rewind:sess-1', JSON.stringify(kept));
    { const old = again(new V(), here); said.length = 0; old._settleStruck(); if (!Object.keys(kept).length || said.length || old._chatInput._textarea.value) bad.push(`view:a-press-of-six-minutes-ago-is-over (${said.map((x) => x[0])})`); }
    // RED: the older press not let go of at the yes; the cut's own beginning not looked for
    const Kept = redV('    this._rewindLate = null; this._releaseStruck?.(bound.msgId);', '    '), ofKept = view._onRewindAnswer; view._onRewindAnswer = Kept.prototype._onRewindAnswer;
    const twiceSaid = await read2({ result: {} }, here, { twice: true }); view._onRewindAnswer = ofKept;
    if (twiceSaid !== GAVE) bad.push(`view:RED CONTROL an older press kept after a yes says nothing (${twiceSaid})`);
    const whole = await read2(null, [struck(first), { ...CUTLINE, id: 'cut0' }, struck(turnMsg), CUTLINE], { View: redV("while (from > 0 && said[from - 1]?.noticeKind !== 'rewound') from--;", 'from = 0;') });
    if (whole !== NOTHING) bad.push(`view:RED CONTROL every struck message taken for one cut gives the words back (${whole})`);
    const slab = await read2(null, above, { start: 7, View: redV('if (this._windowStart > 0 && struck.includes(first)) { this._rewindLate = null; return; }', '') });
    const EDGE = 'const first = said[i].saidAbove ? this._messages[0] : this._messages.find((m) => m && !m.saidAbove && !isSummary(m));', edges = [];
    for (const [from, to, cards] of [[EDGE, 'const first = this._messages[0];', [SUM, struck(turnMsg), CUTLINE]], [' && !isSummary(m));', ');', [SUM, struck(turnMsg), CUTLINE]], ['m && !m.saidAbove && !isSummary(m)', 'm && !isSummary(m)', [{ ...first, saidAbove: true, ts: 1 }, struck(turnMsg), CUTLINE]], ['said[i].saidAbove ? this._messages[0] : ', '', [struck({ ...turnMsg, saidAbove: true, ts: 2 }), upper[0], CUTLINE]]]) edges.push(await read2(null, cards, { start: 7, View: redV(EDGE, EDGE.replace(from, () => to)) }));
    if (!edges.every((x) => x === GAVE)) bad.push(`view:RED CONTROL the slab's own first card asked, whatever it is, gives the words back (${edges.join(' ')})`);
    const asDrawn = await read2(null, upper, { View: redV('const said = inSaidOrder(this._messages), i', 'const said = this._messages, i') }); view._windowStart = undefined;
    if (asDrawn !== NOTHING) bad.push(`view:RED CONTROL the cut's beginning looked for in the order the page draws gives the words back (${asDrawn})`);
    if (slab !== GAVE) bad.push(`view:RED CONTROL a cut from above the slab taken for this press gives its words back (${slab})`);
    store.m.delete('vs-rewind:sess-1'); view._rewindBound = new Map(); view._rewindLate = null; view._messages = [turnMsg];
    // THE CONVERSATION ENDED with this tab's press still out: said once, and the door is free; no press out: nothing (whether an end IS one, the handler asks: test-midturn-order §15 (6))
    await press('vsr-end', 1, turnMsg); said.length = 0; view._rewindEnded(); const onEnd = [said.length, /^The conversation ended before the rewind was answered\./.test((said[0] || [])[0] || ''), view._rewindInFlight, clock.timers.length];
    view._rewindEnded(); if (JSON.stringify(onEnd) !== '[1,true,false,0]' || said.length !== 1) bad.push(`view:the-end-is-said-once (${JSON.stringify(onEnd)}, ${said.length})`);
    store.m.delete('vs-rewind:sess-1');
  }
  // A CARD DRAWN BY ITS FILE LINE (.chat-gap-msg) stands in none of this window's arrays. NO DOOR OFFERS WHAT THE PRESS REFUSES (主开发 r16782): the hub's own word on the
  // card (`inList`: its list holds it; `inRows`: it let go of it, and has a row of it) opens the button, the phone's row and the press, all three; without it there is none, and what is pressed all the same says why
  {
    const was = { _getSessionIds: view._getSessionIds, _messages: view._messages, _rewindBound: view._rewindBound, _windowEnd: view._windowEnd, _total: view._total }, GAP = 'chat-msg chat-gap-msg';
    let rows = []; const MENU = ['src/lib/chat-view.js', '  _showMsgMenu(msg, x, y) {', '  _showMsgMeta(msg, x, y) {', { t: T, copyText: async () => { }, showToast: () => { }, backendFeatureCaps: metaCaps, rewindPointOf: door.rewindPointOf, showContextMenu: (x, y, items) => { rows = items; return { classList: { add() { } } }; } }], Menu = lift(...MENU);
    Object.assign(view, { _getSessionIds: () => ({ backend: 'claude' }), winInfo: { backend: 'claude' }, _renderers: { extractMsgText: () => 'ask' }, _messages: convo2, _windowEnd: 3, _total: 3 });
    const phone = (msg, View = Menu) => { rows = []; View.prototype._showMsgMenu.call(view, msg, 0, 0); return rows.some((x) => x.label === 'Rewind to here'); };
    /** pressed, and the hub's plan taken: the frame that goes out, or what is said instead */
    const pressed = async (msg) => {
      const n = reqs.length; Object.assign(view, { _yes: true, _rewindInFlight: false, _rewindLive: null, _rewindBound: new Map() }); said.length = 0; view._rewindFromMessage(msg); await tick();
      const q = reqs[n]; if (q) { q.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: q.msg.reqId, ok: true, dryRun: true, taken: 9, turns: 4, files: false }); await tick(); await tick(); }
      const p = reqs[n + 1]; stubClear(view._rewindAnswerTimer); store.m.delete('vs-rewind:sess-1'); view._rewindInFlight = false;
      return p ? `${p.msg.msgId} ${p.msg.expectTaken} ${p.msg.expectTurns}` : said.map((x) => x[0]).join();
    };
    const far = { ...person, id: 'far', uuid: U(41) }, HELD = { ...far, inList: true }, LEFT = { ...far, inRows: true }, TOO = 'This message is too far back in the conversation to be rewound to.', doors = async (msg, cls = GAP) => JSON.stringify([!!drawn(msg, {}, cls), phone(msg), await pressed(msg)]);
    for (const [what, got, want] of [['held in the hub\'s list', await doors(HELD), '[true,true,"far 9 4"]'], ['its list let go of it, and the hub has a row of it', await doors(LEFT), '[true,true,"far 9 4"]'], ['above all that the list holds', await doors(far), `[false,false,"${TOO}"]`], ['its name given to a later place of the file', await doors({ ...far, inList: false }), `[false,false,"${TOO}"]`],
      ['a card of this window', await doors(person, 'chat-msg'), '[true,true,"p1 9 4"]'], ['the window\'s own message, drawn by line too', await doors({ ...person, inList: true }), '[true,true,"p1 9 4"]'], ['a held card that is no message of the person\'s', JSON.stringify([!!drawn({ ...HELD, originKind: 'peer-message' }, {}, GAP), phone({ ...HELD, originKind: 'peer-message' })]), '[false,false]']])
      if (got !== want) bad.push(`view:a-card-drawn-by-line: ${what} (${got})`);
    // RED: as it was, no button on any such card while the phone offered it on every one; the button on every one; the press that looks among this window's cards alone
    const LINE = "if (el.classList?.contains?.('chat-gap-msg') && msg?.inList !== true && msg?.inRows !== true) return;", RLIFT = ['src/lib/chat-renderers.js', '  addRewindBtn(el, msg) {', '  extractMsgText(msg) {', { rewindPointOf: door.rewindPointOf, backendFeatureCaps: metaCaps, UI_ICONS: { rewind: '<svg/>' }, t: T, document: doc }];
    const button = (to, msg) => { const X = lift(...RLIFT, [LINE, to]), x = Object.assign(new X(), { _onRewind() { }, _canRewind: () => true, backend: 'claude', sessionId: 'sess-1' }), host = el(GAP); x.addRewindBtn(host, msg); return !!host.querySelector(':scope > .chat-rewind-btn'); };
    const Offers = lift(...MENU, ['this._rewindHeld(msg) && ', '']), Here = redV('this._hubKnows(msg) && !this._messages.some((m) => m.id === msg.id) ? [msg] : this._messages;', 'this._messages;'), own = view._planOver; view._planOver = Here.prototype._planOver;
    const here = await pressed(HELD); view._planOver = own; delete view._planOver;
    const reds = JSON.stringify([button("if (el.classList?.contains?.('chat-gap-msg')) return;", HELD), phone(far, Offers), button('', far), here, button("if (el.classList?.contains?.('chat-gap-msg') && msg?.inList !== true) return;", LEFT)]);   // stale-pins: kept — the red copies' own text
    if (reds !== `[false,true,true,"${TOO}",false]`) bad.push(`view:RED CONTROL a card drawn by line offers what the press refuses, or refuses what it could (${reds})`);
    // 主开发 r17530 (2): far up, «go to the end first» is no help for a card whose name a later place of the file took (the page says so on it: src/lib/chat-view-seek.js nameByPlace)
    const lost = { ...far, inList: false }, OLDPART = 'This is an older part of the conversation. Go to the end of the conversation first, then come back to this message and rewind.'; view._teleported = true;
    const up = [await pressed(lost), await pressed(far)], own2 = view._rewindFromMessage; view._rewindFromMessage = redV(' && msg.inList !== false) this._sayOlderPart();', ') this._sayOlderPart();').prototype._rewindFromMessage;
    const upRed = await pressed(lost); view._rewindFromMessage = own2; delete view._rewindFromMessage; view._teleported = false;
    if (JSON.stringify(up) !== JSON.stringify([TOO, OLDPART]) || upRed !== OLDPART) bad.push(`view:a renamed card far up says that it is too far back; RED: it sends them to the end (${JSON.stringify([up, upRed])})`);
    // …and the plan each tier's press takes is made over the same cards (r17530 (3)): one that forgot it plans over this window's cards alone, where a card drawn by its line is not
    const plans = read('src/lib/chat-view.js').match(/rewindPlanOf\(row, [^\n]*?, msg\.id, \{ live: true \}\)/g) || [];
    if (plans.length !== 3 || !plans.every((p) => p.startsWith('rewindPlanOf(row, this._planOver(msg), '))) bad.push(`view:every tier plans over the same cards (${plans.join(' | ')})`);
    // ONE SET OF BUTTONS A CARD: one drawn by its line is dressed as it is made, and again as it takes the old one's place (src/lib/chat-view.js _swapMessageEl)
    const GUARD = " || el.querySelector?.(':scope > .chat-open-editor-btn')", dressed = (edit = null) => {
      const D = lift('src/lib/chat-renderers.js', '  addOpenInEditorBtn(el) {', '  addMsgMoreBtn(el) {', { UI_ICONS: {}, t: T, document: doc }, edit), put = (cls) => (host) => { host.appendChild(el(cls)); }, x = Object.assign(new D(), { addMsgMoreBtn() { }, addForkBtn: put('fork'), addRewindBtn: put('rewind') }), host = el(GAP);
      Object.assign(host, { _rawMsg: person, style: {} }); x.addOpenInEditorBtn(host); x.addOpenInEditorBtn(host); return host.children.map((k) => k.className).join(' ');
    };
    if (dressed() !== 'chat-open-editor-btn fork rewind' || dressed([GUARD, '']) !== 'chat-open-editor-btn fork rewind chat-open-editor-btn fork rewind') bad.push(`view:a card dressed twice has one set of buttons; RED: two, one over the other (${dressed()} / ${dressed([GUARD, ''])})`);
    Object.assign(view, was); view._rewindLive = null;
  }
  // FAR UP IN A LONG CONVERSATION the page holds a window that ends before the conversation does. What it has shown there still counts as shown
  {
    const card = (n) => ({ id: 'w' + n, role: 'user', turnId: 'T-' + n, content: [{ type: 'text', text: 'ask ' + n }] }), work = (n) => ({ id: 'w' + n, role: 'assistant', content: [] });
    // the last turn is longer than the window: at the end it holds none of the person's messages, so only the card that stands last there says how far the page has shown
    const all = [...[1, 2, 3].map(card), work(4), work(5)], at = (from, to, over = {}) => Object.assign(view, { _messages: all.slice(from, to), _windowStart: from, _windowEnd: to, _total: 5, _teleported: false }, over);
    const asked = async (msg) => { const n = reqs.length; view._rewindInFlight = false; said.length = 0; view._rewindFromMessage(msg); await tick(); const q = reqs[n]; view._rewindInFlight = false; return q ? `${q.msg.lastSeenUuid}>${q.msg.shownTo || ''}` : `not asked: ${said.map((x) => x[0]).join()}`; };
    view._shownTo = null; at(0, 5); const whole = await asked(all[1]); at(3, 5); view._noteShown(); at(0, 2); const up = await asked(all[1]);   // the end is let go of only after it was noted (_trimEdge)
    view._shownTo = null; at(0, 2); const never = await asked(all[1]);
    if (whole !== 'w3>' || up !== 'w2>w5' || never !== 'w2>') bad.push(`view:what-was-shown-stays-shown (${[whole, up, never]})`);
    at(0, 0, { _teleported: true }); const gap = await asked(all[1]); at(3, 5); const above = await asked(all[1]); said.length = 0; at(0, 3); view._sayRewindRefusal('page-behind', 'moved'); const behind = (said[0] || [])[0]; said.length = 0; at(0, 5); view._sayRewindRefusal('page-behind', 'moved');
    const OLDER = /This is an older part of the conversation\. Go to the end of the conversation first, then come back to this message and rewind\.$/;
    if (!OLDER.test(gap) || !/This message is too far back in the conversation to be rewound to\.$/.test(above) || !OLDER.test(behind) || !/not shown the newest messages/.test((said[0] || [])[0])) bad.push(`view:the-older-part-says-so (${[gap, above, behind, (said[0] || [])[0]].join(' | ')})`);
    const Now = redV('...((!seen || this._awayFromEnd()) && this._shownTo ? { shownTo: this._shownTo } : {}) };', '};'), own = view._shownNow; view._shownNow = Now.prototype._shownNow; at(3, 5); view._noteShown(); at(0, 2); const red = await asked(all[1]); view._shownNow = own; delete view._shownNow;
    if (red !== 'w2>') bad.push(`view:RED CONTROL what was shown is not named (${red})`);
    // THE NEWEST MESSAGE THAT GOES is named to a reader who is not at the end: scrolled up in a window that ends with the conversation, or in an older part of it. At the end the confirm is as it was
    view._atLiveTail = lift('src/lib/chat-view.js', '  _atLiveTail(scrollTop, scrollHeight, clientHeight) {', '  /** THE PIN CHANGES IN ONE PLACE', {}).prototype._atLiveTail;   // the page's own measure of the end
    const worded = async (over, newest, C = null, above = {}) => {
      at(0, 5, over); if (C) view._confirmText = C.prototype._confirmText; view._yes = false; view._rewindInFlight = false; said.length = 0; const n = reqs.length; view._rewindFromMessage(all[1]); await tick();
      const q = reqs[n]; if (q) q.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: q.msg.reqId, ok: true, dryRun: true, taken: 4, turns: 2, files: true, newest, ...above }); await tick();
      const x = said.find((s) => s[0] === 'confirm'), m = x && x[1].message; delete view._confirmText; view._yes = true;
      return Array.isArray(m) && /taken back — 2 turns/.test(m[0]) ? m.slice(1).join(' / ') : typeof m === 'string' && /taken back — 2 turns/.test(m) ? 'the number alone' : `no confirm (${said.map((s) => s[0])})`;
    };
    const YOURS = { yours: true, text: 'and then' }, AGENTS = { yours: false, text: 'the answer' }, UP = { _pinned: false }, END = { _pinned: true }, OLDEST = { _pinned: true, _windowEnd: 4 }, list = (scrollTop) => ({ scrollTop, scrollHeight: 1000, clientHeight: 400, querySelectorAll: () => [] });
    const says = [await worded(END, YOURS), await worded(UP, YOURS), await worded(UP, AGENTS), await worded(OLDEST, AGENTS), await worded(UP, null)].join(' | '), gone = [await worded(UP, null, null, { newestLeft: true }), await worded(END, null, null, { newestLeft: true }), await worded(UP, null, redV('else if (said.newestLeft === true && ', 'else if (false && '), { newestLeft: true })].join(' | '), placed = [await worded({ _pinned: false, _messageList: list(600) }, YOURS), await worded({ _pinned: true, _messageList: list(100) }, YOURS)].join(' | ');
    view._messageList = undefined;
    if (says !== 'the number alone | The newest of your messages that is taken back: “and then” | The newest of the agent\'s messages that is taken back: “the answer” | The newest of the agent\'s messages that is taken back: “the answer” | the number alone') bad.push(`view:the-confirm-names-the-newest-that-goes (${says})`);
    if (gone !== 'The newest message that is taken back is not quoted here: only steps of the agent come after it. | the number alone | the number alone') bad.push(`view:the-confirm-says-that-the-newest-is-not-quoted (${gone})`);   // …the last: RED, the sentence left out
    if (placed !== 'the number alone | The newest of your messages that is taken back: “and then”') bad.push(`view:the-end-is-read-from-the-place-not-the-pin (${placed})`);
    // …at the end as well, where the end does not show it; and where later messages stand above the pressed one, that
    const BEHIND = { ...YOURS, behind: true }, OVER = { above: true }, told = [await worded(END, BEHIND), await worded(END, YOURS, null, OVER), await worded(UP, YOURS, null, OVER), await worded(END, null, null, OVER)].join(' | '), OVERS = 'Some messages that stand above it here were written after it: they are taken back too.', NEWEST = 'The newest of your messages that is taken back: “and then”';
    if (told !== [NEWEST, OVERS, `${OVERS} / ${NEWEST}`, OVERS].join(' | ')) bad.push(`view:the-confirm-says-what-the-end-does-not-show (${told})`);
    const still = [await worded(END, BEHIND, redV('last.behind === true || ', '')), await worded(END, null, redV('const lines = said.above === true ?', 'const lines = false ?'), OVER)].join(' | ');
    if (still !== 'the number alone | the number alone') bad.push(`view:RED CONTROL the number alone, though the end does not show what goes (${still})`);
    const Mute = redV("if (text && (last.behind === true || !this._seesTheEnd()))", 'if (false)'), mute = await worded(UP, YOURS, Mute), Shut = redV('!this._seesTheEnd()))', '!this._pinned))'), shut = await worded(OLDEST, AGENTS, Shut); view._pinned = undefined;
    if (mute !== 'the number alone' || shut !== 'the number alone') bad.push(`view:RED CONTROL the number alone for a reader who is not at the end (${mute} | ${shut})`);
    // A PAGE WITH A HOLE: what came while it was out of touch is still asked for, or did not come whole, and a card stands below that place. It names no
    // message of theirs, so the hub refuses, and it notes no end. Where nothing more is on its way that refusal builds the view again
    const heals = [], sees = async (over) => { at(0, 5, over); view._shownTo = null; const q = await asked(all[1]); view._noteShown(); const n = view._shownTo; said.length = 0; heals.length = 0; view._behindSaid = false; view._sayRewindRefusal('page-behind', 'moved'); return `${q} ${n || '-'} ${heals.join() || '-'} ${wordsOf(said[0])}`; }, wordsOf = (x) => (/^This page has not shown the newest messages yet/.test((x || [])[0] || '') ? 'wait' : /^This page had missed newer messages, so it is being read again\. Look at them, then rewind\.$/.test((x || [])[0] || '') ? 'anew' : '?');
    view._reorderStale = (why) => heals.push(why);
    const HOLES = [['whole', {}, 'w3> w5 - wait'], ['asked for', { _missed: { known: 4, out: true } }, 'null> - - wait'], ['left out', { _missed: { known: 4, out: false } }, 'null> - missed anew'], ['…in an older part of it too', { _missed: { known: 4, out: false }, _windowEnd: 4 }, 'null> - missed anew'], ['a card that could not be drawn', { _seqPoisoned: true }, 'null> - missed anew']];
    for (const [what, over, want] of HOLES) { const got = await sees({ _missed: null, _seqPoisoned: false, ...over }); if (got !== want) bad.push(`view:a-page-with-a-hole: ${what} (${got})`); }
    const Blind = redV('    if (this._holed()) return { lastSeenUuid: null };\n', ''); view._shownNow = Blind.prototype._shownNow; at(0, 5, { _missed: { known: 4, out: false }, _seqPoisoned: false }); const passes = await asked(all[1]); delete view._shownNow;
    if (passes !== 'w3>') bad.push(`view:RED CONTROL a page with a hole names the card below it (${passes})`);
    // whole as far as it knows, and refused as behind twice running at its own end: waiting did not help, it is built again. Another refusal between, an older part, or
    // what is still on its way: no
    const twice = (reasons, over = {}) => { at(0, 5, { _missed: null, _seqPoisoned: false, _behindSaid: false, ...over }); heals.length = said.length = 0; for (const r of reasons) view._sayRewindRefusal(r, 'moved'); return heals.length; };
    const again = [twice(['page-behind']), twice(['page-behind', 'page-behind']), twice(['page-behind', 'turn-running', 'page-behind']), twice(['page-behind', 'page-behind'], { _windowEnd: 4 }), twice(['page-behind', 'page-behind'], { _missed: { known: 4, out: true } })].join();
    if (again !== '0,1,0,0,0') bad.push(`view:behind-twice-running-is-built-again (${again})`);
    twice(['page-behind', 'page-behind']); const both = said.map(wordsOf).join(); if (both !== 'wait,anew') bad.push(`view:the-second-time-it-says-that-it-is-read-again (${both})`);
    const Waits = redV(' || (again && this._behindSaid && !this._missed)', ''); view._sayRewindRefusal = Waits.prototype._sayRewindRefusal; const waits = twice(['page-behind', 'page-behind']); delete view._sayRewindRefusal;
    if (waits !== 0) bad.push(`view:RED CONTROL told to wait for ever (${waits})`);
    delete view._reorderStale;
    Object.assign(view, { _windowStart: undefined, _windowEnd: undefined, _total: undefined, _teleported: undefined, _shownTo: undefined, _missed: undefined, _seqPoisoned: undefined, _behindSaid: undefined, _rewindInFlight: false }); said.length = 0;
  }
  box._textarea.value = '';
  view._getSessionIds = keepIds; view._messages = keepMsgs;
  // ONE LIFE (3): THE TAB KEEPS THE BINDING — a page reloaded before the CLI's answer (a NEW view, nothing in memory) binds
  // it: the success said, the words back, the tab's entry gone. Its RED CONTROL: a storage that keeps nothing (its plant
  // proven first: nothing kept after the press) leaves the reloaded page silent
  const reloadLaw = async (id) => {
    const out = [];
    await press(id, 3);
    const keptRaw = store.getItem('vs-rewind:sess-1');
    const view2 = new V(), box2 = new CI();
    box2._textarea = { value: '', dispatchEvent() { } }; box2.focus = () => { };
    Object.assign(view2, { sessionId: 'sess-1', _readOnly: false, _disposed: false, _chatInput: box2, _getSessionIds: () => ({ backend: 'claude' }), ws: view.ws, _messages: view._messages });
    said.length = 0;
    view2._onRewindAnswer({ requestId: id, answer: { rewound: true, targetMessageUuid: U(31), prefillText: null }, taken: 3 });   // no words from the CLI: the message's own
    if (box2._textarea.value !== 'ask' || !said.some((x) => /^Rewound — 3 messages taken back\. Your words are back in the box\.$/.test(x[0]))) out.push('view:a-reloaded-page-binds-the-answer');
    const left = store.getItem('vs-rewind:sess-1');
    if (left && JSON.parse(left)[id]) out.push('view:the-answer-leaves-the-tab');
    view._onRewindAnswer({ requestId: id, answer: { rewound: true, prefillText: 'ask' }, taken: 3 }); box._textarea.value = ''; said.length = 0;   // the first page settles
    return { out, kept: keptRaw ? JSON.parse(keptRaw) : {} };
  };
  { const lr = await reloadLaw('vsr-reload');
    if (lr.out.length || !lr.kept['vsr-reload'] || lr.kept['vsr-reload'].msgId !== 'p1' || lr.kept['vsr-reload'].granularity !== 'message' || Object.keys(lr.kept['vsr-reload']).some((k) => !['msgId', 'granularity', 'at'].includes(k))) bad.push(`view:the-tab-keeps-the-binding-ids-only (${lr.out.join(',')} ${JSON.stringify(lr.kept)})`);
    store.dead = true;
    const dead = await reloadLaw('vsr-reload-dead');
    store.dead = false;
    if (Object.keys(dead.kept).includes('vsr-reload-dead')) bad.push('view:RED CONTROL its plant (a storage that keeps nothing) is not in place');
    else if (!dead.out.includes('view:a-reloaded-page-binds-the-answer')) bad.push('view:RED CONTROL a dead storage left the reloaded page binding (the leg proves nothing)'); }
  // ONE LIFE (4): a send THE HUB REFUSED while a rewind is out comes back into an EMPTY box, with its door and the seconds
  // the hub said; a box in use is never overwritten
  box._textarea.value = ''; box._attachments = []; box._renderAttachments = () => { };
  box._sentAwaiting = new Map([['m42', { text: 'my next ask', attachments: [] }], ['m-other', { text: 'x', attachments: [] }]]); box._pendingSend = { text: 'my next ask', msgId: 'm42' }; said.length = 0;
  box.sentLanded('m-other');                         // ANOTHER message's op landed between the send and the refusal: m42 is still kept
  view._sayRefusedSend(box.refusedSend('m42'), 42);
  if (box._textarea.value !== 'my next ask' || box._pendingSend || box._sentAwaiting.has('m42') || !said.some((x) => /^A rewind is on its way — your message was not sent; it is back in the box\. Send it after the rewind answers \(in 42 s at the latest\)\.$/.test(x[0]))) bad.push(`view:a-refused-send-comes-back-with-its-door (${said.map((x) => x[0])})`);
  // r6527: a box holding words typed SINCE takes the refused words IN FRONT, a blank line between (the Stop put-back's landing):
  // every typed character kept, the caret on the person's own text, one save
  box._textarea = { value: 'typing', selectionStart: 3, selectionEnd: 6, dispatchEvent() { }, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; } };
  box._sentAwaiting.set('m7', { text: 'other', attachments: [] }); said.length = 0; drafts.length = 0;
  DOC.activeElement = box._textarea;   // the person is in the box (r6573 (2): the caret moves only there)
  view._giveRefusedBack({ code: 'rewind-out', msgId: 'm7', left: 7 });
  DOC.activeElement = null;
  if (box._textarea.value !== 'other\n\ntyping' || box._textarea.selectionStart !== 10 || box._textarea.selectionEnd !== 13 || drafts[drafts.length - 1] !== 'other\n\ntyping'
    || !said.some((x) => /^A rewind is on its way — your message was not sent; it is back in the box, in front of what you typed since\. Send it after the rewind answers \(in 7 s at the latest\)/.test(x[0]))) bad.push('view:a-refused-send-goes-in-front-of-new-typing');
  // its RED CONTROL: the release's road (putBack alone — an occupied box answers «kept»): the refused words are gone
  { const rel = new CI(); rel._textarea = { value: 'typing', dispatchEvent() { } }; rel._sentAwaiting = new Map([['m7', { text: 'other', attachments: [] }]]); rel._attachments = []; rel._renderAttachments = () => { };
    rel._wordsBack = function (text) { return this.putBack(text); };
    if (!(rel.refusedSend('m7') === 'kept' && rel._textarea.value === 'typing')) bad.push('view:RED CONTROL the release road did not lose the words — the leg above proves nothing'); }
  box._textarea = { value: '', dispatchEvent() { } };
  // ITS words by its msgId: a later send's words never stand in for a refused earlier one; a pictures-only send's pictures come back
  box._textarea.value = ''; box._attachments = []; box._renderAttachments = () => { };
  box._sentAwaiting.set('mB', { text: 'B words', attachments: [] }); said.length = 0;
  const putA = box.refusedSend('mA');               // not this box's send (another view of the conversation): nothing to say
  if (putA !== null || box._textarea.value !== '' || !box._sentAwaiting.has('mB') || said.length) bad.push('view:a-box-that-did-not-send-it-is-silent');
  box.sentLanded('mB');
  if (box.refusedSend('mB') !== null) bad.push('view:a-landed-send-is-never-given-back');
  box._sentAwaiting.set('mP', { text: '', attachments: [{ mediaType: 'image/png', base64: 'AAAA' }] }); said.length = 0;
  view._sayRefusedSend(box.refusedSend('mP'), 9);
  if (box._attachments.length !== 1 || !said.some((x) => /^A rewind is on its way — your message was not sent; its pictures are back in the tray\. Send it after/.test(x[0]))) bad.push('view:a-refused-send-brings-its-pictures-back');   // 主开发 r11325 G3: pictures alone say where they are, never «back in the box»
  box._attachments = [{ mediaType: 'image/png', base64: 'NEW1' }]; box._textarea.value = 'new typing'; box._sentAwaiting.set('mQ', { text: 'old words', attachments: [{ mediaType: 'image/png', base64: 'BBBB' }] }); said.length = 0;
  view._sayRefusedSend(box.refusedSend('mQ'), 9);
  if (box._attachments.length !== 2 || box._attachments[0].base64 !== 'NEW1' || box._attachments[1].base64 !== 'BBBB' || box._textarea.value !== 'old words\n\nnew typing') bad.push('view:a-refused-send-pictures-come-back-after-the-new-ones');
  box._attachments = []; box._textarea.value = '';
  // r6527: a queued message open for editing owns the box — the refused words go in front of the draft the edit hands back, and into the store
  box._editingQueueId = 'q-1'; box._editDraftBefore = 'my draft'; box._textarea.value = 'the queued text'; box._sentAwaiting.set('mE', { text: 'E words', attachments: [] }); said.length = 0; drafts.length = 0;
  view._giveRefusedBack({ code: 'rewind-out', msgId: 'mE', left: 5 });
  if (box._textarea.value !== 'the queued text' || box._editDraftBefore !== 'E words\n\nmy draft' || drafts[drafts.length - 1] !== 'E words\n\nmy draft'
    || !said.some((x) => /it is in your draft, not in the queued message you are editing\. Send it after the rewind answers \(in 5 s at the latest\)/.test(x[0]))) bad.push('view:a-refused-send-during-a-queue-edit-goes-to-its-draft');
  { const rel = new CI(); rel._editingQueueId = 'q-1'; rel._editDraftBefore = 'my draft'; rel._textarea = { value: 'the queued text', dispatchEvent() { } }; rel._sentAwaiting = new Map([['mE', { text: 'E words', attachments: [] }]]); rel._attachments = []; rel._renderAttachments = () => { };
    rel._wordsBack = function (text) { return this.putBack(text); };
    if (!(rel.refusedSend('mE') === 'kept' && rel._editDraftBefore === 'my draft')) bad.push('view:RED CONTROL the release road kept the words out of the edit\'s draft — the leg above proves nothing'); }
  box._editingQueueId = null; box._editDraftBefore = null; box._textarea.value = '';
  // r6527: input-rejected (the hub's refusal BY NAME of a send it cannot take) carries THAT send's id: its words come back, said beside the hub's own line
  box._sentAwaiting.set('mR', { text: 'too long words', attachments: [] }); said.length = 0;
  const putR = view._giveRefusedBack({ code: 'input-rejected', msgId: 'mR' });
  if (putR !== 'restored' || box._textarea.value !== 'too long words' || !said.some((x) => /^Your message was not sent; it is back in the box\.$/.test(x[0]))) bad.push('view:an-input-rejected-send-gives-its-words-back');
  box._textarea.value = ''; box._sentAwaiting.set('mR2', { text: 'again', attachments: [] }); said.length = 0;
  if (view._giveRefusedBack({ code: 'input-rejected', msgId: null }) !== null || box._textarea.value !== '' || said.length) bad.push('view:RED CONTROL the release\'s frame (no id) gave something back — the leg above proves nothing');
  box._sentAwaiting.delete('mR2');
  // ── row B-437e's follow (主开发 r6573 + r6799): the four silent refusals by name; words once; the caret; pictures during an edit ──
  {
    const CIT = read('src/lib/chat-input.js'), CVT = read('src/lib/chat-view.js'), WST = read('src/ws-handler.js');
    const sl = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('lift: ' + from.trim()); return src.slice(a, b); };
    const liftText = (text, from, to, deps) => { const names = Object.keys(deps); return new Function(...names, `return class { ${sl(text, from, to)} }`)(...names.map((k) => deps[k])); };
    const ciDeps = { landDraftPrepend: QPB.landDraftPrepend, PUTBACK_SEP: QPB.PUTBACK_SEP, saveDraft: (k, id, v) => drafts.push(v), document: DOC };
    const fresh = (Cls = CI, value = '') => { const b = new Cls(); b._textarea = { value, selectionStart: 3, selectionEnd: 6, dispatchEvent() { }, setSelectionRange(a, c) { this.selectionStart = a; this.selectionEnd = c; } }; b._attachments = []; b._renderAttachments = () => { }; b._sentAwaiting = new Map(); return b; };
    // (4) THE HUB's FRAME: the chat-input case of src/ws-handler.js, lifted — each of the four answers ONE `send-refused` frame, scoped, by name
    const liftCase = (src) => { const a = src.indexOf("        case 'chat-input': {"), b = src.indexOf("\n        // Auto-continue-after-limit", a); if (a < 0 || b < 0) throw new Error('lift: the chat-input case'); return new Function('data', 'ws', 'sendUserInput', `switch (data.type) {\n${src.slice(a, b)}\n}`); };
    const frames = (caseFn, code) => { const out = []; caseFn({ type: 'chat-input', sessionId: 's-9', text: 'hi', msgId: 'mF' }, { send: (x) => out.push(JSON.parse(x)) }, () => ({ ok: false, code, error: `the hub's words for ${code}` })); return out; };
    const CODES = ['no_session', 'not_chat', 'attach_failed', 'reconnecting', 'send_failed'];   // r11186 M1: the fifth, «reconnecting»
    const liveCase = liftCase(WST), fr = CODES.map((c) => [c, frames(liveCase, c)]);
    ok(fr.every(([c, f]) => f.length === 1 && f[0].type === 'error' && f[0].code === 'send-refused' && f[0].scope === 'action' && f[0].reason === c && f[0].msgId === 'mF' && f[0].error === `the hub's words for ${c}`),
      '§9 r6573 (4), r11186 M1 THE HUB: each of the five refusals the typing road answered NOTHING before (no_session, not_chat, attach_failed, reconnecting, send_failed) answers ONE frame — send-refused, scoped to the action, its reason, THAT send\'s id, the hub\'s words', JSON.stringify(fr.map(([c, f]) => [c, f.length])));
    const silent = liftCase(anchored(WST, "          if (!r.ok && (SEND_ANSWERS[r.code] === 'send-refused' || (!SEND_ANSWERS[r.code] && !NOT_THIS_ROAD[r.code]))) {", "          if (false) {", 'the release\'s silent socket'));
    ok(CODES.every((c) => frames(silent, c).length === 0), 'RED CONTROL (the release\'s socket): the five refusals answer no frame — nothing comes back, nothing is said');
    // (4) THE PAGE: the view's routing line (the real line, run) and its give-back with the reason's sentence first
    const line = CVT.split('\n').find((l) => l.includes("if (msg.code === 'send-refused') {")) || '';
    const routed = []; new Function('msg', line).call({ _giveRefusedBack: (m) => routed.push(m.msgId), _hideTyping: () => { } }, { code: 'send-refused', reason: 'no_session', msgId: 'mF' });
    const WORDS = { no_session: /^This conversation is not running here any more\. Your message was not sent; it is back in the box\.$/, attach_failed: /^This conversation could not be reconnected\. The hub said: «the hub's words for attach_failed» Your message was not sent; it is back in the box\.$/, reconnecting: /^This conversation is being reconnected — send it again once it answers\. Your message was not sent; it is back in the box\.$/, not_chat: /^This conversation takes no messages now\. The hub said: «the hub's words for not_chat» Your message was not sent; it is back in the box\.$/, send_failed: /^The conversation did not take your message \(the hub's words for send_failed\)\. Your message was not sent; it is back in the box\.$/ };
    const pageFour = CODES.map((c) => { const b = fresh(); b._sentAwaiting.set('mS', { text: `words of ${c}`, attachments: [] }); view._chatInput = b; said.length = 0; const put = view._giveRefusedBack({ code: 'send-refused', reason: c, msgId: 'mS', error: `the hub's words for ${c}` }); return [c, put === 'restored' && b._textarea.value === `words of ${c}` && said.length === 1 && WORDS[c].test(said[0][0]) && said[0][1] === 'error']; });
    const other = fresh(); view._chatInput = other; said.length = 0;
    const notMine = view._giveRefusedBack({ code: 'send-refused', reason: 'no_session', msgId: 'm-elsewhere', error: 'x' });
    ok(JSON.stringify(routed) === '["mF"]' && pageFour.every((x) => x[1]) && notMine === null && said.length === 0,
      '§9 r6573 (4) THE PAGE: the view routes send-refused to the one give-back road; each reason\'s words back in the box with ONE sentence — the reason first, the cause in the hub\'s words as text; a box that did not send it says nothing', JSON.stringify(pageFour));
    ok(!/innerHTML/.test(sl(CVT, 'function sendRefusedWords(m) {', '\n}\n')) && !/innerHTML/.test(sl(CVT, '  _giveRefusedBack(msg) {', '\n  /** A refused GOAL PRESS')), '§9 r6799: nothing of the refusal\'s text is drawn as markup — its words go through showToast as text (no innerHTML on the road)');
    // ONE REFUSAL TWICE: the words come back ONCE
    const twice = (Cls) => { const b = fresh(Cls); b._sentAwaiting.set('m2', { text: 'once', attachments: [] }); const p1 = b.refusedSend('m2'), p2 = b.refusedSend('m2'); return [p1, p2, b._textarea.value]; };
    ok(JSON.stringify(twice(CI)) === '["restored",null,"once"]', '§9 r6799: ONE send refused twice (a reply arriving twice) — the words come back ONCE', JSON.stringify(twice(CI)));
    const NODEL = liftText(anchored(CIT, '    this._sentAwaiting.delete(msgId);\n    if (this._pendingSend && this._pendingSend.msgId === msgId) this._pendingSend = null;\n', '    if (this._pendingSend && this._pendingSend.msgId === msgId) this._pendingSend = null;\n', 'a give-back that keeps its entry'), '  putBack(text) {', '  setDisconnected(disconnected) {', ciDeps);
    ok(twice(NODEL)[2] === 'once\n\nonce', 'RED CONTROL: a give-back that keeps the send\'s entry writes the words a second time («once\\n\\nonce»)');
    // (1) THE DEAD-LINK ROAD: words the connection-lost road gave back leave the kept entry — a refusal after the reconnect does not double them
    const dlClass = (text) => new Function('t', 'showToast', 'saveDraft', 'landDraftPrepend', 'PUTBACK_SEP', 'document', 'loadDraft', `${sl(text, '// 主开发 r11504 (row B-437e, the G4 follow): A SEND ID CARRIES', '\nfunction afterPress(fn) {')}\nreturn class { ${sl(text, '  _announceUnsent(text, { restoredMsg, keptMsg, noneMsg }) {', '  setDisconnected(disconnected) {')} ${sl(text, '  setDisconnected(disconnected) {', '  // Called by ChatView when server traffic for this session arrives')} }`)(T, () => { }, () => { }, QPB.landDraftPrepend, QPB.PUTBACK_SEP, DOC, () => '');
    const dead = (Cls) => { const b = fresh(Cls); b._element = { classList: { toggle() { } } }; b.hideTyping = () => { }; b._sentAwaiting.set('mX', { text: 'X', attachments: [] }); b._pendingSend = { text: 'X', msgId: 'mX' }; b._showPending = () => { }; b._clearPending = () => { }; b._clearSentPin = () => { }; b.setDisconnected(true); b.dropDoubt(); const second = b.refusedSend('mX'); return { value: b._textarea.value, second, kept: b._sentAwaiting.has('mX') }; };
    const d1 = dead(dlClass(CIT));
    ok(d1.value === 'X' && d1.second === null && !d1.kept, '§9 r6573 (1): a send the connection lost gives its words back ONCE — its kept entry goes with them, so the same send refused after the reconnect writes nothing («X», never «X\\n\\nX»)', JSON.stringify(d1));
    const d0 = dead(dlClass(anchored(CIT, "    if (put === 'restored' || put === 'prefixed' || put === 'stashed') this._wordsGivenBack(id);   // r6573 (1), r11186 F2: the words never twice, the pictures still", '    void put;', 'the release\'s dead-link road')));
    ok(d0.value === 'X\n\nX', 'RED CONTROL (the release\'s dead-link road: its kept entry left): the refusal after the reconnect writes the words a second time', JSON.stringify(d0));
    // (2) THE CARET moves only when the box is the active element (the Stop put-back's own rule — a Safari textarea focuses on a selection)
    const caret = (Cls, active) => { const b = fresh(Cls, 'typing'); b._sentAwaiting.set('mK', { text: 'other', attachments: [] }); DOC.activeElement = active ? b._textarea : null; b.refusedSend('mK'); DOC.activeElement = null; return [b._textarea.value, b._textarea.selectionStart, b._textarea.selectionEnd].join('|'); };
    ok(caret(CI, true) === 'other\n\ntyping|10|13' && caret(CI, false) === 'other\n\ntyping|3|6', '§9 r6573 (2): the refused words land in front of what was typed; the caret moves with the person\'s text ONLY in the box they are in — an unfocused box keeps its selection untouched', JSON.stringify([caret(CI, true), caret(CI, false)]));
    const ANYCARET = liftText(anchored(CIT, "    if (typeof document !== 'undefined' && document.activeElement === this._textarea) { try { if (typeof this._textarea.setSelectionRange === 'function') this._textarea.setSelectionRange(r.selStart, r.selEnd); } catch { } }", "    try { if (typeof this._textarea.setSelectionRange === 'function') this._textarea.setSelectionRange(r.selStart, r.selEnd); } catch { }", 'the caret moved in any box'), '  putBack(text) {', '  setDisconnected(disconnected) {', ciDeps);
    ok(caret(ANYCARET, false) === 'other\n\ntyping|10|13', 'RED CONTROL (the unit as lined): the caret moved in a box the person is not in');
    // (3) PICTURES OF THREE given back while a queued message is open for editing: out of the tray until the edit closes, said; then in, after the person's own
    const picsLaw = (Cls) => { const b = fresh(Cls, 'the queued text'); b._attachments = [{ base64: 'MINE' }]; b._editingQueueId = 'q-9'; b._editDraftBefore = 'my draft';
      b._sentAwaiting.set('mP3', { text: 'pics words', attachments: [{ base64: 'P1' }, { base64: 'P2' }, { base64: 'P3' }] });
      view._chatInput = b; said.length = 0; const put = view._giveRefusedBack({ code: 'send-refused', reason: 'no_session', msgId: 'mP3', error: 'x' });
      const during = b._attachments.map((a) => a.base64).join(); b._editingQueueId = null; const came = typeof b._releasePicsAfterEdit === 'function' ? b._releasePicsAfterEdit() : 0;
      return { put, during, came, after: b._attachments.map((a) => a.base64).join(), draft: b._editDraftBefore, said: said.map((x) => x[0]) }; };
    const pl = picsLaw(CI);
    ok(pl.put === 'stashed' && pl.during === 'MINE' && pl.came === 3 && pl.after === 'MINE,P1,P2,P3' && pl.draft === 'pics words\n\nmy draft' && pl.said.length === 1 && /in your draft, not in the queued message you are editing\. Its pictures come back to the tray when the edit closes\.$/.test(pl.said[0]),
      '§9 r6573 (3): a refused send\'s THREE pictures given back during an open queue edit stay out of the tray (the edit refuses pictures) and the words say where they wait; the edit closed, they come in after the person\'s own, in order', JSON.stringify(pl));
    const INTRAY = liftText(anchored(CIT, "    if (this._editingQueueId || this._pendingEdit) this._picsAfterEdit = [...(this._picsAfterEdit || []), ...list];\n    else {", '    {', 'pictures into the tray during an edit'), '  putBack(text) {', '  setDisconnected(disconnected) {', ciDeps);
    ok(picsLaw(INTRAY).during === 'MINE,P1,P2,P3', 'RED CONTROL (the unit as lined): the pictures land in the tray while the edit is open — its Send then refuses «cancel the edit first»');
    // ── 主开发 r11186 (the follow's SHORT-round musts and the required beside them) ──
    const J = JSON.stringify;
    // M1 THE LAW HELD BY FORM: every code src/server/user-input.js send() can return that is not a success is ANSWERED on the socket (the
    // case's SEND_ANSWERS, each with its own frame — the real case run) or stands in NOT_THIS_ROAD with its why; a code neither names is
    // still answered as a refusal. RED: a send() that gains a code neither list names
    const UIT = read('src/server/user-input.js');
    const sendCodes = (src) => { const a = src.indexOf('  function send(sessionId'), b = src.indexOf('\n  }\n', a); return [...new Set([...src.slice(a, b).matchAll(/code: '([a-z_]+)'/g)].map((m) => m[1]))].sort(); };
    const caseText = sl(WST, "        case 'chat-input': {", "\n        // Auto-continue-after-limit");
    const caseObj = (name) => { const m = caseText.match(new RegExp(`const ${name} = (\\{[^\\n]*\\});`)); return m ? new Function(`return ${m[1]}`)() : null; };
    const ANS = caseObj('SEND_ANSWERS'), NTR = caseObj('NOT_THIS_ROAD');
    const unnamed = (codes) => codes.filter((c) => !(ANS && ANS[c]) && !(NTR && NTR[c]));
    const answeredEach = !!ANS && Object.entries(ANS).every(([c, want]) => { const f = frames(liveCase, c); return f.length === 1 && f[0].code === want && f[0].msgId === 'mF'; });
    const codesNow = sendCodes(UIT), unknownAnswered = frames(liveCase, 'brand_new');
    ok(codesNow.includes('reconnecting') && codesNow.length >= 11 && unnamed(codesNow).length === 0 && answeredEach && Object.keys(NTR || {}).length === 3 && Object.values(NTR || {}).every((w) => typeof w === 'string' && w.length > 0)
       && unknownAnswered.length === 1 && unknownAnswered[0].code === 'send-refused' && unknownAnswered[0].reason === 'brand_new',
      `§9 r11186 M1: THE LAW BY FORM — every refusal code send() returns (${codesNow.join(', ')}) is answered on the socket (${Object.keys(ANS || {}).length}, each with its own frame, the real case run) or stands in the typed list with its why (${Object.keys(NTR || {}).join(', ')}); a code not yet named is answered as a refusal all the same`, JSON.stringify({ unnamed: unnamed(codesNow), unknownAnswered }));
    const NEWCODE = anchored(UIT, "    if (!session) return { ok: false, code: 'no_session',", "    if (sessionId === 'never') return { ok: false, code: 'brand_new', error: 'x' };\n    if (!session) return { ok: false, code: 'no_session',", 'a send() that gains a code');
    ok(unnamed(sendCodes(NEWCODE)).join() === 'brand_new', `RED (a send() that gains a code neither list names): named by the leg — ${JSON.stringify(unnamed(sendCodes(NEWCODE)))}`);
    // M2 A PRESS THAT IS NOT TYPING (Compact now — an entry with no words; src/lib/chat-renderers.js onSendText('/compact'), the one such
    // press on this road) refused by name is SAID, once, by the window that pressed, its button given back. RED: this tip (nothing said)
    const SRW = new Function('t', 'return ' + sl(CVT, 'function sendRefusedWords(m) {', '\n}\n') + '\n}')(T);
    const PRW = new Function('t', 'return ' + sl(CVT, 'function pressRefusedWords(m) {', '\n}\n') + '\n}')(T);   // 主开发 r11325 G3: a press's own words
    const vDeps = { backendFeatureCaps: metaCaps, rewindPointOf: door.rewindPointOf, newestSeenOf: door.newestSeenOf, inSaidOrder: door.inSaidOrder, isSummary: door.isSummary, rewindPlanOf: door.rewindPlanOf, rewindAnswerOf: door.rewindAnswerOf, t: T, REWIND_LIFE_MS: door.REWIND_LIFE_MS, POINT_FIELDS: door.POINT_FIELDS, REWIND_REQUEST_PREFIX: door.REWIND_REQUEST_PREFIX, textOf: door.textOf, wordsBack, setTimeout: stubSet, clearTimeout: stubClear, sessionStorage: store, openClock: () => clock.now, PAGE_START: 0, lateFocus: () => true, showToast: (m, o) => said.push([m, o && o.type]), showConfirmDialog: () => Promise.resolve(false), sendRefusedWords: SRW, pressRefusedWords: PRW };
    const actLaw = (V2) => { const b = fresh(); b._sentAwaiting.set('mA', { text: '', attachments: [], action: true }); const btn = { disabled: true }; const v = Object.assign(new V2(), { _chatInput: b, _messageList: { querySelectorAll: () => [btn] } }); said.length = 0; const put = v._giveRefusedBack({ code: 'send-refused', reason: 'no_session', msgId: 'mA', error: 'x' }); return { put, said: said.map((x) => x[0]), kinds: said.map((x) => x[1]), btnDisabled: btn.disabled }; };
    const al = actLaw(V);
    ok(al.put === 'action' && al.said.length === 1 && al.said[0] === 'This conversation is not running here any more. Nothing was done.' && al.kinds[0] === 'error' && al.btnDisabled === false,
      `§9 r11186 M2: «Compact now» refused by name — said ONCE («${al.said[0]}»), its button given back`, JSON.stringify(al));
    const ar = actLaw(liftText(anchored(CVT, "    if (put === 'action' && msg.code === 'send-refused') showToast(pressRefusedWords(msg) + ' ' + t('Nothing was done.'), { type: 'error' });   // 主开发 r11186 M2: a press that is not typing (Compact now) is said too — once, by the window that pressed\n", '', 'the press refused in silence'), '  _rewindFromMessage(msg) {', '  // Fork a new session from a specific assistant message (the chat fork button).', vDeps));
    ok(ar.said.length === 0 && ar.btnDisabled === false, `RED (this tip: the button back, nothing said): ${JSON.stringify(ar)}`);
    // F1 THE PICTURES COME BACK WHEN THE EDIT ENDS, AND ONLY THEN — the real methods (the edit's open, cancel, save answered, row dropped,
    // row switch), each exit run: a refused send's picture given back during an open edit waits; it comes into the tray only when no edit
    // is open. REDS: this tip's save answer (released before the edit reopens), its dropped row (never released), its switch (released
    // while the next edit opens)
    const edClass = (text) => new Function('saveDraft', 'landDraftPrepend', 'PUTBACK_SEP', 'document', 't', 'showToast', `return class { ${sl(text, '  putBack(text) {', '  setDisconnected(disconnected) {')} ${sl(text, '  _abandonEditOfDroppedRow() {', '  _queueHas(verb) {')} ${sl(text, '  _beginQueueEdit(id) {', '  /** Move a row one place by KEYBOARD')} }`)(() => { }, QPB.landDraftPrepend, QPB.PUTBACK_SEP, DOC, T, () => { });
    const edScene = (Cls) => { const b = fresh(Cls, ''); Object.assign(b, { _queue: [{ id: 'q-1', text: 'one' }, { id: 'q-2', text: 'two' }], _queueRowState: new Map(), _renderQueue() { }, _autoSize() { }, _editDraftBefore: null, _editingQueueId: null, _pendingEdit: null, _picsAfterEdit: null, _sessionId: 's-ed', _editTimer: null });
      b._textarea.focus = () => { }; b._beginQueueEdit('q-1'); b._sentAwaiting.set('mP', { text: 'w', attachments: [{ base64: 'P1' }] }); b.refusedSend('mP'); return b; };
    const tray = (b) => b._attachments.map((a) => a.base64).join() || '-';
    const exits = (Cls) => {
      const out = {};
      { const b = edScene(Cls); b._cancelQueueEdit(); out.cancel = tray(b); }
      { const b = edScene(Cls); b._textarea.value = 'one!'; b._editingQueueId = null; b._pendingEdit = { id: 'q-1', text: 'one!', raw: 'one!', draftBefore: '', original: 'one' }; b._resolvePendingEdit(true); out.savedOk = tray(b); }
      { const b = edScene(Cls); b._textarea.value = 'one!'; b._editingQueueId = null; b._pendingEdit = { id: 'q-1', text: 'one!', raw: 'one!', draftBefore: '', original: 'one' }; b._resolvePendingEdit(false, 'refused'); out.refusedStillQueued = [b._editingQueueId, tray(b)].join('|'); b._cancelQueueEdit(); out.thenCancel = tray(b); }
      { const b = edScene(Cls); b._textarea.value = 'rewritten'; b._abandonEditOfDroppedRow(); out.rowDropped = [b._editingQueueId, tray(b)].join('|'); }
      { const b = edScene(Cls); b._beginQueueEdit('q-2'); out.switched = [b._editingQueueId, tray(b)].join('|'); b._cancelQueueEdit(); out.switchedThenCancel = tray(b); }
      { const b = edScene(Cls); b._textarea.value = 'rewritten'; b._beginQueueEdit('q-2'); out.switchedRewrite = [b._editingQueueId, tray(b)].join('|'); b._cancelQueueEdit(); out.switchedRewriteThenCancel = tray(b); }
      return out; };
    const ex = exits(edClass(CIT));
    ok(J(ex) === J({ cancel: 'P1', savedOk: 'P1', refusedStillQueued: 'q-1|-', thenCancel: 'P1', rowDropped: '|P1', switched: 'q-2|-', switchedThenCancel: 'P1', switchedRewrite: 'q-2|-', switchedRewriteThenCancel: 'P1' }),
      '§9 r11186 F1: a given-back picture waits while ANY edit is open and comes into the tray when the edit ENDS — cancelled; its save answered; its row dropped with a rewrite typed; a switch to another row (untouched or rewritten) keeps it waiting for the next edit — and a refused save that reopens the edit keeps it waiting', J(ex));
    const exR = exits(edClass(anchored(anchored(anchored(CIT, "  _resolvePendingEdit(ok, reasonText = '') {\n    // row B-437e's follow (r6573 (3); 主开发 r11186 F1): THE PICTURES COME BACK WHEN THE EDIT ENDS, AND ONLY THEN — at every return of\n    // the save's answer below, unless it opened the edit again (still queued: a retry), which they keep waiting for\n    try { this._settlePendingEdit(ok, reasonText); } finally { this._releasePicsAfterEdit(); }\n  }\n\n  _settlePendingEdit(ok, reasonText = '') {\n    const p = this._pendingEdit;\n    if (!p) return;\n    this._pendingEdit = null;\n", "  _resolvePendingEdit(ok, reasonText = '') {\n    const p = this._pendingEdit;\n    if (!p) return;\n    this._pendingEdit = null;\n    this._releasePicsAfterEdit();   // r6573 (3): the edit's save answered — the given-back pictures come into the tray\n", "this tip's save answer"), "    this._releasePicsAfterEdit();   // r11186 F1: the edit ENDED (its row left the queue) — the given-back pictures come in\n", '', "this tip's dropped row"), "      if (carried === null) this._cancelQueueEdit({ silent: true, keepPics: true });   // r11186 F1: another edit opens at once — the pictures keep waiting for it", "      if (carried === null) this._cancelQueueEdit({ silent: true });", "this tip's switch")));
    ok(exR.refusedStillQueued === 'q-1|P1' && exR.rowDropped === '|-' && exR.switched === 'q-2|P1',
      `RED (this tip): a refused save that reopens the edit puts the picture in its tray (${exR.refusedStillQueued}); a dropped row never brings it (${exR.rowDropped}); a switch drops it into the next edit's tray (${exR.switched})`, J(exR));
    // F2 THE CONNECTION-LOST ROAD KEEPS THE PICTURES: the words given back once, the entry keeps the send's picture; a refusal after the
    // reconnect gives the picture back, never the words twice. RED: this tip's road (the entry dropped — the picture lost)
    const deadPics = (Cls) => { const b = fresh(Cls); b._element = { classList: { toggle() { } } }; b.hideTyping = () => { }; b._sentAwaiting.set('mX', { text: 'X', attachments: [{ base64: 'PX' }] }); b._pendingSend = { text: 'X', msgId: 'mX' }; b._showPending = () => { }; b._clearPending = () => { }; b._clearSentPin = () => { }; b.setDisconnected(true); b.dropDoubt(); const second = b.refusedSend('mX'); return { value: b._textarea.value, second, pics: tray(b) }; };
    const dp = deadPics(dlClass(CIT)), dpr = deadPics(dlClass(anchored(CIT, "    if (put === 'restored' || put === 'prefixed' || put === 'stashed') this._wordsGivenBack(id);   // r6573 (1), r11186 F2: the words never twice, the pictures still", "    if (put === 'restored' && id && this._sentAwaiting) this._sentAwaiting.delete(id);", "this tip's dead-link road")));
    ok(dp.value === 'X' && dp.second === 'pictures' && dp.pics === 'PX', '§9 r11186 F2: a send with a picture the connection lost — its words back once («X»), its picture kept and given back by the refusal after the reconnect, said as pictures back in the tray (r11325 G3)', J(dp));
    ok(dpr.second === null && dpr.pics === '-', `RED (this tip: the entry dropped with the words): the picture lost (${J(dpr)})`);
    // F4 A FRAME SCOPED TO AN ACTION IS NO OPENING's ANSWER: a second window still opening never takes another window's refused send for
    // its attach's answer (the waiter's own condition, read from src/lib/session-lifecycle.js and run; the socket's in-flight count in
    // src/lib/ws.js the same). REDS: this tip's two conditions
    const SLT = read('src/lib/session-lifecycle.js'), WSJ = read('src/lib/ws.js');
    const SR = new Function(`${sl(WSJ, 'const SCOPED_REFUSAL_CODES = new Set([', '\nclass WsManager {')}\nreturn isScopedRefusal;`)();   // 主开发 r11325 G2: the ONE test, in src/lib/ws.js
    const condOf = (line, end) => { const a = line.indexOf('if (') + 4; return line.slice(a, line.indexOf(end, a)); };
    const waiter = (src) => new Function('msg', 'serverId', 'isScopedRefusal', `return !!(${condOf(src.split('\n').find((l) => l.includes("(msg.type === 'error') && msg.sessionId === serverId")), ') {')});`);
    const inflight = (src) => { const f = new Function('d', 'isScopedRefusal', `return !!(${condOf(src.split('\n').find((l) => l.includes('this._attachInFlight.delete(d.sessionId)')), ') this._attachInFlight')});`); return (d) => f(d, SR); };
    const refusedFrame = { type: 'error', code: 'send-refused', scope: 'action', reason: 'no_session', sessionId: 's-1', msgId: 'mZ' }, goneFrame = { type: 'error', sessionId: 's-1', error: 'Session not found' };
    const w1 = [waiter(SLT)(refusedFrame, 's-1', SR), waiter(SLT)(goneFrame, 's-1', SR), inflight(WSJ)(refusedFrame), inflight(WSJ)(goneFrame), inflight(WSJ)({ type: 'attached', sessionId: 's-1' })];
    ok(J(w1) === J([false, true, false, true, true]), '§9 r11186 F4: a refused send of another window is no opening\'s answer (the waiter keeps waiting) and answers no attach in flight; a «gone» frame still is both', J(w1));
    const w0 = [waiter(anchored(SLT, "      if ((msg.type === 'error') && msg.sessionId === serverId && !isScopedRefusal(msg)) {   // 主开发 r11186 F4: a refusal of ONE action (another window's send) is not this opening's answer", "      if ((msg.type === 'error') && msg.sessionId === serverId) {", "this tip's waiter"))(refusedFrame, 's-1', SR), inflight(anchored(WSJ, "      if ((d.type === 'attached' || (d.type === 'error' && !isScopedRefusal(d))) && d.sessionId) this._attachInFlight.delete(d.sessionId);   // 主开发 r11186 F4 / r11325 G2: a refusal of one action answers no attach — the opening's own test", "      if ((d.type === 'attached' || d.type === 'error') && d.sessionId) this._attachInFlight.delete(d.sessionId);", "this tip's count"))(refusedFrame)];
    ok(J(w0) === J([true, true]), `RED (this tip): another window's refused send taken for the opening's answer and an attach's (${J(w0)})`);
    // F5 + F6 THE NEW FRAME THROUGH THE REAL HANDLER, end to end (chat-view _onSessionError, the real method, on the view): ONE toast, no
    // second line, no read-only, no rescue; the typing line hidden only in the window that sent it. RED: the route's `return` removed
    const onErr = (text) => new Function('isScopedRefusal', 't', 'track', 'return function ' + sl(text, '  _onSessionError(msg) {', '\n  _tryViewOnlyRescue(').trim() + ';')(SR, T, () => { });
    const endToEnd = (fn, sends, frame = { type: 'error', code: 'send-refused', scope: 'action', reason: 'no_session', sessionId: 'sess-1', msgId: 'mR', error: 'no live session sess-1' }) => { const b = fresh(); if (sends) b._sentAwaiting.set('mR', { text: 'R words', attachments: [] }); const lines = [], rescues = [], hides = [];
      const v = Object.assign(new V(), { _chatInput: b, _renderers: { appendSystem: (x) => lines.push(x) }, _tryViewOnlyRescue: () => { rescues.push(1); return true; }, _hideTyping: () => hides.push(1), _statusBar: null, _telemDetail: () => '', _readOnly: false });
      said.length = 0; fn.call(v, frame);
      return { box: b._textarea.value, said: said.length, lines: lines.length, rescues: rescues.length, hides: hides.length, readOnly: v._readOnly }; };
    const e1 = endToEnd(onErr(CVT), true), e2 = endToEnd(onErr(CVT), false);
    ok(e1.box === 'R words' && e1.said === 1 && e1.lines === 0 && e1.rescues === 0 && e1.hides === 1 && !e1.readOnly && e2.said === 0 && e2.lines === 0 && e2.rescues === 0 && e2.hides === 0 && !e2.readOnly,
      '§9 r11186 F5/F6: the frame through the REAL _onSessionError — in the window that sent it: the words back, ONE toast, no second line, no rescue, no read-only, its typing line hidden; in another window of the conversation: nothing at all, its typing line kept', J([e1, e2]));
    const e0 = endToEnd(onErr(anchored(CVT, "      if (msg.code === 'send-refused') { if (msg.reason === 'cleared_since') this._clearedMeanwhile(msg); if (this._giveRefusedBack(msg)) this._hideTyping(); return; }", "      if (msg.code === 'send-refused') { if (msg.reason === 'cleared_since') this._clearedMeanwhile(msg); if (this._giveRefusedBack(msg)) this._hideTyping(); return; }".replace(' return; }', ' }'), 'the route without its return')), true);
    ok(e0.lines === 1, `RED (the route's return removed): a second line under the toast (${J(e0)})`);
    // B-574d «big message»: a HELD send's refusal reaches the conversation's other pages by its id (session-broadcast.js sendHeldEnds) — a
    // rewind's fence as well: in a page that did not send it nothing moves, its typing line and its Stop stay
    const FENCED = { type: 'error', code: 'rewind-out', scope: 'action', sessionId: 'sess-1', msgId: 'mR', left: 20, error: 'a rewind is on its way' };
    const fx1 = endToEnd(onErr(CVT), true, FENCED), fx2 = endToEnd(onErr(CVT), false, FENCED);
    ok(fx1.box === 'R words' && fx1.said === 1 && fx1.lines === 0 && fx1.hides === 1 && fx2.box === '' && fx2.said === 0 && fx2.lines === 0 && fx2.rescues === 0 && fx2.hides === 0,
      '§9 «big message»: a send refused by a rewind\'s fence through the REAL _onSessionError — the page that sent it has its words back, said once; another page of the conversation keeps its typing line', J([fx1, fx2]));
    const fx0 = endToEnd(onErr(anchored(CVT, "      if (msg.code === 'rewind-out' && msg.scope === 'action' && msg.msgId && this._chatInput?.keepsSend?.(msg.msgId) === false) return;", '      ', "another page's refusal taken for this one's")), false, FENCED);
    ok(fx0.hides === 1 && fx0.said === 0, `RED (another page's refusal taken for this one's): the typing line and Stop go in a page whose turn runs on (${J(fx0)})`);
    // round 438 (B-574d «big message»): THE FORK DIALOG's FIRST MESSAGE (a resume's too) is the page's own send — refused after the hub held it, it
    // comes back into that window's box, the reason said first, as a typed one. RED (its id told to no box): the message is lost and nothing is said
    const pageSend = (src) => new Function(`return { ${sl(src, '  _sendChatMessage(sessionId, text, chatView = null) {', '\n  },\n\n  // Default fork title')}\n} }._sendChatMessage;`)();
    const forkRefused = (src, reason) => { const b = fresh(), sent = [], v = Object.assign(new V(), { _chatInput: b, _renderers: { appendSystem() { } }, _tryViewOnlyRescue: () => true, _hideTyping() { }, _statusBar: null, _telemDetail: () => '', _readOnly: false });
      pageSend(src).call({ ws: { send: (f) => sent.push(f) } }, 'sess-1', '  the first words ', v); said.length = 0;
      onErr(CVT).call(v, { type: 'error', code: 'send-refused', scope: 'action', reason, sessionId: 'sess-1', msgId: sent[0].msgId, error: 'x' });
      return { sent: sent.length, box: b._textarea.value, said: said.map((x) => x[0]) }; };
    const HELD_WHY = { stopped_first: 'This was stopped before it went out.', not_stored: 'This message is too large to send without storing it first, and the storage did not take it.', conversation_moving: 'It is being moved to another account — this was not sent to it. Send it again once it runs there.' };
    const fk = Object.keys(HELD_WHY).map((r) => [r, forkRefused(SLT, r)]);
    ok(fk.every(([r, x]) => J(x) === J({ sent: 1, box: 'the first words', said: [`${HELD_WHY[r]} Your message was not sent; it is back in the box.`] })), `§9 «big message» (round 438): the Fork dialog's first message refused after the hub held it (${Object.keys(HELD_WHY).join(', ')}) — back in that window's box, each reason said in its own sentence, once`, J(fk));
    const fkRed = forkRefused(anchored(SLT, "    chatView?._chatInput?.keepSend?.(msgId, t);   // refused by the hub: its words come back into that window's box, said\n", '', 'its id told to no box'), 'stopped_first');
    ok(fkRed.sent === 1 && fkRed.box === '' && fkRed.said.length === 0, `RED (its id told to no box): the message is lost and nothing says so (${J(fkRed)})`);
    // ── 主开发 r11325 (the next piece on 799af9ca0: G1, G2, G3) ──
    // G1 A SEND THAT DID NOT GO LEAVES NOTHING BEHIND THAT SAYS IT WENT: the REAL sender (src/server/user-input.js), a person's «/compact»
    // into a conversation whose write throws (send_failed) — not set running, no request stamped sent, the loop breaker untouched,
    // «Compacting context…» told to no window, a Stop's SIGINT fallback still armed; the same send that WENT does each. The frame's
    // adapter is a stand-in (the door's order is the law, not the frame). RED: this tip's order (all done ahead of the write)
    const NodeModule = require('module');
    const compileUI = (src) => { const filename = path.join(REPO, 'src/server/user-input.js'); const m = new NodeModule(filename, null); m.filename = filename; m.paths = NodeModule._nodeModulePaths(path.dirname(filename)); m._compile(src, filename); return m.exports; };
    const g1Send = (create, throws) => {
      const told = [], recovered = [], stopFallback = { armed: true };
      const s = { mode: 'chat', backend: 'claude', pty: { write() { } }, buffer: '', _isStreaming: false, _turnState: 'idle', _turnOpenSaidAt: 7, _interruptTimer: stopFallback };
      const sender = create({ activeSessions: new Map([['g1', s]]), adapterRegistry: { get: () => ({ formatChatInput: (text, id) => ({ stdinPayload: JSON.stringify({ type: 'user', text, id }), userMsg: null }) }) }, BUFFERS_DIR: os.tmpdir(),
        broadcastToSession: (x, id, m) => told.push(`${m.type}:${m.kind || ''}`), feedLive() { }, autoResume: { noteRecovered: (id, why) => recovered.push(why) }, reattachLocalPty: () => false, ptyQuietSince: () => false, log() { },
        writeSessionInput: () => { if (throws) throw new Error('EPIPE'); } });
      const r = sender.send('g1', '/compact', { msgId: 'mG1' });
      return { code: r.ok ? 'ok' : r.code, error: r.error || null, running: !!s._isStreaming, kind: s._streamingKind || null, told: told.join(), recovered: recovered.length, requestOut: !!s._lastRequestOutAt, turnSaid: s._turnOpenSaidAt ?? null, localMark: '_lastSendLocal' in s, stopFallback: s._interruptTimer === stopFallback ? 'armed' : 'cancelled' };
    };
    const g1 = [g1Send(createUserInputSender, true), g1Send(createUserInputSender, false)];
    ok(J(g1[0]) === J({ code: 'send_failed', error: 'writing to the session failed: EPIPE', running: false, kind: null, told: '', recovered: 0, requestOut: false, turnSaid: 7, localMark: false, stopFallback: 'armed' })
       && J(g1[1]) === J({ code: 'ok', error: null, running: true, kind: 'compacting', told: 'streaming-label:compacting', recovered: 1, requestOut: true, turnSaid: null, localMark: true, stopFallback: 'cancelled' }),
      '§9 r11325 G1: A SEND THAT DID NOT GO LEAVES NOTHING BEHIND THAT SAYS IT WENT — a person\'s «/compact» whose write throws (send_failed): not running, no request stamped sent, the loop breaker untouched, «Compacting context…» told to no window, a Stop\'s fallback still armed; the same send that went does each', J(g1));
    const movedG1 = sl(UIT, '    // 主开发 r11325 G1: A SEND THAT DID NOT GO', '    // 主开发 r8941 (1) + r9062 (3)');
    const tipOrder = anchored(anchored(UIT, movedG1, '', 'G1: done after the write'), '    try { held = writeSessionInput(session, payloadLine, {', movedG1 + '    try { held = writeSessionInput(session, payloadLine, {', 'G1: done ahead of the write, as at this tip');
    const g1r = g1Send(compileUI(tipOrder).createUserInputSender, true);
    ok(g1r.code === 'send_failed' && g1r.running && g1r.kind === 'compacting' && g1r.told === 'streaming-label:compacting' && g1r.recovered === 1 && g1r.requestOut && g1r.stopFallback === 'cancelled',
      `RED (this tip's order, all done ahead of the write and none put back): a send that never went left the conversation running, its request stamped sent, the loop breaker cleared, every window told «Compacting context…», a Stop's fallback cancelled (${J(g1r)})`);
    // G2 ONE TEST, BOTH SIDES: src/lib/ws.js holds the one isScopedRefusal; chat-view imports it (the opening's waiter through it); every
    // frame — a send refused by name (scope 'action'), the three older coded refusals with no scope, a «gone» frame, an attach that ended
    // — is judged alike by the waiter and by the socket's count of attaches in flight. RED: this tip's count (by scope alone)
    const FR = [refusedFrame, ...['input-rejected', 'not-codex-chat', 'queue-op-unsupported'].map((code) => ({ type: 'error', code, sessionId: 's-1', error: 'x' })), goneFrame, { type: 'error', code: 'ended-during-attach', sessionId: 's-1', error: 'x' }];
    const sides = (inf) => FR.map((f) => [f.code || 'gone', waiter(SLT)(f, 's-1', SR), inf(f)]);
    const g2 = sides(inflight(WSJ));
    const oneFn = (WSJ.match(/^function isScopedRefusal\(/gm) || []).length === 1 && /^export \{[^}\n]*\bisScopedRefusal\b[^}\n]*\};?$/m.test(WSJ) && !/function isScopedRefusal\(|SCOPED_REFUSAL_CODES/.test(CVT)
      && /^import \{[^}\n]*\bisScopedRefusal\b[^}\n]*\} from '\.\/ws\.js';/m.test(CVT) && /^import \{[^}\n]*\bisScopedRefusal\b[^}\n]*\} from '\.\/chat-view\.js';/m.test(SLT);
    ok(oneFn && g2.every(([, a, b]) => a === b) && J(g2.map((x) => x[1])) === J([false, false, false, false, true, true]),
      '§9 r11325 G2: ONE test of a scoped refusal, both sides — src/lib/ws.js holds it, chat-view imports it (the opening\'s waiter through it); the waiter and the socket\'s count of attaches in flight judge every frame alike (a refused send, the three older coded refusals, a «gone» frame, an attach that ended)', J({ oneFn, g2 }));
    const g2r = sides(inflight(anchored(WSJ, "(d.type === 'error' && !isScopedRefusal(d))", "(d.type === 'error' && d.scope !== 'action')", "this tip's count")));
    const parted = g2r.filter(([, a, b]) => a !== b).map((x) => x[0]);
    ok(J(parted) === J(['input-rejected', 'not-codex-chat', 'queue-op-unsupported']), `RED (this tip's count, by scope alone): the two sides part on the older coded refusals — ${J(parted)}: the opening keeps waiting while the socket counts its attach answered`);
    // G3 WORDS, EACH TRUE. (a) A refused PRESS (Compact now) never reads as a «message» nor asks to «send it» — for each reason the typing
    // door can answer it with, the hub's OWN words (the real sender run into each state: gone, ending, ended, a terminal, an attach that
    // failed, a reconnect stopped, reconnecting, no adapter, the write refused), a code not yet named, and a rewind on its way.
    // REDS: this tip's page words; this tip's hub words under the new page words
    const hubWords = (create) => { const S = (x) => ({ mode: 'chat', backend: 'claude', pty: { write() { } }, buffer: '', ...x });
      const states = [['no_session', null], ['not_chat', S({ _ending: true })], ['not_chat', S({ _endState: 'not-proven-gone' })], ['not_chat', S({ mode: 'terminal' })], ['attach_failed', S({ pty: null, _attachFailed: 'no socket' })], ['attach_failed', S({ _ladder: { stopped: 'the master did not answer' } })], ['reconnecting', S({ _ladder: {} })], ['send_failed', S({ backend: 'no-such' })], ['send_failed', S({})]];
      return states.map(([want, s]) => { const sender = create({ activeSessions: new Map(s ? [['h', s]] : []), adapterRegistry: { get: (b) => (b === 'claude' ? { formatChatInput: (text) => ({ stdinPayload: JSON.stringify({ text }), userMsg: null }) } : null) }, BUFFERS_DIR: os.tmpdir(), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty: () => false, ptyQuietSince: () => false, log() { }, writeSessionInput: () => { throw new Error('EPIPE'); } });
        const r = sender.send('h', '/compact', { msgId: 'mH' }); return { reason: r.code, error: r.error, want }; }); };
    const HW = hubWords(createUserInputSender);
    const pressSaid = (V2, frames) => frames.map((f) => { const b = fresh(); b._sentAwaiting.set('mA', { text: '', attachments: [], action: true }); const btn = { disabled: true };
      const v = Object.assign(new V2(), { _chatInput: b, _messageList: { querySelectorAll: () => [btn] } }); said.length = 0;
      v._giveRefusedBack(f.code === 'rewind-out' ? { code: 'rewind-out', msgId: 'mA', left: 20 } : { code: 'send-refused', reason: f.reason, msgId: 'mA', error: f.error });
      return [f.reason || f.code, said.length === 1 ? said[0][0] : `${said.length} said`, btn.disabled]; });
    const PRESSES = [...HW, { reason: 'brand_new', error: 'the hub\'s words for a code not yet named' }, { code: 'rewind-out' }];
    const readsAsMessage = (w) => /\bmessage|\bsend it\b/i.test(w);
    const ps3 = pressSaid(V, PRESSES);
    ok(HW.every((h) => h.reason === h.want) && ps3.length === 11 && ps3.every(([, w, dis]) => !readsAsMessage(w) && /[Nn]othing was done\./.test(w) && dis === false),
      '§9 r11325 G3: a refused PRESS (Compact now) never reads as a «message» nor asks to «send it» — for each reason the typing door can answer it with (the hub\'s own words, the real sender run into each state), a code not yet named and a rewind on its way: said ONCE, «nothing was done», its button back', J(ps3));
    const tipPress = liftText(anchored(anchored(CVT, "showToast(pressRefusedWords(msg) + ' ' + t('Nothing was done.')", "showToast(sendRefusedWords(msg) + ' ' + t('Nothing was done.')", "this tip's press words"),
      "      : put === 'action' ? t('A rewind is on its way — nothing was done. Press it again after the rewind answers (in {s} s at the latest).', { s })   // 主开发 r11325 G3: a press is no «message»\n", '', "this tip's rewind words"),
      '  _rewindFromMessage(msg) {', '  // Fork a new session from a specific assistant message (the chat fork button).', vDeps);
    const tp = [...new Set(pressSaid(tipPress, PRESSES).filter(([, w]) => readsAsMessage(w)).map((x) => x[0]))];
    ok(J(tp) === J(['not_chat', 'reconnecting', 'send_failed', 'brand_new', 'rewind-out']), `RED (this tip's page words): a press read as a «message» or asked to «send it» — ${J(tp)}`);
    const tipHub = anchored(anchored(UIT, "'this conversation is being ended — nothing was sent to it' };", "'this conversation is being ended — this message was not sent' };", "this tip's ending words"), "error: 'writing to the session failed: ' + e.message };", "error: 'the session did not accept the message: ' + e.message };", "this tip's write words");
    const th = [...new Set(pressSaid(V, hubWords(compileUI(tipHub).createUserInputSender)).filter(([, w]) => readsAsMessage(w)).map((x) => x[0]))];
    ok(J(th) === J(['not_chat', 'send_failed']), `RED (this tip's hub words under the new page words): the hub's own cause, quoted, read as a «message» — ${J(th)}`);
    // (b) PICTURES GIVEN BACK ALONE (no words: a send of pictures only, or the connection-lost road's kept entry) SAY WHERE THEY ARE — in
    // the tray, or waiting for the open edit to close — refused by name or by a rewind on its way. RED: this tip (put «restored»: «it is
    // back in the box» — the box empty, the pictures unsaid)
    const picsAlone = (CIcls, V2, editing, frame) => { const b = fresh(CIcls, ''); if (editing) b._editingQueueId = 'q-1'; b._sentAwaiting.set('mPA', { text: '', attachments: [{ base64: 'PA' }] });
      const v = Object.assign(new V2(), { _chatInput: b }); said.length = 0; const put = v._giveRefusedBack({ msgId: 'mPA', ...frame });
      return { put, said: said.map((x) => x[0]), tray: tray(b), waiting: (b._picsAfterEdit || []).map((a) => a.base64).join() || '-', box: b._textarea.value }; };
    const PFR = { refused: { code: 'send-refused', reason: 'no_session', error: 'x' }, rewind: { code: 'rewind-out', left: 20 } };
    const paScenes = (CIcls) => [false, true].flatMap((editing) => Object.entries(PFR).map(([k, f]) => [editing ? 'edit open' : 'no edit', k, picsAlone(CIcls, V, editing, f)]));
    const pa = paScenes(CI);
    ok(pa.every(([ed, , r]) => r.said.length === 1 && r.box === '' && (ed === 'no edit' ? r.put === 'pictures' && r.tray === 'PA' && r.waiting === '-' && /its pictures are back in the tray\./.test(r.said[0]) : r.put === 'pictures-waiting' && r.tray === '-' && r.waiting === 'PA' && /its pictures come back to the tray when the edit closes\./.test(r.said[0])) && !/back in the box/.test(r.said[0])),
      '§9 r11325 G3: pictures given back ALONE say where they are — in the tray, or (an edit open) back in the tray when the edit closes; refused by name or by a rewind on its way; never «back in the box»', J(pa));
    const tipCI = liftText(anchored(CIT, "    return put === 'none' && pics ? ((this._editingQueueId || this._pendingEdit) ? 'pictures-waiting' : 'pictures') : put;", "    return put === 'none' && pics ? 'restored' : put;", "this tip's put"), '  putBack(text) {', '  setDisconnected(disconnected) {', ciDeps);
    const par = paScenes(tipCI);
    ok(par.every(([, , r]) => r.put === 'restored' && r.said.length === 1 && /back in the box/.test(r.said[0]) && !/pictures/.test(r.said[0])), `RED (this tip): pictures given back alone read «back in the box» — the box empty, where the pictures are unsaid (${J(par.map(([e, k, r]) => [e, k, r.said[0]]))})`);
    // ── 主开发 r11400 (G4 points 5 and 6) + 主开发 r11504 (THE FOLLOW): THE SENDS THE CONNECTION LOST, JUDGED AT A RESUME ON A FACT FROM THE HUB ──
    // THE SCENE, every piece the real one: ChatInput's connection-lost road, the ids it names and its judgement (lifted with
    // setDisconnected), chat-view's _applyHeldResume + _judgeLostSends (lifted) over the view's own give-back road (V), src/lib/ws.js's
    // reopen note (lifted) and THE HUB's answer — src/server/session-broadcast.js noteTaken (at the take) and takenAnswerOf (at the
    // attach), the real functions. Seven sends kept when the socket dies, each id carrying its page instant (a minute ago): mL landed by
    // the resume's replay, mQ in a row of the attach's queue (a row the hub's set does not list: the rule holds by itself), mR held by the
    // socket and sent at its reopen, mT TAKEN by the hub while the normalizer drew no create for it (the codex goal filter's road), mN
    // (pictures only — its words went back at the drop) and mW (its words kept: the box held text) never taken, mA a press
    const SB = require(path.join(REPO, 'src/server/session-broadcast.js'));
    const HRT = (text) => new Function('t', `return class { ${sl(text, '  _applyHeldResume(msg) {', '  /** The server cut this socket for this session')} }`)(T);
    const WSR = (text) => new Function(`${sl(text, '/** The send id of a held wire frame', '\nclass WsManager {')}\nreturn class { ${sl(text, '  _noteReopen() {', '  _noteSent(m) {')} };`)();
    const DROPLINE = (text) => text.split('\n').find((l) => l.includes('this._chatInput?.dropDoubt?.()')) || '';
    const T0 = Date.now(), sid = (name, ago = 60000) => `${T0 - ago}-${name}`;
    const IDS = { L: sid('ml'), Q: sid('mq'), R: sid('mr'), T: sid('mt'), N: sid('mn'), W: sid('mw'), A: sid('ma') };
    const nameOf = (id) => (Object.entries(IDS).find(([, v]) => v === id) || ['?'])[0];
    const tookLT = (s) => { SB.noteTaken(s, IDS.L, T0 - 59500); SB.noteTaken(s, IDS.T, T0 - 59000); };
    const lostScene = ({ CIc = dlClass(CIT), HR = HRT(CVT), WS = WSR(WSJ), drop = true, other = false, dropLine = DROPLINE(CVT), hub = tookLT, born = T0 - 600000, answer = null, name = true } = {}) => {
      const b = fresh(CIc, 'my new words'); b._element = { classList: { toggle() { } } }; b.hideTyping = () => { };
      for (const [k, e] of [['L', { text: '', attachments: [{ base64: 'PL' }] }], ['Q', { text: '', attachments: [{ base64: 'PQ' }] }], ['R', { text: '', attachments: [{ base64: 'PR' }] }], ['T', { text: '', attachments: [{ base64: 'PT' }] }], ['N', { text: '', attachments: [{ base64: 'PN' }] }], ['W', { text: 'W words', attachments: [{ base64: 'PW' }] }], ['A', { text: '', attachments: [], action: true }]]) b._sentAwaiting.set(IDS[k], e);
      if (drop) b.setDisconnected(true);
      const sock = new WS(); sock.pending = [JSON.stringify({ type: 'chat-input', sessionId: 'sess-1', text: 'r', msgId: IDS.R }), JSON.stringify({ type: 'attach', sessionId: 'sess-1' }), 'not a frame']; sock._noteReopen();
      const v = Object.assign(new HR(), { sessionId: 'sess-1', _chatInput: b, ws: sock, _resetPending: false, _seqEpoch: 'e1', _lastSeq: 5, _normEpoch: 'e1', _seqPoisoned: false,
        _onOp() { }, applyStatus() { }, _applyLiveMeta() { }, _floorSet() { }, _trace() { }, _onServerStreamLabel() { }, _hideTyping() { }, _giveActionsBack() { }, _giveRefusedBack: V.prototype._giveRefusedBack, _sayRefusedSend: V.prototype._sayRefusedSend });
      // THE RE-ATTACH NAMES THE DOUBT (the page's own doubtIds, as chat-view's attach does — attach 7) and THE HUB ANSWERS IT: the real
      // takenAnswerOf over a conversation born at its first attach (`born`), whose takes the real noteTaken kept (`hub`)
      const frame = {}; if (name) v._nameDoubt(frame, 7);   // the view's own naming (lifted with the resume)
      const named = frame.awaiting || [];
      const hubS = {}; SB.takenAnswerOf(hubS, undefined, born); hub(hubS);
      const fact = answer || SB.takenAnswerOf(hubS, named.length ? named : undefined, T0);
      const resume = { type: 'attached', sessionId: 'sess-1', attachId: 7, slab: 'held', replay: [{ type: 'msg', op: 'create', sessionId: 'sess-1', seq: 6, message: { id: 'u9', role: 'user', webuiMsgId: IDS.L } }], queue: [{ msgId: IDS.Q, text: 'q' }], opSeq: 6, normEpoch: 'e1', isStreaming: false, ...fact };
      said.length = 0;
      if (other) new Function('epochChanged', 'msg', dropLine).call(v, true, { type: 'attached', sessionId: 'sess-1', normEpoch: 'e2', messages: [] });   // a hub restart's answer first
      new Function('epochChanged', 'msg', dropLine).call(v, false, resume);
      v._applyHeldResume(resume);
      return { said: said.map((x) => x[0]), tray: tray(b), box: b._textarea.value, kept: [...b._sentAwaiting.keys()].map(nameOf).sort().join(), named: named.map(nameOf).sort().join(), taken: (fact.taken || []).map(nameOf).sort().join() };
    };
    const NOT_SENT_PICS = 'Your message was not sent; its pictures are back in the tray.', NOT_SENT_FRONT = 'Your message was not sent; it is back in the box, in front of what you typed since.';
    // 主开发 r11715: several given back at one judgement go NEWEST FIRST (each lands in front, so the box reads them in sent order); the
    // tray then takes their pictures in that order (newest send's first)
    const lp = lostScene();
    ok(J(lp) === J({ said: [NOT_SENT_FRONT, NOT_SENT_PICS], tray: 'PW,PN', box: 'W words\n\nmy new words', kept: 'A,Q,R,T', named: 'A,L,N,Q,R,T,W', taken: 'L,T' }),
      '§9 r11400 + r11504: after an attach answered AS A RESUME, its replay applied — the send the replay carried LANDS (mL, nothing said); THE RESUME NAMED its seven doubtful sends and the hub answered which it took: mT, TAKEN though its create was never drawn, is NOT given back; one in a row of the attach\'s queue (mQ) and one the socket held and sent at its reopen (mR) wait for their answer; a press (mA) is not judged; the two the hub NEVER TOOK come back ONCE — pictures to the tray, said in G3\'s words, and words the drop could not put back land in front of what was typed since', J(lp));
    // RED (the judgement on the ring alone — the unit's rule, no fact from the hub): the TAKEN send whose create was dropped is given back too
    const RING_ONLY = (text) => anchored(anchored(text, "    if (!doubt || !this._sentAwaiting || !named || !Array.isArray(taken) || !Number.isFinite(reachMs)) { this._wordWaitEnds('unjudged'); return []; }", "    if (!doubt || !this._sentAwaiting) { this._wordWaitEnds('unjudged'); return []; }", 'the judgement with no fact'), " && named.has(id) && !took.has(id) && ageWithin(now - sentInstantOf(id), reachMs); });", '; });', 'the fact not read');
    const ringOnly = lostScene({ CIc: dlClass(RING_ONLY(CIT)) });
    ok(ringOnly.tray === 'PW,PN,PT' && ringOnly.said.length === 3, `RED (the judgement on the ring alone): mT, a send the hub TOOK whose create the normalizer dropped, is given back — its pictures in the tray, «not sent» said, a second press sends it twice (${J(ringOnly)})`);
    // NOT KNOWN IS NOT «NOT TAKEN»: the hub let go of its oldest takes (256 newer ones taken since) — its reach is shorter than the doubtful
    // sends' age; NOTHING is judged (mT, let go by the set, is not given back either); and an answer with no field judges nothing
    const evicted = (s) => { tookLT(s); for (let i = 0; i <= SB.TAKEN_MAX; i++) SB.noteTaken(s, `${T0 - 30000}-f${i}`, T0 - 30000 + i); };
    const lpOld = lostScene({ hub: evicted }), lpNoField = lostScene({ answer: {} }), lpUnnamed = lostScene({ name: false }), lpYoung = lostScene({ born: T0 - 30000 });
    const WAIT = { said: [], tray: '-', box: 'my new words', kept: 'A,N,Q,R,T,W' };
    const pick = (x) => ({ said: x.said, tray: x.tray, box: x.box, kept: x.kept });
    ok(J(pick(lpOld)) === J(WAIT) && lpOld.taken === '' && J(pick(lpNoField)) === J(WAIT) && J(pick(lpUnnamed)) === J(WAIT) && J(pick(lpYoung)) === J(WAIT),
      '§9 r11504: AN ID OLDER THAN THE SET\'S REACH IS NOT JUDGED — after the hub let go of its oldest takes (mT among them) the doubtful sends wait as before, nothing given back; the same for a conversation whose set was born after they were sent; AN ANSWER WITH NO FIELD (an older hub) and an attach that named nothing judge nothing', J({ lpOld: pick(lpOld), lpNoField: pick(lpNoField), lpUnnamed: pick(lpUnnamed), lpYoung: pick(lpYoung) }));
    const NO_REACH = (text) => anchored(text, " && ageWithin(now - sentInstantOf(id), reachMs); });", '; });', 'the reach not read');
    const noReach = lostScene({ CIc: dlClass(NO_REACH(CIT)), hub: evicted });
    ok(noReach.tray === 'PW,PN,PT', `RED (no reach — «not in the set» read as «not taken»): mT, taken and let go by the bounded set, is given back (${J(noReach)})`);
    const lp0 = lostScene({ drop: false }), lp2 = lostScene({ other: true });
    ok(J(pick(lp0)) === J({ said: [], tray: '-', box: 'my new words', kept: 'A,N,Q,R,T,W' }) && J(pick(lp2)) === J(pick(lp0)),
      '§9 r11400: no drop, no judgement (a hidden view\'s resume on a live socket gives nothing back — the replay still lands mL); and a hub restart\'s answer (a new epoch) drops the doubt — the entries wait as before, a later resume judges nothing', J({ lp0: pick(lp0), lp2: pick(lp2) }));
    const wsr = new (WSR(WSJ))(); wsr.pending = [JSON.stringify({ type: 'chat-input', sessionId: 's', text: 'x', msgId: 'm-held' }), JSON.stringify({ type: 'attach', sessionId: 's' }), '{broken']; wsr._noteReopen();
    ok(J([...wsr.reopenedIds()]) === J(['m-held']) && /this\.ws\.onopen = \(\) => \{\n\s*this\._noteReopen\(\);[^\n]*\n[\s\S]*?this\._notifyState\(true\);\n\s*for \(const m of this\.pending\)/.test(WSJ),
      '§9 r11400 (a): the socket notes the sends it held while closed BEFORE its reopen\'s state notice and flush — only a chat-input\'s id, nothing else held', J([...wsr.reopenedIds()]));
    const QLINE = "    const queued = new Set((Array.isArray(msg.queue) ? msg.queue : []).map((r) => (r && r.msgId ? String(r.msgId) : null)).filter(Boolean));\n";
    const noQueue = lostScene({ HR: HRT(anchored(CVT, QLINE, "    const queued = new Set();\n", 'the queue row not read')) });
    ok(noQueue.tray === 'PW,PN,PQ' && noQueue.kept === 'A,R,T', `RED (the queue row not read): the send the wrapper holds is given back while it waits to run (${J(noQueue)})`);
    const JUDGE_CALL = "ci.judgeLostSends({ queued, reopened: this.ws?.reopenedIds?.() || new Set(), named, taken: msg.taken, reachMs: msg.takenReachMs })";
    const noReopen = lostScene({ HR: HRT(anchored(CVT, JUDGE_CALL, "ci.judgeLostSends({ queued, reopened: new Set(), named, taken: msg.taken, reachMs: msg.takenReachMs })", 'the reopen not read')) });
    ok(noReopen.tray === 'PW,PN,PR' && noReopen.kept === 'A,Q,T', `RED (the socket's held sends not read): a send that reached the hub over the new connection is given back too (${J(noReopen)})`);
    const noDrop = lostScene({ other: true, dropLine: '' });
    ok(noDrop.said.length === 2, `RED (another answer keeps the doubt): after a hub restart's answer, a later resume gives back sends the old hub may have taken (${J(noDrop)})`);
    // THE PAGE NAMES ONLY ITS OWN SEND IDS, the first 64 (the hub answers the same shape and bound); the re-attach names them only on a resume
    { const b = fresh(dlClass(CIT)); b._element = { classList: { toggle() { } } }; b.hideTyping = () => { };
      for (let i = 0; i < 70; i++) b._sentAwaiting.set(`${T0 - 1000 + i}-z${i}`, { text: '', attachments: [] });
      b._sentAwaiting.set('not-an-id', { text: '', attachments: [] }); b.setDisconnected(true);
      const ids = b.doubtIds(), hubS = {}, ans = SB.takenAnswerOf(hubS, [...ids, 'not-an-id', 42], T0);
      const ATT = sl(CVT, '      attachFrame.sinceSeq = this._lastSeq;', '    // THE SLAB IT ASKS FOR');
      const nv = Object.assign(new (HRT(CVT))(), { _chatInput: b }), nf = {}; nv._nameDoubt(nf, 9); const nNamed = nf.awaiting || [];
      const nv0 = Object.assign(new (HRT(CVT))(), { _chatInput: fresh(dlClass(CIT)) }), nf0 = {}; nv0._nameDoubt(nf0, 10);
      ok(ids.length === SB.AWAITING_MAX && !ids.includes('not-an-id') && J(nNamed) === J(ids) && nv._awaitingNamed.attachId === 9 && nv._awaitingNamed.ids.size === 64 && !('awaiting' in nf0) && nv0._awaitingNamed === null
         && J(SB.takenAnswerOf({}, undefined, T0)) === '{}' && J(ans.taken) === '[]' && ans.takenReachMs === 0 && !!hubS._takenSends
         && /attachFrame\.sinceEpoch = this\._seqEpoch;\n\s*this\._nameDoubt\(attachFrame, attachId\);[^\n]*\n    \}\n/.test(ATT),
        '§9 r11504: the page names its own send ids only (the id\'s shape: its instant, a dash, its random part), the first 64, and only on a RESUME (inside the attach\'s sinceSeq branch); the hub answers that shape alone; an older page names nothing and is answered nothing (the set born at that attach all the same)', J({ n: ids.length, ans }));
    }
    // THE HUB KEEPS THE TAKE — the REAL sender (src/server/user-input.js): a send that WENT keeps the page's own id (with its instant);
    // one whose write failed keeps nothing; an id the hub minted itself (no caller's id) is never asked. RED: the take not kept
    { const NM2 = require('module');
      const compileUI2 = (src) => { const filename = path.join(REPO, 'src/server/user-input.js'); const m = new NM2(filename, null); m.filename = filename; m.paths = NM2._nodeModulePaths(path.dirname(filename)); m._compile(src, filename); return m.exports; };
      const take = (create, throws, msgId) => { const s = { mode: 'chat', backend: 'claude', pty: { write() { } }, buffer: '', _isStreaming: false, _turnState: 'idle' };
        const sender = create({ activeSessions: new Map([['tk', s]]), adapterRegistry: { get: () => ({ formatChatInput: (text, id) => ({ stdinPayload: JSON.stringify({ type: 'user', text, id }), userMsg: null }) }) }, BUFFERS_DIR: os.tmpdir(),
          broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty: () => false, ptyQuietSince: () => false, log() { }, writeSessionInput: () => { if (throws) throw new Error('EPIPE'); } });
        const r = sender.send('tk', 'words', msgId ? { msgId } : {});
        return { ok: !!r.ok, kept: s._takenSends ? [...s._takenSends.ids.keys()] : [], answer: SB.takenAnswerOf(s, msgId ? [msgId] : [], T0) };
      };
      const idW = `${T0 - 5000}-went`, idF = `${T0 - 5000}-failed`;
      const went = take(createUserInputSender, false, idW), failed = take(createUserInputSender, true, idF), minted = take(createUserInputSender, false, null);
      const TAKE_LINE = "    if (givenMsgId) require('./session-broadcast.js').noteTaken(session, String(givenMsgId));   // 主开发 r11504 + r11607 T1: THE TAKE, KEPT WHERE THE WRITE SUCCEEDED — before any later step can throw; a resume judges a lost send on it, never on the ring's silence\n";
      const unkept = take(compileUI2(anchored(UIT, TAKE_LINE, '', 'the take not kept')).createUserInputSender, false, idW);
      const WSH = read('src/ws-handler.js');
      ok(went.ok && J(went.kept) === J([idW]) && J(went.answer.taken) === J([idW]) && !failed.ok && J(failed.kept) === '[]' && J(failed.answer.taken) === '[]' && minted.ok && J(minted.kept) === '[]'
         && UIT.includes("true through every door (a press too)\n    }\n    if (T) T.sent = true;   // its file is the wrapper's now (it unlinks it after its read)\n" + TAKE_LINE) && UIT.indexOf(TAKE_LINE) < UIT.indexOf('      feedLive(session, userMsg);\n    }\n')
         && /\.\.\.takenAnswerOf\(session, data\.awaiting\),/.test(WSH),
        '§9 r11504: THE HUB KEEPS THE TAKE — the real sender keeps a send that WENT by the page\'s own id, beside the record\'s feed (after the write); a send whose write failed keeps nothing (the answer says not taken); an id the hub minted is never kept; every live attach\'s answer carries the set\'s answer (src/ws-handler.js)', J({ went, failed, minted }));
      ok(unkept.ok && J(unkept.answer.taken) === '[]', `RED (the take not kept): a send that WENT is answered as not taken — the page would give it back (${J(unkept)})`);
      // r11607 T1: A LATER STEP THAT THROWS AFTER THE WRITE — the record's feed to the normalizer, the take already kept: answered TAKEN.
      // RED: the take kept after the feed (the follow's first place) — the send that reached the agent answered «not taken»
      const thrown = (create) => { const s = { mode: 'chat', backend: 'claude', pty: { write() { } }, buffer: '', _isStreaming: false, _turnState: 'idle' }, id = `${T0 - 4000}-feedthrow`;
        const sender = create({ activeSessions: new Map([['tf', s]]), adapterRegistry: { get: () => ({ formatChatInput: (text, mid) => ({ stdinPayload: JSON.stringify({ type: 'user', text, id: mid }), userMsg: { type: 'user', id: mid } }) }) }, BUFFERS_DIR: os.tmpdir(),
          broadcastToSession() { }, feedLive() { throw new Error('the normalizer threw on the record'); }, autoResume: null, reattachLocalPty: () => false, ptyQuietSince: () => false, log() { }, writeSessionInput: () => { } });
        let threw = false; try { sender.send('tf', 'words', { msgId: id }); } catch { threw = true; }
        return { threw, taken: SB.takenAnswerOf(s, [id], T0).taken.length === 1 }; };
      const AFTER_FEED = anchored(anchored(UIT, TAKE_LINE, '', 'the take lifted'), '      feedLive(session, userMsg);\n    }\n', '      feedLive(session, userMsg);\n    }\n' + TAKE_LINE, 'the take after the feed');
      const th = thrown(createUserInputSender), thRed = thrown(compileUI2(AFTER_FEED).createUserInputSender);
      ok(th.threw && th.taken, `§9 r11607 T1: the take is kept WHERE THE WRITE SUCCEEDED — a feed that throws after the write (the line already went) leaves the send answered TAKEN (${J(th)})`);
      ok(thRed.threw && !thRed.taken, `RED (the take after the feed — the follow's first place): the same throw leaves the send answered «not taken» — given back, a second turn (${J(thRed)})`);
    }
    // r11607 T2 + T3 (the hub): the named ids are BOUNDED BEFORE THEY ARE TESTED, and the reach is read on a clock that does not step
    { const NM4 = require('module');
      const compileSB = (src) => { const filename = path.join(REPO, 'src/server/session-broadcast.js'); const m = new NM4(filename, null); m.filename = filename; m.paths = NM4._nodeModulePaths(path.dirname(filename)); m._compile(src, filename); return m.exports; };
      const SBT = read('src/server/session-broadcast.js');
      const bounded = (M) => { const s = {}, id = `${T0 - 1000}-late`; M.noteTaken(s, id, 5); return M.takenAnswerOf(s, [...Array.from({ length: M.AWAITING_MAX }, (_, i) => 'not-an-id-' + i), id], 9).taken.length; };
      const TESTED_FIRST = anchored(SBT, "  const asked = awaiting.slice(0, AWAITING_MAX).filter((id) => typeof id === 'string' && SEND_ID_RE.test(id));", "  const asked = awaiting.filter((id) => typeof id === 'string' && SEND_ID_RE.test(id)).slice(0, AWAITING_MAX);", 'tested, then bound');
      const stepped = (M) => { const s = {}, id = `${T0 - 1000}-step`, real = Date.now; M.noteTaken(s, id); try { Date.now = () => real() + 3600000; return M.takenAnswerOf(s, [id]).takenReachMs; } finally { Date.now = real; } };
      const WALL = anchored(SBT, 'const monoNow = () => performance.now();', 'const monoNow = () => Date.now();', 'the reach on the wall clock');
      const bRed = bounded(compileSB(TESTED_FIRST)), r = stepped(SB), rRed = stepped(compileSB(WALL));
      ok(bounded(SB) === 0 && r < 60000, `§9 r11607 T2 + T3: the hub tests at most the first ${SB.AWAITING_MAX} named ids (a taken id named 65th is not answered — the bound comes BEFORE the test); a wall clock set an hour forward between the take and the answer leaves the reach as it was (${Math.round(r)} ms: a clock that does not step)`, J({ r }));
      ok(bRed === 1, `RED (tested, then bound): the hub tests every named id however many — the 65th answered (${bRed})`);
      ok(rRed >= 3600000, `RED (the reach on the wall clock): a clock set an hour forward lengthens the reach by that hour (${Math.round(rRed)} ms)`);
    }
    // r11607 T3 (the page): A NEGATIVE AGE IS NOT JUDGED — a send id whose instant is LATER than the page's now (its clock set back since the
    // id was minted): not given back. RED: the age compared without its sign — given back
    { const judgeAt = (C) => { const b = fresh(C); const id = `${T0 + 60000}-ahead`; b._sentAwaiting.set(id, { text: '', attachments: [{ base64: 'PA' }] }); b._inDoubt = new Set([id]);
        return b.judgeLostSends({ named: new Set([id]), taken: [], reachMs: 600000, now: T0 }).length; };
      const SIGNLESS = anchored(CIT, 'const ageWithin = (age, reachMs) => age >= 0 && age < reachMs;', 'const ageWithin = (age, reachMs) => age < reachMs;', 'the age without its sign');
      ok(judgeAt(dlClass(CIT)) === 0, '§9 r11607 T3: a send whose id carries an instant AFTER the page\'s now (the page\'s clock set back) is not judged — it waits as before');
      ok(judgeAt(dlClass(SIGNLESS)) === 1, 'RED (the age without its sign): that send is given back — «within the reach» by a negative age');
    }
    // THE CODEX GOAL FILTER, A NAMED EXCEPTION (主开发 r11504): a person's typed message that holds the goal's own continue sentence is
    // DRAWN as theirs and LANDS (its create carries its send id — the hub's own record, src/adapters/codex.js _buildUserPreview); the
    // goal's own continue (no send id) stays undrawn and still marks the goal. RED: the filter unspared — the person's message dropped
    { const NM3 = require('module');
      const compileCM = (src) => { const filename = path.join(REPO, 'src/codex-message-manager.js'); const m = new NM3(filename, null); m.filename = filename; m.paths = NM3._nodeModulePaths(path.dirname(filename)); m._compile(src, filename); return m.exports; };
      const { CodexAdapter } = require(path.join(REPO, 'src/adapters/codex.js'));
      const GOAL = 'Continue working toward the active thread goal';
      const goalScene = (CM) => { const m = new CM('cx-goal'); const idG = `${T0 - 2000}-goal`;
        m.processLive(CodexAdapter._buildUserPreview(`please ${GOAL} — I typed this myself`, idG));
        m.processLive({ timestamp: new Date().toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `${GOAL}.\n<objective>ship the release</objective>` }] } });
        const mine = m.messages.filter((x) => x.role === 'user');
        return { drawn: mine.length, landed: mine.some((x) => x.webuiMsgId === idG), goalActive: !!m._goalActive, goal: m._goalCondition || null };
      };
      const CMT = read('src/codex-message-manager.js');
      const g = goalScene(require(path.join(REPO, 'src/codex-message-manager.js')).CodexMessageManager);
      const UNSPARED = anchored(anchored(CMT, "  if (!personSendIdOf(item) && asArray(item.content)", "  if (asArray(item.content)", 'the item filter unspared'), "      if (text.includes('Continue working toward the active thread goal') && !personSendIdOf(item)) {", "      if (text.includes('Continue working toward the active thread goal')) {", 'the goal branch unspared');
      const gRed = goalScene(compileCM(UNSPARED).CodexMessageManager);
      ok(J(g) === J({ drawn: 1, landed: true, goalActive: true, goal: 'ship the release' }), '§9 r11504: a person\'s typed codex message that holds the goal\'s own continue sentence is DRAWN and LANDS (its create carries its send id); the goal\'s own continue stays undrawn and still marks the goal', J(g));
      ok(gRed.drawn === 0 && !gRed.landed, `RED (the goal filter unspared — the release's two conditions): the person's message is never drawn — no create, its send never lands (${J(gRed)})`);
      // r11607 T4: THE GOAL FILTER READS EVERY SPELLING OF A PERSON's SEND ID its neighbour reads (userItemOf's webuiMsgId) — a record
      // naming it as client_msg_id or webuiMsgId is drawn as the person's too. RED: the filter reading one spelling
      const spelled = (CM) => ['client_msg_id', 'webuiMsgId', 'clientMsgId'].map((k) => { const m = new CM('cx-spell-' + k), idS = `${T0 - 2000}-${k.toLowerCase().replace(/_/g, '')}`;
        m.processLive({ timestamp: new Date().toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', [k]: idS, content: [{ type: 'input_text', text: `please ${GOAL} — typed` }] } });
        return m.messages.some((x) => x.role === 'user' && x.webuiMsgId === idS); });
      const spellings = (line) => (line.match(/item\.(\w+)/g) || []).join();
      const helperLine = CMT.split('\n').find((l) => l.startsWith('const personSendIdOf = ')) || '', nbLine = CMT.split('\n').find((l) => l.startsWith('  const webuiMsgId = item.')) || '';
      const ONE_SPELLING = anchored(CMT, 'const personSendIdOf = (item) => item.webui_msg_id || item.webuiMsgId || item.client_msg_id || item.clientMsgId || null;', 'const personSendIdOf = (item) => item.webui_msg_id || null;', 'one spelling');
      const sp = spelled(require(path.join(REPO, 'src/codex-message-manager.js')).CodexMessageManager), spRed = spelled(compileCM(ONE_SPELLING).CodexMessageManager);
      ok(J(sp) === '[true,true,true]' && !!helperLine && spellings(helperLine) === spellings(nbLine), `§9 r11607 T4: the goal filter's two conditions read the SAME spellings as userItemOf's id line (${spellings(helperLine)}) — a person's message named in any of them is drawn (${J(sp)})`);
      ok(J(spRed) === '[false,false,false]', `RED (the filter reading one spelling): a person's message named client_msg_id / webuiMsgId / clientMsgId is dropped as the goal's (${J(spRed)})`);
    }
    // ── 主开发 r11634 (row B-437e, the dead socket's early give-back): A PENDING SEND's WORDS WAIT FOR THE HUB's WORD ──
    // THE SCENE: ChatInput's own roads lifted for it (the connection-lost road, the wait and its bound, the judgement, the refusal's road,
    // the delivery's pin clear, the composer's own line) over a draft store and a stand-in clock that does not step; the view's real
    // resume (its naming and its judgement, lifted) answered by the hub's real noteTaken / takenAnswerOf
    const dwClass = (text, store, clock, doc = DOC) => new Function('t', 'showToast', 'storeDraft', 'loadDraft', 'clearDraft', 'landDraftPrepend', 'PUTBACK_SEP', 'document', 'setTimeout', 'clearTimeout', 'performance', 'escHtml',
      `${sl(text, 'const saveDraft = (kind, id, value) =>', '\n')}\n${sl(text, '// 主开发 r11504 (row B-437e, the G4 follow): A SEND ID CARRIES', '\nfunction afterPress(fn) {')}\nreturn class { ${sl(text, '  _announceUnsent(text, { restoredMsg, keptMsg, noneMsg }) {', '  setDisconnected(disconnected) {')} ${sl(text, '  setDisconnected(disconnected) {', '  // Called by ChatView when server traffic for this session arrives')} ${sl(text, "  /** The delivery's clear of THIS send's draft pin", '  // /goal has no ack of its own')} ${sl(text, '  _showPending(label) {', '  focus() {')} ${sl(text, '  sendText(text, { carriesUserText = false } = {}) {', '  hideTyping() {')} ${sl(text, '  hideTyping() {', '  // ── Stop, once (round-3 review)')} ${sl(text, '  dispose() {', '  // ── Private ──')} _wireInput() { ${sl(text, "    this._textarea.addEventListener('input', () => {", '    // Sync draft from other clients via StateSync')} } }`)(
      T, (m, o) => said.push([m, o && o.type]), (k, id, v) => store.set(id, v), (k, id) => (store.has(id) ? store.get(id) : null), (k, id) => store.delete(id), QPB.landDraftPrepend, QPB.PUTBACK_SEP, doc, clock.setTimeout, clock.clearTimeout, { now: clock.now }, (s) => String(s));
    const stepClock = () => { const c = { t: 0, q: [], n: 0 }; c.now = () => c.t; c.setTimeout = (fn, ms) => { const e = { id: ++c.n, at: c.t + ms, fn }; c.q.push(e); return e.id; };
      c.clearTimeout = (id) => { c.q = c.q.filter((e) => e.id !== id); }; c.advance = (ms) => { const end = c.t + ms; for (;;) { c.q.sort((a, b2) => a.at - b2.at); const e = c.q[0]; if (!e || e.at > end) break; c.q.shift(); c.t = e.at; e.fn(); } c.t = end; }; return c; };
    const WAIT_WORDS = 'Connection lost — waiting to learn whether your last message was sent';
    const DW_ID = `${T0 - 5000}-mwait`;
    // r11684: a box whose input event runs the composer's own listener (its 300 ms autosave, lifted) — the person's typing as the page has it
    const typingBox = (value = '') => { const ls = []; return { value, selectionStart: 0, selectionEnd: 0, addEventListener(type, fn) { if (type === 'input') ls.push(fn); }, dispatchEvent(ev) { if (ev && ev.type === 'input') for (const fn of ls.slice()) fn(ev); return true; }, setSelectionRange(a, c) { this.selectionStart = a; this.selectionEnd = c; } }; };
    const waitBox = ({ src = CIT, typed = '', doc = DOC, drop = null, wire = false } = {}) => { const store = new Map(), clock = stepClock(), b = fresh(dwClass(src, store, clock, doc), ''); b._sessionId = 'sess-w'; b._element = { classList: { toggle() { } } };
      b._updateSendModes = () => { }; b._endStopPending = () => { }; b._autoSize = () => { }; b._judgeHeldDraft = () => { }; b._unstashedEditText = () => null; b._draftTimer = null;   // what hideTyping, the listener and dispose call beside their own work
      b._streamStatus = { innerHTML: '', hidden: true, classList: { add(c) { if (c === 'hidden') b._streamStatus.hidden = true; }, remove(c) { if (c === 'hidden') b._streamStatus.hidden = false; } }, querySelector: () => null };
      if (wire) { b._textarea = typingBox(''); b._wireInput(); }
      b._sentAwaiting.set(DW_ID, { text: 'W words', attachments: [{ base64: 'PW' }] }); store.set('sess-w', 'W words'); b._pendingSend = { text: 'W words', storeBefore: null, msgId: DW_ID };
      said.length = 0; (drop || ((x) => x.setDisconnected(true)))(b, clock, store); if (typed) b._textarea.value = typed;
      const atDrop = { box: b._textarea.value, line: b._streamStatus.innerHTML.includes(WAIT_WORDS), said: said.map((x) => x[0]), store: store.get('sess-w') || null };
      return { b, store, clock, atDrop }; };
    const resume = (b, { took = false, field = true, cvt = CVT } = {}) => { const v = Object.assign(new (HRT(cvt))(), { sessionId: 'sess-1', _chatInput: b, ws: { reopenedIds: () => new Set() }, _resetPending: false, _seqEpoch: 'e1', _lastSeq: 5, _normEpoch: 'e1', _seqPoisoned: false,
        _onOp() { }, applyStatus() { }, _applyLiveMeta() { }, _floorSet() { }, _trace() { }, _onServerStreamLabel() { }, _hideTyping() { }, _giveActionsBack() { }, _giveRefusedBack: V.prototype._giveRefusedBack, _sayRefusedSend: V.prototype._sayRefusedSend });
      const frame = {}; v._nameDoubt(frame, 7); const hubS = {}; SB.takenAnswerOf(hubS, undefined, T0 - 600000); if (took) SB.noteTaken(hubS, DW_ID, T0 - 4000);
      v._applyHeldResume({ type: 'attached', sessionId: 'sess-1', attachId: 7, slab: 'held', replay: [], queue: [], opSeq: 6, normEpoch: 'e1', isStreaming: false, ...(field ? SB.takenAnswerOf(hubS, frame.awaiting, T0) : {}) }); };
    const after = (s) => ({ box: s.b._textarea.value, tray: tray(s.b), said: said.map((x) => x[0]), line: s.b._streamStatus.innerHTML.includes(WAIT_WORDS), store: s.store.get('sess-w') || null, waiting: !!s.b._wordWait });
    const sNot = waitBox(); resume(sNot.b); const aNot = after(sNot);
    const sTook = waitBox(); resume(sTook.b, { took: true }); const aTook = after(sTook);
    const sMute = waitBox(); sMute.b.dropDoubt(); const aMute = after(sMute);
    const sNoField = waitBox(); resume(sNoField.b, { field: false }); const aNoField = after(sNoField);
    ok(J(sNot.atDrop) === J({ box: '', line: true, said: [], store: 'W words' }) && fresh(dwClass(CIT, sNot.store, stepClock()), '') && sNot.store.get('sess-w') === 'W words',
      `§9 r11634: AT THE DROP a pending send's words stay OUT of the box, nothing said but the composer's own line «${WAIT_WORDS}»; the draft store keeps them (a reload or a closed tab loses nothing) (${J(sNot.atDrop)})`);
    ok(aNot.box === 'W words' && aNot.tray === 'PW' && aNot.said.length === 1 && !aNot.line && !aNot.waiting && aTook.box === '' && aTook.tray === '-' && aTook.said.length === 0 && !aTook.line && aTook.store === null && !aTook.waiting,
      `§9 r11634: THE RESUME's REPLY DECIDES — not taken: words and pictures back ONCE («${aNot.said[0]}»); taken: nothing back, nothing said, the draft pin cleared as a delivery clears it; the composer's line gone either way (${J({ aNot, aTook })})`);
    ok(aMute.box === 'W words' && aMute.said.length === 1 && /may not have been sent; the text was restored/.test(aMute.said[0]) && !aMute.line && J(aNoField) === J(aMute),
      `§9 r11634: WHERE THE HUB CANNOT SAY (another answer; an answer with no field) — today's road at that moment, once, with today's sentence (${J({ aMute, aNoField })})`);
    // (i) TEXT TYPED WHILE IT WAITS is never replaced: not taken — the words land IN FRONT of it (the refusal's rule, as today); the hub
    // cannot say — 主开发 r11684 M2: the words land IN FRONT of it too (never nowhere), said
    const tNot = waitBox({ typed: 'my typing' }); resume(tNot.b); const tMute = waitBox({ typed: 'my typing' }); tMute.b.dropDoubt();
    ok(tNot.b._textarea.value === 'W words\n\nmy typing' && tMute.b._textarea.value === 'W words\n\nmy typing' && /may not have been sent; it is back in the box, in front of what you typed since/.test(said.map((x) => x[0]).join('|')),
      `§9 r11634 (i) + r11684 M2: what the person types while it waits is never replaced, and the words are never put nowhere — not taken: in front of it; the hub cannot say: in front of it, said (${J({ not: tNot.b._textarea.value, mute: tMute.b._textarea.value, said: said.map((x) => x[0]) })})`);
    // (iii) THE BOUND: 30 s of a DEAD socket, counted from its end on the clock that does not step, not counted while it is up
    const bound = (src) => { const s = waitBox({ src }); s.clock.advance(10000); s.b.setDisconnected(false); s.clock.advance(60000); const upFor60 = { box: s.b._textarea.value, waiting: !!s.b._wordWait };
      s.b.setDisconnected(true); s.clock.advance(19000); const at19 = { box: s.b._textarea.value, waiting: !!s.b._wordWait }; s.clock.advance(1000); return { upFor60, at19, at20: { box: s.b._textarea.value, waiting: !!s.b._wordWait } }; };
    const bd = bound(CIT), bdRed = bound(anchored(CIT, "    if (this._wordWait) { this._wordWait.dead = dead && this._disconnectedWhy !== 'reattach'; this._runWordWait(); }", '    if (this._wordWait) { this._wordWait.dead = true; this._runWordWait(); }', 'a bound that counts while the socket is up'));
    ok(J(bd) === J({ upFor60: { box: '', waiting: true }, at19: { box: '', waiting: true }, at20: { box: 'W words', waiting: false } }),
      `§9 r11634 (iii): the thirty seconds count only while the socket is DEAD — 10 s dead, a minute up (still waiting), dead again: today's road at 20 s more, not before (${J(bd)})`);
    ok(bdRed.upFor60.box === 'W words' && !bdRed.upFor60.waiting, `RED (a bound that counts while the socket is up): today's road ran while the socket was up and the resume could still answer (${J(bdRed)})`);
    // RED: THE RELEASE's ROAD AT THE DROP — the words back at once; a send the hub TOOK then stands in the box under «may not have been sent»
    const relTook = waitBox({ src: anchored(CIT, '      waitFor = () => this._waitForWord(sentId, text, pending);', '      waitFor = () => this._todaysRoad(sentId, text);', "the release's road at the drop") }); resume(relTook.b, { took: true });
    ok(relTook.atDrop.box === 'W words' && relTook.b._textarea.value === 'W words', `RED (the release's road at the drop): a send the hub TOOK is back in the box at the drop — a second press sends it twice (${J(relTook.atDrop)})`);
    // 主开发 r11715 (found by box row 3115): SEVERAL SENDS GIVEN BACK AT ONE JUDGEMENT STAND IN THE BOX IN THE ORDER THEY WERE SENT, WHAT WAS
    // TYPED SINCE LAST — three kept at one drop (the oldest two sent before the one that waits), typing in the box, the hub took none: the
    // view's own judgement (lifted) gives them back by the refusal's road. RED (the release's order: oldest first, each in front): backwards
    const IDA = `${T0 - 9000}-mfirst`, IDB = `${T0 - 7000}-msecond`;
    const JUDGE_ONE = "ci.judgeLostSends({ queued, reopened: this.ws?.reopenedIds?.() || new Set(), named, taken: msg.taken, reachMs: msg.takenReachMs })";
    const order = (cvt, src = CIT) => { const sx = waitBox({ src, typed: 'my typing', drop: (b) => { const w = b._sentAwaiting.get(DW_ID); b._sentAwaiting.clear(); b._sentAwaiting.set(IDA, { text: 'first', attachments: [] }); b._sentAwaiting.set(IDB, { text: 'second', attachments: [] }); b._sentAwaiting.set(DW_ID, w); b.setDisconnected(true); } });
      resume(sx.b, { cvt }); return { box: sx.b._textarea.value, kept: [...sx.b._sentAwaiting.keys()].length, waiting: !!sx.b._wordWait }; };
    const inOrder = order(CVT), backwards = order(anchored(CVT, `${JUDGE_ONE}.reverse())`, `${JUDGE_ONE})`, "the release's give-back order"), anchored(CIT, 'this._amongThoseBack?.(', 'null?.(', "the box that knows no order of its own"));   // (row B-fea9: the box itself sets each in its place by now, `_amongThoseBack`; test-queue-putback ⑨)
    ok(J(inOrder) === J({ box: 'first\n\nsecond\n\nW words\n\nmy typing', kept: 0, waiting: false }), `§9 r11715: three sends the hub took none of, given back at one judgement — the box reads them in the order they were sent, then what was typed (${J(inOrder)})`);
    ok(backwards.box === 'W words\n\nsecond\n\nfirst\n\nmy typing', `RED (oldest first, each in front): the box reads them backwards (${J(backwards)})`);
    // ── 主开发 r11684 (the dead-socket unit's SHORT round): M1–M4, S1, S4 — THROUGH THE VIEW's OWN HANDLERS where the page calls them ──
    // THE VIEW, lifted: its drop handler (the constructor's _stateHandler, its own container), its _hideTyping, its reconnect road
    // (_reconnectAttach → _reattach: the attach frame, the ladder, the 30 s safety, the answer's handler) and its held resume
    // (_applyHeldResume → _judgeLostSends); stand-ins only for what draws elsewhere (the notice, the status, the catch-up)
    const SHT = (cvt) => new Function('container', `return function () { ${sl(cvt, '    this._stateHandler = (connected) => {', '    this.ws.onStateChange(this._stateHandler);')} }`);
    const RVT = (cvt, clock) => new Function('t', 'document', 'setTimeout', 'performance', 'pageSeen', 'attachIdSeq', 'askedAgain', 'initFrameOf',
      `return class { ${sl(cvt, '  _onLiveOp(op) {', '\n  // Handle normalized message ops from server (create/edit/meta)')} ${sl(cvt, '  _reconnectAttach() {', "  /** Apply a `slab:'held'` attach")} ${sl(cvt, '  _applyHeldResume(msg) {', '  /** The server cut this socket for this session')} ${sl(cvt, '  _hideTyping() {', '  /**\n   * Stop ticking and repaint')} }`)(T, DOC, clock.setTimeout, { now: clock.now }, () => false, 0, () => ({}), () => null);   // askedAgain: who asked is test-asks-by-itself's; _onLiveOp: what the view's handler hands each live record to (r15787)
    const reView = (b, clock, cvt = CVT) => { const RV = RVT(cvt, clock); const v = Object.assign(new RV(), { sessionId: 'sess-1', _chatInput: b, app: null, _readOnly: false, _disposed: false, _suspended: false, _attachHold: null, _hasConnected: true,
        _serverOpSeq: 5, _lastSeq: 5, _seqEpoch: 'e1', _normEpoch: 'e1', _seqPoisoned: false, _resetPending: false,
        ws: { frames: [], hs: [], send(f) { this.frames.push(f); }, onGlobal(h) { this.hs.push(h); }, offGlobal(h) { this.hs = this.hs.filter((x) => x !== h); }, reopenedIds: () => new Set(), attachesInFlight: () => 0 },
        _connNotice: { down() { }, up() { }, answered() { } }, _attachSlabHint() { return 'text'; }, _trace() { }, _clearAttachHold() { }, _applyLiveMeta() { }, _floorSet() { }, applyStatus() { }, _onOp() { }, _onServerStreamLabel() { }, _freezeCollab() { },
        _reattachCatchUp() { }, _armViewReset() { }, _fullViewReset() { }, _giveActionsBack() { }, _giveRefusedBack: V.prototype._giveRefusedBack, _sayRefusedSend: V.prototype._sayRefusedSend });
      SHT(cvt)({ classList: { toggle() { } } }).call(v); return v; };
    // the hub's answer to the view's own attach frame (the real noteTaken / takenAnswerOf over the ids THAT frame named), as the socket hands it
    const reply = (v, took) => { const frame = v.ws.frames[v.ws.frames.length - 1]; const hubS = {}; SB.takenAnswerOf(hubS, undefined, T0 - 600000); if (took) SB.noteTaken(hubS, DW_ID, T0 - 4000);
      const msg = { type: 'attached', sessionId: 'sess-1', attachId: frame.attachId, slab: 'held', replay: [], queue: [], opSeq: 6, normEpoch: 'e1', isStreaming: false, ...SB.takenAnswerOf(hubS, frame.awaiting, T0) };
      v._lastAttachedAt = Date.now(); for (const h of v.ws.hs.slice()) h(msg); };
    // M1: THE WAIT's LINE STANDS WHILE THE WAIT STANDS — the drop driven through the view's OWN handler (it tells the composer, then hides
    // the typing line on its next line); the composer's real hideTyping and line; then what clears other lines (the goal's _clearPending,
    // the view's _hideTyping again); gone only at the wait's end. RED (the unit's hideTyping): the line wiped at the drop
    const m1 = (src) => { let v = null; const s = waitBox({ src, drop: (b, clock) => { v = reView(b, clock); v._stateHandler(false); } });
      const afterHandler = s.atDrop.line && !s.b._streamStatus.hidden;
      s.b._clearPending(); v._hideTyping(); const afterClears = s.b._streamStatus.innerHTML.includes(WAIT_WORDS) && !s.b._streamStatus.hidden;
      s.b.dropDoubt(); return { afterHandler, afterClears, atEnd: s.b._streamStatus.innerHTML.includes(WAIT_WORDS) }; };
    const m1ok = m1(CIT), m1red = m1(anchored(CIT, "    this._drawWordWait?.();   // 主开发 r11684 M1: a wait's line stands while the wait stands (the view's drop handler clears this line right after the drop)\n", '', "the unit's hideTyping"));
    ok(J(m1ok) === J({ afterHandler: true, afterClears: true, atEnd: false }), `§9 r11684 M1: after the page's own drop handler has run the wait's line is on the screen («${WAIT_WORDS}»); the goal's clear and the view's hide leave it; it goes at the wait's end (${J(m1ok)})`);
    ok(m1red.afterHandler === false, `RED (the unit's hideTyping): the view's handler wipes the line it was just told to draw — for the wait nothing says the words wait (${J(m1red)})`);
    // M2: WHILE A WAIT STANDS THE STORE HOLDS THE WAITING WORDS, whatever the person types — the typing made through the box's real input
    // event (the composer's own listener, its 300 ms autosave and the module's one draft writer, lifted) — and no end puts them nowhere
    const typeIn = (sx, text) => { sx.b._textarea.value = text; sx.b._textarea.dispatchEvent(new Event('input', { bubbles: true })); sx.clock.advance(300); };
    const m2 = (src, end) => { const sx = waitBox({ src, wire: true }); typeIn(sx, 'my typing'); const stored = sx.store.get('sess-w') || null; said.length = 0; end(sx);
      const atEnd = { box: sx.b._textarea.value, store: sx.store.get('sess-w') || null, said: said.map((x) => x[0]) }; typeIn(sx, sx.b._textarea.value + '!');
      return { stored, atEnd, box: sx.b._textarea.value, store: sx.store.get('sess-w') || null }; };
    const NOT_WRAPPED = (text) => anchored(text, "const saveDraft = (kind, id, value) => storeDraft(kind, id, kind === 'chat' ? keepWaiting(id, value) : value);", 'const saveDraft = (kind, id, value) => storeDraft(kind, id, value);', 'the store writes the box alone');
    const reload = m2(CIT, () => { }), reloadRed = m2(NOT_WRAPPED(CIT), () => { });
    ok(reload.stored === 'W words\n\nmy typing', `§9 r11684 M2 (a): typed while it waits, through the box's own input event — what the store keeps (the value a reload loads) holds BOTH: the waiting words in front of the typing (${J(reload.stored)})`);
    ok(reloadRed.stored === 'my typing', `RED (the store writes the box alone): the typing overwrote the only copy — a reload loads the typing alone (${J(reloadRed.stored)})`);
    const mute = m2(CIT, (sx) => sx.b.dropDoubt()), muteRed = m2(anchored(CIT, "    const front = atWaitEnd && !!text && !!this._textarea && (!!this._textarea.value.trim() || !!this._editingQueueId || !!this._pendingEdit);", '    const front = false;', 'the box left alone at the end'), (sx) => sx.b.dropDoubt());
    ok(mute.atEnd.box === 'W words\n\nmy typing' && mute.atEnd.store === 'W words\n\nmy typing' && mute.atEnd.said.length === 1 && /in front of what you typed since/.test(mute.atEnd.said[0]) && mute.store === 'W words\n\nmy typing!',
      `§9 r11684 M2 (b): the hub cannot say — the words land IN FRONT of what was typed, said once; box and store hold both, and the next keystroke keeps them (${J(mute)})`);
    ok(!/W words/.test(muteRed.box) && !/W words/.test(muteRed.store), `RED (the box left alone at the end): the next keystroke and the waiting words are nowhere — box ${J(muteRed.box)}, store ${J(muteRed.store)}`);
    const took = m2(CIT, (sx) => resume(sx.b, { took: true })), tookRed = m2(anchored(CIT, "      if (head && typeof stored === 'string' && stored.startsWith(head)) saveDraft('chat', this._sessionId, stored.slice(head.length));\n      else this._clearSentPin(w.pending);", '      this._clearSentPin(w.pending);', 'the pin alone at a take'), (sx) => resume(sx.b, { took: true }));
    ok(J(took.atEnd) === J({ box: 'my typing', store: 'my typing', said: [] }), `§9 r11684 M2 (c): TAKEN — exactly the waiting words leave the store, the typing stays in box and store, nothing said (${J(took.atEnd)})`);
    ok(tookRed.atEnd.store === 'W words\n\nmy typing', `RED (the pin alone at a take): the store keeps the taken words in front of the typing — a reload shows them, one press sends twice (${J(tookRed.atEnd)})`);
    // M3: THE BOUND COUNTS ONLY WHILE THE SOCKET IS REALLY DEAD — the drop and the reconnect driven through the view's own handler and its
    // reconnect road. (1) an attach in flight longer than what was left of the bound gives nothing back, and its TAKEN answer clears the
    // pin; (2) an attach that never answers ends the wait at the re-attach's own bound — its 30 s safety — by today's road
    const m3 = (cvt, { took = null, dead = 25000, inFlight = 20000, after = 60000 } = {}) => { let v = null; const sx = waitBox({ drop: (b, clock) => { v = reView(b, clock, cvt); v._stateHandler(false); } });
      sx.clock.advance(dead); v._stateHandler(true); const asked = v.ws.frames.length;
      sx.clock.advance(inFlight); const during = { box: sx.b._textarea.value, waiting: !!sx.b._wordWait, said: said.length };
      if (took !== null) reply(v, took); sx.clock.advance(after);
      return { asked, during, box: sx.b._textarea.value, waiting: !!sx.b._wordWait, said: said.map((x) => x[0]), store: sx.store.get('sess-w') || null }; };
    const TODAYS_REASON = anchored(CVT, "    if (keepDisabled && this._chatInput) this._chatInput.setDisconnected(true, this._attachHold ? 'attaching' : 'reattach');", "    if (keepDisabled && this._chatInput) this._chatInput.setDisconnected(true, this._attachHold ? 'attaching' : null);", "today's re-attach reason");
    const inFlight = m3(CVT, { took: true }), inFlightRed = m3(TODAYS_REASON, { took: true });
    ok(J(inFlight) === J({ asked: 1, during: { box: '', waiting: true, said: 0 }, box: '', waiting: false, said: [], store: null }),
      `§9 r11684 M3 (1): 25 s dead, then the socket up and the view's re-attach in flight 20 s (5 s were left of the bound): nothing back; its answer says TAKEN — the pin cleared, nothing back, nothing said (${J(inFlight)})`);
    ok(inFlightRed.during.box === 'W words' && inFlightRed.box === 'W words', `RED (today's re-attach reason: the socket up read as dead): the words came back 5 s into the attach, and its answer then said the hub took them — one press sends twice (${J(inFlightRed)})`);
    const SAFETY_END = "      if (gen === this._reattachGen && !this._disconnected && !this._disposed && (this._lastAttachedAt || 0) < reattachAt) this._chatInput?.endWordWait?.();\n";
    const never = m3(CVT, { dead: 5000, inFlight: 29900, after: 100 }), neverRed = m3(anchored(CVT, SAFETY_END, '', 'no end at the safety'), { dead: 5000, inFlight: 29900, after: 150000 });
    ok(never.during.waiting && never.during.box === '' && !never.waiting && never.box === 'W words' && never.said.length === 1 && /the text was restored to the input/.test(never.said[0]),
      `§9 r11684 M3 (2): an attach that never answers — still waiting 29.9 s into it; at the re-attach's own bound (its 30 s safety, the call before Send is given back) today's road, once (${J(never)})`);
    ok(neverRed.waiting === true && neverRed.box === '', `RED (no end at the safety): a wait whose socket is up and whose attach never answers has no end at all — still waiting three minutes on (${J(neverRed)})`);
    // M4: THE 30 s ARE SECONDS THE PAGE WAS AWAKE AND VISIBLE with a dead socket — by seams: the clock, the page's visible state.
    // 25 s dead; then hidden a minute (or the page asleep a minute, visible: its timer fires late, at the wake); 6 s after the wake the
    // socket is back and the hub took the send: nothing back
    const visDoc = () => { const ls = new Map(); return { activeElement: null, visibilityState: 'visible', addEventListener(type, fn) { if (!ls.has(type)) ls.set(type, []); ls.get(type).push(fn); },
      removeEventListener(type, fn) { ls.set(type, (ls.get(type) || []).filter((x) => x !== fn)); }, fire(type) { for (const fn of (ls.get(type) || []).slice()) fn({ type }); }, count: () => [...ls.values()].reduce((n, a) => n + a.length, 0) }; };
    const m4 = (src, how) => { const doc = visDoc(); const sx = waitBox({ src, doc }); const c = sx.clock; c.advance(25000);
      if (how === 'hidden') { doc.visibilityState = 'hidden'; doc.fire('visibilitychange'); c.advance(60000); doc.visibilityState = 'visible'; doc.fire('visibilitychange'); }
      else { c.t += 60000; const due = c.q.filter((e) => e.at <= c.t); c.q = c.q.filter((e) => e.at > c.t); for (const e of due) e.fn(); }   // asleep: no timer ran; at the wake the due one fires late
      c.advance(6000); const at6 = { box: sx.b._textarea.value, waiting: !!sx.b._wordWait };
      sx.b.setDisconnected(false); resume(sx.b, { took: true });
      return { at6, box: sx.b._textarea.value, said: said.length, listeners: doc.count() }; };
    const M4_OK = J({ at6: { box: '', waiting: true }, box: '', said: 0, listeners: 0 });
    const hid = m4(CIT, 'hidden'), slept = m4(CIT, 'slept');
    ok(J(hid) === M4_OK && J(slept) === M4_OK, `§9 r11684 M4: a minute hidden, or a minute asleep with the page visible, is not counted, and the wake gives the socket its chance — 6 s after it the socket is back, the hub took the send: nothing back; no listener left (${J({ hid, slept })})`);
    const hidRed = m4(anchored(CIT, "const pageAsleep = () => typeof document !== 'undefined' && !!document && document.visibilityState === 'hidden';", 'const pageAsleep = () => false;', 'hidden time counted'), 'hidden');
    const graceRed = m4(anchored(CIT, '    if (!pageAsleep() && !w.timer) w.left = Math.max(w.left, WAKE_GRACE_MS);\n', '', 'no wake grace'), 'hidden');
    const lateRed = m4(anchored(CIT, '    if (Math.max(monoNow() - w.since, Date.now() - w.wall) - w.left > LATE_MS || pageAsleep()) {', '    if (pageAsleep()) {', 'a late timer obeyed'), 'slept');
    ok(hidRed.box === 'W words' && graceRed.box === 'W words' && graceRed.at6.box === 'W words' && lateRed.box === 'W words' && lateRed.at6.box === 'W words',
      `RED (hidden time counted; no wake grace; a late timer obeyed): the words came back while hidden, 5 s after the wake, at the wake — before the socket's chance, and the hub had taken the send (${J({ hidRed, graceRed, lateRed })})`);
    // S1: A CLOSED WINDOW ENDS ITS WAIT — the composer's own dispose (lifted), the person typing up to the close through the box's input
    // event: no timer left, nothing written into the box, nothing said, no listener; the store keeps the words (the autosave still pending
    // written with them in front). RED (a dispose that leaves the wait): the bound fires into a box that is gone, said
    const s1 = (src) => { const doc = visDoc(); const sx = waitBox({ src, doc, wire: true }); sx.b._textarea.value = 'half'; sx.b._textarea.dispatchEvent(new Event('input', { bubbles: true }));
      sx.b.dispose(); sx.clock.advance(120000);
      return { box: sx.b._textarea.value, said: said.length, store: sx.store.get('sess-w') || null, timers: sx.clock.q.length, listeners: doc.count(), waiting: !!sx.b._wordWait }; };
    const s1ok = s1(CIT), s1red = s1(anchored(CIT, '    if (ww) { if (this._draftTimer) {', '    if (false) { if (this._draftTimer) {', 'a dispose that leaves the wait'));
    ok(J(s1ok) === J({ box: 'half', said: 0, store: 'W words\n\nhalf', timers: 0, listeners: 0, waiting: false }), `§9 r11684 S1: a closed window ends its wait — no timer, nothing written into the box, no toast, no listener; the store keeps the words in front of what was typed (${J(s1ok)})`);
    ok(s1red.said === 1 && s1red.box === 'W words\n\nhalf', `RED (a dispose that leaves the wait): thirty seconds on the bound writes the words into a box that is gone, and says so (${J(s1red)})`);
    // S4: TWO WAITS — an older standing wait sent down today's road by a newer drop (through the page it forms only when Send is live while
    // a wait stands: an older re-attach's safety giving the composer back under a newer cycle). The older: once, in the box, said; the
    // newer waits, its line drawn, and the store keeps it in front of the older's words
    const ID2 = `${T0 - 1000}-mnext`;
    const s4 = (() => { const sx = waitBox(); sx.b.setDisconnected(false); sx.b._sentAwaiting.set(ID2, { text: 'N words', attachments: [] }); sx.b._pendingSend = { text: 'N words', storeBefore: null, msgId: ID2 }; said.length = 0;
      sx.b.setDisconnected(true); return { box: sx.b._textarea.value, said: said.map((x) => x[0]), waitingFor: sx.b._wordWait ? sx.b._wordWait.id : null, line: sx.b._streamStatus.innerHTML.includes(WAIT_WORDS), store: sx.store.get('sess-w') || null }; })();
    ok(s4.box === 'W words' && s4.said.length === 1 && /the text was restored to the input/.test(s4.said[0]) && s4.waitingFor === ID2 && s4.line && s4.store === 'N words\n\nW words',
      `§9 r11684 S4: two waits — the older takes today's road at the newer drop, once, said; the newer waits under its line, the store keeping it in front of the older's words (${J(s4)})`);
    // ── 主开发 r11782 (the dead-socket follow's SHORT round): THE WRAPPED WRITER IS IDEMPOTENT; THE WAIT's START WRITES WHATEVER THE BOX HOLDS ──
    // THE MUST: a send waits on a dead socket, the box empty; an in-chat action is pressed (sendText — the context card's compact press) and
    // refused (_send answers false while the socket is dead); its refused branch writes back what it LOADED from the store. Then the resume
    // says taken. The store: the words ONCE while the wait stands (a reload shows them once), EMPTY after the take. RED (the unit's wrapper):
    // twice, and after the take the message the hub took stays as the stored draft — a reload, a window, a client: one press sends it twice
    const IDEMP = "const keepWaiting = (id, value) => { const w = WAITING_WORDS.get(id); if (!w) return value; const v = typeof value === 'string' ? value : ''; if (v === w || v.startsWith(w + PUTBACK_SEP)) return v; return v.trim() ? w + PUTBACK_SEP + v : w; };";
    const UNIT_WRAP = "const keepWaiting = (id, value) => { const w = WAITING_WORDS.get(id); if (!w) return value; const v = typeof value === 'string' ? value : ''; return v.trim() ? w + PUTBACK_SEP + v : w; };";
    const refusedThenTaken = (src) => { const sx = waitBox({ src, wire: true }); sx.b._send = () => false;   // the dead socket's refusal: _send answers false while disconnected
      const answer = sx.b.sendText('/compact'); const reload = sx.store.get('sess-w') || null;
      resume(sx.b, { took: true }); return { answer, reload, store: sx.store.get('sess-w') || null, box: sx.b._textarea.value }; };
    const RT = refusedThenTaken(CIT), RTred = refusedThenTaken(anchored(CIT, IDEMP, UNIT_WRAP, "the unit's wrapper"));
    ok(J(RT) === J({ answer: false, reload: 'W words', store: null, box: '' }), `§9 r11782 THE MUST: an in-chat action refused during a wait writes back what the store holds — it changes nothing (a reload shows the words once); the take then leaves the store EMPTY (${J(RT)})`);
    ok(RTred.reload === 'W words\n\nW words' && RTred.store === 'W words', `RED (the unit's wrapper): the words stored twice, and after the take the message the hub took stays as the stored draft (${J(RTred)})`);
    // (1) THE WAIT's START WRITES THE WORDS WHATEVER THE BOX HOLDS: an autosave of the blank box had wiped the pin before the drop — while the
    //     wait stands the store holds the words (a reload shows them). RED (the unit's skip of a blank box): the store holds nothing
    const START_W = "      if (loadDraft('chat', this._sessionId) !== keepWaiting(this._sessionId, now)) saveDraft('chat', this._sessionId, now);";
    const wiped = (src) => waitBox({ src, drop: (b, c, st) => { st.delete('sess-w'); b.setDisconnected(true); } }).atDrop.store;
    const W1s = wiped(CIT), W1red = wiped(anchored(CIT, START_W, "      if (now.trim()) saveDraft('chat', this._sessionId, now);", "the unit's skip of a blank box"));
    ok(W1s === 'W words' && W1red === null, `§9 r11782 (1): the pin wiped by a blank box's autosave before the drop — the wait's start writes the words (${J(W1s)}). RED (a blank box skipped): the store holds nothing while the wait stands (${J(W1red)})`);
    // ── B-574d «big message» (主开发 r15279 (3)): A SEND THE HUB HELD WHEN IT ENDED COMES BACK — never a silent loss ──
    // THE SCENE: the hub's real words (src/server/session-broadcast.js sendHeld / sendHeldEnds over a stand-in socket) through the view's own
    // handler (lifted), into the composer above; the drop and the reconnect by the view's own road (reView); the answer = the real
    // takenAnswerOf of a hub that never heard of the send (a restarted one: a new epoch) or of the same one. The conversation runs a turn: a
    // record of it arrives after the hub's word, before the drop — the frame that, for any other send, proves it went
    { const HT = (cvt) => new Function('sessionId', `return function () { ${sl(cvt, '    // Listen for normalized message ops from server', "      } else if (msg.type === 'streaming-label' && msg.sessionId === sessionId) {")} } }; }`)('sess-1');
      const CDT = (src) => new Function(`return class { ${sl(src, '  confirmDelivery() {', "  /** The delivery's clear of THIS send's draft pin")} }`)().prototype.confirmDelivery;
      const NM5 = require('module'), SBT5 = read('src/server/session-broadcast.js');
      const compileSB5 = (src) => { const filename = path.join(REPO, 'src/server/session-broadcast.js'); const m = new NM5(filename, null); m.filename = filename; m.paths = NM5._nodeModulePaths(path.dirname(filename)); m._compile(src, filename); return m.exports; };
      const IDN = `${T0 - 4000}-mnext`;
      // (`drawn`: the hub's own order when it went — its record first, drawn inside the send, then the word that its wait ended; `late`: that
      // word on the new socket, before its attach is answered; `missed`: it went while the page had no socket, the word lost; `again`: a second
      // drop, answered by a restarted hub that never heard of the message; `whole`: the view asks for no resume)
      const heldScene = ({ src = CIT, cvt = CVT, H = SB, behind = false, early = false, went = false, drawn = false, late = false, missed = false, again = false, whole = false, hub = 'new', slab = [], queue = [], after = null } = {}) => {
        const hubS = { clients: new Map() }, wire = [], page = { readyState: 1, send: (x) => wire.push(JSON.parse(x)) }; let v = null; H.takenAnswerOf(hubS, undefined, T0 - 600000);
        const land = () => { for (const f of wire.splice(0)) v._handler(f); }, turn = () => v._handler({ type: 'msg', op: 'edit', sessionId: 'sess-1', id: 'a1', seq: 9 });
        const sx = waitBox({ src, drop: (b, clock, store) => { b.confirmDelivery = CDT(src); v = reView(b, clock, cvt); HT(cvt).call(v);
          if (early) turn();   // a frame that was on its way when the send left
          H.sendHeld(hubS, page, 'sess-1', DW_ID); land();
          if (behind) { b._sentAwaiting.set(IDN, { text: 'N words', attachments: [] }); b._pendingSend = { text: 'N words', storeBefore: null, msgId: IDN }; store.set('sess-w', 'N words'); H.sendHeld(hubS, page, 'sess-1', IDN); land(); }
          turn(); if (drawn) v._handler({ type: 'msg', op: 'create', sessionId: 'sess-1', id: 'u1', seq: 10, message: { id: 'u1', role: 'user', webuiMsgId: DW_ID } });
          if (went) { H.sendHeldEnds(hubS, page, 'sess-1', DW_ID, { ok: true }); land(); }
          v._stateHandler(false); } });
        const answer = (kind) => { const frame = v.ws.frames[v.ws.frames.length - 1], from = kind === 'new' ? {} : hubS;   // 'same': the ring held every frame (a resume) · 'rebuilt': the same hub, no resume · 'new': a restarted one
          const ans = { type: 'attached', sessionId: 'sess-1', attachId: frame.attachId, isStreaming: false, opSeq: 6, ...(kind === 'new' ? { normEpoch: 'e2', messages: slab, queue } : kind === 'rebuilt' ? { normEpoch: 'e1', messages: slab, queue } : { normEpoch: 'e1', slab: 'held', replay: [], queue }), ...H.takenAnswerOf(from, frame.awaiting, T0) };
          v._lastAttachedAt = Date.now(); for (const h of v.ws.hs.slice()) h(ans); };
        if (missed) { page.readyState = 3; H.sendHeldEnds(hubS, page, 'sess-1', DW_ID, { ok: true }); }
        if (whole) v._seqPoisoned = true;
        v._stateHandler(true);
        if (late) { page.readyState = 3; hubS.clients.set({ readyState: 1, send: (x) => wire.push(JSON.parse(x)) }, {}); H.sendHeldEnds(hubS, page, 'sess-1', DW_ID, { ok: true }); land(); }
        answer(hub);
        const see = () => ({ box: sx.b._textarea.value, tray: tray(sx.b), said: said.map((x) => x[0]), store: sx.store.get('sess-w') || null, waiting: !!sx.b._wordWait });
        const out = { atDrop: { line: sx.atDrop.line, store: sx.atDrop.store }, ...see() };
        if (again) { v._stateHandler(false); v._stateHandler(true); answer('new'); out.again = see(); }
        if (after) { const fresh2 = { readyState: 1, send: (x) => wire.push(JSON.parse(x)) }; hubS.clients.set(page, {}); hubS.clients.set(fresh2, {}); H.sendHeldEnds(hubS, page, 'sess-1', DW_ID, after); for (const f of wire.splice(0)) v._giveRefusedBack(f); out.after = see(); }
        return out; };
      const MAYBE = 'Connection lost — your message may not have been sent; the text was restored to the input';
      const one = heldScene();
      ok(J(one) === J({ atDrop: { line: true, store: 'W words' }, box: 'W words', tray: 'PW', said: [MAYBE], store: 'W words', waiting: false }),
        `§9 r15279 (3)(b): THE HUB ENDED while the message's file was landing, the conversation in a turn — until then the draft keeps the words though the turn's records arrive, at the drop the composer says it waits, and at the restarted hub's answer the words AND the picture are back, once: «${MAYBE}» (${J(one)})`);
      const PROOF = "    if (this._sentAwaiting && this._sentAwaiting.get(pending.msgId)?.waits) return;";
      const oneRed = heldScene({ src: anchored(CIT, PROOF, '    ', 'any frame proves a held send') });
      ok(oneRed.atDrop.line === false && oneRed.atDrop.store === null, `RED (any frame proves a send, as for one that is not held): the turn's next record clears the draft — a page reloaded before the drop shows nothing, and the drop says nothing (${J(oneRed.atDrop)})`);
      const early = heldScene({ early: true }), earlyRed = heldScene({ early: true, src: anchored(CIT, "    if (!this._pendingSend && p.text && !p.action && !loadDraft('chat', this._sessionId)) {", '    if (false) {', 'not pinned again') });
      ok(J(early) === J(one) && earlyRed.atDrop.store === null, `§9 r15279 (3)(b): a record that was on its way when the message left had cleared the draft — the hub's word pins it again; RED (not pinned again): the draft holds nothing while the hub holds the message (${J({ early: early.atDrop, red: earlyRed.atDrop })})`);
      const JUDGE_HELD = "      if (epochChanged || this._resetPending || msg.slab !== 'held' || !Array.isArray(msg.replay)) this._giveHeldBack?.(msg);\n";
      const two = heldScene({ behind: true }), twoRed = heldScene({ behind: true, cvt: anchored(CVT, JUDGE_HELD, '', 'the held sends not judged') });
      ok(two.box === 'W words\n\nN words' && two.tray === 'PW' && two.said.length === 2 && two.said.every((x) => /may not have been sent/.test(x)), `§9 r15279 (3)(b): …and the message that waited BEHIND it: both back, in the order they were sent, the picture too (${J(two)})`);
      ok(!/W words/.test(twoRed.box) && twoRed.tray === '-' && twoRed.box === 'N words', `RED (the held sends not judged — a restarted hub's answer drops the doubt): the big message and its picture are nowhere, nothing says so (${J(twoRed)})`);
      const wentKnown = heldScene({ went: true }), wentDrawn = heldScene({ slab: [{ id: 'u1', role: 'user', webuiMsgId: DW_ID }] }), wentQueued = heldScene({ queue: [{ msgId: DW_ID, text: 'W words' }] });
      ok([wentKnown, wentDrawn, wentQueued].every((x) => x.box === '' && x.tray === '-' && x.said.length === 0 && x.store === null && !x.waiting),
        `§9 r15279 (3)(b): a message that WENT is never given back by it — the hub's second word came; or it was lost, and the restarted hub's own history draws the message, or its agent's queue holds it (${J({ wentKnown, wentDrawn, wentQueued })})`);
      const drawnRed = heldScene({ slab: [{ id: 'u1', role: 'user', webuiMsgId: DW_ID }], src: anchored(CIT, '      if (drawn.has(id)) this.sentLanded(id);\n      else if (queued', '      if (queued', 'the history not read') });
      ok(drawnRed.box === 'W words', `RED (the history not read): a message that stands in the conversation is back in the box too — one press sends it twice (${J(drawnRed)})`);
      // THE SAME HUB, ANOTHER SOCKET: the page's link dropped while the file lands — the message goes, or is refused, a moment later
      const NOT_STORED = { ok: false, code: 'not_stored', error: 'the storage did not take it' };
      const same = heldScene({ hub: 'same', after: NOT_STORED });
      ok(same.box === '' && same.said.length === 0 && same.tray === '-' && same.after.box === 'W words' && same.after.tray === 'PW' && same.after.said.length === 1 && /did not take it\. Your message was not sent; it is back in the box\./.test(same.after.said[0]),
        `§9 r15279 (3)(a): the link dropped while the file lands, the hub alive — the page that comes back is told that the hub has it (nothing back, nothing said); refused at last, it is told so on its NEW socket, by the message's id, with the reason, words and picture back (${J(same)})`);
      const sameRed = heldScene({ hub: 'same', H: compileSB5(anchored(SBT5, '  noteTaken(session, msgId);\n  const s = session._takenSends;', '  const s = session._takenSends;', 'a held send not in the taken set')) });
      ok(sameRed.box === 'W words', `RED (a held send not in the taken set): the page is told «not taken» of a message that goes a moment later — one press sends it twice (${J(sameRed)})`);
      const deafRed = heldScene({ hub: 'same', after: NOT_STORED, H: compileSB5(anchored(SBT5, '  const others = session.clients ? [...session.clients.keys()].filter((c) => c !== ws) : [];', '  const others = [];', "only the send's own socket told")) });
      ok(deafRed.after.box === '' && deafRed.after.said.length === 0, `RED (only the send's own socket told): the refusal goes to a socket that is gone — the message is lost and nothing says so (${J(deafRed.after)})`);
      // IT WENT, AND THE LINK DROPS IN THAT MOMENT: the hub draws a message inside its send, so its record comes BEFORE the word that its wait
      // ended — the record is the proof, whatever comes of the word. RED: the draft stays armed, the drop gives back words that went
      const PROVEN = '    if (msgId && this._pendingSend && this._pendingSend.msgId === msgId) this.confirmDelivery();\n', NOTHING = { box: '', tray: '-', said: [], store: null, waiting: false };
      const quiet = (x) => J({ box: x.box, tray: x.tray, said: x.said, store: x.store, waiting: x.waiting }) === J(NOTHING);
      const drawn1 = [heldScene({ drawn: true, went: true }), heldScene({ drawn: true, went: true, hub: 'same' }), heldScene({ drawn: true, hub: 'same' })];
      ok(drawn1.every((x) => quiet(x) && x.atDrop.line === false && x.atDrop.store === null), `§9 «big message»: a held message that WENT, then the link drops at once — its own record had proved it: nothing waits, nothing comes back, the draft is empty, whether the word of its end came or was lost (${J(drawn1)})`);
      const drawn1Red = heldScene({ drawn: true, went: true, src: anchored(CIT, PROVEN, '', 'the record proves nothing of a held send') });
      ok(drawn1Red.box === 'W words' && drawn1Red.said.length === 1, `RED (the record proves nothing of a held send): the words of a message that stands in the conversation are back in the box — one press sends it twice (${J(drawn1Red)})`);
      // THE WORD OF ITS END COMES FIRST: the page is back on a new socket, the hub tells that socket that the message went before it answers the
      // attach. RED: the composer waits on, and an answer that is no resume gives the words back
      const late1 = [heldScene({ late: true, hub: 'rebuilt' }), heldScene({ late: true, hub: 'same' })];
      ok(late1.every((x) => quiet(x) && x.atDrop.line === true), `§9 «big message»: the word that it went reaches the page's new socket BEFORE that socket's attach is answered — the composer's wait ends there, nothing comes back (${J(late1)})`);
      const lateRed = heldScene({ late: true, hub: 'rebuilt', src: anchored(CIT, " this._wordWaitEnds('taken', msgId); return; }", ' return; }', 'the end leaves the wait standing') });
      ok(lateRed.box === 'W words', `RED (the end leaves the composer's wait standing): the rebuilt view's answer gives back the words of a message that went (${J(lateRed)})`);
      // TAKEN IS NOT GONE: the same hub answers which of the taken it still HOLDS. Held: the draft keeps the words (a reload shows them), and a
      // hub that ends after all gives message and picture back. Went while the page was away, the word lost: never given back later
      const STILL_R = "    if (named) ci.sendsStillHeld?.(msg.taken, msg.waiting);", STILL_B = "    if (!refused) ci.sendsStillHeld?.(msg.taken, msg.waiting);";
      for (const [hub, line] of [['same', STILL_R], ['rebuilt', STILL_B]]) {
        const red = anchored(CVT, line, '', `what is held still not read (${hub})`);
        const kept = heldScene({ hub, again: true }), keptRed = heldScene({ hub, cvt: red });
        ok(kept.box === '' && kept.said.length === 0 && kept.store === 'W words' && !kept.waiting && kept.again.box === 'W words' && kept.again.tray === 'PW' && J(kept.again.said) === J([MAYBE]), `§9 «big message» (${hub}): back on the hub that still holds the message — nothing back, the draft keeps the words; that hub ends too: words and picture back, once (${J(kept)})`);
        ok(keptRed.store === null, `RED (${hub}: what is held still not read): the draft is cleared while the message is in the hub's hands alone — a page reloaded now shows nothing of it (${J(keptRed)})`);
        const gone = heldScene({ hub, missed: true, again: true }), goneRed = heldScene({ hub, missed: true, again: true, cvt: red });
        ok(quiet(gone) && quiet(gone.again), `§9 «big message» (${hub}): it went while the page had no link and that word was lost — the answer says it is held no more; the next restarted hub gives nothing back (${J(gone)})`);
        ok(goneRed.again.box === 'W words', `RED (${hub}: what is held still not read): the next restarted hub gives back a message that went — one press sends it twice (${J(goneRed)})`);
      }
      // …and a view that asks for NO RESUME (an op it could not draw: it wants its whole picture again) names a held send all the same
      { const NAMES = "    if (attachFrame.sinceSeq == null && this._chatInput?.holdsSends?.()) this._nameDoubt(attachFrame, attachId);   // B-574d: a held send too\n";
        const bare = heldScene({ hub: 'rebuilt', whole: true, again: true }), bareRed = heldScene({ hub: 'rebuilt', whole: true, cvt: anchored(CVT, NAMES, '', 'a held send not named') });
        ok(bare.box === '' && bare.said.length === 0 && bare.store === 'W words' && !bare.waiting && bare.again.box === 'W words' && J(bare.again.said) === J([MAYBE]), `§9 «big message» (round 438): back with no resume asked — the attach names the held send, the hub answers that it holds it: nothing back, the draft keeps the words; that hub ends too: back, once (${J(bare)})`);
        ok(bareRed.box === 'W words', `RED (a held send not named by such an attach): nobody can say, the words of a message that goes a moment later are back in the box — one press sends it twice (${J(bareRed)})`); }
      // a refused attach (the conversation is gone from the hub): the view's error road gives the held ones back first — and a press holds nothing
      { const sx = waitBox({ drop: (b) => { b._sentAwaiting.get(DW_ID).waits = true; b._sentAwaiting.set(IDN, { text: '', attachments: [], action: true, waits: true }); b.setDisconnected(true); } }), v = reView(sx.b, sx.clock); v._giveHeldBack({ type: 'error' }, true);
        ok(sx.b._textarea.value === 'W words' && tray(sx.b) === 'PW' && said.length === 1 && /    this\._giveHeldBack\?\.\(msg, true\);[^\n]*\n    this\._chatInput\?\.endWordWait\?\.\(\);/.test(CVT),
          '§9 r15279 (3)(b): an attach refused because the conversation is gone gives the held message back the same way, before the window turns read-only; a held press (Compact now) carries nothing of the person\'s', J({ box: sx.b._textarea.value, said })); }
    }
    // THE EDIT CANCELLED after a stash: the refused words come back into the box with the person's draft (the edit's own cancel, lifted)
    const cancelLaw = (text) => { const C2 = new Function('saveDraft', 'landDraftPrepend', 'PUTBACK_SEP', 'document', 't', 'showToast', `return class { ${sl(text, '  putBack(text) {', '  setDisconnected(disconnected) {')} ${sl(text, '  _cancelQueueEdit({ silent = false, keepPics = false } = {}) {', '  /** Move a row one place by KEYBOARD')} }`)(() => { }, QPB.landDraftPrepend, QPB.PUTBACK_SEP, DOC, T, () => { });
      const b = fresh(C2, 'the queued text'); b._editingQueueId = 'q-1'; b._editDraftBefore = 'my draft'; b._renderQueue = () => { }; b._textarea.focus = () => { };
      b._sentAwaiting.set('mE2', { text: 'E2 words', attachments: [{ base64: 'Q1' }] }); b.refusedSend('mE2'); b._cancelQueueEdit();
      return [b._textarea.value, b._attachments.map((a) => a.base64).join()].join('|'); };
    ok(cancelLaw(CIT) === 'E2 words\n\nmy draft|Q1', '§9 r6573 (5): an open edit CANCELLED after a stashed refusal — the refused words come back into the box in front of the person\'s draft, its picture into the tray', cancelLaw(CIT));
    ok(cancelLaw(anchored(CIT, '    if (this._editDraftBefore !== null) { this._textarea.value = this._editDraftBefore; this._autoSize?.(); }\n', '', 'a cancel that hands no draft back')).startsWith('the queued text|'), 'RED CONTROL: a cancel that hands no draft back loses the refused words');
    // THE THREE FIRST-WORDS LINES (restored · prefixed · stashed), each its own sentence
    const three = (V2) => { const out = []; for (const [value, editing] of [['', false], ['typing', false], ['q', true]]) { const b = fresh(CI, value); if (editing) { b._editingQueueId = 'q-3'; b._editDraftBefore = ''; } b._sentAwaiting.set('m3', { text: 'w', attachments: [] }); const v = Object.assign(new V2(), { _chatInput: b }); said.length = 0; v._giveRefusedBack({ code: 'input-rejected', msgId: 'm3' }); out.push((said[0] || [''])[0]); } return out; };
    const t3 = three(V);
    ok(t3[0] === 'Your message was not sent; it is back in the box.' && t3[1] === 'Your message was not sent; it is back in the box, in front of what you typed since.' && t3[2] === 'Your message was not sent; it is in your draft, not in the queued message you are editing.', '§9 r6573 (5): the three first-words lines — back in the box · in front of what you typed since · in your draft, not in the queued message — each said where the words went', JSON.stringify(t3));
    const ONEWORD = liftText(anchored(CVT, "put === 'prefixed' ? t('Your message was not sent; it is back in the box, in front of what you typed since.') : t('Your message was not sent; it is in your draft, not in the queued message you are editing.'))", "t('Your message was not sent; it is back in the box.'))", 'one sentence for every landing'), '  _rewindFromMessage(msg) {', '  // Fork a new session from a specific assistant message (the chat fork button).', { backendFeatureCaps: metaCaps, rewindPointOf: door.rewindPointOf, newestSeenOf: door.newestSeenOf, inSaidOrder: door.inSaidOrder, isSummary: door.isSummary, rewindPlanOf: door.rewindPlanOf, rewindAnswerOf: door.rewindAnswerOf, t: T, REWIND_LIFE_MS: door.REWIND_LIFE_MS, POINT_FIELDS: door.POINT_FIELDS, REWIND_REQUEST_PREFIX: door.REWIND_REQUEST_PREFIX, textOf: door.textOf, wordsBack, setTimeout: stubSet, clearTimeout: stubClear, sessionStorage: store, openClock: () => clock.now, PAGE_START: 0, lateFocus: () => true, showToast: (m, o) => said.push([m, o && o.type]), showConfirmDialog: () => Promise.resolve(false), sendRefusedWords: () => '', pressRefusedWords: () => '' });
    const r3 = three(ONEWORD);
    ok(r3[1] === r3[0] && r3[2] === r3[0], 'RED CONTROL: a view with one sentence for every landing tells a person whose words went in front of their typing, or into an edit\'s draft, that they are «back in the box» — the leg above is red on it');
    view._chatInput = box;
  }
  // the guard leg's RED (the release keeps by id since 94d583b39): a landing of ANOTHER message that cleared every kept send loses m42's words
  { const rel = new CI(); rel._textarea = { value: '', dispatchEvent() { } }; rel._attachments = []; rel._renderAttachments = () => { };
    rel._sentAwaiting = new Map([['m42', { text: 'my next ask', attachments: [] }], ['m-other', { text: 'x', attachments: [] }]]);
    rel.sentLanded = function () { this._sentAwaiting.clear(); };
    rel.sentLanded('m-other');
    if (!(rel.refusedSend('m42') === null && rel._textarea.value === '')) bad.push('view:RED CONTROL a landing that clears every kept send still gave m42 back — the guard leg proves nothing'); }
  // A REFUSED ACTION (Compact now) IS SAID AND GIVES ITS BUTTON BACK: its entry keeps EMPTY words (nothing into the box)
  const actionLaw = (entry) => {
    const out = [], cbtn = { disabled: true };
    view._messageList = { querySelectorAll: (sel) => (sel === '.chat-ctx-compact-btn' ? [cbtn] : []) };
    box._textarea.value = ''; box._sentAwaiting = new Map(entry ? [['mC', entry]] : []); said.length = 0;
    const put = box.refusedSend('mC');
    if (put) view._sayRefusedSend(put, 30);
    if (put === 'action') view._giveActionsBack();
    if (put !== 'action' || box._textarea.value !== '' || cbtn.disabled || !said.some((x) => /^A rewind is on its way — nothing was done\. Press it again after the rewind answers \(in 30 s at the latest\)/.test(x[0]))) out.push('view:a-refused-action-is-said-and-gives-its-button-back');   // 主开发 r11325 G3: a press is no «message»
    view._messageList = undefined;
    return out;
  };
  bad.push(...actionLaw({ text: '', attachments: [], action: true }));
  if (!actionLaw(null).includes('view:a-refused-action-is-said-and-gives-its-button-back')) bad.push('view:RED CONTROL the cure\'s deleted action entry left the refusal said (the leg proves nothing)');
  // the tab prunes EVERY session's day-old entries on a write — never this session's, never a fresh one
  store.setItem('vs-rewind:sess-old', JSON.stringify({ 'vsr-o': { msgId: 'x', granularity: 'message', at: Date.now() - 2 * 86400000 } }));
  store.setItem('vs-rewind:sess-new', JSON.stringify({ 'vsr-n': { msgId: 'y', granularity: 'message', at: Date.now() } }));
  view._keepRewind('vsr-prune', { msgId: 'p1', granularity: 'message' });
  if (store.getItem('vs-rewind:sess-old') || !store.getItem('vs-rewind:sess-new') || !JSON.parse(store.getItem('vs-rewind:sess-1') || '{}')['vsr-prune']) bad.push('view:the-tab-prunes-old-entries-only');
  view._keepRewind('vsr-prune', null); store.removeItem('vs-rewind:sess-new');
  box._textarea.value = ''; said.length = 0;
  // while the confirm stands open the door is one in flight: a second door opens no second dialog
  view._yes = 'hold'; view._rewindInFlight = false; said.length = 0; view._rewindFromMessage(person); await tick();
  const qh = reqs[reqs.length - 1]; qh.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qh.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: false }); await tick();
  const nh = reqs.length; view._rewindFromMessage(person); await tick();
  if (said.filter((x) => x[0] === 'confirm').length !== 1 || reqs.length !== nh || !said.some((x) => /already on its way/.test(x[0]))) bad.push('view:one-confirm-at-a-time');
  held && held(false); await tick();
  if (view._rewindInFlight) bad.push('view:a-cancelled-confirm-frees-the-door');
  // a plan that SAYS files roll back carries no caveat (the files===true branch)
  view._yes = false; said.length = 0; view._rewindFromMessage(person); await tick();
  const qy = reqs[reqs.length - 1]; qy.match({ type: 'rewind-result', sessionId: 'sess-1', reqId: qy.msg.reqId, ok: true, dryRun: true, taken: 3, turns: 2, files: true }); await tick();
  const cy = said.find((x) => x[0] === 'confirm');
  if (!cy || /Files on disk/.test(cy[1].message) || !/2 turns\. This cannot be undone, and the agent will no longer remember them\.$/.test(cy[1].message)) bad.push('view:files-roll-back-no-caveat');
  // the button is re-asked on an edit to ANY field a point is judged on — the door's list is what its two readers read
  const cutText = read('src/rewind-cut.js'), readers = cutText.split('function isPersonPrompt(msg) {')[1].split('\n}\n')[0] + cutText.split('const isSummary = (m) => ')[1].split(';')[0].replace(/\bm\./g, 'msg.') + read('src/rewind-door.js').split('function targetIdOf(checkpoints, msg) {')[1].split('\n}\n')[0];
  const readFields = [...new Set([...readers.matchAll(/\bmsg\.([a-zA-Z]+)/g)].map((m) => m[1]))];
  if (readFields.some((f) => !door.POINT_FIELDS.includes(f)) || readFields.length < 8) bad.push(`view:point-fields-cover-the-readers (${readFields.filter((f) => !door.POINT_FIELDS.includes(f))})`);
  ok(bad.length === 0, 'the page\'s door: the button only on a rewind point (not without a uuid, an agent card, a peer\'s message, a struck one, a batch member, a harness whose row is off, a sub-agent viewer, a gap slab\'s copy, a read-only view), follows the uuid and the batch; busy and read-only say so with no dialog; the confirm names the count and that files stay (danger); ONE ws.request (self-unhooking, 15 s said) carrying the page\'s newest uuid; one at a time; only OUR answer acts — the REAL putBack fills only an empty box; the CLI\'s refusal is worded; every reason has its own pinned words; cancel and a closed view send nothing', bad.join(' | '));
  // A CUT THIS VIEW MISSED (no answer as a resume: the ring let it go): the hub's own slab shows a card struck that stands here, so the view is built again from it, by
  // the tree's own lines. The catch-up would fetch what came after and strike nothing. RED: the lines as they were
  {
    const SRCV = read('src/lib/chat-view.js'), lines = /const missedCut = [^\n]*\n\s*if \(\(this\._seqPoisoned \|\| missedCut\)[\s\S]*?\n {6}\}/.exec(SRCV)?.[0] || '';
    const built = (src, slab, held = [{ id: 'a' }, { id: 'b' }], more = {}, at = {}) => { const v = { _messages: held, _seqPoisoned: false, _lastSeq: 40, _seqEpoch: 7, ...at, _trace() { }, n: 0, _fullViewReset() { this.n++; } }; new Function('msg', src).call(v, { messages: slab, normEpoch: 7, ...more }); return v.n; };
    const got = [[{ id: 'a' }, { id: 'b', rewound: 'rollback' }], [{ id: 'a' }, { id: 'b' }], [{ id: 'z', rewound: 'rollback' }], undefined].map((s) => built(lines, s)).join() + '/' + built(lines, [{ id: 'b', rewound: 'rollback' }], [{ id: 'b', rewound: 'rollback' }]);
    const red = built(anchored(lines, '(this._seqPoisoned || missedCut)', '(this._seqPoisoned)', 'the poisoned view alone'), [{ id: 'b', rewound: 'rollback' }]);
    // …and by the number of the op, where the slab shares no card with this window: a reader far above it, whose page was past the hub's ring. One already applied, one of another epoch (another reset answers that) and a hub that says none ask for nothing
    const slab = [{ id: 'z' }], byNumber = (src) => [[{ cutSeq: 41 }], [{ cutSeq: 40 }], [{}], [{ cutSeq: 41, normEpoch: 8 }], [{ cutSeq: 41 }, { _lastSeq: null, _seqEpoch: null }], [{ cutSeq: 41, messages: undefined }]].map(([more, at]) => built(src, slab, undefined, more, at)).join();
    ok(byNumber(lines) === '1,0,0,0,0,0', 'a rewind whose op this view never got, told by its number: the window is built again though it shares no card with the answer; one it applied, one of another epoch, none said: not', byNumber(lines));
    const unsaid = byNumber(anchored(lines, '(msg.cutSeq > this._lastSeq && msg.normEpoch === this._seqEpoch) || ', '', 'the cards of both alone'));
    ok(unsaid === '0,0,0,0,0,0', 'RED (the cards of both alone): what was taken back stands on, each with its button', unsaid);
    ok(!!lines && got === '1,0,0,0/0', 'a cut missed while the connection was gone: the view is built again from the hub\'s own answer; with no cut, one it holds struck already, or one of cards it does not hold, it is not', got);
    ok(red === 0, 'RED (the poisoned view alone): the card goes on standing', red);
  }
  // the WIRING the lifted methods hang on (each a line of the product; a removed one is red here)
  const cv = read('src/lib/chat-view.js'), cr = read('src/lib/chat-renderers.js');
  const wires = [
    ['the renderer draws the door with the other message buttons', /this\.addForkBtn\(el, msg\);\n    this\.addRewindBtn\(el, msg\);/.test(cr)],
    ['the view hands the renderer its click and its live gate', /onRewind: \(msg\) => this\._rewindFromMessage\(msg\)/.test(cv) && /canRewind: \(\) => !this\._readOnly/.test(cv)],
    ['a send the hub refused BY NAME (rewind-out with the seconds left; input-rejected with its id — r6527) comes back to the box (ITS words, by its msgId) — said only by the box that sent it', /if \(msg\.code === 'rewind-out'\) \{ this\._giveRefusedBack\(msg\); return; \}\n      if \(msg\.code === 'input-rejected' && msg\.msgId\) this\._giveRefusedBack\(msg\);/.test(cv) && /code: 'input-rejected', sessionId: data\.sessionId, msgId: data\.msgId \?\? null,/.test(read('src/ws-handler.js'))],
    ['the composer keeps each send\'s words and pictures by its id until the hub draws THAT message', /this\._sentAwaiting\.set\(msgId, \{ text, attachments: this\._attachments\.slice\(\) \}\);/.test(read('src/lib/chat-input.js')) && /if \(msg\.op === 'create' && msg\.message && msg\.message\.webuiMsgId\) this\._chatInput\?\.sentLanded\?\.\(msg\.message\.webuiMsgId\);/.test(cv)],
    ['a conversation that EXITED drops the tab\'s waiting presses (a re-attach timeout or a sign-in wall keeps them)', /\} else if \(msg\.type === 'exited' && msg\.sessionId === sessionId\) \{\n        this\._hideTyping\(\);\n        try \{ sessionStorage\.removeItem\('vs-rewind:' \+ sessionId\); \} catch \{ \}/.test(cv) && !/_setReadOnly\(\) \{[^}]*sessionStorage/.test(cv)],
    ['an ACTION\'s own text (Compact now) is kept with EMPTY words — never given back, its refusal said, its button given back', /if \(sent && !carriesUserText && this\._sentAwaiting && this\._sentAwaiting\.has\(this\._lastSentId\)\) this\._sentAwaiting\.set\(this\._lastSentId, \{ text: '', attachments: \[\], action: true \}\);/.test(read('src/lib/chat-input.js')) && /this\._lastSentId = msgId; this\._pendingSend\.msgId = msgId;/.test(read('src/lib/chat-input.js')) && /if \(put === 'action'\) this\._giveActionsBack\(\);/.test(cv)],
    ['the design and doc comments say a refusal in the reader\'s language (engines, routes, clients)', /r && r\.i18n \? \{ i18n: r\.i18n \} : \{\}\);/.test(read('src/server/design-engine.js')) && /\.\.\.\(r && r\.i18n \? \{ i18n: r\.i18n \} : \{\}\) \}\);/.test(read('src/server/doc-engine.js'))
      && /\.\.\.\(r && r\.i18n \? \{ i18n: r\.i18n \} : \{\}\) \}\)\);/.test(read('src/routes/design.js')) && /\.\.\.\(r && r\.i18n \? \{ i18n: r\.i18n \} : \{\}\) \}\)\);/.test(read('src/routes/doc.js'))
      && /if \(r\.i18n && r\.i18n\.key\) return t\(r\.i18n\.key, r\.i18n\.params \|\| \{\}\);/.test(read('src/lib/design-window.js')) && /if \(r && r\.i18n && r\.i18n\.key\) return \{ words: t\(r\.i18n\.key, r\.i18n\.params \|\| \{\}\), kind: 'failed' \};/.test(read('src/lib/doc-window-model.js'))],
    ['the ws case answers the refusal by name, scoped to the action, with the seconds left', /if \(!r\.ok && r\.code === 'rewind_out'\) \{ try \{ ws\.send\(JSON\.stringify\(\{ type: 'error', code: 'rewind-out', scope: 'action',[^\n]*left: r\.left/.test(read('src/ws-handler.js'))],
    ['a message struck after its press had ended in no yes gives its words back', /if \(el\) this\._markRewoundEl\(el, kind\);\n    \}\n    this\._settleLateRewind\(data\);/.test(cv)
      && /\n    this\._loadingHistory = false;\n    this\._settleStruck\?\.\(\);\n/.test(cv)],
    ['what this page has shown is noted before its window lets the end go: a trim and the two jumps', cv.split('this._noteShown?.();').length === 3 && read('src/lib/chat-view-seek.js').split('this._noteShown?.();').length === 2],
    ['a person\'s message that an older part does not show takes that note away', /\n    if \(this\._shownTo && !this\._loadingHistory && msg\.role === 'user' && this\._awayFromEnd\(\)\) this\._shownTo = null;/.test(cv)],
    ['a window drawn anew has no hole, and a page asked for before it draws nothing into it: the two jumps, the view built again, the teleport\'s landing', cv.split('    this._resetGapAfterJump();\n').length === 4 && /\n    this\._messages = \[\];\n    this\._windowGen = \(this\._windowGen \|\| 0\) \+ 1;/.test(cv)
      && (([reset, landing]) => reset && landing)([/\n {4}_resetGapAfterJump\(\) \{\n(?: {4}[^\n]*\n)*? {4}this\._noHole\?\.\(\);/, /\n {4}this\._noteShown\?\.\(\);[^\n]*\n {4}this\._noHole\?\.\(\);/].map((re) => re.test(read('src/lib/chat-view-seek.js'))))],
    ['what the page has shown reaches both doors', /requestRewind\(\{ session, msgId: data\.msgId, lastSeenUuid: data\.lastSeenUuid, shownTo: data\.shownTo, by:/.test(read('src/ws-handler.js')) && /drawn: data\.drawn \|\| null, lastSeenUuid: data\.lastSeenUuid, shownTo: data\.shownTo, expectTaken:/.test(read('src/ws-handler.js')) && read('src/server/rewind-files-door.js').split('requestRewind({ session, msgId, lastSeenUuid, shownTo, by,').length === 5],
    ['the stream\'s answer reaches the view', /if \(op\.subtype === 'rewind-answer'\) \{ this\._onRewindAnswer\(op\.data\); return; \}/.test(cv)],
    ['why this one conversation cannot be rewound reaches the view: at its attach, and live', /rewindOff: require\('\.\/server\/rewind-requests\.js'\)\.rewindOffOf\(session\) \|\| null,/.test(read('src/ws-handler.js'))
      && /if \('rewindOff' in meta\) this\._rewindOff = meta\.rewindOff \|\| null;/.test(cv) && /if \(op\.subtype === 'rewind-off'\) \{ this\._applyLiveMeta\(\{ rewindOff: op\.data\?\.reason \}\); return; \}/.test(cv)],
    ['an edit to a field a point is judged on (a uuid, a batch, …) redraws the door', /if \(POINT_FIELDS\.some\(\(k\) => k in fields\)\) this\._renderers\.patchRewindBtn\(this\._elements\.get\(id\), msg\);/.test(cv)],
    ['a struck message loses its door', /_markRewoundEl\(el, kind\) \{\n    el\?\.querySelector\?\.\(':scope > \.chat-rewind-btn'\)\?\.remove\(\);/.test(cv)],
    ['a read-only view loses every door', /this\._readOnly = true;\n    this\._messageList\?\.querySelectorAll\?\.\('\.chat-rewind-btn'\)\.forEach\(\(b\) => b\.remove\(\)\);/.test(cv)],
    ['a closed view stops its answer timer and its request', /dispose\(\) \{\n    this\._statusBar\?\.dispose\?\.\(\);\n    clearTimeout\(this\._rewindAnswerTimer\); this\._rewindCancel\?\.\(\);/.test(cv)],
    ['the touch … menu row under the same gate, one press with the button\'s: where this conversation cannot, the press says why', /rewindPointOf\(backendFeatureCaps\(backend\)\.checkpoints, msg\)[^\n]*\n\s*items\.push\(\{ label: t\('Rewind to here'\), action: \(\) => this\._rewindFromMessage\(msg\) \}\);/.test(cv)],
    ['a page\'s keys refused for a chat conversation are said in the person\'s language', ((words) => cv.includes(`msg.code === 'not-a-terminal' ? t('${words}')`) && read('src/ws-handler.js').includes(`code: 'not-a-terminal', scope: 'action', sessionId: data.sessionId, error: '${words}'`) && ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`\n  "${words}": "`)))('This conversation takes messages, not keys: nothing was sent.')],
  ];
  const offWires = wires.filter(([, ok]) => !ok).map(([n]) => n);
  ok(offWires.length === 0, `the wiring: ${wires.map(([n]) => n).join(' · ')}`, offWires.join(' | '));
  // no backend id decides any part of the door (the §2.13 law — the caps row decides)
  const blocks = {
    'addRewindBtn': cr.slice(cr.indexOf('  addRewindBtn(el, msg) {'), cr.indexOf('  extractMsgText(msg) {')),
    '_rewindFromMessage': cv.slice(cv.indexOf('  _rewindFromMessage(msg) {'), cv.indexOf('  // Fork a new session from a specific assistant message')),
    'ws rewind': read('src/ws-handler.js').split("case 'rewind': {")[1]?.split('break;')[0] || '',
    'rewind-requests': read('src/server/rewind-requests.js'),
  };
  const idGate = /backend(?:\s*(?:\|\||\?\?)\s*'[a-z-]+'\s*\))?\s*[!=]==\s*'(?:codex|claude|opencode|antigravity|shell)'/;
  ok(gateOf(Object.values(blocks).every((b) => b.length > 50 && !idGate.test(b))) && verdictOf(idGate.test("x.backend === 'claude'")), 'no backend id decides the door — the button, the view, the ws case, the server door (the checker proven on a planted gate)', Object.entries(blocks).filter(([, b]) => idGate.test(b) || b.length <= 50).map(([k]) => k).join(','));
  // every word the door says, in both dictionaries
  const nb = cr.indexOf("Number.isFinite(msg.content[0].rewindData?.taken)"), mb = cv.indexOf('// «Rewind to here» (B-437e): the hover button');
  if (nb < 0 || mb < 0) bad.push('census:markers');
  const texts = [blocks.addRewindBtn, blocks._rewindFromMessage, cr.slice(nb, cr.indexOf('return { el, sideEffect: null };', nb)), cv.slice(mb, cv.indexOf('\n    }\n', mb))];
  const keys = [...new Set(texts.join('\n').match(/\bt\(\s*(['"])((?:(?!\1)[^\\]|\\.)+)\1/g).map((x) => x.replace(/^t\(\s*['"]/, '').slice(0, -1).replace(/\\(['"])/g, '$1')))];
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(nb > 0 && mb > 0 && keys.length >= 28 && missing.length === 0, `every word the door says (${keys.length}) has its zh and ja entry`, missing.join(' | '));
  const css = read('public/chat.css');
  ok(gateOf(/\.chat-rewind-btn \{ right: 30px; \}/.test(css)) && gateOf(/@media \(hover: none\) and \(pointer: coarse\) \{ \.chat-msg > \.chat-open-editor-btn, \.chat-msg > \.chat-fork-btn \{ display: none; \} \}/.test(css))
    && gateOf(/@media \(hover: none\) and \(pointer: coarse\) \{ \.chat-msg > \.chat-rewind-btn \{ display: none; \} \}/.test(css)) && verdictOf(/:has\(> \.chat-rewind-btn\)[^{]*\{ padding-right: 56px; \}/.test(css)),
    'the CSS: the fork\'s slot (a person\'s message never has a fork button), the words keep the column free, a touch client hides it in its OWN rule (the pinned touch line untouched; the … menu row serves touch)');
  ok(verdictOf(/rewind: +_s\('<path/.test(read('src/lib/icons.js'))), 'the button is an SVG icon (UI_ICONS.rewind)');
}

say('— §10 the person\'s goal press behind the same fence (r2682)');
{
  const RQG = require(path.join(REPO, 'src/server/rewind-requests.js'));
  const LIFE10 = door.REWIND_LIFE_MS;
  const liftGoal = (src) => {
    const a = src.indexOf("        case 'set-goal': {"), b = src.indexOf("\n        case 'rename-session'", a);
    if (a < 0 || b < 0) throw new Error('lift: the set-goal case of src/ws-handler.js not found');
    return new Function('data', 'ws', 'activeSessions', 'broadcastToSession', 'writeSessionMeta', 'readSessionMeta', 'require', `switch (data.type) {\n${src.slice(a, b)}\n}`);
  };
  const srcRequire = (p) => require(path.join(REPO, 'src', p.replace(/^\.\//, '')));
  const press = (caseFn, data, { out = null } = {}) => {
    const typed = [], sent = [], told = [];
    const session = { mode: 'chat', backend: 'claude', _goal: 'the old goal', _prevGoal: 'an older goal', pty: { write: (l) => typed.push(l) } };
    if (out) RQG.setFilesOut(session, { id: 'vsf-goal', at: out, files: true });
    caseFn({ type: 'set-goal', sessionId: 'cp-goal', ...data }, { send: (x) => sent.push(JSON.parse(x)) }, new Map([['cp-goal', session]]), (sx, id, f) => told.push(f), async () => true, () => ({}), srcRequire);
    return { typed, sent, told, goal: session._goal };
  };
  const live = liftGoal(read('src/ws-handler.js'));
  const now = Date.now();
  const set = press(live, { goal: 'ship it' }, { out: now }), clear = press(live, { goal: null }, { out: now }), resume = press(live, { action: 'resume' }, { out: now });
  const refused = (r) => r.typed.length === 0 && r.told.length === 0 && r.goal === 'the old goal' && r.sent.length === 1 && r.sent[0].type === 'error' && r.sent[0].code === 'rewind-out' && r.sent[0].scope === 'goal'
    && r.sent[0].left > 0 && r.sent[0].left <= LIFE10 / 1000 && /the goal was not changed/.test(r.sent[0].error || '');
  ok(gateOf(refused(set)) && gateOf(refused(clear)) && verdictOf(refused(resume)), '§10 WHILE A REWIND IS OUT a person\'s goal set, clear and resume are refused BY NAME (rewind-out, scope goal, the seconds left) — nothing written to the CLI, the goal unchanged, nobody told a goal moved', JSON.stringify(set.sent));
  const status = press(live, { action: 'status' }, { out: now });
  ok(status.typed.length === 0 && status.sent.length === 1 && status.sent[0].type === 'goal-updated' && verdictOf(/Goal active: the old goal/.test(status.sent[0].statusMsg || '')), '§10 reading the goal (status) is never stopped by the fence', JSON.stringify(status.sent));
  const free = press(live, { goal: 'ship it' }), late = press(live, { goal: 'ship it' }, { out: now - LIFE10 - 1 });
  ok(verdictOf([free, late].every((r) => r.typed.length === 1 && JSON.parse(r.typed[0]).type === 'set-goal' && r.goal === 'ship it' && r.told.length === 1 && r.told[0].type === 'goal-updated')),
    '§10 with no rewind out — or once its stated minute has passed — the goal press goes through as before (one frame to the CLI, every client told)', JSON.stringify([free.typed, late.typed]));
  // the page: the typed /goal back into a free box, and the words (the composer's and the view's own methods, lifted)
  const CI = read('src/lib/chat-input.js'), CV = read('src/lib/chat-view.js');
  const slice = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('lift: ' + from.trim()); return src.slice(a, b); };
  const toasts = [], tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (_, x) => (p && x in p ? p[x] : `{${x}}`));
  const Box = new Function('t', 'showToast', `return class { ${slice(CI, '  refusedGoal() {', '\n  confirmGoal() {')} ${slice(CV, '  _sayRefusedGoal(put, left) {', '\n  /** A refused ACTION (Compact now)')} }`)(tt, (m, o) => toasts.push([m, o && o.type]));
  const box = (text, value) => Object.assign(new Box(), { _pendingGoal: text ? { text } : null, _goalTimer: 1, _clearPending() { this.cleared = true; }, _textarea: { value }, putBack(x) { if (!x) return 'none'; if (this._textarea.value.trim()) return 'kept'; this._textarea.value = x; return 'restored'; } });
  const b1 = box('/goal ship it', ''), r1 = b1.refusedGoal(); b1._sayRefusedGoal(r1, 42);
  const b2 = box('/goal ship it', 'a draft'), r2 = b2.refusedGoal();
  const b3 = box(null, ''), r3 = b3.refusedGoal(); b3._sayRefusedGoal(r3, 42);
  const line = CV.split('\n').find((l) => l.includes("msg.code === 'rewind-out' && msg.scope === 'goal'")) || '';
  const routed = []; new Function('msg', line).call({ _chatInput: { refusedGoal: () => 'restored' }, _sayRefusedGoal: (put, left) => routed.push([put, left]) }, { code: 'rewind-out', scope: 'goal', left: 9 });
  ok(r1 === 'restored' && b1._textarea.value === '/goal ship it' && b1._pendingGoal === null && gateOf(b1.cleared) && r2 === 'kept' && b2._textarea.value === 'a draft' && r3 === null
    && gateOf(/your \/goal is back in the box/.test(toasts[0][0])) && gateOf(/in 42 s at the latest/.test(toasts[0][0])) && toasts[0][1] === 'error' && gateOf(/the goal was not changed\. Change it/.test(toasts[1][0])) && JSON.stringify(routed) === '[["restored",9]]',
    '§10 THE PAGE: the hub\'s goal refusal ends the «Setting goal…» line and puts the typed /goal back into a FREE box (a box with text is left alone; a status-bar press has none), said with the seconds left', JSON.stringify(toasts));
  const unfenced = liftGoal(anchored(read('src/ws-handler.js'), "            if (fenced) { try { ws.send(JSON.stringify({ type: 'error', code: 'rewind-out', scope: 'goal', sessionId: data.sessionId, left: fenced.left, error: fenced.error, message: fenced.error })); } catch { } break; }\n", '', 'checkpoints: the goal case unfenced'));
  const u = press(unfenced, { goal: 'ship it' }, { out: now });
  ok(u.typed.length === 1 && u.goal === 'ship it', 'RED CONTROL (the goal case unfenced): a person\'s /goal goes to the CLI while a rewind is out');
}

// THE ONE END (E4, 主开发 r8146 / r8154 (2)): a transcript that ENDS on a rewound row — the CLI's last-prompt `rewound: true` naming the
// person's second ask — converted by BOTH roads: the sync `convertHistory` and the async `convertHistoryAsync` that every page and every
// attach rebuild runs. One end: the cut it stood for stands on both (the taken cards marked, ONE notice with its count).
// RED: a copy of the message manager as it was (the sync road flushed the row itself; the async road's end never did)
{
  const rowsE = () => [REC.person('first ask', U(1)), REC.said('reply one', U(2)), REC.person('second ask', U(3)), REC.said('reply two', U(4)), REC.anchor({ leafUuid: U(2), rewound: true, cutUuid: U(3) })];
  const shape = (mm) => JSON.stringify(mm.messages.map((m) => ({ id: m.id, rewound: m.rewound || null, notice: m.noticeKind || null, taken: m.content && m.content[0] && m.content[0].rewindData ? m.content[0].rewindData.taken : null })));
  const sync = createMessageManager('claude', 'cp-end'); sync.convertHistory(rowsE());
  const asy = createMessageManager('claude', 'cp-end'); await asy.convertHistoryAsync(rowsE());
  ok(struck(sync).length === 2 && notices(sync).length === 1 && struck(asy).length === 2 && notices(asy).length === 1 && shape(asy) === shape(sync),
    `THE ONE END: a transcript ending on a rewound row — the async road (every page, every attach rebuild) draws the cut the sync road draws: ${struck(asy).length} cards taken back, ${notices(asy).length} notice, card for card the same`, shape(asy));
  const MC = mutantCopies('checkpoints-one-end', REPO);
  const SRC = read('src/message-manager.js');
  const ONE = "    this._finishHistory();   // E4 (主开发 r8146 / r8154 (2)): ONE END for both conversions (below)\n";
  const OWN = SRC.slice(SRC.indexOf("  /** E4 (主开发 r8146 / r8154 (2)): ONE END for both conversions — this sync"), SRC.indexOf("    this._finalizeStreaming(false);\n  }\n", SRC.indexOf("  _finishHistory() {")) + "    this._finalizeStreaming(false);\n  }\n".length);
  const before = anchored(anchored(SRC, ONE, "    if (this._pendingRowCut) this._flushRowCut(false); // the transcript ended on a rewind's row: it stands\n    // Finalize any trailing streaming text\n    this._finalizeStreaming(false);\n", 'the sync road\'s own end, as it was'), OWN, '', 'no shared end');
  const OLD = require(MC.write('src/message-manager.js', before, 'two-ends'));
  const asyR = new OLD.MessageManager('cp-end'); await asyR.convertHistoryAsync(rowsE());
  ok(OWN.length > 200 && struck(asyR).length === 0 && notices(asyR).length === 0, `RED (the two ends as they were): the async road leaves the transcript's last rewind UNMARKED — ${struck(asyR).length} taken, ${notices(asyR).length} notice, while the sync road marks 2`);
}

say(failed ? `\n${failed} FAILED (${passed} passed${skipped ? `, ${skipped} skipped` : ''})` : `\nALL PASS (${passed}${skipped ? `; ${skipped} red control SKIPPED — not in this clone` : ''})`);
process.exit(failed ? 1 : 0);
