'use strict';
/**
 * PURE (imports only the principal spelling of src/window-reach.js; CJS — the server's exit manager, its routes
 * and the browser bundle share it) — WHO MAY USE A MACHINE AS AN EXIT (lane-pairing ⑥, B-7007).
 *
 * Before this lane ONE boolean per machine (`allowExit`) opened it to EVERY conversation of the instance, for
 * both things an exit does: borrowing its network (vibespace-exit use / url — a SOCKS forward, the command runs
 * HERE) and running a shell command ON it as the machine's user (vibespace-exit run). Two different trusts, one
 * switch, no audit. Now a machine carries TWO lists, `use` and `run`, each `nobody | everyone | only [principals]`
 * (principals = conversations and Task Groups, spelled exactly as window-reach spells them), `run` with an
 * "ask me each time" switch. The browser lane's who-may-use model (spec-who-may-use §2), verbatim:
 *   · ONE reader (`exitAccessOf`) — every shape on disk, unknown rows DROPPED, a bad mode or a non-object grant
 *     makes the WHOLE access `unknown` and `unknown` refuses both grants (fail closed);
 *   · ONE verdict (`exitVerdict`) asked at EVERY call, Task Group membership read live by the caller at verb time
 *     (a store that throws is `groups_unreadable`, never "not in any group"); a pending fork answers only to its
 *     `webui:<id>` key — a parent's grant never reaches it (`fork_pending`);
 *   · a whole-list PATCH carries the `base` it read (`exitStamp`) — anything else is `list_changed` (the
 *     mirror-193 rule: a dialog drawn from a stale copy never overwrites a newer list);
 *   · a refusal names the grant it lacks and "the user" — never another conversation, a group title or a key.
 * Why not an extension of window-reach: that is a per-WINDOW record with one level and a share mode; this is
 * per-MACHINE with two independent grants, an "everyone" mode, an ask switch and a run ledger — two closed
 * censuses beat one open one; the principal spelling is shared, which is the part that must not fork.
 *
 * ALL AGENTS (lane everyone-principal, 2026-10-02): the picker's "All agents" row IS the `everyone` mode — never a
 * second spelling (a `who` row of kind `everyone` is refused bad_principal at the write and dropped at the read). A
 * grant in `everyone` mode KEEPS the rows it was given (`who`, never consulted while everyone may — the verdict is
 * unchanged), so taking All away again restores exactly the conversations and Task Groups that were picked before it
 * (the owner: "never a silent loss of the per-principal rows"); `nobody` keeps none.
 *
 * ONE GRANT MODEL (lane grants-unify, 2026-10-23): the two lists live in the ONE grants store (data/grants.json, rows
 * `exit` / `<hostId>:use` and `<hostId>:run` — src/server/grants-store.js) and every admission is the model's `admits`
 * (src/grant-model.js): `everyone` = an `everyone` entry in `to` (the rows picked beside it kept there), `only` = the
 * picked entries, `nobody` = no row. Each list may leave members OUT (`except` — «除了»): a conversation (or a Task
 * Group) left out of a group's / everyone's grant is refused `excepted` by name — its own direct row elsewhere still
 * counts (rows ADD). The host record keeps only what is not a who-list (`exit.ask`, `exit.hub`, `lastRun`,
 * `updatedAt`); its pre-unify `exit.use` / `exit.run` stay on disk one release, never read (the migration
 * `2026-10-grants-unify` carried them over). The principal spelling is the model's (`{kind:'conversation', key}` —
 * the conversation id —, `{kind:'group', id}`); a script's pre-unify `{kind:'session', id:'<backend>:<cid>'}` is mapped.
 *
 * Gate: scripts/test-exit-reach.mjs (fast — the 84-cell grant × access × caller table, the words census with
 * poisoned names, the PATCH / base / ask / run-record tables, the real manager over fakes, patched-copy controls).
 */
const R = require('./window-reach.js');
const GM = require('./grant-model.js');   // PURE → PURE: THE grant model (lane grants-unify)
const { rowGives } = require('./grant-save.js'), { WORDS: LS_WORDS, BASE_NEEDED } = require('./list-stamp.js');   // PURE → PURE (row B-708a)
const MN = require('./machine-name.js');   // PURE → PURE: THE rule of a machine's name — the resolver reads a name as a person does (the rename's second follow, r11573 H5)
const { sessionKeyOf, callerKeys, normPrincipal, principalKey, principalsNow } = R;

const GRANTS = Object.freeze(['use', 'run']);
const MODES = Object.freeze(['nobody', 'everyone', 'only']);
// lane hub-act-ask (design q-042 D4): THE THIRD LIST, 「Hub 自动化」 — what VibeSpace itself, its background jobs and agents' other
// tools may do on the machine without a person's click: nobody | everyone | ask (PURE src/hub-act-policy.js judges; `default`
// = never set — the instance's default applies: a cluster instance asks, a local one does not). Stored `exit.hub = {mode}`
// only when set; a bad stored mode makes the WHOLE access `unknown` (fail closed — the hub list then asks)
const HP = require('./hub-act-policy.js');
const HUB_MODES = HP.POLICIES;
const normHub = (x) => (x === undefined || x === null ? { mode: 'default' } : x && typeof x === 'object' && !Array.isArray(x) && HUB_MODES.includes(x.mode) ? { mode: x.mode } : null);
// lane grants-unify: a SERVED view spells an unset hub out (`{mode:'default'}`) — read back as unset; a STORED record keeps the
// rule above (the old writer never stored `default`: one there is unreadable ⇒ the whole access unknown — verify F4)
const normHubView = (x) => (x && typeof x === 'object' && x.mode === 'default' ? { mode: 'default' } : normHub(x));
const WHO_MAX = 64;
const REFUSALS = Object.freeze(['not_granted', 'groups_unreadable', 'unknown_shape', 'fork_pending', 'no_machine', 'ambiguous',
  'renamed',   // the machine rename (主开发 r11346 U2): a former name — refused by name with the new one
  // lane grants-unify: the user left this conversation out of a group's / everyone's list (an exception) · a save that both
  // picks and leaves out one principal · the ONE store could not write / read
  'excepted', 'except_conflicts', 'not_written', 'store_unreadable',
  'except_unnamed',   // lane held-except-doors: a Save that leaves a 除了 out without naming it (the ONE writer's refusal)
  'no_exits', 'offline', 'ask_pending', 'ask_denied', 'ask_changed', 'ask_expired', 'ask_settled', 'ask_unfiled', 'human_only',
  'session_token_required', 'bad_command', 'bad_grant', 'bad_mode', 'bad_principal', 'empty_list',
  'too_many', 'list_changed', 'base_needed', 'run_failed', 'conversation_gone', 'remote_session', 'spawn_failed', 'device_agent_outdated',
  // lane exit-transfer (design 013 B): pull / push refusals, each by name
  'too_big', 'not_a_file', 'local_path_refused', 'exists', 'hash_mismatch', 'transfer_failed', 'bad_path',
  // fix r1: a second pull into a local file another pull is writing
  'target_busy',
  // lane device-allow-flags: the machine's OWN allow list leaves it off (the device's sentence names the flag + the re-run)
  'op_not_allowed',
  // B-36d1 (主开发 r5857 / r5861 / r5918): a BACKGROUND JOB's own refusals, each by name — it is not running, it has no conversation, its
  // conversation is not running, its record is tied to a paired machine, «ask me each time» (a job cannot wait for a person)
  'job_not_running', 'job_no_owner', 'owner_not_running', 'job_elsewhere', 'ask_needs_person']);
/** B-36d1: the refusals that are a JOB's own (their words name the job) — the others are the grant's, said of its conversation */
const JOB_REFUSALS = Object.freeze(['job_not_running', 'job_no_owner', 'owner_not_running', 'job_elsewhere', 'ask_needs_person']);
/**
 * B-36d1 (主开发 r5857 laws 1–2, r5861 (3) + (5)): MAY A BACKGROUND JOB CALL A MACHINE'S EXIT AS ITS CONVERSATION? PURE — the door
 * hands what it read: the job RUNNING (starting | up), the id of the conversation that owns it, whether that conversation has a
 * LIVE session (never a pending fork carrying the id — msgCaller's rule), and the paired machine the job's RECORD is tied to (jobs
 * run on the hub — B-70f9; a record naming another machine is out). This judges only whether there IS an owner to judge: the
 * verdict on the machine is the owner's own (exitVerdict over its ctxFor), at every call — so a job whose CONVERSATION runs on a
 * paired machine meets exactly that conversation's verdict (主开发 r5918 (1): `run` as it may, use / pull / push refused
 * remote_session as for the conversation itself), never a refusal of its own. A conversation idle between turns or waiting out a usage wall is running; one that ended, or came back from a
 * restart as history only, or whose window went on with a new one (row B-8656), is not. → { ok: true } | { ok: false, code }
 */
function jobCallerVerdict({ running = false, ownerId = null, ownerLive = false, jobHost = null } = {}) {
  if (!running) return { ok: false, code: 'job_not_running' };
  if (!ownerId) return { ok: false, code: 'job_no_owner' };
  if (jobHost) return { ok: false, code: 'job_elsewhere' };
  if (!ownerLive) return { ok: false, code: 'owner_not_running' };
  return { ok: true };
}
/** THE run bound: the device daemon kills a `run-cmd` child at 30 s (src/agentd/agentd.js `Math.min(…, 30000)`);
 *  the exit route used to promise 120 s and never got it. ONE number: the daemon's cap, the CLI's help, the card
 *  (test-architecture pins the daemon's literal to this). */
const EXIT_RUN_TIMEOUT_MS = 30000;
const ASK_TTL_MS = 60000;          // an unanswered "ask me" item is refused by name
const CMD_MAX = 4096;              // bytes of `cmd`
const LAST_RUN_CMD_MAX = 120;      // the stored / shown head of a command
const WAY_OUT = 'the user can allow it under "Who can use it" on the machine row (Remote tab)';

function refuse(code, extra = {}) {
  if (!REFUSALS.includes(code)) throw new Error(`exit-reach: unknown refusal code ${code}`);
  return { ok: false, code, ...extra };
}
const cleanCmd = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max);
// lane exit-see-whole: THE COMMAND AS ITSELF on the owner's surfaces (the card, the audit line, the Commands list) — its
// lines and tabs kept, a CR as a line end, the other C0 controls and DEL as spaces (hidden characters never get here: `run` refuses them)
const cleanLines = (s, max) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').slice(0, max);
const cmdBytes = (s) => (typeof Buffer !== 'undefined' ? Buffer.byteLength(String(s), 'utf8') : unescape(encodeURIComponent(String(s))).length);
// verify-r5 X2 — CHARACTERS THAT CHANGE THE ORDER A COMMAND IS DISPLAYED IN ("Trojan Source": the Unicode bidi embedding /
// override / isolate controls U+202A–E and U+2066–9, the marks U+200E / U+200F / U+061C). `echo hi<RLO><LRI> ; touch ~/m
// <PDI><LRI> #<PDI><PDF>` DISPLAYS as "echo hi # ; touch ~/m" — the touch reads commented out — in the For-you row, the
// window and the chat card, and runs the touch (reproduced with a real Allow). A command is shown to a person before it
// runs (the ask) and after (the card, the row's last run, the audit): it may not carry them — refused bad_command
// (`hidden: true`), whatever the grant. → the code points found (hex), [] when none.
// verify-r6 Z2: THE SET is src/hidden-chars.js (one answer for every approval surface) — a command is judged strictly
// (no CR, no joiners): whatever the row / window / card would not show as itself is refused
const HC = require('./hidden-chars.js');
const hiddenOrderOf = (s) => HC.hiddenCharsOf(String(s == null ? '' : s), { max: 64 });
// lane machine-card-fold (2026-10-04): a PowerShell `-EncodedCommand` line is SHOWN as its decoded script (the card's head,
// the agent's `runs` row, the ask's detail) — src/encoded-command.js (PURE) decodes it; the door refuses a script the belt
// would refuse in a plain command, and a line whose script cannot be shown (exit-proxy `run`)
const EC = require('./encoded-command.js');
const { encodedCommandOf, commandHeadOf } = EC;   // re-exported by name (node's CJS export lexer stops at a `key: a.b` pair)
/** The ask's detail (what the For-you row and window draw verbatim, and what the Allow is checked against): the command
 *  itself — for an encoded command, its decoded script FIRST, then the line that runs. */
