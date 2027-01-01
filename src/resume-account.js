'use strict';
/**
 * RESUME ACCOUNT — PURE (imports only login-expiry, PURE → PURE; the bundle's resume bar and the suite share it).
 *
 * THE INCIDENT (owner 2026-10-15 「无法 resume 一个对话」): a stopped conversation whose per-session config pins a
 * subscription whose login was WIPED three days earlier. Pressing Resume ran the create, `resolveForSpawn` threw
 * "subscription not logged in: <name>", and the owner got a red toast over an unchanged Resume bar — nothing to click;
 * the ways out (Manage agents → log in, Session Properties → another account) were two menus away and unnamed.
 *
 * THE VERDICT: the resume press asks this FIRST, from facts the page already holds — the accounts list's `loginState`
 * (src/login-expiry.js, the long-lived token folded in), the usage route's `logins` (src/login-state.js, account level,
 * with the instant it stopped serving), the host's account verdicts for a remote conversation (evaluateOnHost) — and
 * never a second reading of a credentials file. A refusal names the account, why, and since when, and carries the two
 * doors: log it in again, or resume on another account (the pool first when one can serve). It mirrors the create's own
 * ladder (accounts.resolveForSpawn / evaluateOnHost); a fact the page does not hold is no claim and never blocks — the
 * create stays the judge, and its toast names the doors too.
 *
 * NO SILENT SWITCHING: the verdict only says; the conversation keeps its pin until the owner picks.
 */
const { loginUsable, oatDeadFor, oatExpiredBy } = require('./login-expiry.js');

/** Every reason a pinned account cannot serve a resume — each has a sentence below. */
const RESUME_ACCOUNT_WHYS = Object.freeze(['wiped', 'never-logged-in', 'expired', 'oat-expired', 'missing-account', 'remote-cannot-ship', 'pool-no-target', 'default-not-there', 'run-gone', 'not-for-agent', 'pool-empty', 'default-by-use']);
/** The per-session config's word for the machine's (or host's) own CLI login — session-props / the billing switcher. */
const MACHINE_LOGIN = 'subscription';

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const isPool = (a) => !!(a && (a.pooled || a.type === 'pooled'));
const typeRank = (a) => (isPool(a) ? 0 : a.type === 'subscription' ? 1 : 2); // the Manage agents roster's order
const byRoster = (a, b) => typeRank(a) - typeRank(b) || String(a.name || '').localeCompare(String(b.name || ''));

/** Can this account row run a conversation HERE? → { ok } | { ok: false, why, since }. */
function rowServes(a, { host = null, verdicts = null, logins = null } = {}) {
  if (!a) return { ok: false, why: 'missing-account', since: null };
  if (a.notFor) return { ok: false, why: 'not-for-agent', since: null };   // a third party's key that this agent may not use, by the person's choice (row B-6631)
  if (host) {
    // a pool switches a credentials dir on THIS machine — it never runs on a host (evaluateOnHost 'pool-local-only')
    if (isPool(a)) return { ok: false, why: 'remote-cannot-ship', since: null };
    if (a.type === 'provider') return { ok: false, why: 'remote-cannot-ship', since: null };   // a third-party provider runs on this machine only (lane lg-providers U5 r1)
    if (a.hereOnly) return { ok: false, why: 'remote-cannot-ship', since: null };   // its sign-in never leaves this machine (antigravity): known from the row, no answer of the machine needed
    const v = verdicts && verdicts[a.id];
    if (!v) return { ok: true, unjudged: true }; // the host has not answered yet: no claim (the create judges)
    if (oatDeadFor(a, v)) return { ok: false, why: 'oat-expired', since: null };   // B-8703 follow: the lists' ONE verdict
    if (v.usable) return { ok: true };
    if (v.reason === 'never-signed-in') return { ok: false, why: 'never-logged-in', since: null };
    return { ok: false, why: 'remote-cannot-ship', since: null, reason: v.reason || null };
  }
  // a pool serves while ANY member can: the create re-points a dead target to a live member (resolveForSpawn's
  // self-heal) — `memberOptions` is the list of members with a valid login (poolMembers)
  // B-360d: a row whose sign-in is not read yet (or could not be read) is no claim — the resume's own spawn reads it fresh
  if (a.facts && a.facts.state !== 'read') return { ok: true, unjudged: true };
  if (isPool(a) && Array.isArray(a.members) && !a.members.length) return { ok: false, why: 'pool-empty', since: null };   // nobody is in it yet (row B-6631)
  if (isPool(a)) return (a.current && a.loggedIn) || (Array.isArray(a.memberOptions) && a.memberOptions.length) ? { ok: true } : { ok: false, why: 'pool-no-target', since: null };
  if (a.type !== 'subscription') return { ok: true }; // an API key always serves on this machine
  const ls = a.loginState && typeof a.loginState === 'object' ? a.loginState : null;
  const cred = (logins && logins[a.id]) || null;
  if (ls && ls.state === 'oat-only') return { ok: true }; // a dead login, a live token: the token is the spawn
  const oatLive = !!a.oat && !oatExpiredBy(a);   // B-8703 follow: ONE last day (0 days left still serves)
  if (a.loggedIn) {
    if (!ls || loginUsable(ls)) return { ok: true };
    // the login's refresh deadline passed: it still parses loggedIn, and the CLI's first refresh fails
    return { ok: false, why: 'expired', since: num(cred && cred.state === 'expired' ? cred.since : null) ?? num(ls.refreshExpiresAt) };
  }
  if (oatLive) return { ok: true };
  if (oatDeadFor(a, null)) return { ok: false, why: 'oat-expired', since: num(ls && ls.oatValidUntil) ?? num(cred && cred.since) };
  if ((ls && ls.state === 'logged-out') || (cred && cred.state === 'wiped')) return { ok: false, why: 'wiped', since: num(cred && cred.since) };
  if ((ls && ls.state === 'expired') || (cred && cred.state === 'expired')) return { ok: false, why: 'expired', since: num(cred && cred.since) ?? num(ls && ls.refreshExpiresAt) };
  return { ok: false, why: 'never-logged-in', since: null };
}

