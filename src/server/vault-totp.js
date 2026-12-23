'use strict';
/**
 * TWO-STEP CODES — the hub's half (design q-047 L1, lane vault-totp; ORCH). The rules are PURE src/totp.js; this file is the
 * entries, the grants, the audit and the doors' judgments (the routes: src/routes/vault.js registerVaultTotpRoutes).
 *
 *   · AN ENTRY is the vault's own secret `totp:<name>` (src/server/vault-engine.js) — its value the PURE record (the seed +
 *     its settings), sealed whole. Nothing here keeps a seed: every answer opens the entry, computes, zeroes the copy.
 *   · A PERSON (cookie routes only) adds one (an otpauth:// link, or the seed + its settings — `preview` first: the code
 *     the typed seed makes, nothing stored), sees its CURRENT CODE with no 「验证是你」 (owner decision ①: a code dies in
 *     30 s, the seed is the secret) — every view a `vault-totp-view` audit line, paced 20 a minute per sign-in and 60 for
 *     the whole vault — deletes it (its grants first), and grants its CODE to a running conversation or a Task Group
 *     (用于…). THE SEED and its settings show only through the window's reveal door (src/server/vault-contents.js — the
 *     second password again, audited `vault-reveal`, ONE value: the otpauth link).
 *   · AN AGENT (GET /api/agent/vault/totp/:name — `vibespace-vault totp <name>`) gets the code + the seconds left, never the
 *     seed, when a person granted that entry to ITS conversation — in THIS RUN of it: the grant holds the session token's
 *     digest, so a conversation that ended and came back is not covered (design §5 L1 «会话结束失效») — or to one of its
 *     Task Groups. Every answer, refusals too, is ONE `vault-totp-use` audit line (names and codes of refusal — never a
 *     code); paced 20 a minute per conversation.
 *   · AN AGENT'S OWN (lane vault-agent-own — the owner 2026-10-26: 「它自己存的使用为啥还要我的允许？」): an agent adds a seed it holds
 *     itself (POST /api/agent/vault/totp — `vibespace-vault totp add <name> --from-file | --stdin`: the otpauth link or the seed,
 *     taken off the body) as `totp:<name>`, sealed `agent-typed` with its `owner` = the storing conversation (its durable id);
 *     THAT conversation gets the code with no grant — a resume keeps it — and never the seed back; any other needs a grant.
 *   · THE GRANTS: data/vault-grants.json (0600; tmp `wx` + fsync + rename) — { id, entry, subject, at, by, run }, never a
 *     value. An unreadable file grants nothing and is never written over.
 *   · LOCKED ⇒ every code answers 423 vault_locked (nothing is cached across a lock: each answer opens the entry).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const T = require('../totp.js');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // r3002 (c): vault-grants.json under the store-read law
const VI = require('../vault-inventory.js');
const SB = require('./stored-by.js');   // row B-f2ad: whose a seed an agent added is, by what its conversation is called now

const GRANTS_FILE = 'vault-grants.json';
const GRANTS_MAX = 500;
const named = (code, why = null) => ({ ok: false, code, ...(why ? { why } : {}) });
const clip = (v, n = 80) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n);
/** node:crypto's HMAC — the one the PURE rules are handed. */
const hmacNode = (algorithm, key, msg) => crypto.createHmac(String(algorithm).toLowerCase(), key).update(msg).digest();
/** THE atomic persistence law: tmp opened `wx` 0600 (a planted file or link at its name is an error), fsync, rename. */
function writeJsonAtomic(file, obj) {
  const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  const fd = fs.openSync(tmp, 'wx', 0o600);
  try { fs.writeSync(fd, JSON.stringify(obj, null, 1)); try { fs.fsyncSync(fd); } catch { /* best effort */ } } finally { fs.closeSync(fd); }
  try { fs.renameSync(tmp, file); } catch (e) { try { fs.unlinkSync(tmp); } catch { } throw e; }
}
/** A session token → the digest a conversation's grant holds (its run). */
const runOfToken = (token) => (token ? crypto.createHash('sha256').update(String(token)).digest('hex').slice(0, 24) : null);

/**
 * @param {object} o
 * @param {string} o.dataDir
 * @param {object} o.vault  src/server/vault-engine.js (state, secretGet / secretPut / secretDrop / secretNames, audit)
 */