function askDetailOf(cmd) {
  const c = String(cmd == null ? '' : cmd).trim();
  const e = EC.encodedCommandOf(c);
  return e && e.ok ? `PowerShell script (decoded from ${e.flag}):\n${e.shown.replace(/^\n+|\s+$/g, '')}\n\nThe line that runs:\n${c}` : c;
}
/** The agent's `runs` row of an encoded command reads as its script (one line, hidden characters spelled ⟦U+XXXX⟧). */
const agentScriptOf = (cmd) => { const e = EC.encodedCommandOf(cmd); return e && e.ok ? { cmd: cleanCmd(`PowerShell: ${HC.revealHidden(e.shown)}`, CMD_MAX) } : {}; };
// lane-exit-run-output (2026-10-01): a command's OUTPUT is text a MACHINE wrote, toward the user (the card, the
// machine's command list) and toward agents (the CLI's `runs`) — it goes through THE belt (src/peer-text.js: bound →
// fold → frames inert) and browser-trace's URL-secret cut before it is stored; one writer (exit-proxy's audit line)
const PT = require('./peer-text.js');
const { withoutUrlSecrets } = require('./browser-trace.js');
// verify r1 F1 (2026-10-01): the stored heads redact SECRET SHAPES (a PEM block, `KEY=value`, a bearer, a known token
// prefix, `password <x>`) — the URL rule and the belt hid none of them; src/secret-shapes.js is THE one rule
const { redactSecrets, REDACTED } = require('./secret-shapes.js');
const XS = require('./exit-shell.js');
// re-exported under their own names as SHORTHAND entries below: node's CJS-to-ESM lexer (the client modules import this file
// as ESM in the suites) detects `{ a, b }`, never `{ a: X.a }`
const platformLabel = XS.platformLabel, interpreterOf = XS.interpreterOf, knownInterpreter = XS.knownInterpreter, spawnFailureText = XS.spawnFailureText, RUN_SHELL_CAP = XS.RUN_SHELL_CAP;
const OUTPUT_HEAD_BYTES = 4096;      // per stream, on the audit line / the card / the history row
const RUNS_DEFAULT = 50;             // the history's default length
const RUNS_MAX = 200;

// ── the reader ──────────────────────────────────────────────────────────────
/** One row of a list in any spelling a caller sends → the grant model's bare principal, or null: `{kind:'conversation',
 *  key}` | `{kind:'group', id}` | a script's pre-unify `{kind:'session', id:'<backend>:<cid>' | 'webui:<id>'}` (mapped).
 *  A display name is never kept here (a name is a live read). */
function whoPrincipal(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  if (row.kind === 'session') return 'session' in row ? null : GM.fromSessionPrincipal({ kind: 'session', id: row.id });
  // the chain's cure (C): a Task Group row keeps a «仅本组» the dialog SAID (true, or false = switched off) — the ONE writer's
  // onlyCarried decides (a silent one keeps the stored flag); every other field stays the model's bare principal
  const b = GM.bareOf(row);
  return b && b.kind === 'group' && typeof row.only === 'boolean' ? { ...b, only: row.only } : b;
}
/** The rows a grant stores: closed kinds, well-formed ids, dedup, ≤ WHO_MAX. An `everyone` row is never a row here
 *  (All agents is the `everyone` MODE — one spelling). */
function normWho(list) {
  const out = [], seen = new Set();
  for (const row of Array.isArray(list) ? list : []) {
    const p = whoPrincipal(row);
    if (!p || p.kind === 'everyone' || seen.has(GM.principalKey(p))) continue;
    seen.add(GM.principalKey(p));
    out.push(p);
    if (out.length >= WHO_MAX) break;
  }
  return out;
}
/** A grant's view out of its row (`rows` = `grants.rowsFor('exit', '<hostId>:<grant>')`): no row ⇒ nobody; an
 *  `everyone` entry ⇒ everyone (the other entries kept); else only. null = a row the model cannot read. `places` (row B-5418) = what of it names a place in a team, as it is: nobody's own line, carried through
 *  a Save, and for the judge «not known now». `worked` = the row as it holds today (grants-store heldRows, every row of it), which no write takes */
function grantOfRows(rows) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return { mode: 'nobody', who: [], except: [] };
  const n = GM.normRow(list[0]);
  if (!n.ok || n.row.door !== 'exit') return null;
  const to = list.length > 1 && n.row.worked ? list.flatMap((r) => GM.normRow(r).row.to).filter((e, i, l) => l.findIndex((x) => GM.principalKey(x) === GM.principalKey(e)) === i) : n.row.to, places = to.filter(GM.ofTeam);
  // lane lg-group-parents (the U3a read, BLOCKER 1): «仅本组» (`only`) rides the row read — a bare principal would read a
  // «仅本组» group grant as «含子组» and let the child's conversation in
  const keepOnly = (p) => { const b = GM.bareOf(p); return b && b.kind === 'group' && p.only === true ? { ...b, only: true } : b; };
  const who = to.filter((p) => p.kind !== 'everyone' && !GM.ofTeam(p)).map(keepOnly).slice(0, n.row.worked ? to.length : WHO_MAX);
  const mode = to.some((p) => p.kind === 'everyone') ? 'everyone' : who.length || places.length ? 'only' : 'nobody';
  const g = { mode, who, except: n.row.except.map(GM.bareOf), ...(places.length ? { places } : {}), ...(n.row.worked ? { worked: true } : {}) };
  return Object.defineProperty(g, 'of', { value: n.row.resource, enumerable: false });   // which machine's list it is, for the judge alone (row B-5418: the lead of a team may keep one machine from a member); no page is served it
}
/** A daemon's `spawnError` (the child never started) normalized to its two fields, or null (no code ⇒ nothing). */
function spawnErrorOf(x) {
  if (!x || typeof x !== 'object' || typeof x.code !== 'string' || !x.code) return null;
  // verify r1 F5a: the message is a DAEMON's words toward the user and the agent — the belt (invisibles folded, a frame inert)
  return { code: x.code.replace(/[^A-Z0-9_]/g, '').slice(0, 24) || 'ESPAWN', message: PT.toAgentText(cleanCmd(x.message, 200), { max: 200, kind: 'line' }) };
}
/** A daemon's stated version, bounded to a version's shape (a daemon's word toward the user and the agent) — else null. */
function agentVersionOf(v) { return typeof v === 'string' && /^[0-9A-Za-z][0-9A-Za-z.+-]{0,39}$/.test(v) ? v : null; }
/** lane device-upgrade-stuck — THE one step for an agent too old for what was asked: the device's install command. */
const reinstallStep = (machine) => `rerun the device's install command (Remote → ${String(machine || 'the machine').slice(0, 60)} → Pairing command)`;
function normLastRun(x) {
  if (!x || typeof x !== 'object') return null;
  const by = x.by && typeof x.by === 'object' ? { key: String(x.by.key || '').slice(0, 200), name: cleanCmd(x.by.name, 120), ...(x.by.job ? { job: String(x.by.job).slice(0, 80) } : {}) } : null;   // B-36d1: a job's run keeps its job
  const sf = spawnErrorOf(x.spawnError);
  return { at: Number(x.at) || 0, by, cmd: cleanCmd(x.cmd, LAST_RUN_CMD_MAX), code: x.code === null || x.code === undefined ? null : (Number.isFinite(Number(x.code)) ? Number(x.code) : null), ms: Number(x.ms) || 0, outcome: String(x.outcome || 'ran').slice(0, 20), ...(x.timedOut ? { timedOut: true } : {}), ...(x.revokedDuringRun ? { revokedDuringRun: true } : {}), ...(sf ? { spawnError: sf } : {}), ...(knownInterpreter(x.interpreter) ? { interpreter: knownInterpreter(x.interpreter) } : {}), ...(agentVersionOf(x.agentVersion) ? { agentVersion: x.agentVersion } : {}) };
}
/**
 * THE ONE READER of a machine's exit access (lane grants-unify): WHO from the grant rows — `rows` = `{use, run}`, each
 * `grants.rowsFor('exit', '<hostId>:use' | ':run')` (absent ⇒ no rows ⇒ nobody) — and the rest from the host record's
 * `exit` (`ask`, `hub`, `lastRun`, `updatedAt` — never its pre-unify `use` / `run` lists). A row the model cannot read, or
 * a bad stored hub ⇒ `{mode: 'unknown'}` — fail closed, BOTH grants (as before).
 */
function exitAccessOf(h, rows = {}) {
  const e = h && typeof h === 'object' && h.exit && typeof h.exit === 'object' && !Array.isArray(h.exit) ? h.exit : {};
  const lastRun = normLastRun(e.lastRun);
  const use = grantOfRows(rows && rows.use), run = grantOfRows(rows && rows.run), hub = normHub(e.hub);
  if (!use || !run || !hub) return { mode: 'unknown', lastRun };
  run.ask = e.ask === true;
  return { use, run, hub, updatedAt: Number(e.updatedAt) || 0, updatedBy: typeof e.updatedBy === 'string' ? e.updatedBy.slice(0, 20) : null, lastRun };
}
/** …and the two switches that are the machine's own and no list: may VibeSpace act there by itself (`hub`: its mode, null: it follows the instance), and does each command ask first; with when they were saved and by which word, for the book of decisions */
function switchesOf(h) {
  const e = h && typeof h === 'object' && h.exit && typeof h.exit === 'object' && !Array.isArray(h.exit) ? h.exit : {};
  return { hub: e.hub && HUB_MODES.includes(e.hub.mode) ? e.hub.mode : null, ask: e.ask === true, at: Number(e.updatedAt) || 0, by: typeof e.updatedBy === 'string' ? e.updatedBy.slice(0, 64) : '' };
}
/** A served / dialog view (`{use:{mode, who, except}, run:{…, ask}, hub, lastRun}` — what GET /api/hosts and the
 *  exit-access route answer) read back tolerantly → the same access shape (the client's summary reads it). */
function accessOfView(v) {
  if (!v || typeof v !== 'object' || v.mode === 'unknown') return { mode: 'unknown', lastRun: v && normLastRun(v.lastRun) };
  const g = (x) => {
    if (!x || typeof x !== 'object' || !MODES.includes(x.mode)) return null;
    return { mode: x.mode, who: x.mode === 'nobody' ? [] : normWho(x.who), except: Array.isArray(x.except) ? x.except.map(GM.normExcept).filter(Boolean) : [], ...(x.mode !== 'nobody' && Array.isArray(x.places) && x.places.length ? { places: x.places } : {}) };
  };
  const use = g(v.use), run = g(v.run), hub = normHubView(v.hub);
  if (!use || !run || !hub) return { mode: 'unknown', lastRun: normLastRun(v.lastRun) };
  run.ask = !!(v.run && v.run.ask === true);
  return { use, run, hub, updatedAt: Number(v.updatedAt) || 0, lastRun: normLastRun(v.lastRun) };
}
const isUnknown = (a) => !a || a.mode === 'unknown';
/** One grant of an access as the row the model judges (`everyone` mode = an `everyone` entry; its kept rows beside it). */
const rowOfGrant = (g) => { const as = g.worked ? (l) => l.map((e) => ({ ...e, worked: true })) : (l) => l; return { door: 'exit', resource: g.of || '-', to: as([...(g.mode === 'everyone' ? [{ kind: 'everyone' }] : []), ...(g.mode === 'nobody' ? [] : [...(g.who || []), ...(g.places || [])])]), except: as(g.except || []) }; };
/** The caller's facts as the model reads them: its keys in the ONE spelling (window-reach's `<backend>:<cid>` keys
 *  mapped — `ctx.conversationKeys` when the caller already has them), its live groups, the two fault flags. */
