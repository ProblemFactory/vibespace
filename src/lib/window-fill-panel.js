// B-47aa U1 (主开发 r6158 / r6159): THE FILL PANEL on a shared app window's live view — the person types vault values into the
// window by their OWN presses, one row a press, into the box that holds the cursor (U1: the keys road; U2 adds the boxes the app
// shows, U3 the steps). The panel draws the agent's rows and its words AS ITS WORDS (not checked), the window's own title beside
// them, a shown value for an account name or a plain row and DOTS for every secret (the hub never sends a secret here). It stays
// until the person presses Done or closes it. Every answer it reads is a person's door (/api/desktop/apps/:id/fill…, no bearer).
import { t } from './i18n.js';
import { fetchJson, showToast, pressSays } from './utils.js';
import { showUnlock } from './vault-unlock.js';

const SVG = (d) => `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = { up: SVG('M3 7.5 L6 4.5 L9 7.5'), down: SVG('M3 4.5 L6 7.5 L9 4.5'), remove: SVG('M3.5 3.5 L8.5 8.5 M8.5 3.5 L3.5 8.5') };
const ENTRY_RE = /^(web-login|totp|secret):/;
const FIELDS = { 'web-login': ['account', 'secret', 'code'], totp: ['code'], secret: ['value'] };
const fieldWord = (f) => (f === 'account' ? t('account name') : f === 'secret' ? t('secret word') : f === 'code' ? t('two-step code') : t('value'));
const stateWord = (r) => {
  if (r.state === 'typed') return t('typed');
  if (r.state === 'unknown') return t('not known whether it was typed — look at the window, then press again if it is not there');
  if (r.state === 'failed') {
    if (r.why === 'vault_locked') return t('the vault is locked — For you names what waits on it; Unlock… in the dialog that opened, then press again');
    if (r.why === 'value_has_control') return t('not typed — the stored value holds a tab, a line break or a control character; type it yourself');   // r6256 M4
    if (r.why === 'not_found') return t('not typed — no such entry in the vault');   // r6256 M5
    if (r.why === 'fill_ask_shared_desktop') return t('not typed — this app is on the shared Desktop, where keys go to whatever holds its focus; type it there yourself');   // r6256 M3
    if (r.why === 'fill_ask_remote') return t('not typed — this app runs on a paired machine; type it there yourself');   // r6256 M3
    return t('not typed ({code})', { code: r.why || '?' });
  }
  return '';
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const iconBtn = (name, title) => { const b = el('button', 'window-fill-icon'); b.type = 'button'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = ICON[name]; return b; };

/** Mount the panel in a desktop-app window's content; → { refresh, destroy }. `live` (主开发 r6321 — THE PANEL CARRIES THE DOOR):
 *  the live view's OWN takeover, handed in by the window — { mode() (window-live-mode's verdict), takeOver(), handBack(),
 *  onChange(fn) } — so where the view only watches (an agent holds the window) the panel shows that same Take over as its own
 *  button: one press, the same door and laws, nothing new behind it; a window the panel's button took is handed back at Done /
 *  Close, as a takeover's end does. A plain button, no tabindex or key handler (the input-surface census reads no surface). */
export function mountFillPanel(host, id, live = null) {
  const root = el('div', 'window-fill-panel');
  root.style.display = 'none';
  host.appendChild(root);
  let view = null, busy = false, entries = null, tookHere = false;   // tookHere: the panel's own Take over took the window
  const modeNow = () => { try { return live && typeof live.mode === 'function' ? live.mode() : null; } catch { return null; } };
  const offLive = live && typeof live.onChange === 'function' ? live.onChange(() => { if (view) render(); }) : null;
  const url = (p = '') => `/api/desktop/apps/${encodeURIComponent(id)}/fill${p}`;
  const post = (p, body) => fetchJson(url(p), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

  async function refresh() {
    const r = await fetchJson(url());
    view = r && !r.error ? r.fill : null;
    render();
  }
  async function edit(op) {
    const r = await post('/rows', op);
    if (!r || r.error) { showToast(r?.error || t('Could not change the rows'), { type: 'error' }); return; }
    view = r.fill; render();
  }
  async function press(row) {
    if (busy) return;
    busy = true; render();
    const r = await post('/press', { row: row.id });
    busy = false;
    if (!r || r.error) { showToast(r?.error || t('Could not type the row'), { type: 'error' }); await refresh(); return; }
    view = r.fill; render();
    if (r.result && r.result.code === 'vault_locked') showUnlock({ then: () => refresh() });
  }
  async function end(how) {
    const r = await post('/done', { how });
    if (!r || r.error) { showToast(r?.error || t('Could not end the fill'), { type: 'error' }); return; }
    view = null; render();
    // r6321: where the panel's own Take over took the window, its Done / Close hands it back — as a takeover's end does
    if (tookHere) { tookHere = false; const m = modeNow(); if (m && m.mine && typeof live.handBack === 'function') { try { await live.handBack(); } catch { /* the live view says why */ } } }
    showToast(how === 'done' ? t('Done — the agent is told how many rows were typed, never which') : t('Closed — the agent is told how many rows were typed'), { duration: 3500 });
  }
  async function loadEntries() {
    const r = await fetchJson('/api/vault/contents');
    entries = r && !r.error && Array.isArray(r.rows) ? [...new Map(r.rows.filter((x) => x && ENTRY_RE.test(String(x.entry || ''))).map((x) => [x.entry, x])).values()] : [];
    render();
  }

  function rowLine(r, i, n) {
    const li = el('div', `window-fill-row is-${r.state}`);
    const lab = el('div', 'window-fill-label');
    lab.appendChild(el('span', 'window-fill-name', r.kind === 'plain' ? r.label : `${fieldWord(r.field)} · ${String(r.entry || '').replace(/^(web-login|totp|secret):/, '')}`));
    lab.appendChild(el('span', `window-fill-by by-${r.by}`, r.by === 'agent' ? t('the agent proposed') : t('you added')));
    li.appendChild(lab);
    li.appendChild(el('span', `window-fill-value${r.secret ? ' is-secret' : ''}`, r.secret ? '••••••' : String(r.shown || '')));
    li.appendChild(el('span', 'window-fill-state', stateWord(r)));
    const go = el('button', 'window-fill-press', t('Type into the focused box'));
    go.type = 'button'; go.onclick = () => press(r);
    li.appendChild(go);
    pressSays(go, () => (busy ? t('a row is being typed — press again when it ends') : null));   // live, says why (kb §17)
    // a move nobody can make is not drawn: no «up» on the first row, no «down» on the last
    const sp = () => el('span', 'window-fill-icon-gap');
    if (i > 0) { const up = iconBtn('up', t('Move up')); up.onclick = () => edit({ op: 'up', row: r.id }); li.appendChild(up); } else li.appendChild(sp());
    if (i < n - 1) { const dn = iconBtn('down', t('Move down')); dn.onclick = () => edit({ op: 'down', row: r.id }); li.appendChild(dn); } else li.appendChild(sp());
    const rm = iconBtn('remove', t('Remove this row')); rm.onclick = () => edit({ op: 'remove', row: r.id });
    li.appendChild(rm);
    return li;
  }
  function addForm() {
    const box = el('details', 'window-fill-add');
    box.appendChild(el('summary', null, t('+ Add a row')));
    box.addEventListener('toggle', () => { if (box.open && entries == null) loadEntries(); });
    const sel = el('select', 'window-fill-entry');
    sel.appendChild(new Option(t('A field of a vault entry…'), ''));
    for (const e of entries || []) {
      const kind = String(e.entry).split(':')[0];
      for (const f of FIELDS[kind] || []) sel.appendChild(new Option(`${e.label || e.entry} · ${fieldWord(f)}`, `${e.entry}/${f}`));
    }
    const addE = el('button', 'window-fill-add-entry', t('Add'));
    addE.type = 'button'; addE.onclick = () => { if (sel.value) edit({ op: 'add', spec: sel.value }); };
    const lab = el('input', 'window-fill-plain-label'); lab.placeholder = t('A plain row — what the box asks for (Server)');
    const val = el('input', 'window-fill-plain-value'); val.placeholder = t('its value, shown and typed as written');
    const addP = el('button', 'window-fill-add-plain', t('Add'));
    addP.type = 'button'; addP.onclick = () => { if (lab.value.trim() && val.value) edit({ op: 'add', plain: { label: lab.value.trim(), value: val.value } }); };
    box.append(el('div', 'window-fill-add-line'), el('div', 'window-fill-add-line'));
    box.children[1].append(sel, addE);
    box.children[2].append(lab, val, addP);
    return box;
  }
  function render() {
    root.textContent = '';
    if (!view) { root.style.display = 'none'; return; }
    root.style.display = '';
    const head = el('div', 'window-fill-head');
    head.appendChild(el('b', null, t('Type into this window from the vault')));
    const close = iconBtn('remove', t('Close the fill (the agent is told how many rows were typed)')); close.onclick = () => end('closed');
    head.appendChild(close);
    root.appendChild(head);
    root.appendChild(el('div', 'window-fill-claim', t('The agent proposes these rows — its words, not checked: «{why}»', { why: view.why || '—' })));
    root.appendChild(el('div', 'window-fill-claim', t('The window\'s own title: «{label}». VibeSpace cannot tell which site a desktop window belongs to.', { label: view.label || id })));
    // r6321: the live view only WATCHES while an agent holds the window — the panel carries the existing Take over as its own button
    const lm = modeNow();
    if (lm && lm.leased && !lm.mine && typeof live.takeOver === 'function') {
      const tk = el('div', 'window-fill-take');
      tk.appendChild(el('span', 'window-fill-take-why', t('An agent holds this window, so your clicks reach it only after you take it over — to click into the box the row will be typed into.')));
      const tb = el('button', 'window-fill-take-btn', t('Take over'));
      tb.type = 'button';
      const other = lm.mode === 'takeover';   // another viewer drives it
      pressSays(tb, () => (other ? t('Another viewer holds this window') : null));   // LIVE, and says why when pressed (kb §17; test-control-says-why: no state-derived .disabled)
      tb.onclick = async () => { tookHere = true; try { await live.takeOver(); } catch { /* the live view says why */ } render(); };
      tk.appendChild(tb);
      root.appendChild(tk);
    }
    const list = el('div', 'window-fill-rows');
    view.rows.forEach((r, i) => list.appendChild(rowLine(r, i, view.rows.length)));
    root.appendChild(list);
    root.appendChild(el('div', 'window-fill-warn', t('Click the box in the window first and look where the cursor is: each press types ONE row as keys into whatever holds the cursor — only your eyes check where it goes. You press the app\'s own Sign in.')));
    root.appendChild(el('div', 'window-fill-warn', t('A secret typed into a box that shows its text stays readable in the window after Done — clear it or sign in first.')));
    root.appendChild(addForm());
    const bar = el('div', 'window-fill-bar');
    const done = el('button', 'window-fill-done', t('Done — hand back'));
    done.type = 'button'; done.onclick = () => end('done');
    bar.appendChild(done);
    root.appendChild(bar);
  }
  refresh();
  return { refresh, destroy: () => { try { offLive?.(); } catch { /* */ } root.remove(); } };
}
