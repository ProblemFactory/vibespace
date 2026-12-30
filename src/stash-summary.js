'use strict';
/**
 * WHAT IS WAITING FOR AN AGENT'S NEXT TURN — the stash made visible (the owner,
 * 2026-09-27: "能看到，只是会堆积到我下次发消息给它，这个有点 confusing，因为我在界面里完全看不到'有消息在
 * queue'这件事情"). PURE (imports nothing; CJS so the server's live session fact and the bundle's strip share
 * ONE spelling).
 *
 * Two stores hold notices for a conversation until its next context injection: the delivery ladder's durable
 * stash (src/server/conversation-deliver.js — channel receipts and wakes, agent messages, the browser handback, a
 * window request, a notice) and the Background Work engine's own (src/jobs.js pendingNotifs — a job result
 * refused by the spend ceiling or with no live inbox). `summarize({msg, jobs})` = the fact the `active-sessions`
 * payload carries per session: `{count, oldestAt, items:[{kind, label, n}]}` (null when nothing waits) — kinds
 * in KIND_ORDER, a peer's messages grouped by its NAME (a label the peer chose: the strip draws it as text).
 * A kind is decided by the entry's SOURCE and PATH (`source`, `kind`), the sender name only for the names
 * VibeSpace itself speaks under (src/notification-senders.js: 'Background Work · ', 'VibeSpace browser',
 * 'Channels · ') — never a peer's word for itself.
 * `stashSummaryWords(summary, t, {billed})` = the strip's words: the head ("3 notices are waiting for this
 * agent's next turn"), one part per kind ("a channel receipt", "2 job results", "a message from Ada"), the
 * button and — when handing over would start a billed turn — its cost in words.
 *
 * Gate: scripts/test-stash-strip.mjs.
 */

// 'group' (lane group-report-card): a group message waiting for this member's next turn — it lives in the groups
// engine, not in a stash (src/server/stash-handover.js adds the engine's preview as entries with source 'group'), so a
// hand-over never carries it: it rides the next turn, whoever starts it (lane stash-any-turn: the owner's message, a
// notification's or a receipt's wake, auto-resume's continue — or an @mention's wake)
const { CLEARED_TEXT } = require('./record-clear.js');
const { spendRowLink } = require('./spend-authorizer.js');   // lane login-request-card (the links unit's owed row link): the refused ceiling's row, as its link   // PURE: the stored sentence a clear leaves (worded by previewWords)
// 'retrying' (lane notify-retry, 2026-10-01): a notification the delivery ladder PARKED — the agent was alive and did
// not accept it at once (a transient miss on a live pid); it is posted again at the conversation's turn end and on a
// bounded backoff (src/server/conversation-deliver.js, the retry park). It is listed first: it is on its way, not
// waiting for a prompt. The fact carries `retrying: {n, nextAt, sent?}` beside the items (`sent`: how many of them went and got no answer).
const KIND_ORDER = Object.freeze(['retrying', 'channel-receipt', 'channel', 'channel-reaction', 'job', 'handback', 'window-request', 'design-comment', 'doc-comment', 'doc-edit', 'notice', 'group', 'peer']);
/** THE sender name of the reaction digest (lane channel-threads, spec §5.4 — `👍 ×3 on your reply in <conversation>`), spelled
 *  ONCE: the channels engine files under it, this module and the agent's injection read it. The naive-user pass
 *  (2026-09-28): a digest was a "channel message" in the strip — the owner could not tell a reaction from a message —
 *  and the agent's injection appended "a channel message is answered with vibespace-channels reply", inviting a reply
 *  to a 🎉. It is its own kind: `channel-reaction`. */
const REACTION_DIGEST_FROM = 'Channels · reactions';

/** One stash entry's kind. `job: true` = an entry of the jobs engine's own stash. */
function kindOf(e, { job = false } = {}) {
  if (job) return 'job';
  if (!e || typeof e !== 'object') return 'notice';
  const src = String(e.source || '');
  const from = typeof e.fromName === 'string' ? e.fromName.trim() : '';
  if (src === 'retry' && e.held && e.held.kind === 'packet') return from.startsWith('Background Work · ') ? 'job' : 'notice';   // row B-8c64: it waits for a full limit, and goes with the rest; it is not tried again and again
  if (src === 'retry' || (e.held && e.held.kind === 'retrying')) return 'retrying';
  if (src === 'group') return 'group';
  if (src === 'channel-receipt') return 'channel-receipt';
  if (src === 'channel') return from === REACTION_DIGEST_FROM ? 'channel-reaction' : 'channel';
  if (src === 'window-request') return 'window-request';
  if (src === 'doc-comment' || src === 'doc-edit') return src;   // lane doc-window: the USER's comments on a markdown file / the note that they saved it — the next turn reads them
  if (src === 'design-comment') return 'design-comment';   // lane design-core: the USER's own comment on an artboard, waiting because no live chat process could take it
  if (e.kind === 'notification') {
    if (from === 'VibeSpace browser') return 'handback';
    if (from.startsWith('Background Work · ')) return 'job';
    if (from === REACTION_DIGEST_FROM) return 'channel-reaction';
    if (from.startsWith('Channels · ')) return 'channel';
    return 'notice';
  }
  return 'peer';
}

