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
//   forgetAll()             stop keeping, end nothing (sign-in turned off: L4 — no login is left to end them by): open pages from then on
//   keepOpen(socket)        a page's socket while nobody signs in here: no login's, and not counted (row B-bc56)
//   endOpen()               end every one of those: a browser needs a login here from now on, whichever way that came → how many ended
//   count(digest?)          how many are kept (of one login, or in all)
// THE END (B-2c22 U2, 主开发 r10171 (d) and r10224), the same in both forms: the road reads NOTHING the page sends from the revoke on —
// its readers are taken off in the revoke's own turn and the socket FLOWS INTO NOTHING: every byte that arrives in the wait is dropped as
// it arrives, never kept (a PAUSED socket's buffer is what the websocket library's own close handler reads as one chunk and hands to its
// receiver, r10224) — and what the hub wrote BEFORE it still goes out whole (the
// lock's 4401): a socket with nothing waiting to be written is destroyed at once, as before; one with bytes still waiting (a piped
// form's channel socket short of credit) is ended and destroyed once they went, or at END_MS at the latest. The relay's own linger.
const END_MS = 2000;   // src/interface/relay.js UPGRADE_LINGER_MS
const DROP = () => { /* a byte the page sent after its login ended: dropped as it arrives */ };
function create({ endMs = END_MS } = {}) {
  const byDigest = new Map();   // login digest → Set of raw sockets
  const digestOf = new Map();   // raw socket → the digest it is kept under now (a rebind moves it)
  const open = new Set();       // the raw sockets of pages that came while nobody signed in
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
  function end(socket) {
    drop(socket);
    try { if (typeof socket.unpipe === 'function') socket.unpipe(); socket.removeAllListeners('data'); socket.on('data', DROP); if (typeof socket.resume === 'function') socket.resume(); } catch { /* a socket that cannot flow is destroyed below */ }   // r10171 (d) + r10224: nothing the page sends from here is read by its road, nor kept for its close
    if (!(Number(socket.writableLength) > 0)) { try { socket.destroy(); } catch { /* gone already */ } return; }   // nothing written is waiting: at once, as U1
    let t = null; const fin = () => { if (t === null) return; clearTimeout(t); t = null; try { socket.destroy(); } catch { /* gone already */ } };
    t = setTimeout(fin, endMs); if (typeof t.unref === 'function') t.unref();   // the wait has its bound
    try { socket.once('finish', fin); socket.once('close', fin); socket.end(); } catch { fin(); }   // what the hub wrote before the revoke goes out whole
    // A WRITE AFTER THE END (主开发 r10338 (b)): a road that writes to this socket after end() meets «write after end» — the socket errors and
    // is destroyed early, before its bound, and what still waited is lost. Harmless on a sign-out (it owes the page no 4401); it cannot
    // happen on the lock's road (the 4401 is written BEFORE the revoke, nothing after it)
  }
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
  function forgetAll() { const n = digestOf.size; for (const x of digestOf.keys()) keepOpen(x); byDigest.clear(); digestOf.clear(); return n; }
  function keepOpen(socket) { if (!socket || typeof socket.destroy !== 'function' || socket.destroyed || open.has(socket)) return; open.add(socket); if (typeof socket.once === 'function') socket.once('close', () => open.delete(socket)); }
  function endOpen() { const list = [...open]; open.clear(); for (const x of list) end(x); return list.length; }
  function count(digest) { if (digest === undefined) return digestOf.size; const s = byDigest.get(digest); return s ? s.size : 0; }
  return { keep, keepOpen, endOpen, revokeOne, revokeAll, rebind, forgetAll, count };
}
module.exports = { create, END_MS };
