// B-47aa U1 (主开发 r6158 / r6159): THE FILL PANEL on a shared app window's live view — the person types vault values into the
// window by their OWN presses, one row a press, into the box that holds the cursor (U1: the keys road; U2 adds the boxes the app
// shows, U3 the steps). The panel draws the agent's rows and its words AS ITS WORDS (not checked), the window's own title beside
// them, a shown value for an account name or a plain row and DOTS for every secret (the hub never sends a secret here). It stays
// until the person presses Done or closes it. Every answer it reads is a person's door (/api/desktop/apps/:id/fill…, no bearer).
// 主开发 r6436 (the owner's pictures): a row is NAMED as the Vault window names its entry, then its field, on its own line; the
// panel takes ITS OWN ROOM beside the live view (below it on a narrow window) — never over the boxes it types into; the rows are
// PATCHED by their id (docs/kb-patterns.md, keyed-row reconciliation): the «+ Add a row» fold and a half-typed plain row survive
// every redraw.
import { t } from './i18n.js';
import { fetchJson, showToast, pressSays } from './utils.js';
import { showUnlock } from './vault-unlock.js';

const SVG = (d) => `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = { up: SVG('M3 7.5 L6 4.5 L9 7.5'), down: SVG('M3 4.5 L6 7.5 L9 4.5'), remove: SVG('M3.5 3.5 L8.5 8.5 M8.5 3.5 L3.5 8.5') };
const ENTRY_RE = /^(web-login|totp|secret):/;
const FIELDS = { 'web-login': ['account', 'secret', 'code'], totp: ['code'], secret: ['value'] };
/** 主开发 r6487 (1): a read of the fill that FAILED is said in one line and tried again by itself, spaced (ms after the 1st, 2nd,
 *  3rd failure) — then the panel's own «Read again». */
export const READ_RETRY_MS = Object.freeze([1000, 2000, 4000]);
// the panel's own room (r6436 (2)): BESIDE the view when the window is wide enough to keep a useful picture, else BELOW it
export const FILL_ROOM = Object.freeze({ sideFrom: 720, sideMin: 300, sideMax: 420, sideShare: 0.38, belowMin: 220, belowMax: 380, belowShare: 0.45 });
const fieldWord = (f) => (f === 'account' ? t('account name') : f === 'secret' ? t('secret word') : f === 'code' ? t('two-step code') : t('value'));
const stateWord = (r) => {
  if (r.state === 'typed') return t('typed into the box');   // r6436 (6): its own words — never the exit check's «filled in by hand»
  if (r.state === 'unknown') return t('not known whether it was typed — look at the window, then press again if it is not there');
  if (r.state === 'failed') {
    if (r.why === 'vault_locked') return t('the vault is locked — Unlock… in the dialog that opened, then press again')   /* r6441 (A): the fill's read files no hub notice — this line IS the telling */;
    if (r.why === 'vault_not_set_up') return t('not typed — no vault is set up on this VibeSpace; set one up in the Vault window, then press again');   // r6451 (c)
    if (r.why === 'value_has_control') return t('not typed — the stored value holds a tab, a line break or a control character; type it yourself');   // r6256 M4
    if (r.why === 'not_found') return t('not typed — no such entry in the vault');   // r6256 M5
    if (r.why === 'fill_ask_shared_desktop') return t('not typed — this app is on the shared Desktop, where keys go to whatever holds its focus; type it there yourself');   // r6256 M3
    if (r.why === 'fill_ask_remote') return t('not typed — this app runs on a paired machine; type it there yourself');   // r6256 M3
    return t('not typed ({code})', { code: r.why || '?' });
  }
  return '';
};
/** PURE. An entry's name while the Vault window's own label is not known (the vault locked): a website login as the Vault window
 *  names it («account · site»), a two-step code by its name, a key or a password no card holds by its kind (its id names nothing). */
export function entryFallbackName(entry) {
  const s = String(entry || '');
  const m = /^web-login:[a-z][a-z0-9+.-]*:\/\/([^/#:]+)[^#]*#(.+)$/i.exec(s);
  if (m) return `${m[2]} · ${m[1]}`;
  if (s.startsWith('totp:')) return s.slice(5);
  if (s.startsWith('secret:')) return t('a stored key or password');
  return s;
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const iconBtn = (name, title) => { const b = el('button', 'window-fill-icon'); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = ICON[name]; return b; };
const setText = (e, s) => { const v = s == null ? '' : String(s); if (e.textContent !== v) e.textContent = v; };
const show = (e, on) => { const v = on ? '' : 'none'; if (e.style.display !== v) e.style.display = v; };

/** Mount the panel in a desktop-app window's content; → { refresh, destroy }. `live` (主开发 r6321 — THE PANEL CARRIES THE DOOR):
 *  the live view's OWN takeover, handed in by the window — { mode() (window-live-mode's verdict), takeOver(), handBack(),
 *  onChange(fn) } — so where the view only watches (an agent holds the window) the panel shows that same Take over as its own
 *  button: one press, the same door and laws, nothing new behind it; a window the panel's button took is handed back at Done /
 *  Close, as a takeover's end does. A plain button, no tabindex or key handler (the input-surface census reads no surface). */
export function mountFillPanel(host, id, live = null) {
  let view = null, busy = false, entries = null, labels = new Map(), tookHere = false, loading = null;   // tookHere: the panel's own Take over took the window
  let formFor = null;   // r6451 (b): the fill (its purpose) the add form's words belong to — another fill, or none, finds it empty
  const modeNow = () => { try { return live && typeof live.mode === 'function' ? live.mode() : null; } catch { return null; } };
  const url = (p = '') => `/api/desktop/apps/${encodeURIComponent(id)}/fill${p}`;
  const post = (p, body) => fetchJson(url(p), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const nameOf = (r) => (r.kind === 'plain' ? r.label : `${labels.get(r.entry) || entryFallbackName(r.entry)} · ${fieldWord(r.field)}`);

  // ── THE SHELL, made ONCE (r6436 (3)): nothing below is ever detached by a redraw — the rows are patched by their id ──
  const root = el('div', 'window-fill-panel');
  root.style.display = 'none';
  const head = el('div', 'window-fill-head');
  head.appendChild(el('b', null, t('Type into this window from the vault')));
  const close = iconBtn('remove', t('Close the fill (the agent is told how many rows were typed)')); close.onclick = () => end('closed');
  head.appendChild(close);
  const claimWhy = el('div', 'window-fill-claim'), claimTitle = el('div', 'window-fill-claim');
  const notice = el('div', 'window-fill-notice'); notice.style.display = 'none';   // r6462: «the rows changed — nothing was done», one line
  // r6487 (1): a failed read, said in one line — «reading again…» while the panel tries by itself, then its own «Read again»
  const readLine = el('div', 'window-fill-read'); readLine.style.display = 'none';
  const readWords = el('span', 'window-fill-read-words');
  const readAgain = el('button', 'window-fill-add-btn window-fill-read-btn', t('Read again')); readAgain.type = 'button'; readAgain.style.display = 'none';
  readAgain.onclick = () => { readFails = 0; clearRetry(); setText(readWords, t('Could not read the rows — reading again…')); show(readAgain, false); refresh(); };
  readLine.append(readWords, readAgain);
  const take = el('div', 'window-fill-take');
  take.appendChild(el('span', 'window-fill-take-why', t('An agent holds this window, so your clicks reach it only after you take it over — to click into the box the row will be typed into.')));
  const takeBtn = el('button', 'window-fill-take-btn', t('Take over'));
  takeBtn.type = 'button';
  pressSays(takeBtn, () => { const m = modeNow(); return m && m.mode === 'takeover' && !m.mine ? t('Another viewer holds this window') : null; });   // LIVE, and says why when pressed (kb §17)
  takeBtn.onclick = async () => { tookHere = true; try { await live.takeOver(); } catch { /* the live view says why */ } render(); };
  take.appendChild(takeBtn);
  const list = el('div', 'window-fill-rows');
  // r16355 (3): a fact of the machine, asked at every typing there: the same words whatever the value held
  const bare = el('div', 'window-fill-warn window-fill-bare', t('This machine cannot prepare keys: a value with characters outside the keyboard map may not arrive whole.')); bare.style.display = 'none';
  const warn1 = el('div', 'window-fill-warn', t('Click the box in the window first and look where the cursor is: each press types ONE row as keys into whatever holds the cursor — only your eyes check where it goes. You press the app\'s own Sign in.'));
  const warn2 = el('div', 'window-fill-warn', t('A secret typed into a box that shows its text stays readable in the window after Done — clear it or sign in first.'));
  // the add form: its fold and its inputs live as long as the panel
  const fold = el('details', 'window-fill-add');
  fold.appendChild(el('summary', null, t('+ Add a row')));
  fold.addEventListener('toggle', () => { if (fold.open && entries == null) loadEntries(); });
  const sel = el('select', 'window-fill-entry');
  const addE = el('button', 'window-fill-add-btn window-fill-add-entry', t('Add'));
  addE.type = 'button'; addE.onclick = () => { if (sel.value) edit({ op: 'add', spec: sel.value }); };
  const plainLabel = el('input', 'window-fill-plain-label'); plainLabel.placeholder = t('A plain row — what the box asks for (Server)');
  const plainValue = el('input', 'window-fill-plain-value'); plainValue.placeholder = t('its value, shown and typed as written');
  const addP = el('button', 'window-fill-add-btn window-fill-add-plain', t('Add'));
  addP.type = 'button';
  addP.onclick = async () => { if (!plainLabel.value.trim() || !plainValue.value) return; const ok = await edit({ op: 'add', plain: { label: plainLabel.value.trim(), value: plainValue.value } }); if (ok) { plainLabel.value = ''; plainValue.value = ''; } };
  const line1 = el('div', 'window-fill-add-line'), line2 = el('div', 'window-fill-add-line');
  line1.append(sel, addE); line2.append(plainLabel, plainValue, addP);
  fold.append(line1, line2);
  const bar = el('div', 'window-fill-bar');
  const done = el('button', 'window-fill-done', t('Done — hand back'));
  done.type = 'button'; done.onclick = () => end('done');
  bar.appendChild(done);
  root.append(head, readLine, notice, claimWhy, claimTitle, take, list, bare, warn1, warn2, fold, bar);
  host.appendChild(root);

  // ── THE PANEL's OWN ROOM (r6436 (2)): the window's content keeps a margin the panel's size, so the live view fits beside it ──
  const room = () => {
    const shown = !!view;
    host.classList.toggle('window-fill-open', shown);
    if (!shown) { host.classList.remove('fill-side', 'fill-below'); host.style.removeProperty('--fill-room'); return; }
    const w = host.clientWidth || 0, h = host.clientHeight || 0;
    const side = w >= FILL_ROOM.sideFrom;
    const size = side ? Math.round(Math.min(FILL_ROOM.sideMax, Math.max(FILL_ROOM.sideMin, w * FILL_ROOM.sideShare))) : Math.round(Math.min(FILL_ROOM.belowMax, Math.max(FILL_ROOM.belowMin, h * FILL_ROOM.belowShare)));
    host.classList.toggle('fill-side', side); host.classList.toggle('fill-below', !side);
    const v = `${size}px`;
    if (host.style.getPropertyValue('--fill-room') !== v) host.style.setProperty('--fill-room', v);
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (view) room(); }) : null;
  if (ro) ro.observe(host);
  const offLive = live && typeof live.onChange === 'function' ? live.onChange(() => { if (view) render(); }) : null;

  /** r6457: a read that ANSWERED — the fill shown now, or none. Only an answer that the fill is gone or is ANOTHER clears the
   *  add form; a read that FAILED (no answer) clears nothing — r6487 (1): the panel stays with the rows it showed, says so in one
   *  line and reads again by itself (READ_RETRY_MS), then offers its own «Read again». */
  let afterRefusal = false;   // r6467 (a): the read that follows the refusal itself keeps the «rows changed» line
  function answered(next) {
    const fid = next ? next.id : null;
    if (formFor !== null && fid !== formFor) { resetForm(); if (!afterRefusal) show(notice, false); }   // another fill, or none: the line no longer applies
    formFor = fid;
    view = next;
  }
  let readFails = 0, retryTimer = null;
  const clearRetry = () => { if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; } };
  function readOk() { readFails = 0; clearRetry(); show(readLine, false); }
  function readFailed() {
    readFails++;
    const more = readFails <= READ_RETRY_MS.length;
    if (more && !retryTimer) retryTimer = setTimeout(() => { retryTimer = null; refresh(); }, READ_RETRY_MS[readFails - 1]);
    setText(readWords, more ? t('Could not read the rows — reading again…') : t('Could not read the rows — check the connection, then read again.'));
    show(readAgain, !more);
    show(readLine, !!view);   // no fill shown: nothing to say it over (every window's view mounts a panel) — the tries still run
  }
  async function refresh() {
    const r = await fetchJson(url());
    if (r && !r.error) { readOk(); answered(r.fill || null); } else readFailed();   // r6457: a failed read is no answer; r6487 (1): said, and read again
    if (view && entries == null) loadEntries();   // the Vault window's labels name the rows (r6436 (1), (4))
    render();
  }
  /** r6462: the hub refused a post named for the fill this panel showed — another is open now (the agent asked again): nothing
   *  was done; the panel reads the rows again and says so in one line */
  const changedAnswer = (r) => !!r && r.code === 'fill_changed';
  async function rowsChanged() { setText(notice, t('The rows changed — the agent asked again, so nothing was done. Look at the rows, then press again.')); show(notice, true); afterRefusal = true; try { await refresh(); } finally { afterRefusal = false; } }
  const showing = () => (view ? view.id : '');   // the fill this panel shows — every post names it (r6462)
  async function edit(op) {
    const r = await post('/rows', { ...op, fill: showing() });
    if (changedAnswer(r)) { await rowsChanged(); return false; }
    show(notice, false);
    if (!r || r.error) { showToast(r?.error || t('Could not change the rows'), { type: 'error' }); return false; }
    answered(r.fill || null); render();
    return true;
  }
  async function press(row) {
    if (busy) return;
    busy = true; render();
    const r = await post('/press', { row: row.id, fill: showing() });
    busy = false;
    if (changedAnswer(r)) { await rowsChanged(); return; }
    show(notice, false);
    if (!r || r.error) { showToast(r?.error || t('Could not type the row'), { type: 'error' }); await refresh(); return; }
    answered(r.fill || null); render();
    if (r.result && r.result.code === 'vault_locked') showUnlock({ then: () => { entries = null; refresh(); } });
  }
  async function end(how) {
    const r = await post('/done', { how, fill: showing() });
    if (changedAnswer(r)) { await rowsChanged(); return; }
    if (!r || r.error) { showToast(r?.error || t('Could not end the fill'), { type: 'error' }); return; }
    answered(null); show(notice, false); render();   // r6467 (a): a Done that went through — the line no longer applies
    // r6321: where the panel's own Take over took the window, its Done / Close hands it back — as a takeover's end does
    if (tookHere) { tookHere = false; const m = modeNow(); if (m && m.mine && typeof live.handBack === 'function') { try { await live.handBack(); } catch { /* the live view says why */ } } }
    showToast(how === 'done' ? t('Done — the agent is told how many rows were typed, never which') : t('Closed — the agent is told how many rows were typed'), { duration: 3500 });
  }
  let loadSeq = 0;   // r6451 (a): the newest read wins — an answer asked before the vault's state changed is dropped
  function loadEntries() {
    if (loading) return loading;
    const seq = ++loadSeq;
    loading = (async () => {
      const r = await fetchJson('/api/vault/contents/read', { method: 'POST' });
      if (seq !== loadSeq) return;   // stale: a newer read is on its way
      const rows = r && !r.error && Array.isArray(r.rows) ? r.rows.filter((x) => x && ENTRY_RE.test(String(x.entry || ''))) : null;
      entries = rows ? [...new Map(rows.map((x) => [x.entry, x])).values()] : (entries || null);
      if (rows) labels = new Map(entries.filter((x) => x.label).map((x) => [x.entry, String(x.label)]));
      loading = null;
      render();
    })();
    return loading;
  }

  // ── ONE ROW, made once and patched by its id ──
  const rows = new Map();   // row id → { li, name, by, value, state, go, up, dn, rm }
  function rowOf(r) {
    let x = rows.get(r.id);
    if (x) return x;
    const li = el('div', 'window-fill-row'); li.dataset.id = r.id;
    const top = el('div', 'window-fill-row-head');
    const name = el('span', 'window-fill-name'), by = el('span', 'window-fill-by');
    top.append(name, by);
    const body = el('div', 'window-fill-row-body');
    const value = el('span', 'window-fill-value'), state = el('span', 'window-fill-state');
    const acts = el('span', 'window-fill-acts');
    const go = el('button', 'window-fill-press', t('Type into the focused box')); go.type = 'button';
    pressSays(go, () => (busy ? t('a row is being typed — press again when it ends') : null));   // live, says why (kb §17)
    const up = iconBtn('up', t('Move up')), dn = iconBtn('down', t('Move down')), rm = iconBtn('remove', t('Remove this row'));
    acts.append(go, up, dn, rm);
    body.append(value, acts);
    li.append(top, body, state);
    x = { li, name, by, value, state, go, up, dn, rm };
    rows.set(r.id, x);
    return x;
  }
  function patchRow(x, r, i, n) {
    x.li.className = `window-fill-row is-${r.state}`;
    setText(x.name, nameOf(r));
    x.by.className = `window-fill-by by-${r.by}`;
    setText(x.by, r.by === 'agent' ? t('the agent proposed') : t('you added'));
    x.value.className = `window-fill-value${r.secret ? ' is-secret' : ''}`;
    setText(x.value, r.secret ? '••••••' : String(r.shown || ''));
    const sw = stateWord(r);
    setText(x.state, sw); show(x.state, !!sw);
    x.go.onclick = () => press(r);
    show(x.up, i > 0); x.up.onclick = () => edit({ op: 'up', row: r.id });
    show(x.dn, i < n - 1); x.dn.onclick = () => edit({ op: 'down', row: r.id });
    x.rm.onclick = () => edit({ op: 'remove', row: r.id });
  }
  function patchPicker() {
    const want = [['', t('A field of a vault entry…')]];
    for (const e of entries || []) {
      const kind = String(e.entry).split(':')[0];
      for (const f of FIELDS[kind] || []) want.push([`${e.entry}/${f}`, `${e.label || entryFallbackName(e.entry)} · ${fieldWord(f)}`]);
    }
    const have = [...sel.options].map((o) => [o.value, o.textContent]);
    if (JSON.stringify(have) === JSON.stringify(want)) return;   // unchanged: the select is left as the person holds it
    const keep = sel.value;
    sel.textContent = '';
    for (const [v, l] of want) sel.appendChild(new Option(l, v));
    if (want.some(([v]) => v === keep)) sel.value = keep;
  }
  /** r6451 (b): a fill ended (Done, Close, a withdraw) or another began — the add form forgets what was typed for the last one */
  function resetForm() { plainLabel.value = ''; plainValue.value = ''; sel.value = ''; fold.open = false; }
  function render() {
    show(root, !!view);
    room();
    if (!view) return;
    setText(claimWhy, t('The agent proposes these rows — its words, not checked: «{why}»', { why: view.why || '—' }));
    setText(claimTitle, t('The window\'s own title: «{label}». VibeSpace cannot tell which site a desktop window belongs to.', { label: view.label || id }));
    // r6321: the live view only WATCHES while an agent holds the window — the panel carries the existing Take over as its own button
    const lm = modeNow();
    show(take, !!(lm && lm.leased && !lm.mine && live && typeof live.takeOver === 'function'));
    show(bare, !!view.unprepared);
    const ids = new Set(view.rows.map((r) => r.id));
    for (const [rid, x] of rows) if (!ids.has(rid)) { x.li.remove(); rows.delete(rid); }
    view.rows.forEach((r, i) => {
      const x = rowOf(r);
      patchRow(x, r, i, view.rows.length);
      if (list.children[i] !== x.li) list.insertBefore(x.li, list.children[i] || null);   // moved, never re-made
    });
    patchPicker();
  }
  /** r6451 (a): the vault's state changed by ANY road (the page's own vault-state broadcast) — the entries and their names are read again */
  function vaultState() { entries = null; loading = null; loadSeq++; if (!view) { labels = new Map(); return; } loadEntries(); }   // r6457: no fill shown — the list is DROPPED (no read now): the next fill reads
  refresh();
  return { refresh, vaultState, destroy: () => { clearRetry(); try { offLive?.(); } catch { /* */ } try { ro?.disconnect(); } catch { /* */ } view = null; room(); root.remove(); } };
}