/** The live session fact: null when nothing waits. */
function summarize({ msg = [], jobs = [], packet = null } = {}) {   // `packet` (row B-8c64): when what waits here for a full limit goes → { at, borrows, place, of }
  const groups = new Map();
  let count = 0, oldestAt = 0;
  const add = (kind, label, ts) => {
    const k = kind + '\u0000' + (label || '');
    const g = groups.get(k) || { kind, label: label || null, n: 0 };
    g.n += 1;
    groups.set(k, g);
    count += 1;
    const at = Number(ts) || 0;
    if (at > 0 && (!oldestAt || at < oldestAt)) oldestAt = at;
  };
  let retrying = null;   // {n, nextAt, sent?}: the parked ones, the soonest next attempt, and how many of them the agent may have already
  for (const e of Array.isArray(msg) ? msg : []) {
    const kind = kindOf(e);
    add(kind, kind === 'peer' || kind === 'group' ? String((e && e.fromName) || '').slice(0, 80) || null : null, e && e.ts);
    if (kind === 'retrying') { const at = Number(e && e.held && e.held.nextAt) || 0, sent = ((retrying && retrying.sent) || 0) + (e && e.held && e.held.unanswered === true ? 1 : 0); retrying = { n: (retrying ? retrying.n : 0) + 1, nextAt: retrying && retrying.nextAt && (!at || retrying.nextAt < at) ? retrying.nextAt : at || null, ...(sent ? { sent } : {}) }; }
  }
  for (const n of Array.isArray(jobs) ? jobs : []) add('job', null, n && n.ts);
  if (!count) return null;
  const items = [...groups.values()].sort((a, b) => (KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)) || String(a.label || '').localeCompare(String(b.label || '')));
  // THE DETAILS (the owner, 2026-09-28: "现在是完全看不了这个细节了嘛? 包括在聊天框里 queue 的时候也没法展开看细节"):
  // one preview per waiting entry, oldest first, at most PREVIEW_MAX — the entry's first non-empty line cut at
  // PREVIEW_CHARS. A head is PEER-WRITTEN text: the strip draws it as textContent, never markup, and the count
  // says how many are not previewed (`previewsHeld`) so the list never pretends to be whole.
  const all = [
    ...(Array.isArray(msg) ? msg : []).map((e) => ({ kind: kindOf(e), label: kindOf(e) === 'peer' || kindOf(e) === 'retrying' ? String((e && e.fromName) || '').slice(0, 80) || null : null, at: Number(e && e.ts) || 0, head: previewHead(e && e.text) })),
    ...(Array.isArray(jobs) ? jobs : []).map((n) => ({ kind: 'job', label: n && n.jobName ? String(n.jobName).slice(0, 80) : null, at: Number(n && n.ts) || 0, head: previewHead(n && n.text) })),
  ].sort((a, b) => a.at - b.at);
  const previews = all.slice(0, PREVIEW_MAX);
  return { count, oldestAt: oldestAt || null, items, previews, previewsHeld: Math.max(0, all.length - previews.length), ...(retrying ? { retrying } : {}), ...(packet ? { packet: { at: Number(packet.at) || null, borrows: packet.borrows === true, ...(packet.borrows ? {} : { place: Number(packet.place) || null, of: Number(packet.of) || null }) } } : {}) };
}

/** The first non-empty line of a waiting entry's text, cut at PREVIEW_CHARS (an ellipsis names the cut). A frame
 *  that carries the ladder's own head ("VibeSpace (this workspace, not another agent) reports:") shows what follows it. */
function previewHead(text) {
  const lines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
  let i = 0;
  if (lines.length > 1 && /^VibeSpace \(this workspace, not another agent\) reports:$/.test(lines[0])) i = 1;
  const first = lines[i] || '';
  return first.length > PREVIEW_CHARS ? first.slice(0, PREVIEW_CHARS - 1) + '…' : first;
}
const PREVIEW_MAX = 12;
const PREVIEW_CHARS = 140;

/** A digest of the previews alone (the strip's list patches only when a preview changes; `summaryDigest` keeps
 *  its shape for the card hint, which prints no preview). */
function previewDigest(s) {
  const all = previewsOf(s); if (!all.length) return '';
  return all.map((p) => `${p.kind}:${p.label || ''}:${p.at}:${p.head}`).join('\u0001') + '|' + heldOf(s);
}
/** the rows Details lists: what waits, oldest first, and then what nobody can place (row B-5e94) */
const previewsOf = (s) => [...(s && s.count && Array.isArray(s.previews) ? s.previews : []), ...(s && s.placeless && Array.isArray(s.placeless.previews) ? s.placeless.previews : [])];
/** …and how many are behind these, not listed */
const heldOf = (s) => (Number(s && s.previewsHeld) || 0) + (Number(s && s.placeless && s.placeless.held) || 0);
/** …of which a person has just put `n` away */
function putAwayWords(n, t) { return n === 1 ? t('1 notice was put away. No agent has read it.') : t('{n} notices were put away. No agent has read them.', { n }); }

/** One preview row's words: the kind (as its singular part) and the head, "a job result · Build done" — a peer's row
 *  names the peer, a job's row the job. */
function previewWords(p, t) {
  if (!p) return '';
  // the .197 integration (lane-redact's owed note on lane stash-detail): a CLEARED entry holds the stored English key —
  // said in the device's words (a job's name and a line's head alike)
  const w = (s) => (s === CLEARED_TEXT ? t(CLEARED_TEXT) : s);
  const who = p.kind === 'job' && p.label ? t('Background Work · {name}', { name: w(p.label) })
    : p.kind === 'retrying' && p.label ? t('{name} · being retried', { name: w(p.label) })   // the parked notification names its sender (a job's "Background Work · <name>")
      : partWords({ kind: p.kind, n: 1, label: p.label ? w(p.label) : p.label }, t);
  return p.head ? `${who} · ${w(p.head)}` : who;
}

/** A digest that changes with every printed field (the strip / the card patch only on a change). */
function summaryDigest(s) {
  if (!s || !s.count) return '';
  return s.count + '|' + s.items.map((i) => `${i.kind}:${i.label || ''}:${i.n}`).join(',') + (s.retrying ? `|rt:${s.retrying.n}:${s.retrying.nextAt || 0}${s.retrying.sent ? `:${s.retrying.sent}` : ''}` : '') + (s.packet ? `|pk:${Math.round((s.packet.at || 0) / 30000)}:${s.packet.place || 0}` : '');
}

