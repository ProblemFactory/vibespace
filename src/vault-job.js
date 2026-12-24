'use strict';
/**
 * A BACKGROUND JOB'S VAULT VALUES — PURE (lane vault-job-road, design-vault-service-secret L1a; the owner 2026-10-30: «如果我在
 * vault 里面存了个 API key，我的 agent 想要启动一个以后会自动启动的 service 能用这个 vault 里的 key 吗？»). THE THREAT MODEL is the
 * owner's: «我们的防范是针对 agent 不小心把 key 明文展示了之类的情况的» — the ACCIDENT roads close (a transcript, a tool's output,
 * a log, the env, argv, a file on disk, a card); an agent that WANTS a value can change its own program, and that is the owner's
 * accepted residual — no word here promises otherwise.
 *
 *   · DECLARE (`parseVault`): `vibespace-job run … --vault NAME=vault://…` — at most MAX, NAME `^[A-Z][A-Z0-9_]{0,63}$`, its
 *     `NAME_FD` a name the env may carry (the run door's env refusal table, never VIBESPACE_*, never one the job's own env sets).
 *     The record holds the REFERENCES only ({name, ref}); `show` prints them. A refusal never echoes what was typed (a value
 *     pasted where a reference belongs is never repeated back) — it names the position.
 *   · THE FAMILIES (`familyOf`): a free entry (`vault://secrets/secret:<id>/secret` — a key the owner stored for agents) and the job owner's OWN
 *     agent entry (`vault://agent:<its conversation>/<name>`). Another conversation's agent entry ⇒ `use_not_granted`; every
 *     other entry (a sign-in, a pairing, a channel, a store key, a passkey…) ⇒ `entry_not_for_jobs`, by name.
 *   · THE VERDICT AT EVERY SPAWN (`verdictOf` — a first start, a crash restart, a manual start, a boot replay, each cron fire):
 *     the vault not unlocked ⇒ WAIT `vault` (never a start without its values, never a counted failure); a value the agent PUT
 *     itself (it saw it) ⇒ go; a value the hub MINTED (the agent never saw it) or a free entry ⇒ go only on a `vault-job` grant
 *     row (src/grant-model.js — ONE row per entry, the member = the job's owner conversation, its `jobs` naming THIS job — a
 *     scheduled run's: its cron), else WAIT `approval`. Round 2 (the acceptance's MAJOR — «no silent failures; every refusal
 *     names a door»): the wait's words name the door that works; the lock's name where a person unlocks it. The CLI's first line
 *     is the wait (never «started») — data/bin/vibespace-job.
 *   · THE APPROVAL (lane vault-job-approval, L1b — design D1, D9; stage L3's F1, 主开发 r2528 — the owner's decided ①: «每个用
 *     key 的后台工作一张卡，你批一次»): a wait for `approval` files ONE For-you card per JOB, naming every entry it waits for
 *     (`askCardOf` — the facts, never a value; no expiry; ≤ ASKS_PER_CONV open per conversation, ≤ ASKS_MAX on the hub; a Deny
 *     quiets that conversation × each entry on the card DENY_QUIET_MS); the entries approved before are SAID on it (which,
 *     since when). 允许 (a person, the second password — once a card) adds the job to the owner conversation's member of EVERY
 *     entry's `vault-job` row, all or nothing (`memberWith` — through the grants store's ONE writer: the I/O is
 *     src/server/vault-job-door.js); 拒绝 refuses the job (`vault_denied`). A card whose set grows while it is open is the SAME
 *     card redrawn (what is new marked); a press carrying its earlier set is refused (`job_card_changed`), nothing written. TAKEN
 *     BACK (decision ④): one entry's ✕ on its Vault row — `memberWithout` — takes back that entry and stops the job; the job
 *     card's ✕ takes back all of them; an entry deleted STOPS the job (`stopWords` say it to its owner once); a job removed or
 *     cleared leaves the rows too; a lock stops nothing that runs (decision ③ — no lock road exists).
 *   · THE HAND-OFF (`fdPlan`, `envOf`, `specOf`, `encodeFrame` / `decodeFrame`): the hub writes ONE frame to the wrapper's fd 3
 *     — the names and lengths in its head, the bytes raw (never a JSON string of a value: every copy can be zeroed); the wrapper
 *     gives NAME the job's fd FD_BASE + i (fd 3 is the memory gate's — data/bin/job-wrapper.js GATE_EXEC) and the env only
 *     `NAME_FD=<n>`. The job reads that fd once: python `open(int(os.environ["NAME_FD"]), "rb").read()`, sh `$(cat <&4)`, node
 *     `fs.readFileSync(Number(process.env.NAME_FD))`; a second read is empty.
 */
const VR = require('./vault-run.js');
const VB = require('./vault-blocked.js');
const GM = require('./grant-model.js');
const { ownerUntil } = require('./task-membership.js');
const HC = require('./hidden-chars.js'), { headAt } = HC;   // lane vault-job-approval: the card shows a hidden character, never draws it

