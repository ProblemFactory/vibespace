// «Linked VibeSpaces» — THE ASKING SIDE's ROWS (row B-98ea unit 1, lane B — lane bl-tests-chrome; 主开发 r6914 / r6922 (4)). ONE mount
// function: the Agent browser panel (src/lib/browser-trace-view.js, lane hub-loop-stalls) calls it once under its heading «Linked
// VibeSpaces»; it draws inside the element it is handed and touches nothing outside it.
//   · «Add a linked VibeSpace…» opens the paste dialog (the modal shell). The paste only DECODES (POST /api/browser/peer-links/check —
//     nothing is fetched because a text arrived) and shows what was decoded, said as the other side's OWN words; «Add» is the press that
//     asks (POST /api/browser/peer-links). A lost answer says the outcome is unknown and that a NEW code is needed.
//   · Each row: the other side's name («its own name»), its address, when it was added, its state, «Remove».
// Every string the other side supplied is drawn as TEXT (textContent), never markup.
import { t } from './i18n.js';
import { fetchJson, showToast, createModalShell, getStateSync, pressSays } from './utils.js';
import { btn, el } from './channel-chrome.js';
import { stampAt } from './page-time.js';   // r12229: a time a person reads is the page's one formatter's (the owning rows' form)
import { settingsDoor, needDoorButton } from './need-line.js';   // 主开发 r12480: the setting that cures a refusal is a door on its line

const post = (url, body) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
const del = (url) => fetchJson(url, { method: 'DELETE' });

// 主开发 r12480: the setting turned off under a standing link (and an Add with it off): the state, and the setting's door beside it
const OFF_SENTENCE = (name) => t('{name} is on a private address, and reaching one is off on this VibeSpace.', { name });
// 主开发 r12579 F6 / r12644 T2: plain http to an address no setting opens — words TRUE for every address that branch refuses (a name
// with one answer outside the closed list beside a private one; a form private by shape but outside the list): it is reached over https only
const HTTPS_SENTENCE = (name) => t('{name} has an address outside a private network, so it is reached over https only.', { name });
// 主开发 r12644 T3: an address the loopback-or-link verdict refuses in every mode (a loopback, link-local, unspecified or local
// translator address) — no setting reaches it, so the words never name one
const NEVER_SENTENCE = (name) => t('{name} is on an address a linked VibeSpace never reaches, such as a loopback or link-local address.', { name });
// 主开发 r12579 F2: WHAT A PERSON IS TOLD IS TRUE. r12591: NOT KNOWN IS NOT ON — the off line and its door go ONLY where the setting is
// KNOWN on; off or not known, the row says what the last ask met. r12644 T4: «known» is the value the HUB holds — src/lib/settings.js
// serverValue: set where a save LANDED (and put back where the server refused it) or a broadcast carried it, never the page's own set
// that did not land (held, refused: Settings says not saved). True while it IS off, false while on, null where the page holds no
// settings. The rows redraw where it moves: on() for a broadcast's change, onSaveState for this page's own save landing (or not)
const PRIVATE_KEY = 'peerLinks.privateAddresses';
const privateIsOff = (app) => { const S = app && app.settings; if (!S || typeof S.serverValue !== 'function') return null; try { return S.serverValue(PRIVATE_KEY) !== true; } catch { return null; } };
/** a row's state, in this side's own words: the last ask's outcome is a code of the closed table or this side's own fence code —
 *  never a word the other side chose */
function stateWords(r, app = null) {
  const o = r && r.last && r.last.outcome;
  if (!o || o === 'answered') return t('Linked.');
  if (o === 'private_off') return privateIsOff(app) === false ? t('Linked.') : OFF_SENTENCE(r.name);   // r12579 F2 / r12591: gone only where it is KNOWN on
  if (o === 'http-public') return HTTPS_SENTENCE(r.name);
  if (o === 'loopback_or_link') return NEVER_SENTENCE(r.name);   // r12644 T3
  if (o === 'proxy_credential_unreadable') return t('The browser profile on {name} cannot start until its owner unlocks the vault there.', { name: r.name });   // 主开发 r6996
  if (o === 'link_ended') return t('{name} ended the link.', { name: r.name });
  if (o === 'lost') return t('The last ask got no answer: whether it ran there is unknown.');
  return t('The last ask did not go through ({code}).', { code: o });
}

