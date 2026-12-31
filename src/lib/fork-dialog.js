/**
 * THE FORK DIALOG: WHAT A FORK STARTS IN IS SAID BEFORE IT STARTS (row B-a545, 主开发 r16905 / r16912, lane bl-accounts).
 *
 * THE HUB DECIDES (src/server/fork-start.js; the rule is PURE src/fork-keeps.js): a fork starts with no more leave than its source keeps. This page sends the create's own words ahead of it (`fork-start`),
 * shows the answer as one line, and asks again as «Fork & Send» is pressed, BEFORE the dialog closes: a fork the hub refuses, or a hub that does not answer, leaves the dialog open with what was typed. Closed while the
 * hub is asked, nothing is started, and that is said with the way back to the words.
 * WHO PAYS IS SAID TOO (row B-22bb), before anything starts: the hub's answer (payerOf), as App._forkPays says it, judged by the verdict a Resume goes by (src/resume-account.js). An account that cannot serve leaves the
 * dialog open with its two doors: its login, or another account for this fork alone, which stays there to be picked again. The create carries what was said here, and the hub starts nothing on another one.
 * A fork refused later (its folder, its account) has a window by then: that window gets the door back to the same title and message.
 */
import { t } from './i18n.js';
import { i18nParams } from './stopped-why.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { enterSubmits } from './chat-enter-keys.js';
import { pressSays, showToast, stripCwdHostLabel } from './utils.js';
import { resumeAccountWords, candidateLabel } from '../resume-account.js';
import { inSaidOrder, isSummary } from '../rewind-door.js'; // PURE: what the agent still holds is one question, the rewind's and this one's

const el = (id) => document.getElementById(id);
const ANSWER_MS = 15000, SAY_MS = 300, LOOK_MS = 250;   // …when a press that is still being asked says so, and how often it looks whether its dialog still stands

/** «FORK FROM HERE»: does the agent still hold that message (`list` = the chat's messages)? 'taken' = a rewind took it back: nothing can be cut there · 'above' = a compaction's summary was said behind it: the agent
 *  holds it only where the compaction carried it over, and the page does not know which it did · '' = it does */
export function forkCutOf(list, msg) {
  if (msg && msg.rewound) return 'taken';
  const said = inSaidOrder(list || []), at = said.findIndex((m) => m && msg && m.id === msg.id);
  return at >= 0 && said.slice(at + 1).some(isSummary) ? 'above' : '';
}