const MAX = 8;                          // --vault values per job
const NAME_RE = /^[A-Z][A-Z0-9_]{0,63}$/;
const FD_BASE = 4;                      // the job's first value fd (fd 3 is the memory gate's)
const PAYLOAD_MAX = 64 * 1024;          // the hub → wrapper frame, whole (the wrapper refuses a longer one)
const DRAIN_MS = 5000;                  // the wrapper reads its frame within this, or the run is not started
const DOOR = 'vault-job';               // the grant door (src/grant-model.js DOORS) — an approval names the job
const USE_DOOR = 'service';             // the `vault-use` line's door: a value handed to a job at a start
const MAGIC = 'VSJ1';                   // the frame's first bytes (the protocol of the hand-off, never a value)
const ACK = 0x06;                       // round 2: the wrapper's ONE byte back on fd 3 — the frame read whole (the hand-over completed)
const REFUSED_RE = /^[a-z][a-z0-9_]{0,40}$/;   // the wrapper's refusal code (its exit.json `refused`)
const RESERVED_RE = /^VIBESPACE_/;      // the hub's own env names
const WAITS = Object.freeze(['vault', 'approval']);
// lane vault-job-approval (L1b, design D1 + D9; stage L3's F1): THE APPROVAL CARD — one For-you item per JOB naming its entries, no
// expiry, 允许 (the second password, once a card) writes the job's id into every entry's `vault-job` grant row, 拒绝 refuses the job
const ASK_TYPE = 'vault-job-ask';       // the card's For-you action type (src/foryou-actions.js row)
const ASK_ID_RE = /^vj-[0-9a-f]{16}$/;  // a card's id (`askId`)
const ASKS_PER_CONV = 4;                // JOBS waiting on open cards per conversation (the paste request's number — design D9; one card a job)
const ASKS_MAX = 64;                    // …and on the whole hub (jobs)
const DENY_QUIET_MS = 10 * 60 * 1000;   // a Deny quiets the same conversation × each entry on its card this long (request_quiet's ten minutes)
const MEMBER_JOBS_MAX = 64;             // = src/grant-model.js JOBS_MAX: the job ids one member's approval names
const CARD_LINE_MAX = 400;              // a name on the card, and a line of its prose, cut with its mark (never a value — a reference)
const CARD_PART_MAX = 2000;             // one string of the card's facts (the store's bound: src/user-todos.js normalizeCardFacts); a longer command goes in parts
const CARD_JSON_MAX = 23500;            // the card's facts whole (the store drops them past 24 000 characters of JSON, and the card with them)

const WORDS = Object.freeze({
  vault_bad_spec: 'a --vault is NAME=vault://<entry> — the reference `vibespace-vault list` prints, never a value',
  vault_too_many: `a job takes at most ${MAX} --vault values`,
  vault_bad_name: 'a --vault NAME is upper case: a letter, then letters, digits or _ (at most 64) — the job reads the fd named by $NAME_FD',
  vault_dup_name: 'each --vault NAME may be given once',
  vault_name_refused: 'that --vault NAME is refused: its NAME_FD would be a VibeSpace name, a name the job\'s own env sets, or a name a program reads as code or config',
  vault_bad_ref: 'a --vault reference is vault://secrets/secret:<id>/secret or vault://agent:<conversation>/<name> — `vibespace-vault list` prints the ones this conversation may use',
  entry_not_for_jobs: 'a Background Work job may use a key stored for agents (vault://secrets/secret:…) or one its own conversation stored (vault://agent:…) — never a sign-in, a pairing, a channel or a store key',
  use_not_granted: 'that entry belongs to another conversation — a job uses its own conversation\'s entries, or a key stored for agents. If this conversation stored it under an id it had earlier, store the value again and name that entry',
  stored_later: 'that entry stands under an id this job\'s conversation had before, and nothing shows that it was stored while the conversation still had it, so it may be another conversation\'s — store the value again from this conversation, and make the job with the reference that gives',   // said for use_not_granted (r16643)
  entry_unknown: 'the vault holds no such entry (deleted?) — `vibespace-vault list` names what exists',
  entry_unreadable: 'the vault could not open that entry — the job was not started',
  entry_too_short_to_mask: VR.WORDS.entry_too_short_to_mask,
  entry_kind_changed: 'the vault entry was turned between a user name and a secret while the job was starting — the job was not started; start it again',   // B-0b6d
  vault_not_set_up: 'the vault is not set up on this instance — there is no value to hand the job',
  payload_too_large: `the job's vault values are larger than ${PAYLOAD_MAX / 1024} KiB together — the job was not started`,
  wait_vault: VB.agentWords('the job waits (a wait, never a failure) and starts by itself once a person unlocks it on this instance\'s page (⚙ System ▸ Vault…)'),
  // lane vault-job-approval (L1b): THE CARD EXISTS — the wait names it, and what each answer does (round 2's law: never a promise of
  // a door that is not there, and the door that is)
  wait_approval: 'waiting for the user\'s approval of this job\'s vault values (a key the user stored, or a value the hub minted) — at its start ONE card naming its entries asks the user in their For-you tray (a schedule: at its first fire); the job starts by itself once they allow it, and is refused if they deny it; a value this conversation PUT itself needs no approval (vibespace-vault put <name> --stdin, then --vault NAME=vault://agent:<this conversation>/<name>)',
  vault_denied: 'the user denied this job the use of its vault entries — it was not started; `vibespace-job start` asks again (not within 10 minutes of the denial)',
  ask_quiet: 'the user denied this conversation that vault entry less than 10 minutes ago — the job was not started; start it again later to ask again',
  too_many_asks: `this conversation already has ${ASKS_PER_CONV} Background Work jobs waiting for the user's approval of their vault values — the job was not started; wait for an answer (or rm a waiting job), then start it again`,   // stage L3's F4: every refusal of the road names the vault
  too_many_asks_hub: `${ASKS_MAX} Background Work jobs on this instance are waiting for the user's approval of their vault values — the job was not started; start it again later`,
  no_owner_conversation: 'a job with no owner conversation cannot be approved to use a vault value (an approval names its conversation) — the job was not started; create it from a conversation',
  ask_unfiled: 'the approval card for the job\'s vault values could not be filed in the user\'s For-you tray — the job was not started',
  // row B-60d4: what is allowed is seen whole, or it is not asked — the way on in the same sentence
  card_too_long: 'the job\'s command, its folder or its program\'s path is longer than the approval card for its vault values can show whole, so the user was not asked — the job was not started; put the command into a script file and make the job run that file',
  card_not_whole: 'this approval card was made by an earlier version of VibeSpace and does not show the whole of what it would allow — nothing was written; it is drawn again once the vault is unlocked, and can be allowed then',
  ask_closed: 'the approval card for the job\'s vault values was closed without an answer — the job was not started; `vibespace-job start` asks again',
  // stage L3's F1 (主开发 r2528): the person's press — refused by name, never a greyed button; the recipe in the same sentence
  job_card_changed: 'the approval card changed since it was drawn (another of the job\'s vault secrets now waits too) — nothing was written; read the card again and answer it',
});
/** stage L3's F1 (b): an Allow that a full row refuses — the entry named and what to do, in one sentence (the recipe, not only the
 *  refusal) */
