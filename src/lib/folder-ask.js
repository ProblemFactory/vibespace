// A FOLDER THAT BRINGS PROGRAMS OF ITS OWN (row B-d4c0, 主开发 r18836, lane bl-tests-chrome): the question before a chat opens there, and the line of a chat that was opened without them. What the folder brings, and whether anybody is asked, is the hub's
// word (src/server/folder-door.js, the refusal `folder-asks`); this page draws it and sends the same start again with the answer. A folder's own words (names of hooks, servers, variables, files) are text here, never markup.
import { createModalShell, showToast } from './utils.js';
import { t } from './i18n.js';
import { BACKEND_META } from './agent-meta.js';
import { wordsOfMessage } from './chat-waits.js';
import { personRow } from '../assistant-note.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
/** a value of a line: a list is its names, and how many more there are */
const word = (v) => (v && Array.isArray(v.list) ? v.list.join(', ') + (v.more > 0 ? ` ${t('and {n} more', { n: v.more })}` : '') : String(v));
export const lineWords = (l) => t(String(l.key), Object.fromEntries(Object.entries(l.params || {}).map(([k, v]) => [k, word(v)])));
const nameOf = (agent) => (BACKEND_META[agent] && BACKEND_META[agent].label) || agent;

/** ONE QUESTION ABOUT A FOLDER AND A PROGRAM, whoever waits for it: chats that are opened together take the one answer. It stands beside the windows and holds none of them up, for the files it names are opened beside it; so each window that waits
 *  for it says so (`into`) and leads back to it, and a question that no window waits for any more goes. → 'without' · 'with' · null: closed, the chat does not open.
 *  `ask`: the hub's refusal, or `again` with `of`, a chat that runs without them and is to be started again with them: 'with' · null, it stays as it is. A second press there shows the question that stands, and is no second answer */
const standing = new Map();
export function askAboutFolder(ask = {}, { app = null, into = null, signal = null } = {}) {
  if (signal && signal.aborted) return Promise.resolve(null);
  const k = JSON.stringify([ask.hostId || ask.hostName || '', ask.at || ask.folder, ask.agent, ask.again === true ? ask.of || true : false]); let q = standing.get(k);
  if (q) { q.show(); if (ask.again) return Promise.resolve(null); } else { q = drawAsk(ask, app, k); standing.set(k, q); q.said.then(() => standing.delete(k)); }
  q.waiting += 1; const line = into ? into.appendChild(waitsFor(q.show)) : null;
  return new Promise((resolve) => {
    q.said.then(resolve); if (signal) signal.addEventListener('abort', () => { resolve(null); q.waiting -= 1; if (!q.waiting) q.close(); }, { once: true });
  }).then((how) => { if (line) line.remove(); return how; });
}
function waitsFor(show) {
  const at = el('div', 'empty-hint folder-waits', t('This chat opens once you have answered the question about its folder.')), b = el('button', 'mounts-btn', t('Show the question')); b.type = 'button'; b.onclick = show; at.append(b); return at;
}
/** Enter is «without», the answer that runs nothing; where a chat is started `again`, Enter leaves it as it is */
function drawAsk({ folder = '', agent = '', lines = [], loses = null, hostId = '', hostName = '', again = false }, app, k) {
  let done = false, tell = null; const said = new Promise((r) => { tell = r; }), say = (v) => { if (!done) { done = true; tell(v); } }, name = nameOf(agent);
  // (a form, though a consent: whoever is to answer reads the files it names, and those open beside it)
  const { overlay, body, close, raised } = createModalShell({ id: 'folder-ask-dialog', key: k, beside: true, title: t('This folder brings programs or settings of its own'), dialogClass: 'folder-ask-dialog', bodyClass: 'folder-ask', minWidth: 'min(520px, 92vw)', kind: 'form', escapeToClose: true, onClose: () => say(null) });
  if (raised) body.replaceChildren();
  const isSheet = () => overlay.classList.contains('form-sheet'), show = () => { overlay.classList.remove('hidden'); overlay._shell.raise(); };
  // A FILE, IN THE EDITOR, as text: on a wide page to the right of the question; on a phone, where one thing is on the screen, the question comes back when the file is closed, or by the window that waits for it
  const files = new Map(), open = (file) => {
    const wm = app.wm, was = files.get(file); if (was && wm.windows.get(was.id) === was) { wm.revealWindow(was.id); if (isSheet()) overlay.classList.add('hidden'); return; }
    const w = app.openEditor(file, file.split(/[\\/]/).pop(), { host: hostId || undefined, attended: true }); if (!w) return; files.set(file, w);
    const ends = w.onClose; w.onClose = (...a) => { try { if (ends) ends(...a); } finally { if (!done && overlay.classList.contains('hidden')) show(); } };
    if (isSheet()) { overlay.classList.add('hidden'); return; }
    const own = [...wm.windows.values()].find((x) => x.element.contains(overlay)); if (own) wm.snapToHalf(own.id, 'left'); wm.snapToHalf(w.id, 'right');
  };
  const door = ({ file, name: at }) => { if (!app) return el('span', 'folder-ask-file', at); const b = el('button', 'folder-ask-file', at); b.type = 'button'; b.title = t('Open in editor'); b.onclick = () => open(file); return b; };
  const list = el('ul', 'dialog-list folder-ask-list'); for (const l of lines || []) list.append(drawLine(l, door));
  const btn = (cls, text, v) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => { say(v); close(); }; return b; };
  const first = again ? btn('btn-cancel folder-ask-no', t('Cancel'), null) : btn('btn-create folder-ask-without', t('Open without them'), 'without'), row = el('div', 'dialog-actions');
  row.append(...(again ? [btn('mounts-btn folder-ask-with', t('Restart with them'), 'with')] : [btn('btn-cancel folder-ask-no', t('Do not open'), null), btn('mounts-btn folder-ask-with', t('Open and use them'), 'with')]), first);
  body.append(el('p', 'folder-ask-where', hostName ? t('{folder} on {machine}', { folder, machine: hostName }) : folder),
    el('p', '', t('{agent} uses what a folder brings as soon as a chat opens in it, before you type anything. Say yes only if you know where this folder comes from.', { agent: name })), ...(list.childElementCount ? [list] : []),
    ...(loses ? [el('p', 'dialog-hint', t(loses))] : []),
    el('p', 'dialog-hint', t('Your answer is kept for this folder.')), row);
  setTimeout(() => first.focus(), 0);
  return { said, show, close, waiting: 0 };
}
/** a line and the files it stands in, behind it; where the words name the file themselves, the name there is the door */
/** …`door({ file, name })` makes of a file what is shown of it: a button that opens it, or its name */
const HERE = '\uE000';   // (the hub takes such a sign out of every name of a folder: src/folder-brings.js plain)
export function drawLine(l, door) {
  const li = el('li'), files = Array.isArray(l.files) ? l.files : [], inWords = files.length === 1 && l.params && l.params.file === files[0].name, words = el('span', 'folder-ask-words'); li.append(words);
  if (inWords) { const [a, b = ''] = lineWords({ ...l, params: { ...l.params, file: HERE } }).split(HERE); words.append(a, door(files[0]), b); return li; }
  words.textContent = lineWords(l); if (files.length) { const at = el('span', 'folder-ask-files'); files.forEach((f, i) => at.append(...(i ? [' '] : []), door(f))); if (l.more > 0) at.append(' ', t('and {n} more', { n: l.more })); li.append(' ', at); }
  return li;
}