function factsOf(ctx = {}) {
  const keys = Array.isArray(ctx.conversationKeys) ? ctx.conversationKeys : (Array.isArray(ctx.sessionKeys) ? ctx.sessionKeys : []).map(GM.keyFromSessionKey).filter(Boolean);
  return { conversationKeys: keys, groupIds: Array.isArray(ctx.groupIds) ? ctx.groupIds : [], inheritedGroupIds: Array.isArray(ctx.inheritedGroupIds) ? ctx.inheritedGroupIds : [], groupsUnreadable: !!ctx.unreadable, forkPending: !!ctx.forkPending, forkOf: ctx.forkOf || null, nobody: !!ctx.nobody };   // lane lg-group-parents U3a: + the lineage · row B-0848: + a window that is nobody
}

// ── the verdict ─────────────────────────────────────────────────────────────
/**
 * May THIS caller use `grant` on a machine with `access`? `ctx` = `{sessionKeys, groupIds, unreadable, forkPending, forkOf}`
 * (the window-reach ctx shape; the caller reads membership live, at the verb).
 * → `{ok: true, via: 'everyone'|'session'|'group', row}` | `{ok: false, code, grant}` —
 *   nobody ⇒ not_granted; everyone ⇒ ok; only ⇒ a session row hit wins over a group row; no hit + a group row
 *   present + an unreadable store ⇒ groups_unreadable (never not_granted); a pending fork that nothing reached ⇒
 *   fork_pending; unknown ⇒ unknown_shape.
 */
function exitVerdict(access, grant, ctx = {}) {
  if (!GRANTS.includes(grant)) throw new Error(`exit-reach: unknown grant ${grant}`);
  if (isUnknown(access)) return refuse('unknown_shape', { grant });
  const g = access[grant];
  if (!g || !MODES.includes(g.mode)) return refuse('unknown_shape', { grant });
  if (g.mode === 'nobody') return refuse('not_granted', { grant });
  // THE ONE ADMISSION (src/grant-model.js admits): everyone / a named conversation / a live group, minus the exceptions
  const v = GM.admits([rowOfGrant(g)], factsOf(ctx || {}));
  if (v.ok) {
    if (g.mode === 'everyone') return { ok: true, via: 'everyone', row: null };
    return { ok: true, via: v.via === 'conversation' ? 'session' : 'group', row: v.entry, ...(v.inherited ? { inherited: true } : {}) };   // the chain's cure (B): + through a parent
  }
  const words = GM.copyWords(v, ctx && ctx.forkOf), copy = words ? { copy: words } : {};   // row B-f7b2: what a copy is told, as at a window
  if (v.code === 'excepted') return refuse('excepted', { grant, ...copy, except: v.entry ? GM.bareOf(v.entry) : null, ...(v.inherited ? { inherited: true } : {}), ...(v.archived ? { archived: true } : {}) });   // row B-96a4: + an archived group's exception
  return refuse(REFUSALS.includes(v.code) ? v.code : 'not_granted', { grant, ...copy, ...(v.code === 'not_granted' && v.only ? { only: GM.bareOf(v.only) } : {}), ...(v.kept ? { kept: GM.bareOf(v.kept) } : {}), ...(v.code === 'groups_unreadable' && v.entry ? { entry: GM.bareOf(v.entry) } : {}) });   // the chain's cure (B): + the «仅本组» entry that held a child out; row B-96a4: + the group still being read
}
const GROUPS_UNREAD_WORDS = 'the Task Group list could not be read';
/** the chain's cure (B): an exitVerdict answer → the grant model's lineage words ('' when the lineage decided nothing) —
 *  «through its parent Task Group X», «left out through …», a «仅本组» refusal; `nameOf` = the store's belted name door. */
function lineageOfVerdict(v, nameOf = null) {
  if (!v) return '';
  if (v.ok) return GM.lineageWords({ ok: true, inherited: !!v.inherited, entry: v.row }, nameOf);
  if (v.code === 'groups_unreadable') return GM.unreadWhy(v);
  const own = v.code === 'excepted' ? { code: 'excepted', inherited: !!v.inherited, archived: !!v.archived, entry: v.except } : { code: v.code, only: v.only || null, kept: v.kept || null };
  return [GM.lineageWords({ ok: false, ...own }, nameOf), v.copy].filter(Boolean).join('; ');
}
/** What an AGENT sees of a machine: its own two answers — never another principal, never a name. */
function agentView(access, ctx = {}) {
  const u = exitVerdict(access, 'use', ctx), r = exitVerdict(access, 'run', ctx);
  return {
    use: { you: !!u.ok, via: u.ok ? u.via : null },
    run: { you: !!r.ok, via: r.ok ? r.via : null, ask: !!(r.ok && !isUnknown(access) && access.run.ask) },
  };
}

// ── the stamp + the base ────────────────────────────────────────────────────
/** What a dialog READ, spelled so its whole-list write can prove it is still the list (channel-filter's stamp
 *  shape): one sorted JSON line per fact — each grant's mode, `run`'s ask, every principal. Order is not a change. */
function exitStamp(access) {
  if (isUnknown(access)) return JSON.stringify(['unknown']);
  const lines = [];
  for (const [p, g] of [['u', access.use], ['r', access.run]]) {
    lines.push(JSON.stringify([p, 'mode', g.places && g.mode === 'only' && !g.who.length ? 'nobody' : g.mode]));   // (row B-5418: who has it through a team is no line of this list, so it is under nobody's form)
    if (p === 'r') lines.push(JSON.stringify([p, 'ask', g.ask ? 1 : 0]));
    for (const w of g.who) lines.push(JSON.stringify([p, GM.principalKey(w), ...(w.only === true ? ['only'] : [])]));   // the chain's cure (C): a «仅本组» flip is a change of the list (a row without it keeps its bytes)
    for (const w of g.except || []) lines.push(JSON.stringify([p, 'x', GM.principalKey(w)]));   // lane grants-unify: an exception is a fact of the list
  }
  if (access.hub && access.hub.mode && access.hub.mode !== 'default') lines.push(JSON.stringify(['h', 'mode', access.hub.mode])); // lane hub-act-ask
  return lines.sort().join('\n');
}
/** The whole-list write's verdict on its base: absent = the hub's own writer; null = a body that says none (patchVerdict asks what it would give); equal = ok; else list_changed
 *  naming the facts that differ (keys `use:<mode|principal>` / `run:…`). */
function exitBaseVerdict(access, base) {
  if (base === undefined || base === null) return { ok: true };
  const now = exitStamp(access);
  if (typeof base === 'string' && base === now) return { ok: true };
  const keysOf = (stamp) => new Set(String(stamp || '').split('\n').map((l) => {
    try { const v = JSON.parse(l); if (!Array.isArray(v)) return null; const g = v[0] === 'u' ? 'use' : v[0] === 'r' ? 'run' : v[0] === 'h' ? 'hub' : v[0]; return v.length === 3 ? `${g}:${v[1]}=${v[2]}` : `${g}:${v[1]}`; } catch { return null; }
  }).filter(Boolean));
  const was = keysOf(typeof base === 'string' ? base : ''), is = keysOf(now);
  return refuse('list_changed', {
    error: 'the lists changed since they were read — read them again and save again (nothing was written)',
    added: [...is].filter((k) => !was.has(k)), removed: [...was].filter((k) => !is.has(k)),
  });
}

/** WHAT WOULD `next` LET THROUGH THAT THE STANDING ACCESS REFUSES (row B-708a) → by name, [] = nothing: such a save only takes away. The two lists by the model's own verdict; a command that
 *  was asked about and would not be; the hub's own acts by their mode, where «default» is whatever this instance says, so it is judged as the least when it goes and as the most when it comes. */
function accessGives(cur, next) {
  const unread = isUnknown(cur), row = (a, g) => ({ door: 'exit', resource: `h-1:${g}`, to: [...(a[g].mode === 'everyone' ? [{ kind: 'everyone' }] : []), ...(a[g].mode === 'nobody' ? [] : a[g].who)], except: a[g].except || [] });
  const out = GRANTS.flatMap((g) => { const was = unread ? null : row(cur, g), to = row(next, g); return rowGives(was, { ...to, to: GM.onlyCarried(was, to.to).to || to.to }).map((who) => `${g} ${who}`); });   // «this group only» that a body is silent on stays: it is judged so
  if (!next.run.ask && next.run.mode !== 'nobody' && (unread || cur.run.ask)) out.push('run unasked');
  const was = unread ? 'default' : (cur.hub || { mode: 'default' }).mode, to = next.hub.mode;
  if (to !== was && to !== 'nobody' && was !== 'everyone') out.push(`hub ${to}`);
  return out;
}

// ── the write ───────────────────────────────────────────────────────────────
/**
 * A PATCH body over the current access → `{ok: true, access, changed: {use, run}}` | a refusal. Order: shape →
 * base → per grant: mode (bad_mode) → rows (bad_principal) → dedup → WHO_MAX (too_many) → `only` with no row
 * (empty_list) → `ask` a boolean (bad_grant) → the new record (`updatedAt` = now, `lastRun` kept). A `who` row is
 * `{kind: 'session'|'group', id}` — a live-picked `{kind:'session', session:'<webui id>'}` is resolved to its key
 * by the route BEFORE this (arriving here it is bad_principal). A grant absent from the body is kept.
 */
