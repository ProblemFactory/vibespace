'use strict';
// THE ONE RESOLVER AND THE ONE MAP OF «WHO MAY USE IT» ROWS — PURE, it requires nothing (src/who-rows.js; 主开发 r7813: the map's
// home is the resolver's file, which moved out of src/server/ so the model, the tray's grant ask and the page may load it —
// test-architecture rules 1 and 4: a PURE module and a client file load no server file).
// THE RESOLVER (主开发 r7703; row B-98ea lane A, the picture tree's find: the who-dialog's own door sent a
// linked VibeSpace's row to the task branch — 400 «task id undefined is not an id», nothing granted — because two doors each walked
// the row kinds in a loop of their own). EVERY door that takes «who may use it» rows resolves them HERE, over EVERY kind the model
// names (src/browser-profiles.js WHO_KINDS): the who-dialog's PATCH (src/routes/browser-trace.js) and the profile doors that take a
// `use` (src/routes/browser.js resolveUseRows: the create, the New profile… pick). A kind this walk does not know is REFUSED BY NAME,
// never turned into another kind. It judges no row: the shape verdict ran before it, and the store's own write (the keeper's
// usePatchVerdict, the grants store's write verdict) judges every row after it — a door keeps only its words. Its facts come from the
// door: a picked live session's key, a left-out conversation's key, and (a door that refuses it) a key held by a remote session.
// ORCH-free and synchronous but for the door's own key lookups (each awaited, one refusal and NOTHING is written).

/** The resolver.
 *  sv — B.useShapeVerdict's answer (already ok): { mode, rows, except }.
 *  deps — keyForPickedSession(session) → (Promise of) { ok, key } | { ok: false, code, error, name?, why? };
 *         exceptKeyForPicked(session) → (Promise of) { ok, key } | { ok: false, code, error };
 *         remoteHolderOf(key) → { name } | null (the dialog's door: a key a session on another machine holds is refused by name);
 *         status — the door's { [code]: http status } table.
 *  → { ok: true, use, knownKeys } | { ok: false, status, body } */
/** row B-98ea: a linked VibeSpace's row as the resolver passes it — all its conversations, or (unit 3) one of them by its key, with its name */
const peerRowOf = (r) => ({ kind: 'peer', peer: r.peer, of: r.of, ...(r.of === 'conversation' ? { key: r.key, ...(r.name ? { name: r.name } : {}) } : {}) });
async function resolveWhoRows(sv, { keyForPickedSession = null, exceptKeyForPicked = null, remoteHolderOf = null, status = {} } = {}) {
  const S = (code, d) => (code && status[code]) || d;
  const knownKeys = [];
  const except = [];
  for (const r of (sv && sv.except) || []) {
    if (r.kind === 'session' && r.session !== undefined) {
      const xr = typeof exceptKeyForPicked === 'function' ? await exceptKeyForPicked(r.session) : { ok: false, code: 'session-gone', error: 'picked sessions cannot be resolved on this server' };
      if (!xr || !xr.ok) return { ok: false, status: S(xr && xr.code, 409), body: { error: (xr && xr.error) || 'that conversation could not be left out', code: (xr && xr.code) || 'session-gone', session: r.session } };
      except.push({ kind: 'session', key: xr.key }); knownKeys.push(xr.key);
    } else if (r.kind === 'session') except.push({ kind: 'session', key: r.key });
    else if (r.kind === 'task') except.push({ kind: 'task', id: r.id });
    else if (r.kind === 'peer') except.push(peerRowOf(r));   // row B-98ea unit 3: a linked conversation left out passes whole (its key, its name) — the store's write judges it
    else return noRoad(r, 'except', S);
  }
  const rows = [];
  for (const r of (sv && sv.rows) || []) {
    if (r.kind === 'session' && r.session !== undefined) {
      const kr = typeof keyForPickedSession === 'function' ? await keyForPickedSession(r.session) : { ok: false, code: 'no_browser_key', error: 'picked sessions cannot be resolved on this server' };
      if (!kr || !kr.ok) return { ok: false, status: S(kr && kr.code, 409), body: { error: (kr && kr.error) || 'that conversation could not be added', code: (kr && kr.code) || 'no_browser_key', session: r.session, name: (kr && kr.name) || null, ...(kr && kr.why ? { why: kr.why } : {}) } };
      rows.push({ kind: 'session', key: kr.key }); knownKeys.push(kr.key);
    } else if (r.kind === 'session') {
      // a `key` row carried by a live session on ANOTHER machine — refused where the door says so (the Agent browser runs on this
      // machine only; the picker never offers it — a request naming its key is answered the same way)
      const rs = typeof remoteHolderOf === 'function' ? remoteHolderOf(r.key) : null;
      if (rs) return { ok: false, status: S('no_browser_key', 409), body: { error: `"${rs.name}" runs on another machine — the Agent browser runs on this machine only`, code: 'no_browser_key', why: 'remote', key: r.key, name: rs.name } };
      rows.push({ kind: 'session', key: r.key });
    } else if (r.kind === 'task') rows.push({ kind: 'task', id: r.id, ...(r.only === true || r.only === false ? { only: r.only } : {}) });   // lane lg-group-parents U5b: «仅本组» rides
    else if (r.kind === 'peer') rows.push(peerRowOf(r));   // row B-98ea: a linked VibeSpace's row passes whole — the store's write judges it (unit 3: one conversation by its key and name)
    else return noRoad(r, 'who', S);
  }
  const ex = except.length ? { except } : {};
  // ALL AGENTS beside picked rows (lane everyone-principal): the rows ride along, kept for when All is taken away
  const use = sv.mode === 'all' ? (rows.length ? { mode: 'all', who: rows, ...ex } : { mode: 'all', ...ex }) : { mode: 'only', who: rows, ...ex };
  return { ok: true, use, knownKeys };
}
/** a kind with no road here — said by name, nothing written (a kind the model gains is refused until this walk takes it) */
function noRoad(r, what, S) {
  return { ok: false, status: S('bad-request', 400), body: { error: `a row of use.${what} of kind ${JSON.stringify(r && r.kind)} has no road at this door yet — nothing was written`, code: 'bad-request' } };
}