/** what a window says whose chat was not opened: nothing ran, and the words that were typed for it stand there */
export function notOpened({ cwd = '', message = '' } = {}) {
  const at = el('div', 'empty-hint folder-not-opened', [t('The chat was not opened. Nothing of the folder was run.'), ...(cwd ? [cwd] : []), ...(message ? ['', t('Your message was not sent:'), message] : [])].join('\n')); return at;
}
/** the line of a chat that runs without them, with the way back. `noDoc`: the folder's own instructions, where those are not read either · `restart`: null in a window that starts nothing */
export function folderLine(put, { agent = '', noDoc = '', restart = null } = {}) {
  const at = put(noDoc ? t('This chat runs without the programs and settings that its folder brings for {agent}, and without its {file}.', { agent: nameOf(agent), file: noDoc }) : t('This chat runs without the programs and settings that its folder brings for {agent}.', { agent: nameOf(agent) })); if (!at) return null; at.classList.add('chat-folder-without');
  if (restart) { const b = el('button', 'mounts-btn chat-folder-with', t('Restart with them')); b.type = 'button'; b.onclick = () => { restart(() => { b.disabled = true; }).finally(() => { b.disabled = false; }); }; (at.querySelector('.chat-system') || at).append(' ', b); }
  return at;
}
/** …and that way back: what the folder brings is told first, for whoever sees the chat may not be who opened it, and the yes is kept for the folder. `view`: the chat (src/lib/chat-view.js), `brings`: { folder, lines, hostId, hostName } as the hub had them at
 *  its start, null behind a restart of the hub. A chat in which nothing was said yet has no conversation to go back into, whatever id it has (`saidIn`): the same start goes once more, with what stands in its box. What cannot be started
 *  again is said BEFORE anything ends. `begins`: called once the answer is there · `ask`: the question */
