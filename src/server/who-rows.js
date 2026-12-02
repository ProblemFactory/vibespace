'use strict';
// THE ONE RESOLVER OF «WHO MAY USE IT» ROWS (主开发 r7703; row B-98ea lane A, the picture tree's find: the who-dialog's own door sent a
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
    else if (r.kind === 'peer') except.push({ kind: 'peer', peer: r.peer, of: r.of });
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
    else if (r.kind === 'peer') rows.push({ kind: 'peer', peer: r.peer, of: r.of });   // row B-98ea: a linked VibeSpace's row passes whole — the store's write judges it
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

module.exports = { resolveWhoRows };
