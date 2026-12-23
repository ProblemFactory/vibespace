'use strict';
/**
 * WHOSE IS WHAT AN AGENT STORED, BY WHAT ITS CONVERSATION IS CALLED NOW (row B-c902's rule; its own file since row B-f2ad, lane bl-design).
 * What an agent stores in the vault stands under the id its conversation had then: a value of its own in the entry's name (`agent:<id>/…`), a two-step seed and a website login in a
 * word beside the sealed value (`owner`, since `ownedAt`). A resume as a copy gives that conversation another id. What it stored stays its own: the Task Groups' list of those changes
 * says what the conversation that was called so AT THAT TIME is called now (src/server/groups-hold.js namesOver, its `owners`). THE RULE: what a conversation stored is used with no
 * card by the next copy a resume makes of it AND by that conversation itself, opened again; each alone uses what it stores since. A copy that is copied in its turn hands it on: the newer one
 * uses it, and the one in between, opened again, does not. Three doors open such things, and ask it here:
 * the run of a command (vault-run-door.js whoseOf), a two-step code (vault-totp.js), a website login (browser-logins.js). One answer a thing:
 *   'own'      the caller's
 *   'unread'   that list cannot be asked just now (said of a name nothing stands under too: whether something does is told to nobody)
 *   'unshown'  it may be the caller's, and the list does not show it: a change learned from the records at an update, or one the list no longer has (主开发 r16643: a guess opens nothing)
 *   ''         another conversation's, the person's, or nothing at all
 */
const REFUSED = Object.freeze({ unread: 'owner_unread', unshown: 'owner_not_shown' });

/** `asks` = [{ id, at, stands, upTo? }], none of them under an id the caller has; `convs` = what the caller's conversation is called now (none: a fork that waits for its first message borrows its
 *  source's id, and is nobody yet) → an answer each. All in ONE ask of the list */
function whoseNow(namesNow, convs, asks) {
  const mine = (convs || []).filter(Boolean).map(String);
  if (!asks.length || !mine.length || typeof namesNow !== 'function') return asks.map(() => '');
  let now = null; try { now = namesNow(asks.map((q) => ({ id: q.id, at: q.at, kept: true, ...(q.upTo ? { upTo: true } : {}) }))); } catch { now = null; }
  const known = Array.isArray(now) && now.length === asks.length;
  return asks.map((q, i) => {
    const n = known ? now[i] : null;
    if (!n || !n.id) return 'unread';
    if (!q.stands) return '';
    if (n.maybe) return n.lost || n.maybe.some((id) => mine.includes(id)) ? 'unshown' : '';
    return mine.includes(n.id) ? 'own' : '';
  });
}

/** when a thing was stored → { at }. One from before that was kept says when it was sealed (its last sealing, or the earlier one kept beside the word since: `ownedUpTo`): the LATEST it can have
 *  been stored, no more (`upTo`): an id that changed before that sealing may have been opened again, and have changed once more, and by the sealing alone the thing went to that later one */
const since = (row) => (Number(row && row.ownedAt) > 0 ? { at: Number(row.ownedAt) } : { at: Number(row && (row.ownedUpTo || row.at)) || Infinity, upTo: true });

/** The two stores whose rows keep the word beside the value ({ owner, ownedAt, ownedUpTo, at }: the engine's secretNames) */
function create({ namesNow = null } = {}) {
  /** what the conversation that stored `row` is called now, where that is known and shown; else null */
  function shown(row) {
    let now = null; try { now = typeof namesNow === 'function' ? namesNow([{ id: String(row.owner), ...since(row), kept: true }]) : null; } catch { now = null; }
    const n = Array.isArray(now) ? now[0] : null; return n && n.id && !n.maybe ? String(n.id) : null;
  }
  /** `rows` = all that stand; `ids` = every id the caller has; `convs` as whoseNow's → (row, or null where none stands) => its answer. The list is asked once, and only if a row asks for it */
  function reader(rows, { ids = [], convs = [] } = {}) {
    const mine = new Set([...(ids || [])].filter(Boolean).map(String)), keyOf = (r) => { const s = since(r); return `${r.owner}\n${s.at}\n${s.upTo === true}`; };
    let told = null;
    const ask = () => {
      const by = new Map([['', { id: String([...(convs || [])].find(Boolean) || ''), at: 0, stands: false }]]);
      for (const r of rows || []) if (r && r.owner && !mine.has(String(r.owner))) by.set(keyOf(r), { id: String(r.owner), ...since(r), stands: true });
      const answers = whoseNow(namesNow, convs, [...by.values()]);
      told = new Map([...by.keys()].map((k, i) => [k, answers[i]]));
    };
    return (row) => {
      if (row && row.owner && mine.has(String(row.owner))) return 'own';
      if (!told) ask();
      return told.get(row && row.owner ? keyOf(row) : '') || '';
    };
  }
  /** …for a page of the person's: the id its conversation has now, where that is shown; else the one it stands under | null: no conversation stored it */
  const calledNow = (row) => (row && row.owner ? shown(row) || String(row.owner) : null);
  /** …and every id it opens to with no grant, that one first; then the one that stored it, for that conversation opened again uses it too */
  const opensTo = (row) => (row && row.owner ? [...new Set([calledNow(row), String(row.owner)])] : []);
  /** …for whoever seals the value anew without storing it (a login's next password): the time to write beside the word. What it has; for one from before that was kept the sealing it goes by, where
   *  that settles whose it is; else that sealing AS THE BOUND it is (not shown, or the list cannot be asked just now: it may settle it later, and the new sealing would say still less) */
  function keptSince(row) { const s = row && row.owner ? since(row) : { at: Infinity }; return !Number.isFinite(s.at) ? {} : !s.upTo || shown(row) ? { ownedAt: s.at } : { ownedUpTo: s.at }; }
  return { reader, calledNow, opensTo, keptSince };
}

module.exports = { create, whoseNow, REFUSED };