/** One part of the sentence per group, in the device's words. */
function partWords(item, t) {
  const n = Number(item && item.n) || 0;
  const one = n === 1;
  switch (item && item.kind) {
    case 'retrying': return one ? t('a notice being retried') : t('{n} notices being retried', { n });
    case 'channel-receipt': return one ? t('a channel receipt') : t('{n} channel receipts', { n });
    case 'channel': return one ? t('a channel message') : t('{n} channel messages', { n });
    case 'channel-reaction': return one ? t('a reaction notice') : t('{n} reaction notices', { n });
    case 'job': return one ? t('a job result') : t('{n} job results', { n });
    case 'handback': return one ? t('a browser handback') : t('{n} browser handbacks', { n });
    case 'window-request': return one ? t('a window request') : t('{n} window requests', { n });
    case 'design-comment': return one ? t('a design comment') : t('{n} design comments', { n });
    case 'doc-comment': return one ? t('a document comment') : t('{n} document comments', { n });
    case 'doc-edit': return one ? t('a document edit') : t('{n} document edits', { n });
    case 'notice': return one ? t('a VibeSpace notice') : t('{n} VibeSpace notices', { n });
    case 'group': {   // lane group-report-card: a group message waiting for the next turn, by its sender
      const name = item.label;
      if (!name) return one ? t('a group message') : t('{n} group messages', { n });
      return one ? t('a group message from {name}', { name }) : t('{n} group messages from {name}', { n, name });
    }
    case 'peer': {
      const name = item.label || t('another agent');
      return one ? t('a message from {name}', { name }) : t('{n} messages from {name}', { n, name });
    }
    default: return one ? t('a notice') : t('{n} notices', { n });
  }
}

/** The strip's words. `billed` = handing over now would start a turn (the session is not mid-turn); `inFlight` = a
 *  hand-over is on its way (the button waits); `held` = the entries one hand-over would leave behind (its budget —
 *  named, never hidden in a count); `reachable` = a hand-over exists for this harness at all (a stash-only lane has
 *  no button: the notices ride the next message).
 *  THE MONEY WORD IS ALWAYS SAID, ON THE BUTTON (channel-jump verify r4 — a press that bills must say so where the
 *  user presses): "starts a turn" when a turn would be billed; "joins the running turn" on the one lane that folds a
 *  notification into the turn already running — the MECHANISM, not a price, because that fold is the wrapper's to
 *  refuse (a review / compact turn, a turn that ends first: the frame then runs as its own billed turn, and the ledger
 *  says so; measured through the real codex consumer). `cost` = that word alone; `held` rides beside the button.
 *  `midTurn` (B-c198, the owner 2026-10-02): the agent is running a turn. What waits for "the next turn" rides the
 *  next turn's injection (UserPromptSubmit — a turn of ANY origin since lane stash-any-turn, 2026-10-05) — a message
 *  typed into a running turn is folded into it with no such hook (and a long-running agent's turn can last hours):
 *  mid-turn the strip says the next turn AFTER this one ends. */
