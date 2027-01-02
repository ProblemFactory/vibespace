// Run-fold classification + summary composition — PURE (no DOM; imports only the PURE note rule, src/assistant-note.js).
// ChatView._updateRuns feeds it per-card raw messages and renders the label;
// scripts/test-fold-ux.mjs pins it in node. Extracted 2.369.37 after the
// owner caught "9 条 Bash · 1 次 MCP" over a run whose only non-Bash card was a
// ToolSearch — the classifier had lumped tool-schema lookups into 'mcp' and
// the summary then CLAIMED an MCP call that never happened. Labels must be
// honest per kind; which kinds FOLD stays a separate question (see
// foldToggleFor).

import { NOTE_MARKER, noteKindOfText, userNoteOf } from '../assistant-note.js'; // B-40f8: the note TEXT rule is PURE and shared — the server's turn previews read the same one
import { exitCallOf, exitCallCard } from '../exit-call.js'; // lane exit-calls-in-history: a vibespace-exit Bash call read as the machine call it is (PURE, shared with the server)
import { channelsRuns } from '../shell-words.js'; // lane touch-chip-cause r2: where a command line RUNS the channels CLI (a command word, never prose) — the PURE scanner (the .362 train fix: never src/channel-touch.js)

// Every kind the classifier can return. The summary ORDER below must list
// each one — an unlisted kind used to count `undefined++` = NaN and vanish
// from the label (2.369.34); countKinds() now zero-fills from this list and
// the test asserts SUMMARY_ORDER covers it.
export const RUN_KINDS = ['note', 'thinking', 'bash', 'read', 'search', 'image', 'write', 'memory', 'mcp', 'lookup', 'agent', 'report', 'group', 'peer', 'machine', 'skill', 'unknown'];

// Counts the CALLER supplies that are not card kinds — they are never
// produced by messageKind() and never zero-filled, so an unset one simply
// renders nothing (no `undefined++`, so no NaN). They still get their line
// from the ONE SUMMARY_ORDER below so ordering never forks.
//   subAgentIn = inbound codex collab rows in the run (B-7473): "5 agent ops"
//   said nothing about a sub-agent having reported back.
export const SUMMARY_EXTRAS = ['subAgentIn'];

// Label order (kind → i18n key). 'skill' has no count line by design (a
// "Launching skill" card is pure harness noise) — it still folds.
// 'report' = a codex sub-agent's written answer (B-7473): it is CONTENT, so
// the kind ships UNCHECKED in chat.collapseKinds; the line only appears for a
// user who ticked it.
const SUMMARY_ORDER = [
  // FIRST (lane S3, naive-user study 2): a VibeSpace note to the assistant opens
  // the run it heads (the Stop nudge, then the vibespace-status call it asked
  // for). A run holding exactly one note says that note's own sentence
  // (runSummaryParts, `notes`); several say this count line.
  ['note', '{n} VibeSpace notes to the assistant'],
  ['thinking', '{n} thinking'],
  ['bash', '{n} Bash'],
  ['read', '{n} file reads'],
  ['search', '{n} web searches'],
  ['image', '{n} image reads'],
  ['write', '{n} writes'],
  ['memory', '{n} memory'],
  ['mcp', '{n} MCP'],
  ['lookup', '{n} tool lookups'],
  ['subAgentIn', '{n} sub-agent messages'],
  ['agent', '{n} agent ops'],
  ['report', '{n} sub-agent reports'],
  // lane group-report-card: a group message handed to this agent (a report card, a wake's card) — CONTENT the owner
  // asked to see ("怎么在那个对话里看不到你发了消息？"), so the kind ships UNCHECKED in chat.collapseKinds
  ['group', '{n} group messages'],
  // lane peer-card-fold: any other message a peer sent (an agent, a worker, a job) — CONTENT, ships UNCHECKED like 'group'
  ['peer', '{n} agent messages'],
  // lane machine-card-fold: a "Machines · <machine>" card (a command / a copy on a paired machine) has no count line — the
  // run's MACHINE PART says it (machineRunPart: the machine, its counts, the last outcome, the time span), first in the label
  ['machine', null],
  ['skill', null],
  ['unknown', '{n} unknown events / new fields'], // 2.369.120: the fall-back card (a record VibeSpace does not know) + the §3 schema-drift card (a known record that grew); ships UNCHECKED — visible until the user folds it
];

// MCP tool ids (mcp__<server>__<tool>) split into their parts — the raw
// triple-underscore identifier as a card header was the reported eyesore.
export function mcpParts(name) {
  const m = /^mcp__(.+?)__(.+)$/.exec(String(name || ''));
  return m ? { server: m[1], tool: m[2] } : null;
}