const fullRowWords = (label) => `«${String(label || 'a secret')}» already has ${MEMBER_JOBS_MAX} Background jobs of this conversation allowed — nothing was written; take one back (✕ on its row in the Vault window), then press Allow again`;

const refuse = (code, extra = {}) => ({ ok: false, code, words: WORDS[code] || code, ...extra });
const own = Object.prototype.hasOwnProperty;

/** A job record's declared values → [{name, ref}] (the record's own, re-read; [] when none). A scheduled run reads its task's. */
function refsOf(job) {
  const v = job && (Array.isArray(job.vault) ? job.vault : job.action && job.action.task && Array.isArray(job.action.task.vault) ? job.action.task.vault : null);
  return v ? v.filter((r) => r && typeof r.name === 'string' && typeof r.ref === 'string') : [];
}

/** THE GRAMMAR: `--vault` values (strings `NAME=vault://…`, or the record's {name, ref}) → `{ok:true, refs:[{name, ref}]}` (the
 *  reference in its canonical spelling) | a refusal with `at` (the 1-based position — never the text typed). `env` = the job's
 *  own env (its NAME_FD may not collide with one it sets). */
function parseVault(list, { env = null } = {}) {
  if (list === undefined || list === null || list === false) return { ok: true, refs: [] };
  const items = Array.isArray(list) ? list : [list];
  if (items.length > MAX) return refuse('vault_too_many');
  const out = [], names = new Set();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    let name, text;
    if (typeof it === 'string') { const eq = it.indexOf('='); if (eq < 1) return refuse('vault_bad_spec', { at: i + 1 }); name = it.slice(0, eq); text = it.slice(eq + 1); }
    else if (it && typeof it === 'object' && !Array.isArray(it)) { name = it.name; text = it.ref; }
    else return refuse('vault_bad_spec', { at: i + 1 });
    name = typeof name === 'string' ? name : '';
    if (!NAME_RE.test(name)) return refuse('vault_bad_name', { at: i + 1 });
    if (names.has(name)) return refuse('vault_dup_name', { at: i + 1, key: name });
    const fdName = `${name}_FD`;
    if (RESERVED_RE.test(name) || VR.envRefusedOf(fdName) || (env && typeof env === 'object' && own.call(env, fdName))) return refuse('vault_name_refused', { at: i + 1, key: name });
    const ref = VR.parseRef(typeof text === 'string' ? text.trim() : '');
    if (!ref) return refuse('vault_bad_ref', { at: i + 1, key: name });
    names.add(name);
    out.push(Object.freeze({ name, ref: ref.ref }));
  }
  return { ok: true, refs: out };
}

/** The job's owner as the run door's ownership rule reads a caller: its registered id and its durable conversation id. `was` = the ids that conversation had
 *  before (src/task-membership.js jobRenamed: a resume as a copy gives it another): a value it stored under one is its own still, and so is an approval of this
 *  job written for one (an approval names the job too: approvedBy). `until(id)` = when it stopped being called so: what was stored under an earlier id after that is
 *  another conversation's (the old id opened again), never this job's to name. */
