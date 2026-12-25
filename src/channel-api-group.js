'use strict';
/**
 * ONE CARD FOR MANY (主开发 r5730 / r5731; the owner's yes, r5735 — lane bl-proposals): the raw-API calls that WAIT are drawn as ONE
 * card a CONVERSATION and CONNECTED ACCOUNT, every waiting call a LINE of it.
 *   • THE KEYS (r5731's law): only the notions EVERY call on the API road has — which conversation asks, which connected account it
 *     goes through, and which CLASS the hub's own judge gives it (src/channel-api.js sensitiveOf: a write, an upload, a large body,
 *     a delete, a sensitive path). No key names anything only one vendor has (a folder, a recipient, an adapter's id).
 *   • THE BULK PRESS covers the lines DRAWN, each by its id AND the digest shown, counted by class («Approve these 11: 10 uploads,
 *     1 write»), at most PRESS_MAX. A DELETE and a SENSITIVE PATH ask alone: never in a bulk press, never under an hour (a delete is
 *     not taken back; a sensitive path is sensitive by its one path).
 *   • THE COVER's JUDGE (judgeCover, the server's): runs only a line still waiting, of the press's conversation and account, of a
 *     class a press may cover, whose digest is the one shown — never a line the person was not shown: one that came after the
 *     card was drawn is not in the press (said, «{n} more arrived after you pressed»), one that changed stays («changed after
 *     you saw it»).
 *   • THE HOUR's classes: those that never offer «Always» (an upload, a large body).
 * PURE (no DOM, no I/O). Census and legs: scripts/test-channel-api-group.mjs.
 */
const C = require('./channel-api-card.js');

const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs): the client words these through t()
const CLASSES = Object.freeze(['write', 'upload', 'large-body', 'delete', 'path', 'other']);
const ALONE = Object.freeze(['delete', 'path', 'other']);   // 'other': a call this grouping cannot class (r5809 must 3: the safe side)
const HOUR = Object.freeze(['upload', 'large-body']);
const PRESS_MAX = 25;   // the owner's word (r5735): the most calls one conversation and one account may have waiting, and the most one bulk press covers
/** a class's count words, one and many (en); zh and ja have one form each */
const COUNT_WORDS = Object.freeze({
  write: [i18nKey('{n} write call'), i18nKey('{n} write calls')],   // «{n} writes» is another sentence's key (a count of disk writes)
  upload: [i18nKey('{n} upload'), i18nKey('{n} uploads')],
  'large-body': [i18nKey('{n} large request'), i18nKey('{n} large requests')],
  delete: [i18nKey('{n} delete'), i18nKey('{n} deletes')],
  path: [i18nKey('{n} sensitive path'), i18nKey('{n} sensitive paths')],
  other: [i18nKey('{n} other call'), i18nKey('{n} other calls')],
});
/** the hour's class word («Allow {class} for 1 hour») — only the classes an hour may cover */
const HOUR_WORDS = Object.freeze({ upload: i18nKey('uploads'), 'large-body': i18nKey('large requests') });
const WORDS = Object.freeze({
  heading: i18nKey('{agent} is waiting on you: {n} calls through {account}'),
  bulk: i18nKey('Approve these {n}: {counts}'),
  deny: i18nKey('Deny these {n}'),
  hour: i18nKey('Allow {class} for 1 hour'),
  hourHint: i18nKey('This conversation and {account} only, until {time}. Each one shows a notice.'),
  alone: i18nKey('asks alone'),
  aloneFoot: i18nKey('{count} asks alone — open it to decide'),
  after: i18nKey('{n} more arrived after you pressed — still waiting'),
  changed: i18nKey('changed after you saw it — still waiting'),
  over: i18nKey('{n} more past the most one press covers — still waiting'),
  noAnswer: i18nKey('The answer to this press did not arrive — the card shows what ran; press again for what still waits'),   // r5931 (i): true once some calls ran
  notRun: i18nKey('{n} did not run: {why}'),
  notOnDisk: i18nKey('Decided, but the storage did not write it yet — it is kept and written again'),
  elsewhere: i18nKey('In the card below: {n} waiting through {account}'),
  itemFoot: i18nKey('Open the card to decide them, together or one by one'),
  moved: i18nKey('Moved onto one card with the other calls waiting from this conversation'),
});
const JOIN = Object.freeze({ en: ', ', zh: '、', ja: '、' });

const fill = (s, params = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m));
/** r5809 MUST 3 — A CALL IS CLASSED BY WHAT IT DOES: its method, or a method-override header's (X-HTTP-Method-Override / X-HTTP-Method /
 *  X-Method-Override), naming DELETE is a delete; an override the table does not know asks alone; a judge's class this grouping does
 *  not know asks alone — never a write (the safe side). The hub's own judge (sensitive) classes the rest. */