/**
 * Semantic kind of one card. `toolCard` = the element is a tool-result card
 * (role assistant + tool_use block); non-tool cards can only be 'thinking'.
 * SEMANTIC HINT FIRST (Track B, design-backend-parity.md §5): the normalizer
 * stamps `collapseKind` — codex cards (exec, Agent Wait, send_message…) never
 * matched the claude tool-name map and so NOTHING codex folded (owner
 * report). The name map stays as the fallback for claude + pre-hint records.
 * @param {object} m raw normalized message
 * @param {{toolCard:boolean, isMemoryPath:(fp:string)=>boolean}} opts
 * @returns {string|null} a RUN_KINDS member, or null (= NOT foldable AND
 *   breaks the surrounding run — every new tool name needs a kind)
 */
export function messageKind(m, { toolCard, isMemoryPath = () => false }) {
  if (toolCard) {
    const b0 = m?.content?.[0];
    const fp = b0?.input?.file_path || '';
    const ck = m?.collapseKind;
    if (ck) {
      if ((ck === 'read' || ck === 'write') && isMemoryPath(fp)) return 'memory';
      return ck;
    }
    const tn = m?.content?.[0]?.toolName;
    if (tn === 'Bash') return machineCardOf(m) ? 'machine' : 'bash'; // lane exit-calls-in-history: a vibespace-exit call folds as its machine's
    // Skill launches (2.227.9, user report "技能卡片无法参与折叠") — a
    // "Launching skill: x" card is pure harness noise, same class as a Bash
    // line; it fell through to null and so BROKE the surrounding run.
    if (tn === 'Skill') return 'skill';
    if (tn === 'Agent' || tn === 'Task') return 'agent'; // claude sub-agent cards join the collab kind
    // web research is its OWN kind (2.369.33, owner report: 42 WebSearch cards
    // in one session, none folded — and each null BROKE the surrounding run)
    if (tn === 'WebSearch' || tn === 'WebFetch') return 'search';
    // EVIDENCE, NEVER THE EXTENSION (image-card review round 2, 2026-09-06): a Read is an image view
    // only when its RESULT carried lifted image blocks. claude hands back
    // numbered TEXT for the text-source image formats — measured, 12/12 real
    // `Read *.svg` tool_results in the fleet corpus are plain strings starting
    // "1\t<svg …" — so an extension rule counted those as "image reads" in the
    // summary AND (since the image kind is exempt from folding) let a plain
    // text card escape its run. codex/ACP never reach this line: their
    // normalizers stamp `collapseKind` above.
    if (tn === 'Read' && b0?.images?.length > 0) return 'image'; // image views fold as their own kind (2.369.34)
    if (tn === 'Grep' || tn === 'Glob' || tn === 'LS') return 'read';   // file-system searches = reads
    // Tool-schema lookups are NOT MCP calls (owner, 2.369.37): they fold with
    // their neighbours under the MCP toggle (foldToggleFor) but count as
    // their own line — "1 tool lookups", never "1 MCP".
    if (tn === 'ToolSearch') return 'lookup';
    if (mcpParts(tn)) return 'mcp'; // any MCP server's tool (2.215.3)
    if (tn === 'Read' || tn === 'Write' || tn === 'Edit' || tn === 'Patch') {
      // agent-memory file ops are their OWN kind (2.213.1, user ask:
      // each is a distinct user concern) — housekeeping vs project work
      if (isMemoryPath(fp)) return 'memory';
      return tn === 'Read' ? 'read' : 'write';
    }
    return null;
  }
  if (m?.role === 'assistant' && Array.isArray(m.content) && m.content.length
      && m.content.every((b) => b.type === 'thinking')) return 'thinking';
  if (assistantNoteOf(m)) return 'note'; // lane S3: text VibeSpace addressed to the ASSISTANT — its own fold kind, default on
  if (machineCardOf(m)) return 'machine'; // lane machine-card-fold: a Machines card folds with the run it sits in (the Bash toggle), one machine per run
  if (m?.originKind === 'peer-message' && m.peerGroup && m.peerGroup.id) return 'group'; // lane group-report-card: its own fold kind, default OFF (the owner asked to see them)
  if (m?.originKind === 'peer-message') return 'peer'; // lane peer-card-fold: every other peer card (agent, worker, job) — default OFF, so it still breaks a run unless ticked
  if (m?.noticeKind === 'unknown-record' || m?.noticeKind === 'unknown-fields') return 'unknown'; // 2.369.120: the fall-back card has its own toggle; the §3 drift card shares it (every one — lane drift-card-restore)
  return null;
}