function ownerOf(job) {
  const o = (job && job.owner) || {};
  return { scope: typeof o.sessionId === 'string' ? o.sessionId : '', conv: o.conversation && typeof o.conversation.id === 'string' ? o.conversation.id : null, ...(Array.isArray(o.was) && o.was.length ? { was: o.was.filter((x) => typeof x === 'string' && x !== ''), until: (id) => ownerUntil(o, id) } : {}) };
}
/** The owner's conversation keys a `vault-job` member is matched by. */
const ownerKeysOf = (job) => { const o = ownerOf(job); return [o.conv, o.scope, ...(o.was || [])].filter((k) => typeof k === 'string' && k !== ''); };
/** The job ids an approval may name: the job, and for a scheduled run its cron (an approval is the cron's, every fire reads it). */
const jobIdsOf = (job) => [job && job.id, job && job.cronParent].filter((x) => typeof x === 'string' && x !== '');

/** THE FAMILY of one reference for this job's owner → `{ok:true, family:'free'|'own', ref, until?}` | a refusal. `until`: it stands under an id that conversation has no
 *  more: its own only where it was stored by then (verdictOf, and the door as it reads the value: an entry keeps when its value was sealed; one that does not say, a very old one, passes). */
function familyOf(text, owner = {}) {
  const ref = VR.parseRef(String(text == null ? '' : text));
  if (!ref) return refuse('vault_bad_ref');
  if (VR.isFreeEntry(ref.store, ref.entry, ref.field)) return { ok: true, family: 'free', ref };
  if (!VR.agentScopeOf(ref)) return refuse('entry_not_for_jobs');
  if (VR.ownsAgentEntry(ref, owner)) return { ok: true, family: 'own', ref };
  const earlier = (owner.was || []).find((conv) => VR.ownsAgentEntry(ref, { conv }));
  return earlier === undefined ? refuse('use_not_granted') : { ok: true, family: 'own', ref, until: owner.until(earlier) };
}
/** …stored by then? `at` = when the entry's value was sealed (null: it does not say) */
const storedBy = (until, at) => until === undefined || !(Number(at) > 0) || Number(at) <= until;

/** Does a `vault-job` row approve THIS job? `rows` = the grants store's rows of the entry (rowsFor), `keys` = the owner's
 *  conversation keys, `jobIds` = jobIdsOf. An admitting member whose `jobs` names one of them. */
function approvedBy(rows, { keys = [], jobIds = [] } = {}) {
  const v = GM.admits(rows, { conversationKeys: keys });
  return !!v.ok && v.hits.some((h) => Array.isArray(h.entry && h.entry.jobs) && h.entry.jobs.some((id) => jobIds.includes(id)));
}

/**
 * THE VERDICT of one spawn. `state` = the vault's (unlocked | locked | not_set_up); `entryOf(ref)` → `{prov}` of a stored entry
 * (`prov: 'minted'` — the hub made it) | null when the vault holds none; `rowsFor(entryId)` → the entry's `vault-job` rows.
 * → `{go:true, refs:[{name, ref, id, entry, by:'own'|'grant'}], plan}` | `{wait:'vault'|'approval', missing?:[name]}` |
 * a refusal (`{ok:false, code, words, key}` — `key` = the --vault NAME; the run cannot start whatever anyone does now).
 */
function verdictOf(job, { state, entryOf = () => null, rowsFor = () => [] } = {}) {
  const refs = refsOf(job);
  if (!refs.length) return { go: true, refs: [], plan: [] };
  if (state === 'not_set_up') return refuse('vault_not_set_up');
  if (state !== 'unlocked') return { wait: 'vault' };
  const owner = ownerOf(job), keys = ownerKeysOf(job), jobIds = jobIdsOf(job);
  const out = [], missing = [];
  for (const r of refs) {
    const f = familyOf(r.ref, owner);
    if (!f.ok) return { ...f, key: r.name };
    const e = entryOf(f.ref);
    if (!e) return refuse('entry_unknown', { key: r.name });
    if (!storedBy(f.until, e.at)) return refuse('use_not_granted', { key: r.name, words: WORDS.stored_later });
    const by = f.family === 'own' && e.prov !== 'minted' ? 'own' : approvedBy(rowsFor(f.ref.id), { keys, jobIds }) ? 'grant' : null;
    if (!by) { missing.push(r.name); continue; }
    out.push(Object.freeze({ name: r.name, ref: f.ref.ref, id: f.ref.id, entry: f.ref.entry, by, ...(e.kept === true ? { kept: true } : {}), ...(f.until !== undefined ? { until: f.until } : {}) }));   // B-0b6d: a user name (entryOf's `kept`, its kind's) rides the plan
  }
  if (missing.length) return { wait: 'approval', missing };
  return { go: true, refs: out, plan: fdPlan(out) };
}

/** NAME → the job's fd: [{name, fd, env, kept?}] (FD_BASE + i, in the declared order). B-0b6d: `kept: true` = a user name — the
 *  wrapper hands it and never masks it; the flag rides the START's own spec (written at each start, read past by an older wrapper's
 *  planOfSpec ⇒ it masks as before), never the frame (an older wrapper refuses a frame with bytes past its end). */
