// THE THIRD-PARTY PROVIDERS IN A ROSTER (lane lg-providers, B-d578 U5 — design q-045 §3 «花名册行»): under a harness's
// account roster in Manage agents, one row per provider that serves this harness — its name, ••••<last four>, its model,
// the line «no usage reading · paid by use · tested …», and ⋯: Test · Models… · Rename · New key · Remove. The doors are
// /api/providers (src/routes/providers.js); this file draws and asks, it decides nothing.
import { t } from './i18n.js';
import { agoText, createModalShell, escHtml, fetchJson, showConfirmDialog, showContextMenu, showInputDialog, showToast } from './utils.js';
import { VERDICT_WORDS, refusalWords } from '../provider-test-model.js';
import { KEY_ERRORS, conversationsOn } from '../model-providers.js';
import { openAccountModelsDialog } from './account-models.js';
import { nameHelpers } from './browser-who-dialog.js';
import { backendFeatureCaps, createBackendIconHtml, getBackendMeta } from './agent-meta.js';
import { openProviderWizard } from './provider-wizard.js';
import { UI_ICONS } from './icons.js';
import { enterSubmits } from './chat-enter-keys.js';
import { linePress, wireHeadFold } from './account-folds.js';
import { whoPress, whoSetHtml, wireWhoSet } from './who-set.js';   // row B-6631: who set a value, and when
import { byName, convsHtml, drawnFor, flagPress, iconButton, paysHtml, rowHeadHtml, rowHtml, wireHead } from './program-cards.js';
import { keepNoteField, notePress, noteWriter } from './account-note.js';
import { techFold } from './plain-words.js';   // (r3106 (2)) the damaged list's kept bytes, named in the one fold door   // the name a conversation wears in the sidebar (the remove confirm names it so)

/** the page's live conversations with the names the SIDEBAR shows them by → [{ accountId, name }] (the remove confirms read it) */
export function namedLiveRows(app) {
  const sb = (app && app.sidebar) || {};
  let names = null;
  try { names = nameHelpers(app); } catch { names = null; }
  return (Array.isArray(sb._webuiSessions) ? sb._webuiSessions : []).map((s) => ({ accountId: s && s.accountId, name: (names && (() => { try { return names.nameOfLive(s); } catch { return ''; } })()) || (s && s.name) || '' }));
}
/** the sentence both remove doors add — the roster's Remove… and the Vault window's (one wording) — or '' when none runs on it */
export function runningOnWords(rows, providerId) {
  const on = conversationsOn(rows, providerId);
  return on.n ? ' ' + t('Running on it now: {names}', { names: on.names.join(', ') + (on.more ? ' ' + t('and {n} more', { n: on.more }) : '') }) : '';
}
/** THE REMOVE CONFIRM — ONE for both doors: the roster's Remove… (`p` = the provider's row, { id, label }) and the Vault window's
 *  Remove of «Model provider key · <name>» (`p` = its row, { entry: 'provider:<id>', label }: the provider is named by the part
 *  after the kind, never «Model provider key · …» as a name); `rows` = namedLiveRows(app) → { title, message, confirm } */
/** the Test's toast words (exported: the Test door's leg drives it): the verdict's words, or the refusal's with the file filled
 *  (refusalWords — the wizard's row says the same) */
export const testToastWords = (x) => (x && x.ok ? t(VERDICT_WORDS[x.verdict] || x.verdict) : refusalWords(x, t, 'failed'));
export function providerRemoveWords(p, rows, after = () => '') {   // `after(id)`: what becomes of the new conversations that start on it (manage-agents.js _afterWords)
  const vaultRow = !!p && typeof p.entry === 'string' && p.entry.startsWith('provider:');
  const id = vaultRow ? p.entry.slice('provider:'.length) : String((p && p.id) || '');
  const raw = String((p && p.label) || '');
  const name = vaultRow && raw.includes(' · ') ? raw.slice(raw.indexOf(' · ') + 3) : raw;
  return {
    title: t('Remove the model provider "{name}"?', { name: name || id }),
    message: t('Its key leaves the vault and the provider leaves every agent\'s account list. Conversations already running on it keep working until they restart.') + runningOnWords(rows, id) + after(id),
    confirm: t('Remove'),
  };
}

