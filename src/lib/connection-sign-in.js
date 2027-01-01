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
import { settingsDoor } from './need-line.js';
import { heldIn } from '../team-record.js';
import { wakeButtonWords, lastWakeWords } from './connections-dialog-model.js';   // U5: the button's count, the last wake's words

const post = (url, data = {}) => fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
const RUNNING = Object.freeze(['starting', 'waiting', 'reading', 'after']);
/** r7170: a refused press is said by its CODE in this page's language — never the hub's raw words. Every code the three presses
 *  (Check now, Sign in / Renew, Stop) are answered with has its sentence; a code this page does not know: its cleaned code word */
const REFUSED = Object.freeze({
  connections_off: () => t('Connections are off — turn on «Connections» in Settings first.'),
  no_such_connection: () => t('This connection is no longer declared.'),
  connection_changed: () => t('The connection changed or was removed meanwhile — nothing was started.'),
  sign_in_running: () => t('A sign-in of this connection is already running.'),
  no_sign_in: () => t('No sign-in of this connection is running.'),
  tool_not_found: () => t('Your login shell did not find the tool — nothing was started.'),
  shell_unanswered: () => t('Your login shell did not answer — nothing was started.'),
  not_started: () => t('The tool could not be started.'),
  not_written: () => t('VibeSpace could not save that yet — it tries again by itself.'),
});
const refusalWords = (r) => (r && Object.prototype.hasOwnProperty.call(REFUSED, r.code) ? REFUSED[r.code]()
  : r && r.code ? t('VibeSpace could not do that now ({code}).', { code: String(r.code).replace(/[^\w.-]/g, '').slice(0, 40) }) : t('VibeSpace could not do that now.'));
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
  if (s.phase === 'not-found') return s.whyCode === 'shell_unanswered' ? t('Your login shell did not answer.') : t('«{command}» was not found by your login shell.', { command: (s.whyParams && s.whyParams.command) || '' });   // r7388 F2
  if (s.phase === 'ended') return t('This sign-in ended: {why}', { why: whyWords(s) });
  return '';
};

export async function openConnectionSignIn(app, id) {
  const ss = getStateSync();
  let read = false;   // 主开发 r11052: the start's ANSWER decides — «no longer declared» only of a store that was READ
  try { read = (await ss?.init?.('connections')) === true; } catch { read = false; }
  let row = ss?.get?.('connections', id) || null;
  if (!row) { showToast(read ? t('This connection is no longer declared — there is nothing to sign in to.') : t('The declared connections could not be read right now: the sign-in did not open. Press Sign-in… again in a moment.'), { type: 'error' }); return null; }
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
  // r7388 F5: the toast's door to the Settings switch — the sheet steps aside at that press (on a phone it covers Settings)
  const stepAside = (d) => (d ? { ...d, run: () => { try { shell.close(); } catch { } d.run(); } } : null);
  const press = async (path, data = {}) => {
    const r = await post(`/api/connections/${encodeURIComponent(id)}/${path}`, data);   // fetchJson: the answer's body, or null when nothing came back
    // the switch off: the toast carries its door — «Open in Settings…» on the Connections switch (src/ui-needs.js row connections-off)
    if (!r || !r.ok) showToast(refusalWords(r), { type: 'error', ...(r && r.code === 'connections_off' ? { action: stepAside(settingsDoor(app, 'connections.cliLogins')) } : {}) });
  };
  function draw() {
    // r7388 F3: what belonged to the sign-in goes with it — the vendor's line and the after-sign-in list too
    if (!row) { state.textContent = t('This connection was removed.'); linkRow.replaceChildren(); code.textContent = ''; said.textContent = ''; saidHead.style.display = 'none'; vendor.style.display = 'none'; afterList.textContent = ''; acts.replaceChildren(); return; }
    const s = row.signIn || null, running = !!(s && RUNNING.includes(s.phase));
    state.textContent = s ? phaseWords(s) : row.lastReading && row.lastReading.signedIn === false ? t('Its last reading says it is signed out.') : '';
    if (!s && row.lastWake) state.textContent = [state.textContent, lastWakeWords(row.lastWake, t)].filter(Boolean).join(' ');   // U5 (r11266 (d)): the last wake stands here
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
    // r7388 F2: the tool not found — under the card's own sentence, its hint (never an after-sign-in list there)
    if (s && s.phase === 'not-found') afterList.textContent = s.whyCode === 'shell_unanswered' ? t('Nothing was started — check again.') : t('Nothing was started. Install the tool, or correct the command in the connection.');
    said.textContent = s && Array.isArray(s.lines) ? s.lines.join('\n') : '';
    saidHead.style.display = said.textContent ? '' : 'none';
    acts.replaceChildren();
    if (s && s.phase === 'waiting') acts.appendChild(btn(t('Stop this sign-in'), () => press('sign-in/stop')));
    // r7388 F2: ask the shell again — never «Renew» a tool never found
    if (!running && s && s.phase === 'not-found') acts.appendChild(btn(t('Check now'), () => press('check')));
    else if (!running) {
      // r6944: «Renew…» only where a renew verb is declared and the reading does not say signed out — the engine's own rule
      const renews = !!(row.verbs && row.verbs.renew) && !(row.lastReading && row.lastReading.signedIn === false);
      // U5 (主开发 r11263 / r11266): the button carries the money word and the count it shows; the press posts the ids it counted
      const all = Array.isArray(row.waiterIds) ? [...row.waiterIds] : [], shown = all.filter((c) => !heldIn(app.sidebar && app.sidebar._tasks, c, Date.now()));   // (whoever is on hold in its team is told once that ends, and no press for all of them ends it)
      if (all.length > shown.length) state.textContent = [state.textContent, t('On hold in a team, and told once that ends: {n}.', { n: all.length - shown.length })].filter(Boolean).join(' ');
      acts.appendChild(btn(wakeButtonWords(renews, shown.length, t) || (renews ? t('Renew the sign-in…') : t('Sign in…')), () => press('sign-in', { shown })));   // r7170: the card's word (its own key: the vault window's «Renew…» keeps its own)
      acts.appendChild(btn(t('Check now'), () => press('check')));
    }
  }
  ss?.on?.('connections', id, onRow);
  draw();
  return shell;
}
