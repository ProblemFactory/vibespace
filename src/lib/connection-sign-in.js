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
/** r6944: the ended reason in THIS page's language — the engine sends a code from its closed set and its numbers (the English `why` only
 *  for a code this page does not know) */
const whyWords = (s) => {
  const p = s.whyParams || {};
  switch (s.whyCode) {
    case 'stopped': return t('you stopped it');
    case 'edited': return t('the connection was changed while it ran');
    case 'changed': return t('the connection changed while it ran');
    case 'removed': return t('the connection was removed');
    case 'bound': return t('VibeSpace ended it after its own one-hour bound');
    case 'exit': return t('the tool ended with exit {exitCode}', { exitCode: p.exitCode });
    case 'signal': return t('the tool was ended by {signal}', { signal: p.signal });
    case 'not_started': return t('the tool could not be started ({code})', { code: p.code });
    case 'reading_signed_out': return t('the tool ended, but the reading after it says signed out');
    case 'reading_unknown': return t('the tool ended, but the reading after it could not tell ({reason})', { reason: p.reason });
    case 'reading_refused': return t('the tool ended, but the reading after it was refused ({code})', { code: p.code });
    case 'after_failed': return t('signed in, but command {step} of {total} declared for after a sign-in ended with exit {exitCode}; the rest did not run', { step: p.step, total: p.total, exitCode: p.exitCode === null || p.exitCode === undefined ? '—' : p.exitCode });
    default: return s.why || (s.signal ? s.signal : `exit ${s.exitCode}`);
  }
};
/** r6944: each after-sign-in command's own result, drawn (which one ran, which failed and its exit) */
const stepReason = (a) => (a.whyCode === 'run_bound' ? t('it passed VibeSpace’s bound for one run') : a.whyCode === 'no_answer' ? t('it gave no answer') : a.whyCode === 'not_found' ? t('your login shell did not find the tool') : a.whyCode === 'shell_unanswered' ? t('your login shell did not answer') : a.whyCode === 'signal' ? t('it was ended by a signal') : (a.why || '—'));
const afterWords = (a) => (a.exitCode === 0 ? t('after the sign-in, command {step}: done', { step: a.step })
  : Number.isInteger(a.exitCode) ? t('after the sign-in, command {step}: exit {exitCode}', { step: a.step, exitCode: a.exitCode })
    : t('after the sign-in, command {step}: {reason}', { step: a.step, reason: stepReason(a) }));   // r7006: a step with no exit code draws its reason
const phaseWords = (s) => {
  if (!s) return '';
  if (s.phase === 'starting') return t('Starting the sign-in…');
  if (s.phase === 'waiting') return t('Waiting for your approval.');
  if (s.phase === 'reading') return t('Reading the connection…');
  if (s.phase === 'after') return t('Signed in — running the commands declared for after a sign-in…');
  if (s.phase === 'signed-in') return t('Signed in.');
  if (s.phase === 'ended') return t('This sign-in ended: {why}', { why: whyWords(s) });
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
  const afterList = el('div', 'bnew-hint conn-signin-after', '');
  body.append(state, linkRow, code, vendor, afterList, saidHead, said, acts);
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
    afterList.textContent = s && Array.isArray(s.after) ? s.after.map(afterWords).join('\n') : '';
    said.textContent = s && Array.isArray(s.lines) ? s.lines.join('\n') : '';
    saidHead.style.display = said.textContent ? '' : 'none';
    acts.replaceChildren();
    if (s && s.phase === 'waiting') acts.appendChild(btn(t('Stop this sign-in'), () => press('sign-in/stop')));
    if (!running) {
      // r6944: «Renew…» only where a renew verb is declared and the reading does not say signed out — the engine's own rule
      const renews = !!(row.verbs && row.verbs.renew) && !(row.lastReading && row.lastReading.signedIn === false);
      acts.appendChild(btn(renews ? t('Renew…') : t('Sign in…'), () => press('sign-in')));
      acts.appendChild(btn(t('Check now'), () => press('check')));
    }
  }
  ss?.on?.('connections', id, onRow);
  draw();
  return shell;
}