function patchVerdict(current, body, { now = Date.now(), by = 'user' } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return refuse('bad_grant', { error: 'send {use?: {mode, who?, except?}, run?: {mode, who?, except?, ask?}, hub?: {mode}, base?}' });
  const extra = Object.keys(body).filter((k) => !['use', 'run', 'hub', 'base'].includes(k));
  if (extra.length) return refuse('bad_grant', { error: extra.includes('on') ? 'exit access is two lists now — send use / run ({mode, who}), not {on}' : `unknown keys: ${extra.join(', ')} — send use / run / hub / base` });
  if (!('use' in body) && !('run' in body) && !('hub' in body)) return refuse('bad_grant', { error: 'send use, run and/or hub' });
  const cur = current || exitAccessOf(null);
  const bv = exitBaseVerdict(cur, body.base);
  if (!bv.ok) return bv;
  if (isUnknown(cur) && !('use' in body && 'run' in body)) return refuse('bad_grant', { error: 'the stored access is unreadable — send both use and run to replace it' });
  const next = {};
  const changed = { use: false, run: false };
  const removeExcept = { use: [], run: [] }, removePlaces = { use: [], run: [] };
  for (const grant of GRANTS) {
    const was = isUnknown(cur) ? null : cur[grant];
    if (!(grant in body)) { next[grant] = was; continue; }
    const g = body[grant];
    if (!g || typeof g !== 'object' || Array.isArray(g)) return refuse('bad_grant', { grant, error: `${grant} must be {mode, who?, except?${grant === 'run' ? ', ask?' : ''}}` });
    if (!MODES.includes(g.mode)) return refuse('bad_mode', { grant, error: `${grant}.mode is one of ${MODES.join(' | ')}` });
    let who = [], except = [];
    // lane held-except-doors: the exceptions this list's Save takes away, by principal key («X will no longer be excluded») —
    // the ONE writer refuses one left out unnamed (`except_unnamed`)
    if (g.removeExcept != null && (!Array.isArray(g.removeExcept) || g.removeExcept.length > WHO_MAX || g.removeExcept.some((k) => typeof k !== 'string' || k.length > 260))) return refuse('bad_principal', { grant, error: `${grant}.removeExcept must be a list of principal keys` });
    removeExcept[grant] = Array.isArray(g.removeExcept) ? g.removeExcept.slice() : [];
    if (g.mode === 'only' || g.mode === 'everyone') {
      if (g.who != null && !Array.isArray(g.who)) return refuse('bad_principal', { grant, error: `${grant}.who must be a list` });
      const seen = new Set();
      for (const row of g.who || []) {
        if (row && typeof row === 'object' && row.kind === 'everyone') return refuse('bad_principal', { grant, error: `${grant}: All agents is the mode "everyone", not a row of the list` });
        const p = whoPrincipal(row);
        if (!p || p.kind === 'everyone') return refuse('bad_principal', { grant, error: `${JSON.stringify(row).slice(0, 80)} is not a conversation or a Task Group` });
        if (seen.has(GM.principalKey(p))) continue;
        seen.add(GM.principalKey(p));
        who.push(p);
      }
      if (who.length > WHO_MAX) return refuse('too_many', { grant, error: `at most ${WHO_MAX} conversations and Task Groups per list` });
      if (!who.length && g.mode === 'only' && !(was && was.places)) return refuse('empty_list', { grant, error: `${grant}: "only these" with nobody picked — choose nobody instead` });
      // lane grants-unify — «除了»: members left OUT of the Task Groups (or of All agents) this list gives it to
      if (g.except != null && !Array.isArray(g.except)) return refuse('bad_principal', { grant, error: `${grant}.except must be a list` });
      const seenX = new Set();
      for (const row of g.except || []) {
        const p = row && typeof row === 'object' && row.kind === 'session' ? whoPrincipal(row) : GM.normExcept(row);
        if (!p || p.kind === 'everyone') return refuse('bad_principal', { grant, error: `${JSON.stringify(row).slice(0, 80)} cannot be left out — an exception names a conversation or a Task Group` });
        const k = GM.principalKey(p);
        if (seen.has(k)) return refuse('except_conflicts', { grant, error: `${grant}: ${k} is both picked and left out — a conversation with its own place in the list cannot also be an exception` });
        if (seenX.has(k)) continue;
        seenX.add(k); except.push(GM.bareOf(p));
      }
      if (except.length > WHO_MAX) return refuse('too_many', { grant, error: `at most ${WHO_MAX} exceptions per list` });
    } else if (g.except != null) {
      // lane held-except-doors: «Nobody» keeps the list's 除了 (a dialog never drops an exception it did not SHOW as removed —
      // they hold again when a Task Group / All agents is given back); the page sends them as it holds them
      if (!Array.isArray(g.except)) return refuse('bad_principal', { grant, error: `${grant}.except must be a list` });
      const seenX = new Set();
      for (const row of g.except) {
        const p = row && typeof row === 'object' && row.kind === 'session' ? whoPrincipal(row) : GM.normExcept(row);
        if (!p || p.kind === 'everyone') return refuse('bad_principal', { grant, error: `${JSON.stringify(row).slice(0, 80)} cannot be left out — an exception names a conversation or a Task Group` });
        const k = GM.principalKey(p);
        if (seenX.has(k)) continue;
        seenX.add(k); except.push(GM.bareOf(p));
      }
      if (except.length > WHO_MAX) return refuse('too_many', { grant, error: `at most ${WHO_MAX} exceptions per list` });
    }
    const out = { mode: g.mode, who, except, ...(was && was.places && g.mode !== 'nobody' ? { places: was.places } : {}) };   // row B-5418: whoever leads a team, and the shares in it, stay in a list that a Save is silent on; «nobody» is nobody, and names them
    if (was && was.places && g.mode === 'nobody') removePlaces[grant] = was.places.map(GM.principalKey);
    if (grant === 'run') {
      if (g.ask !== undefined && typeof g.ask !== 'boolean') return refuse('bad_grant', { grant, error: 'run.ask must be true or false' });
      out.ask = g.ask !== undefined ? g.ask : !!(was && was.ask);
    }
    next[grant] = out;
    changed[grant] = !was || JSON.stringify(was) !== JSON.stringify(out);
  }
  // lane hub-act-ask: the third list — {mode: nobody | everyone | ask | default}; absent from the body ⇒ kept
  let hub = isUnknown(cur) ? { mode: 'default' } : (cur.hub || { mode: 'default' });
  if ('hub' in body) {
    const g = body.hub;
    if (!g || typeof g !== 'object' || Array.isArray(g)) return refuse('bad_grant', { grant: 'hub', error: 'hub must be {mode}' });
    if (g.mode !== 'default' && !HUB_MODES.includes(g.mode)) return refuse('bad_mode', { grant: 'hub', error: `hub.mode is one of ${HUB_MODES.join(' | ')} | default` });
    changed.hub = hub.mode !== g.mode;
    hub = { mode: g.mode };
  }
  const access = { use: next.use, run: next.run, hub, updatedAt: Number(now) || Date.now(), updatedBy: by, lastRun: cur.lastRun || null };
  if (body.base === null) { const gives = accessGives(cur, access); if (gives.length) return refuse(BASE_NEEDED, { error: LS_WORDS[BASE_NEEDED], gives }); }
  return { ok: true, access, changed, removeExcept, removePlaces };
}
/** What the HOST RECORD keeps of an access now (lane grants-unify) — never a who-list: `ask`, the hub list (only when
 *  set), the stamp. hosts.js replaces `exit` with it, keeping only `lastRun` and the pre-unify `use` / `run` (unread). */
function storedExit(access) {
  return { ask: !!access.run.ask,
    ...(access.hub && HUB_MODES.includes(access.hub.mode) ? { hub: { mode: access.hub.mode } } : {}), // lane hub-act-ask: only when set
    updatedAt: access.updatedAt || 0, updatedBy: access.updatedBy || null };
}
/** THE TWO ROWS an access writes through the ONE writer (`grants.setMany`): `<hostId>:use`, `<hostId>:run` — `to` =
 *  everyone (when All is picked) + the rows picked beside it, `except` = the members left out; nobody ⇒ an empty row
 *  (the store removes it) — lane held-except-doors: nobody KEEPS its 除了 (an except-only row; they hold again when a Task
 *  Group / All agents is given back), and `removeExcept` ({use, run} — patchVerdict's) names each one the Save takes away. */
/**
 * A FORK'S EXCEPTION FOLLOWS ITS FORK (lane held-except-doors r2 — 主开发's acceptance, MINOR 1): an exception stored under a
 * pending fork's `webui:<id>` key (the route's spelling while the fork had no id of its own) whose fork NOW has its own
 * conversation id is RE-KEYED to it — a named rename through the ONE writer (the old key into `removeExcept`, the
 * conversation's own beside the kept ones), never a drop and never a refusal of the whole dialog. `keyOfSession(webuiId)` →
 * the session's conversation key NOW (its own id, or `webui:<id>` while it is still pending) | null (not running). PURE.
 * → the list's body `g` with `except` / `removeExcept` re-keyed (the same object when nothing moved).
 */
function rekeyForkExcept(g, keyOfSession) {
  if (!g || typeof g !== 'object' || !Array.isArray(g.except)) return g;
  const named = [];
  const except = g.except.map((row) => {
    const m = row && row.kind === 'conversation' && typeof row.key === 'string' ? /^webui:(.+)$/.exec(row.key) : null;
    const key = m ? keyOfSession(m[1]) : null;
    if (!key || String(key).startsWith('webui:')) return row;
    named.push(`conversation:${row.key}`);
    return { kind: 'conversation', key: String(key) };
  });
  return named.length ? { ...g, except, removeExcept: [...(Array.isArray(g.removeExcept) ? g.removeExcept : []), ...named] } : g;
}

function exitRows(access, hostId, removeExcept = null, removePlaces = null) {
  return GRANTS.map((grant) => {
    const g = access[grant];
    const r = rowOfGrant(g);
    return { door: 'exit', resource: `${hostId}:${grant}`, to: r.to, except: r.except, removeExcept: (removeExcept && removeExcept[grant]) || [], ...(removePlaces && removePlaces[grant] && removePlaces[grant].length ? { removePlaces: removePlaces[grant] } : {}) };
  });
}
/** The access as a page sees it (GET /api/hosts' `exit`, the dialog's GET): the lists with the CURRENT names when a
 *  roster is given (`GM.namesNow`), the ask, the hub, the last run. */
function exitView(access, { roster = null } = {}) {
  if (isUnknown(access)) return { mode: 'unknown', lastRun: access && access.lastRun ? access.lastRun : null };
  const g = (x) => ({ ...x, who: roster ? GM.namesNow(x.who, roster) : x.who, except: roster ? GM.namesNow(x.except || [], roster) : (x.except || []) });
  return { ...access, use: g(access.use), run: g(access.run) };
}

// ── "ask me each time" ──────────────────────────────────────────────────────
const ASK_STATES = Object.freeze(['pending', 'allowed', 'denied', 'expired']);
/** pending until answered; expired ⇔ unanswered and ≥ 60 s old. */
function askState({ askedAt, answeredAt, answer, now = Date.now() } = {}) {
  if (answeredAt) return answer === 'allow' ? 'allowed' : 'denied';
  return Number(now) - Number(askedAt) >= ASK_TTL_MS ? 'expired' : 'pending';
}
/** May this answer settle the ask? Only a person (`by: 'user'` — a cookie route), once, within 60 s. */
function answerVerdict(ask, { answer, by, now = Date.now() } = {}) {
  if (by !== 'user') return refuse('human_only', { error: 'only the user answers this — an agent cannot approve its own command' });
  if (!ask) return refuse('ask_expired', { error: 'that request is gone' });
  const st = askState({ ...ask, now });
  if (st === 'allowed' || st === 'denied') return refuse('ask_settled', { state: st, error: 'already answered' });
  if (st === 'expired') return refuse('ask_expired', { error: 'too late — it was refused after 60 s' });
  if (answer !== 'allow' && answer !== 'deny') return refuse('bad_grant', { error: 'answer is allow or deny' });
  return { ok: true, state: answer === 'allow' ? 'allowed' : 'denied' };
}

// ── the run ledger ──────────────────────────────────────────────────────────
/** The stored `lastRun` (the row's "last run"): the command's first 120 chars, control characters as spaces. */
function runRecord({ cmd, code = null, ms = 0, by = null, at = Date.now(), outcome = 'ran', timedOut = false, revokedDuringRun = false, spawnError = null, interpreter = null, agentVersion = null } = {}) {
  return normLastRun({ at, by, cmd, code, ms, outcome, timedOut, revokedDuringRun, spawnError, interpreter, agentVersion });
}

// ── the output (lane-exit-run-output, 2026-10-01) ────────────────────────────
/** The longest prefix of `s` within `n` UTF-8 bytes, never inside a code point (no Buffer: the bundle runs this too). */
function cutBytes(s, n) {
  const t = String(s == null ? '' : s);
  let bytes = 0, i = 0;
  for (const ch of t) {
    const cp = ch.codePointAt(0);
    const b = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    if (bytes + b > n) return { text: t.slice(0, i), cut: true };
    bytes += b; i += ch.length;
  }
  return { text: t, cut: false };
}
/**
 * THE STORED HEADS of a command's output: each stream cut to `bytes` (4 KiB) — the cut SAID, never silent —, the
 * secrets of any URL in it cut (browser-trace's rule: userinfo, a credential-named query / fragment), every SECRET
 * SHAPE redacted (src/secret-shapes.js: a PEM block, a secret-named `KEY=value`, a bearer, a known prefix — verify r1
 * F1: nine such shapes were stored verbatim), then THE belt
 * (peer-text: fold, frames inert per line). The ONE place the output is bounded and judged; the audit line, the card
 * and the history rows carry exactly this. → `{stdout, stderr, cut: {stdout, stderr}}`.
 */
