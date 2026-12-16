// THE INTEGRATIONS WINDOW — ⚙ → System ▸ Integrations (集成与密钥)
// (docs/design-communication-panel.zh.md §14.5; docs/design-agent-browser-v2.md
// §7.5 consumes the same window through `app.openIntegration(id)`).
//
// ONE CARD PER REGISTRY ROW, in the Plugins card language (`plugin-card`), and
// the order inside a card is load-bearing:
//
//   1. the SOURCE CHIP — your own / cluster default · <label> / not configured
//      (read from `source` + `clusterKey`, never guessed);
//   2. the SETUP BLOCK, ABOVE THE FIELDS — the callback URL as copyable
//      monospace text WITH a copy button, the note saying which console page
//      it goes to, and the prerequisites checklist. Above, because a user who
//      has filled two inputs and seen a green tick does not scroll back up;
//   2b. the CONNECT BLOCK of a row declaring `connect` (lane dropline-connect-door):
//      its OAuth tier — Connect / who is signed in / why it cannot run here —
//      above the key field, read from the row's own status route; the same
//      block the plugin's sheet draws (src/lib/oauth-connect-row.js);
//   3. who serves this row — a pair of radios (cluster default, greyed WITH
//      THE REASON when there is none / my own key), or for a delegating row a
//      dropdown of the cluster's presets plus "my own key";
//   4. the declared fields — a SET secret shows its mask (`••••1234`) and a
//      REPLACE button, never a value (Replace, never Reveal);
//   5. Test — the button's wording comes from `test.kind`, and the verdict is
//      ALWAYS drawn beside `test.caveat`: a bare green tick on a check that
//      proves less than the reader assumes is the mirror-image lie of a
//      "Test connection" that never went online;
//   6. "where this key is used", from `consumers` (or the phase it is wired in).
//
// THE SETUP CARDS (lane oauth-setup-instructions, the owner 2026-10-23: a self-hoster with their own Google / Lark /
// Slack app met the redirect URIs only after a refusal): the Communication group holds ONE card per account type whose
// registry row declares `redirect` — the setup card (src/lib/oauth-setup-card.js over PURE src/oauth-setup.js): which
// client to create and why, the exact addresses THIS instance needs with Copy, the console path, where the client ID
// and secret go (Connect an account; a company app's: the cluster presets) — read off the channels kinds digest
// (`GET /api/channels?scope=accounts`, its `oauthSetup`). A row that registers its own client (Dropline) says so on its card.
//
// THE CARDS ARE GROUPED by what uses the key (lane integrations-menu-home): 通讯 / 浏览器 / 插件, PURE
// `R.groupOf` (derived, never a list of ids), a plain-noun head only over a group that has a card. Today no
// communication row is a card — a Lark / Gmail / Slack account's client is chosen where the account is added; the
// Communication group holds those types' SETUP CARDS (lane oauth-setup-instructions, below).
//
// XSS LAW: every string here is either ours or a vendor's error text; all of
// it renders through textContent. No innerHTML with dynamic content on any
// path. Failures reach the user: a failed PUT/DELETE is a toast, a failed
// Test is a line on the card with the vendor's own words.
//
// The window is a registered SINGLETON type (layout restore, cross-client
// sync, tab groups, taskbar for free); `openSpec` is `{openIntegrations,
// focus}` and a `focus` naming a row that no longer exists opens the window
// with nothing highlighted, never a throw — a removed row must not fail a
// layout restore.
import { fetchJson, showToast, showConfirmDialog, copyText } from './utils.js';
import { t } from './i18n.js';
import { pluginsDoor, needDoorButton } from './need-line.js'; // B-d073: the Test's wait says its door on the line
import { keyFileWords } from './key-file-words.js'; // key-file-law-fix (verify r1 L3): a key-file law refusal in its own translated words
import { registerWindowType, svgIcon16 } from './window-types.js';
import { registerMenuItem } from './contributions.js';
// the shared chrome primitives (a4): one SVG helper — the copy glyph, the info affordance
import { icon } from './channel-chrome.js';
// PURE, bundled (a3 i18n): the registry DECLARES keys (label / help / notes /
// prerequisites / caveats) and `credentialWhyText` words a `whyCode`; the
// card renders every declared string through t().
import * as R from '../integration-registry.js';
// PURE, bundled (lane cluster-presets): the company presets' line — where they
// come from (the cluster / this release / the environment / none) and how fresh.
import * as PL from '../preset-layers.js';
// a3 i18n: a route failure is worded by its CODE, never by the store's sentence.
import { routeErrorText } from './channel-words.js';
import { enterSubmits } from './chat-enter-keys.js';
import { renderConnectRow } from './oauth-connect-row.js'; // lane dropline-connect-door: a row's declared OAuth tier, drawn by shape
import { setupModelOf, renderSetupCard, providerOfRow, pushSetupFold } from './oauth-setup-card.js'; // lane oauth-setup-instructions: the setup card
import * as OS from '../oauth-setup.js'; // PURE: a self-registering row's card (Dropline)