const fdPlan = (refs) => refs.map((r, i) => Object.freeze({ name: r.name, fd: FD_BASE + i, env: `${r.name}_FD`, ...(r.kept === true ? { kept: true } : {}) }));
/** What the job's env gets: `NAME_FD=<n>` — never a value. */
const envOf = (plan) => Object.fromEntries(plan.map((p) => [p.env, String(p.fd)]));
/** What rides the spec file: the names and their fds — never a value (the values ride the wrapper's fd 3). */
const specOf = (plan) => plan.map((p) => ({ name: p.name, fd: p.fd, ...(p.kept === true ? { kept: true } : {}) }));
/** The wrapper's check of the spec's list → the plan | null (a list this protocol cannot read starts nothing). */
function planOfSpec(list) {
  if (!Array.isArray(list) || !list.length || list.length > MAX) return null;
  const seen = new Set();
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p || !NAME_RE.test(String(p.name)) || p.fd !== FD_BASE + i || seen.has(p.name)) return null;
    seen.add(p.name);
  }
  return fdPlan(list);
}

/** THE FRAME (hub → wrapper, its fd 3): MAGIC · count (1 byte) · per value: name length (1) · name (ASCII) · value length
 *  (uint32 BE) · the bytes. `entries` = [{name, value: Buffer}] → ONE Buffer the caller zeroes once it is written (throws
 *  `payload_too_large`). Never a JSON string: a string cannot be zeroed. */
function encodeFrame(entries) {
  let n = MAGIC.length + 1;
  for (const e of entries) n += 1 + Buffer.byteLength(e.name, 'ascii') + 4 + e.value.length;
  if (n > PAYLOAD_MAX || entries.length > MAX) { const err = new Error(WORDS.payload_too_large); err.code = 'payload_too_large'; throw err; }
  const out = Buffer.alloc(n);
  let o = out.write(MAGIC, 0, 'ascii');
  out[o++] = entries.length;
  for (const e of entries) {
    const nb = Buffer.from(e.name, 'ascii');
    out[o++] = nb.length; nb.copy(out, o); o += nb.length;
    out.writeUInt32BE(e.value.length, o); o += 4;
    e.value.copy(out, o); o += e.value.length;
  }
  return out;
}
/** The wrapper's read of a frame against its plan → `{ok:true, values:[Buffer]}` (fresh copies, in the plan's order) |
 *  `{ok:false, why}` (a sentence with no byte of the frame in it). */
function decodeFrame(buf, plan) {
  const bad = (why) => ({ ok: false, why });
  if (!Buffer.isBuffer(buf) || buf.length < MAGIC.length + 1 || buf.toString('ascii', 0, MAGIC.length) !== MAGIC) return bad('the values arrived in a shape this wrapper does not read');
  let o = MAGIC.length;
  const count = buf[o++];
  if (!Array.isArray(plan) || count !== plan.length) return bad('the values arrived for another list of names');
  const values = [];
  for (const p of plan) {
    if (o >= buf.length) return bad('the values arrived cut short');
    const nl = buf[o++];
    if (o + nl + 4 > buf.length || buf.toString('ascii', o, o + nl) !== p.name) return bad('the values arrived for another list of names');
    o += nl;
    const vl = buf.readUInt32BE(o); o += 4;
    if (o + vl > buf.length) return bad('the values arrived cut short');
    const v = Buffer.alloc(vl); buf.copy(v, 0, o, o + vl); o += vl;
    values.push(v);
  }
  if (o !== buf.length) return bad('the values arrived with bytes past their end');
  return { ok: true, values };
}

/** The job id an approval names: a scheduled run's is its cron's (every fire reads the cron's approval — D4), else the job's. */
const askJobIdOf = (job) => String((job && (job.cronParent || job.id)) || '');

/** THE APPROVAL CARD (lane vault-job-approval, design D1; stage L3's F1, 主开发 r2528 — ONE card a job) — the facts of ONE job and
 *  the entries it waits for → `{text, detail, i18n, facts}`: the job's own name FIRST, what it will use (each entry's Vault name;
 *  what is NEW since the person last saw the card marked) and what for (its kind and what that means, its program, folder and
 *  command); the entries approved before, SAID (which, since when) — the person sees the whole of what the job will use; who
 *  asks; the program (its real path — and, a PLAIN fact, that an agent can change it: design D1's risk, never an alarm), the
 *  script an interpreter runs, the destination (unknown — a program), what a lock does. Names and paths only — never a value,
 *  never an internal id (no job id, no vault reference: the card is an accident road and a person's words). `facts` = the
 *  closed codes a client draws in its language; `tooLong` = they do not fit the card whole (row B-60d4: the door files none). */
const i18nKey = (s) => s;   // the extractor's marker (scripts/i18n-extract.mjs): a declared human-visible string — the card's lines are t()'d by the client
const KIND_LINES = Object.freeze({
  service: i18nKey('A service: it starts again by itself when it stops, and again after a VibeSpace restart once the vault is unlocked — each start gets the secret.'),
  'service-never': i18nKey('A service that is not restarted by itself — each start gets the secret.'),
  cron: i18nKey('A scheduled job: each run on its schedule gets the secret.'),
  task: i18nKey('A task: it runs once and gets the secret once.'),
});
/** the kind's line by its restart policy (the adversarial reads: a `never` service does not «start again by itself»; every
 *  other policy restarts it at ANY exit — src/jobs.js onServiceExit reads no exit code — so it is «when it stops») */