/**
 * NOTHING PICKED, ON ANOTHER MACHINE: WHO A START THERE RUNS ON (row B-a69b) — the page's one copy of the start's rule (src/ws-create.js, the
 * default's own lines), for the resume bar and for New Session's line under the account:
 *   'itself'  the default goes there — an API key, a live long-lived token, a sign-in where logins are sent — or that machine's own login IS it (`there`:
 *             true only as long as its last answer is)
 *   'machine' that machine's own login: a pool, a third party's key, a sign-in that is not sent there (one kept in its folder THERE is used only when it is picked)
 *   'refused' + `why`: gone, signed out here, an account that never leaves this machine, a pool nobody can serve, a sign-in on a
 *             PAIRED machine where logins are sent ('paired': never moved to another login), one whose folder there holds another's ('held'), one
 *             whose folder HERE holds only our long-lived token, run out ('oat-expired')
 *   null      a sign-in that would be sent, not read yet: the start judges it
 * `ships` = «Ship subscription logins to remote hosts» · `paired` = a paired machine: its road carries no sign-in · `verdict` = evaluateOnHost's ·
 * `login` = machineLoginOf's: a key helper in that machine's Claude settings bills before its sign-in, whoever that is, and a start with no account of its
 * own never sets it aside; and an address its settings file still names is no sign-in where an API key stands there, or no login was found. A page does not hold a member's lapsed subscription: such a pool reads 'machine', and the start refuses it by name.
 */
function defaultOnHost(row, { verdict = null, ships = false, paired = false, logins = null, login = null } = {}) {
  if (!row) return { on: 'refused', why: 'missing-account' };
  if (row.type === 'provider') return { on: 'machine' };   // a third party's key runs on this machine alone (row B-6631): as a pool's, a start there is that machine's own login, named before the press
  if (row.hereOnly) return { on: 'refused', why: 'here-only' };
  if (isPool(row)) { const r = rowServes(row); return r.ok ? { on: 'machine' } : { on: 'refused', why: r.why }; }
  if (row.type !== 'subscription' || (row.oat && !oatExpiredBy(row))) return { on: 'itself' };
  const unread = !!(row.facts && row.facts.state !== 'read');
  if (!unread && !row.loggedIn) { const r = rowServes(row, { logins }); return { on: 'refused', why: r.why, since: r.since ?? null }; }
  const ls = row.loginState || {};
  if (!unread && ls.oatFile && ls.oatExpired) return { on: 'refused', why: 'oat-expired', since: num(ls.oatValidUntil) };
  if (!ships || row.localOnly) return verdict && verdict.linked && !(login && (login.helper || login.apiKey || login.out)) ? { on: 'itself', there: true } : { on: 'machine' };   // `linked`: also where a folder of its own stands there beside it
  if (paired) return { on: 'refused', why: 'paired' };
  if (verdict && verdict.reason === 'held-identity-mismatch') return { on: 'refused', why: 'held' };
  return { on: unread ? null : 'itself' };
}