const ICON = svgIcon16('<circle cx="5" cy="11" r="3"/><path d="M7.5 8.5L13 3M11 5l2 2M9 7l1.5 1.5"/>');
const FOCUS_MS = 2500;

const ago = (ms) => {
  const m = Math.round(Math.abs(ms) / 60000);
  return m < 1 ? t('just now') : m < 60 ? t('{n} min ago', { n: m }) : m < 1440 ? t('{n} h ago', { n: Math.round(m / 60) }) : t('{n} d ago', { n: Math.round(m / 1440) });
};

/** B-3b8e (4b): when a Test the card does not offer yet will be there — ONE sentence, in the reader's language. */
const testWaitsLine = (w) => (w && w.code === 'repository-unknown'
  ? (w.params && w.params.host ? t('The Test is offered after the first install from {host}.', { host: w.params.host }) : t('The Test is offered after the first install from its host.'))
  : t('The Test is not offered yet'));
/** B-d073: the line, and — when the Test waits for a first install — the install form's door («Install plugin…») ON it, never a menu path. */
const testWaitsRow = (app, w) => { const d = el('div', 'plugin-detail integ-test-waits', testWaitsLine(w)); if (w && w.code === 'repository-unknown') { const door = pluginsDoor(app, { kind: 'secondary', install: true }); if (door) d.append(' ', needDoorButton(door)); } return d; };
/** The Test button's words follow `testKind` (design §14.2's closed set). */
const TEST_LABEL = {
  'credential-exchange': () => t('Test connection'),
  'shape-only': () => t('Check format (no network)'),
  'reachability': () => t('Test reachability'),
};

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** A user-action call: `fetchJson` never throws, so the `{error}` body is the
 *  failure and it must reach the user (§14.11.6). Returns null on failure. */
async function call(url, init, what) {
  const r = await fetchJson(url, init);
  // the CODE is worded (a3 i18n); a refused VALUE keeps the validator's own
  // field + rule inside the sentence — that detail no dictionary could hold
  if (!r || r.error) { showToast(t('{what} — {reason}', { what, reason: r ? routeErrorText(r) : t('server unreachable') }), { type: 'error' }); return null; }
  return r;
}
const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

/** `storeError` names WHICH file failed — the STORE (data/integrations.json,
 *  unreadable ⇒ every write refused), the secret KEY file, or (per row, r3)
 *  THIS row's stored values, which the current key file cannot open — by its
 *  `code`. The row's `why` says the fact; this line says the remedy. */
function storeErrorText(err) {
  const reason = (err && err.message) || '';
  // the CODE picks the sentence (a3 i18n); the OS/parse detail rides after it
  // only where it is the fact (an unreadable file's errno)
  if (err && err.code === 'store-unreadable') return t('The integrations store could not be read: {reason}', { reason });
  if (err && err.code === 'values-undecryptable') return t('The keys stored for this row cannot be decrypted with the current key file — restore the key file this instance had when they were entered, or clear the keys and enter them again.');
  const law = err && err.reason ? keyFileWords(err.reason, err.file) : ''; // missing ⇒ restore; damaged; unreadable (errno) — never "could not be read" for a missing file
  if (law) return law;
  return t('The secret key file could not be read: {reason}', { reason });
}
/** A row's `why` in the device's words — the store's `whyCode` + params (a3 i18n). */
const whyWords = (v, fallback) => R.credentialWhyText({ whyCode: v.whyCode, whyParams: v.whyParams, why: fallback === undefined ? v.why : fallback }, { t });

const undecryptable = (v) => !!(v.storeError && v.storeError.code === 'values-undecryptable');
/** lane vault-e2e-password-fix-r2: the store's key is the vault's and the vault is LOCKED — the row is closed, not empty and
 *  not broken: its chip says Locked, its one line is the vault's sentence with the door (never "Not configured") */
const vaultLocked = (v) => !!(v.storeError && v.storeError.reason === 'key-unreadable:vault_locked');
function sourceChip(v) {
  const chip = el('span', 'integ-chip');
  if (vaultLocked(v)) { chip.classList.add('integ-chip-bad'); chip.textContent = t('Locked'); }
  else if (undecryptable(v)) { chip.classList.add('integ-chip-bad'); chip.textContent = t('Cannot be decrypted'); }
  else if (v.source === 'user') { chip.classList.add('integ-chip-user'); chip.textContent = t('Your own'); }
  else if (v.source === 'cluster') {
    chip.classList.add('integ-chip-cluster');
    chip.textContent = v.clusterLabel ? t('Cluster default · {label}', { label: v.clusterLabel }) : t('Cluster default');
  } else { chip.classList.add('integ-chip-none'); chip.textContent = t('Not configured'); }
  if (v.why) chip.title = whyWords(v);
  return chip;
}

