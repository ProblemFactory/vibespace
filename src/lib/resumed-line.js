// THE LINE OF A CONVERSATION THAT A DELIVERY STARTED AGAIN (the manager design's piece 7, rule 3: every such start is seen; row B-ae0a, 主开发 r18732, the owner's report: it could not be closed, and it
// said nothing more). ONE line above everything that waits in the chat's input area, from the live session's `resumedBy` fact. The hub decides when it has been seen (src/server/delivery-wake-line.js)
// and this module draws: the sentence is one press, and opens the sheet with why, when, who allowed it and EVERY name; the ✕ beside it is its own press, and takes the line away on every device.
//   createResumedLine({ sessionId, app, keys }) → { el, set(fact) } — no fact, or one that was seen: the line is hidden, with nothing in it
//   lineWords(fact) → the sentence, in the reader's language and zone
import { t } from './i18n.js';
import { fetchJson, showToast, createModalShell } from './utils.js';
import { UI_ICONS } from './icons.js';
import { stampAt } from './page-time.js';
import { refusalWords } from './wake-grant-rows.js';   // a hand-over that was refused after the start, in the person's words
import { clearedText } from './record-clear-ui.js';
import { CLEARED_TEXT } from '../record-clear.js';
import { GROUP_ADAPTER_ID } from '../channel-groups.js';

const el = (tag, cls, more = {}) => Object.assign(document.createElement(tag), { className: cls }, more);

/** who ALLOWED it, where the conversation had been ended on purpose (the job's grant: the person, or a manager key by name); a hand-over that was refused AFTER the start says why (what waited goes with
 *  the next turn); one whose agent never took the message says that, with the way on (place-8). '' = no line */
export function lineWords(line) {
  if (!line || !line.at || !line.params || !line.params.what) return '';
  const p = { when: stampAt(line.at, { words: true }), what: String(line.params.what).split(CLEARED_TEXT).join(clearedText()) }, miss = line.refused ? line.refused.code : null;
  if (miss === 'inbox_not_open') return t('Resumed {when} to deliver: {what} — its agent did not open its inbox within {seconds} s, so the message waits for its next turn: send anything to start it, or end and resume it', { ...p, seconds: String(Number(line.params.seconds) || 60) });
  if (miss === 'no_mid_session') return t('Resumed {when} to deliver: {what} — its agent takes no message mid-session, so the message waits for its next turn: send anything to start it', p);
  if (miss === 'inbox_gone') return t('Resumed {when} to deliver: {what} — it ended again before its agent opened its inbox; the message waits: resume it to receive it', p);
  if (line.refused) return t('Resumed {when} to deliver: {what} — but the hand-over was refused: {why}', { ...p, why: refusalWords(line.refused.code, line.refused) });
  if (line.afterError) return t('Started {when} after the vendor\'s error to deliver: {what} — once; if it stops the same way again, only your Resume starts it', p);   // B-882d
  if (line.by && line.by.kind === 'person') return t('Resumed {when} to deliver: {what} — you allowed it', p);
  if (line.by && line.by.kind === 'key') return t('Resumed {when} to deliver: {what} — allowed by the key «{by}»', { ...p, by: String(line.params.by || '') });
  return t('Resumed {when} to deliver: {what}', p);
}

/** WHY it was started again, in one sentence: how it had ended, and what had news for it. PURE */
export function whyWords(line, items = []) {
  const jobs = items.some((x) => x.kind === 'job'), groups = items.some((x) => x.kind === 'group');
  if (line.afterError || line.rule === 'after-error-once') return t('This conversation had stopped after an error from its vendor, and news was waiting for it.');
  if (line.rule === 'granted') return t('This conversation had ended, and background work that may wake it had news for it.');
  if (line.rule !== 'restart') return t('This conversation was not running, and news was waiting for it.');
  if (jobs && groups) return t('VibeSpace had restarted, and background work and another agent had news for this conversation.');
  return groups ? t('VibeSpace had restarted, and another agent had written to this conversation.') : t('VibeSpace had restarted, and this conversation’s background work had news for it.');
}
const allowedWords = (by) => (!by ? '' : by.kind === 'person' ? t('You had allowed it.') : by.kind === 'key' ? t('The key «{by}» had allowed it.', { by: String(by.name || by.by || '') }) : '');

