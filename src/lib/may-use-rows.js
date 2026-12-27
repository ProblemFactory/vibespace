// THE «WHAT IT MAY USE» ROWS — the New Session form's right column and Session Properties' «What it may use» section draw
// with THESE renderers (unit what-it-may-use, 主开发 2026-11-17: «reuse its row renderer and its account model, do not build a
// twin»). Lifted unchanged out of new-session-form.js _nsPaintRight (its `prov` / `acc` closures and its account rows): the
// same classes, the same CSS, the same words; the form's output stays byte for byte (test-new-session-form pins it).
//   doorBtn(door, label, extra)  — a row's door (a link button with data-door)
//   provRow(r)                   — one resource as the desktop's card row
//   accLine(r, open)             — one resource as the phone's accordion line (its body under it)
//   grantedAccountHtml(r, {groupNameOf, exceptName, quoted}) — a channel account a Task Group (or everyone) grants: ticked and
//                                  locked, «through …», its 「除了」, the door to the Channels window
//   tickAccountHtml(r, {ticked, words: [on, off]}) — a channel account the person ticks (the form: at create; Properties: now)
//   keyRowHtml(r, {ticked, words, groupNameOf, exceptName, quoted, busy}) — an automation key (r5746 unit two): reached ⇒ ticked
//                                  and locked with its source and its 「除了」; else the person's tick (the form: at create; Properties: now)
//   pressHold(box, {onEnd, signal}) — the rows are not drawn anew under a person's press (both surfaces)
import { escHtml } from './utils.js';
import { t } from './i18n.js';
import { SCOPES } from '../automation-keys.js'; // PURE: the closed table of verbs — a key's verbs in their own words

/** A PRESS IN THE ROWS IS NOT LOST TO A REDRAW (row B-604a). Both surfaces draw their rows anew, whole: a box that goes between a person's press and
 *  its release takes the click with it, so the tick never comes and nothing says so (the app launcher's Running rows met the same). `wait(draw)`
 *  answers true while a press stands in `box` and keeps the newest `draw`: it runs a moment after the release (a touch's click comes in an event of
 *  its own behind it), unless `wait` was asked since with no press (the asker draws it all then) or a new press stands by then. A press ends at its
 *  release anywhere; where a list that opened, or a menu, kept the release for itself, at a click or a change in the rows or at a move with no
 *  button down. The focus it moves does not end it. `drop()` forgets both (a form opened anew); `document` and `later` are a test's to hand in. */
export function pressHold(box, { onEnd = null, signal, document = globalThis.document, later = setTimeout } = {}) {
  let down = false, owed = null, nth = 0;
  const end = () => {
    if (!down) return;
    down = false;
    const mine = ++nth;
    if (owed) later(() => { if (mine !== nth || down || !owed || signal?.aborted) return; const draw = owed; owed = null; draw(); }, 150);
    if (onEnd) onEnd();
  };
  const how = { capture: true, signal };
  box.addEventListener('pointerdown', (e) => { if (!e.button) down = true; }, how);
  box.addEventListener('click', end, how);
  box.addEventListener('change', end, how);
  document.addEventListener('pointerup', end, how);
  document.addEventListener('pointercancel', end, how);
  document.addEventListener('pointermove', (e) => { if (down && !e.buttons) end(); }, how);
  return { held: () => down, wait: (draw) => { owed = down ? draw : null; return down; }, drop: () => { down = false; owed = null; nth++; } };
}

