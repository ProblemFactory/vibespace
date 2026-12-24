/**
 * THE FORK DIALOG: WHAT A FORK STARTS IN IS SAID BEFORE IT STARTS (row B-a545, 主开发 r16905 / r16912, lane bl-accounts).
 *
 * THE HUB DECIDES (src/server/fork-start.js; the rule is PURE src/fork-keeps.js): a fork starts with no more leave than its source keeps. This page sends the create's own words ahead of it (`fork-start`),
 * shows the answer as one line, and asks again as «Fork & Send» is pressed, BEFORE the dialog closes: a fork the hub refuses, or a hub that does not answer, leaves the dialog open with what was typed. Closed while the
 * hub is asked, nothing is started, and that is said with the way back to the words.
 * A fork refused later (its folder, its account) has a window by then: that window gets the door back to the same title and message.
 */
import { t } from './i18n.js';
import { i18nParams } from './stopped-why.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { enterSubmits } from './chat-enter-keys.js';
import { pressSays, showToast, stripCwdHostLabel } from './utils.js';

const el = (id) => document.getElementById(id);
const ANSWER_MS = 15000;

/** what the hub is asked: the words `createSession` puts into the fork's create, its instance defaults among them */
export function forkAsk(app, info) {
  const backend = info.backend || 'claude', d = app._getBackendSessionDefaults(backend);
  return { type: 'fork-start', reqId: `fork-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, backend, resumeId: info.backendSessionId || info.sessionId, hostId: info.host || info.hostId || undefined,
    cwd: stripCwdHostLabel(info.cwd) || undefined, mode: info.webuiMode || app.settings.get('session.defaultMode') || 'chat', permissionMode: d.permission || undefined, extraArgs: d.extraArgs || undefined };
}
/** → the hub's answer ({ok: true, mode, from, keeps} | {ok: false, message, i18n}), or {ok: false, unanswered: true} */
export function askForkStart(app, info) {
  const ask = forkAsk(app, info);
  return new Promise((done) => {
    const stop = app.ws.request(ask, (m) => { if (m.type !== 'fork-start' || m.reqId !== ask.reqId) return false; done(m); return true; },
      { timeoutMs: ANSWER_MS, onTimeout: () => { stop(); done({ ok: false, unanswered: true }); }, resend: true });
  });
}
/** the line, for a fork that can start */
export function forkStartWords(v, backend) {
  const mode = permissionModeWords(backend, v.mode, t) || v.mode, k = v.keeps || {};
  const said = v.from === 'kept' ? t('Permission mode of the fork, taken from this conversation: {mode}.', { mode })
    : v.from === 'asks' ? t('Permission mode of the fork: {mode}. How this conversation’s own mode compares with your default is not known, so the fork takes the one that asks more.', { mode })
    : t('Permission mode of the fork: {mode}.', { mode });
  return said + (k.deny ? ' ' + t('Tools switched off for this conversation stay off in the fork.') : '') + (k.sandbox || k.approval ? ' ' + t('The sandbox and approvals picked for this conversation come along.') : '');
}
const refusalWords = (v) => (v.unanswered ? t('VibeSpace did not answer, so nothing was started. What you typed is still here: try again in a moment.') : (v.i18n && v.i18n.key ? t(v.i18n.key, i18nParams(v.i18n)) : t(v.message || 'Session create failed')));

function line(text, refused = false) {
  const p = el('fork-starts-in');
  if (!p) return;
  p.textContent = text; p.classList.toggle('hidden', !text); p.classList.toggle('dialog-error', refused);
}
/** why a press starts nothing now (the button stays live and says it: utils.js pressSays), or null */
function whyNot(app) {
  if (!(el('fork-first-message')?.value || '').trim()) return t('Type the first message of the fork first.');
  return app._forkTurn && app._forkAsking === app._forkTurn ? t('Checking what this fork may start with. It starts as soon as VibeSpace answers.') : null;
}
const sync = (app) => app._forkSays?.refresh();
const stands = (app, turn) => app._forkTurn === turn && !el('dialog-fork')?.classList.contains('hidden');

/** The dialog was opened for `info` (App._openForkDialog): its line. `_forkTurn` = this showing of it: an answer for an earlier one is nobody's */
export function showForkStart(app, info) {
  const turn = (app._forkTurn = (app._forkTurn || 0) + 1);
  line(''); if (el('fork-press-says')) el('fork-press-says').textContent = '';
  askForkStart(app, info).then((v) => {
    if (!stands(app, turn) || app._forkAsking === turn || app._forkSaid === turn) return;   // (closed, or a press has asked since: that answer is the newer one)
    if (v.ok) line(forkStartWords(v, info.backend || 'claude')); else if (!v.unanswered) line(refusalWords(v), true);
  });
}
/** «Fork & Send»: judged first; the dialog closes only for a fork the hub would start */
export async function sendFork(app) {
  const ta = el('fork-first-message'), info = app._pendingFork, turn = app._forkTurn;
  if (!ta || !ta.value.trim() || !info || app._forkAsking === turn) return;
  const typed = () => ({ text: ta.value.trim(), at: app._pendingForkAt, title: (el('fork-title')?.value || '').trim() }), was = typed();
  app._forkAsking = turn; app._forkSaid = turn; sync(app);
  const v = await askForkStart(app, info);
  if (app._forkAsking === turn) app._forkAsking = 0;
  if (!stands(app, turn) || app._pendingFork !== info) {   // (closed, or opened for another conversation meanwhile: nobody asks for this fork any more)
    showToast(t('The Fork dialog was closed before VibeSpace answered, so nothing was started.'), { duration: 9000, action: { label: AGAIN(), run: () => app._openForkDialog(info, was.at, was) } });
    return;
  }
  sync(app);
  if (!v.ok) { line(refusalWords(v), true); return; }
  const { text, at, title } = typed();
  if (!text) return;
  app._pendingFork = null; app._pendingForkAt = null;
  app.hideDialogs();
  app._doForkSession(info, text, at, title);
}
export function wireForkDialog(app) {
  const ta = el('fork-first-message'), btn = el('btn-fork-send');
  if (!ta || !btn) return;
  app._forkSays = pressSays(btn, () => whyNot(app), { line: el('fork-press-says') });
  ta.addEventListener('input', () => sync(app));
  btn.addEventListener('click', () => { sendFork(app); });
  ta.addEventListener('keydown', (e) => { if (enterSubmits(e) && !e.shiftKey) { e.preventDefault(); btn.click(); } });
}
const AGAIN = () => t('Open the fork again with what you typed');
/** A fork refused after its dialog closed: the window that says why keeps the way back to what was typed */
export function forkAgainDoor(app, win, { info, at, title, text }) {
  if (!win || !win.content) return;
  const d = document.createElement('div'), b = document.createElement('button');
  d.className = 'empty-hint empty-hint-door'; d.style.cssText = 'padding:0 24px 24px';
  b.type = 'button'; b.className = 'btn-cancel fork-again-door'; b.textContent = AGAIN();
  b.onclick = () => app._openForkDialog(info, at, { title, text });
  d.appendChild(b); win.content.appendChild(d);
}
/** A TERMINAL's fork has no dialog: its window says it, and a toast too where the fork is held to its source (a full-screen program draws over the window's first line) */
export function sayForkInTerminal(term, branch, backend, name) {
  if (!branch || (!branch.mode && !branch.keeps)) return;
  const words = forkStartWords(branch, backend);
  try { term.terminal.write(`\x1b[90m[${words}]\x1b[0m\r\n`); } catch { /* its window is gone */ }
  if (branch.from === 'kept' || branch.from === 'asks' || branch.keeps) showToast(`${name}: ${words}`, { duration: 9000 });
}
