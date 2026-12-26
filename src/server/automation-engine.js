'use strict';
/**
 * VIBESPACE'S OWN AUTOMATION — the engine (ORCH; design q-046 L1, lane automation-keys-core). The rules are PURE
 * src/automation-keys.js; this file is the store, the vault entries, the audit, the first-use card and the verbs' doors.
 *
 *   · THE STORE data/automation-keys.json (0600, written whole by the store writer, off the loop): the keys' records
 *     (a sha256 DIGEST, never a value) and the grants. READ ONCE at the start through the store-read law, then the record in memory
 *     is the store (B-f276, r5716): a failed read or torn bytes are held on the family's hold, another shape (a later release's form,
 *     its version above this one's) held in place, both read again off the loop; a record the read cannot take is kept in its place
 *     by every write; a revoke while held is TAKEN through the vault (its value dropped at once) and settled at the first read whose
 *     vault record is in hand (r5832). A key's VALUE is the vault entry `apikey:<id>` and lives nowhere
 *     else: `mint` seals it and forgets it; nothing here returns it (the Vault window's reveal is the one road out, to hand
 *     to an outside party — src/server/vault-contents.js, audited `vault-reveal`).
 *   · ON THE DISK, OR NOT GIVEN (row B-574d, 主开发 r17761; the law of grants-store.js, whose door before every /api route holds this store's answers too: GS.note). Memory has a change
 *     at once and every door judges by it; the answer of the request that asked goes out behind the landing. A disk that refuses it, or does not answer within the bound: what was
 *     GIVEN is taken back (takeBack: a new key and its value, a grant, what an edit widened), what was TAKEN AWAY stands and is written by itself. A grant for one call is spent ON THE DISK
 *     before anything runs. When a key was last used is nobody's act: it goes with the next write, at the latest USE_BEAT_MS later, and at the hub's stop (the writer's own).
 *   · GRANTS are a PERSON's: the window's 授权给… and the answer to the first-use card (both cookie routes). An agent's
 *     session token never writes one (src/routes/automation.js refuses every bearer on those doors).
 *   · `use({caller, verb, args, want})` = ONE judgment on the hub (PURE useVerdict over the caller's session, its Task
 *     Groups, the key's scope and the vault's state), then the verb, then ONE audit line (data/automation-audit.jsonl, by its one appender, in the order the acts came,
 *     0600: {at, key, subject, verb, args — names and ids only, ok, code}). An existing key with no grant for the caller
 *     files ONE urgent For-you card per (key, subject) — 允许一次 / 一直 / 拒绝, 60 s, then refused; a refusal quiets the
 *     pair 10 minutes; the item and the ask are ONE state (hub-act-ask's discipline) — and the call waits for it.
 *   · THE VAULT LOCKED ⇒ every use answers 423 `vault_locked`, every use waiting on a card too (`onLock`); nothing is cached
 *     across a lock and `onOpen` warms nothing (a use never needs a value: the grant table decides). A lock also spends every
 *     once-grant no call spent (lane vault-manual-and-lock — the lock ends every one-time grant).
 *   · THE VERBS are the closed table's (PURE SCOPES); `verbs` maps the WIRED ones to their server-side doors (L1:
 *     conversations.rename — src/server/conversation-ops.js); every other verb answers 501 `verb_not_wired` (L2 wires them).
 *   · THE LIMITS (lane automation-open-limits — the q-048 verify's M2): a conversations.open is judged against its key's
 *     limits (PURE openLimitsVerdict) over the EFFECTIVE open — the folder's real path (`openFacts.realpath`), the default
 *     account and model the spawn would use (`openFacts.defaults(backend)`) — AFTER the grant and BEFORE the grant is spent,
 *     the spend authorizer runs and anything spawns; the refusal is audited with its code and names the key's limits. An
 *     open its key may not make files no first-use card. 边界… (`save`, a person's door) sets them.
 *   · `default` IS NOT A CAP (lane automation-open-permission-resolve — q-049 M2): an open that names no permission mode runs
 *     under the CLI's own setting, so `limitsJudge` RESOLVES it (`openFacts.permissionDefault(cwd, backend)` — the hub wires
 *     src/server/permission-rules.js resolveDefaultMode; nothing is required here) for the REAL folder the folder judge
 *     passed, AFTER that judge (the project layer follows the cwd; a folder outside the roots reads no config), and the
 *     RESOLVED mode must be in the key's list (PURE permissionResolvedVerdict) — else `permission_not_allowed` naming the
 *     mode and the layer. A read that throws refuses too (fail closed); no resolver wired = the harness's own, as before.
 *   · B-dbba: an open's first-use card says WHAT it would open — the name the caller gave and the folder (the name rides
 *     the create frame's `sessionName`, src/conversation-spec.js wireOf, so the conversation carries it from the start).
 *   · 编辑… (lane key-folder-picker-all — the owner 2026-10-21: a verb a later release added could not be given to a key
 *     minted before it): `edit(keyId, {scopes, limits})` = the SAME rules (PURE editPlan: mintPlan's scopesPlan + limitsPlan)
 *     and the SAME store write as 铸造…; the value, the digest and the grants never change. A verb removed is refused from
 *     the next call (`verb_not_in_scope`, by name); a verb added rides the key's existing grants (a grant is per key ×
 *     conversation) — no new card. Audited `key.scopes` («scopes changed by the owner: +… -…») and `key.limits`. An open's
 *     card names the key's folders too (「所有路径」 for `/`).
 *   · THE MAINTAINER KEY (lane fleet-feedback-marks): `useMaintainer({token, verb, args})` — PURE maintainerVerdict over
 *     the instance's env sha (`maintainerSha()`, VIBESPACE_MAINTAINER_KEY_SHA; the compare is pairing-token's
 *     tokenMatches), then the verb's OWN door with the maintainer as its caller (reach: the instance) — no store row, no
 *     grant, no card, no vault entry, so the lock does not stop it. ONE audit line, subject `maintainer` (a mark's note:
 *     «marked handled by the maintainer key · 2.369.NNN»); an unknown key is answered `maintainer_key_unknown`, not audited
 *     (the agent door's own rule for an unknown token).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const A = require('../automation-keys.js');
const SA = require('../spend-authorizer.js');   // B-ef83 unit 1 (ii): the family «the gate could not judge»
const { agentSpendWords } = require('../spend-words.js');   // B-ef83 unit 2 (r4696): THE ONE DOOR
const { tokenMatches } = require('../pairing-token.js');   // lane fleet-feedback-marks: the maintainer key's sha, compared in constant time
const GM = require('../grant-model.js');   // lane grants-unify: THE grant model (admits)
// lane lg-group-parents U3d (its read, 3): a caller's lineage as the model reads it — none (undefined / null: no lineage handed), a
// list, or anything else as handed: the model reads that as unreadable, never as «no parents»
const lineageIn = (x) => (x == null ? [] : Array.isArray(x) ? x.map(String) : x);
/** the living Task Groups an ask was filed with (`q.groups`: `group:<id>`; one may be a mark, an archived group that only leaves out: row B-96a4) — what its card names and its answer can give */
const groupIdsOfAsk = (q) => GM.livingOf((q.groups || []).map((x) => String(x).slice('group:'.length)));
const { addressableId, begunIdOf } = require('../claude-lock-capture.js');   // THE predicate of a conversation's own id (a waiting fork carrying its source's is nobody's address); and of the one a window's own start began
const { conversationOf } = require('../task-membership.js');   // the bare id of a session key
const { goneOn } = require('../window-standing.js');   // row B-0848: a terminal whose program went on with another conversation
const TL = require('../team-line.js');   // PURE: what a team's worker may do without asking, held against what the person confirmed (row B-5418 M4)
const TK = require('../team-key.js');   // PURE: what is a ready-made team's matter, and which key it rides (row B-5418)
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // r5716 (1): the store's read again OFF the loop, on its ladder, one read out at a time   // B-f276 (主开发 r5680): the store-read law's answer — missing, unreadable, corrupt (torn or another shape), data
const { rowGives } = require('../grant-save.js');   // PURE (row B-708a): what a row saved whole would give
const LS = require('../list-stamp.js');   // PURE (row B-acf4): a list saved whole is saved over the one its page read
const GS = require('./grants-store.js');   // lane grants-unify: a grant's WHO and REACH are rows of the ONE grants store
const { journal } = require('../device-audit.js');   // the one appender of a file of lines
const VB = require('../vault-blocked.js');   // PURE: a refusal's actor name (lane vault-locked-refusal-notice)

const ACTION_TYPE = 'automation-ask';
const SETTLED_MAX = 256, RECENT_MAX = 512, AUDIT_READ_MAX = 2000;
const USE_BEAT_MS = 5 * 60_000;   // how long the time a key was last used may wait in memory for a write of the list
const sha256 = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const named = (code, why = null, extra = {}) => ({ ok: false, code, ...(why ? { why } : {}), ...extra });

/**
 * @param {object} o
 * @param {string} o.dataDir
 * @param {object} o.vault       src/server/vault-engine.js (state, secretPut, secretDrop, onLock)
 * @param {object} [o.userTodos] the For-you store (the first-use card)
 * @param {(token: string) => ({conversationId, sessionKey, name, live, groups: string[]} | null)} [o.callerOf]  a vsst_ → its conversation
 * @param {Object<string, (args: object, ctx: object) => (object|Promise<object>)>} [o.verbs]  the wired verbs' doors
 */