/** WHO ANOTHER MACHINE'S OWN LOGIN IS, from its answer to GET /api/hosts/:id/accounts-status, per harness (`key` = its creds row's `hostFactsKey`):
 *  { email } · { helper } (a key helper in its Claude settings bills before any sign-in) · { apiKey } · { out } (no login was found there — said only where
 *  a file is all there is to look at: a Mac may keep the login in its keychain; its login shell may still hand the program one, which nobody sees from here) ·
 *  { unfound } (ChatGPT: no sign-in file there, and its CLI may be set to keep the login in a keyring) · null = not known: also where the file stands and
 *  names nobody, or that machine did not say whether it stands (`codexAuthMtime` absent) */
function machineLoginOf(facts, key) {
  if (!facts || facts.error || !key || !facts[key]) return null;
  const own = facts[key], email = String(own.email || '').trim();
  if (key !== 'subscription') return email ? { email } : facts[key + 'AuthMtime'] === null ? { unfound: true } : null;
  if (facts.keyHelper) return { helper: true };
  if (own.loggedIn) return email ? { email, by: 'settings' } : null;   // Claude's address stands in its settings file, not in the sign-in: a new sign-in there may be ahead of it
  if (facts.cliKey && facts.cliKey.present) return { apiKey: true };
  return facts.platform && facts.platform !== 'darwin' ? { out: true } : null;
}
/** NO SIGN-IN WAS FOUND THERE, by either harness's look: a start may still find one (its login shell's, a keyring's), so it stays a way on, never the first */
const noneFound = (login) => !!(login && (login.out || login.unfound));
/** …AS ONE WORD, to be compared (主开发 r16770): what New Session's line named rides its create (`defaultTold`), and the start compares it with what that
 *  machine answers at that moment (src/ws-create.js). Two answers that name the same payer, or both none, are one word; one API key and another are, too */
const machineLoginKey = (login) => { const l = login || {}; return l.email ? 'email:' + String(l.email).trim().toLowerCase() : l.helper ? 'helper' : l.apiKey ? 'api-key' : noneFound(l) ? 'none' : 'not-known'; };
/** whose sign-in a row's folder on another machine holds, where a verdict says that it is not the row's: its address, with the organization where the address is the row's own (.469) */
function heldWho(v, t = fill) { return v && v.otherOrg && v.dirEmail ? t('{email} (in another organization)', { email: v.dirEmail }) : (v && v.dirEmail) || '?'; }
/** …and in words, for a button or a line: the machine always named, and whose login it is as far as the page knows */
function machineLoginWords(login, { t = fill, hostName = '' } = {}) {
  const host = hostName || t('that machine'), l = login || {};
  if (l.email) return t('{host}’s own login ({who})', { host, who: l.by === 'settings' ? t('{email}, by its Claude settings', { email: l.email }) : l.email });
  if (l.helper) return t('{host}’s own login ({who})', { host, who: t('the key helper in its Claude settings') });
  if (l.apiKey) return t('{host}’s own login ({who})', { host, who: t('an API key') });
  if (noneFound(l)) return t('{host}’s own login (no sign-in was found there)', { host });
  return t('{host}’s own login (its account isn’t known here)', { host });
}

