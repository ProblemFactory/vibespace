// WHAT CHANGED, THEN THE DECISION (row B-44c1, 主开发 r18549 / r18553): every «Update…» of a plugin opens this dialog. It asks the hub for the package an
// update would take NOW (POST …/whats-new) and says: from which version to which, what its author wrote, the rights it asks for that the installed one did
// not, the kernel it brings, what keeps running. The press names that package by its fingerprint (`expect`): if the source has moved on since, the hub changes
// nothing and the dialog is drawn anew. «Agree and update» IS the consent to the rights listed here: the hub writes the same record as the consent dialog's
// press, for exactly this package. The notes are ANOTHER PERSON'S TEXT: the hub cleaned and cut them; they are drawn as text alone (changelog-entry.js).
import { createModalShell, fetchJson, showToast, escHtml, heldWordsOf } from './utils.js';
import { t, resolveLang } from './i18n.js';
import { changelogEntryEl } from './changelog-entry.js';
import { whyWords, overWords } from './plugin-news-ui.js';

const JSON_HDR = { 'Content-Type': 'application/json' };
const sizeWords = (b) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1048576))} MB`);

/** the rights as the consent dialog lists them: the ONE drawing of capabilitySummary's items (plugins-ui.js `_pluginConsentDialog` and this dialog) */
export const capsListHtml = (items) => `<ul class="plugin-caps-list">${items.map((it) => `<li class="plugin-cap plugin-cap-${escHtml(it.id)}">${escHtml(t(it.text, it.params || {}))}</li>`).join('')}</ul>`;
/** does one of these rights reach past the sandbox? — the consent dialog's warning is said for it */
export const capsRisky = (items) => items.some((it) => it.id === 'client-module' || it.id === 'child-process');
export const riskWords = () => t('Trusted code has the same power as VibeSpace itself. There is no undo beyond disabling it.');

// THE UPDATES THIS PAGE HAS ASKED FOR and not heard the end of. Kept here and not on a button: a dialog may be closed while its update goes on, and every
// push redraws the rows. Such a plugin's «Update…» is off and says why (B-db5d).
const going = new Set(), listeners = new Set();
export const updateGoing = (id) => going.has(id);
export const onUpdateGoing = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const setGoing = (id, on) => { if (on) going.add(id); else going.delete(id); for (const fn of [...listeners]) fn(id); };

/** PURE of the page: the hub's facts → what the dialog says.
 *  → {head, tag, over: a higher version that cannot be used here, source, notes: {title, entries, more}, before: [{tone, title, caps?, text, warn?}], go: {label, consent} | null, skip: key | null} */
export function updateWords(f) {
  const v = { version: f.version, have: f.have || '?', needs: f.needs || '' };
  const fresh = !f.unchanged && f.state !== 'none', up = f.state === 'new';   // (`none`: another commit of the same files is nothing new)
  const head = !fresh ? v.have : f.state === 'same' ? t('New content, still {version}', v) : `${v.have} → ${v.version}`;
  const tag = !fresh ? t('Latest version') : f.tooOld || f.bar ? '' : up ? t('Update available') : f.state === 'lower' ? t('A lower version') : '';
  const n = f.notes || { kind: 'none', entries: [], more: 0 }, before = [];
  const title = !fresh ? t('You already have what its source holds.')
    : n.kind === 'none' || !n.entries.length ? t('This plugin gives no notes about what changed.')
      : n.kind === 'commits' ? (n.since ? t('This plugin gives no notes. The titles of the changes since yours:') : t('This plugin gives no notes. The titles of its newest changes:')) : t('What its author wrote about it');
  if (fresh && !f.tooOld && !f.bar) {
    const caps = f.rights.length ? f.rights : f.consent ? f.asks : [];
    if (caps.length) before.push({ tone: 'warn', caps, warn: capsRisky(caps) ? riskWords() : '',
      title: !f.rights.length ? t('What it may do has changed. It asks for:') : f.rights.length === 1 ? t('It asks for one more right') : t('It asks for {n} more rights', { n: f.rights.length }),
      text: f.consent || f.enabled ? '' : f.asked ? t('It is turned off now. You are asked to agree when you turn it on.') : t('It is turned off now.') });
    const k = f.kernel;
    if (k && k.same) before.push({ tone: '', title: t('The browser kernel stays the same'), text: t('Nothing large is downloaded, and browsers that run now go on.') });
    else if (k) {
      before.push({ tone: k.enough ? '' : 'warn', title: k.bytes ? t('It brings a new kernel, a download of {size}', { size: sizeWords(k.bytes) }) : t('It brings a new kernel'),
        text: [k.first ? t('It is downloaded when its browser starts the first time.') : t('It is downloaded in the background when its browser starts next; the old one is used until then.'),
          k.free == null ? '' : k.enough ? t('The disk has {size} free.', { size: sizeWords(k.free) }) : t('The disk has only {size} free: that is too little to unpack it, so the old kernel would stay.', { size: sizeWords(k.free) })].filter(Boolean).join(' ') });
      if (k.inUse) before.push({ tone: '', title: t('A browser that runs now keeps the old kernel'), text: t('It takes the new one at its next start. Nothing is interrupted.') });
    }
    if (f.runs) before.push({ tone: '', title: t('The plugin stops for a few seconds'), text: t('Only when the new version is ready. If it cannot be fetched, nothing is touched.') });
  }
  const go = !fresh || f.tooOld || f.bar ? null : { consent: !!f.consent, label: f.state === 'same' ? (f.consent ? t('Agree and update') : t('Update'))
    : up ? (f.consent ? t('Agree and update to {version}', v) : t('Update to {version}', v)) : (f.consent ? t('Agree and install {version}', v) : t('Install {version}', v)) };
  return { head, tag, source: f.source ? t('Source: {source}', { source: f.source }) : '', notes: { title, entries: fresh ? n.entries.map((e) => ({ ...e, lang: n.lang || '' })) : [], more: fresh && n.more ? (n.kind === 'commits' ? t('and {n} more', { n: n.more }) : t('The notes are longer than what is shown here.')) : '' },
    before, tooOld: f.bar ? overWords({ version: f.version, ...f.bar }) : f.tooOld ? t('Version {version} needs VibeSpace {needs} or later', v) : '', over: f.over ? overWords(f.over) : '', go, skip: up && !f.tooOld && !f.bar && !f.skipped ? f.key : null };
}

/** «Update…» of a plugin, from its row or its For-you item. Resolves when the dialog has been drawn once */
export async function openPluginUpdateDialog(app, id) {
  const row = () => (app.pluginClient?.manifests || []).find((p) => p && p.id === id) || { id };
  const name = row().label || id, url = (what) => `/api/plugins/manifests/${encodeURIComponent(id)}/${what}`;
  const { body, close } = createModalShell({ id: 'plugin-update-dialog', title: t('Update “{name}”', { name }), bodyClass: 'plugin-update-body', minWidth: 'min(560px, 92vw)', escapeToClose: true, kind: 'decision' }); // decision: a consent to the package that is shown
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  const button = (cls, text, onclick) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = onclick; return b; };
  const why = (r) => heldWordsOf(r) || whyWords(r.code, !!(row().install && row().install.credential)) || r.error;
  const SILENT = t('VibeSpace did not answer. Try again in a moment.');   // (fetchJson's null: this page did not reach the hub)
  const actions = (...bs) => { const a = el('div', 'dialog-actions plugin-update-actions'); a.append(...bs); return a; };
  const post = (what, doc) => fetchJson(url(what), { method: 'POST', headers: JSON_HDR, body: JSON.stringify(doc) });

  const load = async (moved = false) => {
    body.replaceChildren(el('div', 'empty-hint', t('Reading what changed…')));
    const f = await post('whats-new', { lang: resolveLang() });
    if (!body.isConnected) return;   // closed while it was read
    if (!f || f.error) {
      const said = el('div', 'plugin-cfg-warn', !f ? SILENT : f.over ? overWords(f.over) : t('Could not read what changed: {why}', { why: why(f) })); said.setAttribute('role', 'alert');
      const over = !!f && ((!!f.over && !f.again) || ['plugin_gone', 'no_update_here', 'updated_by_cluster'].includes(f.code));   // asked again it says the same
      body.replaceChildren(said, actions(button('mounts-btn', t('Close'), () => close()), ...(over ? [] : [button('mounts-btn mounts-btn-primary', t('Try again'), () => load())])));
      return;
    }
    draw(f, moved);
  };
  const draw = (f, moved) => {
    const w = updateWords(f), parts = [];
    if (moved) { const m = el('div', 'plugin-cfg-warn plugin-update-moved', t('Its source has changed since you looked. Nothing was installed; this is what it holds now.')); m.setAttribute('role', 'alert'); parts.push(m); }
    const head = el('div', 'ucl-head', w.head); if (w.tag) head.append(el('span', w.go ? 'gs-ver-new ucl-newtag' : 'ucl-newtag ucl-latesttag', w.tag));
    parts.push(head);
    if (w.over) parts.push(el('div', 'ucl-sub plugin-update-over', w.over));
    if (w.source) parts.push(el('div', 'ucl-sub plugin-update-source', w.source));
    parts.push(el('div', 'ucl-sub', w.notes.title));
    if (w.notes.entries.length) { const l = el('div', 'ucl-list'); for (const e of w.notes.entries) l.append(changelogEntryEl(e)); if (w.notes.more) l.append(el('div', 'ucl-sub', w.notes.more)); parts.push(l); }
    if (w.before.length) {
      parts.push(el('h4', 'plugin-update-before', t('Before you update')));
      const ul = el('ul', 'plugin-update-facts');
      for (const b of w.before) {
        const li = el('li', b.tone ? `is-${b.tone}` : ''); li.append(el('b', '', b.title));
        if (b.caps) { const c = el('div'); c.innerHTML = capsListHtml(b.caps); li.append(c); }
        if (b.warn) li.append(el('div', 'plugin-cfg-warn', b.warn));
        if (b.text) li.append(el('div', 'plugin-update-fact', b.text));
        ul.append(li);
      }
      parts.push(ul);
    }
    if (w.tooOld) parts.push(el('div', 'plugin-cfg-warn', w.tooOld));
    if (w.go) parts.push(el('div', 'plugin-cfg-hint', t('What is installed is exactly what you see here. If its source changes before you press, you are shown it anew first.')));
    const said = el('div', 'plugin-update-said'); said.setAttribute('role', 'status');
    const cancel = button('mounts-btn', w.go ? t('Cancel') : t('Close'), () => close()), bs = [cancel];
    if (w.skip) bs.unshift(button('mounts-btn plugin-update-skip', t('Skip this version'), async () => {
      busy(); const r = await post('skip', { key: w.skip });
      if (r?.ok) { close(); return; }
      free(); say(heldWordsOf(r) || (r?.code === 'news_moved_on' ? t('Something else was found since. Look at the plugin’s row.') : r ? r.error || t('Failed') : SILENT), true);
    }));
    if (w.go) bs.push(button('mounts-btn mounts-btn-primary plugin-update-go', w.go.label, () => go(f, w)));
    const acts = () => bs.filter((b) => b !== cancel), busy = () => { for (const b of acts()) b.disabled = true; }, free = () => { for (const b of acts()) b.disabled = false; };   // while a press is on its way
    const say = (text, bad = false) => { said.className = `plugin-update-said${bad ? ' plugin-cfg-warn' : ' plugin-cfg-hint'}`; said.textContent = text; };
    /** …and one whose record could not be saved says so: the agreement holds until VibeSpace starts again (B-574d: a write that failed is never silent) */
    const updated = (r) => {
      const v = { id: name, version: r.plugin?.version || f.version };
      if (r.unsaved) showToast(t('{id} is at {version} now, but the plugin list could not be saved on the server. After its next start VibeSpace may ask you to agree again.', v), { type: 'error' }); else showToast(t('Updated {id} to {version}', v));
    };
    const go = async () => {
      busy(); say(t('Updating {id}…', { id: name })); cancel.textContent = t('Close');   // closed: the update goes on, its end is a toast
      setGoing(id, true);
      const r = await post('update', { expect: f.print, consent: w.go.consent });
      setGoing(id, false);
      const gone = !body.isConnected;
      if (r && !r.error) { app.pluginClient?.refresh?.(); if (!gone) close(); updated(r); return; }
      if (r?.code === 'plugin_moved_on' && !gone) { load(true); return; }
      const text = !r ? t('VibeSpace did not say how the update ended. Look at the plugin’s row.') : `${t('Could not update: {why}', { why: why(r) })}${r?.kept ? ` ${t('The version you have was not touched and goes on.')}` : ''}`;
      if (gone) { showToast(text, { type: 'error' }); return; }
      free(); cancel.textContent = t('Cancel'); say(text, true);
    };
    // the text scrolls; the presses, and what became of one, stand below it in a place of their own
    const text = el('div', 'plugin-update-text'), foot = el('div', 'plugin-update-foot'); text.append(...parts); foot.append(said, actions(...bs));
    body.replaceChildren(text, foot);
  };
  await load();
}