export const doorBtn = (door, label, extra = '') => `<button type="button" class="ns-link" data-door="${door}" ${extra}>${escHtml(label)} ›</button>`;
// one resource = { key, cls, icon, name, what, end (the desktop's door / mark), sub (its rows), sum + badge (the phone's line), body (the phone's rows) }
export const provRow = (r) => `<div class="ns-prov${r.cls ? ' ' + r.cls : ''}" ${r.data || ''}><span class="ns-pv-tick">${r.icon}</span><span class="ns-pv-name">${escHtml(r.name)}</span><span class="ns-pv-what">${escHtml(r.what || '')}</span><span class="ns-pv-end">${r.end || ''}</span>${r.sub ? `<div class="ns-pv-sub">${r.sub}</div>` : ''}</div>`;
export const accLine = (r, open) => `<div class="ns-res${open ? ' open' : ''}${r.cls ? ' ' + r.cls : ''}" ${r.data || ''}><button type="button" class="ns-res-h" data-res-tog="${r.key}" aria-expanded="${open}"><span class="ns-res-ic">${r.icon}</span><span class="ns-res-t"><b>${escHtml(r.name)}</b><small>${escHtml(r.sum || '')}</small></span>${r.badge || '<span></span>'}<span class="ns-res-chev" aria-hidden="true">›</span></button><div class="ns-res-body">${r.body != null ? r.body : r.sub || ''}</div></div>`;
/** What leaves the conversation out, in words (`p` = the exception that did; none = its own). Row B-96a4: an ARCHIVED Task Group gives
 *  nothing and still leaves out, so it says why and where it is lifted (`archivedName(id)` → its title, null for any other). */
