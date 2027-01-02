/**
 * Password authentication — optional, single-password (team-shared) model.
 *
 * - No password configured → auth disabled entirely (local single-user compat).
 * - Password sources: VIBESPACE_PASSWORD env var, or data/auth.json (persisted
 *   scrypt hash — written by setPassword / the generate path).
 * - Sessions: random bearer tokens in an HttpOnly cookie, persisted server-side
 *   in data/auth.json so restarts don't log everyone out — as sha256(token)
 *   ONLY (lane vault-e2e-password-fix-r2: a copy of auth.json opens no login;
 *   a plaintext map an older build wrote is hashed at the first start, every
 *   login staying valid). A login lives 30 days from its LAST use (each use
 *   slides it) and never past 180 days from its sign-in (the cap — the owner's
 *   decision ④, design q-042 D9); a vault LOCK signs every login out (the hub's
 *   wiring calls revokeAllTokens and closes every page's socket).
 * - Login attempts are rate limited per IP (5 fails → 60s lock).
 * - THE SIGN-IN FILE IS HELD WHEN IT CANNOT BE READ (B-dc3f, HIGH): a data/auth.json that EXISTS and cannot be read or
 *   parsed (a torn write, a folder or a link to nothing in its place, a permission, a network mount's bad read) HOLDS
 *   the instance CLOSED. Before, it was taken as «no sign-in»: the instance ran OPEN to its network until its next start,
 *   and a later save wrote an empty table over the real file. Held (`_held`, set at load, read by every road from here):
 *   every request the gate sees — pages, APIs and doors — is refused by name with the way out; `enabled` and
 *   `passwordEnabled` answer «on»; no login is valid (`checkToken`, `requestAuthed`: every upgrade that asks); NOTHING is
 *   written over the file (`_save` and every road that would write refuse). The journal says it once, at the start. A
 *   file that is truly missing (nothing at the path) stays a new instance, as before.
 *   THE HOLD CLOSES WHAT THE FILE GUARDS (the round, 主开发 r1148): with single sign-on on, SSO still guards — its logins
 *   live in memory only (nothing is written), the local password road stays refused, the held words stay on the sign-in
 *   page and in the journal. Without it (`shut`) everything is refused, but THE SIGN-IN PAGE ANSWERS AS A PAGE (200, the
 *   held words): a health check's start, ready and alive probes ask it, and a refusal there restarted a held pod for ever.
 *   Every upgrade is shut too (`upgradeHeld`), a public /svc socket included, but a paired machine's dial-in, which
 *   carries its own dial token.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { LOGIN_WORDS, loginWords } = require('./login-words.js'); // lane ui-language: the sign-in page's words, whole in en / zh / ja
const { landingLang } = require('./landing-lang.js'); // the browser's asked language (the landing pages' one rule)
const appCsp = require('./app-csp.js'); // PURE: the sign-in page's report-only policy (lane app-page-csp)
const { crossSiteVerdict, ownOriginOf } = require('./write-origin.js');
const loginSockets = require('./login-sockets.js');   // B-2c22 U1 (主开发 r9862 L1): every page road's live socket, kept by the login it rode in on
const os = require('os');
const { strangerIn, provenBy } = require('./own-names.js'), { strangerAnswer } = require('./stranger-page.js');   // row B-e978: the names a VibeSpace without a sign-in answers to
const { doorClassOf } = require('./door.js');   // THE DOOR CLASS: one pure function, the middleware judges every request through it
/** B-ae8c (主开发 r11999): a sign-in line said ONCE a key (`said`: the Auth's own set of the keys said) — a function of the file, never
 *  a method, so the journal-names census reads every line handed to it */
function sayOnce(said, k, line) { if (said.has(k)) return; said.add(k); try { console.warn(line); } catch { } }
/** how long a page that was open before the first password, or the first code, keeps its socket: the answer of that press is out by then */
const OPEN_END_MS = 400;
/** head → the login that the gate found alive for it: kept with the head, for whoever asks later who sent it (signInHandle) */
const CHOSEN = new WeakMap();
/** the classes the gate lets through WITHOUT a cookie — named, so the gate FAILS CLOSED: a class nobody named here (a sixth one
 *  added to the door class later, a typo) is refused by name, never let in by default (B3a's round wtyy237tl) */
const PASSES = Object.freeze(new Set(['door', 'open', 'login']));
const PD = require('./path-dot-segment.js'); // PURE (r1317): a path with a dot segment is never a door
const { replaceShredding } = require('./secret-file.js');
// THE TABLE'S SHARED LAW (src/signin-table.js, the separation's B3b-1): the cookie, the ages, the digest, the held judgement and words
const { TOKEN_COOKIE, TOKEN_TTL_MS, TOKEN_IDLE_MS, TOKEN_SLIDE_SAVE_MS, OWN_RULE_UPGRADES, LOCAL_ROAD, routeKey, heldWords, heldCause, tokenDigest, loginAlive, cookieMaxAge, judgeRead,
  heldJournal, HELD_UPGRADE, hashSync, hashMatches, migrateTokens, addLogin, heldPage, heldJson, loginCookie, clearLines, cookieNameOf, nameFor, cookieLoginsOf, rateCheck, rateFail } = require('./signin-table.js');
const { loginHtml } = require('./login-page.js');   // the sign-in page, one for both holders
const SW = require('./signin-witness.js');   // B-dc3f (1): the data folder's own id inside it, the witness outside it (the plain form)
const FO = require('./first-open.js'), { codePageHtml } = require('./first-open-page.js');   // while nobody has a password here: the code a browser is asked for at its first opening, and the page that asks
// B-dc3f (3): the network home's refused witness write — its For-you notice's fixed key, source and words (en; zh / ja in the dictionaries)
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs)
const WITNESS_INBOX_KEY = 'signin', WITNESS_ITEM = 'signin-witness-', WITNESS_SOURCE = i18nKey('Sign-in record'), WITNESS_CAUSES = Object.freeze(['refused', 'waiting', 'machine']);
/** r5327: a For-you item the PERSON closed (any of its verbs), not cleared */
const byPerson = (i) => !!i && i.status !== 'open' && i.resolvedBy === 'user' && !i.clearedAt;
const WITNESS_WORDS = Object.freeze({
  refused: Object.freeze({ text: i18nKey('The copy of the sign-in record on your network home folder could not be updated'), detail: i18nKey('People still sign in on this machine as before. The copy on the home folder is tried again at the next start or password change; check that the home folder is mounted and writable.') }),
  waiting: Object.freeze({ text: i18nKey('The copy of the sign-in record on your network home folder is waiting'), detail: i18nKey('Earlier requests to the home folder have not finished, so its copy is not updated yet. People still sign in on this machine as before; the copy is updated when the home folder answers. Check that the home folder is mounted.') }),
  // r5327: THIS MACHINE's OWN ID unreadable — the copy cannot be named, so it is not kept; the home folder is not the place to look
  machine: Object.freeze({ text: i18nKey('This machine\'s own id cannot be read, so the copy of the sign-in record on your network home folder is not kept'), detail: i18nKey('People still sign in on this machine as before. The copy on the home folder is named by this machine\'s own id; it is written when that id can be read again, at the next start or password change. Check that the account VibeSpace runs as can read the system\'s machine id.') }),
});
const SRH = require('./store-read-hold.js');   // 主开发 r3336: the id file under the store-read law — held while unread, read again off the loop
/** B-dc3f (1), 主开发 r2780 (2) H1 + r2869: the network home's look — its bound, its re-ask (one look out at a time) and its read size */
const NET_BOUND_MS = 5000, NET_REASK_MS = 30000, NET_REASK_MAX_MS = 8 * 60 * 1000, NET_ENDING_MAX = 2, NET_MAX_BYTES = 4096;

/** the held state's answer (B-dc3f): a page navigation gets the words (in the asked language), an API or a door gets them as
 *  JSON — 503, the way out named. `page` = THE SIGN-IN PAGE itself: it answers AS A PAGE, 200 whatever the request accepts
 *  (a health check asks it — the tree's chart: start, ready and alive — and a refusal there restarted a held pod for ever) */
function refuseHeld(held, req, res, { sso = false, page = false } = {}) {
  const lang = landingLang(req.headers['accept-language']), w = heldWords(lang, sso, held);
  res.setHeader('Retry-After', '3600');
  if (page || (req.method === 'GET' && String(req.headers.accept || '').includes('text/html'))) {
    return res.status(page ? 200 : 503).type('html').send(heldPage(held, lang, w));
  }
  return res.status(503).json(heldJson(held, lang, w));
}
const heldError = (held) => Object.assign(new Error(`the sign-in file is held (${held.why}) — nothing is written over it`), { code: 'signin-held' });

class Auth {
  constructor(dataDir, { clerk = null, witness = null, todos = null, first = null } = {}) {
    // B-dc3f (3): `todos` = the hub's For-you store, handed as a GETTER (server.js builds the store after Auth) — the network home's
    // refused witness write is said there (_noticeWitness); null = the journal alone (the piped form, a suite's other Auth)
    this._todosOf = typeof todos === 'function' ? todos : (todos ? () => todos : null);
    this._file = path.join(dataDir, 'auth.json');
    // B-dc3f (1): `witness` = the start's inputs for the witness ({env, throwaway, …}; server.js passes its env and THE ONE TEST's
    // answer to the PLAIN form only; the home is read when the facts are) — null = no folder check (the piped form's hub, which
    // opens no file; an Auth a suite builds for another purpose); the facts are read ONCE, beside this file's own read
    this._dataDir = dataDir; this._witnessCfg = witness; this._facts = null; this._said = new Set();
    // H1: the hub's worker pool (server.js hands it once built; a suite in `witness.pool`), the network home's look, the boot's held password road
    this._pool = (witness && witness.pool) || null; this._net = null; this._netEnsure = null; this._netWrites = null; this._startId = null;
    this._hookPool(this._pool);   // r3172: a stuck worker that exits lets a parked look go on (a pool handed at the start, as by attachWitnessPool)
    this._startNewUsed = false; this._netStartNewOwed = false;   // r2869 (2) + r2926 (1): the person's start-new act at this start
    this._state = null; // { passwordHash, salt, tokens: { token: {createdAt, ua} } }
    this._attempts = new Map(); // ip -> { fails, lockUntil }
    this.sockets = loginSockets.create();   // B-2c22 U1 (L1): the raw upgrade sockets of the page roads, by login digest — every revoke below ends its own
    this._clerk = clerk; // optional ClerkAuth (src/clerk-auth.js)
    this.ownNames = null; this.port = null; this.nameProven = null;   // row B-e978 (server.js hands both): () => { set, never, proven }, the addresses this VibeSpace was told it has, the ones made at the relay and the name that proved itself · the port it listens on
    // the code of the first opening (src/first-open.js). `first` = the start's word, server.js's: { seen: what look() said before the start wrote anything, mode, throwaway, host, way(): { how: 'terminal' | 'service' | 'container' | 'folder', cmd: the command that shows the code } }; none handed: no code is asked
    this._firstIn = first; this.openAt = null; this.onFirst = null;   // `onFirst` (server.js): another code holds now, or none is asked any more
    this._first = first ? FO.create({ dir: dataDir, write: replaceShredding, now: first.now || Date.now, onMove: () => this._firstMoved(), log: (line) => { try { console.warn(`[auth] ${line}`); } catch { } } }) : null;
    this.published = null; this.onSignInMoved = null;   // 主开发 r19339 (server.js hands both): () => has this VibeSpace a public address (true · 'owed': its removal is not confirmed · false · null: nobody can say) · heard when the sign-in goes on or off here
    // B-9d93 U2 (主开发 r11746): the sign-in table cuts the single-sign-on provider's own cookie names from what the hub forwards for a
    // page WHILE this hub signs in through it — its live state, asked at each cut (a person may turn it on or off while the hub runs).
    // r11905 F1: ONE QUESTION, THE HUB's OWN — `ssoEnabled`, the word this hub's auth answers by in BOTH forms (the piped form's
    // PipedAuth answers what the interface told it, which may differ from this process's own provider object)
    require('./signin-table.js').useSsoState(() => !!this.ssoEnabled);
    this._load();
    this._afterLoad();
  }

