// THE CHANNEL CONVERSATION WINDOW (docs/design-communication-panel.zh.md
// §10.1, §10.3; the a4 UI design docs/design-communication-panel-ui.md §4.2).
// A registered WINDOW TYPE, so layout restore, cross-client sync, virtual
// desktops, tab groups and the taskbar all work for free and `replayOpenSpec`
// cannot silently drop it (the registry has a loud default).
//
// THE BAR IS THREE TIERS WITH A RHYTHM (a1 W2): title 13/600 + ONE ⋯ button
// (the `channel-row` contribution menu — Mark read / Refresh now / Refresh
// every ▸ / Assign & filter… / Reach & policy… — with the same ctx the
// panel's row menu uses), the meta line 11 dim (adapter label · participants
// · freshness), and the assignment IN EFFECT as an accent-tint CHIP that
// opens the editor (inherited from the account or a rule: dim + labelled).
// No verbs at title weight.
//
// THE AGGREGATED IM (2026-09-26, design §6.5): the window is a READER — it
// beats a `watch` heartbeat while open (the conversation is hot, a stale one
// is fetched at once), scrolls up into the vendor's older history on demand
// (`/older`, prepended to the log), and draws each message's ATTACHMENTS:
// an image as a thumbnail loaded through OUR route (`img.src`, `?inline=1`
// — raster only, the route refuses anything else inline) that opens the
// shared image overlay, every other file as a chip with its name, size and
// a download link (the route answers `Content-Disposition: attachment` +
// nosniff: never executed, never rendered in our origin).
//
// THE LIST reads like a chat, not a form (a1 W4): a day separator when the
// day changes, consecutive lines by the same author within 5 minutes grouped
// under one head, an agent's name in the accent text tone.
//
// TWO RULES GOVERN WHAT IT DRAWS:
//
// 1. EVERY VENDOR STRING IS HOSTILE INPUT (fence 5). A Lark body and a Gmail
//    part are peer-controlled and sync to every client, so EVERY string is
//    textContent — no innerHTML on any path, no HTML from an adapter, no
//    markdown parse in the browser. Since §25 (2026-09-27) a body is the
//    record's TYPED TREE (`record.blocks`, else the generic rung over `text`)
//    drawn by ONE renderer (src/lib/channel-blocks-view.js): links and
//    pictures are built from VALIDATED fields (an http(s)/mailto href, an
//    attachment id loaded through our route), quoted history and signatures
//    fold, a mention is a chip — and the rule above holds on every node.
//
// 2. THE SEND CONTROL EXISTS ONLY IF `offers()` SAYS SO. That answer is the
//    server's, resolved from BOTH the adapter's static `caps` and this
//    conversation's own `convCaps` — and `unknown` renders as "not offered +
//    the reason", never as "allowed". On a read-only conversation there is NO
//    composer element at all: a disabled control the user can see but not use
//    invites the question "why?", and the honest answer belongs in the
//    footer beside the conversation it is about.
//
// THE OWNER'S OWN MESSAGE GOES OUT DIRECTLY (design §22.2 ①, g3 — "an IM,
// not a feed"): where the conversation offers `sendAsUser` the composer is a
// SEND, as you, at once (`POST …/send`: no policy, no approval card — those
// are for AGENT drafts, which keep the inline outbox cards). Where only the
// bot identity is offered, a message would not be the owner speaking, so the
// composer PROPOSES (P3) and says why sending as you is not offered here. The
// identity warning lives ON THE CARD (once, only when it warns), never as a
// standing line under the composer (a1 W1). An AGENT GROUP (the same window
// type, `adapterId` = the group namespace) is drawn by `openGroupWindow`
// below: its composer sends as You, @name wakes.
import { fetchJson, isTouchDevice, showToast, showContextMenu, showImageOverlay, showInputDialog, copyText, markTyped } from './utils.js';
import { t, deviceLocale } from './i18n.js';
import { stampAt as when, dateOf } from './page-time.js'; // lane ui-language: the ONE formatter of a time a person reads
import { maskedNoteOf } from './foryou-links.js'; // lane mask-value-shape: a link a belt masked inside says so (THE note, one rule with For you)
import { registerWindowType, svgIcon16 } from './window-types.js';
import { menuItems } from './contributions.js';
import { icon, el, btn, avatar, convAvatar, fileIcon, warmAvatars } from './channel-chrome.js';
import { autosizeEditor } from './channel-editor-size.js';   // lane channel-edit-autosize: every message editor opens at its text's size
import { accountBadges } from './channel-avatar.js';   // B-5fe1: the bar's account badge
// P2: the Assign & filter editor and the one-line summary the bar draws.
import { showAssignFilterDialog, assignmentSummary } from './channel-filter-editor.js';
// lane webhook-l2-ui: a webhook PATH's doors (its callers, a message to them), its budget line and the reply's caller
import { offersPaths, budgetText, replyToText, rawCutText } from './webhook-view.js';
import { showCallersDialog, showSendToCallersDialog } from './channel-webhook.js';
// P3: the inline approval cards (the SAME renderer the Outbox window uses —
// one store, two places, §9.2).
import { renderInlineProposals, reasonLabel, attachmentOpenKind, openAttachment, openComposePick } from './channel-outbox.js';
// a3 i18n: a route failure is worded by its CODE, never by the engine's sentence.
import { routeErrorText, attachmentReasonText, groupSysWords } from './channel-words.js';
// R3 (§23): a picture's next step (retry / the named chip) and the text line its placeholder leaves — PURE, shared with the engine
import * as Att from '../channel-attachments.js';
import { track } from './telemetry-client.js';
// §25: THE ONE body path — the record's typed tree (or the generic rung over its
// text) through the ONE renderer; the pictures a tree places are drawn IN PLACE
import { renderBlocks, placedAttachments, blocksOfRecord } from './channel-blocks-view.js';
import { renderFacts } from './channel-facts-view.js';   // lane message-facts (B-f066): a message's facts — the summary line, chips, details
// verify round 3: THE UPWARD PAGE'S VERDICT — a scroll event is displacement; the person's input is intent (PURE)
import { pageUpVerdict, pageFailSay, isGutterPress, isUpKey, isTypingTarget, wheelTowardOlder, nestedScrollTop, holdUntilAfter, atTail, readerShift, beforeClamp, seenPlace, PULL_PX, TOP_PX } from './channel-paging.js';
// §25: the read-only footer's Re-authorize is the account's own re-auth dialog
import { showReauthAccountDialog, accountEnableDoor } from './channel-account-dialogs.js';
// PURE, bundled directly (the task-color-seq / quota-model pattern): the
// server sends STRUCTURE and the sentence is composed HERE, because the
// digest is broadcast to every client while the language is per DEVICE.
import * as chanCaps from '../channel-caps.js';
// g3 (design §22): the composer's mode by conversation kind, the @-autocomplete,
// the wake preview, and the group dialogs + words.
import { composerMode, isGroupConv, mentionQuery, mentionCandidates, insertMention, wakePreview, holdsPreview, pickedSpans, picksStanding, atProblem, groupBodyRuns, memberName, learnNames, deliveryOf, awaitState, takenBackJoin, OWNER, GROUP_ADAPTER_ID } from './channel-groups-view.js';
import { showGroupDetail, showGroupMembersDialog, renameGroup, archiveGroup } from './channel-group-dialogs.js';
import { groupErrorText, wakeEchoText, deliveryLineText, awaitLineText, holdsText } from './channel-words.js';
import { asksByItself } from './late-focus.js';   // row B-0577: whose a window is
import { clearRecords, isCleared, clearedText } from './record-clear-ui.js'; // "Clear content…" (2026-09-28): a group message's menu + the cleared sentence
import { touchedByRow, openSessionOf } from './channel-touch-view.js'; // §26 (B-099e): "Drafted by <agent>" — the reverse link to the chat; B-ff04: a mention chip opens its session
// lane channel-rich (D2): a mail's formatted body in the ONE sandboxed frame (the surface's only srcdoc lives there)
import { createMailFrames } from './channel-mail-frame.js';
// lane channel-threads (2026-09-28): a reply shows WHAT it answers, a root its thread, every message its REACTIONS;
// a thread opens as a side pane (desktop) / a pushed view (phone) — never inline (spec §4.1)
import { quoteLine, threadChip, threadChipText, inThreadTag, createThreadPane } from './channel-thread-pane.js';
import { createGapLines, gapLine, seenGaps, gapsTold, keepView } from './channel-gaps.js';   // B-7169: what is missing between two messages, said at its spot
import { among } from '../channel-stretch.js';
import { renderReactionStrip, patchReactionStrip, toggleReaction, loadEmojiSet, openReactionPicker, refaceStrips } from './reaction-picker.js';
// lane reaction-hover (2026-10-01): ONE hover action bar per message — add a reaction · reply in thread · quote (an agent
// group's row: its ⋯) — an overlay at the message's right edge, never a line in the flow; the phone's long press = the
// same actions as a menu. PURE rules + the DOM half.
import { msgBarActions, msgMenuActions, barKey } from './msg-bar-model.js';
import { renderMsgBar, syncMsgBar, holdBarOpen, msgActionMenu, renderMsgMore, isTouchFirst } from './channel-msg-bar.js';
import * as P from '../channel-policy.js';
import { firstLine } from '../channel-thread.js';
import { draftsOf, isDraftRecord, isFileRow } from '../channel-record.js';   // lane gmail-draft-not-a-message: a draft is never a message
import { attachDictation, voiceField } from './voice-input.js'; // lane voice-everywhere: the microphone on every message box
import { enterSubmits, imeOwnsKey } from './chat-enter-keys.js';
import { lastWordsBody } from './last-words-view.js';   // row B-5418: the one Markdown of a room

// lane owner-composer-attach (owner 2026-10-09: "我能操作的那个聊天框不能上传文件"): THE OWNER'S FILES in the reply box —
// a paperclip (the system picker; phone too), a drop onto the box, a paste of a file or picture. Each file is ONE chip
// (name · size, a picture's thumbnail through `.src`), judged at once by PURE `P.composeFilesVerdict` over the adapter's
// `sendAttachments` row and the account's `send-attachment` offer — a file past a limit is refused AT ITS CHIP by name,
// a file this account cannot carry says so with the Re-authorize door and never LOOKS attached. Only the accepted bytes
// ride the send (base64, the agents' `--attach` shape), through the same outbox store and adapter upload path.
// Lane composer-file-only-send (B-dce6): files ALONE are a message where the channel's capability row carries one (its
// `alone` cell — the verdict's `needsText` says it does not: the box keeps the files and its note says so, the Send
// stays live), and the box carries files in PROPOSE mode too (they ride the proposal: POST …/propose, the agents' road).
const COMPOSE_READ_MAX = P.ATTACH_MAX_TOTAL;
function bytesToBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
/** a refused chip's reason in the device's language (codes from `composeFilesVerdict`) */
/** a size as the limits are declared (decimal MB — the engine's own refusal words), so a chip never reads 24.8 MB > 25 MB */
const composeSize = (n) => (Number(n) >= 1e6 ? `${Math.round(Number(n) / 1e5) / 10} MB` : P.attachmentSize(n));
export function composeFileWhyText(why, limit, { channel = '' } = {}) {
  const mb = composeSize;
  if (why === 'attachment-too-large') return t('too large — {channel} takes at most {limit}', { channel, limit: mb(limit) });
  if (why === 'attachment-count') return t('one too many — {channel} takes at most {n} in one message', { channel, n: limit });
  if (why === 'attachment-shape') return t('pictures and other files go in separate messages here');
  if (why === 'attachment-empty') return t('the file is empty');
  if (why === 'attachment-name') return t('its name cannot be sent');
  if (why === 'attachment-data') return t('it could not be read');
  return t('{channel} does not take this file', { channel });
}
function createComposeFiles({ app, comp, ta, row, caps, offer, account }) {
  const picks = [];
  // lane compose-chip-open: the blob URLs of SENT files stay until the composer goes (a viewer opened over one keeps
  // its Download); a removed chip's URL is revoked at once
  const spent = [];
  const forget = (p) => { if (p.url) URL.revokeObjectURL(p.url); p.url = null; };
  const box = el('div', 'chanwin-compose-files');
  box.dataset.channelComposeFiles = '1';
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.hidden = true;
  input.dataset.channelFileInput = '1';
  const clip = btn('', () => input.click(), 'chanwin-compose-clip');
  clip.appendChild(icon('attachment', 14));
  clip.title = t('Attach files or pictures');
  clip.setAttribute('aria-label', clip.title);
  clip.dataset.channelAttach = '1';
  let verdict = { chips: [], send: [], blocked: null, shape: false, needsText: false };
  const draw = () => {
    verdict = P.composeFilesVerdict(caps, offer, picks.map((p) => ({ name: p.name, bytes: p.bytes, kind: p.kind })), { hasText: !!ta.value.trim() });
    box.textContent = '';
    for (const ch of verdict.chips) {
      const p = picks[ch.n];
      const chip = el('div', `chanwin-file-chip chanwin-file-chip-${ch.state}`);
      chip.dataset.channelFileChip = ch.state;
      // lane compose-chip-open: the thumb and the name OPEN the file before it is sent — THE ONE door (openComposePick)
      const open = () => openComposePick(app, p);
      const openKind = attachmentOpenKind(p.name, p.mime);
      if (p.kind === 'image' && p.url && ch.state === 'ok') { const img = document.createElement('img'); img.className = 'chanwin-file-thumb'; img.alt = ''; img.src = p.url; img.title = t('Open {name}', { name: p.name }); img.onclick = open; chip.appendChild(img); }
      else chip.appendChild(fileIcon(p.name, 13));
      const nm = el('span', 'chanwin-file-name', p.name);
      if (openKind === 'download') nm.title = t('Nothing to preview — it is sent as it is');
      else {
        nm.classList.add('chan-prop-file-open'); nm.dataset.open = openKind; nm.tabIndex = 0; nm.setAttribute('role', 'button');
        nm.title = t('Open {name}', { name: p.name });
        nm.onclick = open;
        nm.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
      }
      chip.appendChild(nm);
      chip.appendChild(el('span', 'chanwin-file-meta', composeSize(p.bytes)));
      if (ch.state === 'blocked') chip.appendChild(el('span', 'chanwin-file-why chan-warn', t('will NOT be sent')));
      else if (ch.state === 'refused') { const w = el('span', 'chanwin-file-why chan-warn', `${t('not attached')} — ${composeFileWhyText(ch.why, ch.limit, { channel: account.label || account.id })}`); w.dataset.why = ch.why; chip.appendChild(w); }
      const x = btn('', () => { forget(p); picks.splice(picks.indexOf(p), 1); draw(); }, 'chanwin-file-x');
      x.appendChild(icon('close', 10));
      x.title = t('Remove');
      x.setAttribute('aria-label', `${t('Remove')} ${p.name}`);
      chip.appendChild(x);
      box.appendChild(chip);
    }
    if (verdict.blocked && picks.length) {
      const note = el('div', 'chanwin-file-note chan-warn', t('This account’s sign-in ({account}) cannot send files — re-authorize it, or send without the file.', { account: account.label || account.id }));
      note.dataset.filesBlocked = verdict.blocked.requiredScopes.join(' ');
      if (note.dataset.filesBlocked) note.title = t('Needs one of: {scopes}', { scopes: verdict.blocked.requiredScopes.join(', ') });
      const fix = btn(t('Re-authorize'), async () => {
        const d = await fetchJson('/api/channels?scope=accounts');
        if (!d || d.error) { showToast(routeErrorText(d), { type: 'error' }); return; }
        showReauthAccountDialog(app, (d.adapters || []).find((a) => a.id === account.id) || account, { kinds: d.kinds || [] });
      });
      fix.dataset.channelReauth = account.id;
      note.appendChild(fix);
      box.appendChild(note);
    }
    if (verdict.needsText) {
      const alone = el('div', 'chanwin-file-note', t('This channel cannot send a file by itself — write a line to go with it'));
      alone.dataset.filesAlone = 'no';
      box.appendChild(alone);
    }
    box.hidden = !picks.length;
  };
  async function add(files) {
    for (const f of files) {
      if (!f) continue;
      const p = { name: String(f.name || 'pasted.png'), bytes: Number(f.size) || 0, kind: null, data: null, url: null, file: f, mime: String(f.type || '') };
      if (p.bytes > 0 && p.bytes <= COMPOSE_READ_MAX) {
        try {
          const u8 = new Uint8Array(await f.arrayBuffer());
          p.bytes = u8.length;
          const sniffed = P.sniffType(u8.subarray(0, 4096));
          p.kind = sniffed.kind;
          if (!p.mime) p.mime = sniffed.mime;
          p.data = bytesToBase64(u8);
          if (p.kind === 'image') p.url = URL.createObjectURL(f);
        } catch { p.kind = null; }
      }
      picks.push(p);
    }
    draw();
  }
  input.onchange = () => { const fs = [...(input.files || [])]; input.value = ''; add(fs); };
  const hasFiles = (e) => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'));
  comp.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); comp.classList.add('chanwin-composer-drop'); });
  comp.addEventListener('dragleave', () => comp.classList.remove('chanwin-composer-drop'));
  comp.addEventListener('drop', (e) => {
    comp.classList.remove('chanwin-composer-drop');
    const fs = [...((e.dataTransfer && e.dataTransfer.files) || [])];
    if (!fs.length) return;
    e.preventDefault();
    add(fs);
  });
  ta.addEventListener('paste', (e) => {
    const fs = [...((e.clipboardData && e.clipboardData.files) || [])];
    if (!fs.length) return;
    e.preventDefault();
    add(fs);
  });
  ta.addEventListener('input', () => { if (picks.length) draw(); });
  row.prepend(clip, input);
  box.hidden = true;
  return {
    box,
    count: () => picks.length,
    /** what the Send carries: the accepted files only (never a blocked or refused one) */
    sending: () => verdict.send.map((n) => ({ name: picks[n].name, data: picks[n].data })),
    shape: () => verdict.shape,
    /** files are ready but this channel sends no file alone (the row's `alone` cell): a line must go with them */
    needsText: () => verdict.needsText,
    clear: () => { for (const p of picks) if (p.url) spent.push(p.url); picks.length = 0; draw(); },
    /** the composer goes (a footer rebuild, the window closed): every URL it minted is revoked */
    destroy: () => { for (const p of picks) forget(p); for (const u of spent.splice(0)) URL.revokeObjectURL(u); },
  };
}
/** the receipt of the owner's send with files: what landed, what did NOT and why (the card's parts, worded here) */
export const composeMissed = (p) => ((p && p.result && Array.isArray(p.result.parts)) ? p.result.parts : []).filter((x) => x && !x.ok);
export function composeReceiptText(p, n) {
  const miss = composeMissed(p);
  if (miss.length) return t('Partly sent — {files} NOT landed: {why}', { files: miss.map((x) => (x.part === 'text' ? t('the text') : String(x.name || ''))).join(', '), why: [...new Set(miss.map((x) => String(x.code || 'refused') + (Array.isArray(x.requiredScopes) && x.requiredScopes.length ? ` (${t('needs {scopes}', { scopes: x.requiredScopes.join(' or ') })})` : '')))].join('; ') });
  return n === 1 ? t('Sent with 1 file') : t('Sent with {n} files', { n });
}

const ICON = svgIcon16('<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>');

const PAGE = 50;
/** B-7169: how many pages a live update reads back to the rows that stand (a catch-up brings 200 messages at most). */
const BACK_PAGES = 5;
/** Consecutive lines by the same author within this window share one head. */
const GROUP_MS = 5 * 60e3;