/** THE SHEET: it opens at the press, and is filled as the hub answers (each name as it is NOW) */
export async function openResumedSheet({ sessionId, app = globalThis.app }) {
  const { body, close, overlay } = createModalShell({ id: 'resumed-sheet', title: t('Why this conversation was resumed'), kind: 'decision', escapeToClose: true, minWidth: 'min(420px, 92vw)', bodyClass: 'resumed-sheet' });   // decision: read and closed, or one of its names is opened; nothing is typed in it
  body.append(el('p', 'resumed-sheet-wait', { textContent: t('Loading…') }));
  const r = await fetchJson(`/api/sessions/${encodeURIComponent(sessionId)}/resumed-by`);
  if (!overlay.isConnected) return;
  if (!r || r.error || !r.line) { close(); showToast(r && r.code === 'no_line' ? t('This conversation has ended or was resumed anew since, so what it was resumed for is not known here any more.') : t('What it was resumed for could not be read: {why}', { why: (r && r.error) || t('VibeSpace did not answer') }), { type: r && r.code === 'no_line' ? 'info' : 'error' }); return; }
  const { line } = r, items = Array.isArray(r.items) ? r.items : [];
  const says = [whyWords(line, items), line.refused ? lineWords(line) : t('Resumed: {when}', { when: stampAt(line.at, { words: true }) }), allowedWords(line.allowed)].filter(Boolean);
  body.replaceChildren(...says.map((s) => el('p', 'resumed-sheet-line', { textContent: s })));
  if (!items.length) return;
  const list = el('ul', 'resumed-sheet-list');
  for (const x of items) {
    const li = el('li', 'resumed-sheet-row'), here = x.state === 'here', b = el(here ? 'button' : 'span', 'resumed-sheet-item'), ic = el('span', 'resumed-sheet-ic', { innerHTML: x.kind === 'job' ? UI_ICONS.workflow : UI_ICONS.chat });
    ic.setAttribute('aria-hidden', 'true'); b.dataset.state = x.state; b.dataset.of = `${x.kind}:${x.id}`;
    const name = x.state === 'cleared' ? clearedText() : x.name || x.id, more = x.state !== 'gone' ? '' : x.kind === 'job' ? t('removed from Background Work since') : t('this message group is gone');
    b.append(ic, el('span', 'resumed-sheet-name', { textContent: name }));   // a name is another party's words: text, never markup
    if (more) b.append(el('span', 'resumed-sheet-more', { textContent: more }));
    if (here) { b.type = 'button'; b.title = x.kind === 'job' ? t('Open it in Background Work') : t('Open the message group'); b.onclick = () => { close(); if (x.kind === 'job') app?.openJobs?.({ focusJobId: x.id }); else app?.openChannel?.(GROUP_ADAPTER_ID, x.id); }; }
    li.append(b); list.append(li);
  }
  body.append(el('p', 'resumed-sheet-head', { textContent: t('It was resumed to deliver:') }), list);
}

/** `keys()` = the composer takes the keys (the line went while they were on it) */
export function createResumedLine({ sessionId, app = () => globalThis.app, keys = () => { } } = {}) {
  const box = el('div', 'chat-resumed-line', { hidden: true }); box.setAttribute('role', 'status');
  let fact = null, gone = null, text = null;   // `gone`: the line this page has closed, till the hub's word comes
  function draw() {
    const words = fact && !fact.seen && fact.at !== gone ? lineWords(fact) : '';
    if (!words) {
      if (!box.hidden) box.hidden = true; if (!text) return;
      const had = box.contains(document.activeElement); box.replaceChildren(); text = null; if (had) keys();   // whoever stood on it from the keyboard goes on in the box
      return;
    }
    if (!text) {
      text = el('button', 'chat-resumed-open', { type: 'button', title: t('What it was resumed for') }); text.setAttribute('aria-haspopup', 'dialog');
      const x = el('button', 'chat-resumed-x'); x.type = 'button'; x.innerHTML = UI_ICONS.close; x.title = t('Dismiss'); x.setAttribute('aria-label', t('Dismiss'));
      text.onclick = (e) => { e.stopPropagation(); openResumedSheet({ sessionId, app: app() }); };
      x.onmousedown = (e) => e.preventDefault();   // a press with the mouse or a finger leaves the caret where it is
      x.onclick = (e) => { e.stopPropagation(); dismiss(); };
      box.replaceChildren(text, x);
    }
    if (text.textContent !== words) text.textContent = words;   // patched in place: nothing is rebuilt under the pointer
    if (box.hidden) box.hidden = false;
  }
  async function dismiss() {
    const at = fact && fact.at; gone = at; draw();
    const r = await fetchJson(`/api/sessions/${encodeURIComponent(sessionId)}/resumed-by/seen`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ at }) });
    if (r && (!r.error || r.code === 'no_line')) return;
    if (gone === at) { gone = null; draw(); }
    showToast(t('The line could not be closed: {why}', { why: (r && r.error) || t('VibeSpace did not answer') }), { type: 'error' });
  }
  return { el: box, set(next) { fact = next || null; draw(); } };
}
