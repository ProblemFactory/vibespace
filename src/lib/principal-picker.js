// THE PRINCIPAL PICKER (2026-09-27, lane channel-polish — the owner: "如果
// session 特别多的话，你现在的那个选择 session/group 的 dropdown 交互会很不
// 友好"). ONE control for every place a person picks an agent session or a
// Task Group: Grant access… / Notify… / Reach & policy (channel-filter-editor,
// channel-reach-editor), New group / Invite… (channel-group-dialogs), a
// desktop-app window's Share with agents / Ask an agent (window-share). The
// arithmetic is PURE (src/lib/principal-picker-model.js); this is its DOM:
//
//  · a SEARCH BOX that filters as you type (name, folder, Task Group,
//    backend, id prefix — accent / case-insensitive, CJK by substring), a
//    LIST under it: "Recent" (this device's last picks), "Task Groups", then
//    the sessions under their Task Group, then "Other"; a session row =
//    backend icon · name · folder tail · live dot · its Task Group chip;
//  · MULTI (chips above the box, each with ✕) or SINGLE (one chip);
//    `compact` = a single pick behind a trigger button (the box + list in a
//    popover), for a row inside a form;
//  · keyboard: ↑ / ↓ / Enter — Enter picks the highlighted row, else the first
//    row ONLY while it is the one the person's own act put there (a roster
//    patch that moved another row to the top disarms it — verify round 3; a
//    refused Enter then HIGHLIGHTS the first row instead of doing nothing, so
//    the next Enter's pick is on the screen first — verify round 4; a HELD
//    Enter's repeats pick nothing — verify round 5);
//    Esc clears the query first (then the dialog's own Esc); Backspace on an
//    empty box removes the last chip;
//  · KEYED rows patched in place — a roster re-read (`active-sessions` /
//    `tasks-updated`) never re-creates the box or a row the person is on, and
//    touches only the nodes that MOVED (a detached row loses the click in
//    flight on it — verify round 4);
//  · every name is peer-controlled text ⇒ textContent only;
//  · ALL AGENTS (lane everyone-principal, 2026-10-02): `everyone: {key, name?, hint?}` puts THE row "All agents —
//    every conversation, now and later" FIRST (above Recent, its own section, a search never hides it, its chip first,
//    never a recent pick, never Enter's first-row fallback — a click, or ↑ / ↓ then Enter; the first ↓ lands on the
//    first named row); `everyone: 'roster'` = the caller's rows carry a row of kind `everyone` themselves (Notify…:
//    only while All holds access; window share: checked from the record), drawn the same way. Every permission
//    surface passes it (scripts/test-everyone-principal.mjs is the census) — the caller maps the row to its own
//    model's spelling.
//  · «除了» (lane grants-unify, 2026-10-23 — the owner's two concepts, 「给谁」 and 「除了」): `except: {selected, extra?}`
//    on a MULTI picker folds ONE more row under the chips once a Task Group or All agents is picked — «除了（可选）» —
//    opening the SAME searchable list over the members to leave out (PURE `exceptCandidates`: a picked group's live
//    members, under All every conversation); the chosen ones are chips «除了：Name ×»; a member picked ITSELF is greyed
//    «有自己的授权» (its own grant counts). `api.except({held})` = what a save writes (PURE `exceptSaved`: while no group /
//    All is picked, the stored exceptions `held` VERBATIM — lane held-except-doors: a dialog never drops an exception it did
//    not SHOW as removed; every caller passes `held`, scripts/test-grants-store.mjs ⑧ is the census); the caller maps picks +
//    exceptions to the grant model's row with `pickToRow` (and draws a stored row with `rowToPick`), says each one the Save
//    takes away (PURE `exceptRemoved`) and names it on the wire (`removeExcept`). Every door that draws this picker gets
//    the row by passing `except`. A chip names its member by the roster's row (lane held-except-doors (e): a conversation
//    left out that is not in the picked Task Group was a raw key «除了：agent:e842a0f6-…»). r2 (主开发's acceptance, BLOCKER):
//    what a door KEEPS while no Task Group / All agents is picked is DRAWN — «Kept from an earlier grant — left out: Cee ✕»
//    (`.pp-kept`, its own classes) — and its ✕ takes one away: `api.except({held})` leaves it out, so the door SAYS it and
//    NAMES it (`exceptRemoved`); a row the owner cannot see is never a Save the writer has to refuse. r3: a door whose model
//    has no except-only row (the automation key: an exception lives on its Task Group grant, and an un-picked group's grant
//    is deleted with it) passes `except.kept: false` — no kept line there (it would say «they stay» over a delete); that door
//    answers `held: []` and SAYS each one its Save takes away.
import { t } from './i18n.js';
import { createPopover } from './utils.js';
import { icon, el, avatar } from './channel-chrome.js';
import { createBackendIcon } from './agent-meta.js';
import * as PM from './principal-picker-model.js';
import { enterSubmits } from './chat-enter-keys.js';
import { metaChanged } from '../task-delta.js'; // PURE (lane task-group-fanout): a roster move, not an Activity line