function stashSummaryWords(summary, t, { billed = true, inFlight = false, held = 0, reachable = true, now = Date.now(), armed = false, midTurn = false, groupPress = false, kept = 0 } = {}) {
  // B-f276 1b: KEPT entries (their reach cannot be judged now) — alone they are the strip, in their own words, with no press
  const k = Number(kept) > 0 ? Number(kept) : 0;
  // r3003 (a): the stash's file HELD (could not be read) or TORN (its bytes kept aside) — said IN PLACE, never «nothing waiting»; a torn
  // lift names where the damaged bytes are kept and what the person can do (never «restore that copy»: those ARE the damaged bytes)
  const unreadLine = summary && summary.stashUnread ? t('The messages waiting for this agent could not be read just now — VibeSpace reads them again by itself; the ones already waiting are kept as they were.') : null;
  const tornLine = summary && summary.stashTorn && summary.stashTorn.copy ? t('The list of messages waiting for agents was damaged, so what it held cannot be read; the damaged bytes are kept as {copy} in the data folder. Send again anything that should still reach them.', { copy: summary.stashTorn.copy }) : null;
  const stashLine = unreadLine || tornLine;
  if (summary && !summary.count && !k && stashLine) return { head: stashLine, parts: [], line: stashLine, button: t('Hand over now'), cost: null, held: null, noButton: unreadLine ? t('they are handed over once it reads') : null, title: stashLine };
  // row B-5e94: …of them those NOBODY CAN PLACE wait for no read: they are kept for good and handed to no agent, so the strip says that, shows whose words they are, and a person may put them away
  const pl = Math.min(k, Number(summary && summary.placeless && summary.placeless.n) || 0), ju = k - pl;
  const placelessWords = pl ? (pl === 1 ? t('1 notice is kept here: VibeSpace cannot tell which conversation it was for, so no agent gets it') : t('{n} notices are kept here: VibeSpace cannot tell which conversation they were for, so no agent gets them', { n: pl })) : null;
  const judgeWords = ju ? (ju === 1 ? t('1 more waits whose reach cannot be judged now') : t('{n} more wait whose reach cannot be judged now', { n: ju })) : null;
  if (summary && !summary.count && pl) return { head: placelessWords, parts: [], line: placelessWords, button: t('Hand over now'), cost: null, held: [judgeWords, tornLine].filter(Boolean).join(' · ') || null, noButton: null, title: t('The conversation it came for went on under another id, and what VibeSpace keeps of its earlier ids does not show on which side of that change this belongs. Details shows whose words they are.') };
  if (summary && !summary.count && k) return { head: k === 1 ? t('1 notice waits whose reach cannot be judged now') : t('{n} notices wait whose reach cannot be judged now', { n: k }), parts: [], line: k === 1 ? t('1 notice waits whose reach cannot be judged now') : t('{n} notices wait whose reach cannot be judged now', { n: k }), button: t('Hand over now'), cost: null, held: t('whether they still reach this agent cannot be judged yet — they are handed over once it can be'), noButton: t('they wait until VibeSpace can judge them'), title: t('VibeSpace cannot tell now whether these still reach this agent — nothing is handed over until it can') };
  // r10175 (3): THE DROPS AT THE CAP — the count until the person opens the strip; alone, they are the strip (no press: nothing to hand over)
  const dr = Number(summary && summary.dropped) || 0, cap = Number(summary && summary.droppedCap) || 0;
  const dropWords = dr ? (cap ? (dr === 1 ? t('1 older notice was dropped — the list keeps {cap}', { cap }) : t('{n} older notices were dropped — the list keeps {cap}', { n: dr, cap })) : (dr === 1 ? t('1 older notice was dropped — the list was full') : t('{n} older notices were dropped — the list was full', { n: dr }))) : null;
  if (summary && !summary.count && dropWords) return { head: dropWords, parts: [], line: dropWords, button: t('Hand over now'), cost: null, held: null, noButton: t('open Details to mark it seen'), title: t('What waits for this agent is a list with a fixed size; when it was full, the oldest notices were dropped — the agent is told in its next turn') };
  if (!summary || !summary.count) return null;
  const n = summary.count;
  // THE RETRYING ONES (lane notify-retry): on their way by themselves — the head says so when they are all there is,
  // and the next attempt is named either way ("when this turn ends" is the sooner door)
  const rt = summary.retrying && Number(summary.retrying.n) > 0 ? summary.retrying : null;
  const allRetrying = !!rt && rt.n >= n, went = rt ? Number(rt.sent) || 0 : 0;   // `went`: a try of theirs got no answer — nobody knows that the agent «did not accept» those
  const head = allRetrying ? (n === 1 ? t('1 notice is being retried for this agent') : t('{n} notices are being retried for this agent', { n }))
    : summary.typedOnly ? (n === 1 ? t('1 notice is waiting for this agent’s next typed turn') : t('{n} notices are waiting for this agent’s next typed turn', { n }))   // r10175 (4)
    : n === 1 ? t('1 notice is waiting for this agent’s next turn') : t('{n} notices are waiting for this agent’s next turn', { n });
  const retryWords = rt ? (allRetrying ? t('next attempt {when} or when this turn ends', { when: whenWords(rt.nextAt, now, t) })
    : (rt.n === 1 ? t('1 of them is being retried ({when})', { when: whenWords(rt.nextAt, now, t) }) : t('{n} of them are being retried ({when})', { n: rt.n, when: whenWords(rt.nextAt, now, t) }))) : null;
  // row B-8c64: the limit for turns nobody typed is used up — when they go, and in what order where this conversation has used its share
  const pk = summary.packet || null, packetWords = !pk ? null : pk.borrows ? t('The limit for turns nobody typed is used up: they go to it together {when}', { when: whenWords(pk.at, now, t) })
    : pk.at ? t('This conversation has used its share of the turns nobody typed: they go to it together {when} or sooner (number {place} of {of} that wait)', { when: whenWords(pk.at, now, t), place: pk.place || 1, of: pk.of || 1 })
      : t('This conversation has used its share of the turns nobody typed: they go to it together when a place comes free');
  const parts = summary.items.map((i) => partWords(i, t));
  const h = Number(held) > 0 ? Number(held) : 0;
  const heldWords = h ? (h === 1 ? t('1 more is held for the next hand-over') : t('{n} more are held for the next hand-over', { n: h })) : null;
  const keptWords = [judgeWords, placelessWords].filter(Boolean).join(' · ') || null;   // B-f276 1b: beside others, the kept ones are named
  // GROUP MESSAGES RIDE THE NEXT MESSAGE (lane group-report-card): a hand-over carries the stash, never the groups
  // engine's reports — so they are counted apart. All of what waits is group messages ⇒ no button (the server says
  // `reachable: false`), the sentence where it would be; some ⇒ the button stays and the count they are is said.
  const rides = (summary.items || []).filter((i) => i && i.kind === 'group').reduce((a, i) => a + (Number(i.n) || 0), 0);
  const groupOnly = rides > 0 && rides >= n;
  const ridesWords = rides && !groupOnly && !groupPress ? (midTurn   // B-02a3: beside the group press its own button says what happens to them
    ? (rides === 1 ? t('1 group message rides the next turn, after this one ends') : t('{n} group messages ride the next turn, after this one ends', { n: rides }))
    : (rides === 1 ? t('1 group message rides the next turn') : t('{n} group messages ride the next turn', { n: rides }))) : null;
  const costWords = billed ? t('starts a turn') : t('joins the running turn');
  return {
    head,
    parts,
    line: `${head}: ${parts.join(', ')}`,
    button: inFlight ? t('Handing over…') : t('Hand over now'),
    cost: reachable ? costWords : null,
    held: [dropWords, armed ? t('they will arrive as a message when this turn ends') : null, summary.typedOnly ? t('this conversation’s notices ride typed turns only, until its next start') : null, packetWords, retryWords, heldWords, keptWords, ridesWords, stashLine].filter(Boolean).join(' · ') || null,   // `armed` (R3): the last prompt could not carry them inline
    // no hand-over for this harness: the sentence stands where the button would
    noButton: reachable ? null : summary.typedOnly ? t('they ride its next typed turn') : midTurn ? t('this agent is mid-turn — they ride the next turn, after this one ends') : t('they ride the next turn'),
    title: allRetrying && went ? (n === 1 ? t('This was sent and no answer came back, so the agent may have it already. VibeSpace posts it again when its turn ends and on a schedule, and says then that it may be a repeat — Hand over now delivers it this instant')
        : t('No answer came back for {n} of these, so the agent may have what was sent already. VibeSpace posts them again when its turn ends and on a schedule, and says then which may be a repeat — Hand over now delivers them this instant', { n: went }))
      : allRetrying ? t('The agent did not accept this at once; VibeSpace posts it again when its turn ends and on a schedule — Hand over now delivers it this instant')
      : groupOnly ? (midTurn ? t('This agent is mid-turn — a message typed into a running turn carries no group message; they ride its next turn after this one ends, whoever starts it, or at once when a member @mentions it') : t('Group messages ride this agent’s next turn, whoever starts it — your message, a notification, a reply receipt — or at once when a member @mentions it'))
      : !reachable ? (midTurn ? t('This agent has no live inbox and is mid-turn — every waiting notice rides its next turn, after this one ends') : t('This agent has no live inbox — every waiting notice rides its next turn'))
      : inFlight ? t('A hand-over is on its way')
        : billed ? t('Delivers every waiting notice now, as one message — it starts a billed turn for this agent')
          : t('Delivers every waiting notice now, as one message — it joins the turn already running; if that turn cannot take it, it runs as its own billed turn right after'),
  };
}