// ── THE ONE MAP OF THE WAY BACK (主开发 r7813; row B-98ea lane A, its own heavy read: a saved linked VibeSpace's row came back
// from the panel's view as a deleted Task Group, the dialog opened unticked, and two linked rows made ONE whole-list stamp —
// because every reader kept a «session, else task» of its own). EVERY reader of a browser profile's «who may use it» rows turns a
// row into what it needs HERE, through ONE function that names every kind (MAP_KINDS; the model's WHO_KINDS must all be in it —
// test-who-rows ④: a kind the model gains is red until this map names it). A kind it does not name is NEVER another kind's form:
// it answers its own «unknown» form (a view and a digest say it by name, a wire sends it back as read so the whole-list write
// refuses it, a key and a stamp keep it apart from every other row).
//   as — 'key'     one string per row identity: «s:<browser key>» · «t:<group id>» · «p:<link id>:<of>» (a session row by its
//                  `id`, the model's reading, or its `key`, a digest's or a view's)
//        'digest'  the broadcast's row: keys and ids only
//        'stamp'   the whole-list stamp's lines of the row (arrays; the stamp joins them as JSON lines)
//        'words'   log words: keys and ids, never a name
//        'view'    what a person sees (the panel's and the dialog's row) — facts: { live: Map(browser key → live session),
//                  convOf(browser key) → conversation id | null, taskInfo(group id) → {title, archived} | null (gone) | undefined (unread) }
//        'wire'    a view's row sent back in a whole-list write (the tray's grant ask keeps every row it read)
//        'section' where the who-dialog draws it: 'picker' (the conversations and Task Groups list) | 'linked' (its own section)
const MAP_KINDS = Object.freeze(['session', 'task', 'peer']);
const MAP_FORMS = Object.freeze(['key', 'digest', 'stamp', 'words', 'view', 'wire', 'section']);
function whoRowAs(w, as, facts = {}) {
  const kind = w && typeof w === 'object' ? w.kind : undefined;
  if (kind === 'session') {
    const id = w.key !== undefined ? w.key : w.id;   // the model's row names it `id`, a digest's and a view's `key`
    if (as === 'key') return 's:' + String(id);
    if (as === 'digest') return { kind: 'session', key: w.id, ...(w.conversationKey ? { conversationId: w.conversationKey } : {}) };
    if (as === 'stamp') return [['s', w.id]];
    if (as === 'words') return String(w.id);
    if (as === 'view') {
      const live = facts.live instanceof Map ? facts.live : new Map(), convOf = typeof facts.convOf === 'function' ? facts.convOf : () => null;
      const l = live.get(w.id) || null;
      // lane grants-unify: a conversation with no browser key yet is `cid:<id>` — its conversation id is the key's own;
      // int347: a row keyed by the browser key ITSELF (a key no binding named when it was written — the migration's carry,
      // a keeper with no conversation map) holds no conversation id: the bindings store's is its name, as before the unify
      const own = w.conversationKey && w.conversationKey !== w.id ? w.conversationKey : null;
      return { kind: 'session', key: w.id, conversationId: (l && l.conversationId) || own || convOf(w.id) || w.conversationKey || null, live: !!l, sessionId: l ? l.sessionId : null, name: l ? l.name : null, backend: l ? l.backend : null };
    }
    if (as === 'wire') return w.key ? { kind: 'session', key: String(w.key) } : { ...w };
    if (as === 'section') return 'picker';
  } else if (kind === 'task') {
    if (as === 'key') return 't:' + String(w.id);
    if (as === 'digest') return { kind: 'task', id: w.id, ...(w.only === true ? { only: true } : {}) };   // lane lg-group-parents (the U5b read, 6)
    // lane lg-group-parents (the U5b read, BLOCKER 2): «仅本组» is a fact of the list — a flag-only change writes, and a base read
    // before it is stale (a row without the flag keeps its bytes)
    if (as === 'stamp') return w.only === true ? [['t', w.id], ['o', w.id]] : [['t', w.id]];
    if (as === 'words') return 'Task Group ' + w.id;
    if (as === 'view') {
      const f = typeof facts.taskInfo === 'function' ? facts.taskInfo(w.id) : undefined;
      return { kind: 'task', id: w.id, title: f ? String(f.title || '') || null : null, deleted: f === null, archived: !!(f && f.archived), unreadable: f === undefined, ...(w.only === true ? { only: true } : {}) };   // lane lg-group-parents (the U5b read, BLOCKER 3): the stored «仅本组» rides the view
    }
    if (as === 'wire') return { kind: 'task', id: String(w.id), ...(w.only === true ? { only: true } : {}) };   // «仅本组» rides a whole-list write (a row without it would widen the group)
    if (as === 'section') return 'picker';
  } else if (kind === 'peer') {   // row B-98ea: a linked VibeSpace's row — all its conversations (`of: 'everyone'`), or (unit 3) one of them by its key
    const one = w.of === 'conversation';
    if (as === 'key') return 'p:' + String(w.peer) + ':' + String(w.of) + (one ? ':' + String(w.key) : '');   // unit 3: two conversations of one link are two rows
    if (as === 'digest') return { kind: 'peer', peer: w.peer, of: w.of, ...(one ? { key: w.key } : {}) };
    if (as === 'view' || as === 'wire') return { kind: 'peer', peer: w.peer, of: w.of, ...(one ? { key: w.key, ...(w.name ? { name: w.name } : {}) } : {}) };
    if (as === 'stamp') return [['p', String(w.peer) + ':' + String(w.of) + (one ? ':' + String(w.key) : '')]];
    if (as === 'words') return one ? 'a conversation of linked VibeSpace ' + w.peer : 'linked VibeSpace ' + w.peer;
    if (as === 'section') return 'linked';
  }
  return unknownAs(w, as);
}
/** a row of a kind the map does not name (or a form it does not know): said by name, never another kind's form */
function unknownAs(w, as) {
  const kind = w && typeof w === 'object' ? w.kind : undefined;
  if (as === 'key') return '?:' + JSON.stringify(w);
  if (as === 'stamp') return [['?', JSON.stringify(w)]];
  if (as === 'words') return `a row of kind ${JSON.stringify(kind)}`;
  if (as === 'wire') return w && typeof w === 'object' ? { ...w } : w;   // sent back as read: the whole-list write refuses it by name, nothing dropped
  if (as === 'section') return 'none';
  return { kind: String(kind), unknown: true };
}

module.exports = { resolveWhoRows, whoRowAs, MAP_KINDS, MAP_FORMS };