  /** B-dc3f (1): the start's facts (the folder, its id, the witness) — read once, never while a suite gave no inputs */
  _startFacts() {
    if (!this._witnessCfg) return null;
    if (this._facts) return this._facts;
    try { this._facts = SW.startFactsSync({ dataDir: this._dataDir, ...this._witnessCfg }); this._idHoldStart(this._facts); } catch (e) { sayOnce(this._said, 'facts', `[auth] the data folder's sign-in facts could not be read (${(e && e.message) || e}) — a folder that is not the one reads as before`); this._facts = null; }
    return this._facts;
  }
  /** 主开发 r3336: THE ID FILE UNDER THE STORE-READ LAW — an unread or torn instance.json is HELD (src/store-read-hold.js): nothing is
   *  minted over it, it is read again OFF the loop (the helper's ladder), its torn bytes are kept aside ONCE, and its lift judges the
   *  start again with no restart (`_idLift`). The hold is made once, beside the start's facts */
  _idHoldStart(f) {
    const a = f && f.instanceAnswer;
    if (!a || a.state === 'data' || a.state === 'missing' || this._idHold) return;
    const file = path.join(this._dataDir, SW.INSTANCE_FILE);
    this._idHold = SRH.create({
      file, valid: SW.instanceValid, aside: (mark) => SW.idAsideOf(file, mark), code: 'signin-id-held',
      words: () => String((loginWords('en') || {})['signin-held-id-unread'] || '').replace('{dir}', this._dataDir).replace('{idfile}', file),   // the sign-in's own words (src/login-words.js)
      log: (line) => { try { console.warn(`[auth] ${line}`); } catch { } },
      onLift: (value, facts) => { try { return this._idLift(value, facts); } finally { this._signInMoved(); } },
    });
    f.idUnread = { file, code: a.state === 'corrupt' ? 'torn bytes' : (a.code || 'unreadable') };
    this._idHold.start(a);
  }
  _idHeld() { return !!(this._idHold && this._idHold.held()); }
  /** the boot's own password road (the env password, a generated one, the declaration), deferred while a hold stood — replayed ONCE,
   *  whichever hold parked it; a generated password is said, as at a start */
  _replayEnsure() {
    const opts = this._idEnsure || this._netEnsure; this._idEnsure = null; this._netEnsure = null;
    if (!opts) return;
    const r = this.ensurePassword(opts);
    if (r && r.generated) { try { console.log(`  Generated workspace password: ${r.generated} (persisted in data/auth.json — set VIBESPACE_PASSWORD to choose your own)`); } catch { } }
  }
  /** the id file READ AGAIN (data, or gone): the start judged again with the id now known — a start held by the id's silence opens or
   *  holds by the folder's own rule; a start that opened does what it skipped (the id written if it is gone, the witness written). Torn
   *  bytes lift as «no id» (their copy kept aside): a witness of any id then still holds the start — nothing is minted while it stands */
  _idLift(value) {
    const f = this._facts;
    if (!f) return;
    f.instance = value && SW.instanceValid(value) ? SW.idOf(value) : null;
    f.idUnread = null; f.instanceAnswer = { state: f.instance ? 'data' : 'missing' };
    if (this._held && this._held.idUnread) {
      const was = this._idWas || { auth: 'missing', table: null };
      const v = SW.verdictOf({ auth: was.auth, dataLink: f.dataLink, instance: f.instance, found: f.found, dataDir: this._dataDir });
      const idHold = this._held;   // 主开发 r3774: restored if the start's tail below throws — never an open instance without the start's own word
      this._held = null;
      if (v.hold) { this._hold(v.hold.why, v.hold.kind, v.hold); return; }   // the folder's own rule, now that the id is known
      // 主开发 r3629 (round w43tjwjp5, must 1): THE SAME TAIL the start runs after its verdict — a start held by the id BEFORE that tail never
      // asked a network home: the home's look comes first now (the boot's road handed on to it), unless the person's start-new file decides
      if (f.netHome && !(this._net && this._net.done)) {
        if (!f.startNew) { if (this._idEnsure && !this._netEnsure) { this._netEnsure = this._idEnsure; this._idEnsure = null; } this._checkHome(was.auth, was.table); return; }
        this._startNewUsed = true;
      }
      try {
        this._state = was.auth === 'off' ? was.table : null;
        if (this._state) this._tokensTail();   // the off table's own tail at the start (its migration)
        try { console.warn(`[auth] the data folder's own id file reads again (${f.instance ? f.instance.id : 'none'}): no sign-in witness names another folder — the instance opens as it would have`); } catch { }
        this._afterLoad();
        this._replayEnsure();   // r3629 (musts 2, 3): the boot's own password road, from the id's hold or the network home's, replayed once
      } catch (e) { this._liftFailed(idHold, e); }
      return;
    }
    if (!this._held) this._afterLoad();   // the start opened: what it skipped while the id was unknown
  }
  /** B-dc3f (3) (lane lg-providers, package s1126-2): THE NETWORK HOME's REFUSED WRITE IS SAID WHERE A PERSON LOOKS — ONE For-you notice a
   *  cause (`refused`: a write or removal of the home folder's copy did not land; `waiting`: it waits behind earlier asks of the home still
   *  stuck), its key fixed (one item across starts, re-worded), closed by itself when a write or removal of the home copy next lands, or a
   *  start with no sign-in READS the home and finds no copy (a later refusal is then said again); «waiting» closes when the parked ask is
   *  asked (its own end says the rest). Its words name NO path, NO account and NO sign-in value: what was refused and what to do. The journal
   *  line keeps the path (the operator's). For you held unread: owed to the store's «when it reads» door; no store (yet): the journal is the
   *  word. Nothing here throws into the queue that calls it (a store that throws is said once) */
  _inbox() { try { const t = this._todosOf && this._todosOf(); return t && typeof t.add === 'function' ? t : null; } catch { return null; } }
  /** the store held unread? (a store that cannot answer is taken as held: nothing is written over a list not read) */
  _heldInbox(store) { try { return typeof store.isHeldUnread === 'function' && !!store.isHeldUnread(); } catch { return true; } }
  _noticeWitness(cause) {
    if (!this._noticed) this._noticed = new Set();
    const w = WITNESS_WORDS[cause], store = this._inbox();
    if (!w || this._noticed.has(cause) || !store) return;
    if (cause === 'waiting') this._waitingMaybe = true;   // filed now or owed to the read: the parked ask's run closes it either way
    if (this._heldInbox(store)) return this._owedAtRead(store, { [cause]: 'file' });
    if (this._closedByPersonOf(store, cause)) { this._noticed.add(cause); return; }   // r5254 (2) / r5327: the person closed it (✕, ✓ or «Mark all read») — not filed again until its cause lands
    this._noticed.add(cause);
    try { store.add(WITNESS_INBOX_KEY, { origin: 'server', kind: 'notice', urgency: 'normal', by: 'system', sessionName: 'Sign-in record', itemKey: WITNESS_ITEM + cause, text: w.text, detail: w.detail, i18n: { text: { key: w.text }, detail: [{ key: w.detail }], source: { key: WITNESS_SOURCE } } }); }
    catch (e) { this._noticed.delete(cause); sayOnce(this._said, 'witness-notice', `[auth] the sign-in record's For-you notice was not filed — ${(e && e.message) || e}`); }
  }
  /** r5254 (2) / r5327: the PERSON CLOSED this cause's notice — ✕ Dismiss, ✓ Mark done or «Mark all read», each stamped by 'user'
   *  (a notice is no pointer: never a hide) — and it has not landed since (a landing stamps it done by the system): across restarts too */
  _closedByPersonOf(store, cause) {
    try { return typeof store.idsWhere === 'function' && (store.idsWhere((i) => i.sessionKey === WITNESS_INBOX_KEY && i.itemKey === WITNESS_ITEM + cause && byPerson(i)) || []).length > 0; }
    catch { return false; }
  }