/** B-02a3: THE GROUP PRESS (the strip, while the agent is mid-turn on a conversation whose Enter hands a message to the
 *  running turn): its button, its money word WITH the edge (主开发's ruling (1): «joins the running turn; if the turn is just
 *  ending, it runs right after it»), its title — and the toast after it. `n` = the group messages waiting. */
function groupHandOverWords(n, t, { inFlight = false } = {}) {
  return {
    button: inFlight ? t('Handing over…') : Number(n) === 1 ? t('Hand the group message over now') : t('Hand the {n} group messages over now', { n: Number(n) || 0 }),
    cost: t('joins the running turn; if the turn is just ending, it runs right after it'),
    title: t('Gives the agent the group messages waiting for it inside the turn it is running, the way a message sent with Enter goes in; if that turn is just ending, they run right after it as a turn of its own'),
  };
}
function groupHandedWords(r, t) {
  const n = Number(r && r.delivered) || 0;
  return n === 1 ? t('Handed 1 group message to the running turn') : t('Handed {n} group messages to the running turn', { n });
}
/** After a hand-over: the toast — names what went AND what is still held (never a count that hides the rest). */
function handedOverWords(r, t) {
  const n = Number(r && r.delivered) || 0;
  const h = Number(r && r.held) || 0;
  if (!h) return t('Handed over {n} waiting notice(s)', { n });
  return t('Handed over {n} waiting notice(s); {h} more are still held — hand over again or send a message', { n, h });
}

/** THE HANDED-OVER CARD'S FACTS (2026-09-28): the hand-over's card text opens with its own head line
 *  ("2 waiting notice(s) handed over") and carries the delivered notices below it — the card's title is that head in
 *  the device's words and the notices sit behind an expander that says how many it holds (the owner: the count
 *  alone was all the card showed). Returns null for any other text (noticeCardView's other rules apply). */
/** "in 25 s" / "in 4 min" / "now" — a next attempt relative to `now` (a clock the caller injects). */
function whenWords(at, now, t) {
  const d = Math.max(0, (Number(at) || 0) - (Number(now) || 0));
  if (!Number(at) || d < 1000) return t('now');
  if (d < 90 * 1000) return t('in {n} s', { n: Math.round(d / 1000) });
  return t('in {n} min', { n: Math.round(d / 60000) });
}
/** PURE. AN INSTANT IN THE VIEWER'S WORDS (lane owner-press-attended): the DEVICE's locale and zone — the hub's zone is
 *  never the reader's (userW's pod said «8:21:33 AM» in UTC to a reader in PT, who read it as 7.5 h away). The same local
 *  day ⇒ the clock alone; another day ⇒ its weekday + the clock. `locale` / `timeZone` are injectable (a suite pins one;
 *  absent = the device's). The hub's clock is the fact (`at`, an epoch); this is only its rendering. */
function clockAt(at, { now = Date.now(), locale = undefined, timeZone = undefined } = {}) {
  const d = new Date(Number(at) || 0);
  const z = timeZone ? { timeZone } : {};
  try {
    const dayKey = (x) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', ...z }).format(x);
    // page-time: a PURE shared module — the caller injects its locale and zone (user-todos-layout passes the device's)
    const clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', ...z }).format(d);
    // page-time: (the same PURE module's weekday half — the caller's locale and zone)
    return dayKey(d) === dayKey(new Date(Number(now) || 0)) ? clock : `${new Intl.DateTimeFormat(locale, { weekday: 'short', ...z }).format(d)} ${clock}`;
  } catch { return d.toISOString().slice(11, 16) + ' UTC'; }
}
/** PURE. A REFUSED HAND-OVER IN WORDS, WITH ITS DOOR (lane owner-press-attended — the strip's toast said only «the spending
 *  ceiling…»: no account, no cap, no time, no door, and he pressed five times). Reads the route's 429 body (`identity`,
 *  `cap`, `retryAfter`, `why`) → `{text, door}`; `door: 'spending'` = a setting decides it (Settings → Spending), `'usage'`
 *  = the account's sign-in does (the Usage window). A cap `why` without its facts (an older hub) keeps the old cap
 *  sentence; a body with NO `why` (the authorizer itself failed) says the reply's `error` and the log lines written for it
 *  (r4). The press itself is ATTENDED since this lane, so a cap refusal reaches here only from an older hub; overage, a
 *  signed-out account and the other codes still do. */
