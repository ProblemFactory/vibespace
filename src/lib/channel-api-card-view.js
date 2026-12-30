// ONE RAW-API PROPOSAL = ONE CARD, drawn the same in the agent's chat (under its call row), the Outbox (one row per
// proposal, the card opens under it) and the API access… dialog (B-2198 part 2, docs/design-channel-raw-api.md §7).
// Words and fate come from the PURE model (src/channel-api-card.js); a card is KEYED by proposal id and patched in
// place only when its model's `sig` changes; every surface refetches the same records on `channel-api-updated`.
import * as C from '../channel-api-card.js';
import * as G from '../channel-api-group.js';   // r5730 / r5731: ONE card for many — the waiting calls of one conversation and account
import { stampAt } from './page-time.js';
import { runsOf } from '../outbox-census.js';   // lane outbox-window-scroll-filter: identical consecutive Outbox rows are ONE row ×n
import { fetchJson, showToast } from './utils.js';
import { t, resolveLang } from './i18n.js';
import { enterSubmits, EnterGuard } from './chat-enter-keys.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const tw = (w) => (w ? t(w.key, w.params) : '');
const JSON_HDR = { 'Content-Type': 'application/json' };
// the tier as the dialog words it (the record carries its id: read / write-ask / write-auto / write-all; under an `everyone` row it is Read unless the user ticked write for All agents)
const TIER_WORD = { read: 'Read', 'write-ask': 'Read + write, ask each', 'write-auto': 'Read + write, auto (sensitive still asks)', 'write-all': 'Full trust (sensitive runs without asking)' };

/** the follow-owed read: a decision refused because the agent's Task Groups are UNKNOWN (held now, or recorded while held) — the
 *  page's words by its CODE, never the server's English `error`; null for any other code */
export function heldRefusalText(code) {
  // r5789 (2): the raw-API body's two refusals, by their codes (the hotfix: a body is its proposal's own file)
  if (code === 'api_body_unread') return t('The request\'s body could not be read from storage right now — nothing ran; the card still waits: approve it again once the storage answers');
  if (code === 'api_body_not_kept') return t('The body could not be kept on disk (the storage did not write it) — nothing was filed; press it again');
  if (code === 'groups_unreadable') return t('Task Groups cannot be read right now, and this access depends on one — nothing ran; the card stays. Decide it again once they read.');
  if (code === 'groups_unknown_filed') return t('This was filed while Task Groups could not be read, and this access depends on one — nothing ran. Reject it and let the agent ask again.');
  if (code === 'owner_not_shown') return t('This was asked under an id its conversation may no longer have, and nothing shows which one it has now — nothing ran; the card stays. Reject it and let the agent ask again.');   // row B-8e40
  return null;
}
/** Approve / Reject / 重新提交 — the same route from every surface; Approve and Resubmit name the frozen digest they were
 *  pressed on (Resubmit files the vendor's redirect target as a NEW card — nothing runs, B-fc37). */
/** B-574d family 2's follow, G1 (主开发 r11562): A PRESS WHOSE LINE IN THE ACCOUNT's API LOG IS NOT ON DISK YET SAYS SO, in the person's
 *  own words — the answer's owed word (`logOwed`), whatever else the answer says (the record's «not on disk» is its own sentence).
 *  The tier dialog's Save, a card's press and a press for many ask it. → whether it was said */
export function sayLogOwed(r) {
  if (!r || typeof r !== 'object' || r.logOwed !== 'api_log_owed') return false;
  showToast(t('Its line in this account’s API log is not on disk yet (the storage did not write it); it is kept and written when the storage can — a restart before then loses that line.'), { type: 'warn', duration: 12000 });
  return true;
}
/** A DECISION THAT STANDS AND IS ANSWERED BY ITS NAME (src/server/channel-api.js `notOnDisk`: a Reject, a card filed again, a right taken back): not on the disk yet, kept, written again. For its caller it is done (row B-574d (c)). Its one
 *  sentence is fetchJson's; while the drive says nothing it is the answer's own `error`, and said here → whether it is one */
export function decidedNotSaved(r) {
  if (!r || r.notOnDisk !== true || r.code !== 'not-durable' || r.notKept === true) return false;
  if (r.drive === 'silent' && r.error) showToast(r.error, { type: 'warn', duration: 12000 });
  return true;
}
export async function answerApiProposal(id, answer, { shown = null, always = false, reason = null } = {}) {
  const pid = encodeURIComponent(id), no = (e) => ({ ok: false, error: String((e && e.message) || e) });
  const r = answer === 'reject'
    ? await fetchJson(`/api/channels/api/proposals/${pid}/reject`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ reason }) }).catch(no)
    : answer === 'resubmit'
      ? await fetchJson(`/api/channels/api/proposals/${pid}/resubmit`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ shown }) }).catch(no)
      : await fetchJson(`/api/channels/api/proposals/${pid}/approve`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ shown, always }) }).catch(no);
  const stands = decidedNotSaved(r);
  if (stands) { /* said */ } else if (!r || !r.ok) showToast(r && r.code === 'not-pending' ? t('That request was already decided') : heldRefusalText(r && r.code) || (r && r.error) || t('server unreachable'), { type: 'error' });
  else if (r.notOnDisk) showToast(t('It ran, but its outcome is not on disk yet (the storage did not write it); it is written again. If VibeSpace restarts first, this card stays at «Running…» — the call ran once and never runs again.'), { type: 'warn' });   // G9: the RECORD left (only then)
  sayLogOwed(r);   // G1: the LOG line left — its own sentence, a refused press's too
  // B-574d (主开发 r5041 (b)): an Approve that RAN whose outcome is not on disk yet
  refreshApiCards({ changed: true });   // the answer changed the records: a read already in flight is read once more
  return stands || !!(r && r.ok);
}

// THE CARD GRAMMAR (docs/kb-patterns.md «Card grammar»; census scripts/test-card-grammar.mjs): the title says who does
// what to which NAMED thing; the policy is a chip; every raw string (method, URL, headers, body, sha256, bytes) lives
// under ONE collapsed 技术细节 fold marked data-fold="tech"; Approve needs no reason, Reject asks for one in a popover.
const OBJ = '\u0001';   // where the named object sits in a rendered title (split into a link / an id chip)