  /** r5254 (4): a write or removal of the home copy LANDED — «refused» closes; «waiting» too unless another write is still parked */
  _landedClose() { return this._closeWitnessNotices(this._netOwed && this._netOwed.size ? ['refused'] : WITNESS_CAUSES); }
  /** closes the notices of these causes (every cause by default; «waiting» alone: its parked ask asked) — the open ones, and one the
   *  person closed (stamped done by the system: its cause ended, so a later refusal is said again) */
  _closeWitnessNotices(causes = WITNESS_CAUSES) {
    if (this._noticed) for (const c of causes) this._noticed.delete(c);
    if (causes.includes('waiting')) this._waitingMaybe = false;
    const store = this._inbox();
    if (!store || typeof store.idsWhere !== 'function') return;
    if (this._heldInbox(store)) return this._owedAtRead(store, Object.fromEntries(causes.map((c) => [c, 'close'])));
    const keys = new Set(causes.map((c) => WITNESS_ITEM + c));
    try { for (const x of store.idsWhere((i) => i.sessionKey === WITNESS_INBOX_KEY && keys.has(i.itemKey) && !i.clearedAt && (i.status === 'open' || byPerson(i))) || []) store.setStatus(x, 'done', 'system'); }
    catch (e) { sayOnce(this._said, 'witness-notice-close', `[auth] the sign-in record's For-you notice was not closed — ${(e && e.message) || e}; it closes at the home copy's next landing`); }
  }
  /** For you held unread: each cause's word waits for the store's read — ONE wait, each cause's LAST word kept (a landing after a refusal
   *  closes it; a refusal after a landing files it), never a word dropped while the list is unread */
  _owedAtRead(store, ops) {
    const o = this._atRead || (this._atRead = { ops: new Map(), waiting: false });
    for (const c of Object.keys(ops)) o.ops.set(c, ops[c]);
    if (o.waiting || typeof store.whenRead !== 'function') return;
    o.waiting = true;
    try {
      store.whenRead(() => {
        const owed = [...o.ops.entries()];
        o.ops.clear(); o.waiting = false;
        for (const [c, op] of owed) { if (op === 'close') this._closeWitnessNotices([c]); else this._noticeWitness(c); }
      }, 'the sign-in record\'s notice');
    } catch { o.waiting = false; }   // the words stay owed: the next refusal or landing asks the door again
  }
  /** B-dc3f (1): after the load — the folder's id written ONCE (never while held), then the witness learned */
  _afterLoad() {
    if (this._held) return;
    this._beginFirst();   // before the folder gets its id: that id says for good that this VibeSpace asks
    if (this._first && this.enabled) this._first.drop();   // (single sign-on came in between: a code from before opens nothing, and none is shown)
    if (!this._witnessCfg) return;
    const f = this._startFacts();
    if (!f) return;
    const startId = f.instance && f.instance.id;   // r2780 (2) H2: the id this folder held AT THE START (before any id is written)
    this._startId = startId;
    if (this._startNewUsed) {   // r2869 (2) + r2926 (1): THE PERSON's START-NEW ACT — this start does not wait for the home folder and READS
      // none of it; as the person's act (like deleting the witness) every witness copy is removed — the home folder's off the loop — and
      // the file is removed only once that copy is gone, so the decision lasts past the next start
      if (this._startNewDone) {   // r3629: the id's lift — the act was done ONCE at the start: only what it skipped while the id was unread
        if (!this._idHeld()) { try { f.instance = SW.ensureInstance(this._dataDir, f.instance, { first: !!this._first && this._first.first }); } catch (e) { sayOnce(this._said, 'instance', `[auth] the data folder's id could not be written (${(e && e.message) || e})`); } }
        if (f.instance && this._state && this._state.passwordHash) { this._syncWitness(); this._netWitness(); }   // a sign-in set meanwhile (the boot's, the person's): its copies, as at a set — none read, none removed again
        return;
      }
      for (const w of (f.found || [])) if (!w.net) { try { SW.removeWitness({ file: w.file }); } catch { } }
      f.found = (f.found || []).filter((w) => w.net); f.witness = null;
      sayOnce(this._said, 'start-new', `[auth] ${path.join(this._dataDir, SW.START_NEW)} was there: this start did not wait for the home folder ${f.netHome} and read none of it; every sign-in witness copy is removed (the home folder's off the loop), then the file`);
      if (!this._idHeld()) { try { f.instance = SW.ensureInstance(this._dataDir, f.instance, { first: !!this._first && this._first.first }); } catch (e) { sayOnce(this._said, 'instance', `[auth] the data folder's id could not be written (${(e && e.message) || e})`); } }   // r3336: never minted over an unread id file
      this._startNewDone = true;
      this._netStartNew();
      return;
    }
    if (this._idHeld()) {   // 主开发 r3336: THE ID FILE UNREAD — nothing is minted over it and no witness is written (no id is known); both at the lift
      sayOnce(this._said, 'id-held', `[auth] the data folder's own id file ${path.join(this._dataDir, SW.INSTANCE_FILE)} cannot be read now: no id is written over it and no sign-in witness is written until it reads again (off the main loop, by itself)`);
      return;
    }
    try { f.instance = SW.ensureInstance(this._dataDir, f.instance, { first: !!this._first && this._first.first }); } catch (e) { sayOnce(this._said, 'instance', `[auth] the data folder's id (${path.join(this._dataDir, SW.INSTANCE_FILE)}) could not be written (${(e && e.message) || e}) — no witness is kept until it is`); return; }
    this._syncWitness({ atStart: true, startId });
    this._netWitness({ atStart: true, startId });
  }
  /** THE ONE WRITER of the witness (B-dc3f (1), law 3): after the sign-in file is on disk — a password set ⇒ written (this
   *  folder's id), none ⇒ removed. A failure never fails the person's act: said once, learned again at the next start.
   *  主开发 r2152 (c): written again at each start (and at a set or an import) — a hub that does not restart for longer than
   *  the system cleaner's age can still lose a copy on /var/tmp (said in the kb). r2269 (1): EVERY copy found is kept and
   *  refreshed where it can be written, never removed because another was written: a network home late at one start puts its
   *  copy in the folder under the mount point, and the other copy is the one the next start finds. */
  _syncWitness({ atStart = false, startId = null } = {}) {
    if (this._held || !this._witnessCfg) return;
    const f = this._startFacts();
    if (!f || !f.instance) return;
    const set = !!(this._state && this._state.passwordHash), found = f.found || [];
    // 主开发 r2780 (2) H2: NO START whose folder held another id or none DELETES a witness — with no password set, a copy that names
    // another folder (or cannot be read) stays as it is (such a start is held by the verdict first; this is its second lock). A
    // folder GUARDED by its own password (a restore from before ids) is followed, as before: its file decides when the other returns
    if (atStart && !set && SW.foreignAt(found, startId)) { sayOnce(this._said, 'foreign', `[auth] a sign-in witness names another data folder than ${this._dataDir} (${found.map((w) => w.file).join(', ')}) — this start keeps every copy as it is`); return; }
    const each = (file, act, fn) => { try { fn(); } catch (e) { sayOnce(this._said, 'witness', `[auth] the sign-in witness ${file} could not be ${act} (${(e && e.message) || e}) — it is ${act} again at the next start`); } };
    if (set) {
      const files = [...new Set([...(f.place && f.place.dir ? [f.file] : []), ...found.filter((w) => !w.net && w.writable !== false).map((w) => w.file)])];   // the ladder's place + every LOCAL copy whose folder takes a write (r2436 (3)); a network entry is the worker's alone (r3030)
      for (const file of files) each(file, 'written', () => SW.writeWitness({ place: { dir: path.dirname(file) }, file, root: f.root, dataDir: f.dataDir, id: f.instance.id, uid: f.uid }));
      f.witness = { id: f.instance.id }; f.found = [...files.map((file) => ({ file, doc: { id: f.instance.id } })), ...found.filter((w) => w.net)];
    } else {
      for (const w of found) if (!w.net) each(w.file, 'removed', () => SW.removeWitness({ file: w.file }));   // the sign-in turned off: every LOCAL copy (the network one through the worker: _netWitness)
      f.found = found.filter((w) => w.net); f.witness = null;
    }
  }
  /** B-dc3f (1), 主开发 r2780 (2) H1 + r2869: THE NETWORK HOME's LOOK — a start that would OPEN (the sign-in file missing, or saying
   *  off) on a hub whose home is a network mount reads that home's witness copy first, ONLY through the worker pool. The start is
   *  HELD «checking» meanwhile (no wait is added: the doors answer, held). ONE look at a time: a look not answered starts no second.
   *  A look past its bound ⇒ HELD «home», asked again at each re-ask while none is out. The first answer ends it for good: no
   *  witness of another folder ⇒ the start goes on as it would have; a witness (another id) or an unreadable one ⇒ held by the
   *  folder's own rule. Nothing is written to the network home while its answer is unknown. */
  _checkHome(was, table) {
    const f = this._facts;
    this._net = { was, table, pending: false, timer: null, looks: 0, done: false };
    this._hold(`the data folder ${this._dataDir} ${was === 'off' ? 'says sign-in is off' : 'holds no sign-in file'}, and the sign-in witness on the home folder ${f.netHome} (a network mount) is read off the loop before it opens`, 'checking', { home: f.netHome });
    this._netLook();
    // r2901: A START NEVER HANDED A POOL (it could not be built; an embedding that forgets it) never sits held and silent: past the
    // bound with no pool it says by name that the check could not be started, with the same act to decide now; a pool handed later still looks
    const unstarted = setTimeout(() => {
      const n = this._net;
      if (!n || n.done || this._pool || !this._held || this._held.kind !== 'checking') return;
      this._held.kind = 'unchecked';
      this._held.why = `the check of the home folder ${f.netHome} for the sign-in witness could not be started (no worker pool to read it with), so it cannot be known whether the data folder ${this._dataDir} is the one its sign-in was set in`;
      try { console.warn(`[auth] ${heldJournal(this._file, this._held.why, !!this._clerk?.enabled, this._held)}`); } catch { }   // r3030 (f): warn, past the bound only
    }, this._netBound());
    if (unstarted.unref) unstarted.unref();
  }
  /** the start-new act's removal of the home folder's copy, off the loop; the file stays until that copy is gone (r2926 (1)) */
  _netStartNew() {
    const f = this._facts, marker = path.join(this._dataDir, SW.START_NEW);
    const done = () => { try { SW.removeWitness({ file: marker }); } catch { } };
    if (!f || !f.netHome) return done();
    if (!this._pool) { this._netStartNewOwed = true; return; }   // attachWitnessPool runs it
    this._netStartNewOwed = false;
    const root = SW.digestOf(f.root);
    this._netQueue(() => this._netAsk('netRemove', { path: f.netHome, root }).then(() => { done(); this._landedClose(); }), (e) => { this._noticeWitness(e && e.code === 'EMACHINEID' ? 'machine' : 'refused'); sayOnce(this._said, 'start-new-net', `[auth] the sign-in witness on the home folder ${f.netHome} could not be removed (${(e && e.message) || e}) — ${marker} stays, and the next start removes it again`); }, 'start-new');
  }
  /** ONE ask of the witness worker, bounded (a pool that throws is a refusal, never a throw out of the start) */
  _netAsk(op, payload) { try { return Promise.resolve(this._pool.call(op, payload, { timeoutMs: this._netBound() })); } catch (e) { return Promise.reject(e); } }
  /** the network copy's writes and removals, ONE AT A TIME in their order (r3030: the start-new removal before the boot's sign-in write) */
  _netQueue(run, onFail, kind = 'witness') {
    const next = (this._netChain || Promise.resolve()).then(() => {
      const ending = this._netEnding();
      if (ending >= NET_ENDING_MAX) {   // r3219 (1): a WRITE is never asked past the same two stuck threads — OWED (the latest of its kind), asked at a thread's exit
        (this._netOwed || (this._netOwed = new Map())).set(kind, [run, onFail]);
        const f = this._facts;
        this._noticeWitness('waiting');
        sayOnce(this._said, 'net-write-parked', `[auth] the sign-in witness on the home folder ${f && f.netHome} is not ${kind === 'start-new' ? 'removed' : 'written or removed'} now: ${ending} earlier asks of the home folder still hold their worker threads (stuck in the kernel) — it is asked when one of them exits, or at the next start`);
        return;
      }
      if (this._waitingMaybe !== false && !(this._netOwed && this._netOwed.size)) this._closeWitnessNotices(['waiting']);   // B-dc3f (3): nothing waits now — its own end says the rest
      return run();
    }).catch(onFail);
    this._netChain = next; this._netWrites = next; return next;
  }
  /** r3219 (4): ONE exit hook a pool, whichever road it came by (at the start, handed later, or both) */
  _hookPool(pool) { if (!pool || pool === this._hookedPool || typeof pool.onWorkerEnded !== 'function') return; this._hookedPool = pool; pool.onWorkerEnded(() => this._netOnExit()); }
  /** a worker the pool ended has exited: a parked look goes on, and the writes owed past the count are asked (r3219 (1)) */
  _netOnExit() {
    this._netResume();
    if (!this._netOwed || !this._netOwed.size || this._netEnding() >= NET_ENDING_MAX) return;
    const owed = [...this._netOwed.entries()]; this._netOwed.clear();
    for (const [kind, [run, onFail]] of owed) this._netQueue(run, onFail, kind);
  }
  /** the hub's worker pool, handed by server.js once built (after Auth): the look starts then; the network copy rides it */
  attachWitnessPool(pool) {
    if (!this._witnessCfg || !pool) return;
    if (typeof pool === 'function') {   // round wefspq2j3: a FACTORY — the pool is built only for a hub whose home is a network mount (every other hub starts no worker)
      const f = this._facts;
      if (!f || !f.netHome) return;
      try { pool = pool(); } catch (e) { sayOnce(this._said, 'net-pool', `[auth] the sign-in witness's worker for the home folder ${f.netHome} could not be started (${(e && e.message) || e}) — its check holds «unchecked»`); return; }
    }
    if (!pool || typeof pool.call !== 'function') return;
    this._pool = pool;
    this._hookPool(pool);   // r3172: a stuck worker that exits lets a parked look go on — ONE hook a pool, whichever roads it came by (r3219 (4))
    if (this._netStartNewOwed) this._netStartNew();   // the start-new removal owed, first on the queue
    if (this._net && !this._net.done) this._netLook();
    else if (!this._held) this._netWitness({ atStart: true, startId: this._startId });   // the start-time write (after it, on the queue)
  }
  _netBound() { const v = Number(this._witnessCfg && this._witnessCfg.netBoundMs); return v > 0 ? v : NET_BOUND_MS; }
  _netReask() { const v = Number(this._witnessCfg && this._witnessCfg.netReaskMs); return v > 0 ? v : NET_REASK_MS; }
  _netReaskMax() { const v = Number(this._witnessCfg && this._witnessCfg.netReaskMaxMs); return v > 0 ? v : NET_REASK_MAX_MS; }
  /** r3172: how many workers the pool ended at their deadline still hold their thread (SafeFs stats().ending; a stand-in has none) */
  _netEnding() { try { const s = this._pool && typeof this._pool.stats === 'function' ? this._pool.stats() : null; return Number(s && s.ending) || 0; } catch { return 0; } }
  /** r3172: an ended worker's thread exited — a look parked past NET_ENDING_MAX goes on (one at a time, as ever) */
  _netResume() { const n = this._net; if (!n || n.done || !n.parked || n.pending || n.timer) return; n.parked = false; if (this._held) delete this._held.parked; this._netLook(); }
  _netLook() {
    const n = this._net, f = this._facts;
    if (!n || n.done || n.pending || !this._pool) return;   // ONE look at a time (r2869 (1))
    if (!n.since) n.since = Date.now();
    const ending = this._netEnding();
    if (ending >= NET_ENDING_MAX) {   // round wefspq2j3 (r3172): a look ended at its deadline may leave its worker thread stuck in the kernel (a hard
      // mount): with NET_ENDING_MAX such threads no new look starts — the hold stays «home» with its start-new act, said once; the look goes on
      // when one of them exits (attachWitnessPool: the pool's onWorkerEnded), never before
      n.parked = true;
      if (this._held && this._held.kind === 'home') this._held.parked = true;   // r3219 (2): the page says the parked state in its own words
      sayOnce(this._said, 'net-parked', `[auth] the home folder ${f.netHome} has not answered since ${new Date(n.since).toISOString()}: ${ending} looks ended at their deadline still hold their worker threads (a read stuck in the kernel) — no new look until one of them exits; to start this data folder as a new VibeSpace now, create an empty file ${path.join(this._dataDir, SW.START_NEW)} and restart`);
      return;
    }
    const bound = this._netBound();
    n.pending = true; n.looks++;
    let over = false;
    const timer = setTimeout(() => { over = true; this._netAnswer({ answered: false, why: `no answer in ${bound} ms` }); this._signInMoved(); }, bound);
    if (timer.unref) timer.unref();
    // the look starts AT ONCE, through the witness worker (src/signin-witness-worker.js netRead: this machine's copy)
    this._netAsk('netRead', { path: f.netHome, root: SW.digestOf(f.root), maxBytes: NET_MAX_BYTES })
      .then((result) => ({ result }), (error) => ({ error }))
      .then((res) => {
        clearTimeout(timer); n.pending = false;
        const a = SW.netAnswerOf(res, { root: f.root, dataDir: f.dataDir });
        if (!a.answered && over) return;   // said at the bound already; the re-ask asks again
        this._netAnswer(a); this._signInMoved();
      });
  }
  _netAnswer(a) {
    const n = this._net, f = this._facts;
    if (!n || n.done) return;
    if (!a.answered) {
      if (this._held && (this._held.kind === 'checking' || this._held.kind === 'unchecked')) {
        this._held.kind = 'home';
        this._held.why = `the home folder ${f.netHome} that keeps the sign-in witness has not answered since ${new Date(n.since || Date.now()).toISOString()} (${a.why}), so it cannot be known whether the data folder ${this._dataDir} is the one its sign-in was set in`;
        if (a.machine) this._held.machine = a.machine;   // r3351: the reason is this machine's own id, not the home — its own words
        try { console.warn(`[auth] ${heldJournal(this._file, this._held.why, !!this._clerk?.enabled, this._held)}`); } catch { }   // r3030 (f): warn, past the bound only
      } else if (this._held && this._held.kind === 'home') {   // r3351: each unanswered look says its own reason (the id read again, or the home silent)
        if (a.machine) { this._held.machine = a.machine; this._held.why = `${a.why}, so it cannot be known whether the data folder ${this._dataDir} is the one its sign-in was set in`; }
        else delete this._held.machine;
      }
      // r3172: the re-ask BACKS OFF — 30 s, doubling, to 8 min (NET_REASK_MAX_MS) — for as long as the home does not answer
      const again = () => { const wait = Math.min(this._netReaskMax(), this._netReask() * 2 ** Math.min(n.waits || 0, 20)); n.waits = (n.waits || 0) + 1; n.timer = setTimeout(() => { n.timer = null; n.reasks = (n.reasks || 0) + 1; if (n.done) return; if (n.pending) { again(); return; } this._netLook(); }, wait); if (n.timer.unref) n.timer.unref(); };
      if (!n.timer) again();
      return;
    }
    const past = !!this._held && this._held.kind !== 'checking';   // r3030 (f): said only when the look went past its bound
    n.done = true; n.answer = a; if (n.timer) { clearTimeout(n.timer); n.timer = null; }
    if (a.found) f.found = [...(f.found || []), a.found];   // MARKED net (SW.netAnswerOf): the local writer never takes it
    const v = SW.verdictOf({ auth: n.was, dataLink: f.dataLink, instance: f.instance, idUnread: f.idUnread, found: f.found, dataDir: this._dataDir });
    const netHold = this._held;   // 主开发 r3774: restored if the start's tail below throws (as the id's lift)
    this._held = null;
    if (v.hold && v.hold.idUnread && this._netEnsure) { this._idEnsure = this._netEnsure; this._netEnsure = null; }   // r3629 (musts 2, 3): held by the id now — its lift replays the boot's road
    if (v.hold) { this._hold(v.hold.why, v.hold.kind, v.hold); return; }   // the folder's own rule (r2869 (3))
    try {
      this._state = n.was === 'off' ? n.table : null;
      if (this._state) this._tokensTail();   // r3629's walk: the off table's own tail at the start (its migration), as the id's lift does
      if (past) { try { console.warn(`[auth] the home folder ${f.netHome} answered: no sign-in witness of another folder there — the instance opens as it would have`); } catch { } }
      this._afterLoad();
      this._replayEnsure();   // the boot's own password road, held until the answer (server.js asked it while this was checking) — the one replay
    } catch (e) { this._liftFailed(netHold, e); }
  }
  /** 主开发 r3774 + r4440: A LIFT WHOSE START TAIL THREW (the migration's save, the id's write, the boot's password road) — the instance is HELD
   *  again, by a hold of its OWN mark (`liftFailed`): its words say what happened and its real door (restart VibeSpace; if it comes back, the
   *  disk the data folder is on refuses writes) — never the old hold's self-lifting words (the id's helper has lifted, the home's ask is done:
   *  nothing asks again). ONE journal line says the same. A generated password that could not be saved is not kept in memory (nobody was
   *  told it): the next start makes and says a new one */
  _liftFailed(hold, e) {
    const code = String((e && (e.code || e.message)) || e).slice(0, 120);
    const lost = e && e.generatedLost ? ' — a generated password could not be saved and is not kept: the next start makes and says a new one' : '';
    this._hold(`a sign-in step could not finish after the data folder ${this._dataDir} was read again (${code})${lost}`, 'folder', { liftFailed: true, files: (hold && hold.witnesses) || [] });
  }

