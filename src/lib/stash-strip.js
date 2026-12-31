// WHAT IS WAITING FOR THIS AGENT — the strip above the composer + the sidebar card's hint (the owner, 2026-09-27:
// "能看到，只是会堆积到我下次发消息给它，这个有点 confusing，因为我在界面里完全看不到'有消息在 queue'这件事情").
//
// The server publishes each live session's `stash` fact on the `active-sessions` payload (src/server/
// stash-handover.js → PURE src/stash-summary.js `summarize`; src/lib/sidebar.js LIVE_SESSION_FACTS, carried-only).
// This module draws it and decides nothing:
//   `createStashStrip({sessionId})` — ONE keyed strip per chat composer (ChatInput places it above the queue strip):
//     "3 notices are waiting for this agent's next turn: a channel receipt, a job result, a message from Ada" +
//     [Hand over now · starts a turn] (or "· joins the running turn" — the money word is ALWAYS on the button, verify
//     r4) + "3 more are held for the next hand-over"; `set(summary, {turn})` patches the text nodes in place (a
//     digest gate — the node is never rebuilt), hides it when nothing waits (the next user message drained it, or the
//     hand-over did). The button POSTs `/api/sessions/:id/stash/hand-over`; a refusal is SAID (a toast in the
//     device's words — the spend limit, an unreachable agent), never silent. On the phone (≤768px) it folds to the
//     head line + the button WITH its money word (the parts and the held count fold; the toast names the rest).
//   `stashHintChip(summary)` / `patchStashHints(listEl, sessions)` — the sidebar card's "N waiting" chip, drawn by
//     the card at build and PATCHED in place on every `active-sessions` (a stash change never re-renders the list).
// Every string is textContent (a peer's name is its own choice); the icons are the library's SVG.
import { fetchJson, showToast } from './utils.js';
import { t, deviceLocale } from './i18n.js';
import { maskedNoteOf } from './foryou-links.js'; // lane mask-value-shape: a link a belt masked inside says so (THE note, one rule with For you)
import { UI_ICONS } from './icons.js';
import { spendRowOf } from '../spend-authorizer.js'; // lane setting-doors pick 1: the row a spend refusal names
import { closeX, putAway } from './put-away.js';
import { stashSummaryWords, summaryDigest, previewDigest, previewsOf, heldOf, putAwayWords, previewWords, handedOverWords, handOverRefusalWords, groupHandOverWords, groupHandedWords } from '../stash-summary.js';

const span = (cls, text) => { const s = document.createElement('span'); s.className = cls; if (text != null) s.textContent = text; return s; };
const setText = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };

/** A refused hand-over in the device's words (by the route's CODE; the English `error` is the contract) — PURE
 *  `handOverRefusalWords` (lane owner-press-attended: the 429 body's account, cap and next free slot, in this device's
 *  zone). `now` is injectable for a suite. */
export function handOverRefusalText(r, { now = Date.now() } = {}) { return handOverRefusalWords(r, t, { now, locale: deviceLocale() }).text; }
/** The refusal's toast: its words and — where a setting decides it — the door to Settings → Spending (the gear's
 *  «All settings…» window, the Spending section selected). */
function showRefusal(r) {
  const w = handOverRefusalWords(r, t, { now: Date.now(), locale: deviceLocale() });
  const settings = globalThis.app && globalThis.app._settingsUI;
  const app = globalThis.app;
  const row = spendRowOf({ why: r && r.why });   // lane setting-doors pick 1: the refused ceiling's row (the refusal's `why`) — the door opens THAT row
  const action = w.door === 'spending' && settings && typeof settings.open === 'function' ? { label: t('Open Settings → Spending'), run: () => (row && app && typeof app.openSettingAt === 'function' ? app.openSettingAt(row) : settings.open({ category: t('Spending') })) }
    : w.door === 'usage' && app && typeof app.openUsage === 'function' ? { label: t('Open Usage'), run: () => app.openUsage() } : null;   // r2: a signed-out or unnamed account's door is the Usage window
  showToast(w.text, { type: r && r.code === 'nothing_waiting' ? 'info' : 'error', ...(action ? { action, duration: 12000 } : {}) });
}

