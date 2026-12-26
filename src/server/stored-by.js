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

/** A DRAFT IS ONE ACT, AND HAS ONE DOER (row B-8e40, 主开发 r16934). What an agent wrote for the Outbox is taken back, replaced or sent the rest of ONCE, and the word of what the person decided goes to one
 *  conversation; so the rule above, by which both may use a thing, is not its rule. Its doer is the conversation that went on, the one its grants, its Task Groups and its background jobs moved to. That
 *  conversation's earlier id, opened again, is not: the list is asked for the asker's own id as well. `asks` = [{ id, at }] → for each, in that order, { id } as it is called now | { unread: true } the list
 *  cannot be asked just now | { unshown: true, may: [the ids it may be], lost } the list does not show it. All in ONE ask; where no list is wired, each by the id it was filed under */
function doersNow(namesNow, asks) {
  if (typeof namesNow !== 'function') return asks.map((q) => ({ id: String(q.id) }));
  let now = null; try { now = asks.length ? namesNow(asks.map((q) => ({ id: String(q.id), at: Number(q.at) || 0, kept: true }))) : []; } catch { now = null; }
  const known = Array.isArray(now) && now.length === asks.length;
  return asks.map((q, i) => { const n = known ? now[i] : null; return !n || !n.id ? { unread: true } : n.maybe ? { unshown: true, may: n.maybe.map(String), lost: n.lost === true } : { id: String(n.id) }; });
}
/** …and which things of `list` the conversation `me` is the doer of, asked at `at`: { own: [x], unread, unshown: [x] }. `of(x)` = { id, at } it was filed under. `unread`: nothing can be said of any, nor of the asker;
 *  `unshown`: those that may be its own, and nothing shows it. One the list goes back too short for (`lost`) may be anybody's: said to those it names, and to one that `sees(x)` the thing anyway */
function doneBy(namesNow, me, at, list, of, sees = () => false) {
  const [self, ...said] = doersNow(namesNow, [{ id: me, at }, ...list.map(of)]);
  if (self.unread) return { own: [], unread: true, unshown: [] };
  const name = self.id || me;   // what the asker's conversation is called now, though it came in under `me`
  return { own: list.filter((x, i) => said[i].id === name), unread: false, unshown: list.filter((x, i) => said[i].unshown && (said[i].may.includes(name) || (said[i].lost && sees(x)))) };
}
/** …for a door that has only yes and no (its open asks, its own proposals, a design it registered): which of `list` are `me`'s own (row B-0b2c). The list not to be asked just now: by the ids alone. One it does not show
 *  counts for whoever has the very id it stands under */
function ownOf(namesNow, me, at, list, of) {
  if (!list.length || !me) return [];
  const w = doneBy(namesNow, String(me), at, list, of), same = (x) => String(of(x).id) === String(me);
  return w.unread ? list.filter(same) : [...w.own, ...w.unshown.filter(same)];
}
/** WHERE A WORD FOR SUCH A DOER IS LEFT for its next turn, `who` = doersNow's answer for { id, at } (row B-0b2c): under the id it has now. Not known just now, or not shown: under the one it was filed under, with both
 *  times, when that was and now (src/server/waiting-follow.js byItsWords): it goes on with that conversation once the list can say */
const leftFor = (who, { id, at }, now) => (who.id ? { conv: who.id, stands: {} } : { conv: String(id || ''), stands: Number(at) > 0 ? { stands: { filedAt: Number(at), orAt: now } } : {} });
/** WHOEVER ASKED, AS IT IS BY NOW, for what is judged long after the call (a resume that rested in the line: row B-5418, 主开发 r17863). `asked` = { id, at, key, name } as it called; `shown()` = the facts of the window it
 *  called from, as they are now; `factsOf(id)` = { groups, inherited, groupsUnreadable? } of the conversation that is called `id`, whether it runs or not. The window may show another conversation since (a /clear, a /branch,
 *  a program begun anew in it): that one never asked, so nothing is judged by it. The asker goes by what it is called now, with its own Task Groups; where the list cannot say what that is, by the id it had, and unless its
 *  window still shows it, its groups are not known */
function askerNow(namesNow, asked, shown, factsOf) {
  const who = asked.id ? doersNow(namesNow, [asked])[0] : {}, id = who.id || asked.id, here = shown();
  if (!asked.id || here.conversationId === id) return here;
  let f = null; try { f = who.unread ? null : factsOf(id); } catch { f = null; }
  return { conversationId: id, sessionKey: `${String(asked.key || 'claude').split(':')[0]}:${id}`, name: asked.name || null, groups: f && Array.isArray(f.groups) ? f.groups : [], inherited: (f && f.inherited) || [], groupsUnreadable: !f || !f.inherited || f.groupsUnreadable === true };
}
/** …of one such thing (or none, where nothing stands under an id: then only «not known» is said, for that is told to whoever asks) → 'own' | 'unread' | 'unshown' | '' */
const doneByOne = (w) => (w.unread ? 'unread' : w.own.length ? 'own' : w.unshown.length ? 'unshown' : '');
const DONE_UNREAD = 'whose a proposal is cannot be told just now: VibeSpace is still reading its Task Group list, which keeps the earlier ids of a conversation; it is read again within a few minutes';
const DONE_UNSHOWN = 'the conversation may have had another id when it was filed, and what VibeSpace keeps of its earlier ids does not show whose it is; the user sees it in the Outbox, decides it there, and can tell you what was decided';
/** …and the refusal of the two that are neither yes nor no, one sentence at every door of the Outbox; null for the others */
function notShownOwn(whose, done = 'nothing was done') {
  if (whose === 'unread') return { ok: false, code: REFUSED.unread, error: `${DONE_UNREAD} — run the same command again then; ${done}` };
  return whose === 'unshown' ? { ok: false, code: REFUSED.unshown, error: `VibeSpace cannot tell that this conversation filed that proposal: ${DONE_UNSHOWN}; ${done}` } : null;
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

module.exports = { create, whoseNow, askerNow, doersNow, doneBy, ownOf, leftFor, doneByOne, notShownOwn, DONE_UNREAD, DONE_UNSHOWN, REFUSED };