const OVERRIDE_HEADERS = Object.freeze(['x-http-method-override', 'x-http-method', 'x-method-override']);
const WRITE_OVERRIDES = Object.freeze(['POST', 'PUT', 'PATCH']);
function overrideOf(p) {
  const h = p && p.headers && typeof p.headers === 'object' ? p.headers : null;
  if (!h) return null;
  for (const [k, v] of Object.entries(h)) if (OVERRIDE_HEADERS.includes(String(k).toLowerCase())) return String(v == null ? '' : v).trim().toUpperCase();
  return null;
}
function classOf(p) {
  if (!p) return 'other';
  const method = String(p.method || '').toUpperCase(), over = overrideOf(p);
  if (method === 'DELETE' || over === 'DELETE') return 'delete';
  if (over !== null && !WRITE_OVERRIDES.includes(over)) return 'other';
  if (p.sensitive == null || p.sensitive === '') return 'write';
  return typeof p.sensitive === 'string' && CLASSES.includes(p.sensitive) ? p.sensitive : 'other';
}
const asksAlone = (cls) => ALONE.includes(cls);
/** row B-60d4: …and a storage's command its line here cannot show whole: nobody allows, among others, what they were not shown */
const aloneOf = (p) => asksAlone(classOf(p)) || !C.wholeOnLine(p);
const keyOf = (p) => JSON.stringify([String((p && p.conv) || ''), String((p && p.cred) || '')]);
const waiting = (p) => !!p && C.fateOf(p) === 'pending';

/** The cards of the waiting calls: ONE a conversation and account, its lines in the order they came. PURE. */
function cardsOf(list, { now = Date.now() } = {}) {
  const by = new Map();
  for (const p of list || []) {
    if (!waiting(p)) continue;
    const k = keyOf(p);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(p);
  }
  return [...by.entries()].map(([k, ps]) => cardOf(k, ps, { now })).sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}
const LINE_PICTURES = 3;   // a line draws at most this many of its pictures, small (the line opened alone draws every part)
function cardOf(key, ps, { now }) {
  const lines = ps.slice().sort((a, b) => (a.at || 0) - (b.at || 0) || String(a.id).localeCompare(String(b.id))).map((p) => {
    const cls = classOf(p);
    const pics = (Array.isArray(p.bodyParts) ? p.bodyParts : []).filter((x) => x && x.picture).slice(0, LINE_PICTURES).map((x) => Number(x.n) || 0);   // r5789 must 1: a picture on its line
    return { id: String(p.id), shown: p.digest || null, cls, alone: aloneOf(p), under: C.underOf(p), bytes: Number(p.bodyBytes) || 0, size: C.sizeText(p.bodyBytes), at: p.at || 0, row: C.rowModel(p, { now }), pics };
  });
  const counts = tally(lines);
  const cover = lines.filter((l) => !l.alone).slice(0, PRESS_MAX);
  const first = ps[0] || {};
  const m = {
    key, conv: first.conv || null, cred: first.cred || null, credLabel: first.credLabel || first.cred || null, who: lines[0] ? lines[0].row.who : '',
    at: lines[0] ? lines[0].at : 0, lines, counts,
    cover: cover.map((l) => ({ id: l.id, shown: l.shown })), coverCounts: tally(cover), seen: lines.map((l) => l.id),
    alone: lines.filter((l) => l.alone).map((l) => l.id), aloneCounts: tally(lines.filter((l) => l.alone)),
    hour: HOUR.filter((c) => counts[c]),
  };
  m.sig = JSON.stringify([m.key, lines.map((l) => [l.id, l.shown, l.row.runKey, l.row.status, l.pics]), m.cover, m.hour]);
  return m;
}
/** A CARD OF ONE is that call's own card (its Approve, Deny and «Run and never ask again»): the card of many is drawn for two or
 *  more waiting calls of one conversation and account — one call never gets a bulk press («Approve these 1»). PURE. */
const drawsAlone = (m) => !!m && Array.isArray(m.lines) && m.lines.length === 1;
function tally(lines) { const o = {}; for (const l of lines) o[l.cls] = (o[l.cls] || 0) + 1; return o; }

/** «10 uploads, 1 write» in the surface's language — `t` its translator, `lang` its joiner. PURE. */
function countsText(counts, { t = fill, lang = 'en' } = {}) {
  const parts = CLASSES.filter((c) => counts && counts[c]).sort((a, b) => counts[b] - counts[a] || CLASSES.indexOf(a) - CLASSES.indexOf(b))   // the most first
    .map((c) => String(t(COUNT_WORDS[c][counts[c] === 1 ? 0 : 1], { n: counts[c] })));
  return parts.join(JOIN[lang] || JOIN.en);
}
/** The bulk press's own words: «Approve these {n}: {counts}» — what it covers, said; null when it covers nothing. PURE. */
function bulkWords(m, { t = fill, lang = 'en' } = {}) {
  const n = m && m.cover ? m.cover.length : 0;
  return n ? String(t(WORDS.bulk, { n, counts: countsText(m.coverCounts, { t, lang }) })) : null;
}

