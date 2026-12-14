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

const post = (url, body) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
const del = (url) => fetchJson(url, { method: 'DELETE' });

/** a row's state, in this side's own words: the last ask's outcome is a code of the closed table or this side's own fence code —
 *  never a word the other side chose */
function stateWords(r) {
  const o = r && r.last && r.last.outcome;
  if (!o || o === 'answered') return t('Linked.');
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
});
const pairWords = (r) => { const w = r && (PAIR_WORDS[r.code + ':' + r.reason] || PAIR_WORDS[r.code]); return w ? w() : null; };

function openAddDialog(onAdded) {
  // one subject: the one paste of a new link — whichever code is pasted, it is the same act
  const shell = createModalShell({ id: 'peer-link-add', opener: 'person', title: t('Add a linked VibeSpace'), dialogClass: 'bwho-dialog peer-link-add', kind: 'form' });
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
  async function doAdd() {
    adding = true; said.textContent = ''; says.refresh();
    const r = await post('/api/browser/peer-links', { code, name: nameInput.value.trim() });
    adding = false;
    if (r && r.ok) { showToast(t('Linked: {name}', { name: r.link && r.link.name })); shell.close?.(); onAdded?.(); return; }
    said.textContent = pairWords(r) || (r && r.error ? t(r.error) : t('That VibeSpace could not be linked.'));
    spent = !!(r && r.code === 'outcome_unknown');   // the code is single use: a NEW code is needed — the words say so
    says.refresh();
  }
  return shell;
}

export function mountLinkedVibeSpaces(host) {
  const root = el('div', 'peer-links', '');
  // 主开发 r12229 F1 / F2 (the owning rows' law, r10441 (b)): a list that was NOT READ is never drawn as empty — the rows last drawn stay
  // and ONE line of the page's own words says it could not be read just now (never the hub's English, never a path); the next
  // answer that reads takes the line away
  const unreadLine = el('div', 'bnew-hint peer-links-unread', '');
  unreadLine.style.display = 'none';
  const list = el('div', 'peer-links-list', '');
  const addBtn = btn(t('Add a linked VibeSpace…'), () => openAddDialog(() => refresh()), 'peer-links-add');
  root.append(unreadLine, list, addBtn);
  host.appendChild(root);
  const ss = getStateSync();
  let live = true;
  const draw = (links) => {
    list.replaceChildren();
    for (const r of links) {
      const row = el('div', 'peer-link-row', '');
      const name = el('div', 'peer-link-name', ''); name.textContent = t('{name} · its own name', { name: r.name });
      const where = el('div', 'bnew-hint', ''); where.textContent = t('{host} · added {when}', { host: r.host || r.address, when: stampAt(Number(r.addedAt) || 0, { words: true }) });
      const state = el('div', 'bnew-hint peer-link-state', ''); state.textContent = stateWords(r);
      const pic = el('div', 'bnew-hint', ''); pic.textContent = t('Its picture is shown only on {name}.', { name: r.name });
      const rm = btn(t('Remove'), async () => {
        const a = await del(`/api/browser/peer-links/${encodeURIComponent(r.id)}`);
        showToast(a && a.ok ? (a.written === false ? t('Removed here; its file is written again by itself. {name} keeps its row until its owner ends it.', { name: r.name }) : t('Removed here. {name} keeps its row until its owner ends it.', { name: r.name })) : (a && a.code === 'peer_links_unread' ? t('The linked VibeSpaces could not be read just now') : a && a.error ? t(a.error) : t('It could not be removed now.')), a && a.ok ? {} : { type: 'error' });
        refresh();
      }, 'peer-link-remove');
      row.append(name, where, state, pic, rm);
      list.appendChild(row);
    }
  };
  async function refresh() {
    const r = await fetchJson('/api/browser/peer-links');
    if (!live) return;
    const read = !!(r && !r.error && !r.unread && Array.isArray(r.links));   // no body, an error body, or the store held unread: not read
    if (!read) {
      unreadLine.textContent = list.querySelector('.peer-link-row') ? t('The linked VibeSpaces could not be read just now — the list below is from the last read that answered') : t('The linked VibeSpaces could not be read just now');
      unreadLine.style.display = '';
      return;
    }
    unreadLine.textContent = ''; unreadLine.style.display = 'none';
    draw(r.links);
  }
  const onAny = () => { refresh(); };
  try { ss?.init?.('peer-link-copies').then(() => ss?.on?.('peer-link-copies', '*', onAny)).catch(() => {}); } catch { /* the list reads by itself */ }
  refresh();
  return { refresh, destroy: () => { live = false; try { ss?.off?.('peer-link-copies', '*', onAny); } catch { } root.remove(); } };
}
