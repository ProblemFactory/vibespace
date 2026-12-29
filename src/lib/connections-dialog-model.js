// PURE — the Connections dialog's reads and refusals (row B-2565 «Connections», U4's follow, lane bl-windows, 主开发 r10989). The page
// (src/lib/connections-dialog.js) draws from these answers; scripts/test-connections-record.mjs ④ judges them with their reds.
//   · EACH READ HAS THREE STATES (MUST 3): read and none, read and some, NOT READ — and «none» only of what was read WHOLE (MUST 2).
//     The record: the route's ONE pass over the whole ring for every declared connection (POST /api/connections/record/read), or not read
//     (its 503 by name, a fetch that failed). Who may use it: the grants mirror in, or still loading, or not read (its start failed,
//     or the hub says its grants store is held).
//   · A GRANT SAVE's REFUSAL IS SAID IN THE GRANTS STORE's OWN WORDS (MUST 1): its own kinds, never the connections store's table;
//     a code no kind knows is said as the server said it.

/** the record route's answer → { state: 'read', byId } | { state: 'unread', why } */
export function recordState(ans) {
  if (!ans || ans.ok !== true || !ans.connections || typeof ans.connections !== 'object' || Array.isArray(ans.connections)) {
    return { state: 'unread', why: String((ans && (ans.error || ans.why)) || '') };
  }
  return { state: 'read', byId: ans.connections };
}

/** one row's record → { kind: 'unread', why } | { kind: 'notyet' } | { kind: 'none' } | { kind: 'some', lastUsed, lines } — «none» only
 *  where the answer speaks of THIS connection (a whole read for it); a row the answer does not name (declared between the two reads of one
 *  refresh) is NOT READ YET (r11052 T5), never none and never «could not be read» */
export function rowRecord(rec, id) {
  if (!rec || rec.state !== 'read') return { kind: 'unread', why: (rec && rec.why) || '' };
  const b = rec.byId && Object.prototype.hasOwnProperty.call(rec.byId, id) ? rec.byId[id] : null;
  if (!b || typeof b !== 'object') return { kind: 'notyet' };   // r11052 T5: declared after the read — not read YET, never «could not be read»
  const lines = Array.isArray(b.lines) ? b.lines : [];
  if (!lines.length && !b.lastUsed) return { kind: 'none' };
  return { kind: 'some', lastUsed: b.lastUsed || null, lines };
}

/** the grants mirror ('in' | 'loading' | 'failed') and a row's stored grant → { kind: 'unread' | 'loading' | 'nobody' | 'some', stored } */
export function whoState(mirror, stored) {
  if (mirror === 'failed') return { kind: 'unread' };
  if (mirror !== 'in') return { kind: 'loading' };
  if (!stored || !Array.isArray(stored.to) || !stored.to.length) return { kind: 'nobody' };
  return { kind: 'some', stored };
}

/** the kinds of a grant save's refusal, each said in the grants store's own words on the page */
export const GRANT_REFUSAL_KINDS = Object.freeze({
  not_written: 'not_saved',               // the grants store: nothing changed, nothing will be written again
  grants_unreadable: 'grants_unread',     // the grants store held: nothing was saved
  store_unreadable: 'connections_unread', // the CONNECTIONS store held (the route says that hold by name)
  connections_off: 'off',
  no_such_connection: 'gone',
  except_unnamed: 'list_changed',
  list_changed: 'list_changed',           // row B-708a: the form draws it by itself; said where the answer brings no row
  only_unnamed: 'only_group',            // r11092 W6: «only this group» — by its code, in the page's own words (zh, ja)
  unavailable: 'unavailable',
});
/** a grant save's refusal → its kind; a code no kind knows → 'server' (said as the server said it). r11092 W6: the «only this
 *  group» refusal, `only_unnamed`, has its own kind — said in the page's own words in the reader's language, never «the list changed» */
export function grantRefusalKind(a) {
  const c = a && typeof a.code === 'string' ? a.code : '';
  if (c === 'not_written' && (a.grantHalf === 'taken' || a.grantHalf === 'both')) return 'server';   // B-574d: a half of it stands: said by which (utils.js grantHalfWords)
  return Object.prototype.hasOwnProperty.call(GRANT_REFUSAL_KINDS, c) ? GRANT_REFUSAL_KINDS[c] : 'server';
}

/** U5 (主开发 r11263 / r11266 (e)): the sign-in button's words — the money word and the moment, with ONE and NONE said as such */
export function wakeButtonWords(renews, n, t) {
  const k = Number.isInteger(n) && n > 0 ? n : 0;
  if (k === 0) return '';   // NONE: no count on the button — the dialog's own words stand («Renew the sign-in…» / «Sign in…»)
  if (renews) return k === 1 ? t('Renew · wakes 1 waiting conversation once approved (starts a turn)') : t('Renew · wakes {n} waiting conversations once approved (starts a turn each)', { n: k });
  return k === 1 ? t('Sign in · wakes 1 waiting conversation once approved (starts a turn)') : t('Sign in · wakes {n} waiting conversations once approved (starts a turn each)', { n: k });
}
/** U5 (r11266 (d)): the last wake's result, where the person looks next (the connection's row, the sign-in sheet) — or '' */
export function lastWakeWords(w, t) {
  if (!w || typeof w !== 'object' || !Number.isFinite(w.at)) return '';
  const p = { woken: w.woken || 0, next: w.nextTurn || 0, stays: w.stays || 0 };
  // r11354 F2 / r11381 (主开发's words): a wake by the gated twin says what the hub KNOWS and names nobody — a status check found it signed in
  const said = w.gated ? t('When a status check found it signed in: woken {woken}, at their next turn {next}, still waiting {stays}.', p)
    : t('After the last approval: woken {woken}, at their next turn {next}, still waiting {stays}.', p);
  // r11274 (g): a waiter whose leaving could not be written is told nothing — its cause said beside the counts
  return w.unwritten > 0 ? `${said} ${t('Not woken because VibeSpace could not write the waiting list: {n}.', { n: w.unwritten })}` : said;
}
