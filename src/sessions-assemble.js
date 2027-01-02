'use strict';
/**
 * THE SESSION LIST'S ASSEMBLY — ONE copy for the main thread and the sweep's worker (B-360d / B-891e, lane bl-loop-a).
 * Moved verbatim out of src/routes/sessions.js: the row key (getSessionKey), the symlink-resolved cwd (realCwdOf), the
 * keyed row (withSessionKey), the kept metas' read-back (mergeKeptStopped) — and the route's merge (assembleSweep: the
 * first harness to name a key wins, a sign-in's own claude is never a row, the kept metas, the sort by startedAt) and the
 * answer's bytes (answerBytes: the JSON + its weak ETag, made ONCE per sweep). In the worker, setFacts hands it the main
 * thread's answers realCwdOf asks (the witness's storage roots, the mount door's blocked roots, the real paths known so far),
 * so a row is the same row wherever it is built. `touched` counts the rows THIS thread built (the leg's count, law 2).
 * NOTHING IS ASKED OF A DISK HERE (主开发 r18901): a folder on a drive that hangs held the hub, or the list's one worker, once
 * for each such folder.
 */
const crypto = require('crypto');
const DOOR = require('./mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
const SP = require('./storage-path.js'); // lane hub-fuse-sync-guard: is this path on a storage mount (the witness's roots)
const { onOtherMachine } = require('./task-membership.js'); // B-df5f: the ONE «another machine» predicate (withSessionKey) — PURE, imports nothing
let touched = 0;

function getSessionKey(session = {}) {
  const backend = session.backend || 'claude';
  const backendSessionId = session.backendSessionId || session.sessionId || session.claudeSessionId || null;
  return backendSessionId ? `${backend}:${backendSessionId}` : '';
}

// Symlink-resolved cwd (cached): a session opened under a symlinked path (e.g.
// claude-code-webui → vibespace) must still match a Task-Group folder set on the
// real path. Only stored when it actually differs from cwd.
// 主开发 r18901: IT IS A FACT HANDED IN (src/server/real-cwds.js reads it beside the loop, once a folder). A folder whose real path is not
// known yet is written down for that reader (`takeUnread`) and its row says so (`realCwdUnread`): the page keeps what it knew of it, so a
// conversation joins its group a moment later behind a start and never leaves one for it.
//   → a path: another than the cwd · null: none (the cwd is its own, it is gone, or it lies on a storage, which is matched as written) · undefined: not known yet
let _realOf = () => undefined;
const _unread = new Set(), UNREAD_MAX = 4096;
function realCwdOf(cwd) {
  if (!cwd) return null;
  let r; try { r = _realOf(cwd); } catch { r = undefined; }
  if (r !== undefined) return r && r !== cwd ? r : null;
  if (DOOR.blocked(cwd)) return undefined;   // B-afc4: a dead FUSE: nobody asks it now
  if (SP.storageRootOf(cwd)) return null;   // lane hub-fuse-sync-guard: nor a live storage mount
  if (_unread.size < UNREAD_MAX) _unread.add(cwd);
  return undefined;
}
/** the folders whose real path a row wanted and nobody knew, since the last time this was asked */
function takeUnread() { const l = [..._unread]; _unread.clear(); return l; }
/** who knows the real paths in THIS thread: (cwd) → a path | null | undefined (the worker is handed a list instead: setFacts) */
let _packedId = null;
function setRealOf(fn) { _realOf = typeof fn === 'function' ? fn : () => undefined; _packedId = null; }
// B-df5f cure (THE BOARD AND THE SERVER ANSWER THE SAME MEMBERSHIP): the HUB's real path is a fact of the hub's own folders,
// so a row that names another machine is never stamped with it. A GUARD: no producer of this route hands such a row today
// (discovery rows are local, kept-stopped rows are local metas); the road where the page met another machine's conversation
// with the hub's real path is its own merge, closed by task-membership membershipCwds
const namesOtherMachine = (s) => [s.host, s.hostId].some(onOtherMachine);
function withSessionKey(session = {}) {
  const rc = namesOtherMachine(session) ? null : realCwdOf(session.cwd);
  return {
    ...session,
    sessionKey: session.sessionKey || getSessionKey(session),
    ...(rc ? { realCwd: rc } : rc === undefined ? { realCwdUnread: true } : {}),
  };
}
/** THE READ-BACK (lane dead-socket-keeps-chat-meta), PURE over rows: the metas a boot kept for dead local sessions (ctx
 *  .stoppedSessions — boot-restore) merged into the discovered rows, `rows` grown in place. A harness's own STOPPED row of
 *  the same conversation takes why it stopped and when, and the account / mode the session had, and its name only when it
 *  was GIVEN (a given name wins over a CLI title — rung ②; a default never replaces the discovered first message; a row's own account stays); a live or external row is the conversation running — the meta
 *  adds nothing; no row (a harness with no discover, an index not read yet) ⇒ the meta's own row. */
function mergeKeptStopped(rows, kept) {
  const keyOf = (r) => `${r.backend || 'claude'}:${r.backendSessionId || r.sessionId}`;
  const byKey = new Map(rows.map((r) => [keyOf(r), r]));
  for (const k of kept || []) {
    if (k.forkPending) continue; // r2: a pending fork's copy carries its PARENT's id — never the parent's row, its name or its account
    const r = byKey.get(keyOf(k));
    if (!r) { const n = withSessionKey(k); touched++; rows.push(n); byKey.set(keyOf(k), n); continue; }
    if (r.status !== 'stopped') continue;
    // THE NAME LADDER (主开发 2026-11-20 03:06Z): keeping a record never LOWERS a conversation's name — a kept name joins only when it was
    // GIVEN (nameExplicit: a creation's / a rename's, then rung ② judges it); else the discovered name (the first message) stands
    const given = k.nameExplicit === true && !!k.name;
    Object.assign(r, { stopReason: k.stopReason, stoppedAt: k.stoppedAt, kept: k.kept, name: given ? k.name : (r.name || k.name), accountId: r.accountId || k.accountId || null, mode: r.mode || k.mode,
      ...(given ? { nameExplicit: true, webuiName: k.name } : {}), ...(k.namesGiven ? { namesGiven: k.namesGiven } : {}),
      ...(k.endedBy ? { endedBy: k.endedBy } : {}), ...(k.afterError ? { afterError: k.afterError } : {}), ...(k.host && !r.host ? { host: k.host } : {}),
      ...(k.byItself && typeof k.byItself === 'object' ? { byItself: k.byItself } : {}), // B-882d's wider gap: HOW it ended by itself, and when (the row's why line)
      ...(k.mayRun && typeof k.mayRun === 'object' ? { mayRun: k.mayRun } : {}) }); // lane end-obeys-verdict: who ended it on purpose, and its machine, join the merge (B-882d r7701 (3): its record's count and start mark — the row's sentence); B-0bd4 U2: the may-run mark (pid, why, machine) too
  }
  return rows;
}

const seamFieldsOf = (r) => ({ status: r.status, forkPending: r.forkPending, backend: r.backend, backendSessionId: r.backendSessionId, sessionId: r.sessionId, accountId: r.accountId, name: r.name, mode: r.mode, ...(r.ownLines ? { ownLines: true } : {}) });
/** The route's merge, verbatim (src/routes/sessions.js before B-360d): `perHarness` = [{ id, entries }] in the registry's
 *  order; the first to name a session key wins; an entry whose pid is a sign-in's own process is never a row; then the
 *  kept metas; then the sort (newest startedAt first, stable). → the rows. */
function assembleSweep({ perHarness = [], signInPids = [], kept = [], discovered = null, waiting = null } = {}) {
  const sessions = [], seenSessionKeys = new Set(), signIn = new Set(signInPids);
  for (const h of perHarness) {
    for (const entry of h.entries || []) {
      if (entry && entry.pid && signIn.has(entry.pid)) continue;   // a sign-in's own claude (lane door-day-one-landing)
      const key = `${entry.backend || h.id}:${entry.backendSessionId || entry.sessionId}`;
      if (seenSessionKeys.has(key)) continue;
      seenSessionKeys.add(key);
      sessions.push(withSessionKey(entry)); touched++;
    }
  }
  // B-a5a4 follow-up r2/r3 (the resume seam merges the kept copies as they stand NOW into the rows AS DISCOVERED): `discovered`
  // (a Map) takes the stopped rows BEFORE the merge, by the seam's key — the fields its merge and heldAccountOf read
  if (discovered) for (const r of sessions) if (r && r.status === 'stopped') { const k = `${r.backend || 'claude'}:${r.backendSessionId || r.sessionId}`; (discovered.get(k) || discovered.set(k, []).get(k)).push(seamFieldsOf(r)); }
  try { mergeKeptStopped(sessions, kept); } catch (e) { console.warn('[sessions] the kept stopped metas:', e.message); }
  // the manager design's piece 7: an ENDED row with words waiting carries `waiting` {n, code, until} (the page words «n notices
  // are waiting for it») — `waiting` = stash-handover's waitingAll() read on the main thread for the few conversations a store names
  if (waiting && typeof waiting === 'object') for (const r of sessions) { const c = r && (r.backendSessionId || r.sessionId); if (r && r.status === 'stopped' && c && waiting[c]) r.waiting = waiting[c]; }
  // r3299 row 7: the stash HELD (its file could not be read) — every stopped row carries it: what waits for it is not known, never «none»
  if (waiting && waiting.__stashUnread) for (const r of sessions) if (r && r.status === 'stopped') r.waiting = { ...(r.waiting || { n: 0 }), stashUnread: true };
  sessions.sort((a, b) => b.startedAt - a.startedAt);
  return sessions;
}
/** The rows a resume's account lookup (routes/sessions heldAccountOf) can answer from: a STOPPED row that is not a pending
 *  fork and names an account, or belongs to an account-bound harness (`bound` ids) — every other row answers as no row. */
function heldRowsOf(sessions, bound = []) {
  const b = new Set(bound);
  return sessions.filter((x) => x && x.status === 'stopped' && !x.forkPending && ((typeof x.accountId === 'string' && x.accountId) || b.has(x.backend || 'claude')))
    .map((x) => ({ status: x.status, backend: x.backend, backendSessionId: x.backendSessionId, sessionId: x.sessionId, accountId: x.accountId || null, ...(x.ownLines ? { ownLines: true } : {}) }));
}
/** The answer's bytes + its weak ETag — made once per sweep (B-360d rank 9). */
function answerBytes(sessions) {
  const buf = Buffer.from(JSON.stringify({ sessions }));
  return { buf, etag: `W/"${buf.length.toString(16)}-${crypto.createHash('sha1').update(buf).digest('base64').slice(0, 27)}"`, count: sessions.length };
}
/** The main thread's facts for this thread's realCwdOf (the sweep's worker): the witness's storage roots + their context,
 *  the mount door's blocked roots, the real paths known so far: [[cwd, path | null], …], or
 *  src/server/real-cwds.js `packed()` ({ id, text }: unpacked only when it is another than the last). */
function setFacts({ roots = null, blocked = null, reals = null } = {}) {
  if (Array.isArray(reals)) { const m = new Map(reals); setRealOf((c) => m.get(c)); }
  else if (reals && typeof reals.text === 'string' && reals.id !== _packedId) {
    const m = new Map(), l = reals.text ? reals.text.split('\0') : []; for (let i = 0; i + 1 < l.length; i += 2) m.set(l[i], l[i + 1] || null);
    setRealOf((c) => m.get(c)); _packedId = reals.id;
  }
  if (roots) SP.setRoots(roots.roots || [], roots);
  if (blocked) { const m = new Map(blocked); DOOR.register({ pathBlocked: (p) => { for (const [mp, until] of m) { if (Date.now() > until) continue; if (p === mp || String(p).startsWith(mp + '/')) return mp; } return false; } }); }
}

module.exports = { getSessionKey, realCwdOf, setRealOf, takeUnread, withSessionKey, mergeKeptStopped, assembleSweep, heldRowsOf, answerBytes, setFacts, touched: () => touched };