/** A row's words: a GENERATED row (src/api-call-words.generated.js) carries its own zh/en/ja phrase; a hand row an i18n key. */
const say = (w, params) => t(w.text ? w.text[resolveLang()] || w.text.en : w.key, params);
/** The title as plain text — `{object}` = its name, else its id shortened to 8 chars (the Outbox row, a tooltip); THE
 *  words the For-you row says too (C.titleWords, PURE). */
export const titleText = (h) => C.titleWords(h, { t, lang: resolveLang() });
function objectNode(app, o) {
  if (o && o.name && o.conv && app && typeof app.openChannel === 'function') {
    const a = el('a', 'chan-api-obj', o.name); a.href = '#';
    a.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); app.openChannel(o.conv.adapterId, o.conv.convId); });
    return a;
  }
  if (o && o.name) return el('span', 'chan-api-obj', o.name);
  return el('span', 'chan-api-obj chan-api-objid', (o && o.short) || '');
}
/** The title as nodes — the object a link (opens its conversation) or an id chip; never the raw path. */
function titleEl(app, h) {
  const what = say(h.what, { ...h.what.params, object: OBJ });
  const [a, ...rest] = t(h.key, { ...h.params, what }).split(OBJ);
  const head = el('div', 'chan-api-head', a);
  if (rest.length && h.object) head.append(objectNode(app, h.object), rest.join(''));
  else if (rest.length) head.append(rest.join(''));
  return head;
}
const chip = (text, cls = '') => el('span', `chan-api-chip${cls ? ` ${cls}` : ''}`, text);

/** row B-46db: THE WHOLE OF A TEXT whose start alone stands on the card, in a fold of its own, READ WHEN IT IS OPENED: the bytes an Approve
 *  sends (src/routes/channels.js …/body). A read that fails says why in the fold, and opening it again asks again. */
function wholeFold(label, m, part = null) {
  const fold = el('details', 'chan-api-whole'), box = el('pre', 'chan-api-body');
  fold.dataset.part = part === null ? 'body' : String(part);
  fold.append(el('summary', '', label), box);
  let asked = false;
  fold.addEventListener('toggle', async () => {
    if (!fold.open || asked) return;
    asked = true; box.textContent = t('Loading…');
    const r = await fetchJson(`/api/channels/api/proposals/${encodeURIComponent(String(m.id))}/body${part === null ? '' : `?part=${Number(part)}`}`).catch(() => null);
    if (r && r.ok && typeof r.text === 'string') { if (r.signs) fold.insertBefore(signsLine(), box); box.textContent = C.bodyWords(r.text); fold.dataset.read = '1'; return; }
    asked = false;
    box.textContent = notShownWords(r && r.code, m.actionable);
  });
  return fold;
}
const notReadWords = () => t('It could not be read right now. Close this and open it again to try once more.');
/** why nothing of a kept text stands in its fold, by the hub's word; `waits`: the card can still be approved */
function notShownWords(code, waits) {
  if (code === 'not-found') return t('That request is gone');
  const why = code === 'api_frozen_mismatch' ? t('The kept body is not the one this card was filed with, so it is not shown.') : code === 'api_body_gone' ? t('The kept body is no longer on disk, so it cannot be shown.') : null;
  return !why ? notReadWords() : waits ? `${why}\n${t('Approving this card runs nothing.')}` : why;
}
const startLine = (text) => el('div', 'chat-status-dim chan-api-body-cut', text);
/** some bytes of a text are no text: what is drawn is not every byte the call sends, said where the text stands */
const signsLine = () => startLine(t('Some of this is not text and is drawn as “{sign}”; the call sends its bytes as they are.', { sign: '\ufffd' }));

/** THE CARD's 技术细节 FOLD — the call's own card draws it, and its For-you item when the person opens the item's (apiTechInItem below;
 *  `item`: no line of what «never ask again» would allow, for an item has no such press) */
function techEl(m, rec, { head = true, item = false } = {}) {
  const tech = el('details', 'chan-api-tech'); tech.dataset.fold = 'tech';
  tech.appendChild(el('summary', '', t('Technical details')));
  // r14146 R1 (B-1e09): a storage's direct command draws «rclone <command line>» and the folder it runs in — never a false address
  if (Array.isArray(m.tech) && m.tech.length) for (const line of C.techSaid(m.tech, t)) tech.appendChild(el('code', 'chan-api-url', line));
  else tech.appendChild(el('code', 'chan-api-url', m.address));
  for (const h of m.headers) tech.appendChild(el('div', 'chat-status-dim chan-api-hdr', h));
  // lane outbox-window-scroll-filter: the Outbox row never carries an id, an HTTP status or a size — they are here
  if (!head && m.head.object && m.head.object.id) tech.appendChild(el('div', 'chat-status-dim chan-api-objline', t('Object id: {id}', { id: m.head.object.id })));
  if (!head && C.answerOf(rec)) tech.appendChild(el('div', 'chat-status-dim chan-api-answerline', tw(C.answerOf(rec))));
  if (m.always && !item) tech.appendChild(el('div', 'chat-status-dim chan-api-allowline', t('Allowed from then on: {shape}', { shape: m.always.params.shape })));
  // B-fc37: where the vendor redirected the approved call (method + host + path) and why VibeSpace did not follow
  if (m.redirect) tech.appendChild(el('div', 'chat-status-dim chan-api-redirectline', t('The vendor redirected it ({status}) to {to} — not followed: {why}', { status: m.redirect.status || '3xx', to: m.redirect.to, why: tw(m.redirect.why) })));
  if (m.body != null) {
    tech.appendChild(el('div', 'chat-status-dim chan-api-bodyline', t('Body · {size} · sha256 {sha}', { size: C.sizeText(m.bodyBytes), sha: String(m.bodySha || '').slice(0, 16) })));
    const pre = el('pre', 'chan-api-body', m.body + (m.bodyCut ? '…' : ''));
    const whole = t('Whole request body');
    if (m.bodyCut) tech.append(startLine(t('The request body is {n} bytes long; its first {m} characters stand here — the whole is under “{fold}”.', { n: m.bodyBytes, m: m.bodyCut, fold: whole })), pre, wholeFold(whole, m));
    else tech.appendChild(pre);
    if (m.bodySigns) tech.insertBefore(signsLine(), pre);
  } else if (m.bodyKind) {   // r5729: a body that is not text (an upload) — its kind and size, never its bytes as text
    tech.appendChild(el('div', 'chat-status-dim chan-api-bodyline', t(m.parts.length ? 'Body · {kind} · {size} · sha256 {sha} — drawn by its parts above' : 'Body · {kind} · {size} · sha256 {sha} — not text, so not shown', { kind: m.bodyKind, size: C.sizeText(m.bodyBytes), sha: String(m.bodySha || '').slice(0, 16) })));
  }
  return tech;
}
/** row B-46db: WHAT CAN BE APPROVED IN FOR YOU CAN BE READ THERE: the item's own 技术细节 fold (src/lib/user-todos-row.js apiTechHtml) draws,
 *  when it is opened, what the call's card draws in its: every line whole, the headers, the body with its fold, a form by its parts. Until
 *  the record is read, and when it cannot be (the hub's own record of the calls held unread: an empty list then says nothing), the lines the
 *  item carries stand there. */