/**
 * resumeAccountVerdict({ pinned, accounts, loginStates, poolAvailable, defaults })
 *   pinned       { account, backend, host, ran } — `account` = the conversation's per-session config ('' = the default account,
 *                MACHINE_LOGIN = the CLI's own login, else an account id); `host` = the machine it resumes on (null = here)
 *                `ran` = the hub's word on an ended conversation of this machine with nothing picked (row B-a2bc: `resume-pays`, src/server/fork-start.js payerOf) { id, gone }: the account
 *                its last run was on, which its Resume goes on: THAT one is judged, not the default; `gone`: it was removed since, so the person is asked ONCE what it runs on now. One that `accounts` does not hold
 *                and the hub does not call removed is nobody's to judge here (its list cannot be read, or it is no longer for that program): the start says it by name
 *   accounts     the accounts list's rows (GET /api/accounts / accounts-updated)
 *   loginStates  the usage route's `logins` map: id → { state, usable, since } (src/login-state.js)
 *   poolAvailable false ⇒ no pool is offered (default: a pool may serve a conversation on this machine)
 *   defaults     { defaultAccountId, machineLogin: { loggedIn }, hostVerdicts: id → evaluateOnHost verdict, ships / paired: defaultOnHost's,
 *                hostLogin: machineLoginOf's word on that host's own login, unheard: it did not answer the press's own question }
 * → { ok: true, there? } | { ok: false, why, account: { id, name }, since, viaDefault, unheard?, doors: [relogin?, switch] }
 *   (`there` = that machine's own login is the default itself, as it last said: the press asks it anew)
 *   (a row's `hereOnly` = its harness sends no sign-in to another machine: refused there, that machine's own login offered)
 * NOTHING PICKED, ON ANOTHER MACHINE (主开发 r16701 (A)): ok only where the start runs on the default itself. Everywhere else it would run on another
 * login, or be refused: the bar asks once, that machine's own login first, then the accounts that run there, and the pick is kept with the conversation.
 */
