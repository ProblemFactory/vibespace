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
const REACH = { lan: () => t('works in the same network'), tailscale: () => t('works on your Tailscale') };
/** THE TWO LINES: the address to open there, and the code it asks for the first time (none while a password is on) */
export function wayIn(w) {
  const box = el('div', 'way-in'), at = (w && w.at) || [];
  if (at.length) {
    box.append(el('p', 'way-in-say', t('In another browser or on another computer, open:')));
    for (const a of at) { const r = copyLine(a.base, 'is-address'); if (at.length > 1 && REACH[a.kind]) r.append(el('span', 'way-in-note', REACH[a.kind]())); box.append(r); }
  }
  if (w && w.code) box.append(el('p', 'way-in-say', at.length ? t('The first time, it asks for this code:') : t('Another browser is asked for this code the first time it opens VibeSpace:')), copyLine(w.code, 'is-code'));
  return box;
}

/** from now on every browser is asked for a code, this one stays in → true: it is so */
async function beginToAsk(app) {
  const r = await post('/api/auth/ask-code');
  if (!r || r.error) { showToast(t('VibeSpace could not begin to ask for a code: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return false; }
  app._asksCode = true; app._settingsUI?.redrawOpen?.(); openBrowsersDialog(app); return true;   // (the open Settings says whether a sign-in is off)
}

export async function openBrowsersDialog(app) {
  const { body, close, raised } = createModalShell({ id: 'browsers-dialog', title: t('Other browsers'), bodyClass: 'browsers-dialog-body', minWidth: '400px', escapeToClose: true, kind: 'form' });   // one subject: this VibeSpace's own way in, drawn anew at each opening
  if (raised) body.textContent = '';   // what it showed may be over: asked again
  const draw = (w) => {
    body.textContent = '';
    if (!w || w.error) { body.append(el('p', 'cfg-err', t('VibeSpace did not answer. Close this and open it again.'))); return; }
    const on = !!app._authEnabled, sso = !!app._ssoEnabled;
    /** one thing that can be done, what it does beside its press */
    const act = (words, label, cls, fn) => { const row = el('div', 'browsers-act'), b = el('button', cls, label); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await fn(); } finally { b.disabled = false; } }; row.append(el('span', 'browsers-act-words', words), b); body.append(row); };
    body.append(wayIn(w));
    if (!w.asked) body.append(el('p', 'way-in-say', on ? (sso ? t('They get in by the sign-in of your organization.') : t('They get in by the password.')) : t('VibeSpace asks for no password and no code here: whoever can open it can use it.')));
    const setPassword = () => { close(); app._showPasswordDialog(); };
    if (!on && w.mayAsk) act(t('Each browser is then asked once for a code. This one stays in.'), t('Ask each browser for a code from now on'), 'btn-create', () => beginToAsk(app));
    if (!on) act(w.asked ? t('With a password they get in by it, and this code is over.') : t('With a password they get in by it.'), t('Set password…'), w.mayAsk ? 'btn-cancel' : 'btn-create', setPassword);
    if (w.asked || on) {
      act(w.asked ? t('Other browsers are then asked for a new code. This browser stays in.') : t('Other browsers then have to sign in again. This browser stays in.'), t('Sign out all other browsers'), 'btn-cancel cfg-danger', async () => {
        const r = await post('/api/auth/end-others');
        if (!r || r.error) { showToast(t('The other browsers could not be signed out: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return; }
        showToast(r.ended ? t('Other browsers signed out: {n}', { n: r.ended }) : t('No other browser was signed in.'));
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