/** what the hub is asked: the words `createSession` puts into the fork's create, its instance defaults among them · `looked`: this dialog was told that no other machine holds the conversation, so that is not looked for again */
export function forkAsk(app, info, looked = false) {
  const backend = info.backend || 'claude', d = app._getBackendSessionDefaults(backend);
  return { type: 'fork-start', reqId: `fork-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, backend, resumeId: info.backendSessionId || info.sessionId, hostId: info.host || info.hostId || undefined,
    cwd: stripCwdHostLabel(info.cwd) || undefined, mode: info.webuiMode || app.settings.get('session.defaultMode') || 'chat', permissionMode: d.permission || undefined, extraArgs: d.extraArgs || undefined, looked: (looked && !hostOf(info)) || undefined };
}
/** → the hub's answer ({ok: true, mode, from, keeps, account, hostId?} | {ok: false, message, i18n}), or {ok: false, unanswered: true} */
export function askForkStart(app, info, looked = false) {
  const ask = forkAsk(app, info, looked);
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
/** Whose account the fork runs on, for `p` = App._forkPays' answer; '' = nothing to say (nobody knows it now, or the program's accounts are its own) */
export function forkAccountWords(p) {
  if (!p) return '';
  if (p.asks) return t('{host} is being asked whose login is there: this fork would run on that login.', { host: p.asks });
  const account = p.name, on = !account ? (p.id ? t('The fork runs on the account of this conversation, whose name isn’t known here.') : '') : p.pick ? t('The fork runs on {account}, picked here.', { account })
    : p.saved ? t('The fork runs on {account}, the account picked for this conversation.', { account }) : p.like ? t('The fork runs on {account}, like the conversation it comes from.', { account })
    : p.id ? t('The fork runs on {account}.', { account }) : t('The fork runs on your default account, {account}.', { account });
  return [p.gone ? t('The account this conversation ran on was removed.') : '', on, p.deaf ? t('{host} did not say whose login that is.', { host: p.deaf }) : ''].filter(Boolean).join(' ');
}
/** …and why it cannot start on it, for `v` = the verdict on that account */
export function forkAccountRefusal(v, hostName = '') {
  const name = (v.account && v.account.name) || '', host = hostName || t('that machine');
  if (v.why === 'unheard') return t('{host} did not answer, so whose login is there is not known, and nothing has started. Press again to ask once more, or pick {host}’s own login here to start without knowing.', { host });
  if (v.why === 'missing-account') return t('The account picked for the conversation you are forking was removed, so the fork can’t start. Pick another one in that conversation’s Session Properties.');
  if (v.why === 'run-unread' && v.run) return (v.doors || []).length ? t('VibeSpace could not read the record of “{name}”, which is still running, and that may be the conversation you are forking, so which account pays for the fork is not known and nothing has started. Pick an account here.', { name: v.run })
    : t('VibeSpace could not read the record of “{name}”, which is still running, and that may be the conversation you are forking, so which account pays for the fork is not known and nothing was started. Pick an account for the conversation you are forking in its Session Properties.', { name: v.run });
  if (v.why === 'run-unread') return (v.doors || []).length ? t('VibeSpace is still reading the conversations that ran before it restarted, and this may be one of them, so which account pays for the fork is not known and nothing has started. Press again in a moment, or pick an account here.')
    : t('VibeSpace is still reading the conversations that ran before it restarted, and this may be one of them, so which account pays for the fork is not known and nothing was started. Try again in a moment, or pick an account for that conversation in its Session Properties.');
  return v.why === 'wiped' || v.why === 'never-logged-in' ? t('“{name}” is not logged in here, so the fork can’t start on it.', { name })
    : v.why === 'expired' ? t('“{name}”’s login has expired, so the fork can’t start on it.', { name })
    : v.why === 'oat-expired' ? t('“{name}”’s long-lived token has ended and it has no working login, so the fork can’t start on it.', { name })
    : v.why === 'pool-no-target' ? t('The pool “{name}” has no member that can serve right now, so the fork can’t start on it.', { name })
    : v.why === 'default-by-use' ? t('Your default, “{name}”, is paid by use, and only a new conversation starts on it by itself, so the fork can’t start until you pick what it runs on.', { name })
    : v.why === 'pool-empty' ? t('Nobody is in the pool “{name}” yet, so the fork can’t start on it.', { name })
    : v.why === 'not-for-agent' ? t('“{name}” is not for this agent (chosen in Manage agents), so the fork can’t start on it.', { name })
    : v.why === 'remote-cannot-ship' ? t('“{name}” can’t run on {host}, so the fork can’t start there.', { name, host })
    : t('“{name}” can’t serve right now, so the fork can’t start on it.', { name });
}
const hostOf = (info) => info.host || info.hostId || undefined;
/** …the conversation on the machine that holds it, by the hub's word where this page named none (an ended one's row): the fork starts there, on what pays there */
const placed = (info, v) => (v && v.hostId && !hostOf(info) ? { ...info, host: v.hostId } : info);
/** the hub is asked for this showing of the dialog: which machine holds the conversation is found out once, by the first answer that can say it (`_forkHome`: that machine, '' = no other one, null = not asked yet) → {v: the answer, on: the conversation, placed there} */
async function askHub(app, info) {
  const turn = app._forkTurn, at = placed(info, { hostId: app._forkHome }), v = await askForkStart(app, at, app._forkHome === '');
  if (v.ok && app._forkTurn === turn && typeof app._forkHome !== 'string') app._forkHome = v.hostId || '';
  return { v, on: placed(at, v) };
}
/** what was said of who pays, as one word: the press compares it with who pays by then */
const saidOf = (p) => (p ? `${p.id}|${p.key}|${forkAccountWords(p)}` : '');
/** its line: who pays, or why that one cannot, with a door to its login and the accounts that can, for this fork alone. An account picked there leaves those doors where they are: another one may be picked, or none again (the first
 *  choice of the list), which brings back what stood before */
function accountLine(app, info, p, moved = '') {
  const box = el('fork-account');
  app._forkPaysSaid = saidOf(p); app._forkPaysRead = !!p && !p.asks && !p.no && !!forkAccountWords(p);
  if (!box) return;
  const no = p && p.no, host = hostOf(info), hostName = host ? app._hostLabel?.(host) || '' : '', text = no ? forkAccountRefusal(no, hostName) : [forkAccountWords(p), moved].filter(Boolean).join(' ');
  box.textContent = text; box.classList.toggle('hidden', !text); box.classList.toggle('dialog-error', !!no);
  if (no && !p.pick) app._forkFirst = p; else if (!p || !p.pick) app._forkFirst = null;
  if (!no) { if (p && p.pick && app._forkDoors) box.appendChild(app._forkDoors); else app._forkDoors = null; return; }
  const relogin = (no.doors || []).find((d) => d.kind === 'relogin'), to = ((no.doors || []).find((d) => d.kind === 'switch') || {}).to || [], label = relogin ? resumeAccountWords(no, { t })?.relogin : '';
  const row = document.createElement('div'); row.className = 'fork-account-doors'; row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:6px';
  if (label) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn-cancel fork-account-door'; b.textContent = label;
    b.onclick = () => { leaveForLogin(app, info); app.openResumeAccountDoor(relogin); };   // (that door opens under a dialog that stands: this one makes room, and its words wait)
    row.appendChild(b);
  }
  if (to.length) {
    const machine = app._forkPays(info, { id: 'subscription', pick: true }).name, s = document.createElement('select'), add = (value, words) => { const o = document.createElement('option'); o.value = value; o.textContent = words; return s.appendChild(o); };
    s.className = 'session-config-select fork-account-pick'; s.setAttribute('aria-label', t('Use another account')); add('', t('Use another account'));
    if (p.pick && !to.some((c) => c.id === p.id)) { add(p.id, p.name || p.id).disabled = true; s.value = p.id; }   // (picked here, and it cannot serve now: it stands there as the pick, so that the first choice, none, is one to take)
    for (const c of to) add(c.id, candidateLabel(c, { t, machine, hostName }));
    s.onchange = () => {
      const c = to.find((x) => x.id === s.value), asked = endPress(app);
      app._forkPick = c ? { id: c.id, pick: true, name: c.name || '', deaf: no.why === 'unheard' } : null;
      accountLine(app, info, c ? app._forkPays(info, app._forkPick) : app._forkFirst || p, asked ? t('Nothing has started yet. Press again to fork.') : '');
      el('fork-account')?.querySelector?.('select')?.focus();   // (the line was drawn anew under the hand that picked)
    };
    row.appendChild(s);
  }
  app._forkDoors = label || to.length ? row : null; if (app._forkDoors) box.appendChild(row);
}
const sameFork = (a, b) => (a.backend || 'claude') === (b.backend || 'claude') && (a.backendSessionId || a.sessionId) === (b.backendSessionId || b.sessionId);
/** The dialog closes for a login: what was typed is kept for that very fork, offered back at once and whenever its dialog opens again */
function leaveForLogin(app, info) {
  const was = typed(app._pendingForkAt); app._forkKept = { info, ...was }; endPress(app);
  app.hideDialogs();
  if (was.text) showToast(t('What you typed for the fork is kept. Fork that conversation again when you are done there.'), { duration: 9000, action: { label: AGAIN(), run: () => app._openForkDialog(info, was.at) } });
}
/** …→ {title, text} for a fork of that conversation from that message, once, or null */
export function keptForkWords(app, info, at) {
  const k = app._forkKept; if (!k || !info || !sameFork(k.info, info) || (k.at || null) !== (at || null)) return null;
  app._forkKept = null; return k;
}

/** why a press starts nothing now (the button stays live and says it: utils.js pressSays), or null */
function whyNot(app) {
  if (!(el('fork-first-message')?.value || '').trim()) return t('Type the first message of the fork first.');
  return app._forkTurn && app._forkAsking === app._forkTurn ? t('Checking what this fork may start with.') : null;
}
const sync = (app) => app._forkSays?.refresh();
const says = (text) => { const p = el('fork-press-says'); if (p) p.textContent = text || ''; };
const typed = (at) => ({ text: (el('fork-first-message')?.value || '').trim(), title: (el('fork-title')?.value || '').trim(), at });
/** a fork whose dialog was closed while the hub, or that machine, was asked: said, with the way back to its words. Where that button takes the dialog from another fork, the words typed for that one are offered back in the same way */
function closedUnasked(app, info, was) {
  const again = () => {
    const other = !el('dialog-fork')?.classList.contains('hidden') && app._pendingFork, words = typed(app._pendingForkAt);
    app._openForkDialog(info, was.at, was);
    if (other && words.text) closedUnasked(app, other, words);
  };
  showToast(t('The Fork dialog was closed before the fork was ready to start, so nothing was started.'), { duration: 9000, action: { label: AGAIN(), run: again } });
}
const stands = (app, turn) => app._forkTurn === turn && !el('dialog-fork')?.classList.contains('hidden');
/** another account was picked, or the dialog is left for a login, while a press is still being asked: that press asks for what stood before, so it is over → was there one */
function endPress(app) {
  if (!app._forkPress || !app._forkTurn || app._forkAsking !== app._forkTurn) return false;
  app._forkPress.over = true; app._forkAsking = 0; sync(app); return true;
}
/** → null, once this showing of the dialog is over, or that press is, while it is being asked: nobody tells this file that it was closed, and another machine may be asked for long */
const left = (app, turn, press) => new Promise((done) => { const look = setInterval(() => { if (!press.over && app._forkAsking === turn && stands(app, turn)) return; clearInterval(look); done(null); }, LOOK_MS); });

/** The dialog was opened for `info` (App._openForkDialog): its two lines. `_forkTurn` = this showing of it: an answer for an earlier one is nobody's */
export function showForkStart(app, info) {
  const turn = (app._forkTurn = (app._forkTurn || 0) + 1), mine = () => stands(app, turn) && app._forkAsking !== turn && app._forkSaid !== turn;   // (closed, or a press has asked since: that answer is the newer one)
  app._forkPick = null; app._forkHome = null; startsLine(''); says(''); accountLine(app, info, null);
  askHub(app, info).then(async ({ v, on: at }) => {
    if (!mine()) return;
    if (!v.ok) { if (!v.unanswered) startsLine(refusalWords(v), true); return; }
    startsLine(forkStartWords(v, info.backend || 'claude'));
    accountLine(app, at, app._forkPays(at, v.account));   // (by what the page holds; another machine is asked whose login is there, and the press asks everything anew)
    if (!hostOf(at) || !v.account) return;
    const p = await app._forkPaysNow(at, v.account);
    if (mine() && !app._forkPick) accountLine(app, at, p);
  });
}
/** «Fork & Send»: judged first; the dialog closes only for a fork the hub would start, on the account it names */
export async function sendFork(app) {
  const ta = el('fork-first-message'), info = app._pendingFork, turn = app._forkTurn;
  if (!ta || !ta.value.trim() || !info || app._forkAsking === turn) return;
  const was = typed(app._pendingForkAt), pick = app._forkPick, press = (app._forkPress = { over: false });
  app._forkAsking = turn; app._forkSaid = turn; sync(app);
  setTimeout(() => { if (app._forkAsking === turn && app._forkTurn === turn) says(whyNot(app)); }, SAY_MS);
  const asked = (async () => {
    const { v, on } = await askHub(app, info);
    return { v, on, pays: v.ok ? await app._forkPaysNow(on, (v.account && pick) || v.account) : null };
  })(), got = await Promise.race([asked, left(app, turn, press)]);
  if (press.over) return;   // (endPress: what ended it has said so)
  if (app._forkAsking === turn) app._forkAsking = 0;
  if (!got || !stands(app, turn) || app._pendingFork !== info) {   // (closed, or opened for another conversation meanwhile: nobody asks for this fork any more)
    closedUnasked(app, info, app._forkTurn === turn ? { ...typed(was.at) } : was);   // (closed only: its fields still hold what was typed since the press)
    return;
  }
  sync(app);
  const { v, on, pays } = got;
  if (!v.ok) { startsLine(refusalWords(v), true); return; }
  if (pays && pays.no) { accountLine(app, on, pays); return; }
  if (saidOf(pays) !== app._forkPaysSaid) { if (pays && pays.deaf) pick.deaf = true; accountLine(app, on, pays, app._forkPaysRead ? t('This is new since the dialog opened, so nothing has started yet. Press again to fork.') : t('Nothing has started yet. Press again to fork.')); return; }   // whoever pays was read here before it starts
  const { text, at, title } = typed(app._pendingForkAt);
  if (!text) { says(whyNot(app)); return; }
  app._pendingFork = null; app._pendingForkAt = null;
  app.hideDialogs();
  app._doForkSession(on, text, at, title, pays);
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
/** A TERMINAL's fork has no dialog: its window says it, the mode and who pays (`pays` = App._forkPaid), and a toast too where the fork is held to its source, where an argument of the default ones takes the place of what its source keeps (`over`), or where its source's account pays in place of the default (a full-screen
 *  program draws over the window's first line) */
export function sayForkInTerminal(term, branch, backend, name, pays = null) {
  const mode = branch && (branch.mode || branch.keeps) ? forkStartWords(branch, backend) : '', words = [mode, forkAccountWords(pays)].filter(Boolean).join(' ');
  if (!words) return;
  try { term.terminal.write(`\x1b[90m[${words}]\x1b[0m\r\n`); } catch { /* its window is gone */ }
  if ((mode && (branch.from === 'kept' || branch.from === 'asks' || branch.over || branch.keeps)) || (pays && pays.moved)) showToast(`${name}: ${words}`, { duration: 9000 });
}