function outputHeads({ stdout, stderr } = {}, { bytes = OUTPUT_HEAD_BYTES } = {}) {
  const one = (s) => {
    const pre = cutBytes(s, bytes * 2);                       // bound BEFORE the URL walk (a 1 MiB body is never regexed whole)
    // verify r2 F1: THE FOLD FIRST — the belt's fold (a NUL / control → a space, a format character out) ran AFTER the
    // secret rule, so what the rule judged was not what the reader saw: `cat /proc/<pid>/environ` (NUL-separated) hid
    // every variable but the first behind a byte the rule's boundary class does not know, and a zero-width character
    // inside a name (`SEC\u200bRET=`) split the name — the fold then revealed both whole. Folded ⇒ URL rule ⇒ shapes ⇒ cut
    const folded = PT.foldHidden(pre.text);
    const c = cutBytes(redactSecrets(withoutUrlSecrets(folded)).text, bytes);   // the URL rule, then the secret shapes (verify r1 F1), then the cut
    if (c.cut) c.text = withoutHalfMarker(c.text);                              // verify r3 F4: the cut never leaves half a marker
    const text = PT.toAgentText(c.text, { max: Math.max(1, c.text.length), kind: 'block' });
    return { text, cut: pre.cut || c.cut };
  };
  const o = one(stdout), e = one(stderr);
  return { stdout: o.text, stderr: e.text, cut: { stdout: o.cut, stderr: e.cut } };
}
/** What the card shows before "Show output": stderr when it has anything (the error is there), else stdout — the
 *  first `n` lines; `more` = lines beyond them, the other stream, or a cut. */
function outputPreview(heads, n = 3) {
  const h = heads && typeof heads === 'object' ? heads : {};
  const se = String(h.stderr || ''), so = String(h.stdout || '');
  const stream = se.trim() ? 'stderr' : so.trim() ? 'stdout' : null;
  if (!stream) return { stream: null, lines: [], more: false };
  const text = stream === 'stderr' ? se : so;
  const lines = text.replace(/\n+$/, '').split('\n');
  const cut = h.cut && typeof h.cut === 'object' ? h.cut : {};
  const other = stream === 'stderr' ? !!so.trim() : false;
  return { stream, lines: lines.slice(0, n), more: lines.length > n || other || !!cut.stdout || !!cut.stderr };
}
/** verify r1 F5b: a stored head is JUDGED ON THE WAY OUT — the fold, the secret rule, the belt again (all idempotent): a line
 *  on disk is never trusted because it is on disk (a hand-written frame in `stdout` was printed live by `vibespace-exit runs`). */
const judgeHead = (x) => {   // verify r2 F1: folded first, here too
  let t = redactSecrets(PT.foldHidden(String(x == null ? '' : x).slice(0, OUTPUT_HEAD_BYTES))).text;
  // verify r3 F4: a head that GREW under the rule (an older line stored before it: `token=a` → `token=«redacted»`, ten times
  // longer) is cut by the belt's rule (4 095 + …), never inside a marker
  if (t.length > OUTPUT_HEAD_BYTES) t = withoutHalfMarker(PT.cutText(t, OUTPUT_HEAD_BYTES).slice(0, -1)) + '…';
  return PT.toAgentText(t, { max: OUTPUT_HEAD_BYTES, kind: 'block' });
};
/** verify r3 F4: a cut never leaves HALF a marker — the byte cut fell inside `«redacted»` for ten of the pads before 4096 and the
 *  stored head ended `TOKEN=«redac` (no material, but a half marker reads as a value). A cut text ending in a proper prefix of the
 *  marker loses that prefix; the cut is said either way. */
function withoutHalfMarker(t) {
  const i = t.lastIndexOf('«');
  if (i < 0 || t.length - i >= REDACTED.length) return t;
  return REDACTED.startsWith(t.slice(i)) ? t.slice(0, i) : t;
}
/** lane win-run-hide-console: the device's spawn → exit time (`cmd-result.spawnMs`, beside the hub's own `ms`) — a
 *  non-negative number, bounded at an hour; anything else ⇒ null (an older daemon sends none). */
function spawnMsOf(x) { return typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.min(Math.round(x), 3600000) : null; }
/** The structured block the chat card carries beside its words (exit-proxy builds it, the renderer draws it). */
function cardOutput({ code = null, ms = 0, timedOut = false, truncated = false, spawnError = null, interpreter = null, heads = null, cmd = null, encoding = null } = {}) {
  const h = heads && typeof heads === 'object' ? heads : { stdout: '', stderr: '', cut: { stdout: false, stderr: false } };
  const enc = XS.knownEncoding(encoding);   // lane win-run-hide-console: the device's decoding, the closed set (the card's fold says a fallback)
  return {
    code: Number.isInteger(code) ? code : null, ms: Number(ms) || 0, timedOut: !!timedOut, truncated: !!truncated,
    spawnError: spawnErrorOf(spawnError), interpreter: knownInterpreter(interpreter),
    stdout: judgeHead(h.stdout), stderr: judgeHead(h.stderr),
    cut: { stdout: !!(h.cut && h.cut.stdout), stderr: !!(h.cut && h.cut.stderr) },
    // lane exit-see-whole (design 013 piece 1a): the WHOLE command the run sent (≤ CMD_MAX, its lines kept) — the card draws it
    // above the output, folded by `cmdFold`; the head line (`cardText`) keeps its 80 characters
    ...(typeof cmd === 'string' && cmd.trim() ? { cmd: cleanLines(cmd, CMD_MAX) } : {}),
    ...(enc ? { encoding: enc } : {}),
  };
}
/** lane exit-see-whole (design 013 piece 1a): THE FOLD of a shown command — folded past CMD_FOLD_LINES lines, or one line
 *  longer than CMD_FOLD_CHARS (it wraps past four lines on a phone); the expander names what it opens: the line count, or
 *  the length of a one-line command. → `{lines, chars, folded}`. */
const CMD_FOLD_LINES = 4, CMD_FOLD_CHARS = 240;
function cmdFold(cmd) {
  const c = String(cmd == null ? '' : cmd);
  const lines = c ? c.split('\n').length : 0;
  return { lines, chars: c.length, folded: lines > CMD_FOLD_LINES || c.length > CMD_FOLD_CHARS };
}
/**
 * ONE history row off an audit line (the owner's `GET /api/hosts/:id/exit-runs`, the agent's `vibespace-exit runs`):
 * a `run` line with a command — ran / timed_out / spawn_failed / refused — re-bounded AND re-judged (verify r1 F5b: a
 * hand-written line is still a line, and its heads pass the belt + the secret rule again on the way out). `agent: true` drops the conversation's name and key (the agent's rows are its own). null = not a run.
 */
function runRow(l, { agent = false } = {}) {
  if (!l || typeof l !== 'object' || typeof l.cmd !== 'string') return null;
  const xfer = TRANSFER_VERBS.includes(l.verb);   // lane exit-transfer: a pull / push line is a row of the same list
  if (l.verb !== 'run' && !xfer) return null;
  const sf = spawnErrorOf(l.spawnError);
  const refusal = typeof l.refusal === 'string' && l.refusal ? l.refusal.slice(0, 40) : null;
  const outcome = sf ? 'spawn_failed' : refusal && refusal !== 'spawn_failed' ? 'refused' : l.timedOut ? 'timed_out' : 'ran';
  const cut = l.cut && typeof l.cut === 'object' ? { stdout: !!l.cut.stdout, stderr: !!l.cut.stderr } : { stdout: false, stderr: false };
  return {
    id: typeof l.id === 'string' ? l.id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || null : null,   // verify r2 F7: the line's own key (an older line has none)
    at: Number(l.at) || 0, hostId: typeof l.hostId === 'string' ? l.hostId.slice(0, 120) : null, machine: cleanCmd(l.machine, 120),
    ...(agent ? {} : { name: cleanCmd(l.name, 120), sessionKey: typeof l.sessionKey === 'string' ? l.sessionKey.slice(0, 200) : null }),
    ...(typeof l.job === 'string' && l.job ? { job: l.job.replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 80), ...(typeof l.jobName === 'string' && l.jobName ? { jobName: cleanCmd(l.jobName, 40) } : {}) } : {}),   // B-36d1: a background job's row says whose job (its name read live by the manager, never journaled)
    cmd: agent ? cleanCmd(l.cmd, CMD_MAX) : cleanLines(l.cmd, CMD_MAX), outcome,   // lane exit-see-whole: the owner's list keeps the lines; an agent's `runs` one line
    ...(agent ? agentScriptOf(l.cmd) : {}),   // lane machine-card-fold: an agent's row of a PowerShell -EncodedCommand = its decoded script
    code: Number.isInteger(l.code) ? l.code : null, ms: Number(l.ms) || 0,
    timedOut: !!l.timedOut, truncated: !!l.truncated, asked: !!l.asked, revokedDuringRun: !!l['revoked-during-run'],
    refusal: outcome === 'refused' ? refusal : null, spawnError: sf,
    interpreter: knownInterpreter(l.interpreter),   // verify r1 F5a: the closed set, never a stored string as itself
    // lane win-run-hide-console: how the device decoded the output (the closed set) + its spawn → exit time — `runs` says a
    // fallback, and a run whose hub time and child time differ (a 28 s `echo`: the channel, not the child)
    ...(XS.knownEncoding(l.encoding) ? { encoding: XS.knownEncoding(l.encoding) } : {}), ...(spawnMsOf(l.spawnMs) != null ? { spawnMs: spawnMsOf(l.spawnMs) } : {}),
    stdout: judgeHead(l.stdout), stderr: judgeHead(l.stderr), cut,   // verify r1 F5b: judged at read, never trusted raw
    ...(xfer ? { verb: l.verb, transfer: transferOf(l) } : {}),
  };
}