export const stamp = (ms) => {
  const d = new Date(Number(ms) || 0);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
/** The local calendar day of an instant — the separator's key. */
const dayKey = (ms) => {
  const d = new Date(Number(ms) || 0);
  // page-time: a machine day key (YYYY-MM-DD) for grouping, never shown
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** The separator's words: today / yesterday / the date in the DEVICE's language
 *  (`deviceLocale()` — the app's language choice, never the browser's: a zh/ja
 *  device on an en browser drew "Sep 22" between zh messages; the census caught it). Another year's day carries its
 *  year (lane around-sheet-fix: the search's "Around this message" sheet reaches the vendor's history years back). */
function dayLabel(ms, now = Date.now()) {
  const k = dayKey(ms);
  if (k === dayKey(now)) return t('Today');
  if (k === dayKey(now - 86400e3)) return t('Yesterday');
  const other = k.slice(0, 4) !== dayKey(now).slice(0, 4);
  return dateOf(Number(ms) || 0, { full: other }) || k;
}
const authorKey = (rec) => (rec.author && (rec.author.id || rec.author.name)) || '';
/** A message's full instant in the DEVICE's language (a time's tooltip). */
function fullStamp(ms) {
  return when(Number(ms) || 0, { full: true }) || stamp(ms);
}

/** A byte count in a chip's words. */
function sizeText(n) {
  const b = Number(n);
  if (!Number.isFinite(b) || b <= 0) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1048576).toFixed(b < 10485760 ? 1 : 0)} MB`;
}
/** A message's ATTACHMENTS (2026-09-26): an image is a thumbnail through OUR
 *  route (never a vendor URL, never innerHTML — `img.src` only), the rest a
 *  chip with name · size and a download link.
 *
 *  R3 (2026-09-26, the owner: "lark图像不能预览吗？" — he saw "[image]" and a
 *  bare "image ⬇" chip): A THUMBNAIL THAT DID NOT DRAW SAYS WHY. The route's
 *  answer is asked again ONCE (a remembered refusal costs no vendor call) and
 *  PURE `thumbVerdict` decides: a wait fixes it (the minute's budget, the
 *  vendor's back-off / rate limit) ⇒ a "retrying in N s" chip and the picture
 *  loads itself again (twice at most, only while the window shows it); it
 *  does not ⇒ the chip NAMES the reason (budget spent / not found / not
 *  cached / vendor error …, the whole sentence in its title) with a Retry that
 *  asks past the remembered refusal. A file that is there but is no raster
 *  picture (HEIC …) becomes the download chip, said as "no preview".
 *
 *  §25 (2026-09-27): a picture the record's TREE places (an `img` / `file`
 *  block — a Lark image, a picture inside a rich text, a placeholder line of
 *  the generic rung) is drawn IN PLACE by `attachmentNode`, so the "[image]"
 *  words never reach the body at all; `renderAttachments` draws the REST in
 *  the strip under the message, exactly as before. */
function attachmentNode(rec, a, base) {
  const url = `${base}/attachment/${encodeURIComponent(a.id)}?msg=${encodeURIComponent(rec.vendorId || '')}`;
  const chipOf = () => {
    // B-5ab4 unit 1's follow (主开发 r6985 (2a)): a file the platform no longer serves and that was never kept here has NOTHING to
    // open or download — no link, no arrow (not a greyed control: the control is not there); its title and a press on its name
    // say the state's own words, once a press (no viewer of nothing)
    if (Att.chipVerdict(a) === 'gone') {
      const g = el('span', 'chanmsg-att chanmsg-file chanmsg-att-gone');
      g.dataset.channelAttachment = a.id;
      g.appendChild(fileIcon(a.name, 16, 'chanmsg-att-type'));
      const gw = el('span', 'chanmsg-att-words');
      gw.appendChild(el('span', 'chanmsg-att-name', a.name || t('attachment')));
      const gsz = sizeText(a.bytes);
      if (gsz) gw.appendChild(el('span', 'chanmsg-att-size', gsz));
      gw.appendChild(el('span', 'chanmsg-att-size', t('No longer served by its platform')));
      g.appendChild(gw);
      const said = t('{name}: no longer served by its platform, and nothing of it was kept here', { name: a.name || t('attachment') });
      g.title = said;
      g.onclick = () => showToast(said);
      return g;
    }
    const c = document.createElement('a');
    c.className = 'chanmsg-att chanmsg-file';
    c.href = url;
    c.setAttribute('download', a.name || 'attachment');
    c.rel = 'noopener';
    c.dataset.channelAttachment = a.id;
    // THE LOOK (channel-polish): a file is a small card — its type glyph, its name, its size
    c.appendChild(fileIcon(a.name, 16, 'chanmsg-att-type'));
    const words = el('span', 'chanmsg-att-words');
    words.appendChild(el('span', 'chanmsg-att-name', a.name || t('attachment')));
    const sz = sizeText(a.bytes);
    if (sz) words.appendChild(el('span', 'chanmsg-att-size', sz));
    // B-5ab4 step 3 part B unit 1 (r6592 A3): the vendor NO LONGER SERVES it — said on its tile (the record's find, the messages answer's
    // keptState); what was kept here still opens (unit 2, lane bl-vault, adds its «larger than the size» beside this)
    const ks = a.keptState;
    if (ks && ks.gone) words.appendChild(el('span', 'chanmsg-att-size', ks.kept ? t('No longer served by its platform — kept here') : t('No longer served by its platform')));
    const overW = chanCaps.overSizeText(ks, { t });   // unit 2 (lane bl-vault): found larger than the size fetched by itself — fetched when opened
    if (overW) words.appendChild(el('span', 'chanmsg-att-size', overW));
    c.appendChild(words);
    // B-5ab4 unit 2 (主开发 r7725 (c)): a file its platform NO LONGER OFFERS and nothing kept here is drawn with NOTHING TO PRESS — no
    // link, no arrow (a press would only ask the vendor again for what it no longer serves); its words say why
    if (ks && ks.gone && !ks.kept) {
      c.removeAttribute('href'); c.removeAttribute('download');
      c.classList.add('chanmsg-att-gone'); c.setAttribute('aria-disabled', 'true');
      c.title = t('No longer served by its platform');
      return c;
    }
    c.appendChild(icon('download', 12, 'chanmsg-att-dl'));
    c.title = t('Download {name} — it is saved, never opened here', { name: a.name || t('attachment') });
    // lane outbox-attachment-preview: a file the viewer draws OPENS on a click — the ONE door the draft's rows use
    // (channel-outbox openAttachment); its ⤓ glyph still downloads
    if (attachmentOpenKind(a.name || '', a.mime || '') === 'viewer') {
      c.dataset.open = 'viewer';
      c.title = t('Open {name} — the arrow downloads it', { name: a.name || t('attachment') });
      c.onclick = (ev) => { if (ev.target.closest && ev.target.closest('.chanmsg-att-dl')) return; ev.preventDefault(); openAttachment(null, { url, name: a.name || 'attachment', mime: a.mime || '' }); };
    }
    return c;
  };
  if (!Att.isImage(a)) return chipOf();
  // A PICTURE is a rounded card; its name (when the vendor gave one) is a caption on hover —
  // `data-caption` read by CSS as plain text, never markup. A refusal chip replaces the <img>
  // INSIDE the card, so the card never outlives its picture as an empty frame.
  const card = el('span', 'chanmsg-pic');
  const named = a.name && !/^image$/i.test(String(a.name));
  if (named) card.dataset.caption = [a.name, sizeText(a.bytes)].filter(Boolean).join(' · ');
  card.appendChild(thumbOf(a, url, { attempt: 0, chipOf }));
  return card;
}
function renderAttachments(rec, base, { skip = null, unsaved = false } = {}) {
  // a message's formatted BODY (`role: 'body'`, a mail's text/html part) is the mail frame, never a file chip; nor a picture carried
  // inside it (`role: 'inline'`, B-dbe2: the frame draws it already — a card would cost a message read for a picture already shown)
  const list = Array.isArray(rec.attachments) ? rec.attachments.filter((a) => a && a.id && isFileRow(a) && !(skip && skip.has(a.id))) : [];
  if (!list.length || !(base || unsaved)) return null;
  const box = el('div', 'chanmsg-atts');
  for (const a of list) box.appendChild(unsaved ? unsavedChip(a) : attachmentNode(rec, a, base));
  return box;
}
/** lane around-sheet-fix: a file of a record VibeSpace NEVER STORED (the search's "Around this message" sheet). The
 *  attachment route serves only a record of OURS (channel-attachments `fetchVerdict` rule 3 — the route is not a proxy),
 *  so a thumbnail there could only fail as "not found · Retry": nothing is asked, the chip names the file and says
 *  where to see it. No link, no Retry. */
function unsavedChip(a) {
  const pic = Att.isImage(a);
  const c = el('span', 'chanmsg-att chanmsg-att-unsaved');
  c.appendChild(pic ? icon('image', 11) : fileIcon(a.name, 16, 'chanmsg-att-type'));
  const named = a.name && !/^image$/i.test(String(a.name));
  c.appendChild(el('span', 'chanmsg-att-name', named ? a.name : pic ? t('image') : t('attachment')));
  c.appendChild(el('span', 'chanmsg-att-why', t('not saved — open the conversation to see it')));
  return c;
}

/** ONE picture: the thumbnail, its retry, its named refusal (see above). */
function thumbOf(a, url, { attempt = 0, retry = false, chipOf, onDrawn }) {
  const img = document.createElement('img');
  img.className = 'chanmsg-thumb';
  img.alt = a.name || t('image');
  img.loading = 'lazy';
  img.dataset.channelImage = a.id;
  img.onload = () => { if (img.naturalWidth > 0) { img.dataset.drawn = '1'; onDrawn && onDrawn(); } };
  img.onerror = () => { thumbFailed(img, a, url, attempt, { chipOf, onDrawn }).catch(() => {}); };
  img.onclick = () => showImageOverlay(img.src);
  img.title = t('Open the image');
  // OUR route, as a property — never markup; a retry is a NEW url (a refusal is `no-store`, but a
  // browser that kept it must not replay it) and the person's Retry asks past a remembered refusal
  img.src = `${url}&inline=1${attempt || retry ? `&n=${attempt}${retry ? '&retry=1' : ''}` : ''}`;
  return img;
}
async function thumbFailed(img, a, url, attempt, ctx) {
  if (!img.isConnected) return;
  let answer = null;
  try {
    const res = await fetch(`${url}&inline=1&n=${attempt}q`, { headers: { Accept: 'application/json' } });
    if (res.ok) { answer = { ok: true, mime: (res.headers.get('content-type') || '').split(';')[0].trim() }; try { await res.body?.cancel(); } catch {} }
    else { let j = {}; try { j = await res.json(); } catch {} answer = { ok: false, code: j.code || (res.status === 429 ? 'vendor-budget' : 'vendor-error'), retryAfterSec: j.retryAfterSec || Number(res.headers.get('retry-after')) || null, error: j.error || null, raw: j }; }
  } catch { answer = null; }
  if (!img.isConnected) return;
  const v = Att.thumbVerdict(answer, attempt);
  if (v.kind === 'retry') {
    const wait = waitChip(a, v.afterSec);
    img.replaceWith(wait);
    setTimeout(() => { if (wait.isConnected) wait.replaceWith(thumbOf(a, url, { ...ctx, attempt: attempt + 1 })); }, v.afterSec * 1000);
    return;
  }
  const chip = v.download ? ctx.chipOf() : refusedChip(a, url, v.code, answer, ctx);
  if (v.download) { chip.classList.add('chanmsg-att-nopreview'); chip.appendChild(el('span', 'chanmsg-att-why', attachmentReasonText('no-preview'))); }
  chip.dataset.refused = v.code;
  img.replaceWith(chip);
  // a picture that did not draw is REPORTED, never only drawn as a chip (the no-silent-failures law)
  try { track('event', 'chan-attachment-failed', { code: v.code }); } catch {}
}
/** "Loading the image — retrying in N s": the wait a budget / a back-off needs, said. */
function waitChip(a, sec) {
  const c = el('span', 'chanmsg-att chanmsg-att-wait');
  c.dataset.channelImage = a.id;
  c.appendChild(icon('hourglass', 11));
  c.appendChild(el('span', 'chanmsg-att-name', a.name || t('image')));
  c.appendChild(el('span', 'chanmsg-att-why', t('retrying in {s} s', { s: sec })));
  c.title = t('Loading the image — retrying in {s} s', { s: sec });
  return c;
}
/** The picture could not be fetched: its name, the reason in one word, the
 *  whole sentence in the title, and a Retry that asks past the remembered refusal. */
function refusedChip(a, url, code, answer, ctx) {
  const c = el('span', 'chanmsg-att chanmsg-att-failed');
  c.dataset.channelImage = a.id;
  c.appendChild(icon('image', 11));
  c.appendChild(el('span', 'chanmsg-att-name', a.name || t('image')));
  c.appendChild(el('span', 'chanmsg-att-why', attachmentReasonText(code)));
  const why = answer && !answer.ok ? routeErrorText({ code, error: answer.error, retryAfterSec: answer.retryAfterSec, read: !!(answer.raw && answer.raw.read) }) : attachmentReasonText(code);
  c.title = t('The image could not be loaded: {why}', { why });
  const again = el('button', 'chanmsg-att-retry', t('Retry'));
  again.type = 'button';
  again.dataset.channelRetry = a.id;
  again.onclick = (ev) => { ev.stopPropagation(); c.replaceWith(thumbOf(a, url, { ...ctx, attempt: 0, retry: true })); };
  c.appendChild(again);
  return c;
}

/** lane lark-system-records: an EMPTY vendor notice in the device's words, by its closed kind (src/channel-record.js SYSTEM_KINDS). */
function systemWords(kind) {
  if (kind === 'recall') return t('A message was recalled');
  if (kind === 'join') return t('Someone joined the chat');
  if (kind === 'leave') return t('Someone left the chat');
  if (kind === 'rename') return t('The chat was renamed');
  return t('A notice from the chat');
}

/** A SYSTEM LINE (a vendor's "X added Y to the group"): a record whose whole
 *  tree is `sys` blocks of the `system` kind. It is drawn as a centred dim line
 *  with its time — no avatar, no author head (the author did not SAY it) — and
 *  it never starts or continues an author's run. A seam row carries the flag. */
function isSysRow(rec) {
  if (!rec) return false;
  if (rec.sys === true) return true;
  if (rec.kind === 'system') return true;   // lane lark-system-records: a vendor notice (src/channel-record.js)
  const blocks = blocksOfRecord(rec);
  return Array.isArray(blocks) && blocks.length > 0 && blocks.every((b) => b && b.k === 'sys' && b.what === 'system');
}
/** The author's avatar (THE LOOK, channel-polish): initials on the author's
 *  stable hue — the self author in the accent; paint, the name is the head. */
function authorAvatar(rec) {
  const a = rec.author || {};
  // verify r3 (T2 ④): an author known only by a vendor id (`ou_…`, `cli_…`) has NO initials — the avatar shows '?' on the
  // author's stable hue; the id itself is still the head's text (a name the vendor never gave is shown as the id, not hidden)
  // lane channel-avatars: the person's picture over the initials (asked by the window's warm-up, swapped in place)
  const pic = a.id && rec.adapterId ? { account: String(rec.adapterId), author: String(a.id) } : null;
  return avatar({ name: a.display || a.name || '', key: authorKey(rec), self: !!a.isSelf, pic }, null, 'chanmsg-av');
}
/** lane lark-threads (B3–B5): the author head's TITLE — the vendor name when the head shows another (the owner's name /
 *  the organization's nickname), the profile's alternatives, "external to your organization", "your name for them". */
function authorTitle(a) {
  const x = a || {};
  const alt = x.alt && typeof x.alt === 'object' ? x.alt : {};
  const parts = [];
  if (x.name && (x.display || x.name) !== x.name) parts.push(x.name);
  for (const v of [alt.nickname, alt.enName, alt.jobTitle, alt.department]) if (v && v !== x.display && !String(x.display || '').includes(v) && !parts.includes(v)) parts.push(v);
  if (x.external) parts.push(t('external to your organization'));
  if (x.alias) parts.push(t('your name for them'));
  return parts.join(' · ');
}

/** ONE row. EVERYTHING is textContent — see rule 1. `cont` = a continuation
 *  of the previous author's run (no avatar, no head, tighter; its time shows
 *  on hover in the avatar's gutter). `base` = the conversation's route prefix
 *  (its attachments load through it). `folds` = the window's memory of which
 *  quotes the person opened. */
/** lane channel-record-revisions (owner 2026-10-13): a RECALLED message folds to ONE line — "{name} recalled a message ·
 *  {time}" with ▸ Show — and the KEPT content (dimmed, under "Recalled {time}") opens in place: the row keeps its spot
 *  in the conversation; nothing a peer does erases our copy. */
function renderRecalled(rec, opts) {
  const row = el('div', 'chanmsg chanmsg-recalled');
  row.dataset.at = String(rec.at || 0);
  row.dataset.author = authorKey(rec);
  row.dataset.vid = rec.vendorId || '';
  const au = rec.author || {};
  const line = el('div', 'chanmsg-recall-line');
  line.appendChild(icon('eraser', 12, 'chanmsg-recall-ic'));
  const words = el('span', 'chanmsg-recall-words', t('{name} recalled a message · {time}', { name: au.display || au.name || au.id || t('(no sender)'), time: stamp(rec.recalledAt) }));
  words.title = fullStamp(rec.recalledAt);
  line.appendChild(words);
  const tog = el('button', 'chanmsg-recall-tog');
  tog.type = 'button';
  const kept = renderRecord({ ...rec, recalledAt: null }, { ...opts, cont: true });
  kept.className = 'chanmsg-kept';
  for (const k of ['vid', 'at', 'author']) delete kept.dataset[k];
  kept.prepend(el('div', 'chanmsg-kept-note', t('Recalled {time} — VibeSpace keeps the content', { time: fullStamp(rec.recalledAt) })));
  const set = (open) => {
    kept.hidden = !open;
    tog.textContent = '';
    tog.append(icon(open ? 'chevronDown' : 'chevronRight', 10), document.createTextNode(open ? t('Collapse') : t('Expand')));
    tog.setAttribute('aria-expanded', String(open));
  };
  set(false);
  tog.addEventListener('click', (ev) => { ev.stopPropagation(); set(kept.hidden); });
  line.appendChild(tog);
  row.append(line, kept);
  row._kept = kept;   // B-54e3: a place that comes later is the kept message's (gainPlace)
  return row;
}
/** An EDITED message: the newest body is the row's; "Edited · {time} ▸ See {n} versions" lists every version with its
 *  time (oldest first, the original first — plain text, no diff). */
function versionsLine(vs) {
  const box = el('div', 'chanmsg-versions');
  const tog = el('button', 'chanmsg-versions-tog');
  tog.type = 'button';
  const list = el('ol', 'chanmsg-versions-list');
  vs.forEach((v, i) => {
    const li = el('li', 'chanmsg-version' + (i === vs.length - 1 ? ' chanmsg-version-cur' : ''));
    li.append(el('div', 'chanmsg-version-at', `${v.original ? t('Original') : t('Version {n}', { n: i + 1 })} · ${fullStamp(v.at)}`), el('div', 'chanmsg-version-text', v.text || ''));
    list.appendChild(li);
  });
  const set = (open) => {
    list.hidden = !open;
    tog.textContent = '';
    tog.append(icon('pencil', 10), document.createTextNode(`${t('Edited · {time}', { time: stamp(vs[vs.length - 1].at) })} `), icon(open ? 'chevronDown' : 'chevronRight', 10), document.createTextNode(open ? t('Hide versions') : t('See {n} versions', { n: vs.length })));
    tog.setAttribute('aria-expanded', String(open));
  };
  set(false);
  tog.addEventListener('click', (ev) => { ev.stopPropagation(); set(list.hidden); });
  box.append(tog, list);
  return box;
}
/** A row's head: the author as the owner reads them, a bot's mark, the time, a thread root's chip. */
function headOf(rec, ctx) {
  const head = el('div', 'chanmsg-head');
  // lane lark-threads (B3–B5): the head is the author as the owner reads them (`display`: the owner's own name › the
  // vendor's way), the vendor name the title; a click offers "Set a name…" (the VibeSpace 备注)
  const au = rec.author || {};
  const who = el('b', 'chanmsg-who', au.display || au.name || au.id || t('(no sender)'));
  who.dataset.authorId = au.id || '';
  who.dataset.vendorDisplay = au.vendorDisplay || au.name || au.id || '';
  who._author = au;
  { const tt = authorTitle(au); if (tt) who.title = tt; }
  if (ctx && typeof ctx.onAuthor === 'function' && au.id && !au.isSelf) {
    who.classList.add('chanmsg-who-btn');
    who.tabIndex = 0;
    who.setAttribute('role', 'button');
    who.addEventListener('click', (ev) => { ev.stopPropagation(); ctx.onAuthor(who._author || au, who); });
    who.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ctx.onAuthor(who._author || au, who); } });
  }
  const when = el('span', 'chanmsg-at', stamp(rec.at));
  when.title = fullStamp(rec.at);
  // D3 (lane channel-rich): a bot's name wears a small bot mark (the icon library's glyph — never an emoji)
  if (rec.author && rec.author.isBot) {
    const mark = icon('robot', 11, 'chanmsg-bot');
    mark.title = t('Bot');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', t('Bot'));
    head.append(who, mark, when);
  } else head.append(who, when);
  // W2 (lane channel-threads): a ROOT's thread chip — "N replies · last 5m", a click opens the pane (never inside the pane itself)
  if (ctx && !ctx.inPane && rec.place) { const chip = threadChip(rec.place, { onOpen: (th) => ctx.onOpenThread && ctx.onOpenThread(th, chip) }); if (chip) head.appendChild(chip); }
  if (rec.raw && rec.raw.synthetic) {
    // A scraped source mints its own key. Saying so on the row is the same
    // honesty the freshness chip owes: the reader should know which evidence
    // this line came from.
    const s = el('span', 'chanmsg-syn', t('scanned'));
    s.title = t('This message has no vendor id — the adapter minted a stable key from its content.');
    head.appendChild(s);
  }
  return head;
}
/** W1 (lane channel-threads): the QUOTE LINE of what a reply answers (a click jumps to it) and, for a reply the main list shows inside a
 *  thread, the dim "in thread" tag (a click opens the pane on its root) — null when the place draws neither. In the pane a reply to the
 *  ROOT carries no quote (the root is right above it); a nested reply does. */
function placeLineOf(rec, ctx) {
  const q = rec.place.quote && !(ctx.inPane && rec.place.quote.of === ctx.rootVid) ? quoteLine(rec.place, { onJump: (vid, place) => ctx.onJump && ctx.onJump(vid, place) }) : null;
  const tag = !ctx.inPane ? inThreadTag(rec.place, { onOpen: (th) => ctx.onOpenThread && ctx.onOpenThread(th, tag) }) : null;
  if (!q && !tag) return null;
  const line = el('div', 'chanmsg-placeline');
  if (q) line.appendChild(q);
  if (tag) line.appendChild(tag);
  return line;
}
function renderRecord(rec, { cont = false, base = null, folds = null, mail = null, ctx = null, unsaved = false } = {}) {
  const sys = isSysRow(rec);
  if (rec.recalledAt && !sys) return renderRecalled(rec, { cont, base, folds, mail, ctx, unsaved });
  const self = !!(rec.author && rec.author.isSelf);
  const row = el('div', 'chanmsg' + (sys ? ' chanmsg-sysrow' : cont ? ' chanmsg-cont' : '') + (rec.author && rec.author.isBot ? ' chanmsg-agent' : '') + (self && !sys ? ' chanmsg-self' : ''));
  row.dataset.at = String(rec.at || 0);
  row.dataset.author = sys ? '' : authorKey(rec);
  row.dataset.vid = rec.vendorId || '';
  const full = fullStamp(rec.at);
  if (sys) {
    const body = renderBlocks(rec.kind === 'system' ? [{ k: 'sys', what: 'system', text: rec.text || systemWords(rec.systemKind) }] : blocksOfRecord(rec), { t, folds, foldKey: rec.vendorId || rec.id || '', fallbackText: rec.text || '' });
    row.appendChild(body);
    const when = el('span', 'chanmsg-at', stamp(rec.at));
    when.title = full;
    row.appendChild(when);
    return row;
  }
  if (!cont) {
    row.append(authorAvatar(rec), headOf(rec, ctx));
  } else {
    // a continuation line's own time, shown on hover (the run's head says the first)
    const when = el('span', 'chanmsg-at chanmsg-at-hover', stamp(rec.at));
    when.title = full;
    row.appendChild(when);
  }
  // lane message-facts (B-f066): the message's FACTS under the head (a continuation row too — a mail's recipients differ
  // per message); facts that are only chips sit beside the time
  {
    const fx = renderFacts(rec, { folds, ask: ctx && ctx.askFacts });
    const head = fx && !cont ? row.querySelector(':scope > .chanmsg-head') : null;
    if (fx && head && fx.classList.contains('chanmsg-facts-inline')) head.appendChild(fx); else if (fx) row.appendChild(fx);
  }
  // verify r1 #14 (int248 r2): a webhook call whose body was over 8 KiB says so on its card (design §5: the raw keeps the first 8 KiB)
  { const cut = rawCutText(rec.raw, { t }); if (cut) row.appendChild(el('div', 'chanmsg-rawcut', cut)); }
  // W1 (lane channel-threads): the quote line, the "in thread" tag
  { const line = ctx && rec.place ? placeLineOf(rec, ctx) : null; if (line) row.appendChild(line); }
  // THE BODY: the record's typed tree (else the generic rung over its text)
  // through the ONE renderer — a picture the tree places is drawn in place
  const blocks = blocksOfRecord(rec);
  const atts = Array.isArray(rec.attachments) ? rec.attachments.filter((a) => a && a.id) : [];
  const placed = new Set();
  const body = renderBlocks(blocks, {
    t, folds, foldKey: rec.vendorId || rec.id || '', fallbackText: rec.text || '',
    attachment: (id) => {
      const a = base || unsaved ? atts.find((x) => x.id === id) : null;
      if (!a) return null;
      if (unsaved) { placed.add(id); return unsavedChip(a); }   // a record never stored: the named chip, nothing asked
      placed.add(id);
      return attachmentNode(rec, a, base);
    },
  });
  row.appendChild(body);
  if (Array.isArray(rec.versions) && rec.versions.length > 1) row.appendChild(versionsLine(rec.versions));   // lane channel-record-revisions
  // D2 (lane channel-rich): a mail's formatted body — the sandboxed frame's slot (the text body stays for Plain text)
  // — ABOVE the text body (naive-user verify 2026-09-28: appended after it, the Formatted | Plain text bar sat
  // above the frame but UNDER the text once Plain text was pressed — the control jumped away from the pointer)
  const slot = mail ? mail.slotFor(rec, row) : null;
  if (slot) row.insertBefore(slot, body);
  row._body = slot || body;   // B-54e3: a place that comes later is drawn right above it (gainPlace)
  // what the tree did not place (a mail's attachments, a fixture's files) goes in the strip below
  for (const id of placedAttachments(blocks)) if (atts.some((a) => a.id === id)) placed.add(id);
  const rest = renderAttachments(rec, base, { skip: placed, unsaved });
  if (rest) row.appendChild(rest);
  // W3 (lane channel-threads): the REACTION STRIP — chips keyed by key, only where the message HAS reactions
  if (ctx) { const strip = renderReactionStrip(rec, ctx.strip(rec)); if (strip) row.appendChild(strip); }
  row._place = rec.place || null;
  row._author = rec.author || null;   // lane channel-window-tidy: the facts a later ask fills name the sender (From) too
  // lane reaction-hover: THE ACTION BAR — an overlay at the right edge (CSS), last in the row so the keyboard reaches it
  // after the message's own controls; `_acts` = the row's actions NOW (a re-sync after the offers change, the phone's
  // long-press menu)
  if (ctx && ctx.bar) {
    row._acts = () => ctx.bar(rec, ctx, row);
    const bar = renderMsgBar(row._acts());
    if (bar) row.appendChild(bar);
    // lane channel-touch-menu: the row's MENU = the bar's actions + Copy text; on a touch-first device the words are
    // selectable (a long press = a selection), so a … button opens it
    row._menu = () => menuActs(row._acts(), rec);
    if (isTouchFirst() && row._menu().length) row.appendChild(renderMsgMore((b) => { const r = b.getBoundingClientRect(); msgActionMenu(r.left, r.bottom + 2, row._menu(), row.querySelector(':scope > .chanmsg-head') || row); }));
  }
  return row;
}
/** The menu's actions (PURE `msgMenuActions`): the bar's own, then Copy text — the WHOLE message, as the chat's menu. */
function menuActs(acts, rec) {
  const words = String((rec && rec.text) || '');
  return msgMenuActions(acts.map((a) => a.id), { text: words }).map((id) => acts.find((a) => a.id === id) || (id === 'copy' ? { id, label: t('Copy text'), run: () => { copyText(words); showToast(t('Copied')); } } : null)).filter(Boolean);
}
/** A day separator: a centred pill on a hairline. */
export function daySeparator(ms) {
  const d = el('div', 'chanmsg-day');
  d.appendChild(el('span', 'chanmsg-day-label', dayLabel(ms)));
  d.dataset.day = dayKey(ms);
  return d;
}

/** lane gmail-draft-not-a-message (fleet feedback fb-9aa1d3bd1e: an unsent Gmail draft sat at the top of its thread, dated and
 *  addressed like a sent mail): THE DRAFTS SECTION — drawn after the thread's last message, never at a draft's date. Each
 *  standing draft is ONE row: "Draft · not sent", when it was saved, its words (dimmed) — no avatar, no author head, no
 *  To / Cc (it went to nobody), no message bar (nothing answers or reacts to it). A draft in the Trash is never drawn: one
 *  dim count line says how many. `view` = `draftsOf(records)`; null when there is nothing to draw. */
function renderDraftSection(view) {
  const v = view || {};
  const drafts = Array.isArray(v.drafts) ? v.drafts : [];
  const trashed = Number(v.trashed) || 0;
  if (!drafts.length && !trashed) return null;
  const sec = el('div', 'chandrafts');
  for (const d of drafts) {
    const row = el('div', 'chandraft');
    row.dataset.draftVid = d.vendorId || '';
    const head = el('div', 'chandraft-head');
    head.appendChild(icon('pencil', 12, 'chandraft-ic'));
    head.appendChild(el('b', 'chandraft-tag', t('Draft · not sent')));
    const when = el('span', 'chandraft-at', t('saved {time}', { time: stamp(d.at) }));
    when.title = fullStamp(d.at);
    head.appendChild(when);
    row.appendChild(head);
    if (d.text) row.appendChild(el('div', 'chandraft-text', d.text));
    sec.appendChild(row);
  }
  if (trashed) sec.appendChild(el('div', 'chandraft-gone', trashed === 1 ? t('1 deleted draft') : t('{n} deleted drafts', { n: trashed })));
  return sec;
}

/**
 * Open (or focus) the window for ONE conversation. Singleton PER CONVERSATION
 * — the registry's `singleton` flag is per KIND, which is not what we want:
 * two different conversations are two windows, the same one twice is not.
 */
/** design 010 (B-c9be): THE WINDOW'S OWN ROW RENDERER for the search dialog's "around this message" sheet — the
 *  vendor's records around a found message (never stored), each a `renderRecord` row (a run of one author folds like
 *  the window's), the found one marked. Everything textContent, like every row. lane around-sheet-fix: NEVER STORED ⇒
 *  `unsaved` (a file is a named chip — our attachment route serves only our records), a day separator where the day
 *  changes, and the caller puts the rows in a `.chanwin-list` (the gutter + padding the row lays out against).
 *  `gaps` (row B-d9d2) = what is missing between two of them, said where the window says it: right before the later one, above its day. */
export function renderAroundRows(records, { focus = null, gaps = [] } = {}) {
  const out = [];
  let prev = null;
  const view = draftsOf(Array.isArray(records) ? records : []);   // lane gmail-draft-not-a-message: the drafts apart, after the last message
  for (const rec of view.messages) {
    if (!rec) continue;
    // the window's DAY SEPARATOR too (lane around-sheet-fix): the vendor's history reaches back years — a bare "10:12" says nothing
    const gap = gaps.find((s) => s.before === rec.vendorId);
    if (gap) out.push(gapLine(gap));
    if (!prev || dayKey(prev.at) !== dayKey(rec.at)) out.push(daySeparator(rec.at));
    const cont = !!(!gap && prev && prev.author && rec.author && prev.author.id === rec.author.id && dayKey(prev.at) === dayKey(rec.at) && Number(rec.at) - Number(prev.at) < 5 * 60e3);
    const row = renderRecord(rec, { cont, unsaved: true });
    if (focus && rec.vendorId === focus) row.classList.add('chanmsg-found');
    out.push(row);
    prev = rec;
  }
  const ds = renderDraftSection(view);
  if (ds) out.push(ds);
  return out;
}

export function openChannelWindow(app, adapterId, convId, opts = {}) {
  // `_openSpec` is where WindowManager.createWindow parks it (window.js:125) —
  // the underscore is the storage, not a private we are reaching around.
  const key = `${adapterId}/${convId}`;
  for (const [id, w] of app.wm.windows || []) {
    const spec = w && w._openSpec;
    if (spec && spec.action === 'openChannel' && `${spec.adapterId}/${spec.convId}` === key) {
      app.wm.revealWindow(id, { replay: !!opts.syncId });
      if (opts.jump && typeof w._chanJump === 'function') w._chanJump(opts.jump);   // .212: a search hit — the open window jumps to it
      return w;
    }
  }
  const winInfo = app.wm.createWindow({
    title: t('Channel'), type: 'channel', syncId: opts.syncId,
    openSpec: { action: 'openChannel', adapterId, convId },
    width: 520, height: 560,
  });

  const root = el('div', 'chanwin');
  winInfo.content.appendChild(root);

  const bar = el('div', 'chanwin-bar');
  const list = el('div', 'chanwin-list');
  // FOCUSABLE, LIKE THE CHAT VIEW'S LIST (verify round 4): a click on a row lands the keyboard's scrolling here,
  // so PageUp / Home / ArrowUp reach the list's own keydown — without a tabIndex the keys scrolled the list from
  // `body` and its keydown listener never fired: a keyboard reader who reached the top never paged (never in the
  // tab order: -1)
  list.tabIndex = -1;
  const foot = el('div', 'chanwin-foot');
  // lane channel-threads: the list + its composer are ONE column; the thread pane sits beside it (desktop) or over
  // it (phone) inside the split — the bar spans both
  const split = el('div', 'chanwin-split');
  const main = el('div', 'chanwin-main');
  const rxNote = el('div', 'chanwin-rx-note');
  rxNote.hidden = true;
  main.append(list, rxNote, foot);
  split.appendChild(main);
  root.append(bar, split);
  // an agent GROUP is a different object behind the same window type (g3)
  if (isGroupConv(adapterId)) { root.classList.add('chanwin-group'); return openGroupWindow(app, winInfo, convId, { bar, list, foot }); }

  // THE PAGE BOUNDARY IS A RECORD, NOT AN INSTANT (r2). `at` is not unique —
  // a Lark burst shares a millisecond, Gmail's `internalDate` is
  // second-derived — so paging on the timestamp alone made every record of
  // such a group at or after a boundary permanently unreachable.
  let oldest = null, oldestId = null;
  /** The conversation summary the last render drew — the ONLY thing the
   *  pointer handler consults, so it never POSTs about a stale unread. */
  let lastConv = null;
  /** The account view the last render drew (its `reactionsGrant` words the `+` chip's title). */
  let lastAdapter = null;
  const accountOf = () => lastAdapter;
  /** §25: THE WINDOW'S MEMORY — which quotes / signatures the person opened
   *  (per record, re-applied on every repaint) and which records are drawn
   *  (a broadcast APPENDS the new ones; it never rebuilds a row the person
   *  is reading). */
  const folds = new Map();
  const drawn = new Set();
  /** lane gmail-draft-not-a-message: the drafts the pages carried (vendorId → record) and the account's own SENT mail drawn
   *  (the instants a later send stands for an earlier draft) — the drafts section is re-derived from both (`draftsOf`). */
  const draftsSeen = new Map();
  const sentSeen = [];
  /** §25 (verify round): the composer's text across a footer rebuild — a
   *  disconnect flips the footer to the read-only line; the words the person
   *  typed come back with the composer after the re-authorization. */
  let heldDraft = '';
  // lane compose-chip-open: the live composer's files — destroyed (its blob URLs revoked) at a rebuild and at close
  let liveFiles = null;
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { if (liveFiles) liveFiles.destroy(); liveFiles = null; }, { once: true });

  async function renderBar() {
    const r = await fetchJson(`/api/channels/${encodeURIComponent(adapterId)}/${encodeURIComponent(convId)}`);
    bar.textContent = '';
    if (!r || r.error) {
      bar.appendChild(el('div', 'chanwin-err', (r && r.error) || t('This conversation is not available.')));
      lastConv = null;
      return null;
    }
    const c = r.conversation;
    lastConv = c;
    lastAdapter = r.adapter || null;
    syncBars();   // lane reaction-hover: the drawn bars follow the offers (keyed — a no-op while nothing changed)
    // The MANAGER owns titles (`wm.setTitle` updates the bar, the taskbar
    // and a tab label). `winInfo.setTitle?.(…)` was a permanent no-op (r3):
    // the winInfo literal has no such member, so every channel window read
    // "Channel" and two open conversations were indistinguishable — the same
    // silent-optional-call shape as the `off?.()` r2 removed.
    const shownTitle = c.title || chanCaps.untitledText(c.kind, { t });   // lane lark-search-poll: never the raw vendor id
    app.wm.setTitle(winInfo.id, shownTitle);
    // THE LOOK (channel-polish): the conversation's avatar, then ONE column —
    // the title row (title · the access chip · ⋯) over the meta line; on a
    // phone the bar is one line (the avatar and the meta line hidden by CSS)
    // B-5fe1: the account's badge — its hue is a function of the WHOLE account list the route names
    const badge = accountBadges(r.accounts || (lastAdapter ? [lastAdapter] : [])).get(adapterId) || null;
    bar.appendChild(convAvatar({ key: `${adapterId}/${convId}`, title: shownTitle, kind: c.kind, badge, glyph: offersPaths(lastAdapter) ? 'robot' : null }, null, 'chanwin-av'));
    const headCol = el('div', 'chanwin-head');
    bar.appendChild(headCol);
    const titleRow = el('div', 'chanwin-title-row');
    titleRow.appendChild(el('b', '', shownTitle));
    // the ONE control at title height: the row menu (the panel's contribution
    // menu, same ctx) — Mark read / Refresh now / Refresh every ▸ / Assign & filter… / Reach & policy…
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'icon-btn';
    more.title = t('More actions');
    more.appendChild(icon('more', 13));
    more.onclick = (ev) => { ev.stopPropagation(); const rr = more.getBoundingClientRect(); showContextMenu(rr.left, rr.bottom + 2, menuItems('channel-row', { app, conv: c, inWindow: true })); };
    titleRow.appendChild(more);
    headCol.appendChild(titleRow);
    const bits = [c.adapterLabel || c.adapterId];   // the adapter's LABEL, never its id (a3 i18n)
    if (c.participants) bits.push(c.participants);
    const fresh = chanCaps.freshnessText(c.freshness, { t });
    if (fresh) bits.push(fresh);
    // the owner's override, said where it applies (2026-09-26)
    if (c.refresh && c.refresh.every !== 'paused') bits.push(t('refresh set to every {age}', { age: chanCaps.humanAge(c.refresh.every) }));
    const meta = el('div', 'chanwin-meta', bits.join(' · '));
    meta.title = t('How fresh this row is — the lane actually carrying it, not the one the adapter declares.');
    headCol.appendChild(meta);
    headCol.appendChild(touchedByRow(app, winInfo, adapterId, convId));   // §26: ONE node per window (created once, re-appended by every repaint) — under the meta line, in the head column (the .195 merge: channel-render moved the meta into it)
    // P2: the assignment IN EFFECT as a CHIP (every conversation is fetched
    // since 2026-09-26, so every one can wake somebody); inherited from the
    // account or a rule it is dim and says so; it opens the editor.
    {
      const held = !!(c.stats && c.stats.lastWake && c.stats.lastWake.ok === false), waits = held && c.stats.lastWake.waits === true;
      const inherited = !!(c.assignment && c.assignment.source && c.assignment.source !== 'conversation');
      const chipEl = document.createElement('button');
      chipEl.type = 'button';
      chipEl.className = 'chan-assign-chip' + (c.assignment ? (held && !waits ? ' chan-warn' : '') : ' chan-assign-none') + (inherited ? ' chan-assign-inherited' : '');
      chipEl.dataset.channelAssign = '1';
      chipEl.appendChild(icon(c.assignment ? 'filter' : 'plus', 10));
      // unassigned: the chip is the VERB (short); the fact rides its tooltip
      chipEl.appendChild(el('span', '', c.assignment ? assignmentSummary(c) + (held ? ' · ' + (waits ? t('last wake waits, goes by itself') : t('last wake held')) : '') : t('Grant access…')));
      const why = held ? { why: chanCaps.wakeRefusalText(c.stats.lastWake.refused, { t }) || c.stats.lastWake.why || '' } : null;
      chipEl.title = held ? (waits ? t('Last wake waits and goes by itself: {why}', why) : t('Last wake was held or stashed: {why}', why)) : (c.assignment ? `${assignmentSummary(c)} — ${t('Grant access… / Notify…')}` : t('No agent has access here — nobody sees it, nobody is woken.'));
      chipEl.onclick = () => showAssignFilterDialog(app, c);
      if (!c.assignment) chipEl.setAttribute('aria-label', t('Grant access…'));
      // aligned on the title row, before ⋯ (the title keeps its share; the chip ellipsizes, its whole text in the tooltip)
      titleRow.insertBefore(chipEl, more);
    }

    // lane webhook-l2-ui: A PATH (the account's capability row declares an inbound door) — Callers… and Send a message…,
    // then the path's wake budget: "path <slug>: N / M wakes this hour", once spent the ENGINE's own refusal words
    if (offersPaths(lastAdapter)) {
      const wh = el('div', 'chanwin-wh');
      const cb = btn(t('Callers…'), () => showCallersDialog(app, convId, { adapterId, title: shownTitle }), 'chanwin-wh-btn');
      cb.prepend(icon('robot', 11)); cb.dataset.whCallersOpen = '1';
      const sb = btn(t('Send a message…'), () => showSendToCallersDialog(app, convId, { title: shownTitle }), 'chanwin-wh-btn');
      sb.prepend(icon('send', 11)); sb.dataset.whSendOpen = '1';
      wh.append(cb, sb);
      const wb = c.wakeBudget;
      if (wb) { const b = el('span', 'chanwin-wh-budget' + (wb.spent ? ' chan-warn' : ''), wb.spent && wb.why ? wb.why : budgetText(convId, wb)); b.dataset.whBudget = wb.spent ? 'spent' : 'ok'; wh.appendChild(b); }
      headCol.appendChild(wh);
    }
    // lane channel-threads (§2.4 / §9): READING reactions needs a permission this account's sign-in does not hold —
    // ONE short line says what unlocks it (the scope, the console step where declared) with the fix right there,
    // exactly like the send line; keyed so a repaint that changes nothing leaves it alone
    drawRxNote(c, r.adapter || null);
    // the vocabulary (a declaration — no vendor call) is loaded ONCE per window where reactions show: a strip drawn
    // before the server had it (the first page after a boot) shows `:key:` until then — re-faced in place
    if (!vocabAsked && c.reactionCaps && c.reactionCaps.read !== 'none' && c.offers && (c.offers.react || c.offers.readReactions)) {
      vocabAsked = true;
      loadEmojiSet(adapterBase).then((set) => { refaceStrips(list, set, adapterBase); if (pane) refaceStrips(pane.rows(), set, adapterBase); }).catch(() => { vocabAsked = false; });
    }
    // The send half by the capability row (g3): DIRECT as you, the proposal
    // path when only the bot identity is offered, or NOT offered WITH its
    // reason (never silence).
    const cm = composerMode({ conv: c });
    // §25: THE FOOTER IS KEYED BY WHAT IT SAYS — a repaint whose composer mode,
    // words and fix are unchanged leaves it alone (a draft being typed survives
    // every broadcast); a change (a re-authorization, a disconnect) rebuilds it
    // and carries the typed text over into the new composer
    const ad0 = r.adapter || {};
    const footKey = JSON.stringify([cm.mode, cm.why || null, (c.offers && c.offers.sendAsUser && c.offers.sendAsUser.why) || null, !!ad0.sendStartsTurn, ad0.sendForm || null, !!ad0.connectable, ad0.id || null, ad0.sendGrant ? ad0.sendGrant.missing : null, c.policy ? c.policy.mode : null, !!ad0.replyAll, ad0.sendAttachments ? ((c.offers && c.offers.sendAttachment) || {}).why || 'files' : null]);
    if (foot.dataset.footKey === footKey && foot.firstChild) { drawQuote(); return c; }   // lane webhook-l2-ui: the caller line follows the path's callers
    // a draft being typed is HELD across every rebuild — including the flip to the
    // read-only line (a disconnect mid-sentence) — and restored when the composer returns
    // (in this tab's memory: while no box shows it, a stale page's reload does not wait for it — the law's «gone»)
    const typed = (foot.querySelector('textarea') || {}).value || heldDraft;
    heldDraft = typed;
    foot.dataset.footKey = footKey;
    if (liveFiles) { liveFiles.destroy(); liveFiles = null; }
    if (cm.mode === 'direct' || cm.mode === 'propose') {
      const direct = cm.mode === 'direct';
      // r3: a send that STARTS A TURN (the adapter declares `sendStartsTurn` —
      // the built-in Agents adapter's send wakes that agent) says its cost
      // before the click and echoes it with the Send (`expectWakes`)
      const wakes = r.adapter && r.adapter.sendStartsTurn ? 1 : 0;
      const comp = el('div', 'chanwin-composer');
      comp.dataset.channelSend = '1';
      const ta = document.createElement('textarea');
      ta.placeholder = direct ? t('Write a message — it is sent at once, as you') : t('Write a reply…');
      ta.rows = 2;
      ta.value = typed;
      if (typed) markTyped(ta);   // the person's own words, carried into the rebuilt box: they still hold a stale page's reload
      autosizeEditor(ta, { minRows: 2 });   // a held draft opens at its size (the empty box keeps its two rows)
      const row = el('div', 'chanwin-composer-row');
      // lane owner-composer-attach: the owner's own send carries files where the adapter declares them — lane
      // composer-file-only-send: in PROPOSE mode too (the files ride the proposal, the same store as an agent's --attach)
      const cf = ad0.sendAttachments && c.offers && c.offers.sendAttachment && (c.offers.sendAttachment.offered || c.offers.sendAttachment.why === 'attachments-not-sendable')
        ? createComposeFiles({ app, comp, ta, row, caps: ad0.sendAttachments, offer: c.offers.sendAttachment, account: { id: ad0.id || adapterId, label: ad0.label || null } }) : null;
      liveFiles = cf;
      // §25 (the owner: the footer was "a long sentence"): ONE SHORT LINE — how
      // this send goes out, by the adapter's declared form (`sendForm`, never
      // its id) — and the policy sentence behind the ⓘ beside it. A send that
      // WAKES an agent keeps its cost in the line itself (money is never hidden).
      const sendForm = (r.adapter && r.adapter.sendForm) || 'direct';
      const pol = direct
        ? (wakes ? t('Sent at once, as you — it wakes this agent: 1 billed turn.') : sendForm === 'draft' ? t('Drafted and sent as you') : t('Sent at once, as you'))
        : t('Proposed — sending as you is not offered here');
      const polWhy = direct
        ? t('Sent at once, as you — no policy, no approval. The outbox holds only replies an agent drafts.')
        : `${t('Sending as you is not offered here ({why})', { why: chanCaps.sendWhyText(cm.why, { t }) })} — ${c.policy && c.policy.mode === 'direct' ? t('Policy: direct — your reply is sent at once unless a guard (link, attachment, off-hours) sends it to the outbox for approval.') : t('Policy: review — your reply waits in the outbox for your approval.')}`;
      const note = el('div', 'chanwin-note' + (wakes && direct ? ' chan-warn' : ''));
      note.appendChild(el('span', 'chanwin-note-text', pol));
      if (!wakes) {
        const info = el('span', 'chanwin-note-info');
        info.appendChild(icon('info', 11));
        info.title = polWhy;
        info.tabIndex = 0;
        info.setAttribute('aria-label', polWhy);
        note.appendChild(info);
      }
      note.title = polWhy;
      // B-a085: mail answers EVERYONE on the newest message when "Reply all" is ticked (its To + Cc, without you —
      // resolved by the server, in the thread); unticked = the sender only, as before
      let allBox = null;
      if (ad0.replyAll && !offersPaths(ad0)) {   // lane webhook-l2-ui: a path's reply goes to ONE caller — never "all"
        const lab = el('label', 'chanwin-reply-all');
        allBox = document.createElement('input');
        allBox.type = 'checkbox';
        allBox.dataset.channelReplyAll = '1';
        lab.title = t('Reply to everyone on the newest message (its To and Cc), in the same thread');
        lab.append(allBox, document.createTextNode(' ' + t('Reply all')));
        row.appendChild(lab);
      }
      const sendBtn = btn(direct ? t('Send') : t('Propose'), null, 'mounts-btn-primary');
      if (direct) { sendBtn.dataset.channelDirect = '1'; sendBtn.prepend(icon('send', 11)); } else sendBtn.dataset.channelPropose = '1';
      sendBtn.onclick = async () => {
        const text = ta.value.trim();
        const files = cf ? cf.sending() : [];
        // lane composer-file-only-send: files alone go where the channel carries a file by itself (else the box said so)
        if (!text && (!files.length || cf.needsText())) {
          if (cf && cf.count()) showToast(files.length ? t('Write a line to go with the files') : t('None of these files can be sent here — each one says why'), { type: 'warn' });
          return;
        }
        if (cf && cf.shape()) { showToast(t('Here a file is its own message — send the text first, then the files'), { type: 'warn' }); return; }
        sendBtn.disabled = true;
        // lane reaction-hover: a QUOTE picked from a message's action bar rides as the reply's placement (the engine's
        // PURE verdict re-judges it — a refusal is worded by its code and keeps both the words and the quote)
        const q = quoteTarget;
        const r2 = await fetchJson(`/api/channels/${encodeURIComponent(adapterId)}/${encodeURIComponent(convId)}/${direct ? 'send' : 'propose'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, expectWakes: wakes, ...(files.length ? { attachments: files } : {}), ...(q ? { replyTo: q.vid, placement: 'quote' } : {}), ...(allBox && allBox.checked ? { replyAll: true } : {}) }) });
        sendBtn.disabled = false;
        if (!r2 || r2.error) { showToast(routeErrorText(r2), { type: 'error' }); return; }
        const st = r2.proposal && r2.proposal.state;
        // B-54e3 (主开发 r16209 D): refused after its row stood: the words, the files and the quote stay too, as in a thread's box
        if (st === 'failed') { showToast(t('The channel refused the send: {error}', { error: (r2.proposal && r2.proposal.reason) || '' }), { type: 'error' }); return; }
        ta.value = '';
        ta._autosize.fit();
        heldDraft = '';
        if (q && quoteTarget === q) { quoteTarget = null; drawQuote(); }
        if (files.length) {
          // lane owner-composer-attach: the receipt names what landed — in the window (the line above the box) AND as a toast
          cf.clear();
          const said = st === 'sent' ? composeReceiptText(r2.proposal, files.length) : null;
          let rl = comp.querySelector('.chanwin-compose-receipt');
          if (said) { if (!rl) { rl = el('div', 'chanwin-compose-receipt'); comp.prepend(rl); } const partly = composeMissed(r2.proposal).length > 0; rl.textContent = said; rl.classList.toggle('chan-warn', partly); rl.dataset.channelReceipt = partly ? 'partly' : 'sent'; showToast(said, { type: partly ? 'warn' : 'success' }); return; }
        }
        // the policy's reasons are an ENUM — worded through the card's own `reasonLabel` (a3 i18n)
        if (st === 'unknown') showToast(t('The send left but its answer was lost — check the conversation on the platform'), { type: 'warn' });
        else if (st === 'sending' && r2.proposal.held) showToast(P.outcomeText(P.outcomeOf(r2.proposal), { t }), { type: 'info' });   // lane lark-send-hold: it waits the vendor's reset
        else if (st === 'sent' && allBox && allBox.checked && r2.proposal.replyEnvelope) showToast(t('Sent to {to}', { to: [r2.proposal.replyEnvelope.to, r2.proposal.replyEnvelope.cc].filter(Boolean).join(', ') }));
        else showToast(st === 'sent' ? t('Sent') : st === 'awaiting-approval' ? t('Held in the outbox for your approval ({why})', { why: ((r2.decision && r2.decision.reasons) || []).map(reasonLabel).join('; ') }) : t('Proposal {state}', { state: st || '?' }));
      };
      ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && enterSubmits(e)) { e.preventDefault(); sendBtn.click(); } });
      row.prepend(note);
      row.appendChild(sendBtn);
      comp.append(...(cf ? [cf.box] : []), voiceField(ta, attachDictation(ta)), row);
      // lane webhook-l2-ui: a reply on a path goes to a CALLER — named under the box (drawQuote words it)
      if (offersPaths(ad0)) { const to = el('div', 'chanwin-wh-to'); to.dataset.whTo = '1'; comp.appendChild(to); }
      foot.textContent = '';
      foot.appendChild(comp);
      drawQuote();   // a quote picked before this rebuild (a re-authorization, a policy change) comes back with the box
    } else {
      // NO composer element at all — the P0 exit condition.
      foot.textContent = '';
      const ro = el('div', 'chanwin-readonly');
      if (heldDraft) ro.dataset.channelDraftHeld = '1';   // the typed words are kept for the composer's return
      const why = (c.offers && c.offers.sendAsUser.why) || 'unknown';
      const a = r.adapter || null;
      if (why === 'send-scope-not-granted' && a && a.connectable) {
        // §25 (the owner's screenshot: a paragraph where one line belongs): the
        // account's sign-in lacks the send permission — ONE short sentence and
        // the fix RIGHT THERE (the account's own re-authorize dialog)
        ro.dataset.channelReadonly = 'reauth';
        // lane channel-row-notices: what the re-authorization adds (the permission by name) and what works now (reading)
        ro.appendChild(el('span', '', chanCaps.reauthWhyText('read-only', why, { scopes: a.sendGrant && Array.isArray(a.sendGrant.missing) ? a.sendGrant.missing : [] }, { t }).text));
        const fix = btn(t('Re-authorize'), async () => {
          const d = await fetchJson('/api/channels?scope=accounts');   // design 008: the accounts, never the rows
          if (!d || d.error) { showToast(routeErrorText(d), { type: 'error' }); return; }
          const acct = (d.adapters || []).find((x) => x.id === a.id) || a;
          showReauthAccountDialog(app, acct, { kinds: d.kinds || [] });
        }, 'mounts-btn-primary');
        fix.dataset.channelReauth = a.id;
        ro.appendChild(fix);
        // the app-console step, ONLY where the account's adapter DECLARES one
        // (Lark: a scope the app itself lacks cannot be granted by a consent)
        // and only for the scopes this account does not hold
        const g = a.sendGrant;
        if (g && g.console && Array.isArray(g.missing) && g.missing.length) {
          const step = el('div', 'chanwin-readonly-step', t('First enable {scopes} in the {vendor} app and publish a version.', { scopes: g.missing.join(' + '), vendor: a.vendor ? t(a.vendor) : (a.label || a.kind) }));
          step.dataset.channelConsoleStep = '1';
          ro.appendChild(step);
        }
      } else {
        // lane gmail-reply-known: a row being resolved reads "Checking…"; a REFUSED lookup names why, when it is
        // asked again, and offers Retry (+ Re-authorize where the sign-in is the fix) — never "not known yet" for ever
        const fm = chanCaps.sendFoot(c.convCaps, why, { t, vendor: a && a.vendor ? t(a.vendor) : ((a && (a.label || a.kind)) || ''), checking: c.convCapsChecking === true });
        if (fm) {
          ro.dataset.channelReadonly = fm.state;
          ro.appendChild(el('span', '', fm.text));
          if (fm.retry) {
            const again = btn(t('Retry'), async () => {
              again.disabled = true;
              const d = await fetchJson(`/api/channels/${encodeURIComponent(adapterId)}/${encodeURIComponent(convId)}/caps`, { method: 'POST' });
              again.disabled = false;
              if (!d || d.error) showToast(routeErrorText(d), { type: 'error' });
            });
            again.dataset.channelCapsRetry = '1';
            ro.appendChild(again);
          }
          if (fm.reauth && a && a.connectable) {
            const fix = btn(t('Re-authorize'), async () => {
              const d = await fetchJson('/api/channels?scope=accounts');
              if (!d || d.error) { showToast(routeErrorText(d), { type: 'error' }); return; }
              showReauthAccountDialog(app, (d.adapters || []).find((x) => x.id === a.id) || a, { kinds: d.kinds || [] });
            }, 'mounts-btn-primary');
            fix.dataset.channelReauth = a.id;
            ro.appendChild(fix);
          }
        } else {
          // P4: the reason in words, never a bare code
          ro.appendChild(el('span', '', t('Read-only here ({why})', { why: chanCaps.sendWhyText(why, { t }) })));
        }
      }
      foot.appendChild(ro);
    }
    return c;
  }

  /** The words for "reading reactions needs a sign-in" on this account — the line above the list and the `+` chip's
   *  title say the SAME sentence (channel-caps' reactWhyText: the vendor's refusal by name, else one Re-authorize). */
  function rxReadText(a) {
    const g = a && a.reactionsGrant;
    return chanCaps.reactWhyText('reactions-scope-not-granted', { t, scopes: g ? (g.missing && g.missing.length ? g.missing : g.scopes) : null, refused: g ? g.refused || null : null, vendor: a && a.vendor ? t(a.vendor) : ((a && (a.label || a.kind)) || '') });
  }
  /** The reactions line (see renderBar): shown only where the adapter reads reactions and this account's sign-in
   *  lacks the read permission; a ✕ hides it on this device for this account. */
  function drawRxNote(c, a) {
    const rr = c && c.offers && c.offers.readReactions;
    const hideKey = `vs-rx-note-hidden:${adapterId}`;
    let hidden = false; try { hidden = localStorage.getItem(hideKey) === '1'; } catch { }
    const show = !!(rr && !rr.offered && rr.why === 'reactions-scope-not-granted' && c.reactionCaps && c.reactionCaps.read !== 'none' && !hidden);
    const g = a && a.reactionsGrant;
    const k = JSON.stringify([show, g ? g.missing : null, g ? g.refused || null : null, a ? a.id : null]);
    if (rxNote.dataset.key === k) return;
    rxNote.dataset.key = k;
    rxNote.textContent = '';
    rxNote.hidden = !show;
    if (!show) return;
    rxNote.dataset.channelRxNote = '1';
    // owner ruling (2026-09-28): ONE sentence with the account card and the chips — "can be read after one Re-authorize",
    // or the vendor's refusal by name when the last consent dropped the scope (the console step lives in that sentence)
    rxNote.appendChild(el('span', '', rxReadText(a)));
    if (a && a.connectable) {
      const fix = btn(t('Re-authorize'), async () => {
        // the consent asks for the read permission only when the account says so (the adapter's `reactions` option)
        await fetchJson(`/api/channels/adapters/${encodeURIComponent(a.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ options: { reactions: 'read' } }) });
        const d = await fetchJson('/api/channels?scope=accounts');
        if (!d || d.error) { showToast(routeErrorText(d), { type: 'error' }); return; }
        const acct = (d.adapters || []).find((x) => x.id === a.id) || a;
        showReauthAccountDialog(app, acct, { kinds: d.kinds || [] });
      });
      fix.dataset.channelRxReauth = a.id;
      rxNote.appendChild(fix);
    }
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'icon-btn chanwin-rx-note-x';
    x.appendChild(icon('close', 10));
    x.title = t('Hide'); x.setAttribute('aria-label', t('Hide'));
    x.onclick = () => { try { localStorage.setItem(hideKey, '1'); } catch { } rxNote.hidden = true; };
    rxNote.appendChild(x);
  }
  /** The beginning of the conversation, said once at the top. */
  function markStart(noOlderAtVendor) {
    if (list.querySelector('.chanwin-start')) return;
    const m = el('div', 'chanwin-start', noOlderAtVendor ? t('Beginning of what this channel keeps') : t('Beginning of the conversation'));
    const lay = () => list.insertBefore(m, list.firstChild);
    if (list.scrollTop > TOP_PX) keepView(list, lay); else lay();   // B-9506: at the very top it is what they came for; who scrolled on while it was asked is not moved
  }
  /** Drop a day separator that repeats the one before it (a prepended page
   *  can end on the day the existing list began). The row under it stands off
   *  the row before it from now on and its own size does not change, so no
   *  observer speaks: the row anchor is told the new gap here (the page's
   *  prepend counts it), else that row's next growth would count it again. */
  function dedupeDays() {
    let prev = null;
    for (const node of [...list.querySelectorAll('.chanmsg-day')]) {
      if (!prev || prev.dataset.day !== node.dataset.day) { prev = node; continue; }
      const next = node.nextElementSibling, was = next && rowH.get(next);
      node.remove();
      if (was) rowH.set(next, { ...was, gap: gapAbove(next) });
    }
  }

  const base = `/api/channels/${encodeURIComponent(adapterId)}/${encodeURIComponent(convId)}`;
  /** D2 (lane channel-rich): the window's mail frames — lazy, one listener, the person's Formatted / Plain
   *  choice per message kept across a full redraw (`mailModes`, like `folds`). */
  const mailModes = new Map();
  const mail = createMailFrames({ list, base, signal: winInfo._listenerCtl?.signal || null, modes: mailModes });

  const adapterBase = `/api/channels/${encodeURIComponent(adapterId)}`;
  let vocabAsked = false;

  // ── lane channel-threads (2026-09-28): the rows' place facts, the reaction strips, the pane ──
  /** Every drawn row of one message, in the list AND in the pane (a record may be drawn in both). */
  const rowsFor = (vid) => { const sel = `.chanmsg[data-vid="${CSS.escape(String(vid))}"]`; return [...list.querySelectorAll(sel), ...(pane ? pane.rows().querySelectorAll(sel) : [])]; };
  /** A folded list the route / a broadcast answered → every drawn row's strip patched IN PLACE by key (the row anchor
   *  below keeps the reader's row where it is). */
  const applyReactions = (vid, reactions) => { for (const row of rowsFor(vid)) patchReactionStrip(row, { vendorId: vid, reactions }, reactions || [], stripCtx({ vendorId: vid })); };
  /** The strip's context for one record (its chips toggle; adding a reaction is the row's action bar). */
  const stripCtx = (rec) => ({
    adapterBase,
    onToggle: (chip, key) => { const x = chip._rx || {}; toggleReaction({ base, vid: rec.vendorId, key, mine: !!x.mine, chip, onList: (l) => applyReactions(rec.vendorId, l) }); },
  });
  // ── lane reaction-hover (2026-10-01): THE ROW'S ACTION BAR — which actions (PURE `msgBarActions` over the offers the
  //    window last drew), their words, and what each does (the SAME handlers the old `+` / the pane's ↩ had) ──
  /** owner ruling (2026-09-28): while this account's sign-in cannot READ reactions, Add reaction says why, by name. */
  const rxAddNote = () => ((lastConv && lastConv.offers && lastConv.offers.readReactions && !lastConv.offers.readReactions.offered && lastConv.offers.readReactions.why === 'reactions-scope-not-granted') ? rxReadText(accountOf()) : '');
  const composerNow = () => composerMode({ conv: lastConv }).mode;
  /** ADD A REACTION: the adapter's vocabulary in the picker, anchored to the bar's button (or the head line the
   *  phone's menu names); the pick toggles through the route like a chip (a reaction never opens a turn — §64). */
  function pickReaction(rec, anchor) {
    loadEmojiSet(adapterBase).then((set) => {
      const pop = openReactionPicker(anchor, {
        set, adapterBase, replaces: null,
        onPick: (key) => {
          const row = rowsFor(rec.vendorId)[0];
          const had = row ? row.querySelector(`.rx-chip[data-key="${CSS.escape(key)}"]`) : null;
          toggleReaction({ base, vid: rec.vendorId, key, mine: !!(had && had._rx && had._rx.mine), chip: had || null, onList: (l) => applyReactions(rec.vendorId, l) });
        },
      });
      holdBarOpen(anchor, pop);
    }).catch((r) => showToast(routeErrorText(r), { type: 'error' }));
  }
  /** REPLY IN THREAD from the list: a message inside a topic opens that topic (a reply in it is answered as itself);
   *  any other message opens a NEW thread rooted at it (the vendor mints the thread with the first reply). */
  function replyInThread(rec, anchor, row) {
    const pl = (row && row._place) || rec.place || null;
    const th = pl && typeof pl.kind === 'string' && pl.kind.startsWith('topic-') ? pl.thread : null;
    if (th && th.key) openThread(th, anchor, { target: th.isRoot ? null : rec, focus: true });
    else openThread({ key: rec.vendorId, root: rec.vendorId, count: 0, fresh: true, rootRec: rec }, anchor, { target: null, focus: true });
  }
  /** QUOTE: the composer answers this message as a quoted reply (the line above the box says so; ✕ takes it back). */
  let quoteTarget = null;
  function quoteMessage(rec) {
    quoteTarget = { vid: rec.vendorId, who: (rec.author && (rec.author.name || rec.author.id)) || '', text: firstLine(rec.text || '', 80) };
    drawQuote();
    const ta = foot.querySelector('.chanwin-composer textarea');
    if (ta) ta.focus({ preventScroll: true });
  }
  /** The quote line at the top of the composer box — drawn from `quoteTarget`, re-drawn after a footer rebuild. */
  function drawQuote() {
    const comp = foot.querySelector('.chanwin-composer');
    let line = comp ? comp.querySelector(':scope > .chanwin-quote') : null;
    const toLine = comp ? comp.querySelector(':scope > .chanwin-wh-to') : null;   // lane webhook-l2-ui: the quoted call's caller, else the path's one
    if (toLine) toLine.textContent = replyToText({ quoteWho: quoteTarget ? quoteTarget.who : '', kind: (lastConv && lastConv.kind) || '', participants: (lastConv && lastConv.participants) || '' });
    if (!comp || !quoteTarget) { if (line) line.remove(); return; }
    if (!line) { line = el('div', 'chanwin-quote'); comp.insertBefore(line, comp.firstChild); }
    line.textContent = '';
    line.dataset.quoteOf = quoteTarget.vid;
    line.appendChild(icon('quote', 11));
    // the card's own words (PURE `placementText` — the approval card and the Outbox say the same)
    line.appendChild(el('span', 'chanwin-quote-text', P.placementText('quote', { t, quote: { author: quoteTarget.who, text: quoteTarget.text } })));
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'icon-btn chanwin-quote-x';
    x.appendChild(icon('close', 10));
    x.title = t('Remove the quote'); x.setAttribute('aria-label', t('Remove the quote'));
    x.onclick = () => { quoteTarget = null; drawQuote(); const ta = foot.querySelector('.chanwin-composer textarea'); if (ta) ta.focus({ preventScroll: true }); };
    line.appendChild(x);
  }
  /** One action's words and deed. `c` = the row's context (`inPane`, `rootVid`). */
  function actionOf(id, rec, c, row) {
    if (id === 'react') { const note = rxAddNote(); return { id, label: t('Add reaction'), title: note ? `${t('Add reaction')} — ${note}` : t('Add reaction'), run: (anchor) => pickReaction(rec, anchor) }; }
    if (id === 'thread') {
      if (c && c.inPane) {
        const isRoot = rec.vendorId === c.rootVid;
        return { id, label: isRoot ? t('Reply in thread') : t('Reply to this message in the thread'), run: () => { if (pane) pane.pick(isRoot ? null : rec); } };
      }
      return { id, label: t('Reply in thread'), run: (anchor) => replyInThread(rec, anchor, row) };
    }
    if (id === 'quote') return { id, label: t('Quote'), run: () => quoteMessage(rec) };
    return null;
  }
  /** THE ROW'S ACTIONS NOW (the bar, its re-sync, the long-press menu). */
  function barActs(rec, c = {}, row = null) {
    const place = (row && row._place) || rec.place || null;
    return msgBarActions({ sys: isSysRow(rec), inPane: !!(c && c.inPane), place, conv: lastConv, composer: composerNow() })
      .map((id) => actionOf(id, rec, c, row)).filter(Boolean);
  }
  /** The conversation's offers changed (a re-authorization, a disconnect, the composer's mode): every drawn bar is
   *  re-synced IN PLACE — keyed, never a rebuilt row; nothing happens while the key is unchanged. */
  let drawnBarKey = null;
  function syncBars() {
    const k = barKey({ conv: lastConv, composer: composerNow(), note: rxAddNote() });
    if (k === drawnBarKey) return;
    drawnBarKey = k;
    const rows = [...list.querySelectorAll('.chanmsg[data-vid]'), ...(pane ? pane.rows().querySelectorAll('.chanmsg[data-vid]') : [])];
    for (const row of rows) if (row._acts) syncMsgBar(row, row._acts());
  }
  /** lane lark-threads (B3): the author head's menu — "Set a name…" (the owner's own name for them, every surface). */
  const onAuthor = (a, anchor) => {
    const r = anchor.getBoundingClientRect();
    showContextMenu(r.left, r.bottom + 2, [{ label: t('Set a name…'), action: async () => {
      const v = await showInputDialog({ title: t('Your name for {name}', { name: a.name || a.vendorDisplay || a.id }), label: t('Shown instead of the name the channel gives — in every window, the thread pane and what your agents read. Leave it empty to use the channel\'s name again.'), value: a.alias || '', confirmText: t('Save') });
      if (v === null) return;
      const res = await fetchJson(`${adapterBase}/authors/${encodeURIComponent(a.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alias: v }) });
      if (!res || res.error) { showToast(routeErrorText(res), { type: 'error' }); return; }
      applyAuthors({ [a.id]: { alias: res.alias || null } });   // this window at once (the broadcast repaints the others)
    } }]);
  };
  /** An `authors` broadcast (or our own save): each named author's heads re-spelled IN PLACE — list and pane, keyed by id. */
  function applyAuthors(map) {
    for (const [id, ch] of Object.entries(map || {})) {
      const sel = `.chanmsg-who[data-author-id="${CSS.escape(String(id))}"]`;
      for (const who of [...list.querySelectorAll(sel), ...(pane ? pane.rows().querySelectorAll(sel) : [])]) {
        const alias = ch && ch.alias ? String(ch.alias) : '';
        const au = { ...(who._author || {}), alias: alias || undefined };
        au.display = alias || who.dataset.vendorDisplay || au.name || id;
        who._author = au;
        who.textContent = au.display;
        const tt = authorTitle(au); if (tt) who.title = tt; else who.removeAttribute('title');
      }
    }
  }
  /** THE ROW CONTEXT every renderRecord of this window gets (the list's; the pane passes `inPane` + its root). */
  /** lane message-facts (B-f066): Details on a message stored before its facts — ONE ask (a side hit is free; a miss reads
   *  the whole thread once, server-side single-flight); every other row of the thread it filled is redrawn in place. */
  async function askFacts(rec) {
    const r = await fetchJson(`${base}/facts?msg=${encodeURIComponent(rec.vendorId || '')}`);
    if (!r || r.error || !r.ok) { showToast(routeErrorText(r), { type: 'error', action: accountEnableDoor(r) }); return null; }   // B-7aef: a disabled account's Enable door
    for (const [vid, facts] of Object.entries(r.all && typeof r.all === 'object' ? r.all : {})) {
      if (vid === rec.vendorId) continue;
      for (const row of rowsFor(vid)) {
        const ask = row.querySelector(':scope > .chanmsg-facts-ask');
        if (!ask) continue;
        const next = renderFacts({ vendorId: vid, author: row._author || null, facts: Array.isArray(facts) ? facts : [] }, { folds });
        if (next && next.classList.contains('chanmsg-facts-inline') && row.querySelector(':scope > .chanmsg-head')) { row.querySelector(':scope > .chanmsg-head').appendChild(next); ask.remove(); } else if (next) ask.replaceWith(next); else ask.remove();
      }
    }
    return Array.isArray(r.facts) ? r.facts : [];
  }
  const rowCtx = {
    askFacts,
    onAuthor,
    strip: (rec) => stripCtx(rec),
    bar: (rec, c, row) => barActs(rec, c, row),
    onJump: (vid, place) => jumpTo(vid, place),
    onOpenThread: (th, from) => openThread(th, from),
  };
  /** THE PANE (one per window, created on first open; never persisted in the layout). */
  let pane = null;
  function openThread(th, from = null, opts = {}) {
    if (!th) return;
    if (!pane) {
      pane = createThreadPane(split, {
        app, base, adapterId, convId,
        getConv: () => lastConv,
        renderRecord: (rec, o) => renderRecord(rec, { cont: false, base, folds, ctx: { ...rowCtx, inPane: true, rootVid: o.rootVid } }),
        observe: (container) => observeRows(container),
        whileRead,
        onClose: () => {},
      });
    }
    pane.open(th, { from, ...opts });
  }
  /** THE JUMP (W1): the parent on screen ⇒ scroll it into view and flash it; not drawn ⇒ page up (≤ JUMP_PAGES_MAX
   *  pages — the rule-19 belt still bounds the vendor side), then flash; older than everything loaded ⇒ said. */
  const JUMP_PAGES_MAX = 5;
  async function jumpTo(vid, place) {
    const flash = (row) => { row.scrollIntoView({ block: 'center' }); row.classList.remove('chanmsg-flash'); void row.offsetWidth; row.classList.add('chanmsg-flash'); setTimeout(() => row.classList.remove('chanmsg-flash'), 1200); };
    const find = () => list.querySelector(`.chanmsg[data-vid="${CSS.escape(String(vid))}"], .chandraft[data-draft-vid="${CSS.escape(String(vid))}"]`);
    let row = find();
    if (row) { flash(row); return; }
    if (draftsSeen.has(String(vid))) return;   // lane gmail-draft-not-a-message: a draft a later save or send replaced — no page holds it
    // lane channel-window-tidy: a SENT proposal's message (`place.sent` = its instant) newer than the oldest drawn row
    // is not older — no page up finds it; it is drawn once the conversation's next read brings it
    const notYet = !!(place && place.sent && oldest !== null && Number(place.sent) >= oldest);
    const pages = notYet ? 0 : place && place.quote && place.quote.loaded === false ? 1 : JUMP_PAGES_MAX;
    for (let i = 0; i < pages && !row; i++) {
      const n = await serial(() => loadPage({ prepend: true }));
      row = find();
      if (!n) break;
    }
    if (row) flash(row);
    else showToast(notYet ? t('The sent message has not reached this window yet') : t('That message is older than what is loaded'), { type: 'warn' });
  }

  // THE REACTION TRICKLE (spec §3.3 source 2, drain rule 20b): the rows INSIDE the viewport — of the list and of the
  // pane — debounced 800 ms, newest first, ≤ 20, only those never asked or asked longer ago than the list stays
  // fresh; the server's floor / ceiling / budget answer the rest by name, and a ceiling holds the window quiet
  const RX_DEBOUNCE_MS = 800;
  const rxVisible = new Set();
  const rxAskedAt = new Map();
  let rxTtlMs = 10 * 60e3, rxHoldUntil = 0, rxTimer = null;
  const rxIo = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => {
    for (const en of entries) { const vid = en.target.dataset.vid; if (!vid) continue; if (en.isIntersecting) rxVisible.add(vid); else rxVisible.delete(vid); }
    if (rxVisible.size && !rxTimer) { rxTimer = setTimeout(() => { rxTimer = null; askReactions().catch(() => {}); }, RX_DEBOUNCE_MS); }
  }, { threshold: 0.1 }) : null;
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { if (rxIo) rxIo.disconnect(); if (rxTimer) clearTimeout(rxTimer); });
  // A LATE HEIGHT NEVER MOVES WHAT THE READER IS LOOKING AT (B-59ff, lane reaction-strip-anchor r2): a reaction strip,
  // a mail frame's height, a picture's decode, a thread chip, a refused picture's chip — every late writer of a row's
  // height is caught HERE, by ONE ResizeObserver on every list row (its callback runs after layout, before paint: the
  // same frame). Each changed row's place BEFORE the change is its place now less the growth of the changed rows above
  // it; PURE `readerShift` moves scrollTop by the change of each row above THE READER'S LINE (the top of the row at the
  // view's middle — the trickle grows rows IN view), its height TO THE FRACTION and the gap above it both: twenty quotes
  // that land at once are 18.5 px each, and a row that gains a head stands 8 px off the one before it. The list opts out of the browser's anchoring (`overflow-anchor:
  // none`, measured: it held a row wholly above, not an in-view one, and answered the row cut by the top edge with
  // −36 px) so this is the ONE mechanism. A row the person pressed or keyed within OWN_MS changed by THEIR act (a fold
  // they opened, their reaction) and is left alone; a rebuild in flight (`listReady` false) is not a reader's view.
  const OWN_MS = 2000;
  const rowH = new WeakMap();   // row → { h: its height, gap: the space above it } as last shown
  const gapAbove = (row) => parseFloat(getComputedStyle(row).marginTop) || 0;
  let shiftOwed = 0, stoodAt = { top: 0, end: true };   // `stoodAt`: where the list stood before a layout took room away (PURE `seenPlace`)
  const standsAt = () => ({ top: list.scrollTop, room: list.scrollHeight - list.clientHeight });
  list.addEventListener('scroll', () => { stoodAt = seenPlace(stoodAt, standsAt()); }, { passive: true });
  let ownRow = null, ownAt = 0;
  const own = (e) => { ownRow = e.target && e.target.closest ? e.target.closest('.chanmsg') : null; ownAt = Date.now(); };
  list.addEventListener('pointerdown', own, { capture: true, signal: winInfo._listenerCtl?.signal });
  list.addEventListener('keydown', own, { capture: true, signal: winInfo._listenerCtl?.signal });
  const rowRo = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
    // a list hidden under the phone's pushed thread view (or a minimized window) lays its rows out at 0: no reading
    // position to keep, and the heights it would record are not the rows' — keep the last shown ones
    if (!list.clientHeight) return;
    const changed = new Map();
    for (const en of entries) {
      const row = en.target, box = en.borderBoxSize && en.borderBoxSize[0], was = rowH.get(row);
      const now = { h: box ? box.blockSize : row.offsetHeight, gap: gapAbove(row) };   // never offsetHeight alone: it rounds
      rowH.set(row, now);
      if (!was || !row.isConnected || (row === ownRow && Date.now() - ownAt < OWN_MS)) continue;
      if (now.h !== was.h || now.gap !== was.gap) changed.set(row, { gap: now.gap - was.gap, grew: now.h - was.h });
    }
    if (!changed.size || !listReady) { const at = standsAt(); stoodAt = { top: at.top, end: at.top >= at.room - 1 }; return; }   // nothing of ours to move: where it stands now is where it stood
    // THE READER'S ROW IS THE ONE AT THE MIDDLE BEFORE THE CHANGE (a row that grew 260 px may span the middle now)
    const at = list.getBoundingClientRect(), zoom = at.height / list.offsetHeight || 1;   // a box is told in the screen's pixels, a size in the page's own
    // …AND WHERE THE LIST STOOD THEN: at its end the layout has taken scrollTop back already, by up to what the rows lost
    const { top: now, room } = standsAt(), shrank = -[...changed.values()].reduce((sum, x) => sum + x.gap + x.grew, 0);
    const stood = beforeClamp({ now, room, seen: stoodAt, shrank }), cut = stood - now;
    stoodAt = { top: now, end: now >= room - 1 };
    const rows = [...list.querySelectorAll(':scope > .chanmsg')].map((x) => { const q = x.getBoundingClientRect(); return { top: (q.top - at.top) / zoom - cut, bottom: (q.bottom - at.top) / zoom - cut, ...changed.get(x) }; });
    const d = readerShift(rows, list.clientHeight / 2);
    if (!d) return;
    const to = stood + d + shiftOwed;
    list.scrollTop = to;
    const top = list.scrollTop; stoodAt = { top, end: top >= room - 1 };
    shiftOwed = Math.abs(to - top) < 1 ? to - top : 0;   // what a whole pixel could not take is owed to the next; past an end nothing is
  }) : null;
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { if (rowRo) rowRo.disconnect(); });
  function observeRows(container) {
    if (rowRo && container === list) for (const row of list.querySelectorAll(':scope > .chanmsg:not([data-anchor-obs])')) { row.dataset.anchorObs = '1'; rowRo.observe(row); }
    if (!rxIo || !container) return;
    for (const row of container.querySelectorAll('.chanmsg[data-vid]:not([data-rx-obs])')) { if (row.classList.contains('chanmsg-sysrow')) continue; row.dataset.rxObs = '1'; rxIo.observe(row); }
  }
  async function askReactions() {
    const off = lastConv && lastConv.offers && lastConv.offers.readReactions;
    if (!off || !off.offered || Date.now() < rxHoldUntil) return;
    const t0 = Date.now();
    const rows = [...rxVisible].map((vid) => ({ vid, at: Number(((rowsFor(vid)[0] || {}).dataset || {}).at) || 0 }))
      .filter((x) => !rxAskedAt.has(x.vid) || t0 - rxAskedAt.get(x.vid) > rxTtlMs)
      .sort((a, b) => b.at - a.at).slice(0, 20);
    if (!rows.length) return;
    for (const x of rows) rxAskedAt.set(x.vid, t0);
    const r = await fetchJson(`${base}/reactions/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: rows.map((x) => x.vid) }) });
    if (!r || r.error) { if (r && r.retryAfterSec) rxHoldUntil = Date.now() + r.retryAfterSec * 1000; return; }
    if (Number(r.ttlMs) > 0) rxTtlMs = Number(r.ttlMs);
    const ceiling = (r.refused || []).filter((x) => x.code === 'vendor-budget' || x.code === 'backoff');
    if (ceiling.length) { for (const x of ceiling) rxAskedAt.delete(x.id); rxHoldUntil = Date.now() + Math.max(5e3, Math.min(60e3, ...ceiling.map((x) => Number(x.retryAfterMs) || 15e3))); }
  }
  /** A broadcast said "re-read the page's reactions" (past the patch bound): ONE local read for the drawn rows. */
  async function rereadReactions() {
    const ids = [...new Set([...list.querySelectorAll('.chanmsg[data-vid]')].map((r) => r.dataset.vid).filter(Boolean))].slice(-50);
    if (!ids.length) return;
    const r = await fetchJson(`${base}/reactions?ids=${encodeURIComponent(ids.join(','))}`);
    if (!r || r.error) return;
    for (const [vid, l] of Object.entries(r.reactions || {})) applyReactions(vid, l);
  }
  function applyRevised(map) {
    for (const [vid, r] of Object.entries(map || {})) {
      const row = list.querySelector(`.chanmsg[data-vid="${CSS.escape(vid)}"]`);
      if (!row || !r || row._revised === r) continue;   // drawn from this very word already (tellAgain)
      // B-54e3: a revised row whose place could not be told keeps the one it is drawn with
      const place = (row._kept || row)._place, fresh = renderRecord(r.place || !place ? r : { ...r, place }, { cont: row.classList.contains('chanmsg-cont'), base, folds, mail, ctx: rowCtx });
      fresh._revised = r;
      // 主开发 r15490: a row redrawn may be much taller (an older mail's full text came): its height is read from the row it replaces, so
      // the ONE anchor above keeps the reader's line where it is
      if (rowH.has(row)) rowH.set(fresh, rowH.get(row));
      row.replaceWith(fresh);
    }
    observeRows(list);
  }
  /** A `threads` broadcast: each root's chip re-spelled in place (a chip born where there was none), the pane's count. */
  function applyThreads(map) {
    for (const [tk, st] of Object.entries(map || {})) {
      let matched = false;
      for (const row of list.querySelectorAll('.chanmsg[data-vid]')) {
        const pl = row._place;
        if (!pl || !pl.thread || !pl.thread.isRoot || pl.thread.key !== tk) continue;
        matched = true;
        pl.thread = { ...pl.thread, count: st.count, lastAt: st.lastAt, walked: st.walked !== false, ...(st.separate !== undefined ? { separate: !!st.separate } : {}) };
        const words = row.querySelector(`.chanmsg-thread-chip[data-thread-key="${CSS.escape(tk)}"] .chanmsg-thread-words`);
        if (words) words.textContent = threadChipText(pl.thread);
        else { const head = row.querySelector(':scope > .chanmsg-head'); const chip = threadChip(pl, { onOpen: (th) => openThread(th, chip) }); if (head && chip) head.appendChild(chip); }
      }
      // quote-vs-topic (2026-09-28): a message that headed no topic when it was drawn (a plain message, or a quote)
      // and was just answered INTO a new topic (`reply_in_thread` — the vendor mints the thread on it): the broadcast
      // names the topic's root, so its row becomes a topic root in place and grows its chip (never a rebuilt row)
      const root = !matched && st && st.root ? list.querySelector(`.chanmsg[data-vid="${CSS.escape(String(st.root))}"]`) : null;
      // lane lark-threads: a root the place door just widened arrives with `walked: false` — "in thread · open to load"
      if (root && !(root._place && root._place.thread)) becomeTopicRoot(root, { key: tk, count: st.count, lastAt: st.lastAt, isRoot: true, kind: 'vendor', root: String(st.root), walked: st.walked !== false, separate: !!st.separate });
    }
    if (pane) pane.applyThreads(map);
  }
  /** A drawn row that headed no topic becomes a TOPIC ROOT in place: its place, its chip grown, its bar re-synced (a
   *  topic's message is no longer quoted from the list — lane reaction-hover). Never a rebuilt row. */
  function becomeTopicRoot(row, thread) {
    const pl = { ...(row._place || { quote: null }), kind: 'topic-root', thread };
    row._place = pl;
    const head = row.querySelector(':scope > .chanmsg-head');
    const chip = threadChip(pl, { onOpen: (th) => openThread(th, chip) });
    if (head && chip) head.appendChild(chip);
    if (row._acts) syncMsgBar(row, row._acts());
  }
  /** lane reaction-hover: THE RE-READ PAGE carries each drawn row's PLACE — a channel that lists a thread's replies
   *  with the conversation sends no `threads` broadcast (no walk ran), so a message the window's Reply in thread just
   *  made a topic root learns it here: its chip grown (or re-spelled), its bar re-synced; a drawn topic root's count
   *  follows too. In place, by vendor id. */
  function applyPagePlaces(records) {
    for (const x of records || []) {
      const th = x && x.vendorId && drawn.has(x.vendorId) && x.place && x.place.kind === 'topic-root' ? x.place.thread : null;
      if (!th || !th.key) continue;
      const row = list.querySelector(`.chanmsg[data-vid="${CSS.escape(String(x.vendorId))}"]`);
      if (!row) continue;
      if (!(row._place && row._place.thread)) { becomeTopicRoot(row, th); continue; }
      if (row._place.thread.key !== th.key || row._place.thread.count === th.count) continue;
      row._place.thread = { ...row._place.thread, count: th.count, lastAt: th.lastAt };
      const words = row.querySelector(`.chanmsg-thread-chip[data-thread-key="${CSS.escape(th.key)}"] .chanmsg-thread-words`);
      if (words) words.textContent = threadChipText(row._place.thread);
    }
  }
  /** A PAGE WHOSE PLACES COME LATER (B-54e3, 主开发 r16185): the server gave its rows at its bound, before it knew which of them are quotes or
   *  stand in threads (`places: 'later'`), and tells every window of the conversation when it does, or that it gave up. Each such page is
   *  asked again THEN, by its own boundary, and only the rows that gain a place are changed, in place: no row is rebuilt, so the reader's
   *  place (the row anchor), a reply box in use and a selection stand. ONE line says it meanwhile, over the list — its coming and going
   *  moves nothing. */
  const pagesOwed = new Map(), rowsOwed = new Set();   // the pages (their query → how often it was asked again) · the rows drawn from them (vendor ids)
  const PLACES_TRIES = 3;   // …a page still without its places after so many: given up, and said
  let placesHeard = 0, placesSaid = false;
  const placesLine = el('div', 'chanwin-places', t('Replies and threads are still loading'));
  placesLine.setAttribute('role', 'status');
  placesLine.hidden = true;
  split.appendChild(placesLine);
  function placesOver() { pagesOwed.clear(); rowsOwed.clear(); placesLine.hidden = true; }
  function placesUnread() { placesOver(); if (!placesSaid) { placesSaid = true; showToast(t('The replies and threads of this conversation could not be read just now — open it again to try once more'), { type: 'warn' }); } }
  /** One page's answer: `q` = its query, `heard` = the count of the words when it was asked (one that came meanwhile is this page's too). */
  function notePlaces(r, q, heard, tries = 0) {
    if (r.places === 'unread' || (r.places && tries >= PLACES_TRIES)) { placesUnread(); return; }
    if (r.places !== 'later') { placesSaid = false; return; }
    // the newest page is owed by a boundary too: what lands meanwhile would push its oldest rows out of «the newest»
    const own = new URLSearchParams(String(q)), newest = Math.max(0, ...(r.records || []).map((x) => Number(x && x.at) || 0));
    if (!own.has('before') && newest) own.set('before', String(newest + 1));
    pagesOwed.set(String(own), tries);
    for (const x of r.records || []) if (x && x.vendorId) rowsOwed.add(String(x.vendorId));
    placesLine.hidden = false;
    if (heard !== placesHeard) healPlaces().catch(() => {});
  }
  function healPlaces() {
    return serial(async () => {
      for (const [q, tries] of [...pagesOwed]) {
        const heard = placesHeard, r = await fetchJson(`${base}/messages?${q}`);
        if (winInfo._listenerCtl?.signal.aborted) return;   // the window closed meanwhile
        pagesOwed.delete(q);
        if (!r || r.error) { placesUnread(); return; }
        if (r.places) { notePlaces(r, q, heard, tries + 1); continue; }
        const stick = list.scrollHeight - list.scrollTop - list.clientHeight < 40;   // at its newest message it stays there: the rows grow
        for (const x of r.records || []) if (x && x.vendorId && rowsOwed.delete(String(x.vendorId)) && x.place) gainPlace(x);
        if (stick) list.scrollTop = list.scrollHeight;
      }
      if (!pagesOwed.size) placesOver();
    });
  }
  /** A drawn row gains its place: its thread chip (a row that continued a run gets the head a thread's root wears), its quote line, its tag.
   *  Each part on its own: a broadcast or a page read beside this one may have brought the row its thread already, and no more than that. */
  function gainPlace(rec0) {
    const drawnRow = list.querySelector(`.chanmsg[data-vid="${CSS.escape(String(rec0.vendorId))}"]`);
    const row = drawnRow && (drawnRow._kept || drawnRow);   // a recalled row: the message kept in its fold
    if (!row || !row._body || row._body.parentNode !== row) return;
    const th0 = rec0.place.thread, was = row._place && row._place.thread;
    const newer = th0 && was && was.key === th0.key && (Number(was.lastAt) > Number(th0.lastAt) || Number(was.count) > Number(th0.count));   // told since this page was read (an older reply that came moves the count alone)
    const rec = newer ? { ...rec0, place: { ...rec0.place, thread: { ...th0, count: was.count, lastAt: was.lastAt } } } : rec0, th = rec.place.thread;
    if (th && th.isRoot && row.classList.contains('chanmsg-cont')) {
      row.querySelector(':scope > .chanmsg-at-hover')?.remove();
      row.classList.remove('chanmsg-cont');
      row.prepend(authorAvatar(rec), headOf(rec, rowCtx));
    } else if (th && th.isRoot && !row.querySelector(':scope > .chanmsg-head .chanmsg-thread-chip')) becomeTopicRoot(row, th);
    row._place = rec.place;
    const line = row.querySelector(':scope > .chanmsg-placeline') ? null : placeLineOf(rec, rowCtx);
    if (line) row.insertBefore(line, row._body);
    if (row._acts) syncMsgBar(row, row._acts());
  }
  /** Past the local log's start: nothing older here AND the vendor said so. */
  let historyExhausted = false;
  let olderInFlight = false;
  let unreadSaid = false;   // row B-5ab4's chain follow (r6836 (2)): «older messages could not be read» said once until a page lands
  // ONE LIST, ONE WRITER (mirror-193, measured on a starved box; the .195 merge kept ONE mechanism): render() is
  // re-entered by the open, by every broadcast naming this conversation (the watch beat's fetch and the open's
  // mark-read each send one) and by a reconnect; each cleared the list and then awaited its page, so two renders in
  // flight BOTH appended — every message twice or three times. mirror-193 fixed it with a render GENERATION; lane
  // channel-render (built on the same base) with a SERIAL QUEUE (`serial` below: every list mutation — a render, a
  // patch, an upward page — runs one after another, so no two ever interleave). The queue is the one writer by
  // construction; mirror-193's other rule — the clear's own scroll event never asks for the page above the boundary
  // the clear reset — is `listReady` (false from the clear to the last row), read by PURE `pageUpVerdict`.
  const loadPage = (o) => whileRead(() => loadPageNow(o));
  async function loadPageNow({ prepend = false } = {}) {
    const q = new URLSearchParams({ limit: String(PAGE) });
    if (prepend && oldest !== null) {
      q.set('before', String(oldest));
      // BOTH halves of the boundary — the store orders by (at, vendorId).
      if (oldestId) q.set('beforeId', String(oldestId));
    }
    const heard = placesHeard;
    let r = await fetchJson(`${base}/messages?${q}`);
    if (!r || r.error) {
      // row B-5ab4's chain follow (主开发 r6836 (2)): a page this computer could not read is SAID (once until a page lands) — never an
      // end that is not the end: nothing is marked, scrolling again asks again
      if (pageFailSay({ code: r && r.code, said: unreadSaid })) { unreadSaid = true; showToast(prepend ? routeErrorText(r) : t('The messages of this conversation could not be read just now — open it again to try once more'), { type: 'warn' }); }   // r7024: the first page's own words
      return 0;
    }
    let recs = r.records || [], from = r;
    // HISTORY ON DEMAND (2026-09-26): the local log ran out while scrolling up
    // ⇒ ask the vendor for the page before it (prepended to the log server-side)
    if (prepend && !recs.length && !historyExhausted && !olderInFlight) {
      olderInFlight = true;
      const o = await fetchJson(`${base}/older`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ before: oldest, beforeId: oldestId, limit: PAGE }) });
      olderInFlight = false;
      if (o && !o.error) {
        recs = o.records || []; from = o;
        if (o.exhausted && !recs.length) { historyExhausted = true; markStart(o.vendorHasNoOlder); }
        // verify round 6: a REFUSAL (the server's per-conversation floor, the minute's budget) or a page that landed
        // NOTHING holds the window (PURE `holdUntilAfter`) — the reader is still at the top and every further event
        // would ask again; the refusal is said ONCE per hold, in plain words (the engine's sentence is the agent's)
        const h = holdUntilAfter({ now: Date.now(), refused: o.refused || null, retryAfterMs: o.retryAfterMs, retryAfterSec: o.retryAfterSec, landed: recs.length, exhausted: !!o.exhausted });
        if (h) { holdUntil = h; if (o.refused && !recs.length) showToast(t('Loading older messages is paused for a moment'), { type: 'warn' }); }   // (a refusal that still carries rows — a joiner's short page — shows the rows, not a pause)
      } else if (o && o.error && (o.code !== 'page-unreadable' || pageFailSay({ code: o.code, said: unreadSaid }))) { if (o.code === 'page-unreadable') unreadSaid = true; showToast(routeErrorText(o), { type: o.code === 'page-unreadable' ? 'warn' : 'error' }); }
    }
    if (!recs.length) return 0;
    unreadSaid = false;   // a page landed: a later failure is said again
    // The page arrives oldest-first in the SAME order the store pages by, so
    // its first element IS the boundary for the next page up.
    const head = recs[0];
    oldest = Number(head.at) || 0;
    oldestId = head.vendorId || null;
    gaps.heard(from.gaps);
    const lay = () => { list.insertBefore(rowsOf(recs, null), prepend ? list.firstChild : tailSlot()); dedupeDays(); };
    if (prepend) keepView(list, lay); else lay();   // B-9506: from where the reader is NOW, not from where the page was asked
    observeRows(list);
    gaps.draw();
    notePlaces(from, q, heard);
    return recs.length;
  }
  /** B-7169: WHAT IS MISSING, AT ITS SPOT; its press brings the messages that came since these rows were drawn, a page of them right before `row`. */
  const gaps = createGapLines(list, { show: (row) => serial(() => whileRead(() => bringBefore(row))), conv: `${adapterId}/${convId}` });
  winInfo._listenerCtl?.signal.addEventListener('abort', () => gaps.cleared());
  /** Up to `pages` pages of what is held and not drawn right before `row`, page by page back to a row that stands → false: there was more of it. */
  async function bringBefore(row, pages = 1) {
    for (let n = 0; n < pages; n++) {
      if (!row || !row.isConnected) return true;
      const q = new URLSearchParams({ limit: String(PAGE), before: row.dataset.at, beforeId: row.dataset.vid }), heard = placesHeard;
      const r = await fetchJson(`${base}/messages?${q}`);
      if (!r || r.error) { showToast(routeErrorText(r), { type: 'warn' }); return true; }
      const recs = among(r.records, drawn, oldest === null ? null : { at: oldest, id: oldestId }), day = row.previousElementSibling;
      gaps.heard(r.gaps);
      if (recs.length) { list.insertBefore(rowsOf(recs, null), day && day.classList.contains('chanmsg-day') ? day : row); dedupeDays(); observeRows(list); }
      gaps.draw();
      notePlaces(r, q, heard);
      if (recs.length < PAGE) return true;   // a row that stands was met
      row = list.querySelector(`:scope > .chanmsg[data-vid="${CSS.escape(recs[0].vendorId)}"]`);
    }
    return false;
  }
  /** Rows for records oldest-first; `prev` = the record the first one follows
   *  (its author run and day continue across the seam). */
  function rowsOf(recs, prev) {
    const frag = document.createDocumentFragment();
    let draftsMoved = false;
    for (const rec of recs) {
      if (rec && rec.vendorId) drawn.add(rec.vendorId);
      // lane gmail-draft-not-a-message: a DRAFT is no row of the conversation — it waits for the drafts section (the end)
      if (isDraftRecord(rec)) { draftsSeen.set(rec.vendorId || rec.id, rec); draftsMoved = true; continue; }
      if (rec && rec.author && rec.author.isSelf === true && rec.kind === undefined) { sentSeen.push({ at: rec.at, threadKey: rec.threadKey || null, convId: rec.convId, author: { isSelf: true } }); draftsMoved = true; }
      if (!prev || dayKey(prev.at) !== dayKey(rec.at)) frag.appendChild(daySeparator(rec.at));
      // W4 (lane channel-threads): a REPLY breaks the run (its quote line needs a head), and so does a thread's ROOT
      const rootChip = !!(rec.place && rec.place.thread && rec.place.thread.isRoot);
      const cont = !!prev && dayKey(prev.at) === dayKey(rec.at) && authorKey(prev) === authorKey(rec) && (Number(rec.at) - Number(prev.at)) < GROUP_MS && !gaps.before(rec.vendorId) && !(rec.raw && rec.raw.synthetic) && !(prev.raw && prev.raw.synthetic) && !isSysRow(prev) && !isSysRow(rec) && !rec.replyTo && !rootChip;
      frag.appendChild(renderRecord(rec, { cont, base, folds, mail, ctx: rowCtx }));
      prev = rec;
    }
    if (draftsMoved) renderDrafts();
    // lane channel-avatars: THE WARM-UP — the drawn authors' pictures, newest first, ≤ Av.WARM_MAX, deduped, the answered skipped
    warmAvatars(recs.slice().reverse().filter((r) => r && r.author && r.author.id && !r.author.isSelf && r.adapterId).map((r) => ({ account: String(r.adapterId), author: String(r.author.id), conv: r.convId ? String(r.convId) : null })));
    return frag;
  }
  /** The newest drawn row as a record-shaped seam for the next append. */
  function tailSeam() {
    const rows = list.querySelectorAll('.chanmsg');
    const last = rows.length ? rows[rows.length - 1] : null;
    return last ? { at: Number(last.dataset.at) || 0, vendorId: last.dataset.vid || '', author: { id: last.dataset.author || '' }, raw: {}, sys: last.classList.contains('chanmsg-sysrow') } : null;
  }
  /** ONE QUEUE for every list mutation (§25): a first render, a broadcast's
   *  patch, a reconnect's re-read and an upward page run one after another —
   *  two interleaved renders both cleared the list and both appended their
   *  page (every row twice: the open's own watch beat broadcasts while the
   *  first render is still loading). */
  let queue = Promise.resolve();
  const serial = (fn) => { const run = queue.then(fn, fn); queue = run.catch(() => {}); return run; };
  /** B-54e3 (主开发 r16209 F4): A PAGE IS READ WHILE THE CONVERSATION GOES ON. What a message became (a reaction, a revision, a thread's
   *  count) may be told before the page that brings its row, or before a page read a moment earlier is drawn over it: what is told while a
   *  page is out is kept, and applied again once the page stands. Each word carries the whole result, so twice is once. */
  let readsOut = 0;
  const toldMeanwhile = [];
  async function whileRead(fn) {
    readsOut++;
    try { return await fn(); } finally { readsOut--; for (const msg of readsOut ? toldMeanwhile : toldMeanwhile.splice(0)) applySide(msg); }
  }
  /** A side change of this conversation, applied to the rows that stand, in place → was there one? */
  function applySide(msg) {
    const key = `${adapterId}/${convId}`;
    let sideOnly = false;
    if (msg.patches && msg.patches[key]) { for (const [vid, p] of Object.entries(msg.patches[key])) applyReactions(vid, (p && p.reactions) || []); sideOnly = true; }
    if (Array.isArray(msg.rereadReactions) && msg.rereadReactions.includes(key)) { rereadReactions().catch(() => {}); sideOnly = true; }
    if (msg.threads && msg.threads[key]) { applyThreads(msg.threads[key]); sideOnly = true; }
    // lane channel-record-revisions: a recheck learned a recall / an edit — the drawn row is redrawn IN PLACE from the
    // server's read shape (the same row at the same spot: a recall folds, an edit shows its newest body + its versions)
    if (msg.revised && msg.revised[key]) { applyRevised(msg.revised[key]); sideOnly = true; }
    return sideOnly;
  }
  function patch() { return serial(() => whileRead(patchNow)); }
  /** A REBUILD THAT IS ONLY WAITING IN THE QUEUE IS ONE REBUILD (verify round 2, 2026-09-27): a rebuild asked
   *  while another still waits joins it — three reconnects behind a page in flight emptied and redrew the list
   *  three times. One that already STARTED is not joined (what it read may be older than the asker's reason). */
  let queuedRender = null;
  function render(opts) {
    if (queuedRender) return queuedRender;
    const run = serial(() => { queuedRender = null; return renderNow(opts); });
    queuedRender = run;
    return run;
  }
  /** THE LIST IS READY = no rebuild is in flight (master's mirror-193 name for the same fact). A rebuild's own
   *  clear drops scrollTop to 0 and the browser dispatches a scroll event for it: NOBODY SCROLLED. Unguarded,
   *  that event read the page above the boundary — and on a room shorter than a page it fell through to
   *  `POST …/older`: a metered vendor request a repaint caused, which also marked the beginning reached, so the
   *  person's own scroll to the top never asked again. */
  let listReady = false;
  /**
   * A BROADCAST NAMING THIS CONVERSATION (§25 — keyed rows patched in place):
   * the bar repaints; the newest page is read and only the records not yet
   * drawn are APPENDED below the last one. Rows already on screen are never
   * rebuilt, so an opened quote stays open and the reader is never yanked;
   * the list sticks to the bottom only when it was there. A record that lands
   * BETWEEN drawn ones (a vendor's late delivery) is the one case that
   * redraws the page — the scroll position kept.
   */
  async function patchNow() {
    const c = await renderBar();
    if (!c) return;
    if (!drawn.size) return renderNow();
    const q = new URLSearchParams({ limit: String(PAGE) }), heard = placesHeard;
    const r = await fetchJson(`${base}/messages?${q}`);
    if (!r || r.error) return;
    // lane channel-threads (attack 16): the re-read page carries each drawn row's FOLDED reactions — a window that
    // missed a `patches` broadcast (a dropped socket, a reconnect) reconciles its strips here, by key, in place
    for (const x of r.records || []) if (x && x.vendorId && drawn.has(x.vendorId)) applyReactions(x.vendorId, Array.isArray(x.reactions) ? x.reactions : []);
    applyPagePlaces(r.records);
    gaps.heard(r.gaps);
    // B-7169: a whole page that this window does not hold, and more behind it (a catch-up brings 200): read back to the rows that stand, so that none is
    // left out between them without a word. A catch-up's worth of pages at most; past it the list is drawn anew
    const recs = (r.records || []).filter((x) => x && x.vendorId), atEnd = () => list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    for (let n = 0, page = recs; page.length >= PAGE && !page.some((x) => drawn.has(x.vendorId)); n++) {
      if (n >= (atEnd() ? BACK_PAGES : 4 * BACK_PAGES)) { await renderNow(); return; }   // …four times as many under one who reads further up
      const back = await fetchJson(`${base}/messages?${new URLSearchParams({ limit: String(PAGE), before: String(page[0].at), beforeId: String(page[0].vendorId) })}`);
      if (!back || back.error) return;
      page = (back.records || []).filter((x) => x && x.vendorId);
      recs.unshift(...page);
    }
    // brought whole and marked read elsewhere before this window heard of it: its line has no words any more, its messages are laid where it stood
    for (const x of gaps.stale()) if (x.gone && !(await bringBefore(x.row, 4 * BACK_PAGES))) { await renderNow(); return; }
    const stick = atEnd();   // as it stands now: the pages took their time
    const fresh = recs.filter((x) => !drawn.has(x.vendorId));
    if (!fresh.length) { gaps.draw(); return; }
    const seam = tailSeam();
    const after = (x) => !seam || Number(x.at) > seam.at || (Number(x.at) === seam.at && String(x.vendorId) > seam.vendorId);
    if (!fresh.filter((x) => !isDraftRecord(x)).every(after)) {   // a draft lands in its own section, wherever its date
      const top = list.scrollTop;
      await renderNow({ keepScroll: stick ? null : top });
      return;
    }
    list.querySelector('.chanwin-empty')?.remove();
    list.insertBefore(rowsOf(fresh, seam), tailSlot());
    dedupeDays();
    observeRows(list);
    gaps.draw();
    notePlaces({ places: r.places, records: fresh }, q, heard);
    if (stick) list.scrollTop = list.scrollHeight;
  }

  /**
   * MARKING READ IS A USER ACTION, NOT A REPAINT SIDE EFFECT (r2).
   *
   * This POST used to live at the end of `render()`, which the broadcast
   * handler calls — so the engine's own notify re-rendered the window, the
   * render POSTed /read, the POST notified, and the cycle ran at ~490
   * requests a second for ever with the user touching nothing, rewriting
   * `readAt` ~500 times a second and destroying the very mark it set.
   * It is called when the window OPENS and when it is FOCUSED, both of which
   * are things the user did.
   */
  let readInFlight = false, markSaid = false;
  function markRead() {
    if (readInFlight) return;
    readInFlight = true;
    const seen = seenGaps(`${adapterId}/${convId}`);   // B-7169: the lines of what was brought later that stood in view before this
    fetchJson(`/api/channels/${encodeURIComponent(adapterId)}/${encodeURIComponent(convId)}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(seen.length ? { seen } : {}) })
      .then((d) => {
        if (d && d.code === 'mark-unreadable') { if (!markSaid) showToast(routeErrorText(d), { type: 'warn' }); markSaid = true; return; }   // B-54e3: once, until a mark lands
        if (d && d.ok) { markSaid = false; gapsTold(`${adapterId}/${convId}`, seen); }
        if (d && (d.code === 'not-durable' || d.code === 'store-appeared' || d.code === 'store-blocked')) showToast(routeErrorText(d), { type: 'error' });
      })   // round 3: a failed mark is SAID (law F), never dropped — B-f276 1b: a paused or appeared store's refusal too (r566 word 2: at the press)
      .catch(() => {}).finally(() => { readInFlight = false; });
  }

  // P3: this conversation's proposals, rendered INLINE from the same store
  // the Outbox window reads (§9.2). Re-read on `channel-outbox-updated`.
  const outboxSec = el('div', 'chanwin-outbox-slot');
  // lane gmail-draft-not-a-message: THE DRAFTS SLOT — after the last message, before the Outbox; every row lands above it
  const draftSec = el('div', 'chanwin-drafts-slot');
  const tailSlot = () => (draftSec.isConnected ? draftSec : outboxSec.isConnected ? outboxSec : null);
  function renderDrafts() {
    const sec = renderDraftSection(draftsOf([...sentSeen, ...draftsSeen.values()].sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0))));
    if (sec) draftSec.replaceChildren(sec); else draftSec.textContent = '';
  }
  // lane channel-window-tidy: which decided lines are open and whether the handled ones are unfolded — the WINDOW's, so
  // every redraw (a broadcast, a rebuild, an emptied section) keeps them
  const outboxUi = { open: new Set(), fold: false };
  async function renderOutbox() {
    const r = await fetchJson(`/api/channels/outbox?conv=${encodeURIComponent(`${adapterId}/${convId}`)}`);
    if (!r || r.error) { outboxSec.textContent = ''; return; }
    // KEYED (2026-09-27): the section the last render drew is patched in place
    const prev = outboxSec.firstElementChild;
    const sec = renderInlineProposals(app, r.proposals || [], prev, { ui: outboxUi, onJump: (vid, at) => jumpTo(vid, { sent: at }) });
    if (!sec) { outboxSec.textContent = ''; return; }
    if (sec !== prev) outboxSec.replaceChildren(sec);
  }

  async function renderNow({ read = false, keepScroll = null } = {}) {
    const c = await renderBar();
    if (!c) return;
    listReady = false;   // from the clear to the last row: a scroll event in between is the rebuild's own
    try {
      list.textContent = '';
      gaps.cleared();
      drawn.clear();
      draftsSeen.clear(); sentSeen.length = 0; draftSec.textContent = '';
      oldest = null; oldestId = null;
      historyExhausted = false;
      placesOver();
      const n = await loadPage({});
      if (!n) list.appendChild(el('div', 'chanwin-empty', t('No messages yet.')));
      list.appendChild(draftSec);
      list.appendChild(outboxSec);
      await renderOutbox();
      list.scrollTop = keepScroll === null ? list.scrollHeight : keepScroll;
    } finally { listReady = true; }
    if (read && (c.unread || seenGaps(`${adapterId}/${convId}`).length)) markRead();
  }

  // Paging upward: one page per top-scroll, oldest-first (the same shape the
  // panel and the chat view use — a window never loads a 90-day log whole).
  //
  // A SCROLL EVENT IS DISPLACEMENT; THE PERSON'S INPUT IS INTENT (verify round 3, 2026-09-27 — the chat view's
  // 2.307.0 rule). Round 2's `listReady` knows the rebuild's own clear; a MAXIMIZE whose pane outgrows the
  // content (any resize: the sidebar, a rotation, another client's layout sync), a fold of a quote, a day
  // pill's dedupe and a refused picture shrinking to a chip all CLAMP scrollTop to 0 and the browser dispatches
  // the same event — reproduced: a maximize read `?before=` and POSTed `/older`, a metered vendor request from a
  // window button. So the page is asked of PURE `pageUpVerdict`: a scroll event pages only with the person's
  // positioning input on record (a wheel, a touch move, a keyboard scroll, a held press on the scrollbar
  // gutter — never a press on a row: the fold toggle's own click is the clamp this guards); a wheel up / a
  // finger pulled down while ALREADY at the top asks directly (a room that fits its pane fires no scroll event
  // at all — it had no way to ask for older history before). `historyExhausted` refuses a wheel held at the top
  // from becoming a local fetch per event.
  let prepending = false;   // one upward page queued at a time (a scroll at the top fires many events)
  // THE INPUT ON RECORD IS TOWARD OLDER AND REMEMBERS THE ROOM IT SAW (verify round 4): round 3 recorded every
  // wheel, and a wheel DOWN at the bottom + a maximize 200 ms later paged — and POSTed /older — on the maximize's
  // own clamp. Only a wheel up, a finger moving DOWN, an up key and a gutter press are input; each records the
  // room (scrollHeight − clientHeight) it saw, and a scroll event on a SMALLER room is a clamp (the browser clamps
  // scrollTop only when the room shrinks; a scroll, a prepend and an append never shrink it) — refused by name.
  let inputAt = 0, roomAtInput = null, gutterDrag = false, touchY = null, touchPrevY = null;
  // verify round 6: quiet until this instant after a page that landed nothing or a refusal (PURE `holdUntilAfter`)
  let holdUntil = 0;
  const roomOf = () => list.scrollHeight - list.clientHeight;
  const noteInput = () => { inputAt = Date.now(); roomAtInput = roomOf(); };
  const facts = (cause) => ({ cause, scrollTop: list.scrollTop, prepending, listReady, historyExhausted, inputAt, now: Date.now(), gutterDrag, room: roomOf(), roomAtInput, holdUntil });
  // verify round 6: THE SCROLLERS BETWEEN AN EVENT'S TARGET AND THE LIST (a code block over its max-height, an edit box)
  // — one that can still scroll UP owns a wheel up / a finger down / an up key made inside it (the browser scrolls IT,
  // not the list); at its top the input chains to the list and is the list's (PURE `nestedScrollTop`)
  const innerScrollTop = (target) => {
    const boxes = [];
    for (let el = target; el && el !== list && el.nodeType === 1; el = el.parentElement) boxes.push({ scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight });
    return nestedScrollTop(boxes);
  };
  function pageUp(cause) {
    if (!pageUpVerdict(facts(cause)).page) return;
    prepending = true;
    // the reader's row keeps its place where the rows go in (`keepView`), whatever ran in between and wherever they scrolled while the page was read
    serial(() => loadPage({ prepend: true })).catch(() => {}).finally(() => { prepending = false; });
  }
  // a wheel is input toward older only as a PLAIN vertical wheel up (round 6: Ctrl = the browser's zoom / a pinch,
  // Shift = a horizontal scroll — neither moves the list, both POSTed /older at the top) made on the list itself, not
  // inside a nested scroller that can still scroll up (a code block over 360 px: 4/4 POSTs on a fitting room)
  list.addEventListener('wheel', (e) => { if (wheelTowardOlder({ deltaY: e.deltaY, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, innerScrollTop: innerScrollTop(e.target) })) { noteInput(); pageUp('wheel'); } }, { passive: true });
  list.addEventListener('touchstart', (e) => { touchY = touchPrevY = e.touches && e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  list.addEventListener('touchmove', (e) => {
    const y = e.touches && e.touches[0] ? e.touches[0].clientY : null;
    if (innerScrollTop(e.target) > 0) { touchPrevY = y; return; }   // round 6: the finger is scrolling a nested scroller (a code block), not the list
    if (y !== null && touchPrevY !== null && y > touchPrevY) noteInput();   // the finger moving DOWN = toward older
    touchPrevY = y;
    if (touchY !== null && y !== null && y - touchY >= PULL_PX) { touchY = y; pageUp('pull'); }
  }, { passive: true });
  // an up key: on record for the scroll it makes; at the top already (no scroll event can come) it asks directly —
  // unless it was TYPED in a text field inside the list (verify round 5: the inline proposal card's Reject reason
  // box / Edit textarea; a caret key there bubbled here and, on a room that fits its pane, POSTed /older) or pressed
  // with the focus in a nested scroller that can still scroll up (round 6: a focused code block — Chrome focuses an
  // overflow:auto element — ArrowUp / PageUp there scroll the block and POSTed /older)
  list.addEventListener('keydown', (e) => { if (isUpKey(e.key) && !isTypingTarget({ tagName: e.target && e.target.tagName, type: e.target && e.target.type, editable: !!(e.target && e.target.isContentEditable) }) && !(innerScrollTop(e.target) > 0)) { noteInput(); pageUp('key'); } });
  // lane reaction-hover: THE PHONE'S DOOR to a message's actions (no hover there — the bar is not drawn): a long press
  // (the product's contextmenu synthesis) — and a right click on a desktop — opens the row's SAME actions as a menu, the
  // explorer's touch rows. A link, a picture or a text selection keeps the browser's own menu (open / save / copy); a
  // reaction chip's long press is its who-list (the chip stops the event first).
  split.addEventListener('contextmenu', (ev) => {
    const row = ev.target && ev.target.closest ? ev.target.closest('.chanmsg[data-vid]') : null;
    if (!row || !row._acts || ev.target.closest('a[href], img, textarea, input, .chanmsg-bar')) return;
    const sel = window.getSelection ? window.getSelection() : null;
    if (sel && !sel.isCollapsed && sel.anchorNode && row.contains(sel.anchorNode)) return;
    const acts = row._menu ? row._menu() : row._acts();
    if (!acts.length) return;
    ev.preventDefault(); ev.stopPropagation();
    msgActionMenu(ev.clientX, ev.clientY, acts, row.querySelector(':scope > .chanmsg-head') || row);
  }, { signal: winInfo._listenerCtl?.signal });
  list.addEventListener('pointerdown', (e) => {
    const r = list.getBoundingClientRect();
    if (isGutterPress({ clientX: e.clientX, left: r.left, clientWidth: list.clientWidth })) { gutterDrag = true; noteInput(); }
  }, { passive: true });
  // the press ends wherever the pointer is released (a gutter drag routinely leaves the list) — bound to the
  // window's controller like every other document-level listener here
  const endDrag = () => { if (gutterDrag) { gutterDrag = false; noteInput(); } };
  window.addEventListener('pointerup', endDrag, { signal: winInfo._listenerCtl?.signal });
  window.addEventListener('pointercancel', endDrag, { signal: winInfo._listenerCtl?.signal });
  /** The reader is at the newest (the last scroll event's fact; a fresh window is) — a resize keeps them there. */
  let tail = true;
  list.addEventListener('scroll', () => { tail = atTail(list); pageUp('scroll'); });
  // A RESIZE KEEPS THE READER AT THE NEWEST (round 3): a maximize that lets the content fit clamps the offset to
  // 0, and the un-maximize after it left the reader at the OLDEST row of the page (the browser has nothing to
  // restore); a phone's keyboard shrinking the pane is the same. The list's own box is observed; the re-tail is
  // a scroll SET, which the verdict above never pages on.
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => { if (tail && listReady && list.clientHeight > 0) list.scrollTop = list.scrollHeight; });
    ro.observe(list);
    winInfo._listenerCtl?.signal.addEventListener('abort', () => ro.disconnect());
  }

  // Multi-client: the engine broadcasts ONE recomputed digest per pass, and a
  // window re-reads its own tail when its id is named (§10.4). It never marks
  // read from here — see markRead().
  //
  // THE HANDLER IS HELD IN A NAMED CONST AND REMOVED BY NAME (r2). `off?.()`
  // on the result of `onGlobal` was a silent no-op for as long as that method
  // returned undefined, so a CLOSED window kept re-rendering, kept fetching
  // and kept POSTing /read over the user's mark — plus its whole detached DOM
  // subtree.
  //
  // THE LOAD-BEARING HALF IS `onGlobal` RETURNING ITS OWN UNSUBSCRIBE (src/lib/ws.js)
  // — MEASURED: with that restored and this spelled `off?.()` again the e2e
  // leg is ALL PASS, so this form is a BELT, not a second protection. It is
  // here because a teardown that silently depends on a return value nobody
  // asserts is exactly how the class came back the first time; the contract
  // itself is pinned by test-channels-e2e ⑧, which goes red on that layer
  // alone.
  const onBroadcast = (msg) => {
    if (msg.type === 'channel-outbox-updated') {
      // the proposal store changed: re-read ONLY this conversation's cards
      // (the digest broadcast that follows repaints the bar)
      if (msg.outbox && Array.isArray(msg.outbox.proposals) && !msg.outbox.proposals.some((p) => p.adapterId === adapterId && p.convId === convId) && !outboxSec.firstChild) return;
      renderOutbox().catch(() => {});
      return;
    }
    if (msg.type !== 'channels-updated') return;
    // 2026-09-26: a PARTIAL broadcast names its rows by KEY — a pass that
    // changed nothing (or changed other conversations) repaints nothing here;
    // a WHOLE digest (an account-level change) repaints every window
    const key = `${adapterId}/${convId}`;
    // lane channel-threads (§4.4): a SIDE change (reactions) and a thread's stats ride the broadcast as the RESULT —
    // applied to the drawn rows IN PLACE by key; no /messages fetch, no row rebuilt (another client's reaction lands
    // on the chip under the reader's pointer as a re-spelled count)
    // lane lark-threads (B3): the owner named an author — that author's heads re-spelled in place (no fetch, no rebuild)
    if (msg.authors && msg.authors[adapterId]) { applyAuthors(msg.authors[adapterId]); if (!(msg.changedKeys && msg.changedKeys.includes(key))) return; }
    let sideOnly = applySide(msg);
    if (sideOnly && readsOut) toldMeanwhile.push(msg);
    // B-54e3: where the messages of a page drawn without its places stand is known now — or was given up
    if (msg.places && msg.places[key]) {
      placesHeard++;
      const landed = msg.places[key] === 'landed';
      if (pagesOwed.size) { if (landed) healPlaces().catch(() => {}); else placesUnread(); }
      if (landed && pane && pane.isOpen()) pane.onPlaces();
      sideOnly = true;
    }
    if (sideOnly) return;
    if (pane && pane.isOpen() && (!msg.partial || (Array.isArray(msg.changedKeys) && msg.changedKeys.includes(key)))) pane.onConversation();
    if (msg.partial) { if (!Array.isArray(msg.changedKeys) || !msg.changedKeys.includes(key)) return; }
    else if (Array.isArray(msg.changed) && msg.changed.length && !msg.changed.includes(convId)) return;
    // §25: an in-place PATCH (new rows appended, drawn rows untouched), never a rebuild
    patch().catch(() => {});
  };
  app.ws.onGlobal(onBroadcast);
  // a broadcast naming THIS conversation sent while the socket was down never
  // arrives (lane R2 verify r3): re-read the tail on every reconnect
  const onState = (up) => { if (up && lastConv) render().catch(() => {}); };
  app.ws.onStateChange?.(onState);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { app.ws.offGlobal(onBroadcast); } catch {} try { app.ws.offStateChange?.(onState); } catch {} });

  // Touching the window is a USER action, so it may mark read; a repaint may
  // not. Bounded by construction: once the mark lands the next digest says
  // `unread: 0` and every later click is a no-op. A line of what was brought later that was seen is told once too (B-7169): what lands behind
  // the mark moves no count.
  winInfo.element?.addEventListener('pointerdown', () => {
    if (lastConv && (lastConv.unread || seenGaps(`${adapterId}/${convId}`).length)) markRead();
  }, { signal: winInfo._listenerCtl?.signal });

  // THE WATCH HEARTBEAT (2026-09-26, design §6.2 "hot = open in a window"):
  // one beat now (a stale conversation is fetched at once) and one a minute
  // while the window lives; the server lets a beat lapse after 90 s.
  const beat = () => fetchJson(`${base}/watch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {});
  beat();
  const beatTimer = setInterval(beat, 60e3);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => clearInterval(beatTimer));

  render({ read: true }).catch((e) => showToast(String(e && e.message ? e.message : e), { type: 'error' }));
  // .212 (lane channel-search-view): a search hit opens the conversation AT that message — the window's own jump (W1),
  // after whatever render is queued
  winInfo._chanJump = (j) => queue.then(() => (j && j.vid ? jumpTo(j.vid, null) : null)).catch(() => {});
  if (opts.jump) winInfo._chanJump(opts.jump);
  return winInfo;
}

// ── THE AGENT-GROUP WINDOW (design §22.5, chunk g3) ───────────────────────
// The same window type and openSpec (`{action:'openChannel', adapterId:
// GROUP_ADAPTER_ID, convId:<groupId>}`), so layout restore, sync, tabs and
// the taskbar work unchanged. What differs is the OBJECT: a group's log is
// read from `/api/channel-groups/:id/messages`, its system records (create /
// invite / leave / kick / rename / archive) are worded HERE by kind with the
// device's `t` (the record's own `text` is the agent-facing English), and the
// composer SENDS DIRECTLY AS YOU — no proposal, no outbox: the owner's own
// words go out at once (§22.2 ①), @<member> wakes that member (a billed turn
// through the spend authorizer on the server; the toast says the count), and
// a preview under the box says who THIS text would wake before the click.
// Every name, message and invite context is agent-controlled ⇒ textContent.

/** A system record in the device's words; the agent-facing `text` is the fallback. */
function groupSysText(rec, nameOf) {
  const raw = rec.raw || {};
  const by = nameOf(raw.by || (rec.author && rec.author.id));
  const member = raw.member ? nameOf(raw.member, raw.name) : '';   // B-ff04: a member who LEFT keeps its last known name
  return groupSysWords(raw, by, member) || rec.text || '';   // the ONE table of these words (channel-words.js — the panel's preview reads it too)
}

/** `room` (row B-5418): the same group as a room of a team's talk window (./team-talk.js), which has a head of its own and says in its own words who takes a line: { head(bar, group, more: the press that opens the group's menu), leave(group), shut(group) → what stands in the place of the box | null,
 *  placeholder(group), line(group, wakes) → the words under the box, chip(member) → beside a name | null, empty(group), openChat(member), sent(answer) }. `winInfo` is then that room's own stand-in: { id, element, _listenerCtl } */
export function openGroupWindow(app, winInfo, groupId, { bar, list, foot }, room = null) {
  let group = null;
  const takenBack = {};   // B-0ec4: the messages taken back that this window was told of — a page names its own, an event the newest (never the whole index)
  const withTaken = (g) => ({ ...g, takenBack: takenBackJoin(takenBack, g.takenBack) });   // …on every row this window keeps
  let oldest = null;
  const seen = new Set();   // vendorIds already drawn — a broadcast's record may be one we appended from the send answer
  // B-ff04 ③: a member is shown by NAME through the ladder (memberName) — a member who left by the last name the log
  // knew (`known`, learned from every record drawn), its id only when no name was ever seen
  const known = new Map();
  const liveNames = () => new Map(((app && app.sidebar && app.sidebar._webuiSessions) || []).filter((s) => s && !s.early?.fork && (s.backendSessionId || s.claudeSessionId)).map((s) => [s.backendSessionId || s.claudeSessionId, s.name || '']));   // row B-f7b2: a waiting copy shows its source's id
  const nameOf = (id, snapshot = null) => {
    if (id === OWNER) return t('You');
    return memberName(id, { group, live: liveNames(), known, snapshot }) || t('unknown');
  };
  /** A message body: words as TEXT, a mention as a chip named by id (the member's current name) that opens its
   *  session — chips only where the record's own mentions put them (groupBodyRuns); selectable and copyable. */
  const groupBody = (rec) => {
    if (rec.raw && rec.raw.words) return lastWordsBody(rec.text);
    const body = el('div', 'chanmsg-body chan-group-body');
    for (const r of groupBodyRuns(rec)) {
      if (r.k !== 'at') { body.appendChild(document.createTextNode(r.text)); continue; }
      const chip = el('span', 'chanblk-at chan-at', '@' + nameOf(r.id, r.text.slice(1)));
      chip.dataset.mention = r.id;
      chip.setAttribute('role', 'link');
      chip.title = t('Open this agent\'s conversation');
      body.appendChild(chip);
    }
    const masked = maskedNoteOf(groupBodyRuns(rec).map((r) => r.text).join(''), t);   // lane mask-value-shape: a link a belt masked inside — the note
    if (masked) body.appendChild(el('div', 'masked-link-note', masked));   // r2 (m7): its own line, never glued to the last word
    return body;
  };
  const openMember = (cid) => {
    const s = ((app && app.sidebar && app.sidebar._webuiSessions) || []).find((x) => x && !x.early?.fork && (x.backendSessionId || x.claudeSessionId) === cid);
    if (s) openSessionOf(app, s.id); else showToast(t('That agent session is no longer running'), { type: 'warn' });
  };

  function renderGroupRecord(rec, { cont = false } = {}) {
    const raw = rec.raw || {};
    if (raw.kind && raw.kind !== 'message') {
      const row = el('div', 'chanmsg chanmsg-sys' + (isCleared(rec) ? ' chanmsg-cleared' : ''));
      row.dataset.at = String(rec.at || 0);
      row.dataset.vid = rec.vendorId || '';
      row.appendChild(el('div', 'chanmsg-sys-line', `${groupSysText(rec, nameOf)} · ${stamp(rec.at)}`));
      if (raw.kind === 'invite' && raw.context) row.appendChild(el('div', 'chanmsg-ctx', raw.context));
      if (isCleared(rec)) row.appendChild(el('div', 'chanmsg-ctx rc-cleared', clearedText())); // its context / previous name went with the clear
      return row;
    }
    const self = !!(rec.author && (rec.author.isSelf || rec.author.id === OWNER));
    const row = el('div', 'chanmsg' + (cont ? ' chanmsg-cont' : '') + (self ? ' chanmsg-self' : ' chanmsg-agent'));
    row.dataset.at = String(rec.at || 0);
    row.dataset.author = authorKey(rec);
    row.dataset.vid = rec.vendorId || '';
    const who = self ? t('You') : nameOf(rec.author && rec.author.id) || (rec.author && rec.author.name) || t('(no sender)');
    if (!cont) {
      // THE LOOK (channel-polish): the same author circle the channel window draws (the owner in the accent)
      row.appendChild(avatar({ name: who, key: authorKey(rec), self }, null, 'chanmsg-av'));
      const head = el('div', 'chanmsg-head');
      const beside = room && !self && room.chip(rec.author && rec.author.id);
      head.append(el('b', '', who), ...(beside ? [beside] : []), el('span', 'chanmsg-at', stamp(rec.at)));
      row.appendChild(head);
    } else {
      const when = el('span', 'chanmsg-at chanmsg-at-hover', stamp(rec.at));
      when.title = fullStamp(rec.at);
      row.appendChild(when);
    }
    // a CLEARED message ("Clear content…"): its place, time and author stay; its words read the cleared sentence, dimmed
    row.appendChild(isCleared(rec) ? el('div', 'chanmsg-body rc-cleared', clearedText()) : groupBody(rec));
    // row B-5418: the files a report names. Nobody read them for it: a press opens the path on the machine whoever named it runs on, and one that is not there any more says so then
    if (Array.isArray(raw.filePaths) && raw.filePaths.length && !isCleared(rec)) { const box = el('div', 'chanmsg-atts'); for (const f of raw.filePaths) { const b = el('button', 'chanmsg-att'); b.type = 'button'; b.title = f; b.dataset.path = f; b.appendChild(el('span', 'chanmsg-att-name', f.split('/').pop())); box.appendChild(b); } row.appendChild(box); }
    // row B-5418: nobody sent this one. It is what the member said last in a turn that the person's line was in (src/room-owed.js), and its chat has the rest: a press goes there, by the names' own handler
    if (raw.words && !isCleared(rec)) { const w = el('div', 'chanmsg-words', raw.cut ? t('The last words of its turn, cut short. The rest is in its chat.') : t('The last words of its turn')); w.dataset.mention = (rec.author && rec.author.id) || ''; w.setAttribute('role', 'link'); w.title = t('Open this agent\'s conversation'); row.appendChild(w); }
    // WHERE IT STANDS (lane group-pending, the owner 2026-10-01): "Waiting for beta's next turn" / "Read by beta" under
    // every message, the owner's own included — a KEYED line (the row's vendorId) patched in place by drawDelivery
    const dlv = el('div', 'chanmsg-dlv');
    const dot = el('span', 'chanmsg-dlv-dot');
    dot.setAttribute('aria-hidden', 'true');
    dlv.append(dot, el('span', 'chanmsg-dlv-text', ''));
    row.appendChild(dlv);
    drawDelivery(row, rec);
    if (isCleared(rec)) row.classList.add('chanmsg-cleared');
    else {
      // the message's ⋯ (verify r2: the verb had no visible door) — the message's hover action bar (lane reaction-hover:
      // the SVG glyph in the one bar every message wears, never a text "⋯"), the same menu as a right-click; on touch a
      // long-press is the door (the bar is not drawn there). Its click is the list's delegated `.chanmsg-more` handler.
      const bar = renderMsgBar(msgBarActions({ group: true }).map((id) => ({ id, label: t('More actions'), cls: 'chanmsg-more' })));
      if (bar) row.appendChild(bar);
      // lane channel-touch-menu: the touch … (a long press on the words selects them) — the same delegated handler
      if (isTouchFirst()) row.appendChild(renderMsgMore(null, 'chanmsg-more'));
    }
    return row;
  }
  /** THE LINE UNDER A MESSAGE, patched in place (lane group-pending): the model's ONE rule (`deliveryOf` over the
   *  group's markers, notify modes and the drawn log's departures) worded by `deliveryLineText`; the line's
   *  signature is what it prints (every recipient's state + name) — an unchanged verdict touches nothing, so a
   *  broadcast never re-creates the node under the pointer. `tone` drives the dot: hollow while anyone waits,
   *  filled once it reached everyone it could. */
  function drawDelivery(row, rec, log = null) {
    const line = row.querySelector(':scope > .chanmsg-dlv');
    if (!line) return;
    const rows = group ? deliveryOf(group, rec, { log: log || [...drawn.values()] }) : [];
    const words = deliveryLineText(rows);
    // B-eba8: an awaited message says where its await stands (PURE awaitState over the view's `awaits`)
    const aw = group && rec.raw && rec.raw.await ? awaitLineText(awaitState(rec, (group.awaits || {})[rec.vendorId], Date.now())) : '';
    if (words && aw) { words.text += ' · ' + aw; words.title += '\n' + aw; }
    const sig = words ? JSON.stringify([words.tone, rows.map((r) => [r.member, r.state, r.name, r.at, r.why || '', r.stopped ? 1 : 0]), aw, words.title]) : '';   // (`title` holds each row's sentence: a start that failed, an answer that did not come)
    if (line.dataset.sig === sig) return;
    line.dataset.sig = sig;
    if (!words) { line.hidden = true; line.removeAttribute('data-tone'); line.title = ''; line.querySelector('.chanmsg-dlv-text').textContent = ''; return; }
    line.hidden = false;
    line.dataset.tone = words.tone;
    line.title = words.title;
    line.querySelector('.chanmsg-dlv-text').textContent = words.text;
  }
  /** Every drawn message's line re-judged (a broadcast moved a marker, a member's mode, or landed a departure). */
  function redrawDelivery() {
    const log = [...drawn.values()];
    for (const row of list.querySelectorAll('.chanmsg[data-vid]:not(.chanmsg-sys)')) {
      const rec = drawn.get(row.dataset.vid);
      if (rec) drawDelivery(row, rec, log);
    }
  }
  /** The records a clear replaced (the broadcast's `cleared`): each drawn row is re-drawn IN PLACE —
   *  same slot, same continuation state — never appended, never a list rebuild. */
  function patchCleared(list2) {
    for (const c of list2 || []) {
      if (!c || c.groupId !== groupId || !c.record) continue;
      const row = list.querySelector(`.chanmsg[data-vid="${CSS.escape(String(c.vendorId || ''))}"]`);
      if (!row) continue;
      row.replaceWith(renderGroupRecord(c.record, { cont: row.classList.contains('chanmsg-cont') }));
    }
  }
  // the record behind a drawn row (for its menu): the page or the broadcast that drew it
  const drawn = new Map();   // vendorId → record
  // THE RECORDS A CLEAR REPLACED while this window was open (the broadcast's `cleared` — the sentence, no word): a page
  // that was on its way when the clear landed was read before it, and must never draw the original over it (lane-redact
  // verify r5 — client-side order: patchCleared finds no row for a record the page has not placed yet)
  const clearedSeen = new Map();   // vendorId → the cleared record

  /** Append records (oldest-first) at the bottom or prepend a page at the top. */
  function place(recs, { prepend = false } = {}) {
    const fresh = recs.filter((r) => r && !seen.has(r.vendorId)).map((r) => clearedSeen.get(r.vendorId) || r);
    if (!fresh.length) return 0;
    for (const r of fresh) { seen.add(r.vendorId); drawn.set(r.vendorId, r); learnNames(known, r); }
    const frag = document.createDocumentFragment();
    let prev = null;
    if (!prepend) { const tail = [...list.querySelectorAll('.chanmsg')].pop(); if (tail) prev = { at: Number(tail.dataset.at), author: { id: tail.dataset.author }, raw: { kind: tail.classList.contains('chanmsg-sys') ? 'sys' : 'message' } }; }
    for (const rec of fresh) {
      if (!prev || dayKey(prev.at) !== dayKey(rec.at)) frag.appendChild(daySeparator(rec.at));
      const isMsg = !(rec.raw && rec.raw.kind && rec.raw.kind !== 'message');
      const prevMsg = prev && !(prev.raw && prev.raw.kind && prev.raw.kind !== 'message');
      const cont = isMsg && prevMsg && dayKey(prev.at) === dayKey(rec.at) && authorKey(prev) === authorKey(rec) && (Number(rec.at) - Number(prev.at)) < GROUP_MS;
      frag.appendChild(renderGroupRecord(rec, { cont }));
      prev = rec;
    }
    list.querySelector('.chanwin-empty')?.remove();
    const stick = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    const lay = () => { if (prepend) list.insertBefore(frag, list.firstChild); else list.appendChild(frag); dedupeDaysIn(list); };
    if (prepend) keepView(list, lay); else lay();   // B-9506: from where the reader is NOW, not from where the page was asked
    if (!prepend && stick) list.scrollTop = list.scrollHeight;
    return fresh.length;
  }

  // every group entry a broadcast carried bumps it: a page answered before a newer entry landed never replaces it (the
  // entry's `lastText` is a message's words — lane-redact verify r6, the first page raced a clear)
  let groupGen = 0, behind = false, catching = false;   // (`behind`: the connection was down and no page has been read since)
  let groupUnreadSaid = false;   // 主开发 r7157: «older messages could not be read» said once until a page lands (the platform window's rule)
  // r7390 (5): the FIRST page could not be read — a broadcast never draws messages under its sentence; one that brings this group's
  // messages asks the first page again (one ask at a time: `rereading`)
  let firstFailed = false, rereading = false;
  // r7493 (b): ONE re-read at a time — the Retry and a broadcast's ask go through the same door
  const reread = () => { if (rereading) return; rereading = true; render().catch(() => {}).finally(() => { rereading = false; }); };
  // r7493 MUST 2: what a person TYPED is never dropped by a redraw the person did not ask for — the foot is drawn ONCE for this group's
  // state (open / archived): a page that lands, a failure said again, a broadcast keep the box and its words (and the caret) as they are
  let footState = null, shutNow = false, retell = null, unsent = '';   // (`retell`: the word at the box, told again as the members change · `unsent`: what stood in a box that had to go, for the next one)
  function drawFootOnce() { const st = group && group.archivedAt ? 'archived' : 'open'; if (footState === st && foot.firstChild) return; footState = st; drawFoot(); }
  // r7492: a FIRST page that could not be read leaves the group unknown (only a page that lands, or a broadcast, names it): ONE ask
  // of the groups' list route (it reads groups.json, never the log) names its row — then the bar and the box to write in stand AT
  // OPEN. One ask in the window's life, never a retry of its own, never a timer; an ask that fails leaves the window as it is (the
  // Retry is the one door); the request ends with the window (its abort signal); the row's strings reach the page as TEXT
  // (drawBar / drawFoot write names with textContent — a group's name is another party's text)
  let groupAsked = false;
  async function knowGroup() {
    if (groupAsked || group) return;
    groupAsked = true;
    const g0 = groupGen;   // H7: a broadcast that lands while the ask waits names the group itself, newer
    const r = await fetchJson('/api/channel-groups', { signal: winInfo._listenerCtl?.signal });   // fetchJson: null on a failure or an abort
    if (groupGen !== g0) return;   // a broadcast landed meanwhile: its row is the newer one (it drew the bar and the box)
    const g = r && Array.isArray(r.groups) ? r.groups.find((x) => x && x.id === groupId) : null;
    if (!g || group || !firstFailed || winInfo._listenerCtl?.signal?.aborted) return;   // a page or a broadcast named it meanwhile, or the window closed
    group = g; drawBar(); drawFootOnce();
  }
  async function loadPage({ prepend = false } = {}) {
    const q = new URLSearchParams({ limit: String(PAGE) });
    if (prepend && oldest !== null) q.set('before', String(oldest));
    const g0 = groupGen;
    const r = await fetchJson(`/api/channel-groups/${encodeURIComponent(groupId)}/messages?${q}`, { byItself: asksByItself(winInfo) });   // row B-0577: whose the window is, asks
    if (!r || r.error) return { error: r || {} };
    if (r.group && groupGen === g0) group = r.group; if (r.group && group) group = withTaken({ ...group, takenBack: r.group.takenBack });
    const recs = r.records || [];
    if (recs.length) oldest = Number(recs[0].at) || 0;
    return { n: place(recs, { prepend }) };
  }

  function drawBar() {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'icon-btn';
    more.title = t('More actions');
    more.appendChild(icon('more', 13));
    more.onclick = (ev) => {
      ev.stopPropagation();
      const rr = more.getBoundingClientRect();
      const items = [{ label: t('Members & notifications…'), action: () => showGroupDetail(app, group) }];
      if (!group.archivedAt) {
        if (!(group.pair && group.pair.length)) items.push({ label: t('Invite…'), action: () => showGroupMembersDialog(app, { group }) });
        items.push({ separator: true }, { label: t('Rename…'), action: () => renameGroup(group) }, { label: t('Archive'), action: () => archiveGroup(group) });
        if (room) items.push({ label: t('Leave this group'), action: () => room.leave(group) });
      }
      showContextMenu(rr.left, rr.bottom + 2, items);
    };
    if (room) { room.head(bar, group, more); return; }
    bar.textContent = '';
    app.wm.setTitle(winInfo.id, group.name || groupId);
    bar.appendChild(avatar({ name: group.name || groupId, key: `${GROUP_ADAPTER_ID}/${groupId}`, glyph: 'users' }, null, 'chanwin-av'));
    const headCol = el('div', 'chanwin-head');
    bar.appendChild(headCol);
    const titleRow = el('div', 'chanwin-title-row');
    titleRow.appendChild(el('b', '', group.name || groupId));
    const chipB = document.createElement('button');
    chipB.type = 'button';
    chipB.className = 'chan-members-chip';
    chipB.dataset.groupMembers = '1';
    chipB.appendChild(icon('users', 11));
    chipB.appendChild(el('span', '', t('{n} members', { n: (group.members || []).length })));
    chipB.title = t('Members & notifications…');
    chipB.onclick = () => showGroupDetail(app, group);
    titleRow.appendChild(chipB);
    titleRow.appendChild(more);
    headCol.appendChild(titleRow);
    const names = (group.members || []).map((m) => m.name || String(m.member).slice(0, 8));
    const kind = group.pair && group.pair.length ? t('Direct conversation') : t('Agent group');
    const meta = el('div', 'chanwin-meta', [kind, t('You (observer)'), ...names].join(' · ') + (group.archivedAt ? ' · ' + t('Archived') : ''));
    meta.title = t('You see every message; each agent is woken only by its own notify mode or an @mention.');
    headCol.appendChild(meta);
  }

  function drawFoot() {
    unsent = foot.querySelector('textarea')?.value || unsent; retell = null; foot.textContent = '';
    const shut = room && room.shut(group); shutNow = !!shut; if (shut) { foot.appendChild(shut); return; }
    const mode = composerMode({ group });
    if (mode.mode === 'archived') {
      const ro = el('div', 'chanwin-readonly');
      ro.appendChild(el('span', '', t('Archived — the log is kept, nothing new can be posted.')));
      foot.appendChild(ro);
      return;
    }
    const comp = el('div', 'chanwin-composer chan-group-composer');
    comp.dataset.groupComposer = '1';
    const ta = document.createElement('textarea');
    ta.placeholder = room ? room.placeholder(group) : t('Message the group as You — @name wakes that agent');
    ta.rows = 2;
    const pop = el('div', 'chan-mention-pop');
    pop.style.display = 'none';
    const row = el('div', 'chanwin-composer-row');
    const note = el('div', 'chanwin-note', '');
    const sendBtn = btn(t('Send'), null, 'mounts-btn-primary');
    sendBtn.dataset.groupSend = '1';
    sendBtn.prepend(icon('send', 11));
    row.append(note, sendBtn);
    comp.append(pop, voiceField(ta, attachDictation(ta)), row);
    foot.appendChild(comp);
    autosizeEditor(ta, { minRows: 2 });
    // B-ff04 ①: the members the person PICKED from the @ list, in order — sent as places by id, never re-read by name
    let picks = [];
    const spansOf = (s) => pickedSpans(s, picks);
    // the preview: who THIS text would wake — said before the click (and an @ the server would refuse, first)
    const preview = () => {
      picks = picksStanding(ta.value, picks);
      const bad = atProblem(group, ta.value, { picked: spansOf(ta.value) });
      if (bad) { note.classList.add('chan-warn'); note.textContent = groupErrorText(bad); return; }
      const w = wakePreview(group, ta.value, { picked: spansOf(ta.value) });
      if (room) { note.classList.remove('chan-warn'); note.textContent = [room.line(group, w), holdsText(holdsPreview(group, ta.value, { picked: spansOf(ta.value) }))].filter(Boolean).join(' '); return; }
      note.classList.toggle('chan-warn', w.length > 0);
      note.textContent = w.length
        ? t('Will wake {names} — {n} billed turn(s)', { names: w.map((x) => x.name).join(', '), n: w.length })
        : t('Sent as You. Members on "next turn" read it in their next report — nobody is woken.');
      const onHold = holdsText(holdsPreview(group, ta.value, { picked: spansOf(ta.value) })); if (onHold) note.textContent += ` · ${onHold}`;
    };
    // the @-autocomplete over the member list
    let q = null, cands = [], sel = 0;
    const closePop = () => { pop.style.display = 'none'; q = null; cands = []; };
    const drawPop = () => {
      pop.textContent = '';
      if (!q || !cands.length) { pop.style.display = 'none'; return; }
      cands.forEach((c, i) => {
        const it = el('div', 'chan-mention-item' + (i === sel ? ' chan-mention-on' : ''), c.name);
        it.dataset.member = c.member;
        it.addEventListener('mousedown', (ev) => { ev.preventDefault(); pick(i); });
        pop.appendChild(it);
      });
      pop.style.display = '';
    };
    const pick = (i) => {
      const c = cands[i];
      if (!c || !q) return;
      const r = insertMention(ta.value, q, c.name);
      picks.push({ id: c.member, name: c.name });
      ta.value = r.text;
      ta.setSelectionRange(r.caret, r.caret);
      closePop();
      preview();
      ta.focus();
    };
    const update = () => {
      q = mentionQuery(ta.value, ta.selectionStart);
      cands = q ? mentionCandidates(group.members || [], q.query) : [];
      sel = 0;
      drawPop();
      preview();
    };
    ta.addEventListener('input', update);
    ta.addEventListener('click', update);
    ta.addEventListener('blur', () => setTimeout(closePop, 120));
    ta.addEventListener('keydown', (e) => {
      if (pop.style.display !== 'none' && cands.length) {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % cands.length; drawPop(); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + cands.length) % cands.length; drawPop(); return; }
        if (!imeOwnsKey(e) && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); pick(sel); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePop(); return; }
      }
      if ((e.ctrlKey || e.metaKey || (room && !e.shiftKey && !isTouchDevice() && app.settings?.get?.('chat.enterSends') !== false)) && enterSubmits(e)) { e.preventDefault(); sendBtn.click(); }   // (in a team's window by the chat's own setting: there one box is beside the other)
    });
    sendBtn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) return;
      sendBtn.disabled = true;
      // the count the preview SAID travels with the send (r2): the server refuses
      // `wake-count-mismatch` if the act would wake a different number
      const mentions = spansOf(text);
      const r = await fetchJson(`/api/channel-groups/${encodeURIComponent(groupId)}/post`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, mentions, expectWakes: wakePreview(group, text, { picked: mentions }).length }) });
      sendBtn.disabled = false;
      if (!r || r.error) {
        // r3: a `wake-count-mismatch` CARRIES the view the server counted
        // against (live names — a member renamed since this window drew them):
        // repaint from it, so the preview, the @-autocomplete and the next
        // click count against the same names the server does
        if (r && (r.code === 'wake-count-mismatch' || r.code === 'unknown-mention' || r.code === 'ambiguous-mention') && r.group && r.group.id === groupId) { group = { ...group, ...r.group }; drawBar(); preview(); }
        showToast(groupErrorText(r), { type: 'error' });
        return;
      }
      ta.value = '';
      ta._autosize.fit();
      picks = [];
      preview();
      // the send answers with its record — drawn NOW, never waiting for the broadcast echo
      if (r.message) place([r.message]);
      if (r.group) { group = { ...group, ...r.group }; }
      if (room) room.sent(r); else showToast(`${t('Sent')} — ${wakeEchoText(r)}`);
    };
    if (unsent) { ta.value = unsent; unsent = ''; ta._autosize?.fit(); } retell = preview; preview();
  }

  let readInFlight = false;
  function markRead() {
    if (readInFlight) return;
    readInFlight = true;
    fetchJson(`/api/channel-groups/${encodeURIComponent(groupId)}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', byItself: asksByItself(winInfo) })
      .catch(() => {}).finally(() => { readInFlight = false; });
  }

  async function render() {
    list.textContent = '';
    seen.clear(); drawn.clear(); oldest = null;
    const r = await loadPage({});
    // r7157: A LOG THAT COULD NOT BE READ is said as such, with its retry — never «No messages yet.» (said only when the log was read
    // and holds none) and never the not-found bar; the retry reads again from the start once the cause is gone
    if (r.error && r.error.code === 'page-unreadable') {
      list.appendChild(el('div', 'chanwin-err', t('The messages of this conversation could not be read just now — press Retry to read them again')));   // r7698: the sentence names the button it has
      const again = el('button', 'chanwin-retry', t('Retry'));
      again.addEventListener('click', () => { reread(); }, { signal: winInfo._listenerCtl?.signal });   // r7493 (b): one re-read at a time
      list.appendChild(again);
      firstFailed = true;
      if (group) { drawBar(); drawFootOnce(); }   // r7390 (5) + r7493 MUST 2: the bar and the box to write in stand — the box drawn once, its words kept
      else knowGroup();   // r7492: the group not known yet — ONE ask of the list route names it
      return;
    }
    firstFailed = false;   // r7493 (b): the «first page failed» state ends only once a page has LANDED (a broadcast during a re-read draws nothing)
    if (r.error || !group) {
      bar.textContent = '';
      bar.appendChild(el('div', 'chanwin-err', groupErrorText(r.error && r.error.code ? r.error : { code: 'not-found' })));
      foot.textContent = ''; footState = null;
      return;
    }
    if (!r.n) list.appendChild(el('div', 'chanwin-empty', room ? room.empty(group) : t('No messages yet.')));
    drawBar();
    drawFootOnce();
    list.scrollTop = list.scrollHeight;
    if (!room || !asksByItself(winInfo)) markRead();   // opening the window is a USER act (row B-5418: a team's talk that a layout laid again is none: its first touch reads it)
  }

  // a message's menu (right-click / long-press): Clear content… — the one confirm dialog; the broadcast's
  // `cleared` part then re-draws the row in place on every client (this one included)
  const msgMenu = (rec, x, y) => {
    const words = (rec.raw && rec.raw.kind && rec.raw.kind !== 'message') ? groupSysText(rec, nameOf) : (rec.text || '');
    // B-ff04: the words are COPYABLE from the menu too — the touch door (a long-press opens this menu), as the chat's own
    // message menu does; a drag still selects on desktop
    const items = [];
    if (String(words).trim()) items.push({ label: t('Copy text'), action: () => { copyText(String(words)); showToast(t('Copied')); } });
    items.push({ label: t('Clear content…'), action: () => { clearRecords([{ kind: 'group-message', groupId, id: rec.vendorId, at: rec.at, words }]); } });
    showContextMenu(x, y, items);
  };
  list.addEventListener('contextmenu', (ev) => {
    const row = ev.target.closest('.chanmsg[data-vid]');
    const rec = row && drawn.get(row.dataset.vid);
    if (!rec || isCleared(rec)) return;
    ev.preventDefault(); ev.stopPropagation();
    msgMenu(rec, ev.clientX, ev.clientY);
  }, { signal: winInfo._listenerCtl?.signal });
  list.addEventListener('click', (ev) => {
    const chip = ev.target.closest('.chan-at[data-mention], .chanmsg-words[data-mention]');
    if (chip && !String(window.getSelection && window.getSelection()).trim()) { ev.preventDefault(); ev.stopPropagation(); (room ? room.openChat : openMember)(chip.dataset.mention, chip.classList.contains('chanmsg-words')); return; }
    const file = ev.target.closest('.chanmsg-att[data-path]');
    if (file) { const at = file.closest('.chanmsg[data-vid]'), of = at && drawn.get(at.dataset.vid); ev.preventDefault(); ev.stopPropagation(); app.openFile(file.dataset.path, file.dataset.path.split('/').pop(), { host: (of && of.raw && of.raw.host) || undefined, attended: true }); return; }
    const more = ev.target.closest('.chanmsg-more');
    if (!more) return;
    const row = more.closest('.chanmsg[data-vid]');
    const rec = row && drawn.get(row.dataset.vid);
    if (!rec || isCleared(rec)) return;
    ev.preventDefault(); ev.stopPropagation();
    const q = more.getBoundingClientRect();
    msgMenu(rec, q.left, q.bottom + 2);
  }, { signal: winInfo._listenerCtl?.signal });
  list.addEventListener('scroll', () => {
    if (list.scrollTop > 4 || oldest === null) return;
    loadPage({ prepend: true }).then((x) => {
      // r7157: an older page that could not be read is SAID (once until a page lands) — nothing is marked as the end: scrolling up again
      // asks again from where it stood (`oldest` unmoved)
      if (x && x.error) { if (x.error.code === 'page-unreadable' && pageFailSay({ code: x.error.code, said: groupUnreadSaid })) { groupUnreadSaid = true; showToast(routeErrorText(x.error), { type: x.error.code === 'page-unreadable' ? 'warn' : 'error' }); } return; }
      groupUnreadSaid = false;   // a page landed: a later failure is said again
    }).catch(() => {});
  });

  // THE BROADCAST CARRIES BOTH HALVES: the recomputed list (the bar repaints
  // from its entry) and the new records (appended, deduplicated by vendorId —
  // the send answer may have drawn one already). No full re-render per event.
  const onBroadcast = (msg) => {
    if (msg.type !== 'channel-groups-updated') return;
    let g = Array.isArray(msg.groups) ? msg.groups.find((x) => x.id === groupId) : null;
    if (g) { groupGen++; g = withTaken(g); }
    // A CLEAR IS KEPT EVEN BEFORE THE FIRST PAGE (lane-redact verify r6, reproduced in chrome by the client census's stale
    // answers): a window opened (or replayed) while a clear landed returned here on `!group` and dropped the clear, and its
    // first page — read before the clear — drew the original words for good. The cleared records are remembered first
    // (clearedSeen: place() substitutes them) and so is the group's newest entry; nothing is drawn before the first page.
    // r7390 (5): the group becomes known while its first page could not be read — the bar and the box to write in stand at once
    if (firstFailed && g && !group) { group = g; drawBar(); drawFootOnce(); }
    if (Array.isArray(msg.cleared)) { for (const c of msg.cleared) if (c && c.groupId === groupId && c.record) { drawn.set(c.vendorId, c.record); clearedSeen.set(c.vendorId, c.record); } }
    if (!group) { if (g) group = g; return; }
    if (firstFailed) {
      // r7390 (5): never drawn UNDER «could not be read»: the bar follows the broadcast; this group's new messages ask the first
      // page again — a page that lands draws everything, a failure says it again
      if (g) { group = g; drawBar(); }
      if (Array.isArray(msg.messages) && msg.messages.some((m) => m && m.convId === groupId)) reread();
      return;
    }
    const wasArchived = !!group.archivedAt;
    if (g) { group = g; drawBar(); retell?.(); }
    const landed = Array.isArray(msg.messages) ? place(msg.messages.filter((m) => m && m.convId === groupId)) : 0;
    if (Array.isArray(msg.cleared)) patchCleared(msg.cleared);
    if (g && !!g.archivedAt !== wasArchived) drawFootOnce();   // the state changed: drawn for the new state
    if (room && g && !!room.shut(group) !== shutNow) { footState = null; drawFootOnce(); }   // (row B-5418: the person joined it, or left it)
    // the markers / modes (in `g`) or a departure (a landed record) may have moved a line under an earlier message
    if (g || landed) redrawDelivery(); if (behind) catchUp();
  };
  app.ws.onGlobal(onBroadcast);
  // WHAT WAS SAID WHILE THE CONNECTION WAS DOWN COMES BY NO BROADCAST (row B-5418): once it is back the newest page is asked for, and what it has and the list does not goes in by the broadcast's own road, below, with the reader
  // where they are. The list is laid anew, from that very page, only where the two do not meet or a line belongs between two that stand: a hole would look like none. Nobody opened anything, so nothing is marked as read. An ask
  // that fails is made again as the next broadcast comes (`behind`)
  async function catchUp() {
    if (catching || !group) return; if (firstFailed) { behind = false; reread(); return; } catching = true; const g0 = groupGen;
    const r = await fetchJson(`/api/channel-groups/${encodeURIComponent(groupId)}/messages?limit=${PAGE}`, { byItself: true }); catching = false; if (!r || r.error || winInfo._listenerCtl?.signal?.aborted) return; behind = false;
    const recs = r.records || [], last = [...drawn.values()].reduce((at, x) => Math.max(at, Number(x.at) || 0), 0); let fresh = recs.filter((x) => !seen.has(x.vendorId));
    if (fresh.length && (fresh.length === recs.length || fresh.some((x) => Number(x.at) < last))) { list.textContent = ''; seen.clear(); drawn.clear(); oldest = Number(recs[0].at) || 0; fresh = recs; }
    onBroadcast({ type: 'channel-groups-updated', groups: r.group && groupGen === g0 ? [r.group] : [], messages: fresh, cleared: recs.filter((x) => isCleared(x) && drawn.has(x.vendorId) && !isCleared(drawn.get(x.vendorId))).map((record) => ({ groupId, vendorId: record.vendorId, record })) });
  }
  const onState = (up) => { if (up) { behind = true; catchUp(); } };
  app.ws.onStateChange?.(onState);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { app.ws.offGlobal(onBroadcast); } catch {} try { app.ws.offStateChange?.(onState); } catch {} });
  winInfo.element?.addEventListener('pointerdown', () => { if (group && group.unread) markRead(); }, { signal: winInfo._listenerCtl?.signal });
  render().catch((e) => showToast(String(e && e.message ? e.message : e), { type: 'error' }));
  return winInfo;
}

/** Drop a day separator that repeats the one before it. */
function dedupeDaysIn(list) {
  let prev = null;
  for (const node of [...list.querySelectorAll('.chanmsg-day')]) {
    if (prev && prev.dataset.day === node.dataset.day) node.remove(); else prev = node;
  }
}

registerWindowType({
  type: 'channel', label: t('Channel'), icon: ICON,
  action: 'openChannel',
  replay: (app, spec, { syncId } = {}) => app.openChannel(spec.adapterId, spec.convId, { syncId }),
});
