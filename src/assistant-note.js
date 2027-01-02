// TEXT ADDRESSED TO THE ASSISTANT — the TEXT rule — and THE PERSON'S ROW (PURE:
// imports only PURE src/notification-senders.js + src/inbox-reply-text.js; CJS so the
// server's turn-map builders require it and esbuild bundles it into the client). Lane S3 (naive-user study 2) made the Stop hook's bookkeeping nudge
// and VibeSpace's own injection blocks NOTES in the chat (src/lib/chat-run-summary.js
// assistantNoteOf, the renderer's one grey row). B-40f8 (lane chat-residuals):
// the minimap's drag label and the outline popover still listed the nudge turn
// as "Stop hook feedback: VibeSpace bookkeeping before you stop…" — five
// builders (the claude / codex / ACP turnMap of the attach slab, the
// huge-session JSONL scan in src/adapters/codex.js, chat-view's live append)
// each cut the raw text their own way (60 chars at a word, 60 flat, 10 flat).
// The SERVER builders may not import the client's module (test-architecture:
// SHARED never reaches CLIENT), so the rule lives here and both sides read it.
//
//   noteKindOfText(raw)  → 'status' | 'tools' | 'context' | 'reminder' | 'instructions' | 'note' | null
//   userNoteOf(m)        → {what, text} | null for a normalized USER record
//                          (never one the user typed, a peer card, VibeSpace's
//                          auto-resume card or an image attachment)
//   personRow(m)         → {person, why} — did the PERSON type this normalized
//                          user record? (lane minimap-person-rows, below)
//   turnPreviewOf(m)     → {preview, isCompact?, note?, other?} | null — THE
//                          preview of a user turn: a note carries `note: what`
//                          and no text (the client says its sentence in the
//                          device's language), a compact summary is
//                          COMPACT_PREVIEW, a For-you answer previews its answer,
//                          a slash command the person ran previews as `/name args`,
//                          any other text is whitespace-folded and cut at a word
//                          boundary near 60 characters; `other: why` = nobody
//                          typed it (personRow) — the minimap's list folds it.

// Recognised from the TEXT, never from a flag a transport may drop: the nudge
// carries its own marker phrase (both the pre-S3 wording and the S3 wording
// open with it — src/agent-routes.js stopNudgeReason), and every injection
// block opens with its `<vibespace-…>` tag.
const NOTE_MARKER = 'VibeSpace bookkeeping before you stop';
// Which injection block names which note, most specific first: a delivery
// that carries a Task Group's context AND the reminder is "its task context".
const NOTE_TAGS = Object.freeze([
  ['vibespace-task-context', 'context'],
  ['vibespace-task-update', 'context'],
  ['vibespace-group-manager', 'context'],
  ['vibespace-session-tools', 'tools'],
  ['vibespace-reminder', 'reminder'],
  ['vibespace-user-instructions', 'instructions'],
]);
const textOf = (m) => (Array.isArray(m?.content) ? m.content.map((b) => (b && typeof b.text === 'string' ? b.text : '')).join('') : '');
function noteKindOfText(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^Stop hook feedback:/.test(s)) return s.includes(NOTE_MARKER) ? 'status' : null; // another hook's Stop feedback (a /goal check) keeps its own card
  // a delivery made of VibeSpace blocks: it OPENS with one (a hook payload may
  // put the user's own <system-reminder> notices after it, never before —
  // agent-routes composes preamble → blocks → notices)
  if (!/^<vibespace-[\w-]+[\s>]/.test(s)) return null;
  if (s.includes(NOTE_MARKER)) return 'status'; // codex: the wrapper's turn-end nudge, a <vibespace-reminder> turn
  for (const [tag, what] of NOTE_TAGS) if (s.includes('<' + tag)) return what;
  return 'note';
}
function userNoteOf(m) {
  if (!m || m.typed || m.originKind === 'peer-message' || m.originKind === 'auto-resume' || m.imageAttachment) return null;
  const text = textOf(m);
  const what = noteKindOfText(text);
  return what ? { what, text: text.trim() } : null;
}

const { isVibespaceNotice } = require('./notification-senders.js'); // PURE: a peer-path record VibeSpace itself speaks in (S3 verify F3: by its PATH)
const { parseReply } = require('./inbox-reply-text.js'); // PURE: THE For-you reply parser (design-user-inbox-reply D1.8)