function create({ dataDir, vault, now = () => Date.now(), hmac = hmacNode, randomBytes = crypto.randomBytes, log = () => {}, namesNow = null } = {}) {
  if (!dataDir || !vault) throw new TypeError('vault-totp: dataDir and vault are required');
  const stored = SB.create({ namesNow });
  const FILE = path.join(dataDir, GRANTS_FILE);
  // r3002 (c) — THE GRANTS UNDER THE STORE-READ LAW (src/store-read-hold.js). The release held a READ that failed (`bad`) but read
  // bytes of another SHAPE as empty — valid JSON with no grants array (a later layout), or rows its reader rejects (a later subject
  // kind) — and the next grant or ungrant wrote over them. Now: the start's read goes through the law — HELD (a read that failed)
  // refuses every change by name and is read again off the loop; bytes of another shape are TORN bytes: kept aside once (a dated
  // copy), then the store starts empty (the live file written empty, its bytes beside it). A row of the right file the reader
  // cannot read is CARRIED: kept verbatim in every write (never dropped, never used — no code is granted by it). WHO REMOVES BY
  // THIS STORE's SILENCE: nobody — a code with no grant is refused (fail closed), and nothing deletes an entry or a file because it
  // has no grant (the search: every reader of vault-grants.json is this file)
  const GRANTS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.grants);
  const hold = HOLD.create({
    file: FILE, valid: GRANTS_SHAPE, code: 'vault_grants_unread', aside: (m) => `${FILE}.corrupt-${m}`,
    words: (h) => (String((h && h.code) || '') === 'torn bytes, not copied' ? `${GRANTS_FILE} in VibeSpace's data folder is damaged (${h.code}): its bytes could not be kept aside, so nothing is written over it and the list stays as it is — VibeSpace tries again every few minutes; until then no code that needs a grant is given, and a grant, its ✕ or a new two-step entry is refused` : String((h && h.code) || '') === 'torn bytes' ? `${GRANTS_FILE} in VibeSpace's data folder is damaged (${h.code}): VibeSpace keeps its bytes beside it once, then starts the list empty — grant the codes again then; until then no code that needs a grant is given, and a grant, its ✕ or a new two-step entry is refused` : `${GRANTS_FILE} in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. No grant is lost: nothing is written over it, no code that needs a grant is given until it reads (an agent's own seed and a browser login's fill need none), and a grant, its ✕ or a new two-step entry is refused until then`),   // r3275 (2) (3): the words true in each state
    log: (s) => log(s),
    onLift: (v, f) => { if (f && f.setAside) { try { writeGrants([], [], f.setAside); } catch (e) { log(`${GRANTS_FILE} could not be started empty after its bytes were kept aside (${e.code || e.message})`); } } },   // r3104: the empty store names WHERE the damaged bytes are (said in the window until the person's next grant)
  });
  { let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; } hold.start(SR.storeAnswer(read, { valid: GRANTS_SHAPE })); }
  const viewPace = new Map();   // who → the instants of its views answered in the last minute
  const usePace = new Map();    // conversation → the instants of its answers in the last minute
  let viewAll = [];
  const vaultState = () => { try { return vault.state(); } catch { return 'locked'; } };
  const lockedCode = () => (vaultState() === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
  const names = () => (typeof vault.secretNames === 'function' ? vault.secretNames() : []).filter((s) => T.nameOfEntry(s.name));
  const has = (entry) => names().some((s) => s.name === entry);
  const rowOf = (entry) => names().find((x) => x.name === entry) || null;
  const ownerOf = (entry) => { const s = rowOf(entry); return (s && typeof s.owner === 'string' && s.owner) || null; };   // lane vault-agent-own
  /** row B-f2ad: whose a seed is by what its conversation is called now (`caller` = { ids, convs }; src/server/stored-by.js): 'own' | 'unread' | 'unshown' | '' */
  const whoseOf = (entry, caller) => { const s = rowOf(entry); return stored.reader([s], caller)(s); };
  const whoOf = (who) => String(who || 'sign-in-off').slice(0, 40);

  // ── the grants ──
  function readGrants() {
    if (handed) { const r = handed; handed = null; return r; }   // r3325: the press's first read, handed on
    if (hold.held()) return { grants: [], carried: [], bad: true };   // r3002 (c): held — read again off the loop; nothing granted until then
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: GRANTS_SHAPE });
    if (a.state === 'missing') { carriedNow = []; return { grants: [], carried: [], bad: false }; }   // r3275 (7): a file gone takes its carried rows with it
    if (a.state !== 'data') { hold.start(a); return { grants: [], carried: [], bad: true }; }
    // r3002 (c): a row the reader cannot read is CARRIED verbatim (never dropped, never used)
    const grants = [], carried = [];
    for (const raw of a.value.grants) { const g = T.grantOf(raw); if (g) grants.push(g); else carried.push(raw); }   // r3275 (7): EVERY row the reader cannot read is carried, an object or not
    carriedNow = carried;
    const lostAside = typeof a.value.aside === 'string' && /^vault-grants\.json\.corrupt-[\w.-]{1,80}$/.test(a.value.aside) ? a.value.aside : null;
    return { grants, carried, bad: false, lostAside };
  }
  let carriedNow = [];   // the rows the last read carried — every write puts them back as they were
  /** r3275 (1) (3): is the list held NOW? A door that reads the grants asks it first — and a read that fails in mid-life takes the
   *  family's road there (the read sets the hold), so the door answers the hold's code and words, never a plain «failed» */
  let handed = null;   // r3325: the read heldNow made, handed to the door's own next read (one read a press, as the release made)
  const heldNow = () => { handed = null; if (!hold.held()) { const r = readGrants(); if (!hold.held()) handed = r; } return !!hold.held(); };
  const writeGrants = (grants, carried = carriedNow, aside = null) => writeJsonAtomic(FILE, { v: 1, grants: [...grants, ...carried], ...(aside ? { aside } : {}) });   // r3104: `aside` only on the torn lift's empty start — the next grant or ✕ writes it away
  const publicGrant = (g, live) => ({ id: g.id, subject: g.subject, at: g.at, by: g.by, ...(live ? { live: !!live(g) } : {}) });
  /** Every grant of `entry` gone (a delete, an add over a stale name). → true | false (could not be written). */
  function dropGrantsOf(entry) {
    const { grants, bad } = readGrants();
    if (bad) return false;
    const left = grants.filter((g) => g.entry !== entry);
    const carriedLeft = carriedNow.filter((r) => !(r && typeof r === 'object' && r.entry === entry));   // r3002 (c): a carried row of the deleted entry goes with it
    if (left.length === grants.length && carriedLeft.length === carriedNow.length) return true;
    try { writeGrants(left, carriedLeft); return true; } catch (e) { log(`${GRANTS_FILE} could not be written (${e.code || e.message})`); return false; }
  }

  // ── the entry ──
  /** Open the entry, hand its record to `fn`, zero the copy. */
  function withRecord(entry, fn) {
    const g = vault.secretGet(entry);
    if (!g || !g.ok) { const c = String((g && g.code) || ''); return named(/vault_locked/.test(c) ? 'vault_locked' : c === 'vault_not_set_up' ? 'vault_not_set_up' : 'unreadable', c || null); }
    if (!g.value) return named('not_found');
    let text;
    try { text = g.value.toString('utf8'); } finally { g.value.fill(0); }
    const rec = T.recordOf(text);
    return rec ? fn(rec) : named('unreadable', 'the entry is not a two-step record');
  }
  function codeOf(rec) {
    const k = T.base32Decode(rec.seed);
    if (!k.ok) return named('unreadable', k.code);
    try { const c = T.totp(k.bytes, { now: now(), period: rec.period, digits: rec.digits, algorithm: rec.algorithm, hmac }); return { ok: true, code: c.code, secondsLeft: c.secondsLeft, period: c.period, digits: rec.digits }; }
    finally { k.bytes.fill(0); }
  }
  /** The typed / pasted input → { ok, value, name } | a named refusal (never stored here). */
  function planOf(input) {
    const b = input && typeof input === 'object' ? input : {};
    const v = typeof b.uri === 'string' && b.uri.trim()
      ? T.parseOtpauth(b.uri, { now: now(), source: 'paste' })
      : T.valueOf({ seed: b.seed, digits: b.digits, period: b.period, algorithm: b.algorithm, issuer: b.issuer, account: b.account }, { now: now(), source: 'manual' });
    if (!v.ok) return v;
    const name = b.name != null && String(b.name).trim() !== '' ? String(b.name).trim() : T.nameOf(v.value.issuer, v.value.account);
    if (!T.entryOf(name)) return named('bad_name', 'a name is 1–120 letters, digits, ".", "_" or "-"');
    return { ok: true, value: v.value, name };
  }

  // ── A PERSON's doors (the cookie routes) ──
  /** 添加: the link or the seed sealed as `totp:<name>`. `preview` = the code it makes and the name it would take — nothing
   *  stored, nothing read from the vault. The answer never carries the seed. */
  function addEntry(input, { who = null, ip = null, preview = false } = {}) {
    if (vaultState() !== 'unlocked') return named(lockedCode());
    const p = planOf(input);
    if (!p.ok) return p;
    const entry = T.entryOf(p.name);
    const exists = has(entry);
    if (preview) {
      const c = codeOf(p.value);
      if (!c.ok) return c;
      return { ok: true, preview: true, name: p.name, exists, issuer: p.value.issuer, account: p.value.account, digits: p.value.digits, period: p.value.period, algorithm: p.value.algorithm, code: c.code, secondsLeft: c.secondsLeft };
    }
    if (exists) return named('exists', 'a two-step code of that name is in the vault already — delete it first, or pick another name');
    if (heldNow()) return named('vault_grants_unread', hold.words());   // r3275 (1): an add drops the entry's old grants first — while held it answers the hold, nothing stored
    if (!dropGrantsOf(entry)) return named('failed', `${GRANTS_FILE} could not be read or written — nothing is stored`);   // a stale grant never covers a new seed
    const put = vault.secretPut(entry, JSON.stringify(p.value));
    p.value.seed = null;
    if (!put || !put.ok) return named(/vault_locked/.test(String(put && put.code)) ? 'vault_locked' : 'failed', put && put.code);
    vault.audit('vault-totp-add', { who: whoOf(who), ip, by: 'human', entry, source: p.value.source });
    return { ok: true, name: p.name, entry };
  }
  /** lane vault-agent-own: AN AGENT adds a seed it holds itself — the otpauth link or the seed (never stored here), sealed as
   *  `totp:<name>` `agent-typed` with its `owner` (the storing conversation's durable id). → { ok, name, entry } — never the
   *  seed, never a code (`vibespace-vault totp <name>` answers the code). A name already in the vault is refused (`exists`). */
  function agentAdd(input, { owner = null, actor = null, ip = null } = {}) {
    if (vaultState() !== 'unlocked') return named(lockedCode());
    if (!owner) return named('unauthorized', 'the calling conversation has no id yet — send it one message first');
    const p = planOf(input);
    if (!p.ok) return p;
    const entry = T.entryOf(p.name);
    if (has(entry)) { p.value.seed = null; return named('exists', 'a two-step code of that name is in the vault already — pick another name (the user deletes one in the Vault window)'); }
    if (heldNow()) { p.value.seed = null; return named('vault_grants_unread', hold.words()); }   // r3275 (1): an agent's add, the same
    if (!dropGrantsOf(entry)) { p.value.seed = null; return named('failed', `${GRANTS_FILE} could not be read or written — nothing is stored`); }   // a stale grant never covers a new seed
    const put = vault.secretPut(entry, JSON.stringify(p.value), { kind: 'agent-typed', actor: actor ? clip(actor, 128) : null, owner: clip(owner, 128), ownedAt: now() });
    p.value.seed = null;
    if (!put || !put.ok) return named(/vault_locked/.test(String(put && put.code)) ? 'vault_locked' : 'failed', put && put.code);
    vault.audit('vault-totp-add', { who: clip(actor || 'an agent', 40), ip, by: 'agent', entry, source: p.value.source });
    return { ok: true, name: p.name, entry };
  }
  /** 看码: the CURRENT code — no 「验证是你」, paced, ONE audit line per answer. */
  function view(who, name, { ip = null } = {}) {
    const entry = T.entryOf(String(name == null ? '' : name));
    if (!entry) return named('not_found');
    if (vaultState() !== 'unlocked') return named(lockedCode());
    if (!has(entry)) return named('not_found');
    const t = now(), w = whoOf(who);
    const mine = (viewPace.get(w) || []).filter((x) => t - x < VI.REVEAL_PACE_MS && t >= x);
    viewAll = viewAll.filter((x) => t - x < VI.REVEAL_PACE_MS && t >= x);
    const p = VI.paceVerdict(mine, t, T.VIEW_PACE_MAX);
    const c = p.ok ? VI.paceVerdict(viewAll, t, T.VIEW_PACE_CEILING) : p;
    if (!c.ok) { viewPace.set(w, mine); vault.audit('vault-totp-paced', { who: w, ip, entry }); return c; }
    const r = withRecord(entry, codeOf);
    if (!r.ok) return r;
    mine.push(t); viewAll.push(t); viewPace.set(w, mine);
    vault.audit('vault-totp-view', { who: w, ip, by: 'human', entry });
    return { ok: true, name: String(name), code: r.code, secondsLeft: r.secondsLeft, period: r.period, digits: r.digits };
  }
  /** 删除: its grants first (an unwritable grants file refuses — a stale grant must never outlive its entry), then the entry
   *  (forgetting needs no key: a locked vault forgets too). */
  function drop(name, { who = null, ip = null } = {}) {
    const entry = T.entryOf(String(name == null ? '' : name));
    if (!entry || !has(entry)) return named('not_found');
    if (heldNow()) return named('vault_grants_unread', hold.words());   // r3230's reader table: an entry's delete while HELD answers the hold's own code and words (the entry and its grants stay)
    if (!dropGrantsOf(entry)) return named('failed', `${GRANTS_FILE} could not be read or written — nothing was deleted`);
    const d = vault.secretDrop(entry);
    if (!d || !d.ok) return named('failed', d && d.code);
    vault.audit('vault-totp-delete', { who: whoOf(who), ip, by: 'human', entry });
    return { ok: true, name: String(name) };
  }
  /** 用于…: the entry's CODE to conversations (`session:<id>` — the running one: `runOf(id)` = its token's digest, null = not
   *  running ⇒ refused) and Task Groups (`group:<id>`). A conversation's grant from an earlier run is replaced. */
  function grant(name, subjects, { who = null, ip = null, by = 'user', runOf = () => null } = {}) {
    const entry = T.entryOf(String(name == null ? '' : name));
    if (!entry || !has(entry)) return named('not_found');
    const list = (Array.isArray(subjects) ? subjects : [subjects]).filter((s) => s != null).map(String);
    if (!list.length) return named('bad_args', 'name at least one conversation or task group');
    const badOne = list.find((s) => !T.SUBJECT_RE.test(s));
    if (badOne) return named('bad_args', `not a conversation or task group: "${clip(badOne)}"`);
    const { grants, bad } = readGrants();
    if (bad) return named(hold.held() ? 'vault_grants_unread' : 'failed', hold.words() || `${GRANTS_FILE} could not be read — nothing is written over it`);
    const t = now(), next = grants.slice(), added = [];
    for (const s of list) {
      let run = null;
      if (s.startsWith('session:')) { try { run = runOf(s.slice(8)) || null; } catch { run = null; } if (!run) return named('not_running', `the conversation ${clip(s.slice(8), 40)} is not running — a code is granted to a running conversation`); }
      if (next.some((g) => g.entry === entry && g.subject === s && g.run === run)) continue;
      for (let i = next.length - 1; i >= 0; i--) if (next[i].entry === entry && next[i].subject === s) next.splice(i, 1);
      const g = { id: `tg-${randomBytes(6).toString('hex')}`, entry, subject: s, at: t, by: clip(by, 60) || 'user', run };
      next.push(g); added.push(g);
    }
    if (!added.length) return { ok: true, added: [], already: true };
    if (next.length > GRANTS_MAX) return named('bad_args', `at most ${GRANTS_MAX} grants — take some back first`);
    try { writeGrants(next); } catch (e) { return named('failed', `${GRANTS_FILE} could not be written (${e.code || e.message})`); }
    for (const g of added) vault.audit('vault-totp-grant', { who: whoOf(who), ip, by: 'human', entry, subject: g.subject });
    return { ok: true, added: added.map((g) => publicGrant(g)) };
  }
  /** The ✕ on a grant chip. */
  function ungrant(id, { who = null, ip = null } = {}) {
    const { grants, bad } = readGrants();
    if (bad) return named(hold.held() ? 'vault_grants_unread' : 'failed', hold.words() || `${GRANTS_FILE} could not be read — nothing is written over it`);
    const g = grants.find((x) => x.id === String(id || ''));
    if (!g) return named('not_found');
    try { writeGrants(grants.filter((x) => x.id !== g.id)); } catch (e) { return named('failed', `${GRANTS_FILE} could not be written (${e.code || e.message})`); }
    vault.audit('vault-totp-ungrant', { who: whoOf(who), ip, by: 'human', entry: g.entry, subject: g.subject });
    return { ok: true };
  }
  /** row B-96a4 (主开发 r15843 / r15860): the codes a Task Group was given — `names` of their entries. Read with the vault locked too: the
   *  list is a plain file, no seed is opened. → {ok:true, names:[name]} | the hold's code and words while the list cannot be read */
  function groupHolds(groupId) {
    if (heldNow()) return named('vault_grants_unread', hold.words());
    const { grants, bad } = readGrants(), s = `group:${String(groupId)}`;
    if (bad) return named('vault_grants_unread', hold.words() || `${GRANTS_FILE} could not be read`);
    return { ok: true, names: [...new Set(grants.filter((g) => g.subject === s).map((g) => T.nameOfEntry(g.entry)))] };
  }
  /** row B-96a4: A DELETED TASK GROUP LEAVES THE LIST — every code it was given, in one write (all or nothing); a row this release cannot
   *  read is carried as it is (it grants nothing). Forgetting needs no key: a locked vault forgets too. One audit line a code, and the open
   *  Vault windows read the list again (the vault's ONE broadcast). → {ok:true, names} | a refusal, nothing written */
  function dropGroup(groupId, { who = null, ip = null } = {}) {
    if (heldNow()) return named('vault_grants_unread', hold.words());
    const { grants, bad } = readGrants(), s = `group:${String(groupId)}`;
    if (bad) return named('vault_grants_unread', hold.words() || `${GRANTS_FILE} could not be read — nothing is written over it`);
    const gone = grants.filter((g) => g.subject === s);
    if (!gone.length) return { ok: true, names: [] };
    try { writeGrants(grants.filter((g) => g.subject !== s)); } catch (e) { return named('failed', `${GRANTS_FILE} could not be written (${e.code || e.message})`); }
    for (const g of gone) vault.audit('vault-totp-ungrant', { who: whoOf(who), ip, by: 'human', entry: g.entry, subject: g.subject, why: 'group-deleted' });
    try { if (typeof vault.contentsChanged === 'function') vault.contentsChanged(); } catch (e) { log(`the open windows were not told of a deleted group's codes (${(e && (e.code || e.name)) || 'an error'})`); }
    return { ok: true, names: [...new Set(gone.map((g) => T.nameOfEntry(g.entry)))] };
  }
  /** The window's list: every two-step entry's name, when it was sealed, its grants (`live` = a conversation's grant whose run
   *  still runs — `live(grant)` from the wiring). Names only — never a value, never a run digest. */
  function list({ live = () => true } = {}) {
    const { grants, bad, lostAside } = readGrants();
    return { ok: true, state: vaultState(), ...(bad ? { grantsUnread: hold.words() || `${GRANTS_FILE} could not be read`, ...(String((hold.held() || {}).code || '') === 'torn bytes' ? { grantsTorn: true } : {}) } : {}), ...(lostAside ? { grantsLost: lostAside } : {}), entries: names().map((s) => ({ name: T.nameOfEntry(s.name), at: s.at || null, grants: grants.filter((g) => g.entry === s.name).map((g) => publicGrant(g, live)) })) };
  }

  // ── AN AGENT's door ──
  /** The code for `caller` = { conversationId, groups, run } (the vsst_'s conversation — the wiring's). ONE audit line per
   *  answer, refusals too: who, the entry, ok / the refusal's code — never a code. */
  function use(caller, name, { ip = null } = {}) {
    const entry = T.entryOf(String(name == null ? '' : name));
    const subject = caller && caller.conversationId ? `session:${clip(caller.conversationId, 200)}` : 'unknown';
    const done = (r, via = null) => { vault.audit('vault-totp-use', { by: 'agent', subject, entry: entry || clip(name, 130), ip, ok: !!r.ok, ...(r.ok ? { via } : { code: r.code }) }); return r; };
    if (!entry) return done(named('not_granted'));
    const { grants, bad } = readGrants(), conv = caller ? (caller.conv !== undefined ? caller.conv : caller.conversationId) : null;
    const whose = whoseOf(entry, { ids: [caller && caller.scope, conv], convs: [conv] });   // row B-f2ad: a seed it added under an id it had before
    if (bad) { const own = T.useVerdict({ grants: [], entry, caller, vaultState: vaultState(), owner: ownerOf(entry), whose }); if (!own.ok && ['not_granted', 'owner_unread', 'owner_not_shown'].includes(own.code)) return done(named(hold.held() ? 'vault_grants_unread' : 'failed', hold.words() || `${GRANTS_FILE} could not be read`)); }   // r3104 (a) + r3275 (2): the OWNER road (an agent's own seed) needs no grant and is answered as the release did; a road that needs a grant meets the hold's words — never «not granted»
    const v = T.useVerdict({ grants, entry, caller, vaultState: vaultState(), owner: ownerOf(entry), whose });   // owner: lane vault-agent-own (a seed it added itself)
    if (!v.ok) return done(v);
    const t = now(), k = subject;
    const mine = (usePace.get(k) || []).filter((x) => t - x < VI.REVEAL_PACE_MS && t >= x);
    const p = VI.codePaceVerdict(mine, t, T.USE_PACE_MAX);
    if (!p.ok) { usePace.set(k, mine); return done(p); }
    const r = withRecord(entry, codeOf);
    if (!r.ok) return done(r);
    mine.push(t); usePace.set(k, mine);
    if (usePace.size > 512) usePace.delete(usePace.keys().next().value);
    done({ ok: true }, v.grant.subject);
    return { ok: true, name: String(name), code: r.code, secondsLeft: r.secondsLeft, period: r.period };
  }

  /** lane browser-login (D3 — the owner, 2026-10-25: the login grant COVERS its paired two-step code): the CODE of `name` for a
   *  web login the browser-login door already admitted — the hub fills it through the kernel (the agent sees no code); ONE
   *  `vault-totp-use` line (via browser-login), paced like a conversation's own answers; never the seed. */
  function codeForLogin(name, { conv = null, ip = null, owners = null, convs = [] } = {}) {
    const entry = T.entryOf(String(name == null ? '' : name));
    const subject = conv ? `session:${clip(conv, 200)}` : 'unknown';
    const done = (r) => { vault.audit('vault-totp-use', { by: 'agent', subject, entry: entry || clip(name, 130), ip, ok: !!r.ok, ...(r.ok ? { via: 'browser-login' } : { code: r.code }) }); return r; };
    if (!entry) return done(named('not_found'));
    // lane vault-agent-own (the review): a login filled on its OWN road (no grant — the caller stored it) carries the caller's ids:
    // its paired code answers only when the caller owns that entry too; the login grant's D3 cover is for a GRANTED login
    // (row B-f2ad: `convs` = what the caller's conversation is called now: a seed it added under an id it had before is its own)
    if (Array.isArray(owners)) { const w = whoseOf(entry, { ids: owners, convs }); if (w !== 'own') return done(named(SB.REFUSED[w] || 'not_granted')); }
    const t = now(), k = subject;
    const mine = (usePace.get(k) || []).filter((x) => t - x < VI.REVEAL_PACE_MS && t >= x);
    const p = VI.codePaceVerdict(mine, t, T.USE_PACE_MAX);
    if (!p.ok) { usePace.set(k, mine); return done(p); }
    const r = withRecord(entry, codeOf);
    if (!r.ok) return done(r);
    mine.push(t); usePace.set(k, mine);
    done({ ok: true });
    return { ok: true, code: r.code, secondsLeft: r.secondsLeft };
  }
  return { _hold: hold, addEntry, agentAdd, view, drop, grant, ungrant, groupHolds, dropGroup, list, use, codeForLogin, GRANTS_FILE };   // addEntry, never `add(`: a For-you add site's name (test-user-todos-layout's census)
}

module.exports = { create, runOfToken, GRANTS_FILE };