export function apiTechInItem(root) {
  const fold = root.querySelector('.ut-api-tech'), id = fold && fold.dataset.api;
  if (!id || fold._reads) return;
  fold._reads = true;
  let asked = false;
  fold.addEventListener('toggle', async () => {
    if (!fold.open || asked) return;
    asked = true;
    const r = await fetchJson('/api/channels/api').catch(() => null), cards = r && r.code !== 'api_unread' && Array.isArray(r.cards) ? r.cards : null, rec = cards && cards.find((x) => x && String(x.id) === id);
    const said = fold.querySelector('.chan-api-unread'), box = fold.querySelector('.ut-detail');
    if (said) said.remove();
    if (!rec) { asked = false; fold.append(el('div', 'chat-status-dim chan-api-unread', cards ? t('That request is gone') : notReadWords())); return; }
    const m = C.cardModel(rec), tech = techEl(m, rec, { head: false, item: true }), into = el('div', 'chan-api-tech'), card = el('div', 'chan-api-card chan-api-in-item');
    into.append(...[...tech.childNodes].slice(1));   // (its heading is the item's own)
    card.append(...(m.parts.length ? [partsEl(m)] : []), into);
    box.replaceChildren(card);
  });
}

/** THE CARD — `prev` (the same proposal's element) is patched in place; a new element otherwise. `head: false` = the
 *  Outbox's expanded card (its row already carries the title, the policy chip and the outcome — never said twice). */
export function renderApiCard(rec, prev = null, { app = null, head = true } = {}) {
  const m = C.cardModel(rec);
  const sig = `${m.sig}|${head ? 1 : 0}`;
  if (prev && prev._sig === sig) return prev;
  // B-c507: a card whose reason box is open is LEFT ALONE while it still waits (the Outbox's keyed card does the same) —
  // a redraw never drops what the person is typing
  if (prev && prev._actionable && m.actionable && prev.querySelector('.chan-api-reject-pop')) return prev;
  const card = el('div', `chan-api-card chan-api-proposal chan-api-fate-${m.fate}`);
  card.dataset.key = m.id; card.dataset.fate = m.fate; card._sig = sig; card._actionable = !!m.actionable;
  if (head) card.appendChild(titleEl(app, m.head));
  if (m.note) card.appendChild(el('div', 'chan-api-note', `“${m.note}”`));
  const meta = el('div', 'chan-api-meta');
  if (m.sensitive && head) meta.appendChild(chip(tw(m.sensitive), 'chan-api-chip-warn'));
  if (m.tier) meta.appendChild(chip(t('Under the tier: {tier}', { tier: TIER_WORD[m.tier] ? t(TIER_WORD[m.tier]) : m.tier })));
  if (m.cred) meta.appendChild(chip(m.cred));
  if (head) meta.appendChild(el('span', 'chan-api-outcome', tw(m.outcome)));
  // lane outbox-window-scroll-filter: the Outbox's row says a SHORT status — its card adds the reason when there is one
  else { const more = C.outcomeMore(rec); if (more) meta.appendChild(el('span', 'chan-api-outcome', tw(more))); }
  card.appendChild(meta);
  if (m.parts.length) card.appendChild(partsEl(m));   // r5789 must 1: a form drawn by its parts, on the card's face
  card.appendChild(techEl(m, rec, { head }));
  if (m.resubmit) {
    // 重新提交: the vendor's target becomes a NEW card (its own words + chip), decided like any other — nothing runs now
    const row = el('div', 'chan-api-actions');
    const x = el('button', 'mounts-btn chan-api-resubmit', t('Resubmit')); x.type = 'button';
    x.addEventListener('click', (ev) => { ev.stopPropagation(); x.disabled = true; answerApiProposal(m.id, 'resubmit', { shown: rec.digest }); });
    row.appendChild(x);
    card.appendChild(row);
  }
  if (m.actionable) {
    const row = el('div', 'chan-api-actions');
    const b = (label, cls, fn) => { const x = el('button', cls, label); x.type = 'button'; x.addEventListener('click', (ev) => { ev.stopPropagation(); fn(); }); row.appendChild(x); return x; };
    b(t('Approve'), 'mounts-btn mounts-btn-primary chan-api-approve', () => answerApiProposal(m.id, 'approve', { shown: rec.digest }));
    // D2: the button says the plain phrase; the exact shape it grants is the fold's 「以后放行：…」 line (verify r1 H2)
    if (m.always) b(t(m.always.key, { what: titleText({ key: '{what}', params: {}, what: m.always.what, object: m.head.object }) }), 'mounts-btn chan-api-always', () => answerApiProposal(m.id, 'approve', { shown: rec.digest, always: true }));
    b(t('Reject'), 'mounts-btn chan-api-reject', () => rejectPop(row, m.id));
    card.appendChild(row);
  }
  const reopen = prev ? openIn(prev) : null;   // (read while it still stands on the page)
  if (prev && prev.parentNode) prev.replaceWith(card);
  if (reopen) reopen(card);
  return card;
}
/** row B-46db: WHAT A PERSON HAS OPEN STAYS OPEN when the card is drawn anew (its hours count down): the technical fold, and each fold of a whole text
 *  itself, with what it read, every text at the line it was scrolled to; one that could not be read is asked for anew, for its words are this card's
 *  (what an Approve would do is said only while it waits) */