/** r7306 (6), r7348 (3): the pairing's refusals said by their CODE (and the lost answer's reason) with this page's words — never the hub's
 *  English handed to the dictionary */
const PAIR_WORDS = Object.freeze({
  name_needed: () => t('Type the name its owner will see for this VibeSpace.'),
  'outcome_unknown:lost': () => t('The other VibeSpace did not answer after the request left: whether the link was made is unknown. Nothing was kept here; the code works once — ask its owner for a new one.'),
  'outcome_unknown:unread': () => t('The answer of the other VibeSpace could not be read: whether the link was made is unknown. Nothing was kept here; the code works once — ask its owner for a new one.'),
  peer_links_unread: () => t('The linked VibeSpaces could not be read just now'),
  private_off: (r) => OFF_SENTENCE(r.name),
  'http-public': (r) => HTTPS_SENTENCE(r.name),   // r12579 F6 / r12644 T2
  loopback_or_link: (r) => NEVER_SENTENCE(r.name),   // r12644 T3
});
const pairWords = (r) => { const w = r && (PAIR_WORDS[r.code + ':' + r.reason] || PAIR_WORDS[r.code]); return w ? w(r) : null; };
/** 主开发 r12480 M1: a refusal of the list's read, said as THAT refusal by its code — never as «could not be read just now» */
const LIST_WORDS = Object.freeze({
  owner_only: () => t("Only this VibeSpace's own page lists its linked VibeSpaces."),
});

function openAddDialog(onAdded, app = null) {
  let saidOff = false, listening = false, letSavesGo = null;   // r12644: declared before the shell (a raised shell hands this onClose on)
  // one subject: the one paste of a new link — whichever code is pasted, it is the same act
  const shell = createModalShell({ id: 'peer-link-add', opener: 'person', title: t('Add a linked VibeSpace'), dialogClass: 'bwho-dialog peer-link-add', kind: 'form', onClose: () => { stopListening(); } });
  if (shell.raised) return shell;
  const body = shell.body;
  const hint = el('div', 'bnew-hint', t('Paste the code its owner gave you. Nothing is asked until you press Add.'));
  const input = document.createElement('textarea'); input.className = 'peer-link-code'; input.rows = 3; input.spellcheck = false; input.setAttribute('aria-label', t('The code'));
  const decoded = el('div', 'bnew-hint peer-link-decoded', '');
  const allows = el('div', 'bnew-hint peer-link-allows', '');
  // r7199 (d): the name the other person reads for this VibeSpace is the one typed here — never a host name sent unseen
  const nameHead = el('div', 'bnew-field-head', t('Your name on that VibeSpace'));
  const nameInput = document.createElement('input'); nameInput.type = 'text'; nameInput.className = 'peer-link-name-input'; nameInput.maxLength = 64; nameInput.setAttribute('aria-label', t('Your name on that VibeSpace'));
  const nameHint = el('div', 'bnew-hint', t('Its owner sees this name when choosing what your agents may use. This VibeSpace sends no other name.'));
  const said = el('div', 'bwho-refusal', '');
  let code = '', checks = 0, decodedOk = false, adding = false, spent = false;
  const add = btn(t('Add'), () => doAdd(), 'peer-link-add-press');
  body.append(hint, input, decoded, allows, nameHead, nameInput, nameHint, said, add);
  // the button stays live and says why it cannot act now (kb §17): no code decoded yet, an add in flight, a code already spent
  const says = pressSays(add, () => (adding ? t('Adding — wait for its answer.') : spent ? t('That code was used: ask its owner for a new one.') : !decodedOk ? t('Paste a link code first.') : !nameInput.value.trim() ? t('Type the name its owner will see for this VibeSpace.') : ''));
  nameInput.addEventListener('input', () => { says.refresh(); });
  const check = async () => {
    const seq = ++checks;
    code = input.value.trim(); said.textContent = ''; decoded.textContent = ''; allows.textContent = ''; decodedOk = false; spent = false; says.refresh();
    if (!code) return;
    const r = await post('/api/browser/peer-links/check', { code });   // fetchJson: the answer's body, or null when nothing came back
    if (seq !== checks) return;   // a later paste was checked meanwhile: only the last one speaks
    if (!r || !r.ok) { said.textContent = r && r.error ? t(r.error) : t('That is not a link code.'); return; }   // the server's words are the closed table's keys
    // what was DECODED, said as the other side's own words — nothing was asked of it
    decoded.textContent = t('{name} ({host}) offers a link — its own name, as the code says.', { name: r.name, host: r.host });
    allows.textContent = t('Agents here that {name} allows will be able to use its browser profiles. What is typed there can be seen by its owner.', { name: r.name });
    decodedOk = true; says.refresh();
  };
  input.addEventListener('input', () => { check(); });
  // the refusal said and, where a setting cures it, that setting's door beside the words — in ONE synchronous step: the words written
  // first take any earlier door away (test-control-says-why ④: no render that empties, awaits, then appends)
  // r12579 F2 / r12644: the line says the setting is off — taken away once the HUB holds it on. The dialog listens ONLY while that
  // line shows, and lets go on every way it ends: its close (onClose), the next Add, the take-away, and — a bare overlay.remove()
  // ends a form without onClose by the shell's own design (src/lib/utils.js r5) — at its first call after the form ended (shell.live())
  function stopListening() { if (!listening) return; listening = false; try { app?.settings?.off?.(PRIVATE_KEY, takeAway); } catch { } try { letSavesGo?.(); } catch { } letSavesGo = null; }
  function takeAway() { if (!shell.live()) { stopListening(); return; } if (saidOff && privateIsOff(app) === false) { said.textContent = ''; saidOff = false; stopListening(); } }
  function onSaved(p) { if (p === PRIVATE_KEY) takeAway(); }
  const listen = () => { if (listening) return; listening = true; try { app?.settings?.on?.(PRIVATE_KEY, takeAway); letSavesGo = app?.settings?.onSaveState?.(onSaved) || null; } catch { /* a page without settings keeps what it said */ } };
  const sayRefusal = (r) => {
    said.textContent = pairWords(r) || (r && r.error ? t(r.error) : t('That VibeSpace could not be linked.'));
    saidOff = !!(r && r.code === 'private_off');
    if (saidOff) { const d = settingsDoor(app, 'peerLinks.privateAddresses', { label: t('Turn on…'), kind: 'secondary' }); if (d) said.append(' ', needDoorButton(d)); listen(); } else stopListening();
  };
  async function doAdd() {
    adding = true; said.textContent = ''; saidOff = false; stopListening(); says.refresh();
    const r = await post('/api/browser/peer-links', { code, name: nameInput.value.trim() });
    adding = false;
    if (r && r.ok) { showToast(t('Linked: {name}', { name: r.link && r.link.name })); shell.close?.(); onAdded?.(); return; }
    sayRefusal(r);
    spent = !!(r && r.code === 'outcome_unknown');   // the code is single use: a NEW code is needed — the words say so
    says.refresh();
  }
  return shell;
}

