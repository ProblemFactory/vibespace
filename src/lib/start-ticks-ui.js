// WHAT WAS TICKED IN THE NEW SESSION FORM AND ITS CONVERSATION DOES NOT HAVE (row B-604a), in a page's words.
//
// The rule and the giving are the hub's (src/start-ticks.js, src/server/start-ticks.js). A page draws two things: the rows over «What it may use» in Session
// Properties (may-use-section.js; the hub's answer to GET /api/may-use carries them as `ticked`), each with its reason and its own presses, and one short line on
// the conversation's row of the list (`offeredLine`, by the conversation's settings, so a stopped one has it too) that opens that place.
//   · OWED: what it waits for, and «Do not give». A window whose program never shows its conversation's id says so here, for no other place can.
//   · OFFERED: why it was not given by itself, with «Give it» (none where there is nothing left to give) and «Do not give». Each row by itself: there is no press for all.
//   · THE TOOLS are in force while the window's program runs, kept or not. The row says both, and its press keeps them.
//   · A BROWSER PROFILE was picked, not ticked (row B-8656): what is said of it, over it and on its line says so, and room for it is made in another window.
import { escHtml, fetchJson } from './utils.js';
import { t } from './i18n.js';
import { offeredBack } from '../start-ticks.js';

const WHAT = Object.freeze({
  channel: (name) => t('Channel account “{name}”', { name }),
  key: (name) => t('Automation key “{name}”', { name }),
  browser: (name) => t('Browser profile “{name}”', { name }),
});
const WAITS = Object.freeze({
  start: (what) => t('{what} is given once this conversation has begun.', { what }),
  unread: (what) => t('{what} is given once VibeSpace can read who may use it. It cannot do so right now.', { what }),
  again: (what) => t('{what} could not be saved yet. VibeSpace tries again.', { what }),
});
const WHY = Object.freeze({
  older: (what) => t('{what} is not given: this conversation is older than the window it was ticked for.', { what }),
  cannot: (what) => t('{what} is not given: VibeSpace cannot tell whether this conversation began in the window it was ticked for.', { what }),
  refused: (what) => t('{what} is not given: it was refused. This conversation may be left out of it.', { what }),
  full: (what) => t('{what} is not given: the list of who may use it is full. Make room in the Channels window, then press “Give it”.', { what }),
  gone: (what) => t('{what} is not given: it is not there any more.', { what }),
  failed: (what) => t('{what} is not given: it could not be saved.', { what }),
  restart: (what) => t('{what} is not given: VibeSpace was restarted at that moment.', { what }),
  ended: (what) => t('{what} is not given: this conversation ended before that.', { what }),
  'went-on': (what) => t('{what} is not given: its terminal went on with another conversation before that.', { what }),
});
/** …of one that was picked */
const WHY_PICKED = Object.freeze({
  older: (what) => t('{what} is not given: this conversation is older than the window it was picked for.', { what }),
  cannot: (what) => t('{what} is not given: VibeSpace cannot tell whether this conversation began in the window it was picked for.', { what }),
  full: (what) => t('{what} is not given: the list of who may use it is full. Make room in the Agent browser panel, then press “Give it”.', { what }),
});
const picked = (r) => r.kind === 'browser';
/** one row's sentence. PURE */
export function tickWords(r) {
  if (r.kind === 'tools') {
    if (r.waits) return t('The tools ticked for this window are in force. They are kept for this conversation once it has begun.');
    return r.on ? t('The tools ticked for this window are in force while its program runs. They are not kept for this conversation.') : t('The tools ticked at the start are not kept for this conversation.');
  }
  const what = WHAT[r.kind](r.name || r.id);
  return r.waits ? (WAITS[r.waits] || WAITS.start)(what) : ((picked(r) && WHY_PICKED[r.why]) || WHY[r.why] || WHY.failed)(what);
}
const idOf = (r) => `${r.kind} ${r.id}`;

/** THE ROWS OF ONE CONVERSATION (`ticked` = the hub's word: { owed, offered, unread? }) → html, '' where there is nothing to say. `busy(row)`: its press is on its way */
export function ticksHtml(ticked, { busy = () => false } = {}) {
  const rows = [...((ticked && ticked.owed) || []), ...((ticked && ticked.offered) || [])]; if (!rows.length && !(ticked && ticked.unread)) return '';
  const press = (r, act, words) => `<button type="button" class="mu-tick-btn${act === 'give' ? '' : ' secondary'}" data-tick-act="${act}" data-kind="${escHtml(r.kind)}" data-id="${escHtml(r.id)}"${busy(r) ? ' disabled' : ''}>${escHtml(words)}</button>`;
  const tools = (r) => r.kind === 'tools';
  return `<div class="mu-ticks"><div class="ns-card-h">${escHtml(rows.some(picked) ? t('Ticked or picked for this window') : t('Ticked at the start'))}</div>`
    + rows.map((r) => `<div class="mu-tick" data-tick="${escHtml(idOf(r))}" data-why="${escHtml(r.waits || r.why)}"><span class="mu-tick-words">${escHtml(tickWords(r))}</span>`
      + (r.waits || r.why === 'gone' ? '' : press(r, 'give', tools(r) ? t('Keep for this conversation') : t('Give it'))) + press(r, 'no', tools(r) ? t('Do not keep') : t('Do not give')) + '</div>').join('')
    + (ticked.unread ? `<div class="ns-pv-via dim" data-ticks-unread>${escHtml(t('VibeSpace cannot read right now what else is offered to this conversation.'))}</div>` : '') + '</div>';
}

/** a press that the hub refuses, in the page's words by its code (what it does not know keeps the hub's own) */
const NOT_DONE = Object.freeze({
  full: (r) => (picked(r) ? t('the list of who may use it is full. Make room in the Agent browser panel, then press again') : t('the list of who may use it is full. Make room in the Channels window, then press again')),
  gone: () => t('it is not there any more'),
  giving: () => t('it is being given at this moment; try again in a moment'),
  not_found: () => t('it does not wait for this conversation any more'),
  no_id: () => t('this conversation has no id of its own yet; it is given once it has'),
  moved_on: () => t('this window shows another conversation by now. Look at its own rows, then press again'),
});
/** A PRESS on one of them (`ref` = { sessionKey, webuiId }) → { ok, ticked } | { ok: false, why } */
export async function pressTick(ref, { kind, id, act }) {
  const r = await fetchJson('/api/may-use/ticked', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: ref.sessionKey, ...(ref.webuiId ? { webuiId: ref.webuiId } : {}), kind, id, act }) });
  return r && r.ok ? { ok: true, ticked: r.ticked || null } : { ok: false, why: r && Object.hasOwn(NOT_DONE, r.code) ? NOT_DONE[r.code]({ kind }) : (r && (r.error || r.code)) || t('server unreachable') };
}

/** THE LINE ON ITS ROW OF THE LIST, by its settings, or null → the shape of the row's other lines (session-card.js): { kind, text, add } */
export function offeredLine(config) {
  const rows = offeredBack(config && config.offered), n = rows.length;
  return n ? { kind: 'offered', text: rows.some(picked) ? t('Ticked or picked for its window, not given: {n}', { n }) : t('Ticked at its start, not given: {n}', { n }), add: t('Give…') } : null;
}
