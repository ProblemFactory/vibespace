// HOW ANOTHER BROWSER GETS IN (row B-bc56; the rule: src/first-open.js, the doors: src/auth.js): the dialog behind ⚙ → System → «Other browsers…» — the address that another computer opens and the code it is asked for the first time, every other
// browser out in one press, and, on a VibeSpace from before the codes, the press that begins to ask for one. The first steps draw the same two lines (src/lib/setup-flows.js), and the For-you item `no-sign-in` (src/foryou-actions.js) has its two
// presses here. What holds now is the hub's word, asked each time: the page keeps none of it.
import { escHtml, fetchJson, showToast, createModalShell, copyText } from './utils.js';
import { t } from './i18n.js';
import { UI_ICONS } from './icons.js';

const post = (path) => fetchJson(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
/** what holds here now: { asked, mayAsk, at: [{ kind, base }], code, link, cmd } | { error } | null */
export const firstCodeNow = () => fetchJson('/api/auth/first-code');
const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };

/** what a person copies off the screen into another one, with a press that copies it */
function copyLine(text, cls) {
  const row = el('div', `way-in-line ${cls}`);
  row.innerHTML = `<code>${escHtml(text).replace(/(:\/\/|[.:-])/g, '$1<wbr>')}</code><button type="button" class="way-in-copy" title="${escHtml(t('Copy'))}" aria-label="${escHtml(t('Copy'))}">${UI_ICONS.copy}</button>`;
  row.querySelector('button').onclick = () => { copyText(text); showToast(t('Copied!')); };
  return row;
}
const REACH = { lan: () => t('Available on the same network'), tailscale: () => t('Available on your Tailscale network') };
/** THE TWO LINES: the address to open there, and the code it asks for the first time (none while a password is on) */
export function wayIn(w) {
  const box = el('div', 'way-in'), at = (w && w.at) || [];
  if (at.length) {
    box.append(el('p', 'way-in-say', t('Address for other browsers and computers:')));
    for (const a of at) { const r = copyLine(a.base, 'is-address'); if (at.length > 1 && REACH[a.kind]) r.append(el('span', 'way-in-note', REACH[a.kind]())); box.append(r); }
  }
  if (w && w.code) box.append(el('p', 'way-in-say', at.length ? t('Access code, entered once in each browser:') : t('Access code for other browsers, entered once in each:')), copyLine(w.code, 'is-code'));
  return box;
}

/** from now on every browser is asked for a code, this one stays in → true: it is so */
async function beginToAsk(app) {
  const r = await post('/api/auth/ask-code');
  if (!r || r.error) { showToast(t('Could not turn on the access code: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return false; }
  if (r.notKept) showToast(t('This setting could not be saved to disk, so no access code is required after VibeSpace restarts. Free up disk space, then select “Sign out other browsers”.'), { type: 'error' });
  app._asksCode = true; app._settingsUI?.redrawOpen?.(); openBrowsersDialog(app); return true;   // (the open Settings says whether a sign-in is off)
}

export async function openBrowsersDialog(app) {
  const { body, close, raised } = createModalShell({ id: 'browsers-dialog', title: t('Other browsers'), bodyClass: 'browsers-dialog-body', minWidth: '400px', escapeToClose: true, kind: 'form' });   // one subject: this VibeSpace's own way in, drawn anew at each opening
  if (raised) body.textContent = '';   // what it showed may be over: asked again
  const draw = (w) => {
    body.textContent = '';
    if (!w || w.error) { body.append(el('p', 'cfg-err', t('VibeSpace is not responding. Close this window and open it again.'))); return; }
    const on = !!app._authEnabled, sso = !!app._ssoEnabled;
    /** one thing that can be done, what it does beside its press */
    const act = (words, label, cls, fn) => { const row = el('div', 'browsers-act'), b = el('button', cls, label); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await fn(); } finally { b.disabled = false; } }; row.append(el('span', 'browsers-act-words', words), b); body.append(row); };
    body.append(wayIn(w));
    if (!w.asked) body.append(el('p', 'way-in-say', on ? (sso ? t('Other browsers sign in with your organization’s single sign-on.') : t('Other browsers sign in with the password.')) : t('No password or access code is set. Anyone who can open this VibeSpace can use it.')));
    const setPassword = () => { close(); app._showPasswordDialog(); };
    if (!on && w.mayAsk) act(t('Other browsers need an access code the first time. This browser stays signed in.'), t('Require access code'), 'btn-create', () => beginToAsk(app));
    if (!on) act(w.asked ? t('After you set a password, other browsers have to sign in with it, and the access code stops working. This browser stays signed in.') : t('After you set a password, other browsers have to sign in with it. This browser stays signed in.'), t('Set password…'), w.mayAsk ? 'btn-cancel' : 'btn-create', setPassword);
    if (w.asked || on) {
      act(w.asked ? t('All other browsers are signed out and need a new access code to open VibeSpace again. This browser stays signed in.') : t('All other browsers are signed out and have to sign in again. This browser stays signed in.'), t('Sign out other browsers'), 'btn-cancel cfg-danger', async () => {
        const r = await post('/api/auth/end-others');
        if (!r || r.error) { showToast(t('Could not sign out other browsers: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return; }
        showToast(r.ended ? t('Other browsers signed out: {n}', { n: r.ended }) : t('No other browsers are signed in.'));
        if (r.notKept) showToast(t('The new access code could not be saved to disk, so the previous one works again after VibeSpace restarts. Free up disk space, then select “Sign out other browsers” again.'), { type: 'error' });   // whoever was put out knows the old one
        draw(await firstCodeNow());
      });
    }
  };
  draw(await firstCodeNow());
}

/** the two presses of the For-you item → true when the item is over (a password ends it by itself, once it is set) */
export async function answerNoSignIn(app, answer) {
  if (answer === 'code') return beginToAsk(app);
  app._showPasswordDialog(); return false;
}
