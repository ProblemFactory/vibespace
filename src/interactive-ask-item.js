'use strict';
// WHAT AN INTERACTIVE CONVERSATION ASKS ITS PERSON, EACH AS ONE WAIT AND ONE FOR-YOU ITEM (row B-1c52: the third mode, Chat (interactive)), PURE.
// Of a plain terminal the hub knows that it waits and for what kind of thing, by the program's own record (src/terminal-says.js: read its head first). This
// program calls VibeSpace with the ask itself, so here:
//   · EACH CALL IS A WAIT OF ITS OWN, by its number and the time it came. An answer given on a card types no key: by the record alone the next question would
//     pass for the same wait. And a helper asks beside the conversation: neither of them hides the other, whatever its person did with that one's item.
//   · WHETHER IT STILL WAITS says the program's word and its record, both, for what stands on its screen (`stands`): where the record says that it works, that
//     ask is over. An ask of a helper that VibeSpace holds stands in no record and on no screen: there the call alone says it.
//   · THE ITEM NAMES THE QUESTION, in the sentences a chat's item has (src/main-ask.js, src/helper-ask.js), and its door leads to that very ask.
// A wait without a call (a page of its own before the start, hooks that are switched off) stays a plain terminal's: its kind, and no more.
const T = require('./terminal-says.js'), M = require('./main-ask.js'), H = require('./helper-ask.js'), { askKind } = require('./interactive-acts.js');
const i18nKey = (s) => s;   // marks a dictionary key (src/lib/i18n-zh.js, i18n-ja.js)

const ACTION = 'interactive-ask', LET_MS = 5000;   // one that was let go to the program's own screen: so long till its dialog stands there. If the program cannot ask there, it counts as no
/** one that stands in no record and on no screen */
const alone = (ask) => !!ask.agentId && ask.held === true;
const kindOf = (ask) => (askKind(ask.tool) === 'question' ? 'input' : 'permission');
const timeOf = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);

/** THE CALLS THAT WAIT NOW → Map: a call's number → { key, from, kind, ask, stands, at, loose } and what the hub's half notes on it. `was` = the ones before · `road` = { asks: what its person is asked now, open: the numbers of all
 *  open calls, blocked: it stands at something, by its own word } (src/server/interactive-road.js askedOf) · `says` = its record's word, null: not known.
 *  Kept a while longer are one that was let go (`loose`: since when; its dialog comes, behind the one that stands), and one whose answer the program did not take: it stands at the same thing (`at`: what the record wrote for it), for as long as no
 *  other call stands. A program that goes from one dialog to the next need not write a new time, and only one of them stands on its screen */
function callsOf(was, { asks, open, blocked }, says, now) {
  const out = new Map(), waits = says ? says.is === 'waiting' : blocked, at = says && waits ? timeOf(says.at) : 0;
  const goes = (id, w, loose) => { if (loose === null || now - loose < LET_MS) out.set(id, { ...w, stands: false, loose }); };
  for (const ask of asks) {
    const w = was.get(ask.id), stands = !alone(ask); if (stands && !waits) { if (w && !w.stands) goes(ask.id, w, Math.min(w.loose ?? now, now)); continue; }   // (let go, and its dialog stands before the record says so)
    const came = timeOf(ask.at), behind = stands && [...was].some(([id, o]) => o.stands && id !== ask.id), first = { key: `c${ask.id}-${came}`, from: Math.max(came || now, stands ? at : 0, behind ? now : 0), kind: kindOf(ask) };   // (asked behind another one, it is asked once its own dialog stands)
    out.set(ask.id, { ...(w || first), from: Math.min((w || first).from, now), ask, stands, at: stands ? at || (w ? w.at : 0) : 0, loose: null });
  }
  for (const [id, w] of was) {
    if (out.has(id) || asks.some((a) => a.id === id)) continue;
    if (open.includes(id)) goes(id, w, blocked ? null : Math.min(w.loose ?? now, now));
    else if (w.stands && ![...out.values()].some((o) => o.stands) && (says ? at > 0 && at === w.at : blocked)) out.set(id, w);
  }
  return out;
}

const WAY = Object.freeze({ own: i18nKey('The conversation is paused until you answer. Open it and answer there.'), helper: i18nKey('The helper is paused until you answer. Open the conversation and answer there.') });
const PART = i18nKey('Only a part of it is shown here.');
/** the item of the wait `wait`: the chat's own words for the ask, and this window's way to answer it */
function itemFor(id, wait, { name = '', cid = null } = {}) {
  const { ask } = wait, input = ask.input && typeof ask.input === 'object' ? ask.input : {}, question = askKind(ask.tool) === 'question';
  const chat = ask.agentId ? H.inboxItemFor({ toolName: ask.tool, input }, { label: ask.agent || '' })
    : M.inboxItemFor(M.mainAskOf({ requestId: ask.id, toolName: ask.tool, input, ...(question ? { kind: 'user_input', questions: input.questions } : {}) }), { name });
  const theirs = chat.i18n.detail, way = ask.agentId ? WAY.helper : WAY.own, more = [...(ask.cut ? [PART] : []), way];   // (the last line of a chat's says where ITS card stands)
  return {
    text: chat.text, detail: `${chat.detail.slice(0, -theirs[theirs.length - 1].key.length)}${more.join('\n')}`,
    i18n: { text: chat.i18n.text, detail: [...theirs.slice(0, -1), ...more.map((key) => ({ key }))] },
    action: { type: ACTION, sessionId: String(id), call: ask.id, ...(cid ? { cid: String(cid) } : {}) },
    itemKey: T.itemKeyOf(id, wait),
  };
}

module.exports = { ACTION, LET_MS, callsOf, itemFor, WAY };
