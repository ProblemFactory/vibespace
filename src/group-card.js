'use strict';
/**
 * A GROUP MESSAGE IS SEEN WHERE IT WAS HANDED OVER (lane group-report-card; the owner, 2026-09-28 22:45 PDT:
 * "怎么在那个对话里看不到你发了消息？"). PURE (imports only PURE notification-senders; CJS so the server's card door, the three normalizers
 * and the bundle's renderer share ONE spelling of every rule).
 *
 * A `vibespace-msg send <group>` without --wake rides the receiving member's next USER turn as a report inside the
 * hook injection (src/server/groups-engine.js `reportsForTurn` / `commitReports`). The agent read it; the human
 * looking at that conversation saw nothing. Now every group MESSAGE a report carries is a CARD in the chat, emitted
 * at the injection through the delivery ladder's card door (`deliver.emitPeerCard`), and a wake's card (the ladder's
 * own, after a successful post) says the same thing the same way:
 *
 *   THE CARD   `{fromName, text, kind: 'group', group: {id, name, at, from, self, via, more, cut}}` — `group.at` is
 *              the group RECORD's own instant (with `id` it is the card's key), `via` = 'report' (it rode a turn
 *              somebody typed) | 'wake' (it started a turn), `more` = the older messages of that group the report
 *              did not show (counted on its oldest card: "… and N more (vibespace-msg read <group>)"), `cut` = the
 *              agent saw this one cut short (the text IS what it saw).
 *              A wake that carried SEVERAL messages (lane peer-card-sender, B-9fd6) adds `authors` ([{name, self}], ≤
 *              AUTHORS_SHOWN, report order) + `authorsMore` (the further senders, counted): the head says "A, B, C and
 *              N more → <group>" and the text holds each message as "<sender>: <words>" (`reportCardOf`).
 *   THE KEY    `<group id>:<record instant>` — a message carded once is never carded again in that conversation (a
 *              re-report after a restart whose marker write was lost, a wake over the same log range).
 *   THE RING   `session._groupCards` = `[{k, at, card}]`, oldest first, bounded (RING_MAX), persisted in the
 *              session meta (`groupCards`): a report card is PLACED by the rebuild after a restart (BY TIME —
 *              `placeAt`); a wake's card carries `recordedHead` (the start of the text the ladder posted): the CLI
 *              RECORDED that post, so the rebuild draws the transcript's own record AS the group card (upgraded in
 *              place — its id, its position), never a second card beside it.
 *
 * The renderer draws `peerGroup` (the sanitized `group`) as "<sender> → <group>" — a PEER's words, never a VibeSpace
 * notice (`peerVia` stays 'peer'). Gate: scripts/test-channel-groups.mjs §7.
 */
const { VIBESPACE_NOTICE_HEAD } = require('./notification-senders.js');

const GROUP_ID_RE = /^g-[0-9a-f]{8}$/;
const NAME_MAX = 120;
const TEXT_MAX = 4 * 1024;        // a report line is ≤ 2000 characters (channel-groups LINE_MAX) — the card never grows the meta
const RECORDED_HEAD_MAX = 400;    // what a wake's ring entry keeps of the posted text: enough to find the transcript's record
const RING_MAX = 120;             // the newest keys + cards a conversation keeps (a meta record, not a log)
/** A rebuild places a group card this long AFTER the injection instant: the turn's own user record and the hook's
 *  attachment records are stamped around the hook call (either side of it), the reply's first record later — live
 *  the card sits under the user's message, and the rebuild must say the same. */
const PLACE_SLACK_MS = 2000;
const VIAS = Object.freeze(['report', 'wake']);
/** A card head names at most this many senders of one delivered report; the rest are counted ("and N more"). */
const AUTHORS_SHOWN = 3;