const RECENT_KEY = 'vibespace.principalPicker.recent';
let seq = 0;

/** This device's recent picks (identities `agent:<id>` / `group:<id>`, newest first). */
export function readRecent() {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}
function remember(row) {
  if (PM.isEveryone(row)) return;   // All agents is always first — it never takes a recent slot
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(PM.pushRecent(readRecent(), PM.identityOf(row)))); } catch {}
}

/**
 * The live roster as picker rows: every live agent session with a
 * conversation id (the agent principal's id) and every Task Group, each
 * session carrying its Task Groups (the sidebar's own membership rule).
 * `key` = `agent:<cid>` / `group:<id>` — callers map their own values.
 * Row B-f7b2: A COPY OF A CONVERSATION THAT WAITS FOR ITS OWN (`early.fork`) shows its source's id: it is no row to pick, as no
 * conversation without an id is — who picks the copy would give the right to its source, and what is written under its page's name
 * ends with that window. `stored` = the principal keys the caller's list names already: one named there by its page (`webui:<id>`)
 * is a row under that name, so its line says who it is.
 */
export function rosterFromApp(app, { agents = true, groups = true, stored = [] } = {}) {
  const sb = (app && app.sidebar) || {};
  const tasks = (sb._tasks || []).filter((g) => g && g.id && !g.archived);
  const title = (g) => g.title || g.name || g.id;
  const out = [];
  if (groups) for (const g of tasks) out.push({ key: `group:${g.id}`, kind: 'group', id: g.id, name: title(g), groupIds: [], groupNames: [] });
  if (agents) for (const s of sb._webuiSessions || []) {
    if (!s) continue;
    const own = s.early?.fork ? null : s.backendSessionId || s.claudeSessionId || null, cid = own || `webui:${s.id}`;
    if (!own && !stored.includes(cid)) continue;
    let tgs = [];
    try { tgs = typeof sb._getSessionTaskGroups === 'function' ? sb._getSessionTaskGroups(s) || [] : []; } catch { tgs = []; }
    out.push({ key: `agent:${cid}`, kind: 'agent', id: cid, name: s.name || String(cid).slice(0, 8), folder: PM.folderTail(s.cwd), backend: s.backend || 'claude', live: true, groupIds: tgs.map((g) => g.id), groupNames: tgs.map(title), webuiId: s.id });
  }
  return out;
}

/**
 * Build a picker. `items` = rows, or a function returning them (re-read on
 * the roster's broadcasts when `app` is given). Returns
 * `{el, selected(), setSelected(keys), refresh(), focus(), close()}`.
 */