function create({ dataDir, vault, userTodos = null, verbs = {}, now = () => Date.now(), log = () => {}, randomBytes = crypto.randomBytes, grants: grantsStore = null,
  timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h) }, openFacts = {}, attention = null,
  maintainerSha = () => process.env[A.MAINTAINER_SHA_ENV], groupNameOf = null, archivedIds = null, namesNow = null, rowsStand = () => true, askBegun = null, groupsNow = null, told = null, writer = null, teams = null, liveSessions = null } = {}) {   // writer: a suite's own store writer (the hub's by default). liveSessions (row B-5418): () → the live map once the start has taken back what ran before it, null until then; not wired: the map of the last pass. teams (row B-5418): src/server/team-facts.js over the Task Group store; null = no team stands on this hub. told (row B-acf4): what the Vault window draws of the keys has changed (every open one reads again). row B-96a4: groupsNow = tasks.grantGroupsOf (a list taken before a wait, as the store decides it now). archivedIds: the conversations set aside, a Set of bare ids; null / a throw = that list cannot be read (the opened rows' bound). namesNow: [{ id, at }] → what each is called now, in that order; null / a throw = not known yet (the opened rows' one catch-up a start)   // the chain's cure (B): + groupNameOf (tasks.lineageNameOf)   // lane fleet-feedback-marks: the instance's maintainer key, by its sha
  if (!dataDir || !vault) throw new TypeError('automation-engine: dataDir and vault are required');
  // lane automation-open-limits: the facts an open's limits are judged over — a folder's real path (null = missing) and the
  // hub's defaults for what an open does not name (the wiring hands the account store's and the instance's)
  // 2.369.359 (userW's agent, on 2.369.357 → .358): the folder judge read the real path SYNC on the main thread; under
  // mounts.mainThreadSyncGuard (2.369.350) a folder on a storage mount threw EVSMOUNTSYNC ⇒ null ⇒ «does not exist» ⇒
  // cwd_outside_roots for EVERY mounted folder (the key's own roots sat on the mount too). The real paths of the cwd AND the
  // key's roots are read OFF the main thread and BOUNDED (the hub wires the SafeFs worker's `realpath`; the default is
  // fs.promises — the threadpool, never the loop) BEFORE the PURE judge, which then reads a memo: no fs call of its own. A
  // missing folder is null (the judge says «does not exist»); one that cannot be read (a mount that did not answer in
  // REALPATH_MS, a refusal) is a NAMED refusal saying so — never «does not exist».
  const REALPATH_MS = Number.isFinite(Number(openFacts.realpathMs)) && Number(openFacts.realpathMs) > 0 ? Number(openFacts.realpathMs) : 8000;
  const realpathAsync = typeof openFacts.realpathAsync === 'function' ? openFacts.realpathAsync : (p) => fs.promises.realpath(p);
  const MISSING = new Set(['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG']);
  async function realpathsOf(paths) {
    const memo = new Map();
    await Promise.all([...new Set(paths.filter((p) => typeof p === 'string' && p))].map(async (p) => {
      let timer = null;
      const bound = new Promise((resolve, reject) => { timer = setTimeout(() => reject(Object.assign(new Error(`no answer in ${REALPATH_MS / 1000} s`), { code: 'ETIMEDOUT' })), REALPATH_MS); });   // the bound keeps the loop alive until it fires: a judgment in flight is work, never a stray timer
      try { const r = await Promise.race([realpathAsync(p), bound]); memo.set(p, typeof r === 'string' ? r : null); }
      catch (e) {
        if (e && MISSING.has(e.code)) { memo.set(p, null); return; }
        throw Object.assign(new Error(`the real path of "${String(p).slice(0, 200)}" could not be read (${String((e && e.message) || e).slice(0, 160)})`), { code: 'realpath_unreadable', path: p });
      } finally { clearTimeout(timer); }
    }));
    return memo;
  }
  const FILE = path.join(dataDir, A.STORE_FILE), AUDIT = path.join(dataDir, A.AUDIT_FILE), W = () => writer || require('../store-writer.js').storeWriter();
  if (W().pending(FILE)) W().flushSync([FILE], { waitedBy: 'automation-keys.json, an engine made again in this process' });   // (never in a hub: it makes this engine once)
  // lane grants-unify: a grant's WHO (door automation-key-use) and its REACH (door automation-key-reach) are rows of the ONE grants
  // store, resource = the grant's id; the record here keeps only what is no who (key, mode, stamps, a spent once)
  const grantsOf = typeof grantsStore === 'function' ? grantsStore : () => grantsStore || GS.forDir(dataDir);
  let frozen = new Map();   // grant id → its record as read (a pre-unify record's own `subject` / `reach` stay on disk one release, unread)
  const asks = new Map();      // askId → {askId, keyId, keyName, subject, sessionKey, who, verb, askedAt, waiters, todoId, timer}
  const byPair = new Map();    // `${keyId}|${subject}` → askId (ONE card per pair)
  const quiet = new Map();     // pair → until (a refusal / an expiry quiets it 10 minutes)
  const saidNo = new Set();   // `<key> <subject>`: a person refused that conversation's own ask for the key, or put its card away, since this start of the hub (row B-604a: what a start ticked before that is not given over it: keyStands)
  let noHeard = null;          // (key, conversation): a person pressed Deny on it (row B-3fdf: what a start ticked for it is taken back by that, for good: src/server/start-ticks.js hears). A card put away (done, dismissed, all of them seen) is no such word
  let noTakes = null;          // (key, conversation) → would that Deny take anything back? The card says so then, before it is pressed
  const settled = new Map();   // askId → 'settled' | 'expired' (a second answer says which)

  // ── THE STORE ──
  // B-f276 (r5680): the store's shape — every form ever written: an object with a list of keys; its grants and opened rows lists
  // when present (the first form had no opened rows)
  const STORE_FORM = 1;   // r5832 (4): this release's own form; a record whose version is above it is ANOTHER SHAPE (held in place), even with a list
  const KEYS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.v === undefined || (typeof v.v === 'number' && v.v <= STORE_FORM)) && Array.isArray(v.keys) && (v.grants === undefined || Array.isArray(v.grants)) && (v.opened === undefined || Array.isArray(v.opened));
  let grantsHeldSaid = false;   // r3074 (1): the grants file's hold said ONCE (a use reads at every call)
  // r5716 (1) THE LOOP: NOTHING SYNCHRONOUS ON THE HUB's LOOP AGAINST THE DATA FOLDER. The release (and 2.369.423) read the file at
  // every call — a use and its re-reads, the keys' list, keysFor, mayUseFor, a key's audit, an edit — on the hub's loop, and while
  // the record was held each call read again with no pace and said one journal line a call. The file is read ONCE, at the start
  // (the family's one start read); from then on the record in MEMORY is the store (this engine is its one writer: every write sets
  // it), and a hold reads the file again OFF the loop on store-read's ladder (30 s doubling to 5 min), ONE read out at a time, its
  // journal line said once a hold. THE FORMS a read meets (B-f276, 主开发 r5680):
  //   not there                   → no keys (the only «empty»)
  //   the store's shape           → its records
  //   ANOTHER SHAPE (bytes that PARSE to something that is not the store: most likely a LATER release's form, met by a hub moved
  //                                 back one release — 主开发 r5722) → HELD IN PLACE: never kept aside, never started empty, never
  //                                 written over; every door refuses by name; read again off the loop on store-read's ladder (one
  //                                 read out), lifted when the file holds the store's shape again — the later release back, its
  //                                 rows untouched. Its journal line once a hold
  //   TORN (bytes that do NOT parse) → the family's law (src/store-read.js): HELD while its bytes are copied aside ONCE, off the
  //                                 loop and byte for byte (a copy of the same bytes already beside it is their copy), then the
  //                                 store starts empty — the person told where the copy is (the family's one notice); no copy ⇒
  //                                 it stays held
  //   a read that FAILED          → HELD; read again on the ladder
  // A held record answers bad: the one writer refuses, every door refuses by name, the list carries the hold
  const CAUSE = Object.freeze({ 'torn bytes': 'its bytes do not parse — they are kept aside, then it starts empty', 'torn bytes, not copied': 'its bytes do not parse and could not be kept aside' });
  const causeOf = (f) => (f && (CAUSE[f.code] || f.code)) || 'unreadable';
  const FORM_WORDS = 'data/automation-keys.json could not be read (not the expected shape)';
  let rec = null;   // the store as last read or written (null: none — no keys)
  // the family hold (a failed read, torn bytes): it takes anything that PARSES as an answer — the store's shape is judged at its lift,
  // so a read again that meets another shape is handed to the form hold below, never kept aside (`parsedNull`: the JSON value null
  // parses too — a lift with no value is told from «not there» by it)
  let parsedNull = false;
  // r5716 (3) THE LOGS' LAW FOR ONE RECORD: what the read cannot take is KEPT IN ITS PLACE by every write, as it was read, and never
  // admitted — a key whose record does not parse (its id damaged); a grant or an opened row that does not parse, or that names a key
  // this release does not admit; and inside an admitted key, a verb, a field or a limit this release does not know (the key is
  // admitted with what it knows — fail closed). The release's normalizer trimmed them and the next write put the trimmed record back
  const KEPT = new WeakSet();       // the raw records the last read could not take (an object; a raw non-object is kept by its type)
  const OPENED_NORM = new WeakMap(); // an admitted opened row as read → its normalized row (the write puts the raw back when unchanged)
  const OPENED_WAS = new WeakMap();  // an opened row that followed its conversation → the row it was: the write finds its place by it, whichever of its two ids moved
  let keptSaid = false;
  // THE WAY TO THE DISK (row B-574d): `rec` is the document in memory and what each write puts down, whole. Beside it: the one the disk has, the one on its way there with the number of the
  // last change in it, and those whose write was lost with the writer's thread (one of them may stand there) till the next one lands
  let seq = 0, landedSeq = 0, diskDoc = null, air = null, cuts = [];   // cuts: { seq, key }, a key as each change that took something off it left it, till that has landed (takeBack)
  const asked = new Set();   // the acts whose request waits for its answer (hear)
  const takeIn = (doc) => { rec = diskDoc = doc || null; cuts = []; landedSeq = seq; };   // what a read of the file gave
  const sameJ = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const isObj = (r) => !!r && typeof r === 'object' && !Array.isArray(r);
  /** an admitted key as the write puts it: the record as read, each field this release changed set (a field it left alone stays as
   *  read — a later release's verb in its scopes, a limit it does not know, a field it never names) */
  function keptKey(raw, base, k) {
    const out = { ...raw };
    for (const f of Object.keys(k)) {
      if (sameJ(k[f], base[f])) continue;
      if (f === 'scopes') { const extra = (Array.isArray(raw.scopes) ? raw.scopes : []).filter((v, i, a) => !A.VERBS.includes(v) && a.indexOf(v) === i); out.scopes = [...k.scopes, ...extra]; continue; }
      if (f === 'limits' && isObj(raw.limits)) { out.limits = { ...Object.fromEntries(Object.entries(raw.limits).filter(([n]) => !A.LIMIT_FIELDS.includes(n))), ...k.limits }; continue; }
      out[f] = k[f];
    }
    return out;
  }
  /** THE DOCUMENT a write puts down: walks the store as read (`rec`) in its order — a record it could not take stays in its place as
   *  read; an admitted one is written as it stands now (or left out: an act removed it, or it had ended); what is new comes after */
  function docOf(next, opened, landed = []) {   // `landed`: [the row as the document holds it, the row in memory], for the writer once the file is down
    const take = (list, pick) => { const q = new Map(); for (const x of list) { const id = pick(x); if (!q.has(id)) q.set(id, []); q.get(id).push(x); } return (id) => { const a = q.get(id); return a && a.length ? a.shift() : null; }; };
    const R0 = isObj(rec) ? rec : null;
    const keys = [], usedK = new Set(), nextK = take(next.keys, (k) => k.id);
    for (const r of R0 && Array.isArray(R0.keys) ? R0.keys : []) {
      const b = A.keyOf(r);
      if (!b) { keys.push(r); continue; }   // cannot be taken: kept in its place, never admitted
      const k = nextK(b.id);
      if (k) { keys.push(keptKey(r, b, k)); usedK.add(k); }
    }
    for (const k of next.keys) if (!usedK.has(k)) keys.push(k);
    const grants = [], usedG = new Set(), nextG = take(next.grants, (g) => g.id);
    for (const r of R0 && Array.isArray(R0.grants) ? R0.grants : []) {
      if (!isObj(r) || KEPT.has(r)) { grants.push(r); continue; }
      const g = nextG(r.id);
      if (g) { grants.push(recordOf(g)); usedG.add(g); }
    }
    for (const g of next.grants) if (!usedG.has(g)) grants.push(recordOf(g));
    const outO = [], usedO = new Set(), wasOf = (x) => OPENED_WAS.get(x) || x, byWas = new Map(opened.map((x) => [wasOf(x), x]));
    const onFile = R0 && Array.isArray(R0.opened) ? R0.opened : [], theirs = new Set(onFile.map((r) => (isObj(r) ? OPENED_NORM.get(r) : null)).filter((n0) => byWas.has(n0)).map((n0) => byWas.get(n0)));   // a row one of them holds is no other's
    for (const r of onFile) {
      if (!isObj(r) || KEPT.has(r)) { outO.push(r); continue; }
      const n0 = OPENED_NORM.get(r) || A.openedOf(r), mine = byWas.get(n0);
      const e = mine && !usedO.has(mine) ? mine : opened.find((x) => { const w = wasOf(x); return !usedO.has(x) && !theirs.has(x) && n0 && w.keyId === n0.keyId && ((w.webuiId && w.webuiId === n0.webuiId) || (!w.webuiId && w.conversationId && w.conversationId === n0.conversationId)); });
      if (!e) continue;   // left out by the bound (OPENED_MAX), as the release did
      usedO.add(e);
      if (sameJ(e, n0)) { outO.push(r); landed.push([r, e]); } else { const o = { ...r }; for (const f of Object.keys(e)) if (!sameJ(e[f], n0 && n0[f])) o[f] = e[f]; outO.push(o); landed.push([o, e]); }
    }
    for (const x of opened) if (!usedO.has(x)) { outO.push(x); landed.push([x, x]); }
    return { ...(R0 || { v: 1 }), keys, grants, opened: outO };   // the document's own fields kept as read (its form's version too)
  }
  const keysHold = HOLD.create({
    file: FILE, valid: (v) => { if (v === null) parsedNull = true; return true; }, code: 'automation_unread', aside: (mark) => `${FILE}.corrupt-${mark}`,
    words: (f) => `data/automation-keys.json could not be read (${causeOf(f)})`,
    log: (line) => log(line),
    onLift: (v, facts) => {   // lifted: the records back (v), none (the file gone, or its torn bytes kept aside) — or another shape: held in place
      const wasNull = parsedNull; parsedNull = false;
      if ((v !== null && !KEYS_SHAPE(v)) || (v === null && wasNull && !(facts && facts.setAside))) { formHold(); db = heldRecord(); return; }
      takeIn(v); settleOwed = true; db = read(); cardsAgain();   // r5716 (2): the lift settles every key whose vault value is gone
    },
  });
  // THE FORM HOLD (another shape, held in place): its own small ladder on store-read's delays, one read out at a time, said once
  let formHeld = null, formTries = 0, formTimer = null, formBusy = false, formSaid = false;
  function formHold() {
    if (!formHeld) formHeld = { since: now() };
    if (!formSaid) { formSaid = true; log('automation-keys.json is another shape than this release reads (a later release\'s form?) — held as it is: nothing is written over it, changes to it are refused, and it is read again off the main loop'); }
    armForm();
  }
  function armForm() {
    if (!formHeld || formTimer) return;
    formTimer = setTimeout(() => { formTimer = null; formAgain().catch((e) => { log(`automation-keys.json: a read again failed: ${(e && e.message) || e}`); armForm(); }); }, SR.retryDelay(++formTries));
    if (formTimer.unref) formTimer.unref();
  }
  /** ONE read again of a file held for its shape, off the loop (the ladder's, or a suite's) → true when lifted */
  async function formAgain() {
    if (!formHeld) return false;
    armForm();   // the next try armed first: a try that meets one in flight, or a read that fails, never ends the tries
    if (formBusy) return false;
    formBusy = true;
    let a;
    try { a = SR.storeAnswer(await fs.promises.readFile(FILE, 'utf8').then((text) => ({ text }), (error) => ({ error })), { valid: KEYS_SHAPE }); }
    finally { formBusy = false; }
    if (!formHeld) return false;
    if (a.state === 'corrupt' && a.why === 'not the expected shape') return false;   // another shape still: it stays held in place
    const was = formHeld;
    formHeld = null; formTries = 0; formSaid = false; if (formTimer) { clearTimeout(formTimer); formTimer = null; }
    if (a.state === 'data' || a.state === 'missing') {
      takeIn(a.state === 'data' ? a.value : null); settleOwed = true; db = read(); cardsAgain();
      log(`automation-keys.json read again (held since ${new Date(was.since).toISOString()}, another shape): ${a.state === 'data' ? 'its records are back' : 'the file is gone — it starts empty'}`);
      return true;
    }
    keysHold.start(a);   // torn now (the family's law) or a read that failed (the family's ladder)
    db = heldRecord();
    return false;
  }
  /** r5889 (2): the keys as every reader sees them — a key whose revoke is taken IS revoked from that
   *  moment, in memory: listed revoked, never usable, never picked, no reveal door — until the settle writes it on file */
  const keysSeen = () => (taken.size ? db.keys.map((k) => (taken.has(k.id) && !k.revokedAt ? { ...k, revokedAt: taken.get(k.id).at } : k)) : db.keys);
  const TAKEN_WHY = 'this key was revoked — its revoke was taken while the key list could not be read, and it is written when the list reads';
  const heldRecord = () => ({ keys: [], grants: [], opened: [], bad: true, badWhy: formHeld ? FORM_WORDS : (keysHold.words() || 'data/automation-keys.json could not be read') });
  /** THE START's ONE READ (sync, at the engine's creation — the family's form) through the store-read law */
  function readDisk() {
    // B-f276 (主开发 r5680, the store census's last WRITTEN OVER store): THE READ UNDER THE STORE-READ LAW. Only «not there» is no keys.
    // The words carry the error's own code, never its message (a path)
    let r0; try { r0 = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { r0 = { error }; }
    const a0 = SR.storeAnswer(r0, { valid: KEYS_SHAPE });
    if (a0.state === 'data') { takeIn(a0.value); return hydrate(); }   // (the settle below runs at the first read — `db` is not bound yet)
    if (a0.state === 'missing') { takeIn(null); keysHold.start(a0); return hydrate(); }   // (its first write is then an exclusive create: a file that appeared since is never written over, but held and read)
    if (a0.state === 'corrupt' && a0.why === 'not the expected shape') { formHeld = { since: now() }; formHold(); return heldRecord(); }   // r5722: held in place
    keysHold.start(a0);   // held: unreadable ⇒ read again on the ladder; torn ⇒ its bytes kept aside once, then empty
    return heldRecord();
  }
  /** THE RECORD, from memory: the store as last read or written, its grants hydrated from the grants store (no disk read) */
  let lastGood = null;   // what was last read or written well: while the file cannot be read it still says whom a team's key had opened (row B-5418, maybeWorker)
  function read() {
    if (keysHold.held() || formHeld) return heldRecord();
    const r = hydrate(); if (!r.bad) lastGood = r;
    return !r.bad && settleOwed ? settleGone(r) : r;   // r5716 (2): a load settles every key whose vault value is gone, before any use
  }
  // r5716 (2) / 主开发 r5722 (2): A REVOKE DURING A HOLD IS REMEMBERED — durable through the vault. A revoke taken while the record could
  // not be read dropped the key's value from the vault at once; the first read after every load (the start, a lift) settles each
  // key whose value is gone and that carries no revokedAt as REVOKED (its grants' rows dropped, its cards settled, one audit line),
  // before any use is admitted. A vault never set up settles nothing (no value was ever there to be gone)
  let settleOwed = true;
  /** the first-use cards of a start that could not read the list, or the grants it names (reconcile): asked again once it can */
  let cardsWait = false;
  function cardsAgain() { if (!cardsWait || db.bad) return; cardsWait = false; const n = reconcile(); if (n) log(`${n} first-use card(s) from before the restart ended, now that the list reads`); }
  const taken = new Map();   // keyId → { by, at }: the revokes taken while held (their audit lines name it)
  // r5832 (the cure round's MUST): A VALUE IS GONE ONLY WHEN THE VAULT's RECORD IS IN HAND AND DOES NOT NAME IT. While the vault's own
  // record is not in hand (held for a failed read, damaged, not read yet, never set up) NOTHING is settled and what is owed stays owed
  // (the flag, the taken ids): its names list would be empty, not unknown. No use is admitted meanwhile — use() refuses unless the vault
  // is UNLOCKED (`if (vaultState() !== 'unlocked') return done(…)`, before its `db = read()`), and a record not in hand never unlocks;
  // the first read after the vault's lift settles before that use goes on. A LOCKED vault whose record was read settles (its names are
  // the sealed record's). (2): the keys are revoked in memory at once and the store writer brings that to the disk, by its own tries, never at the
  // pace of calls (row B-574d). (3): what a load settles
  // that no person revoked (a value lost another way) is said ONCE to the person (the vault's For-you notice: the count and the names)
  const TAKE_NOTE = 'taken while automation-keys.json could not be read';
  const SETTLED_NOTE = 'the revoke taken while automation-keys.json could not be read, written on file', REVOKED_NOTE = 'a person\'s revoke of before this start, written on file';
  const TAKES_TAIL = 1 << 20;   // the audit's last MiB: a take is settled at the next load, long before a MiB of lines
  /** r5889 (1): the takes on file — the audit's tail read OFF the loop (one bounded read) → Map keyId → { by, take } of a person's revokes naming `ids`: one taken while the list could not be
   *  read, and one whose list was not on the disk yet as the hub ended (its value had left the vault: row B-574d) */
  // r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): the audit's tail not read whole is UNREAD —
  // distinct from «no take on file»: a revoked key with no take in memory is then said «unknown», never a lost value
  const TAKES_UNREAD = Object.freeze({ unread: true });
  async function takesOf(ids) {
    const out = new Map();
    let fh = null;
    try {
      fh = await fs.promises.open(AUDIT, 'r');
      const st = await fh.stat(), len = Math.min(st.size, TAKES_TAIL), buf = Buffer.alloc(len);
      let got = 0;
      while (got < len) { const { bytesRead } = await fh.read(buf, got, len - got, st.size - len + got); if (!(bytesRead > 0)) break; got += bytesRead; }
      if (got < len) { log(`the audit's takes were not read whole (${got} of ${len} bytes) — a revoked key with no take in memory is said «unknown», never a lost value`); return TAKES_UNREAD; }
      for (const line of buf.toString('utf8').split('\n')) {
        if (!line.includes('"key.revoke"')) continue;
        let j = null; try { j = JSON.parse(line); } catch { continue; }
        if (j && j.verb === 'key.revoke' && j.ok === true && ids.has(j.key) && !['vault', 'unknown'].includes(j.by)) out.set(j.key, { by: j.by || 'user', take: j.note === TAKE_NOTE });
      }
    } catch (e) { if (!(e && e.code === 'ENOENT')) { log(`the audit's takes could not be read back (${(e && e.code) || e}) — a revoked key with no take in memory is said «unknown», never a lost value`); return TAKES_UNREAD; } }
    finally { if (fh) await fh.close().catch((e) => log(`the audit file did not close after its takes were read (${(e && e.code) || e})`)); }
    return out;
  }
  /** THE OTHER WAY ROUND (主开发 r17825): a value in the vault that no row of the list names. A key's value is on the disk as it is made and its row a moment later; a hub that is killed between the two leaves a value nobody was ever shown,
   *  which no window lists. Dropped at a load, where the list was read from its file and nothing of it is owed. WHAT IS DROPPED CANNOT BE TAKEN BACK (主开发 r17894), so only a value sealed after the newest key of the list was
   *  made, which is what such a hub leaves: an older one is a key of a list that was torn, and lives again with the file a person mends. And none at all where a row does not say, whole, whose it is and when it was made */
  function dropUnnamed(entries) {
    const rows = diskDoc && seq === landedSeq && isObj(rec) && Array.isArray(rec.keys) ? rec.keys : [];
    if (!rows.length || !rows.every((k) => isObj(k) && A.KEY_ID_RE.test(k.id) && Number.isFinite(k.createdAt))) return;
    const has = new Set(rows.map((k) => k.id)), newest = rows.reduce((t, k) => Math.max(t, k.createdAt), 0), no = []; let n = 0;
    for (const { name, at } of entries) {
      const id = A.keyIdOfEntry(name); if (!id || has.has(id) || !(at > newest)) continue;
      let d = null; try { d = vault.secretDrop(name); } catch (e) { d = { code: e && e.code }; }
      if (d && d.ok) n++; else no.push((d && d.code) || 'an error');
    }
    if (no.length) log(`${no.length} value${no.length === 1 ? '' : 's'} of automation keys in the vault that no key of automation-keys.json names could not be dropped (${[...new Set(no)].join(', ')}): the next start tries again`);
    if (n) log(`${n} value${n === 1 ? '' : 's'} of automation keys in the vault that no key of automation-keys.json names ${n === 1 ? 'was' : 'were'} dropped (a hub that ended as a key was made)`);
  }
  const recordInHand = () => { try { return typeof vault.recordInHand === 'function' ? !!vault.recordInHand() : vault.state() === 'unlocked'; } catch { return false; } };
  function settleGone(r) {
    if (!recordInHand()) return r;   // the vault's record not in hand: nothing settled, everything owed stays owed
    let entries = null;
    try { if (typeof vault.secretNames === 'function') entries = (vault.secretNames() || []).filter(Boolean); } catch { entries = null; }
    if (!entries) return r;   // the names cannot be listed: owed, as above
    const names = new Set(entries.map((e) => e.name));
    dropUnnamed(entries);
    const gone = r.keys.filter((k) => !k.revokedAt && !names.has(A.entryOf(k.id)));
    for (const [id] of taken) if (!r.keys.some((k) => k.id === id)) log(`the revoke taken for ${id} names no key automation-keys.json holds — nothing to revoke`);
    settleOwed = false;
    if (!gone.length) { taken.clear(); return r; }
    const ids = new Set(gone.map((k) => k.id)), t = now();
    const goneGrants = r.grants.filter((g) => ids.has(g.keyId));
    db = r;
    write({ keys: r.keys.map((k) => (ids.has(k.id) ? { ...k, revokedAt: t } : k)), grants: r.grants.filter((g) => !ids.has(g.keyId)) });
    { const w = GS.unasked(() => dropRows(goneGrants, 'vault')); if (!w.ok) log(`the grants' rows of ${gone.length} revoked key(s) could not be removed (${w.code}) — the keys are revoked all the same`); }
    for (const q of [...asks.values()]) if (ids.has(q.keyId)) settle(q, 'denied', { why: 'revoked' });
    // r5889 (1): a key with no take IN MEMORY may still be a person's revoke taken before a restart — its take is in the audit; the takes
    // are read back OFF the loop (the audit's tail, bounded) before a loss is said, so a revoke made on purpose is never told as a loss
    const inMem = new Map(taken);
    taken.clear();
    const sayAll = (takesOnFile) => {
      const unread = !!(takesOnFile && takesOnFile.unread);   // r7308: the takes on file were not read whole
      const lost = [], unknown = [];
      for (const k of gone) {
        const tk = inMem.get(k.id), filed = !unread && takesOnFile && takesOnFile.get(k.id);
        const byPerson = !!tk || !!filed;
        if (!byPerson && unread) { unknown.push(k); audit({ keyId: k.id, subject: 'owner', verb: 'key.revoke', ok: true, by: 'unknown', note: 'its take could not be read back' }); continue; }   // r7308: never told as a loss
        if (!byPerson) lost.push(k);
        audit({ keyId: k.id, subject: 'owner', verb: 'key.revoke', ok: true, by: byPerson ? (tk && tk.by) || (filed && filed.by) || 'user' : 'vault', note: !byPerson ? 'its value had left the vault' : filed && !filed.take ? REVOKED_NOTE : SETTLED_NOTE });
      }
      log(`automation-keys.json: ${gone.length} key(s) revoked at the read — ${lost.length} whose values had left the vault${gone.length - lost.length - unknown.length > 0 ? `, ${gone.length - lost.length - unknown.length} a revoke taken while the list could not be read` : ''}${unknown.length ? `, ${unknown.length} not known (the audit's takes not read whole)` : ''}`);
      // (3): a value lost another way (no person's revoke): said ONCE to the person, the count and the names (scripts stop working)
      if (lost.length && attention && typeof attention.keysRevoked === 'function') { try { attention.keysRevoked({ names: lost.map((k) => k.name) }); } catch (e2) { log(`the notice of ${lost.length} revoked key(s) was not filed (${(e2 && e2.message) || e2})`); } }
    };
    if (gone.every((k) => inMem.has(k.id))) sayAll(null);
    else takesOf(new Set(gone.map((k) => k.id))).then(sayAll, () => sayAll(TAKES_UNREAD));   // r7308: a read that failed is unread, never «no take»
    return db;
  }
  function hydrate() {
    const raw = rec;
    if (raw === null) return { keys: [], grants: [], opened: [], bad: false };
    // r3074 (1): ANOTHER STORE's UNREAD FILE — while the grants store cannot read its file, every grant row answers «unreadable»
    // and the mapping below would DROP every grant; the next write would put this file back without them. Marked bad instead:
    // its keys and grants unknown, nothing written, every use and door refused by name, until both files read
    const gs0 = grantsOf(), gh = gs0 && typeof gs0.health === 'function' ? gs0.health() : null;
    if (gh && gh.readable === false) {
      if (!grantsHeldSaid) { grantsHeldSaid = true; log(`automation-keys.json is held: data/grants.json could not be read — its grants cannot be told apart, so nothing is written over automation-keys.json until both files read`); }
      return { keys: [], grants: [], opened: [], bad: true, badWhy: 'data/grants.json could not be read', badFile: 'data/grants.json' };
    }
    grantsHeldSaid = false;
    const keys = (raw && Array.isArray(raw.keys) ? raw.keys : []).map(A.keyOf).filter(Boolean);
    // lane grants-unify: each grant HYDRATED from the store — its use row (a conversation / a Task Group grant with no row is no
    // grant: nobody; its record stays in the file, for the rows of a store that is not made yet come later: round 572), its reach row (none = 'opened'); an `external` grant (an outside caller, no conversation) keeps its mark
    const st = grantsOf();
    frozen = new Map();
    const grants = [];
    let keptN = (raw && Array.isArray(raw.keys) ? raw.keys : []).length - keys.length;   // r5716 (3): the records this release cannot take
    for (const r of raw && Array.isArray(raw.grants) ? raw.grants : []) {
      if (!r || typeof r !== 'object' || typeof r.id !== 'string') { if (r && typeof r === 'object') KEPT.add(r); keptN++; continue; }
      KEPT.delete(r);   // judged afresh: its row may have come since the last read
      frozen.set(r.id, r);
      const reachRows = st ? st.rowsFor('automation-key-reach', r.id) : [];
      const reachRow = reachRows.length ? reachRows[0] : null;
      const { subject: _s, reach: _r, ...rest } = r;
      let h;
      if (r.subject === 'external') h = { ...rest, subject: 'external', reachRow };
      else { const useRows = st ? st.rowsFor('automation-key-use', r.id) : []; if (!useRows.length) { KEPT.add(r); continue; }   // kept, never admitted and never shown: its row may not have been carried over yet; one taken back whose own write was refused stays so too
        h = { ...rest, use: useRows[0], reachRow }; }
      const g = A.grantOf(h);
      if (g && g.id && keys.some((k) => k.id === g.keyId)) grants.push(g);
      else { KEPT.add(r); keptN++; }   // r5716 (3): damaged, or of a key this release does not admit — kept in its place, never admitted
    }
    // lane conversations-archive-verb: the conversations each key OPENED (PURE reachVerdict's (a)) — persisted here, so the
    // opener still ends / archives its workers after a hub restart (a Map in memory lost them: the owner's hub, .331)
    const opened = [];
    for (const r of raw && Array.isArray(raw.opened) ? raw.opened : []) {
      const o = A.openedOf(r);
      if (o && keys.some((k) => k.id === o.keyId)) { opened.push(o); OPENED_NORM.set(r, o); } else { if (r && typeof r === 'object') KEPT.add(r); keptN++; }
    }
    if (keptN > 0 && !keptSaid) { keptSaid = true; log(`automation-keys.json holds ${keptN} record(s) this release cannot take — kept in their place by every write, never used`); }
    if (keptN === 0) keptSaid = false;
    return { keys, grants, opened, bad: false };
  }
  let db = readDisk(); if (!db.bad) lastGood = db;
  /** A grant as the file keeps it (lane grants-unify): never its who / reach — the store's rows are — except an outside
   *  caller's `external` mark; a pre-unify record's own old fields are kept as they were (unread). */
  const recordOf = (g) => ({ ...(frozen.get(g.id) || {}), id: g.id, keyId: g.keyId, mode: g.mode, at: g.at, by: g.by, spentAt: g.spentAt, ...(g.subject === 'external' ? { subject: 'external' } : {}) });
  // r3001 (lane bl-machines-b's census of the stores, item 3): NO WRITER WRITES FROM A RECORD WHOSE LAST READ FAILED — a use's
  // re-read that fails leaves `db` empty and marked bad; a write computed from it would put an empty list over the file (every key,
  // grant and opened row gone). The ONE writer refuses it (the belt); the use's own writers re-read and check the mark first
  const STORE_UNREAD = 'data/automation-keys.json could not be read — nothing is written over it';
  /** the words of a refusal while the record is marked bad — the file that could not be read, by name (r3074) */
  const unreadWords = () => `${(db && db.badWhy) || 'data/automation-keys.json could not be read'} — nothing is written over data/automation-keys.json`;
  const heldError = () => Object.assign(new Error(unreadWords()), { code: 'automation_unread' });   // r3104 (a): a road that throws its refusals
  /** …and every write a page draws is told to the open ones (the vault's own notice: one a turn, no name and no value). Not when a key was last used (`quiet`), which changes with every call of an agent, nor the opened rows, which no page draws.
   *  A grant's rows are told by their store, whoever writes them: the hub itself moves one that names a conversation which goes on under another id, and a page that did not hear it would save over a former one */
  const tell = () => { if (typeof told === 'function') try { told(); } catch (e) { log(`the open pages could not be told of a change to the keys (${(e && e.code) || 'an error'})`); } };
  { const st = grantsOf(); if (st && typeof st.onChange === 'function') st.onChange((c) => { if (!/^automation-key-/.test(String(c && c.door))) return; if (c.why === 'not-landed') rowsUndone(st, c); tell(); }); }
  /** WHAT THE HUB TOOK BACK OF AN ACT, a line of its own behind the act's: `note` names that. A grant is told once, whichever of its two files the disk refused, or both */
  const undoneOf = new Set();
  function undone(keyId, note, { subject = 'owner', grant = null } = {}) {
    if (grant) { if (undoneOf.has(grant)) return; undoneOf.add(grant); while (undoneOf.size > RECENT_MAX) undoneOf.delete(undoneOf.values().next().value); }
    audit({ keyId, subject, verb: 'key.undone', ok: false, code: 'not_landed', by: 'hub', note });
  }
  /** …the rows of a grant that did not reach grants.json, taken back there: the grant itself (it has no row of who may use it any more), or what was changed of one that stands, by the name of its act: the row that was
   *  taken back held against the one that stands. (Whom a grant is for never changes: a use row whose «to» differs is one whose «this group only» does) */
  function rowsUndone(st, { door, resource, was, row }) {
    const g = db.grants.find((x) => x.id === resource); if (!g) return;
    const stands = st.rowsFor('automation-key-use', g.id).length > 0, use = door === 'automation-key-use';
    if (!stands) { undone(g.keyId, 'key.grant', { subject: g.subject, grant: g.id }); return; }
    const of = (r, f) => ((r && r[f]) || []).map((e) => `${GM.principalKey(e)}${e.only === true ? ' only' : ''}`).sort().join('\n'), other = (f) => of(was, f) !== of(row, f);
    if (other('to')) undone(g.keyId, use ? 'key.only' : 'key.reach', { subject: g.subject });
    if (!other('to') || (use && other('except'))) undone(g.keyId, 'key.except', { subject: g.subject });
  }
  function write(next, { quiet = false } = {}) {
    if (db && db.bad) throw Object.assign(new Error(STORE_UNREAD), { code: 'store_unread' });
    const opened = Array.isArray(next.opened) ? next.opened : db.opened || [];
    const rows = [], doc = docOf(next, opened, rows);   // r5716 (3): what the read could not take kept in its place
    for (const [r, o] of rows) { OPENED_NORM.set(r, o); OPENED_WAS.delete(o); }   // from here a row is found as itself
    rec = doc;   // r5716 (1): the record in memory IS the store from here (the one writer)
    db = lastGood = { keys: next.keys, grants: next.grants, opened, bad: false };
    seq++; hand();
    if (!quiet) tell();
  }
  /** THE LIST GOES TO THE STORE WRITER, as it will stand when its turn comes. `beat`: the time a key was last used is all that is new, and it waits for another write as long as USE_BEAT_MS
   *  (never where an act is owed: a refused one is tried again at the writer's own pace) */
  function hand({ beat = false } = {}) {
    W().dirty(FILE, { name: 'automation-keys.write', memory: true, mode: 0o600, rank: 0, answers: true, urgent: !beat, debounceMs: beat && seq === landedSeq ? USE_BEAT_MS : 0, ...keysHold.firstLanding(),
      produce: () => { if (!rec) return null; air = { seq, doc: rec }; return JSON.stringify(rec, null, 1); }, onWritten: (ok, e) => (ok ? wentOut() : stayed(e)) });
  }
  function wentOut() {
    if (!air) return;
    diskDoc = air.doc; landedSeq = air.seq; air = null; cuts = cuts.filter((c) => c.seq > landedSeq);
    for (const a of asked) if (a.seq <= landedSeq) asked.delete(a);
  }
  /** a write that did not land; the writer keeps the file owed and tries again by itself */
  function stayed(err) {
    air = null;
    if (err && err.code === 'EDROPPED') return;   // nothing failed, the same is made again (its thread was lost with it: it may have landed, which takeBack knows nothing of and need not)
    if (err && err.code === 'EEXIST') keysHold.appeared();   // a file that was not there at the start: held, and read
    takeBack();
  }
  /** WHAT WAS GIVEN AND IS ON NO DISK IS TAKEN BACK, over the documents as they lie: a new key goes with its value and its grants, a grant with its rows, and an edited key is left what the disk's, its own and every state
   *  between the two let through (A.narrowerKey over `cuts`): a verb taken off and put on again while the disk took neither is off, as whoever saved was told. So a write that landed unheard, or lands past the bound of whoever
   *  waits, holds nothing narrower than what stands here. What was taken away stays, and is owed */
  function takeBack() {
    if (!rec) return;
    const keys = [], gone = new Map(), fewer = [], lost = [], whose = new Map(db.grants.map((g) => [g.id, g.subject])), listOf = (f) => (Array.isArray(rec[f]) ? rec[f] : []);
    for (const k of rec.keys) {
      if (!A.keyOf(k)) { keys.push(k); continue; }   // (what this release cannot read is nobody's act: it stays as it is)
      const on = filed('keys', k.id); if (!on) { gone.set(k.id, k); continue; }
      const less = [on, ...cuts.filter((c) => c.key.id === k.id).map((c) => c.key)].reduce(A.narrowerKey, k); if (less !== k) fewer.push(less);
      keys.push(less);
    }
    const grants = listOf('grants').filter((g) => !isObj(g) || typeof g.id !== 'string' || filed('grants', g.id) || !lost.push(g));
    for (const a of asked) if (a.gives && a.seq > landedSeq) { a.back = true; asked.delete(a); }
    if (!gone.size && !fewer.length && !lost.length) return;
    rec = { ...rec, keys, grants, opened: listOf('opened').filter((o) => !isObj(o) || !gone.has(o.keyId)) };
    if (lost.length) { const w = GS.unasked(() => dropRows(lost, 'rollback')); if (!w.ok) log(`the rows of ${lost.length} grant(s) taken back could not be removed (${w.code}) — no key names them any more`); }
    for (const id of gone.keys()) { let d = null; try { d = vault.secretDrop(A.entryOf(id)); } catch (e) { d = { ok: false, code: (e && e.code) || 'failed' }; } if (!d || !d.ok) log(`${id}: the vault entry of a key taken back could not be dropped (${(d && d.code) || 'failed'})`); }
    db = read();
    for (const id of gone.keys()) undone(id, 'key.mint'); for (const k of fewer) undone(k.id, 'key.edit'); for (const g of lost) undone(g.keyId, 'key.grant', { subject: whose.get(g.id), grant: g.id });
    log(`automation-keys.json was not saved: what was given is taken back (${gone.size} key(s), ${fewer.length} edit(s), ${lost.length} grant(s)); what was taken away stays so and is written by itself`);
    seq++; for (const key of fewer) cuts.push({ seq, key }); hand(); tell();
  }
  /** the record `id` as the disk has it → it | null */
  const filed = (f, id) => (diskDoc && Array.isArray(diskDoc[f]) ? diskDoc[f] : []).find((x) => isObj(x) && x.id === id) || null;
  /** A PERSON'S ACT, just made: the answer of the request it came by waits for the disk (GS.note; none asks: nobody waits). `gives` / `takes`: what it does to the list that the DISK has, so an act asked twice waits as well */
  function heard({ gives = false, takes = false }) { const act = { seq, gives, takes, back: false, hear }; if (GS.note(act)) asked.add(act); }
  /** WHOEVER ASKED FOR `acts` HEARS WHAT STANDS OF THEM, once, inside the writer's own settle (the grants store's words: hearActs) */
  function hear(acts, answer) {
    let over = false;
    const end = (ok) => {
      if (over) return; over = true;
      const lost = acts.filter((a) => a.back || (!ok && a.seq > landedSeq)), w = lost.length ? W().whyNotDurable(FILE) : null;
      if (lost.some((a) => a.gives && !a.back)) takeBack();
      for (const a of acts) asked.delete(a);
      const gives = lost.some((a) => a.gives), takes = lost.some((a) => a.takes && (!ok || a.back));   // (taken back by another one's bound, and written since without what it gave: the half that takes away stands)
      answer(gives || takes ? { ok: false, half: gives && takes ? 'both' : gives ? 'given' : 'taken', why: (w && (w.code || w.why)) || null } : { ok: true });
    };
    try { W().durable(FILE, { answer: end }); } catch { end(false); }
  }
  /** the list as it stands now is on the disk → null, or why it is not (a code), within the writer's bound for a person */
  async function notOnDisk(file = FILE) {
    if (await W().durable(file)) return null;
    const w = W().whyNotDurable(file); return (w && (w.code || w.why)) || 'not written';
  }
  /** a use of the key `id`, now: in the list at once, and on the disk with its next write (hand) */
  function usedNow(id) {
    const t = now(), used = (k) => (k && k.id === id ? { ...k, lastUsedAt: t } : k);
    rec = { ...rec, keys: rec.keys.map(used) }; db = { ...db, keys: db.keys.map(used) };
    hand({ beat: true });
  }
  /** THE ONE WRITER for a grant's rows (lane grants-unify): `use` / `reach` = {to, except} (an empty one removes the row). */
  function writeRows(list, by) {
    const st = grantsOf();
    if (!st) return { ok: false, code: 'not_written', error: 'the grants store is not available' };
    return st.setMany(list, String(by || 'user'));
  }
  // lane held-except-doors: a grant taken back takes its exceptions with it — named (the ONE writer refuses an unnamed drop)
  const heldExcept = (door, id) => { const st = grantsOf(); const [r] = st ? st.rowsFor(door, id) : []; return (r && Array.isArray(r.except) && r.except) || []; };
  const dropRows = (gs, by) => writeRows(gs.flatMap((g) => [{ door: 'automation-key-use', resource: g.id, to: [], except: [], removeExcept: heldExcept('automation-key-use', g.id) }, { door: 'automation-key-reach', resource: g.id, to: [], except: [], removeExcept: heldExcept('automation-key-reach', g.id) }]), by);
  const OPENED_MAX = 2000;   // rows kept, newest last (a dispatcher's workers over months — a few hundred)
  /** THE BOUND over the opened rows: past it the rows of conversations SET ASIDE go, the oldest first, and no other: a row cut is a conversation its opener can no
   *  longer end, rename or put away (the release cut the oldest, whatever it was). Where all of them stand, and where the list of those set aside
   *  cannot be read, nothing goes and the journal says so, once a start: the rows then have no upper end */
  let openedFullSaid = false;
  function openedBound(rows) {
    const over = rows.length - OPENED_MAX;
    if (over <= 0) return rows;
    let aside = null; try { aside = typeof archivedIds === 'function' ? archivedIds() : null; } catch { aside = null; }
    const cut = new Set(aside ? rows.filter((o) => o.conversationId && aside.has(o.conversationId)).sort((a, b) => (a.at || 0) - (b.at || 0)).slice(0, over) : []);
    if (cut.size < over && !openedFullSaid) { openedFullSaid = true; log(`${rows.length - cut.size} opened conversations are kept, over the bound of ${OPENED_MAX}: ${aside ? 'the rest of them are not known to be archived, and a row goes with an archived one alone' : 'which of them are archived could not be read, so none is let go'}`); }
    return cut.size ? rows.filter((o) => !cut.has(o)) : rows;
  }
  // A CHANGE THE ROWS ARE TOLD OF IS AN ACT over the rows as they stand (rows → rows; the same list back = nothing to write), done in the order it came. One that
  // comes while the store is held waits here, and what comes after it waits behind it; a restart before it is taken loses it. What the pass finds by
  // itself is not kept: it finds it again. (Nobody gives a right by one: a row says what a key did, so memory has it at once and the store writer brings it to the disk: row B-574d)
  const openedOwed = []; let openedNew = false, openedSaid = false, openedSeen = null, openedUnsure = false;   // openedSeen: the live map the last pass was handed; openedUnsure: a window of a row shows an id nobody can tell yet
  /** ONCE A START, THE NAMES THAT CHANGED UNHEARD: a conversation resumed as a copy while an earlier version ran, or a change the hub's end came upon before its row was
   *  written. The Task Groups' list knows what such an id became, and when (row B-34bd). WHAT A KEY OPENED was new, so nobody had its id before: the first change that
   *  list knows is this one's (at 0; the row's own time may be later than what is known of a change under an earlier version). An earlier version wrote a SECOND row where a
   *  key used that id running elsewhere, perhaps the old id opened again: that one, and WHO ASKED, is told from it by the row's own time. → an act over the rows (rows → rows; the same list: none changed), or null: not known yet, asked again at the next pass */
  let openedNamed = typeof namesNow !== 'function';
  function openedNames(rows) {
    const own = (o) => `${o.keyId} ${o.conversationId}`, asksOf = (list) => { const first = new Map(); for (const o of list) { const f = first.get(own(o)); if (!f || (o.at || 0) < (f.at || 0)) first.set(own(o), o); }   // the row of the opening itself
      return list.map((o) => [{ id: o.conversationId, at: first.get(own(o)) === o ? 0 : o.at || 0 }, { id: o.asker, at: o.at || 0 }]); };
    const ask = asksOf(rows).flat().filter((x) => x.id);
    let now = null; try { now = namesNow(ask); } catch { now = null; }
    if (!Array.isArray(now) || now.length !== ask.length || now.some((x) => !x)) return null;
    const told = new Map(ask.map((x, i) => [`${x.at} ${x.id}`, now[i]])), nameOf = (x) => (x.id && told.get(`${x.at} ${x.id}`)) || x.id;
    return (list) => {
      const asked = asksOf(list), next = list.map((o, i) => { const [conversationId, asker] = asked[i].map(nameOf); return conversationId === o.conversationId && asker === o.asker ? o : follows(o, { conversationId, asker }); });
      return next.some((o, j) => o !== list[j]) ? next : list;
    };
  }
  const follows = (o, patch) => { const x = { ...o, ...patch }; OPENED_WAS.set(x, OPENED_WAS.get(o) || o); return x; };
  /** what `act` makes of the rows, in the list → true (also where it changes nothing); or false: the store is held. NOBODY PRESSED THIS WRITE, and it carries the keys and the grants along: so they are read again first, and the act is
   *  done over what stands then (round 572: this engine stands before the migrations that make the grants' store, and the grants it had read by then were none) */
  function openedPut(act) {
    if (act(db.opened) === db.opened) return true;
    db = read(); if (db.bad) return false;
    write({ keys: db.keys, grants: db.grants, opened: act(db.opened) }, { quiet: true });
    return true;
  }
  /** what is owed goes first → true when nothing is owed any more and the rows may be written (`openedNew`: an opening's own row is among what is owed) */
  function openedReady() {
    if (!rowsStand()) return false;   // …nor before the start's migrations have landed (the wiring's word; the pass that hears it comes by itself)
    if (db.bad) db = read();   // r3001: another use's re-read failed meanwhile — the row is written from a GOOD read, never from that one
    if (!db.bad) { openedSaid = false; while (openedOwed.length && openedPut(openedOwed[0])) openedOwed.shift(); }
    if (!db.bad && !openedOwed.length) { openedNew = false; return true; }
    // the store held, before or at the write's own read: owed, for the first pass after it reads; an opening's own row is said, once a hold
    if (db.bad && openedNew && !openedSaid) { openedSaid = true; log('a conversation was opened with a key while automation-keys.json cannot be written: its row waits in memory, and until it lands the key does not reach that conversation (a restart before then loses the row)'); }
    return false;
  }
  /** a USE is judged over these rows, so what waits is taken now, the pass's own rows too, and nothing is asked where nothing waits */
  function openedAgain() {
    if (openedOwed.length || !openedNamed || openedUnsure) openedLive(openedSeen);   // (…nor the names asked for at a start that met this store held, nor a window to ask again)
  }
  /** A CONVERSATION'S ID CHANGED (`from` → `to`, a copy: the id-change hook's one verdict, task-groups-wiring followIdChange — a fork never comes here): the
   *  rows that name it, opened or asking, name what it is called now. → how many; null = later, at the next pass. EVERY id change of any conversation comes here: one that no
   *  row names changes none. While the file cannot be read, or its migrations have not landed, the rows are not in hand and nobody can
   *  tell: then the change is kept, and all that come one behind the other are ONE act (each id and what it is called by now): a long hold costs a row one look-up, and the disk one write.
   *  An opening between two of them stays in its place: what is behind it is an act of its own */
  let openedMoves = null;   // that act, while it is the last of what is owed: { to: id → the id it has by now, n, act }
  function openedMoved(from, to) {
    if (!from || !to || from === to) return 0;
    if (!openedMoves || openedOwed[openedOwed.length - 1] !== openedMoves.act) {
      const m = openedMoves = { to: new Map(), n: 0, act: null }, nameOf = (id) => (id && m.to.get(id)) || id;
      m.act = (list) => { m.n = 0; const next = list.map((o) => { const conversationId = nameOf(o.conversationId), asker = nameOf(o.asker); if (conversationId === o.conversationId && asker === o.asker) return o; m.n++; return follows(o, { conversationId, asker }); }); return m.n ? next : list; };
      openedOwed.push(m.act);
    }
    const m = openedMoves, known = m.to.has(from);   // (an id that went on already names nothing here any more: a later change of it is of what came to have it, the loop's)
    for (const [id, by] of m.to) if (by === from) m.to.set(id, to);
    if (!known) m.to.set(from, to);
    return openedReady() ? m.n : null;
  }
  /** THE PASS OVER THE LIVE SESSIONS (each change of the session list): a row that knows its live session alone takes the id of the conversation THAT WINDOW'S OWN START BEGAN
   *  (claude-lock-capture begunIdOf; an older one a person brought back in it is none of the key's, and one nobody can tell is not taken: asked, and the pass comes again at a yes), and a row whose
   *  conversation runs again in another session names that one. A session whose id is still another's (a waiting fork) says nothing. What a session shows never
   *  changes an id a row HAS: a new conversation begun in the same terminal is not the one the key opened. `sessions`: the live map → how many rows; null = later */
  function openedLive(sessions) {
    openedSeen = sessions || openedSeen;
    if (!db.bad && !openedOwed.length && !db.opened.length) return 0;
    if (!openedReady()) return null;
    const named = openedNamed ? null : openedNames(db.opened), idOf = new Map(), runsIn = new Map(), toAsk = new Set(); let n = 0;
    for (const [wid, s] of openedSeen || []) { const cid = s ? addressableId(s) : null; if (cid) { idOf.set(wid, cid); if (!runsIn.has(cid)) runsIn.set(cid, wid); } }
    const begunIn = (wid) => { const own = idOf.has(wid) && !goneOn(openedSeen.get(wid)) ? begunIdOf(openedSeen.get(wid)) : null;   // (row B-0848: the next conversation of the window a key opened is not the one it opened)
      if (own === undefined) toAsk.add(wid); return own || null; };
    const landed = openedPut((was) => {
      const next = (named ? named(was) : was).map((o) => {
        if (!o.conversationId) { const own = begunIn(o.webuiId); return own ? follows(o, { conversationId: own }) : o; }
        const wid = runsIn.get(o.conversationId);
        if (!wid || idOf.get(o.webuiId) === o.conversationId) return o;
        return follows(o, { webuiId: wid });
      });
      n = next.filter((o, i) => o !== was[i]).length;
      return n ? next : was;
    });
    openedUnsure = toAsk.size > 0;
    for (const wid of typeof askBegun === 'function' ? toAsk : []) Promise.resolve(askBegun(wid, openedSeen.get(wid))).then((own) => { if (own) openedLive(openedSeen); }).catch(() => { });
    if (!landed) return null;
    if (named) openedNamed = true;
    return n;
  }
  /** An open's row: at the create (its live session), then its conversation id when the open has waited for it. Never throws. → is what this key opened in the list (false: it waits beside it, and the key does not reach it yet) */
  function noteOpened({ keyId, webuiId = null, conversationId = null, asker = null }) {
    if (!keyId || (!webuiId && !conversationId)) return true;
    const at = now(); openedNew = true;
    openedOwed.push((rows) => {
      const had = rows.find((o) => o.keyId === keyId && webuiId && o.webuiId === webuiId);
      if (had) return had.conversationId || !conversationId ? rows : rows.map((o) => (o === had ? follows(o, { conversationId }) : o));
      return openedBound([...rows, { keyId, webuiId, conversationId, at, asker }]);
    });
    return openedReady();
  }
  /** did a key open the run `webuiId`, or the conversation `conversationId`? (主开发 r16359: a restart of a run whose own record does not say) → true | false | null: the rows cannot be read.
   *  (A row that waits in memory for its write says it too. One dropped at the bound, or with its key, is no longer there to say it: named in the handbook) */
  function keyOpened({ webuiId = '', conversationId = '' } = {}) {
    if (db.bad) db = read();
    return db.bad ? null : openedOwed.reduce((rows, act) => act(rows), db.opened).some((o) => (!!webuiId && o.webuiId === webuiId) || (!!conversationId && o.conversationId === conversationId));
  }
  const keyById = (id) => db.keys.find((k) => k.id === id) || null;
  // ── A READY-MADE TEAM'S KEY (row B-5418; the law: src/team-key.js) ──
  /** the team this conversation is a worker of → { team, key: the team's live key | null } | null. A worker = whom a key of the team opened, one that was taken back too, and no person took out since */
  function workerOf(t, opened = db.opened) {
    const mine = openedByTeam(t, opened), team = mine && mine.team; if (!team || teams.tookOut(team, t)) return null;
    const live = db.keys.find((k) => k.team === team && !k.revokedAt && !taken.has(k.id)); return { team, key: live ? { id: live.id, name: live.name } : null };
  }
  /** …whom a key of a team opened, out of the team by now or not: the rows alone say it, also while the Task Groups are not read → { team } | null */
  function openedByTeam(t, opened = db.opened) {
    const of = new Map(db.keys.filter((k) => k.team).map((k) => [k.id, k.team])); if (!of.size || !teams) return null;
    const f = { cid: t.conversationId || null, wid: t.webuiId || null, begun: t.begun }, row = opened.find((o) => of.has(o.keyId) && A.openedThat(o, f)); return row ? { team: of.get(row.keyId) } : null;
  }
  /** …of a target as a caller writes it: a conversation's id, its session key, or its live session; the caller itself (`self`) is none. `say`: which of the two is asked */
  const workerNamed = (target, self, say = workerOf) => {
    const id = String(target || ''), own = conversationOf(id) || id, wid = id.replace(/^webui:/, ''), s = openedSeen && openedSeen.get(wid);
    const cid = s ? addressableId(s) : (db.opened.find((o) => o.webuiId === wid) || {}).conversationId || null;   // the conversation that window shows now, else the one that was opened in it
    if (self && (own === self || cid === self)) return null;
    const w = say({ conversationId: own }) || (cid && say({ conversationId: cid, webuiId: wid })) || say({ webuiId: wid }); return w && w.team;
  };
  /** the live keys of teams, read anew, each with its lines and who holds it: what the making and the unmaking of a team ask (src/server/team-act.js). A held list says `held()` */
  const teamKeys = () => { db = read(); return keysSeen().filter((k) => k.team && !k.revokedAt && !taken.has(k.id)).map((k) => ({ ...A.publicKey(k), plan: k.plan, holders: db.grants.filter((g) => g.keyId === k.id && g.mode === 'always').map((g) => g.subject) })); };
  // ── HOW MANY OF A KEY'S CONVERSATIONS RUN AT ONCE (row B-5418; the law: src/automation-keys.js runningVerdict) ──
  // counted where it is asked, never kept: a conversation this key opened that runs now has a place, an idle one too, whoever brought it back; one that has ended has none.
  // A place is TAKEN before the start and given back when that start has REALLY ended, past every bound an answer has (by then the live session itself is counted, or nothing runs): two starts at once cannot pass the bound
  const placing = new Set(), PLACES_UNKNOWN = 'not_ready', PLACE_LONG_MS = 10 * 60 * 1000;   // { key, conversationId, webuiId } · a start that has a place this long is said once
  const boundOf = (k) => { const L = A.limitsOf(k && k.limits); return L && L.running !== undefined ? L.running : null; };
  /** who has a place of `k` now, `but` that conversation: their ids; null = not known yet. A team's keys are one (a new key of the team counts what the one before it opened); whom a person took out of the team is not counted */
  function placesOf(k, but = null) {
    const live = typeof liveSessions === 'function' ? liveSessions() : openedSeen; if (!live || db.bad) return null;
    const mine = new Set(k.team ? db.keys.filter((x) => x.team === k.team).map((x) => x.id) : [k.id]), windowOf = new Map(), at = new Map(), out = k.team && teams && !teams.at({}).unread ? (o) => teams.tookOut(k.team, o) : () => false;   // (the groups held: nobody is known to be out)
    for (const [wid, s] of live) { const cid = addressableId(s); if (cid && !windowOf.has(cid)) windowOf.set(cid, wid); }
    let rows = db.opened; for (const act of openedOwed) rows = act(rows);   // (one whose row waits for the disk has its place all the same)
    for (const o of rows) {
      const wid = windowOf.get(o.conversationId) || (live.has(o.webuiId) ? o.webuiId : null);   // its window counts where it shows another conversation by now: what the key started runs on
      if (!wid || !mine.has(o.keyId) || (but && o.conversationId === but && [but, null].includes(addressableId(live.get(wid) || {}) || null)) || out(o)) continue;   // (`but` is left out with its own window; the window it was opened in that shows another by now, after a «/clear», runs all the same)
      at.set(wid, o.conversationId || o.webuiId);
    }
    for (const p of placing) {
      const wid = p.webuiId || (p.conversationId && windowOf.get(p.conversationId)) || null;
      if (mine.has(p.key) && !(but && p.conversationId === but) && !(wid && at.has(wid))) at.set(wid || p.conversationId || p, p.conversationId || p.webuiId || 'one that is starting');
    }
    return [...at.values()];
  }
  /** is there a place for one more of `k`'s? → { ok: true, over(), stands(webuiId) } (with `take` the place is this start's until `over`) | the named refusal. `conversationId`: one the key opened, that comes back */
  function placeFor(k, { conversationId = null, take = true } = {}) {
    if (boundOf(k) === null) return { ok: true, over: () => { }, stands: () => { } };
    const at = placesOf(k, conversationId);
    if (!at) return { ...named(PLACES_UNKNOWN, db.bad ? `${unreadWords()}: how many of this key's conversations run is not known` : 'this server has just started and is still taking back the conversations that ran before: how many of this key\'s run is not known yet. Ask again in a moment', { field: 'running' }) };
    const no = A.runningVerdict(k.limits, at); if (no) return named(no.code, no.why, { field: no.field, limits: limitsTold(k) });
    const p = { key: k.id, conversationId, webuiId: null }; if (!take) return { ok: true, over: () => { }, stands: () => { } };
    placing.add(p);
    const long = timers.set(() => log(`a start of ${p.conversationId || p.webuiId || 'a new conversation'} has had its place among the running ones of the key ${k.id} for ${PLACE_LONG_MS / 60000} minutes and has not ended: it counts as running until it ends or VibeSpace starts again`), PLACE_LONG_MS); if (long && typeof long.unref === 'function') long.unref();
    return { ok: true, over: () => { if (placing.delete(p)) timers.clear(long); }, stands: (webuiId) => { p.webuiId = webuiId; } };
  }
  /** the key whose bound a conversation that comes back is under: the one that opened it, for a team's the key it has now; null = no key opened it */
  const placedBy = (conversationId) => { let rows = db.opened; for (const act of openedOwed) rows = act(rows); const row = conversationId ? rows.find((o) => o.conversationId === conversationId) : null, k = row && keyById(row.keyId);
    return k && k.team ? db.keys.find((x) => x.team === k.team && !x.revokedAt && !taken.has(x.id)) || k : k || null; };
  /** WHILE THE FILE CANNOT BE READ (主开发 r16842 C1): is this one a team's worker? The file says so as it was last read well, with who was taken out since; where it does not, or was never read, its
   *  own record does since its opening (`ofTeam`: src/resume-line.js openedAs). Then its start waits. Every other conversation goes on as if no key had ever been made: one an ordinary key
   *  opened is then in no count, and where no team stands nobody is a worker */
  const maybeWorker = (conversationId, ofTeam) => {
    const held = !!teams && !!teams.at({}).unread; if (!teams || !(held || teams.any())) return false;
    let rows = lastGood ? lastGood.opened : []; for (const act of openedOwed) rows = act(rows);
    const row = rows.find((o) => o.conversationId === conversationId), k = row && lastGood && lastGood.keys.find((x) => x.id === row.keyId);
    return k ? !!k.team && (held || !teams.tookOut(k.team, { conversationId })) : !!ofTeam;
  };
  /** A WAKE THAT WOULD START AN ENDED CONVERSATION BY ITSELF asks here first (src/server/delivery-wake.js): the bound of the key that opened it holds for what the hub starts too. A person's own Resume
   *  never asks. A revoked key's bound goes on for what it opened. → as placeFor; `not_ready`: not known now, so the wake waits */
  function placeOfWake(conversationId, { ofTeam = false } = {}) {
    if (db.bad) db = read(); if (db.bad) return maybeWorker(conversationId, ofTeam) ? named(PLACES_UNKNOWN, `${unreadWords()}: whether a key's limit lets it start is not known`) : { ok: true, over: () => { }, stands: () => { } };
    const k = placedBy(conversationId); return k ? placeFor(k, { conversationId }) : { ok: true, over: () => { }, stands: () => { } };
  }
  /** a key's limits as they are told to who uses it. A team's key has no list of permission modes (each folder's line says the mode), so none is told: an empty list reads as «none» */
  const limitsTold = (k) => { if (!k.team || !k.limits) return k.limits; const { permissionModes: _, ...rest } = k.limits; return rest; };
  /** A WORKER RUNS UNDER THE LINE ITS PERSON CONFIRMED (row B-5418 M4; the law: src/team-line.js planVerdict): what its agent may do without asking in its REAL folder, read now
   *  and held against the lines of the team's key → { ok: true, mode } (the start names it) | the named refusal. No list of modes has a say: none stands in a team's key */
  async function byLine(k, agent, folder) {
    let v = null; try { v = typeof openFacts.teamLine === 'function' ? await openFacts.teamLine(k.plan || [], agent, folder) : null; } catch { v = null; }
    if (!v) v = { ok: false, code: 'plan_unread', agent, folder };
    return v.ok ? { ok: true, mode: v.mode } : named(v.code, TL.refusedWords(v), { field: 'plan', limits: limitsTold(k) });
  }
  /** a team's worker brought back by its key: the line its folder has now, as at an opening. A mode a person set in its own window is the person's and stays: the hub saves such a pick for
   *  the conversation (`saved`), and nothing else is one. The mode of a line is never saved (src/conversation-spec.js wireOf), and the one it RAN in says nothing: that is a line's of
   *  before, or the instance's own, which a person's plain Resume fills in */
  async function lineAgain(k, { backend = 'claude', cwd = null, hostId = null, folderLate = false, saved = null, builtIn = null, builtInAlso = null } = {}) {
    if (!cwd || hostId) return folderLate && !hostId ? named('store_unread', 'the conversation list, which names its folder, did not answer in time: nothing started. Ask again in a moment') : named('plan_unread', 'its folder is not known here, so what it may do without asking is not either: only the person brings it back, from its window');
    const l = await byLine(k, backend, String(cwd)); if (!l.ok) return l;
    const pick = typeof saved === 'string' ? saved.trim() : '', hand = builtIn && pick === builtInAlso ? builtIn : pick;
    return { ok: true, mode: hand || l.mode, byHand: !!hand };
  }
  /** THE HUB STARTS AN ENDED WORKER WITHOUT ITS TEAM'S KEY: a wake, or a person's reply in For you (row B-5418 M4; src/server/inbox-reopen.js asks). No key is judged on those roads, so the
   *  instance's default mode and arguments would start it: here the worker's line is read as when the key brings it back (lineAgain). A revoked key's lines go on for what it opened
   *  `facts.ofTeam`: its own record says that a team's key opened it (maybeWorker)
   *  → null: a worker of no team, or taken out of it by a person | { ok: true, mode } | the named refusal; `not_ready`: whether it is one is not known now */
  async function teamStart(conversationId, { ofTeam = false, ...facts } = {}) {
    if (!teams) return null;
    if (db.bad) db = read();
    const held = teams.at({}).unread; if (!held && !teams.any()) return null;
    if (db.bad) return !maybeWorker(conversationId, ofTeam) ? null : named(PLACES_UNKNOWN, `${unreadWords()}: whether this conversation is a worker of a team, and what it may do then, is not known`);
    const k = placedBy(conversationId); if (!k || !k.team) return null;
    if (held) return named(PLACES_UNKNOWN, held);
    if (teams.tookOut(k.team, { conversationId })) return null;
    const l = await lineAgain(k, facts); return l.ok ? { ok: true, mode: l.mode } : l;
  }
  /** a key that is a team's is changed, given and taken by the team's own door (`door: 'team'`); a person may always revoke it. And the lead's place takes no other key: where no key is a
   *  team's there is no such place, so Task Groups that cannot be read refuse no grant (主开发 r16842 C1) → null | the refusal */
  const teamKept = (k, door, subjects = []) => {
    if (door === 'team') return null;
    if (k && k.team) return named('team_key', `"${k.name}" is the key of a team: what it may do and who holds it is changed on the team's page`);
    const facts = teams ? subjects.filter((s) => /^group:/.test(s)).map((s) => teams.at({ group: s.slice(6) })) : [], held = db.keys.some((k) => k.team) && facts.find((f) => f.unread); if (held) return named('TASK_GROUPS_UNREAD', held.unread);
    return facts.some((f) => f.group && f.group.lead) ? named('team_by_person_only', 'that Task Group is the lead\'s place of a team: it holds the team\'s key and no other. Give this key to the conversation that leads, or to the team itself') : null;
  };
  /** THE AUDIT's ONE APPENDER, off the loop: the lines go down in the order they were asked for, and at the hub's stop with the writer's last pass. `act`: the line itself is what a later start rests on, so it goes at once; `keep`: …and is never the one that goes where the disk takes nothing and memory is full */
  function askAudit(o) { return W().dirty(AUDIT, { name: 'automation-audit.write', ...o }); }
  const lines = journal({ file: AUDIT, word: 'automation-audit', bound: Infinity, mode: 0o600, ask: askAudit, durable: () => W().durable(AUDIT), log });
  function audit(line, { act = false, keep = false } = {}) {
    try { lines.append(JSON.stringify(A.auditLine({ at: now(), ...line })) + '\n', { act, keep }); } catch (e) { log(`the automation audit line could not be written (${e.code || e.message})`); }
  }
  const vaultState = () => { try { return vault.state(); } catch { return 'locked'; } };
  const newId = (prefix) => `${prefix}-${randomBytes(6).toString('hex')}`;

  // ── THE OWNER'S DOORS (the cookie routes only) ──
  /** Mint a key: the value sealed as `apikey:<id>`, the record (digest only) written; the value is forgotten here. */
  function mint({ name, scopes, limits, by = 'user', team = null, plan: lines = null } = {}) {   // team, plan: the team's own door alone (src/server/team-act.js)
    if (vaultState() !== 'unlocked') return named(vaultState() === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
    if (db.bad) return named('failed', unreadWords());
    const plan = A.mintPlan({ name, scopes, limits, by, now: now(), randomBytes, sha256, team, plan: lines });
    if (!plan.ok) return plan;
    if (db.keys.some((k) => !k.revokedAt && k.name === plan.record.name)) return named('bad_args', `a key named "${plan.record.name}" exists — names tell keys apart`);
    { const has = team && db.keys.find((k) => k.team === team && !k.revokedAt && !taken.has(k.id)); if (has) return named('bad_args', `that team has a key already ("${has.name}"): a team has one at a time`); }   // row B-5418
    const put = vault.secretPut(plan.entry, plan.value);
    plan.value = null;
    if (!put || !put.ok) return named(put && /vault_locked/.test(String(put.code)) ? 'vault_locked' : 'failed', put && put.code);
    write({ keys: [...db.keys, plan.record], grants: db.grants });
    heard({ gives: true });
    audit({ keyId: plan.record.id, subject: 'owner', verb: 'key.mint', ok: true, by });
    return { ok: true, key: A.publicKey(plan.record) };
  }
  /** the value of the key `id` leaves the vault → is it out of the vault's own file (a vault whose record is not in hand says «not there» of every name) */
  function letGo(id) {
    let d = null; try { d = vault.secretDrop(A.entryOf(id)); } catch (e) { d = { ok: false, code: (e && e.code) || 'failed' }; }
    if (!d || !d.ok) log(`${id}: the vault entry could not be dropped (${(d && d.code) || 'failed'}) — the key is revoked all the same`);
    return !!d && d.ok === true && recordInHand();
  }
  /** Revoke: the record keeps its history (revokedAt), the VALUE leaves the vault, every grant of it stops working, a
   *  card up for it settles refused. Works locked too (forgetting needs no DEK). */
  function revoke(keyId, { by = 'user' } = {}) {
    if (db.bad) {   // r5716 (2) / r5722 (2): a revoke while held is TAKEN when the vault is open — durable through it (its value dropped now)
      if (vaultState() !== 'unlocked') return named(vaultState() === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked', `${unreadWords()} — a revoke while it cannot be read is kept through the vault, so it needs the vault open; revoke it again once it is`);   // the vault's own refusal (its words: the route's)
      if (!A.KEY_ID_RE.test(String(keyId || ''))) return named('not_found');
      let d = null; try { d = vault.secretDrop(A.entryOf(keyId)); } catch (e) { d = { ok: false, code: (e && e.code) || 'failed' }; }
      if (!d || !d.ok) return named('failed', `${unreadWords()} — the revoke could not be kept: the key's value could not leave the vault (${(d && d.code) || 'failed'})`);
      if (!taken.has(keyId)) log(`the revoke of ${keyId} is taken while automation-keys.json cannot be read — its value left the vault; it is revoked the moment the list reads`);
      taken.set(keyId, { by, at: now() }); settleOwed = true;   // r5832 (1): refused from this moment, in memory
      audit({ keyId, subject: 'owner', verb: 'key.revoke', ok: true, by, note: TAKE_NOTE }, { act: true, keep: true });   // r5889 (1): the person's act, in the audit at the moment it is taken
      return { ok: true, taken: true, keyId, why: 'Taken — the key is revoked the moment your automation keys can be read again; until then no key works' };
    }
    const k = keyById(keyId);
    if (!k) return named('not_found');
    if (k.revokedAt) { if (!(filed('keys', k.id) || {}).revokedAt && !letGo(k.id)) heard({ takes: true }); return { ok: true, already: true, key: A.publicKey(k) }; }   // (asked again while the first is on no disk: this one hears of it too)
    const next = { ...k, revokedAt: now() };
    const goneGrants = db.grants.filter((g) => g.keyId === k.id);
    write({ keys: db.keys.map((x) => (x.id === k.id ? next : x)), grants: db.grants.filter((g) => g.keyId !== k.id) });
    { const w = GS.unasked(() => dropRows(goneGrants, by)); if (!w.ok) log(`${k.id}: its grants' rows could not be removed (${w.code}) — the key is revoked all the same (a revoked key admits nobody)`); }
    // ITS VALUE IS GONE FROM THE VAULT AS THIS ANSWERS (that write is synced), and a key without one is revoked by the next start whatever the list says (settleGone): so nobody waits for the list here. Where it could not go, they do
    if (!letGo(k.id)) heard({ takes: true });
    for (const q of [...asks.values()]) if (q.keyId === k.id) settle(q, 'denied', { why: 'revoked' });
    audit({ keyId: k.id, subject: 'owner', verb: 'key.revoke', ok: true, by }, { act: true, keep: true });   // (a start that finds the value gone and the list without the revoke reads here that a person made it)
    return { ok: true, key: A.publicKey(next) };
  }
  /** a grant that stands, and may be on no disk yet: whoever asks behind the landing hears of it (its rows in the grants store, its record here) */
  function stillOut(g) { for (const door of ['automation-key-use', 'automation-key-reach']) grantsOf()?.asItStands?.(door, g.id); if (!filed('grants', g.id)) heard({ gives: true }); }
  /** Grant a key to subjects (a conversation `session:<id>` / a Task Group `group:<id>` / ALL AGENTS `everyone:*` — lane
   *  key-grant-everyone: every conversation here, the ones started later included) — `always` unless a card's once (a once
   *  grant to All agents is spent by the FIRST use, whoever makes it: one use, not one per conversation).
   *  `reach` (lane key-instance-scope): 'opened' (the default) | 'instance' | {taskGroups: [ids]} — PURE reachOf, refused by name. */
  function grant(keyId, subjects, { by = 'user', mode = 'always', fromAsk = false, reach = 'opened', except = [], only = [], door = null } = {}) {
    if (db.bad) return named('failed', unreadWords());   // r3074 (3)   // the chain's cure (C): + only (the Task Group subjects marked «仅本组»)
    const k = keyById(keyId);
    if (!k) return named('not_found');
    if (k.revokedAt) return named('key_revoked');
    const list = [...new Set((Array.isArray(subjects) ? subjects : [subjects]).map(String))];   // (named twice is granted once)
    if (!list.length) return named('bad_args', 'name at least one conversation or task group');
    const badOne = list.find((s) => !A.isSubject(s) || s === 'external');
    if (badOne) return named('bad_args', badOne === 'external' ? 'an outside caller (external) is not grantable yet — L3' : `not a conversation, a task group or all agents (everyone:*): "${String(badOne).slice(0, 80)}"`);
    { const no = teamKept(k, door, list); if (no) return no; }
    if (!A.MODES.includes(mode)) return named('bad_args', 'mode is always or once');
    const rch = A.reachOf(reach);
    if (rch === null) return named('bad_args', 'reach is opened, instance or {taskGroups: [task ids]}');
    if (!Array.isArray(except)) return named('bad_args', 'except is a list of the conversations / Task Groups left out');
    const t = now(), added = [];
    const grants = db.grants.slice();
    const rows = [];
    for (const s of list) {
      // (B-574d: one that is there already may be on its way to the disk yet, and whoever asks hears of that; one whose rows were taken back since, for the disk refused them, is given anew)
      const there = mode === 'always' && grants.filter((g) => g.keyId === k.id && g.subject === s && g.mode === 'always').find((g) => { const st = grantsOf(); return !st || st.rowsFor('automation-key-use', g.id).length > 0; });
      if (there) { stillOut(there); rows.push(...byHand(there.id, by)); continue; }
      if (mode === 'always') for (const g of grants.filter((x) => x.keyId === k.id && x.subject === s && x.mode === 'always')) grants.splice(grants.indexOf(g), 1);
      const id = newId('ag');
      // lane grants-unify: the grant's WHO and REACH are rows of the ONE store (the record keeps the rest)
      // «除了»: a Task Group grant — or one to All agents (lane key-grant-everyone) — may leave members out (a conversation
      // grant names no members — none ride it)
      const use0 = A.useRowForSubject(s), use1 = use0 && (/^group:/.test(s) || s === A.EVERYONE_SUBJECT) ? { ...use0, except } : use0, reachRow = A.reachRowFor(rch);
      const use = use1 && /^group:/.test(s) && Array.isArray(only) && only.map(String).includes(s) ? { ...use1, to: use1.to.map((e) => (e.kind === 'group' ? { ...e, only: true } : e)) } : use1;   // the chain's cure (C)
      if (use) use.to = GM.toAs(use.to, by);   // (row B-2484: what a start gave says so on its entry)
      rows.push({ door: 'automation-key-use', resource: id, ...use });
      if (reachRow) rows.push({ door: 'automation-key-reach', resource: id, ...reachRow });
      const g = A.grantOf({ id, keyId: k.id, mode, at: t, by: String(by).slice(0, 60), spentAt: null, use: { door: 'automation-key-use', resource: id, ...use }, reachRow: reachRow ? { door: 'automation-key-reach', resource: id, ...reachRow } : null });
      grants.push(g); added.push(g);
    }
    if (!added.length && !rows.length) return { ok: true, added: [], already: true };
    { const w = writeRows(rows, by); if (!w.ok) return named('failed', `the grants could not be written (${w.code}: ${w.error || ''})`); }
    write({ keys: db.keys, grants }); heard({ gives: true });
    for (const g of added) audit({ keyId: k.id, subject: g.subject, verb: 'key.grant', ok: true, by, ask: mode === 'once' ? 'once' : null, args: { reach: A.reachKind(g.reach) } });
    // a card up for a pair an ALWAYS grant now covers (the owner granted in the WINDOW meanwhile) settles allowed — a card's
    // own answer (once or always) settles only that card, in answer() (q-048 verify M3: one card per verb)
    // lane grants-unify: «covers» is THE model's answer over the new grant's use row (its own conversation, one of its
    // Task Groups — minus the members the owner left out), never a hand-written membership test
    const covers = (g, q) => { const at = GM.groupsAsNow(groupsNow, (q.groups || []).map((x) => String(x).replace(/^group:/, '')), lineageIn(q.inherited), String(q.subject).replace(/^session:/, '')); return GM.admits([A.useRowOf(g)].filter(Boolean), { conversationKeys: [String(q.subject).replace(/^session:/, '')], groupIds: at.ids, ...(q.groupsUnreadable === true || at.unreadable ? { groupsUnreadable: true } : {}), ...require('./groups-hold.js').fact() , inheritedGroupIds: at.inherited, forkOf: q.forkOf || null }).ok; };   // the ask's RECORDED groups judged under the hold (held ⇒ never «covered»: the card stays the person's)   // lane lg-group-parents U3d: + the asker's lineage (recorded on the ask)
    // B-574d (主开发 r17957): …and it ends behind the landing, as a card's own answer does: the call lets nothing act before that, and a grant that the disk refuses is «always allowed» nowhere
    const up = mode === 'always' && !fromAsk ? [...asks.values()].flatMap((q) => { const g = q.keyId === k.id ? added.find((x) => covers(x, q)) : null; return g ? [[q, g]] : []; }) : [];
    if (up.length) {
      const given = GS.answering(grantsOf(), () => { for (const [, g] of up) stillOut(g); }, { own: true }), landed = given.none ? null : given.landed();
      for (const [q, g] of up) { settle(q, 'always', { answeredBy: by, why: 'granted', card: !landed }); if (landed) endsBehind(q, { as: 'always', key: q.keyId, subject: q.subject, grant: g.id }, landed); }
    }
    return { ok: true, added, ...(added.length ? {} : { already: true }) };
  }
  /** row B-2484: A PERSON'S HAND ON A GRANT THAT A START GAVE makes it the person's (given again by hand, or its reach changed): its row as it stands, for the ONE writer, which ends the mark at a person's word → [the row] | [] */
  function byHand(id, by) {
    const st = /^user\b/.test(String(by || 'user')) ? grantsOf() : null, [r] = st ? st.rowsFor('automation-key-use', id) : [];
    return r && GM.laidIn(r).length ? [{ door: 'automation-key-use', resource: id, to: r.to, except: r.except || [] }] : [];
  }
  /** …a mint, a grant and an edit FOR A STEP THAT MUST NOT GO BEFORE THEY ARE ON THE DISK (a team's making and the confirm of its key, src/server/team-act.js): each stands in memory at once and reaches the disk a moment later
   *  (row B-574d), so these answer behind the landing, of the list and of the grants' rows. One the disk refuses ⇒ `not_written` in the words of what stands, and nothing else of what the act had answered: a new key or
   *  grant is taken back by then, by itself, and of an edit what the disk's key and the new one both let through is left (`takeBack`) */
  async function landed(act) { const r = await GS.landing(grantsOf(), act); return r && r.half ? named(r.code, r.error, { grantHalf: r.half }) : r; }   // (`grantHalf`: the page's word for it, src/lib/utils.js grantHalfWords)
  const mintLanded = (o) => landed(() => mint(o)), grantLanded = (...x) => landed(() => grant(...x)), editLanded = (...x) => landed(() => edit(...x));
  /** 编辑… (lane key-folder-picker-all — the owner's edit after minting): the key's verbs and limits become his pick through
   *  the mint's own rules (PURE editPlan — refused by name, never trimmed) and the mint's own store write; `scopes` / `limits`
   *  undefined = the key's own; a key minted before limits gets its first ones HERE, never by a default. The value, the
   *  digest and the grants are untouched. Audited `key.scopes` (the change in words) and `key.limits` (when limits came).
   *  `base` (row B-acf4): the stamp of the key its page read (publicKey's), held against the key as it stands, here, with nothing between it and the write; with none the save may only take away. */
  function edit(keyId, { scopes, limits, plan: lines } = {}, { by = 'user', base = null, realpath = null, door = null } = {}) {
    if (vaultState() !== 'unlocked') return named(vaultState() === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
    db = read();
    if (db.bad) return named('failed', unreadWords());
    const k = keyById(keyId);
    if (!k) return named('not_found');
    if (k.revokedAt) return named('key_revoked');
    { const no = teamKept(k, door); if (no) return no; }
    const plan = A.editPlan(k, { scopes, limits, plan: lines });
    if (!plan.ok) return plan;
    const next = { ...k, scopes: plan.scopes, limits: plan.limits, ...(plan.plan ? { plan: plan.plan } : {}) };
    if (A.keyStamp(next) !== A.keyStamp(k)) { const no = overWhatStands({ base, now: A.keyStamp(k), gives: () => A.keyGives(k, next, { realpath }) }); if (no) return no; }   // (one whose outcome is what stands gives nothing beyond it, whatever its page read: it goes on to the write, and whoever sent it hears whether the disk has that: 主开发 r17825)
    const was = filed('keys', k.id);
    write({ keys: db.keys.map((x) => (x.id === k.id ? next : x)), grants: db.grants });
    // (held against what the disk has and against what stood here: an earlier save may be on its way yet, and this one can undo it)
    if (A.keyGives(next, k).length) cuts.push({ seq, key: next });
    heard({ gives: !was || A.keyGives(was, next).length > 0 || A.keyGives(k, next).length > 0, takes: A.keyGives(next, k).length > 0 || (!!was && A.keyGives(next, was).length > 0) });
    if (plan.added.length || plan.removed.length) audit({ keyId: k.id, subject: 'owner', verb: 'key.scopes', ok: true, by, note: A.scopesChangeWords(plan) });
    if (A.keyStamp({ ...next, scopes: k.scopes }) !== A.keyStamp(k)) audit({ keyId: k.id, subject: 'owner', verb: 'key.limits', ok: true, by });   // (one line for an act: a Save of the limits that stand already changes none. The lines of a team's key are such a limit)
    return { ok: true, key: A.publicKey(next), added: plan.added, removed: plan.removed };
  }
  /** The one question of a whole value that is saved (src/list-stamp.js): is it saved over what stands → null | the refusal by name, and nothing is written */
  const overWhatStands = (o) => { const { ok, code, ...facts } = LS.baseVerdict(o); return ok ? null : named(code, null, facts); };
  /** AN EDIT AS A PAGE OR A SCRIPT SENDS IT. One that does not say which key it read is judged by what it would give, a folder of it by its REAL path: read here, off the loop and bounded,
   *  before the edit reads the key; one that could not be read counts as given. */
  async function save(keyId, body = {}, opts = {}) {
    let realpath = null;
    if ((opts.base === undefined || opts.base === null) && body.limits) {
      const k = keyById(keyId), had = k ? A.limitsOf(k.limits) || A.limitsOf(A.DEFAULT_LIMITS) : null, asks = A.limitsOf(body.limits);
      if (had && asks && !had.cwdRoots.includes(A.ALL_PATHS) && asks.cwdRoots.some((r) => !had.cwdRoots.includes(r))) { const reals = await realpathsOf([...had.cwdRoots, ...asks.cwdRoots]).catch(() => new Map()); realpath = (p) => (reals.has(p) ? reals.get(p) : null); }
    }
    return edit(keyId, body, { ...opts, realpath });
  }
  /** THE REACH OF A GRANT, changed (lane key-instance-scope — the Vault window's reach chip on a 授权给 chip): the same store
   *  write the first-use card makes, on an existing row; audited `key.reach`. → { ok, grant } | a named refusal. */
  function setReach(grantId, reach, { by = 'user', base = null, door = null } = {}) {
    db = read();   // the rows as they stand in the grants store now, and nothing between them and the write (row B-acf4)
    if (db.bad) return named('failed', unreadWords());   // r3074 (3)
    const g = db.grants.find((x) => x.id === grantId);
    if (!g) return named('not_found');
    const k = keyById(g.keyId);
    if (!k || k.revokedAt) return named('key_revoked');
    { const no = teamKept(k, door); if (no) return no; }
    const rch = A.reachOf(reach);
    if (rch === null) return named('bad_args', 'reach is opened, instance or {taskGroups: [task ids]}');
    // lane grants-unify: the reach is the grant's reach row (the members it left out kept while the kind stays)
    const was = g.reachRow ? GM.normRow(g.reachRow) : null;
    const rr = A.reachRowFor(rch);
    const keepExcept = rr && was && was.ok && A.reachKind(rch) === A.reachKind(g.reach) ? was.row.except : [];
    // lane held-except-doors: a reach of another kind does not carry the old one's exceptions — named as it drops them
    const reachGone = was && was.ok && (!rr || keepExcept !== was.row.except) ? was.row.except : [];
    const next = A.grantOf({ ...g, reach: undefined, reachRow: rr ? { door: 'automation-key-reach', resource: g.id, to: rr.to, except: keepExcept } : null });
    if (A.grantStamp(next) !== A.grantStamp(g)) { const no = overWhatStands({ base, now: A.grantStamp(g), gives: () => A.reachGives(g, rch) }); if (no) return no; }   // row B-acf4; (what stands already: as in `edit`)
    { const w = writeRows([{ door: 'automation-key-reach', resource: g.id, to: rr ? rr.to : [], except: rr ? keepExcept : [], removeExcept: reachGone }, ...byHand(g.id, by)], by); if (!w.ok) return named('failed', `the grants could not be written (${w.code}: ${w.error || ''})`); }
    db = { ...db, grants: db.grants.map((x) => (x.id === g.id ? next : x)) };   // the reach stands in the grants store alone: the keys' own file holds nothing of it, so it is not written (a disk that refused it said «not done» of a reach that stood)
    if (A.grantStamp(next) !== A.grantStamp(g)) audit({ keyId: g.keyId, subject: g.subject, verb: 'key.reach', ok: true, by, args: { reach: A.reachKind(rch) } });
    return { ok: true, grant: { id: next.id, subject: next.subject, mode: next.mode, at: next.at, by: next.by, spentAt: next.spentAt, reach: next.reach, stamp: A.grantStamp(next) } };
  }
  /** «除了» (lane grants-unify): the members a Task Group grant leaves OUT (`except` — they never use the key through it) and
   *  the conversations its reach leaves out (`reachExcept`) — the grant's two rows rewritten through the ONE writer (a list
   *  absent = the row as it is); audited `key.except`. lane held-except-doors: `removeExcept` / `reachRemoveExcept` name each
   *  exception the dialog SAID it takes away (one left out unnamed ⇒ `except_unnamed`, 409, nothing written). → { ok, grant } |
   *  a named refusal. */
  /** the chain's cure (C, U5c): the «仅本组» switch of a Task Group grant (the key's «Grant … to» dialog) — on narrows it to the group
   *  itself, off includes its child groups again (said explicitly, only:false — the ONE writer widens only then). */
  function setOnly(grantId, on, { by = 'user', base = null, door = null } = {}) {
    db = read();
    if (db.bad) return named('failed', unreadWords());   // r3074 (3)
    if (typeof on !== 'boolean') return named('bad_args', '«this group only» is true or false — nothing was changed');   // its read: never a missing flag read as «off»
    const g = db.grants.find((x) => x.id === grantId);
    if (!g) return named('not_found');
    const k = keyById(g.keyId);
    if (!k || k.revokedAt) return named('key_revoked');
    { const no = teamKept(k, door); if (no) return no; }
    const n = g.use ? GM.normRow(g.use) : null;
    if (!n || !n.ok) return named('failed', 'this grant\'s row cannot be read — take it back and grant it again');
    if (!n.row.to.some((e) => e.kind === 'group')) return named('bad_args', '«this group only» is a switch of a Task Group grant');
    const to = n.row.to.map((e) => (e.kind === 'group' ? { ...e, only: on === true } : e));
    { const no = overWhatStands({ base, now: A.grantStamp(g), gives: () => rowGives(n.row, { ...n.row, to }) }); if (no) return no; }   // rows B-acf4, B-708a
    const w = writeRows([{ door: 'automation-key-use', resource: g.id, to, except: n.row.except }], by);
    if (!w.ok) return named('failed', 'the grant could not be written — nothing changed');
    const use = { door: 'automation-key-use', resource: g.id, to: to.map((e) => (e.only === false ? GM.bareOf(e) : e)), except: n.row.except };
    const next = A.grantOf({ ...g, reach: undefined, use, reachRow: g.reachRow });
    if (next) db = { ...db, grants: db.grants.map((x) => (x.id === g.id ? next : x)) };
    audit({ keyId: g.keyId, subject: g.subject, verb: 'key.only', ok: true, by, args: { only: on === true } });
    return { ok: true, grant: { id: g.id, subject: g.subject, only: on === true, stamp: A.grantStamp(next || g) } };
  }
  function setExcept(grantId, { except, reachExcept, removeExcept = [], reachRemoveExcept = [] } = {}, { by = 'user', door = null } = {}) {
    db = read();   // …as in the two above: the rows it writes back beside the exceptions are the ones that stand
    if (db.bad) return named('failed', unreadWords());   // r3074 (3)
    const g = db.grants.find((x) => x.id === grantId);
    if (!g) return named('not_found');
    const k = keyById(g.keyId);
    if (!k || k.revokedAt) return named('key_revoked');
    { const no = teamKept(k, door); if (no) return no; }
    for (const [f, v] of [['except', except], ['reachExcept', reachExcept]]) if (v !== undefined && !Array.isArray(v)) return named('bad_args', `${f} is a list of the conversations / Task Groups left out`);
    if (except === undefined && reachExcept === undefined) return named('bad_args', 'name except and / or reachExcept');
    const rows = [];
    let use = g.use, reachRow = g.reachRow;
    if (except !== undefined) {
      const n = g.use ? GM.normRow(g.use) : null;
      if (!n || !n.ok) return named('failed', 'this grant\'s row cannot be read — take it back and grant it again');
      if (except.length && !n.row.to.some((e) => e.kind === 'group' || e.kind === 'everyone')) return named('bad_args', 'a grant to one conversation has no members to leave out');
      use = { door: 'automation-key-use', resource: g.id, to: n.row.to, except };
      rows.push({ ...use, removeExcept: Array.isArray(removeExcept) ? removeExcept : [] });
    }
    if (reachExcept !== undefined) {
      const n = g.reachRow ? GM.normRow(g.reachRow) : null;
      if (!n || !n.ok) { if (reachExcept.length) return named('bad_args', 'this grant reaches only what it opened — nothing to leave out'); }
      else { reachRow = { door: 'automation-key-reach', resource: g.id, to: n.row.to, except: reachExcept }; rows.push({ ...reachRow, removeExcept: Array.isArray(reachRemoveExcept) ? reachRemoveExcept : [] }); }
    }
    if (rows.length) { const w = writeRows(rows, by); if (!w.ok) return w.code === 'except_unnamed' ? named('except_unnamed', null, { principal: w.principal }) : named(w.code === 'bad_except' || w.code === 'except_conflicts' ? 'bad_args' : 'failed', `the exceptions could not be written (${w.code}: ${w.error || ''})`); }
    const next = A.grantOf({ ...g, reach: undefined, use, reachRow });
    if (next) db = { ...db, grants: db.grants.map((x) => (x.id === g.id ? next : x)) };
    audit({ keyId: g.keyId, subject: g.subject, verb: 'key.except', ok: true, by, args: { except: Array.isArray(except) ? except.length : null, reachExcept: Array.isArray(reachExcept) ? reachExcept.length : null } });
    return { ok: true, grant: { id: g.id, subject: g.subject } };
  }
  /** Take a grant back (the window's ✕ on a 授权给 chip). */
  function ungrant(grantId, { by = 'user', door = null } = {}) {
    if (db.bad) return named('failed', unreadWords());   // r3074 (3)
    const g = db.grants.find((x) => x.id === grantId);
    if (!g) return named('not_found');
    { const no = teamKept(keyById(g.keyId), door); if (no) return no; }
    { const w = dropRows([g], by); if (!w.ok) return named('failed', `the grants could not be written (${w.code}: ${w.error || ''})`); }   // lane grants-unify: nobody, at once
    write({ keys: db.keys, grants: db.grants.filter((x) => x.id !== grantId) });   // (its rows are the no, and whoever asked waits for those: the record alone admits nobody)
    audit({ keyId: g.keyId, subject: g.subject, verb: 'key.ungrant', ok: true, by });
    return { ok: true };
  }
  /** 清理已结束的授权 (lane vault-key-row-compact — the key row's ONE cleanup door): take back EVERY grant of this key whose
   *  conversation is not running (PURE grantEnded over `live`, the running conversations' subjects the route read at the
   *  press — a grant to a conversation that is gone can never be used) — ONE store write and ONE audit line naming what
   *  went (`key.prune`, its note). → { ok, removed: [subjects] } (none ended ⇒ removed: []). The rows say `ended:` before who pressed: a clearing away, never a person's taking back (row B-604a: src/server/start-ticks.js hears). */
  function pruneEnded(keyId, live, { by = 'user' } = {}) {
    if (db.bad) return named('failed', unreadWords());   // r3074 (3)
    const k = keyById(keyId);
    if (!k) return named('not_found');
    const gone = db.grants.filter((g) => g.keyId === k.id && A.grantEnded(g, live));
    return gone.length ? letEnd(k, gone, by) : { ok: true, removed: [] };
  }
  /** row B-2484: THE GRANTS A START GAVE TO CONVERSATIONS THAT ARE GONE FOR GOOD (`ids`: the grants store names them after its second look, src/server/gone-entries.js) go whole, as the ones above → how many went */
  function endGrants(ids, by = 'system') {
    if (db.bad) return 0;
    const all = db.grants.filter((g) => ids.includes(g.id)); let n = 0;
    for (const k of db.keys) { const gone = all.filter((g) => g.keyId === k.id), a = gone.length ? letEnd(k, gone, by) : null; if (a && a.ok) n += gone.length; else if (a) log(`key ${k.id}: ${gone.length} grant(s) to conversations that are gone for good were not taken off whole (${a.code}); asked again at the next look`); }
    return n;
  }
  function letEnd(k, gone, by) {
    { const w = dropRows(gone, `ended:${by}`); if (!w.ok) return named('failed', `the grants could not be written (${w.code}: ${w.error || ''})`); }
    write({ keys: db.keys, grants: db.grants.filter((g) => !gone.includes(g)) });
    audit({ keyId: k.id, subject: 'owner', verb: 'key.prune', ok: true, by, note: A.pruneWords(gone.map((g) => g.subject)) });
    return { ok: true, removed: gone.map((g) => g.subject) };
  }
  /** The window's list: every key (public fields) with its grants (never a value, never a digest). */
  function list() {
    db = read();
    // r3074 (2): «could not be read», never an empty list as a fact — the reply carries the mark (the page says it)
    if (db.bad) return { ok: true, state: vaultState(), keys: [], held: { code: 'automation_unread', why: unreadWords(), file: db.badFile || 'data/automation-keys.json' } };
    // lane grants-unify: + each grant's exceptions (the members its Task Group grant / its reach leaves out), as the store keeps them
    const exceptOf = (row) => { const n = row ? GM.normRow(row) : null; return n && n.ok ? n.row.except : []; };
    const onlyOf = (row) => { const n = row ? GM.normRow(row) : null; return !!(n && n.ok && n.row.to.some((e) => e.kind === 'group' && e.only === true)); };   // the chain's cure (C)
    return { ok: true, state: vaultState(), keys: keysSeen().map((k) => ({ ...A.publicKey(k), grants: db.grants.filter((g) => g.keyId === k.id).map((g) => ({ id: g.id, subject: g.subject, mode: g.mode, at: g.at, by: g.by, spentAt: g.spentAt, reach: g.reach, except: exceptOf(g.use), reachExcept: exceptOf(g.reachRow), ...(onlyOf(g.use) ? { only: true } : {}), stamp: A.grantStamp(g) })) })), asks: listAsks() };
  }
  /** The Vault window's inventory rows (src/server/vault-contents.js, group «Automation keys»): one row per live key —
   *  names and dates only; `vaultReveal` = its value, ONE per reveal (the contents' door audits it `vault-reveal`). */
  function vaultRows() {
    return keysSeen().filter((k) => !k.revokedAt).map((k) => ({ entry: A.entryOf(k.id), field: 'key', kind: 'api-key', label: k.name, detail: 'Only to hand to an outside party', createdAt: k.createdAt, bytes: 48 }));
  }
  /** r5889 (2): a key whose value may be revealed — none revoked, none whose revoke is taken (its value is gone) */
  const revealable = (id) => { const k = id ? keyById(id) : null; return k && !k.revokedAt && !taken.has(k.id) ? k : null; };
  function vaultReveal(entry) {
    if (db.bad) throw heldError();   // r3104 (a): the hold, never «nothing to reveal»
    const k = revealable(A.keyIdOfEntry(entry));
    if (!k) return null;
    const g = vault.secretGet(A.entryOf(k.id));
    if (!g || !g.ok) throw Object.assign(new Error((g && g.code) || 'error'), { code: (g && g.code) || 'error' });
    if (!g.value) return null;
    try { return g.value.toString('utf8'); } finally { g.value.fill(0); }
  }

  // ── THE FIRST-USE CARD (hub-act-ask's discipline) ──
  // q-048 verify M3: ONE CARD PER VERB — the pair is key × conversation × verb; a joined verb rode the first one's card
  // (it named only that verb) and an Always for a rename released a waiting billed open. Each answer releases its own
  const pairOf = (keyId, subject, verb) => `${keyId}|${subject}|${verb}`;
  function listAsks() { return [...asks.values()].map((q) => ({ askId: q.askId, keyId: q.keyId, key: q.keyName, subject: q.subject, who: q.who, verb: q.verb, waiting: q.waiters.length, askedAt: q.askedAt, expiresAt: q.askedAt + A.ASK_TTL_MS })); }
  function settle(q, outcome, { answeredBy = null, why = outcome, card = true } = {}) {   // `card: false`: its item ends behind the landing (B-574d)
    if (!asks.has(q.askId)) return false;
    asks.delete(q.askId);
    if (byPair.get(q.pair) === q.askId) byPair.delete(q.pair);
    settled.set(q.askId, outcome === 'expired' ? 'expired' : 'settled');
    while (settled.size > SETTLED_MAX) settled.delete(settled.keys().next().value);
    try { timers.clear(q.timer); } catch { }
    const pressed = outcome === 'denied' && why === 'answered' && /^user\b/.test(String(answeredBy || '')), cid = /^session:/.test(q.subject) ? q.subject.slice(8) : '';
    if (pressed || (outcome === 'denied' && /-by-user\b/.test(String(why)))) { saidNo.add(`${q.keyId} ${q.subject}`); while (saidNo.size > RECENT_MAX) saidNo.delete(saidNo.values().next().value); }
    // (row B-3fdf; one that has the key by now, by an Always on the card of another verb: this No is about this verb alone)
    if (noHeard && pressed && cid) try { if (!((keyStands(q.keyId, [cid]) || [])[0] || {}).given) noHeard(q.keyId, cid); } catch (e) { log(`${q.sessionKey || q.askId}: the No to key ${q.keyId} could not be laid over what was ticked for it (${(e && e.code) || 'an error'})`); }
    if (outcome === 'denied' || outcome === 'expired') { quiet.set(q.pair, now() + A.ASK_QUIET_MS); while (quiet.size > RECENT_MAX) quiet.delete(quiet.keys().next().value); } else quiet.delete(q.pair);
    if (card && q.todoId && userTodos) { try { const it = userTodos.get?.(q.todoId); if (it && it.status === 'open') userTodos.setStatus(q.todoId, 'done', outcome === 'expired' ? 'ask-expired' : why === 'gone' ? 'ask-over' : outcome); } catch (e) { notEnded(q.todoId, outcome, e); } }
    log(`${q.sessionKey || q.askId}: the ask to use key ${q.keyId} for ${q.verb} ${outcome === 'expired' ? 'got no answer in 60 s' : outcome}${answeredBy ? ` by ${answeredBy}` : ''} (${q.waiters.length} call(s))`);
    for (const w of q.waiters) { try { w(outcome, answeredBy); } catch { } }
    return true;
  }
  /** Ask the owner (≤ 60 s). → Promise<{outcome, answeredBy}> (`allowed` | `always` | `denied` | `expired` | `unfiled` | `quiet` | `vault_locked` | `gone`).
   *  `signal` = the call's own (the door aborts it when the caller's request closes): q-048 verify M1 — a caller that went
   *  away is WITHDRAWN from the card, and its last waiter gone closes the card (ask-over), so an answer runs nothing */
  function ask({ key, caller, verb, signal = null, args = null, only = null }) {   // the chain's cure (B): + the «仅本组» entry that held the caller out
    const subject = `session:${caller.conversationId}`, pair = pairOf(key.id, subject, verb);
    const q0 = quiet.get(pair);
    if (q0 && q0 > now()) return Promise.resolve({ outcome: 'quiet', until: q0 });
    if (signal && signal.aborted) return Promise.resolve({ outcome: 'gone' });
    return new Promise((resolve) => {
      const waiter = (outcome, answeredBy) => resolve({ outcome, answeredBy });
      const withdrawOn = (q) => signal && signal.addEventListener('abort', () => {
        if (!asks.has(q.askId) || !q.waiters.includes(waiter)) return;
        q.waiters = q.waiters.filter((x) => x !== waiter);
        resolve({ outcome: 'gone' });
        if (!q.waiters.length) settle(q, 'gone', { why: 'gone' });
      }, { once: true });
      const open = byPair.get(pair);
      if (open && asks.has(open)) { asks.get(open).waiters.push(waiter); withdrawOn(asks.get(open)); return; }
      const askId = randomBytes(16).toString('hex');
      const who = String(caller.name || caller.sessionKey || caller.conversationId).slice(0, 80);
      const q = { askId, pair, keyId: key.id, keyName: key.name, subject, groups: (caller.groups || []).map((g) => `group:${g}`), inherited: lineageIn(caller.inherited),   /* lane lg-group-parents U3d */ ...(caller.groupsUnreadable === true ? { groupsUnreadable: true } : {}), ...(caller.forkOf ? { forkOf: caller.forkOf } : {}), sessionKey: caller.sessionKey || null, who, verb, askedAt: now(), waiters: [waiter], todoId: null, timer: null };
      asks.set(askId, q); byPair.set(pair, askId);
      if (userTodos) {
        try {
          const verbWord = verb;   // the verb's id (a closed-table name — the same in every language; a parameter is never translated)
          // B-dbba (lane automation-open-permission-resolve): an open's card says WHAT it would open — the name the caller gave and
          // the folder, as the audit line keeps them (names only, bounded); another verb's card is as before
          const openArgs = verb === 'conversations.open' && args && typeof args === 'object' ? { name: args.name ? String(args.name).slice(0, 60) : '', cwd: String(args.cwd || '').slice(0, 200) } : null;
          const openLine = openArgs ? (openArgs.name ? { key: 'This call would open "{name}" in {cwd}.', params: { name: openArgs.name, cwd: openArgs.cwd } } : { key: 'This call would open a conversation in {cwd}.', params: { cwd: openArgs.cwd } }) : null;
          // lane key-folder-picker-all: an open's card names the KEY's folders as well — 「所有路径」 for `/`, else each root
          // covering its subfolders (the owner decides with the bounds in view)
          const roots = openArgs ? ((A.limitsOf(key.limits) || {}).cwdRoots || []) : [];
          const rootsLine = !openArgs ? null : A.allPaths(key.limits) ? { key: "The key's folders: all paths — any folder on this VibeSpace." }
            : { key: "The key's folders: {roots} (with their subfolders).", params: { roots: roots.join(', ').slice(0, 300) } };
          const fill = (k, p) => k.replace(/\{(\w+)\}/g, (_, n) => (p && p[n] != null ? String(p[n]) : `{${n}}`));
          const D1 = 'Allow once lets this call go ahead. Always grants the key to this conversation (the Vault window lists it; take it back there). Deny refuses it and asks no more for 10 minutes. No answer in 60 s: refused. The key\'s value is never shown to the conversation.';
          // row B-3fdf (主开发 r17820): where the key was ticked at the start of its window, or is offered to it since, Deny ends that too, and the card says so. Anywhere else it is as it was
          let takes = false; try { takes = !!(noTakes && caller.conversationId && noTakes(key.id, String(caller.conversationId))); } catch (e) { log(`${q.sessionKey || q.askId}: whether a No to key ${key.id} takes back what was ticked for it could not be told (${(e && e.code) || 'an error'}): its card says nothing of that`); }
          const D_NO = takes ? 'Deny also takes back this key, which was ticked for this window at its start; you can give it again on its row in the Vault window.' : null;
          // lane key-grant-everyone: the card names the WHO it does not offer — All agents, on the key's row (never a bare everyone:*)
          // the chain's cure (B): a key refused by a «仅本组» entry says THAT on its card, with the door that changes it
          const onlyGroup = only && only.id ? (() => { let n = null; try { n = typeof groupNameOf === 'function' ? groupNameOf(only.id) : null; } catch { n = null; } return String(n || only.id); })() : null;
          const onlyLine = onlyGroup ? { key: 'The key is granted to this conversation\'s parent Task Group "{group}" as "this group only" — its child groups are not included. Change that entry on the key\'s row in the Vault window.', params: { group: onlyGroup } } : null;
          const D_ALL = 'Always grants it to this conversation only — to let every conversation here use it without asking, grant the key to All agents on its row in the Vault window.';
          const it = userTodos.add(caller.sessionKey || 'vault', {
            origin: 'vault', urgency: 'urgent', kind: 'action', by: 'agent', sessionName: who, expiresAt: q.askedAt + A.ASK_TTL_MS,
            text: `${who} wants to use the automation key "${key.name}" (${verbWord})`,
            detail: [onlyLine ? fill(onlyLine.key, onlyLine.params) : null, openLine ? fill(openLine.key, openLine.params) : null, rootsLine ? fill(rootsLine.key, rootsLine.params) : null, D1, D_NO, 'The reach says which other conversations it may rename, end or archive with this key: only the ones it opens (the default), the conversations of its Task Groups, or every conversation on this VibeSpace — change it later on the key\'s row in the Vault window.', D_ALL].filter(Boolean).join('\n'),
            i18n: { text: { key: '{who} wants to use the automation key "{key}" ({verb})', params: { who, key: key.name, verb: verbWord } },
              detail: [...(onlyLine ? [onlyLine] : []), ...(openLine ? [openLine] : []), ...(rootsLine ? [rootsLine] : []), { key: D1 }, ...(D_NO ? [{ key: D_NO }] : []),
                // lane key-instance-scope: the card offers the grant's REACH beside its answers (the client draws the three choices off action.groups)
                { key: 'The reach says which other conversations it may rename, end or archive with this key: only the ones it opens (the default), the conversations of its Task Groups, or every conversation on this VibeSpace — change it later on the key\'s row in the Vault window.' }, { key: D_ALL }] },
            action: { type: 'automation-ask', askId, keyId: key.id, key: String(key.name).slice(0, 60), verb, subject, groups: ((mine) => [...mine.slice(0, 4), ...(mine.length > 4 ? [`+${mine.length - 4}`] : [])].join(' '))(groupIdsOfAsk(q)) },   // the caller's Task Group ids, space-joined (an action field is a string of at most 200 characters; an id is up to 42 — row B-96a4 —: four whole ones, never a cut one, then «+n» for the rest; the answer grants by all of them)
          });
          q.todoId = it && it.id;
        } catch (e) {
          asks.delete(askId); byPair.delete(pair);
          log(`${q.sessionKey || q.askId}: the ask to use key ${key.id} could not be filed in For you: ${e.message}`);
          resolve({ outcome: 'unfiled' });
          return;
        }
      }
      q.timer = timers.set(() => settle(q, 'expired', { why: 'timeout' }), A.ASK_TTL_MS);
      q.timer?.unref?.();
      withdrawOn(q);
    });
  }
  /** A PERSON's answer (the cookie route): once ⇒ a once-grant spent by the waiting call(s) · always ⇒ an always-grant to
   *  the conversation · deny. `reach` (lane key-instance-scope): 'opened' (the default) | 'groups' (the caller's Task Groups
   *  — the card named them) | 'instance'. → { ok, state } | a named refusal (ask_unknown / ask_settled / ask_expired). */
  function answer(askId, { answer: a, answeredBy = 'user', reach = 'opened' } = {}) {
    const id = String(askId || '');
    const q = asks.get(id);
    if (!q) return named(settled.get(id) === 'expired' ? 'ask_expired' : settled.has(id) ? 'ask_settled' : 'ask_unknown');
    if (now() - q.askedAt >= A.ASK_TTL_MS) { settle(q, 'expired', { why: 'timeout' }); return named('ask_expired'); }
    if (!['once', 'always', 'deny'].includes(a)) return named('bad_args', 'the answer is once, always or deny');
    if (a === 'deny') { settle(q, 'denied', { answeredBy, why: 'answered' }); return { ok: true, state: 'denied' }; }
    const rk = reach == null || reach === '' ? 'opened' : reach;
    if (!A.REACHES.includes(rk)) return named('bad_args', 'the reach is opened, groups or instance');
    const groups = groupIdsOfAsk(q);
    // row B-96a4: the card can have waited for minutes — a group archived since is not in the reach the answer writes (it would come alive when the group does)
    const at = GM.groupsAsNow(groupsNow, groups), standing = GM.livingOf(at.ids);
    if (rk === 'groups' && at.unreadable) return named('groups_unreadable', 'the Task Groups cannot be read right now, so the reach «its Task Groups» cannot be written — nothing was granted; the card stays');
    if (rk === 'groups' && !standing.length) return named('bad_args', 'that conversation is in no Task Group — the reach is opened or instance');
    if (vaultState() !== 'unlocked') { settle(q, 'vault_locked', { answeredBy }); return named('vault_locked'); }
    const given = GS.answering(grantsOf(), () => grant(q.keyId, [q.subject], { by: answeredBy, mode: a === 'always' ? 'always' : 'once', fromAsk: true, reach: rk === 'groups' ? { taskGroups: standing } : rk }), { own: true }), g = given.value;
    if (!g.ok) { settle(q, 'denied', { answeredBy, why: g.code }); return g; }
    const as = a === 'always' ? 'always' : 'allowed', said = { ok: true, state: as };
    settle(q, as, { answeredBy, why: 'answered', card: given.none });   // THIS card only (verify M3: another verb's card waits for its own answer)
    if (given.none) return said;
    // B-574d (主开发 r17844): the call waits for the disk (`use`, below), and its card with it, without buttons, and ends by what came of it. Not on the disk: the grant is taken back, the call is refused, nothing ran, and the card says so
    return endsBehind(q, { as, key: q.keyId, subject: q.subject, ...((g.added || [])[0] ? { grant: g.added[0].id } : {}) }, given.landed())
      .then((r) => (r.ok ? said : named('not_written', 'the storage did not write your answer (it is slow or failing), so nothing ran; the agent can ask again', { grantHalf: 'given' })));
  }
  /** the card of `q`, whose key is on its way to the disk: without buttons till then, and it ends by what came of that → `landed`'s own answer */
  function endsBehind(q, saving, landed) {
    savingOn(q, saving);
    return landed.then((r) => {
      endCard(q.todoId, r.ok ? saving.as : 'ask-over', r.ok ? null : { notKept: 'key' });
      if (!r.ok) log(`${q.sessionKey || q.askId}: the permission to use key ${q.keyId} for ${q.verb} did not reach the disk: nothing ran`);
      return r;
    });
  }
  function savingOn(q, saving) { if (!q.todoId || !userTodos || typeof userTodos.reshapeItems !== 'function') return; try { userTodos.reshapeItems((it) => { if (it.id !== q.todoId || it.status !== 'open' || !it.action || it.action.askId !== q.askId) return false; it.action = { ...it.action, saving }; it.expiresAt = null; return true; }); } catch (e) { log(`${q.sessionKey || q.askId}: its card could not say that the permission is being saved (${(e && (e.code || e.name)) || 'Error'})`); } }
  function endCard(todoId, by, fact = null) { if (!todoId || !userTodos) return; try { const it = userTodos.get?.(todoId); if (it && it.status === 'open') { if (typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([todoId], by, fact); else userTodos.setStatus(todoId, 'done', by); } } catch (e) { notEnded(todoId, by, e); } }
  /** a card that For you did not let end stays there: the journal names it */
  const notEnded = (todoId, by, e) => log(`the first-use card ${todoId} could not end as ${by} (${(e && e.code) || 'refused'}): it stays in For you`);
  // THE ITEM AND THE ASK ARE ONE STATE: the item leaving 'open' by another door settles the ask refused; a reopen of an
  // ask that is over goes back to done
  if (userTodos && typeof userTodos.onStatus === 'function') {
    userTodos.onStatus((it, { status, by }) => {
      if (!it || !it.action || it.action.type !== ACTION_TYPE) return;
      const q = asks.get(String(it.action.askId || ''));
      if (status === 'open') { if (!q) { try { userTodos.setStatus(it.id, 'done', 'ask-over'); } catch { } } return; }
      if (!q || q.todoId !== it.id) return;
      settle(q, by === 'expired' ? 'expired' : 'denied', { why: by === 'expired' ? 'timeout' : `item-${String(status)}-by-${String(by || 'user')}` });
    });
  }
  /** Boot: a card a previous process filed can never be answered (the call it held died with it). One that was being saved (B-574d) ends by what the disk holds: the standing grant, or the one-time grant its call
   *  spent; with neither nothing ran, for a call spends on the disk before it acts. Where the list cannot be read, or the grants it names, the card says neither, and is asked again once
   *  it can (cardsAgain; the grants' own boot step: whenMade). Till then nothing is being saved in this life, so a person may close it (`unread`): a data/grants.json that this start could not read is read by the next one alone */
  function reconcile() {
    if (!userTodos) return 0;
    if (userTodos.isHeldUnread?.()) { userTodos.whenRead(() => { const n = reconcile(); if (n) log(`${n} first-use card(s) from before the restart resolved expired (at For you's read)`); }, 'the first-use cards reconcile'); return 0; }   // B-44f3: For you held unread — its list is empty because it is unread: the pass judges the FILE, at the read
    let n = 0; if (db.bad) db = read();
    try { for (const it of (userTodos.snapshot?.() || {}).open || []) if (it && it.action && it.action.type === ACTION_TYPE && !asks.has(it.action.askId)) { const s = it.action.saving; if (s && db.bad) { cardsWait = true; if (!s.unread) savingOn({ todoId: it.id, askId: it.action.askId }, { ...s, unread: true }); continue; } if (s) { const on = db.grants.some((g) => (s.as !== 'always' ? g.id === s.grant && g.spentAt : s.grant ? g.id === s.grant : g.keyId === s.key && g.subject === s.subject && g.mode === 'always')); endCard(it.id, on ? s.as : 'ask-over', on ? null : { notKept: 'restart' }); n++; continue; } try { userTodos.setStatus(it.id, 'done', 'ask-expired'); n++; } catch { } } } catch (e) { log(`automation ask reconcile failed: ${e.message}`); }
    if (cardsWait) grantsOf()?.whenMade?.(() => { db = read(); cardsAgain(); });
    return n;
  }
  // THE LOCK: every call waiting on a card answers 423 now; nothing is cached (a use reads the store and the vault's state each time).
  // lane vault-manual-and-lock (decision ③ — a lock ends every ONE-TIME grant): an «Allow once» its call never spent (the call
  // went away after the answer) is spent by the lock — the next use asks again; «Always» grants are the owner's and stay
  let lockedAt = null;   // the last lock act: a once-grant made at or before it is SPENT whatever the store says (one that is held writes nothing below)
  let locks = 0;         // lock acts so far — a once-grant a use RESERVED before a lock is never released after it (use() below)
  // q-043 L1 (int331 — BOOT IS A LOCK for once-grants): the vault is LOCKED after every start, so a once-grant PERSISTED from a
  // previous run (present in the store at construction) is spent at boot — else an unlock in THIS run would revive it. Captured by
  // identity (keyId·subject·at), so it survives db re-reads and never catches a grant made THIS run at the same (frozen-test) clock.
  const gkey = (g) => `${g.keyId}\u0000${g.subject}\u0000${g.at}`;
  const bootOnce = new Set(db.grants.filter((g) => g.mode === 'once' && !g.spentAt).map(gkey));
  const liveGrants = () => db.grants.map((g) => (g.mode === 'once' && !g.spentAt && ((lockedAt != null && Number(g.at) <= lockedAt) || bootOnce.has(gkey(g))) ? { ...g, spentAt: lockedAt || g.at } : g));
  if (typeof vault.onLock === 'function') vault.onLock(() => {
    for (const q of [...asks.values()]) settle(q, 'vault_locked', { why: 'locked' });
    const t = now(); lockedAt = t; locks++;
    const open = db.grants.filter((g) => g.mode === 'once' && !g.spentAt);
    if (!open.length || db.bad) return;
    write({ keys: db.keys, grants: db.grants.map((g) => (g.mode === 'once' && !g.spentAt ? { ...g, spentAt: t } : g)) });
    for (const g of open) audit({ keyId: g.keyId, subject: g.subject, verb: 'key.grant', ok: false, code: 'vault_locked', by: 'lock', ask: 'once' });
  });

  // ── THE LIMITS (lane automation-open-limits — the q-048 verify's M2) ──
  /** The EFFECTIVE open a call asks for — what the spawn would use: a value it does not name is the hub's default (the
   *  default account the create path bills, the instance's default model); no permission mode = the harness's own. */
  function effectiveOpen(args) {
    const a = args || {};
    const backend = a.backend || 'claude';
    let d = {};
    try { d = (typeof openFacts.defaults === 'function' && openFacts.defaults(backend)) || {}; } catch { d = {}; }
    return { backend, mode: a.mode || 'chat', cwd: a.cwd, accountId: a.pool || d.accountId || null, model: a.model || d.model || null, permissionMode: a.permission || null };
  }
  /** THE FOLDER'S OWN MODE, read anew and judged against the key's list → { ok: true, mode } (null: nothing resolved — another harness — so the harness's own
   *  stands) | the named refusal. Asked where no mode is known: an opening that names none, a resume whose record names none. */
  async function folderMode(k, cwd, backend, way = '') {
    let resolved = null;
    try { resolved = await openFacts.permissionDefault(cwd, backend); }
    catch (e) { return named(A.LIMIT_CODES.permissionModes, `the CLI's own permission setting for ${cwd} could not be read (${String((e && e.message) || e).slice(0, 120)}) — this key allows only what that setting is`, { field: 'permissionModes', limits: k.limits }); }
    const pv = A.permissionResolvedVerdict(k.limits, resolved);
    const on = way && !pv.ok && pv.resolved.reason === 'settings-unread' ? way : '';
    if (!pv.ok) return named(pv.code, `${pv.why}${on}`, { field: pv.field, limits: k.limits, resolved: { mode: pv.resolved.mode, layer: pv.resolved.layer || null } });
    return { ok: true, mode: pv.resolved ? pv.mode : null };
  }
  /** THE MODE A KEY'S RESUME BRINGS A CONVERSATION BACK IN (round 561, 主开发 r16199 M1), judged by the key's list as its opening is: the mode a person SAVED for its
   *  next start (`saved`: their own resume starts in it; no time is kept with the pick, so any pick counts), else the mode it RAN in, as its kept record says it
   *  (`ranIn`), else its folder's own setting, read anew. → { ok: true, mode } (null: another harness's own) | a named refusal: a mode outside the list
   *  (`missing`: that mode; ticking it cures the refusal), or one nobody can tell (no record, a folder on another machine). The start names it, so what is judged is what runs.
   *  `ranIn`: '' = the record says it ran with none named; null = the record says nothing of it. `openedIn`: its program's own word for «none named» at its opening, where nobody
   *  moved it since: it is judged as that opening was, so a key that may open one may bring it back, and a saved pick that is this same word is judged so too. `builtIn`: the harness's word for its own mode, null = it has none;
   *  `builtInAlso`: its program's other word for it. `offered(mode)`: does the limits form offer it (one it does not is named, and no tick is promised). `folderLate`: the conversation list did not answer, so the folder is not known YET */
  async function reopenMode(k, { backend = 'claude', ranIn = null, saved = null, builtIn = null, builtInAlso = null, offered = () => true, openedIn = '', cwd = null, hostId = null, folderLate = false } = {}) {
    const L = A.limitsOf(k.limits) || A.limitsOf(A.DEFAULT_LIMITS), allows = `this key allows ${L.permissionModes.join(', ') || 'none'}`;
    const no = (why, missing = null, said = `; ${allows}`) => named(A.LIMIT_CODES.permissionModes, `${why}${said}. ${missing && offered(missing) ? `The owner adds ${missing} with Edit… on the key's row in the Vault window, or a` : 'A'} person can resume it from its window`,
      { field: 'permissionModes', ...(missing ? { missing } : {}) });
    const word = (v) => { const m = typeof v === 'string' ? v.trim().slice(0, 80) : ''; return m && builtIn && m === builtInAlso ? builtIn : m; };
    const pick = word(saved), ran = word(ranIn) || openedIn;
    if (pick) return L.permissionModes.includes(pick) || (pick === openedIn && L.permissionModes.includes(A.HARNESS_DEFAULT)) ? { ok: true, mode: pick } : no(`the permission mode ${pick} was picked for it, by a person or by the opening that named it`, pick);
    // (still as opened: the start names the opening's own word all the same, for OpenCode would bring it back in the mode of its last MESSAGE, which may be another)
    if (ran) return L.permissionModes.includes(ran) || (openedIn && L.permissionModes.includes(A.HARNESS_DEFAULT)) ? { ok: true, mode: ran } : openedIn ? no('it runs in its harness\'s own permission mode', A.HARNESS_DEFAULT) : no(`it ran in the permission mode ${ran}`, ran);
    if (typeof openFacts.permissionDefault !== 'function') return no('the permission mode it ran in is not known');
    const here = !!cwd && !hostId, own = await folderMode(k, here ? String(cwd) : '', backend);
    const unsaid = 'its record does not say which permission mode it ran in';
    if (here && !own.ok) return no(`${unsaid}, and ${own.why}`, (own.resolved && own.resolved.mode) || null, '');
    if (!here && (!own.ok || own.mode !== null)) {   // (this machine's answer told one thing: its settings files decide)
      if (folderLate && !hostId) return named('store_unread', `${unsaid}, and the conversation list, which names its folder, did not answer in time — nothing started; ask again in a moment`);
      return no(`${unsaid}, and its folder's own setting cannot be read here`);
    }
    if (own.mode !== null) return { ok: true, mode: own.mode };
    // A HARNESS WITHOUT SUCH FILES: its built-in mode by its word; where it has no word the start names none, and Antigravity's wrapper then brings the conversation
    // back in the mode IT keeps for it, «Never ask» among them: so only where the record says that none was in force
    if (!builtIn && ranIn !== '') return no(`${unsaid}, and a start cannot name its harness's own mode`);
    return L.permissionModes.includes(A.HARNESS_DEFAULT) ? { ok: true, mode: builtIn } : no(ranIn === '' ? 'it runs in its harness\'s own permission mode' : `${unsaid}, and its harness's own is not one this key allows`, A.HARNESS_DEFAULT);
  }
  /** WHAT THE MODE JUDGED REALLY RUNS AS (row B-73e4, 主开发 r16461 (2)): on a machine where Codex's sandbox does not work a start is handed another mode than the one named, so a key
   *  for read-only alone got a chat that may write, and one for `default` with terminals a terminal without the sandbox. The harness's adapter says it (`openFacts.permissionReally`)
   *  and the key's list decides on that → null (as named, or a harness that says nothing) | the named refusal. A read that throws is refused: what would run is not known */
  async function notWhatRuns(k, backend, mode, { terminal = false, elsewhere = false, tail = () => '', ...extra } = {}) {
    if (typeof openFacts.permissionReally !== 'function') return null;
    const allows = k.team ? [mode] : (A.limitsOf(k.limits) || A.limitsOf(A.DEFAULT_LIMITS)).permissionModes, no = (why, missing) => named(A.LIMIT_CODES.permissionModes, `${why}; this key allows ${allows.join(', ') || 'none'}${tail(missing)}`, { field: 'permissionModes', ...extra, ...(missing ? { missing } : {}) });
    let real; try { real = await openFacts.permissionReally(backend, mode || A.HARNESS_DEFAULT, { terminal, elsewhere }); } catch (e) { return no(`what the permission mode ${mode || A.HARNESS_DEFAULT} runs as on this machine could not be told (${(e && (e.code || e.name)) || 'an error'})`, null); }
    return !real || allows.includes(real.mode) ? null : no(real.why, real.mode);
  }
  /** A KEY REVOKED WHILE ITS CALL WAITED (主开发 r16554 C3): the judges above wait for a folder's real path, a settings file, the check of a sandbox, and the key may be revoked meanwhile.
   *  It is read once more behind them → null | the named refusal. An unread key list is asked again once, and refused while it stays unread */
  function goneMeanwhile(id) {
    if (db.bad) db = read();
    if (db.bad) return named('failed', `${unreadWords()} — nothing ran`);
    const k = keyById(id);
    return taken.has(id) ? named('key_revoked', TAKEN_WHY) : !k || k.revokedAt ? named('key_revoked') : null;
  }
  /** a key's resume: the mode it comes back in (reopenMode), then what that runs as. It comes back as a chat, whatever it was */
  async function reopenRuns(k, facts = {}) {
    const L = A.limitsOf(k.limits), agent = facts.backend || 'claude';
    if (L && L.agents && !L.agents.includes(agent)) return named(A.LIMIT_CODES.agents, `it runs on the agent ${agent}, which is not one of this key's (${L.agents.join(', ') || 'none'}): a person can resume it from its window`, { field: 'agents' });
    const m = k.team ? await lineAgain(k, facts) : await reopenMode(k, facts), offered = typeof facts.offered === 'function' ? facts.offered : () => true; if (!m.ok) return m;
    const other = m.byHand ? null : await notWhatRuns(k, facts.backend || 'claude', m.mode, { elsewhere: !!facts.hostId, tail: (lacks) => k.team ? '. Only the person brings it back, from its window' : `. ${lacks && offered(lacks) ? `The owner adds ${lacks} with Edit… on the key's row in the Vault window, or a` : 'A'} person can resume it from its window` });
    return other || goneMeanwhile(k.id) || m;
  }
  /** → { ok: true, args } (the open's args — its cwd the REAL folder judged, so the judged path is the opened one) | the
   *  named refusal, carrying the key's limits (names only: what the caller may ask for instead). */
  async function limitsJudge(k, args) {
    const eff = effectiveOpen(args);
    // the real paths the judge will ask for — the cwd as asked and the key's roots — read off the main thread first (above)
    const L = A.limitsOf(k.limits) || A.limitsOf(A.DEFAULT_LIMITS);
    let reals;
    try { reals = await realpathsOf([String(eff.cwd == null ? '' : eff.cwd), ...L.cwdRoots]); }
    catch (e) { return { ...named(A.LIMIT_CODES.cwdRoots, `${e.message} — the folder's real path decides where it is`, { field: 'cwdRoots', limits: limitsTold(k) }), args }; }
    const v = A.openLimitsVerdict(k.limits, eff, { realpath: (p) => (reals.has(p) ? reals.get(p) : null), byLine: !!k.team });
    if (!v.ok) return { ...named(v.code, v.why, { field: v.field, limits: limitsTold(k) }), args };   // q-049 M1: no `unbounded` — null limits now refuse
    // q-049 M2 (lane automation-open-permission-resolve): no permission mode named ⇒ the CLI's own setting runs — resolved for
    // the REAL folder just judged (the folder judge runs FIRST: a folder outside the roots reads no config at all) and judged
    // against the key's list; a mode the open named was judged above by openLimitsVerdict
    let judged = null;
    if (k.team) { const l = await byLine(k, eff.backend, v.cwd); if (!l.ok) return { ...l, args }; judged = l.mode; }   // row B-5418 M4
    else if (!eff.permissionMode && typeof openFacts.permissionDefault === 'function') {
      const own = await folderMode(k, v.cwd, eff.backend, ' — name one of them (--permission <mode>) and the opening does not ask that file');   // not known is refused, however many modes the key allows
      if (!own.ok) return { ...own, args };
      judged = own.mode;
    }
    const other = await notWhatRuns(k, eff.backend, judged || eff.permissionMode, { terminal: eff.mode === 'terminal', limits: limitsTold(k) });
    if (other) return { ...other, args };
    // WHAT WAS JUDGED IS WHAT RUNS (lane bl-design): the start names the judged mode (`--permission-mode`, which goes before every settings file). Left to the files, a
    // conversation ran under whatever they held a moment later, and wherever the CLI reads them otherwise than this hub does
    return { ok: true, args: { ...args, cwd: v.cwd, ...(judged ? { permission: judged } : {}) } };
  }

  // ── THE USE ──
  /**
   * ONE call through the door. `caller` = { conversationId, sessionKey, name, live, groups } (the vsst_'s conversation);
   * `want` = a key the caller names (id / name; null = the hub picks). → { ok: true, keyId, result } | { ok: false, code, why? }.
   */
  async function use({ caller, verb, args = {}, want = null, signal = null } = {}) {
    const t0 = now();
    const subject = caller && caller.conversationId ? `session:${caller.conversationId}` : null;
    const done = (r, keyId = null, extra = {}) => {
      // lane vault-locked-refusal-notice: a LOCKED refusal is the signal — the vault's ONE helper notes the conversation by its NAME and the verb
      if (r && r.code === 'vault_locked' && typeof vault.blocked === 'function') { try { vault.blocked(VB.actorOf(caller && caller.name), VB.wait('api'));   /* B-627b: a kind of wait (its words name no verb id) */ } catch { } }
      audit({ keyId, subject: subject || 'unknown', verb, args: r.args || extra.args || null, ok: r.ok, code: r.code, ...(extra.ask ? { ask: extra.ask } : {}), ...(extra.once ? { once: extra.once } : {}) });
      // lane vault-window-v2 (design q-047 §3.4): a refusal the owner can act on (locked / not granted / expired) is a 「使用失败」
      // notice in For you — ONE per key per hour (src/server/vault-hooks.js createVaultAttention; the rule PURE in vault-inventory)
      // lane conversations-archive-verb: the notice names the VERB, the TARGET and the REASON — one notice per key × verb × reason per
      // hour. B-119d (r3457): the target is its NAME when the verb found it (the refusal's `noticeName`, handed here in `extra` by the
      // act below and NEVER answered, audited or broadcast: a caller gets no more than before), else the id the caller gave, else the caller
      // r3 (B-3190 follow-up): a Task Group the CALLER is not in (open --task / bind) is the caller's own mistake, answered by name;
      // no grant or reach cures it, so the owner gets no card — a NAMED flag (cure 2), never a reach spelling a future kind could reuse
      // row B-5418: what a team's key does not allow is told to who asked, as every refusal of a team is: the person reads it in that key's record, and changes it in the team's own window
      if (!r.ok && keyId && (keyById(keyId) || {}).team && Object.values(A.LIMIT_CODES).includes(r.code)) r.callerMistake = true;
      if (!r.ok && r.callerMistake !== true && !TK.TEAM_CODES.includes(r.code) && attention && typeof attention.useFailed === 'function') { try { const k = keyId ? keyById(keyId) : null; attention.useFailed({ entry: keyId ? `apikey:${keyId}` : null, name: k ? k.name : null, code: r.code, who: caller && caller.name, verb, target: (extra.noticeName != null ? String(extra.noticeName) : null) || (r.target != null ? String(r.target) : null) || (args && args.target != null ? String(args.target) : null) || (caller && caller.name) || null, why: r.why || null, reach: r.reach || null, missing: extra.missing || null, ended: r.ended === true }); } catch { } }   // lane key-instance-scope: a reach refusal names the reach; `missing`: a resume refused for its permission mode names the mode
      return r;
    };
    if (caller && caller.forkPending) return done(named('fork_pending'));   // row B-f7b2: what a key does is written down under its caller's conversation, and a copy that waits has none of its own yet
    if (!subject || !A.isSubject(subject)) return done(named('unauthorized', 'the calling conversation has no id yet — send it one message first'));
    const scope = A.scopeOf(verb);
    if (!scope) return done(named('unknown_verb', `no such verb (one of: ${A.VERBS.join(', ')})`));
    const v0 = scope.args(args);
    if (!v0.ok) return done(v0);
    const impl = verbs[verb];
    if (typeof impl !== 'function') return done(named('verb_not_wired', `${verb} is in the table but not wired yet (L2)`, { args: v0.args }), null, { args: v0.args });
    if (vaultState() !== 'unlocked') return done(named(vaultState() === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked', null, { args: v0.args }));
    db = read();
    if (db.bad) return done({ ...named('failed', `${unreadWords()} — nothing ran`), args: v0.args });   // r3001: refused by name, never judged on an empty list
    const groups = Array.isArray(caller.groups) ? caller.groups : [];
    const inherited = lineageIn(caller.inherited);   // lane lg-group-parents U3d: the caller's lineage (the wiring's ONE reader)
    // lane key-grant-everyone r2: the caller's Task Groups could not be read (the wiring says so) ⇒ a group «除了» is never
    // judged against [] — that admitted the very conversation the owner left out of All agents (groups_unreadable instead)
    const groupsUnreadable = !!caller.groupsUnreadable, forkOf = caller.forkOf || null;   // row B-f7b2: a copy that waits for nothing is judged by its page's name, and left out where what it is made of is
    // row B-5418: WHAT IS A TEAM'S MATTER RIDES THE TEAM'S KEY, and that key nothing else: said before the pick, for the pick knows grants and ages alone
    const nm = want != null && want !== '' ? A.keyNamed(keysSeen(), want) : null;
    // (`asker`: whoever asked, by the name and the groups it has by then: src/server/mounts-plugins-wiring.js sessionCallerOf)
    const asker = () => (typeof caller.again === 'function' ? caller.again() : caller), teamsOf = (who) => (teams ? teams.at({ sessionKey: who.sessionKey || null, group: v0.args.task || null, groups: Array.isArray(who.groups) ? who.groups : [] }) : null), factsNow = () => teamsOf(asker()), teamsNow = teamsOf(caller);
    const seen = keysSeen(), run = !teams || (want != null && want !== '' && !nm) ? { ok: true, keys: seen, args: v0.args } : TK.runningFor({ keys: seen, named: nm, verb, args: v0.args, teams: teamsNow, workerTeam: (t) => workerNamed(t, String(caller.conversationId)), maybeWorker: (t) => !!workerNamed(t, String(caller.conversationId), openedByTeam),
      others: () => { const p = A.pickKey({ keys: seen.filter((k) => !k.team), grants: liveGrants(), subject, subjectGroups: groups, subjectGroupsUnreadable: groupsUnreadable, subjectInherited: inherited, subjectForkOf: forkOf, verb }); return p.ok && !p.ask ? [p.key] : p.works ? [p.works] : p.code === 'groups_unreadable' ? null : []; } });
    if (!run.ok) return done({ ...named(run.code, run.why, run.names ? { names: run.names } : {}), args: v0.args }, nm ? nm.id : null);
    v0.args = run.args;   // (an opening of the team's names the team's group)
    const pick = A.pickKey({ keys: run.keys, grants: liveGrants(), want, subject, subjectGroups: groups, subjectGroupsUnreadable: groupsUnreadable, subjectInherited: inherited, subjectForkOf: forkOf, verb });   // B-3190 r1: the grants the verdict below judges (a once-grant dead since a lock or a restart ranks nothing)
    // lane key-folder-picker-all: the keys this conversation holds lack the verb (the owner took it off, or never gave it) ⇒ said by name
    if (!pick.ok) return done({ ...named(pick.code, pick.code === 'key_ambiguous' ? `several keys hold ${verb} — name one with --key (${pick.names.join(', ')})` : pick.code === 'verb_not_in_scope' ? `the key${pick.names.length > 1 ? 's' : ''} granted to this conversation (${pick.names.join(', ')}) do${pick.names.length > 1 ? '' : 'es'} not hold ${verb} — the owner adds it with Edit… in the Vault window` : pick.code === 'groups_unreadable' ? `${GM.unreadWhy(pick.left, "this conversation's Task Groups could not be read just now")}, so which key it may use for ${verb} could not be judged (${pick.names.join(', ')}) — nothing ran; call again in a moment${pick.left && pick.left.entry ? ', and if it repeats, tell the user' : ''}${pick.works ? `, or call with --key ${pick.works.id} («${pick.works.name}», granted to this conversation now)` : ''}` : null), args: v0.args });
    const key = pick.key;
    if (taken.has(key.id)) return done({ ...named('key_revoked', TAKEN_WHY), args: v0.args }, key.id);   // r5889 (3): its true cause   // r5832 (1): no gap in which the record alone admits it
    let verdict = A.useVerdict({ key, grants: liveGrants(), subject, subjectGroups: groups, subjectGroupsUnreadable: groupsUnreadable, subjectInherited: inherited, subjectForkOf: forkOf, subjectLive: caller.live !== false, verb, vaultState: vaultState() });
    let asked = null;
    if (key.team && !verdict.ok && (verdict.code === 'not_granted' || verdict.code === 'once_spent')) return done({ ...named('team_key', `"${key.name}" is the key of a team, and this conversation does not hold it now: who leads is said on the team's page`), args: v0.args }, key.id);   // row B-5418: never a first-use card
    if (!verdict.ok && (verdict.code === 'not_granted' || verdict.code === 'once_spent')) {
      // lane automation-open-limits: an open its key may not make files no card — the owner is never asked about it
      if (verb === 'conversations.open') { const pre = await limitsJudge(key, v0.args); if (!pre.ok) return done(pre, key.id); const full = placeFor(key, { take: false }); if (!full.ok) return done({ ...full, args: v0.args }, key.id); }
      const r = await ask({ key, caller, verb, signal, args: v0.args, only: verdict.only || null });
      asked = r.outcome;
      if (r.outcome === 'gone') return done({ ...named('caller_gone', 'the call went away while its card waited — nothing ran'), args: v0.args }, key.id, { ask: 'gone' });
      if (r.outcome === 'vault_locked') return done({ ...named('vault_locked'), args: v0.args }, key.id, { ask: 'locked' });
      if (r.outcome === 'quiet') return done({ ...named('ask_quiet', `the owner refused this key for this conversation a moment ago — asks again after ${new Date(r.until).toISOString()}`), args: v0.args }, key.id, { ask: 'quiet' });
      if (r.outcome === 'unfiled') return done({ ...named('ask_unfiled', 'the question could not be filed in For you'), args: v0.args }, key.id, { ask: 'unfiled' });
      if (r.outcome !== 'allowed' && r.outcome !== 'always') return done({ ...named(r.outcome === 'expired' ? 'ask_expired' : 'ask_denied'), args: v0.args }, key.id, { ask: r.outcome });
      db = read();
      if (db.bad) return done({ ...named('failed', `${unreadWords()} — nothing ran`), args: v0.args }, key.id, { ask: asked });   // r3001
      const at = GM.groupsAsNow(groupsNow, groups, inherited, caller.conversationId);   // row B-96a4: the card can have waited for minutes — its groups as they are now
      verdict = A.useVerdict({ key: keyById(key.id), grants: liveGrants(), subject, subjectGroups: at.ids, subjectGroupsUnreadable: groupsUnreadable || at.unreadable, subjectInherited: at.inherited, subjectForkOf: forkOf, subjectLive: caller.live !== false, verb, vaultState: vaultState() });
      // once: the grant the answer wrote — spent by THIS call (a joined call finds it spent and asks again)
    }
    // lane grants-unify: a conversation the owner LEFT OUT of the key's Task Group grant is refused BY NAME — never a first-use card
    // asking the owner again about the very conversation he excluded
    const verdictWords = (k, v) => v.code === 'verb_not_in_scope' ? `the key "${k.name}" does not hold ${verb} — the owner adds it with Edit… in the Vault window` : v.code === 'excepted' ? GM.copyWords(v.left, forkOf) ? `the owner left the conversation this one is a copy of out of the key "${k.name}"'s grant to a Task Group or to all agents: ${GM.copyWords(v.left, forkOf)}` : `the owner left this conversation out of the key "${k.name}"'s grant to a Task Group or to all agents (an exception on the key's row in the Vault window) — ask the owner to lift it, or to grant the key to this conversation${GM.archivedWords(v.left, groupNameOf)}` : v.code === 'groups_unreadable' ? `${GM.unreadWhy(v.left, "this conversation's Task Groups could not be read just now")}, so the key "${k.name}"'s grant to a Task Group or to all agents could not be judged — nothing ran (never «in no Task Group»); call again in a moment${v.left && v.left.entry ? ', and if it repeats, tell the user' : ''}` : null;
    if (!verdict.ok) return done({ ...named(verdict.code, verdictWords(key, verdict)), args: v0.args }, key.id, asked ? { ask: asked } : {});
    // THE ONCE RESERVATION (lane key-grant-everyone r2 — a check-then-write across an await is a race: three conversations
    // opening at once on ONE once-grant to All agents all ran, and two parallel opens on a conversation's once-grant did on
    // the base): a once-grant the verdict admits is SPENT HERE, in the verdict's own turn — before the limits' await — so a
    // racing call reads it spent and asks; an open the limits refuse RELEASES it (its audit line: once 'released'); a lock
    // in between ends it for good (decision ③); a crash in between leaves it spent (fail closed — the owner is asked again).
    // …and it is spent ON THE DISK before anything runs (row B-574d): that wait is below, behind the limits. A call that a card let go with «Always» waits there too, for that very grant: a disk that refuses it takes it back,
    // and whoever pressed is told that all is as it was before
    const since = locks;
    let held = null;
    if (verdict.spend) {
      const t = now();
      write({ keys: db.keys, grants: db.grants.map((g) => (g.id === verdict.grant.id ? { ...g, spentAt: t } : g)) }); held = { id: verdict.grant.id, at: t, locks };
    }
    const release = () => {
      if (!held || held.locks !== locks || !db.grants.some((g) => g.id === held.id && g.spentAt === held.at)) return 'kept';
      write({ keys: db.keys, grants: db.grants.map((g) => (g.id === held.id ? { ...g, spentAt: null } : g)) }); return 'released';
    };
    /** the grants as this call may use them by now: an «allow once» it has spent is its own, any other is the next call's and counts as spent */
    const own = (g) => !!held && held.locks === locks && g.id === held.id && g.spentAt === held.at, grantsNow = () => liveGrants().map((g) => (g.mode === 'once' ? { ...g, spentAt: own(g) ? null : g.spentAt || g.at || 1 } : g));
    const wasTaken = (v) => (v.code === 'not_granted' || v.code === 'once_spent' ? 'the grant that let it use the key was taken back while it waited' : null);
    /** row B-5418: who leads, and whether the team stands, may have changed since the pick → null | the team's own word, told to who asks and to nobody else */
    const ledNow = () => { if (!key.team) return null; const run = TK.runningFor({ keys: keysSeen(), named: key, verb, args: v0.args, teams: factsNow() }); return run.ok ? null : named(run.code, run.why); };
    /** BEHIND THE WAIT FOR THE DISK everything is asked once more: whether the caller is still there, the vault, the key and its verb, who leads its team (before the grant, for that is
     *  the team's to say), the grant itself, whom it leaves out → null (`verdict` is the one of now, with what the grant reaches now) | the named refusal */
    const againstNow = () => {
      if (signal && signal.aborted) return named('caller_gone', 'the call went away while the disk was waited for — nothing ran');
      const no = goneMeanwhile(key.id); if (no) return no;
      if (since !== locks || vaultState() !== 'unlocked') return named('vault_locked');
      db = read(); if (db.bad) return named('failed', `${unreadWords()} — nothing ran`);
      const led = ledNow(); if (led) return led;
      const at = GM.groupsAsNow(groupsNow, groups, inherited, caller.conversationId), v = A.useVerdict({ key: keyById(key.id), grants: grantsNow(), subject, subjectGroups: at.ids, subjectGroupsUnreadable: groupsUnreadable || at.unreadable, subjectInherited: at.inherited, subjectForkOf: forkOf, subjectLive: caller.live !== false, verb, vaultState: vaultState() });
      if (!v.ok) return named(v.code, wasTaken(v) || verdictWords(key, v));
      verdict = v; return null;
    };
    // THE LIMITS (lane automation-open-limits — the q-048 verify's M2): WHAT an open asks for, against its key's limits as
    // they stand NOW (re-read — the owner may have edited them while a card waited): AFTER the grant, BEFORE the spend
    // authorizer runs and anything spawns (impl → conversation-ops openConversation). A refused open is never charged and
    // never spends a once-grant (the reservation above is released); its audit line carries the code
    let runArgs = v0.args;
    if (verb === 'conversations.open') {
      const lim = await limitsJudge(keyById(key.id) || key, v0.args);
      if (!lim.ok) return done(lim, key.id, { ...(asked ? { ask: asked } : {}), ...(held ? { once: release() } : {}) });
      runArgs = lim.args;
    }
    // WHAT THE DISK MUST HAVE BEFORE THE ACT is waited for here, once: the use of a grant for one call, the grant a card has just given, and the row of AN OPENING WHOSE ROW BINDS IT. That row says whose worker it is (the
    // line it starts under again) and gives it its place among the running ones, so where no list can be written nothing opens (rows B-5418, B-574d). The list as it stands is written for it, for nothing else may be owed
    // just then; one that is refused as full, or by the team, writes none
    const listed = keyById(key.id) || key, fresh = !!held || asked === 'always', binds = verb === 'conversations.open' && (!!key.team || boundOf(listed) !== null);
    if (binds) {
      const full = db.bad ? null : placeFor(listed, { take: false }), no = db.bad ? null : ledNow() || (full.ok ? null : full);   // (a list that was not read well is said below)
      if (no) return done({ ...no, args: v0.args }, key.id, { ...(asked ? { ask: asked } : {}), ...(held ? { once: release() } : {}) });
      if (!held) hand();
    }
    if (fresh || binds) {
      const list = await notOnDisk(), why = list || (fresh ? await notOnDisk(grantsOf()?.file || FILE) : null);   // (whom the grant is given to is a file of its own: a grant given a moment ago is on the disk with both)
      let no = why ? named('failed', `${list && (held || binds) ? 'the key list' : 'the grant'} could not be written (${why}) — nothing ran`) : againstNow();
      if (!no && verb === 'conversations.open') {   // …and the limits, for the key may have been narrowed meanwhile: they are read off the loop, so the rest is asked behind them again
        const lim = await limitsJudge(keyById(key.id) || key, v0.args);
        if (lim.ok) runArgs = lim.args;
        no = lim.ok ? againstNow() : lim;
      }
      if (no) return done({ args: v0.args, ...no }, key.id, { ...(asked ? { ask: asked } : {}), ...(held ? { once: release() } : {}) });
    }
    // THE KEY's LAST USE IS NOTED BEFORE THE ACT (lastUsedAt, in memory: usedNow; a once-grant is spent on the disk by now — above)
    // r3001: from a GOOD read — the limits' await above may have seen another use's re-read fail (the shared record then empty).
    // r3074 (0): read again ONLY when the record is marked bad — an unmarked record IS the last good read (every writer refreshes
    // it), so no read is added on the loop (a use makes the release's reads); still unreadable ⇒ refused by name, nothing ran
    if (db.bad) db = read();
    if (db.bad) return done({ ...named('failed', `${unreadWords()} — nothing ran${held ? '; the once-grant this call reserved stays spent — grant it again' : ''}`), args: v0.args }, key.id, { ...(asked ? { ask: asked } : {}), ...(held ? { once: release() } : {}) });
    { const no = goneMeanwhile(key.id); if (no) return done({ ...no, args: v0.args }, key.id, { ...(asked ? { ask: asked } : {}), ...(held ? { once: release() } : {}) }); }   // (the list was read well just above)
    let place = verb === 'conversations.open' ? placeFor(keyById(key.id) || key) : null;   // row B-5418: taken here, before anything is made, and nothing waits between this and the act
    if (place && !place.ok) return done({ ...place, args: v0.args }, key.id, { ...(asked ? { ask: asked } : {}), ...(held ? { once: release() } : {}) });
    usedNow(key.id);
    const stamped = db.opened;
    openedAgain();   // what the opened rows owe is written now, before the act's reach is judged over them
    const openedAtStamp = db.bad ? stamped : db.opened;   // (a read of its own that failed says nothing of the rows) r3074 (3): the act's reach judges ITS snapshot (the good record it was noted in), never a later failed read's empty one
    let result;
    // REACH (lane conversations-archive-verb): a verb that names ANOTHER conversation may touch it by ONE PURE rule — the key
    // OPENED it (the store's rows) or it is the caller itself (A.reachVerdict; B-3190: a grant NAMING the target is no reach of
    // its own) — the key's own opens and the grant's reach bound what it reaches, never the caller's say-so
    // + the GRANT'S REACH this use rides (lane key-instance-scope: the widest of the caller's always-grants, else the once-grant's — useVerdict)
    // + a team's word goes first (row B-5418): its key reaches its workers alone, and no other key acts on one of them
    const ofTeam = (t) => TK.reachOfTeam({ key, worker: workerOf(t || {}, openedAtStamp), self: !!(t && t.conversationId) && String(t.conversationId) === String(caller.conversationId), verb, title: teamsNow ? teamsNow.title : String });
    const reach = (target) => ofTeam(target) || A.reachVerdict({ keyId: key.id, caller: caller.conversationId, target, opened: openedAtStamp, reach: verdict.reach, reachRows: verdict.reachRows, nameOf: groupNameOf });
    const opener = { keyId: key.id, asker: caller && caller.conversationId ? String(caller.conversationId) : null }, opened = (webuiId) => { if (place) place.stands(String(webuiId)); return noteOpened({ ...opener, webuiId: String(webuiId) }); };   // an open says its live session the moment it stands: a restart while it waits for the id leaves the row
    // A RESUME MAY WAIT ITS TURN in the hub's line: what it was judged by is asked once more when its turn comes (`still`) → null | the refusal it ends with, or one that says no more than «not read now», after which it is asked again (src/resume-line.js unreadNow)
    let asked0 = null, ran0 = null, keeps = false, gaveBack = false, hasRested = false; const comesBack = async (facts) => { asked0 = facts; ran0 = await reopenRuns(keyById(key.id) || key, facts); if (!ran0.ok) return ran0;
      const by = placedBy(facts.conversationId), room = by ? placeFor(by, { conversationId: facts.conversationId }) : null;   // (the bound is that of the key that opened it, whichever key brings it back; one no key opened is in no count)
      if (room && !room.ok) return by.id === key.id || by.team ? room : named(room.code, `it was opened with another key, whose own limit holds for it: ${room.why}`, { field: 'running' });
      place = room; return ran0; };
    /** ONE THAT HAS RESTED IS JUDGED AS IF IT WERE ASKED FOR NOW (主开发 r16921): minutes or hours later the person may have taken this conversation's grant back, left it out, taken it out of
     *  the group the grant names, or narrowed what the grant reaches, and the key lives on. The rows are the store's as they stand (one whose write failed is taken back there, and this record would not
     *  know). The asker goes by the name it has by now and is in the groups it is in by now (`asker`), never by what its window shows; `target` is the ended one with its groups as they are by now. An «allow once» this use has spent is its own; any other stays for the next call.
     *  Not asked: whether the asker still runs. → null | the refusal; one that says that groups could not be read rests on, but for what no later read will tell (A.reachUnread names no «again» there): that ends it */
    const admitsNow = (target) => {
      db = read(); if (db.bad) return named('store_unread', unreadWords());
      const who = asker(), me = String(who.conversationId || caller.conversationId), at = GM.groupsAsNow(groupsNow, Array.isArray(who.groups) ? who.groups : [], lineageIn(who.inherited), me);
      const v = A.useVerdict({ key: keyById(key.id), grants: grantsNow(),
        subject: `session:${me}`, subjectGroups: at.ids, subjectGroupsUnreadable: !!who.groupsUnreadable || at.unreadable, subjectInherited: at.inherited, subjectForkOf: who.forkOf || null, verb, vaultState: vaultState() });
      const said = (r, why) => named(r.code, why || r.why, r.code === 'groups_unreadable' && !(r.unread && !r.unread.again) ? { rests: true } : {});
      if (v.code === 'vault_locked') { try { vault.blocked(VB.actorOf(who.name || caller.name), VB.wait('api')); } catch { } return said(v, VB.agentWords('no key works until a person unlocks it on this instance\'s page')); }   // (as any use that meets a locked vault: the owner is told who waits)
      if (!v.ok) return said(v, wasTaken(v) || verdictWords(key, v));
      const r = ofTeam(target) || A.reachVerdict({ keyId: key.id, caller: me, target, opened: openedOwed.reduce((rows, act) => act(rows), db.opened), reach: v.reach, reachRows: v.reachRows, nameOf: groupNameOf }); return r.ok ? null : said(r);
    };
    const itsTeam = () => { const no = ledNow(); if (no || !key.team) return no;
      const at = ofTeam({ conversationId: (asked0 || {}).conversationId || null }); return at && !at.ok ? named(at.code, at.why) : null; };   // (who leads, whether the team stands, and whether a person took the ended one out of it)
    const still = async (now = {}) => {   // `now`: what its record and the person's settings say by then, and once it has rested, who reads its `target`
      const gone = goneMeanwhile(key.id); if (gone) return db.bad ? named('store_unread', unreadWords()) : gone;
      if (place) { place.over(); const by = placedBy(asked0.conversationId), room = by ? placeFor(by, { conversationId: asked0.conversationId }) : place; if (!room.ok) return gaveBack ? { ...room, rests: true } : room; place = room; }   // (its place is taken anew: the owner may have lowered the number. One that rested had given it back; where another has it by now, it rests on)
      const no = itsTeam(); if (no) return no; if (!key.team && !hasRested) return null;   // (any other key's mode was judged when it was asked for; one that has rested may have waited for hours since)
      const m = await reopenRuns(keyById(key.id) || key, { ...(asked0 || {}), ...now }); if (!m.ok) return db.bad ? named('store_unread', unreadWords()) : m;
      const moved = m.mode === ran0.mode ? null : key.team ? named('plan_moved', m.byHand || ran0.byHand ? 'a person picked another permission mode for it by hand while it waited: ask again' : 'what it may do without asking was confirmed anew while it waited: ask again') : named(A.LIMIT_CODES.permissionModes, 'it would come back in another permission mode than when this was asked for: ask again', { field: 'permissionModes' });
      if (moved) return moved; const target = !hasRested ? null : typeof now.target === 'function' ? await now.target() : { conversationId: (asked0 || {}).conversationId || null };
      return itsTeam() || (hasRested ? admitsNow(target) : null);   // (asked last, over what was read before: a person may have changed who leads, or taken the grant back, while those files were read)
    };
    try { result = await impl(runArgs, { caller, keyId: key.id, scopes: Array.isArray(key.scopes) ? key.scopes.slice() : [], identity: A.identityOf(key.id), grant: verdict.grant, reach, opened, modeNamed: v0.args.permission != null, team: key.team || null, reopenMode: comesBack, still, keeps: () => { keeps = true; }, over: () => { hasRested = true; if (place) { place.over(); gaveBack = true; } } }); }   // `keeps`: its start may go on after this answer, and `over` says when it has ended   // scopes: lane login-request-card (a refusal teaches only a verb the key holds)
    catch (e) { return done({ ...named('failed', String((e && e.message) || e).slice(0, 200)), args: v0.args }, key.id, asked ? { ask: asked } : {}); }
    finally { if (place && !keeps) place.over(); }   // what runs is counted by itself now; one whose start still waits or runs keeps its place until that has ended (`over`: the resume line's, or an opening's own)
    // THE OPENER'S ROW: a successful open is remembered by the key that made it (the webui id now, the conversation id when known)
    // (the id is the session key's: `claudeSessionId` is one agent's field alone, and a Codex conversation's row stood without an id; the verb tells none but the one this opening began).
    // A row that could not land is told in the reply: the caller would learn of it at its first refusal
    if (verb === 'conversations.open' && result && result.ok && result.sessionId && !noteOpened({ ...opener, webuiId: String(result.sessionId), conversationId: result.claudeSessionId ? String(result.claudeSessionId) : conversationOf(result.sessionKey) || null })) result = { ...result, reachPending: true };
    // lane automation-verbs: a refusal keeps what the caller can act on — the spend bucket and when it frees, the field it names
    const keep = result && typeof result === 'object' ? Object.fromEntries(['bucket', 'retryAfter', 'field', 'reach', 'ended', 'sessionKey', 'unconfirmed'].filter((k) => result[k] != null).map((k) => [k, result[k]])) : {};   // `reach`: a reach refusal's kind (lane key-instance-scope); `ended`: an archive that ended the conversation and did not archive it, `sessionKey`: the name that same call finishes it by, `unconfirmed`: an end its machine did not confirm (row B-ce17)
    // B-119d: the verb's noticeName (the target's name) goes to the owner's notice alone — never into `keep`, the answer or the audit
    const noticeName = result && typeof result === 'object' && result.noticeName != null ? String(result.noticeName).slice(0, 200) : null;
    // B-ef83 unit 1 (ii) (主开发 r4323): a verb the spend gate refused ONLY because it could not judge (src/spend-authorizer.js HELD_WHYS —
    // its record held by another process, a restart's seconds) RELEASES the once-grant this call reserved, as the limits' refusal does
    // (a passing hold never costs the owner a grant); the 429's `bucket` names the hold by its code, as every spend refusal's does
    const heldOnce = held && result && result.ok === false && result.code === 'spend_refused' && SA.isHeldWhy(result.bucket) ? { once: release() } : {};
    const kept = heldOnce.once === 'released' && !(await notOnDisk());   // (told only where the disk has it unspent again: a hub that ends before finds it spent)
    // round 567 (1): a resume refused for its permission mode names it to the audit (`args.permission`, as an opening's) and to the owner's notice ({ mode, label }: label null = the limits form does not offer it)
    const missing = result && result.ok === false && result.missing && typeof result.missing.mode === 'string' ? result.missing : null;
    if (!result || result.ok === false) return done({ ...named((result && result.code) || 'failed', result && result.code === 'spend_refused' && SA.isHeldWhy(result.bucket) ? `${agentSpendWords({ why: result.bucket })} — nothing was spent${kept ? ' and the grant is kept' : ''}; ask again shortly` : result && result.why), ...keep, args: missing ? { ...v0.args, permission: missing.mode } : v0.args }, key.id, { ...heldOnce, ...(asked ? { ask: asked } : {}), ...(noticeName ? { noticeName } : {}), ...(missing ? { missing } : {}) });   // B-ef83 unit 2 (b) (主开发 r4606): a held 429 names the hold — never another process's pid and host — WHATEVER the grant's kind (keyed on the held family alone)
    // WHAT RAN, never only what was asked: the mode the limits judged (an opening's, a resume's) is the audit line's
    const ranMode = runArgs.permission || (result && typeof result.permission === 'string' ? result.permission : null);
    // a lead that lists with another key of its own is told where its workers are (row B-5418: that key does not reach them)
    if (verb === 'conversations.list' && !key.team && teamsNow && teamsNow.leads && teamsNow.state(teamsNow.leads) === 'stands') { const k = keysSeen().find((x) => x.team === teamsNow.leads && !x.revokedAt); if (k) result = { ...result, beyondWhy: [result.beyondWhy, `the workers of the team you lead are listed with the team's key: --key ${k.id}`].filter(Boolean).join(' · ') }; }
    done({ ok: true, args: ranMode ? { ...v0.args, permission: ranMode } : v0.args }, key.id, asked ? { ask: asked } : {});
    return { ok: true, keyId: key.id, key: key.name, verb, result, ms: now() - t0 };
  }

  // ── THE MAINTAINER KEY (lane fleet-feedback-marks — the header's last row) ──
  const MAINTAINER = Object.freeze({ maintainer: true, name: A.MAINTAINER_NAME, conversationId: null, sessionKey: null, live: true, groups: Object.freeze([]) });
  /** ONE maintainer call: the verdict (the key, then its two verbs), the args, the verb's own door. → use()'s answer shape. */
  async function useMaintainer({ token = '', verb = '', args = {} } = {}) {
    const t0 = now();
    let sha = null;
    try { sha = maintainerSha(); } catch { sha = null; }
    const v = A.maintainerVerdict({ token, sha, verb, matches: tokenMatches });
    if (!v.ok && v.code === 'maintainer_key_unknown') return named(v.code, v.why);   // an unknown bearer: answered, never audited
    const done = (r, a = null) => { audit({ keyId: null, subject: A.MAINTAINER_SUBJECT, verb, args: a, ok: r.ok, code: r.code, note: r.ok ? A.maintainerNote(verb, a) : null }); return r; };
    if (!v.ok) return done(named(v.code, v.why));
    const v0 = A.scopeOf(verb).args(args);
    if (!v0.ok) return done(v0);
    const impl = verbs[verb];
    if (typeof impl !== 'function') return done(named('verb_not_wired', `${verb} is not wired on this instance`), v0.args);
    let result;
    try { result = await impl(v0.args, { caller: MAINTAINER, keyId: null, identity: A.MAINTAINER_SUBJECT, grant: null, reach: () => ({ ok: true, by: 'instance' }) }); }
    catch (e) { return done(named('failed', String((e && e.message) || e).slice(0, 200)), v0.args); }
    if (!result || result.ok === false) return done(named((result && result.code) || 'failed', result && result.why), v0.args);
    done({ ok: true }, v0.args);
    return { ok: true, keyId: null, key: A.MAINTAINER_NAME, verb, result, ms: now() - t0 };
  }

  /** The keys THIS caller may use now (names + scopes + how it holds each — never a value). */
  function keysFor(caller) {
    db = read();
    const subject = caller && caller.conversationId ? `session:${caller.conversationId}` : null;
    if (!subject) return [];
    // lane grants-unify: THE ONE ADMISSION over each grant's use row (its own conversation, a Task Group — minus the members left out)
    const facts = { conversationKeys: [String(caller.conversationId)], groupIds: caller.groups || [], inheritedGroupIds: lineageIn(caller.inherited), groupsUnreadable: !!caller.groupsUnreadable, forkOf: caller.forkOf || null };   // lane lg-group-parents U3d   // lane key-grant-everyone r2
    const lg = liveGrants();   // cure 2: once per call (it was once per key: every grant copied for each key on the main loop)
    const rankOf = (g) => { const v = GM.admits([A.useRowOf(g)].filter(Boolean), facts); return A.viaRank(v.via, v.inherited === true); };   // lane lg-group-parents U3d (its read, 1)
    const throughOf = (g) => { const v = GM.admits([A.useRowOf(g)].filter(Boolean), facts); return GM.lineageWords(v, groupNameOf); };   // the chain's cure (B): «through its parent Task Group X»
    return keysSeen().filter((k) => !k.revokedAt).map((k) => {   // r5832 (1) / r5889 (2): a taken revoke is no key of the caller's

      const gs = lg.filter((g) => g.keyId === k.id && g.subject !== 'external' && GM.admits([A.useRowOf(g)].filter(Boolean), facts).ok && !(g.mode === 'once' && g.spentAt));   // B-3190 follow-up: the LIVE grants (a once-grant dead since a lock or a restart is listed nowhere)
      const always = gs.filter((g) => g.mode === 'always');
      return gs.length ? { id: k.id, name: k.name, scopes: k.scopes.slice(), ...(k.team ? { team: k.team } : {}), via: gs.map((g) => { const through = throughOf(g); return { subject: g.subject, mode: g.mode, reach: g.reach, ...(through ? { through } : {}) }; }), limits: limitsTold(k),
        reach: always.length ? A.widestReach(always.map((g) => g.reach)) : gs.slice().sort((a, b) => rankOf(b) - rankOf(a))[0].reach } : null;   // lane key-instance-scope: the reach a use would ride (useVerdict's — B-3190 r1: its most specific once-grant)
    }).filter(Boolean);
  }
  /** «WHAT IT MAY USE» (Session Properties, unit what-it-may-use): every live key grant judged for ONE conversation by the
   *  same calls keysFor makes — THE model's `admits` over the grant's use row (its own conversation, a Task Group, everyone,
   *  minus the members left out), a spent once-grant held by nobody — over the LIVE grants as the door reads them (liveGrants:
   *  a once-grant from before a vault lock or a restart is spent; restack onto 2.369.410, its B-3190 follow-up) — answered as
   *  may-use-model rows: the key's NAME, never a
   *  value; the refusals a person must see (a 「除了」, Task Groups that could not be read, a row this release cannot read). */
  function mayUseFor(facts = {}) {
    db = read();
    if (db.bad) return [{ door: 'automation-key-use', resource: '*', name: '', ok: false, code: 'automation_unread' }];   // the round w2y5w89y4 (4): the TRUE reason, its own code (never «a row this release cannot read»)   // r3104 (a): could not be read (the section's own word for a door it cannot read), never «no keys»
    const F = { conversationKeys: (facts.conversationKeys || []).map(String), groupIds: (facts.groupIds || []).map(String), inheritedGroupIds: (facts.inheritedGroupIds || []).map(String), groupsUnreadable: !!facts.groupsUnreadable, forkOf: facts.forkOf || null };
    const out = [];
    for (const k of keysSeen()) {   // r5889 (2): a taken revoke is not «what it may use»
      if (k.revokedAt) continue;
      for (const g of liveGrants()) {
        if (g.keyId !== k.id || g.subject === 'external' || (g.mode === 'once' && g.spentAt)) continue;
        const row = A.useRowOf(g);
        const base = { door: 'automation-key-use', resource: String(g.id), name: String(k.name || k.id), detail: { mode: g.mode, keyId: String(k.id), scopes: Array.isArray(k.scopes) ? k.scopes.slice() : [], ...(k.team ? { team: k.team } : {}) } };
        if (!row) { out.push({ ...base, ok: false, code: 'unknown_shape' }); continue; }
        const v = GM.admits([row], F);
        if (v.ok && facts.forkPending) out.push({ ...base, ok: false, code: 'fork_pending' });   // row B-f7b2: the door's own answer to a copy that waits (use)
        else if (v.ok) out.push({ ...base, ok: true, via: v.via, ...(v.via === 'group' && v.entry ? { groupId: String(v.entry.id) } : {}) });
        else if (v.code === 'excepted') out.push({ ...base, ok: false, code: 'excepted', ...(v.entry ? { except: GM.bareOf(v.entry) } : {}) });
        else if (v.code === 'groups_unreadable' || v.code === 'unknown_shape') out.push({ ...base, ok: false, code: v.code });
      }
    }
    return out;
  }
  /** the audit's file, read off the loop, ONE read out at a time: whoever asks meanwhile shares the one behind it, which begins after they asked (a storage that does not answer holds one thread, never one an opening) → { text, unread: the code of a read that failed; a file not there yet is none } */
  let auditAt = null, auditNext = null;
  const auditRead = () => { const p = fs.promises.readFile(AUDIT, 'utf8').then((text) => ({ text, unread: null }), (e) => ({ text: '', unread: e && e.code === 'ENOENT' ? null : (e && e.code) || 'failed' })).finally(() => { if (auditAt === p) auditAt = null; }); return (auditAt = p); };
  const auditText = () => (!auditAt ? auditRead() : auditNext || (auditNext = auditAt.then(() => { auditNext = null; return auditRead(); })));
  /** the audit's lines as they stand: the file, read off the loop, and behind it those not known to be in it yet, in their order (on their way, or refused by the disk: they wait in memory). Nobody
   *  who reads waits for a write. One that landed between the two looks stands in both and is told once → { lines, unread } (what waits in memory is told all the same) */
  async function auditLines() {
    const queued = lines.pending().map((l) => l.trimEnd());
    const { text, unread } = await auditText();
    const file = text.split('\n'), end = new Set(queued.length ? file.slice(-4 * queued.length - 64) : []);
    return { unread, lines: [...file, ...queued.filter((l) => !end.has(l))].slice(-AUDIT_READ_MAX * 4).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) };
  }
  /** THE HUB ENDS (its writer's last pass is over): a call that ran and whose line reached no disk is told in the hub's own log, once, with how many. (A hub that is killed outright tells nothing: there the lines
   *  of the writer's last moment are lost, or all that waited where the disk refused them) */
  function stop() {
    const n = lines.pending().length, before = lines.lost().total;
    if (n) log(`the hub stops: ${n} line${n === 1 ? '' : 's'} of data/automation-audit.jsonl reached no disk as far as this hub knows and may be lost${before ? `; ${before} more since the start, over the bound of what waits in memory` : ''}`);
  }
  /** THIS caller's audit lines (its own conversation's), newest last — names and ids only → { lines, unread } */
  async function auditFor(caller, { key = null, since = null, limit = 50 } = {}) {
    const subject = caller && caller.conversationId ? `session:${caller.conversationId}` : null;
    if (!subject) return { lines: [], unread: null };
    const all = await auditLines(), own = all.lines.filter((x) => x.subject === subject);
    const s = since ? Date.parse(since) : NaN;
    const out = own.filter((x) => (!key || x.key === key || (keyById(x.key) || {}).name === key) && (!Number.isFinite(s) || Date.parse(x.at) >= s));
    return { lines: out.slice(-Math.max(1, Math.min(500, Number(limit) || 50))), unread: all.unread };
  }

  /** The OWNER's audit view of one key (the Vault window's 审计… — lane automation-open-limits): its lines, newest first,
   *  names and ids only (a refused open with its code among them). */
  async function auditOfKey(keyId, { limit = 50 } = {}) {
    db = read();
    if (db.bad) return named('failed', unreadWords());   // r3104 (a): the hold's words, never «not found»
    if (!keyById(keyId)) return named('not_found');
    const all = await auditLines(), own = all.lines.filter((x) => x.key === keyId), lost = lines.lost();
    return { ok: true, ...(lost.total ? { lost } : {}), ...(all.unread ? { unread: all.unread } : {}), lines: own.slice(-Math.max(1, Math.min(200, Number(limit) || 50))).reverse() };
  }

  /** a key's name from the store this engine holds in memory (no file read — the end record names the key that ended a conversation) */
  const keyNameOf = (id) => { const k = db && Array.isArray(db.keys) ? db.keys.find((x) => x && x.id === id) : null; return k && typeof k.name === 'string' ? k.name : null; };
  /** row B-604a (src/server/start-ticks.js): HOW SOME CONVERSATIONS STAND WITH A KEY, by the key's id → of each of `cids`, by one reading, { given: it has a grant of its own, left: a grant to more than itself leaves it out } · null while the record is marked bad; and the key a grant's id is of, or null. By the rows as they stand NOW (row B-574d: one that did not reach the disk is taken back, and its record alone lets nobody in); a yes that is on its way in either of the two files is noted for whoever asks behind the landing (`stillOut`) */
  const keyStands = (id, cids) => {
    db = read(); if (db.bad) return null;
    const its = db.grants.filter((g) => g.keyId === id && g.subject !== 'external'), own = its.filter((g) => g.mode === 'always'), has = new Set(own.map((g) => g.subject)), out = new Set(its.flatMap((g) => (A.useRowOf(g) || {}).except || []).filter((p) => p && p.kind === 'conversation').map((p) => String(p.key)));
    for (const g of own) if (cids.some((c) => g.subject === `session:${c}`)) stillOut(g);
    return cids.map((c) => ({ given: has.has(`session:${c}`), left: out.has(String(c)), denied: saidNo.has(`${id} session:${c}`) }));
  };
  const keyOfGrant = (grantId) => { const g = db && !db.bad ? db.grants.find((x) => x.id === grantId) : null; return g ? g.keyId : null; };
  /** the store's hold (r3104 (a)): { code, why, file } while the record is marked bad, else null — for a road that reads the
   *  list without asking it (the agent's keys route) */
  const held = () => (db && db.bad ? { code: 'automation_unread', why: unreadWords(), file: db.badFile || 'data/automation-keys.json' } : null);
  db = read();   // r5716 (2): the start settles every key whose vault value is gone, before any door is handed out
  return { _keysHold: keysHold, _formAgain: formAgain, _formHeld: () => !!formHeld, _taken: () => [...taken.keys()], held, openedLive, openedMoved, placeOfWake, teamStart, workerOf: workerNamed, teamKeys, list, keyNameOf, keyStands, keyOfGrant, onNo: (fn, takes = null) => { noHeard = fn; noTakes = takes; }, keyOpened, mint, mintLanded, revoke, grant, grantLanded, ungrant, pruneEnded, endGrants, setReach, setExcept, setOnly, edit, editLanded, save, use, useMaintainer, answer, reconcile, keysFor, mayUseFor, auditFor, auditOfKey, vaultRows, vaultReveal, listAsks, stop, ACTION_TYPE, _asks: asks };
}

module.exports = { create, ACTION_TYPE };