function handOverRefusalWords(r, t, { now = Date.now(), locale = undefined, timeZone = undefined } = {}) {
  const code = r && r.code;
  // r3003 (a): the stash's file could not be read — nothing is handed over until it reads (its entries wait unread, none lost)
  if (code === 'msg_stash_unread') return { text: t('Not handed over — the messages waiting for this agent could not be read just now. VibeSpace reads them again by itself; the ones already waiting are kept as they were.') };
  if (code === 'spend_refused') {
    // r2: ONE row per `why`, the same table as the For-you notice (spend-authorizer REFUSAL_WORDS): a cap set to 0 is
    // «switched off», a signed-out account's door is the Usage window, a body with no identity never says «the limit
    // is reached» unless the refusal WAS a cap; an instant already past is said «free now — press again» (computed here,
    // at the toast, from the epoch — never «(in 1 min)» for a time gone)
    const why = r.why || null;
    const account = (r.identity && (r.identity.name || r.identity.key)) || null;
    const cap = r.cap === null || r.cap === undefined || !Number.isFinite(Number(r.cap)) ? null : Number(r.cap);
    const at = Number(r.retryAfter) > 0 ? Number(r.retryAfter) : 0;
    const gone = at > 0 && at <= now;
    const mins = at && !gone ? Math.max(1, Math.ceil((at - now) / 60000)) : 0;
    const wait = mins < 90 ? t('{n} min', { n: mins }) : mins % 60 ? t('{h} h {m} min', { h: Math.floor(mins / 60), m: mins % 60 }) : t('{h} h', { h: mins / 60 });
    const p = { account, cap, time: at ? clockAt(at, { now, locale, timeZone }) : '', wait };
    const capped = why === 'hour-cap' || why === 'day-cap' || why === 'instance-cap';
    if (capped && cap === 0 && r.capUnset === true) { const link = spendRowLink({ why }); return { text: why !== 'instance-cap' && account ? t('Not handed over — no limit is set for turns nobody typed on {account}: set a number in its row: {link}. The notices keep waiting.', { ...p, link }) : t('Not handed over — no limit is set for turns nobody typed on this instance: set a number in its row: {link}. The notices keep waiting.', { link }), door: 'spending' }; }   // B-0a33 (3)
    if (capped && cap === 0) return { text: why !== 'instance-cap' && account ? t('Not handed over — turns nobody typed are switched off for {account}. The notices keep waiting.', p) : t('Not handed over — turns nobody typed are switched off for this instance. The notices keep waiting.'), door: 'spending' };
    if (why === 'hour-cap' && account && cap !== null) return { text: gone ? t('Not handed over — {account} has used its {cap} turns nobody typed this hour; the next is free now — press again. The notices keep waiting.', p) : at ? t('Not handed over — {account} has used its {cap} turns nobody typed this hour; the next frees at {time} (in {wait}). The notices keep waiting.', p) : t('Not handed over — {account} has used its {cap} turns nobody typed this hour. The notices keep waiting.', p), door: 'spending' };
    if (why === 'day-cap' && account && cap !== null) return { text: gone ? t('Not handed over — {account} has used its {cap} turns nobody typed in 24 hours; the next is free now — press again. The notices keep waiting.', p) : at ? t('Not handed over — {account} has used its {cap} turns nobody typed in 24 hours; the next frees at {time} (in {wait}). The notices keep waiting.', p) : t('Not handed over — {account} has used its {cap} turns nobody typed in 24 hours. The notices keep waiting.', p), door: 'spending' };
    if (why === 'instance-cap' && cap !== null) return { text: gone ? t('Not handed over — this instance has used its {cap} turns nobody typed in 24 hours; the next is free now — press again. The notices keep waiting.', p) : at ? t('Not handed over — this instance has used its {cap} turns nobody typed in 24 hours; the next frees at {time} (in {wait}). The notices keep waiting.', p) : t('Not handed over — this instance has used its {cap} turns nobody typed in 24 hours. The notices keep waiting.', p), door: 'spending' };
    if (capped) return { text: t('Not handed over — the limit for turns nobody typed is reached; the notices keep waiting for the next turn'), door: 'spending' };
    if (why === 'overage-in-use') return { text: account ? t('Not handed over — {account} is billing paid overage, and VibeSpace refuses the turns it starts by itself while it does. The notices keep waiting.', p) : t('Not handed over — the account this turn would bill is on paid overage, and VibeSpace refuses the turns it starts by itself while it is. The notices keep waiting.'), door: 'spending' };
    if (why === 'identity-cannot-serve') return { text: account ? t('Not handed over — {account} cannot sign requests right now (its sign-in expired or was removed). The notices keep waiting.', p) : t('Not handed over — the account this turn would bill cannot sign requests right now (its sign-in expired or was removed). The notices keep waiting.'), door: 'usage' };
    if (why === 'spend-control-reached') return { text: account ? t('Not handed over — {account} has reached its spend control, so its requests are refused. The notices keep waiting.', p) : t('Not handed over — the account this turn would bill has reached its spend control, so its requests are refused. The notices keep waiting.'), door: null };
    if (why === 'identity-unknown') return { text: t('Not handed over — VibeSpace could not tell which account this turn would bill. The notices keep waiting.'), door: 'usage' };
    if (why === 'ledger-unreadable') return { text: t('Not handed over — VibeSpace could not read its record of turns nobody typed, so it starts none until the record reads again. The notices keep waiting.'), door: null };   // B-3b0f
    if (why === 'ledger-unwritten') return { text: t('Not handed over — the record of turns nobody typed is not saved to disk yet, so VibeSpace starts no more until it is; it tries that write again by itself. The notices keep waiting.'), door: null };   // B-574d
    if (why === 'settings-unread') return { text: t('Not handed over — VibeSpace could not read its settings, so the spending limits are not known and it starts none until they read again. The notices keep waiting.'), door: null };   // B-225b
    // r1801 (3): a hand-over refused because the record's LOCK cannot be written / is there and cannot be read says THAT (never the ceiling, never a raw code)
    if (why === 'ledger-lock-unwritable') return { text: t('Not handed over — VibeSpace cannot write the lock of its record of turns nobody typed, so it starts none until it can; it asks again by itself. The notices keep waiting.'), door: null };
    if (why === 'ledger-lock-unreadable') return { text: t('Not handed over — the lock of the record of turns nobody typed is there and cannot be read, so VibeSpace starts none until it reads; it asks again by itself. The notices keep waiting.'), door: null };
    if (why === 'ledger-held-elsewhere') return { text: t('Not handed over — another VibeSpace process on this data folder keeps the record of turns nobody typed, so this one starts none until that process ends. The notices keep waiting.'), door: null };   // B-ef83
    if (why === 'no-member') return { text: t('Not handed over — this conversation has no account: place it in pool «{pool}» (Manage Agents → «Members & placement…»). The notices keep waiting.', { pool: String(r.pool || '?').slice(0, 80) }), door: null };   // B-87fd (3) (A) follow (r6464 1.(d)): words only — the place sentence, never a raw code
    if (why === 'payer-unknown') return { text: t('Not handed over — VibeSpace cannot tell now which account this conversation would be billed to, so nothing was started. Press again in a moment, or pick an account of pool «{pool}» for it on its account chip (if the page says the pick moves it at its next restart, end it and resume it). The notices keep waiting.', { pool: String(r.pool || '?').slice(0, 80) }), door: null };   // B-b189 (主开发 r16625): said at the press, with the ways on
    if (why) return { text: t('Not handed over — the spend ceiling refused this turn ({why}). The notices keep waiting.', { why: String(why).slice(0, 60) }), door: null };
    // r3 (accept-r2 claim 0): a refusal with NO `why` is not a cap — the current hub sends one when the authorizer itself
    // threw (conversation-deliver fails closed with refused:'spend' and no why); never «the limit is reached» for it.
    // r4 (accept-r3 confirmed 0): A TOAST NAMES WHAT IT HAS — the reply's `error` (what failed) is SAID, quoted and clipped
    // (a t() param; the toast is textContent, never HTML), and the log pointer names the lines that ARE written for it
    // (conversation-deliver's «[deliver] spend authorizer threw …», stash-handover's «[stash] hand-over refused …»); never
    // «[spend]» — spend-guard writes that only for a refusal it DECIDED. A body with no `error` points at no line at all.
    const reason = String((r && r.error) || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 200);
    if (reason) return { text: t('Not handed over — the spend check failed and refused this turn: “{reason}” (it fails closed when it cannot decide). The notices keep waiting; the hub log’s [stash] and [deliver] lines record it.', { reason }), door: null };
    return { text: t('Not handed over — the spend check refused this turn without saying why (it fails closed when it cannot decide). The notices keep waiting.'), door: null };
  }
  // B-02a3: the group press's own refusals — each says the messages keep waiting for the next turn (nothing was written)
  if (code === 'not_mid_turn') return { text: t('Not handed over — VibeSpace does not see the agent in a turn right now; the group messages ride its next turn'), door: null };
  if (code === 'not_steerable') return { text: t('Not handed over — this conversation cannot take a message into its running turn; the group messages ride its next turn'), door: null };
  if (code === 'stopping') return { text: t('Not handed over — the turn is being stopped; the group messages ride the next turn'), door: null };
  if (code === 'unconfirmed') return { text: t('The agent did not confirm it took the group messages; they keep waiting for its next turn'), door: null };
  if (code === 'too_long') return { text: t('Not handed over — the waiting group messages do not fit one hand-over; they ride the next turn'), door: null };
  if (code === 'awaiting_word') return { text: t('Not handed over — the last hand-over still waits for the agent to say it took the group messages (up to a minute); they keep waiting'), door: null };
  // the frame WENT and nobody answered for it (the reply's own `unanswered`): «not handed over» is a thing nobody knows, and it asks for a second press — a second turn
  if (code === 'unreachable' && r.unanswered === true) return { text: t('The notices were sent but no answer came back: the agent may have them already. They keep waiting — handing them over again may start a second turn'), door: null };
  if (code === 'unreachable') return { text: t('Not handed over — the agent could not be reached; the notices keep waiting for its next turn'), door: null };
  if (code === 'in_flight') return { text: t('A hand-over for this agent is already in progress'), door: null };
  if (code === 'held_for_next_turn') return { text: t('Not handed over — this agent’s process predates mid-turn notifications; the notices ride its next prompt (restart the session to receive them mid-turn)'), door: null };
  if (code === 'claim_not_saved') return { text: t('Not handed over — VibeSpace could not save the hand-over to disk in time, so nothing was sent; the notices keep waiting'), door: null };   // B-574d SET TWO: a notice still being retried would be posted again, billed, after a crash
  if (code === 'nothing_waiting') return { text: t('Nothing is waiting any more'), door: null };
  if (code === 'restarting') return { text: t('Not handed over — the server is restarting; the notices keep waiting for the agent’s next turn'), door: null };   // verify r3: the door shut before the shutdown's wait
  if (code === 'no_session') return { text: t('That agent session is no longer running'), door: null };
  return { text: t('Hand-over failed: {why}', { why: (r && r.error) || t('server unreachable') }), door: null };
}
/** WHY THE NOTICES WAITED (lane notify-retry, R4 — the hand-over card said "completed while this conversation was
 *  closed" for a conversation that never closed): the English sentence for a set of held kinds, ONE closed table,
 *  read back by `handoverFacts` as a key the client translates. Null when nothing states a reason (a peer's message). */
