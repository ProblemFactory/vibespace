'use strict';
// THE PAIRED FRONTENDS' READS — ORCH (row B-3dc8 P2 U3, lane bl-tests-chrome; 主开发 r8980). What each read verb answers
// (src/frontend-verbs.js is the table; src/routes/frontend-door.js the door that calls `answer`, never with a request object).
// THE RULE (the plan check's must 4): a verb answers what the ONE-CARD PAGE draws, by the same rule — each item through
// src/ask-shown.js `askPageView`, the card page's own server read, and a CLOSED list of fields:
//   · a PLAIN ASK (isPagePlainAsk) whole: who asks, its text, its detail, when, its chips and its `shown` digest;
//   · every other item as its DOOR: its TITLE (its text, and its word key when it has one), its kind (door / request / vault) and its
//     card address (card-address.js cardUrlOf over the instance's ONE resolver). A vault card says only that it opens on the hub.
// So a pinned frontend reads the TITLE of every open item — a title can name a conversation or an account (r8980 (3)): that is what
// the card page draws and what the person agreed to at the pin. Nothing of an item's body beyond a plain ask, nothing of the vault,
// and NEVER the vault's lock state: `askPageView` is called with no `vaultState`, and the `vault` block never reaches a field.
// BOUNDED POLLS: For you keeps no revision, so a MARK is the sha256 of what the answer carried; the frontend's own mark equal ⇒
// {unchanged: true, mark}.
// THE LOCK STATE IS NOT READ FROM FOR YOU EITHER (主开发 r9143 (1)): an item whose EXISTENCE follows the lock — the vault's own
// unlock item (src/server/vault-hooks.js: filed at a lock, at a start over a locked vault and at a refusal; resolved by the
// unlock) and a use-failed notice whose cause is the lock (createVaultAttention, code vault_locked) — is not in a frontend's list,
// is not_found by its id and never moves the mark: its being there IS the state, whatever its fields say. THE RESIDUAL, kept on
// purpose (主开发 r9143 / r9240 (1)): a vault REQUEST waiting for the person's approval (a job's secret, a paste, a run) stays in the
// list — it is what a frontend is for. A lock withdraws it and the unlock files a new one, so while one waits a frontend CAN tell
// that a lock came and went; an approval given never brings its card back.
// THE OPEN ITEMS ONLY (r9143 (b) (c)): the list reads For you's open items (never the snapshot with its resolved tail), in For
// you's own order; a read of an item that is not open is not_found. A title's word key carries only the params its words name (f).
const crypto = require('crypto');
const { askPageView } = require('../ask-shown.js');
const { cardUrlOf } = require('../card-address.js');
const FV = require('../frontend-verbs.js');
const { openOrder } = require('../user-todos.js');   // For you's ONE order (its snapshot's own comparator, r9240 (5)) — never a hand copy

/** r9143 (1): an item whose existence follows the vault's lock (spelled as its producers file them, src/server/vault-hooks.js) */
const VAULT_UNLOCK = 'vault-unlock', USE_FAILED = 'vault-use-failed', LOCKED_CODE = 'vault_locked';
const followsTheLock = (it) => !!it && !!it.action && ((it.sessionKey === 'vault' && it.action.type === VAULT_UNLOCK) || (it.action.type === USE_FAILED && it.action.code === LOCKED_CODE));
/** what a frontend may see of For you: OPEN, and not the lock's own */
const readable = (it) => !!it && it.status === 'open' && !followsTheLock(it);
const forYouOrder = openOrder;
/** r9143 (f): a word key's params — only those its words name ({name}); a param that is itself words ({key, params}) keeps only
 *  the params ITS words name (r9240 (6)) */
const namedParams = (key, params) => {
  const out = {};
  if (!params || typeof params !== 'object') return out;
  for (const m of String(key).matchAll(/\{(\w+)\}/g)) if (Object.prototype.hasOwnProperty.call(params, m[1])) { const v = params[m[1]]; out[m[1]] = v && typeof v === 'object' && typeof v.key === 'string' ? { key: v.key, params: namedParams(v.key, v.params) } : v; }
  return out;
};

const markOf = (x) => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

/** ONE item as a frontend may read it — a closed list of fields, never the record */
function viewOf(item, publicUrl) {
  const pv = askPageView(item, {});   // no vaultState: the lock state never reaches a frontend
  if (pv.page === 'ask') {
    return { id: item.id, kind: 'ask', who: item.sessionName || null, text: String(item.text || ''), detail: item.detail ? String(item.detail) : null,
      createdAt: item.createdAt || null, status: item.status, chips: Array.isArray(pv.chips) ? pv.chips : [], shown: pv.shown };
  }
  const key = item.i18n && item.i18n.text && typeof item.i18n.text.key === 'string' ? { key: item.i18n.text.key, params: namedParams(item.i18n.text.key, item.i18n.text.params) } : null;
  const card = cardUrlOf(publicUrl, 'foryou', item.id);
  return { id: item.id, kind: pv.page, title: String(item.text || ''), ...(key ? { titleKey: key } : {}), createdAt: item.createdAt || null, status: item.status,
    card: card ? card.url : null, ...(pv.page === 'vault' ? { onHub: true } : {}) };
}

/** a verb's answer → { ok, body } | { ok: false, code, status } — `row` is the frontend's own (store.forDoor), `todos` For you */
function answer(verb, args, { row, todos, publicUrl = () => null, version = null } = {}) {
  const base = (() => { try { return publicUrl(); } catch { return null; } })();
  if (verb === 'hello') return { ok: true, body: { v: 1, version, verbs: FV.tableOf(), id: row.id, name: row.name, limitPerMinute: row.limitPerMinute, scopes: row.scopes || [] } };
  if (!todos || (typeof todos.isHeldUnread === 'function' && todos.isHeldUnread())) return { ok: false, code: 'try_again', status: 503 };
  if (verb === 'foryou.list') {
    const open = (todos.openItems() || []).filter(readable).sort(forYouOrder);
    const page = Number.isInteger(args.page) ? args.page : 0, pages = Math.max(1, Math.ceil(open.length / FV.PAGE));
    const items = open.slice(page * FV.PAGE, (page + 1) * FV.PAGE).map((i) => viewOf(i, base));
    const mark = markOf({ page, items });
    return { ok: true, body: args.mark === mark ? { v: 1, unchanged: true, mark } : { v: 1, items, page, pages, total: open.length, mark } };
  }
  if (verb === 'foryou.read') {
    const item = typeof todos.get === 'function' ? todos.get(args.id) : null;
    if (!readable(item)) return { ok: false, code: 'not_found', status: 404 };   // r9143 (1) (b): not open, or the lock's own
    const view = viewOf(item, base), mark = markOf(view);
    return { ok: true, body: args.mark === mark ? { v: 1, unchanged: true, mark } : { v: 1, item: view, mark } };
  }
  return { ok: false, code: 'unknown_verb', status: 404 };
}

module.exports = { answer, viewOf, markOf, followsTheLock, forYouOrder, namedParams };