const kindKeyOf = (kind, restart) => (kind === 'service' ? (restart === 'never' ? 'service-never' : 'service') : kind === 'cron' ? 'cron' : 'task');
// THE ONE HIDDEN-CHARACTER DOOR (src/hidden-chars.js — the approval census §1d): a job's name, a path and a command are the
// agent's — a reordering / invisible character is SHOWN as ⟦U+XXXX⟧ (never drawn), a line break or a tab becomes a space
const cardWhole = (s) => HC.revealHidden(String(s == null ? '' : s)).replace(/[\u0000-\u001f\u007f]/g, ' ');
const cardClip = (s) => { const t = cardWhole(s); return t.length > CARD_LINE_MAX ? `${headAt(t, CARD_LINE_MAX - 1)}…` : t; };
/** row B-60d4: WHAT A PERSON ALLOWS IS SEEN WHOLE. The facts carry the command, the folder and the two paths whole: a command past one
 *  string's bound as its start with the cut mark (`command`, what a page from before draws) and the rest in parts (`commandRest`, joined by
 *  src/foryou-actions.js jobCardOf). Facts that do not fit the store's bound are never filed cut: `tooLong`, and the door refuses the job
 *  by name. The prose is the words of a page that reads no facts: a line there ends early at CARD_LINE_MAX and says how much it left out. */
function commandFacts(whole) {
  if (whole.length <= CARD_PART_MAX) return { command: whole };
  const head = headAt(whole, CARD_PART_MAX - 1), rest = [];
  for (let i = head.length; i < whole.length;) { const part = headAt(whole.slice(i, i + CARD_PART_MAX + 1), CARD_PART_MAX); rest.push(part); i += part.length; }
  return { command: `${head}…`, commandRest: rest };
}
/** row B-60d4: do the facts of a card from before `whole` leave something out — a line that ends early, or a mask that says no number? */
const factsCut = (f) => [f.command, f.folder, f.program && f.program.path, f.script && f.script.path].some((s) => typeof s === 'string' && ((s.length >= CARD_LINE_MAX && s.endsWith('…')) || s.includes('«redacted»')));
const fitsCard = (f) => [f.folder, f.program.path, f.script ? f.script.path : ''].every((s) => s.length <= CARD_PART_MAX) && (f.commandRest || []).length <= 64 && JSON.stringify(f).length <= CARD_JSON_MAX;
const proseOf = (t) => { if (t.length <= CARD_LINE_MAX) return t; const h = headAt(t, CARD_LINE_MAX - 20); return `${h}… (+${t.length - h.length})`; };
const fillLine = (l) => l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] != null ? String(l.params[k]) : m));
function askCardOf({ who = '', job = {}, entries = [], standing = [], program = {}, script = null, folder = '', command = '', hidden = 0, held = false } = {}) {
  const kind = ['service', 'cron', 'task'].includes(job.kind) ? job.kind : 'task';
  const restart = kind === 'service' && ['always', 'on-failure', 'never'].includes(job.restart) ? job.restart : null;
  const list = (Array.isArray(entries) ? entries : []).filter((e) => e && typeof e === 'object').slice(0, MAX);
  const stood = (Array.isArray(standing) ? standing : []).filter((e) => e && typeof e === 'object').slice(0, MAX);
  const cmdWhole = cardWhole(command);
  const f = {
    v: 2, whole: true, who: cardClip(who).slice(0, 80), job: { name: cardClip(job.label || ''), kind, ...(restart ? { restart } : {}) },   // who '' = unknown (the client says «a conversation» in its language); `label` = the engine's ONE accessor's (§93)
    entries: list.map((e) => ({ label: cardClip(e.label || ''), var: `${e.name || ''}_FD`, ...(e.isNew === true ? { new: true } : {}) })),
    ...(stood.length ? { standing: stood.map((e) => ({ label: cardClip(e.label || ''), ...(Number(e.since) > 0 ? { since: Math.floor(Number(e.since)) } : {}) })) } : {}),
    program: { path: cardWhole(program.path || ''), writable: program.writable === true, ...(program.unread === true ? { unread: true } : {}), ...(program.unparsed === true ? { unparsed: true } : {}) },   // unparsed: a wrapper named — what it starts not read from the command's words
    ...(script && script.path ? { script: { path: cardWhole(script.path), writable: script.writable === true, ...(script.unread === true ? { unread: true } : {}) } } : {}),
    folder: cardWhole(folder), ...commandFacts(cmdWhole), ...(hidden > 0 ? { hidden } : {}), dest: 'unknown', lock: 'runs-on', ...(held === true ? { held: true } : {}),   // held: an earlier read holds the door's one slot (it never replied)
  };
  const names = (xs) => xs.map((e) => `«${e.label}»`).join(', '), progSaid = proseOf(f.program.path), scriptSaid = f.script ? proseOf(f.script.path) : '';
  const fresh = f.entries.filter((e) => e.new);
  const sinceOf = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  // ≤ 12 lines whatever the facts (the store keeps an item's first 12 i18n lines — src/user-todos.js normalizeI18n): «an agent
  // can change it» rides its path's own line; what is new, what stands and an earlier read held are said only when they are
  const lines = [
    { key: KIND_LINES[kindKeyOf(kind, restart)] },
    { key: i18nKey('It will use: {secrets}'), params: { secrets: names(f.entries) } },
    ...(fresh.length && fresh.length < f.entries.length ? [{ key: i18nKey('New on this card since it was last drawn: {secrets}'), params: { secrets: names(fresh) } }] : []),
    ...(f.standing ? [{ key: i18nKey('Already allowed for this job (they stand): {secrets}'), params: { secrets: f.standing.map((e) => (e.since ? `«${e.label}» (${sinceOf(e.since)})` : `«${e.label}»`)).join(', ') } }] : []),   // the time as digits only — no English word inside a translated sentence's param
    { key: i18nKey('The program reads each once from the descriptor its variable names ({vars}) — never from its environment, its command line or a file.'), params: { vars: f.entries.map((e) => e.var).join(', ') } },
    f.program.unread ? { key: i18nKey('Program: {path} — its file facts could not be read in time; counted as one an agent can change.'), params: { path: progSaid } }
      : f.program.unparsed ? { key: i18nKey("Program: {path} — the program it starts could not be read from the command's words; counted as one an agent can change."), params: { path: progSaid } }
      : f.program.writable ? { key: i18nKey('Program: {path} — an agent can change this program.'), params: { path: progSaid } } : { key: i18nKey('Program: {path}'), params: { path: progSaid } },
    ...(f.script ? [f.script.unread ? { key: i18nKey('Script: {path} — its file facts could not be read in time; counted as one an agent can change.'), params: { path: scriptSaid } }
      : f.script.writable ? { key: i18nKey('Script: {path} — an agent can change this script.'), params: { path: scriptSaid } } : { key: i18nKey('Script: {path}'), params: { path: scriptSaid } }] : []),
    ...(f.held ? [{ key: i18nKey('A file read for an earlier card did not reply; until it does or the hub restarts, every card says its file facts could not be read.') }] : []),   // 主开发 r1042 item 3: said to the person — it lasts until that read replies or the hub restarts
    { key: i18nKey('Folder: {folder}'), params: { folder: proseOf(f.folder) } },
    hidden > 0 ? { key: i18nKey('Command: {command} — {n} characters here are masked because they look like a secret; ask the conversation that set the job up what they are before you allow it.'), params: { command: proseOf(cmdWhole), n: hidden } } : { key: i18nKey('Command: {command}'), params: { command: proseOf(cmdWhole) } },
    { key: i18nKey('Where it sends the secrets: unknown — VibeSpace cannot read where a program connects. What the program writes to its own files, config, databases and caches is not protected.') },   // stage L3's F12 (design §4 T6: open, accepted by the owner — «卡上写»)
    { key: i18nKey("Locking the vault stops nothing that runs (a new start waits for the unlock); taking it back — ✕ on a secret's Vault row, or on the job card for all of them — stops it at once. A value the program has read cannot be taken back — rotate the key at its provider to end it.") },
  ];
  // the job's own name first; an unknown asker has its own key (never an English «a conversation» param inside a translated sentence)
  const text = f.who ? { key: i18nKey('Background job «{name}» asks to use {secrets} — set up by {who}'), params: { name: f.job.name, secrets: names(f.entries), who: f.who } }
    : { key: i18nKey('Background job «{name}» asks to use {secrets}'), params: { name: f.job.name, secrets: names(f.entries) } };
  return { text: fillLine(text), detail: lines.map(fillLine).join('\n'), i18n: { text, detail: lines }, facts: f, ...(fitsCard(f) ? {} : { tooLong: true }) };
}