export function leftOutWords(p, { exceptName, archivedName = null }) {
  const gone = p && p.kind === 'group' && typeof archivedName === 'function' ? archivedName(p.id) : null;
  if (gone) return t('left out through the archived Task Group “{name}”: an archived group gives nothing and still leaves out its conversations and those of the groups under it. Take it out of this grant’s Except list to let them in; the group stands at the end of the Task Groups list, marked archived.', { name: gone });
  return t('left out — Except: {name}', { name: p ? exceptName(p) : t('this conversation') });
}
export const authWords = (a) => (a === 'send' ? t('can send') : t('draft only'));
const kindChip = (r) => `<span class="ns-chan-k">${escHtml(r.vendor || r.kind)}</span>`;
export function grantedAccountHtml(r, { groupNameOf, exceptName, quoted }) {
  const via = r.everyone ? t('All agents · {authority}', { authority: authWords(r.authority) }) : t('Through Task Group {names} · {authority}', { names: quoted(r.groups.map(groupNameOf)), authority: authWords(r.authority) });
  const exc = r.except.map((p) => `<span class="ns-exc">${escHtml(t('Except: '))}<b>${escHtml(exceptName(p))}</b></span>`).join('');
  return `<div class="ns-acc granted" data-acc-row="${escHtml(r.id)}"><input type="checkbox" checked disabled aria-label="${escHtml(t('“{name}” comes through its Task Group', { name: r.label }))}"><span class="ns-acc-n">${kindChip(r)}${escHtml(r.label)}</span><span class="ns-pv-via">${escHtml(via)}${exc}</span><span class="ns-acc-end">${doorBtn('chan', t('Except…'), `data-acc="${escHtml(r.id)}" title="${escHtml(t('Who is left out is set where the account is shared — the Channels window'))}"`)}</span></div>`;
}
/** row B-5418: by its place in a team: as whoever leads it, or by what another one of it shares */
export const teamWayWords = (w) => (w && w.by === 'member' ? t('Shared by “{name}” of its team', { name: w.name }) : t('As the lead of its team'));
export function teamAccountHtml(r) {
  const src = teamWayWords(r.team);
  return `<div class="ns-acc granted" data-acc-row="${escHtml(r.id)}"><input type="checkbox" checked disabled aria-label="${escHtml(t('“{name}” comes through {source}', { name: r.label, source: src }))}"><span class="ns-acc-n">${kindChip(r)}${escHtml(r.label)}</span><span class="ns-pv-via">${escHtml(src)} · ${escHtml(authWords(r.authority))}</span></div>`;
}
export function tickAccountHtml(r, { ticked, words }) {
  return `<label class="ns-acc${ticked ? ' on' : ''}" data-acc-row="${escHtml(r.id)}"><input type="checkbox" data-acc="${escHtml(r.id)}" ${ticked ? 'checked' : ''} aria-label="${escHtml(t('Let this conversation see “{name}”', { name: r.label }))}"><span class="ns-acc-n">${kindChip(r)}${escHtml(r.label)}</span><span class="ns-pv-via${ticked ? ' ok' : ' dim'}">${escHtml(ticked ? words[0] : words[1])}</span></label>`;
}
// r5746 unit two — AN AUTOMATION KEY AS A TICK: its name and its verbs (the key's own scope words); never a value. `r` = keyRows'
// row (src/lib/new-session-model.js) — reached (a picked Task Group, its parent, or All agents grants it): ticked and locked with its
// source and that grant's 「除了」, no second grant; `left`: a grant's 「除了」 leaves this conversation out — said, the tick still
// offered. `busy`: a write is out (Properties).
const verbWord = (verb) => { const s = SCOPES.find((x) => x.verb === verb); return s ? t(s.label) : verb; };
export function keyRowHtml(r, { ticked = false, words = ['', ''], groupNameOf = (id) => id, exceptName = () => '', archivedName = null, quoted = (n) => n.join(', '), busy = false } = {}) {
  const id = escHtml(r.id);
  const verbs = (r.scopes || []).map(verbWord).join(' · ');
  const what = verbs ? `<span class="ns-pv-via dim ns-key-verbs">${escHtml(verbs)}</span>` : '';
  const name = `<span class="ns-acc-n">${escHtml(r.name)}</span>`;
  if (r.unknown) return `<div class="ns-acc ns-key" data-key-row="${id}"><span></span>${name}<span class="ns-pv-via dim">${escHtml(t('unknown — its Task Groups could not be read'))}</span>${what}</div>`;   // fail closed: no tick
  if (r.waits) return `<div class="ns-acc ns-key" data-key-row="${id}" data-key-waits="1"><span></span>${name}<span class="ns-pv-via dim">${escHtml(t('not until this copy’s own conversation is known'))}</span>${what}</div>`;   // row B-f7b2
  if (r.reached && r.via) {
    const src = r.via.kind === 'team' ? teamWayWords(r.via.team) : r.via.kind === 'everyone' ? t('All agents') : r.via.inherited ? t('Through its parent group {names}', { names: quoted([groupNameOf(r.via.id)]) }) : t('Through Task Group {names}', { names: quoted([groupNameOf(r.via.id)]) });
    const exc = (r.except || []).map((p) => `<span class="ns-exc">${escHtml(t('Except: '))}<b>${escHtml(exceptName(p))}</b></span>`).join('');
    return `<div class="ns-acc granted ns-key" data-key-row="${id}"><input type="checkbox" checked disabled aria-label="${escHtml(t('“{name}” comes through {source}', { name: r.name, source: src }))}">${name}<span class="ns-pv-via">${escHtml(src)}${exc}</span>${what}</div>`;
  }
  const left = r.left ? `<span class="ns-pv-via dim ns-key-left">${escHtml(leftOutWords(r.left, { exceptName, archivedName }))}</span>` : '';
  // r5943 (1): a grant that leaves a GROUP out may leave this conversation out by a group it joins by its folder (the page cannot
  // judge that) — said beside the tick, never drawn as given
  const maybeSrc = r.maybe ? (r.maybe.kind === 'everyone' ? t('all agents') : t('Task Group {names}', { names: quoted([groupNameOf(r.maybe.id)]) })) : '';
  const maybe = r.maybe ? `<span class="ns-pv-via dim ns-key-left" data-key-maybe="1">${escHtml(t('Given to {source} except some groups, which this conversation may join by its folder — tick to give it to this conversation itself', { source: maybeSrc }))}</span>` : '';
  return `<label class="ns-acc ns-key${ticked ? ' on' : ''}" data-key-row="${id}"><input type="checkbox" data-key-tick="${id}" ${ticked ? 'checked' : ''}${busy ? ' disabled' : ''} aria-label="${escHtml(t('Give this conversation the automation key “{name}”', { name: r.name }))}">${name}<span class="ns-pv-via${ticked ? ' ok' : ' dim'}">${escHtml(ticked ? words[0] : words[1])}</span>${what}${left}${maybe}</label>`;
}