/** THE CARD's VIEW — every word and every press a surface draws, in its language (`t` its translator, `lang` its joiner, `time(ms)`
 *  its clock words), `now` for the hour's end. The page maps it to elements and never words anything itself. PURE. */
const HOUR_MS = 3600e3;   // the hint's end (the window's own length: src/channel-api-window.js WINDOW_MS, pinned equal by its suite)
function viewOf(m, { t = fill, lang = 'en', now = Date.now(), time = (ms) => new Date(ms).toISOString().slice(11, 16) } = {}) {
  const T = (k, p) => String(t(k, p));
  const pick = (ls) => ls.map((l) => ({ id: l.id, shown: l.shown }));
  return {
    key: m.key, sig: `${m.sig}|${lang}`,
    heading: T(WORDS.heading, { agent: m.who, n: m.lines.length, account: m.credLabel }),
    chips: CLASSES.filter((c) => m.counts[c]).map((c) => ({ cls: c, text: T(COUNT_WORDS[c][m.counts[c] === 1 ? 0 : 1], { n: m.counts[c] }), warn: asksAlone(c) })),
    lines: m.lines.map((l) => ({ id: l.id, cls: l.cls, alone: l.alone, words: C.rowWords({ ...l.row, who: '' }, { t, lang }), under: l.under.map((x) => C.placeSaid(x, T)), size: l.bytes ? l.size : '', chip: l.alone ? T(WORDS.alone) : null, pictures: l.pics || [] })),
    bulk: m.cover.length ? { text: bulkWords(m, { t, lang }), items: m.cover, seen: m.seen } : null,
    deny: m.cover.length ? { text: T(WORDS.deny, { n: m.cover.length }), items: m.cover, seen: m.seen } : null,
    hours: m.hour.map((c) => ({ cls: c, text: T(WORDS.hour, { class: T(HOUR_WORDS[c]) }), items: pick(m.lines.filter((l) => l.cls === c && !l.alone).slice(0, PRESS_MAX)), seen: m.seen, until: now + HOUR_MS })),   // the end the hint says is the end the press asks
    hint: m.hour.length ? T(WORDS.hourHint, { account: m.credLabel, time: time(now + HOUR_MS) }) : null,
    aloneFoot: m.alone.length ? T(WORDS.aloneFoot, { count: countsText(m.aloneCounts, { t, lang }) }) : null,
  };
}
/** THE FOR-YOU ITEM OF A CARD OF MANY (主开发 r5809's should: one item a card, never one a call): a POINTER to the card — its door
 *  opens the account's API access, where the card waits; its one closer is «Hide» (nothing is decided by closing it). Its identity
 *  is the card's key (`itemKey`), so a re-file follows the count; its words are its keys' (conversation, account, class counts),
 *  worded on each device. A card of one keeps the call's own item (src/channel-api-card.js forYouOf). PURE. */
const CARD_ITEM = 'channel-api-card';
function forYouOfCard(m) {
  const head = { key: WORDS.heading, params: { agent: String(m.who || ''), n: m.lines.length, account: String(m.credLabel || m.cred || '') } };
  const counts = CLASSES.filter((c) => m.counts[c]).map((c) => ({ key: COUNT_WORDS[c][m.counts[c] === 1 ? 0 : 1], params: { n: m.counts[c] } }));
  return {
    origin: 'channels', urgency: 'normal', by: 'agent', sessionName: 'Channels',
    text: fill(head.key, head.params),
    detail: `${countsText(m.counts)} — ${WORDS.itemFoot.toLowerCase()}`,
    i18n: { text: head, detail: [...counts, { key: WORDS.itemFoot }], source: { key: 'Channels' } },
    itemKey: `${CARD_ITEM}:${m.key}`,
    action: { type: CARD_ITEM, card: String(m.key), cred: String(m.cred || ''), conv: String(m.conv || '') },
  };
}

/** r5931 M1: WHY A COVERED LINE DID NOT RUN, by the code the hub answered — the «{n} did not run: {why}» words (the most frequent code
 *  first); any other code is «it was refused». PURE. */