/** THE GRANT ROW'S NEXT LISTS (lane vault-job-approval — 允许 writes through the grants store's ONE writer): the member of the job's
 *  owner conversation (`key`) gains `jobId`; every other member and every exception is kept as it is. `row` = the entry's
 *  `vault-job` row | null. → `{to, except, same}` (`same`: the member names the job already — nothing to write) | null (the
 *  member names MEMBER_JOBS_MAX jobs already). */
function memberWith(row, key, jobId, { keep = null, at = null } = {}) {
  const to = Array.isArray(row && row.to) ? row.to.map((m) => (m && typeof m === 'object' ? { ...m, ...(m.since && typeof m.since === 'object' ? { since: { ...m.since } } : {}) } : m)) : [];
  const except = Array.isArray(row && row.except) ? row.except.slice() : [];
  const when = Number(at) > 0 ? Math.floor(Number(at)) : null;   // stage L3's F1: when it was approved — the card says what stands, since when
  const m = to.find((x) => x && typeof x === 'object' && x.kind === 'conversation' && x.key === key);
  if (!m) { to.push({ kind: 'conversation', key, jobs: [jobId], ...(when ? { since: { [jobId]: when } } : {}) }); return { to, except, same: false }; }
  // `keep(id)`: the ids of jobs that still exist (the adversarial read: an archived or collected job's id would hold one of the 64
  // places for ever) — the member is pruned as it is written (its times with it)
  const all = Array.isArray(m.jobs) ? m.jobs.map(String) : [];
  const jobs = typeof keep === 'function' ? all.filter((id) => id === jobId || keep(id)) : all;
  if (jobs.length !== all.length) { m.jobs = jobs; if (m.since) for (const k of Object.keys(m.since)) if (!jobs.includes(k)) delete m.since[k]; }
  if (jobs.includes(jobId)) return { to, except, same: jobs.length === all.length };
  if (jobs.length >= MEMBER_JOBS_MAX) return null;
  m.jobs = [...jobs, jobId];
  if (when) m.since = { ...(m.since || {}), [jobId]: when };
  return { to, except, same: false };
}