// ── TEXT ADDRESSED TO THE ASSISTANT (lane S3, naive-user study 2 — "聊天里到处是
// 给助手看的内部文字"): the Stop hook's bookkeeping nudge, the codex twin of it
// (a `<vibespace-reminder>` turn the wrapper starts), and every hook card whose
// payload is one of VibeSpace's own injection blocks (the session-start tools
// intro, a Task Group's context, the per-turn reminder, the user's agent
// instructions). Every one was rendered as a card the user read as part of the
// conversation — the bookkeeping nudge expanded to a paragraph of CLI syntax.
// They are NOTES: one grey line saying what VibeSpace told the assistant, the
// text behind the expander, their own fold kind ('note', default on), and a
// switch that hides them entirely (chat.showAssistantNotes).
//
// Recognised from the TEXT, never from a flag a transport may drop: the nudge
// carries its own marker phrase (both the pre-S3 wording and the S3 wording
// open with it — src/agent-routes.js stopNudgeReason), and every injection
// block opens with its `<vibespace-…>` tag. A message the USER typed
// (`typed`, the CLI's promptSource) is never a note, whatever it says.
// The marker and the injection tags live in src/assistant-note.js (B-40f8).
export { NOTE_MARKER };
/** The one sentence each note kind shows (an i18n KEY — the caller runs t()). */
export const NOTE_SENTENCES = Object.freeze({
  status: 'VibeSpace reminded the assistant to update its status',
  tools: 'VibeSpace told the assistant about its tools',
  context: 'VibeSpace gave the assistant its task context',
  reminder: 'VibeSpace reminded the assistant of its tools',
  instructions: 'VibeSpace passed your agent instructions to the assistant',
  note: 'VibeSpace passed a note to the assistant',
});
export function noteSentence(what) { return NOTE_SENTENCES[what] || NOTE_SENTENCES.note; }
/** who wrote a turn that the person did not (its `other`: src/assistant-note.js personRow's word), in the reader's words: the search window's hits, the strip's label */
export const otherWord = (why, t) => (why === 'peer' ? t('Another conversation') : why === 'notice' || why === 'note' || why === 'auto-resume' ? t('VibeSpace') : why === 'unknown' ? t('Sender not known') : t('System'));
/**
 * Is this normalized message a VibeSpace note to the assistant? →
 * `{ what, text }` (what ∈ NOTE_SENTENCES keys, text = the raw payload for the
 * expander) or null. User records: not typed, not a peer / auto-resume card.
 * System records: a hook card (`hookData`) whose output is a VibeSpace block.
 */
export function assistantNoteOf(m) {
  if (!m || typeof m !== 'object') return null;
  if (m.role === 'user') return userNoteOf(m);
  if (m.role === 'system') {
    const h = m.content?.[0]?.hookData;
    if (!h || typeof h.output !== 'string') return null;
    const what = noteKindOfText(h.output);
    return what ? { what, text: h.output.trim() } : null;
  }
  return null;
}