function resumeAccountVerdict({ pinned = {}, accounts = [], loginStates = null, poolAvailable, defaults = {} } = {}) {
  const backend = pinned.backend || 'claude';
  const host = pinned.host || null;
  const rows = (Array.isArray(accounts) ? accounts : []).filter((a) => a && (a.backend || 'claude') === backend);
  const facts = { host, verdicts: defaults.hostVerdicts || null, logins: loginStates || null };
  const picked = typeof pinned.account === 'string' ? pinned.account : '', ran = !picked && !host && pinned.ran && typeof pinned.ran === 'object' ? pinned.ran : null, gone = !!ran && ran.gone === true;
  const raw = picked || (ran && !gone && typeof ran.id === 'string' ? ran.id : '');
  const viaDefault = !raw;
  const id = raw || defaults.defaultAccountId || null;
  if (!gone && (!id || id === MACHINE_LOGIN)) return { ok: true }; // the CLI's own login: nothing here can read it
  const row = rows.find((a) => a.id === id) || null; // a pinned (or default) id no row carries: the create throws "unknown account"
  if (raw && !picked && !row) return { ok: true, unjudged: true };   // its last run's, which this list does not hold and the hub calls nobody removed
  const byDefault = viaDefault && !!host, isKey = (a) => !!a && (a.type === 'provider' || a.type === 'api');
  let judged, unheard = false;   // `unheard` = its own login was the default when it last spoke, and it did not answer now
  if (gone) judged = { why: 'run-gone', since: null };
  else if (byDefault) {
    const d = defaultOnHost(row, { verdict: (facts.verdicts && facts.verdicts[id]) || null, ships: !!defaults.ships, paired: !!defaults.paired, logins: facts.logins, login: defaults.hostLogin || null });
    unheard = !!(d.there && defaults.unheard);
    const billed = d.on === 'itself' && !d.there && isKey(row);   // (an API key goes to any machine, and nothing that exists goes there by itself: asked, as here)
    if (d.on === 'itself' && !unheard && !billed) return d.there ? { ok: true, there: true } : { ok: true };
    if (!d.on) return { ok: true, unjudged: true };
    // a sign-in that WOULD go there keeps its own reason (log it in again); one that never does is «not used there», whatever its state
    const goes = !!row && row.type === 'subscription' && !row.hereOnly && !row.localOnly && !!defaults.ships && !defaults.paired;
    judged = { why: billed ? 'default-by-use' : !row ? 'missing-account' : !goes ? 'default-not-there' : d.why === 'held' ? 'remote-cannot-ship' : d.why, since: d.since ?? null };
  } else {
    // THE DEFAULT IS PAID BY USE, a third party's key or an API key of the list (row B-6631, the owner 2026-12-30: nothing ever moves there by itself): new conversations start on it; one that exists, and of which nobody can say who paid for it, asks once. The hub refuses it too (src/ws-create.js `paid`)
    judged = viaDefault && !gone && isKey(row) ? { ok: false, why: 'default-by-use', since: null } : rowServes(row, facts);
    if (judged.ok) return judged.unjudged ? { ok: true, unjudged: true } : { ok: true };
  }
  const byUse = judged.why === 'default-by-use';
  const pools = poolAvailable !== false && !host;
  // a switch target must SERVE, not merely be unjudged: a row the host has not answered for is read by its local facts — or, where the person is asked what
  // it runs on THERE (byDefault), offered only if it goes to any machine (a key, a live long-lived token): the bar is drawn again on that machine's answer
  const canTake = (a) => {
    const r = rowServes(a, facts);
    return r.ok && (!r.unjudged || (!isPool(a) && (byDefault ? a.type !== 'subscription' || (!!a.oat && !oatExpiredBy(a)) : rowServes(a, { ...facts, host: null }).ok)));
  };
  const to = [];
  // (row B-6631) A KEY IS PAID BY USE, a third party's or one of the list, AND NOTHING THAT EXISTS MOVES THERE BY ITSELF: such a one stands LAST in every list, the default too, is never the one filled in while anything else can run it,
  // never a button of its own (firstWay), and its label says that it is paid by use
  const bills = (a) => (isKey(a) ? { bills: true } : {}), dflt = rows.find((a) => a.id === defaults.defaultAccountId) || null;
  // B-a5a4 follow-up: a conversation that lives in ONE account's own store (`pinned.heldBy`, an account-bound harness's row) is
  // offered only that account — the server refuses every other (resume-account-bound): a door that always refuses is no door
  const heldBy = typeof pinned.heldBy === 'string' && pinned.heldBy ? pinned.heldBy : null;
  const add = (a, kind) => {
    if (!a || (a.id === id && !byDefault && !gone) || (heldBy && a.id !== heldBy) || to.some((x) => x.id === a.id) || (isPool(a) && !pools) || !canTake(a)) return;
    const v = host && facts.verdicts ? facts.verdicts[a.id] : null;
    to.push({ id: a.id, name: a.name || a.id, kind, ...bills(a), ...(v && v.how === 'host-held' && v.dirEmail && (!defaults.ships || defaults.paired) ? { as: v.dirEmail } : {}) });   // `as`: its login here names nobody, the one kept there does — said before a press, where nothing is sent over it
  };
  // that machine's own login FIRST, named as far as the page knows it — LAST where no sign-in was found there
  const own = byDefault ? { id: MACHINE_LOGIN, name: null, kind: 'machine', login: defaults.hostLogin || null } : null, unseen = !!own && noneFound(own.login);
  if (own && !unseen) to.push(own);
  // …where its account was removed, what a New Session takes today comes first: the default, or with none set this machine's own login, of every program (last where its sign-in is known to be gone)
  // (a default whose facts are not read yet too: a New Session takes it, and the start judges)
  // (row B-6631) …and where the default is a key paid by use and nobody else is known: the same, for somebody has to be picked. One whose sign-in is gone stands behind the key too, and its label says so
  const out = !!defaults.machineLogin && defaults.machineLogin.loggedIn === false, mine = { id: MACHINE_LOGIN, name: null, kind: 'machine', ...((gone || byUse) && out ? { out } : {}) };
  if (gone && id) { if (row && !isKey(row) && rowServes(row, facts).ok && (pools || !isPool(row))) to.push({ id: row.id, name: row.name || row.id, kind: 'default' }); } else if (gone && !out) to.push(mine);
  for (const a of rows.filter(isPool).sort(byRoster)) add(a, 'pool');
  if (!isKey(dflt) && !byUse) add(dflt, 'default');
  for (const a of rows.filter((x) => !isPool(x) && !isKey(x) && !(byUse && x === row)).sort(byRoster)) add(a, 'account');   // (the one that is asked about stands last: below)
  const mineToo = !host && ((defaults.machineLogin && defaults.machineLogin.loggedIn) || ((gone || byUse) && (!id || isKey(row)))) && (!heldBy || heldBy === MACHINE_LOGIN) && !to.some((x) => x.id === MACHINE_LOGIN);
  if (mineToo && !mine.out) to.push(mine);
  if (byUse && canTake(row)) to.push({ id: row.id, name: row.name || row.id, kind: 'default', ...bills(row) }); else if (isKey(dflt)) add(dflt, 'default');   // (it may be picked, like any other)
  for (const a of rows.filter(isKey).sort(byRoster)) add(a, 'account');
  if (unseen) to.push(own);
  if (mineToo && mine.out) to.push(mine);
  // an account that never leaves this machine: the one that runs THERE is that machine's own login (nothing in Manage agents would help, so no such door)
  const away = !!(host && !byDefault && row && row.hereOnly);
  if (away) to.push({ id: MACHINE_LOGIN, name: null, kind: 'machine' });
  const doors = [];
  if (judged.why === 'default-not-there') { if (unseen) doors.push({ kind: 'relogin', accountId: row.id, via: 'manage' }); }   // where a sign-in there is made; logging the default in again would change nothing
  else if (row && gone) { if (!rowServes(row, facts).ok) doors.push({ kind: 'relogin', accountId: row.id, name: row.name || row.id, via: isPool(row) ? 'manage' : 'login' }); }   // the default, which would pay but cannot serve now: its own door, by its name
  else if (row && !away && !byUse) doors.push({ kind: 'relogin', accountId: row.id, via: isPool(row) || judged.why === 'remote-cannot-ship' || judged.why === 'not-for-agent' ? 'manage' : 'login' });
  doors.push({ kind: 'switch', to });
  return { ok: false, why: judged.why, account: gone ? { id: null, name: null } : { id, name: row ? row.name || id : null }, since: judged.since ?? null, viaDefault, ...(unheard ? { unheard } : {}), ...(host ? { host } : {}), ...(heldBy && heldBy === id ? { held: true } : {}), doors };   // cure 3: held = the pinned account IS the holder (a stale pick is not)
}