/** …and the member WITHOUT the job (lane vault-job-approval — decision ④: the ✕ takes it back; a job removed or cleared takes
 *  its id with it): every conversation member's `jobs` loses `jobId`, a member left naming no job leaves, every exception is
 *  kept. → `{to, except, changed}` (`changed` false: no member named the job — nothing to write). */
function memberWithout(row, jobId) {
  const to = [];
  let changed = false;
  for (const m of Array.isArray(row && row.to) ? row.to : []) {
    if (!m || typeof m !== 'object' || !Array.isArray(m.jobs) || !m.jobs.map(String).includes(jobId)) { to.push(m && typeof m === 'object' ? { ...m } : m); continue; }
    changed = true;
    const jobs = m.jobs.map(String).filter((x) => x !== jobId);
    const since = m.since && typeof m.since === 'object' ? Object.fromEntries(Object.entries(m.since).filter(([k]) => k !== jobId)) : null;
    if (jobs.length) { const { since: _s, ...rest } = m; to.push({ ...rest, jobs, ...(since && Object.keys(since).length ? { since } : {}) }); }
  }
  return { to, except: Array.isArray(row && row.except) ? row.except.slice() : [], changed };
}
/** The entry name of a `vault-job` row's resource (`secrets:<entry>#secret`) | null. */
const entryOfRow = (id) => { const m = /^secrets:(.+)#secret$/.exec(String(id || '')); return m ? m[1] : null; };
/** What the owner conversation is told ONCE when the person takes a running job's value back (`revoked`) or deletes its entry
 *  (`deleted`) — and the job's own event line. Names only; what cannot be undone said plainly (a value already read). */
// ≤ 200 characters whatever the label (the owner notice cuts its words there — src/job-model.js agentPiece): the label ≤ 40
const stopWords = (why, label) => { const l = String(label || '').slice(0, 40); return why === 'masked'   // row B-0b6d: a user name turned back to a secret
  ? `stopped: the user turned its vault entry «${l}» back to a secret — this run had it unmasked in its log; start it again: from now on it is masked`
  : why === 'deleted'
  ? `stopped: the user deleted its vault entry «${l}» — it cannot start again with it`
  : `stopped: the user took back its vault entry «${l}»; a value it read cannot be taken back (rotate the key); a start asks again`; };

/** The job's state line while it waits. */
const waitWords = (w) => (w === 'approval' ? WORDS.wait_approval : WORDS.wait_vault);
/** Round 2 — A USE IS A HAND-OVER THAT COMPLETED: a start the wrapper never acknowledged (no ACK before its fd 3 closed) → the
 *  start's `vault-use` outcome from the wrapper's exit record (`exit` = its exit.json | null): `refused:update_window` (a
 *  wrapper of another protocol — an update in flight), `refused:stopped` (a stop before it read), `refused:<its code>`
 *  (masker_missing, vault_shape, spec_refused, values_late, values_too_large, values_unreadable, no_channel), else
 *  `refused:not_started` (it wrote no record — killed). Never 'ok': no program was given the value. */
function refusedOutcome(exit) {
  const e = exit && typeof exit === 'object' ? exit : {};
  const code = e.reason === 'update_window' ? 'update_window' : e.stop ? 'stopped' : REFUSED_RE.test(String(e.refused || '')) ? e.refused : 'not_started';
  return `refused:${code}`;
}

/** DOES THE CARD SHOW ALL OF THIS? (主开发 r17136) A card that ends a line early, or masks a part of it that looks like a secret, is no ask for what it leaves out: a door that takes the card for
 *  the ask (src/job-shown.js vaultAsks) asks here, so its bound stands once: CARD_LINE_MAX, below what the card's facts hold whole (CARD_PART_MAX and its parts), so it errs to «no».
 *  `words` = a command's words, or a folder alone; measured in the longest form the card may draw them in, and before any cut: a cut leaves out half of a ⟦U+XXXX⟧ mark, so a line cut at the bound may come out shorter than it */
function cardShowsAll(words) {
  const list = words.map(String), drawn = list.map((w) => JSON.stringify(HC.revealHidden(w))).join(' ');
  return cardWhole(drawn).length < CARD_LINE_MAX && [drawn, list.join(' ')].every((t) => !require('./secret-shapes.js').redactSecrets(t).redacted);   // loaded where it is asked: a job's own wrapper loads this file at each start
}

module.exports = {
  MAX, NAME_RE, FD_BASE, PAYLOAD_MAX, DRAIN_MS, DOOR, USE_DOOR, MAGIC, ACK, WAITS, WORDS,
  ASK_TYPE, ASK_ID_RE, ASKS_PER_CONV, ASKS_MAX, DENY_QUIET_MS, askJobIdOf, askCardOf, factsCut, CARD_JSON_MAX, memberWith, memberWithout, entryOfRow, stopWords, fullRowWords,
  refsOf, parseVault, ownerOf, ownerKeysOf, jobIdsOf, familyOf, storedBy, approvedBy, verdictOf,
  fdPlan, envOf, specOf, planOfSpec, encodeFrame, decodeFrame, waitWords, refusedOutcome, cardShowsAll,
};