// the chain's cure (B1): the words of what a group entry admits (PM.entryReach) — the switch's face where a door offers it
const reachWords = (reach) => (reach === 'always' ? t('and its child groups, always') : reach === 'children' ? t('and its child groups') : t('this group only'));
export function principalPicker({ items = [], app = null, multi = false, compact = false, selected = [], placeholder = '', label = '', emptyText = '', autofocus = false, onChange = null, cls = '', everyone = null, except = null, chipPrefix = '', locked = null, only = null, exceptChips = false } = {}) {
  const id = `pp-${++seq}`;
  const raw = typeof items === 'function' ? items : () => items;
  // THE ALL-AGENTS ROW (the caller's key and words; the device's words by default) — first, unless the roster
  // already carries an `everyone` row of its own (`everyone: 'roster'`)
  const allRow = everyone && typeof everyone === 'object' ? PM.everyoneRow({ key: everyone.key || 'everyone:*', name: everyone.name || t('All agents'), hint: everyone.hint != null ? everyone.hint : t('every conversation, now and later') }) : null;
  const source = () => { const r = raw() || []; return allRow && !r.some((x) => x && PM.isEveryone(x)) ? [allRow, ...r] : r; };
  let rows = source() || [];
  let sel = (selected || []).map(String);
  // LOCKED (the owner 2026-11-17): what a wider grant already admits — drawn granted, never this picker's to change
  const lockedNow = () => PM.lockedMap(typeof locked === 'function' ? locked() : locked);
  let query = '';
  let active = null;
  // the recent picks as they were when the list OPENED — a pick made now is remembered for the next time,
  // it never moves a row under the person's pointer while they pick
  let recentAtOpen = readRecent();
  const root = el('div', 'pp' + (multi ? ' pp-multi' : ' pp-single') + (compact ? ' pp-compact' : '') + (cls ? ' ' + cls : ''));
  root.dataset.principalPicker = multi ? 'multi' : 'single';
  const chips = el('div', 'pp-chips');
  const box = document.createElement('input');
  box.type = 'search'; box.className = 'pp-input'; box.spellcheck = false; box.autocomplete = 'off';
  box.placeholder = placeholder || t('Search sessions and groups…');
  box.setAttribute('role', 'combobox'); box.setAttribute('aria-autocomplete', 'list'); box.setAttribute('aria-expanded', 'true');
  box.setAttribute('aria-controls', `${id}-list`); box.setAttribute('aria-label', label || box.placeholder);
  const list = el('div', 'pp-list');
  list.id = `${id}-list`; list.setAttribute('role', 'listbox');
  if (multi) list.setAttribute('aria-multiselectable', 'true');
  const nodes = new Map();   // key → row node (KEYED: patched in place)
  const heads = new Map();   // section key → head node
  let trigger = null, pop = null;

  const byKey = () => new Map(rows.map((r) => [String(r.key), r]));
  /** Every row this picker has SEEN, by key — a picked session that died keeps its name on the chip and the
   *  dialog's row (it read as the raw `agent:<id>` key before, verify round 3). */
  const known = new Map();
  const noteRows = () => { for (const r of rows) if (r && r.key != null) known.set(String(r.key), r); };
  noteRows();
  const nameOf = (k) => { const r = byKey().get(k) || known.get(k); return r ? r.name : k; };
  const fire = (picked) => { if (onChange) { try { onChange(sel.slice(), picked || null); } catch (e) { console.warn('[principal-picker] onChange', e); } } };

  const everyoneKeys = () => rows.filter((r) => PM.isEveryone(r)).map((r) => String(r.key));
  const glyphOf = (r) => (PM.isEveryone(r) ? 'everyone' : r.kind === 'group' ? 'users' : null);
  // lane lg-group-parents U5b: «仅本组» on a picked Task Group (the owner's rule ②) — a door that offers it passes `only` =
  // {keys: the stored «仅本组» group keys}; its group chips then carry the switch (off = the group AND its child groups)
  const onlyOffered = !!(only && typeof only === 'object');
  const onlySet = new Set(onlyOffered && Array.isArray(only.keys) ? only.keys.map(String) : []);
  function chipOf(r) {
    const c = el('span', 'pp-chip' + (PM.isEveryone(r) ? ' pp-chip-everyone' : ''));
    c.dataset.key = String(r.key);
    if (chipPrefix) c.appendChild(el('span', 'pp-chip-prefix', chipPrefix));   // lane grants-unify: «除了：» on an exception chip
    c.appendChild(avatar({ name: r.name, key: PM.identityOf(r), glyph: glyphOf(r) }, 18, 'pp-chip-av'));
    c.appendChild(el('span', 'pp-chip-name', r.name));
    // the chain's cure (B1): a Task Group chip SAYS what the entry admits, as the grant model judges it (an exception chip: always)
    const reach = PM.entryReach(r, { except: exceptChips, only: onlyOffered && onlySet.has(String(r.key)) });
    if (onlyOffered && r.kind === 'group' && !exceptChips) {
      const k = String(r.key), on = onlySet.has(k);
      const o = document.createElement('button');
      o.type = 'button'; o.className = 'pp-chip-only' + (on ? ' on' : '');
      o.textContent = reachWords(reach);
      o.title = on ? t('Only conversations in this group itself — its child groups are not included (press to include them)') : t('This group and every child group under it (press for this group only)');
      // the U5b read, 7: ONE accessible name whatever the face («this group only», pressed or not) — and the focus follows the
      // redrawn chip's switch (a press never drops it to the page)
      o.setAttribute('aria-label', t('this group only')); o.setAttribute('aria-pressed', on ? 'true' : 'false');
      o.onclick = (ev) => { ev.stopPropagation(); if (onlySet.has(k)) onlySet.delete(k); else onlySet.add(k); chipNodes.delete(k); drawChips(); fire(null); const n = chipNodes.get(k); const b = n && n.querySelector('.pp-chip-only'); if (b) { try { b.focus({ preventScroll: true }); } catch { } } };
      c.appendChild(o);
    } else if (reach) c.appendChild(el('span', 'pp-chip-reach', reachWords(reach)));
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'pp-chip-x';
    x.title = t('Remove {name}', { name: r.name }); x.setAttribute('aria-label', x.title);
    x.appendChild(icon('close', 10));
    x.onclick = (ev) => { ev.stopPropagation(); unpick(String(r.key)); box.focus(); };
    c.appendChild(x);
    return c;
  }
  /** MOVE ONLY WHAT MOVED (verify round 4, 2026-09-27): `replaceChildren` detached EVERY row on every roster broadcast
   *  (`active-sessions` = every turn-state change, every second on a busy fleet), and Chrome drops a click whose
   *  mousedown node was detached — a trusted click across a broadcast that changed NOTHING was lost (reproduced 2/2).
   *  Nodes already at their place are never touched; only a node that moved, appeared or vanished is. */
  function reconcile(parent, out) {
    const kids = parent.childNodes;
    for (let i = 0; i < out.length; i++) if (kids[i] !== out[i]) parent.insertBefore(out[i], kids[i] || null);
    while (kids.length > out.length) parent.removeChild(kids[kids.length - 1]);
  }
  const chipNodes = new Map();   // key → chip node (KEYED, like the rows: a press on a chip's ✕ survives a patch)
  const lockedChips = new Map();   // key → its locked chip (no ✕: a wider grant holds it; its why and its door)
  function lockedChipOf(r, lk) {
    const c = el('span', 'pp-chip pp-chip-locked' + (PM.isEveryone(r) ? ' pp-chip-everyone' : ''));
    c.dataset.key = String(r.key); c.dataset.locked = 'true';
    c.appendChild(avatar({ name: r.name, key: PM.identityOf(r), glyph: glyphOf(r) }, 18, 'pp-chip-av'));
    c.appendChild(el('span', 'pp-chip-name', r.name));
    if (lk.why) c.appendChild(el('span', 'pp-chip-why', lk.why));
    if (lk.door) { const d = document.createElement('button'); d.type = 'button'; d.className = 'pp-chip-door'; d.textContent = lk.door.label; d.onclick = (ev) => { ev.stopPropagation(); try { lk.door.run(); } catch { /* the door's own */ } }; c.appendChild(d); }
    return c;
  }
  function drawChips() {
    const m = byKey();
    const out = [];
    const lk = lockedNow();
    for (const [k, l] of lk) {   // what a wider grant admits — first, granted, no ✕
      const r = m.get(k) || known.get(k) || { key: k, kind: k.startsWith('group:') ? 'group' : 'agent', name: k };
      const sig = JSON.stringify([r.name, l.why, l.door && l.door.label]);
      let c = lockedChips.get(k);
      if (!c || c.dataset.sig !== sig) { c = lockedChipOf(r, l); c.dataset.sig = sig; lockedChips.set(k, c); }
      out.push(c);
    }
    for (const k of [...lockedChips.keys()]) if (!lk.has(k)) lockedChips.delete(k);
    for (const k of PM.chipOrder(sel, everyoneKeys())) {   // the All-agents chip first
      if (lk.has(k)) continue;   // held by a wider grant too: its locked chip says so
      const r = m.get(k) || known.get(k) || { key: k, kind: k.startsWith('group:') ? 'group' : 'agent', name: k };
      let c = chipNodes.get(k);
      if (!c || c.dataset.name !== r.name) { c = chipOf(r); c.dataset.name = r.name; chipNodes.set(k, c); }   // (a «仅本组» press drops the cached chip)
      out.push(c);
    }
    for (const k of [...chipNodes.keys()]) if (!sel.includes(k)) chipNodes.delete(k);
    reconcile(chips, out);
    chips.style.display = out.length ? '' : 'none';
    if (trigger) {
      trigger.textContent = '';
      const r = m.get(sel[0]) || known.get(sel[0]);   // a pick that has left the list keeps its name, as on a chip
      trigger.appendChild(el('span', 'pp-trigger-name', r ? r.name : (placeholder || t('Search sessions and groups…'))));
      trigger.classList.toggle('pp-trigger-empty', !r);
      trigger.appendChild(icon('chevronDown', 10));
    }
  }
  function rowNode(r) {
    let n = nodes.get(String(r.key));
    if (!n) {
      n = el('div', 'pp-row');
      n.dataset.key = String(r.key);
      n.id = `${id}-o-${nodes.size}`;
      n.setAttribute('role', 'option');
      n.addEventListener('mousedown', (ev) => ev.preventDefault());   // the box keeps the focus
      n.addEventListener('click', () => { const cur = byKey().get(n.dataset.key); if (cur && !cur.disabled) pick(cur); });
      nodes.set(String(r.key), n);
    }
    // PATCH in place: the parts are rebuilt only when what they say changed
    const sig = JSON.stringify([r.kind, r.name, r.folder, r.backend, r.live, r.groupNames, r.hint, r.disabled]);
    if (n.dataset.sig !== sig) {
      n.dataset.sig = sig;
      n.textContent = '';
      n.appendChild(el('span', 'pp-check'));
      n.classList.toggle('pp-row-everyone', PM.isEveryone(r));
      if (r.kind === 'group' || PM.isEveryone(r)) n.appendChild(avatar({ name: r.name, key: PM.identityOf(r), glyph: glyphOf(r) }, 20, 'pp-av'));
      else { const bi = createBackendIcon(r.backend || 'claude', { className: 'pp-backend' }); bi.setAttribute('aria-hidden', 'true'); n.appendChild(bi); }
      n.appendChild(el('span', 'pp-name', r.name));
      if (r.folder) n.appendChild(el('span', 'pp-folder', r.folder));
      if (r.kind === 'agent' && r.live) { const d = el('span', 'pp-live'); d.title = t('live'); n.appendChild(d); }
      if (r.kind === 'agent' && r.groupNames && r.groupNames[0]) n.appendChild(el('span', 'pp-tg', r.groupNames[0]));
      if (r.hint) n.appendChild(el('span', 'pp-hint', r.hint));
      n.title = [r.name, r.folder, (r.groupNames || []).join(', '), r.hint].filter(Boolean).join(' · ');
    }
    const lk = lockedNow().get(String(r.key));
    const on = sel.includes(String(r.key)) || !!lk;
    n.setAttribute('aria-selected', on ? 'true' : 'false');
    n.classList.toggle('pp-on', on);
    n.classList.toggle('pp-locked', !!lk);
    n.classList.toggle('pp-disabled', !!r.disabled || !!lk);
    if (r.disabled || lk) n.setAttribute('aria-disabled', 'true'); else n.removeAttribute('aria-disabled');
    { const w = n.querySelector(':scope > .pp-lock-why'); if (lk && lk.why && !w) n.appendChild(el('span', 'pp-hint pp-lock-why', lk.why)); else if (!lk && w) w.remove(); }
    { // a locked row names its door as its chip does — the press opens the wider grant's own dialog
      const d = n.querySelector(':scope > .pp-lock-door');
      if (lk && lk.door && !d) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pp-chip-door pp-lock-door'; b.textContent = lk.door.label; b.addEventListener('mousedown', (ev) => ev.preventDefault()); b.onclick = (ev) => { ev.stopPropagation(); try { lk.door.run(); } catch { /* the door's own */ } }; n.appendChild(b); }
      else if (!lk && d) d.remove();
    }
    n.classList.toggle('pp-active', active === String(r.key));
    return n;
  }
  function headNode(key, text) {
    let h = heads.get(key);
    if (!h) { h = el('div', 'pp-sec'); h.setAttribute('role', 'presentation'); heads.set(key, h); }
    if (h.textContent !== text) h.textContent = text;
    return h;
  }
  let visibleKeys = [];
  /** The first row the PERSON was last shown — Enter's fallback while it is still first (PURE `enterTarget`). */
  let armedFirst = null;
  /** `byPerson` = this redraw is the person's own act (typing, a key, a pick) and arms the first row; a roster
   *  patch is not — it keeps the highlight by KEY and never arms a row the person has not seen. */
  function drawList({ byPerson = true } = {}) {
    const shown = PM.filterPrincipals(rows, query);
    const { recent, rest } = PM.rankRecent(shown, recentAtOpen.map((idn) => { const r = rows.find((x) => PM.identityOf(x) === idn); return r ? r.key : null; }).filter((k) => k != null));
    const out = [];
    visibleKeys = [];
    const lkNow = lockedNow();
    const add = (r) => { out.push(rowNode(r)); if (!r.disabled && !lkNow.has(String(r.key))) visibleKeys.push(String(r.key)); };   // ↑/↓ and Enter skip a locked row (its door is its own press)
    const secs = PM.groupPrincipals(rest);
    // ALL AGENTS first — above Recent, whatever the query
    for (const s of secs) if (s.kind === 'everyone') s.rows.forEach(add);
    if (recent.length) { out.push(headNode('recent', t('Recent'))); recent.forEach(add); }
    let sessionsHead = false;
    for (const s of secs) {
      if (s.kind === 'everyone') continue;
      if (s.kind === 'groups') { out.push(headNode('groups', t('Task Groups'))); s.rows.forEach(add); continue; }
      if (!sessionsHead) { out.push(headNode('sessions', t('Sessions'))); sessionsHead = true; }
      out.push(headNode(s.key, s.kind === 'sessions-other' ? t('Other') : s.title));
      heads.get(s.key).classList.add('pp-sub');
      if (s.kind === 'sessions-group') heads.get(s.key).classList.add('pp-tghead');   // a Task Group's own title (data)
      s.rows.forEach(add);
    }
    if (!shown.some((r) => !PM.isEveryone(r))) {
      const e = headNode('empty', query.trim() ? t('No session or group matches “{q}”', { q: query.trim() }) : (emptyText || t('No live session or Task Group to pick')));
      e.classList.add('pp-empty');
      out.push(e);
    }
    const gone = !!(active && !visibleKeys.includes(active));
    if (gone) active = null;
    if (byPerson) armedFirst = PM.armableFirst(visibleKeys, everyoneKeys());   // never the All-agents row
    else if (gone) armedFirst = null;   // the row the person had highlighted vanished under a patch: Enter picks nothing
    for (const k of visibleKeys) { const n = nodes.get(k); n.classList.toggle('pp-active', k === active); }
    reconcile(list, out);   // the same nodes; only the ones that MOVED are touched (round 4) — never re-created
    if (active) box.setAttribute('aria-activedescendant', nodes.get(active).id); else box.removeAttribute('aria-activedescendant');
  }
  // the chain's cure (C, its read): a group that leaves the pick forgets its «仅本组» — a re-pick starts with child groups, as the store will
  const keepOnlyPicked = () => { for (const k of [...onlySet]) if (!sel.includes(k)) onlySet.delete(k); };
  function pick(r) {
    const k = String(r.key);
    if (lockedNow().has(k)) return;   // a wider grant holds it: never picked or unpicked here
    if (multi) { if (sel.includes(k)) sel = sel.filter((x) => x !== k); else { sel = [...sel, k]; remember(r); } }
    else { sel = [k]; remember(r); }
    keepOnlyPicked();
    query = ''; box.value = '';
    drawChips(); drawList(); syncExcept(); fire(r);
    if (compact) closePop();
  }
  function unpick(k) { sel = sel.filter((x) => x !== k); keepOnlyPicked(); drawChips(); drawList(); syncExcept(); fire(null); }
  box.addEventListener('input', () => { query = box.value; active = null; drawList(); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = PM.moveActive(visibleKeys, active, e.key === 'ArrowUp' ? -1 : 1, { skip: everyoneKeys() });   // the first ↓ lands on a named row; All is one ↑ above
      drawList();
      const n = active && nodes.get(active);
      if (n && n.scrollIntoView) n.scrollIntoView({ block: 'nearest' });
    } else if (enterSubmits(e)) {
      e.preventDefault(); e.stopPropagation();
      // A HELD ENTER IS ONE ENTER (verify round 5): the OS repeats the key at ~30 Hz after its delay, and each repeat
      // toggled the first row of a multi picker on and off — the final pick was the parity of how long the finger
      // stayed down. A repeat picks nothing; a new press does.
      if (e.repeat) return;
      // the highlighted row, else the first row ONLY while it is the one the person was shown (verify round 3)
      const k = PM.enterTarget({ active, visibleKeys, armedFirst, skip: everyoneKeys() });
      const r = k && byKey().get(k);
      if (r && !r.disabled) pick(r);
      else if (!k && !active && visibleKeys.length) {
        // A REFUSED ENTER IS SHOWN, NOT SWALLOWED (verify round 4): after a patch moved another row to the top, Enter
        // picked nothing — silently, for ever, until the person typed. Now it HIGHLIGHTS the first row (the rule for a
        // highlighted row is unchanged: the next Enter takes it by key, a patch that removes it disarms), so what a
        // further Enter would take is on the screen first.
        // (lane everyone-principal) never the All-agents row: a second Enter must not grant "every conversation"
        active = PM.armableFirst(visibleKeys, everyoneKeys());
        if (!active) return;
        drawList({ byPerson: false });
        const n = nodes.get(active);
        if (n && n.scrollIntoView) n.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Escape') {
      if (box.value) { e.preventDefault(); e.stopPropagation(); box.value = ''; query = ''; drawList(); }
    } else if (e.key === 'Backspace' && !box.value && multi && sel.length) {
      e.preventDefault(); unpick(sel[sel.length - 1]);
    }
  });

  function closePop() {
    if (pop) { pop.remove(); pop = null; }
    if (trigger) { trigger.setAttribute('aria-expanded', 'false'); try { trigger.focus({ preventScroll: true }); } catch {} }
  }
  if (compact) {
    trigger = document.createElement('button');
    trigger.type = 'button'; trigger.className = 'pp-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', label || placeholder || t('Search sessions and groups…'));
    trigger.onclick = (ev) => {
      ev.stopPropagation();
      if (pop && pop.isConnected) { closePop(); return; }
      // the house popover: it closes itself on an outside press and on Esc (the data-popover protocol)
      pop = createPopover(trigger, 'pp-pop');
      pop.append(box, list);
      trigger.setAttribute('aria-expanded', 'true');
      query = ''; box.value = ''; active = null; recentAtOpen = readRecent(); drawList();
      setTimeout(() => { try { box.focus({ preventScroll: true }); } catch {} }, 0);
    };
    root.append(trigger);
  } else {
    root.append(chips, box, list);
  }
  // «除了» — the folded exception row (multi pickers that pass `except`; see the head)
  let exSel = except && multi && !compact ? (except.selected || []).map(String) : [];
  let exOpen = exSel.length > 0;
  let exWrap = null, exToggle = null, exInner = null;
  // lane held-except-doors r2: the exceptions as the door drew them (its stored row — `held`), and the ones the person took
  // away on the kept line (`dropped`: each is left out of what `api.except` saves, so the door says and names it)
  let heldAtOpen = (except && except.held ? except.held.map(String) : exSel).slice();   // `except.held` (row B-708a): what stands, where `except.selected` is the person's own pick over it
  const dropped = new Set(heldAtOpen.filter((k) => !exSel.includes(k)));
  let sentOut = [];   // …and whom a Save of this form left out (`api.keep`)
  let keptEl = null, keysWere = null;   // (keysWere: what had the keyboard in «除了» when a write went out)
  // lane held-except-doors r4 (主开发's acceptance of r3, MINOR 1): «Nobody» — a door whose list is set to nobody keeps its 除了
  // (it holds again when someone is picked); the picker then shows ONLY the kept line (its chips, box, list and «除了» row hidden:
  // `pp-nobody`) and answers `except({held, nobody: true})` — the held ones less every one the person took away
  let nobody = false;
  const exRowOf = (k) => (exInner && exInner.knownRows().find((r) => String(r.key) === k)) || byKey().get(k) || known.get(k) || null;
  function drawKept(offered) {
    if (!keptEl) return;
    if (except && except.kept === false) { keptEl.style.display = 'none'; return; }   // r3: the door keeps no except-only row
    const keys = nobody ? heldAtOpen.filter((k) => !dropped.has(k)) : offered ? [] : PM.exceptSaved(rows, sel, exSel, { held: heldAtOpen.filter((k) => !dropped.has(k)) });
    keptEl.textContent = '';
    keptEl.style.display = keys.length ? '' : 'none';
    if (!keys.length) return;
    keptEl.appendChild(el('span', 'pp-kept-label', t('Kept from an earlier grant — left out:')));
    for (const k of keys) {
      const name = (exRowOf(k) || {}).name || k;
      const c = el('span', 'pp-kept-chip');
      c.dataset.key = k;
      c.appendChild(el('span', 'pp-kept-name', name));
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'pp-kept-x';
      x.title = t('Stop leaving {name} out', { name }); x.setAttribute('aria-label', x.title);
      x.appendChild(icon('close', 10));
      x.onclick = (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        dropped.add(k); exSel = exSel.filter((y) => y !== k);
        if (exInner) exInner.setSelected(exSel);
        syncExcept();
        if (typeof except.onChange === 'function') { try { except.onChange(api.except({ held: heldAtOpen })); } catch (e) { console.warn('[principal-picker] except.onChange', e); } }
        fire(null);
      };
      c.appendChild(x);
      keptEl.appendChild(c);
    }
    keptEl.appendChild(el('span', 'pp-kept-hint', t('They stay left out of any Task Group or All agents picked here later.')));
  }
  function syncExcept() {
    if (!exWrap) return;
    const offered = PM.exceptOffered(rows, sel);
    drawKept(offered);
    // a member picked ITSELF leaves the exceptions (its own grant counts — it cannot be both)
    const kept = exSel.filter((k) => !sel.includes(k));
    if (kept.length !== exSel.length) { exSel = kept; exInner.setSelected(exSel); }
    exInner.refresh();
    exWrap.style.display = offered ? '' : 'none';
    exInner.el.style.display = offered && (exOpen || exSel.length) ? '' : 'none';
    exToggle.textContent = '';
    exToggle.appendChild(icon(exOpen || exSel.length ? 'chevronDown' : 'chevronRight', 10));
    exToggle.appendChild(el('span', 'pp-except-label', exSel.length ? t('Except: {n} left out', { n: exSel.length }) : t('Except (optional)')));
    exToggle.setAttribute('aria-expanded', exOpen || exSel.length ? 'true' : 'false');
  }
  if (except && multi && !compact) {
    const extra = () => (typeof except.extra === 'function' ? except.extra() : except.extra) || [];
    exWrap = el('div', 'pp-except');
    exToggle = document.createElement('button');
    exToggle.type = 'button'; exToggle.className = 'pp-except-toggle';
    exToggle.title = t('Leave members of the picked Task Groups (or of All agents) out');
    exToggle.onclick = (ev) => { ev.preventDefault(); exOpen = !(exOpen || exSel.length) ; syncExcept(); if (exOpen) exInner.focus(); };
    exInner = principalPicker({
      items: () => { const cand = PM.exceptCandidates(source(), sel, { ownHint: t('has its own grant') }); const seen = new Set(cand.map((r) => String(r.key))); const left = (r) => r && !seen.has(String(r.key)) && exSel.includes(String(r.key)) && (seen.add(String(r.key)), true); return [...cand, ...(source() || []).filter((r) => !PM.isEveryone(r) && left(r)), ...extra().filter(left)]; },   // lane held-except-doors (e): one left out from outside the picked groups is named by its roster row
      multi: true, selected: exSel, placeholder: t('Search members to leave out…'), label: t('Except (optional)'), emptyText: t('No member of the picked Task Groups is running'),
      // r4: a held one ✕-ed on its chip is TAKEN AWAY (it stays away when the row folds or the list turns to Nobody)
      cls: 'pp-except-picker', chipPrefix: t('Except: '), exceptChips: true, onChange: (keys) => { for (const k of exSel) if (!keys.includes(k) && heldAtOpen.includes(k)) dropped.add(k); for (const k of keys) dropped.delete(k); exSel = keys.slice(); syncExcept(); if (typeof except.onChange === 'function') { try { except.onChange(PM.exceptSaved(rows, sel, exSel)); } catch (e) { console.warn('[principal-picker] except.onChange', e); } } fire(null); },
    });
    exWrap.append(exToggle, exInner.el);
    keptEl = el('div', 'pp-kept');
    root.append(exWrap, keptEl);
  }
  drawChips(); drawList(); syncExcept();

  // the ROSTER's broadcasts: re-read and patch in place (never while the root is gone)
  let off = null;
  if (app && app.ws && typeof app.ws.onGlobal === 'function' && typeof items === 'function') {
    const onMsg = (m) => {
      if (!root.isConnected && !pop) { try { app.ws.offGlobal(onMsg); } catch {} return; }
      if (m && (m.type === 'active-sessions' || (m.type === 'tasks-updated' && metaChanged(m)))) setTimeout(() => api.refresh(), 0);   // after the sidebar applied it (lane task-group-fanout: a roster move only — never an Activity line)
    };
    app.ws.onGlobal(onMsg);
    off = () => { try { app.ws.offGlobal(onMsg); } catch {} };
  }
  const api = {
    el: root,
    selected: () => sel.slice(),
    /** lane lg-group-parents U5b: the picked group keys switched to «仅本组» (null when the door does not offer it) */
    onlyKeys: () => (onlyOffered ? sel.filter((k) => onlySet.has(k)) : null),
    selectedRows: () => { const m = byKey(); return sel.map((k) => m.get(k)).filter(Boolean); },
    setSelected: (keys) => { sel = (keys || []).map(String); keepOnlyPicked(); drawChips(); drawList({ byPerson: false }); syncExcept(); },
    // the roster's broadcast: rows patched in place, the highlight kept by KEY (gone ⇒ nothing highlighted)
    refresh: () => { rows = source() || []; noteRows(); drawChips(); drawList({ byPerson: false }); syncExcept(); },
    /** «除了»: the exceptions a save writes — PURE `exceptSaved`; while no Task Group / All agents is picked, `held` (the stored
     *  row's exception keys) VERBATIM (lane held-except-doors — every caller passes it). */
    except: ({ held: read = null, nobody: nb = false } = {}) => { const held = sentOut.length ? [...new Set([...(read || []).map(String), ...sentOut])] : read; return nb ? (Array.isArray(held) ? held.map(String).filter((k) => !dropped.has(k)) : []) : PM.exceptSaved(rows, sel, exSel, { held: Array.isArray(held) ? held.filter((k) => !dropped.has(String(k))) : held }); },   // r2: less the ones ✕-ed on the kept line; r4: «Nobody» — the held ones less every one taken away
    /** row B-3bb4: A SAVE OF THIS FORM MAY STAND, though its answer was lost or said that only a half does: whom it left out (`keys`) is kept from then on like whom the form had read, also while no Task Group is picked, until the person takes it away */
    keep: (keys) => { for (const k of (keys || []).map(String)) if (exSel.includes(k) && !heldAtOpen.includes(k)) { heldAtOpen.push(k); sentOut.push(k); } syncExcept(); },
    /** r4: the door's list is «Nobody» — only the kept line is drawn (the rest of the picker hidden), until it is someone again. */
    setNobody: (on) => { nobody = !!on; root.classList.toggle('pp-nobody', nobody); syncExcept(); },
    // the cure's cure (MUST): the switch's state as the STORE says it — ONE setter, each redraw of a door hands it (a second
    // client's change, a press that failed); only a picked group can carry it; a chip whose face changed is drawn again
    setOnly: (keys) => { if (!onlyOffered) return; const before = new Set(onlySet); onlySet.clear(); for (const k of (Array.isArray(keys) ? keys : []).map(String)) if (sel.includes(k)) onlySet.add(k); for (const k of new Set([...before, ...onlySet])) if (before.has(k) !== onlySet.has(k)) chipNodes.delete(k); drawChips(); },
    setExcept: (keys) => { exSel = (keys || []).map(String); heldAtOpen = exSel.slice(); sentOut = []; dropped.clear(); if (exInner) exInner.setSelected(exSel); syncExcept(); },   // r2: the stored row re-drawn (window-share) — the kept line follows it
    /** The rows this picker has seen (live + the caller's extra) — what `PM.pickToRow` maps keys through. */
    knownRows: () => { const m = new Map(known); if (exInner) for (const r of exInner.knownRows()) if (!m.has(String(r.key))) m.set(String(r.key), r); return [...m.values()]; },
    focus: () => { try { (trigger || box).focus({ preventScroll: true }); } catch {} },
    /** A write in flight: the box and every row stop taking input (the caller repaints after), «除了» with them: a key there while a Save is on its way was no part of that Save. `inert` takes the keyboard out of a part: whoever
     *  was typing there has it back with the answer, unless it has gone somewhere else (a window that writes at every pick would swallow each letter after the first one: the Share dialog). */
    setBusy: (b) => {
      const at = document.activeElement;
      root.classList.toggle('pp-busy', !!b); box.disabled = !!b; if (trigger) trigger.disabled = !!b; for (const x of chips.querySelectorAll('button')) x.disabled = !!b;
      if (!exWrap) return;
      if (b && !exWrap.inert && at) keysWere = [exWrap, keptEl].some((n) => n.contains(at)) ? at : null;
      exWrap.inert = !!b; keptEl.inert = !!b;
      if (b || !keysWere) return;
      const n = keysWere; keysWere = null;
      if (n.isConnected && (!at || at === document.body || at === n)) n.focus({ preventScroll: true });
    },
    /** The END of the picker: its popover closed, its roster listener removed — the dialog's `onClose` calls it
     *  (left alone the listener removes itself at the next broadcast it hears with the root gone). */
    close: () => { closePop(); if (exInner) exInner.close(); if (off) { off(); off = null; } },
    nameOf,
  };
  if (autofocus) setTimeout(() => api.focus(), 0);
  return api;
}