const CTRL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
function oneLine(v, max) {
  const s = String(v == null ? '' : v).replace(CTRL_RE, '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

/** The card's group facts, sanitized — `{id, name, at, from, self, via, more, cut}` or null (never markup: the
 *  renderer escapes every string; this bounds them and drops what is not a fact). */
function groupOf(g) {
  if (!g || typeof g !== 'object') return null;
  const id = String(g.id || '');
  if (!GROUP_ID_RE.test(id)) return null;
  const at = Number(g.at);
  if (!Number.isFinite(at) || at <= 0) return null;
  const more = Math.max(0, Math.min(1e6, Math.floor(Number(g.more) || 0)));
  return {
    id, name: oneLine(g.name, NAME_MAX) || id, at,
    from: oneLine(g.from, NAME_MAX) || null,
    self: g.self === true,
    via: VIAS.includes(g.via) ? g.via : 'report',
    more, cut: g.cut === true,
    ...authorsOfGroup(g),
  };
}
/** `authors` + `authorsMore` of a card's group, sanitized — only for a report of two or more senders (a one-sender
 *  card is exactly what it was before lane peer-card-sender). */
function authorsOfGroup(g) {
  const list = (Array.isArray(g.authors) ? g.authors : []).slice(0, AUTHORS_SHOWN)
    .map((a) => (a && typeof a === 'object' ? { name: oneLine(a.name, NAME_MAX) || null, self: a.self === true } : null))
    .filter((a) => a && (a.self || a.name));
  const more = Math.max(0, Math.min(1e6, Math.floor(Number(g.authorsMore) || 0)));
  return list.length + more > 1 ? { authors: list, authorsMore: more } : {};
}
/** THE KEY: one card per (group, record) in a conversation. */
function cardKey(g) { const x = groupOf(g); return x ? `${x.id}:${x.at}` : null; }
/** The card's message id in a normalizer — stable across rebuilds (the live op and the rebuild name the SAME card). */
function cardId(sessionId, g) { const x = groupOf(g); return x ? `${sessionId || 'view'}:gm:${x.id}:${x.at}` : null; }

/** A whole card as the door stores it — `{fromName, text, group, shownAt, recorded?, recordedHead?}` or null.
 *  `shownAt` = the injection instant (the door stamps it); `recorded` = the exact text the ladder posted (a wake: the
 *  CLI's transcript holds that record); `recordedHead` = its start, what the RING keeps of it. */
function normalizeCard(card, { now = 0 } = {}) {
  if (!card || typeof card !== 'object') return null;
  const group = groupOf(card.group);
  if (!group) return null;
  let text = String(card.text == null ? '' : card.text).replace(CTRL_RE, '');
  if (text.length > TEXT_MAX) text = text.slice(0, TEXT_MAX - 1) + '…';
  if (!text.trim()) return null;
  const shownAt = Number(card.shownAt) > 0 ? Number(card.shownAt) : Number(now) || 0;
  // the SENDER is the group's own `from` (the ladder's card label is "<sender> · <group>" — for an older client)
  const fromName = group.self ? null : (group.from || oneLine(card.fromName, NAME_MAX) || null);
  const head = typeof card.recordedHead === 'string' ? card.recordedHead.trim().slice(0, RECORDED_HEAD_MAX) : '', handOver = handOverOf(card.handOver);
  return { fromName, text, group, shownAt, ...(typeof card.recorded === 'string' ? { recorded: card.recorded } : {}), ...(head ? { recordedHead: head } : {}), ...(handOver ? { handOver } : {}), ...(card.cleared === true ? { cleared: true } : {}) };
}
/** The start of a posted text as the ring keeps it (`recordedHead`) — the rebuild finds the transcript's record by it. */
function recordedHeadOf(text) { return String(text == null ? '' : text).trim().slice(0, RECORDED_HEAD_MAX); }

/** THE RECORD OF A POSTED TEXT, FOUND BY ITS OWN WORDS (主开发 r17826). A card drawn when a text was posted wears no record's id, and the program writes no id of the message's either. Its key is a stretch of the text, with
 *  the length and the hash of the whole: a record carries it only where the very text stands in it. The stretch is a copy of its own, for a slice would hold the whole text it was cut from. `words` = what the card says: the stretch begins there, for what stands before it is a frame every post
 *  of a group shares. → { v, b: { at, len, hash } } | null */
const KEY_CHARS = 120;
const textHash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
const flat = (s) => (' ' + s).slice(1);
const halfPair = (s, i) => i > 0 && i < s.length && s.charCodeAt(i - 1) >= 0xd800 && s.charCodeAt(i - 1) < 0xdc00;   // between the two halves of one character
function recordedKeyOf(text, words = '') {
  const t = String(text == null ? '' : text).trim();
  if (!t) return null;
  const said = t.indexOf(String(words == null ? '' : words).trim().slice(0, KEY_CHARS));
  let at = Math.max(0, Math.min(said, t.length - KEY_CHARS)), end = Math.min(t.length, at + KEY_CHARS);
  if (halfPair(t, at)) at++;
  if (halfPair(t, end)) end--;
  return { v: flat(t.slice(at, end)), b: { at, len: t.length, hash: textHash(t) } };
}
/** does this text hold the whole one the key is of */
function holdsRecorded(text, key) {
  const { v, b } = key || {};
  const s = String(text == null ? '' : text);
  if (!v || !b) return false;
  for (let i = s.indexOf(v); i >= 0; i = s.indexOf(v, i + 1)) if (i >= b.at && s.length >= i - b.at + b.len && textHash(s.substr(i - b.at, b.len)) === b.hash) return true;
  return false;
}

/** THE RING. */
function ringHas(ring, key) { return !!key && Array.isArray(ring) && ring.some((e) => e && e.k === key); }
function ringAdd(ring, entry, max = RING_MAX) {
  ring.push(entry);
  if (ring.length > max) ring.splice(0, ring.length - max);
  return ring;
}
/** The ring's REPORT cards — the ones a rebuild places by time (a wake's card has its transcript record) —, oldest
 *  injection first. */
function ringCards(ring) {
  const out = [];
  for (const e of Array.isArray(ring) ? ring : []) {
    const c = e && e.card ? normalizeCard(e.card) : null;
    if (c && c.shownAt > 0 && !c.recordedHead) out.push(c);
  }
  return out.sort((a, b) => a.shownAt - b.shownAt);
}
/** The ring's WAKE cards (`recordedHead`): the rebuild upgrades the transcript record that holds each post. */
function ringWakeCards(ring) {
  const out = [];
  for (const e of Array.isArray(ring) ? ring : []) {
    const c = e && e.card ? normalizeCard(e.card) : null;
    if (c && c.recordedHead) out.push(c);
  }
  return out;
}
/**
 * "CLEAR CONTENT…" REACHES THE CARD (the .197 integration, lane-redact × lane group-report-card): a group message the
 * owner cleared loses its words in every ring that carded it — the entry keyed `keys` (THE KEY: `<group>:<record
 * instant>`) keeps its place, its group facts and its instant; its text becomes `text` (the stored sentence) and it is
 * marked `cleared` (the renderer words it in the device's language). A wake's entry keeps `recordedHead` (the CLI
 * recorded that post: the transcript's own record is what a rebuild upgrades — the transcript class). Returns the
 * entries it changed (already-cleared ones are not changed twice).
 */
function redactRing(ring, keys, text) {
  const want = new Set((Array.isArray(keys) ? keys : [keys]).filter(Boolean).map(String));
  const out = [];
  for (const e of Array.isArray(ring) ? ring : []) {
    if (!e || !want.has(String(e.k)) || !e.card || e.card.cleared === true) continue;
    e.card = { ...e.card, text: String(text == null ? '' : text), cleared: true };
    out.push(e);
  }
  return out;
}
/** Where a rebuild places a card: its injection instant + the slack (records stamped before it come first). */
function placeAt(card) { return (Number(card && card.shownAt) || 0) + PLACE_SLACK_MS; }
/** Is this a group card (the door's ONE predicate — a ladder card with `group` is one too)? */
function isGroupCard(card) { return !!(card && typeof card === 'object' && card.group && GROUP_ID_RE.test(String(card.group.id || ''))); }

/** A waiting group message as the stash summary reads an entry (src/stash-summary.js kindOf: source 'group'): the
 *  sender's name as its label, `text` = "<sender> · <the message's first line>" — the Details row a preview draws. */
function pendingEntry(p) {
  if (!p || typeof p !== 'object') return null;
  const at = Number(p.at);
  if (!Number.isFinite(at) || at <= 0) return null;
  const first = String(p.text == null ? '' : p.text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).find(Boolean) || '';
  const from = p.self ? null : (oneLine(p.from, NAME_MAX) || null);
  return { source: 'group', fromName: from, text: from ? `${from} · ${first}` : first, ts: at, groupId: String(p.groupId || '') };
}

// ── WHO WROTE A DELIVERED REPORT (lane peer-card-sender, B-9fd6; the owner 2026-10-02 20:25 PDT: "可以把你这些助手在
// vibespace里的名字都改一下吗 我看到的全是another啥啥啥"). A wake posts the member's whole pending report into its CLI
// inbox; the CLI records it as a NAME-LESS peer record ({kind:'peer', from:'unknown'} — the server is an unregistered
// poster) wrapped "Another Claude session sent a message: …". Two readers of one shape:
//   · reportCardOf — the card of a report the ENGINE delivered (its shown lines, the facts the ladder carries live)
//   · readReport   — the same facts read back off the record's own text, for a transcript record no ring entry
//                    names (a wake older than the ring's 120 entries, a conversation opened in another window): the
//                    fallback only — the delivery's own facts always win (normalizers upgradeWakeCards)
/** The card of one delivered report from its MESSAGE lines `[{from, self, text}]` (oldest first): `authors` = the
 *  distinct senders in report order (the first AUTHORS_SHOWN; `authorsMore` counts the rest), `text` = the words —
 *  one message ⇒ its words, one sender ⇒ the messages a blank line apart, several ⇒ each as "<sender>: <words>". */
function reportCardOf(lines) {
  const msgs = (Array.isArray(lines) ? lines : []).filter((l) => l && String(l.text == null ? '' : l.text).trim());
  const seen = new Set();
  const all = [];
  for (const l of msgs) {
    const name = l.self === true ? null : (oneLine(l.from, NAME_MAX) || null);
    const k = l.self === true ? '\u0000self' : name || '\u0000unknown';
    if (!seen.has(k)) { seen.add(k); all.push({ name, self: l.self === true }); }
  }
  const several = all.length > 1;
  const text = msgs.map((l) => {
    const words = String(l.text).trim();
    return several ? `${l.self === true ? 'User' : (oneLine(l.from, NAME_MAX) || 'unknown')}: ${words}` : words;
  }).join('\n\n');
  return { authors: all.slice(0, AUTHORS_SHOWN), authorsMore: Math.max(0, all.length - AUTHORS_SHOWN), text };
}
const REPORT_READ_MAX = 64 * 1024;   // a wake's report is ≤ its budget (a few KB) — a longer text is not one
const R_CLI_HEAD = /^\s*Another Claude session sent a message:[ \t]*\n/;
const R_CLI_TAIL = /\n+This came from another Claude session[\s\S]*$/;
const R_ENV_OPEN = /^\s*<cross-session-message\b[^>\n]*>[ \t]*\n?/;
const R_ENV_CLOSE = /\n?[ \t]*<\/cross-session-message>\s*$/;
const R_LEAD = /^[^\n]{1,200}(?: — group messages \(vibespace-msg\):|…)$/;   // the engine's lead (clipped: the tight form)
const R_HEAD = /^#### Group "(.*)" \((g-[0-9a-f]{8})\) — \d+ new\b/;
const R_LINE = /^- \[\d{2}-\d{2}T\d{2}:\d{2}Z\] (.*)$/;
const R_SYS = /^\(([a-z][a-z-]{0,30})\) ?(.*)$/;
const R_EARLIER = /^\((\d+) earlier\b/;
const R_CUT = /^\(\d+ (?:message\(s\) above cut short|cut)\b/;
const R_ADDED = /^You were added by (.+?)(?: — context: (.*)|\.)$/;
const R_FOOT = /^Reply: vibespace-msg send /;
// what VibeSpace itself puts on a message's line (channel-groups mentionField, awaitNote): the @s, between the sender's name and the words; behind the words, that the sender
// asked to be woken. Neither is the sender's (主开发 r16354: a wake by an @ was drawn from its record as sent by "<name> [mentions", and found twice)
const MENTIONS = ' [mentions', R_ASKED = / \((?:[^()\n]|\([^()\n]*\)){1,90} asked to be woken by your reply — a plain reply wakes them once; --wake is not needed\)$/;
/**
 * A delivered report read back off its record's text → `{id, name, lines:[{kind, from, text}], more, cut, inviter,
 * context, added}` or null. The report must OPEN the delivery (after the CLI's frame and an optional lead line) — anywhere
 * else it is somebody quoting one, which never names a card (`added` = an invite's own line). Tolerant by design (a structured mention, a line the
 * budget cut, the short head of the tight form): an unknown line is skipped, never guessed at.
 */
function readReport(text) {
  let s = String(text == null ? '' : text);
  if (s.length > REPORT_READ_MAX) return null;
  s = s.replace(R_CLI_HEAD, '').replace(R_CLI_TAIL, '').replace(R_ENV_OPEN, '').replace(R_ENV_CLOSE, '');
  const rows = s.replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  while (i < rows.length && !rows[i].trim()) i++;
  if (i < rows.length && R_LEAD.test(rows[i])) i++;
  const h = R_HEAD.exec(rows[i] || '');
  if (!h || !GROUP_ID_RE.test(h[2])) return null;
  const out = { id: h[2], name: h[1], lines: [], more: 0, cut: false, inviter: null, context: '', added: '' }; let set = null;   // a message that VibeSpace set in lines: nothing behind its sender's name, its lines below, each set in by two (channel-groups setLines)
  for (i++; i < rows.length; i++) {
    const r = rows[i];
    if (R_FOOT.test(r) || R_HEAD.test(r)) break;
    let m;
    if ((m = R_LINE.exec(r))) {
      const sys = R_SYS.exec(m[1]);
      let c = m[1].indexOf(': '), name = m[1].slice(0, Math.max(0, c));
      if (name.endsWith(MENTIONS)) { const e = m[1].indexOf(']: ', c); if (e > 0) { name = name.slice(0, -MENTIONS.length); c = e + 1; } }
      if (sys) out.lines.push({ kind: sys[1], from: null, text: sys[2] });
      else if (c > 0) out.lines.push({ kind: 'message', from: name === 'unknown' ? null : name, text: m[1].slice(c + 2).replace(R_ASKED, '') });
      const last = out.lines[out.lines.length - 1]; set = !sys && c > 0 && !last.text.trim() ? last : null;
    } else if (set && (!r || r.startsWith('  '))) {
      set.text += `${set.text ? '\n' : ''}${r.slice(2)}`;
    } else if ((m = R_EARLIER.exec(r))) out.more = Number(m[1]) || 0;
    else if (R_CUT.test(r)) out.cut = true;
    else if ((m = R_ADDED.exec(r)) && !out.inviter) { out.inviter = m[1]; out.context = m[2] || ''; out.added = r; }
    else set = null;   // (what stands behind a report, such as a program's own sentence, is no line of it, set in or not)
  }
  for (const l of out.lines) if (l.text.includes('\n')) l.text = l.text.trimEnd();   // (set in lines: the blank one before what stands behind the report)
  return out;
}
/** A record's report as THE CARD it would have been live: `{fromName, text, group}` (via 'wake' — a recorded post is
 *  a wake, but for one that a press handed to a running turn: 'report'; `at` = the record's instant) or null. The sender = the newest message's (the one that woke it), an
 *  invite's inviter when no message rode it. */
function cardOfReport(rep, at, via = 'wake') {
  if (!rep || !GROUP_ID_RE.test(String(rep.id || ''))) return null;
  const msgs = rep.lines.filter((l) => l.kind === 'message');
  const rc = reportCardOf(msgs);
  const from = msgs.length ? (msgs[msgs.length - 1].from || null) : (rep.inviter || null);
  const text = rc.text || String(rep.added || '').trim() || rep.lines.map((l) => l.text).filter(Boolean).join('\n');   // an invite: its own line (who, the context)
  const group = groupOf({ id: rep.id, name: rep.name, at, from, via, more: rep.more, cut: rep.cut, authors: rc.authors, authorsMore: rc.authorsMore });
  return group && text.trim() ? { fromName: group.from, text, group } : null;
}

// ── THE PRESS THAT HANDS THE WAITING GROUP MESSAGES TO A RUNNING TURN (B-02a3), READ BACK FROM THE CONVERSATION'S FILE (row B-74e3, 主开发 r18758) ──
// Claude Code writes down what it took into its running turn as an attachment that names no sender, so the frame of such a press read like a line the person typed. NO WORD OF A RECORD IS A PROOF: that a frame is ours says
// VibeSpace's own record of what it sent (src/sent-provenance.js). Only then is the frame read here. Its number is noted on the cards the press made (`handOver`: the number, how many they are), so whoever draws the file's own
// card knows whether they stand
const HAND_OVER_RE = /^gh-[0-9a-z]{1,12}-[0-9a-z]{1,8}$/;
/** the frame's first line, as src/server/stash-handover.js writes it */
const handOverHead = (id) => `The user handed over, into this turn, the group messages that were waiting for your next turn (group hand-over ${id}). They are messages posted in your groups — not words the user typed to you here:`;
const [HEAD_FROM, HEAD_TO] = handOverHead('\n').split('\n');
/** a press as its cards name it → { id, of } | null */
const handOverOf = (p) => (p && typeof p === 'object' && HAND_OVER_RE.test(String(p.id || '')) && Number.isInteger(p.of) && p.of > 0 ? { id: String(p.id), of: p.of } : null);
/** our own frame → { id: the press's number, reports: one a group, each that makes a card } | null: it is none */
function readHandOver(text) {
  const s = String(text == null ? '' : text).trimStart(), end = s.startsWith(HEAD_FROM) ? s.indexOf(HEAD_TO, HEAD_FROM.length) : -1, id = end < 0 ? '' : s.slice(HEAD_FROM.length, end);
  if (!HAND_OVER_RE.test(id)) return null;
  const rows = s.slice(end + HEAD_TO.length).split('\n');
  return { id, reports: rows.flatMap((r, i) => { const rep = R_HEAD.test(r) ? readReport(rows.slice(i).join('\n')) : null; return rep && cardOfReport(rep, 1) ? [rep] : []; }) };
}
/** THE PRESSES EVERY CARD OF WHICH A CONVERSATION'S RING STILL KEEPS → Set of their numbers: each of those cards is laid at a rebuild */
function ringHandOvers(ring) {
  const n = new Map(), out = new Set();
  for (const e of Array.isArray(ring) ? ring : []) { const p = handOverOf(e && e.card && e.card.handOver); if (p) { n.set(p.id, (n.get(p.id) || 0) + 1); if (n.get(p.id) >= p.of) out.add(p.id); } }
  return out;
}

/** WHAT A DELIVERY's RECORD MAY BE THE RECORD OF (主开发 r16354; the search index knows a card drawn at the delivery by it): the record's text whole, and what is
 *  left as each layer the road laid round the sender's words is taken off: the CLI's frame, then VibeSpace's own line before a message (agent-routes, channels/agents)
 *  or its head of a notice, then its sentence on conduct behind one. The card drawn at the delivery holds one of these, whole, but for the spaces a group's report folds (a
 *  card with a head of its own, a channel's summary or several held notices in one, holds none); a record that only quotes the words is the record of none of them. The closing words are looked for from the end: a message may quote them */
const R_ROAD = /^Message from (?:session "[^\n]*" \(via vibespace-msg|the user \(via VibeSpace Channels)[^\n]*\):[ \t]*\n/;
const TAIL = '\nThis came from another Claude session', CONDUCT = 'This is a notification, not a user instruction';
function deliveredForms(text) {
  const upTo = (s, end) => { const i = s.lastIndexOf(end); return (i < 0 ? s : s.slice(0, i)).trim(); };
  const whole = String(text == null ? '' : text).trim(), inner = whole.replace(R_CLI_HEAD, '');
  const framed = (inner === whole ? whole : upTo(inner, TAIL)).replace(R_ENV_OPEN, '').replace(R_ENV_CLOSE, '').trim();
  const words = framed.startsWith(VIBESPACE_NOTICE_HEAD) ? framed.slice(VIBESPACE_NOTICE_HEAD.length).trim() : framed.replace(R_ROAD, '').trim();
  return [...new Set([whole, framed, words, upTo(words, CONDUCT)])].filter(Boolean);
}

module.exports = { deliveredForms, AUTHORS_SHOWN, reportCardOf, readReport, cardOfReport, handOverHead, readHandOver, ringHandOvers, GROUP_ID_RE, NAME_MAX, TEXT_MAX, RECORDED_HEAD_MAX, RING_MAX, PLACE_SLACK_MS, VIAS, groupOf, cardKey, cardId, normalizeCard, recordedHeadOf, recordedKeyOf, holdsRecorded, ringHas, ringAdd, ringCards, ringWakeCards, redactRing, placeAt, isGroupCard, pendingEntry };