const HELD_WHY = Object.freeze({
  'not-running': 'they arrived while this conversation was not running',
  'not-reachable': 'the agent did not accept them at once (busy or unreachable) — delivered now',
  'machine-away': 'they arrived while the machine this conversation runs on could not be reached — delivered now that it replies',   // B-2566's remainder
  'machine-unpaired': 'they waited for their machine, which was unpaired',   // r1277 (6); r1397 (6): true even once it is paired again
  'retrying': 'their delivery was being retried — delivered now',
  'maybe-delivered': 'the server stopped while they were being sent — some may have reached the agent already, delivered again now',   // verify r2: a may-have-landed entry (its own key — `heldKeyOf`)
  'maybe-unanswered': 'no answer came back when they were sent — some may have reached the agent already, delivered again now',   // a frame that went and was never answered for (no server stopped)
  'rate-floor': 'they were paced by the 30 s per-conversation floor',
  'paced': 'they were held for the wake pace — delivered now',   // lane paced-wake-retry: a parked wake's frame
  'packet': 'the limit for turns nobody typed was used up, so they waited and came together',   // row B-8c64
  'spend-cap': 'the spending ceiling held them',
  'spend-ledger': 'the record of turns nobody typed could not be read, so they were held',   // B-0a33 (2) r2: the ledger's own reason, never the cap's
  'spend-unwritten': 'the record of turns nobody typed was not saved to disk yet, so they were held',   // B-574d
  'spend-lockread': 'the lock of the record of turns nobody typed was there and could not be read, so they were held',   // r1801 (1)
  'spend-lock': 'VibeSpace could not write the lock of its record of turns nobody typed, so they were held',   // B-ef83 r1648: the lock unwritable, no other process
  'spend-held': 'another VibeSpace process on this data folder kept the record of turns nobody typed, so they were held',   // B-ef83 smalls: a restart's overlap held them (ledger-held-elsewhere), never the cap's words
  'spend-payer': 'VibeSpace could not tell which account this conversation would be billed to, so they were held',   // B-b189
  'spend-picture': 'what VibeSpace knew of the account that would pay was not recent enough, so they were held',   // B-54e3 c3a
  'spend-next': 'another turn nobody typed was out on the same account, and such turns go one at a time, so they were held',
  'wrapper-no-steer': 'this agent’s process predates mid-turn notifications',
  'off': 'auto-notify was off for this conversation',
  'hub-stopping': 'they came as VibeSpace was stopping',   // B-574d: a landing that the hub's exit made (jobs.js _deliverTo)
  'groups-unread': "VibeSpace could not read its Task Groups, so only a group could say whether this conversation may see them — judged now",   // lane bl-windows: the Task Groups store held unread (job-model HELD_KINDS)
});
/** the why-key of a held record: its kind, except a may-have-landed one (verify r2) — the hand-over card must say a repeat is possible */
function heldKeyOf(held) { return held && typeof held === 'object' ? (held.maybeDelivered === true ? (held.unanswered === true ? 'maybe-unanswered' : 'maybe-delivered') : held.kind === 'spend-cap' && held.why === 'ledger-unreadable' ? 'spend-ledger' : held.kind === 'spend-cap' && held.why === 'ledger-held-elsewhere' ? 'spend-held' : held.kind === 'spend-cap' && held.why === 'ledger-lock-unwritable' ? 'spend-lock' : held.kind === 'spend-cap' && held.why === 'ledger-lock-unreadable' ? 'spend-lockread' : held.kind === 'spend-cap' && held.why === 'ledger-unwritten' ? 'spend-unwritten' : held.kind === 'spend-cap' && held.why === 'payer-unknown' ? 'spend-payer' : held.kind === 'spend-cap' && held.why === 'picture-old' ? 'spend-picture' : held.kind === 'spend-cap' && (held.why === 'picture-next' || held.why === 'overage-unproven') ? 'spend-next' : held.kind || null) : null; }
function heldWhyOf(kinds) {
  const ks = [...new Set((Array.isArray(kinds) ? kinds : []).filter((k) => HELD_WHY[k]))];
  if (!ks.length) return null;
  if (ks.length === 1) return HELD_WHY[ks[0]];
  return ks.some((k) => k.startsWith('maybe-')) ? HELD_MIXED_MAYBE : HELD_MIXED;
}
const HELD_MIXED = 'they were held until now', HELD_MIXED_MAYBE = 'they were held until now — some may have reached the agent already';   // a mix keeps the word of a possible repeat
const HANDOVER_HEAD_RE = /^(\d+) waiting notice\(s\) handed over(?: — (.+))?$/;
function handoverFacts(body) {
  const lines = String(body == null ? '' : body).replace(/\r\n?/g, '\n').split('\n');
  const m = HANDOVER_HEAD_RE.exec((lines[0] || '').trim());
  if (!m) return null;
  const n = Number(m[1]) || 0;
  const rest = lines.slice(1).join('\n').trim();
  // the why is ONE of the table's sentences (anything else is not ours): a param that is itself a key — the client's
  // card translates it (chat-renderers)
  const why = m[2] && [...Object.values(HELD_WHY), HELD_MIXED, HELD_MIXED_MAYBE].includes(m[2]) ? m[2] : null;
  return { title: why ? { key: '{n} waiting notice(s) handed over — {why}', params: { n, why: { key: why } } } : { key: '{n} waiting notice(s) handed over', params: { n } }, body: rest, foldLabel: { key: 'Show the {n} notice(s)', params: { n } }, ...(why ? { why } : {}) };
}
/** The hand-over card's text: the head line, then the delivered notices (what the agent was given, minus the
 *  hand-over sentence and its id). */
function handoverCardText(n, text, { why = null } = {}) { return `${Number(n) || 0} waiting notice(s) handed over${why ? ` — ${why}` : ''}\n\n${String(text || '').trim()}`; }

module.exports = { KIND_ORDER, REACTION_DIGEST_FROM, kindOf, summarize, summaryDigest, previewDigest, previewsOf, heldOf, putAwayWords, previewWords, previewHead, PREVIEW_MAX, PREVIEW_CHARS, partWords, stashSummaryWords, handedOverWords, groupHandOverWords, groupHandedWords, handoverFacts, handoverCardText, HANDOVER_HEAD_RE, HELD_WHY, heldWhyOf, heldKeyOf, whenWords, clockAt, handOverRefusalWords };