function openIn(prev) {
  const tech = prev.querySelector('.chan-api-tech'), folds = [...prev.querySelectorAll('.chan-api-whole')].filter((x) => x.open), at = [...prev.querySelectorAll('.chan-api-body')].map((x) => x.scrollTop);
  if (!(tech && tech.open) && !folds.length) return null;
  return (card) => {
    const is = card.querySelector('.chan-api-tech');
    if (tech && tech.open && is) is.open = true;
    for (const x of [...card.querySelectorAll('.chan-api-whole')]) { const had = folds.find((f) => f.dataset.part === x.dataset.part); if (had && had.dataset.read) x.replaceWith(had); else if (had) x.open = true; }
    [...card.querySelectorAll('.chan-api-body')].forEach((x, i) => { if (at[i]) x.scrollTop = at[i]; });
  };
}
/** B-c507 (the owner's report on 2.369.429: «Shift+Enter does not make a new line but sends»): A REFUSAL'S REASON BOX HOLDS
 *  LINES — a text area that grows with its text (six lines, then it scrolls). A sent refusal cannot be taken back, so ONLY a
 *  plain Enter sends (or the box's button): Shift+Enter is the new line (the text area's own), a chord sends nothing, and an
 *  Enter the input method owns — its composing flag, its key code 229, or the burst that ends a composition (the house
 *  EnterGuard, chat-enter-keys.js) — sends nothing. `max` is what the agent's receipt reads whole (the store keeps more):
 *  at it the box says so. The reason goes as typed, its new lines kept. ONE implementation: the Outbox's two boxes
 *  (channel-outbox.js) and the API card's below. */
export const REASON_ROWS_MAX = 6;
export function reasonBox(cls, label, { max = 0, send }) {
  const field = el('textarea', `${cls} chan-reason-box`);
  field.rows = 1; field.placeholder = label; field.setAttribute('aria-label', label);
  if (max > 0) field.maxLength = max;
  const bound = el('div', 'chan-reason-bound', max > 0 ? t('At most {n} characters', { n: max }) : '');
  bound.hidden = true;
  const guard = new EnterGuard();
  field.addEventListener('compositionstart', () => guard.compositionstart());
  field.addEventListener('compositionend', () => guard.compositionend());
  field.addEventListener('input', () => {
    field.style.height = 'auto';   // (grows with its text; the style's max-height stops it at REASON_ROWS_MAX lines, then it scrolls)
    field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
    bound.hidden = !(max > 0 && field.value.length >= max);
  });
  field.addEventListener('keydown', (e) => {
    if (!enterSubmits(e)) return;   // not Enter, or the input method's own
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;   // Shift+Enter: the text area's new line; no chord sends
    e.preventDefault();
    if (guard.enter(e) === 'send') send();   // ('ime-swallow': the Enter that ended a composition — nothing sent, no line)
  });
  return { field, bound };
}
/** Reject's popover — the reason is optional and the agent reads it; Enter rejects (Shift+Enter: a new line), Esc closes. */
function rejectPop(row, id) {
  const had = row.querySelector('.chan-api-reject-pop');
  if (had) { had.remove(); return; }
  const pop = el('div', 'chan-api-reject-pop'); pop.setAttribute('role', 'dialog');
  const go = el('button', 'mounts-btn chan-api-reject-go', t('Reject')); go.type = 'button';
  const { field: why, bound } = reasonBox('chan-api-why chan-opt-input', t('Why (the agent reads it)'), { max: C.REASON_READ_MAX, send: () => go.click() });
  const no = el('button', 'mounts-btn chan-api-reject-cancel', t('Cancel')); no.type = 'button';
  go.addEventListener('click', (ev) => { ev.stopPropagation(); pop.remove(); answerApiProposal(id, 'reject', { reason: why.value.trim() || null }); });
  no.addEventListener('click', (ev) => { ev.stopPropagation(); pop.remove(); });
  why.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !ev.isComposing) pop.remove(); });
  pop.append(why, go, no, bound);
  row.appendChild(pop);
  why.focus();
}


// ── THE SHARED RECORDS (one fetch, every mounted surface patched) ──
let records = [], inflight = null, wired = false, again = false;
let apiUnread = false;   // r3193: GET /api/channels/api said the API proposals are HELD (api_unread) — an empty list is unread
/** r3193: are the API proposals held (unread) at the last read? — an Outbox never draws «nothing waits» then */
export function apiCardsUnread() { return apiUnread; }
// B-d3d3: THE LAST GOOD READ (an answer with a `cards` array) — the chat's API rows judge a proposal's fate by it, and a
// failed read keeps it (the adversarial read r1: a failed read after a good one emptied the records, and every waiting
// row read like a call that ran unasked); `started` counts the reads begun, `goodSeq` = the one the good read was
let good = null, goodSeq = 0, started = 0, lookup = null, kicked = false;
const firstSeen = new Map();   // an id a row named that the good read did not hold → `started` when it was first asked
const known = new Set();       // ids a good read held — one no later good read holds is GONE (pruned), never on the way
const SEEN_MAX = 500;
const listeners = new Set();
/** lane outbox-session-chip: a `channel-api-updated` that lands while a read is in flight (`changed`) reads ONCE more when it
 *  ends — that read may have been answered before the change (the chat's Outbox chip and every card stayed on it until the
 *  next change); a reader joining a read in flight shares it. */