  /** H1: THE NETWORK HOME's COPY, kept like the others but ONLY through the pool (never on the loop): written at a start that is not
   *  held and at every set / import, removed when the sign-in is turned off; a START reads it first and never writes over or removes
   *  another folder's copy (H2); never while the home's answer is unknown. A failure is said once; the next start learns it. */
  _netWitness({ atStart = false, startId = null } = {}) {
    const f = this._facts;
    if (!f || !f.netHome || !this._pool || this._held || (this._net && !this._net.done) || !f.instance) return null;
    const set = !!(this._state && this._state.passwordHash), id = f.instance.id, home = f.netHome, root = SW.digestOf(f.root);
    const sayJ = (act, e) => sayOnce(this._said, 'net-witness', `[auth] the sign-in witness on the home folder ${home} could not be ${act} (${(e && e.message) || e}) — it is ${act} again at the next start${e && e.code === 'EWITNESSFOLDER' ? '; until that folder is mended, a data folder missing at a start is not caught by the home folder\'s copy' : ''}`);
    const witnessFailed = (act, e) => (this._noticeWitness(e && e.code === 'EMACHINEID' ? 'machine' : 'refused'), sayJ(act, e));   // r5327: this machine's own id unread — its own words
    // this start's look answered already: never read twice; the START-NEW start reads none of the home (r2926): its copy is the act's to remove
    const madeUp = atStart && this._startNewUsed, seen = madeUp ? { answered: true, found: null } : atStart && this._net && this._net.done ? this._net.answer : null;
    return this._netQueue(async () => {
      if (this._held) return;   // 主开发 r4440 (c): a write queued before a put-back asks the hold again when it RUNS — a held start writes and removes nothing
      if (atStart) {   // H2: a start reads it first, and with no password keeps another folder's copy as it is
        const a = seen || SW.netAnswerOf(await this._netAsk('netRead', { path: home, root, maxBytes: NET_MAX_BYTES }).then((result) => ({ result }), (error) => ({ error })), { root: f.root, dataDir: f.dataDir });
        if (!a.answered) return witnessFailed(set ? 'written' : 'removed', a.machine ? Object.assign(new Error(a.why), { code: 'EMACHINEID' }) : a.why);   // r5254 (1) / r5327: this machine's own id unread — its own words, never the home's (a start with a password has no hold page)
        if (!set && a.found && SW.foreignAt([a.found], startId)) return sayOnce(this._said, 'foreign', `[auth] a sign-in witness names another data folder than ${this._dataDir} (${a.found.file}) — this start keeps it as it is`);
        if (!set && !a.found) return madeUp ? undefined : this._landedClose();   // B-dc3f (3): the home READ, no copy to remove — as it should be (the start-new start's «none» is no read: the removal's own end says)
      }
      if (set) await this._netAsk('netWrite', { path: home, root, uid: f.uid, content: JSON.stringify(SW.witnessDoc({ root: f.root, dataDir: f.dataDir, id })) });
      else await this._netAsk('netRemove', { path: home, root });
      this._landedClose();   // B-dc3f (3): the home copy's write / removal LANDED — its notices close by themselves
    }, (e) => witnessFailed(set ? 'written' : 'removed', e));
  }
  /** B-dc3f (1): the opt-in declaration (VIBESPACE_SIGNIN=required, set nowhere by default) — read from the start's inputs */
  _declaredNow() { return !!(this._witnessCfg && SW.declaredOf(this._witnessCfg.env || {})); }
  /** the declaration's cell (SW.declaredCell — the ONE implementation both forms call, 主开发 r3629 must 5) over this table now */
  _declared(extra = {}) { return SW.declaredCell({ declared: this._declaredNow(), set: !!(this._state && this._state.passwordHash), sso: !!this._clerk?.enabled, ...extra }); }


