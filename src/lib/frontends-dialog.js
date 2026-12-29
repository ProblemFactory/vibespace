// «Paired frontends» (row B-3dc8 P2 U2a — lane bl-tests-chrome, 主开发 r8757 / r8764; the second ten lines, line 1). ONE mount
// function, opened from Settings (the `frontends.pairing` row's door): a dialog drawn in the modal shell, the list of the paired
// frontends from the server-owned mirror `frontends` (and POST /api/frontends/read), and «Add a frontend» (the one-time word, shown once).
//   · Each row: the name it calls itself, in quotes, as TEXT («a frontend with no name» when it gave none); the origin its browser
//     stated, or «not a web page: no origin»; its KEY WORDS large; when it was pinned, or revoked; when it was last seen; its requests
//     this minute against its limit, or «at its limit until …»; «Rename», «Limit», «Revoke» (a pinned one) or «Forget» (a revoked one).
//   · A PAIRING REQUEST (U2b): «calls itself “N”» (marked when a paired frontend already carries the name), the origin as its
//     browser stated it, when it ends, and the LINK «Compare the key and decide» to the hub's card page (/card.html#frontend/<id>).
//   · THE PIN IS NOT HERE: a frontend's key is pinned only by a press on the hub's own card page; this bundle never calls the pin or
//     refuse routes (a census leg in scripts/test-frontends-store.mjs ⑮).
//   · Pairing off (the switch `frontends.pairing`): the list says so in its sentence, and «Add a frontend» is not drawn.
//   · Held store: the dialog says «could not be read» in the store's own words, and offers no act. A list read that FAILED (a refusal,
//     a dropped connection) is said the same way — never «No frontend is paired» (主开发 r8901 (1)).
//   · A press's answer (refused, or done but not yet saved) is KEPT per row across the list's redraws, and a refusal is also a toast:
//     the redraw after the press never erases what the hub said (r8901 (1)).
//   · A ROW IS MADE ONCE BY ITS ID (row B-b4ff): the mirror speaks at least once a minute while a frontend reads («last seen»), and each word
//     drew the list whole, a name or a limit half typed in it. Its texts are drawn; its two boxes take the hub's words only while nobody typed.
//   · Each frontend — and each pairing request — is a BOUNDED row of its own (public/style.css), so a person sees where one ends (r8901 (4)).
// Every string a frontend supplied (its name, its origin) is drawn as TEXT (textContent), never markup.
import { t } from './i18n.js';
import { fetchJson, showToast, createModalShell, getStateSync, readAnswer } from './utils.js';
import { btn, el } from './channel-chrome.js';
import { stampAt, clockOf } from './page-time.js';   // the ONE formatter of a time a person reads
import { follow, layRows, settle } from './person-input.js';

const post = (url, body) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
const at = (ms) => (Number.isFinite(ms) ? stampAt(ms, { words: true }) : '');
const clock = (ms) => (Number.isFinite(ms) ? clockOf(ms) : '');

/** a refusal the hub names by its code, in this page's words (the hub's own sentence is the fallback) */
const REFUSED = {
  bad_name: () => t('That name has no visible character.'),
  bad_limit: () => t('The limit is a whole number of requests a minute, from 1 to 600.'),
  not_revoked: () => t('Revoke it first: a pinned frontend is not forgotten while it can still act.'),
  no_such_frontend: () => t('That frontend is no longer on the list.'),
};

/** the words of one row's request count (U3 feeds it): «12 of 60 requests this minute» / «at its limit until 14:05» / none */
function requestWords(r) {
  const q = r && r.requests;
  if (!q || !Number.isFinite(q.limit)) return r && r.state === 'pinned' && !r.limitPerMinute ? t('No request limit is set: it is refused until you set one.') : '';
  return q.freesAt ? t('At its limit until {time}', { time: clock(q.freesAt) }) : t('{count} of {limit} requests this minute', { count: q.count, limit: q.limit });
}