/** A PERSON HAS TO PICK FIRST: a start as it stands would run on another login than the one named, or the hub refuses it by name and has nothing to pick from (a terminal's own Resume asks these; every other answer it leaves to the start) */
const picksFirst = (v) => !!v && v.ok === false && /^(default-not-there|run-gone|default-by-use|pool-empty|not-for-agent)$/.test(v.why || '');
/** THE WAY ON THAT IS A BUTTON OF ITS OWN (row B-a69b): the first one offered — none where all there is is a machine on which no sign-in was found (its door
 *  is Manage agents; the way itself stands behind «Use another account»), or a key, paid by use (row B-6631) → a candidate | null */
const firstWay = (v) => { const sw = v && /^(default-not-there|run-gone)$/.test(v.why) && (v.doors || []).find((d) => d.kind === 'switch'), c = sw ? sw.to[0] : null; return c && !noneFound(c.login) && !c.out && !c.bills ? c : null; };

const fill = (s, p) => (p ? String(s).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : String(s));
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * The refusal's words, in the page's language (`t` = the bundle's i18n; `date` formats the stop instant):
 * → { sentence, relogin (the first button's label, null when there is no account to log in), switch, none, switchDoor }
 * `none` is said when no other account can run the conversation (the switch door then has nothing to offer); `switchDoor`
 * false ⇒ the bar draws no switch door (a held conversation with nothing to offer — B-a5a4 cure 3).
 */
function resumeAccountWords(v, { t = fill, date = isoDay, hostName = '' } = {}) {
  if (!v || v.ok) return null;
  const name = (v.account && v.account.name) || '';
  const when = num(v.since) != null ? date(v.since) : '';
  let sentence;
  switch (RESUME_ACCOUNT_WHYS.includes(v.why) ? v.why : '') {
    case 'wiped': sentence = when
      ? t('“{name}” was signed out on {date} — its login on this machine is gone, so this conversation can’t resume on it.', { name, date: when })
      : t('“{name}” was signed out — its login on this machine is gone, so this conversation can’t resume on it.', { name }); break;
    case 'never-logged-in': sentence = t('“{name}” has no login on this machine, so this conversation can’t resume on it.', { name }); break;
    case 'expired': sentence = when
      ? t('“{name}”’s login expired on {date}, so this conversation can’t resume on it.', { name, date: when })
      : t('“{name}”’s login has expired, so this conversation can’t resume on it.', { name }); break;
    case 'oat-expired': sentence = when
      ? t('“{name}”’s long-lived token ended on {date} and it has no working login, so this conversation can’t resume on it.', { name, date: when })
      : t('“{name}”’s long-lived token has ended and it has no working login, so this conversation can’t resume on it.', { name }); break;
    case 'missing-account': sentence = v.held   // cure 3 r2: a HELD conversation's deleted account — nothing to pick (the server's ACCT_GONE_BOUND)
      ? t('The account this conversation lived in was removed — the conversation stays in that account’s own store, so no other account can resume it.')
      : t('The account this conversation resumes on was removed, so it can’t resume until you pick another.'); break;
    case 'remote-cannot-ship': sentence = t('“{name}” can’t run on {host}, so this conversation can’t resume there.', { name, host: hostName || t('this machine') }); break;
    case 'default-not-there': sentence = v.unheard ? t('{host} has not answered just now, so whose login is there is not known. Choose what this conversation runs on there.', { host: hostName || t('that machine') })
      : t('Your default, “{name}”, is not used on {host}. Choose what this conversation runs on there.', { name, host: hostName || t('that machine') }); break;
    case 'run-gone': sentence = t('The account this conversation last ran on was removed. Choose what it runs on now.'); break;
    case 'not-for-agent': sentence = t('“{name}” is not for this agent (chosen in Manage agents), so this conversation can’t resume on it.', { name }); break;
    case 'default-by-use': sentence = t('Your default, “{name}”, is paid by use, and only a new conversation starts on it by itself. Pick what this one runs on.', { name }); break;
    case 'pool-empty': sentence = t('Nobody is in the pool “{name}” yet, so this conversation can’t resume on it.', { name }); break;
    case 'pool-no-target': sentence = t('The pool “{name}” has no member that can serve right now, so this conversation can’t resume on it.', { name }); break;
    default: sentence = t('“{name}” can’t serve right now, so this conversation can’t resume on it.', { name });
  }
  const re = (v.doors || []).find((d) => d.kind === 'relogin');
  const sw = (v.doors || []).find((d) => d.kind === 'switch');
  const empty = !(sw && sw.to.length);
  const said = {
    sentence,
    relogin: re ? (v.why === 'default-not-there' ? t('Open Manage agents') : re.via === 'login' ? t('Log in to {name} again', { name: re.name || name }) : t('Open {name} in Manage agents', { name: re.name || name })) : null,
    switch: t('Use another account'),
    // cure 2: a conversation that lives in ONE account's own store — another account cannot help, only that account's login
    none: v.why === 'run-gone' && !empty && sw.to.every((c) => c.out) ? t('No other account can run it right now — add one in Manage agents.') : v.why === 'default-not-there' ? (!(empty || sw.to.every((c) => noneFound(c.login))) ? null : !empty && sw.to[0].login.unfound   // ChatGPT: no API key is kept here for it
      ? t('No sign-in was found on {host}, and no account here goes there. Sign in there in Manage agents.', { host: hostName || t('that machine') })
      : t('No sign-in was found on {host}, and no account here goes there. Sign in there in Manage agents, or add an API key.', { host: hostName || t('that machine') })) : !empty ? null : v.held ? (v.why === 'missing-account' ? null : t('This conversation lives in this account’s own store — no other account can run it.')) : t('No other account can run it right now — add one in Manage agents.'),
    // cure 3: is the «Use another account» door DRAWN — never for a held conversation with nothing to offer (a door that always refuses)
    switchDoor: !(v.held && empty),
  };
  if (/^(default-not-there|run-gone)$/.test(v.why)) said.switchDoor = !empty && sw.to.length > (firstWay(v) ? 1 : 0);   // B-a69b: the first way on has its own button — this one is for the others
  return said;
}

/** A switch candidate's label in the picker (`machine` = the billing row's word for the CLI's own login). */
function candidateLabel(c, { t = fill, machine = 'CLI login', hostName = '' } = {}) {
  if (!c) return '';
  if (c.kind === 'machine' && c.login !== undefined) return machineLoginWords(c.login, { t, hostName });   // another machine's, whose it is said as far as known
  if (c.kind === 'machine') return c.out ? t('{name} (signed out)', { name: t(machine) }) : t(machine);
  if (c.as) return t('{name} (signed in there as {email})', { name: c.name, email: c.as });
  if (c.kind === 'pool') return t('{name} (pool)', { name: c.name });
  if (c.kind === 'default') return c.bills ? t('{name} (default account, paid by use)', { name: c.name }) : t('{name} (default account)', { name: c.name });
  return c.bills ? t('{name} (paid by use)', { name: c.name }) : c.name;
}

module.exports = { RESUME_ACCOUNT_WHYS, MACHINE_LOGIN, rowServes, defaultOnHost, machineLoginOf, machineLoginKey, machineLoginWords, heldWho, resumeAccountVerdict, resumeAccountWords, candidateLabel, firstWay, picksFirst };