// ── transfers (lane exit-transfer, design 013 B, 2026-10-03) ─────────────────
// The owner: 「agent有能力在远程机器上生成一个大文件并pull回本地吗？还是只能通过命令行一点一点读？」 — an agent copied files with
// many `run` calls (8 MiB base64 chunks) and the `use` proxy aimed at the machine's own loopback. `vibespace-exit pull` /
// `push` move ONE regular file through the device's own fs ops (never a shell), under the `run` grant (equal authority:
// `run` reads and writes any file the machine's user can), size-bounded, sha256-checked, one audit line + one card each.
// Not resumable: a failed transfer keeps nothing. These are the PURE parts: the bound, the path shapes, the verdict, the
// words, the row; src/exit-proxy.js does the I/O.
const TRANSFER_VERBS = Object.freeze(['pull', 'push']);
const TRANSFER_WINDOW_BYTES = 8 * 1024 * 1024;   // one read-range / one accounting step; memory on the hub ≤ one window
const TRANSFER_SETTING = 'exit.transferMaxBytes'; // the user's bound, in MB (the browser trace's precedent: a "Bytes" key in MB)
const TRANSFER_MAX_DEFAULT_MB = 1024;            // 1 GiB
const TRANSFER_MAX_MB = 1048576;                 // the row's ceiling (1 TiB)
const PATH_MAX_BYTES = 4096;
const PUSH_SINCE = '2.369.205';                  // the first agent with the `fs-write-stream` op (this release; 2.369.204's has none)
const PUSH_CAP = 'fs-write-stream';
/** The bound in BYTES from the setting's MB (absent / junk ⇒ 1 GiB; at least 1 MB; at most the row's ceiling). */
function transferMaxOf(mb) {
  const n = Number(mb);
  const m = mb === undefined || mb === null || mb === '' || !Number.isFinite(n) ? TRANSFER_MAX_DEFAULT_MB : Math.min(TRANSFER_MAX_MB, Math.max(1, Math.floor(n)));
  return m * 1024 * 1024;
}
/** A byte count in words (812.0 MiB). */
function fmtBytes(n) {
  const b = Math.max(0, Number(n) || 0);
  if (b < 1024) return `${b} bytes`;
  const u = ['KiB', 'MiB', 'GiB', 'TiB']; let v = b / 1024, i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(1)} ${u[i]}`;
}
const S_IFMT = 0o170000, S_IFREG = 0o100000;
/** A device's `stat` answer (or a local fs.Stats) → `{kind: 'file'|'dir'|'other'|'none', size, mtimeMs}`. A device
 *  (/dev/zero), a pipe or a socket is `other`: its size says nothing about what a read returns. */
function statFacts(st) {
  if (!st || typeof st !== 'object') return { kind: 'none', size: 0, mtimeMs: 0 };
  const mode = Number(st.mode) || 0;
  const isDir = typeof st.isDirectory === 'function' ? st.isDirectory() : !!st.isDir;
  const kind = isDir ? 'dir' : (mode & S_IFMT) === S_IFREG ? 'file' : 'other';
  return { kind, size: Math.max(0, Number(st.size) || 0), mtimeMs: Number(st.mtimeMs) || 0 };
}
const KIND_WHY = Object.freeze({ none: 'does not exist', dir: 'is a folder', other: 'is not a regular file (a device, a pipe or a socket)' });
/**
 * The SHAPE of a path a transfer names (before anything is asked or sent): a string, ≤ 4 KiB, no control or hidden
 * characters (src/hidden-chars.js — a path is shown to the user on the ask, the card and the list as itself), absolute.
 * `side: 'remote'` = the machine's spelling (POSIX `/…`, Windows `C:\…` / `C:/…` / `\\server\share\…`; `~` / `~/…` only
 * when its agent expands it — `tilde`); `side: 'local'` = this machine's (`/…`; the CLI resolves a relative word).
 * Never a folder spelling (a trailing separator). → `{ok: true}` | bad_path with the sentence.
 */
function transferPathVerdict(p, { side = 'remote', tilde = false } = {}) {
  const where = side === 'local' ? 'here' : 'on the machine';
  if (typeof p !== 'string' || !p.trim()) return refuse('bad_path', { error: side === 'local' ? 'name the local file by a path' : 'name the file on the machine by its absolute path (e.g. /home/me/out.bin or C:\\Users\\me\\out.bin)' });
  if (cmdBytes(p) > PATH_MAX_BYTES) return refuse('bad_path', { error: `the path ${where} is longer than ${PATH_MAX_BYTES} bytes` });
  const hidden = HC.hiddenCharsOf(p, { max: 64 });
  if (/[\u0000-\u001f\u007f]/.test(p) || hidden.length) return refuse('bad_path', { error: `the path ${where} carries control or invisible characters${hidden.length ? ` (${hidden.slice(0, 6).join(', ')})` : ''} — the user would not read what is copied; nothing was copied` });
  const tl = p === '~' || /^~[\\/]/.test(p);
  const abs = side === 'local' ? p[0] === '/' : (p[0] === '/' || /^[A-Za-z]:[\\/]/.test(p) || /^\\\\[^\\]/.test(p) || (tilde && tl));
  if (!abs) return refuse('bad_path', { error: side === 'remote' && tl ? `its agent does not expand ~ — spell the home folder out (${head(p, 60)})` : `"${head(p, 120)}" is not an absolute path ${where}` });
  if (/[\\/]$/.test(p) || tl && p.length <= 2) return refuse('bad_path', { error: `"${head(p, 120)}" names a folder — pull and push move one file` });
  return { ok: true };
}
/**
 * THE TRANSFER VERDICT (after the grant, before a byte moves): `remote` / `local` = statFacts of each end (`kind: 'none'`
 * when absent). pull: the remote must be a regular file within `max`; an existing local file is replaced only with
 * `overwrite`. push: the local must be a regular file within `max`; an existing remote file only with `overwrite`, never a
 * folder. → `{ok: true, size}` | too_big / not_a_file / exists (with `side`, `why`, `size`, `max`).
 */
function transferVerdict({ verb, max = transferMaxOf(), remote = null, local = null, overwrite = false } = {}) {
  if (!TRANSFER_VERBS.includes(verb)) throw new Error(`exit-reach: unknown transfer verb ${verb}`);
  const R0 = remote || { kind: 'none', size: 0 }, L0 = local || { kind: 'none', size: 0 };
  const [src, srcSide, dst, dstSide] = verb === 'pull' ? [R0, 'remote', L0, 'local'] : [L0, 'local', R0, 'remote'];
  if (src.kind !== 'file') return refuse('not_a_file', { side: srcSide, why: KIND_WHY[src.kind] || KIND_WHY.other });
  if (src.size > max) return refuse('too_big', { size: src.size, max });
  if (dst.kind === 'dir' || dst.kind === 'other') return refuse('not_a_file', { side: dstSide, why: KIND_WHY[dst.kind] });
  if (dst.kind === 'file' && !overwrite) return refuse('exists', { side: dstSide });
  return { ok: true, size: src.size };
}
/** The line a transfer is shown and stored as (the ask's detail, the audit's `cmd`, the list's command). */
function transferLine({ verb, remote = '', local = '' } = {}) {
  return verb === 'push' ? `push ${local} → ${remote}` : `pull ${remote} → ${local}`;
}
const isSha = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
/** A stored transfer line's facts, re-bounded (a hand-written line is still a line). */
function transferOf(l) {
  const bytes = Number(l && l.bytes);
  return { verb: TRANSFER_VERBS.includes(l && l.verb) ? l.verb : null, remote: cleanCmd(l && l.path, CMD_MAX), local: cleanCmd(l && l.localPath, CMD_MAX),
    bytes: Number.isFinite(bytes) && bytes >= 0 ? Math.floor(bytes) : null, sha256: isSha(l && l.sha256) ? l.sha256 : null,
    verified: l && (l.verified === 'sha256' || l.verified === 'size') ? l.verified : null };
}
/** The verification in words: a sha256 compared on both ends, or only the size (an agent from before the hash flag). */
const verifiedText = (verified, sha) => verified === 'sha256' && isSha(sha) ? `sha256 ${sha.slice(0, 12)}… verified` : verified === 'size' ? 'size verified (its agent predates sha256)' : 'unverified';
/** The CLI's line for a transfer that landed (stdout: what landed where, the size, the verification, the time). */
function transferCliLine(rec, { machine = '' } = {}) {
  const r = rec || {};
  const what = r.verb === 'push' ? `pushed ${cleanCmd(r.local, CMD_MAX)} to "${cleanCmd(machine, 120)}" → ${cleanCmd(r.remote, CMD_MAX)}` : `pulled ${cleanCmd(r.remote, CMD_MAX)} from "${cleanCmd(machine, 120)}" → ${cleanCmd(r.local, CMD_MAX)}`;
  const v = r.verified === 'sha256' && isSha(r.sha256) ? `sha256 ${r.sha256} verified` : 'size verified (the machine\'s agent predates sha256)';
  return `${what} — ${fmtBytes(r.bytes)} (${Math.max(0, Number(r.bytes) || 0)} bytes) · ${v} · ${secs(r.ms)}`;
}
/** The chat card's words for one transfer attempt (display-only, never billed, never in the transcript). */
function transferCardText(rec, { machine = '' } = {}) {
  const r = rec || {};
  const verb = r.verb === 'push' ? 'push' : 'pull';
  const rem = head(r.remote), loc = head(r.local);
  if (r.outcome === 'done') return verb === 'pull'
    ? `pulled \`${rem}\` from ${machine} → \`${loc}\` — ${fmtBytes(r.bytes)} · ${verifiedText(r.verified, r.sha256)} · ${secs(r.ms)}`
    : `pushed \`${loc}\` to ${machine} → \`${rem}\` — ${fmtBytes(r.bytes)} · ${verifiedText(r.verified, r.sha256)} · ${secs(r.ms)}`;
  const what = verb === 'pull' ? `did not pull \`${rem}\` from ${machine}` : `did not push \`${loc}\` to ${machine}`;
  const why = {
    denied: 'you denied it', changed: 'the request changed after it was shown', expired: 'no answer in 60 s',
    unfiled: 'its approval could not be put in For you', offline: `${machine} is offline`,
    too_big: `${fmtBytes(r.size)} is over the ${fmtBytes(r.max)} a transfer may move`,
    not_a_file: `${r.side === 'local' ? 'the local' : 'the'} file ${r.why || 'is not a regular file'}`,
    exists: `${r.side === 'local' ? 'the local file' : 'the file there'} already exists (nothing replaced)`,
    hash_mismatch: 'the bytes did not match (sha256) — nothing was kept',
    transfer_failed: `it stopped${r.error ? ` (${String(r.error).slice(0, 120)})` : ''} — nothing was kept`,
    agent_outdated: `its agent cannot receive files (${PUSH_SINCE} or later can)`,
    local_path_refused: 'the local path is outside the project, the temp folder and ~/Downloads',
    local_changed: 'the local folder changed after it was judged — nothing was kept',
    target_busy: 'another pull is writing that local file right now (nothing replaced)',
    bad_path: String(r.error || 'the path is not one a transfer takes').slice(0, 160),
  }[r.outcome] || 'this conversation may not run commands there';
  return `${what} — ${why}`;
}

// ── machines ────────────────────────────────────────────────────────────────
/**
 * A machine ref (id / exact name / an exact FORMER name — refused `renamed` — / unique name-or-id substring; case-insensitive) over `hosts` (the list the
 * caller hands in — every machine for a named ref, so a refusal can name the GRANT; the machines open to the
 * caller for a bare one). → `{ok: true, host}` | `{ok: false, code: 'no_machine'|'ambiguous'|'no_exits'|'renamed', error}`.
 */