/** One row, made once → { el, state, draw(r) }; a frontend revoked meanwhile gets another (its doors are others). */
function makeRow(r, refresh, kept) {
  const row = el('div', 'frontend-row' + (r.state === 'revoked' ? ' revoked' : ''), '');
  row.dataset.id = r.id;
  const name = el('div', 'frontend-name', ''), origin = el('div', 'bnew-hint frontend-origin', ''), words = el('div', 'frontend-keywords', ''), state = el('div', 'bnew-hint frontend-state', '');
  const seen = el('div', 'bnew-hint frontend-seen', ''), reqs = el('div', 'bnew-hint frontend-requests', ''), acts = el('div', 'frontend-acts', ''), said = el('div', 'bnew-hint frontend-said', '');
  let boxes = () => {};
  const draw = (q) => {
    name.textContent = q.name ? t('Calls itself “{name}”', { name: q.name }) : t('A frontend with no name');
    origin.textContent = q.origin ? t('It states the origin {origin}', { origin: q.origin }) : t('Not a web page: no origin');
    words.textContent = q.keyWords || '';
    state.textContent = q.state === 'revoked' ? t('Revoked {when}', { when: at(q.revokedAt) }) : t('Pinned {when}', { when: at(q.pinnedAt) });
    seen.textContent = q.lastSeen ? t('Last seen {when}', { when: at(q.lastSeen) }) : t('Not seen yet');
    reqs.textContent = requestWords(q); reqs.classList.toggle('at-limit', !!(q.requests && q.requests.freesAt));
    said.textContent = kept.get(q.id) || '';   // the last answer this dialog got for this row, kept across the redraws
    boxes(q);
  };
  const say = (a, ok) => {
    const text = a && a.ok ? ok : a && a.code === 'not_written' ? t('Done here, not yet saved: VibeSpace writes it again by itself.') : (a && REFUSED[a.code] && REFUSED[a.code]()) || (a && a.error) || t('That did not go through.');
    kept.set(r.id, text); said.textContent = text;
    if (!(a && a.ok)) showToast(text, { type: a && a.code === 'not_written' ? 'warning' : 'error' });
    refresh();
  };
  if (r.state === 'pinned') {
    const nameIn = document.createElement('input'); nameIn.type = 'text'; nameIn.maxLength = 40; nameIn.className = 'frontend-name-input'; nameIn.setAttribute('aria-label', t('Its name here'));
    const limitIn = document.createElement('input'); limitIn.type = 'number'; limitIn.min = '1'; limitIn.max = '600'; limitIn.className = 'frontend-limit-input'; limitIn.setAttribute('aria-label', t('Requests a minute'));
    boxes = (q) => { follow(nameIn, q.name); follow(limitIn, q.limitPerMinute || ''); };
    const send = async (box, act, body, ok) => { const sent = box.value, a = await post(`/api/frontends/${encodeURIComponent(r.id)}/${act}`, body(sent)); if (a && a.ok) settle(box, sent); say(a, ok); };   // what the hub took is the page's again; typed on meanwhile, it stands
    acts.append(
      nameIn, btn(t('Rename'), () => send(nameIn, 'rename', (name) => ({ name }), t('Renamed.')), 'frontend-rename'),
      limitIn, btn(t('Set the limit'), () => send(limitIn, 'limit', (v) => ({ perMinute: Number(v) }), t('The limit is set.')), 'frontend-limit'),
      btn(t('Revoke'), async () => say(await post(`/api/frontends/${encodeURIComponent(r.id)}/revoke`), t('Revoked: it can no longer read anything.')), 'frontend-revoke'),
    );
  } else {
    acts.append(btn(t('Forget'), async () => say(await post(`/api/frontends/${encodeURIComponent(r.id)}/forget`), t('Forgotten.')), 'frontend-forget'));
  }
  row.append(name, origin, words, state, seen, reqs, acts, said);
  draw(r);
  return { el: row, state: r.state, draw };
}

/** one pairing request: who it says it is, where from, when it ends, and the way to the card page that decides it */
function drawRequest(q) {
  const row = el('div', 'frontend-request', '');
  row.dataset.id = q.id;
  const name = el('div', 'frontend-name', '');
  name.textContent = q.name ? t('Calls itself “{name}”', { name: q.name }) : t('A frontend with no name');
  const taken = q.nameTaken ? [el('div', 'bnew-hint frontend-name-taken', t('A paired frontend already carries this name.'))] : [];
  const origin = el('div', 'bnew-hint frontend-origin', '');
  origin.textContent = q.origin ? t('It states the origin {origin}', { origin: q.origin }) : t('Not a web page: no origin');
  const ends = el('div', 'bnew-hint frontend-ends', t('It ends at {time}.', { time: clock(q.endsAt) }));
  const link = document.createElement('a');
  link.className = 'frontend-compare'; link.href = `/card.html#frontend/${encodeURIComponent(q.id)}`; link.target = '_blank'; link.rel = 'noopener';
  link.textContent = t('Compare the key and decide');
  row.append(name, ...taken, origin, ends, link);
  return row;
}

