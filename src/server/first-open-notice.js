'use strict';
/**
 * A VIBESPACE FROM BEFORE THE CODES, WITHOUT A PASSWORD, IS TOLD OF IT (row B-bc56; the rule: src/first-open.js) — ORCH: ONE item in For you, said ONCE in this VibeSpace's life (the record keeps `told`), with two presses (src/foryou-actions.js
 * `no-sign-in`): set a password · ask each browser for a code from now on. Nothing is shut by itself: whoever uses it goes on as before. It goes by itself once a browser needs a login here, whichever way that came.
 */
const i18nKey = (s) => s;   // a DECLARED human-visible string (scripts/i18n-extract.mjs)
const ITEM_KEY = 'signin', TYPE = 'no-sign-in';
const TEXT = i18nKey('No password is set for this VibeSpace');
const DETAIL = i18nKey('Anyone who can reach this computer over the network can open VibeSpace, read your conversations and run commands. Set a password, or require an access code that other browsers enter the first time they open VibeSpace. The access code is in ⚙ → System → “Other browsers…”. This browser does not have to sign in either way. If you do neither, VibeSpace still opens without a password.');

/** `auth`: this hub's own (openFromBefore, guarded, firstTold) · `todos()`: the For-you store, or null → the look: asked once the store is there, and at every move of the sign-in */
function create({ auth, todos, log = () => { } }) {
  const store = () => { try { return todos() || null; } catch { return null; } };
  const openOf = (t) => (t.forSession([ITEM_KEY]) || []).filter((i) => i && i.status === 'open' && i.action && i.action.type === TYPE);
  return function look() {
    const t = store(); if (!t) return;
    if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(look, 'the word that no password is set'); return; }
    try {
      if (auth.guarded) { for (const i of openOf(t)) t.setStatus(i.id, 'done', 'system'); return; }
      if (!auth.openFromBefore || auth.firstTold) return;
      const r = t.add(ITEM_KEY, { origin: 'server', kind: 'action', urgency: 'high', by: 'system', sessionName: 'Password', text: TEXT, detail: DETAIL, i18n: { text: { key: TEXT }, detail: [{ key: DETAIL }], source: { key: i18nKey('Password') } }, action: { type: 'no-sign-in' }, itemKey: TYPE });
      if (r && (r.id || (r.item && r.item.id))) auth.firstTells();
    } catch (e) { log(`[auth] that no password is set could not be said in For you (${(e && e.code) || 'error'}): said at the next start`); }
  };
}
module.exports = { create, ITEM_KEY, TYPE, TEXT, DETAIL };
