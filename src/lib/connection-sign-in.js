// «Sign in…» — ONE declared connection's sign-in (row B-2565 «Connections», unit U2 — lane bl-tests-chrome, 主开发 r6825). The For-you
// card's door opens it (src/foryou-actions.js row connection-sign-in, door 'connection'). What it shows is the hub's LIVE sign-in of
// this connection — the connections mirror's runtime part, held in memory only (src/server/connection-engine.js):
//   · «Open the approval page» ONLY when the address the tool printed passed the declared host's verdict — set by PROPERTY, opened
//     in a new tab: the person's own navigation; the hub fetches nothing from that address, ever;
//   · the code, as text; «The tool said:» with its last lines, as TEXT (textContent — never markup);
//   · «Stop this sign-in» while a child waits; «Sign in…» / «Renew…» and «Check now» when none runs. No greyed button: a press that
//     cannot act now is not drawn.
import { t } from './i18n.js';
import { fetchJson, showToast, createModalShell, getStateSync } from './utils.js';
import { btn, el } from './channel-chrome.js';

const post = (url) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
const RUNNING = Object.freeze(['starting', 'waiting', 'reading', 'after']);
const phaseWords = (s) => {
  if (!s) return '';
  if (s.phase === 'starting') return t('Starting the sign-in…');
  if (s.phase === 'waiting') return t('Waiting for your approval.');
  if (s.phase === 'reading') return t('Reading the connection…');
  if (s.phase === 'after') return t('Signed in — running the commands declared for after a sign-in…');
  if (s.phase === 'signed-in') return t('Signed in.');
  if (s.phase === 'ended') return t('This sign-in ended: {why}', { why: s.why || (s.signal ? s.signal : `exit ${s.exitCode}`) });
  return '';
};

export async function openConnectionSignIn(app, id) {
  const ss = getStateSync();
  try { await ss?.init?.('connections'); } catch { /* the store's own words say a held read */ }
  let row = ss?.get?.('connections', id) || null;
  if (!row) { showToast(t('This connection is no longer declared — there is nothing to sign in to.'), { type: 'error' }); return null; }
  const onRow = (v) => { row = v || null; draw(); };
  const shell = createModalShell({ id: 'connection-sign-in', key: String(id), opener: 'person', title: t('Sign in: {label}', { label: row.label || id }),
    dialogClass: 'bwho-dialog conn-signin-dialog', kind: 'form', onClose: () => { try { ss?.off?.('connections', id, onRow); } catch { } } });
  if (shell.raised) return shell;
  const body = shell.body;
  const state = el('div', 'bnew-hint conn-signin-state', '');
  const linkRow = el('div', 'conn-signin-link', '');
  const code = el('div', 'conn-signin-code', '');
  const vendor = el('div', 'bnew-hint conn-signin-vendor', t('What the page asks is the vendor’s, not VibeSpace’s.'));
  const saidHead = el('div', 'bnew-field-head', t('The tool said:'));
  const said = document.createElement('pre'); said.className = 'conn-signin-said';
  const acts = el('div', 'conn-signin-acts', '');
  body.append(state, linkRow, code, vendor, saidHead, said, acts);
  const press = async (path) => {
    let r; try { r = await post(`/api/connections/${encodeURIComponent(id)}/${path}`); } catch (e) { r = { ok: false, error: e && e.message }; }
    if (!r || !r.ok) showToast((r && r.error) || t('VibeSpace could not do that now.'), { type: 'error' });
  };
  function draw() {
    if (!row) { state.textContent = t('This connection was removed.'); linkRow.replaceChildren(); code.textContent = ''; said.textContent = ''; saidHead.style.display = 'none'; acts.replaceChildren(); return; }
    const s = row.signIn || null, running = !!(s && RUNNING.includes(s.phase));
    state.textContent = s ? phaseWords(s) : row.lastReading && row.lastReading.signedIn === false ? t('Its last reading says it is signed out.') : '';
    linkRow.replaceChildren();
    if (s && s.phase === 'waiting' && s.link) {
      const a = document.createElement('a');
      a.className = 'conn-signin-open'; a.textContent = t('Open the approval page'); a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.href = s.link;   // by property: the address passed the declared host's verdict at the hub
      linkRow.appendChild(a);
    } else if (s && s.phase === 'waiting' && s.code) linkRow.textContent = t('No link is shown: the tool gave none on the declared host.');
    code.textContent = s && s.code ? t('Code: {code}', { code: s.code }) : '';
    vendor.style.display = s && s.phase === 'waiting' ? '' : 'none';
    said.textContent = s && Array.isArray(s.lines) ? s.lines.join('\n') : '';
    saidHead.style.display = said.textContent ? '' : 'none';
    acts.replaceChildren();
    if (s && s.phase === 'waiting') acts.appendChild(btn(t('Stop this sign-in'), () => press('sign-in/stop')));
    if (!running) {
      acts.appendChild(btn(row.lastReading && row.lastReading.signedIn === false ? t('Sign in…') : t('Renew…'), () => press('sign-in')));
      acts.appendChild(btn(t('Check now'), () => press('check')));
    }
  }
  ss?.on?.('connections', id, onRow);
  draw();
  return shell;
}