// the roster's own ⋯ (manage-agents ROSTER_ICONS.DOTS, the same marks — not imported: manage-agents imports this file)
const DOTS = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="3" cy="8" r="1.3" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.3" fill="currentColor" stroke="none"/><circle cx="13" cy="8" r="1.3" fill="currentColor" stroke="none"/></svg>';
const STAR = (fill) => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .8 4.3L8 11.6 4.1 13.6l.8-4.3-3.1-3 4.3-.6z"${fill ? ' fill="currentColor"' : ''}/></svg>`, STAR_F = STAR(true), STAR_O = STAR(false);
const KEY = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="9" r="2.6"/><path d="M7.4 8.2 14 3M11.5 5.2l1.6 1.6M13 3.7l1.6 1.6"/></svg>';   // (a key, as the keys of the programs' own cards)
const send = (url, method, body) => fetchJson(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
const words = (r) => (r && Array.isArray(r.errors) && r.errors.length ? r.errors.map((e) => t(KEY_ERRORS[e.code] || e.code)).join(' · ') : t((r && r.error) || 'Something went wrong'));

/** the person's own note on a third party's key: kept on the key's record, as an account's is on its own → true once the hub has it */
async function saveNote(id, note) {
  const x = await send(`/api/providers/${encodeURIComponent(id)}`, 'PATCH', { note }).catch(() => null); if (x && x.ok) return true;
  showToast(t('Could not save the note — {reason}', { reason: x ? words(x) : t('server unreachable') }), { type: 'error' }); return false;
}

/** what left the row: the key's end, that it is paid by use, and its newest test, whichever agent that was with (also one that may not use the key now) → { line: [words], failed: [words]: a test that failed is an icon on the row } */
function rowFacts(p, nameOf) {
  const all = Object.entries(p.tested || {}).filter(([, x]) => x && x.verdict).sort(([, a], [, b]) => (b.at || 0) - (a.at || 0)), bad = all.filter(([b, x]) => x.verdict !== 'ok' && canUse(p, b)), good = all.find(([, x]) => x.verdict === 'ok');
  return { line: [p.tail ? '••••' + p.tail : '', t('paid by use'), good && !bad.length ? t('tested {ago}', { ago: agoText(good[1].at) }) : all.length ? '' : t('not tested yet')].filter(Boolean), failed: bad.map(([b, x]) => t('last test with {program}: {words}', { program: nameOf[b] || b, words: t(VERDICT_WORDS[x.verdict] || x.verdict) })) };
}

/** a new key, typed once into a password field (never shown again) */
function askKey(id, name) {
  return new Promise((resolve) => {
    let settled = false, holder = null;
    const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
    const keyEl = () => (holder ? holder.querySelector('.pw-key-input') : null);
    // the unsaved rule (test-dialog-unsaved-census): a typed key is kept by Save, cleared from the page by Discard
    const { body, close, raised, ready } = createModalShell({ id: 'provider-new-key', key: id, title: t('New key for {name}', { name }), minWidth: 'min(460px, 92vw)', kind: 'form', onClose: () => finish(null),
      unsaved: { isDirty: () => !!(keyEl() && keyEl().value.trim()), save: () => { finish(keyEl().value); return true; }, discard: () => { if (keyEl()) keyEl().value = ''; } } });
    if (raised) { finish(null); return; }
    holder = body;
    body.innerHTML = `<label class="pw-field"><span>${escHtml(t('Key'))}</span><input class="pw-key-input" type="password" autocomplete="off" spellcheck="false"></label>
      <div class="pw-actions"><button type="button" class="agent-btn primary pw-save">${escHtml(t('Save'))}</button></div>`;
    body.querySelector('.pw-save').onclick = () => { finish(keyEl().value); close(); };
    keyEl().onkeydown = (e) => { if (enterSubmits(e)) { e.preventDefault(); body.querySelector('.pw-save').click(); } };
    ready.then(() => setTimeout(() => keyEl()?.focus(), 0), () => { });   // (the first letters typed belong in it, once it stands: it may wait behind another form's question)
  });
}

/** ONE KEY, SEVERAL PROGRAMS (row B-6631, the owner's wish): which programs could take a key is a fact of the interface that its vendor speaks (`fits`), which of them may is the person's choice (`programs`, on the key's own
 *  record; nobody chose yet: all that can). It stands once, in the card of all of them, with the icon of each program that uses it; what that program spent is the icon's title */
const canTake = (p, b) => !!(p.fits && p.fits[b] && p.fits[b].ok), canUse = (p, b) => canTake(p, b) && (!Array.isArray(p.programs) || p.programs.includes(b));
const sharedOf = (r) => (r && Array.isArray(r.providers) ? r.providers : []);
/** what an answer says of the programs whose new conversations started on this key, and do no longer: it was removed, or that program may not use it any more */
const saidOff = (x) => { for (const be of (x && x.defaultsOff) || []) showToast(t('No default any more: new conversations of {program} start on what each machine is signed in as', { program: harnessLabel(be) }), { duration: 9000 }); };
const harnessLabel = (be) => getBackendMeta(be).label || be;
/** THE STAR OF A KEY (row B-6631, the owner 2026-12-30): new conversations may start on it, by the person's press alone. One star for the key, whichever programs start on it: filled as soon as one does. `may` = the programs that can take it here, `on` = those that start on it */
const starOf = (p, may, on) => {
  if (!may.length) return ''; const its = may.filter((b) => on.includes(b.key)), w = its.length ? t('New conversations of {programs} start on “{name}”, paid by use · press again to take that back', { programs: its.map((b) => b.label).join(' / '), name: p.label }) : t('Start new conversations on “{name}”: paid by use, a press asks first', { name: p.label });
  // ui-words: an attribute that says a menu opens, no words
  const asks = may.length > 1 ? ' aria-haspopup="menu"' : '';
  return `<button type="button" class="acct-icon acct-def${its.length ? ' on' : ''}" title="${escHtml(w)}" aria-label="${escHtml(w)}" aria-pressed="${!!its.length}"${asks}>${its.length ? STAR_F : STAR_O}</button>`;
};
/** the checks «which agents may use this key»: one for each program that can take it; one that cannot is said with its reason, not drawn as a check that does nothing. Used by the key's own dialog and by the wizard.
 *  `programs` = [{ key, label, installed }] · `on(b)`: is it checked · `hint(b)`: a small word beside its name */
export function programChecksHtml(fits, programs, { on, hint = () => '' }) {
  const can = programs.filter((b) => fits && fits[b.key] && fits[b.key].ok), cannot = programs.filter((b) => !can.includes(b));
  return `<div class="who-uses">${can.map((b) => { const h = hint(b); return `<label class="who-uses-row"><input type="checkbox" value="${escHtml(b.key)}"${on(b.key) ? ' checked' : ''}>${createBackendIconHtml(b.key, { title: b.label })}<b>${escHtml(b.label)}</b>${h ? `<span>${escHtml(h)}</span>` : ''}</label>`; }).join('')}
    ${cannot.length ? `<p class="who-uses-not">${escHtml(t('{names} cannot use this key.', { names: cannot.map((b) => b.label).join(' / ') }))}</p>` : ''}</div>`;
}
/** who chose which agents may use a key, and when: no sign where nobody did (`programs` null: every agent that it fits) */
const whoUses = (p) => (Array.isArray(p.programs) || p.programsSetBy ? whoSetHtml(p.programsSetBy || null, t('Which agents may use {name}', { name: p.label })) : '');
/** «给哪些 agent 用…» */
function askPrograms(p, programs, { shares = () => '', starts = () => [], onSaved = () => { } }) {
  const now = () => [...body.querySelectorAll('.who-uses input:checked')].map((x) => x.value), was = programs.filter((b) => canUse(p, b.key)).map((b) => b.key);
  const save = async () => {
    const x = await send(`/api/providers/${encodeURIComponent(p.id)}`, 'PATCH', { programs: now() }); if (!x || !x.ok) { showToast(words(x), { type: 'error' }); return false; }
    saidOff(x); onSaved(); return true;
  };
  // not the subject: programs — the agents of this hub, the same ones whatever key the form is opened for
  const { body, close, raised } = createModalShell({ id: 'provider-programs', key: p.id, title: t('Which agents may use {name}', { name: p.label }), minWidth: 'min(420px, 92vw)', kind: 'form', escapeToClose: true, unsaved: { isDirty: () => String(now()) !== String(was), save, discard: () => { } } });
  if (raised) return;
  body.innerHTML = `<p class="who-uses-lead">${escHtml(t('One key, kept once in the vault. Each agent you check has it among the accounts of a new conversation.'))}${whoUses(p)}</p>
    ${programChecksHtml(p.fits, programs, { on: (b) => canUse(p, b), hint: (b) => [b.installed ? '' : t('not installed'), starts().includes(b.key) ? t('new conversations start on it') : '', shares(b.key)].filter(Boolean).join(' · ') })}
    <p class="who-uses-note">${escHtml(t('An agent that you uncheck: its conversations on this key run on, and lose it at their next restart.'))}</p>
    <div class="dialog-actions"><button type="button" class="btn-cancel">${escHtml(t('Cancel'))}</button><button type="button" class="btn-create">${escHtml(t('Save'))}</button></div>`;
  wireWhoSet(body);
  body.querySelector('.btn-cancel').onclick = close;
  body.querySelector('.btn-create').onclick = async (e) => { e.currentTarget.disabled = true; if (await save()) close(); else body.querySelector('.btn-create').disabled = false; };
}

/** THE CARD OF THE KEYS THAT NO ONE PROGRAM OWNS (row B-6631): one row a key, with the programs that can use it. `list` = the page's one read of them · `programs` = the programs of this page in their order ·
 *  `sessions`: the page's live rows (the remove confirm names those on a provider) · `runs`: { name } where these keys work on one of several machines alone (with another one chosen the page does not ask for this card) */
export async function renderSharedKeys(body, { list, refresh = () => { }, done = () => { }, sessions = () => [], programs = [], runs = null, starts = null, draw = () => { } } = {}) {   // starts: { on(id) → the programs that start on it, take(program, key), leave(program), after(id) } (manage-agents.js)
  const r = await list; if (!drawnFor(body)) return;
  const rows = [...sharedOf(r)].sort((x, y) => byName(x.label, y.label)), sec = document.createElement('section'); sec.className = 'prog-card prog-keys'; sec.dataset.program = '';
  const head = document.createElement('div'); head.className = 'prog-head';
  head.innerHTML = `<div class="prog-id" title="${escHtml(t('One key can serve several agents'))}"><span class="prog-mark">${UI_ICONS.plug}</span><b>${escHtml(t('Third-party models'))}</b></div>`;
  const add = iconButton({ icon: UI_ICONS.plus, tip: t('Add a third-party model…'), cls: 'acct-add' }), acts = document.createElement('span'); acts.className = 'prog-acts'; acts.append(add); head.append(acts);
  // (B-f276 family) providers.json HELD — the list is UNREAD, never «no provider»: said where the person meets it
  if (r && r.unread) { sec.append(head, Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline acct-providers-held', textContent: t('VibeSpace cannot read its list of model providers right now — no provider is lost, nothing is written over it and no conversation is started on another one. It reads the list again by itself in a few minutes.') })); body.appendChild(sec); return; }
  // (r3106 (2)) LIFTED EMPTY over torn bytes: the list WAS DAMAGED — said in place, the kept bytes' name in a fold
  if (r && r.damaged) { const w = Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline acct-providers-damaged', textContent: t('The list of model providers was damaged, so it starts empty — VibeSpace kept the damaged bytes aside (their name is below). Add the providers again: each gets a new key; their old keys stay in the Vault window until you remove them there.') }); const f = techFold([String(r.damaged.copy || '')], { mono: true }); sec.append(head, w); if (f) sec.append(f); }
  if (!rows.length && !(r && r.damaged) && !programs.some((b) => b.installed)) return;   // (a first start with no program: there is nothing yet that a key could serve)
  if (!rows.length) sec.classList.add('is-absent');   // no such key yet: one line, as a program that is not here
  if (!head.parentElement) sec.append(head);
  const nameOf = Object.fromEntries(programs.map((p) => [p.key, p.label])), takers = programs.filter((b) => ['claude', 'codex'].includes(b.key)), first = (takers.find((b) => b.installed) || takers[0] || {}).key;
  head.querySelector('.acct-add').onclick = () => { done(); openProviderWizard({ backend: first, programs, onDone: refresh }); };   // (whom it is for is asked in the dialog itself)
  const box = document.createElement('div'); box.className = 'acct-list'; if (rows.length) box.innerHTML = paysHtml(); sec.append(box); box.addEventListener('click', (e) => { if (notePress(e, saveNote) || flagPress(e) || whoPress(e) || linePress(e)) e.stopPropagation(); });
  for (const p of rows) {
    const its = programs.filter((b) => canUse(p, b.key)), here = programs.filter((b) => b.installed && canTake(p, b.key)).map((b) => b.key), open = programs.filter((b) => canTake(p, b.key) && !canUse(p, b.key));
    const facts = rowFacts(p, nameOf), warn = [...facts.failed, ...(its.length ? [] : [open.length ? t('no agent may use it now') : t('no program here can use it')])], where = runs && { name: runs.name, words: t('runs on {names} alone', { names: runs.name }) }, may = () => askPrograms(p, programs, { shares: (b) => { const w = [...document.querySelectorAll(`[data-shared-on="${b}"][data-shared-of="${CSS.escape(p.id)}"]`)].map((x) => x.dataset.usd).find(Boolean); return w ? t('7 days {usd}', { usd: w }) : ''; }, starts: () => (starts ? starts.on(p.id) : []), onSaved: refresh });
    const mayStart = starts ? its.filter((b) => b.installed && backendFeatureCaps(b.key).accounts) : [], onIt = starts ? starts.on(p.id) : [], turn = (b) => (onIt.includes(b.key) ? starts.leave(b.key) : starts.take(b.key, p));
    const starItems = mayStart.map((b) => ({ label: onIt.includes(b.key) ? (mayStart.length > 1 ? t('No default of {program} any more', { program: b.label }) : t('No default account any more')) : mayStart.length > 1 ? t('Start new conversations of {program} on it…', { program: b.label }) : t('Start new conversations on it…'), action: () => turn(b) }));
    // the icon of each program that uses it, and is here; what that one spent is its title (account-money-view.js); a press asks which may
    const who = `<span class="acct-takers">${its.filter((b) => b.installed).map((b) => { const w = t('{program} can use it: a press asks which agents may', { program: b.label }), MARK = createBackendIconHtml(b.key).replace(/ title="[^"]*" aria-label="[^"]*"/, ' aria-hidden="true"'); return `<button type="button" class="acct-taker" data-shared-on="${escHtml(b.key)}" data-shared-of="${escHtml(p.id)}" data-words="${escHtml(w)}" title="${escHtml(w)}" aria-label="${escHtml(w)}">${MARK}</button>`; }).join('')}${whoUses(p)}</span>`;
    const tmp = document.createElement('div'); tmp.innerHTML = rowHtml({ id: '', icon: KEY, kind: t('A key of a third party — paid by use'), name: p.label, tip: [p.label, p.defaultModel, ...facts.line].filter(Boolean).join(' · '), note: p.note || '', after: p.defaultModel ? `<small class="acct-model" title="${escHtml(p.defaultModel)}">${escHtml(p.defaultModel)}</small>` : '', convs: convsHtml(p.id),
      words: warn.map((w) => `<span class="acct-warn">${escHtml(w)}</span>`).join(''), cell: who, star: onIt.map((b) => (starts.who ? starts.who(b) : '')).join('') + starOf(p, mayStart, onIt), menu: `<button type="button" class="acct-icon acct-menu" aria-label="${escHtml(t('{name}: more actions', { name: p.label }))}" title="${escHtml(t('More actions'))}" aria-haspopup="menu">${DOTS}</button>` });
    const el = tmp.firstElementChild; el.classList.add('acct-provider-row'); el.dataset.provider = p.id; delete el.dataset.id; el.__facts = { a: p, head: [p.defaultModel, ...facts.line], also: its.length ? [t('for {names}', { names: its.map((b) => b.label).join(' / ') })] : [], ...(where ? { where } : {}) };
    for (const b of el.querySelectorAll('.acct-taker')) b.onclick = may;
    const star = el.querySelector('button.acct-def'); if (star) star.onclick = (e) => { if (mayStart.length === 1) { turn(mayStart[0]); return; } const r = e.currentTarget.getBoundingClientRect(); showContextMenu(r.left, r.bottom + 4, starItems); };
    const test = async (b) => { if (el.dataset.testing) return; el.dataset.testing = '1'; showToast(t('Testing…')); const x = await send(`/api/providers/${encodeURIComponent(p.id)}/test`, 'POST', { harness: b }); showToast(testToastWords(x), { type: x && x.ok && x.verdict === 'ok' ? 'info' : 'error' }); delete el.dataset.testing; refresh(); };
    el.querySelector('.acct-menu').onclick = (e) => {
      const b = e.currentTarget.getBoundingClientRect();
      wireHead(showContextMenu(b.left, b.bottom + 4, [
        { captionHtml: rowHeadHtml(el) }, { separator: true }, ...starItems,
        { label: t('Which agents may use it…'), action: may },
        { separator: true },
        ...here.map((h) => ({ label: here.length > 1 ? t('Test with {program}', { program: nameOf[h] }) : t('Test'), action: () => test(h) })),
        { label: t('Models…'), action: () => openAccountModelsDialog({ accountId: p.id, name: p.label }) },
        { label: p.note ? t('Edit note…') : t('Set note…'), action: noteWriter(el, saveNote) },
        { label: t('Rename…'), action: async () => { const n = await showInputDialog({ title: t('Rename'), label: t('Name'), value: p.label, confirmText: t('Rename') }); if (n == null) return; const x = await send(`/api/providers/${encodeURIComponent(p.id)}`, 'PATCH', { label: n }); if (!x || !x.ok) showToast(words(x), { type: 'error' }); refresh(); } },
        { label: t('New key…'), action: async () => { const k = await askKey(p.id, p.label); if (!k) return; const x = await send(`/api/providers/${encodeURIComponent(p.id)}/key`, 'POST', { key: k }); showToast(x && x.ok ? t('The new key is kept in the vault') : words(x), { type: x && x.ok ? 'info' : 'error' }); refresh(); } },
        { separator: true },
        { label: t('Remove…'), action: async () => {
          // the conversations it would leave without a provider at their next start — named as the sidebar names them (one wording with the Vault window's Remove)
          const w = providerRemoveWords(p, (() => { try { return sessions(); } catch { return []; } })(), starts ? starts.after : undefined);
          const yes = await showConfirmDialog({ title: w.title, message: w.message, confirmText: w.confirm, danger: true });
          if (!yes) return;
          const x = await send(`/api/providers/${encodeURIComponent(p.id)}`, 'DELETE');
          if (!x || !x.ok) showToast(words(x), { type: 'error' }); else saidOff(x);
          refresh();
        } },
      ], 'context-menu', { extraClass: 'row-more-menu row-head-menu' }), el);
    };
    box.append(el);
  }
  body.appendChild(sec); wireHeadFold(sec); queueMicrotask(keepNoteField); draw();   // (a note that is being written while the page draws itself anew: its field comes back)
}