export function refreshApiCards({ changed = false } = {}) {
  if (inflight) { if (changed) again = true; return inflight; }
  const seq = ++started;
  inflight = fetchJson('/api/channels/api').then((r) => { if (r && r.code === 'api_unread') apiUnread = true; else if (r && Array.isArray(r.cards)) apiUnread = false; records = (r && r.cards) || []; if (r && Array.isArray(r.cards)) { good = r.cards; goodSeq = seq; lookup = null; } for (const fn of listeners) { try { fn(records); } catch {} } }).catch(() => {}).finally(() => { inflight = null; if (again) { again = false; refreshApiCards(); } });
  return inflight;
}
/** B-d3d3: the good read's records by id → `{fate, status}` (the Outbox row's short status — C.fateOf / C.statusOf); the
 *  lookup itself is null until a good read has landed (the chat's API row then says what its call filed), and ONE lookup
 *  serves every row until the next good read. An id the good read did not hold: filed after that read began (its record is
 *  on the way — r1 finding 7: the row read like a call that ran unasked until it came) ⇒ `{fate: 'pending'}`, and ONE more
 *  read is asked; once a read begun after the id was first asked lands without it — or an id a good read held is no longer
 *  held — ⇒ null (gone: the call alone). */
export function apiFateLookup() {
  if (!good) return null;
  if (!lookup) {
    const byId = new Map(good.filter(Boolean).map((p) => [String(p.id), p])), at = goodSeq;
    for (const k of byId.keys()) { if (known.size >= SEEN_MAX) known.clear(); known.add(k); }
    lookup = (id) => {
      const k = String(id), p = byId.get(k);
      if (p) { firstSeen.delete(k); return { fate: C.fateOf(p), status: C.statusOf(p) }; }
      if (known.has(k)) return null;
      if (!firstSeen.has(k)) {
        if (firstSeen.size >= SEEN_MAX) firstSeen.clear();
        firstSeen.set(k, started);
        if (!kicked) { kicked = true; queueMicrotask(() => { kicked = false; refreshApiCards({ changed: true }); }); }
      }
      return firstSeen.get(k) >= at ? { fate: 'pending', status: null } : null;
    };
  }
  return lookup;
}
/** Follow the records (fn(records) now and on every change); returns the unsubscribe. */
export function onApiCards(app, fn) {
  if (!wired && app && app.ws && app.ws.onGlobal) { wired = true; app.ws.onGlobal((msg) => { if (msg && msg.type === 'channel-api-updated') refreshApiCards({ changed: true }); }); }
  listeners.add(fn);
  if (records.length) fn(records);
  refreshApiCards();
  return () => listeners.delete(fn);
}

/** A call row's cards: its own proposals, then each card resubmitted from them (重新提交) right after — under it. */
const rowCards = (ids, all) => { const more = C.chainIds(ids, all).filter((id) => !ids.includes(id)); return [...all.filter((r) => ids.includes(r.id)), ...more.map((id) => all.find((r) => r.id === id))]; };
/** THE CHAT: the cards of `ids` (the call rows' proposals) in ONE keyed box right after the call's touch box. */
export function chatApiCards(app, cardEl, ids) {
  let box = cardEl.querySelector(':scope .chat-api-cards');
  if (!ids.length) { if (box) box.remove(); return; }
  if (!box) {
    box = el('div', 'chat-api-cards');
    const touch = cardEl.querySelector('.chat-channel-touches');
    if (touch) touch.after(box); else cardEl.appendChild(box);
    box._ids = ids;
    const off = onApiCards(app, (all) => { if (!box.isConnected && box._seen) { off(); return; } box._seen = true; placeChatCards(box, box._ids, all, { app }); });
  }
  box._ids = ids;
  placeChatCards(box, ids, records, { app });
}

/* ── ONE CARD FOR MANY (主开发 r5730 / r5731, the owner's yes r5735 — lane bl-proposals) ─────────────────────────────────────────
 * The waiting calls of ONE conversation and ONE connected account are ONE card; every call a LINE (its words, its size; a delete or
 * a sensitive path «asks alone»). Its words and presses are the PURE view model's (src/channel-api-group.js viewOf) — this draws
 * them: the bulk press sends each covered line's id AND the digest drawn; «Deny these n» the same lines; «Allow <class> for 1 hour»
 * for a class that never offers «Always»; a LINE pressed opens that one call alone (its own card, under the line). A press's
 * answer says what it did not cover (the lines that came after it; a changed one marked on its line). No button on a line, no
 * «show more». The presses' routes are the hub's (the card of many's server piece). */
const GROUP_ROUTES = Object.freeze({ approve: '/api/channels/api/cards/approve', deny: '/api/channels/api/cards/deny', hour: '/api/channels/api/cards/window' });
const CLASS_ICON = Object.freeze({ upload: 'M8 11V3M5 6l3-3 3 3M3 13h10', 'large-body': 'M3 4h10M3 8h10M3 12h6', write: 'M3 12.5l1-3 6-6 2 2-6 6zM9 4.5l2 2',
  delete: 'M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.7 9h5.6l.7-9', path: 'M8 2l5 2v4c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4z' });