  /** MAY THE PASSWORD GO → null, or why not { code, why }: the declaration's cell; and, where it is the only sign-in, never while this VibeSpace has a public address (主开发 r19339): whoever knows it would get in.
   *  The person unmaps it first: nothing is taken down behind a person's back, for a paired machine may dial in by it */
  _turnOffNo(req = null) {
    const off = this._declared().turnOff; if (off) return off;
    if (this._clerk?.enabled) return null;
    // row B-e978: without a sign-in the name this very press came by would be a stranger's, and the person shut out by it, from the door that sets a password too (where an access code is asked then, no name is)
    const byName = () => (!this.codeWithoutPassword && req && strangerIn(req.headers, this._names()) ? { code: 'signin-name', why: 'this VibeSpace was opened by a name that it answers to only while a sign-in is on: remove the password at localhost, or first write this address in Settings (agentd.publicUrl)' } : null);
    if (typeof this.published !== 'function') return byName();
    let up = null; try { up = this.published(); } catch { }
    return up === false ? byName() : up === 'owed' ? { code: 'signin-published-owed', why: 'the relay has not confirmed yet that this VibeSpace\'s public address is down (Ports says why): its password stays until it does' } : up ? { code: 'signin-published', why: 'this VibeSpace has a public address: unmap it first (Ports), then remove the password' } : { code: 'signin-published-unknown', why: 'it cannot be told whether this VibeSpace has a public address (Ports says why): try again in a few minutes; if it stays so, restart VibeSpace, or publish it once and unmap it again' };
  }
  _signInMoved() { try { if (this.onSignInMoved) this.onSignInMoved(); } catch { } this._firstMoved(); this._endOpenPages(); }
  /** a page that was open while nobody signed in here ends once a browser needs a login: a moment later, so the one who pressed has its cookie by then and comes back by itself (src/lib/ws.js) */
  _endOpenPages() { if (!this.guarded) return; const t = setTimeout(() => { if (this.guarded) this.sockets.endOpen(); }, OPEN_END_MS); if (t.unref) t.unref(); }

  // ── THE CODE OF THE FIRST OPENING (src/first-open.js): while no password and no single sign-on is there ──
  _firstMoved() { try { if (this.onFirst) this.onFirst(); } catch { } }
  _beginFirst() { if (!this._first || this._first.asks) return; const f = this._startFacts(), i = this._firstIn; this._first.begin({ seen: i.seen, id: f && f.instance, mode: i.mode, throwaway: i.throwaway }); }
  /** is a browser that opens this VibeSpace for the first time asked for a code? */
  get asksCode() { return !!this._first && this._first.asks && !this.enabled; }
  /** DOES A BROWSER NEED A LOGIN HERE — by a password, by single sign-on or by the code: what the gate, every socket and every private page ask. `enabled` keeps its own meaning: a password or single sign-on is on */
  get guarded() { return this.enabled || this.asksCode; }
  /** the code as it is shown, and the address that carries it → null while none is asked */
  firstCode() { const c = this.asksCode ? this._first.code() : null; return c ? { code: FO.codeShown(c), link: FO.codeLinkOf(c, { port: this.port, host: this._firstIn.host }), cmd: this._firstWay().cmd } : null; }
  _firstWay() { let w = null; try { w = this._firstIn.way && this._firstIn.way(); } catch { } return w || { how: 'folder', cmd: FO.FOLDER_CMD }; }
  /** what the start says of it (server.js prints it) → the text, or null */
  firstWords({ tty = false } = {}) {
    if (this.asksCode) { const code = this._first.code(); return code ? FO.startWords({ code, port: this.port, host: this._firstIn.host, tty, cmd: this._firstWay().cmd }) : null; }
    return !this.guarded && this._first && this._first.off === 'open' ? `  ${FO.ENV}=open: no password or access code is required here. Whoever reaches this port can run commands on this computer, unless a gate of your own stands in front of it\n` : null;
  }
  /** nobody signs in here and no code is asked, on a VibeSpace from before the codes: may it be told (once), and may it begin to ask? */
  get firstTold() { return !!this._first && this._first.told; }
  firstTells() { if (this._first) this._first.tells(); }
  /** …and would a code be asked here, once the password is taken away? (what the page says before it) */
  get codeWithoutPassword() { return !!this._first && this._first.asks; }
  get openFromBefore() { return !!this._first && !this.guarded && !this._held && !this._first.off; }

  _load() {
    this._held = null;
    // ONE READ, judged by the table's shared law (src/signin-table.js judgeRead — B-dc3f's shapes and words, the interface's too)
    let text = null, error = null, linkGone = false;
    try { text = fs.readFileSync(this._file, 'utf-8'); } catch (e) { error = e || Object.assign(new Error('an error'), { code: 'an error' }); }
    if (error && error.code === 'ENOENT') { try { fs.lstatSync(this._file); linkGone = true; } catch { /* nothing at the path */ } }
    const j = judgeRead({ error, text, linkGone });
    if (j.held) return this._hold(j.held);
    if (j.missing) {
      // truly missing: nothing at the path — a new instance, UNLESS the folder is not the one (B-dc3f (1)): a link to nowhere,
      // or a witness whose id this folder does not hold; a folder that moved WITH its id file is the same folder
      const f = this._startFacts();
      this._idWas = { auth: 'missing', table: null };   // r3336: what a lift of the id file judges again
      const v = f ? SW.verdictOf({ auth: 'missing', dataLink: f.dataLink, instance: f.instance, idUnread: f.idUnread, found: f.found, dataDir: this._dataDir }) : { hold: null };
      if (v.hold) return this._hold(v.hold.why, v.hold.kind, v.hold);
      if (f && f.netHome) { if (!f.startNew) return this._checkHome('missing', null); this._startNewUsed = true; }   // H1: the network home's copy is read first, off the loop — unless the person's start-new file decides
      this._state = null; return;
    }
    this._state = j.state;
    // B-dc3f (1), 主开发 r2780 (2) H2: A FOLDER THAT IS NOT THE ONE THE WITNESS SAW NEVER OPENS THE INSTANCE BY SAYING «OFF» — a file
    // that is there with no password record asks the same verdict as a missing one (another id, none, an unreadable witness ⇒ held);
    // the same folder turned off by the person through the product opens, as before (its witness was removed with the act)
    if (!this._state.passwordHash) {
      const f = this._startFacts();
      this._idWas = { auth: 'off', table: this._state };   // r3336: what a lift of the id file judges again
      const v = f ? SW.verdictOf({ auth: 'off', instance: f.instance, idUnread: f.idUnread, found: f.found, dataDir: this._dataDir }) : { hold: null };
      if (v.hold) return this._hold(v.hold.why, v.hold.kind, v.hold);   // H2: held — its own file says off, the witness names another folder
      if (f && f.netHome) { if (!f.startNew) return this._checkHome('off', this._state); this._startNewUsed = true; }   // H1: …and the network home's copy is read first (or the start-new file decides)
    }
    // THE MIGRATION (once, at the first start of this build): a plaintext token map becomes its digests — every login
    // stays valid ONCE (the cookie's token hashes to its key; an older build never stamped a use, so the migration counts as
    // one: 30 days from now, still inside its 180-day cap); the old file's bytes are overwritten (replaceShredding)
    this._tokensTail();
  }
  /** the start's tail over a loaded table: a plaintext token map becomes its digests (the table's shared law, src/signin-table.js) */
  _tokensTail() {
    const out = migrateTokens(this._state && this._state.tokens, Date.now());
    if (out) {
      this._state.tokens = out;
      try { this._save(); } catch (e) { console.warn('[auth] the login tokens could not be re-written as digests:', e.message); }
    }
  }

  /** HOLD the instance closed on a sign-in file that cannot be read (B-dc3f): said once, here, at the start */
  _hold(why, kind = 'file', verdict = null) {
    const sso = !!this._clerk?.enabled;
    this._state = sso ? { tokens: {} } : null;   // single sign-on still guards: its logins in MEMORY only (_save writes nothing while held)
    const files = verdict && Array.isArray(verdict.files) ? verdict.files : [];   // B-dc3f (1): every witness file there (both places)
    this._held = { why, kind, ...(kind !== 'file' ? { dir: this._dataDir, ...(files.length ? { witness: files.join(', '), witnesses: files } : {}), ...(verdict && verdict.unread ? { unread: true } : {}) } : {}) };
    if (verdict && verdict.home) this._held.home = verdict.home;   // H1: the network home the look reads
    if (verdict && verdict.idUnread) { this._held.idUnread = true; this._held.idFile = verdict.idFile; }   // r3336: the id file unread — its own words
    if (verdict && verdict.liftFailed) this._held.liftFailed = true;   // 主开发 r4440: a hold put back after a failed start tail — its own words, its real door
    if (verdict && verdict.net) this._held.net = true;   // r3030 (d): an unreadable NETWORK copy — its act names the start-new file
    if (kind === 'checking') return;   // r3030 (f): an open instance's look is said only past its bound (warn), never as a held error at every start
    try { console.error(`[auth] ${heldJournal(this._file, why, sso, this._held)}`); } catch { }   // the table's shared words (src/signin-table.js): a folder / link / declared hold says its own act
  }

  /** the held state (B-dc3f), or null: { why } */
  get held() { return this._held; }
  /** held and nothing else guards (no single sign-on): every page, API, door and upgrade is refused — but the sign-in page */
  get shut() { return !!this._held && !this._clerk?.enabled; }
  /** does the held state refuse this upgrade path? every one but a paired machine's dial-in (its own dial token) */
  upgradeHeld(pathname) { return this.shut && !OWN_RULE_UPGRADES.has(pathname); }
  /** THE BOOT'S SIGN-IN LINE (server.js prints it): true in every state — while held it says HELD by name, never «a password is
   *  set» (主开发 r1195 4: `passwordEnabled` answers «on» while held, for the gate) → the line, or null with no password */
  bootLine() {
    if (this._held && this._held.kind === 'checking') return null;   // r3030 (f): the look of an open instance says nothing unless it goes past its bound
    if (this._held) {
      const cause = heldCause(this._held);   // B-dc3f (1): the hold's own cause (src/signin-table.js) — the file's, as before, for a file that cannot be read
      return this._clerk?.enabled ? `  Password auth: HELD — ${cause} (said above): single sign-on still guards, the password sign-in is refused` : `  Password auth: HELD — ${cause} (said above): every page and API is refused but the sign-in page`;
    }
    return this.passwordEnabled ? '  Password auth: ENABLED' : null;
  }
  /** the upgrade dispatcher's refusal while shut: 503 by name, nothing proxied */
  refuseHeldUpgrade(socket) { try { socket.write(HELD_UPGRADE); } catch { } try { socket.destroy(); } catch { } }

  _save() {
    if (!this._state || this._held) return;   // NOTHING is written over a held file
    if (this._state.tokens) this._state.tokensHashed = 1;   // a reader's note: the keys are sha256 digests
    replaceShredding(this._file, JSON.stringify(this._state));   // 0600, atomic; the replaced bytes overwritten
  }

