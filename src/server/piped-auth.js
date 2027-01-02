'use strict';
// THE PIPED HUB'S SIGN-IN (the separation, M1 — lane B, piece B3b-1; 主开发 r1060 «the interface's ONE store», r1517 (A)). In the
// PIPED form the interface holds the sign-in table (src/interface/signin.js): it is the table's ONE reader and writer, it answers
// the sign-in road and the held state itself, and it stamps every other head it relays with ONE fact — 'off' (no sign-in),
// { alive: <a login's sha256 digest> } (its cookie names a live login) or null (none). THIS HUB OPENS NO FILE: no data/auth.json,
// no table, no password; its gate (src/auth.js middleware, run unchanged — the held state, the door class, the cookie's pages)
// reads each head's fact through the two seams below, and its process-wide «is sign-in on» from the interface's state line
// ({op:'signin-state'} after the join — FAIL CLOSED: «on» until told).
//   checkToken — a head's login, THE HONOUR CHECK (piece B3b-2, law 4): the fact says alive AND the digest this hub recomputes
//     from the cookie of the head it parsed itself is the fact's, compared in constant time — a mismatch is refused by name
//     (counted, said at most five times a minute). While a vault lock's revoke is said and not yet answered by the interface
//     (src/server/hub-port.js signinRevokeAll — held across a re-join), NO login is honoured.
//   enabled — per head, the fact ('off' ⇒ the door class's open instance); with no head, the state line.
// What the plain form's table does that this hub cannot, DECLARED (piece B3b-1): the slide's cookie is the interface's (it appends
// it to the answer); config transfer carries no password record (export: none; import: refused by name); the vault's «not the
// sign-in password» check answers false; a vault lock's count is the interface's (revokeAllTokens says the order on the link and
// answers 0; the interface's answer names the count in this hub's journal).
const { Auth } = require('../auth.js');
const { signinFactOf } = require('./interface-party.js');
const { onSigninState, signinRevokeAll, revokePending, revokeFloor } = require('./hub-port.js');
const { tokenDigest, hashMatches, MAX_TOKENS, DIGEST_RE } = require('../signin-table.js');

// B-2c22 U2 (主开发 r10171): THE INTERFACE TELLS EVERY LOGIN IT ENDS ({op:'signin-ended', ended, moved?}); this hub ends that login's
// live connections (U1's keep, src/login-sockets.js), moves the changer's to its fresh login, and REMEMBERS each ended login for
// ENDED_KEEP_MS so a head stamped before it, judged after it, is refused (the judge and the keep are in two processes). A line is
// judged before it acts (a list of at most ENDED_LINE_MAX digests of the table's form, a moved pair of two): one it cannot read ends
// NOTHING and is said by name. An interface that names no «signin-ended@1» among its abilities is said ONCE; nothing else changes.
const ENDED_KEEP_MS = 10 * 60e3;   // ten minutes: a head is on its way milliseconds, a link's whole join seconds
const ENDED_HELD_MAX = 4 * MAX_TOKENS;   // r10224 (1, 7, 14): and at most this many — the oldest goes first (four tables' worth)
const ENDED_LINE_MAX = MAX_TOKENS, DIGEST = DIGEST_RE;   // the shared law's (src/signin-table.js): a table holds at most MAX_TOKENS logins
/** why a «signin-ended» line cannot be read — null when it can (PURE) */
function endedLineFault(m) {
  if (!m || !Array.isArray(m.ended)) return 'its list of ended logins is not a list';
  if (m.ended.length > ENDED_LINE_MAX) return `${m.ended.length} logins in one line, over its bound of ${ENDED_LINE_MAX}`;
  if (!m.ended.every((d) => typeof d === 'string' && DIGEST.test(d))) return 'a login in it is not a digest of the table\'s form';
  if (m.moved != null && !(typeof m.moved === 'object' && DIGEST.test(String(m.moved.from)) && DIGEST.test(String(m.moved.to)))) return 'its moved login is not two digests';
  return null;
}
const IN_INTERFACE = 'signin-in-interface';
const inInterface = (what) => Object.assign(new Error(`${what}: the interface holds the sign-in table (the piped form) — this hub keeps none`), { code: IN_INTERFACE });
const ROAD = [['get', '/login'], ['post', '/api/login'], ['post', '/api/clerk-login'], ['post', '/api/logout'], ['post', '/api/auth/set-password'],
  ['get', '/code'], ['post', '/api/first-open'], ['get', '/api/auth/first-code'], ['post', '/api/auth/end-others'], ['post', '/api/auth/ask-code']];