/** ONE card. `refresh(id)` re-fetches and re-renders just this row. */
function renderCard(app, v, { refresh, focus, setupBase = '' }) {
  const card = el('div', 'plugin-card integ-card');
  card.dataset.integ = v.id;

  // ── 1. head: label + source chip + wired-in note ──
  const head = el('div', 'plugin-head');
  const name = el('div', 'plugin-name');
  // the registry DECLARES keys; the words are the device's (a brand label
  // without an entry falls back to itself)
  name.append(el('span', null, t(v.label)), sourceChip(v));
  head.appendChild(name);
  if (v.wiredIn) head.appendChild(el('span', 'plugin-state', t('Not wired until {phase}', { phase: t(v.wiredIn) })));
  card.appendChild(head);
  // the undecryptable row says ONE sentence under its state chip (a1 I3: the
  // `why` said the same fact a second time above a chip that contradicted both)
  // (a row with a sign-in tier is not broken without a key: its line is plain, not a warning — lane dropline-connect-door)
  if (v.why && v.source === 'none' && !undecryptable(v) && !vaultLocked(v)) card.appendChild(el('div', 'plugin-detail' + (v.connect ? '' : ' plugin-cfg-warn') + ' integ-why', whyWords(v)));
  // A `cluster` answer carries a `why` only when the saved default was re-keyed
  // to the instance's only one — said on the card, not only in the chip's title.
  if (v.why && v.source === 'cluster') card.appendChild(el('div', 'plugin-detail integ-why', whyWords(v)));
  if (v.storeError) {
    const line = el('div', 'plugin-detail plugin-cfg-warn integ-why', storeErrorText(v.storeError));
    if (vaultLocked(v)) { const b = el('button', 'mounts-btn mounts-btn-primary integ-unlock', t('Unlock')); b.onclick = () => window.dispatchEvent(new CustomEvent('vs-vault-door')); line.append(' ', b); }   // the vault's door
    card.appendChild(line);
  }

  // ── 2. SETUP BLOCK, ABOVE THE FIELDS ──
  if (v.setup) {
    const setup = el('div', 'integ-setup');
    setup.appendChild(el('div', 'integ-setup-title', v.setup.title ? t(v.setup.title) : t('Before connecting')));
    if (v.setup.callbackUrl) {
      const row = el('div', 'integ-cb-row');
      row.appendChild(el('span', 'plugin-cfg-label', t('Callback URL')));
      const code = el('code', 'integ-cb-url', v.setup.callbackUrl);
      const copy = el('button', 'mounts-btn integ-copy');
      const copyLabel = el('span', null, t('Copy'));
      copy.append(icon('copy', 11), copyLabel);
      copy.title = t('Copy the callback URL');
      copy.onclick = async () => {
        await copyText(v.setup.callbackUrl);
        copyLabel.textContent = t('Copied'); copy.dataset.copied = '1';
        showToast(t('Copied: {text}', { text: v.setup.callbackUrl }));
        setTimeout(() => { copyLabel.textContent = t('Copy'); delete copy.dataset.copied; }, 1500);
      };
      row.append(code, copy);
      setup.appendChild(row);
      if (v.setup.callbackNote) setup.appendChild(el('div', 'plugin-detail', t(v.setup.callbackNote)));
    }
    if (v.setup.prerequisites && v.setup.prerequisites.length) {
      const ul = el(v.setup.ordered ? 'ol' : 'ul', 'integ-prereq');
      for (const p of v.setup.prerequisites) ul.appendChild(el('li', null, t(p)));
      setup.appendChild(ul);
    }
    card.appendChild(setup);
  }

  // ── 2b. THE CONNECT BLOCK, ABOVE THE FIELDS: the row's OAuth tier (its own status route says who is signed in, or why
  //        Connect cannot run here); a sign-in or a Disconnect re-renders this card ──
  if (v.connect) {
    const box = el('div', 'integ-connect');
    card.appendChild(box);
    fetchJson(v.connect.status).then((st) => {
      if (!st || st.error) { box.appendChild(el('div', 'plugin-detail plugin-cfg-warn', (st && st.error) || t('Server unreachable — nothing was changed'))); return; }
      renderConnectRow(box, v.connect, st, () => refresh(v.id), { app });
    });
    // lane oauth-setup-instructions: a row whose client the product registers itself (Dropline) — the setup card says
    // there is nothing to create or register, and names the address it registers (this instance's https one)
    const reg = R.rowById(v.id);
    if (reg && reg.redirect && reg.redirect.selfRegisters) card.appendChild(renderSetupCard(OS.setupCard({ kind: v.id, redirect: reg.redirect, base: setupBase }), { provider: reg.redirect.vendor }));
  }

  // ── 3. who serves this row ──
  const choice = el('div', 'integ-choice');
  const ownMode = v.source === 'user' || (v.source === 'none' && !v.clusterAvailable) || (v.source === 'none' && v.hasOwnValues) || (v.source === 'none' && !v.savedClusterKey);
  if (v.delegate && v.delegate.multi) {
    // THE ACCOUNT MODEL (2026-09-22): this pick is the DEFAULT a NEW channel
    // account is bound to — an existing account keeps the credential it was
    // minted under (its own row in the Channels panel says which)
    const lbl = el('span', 'plugin-cfg-label', t('Default for new accounts'));
    const sel = el('select', 'plugin-cfg-select integ-preset');
    for (const o of v.clusterOptions || []) { const op = el('option', null, t('Cluster preset · {label}', { label: o.label })); op.value = o.key; sel.appendChild(op); }
    const own = el('option', null, t('Use my own key')); own.value = '__own__'; sel.appendChild(own);
    sel.value = v.source === 'cluster' && v.clusterKey ? v.clusterKey : '__own__';
    if (!(v.clusterOptions || []).length) sel.title = v.clusterWhy ? R.credentialWhyText({ whyCode: v.clusterWhyCode, whyParams: v.clusterWhyParams, why: v.clusterWhy }, { t }) : '';
    sel.onchange = async () => {
      const key = sel.value === '__own__' ? null : sel.value;
      const r = await call(`/api/integrations/${encodeURIComponent(v.id)}`, json('PUT', { clusterKey: key }), t('Could not update'));
      if (r) refresh(v.id);
    };
    choice.append(lbl, sel);
    if (v.delegate.prefer && (v.clusterOptions || []).length > 1) choice.appendChild(el('span', 'plugin-cfg-hint', t('Preferred preset: {key}', { key: v.delegate.prefer })));
  } else if (v.clusterWhyCode === 'no-preset' && v.source !== 'cluster') {
    // lane ui-controls-and-bugs (the walk's plugins-integrations-16: «用集群默认» greyed beside «用我自己的 key» on a personal
    // install): no cluster preset of THIS kind exists (the store's own code — the company-words fact) ⇒ nothing to choose
    // between: no radio pair, the fields alone. A preset that was there and went ('preset-gone') keeps its radio and its why.
  } else {
    const mk = (value, label, checked, disabled, why) => {
      const wrap = el('label', 'integ-radio' + (disabled ? ' integ-radio-off' : ''));
      const r = el('input'); r.type = 'radio'; r.name = `integ-src-${v.id}`; r.value = value; r.checked = checked; r.disabled = !!disabled;
      wrap.append(r, el('span', null, label));
      if (why) wrap.appendChild(el('span', 'plugin-cfg-hint', why));
      return { wrap, r };
    };
    const cluster = mk('cluster', v.choiceWords ? t(v.choiceWords.cluster) : t('Use cluster default'), v.source === 'cluster', !v.clusterAvailable, v.clusterAvailable ? null : (v.clusterWhy ? R.credentialWhyText({ whyCode: v.clusterWhyCode, whyParams: v.clusterWhyParams, why: v.clusterWhy }, { t }) : t('no cluster default on this instance')));
    const own = mk('own', v.choiceWords ? t(v.choiceWords.own) : t('Use my own key'), v.source !== 'cluster', false, null);
    cluster.r.onchange = async () => {
      if (!cluster.r.checked) return;
      const r = await call(`/api/integrations/${encodeURIComponent(v.id)}`, json('PUT', { use: 'cluster' }), t('Could not switch to the cluster default'));
      if (r) refresh(v.id); else own.r.checked = true;
    };
    own.r.onchange = () => { if (own.r.checked) { card.dataset.ownMode = '1'; drawFields(); } };
    choice.append(cluster.wrap, own.wrap);
  }
  if (choice.childNodes.length) card.appendChild(choice);

  // ── 4. the declared fields (own mode only — a cluster row has nothing to type) ──
  const fields = el('div', 'plugin-config integ-fields');
  card.appendChild(fields);
  function drawFields() {
    fields.textContent = '';
    const show = card.dataset.ownMode === '1' || ownMode;
    if (!show) { fields.appendChild(el('div', 'plugin-detail', t('Provided by the cluster'))); return; }
    for (const f of v.fields) {
      const row = el('div', 'plugin-cfg-row integ-field');
      row.dataset.field = f.key;
      const lbl = el('span', 'plugin-cfg-label integ-field-label', t(f.label));   // a declared KEY, worded here
      row.appendChild(lbl);
      let helpLine = null;
      if (f.help) {
        // the help is an AFFORDANCE, not a paragraph under every field (a1 I4):
        // the tooltip says it on hover, a click/tap shows the line for touch
        const info = el('button', 'icon-btn integ-info');
        info.type = 'button';
        info.title = t(f.help);
        info.setAttribute('aria-label', t('Help'));
        info.appendChild(icon('info', 12));
        info.onclick = (ev) => { ev.preventDefault(); if (helpLine) helpLine.classList.toggle('integ-help-open'); };
        lbl.appendChild(info);
      }
      const isSet = !!(v.set && v.set[f.key]);
      const missing = (v.missing || []).includes(f.key);
      const editor = () => {
        // lane engine-distribution: a several-line value (an ssh deploy key) is a text box — an input would drop its line breaks
        const inp = f.multiline ? el('textarea', 'plugin-cfg-flags integ-input integ-input-multiline') : el('input', 'plugin-cfg-flags integ-input');
        if (f.multiline) { inp.rows = 5; inp.spellcheck = false; inp.wrap = 'off'; } else inp.type = f.secret ? 'password' : 'text';
        inp.placeholder = f.placeholder || '';
        inp.autocomplete = 'off';
        if (!f.secret && isSet) inp.value = v.values[f.key] || '';
        const save = el('button', 'mounts-btn mounts-btn-primary', t('Save'));
        const cancel = el('button', 'mounts-btn', t('Cancel'));
        const wrap = el('span', 'integ-editing');
        wrap.append(inp, save, cancel);
        const done = () => { wrap.remove(); staticView(); if (card.dataset.stale === '1') { delete card.dataset.stale; refresh(v.id); } };
        cancel.onclick = done;
        save.onclick = async () => {
          const r = await call(`/api/integrations/${encodeURIComponent(v.id)}`, json('PUT', { values: { [f.key]: inp.value } }), t('Could not save'));
          if (!r) return;
          // The OPEN EDITOR is exactly what `refreshOne` defers on (it must
          // not tear a field out from under a user mid-typing), so it is
          // retired BEFORE the re-render is asked for — with it still in the
          // DOM, neither this refresh nor the broadcast's ever repainted the
          // row, and the mask + chip stayed stale after every Save (measured
          // in headless chrome, test-integrations-ui ③).
          wrap.remove(); delete card.dataset.stale;
          showToast(t('Saved'));
          refresh(v.id);
        };
        inp.onkeydown = (e) => { if (!f.multiline && enterSubmits(e)) save.onclick(); if (e.key === 'Escape') done(); };
        row.appendChild(wrap);
        inp.focus();
      };
      let staticEl = null;
      const staticView = () => {
        if (staticEl) staticEl.remove();
        staticEl = el('span', 'integ-field-value');
        if (f.secret) {
          // the MASK is monospace (it is a value); an unset secret is a plain "Not set" like any other field (round 2, the light Gmail card)
          const m = isSet ? el('code', 'integ-mask', (v.masked && v.masked[f.key]) || '••••') : el('span', 'integ-plain', t('Not set'));
          const btn = el('button', 'mounts-btn integ-replace', isSet ? t('Replace') : t('Set'));
          btn.onclick = () => { staticEl.remove(); staticEl = null; editor(); };
          staticEl.append(m, btn);
        } else {
          // lane lg-remote-hardening: a several-line value that is not a secret (the plugin-git row's host keys — public keys,
          // ~300 characters a line) shows its first line and how many more; the whole text is the tooltip and the editor's
          const lines = isSet && f.multiline ? String(v.values[f.key]).split('\n').map((x) => x.trim()).filter(Boolean) : null;
          const shown = lines && lines.length ? (lines[0].length > 64 ? lines[0].slice(0, 64) + '…' : lines[0]) + (lines.length > 1 ? ` (+${lines.length - 1})` : '') : null;
          const val = el('span', 'integ-plain', isSet ? (shown != null ? shown : v.values[f.key]) : t('Not set'));
          if (shown != null) val.title = String(v.values[f.key]);
          const btn = el('button', 'mounts-btn integ-replace', isSet ? t('Edit') : t('Set'));
          btn.onclick = () => { staticEl.remove(); staticEl = null; editor(); };
          staticEl.append(val, btn);
        }
        if (missing) staticEl.appendChild(el('span', 'integ-missing', t('required')));
        row.appendChild(staticEl);
      };
      staticView();
      if (f.help) { helpLine = el('div', 'plugin-cfg-hint integ-help', t(f.help)); row.appendChild(helpLine); }
      fields.appendChild(row);
    }
    // the trim rule ONCE per card (it used to ride on every field's help — a1 §2.8 I4)
    fields.appendChild(el('div', 'plugin-cfg-hint integ-help integ-trim-note', t(R.TRIM_NOTE)));
  }
  drawFields();

  // ── 5. Test + verdict + caveat (ALWAYS together) ──
  const actions = el('div', 'plugin-actions integ-actions');
  const testBtn = el('button', 'mounts-btn integ-test', (TEST_LABEL[v.testKind] || TEST_LABEL['shape-only'])());
  testBtn.title = v.testDescribe ? t(v.testDescribe) : '';
  const result = el('div', 'integ-test-result');
  // B-0248's next part (r2581 (3)): the decision Test's own sentence for a reservation that did not land (src/server/decision-engine.js TEST_RESERVATION_WORDS)
  const TEST_WORDS = () => ({ 'the LLM plugin\'s record of what it spent today could not be read — nothing was spent; try again in a few minutes (it reads it again by itself)': t('the LLM plugin\'s record of what it spent today could not be read — nothing was spent; try again in a few minutes (it reads it again by itself)'), 'the LLM plugin\'s saved answers could not be read — nothing was spent; try again in a few minutes (it reads them again by itself)': t('the LLM plugin\'s saved answers could not be read — nothing was spent; try again in a few minutes (it reads them again by itself)'),   // B-f276 family (r4121 (b)): the judge's held stores, the drafter card's sentence
    'the call was not sent: its spending line could not be written to the data folder — nothing was charged; test again once the storage writes': t('the call was not sent: its spending line could not be written to the data folder — nothing was charged; test again once the storage writes') });
  const drawVerdict = (ok, testedAt, error, said = null) => {   // `said` (row B-1fa0, r12908): the provider's own short words, at the Test's press alone — never stored
    result.textContent = '';
    if (ok === null || ok === undefined) { result.appendChild(el('span', 'plugin-detail', t('Not tested yet'))); }
    else {
      const line = el('div', 'integ-verdict-line');
      line.appendChild(el('span', 'integ-verdict ' + (ok ? 'integ-ok' : 'integ-bad'), ok ? t('Passed') : t('Failed')));
      if (testedAt) line.appendChild(el('span', 'plugin-detail', '· ' + ago(Date.now() - testedAt)));
      if (!ok && error) line.appendChild(el('span', 'plugin-detail plugin-cfg-warn integ-test-error', '— ' + (TEST_WORDS()[error] || error)));   // OUR sentences in the person's language; a vendor's words verbatim
      if (!ok && typeof said === 'string' && said) line.appendChild(el('span', 'plugin-detail integ-test-said', t('The provider’s own words: «{words}»', { words: said.slice(0, 200) })));   // as text (el: textContent)
      result.appendChild(line);
    }
    if (v.testCaveat) result.appendChild(el('div', 'plugin-detail integ-caveat', t(v.testCaveat)));
  };
  drawVerdict(v.lastOk, v.testedAt, v.lastError);
  testBtn.onclick = async () => {
    testBtn.disabled = true; const was = testBtn.textContent; testBtn.textContent = t('Testing…');
    try {
      const r = await fetchJson(`/api/integrations/${encodeURIComponent(v.id)}/test`, { method: 'POST' });
      // B-3b8e (4b): a Test pressed on a card drawn before what it waits for went (a repository uninstalled) — the one sentence
      // says when it will be there, and the card is drawn again from the server's view (no Test button)
      if (r && r.code === 'test-waits') { result.textContent = ''; result.appendChild(testWaitsRow(app, r.detail)); refresh(v.id); return; }
      if (!r || (r.error && r.ok !== false && !('testedAt' in r))) {
        // a REFUSAL (not-wired / no runner / 503): it is a line on the card, not a verdict
        result.textContent = '';
        // OUR sentence (worded by code) under its own class: `.integ-test-error` is the runner's / vendor's verbatim, which the i18n census excuses by path
        result.appendChild(el('div', 'plugin-detail plugin-cfg-warn integ-test-refusal', t('Test could not run — {reason}', { reason: r ? routeErrorText(r) : t('server unreachable') })));
        if (v.testCaveat) result.appendChild(el('div', 'plugin-detail integ-caveat', t(v.testCaveat)));
        return;
      }
      drawVerdict(!!r.ok, r.testedAt || Date.now(), r.error || null, r.detail && typeof r.detail.said === 'string' ? r.detail.said : null);
    } finally { testBtn.disabled = false; testBtn.textContent = was; }
  };
  // B-3b8e (4b — the coordinator's ruling: no door that can only refuse): a Test its consumer says cannot run yet is not drawn;
  // the card says, in one sentence, when it will be there
  if (v.testWaits) actions.appendChild(testWaitsRow(app, v.testWaits));
  else actions.appendChild(testBtn);
  if (v.hasOwnValues) {
    const clear = el('button', 'mounts-btn mounts-btn-danger integ-clear', t('Clear my keys'));
    clear.onclick = async () => {
      const yes = await showConfirmDialog({ title: t('Clear my keys'), message: t('Clear the keys you entered for {label}? The row falls back to the cluster default when one exists.', { label: v.label }), confirmText: t('Clear'), danger: true });
      if (!yes) return;
      const r = await call(`/api/integrations/${encodeURIComponent(v.id)}`, { method: 'DELETE' }, t('Could not clear'));
      if (r) { showToast(t('Keys cleared')); refresh(v.id); }
    };
    actions.appendChild(clear);
  }
  card.append(actions, result);

  // ── 6. where this key is used — a human phrase the row DECLARES (`usedBy`),
  //      never a source path (a1 §2.8 I1); the docs line only when it is a
  //      link a user can open (a repo path is a developer's, not a user's) ──
  const used = el('div', 'plugin-detail integ-used');
  used.textContent = v.usedBy
    ? t(v.usedBy)
    : (v.consumers && v.consumers.length ? t('Used by this instance') : t('Not wired until {phase} — this card only stores the values.', { phase: v.wiredIn ? t(v.wiredIn) : '?' }));
  card.appendChild(used);
  if (v.docs && /^https?:\/\//.test(v.docs)) {
    const d = el('div', 'plugin-detail');
    const a = el('a', 'integ-docs', t('Vendor documentation'));
    a.href = v.docs; a.target = '_blank'; a.rel = 'noopener';
    d.appendChild(a);
    card.appendChild(d);
  }

  if (focus === v.id) {
    card.classList.add('integ-focus');
    setTimeout(() => card.classList.remove('integ-focus'), FOCUS_MS);
  }
  return card;
}

