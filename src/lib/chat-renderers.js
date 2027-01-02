/**
 * ChatRenderers — extracted rendering methods from ChatView.
 * Handles all message rendering, linkification, wrap toggles,
 * and open-in-editor functionality for the chat interface.
 */

import { Marked } from 'marked';
import { sanitizeHtml } from './safe-html.js'; // THE one sanitizer for agent / peer / file HTML (no CSS, no product classes, no forms)
import { mountDiagrams } from './mermaid-render.js'; // lane chat-mermaid: THE one door that draws a ```mermaid fence (self-hosted, sanitized)
import { mountChatPictures, pictureOrigin } from './md-images.js'; // r5721 unit two (主开发 r5882): a message's pictures, from the conversation's folder
import { diagramFences, mayHoldDiagram, isMermaidLang } from './mermaid-model.js';
import { escHtml, copyText, showContextMenu, showToast, absUrl, onOutsidePress, fetchJson, pressSays, formatSize, createModalShell } from './utils.js';
import { pressVerdict } from './press-arm.js'; // B-54e3 unit 6: a box opened under a press — its Allow counts once it sat still
import { routeErrorText } from './channel-words.js'; // B-f37d C4a: a stored id under older mail not read is said by its own code
import { sandboxCardWords, afterErrorWords, noticeWords, asksCardWords } from './notice-words.js'; // lane lg-providers (r6384): the command sandbox card in the reader's language
import { poolMarkUnsavedWords, jumpNoticeWords, wrapperWords, rowWords, skippedToolWords, skippedToolAnswered } from './notice-words.js'; // B-4373 unit C: a conversation's pool mark not saved, in the reader's language
import { agyErrorWentOnWords } from './notice-words.js'; // B-f3d9 U2a (主开发 r10243 (3)): an error inside a turn that went on, in the reader's language
import { byLead } from '../lead-answer.js';   // PURE: whose an answer to a question is
import { whoLine } from './who-asks-view.js';   // who asks, on every card that waits for the person
import { yesOf, rowOf, reachOf } from '../who-asks.js';   // PURE: …and how far its plain yes goes
import { stepErrorWords } from './notice-words.js'; // B-f3d9 U3 (主开发 r10543 line 2): an error step Antigravity gave no words for, in the reader's language
import { waitChipTitle } from './wait-words.js'; // B-f3d9 U2b (主开发 r10243 (2)): a wait's words — the running turn's age and the starts the stream showed
import { track } from './telemetry-client.js';
import { renderCodeBlock, rehighlightCodeBlock, stripAnsi, getHljsLanguages } from './highlight.js';
import { UI_ICONS } from './icons.js';
import { commandDrivesBrowser, toolCommandText } from '../browser-trace.js'; // agent browser P5 (§4.5 / D35): which shell calls carry an action trace
import { commandTouchesChannels } from '../channel-touch.js'; // §26 (B-099e): a shell call running vibespace-channels carries the witness's box
import { describeAgentCommand, agentCommandText, vendorBypassOf, alwaysOfferFor, updatesText, rulesText, folderOfferFor, FOLDER_PROMPT_AT } from '../agent-tool-rules.js';
import { rewindPointOf } from '../rewind-door.js'; // PURE (B-437e): where «Rewind to here» is drawn
import { requestPhrases } from '../command-words.js'; // PURE (lane door-healthy-chat): a request in a person's words — «install python-docx · read 3 files» // lane L: VibeSpace's own tools in plain words + the widened (or narrowed / withheld) Always Allow; r6: the ONE offer the server also sends (F6) + every update in words (F5)
import { capsOf } from '../backend-caps.js';
import { isAgentMemoryPath, backendFeatureCaps, initHealthIssues, initHealthLabel, initFrameOf, subagentView } from './agent-meta.js';
import { subagentCardHtml, isSubagentToolRow, markConversationLinks, conversationLinksHtml, fmtElapsed } from './subagent-card.js'; // lane agy-subagent-cards: the card an Antigravity subagent shows + conversation:// links (PURE)
import { createBackendIconHtml, getBackendMeta } from './agent-meta.js';
import { t, tc } from './i18n.js';
import { techFoldHtml } from './plain-words.js'; // B-e243: the vendor's words under «Details» — the tree's one fold
import { fsErrorText, ATTENDED_HEADERS } from './file-explorer-ops.js'; // lane file-preview-mount: a refusal the hub sent as a CODE (storage_sync_refused …) in the reader's words
import { num, stampAt, durationMark } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { labelsIn } from '../acp-form.js'; // PURE: which choices a joined answer holds (a label may hold a comma itself)
import { stripSetModelBackticks } from '../model-echo.js'; // the ONE /model echo spelling (PURE, shared with chat-view + the server)
import { searchQueryOf } from '../search-card.js'; // shared with the server (CJS pulled into the bundle, like task-color-seq.js)
import { pathRe as sharedPathRe, cleanPath as sharedCleanPath, isTrailing, fileUrlPath, hrefPath, CJK_PUNCT, SEG, looksRelPath, relCandidates } from '../path-linkify.js'; // PURE: where a path ENDS (CJK punctuation too, 2026-09-10); a file: URL / an anchor's href as a path (lane agy-links-file-url)
import { linkMask, pathMask, maskedLinkNote, fwGroupsSrc, fwFloor, URL_STOP, URL_LETTER_RE } from './foryou-links.js'; // lane mask-value-shape: a link a belt masked inside is WORDS + the note (one rule with For you); r5: THE full-width pairs a URL token holds
// lane mask-value-shape r3 (D, F, I): a PATH token for the masked-path pass — anchored on its `/` (never mid-word, never inside a scheme's
// `//`), ending at a blank, a quote, `<>`, a backtick or a CJK punctuation mark (path-linkify CJK_PUNCT, the one set): linear
const CJK_STOP_RE = new RegExp('[' + CJK_PUNCT + ']');
const MARK_WORD_RE = /redacted|vault/i;   // r4: maskedLink finds nothing without one of these words (its own gate, case-folded: a superset)
const MASKED_PATH_RE = new RegExp('(?<![\\w:/.~])(?:~|\\.{1,2})?/(?:\\[vault:[^\\]\\[\\s<>"\']{1,440}\\]|' + SEG + ')*', 'g');
// r4 (M3, m5): THE URL run of the text road — the token ends at a CJK punctuation mark (the For-you grammar's own stop), a whole vault mark
// rides inside it (`https://x-access-token:[vault:gh/tok]@github.com/…`), ONE trailing `]` as before (an ordinary URL's is shed by cleanPath).
// r5 (M1): a CJK mark now ENDS an ordinary URL on both chat roads (the base ran on: `…/x，然后点` linked the comma and the words) — EXCEPT a
// BALANCED full-width pair inside the token (foryou-links FW_PAIRS: `…/wiki/東京（都）` stays ONE link, as the base's markdown drew it)
// r7 (M8): the run stops only at foryou-links URL_STOP (CJK sentence punctuation, an unpaired full-width bracket) — a dash, a curly quote,
// an ellipsis or a wave dash INSIDE a URL stays in it (r4–r6 cut `…/wiki/Mexican–American_War` at its en dash); at the END it is shed (_urlEnd)
const URL_RUN_CH = '(?:[^\\s<>"\')\\]&' + URL_STOP + ']|&amp;)';
const URL_RUN_RE = new RegExp('(https?:\\/\\/(?:\\[vault:[^\\]\\[\\s<>"\']{1,440}\\]|' + URL_RUN_CH + '|' + fwGroupsSrc(URL_RUN_CH) + ')+\\]?)', 'g');
// r6 (m6): where an autolink's words END on the markdown road — at the first UNPAIRED CJK punctuation mark (a balanced full-width pair stays
// inside, r5 M1); anything else is marked's to judge (its balanced-paren / apostrophe / trailing rules) — sticky, linear
const CJK_CUT_AT = new RegExp('(?:[^' + URL_STOP + ']|' + fwGroupsSrc('[^' + URL_STOP + ']') + ')*', 'y');   // r7 (M8): the ONE stop set
// r7 (M8): a CJK_PUNCT member that is NO stop (a dash, a curly quote, the ellipsis, the wave dash …) — shed from a run's END on the markdown
// road (marked keeps a trailing `”`); ASCII trailing punctuation stays marked's own rule (its balanced parens)
const TRAIL_ONLY_RE = new RegExp('(?![' + URL_STOP + '])[' + CJK_PUNCT + ']');
const SCHEME_AT = /https?:\/\//gi;
// r6 (m7): a masked run's NOTE never sits inside a verbatim block (a <pre>, a code element) — the block reads exactly as written (a copy of it
// copies the command), the note follows it. One pass over the rendered HTML, only when a note is in it (notesAfterBlocks)
// THE SCHEME (src/internal-link.js — lane setting-doors pick 1's settings, lane login-request-card piece 1's conversation and desktop):
// an anchor whose href IS a link of the scheme — marked's output BEFORE the sanitizer (which keeps no unknown scheme):
// `[x](vibespace://…)`, `<vibespace://…>`, a raw <a>; inside code marked writes `&lt;a`, so only real tags. A target the grammar takes
// becomes the fragment mark the sanitizer keeps; after linkify that anchor becomes OUR span — only where the renderer's option is on.
const VS_HREF_RE = /(<a\b[^>]*?\shref\s*=\s*)(?:"(vibespace:\/\/[^"]*)"|'(vibespace:\/\/[^']*)')/gi;
// THE EXACT-TAG LAW (主开发 2026-11-15, the verifier's F4): a pass that rewrites a SANITIZED anchor accepts only the open tag the tree's own
// rewrite + sanitizer produce, every byte accounted for — for an in-page `#vs-…` href that is `<a href="…">` and nothing else (safe-html's
// hook adds target / rel only to other hrefs). An anchor carrying anything more stays the sanitizer's inert in-page anchor: an engine
// older than mid-2025 writes a raw `>` inside an attribute value, and a «not a greater-than sign» run would end the tag inside it
const SANITIZED_ANCHOR_OPEN_RE = /^<a\x20href="([^"]*)"(?:\x20title="[^"]*")?(?:\x20target="_blank"\x20rel="noopener noreferrer")?>/;   // (\x20: a pattern READS an anchor, it makes none — test-path-linkify's anchor-site census)   // THE EXACT-TAG LAW: the tree's own anchor, byte for byte
const VS_ANCHOR_RE = new RegExp('<a\\x20href="((?:' + VS_MARKS.map((m) => m.replace(/[-#]/g, (c) => '\\' + c)).join('|') + ')[^"]*)">([\\s\\S]*?)<\\/a>', 'g');   // the exact-tag law, every target's mark
// the bare pass's PLACEHOLDER for a conversation / desktop door (text only, so every later pass skips it — _linkifyBareText); the
// after-pass draws it (vsLinkHtml: the icon, the real name, the unknown chip)
const VS_BARE_RE = /<span class="chat-link-vs" data-vs-kind="(conversation|desktop|team)" data-vs-ref="([^"]*)">([^<]*)<\/span>/g;
/** THE STREAMING FRAME's tail (主开发 12:21Z): the LAST bare door's placeholder, when the raw text ends with that very run (nothing after
 *  it yet), goes back to words — the next frame draws it once a character follows. Labelled links need their `)` to be links at all. */
function streamTailWords(html, text) {
  const tail = /(?:^|[^\w/.])(vibespace:\/\/[A-Za-z]*(?:\/[A-Za-z0-9_.:~-]*)?)$/i.exec(String(text || ''));
  if (!tail) return html;
  let last = null;
  for (const m of html.matchAll(VS_BARE_RE)) last = m;
  if (!last || tail[1] !== last[3]) return html;   // the door ENDS at the text's end (a full stop after it is a character that follows)
  return html.slice(0, last.index) + `<span class="chat-link-words">${last[3]}</span>` + html.slice(last.index + last[0].length);
}
const NOTE_SPAN_RE = / ?<span class="chat-link-note masked-link-note">([^<]*)<\/span>/g;
const BLOCK_RE = /<pre\b[^>]*>[\s\S]*?<\/pre>|<code\b[^>]*>[\s\S]*?<\/code>/gi;
export function notesAfterBlocks(html) {
  if (typeof html !== 'string' || html.indexOf('chat-link-note') < 0) return html;
  return html.replace(BLOCK_RE, (blk) => {
    const notes = [];
    const body = blk.replace(NOTE_SPAN_RE, (m, words) => { if (!notes.includes(words)) notes.push(words); return ''; });
    if (!notes.length) return blk;
    return /^<pre/i.test(blk)
      ? body + notes.map((w) => `<div class="chat-link-note masked-link-note">${w}</div>`).join('')
      : body + notes.map((w) => ` <span class="chat-link-note masked-link-note">${w}</span>`).join('');
  });
}
// r4 (M4) → r9: a token's tail is shed by a backward walk over path-linkify's ONE trailing set (isTrailing); cleanPath is that walk too
import { mcpParts } from './chat-run-summary.js';
import { chatLinkOf, settingLinkOf, vsLinkOf } from './card-doors.js'; // lane card-door-in-chat: THE boundary — the chat's own links only, never a card's door; lane setting-doors pick 1: a link to one setting opens it
import { splitLinks, hrefTarget, markOf, targetOfMark, runRe as vsRunRe, runFloor as vsRunFloor, hasScheme as hasVsScheme, MARK_PREFIXES as VS_MARKS } from '../internal-link.js'; // PURE (CJS): THE scheme's ONE grammar — every target (settings, conversation, desktop), the marks, the runs
import { clearedLineHtml, CLEARED_LINE_CLASS } from './chat-cleared.js'; // row B-8656: the line between two conversations of one chat
import { vsLinkHtml, pressInternalLink, internalLinkMenu, pressOwnCard, ownCardHere } from './internal-link-door.js'; // lane login-request-card piece 1: THE drawing of a conversation / desktop link + the page's door (registered at boot)
import { isSettingKey } from './settings-schema.js'; // lane setting-doors pick 1: THE client's schema test — a link only when the key IS a row
import { assistantNoteOf, noteSentence, toolResultSentence } from './chat-run-summary.js'; // lane S3: text addressed to the ASSISTANT is a note, harness bookkeeping in a tool result is a sentence
import { isVibespaceNotice, noticeCardView, impersonatesVibespace } from '../notification-senders.js'; // lane S3: a VibeSpace notice is titled "VibeSpace · …", never `Message from "…"`; S3 verify F3: decided by the record's PATH (`peerVia`), never its sender's name or first sentence
import { markProofCardFacts } from './account-wall-words.js'; // 主开发 r7418: the proof's cards — a short head of their own words + the whole sentence, translated
import { handbackFacts } from '../browser-takeover.js'; // lane S3: the handback card's title, read back by the module that wrote the words
import { ownResumable, startNoteWords, startSaid } from '../browser-fact.js'; // lane browser-resume B (§3.9): the newest end card of the conversation's own browser offers Resume when THE fact says it can
import { wakeFacts as channelWakeFacts, refOf as channelRefOf, splitLead as channelSplitLead } from '../channel-ref.js'; // B-c127: a channel notice names its conversation (THE NAME LADDER) and opens it with one click
import { handoverFacts } from '../stash-summary.js'; // 2026-09-28: the hand-over card's title + the notices behind its expander, read back by the module that wrote the words
import { drawnSidesOfBase64 } from '../image-attach-rule.js'; // row B-f15b (PURE, bundled): the sides a picture is drawn with, out of its own first bytes
import { encodedCommandOf } from '../encoded-command.js'; // lane machine-card-fold: a PowerShell -EncodedCommand drawn as the script it runs (PURE, bundled)
import { revealParts as hiddenPartsOf } from '../hidden-chars.js'; // …its hidden characters as visible U+XXXX marks (THE one set)
import { machineLineOf, machineCardOf } from './chat-run-summary.js'; // lane machine-card-compact: a Machines card's ONE line inside its machine's group (PURE); lane exit-card-margin: a run card's words
import { exitCallCardOf } from './chat-run-summary.js'; // lane exit-calls-in-history: a vibespace-exit Bash call drawn as its machine card (PURE)
import { outputPreview, cmdFold } from '../exit-reach.js'; // lane-exit-run-output E3: the command card's first lines of output (stderr first) + "Show output" (PURE, bundled)
const noticeFacts = (body) => handbackFacts(body) || handoverFacts(body) || channelWakeFacts(body) || markProofCardFacts(body, { t });   // 主开发 r7418 (1) (2): the reset mark's proof cards, read back in the page's language   // ONE facts hook per producer, tried in order; null = the generic rules
// PURE builder (CJS pulled into the bundle, like ssh-key-format.js) — the
// codex multi-agent collab rows (B-7473). Escaper/translator/icons are
// injected so the whole surface is unit-testable outside a browser.
import { collabRowsHtml, collabReportHeadText, collabRowTitle } from '../collab-row.js';
// PURE builder for claude's OWN agent→user channel (--brief: SendUserMessage /
// SendUserFile). Same contract as collab-row: esc/t/icons injected, so the
// escaping is provable in a unit test rather than reviewed by eye.
import { userChannelKind, userChannelRecord, userMessageCardHtml, userFileCardHtml } from '../user-channel.js';
import { stallWords } from '../workflow-disk.js'; // PURE: a stalled Workflow run's words — the View Workflow window reads the same function
import { clearedText } from './record-clear-ui.js'; // the .197 integration: a CLEARED group card's words (the device's language)
import { GROUP_ADAPTER_ID } from '../channel-groups.js'; // lane group-report-card: a group card's group opens its window (the group namespace, never a registry adapter id)
import { askTarget, askSubject, askState, isWaiting, helperAskHead, helperAskSettledWords, mainAskSettledWords, lateAllowWords, letByWords, helperLabelOf, agentStatusWords, isStopRejection, isSubTerminated, callEndOf, hiddenCharsOf, revealParts, revealHidden, secondPressVerdict } from '../helper-ask.js'; // PURE (lane S1): a helper's permission ask; r6: the whole subject (F3) + the hidden-character screen and the second press (F7) — its card's words, a stopped helper's chip
/** THE END OF A CALL WITHOUT A RESULT OF ITS OWN, in this page's language (B-1b6a — src/helper-ask.js callEndOf, the one question): null = an
 *  ordinary result, or an error. «Not run» here is a call of the agent's; the Outbox's «Not run» is another thing with words of its own. */
const callEnd = (block, permission) => { const e = callEndOf(block, permission || null, t); return e && e.why === 'not-run' ? { ...e, text: tc('call', 'Not run') } : e; };
/** A browser step that VibeSpace refused by itself, because the person drove that browser (lane J r2's words, on the request's line and on the card) */
const staleStepText = (staleBy) => (staleBy.moment === 'handback'
  ? t('Not run — it waited while you drove the browser and the page changed. The agent re-plans from the handback.')
  : t('Not run — you took over the browser, so this step went stale. The agent re-plans after you hand back.'));
/** THE HEAD OF AN ERROR (row B-e711): a call that somebody refused says so where no request on the card does, as on every page read from the
 *  conversation's file: in the words that the request's line has for it, a question's too. With a request that line says it, and any other
 *  failure is an «Error». */
const errorHead = (block, permission) => (!block.refused || (permission && permission.resolved) ? t('Error')
  : block.staleBy ? staleStepText(block.staleBy) : block.toolName === 'AskUserQuestion' ? t('Not answered') : t('Denied'));
/** The css class of a settled permission's words (verify r5): green for allowed, red for a refusal, grey for unknown. */
const permissionClassOf = (w) => (w && w.cls === 'allowed' ? 'chat-permission-allowed' : w && w.cls === 'unknown' ? 'chat-permission-unknown' : w && w.cls === 'stopped' ? 'chat-permission-stopped' : 'chat-permission-denied');
// THE one reset-credit confirm dialog (design-reset-credits p2): the wall card /
// the auto-resume arm card that carries a stored-credit offer gets its button
import { openResetCreditDialog, fmtInstant } from './reset-credit-dialog.js';
import { resetCreditCardView } from '../reset-credit.js';
import { startCardText, endCardText, endCardReplays, framesGoneText } from './browser-session-words.js'; // 2026-09-27: a browser session's start / end card — the words shared with the live view and the replay window
import { btn as textBtn } from './channel-chrome.js'; // the house text button (`mounts-btn`): a button says what it does
import { renderArtifactCard, patchArtifactCard, showInPorts } from './artifact-card.js'; // lane artifacts-model: a deliverable's ONE card (patched in place)
import { renderProposalCard, patchProposalCard } from './browser-proposal-card.js'; // lane browser-propose: the agent's proposal, ONE Approve (patched in place)
import { enterRow } from './resume-pacer.js'; // row B-8c35: the window that a conversation runs in
import { peerCore, peerCardFold, demoteHeadings, PEER_FOLD_SETTING } from './peer-card-model.js'; // lane peer-card-fold: the ONE fold verdict + preview + demoted headings
import { personRow, skillLoadedOf, commandOf, shellOf, shellSaid, typedWordsOf } from '../assistant-note.js'; // PURE (lane minimap-person-rows): THE verdict «did the person type this record?» — the minimap's list folds by the same one
import { readMark, unmarked, mayBe } from '../to-user.js';
import { parseReply as parseInboxReply } from '../inbox-reply.js'; // PURE: the For-you reply's marker + quote block (design-user-inbox-reply D1.8) — text-derived, so live and history agree

// WHAT A PERSON TYPED IS TEXT (row B-59eb; 主开发 r16472): its markdown is drawn as ever, its markup is not read. A tag (`<i>`, the `<string>` of
// `Map<string>`), a comment, an entity (`&lt;`) or a line in the form of a link's definition (`[note]: …`) left the bubble without a word, or became
// something else in it; each stands there as it was typed now, as it does in the message list and in a confirm that quotes it. The one form still
// read is an address in angle brackets, `<https://…>` or `<a@x.example>`: a link (`<file:line>` is a name). A line that begins with a tag no longer ends the paragraph
// above it either, unless a table begins there. An address, a link's title and a picture's words stay as marked reads them, an entity in them too
// marked reads a text over again for each sign in it that may begin something: a paste whose reading would hold the page is not read, it stands as words. All of
// one message is paid from ONE SUM, each thing at what it was measured to cost. Paid before a text (a paragraph, a list's item, a heading, a cell, the words in bold)
// is read: what its signs and its length tell (typedCost). Paid as it is read: emphasis, an address, an e-mail address, for what marked goes over to find their end;
// each place in a text and each block marked stops at; a table by its rows; what stands in a list's item or in a quote by its lines. A text that takes more than is
// left stands as words, and what comes behind it shares half as much. In a text a form nobody weighed is held twice: by THE CLOCK, asked at each of those stops, past
// TYPED_HOLD the sum counts as spent; and by THE LENGTH, for what marked does between two stops: a text longer than TYPED_LONG is not read, whatever stands in it.
// A block is held by neither while it is read: a list, a quote and a table are one step each. So their time grows as the message does and no faster (THREE), and a
// message of more than TYPED_LINES lines has no lists
// AN AGENT'S TEXT, AND A PEER'S, IS READ AT THE SAME PRICES (row B-45c9; the names say «typed», which they were made for): code pasted without a fence, a few thousand
// lines of it in one paragraph, held every page that drew it for seconds, at each drawing. Its markup is read, as ever: where nothing goes over a limit the reader below
// says letter for letter what marked says. In this file `marked` is that reader
const TYPED_READ_MAX = 2e8, TYPED_LONG = 20000;   // about nanoseconds of a test machine: a fifth of a second; characters
const TYPED_HOLD = 1000;   // milliseconds from a message's first block
const TYPED_LINES = 60000;   // marked makes four rules anew for each item of a list: about a fifth of a second
const TYPED_DEEP = 50;   // lists and quotes in one another, emphasis in emphasis: what stands deeper is words
let typedRead = [];   // the tokens of the message read last (its open fences are looked for in them: it is read once)
let typedLeft = TYPED_READ_MAX, typedMost = TYPED_READ_MAX, typedUntil = Infinity;   // the message being read; an address that runs on across a CJK mark is read anew (_cjkAutolink) from what its message left
const typedNow = () => performance.now();
/** a picture written into the text: the letters of its data hold no sign, and the length of ONE such address does not count toward TYPED_LONG */
const PICTURE_DATA = /(?:!\[[^\[\]]*\]\(|<img\b[^<>]*?\ssrc=["']?)(data:image\/[\w.+-]+(?:;[\w=-]+)*,[A-Za-z0-9+/=%]*)/i;
/** pays; true where the sum is spent, or the time is up (then nothing is left for what comes behind, either) */
function typedSpent(cost) {
  if (typedNow() > typedUntil) typedLeft = typedMost = 0;
  return (typedLeft -= cost) < 0;
}
/** what a text costs by the signs in it that take its whole length, or their own, each at what it was measured to (2026-12-23, texts of 4 000 to 64 000 characters) */
function typedCost(src) {
  if (src.length > TYPED_LONG && src.length - (PICTURE_DATA.exec(src)?.[1].length || 0) > TYPED_LONG) return Infinity;
  const ticks = new Set(); let far = 0, near = 0;   // far: times the text's length
  for (const { 0: sign, 1: gap, 2: slash, 3: run, 4: escaped, 5: blanks, 6: bang, index } of src.matchAll(/(?:\\|(?<! ) {2,})(\n\s*)|(\\?)(`+)|\\(\S?)|\]\((\s*)|(!?)\[(?=(?:\\.|\[(?:\\.|[^\[\]\\])*\]|[^\[\]\\`])*`)|~+|<[!?]?/gu)) {
    if (gap) near += index + sign.length === src.length ? 2.5 * sign.length ** 2 : 3 * gap.length * (gap.split('\n').length - 1);   // a line break: all the blanks behind it are read, at each such break among them; where nothing else follows it is none, and each blank before it is a place to stop at
    else if (run) { ticks.add(run.length); far += 0.15 * (run.length + 1) / 2 + (slash && run.length > 1 ? 11 : 0); }   // the first of a run behind a backslash is a sign, what is left of the run closes nothing
    else if (escaped !== undefined) far += /[\p{P}\p{S}]/u.test(escaped) ? 0.15 : 0;
    else if (blanks !== undefined) { far += 8 * (blanks.length + 1); near += 2.5 * blanks.length ** 2; }   // a link's title may begin behind each of the blanks before its address
    else if (bang !== undefined) far += bang ? 40 : 20;   // code in a link's words, be it behind a bracket in them: its `]` ends nothing, the words are looked for to the end, twice (a picture's four times)
    else far += sign[1] && sign[0] === '<' ? 2 : sign === '<' ? 0.15 : 5;   // a comment, a declaration, an instruction: its end is looked for in all that follows
  }
  return near + (far + 11 * ticks.size) * src.length;   // code: of the runs of one length only the last can miss its end
}
const typedWords = (raw) => ({ type: 'text', raw, text: escHtml(raw) });
/** …of a text that was given up: as it was typed, also where a link in it had been rewritten before it was read (subagent-card.js markConversationLinks) */
const givenUp = (raw) => typedWords(raw.replace(/\]\(#vs-conversation-([0-9a-f-]{36})\)/g, '](conversation://$1)')), typedRest = (raw) => ({ type: 'paragraph', raw, text: raw, tokens: [givenUp(raw)] });
function typedInline(src, tokens = []) {   // `this`: marked's lexer
  const from = tokens.length, deep = this.typedIn || 0, { typedStar } = this, within = { ...this.state };
  if (typedStar) { this.typedStar = null; typedStar(src); }   // the words in emphasis: marked has found its end
  else if (typedLeft < 0) typedLeft = typedMost /= 2;   // the blocks took more than there was
  const names = this.typedNames ??= Object.keys(this.tokens.links || {}).length, brackets = names && src.split('[').length - 1;   // (marked has every definition before it reads the first text)
  typedLeft -= names * (50 + 5 * brackets) + 0.3 * brackets * src.length;   // the names an agent's text gives its links: marked lists them for each text and looks through them at each bracket, and writes the text anew for one it finds
  const cost = typedCost(src);
  if (deep < TYPED_DEEP && cost <= typedLeft) {
    typedLeft -= cost; this.typedIn = deep + 1;
    try { Object.getPrototypeOf(this).inlineTokens.call(this, src, tokens); } finally { this.typedIn = deep; }
    if (typedLeft >= 0) return tokens;
    tokens.length = from; typedLeft = typedMost /= 2; Object.assign(this.state, within);   // it took more than was left: it stands as words (a tag in it opens nothing), and what comes behind it shares half as much (so all of it is twice the sum at most)
  }
  tokens.push(givenUp(src));
  return tokens;
}
function typedBlocks(src, tokens = []) {   // …and what stands in a list's item or in a quote: marked has read its lines, and reads them again for each such block in it
  const deep = (this.typedDeep || 0) + 1, cost = 3000 * src.split('\n').length + 10 * src.length;
  if (deep < TYPED_DEEP && cost <= typedLeft) {
    typedLeft -= cost; this.typedDeep = deep;
    try { return Object.getPrototypeOf(this).blockTokens.call(this, src, tokens); } finally { this.typedDeep = deep - 1; }
  }
  tokens.push(typedRest(src));
  this.state.top = true;   // as marked's own leaves it: what stands behind the list is a paragraph again
  return tokens;
}
// where a line may end the paragraph above it: marked's own rule is asked there, about that line and the one below it alone. (Asked of all that follows, as marked
// does, it reads the rest of the message for each `-` that stands alone in a line.) A table is asked for in the same two lines, a heading by an underline in 2 000 characters
const TYPED_LINE = /\n(?= *(?:\n|$)| {0,3}[-*_#>`~+1<]|[^\n]*\n {0,3}[-:|])/g, TWO_LINES = /^[^\n]*(?:\n[^\n]*(?:\n|$)|$)/, UNDERLINE = /\n(?: {0,3}(=+|-+) *(?:\n|$)|\s*\n)/;
// THREE: in its rules for a paragraph, a quote and a table marked looks behind each `~` of a run for the line's end; three begin a fence as well as more do. In the one for a
// block of markup it looks behind each `</pre>` of the last line for a line break that is not there; the end of the text ends the block just as well
const THREE = ({ block, inline }) => ({ inline, block: { ...block, html: new RegExp(block.html.source.replace('[^\\n]*\\n+|$)', '[^\\n]*(?:\\n+|$)|$)'), block.html.flags), ...Object.fromEntries(['paragraph', 'blockquote', 'table'].map((k) => [k, new RegExp(block[k].source.replaceAll('~{3,}', '~~~'), block[k].flags)])) } });
let typedRules = null, typedLists = true;
const mdReader = (markup) => new Marked({ tokenizer: {   // `markup`: an agent's text, whose tags, entities and definitions are read; without it a person's
  space(src) {   // the first rule marked asks in front of every block
    const { lexer } = this;
    if (lexer.inlineTokens !== typedInline) { Object.assign(lexer, { inlineTokens: typedInline, blockTokens: typedBlocks }); typedRead = lexer.tokens; typedLeft = typedMost = TYPED_READ_MAX; typedUntil = typedNow() + TYPED_HOLD; this.rules = typedRules ||= THREE(this.rules); typedLists = src.split('\n').length <= TYPED_LINES; }   // a message begins
    if (src.length < 2 || !typedSpent(3000)) return false;   // marked's own rule goes on (one character handed back here it would take for a line break, and drop)
    typedLeft = typedMost /= 2;
    return typedRest(src);   // the rest of the message, of an item or of a quote
  },
  escape(src) {   // …and at every place it stops at in a text
    const { lexer } = this;
    if (lexer.inlineTokens !== typedInline) { lexer.inlineTokens = typedInline; typedLeft -= typedCost(src); }   // a text by itself: more words of the message read last
    return typedSpent(1000) ? typedWords(src) : false;
  },
  ...(markup ? {
    reflink(src, links) {   // a name that is defined: each time it is asked for, its address and its title are written out, and the page goes over what is written
      const cap = this.lexer.typedNames ? this.rules.inline.reflink.exec(src) || this.rules.inline.nolink.exec(src) : null, to = cap && links[(cap[2] || cap[1]).replace(/\s+/g, ' ').toLowerCase()];
      if (to) typedLeft -= 50 * (to.href.length + (to.title || '').length);
      return to && typedLeft < 0 ? typedWords(src) : false;
    },
  } : { html() { }, tag() { }, def() { },   // no token: the next rule reads the same characters, the last one as words
    autolink(src) { return /^<(?:(?:https?|ftp|file):\/\/|mailto:[^\s<>]+@|[\w.!#$%&'*+/=?^`{|}~-]+@)/i.test(src) ? false : undefined; } }),
  list() { return typedLists ? false : undefined; },
  table(src) {
    const queue = this.lexer.inlineQueue, n = queue.length, is = Object.getPrototypeOf(this).table.call(this, TWO_LINES.exec(src)[0]);
    queue.length = n;   // …asked for its answer alone
    if (!is) return undefined;
    const { 0: raw, 3: rows = '' } = this.rules.block.table.exec(src), cost = 1000 * is.header.length * rows.split('\n').length;   // a short row is filled up to the first one's columns
    typedLeft -= 10 * raw.length;   // gone over for its rows, be it read or not
    if (cost > typedLeft) return undefined;
    typedLeft -= cost;
    return false;
  },
  lheading(src) {   // an empty line comes first, or no such line soon: none
    const head = src.length > 2000 ? src.slice(0, src.lastIndexOf('\n', 1999) + 1) : src, line = UNDERLINE.exec(head);   // whole lines: one that is cut could look like an underline
    typedLeft -= 10 * (line ? line.index : head.length);   // asked at each line of a list's item
    return line?.[1] && (typedLists || line[1][0] === '=') ? false : undefined;   // where no list is read a `-` alone in a line is no underline either
  },
  emStrong(src, masked, prev = '') {
    const { emStrongLDelim: opener, punctuation } = this.rules.inline, is = opener.exec(src);
    if (!is || (is[3] && /[\p{L}\p{N}]/u.test(prev)) || ((is[1] || is[2]) && prev && !punctuation.exec(prev))) return undefined;   // marked's own reasons to look for no end
    const { lexer } = this, pay = lexer.typedStar = (read) => { const runs = read.match(is[0][0] === '*' ? /\*+/g : /_+/g) || []; typedLeft -= 190 * (runs.length + 2) + 6 * runs.join('').length + 8 * read.length + 10 * is[0].length; };
    const token = Object.getPrototypeOf(this).emStrong.call(this, src, masked, prev);   // held against each run of stars or underscores up to the one that closes it (paid before the words in it are read), or to the end
    if (lexer.typedStar === pay) { lexer.typedStar = null; pay(src); }
    return token;
  },
  url(src) {   // marked's rule; in a person's text up to the quote or bracket of a tag it stands in
    const at = (markup ? /^(?:(?:https?|ftp):\/\/|www\.)(?=[a-z0-9-])[^\s<]*/i : /^(?:(?:https?|ftp):\/\/|www\.)(?=[a-z0-9-])[^\s<">]*?(?='\/?>|[\s<">]|$)/i).exec(src);
    if (!at) return false;
    const [link] = at, cutAt = (end) => { const open = link.indexOf('(', link.lastIndexOf(')', end - 1) + 1); return open < 0 || open > end ? end : open; };   // at the first `(` nothing closes
    let cost = 10 * link.length;
    for (let end = cutAt(link.length); cost <= typedLeft && "?!.,:;*_'\"~)".includes(link[end - 1]); cost += 2.5 * link.length) {   // marked takes the marks behind an address off one by one, an entity at once, and reads all of it again for each
      const from = link[end - 1] === ';' ? link.lastIndexOf('&', end - 1) : -1, shut = link[end - 1] === ')';
      end = from > 0 && /^&[a-z0-9]+;$/i.test(link.slice(from, end)) ? from : end - 1;
      if (shut) end = cutAt(end);
    }
    typedLeft -= cost;
    return typedLeft < 0 ? undefined : Object.getPrototypeOf(this).url.call(this, link);
  },
  inlineText(src) {
    const cap = this.rules.inline.text.exec(src);
    if (!cap) return undefined;
    typedLeft -= 6 * /^(?:[`~]+|[^`~])[\w.!#$%&'*+/=?^`{|}~-]*(?:@[\w.-]*)?/.exec(src)[0].length;   // wherever the words are cut an e-mail address may begin, before an `@` at each letter
    return markup ? false : typedWords(cap[0]);   // marked's keeps an entity as one
  },
  paragraph(src) {
    const { paragraph: rule, table } = this.rules.block, ends = (two) => (two[0] === '<' && !markup ? /[:|]/.test(table.exec(two)?.[2] || '') : rule.exec('x\n' + two)[0].length === 1);
    let end = src.length;
    TYPED_LINE.lastIndex = 1;
    for (let at; (at = TYPED_LINE.exec(src)?.index);) if ((typedLeft -= 2000) < 0 || ends(TWO_LINES.exec(src.slice(at + 1))[0])) { end = at; break; }
    TYPED_LINE.lastIndex = 0;
    const raw = src.slice(0, end);
    return { type: 'paragraph', raw, text: raw, tokens: this.lexer.inline(raw) };
  },
} });
const TYPED_MD = mdReader(false), marked = mdReader(true);

// (the escaped apostrophe of a tool's output; a message's own text comes from the sanitizer with the apostrophe raw, and there it ends the address)
const IN_NAME = String.raw`(?:(?![\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}])[\p{L}\p{N}_%]|\/(?!&gt;))`;   // what may follow an apostrophe in a file's name
const FILE_URL_RE = new RegExp(String.raw`(?<![\w/])file:\/\/?(?:(?!&(?:lt|gt|quot|#39(?!;${IN_NAME}));)[^\s<>"'${'`'}])+`, 'giu');

// An href or a link's text read back out of HTML (marked's and the sanitizer's entities, a numeric one) — escHtml'd again
// wherever it is written.
const HTML_ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const unescHtml = (s) => String(s).replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi, (m, d, x, n) => {
  const c = d ? Number(d) : x ? parseInt(x, 16) : -1;
  return c < 0 ? HTML_ENT[n.toLowerCase()] : c <= 0x10ffff ? String.fromCodePoint(c) : m;
});

// Agent-memory files get their own card treatment (user ask: a memory write
// is a different concern than a project write — render "记忆更新 <name>"
// instead of a Write card with a long dotfile path). Full path stays on the
// link's data-path (copy/Ctrl+click unchanged).
/** The bypass door's quiet line (lane bypass-no-prompts, src/server/bypass-auto-allow.js): what VibeSpace allowed, in
 *  the card's words (tool + the first 120 chars of the command); one the CLI then refused says so. */
function bypassLineWords(p) {
  const text = p.refused
    ? t('Auto-allowed (bypass), but the CLI did not run it: {tool} — {why}', { tool: p.tool || '?', why: p.refused })
    : t('Auto-allowed (bypass): {tool} — {head}', { tool: p.tool || '?', head: p.head || '' });
  return { text, title: t('VibeSpace answered this permission prompt because the conversation runs in bypass mode. Asked: {reason}', { reason: p.reason || p.reasonType || '—' }) };
}

/** B-437e unit 1 B1: a Codex history that begins after its beginning (src/codex-session-store.js gapRecord) */
function earlierNotHereWords(p) {
  if (p.why === 'unread') return t('A part of this conversation is missing here: the file that holds it could not be read.');
  return p.why === 'depth' ? t('This conversation begins earlier: it was rewound or forked too many times to read it all here.') : t('This conversation begins earlier: the file that holds that part was not found.');
}

/** B-1309 step A: the history above is this hub's copy of a paired machine's file that became another one there (src/copy-stands.js) — `large`:
 *  past what a look fetches, so no try is promised; `part`: one file of several. `machine`: the name the person gave it */
function copyStandsWords(p, machine) {
  const at = { machine: machine || p.host || '?' };
  if (p.part) return p.large ? t("The file this part of the conversation comes from was replaced or rewritten on {machine}, and it is too large to fetch whole. What shows above is this hub's last copy of it, as it stood before; it no longer matches that file.", at)
    : t("The file this part of the conversation comes from was replaced or rewritten on {machine}, and the new one has not reached this hub yet. What shows above is this hub's last copy of it, as it stood before; it no longer matches that file.", at);
  return p.large ? t("The file of this conversation on {machine} was replaced or rewritten, and it is too large to fetch whole. What shows here is this hub's last copy, as it stood before; it no longer matches that file.", at)
    : t("The file of this conversation on {machine} was replaced or rewritten, and the new one has not reached this hub yet. What shows here is this hub's last copy, as it stood before; it no longer matches that file.", at);
}

/** 2.1.296 `file_attachments_missing` (lane record-oracle-2-1-296): how many of a message's attached files did not reach Claude, in
 *  our words; the CLI's reason codes (too_large, not_found, …) ride the hover. */
function attachmentsMissingWords(p) {
  const codes = Array.isArray(p.codes) ? p.codes.map(String).join(', ') : '';
  return { text: t('{missing} of {sent} attached files did not reach Claude', { missing: Number(p.missing), sent: p.sent == null ? '?' : Number(p.sent) }), title: t('Harness message · {level}', { level: 'notice' }) + (codes ? ' · ' + codes : '') };
}

/** 2.1.319 `session_writes_lost` (lane cli-2-1-319-records): what the CLI could not save, why, and the door, in our words. Both of the record's
 *  lists may grow: an unknown code or kind reads the general words, the raw values ride the hover. `transcript_session_ids` is not read: it is
 *  usually session_id alone; after a /clear in the same process it names the earlier session, and these words still say «this conversation». */
function writesLostWords(p) {
  const code = String(p.code || ''), lost = Array.isArray(p.lost) ? p.lost.map(String) : [];
  const chat = lost.includes('transcript'), config = lost.includes('global_config');
  const why = code === 'EDQUOT' ? t('your disk quota is used up') : code === 'ENOSPC' ? t('the disk is full') : t('a disk write failed');
  const what = chat && config ? t('Claude Code could not save all of this conversation, or its changes to ~/.claude.json, because {why}. If you continue it after a restart, part of it may be missing.', { why })
    : chat ? t('Claude Code could not save all of this conversation because {why}. If you continue it after a restart, part of it may be missing.', { why })
      : config ? t('Claude Code could not save its changes to ~/.claude.json because {why}.', { why })
        : t('Claude Code could not save all of its work because {why}.', { why });
  const door = code === 'EDQUOT' ? t('Free up space, or ask for a larger quota, before the next run.') : t('Free up space on that disk before the next run.');
  return { text: what + ' ' + door, title: t('Harness message · {level}', { level: 'warning' }) + (code ? ' · ' + code : '') + (lost.length ? ' · ' + lost.join(', ') : '') };
}

/** Round 617 C1 (lane bl-design): Codex's chat wrapper could not load the table of permission modes (src/codex-permission-table.js): what really runs, and the
 *  door, in our words; the error's code rides the hover. */
function modeTableMissingWords(p) {
  return { text: t('This conversation runs read-only, whatever permission mode is shown: VibeSpace could not load its list of Codex permission modes where this conversation runs. Codex asks for nothing and cannot change files. Update or reinstall VibeSpace there, then restart this conversation.'), title: String(p.why || '') };
}

function memoryBase(fp) {
  return fp && isAgentMemoryPath(fp) ? fp.split('/').pop() : null;
}

// MCP tool ids (mcp__<server>__<tool>) split into their parts — ONE
// implementation, shared with the run-fold classifier (chat-run-summary.js,
// pure; re-exported here for the existing importers).
export { mcpParts };

// Escaped HTML for a tool-card header: curated display name, or for MCP
// tools the SHORT tool name (underscores → spaces) + a dim server chip.
// The raw identifier always rides the card's title tooltip.
/** lane think-tools-phone (the owner 2026-11-07, from a phone: «这个换行和复制按钮挡住了字，并且隐藏不掉。»): WHICH TOOLS A BLOCK
 *  THE CHAT DREW CARRIES, AND WHERE THEY SIT — the one table addWrapToggles reads (test-chat-pre-tools censuses it per kind).
 *  A PROSE block is one chat.css draws WRAPPED (white-space: pre-wrap): a Wrap there toggles nothing a person can see, so it
 *  carries Copy only; a Thinking block is prose whose Copy is ONE door in its own summary row («Thinking  Copy» — no row of
 *  its own over the words); a code block (a fence, a tool's input / output / error, a diff, a file) keeps Copy + Wrap, a
 *  file its language picker, an html / xml file its Preview. Every tool row is RESERVED above its block (chat.css). */
export const PROSE_PRE = ['.chat-thinking pre', '.chat-system-notification pre', 'pre.chat-pre-wrapped', 'pre.chat-tool-stopped-text', 'pre.chat-permission-cmd', 'pre.chat-helper-ask-cmd'];
export function preToolsOf(block) {
  if (block.closest('.chat-thinking')) return { kind: 'thinking', tools: ['copy'], at: 'summary' };
  if (block.classList.contains('chat-code-block')) {
    const lang = block.dataset.lang;
    return { kind: 'file', tools: ['lang', ...(lang === 'html' || lang === 'xml' ? ['preview'] : []), 'copy', 'wrap'], at: 'row' };
  }
  if (block.classList.contains('chat-diff-body')) return { kind: 'diff', tools: ['copy', 'wrap'], at: 'row' };
  if (PROSE_PRE.some((sel) => block.matches(sel))) return { kind: 'prose', tools: ['copy'], at: 'row' };
  return { kind: 'code', tools: ['copy', 'wrap'], at: 'row' };
}

export function toolHeaderHtml(name) {
  const mcp = mcpParts(name);
  if (mcp) return `${escHtml(mcp.tool.replace(/_/g, ' '))} <span class="chat-tool-chip" title="MCP server">${escHtml(mcp.server)}</span>`;
  return escHtml(toolDisplayName(name));
}

// Search-kind cards carry their query/url IN THE TITLE (2.369.43, owner ask:
// "see what was searched without expanding"): claude WebSearch/WebFetch by
// tool name, codex web_search/web_fetch + ACP search tools by the normalizer's
// `collapseKind` hint. The text is MODEL/WEB-controlled and syncs to every
// client — escHtml on both the chip and its title attribute (XSS law); the
// chip is truncated, the tooltip carries the full string. '' when nothing to
// show (a pending codex card is an empty stub until item/completed).
const SEARCH_TITLE_MAX = 90;
export function searchQueryChipHtml(block, msg) {
  const tn = block?.toolName;
  if (!(msg?.collapseKind === 'search' || tn === 'WebSearch' || tn === 'WebFetch')) return '';
  const q = searchQueryOf(block?.input);
  if (!q) return '';
  const short = q.length > SEARCH_TITLE_MAX ? q.slice(0, SEARCH_TITLE_MAX - 1) + '…' : q;
  return ` <span class="chat-tool-query" title="${escHtml(q)}">${escHtml(short)}</span>`;
}
/** lane agy-card-details gap 3: agy's OWN words for a tool act — `input.summary` (its toolSummary, set by the normalizer:
 *  «count the lines of the sample») — as a chip in the card's head, so a run_command card is not just «Bash» over a bare
 *  truncation notice. Only agy sets `summary` on a tool input (claude / codex do not), so the chip is empty for them. */
function toolSummaryChipHtml(block) {
  const sum = block && block.input && typeof block.input.summary === 'string' ? block.input.summary : '';
  if (!sum) return '';
  const short = sum.length > SEARCH_TITLE_MAX ? sum.slice(0, SEARCH_TITLE_MAX - 1) + '…' : sum;
  return ` <span class="chat-tool-query" title="${escHtml(sum)}">${escHtml(short)}</span>`;
}

/**
 * agent browser P5 (§4.5 / D35): the ACTION-TRACE holder on a shell tool call
 * whose command drives the agent browser (`agent-browser …` /
 * `vibespace-browser …` — the PURE gate, harness-neutral: claude's Bash
 * string or codex's argv array). The renderer only makes the HOLDER; the
 * ChatView's loader fills it (one batched fetch, thumbnails always, the
 * expander behind the button). `data-trace-ts` = the card's own instant. It
 * sits at the card's END (after the Input / Output expanders) — the 2.369.48
 * seam `</span>${mediaHtml}<details` is pinned by test-owner-batch-2369-32.
 */
export function browserTraceHolderHtml(block, msg) {
  const cmd = toolCommandText(block && block.input);
  if (!cmd || !commandDrivesBrowser(cmd)) return '';
  const ts = Number(msg && msg.ts) || 0;
  return `<div class="chat-browser-trace" data-trace-ts="${ts}"><button type="button" class="chat-browser-trace-btn" title="${escHtml(t('Every action the agent sent to its browser during this call — before / after frames and where it clicked'))}">${UI_ICONS.image} ${escHtml(t('Browser actions'))}</button><span class="chat-browser-trace-sum chat-status-dim">${escHtml(t('loading…'))}</span><div class="chat-browser-trace-strip" style="display:none"></div><div class="chat-browser-trace-list" style="display:none"></div></div>`;
}

/**
 * §26 (B-099e): the CHANNEL WITNESS's box on a shell call that runs `vibespace-channels` — an EMPTY, hidden holder
 * at the card's end (after the browser-actions row); ChatView's channel-touch view (src/lib/channel-touch-view.js)
 * fills it with one keyed row per conversation the call read or drafted, and makes the same box on any other card a
 * touch binds to (a helper's Agent card, a script). Never a string from the wire here — the rows are textContent.
 */
export function channelTouchHolderHtml(block) {
  const cmd = toolCommandText(block && block.input);
  return cmd && commandTouchesChannels(cmd) ? '<div class="chat-channel-touches" hidden></div>' : vendorBypassHintHtml(cmd);
}

/**
 * bypass-witness-hint: a shell call that read an IM vendor DIRECTLY (its own Lark / Slack / Gmail client — the
 * classifier src/agent-tool-rules.js vendorBypassOf) has no witness box; it gets ONE muted line saying so and naming
 * the door that would have witnessed it. Display only; the vendor word comes from our own table, never the wire.
 */
export function vendorBypassHintHtml(cmd) {
  const b = cmd ? vendorBypassOf(cmd) : null;
  return b ? `<div class="chat-vendor-bypass chat-status-dim">${escHtml(t('This read {vendor} directly, not through VibeSpace channels — no channel card, read marker or budget record; vibespace-channels read would have them.', { vendor: b.word }))}</div>` : '';
}

/**
 * lane L (the naive-user study, 2026-09-25: "every browser step is a
 * 'Permission: Bash' card"): a shell call that runs VibeSpace's OWN tools is
 * described in plain words — the PURE classifier src/agent-tool-rules.js reads
 * the command (display only; the CLI decides permissions). null otherwise.
 */
export function agentCommandOf(input) {
  if (!input || typeof input !== 'object') return null;
  const cmd = agentCommandText(input);
  return cmd ? describeAgentCommand(cmd) : null;
}
/** The steps as one line in the reader's language ("Click @e1 · Read the page"). r6 F7: every model-written param
 *  is revealed (a hidden character spelled ⟦U+XXXX⟧), so a url / a target cannot read as something else. */
export function agentStepsText(desc) {
  const rp = (p) => Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k, typeof v === 'string' ? revealHidden(v) : v]));
  return (desc && desc.steps || []).map((s) => t(s.key, rp(s.params))).join(' · ');
}
/** over words that an agent marked for the person, in its own chat (../to-user.js). Seen in a team's chat alone (chat.css) */
export const toUserHtml = () => `<div class="chat-to-user">${escHtml(t('To you'))}</div>`;
/** r6 F7: a text with every hidden character MARKED, as escaped HTML (`⟦U+202E⟧` in a `.chat-hidden-char` span). */
export function revealedHtml(text) {
  return revealParts(text).map((p) => (p.code ? `<span class="chat-hidden-char">⟦${escHtml(p.code)}⟧</span>` : escHtml(p.text))).join('');
}
/** r6 F3/F7: the WHOLE text of a request (every line, nothing cut) in a `<pre>` built as DOM — text nodes + one
 *  marked span per hidden character. The pre wraps (pre-wrap, overflow-wrap:anywhere) and is never clipped: a
 *  button below it sits below the whole request. */
export function requestPre(text, cls) {
  const pre = document.createElement('pre');
  pre.className = cls;
  for (const p of revealParts(text)) {
    if (p.code) { const sp = document.createElement('span'); sp.className = 'chat-hidden-char'; sp.textContent = `⟦${p.code}⟧`; pre.appendChild(sp); }
    else pre.appendChild(document.createTextNode(p.text));
  }
  return pre;
}
/** A call that is ONLY browser steps wears the agent browser's face: its one
 *  glyph, "Agent browser", the steps — escHtml on every model-written word. */
export function agentBrowserHeadHtml(desc) {
  return `${UI_ICONS.browserLive} ${escHtml(t('Agent browser'))} <span class="chat-agent-cmd">${escHtml(agentStepsText(desc))}</span>`;
}
/** The permission card's "what this does" block: the steps, anything else the
 *  line also runs, and a scope sentence where one is owed (`close --all`). */
export function agentPermissionWhatHtml(desc) {
  if (!desc) return '';
  const also = desc.others && desc.others.length ? ` <span class="chat-permission-also">${escHtml(t('also runs: {cmds}', { cmds: revealHidden(desc.others.join(', ')) }))}</span>` : '';
  const scope = desc.scope ? `<div class="chat-permission-scope">${escHtml(t(desc.scope))}</div>` : '';
  return `<div class="chat-permission-what">${escHtml(agentStepsText(desc))}${also}</div>${scope}`;
}

// Curated localized display names for harness built-in tools (fallback: raw
// name — MCP/unknown tools keep their identifier as plain text; the typing
// label and other TEXT contexts get "tool · server" for MCP). See also
// toolHeaderHtml for the HTML card headers.
export function toolDisplayName(name) {
  const M = {
    TaskCreate: t('Create task'), TaskUpdate: t('Update task'), TaskList: t('List tasks'),
    TaskGet: t('View task'), TaskStop: t('Stop task'), TaskOutput: t('Task output'),
    TodoWrite: t('Update todos'), WebSearch: t('Web search'), WebFetch: t('Fetch page'),
    Glob: t('Find files'), Grep: t('Search text'), LS: t('List directory'),
    NotebookEdit: t('Edit notebook'), AskUserQuestion: t('Ask user'),
    EnterPlanMode: t('Enter plan mode'), ExitPlanMode: t('Exit plan mode'),
    KillShell: t('Kill shell'), BashOutput: t('Shell output'),
    SendMessage: t('Send message'), Skill: t('Skill'),
    web_search: t('Web search'), web_fetch: t('Fetch page'), // codex raw names (2.369.43) — same labels as claude's
  };
  if (M[name]) return M[name];
  const mcp = mcpParts(name);
  if (mcp) return `${mcp.tool.replace(/_/g, ' ')} · ${mcp.server}`;
  return name;
}


// Shell-command tools get a terminal icon instead of the generic wrench
// (covers Claude Bash/BashOutput/KillShell and Codex exec_command/write_stdin
// which normalize to Bash/Terminal).
const SHELL_TOOL_NAMES = new Set(['Bash', 'BashOutput', 'KillShell', 'Terminal']);
// Direction icons for codex collab rows (see collab-row.js — SVG, never glyphs)
export const COLLAB_ICONS = {
  in: UI_ICONS.agentIn,
  out: UI_ICONS.agentOut,
  spawn: UI_ICONS.agentSpawn,
  wait: UI_ICONS.hourglass,
  activity: UI_ICONS.agentDot,
  lock: UI_ICONS.lock,
};
const toolCardIcon = (name) => (name === 'Agent' ? UI_ICONS.robot : SHELL_TOOL_NAMES.has(name) ? UI_ICONS.terminal : UI_ICONS.wrench);
// Model chip on Agent cards — shows the DECLARED model (tool input) at render;
// _onSubagentMessage upgrades it to the model actually observed serving.
const agentModelChip = (model) => (model ? `<span class="chat-agent-model">${escHtml(model)}</span>` : '');
// THE task-lifecycle chip on an Agent / Workflow card: running ⟳; `completed` = no chip (the ✓
// summary says it); `finished` = the level-set's SOFT close (the harness dropped the task from
// its live set, no outcome record yet — 2026-09-21) drawn neutral, never as an error; any other
// terminal value (failed / stopped / killed) is the red error chip naming it.
// A Workflow run the SERVER judged stalled from its run dir (src/workflow-disk.js
// — no result, no terminal snapshot, no file written for 10 min; the verdict
// rides the status bar's /api/workflow poll into ChatView) is never "running":
// the chip says Stalled with the last-activity sentence as its tooltip.
const taskStatusChipHtml = (ti, verdict = null) => {
  if (!ti || !ti.status || ti.status === 'completed') return '';
  if (ti.status === 'running') {
    const w = verdict && verdict.status === 'stalled' ? stallWords(verdict, { t, now: Date.now() }) : null;
    if (w) return ` <span class="chat-task-status-chip warn" title="${escHtml(w.detail || w.label)}">${escHtml(w.label)}</span>`;
    // a helper that ended a turn and waits for helpers it started (row B-939e): not over, and not at work itself
    if (ti.waits) return ` <span class="chat-task-status-chip" title="${escHtml(t('This helper ended a turn and waits for helpers it started. It is not finished yet.'))}">⟳ ${escHtml(t('waits for its own helpers'))}</span>`;
    return ` <span class="chat-task-status-chip">⟳ ${t('running')}</span>`;
  }
  if (ti.status === 'finished') return ` <span class="chat-task-status-chip soft" title="${escHtml(t('finished (outcome not reported)'))}">${t('finished')}</span>`;
  // a stopped / killed / failed task in WORDS (lane S1: a helper the user stopped read "⟳ running" beside a
  // "finished" footer, or a bare "killed") — src/helper-ask.js agentStatusWords is the one spelling
  const w = agentStatusWords(ti.status, t);
  if (w) return ` <span class="chat-task-status-chip ${escHtml(w.cls)}" title="${escHtml(w.title)}">${escHtml(w.label)}</span>`;
  return ` <span class="chat-task-status-chip err">${escHtml(ti.status)}</span>`;
};

// THE CLI's WORDS FOR A WORKING AGENT (inc-mudv05ja-n5rv): a `workflow_agent`'s state is
// `start` / `progress` while it works — measured on 8 production buffers: 161 progress,
// 26 start, 253 done, 56 error, ZERO `running` — and the card's pulse (chat.css
// `[data-state="running"]`) and the tally's "N running" compared against the fixture's
// word, so neither ever showed in production. ONE mapping, read by the chip AND the tally
// in `renderWorkflowLive` — and so by ChatView's in-place patch, which draws through it.
const WF_WORKING_STATES = new Set(['running', 'progress', 'start']);
export function workflowAgentState(raw) {
  const s = String(raw || 'queued');
  return WF_WORKING_STATES.has(s) ? 'running' : s;
}

// ── Image media cards (2.369.48, owner: "view image 能不能也多媒体化") ──
// Every image a tool looked at renders as ONE media block: an expandable
// <details> (open by default — the owner wants to SEE it) whose body is the
// image itself, click-to-zoom through the standard .chat-img overlay. The
// bytes never ride the message (2.369.35 law): a file on disk is drawn from
// /api/file/raw (host-qualified for remote sessions — the SAME url the file
// viewer uses, so ?host= dispatches to the machine that owns the file); an
// inline data: URL is only accepted for the small images a harness hands us
// directly (ACP/claude user attachments). `loading="lazy"` + the fold's
// display:none means a collapsed run never fetches its thumbnails.
// IMAGE_EXT_RE answers ONE question — can the browser DECODE this file as an
// <img>? — and so decides thumbnail-vs-chip only. Whether a Read's result IS
// an image is decided by the lifted image blocks (`block.images`), never by
// the extension: claude returns numbered TEXT for a text-source image format
// — MEASURED for .svg (real fleet transcripts, cli 2.1.85: every one of the
// 10 local `Read *.svg` tool_results is a plain string starting "1\t<svg …",
// 4 of them in one session; .ico is the same class, unmeasured here) — while
// a tiff/heic Read returns image blocks the browser cannot draw.
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|bmp|svg|ico|avif)$/i;
export function isImagePath(fp) { return !!fp && IMAGE_EXT_RE.test(String(fp)); }

// ── COMPACTION RESOLVES THE "PROMPT IS TOO LONG" CARDS BEFORE IT ─────────────
// (inc-mu6btbfr-uaxg, owner: "我compact之后还提示compact now，容易误会"). The
// guidance card offers `Compact now`, and after the compaction SUCCEEDED the
// live frame only rewrote the sentence under the button while the button (and
// the red title) stayed; a rebuild / page-in rendered the card on the fallback
// guidance again, button and all. Two carriers say a compaction happened, so
// two callers resolve: the live `compact_end result:'success'` frame (every
// card on screen is older than it) and the CLI's own summary user record —
// the one turn preview already recognises by its first sentence — which on a
// rebuild or a page-in resolves the cards whose record precedes it in TIME
// (a card that came AFTER a compaction is about the context being full again
// and must keep its button — the rule is pure so that edge is tested).
const INTERRUPT_ONLY_RE = /^\[Request interrupted by user(?: for tool use)?\]$/; // B-3d90: the bare marker (personRow's INTERRUPT_RE, anchored at both ends)
export { isCompactSummaryText } from '../assistant-note.js'; // THE rule (PURE) — the voice context's never-list reads the same one (voice-verify F1)
/** PURE: which cards to resolve. `cards` = [{ts, resolved}] in DOM order; a
 *  card with no ts (a legacy element) resolves only when NO bound is given
 *  (the live frame) — time-bounding a card whose time is unknown would guess. */
/** r12881 (lane lg-providers, 主开发 r12883): A CODEX RESUME STILL LOADING — the status line's words: the history file's size where the
 *  hub named one, and how long it has been (the page counts it from the hub's start time: no record a tick). */
export function resumeLoadingWords({ bytes = null, startedAt = null, now = Date.now() } = {}) {
  const elapsed = fmtElapsed(Number.isFinite(startedAt) ? Math.max(0, now - startedAt) : 0);
  return Number.isFinite(bytes) && bytes > 0
    ? t('Loading this conversation’s history ({size}) — {elapsed} so far', { size: formatSize(bytes), elapsed })
    : t('Loading this conversation’s history — {elapsed} so far', { elapsed });
}
/** r12881: a resume that ENDED before it landed (src/codex-message-manager.js's one notice) — what ended, after how long, and what a
 *  person can do; never the bare English of a timed-out call */
// 主开发 r13459 A / r13553 F2 (lane lg-providers): DID A FORK's LOAD END WITHOUT EVER BECOMING A CONVERSATION? The load's fork flag, and
// how its loading line went away: «loaded» = it became a conversation, whatever this page pressed (a Cancel the load beat); otherwise a
// load still standing at the exit, or this page's own Cancel, = it never did. The hub's own ended-fork notice says so by itself. PURE
export function forkLoadNeverLanded({ fork = false, landed = false, loading = false, pressed = false } = {}) { return fork === true && landed !== true && (loading === true || pressed === true); }
export function resumeEndedWords(c = {}) {
  const said = resumeEndedSentence(c), n = Number(c.unsent) || 0;
  // r12958 (5): the messages that waited for the load and were dropped with it are said where there were any
  if (!(n > 0)) return said;
  // 主开发 r13382 (lane lg-providers): a FORK's end has no later load — its tail says how many messages did not reach Codex, nothing
  // about loading again (every sentence of an ended notice true of the end it names)
  // (row B-449d: nor has one that is open elsewhere: nothing loads it here)
  return `${said} ${c.fork === true ? t('{n} message(s) sent while it loaded did not reach Codex.', { n }) : c.why === 'open-elsewhere' ? t('{n} message(s) sent while it loaded did not reach Codex.', { n }) : t('{n} message(s) sent while it loaded did not reach Codex — send them again once it has loaded.', { n })}`;
}
function resumeEndedSentence(c) {
  const elapsed = fmtElapsed(Number(c.ms) || 0);
  switch (c.why) {
    // 主开发 r13386 (lane lg-providers): a FORK's window offers no Resume (r13382), so a fork's sentence ends at «untouched»
    case 'cancelled': return c.fork === true ? t('You cancelled loading this conversation’s history after {elapsed}. Its history is untouched.', { elapsed }) : t('You cancelled loading this conversation’s history after {elapsed}. Its history is untouched — Resume loads it again.', { elapsed });
    case 'too-large': return c.fork === true
      // 主开发 r13153 (the owed follow, lane lg-providers): a FORK copies the whole history in one answer and is never asked for it
      // without its turns (r12958 (2)) — updating Codex does not help it, so neither that sentence nor its door is said for a fork
      ? t('Codex’s answer while forking this conversation was too large to read ({size}). Its history is untouched — a conversation this large cannot be forked here.', { size: formatSize(Number(c.lineBytes) || 0) })
      : c.asked === false
      // r12916 R3: the reply WITHOUT its turns was not asked (this CLI's version is below the measured floor, or not stated) — the act
      // that helps is named where it is true
      ? t('Codex’s answer while loading this conversation’s history was too large to read ({size}). Its history is untouched — updating Codex on that machine lets VibeSpace load it.', { size: formatSize(Number(c.lineBytes) || 0) })
      : t('Codex’s answer while loading this conversation’s history was too large to read ({size}). Its history is untouched.', { size: formatSize(Number(c.lineBytes) || 0) });
    case 'too-large-line': return t('An answer from Codex was too large to read ({size}) and was dropped.', { size: formatSize(Number(c.lineBytes) || 0) });
    case 'open-elsewhere': return t('This conversation is open in another Codex program, so it was not opened here a second time: two of them would write into one another. Go on in that window, or make a copy of it (Fork…).');   // row B-449d
    default: return c.fork === true ? t('Loading this conversation’s history stopped after {elapsed}: the Codex program ended. Its history is untouched.', { elapsed }) : t('Loading this conversation’s history stopped after {elapsed}: the Codex program ended. Its history is untouched — Resume loads it again.', { elapsed });
  }
}

export function ctxFullCardsToResolve(cards, { upToTs = null } = {}) {
  const toMs = (v) => (v == null || v === '' ? NaN : typeof v === 'number' ? v : (Number(v) || Date.parse(v)));
  const bound = toMs(upToTs);
  const out = [];
  (cards || []).forEach((c, i) => {
    if (!c || c.resolved) return;
    if (Number.isNaN(bound)) { out.push(i); return; }          // no bound: everything on screen
    const ts = toMs(c.ts);
    if (!Number.isNaN(ts) && ts <= bound) out.push(i);          // strictly the past of the summary
  });
  return out;
}
/** lane chat-attachments-persist: a path under a temporary root — what the system cleans (the «gone» words name it). */
const TEMP_PATH_RE = /^\/(?:tmp|var\/tmp|private\/tmp|private\/var\/folders)\//;
/** lane chat-attachments-persist (the cut): a picture's PLACE in its record {b, tx, agent?, key, n} → the URL that reads it
 *  from that record (src/routes/chat-attachments.js), or '' — never a path. `host` = the machine the conversation lives on. */
const PLACE_RE = /^[A-Za-z0-9_-]{1,128}$/;
export function placePictureUrl(p, host = null) {
  if (!p || typeof p !== 'object') return '';
  const b = p.b == null ? '' : String(p.b);   // the harness whose record it is (the route judges it against the descriptors)
  const tx = String(p.tx || ''), key = String(p.key || ''), n = Number(p.n), agent = p.agent ? String(p.agent) : '';
  if ((b && !/^[a-z][a-z0-9-]{0,31}$/.test(b)) || !PLACE_RE.test(tx) || !PLACE_RE.test(key) || !Number.isInteger(n) || n < 0 || n > 1000 || (agent && !PLACE_RE.test(agent))) return '';
  const q = [b ? `b=${encodeURIComponent(b)}` : '', agent ? `agent=${encodeURIComponent(agent)}` : '', host ? `host=${encodeURIComponent(host)}` : ''].filter(Boolean).join('&');
  return `/api/chat-picture/${encodeURIComponent(tx)}/${encodeURIComponent(key)}/${n}${q ? '?' + q : ''}`;
}
// 主开发 r13558 (b): NEVER ONE ADDRESS FOR TWO LOOKS — a look drawn by its path carries its own id, so two cards of one path are two
// fetches (the browser cannot hand one picture to both); the route reads the path alone. Its limit: such a card shows the file as it is
// when it is fetched, true only where the record cannot serve
export function imageRawUrl(fp, host, look = '') {
  return `/api/file/raw?path=${encodeURIComponent(fp)}${host ? `&host=${encodeURIComponent(host)}` : ''}${look ? `&look=${encodeURIComponent(String(look))}` : ''}`;
}
const fmtBytes = (n) => (n >= 1024 * 1024 ? `${(n / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
// card grammar (lane card-grammar-exceptions): the card names its picture's FORMAT in a word (「PNG · 12 KB」), never the
// mime literal; a type with no common name is just an image
const IMAGE_FORMATS = { png: 'PNG', jpeg: 'JPEG', jpg: 'JPEG', gif: 'GIF', webp: 'WebP', 'svg+xml': 'SVG', bmp: 'BMP', avif: 'AVIF', heic: 'HEIC', tiff: 'TIFF', 'x-icon': 'ICO' };
const imageFormatWord = (mediaType) => { const m = /^image\/([\w.+-]+)$/i.exec(String(mediaType || '')); return m ? IMAGE_FORMATS[m[1].toLowerCase()] || t('Image') : ''; };
// ROW B-f15b: A PICTURE KEEPS ITS ROOM BEFORE IT IS THERE — its sides go with it (`data-sides`, and as numbers for the sheet, whose rule gives
// the card the very box the loaded picture takes, in every width: chat.css). Without them the card stood 0 px high until its picture came,
// and everything below it moved down under a reader. The view takes the mark off where another picture came than the one it speaks of
const roomOf = (s) => (s && [s.w, s.h].every((n) => Number.isInteger(n) && n > 0 && n <= 65535) ? ` data-sides="${s.w}x${s.h}" style="--pw:${s.w};--ph:${s.h}"` : '');
/**
 * @param {object} o
 * @param {string} [o.path]      absolute file path (drawn from disk via /api/file/raw)
 * @param {string} [o.host]      hostId for remote sessions (null/'' = this machine)
 * @param {string} [o.mediaType] e.g. image/png (its format word on the summary chip)
 * @param {number} [o.bytes]     decoded size (summary chip)
 * @param {string} [o.dataUrl]   inline data: URL (harness-supplied small image)
 * @param {string} [o.name]      summary label (default: basename of path)
 * @param {boolean} [o.open]     expanded by default (true)
 * @param {object} [o.place]     lane chat-attachments-persist: the picture's place in its RECORD {b, tx, agent?, key, n} — drawn
 *                               from the record when the path no longer answers (ChatView's error delegate swaps
 *                               `data-record-src` in), or at once when there is no path
 * @param {object} [o.sides]     row B-f15b: the picture's sides as it is drawn, {w, h}, read by the hub where it lifted the picture; a
 *                               data: address says its own. None = not known: the card takes its height when the picture is there
 * @returns {string} HTML — a <details class="chat-media"> block, or a size chip when there is nothing drawable
 */
export function imageMediaHtml({ path = '', host = null, mediaType = '', bytes = 0, dataUrl = null, name = '', open = true, place = null, look = '', sides = null } = {}) {
  const label = name || (path ? String(path).split('/').pop() : '') || t('Image');
  const meta = [imageFormatWord(mediaType), bytes > 0 ? fmtBytes(bytes) : ''].filter(Boolean).join(' · ');
  const recordSrc = placePictureUrl(place, host);
  // 主开发 r13555 (lane lg-providers): A CARD OF A LOOK SHOWS WHAT WAS LOOKED AT — where the card holds the picture's place it is drawn
  // FROM THE RECORD; the path is its label, its link and the fallback (the chat view's delegate swaps it in, the record asked again)
  const pathSrc = path ? imageRawUrl(path, host, look) : '';
  const src = dataUrl || recordSrc || pathSrc;
  if (!src) return `<span class="chat-tool-image-chip" data-chip="size">${escHtml(meta || t('Image'))}</span>`;
  const metaHtml = meta ? ` <span class="chat-media-meta" data-chip="size">${escHtml(meta)}</span>` : '';
  // the "missing" line is display:none until the <img> fires error (ChatView's
  // capture-phase listener flags .chat-media-broken — no inline handlers)
  return `<details class="chat-diff chat-media"${open ? ' open' : ''}><summary class="chat-diff-summary">${UI_ICONS.image} ${escHtml(label)}${metaHtml}</summary><div class="chat-media-body"><img class="chat-img chat-tool-img" loading="lazy" src="${escHtml(src)}"${recordSrc && recordSrc !== src ? ` data-record-src="${escHtml(recordSrc)}"` : ''}${pathSrc && pathSrc !== src ? ` data-path-src="${escHtml(pathSrc)}"` : ''}${roomOf(dataUrl ? drawnSidesOfBase64(dataUrl.slice(dataUrl.indexOf(',') + 1)) : sides)} alt="${escHtml(label)}"><span class="chat-media-missing">${escHtml(TEMP_PATH_RE.test(String(path || '')) || (recordSrc && !path) ? t('This picture was stored in a temporary folder and is gone') : t('Image not available on this machine'))}</span>${recordSrc && pathSrc ? '<span class="chat-media-road" hidden></span>' : ''}</div></details>`;   // 主开发 r13978 C3: a look with both roads says which one it shows
}

// Seconds left on a held message's settle chip (lane claude-steer-inject r5) — «12 s»; ChatView's ticker rewrites it.
export function formatSettleRemaining(ms) {
  return t('{s} s', { s: Math.max(0, Math.ceil((Number(ms) || 0) / 1000)) });
}

// Time REMAINING on a live `sleep` card, mm:ss (h:mm:ss past an hour) — the
// countdown ChatView's one-second ticker rewrites in place. Deliberately NOT
// the same function as the normalizer's `slept 30s`: that one formats a TOTAL
// on the server and rides the card as its output text, so there is exactly one
// producer of each string.
export function formatSleepRemaining(ms) {
  const left = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const sec = left % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

function normalizeUserInputAnswers(rawAnswers) {
  if (!rawAnswers || typeof rawAnswers !== 'object') return {};
  const result = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (Array.isArray(value)) {
      result[key] = value.map((entry) => String(entry));
    } else if (value && typeof value === 'object' && Array.isArray(value.answers)) {
      result[key] = value.answers.map((entry) => String(entry));
    }
  }
  return result;
}

function normalizePatchChangeType(rawType) {
  const normalized = String(
    typeof rawType === 'string'
      ? rawType
      : rawType?.type || rawType?.kind || '',
  ).toLowerCase();
  if (normalized === 'create' || normalized === 'insert') return 'add';
  if (normalized === 'remove') return 'delete';
  if (normalized === 'rename') return 'move';
  return normalized || 'update';
}

function normalizePatchChanges(rawChanges) {
  const changes = [];
  const pushChange = (fallbackPath, raw) => {
    const entry = raw && typeof raw === 'object' ? raw : {};
    const filePath = entry.path || entry.file_path || entry.filePath || fallbackPath || '';
    const changeType = normalizePatchChangeType(entry.type || entry.kind);
    const movePath = entry.move_path || entry.movePath || entry.new_path || entry.newPath || '';
    const unifiedDiff = entry.unified_diff || entry.unifiedDiff || '';
    const diff = entry.diff || '';
    const content = entry.content || '';
    if (!filePath && !movePath && !unifiedDiff && !diff && !content) return;
    changes.push({ filePath, changeType, movePath, unifiedDiff, diff, content });
  };

  if (Array.isArray(rawChanges)) {
    for (const entry of rawChanges) pushChange('', entry);
    return changes;
  }
  if (rawChanges && typeof rawChanges === 'object') {
    for (const [filePath, entry] of Object.entries(rawChanges)) pushChange(filePath, entry);
  }
  return changes;
}

function parseUnifiedDiffLines(text) {
  const diffLines = [];
  for (const line of String(text || '').replace(/\r\n?/g, '\n').split('\n')) {
    if (!line.startsWith('@@') && (line.startsWith('---') || line.startsWith('+++'))) continue;
    if (line.startsWith('@@')) {
      diffLines.push({ type: 'ctx', prefix: '@@', text: line });
    } else if (line.startsWith('+')) {
      diffLines.push({ type: 'add', prefix: '+', text: line.slice(1) });
    } else if (line.startsWith('-')) {
      diffLines.push({ type: 'del', prefix: '-', text: line.slice(1) });
    } else if (line.startsWith(' ')) {
      diffLines.push({ type: 'ctx', prefix: ' ', text: line.slice(1) });
    } else if (line.startsWith('\\')) {
      diffLines.push({ type: 'ctx', prefix: '\\', text: line });
    } else {
      diffLines.push({ type: 'ctx', prefix: ' ', text: line });
    }
  }
  return diffLines;
}

/** lane exit-see-whole (design 013 piece 1a; the owner: 「这些指令输入展示不全，也没地方看到完整版」): the command card's
 *  COMMAND BLOCK — the whole command as the run sent it (≤ 4 KiB, its lines kept, hidden characters refused upstream),
 *  wrapped (a 4 KiB token breaks anywhere). lane exit-card-margin: it lives in the card's ONE 技术细节 fold (exitTechFold),
 *  whole there — no fold of its own. A shell command is a string, never prose: text only, no path is a link. */
function exitCmdBlock(cmd, { raw = false, marks = false } = {}) {
  if (!raw) { const enc = encodedCommandOf(cmd); if (enc) return encodedCmdBlock(cmd, enc); }   // lane machine-card-fold
  const box = document.createElement('div');
  box.className = 'chat-exit-cmd-box';
  const pre = document.createElement('pre');
  pre.className = 'chat-exit-cmd chat-pre-wrapped';
  if (marks) for (const p of hiddenPartsOf(cmd)) { if (p.code) { const m = document.createElement('span'); m.className = 'chat-exit-cmd-mark'; m.textContent = p.code; pre.appendChild(m); } else pre.append(p.text); }
  else pre.textContent = cmd;
  box.appendChild(pre);
  return box;
}

/** lane exit-card-margin (the owner 2026-10-18: 「No raw strings in cards」): the card's ONE 技术细节 fold, closed, after the
 *  output — the command's length (a line count, or the characters of one line) and the command itself, whole. */
function exitTechFold(cmd, { encoding = null } = {}) {
  const f = cmdFold(cmd);
  const det = document.createElement('details');
  det.className = 'chat-exit-tech';
  det.dataset.fold = 'tech';
  const sum = document.createElement('summary'); sum.textContent = t('Technical details');
  det.appendChild(sum);
  // lane win-run-hide-console: the output was decoded as UTF-8 because the machine's console code page was not read (the
  // device's `utf-8-fallback`, the closed set) — ONE line in this fold, never in the card's sentence (actor + verb + object)
  if (encoding === 'utf-8-fallback') { const enc = document.createElement('div'); enc.className = 'chat-exit-enc'; enc.textContent = t("Decoded as UTF-8 (this machine's console code page was not read)"); det.appendChild(enc); }
  const len = document.createElement('div'); len.className = 'chat-exit-cmd-len';
  len.textContent = f.lines > 1 ? t('Command · {n} lines', { n: f.lines }) : t('Command · {n} characters', { n: f.chars });
  det.append(len, exitCmdBlock(cmd));
  return det;
}

/** lane exit-card-margin: a Machines RUN card's words — actor + verb + named object ("Ran a command on Macbook — exit 0 ·
 *  0.2 s"), read off the card's own record (its exitRun + the hub's words); the command is in the 技术细节 fold. null = not
 *  a run card that holds its command (an older card without `cmd`, a copy, a refusal): its words stay as the hub wrote them. */
// a run's seconds in the hub's own spelling (exit-reach cardText: the elapsed ms, one decimal) and the hub's «access was removed
// while it ran» tail in the page's words — ONE helper each for the card's sentence (machineRunWords) and its row (runOutcomeWords)
const runSecs = (x) => (Math.max(0, Number(x && x.ms) || 0) / 1000).toFixed(1);
const revokedTail = (said) => (String(said || '').trim().endsWith(' (access was removed while it ran)') ? ' ' + t('(access was removed while it ran)') : '');
function machineRunWords(msg) {
  const x = msg && msg.exitRun;
  if (!x || typeof x !== 'object' || typeof x.cmd !== 'string' || !x.cmd) return null;
  const mc = machineCardOf(msg);
  if (!mc || mc.verb !== 'run' || !mc.machine) return null;
  const b0 = Array.isArray(msg.content) ? msg.content.find((b) => b && b.type === 'text') : null;
  const said = String((b0 && b0.text) || '').trim(), machine = mc.machine;
  const secs = `${runSecs(x)} s`;   // the hub's own spelling (exit-reach cardText)
  const revoked = revokedTail(said);
  if (said.startsWith('ran ')) return (mc.outcome === 'timed_out' ? t('Ran a command on {machine} — timed out after {secs}', { machine, secs })
    : t('Ran a command on {machine} — exit {code} · {secs}', { machine, code: mc.code == null ? '?' : mc.code, secs })) + revoked;
  const nostart = /^could not start `[^`]*` on .*? — ([\s\S]+)$/.exec(said);   // the reason stays the hub's (spawnFailureText)
  return nostart ? t('Could not start a command on {machine} — {why}', { machine, why: nostart[1] }) : null;
}

/** lane phone-run-box (主开发's look, 2026-11-18 02:34Z: «退出码 0» in the group's head, «退出 0» on the card, an English «exit 0» on
 *  each row — one word for one thing): a RUN's compact line says its outcome in the page's words, through the keys the head
 *  and the Commands list already use («exit {code}», «timed out after {s} s»); the hub's sentence stays the record. null =
 *  not a run that ran: a COPY, and every call whose outcome is 'failed' — denied, expired, offline, run_failed, could not
 *  start, could not finish (the link was lost while it ran). Their line keeps the hub's words, English on a zh / ja page:
 *  old behaviour and a DEBT the ui-language census no longer sees as a raw field (the row went with this helper). */
function runOutcomeWords(msg) {
  const x = msg && msg.exitRun, mc = machineCardOf(msg);
  if (!x || typeof x !== 'object' || !mc || mc.verb !== 'run' || mc.outcome === 'failed') return null;
  const s = runSecs(x);
  const b0 = Array.isArray(msg.content) ? msg.content.find((b) => b && b.type === 'text') : null;
  const revoked = revokedTail(b0 && b0.text);
  return (mc.outcome === 'timed_out' ? t('timed out after {s} s', { s }) : `${t('exit {code}', { code: mc.code == null ? '?' : mc.code })} · ${s} s`) + revoked;
}

/** lane machine-card-fold (the owner's phone: 700 characters of `-EncodedCommand WwBDAG8A…` nobody can read): a PowerShell
 *  `-EncodedCommand` line is drawn as the SCRIPT it runs (src/encoded-command.js — a strict shape, bounded, UTF-16LE): a dim
 *  line naming what it is, the script in the command box (folded like any command; each hidden character a visible
 *  U+XXXX mark under one alert line naming them — what the user reads is what runs), and the line itself one click away
 *  ("Show full command"). A line that cannot be decoded is drawn as itself, with the reason. Text only. */
function encodedCmdBlock(cmd, enc) {
  const wrap = document.createElement('div');
  wrap.className = 'chat-exit-cmd-enc';
  const what = document.createElement('div');
  what.className = 'chat-exit-cmd-what';
  what.textContent = enc.ok ? t('PowerShell script (decoded from {flag})', { flag: enc.flag }) : t('PowerShell -EncodedCommand, not decoded: {why}', { why: enc.error });
  wrap.appendChild(what);
  if (!enc.ok) { wrap.appendChild(exitCmdBlock(cmd, { raw: true })); return wrap; }
  if (enc.hidden.length) {
    const h = document.createElement('div');
    h.className = 'chat-exit-cmd-hidden';
    h.textContent = t('The script carries characters that change the order it reads in or are not drawn at all: {codes}', { codes: enc.hidden.slice(0, 6).join(', ') });
    wrap.appendChild(h);
  }
  wrap.appendChild(exitCmdBlock(enc.shown, { raw: true, marks: enc.hidden.length > 0 }));
  const det = document.createElement('details');
  det.className = 'chat-exit-cmd-raw';
  const sum = document.createElement('summary'); sum.textContent = t('Show full command'); det.appendChild(sum);
  const pre = document.createElement('pre'); pre.className = 'chat-exit-cmd chat-pre-wrapped'; pre.textContent = cmd; det.appendChild(pre);
  det.addEventListener('toggle', () => { sum.textContent = det.open ? t('Hide full command') : t('Show full command'); });
  wrap.appendChild(det);
  return wrap;
}

/** lane phone-run-box (the owner's phone, 2026-11-17: «这个框在手机上根本无法查看里面的内容»): a fold of a run card stays as the
 *  person left it across every redraw of the row — a tool result landing, a re-render, a reconnect rebuild draw a NEW card
 *  (chat-view _swapMessageEl carries no inner <details>). Its state is the VIEW's per-message fold state (`fold` = the
 *  renderer's _peerFold, the compact line's own), keyed `<message id>#<which>`; no state or no id = a closed fold as before. */
function keepFold(det, fold, id, which) {
  if (!det || !fold || !id) return;
  const key = `${id}#${which}`;
  if (fold.isOpen?.(key)) det.open = true;
  det.addEventListener('toggle', () => fold.set?.(key, !!det.open, det.closest?.('.chat-msg') || null));
}

/** lane phone-run-box, law 4 (a short output is shown as itself): the preview's COMMON LEFT MARGIN — the fewest leading
 *  spaces among its non-blank lines — is not DRAWN (each line's margin in a span chat.css hides: `wc -l` prints «      42»,
 *  a box that looked empty on a phone). The text is kept: the pre's textContent, Copy, the stored heads and «Show output»
 *  carry every byte. A line led by a tab has no margin of spaces, so nothing is hidden there. */
function drawPreview(pre, lines) {
  const marg = Math.min(...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)[0].length));
  if (!(marg > 0)) { pre.textContent = lines.join('\n'); return; }
  lines.forEach((l, i) => {
    if (i) pre.append('\n');
    if (!l.trim()) { pre.append(l); return; }
    const m = document.createElement('span'); m.className = 'chat-exit-margin'; m.textContent = l.slice(0, marg);
    pre.append(m, l.slice(marg));
  });
}

/** The command card's OUTPUT BLOCK (lane-exit-run-output E3): `x` = exit-reach cardOutput — bounded by the producer,
 *  still drawn as text only here. The preview = the first three lines of the stream that carries the answer (stderr
 *  first); the expander = both stored heads whole, each cut said. A run with no output says so in one dim line. */
export function exitRunBlock(x, { id = null, fold = null } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'chat-exit-run';
  // lane exit-see-whole: the command AS ITSELF on the card — lane exit-card-margin: in its 技术细节 fold, after the output
  const tech = typeof x.cmd === 'string' && x.cmd ? exitTechFold(x.cmd, { encoding: x.encoding }) : null;
  keepFold(tech, fold, id, 'tech'); keepFold(tech && tech.querySelector('.chat-exit-cmd-raw'), fold, id, 'raw');   // lane phone-run-box, law 3
  const heads = { stdout: String(x.stdout || ''), stderr: String(x.stderr || ''), cut: { stdout: !!(x.cut && x.cut.stdout), stderr: !!(x.cut && x.cut.stderr) } };
  const pv = outputPreview(heads, 3);
  if (!pv.stream) {
    // verify r1 F4: a head that is only blank lines / spaces is not "no output", and its cut is still said (pre-fix a
    // 100 KB stream of newlines read "no output" with the cut unsaid)
    const blank = !!(heads.stdout || heads.stderr), anyCut = heads.cut.stdout || heads.cut.stderr;
    if (!x.spawnError || blank) { const none = document.createElement('div'); none.className = 'chat-exit-none'; none.textContent = (blank ? t('no visible output') : t('no output')) + (anyCut ? ` · ${t('cut at 4 KiB')}` : ''); wrap.appendChild(none); }
    if (tech) wrap.appendChild(tech);
    return wrap;
  }
  const pre = document.createElement('pre');
  pre.className = 'chat-exit-out chat-pre-wrapped';
  pre.dataset.stream = pv.stream;
  drawPreview(pre, pv.lines);   // lane phone-run-box, law 4: the common left margin not drawn; every byte kept
  wrap.appendChild(pre);
  if (pv.more) {
    const det = document.createElement('details');
    det.className = 'chat-exit-out-full';
    const sum = document.createElement('summary'); sum.textContent = t('Show output'); det.appendChild(sum);
    keepFold(det, fold, id, 'out');   // lane phone-run-box, law 3
    for (const stream of ['stdout', 'stderr']) {
      if (!heads[stream].trim()) continue;
      const lab = document.createElement('div'); lab.className = 'chat-exit-stream'; lab.textContent = x.merged ? 'output' : stream; det.appendChild(lab); // lane exit-calls-in-history: a call read from the transcript has ONE text (claude merged the streams)
      const full = document.createElement('pre'); full.className = 'chat-exit-out-all chat-pre-wrapped'; full.textContent = heads[stream]; det.appendChild(full);
      if (heads.cut[stream]) { const c = document.createElement('div'); c.className = 'chat-exit-cut'; c.textContent = t('cut at 4 KiB'); det.appendChild(c); }
    }
    wrap.appendChild(det);
  }
  if (tech) wrap.appendChild(tech);
  return wrap;
}


// lane peer-card-fold: the fold control's accessible name says WHOSE message it opens
const peerFoldLabel = (open, who) => (who
  ? (open ? t('Hide the message from {name}', { name: who }) : t('Show the message from {name}', { name: who }))
  : (open ? t('Hide the message') : t('Show the message')));


// B-28b1 (TELL, DO NOT PRETEND): a Stop's follow-up that reached the model before the CLI read the second interrupt — one line,
// in that Stop's own row (the fact rides the follow-up's result: every client and a reload draw the same)
const stopLateLine = (f) => (f && f.cut === false
  ? t('The Stop arrived after the message handed in earlier had already gone to the model — it was answered before the Stop reached it, and it is billed')
  : t('The Stop arrived after the message handed in earlier had already gone to the model — it was cut off at once, and it may be billed'));
// B-fcd6 (主开发 r5807's first law): a turn the CLI began by itself after a Stop, interrupted on its init — one line, by what woke it (the
// fact rides that turn's result: every client and a reload draw the same); and, when its request had already left, that fact as it is
// r5988 (a): the words name WHAT stopped the turn — the person's Stop, or VibeSpace's own stop on a model fallback the person's setting forbids
// (B-5d6c: these calm words are no held turn's own any more — heldLines says what woke it and what is known of its request; they stay
// only beside a Stop's own late row that carries a hold stamp too)
const stopHeldLine = (f) => (f.stop === 'fallback' ? stopHeldFallbackLine(f) : f.by === 'task'
  ? (f.tasks && f.tasks.length ? t('After your Stop, a background task finished ({name}) — no turn was run for it; its notice goes with your next message', { name: f.tasks.join(', ') }) : t('After your Stop, a background task finished — no turn was run for it; its notice goes with your next message'))
  : f.by === 'held' ? t('After your Stop, the agent did not run the message it still held — it goes with your next message')
    : t('After your Stop, the agent started a turn by itself — it was stopped; nothing goes to the model until your next message'));
const stopHeldFallbackLine = (f) => (f.by === 'task'
  ? (f.tasks && f.tasks.length ? t('After VibeSpace stopped the turn (a model fallback your setting forbids), a background task finished ({name}) — no turn was run for it; its notice goes with your next message', { name: f.tasks.join(', ') }) : t('After VibeSpace stopped the turn (a model fallback your setting forbids), a background task finished — no turn was run for it; its notice goes with your next message'))
  : f.by === 'held' ? t('After VibeSpace stopped the turn (a model fallback your setting forbids), the agent did not run the message it still held — it goes with your next message')
    : t('After VibeSpace stopped the turn (a model fallback your setting forbids), the agent started a turn by itself — it was stopped; nothing goes to the model until your next message'));
const stopHeldLateLine = (l) => (l && l.cut === false ? t('Its request had already gone to the model before the Stop reached it — it was answered, and it is billed') : t('Its request had already gone to the model before the Stop reached it — it was cut off at once, and it may be billed'));
// r5988 (the same shape as M2): a held turn whose request had ALREADY gone says what woke it, never «no turn was run» / «nothing goes to
// the model» — its late line beside it says what became of the request
const stopHeldWokeLine = (f) => (f.stop === 'fallback'
  ? (f.by === 'task' ? (f.tasks && f.tasks.length ? t('After VibeSpace stopped the turn (a model fallback your setting forbids), a background task finished ({name}) and the agent began a turn for it', { name: f.tasks.join(', ') }) : t('After VibeSpace stopped the turn (a model fallback your setting forbids), a background task finished and the agent began a turn for it')) : f.by === 'held' ? t('After VibeSpace stopped the turn (a model fallback your setting forbids), the agent began a turn for the message it still held') : t('After VibeSpace stopped the turn (a model fallback your setting forbids), the agent began a turn by itself'))
  : (f.by === 'task' ? (f.tasks && f.tasks.length ? t('After your Stop, a background task finished ({name}) and the agent began a turn for it', { name: f.tasks.join(', ') }) : t('After your Stop, a background task finished and the agent began a turn for it')) : f.by === 'held' ? t('After your Stop, the agent began a turn for the message it still held') : t('After your Stop, the agent began a turn by itself')));
/** The hold's lines for one turn: what woke it, then what is known of its request — gone (that fact as it is), or neither */
// B-5d6c (主开发 r6369 / r6394): TWO ways. KNOWN GONE: the turn's late fact (an answer, or tokens in its own usage — B-28b1's facts), said
// as before. NEITHER KNOWN: every other held turn. No word of the CLI separates a request that reached the model from one that never left
// (2.1.332 leaves the same records for both), and no fact says «not gone» (the prompt hook ends before the init the hold interrupts), so
// the line says exactly that — never «nothing goes to the model», «did not run» or «billed»; a record a .426 wrapper wrote reads the same
const stopHeldUnknownLine = () => t('It was stopped as it began — its request may already have reached the model (the CLI reported no usage for it)');
const heldLines = (h) => [stopHeldWokeLine(h), h.late ? stopHeldLateLine(h.late) : stopHeldUnknownLine()];
// 主开发 r13471 B4 / r13556 (lane lg-providers): A STOP's LINES on an error row — a stop that came late, a stop held — appended to the
// row's element by ONE helper, the error row's and the refused model's card's alike
function appendStopLines(el, late, held) {
  if (late) { const line = document.createElement('div'); line.className = 'chat-system chat-stop-late'; line.textContent = stopLateLine(late); el.appendChild(line); }
  if (held) for (const l of heldLines(held)) addLine(el, l, 'chat-stop-held');
}

const addLine = (el, text, cls) => { const line = document.createElement('div'); line.className = `chat-system ${cls}`; line.textContent = text; el.appendChild(line); };
/** ON HOLD IN ITS TEAM: the line of a turn that the program began by itself and that was stopped for that, no Stop of anybody's (src/message-window.js heldCutOf); where its request had gone to the model first, that is said, for it may cost */
export const heldCutLine = (h) => (h && h.late
  ? t('On hold: its program began a turn by itself, and it was stopped. Its request had already gone to the model, so it may be billed.')
  : t('On hold: its program began a turn by itself, and it was stopped.'));
/** r14303 (主开发 r14302, the owner's «A 先写明一句»): A COMMAND MAY STILL RUN — the Codex reader's own fact on its interrupted row (a
 *  command the turn began had not ended at the Stop; the vendor's interrupt ends the turn, not its command, measured twice). One line
 *  under the row, worded here in the reader's language; a row with no fact (the Claude reader's, a turn that ran no command) says nothing */
export const commandRunningLine = () => t('A command that turn started may still be running in the background.');
export function appendCommandRunning(el, c) { if (c && c.commandRunning === true) addLine(el, commandRunningLine(), 'chat-command-running'); }
/** A USAGE WALL'S ROOM (lane agy-wall-signal): another model group of the walled account whose weekly window is read
 *  under 90 % — agy's own group name, the whole percent; a model switch continues the conversation there. */
const wallRoomLine = (r) => t('{name}: weekly limit {pct} % used — switch this conversation’s model to continue', { name: String(r.name || ''), pct: Number(r.usedPct) || 0 });
class ChatRenderers {
  /**
   * @param {Object} opts
   * @param {Object} opts.ws - WebSocket manager (for permission responses)
   * @param {string} opts.sessionId - Current session ID
   * @param {Object} opts.app - App controller (for opening files/editors)
   * @param {boolean} opts.compact - Compact mode flag
   * @param {HTMLElement} opts.messageList - Message list DOM element
   * @param {Function} [opts.onPermissionResolve] - Called when a permission is resolved (allow/deny)
   */
  constructor({ whoAsks = null, leadAsks = null, ws, sessionId, app, backend = 'claude', compact, messageList, ownLine, onPermissionResolve, onFork, onRewind, canRewind, onMsgMenu, getSessionCtx, onSendText, onOpenModelPicker, onQueueChipClick, getQueueCaps, isCollabLive, getPublishedFiles, onOpenArtifact = null, getWorkflowVerdict, getSourceWinId, peerFold, subagentKnown = null, getPermissionPromptCount = null, undeliveredActsOf = null, queueChipFor = null, resumeCancelWords = null, fromFile = false }) {
    // Is THIS collab card the one the next row would coalesce into, on a turn
    // that is still streaming? Only the VIEW knows (it owns the streaming flag
    // and the message list), and the answer decides live age vs frozen span.
    // Absent (view-only, sub-agent viewers) ⇒ always frozen, which is the
    // truth for a stopped transcript.
    this._isCollabLive = isCollabLive || null;
    // lane peer-card-fold: a peer card's Show / Hide is the VIEW's state keyed by message id ({isOpen, set}) — a
    // live patch, a fold pass, a reconnect rebuild and a trim re-render the card from it, never from the element
    this._peerFold = peerFold || null;
    this._ownLine = ownLine || null; // B-7b3d: the view's door for a line of the page's own (chat-end.js)
    this._onSendText = onSendText || null; // in-chat action buttons send through the live input (null = view-only)
    this._onOpenModelPicker = onOpenModelPicker || null; // B-e243: the conversation's OWN model picker opened as the status bar's click does (null = no picker here)
    this._onQueueChipClick = onQueueChipClick || null; // clicking a 'queued' chip steers that message (live windows only)
    this._getQueueCaps = getQueueCaps || null; // the VIEW's queue capability (harness row ∧ running wrapper); absent = view-only ⇒ inert chip
    this._undeliveredActsOf = undeliveredActsOf || null; // B-5a4d root unit 3 (r4682 M2): the VIEW's answer — what a «not delivered» chip offers (src/lib/undelivered-acts.js)
    this._queueChipFor = queueChipFor || null; // B-f3d9 U2's follow 2 (r10469 (1)): the VIEW's answer for a queue chip {steer, words} — the redraw road's own
    this._fromFile = fromFile;   // row B-1c52: the cards follow a program's FILE, which does not say whether a call without a result runs or waits for the person
    this.ws = ws;
    this.sessionId = sessionId;
    this.app = app;
    this._onOpenArtifact = onOpenArtifact; // lane artifacts-registries: a card opens through the view's ONE door (its kind's: /p/ link · Design window · file)
    this.backend = backend;
    this._subagentKnown = typeof subagentKnown === 'function' ? subagentKnown : null; // lane agy-subagent-cards: does this conversation have a card for a conversation:// link's sub?
    this._compact = compact;
    this._messageList = messageList;
    this._onPermissionResolve = onPermissionResolve || (() => {});
    this._leadAsks = leadAsks;   // what its lead has to do with one of its requests: (permission, call) → { lies, words, answered } (./lead-asks.js); absent = nothing is said of it
    this._whoAsks = whoAsks;   // what this page knows of the conversation (./who-asks-view.js whoFacts); absent = its cards name nobody
    this._onFork = onFork || null;
    this._onRewind = onRewind || null; // B-437e «Rewind to here» (chat-view _rewindFromMessage); absent = no button
    this._canRewind = canRewind || null; // …and is the conversation live here (a read-only / history view draws none)
    this._onMsgMenu = onMsgMenu || null; // the touch message menu (the … button, lane mobile-select); absent = no button
    this._getSessionCtx = getSessionCtx || null;
    this._resumeCancelWords = typeof resumeCancelWords === 'function' ? resumeCancelWords : null;   // r12958 (6): the page that pressed Cancel says «You cancelled»
    this._getPublishedFiles = getPublishedFiles || null; // toolCallId → published SendUserFile rows (owner ruling 8(c))
    this._getWorkflowVerdict = getWorkflowVerdict || null; // runId → the server's stalled verdict (the view keeps it; absent = none)
    this._getPermissionPromptCount = getPermissionPromptCount || null; // lane door-healthy-chat: the conversation's permission prompts so far (the third offers the folder)
    // THE WINDOW THIS CHAT IS DRAWN IN, read at click time (a restore can remap
    // window ids): a path / local link opened here is born beside it (split tabs
    // v2, F2 — app.linkPlacement). Absent ⇒ a free window, as before.
    this._getSourceWinId = getSourceWinId || null;
    this.setupLinkHandler();
  }

  // Session identity (cwd + host) for link resolution. The live-list lookup
  // only matches LIVE webui sessions — a view-only window's sessionId is
  // `view-…` and a terminated window's webuiId is gone, so links there lost
  // their host/cwd and probed the LOCAL machine (audit 2.192.0). ChatView's
  // _getSessionIds already solves this (openSpec fallback) — prefer it.
  /** The window this chat is drawn in, now (F2's source), or null. */
  _sourceWinId() {
    try { return this._getSourceWinId?.() || null; } catch { return null; }
  }

  _sessionCtx() {
    // publishedFiles rides the SAME accessor every link resolver already
    // calls, so a view-only / terminated window gets it too (its map is empty
    // until the /api/pages read lands, and an absent link is simply not drawn).
    const published = (() => { try { return this._getPublishedFiles?.() || null; } catch { return null; } })();
    try {
      const ids = this._getSessionCtx?.();
      if (ids && (ids.cwd || ids.host)) return { cwd: ids.cwd || '', host: ids.host || null, publishedFiles: published };
    } catch {}
    const sess = (this.app?.sidebar?._allSessions || []).find(s => s.webuiId === this.sessionId);
    return { cwd: sess?.cwd || '', host: sess?.host || null, publishedFiles: published };
  }

  // ── Message renderers ──

  /**
   * Localized display name for a tool-card header. Curated map for the
   * harness's built-in tools (user report: TaskCreate/TaskUpdate headers
   * read as unlocalized chrome); unknown/MCP tools fall back to the raw
   * name. Bash/Agent/Workflow stay as-is (proper-noun-like, with dedicated
   * surfaces). The raw name rides the card's title tooltip when it differs.
   */
  toolDisplayName(name) { return toolDisplayName(name); }


  /**
   * Shared compact/bubble wrapper for user, assistant, and tool messages.
   * role: 'user' | 'assistant' | 'tool'. Tool messages have no bubble in non-compact mode.
   */
  wrapMsg(el, role, label, html) {
    html = notesAfterBlocks(html);   // lane mask-value-shape r6 (m7): a tool's verbatim <pre> reads as written — a masked run's note follows it
    if (this._compact) {
      el.innerHTML = `<div class="chat-compact-msg"><span class="chat-role chat-role-${role}">${label}</span><div class="chat-compact-content">${html}</div></div>`;
    } else if (role === 'tool') {
      el.innerHTML = html;
    } else {
      el.innerHTML = `<div class="chat-bubble chat-bubble-${role}">${html}</div>`;
    }
  }

  renderUserMsg(msg) {
    const content = msg.content;
    if (!content?.length) return null;

    // CLI-injected page images (a Read on a PDF ships the extracted pages
    // into model context as image-only synthetic user records — the
    // normalizer coalesces the per-page burst into one flagged message).
    // One compact collapsible card; the pages render on expand.
    if (msg.imageAttachment) {
      const imgs = content.filter(b => b.type === 'image');
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-attach-pages';
      el._rawMsg = msg;
      const inner = imgs.map(b => `<img class="chat-img" src="data:${escHtml(b.mediaType || 'image/png')};base64,${escHtml(b.data)}"${roomOf(drawnSidesOfBase64(b.data))} alt="page" loading="lazy">`).join('');
      el.innerHTML = `<details class="chat-hook-details"><summary class="chat-hook-summary">${UI_ICONS.memo} ${escHtml(t('Attached pages ({n})', { n: imgs.length }))}</summary><div class="chat-attach-pages-body">${inner}</div></details>`;
      return el;
    }

    // Detect system notifications: command tags, meta directives, reminders
    const rawText = content.map(b => b.text || '').join('');
    // Provenance beats text-shape: a HUMAN-submitted prompt (msg.typed, from
    // the CLI's promptSource marker) is never a notification even if the user
    // pasted hook text verbatim; a CLI-synthesized record (msg.synthetic)
    // always is. The text regexes remain the fallback for old records that
    // predate these flags.
    // TEXT ADDRESSED TO THE ASSISTANT (lane S3, naive-user study 2): the Stop
    // hook's bookkeeping nudge and VibeSpace's own injection turns are NOTES —
    // one grey line, the text behind the expander, never a message-like card.
    // Before the notification regexes: a nudge shaped like a /goal check's
    // feedback must not be labelled "Goal check: not met".
    const note = assistantNoteOf(msg);
    if (note) return this._renderAssistantNote(msg, note);
    // THE PERSON'S ROW (lane minimap-person-rows): who wrote this record is ONE verdict, src/assistant-note.js personRow
    // (its notification shapes moved there from here) — the minimap's message list folds by the same one. A slash
    // command the person ran is still drawn as the command bubble (the notification path strips its tags).
    const origin = personRow(msg);
    const isNotification = origin.why === 'notification' || origin.why === 'command';
    if (msg.originKind === 'auto-resume') {
      // VibeSpace's auto-resume continue prompt (server-sent after a usage-limit
      // wall): a user-role record the CLI needs, but the OWNER never typed it —
      // label it so the transcript does not read as "I said continue" (2.369.32)
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-user chat-msg-auto-resume';
      el._rawMsg = msg;
      // The CAUSE rides on this card (2.369.97): "VibeSpace auto-resume — <why>"
      // replaces the separate notice card that used to follow every continue.
      const head = msg.originNote
        ? `${escHtml(t('VibeSpace auto-resume'))} — ${escHtml(msg.originNote)}`
        : escHtml(t('VibeSpace auto-resume — sent automatically after the usage limit cleared'));
      el.innerHTML = `<div class="chat-peer-head">${UI_ICONS.refresh || ''} ${head}</div><div class="chat-msg-content chat-peer-core">${escHtml(rawText)}</div>`;
      return el;
    }
    if (msg.originKind === 'peer-message' && isVibespaceNotice(msg.peerFrom, rawText, msg.peerVia)) {
      // VIBESPACE SPEAKING (lane S3): the browser handback, a Background Work
      // event, a channel wake — never "Message from …", which the testers (and
      // the assistant) read as another agent writing. WHO may be one (S3 verify
      // F3): the record's PATH says (`peerVia` — the ladder's own kind, or the
      // rung that named a transcript record); a peer is never a notice, however
      // it is named and whatever its first sentence says.
      return this._frameChip(this._renderVibespaceNotice(msg, rawText), msg);   // B-f3d9 U3: a notification's frame wears its queue state from its first draw
    }
    if (msg.originKind === 'peer-message') {
      // Cross-session peer message (2.349.0, owner report: an announce woke
      // the agent but the chat showed NOTHING — "都不知道agent到底收到了什么").
      // Distinct card: labeled, sender-attributed, core text prominent (the
      // harness wrapper line + trailing guidance paragraph are trimmed).
      return this._frameChip(this._renderPeerMsg(msg, rawText), msg);   // B-f3d9 U3: a peer's frame wears its queue state from its first draw
    }
    if (isNotification) {
      // B-3d90 (3): a scheduled wake-up says so — its words behind the expander, never a «You» bubble
      if (msg.originKind === 'wakeup') return this._renderNotificationMsg(rawText, { label: t('Scheduled wake-up'), detail: rawText.trim() });
      if (msg.originKind === 'program-note') return this._renderNotificationMsg(rawText, { label: t('Context added by Codex'), detail: rawText.trim() });   // B-2057: its surroundings, a project's AGENTS.md
      const skill = origin.why === 'notification' ? skillLoadedOf(msg) : null;   // its tags name a skill that the agent loaded: nobody ran a command
      if (skill) return this._renderNotificationMsg(rawText, { label: t('Skill loaded: {name}', { name: skill.name }), detail: skill.rest });
      return this._renderNotificationMsg(rawText, { of: origin.why === 'command' ? msg : null });
    }
    // B-3d90 (1, 4): the CLI's compaction summary and its interrupt marker — records nobody typed (personRow) — are
    // system cards: the summary behind the expander, the marker as one line (a stop happened — by the person or by the product; the words are the CLI's)
    if (origin.why === 'compact') return this._renderNotificationMsg(rawText, { label: t('Context compacted'), note: this._rewindEndsHere() ? t('You cannot rewind to messages above this, except where “Rewind to here” still shows.') : '', detail: rawText.trim() });
    if (origin.why === 'interrupt' && msg.heldCut) return this._heldCutRow(msg.heldCut);   // …and where its team's hold stopped it, that is what the one line says
    if (origin.why === 'interrupt') return this._renderNotificationMsg(rawText, { label: t('Turn stopped'), detail: INTERRUPT_ONLY_RE.test(rawText.trim()) ? '' : rawText.trim() }); // the marker says THAT a stop happened, never who pressed it (a stop the product sends writes the same marker); the result row says «Interrupted»
    // NOBODY CAN SAY WHO WROTE IT (r20277: what the lead had sent a member stood there as the person's own words): a card like another conversation's, which says so
    if (origin.why === 'unknown') {
      const el = document.createElement('div'); el.className = 'chat-msg chat-msg-system chat-peer-message chat-whose-unknown'; el._rawMsg = msg; const body = this._peerBodyHtml(msg, rawText);
      el.innerHTML = `<div class="chat-peer-head"><span class="chat-peer-title" title="${escHtml(t('The program’s own record does not say who wrote a message, and VibeSpace has no note of sending this one.'))}">${escHtml(t('It is not known who sent this'))}</span></div>${body.html}${content.filter((b) => b.type === 'image' && !b.gone).map((b) => imageMediaHtml({ dataUrl: `data:${b.mediaType || 'image/png'};base64,${b.data}`, mediaType: b.mediaType || 'image/png', name: t('Image') })).join('')}`; this._wirePeerFold(el, msg, body.who); return this._frameChip(el, msg);
    }
    // A FOR-YOU INBOX REPLY (design-user-inbox-reply D1.8): the user's own
    // message, sent from the inbox, opening with `[For you reply #<id>]` + the
    // quoted item. Recognised from the TEXT (the marker is a protocol value), so
    // the live stream and a history rebuild draw the same card: a head naming
    // the item, the quote folded, the reply as the body. Every piece escaped /
    // markdown-sanitized like any user message.
    const inboxReply = origin.why === 'tray-answer' ? parseInboxReply(rawText) : null;
    if (inboxReply) return this._renderInboxReply(msg, inboxReply, content);

    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-user';
    el._rawMsg = msg;
    const parts = content.map(b => {
      if (b.type === 'text') return `<div class="chat-text">${this.renderMarkdown(b.text, { typed: true })}</div>`;   // P2-15: its line breaks are chat.css's pre-wrap, never a <br> (the AX budget)
      // harness-supplied inline image (ACP/claude user attachment): same media
      // wrapper + zoom as the tool cards; the data: URL stays (small, no path on disk)
      // a picture the copy of a mid-turn message named whose kept file is gone (lane claude-steer-inject r5): the placeholder
      // SAYS so — never nothing, never a broken image
      if (b.type === 'image' && b.gone) return `<div class="chat-media chat-media-gone">${UI_ICONS.image} <span>${escHtml(b.late ? t('The picture could not be read just now') : t('Picture no longer kept'))}</span>${b.bytes ? ` <span class="chat-media-meta">${escHtml(t('{n} KB', { n: Math.max(1, Math.round(b.bytes / 1024)) }))}</span>` : ''}</div>`;
      if (b.type === 'image') return imageMediaHtml({ dataUrl: `data:${b.mediaType || 'image/png'};base64,${b.data}`, mediaType: b.mediaType || 'image/png', name: t('Image') });
      return '';
    }).join('');

    const textHtml = rawText.length > 500
      ? `<details class="chat-long-msg"><summary><span>${escHtml(rawText.substring(0, 120))}... ${t('({n} chars)', { n: rawText.length })}</span></summary>${parts}</details>`
      : parts;

    this.wrapMsg(el, 'user', t('You'), textHtml);
    // B-f3d9 U2's follow 2 (主开发 r10469 (1)): THE FIRST DRAW READS THE VIEW's ONE ANSWER — a bubble being handed (the hub's held word)
    // offers no press and says the handing words on every road that draws it; a view that gives no answer keeps the road of before
    const q = this._queueChipFor ? this._queueChipFor(msg) : null;
    ChatRenderers.applyQueueChip(el, msg, q ? q.steer : (this._canSteerQueue() ? this._onQueueChipClick : null), this._undeliveredActsOf ? this._undeliveredActsOf(msg) : null, q ? q.words : this._queueChipWords());
    return el;
  }

  _renderInboxReply(msg, r, content = []) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-user chat-msg-inbox-reply';
    el._rawMsg = msg;
    const qLines = String(r.quote || '').split('\n');
    // the summary names the item by its own words (quote line 2 = the item's text), else its id
    const gist = (qLines[1] || r.id).slice(0, 120);
    const html = `<div class="chat-peer-head chat-inbox-reply-head">${UI_ICONS.inbox || ''} ${escHtml(t('For you · reply to #{id}', { id: r.id }))}</div>`
      + `<details class="chat-inbox-quote"><summary>${escHtml(gist)}</summary><div class="chat-inbox-quote-body">${escHtml(r.quote)}</div></details>`
      + `<div class="chat-text">${this.renderMarkdown(r.reply || '', { typed: true })}</div>`
      // B-51dd: the pictures the reply carried — the plain bubble's own media card (a picture alone is a reply)
      + content.filter((b) => b && b.type === 'image' && !b.gone && b.data).map((b) => imageMediaHtml({ dataUrl: `data:${b.mediaType || 'image/png'};base64,${b.data}`, mediaType: b.mediaType || 'image/png', name: t('Image') })).join('');
    this.wrapMsg(el, 'user', t('You'), html);
    // B-f3d9 U2's follow 2 (主开发 r10469 (1)): THE FIRST DRAW READS THE VIEW's ONE ANSWER — a bubble being handed (the hub's held word)
    // offers no press and says the handing words on every road that draws it; a view that gives no answer keeps the road of before
    const q = this._queueChipFor ? this._queueChipFor(msg) : null;
    ChatRenderers.applyQueueChip(el, msg, q ? q.steer : (this._canSteerQueue() ? this._onQueueChipClick : null), this._undeliveredActsOf ? this._undeliveredActsOf(msg) : null, q ? q.words : this._queueChipWords());
    return el;
  }

  /** Can THIS SESSION inject a queued message into the running turn? ONE
   *  definition, owned by the view (backend-caps `inputModes.steer` projected
   *  through META **and** the running wrapper's own queue advert) — a renderer
   *  built without it (view-only history) renders the chip inert, which is
   *  exactly right: a dead session steers nothing. */
  _canSteerQueue() { return !!this._getQueueCaps?.()?.steer; }
  /** B-f3d9 U1b: the chip's words on THIS harness — its row declares its steer is a stop (`steerJoinsTurn: false`). r10099 (4): the
   *  live caps, else the harness row itself — a view-only window (no caps) still words the chip by its harness's fact. */
  _queueChipWords() { return { steerStops: this._getQueueCaps?.()?.steerJoinsTurn === false || getBackendMeta(this.backend)?.caps?.inputModes?.steerJoinsTurn === false }; }
  /** B-f3d9 U3 (主开发 r10543 line 4): A FRAME's CARD WEARS ITS QUEUE STATE FROM ITS FIRST DRAW, as a person's bubble does since U2's follow 2 —
   *  an attach or a rebuild that draws it while «Queued», handed back or not delivered draws its chip with it (neither `_renderPeerMsg` nor
   *  `_renderVibespaceNotice` drew one; the view's `_applyQueueChipsNow` reaches it only at a later refresh). A state mark only — no press,
   *  no acts (applyQueueChip reads the card's own originKind); its words the view's answer (`queueChipFor`: the handing word), else this
   *  renderer's. → el */
  _frameChip(el, msg) {
    if (!el || !msg || !msg.queueState) return el;
    const ask = this._queueChipFor ? this._queueChipFor(msg) : null;
    ChatRenderers.applyQueueChip(el, msg, null, null, ask ? ask.words : this._queueChipWords());
    return el;
  }

  /** THE QUEUE CHIP on a user bubble — 'queued' (waiting behind the running
   *  turn, clickable to steer where the harness allows it), 'steered' (injected
   *  into the running turn), 'removed' or 'stopped' (it had started when Stop
   *  cut it off, and its words went back into the input box — codex, lane
   *  codex-interrupted-putback), 'handed' (claude: written to the running turn,
   *  the agent reads it at its next tool call) or 'kept' (claude: Stop came
   *  before the agent read it — it stays in the conversation and goes with the
   *  next message; lane claude-steer-inject — drawn BELOW the stop's records,
   *  lane midturn-order). Idempotent: called on first render
   *  AND on the queueState edit op, so the chip never doubles.
   *  STATIC + injected click handler: the DOM-free render test drives it
   *  without a ChatRenderers instance, and the chip text is the ONE place the
   *  three states are worded. */
  /** A card this renderer never draws (the UNKNOWN EVENT / NEW FIELDS notices — renderSystemMsg returns null): ONE rule, so
   *  a reader of the list that needs «is it on screen» asks the same question (lane midturn-order r3 m11). */
  static drawsNothing(msg) {
    return !!msg && ((msg.noticeKind === 'unknown-record' && msg.content?.[0]?.type === 'unknown_record') || (msg.noticeKind === 'unknown-fields' && msg.content?.[0]?.type === 'unknown_fields'));
  }

  static applyQueueChip(el, msg, onSteer, acts = null, { steerStops = false, handing = false } = {}) {
    if (!el) return null;
    const prev = el.querySelector(':scope > .chat-queue-chip');
    if (prev) prev.remove();
    const prevActs = el.querySelector(':scope > .chat-undelivered-acts');   // B-5a4d root unit 3: the two acts beside the chip
    if (prevActs) prevActs.remove();
    const state = msg?.queueState;
    if (state !== 'queued' && state !== 'steered' && state !== 'removed' && state !== 'stopped' && state !== 'read' && state !== 'handed' && state !== 'kept' && state !== 'undelivered' && state !== 'unconfirmed' && state !== 'resent' && state !== 'dismissed') return null;
    // B-f3d9 U3 (主开发 r10543 lines 4, 5, 9): A FRAME's CARD — its own originKind 'peer-message' (its record's `peer`), never a harness —
    // wears its chip as a STATE MARK ONLY: no press (a peer's words are not the person's to steer) and no acts (nor to send again or
    // dismiss); handed back ('removed') it says «Not delivered — handed back to VibeSpace», never «Removed»; «Not delivered» at a stated
    // end names no next step
    const frame = msg?.originKind === 'peer-message';
    if (frame) { onSteer = null; acts = null; }
    const chip = document.createElement('button');
    const lost = state === 'removed' && (msg.doubt === 'torn' || msg.doubt === 'exit');   // row B-fea9: its program never read it. It wears the mark of an undelivered one, not the struck «Removed» of a row that was taken out
    chip.className = `chat-queue-chip chat-queue-chip-${lost ? 'undelivered' : state}${frame ? ' chat-queue-chip-frame' : ''}`;
    chip.type = 'button';
    chip.dataset.queueState = state;
    const icon = state === 'queued' ? UI_ICONS.clock : state === 'steered' || state === 'handed' ? UI_ICONS.bolt : state === 'stopped' || state === 'kept' || state === 'read' || state === 'resent' ? UI_ICONS.reply : UI_ICONS.close;
    // HELD WHILE THE TURN SETTLES (lane claude-steer-inject r5, the deadline-card law): a window in which the CLI owes a turn
    // holds it — the chip says so and counts down to the backstop (ChatView's one-second ticker rewrites the seconds)
    const settling = state === 'queued' && msg?.settling ? msg.settling : null;
    // B-f3d9 U2b (主开发 r10243 (2)): A WAIT SAYS WHAT THE STREAM WITNESSED — where the normalizer put the running turn's facts on the bubble
    // (`queueWait` {since, subs}: the ACP road, from its records) the title says the wait and its age (src/lib/wait-words.js), kept current
    // by the view's one ticker; claude / codex put none and keep their words (a pressable inject chip keeps them too)
    // its follow (主开发 r10403 (4)): A BUBBLE BEING HANDED (`handing`: the hub's `held` — the turn before ended, its own prompt is in its
    // waits) waits for no running turn: it says it is being handed, and no ticker rewrites that
    const handed = state === 'queued' && !settling && !!handing;
    const wait = state === 'queued' && !settling && !handed && msg?.queueWait && Number(msg.queueWait.since) > 0 && (steerStops || typeof onSteer !== 'function') ? msg.queueWait : null;
    const waitPress = wait && steerStops && typeof onSteer === 'function' ? 'stop' : '';
    const ahead = (state === 'queued' || state === 'undelivered') && typeof msg.waitsFor === 'string' ? msg.waitsFor : '';   // 主开发 r19146: it stands in front of the agent, in no queue of a turn; src/lib/chat-waits.js says what it waits for, and what of one that never went is not seen
    const label = ahead ? ahead : settling ? (settling.running ? t('Held — the previous turn’s follow-up is running') : t('Held — the turn is settling')) : state === 'queued' ? t('Queued') : state === 'steered' ? t('Steered') : state === 'stopped' ? t('Started, then stopped') : state === 'undelivered' ? t('Not delivered') : state === 'unconfirmed' ? t('Not confirmed')
      : state === 'resent' ? t('Sent again') : state === 'dismissed' ? t('Removed, not delivered')
      : state === 'handed' ? t('Handed to the turn') : state === 'kept' ? t('Unread when stopped — goes with your next message') : state === 'read' ? t('Read after the Stop — it went with a later message') : lost ? t('Not delivered') : frame ? t('Not delivered — handed back to VibeSpace') : t('Removed');
    // a countdown only while a timer exists, on THIS browser's clock (r6, the hub-clock law: ChatView turned the hub's `until`
    // into `localUntil` with the hub's `now` when the edit arrived; a restored page has no such pair and shows no seconds)
    const until = settling && !settling.running && Number(settling.localUntil) > 0 ? Number(settling.localUntil) : 0;
    chip.innerHTML = `${icon}<span>${escHtml(label)}</span>${until ? ` <span class="chat-settle-remaining" data-settle-until="${until}">${escHtml(formatSettleRemaining(until - Date.now()))}</span>` : ''}`;
    chip.title = ahead ? (state === 'queued' ? ahead : t('This message did not reach the agent. Copy it from here to send it again.')) : settling
      ? (settling.running ? t('Claude is running a message you handed over as a turn of its own — this one runs after it')
        : settling.why === 'handover' ? t('The turn ended before Claude took a message you handed over — it runs that one first; this message waits for it, and goes if it does not start in time')
          : settling.hook ? t('The stopped turn is running its prompt hook — this message waits until the turn settles') : t('The stopped turn is settling — this message waits for it; if the turn does not answer in time it is delivered then'))
      : handed ? t('Being handed to the agent')
      : wait ? waitChipTitle(wait, { press: waitPress })
      : state === 'queued'
      // B-f3d9 U1b (主开发 r9904): A CONTROL's WORDS NAME WHAT IT DOES ON THIS HARNESS — where the steer is a stop (the
      // harness row's `steerJoinsTurn: false`, carried by the view's caps) the press ends the running turn: it says so, and
      // it asks once before it does (chat-view `_sendQueueOp`); claude and codex keep their inject words
      // r10099 (4): where the fact stands the title never promises an inject — and where no press is offered it says the wait only
      ? ((steerStops || frame) ? (typeof onSteer === 'function' ? t('Waiting for the running turn to end — pressing it stops that turn and sends this now') : t('Waiting for the running turn to end')) : t('Waiting behind the running turn — steering it injects it now, at the agent’s next reply'))
      : state === 'steered' ? t('Injected into the running turn')
        : state === 'stopped' ? t('It had already started when Stop cut it off — its words are back in the input box')
        // B-5a4d root unit 3: the words say the road that is open HERE — the two acts beside the chip (a live conversation whose agent
        // ends such a message), «resume, then …» in a stopped view, and the words of before where the agent started before the update
        // B-f3d9 U3's follow (主开发 r10779 R1 «a title says only what the record says»): a frame's says it was not HANDED into the
        // conversation before its end — never what the agent read (a peer's message can reach the agent by its own tool)
        : state === 'undelivered' ? (frame ? t('The conversation ended before this message was handed to the agent') : acts && acts.resend ? t('The conversation ended before the agent read this message — send it again or dismiss it') : acts && acts.dismiss ? t('The conversation ended before the agent read this message — it has no words to send again: dismiss it, and attach what it carried to a new message') : acts && acts.stopped ? (acts.noDoor ? t('The conversation ended before the agent read this message — resume the conversation, then send it again') : t('The conversation ended before the agent read this message — resume the conversation, then send it again or dismiss it')) : acts && acts.starting ? t('The conversation ended before the agent read this message') : t('The conversation ended before the agent read this message — send it again'))
        // B-4f35 (主开发 r18410): the link to its machine died under it (`doubt`), the conversation goes on: the same mark, a true cause
        : state === 'unconfirmed' && msg.doubt === 'link' ? (acts && acts.dismiss ? t('The connection to its machine dropped as this message was sent — it may not have reached the agent; dismiss it to take it off here') : acts && acts.stopped ? t('The connection to its machine dropped as this message was sent — it may not have reached the agent; resume the conversation to dismiss it') : t('The connection to its machine dropped as this message was sent — it may not have reached the agent'))
        : state === 'unconfirmed' ? (acts && acts.dismiss ? t('The conversation ended while this message was being handed to the agent — it may not have reached it; dismiss it to take it off here') : acts && acts.stopped ? t('The conversation ended while this message was being handed to the agent — it may not have reached it; resume the conversation to dismiss it') : t('The conversation ended while this message was being handed to the agent — it may not have reached it'))
        : state === 'resent' ? t('You sent this message again — the new one is below')
        : state === 'dismissed' ? t('You removed this message — it was never delivered; it goes when the conversation is opened again')
          : state === 'handed' ? t('Handed to the running turn — the agent reads it at its next tool call')
            : state === 'kept' ? t('Stop came before the agent read it. It stays in the conversation, and the next request the agent sends carries it — so there is no need to send it again')
              : state === 'read' ? t('The agent read this message after the Stop, in a later request — sending it again would repeat it')
              : state === 'removed' && msg.doubt === 'torn' ? t('It did not reach the agent whole, so it did not run. Its words are back in the input box')
              : state === 'removed' && msg.doubt === 'exit' ? t('The conversation ended before the agent read this message')
              : frame ? t('Not delivered — handed back to VibeSpace') : t('Removed from the queue — it will not run');
    if (wait) { chip.dataset.waitSince = String(Number(wait.since)); chip.dataset.waitSubs = String(Math.max(0, Number(wait.subs) || 0)); chip.dataset.waitSays = 'chip'; chip.dataset.waitPress = waitPress; if (wait.working !== null && wait.working !== undefined && Number.isFinite(Number(wait.working))) chip.dataset.waitWorking = String(Math.max(0, Number(wait.working))); else delete chip.dataset.waitWorking; }   // B-f3d9 W4: the wrapper's «working», when its record gave it   // U2b: the view's one ticker keeps the title's age current (wait-words sayWait)
    if (state === 'queued' && typeof onSteer === 'function') {
      chip.onclick = (e) => { e.stopPropagation(); onSteer(msg); };
    } else if (lost || state === 'undelivered' || state === 'unconfirmed' || state === 'resent' || state === 'dismissed') {
      chip.onclick = (e) => { e.stopPropagation(); showToast(chip.title, { duration: 6000 }); };   // unit 3: a phone has no hover — a press shows the words
    } else {
      chip.disabled = true;
    }
    el.appendChild(chip);
    // unit 3: «Send again» («Not delivered» only) and «Dismiss», small, beside the chip — only where the view handed them (a live
    // conversation whose running agent ends such a message); never a greyed button: no act is drawn where none can act
    if (acts && (acts.resend || acts.dismiss) && (state === 'undelivered' || state === 'unconfirmed')) {
      const box = document.createElement('span');
      box.className = 'chat-undelivered-acts';
      for (const [kind, label] of [['resend', t('Send again')], ['dismiss', tc('undelivered', 'Dismiss')]]) {
        if (typeof acts[kind] !== 'function') continue;
        const b = document.createElement('button');
        b.type = 'button'; b.className = `chat-undelivered-act chat-undelivered-${kind}`; b.dataset.act = kind; b.textContent = label;
        b.onclick = (e) => { e.stopPropagation(); acts[kind](b); };
        box.appendChild(b);
      }
      el.appendChild(box);
    }
    // B-f3d9 U2's follow (主开发 r10403 (2)): THE NEXT STEP IN WORDS A TOUCH SCREEN SHOWS — where the stopped words are the harness row's
    // («resume the conversation, then send it again»: its wrapper serves no undelivered door) the way forward is drawn beside the chip, in
    // the acts' place, small: a phone has no hover. No button. Claude's stopped road (its door) is unchanged
    if (state === 'undelivered' && acts && acts.stopped && acts.noDoor) {
      const next = document.createElement('span');
      next.className = 'chat-undelivered-acts chat-undelivered-next';
      next.textContent = t('Resume the conversation, then send it again');
      el.appendChild(next);
    }
    return chip;
  }

  // Resolve a peer session NAME to the sidebar's live session record. Names
  // are mutable and non-unique — a miss is EXPECTED (renamed/killed sender);
  // log it and tell the user instead of failing silently (owner ask).
  _resolvePeerSession(name) {
    if (!name) return null;
    const all = this.app?.sidebar?._allSessions || [];
    const hits = all.filter((x) => (x.webuiName || x.name) === name || this.app?.sidebar?.getCustomName?.(x) === name);
    return hits.length === 1 ? hits[0] : (hits[0] || null);
  }
  _jumpToPeer(name) {
    // 'Background Work · <job>' senders are JOBS, not sessions (owner report:
    // the name rendered as a link but clicking failed the session lookup) —
    // open the Background Work panel instead of a doomed name resolution
    if (/^Background Work · /.test(String(name || ''))) { this.app.openJobs?.(); return; }
    const s = this._resolvePeerSession(name);
    if (!s) {
      track('peer-jump-unresolved', { name: String(name || '').slice(0, 40) });
      showToast(t('Session “{name}” not found — it may have been renamed or closed', { name }));
      return;
    }
    if (s.webuiId) this.app.attachSession(s.webuiId, s.webuiName || name, s.cwd, { mode: s.webuiMode, backend: s.backend || 'claude', backendSessionId: s.backendSessionId || s.sessionId });
    else if (s.runsIn) enterRow(this.app, s, name);   // row B-8c35
    else showToast(t('Session “{name}” is not open right now', { name }));
  }
  _renderPeerMsg(msg, rawText) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system chat-peer-message';
    el._rawMsg = msg;
    // core = message body without the harness's wrapper line and trailing
    // conduct paragraph (both are boilerplate around EVERY peer delivery)
    // server-posted frames (vibespace-msg / Background Work) carry their own boilerplate too — the sender is already
    // in the card head (2.363.0). ONE implementation: src/lib/peer-card-model.js peerCore (the fold verdict reads it)
    let core = peerCore(rawText);
    // the .197 integration: a group message the owner CLEARED — its card says so in this device's words (never the words)
    if (msg.peerCleared) core = clearedText();
    // ONE title element (lane S3): the head is a flex row with a 6 px gap, so the
    // sentence's three pieces — `Message from “`, the name link, `”` — were three
    // flex items and rendered `Message from “ VibeSpace browser ”`. The icon is
    // the only other item; the sentence flows as text inside `.chat-peer-title`.
    // (the normalizers trim a sender name at the source — injectPeerCard / peerDisplayName)
    // A PEER that took one of VibeSpace's names ("VibeSpace", "Background Work
    // · x", "vibe space browser" — case/whitespace-normalized) is said to be
    // exactly that (S3 verify F3): the card never shows the name alone, as if
    // VibeSpace had spoken.
    const impostor = !!msg.peerFrom && impersonatesVibespace(msg.peerFrom);
    const nameSpan = msg.peerFrom ? `<span class="chat-peer-name" role="link" tabindex="0">${escHtml(msg.peerFrom)}</span>` : '';
    // A GROUP MESSAGE (lane group-report-card; the owner: "怎么在那个对话里看不到你发了消息？"): "<sender> → <group>" —
    // the sender the same link a peer card has, the group a link to its window; the head's tooltip says whether it
    // rode this turn or woke the agent; under the text, "cut short" when the agent was shown it cut, and "… and N
    // more" on the oldest card of a report that did not show every message. A PEER's words (peerVia 'peer') —
    // never a VibeSpace notice. Every string escaped; the facts are the normalizer's sanitized `peerGroup`.
    const g = msg.peerGroup && typeof msg.peerGroup === 'object' && msg.peerGroup.id ? msg.peerGroup : null;
    const groupSpan = g ? `<span class="chat-peer-group" role="link" tabindex="0">${escHtml(g.name || g.id)}</span>` : '';
    // A REPORT OF SEVERAL SENDERS (lane peer-card-sender, B-9fd6 — the owner: "我看到的全是another啥啥啥"): every one is
    // named, "A, B, C and N more → <group>" (the sanitized `authors`, ≤ 3, the owner "You"), each its own link
    const authorHtml = (a) => {
      if (a.self) return escHtml(t('You'));
      const sp = `<span class="chat-peer-name" role="link" tabindex="0" data-peer="${escHtml(a.name)}">${escHtml(a.name)}</span>`;
      return impersonatesVibespace(a.name) ? t('an agent calling itself “{name}”', { name: sp }) : sp;
    };
    const several = !!g && Array.isArray(g.authors) && g.authors.length + (Number(g.authorsMore) || 0) > 1;
    const namesHtml = several ? g.authors.map(authorHtml).join(', ') : '';
    const whoHtml = !g ? '' : several ? (g.authorsMore > 0 ? t('{names} and {n} more', { names: namesHtml, n: g.authorsMore }) : namesHtml)
      : g.self ? escHtml(t('You')) : !msg.peerFrom ? escHtml(t('another agent'))
        : impostor ? t('an agent calling itself “{name}”', { name: nameSpan }) : nameSpan;
    const nameHtml = g ? t('{from} → {group}', { from: whoHtml, group: groupSpan })
      : !msg.peerFrom ? escHtml(t('Message from another session'))
        : impostor ? t('Message from an agent calling itself “{name}”', { name: nameSpan })
          : t('Message from “{name}”', { name: nameSpan });
    const headTip = !g ? '' : g.via === 'wake' ? t('A group message — it woke this agent (its own turn)') : t('A group message — delivered with this turn; nobody was woken for it');
    const groupNotes = !g ? [] : [
      g.cut ? t('Cut short in the agent’s report — the whole message is in {group}', { group: g.name || g.id }) : null,   // B-c127: the group by its NAME (the head's link opens it)
      g.more > 0 ? t('… and {n} more in {group}', { n: g.more, group: g.name || g.id }) : null,
    ].filter(Boolean);
    if (g) { el.classList.add('chat-group-message'); el.dataset.groupId = g.id; }
    const body = this._peerBodyHtml(msg, core);
    el.innerHTML = `<div class="chat-peer-head"${headTip ? ` title="${escHtml(headTip)}"` : ''}><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/></svg><span class="chat-peer-title">${nameHtml}</span></div>${body.html}${groupNotes.map((n) => `<div class="chat-group-note">${escHtml(n)}</div>`).join('')}`;
    this._wirePeerFold(el, msg, body.who);
    if (g) {
      const open = (e) => { e.stopPropagation(); this.app?.openChannel?.(GROUP_ADAPTER_ID, g.id); };
      const gEl = el.querySelector('.chat-peer-group');
      if (gEl) { gEl.onclick = open; gEl.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } }; }
    }
    // A STORED RESET CREDIT this card offers (the wall card / the auto-resume
    // arm card — design-reset-credits §5, p2): ONE button opening THE confirm
    // dialog on the account the offer names; the click alone spends nothing.
    // The offer is the normalizer's sanitized `{available, mode, accountKey}`
    // (src/reset-credit.js offerOf) — numbers, a mode and a plain id, never markup.
    this._appendResetCreditBtn(el, msg);
    // each named sender is its own link (a report of several names them all — B-9fd6)
    for (const nameEl of el.querySelectorAll('.chat-peer-name')) nameEl.onclick = (e) => { e.stopPropagation(); this._jumpToPeer(nameEl.dataset.peer || msg.peerFrom); };
    if (msg.peerFrom) {
      // lane ui-controls-and-bugs (the walk: right-click on a peer card showed nothing): showContextMenu takes (x, y, items) — `(e, items)` threw
      el.querySelector('.chat-peer-head').oncontextmenu = (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!impostor && /^Background Work · /.test(String(msg.peerFrom || ''))) { // an agent CALLING itself Background Work gets the peer menu
          showContextMenu(e.clientX, e.clientY, [
            { label: t('Open Background Work'), action: () => this.app.openJobs?.() },
            { label: t('Copy sender name'), action: () => copyText(msg.peerFrom) },
          ]);
          return;
        }
        const s = this._resolvePeerSession(msg.peerFrom);
        showContextMenu(e.clientX, e.clientY, [
          { label: t('Open session'), action: () => this._jumpToPeer(msg.peerFrom) },
          ...(s ? [{ label: t('Session properties'), action: () => this.app.openSessionProps(s) }] : []),
          { label: t('Copy sender name'), action: () => copyText(msg.peerFrom) },
        ]);
        if (!s) track('peer-menu-unresolved', { name: String(msg.peerFrom || '').slice(0, 40) });
      };
    }
    return el;
  }

  /** a sentence that names Manage agents has its door beside it: opened at the machine this conversation runs on. null = this page has none */
  _manageAgentsDoor() {
    const app = this.app;
    if (!app || typeof app._showAgentsFor !== 'function') return null;
    let hostId = null; try { const ctx = this._getSessionCtx ? this._getSessionCtx() : null; hostId = ctx && ctx.host ? String(ctx.host) : null; } catch { hostId = null; }
    const door = document.createElement('button');
    door.type = 'button'; door.className = 'chat-resume-cancel chat-resume-update'; door.textContent = t('Open Manage agents');
    door.onclick = () => { try { app._showAgentsFor(hostId); } catch { /* the dialog says its own failure */ } };
    return door;
  }

  /** A VibeSpace NOTE to the assistant (lane S3): one grey line naming what
   *  VibeSpace told the assistant, the payload behind the expander. It keeps
   *  `chat-msg-hook` (chat.showHookCards still hides it, as it hid the old
   *  "Stop hook feedback" card), `chat-vs-note` is its own switch
   *  (chat.showAssistantNotes) and the 'note' fold kind folds it with the
   *  bookkeeping calls it asked for. `_rawMsg` is the REAL record: the fold
   *  classifier reads it. Every string escaped. */
  _renderAssistantNote(msg, note) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system chat-system-notification chat-msg-hook chat-vs-note';
    el._rawMsg = msg;
    el.dataset.note = note.what;
    el.title = t('Text VibeSpace sent to the assistant — not part of your conversation');
    el.innerHTML = `<details class="chat-hook-details"><summary class="chat-hook-summary">${escHtml(t(noteSentence(note.what)))}</summary><pre class="chat-hook-output chat-pre-wrapped">${escHtml(note.text)}</pre></details>`;
    return el;
  }

  /** A VibeSpace NOTICE (lane S3): the browser handback, a Background Work
   *  event, a channel wake — a system card titled "VibeSpace · <what happened>"
   *  (the title from the producer's own parser where it has one), the body the
   *  delivered words minus the CLI's frame and our head. Every string escaped;
   *  the body through the same sanitized markdown as any message. */
  _renderVibespaceNotice(msg, rawText) {
    // 主开发 r8373: a card that carries its template and params (`peerI18n` — auto-resume's armed card) is said in THIS page's
    // language; its stored words (the card as an older release made it) are what a card without one shows
    if (msg && msg.peerI18n) { try { rawText = noticeWords({ text: rawText, i18n: msg.peerI18n }, t, { when: (ms, form) => stampAt(ms, form === 'iso' ? { full: true } : undefined), dur: (ms) => durationMark(ms) }) || rawText; } catch { } }
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system chat-vs-notice';
    el._rawMsg = msg;
    const plain = msg ? asksCardWords(msg.peerI18n, t) : null;   // row B-36ef: its words come out of files: text, whole, laid in below the head
    const view = plain ? { title: { text: plain.title }, body: '', folded: false } : noticeCardView(msg.peerFrom, rawText, { facts: noticeFacts });
    const what = view.title.key ? t(view.title.key, Object.fromEntries(Object.entries(view.title.params || {}).map(([k, v]) => [k, v && typeof v === 'object' && v.key ? t(v.key, v.params || {}) : v]))) : String(view.title.text || '');   // a param that is itself a key is translated (the hand-over's "why it waited", lane notify-retry)
    const head = what ? t('VibeSpace · {what}', { what }) : t('VibeSpace');
    // B-c127 (the owner: "oc_e53d…: 1 message"): a CHANNEL notice names its conversation — the server's ref
    // (`peerChannel`: name, account, ids) or, on a card rebuilt from the transcript, the block's own head read back —
    // and that name is a link through the ONE door. A live card's words open with the name: it becomes the link there.
    const ref = channelRefOf(msg.peerChannel) || view.ref || null;
    const lead = ref && !view.folded ? channelSplitLead(view.body, ref.name) : null;
    // `folded`: the title already says what happened FOR THE USER (a producer's
    // own parser read it), so the words the ASSISTANT was given ("Re-orient
    // before continuing …") sit behind an expander — never as conversation
    const body = !view.body || lead ? ''
      : view.folded ? `<details class="chat-vs-notice-told"><summary>${escHtml(view.foldLabel && view.foldLabel.key ? t(view.foldLabel.key, view.foldLabel.params || {}) : t('What the assistant was told'))}</summary><div class="chat-text">${this.renderMarkdown(view.body)}</div></details>`
        : ref ? `<div class="chat-text">${escHtml(view.body)}</div>`   // verify r1 F4: a channel card's words (a title, a sender's name) are TEXT — never markdown that draws a peer's link
        : null;
    // lane peer-card-fold: a notice shown whole (a job's report) folds like any peer card — head + preview + Show; a CHANNEL
    // card's words stay TEXT (B-c127 verify r1 F4), so it never takes the markdown fold (composed at the 2.369.202 integration)
    // lane exit-card-margin (the owner: 「No raw strings in cards」): a Machines RUN card says who did what to what — the
    // command (its length, its paths) is in the run block's 技术细节 fold, never in the words (a command is not prose)
    const runWords = machineRunWords(msg);
    // 主开发 r7877 (5): a card whose producer says its sentence is read WHOLE (the reset mark's proof cards) is never folded to a preview
    const whole = !runWords && view.body && !view.folded && !ref ? (view.whole ? { html: `<div class="chat-text">${demoteHeadings(this.renderMarkdown(String(view.body).trim()))}</div>`, who: 'VibeSpace', folded: false } : this._peerBodyHtml(msg, view.body, 'VibeSpace')) : null;
    el.innerHTML = `<div class="chat-vs-notice-head">${UI_ICONS.info || ''}<span class="chat-vs-notice-title">${escHtml(head)}</span></div>${ref ? '<div class="chat-vs-notice-conv-line"></div>' : ''}${runWords ? `<div class="chat-text">${escHtml(runWords)}</div>` : whole ? whole.html : body || ''}`;
    if (whole) this._wirePeerFold(el, msg, whole.who);
    if (plain) { const box = el.appendChild(document.createElement('div')); box.className = 'chat-text'; for (const l of plain.lines) box.appendChild(document.createElement('div')).textContent = l; }
    if (ref) this._channelRefLine(el.querySelector('.chat-vs-notice-conv-line'), ref, lead ? lead.rest : '');
    this._appendResetCreditBtn(el, msg); // VibeSpace's usage-limit card offers a stored reset credit (design-reset-credits §5)
    // lane-exit-run-output E3 (the owner: "执行了指令怎么看不到回复"): the "Machines · <machine>" card carries the run's output
    // block — the first three lines of stderr (else stdout) in mono under the exit line, and "Show output" opening the
    // stored heads (4 KiB per stream, a cut SAID). Text a machine wrote: textContent only. The block is part of THIS
    // card (an expander on the element, never a second card, never re-created on a toggle).
    if (msg.exitRun && typeof msg.exitRun === 'object') el.appendChild(exitRunBlock(msg.exitRun, { id: msg.id, fold: this._peerFold }));   // + lane phone-run-box: its folds kept by the message's id
    // lane machine-card-compact: …and its ONE line for inside its machine's group (drawn only there — chat.css)
    const ml = machineLineOf(msg);
    if (ml) this._machineLine(el, msg, ml);
    return el;
  }

  /** lane machine-card-compact (the owner: "如果整体已经显示了是win-desk1 每个指令没必要都展示吧"): a Machines card's ONE line,
   *  drawn only inside its machine's group (the fold pass sets .chat-machine-compact; the head names the machine) — what it
   *  did + the outcome (alert style when it failed), the whole line's text ON the line (one line, cut with "…", never a
   *  hover title), a failure's first error line under it. The line toggles THIS call's detail in place (the decoded
   *  script, Show full command, the output heads); the open state is the per-message fold state (_peerFold). Text only. */
  _machineLine(el, msg, ml) {
    el.classList.add('chat-machine-card');
    if (msg.exitRun && typeof msg.exitRun === 'object') el.classList.add('chat-machine-run');
    const line = document.createElement('div');
    line.className = 'chat-mline' + (ml.failed ? ' chat-mline-alert' : '');
    line.setAttribute('role', 'button');
    line.tabIndex = 0;
    const arrow = document.createElement('span'); arrow.className = 'chat-mline-arrow'; arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '▸';
    const what = document.createElement('span'); what.className = 'chat-mline-what'; what.textContent = ml.what;
    line.append(arrow, what);
    const outcome = runOutcomeWords(msg) ?? ml.outcome;   // + lane phone-run-box: a run's outcome in the page's words; a copy's and a failed call's stay the hub's (runOutcomeWords' note)
    if (outcome) { const out = document.createElement('span'); out.className = 'chat-mline-out'; out.textContent = '· ' + outcome; line.appendChild(out); }
    const head = el.querySelector(':scope > .chat-vs-notice-head');
    el.insertBefore(line, head ? head.nextSibling : el.firstChild);
    if (ml.error) { const err = document.createElement('div'); err.className = 'chat-mline-err'; err.textContent = ml.error; line.after(err); }
    const set = (open) => { el.classList.toggle('chat-mline-open', open); line.setAttribute('aria-expanded', String(open)); };
    set(!!(msg.id && this._peerFold?.isOpen?.(msg.id)));
    const toggle = (e) => { e.stopPropagation(); const open = !el.classList.contains('chat-mline-open'); set(open); if (msg.id) this._peerFold?.set?.(msg.id, open, el); };
    line.onclick = toggle;
    line.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } };
  }

  /** lane peer-card-fold: a peer card's body — whole, or folded to ONE preview line (the summary, shown only while
   *  closed: open leaves no row of its own behind — lane exit-card-margin); headings demoted either way. The switch is
   *  the card's head (`_wirePeerFold`). `who` = the sender for the label. */
  _peerBodyHtml(msg, text, who) {
    const fold = peerCardFold(msg, { setting: this.app?.settings?.get?.(PEER_FOLD_SETTING) !== false, text });
    const name = who ?? fold.headLine;
    const md = `<div class="chat-text">${demoteHeadings(this.renderMarkdown(String(text || '').trim()))}</div>`;
    if (!fold.collapsed) return { html: md, who: name, folded: false };
    const open = !!(msg?.id && this._peerFold?.isOpen?.(msg.id));
    return { who: name, folded: true, html: `<details class="chat-peer-fold"${open ? ' open' : ''}><summary class="chat-peer-fold-summary" tabindex="-1"><span class="chat-peer-preview">${escHtml(fold.previewText)}</span></summary>${md}</details>` };
  }

  /** lane exit-card-margin (主开发 2026-10-18, the owner's group card: an empty ▾ row once open, a Show/Hide pill no other
   *  card has): ONE switch, as on every foldable card — the HEAD's ▸/▾ (a button, its label naming the sender); a press
   *  anywhere on the head but a link toggles too, and so does the preview line. The toggle reports to the view (the
   *  state lives there); the ▸/▾ and the label follow the state. */
  _wirePeerFold(el, msg, who) {
    const det = el.querySelector(':scope > details.chat-peer-fold');
    if (!det) return;
    el.classList.add('chat-peer-folded');
    const head = el.firstElementChild !== det ? el.firstElementChild : null;   // the card's head: its first child (a peer's, a notice's)
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.className = 'chat-peer-fold-arrow';
    const said = () => { arrow.textContent = det.open ? '▾' : '▸'; arrow.setAttribute('aria-expanded', String(det.open)); arrow.setAttribute('aria-label', peerFoldLabel(det.open, who)); };
    said();
    if (head) {
      head.prepend(arrow);
      head.classList.add('chat-peer-fold-head');
      // a link in the head is its own door; a drag that selected words is not a press
      head.addEventListener('click', (e) => { if (e.target.closest?.('a, [role="link"]') || String(window.getSelection?.() || '')) return; det.open = !det.open; });
    } else { arrow.onclick = () => { det.open = !det.open; }; det.before(arrow); }
    det.addEventListener('toggle', () => {
      said();
      if (msg?.id) this._peerFold?.set?.(msg.id, det.open, el);
    });
  }

  /** B-c127: the conversation's name as a link (textContent — a title is vendor words) + the card's own words after it. */
  _channelRefLine(line, ref, rest) {
    if (!line) return;
    const a = document.createElement('span');
    a.className = 'chat-vs-notice-conv';
    a.setAttribute('role', 'link');
    a.tabIndex = 0;
    a.textContent = ref.name;
    a.dir = 'auto';   // verify r1 F6: its own bidi island — a right-to-left name never carries the count after it ("1 :שלום")
    a.title = ref.account ? `${t('Open this conversation')} · ${ref.account}` : t('Open this conversation');
    const open = (e) => { e.stopPropagation(); this._openChannelRef(ref); };
    a.onclick = open;
    a.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } };
    line.appendChild(a);
    if (rest) line.appendChild(document.createTextNode(rest));
  }
  /** The ONE door. A rebuilt card knows the conversation's id but not its account's: the server resolves it by id
   *  across accounts (design 008: `rows?conv=` — the first screen no longer holds every conversation). */
  async _openChannelRef(ref) {
    if (ref.adapterId) { this.app?.openChannel?.(ref.adapterId, ref.convId); return; }
    const d = await fetchJson('/api/channels/rows?conv=' + encodeURIComponent(String(ref.convId || '')));
    const rows = d && Array.isArray(d.rows) ? d.rows : [];
    const hit = rows.find((c) => c && c.id === ref.convId && (!ref.account || c.adapterLabel === ref.account)) || rows.find((c) => c && c.id === ref.convId);
    if (hit) this.app?.openChannel?.(hit.adapterId, hit.id);
    // B-f37d C4a (主开发 r8567): the older mail not read yet (or not readable now) is never «not in Channels any more» — a thread on disk
    else if (d && d.error && /^(archive-|cold-)/.test(String(d.code || ''))) showToast(routeErrorText(d), { type: 'error' });
    else showToast(t('This conversation is not in Channels any more'), { type: 'error' });
  }

  /** lane browser-propose: the proposal card's in-place patch (chat-view `_onEditMessage` — never a swap). */
  patchProposal(el, msg) { patchProposalCard(el, msg); }
  patchArtifact(el, msg) { patchArtifactCard(el, msg); }

  /** THE BROWSER SESSION CARD (2026-09-27): `msg.content[0]` = the normalizer's sanitized block (src/browser-sessions.js
   *  cardBlock — ids, instants, counts, a profile's name; never markup). Every string through textContent; the icon from
   *  icons.js; the end card's Replay = the house text button opening the replay window on THAT session. */
  _renderBrowserSessionCard(msg) {
    const b = msg.content[0];
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system chat-vs-notice chat-browser-session';
    el._rawMsg = msg;
    el.dataset.browserSession = String(b.session || '');
    el.dataset.phase = b.phase === 'end' ? 'end' : 'start';
    const head = document.createElement('div');
    head.className = 'chat-vs-notice-head';
    head.innerHTML = b.phase === 'end' ? UI_ICONS.browserReplay : UI_ICONS.browserLive;
    const title = document.createElement('span');
    title.className = 'chat-vs-notice-title chat-browser-session-title';
    title.textContent = t('VibeSpace · {what}', { what: b.phase === 'end' ? endCardText(b) : startCardText(b) });
    head.appendChild(title);
    el.appendChild(head);
    { const w = this._browserStartNote(b); if (w) { const g = document.createElement('div'); g.className = 'chat-browser-session-note chat-status-dim'; g.textContent = w; el.appendChild(g); } }   // r3786 (hold 5): «not kept» on the card
    if (b.phase === 'end') {
      if (b.framesRemoved) { const g = document.createElement('div'); g.className = 'chat-browser-session-note chat-status-dim'; g.textContent = framesGoneText(b.limit); el.appendChild(g); }
      const resumable = this._browserResumeOffer(b);
      if (!endCardReplays(b) && !resumable) { this._noteBrowserCard(b, el, null); return el; } // nothing to watch: the head says "0 actions" and why the session ended — no Replay
      const row = document.createElement('div');
      row.className = 'chat-browser-session-actions';
      if (endCardReplays(b)) {
        const replay = textBtn(t('Replay'), () => this.app?.openBrowserReplay?.({ browserKey: b.browserKey || null, conversation: (() => { try { const ids = this._getSessionCtx?.(); return ids && (ids.claudeId || ids.backendSessionId) || null; } catch { return null; } })(), session: b.session }), 'chat-browser-session-replay');
        replay.title = t('Watch this browser session again, action by action');
        row.appendChild(replay);
      }
      // lane browser-resume B (§3.9, the owner's ruling 2): the NEWEST end card of the conversation's OWN browser offers
      // Resume while THE fact says it is stopped with something kept — the same route as the live view's; the live view opens
      let resume = null;
      if (resumable) {
        resume = textBtn(t('Resume'), () => this._resumeBrowserFromCard(resume), 'chat-browser-session-resume');
        resume.title = t('Reopen this browser with its last tabs');
        row.appendChild(resume);
      }
      el.appendChild(row);
      this._noteBrowserCard(b, el, resume);
    } else this._noteBrowserCard(b, el, null);
    return el;
  }
  /** r3786 (hold 5): the conversation's OWN browser's start was NOT KEPT (or handed a new browser past the start's reconcile) — its newest
   *  card says so, from THE fact (own.startNote); '' otherwise */
  _browserStartNote(b) {
    try {
      if (!b || !this.sessionId) return '';
      const key = String(b.browserKey || '');
      if (!/^bk-[0-9a-f]{8}$/.test(key)) return '';
      if (((this.app && this.app._browserProfiles && this.app._browserProfiles.profiles) || []).some((p) => p && p.id === b.profileId)) return '';
      const row = (this.app?.sidebar?._allSessions || []).find((x) => x && x.webuiId === this.sessionId) || null;
      const fact = row && row.browserFact;
      if (!fact || fact.key !== key) return '';
      const last = this._browserCardLast;
      if (last && Number(last.at) > Number(b.at || 0)) return '';
      return startNoteWords(fact, t);
    } catch { return ''; }
  }
  /** lane browser-resume B: may THIS end card offer Resume? The conversation's OWN browser (its key, not a helper's, not a
   *  named profile's), the fact says resumable, and no newer card of this conversation's browser was drawn. */
  _browserResumeOffer(b) {
    try {
      if (!b || b.phase !== 'end' || !this.sessionId) return false;
      const key = String(b.browserKey || '');
      if (!/^bk-[0-9a-f]{8}$/.test(key)) return false;
      const named = ((this.app && this.app._browserProfiles && this.app._browserProfiles.profiles) || []).some((p) => p && p.id === b.profileId);
      if (named) return false;
      const row = (this.app?.sidebar?._allSessions || []).find((x) => x && x.webuiId === this.sessionId) || null;
      const fact = row && row.browserFact;
      if (!fact || fact.key !== key || !ownResumable(fact)) return false;
      const last = this._browserCardLast;
      return !(last && Number(last.at) > Number(b.at || 0));
    } catch { return false; }
  }
  /** The newest browser-session card of this chat so far — a newer one takes an older end card's Resume away (a start
   *  card: the browser runs again; an end card: the newest one offers it). Pages render out of order: only a newer wins. */
  _noteBrowserCard(b, el, resumeBtn) {
    const at = Number(b && b.at) || 0;
    const last = this._browserCardLast;
    if (last && Number(last.at) > at) return;
    if (last && last.resume && last.resume.isConnected) last.resume.remove();
    this._browserCardLast = { at, el, resume: resumeBtn };
  }
  async _resumeBrowserFromCard(btn) {
    if (!this.sessionId || (btn && btn.disabled)) return;
    if (btn) btn.disabled = true;
    const r = startSaid(await fetchJson(`/api/browser/session/${encodeURIComponent(this.sessionId)}/resume`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: '~ephemeral' }) }), t);
    if (btn) btn.disabled = false;
    if (!r || r.error) { showToast(t('Could not resume the browser: {why}', { why: String((r && r.error) || t('server unreachable')) }), { type: 'error', duration: 7000 }); return; }
    const n = Number(r.restored) || 0;
    showToast(r.already ? t('The browser is running — reconnecting') : n ? t('Resumed — {n} tab(s) reopened', { n }) : t('Resumed — the browser runs again'), { duration: 4000 });
    if (btn && btn.isConnected) btn.remove();
    try { this.app?.openBrowserLive?.({ sessionId: this.sessionId }); } catch { /* the live view is optional */ }
  }

  /** A STORED RESET CREDIT a card offers (the wall card / the auto-resume arm
   *  card — design-reset-credits §5, p2): ONE button opening THE confirm dialog
   *  on the account the offer names; the click alone spends nothing. The offer
   *  is the normalizer's sanitized `{available, mode, accountKey}`
   *  (src/reset-credit.js offerOf) — numbers, a mode and a plain id, never
   *  markup. Shared by the peer card and the VibeSpace notice card (lane S3:
   *  the usage-limit card is VibeSpace speaking, so it wears the notice card). */
  _appendResetCreditBtn(el, msg) {
    const rc = msg && msg.resetCredit;
    // lane reset-path R3: a card a later fact answered (the credit used, the limit reset, the account usable
    // again) shows ONE line stating the outcome instead of the button — the PURE view decides
    const view = resetCreditCardView(rc, { fmtTime: fmtInstant });
    if (view.line) {
      const line = document.createElement('div');
      line.className = 'chat-reset-credit-resolved';
      line.textContent = t(view.line.key, view.line.params || {});
      el.appendChild(line);
      return;
    }
    if (view.button) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chat-reset-credit-btn';
      b.innerHTML = `${UI_ICONS.refresh || ''}<span>${escHtml(t('Use a reset credit'))}</span>`;
      b.title = Number(rc.available) === 1 ? t('1 stored reset credit on this account — opens the confirmation') : t('{n} stored reset credits on this account — opens the confirmation', { n: Number(rc.available) });
      b.onclick = (e) => { e.stopPropagation(); openResetCreditDialog(this.app, { accountKey: rc.accountKey, sessionId: this.sessionId || null }); };
      el.appendChild(b);
    }
  }

  /** lane reset-path R3: the card's in-place patch (chat-view `_onEditMessage` on a `resetCredit` edit — the
   *  element, its text and its fold stay; only the button becomes the outcome line). */
  patchResetCredit(el, msg) {
    if (!el) return;
    for (const old of el.querySelectorAll(':scope > .chat-reset-credit-btn, :scope > .chat-reset-credit-resolved')) old.remove();
    this._appendResetCreditBtn(el, msg);
  }

  /** `of` = the person's own message (a command they ran): its card keeps it, so it can be opened in the editor and gone back to, as a bubble can */
  _renderNotificationMsg(rawText, { label: named = null, note = '', detail: namedDetail = '', of = null } = {}) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system chat-system-notification';
    el._rawMsg = of || { role: 'system' };
    if (named) { // B-3d90: a record whose verdict names its card (a compaction summary, an interrupt marker, a scheduled prompt)
      el.innerHTML = namedDetail ? `<details class="chat-hook-details"><summary class="chat-hook-summary">${escHtml(named)}</summary>${note ? `<p>${escHtml(note)}</p>` : ''}<pre class="chat-hook-output">${escHtml(namedDetail)}</pre></details>` : `<span class="chat-system-text">${escHtml(named)}</span>`;
      return el;
    }

    // Extract readable label from tagged content
    let label = '', detail = '';
    const sh = of ? shellOf(rawText) : null, said = of ? null : shellSaid(rawText);   // row B-59eb: a line the person ran in the program's own shell, and what it said
    const cmd = of && !sh ? commandOf(rawText) : null;   // a person's command alone: a line that quotes one is its own text
    const stdoutMatch = rawText.match(/<local-command-stdout>([\s\S]*?)<\/local-command-stdout>/);
    const hookMatch = rawText.match(/^A session-scoped Stop hook is now active with condition: "([\s\S]*?)"/);
    const hookFeedback = rawText.match(/^Stop hook feedback:\s*\[[\s\S]*?\]:\s*([\s\S]*)/);
    // lane chat-attachments-persist (road 1): the CLI's «[Image source: /tmp/claude-…/images/N.png]» beside a pasted picture
    // names ITS OWN temporary copy — the picture itself is kept in this conversation's history (the transcript holds its
    // bytes; the view draws them from there). Said so, never as if the temp path were where it lives.
    if (/^\s*\[Image source: [^\]\n]+\]\s*$/.test(rawText)) {
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.image || ''} ${escHtml(t("The picture is kept in this conversation's history"))}</span>`;
      el.title = t("Claude Code also made its own temporary copy; this conversation keeps the picture itself");
      return el;
    }

    // Background-task wakeup (2.229.2): the harness re-invokes the agent with
    // a <task-notification> block when a background task/workflow completes —
    // previously invisible (see the normalizer's origin.kind note), now a
    // first-class dim card naming the task + status, full payload expandable.
    const taskNotif = !sh && !cmd && said === null && rawText.match(/<task-notification>[\s\S]*?<\/task-notification>/);   // …never what a line in the shell printed, nor what a command was given
    let labelIcon = ''; // SVG prefix rendered outside escHtml (label text is escaped)
    if (taskNotif) {
      const tag = (name, text = rawText) => { const m = text.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)); return m ? m[1].trim() : ''; };
      // the server's rule (src/conversation-facts.js noticeOf), spelled for the page: a status counts ahead of what the notice tells, which may quote
      // one; none: news of a task that goes on, and no word is made up for it
      const status = tag('status', taskNotif[0].split(/<(?:summary|event|result)>/)[0]);
      const summary = tag('summary') || tag('task-id') || t('background task');
      label = status ? t('Woken by background task ({status}): {summary}', { status, summary: summary.substring(0, 110) }) : t('Woken by background task: {summary}', { summary: summary.substring(0, 110) });
      detail = rawText.trim();
      const el2 = document.createElement('div');
      el2.className = 'chat-msg chat-msg-system chat-system-notification chat-task-wakeup';
      el2._rawMsg = { role: 'system' };
      el2.innerHTML = `<details><summary><span class="chat-system-text">${UI_ICONS.clock}${escHtml(label)}</span></summary><pre class="chat-pre">${escHtml(detail)}</pre></details>`;
      return el2;
    }
    if (sh) {
      const head = sh.line.split('\n', 1)[0].substring(0, 80), cut = head !== sh.line;
      label = `!${head}${cut ? '…' : ''}`;
      detail = [cut ? `!${sh.line}` : '', stripAnsi(sh.said).trimEnd()].filter(Boolean).join('\n\n');
    } else if (said !== null) {
      const words = stripAnsi(said), head = words.trim().split('\n', 1)[0].substring(0, 80), cut = head !== words.trim();
      label = head ? head + (cut ? '…' : '') : t('(empty)');   // the list's word for it
      if (cut) detail = words;
    } else if (cmd) {
      label = `/${cmd.name}`;
      detail = cmd.args;
    } else if (stdoutMatch) {
      // TUI echoes carry raw ANSI (e.g. "Set model to [1mopus[22m") — strip;
      // the CLI backticks the model token since 2.1.257 — the ONE echo module drops the pair
      const so = stripSetModelBackticks(stripAnsi(stdoutMatch[1]).trim());
      label = so.substring(0, 80);
      if (so.length > 80) { label += '…'; detail = so; }
    } else if (hookMatch) {
      labelIcon = UI_ICONS.goal;
      label = t('Goal: {text}', { text: `${hookMatch[1].substring(0, 60)}${hookMatch[1].length > 60 ? '...' : ''}` });
    } else if (hookFeedback) {
      labelIcon = UI_ICONS.goal;
      label = t('Goal check: not met');
      detail = hookFeedback[1].trim();
    } else if (/^Stop hook feedback:/.test(rawText.trim())) {
      // Generic (non-goal) Stop hook block reason — e.g. the VibeSpace
      // bookkeeping nudge. Full text behind the expander, never cut off.
      // It IS a hook card (the chat.showHookCards description promises
      // "stop reminders" are covered) — the class was missing, so the
      // toggle never hid it (real report). Goal-check cards stay visible
      // (goal progress is signal, not hook noise).
      el.classList.add('chat-msg-hook');
      label = t('Stop hook feedback');
      detail = rawText.trim().replace(/^Stop hook feedback:\s*/, '');
    } else {
      // Fallback for any tagged notification: a long payload must stay
      // reachable — 80-char label + the FULL text behind the expander
      // (this used to hard-truncate at 80 with no way to read the rest).
      const stripped = rawText.replace(/<[^>]+>/g, '').trim();
      label = stripped.substring(0, 80) || t('notification');
      if (stripped.length > 80) { label += '…'; detail = stripped; }
    }

    const labelHtml = (labelIcon ? labelIcon + ' ' : '') + escHtml(label);
    if (detail) {
      el.innerHTML = `<details class="chat-hook-details"><summary class="chat-hook-summary">${labelHtml}</summary><pre class="chat-hook-output">${escHtml(detail)}</pre></details>`;
    } else {
      el.innerHTML = `<span class="chat-system-text">${labelHtml}</span>`;
    }
    return el;
  }

  renderAssistantMsg(msg) {
    const block = msg.content?.[0];
    if (!block) return null;
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-assistant';
    el._rawMsg = msg;
    let html;
    if (block.type === 'thinking') {
      const thinkTxt = stripAnsi(block.text || '');
      // Empty thinking (redacted / zero-length — real transcripts carry
      // thousands) renders a useless "Thinking" stub. Tagged so
      // chat.hideEmptyThinking (default on) hides it via a body class, and so
      // _updateRuns treats it as transparent for run-collapse adjacency.
      if (!thinkTxt.trim()) el.classList.add('chat-empty-thinking');
      html = `<details class="chat-thinking"${msg.status === 'streaming' ? ' open' : ''}><summary><span class="chat-thinking-label">${t('Thinking')}</span></summary><pre>${escHtml(thinkTxt)}</pre></details>`;
    } else if (block.type === 'text') {
      const own = stripAnsi(block.text || ''), said = msg.status === 'streaming' && mayBe(own) ? { text: '' } : readMark(own);   // the line by which an agent says that these words are for the person is drawn nowhere (../to-user.js)
      html = (said.marked ? toUserHtml() : '') + `<div class="chat-text">${this.renderMarkdown(said.text, { vsLinks: true })}</div>`   // the conversation's own words: the scheme's links (the option)
        + (msg.backendMeta?.cutOff ? `<div class="chat-cut-off">${escHtml(t('Cut off: the agent stopped before the end of this message'))}</div>` : '')   // row B-1970: Codex marks it so in its own file
        + (msg.notKept ? `<div class="chat-cut-off" title="${escHtml(t('{name} left this text out of its own record of the conversation. It can be gone the next time VibeSpace loads the conversation.', { name: msg.notKept }))}">${escHtml(t('Not kept by {name}', { name: msg.notKept }))}</div>` : '');   // row B-f955: its letters came, its record did not (src/message-manager.js _leftOut)
    } else {
      return null;
    }
    this.wrapMsg(el, 'assistant', createBackendIconHtml(this.backend, {
      title: getBackendMeta(this.backend).label,
      className: 'chat-role-backend-icon',
    }), html);
    return el;
  }

  /**
   * Codex multi-agent chatter (B-7473, the owner's "根本没区分出这是subagent
   * 消息"): a sub-agent's PLAINTEXT report gets an attributed card (markdown
   * body, sanitized exactly like assistant text, tinted strip + "name ·
   * FINAL_ANSWER" header); everything else — encrypted inbound, outbound
   * messages, spawns, waits, lifecycle — is a compact one-line row. The agent
   * NAME is clickable (data-agent-path / data-thread-id → chat-view opens the
   * child's rollout read-only). Every model-controlled string goes through
   * escHtml inside collab-row.js.
   */
  _renderCollabMsg(msg) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-assistant chat-msg-tool-result chat-msg-collab';
    el._rawMsg = msg;
    if (msg.toolCallId) el.dataset.toolId = msg.toolCallId;
    const collab = msg.collab || {};
    if (collab.report) {
      el.classList.add('chat-agent-report');
      const body = msg.content?.[0]?.output || '';
      // head = "water_research · FINAL_ANSWER" (the ONE attribution string,
      // shared with the plain-text surfaces) + the envelope as the tooltip
      const head = collabReportHeadText(collab, t);
      const nameAttrs = `${collab.agentPath ? ` data-agent-path="${escHtml(collab.agentPath)}"` : ''}${collab.threadId ? ` data-thread-id="${escHtml(collab.threadId)}"` : ''}`;
      el.innerHTML = `<div class="chat-agent-report-head" title="${escHtml(`${head}\n${collabRowTitle(collab, t)}`)}">`
        + `${COLLAB_ICONS.in}<span class="chat-collab-name" role="link" tabindex="0"${nameAttrs}>${escHtml(collab.agentName || collab.agentPath || t('sub-agent'))}</span>`
        + `${collab.msgType ? `<span class="chat-collab-type">${escHtml(collab.msgType)}</span>` : ''}`
        + `<span class="chat-agent-report-tag">${escHtml(t('sub-agent report'))}</span></div>`
        + `<div class="chat-text chat-agent-report-body">${this.renderMarkdown(stripAnsi(body), { vsLinks: true })}</div>`;   // a sub-agent's report: the option on
      return el;
    }
    // LIVE PROGRESS (2026-09-07): a coalesced card on a streaming turn renders
    // the head with a relative age ("last 4s ago"); the view's ONE ticker
    // rewrites just that `.chat-collab-head` element every second. Anything
    // else — a finished turn, a card the traffic has moved past, a read-only
    // reload — renders the FROZEN form (the absolute span), which is also what
    // the stored plain-text output says.
    const live = !!this._isCollabLive?.(msg);
    el.innerHTML = `<div class="chat-collab-line">${collabRowsHtml(collab, { esc: escHtml, t, icons: COLLAB_ICONS, live, now: Date.now() })}</div>`;
    return el;
  }

  /**
   * The two user-channel cards. `block` is a tool_call (pending) or a
   * tool_result (done) — BOTH render, because the message is meant for the
   * human the moment the agent writes it, not when the tool result lands.
   * Returns null when there is genuinely nothing to show, so the caller falls
   * back to the ordinary tool card rather than drawing an empty highlight.
   */
  _renderUserChannelMsg(el, block, msg) {
    // The CALL's own outcome rides the record (round-3 verifier): this card has
    // no ✓/✗ column at all — the wrap label is the channel icon — so a
    // SendUserFile the CLI rejected, or a SendUserMessage the turn interrupted,
    // rendered as an ordinary successful "File for you". The message-level
    // fields are the complete source (an INTERRUPTED call keeps its tool_call
    // block and only the message says 'error'); the block's own status is the
    // tool_result twin and is passed for the record to prefer whichever exists.
    const rec = userChannelRecord({
      toolName: block.toolName, input: block.input, output: block.output,
      status: msg.status || block.status, toolStatus: msg.toolStatus,
    });
    if (!rec) return null;
    if (rec.kind === 'message') {
      if (!rec.message && !rec.files.length) return null;
      // markdown per the tool's own describe ("Supports markdown formatting").
      // renderMarkdown is sanitizeHtml(marked(...)) — the ONE sanitizer; the PURE
      // builder never carries one (it escapes instead).
      const body = rec.message ? `<div class="chat-text">${this.renderMarkdown(rec.message, { vsLinks: true })}</div>` : '';   // the agent's own words to the person (the brief channel): the option on (主开发 12:21Z)
      el.classList.add('chat-msg-userchan');
      this.wrapMsg(el, 'tool', UI_ICONS.mail, userMessageCardHtml(rec, { esc: escHtml, t, icons: { mail: UI_ICONS.mail }, body, ended: callEnd(block, msg.permission) }));
      return el;
    }
    if (!rec.files.length) return null;
    // The RELATIVE link the server published this file under, joined with the
    // browser's own origin (2.366.1: the server never guesses an absolute
    // URL). `_publishedUserFiles` is ChatView's per-session map, filled by the
    // live `user-file-published` broadcast and by the /api/pages read on
    // attach — absent = no link yet, which the card simply does not draw.
    const published = this._sessionCtx?.().publishedFiles || null;
    const rowsForCall = published && msg.toolCallId ? published.get(msg.toolCallId) : null;
    const rowFor = (f) => (rowsForCall ? rowsForCall.find((r) => r.path === f.path || r.name === f.name) : null) || null;
    // A publish that FAILED here (missing file, too large, unreadable) is a
    // delivery the agent believes happened — it goes on the card next to the
    // file, in the same slot as the CLI's own upload_error (no-silent-failures).
    for (const f of rec.files) { const r = rowFor(f); if (r && r.error && !f.error) f.error = r.error; }
    const link = (f) => { const r = rowFor(f); return r && r.link ? absUrl(r.link) : ''; };
    const note = this._sessionCtx?.().host
      ? t('Files sent from a remote session are not published here — open them on that machine.')
      : '';
    el.classList.add('chat-msg-userchan');
    this.wrapMsg(el, 'tool', UI_ICONS.upload, userFileCardHtml(rec, { esc: escHtml, t, icons: { upload: UI_ICONS.upload }, link, note, ended: callEnd(block, msg.permission) }));
    return el;
  }

  renderToolMsg(msg) {
    if (msg.collab) return this._renderCollabMsg(msg);
    // lane exit-calls-in-history (the owner: "对话历史里的exit指令似乎没有正确识别和渲染"): a vibespace-exit call IS its machine
    // card — the live card's own words and output block, read from the call's command + result (or, while it runs, the
    // live card that upgraded it) — the same card live and after a rebuild, folding with its machine's group
    const xc = exitCallCardOf(msg);
    if (xc) {
      // int209: a lookup's words are ours (exit-call INFO_WORDS) — drawn in the UI's language, ON the card itself (the fold
      // knows its cards by identity); the hub's sentence stays as said
      const xw = xc.exitCall && xc.exitCall.words;
      if (xw) xc.content[0].text = t(xw.key, xw.params);
      const el = this._renderVibespaceNotice(xc, xc.content[0].text);
      el._rawMsg = msg;
      el.classList.add('chat-exit-call');
      if (msg.toolCallId) el.dataset.toolId = msg.toolCallId;
      return el;
    }
    const block = msg.content?.[0];
    if (!block) return null;
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-assistant chat-msg-tool-result';
    el._rawMsg = msg;
    if (msg.toolCallId) el.dataset.toolId = msg.toolCallId;
    // claude's OWN agent→user channel (--brief). These two are NOT generic
    // tool calls: SendUserMessage IS the reply the human is meant to read
    // (with --brief the CLI hides plain text outside it from the message
    // view), and SendUserFile is a delivery. A generic "✓ SendUserMessage /
    // Input / Output" card buries both. Rendered by the PURE builder so the
    // escaping is testable; a tool that is NOT part of the channel falls
    // straight through to the normal card below (the negative control in
    // scripts/test-stdout-registry.mjs pins that).
    if (userChannelKind(block.toolName)) {
      const card = this._renderUserChannelMsg(el, block, msg);
      if (card) return card;
    }
    let html;

    if (msg.taskInfo && msg.taskInfo.subId) {
      // lane agy-subagent-cards: a subagent's CARD (an Antigravity invoke_subagent row read from agy's store) — role,
      // task, state, elapsed time, answer, the files it wrote; its button opens the sub's timeline (sub-<subId>)
      html = subagentCardHtml(msg, { t, escHtml, linkifyText: (s) => this.linkifyText(s), renderMarkdown: (s) => this.renderMarkdown(s, { vsLinks: true }), clickablePath: (p) => this.clickablePath(p), statusChip: this.renderTaskChip(msg.taskInfo), icon: UI_ICONS.robot, now: Date.now() });
    } else if (block.type === 'tool_call') {
      // Tool call — pending (spinner) or interrupted (error, no result ever came)
      const isAgent = block.toolName === 'Agent';
      const icon = toolCardIcon(block.toolName);
      const fp = block.input?.file_path || '';
      const isFileOp = ['Edit', 'Write', 'Read'].includes(block.toolName);
      const neverRan = !!msg.permission?.skipped || !!msg.permission?.ownCard, isPending = msg.status === 'pending' && !neverRan;   // (a tool that was skipped neither runs nor was interrupted: its card's head says what it is; nor does a question that no call stands behind)
      // A RUNNING `clock.sleep` (2.369.58): a deliberate wait, shown as what it
      // is. Without this the agent went silent for up to 20 minutes behind a
      // generic spinner and read as a hang. The row carries its own deadline
      // (this card's ts + the item's duration) in a data attribute; ChatView's
      // one-second ticker rewrites the text and NOTHING re-renders the card.
      if (isPending && !this._fromFile && String(block.toolName || '').toLowerCase() === 'sleep') {
        const ms = Number(block.input?.durationMs) || 0;
        const until = (Number(msg.ts) || Date.now()) + ms;
        html = `<div class="chat-tool-pending"><span class="chat-tool-label">${UI_ICONS.hourglass} ${escHtml(t('Sleeping'))} <span class="chat-sleep-remaining" data-sleep-until="${escHtml(String(until))}">${escHtml(formatSleepRemaining(until - Date.now()))}</span> ${escHtml(t('remaining'))}</span><span class="chat-spinner" aria-hidden="true"></span></div>`;
        this.wrapMsg(el, 'tool', UI_ICONS.hourglass, html);
        return el;
      }
      const waits = this._fromFile ? escHtml(t('no result yet')) : '<span class="chat-spinner" aria-hidden="true"></span>';
      if (isPending && isFileOp) {
        // localized VERB, matching the completed cards (Edit completes as
        // t('Update'), Write as t('Write') — a raw English toolName next to
        // them read as unlocalized; real report)
        const mb = memoryBase(fp);
        const verb = mb
          ? (block.toolName === 'Read' ? t('Memory read') : t('Memory update'))
          : block.toolName === 'Edit' ? t('Update') : block.toolName === 'Write' ? t('Write') : t('Read');
        const label = `${UI_ICONS.hourglass} ${escHtml(verb)} ${this.clickablePath(fp, mb)}`;
        html = `<div class="chat-tool-pending"><span class="chat-tool-label">${label}</span>${waits}</div>`;
      } else {
        const ac = isAgent ? null : agentCommandOf(block.input); // lane L: a browser-only call wears the browser's face
        const desc = isAgent && block.input?.description ? `${icon} Agent: ${escHtml(block.input.description)}${agentModelChip(block.input?.model)}` : ac?.browser ? agentBrowserHeadHtml(ac) : `${icon} ${toolHeaderHtml(block.toolName)}${searchQueryChipHtml(block, msg)}${toolSummaryChipHtml(block)}`;
        const inputStr = revealHidden(stripAnsi(typeof block.input === 'string' ? block.input : JSON.stringify(block.input, null, 2))); // r6 F7: a hidden character shows as ⟦U+XXXX⟧
        const statusHtml = neverRan ? '' : isPending
          ? `<div class="chat-tool-output-pending">${waits}${this._fromFile ? '' : ` ${t('running...')}`}</div>`
          : `<details class="chat-diff" open><summary class="chat-diff-summary chat-tool-error-label">\u2717 ${t('Interrupted')}</summary></details>`;
        html = `<div class="chat-tool-use"><span class="chat-tool-label">${desc}</span><details class="chat-diff"><summary class="chat-diff-summary">${t('Input')}</summary><pre>${this.linkifyText(inputStr)}</pre></details>${statusHtml}${browserTraceHolderHtml(block, msg)}${channelTouchHolderHtml(block)}</div>`;
      }
    } else if (block.type === 'tool_result') {
      // Completed tool call — show full result
      html = this.renderToolResult(block, msg);
    } else {
      html = `<pre>${escHtml(JSON.stringify(block, null, 2))}</pre>`;
    }

    // lane agy-subagent-cards: a harness whose subagents show nothing beyond the row SAYS so on it (caps.subagents 'none')
    if (!(msg.taskInfo && msg.taskInfo.subId) && subagentView(this.backend) === 'none' && isSubagentToolRow(block, msg)) html += `<div class="chat-sub-none">${escHtml(t('This harness shows no subagent details'))}</div>`;
    if (msg.cardReading && msg.cardReading !== 'again' && !(msg.taskInfo && msg.taskInfo.subId)) html += `<div class="chat-sub-none chat-sub-reading">${escHtml(t('The card of this subagent is still being read'))}</div>`;   // row B-512b: the history never waits for it; the card takes this row when it is read
    const away = (msg.cut || 0) - (msg.content || []).reduce((n, b) => n + ((b && b.type === 'image' && b.away) || 0), 0); if (away > 0) html += `<div class="chat-sub-none">${escHtml(msg.cutLate ? t('{n} more characters cannot be read just now', { n: away }) : t('{n} more characters stand in its own file, which is not here', { n: away }))}</div>`;   // row B-333c: a card of VibeSpace's own copy (src/record-copy.js): what a tool was handed and gave back is kept in part
    const own = !!msg.permission?.ownCard, skipped = !!msg.permission?.skipped || (own && msg.permission.resolved !== 'allowed');   // (a tool that never ran: no tick, and what became of it stays on its card; a question with a card of its own: what was answered stays, and one that nobody answered has no tick)
    const toolLabel = msg.toolStatus === 'error' ? (callEnd(block, msg.permission)?.icon || '\u2717') : skipped && msg.status !== 'pending' ? '\u2717' : msg.status === 'pending' ? UI_ICONS.hourglass : '\u2713';
    this.wrapMsg(el, 'tool', toolLabel, html);

    // Permission overlay — only for pending or denied (resolved+complete = no overlay needed)
    if (msg.permission && (skipped || own || !(msg.permission.resolved === 'allowed' && msg.status === 'complete' && !msg.permission.denyLate) || this._leadAnswered(msg.permission))) {   // a Deny that came too late stays said (B-3082), and so does a yes of its lead's: the person never gave it
      this.renderPermissionOverlay(el, msg);
    }
    // A HELPER's asks on its Agent card (lane S1)
    if (Array.isArray(msg.helperAsks) && msg.helperAsks.length) this.renderHelperAsks(el, msg);

    return el;
  }

  /**
   * A HELPER'S PERMISSION ASKS, IN THE PARENT CHAT (lane S1, B-6e95 — "帮手要权限时没有任何地方能点'允许'").
   * One block per ask inside the helper's Agent card, right under its title: who asks, what for (the url /
   * command / file), then THE SAME permission card a main-session ask gets (renderPermissionOverlay — lane
   * L's plain words and widened Always Allow included), answered on THIS session's stdin with the helper's
   * request id. A settled ask shrinks to one line (allowed / denied / withdrawn when the helper was stopped
   * / the helper finished). Re-rendered in place on every `helperAsks` / `taskInfo` edit; the element of an
   * ask keeps `data-request-id` (the waiting chip jumps to it).
   */
  renderHelperAsks(el, msg) {
    const card = el.querySelector('.chat-tool-use') || el.querySelector('.chat-tool-pending');
    if (!card) return;
    let box = card.querySelector(':scope > .chat-helper-asks');
    const asks = Array.isArray(msg.helperAsks) ? msg.helperAsks : [];
    if (!asks.length) { box?.remove(); return; }
    if (!box) {
      box = document.createElement('div');
      box.className = 'chat-helper-asks';
      const label = card.querySelector(':scope > .chat-tool-label');
      if (label) label.after(box); else card.prepend(box);
    }
    const name = helperLabelOf(msg);
    const keep = new Set();
    for (const ask of asks) {
      keep.add(String(ask.requestId));
      let row = [...box.children].find((c) => c.dataset.requestId === String(ask.requestId));
      if (!row) { row = document.createElement('div'); row.className = 'chat-helper-ask'; row.dataset.requestId = String(ask.requestId); box.appendChild(row); }
      const state = askState(ask, msg);
      const sig = `${state} ${ask.toolUseId || ''} ${ask.redrawn || ''}`; // the row's words are a function of the state (the table's vocabulary) and of the call asked about: a request id begun again asks about another one; `redrawn` = the hub drew it again, its answer not taken (B-54e3): a press changed this row and not its state
      if (row.dataset.sig === sig) continue; // an unchanged ask keeps its node (and a half-typed answer)
      row.dataset.sig = sig;
      row.classList.toggle('pending', isWaiting(state));
      row.innerHTML = '';
      const target = askTarget(ask, t); // a one-line SUMMARY (a cut says …, more lines are counted) — the settled line only
      if (isWaiting(state)) {
        const head = document.createElement('div');
        head.className = 'chat-helper-ask-head';
        head.innerHTML = `${UI_ICONS.robot} <span class="chat-helper-ask-who">${escHtml(helperAskHead(name, t))}</span>`;
        row.appendChild(head);
        // verify r6 F3: WHAT Allow runs, WHOLE — every line of the command (a url / file / path / pattern /
        // description the same), nothing cut, each hidden character marked; the Allow below sits below all of it.
        // (It used to be the command's FIRST line cut to 200 chars: `ls -la\ncurl … | sh` read "Bash ls -la".)
        const subj = askSubject(ask);
        const what = document.createElement('div');
        what.className = 'chat-helper-ask-what';
        const tool = document.createElement('span');
        tool.className = 'chat-helper-ask-tool';
        const lines = subj ? String(subj.text).split('\n').length : 0;
        tool.textContent = (ask.toolName || '') + (lines > 1 ? ' · ' + t('{n} lines', { n: lines }) : '');
        what.appendChild(tool);
        if (subj) { what.appendChild(document.createTextNode(' ')); what.appendChild(requestPre(subj.text, 'chat-helper-ask-cmd')); }
        row.appendChild(what);
        const mount = document.createElement('div');
        mount.className = 'chat-helper-ask-mount';
        row.appendChild(mount);
        // THE ONE permission card, mounted here: `ask` IS the permission object (the click marks it)
        this.renderPermissionOverlay(row, { permission: ask }, { mount, who: 'helper' });
      } else {
        const w = helperAskSettledWords(state, t, ask);
        const line = document.createElement('div');
        line.className = `chat-helper-ask-settled chat-permission-resolved ${permissionClassOf(w)}`;
        line.textContent = `${w ? w.icon + ' ' + w.text : ''} · ${ask.toolName || ''}${target ? ' ' + revealHidden(target) : ''}`;
        row.appendChild(line);
      }
    }
    for (const c of [...box.children]) if (!keep.has(c.dataset.requestId)) c.remove();
  }

  /**
   * A HELPER'S ASK WITH NO CARD IN THIS CONVERSATION (B-54e3 unit 6): where the waiting chip and its For-you item lead — the same block as
   * on a helper's card (the whole request, THE ONE permission card), answered the same way. A fresh copy at each opening: a press marks the
   * ask, and one whose answer never arrived is listed still, so its buttons come back. `waits` = the view's list still holds it, asked after
   * each frame of this conversation: the box closes when it does not, and says so when it was not answered here. → true (it opened)
   */
  openHeldAsk(held, waits) {
    let ask = { ...held, resolved: null };
    let off = null;
    const { overlay, body, close } = createModalShell({ id: 'held-ask-dialog', title: t('A helper needs your approval'), bodyClass: 'held-ask-body', minWidth: 'min(460px, 92vw)', escapeToClose: true, onClose: () => off?.(), kind: 'decision' }); // decision: Allow or Deny — the helper is paused until one is pressed
    const why = document.createElement('div');
    why.className = 'held-ask-why';
    why.textContent = t('Its card is not in this conversation, so you answer it here.');
    const el = document.createElement('div');
    el.innerHTML = '<div class="chat-tool-use"></div>';
    body.append(why, el);
    this.renderHelperAsks(el, { helperAsks: [ask] });
    const since = performance.now();   // it opened under a press: an Allow counts once it sat still (press-arm), a Deny always
    body.addEventListener('click', (e) => {
      const b = e.target.closest('.chat-perm-btn');
      if (b && !b.classList.contains('chat-perm-deny') && !pressVerdict({ since, now: performance.now() }).ok) { e.stopPropagation(); showToast(t('That Allow moved under the pointer just now — read it, then press it again')); }
    }, true);
    off = this.ws.onGlobal((m) => {
      if (!overlay.isConnected) { off(); return; }   // replaced by a newer opening (the same id), or taken off the page
      if (m.sessionId === this.sessionId && /^permission-(undelivered|unrouted|mismatch)$/.test(m.code) && String(m.requestId) === String(ask.requestId) && ask.resolved && waits()) { ask = { ...held, resolved: null, redrawn: (ask.redrawn || 0) + 1 }; this.renderHelperAsks(el, { helperAsks: [ask] }); }   // B-54e3: this answer reached nobody (or was not sent) and the question waits still — its buttons come back here too
      if (m.sessionId === this.sessionId) setTimeout(() => { if (!overlay.isConnected || waits()) return; if (!ask.resolved) showToast(t('This question is no longer waiting for an answer')); close(); }, 0);
    });
    return true;
  }

  /**
   * Render a completed tool result (Edit diff, Write/Read code block, Agent, generic)
   */
  /** The one visible line of a tool result the harness wrote for the MODEL
   *  (lane S3): "Helper started: …", "Stopped: …" — '' when the tool's own
   *  first line is fine as it is. PURE table in chat-run-summary. */
  _resultSentence(block) { // B-63f1: the caller hands the result's TEXT (a real Agent ack is a text-block list — its JSON never matched)
    const sen = toolResultSentence(block);
    if (!sen) return '';
    return sen.key ? t(sen.key, sen.params || {}) : String(sen.text || '');
  }

  renderToolResult(block, msg) {
    const fp = block.input?.file_path || '';
    let resultText = stripAnsi(block.output || '');
    // image tool results (2.369.35): the normalizer keeps only {mediaType,
    // bytes} — the media card draws the FILE from disk (host-qualified for
    // remote sessions), never a base64 blob in the DOM; an image with no path
    // on disk (an MCP screenshot tool's inline result) stays a size chip
    const images = Array.isArray(block.images) ? block.images : [];
    const mediaHost = this._sessionCtx().host || null;
    const mediaHtml = images.length
      ? `<div class="chat-tool-images">${images.map((im) => imageMediaHtml({ path: isImagePath(fp) ? fp : '', host: mediaHost, mediaType: im.mediaType, bytes: im.bytes, place: im.place || null, look: block.toolCallId || block.toolUseId || block.id || msg?.toolCallId || msg?.id || '', sides: im })).join('')}</div>`
      : '';
    // Parse JSON content arrays (e.g. Agent tool returns [{"type":"text","text":"..."}])
    if (resultText.startsWith('[{')) {
      try {
        const parsed = JSON.parse(resultText);
        if (Array.isArray(parsed)) resultText = parsed.map(b => b.text || '').filter(Boolean).join('\n');
      } catch {}
    }
    const inputStr = revealHidden(stripAnsi(typeof block.input === 'string' ? block.input : JSON.stringify(block.input, null, 2))); // r6 F7: as the pending card

    const acDone = agentCommandOf(block.input); // lane L: a browser-only call keeps the browser's face once it ran
    // A HELPER STOPPED MID-RUN (lane S1, study 1 T9): a foreground Agent call's result after Stop is the
    // CLI's canned rejection ("The user doesn't want to proceed with this tool use… STOP what you are
    // doing…") — the card kept no title and printed that internal string in red. It keeps its title and
    // says what happened; any OTHER failure keeps its text (it is the only explanation there is).
    // lane agy-card-details gap 5: a sub's tool card closed because the sub was KILLED / STOPPED mid-run — the
    // closing record carries the SUB_TERMINATED sentinel. Keep the head + path, say so once, never the raw token.
    // B-1b6a: `end` = a call that ended without a result of its own (skipped, stopped, no answer came): the card's own line says how, in
    // grey, and the program's words to its model stay in the fold behind it — never a red «Error»
    const end = callEnd(block, msg?.permission);
    const endFold = end ? `<details class="chat-diff"><summary class="chat-diff-summary chat-agent-stopped">${end.icon} ${escHtml(end.text)}</summary><pre class="chat-tool-stopped-text">${this.linkifyText(resultText)}</pre></details>` : '';
    if (end && isSubTerminated(resultText)) {
      return `<div class="chat-tool-use"><span class="chat-tool-label" title="${escHtml(block.toolName)}">${toolCardIcon(block.toolName)} ${toolHeaderHtml(block.toolName)} ${this.clickablePath(fp)}</span><div class="chat-diff-summary chat-agent-stopped">${end.icon} ${escHtml(end.text)}</div></div>`;
    }
    if (block.status === 'error' && block.toolName === 'Agent') {
      const desc = block.input?.description || '';
      // a person's Stop, and lane cli-2-1-319-records: 2.1.319's OU — the PROCESS ended under this agent and the resume says so: nothing
      // failed, and the line says all there is. Any other end keeps the program's words behind it (B-1b6a)
      const body = end && (block.agentCutOff === true || isStopRejection(resultText))
        ? `<div class="chat-diff-summary chat-agent-stopped">${end.icon} ${escHtml(end.text)}</div>`
        : end ? endFold
        : `<details class="chat-diff" open><summary class="chat-diff-summary chat-tool-error-label">\u2717 ${escHtml(errorHead(block, msg?.permission))}</summary><pre class="chat-tool-error-text">${this.linkifyText(resultText)}</pre></details>`;
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.robot} Agent${desc ? ': ' + escHtml(desc) : ''}${agentModelChip(block.input?.model)}</span><details class="chat-diff"><summary class="chat-diff-summary">${t('Input')}</summary><pre>${this.linkifyText(inputStr)}</pre></details>${body}</div>`;
    }
    if (block.status === 'error') {
      // lane cli-2-1-314-records: a call STOPPED WHILE IT RAN (2.1.314's correction after the canned «rejected» words — the normalizer
      // reads it off the census and marks the block) says so; the CLI's own words stay behind the expander, never a red «Error» —
      // r2: nor in the error red inside the fold (the canned «rejected» head is not the verdict; the correction after it is)
      const body = end ? endFold : `<details class="chat-diff" open><summary class="chat-diff-summary chat-tool-error-label">\u2717 ${escHtml(errorHead(block, msg?.permission))}</summary><pre class="chat-tool-error-text">${this.linkifyText(resultText)}</pre></details>`;
      return `<div class="chat-tool-use"><span class="chat-tool-label" title="${escHtml(block.toolName)}">${acDone?.browser ? agentBrowserHeadHtml(acDone) : `${toolCardIcon(block.toolName)} ${toolHeaderHtml(block.toolName)}${searchQueryChipHtml(block, msg)}${toolSummaryChipHtml(block)}`} ${this.clickablePath(fp)}</span><details class="chat-diff"><summary class="chat-diff-summary">${t('Input')}</summary><pre>${this.linkifyText(inputStr)}</pre></details>${body}${browserTraceHolderHtml(block, msg)}${channelTouchHolderHtml(block)}</div>`;
    }
    if (block.toolName === 'Patch') {
      const patchHtml = this.renderPatchDiff(block);
      if (patchHtml) return patchHtml;
    }
    if (block.toolName === 'Edit' && block.input?.old_string != null) {
      return this.renderEditDiff({ input: block.input });
    }
    if (block.toolName === 'Write') {
      const content = block.input?.content || '';
      const lineCount = content.split('\n').length;
      const byteCount = new Blob([content]).size;
      const sizeStr = byteCount > 1024 ? (byteCount / 1024).toFixed(1) + ' KB' : byteCount + ' B';
      const codeBlock = this.renderCodeBlock(content, fp);
      const mbW = memoryBase(fp);
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.memo} ${mbW ? t('Memory update') : t('Write')} ${this.clickablePath(fp, mbW)}</span><details class="chat-diff"><summary class="chat-diff-summary">\u2713 ${t('{n} lines, {size}', { n: lineCount, size: sizeStr })}</summary>${codeBlock}</details></div>`;
    }
    // A finished `clock.sleep` (2.369.58): the countdown is over, so the card
    // FREEZES into the one line the normalizer already wrote ("slept 30s").
    // No ticking element survives, by construction.
    const lowerTool = String(block.toolName || '').toLowerCase();
    if (lowerTool === 'sleep') {
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.hourglass} ${escHtml(resultText || t('Slept'))}</span></div>`;
    }
    // An image the agent LOOKED AT (claude Read of a png/jpg — the exact case
    // 2.369.35 lifted the bytes out of, whose card then showed only the
    // "[image …]" marker because this branch returned before the generic
    // thumbnail splice; codex view_image {path}) or GENERATED (codex
    // image_gen, 2.369.58 — it used to render as a bare "status: completed"
    // line with the file named in text and never shown) → the media card. For a
    // Read the LIFTED BLOCKS decide, never the extension: a .svg/.ico Read
    // returns numbered TEXT (a by-extension branch dropped that source
    // silently).
    const generatesImage = lowerTool === 'image_gen';
    const viewsImage = block.toolName === 'Read' ? images.length > 0
      : (lowerTool === 'view_image' || generatesImage);
    if (viewsImage) {
      const imgPath = fp || block.input?.path || '';
      const im = images[0] || {};
      const verb = block.toolName === 'Read' ? t('Read') : generatesImage ? t('Generated image') : t('View image');
      // the revised prompt is the agent's own words for what it drew — worth
      // keeping, but folded (they run to 2 KB in real records)
      const prompt = generatesImage ? String(block.input?.prompt || '') : '';
      const promptHtml = prompt ? `<details class="chat-diff"><summary class="chat-diff-summary">${t('Prompt')}</summary><pre>${this.linkifyText(stripAnsi(prompt))}</pre></details>` : '';
      // a format the browser cannot decode (tiff/heic) gets the type/size chip,
      // never an <img> that can only break
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.image} ${escHtml(verb)} ${this.clickablePath(imgPath)}</span>${imageMediaHtml({ path: isImagePath(imgPath) ? imgPath : '', host: mediaHost, mediaType: im.mediaType || '', bytes: im.bytes || 0, place: im.place || null, look: block.toolCallId || block.toolUseId || block.id || msg?.toolCallId || msg?.id || '', sides: im })}${promptHtml}</div>`;
    }
    if (block.toolName === 'Read') {
      // lane agy-card-details gap 1: agy's read result is a ONE-LINE summary («113 lines, 24215 bytes»), never the
      // file's text — counting its lines read «✓ 1 行». Show it AS the status, with the size, over the clickable path.
      const agySum = /^(\d+)\s+lines?,\s+(\d+)\s+bytes$/.exec(resultText.trim());
      if (agySum) {
        const nLines = Number(agySum[1]), nBytes = Number(agySum[2]);
        const sizeStr = nBytes > 1024 ? (nBytes / 1024).toFixed(1) + ' KB' : nBytes + ' B';
        const mbA = memoryBase(fp);
        return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.book} ${mbA ? t('Memory read') : t('Read')} ${this.clickablePath(fp, mbA)}</span><span class="chat-diff-summary">\u2713 ${escHtml(t('{n} lines', { n: nLines }))} \u00b7 ${escHtml(sizeStr)}</span></div>`;
      }
      const lineCount = resultText.split('\n').length;
      const codeBlock = this.renderCodeBlock(resultText, fp);
      const mbR = memoryBase(fp);
      // a TEXT result for a browser-drawable image type (svg/ico source) keeps
      // its code block and ALSO shows the rendered file below it
      const thumb = isImagePath(fp) ? imageMediaHtml({ path: fp, host: mediaHost, look: block.toolCallId || block.toolUseId || block.id || msg?.toolCallId || msg?.id || '' }) : '';
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.book} ${mbR ? t('Memory read') : t('Read')} ${this.clickablePath(fp, mbR)}</span><details class="chat-diff"><summary class="chat-diff-summary">\u2713 ${t('{n} lines', { n: lineCount })}</summary>${codeBlock}</details>${thumb}</div>`;
    }
    if (block.toolName === 'Agent') {
      const desc = block.input?.description || '';
      // Background agents: the tool_result is only the launch ack — the real
      // outcome lives in taskInfo (synthesized from the ack + closed by the
      // <task-notification> wakeup, 2.368.30). Show the lifecycle honestly.
      const ti = msg?.taskInfo;
      const tiChip = taskStatusChipHtml(ti);
      const firstLine = (ti?.summary ? String(ti.summary).slice(0, 160) : '') || this._resultSentence({ ...block, output: resultText }) || resultText.split('\n')[0].substring(0, 120) || t('(empty)');
      const reviewThreadId = msg?.taskInfo?.receiverThreadIds?.[0] || '';
      const agentId = msg?.taskInfo?.id || (resultText.match(/agentId:\s*([a-z0-9]+)/)?.[1]) || '';
      // lane S1: a helper card names BOTH ids — its LIVE view (`sub-<tool_use_id>`, the only one its
      // permission asks reach) while it runs, its transcript on disk (`agentId`) once it is over
      const dataAttrs = reviewThreadId
        ? ` data-thread-id="${escHtml(reviewThreadId)}"`
        : (agentId ? ` data-agent-id="${escHtml(agentId)}"` : '') + (block.toolCallId ? ` data-parent-tool-id="${escHtml(block.toolCallId)}"` : '');
      const viewBtn = dataAttrs
        ? ` <button class="chat-agent-view-btn"${dataAttrs} data-desc="${escHtml(desc)}">${t('View Log')}</button>`
        : '';
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.robot} Agent: ${escHtml(desc)}${agentModelChip(block.input?.model)}${tiChip}${viewBtn}</span><details class="chat-diff"><summary class="chat-diff-summary">${t('Input')}</summary><pre>${this.linkifyText(inputStr)}</pre></details><details class="chat-diff"><summary class="chat-diff-summary">\u2713 ${escHtml(firstLine)}</summary><pre>${this.linkifyText(resultText)}</pre></details></div>`;
    }
    if (block.toolName === 'Workflow') {
      // Dynamic workflow (ultracode). The tool_result is the launch ack, which
      // carries the run id ("Run ID: wf_..."); resume passes it as input.
      const runId = (block.input && block.input.resumeFromRunId)
        || (resultText.match(/Run ID:\s*(wf_[\w-]+)/)?.[1])
        || (resultText.match(/"runId":\s*"(wf_[\w-]+)"/)?.[1]) || '';
      // the FULL name lives in the ack's Summary line (untruncated); the head shows ≤ 160 chars and
      // carries the whole line as its tooltip (2.369.148, owner: "这个卡片名字展示不全我怎么看完整的")
      const wfNameFull = resultText.match(/Summary:\s*(.+)/)?.[1]?.trim() || '';
      const wfName = wfNameFull.length > 160 ? wfNameFull.substring(0, 159) + '…' : wfNameFull;
      const tiW = msg?.taskInfo;
      const wfChipHtml = this.renderTaskChip(tiW, runId ? this._getWorkflowVerdict?.(runId) : null);
      const wfLiveHtml = this.renderWorkflowLive(tiW); // 2.369.118: phases + agent chips while the run is live (the in-place patch renders the same two fragments)
      const viewBtn = runId
        ? ` <button class="chat-workflow-view-btn" data-wf-run="${escHtml(runId)}" data-wf-name="${escHtml(wfName)}">${t('View Workflow')}</button>`
        : '';
      const firstLineW = (tiW?.summary ? String(tiW.summary).slice(0, 160) : '') || resultText.split('\n')[0].substring(0, 120) || t('(empty)');
      return `<div class="chat-tool-use"><span class="chat-tool-label"${wfNameFull ? ` title="${escHtml(wfNameFull)}"` : ''}>${UI_ICONS.workflow || UI_ICONS.robot} Workflow${wfName ? ': ' + escHtml(wfName) : ''}${wfChipHtml}${viewBtn}</span>${wfLiveHtml}<details class="chat-diff"><summary class="chat-diff-summary">${t('Script')}</summary><pre>${this.linkifyText(inputStr)}</pre></details><details class="chat-diff"><summary class="chat-diff-summary"${wfNameFull ? ` title="${escHtml(wfNameFull)}"` : ''}>\u2713 ${escHtml(firstLineW)}</summary><pre>${this.linkifyText(resultText)}</pre></details></div>`;
    }
    // Generic tool — harness bookkeeping (a TaskStop's raw JSON, a result that
    // declares itself internal metadata) is said as a sentence (lane S3); the
    // raw record stays behind the expander below
    const firstLine = this._resultSentence({ ...block, output: resultText }) || resultText.split('\n')[0].substring(0, 120) || t('(empty)');
    return `<div class="chat-tool-use"><span class="chat-tool-label" title="${escHtml(block.toolName)}">${acDone?.browser ? agentBrowserHeadHtml(acDone) : `${toolCardIcon(block.toolName)} ${toolHeaderHtml(block.toolName)}${searchQueryChipHtml(block, msg)}${toolSummaryChipHtml(block)}`}</span>${mediaHtml}<details class="chat-diff"><summary class="chat-diff-summary">${t('Input')}</summary><pre>${this.linkifyText(inputStr)}</pre></details><details class="chat-diff"><summary class="chat-diff-summary">\u2713 ${escHtml(firstLine)}</summary><pre>${this.linkifyText(resultText)}</pre></details>${browserTraceHolderHtml(block, msg)}${channelTouchHolderHtml(block)}</div>`;
  }

  /**
   * Render a system message. Returns { el, sideEffect } where sideEffect contains
   * metadata extracted from system.init messages, so ChatView can apply them.
   * Returns null if the message should not be rendered (e.g. system.init).
   */
  /** a record's row is a card: the follow of cards is its own, never the page's own line's door (B-7b3d) */
  renderSystemMsg(msg) {
    const own = this._ownLine; this._ownLine = null;
    try { return this._systemRowOf(msg); } finally { this._ownLine = own; }
  }

  _systemRowOf(msg) {
    const text = msg.content?.[0]?.text || '';
    // A BROWSER SESSION'S START / END (2026-09-27, the owner: "在聊天界面…看到 session 的开始和结束"): a VibeSpace card
    // drawn like the takeover / handback cards, never agent text; the end card opens the replay of that session
    if (msg.noticeKind === 'browser-session' && msg.content?.[0]?.type === 'browser_session') {
      return { el: this._renderBrowserSessionCard(msg), sideEffect: null };
    }
    // LANE BROWSER-PROPOSE (2026-09-30, the owner: the agent proposes the switch, the user approves with one click): the
    // proposal's ONE card at the claim's position — what Approve runs, word for word; patched in place (patchProposal)
    if (msg.noticeKind === 'browser-proposal' && msg.content?.[0]?.type === 'browser_proposal') {
      return { el: renderProposalCard(msg, { app: this.app || null }), sideEffect: null };
    }
    // LANE ARTIFACTS-MODEL: a deliverable the agent wrote (derived from the harness's write record) — ONE card per file,
    // patched in place on every later write / edit; one click opens it beside the chat (the Cmd+click door, no Cmd)
    if (msg.noticeKind === 'artifact' && msg.content?.[0]?.type === 'artifact') {
      return { el: renderArtifactCard(msg, { showJob: (id) => this.app?.openJobs?.({ focusJobId: id }), showPorts: (fid) => showInPorts(this.app, fid), open: (b) => (this._onOpenArtifact ? this._onOpenArtifact(b) : this.app?.openFile(b.path, b.name || b.path.split('/').pop(), { host: b.host || undefined, attended: true, from: this._sourceWinId() })) }), sideEffect: null };
    }
    // UNKNOWN EVENT / NEW FIELDS ON A KNOWN RECORD — NEVER DRAWN IN A PERSON'S CHAT (lane door-healthy-chat, 2.369.344 — the
    // naive studies on 2.369.342: pods that self-updated to a CLI this release had not registered filled every tester's first
    // turn with red «⚠ Unknown event · api-request-blob» / «⚠ New fields on a known record» cards, read as "it broke"). The
    // records still become their notice messages (history, the drift ledger and ⚙ Diagnostics read them) and the update
    // signal the owner reads (ruling 2026-10-15) stays visible to the admin: ONE quiet chip in the chat's status bar counts
    // the kinds (the normalizer's `record-kinds`, src/message-window.js `_noteAddedKind`) and opens ⚙ Diagnostics, and the
    // rail's Diagnostics counter counts them. Here: nothing.
    if (ChatRenderers.drawsNothing(msg)) return null;
    // THE REPL'S OWN NOTIFICATION (claude system/notification, design-unknown-
    // records 2026-09-21): a dim notice, priority-coloured (immediate = red,
    // high = yellow), the CLI's text verbatim (escaped). stop-hook-error points
    // at the Stop-hook summary card that carries the details.
    if (msg.noticeKind === 'harness-notification' && msg.content?.[0]?.type === 'harness_notification') {
      const b = msg.content[0];
      const el = document.createElement('div');
      const pri = ['low', 'medium', 'high', 'immediate'].includes(b.priority) ? b.priority : 'medium';
      el.className = `chat-msg chat-msg-system chat-system-notification chat-harness-notice chat-harness-notice-${pri}`;
      // stop-hook-error = the CLI's word for ANY Stop-hook block, VibeSpace's own nudge included: a hook card
      // (chat.showHookCards hides it with the rest) and the stop-hook notice (chat.showStopHookErrorNotice, off by default)
      if (b.key === 'stop-hook-error') el.classList.add('chat-msg-hook', 'chat-stop-hook-notice');
      const hint = b.key === 'stop-hook-error' ? ` <span class="chat-status-dim">${escHtml(t('(details in the Stop hook summary card)'))}</span>` : '';
      el.innerHTML = `<span class="chat-system-text" title="${escHtml(b.key ? t('Harness notification · {key} · {priority}', { key: b.key, priority: pri }) : t('Harness notification · {priority}', { priority: pri }))}">${pri === 'immediate' || pri === 'high' ? UI_ICONS.alert : UI_ICONS.info || ''} ${escHtml(b.text || '')}${hint}</span>`;
      return { el, sideEffect: null };
    }
    // THE CLI'S TEXT BANNER (claude system/informational, lane classifier-stop-
    // card): a dim notice, the CLI's words verbatim (escaped); `level` warning
    // takes the yellow notice colour, the others stay dim. Was the red card.
    if (msg.noticeKind === 'harness-informational' && msg.content?.[0]?.type === 'harness_informational') {
      const b = msg.content[0];
      const lv = ['info', 'notice', 'suggestion', 'warning'].includes(b.level) ? b.level : 'notice';
      const el = document.createElement('div');
      el.className = `chat-msg chat-msg-system chat-system-notification chat-harness-notice chat-harness-info-${lv}${lv === 'warning' ? ' chat-harness-notice-high' : ''}`;
      // `say` = a notice in OUR words (2.1.288 instruction_size_warning carries numbers only); else the CLI's own text
      const p = b.params || {};
      const ours = b.say === 'instruction-size' ? escHtml(t('The CLI warns the instructions are large: {chars} characters (limit {limit})', { chars: num(p.chars), limit: p.limit == null ? '?' : num(p.limit) }))
        : b.say === 'per-turn-effort-off' ? escHtml(t('The API stopped taking the effort per turn — from now on, changing the effort rewrites the prompt cache (its next request pays the full cache write)'))
        : b.say === 'record-not-read' ? escHtml(t('A record of {mib} MiB is not shown here: it is too large to read. The messages before and after it are shown.', { mib: p.mib == null ? '?' : String(p.mib) }))
        : b.say === 'copy-stands' ? escHtml(copyStandsWords(p, this._machineName(p.host)))
        : b.say === 'lost-line' ? escHtml(wrapperWords(p, t) || b.text || '')   // 主开发 r19242: the wrapper lost it
        : b.say === 'cleared' ? clearedLineHtml(p, this.backend || 'claude')
        : b.say === 'earlier-not-here' ? escHtml(earlierNotHereWords(p)) : null;   // B-8dcf ① · 主开发 r9142 (2): a record past the line bound
      const auto = b.say === 'bypass-auto-allow' ? bypassLineWords(p) : b.say === 'attachments-missing' ? attachmentsMissingWords(p) : b.say === 'writes-lost' ? writesLostWords(p) : b.say === 'mode-table-missing' ? modeTableMissingWords(p) : null; // lane bypass-no-prompts · lane record-oracle-2-1-296 · lane cli-2-1-319-records
      if (b.say === 'cleared') el.classList.add(CLEARED_LINE_CLASS);
      el.innerHTML = `<span class="chat-system-text"${b.say === 'cleared' ? '' : ` title="${escHtml(auto ? auto.title : t('Harness message · {level}', { level: lv }))}"`}>${lv === 'warning' ? UI_ICONS.alert : UI_ICONS.info || ''} ${ours ?? (auto ? escHtml(auto.text) : escHtml(b.text || ''))}</span>`;
      return { el, sideEffect: null };
    }
    // THE SAFETY STOP (lane classifier-stop-card): a classifier stopped the
    // agent's reply. ONE card for the CLI's notice + its model-only nudge (the
    // census in src/safety-stop.js paired them): the head in the device's words,
    // the model from the CLI's line, both CLI texts verbatim behind the expander.
    if (msg.noticeKind === 'safety-stop' && msg.content?.[0]?.type === 'safety_stop') {
      const b = msg.content[0];
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-harness-notice chat-safety-stop';
      const model = b.model ? ` <span class="chat-status-dim">· ${escHtml(b.model)}</span>` : '';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.alert || ''} ${escHtml(t('A safety check stopped the reply above — the rest was withheld and the agent was told not to repeat it'))}${model}</span>`;
      const cli = [b.notice, b.nudge].filter((s) => typeof s === 'string' && s).join('\n\n');
      if (cli) {
        const det = document.createElement('details');
        det.innerHTML = `<summary>${escHtml(t('Details from the CLI'))}</summary><pre class="chat-pre">${escHtml(cli)}</pre>`;
        el.appendChild(det);
      }
      return { el, sideEffect: null };
    }
    // RECAP (claude system/away_summary, history-only): "what happened while
    // you were away" — model text, so markdown through the ONE sanitizing
    // renderer (renderMarkdown = marked + sanitizeHtml), never raw.
    // r12881: a Codex resume that ended before it landed — its ONE notice, in the page's words (three languages)
    if (msg.noticeKind === 'resume-ended' && msg.content?.[0]?.type === 'resume_ended') {
      const c = msg.content[0];
      // r12958 (6): on the page whose Cancel ended it, the program's end arriving before «exited» reads «You cancelled» — never «ended»
      const mine = this._resumeCancelWords ? this._resumeCancelWords(c) : null;   // 主开发 r13564: the view is asked of every one (a fork's is its window's fact); its words answer the program's end alone
      const el = this.appendSystem(mine || resumeEndedWords(c));
      el.classList.add('chat-resume-ended');
      // r12916 R3: «updating Codex on that machine» has its door — Manage agents AT THAT MACHINE (where its CLI's own Update is)
      const door = c.why === 'too-large' && c.asked === false && c.fork !== true ? this._manageAgentsDoor() : null;   // r13153: no update door for a fork
      if (door) el.querySelector('.chat-system')?.append(' ', door);
      return { el, sideEffect: null };
    }
    if (msg.noticeKind === 'away-summary' && typeof msg.content?.[0]?.text === 'string') {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-away-summary';
      el.innerHTML = `<div class="chat-away-summary-head">${UI_ICONS.clock} ${escHtml(t('Recap — while you were away'))}</div><div class="chat-text chat-away-summary-body">${this.renderMarkdown(msg.content[0].text)}</div>`;
      return { el, sideEffect: null };
    }
    // A PUBLISHED CHANGE (claude system/code_change_published + the transcript's
    // pr-link row): ONE small card — "PR #608 pushed" — the url an ESCAPED link
    // the user may click, never auto-opened ("URL unverified — do not route
    // authenticated calls to it", the binary's own words).
    if (msg.noticeKind === 'code-change-published' && msg.content?.[0]?.type === 'code_change') {
      const b = msg.content[0];
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-code-change';
      const head = b.identifier ? (b.provider === 'github' || !b.provider ? t('PR #{id}', { id: b.identifier }) : t('Change #{id}', { id: b.identifier })) : t('Code change');
      const action = b.action ? ` ${escHtml(b.action)}` : '';
      const repo = b.repo ? ` <span class="chat-status-dim">${escHtml(b.repo)}</span>` : '';
      const branch = b.branch ? ` <span class="chat-status-dim">· ${escHtml(b.branch)}</span>` : '';
      const link = b.url && /^https?:\/\//i.test(b.url) ? `<a class="chat-code-change-link" href="${escHtml(b.url)}" target="_blank" rel="noopener noreferrer">${escHtml(b.url)}</a>` : '';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.pullRequest || ''} <b>${escHtml(head)}</b>${action}${repo}${branch}</span>${link ? `<div class="chat-code-change-url">${link}</div>` : ''}`;
      return { el, sideEffect: null };
    }
    // THE COMMAND SANDBOX CARD (lane lg-providers, 主开发 r6384): worded HERE, in the reader's language, from the wrapper's structured
    // record (the CLI's words, the machine check's fact) — src/lib/notice-words.js sandboxCardWords; the record's English text is the same
    if (msg.noticeKind === 'sandbox-refused' && msg.content?.[0]?.sandbox) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-harness-notice chat-harness-notice-high';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.alert} ${escHtml(sandboxCardWords(msg.content[0].sandbox, t))}</span>`;
      return { el, sideEffect: null };
    }
    // B-882d (主开发 r7552): an Antigravity conversation STOPPED after the vendor's error ended its turn — worded HERE in the reader's
    // language from the wrapper's facts (src/lib/notice-words.js afterErrorWords); its English text is the same sentence
    if (msg.noticeKind === 'agent-exited-after-error' && msg.content?.[0]?.afterError) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-harness-notice chat-harness-notice-high';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.alert} ${escHtml(afterErrorWords(msg.content[0].afterError, t))}</span>`;
      return { el, sideEffect: null };
    }
    // B-f3d9 U2a (主开发 r10243 (3)): AN ERROR INSIDE A TURN THAT WENT ON — the Antigravity notice whose turn the records showed going on after
    // it (src/acp-message-manager.js `_agyErrorDecide`): one true line in the reader's language, the vendor's words quoted (src/lib/notice-words.js
    // agyErrorWentOnWords; its English text is the same sentence) — never «Error: …» for a turn that did not fail
    if (msg.noticeKind === 'agy-error' && msg.content?.[0]?.agyError?.wentOn) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-harness-notice';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.info || ''} ${escHtml(agyErrorWentOnWords(msg.content[0].agyError, t))}</span>`;
      const room = msg.content[0].wallRoom;
      if (room) { const line = document.createElement('div'); line.className = 'chat-system chat-wall-room'; line.textContent = wallRoomLine(room); el.appendChild(line); }
      return { el, sideEffect: null };
    }
    // B-f3d9 U3 (主开发 r10543 line 2): AN ERROR STEP Antigravity gave no words for — ONE small dim line of the conversation, in the house form
    // of a quiet line (the plain system line at the end of this method: `chat-system-notification`, as an 'info' notice is drawn), never a
    // card: no alarm colour, no alarm icon, no toast; its words only what the record says — its run's count and, once decided, its tail
    // (src/lib/notice-words.js stepErrorWords)
    if (msg.noticeKind === 'agy-step-error' && msg.content?.[0]?.stepError) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification';
      el.innerHTML = `<span class="chat-system-text">${escHtml(stepErrorWords(msg.content[0].stepError, t))}</span>`;
      return { el, sideEffect: null };
    }
    // B-4373 unit C (主开发 r7362): THE CONVERSATION's POOL MARK NOT SAVED at its first frame — worded HERE, in the reader's language, from the
    // record's why (src/lib/notice-words.js poolMarkUnsavedWords; the hub's English text is the same)
    if (msg.noticeKind === 'pool-mark-unsaved' && msg.content?.[0]?.poolMark) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-harness-notice chat-harness-notice-high';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.alert} ${escHtml(poolMarkUnsavedWords(msg.content[0].poolMark, t))}</span>`;
      return { el, sideEffect: null };
    }
    // B-60a0 U2 (主开发 r12997 / r13004): A PEER's MESSAGE JUMPED THE QUEUE — worded HERE, in the reader's language, from the wrapper's facts
    // (src/lib/notice-words.js jumpNoticeWords; the record's English text is the same): one plain line of the conversation, as a steer's is
    if (msg.noticeKind === 'jump' && msg.content?.[0]?.jump) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-harness-notice';
      el.innerHTML = `<span class="chat-system-text">${UI_ICONS.info || ''} ${escHtml(jumpNoticeWords(msg.content[0].jump, t))}</span>`;
      return { el, sideEffect: null };
    }
    // B-a134: a sentence a wrapper sent as a code (Codex's, the ACP agents', Antigravity's)
    if (msg.content?.[0]?.says) {
      const el = document.createElement('div'), says = msg.content[0].says, bad = msg.status === 'error', words = wrapperWords(says, t, tc, this.backend);
      el.className = `chat-msg chat-msg-system chat-system-notification chat-harness-notice${bad ? ' chat-harness-notice-high' : ''}`;
      el.innerHTML = `<span class="chat-system-text">${(bad ? UI_ICONS.alert : UI_ICONS.info) || ''} ${escHtml(words || msg.content[0].text || '')}</span>`;
      const door = words && says.code === 'agy-signed-out' && says.of === 'account' ? this._manageAgentsDoor() : null;   // the sentence names Manage agents: here it opens
      if (door) el.querySelector('.chat-system-text').append(' ', door);
      return { el, sideEffect: null };
    }
    // THE BACKSTOP SPOKE (lane claude-steer-inject r5): a window the CLI owed a turn never answered — the held messages go now
    if (msg.noticeKind === 'queue-backstop') {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification';
      el.innerHTML = `<span class="chat-system-text">${escHtml(t('The turn did not answer in {n} s — the held messages are delivered now', { n: Number(msg.content?.[0]?.seconds) || 30 }))}</span>`;
      return { el, sideEffect: null };
    }
    // Model auto-fallback notice: the server bakes an English sentence (it
    // can't know the per-device language), so localize it here from the
    // structured from/to that ride the block.
    // Safety-classifier fallback (2.227.4) — distinct from the capacity/
    // overload fallback below: the model's own safeguards flagged the message
    // and the harness RETRIED it elsewhere. Shows the CLI's own explanation
    // behind an expander so the badge change is never unexplained again.
    if (msg.noticeKind === 'model-refusal-fallback' && msg.content?.[0]?.fallbackTo) {
      const b = msg.content[0];
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification';
      const head = t('⚠ Safety-classifier fallback: {from} → {to} — this message tripped {from}\'s safeguards, so it was retried on {to}. Your model setting is unchanged; later messages go back to {from}.', { from: b.fallbackFrom || '?', to: b.fallbackTo || '?' });
      const cat = b.refusalCategory ? ` (${b.refusalCategory})` : '';
      el.innerHTML = `<span class="chat-system-text">${escHtml(head + cat)}</span>`;
      if (b.cliText) {
        const det = document.createElement('details');
        det.innerHTML = `<summary>${escHtml(t('Details from the CLI'))}</summary><pre class="chat-pre">${escHtml(b.cliText)}</pre>`;
        el.appendChild(det);
      }
      return { el, sideEffect: { refusalFallback: { from: b.fallbackFrom || null, to: b.fallbackTo, category: b.refusalCategory || null } } }; // B-c643: the status bar's ⚠ chip names the reroute while `to` serves
    }
    if (msg.noticeKind === 'model-refusal-no-fallback' && msg.content?.[0]) {
      const b = msg.content[0];
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification';
      const head = t('⚠ Safeguards stopped this turn: {model} flagged the message and model fallback is disabled, so it was NOT retried on another model. Rephrase and resend to continue on {model}.', { model: b.fallbackFrom || '?' });
      const cat = b.refusalCategory ? ` (${b.refusalCategory})` : '';
      el.innerHTML = `<span class="chat-system-text">${escHtml(head + cat)}</span>`;
      if (b.cliText) {
        const det = document.createElement('details');
        det.innerHTML = `<summary>${escHtml(t('Details from the CLI'))}</summary><pre class="chat-pre">${escHtml(b.cliText)}</pre>`;
        el.appendChild(det);
      }
      return { el, sideEffect: null };
    }
    // A USAGE WALL'S ROOM, said after the wall's own re-check read it (lane agy-wall-signal): the numbers ride the record
    if (msg.noticeKind === 'usage-wall-room' && msg.content?.[0]?.wallRoom) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-wall-room';
      el.innerHTML = `<span class="chat-system-text">${escHtml(wallRoomLine(msg.content[0].wallRoom))}</span>`;
      return { el, sideEffect: null };
    }
    if (msg.noticeKind === 'model-fallback' && msg.content?.[0]?.fallbackTo) {
      const b = msg.content[0];
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification';
      el.innerHTML = `<span class="chat-system-text">${escHtml(t('⚠ Model auto-fallback: {from} → {to} (the harness switched models, e.g. capacity/overload; /model or the badge menu sets it back)', { from: b.fallbackFrom || '?', to: b.fallbackTo || '?' }))}</span>`;
      return { el, sideEffect: null };
    }
    // C1 (stage C, 主开发 r7047): VibeSpace's own notices kept on the conversation are bounded (256 KiB of all they store, bytes only — r7067 / r7351): past it ONE line
    // stands where the oldest were — the normalizer bakes English and carries the number, the sentence is this device's language
    if (msg.noticeKind === 'notices-dropped' && msg.content?.[0] && Number.isFinite(msg.content[0].noticesDropped)) {
      const n = Number(msg.content[0].noticesDropped) || 0;
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-msg-notices-dropped';
      const line = n === 1 ? t('1 earlier VibeSpace notice of this conversation was not kept') : t('{n} earlier VibeSpace notices of this conversation were not kept', { n });
      el.innerHTML = `<span class="chat-system-text">${escHtml(line)}</span>`;
      return { el, sideEffect: null };
    }
    // ROLLBACK NOTICE (§2.10 / §3.2): the normalizer bakes English (it cannot
    // know the device language) and carries the NUMBERS, so the sentence is
    // rebuilt here — the same contract as the model-fallback notices above.
    if (msg.noticeKind === 'rewound' && msg.content?.[0] && Number.isFinite(msg.content[0].rewindData?.taken)) {
      // the PERSON'S rewind (B-437e) — known by its data (`taken`), never by a harness id (test-architecture §78): the
      // normalizer's numbers, the sentence in this device's language
      const d = msg.content[0].rewindData;
      const n = Number(d.taken) || 0, one = n === 1, filesStay = d.files !== 'unknown';   // (`files`: of a rewind made in the terminal nothing says whether it put the files back too)
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-msg-rewind-notice';
      const line = d.placed === false
        ? (d.before === true && n > 0   // the anchor lay before this view (主开发 r9364 (5)): what it holds after it was taken back and is struck
          ? (filesStay ? (one ? t('↶ Rewound to a message before this view — it and the 1 message above were taken back. Files were not rewound.')
            : t('↶ Rewound to a message before this view — it and the {n} messages above were taken back. Files were not rewound.', { n }))
            : one ? t('↶ Rewound to a message before this view — it and the 1 message above were taken back.')
              : t('↶ Rewound to a message before this view — it and the {n} messages above were taken back.', { n }))
          : d.unread === true ? t('↶ The conversation was rewound here — which messages it took back could not be read; they may still stand above.')
            : t('↶ The conversation was rewound here — what it took back is not in this view.'))
        : filesStay ? (one ? t('↶ Rewound to before your message — 1 message taken back. Files were not rewound.')
          : t('↶ Rewound to before your message — {n} messages taken back. Files were not rewound.', { n }))
          : one ? t('↶ Rewound to before your message — 1 message taken back.')
            : t('↶ Rewound to before your message — {n} messages taken back.', { n });
      el.innerHTML = `<span class="chat-system-text">${escHtml(line)}</span>`;
      return { el, sideEffect: null };
    }
    if (msg.noticeKind === 'rewound' && msg.content?.[0]) {
      const d = msg.content[0].rewindData || {};
      const n = Number(d.numTurns) || 0;
      const found = Number(d.turnsFound) || 0;
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-msg-rewind-notice';
      // The honest two-number case: the agent dropped N turns but only `found`
      // of them were ever on this screen (a resumed thread whose earlier turns
      // we never rendered). Saying "rolled back N" there would strike history
      // that is still showing.
      const line = found && found < n
        ? t('↶ Rolled back {found} of the {n} turns the agent dropped — the rest were already outside this view.', { found, n })
        : t('↶ Rolled back {n} turn(s) — they are no longer part of the conversation the agent can see.', { n: n || found });
      el.innerHTML = `<span class="chat-system-text">${escHtml(line)}</span>`;
      return { el, sideEffect: null };
    }
    // system.init — metadata side effects, plus (since §2.6) a compact card
    // for the facts the frame carries that have NO other home. A record with
    // no `frame` (codex, ACP/OpenCode) keeps today's invisible behaviour; one that
    // merely REPEATS the previous init is no card of the hub's list at all — see
    // buildInitCard for both rules.
    if (msg.content?.[0]?.initData) {
      const d = msg.content[0].initData;
      const f = initFrameOf(msg); // the ONE reader of where the frame lives (agent-meta)
      const sideEffect = {};
      if (d.model) sideEffect.model = d.model.replace(/\[.*$/, '');
      if (d.slashCommands) sideEffect.slashCommands = d.slashCommands;
      if (f?.terminalSlashCommands) sideEffect.terminalSlashCommands = f.terminalSlashCommands;
      if (f?.memoryPaths) sideEffect.memoryPaths = f.memoryPaths;
      // The health facts do NOT ride this side effect (round 5). Rendering is
      // where a record LANDS; the chip is about what the session IS, and the
      // renderer runs for every replayed record — so feeding the chip from
      // here made the readout depend on where the transcript is scrolled
      // (paging up past an older spawn's init silently rewrote a present-tense
      // warning). ChatView applies the frame ONCE, above the deferral, through
      // the same PURE initFrameOf reader.
      return { el: this.buildInitCard(f), sideEffect };
    }
    // Hook events — compact collapsible
    if (msg.content?.[0]?.hookData) {
      // …unless its payload is VibeSpace's own injection block (the tools
      // intro, a Task Group's context, the per-turn reminder): a NOTE to the
      // assistant (lane S3), the same row the Stop nudge gets
      const note = assistantNoteOf(msg);
      if (note) return { el: this._renderAssistantNote(msg, note), sideEffect: null };
      const h = msg.content[0].hookData;
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification chat-msg-hook';
      // Full hook output, NEVER truncated — collapsed <details> + the CSS
      // scroll cap handle size. The <pre> starts pre-wrapped (hook payloads
      // are prose-ish) and the STANDARD addWrapToggles toolbar picks it up as
      // PROSE (Copy, no Wrap — lane think-tools-phone, preToolsOf); an editor
      // button opens the full text.
      const output = h.output ? escHtml(h.output) : '';
      el.innerHTML = `<details class="chat-hook-details"><summary class="chat-hook-summary">${escHtml(text)}${h.output ? `<button class="chat-wrap-toggle chat-hook-edit" title="${t('Open in editor')}">${t('Editor')}</button>` : ''}</summary>${output ? `<pre class="chat-hook-output chat-pre-wrapped">${output}</pre>` : ''}</details>`;
      const editBtn = el.querySelector('.chat-hook-edit');
      if (editBtn) editBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); this.openInTempEditor(h.output); };
      return { el, sideEffect: null };
    }
    // Error / interrupted
    if (msg.status === 'error' || msg.status === 'interrupted') {
      if (msg.errorKind === 'prompt-too-long') return { el: this.appendContextFullCard(text), sideEffect: null };
      if (msg.errorKind === 'model-refused') {   // B-e243
        const el = this.appendModelRefusedCard(text, msg.refusal || null);
        // 主开发 r13471 B4: a refused turn's row may carry a Stop's lines (a stop that came late, a stop held) — the card says them as the
        // error row says them, never skipped by the card's own branch
        appendStopLines(el, msg.content?.[0]?.stopLate, msg.content?.[0]?.stopHeld);   // r13556: the ONE helper the error row uses too
        return { el, sideEffect: null };
      }
      if (msg.content?.[0]?.heldCut) { const cel = this._heldCutRow(msg.content[0].heldCut); appendCommandRunning(cel, msg.content[0]); return { el: cel, sideEffect: null }; }
      const late = msg.content?.[0]?.stopLate;
      const held = msg.content?.[0]?.stopHeld;   // B-fcd6 (r5807): the hold's word — what woke the turn the CLI began by itself
      if (held && held.own) { const [first, ...more] = heldLines(held); const hel = this.appendSystem(first); hel.classList.add('chat-stop-held'); for (const l of more) addLine(hel, l, 'chat-stop-held'); return { el: hel, sideEffect: null }; }
      if (late && late.own && held) { const lel = this.appendSystem(stopLateLine(late)); lel.classList.add('chat-stop-late'); addLine(lel, stopHeldLine(held), 'chat-stop-held'); return { el: lel, sideEffect: null }; }
      if (late && late.own) { const lel = this.appendSystem(stopLateLine(late)); lel.classList.add('chat-stop-late'); return { el: lel, sideEffect: null }; }   // its own row: the words are said here
      const el = this.appendSystem(rowWords(msg.content?.[0], t) || text);   // the hub says which row it is, and the page words it
      appendStopLines(el, late, held);   // r13556: the ONE helper (the refused model's card says them the same way)
      appendCommandRunning(el, msg.content?.[0]);   // r14303: the Codex reader's fact — a command of the stopped turn may still run
      // the usage wall's ONE added sentence (lane agy-wall-signal): another model group of this account has weekly room
      const room = msg.content?.[0]?.wallRoom;
      if (room) { const line = document.createElement('div'); line.className = 'chat-system chat-wall-room'; line.textContent = wallRoomLine(room); el.appendChild(line); }
      return { el, sideEffect: null };
    }
    // Other system messages (hook summary, etc.)
    if (text) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-system-notification' + (/^([✓✗] Hook:|\d+ hooks ran)/.test(text) ? ' chat-msg-hook' : '');
      el.innerHTML = `<span class="chat-system-text">${escHtml(rowWords(msg.content?.[0], t) || text)}</span>`;
      return { el, sideEffect: null };
    }
    return null;
  }

  _heldCutRow(h) { const el = this.appendSystem(heldCutLine(h)); el.classList.add('chat-held-cut'); return el; }

  /** The task-lifecycle chip as a renderer method — the card render and
   *  ChatView's in-place Workflow patch share this ONE spelling. */
  renderTaskChip(ti, verdict = null) { return taskStatusChipHtml(ti, verdict); }

  /** Does renderToolMsg draw THE Workflow result card — the one that reads taskInfo
   *  (the lifecycle chip, the live tree, the ✓ line) — for this message? A pending
   *  tool_call or an error result draws nothing from taskInfo, so ChatView's in-place
   *  patch leaves those alone, exactly as a fresh render would (inc-mudv05ja-n5rv:
   *  it used to put a ⟳ chip on the pending card and could overwrite an error
   *  card's ✗ line). Mirrors the branch order of renderToolMsg/renderToolResult. */
  drawsWorkflowCard(msg) {
    const b = msg?.content?.[0];
    return !!b && !msg.collab && b.type === 'tool_result' && b.status !== 'error' && b.toolName === 'Workflow';
  }

  // LIVE WORKFLOW DETAIL (2.369.118): the phases with their agents as chips —
  // label · state dot · last tool — from the CLI's own task_progress tree that
  // message-manager keeps field-wise on taskInfo.workflow. Live sessions only
  // (the transcript never carries task_progress); the post-hoc View Workflow
  // window stays the history surface. Every string is agent-authored ⇒ escaped.
  // KEYED (inc-mudv05ja-n5rv): each phase carries `data-phase`, each chip
  // `data-agent-key` (the agentId, else its tree index) so ChatView patches a
  // live card IN PLACE on every task_progress (`_patchWorkflowCard`) — the same
  // chip node, its pulsing dot never restarted — instead of re-creating the
  // card. The dot is paint (`aria-hidden`).
  renderWorkflowLive(ti) {
    const wf = ti?.workflow;
    if (!wf || !Array.isArray(wf.agents) || !wf.agents.length) return '';
    const byPhase = new Map();
    for (const a of wf.agents) { const k = Number.isFinite(a.phaseIndex) ? a.phaseIndex : -1; (byPhase.get(k) || byPhase.set(k, []).get(k)).push(a); }
    const phaseTitle = (k) => (wf.phases || []).find((p) => p.index === k)?.title || byPhase.get(k)?.find((a) => a.phaseTitle)?.phaseTitle || '';
    const keys = [...byPhase.keys()].sort((a, b) => a - b);
    const chip = (a) => {
      const st = workflowAgentState(a.state);
      const tip = [a.label, st, a.lastToolSummary || a.lastToolName, a.model, a.attempt > 1 ? `attempt ${a.attempt}` : ''].filter(Boolean).join(' · ');
      const tool = a.lastToolName && st !== 'done' && st !== 'error' ? `<span class="chat-wf-tool">${escHtml(a.lastToolName)}</span>` : '';
      const key = a.agentId ? 'a:' + a.agentId : 'i:' + (Number.isFinite(a.index) ? a.index : '?');
      return `<span class="chat-wf-agent" data-state="${escHtml(st)}" data-agent-key="${escHtml(key)}" title="${escHtml(tip)}"><i class="chat-wf-dot" aria-hidden="true"></i>${escHtml(a.label || a.agentId || '?')}${tool}</span>`;
    };
    const u = ti.usage;
    const fmtTok = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n));
    const usage = u && (u.totalTokens || u.toolUses)
      ? `<div class="chat-wf-usage">${u.totalTokens ? escHtml(fmtTok(u.totalTokens)) + ' ' + t('tokens') : ''}${u.toolUses ? ' · ' + t('{n} tool uses', { n: u.toolUses }) : ''}${u.durationMs ? ' · ' + t('{n} min', { n: Math.max(1, Math.round(u.durationMs / 60000)) }) : ''}</div>`
      : '';
    const states = wf.agents.map((a) => workflowAgentState(a.state));
    const done = states.filter((s) => s === 'done').length, err = states.filter((s) => s === 'error').length, run = states.filter((s) => s === 'running').length;
    const tally = `<span class="chat-wf-tally">${done}/${wf.agents.length}${err ? ` · ${err} ${t('failed')}` : ''}${run ? ` · ${run} ${t('running')}` : ''}</span>`;
    return `<div class="chat-wf-live">${keys.map((k) => `<div class="chat-wf-phase" data-phase="${k}"><span class="chat-wf-phase-title">${escHtml(phaseTitle(k) || t('Agents'))}</span>${byPhase.get(k).map(chip).join('')}</div>`).join('')}<div class="chat-wf-foot">${tally}${usage}</div></div>`;
  }

  /** WHO ASKS, above what it asks, on a card that waits (主开发 r19889: a helper that another conversation had opened was allowed everything by a person who took it for their own). `opts.who`: 'helper', the head of its card names the helper,
   *  and the conversation stands below it · false, the caller says it itself (the talk). Said again as the page's list tells more of it (chat-view `_named`) */
  _saysWho(section, p, { who = true } = {}) {
    if (!who || !this._whoAsks || p.resolved || p.late || p.stale) return; const box = section.querySelector('.chat-permission-prompt'); if (!box) return;
    const say = () => { const had = box.querySelector(':scope > .chat-ask-who'), line = whoLine(t, this._whoAsks(), { row: rowOf(p), of: who === 'helper' }); if ((had ? had.textContent : '') === (line ? line.textContent : '')) return; if (had) had.remove(); if (line) box.prepend(line); };
    const both = () => { say(); this._saysLead(box, p); }; section._named = both; both();
  }

  /** …and below it, of a member of a team: that its lead has this one, or why it came to the person (./lead-asks.js). Its buttons stay: whoever is first counts */
  _saysLead(box, p) {
    const had = box.querySelector(':scope > .chat-ask-lead'), words = this._leadAsks ? this._leadAsks(p).words : ''; if ((had ? had.textContent : '') === words) return; if (had) had.remove(); if (!words) return;
    const e = document.createElement('div'), who = box.querySelector(':scope > .chat-ask-who'); e.className = 'chat-ask-lead'; e.textContent = words; if (who) who.after(e); else box.prepend(e);
  }
  _leadAnswered(p) { return !!(this._leadAsks && p && p.resolved && this._leadAsks(p).answered); }
  /** of one that is over: that its lead answered it, and when */
  _saysAnswered(section, p) { if (!this._leadAsks) return; const line = section.querySelector('.chat-permission-resolved'); if (!line) return; const say = () => { const had = section.querySelector('.chat-ask-led'), words = this._leadAsks(p).answered; if ((had ? had.textContent : '') === words) return; if (had) had.remove(); if (!words) return; const e = document.createElement('span'); e.className = 'chat-ask-led'; e.textContent = words; line.after(e); }; section._named = say; say(); }

  renderPermissionOverlay(el, msg, opts = {}) {
    if (!msg.permission) return;
    // Remove existing permission overlay
    const existing = el.querySelector('.chat-permission-inline');
    if (existing) existing.remove();

    const section = document.createElement('div');
    section.className = 'chat-permission-inline';
    section.dataset.requestId = msg.permission.requestId;

    if (msg.permission.kind === 'user_input' && !msg.permission.resolved && msg.permission.stale) {
      // an ask with no live request behind it: render the questions, never a
      // Submit button whose only possible outcome is an error toast
      const prompt = document.createElement('div');
      prompt.className = 'chat-permission-prompt';
      const head = document.createElement('div');
      head.className = 'chat-permission-resolved';
      head.textContent = t('This question is no longer waiting for an answer');
      prompt.appendChild(head);
      for (const q of msg.permission.questions || []) {
        const row = document.createElement('div');
        row.className = 'chat-permission-question';
        row.textContent = q.question;
        prompt.appendChild(row);
      }
      section.appendChild(prompt);
    } else if (msg.permission.kind === 'user_input' && !msg.permission.resolved) {
      const questions = msg.permission.questions || [];
      section.innerHTML = '';
      const prompt = document.createElement('div');
      prompt.className = 'chat-permission-prompt chat-ask-form';

      const selections = new Map();
      const origInput = msg.permission.input || {};
      const lead = String(msg.permission.message || '');   // what an agent says above the fields of its form (it may be the question itself). A server of Codex's tools says it in each question already (codex-chat-wrapper elicitationQuestions)
      if (lead && !questions.some((q) => q.question === lead)) prompt.appendChild(Object.assign(document.createElement('div'), { className: 'chat-ask-header', textContent: lead }));
      let currentPage = 0;

      // Build pages \u2014 one per question
      const pages = [];
      for (const q of questions) {
        const page = document.createElement('div');
        page.className = 'chat-ask-page';
        const qHeader = document.createElement('div');
        qHeader.className = 'chat-ask-header';
        if (q.header) { const chip = document.createElement('span'); chip.className = 'chat-ask-chip'; chip.textContent = q.header; qHeader.appendChild(chip); }
        const qTextEl = document.createElement('span'); qTextEl.textContent = q.question; qHeader.appendChild(qTextEl);
        page.appendChild(qHeader);

        const optionsWrap = document.createElement('div');
        optionsWrap.className = 'chat-ask-options';
        if (Array.isArray(q.options) && q.options.length) {
          for (const option of q.options) {
            const btn = document.createElement('button');
            btn.className = 'chat-ask-option';
            btn.innerHTML = `<strong>${escHtml(q.yesNo ? (option.label === 'Yes' ? t('Yes') : t('No')) : option.label)}</strong>${option.description ? `<span class="chat-ask-desc">${escHtml(option.description)}</span>` : ''}`;
            btn.onclick = () => {
              if (q.multiSelect) {
                btn.classList.toggle('selected');
                const selected = [...optionsWrap.querySelectorAll('.chat-ask-option.selected')].map(b => b.querySelector('strong').textContent);
                // Deselecting everything = unanswered — an empty-string entry
                // kept Submit enabled and sent "" as the answer
                if (selected.length) selections.set(q.question, selected.join(', '));
                else selections.delete(q.question);
                page._customInput.value = '';
              } else if (q.optional && btn.classList.contains('selected')) { btn.classList.remove('selected'); selections.delete(q.question);   // (a question that may stay open can be left open again)
              } else {
                optionsWrap.querySelectorAll('.chat-ask-option').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                selections.set(q.question, option.label);
                page._customInput.value = '';
              }
              updateSubmitState();
            };
            optionsWrap.appendChild(btn);
          }
        }
        page.appendChild(optionsWrap);

        const customInput = document.createElement('input');
        customInput.className = 'filter-input chat-ask-custom';
        customInput.placeholder = q.options && q.options.length ? t('Or type a custom answer...') : t('Type your answer');
        customInput.oninput = () => {
          const val = customInput.value.trim();
          if (val) {
            selections.set(q.question, val);
            optionsWrap.querySelectorAll('.chat-ask-option').forEach(b => b.classList.remove('selected'));
          } else {
            selections.delete(q.question);
          }
          updateSubmitState();
        };
        page._customInput = customInput;
        if (!q.choicesOnly) page.appendChild(customInput);   // (a form whose field takes one of its choices alone: an answer of one's own would be none)
        if (q.optional && questions.length > 1) qHeader.appendChild(Object.assign(document.createElement('span'), { className: 'chat-status-dim', textContent: ` (${t('optional')})` }));
        pages.push(page);
        const was = msg.permission.again?.answers?.[q.question];   // asked once more: what was answered stands in the card again
        if (typeof was === 'string' && was) {
          const labels = (q.options || []).map((o) => ({ label: o.label })), picked = q.multiSelect ? labelsIn(was, labels) : labels.filter((o) => o.label === was), at = new Set((picked || []).map((o) => labels.indexOf(o)));
          if (at.size) optionsWrap.querySelectorAll('.chat-ask-option').forEach((b, i) => { if (at.has(i)) b.classList.add('selected'); }); else if (!q.choicesOnly) customInput.value = was;
          if (at.size || !q.choicesOnly) selections.set(q.question, was);
        }
      }
      if (msg.permission.again) currentPage = Math.max(0, questions.findIndex((q) => q.question.slice(0, 200) === msg.permission.again.what));   // …opened at the one whose answer did not fit

      // Container for pages (only show one at a time)
      const pageContainer = document.createElement('div');
      pageContainer.className = 'chat-ask-page-container';
      pages.forEach(p => pageContainer.appendChild(p));
      prompt.appendChild(pageContainer);

      // Navigation + progress
      const nav = document.createElement('div');
      nav.className = 'chat-ask-nav';
      const prevBtn = document.createElement('button');
      prevBtn.className = 'chat-perm-btn chat-ask-nav-btn';
      prevBtn.textContent = '\u2190';
      prevBtn.onclick = () => { if (currentPage > 0) { currentPage--; showPage(); } };
      const nextBtn = document.createElement('button');
      nextBtn.className = 'chat-perm-btn chat-ask-nav-btn';
      nextBtn.textContent = '\u2192';
      nextBtn.onclick = () => { if (currentPage < pages.length - 1) { currentPage++; showPage(); } };
      const pageIndicator = document.createElement('span');
      pageIndicator.className = 'chat-ask-page-indicator';

      const submitBtn = document.createElement('button');
      submitBtn.className = 'chat-perm-btn chat-perm-allow chat-ask-submit';
      submitBtn.textContent = t('Submit');
      submitBtn.onclick = () => {
        const answers = {};
        for (const [qText, val] of selections) answers[qText] = val;
        this.ws.send({
          type: 'permission-response', sessionId: this.sessionId,
          requestId: msg.permission.requestId, approved: true,
          toolInput: { ...origInput, answers },
          // WHICH LANE answers this card. Harness-neutral: the card forwards
          // what the record that created it declared (S9: 'opencode-serve'
          // asks are answered on the serve's own route, on `host`'s machine),
          // so this renderer never learns a backend.
          ...(msg.permission.via ? { via: msg.permission.via, host: msg.permission.host || null } : {}),
        });
        msg.permission.resolved = 'allowed';
        msg.permission.selectedAnswers = answers;
        this.renderPermissionOverlay(el, msg, opts);
        this._onPermissionResolve('allowed');
      };
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'chat-perm-btn chat-perm-deny';
      const then = capsOf(this.backend).unanswered; cancelBtn.textContent = then === 'goes-on' ? t('Don\'t answer (it goes on)') : then === 'stops' ? t('Don\'t answer (it stops and waits for you)') : t('Don\'t answer');   // (what the press does, by its program's own row: two readers who had never seen the card could not tell)
      cancelBtn.onclick = () => {
        this.ws.send({
          type: 'permission-response', sessionId: this.sessionId,
          requestId: msg.permission.requestId, approved: false,
          ...(msg.permission.via ? { via: msg.permission.via, host: msg.permission.host || null } : {}),
        });
        msg.permission.resolved = 'denied';
        this.renderPermissionOverlay(el, msg, opts);
      };

      if (questions.length > 1) nav.append(prevBtn, pageIndicator, nextBtn);
      nav.append(submitBtn, cancelBtn);
      prompt.appendChild(nav);
      // lane ui-controls-and-bugs (the walk's chat-cards-9: «提交» greyed until an answer was picked): Submit stays live; pressed
      // before every question has its answer, it sends nothing and says what is missing above the buttons
      // (a form of an agent's says which of its questions may stay open; one with no answer at all is no answer)
      const submitSays = pressSays(submitBtn, () => { const left = questions.filter((q) => !q.optional && !selections.has(q.question)).length; return left > 0 && questions.length > 1 ? t('{n} question(s) still unanswered', { n: left }) : left > 0 || (questions.length && !selections.size) ? (questions.length === 1 && !(questions[0].options || []).length ? t('Type your answer first') : t('Pick an answer first')) : null; });

      const showPage = () => {
        pages.forEach((p, i) => p.style.display = i === currentPage ? '' : 'none');
        pageIndicator.textContent = `${currentPage + 1} / ${pages.length}`;
        prevBtn.disabled = currentPage === 0;
        nextBtn.disabled = currentPage === pages.length - 1;
        // Mark answered pages in indicator
        const dots = questions.map((q, i) => selections.has(q.question) ? '\u25cf' : (i === currentPage ? '\u25cb' : '\u25cb'));
        pageIndicator.title = dots.join(' ');
      };
      const updateSubmitState = () => {
        submitSays.refresh();
        showPage();
      };
      showPage();
      section.appendChild(prompt);
    } else if (msg.permission.kind === 'user_input' && msg.permission.resolved) {
      section.innerHTML = '';
      const prompt = document.createElement('div');
      prompt.className = 'chat-permission-prompt';
      const resolved = document.createElement('div');
      // a questionnaire the person did not answer, or one the CLI withdrew (B-9ff2 step 3: a withdrawal settles `cancelled`, never «Answered»)
      const notAnswered = msg.permission.resolved === 'denied' || msg.permission.resolved === 'cancelled';
      const let_ = notAnswered ? null : letByWords(msg.permission, t);   // B-3082: the program went on by itself — nobody answered
      const ended = msg.permission.resolved === 'unknown' ? mainAskSettledWords('unknown', t, msg.permission) : null;   // B-1b6a: it ended and no answer is known: how it ended, never «Answered»
      resolved.className = `chat-permission-resolved ${ended ? permissionClassOf(ended) : notAnswered ? 'chat-permission-denied' : 'chat-permission-allowed'}`;
      resolved.textContent = ended ? `${ended.icon} ${ended.text}` : notAnswered ? '\u2717 ' + t('Not answered') : '\u2713 ' + (let_ ? let_.text : t('Answered'));
      prompt.appendChild(resolved);

      if (!notAnswered && msg.permission.selectedAnswers) {
        for (const [qText, answer] of Object.entries(msg.permission.selectedAnswers)) {
          const row = document.createElement('div');
          row.className = 'chat-permission-question';
          const yesNo = (msg.permission.questions || []).some((q) => q.yesNo && q.question === qText), its = byLead(answer);   // (the page's own words stood on its buttons) · (one that whoever leads its team gave says so in itself)
          row.innerHTML = `<span class="chat-status-dim">${escHtml(qText)}</span> → <strong>${escHtml(its ? its.text : yesNo && answer === 'Yes' ? t('Yes') : yesNo && answer === 'No' ? t('No') : answer)}</strong>${its ? ` <span class="chat-status-dim">${escHtml(t('“{name}” answered it', { name: its.name }))}</span>` : ''}`;
          prompt.appendChild(row);
        }
      }

      section.appendChild(prompt);
    } else if (msg.permission.resolved === 'denied' && msg.permission.staleBy && msg.permission.staleBy.code === 'browser_paused') {
      // lane J r2 (the naive-user study's S8-36): an approval for a browser page command the agent queued before —
      // or while — the user drove its browser was answered STALE by the server (a deny naming browser_paused), never
      // left to run a step planned on a page that has since changed. The card says so in plain words, no buttons.
      const line = document.createElement('div');
      line.className = 'chat-permission-resolved chat-permission-denied chat-permission-stale';
      line.textContent = '\u2717 ' + staleStepText(msg.permission.staleBy);
      section.appendChild(line);
    } else if (msg.permission.resolved || msg.permission.late) {
      // verify r5: the ONE speller of a settled main card (allowed · denied · cancelled · unknown — a word outside
      // the census reads as unknown here too, never as "✓ Allowed"); a LATE Allow first (B-9ff2's remainder): what the program
      // says became of it — not run, ran, or waiting for its word (the server's one judge, message-manager lateAllowOf)
      const w = (msg.permission.late && lateAllowWords(msg.permission.late, t)) || mainAskSettledWords(msg.permission.resolved, t, msg.permission) || mainAskSettledWords('unknown', t);
      const cut = skippedToolAnswered(msg.permission, w.text, t);   // (neither a tick nor a cross: the answer was yes or no, the tool ran in neither case)
      section.innerHTML = `<details class="chat-diff"><summary class="chat-diff-summary"><span class="chat-permission-resolved ${cut ? '' : permissionClassOf(w)}">${cut ? escHtml(cut) : `${escHtml(w.icon)} ${escHtml(w.text)}`}</span></summary></details>`; if (!cut) this._saysAnswered(section, msg.permission);
    } else if (Array.isArray(msg.permission.options) && msg.permission.options.length) {
      // Harness-neutral ORDERED options (ACP request_permission: the agent
      // names them; kinds allow_once/allow_always/reject_once/reject_always
      // pick the button style). The reply carries the chosen optionId.
      const cls = (k) => /^allow_always/.test(k || '') ? 'chat-perm-always' : /^allow/.test(k || '') ? 'chat-perm-allow' : 'chat-perm-deny';
      const cut = skippedToolWords(msg.permission.skipped, t);   // VibeSpace's own card, not an agent's: a tool that Antigravity skipped. Its words are the page's
      section.innerHTML = `<div class="chat-permission-prompt"><span class="chat-permission-label">${UI_ICONS.lock} ${cut ? escHtml(cut.head) : t('Permission: {tool}', { tool: escHtml(msg.permission.toolName) })}</span><div class="chat-permission-actions">${(cut ? cut.order.map((id) => msg.permission.options.find((o) => o.optionId === id)).filter(Boolean) : msg.permission.options).map((o) => `<button class="chat-perm-btn ${cls(o.kind)}${cut?.wide.includes(o.optionId) ? ' chat-perm-wide' : ''}" data-option-id="${escHtml(String(o.optionId))}">${escHtml(cut?.names[o.optionId] || o.name || String(o.optionId))}</button>`).join('')}</div>${cut ? `<div class="chat-permission-always-what chat-permission-does">${cut.does.map((l) => `<div class="chat-permission-always-line">${escHtml(l)}</div>`).join('')}</div>` : ''}</div>`;
      for (const btn of section.querySelectorAll('.chat-perm-btn')) btn.addEventListener('click', () => {
        const o = msg.permission.options.find((x) => String(x.optionId) === btn.dataset.optionId) || null;
        const approved = !!o && /^allow/.test(o.kind || '');
        this.ws.send({ type: 'permission-response', sessionId: this.sessionId, requestId: msg.permission.requestId, approved, optionId: o?.optionId || null, toolInput: msg.permission.input, permissionUpdates: approved && /always/.test(o.kind || '') ? [{ kind: o.kind }] : undefined });
        msg.permission.resolved = approved ? 'allowed' : 'denied';
        msg.permission.selectedOptionId = o?.optionId || null;
        if (msg.permission.skipped) msg.status = 'complete';   // a tool that was skipped never ran: its card is over with the answer. The hub says so behind it; until then the fold of the cards would say «running…»
        this.renderPermissionOverlay(el, msg, opts);
        if (approved) this._onPermissionResolve('allowed');
      });
    } else {
      // lane L: a card for VibeSpace's own tools says what the step DOES (the
      // browser's name, the verb + url, the scope of `close --all`), and its
      // Always Allow covers the TOOL, not the one verb the CLI suggested
      // (`vibespace-browser click *` never covered the next fill) — the
      // widened rules are named in the button's tooltip.
      // r2: a HELD command's suggestion (`vibespace-job run *` = every future
      // shell command through that verb) is narrowed to THIS exact line, and
      // an ask verb's (`vibespace-page publish`) is withheld — then the card
      // says why in the button's place, never a silent missing button.
      // r6: WHAT YOU APPROVE IS WHAT RUNS — (F4) the plain words are a SUMMARY above the raw command line, never
      // instead of it (a helper's card shows its whole request above the mount); (F7) a hidden character in the
      // request is marked everywhere, said above Allow, and Allow takes a second, deliberate press; (F5) Always
      // Allow names on the card EVERY update it sends (a mode change, a directory — not only the rules, not only
      // in a tooltip); (F6) the press says only allow / always — the server answers from its own record.
      const ac = agentCommandOf(msg.permission.input);
      const toolName = ac?.browser ? t('Agent browser') : msg.permission.toolName;
      const cmdText = opts.mount ? '' : agentCommandText(msg.permission.input);
      const hidden = hiddenCharsOf(msg.permission.input);
      const offer = alwaysOfferFor(msg.permission); // the SAME offer the server sends on Always Allow (answerFromRecord)
      const always = offer.updates;
      const lineOf = (u) => t(u.key, u.params) + (u.where ? ` — ${t(u.where)}` : '');
      const alwaysLines = updatesText(always).map(lineOf); // EVERY update, shown ON the card (below)
      // the tooltip keeps its lane-L summary of the allow rules, then every OTHER update's line (a mode change, a directory)
      const allowRules = rulesText(always.filter((u) => u && u.type === 'addRules' && u.behavior !== 'deny' && u.behavior !== 'ask')).join(', ');
      const titleText = [allowRules ? t('Always allow: {rules}', { rules: allowRules }) : '', ...updatesText(always).filter((u) => !(u.type === 'addRules' && u.key === 'Always allow {rules}')).map(lineOf)].filter(Boolean).join('\n');
      const alwaysTitle = titleText ? ` title="${escHtml(titleText)}"` : '';
      const alwaysWhatHtml = alwaysLines.length ? `<div class="chat-permission-always-what"><span class="chat-permission-always-head">${escHtml(t('Always Allow also sends:'))}</span>${alwaysLines.map((l) => `<div class="chat-permission-always-line">${revealedHtml(l)}</div>`).join('')}</div>` : '';
      const withheldHtml = offer.withheld && !always.length ? `<div class="chat-permission-withheld">${escHtml(t(offer.withheld))}</div>` : '';
      const hiddenHtml = hidden.length ? `<div class="chat-permission-hidden" role="alert">${UI_ICONS.alert} ${escHtml(t('This request holds {n} hidden character(s) that can make text read differently from what runs: {codes}. Each is shown as ⟦U+…⟧. Allow needs a second press.', { n: hidden.length, codes: hidden.join(', ') }))}</div>` : '';
      // IN A PERSON'S WORDS (lane door-healthy-chat — the naive studies' W2/C10): ONE line saying what the request does,
      // derived from the command itself (requestPhrases — never the agent's own description of it), and the command one
      // press away under it; a request holding a hidden character keeps it open (F7). VibeSpace's own tools already
      // speak (agentPermissionWhatHtml). F4 stands: the words are a summary ABOVE the raw line, never instead of it.
      const phrases = ac ? [] : requestPhrases(msg.permission.toolName, msg.permission.input);
      const summaryHtml = phrases.length ? `<div class="chat-permission-summary">${revealedHtml(phrases.map((p) => t(p.key, p.params)).join(' · '))}</div>` : '';
      const cmdPre = cmdText ? `<pre class="chat-permission-cmd">${revealedHtml(cmdText)}</pre>` : '';
      const cmdHtml = cmdPre && phrases.length && !hidden.length ? `<details class="chat-permission-cmd-fold"><summary>${escHtml(t('Show the command'))}</summary>${cmdPre}</details>` : cmdPre;
      // THE THIRD PROMPT (lane door-healthy-chat, the owner's day-one rule): «let it work in <folder> without asking» —
      // the record's folder offer (folderOfferFor, the SAME one the server sends), every update it sends said on the card
      const folderName = (() => { const c = this._getSessionCtx?.()?.cwd || ''; const b = String(c).replace(/\/+$/, '').split('/').pop(); return b ? b + '/' : t('this folder'); })();
      const folder = !opts.mount && (this._getPermissionPromptCount?.() || 0) >= FOLDER_PROMPT_AT ? folderOfferFor(msg.permission) : { updates: [] }; // the record decides (a Claude CLI request)
      const folderBtnHtml = folder.updates.length ? `<button class="chat-perm-btn chat-perm-folder" title="${escHtml(updatesText(folder.updates).map(lineOf).join('\n'))}">${escHtml(t('Let it work in {folder} without asking', { folder: folderName }))}</button>` : '';
      const folderWhatHtml = folder.updates.length ? `<div class="chat-permission-folder-what">${escHtml(t('From now on it edits files and runs commands in {folder} without a card each time — saved in that folder\'s settings. VibeSpace\'s own publishing steps still ask.', { folder: folderName }))}</div>` : '';
      // …and the WHOLE request with each one marked, open on the card — a pending Write / Edit card has no Input block,
      // and a hidden character may sit in a field the command line does not show
      const hiddenInputHtml = hidden.length ? `<details class="chat-diff chat-permission-hidden-input" open><summary class="chat-diff-summary">${escHtml(t('The whole request, each hidden character marked'))}</summary><pre class="chat-permission-cmd">${revealedHtml(JSON.stringify(msg.permission.input || {}, null, 2))}</pre></details>` : '';
      section.innerHTML = `<div class="chat-permission-prompt"><span class="chat-permission-label">${UI_ICONS.lock} ${t('Permission: {tool}', { tool: revealedHtml(toolName) })}</span>${summaryHtml}${agentPermissionWhatHtml(ac)}${cmdHtml}${alwaysWhatHtml}${withheldHtml}${hiddenHtml}${hiddenInputHtml}<div class="chat-permission-actions"><button class="chat-perm-btn chat-perm-allow${['turn', 'folder'].includes(reachOf(msg.permission)) ? ' chat-perm-wide' : ''}">${hidden.length ? escHtml(t('Allow…')) : escHtml(t(yesOf(msg.permission).key, yesOf(msg.permission).params))}</button>${always.length ? `<button class="chat-perm-btn chat-perm-always"${alwaysTitle}>${t('Always Allow')}</button>` : ''}${folderBtnHtml}<button class="chat-perm-btn chat-perm-deny">${t('Deny')}</button></div>${folderWhatHtml}</div>`;
      section.querySelector('.chat-perm-folder')?.addEventListener('click', () => {
        // the press names the answer only (F6): the server sends ITS record's folder offer
        this.ws.send({ type: 'permission-response', sessionId: this.sessionId, requestId: msg.permission.requestId, approved: true, folder: true });
        msg.permission.resolved = 'allowed';
        this.renderPermissionOverlay(el, msg, opts);
        this._onPermissionResolve('allowed');
      });
      let armedAt = 0;
      section.querySelector('.chat-perm-allow')?.addEventListener('click', (ev) => {
        if (hidden.length) {
          const v = secondPressVerdict(armedAt, Date.now());
          if (v === 'arm') { armedAt = Date.now(); ev.currentTarget.textContent = t('Press again to allow'); ev.currentTarget.classList.add('armed'); return; }
          if (v === 'early') return; // the same gesture (a double click) — never the deliberate second press
        }
        // r6 F6: the press names the answer only — the server runs ITS record of the request (answerFromRecord)
        this.ws.send({ type: 'permission-response', sessionId: this.sessionId, requestId: msg.permission.requestId, approved: true });
        msg.permission.resolved = 'allowed';
        this.renderPermissionOverlay(el, msg, opts);
        this._onPermissionResolve('allowed');
      });
      section.querySelector('.chat-perm-always')?.addEventListener('click', () => {
        this.ws.send({ type: 'permission-response', sessionId: this.sessionId, requestId: msg.permission.requestId, approved: true, always: true });
        msg.permission.resolved = 'allowed';
        this.renderPermissionOverlay(el, msg, opts);
        this._onPermissionResolve('allowed');
      });
      section.querySelector('.chat-perm-deny')?.addEventListener('click', () => {
        this.ws.send({ type: 'permission-response', sessionId: this.sessionId, requestId: msg.permission.requestId, approved: false });
        msg.permission.resolved = 'denied';
        this.renderPermissionOverlay(el, msg, opts);
      });
    }

    this._saysWho(section, msg.permission, opts);
    // `opts.mount` (lane S1): a helper's ask on its Agent card carries its own place
    if (opts.mount) { opts.mount.appendChild(section); return; }
    const toolUse = el.querySelector('.chat-tool-use') || el.querySelector('.chat-tool-pending');
    if (toolUse) {
      const outputPending = toolUse.querySelector('.chat-tool-output-pending');
      if (outputPending) outputPending.before(section);
      else toolUse.appendChild(section);
    }
  }

  renderEditDiff(block) {
    const filePath = block.input.file_path || '';
    const oldStr = block.input.old_string || '';
    const newStr = block.input.new_string || '';
    const oldLines = oldStr.split('\n');
    const newLines = newStr.split('\n');

    // Simple line-by-line diff with prefix and suffix context matching
    const diffLines = [];
    let oi = 0, ni = 0;
    // Match prefix context
    while (oi < oldLines.length && ni < newLines.length && oldLines[oi] === newLines[ni]) {
      diffLines.push({ type: 'ctx', text: oldLines[oi], ol: oi + 1, nl: ni + 1 }); oi++; ni++;
    }
    // Match suffix context from the end
    let suffixCtx = [];
    let oe = oldLines.length - 1, ne = newLines.length - 1;
    while (oe >= oi && ne >= ni && oldLines[oe] === newLines[ne]) {
      suffixCtx.unshift({ type: 'ctx', text: oldLines[oe] }); oe--; ne--;
    }
    // Remaining old = del, remaining new = add
    while (oi <= oe) { diffLines.push({ type: 'del', text: oldLines[oi], ol: oi + 1 }); oi++; }
    while (ni <= ne) { diffLines.push({ type: 'add', text: newLines[ni], nl: ni + 1 }); ni++; }
    // Append suffix context with correct line numbers
    for (const s of suffixCtx) { s.ol = oi + 1; s.nl = ni + 1; diffLines.push(s); oi++; ni++; }

    const addCount = diffLines.filter(l => l.type === 'add').length;
    const delCount = diffLines.filter(l => l.type === 'del').length;
    const summary = `\u2713 ${t('Added {a} lines, removed {d} lines', { a: addCount, d: delCount })}`;

    let body = '';
    for (const line of diffLines) {
      const cls = line.type === 'add' ? 'chat-diff-add' : line.type === 'del' ? 'chat-diff-del' : 'chat-diff-ctx';
      const prefix = line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' ';
      body += `<div class="${cls}"><span class="chat-diff-prefix" aria-hidden="true">${prefix}</span><span class="chat-diff-text">${escHtml(line.text)}</span></div>`;
    }

    const mbE = memoryBase(filePath);
    return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.memo} ${mbE ? t('Memory update') : t('Update')} ${this.clickablePath(filePath, mbE)}</span><details class="chat-diff"><summary class="chat-diff-summary">${summary}</summary><div class="chat-diff-body">${body}</div></details></div>`;
  }

  renderPatchDiff(block) {
    const changes = normalizePatchChanges(block.input?.changes);
    if (!changes.length) return '';

    return changes.map((change) => {
      const fromPath = change.filePath || '';
      const filePath = fromPath || change.movePath || '';
      const rawDiff = change.unifiedDiff || change.diff || '';
      const hasUnifiedMarkers = rawDiff.includes('@@') || rawDiff.startsWith('---') || rawDiff.startsWith('+++');
      const diffLines = hasUnifiedMarkers
        ? parseUnifiedDiffLines(rawDiff)
        : (rawDiff || change.content)
          ? String(rawDiff || change.content)
            .replace(/\r\n?/g, '\n')
            .split('\n')
            .map((line) => ({
              type: change.changeType === 'delete' ? 'del' : 'add',
              prefix: change.changeType === 'delete' ? '-' : '+',
              text: line,
            }))
          : [];
      const addCount = diffLines.filter((line) => line.type === 'add').length;
      const delCount = diffLines.filter((line) => line.type === 'del').length;
      const mbP = memoryBase(filePath);
      const action = (mbP && (change.changeType === 'add' || change.changeType === 'update'))
        ? t('Memory update')
        : change.changeType === 'add'
          ? t('Write')
          : change.changeType === 'delete'
            ? t('Delete')
            : change.changeType === 'move'
              ? t('Move')
              : t('Update');
      const pathLabel = change.movePath && fromPath
        ? `${this.clickablePath(fromPath)} \u2192 ${this.clickablePath(change.movePath)}`
        : this.clickablePath(filePath, mbP);
      const summary = change.changeType === 'move' && !addCount && !delCount
        ? `\u2713 ${t('Moved to {path}', { path: escHtml(change.movePath || filePath) })}`
        : change.changeType === 'delete' && !addCount && !delCount
          ? `\u2713 ${t('Removed file')}`
          : `\u2713 ${t('Added {a} lines, removed {d} lines', { a: addCount, d: delCount })}`;
      const body = diffLines.map((line) => {
        const cls = line.type === 'add' ? 'chat-diff-add' : line.type === 'del' ? 'chat-diff-del' : 'chat-diff-ctx';
        return `<div class="${cls}"><span class="chat-diff-prefix" aria-hidden="true">${escHtml(line.prefix)}</span><span class="chat-diff-text">${escHtml(line.text)}</span></div>`;
      }).join('');
      return `<div class="chat-tool-use"><span class="chat-tool-label">${UI_ICONS.memo} ${action} ${pathLabel}</span><details class="chat-diff"><summary class="chat-diff-summary">${summary}</summary><div class="chat-diff-body">${body}</div></details></div>`;
    }).join('');
  }

  /** THE OPTION `vsLinks` (lane setting-doors pick 1 cure, 主开发 2026-11-17 — ONE rule for where the scheme's links render):
   *  off by default; on ONLY where the words are the conversation's own — the assistant text block and its streaming
   *  frame, the sub-agent report, the sub-agent card's answer, and the agent's own message card for the person (the brief
   *  channel's message — 主开发's ruling, 12:21Z: the agent's words to the person) — LIVE OR HISTORY (the read-only history
   *  view draws the same blocks, pressable). Off ⇒ a `vibespace://` run is words: text a PEER wrote (peer and group bodies,
   *  a VibeSpace notice — a job's record — the person's own text, a tool's input or output) never draws a door, and a
   *  hand-written `#vs-setting-` anchor there is its label alone. (For-you items' words are pressable WHATEVER they quote —
   *  主开发's ruling: a press only goes somewhere; a fence there would be over-defence.)
   *  `streaming` (the streaming frame only): a bare door that ENDS at the end of the text stays plain words until a character
   *  follows it — a half-written address is never drawn as «unknown» (主开发's look law: a person never reads an address).
   *  `typed`: a person's own words (their bubble, their reply from the For-you tray): read by TYPED_MD, no markup in them (row B-59eb). */
  renderMarkdown(text, { vsLinks = false, streaming = false, typed = false } = {}) {
    try {
      // marked passes raw HTML through — sanitize before injecting into the
      // DOM (message content is model/tool-controlled and may echo hostile
      // markup from files or web pages). Sanitize BEFORE linkify so our own
      // chat-link spans aren't subject to filtering. src/lib/safe-html.js: no
      // CSS, no product classes, no forms — an agent's text can never restyle
      // or cover an approval card (verify-r6). _fileHrefs first: the sanitizer drops a
      // file: href, and that is how Antigravity writes its file links.
      text = markConversationLinks(text); // agy-subagent-cards
      let html = sanitizeHtml(this._fileHrefs(typed ? TYPED_MD.parse(text || '') : marked.parse(text || '')));
      html = conversationLinksHtml(html, { known: (id) => (this._subagentKnown ? this._subagentKnown(id) : true), t, escHtml }); // lane agy-subagent-cards: [x](conversation://<id>) opens that subagent
      html = this._wrapTables(html);
      html = this._markOpenFences(text, html, () => typedRead); // lane chat-mermaid: a fence still being streamed stays code
      html = this.linkify(html, { vsLinks, md: typed ? TYPED_MD : marked });
      if (vsLinks && streaming) html = streamTailWords(html, text);   // a door still being written stays words
      html = this._schemeAnchors(html, { vsLinks });   // lane setting-doors pick 1 (+ the option): [x](vibespace://settings/<key>) → the setting span (after linkify: its words are never re-linked)
      return notesAfterBlocks(html);   // lane mask-value-shape r6 (m7): a code block / span reads as written — the note follows it
    } catch {
      return escHtml(text || '');
    }
  }

  /** lane chat-mermaid: a ```mermaid fence still OPEN (a reply mid-stream — its closing fence not written yet) stays a
   *  code block: its <pre> is marked `data-fence-open`, which mountDiagrams leaves alone; a CLOSED one becomes the
   *  diagram card (addDiagrams). Open/closed is read off marked's own tokens (diagramFences), matched to the drawn
   *  <pre>s in order; a count that disagrees keeps every one code (never a half-written diagram). */
  _markOpenFences(text, html, tokensOf) {
    if (!mayHoldDiagram(text)) return html;
    let fences;
    try { fences = diagramFences(tokensOf()); } catch { return html; }
    if (!fences.some((f) => !f.closed)) return html;
    const tpl = document.createElement('template');
    tpl.innerHTML = html; // html = sanitizeHtml's output (renderMarkdown); only an attribute of ours is added
    const pres = [...tpl.content.querySelectorAll('pre > code')].filter((c) => [...c.classList].some((x) => x.startsWith('language-') && isMermaidLang(x.slice(9)))).map((c) => c.parentElement);
    pres.forEach((pre, i) => { if (pres.length !== fences.length || !fences[i].closed) pre.setAttribute('data-fence-open', ''); });
    return tpl.innerHTML;
  }

  /** lane chat-mermaid: every closed ```mermaid fence under `el` → its diagram card (src/lib/mermaid-render.js). */
  addDiagrams(el) { return mountDiagrams(el, { app: this.app }); }
  /** r5721 unit two (主开发 r5882): THE CHAT's MARKDOWN SHOWS ITS PICTURES — each local picture the one sanitizer set aside
   *  (data-md-src: it never asks by itself) is drawn through the files route of the CONVERSATION's folder and machine (its
   *  record: _sessionCtx), never the text's; a peer's message draws none; never while the text is still arriving (a
   *  streaming frame never runs this — and a message drawn while it streams is skipped: the closed frame's replace draws it). */
  addPictures(el) {
    if (!el || typeof el.querySelector !== 'function' || !el.querySelector('img[data-md-src]')) return;
    if (el._rawMsg?.status === 'streaming' || el.closest?.('.chat-msg')?._rawMsg?.status === 'streaming') return;
    // r5882 cure (b): PICTURES MOUNT ONLY IN TEXT THE CONVERSATION's OWN AGENT WROTE — one rule by the row's origin
    // (md-images pictureOrigin): a peer card says so; every other row another party's words can stand in (the person's side
    // carrying mail / a channel / a job's output, a tool's output, a system row) shows the note, never a request
    const msg = el._rawMsg || el.closest?.('.chat-msg')?._rawMsg;
    const origin = el.classList?.contains('chat-peer-message') || el.closest?.('.chat-peer-message') ? 'peer' : pictureOrigin(msg);
    const ctx = this._sessionCtx(); // the session's own identity (the links' resolver: a view-only window keeps its host / cwd)
    mountChatPictures(el, { folder: ctx.cwd || '', host: ctx.host || '', app: this.app, t, refuse: origin === 'agent' ? '' : origin });
  }

  /** Wrap each <table> in a horizontally-scrollable container so wide tables
   *  scroll instead of overflowing (critical on mobile — no scroll otherwise). */
  _wrapTables(html) {
    if (html.indexOf('<table') === -1) return html;
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    for (const table of tpl.content.querySelectorAll('table')) {
      if (table.parentElement?.classList.contains('chat-table-wrap')) continue;
      const wrap = document.createElement('div');
      wrap.className = 'chat-table-wrap';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    }
    return tpl.innerHTML;
  }

  /** THE SESSION-START CARD (§2.6).
   *
   *  WHAT RENDERS — and what this gate is NOT (round 2, a false claim
   *  corrected): `hasFacts` is "does this frame carry anything the card can
   *  show", NOT "is this CLI new enough". In the CLI's own zod schema
   *  `tools` / `mcp_servers` / `skills` / `plugins` / `output_style` /
   *  `claude_code_version` are REQUIRED (scripts/test-init-frame.mjs re-reads
   *  the schema out of EVERY installed CLI — 2.1.238/.239/.257 here — and pins
   *  which keys really are `.optional()`), so EVERY claude init frame passes
   *  it and a claude session
   *  gets a card. What returns null here is a producer that builds `initData`
   *  with NO frame at all — codex (codex-message-manager) and ACP/OpenCode
   *  (acp-message-manager) both send only {model, permissionMode,
   *  slashCommands} — plus any frame whose every card fact is empty.
   *
   *  HOW OFTEN — once per DISTINCT frame. The normalizer makes no card of an
   *  init whose frame equals the previous init's (src/message-manager.js
   *  _processSystem): the program says one at each spawn and at each message
   *  of a person. A frame that CHANGED draws.
   *
   *  SHAPE: one quiet collapsed line. What is WRONG (a non-connected MCP
   *  server, a demoted plugin, a skipped --mcp-config entry) sits in the
   *  ALWAYS-VISIBLE summary in warning colour — a health strip behind a click
   *  would not fix the invisibility it exists for — while the inventory
   *  (skills, plugins, MCP servers, tools, betas, version) is one <details>
   *  away. On this box EVERY distinct frame carries issues (a genuinely
   *  failing MCP server — 62/62 records at the first measurement, 30/30 at the
   *  second), so "quiet" means one warned line per conversation, not zero.
   *  Strings are chrome ⇒ t(); every value from the frame is escaped and shown
   *  verbatim (statuses/plugin ids are protocol text, never translated). */
  buildInitCard(frame) {
    if (!frame) return null;
    const skills = frame.skills || [], plugins = frame.plugins || [], servers = frame.mcpServers || [], tools = frame.tools || [], agents = frame.agents || [];
    const issues = initHealthIssues(frame);
    const hasFacts = skills.length || plugins.length || servers.length || tools.length || agents.length || frame.outputStyle || frame.version;
    if (!issues.length && !hasFacts) return null;
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system chat-msg-init';
    const chips = [];
    if (skills.length) chips.push(t('{n} skills', { n: skills.length }));
    if (frame.outputStyle) chips.push(t('output style: {style}', { style: frame.outputStyle }));
    // The SHARED composition (agent-meta) — the status-bar chip shows the
    // same rows on the attach path and the two must not spell them differently.
    const issueLabel = initHealthLabel;
    const warn = issues.length
      ? `<span class="chat-init-warn" title="${escHtml(issues.map(issueLabel).join('\n'))}">${UI_ICONS.alert} ${escHtml(t('{n} not working', { n: issues.length }))}</span>`
      : '';
    const sect = (label, body) => (body ? `<div class="chat-init-sect"><span class="chat-init-sect-h">${escHtml(label)}</span><span class="chat-init-sect-b">${body}</span></div>` : '');
    const list = (arr) => escHtml(arr.join(', '));
    const body = [
      issues.length ? `<div class="chat-init-issues">${issues.map((i) => `<div class="chat-init-issue">${UI_ICONS.alert} ${escHtml(issueLabel(i))}</div>`).join('')}</div>` : '',
      sect(t('Skills'), skills.length ? list(skills) : ''),
      sect(t('Plugins'), plugins.length ? escHtml(plugins.map((p) => p.name + (p.version ? ' ' + p.version : '')).join(', ')) : ''),
      sect(t('MCP servers'), servers.length ? escHtml(servers.map((m) => `${m.name} (${m.status})`).join(', ')) : ''),
      sect(t('Subagents'), agents.length ? list(agents) : ''),
      sect(t('Tools'), tools.length ? String(tools.length) : ''),
      sect(t('Output style'), frame.outputStyle ? escHtml(frame.outputStyle) : ''),
      sect(t('CLI version'), frame.version ? escHtml(frame.version) + (frame.betas?.length ? ' (' + escHtml(frame.betas.join(', ')) + ')' : '') : ''),
    ].filter(Boolean).join('');
    el.innerHTML = `<details class="chat-init-details"><summary class="chat-init-summary">`
      + `<span class="chat-init-head">${escHtml(t('Session start'))}</span>`
      + chips.map((c) => `<span class="chat-init-chip">${escHtml(c)}</span>`).join('')
      + warn
      + `</summary><div class="chat-init-body">${body}</div></details>`;
    return el;
  }

  appendSystem(text) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system';
    el.innerHTML = `<div class="chat-system">${escHtml(text)}</div>`;
    const put = () => { this._messageList.appendChild(el); this.addWrapToggles(el); this.addOpenInEditorBtn(el); };
    if (this._ownLine) this._ownLine(put); else put();
    return el;
  }

  /** The CLI's live compaction stage (§2.11), or null when it has told us
   *  nothing. Held here so a card rendered later still opens on the live stage,
   *  and pushed into any card already on screen. */
  setCompactStage(stage) {
    this._compactStage = stage || null;
    const hint = this.compactHintText();
    for (const el of this._messageList?.querySelectorAll?.('.chat-ctx-full-hint') || []) el.textContent = hint;
    // A SUCCESSFUL end retires every card on screen — they are all older than
    // this compaction (inc-mu6btbfr-uaxg): the button goes, the card dims, and
    // the hint keeps saying what the stage says ("Compaction finished." — the
    // round-4 outcome line; a later stage still rewrites it, a card that
    // watched two compactions reports the last). "Ended" without the CLI's own
    // success is not that: nothing was compacted, the button still applies.
    if (stage && stage.event === 'compact_end' && stage.result === 'success') this.resolveContextFullCards();
  }

  /** Retire the "Prompt is too long" cards a compaction has answered: the
   *  button goes (the action no longer applies) and the card dims. `upToTs` =
   *  the compaction summary's record time (rebuild / page-in) and then the
   *  hint slot states the outcome in plain words (no stage record ever reached
   *  this view); no bound = the live compact_end frame, whose stage line the
   *  setCompactStage rewrite already wrote. Rule: ctxFullCardsToResolve. */
  resolveContextFullCards({ upToTs = null, hint = null } = {}) {
    const cards = [...(this._messageList?.querySelectorAll?.('.chat-ctx-full') || [])];
    const facts = cards.map((c) => ({ ts: c.closest?.('.chat-msg')?.dataset?.ts ?? null, resolved: c.classList.contains('chat-ctx-full-resolved') }));
    let n = 0;
    for (const i of ctxFullCardsToResolve(facts, { upToTs })) {
      const c = cards[i];
      c.classList.add('chat-ctx-full-resolved');
      c.querySelector('.chat-ctx-compact-btn')?.remove();
      if (hint) { const h = c.querySelector('.chat-ctx-full-hint'); if (h) h.textContent = hint; }
      n++;
    }
    return n;
  }

  /** THE guidance sentence: what the card says when there is no compaction to
   *  report. Named so the "is a compaction in flight?" decision has ONE answer
   *  to fall back to, in both readers below. */
  compactFallbackHint() {
    return t('Compacting a large conversation takes 1–2 minutes — do not press Stop. If it answers “Conversation too long”, rewind a few messages in terminal mode (Esc Esc) and compact again.');
  }

  /** Is a compaction RUNNING right now? A `compact_end` is deliberately KEPT
   *  (setCompactStage) so a card that WATCHED the compaction does not revert to
   *  "this takes 1–2 minutes" the instant it succeeded — but that stage belongs
   *  to THAT compaction, not to the view forever. Nothing else ever cleared it,
   *  so before this predicate the first compaction of a view (including the
   *  AUTO one, which no user action precedes) permanently replaced the guidance
   *  every later card exists to give. */
  compactInFlight() {
    const s = this._compactStage;
    return !!(s && s.event && s.event !== 'compact_end');
  }

  /** THE sentence under the "Compact now" button. Before 2026-09 this was a
   *  hardcoded apology — the only thing we could say, because the CLI's
   *  compaction was a black box. The `system/status` lane opened it (§2.11), so
   *  the apology is now the FALLBACK: shown only while no stage record has
   *  arrived (an old CLI, or the seconds before the first one). Once one has,
   *  the card states the real stage — and, at the end, the real OUTCOME: the
   *  wire carries `compact_result` ("success") / `compact_error`, and a card
   *  that reverted to the apology after a successful compaction would be
   *  telling the user to keep waiting for something that already finished.
   *
   *  "ENDED" IS NOT "SUCCEEDED". A `compact_end` with NO outcome field is a
   *  real wire shape, not a theoretical one: a PreCompact hook that BLOCKS the
   *  compaction makes the CLI emit a bare `sdk_status status:null` with no
   *  metadata (2.1.257 `if(ye.blockedBy) … onCompactEvent({type:"sdk_status",
   *  status:null})`), and the retained `compact_progress` lane hardcodes
   *  result:null on every frame. Nothing was compacted in either case — only
   *  the CLI's own "success" may be reported as one. */
  compactHintText() {
    const s = this._compactStage;
    if (!s) return this.compactFallbackHint();
    if (s.event === 'hooks_start') return t('Compacting: running {hook} hooks…', { hook: String(s.hookType || 'hook').replace(/_/g, ' ') });
    if (s.event === 'compact_start') return s.hint ? t('Compacting: {hint}', { hint: s.hint }) : t('Compacting the conversation…');
    if (s.error) return t('Compaction failed: {error}', { error: String(s.error).slice(0, 160) });
    if (s.result && s.result !== 'success') return t('Compaction ended: {result}', { result: String(s.result).slice(0, 60) });
    if (s.result === 'success') return t('Compaction finished.');
    return t('Compaction ended.');
  }

  /** "Prompt is too long" guidance card (2.365.0): the context window is full
   *  and EVERY later send fails the same way until the conversation is
   *  compacted — say so and offer the action. View-only windows (no live
   *  input) get the explanation without the button.
   *
   *  A NEW card opens on the guidance unless a compaction is actually running:
   *  the held terminal stage describes a compaction that is over, and this card
   *  is about the context being full AGAIN. `setCompactStage` still rewrites
   *  every hint on screen, so a card built here does join the NEXT compaction. */
  appendContextFullCard(text) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system';
    el.innerHTML = `<div class="chat-system chat-ctx-full">`
      + `<div class="chat-ctx-full-title">${escHtml(text)}</div>`
      + `<div class="chat-ctx-full-help">${escHtml(t('The conversation no longer fits the model’s context window — every new message will fail the same way until it is compacted.'))}</div>`
      + `<div class="chat-ctx-full-actions"><button class="chat-ctx-compact-btn">${escHtml(t('Compact now'))}</button>`
      + `<span class="chat-ctx-full-hint">${escHtml(this.compactInFlight() ? this.compactHintText() : this.compactFallbackHint())}</span></div>`
      + `</div>`;
    const btn = el.querySelector('.chat-ctx-compact-btn');
    // The button disables itself so the minute-long compaction is not fired
    // twice — but a REFUSED send (a queued-message edit owns the input,
    // round-5) never starts one, and a dead control is the offered action
    // quietly disappearing after its own toast said to try again.
    if (this._onSendText) btn.onclick = () => { btn.disabled = true; if (this._onSendText('/compact') === false) btn.disabled = false; };
    else btn.remove();
    this._messageList.appendChild(el);
    return el;
  }

  /** B-e243 piece one (lane lg-providers, 主开发 r12727 / r12733): THE VENDOR REFUSED THIS CONVERSATION's MODEL for this sign-in with
   *  this CLI (the message marked by src/model-refusal.js from its harness's measured reader) — ONE plain sentence and the two ways out,
   *  each a door the page already draws: «Open Manage agents» (主开发 r13471 B1: a button says what its press does — the door's own name) opens Manage agents at that machine (a paired machine's card on Machines;
   *  this machine's on Accounts — where the CLI's own Update door is; nothing brings that row into view, and the words promise no more)
   *  and «Choose a model» opens the conversation's own model picker. The raw words sit under «Details», never alone. Nothing is
   *  started from here: no retry, no model chosen for the person. The sentence says what the vendor answered — never that it gates a
   *  model by the CLI's version.
   *  ITS OWN CLASSES (主开发 r12808 F2): never the context-full card's — a later compaction's resolver (resolveContextFullCards) dims
   *  and strikes every .chat-ctx-full; a refusal no compaction answers stays as said. */
  appendModelRefusedCard(text, refusal = null) {
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg-system';
    let hostId = null;
    try { const c = this._getSessionCtx ? this._getSessionCtx() : null; hostId = c && c.host ? String(c.host) : null; } catch { hostId = null; }
    const app = this.app;
    // the machine by the name the page shows — App's own accessor (r12743: the page's classes talk through App), its names loaded below
    const machineOf = () => { if (!hostId) return t('this machine'); try { return app && typeof app.hostName === 'function' ? String(app.hostName(hostId) || hostId) : hostId; } catch { return hostId; } };
    const model = refusal && typeof refusal.model === 'string' && refusal.model ? refusal.model : null;
    const sayFor = (machine) => (model
      ? t('On {machine}, the vendor answered that the model {model} is not available to this sign-in with this CLI.', { machine, model })
      : t('On {machine}, the vendor answered that the model it was asked for is not available to this sign-in with this CLI.', { machine }));
    // 主开发 r13471 B2: the help line follows the title's machine (this machine, or the paired machine by its name), said again when
    // the page's machine names load
    const helpFor = (machine) => (hostId ? t('Update the CLI on {machine}, or choose a model this sign-in lists.', { machine }) : t('Update the CLI on this machine, or choose a model this sign-in lists.'));
    const updTitleFor = (machine) => (hostId ? t('Opens Manage agents for {machine}: its CLI and the update of it are there', { machine }) : t('Opens Manage agents — this machine’s CLI and its Update door are there'));
    const said = sayFor(machineOf());
    el.innerHTML = `<div class="chat-system chat-model-refused">`
      + `<div class="chat-refused-title">${escHtml(said)}</div>`
      + `<div class="chat-refused-help">${escHtml(helpFor(machineOf()))}</div>`
      + `<div class="chat-refused-actions"><button class="chat-refused-btn chat-refused-update">${escHtml(t('Open Manage agents'))}</button>`
      + `<button class="chat-refused-btn chat-refused-model">${escHtml(t('Choose a model'))}</button></div>`
      + techFoldHtml([String(text || '')], { summary: 'details', mono: true, className: 'chat-refused-raw' })   // the vendor's words as they came, escaped — never alone
      + `</div>`;
    const upd = el.querySelector('.chat-refused-update');
    upd.title = updTitleFor(machineOf());
    if (hostId && app && typeof app._ensureHostNames === 'function') {   // App's names may not be loaded yet: said again once they are
      Promise.resolve(app._ensureHostNames()).then(() => { const m = machineOf(); el.querySelector('.chat-refused-title').textContent = sayFor(m); el.querySelector('.chat-refused-help').textContent = helpFor(m); upd.title = updTitleFor(m); }).catch(() => { /* the id stays: true, if plain */ });
    }
    if (app && (typeof app._showAgentsFor === 'function' || typeof app._showAgentsDialog === 'function')) {
      upd.onclick = () => { try { if (typeof app._showAgentsFor === 'function') app._showAgentsFor(hostId); else app._showAgentsDialog(); } catch { /* the dialog says its own failure */ } };
    } else upd.remove();
    const pick = el.querySelector('.chat-refused-model');
    // r12743 (NO SILENT PRESS): the opener answers false where no model chip stands (a stopped conversation's history, a view with no
    // bar) — the press that opened nothing says so, in one plain line, once
    if (this._onOpenModelPicker) {
      pick.onclick = () => {
        let opened = false;
        try { opened = this._onOpenModelPicker() === true; } catch { opened = false; }
        if (opened || el.querySelector('.chat-refused-nopicker')) return;
        const line = document.createElement('div'); line.className = 'chat-refused-help chat-refused-nopicker';
        line.textContent = t('There is no model picker in this window — nothing opened.');
        pick.parentElement.after(line);
      };
    } else pick.remove();
    this._messageList.appendChild(el);
    return el;
  }

  // ── Code block helpers (delegated to highlight.js) ──

  renderCodeBlock(code, filePath) { return renderCodeBlock(code, filePath); }
  rehighlightCodeBlock(blockEl, langId) { rehighlightCodeBlock(blockEl, langId); }

  // ── Linkification helpers ──

  /** Make a file path clickable (click=copy, ctrl+click=open) */
  clickablePath(fp, label = null) {
    return `<span class="chat-link chat-link-path" data-path="${escHtml(fp)}" title="${t('Click to copy, Ctrl+Click to open')}">${escHtml(label || fp)}</span>`;
  }

  /**
   * A `file:` href → the path it names, BEFORE the sanitizer (lane agy-links-file-url, 2026-10-21 — the owner, in an
   * Antigravity conversation: «文件链接怎么都点不了»). Antigravity writes `[SKILL.md](file:///…)`; DOMPurify's URI rule
   * drops every file: href, so the link reached the chat as a bare `<a>` no click handler reads. The path rides the
   * href as a path (a `%` written `%25` — _pathAnchor decodes once), the sanitizer still sees the whole output, and
   * _pathAnchor makes the anchor a path span: no file: href ever reaches the DOM. A URL naming no path _pathAnchor takes
   * (none, or the bare root `file:///`) is left as written — dropped, as before. Only real tags: inside code, marked
   * writes `&lt;a` / `&quot;`.
   */
  _fileHrefs(html) {
    return this._schemeHrefs(html.replace(/(<a\b[^>]*?\shref\s*=\s*)(?:"(file:[^"]*)"|'(file:[^']*)')/gi, (m, pre, dq, sq) => {
      const fp = fileUrlPath(unescHtml(dq ?? sq));
      const carried = fp && fp.replace(/%/g, '%25');
      return carried && hrefPath(carried) ? `${pre}"${escHtml(carried)}"` : m;
    }));
  }
  /** THE PRE-SANITIZE REWRITE (lane setting-doors pick 1; every target of the scheme since lane login-request-card piece 1): an href
   *  the sanitizer would drop that IS a link of the scheme (src/internal-link.js hrefTarget — a setting only when its key is a row,
   *  isSettingKey exactly; a conversation / desktop by its shape; a value part never matches) is carried as the target's fragment mark
   *  the sanitizer keeps (the conversation:// precedent, subagent-card.js); _schemeAnchors decides after linkify. Anything else is left
   *  as written — dropped, as before. The mark is inert: with the option off it is its label. */
  _schemeHrefs(html) {
    if (!/vibespace:\/\//i.test(html)) return html;   // the scheme is case-blind in an href (a URL's scheme); the reference is not
    return html.replace(VS_HREF_RE, (m, pre, dq, sq) => { const tg = hrefTarget(dq ?? sq, isSettingKey); return tg ? `${pre}"${markOf(tg.kind, tg.ref)}"` : m; });
  }
  /** THE AFTER-PASS — the sanitized, linkified HTML: each `<a href="<mark>">` of the scheme (the exact tag) and each bare placeholder.
   *  The renderer's option OFF ⇒ its label, words — never a door; ON ⇒ a known setting is the setting span, a conversation / desktop
   *  is THE drawing (internal-link-door vsLinkHtml: the icon, the real name, or the unknown chip that cannot be pressed). */
  _schemeAnchors(html, { vsLinks = false } = {}) {
    if (html.indexOf('#vs-') >= 0) html = html.replace(VS_ANCHOR_RE, (m, href, inner) => {
      if (!vsLinks) return inner;   // the option off: the mark is its label
      const tg = targetOfMark(href);
      if (!tg) return m;
      if (tg.kind === 'setting') return isSettingKey(tg.ref) ? this._settingSpan(tg.ref, inner) : m;
      return this._vsSpan(tg.kind, tg.ref, inner);
    });
    if (html.indexOf('chat-link-vs') >= 0) html = html.replace(VS_BARE_RE, (m, kind, ref, text) => this._vsSpan(kind, unescHtml(ref), text));
    return html;
  }
  /** THE conversation / desktop span in chat (lane login-request-card piece 1): `.chat-link.chat-vs-link` + data-vs-kind / data-vs-ref
   *  — a press GOES (setupLinkHandler → the page's door: the stated exception to copy-on-click, like the subagent link); right-click or
   *  long-press offers Go · Copy link. */
  _vsSpan(kind, ref, innerHtml) {
    return vsLinkHtml(kind, ref, innerHtml, { cls: 'chat-link chat-vs-link', attrs: ` data-vs-kind="${escHtml(kind)}" data-vs-ref="${escHtml(ref)}"` });
  }
  /** THE setting span (lane setting-doors pick 1): `.chat-link.chat-setting-link` + data-setting — no href, no value; a click
   *  opens Settings on the row (setupLinkHandler → app.openSettingAt), never the copy / open menu (card-doors chatLinkOf). */
  _settingSpan(key, innerHtml) {
    return `<span class="chat-link chat-setting-link" data-setting="${escHtml(key)}" title="${escHtml(t('Open in Settings'))}">${innerHtml}</span>`;
  }

  /**
   * An anchor whose href names a local path — `<a href="/home/…">`, a file: URL (_fileHrefs) — IS a path: the span a
   * bare path becomes, its label the link's text, the path percent-decoded (marked encodes every non-ASCII character of
   * an href). A `/p/<id>` page anchor and every other href stay as written.
   */
  /** lane mask-value-shape: a link a belt masked inside (`«redacted»` / `[vault:<entry>]` in its words or its href) — its
   *  inner HTML (already sanitized / escaped) as WORDS + the note; never an <a> to a mangled target. */
  _maskedWords(innerHtml, mask) {
    // r3 (I): the note is a `chat-link…` span (every later pass skips one whole — an entry name holding a path / URL is never linkified),
    // and the entry names read out of HTML text are un-escaped once before THE escape (never `&amp;lt;`)
    const m = mask && Array.isArray(mask.vault) && mask.vault.length ? { ...mask, vault: mask.vault.map((v) => unescHtml(v)) } : mask;
    return `<span class="chat-link-masked">${innerHtml}</span> <span class="chat-link-note masked-link-note">${escHtml(maskedLinkNote({ mask: m }, t))}</span>`;   // `chat-link-masked`: the later passes skip it whole (_linkifyBareText), the click handler never sees a .chat-link
  }
  /** A masked TOKEN (r3 D): the words to cleanPath's bound (a vault mark's closing `]` kept inside) + the note, then the rest as it was. */
  _maskedToken(raw, mask) {
    // r4 (M4): the tail shed by a backward character walk (a vault mark's closing `]` stays) — linear, never cleanPath over the run
    let floor = 0; const k = raw.lastIndexOf('[vault:'); if (k >= 0) { const c = raw.indexOf(']', k); if (c >= 0) floor = c + 1; }
    floor = Math.max(floor, fwFloor(raw));   // r5 (M1): a balanced full-width pair's closer is the token's own
    let end = raw.length; while (end > floor && isTrailing(raw[end - 1]) && !URL_LETTER_RE.test(raw[end - 1])) end--;   // r8 (a): a letter stays
    return this._maskedWords(raw.slice(0, end), mask) + raw.slice(end);
  }
  /** r5 (M1): an unmasked URL run's end once its trailing punctuation is shed — cleanPath's set, by a backward walk (linear), a balanced
   *  full-width pair's closer kept (`…/wiki/東京（都）`; cleanPath sheds every trailing CJK mark). */
  _urlEnd(raw) {
    const floor = fwFloor(raw);
    let end = raw.length; while (end > floor && isTrailing(raw[end - 1]) && !URL_LETTER_RE.test(raw[end - 1])) end--;   // r8 (a): a letter (々 〆 〇) stays
    return end;
  }
  /** An <a>…</a> whose HREF holds a belt's mark → its words + the note; else null (the anchor's own rules run). */
  _maskedAnchor(a, md) {
    // THE EXACT-TAG LAW (2026-11-15): the open tag the tree writes — href, marked's optional title, the hook's target + rel — each value a
    // QUOTED run (a raw `>` inside a value is accounted for, never ends the tag); any other open tag stays the sanitizer's own anchor
    const open = SANITIZED_ANCHOR_OPEN_RE.exec(a);
    if (!open) return null;
    const href = [open[0], open[1]], inner = a.slice(open[0].length, -4);
    // r2 (m3, m6): the HREF alone is judged — raw and decoded once (marked leaves a vault mark's colon raw); the label is words
    const raw = href ? href[1].replace(/&amp;/g, '&') : '';
    let dec = raw; try { dec = decodeURIComponent(raw); } catch { /* the raw href */ }
    // r4 (M3): an AUTOLINK (its words are its href) that runs on across a CJK punctuation mark is re-read token by token — the text road's
    // own grammar (a clean URL stays a link, a masked one is words + the note, the prose between is words); a titled link keeps its rules
    // r5 (M1): an autolink whose CJK marks all sit inside BALANCED full-width pairs is ONE token — marked's own anchor stays (the base's).
    // r6 (m6): one that runs on across an UNPAIRED CJK mark is cut THERE, and each URL before a cut keeps MARKED's anchor — never the text
    // road's run (it stops at an ASCII `)` / `'`: r5 linked `…/Foo_(bar)，然后` as `…/Foo_(bar`). An http(s) autolink only (the URL run's own scheme)
    if (/^https?:/i.test(inner) && CJK_STOP_RE.test(inner) && unescHtml(inner) === dec) { const cut = this._cjkAutolink(inner, md); if (cut !== null) return cut; }
    const mask = linkMask(raw) || linkMask(dec);
    return mask ? this._maskedWords(inner, mask) : null;
  }

  /** r6 (m6): an autolink's words (escaped) cut at each STOP (r7: foryou-links URL_STOP — CJK sentence punctuation, an unpaired full-width
   *  bracket; a trailing dash / curly quote / ellipsis shed) → null when there is none (ONE token: the caller keeps
   *  marked's anchor), else its HTML — each URL run before a cut re-autolinked by MARKED (ONE parseInline over the runs, U+2029 between
   *  them: a blank to marked's url rule, never inside an autolink), a run a belt masked inside = its words + the note, the prose between
   *  the runs words. Linear: each character is read by one sticky run or one scheme search. `reader`: the one that drew the message (a typed one's words
   *  stay as typed here too) */
  _cjkAutolink(words, reader = marked) {
    const runs = [], gaps = []; let at = 0;
    for (;;) {
      CJK_CUT_AT.lastIndex = at; CJK_CUT_AT.exec(words); const cut = CJK_CUT_AT.lastIndex;
      let end = cut; while (end > at && TRAIL_ONLY_RE.test(words[end - 1]) && !URL_LETTER_RE.test(words[end - 1])) end--;   // r8 (a): never a letter   // r7 (M8): a non-stop mark at the END is shed, never cut inside
      if (!runs.length && end >= words.length) return null;
      runs.push(words.slice(at, end));
      SCHEME_AT.lastIndex = cut; const n = SCHEME_AT.exec(words), next = n ? n.index : words.length;
      gaps.push(words.slice(end, next));
      if (!n) break;
      at = next;
    }
    const masks = runs.map((r) => linkMask(unescHtml(r)));
    const plain = runs.filter((r, i) => !masks[i]).map((r) => unescHtml(r));
    const md = plain.length ? sanitizeHtml(reader.parseInline(plain.join('\u2029'))).split('\u2029') : [];   // sanitized as renderMarkdown's own parse (U+2029 is text to it)
    if (md.length !== plain.length) return null;   // marked read the runs otherwise: keep its anchor whole (never a guess)
    const drawn = (h) => (/<a\b/i.test(h) ? h.replace(/<a\b[\s\S]*?<\/a>/gi, (a) => this._pathAnchor(a)) : this.linkifyUrls(h));   // …with no link in it: the message's sum is spent, and an address is one all the same (row B-45c9)
    let k = 0;
    return runs.map((r, i) => (masks[i] ? this._maskedToken(r, masks[i]) : drawn(md[k++])) + gaps[i]).join('');
  }
  _pathAnchor(a) {
    const m = /^<a\b([^>]*)>([\s\S]*)<\/a>$/i.exec(a);
    const href = m && /\shref="([^"]*)"/i.exec(m[1]);
    const raw = href ? unescHtml(href[1]) : '';
    const fp = raw && !/^\/p\/pg[a-z0-9]{10}\b/.test(raw) ? hrefPath(raw) : null;
    return fp ? this.clickablePath(fp, unescHtml(m[2].replace(/<[^>]*>/g, '')).trim()) : a;
  }

  /** Strip trailing punctuation from matched paths/URLs */
  cleanPath(p) { return sharedCleanPath(p); }

  /**
   * Linkify URLs in a text segment. Input is ALWAYS already HTML-escaped in both
   * call paths (marked output for markdown; escHtml'd plain text for linkifyText),
   * so `&` appears as `&amp;`. We match `&amp;` as part of the URL and never
   * re-escape: the old esc=true branch re-ran escHtml on the matched URL and
   * produced `&amp;amp;`, corrupting copied multi-param URLs (e.g. OAuth links —
   * every `&` came back as `&amp;`). (issue #16)
   */
  linkifyUrls(text) {
    // lane mask-value-shape: THE URL run (URL_RUN_RE — r4: a CJK punctuation mark ends it, a whole vault mark rides inside it)
    return text.replace(URL_RUN_RE, (raw) => {
      const mask = linkMask(raw);   // lane mask-value-shape: a belt masked inside it — its words (already escaped) + the note, never a link
      if (mask) return this._maskedToken(raw, mask);
      const url = raw.slice(0, this._urlEnd(raw));   // r5 (M1): cleanPath's trailing set, a balanced full-width pair kept
      const after = raw.slice(url.length);
      return `<span class="chat-link" data-href="${url}" title="${t('Click to copy, Ctrl+Click to open')}">${url}</span>${after}`;
    });
  }

  /**
   * Run `fn` over the bare TEXT of `html`: never inside a tag, never inside a
   * `.chat-link` span an earlier pass made (B-2dbc). The path rule matches the
   * text of a `/p/<id>` page span and the `//host/…` of a URL span; wrapping
   * it again put a path span INSIDE the link, the click handler's
   * closest('.chat-link') found that inner span, and a page link copied its
   * bare path (Cmd+click: "Not found"). Our link spans hold text only, so one
   * alternation skips each whole.
   */
  _linkifyBareText(html, fn) {
    return html.replace(/(<span class="chat-link[^"]*"[^>]*>[^<]*<\/span>)|(<[^>]*>)|([^<]+)/g, (m, link, tag, txt) => (link || tag || !txt) ? m : fn(txt));
  }

  /**
   * Linkify file paths in HTML that may contain tags (from prior URL / page linkification).
   * Skips tags and the link spans already made (_linkifyBareText). esc controls escHtml on output.
   */
  linkifyPathsTagSafe(html, esc) {
    const e = esc ? escHtml : s => s;
    const pathRe = sharedPathRe(); // src/path-linkify.js — the ONE definition of where a path ends
    // lane mask-value-shape r2 (m4): a PATH a belt masked inside (`/home/u/[vault:…]/r.md`, `…/«redacted»/…`) is words + the
    // note — its blank-free run wrapped first (`chat-link-masked`), so the path pass below skips it whole
    // r4 (M4): a text with no mark word holds no masked path (maskedLink's own gate) — the scan is skipped, the base's cost kept
    html = this._linkifyBareText(html, (txt) => !MARK_WORD_RE.test(txt) ? txt : txt.replace(MASKED_PATH_RE, (run) => { const mask = pathMask(run); return mask ? this._maskedToken(run, mask) : run; }));
    return this._linkifyBareText(html, (txt) => txt.replace(pathRe, (raw) => {
      const fp = this.cleanPath(raw);
      const after = raw.slice(fp.length);
      if (fp.length < 4) return raw;
      return `<span class="chat-link chat-link-path" data-path="${e(fp)}" title="${t('Click to copy, Ctrl+Click to open')}">${e(fp)}</span>${e(after)}`;
    }));
  }

  /**
   * `/p/<id>` — a page published on THIS instance — becomes a real link
   * against the origin the viewer is actually using (2.366.1). The server
   * cannot know that address (reverse proxy, tunnel, a different hostname),
   * so agents are told to write the PATH and the browser resolves it; a
   * server-side guess produced a link that only resolved on the server
   * itself (owner: "你怎么知道我用啥地址能访问你？"). Runs BEFORE the file-path
   * linkifier, which skips the span it makes; it skips a URL's span and tags
   * itself (`https://x/a-/p/pg…` once rewrote the URL's data-href) — B-2dbc.
   */
  linkifyPagePaths(text) {
    return this._linkifyBareText(text, (txt) => txt.replace(/(?<![="'\w/])(\/p\/pg[a-z0-9]{10})(\/raw)?\b/g, (m, p) =>
      `<span class="chat-link" data-href="${absUrl(p)}" title="${t('Click to copy, Ctrl+Click to open')}">${p}</span>`));
  }

  /**
   * A bare `file:` URL in text (Antigravity's tool output: «the full output in a file at file:///…») is ONE path span,
   * the URL as written its label. Before, the path rule linked its `///…` tail. Runs before the path pass, which skips
   * the span it makes. The text is escaped: a bracket or a quote ends it in that form too. An apostrophe in a tool's output (escaped, `&#39;`)
   * belongs to a name before a letter (`Bob's`) or a slash; not before the slash of a tag's end, nor before a letter of a script written without blanks
   * (`'file:///a.txt'里`). In a message, an agent's or a person's, it is raw: it ends the address («see file:///srv/report.md's second part»).
   */
  linkifyFileUrls(text) {
    return this._linkifyBareText(text, (txt) => txt.replace(FILE_URL_RE, (raw) => {
      const fmask = linkMask(raw); if (fmask) return this._maskedToken(raw, fmask);   // r3 (I): a file: URL a belt masked inside is words + the note
      const url = this.cleanPath(raw);
      const fp = fileUrlPath(unescHtml(url));
      return fp ? `<span class="chat-link chat-link-path" data-path="${escHtml(fp)}" title="${t('Click to copy, Ctrl+Click to open')}">${url}</span>${raw.slice(url.length)}` : raw;
    }));
  }

  /**
   * THE BARE PASS (lane setting-doors pick 1; every target since lane login-request-card piece 1): a door of the scheme in text
   * (src/internal-link.js splitLinks — trailing punctuation shed; a setting only when the key is a row, the longest known key wins; a
   * conversation / desktop by its shape) is ONE span — a setting's span, or a conversation / desktop PLACEHOLDER the after-pass draws;
   * every other run of the scheme is WORDS — claimed whole (`chat-link-words`: every later pass skips it, the click handler never sees
   * a .chat-link), so the path pass — whose rule linked its `//…` tail — never makes half a link of it. The renderer's option OFF ⇒
   * every run is words. Skips a link span an earlier pass made (a URL's).
   */
  linkifySchemeLinks(text, { vsLinks = false } = {}) {
    if (!hasVsScheme(text)) return text;   // l1: the scheme in any case
    const html = !vsLinks ? text : this._linkifyBareText(text, (txt) => splitLinks(txt, isSettingKey).map((g) => (!g.kind ? g.text
      : g.kind === 'setting' ? this._settingSpan(g.ref, g.text)
        : `<span class="chat-link-vs" data-vs-kind="${g.kind}" data-vs-ref="${escHtml(g.ref)}">${g.text}</span>`)).join(''));
    return this._linkifyBareText(html, (txt) => txt.replace(vsRunRe(), (run) => {   // l1: EVERY run that is no door — glued to a word or a path too — so the path pass never links its tail
      let end = run.length; const floor = vsRunFloor(run); while (end > floor && isTrailing(run[end - 1])) end--;
      return `<span class="chat-link-words">${run.slice(0, end)}</span>${run.slice(end)}`;
    }));
  }

  /** Combined URL + path linkification on a text segment. */
  linkifySegment(text, esc, opts = {}) {   // opts.vsLinks — renderMarkdown's option (off: a run of the scheme is words)
    return this.linkifyPathsTagSafe(this.linkifySchemeLinks(this.linkifyPagePaths(this.linkifyFileUrls(this.linkifyUrls(text))), opts), esc);
  }

  /**
   * Auto-detect URLs and file paths in rendered HTML, make them interactive.
   * Click = copy, Ctrl+Click = open.
   */
  linkify(html, opts = {}) {
    return html.replace(/(<a[\s>][\s\S]*?<\/a>)|(<code[\s>][\s\S]*?<\/code>)|(<[^>]*>)|([^<]+)/gi, (match, anchor, code, tag, text) => {
      if (anchor) { const masked = this._maskedAnchor(match, opts.md); if (masked) return masked; } // lane mask-value-shape: a link a belt masked inside is words + the note
      if (anchor) return this._pathAnchor(match); // a path anchor is a path span; any other <a>...</a> untouched
      if (code) {
        // Linkify paths/URLs inside <code> blocks while preserving the <code> wrapper
        return code.replace(/^(<code[^>]*>)([\s\S]*?)(<\/code>)$/i, (_, open, inner, close) => {
          const linked = this.linkifySegment(inner, true, opts);
          if (linked === inner) {
            // No absolute match — but a code span that IS a relative path or
            // bare filename (`B2BTasks/x/final/`, `SCRIPTS.md`, `generate.py`)
            // is how agents actually reference files (real transcripts, where
            // none of it linkified). Make it clickable and resolve against the
            // session cwd at CLICK time (existence-probed, no render-time IO).
            const txt = inner.trim().replace(/&amp;/g, '&');
            if (linkMask(txt)) { const cm = pathMask(txt); return open + (cm ? this._maskedWords(inner, cm) : inner) + close; }   // r3 (I, E): a masked relative path is words + the note; a bare mark is words
            if (looksRelPath(txt)) { // src/path-linkify.js — THE relative rule (the For-you links read it too)
              return open + `<span class="chat-link chat-link-path chat-link-rel" data-rel="${escHtml(txt)}" title="${t('Click to copy, Ctrl+Click to locate & open')}">${inner}</span>` + close;
            }
          }
          return open + linked + close;
        });
      }
      if (tag) return tag;
      if (!text) return match;
      return this.linkifySegment(text, true, opts);
    });
  }

  /** Linkify plain text (for tool output, user messages that don't go through markdown) */
  linkifyText(text, opts = {}) {   // a tool's words: never given the option (lane setting-doors cure); given it, the scheme's after-pass draws (one drawing)
    const html = this.linkifySegment(escHtml(text), false, opts);
    return opts && opts.vsLinks ? this._schemeAnchors(html, opts) : html;
  }

  // Resolve a clicked link into {url, fp, rel}. A local filesystem path — our
  // data-path OR a markdown `<a href="/home/…">` — is classified as fp so it
  // opens in the file viewer and never window.open()s (which would resolve it
  // to http://<host>/home/…). Shared by the click + contextmenu handlers.
  _linkTargets(link) {
    const rel = link.dataset.rel;
    let fp = link.dataset.path;
    let url = link.dataset.href || link.getAttribute('href');
    if (!fp && !rel && url && /^(\/[^/]|~\/)/.test(url) && !/^(https?|ftp|blob|data|about|mailto):/i.test(url)) {
      fp = url; url = null;
    }
    return { url, fp, rel };
  }

  /** Set up delegated click handler on message list for links/paths */
  setupLinkHandler() {
    const isTouch = this.app?.isTouch || this.app?.isMobile;
    const opensOf = (el) => (el.closest(`.${CLEARED_LINE_CLASS}`) ? { opens: { name: el.textContent, ...this._sessionCtx() } } : {});   // row B-8656: the line of a cleared chat, pressed or by the menu's «Go»
    this._messageList.addEventListener('click', (e) => {
      // Our .chat-link spans and the markdown's bare <a> tags (chatLinkOf). A card's door (a classed anchor: the Outbox
      // card's ⤓ / file name, a file card's link) does its own act (lane card-door-in-chat — the owner's ⤓ said
      // «已复制！»); a conversation:// link is ChatView's (lane agy-subagent-cards)
      const setting = settingLinkOf(e.target);   // lane setting-doors pick 1: a link to one setting OPENS it (a click, a tap) — no copy, no menu
      if (setting) { e.preventDefault(); e.stopPropagation(); this._openSettingLink(setting.dataset.setting); return; }
      const vs = vsLinkOf(e.target);   // lane login-request-card piece 1: a link to a conversation / desktop GOES (the page's door) — it only navigates
      if (vs) { e.preventDefault(); e.stopPropagation(); const plan = pressInternalLink(vs.dataset.vsKind, vs.dataset.vsRef, { x: e.clientX, y: e.clientY, el: vs, ...opensOf(vs) }); this._linkOp(vs.dataset.vsKind, plan ? `press:${plan}` : 'press', vs.dataset.vsRef); return; }
      const link = chatLinkOf(e.target);
      if (!link) return;
      e.preventDefault();
      e.stopPropagation();
      const { url, fp, rel } = this._linkTargets(link);
      if (!rel && pressOwnCard(url || fp, { x: e.clientX, y: e.clientY, el: link })) { this._linkOp('url', 'opened', url || fp, this._sessionCtx().host); return; }   // r12613 B (主开发 r12617): THIS hub's own card address is an inside link — a plain press and a phone's tap open its item, before the copy road and the tap's menu (the menus keep Copy URL)
      const kind = rel ? 'rel' : fp && !ownCardHere(fp) ? 'path' : 'url';   // r12702 (s2): the tap road too — this hub's card as a bare path is an ADDRESS in the row (no item id), as the menu's
      const open = () => rel ? this._openRelTarget(link, rel, { pressed: true }) : this._openLinkTarget(link, url, fp, { pressed: true });   // B-23e5 (a): a press — Ctrl+click, the touch menu's Open
      const copy = () => copyText(fp || rel || url).then(() => { this.flashLink(link, t('Copied!')); this._linkOp(kind, 'copied', fp || rel || url); });
      if (isTouch) {
        // No Ctrl/hover on touch — tap shows both actions (copy used to be impossible)
        this._linkOp(kind, 'menu', fp || rel || url);
        showContextMenu(e.clientX, e.clientY, [
          { label: (fp || rel) ? t('Open') : t('Open link'), action: open },
          { label: (fp || rel) ? t('Copy path') : t('Copy URL'), action: copy },
        ]);
      } else if (e.ctrlKey || e.metaKey) {
        open();
      } else {
        copy();
      }
    });
    // Right-click / long-press on a link: same Open/Copy menu (desktop native
    // menu has no useful actions for .chat-link spans)
    this._messageList.addEventListener('contextmenu', (e) => {
      // lane login-request-card piece 1: a link of the scheme (a conversation, a desktop, a setting) — «Go» · «Copy link»
      const vsl = vsLinkOf(e.target), setl = !vsl && settingLinkOf(e.target);
      if (vsl || setl) {
        e.preventDefault(); e.stopPropagation();
        const el = vsl || setl, kind = vsl ? vsl.dataset.vsKind : 'setting', ref = vsl ? vsl.dataset.vsRef : setl.dataset.setting;
        internalLinkMenu(kind, ref, { x: e.clientX, y: e.clientY, ...opensOf(el) }, (w) => this.flashLink(el, w));
        return;
      }
      const link = chatLinkOf(e.target);   // a card's door keeps the browser's own menu (Save link as…)
      if (!link) return;
      e.preventDefault();
      e.stopPropagation();
      const { url, fp, rel } = this._linkTargets(link);
      const kind = rel ? 'rel' : fp && !ownCardHere(fp) ? 'path' : 'url';   // r12652 (1): this hub's card written as a bare path is an ADDRESS here — its row keeps no item id
      this._linkOp(kind, 'menu', fp || rel || url);
      showContextMenu(e.clientX, e.clientY, [
        { label: (fp || rel) ? t('Open') : t('Open link'), action: () => rel ? this._openRelTarget(link, rel, { pressed: true }) : this._openLinkTarget(link, url, fp, { pressed: true }) },   // B-23e5 (a): the menu's Open, pressed
        { label: (fp || rel) ? t('Copy path') : t('Copy URL'), action: () => copyText(fp || rel || url).then(() => { this.flashLink(link, t('Copied!')); this._linkOp(kind, 'copied', fp || rel || url); }) },
      ]);
    });
  }

  /** lane setting-doors pick 1: THE door of a link to one setting — app.openSettingAt (Settings on that row); it opens, never writes. */
  _openSettingLink(key) {
    this.app?.openSettingAt?.(key);
    this._linkOp('setting', 'opened', key);
  }

  /** Resolve a RELATIVE path / bare filename against the session cwd and open
   * it. Agents reference files relative to ambiguous roots (real case: cwd
   * .../B2BTasks with the reply saying `B2BTasks/x/final/`), so we probe, in
   * order: cwd/rel → overlap-merge (rel's first segment matches a trailing cwd
   * segment) → cwd-parent/rel; first existing wins. Host-aware for remote
   * sessions. Probing happens only on an explicit open click. */
  async _openRelTarget(link, rel, { pressed = false } = {}) {
    let spend = !!pressed, refused = null;   // B-23e5 (a): a press is SPENT on the first candidate the storage refuses (503) — the rest go unmarked
    const { cwd, host } = this._sessionCtx();
    const cands = relCandidates(rel, cwd); // src/path-linkify.js — the For-you links probe the same candidates
    const seen = new Set();
    let asked = 0, threw = 0;
    for (const c of cands) {
      if (!c || seen.has(c)) continue;
      seen.add(c);
      asked++;
      try {
        const r = await fetch(`/api/file/info?path=${encodeURIComponent(c)}${host ? '&host=' + encodeURIComponent(host) : ''}`, spend ? { headers: ATTENDED_HEADERS } : undefined);
        if (r.status === 503) spend = false;
        const info = await r.json();
        if (r.status === 503 && !refused) refused = info || {};
        if (info && !info.error) {
          // open on the SESSION's host — a remote session's files live on the
          // remote machine; opening the bare path opened a nonexistent LOCAL
          // path (real report: remote-chat file links did nothing)
          const from = this._sourceWinId();
          if (info.isDirectory) this.app.openFileExplorer(c, { host, from, attended: spend });
          else this.app.openFile(c, c.split('/').pop(), { host, from, attended: spend });
          this._linkOp('rel', info.isDirectory ? 'directory' : 'opened', rel, host);
          return;
        }
      } catch { threw++; }
    }
    // B-23e5 (a): a candidate the STORAGE refused is said as such — never «not found», never a search into the same dead storage
    if (refused) { this._linkMissing(link, { kind: 'rel', target: rel, path: [...seen][0] || rel, host, why: 'error', err: fsErrorText(refused) }); return; }
    // Last resort: bounded server-side search under the cwd — the reply may
    // reference a file that lives deeper (real case: `SCRIPTS.md` actually at
    // cwd/default_voice_examples/SCRIPTS.md). One hit opens; several offer a
    // picker; prefer hits whose tail matches the full relative reference.
    if (cwd && !host) {
      try {
        const norm = rel.replace(/\/+$/, ''); // it was a stale name since the candidates moved to path-linkify.js: this fallback threw, swallowed
        const base = norm.split('/').pop();
        const type = rel.endsWith('/') ? 'd' : 'f';
        const r = await fetch(`/api/file/locate?name=${encodeURIComponent(base)}&root=${encodeURIComponent(cwd)}&type=${type}`);
        const { hits = [] } = await r.json();
        const exact = hits.filter(h => h.endsWith('/' + norm));
        const use = exact.length ? exact : hits;
        const openHit = (h) => { const from = this._sourceWinId(); return type === 'd' ? this.app.openFileExplorer(h, { host, from, attended: spend }) : this.app.openFile(h, h.split('/').pop(), { host, from, attended: spend }); };
        if (use.length === 1) { openHit(use[0]); this._linkOp('rel', type === 'd' ? 'directory' : 'opened', rel, host); return; }
        if (use.length > 1) {
          const rect = link.getBoundingClientRect();
          showContextMenu(rect.left, rect.bottom + 4, use.map(h => ({ label: h, action: () => openHit(h) })));
          this._linkOp('rel', 'menu', rel, host);
          return;
        }
      } catch {}
    }
    this._linkMissing(link, { kind: 'rel', target: rel, path: [...seen][0] || rel, host, why: asked && threw === asked ? 'error' : 'not-found' });
  }

  /** Open a chat link target: file path (with optional :line suffix) in viewer/explorer, URL in new tab */
  _openLinkTarget(link, url, fp, { pressed = false } = {}) {
    if (pressOwnCard(url || fp)) { this._linkOp('url', 'opened', url || fp, this._sessionCtx().host); return; }   // r12613 B: the menus' Open of this hub's own card address — its item in place, never a new tab of the card page (nor the path road)
    // A local filesystem path is NEVER an http target. Markdown links to local
    // files — `[doc](/home/x/y.md)` → `<a href="/home/x/y.md">` — arrive here as
    // `url` (from href), and window.open('/home/…') makes the browser resolve it
    // to http://<host>/home/… (real report: a path opened as an http url).
    // Reclassify absolute/home paths as fp so they open in the file viewer.
    if (!fp && url && /^(\/[^/]|~\/)/.test(url) && !/^(https?|ftp|blob|data|about|mailto):/i.test(url)) {
      fp = url; url = null;
    }
    if (fp) {
      // Parse optional :line, :line:col, or :line-line suffix
      const lineMatch = fp.match(/^(.+?):(\d+)(?:[:\-]\d+)?$/);
      const cleanPath = lineMatch ? lineMatch[1] : fp;
      const lineNum = lineMatch ? parseInt(lineMatch[2], 10) : undefined;
      // Host-aware: a remote session's absolute-path links (and markdown links
      // to local files) must resolve + open on the SESSION's host, not this
      // instance (real report: right-click → Open did nothing in remote chats).
      const { host } = this._sessionCtx();
      // B-23e5 (a): a press's FIRST call carries the mark; refused by the storage it is spent (its words said, no second call)
      return fetch(`/api/file/info?path=${encodeURIComponent(cleanPath)}${host ? '&host=' + encodeURIComponent(host) : ''}`, pressed ? { headers: ATTENDED_HEADERS } : undefined)
        .then(r => r.json())
        .then(info => {
          if (info.error) {
            // ENOENT says "no such file"; anything else (a refused read, an unreachable host) says the server's words — a
            // coded refusal (the mount guard's storage_sync_refused, lane file-preview-mount) in the reader's language
            const missing = /ENOENT|no such file|not found|does not exist/i.test(String(info.error));
            this._linkMissing(link, { kind: 'path', target: fp, path: cleanPath, host, why: missing ? 'not-found' : 'error', err: missing ? '' : fsErrorText(info) });
          } else if (info.isDirectory) {
            this.app.openFileExplorer(cleanPath, { host, from: this._sourceWinId(), attended: pressed });
            this._linkOp('path', 'directory', fp, host);
          } else {
            this.app.openFile(cleanPath, cleanPath.split('/').pop(), { line: lineNum, host, from: this._sourceWinId(), attended: pressed });
            this._linkOp('path', 'opened', fp, host);
          }
        })
        .catch(() => this._linkMissing(link, { kind: 'path', target: fp, path: cleanPath, host, why: 'error' }));
    } else if (url) {
      window.open(url, '_blank');
      this._linkOp('url', 'opened', url, this._sessionCtx().host);
    }
  }

  /** lane path-link-not-found (userW inc-mv1tlrix-eklc, 2026-10-10: four Cmd+clicks on a path link in 30 s, nothing in
   *  any ring): EVERY link open's end is an op-ring row the incident bundle carries — kind (path | rel | url), outcome
   *  (opened | directory | not-found | error | copied | menu), the session's host. Never the path itself (a bundle is
   *  shared with us): its last segment and its length. */
  _linkOp(kind, outcome, target, host) {
    const s = String(target || '');
    try { window.__vsOp?.('link-open', { kind, outcome, host: host || null, base: kind === 'url' ? '' : s.replace(/[\/]+$/, '').split('/').pop().slice(0, 60), len: s.length }); } catch {}
  }

  /** The machine a path was looked for on, in words: this one, or the remote host's name (the sidebar's hosts list). */
  _machineName(host) {
    if (!host) return t('this machine');
    try { return this.app?.sidebar?._hostsData?.hosts?.find((x) => x.id === host)?.name || host; } catch { return host; }
  }

  /** A path link that cannot be opened is SAID where it happened (it was a 1.2 s "Not found" beside the cursor): a toast
   *  with the FULL path, the machine it was looked for on, and a way on — Copy path · Search by name (this machine's
   *  bounded find; the remote door has none) · Open the nearest folder that exists. Its row goes to the op ring. */
  _linkMissing(link, { kind, target, path, host, why, err = '' }) {
    this._linkOp(kind, why, target, host);
    const machine = this._machineName(host);
    const msg = why === 'error'
      ? (err ? t('Could not open {path} on {machine}: {why}', { path, machine, why: err }) : t('Could not ask the server whether {path} exists on {machine}', { path, machine }))
      : t('No such file on {machine}: {path} — the agent may have written it elsewhere or removed it', { machine, path });
    const actions = [{ label: t('Copy path'), run: () => copyText(path).then(() => this.flashLink(link, t('Copied!'))) }];
    if (!host) actions.push({ label: t('Search by name'), run: () => this._searchByName(link, path) });
    actions.push({ label: t('Open the nearest folder'), run: () => this._openNearestFolder(path, host) });
    const el = showToast(msg, { type: why === 'error' ? 'error' : 'warn', duration: 12000, actions });
    el?.classList?.add('global-toast-wide'); // the actions get their own line under the words (three buttons squeezed a phone's path)
    return el;
  }

  /** "Search by name": the basename under the session folder (else home) through the bounded find — one hit opens,
   *  several offer a picker, none is said. */
  async _searchByName(link, p) {
    const { cwd } = this._sessionCtx();
    const name = String(p).replace(/\/+$/, '').split('/').pop();
    const where = cwd || '~';
    const r = await fetchJson(`/api/file/locate?name=${encodeURIComponent(name)}${cwd ? '&root=' + encodeURIComponent(cwd) : ''}&type=f`);
    const hits = (r && Array.isArray(r.hits)) ? r.hits : [];
    const openHit = (h) => this.app.openFile(h, h.split('/').pop(), { from: this._sourceWinId(), attended: true });   // B-23e5 (a): the toast's Search by name, pressed
    if (hits.length === 1) { openHit(hits[0]); return hits; }
    if (hits.length > 1) {
      const rect = link.getBoundingClientRect();
      showContextMenu(rect.left, rect.bottom + 4, hits.map((h) => ({ label: h, action: () => openHit(h) })));
      return hits;
    }
    showToast(r && r.error ? t('Could not search for {name}: {why}', { name, why: r.error }) : t('No file named {name} under {dir}', { name, dir: where }), { type: 'warn', duration: 8000 });
    return hits;
  }

  /** "Open the nearest folder": walk up the path until a folder exists on its machine, open the explorer there. */
  async _openNearestFolder(p, host) {
    const up = (d) => { const x = d.replace(/\/+$/, ''); const i = x.lastIndexOf('/'); return i > 0 ? x.slice(0, i) : (i === 0 && x.length > 1 ? '/' : ''); };
    for (let d = up(String(p)); d; d = up(d)) {
      const info = await fetchJson(`/api/file/info?path=${encodeURIComponent(d)}${host ? '&host=' + encodeURIComponent(host) : ''}`);
      if (info && !info.error && info.isDirectory) { this.app.openFileExplorer(d, { host, from: this._sourceWinId(), attended: true }); return d; }   // B-23e5 (a): the toast's Open the nearest folder, pressed
      if (d === '/') break;
    }
    showToast(t('No folder on the way to {path} exists on {machine}', { path: p, machine: this._machineName(host) }), { type: 'error' });
    return null;
  }

  flashLink(link, msg) {
    // Show tooltip near the link instead of replacing text
    const tip = document.createElement('span');
    tip.className = 'chat-link-tooltip';
    tip.textContent = msg;
    link.style.position = 'relative';
    link.appendChild(tip);
    setTimeout(() => tip.remove(), 1200);
  }

  // ── Wrap toggles and open-in-editor ──

  openInTempEditor(text) {
    const tmpName = `chat-block-${Date.now()}.txt`;
    // B-3767: the HUB picks the folder — its own temp folder (src/server/hub-tmp.js), never a machine-wide /tmp name another
    // user may own — and answers the path; a failure reaches the person (it was silent)
    fetch('/api/file/temp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: tmpName, content: text }) })
      .then((r) => r.json().catch(() => ({})).then((j) => { if (!r.ok || !j.path) throw new Error(j.error || `HTTP ${r.status}`); return j.path; }))
      .then((tmpPath) => {
        this.app.openEditor(tmpPath, tmpName, {
          _tempFile: true,
          _onCloseDelete: () => fetch(`/api/file?path=${encodeURIComponent(tmpPath)}`, { method: 'DELETE' }).catch(() => {}),
        });
      })
      .catch((e) => showToast(t('Could not open the block in an editor: {error}', { error: e.message }), { type: 'error' }));
  }

  addOpenInEditorBtn(el) {
    if (!el._rawMsg || el.querySelector?.(':scope > .chat-open-editor-btn')) return;   // once an element: a card drawn by line is dressed as it is made, and again as it takes the old one's place (chat-view _swapMessageEl)
    const msg = el._rawMsg;
    // Skip tool messages (they have their own open-in-editor buttons)
    if (msg.role === 'tool') return;
    // Skip assistant messages with no text content
    if (msg.role === 'assistant' && !msg.content?.some(b => b.type === 'text' && b.text?.trim())) return;
    this.addMsgMoreBtn(el);
    const btn = document.createElement('button');
    btn.className = 'chat-open-editor-btn';
    btn.innerHTML = UI_ICONS.clipboard;
    btn.title = t('Open in editor');
    btn.onclick = (e) => {
      e.stopPropagation();
      const text = this.extractMsgText(msg);
      if (!text.trim()) return;
      this.openInTempEditor(text);
    };
    el.style.position = 'relative';
    el.appendChild(btn);
    this.addForkBtn(el, msg);
    this.addRewindBtn(el, msg);
  }

  /** THE MESSAGE'S … BUTTON (touch only — lane mobile-select). On a phone a long press on the words is the platform's
   *  SELECTION (utils.js installLongPressContextMenu + PURE press-select.js), so the message menu (copy / open in
   *  editor / fork from here / details) opens from here: the same messages the desktop hover buttons serve, the
   *  button FLOATED as the first child of the content so the first lines wrap around it — never drawn over the words
   *  (the 21×16 hover buttons sat on the text, design-mobile-gaps #5). Every element path calls this through
   *  addOpenInEditorBtn (create, swap, gap slab), so a re-rendered message keeps it. Compact mode: the content block
   *  (full width); bubble mode: the first inline-content block of the bubble (verify r1 F2, below). */
  addMsgMoreBtn(el) {
    if (!this._onMsgMenu || !this.app?.isTouch || !el?._rawMsg) return;
    if (el.querySelector('.chat-msg-more')) return;
    const bubble = el.querySelector(':scope > .chat-bubble');
    let host = el.querySelector(':scope > .chat-compact-msg > .chat-compact-content') || bubble || el;
    if (bubble && host === bubble) {
      // BUBBLE MODE (verify r1 F2): the bubble is a shrink-to-fit flex item, and a block's max-content width counts a
      // float and a following BLOCK as max(float, block), never their sum — so a float in the bubble put every short
      // message's words UNDER the button (measured: "hi" 41 → 68 px wide, +28 px tall; "OK." a 38 px bubble with the
      // … alone on its first row). Inside the first block that holds INLINE content (a paragraph, a heading, bare
      // text) the float and the words share a line, so the bubble measures them together and the words wrap around
      // the button exactly as in compact mode. A block-first body (a code block, a list) keeps the bubble as the host:
      // it is wide anyway, and chat.css clears the float before a code block / table.
      const text = bubble.querySelector(':scope > .chat-text');
      const first = text && [...text.childNodes].find((n) => n.nodeType === 1 || (n.nodeType === 3 && n.data.trim()));
      if (first && first.nodeType === 1 && /^(P|H[1-6])$/.test(first.tagName)) host = first;
      else if (text) host = text;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-msg-more';
    btn.innerHTML = UI_ICONS.more;
    btn.title = t('Message actions');
    btn.setAttribute('aria-label', t('Message actions'));
    btn.onclick = (e) => {
      e.stopPropagation();
      const r = btn.getBoundingClientRect();
      this._onMsgMenu(el._rawMsg, r.left, r.bottom + 2);
    };
    host.insertBefore(btn, host.firstChild);
  }

  // "Fork from here" — branches a NEW session containing the conversation up to
  // and including this assistant message (claude --resume-session-at <uuid>
  // --fork-session). Gated on caps.forkAtMessage, NOT on caps.fork: codex's
  // thread/fork branches the whole thread with no message boundary, so this
  // button on a codex card would be a control that cannot do what it says
  // (§2.13 — two capabilities, two rows). Assistant messages only (that is the
  // truncation boundary the CLI accepts) and never in subagent viewers.
  addForkBtn(el, msg) {
    if (!this._onFork) return;
    if (!backendFeatureCaps(this.backend).forkAtMessage) return;
    if (msg.role !== 'assistant' || !msg.uuid || msg.beforeClear === true) return;
    if (typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-')) return;
    const btn = document.createElement('button');
    btn.className = 'chat-open-editor-btn chat-fork-btn';
    btn.innerHTML = UI_ICONS.forkBranch;
    btn.title = t('Fork from here — branch a new session up to this message');
    btn.onclick = (e) => { e.stopPropagation(); this._onFork(msg.uuid, msg); };
    el.appendChild(btn);
  }

  // «Rewind to here» (B-437e, design-harness-features §3.2 tier one): on one of the PERSON'S OWN messages — this message
  // and everything after it are taken back IN PLACE (the same conversation; its words come back into the box; files stay
  // as they are). Drawn where src/rewind-door.js rewindPointOf says so over the harness's `checkpoints` row (never a
  // backend id): the person's own turn-starting message the harness knows by an id. A drawn door may still be refused
  // (a running turn, a stopped conversation) — the click says why. Never in a sub-agent viewer.
  addRewindBtn(el, msg) {
    if (!this._onRewind || !el || el.querySelector(':scope > .chat-rewind-btn')) return;
    if (this._canRewind && !this._canRewind()) return;                  // a read-only / history view: nothing to rewind here
    if (el.classList?.contains?.('chat-gap-msg') && msg?.inList !== true && msg?.inRows !== true) return;   // 主开发 r16782: a card drawn by its file line has the door only where the hub's list holds it, or has a row of it since it let it go (the hub's own two words, src/server/card-lines.js asHeld)
    if (!rewindPointOf(backendFeatureCaps(this.backend).checkpoints, msg)) return;
    if (typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-open-editor-btn chat-rewind-btn';
    btn.innerHTML = UI_ICONS.rewind;
    btn.title = t('Rewind to here — take this message and everything after it back (files stay as they are)');
    btn.setAttribute('aria-label', t('Rewind to here'));
    btn.onclick = (e) => { e.stopPropagation(); this._onRewind(el._rawMsg || msg); };
    el.appendChild(btn);
  }
  /** The message changed after it was drawn — its uuid arrived (the wrapper's frame_stamp), it joined a batch, it was
   *  taken back: the door follows the same gate. */
  patchRewindBtn(el, msg) {
    if (!el) return;
    if (!rewindPointOf(backendFeatureCaps(this.backend).checkpoints, msg)) { el.querySelector(':scope > .chat-rewind-btn')?.remove(); return; }
    this.addRewindBtn(el, msg);
  }

  /** a compaction's card says why the button is missing above it (row B-16b9, 主开发 r18529): where this view offers a rewind at all, of a program that was measured (it knows a message by its record's id) */
  _rewindEndsHere() {
    const row = backendFeatureCaps(this.backend).checkpoints;
    return !!this._onRewind && !(this._canRewind && !this._canRewind()) && row?.conversation === true && row.granularity === 'message' && !(typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-'));
  }

  extractMsgText(msg) {
    const c = msg.content;
    if (!Array.isArray(c)) return JSON.stringify(msg, null, 2);
    const raw = c.map((b) => b.text || '').join(''), typed = typedWordsOf(msg, raw);
    if (typed !== raw) return typed;   // a command as it was typed, never its tags
    return c.map(b => {
      if (b.type === 'text' && msg.role === 'assistant') return unmarked(b.text || '');
      if (b.type === 'text' || b.type === 'thinking' || b.type === 'system_info') return b.text || '';
      if (b.type === 'tool_call') return `[Tool: ${b.toolName}]\n${JSON.stringify(b.input, null, 2)}`;
      if (b.type === 'tool_result') return `[${b.toolName}] ${callEnd(b, msg.permission)?.text || b.status}\n${b.output || ''}`;   // B-1b6a: a skipped call is copied as one, never as «error»
      return '';
    }).filter(Boolean).join('\n\n');
  }

  /** The tools of every block the chat drew (<pre>, a diff, a file) — per kind, preToolsOf's table */
  addWrapToggles(el) {
    // Memoized — this ran (registry + sort) for every message create/edit
    if (!ChatRenderers._LANGS) ChatRenderers._LANGS = ['plain', ...getHljsLanguages().sort()];
    const LANGS = ChatRenderers._LANGS;
    this.addDiagrams(el); // lane chat-mermaid: every site that adds the code toolbar draws the closed diagram fences first
    this.addPictures(el); // r5721 unit two: and the message's pictures (a closed frame only)

    for (const block of el.querySelectorAll('pre, .chat-diff-body, .chat-code-block')) {
      if (block.parentNode?.classList?.contains('chat-pre-wrap')) continue;
      if (block.closest('.chat-diagram')) continue; // a diagram card's source has the card's own toolbar
      const { kind, tools, at } = preToolsOf(block); // lane think-tools-phone: the per-kind table (prose: no Wrap)
      if (at === 'summary') { this._addSummaryCopy(block); continue; }
      const wrapper = document.createElement('div');
      wrapper.className = 'chat-pre-wrap';
      wrapper.dataset.preKind = kind;
      block.parentNode.insertBefore(wrapper, block);
      wrapper.appendChild(block);

      // the toolbar is the wrapper's FIRST child — its own row ABOVE the block, outside the block's scroller (chat.css)
      const toolbar = document.createElement('div');
      toolbar.className = 'chat-code-toolbar';

      // Deferred highlight: large code blocks skip hljs on render, highlight on first expand
      if (block.classList.contains('chat-code-block') && block.dataset.highlightDeferred) {
        const details = block.closest('details');
        if (details) {
          const highlightOnce = () => {
            if (!block.dataset.highlightDeferred) return;
            delete block.dataset.highlightDeferred;
            this.rehighlightCodeBlock(block, block.dataset.lang);
            details.removeEventListener('toggle', highlightOnce);
          };
          details.addEventListener('toggle', highlightOnce);
        }
      }

      // Language picker for code blocks — searchable dropdown
      if (tools.includes('lang')) {
        const langPicker = document.createElement('div');
        langPicker.className = 'chat-lang-picker';
        const langBtn = document.createElement('button');
        langBtn.className = 'chat-lang-btn';
        langBtn.textContent = block.dataset.lang || 'plain';
        langBtn.title = t('Change syntax highlighting');
        langBtn.onclick = (e) => {
          e.stopPropagation();
          if (langPicker.querySelector('.chat-lang-dropdown')) { langPicker.querySelector('.chat-lang-dropdown').remove(); return; }
          const dd = document.createElement('div');
          dd.className = 'chat-lang-dropdown';
          dd.dataset.popover = '1'; // app-wide Escape-dismiss protocol (app.js removes [data-popover])
          const input = document.createElement('input');
          input.className = 'chat-lang-search';
          input.placeholder = t('Filter...');
          dd.appendChild(input);
          const list = document.createElement('div');
          list.className = 'chat-lang-list';
          dd.appendChild(list);
          const render = (filter) => {
            list.innerHTML = '';
            const f = (filter || '').toLowerCase();
            for (const l of LANGS) {
              if (f && !l.includes(f)) continue;
              const item = document.createElement('div');
              item.className = 'chat-lang-item' + (l === (block.dataset.lang || 'plain') ? ' active' : '');
              item.textContent = l;
              item.onclick = (ev) => {
                ev.stopPropagation();
                this.rehighlightCodeBlock(block, l);
                langBtn.textContent = l;
                dd.remove();
                closeFn();
              };
              list.appendChild(item);
            }
          };
          render('');
          input.oninput = () => render(input.value);
          input.onkeydown = (ev) => { if (ev.key === 'Escape') { dd.remove(); closeFn(); } };
          langPicker.appendChild(dd);
          setTimeout(() => input.focus(), 0);
          // an outside press closes it (utils.js onOutsidePress — the ONE closer); a press ON the button is its toggle's;
          // a pick / Escape removes the list itself and retires the closer (closeFn = the dispose)
          const closeFn = onOutsidePress(dd, () => dd.remove(), { ignore: (t) => t === langBtn, nested: false });
        };
        langPicker.appendChild(langBtn);
        toolbar.appendChild(langPicker);
      }

      // Copy button — extracts code text without line-number gutters / diff
      // prefixes. Especially valuable on touch devices where text selection
      // inside scrollable code blocks is impractical.
      // Agent replied with an ```html block → one-click render in the embedded
      // browser (blob URL, sandboxed by the iframe; transient — not persisted).
      if (tools.includes('preview')) {
        const prevBtn = document.createElement('button');
        prevBtn.className = 'chat-wrap-toggle';
        prevBtn.textContent = t('Preview');
        prevBtn.title = t('Render this HTML in the embedded browser');
        prevBtn.onclick = (e) => {
          e.stopPropagation();
          const code = [...block.querySelectorAll('.chat-code-text')].map(x => x.textContent).join('\n');
          this.app?.openBrowser?.(URL.createObjectURL(new Blob([code], { type: 'text/html' })));
        };
        toolbar.appendChild(prevBtn);
      }
      const copyBtn = document.createElement('button');
      copyBtn.className = 'chat-wrap-toggle';
      copyBtn.textContent = t('Copy');
      copyBtn.title = t('Copy to clipboard');
      copyBtn.onclick = (e) => {
        e.stopPropagation();
        let text;
        if (block.classList.contains('chat-diff-body')) {
          // Keep +/- prefixes — without them added/removed lines are indistinguishable
          text = Array.from(block.children).map(row =>
            (row.querySelector('.chat-diff-prefix')?.textContent || '') +
            (row.querySelector('.chat-diff-text')?.textContent || '')
          ).join('\n');
        } else {
          const lineEls = block.querySelectorAll('.chat-code-text');
          text = lineEls.length
            ? Array.from(lineEls).map(s => s.textContent).join('\n')
            : block.textContent.replace(/\n$/, '');
        }
        copyText(text).then(() => {
          copyBtn.textContent = t('Copied');
          setTimeout(() => { copyBtn.textContent = t('Copy'); }, 1200);
        });
      };
      toolbar.appendChild(copyBtn);

      if (tools.includes('wrap')) {
        const btn = document.createElement('button');
        btn.className = 'chat-wrap-toggle';
        btn.textContent = t('Wrap');
        btn.title = t('Toggle word wrap');
        btn.onclick = (e) => {
          e.stopPropagation();
          const on = block.classList.toggle('chat-pre-wrapped');
          btn.textContent = on ? t('No Wrap') : t('Wrap');
        };
        toolbar.appendChild(btn);
      }
      wrapper.insertBefore(toolbar, block);
    }
  }

  /** lane think-tools-phone: a Thinking block's ONE door — Copy in its own summary row, beside the label (never a row
   *  over its words); shown while the block is open (chat.css). A press copies and never folds the block. */
  _addSummaryCopy(block) {
    const sum = block.closest('.chat-thinking')?.querySelector('summary');
    if (!sum || sum.querySelector('.chat-thinking-copy')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chat-wrap-toggle chat-thinking-copy';
    b.textContent = t('Copy');
    b.title = t('Copy to clipboard');
    b.onclick = (e) => {
      e.preventDefault(); e.stopPropagation(); // a press inside <summary> copies; the block stays as it is
      copyText(block.textContent.replace(/\n$/, '')).then(() => {
        b.textContent = t('Copied');
        setTimeout(() => { b.textContent = t('Copy'); }, 1200);
      });
    };
    sum.appendChild(b);
  }

}

export { ChatRenderers };
