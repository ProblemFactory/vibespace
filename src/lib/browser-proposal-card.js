// THE PROPOSAL CARD — the DOM half (lane browser-propose step 3; the owner, 2026-09-30: the agent PROPOSES the switch,
// the user presses Approve — nothing switches by itself). The server sends the BLOCK (src/browser-switch.js
// proposalCardBlock: ids, codes, counts, bounded strings — never markup); the WORDS are the PURE `proposalLines` (who
// claims what + what Approve runs, line for line the same as the For-you row) and this file's state line, all through
// t(). Every string lands through textContent (XSS law: the claim's host / why / url are the agent's words).
// ONE element per proposal, PATCHED IN PLACE (feedback: a card re-created per update blinks): the head, the claim, the
// plan list, the state line and the action row are keyed children; a patch rewrites the text / toggles the buttons of
// the element it has. ONE primary button (Approve) + a quiet Reject — shown only while they WORK (open / failed);
// Approve sends the digest of the card it was pressed on (`shown`), so what runs is exactly what this card showed.
import { t } from './i18n.js';
import { needDoorButton } from './need-line.js'; // lane ui-needs-a-button (browser-profiles-19)
import { fetchJson, showToast } from './utils.js';
import { UI_ICONS } from './icons.js';
import { btn, el } from './channel-chrome.js';
import * as SW from '../browser-switch.js';
import { startText } from '../browser-fact.js'; // r15311 (2): a start whose time ran out, in the page's language
import { pressVerdict } from './press-arm.js'; // verify r1: an Approve counts only once it sat still where it was read
import { passkeyCardWords } from '../browser-passkey.js'; // lane passkey-ui: THE passkey card's words (tray = chat = live banner)

// ── verify r1: THE PRESS-ARM RULE on the chat card (the outbox card's F6, the For-you rows' V1) — reproduced in chrome: a
// press the instant the card appeared under the pointer ran the whole proposal. An
// Approve counts only once it has stayed where it is ARM_MS since it appeared, moved (a scroll of the chat, a resize, a
// row landing above it) or changed its words; an earlier press does nothing and says so. Reject is never gated. ──
function armNow(btn) { btn._armSince = performance.now(); btn._armTop = btn.isConnected ? btn.getBoundingClientRect().top : null; }
function rearmIfMoved(btn) {
  if (!btn.isConnected) return;
  const top = btn.getBoundingClientRect().top;
  if (btn._armTop == null || Math.abs(top - btn._armTop) > 1) btn._armSince = performance.now();
  btn._armTop = top;
}
let armListening = false;
function listenArm() {
  if (armListening || typeof document === 'undefined') return;
  armListening = true;
  let queued = false;
  const pass = () => { queued = false; for (const b of document.querySelectorAll('.chat-browser-proposal-approve')) rearmIfMoved(b); };
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(pass); } };
  document.addEventListener('scroll', soon, { capture: true, passive: true });
  window.addEventListener('resize', soon, { passive: true });
}
/** May THIS press on `btn` decide now? A press within ARM_MS of it appearing / moving / changing does nothing but say so. */
function approveArmed(btn) {
  rearmIfMoved(btn); // a move no scroll event announced (a row landing above it) counts as a move now
  const v = pressVerdict({ since: btn._armSince ?? null, now: performance.now() });
  if (!v.ok) showToast(t('That Approve moved under the pointer just now — read it, then press it again'));
  return v.ok;
}