export function mountLinkedVibeSpaces(host, { app = null } = {}) {
  const root = el('div', 'peer-links', '');
  // 主开发 r12229 F1 / F2 (the owning rows' law, r10441 (b)): a list that was NOT READ is never drawn as empty — the rows last drawn stay
  // and ONE line of the page's own words says it could not be read just now (never the hub's English, never a path); the next
  // answer that reads takes the line away
  const unreadLine = el('div', 'bnew-hint peer-links-unread', '');
  unreadLine.style.display = 'none';
  const list = el('div', 'peer-links-list', '');
  const addBtn = btn(t('Add a linked VibeSpace…'), () => openAddDialog(() => refresh(), app), 'peer-links-add');
  root.append(unreadLine, list, addBtn);
  host.appendChild(root);
  const ss = getStateSync();
  let live = true;
  let lastLinks = null;   // r12579 F2: the rows last drawn — drawn again when the setting moves (no read needed)
  const drawnRows = new Map();   // r12644 T1: each link's element as drawn now (a Remove takes away the one that stands)
  const draw = (links) => {
    lastLinks = links;
    drawnRows.clear();
    list.replaceChildren();
    for (const r of links) {
      const row = el('div', 'peer-link-row', '');
      const name = el('div', 'peer-link-name', ''); name.textContent = t('{name} · its own name', { name: r.name });
      const where = el('div', 'bnew-hint', ''); where.textContent = t('{host} · added {when}', { host: r.host || r.address, when: stampAt(Number(r.addedAt) || 0, { words: true }) });
      const state = el('div', 'bnew-hint peer-link-state', ''); state.textContent = stateWords(r, app);
      if (r.last && r.last.outcome === 'private_off' && privateIsOff(app) !== false) { const d = settingsDoor(app, 'peerLinks.privateAddresses', { label: t('Turn on…'), kind: 'secondary' }); if (d) state.append(' ', needDoorButton(d)); }
      const pic = el('div', 'bnew-hint', ''); pic.textContent = t('Its picture is shown only on {name}.', { name: r.name });
      let removing = false;   // 主开发 r12480: a second press while one is on its way sends nothing (no second DELETE, no hub English)
      const rm = btn(t('Remove'), async () => {
        if (removing) return;
        removing = true;
        reads++;   // r12579 F4: the Remove's start moves the read sequence — a read already in flight never redraws this row as it was
        let a = null; try { a = await del(`/api/browser/peer-links/${encodeURIComponent(r.id)}`); } finally { removing = false; }   // r12579 F4: the guard let go when the answer is in — never a dead, silent button
        reads++;   // r12644 T1: the counter moves again at the answer — a read that started while the DELETE was out never draws what it carried
        // r12579 F4 / r12644 T1: the removed row leaves at once AND leaves the remembered list — no later redraw (the setting moving, a read
        // that failed) brings it back; the element that draws it NOW goes too (a fresh one a read drew meanwhile), no other row redrawn
        if (a && a.ok) { lastLinks = (lastLinks || []).filter((x) => x.id !== r.id); const now = drawnRows.get(r.id); if (now) now.remove(); row.remove(); drawnRows.delete(r.id); }
        showToast(a && a.ok ? (a.written === false ? t('Removed here; its file is written again by itself. {name} keeps its row until its owner ends it.', { name: r.name }) : t('Removed here. {name} keeps its row until its owner ends it.', { name: r.name })) : (a && a.code === 'peer_links_unread' ? t('The linked VibeSpaces could not be read just now') : a && a.error ? t(a.error) : t('It could not be removed now.')), a && a.ok ? {} : { type: 'error' });
        refresh();
      }, 'peer-link-remove');
      row.append(name, where, state, pic, rm);
      drawnRows.set(r.id, row);
      list.appendChild(row);
    }
  };
  let reads = 0;   // 主开发 r12480: an older answer never draws over a newer one (the dialog's check has the same guard)
  async function refresh() {
    const seq = ++reads;
    const r = await fetchJson('/api/browser/peer-links');
    if (!live || seq !== reads) return;
    const said = r && r.ok === false && typeof r.code === 'string' && LIST_WORDS[r.code];   // r12480 M1: a refusal by its code
    if (said) { unreadLine.textContent = said(); unreadLine.style.display = ''; return; }
    const read = !!(r && !r.error && !r.unread && Array.isArray(r.links));   // no body, an error body, or the store held unread: not read
    if (!read) {
      unreadLine.textContent = list.querySelector('.peer-link-row') ? t('The linked VibeSpaces could not be read just now — the list below is from the last read that answered') : t('The linked VibeSpaces could not be read just now');
      unreadLine.style.display = '';
      return;
    }
    unreadLine.textContent = ''; unreadLine.style.display = 'none';
    draw(r.links);
  }
  const onAny = () => { if (live) refresh(); };
  // 主开发 r12480: a panel closed before the store's sync is ready leaves no listener standing (destroy ran first)
  try { ss?.init?.('peer-link-copies').then(() => { if (live) ss?.on?.('peer-link-copies', '*', onAny); }).catch(() => {}); } catch { /* the list reads by itself */ }
  refresh();
  // r12579 F2: the person turns the setting on (or off) — the rows say it at once, the line and its door only while it IS off
  const onPrivate = () => { if (live && lastLinks) draw(lastLinks); };
  const onSaved = (p) => { if (p === PRIVATE_KEY) onPrivate(); };   // r12644 T4: this page's own save landed (or did not)
  let letSavesGo = null;
  try { app?.settings?.on?.(PRIVATE_KEY, onPrivate); letSavesGo = app?.settings?.onSaveState?.(onSaved) || null; } catch { /* a page without settings draws what it read */ }
  return { refresh, destroy: () => { live = false; try { ss?.off?.('peer-link-copies', '*', onAny); } catch { } try { app?.settings?.off?.(PRIVATE_KEY, onPrivate); } catch { } try { letSavesGo?.(); } catch { } root.remove(); } };
}