export async function restartWithThem(view, brings = null, begins = () => { }, ask = askAboutFolder) {
  const app = view.app, at = app._openStartNow?.(), ids0 = view._getSessionIds?.() || {}, webuiId = view.sessionId;
  if (await ask({ folder: (brings && brings.folder) || ids0.cwd || '', agent: ids0.backend || 'claude', lines: (brings && brings.lines) || [], hostId: (brings && brings.hostId) || '', hostName: (brings && brings.hostName) || '', again: true, of: webuiId },
    { app, signal: view.winInfo?._listenerCtl?.signal }) !== 'with' || view._disposed || view.sessionId !== webuiId) return;
  begins();
  const id = (view._getSessionIds?.() || {}).backendSessionId, asked = view._startedAs, said = asked && (asked.resumeId || asked.fork) ? 'said' : saidIn(view);
  if (said === 'waits') { showToast(t('Your message has not reached the agent yet. Press again once it has.'), { type: 'error' }); return; }
  if (said === 'said') { if (id && id !== webuiId) app.restartConversationInPlace({ webuiId, folderAnswer: 'with', at }); else showToast(t('Session id not known yet — try again after the first reply'), { type: 'error' }); return; }
  if (!asked) { showToast(t('Nothing has been said in this chat yet, so there is nothing to go back into. Send it a first message, then press again.'), { type: 'error' }); return; }   // (another page opened it, or this one was reloaded: how it was started is not known here)
  // whoever leads a team starts again in its own place. Where another one leads by now, it is a member as it was
  const { initialMessage: _said, leads, leadsFrom: _from, ...start } = asked, team = leads ? app.sidebar?._taskById?.(leads) : null, itLeads = !!leads && (!team || !team.led || [`webui:${webuiId}`, `${asked.backend || 'claude'}:${id}`].includes(team.led.lead));
  const win = view.winInfo && view.winInfo.id, before = unsent(view); app.killSession(webuiId);
  await new Promise((r) => { setTimeout(r, AGAIN_MS); });   // (its program ends)
  if (!view._ownsWindow()) return; const now = unsent(view), words = now.includes(before) ? now : before, re = app._reopenWin(win);   // (read once more: what the hub gave back meanwhile stands there too)
  const back = (w) => { if (!words || !w) return; const next = app.sessions.get(w.id); if (next?._chatInput) { next._chatInput._wordsBack?.(words); return; } w.content?.appendChild(el('div', 'empty-hint folder-not-opened', [t('Your message was not sent:'), words].join('\n'))); };   // (refused: its window has no box, and says them)
  app.createSession({ ...start, ...(itLeads ? { leads, leadsFrom: `webui:${webuiId}`, leadsAgain: true } : {}), folderAnswer: 'with', openAt: at, winBounds: re?.place, syncId: re?.id, personsRow: re?.persons,
    onCreateEnd: (how, msg, w) => { setTimeout(back, 0, w); if (how === 'created' && itLeads && team) app._nsLedSaid?.(leads, team.title, msg); } });
}
const AGAIN_MS = 900, OPEN_YET = ['queued', 'handed', 'unconfirmed'];
/** WHAT BECAME OF WHAT WAS SAID IN A CHAT → 'said': its program's own file has it, and another run can go on there · 'waits': it is on its way, or nobody knows whether it came · 'none'. The conversation's id is no word of that: the hub reads one off
 *  Claude Code's lock seconds after its start, the file comes with the first message, and a start that is to go on without a file ends at once (measured by 主开发 2026-12-29 on 2.1.358, offline) */
export function saidIn(view) {
  const its = (view._messages || []).filter((m) => m && (m.role === 'assistant' || (m.role === 'user' && m.queueState !== 'undelivered' && m.queueState !== 'removed')));
  if (view._teleported || view._windowStart > 0 || its.some((m) => m.role === 'assistant' || !OPEN_YET.includes(m.queueState))) return 'said';
  return its.length || view._waits?.has?.() || [...(view._chatInput?._sentAwaiting?.values?.() || [])].some((p) => p && !p.action) ? 'waits' : 'none';
}
/** …AND A RESTART OF A CHAT WHOSE FIRST MESSAGE HAS NOT REACHED ITS AGENT (row B-853f, r19555): the program writes a conversation down with that message, so the chat would come back empty and the message be gone without a word. It is said, and nothing ends. Whoever
 *  presses again while it still waits has read that, and the chat is started again: one that hangs there has no other way on → is the press held back */
const TOLD_MS = 60000;
export function holdsRestart(view, now = Date.now()) {
  if (!view || saidIn(view) !== 'waits' || now - (view._waitsTold || 0) < TOLD_MS) return false;
  view._waitsTold = now; showToast(t('Your message has not reached the agent yet. Press again once it has.'), { type: 'error' }); return true;
}
/** …and the words there that no program has: of a message of the person's that was not delivered, and what stands in the box */
function unsent(view) {
  const box = view._chatInput?._textarea?.value || '', lost = (view._messages || []).filter((m) => m && m.role === 'user' && m.queueState === 'undelivered' && personRow(m).person).map(wordsOfMessage).filter((w) => w.trim() && !box.includes(w)); return [...lost, ...(box ? [box] : [])].join('\n\n');
}
