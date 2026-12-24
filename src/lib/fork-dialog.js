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
import { inSaidOrder, isSummary } from '../rewind-door.js'; // PURE: what the agent still holds is one question, the rewind's and this one's

const el = (id) => document.getElementById(id);
const ANSWER_MS = 15000, SAY_MS = 300;   // …and when a press that is still being asked says so

/** «FORK FROM HERE»: does the agent still hold that message (`list` = the chat's messages)? 'taken' = a rewind took it back: nothing can be cut there · 'above' = a compaction's summary was said behind it: the agent
 *  holds it only where the compaction carried it over, and the page does not know which it did · '' = it does */
export function forkCutOf(list, msg) {
  if (msg && msg.rewound) return 'taken';
  const said = inSaidOrder(list || []), at = said.findIndex((m) => m && msg && m.id === msg.id);
  return at >= 0 && said.slice(at + 1).some(isSummary) ? 'above' : '';
}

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
    : v.from === 'args' ? t('Permission mode of the fork: {mode}, set by the default extra args.', { mode })   // row B-4492
    : t('Permission mode of the fork: {mode}.', { mode });
  return said + (k.deny ? ' ' + t('Tools switched off for this conversation stay off in the fork.') : '') + (k.sandbox || k.approval ? ' ' + t('The sandbox and approvals picked for this conversation come along.') : '')
    + (v.unkept ? ' ' + t('This cannot be saved with a terminal on another machine, so its next Resume takes your defaults.') : '');
}
const refusalWords = (v) => (v.unanswered ? t('VibeSpace did not answer, so nothing was started. What you typed is still here: try again in a moment.') : (v.i18n && v.i18n.key ? t(v.i18n.key, i18nParams(v.i18n)) : t(v.message || 'Session create failed')));

function startsLine(text, refused = false) {
  const p = el('fork-starts-in');
  if (!p) return;
  p.textContent = text; p.classList.toggle('hidden', !text); p.classList.toggle('dialog-error', refused);
}
/** why a press starts nothing now (the button stays live and says it: utils.js pressSays), or null */
function whyNot(app) {
  if (!(el('fork-first-message')?.value || '').trim()) return t('Type the first message of the fork first.');
  return app._forkTurn && app._forkAsking === app._forkTurn ? t('Checking what this fork may start with.') : null;
}
const sync = (app) => app._forkSays?.refresh();
const says = (text) => { const p = el('fork-press-says'); if (p) p.textContent = text || ''; };
const typed = (at) => ({ text: (el('fork-first-message')?.value || '').trim(), title: (el('fork-title')?.value || '').trim(), at });
/** a fork whose dialog was closed while the hub was asked: said, with the way back to its words. Where that button takes the dialog from another fork, the words typed for that one are offered back in the same way */
function closedUnasked(app, info, was) {
  const again = () => {
    const other = !el('dialog-fork')?.classList.contains('hidden') && app._pendingFork, words = typed(app._pendingForkAt);
    app._openForkDialog(info, was.at, was);
    if (other && words.text) closedUnasked(app, other, words);
  };
  showToast(t('The Fork dialog was closed before VibeSpace answered, so nothing was started.'), { duration: 9000, action: { label: AGAIN(), run: again } });
}
const stands = (app, turn) => app._forkTurn === turn && !el('dialog-fork')?.classList.contains('hidden');

/** The dialog was opened for `info` (App._openForkDialog): its line. `_forkTurn` = this showing of it: an answer for an earlier one is nobody's */
export function showForkStart(app, info) {
  const turn = (app._forkTurn = (app._forkTurn || 0) + 1);
  startsLine(''); says('');
  askForkStart(app, info).then((v) => {
    if (!stands(app, turn) || app._forkAsking === turn || app._forkSaid === turn) return;   // (closed, or a press has asked since: that answer is the newer one)
    if (v.ok) startsLine(forkStartWords(v, info.backend || 'claude')); else if (!v.unanswered) startsLine(refusalWords(v), true);
  });
}
/** «Fork & Send»: judged first; the dialog closes only for a fork the hub would start */
export async function sendFork(app) {
  const ta = el('fork-first-message'), info = app._pendingFork, turn = app._forkTurn;
  if (!ta || !ta.value.trim() || !info || app._forkAsking === turn) return;
  const was = typed(app._pendingForkAt);
  app._forkAsking = turn; app._forkSaid = turn; sync(app);
  setTimeout(() => { if (app._forkAsking === turn && app._forkTurn === turn) says(whyNot(app)); }, SAY_MS);
  const v = await askForkStart(app, info);
  if (app._forkAsking === turn) app._forkAsking = 0;
  if (!stands(app, turn) || app._pendingFork !== info) {   // (closed, or opened for another conversation meanwhile: nobody asks for this fork any more)
    closedUnasked(app, info, app._forkTurn === turn ? { ...typed(was.at) } : was);   // (closed only: its fields still hold what was typed since the press)
    return;
  }
  sync(app);
  if (!v.ok) { startsLine(refusalWords(v), true); return; }
  const { text, at, title } = typed(app._pendingForkAt);
  if (!text) { says(whyNot(app)); return; }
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