export function createStashStrip({ sessionId, keys = null }) {
  const el = document.createElement('div');
  el.className = 'chat-stash-strip';
  el.hidden = true;
  el.setAttribute('role', 'status');
  const ic = span('chat-stash-icon'); ic.innerHTML = UI_ICONS.inbox;   // the library's own static SVG
  const text = span('chat-stash-text');
  const head = span('chat-stash-head', '');
  const parts = span('chat-stash-parts', '');
  text.append(head, parts);
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'chat-stash-go';
  const goLabel = span('chat-stash-go-label', '');
  const cost = span('chat-stash-cost', '');   // THE MONEY WORD, on the button — said on every width (verify r4: the phone hid it)
  go.append(goLabel, cost);
  const heldEl = span('chat-stash-held', '');   // what one hand-over would leave (named; folds on the phone — the toast names it after)
  el.append(ic, text, go, heldEl);
  const st = { key: '', summary: null, busy: false, args: [null, {}] };
  go.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    if (st.busy || !st.summary) return;
    st.busy = true; go.disabled = true;
    const r = await fetchJson(`/api/sessions/${encodeURIComponent(sessionId)}/stash/hand-over`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    st.busy = false; go.disabled = !!(st.summary && (st.summary.inFlight || st.summary.reachable === false));
    if (!r || r.error || !r.ok) { showRefusal(r); return; }
    showToast(handedOverWords(r, t), { duration: r.held ? 7000 : 4000 });   // verify r2: what is still held is named, never hidden in the count
  });
  const noBtn = span('chat-stash-nobutton', '');   // a harness with no live inbox: the sentence where the button would be
  noBtn.hidden = true;
  el.append(noBtn);
  // B-02a3 (主开发's ruling (1)): THE GROUP PRESS — the group messages waiting for this agent handed to the turn it is
  // running, by the road an Enter takes. Drawn only mid-turn on a conversation whose Enter hands a message to the running
  // turn (`steers`, the composer's own door); its money word says the one edge. POSTs /api/sessions/:id/stash/hand-over-groups.
  const groupGo = document.createElement('button');
  groupGo.type = 'button';
  groupGo.className = 'chat-stash-go chat-stash-groups-go';
  const groupLabel = span('chat-stash-go-label', '');
  const groupCost = span('chat-stash-cost', '');
  groupGo.append(groupLabel, groupCost);
  groupGo.hidden = true;
  el.append(groupGo);
  const gst = { busy: false };
  groupGo.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    if (gst.busy || groupGo.hidden) return;
    gst.busy = true; groupGo.disabled = true;
    const r = await fetchJson(`/api/sessions/${encodeURIComponent(sessionId)}/stash/hand-over-groups`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    gst.busy = false; groupGo.disabled = false;
    if (!r || r.error || !r.ok) { showRefusal(r); return; }
    showToast(groupHandedWords(r, t), { duration: 4000 });
  });
  // THE DETAILS (the owner, 2026-09-28: the strip said "2 notices are waiting" and nothing could open them): a house
  // text button toggles a list under the strip — one row per waiting entry (its kind + the first line of its text,
  // textContent: a head is peer-written), oldest first, and a last row naming how many more are not previewed.
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'chat-stash-more';
  more.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'chat-stash-list';
  list.hidden = true;
  // row B-5e94: WHAT A PERSON PUTS AWAY. The notices nobody can place, by a button that says so (they leave the list for good, and it is said); the damaged list's line, by its ✕ (it is one list: the line goes from every
  // conversation, on every page). `away`: what this page has just sent, not drawn again till the hub's next word of it
  const away = document.createElement('button'), awaySt = { busy: false, torn: '' };
  away.type = 'button'; away.className = 'chat-stash-go chat-stash-away'; away.title = t('Take it off this list for good. No agent reads it then.'); away.hidden = true;
  away.addEventListener('click', async (ev) => {
    ev.stopPropagation(); const its = st.summary && st.summary.placeless; if (awaySt.busy || !its) return;
    awaySt.busy = true; away.disabled = true; const r = await putAway(sessionId, { what: 'placeless', upTo: its.upTo, n: its.previews.length }); awaySt.busy = false; away.disabled = false;
    if (r) showToast(putAwayWords(Number(r.n) || 0, t), { duration: 4000 });
  });
  const x = closeX(() => { const torn = st.summary && st.summary.stashTorn; if (!torn) return; const was = [...st.args]; awaySt.torn = torn.copy; set(...was); putAway(sessionId, { what: 'damaged' }, { back: () => { awaySt.torn = ''; set(...st.args); } }); }, { cls: 'chat-stash-x', keys });
  x.hidden = true;
  el.append(more, away, x, list);
  const det = { open: false, key: '' };
  const drawMore = () => { setText(more, det.open ? t('Hide details') : t('Details')); more.setAttribute('aria-expanded', det.open ? 'true' : 'false'); list.hidden = !det.open; };
  // r10175 (3): opening Details is the person seeing the strip — the count of the drops at the cap leaves (the server's own word after);
  // r10645 / r10701: a drop that arrives while Details is OPEN is seen only where a person can see it (set() below); a clear that fails is
  // said — the automatic road once for that count, the person's own press (`press`) every time
  const seen = { busy: false, failedAt: 0 };
  const seenDrops = (press = false) => {
    const n = Number(st.summary && st.summary.dropped) || 0;
    if (!(n > 0) || seen.busy || (!press && seen.failedAt === n)) return;
    seen.busy = true;
    fetchJson(`/api/sessions/${encodeURIComponent(sessionId)}/stash/dropped-seen`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => {
      seen.busy = false;
      if (r && r.error) { seen.failedAt = n; showToast(t('The dropped notices could not be marked seen: {why}', { why: r.error }), { type: 'error' }); } else seen.failedAt = 0;
    });
  };
  more.addEventListener('click', (ev) => { ev.stopPropagation(); det.open = !det.open; drawMore(); if (det.open) seenDrops(true); });
  /** r10701: THE STRIP IN FRONT OF A PERSON — drawn (no hidden or invisible ancestor), this page visible and focused */
  const inFront = () => { try { return el.isConnected && !el.hidden && document.visibilityState === 'visible' && (typeof document.hasFocus !== 'function' || document.hasFocus()) && el.getClientRects().length > 0 && (typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true }) : getComputedStyle(el).visibility === 'visible'); } catch { return false; } };
  const drawList = (summary) => {
    const key = previewDigest(summary);
    if (key === det.key) return;
    det.key = key;
    // rows are PATCHED in place (the strip's rule: a fact change writes text, it does not rebuild nodes under the
    // pointer): existing rows take the new words, extra rows are made only when the list grows, surplus rows leave
    const h = heldOf(summary);
    // lane mask-value-shape r2 (m7): a head holding a link a belt masked inside gets THE note as a row of its own (a wrapping row — the
    // head row is nowrap and cut the note to 0–17 of its characters)
    const words = previewsOf(summary).flatMap((p) => { const w = previewWords(p, t), n = maskedNoteOf(w, t); return n ? [{ cls: 'chat-stash-row', text: w }, { cls: 'chat-stash-row masked-link-note', text: n }] : [{ cls: 'chat-stash-row', text: w }]; });
    if (h) words.push({ cls: 'chat-stash-row chat-stash-row-more', text: h === 1 ? t('1 more is waiting, not previewed') : t('{n} more are waiting, not previewed', { n: h }) });
    const rows = [...list.children];
    words.forEach((w, i) => {
      const r = rows[i] || list.appendChild(span('chat-stash-row', ''));
      if (r.className !== w.cls) r.className = w.cls;
      setText(r, w.text);
    });
    for (const r of rows.slice(words.length)) r.remove();
  };
  drawMore();
  /** The session's `stash` fact + its turn. The COST is the server's word (`summary.billed`: free only where the
   *  harness folds a notification into the running turn — a claude inbox is charged mid-turn too); a fact without it
   *  (an older server) falls back to the turn. verify r2: `inFlight` (another client's click is on its way — the
   *  button waits), `held` (what one hand-over would leave — named), `reachable` (no button for a stash-only lane). */
  function set(summary, { turn = null, steers = false } = {}) {
    st.args = [summary, { turn, steers }];
    if (summary && summary.stashTorn && summary.stashTorn.copy === awaySt.torn) { const { stashTorn, ...rest } = summary; summary = rest; }   // row B-5e94: just put away here
    const billed = summary && typeof summary.billed === 'boolean' ? summary.billed : turn !== 'running';
    const inFlight = !!(summary && summary.inFlight);
    const held = Number(summary && summary.held) || 0;
    const reachable = summary && typeof summary.reachable === 'boolean' ? summary.reachable : true;
    const armed = !!(summary && summary.armed);
    const kept = Number(summary && summary.kept) || 0;   // B-f276 1b: entries whose reach cannot be judged now — counted, never hidden
    // B-c198: "the next turn" is not the running one — the words say "after this one ends"; verify r1: `waiting` (paused
    // on the user — a permission, a question) is INSIDE the turn too: the answer continues it, no UserPromptSubmit
    const midTurn = turn === 'running' || turn === 'waiting';
    // B-02a3: the group messages waiting, and whether the group press is drawn (mid-turn, the Enter door steers)
    const rides = summary && Array.isArray(summary.items) ? summary.items.filter((i) => i && i.kind === 'group').reduce((a, i) => a + (Number(i.n) || 0), 0) : 0;
    const groupPress = midTurn && steers === true && rides > 0 && !(summary && summary.groupHandover === false);   // a remote conversation: no press (its wrapper's door is not read on this machine)
    const stashMark = summary && summary.stashUnread ? 'unread' : summary && summary.stashTorn ? 'torn:' + summary.stashTorn.copy : '';   // r3003 (a): the stash's file held / torn — the strip says it
    const dropped = Number(summary && summary.dropped) || 0;   // r10175 (3): the drops at the cap — a strip of their own until opened
    const key = summary && (summary.count || kept || stashMark || dropped) ? summaryDigest(summary) + '|' + stashMark + '|' + kept + '|' + ((summary.placeless && summary.placeless.n) || 0) + '|' + dropped + '|' + billed + '|' + inFlight + '|' + held + '|' + reachable + '|' + armed + '|' + midTurn + '|' + groupPress + '|' + rides + '|' + previewDigest(summary) : '';
    if (key === st.key) return;
    st.key = key;
    st.summary = key ? summary : null;
    if (!key) { el.hidden = true; if (det.open) { det.open = false; drawMore(); } return; }   // r10701: the open state does not outlive the strip
    drawList(summary);
    const w = stashSummaryWords(summary, t, { billed, inFlight, held, reachable, now: Date.now(), armed, midTurn, groupPress, kept });   // `now`: a retrying notice names its next attempt relative to this device's clock
    setText(head, w.head);
    setText(parts, w.parts.length ? ': ' + w.parts.join(', ') : '');   // kept alone: no parts to list
    setText(goLabel, w.button);
    setText(cost, w.cost ? ' · ' + w.cost : '');
    setText(heldEl, w.held || '');
    heldEl.hidden = !w.held;
    if (go.title !== w.title) go.title = w.title;
    go.disabled = st.busy || inFlight || !reachable;
    go.hidden = !reachable;
    away.hidden = !summary.placeless; x.hidden = !summary.stashTorn;
    if (summary.placeless) setText(away, summary.count || summary.placeless.held ? t('Put away {n} unplaced', { n: summary.placeless.previews.length }) : t('Put away'));   // (beside others it says which, and how many where Details does not show them all)
    setText(noBtn, w.noButton || '');
    noBtn.hidden = reachable || groupPress;   // B-02a3: the group press stands where the sentence would
    const gw = groupHandOverWords(rides, t);
    setText(groupLabel, gw.button);
    setText(groupCost, ' · ' + gw.cost);
    if (groupGo.title !== gw.title) groupGo.title = gw.title;
    groupGo.hidden = !groupPress;
    if (!gst.busy) groupGo.disabled = false;
    if (noBtn.title !== w.title) noBtn.title = w.title;
    if (el.title !== w.line) el.title = w.line;
    const cls = 'chat-stash-strip' + (summary.count ? '' : ' chat-stash-wraps'); if (el.className !== cls) el.className = cls;   // a sentence of its own is read whole, on a phone too
    el.hidden = false;
    // r10701: A DROP's COUNT IS NEVER CLEARED UNSEEN — with Details open it is marked seen only here, in front of a person; on any other page
    // (a background tab, another device's) Details closes, so «open Details to mark it seen» is true and the person's own press marks it
    if (det.open && dropped > 0) { if (inFront()) seenDrops(); else { det.open = false; drawMore(); } }
  }
  return { el, set, state: () => ({ key: st.key, hidden: el.hidden, detailsOpen: det.open }) };
}