  /** The login a cookie token names → its record, or null. Looked up by its DIGEST (the map key): the token itself never
   *  meets a comparison — the only compare is the map's, over sha256 digests of what the caller sent, which leaks no prefix
   *  of any stored login (no early exit over a secret: the constant-time property the plaintext keys never had). */
  _login(token) {
    if (!token || !this._state || !this._state.tokens) return null;
    const d = tokenDigest(token);
    return Object.prototype.hasOwnProperty.call(this._state.tokens, d) ? this._state.tokens[d] : null;
  }
  /** alive = inside the cap (180 days from the sign-in) AND the slide (30 days from the last use) */
  static loginAlive(rec, now = Date.now()) { return loginAlive(rec, now); }   // the table's shared law (src/signin-table.js)
  /** The cookie's Max-Age for a login: the slide, never past the cap. */
  static cookieMaxAge(rec, now = Date.now()) { return cookieMaxAge(rec, now); }

  /** A configured password specifically (Clerk SSO alone also enables auth). */
  get passwordEnabled() { return !!this._held || !!(this._state && this._state.passwordHash); }   // held: «on» — a held file never reads as «off»

  get enabled() { return this.passwordEnabled || !!this._clerk?.enabled; }
  /** is it not known yet whether a sign-in is on (a start that still asks; closed until then, and «on» to everybody else) */
  get signInUnread() { return this.shut; }

  /** SSO (Clerk) specifically — login is handled by the IdP; a local password
   *  is redundant and is skipped in onboarding / ignored on config import. */
  get ssoEnabled() { return !!this._clerk?.enabled; }

  _hash(password, salt) {
    return hashSync(password, salt);   // the table's shared law: scrypt, 32 bytes (src/signin-table.js)
  }

  /**
   * Set (or replace) the password. Existing login tokens stay valid (in-app
   * changes go through the /api/auth/set-password route, which revokes them).
   * userSet marks a password configured from INSIDE the app — boot-time env
   * resolution never overrides a user-set state (incl. user-removed).
   */
  setPassword(password, { userSet = false } = {}) {
    if (this._held) throw heldError(this._held);
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = this._hash(password, salt);
    this._state = { passwordHash, salt, userSet: userSet || this._state?.userSet || false, tokens: this._state?.tokens || {} };
    this._save();
    this._first?.drop();   // a password is there: the code of the first opening opens nothing any more
    this._syncWitness();   // B-dc3f (1): the witness, after the sign-in file is on disk
    this._netWitness();   // H1: the network home's copy, off the loop
    this._signInMoved();
  }

  /** Disable auth entirely (user choice — env won't re-enable on next boot). Where a browser is asked for a code at its first opening, that code is asked from now on: a new one, and every login but the remover's ends (`keepSocketsOf`: its page) */
  removePassword({ keepSocketsOf = null } = {}) {
    if (this._held) throw heldError(this._held);
    const off = this._turnOffNo(); if (off) throw Object.assign(new Error(off.why), { code: off.code });
    this._state = { userSet: true, tokens: {} };
    this._save();
    // B-2c22 U1 (L2 / L4): under single sign-on the sign-in stays ON and every login was just wiped — their sockets end; sign-in turned
    // OFF ends nothing (everyone is admitted now: a close would only drop every page for nothing) — they are no login's any more
    if (this.guarded) this.sockets.revokeAll(keepSocketsOf ? tokenDigest(keepSocketsOf) : null); else this.sockets.forgetAll();
    this._syncWitness();   // B-dc3f (1): the sign-in turned off — the witness removed
    this._netWitness();   // H1: the network home's copy, off the loop
    this._signInMoved();
  }

  /** Revoke every login token except (optionally) one — in-app password change kicks all other devices; a vault LOCK
   *  revokes them all (lane vault-e2e-password-fix-r2 — the hub's wiring). → how many logins ended. */
  revokeAllTokens(exceptToken = null, { keepSocketsOf = null } = {}) {
    if (!this._state || this.shut) return 0;   // held under single sign-on: its in-memory logins are revoked (a vault lock still signs everyone out)
    const d = exceptToken ? tokenDigest(exceptToken) : null;
    const keep = d && this._state.tokens ? this._state.tokens[d] : null;
    const n = Object.keys(this._state.tokens || {}).length - (keep ? 1 : 0);
    this._state.tokens = keep ? { [d]: keep } : {};
    this._save();
    // B-2c22 U1 (L2): every login that ended takes its live sockets with it, on every road — but the excepted login's, or the one
    // `keepSocketsOf` names (a changed word: the changer's own page, re-keyed to its fresh login by the caller in this same turn, L3)
    this.sockets.revokeAll(d || (keepSocketsOf ? tokenDigest(keepSocketsOf) : null));
    return n;
  }

  /** Export the password record for config transfer (hash + salt, never tokens). */
  exportPasswordRecord() {
    if (this._held || !this.passwordEnabled) return null;
    return { passwordHash: this._state.passwordHash, salt: this._state.salt };
  }

  /** Import a password record (config transfer). Revokes all tokens — caller should issue a fresh one. */
  importPasswordRecord(rec) {
    if (this._held) throw heldError(this._held);
    if (!rec?.passwordHash || !rec?.salt) throw new Error('invalid password record');
    this._state = { passwordHash: String(rec.passwordHash), salt: String(rec.salt), userSet: true, tokens: {} };
    this._save();
    this._first?.drop();
    this.sockets.revokeAll();   // B-2c22 U1 (L2): an imported sign-in ends every login — and every login's live sockets
    this._syncWitness();   // B-dc3f (1): an imported record is THIS folder's sign-in now (its own id — the export never carries one)
    this._netWitness();   // H1: the network home's copy, off the loop
    this._signInMoved();
  }

  /**
   * Boot-time resolution:
   * - user-set state (configured in-app, incl. explicit removal) → ALWAYS kept;
   *   env vars never override it.
   * - VIBESPACE_PASSWORD env → (re)set if it doesn't match the stored hash.
   * - else stored auth.json → keep.
   * - else if generateIfMissing (container first boot) → random password,
   *   returned so the caller can print it prominently.
   * Returns { generated?: string } — the plaintext ONLY when freshly generated.
   */
  ensurePassword(opts = {}) {
    if (this._net && !this._net.done) { this._netEnsure = opts; return {}; }   // H1: the boot's password road waits for the home's answer
    if (this._held && this._held.idUnread) { this._idEnsure = opts; return {}; }   // r3336: …and for the id file's read, replayed at its lift
    const r = this._ensurePassword(opts);
    // B-dc3f (1): THE DECLARATION (opt-in, set nowhere by default) — required, and no password and no single sign-on ⇒ held
    const d = this._declared(); if (!this._held && d.hold) this._hold(d.hold.why, d.hold.kind);   // the declaration's cell (SW.declaredCell)
    return r;
  }
  _ensurePassword({ generateIfMissing = false } = {}) {
    if (this._held) return {};   // held: neither the env nor a generated password is written over the file
    // B-dc3f (1), 主开发 r2152 (d): the sign-in turned OFF from the page earlier stays off — but NOT under the declaration
    // (VIBESPACE_SIGNIN=required) with no password: there the env password (or a generated one) applies, so the held words'
    // act («set VIBESPACE_PASSWORD and restart») leaves the hold; the page's «off» gives way, and the env password is the env's
    const envPw = process.env.VIBESPACE_PASSWORD;
    const d = this._declared({ userSet: !!this._state?.userSet, offered: !!(envPw || generateIfMissing) });   // the declaration's cell (SW.declaredCell)
    if (d.keepOff) return {};
    if (d.clearUserSet) this._state.userSet = false;
    if (envPw) {
      if (!this.passwordEnabled || this._hash(envPw, this._state.salt) !== this._state.passwordHash) {
        this.setPassword(envPw);
      }
      return {};
    }
    if (this.passwordEnabled) return {};
    if (generateIfMissing) {
      const pw = crypto.randomBytes(9).toString('base64url'); // 12 chars, url-safe
      try { this.setPassword(pw); } catch (e) { throw Object.assign(e || new Error('the password could not be set'), { generatedLost: true }); }   // r3774: a lift holds on it; a boot fails
      return { generated: pw };
    }
    return {};
  }

  verifyPassword(password) {
    if (this._held || !this.passwordEnabled) return false;
    return hashMatches(this._hash(password, this._state.salt), this._state.passwordHash);   // constant time (src/signin-table.js)
  }

  issueToken(ua = '') {
    if (this.shut) throw heldError(this._held);   // held under single sign-on: the login lives in memory only (_save writes nothing)
    const token = crypto.randomBytes(24).toString('hex');
    const now = Date.now();
    // Clerk-only instances may have no auth.json yet — tokens still persist
    this._state = this._state || { tokens: {} };
    this._state.tokens = this._state.tokens || {};
    this._state.tokens = addLogin(this._state.tokens, tokenDigest(token), ua, now);   // the DIGEST — never the token; the dead evicted, the total capped (src/signin-table.js)
    this._save();
    return token;
  }

  /** A use of a login: alive ⇒ it SLIDES (in memory now; on disk at most once an hour) → true. */
  checkToken(token) {
    if (this.shut) return false;   // held, nothing else guarding: no login is valid (under single sign-on: its in-memory logins)
    if (!this.guarded) return true;
    const rec = this._login(token);
    const now = Date.now();
    if (!Auth.loginAlive(rec, now)) return false;
    const was = Number(rec.usedAt || rec.createdAt) || 0;
    rec.usedAt = now;
    if (now - was >= TOKEN_SLIDE_SAVE_MS) { (this._slid || (this._slid = new Set())).add(tokenDigest(token)); try { this._save(); } catch { /* the in-memory slide holds; the next use saves */ } }
    return true;
  }

  /** The cookie follows the slide: a use that moved `usedAt` on disk re-sets the cookie's Max-Age (30 days, never past
   *  the cap) — a login used every day never expires in the browser before the cap. */
  _slideCookie(req, res, token) {
    const rec = this._login(token), d = token ? tokenDigest(token) : null;
    if (!rec || !this._slid || !this._slid.delete(d) || !res || typeof res.append !== 'function') return;
    res.append('Set-Cookie', this.loginLine(token, req, Auth.cookieMaxAge(rec)));
  }

  revokeToken(token) {
    if (this.shut) return;
    const d = token ? tokenDigest(token) : null;
    if (d && this._state?.tokens?.[d]) { delete this._state.tokens[d]; this._save(); }
    if (d) this.sockets.revokeOne(d);   // B-2c22 U1 (L2): a sign-out ends that login's live sockets on every road (the other tabs of it too)
  }

  // ── Rate limiting ──
  _rateCheck(ip) { return rateCheck(this._attempts, ip, Date.now()); }   // the table's shared law: 5 fails lock an address a minute
  _rateFail(ip) { rateFail(this._attempts, ip, Date.now()); }
  _rateOk(ip) { this._attempts.delete(ip); }

  // ── HTTP integration ──

  /** lane device-act-audit: WHO a cookie request is, for an audit line — 12 hex of the sign-in cookie's sha256 (never the
   *  cookie itself; one sign-in = one handle), or null without one. The ONE cookie reader stays this file (test-auth). */
  static signInHandle(req) { const t = Auth.cookieToken(req); return t ? tokenDigest(t).slice(0, 12) : null; }   // int317: the ONE hash door — the first 12 hex of auth.json's key for this login (no secret)