const NOT_RUN_WHY = Object.freeze({
  'store-blocked': i18nKey('Channels are paused right now'),
  storage_unread: i18nKey('the storage that lends this account cannot be read right now'),
  api_not_recorded: i18nKey('the storage did not record the press, so it did not run'),
  press_stopped: i18nKey('the press stopped when the storage did not answer — they still wait'),
  api_body_unread: i18nKey('a body could not be read from storage right now'),
  'not-pending': i18nKey('it was decided already'),
  'not-found': i18nKey('it is no longer there'),
  api_frozen_mismatch: i18nKey('it is not the request on record'),
  api_not_granted: i18nKey('the agent no longer holds API access to this account'),
  groups_unreadable: i18nKey('Task Groups cannot be read right now'),
  api_unread: i18nKey('VibeSpace cannot read its API proposals right now'),
  refused: i18nKey('it was refused'),
});
/** r5931 (d): A PRESS REFUSED WHOLE, by its code, in the person's language — the window's refusals and THE person verdict's two. PURE. */
const PRESS_REFUSED = Object.freeze({
  window_end_required: i18nKey('The end the card showed had already passed — the card now shows a new one: read it, then press again'),
  window_start_required: i18nKey('The end the card showed had already passed — the card now shows a new one: read it, then press again'),
  window_too_long: i18nKey('An hour is at most one hour — nothing was opened'),
  window_class_not_allowed: i18nKey('An hour is offered for uploads and large requests only'),
  window_not_conversation: i18nKey('An hour belongs to one conversation'),
  window_one_door: i18nKey('An hour is written by its own press only — nothing was written'),
  window_refused: i18nKey('The hour was not opened — nothing ran'),
  human_only: i18nKey('Only a person on this VibeSpace page can press this — never an agent’s, a job’s or an automation’s sign-in'),
  cross_site: i18nKey('This press came from another page and was refused'),
  unavailable: i18nKey('Channels are not available right now'),
});
function notRunWords(r, { t = fill } = {}) {
  const nr = r && r.notRun;
  if (!nr || !(nr.n > 0)) return null;
  const top = Array.isArray(nr.codes) && nr.codes[0] ? nr.codes[0].code : 'refused';
  return String(t(WORDS.notRun, { n: nr.n, why: String(t(NOT_RUN_WHY[top] || NOT_RUN_WHY.refused)) }));
}
const pressRefusedWords = (code, { t = fill } = {}) => (PRESS_REFUSED[code] ? String(t(PRESS_REFUSED[code])) : null);

/** What a press's answer says on the card (its judge's facts): the lines that came after it, the ones that changed. PURE. */
function answerWords(r, { t = fill } = {}) {
  const out = [];
  if (r && Array.isArray(r.after) && r.after.length) out.push(String(t(WORDS.after, { n: r.after.length })));
  if (r && Array.isArray(r.over) && r.over.length) out.push(String(t(WORDS.over, { n: r.over.length })));
  return { lines: out, changed: r && Array.isArray(r.changed) ? r.changed.map(String) : [], changedText: String(t(WORDS.changed)) };
}

/** THE SERVER's JUDGE of a bulk press. `press` = { conv, cred, items: [{ id, shown }], cls? } (cls: the hour's one class); `list` =
 *  the calls as the store holds them now. Returns what runs, and why each other one does not. PURE. */
function judgeCover(press, list) {
  const conv = String((press && press.conv) || ''), cred = String((press && press.cred) || '');
  const only = press && press.cls ? String(press.cls) : null;
  const byId = new Map((list || []).filter(Boolean).map((p) => [String(p.id), p]));
  const out = { run: [], changed: [], gone: [], alone: [], foreign: [], other: [], over: [], after: [] };
  const seen = new Set(), drawn = new Set((Array.isArray(press && press.seen) ? press.seen : []).map(String));   // drawn: every line the card showed
  for (const it of Array.isArray(press && press.items) ? press.items : []) {
    const id = String((it && it.id) || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const p = byId.get(id);
    if (!waiting(p)) { out.gone.push(id); continue; }
    if (String(p.conv || '') !== conv || String(p.cred || '') !== cred) { out.foreign.push(id); continue; }
    const cls = classOf(p);
    if (aloneOf(p)) { out.alone.push(id); continue; }
    if (only && cls !== only) { out.other.push(id); continue; }
    if (!it.shown || !p.digest || String(it.shown) !== String(p.digest)) { out.changed.push(id); continue; }
    if (out.run.length >= PRESS_MAX) { out.over.push(id); continue; }
    out.run.push(id);
  }
  for (const p of list || []) {
    if (waiting(p) && !seen.has(String(p.id)) && String(p.conv || '') === conv && String(p.cred || '') === cred && !aloneOf(p) && (!only || classOf(p) === only)) (drawn.has(String(p.id)) ? out.over : out.after).push(String(p.id));   // drawn but past the bound ⇒ over; never drawn ⇒ after
  }
  return out;
}

module.exports = { CLASSES, ALONE, HOUR, PRESS_MAX, HOUR_MS, COUNT_WORDS, HOUR_WORDS, WORDS, JOIN, classOf, overrideOf, asksAlone, aloneOf, keyOf, cardsOf, drawsAlone, countsText, bulkWords, viewOf, forYouOfCard, answerWords, notRunWords, pressRefusedWords, judgeCover };