class PipedAuth extends Auth {
  // ITS OWN STATE IS PRIVATE (#): the head a gate call judges, and the interface's last state line — never an underscore field a
  // census could take for a session's (test-session-schema reads every such write under src/server/, comments included)
  #cur = null;                       // the head the gate is judging NOW — for that synchronous call only (law 3, below)
  #told = null;                      // the interface's last {op:'signin-state'}
  #say; #revoke; #pending; #floor;   // B3b-2 + the follow: the journal, the revoke line, its hold and its newest id (hub-port's, or a suite's)
  #mis = { at: 0, n: 0, muted: 0, total: 0 };   // the mismatches said, at most five a minute
  #ended = new Map();                // B-2c22 U2: digest → when the interface said it ended (oldest first)
  #endedKeepMs; #endedMax; #now;      // its ceilings by age and by size (a suite hands small ones) and the clock it is read by
  #bad = { at: 0, n: 0 };            // unreadable lines said, at most five a minute
  #oldSaid = false;                  // an interface that cannot tell an ended login: said once
  constructor(dataDir, opts = {}) {
    super(dataDir, { ...opts, first: null });   // its _load (below) opens nothing; and the record of the access code is the interface's alone: two writers would make two codes
    this.#say = opts.log || console;
    this.#revoke = typeof opts.revoke === 'function' ? opts.revoke : signinRevokeAll;              // the revoke line (a suite hands its own)
    this.#pending = typeof opts.revokePending === 'function' ? opts.revokePending : revokePending;
    this.#floor = typeof opts.revokeFloor === 'function' ? opts.revokeFloor : revokeFloor;   // the newest order's id (law 1)
    this.#endedKeepMs = Number.isFinite(opts.endedKeepMs) ? opts.endedKeepMs : ENDED_KEEP_MS;
    this.#endedMax = Number.isSafeInteger(opts.endedMax) && opts.endedMax > 0 ? opts.endedMax : ENDED_HELD_MAX;
    this.#now = typeof opts.now === 'function' ? opts.now : Date.now;
    (typeof opts.subscribe === 'function' ? opts.subscribe : onSigninState)((m) => {   // the interface's state line (a suite hands its own hook)
      if (m && m.op === 'signin-state') { this.#told = m; this._signInMoved(); }   // 主开发 r19339: as the plain form's own two doors
      else if (m && m.op === 'signin-ended') this.#endedLine(m);
      else if (m && m.op === 'link-abilities') this.#abilities(m);
      else if (m && m.op === 'signin-revoke-all-ack') {   // only answers to orders hub-port holds reach here (r2210 (1))
        try {
          if (m.ok === false) this.#say.warn?.(`[auth] a vault lock's sign-out is NOT on disk in the interface (${String(m.why || 'error').slice(0, 40)}): the order is still held, no login is honoured, and it is said again`);
          else this.#say.log?.(`[auth] the interface signed ${Number(m.revoked) || 0} login(s) out — on disk (a vault lock's revoke, answered)`);
        } catch { }
      }
    });
  }
  /** THE INTERFACE HOLDS THE TABLE: nothing is opened, nothing is held here */
  _load() { }   // (the parent's constructor already holds no table: `_state` null, nothing held)
  _save() { }   // never writes: the file is the interface's
  /** the fact the interface stamped on the head being judged — undefined with no head (or a socket that carries none) */
  _fact() { return this.#cur ? signinFactOf(this.#cur.socket) : undefined; }
  /** THE LOCK ASKS FRESH (the follow, law 3): a head's fact is read only INSIDE the gate's own synchronous call — never from a
   *  context a timer or a promise born in a request carries on (an AsyncLocalStorage did, and a vault lock armed in a request
   *  read that request's «off» for good); everything else reads the table's current state line */
  #run(req, fn) { const prev = this.#cur; this.#cur = req; try { return fn(); } finally { this.#cur = prev; } }
  /** the piped form's mark for the routes that must not touch the table (config transfer): the table is the interface's */
  get signinInInterface() { return true; }
  get held() { return null; }
  get shut() { return false; }
  get signInUnread() { return !this.#told || !!this.#told.held; }   // …until the interface has said it, and while it holds its table unread (src/auth.js)
  upgradeHeld() { return false; }   // the interface refuses every upgrade itself while held
  get passwordEnabled() { return this.#told ? !!this.#told.password : true; }   // FAIL CLOSED: «on» until told
  get enabled() {
    const f = this._fact();
    if (f === 'off') return false;
    if (f !== undefined) return !this._codeTold();   // a live login or none: the interface's table is on for this head — by a password or single sign-on, but where it said that it asks for a code alone
    return this.#told ? !!this.#told.enabled : true;
  }
  /** the interface asks a browser for a code at its first opening, and nobody has a password there (src/first-open.js) */
  _codeTold() { return !!this.#told && this.#told.code === true && !this.#told.enabled; }
  get asksCode() { return this._codeTold() && this._fact() !== 'off'; }
  /** …and would it ask for one, once the password is taken away */
  get codeWithoutPassword() { return !!this.#told && this.#told.codeAfter === true; }
  firstCode() { return null; }   // the interface shows it, and its start names the command
  firstWords() { return null; }
  get ssoEnabled() { return this.#told ? !!this.#told.sso : !!this._clerk?.enabled; }
  bootLine() { return '  Password auth: in the interface (the piped form) — it holds the sign-in table; this hub opens no file'; }
  /** a head's login: the interface's fact, HONOURED only when the digest recomputed here from `token` (the head's own cookie) is
   *  the fact's (B3b-2, law 4) — and never while a revoke waits for its answer */
  checkToken(token) {
    const f = this._fact();
    if (f === 'off') return true;
    if (this.#pending()) return false;   // a vault lock's revoke said, not yet answered: no login is honoured
    if (!token || !f || typeof f.alive !== 'string') return false;
    if (!(f.epoch >= this.#floor())) return false;   // law 1: stamped BEFORE the interface applied the newest order — never honoured after it
    if (this.#endedHas(f.alive)) return false;   // B-2c22 U2: stamped before its login ended, judged after this hub heard it
    if (!hashMatches(tokenDigest(token), f.alive)) { this._mismatch(); return false; }   // THE HONOUR CHECK
    return true;
  }
  /** a fact that names another login than the head's cookie: refused BY NAME — counted, said at most five times a minute */
  _mismatch() {
    const now = Date.now(), w = this.#mis; w.total++;
    if (now - w.at > 60e3) { if (w.muted) { try { this.#say.warn?.(`[auth] ${w.muted} more sign-in facts that named another login were refused in the last minute`); } catch { } } w.at = now; w.n = 0; w.muted = 0; }
    if (++w.n > 5) { w.muted++; return; }
    try { this.#say.warn?.('[auth] refused a head whose sign-in fact names another login than the cookie it carries — the interface\'s word is recomputed here (law 4)'); } catch { }
  }
  /** …so of the logins that this head carries the one the interface found alive is meant */
  _isLive(token) { const f = this._fact(); return !!f && typeof f.alive === 'string' && hashMatches(tokenDigest(token), f.alive); }
  _slideCookie() { }   // the interface appends the slide's cookie to the answer
  middleware() {
    const gate = super.middleware();
    return (req, res, next) => this.#run(req, () => gate(req, res, next));
  }
  requestAuthed(req) { return this.#run(req, () => super.requestAuthed(req)); }
  /** kept under the login that the interface found alive in THIS head: some roads keep a socket before they judge it (server.js) */
  holdSocket(req, socket) { return this.#run(req, () => super.holdSocket(req, socket)); }
  /** the road is the interface's: a head of it never reaches this hub — if one did, it is refused by name */
  registerRoutes(app) {
    for (const [m, p] of ROAD) app[m](p, (req, res) => res.status(503).json({ error: IN_INTERFACE, why: 'the interface answers the sign-in road' }));
  }
  ensurePassword() { return {}; }
  verifyPassword() { return false; }
  exportPasswordRecord() { return null; }
  importPasswordRecord() { throw inInterface('a password record cannot be imported here'); }
  setPassword() { throw inInterface('the password cannot be set here'); }
  removePassword() { throw inInterface('the password cannot be removed here'); }
  issueToken() { throw inInterface('a login cannot be issued here'); }
  /** a vault lock: the order goes on the link (held until the interface answers it, across a re-join) → 0 (the count is the
   *  interface's, said in this hub's journal when it answers) */
  revokeAllTokens() { this.#revoke('the vault was locked'); this.sockets.revokeAll(); return 0; }   // + B-2c22 U2 (r10171 (e)): every kept road ends here, as the plain form's
  revokeToken() { }
  /** B-2c22 U2: a line of the logins the interface ended — judged, then each ended login's sockets end, the changer's move */
  #endedLine(m) {
    const why = endedLineFault(m);
    if (why) { this.#sayBad(why); return; }
    const t = this.#now(); this.#prune(t);
    if (m.moved) { this.sockets.rebind(m.moved.from, m.moved.to); this.#remember(m.moved.from, t); }   // L3: moved first, then its old login is dead
    for (const d of m.ended) { this.#remember(d, t); this.sockets.revokeOne(d); }
  }
  /** one ended login remembered, oldest first (deleted before it is set, so the order is exact: r10224 (3)); the size ceiling */
  #remember(d, t) {
    this.#ended.delete(d); this.#ended.set(d, t);
    while (this.#ended.size > this.#endedMax) this.#ended.delete(this.#ended.keys().next().value);
  }
  #prune(t) { for (const [d, at] of this.#ended) { if (t - at < this.#endedKeepMs) break; this.#ended.delete(d); } }
  #endedHas(d) { this.#prune(this.#now()); return typeof d === 'string' && this.#ended.has(d); }
  #sayBad(why) {
    const t = this.#now(); if (t - this.#bad.at > 60e3) this.#bad = { at: t, n: 0 };
    if (++this.#bad.n <= 5) { try { this.#say.warn?.(`[auth] a «signin-ended» line from the interface could not be read (${why}) — it ends nothing`); } catch { } }
  }
  #abilities(m) {
    const can = Array.isArray(m.capabilities) && m.capabilities.includes('signin-ended@1');
    if (can || this.#oldSaid) return;
    this.#oldSaid = true;
    try { this.#say.warn?.('[auth] the interface does not tell this hub which logins end (no «signin-ended@1» among its abilities: an older interface) — a sign-out or a changed word there leaves this hub\'s live connections of that login open; a vault lock still ends them'); } catch { }
  }
  /** what this hub remembers (a suite reads it): the ended logins still held */
  endedHeld() { this.#prune(this.#now()); return this.#ended.size; }
}

module.exports = { PipedAuth, IN_INTERFACE, ENDED_KEEP_MS, ENDED_HELD_MAX, ENDED_LINE_MAX, endedLineFault };