const i18nKey = (s) => s;
const say = (l, tt) => (l ? tt(l.key, l.params || {}) : '');
/** What an Approve is doing right now, or how the proposal ended — the card's ONE state line (null = nothing to add). */
export function proposalStateText(b, tt = t) {
  const x = b || {};
  const o = x.outcome || {};
  if (x.state === 'open' || x.state === 'unavailable') return null;
  if (x.state === 'over') return tt(i18nKey('Over — its window went on with another conversation before you answered.'));   // row B-8656: a clear, say
  if (x.kind === 'site-reset') return siteResetStateText(x, tt); // lane site-reset: the same card, its own state words
  // lane engine-spi-egress L3: a backend-switch proposal is `unavailable` from birth in this version — these lines are for one
  // decided before the update (its steps' words left with the backend they ran)
  if (x.state === 'approved') return tt(i18nKey('Approved — starting…'));
  if (x.state === 'done') return tt(i18nKey('Done.'));
  if (x.state === 'failed') return tt(i18nKey('Failed while {step}: {error}'), { step: tt(i18nKey('starting')), error: startText(o.error, tt) || tt(i18nKey('no reason was given')) });
  if (x.state === 'rejected') return x.told ? tt(i18nKey('Rejected — the agent was told.')) : tt(i18nKey('Rejected — the agent is told the next time it opens {host}.'), { host: x.site });
  return null;
}
/** lane site-reset: a site-reset proposal's state line (what its Approve is doing, or how it ended). */
function siteResetStateText(x, tt) {
  const o = x.outcome || {};
  const pr = x.progress || {};
  const profile = x.profileLabel || '';
  if (x.state === 'approved') {
    if (pr.step === 'start') return tt(i18nKey('Approved — starting the browser of "{profile}"…'), { profile });
    if (pr.step === 'clear') return tt(i18nKey('Approved — clearing {host}\'s login…'), { host: x.site });
    if (pr.step === 'tell') return tt(i18nKey('Approved — telling the agent…'));
    return tt(i18nKey('Approved — starting…'));
  }
  if (x.state === 'done') {
    const head = tt(i18nKey('Done — {host}\'s login was cleared in "{profile}" ({n} cookies).'), { host: x.site, profile, n: Number(o.cookies) || 0 });
    const told = o.told === 'steered' ? tt(i18nKey('The agent was told in its running turn.')) : o.told === 'stashed' || o.told === 'noticed' ? tt(i18nKey('The agent hears it with your next message.')) : o.told === 'left' ? tt(i18nKey('The conversation that asked is no longer in this window, so no agent was told.')) : tt(i18nKey('The agent could not be told — tell it yourself that the site\'s login was cleared.'));
    return `${head} ${told}`;
  }
  if (x.state === 'failed') {
    const where = o.step === 'start' ? tt(i18nKey('starting the browser')) : o.step === 'clear' ? tt(i18nKey('clearing the site')) : tt(i18nKey('starting'));
    return tt(i18nKey('Failed while {step}: {error}'), { step: where, error: startText(o.error, tt) || tt(i18nKey('no reason was given')) });
  }
  if (x.state === 'rejected') return x.told ? tt(i18nKey('Rejected — the agent was told.')) : tt(i18nKey('Rejected — the agent is told the next time it opens {host}.'), { host: x.site });
  return null;
}
/** The words of a refusal the Approve / Reject route answered (a toast). */
function refusalText(r, tt = t) {
  const code = r && r.code;
  if (code === 'proposal_changed') return tt(i18nKey('That card changed after it was shown — nothing ran; read it again'));
  if (code === 'proposal_state') return tt(i18nKey('That proposal was already decided'));
  if (code === 'proposal_unavailable') return tt(i18nKey('Nothing can be approved here — the card says why'));
  if (code === 'agent_forbidden') return tt(i18nKey('Only you can approve this'));
  return (r && r.error) || tt(i18nKey('server unreachable'));
}
// ── the acts (the house fetch: never throws; a refusal is said) ──
const pressed = new Set(); // proposal ids THIS client approved — a failure of their run is toasted here
export async function approveProposal(b, tt = t) {
  pressed.add(b.id);
  const r = await fetchJson(`/api/browser/proposals/${encodeURIComponent(b.id)}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: b.digest }) });
  if (!r || r.error || !r.ok) { pressed.delete(b.id); showToast(refusalText(r, tt), { type: 'error' }); return false; }
  return true;
}
export async function rejectProposal(b, tt = t) {
  const r = await fetchJson(`/api/browser/proposals/${encodeURIComponent(b.id)}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  if (!r || r.error || !r.ok) { showToast(refusalText(r, tt), { type: 'error' }); return false; }
  return true;
}
/** lane passkey-ui: THE OWNER's answer on a passkey card (`pk-…`) — the approve route with the digest of the card pressed
 *  and the choice (once | always | no | never). → the decided card, or null (the refusal toasted by name). */
export async function answerPasskeyCard(card, choice, tt = t) {
  const r = await fetchJson(`/api/browser/proposals/${encodeURIComponent(card.id)}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shown: card.shown, choice }) });
  if (!r || r.error || !r.ok) { showToast(refusalText(r, tt), { type: 'error' }); return null; }
  return r.proposal || null;
}
/** lane passkey-ui: the card's choice buttons (ONE primary = the first, the rest quiet) into `row`, rebuilt only when the
 *  card's choice set changes; a press posts {shown, choice}; an allowing press obeys the press-arm rule. */
export function patchPasskeyButtons(row, card, { onAnswer = null } = {}) {
  const w = passkeyCardWords(card, t);
  const sig = w && w.open ? card.id + ':' + w.buttons.map((b) => b.choice).join(',') : '';
  if (row.dataset.pkChoices !== sig) {
    row.dataset.pkChoices = sig; row.textContent = '';
    for (const b of (w && w.open ? w.buttons : [])) {
      const cls = (b.primary ? 'chat-browser-proposal-approve' : 'chat-browser-proposal-reject') + ' chat-browser-pk-choice chat-browser-pk-' + b.choice;
      const bt = btn(b.label, () => {
        if ((b.choice === 'once' || b.choice === 'always') && bt.classList.contains('chat-browser-proposal-approve') && !approveArmed(bt)) return;
        for (const x of row.querySelectorAll('button')) x.disabled = true;
        answerPasskeyCard(row._pkCard || card, b.choice).then((done) => { if (!done) for (const x of row.querySelectorAll('button')) x.disabled = false; else if (onAnswer) onAnswer(done); });
      }, cls);
      bt.dataset.choice = b.choice;
      row.appendChild(bt);
      if (b.primary) { listenArm(); armNow(bt); }
    }
  }
  row._pkCard = card;
  row.style.display = sig ? '' : 'none';
  return w;
}
/** lane passkey-ui: a passkey card's patch — the same keyed children as every proposal card, its own words + choices. */
function patchPasskeyCard(el0, b) {
  const card = b.passkey || {};
  const w = passkeyCardWords(card, t) || { title: '', after: '', outcome: '', rp: '' };
  const set = (sel, text) => { const n = el0.querySelector(sel); if (!n) return; const v = text || ''; if (n.textContent !== v) n.textContent = v; n.style.display = v ? '' : 'none'; };
  el0.dataset.state = String(card.state || ''); el0.dataset.passkey = String(card.kind || '');
  set('.chat-browser-proposal-title', t('VibeSpace · {what}', { what: t('A passkey for {rp}', { rp: w.rp }) }));
  set('.chat-browser-proposal-claim', w.title);
  set('.chat-browser-proposal-evidence', w.after);
  set('.chat-browser-proposal-none', '');
  set('.chat-browser-proposal-state', w.outcome);
  const list = el0.querySelector('.chat-browser-proposal-plan'); if (list) list.style.display = 'none';
  const row = el0.querySelector('.chat-browser-proposal-actions:not(.chat-browser-pk-actions)'); if (row) row.style.display = 'none';
  const pk = el0.querySelector('.chat-browser-pk-actions'); if (pk) patchPasskeyButtons(pk, card);
}
/** The broadcast a run's change sends (`browser-proposal-updated`): a FAILED run this client started is toasted by
 *  name (the card says it too). Installed once per app. */
let listening = false;
export function listenProposalUpdates(app) {
  if (listening || !app || !app.ws || typeof app.ws.onGlobal !== 'function') return;
  listening = true;
  app.ws.onGlobal((m) => {
    if (!m || m.type !== 'browser-proposal-updated' || !pressed.has(m.id)) return;
    if (m.state === 'failed' && m.left) pressed.delete(m.id);   // (row B-8656: its conversation was left meanwhile, and every page is told by a notice of the hub)
    else if (m.state === 'failed') { pressed.delete(m.id); const why = startText(m.outcome && m.outcome.error, t) || t('no reason was given'); showToast(String(m.id).startsWith('sr-') ? t('Clearing the site\'s login failed: {error}', { error: why }) : t('The proposal failed: {error}', { error: why }), { type: 'error' }); } // lane site-reset: its own words
    else if (m.state === 'done') pressed.delete(m.id);
  });
}

/** The card for a system message whose content[0] is the block. */
export function renderProposalCard(msg, { app = null } = {}) {
  listenProposalUpdates(app);
  const el0 = document.createElement('div');
  el0.className = 'chat-msg chat-msg-system chat-vs-notice chat-browser-proposal';
  el0._rawMsg = msg;
  el0._app = app; // lane ui-needs-a-button: the none line's doors open the app's dialogs
  const b = msg.content[0];
  el0.dataset.proposal = String(b.id || '');
  const head = el('div', 'chat-vs-notice-head');
  const ic = document.createElement('span'); ic.className = 'chat-browser-proposal-ic'; ic.innerHTML = UI_ICONS.browserLive || UI_ICONS.info || ''; ic.setAttribute('aria-hidden', 'true');
  head.appendChild(ic);
  head.appendChild(el('span', 'chat-vs-notice-title chat-browser-proposal-title', ''));
  el0.appendChild(head);
  el0.appendChild(el('div', 'chat-browser-proposal-claim', ''));
  el0.appendChild(el('div', 'chat-browser-proposal-evidence chat-status-dim', ''));
  const list = document.createElement('ul'); list.className = 'chat-browser-proposal-plan';
  el0.appendChild(list);
  el0.appendChild(el('div', 'chat-browser-proposal-none', ''));
  el0.appendChild(el('div', 'chat-browser-proposal-state', ''));
  const row = el('div', 'chat-browser-proposal-actions');
  const approve = btn(t('Approve'), () => { const cur = el0._rawMsg && el0._rawMsg.content && el0._rawMsg.content[0]; if (!cur) return; if (!approveArmed(approve)) return; approve.disabled = true; reject.disabled = true; approveProposal(cur).then((ok) => { if (!ok) { approve.disabled = false; reject.disabled = false; } }); }, 'mounts-btn-primary chat-browser-proposal-approve');
  const reject = btn(t('Reject'), () => { const cur = el0._rawMsg && el0._rawMsg.content && el0._rawMsg.content[0]; if (!cur) return; approve.disabled = true; reject.disabled = true; rejectProposal(cur).then((ok) => { if (!ok) { approve.disabled = false; reject.disabled = false; } }); }, 'chat-browser-proposal-reject');
  row.appendChild(approve); row.appendChild(reject);
  el0.appendChild(row);
  if (b.kind === 'passkey') el0.appendChild(el('div', 'chat-browser-proposal-actions chat-browser-pk-actions')); // lane passkey-ui: the card's own choices
  patchProposalCard(el0, msg);
  listenArm();
  armNow(approve); // it just APPEARED: armed ARM_MS from now; its first position is read once it is laid out
  requestAnimationFrame(() => { if (approve.isConnected) approve._armTop = approve.getBoundingClientRect().top; });
  return el0;
}
/** THE PATCH (every change of the proposal): the same element, its keyed children's text and the buttons' presence. */
export function patchProposalCard(el0, msg) {
  if (!el0 || !msg || !msg.content || !msg.content[0]) return;
  el0._rawMsg = msg;
  const b = msg.content[0];
  if (b.kind === 'passkey') return patchPasskeyCard(el0, b); // lane passkey-ui
  const set = (sel, text) => { const n = el0.querySelector(sel); if (!n) return; const v = text || ''; if (n.textContent !== v) n.textContent = v; n.style.display = v ? '' : 'none'; };
  const L = SW.proposalLines(b);
  el0.dataset.state = String(b.state || '');
  set('.chat-browser-proposal-title', t('VibeSpace · {what}', { what: b.kind === 'site-reset' ? t('The agent proposes clearing a site\'s stored login') : t('The agent says a site refused its browser') })); // lane site-reset: + its kind (lane engine-spi-egress L3: a backend-switch proposal is always the refusal's card)
  set('.chat-browser-proposal-claim', say(L.claim, t));
  set('.chat-browser-proposal-evidence', b.evidence ? t('What it saw: {evidence}', { evidence: b.evidence }) : '');
  // the plan list, keyed by line index — rewritten only where a line's words changed
  const list = el0.querySelector('.chat-browser-proposal-plan');
  if (list) {
    const words = L.plan.map((l) => say(l, t));
    while (list.children.length > words.length) list.lastChild.remove();
    words.forEach((w, i) => { let li = list.children[i]; if (!li) { li = document.createElement('li'); list.appendChild(li); } if (li.textContent !== w) li.textContent = w; });
    list.style.display = words.length ? '' : 'none';
  }
  set('.chat-browser-proposal-none', L.none ? say(L.none, t) : '');
  // lane ui-needs-a-button (browser-profiles-19): the ways the line names are buttons on it (never «⚙ → Plugins → …»)
  const app = el0._app || null, doorsWant = (L.none && Array.isArray(L.none.doors) ? L.none.doors : []).join(',');
  let nd = el0.querySelector('.chat-browser-proposal-none-doors');
  if (!nd) { nd = el('div', 'chat-browser-proposal-none-doors need-doors'); const none = el0.querySelector('.chat-browser-proposal-none'); if (none) none.after(nd); }
  if (nd.dataset.doors !== doorsWant) {
    nd.dataset.doors = doorsWant;
    const DOORS = {
      'browser-plugin': app && typeof app._pluginInstallDialog === 'function' ? { label: t('Install a browser plugin…'), kind: 'secondary', door: 'browser-plugin', run: () => app._pluginInstallDialog(() => { }) } : null,
      'agent-browser': app && typeof app.openBrowserProfiles === 'function' ? { label: t('Agent browser…'), kind: 'secondary', door: 'agent-browser', run: () => app.openBrowserProfiles() } : null,
    };
    nd.replaceChildren(...(doorsWant ? doorsWant.split(',') : []).map((k) => DOORS[k]).filter(Boolean).map((d) => needDoorButton(d)));
  }
  nd.style.display = nd.childNodes.length ? '' : 'none';
  set('.chat-browser-proposal-state', proposalStateText(b, t));
  const st = el0.querySelector('.chat-browser-proposal-state');
  if (st) st.dataset.state = String(b.state || '');
  // ONE primary (Approve) + a quiet Reject — shown only while they work; "Approve again" after a failed run
  const decidable = SW.mayDecide(b);   // (not where its conversation was left meanwhile, row B-8656)
  const row = el0.querySelector('.chat-browser-proposal-actions');
  if (row) row.style.display = decidable ? '' : 'none';
  const ap = el0.querySelector('.chat-browser-proposal-approve');
  const rj = el0.querySelector('.chat-browser-proposal-reject');
  if (ap) {
    const label = b.state === 'failed' ? t('Approve again') : t('Approve');
    const shownNow = decidable && (ap.disabled || ap.textContent !== label); // it (re)appears or changes its words ⇒ armed afresh
    if (ap.textContent !== label) ap.textContent = label;
    ap.disabled = !decidable; ap.title = t('Runs exactly what this card says');
    if (shownNow) armNow(ap);
  }
  if (rj) rj.disabled = !decidable;
}