  /** the sign-in behind such a handle, for whoever writes down who acted (src/server/who-acts.js) → { ua } | null: there is none | undefined: this hub does not hold the table (the interface does) */
  loginOf(handle) {
    const all = this._state && this._state.tokens; if (!all) return undefined;
    const k = /^[0-9a-f]{12}$/.test(String(handle)) ? Object.keys(all).find((d) => d.startsWith(handle)) : null, rec = k ? all[k] : null;
    return rec && Auth.loginAlive(rec) ? { ua: String(rec.ua || '') } : null;
  }

  /** THE LOGIN OF THIS HEAD: a browser may carry those of other VibeSpaces on the same host name beside it (src/signin-table.js cookieNameOf), and the one that is alive in THIS table is meant → its token, or null */
  cookieToken(req) { const hit = this._loginsIn(req).find((x) => this._isLive(x.token)); if (hit) CHOSEN.set(req, hit.token); return hit ? hit.token : Auth.cookieToken(req); }
  _loginsIn(req) { return cookieLoginsOf(req.headers.cookie, this.cookieName); }
  _isLive(token) { return Auth.loginAlive(this._login(token)); }
  /** …as whoever judged this head found it (a route behind the gate has no table at hand). Nobody found one: what stands under the name that every version knows, never another VibeSpace's own */
  static cookieToken(req) { return CHOSEN.get(req) || (cookieLoginsOf(req.headers.cookie).find((x) => x.name === TOKEN_COOKIE) || { token: null }).token; }   // the table's shared reader (src/signin-table.js)
  /** the name of its own that this VibeSpace may keep a login under (`nameFor`: where it does) */
  get cookieName() { const f = this._facts; return this._first && this._first.first && f && f.instance ? cookieNameOf(f.instance.id) : TOKEN_COOKIE; }
  /** a login's cookie line (the slide's 30 days: each use re-sets it) · Secure only behind an https INGRESS (no http door to that host): the hub's own https (src/server/tls.js) shares ONE port and host with http, and a Secure cookie set over it would lock the http origin out */
  loginLine(token, req, maxAgeS = Math.floor(TOKEN_IDLE_MS / 1000), name = this.nameFor(req)) { return loginCookie(token, maxAgeS, req.headers, name); }
  /** …under which name, in this browser: asked before a press ends the login it came with */
  nameFor(req) { return nameFor(req.headers.cookie, this.cookieName, (t) => this._isLive(t)); }

  /** THE SAME-ORIGIN RULE for this request (src/write-origin.js): a write or a WebSocket handshake that rides the
   *  cookie must come from this instance's own page — its own origin as the reverse proxies forward it */
  originVerdict(req) {
    return crossSiteVerdict({ method: req.method, headers: req.headers || {} }, ownOriginOf(req.headers, { encrypted: !!(req.socket && req.socket.encrypted) }));
  }

  /** ONE log line per refusal — at most 5 a minute, the rest counted (a hostile page can repeat itself) */
  _logCrossSite(req, v) {
    const now = Date.now(), w = this._xsLog || (this._xsLog = { at: 0, n: 0, muted: 0 });
    if (now - w.at > 60e3) { if (w.muted) console.warn(`[auth] ${w.muted} more cross-site refusals in the last minute (not logged one by one)`); w.at = now; w.n = 0; w.muted = 0; }
    if (++w.n > 5) { w.muted++; return; }
    const route = String(req.path || req.url || '').split('?')[0].split('/').slice(0, 4).join('/') || '/'; // first 3 segments — paths can carry user data
    console.warn(`[auth] refused a cross-site ${req.headers && req.headers.upgrade ? 'WebSocket' : String(req.method)} ${route} — ${v.why}, origin ${JSON.stringify(String(v.origin || '-').slice(0, 120))} (own ${v.own || '-'})`);
  }

  /** B-2c22 U1 (主开发 r9862 L1): a page road's RAW upgrade socket, kept under the login ITS OWN COOKIE names — called by the upgrade
   *  dispatcher (server.js) and by path-mounts' private judge, in the same turn as the road's judge: no second read of the login (a
   *  socket that judge refuses is destroyed by it, and its close drops it here). THE KEEP GOES BY WHAT ADMITTED THE SOCKET (主开发
   *  r10036 (e)): every road that calls it admits by the cookie alone, so a cookie-admitted head is kept even when it also carries a
   *  bearer's line. Never kept (L5): sign-in off, a head with no sign-in cookie (a bearer-only viewer, a device's dial). → kept or not */
  holdSocket(req, socket) {
    if (this.shut || !req || !socket) return false;
    if (!this.guarded) { if (!req.headers || !req.headers.authorization) this.sockets.keepOpen(socket); return false; }   // nobody signs in: no login's — ended once a browser needs one here (_signInMoved)
    const t = this.cookieToken(req);
    return t ? this.sockets.keep(socket, tokenDigest(t)) : false;
  }

  /** the names this VibeSpace has while nobody signs in to it (src/own-names.js) */
  _names() { let o = null; try { o = this.ownNames && this.ownNames(); } catch { } return { machine: os.hostname(), port: this.port, ...(o || {}) }; }
  /** a page opened over https proves the name it was opened by (src/own-names.js provenBy): kept (src/server/instance-url.js nameProven), so it passes from this request on. Asked at the app's own page
   *  alone, spelled as a browser spells it: a proxy in front may leave a webhook's path open to everybody, and reads `//hook/x` or `/%68ook/x` as that path, which here is none. While a sign-in is on only a signed-in
   *  opening is asked: anybody may knock there by any name. → true: it passes now · false: another name stands (one at a time) · undefined: nothing was proven, or it is not taken now */
  _noteProven(req, signedIn = false) {
    if (typeof this.nameProven !== 'function' || req.method !== 'GET' || req.headers['sec-fetch-mode'] !== 'navigate') return undefined;
    if (req.path !== '/' && req.path !== '/index.html') return undefined;
    try {
      const n = provenBy({ method: req.method, headers: req.headers }, this._names()), took = n ? this.nameProven(n, { signedIn }) : null;
      return took == null ? undefined : !!took;
    } catch { return undefined; }
  }
  /** a request under a stranger's name, said at most five times a minute: never the name itself, which is a stranger's text or a person's own address */
  _logStranger(req, s) {
    const now = Date.now(), w = this._snLog || (this._snLog = { at: 0, n: 0 });
    if (now - w.at > 60e3) { w.at = now; w.n = 0; }
    if (++w.n > 5) return;
    console.warn(`[auth] refused a ${req.headers && req.headers.upgrade ? 'WebSocket' : String(req.method)}: it asked for this VibeSpace by a name a website could use (${s.from}), and no sign-in is on. Turn a sign-in on, or set VIBESPACE_PUBLIC_URL to the address you open it by`);
  }

  /** while nobody signs in here: null, or the name this request came by that may be a website's own ({ from, name }) — said in the journal, and refused by whoever asks */
  strangerName(req) { if (this.guarded) return null; const s = strangerIn(req && req.headers, this._names()); if (s) this._logStranger(req, s); return s; }

  /** such a request answered: the page or the words that say why (src/stranger-page.js); the sign-in page, which there is none of now, leads to the front page: that one proves the name, or says why */
  _answerStranger(req, res, s, path = null) { if (req.method === 'GET' && path === '/login') return res.redirect('/'); const a = strangerAnswer({ method: req.method, headers: req.headers, stranger: s, port: this.port, path, secure: !!(req.socket && req.socket.encrypted) }); res.writeHead(a.status, a.headers); res.end(a.body); }
  /** a private page's own door that requestAuthed refused (src/server/path-mounts.js): true = it was for the name, and it is answered so; false: its own words */
  refuseStranger(req, res) { const s = this.guarded ? null : strangerIn(req && req.headers, this._names()); if (s) this._answerStranger(req, res, s); return !!s; }

  /** true when this request carries a valid token (or auth is disabled) — and, a write or a WebSocket handshake, came
   *  from this instance's own page: every caller (the upgrade dispatcher's /ws and /proxy/, the desktop and browser
   *  streams, private /svc mounts, private /p pages) inherits the same-origin rule */
  requestAuthed(req) {
    if (this.shut) return false;   // held, nothing else guarding: every upgrade and private page that asks is refused
    const v = this.originVerdict(req);
    if (!v.ok) { this._logCrossSite(req, v); return false; }
    if (!this.guarded) return !this.strangerName(req);   // every socket, /proxy/ and private page of an instance nobody signs in to
    return this.checkToken(this.cookieToken(req));
  }

  /** Express middleware guarding everything except the login flow — server.js mounts it BEFORE every router */
  middleware() {
    return (req, res, next) => {
      const p = req.path;
      if (this._held) {   // HELD (B-dc3f): before every door and route — each path judged as the router matches it (routeKey)
        // nothing else guards: nothing is open — but THE SIGN-IN PAGE answers as a page (200, the held words: a health check asks it)
        if (this.shut) return refuseHeld(this._held, req, res, { page: (req.method === 'GET' || req.method === 'HEAD') && routeKey(p) === '/login' });
        if (LOCAL_ROAD.has(routeKey(p))) return refuseHeld(this._held, req, res, { sso: true });   // single sign-on still guards: the local password road stays refused
      }
      // ── A PATH WITH A DOT SEGMENT IS NEVER A DOOR (lane lg-remote-hardening, B-7f0b r1317): the public files' handler runs
      // after this gate and resolves one away — /dav/../index.html, its escaped spellings, rode a door's prefix past the sign-in
      // check to the app's own files. A browser never sends one; refused by name before anything (src/path-dot-segment.js).
      // Judged on the WHOLE request line on purpose (originalUrl): a copy of this gate under a mounted router keeps judging what
      // the files' handler and the routes will read, never a path cut at its mount point ──
      if (PD.dotSegment(req.originalUrl || req.url)) { const r = PD.refusal(); return res.status(r.status).json(r.body); }
      const guarded = this.guarded, other = !guarded && this._noteProven(req) === false;   // over https too, but another name stands: the page says so
      // THE DOOR CLASS (src/door.js — the lines that stood here, lifted verbatim): a door, a cross-site refusal, the open
      // instance, the login flow — or a page, which the owner's cookie decides below
      const d = doorClassOf({ method: req.method, path: req.path, headers: req.headers, encrypted: !!(req.socket && req.socket.encrypted) }, { enabled: guarded, names: guarded ? null : this._names() });
      if (d.kind === 'refused') { this._logCrossSite(req, d.verdict); return res.status(403).json({ error: 'cross-site', origin: d.verdict.origin, own: d.verdict.own }); }
      if (d.kind === 'stranger') { this._logStranger(req, d.stranger); return this._answerStranger(req, res, other ? { ...d.stranger, other } : d.stranger, req.path); }
      if (PASSES.has(d.kind)) return next();   // a door, the open instance, the login flow
      if (d.kind !== 'page') { console.warn(`[auth] refused a request of a door class nobody named («${String(d.kind).slice(0, 40)}») — the gate fails closed`); return res.status(500).json({ error: 'unclassed', kind: String(d.kind).slice(0, 40) }); }
      { const tok = this.cookieToken(req); if (this.checkToken(tok)) { this._noteProven(req, true); this._slideCookie(req, res, tok); return next(); } }
      // Browsers navigating to pages get the login form; API calls get 401
      const wantsHtml = req.method === 'GET' && (req.headers.accept || '').includes('text/html');
      if (wantsHtml) return res.redirect('/login');
      res.status(401).json({ error: 'unauthorized' });
    };
  }