const COMPACT_PREVIEW = 'Context compacted';
const COMPACT_HEAD = 'This session is being continued from a previous conversation';
// THE compaction-summary rule: the chat draws such a user record as a system card (chat-renderers re-exports it) and
// the voice context's never-list drops it (voice-model, voice-verify F1) — one definition, never a copy
// (where words of others are in the conversation the newer Claude Code puts a mark before it, on a line of its own, and a line that says what the mark is for, in words that may change: B-2cab. So behind
// the mark the sentence has to begin a line that is not far down)
const OTHERS_MARK_RE = /^\W{0,5}artifact-content-authored-by-others\b[^>\n]*>?\s*/, MARK_ROOM = 600, HEAD_LINE_RE = new RegExp(`(?:^|\\n)[ \\t]*${COMPACT_HEAD}`);
const isCompactSummaryText = (text) => {
  const s = String(text || '').trimStart(); if (s.startsWith(COMPACT_HEAD)) return true;
  const mark = OTHERS_MARK_RE.exec(s); return !!mark && HEAD_LINE_RE.test(s.slice(mark[0].length, mark[0].length + MARK_ROOM + COMPACT_HEAD.length));
};
// TWO THINGS THAT CLAUDE CODE WRITES IN A PERSON'S PLACE, known by their beginning alone: the line beside a picture its agent read, of its size, and whatever
// that mark stands before. ONE definition (B-2cab): the record's stamps (message-manager userRecordOf, the picture's line), the verdict below and a team's talk
// (private-room.js) ask it, and each of them only of a record that nobody typed
const PICTURE_LINE_RE = /^\s*\[Image: original \d+x\d+, displayed at \d+x\d+/;
const isPictureLine = (text) => PICTURE_LINE_RE.test(String(text || ''));
const isClaudesOwnText = (text) => isPictureLine(text) || OTHERS_MARK_RE.test(String(text || '').trimStart());

// THE PERSON'S ROW (lane minimap-person-rows; the owner 2026-11-04, over the chat minimap's «筛选 12190 条消息…» list:
// the person's own messages were buried under VibeSpace's notes, other sessions' deliveries, background-task wakes and
// compaction summaries — every user-ROLE record was listed as if the person had said it). ONE answer to «did the person
// type this normalized user record?»: the minimap's message list folds the rows nobody typed (turnPreviewOf stamps
// `other: why` on their turns — every turn builder already asks it) and the chat's renderer picks its system card by the
// same verdict (chat-renderers renderUserMsg). Asked in the renderer's order, provenance before text (the normalizers'
// law: the origin stamp wins, a TYPED record is never demoted by its words — no text rule below reads a typed record;
// r2, LAW A′: every builder hands it THE message its normalizer makes — message-manager userRecordOf /
// codex-message-manager userItemOf — the huge-session scan too):
//   attachment    CLI-injected page images (imageAttachment)
//   note          a VibeSpace note to the assistant (userNoteOf — the Stop nudge, every NOTE_TAGS block)
//   auto-resume   VibeSpace's continue after a usage limit
//   notice        a peer-path record VibeSpace speaks in (Background Work, a channel wake, the browser handback —
//                 notification-senders isVibespaceNotice, judged by the record's PATH)
//   peer          another session's message or a group report (originKind 'peer-message' = the CLI's origin.kind 'peer')
//   notification  a background-task wake (originKind 'task-notification'), the CLI's scheduler's own prompt
//                 (wakeupSource ⇒ originKind 'wakeup', B-3d90), the context Codex adds (originKind 'program-note', B-2057); for a record nobody marked typed: a CLI
//                 synthetic record, or one opening with a CLI / harness tag, a Stop hook's words or what isClaudesOwnText knows
//   command       THE PERSON'S — a slash command they ran (the TUI's own row, in either order of its tags; drawn as the command bubble), or a line
//                 they ran in the program's own shell (`!ls`, shellOf; what it said, a record of its own in Claude Code, is the program's: shellSaid)
//   interrupt     the CLI's interrupt marker «[Request interrupted by user]» / «… for tool use]» (permission-outcome's
//                 census rows Jw / Ud, the binary's user-message markers): a turn was stopped (the person's press or the
//                 product's own stop write the same marker) — the CLI's words, nobody typed it (r2; drawn «Turn stopped», B-3d90)
//   compact       the CLI's compaction summary: its record's own word (`summary`), else isCompactSummaryText — never a typed paste of its head (r2)
//   unknown       nobody can say who wrote it (`whose: 'unknown'`): it was read out of the store of a program that keeps no word of that, and VibeSpace has no note of sending it (src/sent-provenance.js). Never taken for the person's (r20277)
//   tray-answer   THE PERSON'S — their answer from the For you tray (`[For you reply #ut-…]`, inbox-reply-text parseReply)
//   typed         THE PERSON'S — everything else
const PERSON_WHYS = Object.freeze(['typed', 'tray-answer', 'command']);
const OTHER_WHYS = Object.freeze(['attachment', 'note', 'auto-resume', 'notice', 'peer', 'notification', 'interrupt', 'compact', 'unknown']);
const CLI_TAG_RE = /^<(command-name|local-command|task-notification|system-reminder|vibespace-task-context|vibespace-reminder)/; // the renderer's notification shapes (moved here from renderUserMsg)
const STOP_HOOK_RE = /^(?:A session-scoped Stop hook is now active|Stop hook feedback:)/;
const INTERRUPT_RE = /^\[Request interrupted by user(?: for tool use)?\]/; // permission-outcome rows Jw / Ud, letter for letter (test-message-origin pins it to the census)
const COMMAND_NAME_RE = /<command-name>\s*\/?([^<\s][^<]{0,250})<\/command-name>/;   // any name: a plugin's has a colon in it, others a hyphen or a space
// The other order Claude Code writes a command in (seen in records of 2.1.83 to 2.1.354, their shape alone: 主开发 r16545): the message's tag, the
// name's, what it was given. The record is that and nothing else: words behind it are a person's. With `isMeta` (`isSynthetic` on the stream) it is the
// program's own line about a skill the agent loaded (the newer ones, a `skill-format` tag behind them): a companion of the turn, which nobody typed
// (message-manager META_NOTE_RE)
const COMMAND_RECORD_RE = /^<command-message>[^<]*<\/command-message>\s*<command-name>\s*\/?[^<\s][^<]{0,250}<\/command-name>\s*(?:<command-args>[\s\S]*<\/command-args>\s*)?(?:<skill-format>[^<]*<\/skill-format>\s*)?$/;
const SKILL_HEAD_RE = /^<command-message>[^<]*<\/command-message>\s*<command-name>[^<]*<\/command-name>\s*(?:<skill-format>[^<]*<\/skill-format>\s*)?/;
/** the skill a record nobody typed says was loaded → {name, rest: what stands behind its tags}, or null */
function skillLoadedOf(m) {
  const s = m && m.synthetic && !m.typed && !m.originKind ? textOf(m).trim() : '', head = SKILL_HEAD_RE.exec(s), name = head && COMMAND_NAME_RE.exec(head[0]);
  return name ? { name: name[1].trim(), rest: s.slice(head[0].length).trim() } : null;
}
/** a command's record → {name (no slash), args: up to the LAST closing tag, for what it was given may hold one (to the end where the record was cut before
 *  it)}, or null where no name stands in it */
function commandOf(text) {
  const s = String(text || ''), name = COMMAND_NAME_RE.exec(s), from = s.indexOf('<command-args>'), to = s.lastIndexOf('</command-args>');
  return name ? { name: name[1].trim(), args: from >= 0 ? s.slice(from + 14, to > from ? to : undefined).trim() : '' } : null;
}
// A LINE THE PERSON RAN IN THE PROGRAM'S OWN SHELL (`!ls`, row B-59eb): Claude Code writes the line and what it said as two records of their own, Codex both in
// one (its source of 2026-12: codex-rs/core/src/user_shell_command.rs). Each is the record and nothing else: words behind it are a person's. ONE TEXT in three
// files, letter for letter (test-message-origin holds them equal): src/turn-state.js and src/local-index.js import nothing
const CX_SHELL = ['<user_shell_command>\n<command>\n', '\n</command>\n<result>\n', '\n</result>\n</user_shell_command>'];
/** → {line, said: what Codex's record says came of it, '' in Claude's}, or null */
function shellOf(text) {
  const s = String(text || '').trim(), mid = s.startsWith(CX_SHELL[0]) && s.endsWith(CX_SHELL[2]) ? s.indexOf(CX_SHELL[1]) : -1;
  const own = mid < 0 && s.startsWith('<bash-input>') && s.indexOf('</bash-input>') === s.length - 13;
  const line = (own ? s.slice(12, -13) : mid > 0 ? s.slice(CX_SHELL[0].length, mid) : '').trim();
  return line ? { line, said: own ? '' : s.slice(mid + CX_SHELL[1].length, -CX_SHELL[2].length) } : null;
}
/** what Claude Code's record says such a line said → its words ('' where it said nothing), or null where it is no such record. A tag in the words stays
 *  theirs: the two parts meet where the one's end first stands right before the other's beginning */
function shellSaid(text) {
  const s = String(text || '').trim(), meet = s.startsWith('<bash-stdout>') && s.endsWith('</bash-stderr>') ? /<\/bash-stdout>\s*<bash-stderr>/.exec(s) : null;
  return meet && [s.slice(13, meet.index), s.slice(meet.index + meet[0].length, -14)].map((x) => x.replace(/^\n+/, '').trimEnd()).filter(Boolean).join('\n');
}
/** …and as the person typed it, `/name` and what it was given, or `!` and the line; '' where it is neither */
const commandWords = (text) => { const sh = shellOf(text), c = sh ? null : commandOf(text); return sh ? `!${sh.line}` : c ? `/${c.name} ${c.args}`.trim() : ''; };
/** the words of a person's message as they typed them: a command without its tags; any other `raw`, as it stands */
const typedWordsOf = (m, raw) => (m && m.role === 'user' && personRow(m).why === 'command' && commandWords(raw)) || raw;
/** …as a rewind gives them back to the box → {text, command: it is one, so its words here go before the program's own record of it}. `m` null: the message
 *  is not at hand (a page loaded again before the answer, further back than what it has read), and `raw`, the program's answer, says it by its shape */
function wordsBack(m, raw) { const text = typedWordsOf(m || { role: 'user', content: [{ type: 'text', text: raw }] }, raw); return { text, command: text !== raw }; }
function personRow(m) {
  const r = m && typeof m === 'object' ? m : {};
  const other = (why) => ({ person: false, why });
  if (r.imageAttachment) return other('attachment');
  if (userNoteOf(r)) return other('note');
  if (r.originKind === 'auto-resume') return other('auto-resume');
  const text = textOf(r);
  if (r.originKind === 'peer-message') return other(isVibespaceNotice(r.peerFrom, text, r.peerVia) ? 'notice' : 'peer');
  if (r.originKind === 'task-notification') return other('notification');
  if (r.originKind === 'wakeup') return other('notification'); // B-3d90 (3): the CLI's scheduler's own prompt (wakeupSource: a scheduled wake-up, a /loop fire)
  if (r.originKind === 'program-note') return other(r.programNote === 'stopped' ? 'interrupt' : 'notification'); // B-2057: a note Codex left in a person's place (codex-turns programsNote)
  if (r.summary === true) return other('compact');   // (its record says so: src/message-manager.js userRecordOf)
  const s = text.trim();
  if (!r.typed) {
    // (before the stream's own word for «nobody typed it», `synthetic`: the same card live as when it is read again)
    if (isCompactSummaryText(s)) return other('compact');
    if (r.whose === 'unknown') return other('unknown');   // (before every shape that would make it the person's)
    if (r.originKind === 'local-command' || /^<command-name\b/.test(s) || (!r.synthetic && COMMAND_RECORD_RE.test(s)) || (!r.synthetic && shellOf(s))) return { person: true, why: 'command' };
    if (r.synthetic || CLI_TAG_RE.test(s) || STOP_HOOK_RE.test(s) || shellSaid(s) !== null) return other('notification');
    if (INTERRUPT_RE.test(s)) return other('interrupt');
    if (isClaudesOwnText(s)) return other('notification');
  }
  if (parseReply(text)) return { person: true, why: 'tray-answer' };
  return { person: true, why: 'typed' };
}

/** A text's beginning on one line: more than `max + 1` characters of it, or all of it. A preview goes through no more of a long message than it shows (row B-88e9: a window's answer previews every message
 *  of a person's in the list) */
function headLine(text, max) { for (let n = max * 8; ; n *= 8) { const s = text.slice(0, n).replace(/\s+/g, ' '); if (n >= text.length || s.length > max + 1) return s; } }

function turnPreviewOf(m, max = 60) {
  const raw = textOf(m).trim();
  if (!raw) return null;
  const who = personRow(m);
  const other = who.person ? {} : { other: who.why }; // the minimap's list folds it (lane minimap-person-rows)
  const note = who.why === 'note' ? userNoteOf(m) : null;
  if (note) return { preview: '', note: note.what, ...other };
  if (!who.person && isCompactSummaryText(raw)) return { preview: COMPACT_PREVIEW, isCompact: true, ...other }; // never on the person's row: a typed paste of the head is their words (r2)
  const out = who.why === 'notification' ? shellSaid(raw)?.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '').trim() : null; // what a line in the terminal's shell said, without its tags and its colours
  if (out === '') return { preview: '', ...other };   // …nothing: the list says so in the reader's language
  const said = who.why === 'tray-answer' ? String(parseReply(textOf(m)).reply || '').trim() // the answer, never the tray's marker + quote
    : who.why === 'command' ? commandWords(raw) // the command as the person typed it, never its tags
    : out || '';
  if (who.why === 'tray-answer' && !said) return null;   // a picture alone answered the card: no words, as a message that is a picture alone
  const s = headLine(said || raw, max);
  if (s.length <= max) return { preview: s, ...other };
  const cut = s.lastIndexOf(' ', max);
  return { preview: (cut > max / 2 ? s.slice(0, cut) : s.slice(0, max)) + '…', ...other };
}

module.exports = { NOTE_MARKER, NOTE_TAGS, COMPACT_PREVIEW, PERSON_WHYS, OTHER_WHYS, noteKindOfText, userNoteOf, personRow, skillLoadedOf, commandOf, shellOf, shellSaid, typedWordsOf, wordsBack, turnPreviewOf, isCompactSummaryText, isPictureLine, isClaudesOwnText };