/** «Add a frontend»: the one-time word, shown ONCE in this dialog (never in a list, a mirror or a toast), with when it ends */
function drawWord(host, a) {
  host.replaceChildren();
  if (!a || !a.ok) { host.append(el('div', 'bwho-refusal frontend-word-refused', (a && a.error) || t('No word was made.'))); return; }
  host.append(
    el('div', 'bnew-hint', t('Type this word into your frontend within ten minutes. It works once.')),
    el('div', 'frontend-word', a.word),
    el('div', 'bnew-hint frontend-word-ends', t('It ends at {time}.', { time: clock(a.endsAt) })),
    el('div', 'bnew-hint frontend-word-address', a.address ? t('This VibeSpace\'s address: {address}', { address: a.address }) : t('No public address is set for this VibeSpace: the frontend uses the address you reach it at.')),
    el('div', 'bnew-hint', t('Then compare its key words with the ones the hub shows on its card page, and pin it there.')),
  );
}

export function openFrontendsDialog() {
  const ss = getStateSync();
  const kept = new Map();   // row id → the last answer a press got here (r8901 (1): a redraw never erases it)
  const made = new Map();   // row id → its row, made once
  let live = true, asked = 0, drawn = 0;   // the asks counted; the newest answer drawn
  const onAny = () => { refresh(); };
  // one subject: the person's one list of paired frontends — whichever door opens it, it is the same list
  const shell = createModalShell({ id: 'frontends-dialog', opener: 'person', title: t('Paired frontends'), dialogClass: 'bwho-dialog frontends-dialog', kind: 'form',
    onClose: () => { live = false; try { ss?.off?.('frontends', '*', onAny); } catch { } } });
  if (shell.raised) return shell;
  const intro = el('div', 'bnew-hint frontends-intro', t('A paired frontend is an app, a command-line tool or a web page of your own on another address. It reads your For-you list after you pin its key on the hub\'s own card page.'));
  const list = el('div', 'frontends-list', '');
  const wordHost = el('div', 'frontends-word', '');
  const addBtn = btn(t('Add a frontend'), async () => drawWord(wordHost, await post('/api/frontends/word')), 'frontends-add');
  shell.body.append(intro, list, addBtn, wordHost);
  async function refresh() {
    const mine = ++asked, r = readAnswer(await fetchJson('/api/frontends/read', { method: 'POST' }));
    if (!live || mine < drawn) return;   // a newer answer is drawn already
    drawn = mine;
    const why = r && (r.unread || r.error);   // the store held, or the read itself failed: said as NOT READ, never as an empty list
    if (why || !r || !Array.isArray(r.frontends)) { layRows(list, [el('div', 'bwho-refusal frontends-unread', t('The paired frontends could not be read: {why}', { why: why || t('VibeSpace did not answer') }))]); addBtn.hidden = true; return; }
    addBtn.hidden = !!(r && r.on === false);   // off: its sentence below, never a control that cannot act
    const asks = r && Array.isArray(r.pairing) ? r.pairing : [];
    const want = asks.length ? [el('div', 'frontends-asking', t('Asking to be paired')), ...asks.map(drawRequest)] : [];
    const rows = r && Array.isArray(r.frontends) ? r.frontends : [];
    for (const f of rows) {
      const old = made.get(f.id);
      if (old && old.state === f.state) old.draw(f); else made.set(f.id, makeRow(f, refresh, kept));
      want.push(made.get(f.id).el);
    }
    for (const id of [...made.keys()]) if (!rows.some((f) => f.id === id)) made.delete(id);
    if (!rows.length) want.push(el('div', 'bnew-hint', t('No frontend is paired.')));
    if (r && r.on === false) want.push(el('div', 'bnew-hint frontends-off', t('Pairing is off, so no word can be made.')));
    layRows(list, want);
  }
  try { ss?.init?.('frontends').then(() => { if (live) ss?.on?.('frontends', '*', onAny); }).catch(() => {}); } catch { /* the list reads by itself */ }   // closed before the mirror answered: no listener is left behind
  refresh();
  return shell;
}