  /** Issue a login token + set the cookie (shared by password + Clerk login). */
  _grantSession(req, res, name = this.nameFor(req)) {
    const token = this.issueToken(req.headers['user-agent']);
    res.setHeader('Set-Cookie', this.loginLine(token, req, undefined, name));
    return token;
  }

  /** Register /login + /api/login + /api/clerk-login + /api/logout on the app */
  registerRoutes(app) {
    // THE PAGE THAT ASKS FOR THE CODE (src/first-open.js): at its own address, which the start prints with the code behind the «#», and at the sign-in page's, where the gate sends every browser without a login
    const askCode = (req, res) => {
      this._first.code();   // it is there before the page names the command that shows it
      const nonce = crypto.randomBytes(16).toString('base64');
      res.set(appCsp.HEADER, appCsp.loginPolicy({ nonce, clerkHost: '' }));
      res.set(...appCsp.FRAMED_HERE);
      res.set('Cache-Control', 'no-store'); res.set('Referrer-Policy', 'no-referrer');
      res.type('html').send(codePageHtml({ nonce, lang: landingLang(req.headers['accept-language']), ...this._firstWay() }));
    };
    app.get('/code', (req, res) => (this.asksCode && !this.requestAuthed(req) ? askCode(req, res) : res.redirect('/#')));   // «#»: a code left in the address goes with the move, whoever followed a used one
    app.get('/login', (req, res) => {
      if (!this.guarded || this.requestAuthed(req)) return res.redirect('/');
      if (this.asksCode) return askCode(req, res);
      // lane app-page-csp: the sign-in page reports too — its one inline script carries this response's nonce
      const nonce = crypto.randomBytes(16).toString('base64');
      res.set(appCsp.HEADER, appCsp.loginPolicy({ nonce, clerkHost: this._clerk?.enabled ? this._clerk.frontendApi : '' }));
      res.set(...appCsp.FRAMED_HERE);   // B-9d93 (主开发 r11764 F2): the page a password is typed into is framed by nobody else
      res.type('html').send(loginHtml({ clerk: this._clerk, passwordEnabled: this._held ? false : this.passwordEnabled, held: this._held, nonce, lang: landingLang(req.headers['accept-language']) }));   // held under single sign-on: SSO only, the held words
    });

    // Clerk SSO exchange: the login page verified the user on Clerk's hosted
    // UI and posts the session JWT here. Verify signature/exp/iss vs Clerk's
    // JWKS, gate on the email allowlist, then issue OUR cookie token — from
    // here on the session is indistinguishable from a password login.
    app.post('/api/clerk-login', express_json_lite, async (req, res) => {
      if (!this._clerk?.enabled) return res.status(404).json({ error: 'SSO not configured' });
      const ip = req.socket.remoteAddress || '?';
      if (!this._rateCheck(ip)) return res.status(429).json({ error: 'Too many attempts — wait a minute', code: 'too-many' });
      try {
        const { email } = await this._clerk.verifyToken(String(req.body?.token || ''));
        if (!email) {
          return res.status(403).json({ error: 'Token has no email claim — add {"email": "{{user.primary_email_address}}"} to the Clerk session token custom claims (or a "vibespace" JWT template)' });
        }
        if (!this._clerk.emailAllowed(email)) {
          this._rateFail(ip);
          return res.status(403).json({ error: `${email} is not allowed on this instance` });
        }
        this._rateOk(ip);
        this._grantSession(req, res);
        res.json({ success: true, email });
      } catch (e) {
        this._rateFail(ip);
        res.status(401).json({ error: `SSO verification failed: ${e.message}` });
      }
    });

    app.post('/api/first-open', express_json_lite, (req, res) => {
      if (!this.asksCode) return this.enabled ? res.status(409).json({ error: 'No code is asked here any more', code: 'first-over' }) : res.json({ success: true });
      const ip = req.socket.remoteAddress || '?';
      if (!this._rateCheck(ip)) return res.status(429).json({ error: 'Too many attempts — wait a minute', code: 'too-many' });
      if (!this._first.takes(req.body?.code)) { this._rateFail(ip); return res.status(401).json({ error: 'Wrong code', code: 'first-wrong' }); }
      this._rateOk(ip);
      this._grantSession(req, res);
      res.json({ success: true });
    });
    // for a browser that is in (the gate asks its login; the route asks it again): the code another browser will be asked for
    const inHere = (req, res, next) => (this.requestAuthed(req) ? next() : res.status(401).json({ error: 'unauthorized' }));
    app.get('/api/auth/first-code', inHere, (req, res) => { res.set('Cache-Control', 'no-store'); let at = []; try { at = (this.openAt && this.openAt(req)) || []; } catch { } res.json({ asked: this.asksCode, mayAsk: this.openFromBefore, at, ...(this.firstCode() || {}) }); });   // `at`: the addresses that another computer opens (src/open-address.js openAddresses)
    // EVERY OTHER BROWSER OUT: their logins end with their live pages, and where a code is asked it is another one from now on
    // answered once the code's record is on disk, or is not: then what was said of the code holds until the next start alone, and the answer says so (`notKept`)
    const said = (res, a) => { Promise.resolve(this._first ? this._first.kept() : true).then((kept) => res.json({ success: true, ...a, ...(this.firstCode() || {}), ...(kept ? {} : { notKept: true }) })); };
    app.post('/api/auth/end-others', express_json_lite, inHere, (req, res) => {
      if (!this.guarded) return res.status(409).json({ error: 'nobody signs in here: there is no login to end', code: 'no-login' });
      const ended = this.revokeAllTokens(this.cookieToken(req));
      if (this.asksCode) this._first.renew();
      said(res, { ended });
    });
    // A VIBESPACE FROM BEFORE THE CODES begins to ask for one, by the person's press: this browser stays in
    app.post('/api/auth/ask-code', express_json_lite, inHere, (req, res) => {
      if (!this.asksCode) {
        if (!this.openFromBefore) return res.status(409).json({ error: 'no code can be asked here', code: 'first-off' });
        this._first.begins(); this._signInMoved();
        this._grantSession(req, res);
      }
      said(res, {});
    });

    app.post('/api/login', express_json_lite, (req, res) => {
      if (this.asksCode) return res.status(401).json({ error: 'A code is asked here, no password', code: 'first-wrong' });
      if (!this.enabled) return res.json({ success: true });
      const ip = req.socket.remoteAddress || '?';
      if (!this._rateCheck(ip)) return res.status(429).json({ error: 'Too many attempts — wait a minute', code: 'too-many' });
      const pw = String(req.body?.password ?? '');
      if (!this.verifyPassword(pw)) {
        this._rateFail(ip);
        return res.status(401).json({ error: 'Wrong password', code: 'wrong-password' });
      }
      this._rateOk(ip);
      this._grantSession(req, res);
      res.json({ success: true });
    });

    app.post('/api/logout', (req, res) => {
      const mine = this._loginsIn(req).filter((x) => this._login(x.token));   // (another VibeSpace's login in this browser is not this one's to end)
      for (const x of mine) this.revokeToken(x.token);
      res.setHeader('Set-Cookie', clearLines(this.cookieName, mine));
      res.json({ success: true });
    });

    // In-app password management. A configured password must be presented
    // again (defense against an unlocked screen); an SSO-only instance needs a
    // signed-in request (the route's own check — see below). When auth is
    // disabled, setting a password is open — that's how a local instance opts
    // INTO auth.
    // Changing/setting revokes every other device's token (that's usually the
    // point); the caller gets a fresh token so they stay logged in.
    app.post('/api/auth/set-password', express_json_lite, (req, res) => {
      // WHO MAY SET A PASSWORD is judged HERE too, by the instance's state — server.js registered these routes BEFORE
      // the cookie gate until .274 (lane owner-write-origin: on a Clerk-only instance an anonymous POST set a password,
      // revoked every token and handed the caller a session); the route never leans on a mount order again:
      //   a password configured ⇒ the current password (below) · SSO and no password ⇒ a signed-in request only ·
      //   neither ⇒ open — that is how a local instance opts INTO auth (first-run onboarding)
      //   a code asked at a first opening (src/first-open.js) ⇒ a browser that is in, only
      if (this.guarded && !this.passwordEnabled && !this.requestAuthed(req)) return res.status(401).json({ error: 'unauthorized' });
      const ip = req.socket.remoteAddress || '?';
      if (!this._rateCheck(ip)) return res.status(429).json({ error: 'Too many attempts — wait a minute', code: 'too-many' });
      const { current, newPassword, remove } = req.body || {};
      // Gate on the PASSWORD being set (not this.enabled): a Clerk-only
      // instance has no current password — its cookie-authed user may set one.
      if (this.passwordEnabled) {
        if (!this.verifyPassword(String(current ?? ''))) {
          this._rateFail(ip);
          return res.status(401).json({ error: 'Current password is wrong' });
        }
        this._rateOk(ip);
      }
      if (remove) {
        if (!this.passwordEnabled) return res.json({ success: true, enabled: this.enabled });
        const off = this._turnOffNo(req); if (off) return res.status(409).json({ error: off.code, why: off.why });   // B-dc3f (1): the declaration's cell; r19339: a public address
        const was = this.cookieToken(req), name = this.nameFor(req), mine = this._loginsIn(req).filter((x) => this._login(x.token));
        this.removePassword({ keepSocketsOf: this._first && this._first.asks ? was : null });
        if (this.asksCode) { const token = this._grantSession(req, res, name); if (was) this.sockets.rebind(tokenDigest(was), tokenDigest(token)); return res.json({ success: true, enabled: false, asksCode: true }); }   // a code is asked from now on: the one who took the password away stays in
        res.setHeader('Set-Cookie', clearLines(this.cookieName, mine));
        return res.json({ success: true, enabled: this.enabled }); // Clerk may keep auth on
      }
      const pw = String(newPassword ?? '');
      if (pw.length < 4) return res.status(400).json({ error: 'Password must be at least 4 characters' });
      const name = this.nameFor(req);
      this.setPassword(pw, { userSet: true });
      // B-2c22 U1 (L3): every other login ends with its sockets; THE CHANGER's OWN PAGE STAYS — its sockets (every tab of this browser: one
      // cookie jar) are spared by the revoke and re-keyed to its fresh login in this same turn, so a later sign-out of that login ends them
      const was = this.cookieToken(req);
      let token = null;
      try {
        this.revokeAllTokens(null, { keepSocketsOf: was });
        token = this.issueToken(req.headers['user-agent']);
      } finally {   // 主开发 r10036 (f): the move happens whatever threw — moved to the fresh login, or (none made) ended with the old one
        if (was) { if (token) this.sockets.rebind(tokenDigest(was), tokenDigest(token)); else this.sockets.revokeOne(tokenDigest(was)); }
      }
      res.setHeader('Set-Cookie', this.loginLine(token, req, undefined, name));
      res.json({ success: true, enabled: true });
    });
  }
}

// Minimal body parser for the login route only (registered before express.json)
function express_json_lite(req, res, next) {
  if (req.body !== undefined) return next();
  let data = '';
  req.on('data', (c) => { data += c; if (data.length > 4096) req.destroy(); });
  req.on('end', () => {
    try { req.body = JSON.parse(data || '{}'); } catch { req.body = {}; }
    next();
  });
}

module.exports = { Auth, TOKEN_COOKIE, TOKEN_TTL_MS, TOKEN_IDLE_MS, TOKEN_SLIDE_SAVE_MS, tokenDigest };
