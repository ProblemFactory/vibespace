// B-ca30 unit 2 (主开发 r9427 fork (a), r9429, r9382 (3) (4)): THE CONFIRM of «Move now…» on a terminal notice that keeps billing paid
// overage. It reads the hub's plan (nothing written) and says it first (src/pool-terminal-move.js: the words, PURE). A plan the hub
// refuses opens to its sentence with NO move offered (no greyed control): Close only. «Move now» POSTs the target it SHOWED (another one
// now is refused by name, nothing ended); the answer carries the ONE restart this page runs itself: the page road (manage-agents
// _poolColdRestart) restarts it in its own terminal window, the same window id and place, nothing sent into it. A refusal is a toast.
import { t } from './i18n.js';
import { stampAt as when } from './page-time.js';
import { createModalShell, fetchJson, showToast } from './utils.js';
import { moveLines, refusalLine } from '../pool-terminal-move.js';

const words = (l) => t(l.key, l.params || {});
const fmtTime = (ms) => when(new Date(Number(ms)), { full: true });

/** openTerminalMoveDialog(app, rec) — rec = the For-you item (its sessionKey names the conversation). -> 'moved' | 'refused' | 'closed' | 'failed' */
export async function openTerminalMoveDialog(app, rec) {
  const key = rec && typeof rec.sessionKey === 'string' ? rec.sessionKey : '';
  const p = key ? await fetchJson('/api/accounts/pool-terminal/plan/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) }) : null;
  if (!p || typeof p !== 'object' || (p.ok !== true && typeof p.code !== 'string')) {
    showToast(t('Could not read where it would move: {reason}', { reason: (p && p.error) || t('server unreachable') }), { type: 'error' });
    return 'failed';
  }
  return new Promise((resolve) => {
    let settled = false;
    const settle = (v) => { if (!settled) { settled = true; resolve(v); } };
    const { dialog, body, close } = createModalShell({ id: 'pool-terminal-move-dialog', title: t('Move this conversation now'), bodyClass: 'pool-terminal-move-body', minWidth: 'min(460px, 92vw)', escapeToClose: true, onClose: () => settle('closed'), kind: 'decision' }); // decision: it ends a conversation and resumes it on another account
    const line = (l, cls) => { const el = document.createElement('div'); el.className = cls; el.textContent = words(l); body.appendChild(el); };
    if (p.ok === true) for (const l of moveLines(p)) line(l, 'pool-terminal-move-line');
    else line(refusalLine(p.code, p, { fmtTime }), 'pool-terminal-move-refusal usage-warn');
    const footer = document.createElement('div'); footer.className = 'dialog-footer';
    const cancel = document.createElement('button'); cancel.className = 'btn-cancel'; cancel.textContent = p.ok === true ? t('Cancel') : t('Close');
    cancel.onclick = () => close();
    footer.appendChild(cancel);
    if (p.ok === true) {   // a refused plan offers NO move: its sentence and Close only
      const go = document.createElement('button'); go.className = 'btn-create pool-terminal-move-confirm'; go.textContent = t('Move now');
      go.onclick = async () => {
        go.remove();   // ONE press: the button leaves (never a greyed control)
        const r = await fetchJson('/api/accounts/pool-terminal/move', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, expectTo: p.to, expectPays: Object.prototype.hasOwnProperty.call(p, 'toPays') ? p.toPays : 'unknown' }) });
        if (r && r.ok === true && r.restart && Array.isArray(r.restart.affected)) {
          for (const sess of r.restart.affected) { try { app._poolColdRestart(sess, r.restart.poolId); } catch { } }
          showToast(t('Moving "{title}" onto {target}: its terminal window restarts on this page', { title: String(p.title || ''), target: String(p.toName || p.to || '') }));
          settle('moved'); close();
          return;
        }
        showToast(words(refusalLine(r && typeof r.code === 'string' ? r.code : 'no-answer', { ...p, ...(r || {}) }, { fmtTime })), { type: 'error' });   // r9719 (d): no answer is said as such
        settle('refused'); close();
      };
      footer.appendChild(go);
    }
    dialog.appendChild(footer);
  });
}