// ── HARNESS BOOKKEEPING IN A TOOL RESULT (lane S3): the CLI answers some agent
// operations with text written for the MODEL — a background Agent's launch ack
// ("Async agent launched successfully. (This tool result is internal metadata —
// never quote or paste any part of it …)"), a TaskStop's raw JSON
// ({"message":"Successfully stopped task: <id> (<what>)","task_id":…}). The
// card's one visible line was that text. `toolResultSentence` turns it into a
// plain sentence; the raw record stays behind the card's expander. → `{key,
// params}` (an i18n key for t()) or `{text}` (already plain) or null (the
// tool's own first line is fine as it is).
const INTERNAL_RE = /\(This tool result is internal metadata[^)]*\)|\bnever quote or paste\b/i;
const clip = (v, n = 100) => { const s = String(v == null ? '' : v).split('\n')[0].trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
function jsonObjectOf(s) {
  if (!/^\{/.test(s)) return null;
  try { const j = JSON.parse(s); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch { return null; }
}
export function toolResultSentence(block) {
  const tn = block?.toolName;
  const out = String(block?.output == null ? '' : block.output).trim();
  const inp = block?.input && typeof block.input === 'object' ? block.input : {};
  if ((tn === 'Agent' || tn === 'Task') && /^Async agent launched/i.test(out)) {
    return { key: 'Helper started: {what}', params: { what: clip(inp.description, 120) || clip(inp.subagent_type) || 'a helper' } };
  }
  if (tn === 'TaskStop' || tn === 'KillShell') {
    const j = jsonObjectOf(out);
    const msg = String((j && j.message) || (j ? '' : out));
    const m = /^Successfully (?:stopped task|killed shell):?\s*(\S+)\s*(?:\(([\s\S]*)\))?\s*$/.exec(msg.trim());
    const what = clip((m && m[2]) || (j && (j.description || j.command)) || (m && m[1]) || (j && (j.task_id || j.shell_id)) || '');
    if (m || (j && (j.task_id || j.shell_id))) return { key: 'Stopped: {what}', params: { what: what || 'a background task' } };
  }
  if (tn === 'TaskOutput') {
    const st = /<status>\s*([\w-]+)\s*<\/status>/.exec(out)?.[1];
    if (st) return { key: 'Background task: {status}', params: { status: st } };
  }
  // any OTHER result that declares itself internal: never show the declaration
  if (INTERNAL_RE.test(out)) {
    const clean = out.replace(/\(This tool result is internal metadata[^)]*\)/gi, '').split('\n')
      .map((l) => l.trim()).filter((l) => l && !INTERNAL_RE.test(l) && !/\(internal\)\s*$/.test(l))[0] || '';
    return clean ? { text: clip(clean, 120) } : { key: 'Done', params: {} };
  }
  return null;
}

/**
 * Which chat.collapseKinds toggle governs a kind. 'lookup' rides the 'mcp'
 * toggle: no new checkbox (users who customised their list keep folding
 * exactly what they fold today), only the LABEL changed.
 */
export function foldToggleFor(kind) {
  return kind === 'lookup' ? 'mcp' : kind === 'machine' ? 'bash' : kind; // a command on a machine folds as a command (lane machine-card-fold)
}

/** Zero-filled per-kind counter over a list of kinds (null/undefined skipped). */
export function countKinds(kinds) {
  const byKind = {};
  for (const k of RUN_KINDS) byKind[k] = 0;
  for (const k of kinds) if (k) byKind[k] = (byKind[k] || 0) + 1;
  return byKind;
}

/**
 * The per-kind count parts of a fold summary, e.g. ["9 Bash", "1 tool lookups"].
 * Only non-zero kinds render. A single-server MCP run names the server —
 * "8 MCP (chrome-devtools)"; the suffix covers ONLY real mcp__server__tool
 * calls (lookups never contribute a server).
 * @param {Record<string,number>} byKind
 * @param {Iterable<string>} mcpServers distinct servers among the run's mcp cards
 * @param {(key:string, params?:object)=>string} t i18n
 */
export function runSummaryParts(byKind, mcpServers, t, notes = []) {
  const parts = [];
  const servers = [...(mcpServers || [])];
  for (const [kind, key] of SUMMARY_ORDER) {
    if (!key || !byKind?.[kind]) continue;
    // ONE note says what it was ("VibeSpace reminded the assistant to update
    // its status"); the count line is for a run carrying several
    if (kind === 'note' && byKind.note === 1 && notes.length === 1) { parts.push(t(noteSentence(notes[0]))); continue; }
    let s = t(key, { n: byKind[kind] });
    if (kind === 'mcp' && servers.length === 1) s += ` (${servers[0]})`;
    parts.push(s);
  }
  return parts;
}

/**
 * Full header label: kind parts · sub-agent traffic · touched files · errors · running.
 * `collabPart` is a PRE-COMPOSED segment (src/collab-row.js `collabRunPart` —
 * "3 sub-agents · 47 messages · last 4s ago"): its WORDS belong to the collab
 * module, its POSITION belongs to this one composer, so the header, the
 * floating run bar and the run footer can never read different orders. This
 * module stays import-free by taking the string, not the module.
 * @param {{byKind:object, mcpServers?:Iterable<string>, files?:string[], nErr?:number, running?:boolean, noResult?:boolean, collabPart?:string, notes?:string[]}} run
 *   notes = the `what` of every note member (assistantNoteOf), in render order
 *   files = display names in render order (writes already prefixed '✎ '), deduped by the caller
 */
export function runSummaryLabel({ byKind, mcpServers, files = [], nErr = 0, running = false, noResult = false, collabPart = '', notes = [], machinePart = '', machineTime = '', linked = 0, proposals = null }, t) {
  const kindParts = runSummaryParts(byKind, mcpServers, t, notes);
  if (machinePart) kindParts.unshift(machinePart); // lane machine-card-fold: the machine part (machineRunPart) leads — it names what the run is
  if (collabPart) kindParts.push(collabPart);
  let label = kindParts.join(' · ');
  // touched files (user ask: don't lose the paths), capped at 4 + "+N"
  if (files.length) {
    const shown = files.slice(0, 4);
    label += ' — ' + shown.join(', ') + (files.length > 4 ? `, +${files.length - 4}` : '');
  }
  // failed members surface as a count (an error must not vanish into a
  // silent fold — grep-exit-1 class errors are common and folding them is
  // fine, but the header says they exist)
  if (nErr) label += ` · ${nErr} ✗`;
  // lane run-fold-channel-compact: the members a closed fold keeps on screen (one line each — their conversation rows)
  // are SAID, so the fold's effect is legible: "5 条 Bash · 1 ✗ · 4 条带会话入口"
  if (linked) label += ' · ' + t('{n} with a conversation link', { n: linked });
  // lane chat-proposal-card: …and the proposals its calls filed beside them — the cards the closed fold keeps on screen
  // («· 1 条提案待批准»; once decided «· 1 条提案»)
  const pn = proposals ? Math.max(0, Number(proposals.n) || 0) : 0, pw = proposals ? Math.max(0, Number(proposals.awaiting) || 0) : 0;
  if (pw) label += ' · ' + (pw === 1 ? t('1 proposal awaiting approval') : t('{n} proposals awaiting approval', { n: pw }));
  else if (pn) label += ' · ' + (pn === 1 ? t('1 proposal') : t('{n} proposals', { n: pn }));
  // live state on the fold: a running member shows through the header
  if (running && !machinePart) label += ' · ' + t('running…'); // a machine part already says "still running"
  if (noResult) label += ' · ' + t('no result yet');   // the cards of a terminal's file: it does not say whether the call runs (row B-1c52)
  if (machineTime) label += ' · ' + machineTime; // lane machine-card-compact: a machine run's time span closes the label
  return label;
}

/** lane run-fold-channel-compact: the first words of a call's command for a COMPACT card's one-line head — its first
 *  non-blank line, whitespace folded to single spaces, cut at HEAD_WORDS_MAX code points with "…" (the head's CSS
 *  ellipsis then cuts it to the width). '' when the call carries no command. PURE.
 *  lane touch-chip-cause: a CHAINED command (`vibespace-status working --reason "…" && vibespace-channels search "…"`)
 *  opens at its `vibespace-channels` segment, after "… " — the compact card's rows are what THAT segment touched, and
 *  the head that read `vibespace-status working…` named an act that touched nothing. r2: the segment opens only where
 *  the CLI is a COMMAND WORD (PURE channelsRuns) — never inside a quoted argument (`--reason "… vibespace-channels read
 *  …"`) or another command's argument (`grep vibespace-channels`); a `bash -c '…'` string opens at its shell. r15 (the
 *  r14 verdict MINOR): the runs are read on the WHOLE command (the scanner bounds itself — SCAN_MAX characters of shell,
 *  as the binder reads the call), only the shown text is cut: a cut that leaves a quote or a `$( … )` open makes the line
 *  UNKNOWN since r14 (no exact run), and a compose over 2 KB opened at its `vibespace-status` again. */
export const HEAD_WORDS_MAX = 120;
export function commandHeadWords(cmd) {
  const all = String(cmd || '');
  const run = channelsRuns(all)[0];
  // the segment opens at its command word — a path to the CLI (`/opt/x/bin/vibespace-channels`) is part of it
  const from = run ? run.at : 0;
  const lead = from > 0 && all.slice(0, from).trim() ? '… ' : '';
  const s = all.slice(lead ? from : 0).slice(0, 2048); // a 10 KB heredoc is never split whole for 120 code points
  const line = s.split('\n').find((l) => l.trim()) || '';
  const w = [...(lead + line.replace(/\s+/g, ' ').trim())];
  return w.length > HEAD_WORDS_MAX ? w.slice(0, HEAD_WORDS_MAX - 1).join('') + '…' : w.join('');
}

/** WHEN THE FOLD PASS RUNS (inc-mudv05ja-n5rv): the runs MutationObserver hands
 *  a batch of childList records here and gets back 'raf' (fold before the next
 *  paint — a card never shows at its unfolded size) or 'debounce' (the 180 ms
 *  pass for bulk work: pagination, jumps, a page-up trim). A live window meets
 *  THREE record shapes, and before this only the first counted:
 *    tail append   — added > 0, removed 0, nothing after it (a live create);
 *    1:1 replace   — one node out, one node in at the same place (`replaceWith`:
 *                    a tool completion, a re-rendered card) — a swap is not a
 *                    bulk insert, and waiting 180 ms painted the replacement
 *                    unfolded (the owner's +940 px jump at the debounce mark);
 *    head removal  — removed > 0, added 0, nothing before it (the live-append
 *                    trim at the window cap drops the list's FIRST children).
 *  Any other shape (an insert in the middle, a prepend, a multi-node replace)
 *  is bulk ⇒ 'debounce'. A batch made ONLY of head removals is a trim with
 *  nothing new to fold ⇒ 'debounce' as before. Takes MutationRecords or plain
 *  objects of the same shape (addedNodes/removedNodes with `length`,
 *  previousSibling/nextSibling). PURE. */
export function foldPassMode(records) {
  if (!records || !records.length) return 'debounce';
  let live = false;
  for (const r of records) {
    if (!r || r.type !== 'childList') return 'debounce';
    const a = r.addedNodes?.length || 0, d = r.removedNodes?.length || 0;
    if (a > 0 && d === 0 && r.nextSibling == null) { live = true; continue; }        // tail append
    if (a === 1 && d === 1) { live = true; continue; }                               // 1:1 replace
    if (a === 0 && d > 0 && r.previousSibling == null) continue;                     // head removal (trim)
    return 'debounce';
  }
  return live ? 'raf' : 'debounce';
}

// ── MACHINES CARDS (lane machine-card-fold, 2026-10-04 — the owner's phone: "这个spam比较厉害 可以进行一下折叠 连续的同一个机器上的
// 指令可以折叠起来"). An agent working on a paired machine (vibespace-exit run / push / pull, many per turn) put one
// "VibeSpace · Machines · <machine>" card per call into the chat. Those cards are the 'machine' kind: they ride the Bash
// toggle (foldToggleFor), join the run they sit in like any tool card, and the fold pass starts a NEW run when the machine
// changes. A FAILED card (a non-zero exit, a timeout, a refusal, a spawn error, a copy that did not land) is never hidden:
// the pass keeps it on screen (an inline member) and the head says "N failed" in the alert style.
// Recognised by the card's sender as exit-proxy names it ("Machines · <machine>", a VibeSpace notice — never a peer's
// own path, never a group message) and its words / its output block as src/exit-reach.js writes them.
const MACHINE_FROM = 'Machines · ';
const MACHINE_TEXT_MAX = 400;
// ── THE CALL IN THE TRANSCRIPT (lane exit-calls-in-history, 2026-10-04 — the owner: "对话历史里的exit指令似乎没有正确识别和渲染").
// The Machines card is injected live; a rebuild had only the Bash card. A claude Bash card whose command is ONE
// vibespace-exit call and whose result carries the CLI's own lines IS that machine call: PURE src/exit-call.js reads it
// and builds the card the live one is (words, output block); while the call still runs, the live card's words ride the
// Bash card (`exitCard`, message-manager — never a second card). Anything else stays a Bash card.
const _exitCalls = new WeakMap(); // the tool block → {x: the exitCard it saw, card}
const _exitCards = new WeakSet(); // the cards built here (their `exitCall` is ours, never a wire field)
/** A tool message → the Machines card its vibespace-exit call draws, or null (not one — a plain Bash card). */
export function exitCallCardOf(m) {
  const b0 = m && m.role === 'tool' && Array.isArray(m.content) ? m.content[0] : null;
  if (!b0 || b0.toolName !== 'Bash' || typeof b0.input?.command !== 'string') return null;
  const x = m.exitCard && typeof m.exitCard === 'object' ? m.exitCard : null;
  const hit = _exitCalls.get(b0);
  if (hit && hit.x === x) return hit.card;
  let card = b0.type === 'tool_result' ? exitCallCard(exitCallOf(b0.input.command, String(b0.output || ''), { error: b0.status === 'error' || m.toolStatus === 'error' }), { id: m.id, ts: m.ts }) : null;
  if (card) _exitCards.add(card);
  else if (x && typeof x.from === 'string' && typeof x.text === 'string') {
    card = { id: m.id, ts: m.ts, role: 'user', status: 'complete', originKind: 'peer-message', peerVia: 'notification', peerFrom: x.from, content: [{ type: 'text', text: x.text }], ...(x.exitRun && typeof x.exitRun === 'object' ? { exitRun: x.exitRun } : {}) };
  }
  _exitCalls.set(b0, { x, card });
  return card;
}
/** → `{machine, verb: 'run'|'copy'|'info', outcome: 'ok'|'exit'|'timed_out'|'failed', code, failed, ts}` | null (not a Machines card). */
export function machineCardOf(m) {
  if (m && m.role === 'tool') { m = exitCallCardOf(m); if (!m) return null; } // lane exit-calls-in-history
  if (_exitCards.has(m) && m.exitCall) { const c = m.exitCall; return { machine: c.machine || '', verb: c.verb, outcome: c.outcome, code: c.code == null ? null : c.code, failed: !!c.failed, ts: Number(m.ts) || 0 }; }
  if (!m || m.originKind !== 'peer-message' || m.peerVia === 'peer' || (m.peerGroup && m.peerGroup.id)) return null;
  const from = typeof m.peerFrom === 'string' ? m.peerFrom : '';
  if (!from.startsWith(MACHINE_FROM) || from.length <= MACHINE_FROM.length) return null;
  const b0 = Array.isArray(m.content) ? m.content.find((b) => b && b.type === 'text') : null;
  const text = String((b0 && b0.text) || '').slice(0, MACHINE_TEXT_MAX).trimStart();
  const x = m.exitRun && typeof m.exitRun === 'object' ? m.exitRun : null;
  let verb = 'run', outcome = 'failed', code = null;
  if (text.startsWith('ran ')) {
    const said = / — exit (-?\d+) · /.exec(text);
    code = x && Number.isInteger(x.code) ? x.code : said ? Number(said[1]) : null;
    outcome = (x && x.timedOut) || / — timed out after /.test(text) ? 'timed_out' : code === 0 ? 'ok' : 'exit';
  } else if (/^(pulled|pushed) /.test(text)) { verb = 'copy'; outcome = 'ok'; }
  else if (/^did not (pull|push) /.test(text)) verb = 'copy';
  return { machine: from.slice(MACHINE_FROM.length), verb, outcome, code, failed: outcome !== 'ok', ts: Number(m.ts) || 0 };
}
// the machine part's words (one table, so the i18n census sees every key)
export const MACHINE_WORDS = Object.freeze({
  runs: '{n} commands', copies: '{n} files', failed: '{n} failed', running: 'still running', // lane machine-card-compact: the short counts (390 px)
  lookups: '{n} lookups', // lane exit-calls-in-history: list / runs / use / url — informational, never the last outcome
  exit: 'last: exit {code}', timed_out: 'last: timed out', refused: 'last: did not run', copyFailed: 'last: copy failed', copied: 'last: copied',
});
// page-time: a PURE module's default for its own tests — the chat passes page-time's stampAt (chat-view machineRunPart)
const hhmm = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/**
 * The run head's machine part — ONE line: the machine, the counts, the last outcome (or "still running"), the time span:
 * "WIN-DESK1 · 6 commands · 2 files · last: exit 0" + the time span "19:39–19:42". `cards` = machineCardOf of the run's
 * Machines members in order (ONE machine — the fold pass splits on a change); `running` = a member is still live.
 * → `{text, failed, time}` (failed = the count the head shows in the alert style; time = the span, its OWN field — the
 * label puts it last and the head draws it in a span that never shrinks, lane machine-card-compact), or null for no cards.
 */
export function machineRunPart({ cards = [], running = false, time = hhmm, span = null } = {}, t) {
  const cs = (cards || []).filter(Boolean);
  if (!cs.length) return null;
  const runs = cs.filter((c) => c.verb === 'run').length, copies = cs.filter((c) => c.verb === 'copy' && !c.failed).length;
  const failed = cs.filter((c) => c.failed).length;
  // lane exit-calls-in-history: a lookup (list / runs / use / url) is counted apart and never the "last:" outcome; a card
  // the CLI named no machine on (list, a refusal) takes the run's machine
  const looks = cs.filter((c) => c.verb === 'info').length;
  const last = cs.filter((c) => c.verb !== 'info').pop() || null;
  const parts = [(cs.find((c) => c.machine) || cs[0]).machine].filter(Boolean);
  if (runs) parts.push(t(MACHINE_WORDS.runs, { n: runs }));
  if (copies) parts.push(t(MACHINE_WORDS.copies, { n: copies }));
  if (looks) parts.push(t(MACHINE_WORDS.lookups, { n: looks }));
  if (failed) parts.push(t(MACHINE_WORDS.failed, { n: failed }));
  if (running || last) parts.push(running ? t(MACHINE_WORDS.running)
    : last.verb === 'copy' ? t(last.failed ? MACHINE_WORDS.copyFailed : MACHINE_WORDS.copied)
    : last.outcome === 'timed_out' ? t(MACHINE_WORDS.timed_out)
    : last.code != null ? t(MACHINE_WORDS.exit, { code: last.code }) : t(MACHINE_WORDS.refused));
  const a = cs[0].ts, b = cs[cs.length - 1].ts;
  // `span` = the page's one span form (chat-view hands page-time's stampSpan: the date once — «10/4 11:39–11:41»)
  const sp = a && b ? (span ? span(a, b) : time(a) === time(b) ? time(a) : `${time(a)}–${time(b)}`) : '';
  return { text: parts.join(' · '), failed, time: sp };
}

// ── THE COMPACT LINE (lane machine-card-compact, 2026-10-04 — the owner: "如果整体已经显示了是win-desk1 每个指令没必要都展示吧").
// Inside a machine group the head already names the machine, so each Machines card there is ONE line: what it did (the
// readable command — "PowerShell: <first line>" for an encoded one — or "pulled <there> → <here>") and the outcome, read
// back from the card's own words (src/exit-reach.js cardText / transferCardText) with the machine taken out; a failed
// call adds its first error line. The detail (the script, the output) stays one click away on the card itself.
const MACHINE_LEAD = /^(ran|did not run|could not finish|could not start|pulled|pushed|did not pull|did not push) `([^`]*)`/;
const firstLineOf = (s) => String(s || '').split('\n').map((l) => l.trim()).find(Boolean) || '';
/** → `{what, outcome, error, failed, text}` | null (not a Machines card); `text` = the whole line ("what · outcome"). */
export function machineLineOf(m) {
  if (m && m.role === 'tool') { m = exitCallCardOf(m); if (!m) return null; } // lane exit-calls-in-history: the call's own card
  const mc = machineCardOf(m);
  if (!mc) return null;
  const b0 = Array.isArray(m.content) ? m.content.find((b) => b && b.type === 'text') : null;
  const words = firstLineOf(String((b0 && b0.text) || '').slice(0, 2000));
  const lead = MACHINE_LEAD.exec(words);
  if (!lead) return { what: words, outcome: '', error: '', failed: mc.failed, text: words };
  let rest = words.slice(lead[0].length);
  for (const w of [' on ', ' from ', ' to ']) if (rest.startsWith(w + mc.machine)) { rest = rest.slice(w.length + mc.machine.length); break; }
  const to = /^ → `([^`]*)`/.exec(rest);
  if (to) rest = rest.slice(to[0].length);
  const said = rest.replace(/^ — /, '').trim();
  const verb = lead[1], copy = mc.verb === 'copy';
  const what = copy ? `${verb} ${lead[2]}${to ? ` → ${to[1]}` : ''}` : lead[2];
  // a copy that landed: its size · its time (the hash check is in the detail); a run: its exit · its time as said; a call
  // that never ran: what stopped it
  const segs = said.split(' · ');
  const outcome = copy && mc.outcome === 'ok' && segs.length > 2 ? `${segs[0]} · ${segs[segs.length - 1]}`
    : verb === 'ran' || copy ? said : `${verb} — ${said}`;
  const x = m.exitRun && typeof m.exitRun === 'object' ? m.exitRun : null;
  const error = mc.failed && x ? (firstLineOf(x.stderr) || firstLineOf(x.stdout)).slice(0, 300) : '';
  return { what, outcome, error, failed: mc.failed, text: outcome ? `${what} · ${outcome}` : what };
}
/** THE compact rule (lane machine-card-compact): a run's Machines cards draw as one line each when the run holds ≥ 2 of
 *  them (its head names the machine); a lone card (a run of one, another machine between) stays whole. `cards` =
 *  machineCardOf of the run's members (null for a member that is not a Machines card). */
export const machineCompact = (cards) => (cards || []).filter(Boolean).length >= 2;

/**
 * THE RUN SPLIT of the fold pass (ChatView._updateRuns), PURE: `items` in list order; `kindOf(item)` → 'skip' (hidden —
 * transparent, never breaks a run) | null (not foldable — ends the run) | a run kind; `machineOf(item)` → the machine of a
 * Machines card | null. Consecutive items of one kind form a run — and a Machines card of ANOTHER machine than the run's
 * starts a new one (lane machine-card-fold). → the runs, each an array of items in order (never empty).
 */
export function splitRuns(items, kindOf, machineOf = () => null) {
  const runs = [];
  let run = [], runKind = null, runMachine = null;
  for (const it of items || []) {
    const k = kindOf(it);
    if (k === 'skip') continue;
    const m = k ? machineOf(it) : null;
    if (k && k === runKind && !(m && runMachine && m !== runMachine)) { run.push(it); if (m) runMachine = m; continue; }
    if (run.length) runs.push(run);
    run = k ? [it] : []; runKind = k || null; runMachine = m || null;
  }
  if (run.length) runs.push(run);
  return runs;
}

export { SUMMARY_ORDER };