/** The sidebar card's chip of what this agent has not read yet (null when there is none). IT IS NOT FOR THE PERSON (the words of 2026-12-31: «18 waiting» on a member read as eighteen things for them): it says whose it is, quietly, without For you's own sign. */
export function stashHintChip(summary) {
  if (!summary || (!summary.count && !summary.kept)) return null;   // B-f276 1b (its read r1 N4): kept entries wait too
  const c = span('sess-state-chip sess-state-derived sess-stash-chip');
  c.style.setProperty('--chip-color', 'var(--text-secondary)');
  const ic = span('chip-icon'); ic.innerHTML = UI_ICONS.chat;   // the library's own static SVG
  c.append(ic, span('chip-text', ''));
  patchHint(c, summary);
  return c;
}
const hintKey = (s) => `${summaryDigest(s)}|${Number(s.kept) || 0}|${(s.placeless && s.placeless.n) || 0}`;
function patchHint(chip, summary) {
  const kept = Number(summary.kept) || 0;
  const w = stashSummaryWords(summary, t, { billed: true, kept });
  setText(chip.querySelector('.chip-text'), t('{n} unread by it', { n: (summary.count || 0) + kept }));
  chip.dataset.tip = w.line;
  chip.dataset.stashKey = hintKey(summary);
}
/** Every rendered card of a live session: add / patch / remove its hint from the broadcast's rows (by webui id). */
export function patchStashHints(listEl, sessions) {
  if (!listEl || !Array.isArray(sessions)) return;
  const by = new Map(sessions.filter((s) => s && s.id).map((s) => [s.id, s.stash || null]));
  for (const card of listEl.querySelectorAll('.session-item-card')) {
    const wid = card._webuiId;
    if (!wid) continue;
    const sum = by.has(wid) ? by.get(wid) : null;
    let chip = card.querySelector('.sess-stash-chip');
    if (!sum || (!sum.count && !sum.kept)) { if (chip) chip.remove(); continue; }
    if (chip) { if (chip.dataset.stashKey !== hintKey(sum)) patchHint(chip, sum); continue; }
    chip = stashHintChip(sum);
    const anchor = card.querySelector('.sess-state-chip');
    if (anchor) anchor.after(chip);
  }
}