function resolveMachine(ref, hosts) {
  const all = (Array.isArray(hosts) ? hosts : []).filter((h) => h && h.id);
  const nameOf = (h) => h.name || h.id;
  if (ref == null || ref === '') {
    if (all.length === 1) return { ok: true, host: all[0] };
    if (!all.length) return refuse('no_exits', { error: `no machine is open to this conversation as an exit — ${WAY_OUT}` });
    return refuse('ambiguous', { error: `more than one exit machine — name one: ${all.map(nameOf).join(', ')}` });
  }
  const r = String(ref).toLowerCase();
  const byId = all.find((h) => h.id === ref);
  if (byId) return { ok: true, host: byId };
  // the machine rename's second follow (主开发 r11573 H5): a CURRENT name is matched as a person reads it (src/machine-name.js nameKeyOf:
  // folded, without case) — two machines whose names a person cannot tell apart are refused «ambiguous» naming both, never the first listed
  const named = all.filter((h) => MN.nameKeyOf(nameOf(h)) === MN.nameKeyOf(ref));
  if (named.length === 1) return { ok: true, host: named[0] };
  if (named.length > 1) return refuse('ambiguous', { error: `"${String(ref).slice(0, 60)}" names ${named.length} machines a person cannot tell apart — name one by its id: ${named.map((h) => `${nameOf(h)} (${h.id})`).join(', ')}` });
  // the machine rename (主开发 r11346 U2; its follow G1, r11541): an exact FORMER name is refused BY NAME with the new one BEFORE the
  // part match — an old name that is a part of another machine's name never reaches that other machine (a machine that TAKES the
  // old name later holds it as its current name: the exact match above wins, and its former holder dropped it at that rename)
  const held = formerHoldersOf(ref, all), was = held.length === 1 ? held[0] : null;
  if (was) return refuse('renamed', { error: `"${String(ref).slice(0, 60)}" was renamed to "${nameOf(was)}" — name it "${nameOf(was)}" (or its id ${was.id})`, renamedTo: nameOf(was), hostId: was.id });
  if (held.length > 1) return refuse('ambiguous', { error: `"${String(ref).slice(0, 60)}" is a former name of ${held.length} machines — name one: ${held.map(nameOf).join(', ')}` });
  const subs = all.filter((h) => nameOf(h).toLowerCase().includes(r) || String(h.id).toLowerCase().includes(r));
  if (subs.length === 1) return { ok: true, host: subs[0] };
  if (subs.length > 1) return refuse('ambiguous', { error: `"${String(ref).slice(0, 60)}" matches ${subs.length} machines — be more specific: ${subs.map(nameOf).join(', ')}` });
  return refuse('no_machine', { error: `no machine matches "${String(ref).slice(0, 60)}"` });
}
/** the machine rename (U2): EVERY machine whose former names hold `ref` exactly (case-insensitive) */
function formerHoldersOf(ref, hosts) {
  const r = MN.nameKeyOf(ref);   // (the second follow: folded, as a current name is)
  if (!r) return [];
  return (Array.isArray(hosts) ? hosts : []).filter((h) => h && h.id && Array.isArray(h.renamedFrom) && h.renamedFrom.some((f) => f && MN.nameKeyOf(f.name) === r));
}
/** the machine rename (U2): the ONE machine whose former names hold `ref` (case-insensitive), or null — several ⇒ null */
function renamedFrom(ref, hosts) { const hit = formerHoldersOf(ref, hosts); return hit.length === 1 ? hit[0] : null; }

