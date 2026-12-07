'use strict';
// B-2c22 U1 (主开发 r9862, laws L1–L7): A REVOKED LOGIN HOLDS NO LIVE CONNECTION. The ONE small module the sign-in table's holder owns
// (src/auth.js: `auth.sockets`): every page road's RAW upgrade socket, kept under the digest of the login its own cookie names. The
// upgrade dispatcher keeps it IN THE SAME TURN AS THE ROAD's JUDGE (server.js; a private /svc mount through path-mounts' callback, after
// its own judge): never a judge at the join, never a second read of the login. Ending a socket = destroying the raw socket, so the road
// ends whatever library owns its upper layer (ws, the unblocker, a raw pipe, a desktop viewer parked on a forward: its join finds the
// socket destroyed). Kept nowhere else: a device's dial, a bearer's viewer and a PUBLIC mount are never kept (L5).
//   keep(socket, digest)    keep it (dropped by its own close)
//   revokeOne(digest)       end every socket of one login (a sign-out)                      → how many ended
//   revokeAll(keepDigest)   end every kept socket but one login's (a lock, a changed word, a removal under single sign-on, an import)
//   rebind(from, to)        re-key one login's sockets to another (the changer's own page: L3) → how many moved
//   forgetAll()             stop keeping, end nothing (sign-in turned off: L4 — no login is left to end them by)
//   count(digest?)          how many are kept (of one login, or in all)
function create() {
  const byDigest = new Map();   // login digest → Set of raw sockets
  const digestOf = new Map();   // raw socket → the digest it is kept under now (a rebind moves it)
  function drop(socket) {
    const d = digestOf.get(socket);
    if (d === undefined) return;
    digestOf.delete(socket);
    const s = byDigest.get(d);
    if (s) { s.delete(socket); if (!s.size) byDigest.delete(d); }
  }
  function keep(socket, digest) {
    if (!socket || typeof socket.destroy !== 'function' || !digest || socket.destroyed) return false;
    if (digestOf.has(socket)) drop(socket);
    else if (typeof socket.once === 'function') socket.once('close', () => drop(socket));
    digestOf.set(socket, digest);
    let s = byDigest.get(digest);
    if (!s) byDigest.set(digest, (s = new Set()));
    s.add(socket);
    return true;
  }
  function end(socket) { drop(socket); try { socket.destroy(); } catch { /* gone already */ } }
  function revokeOne(digest) {
    const s = digest ? byDigest.get(digest) : null;
    if (!s) return 0;
    const list = [...s];
    for (const x of list) end(x);
    return list.length;
  }
  function revokeAll(keepDigest = null) {
    let n = 0;
    for (const [d, s] of [...byDigest]) {
      if (keepDigest && d === keepDigest) continue;
      for (const x of [...s]) { end(x); n++; }
    }
    return n;
  }
  function rebind(from, to) {
    if (!from || !to || from === to) return 0;
    const s = byDigest.get(from);
    if (!s) return 0;
    byDigest.delete(from);
    let t = byDigest.get(to);
    if (!t) byDigest.set(to, (t = new Set()));
    for (const x of s) { t.add(x); digestOf.set(x, to); }
    return s.size;
  }
  function forgetAll() { const n = digestOf.size; byDigest.clear(); digestOf.clear(); return n; }
  function count(digest) { if (digest === undefined) return digestOf.size; const s = byDigest.get(digest); return s ? s.size : 0; }
  return { keep, revokeOne, revokeAll, rebind, forgetAll, count };
}
module.exports = { create };