const groupAnswers = new Map();   // a card's last press answer (its judge's facts), said on its next draw
function classIcon(cls) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of [['viewBox', '0 0 16 16'], ['width', '16'], ['height', '16'], ['aria-hidden', 'true']]) svg.setAttribute(k, v);
  const p = document.createElementNS(NS, 'path');
  for (const [k, v] of [['d', CLASS_ICON[cls] || CLASS_ICON.write], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '1.3'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(k, v);
  svg.appendChild(p);
  return svg;
}
/** A press on the card of many: the covered lines, each with the digest drawn. → the hub's answer (its judge's facts). */
async function answerApiGroup(view, card, action, { cls = null } = {}) {
  const src = action === 'hour' ? view.hours.find((h) => h.cls === cls) : action === 'deny' ? view.deny : view.bulk;
  const body = { conv: card.conv, cred: card.cred, items: src ? src.items : [], seen: src ? src.seen : [], ...(action === 'hour' ? { cls, until: src ? src.until : null } : {}) };
  return fetchJson(GROUP_ROUTES[action], { method: 'POST', headers: JSON_HDR, body: JSON.stringify(body) }).catch(() => null);   // no answer: said by the press, never silent
}
function toggleAlone(lines, row, rec, app) {
  const was = row.classList.contains('chan-api-line-open');
  for (const x of [...lines.children]) { if (x.classList.contains('chan-api-line-card')) x.remove(); else x.classList.remove('chan-api-line-open'); }
  if (was || !rec) return;
  const wrap = el('div', 'chan-api-line-card');
  wrap.appendChild(renderApiCard(rec, null, { app }));
  row.classList.add('chan-api-line-open');
  row.after(wrap);
}
/** THE CARD OF MANY — `prev` (the same card's element) patched in place; `records` the calls its lines open alone. */
/** r5789 must 1 (lane bl-proposals; the design's line 3): A FORM DRAWN BY ITS PARTS — each text field as text, a PICTURE as the picture,
 *  small (its own route: the owner's page only, an image of four kinds and nothing else), any other file by its name, kind and size.
 *  Nothing is decoded here: the hub read the parts once, at the filing. The picture's address is set as a property, never markup. */
const pictureSrc = (id, n) => `/api/channels/api/proposals/${encodeURIComponent(String(id))}/parts/${Number(n) || 0}`;
const pictureEl = (cls, id, n, alt) => { const img = el('img', cls); img.alt = alt; img.loading = 'lazy'; img.decoding = 'async'; img.src = pictureSrc(id, n); return img; };
function partsEl(m) {
  const box = el('div', 'chan-api-parts');
  for (const x of m.parts) {
    if (x.text != null) {
      const r = el('div', 'chan-api-part chan-api-part-text');
      const value = el('span', 'chan-api-part-value', x.text + (x.cut ? '…' : ''));
      r.append(el('span', 'chan-api-part-name', x.name || t('(a field with no name)')), value);
      box.appendChild(r);
      if (x.signs) box.append(signsLine());
      if (x.cut) { const whole = t('Whole field'); box.append(startLine(x.m ? t('This field is {n} bytes long; its first {m} characters stand here — the whole is under “{fold}”.', { n: x.bytes, m: x.m, fold: whole }) : t('This field is {n} bytes long — the whole is under “{fold}”.', { n: x.bytes, fold: whole })), wholeFold(whole, m, x.n)); }
      continue;
    }
    const label = t('{file} · {kind} · {size}', { file: x.file || x.name || t('a file'), kind: x.picture || x.kind || t('binary'), size: x.size });
    if (x.picture) { const f = el('figure', 'chan-api-part chan-api-part-pic'); f.append(pictureEl('chan-api-part-img', m.id, x.n, label), el('figcaption', 'chat-status-dim', label)); box.appendChild(f); continue; }
    box.appendChild(el('div', 'chat-status-dim chan-api-part chan-api-part-file', label));
  }
  if (m.partsMore) box.appendChild(el('div', 'chat-status-dim chan-api-part-more', t('{n} more parts', { n: m.partsMore })));
  return box;
}
/** r5931 (c): NO FIRST PRESS THAT ALWAYS FAILS — a card drawn long ago would carry an hour's end already past. While a card offering an
 *  hour is on screen its view is drawn again every 30 s (the hint's end and the end the press sends: one value); a refusal for an end
 *  already past draws it at once */
const freshBoxes = new Set();
let freshTimer = null;
function freshen(box) {
  if (!box || !box._card) return;
  const v = G.viewOf(box._card, { t, lang: resolveLang(), now: Date.now(), time: (ms) => stampAt(ms, { now: Date.now(), words: true }) });
  box._view = v;
  const hint = box.querySelector('.chan-api-hour-hint');
  if (hint && v.hint) hint.textContent = v.hint;
}
function keepFresh(box) {
  freshBoxes.add(box);
  if (freshTimer) return;
  freshTimer = setInterval(() => { for (const b of freshBoxes) { if (!b.isConnected) { freshBoxes.delete(b); continue; } freshen(b); } if (!freshBoxes.size) { clearInterval(freshTimer); freshTimer = null; } }, 30e3);
  if (freshTimer && typeof freshTimer.unref === 'function') freshTimer.unref();
}
function renderApiGroupCard(card, prev = null, { app = null, records: recs = [], now = Date.now() } = {}) {
  const v = G.viewOf(card, { t, lang: resolveLang(), now, time: (ms) => stampAt(ms, { now, words: true }) });   // a time inside a sentence asks its words form
  const ans = groupAnswers.get(card.key) || null, said = ans ? G.answerWords(ans, { t }) : null;
  const sig = `${v.sig}|${said ? JSON.stringify(said) : ''}`;
  if (prev && prev._sig === sig) return prev;
  const box = el('div', 'chan-api-card chan-api-group chan-api-fate-pending');
  box.dataset.key = card.key; box._sig = sig; box._view = v; box._card = card;
  if (v.hours.length) keepFresh(box);   // r5931 (c): the hour's shown end stays fresh while the card is on screen
  box.appendChild(el('div', 'chan-api-head', v.heading));
  const meta = el('div', 'chan-api-meta');
  for (const c of v.chips) meta.appendChild(chip(c.text, c.warn ? 'chan-api-chip-warn' : ''));
  box.appendChild(meta);
  const lines = el('div', 'chan-api-lines');
  for (const l of v.lines) {
    const row = el('button', `chan-api-line${l.alone ? ' chan-api-line-alone' : ''}`);
    row.type = 'button'; row.dataset.key = l.id;
    const g = el('span', 'chan-api-line-glyph'); g.appendChild(classIcon(l.cls));
    const what = el('span', 'chan-api-line-what', l.words); for (const u of l.under || []) what.appendChild(el('span', 'chan-api-line-under', u));   // row B-60d4: where a storage's command runs and lands
    row.append(g, what);
    for (const n of l.pictures || []) row.appendChild(pictureEl('chan-api-line-pic', l.id, n, ''));   // r5789 must 1: its pictures, small, on the line
    if (l.chip) row.appendChild(chip(l.chip, 'chan-api-chip-warn'));
    if (said && said.changed.includes(l.id)) row.appendChild(el('span', 'chan-api-line-changed', said.changedText));
    row.appendChild(el('span', 'chan-api-line-size', l.size));
    row.addEventListener('click', (ev) => { ev.stopPropagation(); toggleAlone(lines, row, recs.find((r) => r.id === l.id), app); });
    lines.appendChild(row);
  }
  box.appendChild(lines);
  if (v.bulk || v.hours.length || v.aloneFoot || (said && said.lines.length)) {
    const act = el('div', 'chan-api-actions chan-api-group-actions');
    const press = (label, cls, fn) => {
      const x = el('button', cls, label); x.type = 'button';
      x.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        for (const b of act.querySelectorAll('button')) b.disabled = true;
        const r = await fn();
        const verdict = !!r && typeof r === 'object' && (r.ok === true || r.ok === false);
        // r5809 MUST 1: a press that got no answer, or an answer that is not a verdict, SAYS SO and gives the buttons back — never a silent press
        const giveBack = () => { for (const b of act.querySelectorAll('button')) b.disabled = false; };
        if (!verdict) { showToast(t(G.WORDS.noAnswer), { type: 'error' }); giveBack(); return; }
        // r5931 (c) / (d): a press refused whole says it in the person's words by its code; an end already past draws the card's end anew
        if (r.ok === false) { if (/^window_(end|start)_required$/.test(String(r.code || ''))) freshen(box); showToast(G.pressRefusedWords(r.code, { t }) || heldRefusalText(r.code) || r.error || t(G.WORDS.noAnswer), { type: 'error' }); giveBack(); }
        else {
          // r5931 M1: a press that ran nothing, or less than it covered, SAYS SO — «n did not run» in the code's words — and gives the buttons back
          const nr = G.notRunWords(r, { t });
          if (nr) { showToast(nr, { type: 'error' }); giveBack(); }
          if (r.notOnDisk && r.what === 'call-ran') showToast(t(G.WORDS.notOnDisk), { type: 'warn' });   // (a Deny's: fetchJson has said it; none that ran: said above)
          sayLogOwed(r);   // G1 (主开发 r11562): a run's line, a Deny's, the hour's — not on disk yet, said
        }
        groupAnswers.set(card.key, r);
        refreshApiCards({ changed: true });
      });
      act.appendChild(x);
    };
    if (v.bulk) press(v.bulk.text, 'mounts-btn mounts-btn-primary chan-api-bulk', () => answerApiGroup(box._view, card, 'approve'));
    for (const h of v.hours) press(h.text, 'mounts-btn chan-api-hour', () => answerApiGroup(box._view, card, 'hour', { cls: h.cls }));
    if (v.deny) press(v.deny.text, 'mounts-btn chan-api-deny', () => answerApiGroup(box._view, card, 'deny'));
    if (v.hint) act.appendChild(el('div', 'chat-status-dim chan-api-hour-hint', v.hint));
    if (v.aloneFoot) act.appendChild(el('div', 'chan-api-alone-foot', v.aloneFoot));
    if (said) for (const s2 of said.lines) act.appendChild(el('div', 'chan-api-after', s2));
    box.appendChild(act);
  }
  if (prev && prev.parentNode) prev.replaceWith(box);
  return box;
}
/** A list of the cards of many (the API access dialog's «Waiting for you») — keyed, patched in place. */
export function placeApiGroups(box, recs, opts = {}) {
  const have = new Map([...box.children].map((c) => [c.dataset.key, c]));
  G.cardsOf(recs).forEach((card, i) => {
    const one = G.drawsAlone(card) ? recs.find((r) => r.id === card.lines[0].id) : null, key = one ? one.id : card.key;   // a card of one: the call's own card
    const c = one ? renderApiCard(one, have.get(key) || null, opts) : renderApiGroupCard(card, have.get(key) || null, { ...opts, records: recs });
    have.delete(key);
    if (box.children[i] !== c) box.insertBefore(c, box.children[i] || null);
  });
  for (const c of have.values()) c.remove();
}
/** THE CHAT: a call row's box — its WAITING calls as the card of many of their conversation and account, drawn in the row of the
 *  card's newest line (the other rows say where it is), its decided calls as their own cards, as before. */