// ── words ───────────────────────────────────────────────────────────────────
const q = (s) => `"${String(s == null ? '' : s).slice(0, 60)}"`;
const head = (cmd, n = 80) => { const c = cleanCmd(cmd, 100000).replace(/`/g, "'"); return c.length > n ? c.slice(0, n - 1) + '…' : c; };
/**
 * THE agent-facing sentence of a refusal. Carries the MACHINE name and (for an ask) the caller's own command —
 * never another conversation's name, a Task Group title or a key (the words census poisons all three) — save the lineage words a
 * door hands in `lineage` (the chain's cure (B): a parent group's name through the store's belt door, tasks.lineageNameOf).
 * `has` = the other grant this caller DOES hold (`{use}` / `{run}`) — the sentence offers it.
 */
/**
 * B-36d1: THE WORDS OF A REFUSAL, for a conversation or for one of its background jobs (`job: true`, `owner` = its conversation's
 * name). A job's grant refusal names its conversation as the one judged — a job may use exactly what its conversation may, and
 * the way out is the conversation's grant (never another conversation, a group's title or a key: the word rule below).
 */
function refusalText(code, o = {}) {
  const x = o && typeof o === 'object' ? o : {};
  if (!x.job || JOB_REFUSALS.includes(code)) return refusalWords(code, x);
  if (code === 'conversation_gone') return x.grant === 'use' ? `the job that asked to borrow the network of ${q(x.machine || '')}, or its conversation, has ended — nothing was lent` : `the job that asked to run \`${head(x.cmd || '')}\` on ${q(x.machine || '')}, or its conversation, has ended — nothing ran`;
  const t = refusalWords(code, x).replace(/\bthis conversation\b/, x.owner ? `this job's conversation ${q(x.owner)}` : "this job's conversation");
  return code === 'not_granted' || code === 'excepted' || code === 'remote_session' ? `${t} (a background job may use exactly what its conversation may)` : t;
}
function refusalWords(code, { machine = '', grant = 'run', has = {}, cmd = '', error = '', where = '', same = false, lineage = '', hidden = null, encoded = null, spawnError = null, interpreter = null, platform = null, agentVersion = null, verb = 'run', path: tp = '', side = 'remote', why = '', size = 0, max = 0, owner = '' } = {}) {
  const LW = lineage ? `; ${lineage}` : '';   // the chain's cure (B): the lineage words a door hands (GM.lineageWords)
  const M = q(machine);
  const at = side === 'local' ? 'here' : `on ${M}`;
  switch (code) {
    // lane exit-transfer: the refusals of pull / push, by name — what, where, that nothing was copied, the way on
    case 'too_big': return `${q(tp)} is ${fmtBytes(size)} — more than the ${fmtBytes(max)} one transfer may move (the user sets it: Settings → Integration → "Largest file an agent may pull or push"); nothing was copied`;
    case 'not_a_file': return `${q(tp)} ${at} ${why || KIND_WHY.other} — pull and push move one regular file (archive a folder first with vibespace-exit run); nothing was copied`;
    case 'exists': return `${q(tp)} already exists ${at} — nothing was copied; add --overwrite to replace it`;
    case 'hash_mismatch': return `the bytes of ${q(tp)} that arrived do not match what was sent (sha256) — nothing was kept; run it again`;
    case 'target_busy': return `${q(tp)} here is being written by another pull right now — nothing was copied; wait until that one ends, or pull to another local path`;
    case 'transfer_failed': return `the ${verb === 'push' ? 'push of' : 'pull of'} ${q(tp)} ${verb === 'push' ? 'to' : 'from'} ${M} stopped — ${String(error || 'the link failed').slice(0, 200)}; nothing was kept, run it again`;
    case 'local_path_refused': case 'bad_path': return String(error || code).slice(0, 400);
    case 'op_not_allowed': return String(error || `${M}'s own allow list leaves this off — re-run its pairing command there with the flag ticked`).slice(0, 400); // lane device-allow-flags
    // lane device-upgrade-stuck: a Windows agent without run-shell CANNOT run a line (no `sh` there; it cannot pick cmd.exe)
    // — refused BEFORE anything is sent, by name: the machine, its agent, the first agent that can, the one step
    case 'device_agent_outdated':
      if (verb === 'push') return `did not push to ${M} — its device agent (${agentVersionOf(agentVersion) || 'an older version'}) cannot receive files; agents from ${PUSH_SINCE} on can (pull works with every agent). Nothing was copied. Ask the user to ${reinstallStep(machine)} — its automatic update did not take.`;
      return `did not run \`${head(cmd)}\` on ${M} — its device agent (${agentVersionOf(agentVersion) || 'an older version'}) cannot run commands on Windows; agents from ${XS.RUN_SHELL_SINCE} on can. Nothing ran. Ask the user to ${reinstallStep(machine)} — its automatic update did not take.`;
    // lane-exit-run-output: the child NEVER STARTED (the owner's Windows box had no `sh`) — why, that nothing ran, what
    // the machine runs commands under, and that an `sh` failure on a Windows machine means its agent is older than this
    // VibeSpace (an older daemon only knows the argv form the hub ran as `sh -lc`)
    case 'spawn_failed': {
      const sf = spawnErrorOf(spawnError);
      const interp = String(interpreter || XS.POSIX_SHELL);
      const label = platformLabel(platform);
      const own = platform ? XS.interpreterOf(platform) : null;
      return `could not start \`${head(cmd)}\` on ${M} — ${XS.spawnFailureText(sf, { interpreter: interp })}${sf && sf.code !== 'ESHELLLINE' ? ` (${sf.code})` : ''}; nothing ran.`
        + (label && own ? ` ${M} runs ${label}: commands there run under ${own}` : '')
        + (own && interp !== own ? ` — its agent is older than this VibeSpace (it ran \`${interp}\`): ask the user to update it (Remote tab → the machine row → Test connection)` : '');
    }
    case 'not_granted':
      if (grant === 'run') return has && has.use
        ? `machine ${M} is not open to this conversation for running commands — ${WAY_OUT}; you may still borrow its network (vibespace-exit use ${String(machine).slice(0, 60)})` + LW
        : `machine ${M} is not open to this conversation — ${WAY_OUT}` + LW;
      return `this conversation may not borrow ${M}'s network — ${WAY_OUT}${has && has.run ? '; you may run commands on it (vibespace-exit run)' : ''}` + LW;
    case 'groups_unreadable': return `whether ${machine ? M : 'a machine'} is open to you through a Task Group could not be judged — ${lineage || GROUPS_UNREAD_WORDS}; run the same command again once${lineage === GM.READING_WORDS ? ', and if it repeats, tell the user' : ''}`;
    // lane grants-unify: the user LEFT THIS CONVERSATION OUT of the list (an exception on a Task Group's / everyone's grant)
    case 'excepted': if (lineage.includes(GM.COPY_WORDS.leftOut)) return `this conversation may not ${grant === 'run' ? 'run commands on' : 'borrow the network of'} ${M}` + LW;   // row B-f7b2: the exception is its source's; to lift it would open the machine to that one
      return `the user left this conversation out of who may ${grant === 'run' ? 'run commands on' : 'borrow the network of'} ${M} (an exception under "Who can use it" on the machine row, Remote tab) — ask the user to lift the exception or to add this conversation itself` + LW;
    case 'unknown_shape': return `${M}'s exit access could not be read — nothing is allowed until the user saves it again under "Who can use it" on the machine row (Remote tab)`;
    case 'fork_pending': return 'this conversation is a fork that has not announced its own id yet — run the same command again in a moment';
    case 'ask_pending': return `your previous command on ${M} still waits for the user — wait for it, then try again`;
    case 'ask_denied': return `the user did not allow \`${head(cmd)}\` on ${M}`;
    // verify-r6 W1: the user pressed Allow on a request whose shown command had changed under it — nothing ran
    case 'ask_changed': return `the request to run \`${head(cmd)}\` on ${M} changed after the user saw it — nothing ran; ask again`;
    case 'ask_expired': return `the user did not answer within 60 s — \`${head(cmd)}\` on ${M} was not run; ask them, then run it again`;
    // verify-r2 ask-a: the conversation that asked is gone (killed / ended / its call given up) — an Allow for it runs nothing
    case 'conversation_gone': return grant === 'use' ? `the conversation that asked to borrow the network of ${M} has ended — nothing was lent` : `the conversation that asked to run \`${head(cmd)}\` on ${M} has ended — nothing ran`;
    // the For-you store refused the item (the conversation already has its 20 open items) — never a silent 60 s wait
    case 'ask_unfiled': return `\`${head(cmd)}\` on ${M} needs the user's approval, but it could not be put in front of them (For you refused it: ${String(error || '').slice(0, 120)}) — nothing ran; ask the user in the chat, or resolve your open For-you items first`;
    // verify-r4 F2: a borrowed network is a port on the VibeSpace machine's OWN loopback (socks5h://…@127.0.0.1:<port>) —
    // a conversation running on another machine would be handed an address that names ITS loopback (nothing there, or
    // somebody else's service receiving the credentials). `where` = the machine the conversation runs on (a machine
    // name, never a conversation's)
    case 'remote_session': return same
      ? `this conversation already runs on ${M} — its commands already use ${M}'s network; run them directly (a borrowed network is a port on the VibeSpace machine only)`
      : `this conversation runs on ${where ? q(where) : 'another machine'}, not on the VibeSpace machine — a borrowed network is a port on the VibeSpace machine only, unreachable from there; ${has && has.run ? `run the command ON ${M} instead (vibespace-exit run ${String(machine).slice(0, 60)} -- <command>)` : `the user can open "Run commands on it" on ${M} for this conversation under "Who can use it" (Remote tab)`}`;
    case 'offline': return `${M} is offline — its daemon is not dialed in`;
    // B-36d1: a job may use a machine's exit as its conversation may (vibespace-exit) — this is said where a job's token is still
    // refused: the remote file audit (a conversation's own read)
    case 'session_token_required': return "this needs a conversation's own session token — a Background Work job uses a machine only through vibespace-exit, as its conversation may";
    // B-36d1 (主开发 r5861 (3)–(5)): a BACKGROUND JOB's own refusals — each says what a person does
    case 'job_not_running': return "this background job is not running — only a running job may use a machine's exit (as its conversation may)";
    case 'job_no_owner': return "this background job belongs to no conversation — a job uses a machine's exit only through its conversation's grant; the user creates it from a conversation the machine is open to (Who can use it, on the machine's row in the Remote tab)";
    case 'owner_not_running': return `this job's conversation${owner ? ' ' + q(owner) : ''} is not running (it ended or was archived, or came back from a VibeSpace restart as history only, or its window went on with a new conversation: a /clear, for one) — a job uses a machine's exit only while its conversation runs; the user resumes that conversation (out of the archive, if it was archived), and the job's next call is judged again`;
    case 'job_elsewhere': return `a background job uses a machine's exit only when it runs on the VibeSpace machine — this job is tied to ${where ? q(where) : 'another machine'}; nothing was sent — its conversation runs the command itself (vibespace-exit run)`;
    case 'ask_needs_person': return `commands on ${M} ask the user each time, and a background job cannot wait for an answer — nothing ran; the user can let this job's conversation run commands there without asking (${M}'s row → Who can use it → "Ask me each time" off), or the conversation runs it itself`;
    // lane machine-card-fold: an -EncodedCommand whose script cannot be SHOWN (not base64 / not UTF-16LE / over 64 KiB) never runs unread
    case 'bad_command': if (encoded && encoded.ok === false) return `cmd's ${encoded.error} — the user could not read the script that would run; pass the script as UTF-16LE base64, or run it plainly`;
      return hidden && hidden.length
      ? `${encoded ? 'the decoded -EncodedCommand script' : 'cmd'} carries characters that change the order it is displayed in or are not displayed at all (${hidden.slice(0, 6).join(', ')} — Unicode direction controls or invisible characters): the user would not read what runs; remove them`
      : `cmd (a shell command string, ≤ ${CMD_MAX} bytes) is required`;
    case 'run_failed': return `the link to ${M} failed while the command ran — it may or may not have run (${String(error || '').slice(0, 120)})`;
    case 'no_machine': case 'ambiguous': case 'no_exits': case 'renamed': return String(error || '').slice(0, 300) || code;
    default: return String(error || code).slice(0, 300);
  }
}
const secs = (ms) => `${(Math.max(0, Number(ms) || 0) / 1000).toFixed(1)} s`;
/** The chat card's words for one attempt (display-only, never billed, never in the transcript). */
function cardText(rec, { machine = '' } = {}) {
  const r = rec || {};
  const c = head(EC.commandHeadOf(r.cmd));   // lane machine-card-fold: "PowerShell: <the script's first line>" for an -EncodedCommand line
  const tail = r.revokedDuringRun ? ' (access was removed while it ran)' : '';
  if (r.outcome === 'ran' && r.timedOut) return `ran \`${c}\` on ${machine} — timed out after ${EXIT_RUN_TIMEOUT_MS / 1000} s${tail}`;
  if (r.outcome === 'ran') return `ran \`${c}\` on ${machine} — exit ${r.code == null ? '?' : r.code} · ${secs(r.ms)}${tail}`;
  if (r.outcome === 'denied') return `did not run \`${c}\` on ${machine} — you denied it`;
  if (r.outcome === 'changed') return `did not run \`${c}\` on ${machine} — the request changed after it was shown`; // verify-r6 W1
  if (r.outcome === 'expired') return `did not run \`${c}\` on ${machine} — no answer in 60 s`;
  if (r.outcome === 'unfiled') return `did not run \`${c}\` on ${machine} — its approval could not be put in For you`;
  if (r.outcome === 'offline') return `did not run \`${c}\` on ${machine} — ${machine} is offline`;
  if (r.outcome === 'run_failed') return `could not finish \`${c}\` on ${machine} — the link was lost while it ran`;
  if (r.outcome === 'quoting') return `did not run \`${c}\` on ${machine} — allowed, then refused: ${machine} runs commands with cmd.exe, which cannot take these words as they were sent (nothing ran)`; // B-f169
  // lane-exit-run-output: the child never started — the card says WHY (the owner read "exit 1 · 0.0 s" four times)
  if (r.outcome === 'spawn_failed') return `could not start \`${c}\` on ${machine} — ${XS.spawnFailureText(spawnErrorOf(r.spawnError), { interpreter: r.interpreter || XS.POSIX_SHELL })}`;
  // lane device-upgrade-stuck: refused before it was sent — never "exit 1"
  if (r.outcome === 'agent_outdated') return `did not run \`${c}\` on ${machine} — its agent${agentVersionOf(r.agentVersion) ? ' ' + r.agentVersion : ''} cannot run commands on Windows (${XS.RUN_SHELL_SINCE} or later can): ${reinstallStep(machine)}`;
  return `did not run \`${c}\` on ${machine} — this conversation may not run commands there`;
}
/** The CLI's stderr line for a terminal-mode session (no chat card). */
function cliLine(rec, { machine = '' } = {}) {
  const r = rec || {};
  if (r.outcome === 'ran') return `# ran on ${machine} — ${r.timedOut ? `timed out after ${EXIT_RUN_TIMEOUT_MS / 1000} s` : `exit ${r.code == null ? '?' : r.code}`}, ${secs(r.ms)}${r.truncated ? ' — OUTPUT CUT (the machine keeps 1 MiB of stdout / 64 KiB of stderr; the tail is missing)' : ''} (recorded)`;
  if (r.outcome === 'spawn_failed') return `# could not start on ${machine} — ${XS.spawnFailureText(spawnErrorOf(r.spawnError), { interpreter: r.interpreter || XS.POSIX_SHELL })} (recorded)`;
  return `# did not run on ${machine} (recorded)`;
}
/** The row's numbers (the words are the client's, §11.3). `team` (row B-5418): somebody has it through a team, beside whoever is counted. */
function summaryOf(access) {
  if (isUnknown(access)) return { unknown: true, use: { mode: 'unknown', n: 0, x: 0 }, run: { mode: 'unknown', n: 0, x: 0, ask: false } };
  const x = (g) => (g.mode === 'nobody' ? 0 : (g.except || []).length);   // lane grants-unify: how many are left out
  const team = (g) => (g.mode === 'only' && g.places ? { team: true } : {});
  return { use: { mode: access.use.mode, n: access.use.who.length, x: x(access.use), ...team(access.use) }, run: { mode: access.run.mode, n: access.run.who.length, x: x(access.run), ask: !!access.run.ask, ...team(access.run) } };
}
/** Is anybody granted anything (the row's accent)? B-cb72: the row door's accent, read through the SAME reader as the row's
 *  words — a list that cannot be read (`unknown`, a mode this build does not know) never wears it. PURE. */
function grantedOf(view) {
  const s = summaryOf(accessOfView(view));
  const open = (g) => !!g && g.mode !== 'nobody' && g.mode !== 'unknown';
  return !s.unknown && (open(s.use) || open(s.run));
}

// ── the migration (2026-09-exit-access-lists) ───────────────────────────────
/** ONE record: `exit` present ⇒ kept; `allowExit === true` ⇒ everyone / everyone (behaviour unchanged — every
 *  agent could use and run before); else nobody / nobody. → `{kind: 'kept'|'converted'|'defaulted', exit}` —
 *  the caller archives `allowExit` first, then strips it. */
function migrateExitAccess(h, { now = Date.now() } = {}) {
  if (h && h.exit !== undefined) return { kind: 'kept', exit: h.exit };
  const on = !!(h && h.allowExit === true);
  const mode = on ? 'everyone' : 'nobody';
  return { kind: on ? 'converted' : 'defaulted', exit: { use: { mode }, run: { mode, ask: false }, updatedAt: Number(now) || Date.now(), updatedBy: 'migration' } };
}

/** row B-1c15: WHY A BROWSER PROFILE THAT GOES OUT BY A PAIRED COMPUTER DOES NOT GO OUT, a closed list, and the sentence of each: its browser is never sent out another way, so its pages, its row and the agent that drives it read why */
const PROFILE_EXIT_WHY = Object.freeze(['exit_asleep', 'exit_taken', 'exit_unpaired', 'exit_old_agent', 'exit_unsure', 'exit_failed', 'exit_not_open', 'exit_opening', 'exit_unread']);
function profileExitText(code, { machine = '' } = {}) {
  const M = machine ? q(machine) : 'its computer';
  switch (code) {
    case 'exit_asleep': return `${M} is not connected — this browser profile goes out only by it, so nothing loads until it is back`;
    case 'exit_taken': return `${M} no longer lends its network to whoever drives this browser — the user can open it again under "Who can use it" on ${M} (Remote tab)`;
    case 'exit_unpaired': return 'the computer this browser profile goes out by is no longer paired — the user chooses another exit for the profile';
    case 'exit_old_agent': return `the VibeSpace agent on ${M} cannot keep its network to what was chosen here — the user updates it first (Remote tab)`;
    case 'exit_unsure': return `${M} could not say which network addresses are its own, so it does not lend its network to a browser`;
    case 'exit_failed': return `the connection through ${M} could not be opened — start the browser again in a moment`;
    case 'exit_opening': return `the way out through ${M} is being opened just now — load the page again in a moment`;
    case 'exit_unread': return `this server cannot read its list of paired computers just now, so whether ${M} lends its network is not known — nothing was taken away; run the command again in a moment`;
    default: return `this browser profile's exit by ${M} is not open — start the browser again`;
  }
}

module.exports = { renamedFrom, formerHoldersOf,
  PROFILE_EXIT_WHY, profileExitText,   // row B-1c15
  agentVersionOf, reinstallStep,
  GRANTS, MODES, HUB_MODES, WHO_MAX, REFUSALS, EXIT_RUN_TIMEOUT_MS, ASK_TTL_MS, CMD_MAX, LAST_RUN_CMD_MAX, ASK_STATES, WAY_OUT,
  OUTPUT_HEAD_BYTES, RUNS_DEFAULT, RUNS_MAX, RUN_SHELL_CAP, CMD_FOLD_LINES, CMD_FOLD_CHARS,
  sessionKeyOf, callerKeys, principalsNow, lineageOfVerdict, GROUPS_UNREAD_WORDS, cmdBytes, hiddenOrderOf, askDetailOf,
  encodedCommandOf, commandHeadOf,   // lane machine-card-fold
  JOB_REFUSALS, jobCallerVerdict,   // B-36d1
  exitAccessOf, switchesOf, accessOfView, exitVerdict, agentView, exitStamp, exitBaseVerdict, patchVerdict, storedExit, exitRows, exitView, whoPrincipal, rekeyForkExcept,
  askState, answerVerdict, runRecord, resolveMachine, refusalText, cardText, cliLine, summaryOf, grantedOf, migrateExitAccess,
  spawnErrorOf, spawnMsOf, outputHeads, outputPreview, cardOutput, cmdFold, cleanLines, runRow, platformLabel, interpreterOf, knownInterpreter, spawnFailureText,
  TRANSFER_VERBS, TRANSFER_WINDOW_BYTES, TRANSFER_SETTING, TRANSFER_MAX_DEFAULT_MB, TRANSFER_MAX_MB, PATH_MAX_BYTES, PUSH_SINCE, PUSH_CAP,
  transferMaxOf, fmtBytes, statFacts, transferPathVerdict, transferVerdict, transferLine, transferCardText, transferCliLine, verifiedText,
};