/** Open (or focus) THE window; `focus` scrolls to and highlights one card. */
export function openIntegrationsWindow(app, opts = {}) {
  const focus = opts.focus || null;
  for (const [, w] of app.wm.windows) {
    if (w.type === 'integrations') {
      app.wm.revealWindow(w.id, { replay: !!opts.syncId });
      if (focus && w._integFocus) w._integFocus(focus);
      return w;
    }
  }
  const winInfo = app.wm.createWindow({ title: t('Integrations & keys'), type: 'integrations', syncId: opts.syncId, openSpec: { action: 'openIntegrations', focus }, width: 720, height: 560 });
  const shell = el('div', 'integ-win');
  const bar = el('div', 'jobs-toolbar');
  bar.appendChild(el('span', 'jobs-summary', t('Your own key wins over the cluster default. Secrets are never shown again after saving — only replaced.')));
  // THE COMPANY PRESETS LINE (lane cluster-presets, P3): source + freshness,
  // "none — ask your admin" instead of an empty choice; patched in place on
  // every `cluster-presets-updated` (the server pushes the recomputed summary).
  const presetsBox = el('div', 'integ-presets');
  let lastPresets = null;
  function drawPresets(summary) {
    if (summary === undefined) summary = lastPresets; else lastPresets = summary;
    presetsBox.textContent = '';
    if (!summary) return;
    const line = PL.presetsLine(summary, { t, ago });
    const main = el('div', 'plugin-detail integ-presets-line' + (line.none ? ' integ-presets-none' : ''), line.text);
    if (summary.dir) main.title = t('Read from {dir} — it updates without a restart.', { dir: summary.dir });
    presetsBox.appendChild(main);
    for (const e of line.errors) presetsBox.appendChild(el('div', 'plugin-detail plugin-cfg-warn integ-presets-err', e));
  }
  const root = el('div', 'jobs-body integ-body');
  shell.append(bar, presetsBox, root);
  winInfo.content.appendChild(shell);

  let pendingFocus = focus;
  const cards = new Map();
  let setupBase = '';   // lane oauth-setup-instructions: this instance's https base (the kinds digest's oauthSetup.base)

  function scrollTo(id) {
    const card = cards.get(id);
    if (!card) return false;
    card.classList.add('integ-focus');
    setTimeout(() => card.classList.remove('integ-focus'), FOCUS_MS);
    try { card.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch { card.scrollIntoView(); }
    return true;
  }
  winInfo._integFocus = (id) => { if (!scrollTo(id)) pendingFocus = id; };

  async function refreshOne(id) {
    const r = await fetchJson(`/api/integrations/${encodeURIComponent(id)}`);
    if (!r || !r.integration) return;
    const old = cards.get(id);
    if (old && old.querySelector('.integ-editing')) { old.dataset.stale = '1'; return; }
    const fresh = renderCard(app, r.integration, { refresh: refreshOne, focus: null, setupBase });
    if (old) old.replaceWith(fresh); else (root.querySelector(`.integ-group[data-group="${R.groupOf(id)}"]`) || root).appendChild(fresh);
    cards.set(id, fresh);
  }

  /** lane oauth-setup-instructions: THE SETUP CARDS — one per account type whose registry row declares `redirect` (the
   *  channels kinds digest's `oauthSetup`): a person's own app folded under one line, then each company preset's card. */
  function setupCards(kinds) {
    const out = [];
    for (const k of kinds || []) {
      const row = k && k.integration ? R.rowById(k.integration) : null;
      const own = setupModelOf(k);
      if (!row || !own) continue;
      const provider = providerOfRow(row);
      const card = el('div', 'plugin-card integ-setup-card');   // not an `integ-card`: no registry row of the window's census
      card.dataset.integSetup = k.kind;
      const head = el('div', 'plugin-head');
      const name = el('div', 'plugin-name');
      name.append(el('span', null, t(k.label || row.label)), el('span', 'integ-chip integ-chip-none', t('Sign-in setup')));
      head.appendChild(name);
      card.appendChild(head);
      const fold = el('details', 'oauth-setup-fold');
      fold.dataset.kind = k.kind; fold.dataset.who = 'custom';
      fold.append(el('summary', 'plugin-detail', t(OS.WORDS.fold, { provider })), renderSetupCard(own, { provider }));
      card.appendChild(fold);
      for (const p of k.presets || []) {
        const pm = setupModelOf(k, { preset: p });
        if (!pm) continue;
        const pf = el('details', 'oauth-setup-fold');
        pf.dataset.kind = k.kind; pf.dataset.who = 'preset'; pf.dataset.preset = p.key;
        pf.append(el('summary', 'plugin-detail', t('Company app: {name}', { name: p.label || p.key })), renderSetupCard(pm, { provider }));
        card.appendChild(pf);
      }
      // lane channel-row-notices: the push lane's steps (an account row's ⓘ points here) — the type's own declaration
      const pushFold = pushSetupFold(k);
      if (pushFold) card.appendChild(pushFold);
      out.push(card);
    }
    return out;
  }

  async function render() {
    // lane oauth-setup-instructions: the channels kinds digest beside the rows (the setup cards' facts) — a failed read
    // draws no setup card, never a broken window
    const [r, ch] = await Promise.all([fetchJson('/api/integrations'), fetchJson('/api/channels?scope=accounts')]);
    const kinds = ch && !ch.error && Array.isArray(ch.kinds) ? ch.kinds : [];
    setupBase = (kinds.find((k) => k && k.oauthSetup) || { oauthSetup: { base: '' } }).oauthSetup.base || '';
    root.textContent = '';
    cards.clear();
    if (!r || r.error || !Array.isArray(r.integrations)) {
      const e = el('div', 'jobs-empty', (r && r.error) || t('Could not load integrations — the server did not answer.'));
      e.style.color = 'var(--red)';
      root.appendChild(e);
      const again = el('button', 'mounts-btn', t('Retry')); again.onclick = render; root.appendChild(again);
      return;
    }
    drawPresets(r.presets || null);
    if (r.storeError) root.appendChild(el('div', 'plugin-detail plugin-cfg-warn', storeErrorText(r.storeError)));
    // one section per group in R.GROUPS order; a row this page's registry cannot place (a newer server) still draws, last
    const byGroup = new Map();
    for (const v of r.integrations) { const g = R.groupOf(v.id); if (!byGroup.has(g)) byGroup.set(g, []); byGroup.get(g).push(v); }
    const setups = setupCards(kinds);
    for (const g of [...R.GROUPS, null]) {
      const extra = g === 'communication' ? setups : [];
      if (!byGroup.has(g) && !extra.length) continue;
      let box = root;
      if (g) {
        box = el('div', 'integ-group');
        box.dataset.group = g;
        box.appendChild(el('div', 'jobs-sec-head integ-group-head', t(R.GROUP_WORDS[g])));
        root.appendChild(box);
      }
      for (const c of extra) box.appendChild(c);
      for (const v of byGroup.get(g) || []) {
        const card = renderCard(app, v, { refresh: refreshOne, focus: null, setupBase });
        cards.set(v.id, card);
        box.appendChild(card);
      }
    }
    if (pendingFocus) { const id = pendingFocus; pendingFocus = null; scrollTo(id); }
  }
  render();

  // Live: another client's change re-renders that one card (never a fetch of
  // everything for one row). Removed BY NAME when the window closes.
  const off = app.ws.onGlobal((msg) => {
    if (msg && msg.type === 'integrations-updated' && msg.id) refreshOne(msg.id);
    else if (msg && msg.type === 'cluster-presets-updated') drawPresets(msg.presets || null);
  });
  // "updated 2 min ago" ages while the window is open (a minute tick, cleared with the window)
  const ageTick = setInterval(() => { if (lastPresets && lastPresets.updatedAt) drawPresets(); }, 60000);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => clearInterval(ageTick));
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { off?.(); } catch {} });
  return winInfo;
}

registerWindowType({
  type: 'integrations', label: t('Integrations & keys'), singleton: true, icon: ICON,
  action: 'openIntegrations',
  replay: (app, spec, { syncId } = {}) => app.openIntegration(spec && spec.focus, { syncId }),
});

// Under System ▸, beside the password — both are secrets (lane integrations-menu-home, owner 2026-10-13: the window
// holds browser and plugin keys too, so a key store is a system thing, not Communication's).
registerMenuItem({
  menu: 'gear', parent: 'system', order: 55, icon: ICON, // gear-menu.js head 'system'; Backup & migrate… 50 · this 55 · Change password… 60
  label: () => t('Integrations…'),
  run: (c) => c.app.openIntegration(),
});