function placeChatCards(box, ids, all, opts = {}) {
  const mine = rowCards(ids, all), waiting = new Set(mine.filter((r) => r && C.fateOf(r) === 'pending').map((r) => r.id));
  const items = [];
  for (const card of G.cardsOf(all)) {
    if (!card.lines.some((l) => waiting.has(l.id))) continue;
    const newest = card.lines[card.lines.length - 1].id;
    if (G.drawsAlone(card)) { const one = all.find((r) => r.id === newest); if (one && ids.includes(newest)) items.push({ key: one.id, make: (prev) => renderApiCard(one, prev, opts) }); continue; }   // a card of one: the call's own card, in its own row
    if (ids.includes(newest)) items.push({ key: card.key, make: (prev) => renderApiGroupCard(card, prev, { ...opts, records: all }) });
    else items.push({ key: `in-card:${card.key}`, make: (prev) => { const w = t(G.WORDS.elsewhere, { n: card.lines.length, account: card.credLabel }); if (prev && prev.textContent === w) return prev; const e = el('div', 'chat-status-dim chan-api-in-card', w); e.dataset.key = `in-card:${card.key}`; if (prev && prev.parentNode) prev.replaceWith(e); return e; } });
  }
  for (const rec of mine) if (rec && !waiting.has(rec.id)) items.push({ key: rec.id, make: (prev) => renderApiCard(rec, prev, opts) });
  const have = new Map([...box.children].map((c) => [c.dataset.key, c]));
  items.forEach((it, i) => {
    const c = it.make(have.get(it.key) || null);
    have.delete(it.key);
    if (box.children[i] !== c) box.insertBefore(c, box.children[i] || null);
  });
  for (const c of have.values()) c.remove();
}

/** THE OUTBOX'S SECTION HEAD (lane outbox-window-scroll-filter) — both sections draw it: a dot (accent while one
 *  waits), the census's words, and — FOLDED under 「待审批」 (nothing of it waits) — 「在「全部」里看」, the one door to its
 *  rows. `paintSecHead` patches it in place; `onAll(key)` = the window's switch to 「全部」 at that section. */
export function outboxSecHead(key) {
  const h = el('div', 'chan-outbox-sec');
  h.dataset.sec = key;
  const all = el('button', 'jobs-btn chan-outbox-sec-all', t('See them in All'));
  all.type = 'button';
  all.hidden = true;
  all.addEventListener('click', (ev) => { ev.stopPropagation(); if (h._onAll) h._onAll(key); });
  h.append(el('span', 'chan-dot chan-dot-idle'), el('span', 'chan-outbox-sec-words'), all);
  return h;
}
export function paintSecHead(h, sec, words, onAll = null) {
  const dot = `chan-dot chan-dot-${sec.waiting ? 'attn' : 'idle'}`;
  if (h.firstElementChild.className !== dot) h.firstElementChild.className = dot;
  const w = h.querySelector('.chan-outbox-sec-words');
  if (w.textContent !== words) w.textContent = words;
  h.querySelector('.chan-outbox-sec-all').hidden = !sec.folded;
  h.classList.toggle('chan-outbox-sec-folded', !!sec.folded);
  h._onAll = onAll;
  return h;
}
/** An Outbox row's words: «<actor> · <action>» (the named object only) — C.rowWords in this device's language. */
export const rowText = (rm) => C.rowWords(rm, { t, lang: resolveLang() });

/** THE OUTBOX'S API section (lane outbox-window-scroll-filter — the owner's card law): one row per RUN of identical
 *  consecutive proposals — the fate dot · «actor · action» · the policy chip · «×n» · the short status — the card of
 *  each opens under it without repeating the row (its ids, the HTTP status and the size in its 技术细节 fold); a
 *  waiting one is its own row, its card open. `onRecords(records)` = the window: it takes every change and draws this
 *  section through `draw(section)` (the census's — src/outbox-census.js), INSIDE its one scrolling list. Without
 *  `onRecords` the section draws all its records itself (a suite's mount). */
export function apiOutboxSection(app, { onRecords = null, onAll = null } = {}) {
  const root = el('div', 'chan-api-outbox');
  root.dataset.sec = 'api';
  const head = outboxSecHead('api');
  const list = el('div', 'chan-api-outbox-list');
  // r3232 (2): the API proposals HELD — the section itself says so (in the «all» view beside message proposals, under a conversation filter)
  const held = el('div', 'empty-hint chan-api-outbox-held', t('VibeSpace cannot read its API proposals right now, so a call waiting for your approval may not be shown here. Nothing is lost: it comes back when they read (it tries again every few minutes).'));
  root.append(head, held, list);
  const open = new Set(), seen = new Set();
  let last = null;
  const draw = (sec) => {
    const S = last = sec || { key: 'api', total: 0, waiting: 0, folded: false, items: [] };
    root.hidden = !S.total && !apiUnread;
    held.hidden = !apiUnread;
    head.hidden = apiUnread && !S.total;   // never «0 awaiting you · 0» over a held list
    paintSecHead(head, S, t('API calls · {a} awaiting you · {n}', { a: S.waiting, n: S.total }), onAll);
    const now = Date.now();
    const runs = S.folded ? [] : runsOf(S.items, (r) => C.rowModel(r, { now }).runKey);
    const have = new Map([...list.children].map((c) => [c.dataset.key + (c.classList.contains('chan-api-card') ? '#card' : ''), c]));
    const nodes = [];
    for (const run of runs) {
      const lead = run.items[0];
      const m = C.rowModel(lead, { now });
      let row = have.get(lead.id);
      if (!row || !row.classList.contains('chan-api-orow')) {
        row = el('button', 'chan-orow chan-api-orow'); row.type = 'button'; row.dataset.key = lead.id;
        row.append(el('span', 'chan-dot'), el('span', 'chan-api-orow-head'), el('span', 'chan-api-chip chan-api-chip-warn chan-api-orow-chip'), el('span', 'chan-api-orow-count'), el('span', 'chat-status-dim chan-api-orow-out'));
        row.addEventListener('click', () => {
          const ids = row._ids || [];
          const shut = ids.some((id) => open.has(id));
          for (const id of ids) { if (shut) open.delete(id); else open.add(id); }
          draw(last);
        });
      }
      row._ids = run.items.map((r) => r.id);
      row.dataset.fate = m.fate;
      row.dataset.count = String(run.items.length);
      row.querySelector('.chan-dot').className = `chan-dot chan-dot-${m.fate === 'pending' ? 'warn' : m.fate === 'ran' ? 'ok' : 'idle'}`;
      const set = (q, x) => { const n = row.querySelector(q); if (n.textContent !== x) n.textContent = x; };
      set('.chan-api-orow-head', rowText(m)); set('.chan-api-orow-chip', tw(m.chip)); set('.chan-api-orow-out', tw(m.status));
      set('.chan-api-orow-count', run.items.length > 1 ? `×${run.items.length}` : '');
      row.querySelector('.chan-api-orow-chip').hidden = !m.chip;
      row.querySelector('.chan-api-orow-count').hidden = run.items.length < 2;
      nodes.push(row);
      for (const r of run.items) if (!seen.has(r.id)) { seen.add(r.id); if (C.fateOf(r) === 'pending') open.add(r.id); }
      const isOpen = run.items.some((r) => open.has(r.id));
      row.classList.toggle('chan-orow-open', isOpen);
      row.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) for (const r of run.items) nodes.push(renderApiCard(r, have.get(r.id + '#card') || null, { app, head: false }));
    }
    nodes.forEach((n, i) => { if (list.children[i] !== n) list.insertBefore(n, list.children[i] || null); });
    while (list.children.length > nodes.length) list.lastChild.remove();
  };
  let mine = [];
  const off = onApiCards(app, (all) => {
    mine = all;
    if (onRecords) onRecords(all);
    else draw({ key: 'api', total: all.length, waiting: all.filter((r) => C.fateOf(r) === 'pending').length, folded: false, items: all });
  });
  return { el: root, stop: off, draw, records: () => mine };
}
