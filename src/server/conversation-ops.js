'use strict';
/**
 * THE CONVERSATION VERBS AS SERVER-SIDE SEAMS (lane automation-verbs, design q-046 §2 「动词实现」 / §4 L2) — ORCH.
 * The owner's directive (2026-10-19 22:1xZ): VibeSpace's own API for what the coordinator does — open a worker
 * conversation, name it, bind it to a Task Group, end it, invite it to a group — so a granted automation key (L1,
 * src/server/automation-engine.js) reaches the SAME code the owner's own window does. Every caller goes through here:
 *   · the owner's ws frames (src/ws-handler.js `create` / `rename-session` / `kill`) — byte-identical behaviour: a ws
 *     caller hands its socket and the very handler / body runs as before;
 *   · the routes — server.js POST /api/tasks/:id/bind, src/agent-routes.js group-admin bind and POST
 *     /api/agent/msg/group `invite`;
 *   · L1's automation engine (the second half of this lane) — no socket: the verdicts below run first.
 *
 *   openConversation(spec, by, {ws, attachedSessions})
 *       with a ws: ws-create's handler, untouched. Without one (an AUTOMATION — the only caller with no window): the spec
 *       is judged (PURE src/conversation-spec.js, closed fields), the spend guard is asked FIRST (reason
 *       `automation-open`, the KEY its identity — design §1 summary 7; a refusal answers `spend_refused` naming the
 *       bucket and nothing spawns), then the same handler runs against a HEADLESS sink socket that is detached from the
 *       new session the moment the handler answers → {ok, sessionId, claudeSessionId, sessionKey, pending, …}
 *   renameConversation(target, name, by)    the rename-session body (renameSession below — the explicit name → customNames)
 *   bindConversation(target, taskId, by, {note, noteSession})   the task store's bind (+ the caller's activity line)
 *   settleBirthGroups()                     lane open-task-binds: every live conversation opened INTO a Task Group (ws-create's
 *                                           `_birthBind` — the New Session window's Task, an automation's --task, a fork's
 *                                           groups) is bound through bindConversation once it has its own id (PURE
 *                                           src/task-membership.js birthBindVerdict), and only where that start BEGAN the
 *                                           conversation it shows (row B-16eb, settleBegun: an older one brought back in the
 *                                           window joins by a person's press alone); server.js asks it at the session list's
 *                                           ONE notify point (broadcastActiveSessions — every id adoption broadcasts)
 *   endConversation(target, by, {reply})    ws-handler's kill body; `by` → the subject its device teardown audits
 *   inviteToGroup(group, members, by, opts) the agent-groups engine's invite (`by.cid` = the inviter)
 *   conversationStatus(target)              the ids a caller polls after an open (read-only, nothing spends)
 * `by` (src/conversation-spec.js byVerdict): {kind: 'human', actBy} · {kind: 'agent', cid} · {kind: 'automation', key,
 * keyName, subject, cid, sessionKey}; actByOf(by) is what every device act and audit line of the verb names.
 * THE DEPENDENCIES ARE PROVIDED by their owners (`provide`): ws-handler the create handler, the rename / end bodies,
 * activeSessions and getSessionKey; server.js the task store and the spend guard; agent-routes the groups engine. This
 * module requires none of them — no require cycle, and a gate's minimal ctx constructs nothing here. The verbs are built
 * over a deps getter (`opsOver`): the module's own exports read the PROVIDED parts (the routes, the automation engine);
 * ws-handler binds its OWN instance (`forDeps`) so a second in-process server's sockets never reach another's handler.
 * L1 (lane automation-keys-core) brought RENAME here first: `renameSession(deps, data)` is the ws `rename-session` case's
 * body, moved WHOLE (its text pins — test-discovery-facts, test-harness-contract, test-msg-cli-groups — read it here), the
 * ws handler hands it over bound to its ctx as `rename`, `callOp(op, …)` calls a provided op, and `automationVerbs()` are
 * the engine's wired verbs (src/server/automation-engine.js `verbs`).
 * Gates: scripts/test-conversation-ops.mjs (the seams over fake deps, the headless sink, the gate's order, the wiring
 * pins), scripts/test-spend-paths.mjs (the `headless-open` primitive must sit under the authorizer — a MUTANT without it
 * is UNWIRED), the ws suites unchanged (test-ws-contract, test-session-schema, test-agentd-session, test-restore-liveness).
 */
const { agentSpendWords } = require('../spend-words.js');   // B-ef83 unit 2 (r4696): THE ONE DOOR for a verdict's words to a key holder
const crypto = require('crypto');
const { capsOf } = require('../backend-caps');
const SPEC = require('../conversation-spec.js');
const { birthBindVerdict, birthBindOwed, birthBindWithout, conversationOf, sameConversation, startAskedAt } = require('../task-membership.js'); // PURE (lane open-task-binds): a birth group is a membership
const { spawnGroupIds } = require('../new-session-spec.js'); // PURE: the Task Groups a start names
const { claudeRun, liveForkPending, addressableId, begunSince, begunIdOf, begunNotOf, begunWord, startWord, transcriptBegan } = require('../claude-lock-capture.js');   // a fork that still carries its source's id has none of its own
const { runValuesOf, unsaidOf, keptRunValues, leftPicksOf, paidBy, savedByHub, savedMoved, savedWaits, savedPicksOf } = require('../resume-continuity.js'); // PURE (主开发 r15027): what a run had, for the restart that carries it
const { wentOnIn } = require('../window-conversation.js'); // row B-8c35: the conversation a window's program runs, where it is another than the window holds
const PICKS = require('../stated-picks.js'); // PURE (主开发 r15027 / r15029): the stated picks live with the conversation
const TICKS = require('../start-ticks.js'); // PURE (row B-604a): what a person ticked for the conversation of a start; its payer is `D().ticks` (src/server/start-ticks.js, provided where the two stores stand)
const { PLAN, MODE_FIELDS, planOf, markOf, savedMode, modeAct } = require('../saved-mode.js'); // PURE (row B-4e07): the mode a conversation starts in, and the plan that stands beside it
const WHO = require('./who-acts.js'), TRAIL = require('./trail.js'), MODES = require('./mode-notes.js'), { K } = require('../trail.js');   // the book of decisions: whose start it was, when what it owes is paid
const { inOrder } = require('./hand-mode.js'); // which of two modes of a program is the stricter
/** An error in a journal line: its CODE, else its class NAME, else «error» — never its message (a store's error names its file). Bound to a name before the line is written: a caught error handed on inside a journal call counts as printed (test-journal-names, r14812). */
const errWord = (e) => (e && (e.code || e.name)) || 'error';
const LEFT_FOLLOWED = new WeakMap();   // row B-34bd: live session → the name its terminal's earlier thread's marks were carried on to (settleTakenOut: once a name)
const COPY_KNOWN = new WeakSet();   // row B-f7b2: the live copies whose window's name was carried on to their own conversation (copiesKnown: once)
const WAITED = new WeakMap();   // …the live sessions → the ids of the forks among them that waited for their first message at the last pass (row B-3a0a)
const BEGUN_ASKS = new WeakMap(), BEGUN_UNHELD_MS = 75 * 1000, BEGUN_AGAIN_MS = 60 * 1000, BEGUN_WAIT_MS = 5000;   // settleBegun: live session → { cid, again, tries, p, … }
// row B-16eb: where a group waits for the answer it is asked again on a clock of its own, not only when the session list changes: these steps, the last one from then on. A machine that is not linked
// costs nothing to look at (its link is in memory), so it is looked at every quarter of a minute at the least; a prompt asks at once, two seconds after the last answer at the soonest. A machine whose agent holds no
// terminal of that name is asked for BEGUN_UNHELD_MS before that is an answer about a Codex thread: after a restart of VibeSpace its terminal is opened anew a while after the link is back (the wrapper's retry: half a minute at the most). Of a Claude terminal claude-there.js says when it is one (`believed`)
const BEGUN_LADDER_MS = [2000, 5000, 15000, 60000, 300000], BEGUN_LINK_MS = 15000, BEGUN_PROMPT_MS = 2000, BEGUN_SAID_TRIES = 3;
let listSaid = false;   // a throw of what follows the session list, said once
let settleOwed = false;   // row B-34bd: a pass that met the lists' one-shot repair waits for its end (settleBirthGroups), once

const OPEN_REASON = 'automation-open';
const OPEN_TIMEOUT_MS = 90 * 1000;       // the coordinator's old road waited 90 s for `created` (mkworker.mjs)

let shared = {};
/** An owner module hands over the parts it owns (merged; a later call replaces a key); `provide(null)` takes every part back
 *  (a gate's reset — L1's `not_ready` leg). */
function provide(part) { if (part === null) shared = {}; else if (part && typeof part === 'object') shared = { ...shared, ...part }; return shared; }
/** Call a provided op (`rename`). → its answer | {ok: false, code: 'not_ready'} before the ws handler registered. */
function callOp(op, ...args) {
  const fn = shared[op];
  return typeof fn === 'function' ? fn(...args) : { ok: false, code: 'not_ready', why: 'the server is still starting — try again in a moment' };
}
const refusal = (code, why, extra = {}) => ({ ok: false, code, why, ...extra });
/** The group's activity line of an automation's bind — conversations.bind's and an --task open's (lane open-task-binds) ONE spelling. */
const boundNote = (session, by) => (by.key ? `[automation] session ${session} bound by ${by.name} (key ${by.key})` : `[team] session ${session} opened by ${by.name}`);   // (no key: a member of a team, row B-5418)

/** RENAME — the ws `rename-session` case's body, unchanged (it moved here so the automation door renames through it too). */
function renameSession(deps, data) {
  const { activeSessions, writeSessionMeta, readSessionMeta, broadcastActiveSessions, getSessionKey } = deps; let { setCustomName } = deps;
  const trimmedName = typeof data.name === 'string' ? data.name.trim() : '';
  let targetId = data.webuiId && activeSessions.has(data.webuiId) ? data.webuiId : null;
  if (!targetId) {
    for (const [sessionId, session] of activeSessions) {
      if (liveForkPending(session)) continue;   // row B-34bd: it shows its source's id: by it, the source is meant
      if (data.sessionKey && getSessionKey(session) === data.sessionKey) {
        targetId = sessionId;
        break;
      }
      if (data.backendSessionId && (session.backendSessionId || session.claudeSessionId) === data.backendSessionId) {
        targetId = sessionId;
        break;
      }
    }
  }
  if (!targetId) return { ok: false, code: 'not_found' };

  const session = activeSessions.get(targetId);
  if (!session) return { ok: false, code: 'not_found' };

  if (trimmedName) session.name = trimmedName;
  if (trimmedName) { const owed = PICKS.handChange(session, { name: trimmedName }); if (owed) session._picks = owed; }   // 主开发 r15027: a rename before its own id is the name that lands
  if (liveForkPending(session)) setCustomName = null;   // row B-34bd: the custom name is filed under the id it shows, its source's: the source would be renamed
  // lane peer-card-sender (③): an outside rename (an agent, a script) lands where the sidebar's own rename does —
  // user-state `customNames[<backend>:<id>]`, broadcast to every client — and the name is explicit (②)
  // r15159: a list that could not take it now: the name stays owed, as any hand change does (src/stated-picks.js); in a terminal, which owes its name, its account and a fork's mode and tools, over the start's name (row B-4480: this one is for the conversation it shows, whoever began it)
  if (trimmedName) { session._nameExplicit = true; const key = getSessionKey(session); if (key && typeof setCustomName === 'function') { try { setCustomName(key, trimmedName); } catch (e) { const cause = errWord(e); console.warn(`[rename] custom name not stored: ${cause}`); if (!PICKS.owes(session) || PICKS.asksWhose(session) && session.mode !== 'chat') session._picks = PICKS.lateName(session, trimmedName); } } }
  // Write the new name back into the AGENT's own store when the
  // harness has somewhere to write it (caps.renameWriteback — codex's
  // thread name; claude's JSONL has no title field). Never a backend id.
  if (capsOf(session.backend).renameWriteback && session.mode === 'chat' && session.pty && trimmedName) {
    session.pty.write(JSON.stringify({ type: 'set-thread-name', name: trimmedName }) + '\n');
  }
  if (session.sockName) {
    writeSessionMeta(session.sockName, {
      ...(readSessionMeta(session.sockName) || {}), // preserve keys not re-listed (agentToken/taskId/accountId)
      name: session.name,
      nameExplicit: session._nameExplicit || undefined,
      cwd: session.cwd,
      backend: session.backend,
      backendSessionId: session.backendSessionId,
      claudeSessionId: session.claudeSessionId || null,
      sourceKind: session.sourceKind || null,
      agentKind: session.agentKind || 'primary',
      agentRole: session.agentRole || '',
      agentNickname: session.agentNickname || '',
      parentThreadId: session.parentThreadId || null,
      permissionMode: session._permissionMode || null,
      openedMode: session._openedMode || null,
      modeSaid: session._modeSaid || undefined,
      effort: session._effort || null,
      ...(PICKS.owes(session) ? { picks: session._picks } : {}),   // 主开发 r15027: the name the conversation owes itself is in its record too (one that landed is marked there by its own writer, below)
      createdAt: session.createdAt,
      webuiSessionId: targetId,
      mode: session.mode || 'terminal',
    }, { durable: true, whole: true });   // r3141: a whole record from the live conversation (restates a torn one)
  }
  broadcastActiveSessions();
  return { ok: true, targetId, name: session.name };
}


/** 主开发 r14916: THE LEVELS A CATALOG HARNESS's CLI STATES, read from the ONE source the menus read — the hub's catalog of that harness
 *  (`catalogOf`, provided by its owner src/server/account-usage-routes.js; the same function the provider menu reads) asked for NO home:
 *  THE HUB's LIST, the join of every home's (r14923 (1): a home list is keyed by its home — «machine» or a subscription account's id, a
 *  pool runs under its current member's — so an open's account is not handed as one) — and ranked by the menu's own rule
 *  (src/harness-efforts.js effortLevelsOf: every model's levels). → {read: true, levels, row} (`row` = the asked model's own row, null for
 *  the default or a model the list does not name) | {read: false} — the hub holds no list it read (nothing read yet, or no row stating a
 *  level): never «no level», never «any level». */
/** 主开发 r14962 (1): THE MODELS the menus read for one harness — the catalog's rows that name a model (the «Default» head dropped), or
 *  null while the hub holds no list it read for it (the caller keeps its static rows). The same function, asked for no home. */
function catalogRows(backend) {
  let cat = null;
  try { cat = typeof shared.catalogOf === 'function' ? shared.catalogOf(backend, null) : null; } catch { cat = null; }
  const rows = Array.isArray(cat) ? cat.filter((r) => r && typeof r.id === 'string' && r.id) : [];
  return rows.length ? rows : null;
}
function catalogLevels(backend, ui, model = '') {
  let cat = null;
  try { cat = typeof shared.catalogOf === 'function' ? shared.catalogOf(backend, null) : null; } catch { cat = null; }
  const rows = Array.isArray(cat) ? cat.filter((r) => r && r.id && Array.isArray(r.efforts) && r.efforts.length) : [];
  if (!rows.length) return { read: false };
  const levels = require('../harness-efforts.js').effortLevelsOf(ui, { catalogModels: rows, model: '' });
  return { read: true, levels, row: (model && rows.find((r) => r.id === model)) || null };
}

/** The harness registry + its spawn rows, as the open spec's tables (src/conversation-spec.js openSpecVerdict). */
function specTables() {
  let ids = [], chat = null, HS = null;
  try { const H = require('../harnesses'); ids = H.ids(); chat = typeof H.chatHarnessIds === 'function' ? H.chatHarnessIds() : null; } catch { ids = []; }
  try { HS = require('../harness-settings'); } catch { HS = null; }
  const byBackend = {};
  for (const id of ids) {
    const table = HS && HS.HARNESS_SETTINGS ? HS.HARNESS_SETTINGS[id] : null;
    const rows = table && HS ? HS.rowsOfKind(table, 'spawn') : [];
    const via = (v) => rows.find((r) => r && r.apply && r.apply.via === v) || null;
    const vals = (r) => (r && Array.isArray(r.options) ? r.options.map((o) => o && o.value).filter((x) => typeof x === 'string' && x) : []);
    const m = via('model'), e = via('effort'), p = via('permissionMode');
    const ui = (() => { try { const u = require('../harnesses').get(id)?.ui; return u ? { effortLevels: u.effortLevels === undefined ? undefined : u.effortLevels, modelEffort: u.modelEffort || null } : null; } catch { return null; } })();   // the model / effort verdict's facts (lane lg-providers, r5749)
    byBackend[id] = { models: vals(m), modelFree: !m || !!m.combobox, efforts: vals(e), effortFree: !!(e && e.combobox), permissionModes: vals(p), permissionBuiltIn: (p && p.apply.builtIn) || null, permissionBuiltInAlso: (p && p.apply.builtInAlso) || null, ui };
    // 主开发 r14916: A HARNESS WHOSE LEVELS ITS CLI STATES PER MODEL (ui.effortLevels 'model-catalog': codex) — the open spec READS them
    // from the one source the menus read (catalogLevels, below), never the spawn row's static list: a level the CLI added opens
    if (ui && ui.effortLevels === 'model-catalog') byBackend[id].effortsOf = (model) => catalogLevels(id, ui, model);
  }
  // the model / effort verdict (lane lg-providers, r5749) for the PURE open spec: a pair the harness's CLI refuses is refused by name
  // r14916: `row` = the asked model's own catalog row where its levels were read (a model whose row lacks the level is refused by name)
  const effortPair = (backend, model, effort, row = null) => { try { const EV = require('../effort-verdict.js'), ui = byBackend[backend] && byBackend[backend].ui; return EV.effortRefusal(EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model, effort, row }), { model: model || `${backend}'s default model` }); } catch { return null; } };
  return { backends: ids, chatBackends: Array.isArray(chat) ? chat : null, byBackend, effortPair };
}

/** …the same tables for whoever asks: A MEMBER OF A TEAM STARTS IN EVERY MODE THAT ITS CEILING PICKS (row B-5418; src/team-ceiling.js, which has judged it by then), one that no form offers a person too: Claude's «dontAsk», the widest under a lead that never asks */
function tablesFor(by, spec, T) {
  const backend = spec && spec.backend || 'claude', row = by && by.kind === 'team' && T && T.byBackend ? T.byBackend[backend] : null; if (!row) return T;
  return { ...T, byBackend: { ...T.byBackend, [backend]: { ...row, permissionModes: [...new Set([...(row.permissionModes || []), ...require('../team-ceiling.js').handedOver(backend)])] } } };
}

const harnessRow = (backend) => { try { return require('../harnesses').harnessOf(backend); } catch { return null; } };
/** WHAT A START THAT NAMES NOBODY GOES ON, now → an account's id, a third party's key's, or null (the machine's own login). The store answers (src/accounts.js defaultOf: a key paid by use stands in a field of its own); a stand-in store by its state */
function defaultIdOf(backend, accounts, h = harnessRow(backend)) {
  if (accounts && typeof accounts.defaultOf === 'function') return accounts.defaultOf(backend);
  const id = accounts && accounts._state && h && h.creds && h.creds.defaultIdField ? accounts._state[h.creds.defaultIdField] : null; return typeof id === 'string' && id ? id : null;
}
/** …IS THAT PAID BY USE, and by which name does a person know it (src/accounts.js paidByUse, paidName; a stand-in store: a third party's key alone) */
const paidByUse = (id, accounts) => (accounts && typeof accounts.paidByUse === 'function' ? accounts.paidByUse(id) : require('../provider-ids.js').isThirdPartyAccount(id));
const paidName = (id, accounts) => { try { return accounts && typeof accounts.paidName === 'function' ? accounts.paidName(id) : String((accounts.providerRecordOf(id) || {}).label || id); } catch { return String(id); } };
/** LANE AUTOMATION-OPEN-LIMITS (the q-048 verify's M2) — what an open that names NONE would use, so a key's limits judge
 *  the EFFECTIVE open (src/server/automation-engine.js `openFacts.defaults`): the default account THIS backend bills (the
 *  store's `creds.defaultIdField`, as src/ws-create.js resolves an open with no account) and the instance's default model
 *  (`<prefix>.defaultModel` — the new-session rung of ws-create's ladder). null = none (the CLI's own login / model). */
function openDefaults(backend, { accounts = null, harnessSetting = null, harnessDeclares = null } = {}) {
  const h = harnessRow(backend);
  let model = null;
  try { model = typeof harnessDeclares === 'function' && harnessDeclares(backend, 'defaultModel') ? String(harnessSetting(backend, 'defaultModel') ?? '') || null : null; } catch { model = null; }
  const accountId = defaultIdOf(backend, accounts, h);
  // (row B-6631) a third party's key as the default serves its own models alone: the instance's where it has it, else its own default, as src/ws-create.js resolves it (pvModelOf)
  if (/^pv-/.test(String(accountId || '')) && typeof accounts.providerModelFor === 'function') { const one = accounts.providerModelFor(accountId, backend, model || ''), own = one && !one.ok && one.code === 'model-not-served' ? accounts.providerModelFor(accountId, backend, '') : one; model = own && own.ok ? own.model || null : null; }
  return { accountId, model };
}
/** A permission mode in the words of the limits form, where a person ticks it: a t() key — the form's own row for it (one row a mode, in the words of the first harness that has
 *  it: src/lib/vault-automation.js choiceRows). null = the form does not offer that mode, so no tick cures its lack (Claude's «dontAsk») */
function modeLabelOf(mode) {
  if (mode === require('../automation-keys.js').HARNESS_DEFAULT) return 'The program\'s own setting';   // ui-words: a t() key, the form's word for it (src/lib/vault-automation.js choiceWord; zh / ja rows exist)
  try { const row = limitChoices().permissionModes.find((r) => r.value === mode); return row ? row.label || mode : null; } catch { return null; }
}
/** The Vault window's limit pickers (lane automation-open-limits): every registered harness's permission modes and models
 *  from its spawn rows (`default` = the row's empty option: the harness's own — the open names none), and the accounts
 *  (ids + names + backend + type — accounts.list() is the sanitized roster, never key material). */
function limitChoices({ accounts = null } = {}) {
  let ids = [], HS = null;
  try { ids = require('../harnesses').ids(); } catch { ids = []; }
  try { HS = require('../harness-settings'); } catch { HS = null; }
  let joinWords = (tbl) => tbl;   // B-82b8: the option labels are a person's words — joined from the words module (the hub's; never the device's)
  try { joinWords = require('../harness-settings-words').withWords; } catch (e) { console.warn(`[settings] the settings words module could not be loaded — the limit choices show their values: ${e && e.message}`); }
  const { limitIdOk, limitModelOk } = require('../automation-keys.js');   // PURE: the rules a key's save judges by, read from their one place
  const permissionModes = [], models = [];
  for (const id of ids) {
    const table = HS && HS.HARNESS_SETTINGS ? joinWords(HS.HARNESS_SETTINGS[id]) : null;
    const rows = table && HS ? HS.rowsOfKind(table, 'spawn') : [];
    const via = (v) => rows.find((r) => r && r.apply && r.apply.via === v) || null;
    for (const [row, out] of [[via('permissionMode'), permissionModes], [via('model'), models]]) {
      // 主开发 r14962 (1): THE MODELS A KEY MAY BE LIMITED TO are the models the menus read (catalogRows: the one catalog function, asked
      // for no home) — the spawn row's own «default» kept first; a list NOT READ keeps the row's static options (nothing new on the page)
      const read = out === models ? catalogRows(id) : null;
      const opts = read ? [...(row && Array.isArray(row.options) ? row.options.filter((o) => o && o.value === '') : []), ...read.map((r) => ({ value: r.id, label: r.label || r.id, named: r.named || (r.unlisted && r.stated ? { by: r.stated.by, cli: r.stated.cli, asked: true } : undefined) }))] : (row && Array.isArray(row.options) ? row.options : []);
      // 主开发 r15076: only what the key's own rule takes — one refused id refuses the whole save. A model by the one rule for a model's name
      // (r15085: OpenCode's «provider/model» is one), a permission mode by its own
      const takes = out === models ? limitModelOk : limitIdOk;
      for (const o of opts) if (o && typeof o.value === 'string' && takes(o.value || 'default')) out.push({ backend: id, value: o.value || 'default', label: String(o.label || o.value || 'default'), ...(o.named ? { named: o.named } : {}) });   // `named`: no list states it — whose word it is goes with it (round 422), and that its program ANSWERED with it (`asked`)
    }
  }
  let list = [];
  try { const l = accounts && typeof accounts.list === 'function' ? accounts.list() : null; list = ((l && l.accounts) || []).map((a) => ({ id: a.id, name: a.name || a.id, backend: a.backend || 'claude', type: a.type || null })); } catch { list = []; }
  // 主开发 r3132 (d): the accounts list UNREAD — the roster says so (the list's words), never an empty list read as «no accounts»
  const accountsHeld = (() => { try { const h = accounts && typeof accounts.held === 'function' ? accounts.held() : null; return h ? { code: h.code || 'unread', at: Number(h.at) || null } : null; } catch { return { code: 'held-unknown', at: null }; } })();
  return { accounts: list, permissionModes, models, ...(accountsHeld ? { accountsHeld } : {}) };
}

/** The five verbs (+ the status read) over a deps getter — `D()` below is that getter's answer at each call. */
// B-87fd (主开发 r6039 (1)): A PERSON's END, NOTED WITH ITS TIME. Between the hub's end for a pool's restart and its reopen the
// conversation is gone, so a person's Terminate answers «not found» (and one that lands just before the hub's end ends it itself); each
// is NOTED here — module-wide, as every ops instance's end road shares it — and the restart reads it just before its reopen
// (personEndDuring): a person's end at or after the hub's own ⇒ nothing is reopened, and the person's record is kept for that stop
const _goneEnds = new Map();   // backend conversation id → { at, endedBy } — swept by age at each note, at most 256
const GONE_END_MS = 10 * 60e3;
function noteGoneEnd(ids, endedBy, by = null, endTree = false, now = Date.now()) {
  for (const [k, v] of _goneEnds) if (now - v.at > GONE_END_MS) _goneEnds.delete(k);
  const e = { at: now, endedBy, by, endTree: endTree === true, keys: [...new Set(ids.filter(Boolean).map(String))] };   // ONE note under EVERY name it came by
  for (const k of e.keys) _goneEnds.set(k, e);
  while (_goneEnds.size > 256) _goneEnds.delete(_goneEnds.keys().next().value);
}
function opsOver(getDeps) {
  const D = () => getDeps() || {};

  /** The live session a target names (null = none live). */
  function liveOf(target) {
    const act = D().activeSessions;
    if (!act || !target) return null;
    if (target.webuiId) { const s = act.get(target.webuiId); return s ? { id: target.webuiId, session: s } : null; }
    if (target.sessionKey && typeof D().getSessionKey === 'function') {
      for (const [id, s] of act) { try { if (!liveForkPending(s) && D().getSessionKey(s) === target.sessionKey) return { id, session: s }; } catch { } }   // row B-34bd: never a waiting fork in its source's name
    }
    return null;
  }
  /** What a caller polls for after an open: the webui id, the conversation's own id once its CLI reported it. */
  function conversationStatus(target) {
    const t = SPEC.targetVerdict(target);
    if (!t.ok) return t;
    const hit = liveOf(t.target);
    if (!hit) return refusal('not_found', 'no live conversation by that id');
    const s = hit.session;
    let key = null;
    try { key = typeof D().getSessionKey === 'function' ? D().getSessionKey(s) || null : null; } catch { key = null; }
    const conv = !liveForkPending(s) && (s.claudeSessionId || s.backendSessionId) || null;   // row B-34bd: a waiting fork's is still to come; the one it shows is its source's
    return { ok: true, sessionId: hit.id, name: s.name || null, cwd: s.cwd || null, mode: s.mode || null, backend: s.backend || 'claude', claudeSessionId: conv && s.claudeSessionId || null, backendSessionId: conv && s.backendSessionId || null, sessionKey: conv ? key : null, pending: !conv };
  }

  /** THE HEADLESS CREATE: ws-create's handler against a sink socket. The FIRST `created` / `error` frame is the answer (the
   *  handler's very first refusal carries no reqId); the sink leaves the new session's clients the moment it answers, so
   *  nothing the session prints is ever queued for it. Defined as an arrow (`= async (`) so the spend census counts its
   *  ONE call site (below, under the authorizer), never its definition. */
  const createHeadless = async (spec, by, birthBy = null, { unattended = false, modeNamed = true, pick = null, mayFolder = false, asksEach = false, judgedOn = null } = {}) => {   // B-4373 unit C (主开发 r7362, unit B's should): the CALLER says nobody pressed — never this helper for every caller
    const reqId = 'auto-' + crypto.randomBytes(6).toString('hex');
    let answer = null, settle = null;
    const answered = new Promise((res) => { settle = res; });
    const sink = {
      readyState: D().WS_OPEN === undefined ? 1 : D().WS_OPEN,
      _actBy: SPEC.actByOf(by), _headless: true, ...(by && by.kind === 'team' ? { _ofTeam: true } : {}), _byKey: !!(by && SPEC.UNPRESSED.includes(by.kind)), ...(mayFolder ? { _mayFolder: true } : {}), ...(asksEach ? { _asksEach: true } : {}), ...(typeof judgedOn === 'string' ? { _judgedOn: judgedOn } : {}),   // 主开发 r16359: a key's run says so for its restarts (ws-create), and so does one a team opened (row B-5418)
      send(frame) {
        if (answer) return;
        let m = null;
        try { m = JSON.parse(String(frame)); } catch { return; }
        if (!m || (m.type !== 'created' && m.type !== 'error') || (m.reqId && m.reqId !== reqId)) return;
        answer = m;
        if (m.type === 'created' && m.sessionId) {   // detach NOW: the creator socket is the session's first client
          const s = D().activeSessions && D().activeSessions.get(m.sessionId);
          try { if (s && s.clients && typeof s.clients.delete === 'function') s.clients.delete(sink); } catch { }
          if (s && s._birthBind && birthBy) { s._birthBind.by = birthBy; keepStart(s, m.sessionId); }   // lane open-task-binds: who bound it, for the group's activity line (row B-16eb: a restart says it too)
        }
        settle(m);
      },
      on() { }, once() { }, off() { }, removeListener() { }, close() { }, terminate() { }, ping() { },
    };
    const frame = { type: 'create', ...SPEC.wireOf(spec, { modeNamed }), ...(pick ? { tools: pick } : {}), cols: 120, rows: 30, reqId, ...(unattended ? { unattended: true } : {}) };   // B-4373 unit B: a create nobody pressed (ws-create refuses it into a pool whose every account is at its limit) — set AFTER the spec's own fields, so no spec unsets it
    let timer = null;
    const ran = Promise.resolve()
      .then(() => D().handleCreate(sink, frame, new Set()))
      .then(() => answer || { type: 'error', code: 'no_answer', message: 'the create path ended without an answer' },
        (e) => answer || { type: 'error', code: 'create_threw', message: e && e.message ? e.message : String(e) });
    const late = new Promise((res) => { timer = setTimeout(() => res(answer || { type: 'error', code: 'open_timeout', message: `no answer from the create path in ${OPEN_TIMEOUT_MS / 1000} s` }), OPEN_TIMEOUT_MS); });
    const m = await Promise.race([answered, ran, late]);
    clearTimeout(timer);
    if (m.type !== 'created') {
      const no = refusal(m.code || 'create_failed', String(m.unnamed || m.message || 'the conversation could not be opened'));   // `unnamed` (row B-34bd): a refusal that names another conversation, without that name
      if (m.code === 'open_timeout' && !answer) Object.defineProperty(no, 'later', { value: Promise.race([answered, ran]) });   // the create is still out and may open it yet (never serialized)
      return no;
    }
    const st = conversationStatus({ webuiId: m.sessionId });
    return { ok: true, sessionId: m.sessionId, name: m.name || null, cwd: m.cwd || null, mode: m.mode || null, billing: m.billing || null, claudeSessionId: st.ok ? st.claudeSessionId : null, sessionKey: st.ok ? st.sessionKey : null, pending: st.ok ? st.pending : true };
  };

  /** the holds of opens whose create has not answered yet, renewed by the guard's own sweep while they stand here → the word that ends one */
  const openHolds = new Set(), keptBy = new WeakSet();
  function keepOpenHold(guard, hold) {
    if (hold == null || typeof guard.keepHoldsWhile !== 'function') return () => { };
    if (!keptBy.has(guard)) { keptBy.add(guard); guard.keepHoldsWhile(() => [...openHolds]); }
    openHolds.add(String(hold));
    return () => { openHolds.delete(String(hold)); };
  }
  /** OPEN A CONVERSATION. A ws caller: its own create, byte-identical. No ws: only an automation (a person opens from a
   *  window), its spec judged, the spend guard asked before anything spawns. */
  async function openConversation(spec, by, { ws = null, attachedSessions = null, birthBy = null, modeNamed = true, pick = null, mayFolder = false, asksEach = false, judgedOn = null } = {}) {   // `pick` (row B-5418): the sandbox and the approval that a mode of a team's member is picked with (src/team-ceiling.js), never an argument of a verb; nor is `judgedOn`: the account that the limits of a team were asked about ('' = the program's own sign-in), and the only one its member may start on
    if (ws) return D().handleCreate(ws, spec, attachedSessions);
    const b = SPEC.byVerdict(by);
    if (!b.ok) return b;
    if (!SPEC.UNPRESSED.includes(b.by.kind)) return refusal('needs_a_window', 'a person or an agent opens a conversation from a window (the New session dialog); this door is an automation key\'s, and a team\'s');
    const v = SPEC.openSpecVerdict(spec, tablesFor(b.by, spec, typeof D().specTables === 'function' ? D().specTables() : specTables())); // a provider may hand its own tables (the gate's fakes)
    if (!v.ok) return v;
    if (typeof D().handleCreate !== 'function') return refusal('not_ready', 'the server has not wired its create path yet');
    const identity = SPEC.spendIdentityOf(b.by);
    const spendGuard = D().spendGuard;
    if (!spendGuard || typeof spendGuard.authorize !== 'function') return refusal('spend_refused', 'the spend guard is not wired — an automation spends nothing unguarded', { bucket: 'no-guard' });
    // A CONVERSATION NOBODY TYPED INTO (CLAUDE.md "A turn nobody typed"): the gate decides BEFORE the spawn
    // (B-574d: held only for the spend ledger's own write, it is asked again by that landing — bounded; past it the 429 names the hold)
    const askSpend = () => spendGuard.authorize({ reason: 'automation-open', identity, sessionName: v.spec.name || null });
    const g = await require('./spend-guard.js').askAtLandings(askSpend);
    if (!g || !g.ok) return refusal('spend_refused', agentSpendWords(g) || 'the spend guard refused', { bucket: (g && g.why) || 'unknown', retryAfter: (g && g.retryAfter) || 0 });
    let r;
    try { r = await createHeadless(v.spec, b.by, birthBy, { unattended: true, modeNamed, pick, mayFolder, asksEach, judgedOn }); }   // B-4373 unit C (r7362): an automation key's open, or a team's — NOBODY PRESSED, named here at its caller
    catch (e) { try { spendGuard.release({ hold: g.hold }); } catch { } throw e; }
    const settled = (opened) => { try { if (opened) spendGuard.note({ reason: OPEN_REASON, identity, hold: g.hold }); else spendGuard.release({ hold: g.hold }); } catch { } };
    // B-574d (主开发 r16329): NOT ANSWERED IN TIME IS NOT «NOT OPENED» — the create is still out, and what it opens is a turn: its place in the
    // ceiling stays (kept past the hold's own minutes, by its name in the ledger on disk) until the create answers, counted or given back then
    if (r.later) { const done = keepOpenHold(spendGuard, g.hold); r.later.then((late) => settled(!!late && late.type === 'created')).finally(done); }
    else settled(r.ok);
    // …and its one word: the key was told «no answer», so the open that comes after all is said here alone (主开发 r16628)
    if (r.later) r.later.then((late) => { if (late && late.type === 'created') console.log(`[automation] opened ${late.sessionId} ${v.spec.mode}/${v.spec.backend} for ${SPEC.askedBy(b.by)} after its ${OPEN_TIMEOUT_MS / 1000} s — who asked was told «no answer»`); });
    if (r.ok) console.log(`[automation] opened ${r.sessionId} ${v.spec.mode}/${v.spec.backend} for ${SPEC.askedBy(b.by)}`);   // B-ae8c (主开发 r11943): the conversation by its id alone — the name the spec gave it is not journaled
    return r;
  }

  /** …and one that A PERSON PRESSED on a page (src/server/open-by-press.js: no turn nobody typed, and their own act) */
  const openPressed = (spec, actBy, o) => require('./open-by-press.js').open({ createHeadless, tables: typeof D().specTables === 'function' ? D().specTables() : specTables(), ready: () => typeof D().handleCreate === 'function' }, spec, actBy, o);

  /** RENAME. The ws case hands its frame (byte-identical: the body reads webuiId / sessionKey / backendSessionId / name);
   *  an automation's target and name are judged first and a target that is not live is named. */
  function renameConversation(target, name, by) {
    if (typeof D().rename !== 'function') return refusal('not_ready', 'the rename path is not wired yet');
    if (by && SPEC.UNPRESSED.includes(by.kind)) {
      const t = SPEC.targetVerdict(target); if (!t.ok) return t;
      const n = SPEC.nameVerdict(name); if (!n.ok) return n;
      if (!liveOf(t.target)) return refusal('not_found', 'no live conversation by that id');
      const r = D().rename({ ...t.target, name: n.name });
      return r && r.ok ? { ok: true, sessionId: r.targetId, name: r.name } : refusal('not_found', 'no live conversation by that id');
    }
    const r = D().rename(target && target.name === name ? target : { ...(target || {}), name });
    return r && r.ok ? { ok: true, sessionId: r.targetId, name: r.name } : refusal('not_found', 'no live conversation by that id');
  }

  /** The key a bind writes: a sessionKey as given (the owner's route passes the request's own, even an empty one — the
   *  store's refusal is the answer), a webui id resolved to its live conversation's key. */
  function bindKeyOf(target) {
    if (target && Object.prototype.hasOwnProperty.call(target, 'sessionKey')) return target.sessionKey;
    const hit = target && target.webuiId ? liveOf({ webuiId: target.webuiId }) : null;
    if (!hit) { const e = new Error('session not found'); e.code = 'not_found'; throw e; }
    let k = null;
    try { k = D().getSessionKey(hit.session) || null; } catch { k = null; }
    if (!k || liveForkPending(hit.session) || !(hit.session.claudeSessionId || hit.session.backendSessionId)) { const e = new Error('the conversation has not reported its id yet — poll its status, then bind'); e.code = 'pending'; throw e; }
    return k;
  }
  /** BIND TO A TASK GROUP — the task store's own bind, which throws its own refusals ('task not found', a bad key): the
   *  routes keep their mapping. `note` = the caller's activity line (the manager agent's, an automation's).
   *  row B-34bd: the store is told WHOSE act it is (task-membership leftWithout): a person's, or an agent's (an automation's key is one),
   *  which puts back nobody a person took out. `start` (a number: that start's time, or null when nobody knows it) = the add a START in the
   *  group owes, landing late: it puts back nobody a person took out, and nobody who was taken out after that start. Held ⇒ the store throws
   *  `taken_out`, nothing written. */
  function bindConversation(target, taskId, by, { note = null, noteSession = null, start, says = null } = {}) {   // `says` (row B-5418): what a team's record says of its new member, in the same write
    const tasks = D().tasks;
    if (!tasks || typeof tasks.bind !== 'function') { const e = new Error('the task store is not wired yet'); e.code = 'not_ready'; throw e; }
    const key = bindKeyOf(target);
    const own = !by || by.kind === 'human';
    const team = typeof tasks.ledOf === 'function' && !!tasks.ledOf(taskId);   // row B-5418: a conversation is of one team alone, and what its start owes it counts, before any list shows it
    if (team && start === undefined) for (const [id, s] of D().activeSessions?.entries?.() || []) if (s && s._birthBind && (key === `webui:${id}` || sameConversation(key, addressableId(s)))) tasks.oneTeamWith(taskId, s._birthBind.groupIds || [s._birthBind.groupId]);
    const task = tasks.bind(taskId, key, start === undefined ? { by: own ? 'person' : 'agent' } : { by: 'start', since: start, ...(says ? { says } : {}) }); if (team) modeNews();   // (…and it does no more than its lead may, from here on)
    if (start === undefined) for (const [id, s] of D().activeSessions?.entries?.() || []) if (s && s._birthBind && (key === `webui:${id}` || sameConversation(key, addressableId(s)))) startEnds(s, id, taskId);   // row B-16eb: somebody put it there: its start owes that add no more
    if (note) { try { tasks.addProgress(taskId, { note, session: noteSession }); } catch { } }
    return task;
  }

  /** row B-8656: a terminal was called for by another conversation than the one it shows, and it is not known yet which one its program runs (a paired machine's agent is asked; of a Codex terminal here its locks are: row B-9a0f): nothing is handed INTO it before that (src/server/window-standing.js inDoubt; the list is told once it is known) */
  const inDoubt = (s) => require('./window-standing.js').current().inDoubt(s);
  /** THE STATED PICKS LAND (主开发 r15027 / r15029 / r15159, lane lg-providers; the rule is PURE src/stated-picks.js): every live conversation
   *  that owes the picks it was opened with has them saved the moment it has its OWN id (a fork waits past its source's) and is known to have begun by that start (row B-4480: PICKS.paysOf over the
   *  one word the Task Groups go by; an older conversation takes none of them, where it is not known now they wait and it is asked) — once, into empty
   *  fields only — by the store's one writer (`savePicks`). A list that cannot be read or written now leaves them owed (kept in the
   *  session's record: a restart asks again); a hand change it could not take lands with them, over the pick before. What a run that ENDED
   *  still owes (`noteRun`) lands first: a later run's own change goes over it. The record says «landed» once the list is on disk. */
  function settlePicks() { if (carries.length) carriesNow(); const n = landPicks(); notesFollow(); D().ticks?.settle(); return n; }   // (row B-604a: what was ticked for it, last · row B-ea64: what is still to be carried goes in before what its new id owes, each after what its old one does: savedGoesOn)
  /** `only` = that one conversation's, by its key; `to` = the carry this comes before (savedGoesOn) → {s, at, owed?, effort?}: a run begun after that change (`at`) says nothing of what is carried, and a window that went on
   *  once more since pays what it owed as it did, `owed`, with the effort it ran at. What is left out is owed still: the window's own lands with its last carry, another run's behind them all */
  function landPicks(only = null, to = null) {
    const active = D().activeSessions, save = D().savePicks;
    if (!active || typeof active.entries !== 'function' || typeof save !== 'function') return 0;
    const rows = [], due = [], ended = endedOwing(active);
    const lost = [], take = (id, s, whose) => {
      const its = !to || s === to.s || (!!s.endedRun && s.endedRun === to.s._webuiId); if (!its && s.createdAt > to.at) return;
      const past = !!to && !!to.owed && its && s._picks !== to.owed && Array.isArray(s._picks.over), was = past ? { mode: s.mode, _effort: to.effort, _picks: to.owed } : s;   // (what a start states has no press of its own: all of it, as it stands)
      const pays = PICKS.paysOf(was, whose), v = PICKS.landingOf(was, pays), key = v ? ownKeyOf(s) : null; if (key && (!only || key === only)) { due.push(past ? null : s); lost.push([lineWindow(id), s.endedRun && !/\|start$/.test(id) ? 'ended' : whose === 'older' ? whose : 'cannot-tell', PICKS.droppedOf(s, pays)]); rows.push({ key, ...v, began: s.began || s.createdAt || 0, ...(Array.isArray(was._picks.over) ? { waited: true } : {}), ...(s.noted ? { noted: s.noted } : {}) }); }
    };
    for (const s of [...ended.values()]) { if (s.letGo) { ended.delete(s.endedRun); keepPicks(s, { ...PICKS.SAVED }); } else take(s.endedRun, s, s.whose); }   // (let go and said as it ended: its record, where one stands, says so too)
    for (const [id, s] of active.entries()) {
      const typed = s && !s._metaUnread ? typedRun.nameDue(s) : ''; if (typed) keepPicks(s, PICKS.nameAlong(s, typed));   // (a name typed beside a resume flag, its run proven by now: owed from here on)
      if (!s || s._metaUnread || s._nobody || s._nextWaits || !PICKS.owes(s)) continue;   // (row B-0848: a window that is nobody pays nothing, nor does an own next conversation nobody has spoken to yet · a record the hub could not read yet says nothing: its own read brings it)
      if (inDoubt(s) || (only && ownKeyOf(s) !== only)) continue;
      const whose = begunWord(s);
      if (PICKS.paysOf(s, whose) === 'nothing') { saidDropped(id, 'older', PICKS.droppedOf(s, 'nothing')); keepPicks(s, { ...PICKS.SAVED }); continue; }
      if (whose === 'asking' && PICKS.asksWhose(s)) settleBegun(id, s).catch(() => { });
      take(id, s, whose);
    }
    if (!due.length) { askLanded(); return 0; }
    let n = null; try { n = save(rows); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${rows.map((r) => r.key).slice(0, 5).join(', ')}: not saved — ${cause}`); }
    if (n === null) return 0;   // still owed: the next notify asks again
    due.forEach((s, i) => {
      if (!s) return;   // (a part of it: all is owed still, and lands with the last carry)
      saidDropped(...lost[i]);
      for (const x of rows[i].ran || []) for (const l of active.values()) if (l && !liveForkPending(l) && ownIdOf(l) === x.id) noteOther(l, { config: x.config, over: x.over });   // (another window opened that one since. A fork that waits for its first message shows that id and is none, here and below)
      if (!s.endedRun) { noteSaved(s, rows[i]); keepLanded(s); planListed(s); return; }
      ended.delete(s.endedRun); for (const l of active.values()) if (l && !liveForkPending(l) && ownIdOf(l) === ownIdOf(s)) noteOther(l, rows[i]);   // (another run of it)
      if (s.sockName || s.orphan) { noteSaved(s, rows[i]); keepLanded(s); }   // (row B-89ee: its record stands, and is read once more: it says «landed» as a live one's does, once the list is on disk)
    });
    askLanded();
    return n;
  }
  /** A pick is settled in memory at once, in the session's RECORD once the list that holds it is ON DISK (`picksLanded`; false = not yet, the
   *  store writes it again): the hub ending in between finds it owed still. One question at a time, asked again at the next notify. */
  const unkept = new Map(), toMove = new Map(); let asking = false;   // session → the «landed» it keeps then · session → where its note of what was saved goes then (moveNote)
  function keepLanded(s) { s._picks = { ...PICKS.SAVED }; unkept.set(s, s._picks); }
  function askLanded() {
    if (asking || !(unkept.size || toMove.size)) return;
    const landed = D().picksLanded, batch = [...unkept], notes = [...toMove], mark = () => { for (const [s, m] of notes) if (toMove.get(s) === m) moveNote(s); for (const [s, p] of batch) { if (unkept.get(s) === p) unkept.delete(s); if (s._picks === p) keepPicks(s, p); } };
    if (typeof landed !== 'function') { mark(); return; }
    asking = true;
    Promise.resolve().then(landed).then((ok) => ok !== false, () => false).then((ok) => { asking = false; if (ok) { mark(); askLanded(); } });
  }
  /** WHAT A PERSON SAVED WITH IT GOES ON WITH A CONVERSATION THAT GOES ON UNDER ANOTHER ID (row B-ea64; the rule is PURE src/stated-picks.js savedInto): `from`, `to` = its two ids. What is already
   *  saved with the new one stands, so this comes AFTER what the old one still owes and BEFORE what the new one does: a start's own pick fills what is empty then, a change by hand goes over it. `next`: the next conversation
   *  of a terminal, whose pinned pool account is the window's own (firstPrompt), never what is saved with the one before. A list that takes
   *  nothing now: owed in this hub's memory, in order, whoever holds the new id by then, and carried in the turn its hold lifts (settlePicks), dated by the change (`at`): what a
   *  page pressed for the new one meanwhile is the newer act → {n, config}, or null: owed. `pays`: the account this run was started on, as it stood at the change: that one goes along, or one that waits for the next start, by the list's own rule (savedInto, waitsFor). `n`: the number of that change in the list of them (row B-f2a0): the conversation
   *  list follows by it, so one this hub ends before it carried it goes at the next start (persistence.js followSaved). `stays`: the window keeps its id (savedWentOn), and so does the note of its run (with either of the two the same WINDOW goes on, and its mute with it); `wrote`: who is told the settings one that had to wait took, for no note of a run hears of these.
   *  `stood` (row B-69d0): the settings of `from` as `to` began, with that moment, in the place of what is saved there by now */
  const carries = [], paysNow = (s) => { const v = runValuesOf(s); return !v ? null : v.accountId || (v.accountOnly ? null : 'subscription'); };
  function savedGoesOn(s, from, to, { settingsOnly = false, next = false, stays = false, late = false, at = Date.now(), pays = paysNow(s), wrote = null, n = null, stood = null } = {}) {
    const carry = D().carrySaved, keyed = (id) => `${s.backend || 'claude'}:${id}`, none = { n: null, config: {} }; if (!from || !to || from === to || typeof carry !== 'function') return none;
    const shows = (o) => [o.claudeSessionId, o.backendSessionId].includes(to), active = D().activeSessions;
    if (!late) for (const o of active?.values?.() || []) if (o && o !== s && !liveForkPending(o) && shows(o)) return none;   // (another window's conversation: its own settings are its own. A fork that has not sent its first message shows its source's id, and is none: as the hook's verdict has it, row B-3a0a)
    if (!late && !stays && !next) pressedThere(s, from);
    const then = late && stays ? carries.slice(1).find(([x, , , h]) => x === s && h.stays) : null, behind = late ? { s, at, ...(then ? { owed: then[3].owed, effort: then[3].effort } : {}) } : null;   // (cleared once more while this one waited: it ran in what the window owed as that one began)
    landPicks(keyed(from), behind);
    const how = { settingsOnly, next, stays, at, pays, n, stood }, r = carry(keyed(from), keyed(to), { settingsOnly, window: settingsOnly && (next || stays), next, stays, at, pays, n, ...(stood ? { had: stood.saved, hadAt: stood.at } : {}), ...(next ? { without: ['poolPin'] } : {}) });
    if (!r) {
      if (!late) { if (!stays) notesGo.set(s, to); carries.push([s, from, to, { ...how, wrote, owed: s._picks || PICKS.SAVED, effort: s._effort }]); if (carries.length > RUNS_KEPT) { const [o, was, is, its] = carries.shift(); console.warn(`[picks] ${o.backend || 'claude'}:${is}: what was saved with it under its earlier id ${was} is ${its.n ? 'left to the list of the changed ids' : 'not carried'} — too_many_waiting`); } }
      return null;
    }
    const noted = PICKS.waitsOn(stood, stood && stood.noted ? savedWith(keyed(to)) : null), its = { ...r.config, ...noted };   // (row B-8656: a mode or an effort that waits for the next start: the note of the run goes on saying what was saved as it began)
    if (late && wrote) wrote(its);
    if (stays) return { ...r, config: its };
    const p = toMove.get(s), on = p && p.to === from ? p : null;   // (it went on once more before the list was on disk: the note is still the first one's)
    const waits = !!r.config.account && r.config.account !== pays;   // (row B-4e07: one that no run has gone by yet, src/stated-picks.js waitsFor)
    toMove.set(s, { from: on ? on.from : from, to, config: r.config, waits, noted, over: on ? on.over : null, overAt: on ? on.overAt : {} }); notesGo.set(s, to); askLanded();
    return r;
  }
  /** …AND WHAT A PERSON PRESSED IN THIS WINDOW BEFORE ITS ID CHANGED, not taken by the list yet: a press is for the conversation its window has at that moment, so it is the old one's, as if the list had taken it. Owed to that one by itself it lands there first, held against what was said
   *  of THAT one since and never against the date of the change, and goes on with the rest. (The window owes it still, for the new one: it finds it there, or a later word.) In this hub's memory, as the carry is */
  function pressedThere(s, from) {
    const p = s._picks; if (s.mode !== 'chat' || !p || !Array.isArray(p.over) || !PICKS.owes(s)) return;
    let owing = endedPicks.get(D().activeSessions); if (!owing) endedPicks.set(D().activeSessions, owing = new Map());
    const of = `${s._webuiId || ''}|${from}|pressed`; owing.set(of, { endedRun: of, whose: 'own', mode: s.mode, backend: s.backend, claudeSessionId: from, backendSessionId: from, _effort: s._effort, _picks: { ...p } });
    if (owing.size > RUNS_KEPT) owing.delete(owing.keys().next().value);
  }
  /** …and what a restart compares with goes on too (the hub carried it, nobody picked it since), ONCE THE LIST IS ON DISK (askLanded): the pages hear of it only then, and a restart a page asks before that
   *  names nothing saved with the new id: held against the moved note it would read as all of it taken away, and lose the run's own mode and account. What the hub saves for the run in between (a mode pressed
   *  in it) is laid over the move (`over`, noteSaved), and that landing, the one that has both on disk, notes both */
  const laid = (note, m) => { const then = savedMoved(note, m.from, m.to, m.config); const own = m.waits ? savedWaits(note, then, m.from) : then, its = own && m.noted ? { ...own, ...m.noted } : own; return m.over ? savedByHub(its, m.to, m.over, m.overAt) : its; };
  /** WHAT THE NOTE OF THIS RUN SAYS OF THE MODE AND THE EFFORT SAVED WITH `x`, for the conversation it goes on with (row B-8656; src/stated-picks.js «can wait for the next start») → {permission, effort} as a Restart now would compare them, or null: it says nothing of that one. A saved mode that is WIDER than
   *  the one the run is in waits for the next start of `x` alone: no restart of another conversation comes back wider by it */
  function knobsNoted(s, x) {
    const m = toMove.get(s), n = m && m.to === x ? laid(s._savedAtStart, m) : s._savedAtStart, run = runValuesOf(s), program = s.backend || 'claude'; if (!n || !x || (n.id && n.id !== x) || (n.takes && n.takes !== x) || !run || run.accountOnly) return null;   // (a note with no id is a new conversation's, with which nothing was saved then)
    const is = savedNoteOf(program, x), { permission, effort } = judged(is ? noteFollows(n, is, x, paidIn(run)) : n, program, run.permission), { permission: saved = '' } = savedWith(`${program}:${x}`) || {};
    return { ...(inOrder(program, saved, run.permission || '') > 0 ? {} : { permission }), effort };
  }
  /** …and what this run's note says of who pays as its id `from` changes, for the list of the changed ids (row B-4e07, 主开发 r17757; src/id-changes.js notedOf), or null: it says nothing of it. Where it names no time for the account (its sender knew of another one than the list had, or the note is from
   *  before) the run's own start is that time: what stood in the list by then is an old pick, and the note's own mark, set by the values, is not handed on. `ids` = that list: a hub that ended in a hold leaves a note that is the id's before `from` still, and that one's change stands there */
  function savedNoted(s, from, ids = null) {
    const m = toMove.get(s), way = m && m.to === from, n = way ? laid(s._savedAtStart, m) : s._savedAtStart; if (!n || typeof n !== 'object' || s._metaUnread || (n.id && n.id !== from && notesGo.get(s) !== from && !(ids && ids.leads(s.backend || 'claude', n.id, from)))) return null;
    const t = (n.at || {}).account, timed = Number.isFinite(t), born = Number(s.createdAt) || 0; return { ...(timed ? { at: t, ...(n.wall ? { wall: true } : {}) } : born > 0 ? { at: born, wall: true } : {}), ...(timed && n.since === true ? { since: true } : {}), ...(n.off ? { off: n.off } : {}) };
  }
  function moveNote(s) {
    const m = toMove.get(s); if (!m) return; toMove.delete(s); if (notesGo.get(s) === m.to) notesGo.delete(s);
    const noted = s._savedAtStart; if (![s.claudeSessionId, s.backendSessionId].includes(m.to) && !(noted && noted.id === m.from)) return;   // (it has gone on since, and its note is the next one's; one that is still the earlier one's comes along, for the carry behind this one)
    const is = savedNoteOf(s.backend || 'claude', m.to), then = laid(noted && is ? inClock(noted, is) : noted, m); if (then === noted) return; s._savedAtStart = then;
    if (s.sockName && typeof D().keepStart === 'function') try { D().keepStart(s, { savedAtStart: then }, s._webuiId || null); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${s.backend || 'claude'}:${m.to}: its record does not name what was saved with it — ${cause}`); }
  }
  /** WAS WHAT IS SAVED NOW PICKED SINCE THIS RUN BEGAN (row B-f2a0, 主开发 r17555)? Each of the three keeps, under whatever id its conversation goes by, the act it was saved by (persistence.js savedNote), and the note says until when its run knew of them
   *  (`at`). So whatever the hub carried, at a start, late, in a hold, with the hub ended in between, is asked of those two alone. THE FACTS go into the note, at each settle, for an act is remembered for a week and the record longer (noteFollows):
   *  · THE ID of a run whose conversation went on: this one, where the changes of ids lead here. One brought back or begun inside a terminal is another conversation, with a note that says nothing of it, as ever. WHO PAYS goes by that change alone: the account
   *    this run pays by came along, any other one was picked. In a run that was begun under this id already, one that came along later by an act from before that start is no pick either (row B-4e07: `came`); any that was picked since the start is, the very one of
   *    the note too, whoever the run pays by, and so is one that was let go of; the note says so (`since`), for the act is remembered for a week and the run may go on for longer
   *  · `told` {mode, as}: that this mode was said 'before' the run began, which its start did not know (of a run that began while acts are still remembered, also one that nobody remembers); or that the very one it knew was picked 'again' since (not by a
   *    settings file, which speaks of every conversation, nor for a run whose start says no time: one from before)
   *  AND A RESTART JUDGES, by the mode the run is in then, never before: an agent that plans is in «plan» for a while (judged; the note as src/resume-continuity.js restartCarry compares it, where another value = a pick made since):
   *  · said BEFORE, and no stricter than the run's own: no news, the note takes it. A stricter one IS: somebody chose it, and no run has gone by it yet. Picked AGAIN, over a run that went on in a wider one: a pick. In both the note names none (null)
   *  A YES THAT A PERSON GAVE IN THIS RUN, to a plan or to a mode card, stands in the note with its time (`yes`: planEnds, row B-4e07). What was picked 'after' it is news where it names another mode than the run is in, the very one it knew too. What was picked before it, 'since' the run began or not, is news
   *  only where it is the stricter one of the two: the yes is the later word. A mode of which the list remembers no act, and that is the one of the yes, stands there by that yes: no news either
   *  Everything else goes by the values, as ever */
  const savedNoteOf = (program, id) => (id && typeof D().savedNote === 'function' ? D().savedNote(program, String(id)) : null);
  /** a note's times in the clock of the list, which reads now; none lies ahead of it (that clock is set down only with a write of the list, so a hub started again after the machine's was set back may begin before them) */
  const inClock = (note, s) => {
    const y = note.yes, yes = !y ? y : y.wall ? { mode: y.mode, at: D().savedClock(y.at) } : y.at > s.now ? { ...y, at: s.now } : y, its = yes === y ? note : { ...note, yes }, at = Object.entries(note.at || {}).map(([k, t]) => [k, note.wall ? D().savedClock(t) : Math.min(t, s.now)]);
    if (!note.wall && at.every(([k, t]) => t === note.at[k])) return its; const { wall, ...rest } = its; return { ...rest, at: Object.fromEntries(at) };
  };
  function noteFollows(note, s, own, pays) {
    if (!note || !s) return note;
    const was = inClock(note, s), goes = !!was.id && was.id !== own, led = goes ? s.leads(was.id) : true, { is, at, file } = s, knew = (was.at || {}).permission, t = at.permission;
    if (led === false || (led === null && !Object.keys(is).some((k) => is[k] || at[k] !== null))) return was;   // (null: the list of the changes cannot be read, or lets older ones go)
    const { told: had = null, ...next } = was, yes = next.yes, since = t > (knew || 0), other = is.permission !== was.permission;
    const came = other && !!s.yes && s.yes.asWas === true && s.yes.mode === is.permission;   // (row B-4e07: a yes to a plan that lay over another one brought that mode along, as its run was: nobody picked it, however long ago this run began, and whatever somebody had named before. As long as that yes stands there nobody has named one since: src/saved-mode.js takes it away then)
    const as = came ? 'before' : t === null ? (had && had.mode === is.permission ? had.as : !other ? '' : yes && yes.mode === is.permission ? 'since' : knew > s.from ? 'before' : '') : yes && since && t > yes.at && (other || !file.permission) ? 'after' : other ? (!since ? 'before' : yes ? 'since' : '') : since && is.permission && knew !== undefined && !file.permission ? 'again' : '';
    const waits = (left = null) => !!is.account && is.account !== pays && typeof s.came === 'function' && s.came(null, left);   // (row B-4e07: the account that stands there came along as one that waits for its next start, whoever that run pays by; from `left`, where the note is still that id's: what it says of a pick is said of that one)
    if (goes) { next.id = own; delete next.since; delete next.off; if (waits(was.id)) Object.assign(next, was.off === is.account ? { off: was.off } : was.since ? { since: true } : {}); next.account = is.account === pays ? pays : is.account ? '' : at.account > ((was.at || {}).account || 0) ? was.account : ''; }
    else if (!was.since) {
      const known = (was.at || {}).account, other = is.account !== was.account;
      if (at.account > (known ?? (other ? -1 : Infinity))) next.since = true;   // (picked since, the very same one too, and the one this run pays by: a start in between may pay by another. By the act that gave it: a settings file that says it once more is none)
      else if (other && is.account !== was.off && typeof s.came === 'function' && s.came(pays)) { next.account = is.account; if (typeof was.was !== 'string') next.was = was.account; }   // (it came along from an earlier id behind this start: nobody picked it since, and the run pays by what it was started on; also where it is taken away again, by the note of what stood there before, `was`. Not one that this start put off, `off`: a later restart is still to land on it)
      else if (other && waits()) next.off = is.account;   // (…and one that waited there when this run was started, in a hold, and waits still: it goes along at the next change too)
    }
    return { ...next, ...(as ? { told: { mode: is.permission, as } } : {}) };
  }
  function judged(note, program, mode) {
    const { told, ...rest } = note || {}; if (!told) return note;
    const by = inOrder(program, told.mode, mode || ''), under = !rest.yes || inOrder(program, told.mode, rest.yes.mode) < 0;   // (row B-4e07: a yes of this run is the later word than what was picked before it, but for a stricter one)
    const news = told.as === 'after' ? by !== 0 : told.as === 'since' ? under : told.as === 'before' ? !(by >= 0) && under : by < 0 && under;
    return { ...rest, permission: news ? null : told.mode };
  }
  /** …of a run whose note is still the earlier id's while this hub carries it to `own` (`goesTo`, valuesOf): it leads there, whatever the list of the changes says. A copy beside a living original has no number in it */
  const onItsWay = (run, s, own) => (s && run && run.goesTo === own ? { ...s, leads: () => true } : s);
  const sameNote = (a, b) => JSON.stringify(a) === JSON.stringify(b), paidIn = (v) => (v.accountOnly ? null : v.accountId || 'subscription');
  /** …written down: of every run this hub holds, those that go on, what one that ended still owes, and what one had that a restart may name. Asked at each settle, behind what lands there, where that list or the runs are others than at the last look (`again`: in any case) */
  let looked = '';
  function notesFollow(again = false) {
    const active = D().activeSessions, ended = active && endedRuns.get(active); if (!active || typeof active.values !== 'function' || typeof D().savedNote !== 'function') return;
    const at = `${D().savedRev()} ${active.size} ${ended ? ended.size : 0}`; if (at === looked && !again) return; looked = at;
    for (const s of [...active.values(), ...endedOwing(active).values()]) {
      const note = s && !s._metaUnread && s._savedAtStart, own = note && ownIdOf(s), run = s && s.endedRun ? ended && ended.get(s.endedRun) : s && runValuesOf(s); if (s && (s._metaUnread || toMove.has(s))) looked = ''; if (!own || !run || toMove.has(s) || liveForkPending(s)) continue;   // (its own change is on its way to the disk: the note goes with that, and is looked at at the next settle, as one of a record not read yet)
      const is = noteFollows(note, savedNoteOf(s.backend || 'claude', own), own, paidIn(run)); if (sameNote(is, note)) continue;
      s._savedAtStart = is; if (!s.endedRun && s.sockName && typeof D().keepStart === 'function') try { D().keepStart(s, { savedAtStart: is }, s._webuiId || null); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${s.backend || 'claude'}:${own}: its record does not name what was saved with it — ${cause}`); }
    }
    for (const v of ended ? ended.values() : []) if (v.saved && v.ids.length) v.saved = noteFollows(v.saved, onItsWay(v, savedNoteOf(v.backend, v.ids[0]), v.ids[0]), v.ids[0], paidIn(v));
  }
  /** WHAT THE SENDER OF A START KNOWS OF THE LIST, as it is heard, before anything is waited for → {t: when that was, wall: told by the machine's clock, for the list is held, at: that moment for each of the three it names as the list has them that it reads: a
   *  page's is the one on disk, the hub's own (`hub`) the one on its way there; of a list that is held nobody can tell, and it knows of all}, or null: this hub has no such list. One that it names otherwise is a press on its way, or its list is an older one */
  function savedAsked(data, { hub = false } = {}) {
    const d = D(), clock = typeof d.savedClock === 'function' ? d.savedClock() : undefined, said = savedPicksOf(data.savedPicks); if (clock === undefined) return null; const t = clock === null ? Date.now() : clock; let list = null;
    if (said && data.resumeId && clock !== null) try { list = PICKS.ofKey(((hub ? d.userState() : d.userStateOut()) || {}).sessionConfigs, `${data.backend || 'claude'}:${data.resumeId}`) || {}; } catch (e) { if (!(e && e.code === 'store_unread')) throw e; }
    return { t, hub, ...(clock === null ? { wall: true } : {}), at: Object.fromEntries(Object.keys(said || {}).filter((k) => clock === null || (!!list && (said[k] === (typeof list[k] === 'string' ? list[k] : '') || (k === 'permission' && said[k] === savedMode(list))))).map((k) => [k, t])) };
  }
  /** A RESTART WAITS FOR WHAT ITS OWN PAGE HAS JUST SAVED (row B-d14f), and then goes by this hub's list. A save comes by a request, a start by the socket, so what a page names otherwise than the list has it is a press on its way, or its list is an older one: another page saved since, or this hub itself. The page says
   *  which (`savedPicks.own`: the number of its last such save that is on its way, '' = none). Once that one has been judged the list holds all that this page knows of, and it is the word for the effort and the account; one that was refused is in no list, and nothing starts on it. A stricter mode goes over a wider one
   *  as ever (`heard`), and a wider one that the page does not show is not taken; one that this page had on its way, and that is not in the list, gives way to the list's only where it is the wider (`waited`, restartNote). Not come within SAVES_WAIT_MS, a list that is held, a page from before this: the word of the sender, as before.
   *  The new run knew what was saved until that wait was over: its note says so (`at`), or its own pick would read as one made since it began */
  /** …SO DOES A RESUME (r19427): the effort and the account are what is saved, where the press named none (`savedPicks.named`; `keepAccount`: one pressed for the conversation, on the Resume bar or in the billing list, stands also where the page shows it as saved). The mode is resumeNote's. An account that somebody has taken off elsewhere stays the page's word:
   *  whose account a run goes on then is the page's own look (src/lib/stopped-why.js resumeAccountOf). `bound`: that conversation lives in one account's own store, and no saved one decides there */
  const SAVES_WAIT_MS = 3000;
  async function savesHeard(data, { bound = false } = {}) {
    const { own } = data.savedPicks || {}, a = data._savedAsked, d = D(), goes = data.restartOf ? 'restart' : 'resume', named = data.restartOf ? data.restartOf.states : (data.savedPicks || {}).named, states = Array.isArray(named) ? named : []; if (typeof own !== 'string' || !a || a.hub || a.wall || typeof d.savesJudged !== 'function') return;
    const came = own ? await d.savesJudged(own, SAVES_WAIT_MS) : true, t = own ? d.savedClock() : a.t;
    if (!came) console.log(`[session] ${String(data.resumeId).slice(0, 8)}: the ${goes} goes by what its page says is saved: ${came === null ? 'it names its own save by no number' : `that page's own save has not come in ${SAVES_WAIT_MS / 1000} s`}`);
    if (!came || t === null) return;   // (null: the list is held by now)
    for (const k of ['effort', 'account']) if (!states.includes(k)) a.at[k] = t;
    a.waited = !!own; if (data.restartOf) return;   // (its own rule lays them: restartNote)
    const s = savedNoteOf(data.backend || 'claude', String(data.resumeId)), said = savedPicksOf(data.savedPicks); if (!s || !said) return;
    for (const k of ['effort', 'account']) {
      if (said[k] === s.is[k]) continue; if (states.includes(k) || (k === 'account' && (bound || data.keepAccount || !s.is.account))) { delete a.at[k]; continue; }   // (the note says no time of a word that is not the list's)
      data[FIELD[k]] = s.is[k] || undefined; said[k] = s.is[k]; a.at[k] = s.now;
    }
    data.savedPicks = { ...data.savedPicks, ...said };
  }
  const FIELD = { permission: 'permissionMode', effort: 'effort', account: 'accountId' };
  /** THE RUN A RESTART NAMES, with its note as it stands at this moment, and what the restart names of the list as that reads NOW (src/ws-create.js): a wait later, or where the pages had not heard of it yet. What the press itself states stays.
   *  A stricter mode that no run has gone by yet stands over a wider one that a sender names from an older list, and so does any stricter one over that of a page which has no word of its own on the way (`savedPicks.heard`); over one that it has just named over a plan, only where it was picked since that plan began.
   *  WHILE A PLAN STANDS beside the saved mode (row B-4e07) it starts in the plan, whatever its sender knows of it, but where a yes of that very run is later: the run's own where it is in one, else as one picked since. That yes goes along to the new run's note, so the restart behind this one hears of it too. While the
   *  list is held the word of its sender is all there is of it. A page that has just named a mode over that plan says so (`savedPicks.ended`, as at a Resume): the plan is over for this start, whether the list has heard of it or not */
  function restartNote(run, data) {
    const program = data.backend || 'claude', own = String(data.resumeId), list = savedNoteOf(program, own), said = savedPicksOf(data.savedPicks), a = data._savedAsked, states = Array.isArray(data.restartOf && data.restartOf.states) ? data.restartOf.states : [], free = !states.includes('permission');
    const ended = Number((data.savedPicks || {}).ended) || 0, s = list && list.plan && ended > 0 && ended >= list.plan.at ? { ...list, plan: null } : list, b = run && run.permission === PLAN && run.beforePlan, since = !b || !b.laid || (b.wall && !s) ? null : b.wall ? D().savedClock(b.at) : b.at, endedHere = since !== null && ended > 0 && ended >= since;   // (`since`: how old the plan of that run is, where it is the list's; `endedHere`: that page has ended it)
    const goesOn = (note, timed) => { if (a && note) a.goes = { permission: note.permission, ...(timed && (note.at || {}).permission !== undefined ? { at: note.at.permission } : {}), ...(note.yes ? { yes: note.yes } : {}), ...(note.told ? { told: note.told } : {}) }; };   // (row B-4e07: a start that goes on in a plan has gone by nothing that was picked beneath it: the new run's note says of the mode what this one's did)
    if (!s) {   // (held: what the note was told is judged all the same, and a stricter mode it was told of goes over a wider one that a page names. No time is said of it: the wider one may be a press on its way, and the next restart hears of it)
      const told = run && run.saved && run.saved.told, gone = endedHere && !!run.saved && free; if (!gone && run && run.permission === PLAN && said && free && [PLAN, run.saved && run.saved.permission].includes(said.permission)) goesOn(run.saved, false);
      if (a && run && run.permission !== PLAN && run.saved && run.saved.yes) a.yes = run.saved.yes;
      if (!told && !gone) return run; const noted = gone ? { ...judged(run.saved, run.backend, run.permission), permission: null } : judged(run.saved, run.backend, run.permission);
      if (told && said && free && noted.permission === null && inOrder(program, said.permission, told.mode) > 0) { said.permission = told.mode; data.permissionMode = told.mode || undefined; data.savedPicks = said; if (a) delete a.at.permission; }
      return { ...run, saved: noted };
    }
    planNamed(s, said, data);
    const heard = !!said && (data.savedPicks || {}).heard === true;
    const lay = (k) => { if (s.is[k] || (data[FIELD[k]] || '') === said[k]) data[FIELD[k]] = s.is[k] || undefined; if (k === 'permission') data.spawnOriginHint = { ...(data.spawnOriginHint || {}), permissionByHand: !!s.hand }; said[k] = s.is[k]; if (a) a.at[k] = s.now; };
    const over = () => { lay('permission'); if (!a) return; if (s.at.permission === null) delete a.at.permission; else a.at.permission = s.at.permission; };   // (the stricter one goes over a wider one of the sender's, which may be a press on its way: the note is as old as the word it goes by, never as this start, so the next restart hears of the other)
    if (said && a) { if (a.wall) { a.at = Object.fromEntries(Object.entries(a.at).map(([k, t]) => [k, D().savedClock(t)])); a.t = D().savedClock(a.t); delete a.wall;
      // (it lifted in between: what the sender names otherwise than it reads is a press on its way, as with a list that reads, and stands; of the two modes the stricter)
      for (const k of a.hub ? [] : Object.keys(FIELD)) if (said[k] && said[k] !== s.is[k]) delete a.at[k];
      if (free && !('permission' in a.at) && inOrder(program, said.permission, s.is.permission) > 0) over(); }
      for (const k of Object.keys(FIELD)) if ((a.hub || k in a.at) && !states.includes(k) && said[k] !== s.is[k]) lay(k); }
    if (heard && free && said.permission !== s.is.permission && [said.permission, run ? run.permission : ''].some((mode) => inOrder(program, mode || '', s.is.permission) > 0)) lay('permission');   // (that page has no word of its own on the way: what it names is an older list, and the pick it has not heard of is stricter than that mode, or than the one the run goes on in: where nothing was saved, that is the instance's own)
    else if (a && a.waited && !heard && said && free && said.permission !== s.is.permission && inOrder(program, said.permission || (run ? run.permission : ''), s.is.permission) > 0) lay('permission');   // (row B-d14f: that page's own word was waited for and is not in the list: superseded, or refused. A wider one gives way; a stricter one that the page shows stands, whatever the run was in)
    const is = run && run.saved ? noteFollows(run.saved, onItsWay(run, s, own), own, paidIn(run)) : null, left = since !== null && !s.plan && (endedHere || (!s.file.permission && s.at.permission > since));
    const by = judged(is, run && run.backend, run && run.permission), first = by && said ? firstOf(by, s) : null, saved = by && (left || first) ? { ...by, ...(left ? { permission: null } : {}) } : by;   // (`left`, row B-4e07: somebody named a mode since the plan of that run began, the very one beneath it too, or «Default»: that plan is over in the list, and so it is for this start. A settings file that says each one once more is none)
    if (said && free) { if (saved && saved.permission === null && (!endedHere || s.at.permission > since) && inOrder(program, said.permission, s.is.permission) > 0) over(); if (said.permission) data.permissionMode = said.permission; }   // (…and the mode a sender names is the one it says is saved, where one is)
    for (const k of first ? Object.keys(first.saved) : []) if (!states.includes(k)) { const v = first.saved[k]; saved[k] = null; said[k] = v; data[FIELD[k]] = v || undefined; if (k === 'permission') data.spawnOriginHint = { ...(data.spawnOriginHint || {}), permissionByHand: first.hand }; }
    if (said) data.savedPicks = said;
    const stands = !!s.plan && free && !(saved && saved.yes && saved.yes.at > s.plan.at); if (stands || (saved && said && free && run.permission === PLAN && saved.permission === said.permission)) goesOn(is, true);
    if (a && s.plan && free && !stands) a.yes = saved.yes;   // (that run goes on past the plan that stands there by its yes: so does the restart behind this one)
    if (!stands) return saved ? { ...run, saved } : run;
    if (!is) knewTo(a, s.plan); layPlan(s.plan, data); return run ? { ...run, permission: PLAN, ...(saved ? { saved: { ...saved, permission: run.permission === PLAN ? (said || s.is).permission : null } } : {}) } : run;
  }
  /** …of a conversation nobody had spoken to yet, whose run goes by what is saved with the one before it (`takes`): what waited there for the next start (stated-picks `noted`), where nobody said anything of it for this one → {saved: {permission, effort}, hand}, or null. A plan that stood there is no such mode */
  const firstOf = ({ takes, stood }, s) => { const its = takes && !s.plan ? PICKS.stoodBack(stood) : null, keys = Object.keys((its && its.noted) || {}).filter((k) => !s.is[k] && (s.at[k] === null || s.file[k]) && !(k === 'permission' && its.saved.plan)); return keys.length ? { saved: Object.fromEntries(keys.map((k) => [k, String(its.saved[k] || '').trim()])), hand: !!PICKS.byHandOf(its.saved) } : null; };
  /** …a sender that names the plan that stands there says of the saved mode what stands beside it · …and the start is in that plan, picked by hand where that one was */
  function planNamed(s, said, data) { if (s.plan && said && said.permission === PLAN) { said.permission = s.is.permission; data.savedPicks = said; } }
  /** …which has gone by nothing that was picked beneath that plan since it stands (src/saved-mode.js, rule 2) */
  function knewTo(a, plan) { if (a && !a.wall && a.at.permission > plan.at) a.at.permission = plan.at; }
  function layPlan(plan, data) { data.permissionMode = PLAN; data.spawnOriginHint = { ...(data.spawnOriginHint || {}), permission: 'chosen', permissionByHand: plan.hand === true }; }
  /** …AND SO DOES A RESUME (src/ws-create.js), a page's that shows the mode beneath too: it says that one as it is saved, and starts in it. One that names another mode states it; so does one whose page has just named a mode over this very plan, for the list may hear of that after the start
   *  (`savedPicks.ended`: since when the plan had stood that was taken away there). A page that shows no mode at all names none: what it sends is the instance's own (a page from before an update, whose hub has laid the plan beside an empty place since).
   *  A PAGE WHOSE LIST IS AN OLDER ONE names the mode that was saved by then. It says that it has no word of its own on the way about that mode, and that its press named none (`savedPicks.heard`): a stricter one that the list has by now stands over it, as at a Restart. One that names no mode starts in
   *  the instance's default, which that page has laid there already (`blank`: what that one is).
   *  WHILE THE LIST IS HELD what this hub still owes to that conversation is asked in its place (owedNote). A RESUME FLAG TYPED INTO THE EXTRA ARGUMENTS comes with the form of a new session (`filled`, row B-eccc): a mode that form had filled in, and nobody touched, is nobody's word, as one of a page that has none of its own */
  function resumeNote(data) {
    const program = data.backend || 'claude', id = String(data.resumeId), said = savedPicksOf(data.savedPicks), a = data._savedAsked, rows = (data.spawnOriginHint || {}).untouched, filled = data._typedHere === true && Array.isArray(rows) && rows.includes('permission');
    const s = savedNoteOf(program, id) || owedNote(program, id, said ? said.permission : filled ? '' : data.permissionMode); if (!s) return;
    const heard = filled || (!!said && data.savedPicks.heard === true), none = heard || (!!said && !said.permission);   // (`none`: nobody named a mode with this press, or that page shows none as saved, and the one it sends is the instance's own)
    if (heard && (said ? said.permission : '') !== s.is.permission && inOrder(program, s.is.permission || s.blank || '', data.permissionMode || '') < 0) {
      data.permissionMode = s.is.permission || s.blank || undefined; data.spawnOriginHint = { ...(data.spawnOriginHint || {}), permissionByHand: !!s.hand }; if (said) { said.permission = s.is.permission; data.savedPicks = { ...data.savedPicks, ...said }; if (a && !a.wall) a.at.permission = s.now; }
    }
    const ended = Number((data.savedPicks || {}).ended) || 0; if (data._planJudged === true || !s.plan || (ended > 0 && ended >= s.plan.at)) return;   // (`_planJudged`, row B-5418: a member of a team that its lead's mode does not let be in that plan; src/server/inbox-reopen.js)
    planNamed(s, said, data); if (!none && ![PLAN, '', s.is.permission].includes(data.permissionMode || '')) return;
    if (none && said && said.permission !== s.is.permission) { said.permission = s.is.permission; data.savedPicks = said; if (a && !a.wall) a.at.permission = s.now; }
    knewTo(a, s.plan); layPlan(s.plan, data);
  }
  /** …WHAT THE RUNS OF A CONVERSATION THAT HAVE ENDED STILL OWE TO ITS MODE while the list takes nothing: a plan, or another mode, that was pressed in that hold, and what a window was started in. Laid on the mode that the sender shows (`shown`) by the list's own rule, as it will land (landPicks) → a note as
   *  savedNoteOf's, of the mode alone, or null: nothing of it is owed. (A restart needs none: the run it names says itself what it is in) */
  function owedNote(program, id, shown) {
    let row = { permission: shown || '' }, at = 0, owed = false;
    for (const n of endedOwing(D().activeSessions).values()) {
      if ((n.backend || 'claude') !== program || !PICKS.owes(n)) continue;   // (one that was let go of owes nothing: its note has no picks)
      const lands = PICKS.landingOf(n, PICKS.paysOf(n, n.whose)), its = ownIdOf(n) === id ? lands : ((lands && lands.ran) || []).find((x) => x.id === id); if (!its) continue;
      const { permission: mode = '', permissionByHand: hand } = its.config || {}, named = (its.over || []).includes('permission'), t = (its.at || {}).permission || n.createdAt || 1;
      const states = named ? [{ names: mode, hand, at: t }] : !mode || savedMode(row) ? [] : [mode === PLAN ? { plan: true, at: t, ...(hand ? { hand: true } : {}) } : { names: mode, hand, at: t }];
      for (const act of [...states, ...(its.modes || [])]) { owed = true; ({ row, at } = modeAct(row, at, act, (x, y) => inOrder(program, x, y) < 0)); }
    }
    return owed ? { is: { permission: row.permission || '', effort: '', account: '' }, hand: markOf(row), plan: planOf(row), at: { permission: at }, now: Date.now() } : null;
  }
  /** WHAT A RUN WAS IN BEFORE ITS PLAN, as it starts in one (`_beforePlan`, below): what the run was in that this one goes on from (`ended`: its restart, in its own plan), else nobody knows it. One that was asked for by the plan in the list, or that is laid there with this start, is a pressed one; a page's or a settings file's own
   *  «plan», and the instance's, is a value, and no yes uses that one up. While the list is held nobody can tell, and it is taken for a pressed one: its yes is said to the list, where a «plan» that is a value stands by the rule of the list.
   *  A run that was in a plan of its own, and starts again while one stands in the list, is in that one from here on: its yes ends it there */
  function planAtStart(data, { ended = null, birth = false, from = null, at = Date.now() } = {}) {
    if (data.permissionMode !== PLAN) return null; const b = ended && ended.permission === PLAN ? ended.beforePlan : null; if (!b && planOf(from)) return { mode: null, at: planOf(from).at, laid: true };   // (`from`: the settings of the one before it, which it is to have: row B-ea64)
    const s = data.resume && data.resumeId && !data.fork ? savedNoteOf(data.backend || 'claude', String(data.resumeId)) : undefined;
    const value = !!s && !s.plan && s.is.permission === PLAN;   // (a «plan» that is a value in the list, whenever it was picked: what the run before was in is no word any more, and a plan that is left by itself lands on that one, as in a run that began in it)
    if (b && !value) return s && s.plan ? { mode: b.mode, at: Math.max(s.plan.at, !b.laid ? 0 : b.wall ? D().savedClock(b.at) : b.at), laid: true } : b;
    return { mode: null, ...(s && s.plan ? { at: s.plan.at } : stamp(at)), laid: s === null ? typeof D().savedNote === 'function' : s ? !!s.plan : birth };
  }
  function carriesNow() {
    while (carries.length) {
      const [s, from, to, how] = carries[0]; let r = null, failed = false;
      try { r = savedGoesOn(s, from, to, { ...how, late: true }); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${s.backend || 'claude'}:${to}: what was saved with it under its earlier id was not carried — ${cause}`); r = {}; failed = true; }
      if (!r) return;   // still held: at the next notify
      carries.shift(); if (!failed && s._wentOn && s._wentOn.id === to) keepWentOn(s, to, true); if (r.n) console.log(`[picks] ${s.backend || 'claude'}:${to}: what was saved with it under its earlier id went with it, once the list was read`);
    }
  }
  /** …of one that waited: whatever ran it meanwhile takes them into its note, and its record's, as the hub's own word: the window `s`, also where it has gone on since and its note is still that one's, another one that holds it, and a run of it that ended (runOf). A fork that waits for its
   *  first message shows its source's id and is none */
  function savedThere(s, to, config) {
    const active = D().activeSessions, has = (l) => !!l && !!l._savedAtStart && !liveForkPending(l) && (ownIdOf(l) === to || l._savedAtStart.id === to);
    for (const v of endedRuns.get(active)?.values() || []) if (v.saved && v.ids.includes(to)) v.saved = savedByHub(v.saved, to, config);
    for (const l of new Set([s, ...(active?.values?.() || [])])) if (has(l)) {
      l._savedAtStart = savedByHub(l._savedAtStart, to, config);
      if (l.sockName && typeof D().keepStart === 'function') try { D().keepStart(l, { savedAtStart: l._savedAtStart }, l._webuiId || null); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${l.backend || 'claude'}:${to}: its record does not name what was saved with it — ${cause}`); }
    }
  }
  const ownIdOf = (s) => s.claudeSessionId || s.backendSessionId || null;
  /** THE PROGRAM OF A CHAT WENT ON IN ANOTHER CONVERSATION (row B-560b), and its window keeps the id it had (since row B-8656 only where no line of a clear said it; else the window holds the new one: src/server/window-standing.js «a chat»): what a person saved is under that one, and the new one, opened from its
   *  own row later, started in the defaults: a stricter mode was gone. It takes how the old one runs, once, into empty fields; what is changed in the window after that goes along at the store (src/routes/persistence.js alongside).
   *  In a chat a later id is always a new conversation's: the program takes no command there that brings an older one back. Asked at each line of such a run (src/server/stdout/claude-stream-json.js) → did it carry now */
  function savedWentOn(s) {
    const runs = wentOnIn(s), was = s && s._wentOn; if (!runs && was && s._cliSaidId === ownIdOf(s)) keepWentOn(s, null, false);   // (it says the held one again)
    if (!runs || (was && was.id === runs && (was.saved || was.asked || carries.some(([x, , to]) => x === s && to === runs)))) return false;
    if (!was || was.id !== runs) keepWentOn(s, runs, false);
    let r = null; try { r = savedGoesOn(s, ownIdOf(s), runs, { settingsOnly: true, stays: true }); } catch (e) { const cause = errWord(e); s._wentOn = { id: runs, saved: false, asked: true }; console.warn(`[picks] ${s.backend || 'claude'}:${runs}: what was saved with ${ownIdOf(s)} did not go along — ${cause}`); }   // (said once; its record still says it is owed, for the next start of the hub)
    if (!r) return false;
    if (r.n) console.log(`[picks] ${s.backend || 'claude'}:${runs}: its window went on in it from ${ownIdOf(s)}; ${r.n.settings} settings saved with that one went along`);
    keepWentOn(s, runs, true); return !!r.n;
  }
  /** …kept with the window: a start of the hub forgets what the program said, and a pick that a person took away from the new one since must not come back with its next line. That it was carried is written once the list is on disk */
  function keepWentOn(s, runs, saved) {
    const is = s._wentOn = runs ? { id: runs, saved: false, asked: saved } : null;   // (`asked`: carried in this hub's life; `saved`: on disk)
    const keep = () => { try { if (s.sockName && typeof D().keepStart === 'function') D().keepStart(s, { wentOn: is && { id: runs, saved: is.saved } }, s._webuiId || null); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${s.backend || 'claude'}:${runs}: its window's record does not say that it went on in it — ${cause}`); } };
    const landed = D().picksLanded; if (!saved) { keep(); return; }
    const ask = (more) => Promise.resolve().then(() => (typeof landed === 'function' ? landed() : true)).catch(() => false).then((ok) => { if (s._wentOn !== is) return null; if (ok === false) return more ? ask(false) : null; is.saved = true; keep(); return null; });
    ask(true);   // (not on disk: the store writes it again, and is asked once more; then the record says it is owed still)
  }
  /** r15096: the hub's own save is no change by the person — the run's note takes it. (Row B-4e07: a «plan» is said beside the mode, and the note says of the mode what is saved: one that a start stated is none of it, and what was pressed or allowed never comes here) */
  function noteSaved(s, { config, over = [] }) {
    const { permission, ...rest } = config || {}, said = Object.fromEntries(Object.entries(permission === PLAN && !(over || []).includes('permission') ? rest : { ...rest, permission }).filter(([, v]) => typeof v === 'string')), m = toMove.get(s), is = savedNoteOf(s.backend || 'claude', ownIdOf(s));
    const when = Object.fromEntries(Object.keys(said).filter((k) => is && is.at[k] !== null && is.is[k] === said[k]).map((k) => [k, is.at[k]]));   // (as old as the press: one that waited for the list is older than what somebody picked meanwhile)
    if (is && s._savedAtStart) s._savedAtStart = inClock(s._savedAtStart, is);
    if (m && m.to === ownIdOf(s)) { toMove.set(s, { ...m, over: { ...m.over, ...said }, overAt: { ...m.overAt, ...when } }); return; }   // (another move from here on: the landing asked for the one before it does not have this write)
    s._savedAtStart = savedByHub(s._savedAtStart, ownIdOf(s), said, when);
  }
  /** …OF ANOTHER RUN OF THAT CONVERSATION (`l`), whose window it was not pressed in (row B-4e07): what was said before that run knew of the list is no news to it. A mode is, and what is later: it is judged as whatever somebody picked since (noteFollows). Where no time is known it is the hub's own word, but for a mode that is stricter than the run's */
  function noteOther(l, { config, over }) {
    const program = l.backend || 'claude', is = savedNoteOf(program, ownIdOf(l)), knew = (is && l._savedAtStart && inClock(l._savedAtStart, is).at) || {}, timed = (k) => !!is && typeof is.at[k] === 'number' && typeof knew[k] === 'number', runs = (l._permissionMode === PLAN && (l._beforePlan || {}).mode) || l._permissionMode;
    const its = Object.fromEntries(Object.entries(config || {}).filter(([k, v]) => (timed(k) ? k !== 'permission' && is.at[k] <= knew[k] : k !== 'permission' || !(inOrder(program, v, runs) < 0)))); if (Object.keys(its).length) noteSaved(l, { config: its, over });
  }
  /** the conversation a chat's program runs, where its window holds another one and no other window has that one (as wentPairs of src/routes/persistence.js reads it), else '' (row B-560b) */
  const ranNow = (s) => { const id = wentOnIn(s); for (const o of (id && D().activeSessions?.values?.()) || []) if (o && o !== s && !liveForkPending(o) && ownIdOf(o) === id) return ''; return id || ''; };
  // ── A RUN AND ITS «plan» (rows r15159, B-4e07; the rule of the list is PURE src/saved-mode.js) ──
  // A plan is a stretch of a run that a person's yes ends. `_beforePlan` = {mode: what the run was in before it, null = not known; at: since when, in the list's clock (`wall`: in this machine's, for the list was held); laid: the list has it, or is on its way to: a person pressed it in this window, or the window was started
  // in it. Else the agent went into it by itself, or it is a page's or a settings file's own «plan»: a word about this run alone}, kept in the run's record
  /** a moment told by this machine's clock, as the list tells it, where that reads */
  const stamp = (t) => { const d = D().savedClock, at = typeof d === 'function' ? d(t) : null; return typeof at === 'number' ? { at } : { at: t, wall: true }; };
  /** IT BEGINS (src/server/stdout/claude-stream-json.js), `t` = when. One pressed in a plan goes on from what was before that one. (A run that has named no mode yet is a chat with nothing picked, before its first message: held for the one that asks, so that a yes to its plan which leads back to that one is no pick of anybody's) */
  function planBegan(s, { laid = false, t = Date.now() } = {}) { const was = s._beforePlan; s._beforePlan = { mode: s._permissionMode === PLAN ? (was ? was.mode : null) : s._permissionMode || 'default', ...stamp(t), laid }; }
  /** A MODE THAT WAS PRESSED IN THIS WINDOW, as its program says yes to it (`press`: its note, {mode, ts, person}), before the run is said to be in it. «Plan» begins one; any other mode ends the one it is in, and what was before that is over */
  const modeNews = () => { if (typeof D().modeWasSet === 'function') setImmediate(() => { try { D().modeWasSet(); } catch { } }); };   // row B-5418: whom it leads may do no more than it from here on (heard once the run says that mode)
  function modePressed(s, press) { modeNews(); const t = Number(press.ts) || Date.now(), again = s._permissionMode === PLAN && !!s._beforePlan && s._beforePlan.laid === true; if (press.mode === PLAN) planBegan(s, { laid: true, t }); else s._beforePlan = null; return handPick(s, PICKS.pressedMode(press), { t, again }); }   // (`again`: in the very plan that the list has)
  /** …AND IT ENDS, the run goes on in `mode`. `t` = when a person said yes, 0 = nobody did: the run left it by itself, and what the list has stands. A run that had begun in a page's own «plan» lands on that one at its next start (the note names no mode).
   *  Allowed as it was before: the plan is taken away in the list, and the saved mode was never touched (one that lay over another plan with no mode beneath leaves the run's there: src/saved-mode.js `over`). Allowed INTO ANOTHER MODE, or by a mode card that a person accepted (`card`): the run's note keeps the yes and its time; it is said to the list only of a plan that is the list's (主开发 r17747: the agent's own, and a card, speak of this run) */
  function planEnds(s, mode, { t = 0, card = false } = {}) {
    modeNews();
    const was = s._beforePlan, now = t ? stamp(t) : null, since = was && { since: was.at, ...(was.wall ? { sinceWall: true } : {}) }; s._beforePlan = null;
    if (!t) { if (was && was.mode === null && !was.laid) noteIs(s, { permission: null }); return; }
    if (was && was.mode === mode && !card) { if (was.laid) sayMode(s, { asWas: true, mode, ...now, ...since }); return; }
    noteIs(s, { yes: { mode, ...now } }); if (!card && (!was || was.laid)) sayMode(s, was ? { yes: mode, ...now, ...since } : { yes: mode, ...now, unsure: true });
  }
  /** …A YES IS SAID TO THE CONVERSATION THAT PLAN WAS MADE IN TOO, where it was one to a fresh start (row B-8656): the chat has let that one go before its program says which mode it goes on in, and the yes is older than that. Left in its plan that one would start in it for good, though a person had allowed it */
  function saysBefore(s, act) { const left = Number(s._letGoAt) > 0 ? stamp(Number(s._letGoAt)).at : 0, x = left >= act.at ? (s._letGoThreads || []).slice(-1)[0] : null; if (x) owesTo(s, x, 'said', (had) => PICKS.modeOwed(had, act)); }
  /** …what is said of a conversation that this chat holds no more, or never took: owed to it by itself, as by a run that has ended, and laid at once where the list takes it. `picks(had)`: over what is owed to it so already */
  function owesTo(s, cid, what, picks) {
    let owing = endedPicks.get(D().activeSessions); if (!owing) endedPicks.set(D().activeSessions, owing = new Map());
    const of = `${s._webuiId || ''}|${cid}|${what}`, had = owing.get(of); owing.set(of, { endedRun: of, whose: 'own', mode: s.mode, backend: s.backend, claudeSessionId: cid, backendSessionId: cid, _effort: s._effort, _picks: picks(had ? had._picks : null) });
    if (owing.size > RUNS_KEPT) owing.delete(owing.keys().next().value);
    landPicks(`${s.backend || 'claude'}:${cid}`);
  }
  /** A PRESS BY HAND IN A CHAT THAT WAS CLEARED, BEFORE ANYBODY HAS SPOKEN TO THE NEXT ONE (row B-8656). It is a word to that one, and the chat's next start must know of it: a stricter mode, above all. One that the chat holds is spoken to from here on: it is paid, how the one before it was saved to run first, so the press goes over that.
   *  One that it waits for (nobody) has no id to save it under yet: → true, it is owed, in the window's own record, and that one is paid as it is taken (beginsHere, window-standing adopt), or left (pressedLeft) */
  function waitsYet(s) { if (s._nobody) return true; if (s._nextWaits === true) firstPrompt(s._webuiId || null, s); return false; }
  /** …to the one that it waited for and never took: the settings of the one before are laid there already */
  function pressedLeft(s, cid) { const p = PICKS.pressedOf(s); if (!p) return; owesTo(s, cid, 'pressed', () => p); keepPicks(s, { ...PICKS.SAVED }); }
  /** …and a chat that lets the one before go owes nothing any more: what that one is still owed has a note of its own by then (owedLeft, savePicksLeft) */
  function owesNone(s) { if (s._picks) s._picks = { ...PICKS.SAVED }; }
  /** A MODE THAT WAITS FOR THE TURN THAT RUNS (OpenCode, row B-b79a, src/server/stdout/acp-events.js) is said here as it is pressed, and its agent is asked for it later: refused then, it was nobody's word (modeRefused). → what stands of the mode before that press: in the list, and since when (`row`, `of`), or what is owed while that
   *  one is held (`picks`), and the run's own words of it. `had`: of a press that waits already, {was, ts, left}: what stood before that one, where nobody said anything of the mode since */
  function modeStands(s, had = null) {
    const key = ownKeyOf(s), is = key && !PICKS.owes(s) ? savedNoteOf(s.backend || 'claude', ownIdOf(s)) : null, note = s._savedAtStart || null, run = { note: note && is ? inClock(note, is) : note, plan: s._beforePlan || null };
    const was = had && had.was, since = is ? Math.max(is.at.permission || 0, ...[is.plan, is.yes].map((x) => (x ? x.at : 0))) : 0;
    if (was && (was.row ? !is || since <= stamp(had.ts).at : !is && s._picks === had.left)) return was;
    if (!is) return { ...run, picks: s._picks };
    const row = savedWith(key) || {}; return { ...run, row: Object.fromEntries(MODE_FIELDS.filter((f) => row[f] !== undefined).map((f) => [f, row[f]])), of: is.at.permission || 0 };
  }
  /** …AND IT WAS REFUSED: what stood before the first of them stands again, in the list by an act of its own (src/saved-mode.js `undo`: a word that somebody said since stands), and in the run's note, so a stricter mode that a page had picked and that no run has gone by yet is news to the next restart still.
   *  One that was pressed while the list was held, and has landed since, stays: nobody knows any more what stood there */
  function modeRefused(s, { was = null, ts = 0, left = null } = {}) {
    if (!was) return false;
    if (was.row) sayMode(s, { undo: was.row, of: was.of, ...stamp(ts) }); else if (s._picks !== left) return false; else keepPicks(s, was.picks);
    s._beforePlan = was.plan; const its = was.note, now = s._savedAtStart, is = now && now.wall ? savedNoteOf(s.backend || 'claude', ownIdOf(s)) : null, note = now && is && its && !its.wall ? inClock(now, is) : now;
    if (note && its && note.id === its.id && !note.wall === !its.wall) {
      const next = { ...note, permission: its.permission, at: { ...note.at, permission: (its.at || {}).permission }, yes: its.yes, told: its.told };
      for (const o of [next, next.at]) for (const k of ['permission', 'yes', 'told']) if (o[k] === undefined) delete o[k];
      s._savedAtStart = next;
    }
    keepFact(s, { savedAtStart: s._savedAtStart, beforePlan: s._beforePlan || undefined }); return true;
  }
  /** the run's note, with that word of the run itself in it, and in its record */
  function noteIs(s, fact) {
    if (!s._savedAtStart) return; const next = { ...s._savedAtStart, ...fact }; if (!next.yes) delete next.yes;
    s._savedAtStart = next; keepFact(s, { savedAtStart: next });
  }
  function keepFact(s, fact) { if (s.sockName && !s._metaUnread && typeof D().keepStart === 'function') try { D().keepStart(s, fact, s._webuiId || null); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${s.backend || 'claude'}:${ownIdOf(s)}: its record does not name what was said of its mode: ${cause}`); } }
  /** …WHAT IS SAID OF THE MODE THAT IS SAVED, by one act of src/saved-mode.js: into the list, or owed as a change by hand is (handPick) → was it written now */
  function sayMode(s, act) {
    if (!s || s.mode !== 'chat') return false;
    if (act.yes || act.asWas) saysBefore(s, act);
    if (waitsYet(s)) { keepPicks(s, PICKS.modeOwed(s._picks, act)); return false; }
    if (carries.length || endedOwing(D().activeSessions).size) settlePicks();
    const ran = ranNow(s), key = ownKeyOf(s), save = D().savePicks; if (PICKS.owes(s)) { keepPicks(s, PICKS.modeOwed(s._picks, act, { ran })); return false; }
    if (!key || typeof save !== 'function') return false;
    let n = null; try { n = save([{ key, config: {}, over: [], modes: [act] }]); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${key}: what was said of its plan was not saved, it stays owed: ${cause}`); }
    if (n === null) { keepPicks(s, PICKS.modeOwed(null, act, { ran })); return false; }
    keepLanded(s); planListed(s); askLanded(); return n === 1;
  }
  /** …and a plan is as old as the list tells it, once it stands there: its yes ends that one */
  function planListed(s) {
    const b = s._beforePlan, clock = D().savedClock, at = b && b.laid ? (b.wall ? (typeof clock === 'function' ? clock(b.at) : null) : b.at) : null; if (typeof at !== 'number') return;
    let p = null; try { p = planOf(savedWith(ownKeyOf(s))); } catch { return; } const is = p && Math.abs(p.at - at) < 1000 ? p.at : at; if (!b.wall && is === b.at) return;
    const { wall, ...rest } = b; s._beforePlan = { ...rest, at: is }; keepFact(s, { beforePlan: s._beforePlan });
  }
  /** the conversation's own key, once it has its own id (never a fork's source: the question is liveForkPending's — a codex fork keeps the
   *  raw flag for life — never the run's) */
  function ownKeyOf(s) {
    if (!(s.backendSessionId || s.claudeSessionId) || require('../claude-lock-capture.js').liveForkPending(s)) return null;
    try { return D().getSessionKey(s) || null; } catch { return null; }
  }
  function keepPicks(s, picks) { s._picks = picks; try { if (!s._metaUnread && typeof D().keepPicks === 'function') D().keepPicks(s, picks); } catch (e) { const cause = errWord(e); console.warn(`[picks] the record was not written — ${cause}`); } }
  /** which knobs the harness reads back from the conversation's own record (never saved here: that record follows every change) */
  function readsOf(backend) { let st = null; try { st = require('../harnesses').harnessOf(backend || 'claude').store; } catch { st = null; } return { model: typeof (st && st.lastTurnModel) === 'function', effort: typeof (st && st.lastTurnEffort) === 'function' }; }
  /** WHAT IS SAVED WITH A CONVERSATION (Session Properties, a pick of its own) → its settings, or null: none. Of the list as it stands NOW, a change of this moment in it; a list held unread throws `store_unread` (row B-a545: a
   *  branch is held to what its source keeps, src/server/fork-start.js) */
  /** …the account a person picked for it · the one the hub noted there itself (row B-a2bc, stated-picks ⑫) → '' = none, or the list cannot be read */
  const notedWith = (key) => { try { return PICKS.ranAccountOf(savedWith(key)); } catch { return ''; } };
  /** …whoever wrote it there → '' = none, or null: that list cannot be read */
  const accountWith = (key) => { try { return ((savedWith(key) || {}).account) || ''; } catch { return null; } };
  /** row B-a2bc: THE HUB SAVES, OR TAKES OFF, THE ACCOUNT OF A START THAT RUNS NOW (`s`); `dated`: how old that word is (router.savePicks). What stood there before goes into the run's note (`was`): a page that has not heard of this yet still says that one,
   *  and a Restart from it takes it for no pick (src/resume-continuity.js restartCarry) → false: the list takes nothing now */
  function startPays(s, key, account, dated) {
    const was = accountWith(key), save = D().savePicks; let n = null;
    try { n = typeof save === 'function' ? save([{ key, config: { account }, over: ['account'], ...dated }]) : null; } catch (err) { console.warn(`[picks] ${key}: the account of its new run is not saved with it (${(err && err.code) || 'an error'})`); }
    if (n === null) return false;
    if (was !== null && was !== account && s._savedAtStart) s._savedAtStart = { ...s._savedAtStart, was };
    return true;
  }
  /** …A PERSON NAMED THE ACCOUNT OF THIS START AND THE CONVERSATION KEEPS IT: their page alone saved it, and only where it heard that the start stands. As their pick, over whatever stood there: an older pick, VibeSpace's own note, nothing. As old as the press (`at`): what a person picked since, on any page, stands, one whose request comes later too */
  const keepAccount = (s, key, account, at) => startPays(s, key, account, { at: { account: at } });
  /** …AND ONE NOTED THERE THAT GAVE WAY, for it was removed, is taken off again: the new run's own record says from here on who pays. A list that takes nothing now keeps it, and the next start finds it removed again */
  function notedGone(s, key, account) { if (notedWith(key) === account) startPays(s, key, '', { own: true }); }
  /** row B-0848, step two: WHAT IS SAVED WITH CONVERSATION `id`, WHOLE: also what an ended run still owes it, laid first → its settings ({}: none), or null: some of it is on its way there, or the list cannot be read now */
  function savedWhole(program, id) {
    const key = `${program}:${id}`; if (onWayTo(id)) return null; const owed = () => [...endedOwing(D().activeSessions).values()]; if (owed().length) landPicks(key);
    if (owed().some((n) => PICKS.owes(n) && (n.backend || 'claude') === program && ownIdOf(n) === String(id))) return null;
    try { return savedWith(key) || {}; } catch { return null; }
  }
  /** …AN OLDER CONVERSATION GOES ON IN A TERMINAL THAT RUNS ON ANOTHER ACCOUNT, and the record of its last window, which alone says whose it was, goes as soon as a live window shows it: that account is saved with it first, as the hub's own word (stated-picks ⑫), into an empty
   *  field alone → false: the list takes nothing now, and then nobody goes on with it */
  function keepsRan(program, id, account) {
    const save = D().savePicks; try { return typeof save === 'function' && save([{ key: `${program}:${id}`, config: { account, accountRan: account } }]) !== null; } catch (e) { const cause = errWord(e); console.warn(`[picks] ${id}: the account its last window ran on was not saved with it — ${cause}`); return false; }
  }
  /** …the name that a person gave it, '' = none, or it cannot be read now · …and what its team holds it to, as at a Resume (teamResumes): null = it is of none */
  const givenName = (key) => { try { const read = D().userState, v = typeof read === 'function' ? PICKS.ofKey((read() || {}).customNames, key) : ''; return typeof v === 'string' ? v.trim() : ''; } catch { return ''; } };
  const teamHolds = async (key, facts) => (typeof shared.teamStart === 'function' ? shared.teamStart(key, facts) : null);
  function savedWith(key) { const read = D().userState; return typeof read === 'function' ? PICKS.ofKey((read() || {}).sessionConfigs, key) : null; }
  /** A HAND CHANGE of a running conversation (the last one wins): while something is owed it joins that; else it is saved over the pick
   *  before, and one the store cannot take now stays owed. `change` = {model | effort | permission}; `t` = when a mode was pressed: what somebody picked between that press and the program's yes stands (row B-4e07). A «plan» goes beside the saved mode (sayMode).
   *  `typed`: the person's `/model`, which its program confirms in a record of its own: nobody's act is running then, and `by` is whoever typed it (src/server/user-input.js). Never called for a fallback, a limit's step down, a lock's repin or any other switch the hub or the CLI made. */
  /** A MODEL THAT THE PERSON LOCKED in its window, without another one being picked: their own word for that one in its team, as a pick is (nothing saved is another by it) */
  const handLocked = (s, model) => { if (s) teamHears(s, { model: model || null }, { lock: true }); };   // (null: it is locked no more, and what was written down for the lock alone goes with it)
  /** …and what was picked by hand there, in the record of its team (src/server/team-values.js handPicked) */
  function teamHears(s, change, { typed = false, by = null, lock = false } = {}) {
    if (('effort' in change || 'model' in change) && shared.teamActs && shared.teamActs.values) { try { const wrote = () => shared.teamActs.values.handPicked(ownKeyOf(s), change, { s, person: typed || WHO.now().by.kind === 'person', lock }), who = typed && by ? WHO.again(by) : null; if (who) WHO.as(who, wrote, 'typed'); else wrote(); } catch (e) { const cause = errWord(e); console.warn(`[team] a pick by hand was not written into the record of its team — ${cause}`); } }   // (that one's own word stands over what its label says: src/server/team-values.js)
  }
  function handPick(s, change, { t = Date.now(), again = false, typed = false, by = null } = {}) {
    if (!s || !change || s.mode !== 'chat') return false; teamHears(s, change, { typed, by });
    if (change.permission === PLAN) { const b = s._beforePlan; return sayMode(s, { plan: true, ...(again ? { again } : {}), ...(b && b.laid ? { at: b.at, ...(b.wall ? { wall: true } : {}) } : stamp(t)), ...(change.permissionByHand === PLAN ? { hand: true } : {}) }); }
    if ('permission' in change && (s._savedAtStart || {}).yes) noteIs(s, { yes: null });   // (the later word)
    if (waitsYet(s)) { keepPicks(s, PICKS.handChange(PICKS.owes(s) ? s : { mode: s.mode, _picks: { over: [] } }, change, { reads: readsOf(s.backend), at: t })); return true; }
    if (carries.length || endedOwing(D().activeSessions).size) settlePicks();   // what a run before it still owes, or is still to be carried to it, lands first
    const reads = readsOf(s.backend), late = { at: t, ran: ranNow(s) };   // (a change that waits for the list keeps when it was made, and which conversation ran then)
    if (PICKS.owes(s)) { const next = PICKS.handChange(s, change, { reads, ...late }); if (next) keepPicks(s, next); return !!next; }
    const config = PICKS.handConfig(change, reads);   // (empty = taken away: the saved one goes)
    const key = ownKeyOf(s), save = D().savePicks, over = PICKS.knobsIn(config);
    if (!key || typeof save !== 'function' || !Object.keys(config).length) return false;
    let n = null; try { n = save([{ key, config, over, ...('permission' in config ? { at: { permission: t } } : {}) }]); } catch (e) { const cause = errWord(e); console.warn(`[picks] ${key}: a hand change was not saved, it stays owed — ${cause}`); }
    if (n === null) { keepPicks(s, PICKS.lateChange(config, late)); return false; }
    noteSaved(s, { config, over }); keepLanded(s); askLanded();   // (0 = it stood there already)
    return n === 1;
  }

  /** row B-7c5e: MAY A CONVERSATION RUN STILL ON ANOTHER MACHINE than the one a start of it would be on (src/server/boot-restore.js mayRunAt)? For a person's press: that machine is asked first, and waited for `ms` at most (`ask` false: what is known by now) → null | { host, why, run and cwd where it said that it lives } */
  async function runsElsewhere(cid, { hostId = null, by = '', press = false, ms = 8000, ask = true } = {}) {
    const at = () => { try { return (typeof D().runsAway === 'function' && D().runsAway(cid, hostId)) || null; } catch { return null; } };
    if (!at()) return null;
    if (ask && typeof D().askAway === 'function') await soon(Promise.resolve().then(() => D().askAway(cid, { hostId, by, press })).catch(() => null), ms);
    const x = at(); return x && x.host ? x : null;   // (one that names no machine: a survivor of this hub whose files are read, or records not read yet. The start itself looks here)
  }
  /** THE BIRTH GROUP IS A MEMBERSHIP (lane open-task-binds — the owner 2026-10-23: the lanes an automation opened with --task
   *  were in no group's panel, while the agent's own groupsForSession counted the group: two truths). Every live conversation
   *  carrying `_birthBind` is bound through bindConversation once it has its OWN id (a fork waits past its source's: liveForkPending) and is known to have begun by that start (row B-16eb), then
   *  the mark goes — bound, refused (a deleted group), or older than the window — and its record says so (keepStart). An automation's open names who bound it (the same
   *  activity line conversations.bind writes); a window's open writes none (the owner's own bind route writes none). → the
   *  number bound.
   *  row B-34bd: WHO WAS TAKEN OUT IS HEARD HERE FIRST, before any add of this pass: what was done to a conversation while it had no id
   *  of its own (kept under `webui:<id>`) moves to its id, and a terminal whose machine opened a new program carries on the marks of the
   *  thread it ran before (B-7e2d). A person's press holds against a start's own add: that is no failure. */
  function settleBirthGroups() {
    // THE session list's other listeners ride this call (server.js broadcastActiveSessions — its ONE notify point): the proposal
    // card's sweep (lane login-request-card, provide({ onSessionList }) from mounts-plugins-wiring — no line of its own in server.js)
    try { if (typeof D().onSessionList === 'function') D().onSessionList(); } catch (err) { if (!listSaid) { listSaid = true; console.warn(`[conversations] what follows the session list failed (${(err && err.code) || 'an error'}): said once, tried at its next change`); } }
    try { settlePicks(); } catch (e) { const cause = errWord(e); console.warn(`[picks] the stated picks were not settled — ${cause}`); }   // 主开发 r15027: before the Task Group store is asked (a store held unread holds no pick back)
    const active = D().activeSessions; if (active && typeof active.entries === 'function') modesFollow(active);
    if (!active || typeof active.entries !== 'function' || !D().tasks) return 0;
    if (D().tasks.unreadState?.()) return 0;   // THE STORE HELD UNREAD (lane bl-windows): the birth binds WAIT (kept on the sessions) for the lift — never consumed and lost
    if (D().tasks.isRepairing?.()) { if (!settleOwed) { settleOwed = true; D().tasks.whenWhole(() => { settleOwed = false; settleBirthGroups(); }); } return 0; }   // row B-34bd: the lists' one-shot repair reads its records: asked again at its end
    let n = 0, left = 0;
    try { settleTakenOut(active); } catch (err) { console.warn(`[tasks] who was taken out of a Task Group before it had an id did not follow yet (${(err && err.code) || 'an error'})`); }
    copiesKnown(active);
    for (const [id, s] of active.entries()) {
      if (s && !s._birthBind) firstShown(id, s);
      if (!s || !s._birthBind || s._nobody || s._nextWaits) continue;   // (row B-0848: a window that is nobody is paid nothing and spends nothing of what is owed; an own next conversation is paid at its first prompt)
      if (inDoubt(s)) continue;
      const v = birthBindVerdict(s, { forkPending: require('../claude-lock-capture.js').liveForkPending(s) });   // 主开发 r15201: a Codex fork keeps the raw flag for life — its adoption is read, never the flag
      if (!v.bind) continue;
      // row B-16eb: ONLY WHAT THIS START BEGAN JOINS. Not known now: the add waits, the start counts meanwhile, and it is asked on a clock of its own. An older one a person brought back in the
      // window is not added: out of that start, by name, so that every reader hears it from the store's one verdict. Where nothing can tell, the release's rule stands: it is added
      const word = startWord(s), cid = s.backendSessionId || s.claudeSessionId, key = `${s.backend || 'claude'}:${cid}`;
      if (word === 'asking') { settleBegun(id, s).catch(() => { }); continue; }
      const { by, follows, start: first, who, under } = s._birthBind, asked = v.groupIds;   // `first`: a restart goes on with what the start it names owed (task-membership startCarried): that start's own times
      s._birthBind = null;
      if (word !== 'own') s._begunNot = { ...(begunNotOf(s) || { is: word, why: 'before' }), id: cid, groups: word === 'older' ? asked.filter((g) => !D().tasks.lists?.(g, key)) : asked };   // (one that lists it already is no news: a resume names those)
      else if (first && s._begunId !== cid) { s._begunId = cid; keepBegan(s, id); }   // (its own window opened after it: said with the record, so nothing asks that window's time)
      if (word === 'older') {
        for (const g of asked) { try { if (D().tasks.leaveStart?.(g, key)) left++; } catch (err) { console.warn(`[tasks] ${id}: that its conversation is older than its start in ${g} was not kept — ${(err && err.code) || 'an error'}`); } }
        keepStart(s, id);
        continue;
      }
      // 主开发 r15104 (a): the thread this terminal ran before was let go — a group a person took THAT one out of does not take the new one
      // (nor does a group deleted since). Taken out BY THEN: that thread set aside (archived), or taken out later, is its own (row B-34bd)
      if (follows) v.groupIds = v.groupIds.filter((g) => { try { return D().tasks.startStands(g, follows, first ? first.letGo : s._letGoAt); } catch { return false; } });
      for (const g of asked) if (!v.groupIds.includes(g)) { try { D().tasks.leaveStart?.(g, key); } catch { } }   // row B-34bd
      // THE BOOK OF DECISIONS (src/trail.js): it is whoever asked for that start, whose message was over long ago; and where the program of a window goes on with its next thread, nobody asked anew: that one is of the group because the one before it was
      const asker = WHO.again(who) || (follows ? WHO.hub('window-went-on') : WHO.nobody('start'));
      for (const groupId of v.groupIds) {   // int346: every group the create named (new-session-form's taskIds), the same writer each
        try {
          WHO.as(asker, () => TRAIL.saying({ how: 'start', under: !who && follows ? [K.in(groupId, conversationOf(follows))] : under || [] }, () => bindConversation({ webuiId: id }, groupId, by ? { kind: by.key ? 'automation' : 'team', key: by.key } : { kind: 'human', actBy: null },
            { start: first ? first.asked : startAskedAt(s), ...(by ? { note: boundNote(s.backendSessionId || s.claudeSessionId, by), noteSession: by.session || null } : {}), ...(by && by.says ? { says: { ...by.says, by: by.session || null } } : {}) })), '');
          n++;
        } catch (e) {
          if (e.code !== 'taken_out') console.warn(`[tasks] ${id}: its group ${groupId} was not bound — ${e.message}`);
          if (e.code === 'in_other_team') { try { D().tasks.leaveStart?.(groupId, key); } catch { } }   // row B-5418: it is of another team by now, so it was not started in this one either: else both count it
        }
      }
      keepStart(s, id);
    }
    // row B-34bd: a page drew it in the group by its start, and the session list this pass rides names it by its id: the list that holds that id goes first
    if (n || left) { try { D().membersLanded?.(); } catch { } }
    return n;
  }
  /** the book of decisions has a mode, and an answer on a card, under the name that its conversation had then: a new name is told there (src/server/mode-notes.js goesOn) */
  function modesFollow(active) {
    for (const [id, s] of active.entries()) {
      if (!s || s._nobody || s._nextWaits || inDoubt(s)) continue;
      try { if (MODES.goesOn(s, id, () => begunWord(s)) === 'asking') settleBegun(id, s).catch(() => { }); } catch (err) { console.warn(`[conversations] ${id}: what the book of decisions has under its earlier name does not go along (${(err && err.code) || 'an error'})`); }
    }
  }
  /** row B-f7b2: A COPY IN A TERMINAL ON A PAIRED MACHINE MAY LEARN ITS OWN CONVERSATION LATE, and was served under its window's name until then (src/claude-lock-capture.js neverTold). What stands under that name goes on
   *  with the conversation (src/server/window-standing.js copyKnownIn), once, and ONLY WHERE THAT ONE IS KNOWN TO HAVE BEGUN IN THIS WINDOW, by its program's start (`_copyOwn`: claude-there.js): an older one that somebody brought back in it, one begun elsewhere since, or one that nobody
   *  can tell gets nothing of it. Not known now: asked here (settleBegun has its own bound). A window whose program went on since has given that name to the conversation it left */
  function copiesKnown(active) {
    const { goneOn } = require('../window-standing.js');
    for (const [id, s] of active.entries()) {
      const cid = s && s.host && s.mode !== 'chat' && claudeRun(s) && s._copyOwn === true ? addressableId(s) : null;
      if (!cid || COPY_KNOWN.has(s) || goneOn(s) || inDoubt(s)) continue;
      const word = begunWord(s);
      if (word === 'asking') settleBegun(id, s).then((own) => { if (own === cid && active.get(id) === s) copiesKnown(active); }).catch(() => { });
      if (word !== 'own') continue;
      try { if (D().copyKnown?.(id, cid) === true) COPY_KNOWN.add(s); } catch (err) { console.warn(`[conversations] ${id}: what stands under its window's name did not go on with its own conversation yet (${(err && err.code) || 'an error'})`); }
    }
  }
  /** WHAT A START OWES IS IN ITS SESSION'S RECORD (row B-16eb, S1): written when it changes, and only once the groups' own list is on disk — a hub that ends between the two still
   *  owes the add, and says it again (a second add of a member is none, and nobody taken out since comes back by it) */
  function keepStart(s, id) {
    const keep = () => { try { if (s.sockName && typeof D().keepStart === 'function') D().keepStart(s, { startOwes: s._birthBind || null, begunNot: s._begunNot || null }, id); } catch (err) { console.warn(`[tasks] ${id}: what its start owes its Task Groups is not in its record (${(err && err.code) || 'an error'}); a restart asks again`); } };
    const tasks = D().tasks;
    if (tasks && typeof tasks.persisted === 'function') tasks.persisted((saved) => { if (saved !== false) keep(); }); else keep();
  }
  /** …that its conversation began by its start, with the record */
  const keepBegan = (s, id) => { try { if (typeof D().keepBegun === 'function') D().keepBegun(s); } catch (err) { console.warn(`[conversations] ${id}: that its conversation began here is not in its record (${(err && err.code) || 'an error'}); a restart asks again`); } };
  /** …a flag of the program's own brought an older conversation back in a window that owes no group: the first id it shows is that one's (begunNotOf: a null id), the next its own */
  function firstShown(id, s) { const cid = s._begunNot && s._begunNot.id === null ? addressableId(s) : null; if (cid) { s._begunNot = { ...s._begunNot, id: cid }; keepStart(s, id); } }
  /** …one group more is owed (a fork's other groups, posted by a page whose create could not carry them: task-groups-wiring startAdd) */
  function startGains(s, id, g) { if (s && s._birthBind) { s._birthBind = { ...s._birthBind, groupIds: [...new Set([...(s._birthBind.groupIds || [s._birthBind.groupId]), g])] }; keepStart(s, id); } }
  /** a person, or an agent, put the conversation of window `s` in group `g`, or took it out: the start owes that add no more */
  function startEnds(s, id, g) {
    if (!s || !s._birthBind || !(s._birthBind.groupIds || [s._birthBind.groupId]).includes(g)) return;
    s._birthBind = birthBindWithout(s._birthBind, [g]); keepStart(s, id);
  }
  /** (above) one pass over the live conversations: nothing is asked of the store where nothing waits (earlyKeys: once a revision). What was done to a
   *  terminal BETWEEN two programs, under its `webui:<id>`, is heard before the marks of the program before are carried on: a person who put it back meant it.
   *  row B-16eb: a window a person put in a group before it had an id is that group's by the conversation it begins: the entry moves to that one, waits while it is asked whose it is,
   *  and brings no older one in: it leaves the list, and the window's record keeps that it was put there (`put`); but for a window known older before its id by a flag of its start, whose conversation is the one meant. Who was taken out moves in every case: out is the safe side */
  function settleTakenOut(active) {
    const tasks = D().tasks;
    if (typeof tasks.leftFollows !== 'function' || typeof tasks.earlyKeys !== 'function') return;
    // row B-3a0a: a fork whose window ended while it waited is no conversation, and none will come of it: its own name leaves the lists (one this hub has not seen wait stays: a start restores its windows one by one)
    const waited = WAITED.get(active); WAITED.set(active, new Set([...active].filter(([id, s]) => liveForkPending(s) || (!(s.backendSessionId || s.claudeSessionId) && !!tasks.teamsWith?.(`webui:${id}`).length)).map(([id]) => id)));   // (row B-5418: …and so does one of a team that ends before its first message, its lead too: a name that nobody has any more would lead)
    for (const early of [...tasks.earlyKeys()]) {
      if (waited && waited.has(early.slice('webui:'.length)) && !active.has(early.slice('webui:'.length))) { tasks.dropEarly(early); continue; }
      const id = early.slice('webui:'.length), s = active.get(id), own = s && !liveForkPending(s) ? s.backendSessionId || s.claudeSessionId : null;
      if (!own) continue;
      // (known older from the create, by a flag: whoever put it there meant that one, and no other could be meant)
      const word = begunWord(s), moves = word === 'own' || word === 'cannot' || s._begunNot?.id === null, held = word === 'cannot' ? tasks.earlyGroups(early) : [];   // `held`: said on its row there too, that nothing can tell
      if (moves) require('./grants-store.js').store().trail.renamed(early, own, { rule: 'id-known' });   // the book of decisions: what stands under the window's name is this conversation's
      tasks.rekeyConversation(early, `${s.backend || 'claude'}:${own}`, { members: moves }).tell();
      if (word === 'asking') { settleBegun(id, s).catch(() => { }); continue; }
      const put = moves ? held : tasks.dropEarly(early, { rule: 'not-begun-here' });
      if (put.length) { const not = begunNotOf(s) || { is: 'older', why: 'before', groups: [] }; s._begunNot = { ...not, id: own, put: [...new Set([...(not.put || []), ...put])] }; keepStart(s, id); }
    }
    for (const [id, s] of active.entries()) {
      const gone = Array.isArray(s._letGoThreads) ? s._letGoThreads[s._letGoThreads.length - 1] : null;
      if (!gone || liveForkPending(s) || s._nobody || s._nextWaits || s._home) continue;   // (row B-0848: a window that is nobody carries nothing on, nor does a next conversation before its first prompt · `_home`: it went on with an OLDER one, whose groups are its own: what a person took the one before it out of says nothing of it)
      const own = s.backendSessionId || s.claudeSessionId, key = own ? `${s.backend || 'claude'}:${own}` : `webui:${id}`;
      if (LEFT_FOLLOWED.get(s) === key || inDoubt(s)) continue;
      if (own !== gone) tasks.leftFollows(`${s.backend || 'claude'}:${gone}`, key, s._letGoAt, { byPress: s._letGoOlder === true });   // …of a thread that was older than the window: what somebody pressed, never the mark that says it was older
      // row B-5418: …and its place in a team goes along (主开发 r18288), to a conversation that began in this window alone. While it is asked whether this one did, the pass comes again
      const from = `${s.backend || 'claude'}:${gone}`; if (own && own !== gone && tasks.teamsWith?.(from).length) {
        const word = begunWord(s); if (word === 'asking') { settleBegun(id, s).catch(() => { }); continue; }
        if (word === 'own') try { if (tasks.placeMovesOn(from, key, { clearedAt: Number(s._letGoAt) || 0 }).length) D().teamActs?.sharesFollow?.(); } catch (err) { console.warn(`[tasks] ${id}: the place in a team did not go along with its window yet (${(err && err.code) || 'an error'})`); continue; }
      }
      LEFT_FOLLOWED.set(s, key);
    }
  }

  /** END. The ws case hands its frame and its reply (`killed`); without a reply the answer is returned. */
  // lane end-obeys-verdict (majordomo piece 3) — TERMINATE SAYS WHO: the session's facts are taken BEFORE the kill (the kill
  // body deletes its meta) and its kept record is written AFTER it, once the session has left the live map (boot-restore
  // keepEnded) — around the kill body, never inside it. A person's Terminate: kind person; an agent's admitted end: kind agent, its
  // KEY's id and name (the one end record's contract, 主开发 14:51Z). The facts a resume needs come from ONE bounded read of the
  // wrapper's sidecar before the kill (boot-restore endFactsBefore, at most a second — a Terminate never waits longer).
  const keptMetaOf = (s, id) => require('./boot-restore.js').keptMetaOfSession(s, id);   // ONE builder (B-882d: an exit after the vendor's error keeps the same fields) — THE NAME LADDER rides it
  const endedByOf = (by) => {
    // B-87fd, the pool's restart (主开发 r5961): the hub's own end before its resume is a RESTART's record — never a person's Terminate, so a
    // start after it offers the conversation and a delivery may wake it if its resume never came
    if (by && by.kind === 'pool') return { kind: 'restart', actorId: 'pool-restart', name: null };
    if (by && by.kind === 'team') return { kind: 'agent', actorId: by.sessionKey || null, name: by.name || null, ...(by.forced === true ? { forced: true } : {}) };   // row B-5418: whoever may in its team ended it, never the person: so the team may bring it back
    if (!(by && by.kind === 'automation')) return { kind: 'person', actorId: null, name: null, ...(by && by.proposedBy && by.proposedBy.key ? { proposedBy: { key: String(by.proposedBy.key).slice(0, 200), name: by.proposedBy.name ? String(by.proposedBy.name).slice(0, 120) : null } } : {}) };   // a person's sign-in handle is never stored as the actor's id (must 5); lane login-request-card (the cure's law 12): the proposal card's press names its proposer beside the person
    let name = null; try { name = typeof D().keyNameOf === 'function' ? D().keyNameOf(by.key) || null : null; } catch { name = null; }
    return { kind: 'agent', actorId: by.key || null, name, ...(by.forced === true ? { forced: true } : {}) };   // forced: «ended mid-task by …»
  };
  async function keepEndedAfter(before, by) {
    if (!before || typeof D().keepEnded !== 'function') { try { if (before) D().keepSettles?.(before.sock); } catch { } return null; }
    const live = D().activeSessions;
    if (live && typeof live.has === 'function' && live.has(before.id)) { try { D().keepSettles?.(before.sock); } catch { } return null; }   // the kill did not take it: nothing ended (its keep's hold given back)
    try { return await D().keepEnded(before.sock, before.meta, endedByOf(by), before.facts || null); } catch { return null; }
  }
  const beforeOf = async (id) => {
    const live = D().activeSessions; const s = live && typeof live.get === 'function' ? live.get(id) : null;
    if (!s || !s.sockName) return null;
    // (row B-eccc: a run that a typed flag began, closed while nothing says yet that it found that conversation, leaves no record of its own. Where the one that stands of it would let a waiting delivery start it (a restart's), this end is written on that one, which keeps its folder, its account and the dates of its own run: `lastRan`)
    let stands = null; if (typedRun.unproven(s)) { const DW = require('../delivery-wake.js'); try { stands = await require('./boot-restore.js').keptRecordOf(endKey(s.backend, s.backendSessionId || s.claudeSessionId)); } catch { stands = null; } if (!stands || !DW.endedRule(DW.endedHow(stands.meta)).ok) return null; }
    const of = stands ? stands.meta : s;   // (…its machine and its mode too: what is read of the run before its end is read of the one that record is of)
    let facts = (stands && of.endFacts) || null; if (!facts) try { facts = typeof D().endFactsBefore === 'function' ? await D().endFactsBefore(of, stands ? of.webuiSessionId : id) : null; } catch { facts = null; }
    return stands ? { id, sock: stands.sockFile, meta: { ...stands.meta, lastRan: require('./boot-restore.js').lastRanOf(stands) }, facts } : { id, sock: s.sockName, meta: keptMetaOf(s, id), facts };
  };
  // 主开发 r16687 (d): AN END THAT WAS REFUSED — the conversation's machine sent no stop, or did not confirm one (or could not be asked) and that it is
  // owed could not be written (ws-handler endSessionBody's three reasons). The row stands and its program may run on: said by that name, never «no live conversation»
  const END_REFUSED = {
    'no-birth': ['no_birth', 'its machine holds no record of when that process started, so no stop was sent — it may still run there; a person can end it on that machine'],
    'not-read': ['not_read', 'its machine could not prove that the process there is this conversation\'s, so no stop was sent — it may still run; end it again, or a person can end it on that machine'],
    'not-confirmed': ['not_confirmed', 'its machine did not confirm the end or could not be asked, and that it is still owed could not be written on this hub — it may still run there; end it again'],
  };
  const endRefusedOf = (a, id) => { const r = a && a.ok === false ? END_REFUSED[a.reason] : null; return r ? { ...refusal(r[0], r[1]), sessionId: a.resolvedId || id } : null; };
  // row B-ce17 (d): AN END THAT FOUND NO CONVERSATION — it had ended by itself before this end was done. «Not found» with its true words, never a done end; `unconfirmed`:
  // its machine was asked and did not say that the program is gone
  const endGoneOf = (a, id) => (a && a.type === 'killed' && a.ok === false && a.reason === 'not-found' ? { ...refusal('not_found', a.unconfirmed ? 'it had ended by itself before this end was done, and its machine did not confirm that its program is gone — it may still run there' : 'it had ended by itself before this end was done'), sessionId: a.resolvedId || id || null, ...(a.unconfirmed ? { unconfirmed: true } : {}) } : null);
  // …one that ended it with processes that are not proven gone (B-318f)
  const mayStill = (a) => `${(a.pids || []).length} of its processes may still run (pid ${(a.pids || []).join(', ')}) — the hub looks again for two minutes`;
  // …and one that ended it, its machine not confirming (or not asked yet) that its program is gone: done, with that word beside it
  const doubtOf = (a) => (a && a.unconfirmed ? { unconfirmed: true, why: 'it is ended here, but its machine did not confirm that its program is gone — it may still run there' } : {});
  // B-c134 cure: `endTree` — the end also ends what the conversation left running in the background (a person's Terminate, an
  // archive); an automation key's own kill frame never asks it (the verb decides: the archive verb does, the end verb does not)
  async function endConversation(target, by, { reply = null, endTree = false, keepFiles = false } = {}) {   // keepFiles: r11718 U2 — a move's end (its judge removes them)
    if (typeof D().endSession !== 'function') return refusal('not_ready', 'the end path is not wired yet');
    if (by && SPEC.UNPRESSED.includes(by.kind)) {
      const t = SPEC.targetVerdict(target); if (!t.ok) return t;
      const hit = liveOf(t.target);
      if (!hit) return refusal('not_found', 'no live conversation by that id');
      const before = await beforeOf(hit.id);
      const answers = [];
      if (before) { try { D().keepBegins?.(before.sock); } catch { } }   // 主开发 r13622 H1: its keep held from BEFORE the kill (the kill leaves the live map first)
      await D().endSession({ sessionId: hit.id }, { reply: (m) => answers.push(m), actBy: SPEC.actByOf(by), endTree: endTree === true });
      const a = answers[answers.length - 1] || null;
      if (a && a.ok) await keepEndedAfter(before, by); else if (before) { try { D().keepSettles?.(before.sock); } catch { } }
      // B-318f (主开发 r8920 (3)): ended, but not every process of it is proven gone — said as that (the pids alone), never «not found»;
      // the hub keeps its row and looks again
      if (a && a.reason === 'not-proven-gone') return { ...refusal('not_proven_gone', `the conversation was ended, but ${mayStill(a)}`), sessionId: hit.id, pids: a.pids || [] };
      // 主开发 r8995 (B-318f's full round (a)): an end that broke after its mark is said by name, never «not found»
      if (a && a.reason === 'end-broke') return { ...refusal('end_broke', 'the end broke partway — some of its processes may still run; end it again'), sessionId: hit.id };
      return a && a.ok ? { ok: true, sessionId: hit.id, ...doubtOf(a) } : endRefusedOf(a, hit.id) || endGoneOf(a, hit.id) || refusal('not_found', 'no live conversation by that id');
    }
    // the session the kill body will end: the id as sent, else (a stale page id) the live session that ADDRESSES the conversation. Never that for a For-you
    // proposal's press (round 690): it judged the run in ONE window, and where that is gone the one that shows the conversation now is a run somebody started since
    const press = !!(by && by.proposedBy && by.proposedBy.key);
    const live = D().activeSessions;
    let eid = target && target.sessionId && live && typeof live.has === 'function' && live.has(String(target.sessionId)) ? String(target.sessionId) : null;
    if (!eid && !press && target && target.backendSessionId && live && typeof live.entries === 'function') for (const [k, es] of live.entries()) if (require('../claude-lock-capture.js').addressableId(es) === target.backendSessionId) { eid = k; break; }
    const before = eid ? await beforeOf(eid) : null;
    const said = [];   // 主开发 r9058 (3): the end's own answers, read below (the caller's reply still hears each)
    if (before) { try { D().keepBegins?.(before.sock); } catch { } }   // 主开发 r13622 H1: its keep held from BEFORE the kill (the kill leaves the live map first)
    const r = await D().endSession(press ? { sessionId: target && target.sessionId } : target, { reply: (m) => { said.push(m); if (typeof reply === 'function') reply(m); }, actBy: SPEC.actByOf(by), endTree: endTree === true, keepFiles: keepFiles === true });
    await keepEndedAfter(before, by);
    // (r6039 (1), 主开发 r6083 THE MUST) a PERSON's end, live or not, is noted with its time under EVERY name it came by — the frame's own
    // SERVER id (the page's Terminate sends that alone: the card, the taskbar, a window's close) and the conversation's backend id where it
    // is known — for a pool's restart whose window it falls in. Only a person's: an agent's or an automation's end is not honoured there
    // (主开发 r6166 (3)) …and only an end that came from a PERSON's PAGE (the mark the other person-only doors read: personOfUpgrade's), or the
    // For-you proposal's press (its proposer named): never any frame on the socket. The press's endTree rides the note (r6166 (2))
    if (by && by.kind === 'human' && (by.personPage === true || press)) {
      // …a press that FOUND NOTHING ended nothing: noted under the window it named alone — the conversation may run anew by now, in a run this person did not end (r16865)
      const ids = press && endGoneOf(said[said.length - 1], eid) ? [target && target.sessionId] : [target && (target.sessionId || target.webuiId), target && target.backendSessionId, before && before.meta ? (before.meta.claudeSessionId || before.meta.backendSessionId) : null];
      // 主开发 r13676 (1): a fork whose own id never came holds its SOURCE's id — its end is noted under no id of the source: not the meta's,
      // nor a frame's that names the same (the page's frame names the server id alone; a press may name the card's conversation). A pool
      // restart of the source inside the note's window would read the fork's end as the source's (personEndDuring)
      const borrowed = before && before.meta && require('../claude-lock-capture.js').restoredForkPending(before.meta) ? (before.meta.claudeSessionId || before.meta.backendSessionId) : null;
      if (borrowed) for (let i = 0; i < ids.length; i++) if (ids[i] === borrowed) ids[i] = null;
      if (ids.some(Boolean)) noteGoneEnd(ids, endedByOf(by), { kind: 'human', actBy: typeof by.actBy === 'string' ? by.actBy : null, personPage: true, ...(by.proposedBy && by.proposedBy.key ? { proposedBy: by.proposedBy } : {}) }, endTree === true);
    }
    // 主开发 r9058 (3): an end that BROKE after its mark is said on this road too, by name — the For-you proposal's press counts it as not
    // ended (its card says why), never as «terminated»; as the automation branch above says it
    const a = said[said.length - 1] || null;
    if (a && a.type === 'killed' && a.reason === 'end-broke') return { ...refusal('end_broke', 'the end broke partway — some of its processes may still run; end it again'), sessionId: a.resolvedId || eid || null };
    // 主开发 r16690: …and so is an end its machine REFUSED (END_REFUSED above): the conversation stands, so its proposal stays open with that name
    const refused = endRefusedOf(a, eid) || endGoneOf(a, eid);   // …and one whose conversation had ended by itself is told as that (row B-ce17)
    if (!refused && a && a.type === 'killed' && a.ok && a.unconfirmed) return { ok: true, sessionId: a.resolvedId || eid || null, ...doubtOf(a) };
    if (a && a.type === 'killed' && a.reason === 'not-proven-gone') return { ok: true, sessionId: a.resolvedId || eid || null, unconfirmed: true, pids: a.pids || [], why: `it is ended here, but ${mayStill(a)}` };   // …and one with processes not proven gone, as a key hears it (round 690)
    return refused || r;
  }
  /** (r6039 (1), r6083) did a person's end reach this conversation at or after `since` — found by EITHER name, the conversation's backend
   *  id or its server id `id` (the page's frame names that alone)? Then the note is used up ONCE, under every name; `keep` (the default)
   *  keeps THAT person's record for this stop from the session the restart ended (an end outranks the restart's record). → the note
   *  ({at, endedBy, by}) or null */
  async function personEndDuring(s, id, since, { keep = true } = {}) {
    const names = [s ? (s.claudeSessionId || s.backendSessionId) : null, id].filter(Boolean).map(String);
    const e = names.map((k) => _goneEnds.get(k)).filter((x) => x && x.at >= since).sort((a, b) => b.at - a.at)[0] || null;
    if (!e) return null;
    for (const k of e.keys) if (_goneEnds.get(k) === e) _goneEnds.delete(k);
    if (keep && s && s.sockName && typeof D().keepEnded === 'function') { try { await D().keepEnded(s.sockName, keptMetaOf(s, id), e.endedBy, null); } catch { } }
    return e;
  }

  /** INVITE INTO AN AGENT GROUP — the groups engine's invite, the inviter `by.cid` (a member of the group, as for its own
   *  `vibespace-msg group invite`). The route hands its own engine and options (byte-identical). */
  async function inviteToGroup(group, members, by, { ge = null, context = '', quiet = false, mayWake = null, consent = null } = {}) {
    const eng = ge || (typeof D().groupsEngine === 'function' ? D().groupsEngine() : null);
    if (!eng || typeof eng.invite !== 'function') return refusal('groups_off', 'agent groups are not available on this instance');
    if (by && by.kind === 'automation') {
      const g = SPEC.groupVerdict(group); if (!g.ok) return g;
      const m = SPEC.membersVerdict(members); if (!m.ok) return m;
      if (!by.cid) return refusal('bad_by', 'an invite is made by a conversation of the group — this key\'s subject has none');
      return eng.invite({ by: by.cid, group: g.group, members: m.members, context, quiet, mayWake, consent });
    }
    return eng.invite({ by: by && by.cid, group, members, context, quiet, mayWake, consent });
  }

  /** THE STORE HELD UNREAD (lane bl-windows): the task store's refusal words while it is held (else null) — the verbs ask it first */
  const tasksUnread = (act) => { const t = D().tasks; return t && typeof t.unreadRefusal === 'function' ? t.unreadRefusal(act) : null; };
  /** the deferred-save census (lane lg-store-writes): a bind's store AS IT IS NOW on disk — the task store's own bounded wait; a store
   *  without one (a suite's stand-in) answers true. → Promise<boolean> */
  function bindLanded() { const tasks = D().tasks; return tasks && typeof tasks.persisted === 'function' ? Promise.resolve(tasks.persisted()).then((v) => v !== false, () => false) : Promise.resolve(true); }
  /** B-2083 unit A: THE POOL PIN — the person's pin road as its owner hands it over (src/server/account-usage-routes.js `pin`: the ONE
   *  writer, engine.setConversationPin, then the session list's broadcast — the route's own two calls); `guard(memberId)` is asked
   *  for a member of the conversation's own pool before anything is written. Not handed over yet ⇒ not_ready by name. */
  function pinConversation(webuiId, memberId, { by, guard = null } = {}) {
    const fn = D().pin;
    return typeof fn === 'function' ? fn(webuiId, memberId, { by, guard }) : refusal('not_ready', 'the pool engine has not handed over its pin writer yet — try again in a moment');
  }
  /** conversations.pin's money fact: THE spend guard's ONE reader of a member's paid usage (overageFor) — null when none is wired. */
  function memberOverage(memberId) {
    const g = D().spendGuard;
    try { return g && typeof g.overageFor === 'function' ? g.overageFor(memberId) : null; } catch { return null; }
  }
  /** DID THREAD `threadId` BEGIN IN THE TERMINAL `sid` OF A PAIRED MACHINE? Codex alone, the one program whose id shows in a terminal there: its id's time against the open's, as that
   *  machine's agent says it, both by that machine's own clock (this one's may be minutes off). It stands here, with the one who asks: the store of Codex threads rides the
   *  machine's agent, and the rule it asks would bring the hub's own files along. The agent says when it opened that terminal beside EVERY state of its answer (row B-16eb): the thread this
   *  window shows may have come by another road (a machine with no process file system names none); where it names another thread, nothing is told of this one. → true · false · null: not known (no link); `because(kind)`: why nothing will tell */
  async function deviceThreadBegan(dm, sid, threadId, { because = () => { }, kept = 0, opened = () => { } } = {}) {
    if (!dm || typeof dm.codexOwnThread !== 'function') return null;
    let a = null; try { a = await dm.codexOwnThread(sid); } catch (e) { if (e && e.code === 'host_needs_daemon') { because('agent-older'); return null; } throw e; }
    if (!a || typeof a !== 'object') return null;
    if (a.openedAt === undefined) { because('agent-older'); return null; }        // an agent of before that field
    const said = Number(a.openedAt) > 0 ? Number(a.openedAt) : 0, at = said || (a.state === 'not-held' ? Number(kept) || 0 : 0); if (said) opened(said);
    if (!at) { because('not-held'); return null; }   // …it holds no terminal of that name: not opened yet, after a restart of VibeSpace or of that machine's link (settleBegun waits BEGUN_UNHELD_MS for it) — or one that came back to a held program, whose start nobody here had heard
    if (a.state === 'own' && a.threadId !== threadId) return null;   // …its program holds another thread now: the hub hears of that one by its own road, and this id is told by nothing here
    const began = begunSince(threadId, at); if (began === null) because('no-time'); return began;
  }
  /** …AND THE SAME OF A CLAUDE TERMINAL THERE (row B-8656), whose id carries no time: that machine names the conversation its program runs and judges it by the file its program writes (claude-lock-rule beganSince); an answer about another one tells nothing of this → as above */
  async function deviceClaudeBegan(id, s, cid, because = () => { }) {
    const a = await askedThere.once(id, s); if (!a || a.passing || a.state === 'away') return null;   // (when «I hold no such terminal» is that machine's last word is said by one rule for all who ask: claude-there.js `believed`)
    if (a.state === 'not-held') { because('not-its-terminal'); return null; }
    if (a.state === 'no-procfs' || a.state === 'agent-older') { because(a.state); return null; }
    if (a.state !== 'own' || a.cid !== cid) return null;
    const began = require('./claude-there.js').beganBy(a, s); if (began === null && a.why) because(a.why, a.at); return began;
  }
  /** WHEN THAT MACHINE STARTED THIS WINDOW'S PROGRAM, by its own clock, kept with the window's record the first time an answer says it (the witness of its thread asks from the start:
   *  codex-session-store deviceOwnThreadAsk; a word of its own in the record, no add waits for it). Row B-fb3d: a paired terminal's program outlives its link and a restart of VibeSpace, and the terminal that comes back to it goes out with no id:
   *  a Codex terminal's machine answers «not-held» from then on, for as long as that program runs, and an older conversation brought back in it by then would be told by nobody (a Claude terminal's program is found again by its holder's mark, r17919) */
  function openedThere(id, s, at) {
    if (!s || !s.host || !(Number(at) > 0) || s._openedThere) return;   // (the first answer's stands for as long as that program runs: forgetOpened. One that came back is told by the date of its holder's mark from then on, a moment earlier: src/claude-lock-rule.js markRoot)
    s._openedThere = at;
    try { if (s.sockName && typeof D().keepStart === 'function') D().keepStart(s, { openedThere: at }, id); } catch (err) { console.warn(`[tasks] ${id}: when its machine started its program is not in its record (${(err && err.code) || 'an error'}); a restart reads its machine again`); }
  }
  /** …who hears that time of ONE question, asked as it goes out: an answer that comes once a new program was opened in the window speaks of the program before it, and is let go (as the witness lets its thread go: codex-session-store noteProgramOpened) */
  function openedSince(id, s) {
    const { programsOpened } = require('../codex-session-store.js'), then = programsOpened(s);
    return (at) => { if (programsOpened(s) === then) openedThere(id, s, at); };
  }
  /** does a Task Group wait for the answer: an add the start owes, or an entry under the window's own name */
  const groupWaits = (id, s) => { try { return !!s._birthBind || putEarly(id); } catch { return !!s._birthBind; } };
  /** …the second of the two alone: somebody put the window in a group before it showed an id (a restart carries no such entry on) */
  const putEarly = (id) => !!(D().tasks && D().tasks.earlyKeys?.().has(`webui:${id}`));
  /** …or a pick the start stated (row B-4480), or what was ticked for its conversation (row B-604a) */
  const waited = (id, s) => PICKS.asksWhose(s) || TICKS.owes(s) || groupWaits(id, s);
  /** DID THIS WINDOW'S START BEGIN THE CONVERSATION IT SHOWS (round 572), where begunIdOf cannot tell: asked where the facts live, one ask at a time for an id. A paired machine's own agent says it for a
   *  terminal there, the transcript for an id its lock told. FOUR OUTCOMES (row B-16eb, 主开发 r16470 S3), each heard by the birth pass:
   *    its own           kept with the record (`begunId`), so a restart knows it
   *    older             kept too (`begunNot`), that for good
   *    not known now     a fact is on its way (a link down, a walk out, a terminal not opened again yet): asked again, on a clock of its own where a group waits for it (BEGUN_LADDER_MS), else a minute later at the soonest
   *    cannot be known   decided once, from the answer's own shape (`because`), kept, never asked again, said once
   *  `now`: a prompt asks at once. → Promise of the id, or null (an older conversation's, or not known) */
  function settleBegun(id, s, { now = false } = {}) {
    const cid = addressableId(s), known = begunIdOf(s), was = s && BEGUN_ASKS.get(s), same = !!(was && was.cid === cid);
    if (known !== undefined) return Promise.resolve(known);
    if (begunNotOf(s)) return Promise.resolve(null);
    if (same && (!was.again || (Date.now() < was.again && !(now && Date.now() >= was.at + BEGUN_PROMPT_MS)))) { if (was.again && !was.timer && waited(id, s)) later(id, s, was); return was.p; }
    if (same && was.timer) clearTimeout(was.timer);
    const ask = { cid, again: 0, at: 0, tries: same ? was.tries : 0, said: same && was.said, moved: same ? was.moved : null, unheld: same ? was.unheld : 0, timer: null, p: null }; let kind = null, unheld = false;
    const because = (k, at) => { if (k === 'not-held') { unheld = true; ask.unheld = ask.unheld || Date.now(); if (Date.now() - ask.unheld >= BEGUN_UNHELD_MS) kind = 'not-its-terminal'; } else if (k !== 'birth-moves') kind = k; else if (ask.moved !== null && ask.moved !== at) kind = 'no-birth'; else ask.moved = at; };   // a birth that is the last change, at two looks with a change between them: that storage keeps none
    const far = () => { const dm = typeof D().deviceOf === 'function' ? D().deviceOf(s.host) : null, opened = openedSince(id, s); return claudeRun(s) ? deviceClaudeBegan(id, s, cid, because) : deviceThreadBegan(dm, id, cid, { because, kept: s._openedThere, opened }); };
    const there = () => (s.host ? (s._agentdSession ? far() : (because('no-agent'), null)) : transcriptBegan(s, cid, because));
    ask.p = Promise.resolve().then(there).catch(() => null).then((own) => {
      ask.at = Date.now(); if (!unheld) ask.unheld = 0;   // (its link was lost since: that time begins anew)
      const live = D().activeSessions;
      if (live && live.get(id) !== s) { ask.again = Infinity; endedAsking(id, s); return null; }   // it ended meanwhile: nothing is written for it
      if (addressableId(s) !== cid) { ask.again = 1; return null; }   // …it shows another one now: this answer is asked anew once that id is back
      const waits = groupWaits(id, s);
      if (own === null && kind === null) {
        ask.tries++; ask.again = ask.at + BEGUN_AGAIN_MS;
        if (!ask.said) {   // (each clause where it is so: a window may wait for its name alone, and no key opened it; 主开发 r16791)
          const picks = PICKS.droppedOf(s, 'nothing'), till = [waits && 'the Task Groups it was started in, or put in before it showed its id, count it meanwhile', picks.length > 0 && `what was stated for this window (${picks.join(', ')}) is not saved until it is`, TICKS.owes(s) && `what was ticked for it (${TICKS.countsOf(s._ticked.rows)}) is not given until it is`, s._startedByKey !== false && 'a key that opened it, if one did, does not reach it until it is'].filter(Boolean);
          ask.said = true; console.warn(`[conversations] ${id}: whether its conversation began in it is not known now${till.length ? `; ${till.join(', and ')}` : ''}`);
        }
        if (waited(id, s)) later(id, s, ask);
        if (waits && ask.tries === BEGUN_SAID_TRIES) startHeard();   // …long enough to be said on its row
        return null;
      }
      if (own === true) {
        s._begunId = cid;
        keepBegan(s, id);
      } else {
        s._begunNot = { id: cid, is: own === false ? 'older' : 'cannot', why: own === false ? 'before' : kind, groups: [] };
        if (own !== false) console.warn(`[conversations] ${id}: whether its conversation began in it cannot be known (${kind})${waits ? ': the Task Groups it was started in, or put in before it showed its id, count it, as before' : ''}; it is not asked again`);
        keepStart(s, id);
      }
      if (waited(id, s)) startHeard();
      return own === true ? cid : null;
    });
    BEGUN_ASKS.set(s, ask);
    return ask.p;
  }
  /** …AND WHERE THE ANSWER THAT BROUGHT THE ID SAYS IT (row B-8656: a Claude terminal on a paired machine; src/server/claude-there.js), nobody is asked: `began` true · false; null: it did not tell, settleBegun asks. What is known of that id already stands (one that a typed flag
   *  brought back: firstShown writes it in). `keep(its)` = the one write of the record, the id and this together */
  function begunTold(id, s, cid, began, keep) {
    if (typeof began !== 'boolean' || addressableId(s) !== cid || begunNotOf(s) || begunIdOf(s) !== undefined) { keep({}); return; }
    if (began) { s._begunId = cid; keep({ begunId: cid }); } else { s._begunNot = { id: cid, is: 'older', why: 'before', groups: [] }; keep({ begunNot: s._begunNot }); }
    if (waited(id, s)) startHeard();
  }
  /** …the one ladder of such terminals: `arm(id, s)` at a create and at a start of the hub, `programOpened(id, s)` where a program was opened in one */
  const askedThere = require('./claude-there.js').create({ D, openedSince, begunTold });
  /** does this live one (x) go on, or did it go on, with what the start of s owed: a restart of the same conversation that holds the debt, or that has its groups for its own start's */
  const goesOnOf = (s) => (x) => { const owed = s._birthBind ? s._birthBind.groupIds || [s._birthBind.groupId] : null; return !!x && x !== s && addressableId(x) === addressableId(s) && (!!(x._birthBind && x._birthBind.start) || (!!owed && owed.every((g) => (x._initialGroupIds || []).includes(g)))); };
  /** …its window left the live ones before that was known, and a group waited for it: nobody asks after an end, so none of them has it. The journal says so once (its last ask, or the clock's next step, meets that end), and only what stays true: the groups its start owed
   *  it to are left out where a restart goes on with that debt (task-membership startCarried), or went on with it and has it settled; while that restart is still to come (a page opens it a moment after this window's end, or much later) the line says «now», and that a restart goes on with them. A group
   *  somebody had put the window in by hand is said in any case: that entry stays under the ended window's name, and no restart takes it along */
  const endedAsking = (id, s) => {
    let put = false; try { put = putEarly(id); } catch { }
    const owed = !!s._birthBind && ![...(D().activeSessions?.values?.() || [])].some(goesOnOf(s)), goesOn = owed && !!(runOf(D().activeSessions, id) || {}).owes;   // (the note of its end is what a restart is handed: a machine's time that came with this very answer is not in it)
    if (owed || put) console.warn(`[tasks] ${id}: its window left the live ones before it was known whether its conversation began in it: the Task Groups it ${[owed && 'was started in', put && 'was put in before it showed its id'].filter(Boolean).join(' or ')} do not have it${goesOn ? ' now; a restart of it goes on with those it was started in, else' : ';'} a person can add the conversation`);
  };
  /** …the next step of its clock (one timer a window) */
  function later(id, s, ask) {
    const wait = BEGUN_LADDER_MS[Math.min(Math.max(ask.tries, 1), BEGUN_LADDER_MS.length) - 1], unlinked = s.host && typeof D().deviceOf === 'function' && !D().deviceOf(s.host), ms = unlinked ? Math.min(wait, BEGUN_LINK_MS) : wait;
    ask.again = Date.now() + ms;
    ask.timer = setTimeout(() => { ask.timer = null; ask.again = 1; const live = D().activeSessions; if (BEGUN_ASKS.get(s) !== ask) return; if (live && live.get(id) !== s) endedAsking(id, s); else if (live && addressableId(s) === ask.cid && waited(id, s)) settleBegun(id, s).catch(() => { }); }, ms);
    ask.timer.unref?.();
  }
  /** an answer is here: the birth pass hears it, and the pages and whoever kept on «still being read» after it (server.js: the session list's one notify point runs the pass first) */
  function startHeard() {
    try { if (typeof D().listChanged === 'function') D().listChanged(); else settleBirthGroups(); } catch (err) { console.warn(`[tasks] what a start's answer changes was not told (${(err && err.code) || 'an error'})`); }
    try { D().tasks?.startSettled?.(); } catch { }
  }
  /** row B-16eb: the store's deciding door asks for the answer it would wait for (task-groups groupsForSessionDecided) → that promise, or null: none is on its way */
  function startAsked(id, s) {
    if (!s || begunWord(s) !== 'asking' || !groupWaits(id, s)) return null;
    const p = settleBegun(id, s, { now: true }), ask = BEGUN_ASKS.get(s);
    return ask && !ask.again ? p : null;
  }
  // ── A TERMINAL'S OWN PROGRAM GOES ON WITH ANOTHER CONVERSATION (row B-0848, step one; src/server/window-standing.js is the one caller of the three below) ──
  /** …WHAT THE ONE THAT IS LEFT RAN ON GOES INTO ITS OWN SAVED SETTINGS, the empty fields alone (its account, and a name that was given to it): what a kept record hands a resume (resume-continuity
   *  leftPicksOf, the one function of both), written now, since the window's record goes on with the window. What a person saved stands. A list that takes nothing now leaves it owed, in this hub's memory
   *  alone, as for an ended run (settlePicks lands those first). `next`: one that began here and that its window never took (what a person left the one before it out of could not be written for it: window-standing owedGoes) has the account
   *  its program ran on too, and what beginsHere and firstPrompt would have given it: the name typed for the window since, else the one stated in the start's form (row B-04ef), the pinned pool member. That account is written as the hub's own word (stated-picks ⑫, row B-a2bc), but where a
   *  person picked it for the start, still owed. One picked for the conversation before is laid there first (owedGoes: takesSaved), and a note never goes over a pick → true: written, or nothing to write */
  function savePicksLeft(id, s, cid, { next = false, ticks = next, name: given = '' } = {}) {   // `name`: one given by hand to the conversation before it (row B-8656)
    typedRun.nameGone(s, cid);   // (a name typed for it is among what is saved here)
    const left = leftPicksOf(s); if (left && s._home && !next) delete left.config.account;   // (row B-0848, step two: an OLDER one that went on here ran on this terminal's account by the terminal alone. Its own stands saved with it, or nobody knows one: keepsRan)
    const on = left && left.config.account; if (on && (s._picks || {}).account !== on) left.config.accountRan = on;
    const pin = next && s._poolPin && s._poolPin.memberId ? s._poolPin : null, own = (next && !(left && left.name) && (given || (s._startGave && s._startGave.name))) || '';
    if (ticks) D().ticks?.wentOn(id, s, cid, { begun: true });   // (row B-604a: what was ticked for its window is offered with it, for nobody gives it any more; not with a branch that the window took and that was left before a word, as with any other one nobody spoke to)
    const row = left || own || pin ? { config: {}, ...left, ...(own ? { name: own } : {}), ...(pin ? { pin } : {}) } : null, key = `${s.backend || 'claude'}:${cid}`, noted = s._savedAtStart && s._savedAtStart.id === cid ? s._savedAtStart : null; if (!cid || !row) return true;   // (`noted`: an account taken away from it since stays that, row B-ea64)
    if (endedOwing(D().activeSessions).size) landPicks(key);   // (what an earlier window still owes it lands first: an older word never goes over this one)
    const save = D().savePicks; let n = null;
    try { n = typeof save === 'function' ? save([{ key, ...row, began: s.createdAt || 0, ...(noted ? { noted } : {}) }]) : null; } catch (e) { const cause = errWord(e); console.warn(`[picks] ${id}: what the conversation it left ran on was not saved, it stays owed: ${cause}`); }
    if (n !== null) return true;
    let owing = endedPicks.get(D().activeSessions); if (!owing) endedPicks.set(D().activeSessions, owing = new Map());
    const of = `${id}|${cid}`, { config, name = '' } = row; owing.set(of, { endedRun: of, whose: 'own', createdAt: s.createdAt || null, mode: s.mode, backend: s.backend, claudeSessionId: cid, backendSessionId: cid, began: s.createdAt || 0, noted, _effort: '', _picks: { ...config, ...(name ? { name } : {}), ...(pin ? { poolPin: pin } : {}) } });
    if (owing.size > RUNS_KEPT) owing.delete(owing.keys().next().value);
    return false;
  }
  /** …and what its start still owes it goes to it before that, as of a run that ended (a branch's mode and what narrows its tools, where the list took nothing yet or whose conversation it is was still asked): the window owes the next one what its start gave, anew */
  function owedLeft(id, s, cid, { all = false } = {}) {   // `all`: the first one of a window that a Restart began and that never took it has all its create stated (window-standing owedGoes)
    D().ticks?.wentOn(id, s, cid);
    const p = s._picks || {}; if (!all && !p.permission && !p.model && !p.effort && !p.tools && !Array.isArray(p.over)) return;   // (its account and the name its start gave: savePicksLeft)
    const note = noteOwed(D().activeSessions, `${id}|${cid}|start`, s); if (!note) return;
    const lands = PICKS.landingOf(note, PICKS.paysOf(note, note.whose)); if (lands && lands.config.permission && lands.config.permission !== PLAN) s._savedAtStart = savedByHub(s._savedAtStart, cid, { permission: lands.config.permission });   // (…written by the hub, no pick made since this run began, whenever it lands: its program may come back to it, and a Restart compares then. This window shows no id now, so the landing does not find it: noteSaved)
    landPicks(`${s.backend || 'claude'}:${cid}`);
  }
  /** …AND ONE THAT BEGAN IN THIS WINDOW IS ITS OWN (THE ONE WRITER of `_begunId` stays this file): proven by who calls, so nobody is asked again. What the start gave, its Task Groups and what was stated in its
   *  form, is owed to it as it was to the first, and paid at its first prompt (firstPrompt): one that is left empty is in no group and has no name. `first`: it is the first of a window that a Restart began, and
   *  has what its own create stated, at once, as any new one. A name typed for the window while it was nobody goes before the one its start stated (row B-04ef) → the fields its record takes */
  function beginsHere(s, cid, { first = false } = {}) {
    const owed = birthBindOwed(s);   // (asked while the window has no id: the groups of its start, and whose place in them it takes)
    const ids = require('../claude-lock-capture.js').idFields(s, cid); s.claudeSessionId = ids.claudeSessionId; s.backendSessionId = ids.backendSessionId;
    require('./sent-record.js').adoptFor(s);
    s._begunId = cid; s._begunNot = null; s._birthBind = owed; s._nextWaits = !first; const ticks = D().ticks;   // (row B-604a: what was ticked at its window's start is owed to each that begins there; the first after a Restart has it owed by that create)
    const gives = { ...s._startGave, ...(s._nameExplicit === true && s.name ? { name: s.name } : {}) }, pressed = PICKS.pressedOf(s); if (!first) s._picks = !Object.keys(gives).length && !pressed ? { ...PICKS.SAVED } : s.mode === 'chat' ? { over: [], ...gives, ...pressed } : gives;   // (a chat's: what is pressed in it by hand goes over what comes along from the one before, the name its start gave into an empty place alone)
    return { ...ids, begunId: cid, begunNot: null, startOwes: owed, picks: s._picks, nextWaits: !first, ...(ticks && !first ? { ticked: ticks.owesNext(s) } : {}) };
  }
  /** …and one that is left before anybody spoke to it is owed nothing of what was ticked; come back to, it waits for its first word again and is owed it anew (`waits`; row B-604a) → the fields its record takes */
  const ticksOf = (s, { waits = false } = {}) => { const ticks = D().ticks; return ticks ? { ticked: waits ? ticks.owesNext(s) : ticks.unspoken(s) } : {}; };
  /** …are settings on their way to `to`, while the list takes nothing: what is saved with it now is not all it has */
  const onWayTo = (to) => carries.some(([, , is]) => is === to);
  /** …is what the list took until now on disk → a promise: true, or false: not yet, though it was asked twice (the store writes it again) */
  const onDisk = async () => { const landed = D().picksLanded, ask = async () => { try { return typeof landed !== 'function' || await landed() !== false; } catch { return false; } }; return await ask() || ask(); };
  /** row B-ea64: …and what a person saved for how the one before it runs is saved with it (`from`: window-standing `gives`, in the next one's note as `takes` since it began): at its first prompt, or where one
   *  nobody had spoken to yet is started again (src/ws-create.js, whoever asks): that start pays the groups at once too. `to`: one that its window never took and that is left (window-standing owedGoes); the note of what
   *  was saved as the run began stays the window's (`stays`). `stood`: those settings as that one began (row B-69d0), or null: not known, and they are read now → the settings that went along, or null: none did yet (the list takes nothing now: `wrote` is told once it did, and the notes of what ran it by then, savedThere), or it failed */
  function takesSaved(id, s, from, { to = null, wrote = null, stood = null } = {}) { const heard = wrote && ((config) => { savedThere(s, to, config); wrote(config); }); try { const r = savedGoesOn(s, from, to || ownIdOf(s), { settingsOnly: true, next: true, stays: !!to, wrote: heard, stood }); return r && r.config; } catch (err) { console.warn(`[picks] ${id}: the saved settings did not go on with its next conversation (${(err && err.code) || 'an error'})`); return null; } }
  /** …paid: the first prompt of an own next conversation was heard → true once */
  function firstPrompt(id, s) {
    if (!s || !s._nextWaits) return false;
    s._nextWaits = false;
    const { takes = null, stood = null, ...note } = s._savedAtStart || {}, from = takes && note.id === ownIdOf(s) ? takes : null; if (takes) s._savedAtStart = note;   // (named once: what is left there is what is saved with it)
    try { if (s.sockName && typeof D().keepStart === 'function') D().keepStart(s, { nextWaits: false, ...(takes ? { savedAtStart: note } : {}) }, id); } catch (err) { console.warn(`[tasks] ${id}: that its next conversation was spoken to is not in its record (${(err && err.code) || 'an error'}); a restart waits for the next prompt`); }
    try { const key = s._poolPin && s._poolPin.memberId ? ownKeyOf(s) : null; if (key && typeof D().savePicks === 'function') D().savePicks([{ key, config: {}, pin: s._poolPin }]); } catch (err) { console.warn(`[picks] ${id}: its pinned pool account is not in the settings of its next conversation (${(err && err.code) || 'an error'}); this run keeps it`); }
    if (from) takesSaved(id, s, from, { stood: PICKS.stoodBack(stood) });
    try { settleBirthGroups(); } catch (err) { console.warn(`[tasks] ${id}: what its start gave was not settled at its first prompt (${(err && err.code) || 'an error'}); the next change of the session list settles it`); }
    return true;
  }
  /** …and is it long enough on its way to be said on the row */
  const startLate = (s) => { const ask = s && BEGUN_ASKS.get(s); return !!ask && ask.tries >= BEGUN_SAID_TRIES; };
  return { runsElsewhere, savedNoteOf, savedGoesOn, savedPays: paysNow, savedNoted, knobsNoted, savedWentOn, planBegan, planEnds, modeStands, modeRefused, planAtStart, modePressed, takesSaved, savePicksLeft, owedLeft, pressedLeft, owesNone, onDisk, onWayTo, beginsHere, ticksOf, firstPrompt, settleBegun, openedSince, askedThere, startAsked, startLate, startEnds, startGains, conversationStatus, openConversation, openPressed, renameConversation, bindConversation, bindLanded, settleBirthGroups, settlePicks, notesFollow, restartNote, resumeNote, savedAsked, savesHeard, handPick, handLocked, savedWith, savedWhole, keepsRan, givenName, teamHolds, notedWith, accountWith, keepAccount, notedGone, endConversation, personEndDuring, inviteToGroup, tasksUnread, pinConversation, memberOverage };
}
const sharedOps = opsOver(() => shared);
/** ws-handler's own instance: its parts first, the provided ones (the task store, the spend guard…) behind them. */
function forDeps(own) { return opsOver(() => ({ ...shared, ...(own || {}) })); }

/**
 * THE WIRED AUTOMATION VERBS (src/server/automation-engine.js `verbs`). Each resolves its TARGET conversation and asks the
 * engine's `reach` — ONE PURE rule (src/automation-keys.js reachVerdict, lane conversations-archive-verb): the key OPENED
 * it, or it is the caller itself, or the grant's reach names it (B-3190: a grant naming it is no reach) — before it
 * acts. `groupsOf(session, id)` = the Task Group ids a live session belongs to. L1 wired conversations.rename; lane
 * automation-verbs (L2) wires the rest through THE seams above, the caller named as `by` = {kind: 'automation', key,
 * subject: session:<caller>, cid, sessionKey}:
 *   conversations.open    the judged spec → openConversation (the spend guard first, charged to the key), then the ids:
 *                         it waits up to OPEN_ID_WAIT_MS for the conversation's own id, else answers `pending` (so it does
 *                         where the window shows a conversation its start did not begin: that one is not what was opened)
 *   conversations.status  the ids of a conversation the key reaches (`pending` until its CLI reported one)
 *   conversations.bind    bindConversation into a Task Group the CALLER belongs to
 *   conversations.end     endConversation (its device teardown names the calling conversation)
 *   groups.invite         inviteToGroup — the caller invites, quietly (no wake: a wake is a billed turn of its own)
 *   conversations.archive (lane conversations-archive-verb — the owner 2026-10-20 「这些不用 archive 吗」): ends the target if it
 *                         is still live, then archives it exactly as the sidebar's 归档 does (`archive(sessionKey)` = the
 *                         persistence router's ONE archived-list write, broadcast to every client); a target whose turn is
 *                         running ⇒ subject_busy unless `force`; a target with OPEN For-you asks (`asksOf`) ⇒ asks_open naming
 *                         them unless `resolveAsks` dismisses them (a team's own way to: `ctx.closeAsks`), after the end (the memory law: never archive a worker with open
 *                         asks); already in the archived list and nothing live to end ⇒ already_archived. A target that is
 *                         not live is resolved by `deadOf(target)` (its session key, name and Task Groups from the stores).
 * The opener's reach is the ENGINE's fact (the store's `opened` rows — persisted, so it survives a hub restart; the Map this
 * module kept in memory lost it at .331: the owner's hub refused `end` on workers its key had opened).
 */
/** lane conversation-facts (主开发's must 5): ANOTHER conversation's agent-written words toward the calling agent pass the ONE
 *  belt (src/peer-text.js) at this door — its name, its folder, its background tasks' descriptions; the caller's own row is its
 *  own words. The person's panel (piece 5) reads the builder whole, unbelted. */
function beltRow(r) {
  const PT = require('../peer-text.js');
  const piece = (v, max) => (v == null || v === '' ? v : PT.toAgentText(String(v), { kind: 'line', max }));
  return { ...r, name: piece(r.name, 200), cwd: piece(r.cwd, 400),
    ...(Array.isArray(r.background) ? { background: r.background.map((t) => ({ ...t, description: piece(t && t.description, 200) })) } : {}) };
}
/** `p`'s answer, or null after `ms` */
const soon = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r(null), ms); })]).finally(() => clearTimeout(t)); };
const OPEN_ID_WAIT_MS = 20 * 1000;     // a claude CLI reports its conversation id within seconds of the spawn
/** B-2083 unit A (主开发 r5180): how long a key's pin holds, said in conversations.pin's own reply (and the kb's API page). */
const PIN_HOLDS = 'while the conversation lives and across a hub restart; a person\'s resume after it ends follows the pin saved by that person\'s own page';
const AWAY_WAIT_MS = 35 * 1000;        // row B-7c5e: how long a key's resume waits for another machine's word on it (as a wake does, delivery-wake.js ASK_WAIT_MS)
const BUSY_TURNS = ['running', 'waiting'];   // turn-facts' non-idle states: mid-turn, or paused on the user (requires_action)
/** row B-0b2c: a key's resume of a conversation that is, or may be, called otherwise by now (delivery-wake wentOnOver's codes) → what the agent does next, behind that answer's own words */
const RENAMED = Object.freeze({ id_changed: 'conversations list names it by the id it has now', id_not_shown: 'a person can resume it from its window', names_unread: 'ask again in a few minutes' });
const AWAY = 'tell the user, who can resume it from its card in the sidebar; asking again helps only once that machine says that it has ended there';   // …of one that may run on a paired machine (`away`): that machine has said that it does, or has not answered. A create that MET its program running says so in its own words
const AWAYS = { gone: 'tell the user, who can resume it from its card in the sidebar: that machine can be asked no more, so asking again does not help', here: 'tell the user, who can stop that window in VibeSpace, or look at it; asking again helps only once it has ended' };   // …on a machine that was removed; in a window of this hub whose socket cannot be looked at
const renamedWords = (no) => `${no.why}; ${no.away ? AWAYS[no.away] || AWAY : RENAMED[no.code] || 'nothing was started'}`;
function automationVerbs({ activeSessions, groupsOf = () => [], lineageOf = null, ops = null, waitMs = OPEN_ID_WAIT_MS, sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  archive = null, nameLanded = null, asksOf = () => [], resolveAsks = () => ({ changed: [], unknown: [] }), turnOf = () => 'idle', deadOf = () => null, listFacts = null, endedGroups = null,
  // the manager design's piece 4 (conversations.resume): the hub's one line of resumes nobody pressed (src/server/resume-line.js), an
  // ended conversation's kept facts ({goal, timerMark, mode, cwd, hostId}), the archived list, its harness's row (src/resume-line.js
  // harnessRowOf: {resumeContinues, headless}), and the desktop of the row that shows it (or null — the hub never picks one). `listedRow(key)` = its row in the
  // conversation list ({ answered, row: {cwd, host} | null }, the one the reopen starts it from), asked where no kept record names its folder;
  // `savedModeOf(key)` = the permission mode a person saved for its next start, or null
  resumeLine = null, resumeFactsOf = () => null, listedRow = async () => ({ answered: true, row: null }), savedModeOf = () => null, isArchived = () => false, unarchiveOwed = () => false, resumeRowOf = () => ({ resumeContinues: 'unread', headless: false }), rowDesktopOf = () => null, proposals = null, browsers = null,
  askAway = null, wentOn = null,   // row B-0b2c: (conversation id, key, its kept facts) → null: an ended conversation is still called so | the answer that starts nothing (src/server/delivery-wake.js wentOnOver, the wakes' and the pool's own question)
  // tellAsker({ id, at }, { key, code, why }): one line to the conversation that asked for a resume (`id` as it was called then, `at`), was told «queued», and saw it end without a start (src/server/mounts-plugins-wiring.js)
  tellAsker = () => { } } = {}) {
  const O = () => ops || sharedOps, tells = new Map();   // `tells`: an asker and the ended one it wants back → the one of its asks that says how that ended
  const idOf = (s) => (s && !liveForkPending(s) && (s.backendSessionId || s.claudeSessionId)) || null;   // row B-34bd: a fork that waits for its first message shows its source's id: it has none, and by that id the source is meant
  const keyOf = (s) => { const cid = idOf(s); return cid ? `${(s && s.backend) || 'claude'}:${cid}` : null; };
  /** A target as the caller names it: a conversation id, a session key (`<backend>:<id>`) or a webui id. */
  function findSession(target) {
    const t = String(target || '');
    if (!t) return null;
    if (activeSessions.has(t)) return [activeSessions.get(t), t];
    if (t.startsWith('webui:') && activeSessions.has(t.slice(6))) return [activeSessions.get(t.slice(6)), t.slice(6)];   // row B-f7b2: by its page's name, which is all a copy on a paired machine has
    for (const [id, s] of activeSessions) { const cid = idOf(s); if (cid && (cid === t || `${s.backend || 'claude'}:${cid}` === t)) return [s, id]; }
    return null;
  }
  // `team` (row B-5418): the act is a team's (src/server/team-acts.js), done with no key: its caller is of that team, and what it opens is charged to it
  const byOf = (caller, keyId, team = null) => ({ ...(team ? { kind: 'team', team, title: caller.teamTitle || null } : { kind: 'automation', key: keyId, subject: `session:${caller.conversationId}` }), cid: caller.conversationId, sessionKey: caller.sessionKey || `claude:${caller.conversationId}`, name: caller.name || null });
  // ONE GATE for every verb that ends a LIVE conversation — conversations.end and conversations.archive (lane end-obeys-verdict,
  // majordomo piece 3; 主开发's must 1): force only for a conversation the key OPENED, or the caller itself (a conversation is its own);
  // then a conversation the hub cannot judge is a person's to end; then THE verdict over the list builder's own row. The two
  // refusals a key's OWN conversation can get teach the force word (must 2); no other reach is ever told of it. → null (it may end)
  // or the refusal.
  const ENDED_DOOR = 'A person can terminate it from its card in the sidebar (Terminate in its menu).';
  // + the propose door, only for a key that holds conversations.propose (lane login-request-card piece 3b, the cure's law 9 — the same
  // words as conversation-facts refusalOf; a scratch copy of this file carries no sibling, so they are spelled here too)
  const doorOf = (propose) => ENDED_DOOR + (propose === true ? ' Or propose it to the person: vibespace-api conversations propose <target> --why "…" (one card; you read the answer at your next turn).' : propose === false ? ' The owner can add the verb conversations.propose to this key — then you can propose it to the person.' : '');
  const REACH_WORDS = { grant: 'through a grant of this key', instance: 'through the instance grant (every conversation here)', groups: 'through a Task Group grant' };
  const RECIPE = { opener: ' This key opened it: pass force (--force) to end it anyway.', self: ' It is this conversation itself: pass force (--force) to end it anyway.',
    team: ' To end it all the same, in the middle of that: --force.' }, TURN = ' To stop the turn that runs and nothing else: vibespace-team stop <member> --turn.';   // (a terminal's turn is stopped in its own window alone)
  function endGate(t, args, label, { discountAsks = false, propose = null, team = null } = {}) {
    const own = t.by === 'opener' || t.by === 'self';
    if (args.force) return own ? null : { ok: false, code: 'force_not_yours', why: `force is honoured only for a conversation this key opened (or the calling conversation itself); this one is reached ${REACH_WORDS[t.by] || 'by another rule'} — nothing was stopped. ${doorOf(propose)}`, noticeName: label };
    const teach = team ? RECIPE.team + (t.s.mode === 'chat' ? TURN : '') : own ? RECIPE[t.by] : '';
    // only a chat conversation whose harness row keeps every sidecar fact can ever be judged idle by the hub — the SAME caps the
    // list builder reads (listFacts.capsOf): anything else is the person's to end, said, so a manager does not retry
    const caps = listFacts && typeof listFacts.capsOf === 'function' ? listFacts.capsOf(t.s.backend || 'claude') : (() => { try { return require('../backend-caps.js').capsOf(t.s.backend || 'claude'); } catch { return null; } })();   // a list that hands none: the builder's own default source (sourcesFrom capsOf)
    const keeps = (caps && caps.sidecarFacts) || {};
    const blind = t.s.mode !== 'chat' || !(keeps.background && keeps.timers && keeps.lastRecordAt);
    // …a team's act may end it with a word (row B-5418), so it hears what is known and no more: nothing here tells whether it is at work
    if (blind && team) return { ok: false, code: 'end_not_known', why: `not ended — VibeSpace cannot see whether something of it still runs: ${t.s.mode !== 'chat' ? 'it runs in a terminal, which tells nothing of that' : 'its program tells too little of that'}. Nothing was stopped.${teach.replace(', in the middle of that', '')}`, noticeName: label };
    if (blind) return { ok: false, code: 'person_only', why: `not ended — only a person can end it: ${t.s.mode !== 'chat' ? 'a terminal conversation' : 'its harness'} reports too little of what an agent's end must know. Nothing was stopped. ${doorOf(propose)}${teach}`, noticeName: label };
    const row = listFacts && typeof listFacts.rowOf === 'function' ? listFacts.rowOf(t.id) : null;
    if (!row) return { ok: false, code: 'not_ready', why: 'the conversation facts are not wired yet — nothing was stopped', noticeName: label };
    const CF = require('../conversation-facts.js');   // THE end verdict (PURE) — required here: a suite's scratch copy of this file carries no sibling
    // the archive's own recipe (主开发 15:31Z): a call that RESOLVES the conversation's asks is judged with them discounted
    const v = CF.endVerdict(discountAsks ? { ...row, asks: 0, asksWhy: undefined } : row);
    if (!v.endable) { const ref = CF.refusalOf(v, { propose }); return { ...ref, why: ref.why + teach, noticeName: label }; }
    return null;
  }
  // WHO ENDED IT, toward an agent (must 5): the kind only — the ending key's id and its belted name only when it is the CALLING key
  const endedByFor = (r, keyId) => {
    const by = r && r.ended && r.ended.by;
    if (!by || typeof by !== 'object') return r;
    const mine = by.kind === 'agent' && by.actorId && keyId && by.actorId === keyId;
    return { ...r, ended: { ...r.ended, by: mine ? { kind: 'agent', actorId: by.actorId, name: by.name ? beltRow({ name: by.name }).name : null, ...(by.forced ? { forced: true } : {}) } : { kind: by.kind === 'agent' ? 'agent' : 'person' } } };
  };
  // row B-96a4: a list of groups may hold marks (an archived group that only leaves out); the verdict takes them, an answer never shows one
  // and no word a caller types is ever one (required here: a suite's scratch copy of this file carries no sibling)
  const livingOf = (list) => require('../grant-model.js').livingOf(list);
  const shownRow = (r) => (Array.isArray(r.groups) ? { ...r, groups: livingOf(r.groups) } : r);
  const groupsOfLive = (s, id) => { try { return groupsOf(s, id) || []; } catch { return null; } };   // the chain's cure (the U3d should): null = could not be read (unreadable, never «no groups»)
  // lane lg-group-parents U3d: the ONE reader's ancestors; a read that throws (or answers no list) is null = UNREADABLE (its read, 2);
  // restack 416 (r311 (b)): the ancestors of no group are none — groups with NO reader wired are unknown (a forgotten wiring fails closed)
  const lineageOfIds = (ids) => { if (Array.isArray(ids) && !ids.length) return []; if (typeof lineageOf !== 'function') return null; try { const l = lineageOf(ids); return Array.isArray(l) ? l : null; } catch { return null; } };
  const unknownOf = (d) => (d && d.groupsUnreadable === true ? { groupsUnreadable: true, ...(d.folderUnknown ? { folderUnknown: d.folderUnknown } : {}) } : {});   // row B-96a4: an ended conversation whose whole membership is not known, and why where no read can tell (the wiring's endedGroupsOf)
  // …and an ENDED ROW of the list, which names no groups: the same reader the resume and the archive are judged by (none wired: not known, never «in no group»)
  const endedTarget = (cid, r) => { const d = typeof endedGroups === 'function' ? endedGroups(cid, { cwd: r.cwd || null, hostId: r.host || null, endedAt: (r.ended && r.ended.at) || null }) : { groups: [], inherited: null, groupsUnreadable: true }; return targetOf({ conversationId: cid, webuiId: null, groups: d.groups, ...unknownOf(d), ...require('./groups-hold.js').fact() }, d.inherited); };
  // the resume and the archive judge it as the list does: by its kept record too (one small read), where the sessions list names no folder of it, or the record another machine than this hub (in a home that
  // several machines share the list's row may name none: it is of before the end). A reader that throws, at the record or at that second look: its groups are not known, and asking again may tell
  // `seen.list` = the list's answer for its key, where it was asked here (the resume asks it once)
  const endedOf = async (target, seen = {}) => {
    let d = null, k = null; try { d = deadOf(target); } catch { return null; }
    if (!d) return d;
    const untold = () => ({ ...d, groups: [], inherited: null, groupsUnreadable: true, folderUnknown: false });
    try {
      const key = d.sessionKey; k = await resumeFactsOf(key);
      // row B-11fa: the kept records are in memory now: asked again where they were not. A program nothing named is Claude's by a guess: they may name it, else the list read anew does. Its record, its archived mark
      // and its start stand under that name
      if (d.askAnew || d.guessed) d = deadOf(target) || d;
      if (d.guessed) { try { seen.list = await listedRow(key); } catch { seen.list = null; } d = deadOf(target) || d; }
      if (d.sessionKey !== key) { seen.list = null; k = await resumeFactsOf(d.sessionKey); }
    } catch { return untold(); }   // whether it ended on another machine is not known
    const far = !!k && require('../task-membership.js').onOtherMachine(k.hostId);
    if (!far && !(k && k.cwd && d.folderUnknown === true)) return d;
    try { return deadOf(d.sessionKey, { cwd: k.cwd || null, hostId: k.hostId || null, endedAt: k.stoppedAt || null, closedAt: k.closedAt || null }) || d; } catch { return far ? untold() : d; }
  };
  /** the reach of a key to an ENDED conversation, by what `endedOf` read of it */
  const asTarget = (d) => targetOf({ conversationId: d.conversationId, webuiId: null, groups: Array.isArray(d.groups) ? d.groups : [], ...unknownOf(d), ...require('./groups-hold.js').fact() }, d.inherited !== undefined ? d.inherited : lineageOfIds(Array.isArray(d.groups) ? d.groups : [])), reachesEnded = (d, reach) => reach(asTarget(d));   // the hold's fact: an ended record's groups are read from the held store too   // lane lg-group-parents (restack 415): + the lineage the wiring read with the record (endedKeyOf)
  const hearsOf = (cid, hostId) => soon(Promise.resolve().then(() => askAway(cid, { hostId })).catch(() => null), AWAY_WAIT_MS);
  /** row B-7c5e: WHERE A GROUP DECIDES, one that may run still is held before its reach is known: whichever machine it may run on is asked first, and what it says is judged (the resume's and the archive's one road) → {d, v} */
  const heardFirst = async (target, d, reach, seen) => {
    let v = reachesEnded(d, reach);
    if (v && !v.ok && v.code === 'groups_unreadable' && d.folderUnknown === 'running' && typeof askAway === 'function') { await hearsOf(d.conversationId, null); d = (await endedOf(target, seen)) || d; v = reachesEnded(d, reach); }
    return { d, v };
  };
  /** …and where two machines are named for it, no later ask tells: the refusal says who can still do it (the person's own doors ask no grant) */
  const byHand = (d, v, act) => (v && v.code === 'groups_unreadable' && ['machines', 'running'].includes(d.folderUnknown) ? `; the person can still ${act} it from its card in the sidebar` : '');
  // row B-34bd: a waiting fork has no id, so an exception that names its SOURCE is judged by `forkOf`: what the owner left out does not come in by a fork of it
  // …and `begun`: this window shows the conversation its own start began, so the key that opened the window opened it (round 572; without it a row that knows the window alone reaches nothing there)
  const windowOf = (id) => { const s = id ? activeSessions.get(id) : null, of = s ? require('../caller-facts.js').namesOf(s, id).forkOf : null; return { ...(of ? { forkOf: of } : {}), ...(s && begunIdOf(s) ? { begun: true } : {}) }; };
  const targetOf = (base, inh) => ({ ...base, ...windowOf(base.webuiId), inherited: Array.isArray(inh) ? inh : [], ...(Array.isArray(inh) ? {} : { groupsUnreadable: true }) });
  /** The target, if the key reaches it → [s, id] | a named refusal. Its `noticeName` is the target's name for the owner's notice
   *  ONLY (B-119d): src/server/automation-engine.js reads it for that notice and never answers it, audits it or broadcasts it. */
  function reached(target, { caller, reach }) {
    const hit = findSession(target || caller.conversationId);
    if (!hit) return { ok: false, code: 'not_found', why: 'no live conversation by that id', noticeName: target || null };
    const [s, id] = hit;
    const glr = groupsOfLive(s, id), gl = glr || [];
    const v = reach(targetOf({ conversationId: idOf(s), webuiId: id, groups: gl, ...require('./groups-hold.js').fact() }, glr === null ? null : lineageOfIds(gl)));   // + the hub's hold (lane bl-windows): a reach «… except G» never admits a target whose groups are unknown   // lane lg-group-parents U3d: + the lineage   // ONE rule: opener / self / the grant's reach (B-3190)
    if (!v || !v.ok) return { ok: false, code: (v && v.code) || 'not_granted', why: (v && v.why) || 'the key does not reach that conversation', noticeName: s.name || target || null, ...(v && v.reach ? { reach: v.reach } : {}) };   // lane key-instance-scope: the refusal names the grant's reach
    return { ok: true, s, id, by: (v && v.by) || null };   // lane end-obeys-verdict: how the key reached it (`opener` = it opened it)
  }
  return {
    'conversations.open': async (args, { caller, keyId, team = null, says = null, pick = null, opened = null, modeNamed = true, keeps = null, over = null, mayFolder = false, asksEach = false, judgedOn = null, press = null }) => {   // `press`: the person's own, on the page of that team (`human:…`). `says`, `pick` (row B-5418): what a team's record says of its new member; the sandbox and the approval its mode is picked with
      const spec = { cwd: args.cwd };
      for (const [from, to] of [['backend', 'backend'], ['mode', 'mode'], ['name', 'name'], ['model', 'model'], ['effort', 'effort'], ['permission', 'permissionMode'], ['task', 'taskId'], ['pool', 'accountId']]) if (args[from] != null) spec[to] = args[from];
      // --task: the Task Group is one the CALLER belongs to — conversations.bind's own rule (lane open-task-binds: the open now
      // writes the same membership a bind does, so it asks what a bind asks)
      if (spec.taskId) { const held = O().tasksUnread ? O().tasksUnread('opening a conversation in a Task Group') : null; if (held) return { ok: false, code: 'TASK_GROUPS_UNREAD', why: held }; }   // THE STORE HELD UNREAD (lane bl-windows): by its name, never «not in that Task Group»
      if (spec.taskId && !livingOf(caller.groups).includes(spec.taskId)) return { ok: false, code: 'not_granted', reach: 'member', callerMistake: true, why: 'the calling conversation is not in that Task Group' };   // B-3190 follow-up r2: its own cause on the For-you card (no grant cures it)
      const birthBy = spec.taskId ? { name: caller.name || caller.sessionKey || caller.conversationId, key: keyId, session: caller.sessionKey || null, ...(team ? { says: says || {} } : {}) } : null;
      const r = press ? await O().openPressed(spec, press, { birthBy, modeNamed, pick, judgedOn }) : await O().openConversation(spec, byOf(caller, keyId, team), { birthBy, modeNamed, pick: team ? pick : null, mayFolder, asksEach, judgedOn: team ? judgedOn : null });
      if (r && !r.ok && r.later) {   // row B-5418: no answer in time, and its create goes on: its place is its own until that has ended, and what it opened after all has its opener's row
        if (typeof keeps === 'function') keeps();
        r.later.then((late) => { const wid = late && late.type === 'created' && late.sessionId; if (wid && typeof opened === 'function') opened(wid); }).finally(() => { if (typeof over === 'function') over(); }).catch((e) => console.warn(`[automation] an opening that answered late could not be written down: ${(e && e.code) || 'an error'}`));
        return r;
      }
      if (!r || !r.ok) return r;
      if (typeof opened === 'function') opened(r.sessionId);   // its opener's row, before the wait for its id
      let st = O().conversationStatus({ webuiId: r.sessionId });
      for (let t = 0; st.ok && st.pending && t < waitMs; t += 250) { await sleep(250); st = O().conversationStatus({ webuiId: r.sessionId }); }
      // THE ID IS THE OPENING'S OWN, OR IT IS NOT TOLD (round 572): a terminal may show an older conversation of the person's by now; the caller did not open that one
      const live = st.ok && !st.pending ? activeSessions.get(r.sessionId) : null, tells = live ? begunIdOf(live) : null;
      const own = tells === undefined && typeof O().settleBegun === 'function' ? await soon(O().settleBegun(r.sessionId, live), BEGUN_WAIT_MS) : tells;
      if (spec.taskId && typeof O().settleBirthGroups === 'function') O().settleBirthGroups();   // its id is here: the membership lands now (the notify point would, at its next broadcast)
      // A REPLY AFTER ITS LANDING (the census cure's hunt, finding 4 — 主开发 19:44Z): an open into a Task Group is answered once
      // task-groups.json holds the bind (bounded, as conversations.bind's); not yet ⇒ said (`notOnDisk`) — the bind stays applied in
      // memory and the writer lands it (the birth mark is gone with this process: never «bound» over a bind the disk does not hold)
      const saved = spec.taskId && typeof O().bindLanded === 'function' ? await O().bindLanded() : true;
      return { ...r, ...(st.ok ? { claudeSessionId: own ? st.claudeSessionId : null, sessionKey: own ? st.sessionKey : null, pending: !own } : {}), ...(saved ? {} : { notOnDisk: true }) };
    },
    'conversations.status': (args, ctx) => {
      const t = reached(args.target, ctx);
      return t.ok ? O().conversationStatus({ webuiId: t.id }) : t;
    },
    'conversations.rename': (args, ctx) => {
      const t = reached(args.target, ctx);
      if (!t.ok) return t;
      const r = callOp('rename', { webuiId: t.id, name: args.name });
      if (!(r && r.ok)) return r;
      const done = { ok: true, target: idOf(t.s) || t.id, name: r.name };
      // B-0248 (c), r1054 (7): «renamed» is told once the conversation list holding the name is ON DISK (as the archive verb's «archived»):
      // the name lives in the session and its meta already; not on disk ⇒ not-durable, by name (a hub wires the seam; without it the
      // answer is the rename's own, at once)
      const key = keyOf(t.s);
      if (typeof nameLanded !== 'function' || !key) return done;
      return Promise.resolve(nameLanded(key, r.name)).then((landed) => (landed ? done : { ok: false, code: 'not-durable', why: 'the conversation is renamed, but the conversation list could not be written to disk yet — it is kept and written again; ask again to know when it is on disk', noticeName: idOf(t.s) || t.id }));
    },
    'conversations.bind': async (args, ctx) => {   // async (the deferred-save census, lane lg-store-writes): its answer waits for the store
      const t = reached(args.target, ctx);
      if (!t.ok) return t;
      const { caller, keyId } = ctx;
      { const held = O().tasksUnread ? O().tasksUnread('adding a conversation to a Task Group') : null; if (held) return { ok: false, code: 'TASK_GROUPS_UNREAD', why: held }; }   // THE STORE HELD UNREAD: by its name, never «not granted»
      // the Task Group is one the CALLER belongs to (a key granted to a group is used by that group's own conversations)
      if (!livingOf(caller.groups).includes(args.task)) return { ok: false, code: 'not_granted', reach: 'member', callerMistake: true, why: 'the calling conversation is not in that Task Group' };
      try {
        O().bindConversation({ webuiId: t.id }, args.task, byOf(caller, keyId), { note: boundNote(idOf(t.s) || t.id, { name: caller.name || caller.sessionKey || caller.conversationId, key: keyId }), noteSession: caller.sessionKey || null });
        // the deferred-save census: «bound» is said once task-groups.json holds it (bounded, as every Task Group act's answer); not yet ⇒
        // said (`notOnDisk`) — the bind stays applied in memory and the writer lands it
        const saved = typeof O().bindLanded === 'function' ? await O().bindLanded() : true;   // an ops stand-in without it: nothing deferred to wait for
        return { ok: true, target: idOf(t.s) || t.id, task: args.task, ...(saved ? {} : { notOnDisk: true }) };
      } catch (e) {
        return { ok: false, code: e.code || (e.message === 'task not found' ? 'not_found' : 'bad_args'), why: e.message };
      }
    },
    // lane end-obeys-verdict (majordomo piece 3): AN AGENT'S END OBEYS THE VERDICT (src/conversation-facts.js endVerdict over the
    // list's own row) — busy or unknown ⇒ subject_busy with its reasons, nothing stopped, the doors named. `force` passes the
    // verdict ONLY for a conversation THIS key opened (the owner's decision); one reached through a grant ⇒ force_not_yours.
    'conversations.end': async (args, ctx) => {
      const t = reached(args.target, ctx);
      if (!t.ok) return t;
      const label = t.s.name || args.target || null;
      const propose = Array.isArray(ctx.scopes) ? ctx.scopes.includes('conversations.propose') : null;   // the cure's law 9: teach the propose door only to a key that holds it
      const gate = endGate(t, args, label, { propose, team: ctx.team });
      if (gate) return gate;
      // «forced» only when the gate WOULD have refused it — an idle own worker ended with the force word is no «ended mid-task»
      const cut = !!args.force && !!endGate(t, { ...args, force: false }, label);
      const r = await O().endConversation({ webuiId: t.id }, { ...byOf(ctx.caller, ctx.keyId, ctx.team), ...(cut ? { forced: true } : {}) });
      const key = keyOf(t.s);
      return r && r.ok ? { ok: true, target: idOf(t.s) || t.id, ...(key ? { link: 'vibespace://conversation/' + key } : {}), ...(r.unconfirmed ? { unconfirmed: true, why: r.why } : {}) } : r;
    },
    // lane conversations-archive-verb: the opener's lifecycle ends with the sidebar's 归档
    'conversations.archive': async (args, ctx) => {
      const { caller, keyId, reach } = ctx;
      if (typeof archive !== 'function') return { ok: false, code: 'not_ready', why: 'the archive path is not wired yet' };
      let hit = findSession(args.target), d = null; const seen = {};
      if (!hit) { d = await endedOf(args.target, seen); if (d && d.conversationId && d.folderUnknown === 'running') d = (await heardFirst(args.target, d, reach, seen)).d; hit = findSession(args.target); }   // looked for once more behind that read: one that came back in it runs, and is ended through the gate or not archived
      let f;   // the target's facts: { s?, id?, conversationId, sessionKey, name, groups }
      if (hit) { const [s, id] = hit; const glr = groupsOfLive(s, id), gl = glr || []; f = { s, id, conversationId: idOf(s), sessionKey: keyOf(s), name: s.name || null, groups: gl, inherited: glr === null ? null : lineageOfIds(gl) }; }   /* lane lg-group-parents U3d */
      else {
        if (!d || !d.conversationId) return { ok: false, code: 'not_found', why: 'no conversation by that id — live, or ended on this machine', noticeName: args.target };
        f = { s: null, id: null, conversationId: d.conversationId, sessionKey: d.sessionKey || `claude:${d.conversationId}`, name: d.name || null, groups: Array.isArray(d.groups) ? d.groups : [], ...unknownOf(d), ...(d.inherited !== undefined ? { inherited: d.inherited } : {}) };   // lane lg-group-parents U3d (its read, 7): the lineage the stopped target was read with
      }
      const label = f.name || args.target;
      if (!f.sessionKey) return { ok: false, code: 'pending', why: 'the conversation has not reported its id yet — poll conversations.status, then archive', noticeName: label };
      const v = reach(targetOf({ conversationId: f.conversationId, webuiId: f.id, groups: f.groups, ...unknownOf(f), ...require('./groups-hold.js').fact() }, f.inherited !== undefined ? f.inherited : lineageOfIds(f.groups || [])));   // lane lg-group-parents U3d
      if (!v || !v.ok) return { ok: false, code: (v && v.code) || 'not_granted', why: ((v && v.why) || 'the key does not reach that conversation') + byHand(f, v, 'archive'), noticeName: label, ...(v.reach ? { reach: v.reach } : {}) };
      // B-225b R3: the archived list HELD — refused by name BEFORE anything is ended (an archive that ended the conversation and then
      // could not write the list would leave it ended and listed); AFTER the reach verdict (主开发 r565): its label is the target's
      // name, so a held list never tells a caller about a conversation it may not see
      if (isArchived(f.sessionKey) === null) return { ok: false, code: 'store_unread', why: 'the conversation list could not be read — nothing was ended or archived; ask again once it is read', noticeName: label };
      // row B-11fa (主开发 r16971 (3)): nothing names its program, and the list, which may, did not answer: the mark is not written under a guessed name
      if (!f.s && d.guessed && !(seen.list && seen.list.answered === true)) return { ok: false, code: 'store_unread', why: 'which agent program that conversation is of is not known just now: the list of conversations did not answer in time — nothing was archived; ask again in a moment', noticeName: label };
      // row B-ce17 (b) (主开发 r16715), THE ORDER: the gates, THE END, the open asks read AGAIN, their dismissal, then the archived list. A refused end has
      // dismissed nothing, and what is archived has no open ask: not one filed while its machine was asked, nor one only the owner's own answer closes (a decision card)
      // it is in that list already: no open ask keeps it out (the sidebar's 归档 asks for none), and nothing here is «not archived». One whose un-archive is not on the disk yet is not: `archive` below would write it anew
      const inList = () => { const a = isArchived(f.sessionKey); return a === true ? !unarchiveOwed(f.sessionKey) : a; };
      let listed = inList();
      const openAsks = () => (asksOf(f.sessionKey) || []).filter((i) => i && i.id), idsOf = (l) => l.map((i) => i.id), by = ctx.team ? `team:${ctx.team}` : `automation:${keyId}`;
      const again = `archive it again as ${f.sessionKey}`;   // …the name every refusal over an ended conversation gives
      const closes = ctx.team ? 'the person answers them' : 'the owner answers them, or pass resolveAsks';   // row B-5418: what a member asks the person is the person's to answer
      const asksWords = (ids) => `${ids.length} open For-you ask${ids.length === 1 ? '' : 's'} of that conversation (${ids.join(', ')})`;
      let open; try { open = openAsks(); } catch (e) { if (e && e.code === 'todos-unread') return { ok: false, code: 'todos-unread', why: 'the For you list could not be read, so nothing was ended or archived', noticeName: label }; throw e; }   // B-44f3: For you held unread — its asks are unknown, never «none»
      if (open.length && !args.resolveAsks && (f.s || !listed)) return { ok: false, code: 'asks_open', why: `${asksWords(idsOf(open))} — ${closes}${f.s ? '' : `; then ${again}`}`, asks: idsOf(open), ...(f.s ? {} : { ended: true, sessionKey: f.sessionKey }), noticeName: label };
      const discountAsks = !!args.resolveAsks;   // the archive's recipe: the asks it resolves are no reason to refuse
      if (f.s) { const gate = endGate({ s: f.s, id: f.id, by: v.by }, args, label, { discountAsks, propose: Array.isArray(ctx.scopes) ? ctx.scopes.includes('conversations.propose') : null, team: ctx.team }); if (gate) return gate; }   // the ONE end gate (lane end-obeys-verdict: must 1)
      const cutA = !!(f.s && args.force && endGate({ s: f.s, id: f.id, by: v.by }, { ...args, force: false }, label, { discountAsks }));
      let ended = false, went = false, doubt = {}, tail = '';   // `doubt`: its machine did not confirm that its program is gone; `tail`: the same, at the end of a refusal's words
      if (f.s) {
        const r = await O().endConversation({ webuiId: f.id }, { ...byOf(caller, keyId, ctx.team), ...(cutA ? { forced: true } : {}) }, { endTree: true });   // B-c134 cure: an archive ends the background tree
        went = !!r && r.code === 'not_found';   // it had ended by itself meanwhile: archived as an ended one…
        if (went && (findSession(f.id) || [])[0] === f.s) return { ok: false, code: 'failed', why: 'the conversation could not be ended: it still runs, so no ask was dismissed and nothing was archived', noticeName: label };   // …only where its row is gone (round 690)
        if (!went && r && r.code === 'not_proven_gone') return { ok: false, code: r.code, why: `${r.why}; ${again} once they are gone`, ended: true, sessionKey: f.sessionKey, noticeName: label };
        if (!went && (!r || !r.ok)) return { ok: false, code: (r && r.code) || 'failed', why: (r && r.why) || 'the conversation could not be ended', noticeName: label };
        ended = !went; if (r.unconfirmed) { doubt = { unconfirmed: true }; tail = ' (its machine did not confirm that its program is gone)'; }
        const anew = findSession(f.sessionKey);   // …and somebody may have started it again meanwhile: that run is another one, no gate has judged it
        if (anew && anew[0] !== f.s) return { ok: false, code: 'started_again', why: `the conversation was started again while its archive was under way: it runs, no ask was dismissed and nothing was archived — ${again} to end that run too${tail}`, sessionKey: f.sessionKey, ...doubt, noticeName: label };
      }
      // ended, and not archived: said by name, and the same call finishes it (the road of an ended conversation: a hub that ends here leaves no other state) — by the
      // `sessionKey` this answer gives: a window's id, or a bare id of another CLI's, names nothing once the conversation is ended
      const notYet = (code, why, extra = {}) => ({ ok: false, code, why: `the conversation is ended${listed ? '' : ', but not archived'} (${again}): ${why}${tail}`, ended: true, sessionKey: f.sessionKey, ...extra, ...doubt, noticeName: label });
      const LIST_UNREAD = 'the conversation list could not be read — ask again once it is read';
      let resolved = [];
      try {   // whatever breaks from here on, the caller hears that the conversation is ended, and the error's code alone, never its message (round 690)
      if (f.s) {   // what was filed while it was ended too, and the list as it reads now: an ask is dismissed only where the archive can follow
        try { open = openAsks(); } catch (e) { if (e && e.code === 'todos-unread') return notYet('todos-unread', 'the For you list could not be read'); throw e; }
        listed = inList();
        if (listed === null) return notYet('store_unread', LIST_UNREAD);
      }
      if (open.length && !args.resolveAsks && !listed) return notYet('asks_open', `${asksWords(idsOf(open))}, filed while it was ended — ${closes}`, { asks: idsOf(open) });
      if (f.s && ctx.team) { const is = reach(targetOf({ conversationId: f.conversationId, webuiId: f.id, groups: f.groups, ...unknownOf(f), ...require('./groups-hold.js').fact() }, f.inherited !== undefined ? f.inherited : lineageOfIds(f.groups || []))); if (!is || !is.ok) return notYet((is && is.code) || 'no_right', (is && is.why) || 'whoever asked for it may not do that any more'); }   // row B-5418: the end took its time, and the right may be gone by now
      let left = idsOf(open);
      if (open.length && args.resolveAsks) {
        let failed = '', owners = []; try { const d = (ctx.closeAsks || resolveAsks)(idsOf(open), by) || {}; resolved = d.changed || []; owners = d.decisions || []; } catch (e) { failed = `: ${(e && e.code) || 'an error'}`; }
        left = left.filter((id) => !resolved.includes(id));
        if (left.length && !listed) return notYet('asks_not_dismissed', `${asksWords(left)} could not be dismissed${failed}${left.some((id) => owners.includes(id)) ? " — a decision closes by the owner's own answer alone" : ''}; ask again once ${left.length === 1 ? 'it is' : 'they are'} closed`, { asks: left });
      }
      const a = archive(f.sessionKey);   // the sidebar's own store write (persistence router archiveSession)
      if (!a || !a.ok) return notYet((a && a.code) || 'failed', a && a.code === 'store_unread' ? LIST_UNREAD : 'the archived list could not be written');   // by its code: the store's own words are an error's
      // B-0248 (c): the archived list is the store writer's — «archived» (or «already archived») is told once it is ON DISK: a caller
      // told so never asks again; one told not-durable asks again and hears already_archived once the list landed
      if (a.landed && !(await a.landed)) return { ok: false, code: 'not-durable', why: `the conversation is ended, and the archived list could not be written to disk yet — it is kept and written again; ${again}: it answers once the list is on disk${tail}`, ended: true, sessionKey: f.sessionKey, ...doubt, noticeName: label };
      const stand = left.length ? { asks: left } : {};   // asks that stay open beside a conversation archived before this call
      if (a.already && !ended) return { ok: false, code: 'already_archived', why: `that conversation is already in the archived list${left.length ? `, with ${asksWords(left)}` : ''}`, ...stand, noticeName: label };
      return { ok: true, target: f.conversationId, sessionKey: f.sessionKey, ended, archived: true, already: !!a.already, resolvedAsks: resolved, ...stand, ...doubt };
      } catch (e) { return notYet('failed', `it broke on the way (${(e && e.code) || 'an error'})`); }
    },
    // lane conversation-facts (majordomo piece 2): ONE snapshot of what the key reaches. The builder (src/server/conversation-facts.js)
    // knows nothing of reach; each row is judged HERE by the one rule every verb asks (opener / grant / self), the caller marked
    // `self`, the rest only counted (beyondReach). A browser is listed when a reached conversation holds it, or nobody does.
    'conversations.list': async (args, ctx) => {
      if (!listFacts || typeof listFacts.list !== 'function') return { ok: false, code: 'not_ready', why: 'the conversation list is not wired yet' };
      const { caller, reach } = ctx;
      const snap = await listFacts.list();
      const selfKey = caller.sessionKey || `claude:${caller.conversationId}`;
      const rows = [];
      let beyond = 0, heldOut = 0, ended = 0;
      const unread = new Set(); let again = false;   // why a row could not be judged, each cause once; again = a later ask may judge one
      for (const r of snap.conversations || []) {
        const self = r.key ? r.key === selfKey : !!r.id && `webui:${r.id}` === selfKey;
        const cid = r.key ? r.key.slice(r.key.indexOf(':') + 1) : null;
        let v = null;
        if (r.state === 'ended' && ++ended % 25 === 0) await new Promise((go) => setImmediate(go));   // row B-96a4: each is read from the store
        if (!self) { try { v = r.state === 'ended' && cid ? reach(endedTarget(cid, r)) : reach(targetOf({ conversationId: cid, webuiId: r.id || null, groups: Array.isArray(r.groups) ? r.groups : [], ...require('./groups-hold.js').fact() }, r.groupsUnreadable === true ? null : lineageOfIds(Array.isArray(r.groups) ? r.groups : []))); } catch { v = null; } }   // the hold's fact: while the store is held a row's groups are UNKNOWN (a grant «… except G» never lists it)   // lane lg-group-parents (restack 415): + the row's ancestors — a grant naming a parent group lists its child's conversation, «… except P» never does; a lineage that cannot be read is unreadable (said in beyondWhy)
        if (self || (v && v.ok)) rows.push(self ? { ...r, self: true } : beltRow(r)); else beyond++;
        if (!self && v && v.code === 'groups_unreadable') { heldOut++; unread.add((v.unread && v.unread.cause) || 'the Task Groups could not be read just now'); again = again || !v.unread || !!v.unread.again; }   // a held refusal is SAID in the answer (beyondWhy), never a silent «beyond reach»
      }
      for (let i = 0; i < rows.length; i++) rows[i] = shownRow(endedByFor(rows[i], ctx.keyId));   // who ended it, toward an agent (lane end-obeys-verdict: must 5)
      const keys = new Set(rows.map((r) => r.key || (r.id ? `webui:${r.id}` : null)).filter(Boolean));   // a waiting fork holds a browser by its live name
      // a browser's name passes the same belt (a profile's label may be another conversation's words — lane browsers-stop)
      const browsers = Array.isArray(snap.browsers) ? snap.browsers.filter((b) => !Array.isArray(b.holders) || !b.holders.length || b.holders.some((k) => keys.has(k))).map((b) => (b && b.name ? { ...b, name: beltRow({ name: b.name }).name } : b)) : null;
      return { ok: true, at: snap.at, machine: snap.machine, desktops: snap.desktops, ...(snap.desktopsWhy ? { desktopsWhy: snap.desktopsWhy } : {}), conversations: rows, browsers, ...(browsers ? {} : { browsersWhy: snap.browsersWhy || 'not collected' }), beyondReach: beyond, pass: snap.pass, ...(heldOut ? { groupsUnreadable: true, beyondWhy: `${[...unread].join('; ')} — ${heldOut} conversation(s) could not be judged against this key's reach and are not listed${again ? ' until they can be' : ''}` } : {}) };
    },
    // THE MANAGER DESIGN'S PIECE 4: resume an ENDED conversation the way a person's Resume press does — the page's own resume road
    // run headless (src/server/inbox-reopen.js reopen, through the one line), NOTHING sent into it and nothing billed (a person's
    // create: no spend row). A resume nobody pressed must not start a turn nobody pressed (主开发 02:23Z): from the conversation's
    // KEPT RECORD it refuses by name an active goal, a CLI timer mark, and — on a harness whose resume continues a goal by itself
    // (its declared row) — a goal the record cannot speak for (src/resume-line.js resumeVerdict). Not conversations.open: the
    // open spec stays closed.
    'conversations.resume': async (args, ctx) => {
      const { reach } = ctx, NO_SUCH = 'no conversation by that id — live, or ended on this machine';
      const note = 'background tasks it had started ended with its process, and the resume does not restart them; nothing was sent to it';
      const hit = findSession(args.target);
      if (hit) {   // NOT ENDED: refused by name (a resume that RACED a person's press answers `already` below — inbox-reopen's road)
        const [s, id] = hit;
        const glr = groupsOfLive(s, id), v = reach(targetOf({ conversationId: idOf(s), webuiId: id, groups: glr || [], ...require('./groups-hold.js').fact() }, glr === null ? null : lineageOfIds(glr)));   // the hold's fact (as the end verb's)   // lane lg-group-parents (restack 415): + the lineage, and own groups that could not be read are unreadable (groupsOfLive's null — as the end verb's)
        if (!v || !v.ok) return { ok: false, code: (v && v.code) || 'not_granted', why: (v && v.why) || 'the key does not reach that conversation', noticeName: s.name || args.target || null, ...(v && v.reach ? { reach: v.reach } : {}) };   // ONE shape for a live and an ended conversation
        const key = keyOf(s);
        return { ok: false, code: 'not_ended', why: 'there is nothing to resume — message it instead (its link is in this answer)', noticeName: idOf(s) || id, sessionKey: key, sessionId: id, link: key ? `vibespace://conversation/${key}` : null };
      }
      const seen = {}; let d = await endedOf(args.target, seen);
      if (!d || !d.conversationId) return { ok: false, code: 'not_found', why: NO_SUCH, noticeName: args.target || null };
      const label = d.name || args.target;
      const judged = () => reachesEnded(d, reach);
      let v; ({ d, v } = await heardFirst(args.target, d, reach, seen)); let inList = seen.list || null;
      const askList = async () => inList || (inList = (await listedRow(d.sessionKey)) || { answered: false, row: null });
      // WHERE A GROUP DECIDES and neither the last list nor its kept record names its folder, the list is asked for its row BEFORE the refusal (what the mode asks for further
      // down, asked once: at most one fresh sweep), and it is judged by the folder that names: refused first, such a key never came to that ask, and on a hub no page polls nothing
      // else reads the list anew. No record and no row: there is no such conversation. A list that did not answer: «try again in a moment», never «not known here»
      if (v && !v.ok && v.code === 'groups_unreadable' && d.folderUnknown === true) {
        let l = null, k = null; try { l = await askList(); k = await resumeFactsOf(d.sessionKey); } catch { }
        if (!l || l.answered !== true) d = { ...d, folderUnknown: false };
        else if (l.row) { try { d = deadOf(args.target, { cwd: l.row.cwd || null, hostId: l.row.hostId || l.row.host || null }) || d; } catch { d = { ...d, folderUnknown: false }; } }   // (a store that throws there: the first reading stands, and it is «try again»: the list does name a folder)
        else if (k && k.kept === false) return { ok: false, code: 'not_found', why: NO_SUCH, noticeName: args.target || null };
        v = judged();
      }
      if (!v || !v.ok) return { ok: false, code: (v && v.code) || 'not_granted', why: ((v && v.why) || 'the key does not reach that conversation') + byHand(d, v, 'resume'), noticeName: label, ...(v && v.reach ? { reach: v.reach } : {}) };
      const backend = d.sessionKey.slice(0, d.sessionKey.indexOf(':')) || 'claude';
      let facts = null; try { facts = (await resumeFactsOf(d.sessionKey)) || null; } catch { facts = null; }
      // row B-0b2c: a person may have resumed it since, and it goes on under another id: the one this key names is not started beside it. Asked here, and once more by the reopen itself (`still`): it waits in the line
      // No end of it on record (it ended long ago, its record went as another window showed its id, or it ended by itself on a paired machine): any change of that id counts, but for one that is older than what was
      // written LAST in it, by the list's row: written to after it had gone on, that id was opened again as a conversation of its own, and it is that one
      // …and nothing says yet which machine it would start on (row B-7c5e): one that may run on ANY machine is held till the list's row names this start's, which asks its own machine itself
      let wrote = 0, where = null, unlisted = false; const called = (at = null) => (typeof wentOn === 'function' ? wentOn(d.conversationId, d.sessionKey, { ...(facts && facts.kept ? facts : { kept: true, stoppedAt: wrote, hostId: where }), ...(at ? { hostId: at.hostId } : {}) }) : null);
      let no = called();
      if (no && (no.away || RENAMED[no.code]) && !(facts && facts.kept)) { try { const l = await askList(), r = (l && l.row) || {}; unlisted = !l || l.answered !== true; wrote = Number(r.startedAt) || 0; where = r.hostId || r.host || null; } catch { unlisted = true; wrote = 0; where = null; } if (wrote || where) no = called(); }
      if (no && no.away && typeof askAway === 'function') { await hearsOf(d.conversationId, (facts && facts.kept ? facts.hostId : where) || null); no = called(); }   // (row B-7c5e: that machine is asked now that somebody wants the conversation, and may say that it has ended there)
      if (no && no.away === true && unlisted) return { ok: false, code: 'store_unread', why: 'it may still run on a paired machine, and the conversation list, which says where it would start, could not be read — ask again once it is read', noticeName: label };
      if (no) return { ok: false, code: no.code, why: renamedWords(no), noticeName: label };
      // MAY IT COME BACK AT ALL: asked now, and once more when its turn in the line comes, over its record as it is then
      const byPerson = (f) => (ctx.team ? require('../team-opening.js').broughtBack(require('../delivery-wake.js').endedHow(f && f.kept ? f : null), { mode: f && f.mode, code: f && f.byItself ? f.byItself.code : null }) : null);   // row B-5418: what a person ended only the person brings back
      const stays = (f) => {
        const no = byPerson(f); if (no) return no;
        let archived = null; try { archived = isArchived(d.sessionKey); } catch { archived = null; }
        if (archived === null) return { ok: false, code: 'store_unread', why: 'the conversation list could not be read — whether that conversation is archived is not known; ask again once it is read' };   // B-225b R3
        let row = null; try { row = resumeRowOf(backend) || null; } catch { row = null; }
        const verdict = require('../resume-line.js').resumeVerdict({ ...(f || { goal: 'unknown', timerMark: null, mode: null }), archived: !!archived }, row || { resumeContinues: 'unread', headless: false });
        return verdict.ok ? null : { ok: false, code: verdict.code, why: verdict.why };
      };
      { const no = stays(facts); if (no) return { ...no, noticeName: label }; }
      if (!resumeLine) return { ok: false, code: 'not_ready', why: 'the resume line is not wired yet' };
      // THE MODE IT COMES BACK IN (round 561, 主开发 r16199 M1): judged by the KEY'S list as its opening was (the engine's reopenMode), and handed to the start. Without
      // it the reopen took the gear's or the instance's setting, normally none, and the CLI its folder's: a key for the built-in mode alone ended its own
      // conversation, resumed it, and had one that skips every question
      let at = { cwd: (facts && facts.cwd) || null, hostId: (facts && facts.hostId) || null };   // (no kept record: an old conversation, known by its transcript alone — its folder is the list's)
      let folderLate = false;   // (a list that did not answer is «ask again», never «not known»)
      if (!at.cwd) { try { const l = await askList(); folderLate = !l || l.answered !== true; if (l && l.row) at = { cwd: l.row.cwd || null, hostId: at.hostId || l.row.hostId || l.row.host || null }; else if (!folderLate && facts && facts.kept === false) return { ok: false, code: 'not_found', why: NO_SUCH, noticeName: args.target || null }; } catch { folderLate = true; } }   // (no record and no row: deadOf answers for any id, a mistyped one too — nothing the owner could do about its mode)
      const savedNow = () => { try { return { saved: savedModeOf(d.sessionKey) || null }; } catch (e) { return { no: { ok: false, code: 'store_unread', why: `the settings a person saved for it could not be read (${String((e && e.message) || e).slice(0, 160)}); ask again once they are` } }; } };
      const ranIn = (f) => (f && typeof f.permission === 'string' ? f.permission : null), { saved = null, no: unsaid = null } = savedNow(); if (unsaid) return { ...unsaid, noticeName: label };
      const own = specTables().byBackend[backend] || {};
      const mode = typeof ctx.reopenMode === 'function' ? await ctx.reopenMode({ backend, conversationId: d.conversationId, ranIn: ranIn(facts), openedIn: (facts && facts.openedIn) || '', asksEach: !!(facts && facts.asksEach), saved, builtIn: own.permissionBuiltIn || null, builtInAlso: own.permissionBuiltInAlso || null, offered: (m) => modeLabelOf(m) !== null, folderLate, ...at }) : { ok: false, code: 'not_ready', why: 'this key\'s limits cannot be judged here' };
      if (!mode || !mode.ok) return { ok: false, code: (mode && mode.code) || 'permission_not_allowed', why: (mode && mode.why) || 'its permission mode could not be judged', ...(mode && mode.field ? { field: mode.field } : {}), ...(mode && mode.missing ? { missing: { mode: mode.missing, label: modeLabelOf(mode.missing) } } : {}), noticeName: label };
      let waits = false, rested = false, owed = false;   // (one that starts at once was judged just now) · it has rested in the line, so a minute or many have passed · its asker was told «queued»
      // (the Task Groups it is in by then: the reach is judged over them, 主开发 r16921. Looked up as at the first asking: by its kept record's place, and by the list's row where only that names its folder)
      const targetNow = async () => { let now = null; try { now = await endedOf(d.sessionKey); const row = inList && inList.row; if (now && now.folderUnknown === true && row) now = deadOf(d.sessionKey, { cwd: row.cwd || null, hostId: row.hostId || row.host || null }) || now; } catch { now = null; } return asTarget({ ...(now || { groups: [], inherited: null, groupsUnreadable: true }), conversationId: d.conversationId }); };
      // IT RUNS (主开发 r17863): the person brought it back while this waited. The hub deletes the record of its end then, so whatever is read of that says «nobody knows how it ended», or «its queue is not known»: asked first, and once more before any refusal
      const asker = { id: String((ctx.caller && ctx.caller.conversationId) || ''), at: Number(ctx.caller && ctx.caller.askedAt) || Date.now() }, runs = () => { const live = findSession(d.sessionKey); return live ? { ok: true, already: true, sessionId: live[1] } : null; };
      // (whether it goes on under another id by now is asked before all else: what is asked of the one it was finds that one in no team, or ended by a person, which is not why. Where the list of the changed ids cannot be read just now, one that waits rests, as with any other store)
      const goneOn = (at = null) => { const no = called(at); return no && waits && no.code === 'names_unread' ? { ...no, rests: true } : no; };
      // (row B-7c5e: a machine that may run it still is asked at its turn too, as it was at the first asking, and may say that it has ended there)
      const goneNow = async () => { const no = goneOn(); if (!no || !no.away || typeof askAway !== 'function') return no; await hearsOf(d.conversationId, (facts && facts.kept ? facts.hostId : where) || null); return goneOn(); };
      const yet = async () => { if (!waits) return null; const went = await goneNow(), said = (went && !went.away && went) || runs() || went; if (said) return said; const no = await stillMay(); return no && (runs() || no); };   // (`runs` again: the person's start may have come while those were read)
      const stillMay = async () => {   // (a person may have opened and ended it meanwhile, archived it, or saved another mode for it)
        if (typeof ctx.still !== 'function') return null;
        let f = null, unread = false; try { f = (await resumeFactsOf(d.sessionKey)) || null; unread = !!(f && f.unread); } catch { unread = true; }
        const no = stays(f); if (no) return unread && no.code !== 'archived' ? { ok: false, code: 'store_unread', why: 'its kept record could not be read' } : no;   // (what an unread record does not say ends nothing)
        if (rested && f && f.run && facts && !facts.unread && f.run.id !== (facts.run || {}).id) return { ok: false, code: 'not_ended', why: 'it has run since this resume was asked for, and ended again: who wants it back asks again' };   // (what was asked for is over: nobody asked for a start after that run's end)
        const s = savedNow(); return s.no || ctx.still({ ranIn: ranIn(f), saved: s.saved, cwd: (f && f.cwd) || at.cwd, ...(rested ? { target: targetNow } : {}) });
      };
      // WHO WAS TOLD «QUEUED» IS TOLD ONCE THAT IT DID NOT START (主开发 r16921 (2)): it asked `status` for nothing until now, and only the journal knew. At its next turn, at no cost; a start says nothing, for `status` answers it.
      // ONCE AN ASKER, however often it asked while that waited (r17863; «asking again keeps its place» invites it): the last ask says it (`tells`), and one that has joined the start itself says it in its answer
      let mine = null; const asked = async () => { mine = await yet(); return mine; };   // (of several who asked for the same one, each hears its own reason)
      const slot = `${asker.id} ${d.sessionKey}`, before = tells.get(slot) || null;
      const ended = (r) => { if (tells.get(slot) !== asked) return; tells.delete(slot); if (!owed || r.ok !== false) return; const no = mine || r; try { tellAsker(asker, { key: d.sessionKey, code: no.code || null, why: (no.away || RENAMED[no.code] ? renamedWords(no) : no.why) || null }); } catch { /* the journal has the end, with its reason */ } };
      const q = resumeLine.submit({ target: d.sessionKey, by: ctx.team ? `team:${ctx.team}` : ctx.keyId, payload: { cwd: (facts && facts.cwd) || '', hostId: (facts && facts.hostId) || null, actBy: SPEC.actByOf(ctx.team ? byOf(ctx.caller, null, ctx.team) : { kind: 'automation', key: ctx.keyId }), judged: { permission: mode.mode || null, ranIn: ranIn(facts), ...(mode.less ? { less: true } : {}), ...(ctx.team ? { here: true, ...(mode.pick === undefined ? {} : { tools: mode.pick }) } : {}) }, byKey: true, yet: asked, leave: typeof ctx.leave === 'function' ? ctx.leave : null, over: (r) => { rested = true; if (typeof ctx.over === 'function') ctx.over(); if (r) ended(r); else mine = null; }, still: (at) => { const n = goneOn(at); if (n && n.away && typeof askAway === 'function') void hearsOf(d.conversationId, at ? at.hostId : null); return n; } } });   // (row B-7c5e: …on the machine this start will be on; the one that may run it is asked meanwhile, for the next time)
      waits = !!(q.ok && q.position > 0);
      if (!q.ok) return { ok: false, code: q.code, why: `${q.count} of this ${ctx.team ? 'team' : 'key'}'s resumes wait their turn — ask again once one of them has started (conversations status names it live)`, count: q.count, noticeName: label };
      if (typeof ctx.keeps === 'function') ctx.keeps();   // the line says when its start has ended (`over`), also past the bound of this answer
      const base = { target: d.conversationId, sessionKey: d.sessionKey, link: `vibespace://conversation/${d.sessionKey}`, desktop: (() => { try { return rowDesktopOf(d.sessionKey) || null; } catch { return null; } })(), note };
      const ran = q.joined ? { joined: true } : mode.mode ? { permission: mode.mode } : {};   // (joined to a start another asker put in the line: that one's mode, not told here — and said so)
      owed = q.position > 0; if (owed || before) tells.set(slot, asked);
      if (q.position > 0) return { ok: true, queued: true, position: q.position, next: `conversations status ${d.sessionKey} answers once it runs; asking again keeps its place`, ...ran, ...base };
      const r = await q.result; if (before && r && r.rests && tells.get(slot) === asked) tells.set(slot, before);   // (it rests on: whoever was to tell its end still is)
      if (r && !r.ok && (r.away || RENAMED[r.code])) return { ok: false, code: r.code, why: renamedWords(r), noticeName: label };
      if (r && r.rests) return { ok: false, code: r.code, why: `${r.why}. The resume that was asked for before this one waits in the line and is looked at again each minute`, noticeName: label };   // (joined to one whose turn had just come)
      if (!r || !r.ok) return { ok: false, code: r && ['permission_not_allowed', ...require('../window-standing.js').WAITS_FOR_WINDOW, require('../resume-line.js').STILL_RUNS, require('../resume-line.js').LOOK_UNREAD, 'key_revoked', 'not_ended', ...(ctx.team ? [...require('../team-opening.js').START_CODES, 'set_by_person'] : ['team_member']), ...Object.values(require('../automation-keys.js').LIMIT_CODES)].includes(r.code) ? r.code : 'resume_failed', why: `${(r && r.why) || 'the create gave no reason'} — a person can resume it from its window`, noticeName: label };
      return { ok: true, sessionId: r.sessionId, ...(r.already ? { already: true, ...(q.joined ? { joined: true } : {}) } : q.joined || !r.permission ? ran : { permission: r.permission }), ...base };   // (already: a page's start, or a person's in flight — the mode is that one's, not told here)
    },
    // B-2083 unit A (主开发 r5167 / r5180): set or clear the target's POOL PIN through the person's pin road's ONE writer (the `pin` its
    // owner hands over — pinConversation). A member of the target's own pool is judged first by the MONEY LAW (PURE pinMoneyVerdict
    // over THE spend guard's reader): paid overage, usage credits, a paying state unknown or unread ⇒ paid_member, nothing written; any
    // other refusal is the writer's own, by its name (not_pooled · remote_session · not_member · no_session · pin_not_saved).
    // «automatic» clears the pin (no member: the pool's own placement decides again, no money judged here). Nothing starts a turn.
    // The reply says how long the pin holds (PIN_HOLDS): the page's own resume carrier is the page's to write.
    'conversations.pin': async (args, ctx) => {
      const t = reached(args.target, ctx);
      if (!t.ok) return t;
      const label = t.s.name || args.target || null;
      const member = args.automatic ? null : args.member;
      const guard = (id) => require('../automation-keys.js').pinMoneyVerdict(O().memberOverage(id), id);
      const r = await O().pinConversation(t.id, member, { by: `automation:${ctx.keyId}`, guard });
      if (!r || !r.ok) return { ok: false, code: (r && r.code) || 'failed', why: (r && (r.why || r.error)) || 'the pin was not changed', noticeName: label };
      return { ok: true, target: idOf(t.s) || t.id, member: (r.pinned && r.pinned.memberId) || null, placed: !!r.placed, reason: r.reason || null, ...(r.code ? { note: r.code } : {}), current: r.current || null, holds: PIN_HOLDS };
    },
    // lane login-request-card (majordomo piece 3b): an agent PROPOSES ending conversations it can see — ONE For-you card per proposer
    // (src/server/end-proposals.js); a target outside the key's reach is refused by name, nothing filed; nothing ends here
    'conversations.propose': async (args, ctx) => {
      if (!proposals || typeof proposals.propose !== 'function') return { ok: false, code: 'not_ready', why: 'the proposal card is not wired yet' };
      // B-44f3 (its second read's should): For you held unread refuses the card BY NAME — its code reaches the agent (never «failed»)
      try { return await proposals.propose({ targets: args.targets, why: args.why }, { ...ctx, reach: (t) => ctx.reach({ ...t, ...windowOf(t && t.webuiId) }) }); } catch (e) { if (e && e.code === 'todos-unread') return { ok: false, code: 'todos-unread', why: e.message }; throw e; }
    },
    // lane browsers-stop (majordomo piece 6): stop ONE running browser by its id, through the keeper's own stop (reason
    // `manager`: automatic for the kept tabs, never deliberate). ONE PURE verdict decides (src/browser-profiles.js stopVerdict):
    // refused while a person drives, watches or browses in it, while a holder's turn runs or is unknown, while a holder is
    // outside the key's reach — every unknown refuses. The rows come from the keeper (stopRows: a read, no file).
    'browsers.stop': async (args, ctx) => {
      if (!browsers || typeof browsers.rows !== 'function' || typeof browsers.stop !== 'function') return { ok: false, code: 'not_ready', why: 'the browser keeper is not wired yet' };
      // piece 6 meets the hold laws: while the browser registry is unread the keeper refuses BY NAME — never «no running browser»
      let rows = null; try { rows = browsers.rows(); } catch (e) { if (e && e.code === 'store_unread') return { ok: false, code: 'store_unread', why: `${e.message} — nothing was stopped`, noticeName: args.id }; rows = null; }
      if (!Array.isArray(rows)) return { ok: false, code: 'not_ready', why: 'the browser keeper did not answer — nothing was stopped' };
      const row = rows.find((r) => r && r.id === args.id) || null;
      if (!row) return { ok: false, code: 'already_stopped', why: 'no running browser by that id — nothing was stopped', noticeName: args.id };
      // each holder: its conversation (the live session by its webui id) and the key's reach over it; a holder that is not
      // running here is UNKNOWN (its own reason), never «outside your reach»
      const holders = (Array.isArray(row.holders) ? row.holders : []).map((h) => {
        const s = h && h.sessionId ? activeSessions.get(h.sessionId) || null : null;
        if (!s) return { turn: null, granted: false, unknown: true };
        // piece 6 meets the hold laws and the lineage law: the ONE target every reach door hands (targetOf) — the groups hold's fact
        // and the ancestors of the holder's groups; a group read that fails (groupsOfLive null) is refused unreadable BY NAME
        const glr = groupsOfLive(s, h.sessionId), gl = glr || [];
        let v = null; try { v = ctx.reach(targetOf({ conversationId: idOf(s), webuiId: h.sessionId, groups: gl, ...require('./groups-hold.js').fact() }, glr === null ? null : lineageOfIds(gl))); } catch { v = null; }   // the stop's reach (as the end verb's)
        return { turn: h && h.turn !== undefined ? h.turn : null, granted: !!(v && v.ok), ...(v && v.code === 'groups_unreadable' ? { unreadable: true } : {}),
          ...(h && (h.job === 'running' || h.job === 'unknown') ? { job: h.job } : {}),   // r14986 C2: a running job's handle is «in use»
          ...(v && v.code === 'team_member' ? { team: String(v.why || 'a conversation holding it is a member of a team') } : {}),   // row B-5418: said as it is, for no wider reach would cure it
          ...(v && v.code === 'excepted' ? { excepted: { why: String(v.why || 'the owner left that conversation out of this grant\'s reach'), ...(v.reach ? { reach: v.reach } : {}) } } : {}) };   // round wztkervx5 (a): the exception's own words
      });
      const v = require('../browser-profiles.js').stopVerdict({ live: true, holders, kind: row.kind || null, takenOver: typeof row.takenOver === 'boolean' ? row.takenOver : null,
        watched: Number.isInteger(row.viewers) ? row.viewers > 0 : null, personBrowsing: typeof row.personBrowsing === 'boolean' ? row.personBrowsing : null,
        inFlight: row.inFlight || null, tabsKept: row.tabsKept === true, closeTabs: args.closeTabs === true,
        // 主开发 r14958 (D): the facts «no conversation holds it» is said by (the person's own row, the idle clock) — the keeper's row
        person: row.person || null, awayForMs: row.awayForMs, keepMs: row.keepMs, idleLimitMs: row.idleLimitMs, idleForMs: row.idleForMs, settingsHeld: row.settingsHeld === true });
      if (!v.stop) return { ok: false, code: v.code, why: v.why, noticeName: row.name || row.id, ...(v.reach ? { reach: v.reach } : {}) };   // an exception's refusal names the grant's reach, as reached() does
      let r = null;
      try { r = await browsers.stop(row.id); } catch (e) { if (e && (e.code === 'store_unread' || e.code === 'stop_facts_unsupported' || e.code === 'host_unavailable')) return { ok: false, code: e.code, why: `${e.message} — ${e.code === 'host_unavailable' ? 'whether it stopped there is not known (the request may have reached the machine)' : 'nothing was stopped'}`, noticeName: row.name || row.id }; /* B-e799: a paired machine that cannot be asked (unreachable, or its agent predates the structured answer) refuses by name */ return { ok: false, code: 'not_freed', why: `the keeper could not stop it — ${(e && e.message) || 'no reason given'}; nothing was freed`, noticeName: row.name || row.id }; }
      // THE ANSWER TELLS THE TRUTH ABOUT WHAT WAS FREED: «not freed» is not ok
      if (!r || r.freed !== true) return { ok: false, code: 'not_freed', why: `not freed — ${(r && r.why) || 'the keeper did not say it stopped'}`, noticeName: row.name || row.id };
      const tabs = row.kind === 'own' ? 'Its tabs reopen at the next browser command.' : row.kind === 'helper' ? 'A helper\'s browser keeps nothing: its tabs are closed.' : `Its tabs closed; its sign-ins stay${row.machine ? ` in its folder on ${row.machine}` : ''}.`;
      return { ok: true, id: row.id, kind: row.kind, ...(row.machine ? { machine: row.machine } : {}), freed: true, tabs };
    },
    'groups.invite': async (args, ctx) => {
      const t = reached(args.target, ctx);
      if (!t.ok) return t;
      const cid = idOf(t.s);
      if (!cid) return { ok: false, code: 'pending', why: 'the conversation has not reported its id yet — poll conversations.status, then invite' };
      const r = await O().inviteToGroup(args.group, [cid], byOf(ctx.caller, ctx.keyId), { quiet: true });
      return r && r.ok ? { ok: true, target: cid, group: args.group } : { ok: false, code: (r && r.code) || 'failed', why: (r && (r.error || r.why)) || null }; // ids only — the engine's added / already lists are members' display names (a peer's words)
    },
  };
}

// WHAT AN ENDED RUN HAD (主开发 r15027): noted as the run ends — a Terminate's own body (src/ws-handler.js), an exit by itself
// (src/server/session-stdout.js; the hub's own pool restart ends through a Terminate's body) — with what was SAVED as it began (r15096) — and read by
// the create that names it (`restartOf`, src/ws-create.js; the rule is PURE src/resume-continuity.js restartCarry). MEMORY ONLY, no
// store: a hub restarted in between holds none, and the create asks that run's KEPT RECORD (主开发 r16359: boot-restore keptRunOf), else
// takes the narrower road. One list a server instance (its live map is the key), the newest RUNS_KEPT
const RUNS_KEPT = 500;
const endedRuns = new WeakMap();   // activeSessions → Map(webui id → runValuesOf)
// …AND WHAT IT STILL OWED (主开发 r15159, src/stated-picks.js): a pick made while the store took nothing does not end with its run — settlePicks
// lands it, before any live one. Its own id known, and never a fork's source; `whose` = whose conversation it showed as it ended (row B-4480: nobody asks after an end, so what was still being asked
// is not to be known). The same list, the same bound. A run that a start of the hub finds dead lands the same way (row B-89ee: src/server/boot-restore.js owedByDead, off its record)
const endedPicks = new WeakMap();   // activeSessions → Map(webui id → the few facts settlePicks reads)
const endedOwing = (activeSessions) => (activeSessions && endedPicks.get(activeSessions)) || new Map();
/** a start's pick that is let go is said (主开发 r16791): one journal line a window, by its code, the kinds of pick alone and never a value */
function saidDropped(id, code, kinds) { if (kinds.length) console.warn(PICKS.droppedLine(id, code, kinds)); }
const lineWindow = (id) => String(id).split('|')[0];   // (`window|conversation`: what a conversation that was left is still owed, owedLeft: a line names the window)
const notesGo = new WeakMap();   // session → the id this hub carries its note of what was saved to (savedGoesOn), while that note is the earlier one's still
const keepsConversations = (backend) => { try { return !!require('../harnesses').harnessOf(backend || 'claude').store; } catch { return false; } };
/** what it had, as a restart is handed it. A fork that still waits for its first message shows its SOURCE's id: a restart that names both would be the source's, and what the fork's start owes its Task Groups is no debt of that one */
const valuesOf = (session) => { const v = runValuesOf(session), to = notesGo.get(session); if (v && v.unsaid && spokenIn(session._normalizer)) delete v.unsaid; if (v && to && v.ids.includes(to)) v.goesTo = to; return v && v.owes && liveForkPending(session) ? { ...v, owes: null } : v; };
// A CONVERSATION's LAST END that this hub saw (主开发 r17255: one list for all who ask), by its program and its OWN id (a fork that waits shows its source's, and is nobody's), of the run the hub still lists
// as it ends: WHERE IT WORKED, on whatever machine (row B-11fa: a run that ends by itself on a paired machine keeps no record, and one from before it would be taken for the last word); and beside it, machine
// by machine, WHICH CHAT ITS UNSENT WORDS STAND UNDER (row B-cf46, 主开发 r17167: a copy on another machine has a box of its own; a terminal has none, and leaves the chat's as it is; one of the third mode, Chat (interactive), has one: row B-1c52). The same list a
// server instance, the same bound. A survivor of a restart whose files are still being read ends as a listing that says WHICH conversation it is and no more (boot-restore filesPending, `conv`): the place noted before
// it is the last word no longer, and none is said in its stead (主开发 r17296). One whose record could not be read names no conversation: nobody can say whose earlier end it follows. A run that a
// start of the hub finds dead is asked what it owed alone (`noteOwed`): no end this hub saw, so it moves nothing here
const lastEnds = new WeakMap();   // activeSessions → Map(`<program>:<id>` → { cwd, hostId, at, chats: Map(machine → webui id) }, or `chats` alone: where it ended is not known)
const endKey = (backend, id) => `${backend || 'claude'}:${id}`;
// A RUN THAT A FLAG TYPED INTO THE EXTRA ARGUMENTS BEGAN (row B-eccc, src/ws-create.js) has the id a person wrote, beside a folder that a person may have mistyped. Until a turn of it ends well, or it has written more than a program does that finds none, nobody knows that its
// program FOUND that conversation: what is kept of that one's last run (its record, where it worked) stands as it was, and an end leaves nothing in its place. In memory alone: a hub that ends in those moments forgets it, and the run is that conversation's like any other
const typedRuns = new WeakMap(), FINDS_NONE = 32768;   // characters of output: such a program ends at once, or asks first whether this folder is trusted; one that works draws its screen anew many times a minute, one that waits to be read may stay below it for long
// `undo`: what takes back a note that its start had to make (the chain of its file copies: src/server/file-checkpoint-chains.js noteOpen, asked through `notes`, once its window stands), asked where the program says that it knows no such conversation, and nowhere else: a quiet run may have changed files.
// Neither of the two may break who asks: a program without a window, or a dead one that stays in the list, is worse than a chain
const chainAsked = (f, what) => { try { return f(); } catch (e) { console.warn(`[file-checkpoint-chains] a start by a typed flag was not ${what} (${(e && e.code) || 'an error'})`); return null; } };
// …AND THE NAME A PERSON TYPED BESIDE THAT FLAG (主开发 r17800) is that conversation's own where it has none, once the run is proven: by a turn that ended well, or by what it has written. Till then a mistyped id would be named; a window that shows another conversation by then,
// and a run that ends unproven, leave it unsaved, and that is said. `nameDue` → the name to save now (once), '' = not now, or never (`as`: whose conversation it is asked as, for a window that is nobody: heldAs) · `nameUnsaid` → is one owed still as that run ends: said once, and
// kept, for an end that was refused leaves the run · `nameGone`: a window that leaves that conversation has its name saved there already (savePicksLeft)
const typedNames = new WeakMap();   // session → { id: the conversation it was typed for, name, said }
const shows = (s, id) => !!id && (s.backendSessionId === id || s.claudeSessionId === id);
// …AND HOW MUCH ITS PROGRAM HAS WRITTEN (`much`: once it was enough it stays so, for the window's output lets its oldest go). A chat's output holds lines that are not the program's: a person's message, as this hub writes it and as the wrapper does, and the wrapper's word of
// its own queue. A long first message would prove an id that was mistyped, so they are left out: by the line, off the output as it stands
const NOT_ITS = /"_fromWebui":true|^.{0,160}"kind":"user"|"(?:type|kind)":"queue(?:_changed|d_input)"/;
const wroteOf = (s) => { const out = String(s.buffer || ''); return s.mode === 'chat' && out.length > FINDS_NONE ? out.split('\n').reduce((n, l) => n + (NOT_ITS.test(l) ? 0 : l.length + 1), 0) : out.length; };
const muchOf = (s) => { const t = typedRuns.get(s); return !!t && (t.much || (t.much = wroteOf(s) > FINDS_NONE)); };
const typedRun = { begins: (s, name = '') => { const id = s.backendSessionId || s.claudeSessionId; typedRuns.set(s, { id, undo: null }); if (name) typedNames.set(s, { id, name }); },
  nameDue: (s, as = s) => { const n = typedNames.get(s); return n && shows(as, n.id) && !typedRun.unproven(s) && typedNames.delete(s) ? n.name : ''; }, nameGone: (s, id) => { if ((typedNames.get(s) || {}).id === id) typedNames.delete(s); },
  nameUnsaid: (s) => { const n = typedNames.get(s); return !!n && !n.said && (n.said = true); }, named: (s) => typedNames.has(s),
  notes: (s, note) => { const t = typedRuns.get(s); if (t) t.undo = chainAsked(note, 'noted'); }, found: (s) => { typedRuns.delete(s); },
  lost: (s) => { const t = typedRuns.get(s), it = !!t && !muchOf(s), undo = it && t.undo; if (it) t.none = true; if (undo) { t.undo = null; chainAsked(undo, 'taken back'); } return it; },   // → was it such a run, whatever id its window goes by now (the line that says so may carry one of its own, which the hub adopts)
  none: (s) => (typedRuns.get(s) || {}).none === true,   // (…and it was said)
  is: (s) => { const id = (typedRuns.get(s) || {}).id; return !!id && (s.backendSessionId === id || s.claudeSessionId === id); }, unproven: (s) => typedRun.is(s) && !muchOf(s) };   // (a window that shows another conversation by now is that one's)
function noteEnd(activeSessions, id, session) {
  const unread = session ? session._metaUnread : null, own = session && activeSessions.get(id) === session ? (unread ? unread.conv : addressableId(session)) || require('../window-standing.js').endsIn(session) : null; if (!own) return;   // (row B-8656: a chat that is nobody for the moment ends in the one its clear began, and a Resume of that one finds this run's box)
  let ends = lastEnds.get(activeSessions);
  if (!ends) lastEnds.set(activeSessions, ends = new Map());
  const k = endKey((unread || session).backend, own), chats = ends.get(k)?.chats || new Map();
  if (!unread && (session.mode === 'chat' || session.form === 'interactive')) chats.set(session.host || '', id);
  const before = typedRun.unproven(session) ? ends.get(k) || {} : null;   // (row B-eccc: where it was before)
  ends.delete(k); ends.set(k, unread ? { chats } : before ? { ...before, chats } : { cwd: session.cwd || null, hostId: session.host || null, at: Date.now(), chats });
  if (ends.size > RUNS_KEPT) ends.delete(ends.keys().next().value);
}
/** `key` = `<program>:<id>` → { cwd, hostId, at } | null: this hub saw no end of it since its own start (or RUNS_KEPT others since), or the last one says no place */
function endedPlaceOf(activeSessions, key) {
  const n = lastEnds.get(activeSessions)?.get(String(key || ''));
  return n && n.at ? { cwd: n.cwd, hostId: n.hostId, at: n.at } : null;
}
function noteRun(activeSessions, id, session, { stands = null } = {}) {   // stands: noteOwed's
  if (!activeSessions || typeof id !== 'string' || !id) return;
  noteEnd(activeSessions, id, session);   // …before its values are asked: a run this hub met on another machine ended there too, though nobody could read what it ran with
  const v = valuesOf(session); if (!v) { if (typedRun.named(session)) noteOwed(activeSessions, id, session, { stands }); return; }   // (what it ran with is not known; the name typed for its conversation is)
  let runs = endedRuns.get(activeSessions);
  if (!runs) endedRuns.set(activeSessions, runs = new Map());
  runs.delete(id); const as = require('../window-standing.js').startAsNow(require('../older-in-place.js').asOpened(session)); runs.set(id, as ? { ...v, startAs: as } : v);
  if (runs.size > RUNS_KEPT) runs.delete(runs.keys().next().value);
  noteTicks(id, session, stands);
  noteOwed(activeSessions, id, session, { stands });
}
/** …AND WHAT WAS TICKED FOR ITS CONVERSATION AND IS NOT GIVEN YET (row B-604a): offered with it. `stands`: as noteOwed's. A run that a start of the hub finds dead is asked the same (src/server/boot-restore.js owedByDead) */
function noteTicks(id, session, stands = null) { try { shared.ticks?.ended(id, session, { shows: heldAs(session), stands }); } catch (e) { const cause = errWord(e); console.warn(`[ticks] ${id}: what was ticked for it was not offered with its conversation: ${cause}`); } }
/** …and where a window goes on with another conversation (a paired machine's terminal that opened a new program: src/server/boot-restore.js letGoThread): what the one it leaves was not given yet is offered with that one, and the
 *  next one is owed what was ticked, anew. `ticksKept`: what its record holds of the debt */
function ticksLeft(id, session, cid) { try { const t = shared.ticks; if (!t) return; t.wentOn(id, session, cid); t.owesNext(session); } catch (e) { const cause = errWord(e); console.warn(`[ticks] ${id}: what was ticked for the conversation it left was not offered with it: ${cause}`); } }
/** …a conversation goes on under another id (src/server/task-groups-wiring.js followIdChange): each window that counts it among those that have what was ticked there counts the new one */
const ticksMoved = (from, to) => { shared.ticks?.moved(from, to); };
/** A PAGE FROM BEFORE THIS RELEASE writes what was ticked by itself (src/server/start-ticks.js refuses): its create is marked, and the two doors that give a grant ask */
const oldForm = (session) => { shared.ticks?.oldForm(session); };
const oldPageGives = async (kind, id, cids) => (shared.ticks ? shared.ticks.refuses(kind, id, cids) : null);
const ticksKept = (session) => (shared.ticks ? shared.ticks.kept(session) : session._ticked || null);
/** …what a restart goes on with of what the run it names still owed (`owes`: that run's note, or its kept record's; task-membership startCarried): its groups, and of the ticks those that stand offered still → the same, or null: nothing */
function stillOwed(key, owes) { const { ticked = null, ...rest } = owes || {}, on = (ticked && shared.ticks && shared.ticks.goesOn(key, ticked)) || null; return rest.mark || on ? { ...rest, ...(on ? { ticked: on } : {}) } : null; }
/** …and a create's own ticks, judged once as it is heard (PURE askedOf): `ws._personPage`, the proof its socket has, for a grant is a person's → { ok, said, rows } | a refusal by name */
const ticksAsked = (raw, ws) => TICKS.askedOf(raw, { person: !!ws && ws._personPage === true, nameOf: (kind, id) => (shared.ticks ? shared.ticks.nameOf(kind, id) : '') });
/** row B-5418: A START THAT SHALL LEAD A TEAM (`leads`: that group, `leadsFrom`: who led it as the page showed, for one that is made; src/server/team-press.js) is judged before anything runs, and once its window stands it leads → { ok } | a refusal by name; the second: null where none was asked */
const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs): the page words it with t()
const TWO_TEAMS = i18nKey('A conversation is of one team alone, and this start names two: “{a}” and “{b}”. Take one of them out, then press again.');
const leadsAsked = (data, ws) => twoTeams(data) || (data.leads === undefined || data.leads === null ? { ok: true } : shared.teamPress.mayStart(data, { person: !!ws && ws._personPage === true }));
/** …and one that names two teams starts nothing: a conversation is of one alone → a refusal by name | null */
function twoTeams(data) {
  const tk = shared.tasks, of = tk && typeof tk.ledOf === 'function' ? spawnGroupIds(data).filter((id) => tk.ledOf(id) && !tk.get(id).archived) : []; if (of.length < 2) return null;
  const [a, b] = of.map((id) => String(tk.get(id).title || id).slice(0, 80)); return { ok: false, code: 'in_other_team', message: `a conversation is of one team alone, and this start names two: «${a}» and «${b}». Nothing was started`, i18n: { key: TWO_TEAMS, params: { a, b } } };
}
/** who leads the team that this conversation is of, as its bare id | null */
const leadOver = (key) => { try { const tk = shared.tasks, T = tk && typeof tk.teamsWith === 'function' ? tk.teamsWith(key)[0] : null, led = T ? tk.ledOf(T).lead : null; return led ? conversationOf(led) : null; } catch { return null; } };
/** …A MEMBER OF A TEAM THAT A PERSON BRINGS BACK, or starts again, from its own window: what its create goes by is put into `data`, or it stays as it stands. It does no more unasked than its lead may now, as by every other road (src/server/team-acts.js atStart); a mode
 *  that they picked for it by hand stands, the one this press names too (`person`: the page's socket has the proof). Where nobody can say what it may do it asks before each step: the person sits before it, so nothing is refused. A program
 *  that has no such mode starts as it stands, and the team's page names it */
async function teamResumes(data, { person = false, adapter = null } = {}) {
  if (typeof shared.teamStart !== 'function' || data._typedHere || data.heldSid || data.keeperSid || (person === true && data.spawnOriginHint && data.spawnOriginHint.permissionByHand === true)) return;
  const key = `${data.backend || 'claude'}:${data.resumeId}`; let f = null, t = null, saved = null, unsaid = false;
  try { const k = await require('./boot-restore.js').keptRecordOf(key); f = k && k.meta ? require('./resume-line.js').keptFacts({ meta: k.meta }) : null; } catch { f = null; }
  try { saved = require('../saved-mode.js').savedMode(sharedOps.savedWith(key)) || null; } catch { unsaid = true; }   // (…held just now: of no team, it starts as ever)
  try { t = await shared.teamStart(key, { pressed: true, hostId: data.hostId || null, ranIn: f ? f.permission : null, saved, ofTeam: !!f && f.ofTeam }); } catch { t = { ok: false }; }
  if (t && unsaid) t = { ok: false };
  if (t && !t.ok) { const C = require('../team-ceiling.js'), c = C.ceiling({ agent: data.backend || 'claude', bounds: [C.ASK], alone: 'ask', fence: require('./hand-mode.js').fenceAt(adapter, data.hostId) }); t = c.ok ? { mode: c.mode, ...(c.pick ? { pick: c.pick } : {}) } : null; }
  if (t && !t.byHand) Object.assign(data, { permissionMode: t.mode, extraArgs: undefined, ...(t.pick !== undefined ? { tools: t.pick || undefined } : {}), ...(t.mode !== PLAN ? { _planJudged: true } : {}), ...(t.less ? { _modeLess: true } : {}), _teamMode: true });   // (`_teamMode`: no mode of the settings, but the one that its team has for it · `_modeLess`: it is a narrower one than it ran in, for its lead's sake: the book of decisions, mode-notes noteOpened)
}
/** …and one that is started by nobody's press and goes on with what it ran in: the narrower mode that its team set for it since (src/server/team-acts.js narrowed) → { mode, pick? } | null */
const teamNarrows = async (key, facts) => (shared.teamActs && typeof shared.teamActs.narrowed === 'function' ? shared.teamActs.narrowed(key, facts) : null);
const leadBegins = (data, id) => (data.leads ? shared.teamPress.begins(data.leads, id, data.leadsFrom, data.leadsAgain === true) : null);
/** …what the conversation of window `id` is told of its place in a team, as it stands now (src/server/team-acts.js told) → { mark, text } | null: nothing can be said now */
const teamTold = (s, id) => (shared.teamActs ? shared.teamActs.told(s, id) : null);
/** A TERMINAL THAT IS NOBODY (row B-0848) owes what its start gave to the conversation it held, until that one is proven left: it is read as the terminal of that one, whose beginning is judged as ever. One that a Restart began owes it to
 *  its first, proven begun there and not taken yet (`_outOwed`: what a person left the one before out of waits to be written for it) */
const heldAs = (s) => {
  const n = s._nobody, first = n && n.first && (s._outOwed || []).some((o) => o.id === n.named && o.kind !== require('../window-standing.js').UNPROVEN) ? n.named : null;
  const { idFields } = require('../claude-lock-capture.js'); return first ? { ...s, ...idFields(s, first), _begunId: first, _begunNot: null, _nobody: null } : n && !n.left && n.was ? { ...s, ...idFields(s, n.was), _nobody: null } : s;
};
/** …and what it owed, alone: asked at each end above, and of a run found dead at the hub's start. `sure` = only where the whole of it is known to be for the conversation it showed: anything else stays with its record,
 *  whose window may still come back. `stands` = where a record of that run stands after this end, which a later start of the hub reads again ({sockName} | {orphan}, src/server/boot-restore.js `keepPicks`): it says that
 *  nothing is owed any more once that is so, or that start would lay the same picks again, over one a person made since. → the note of what was taken over here (it lands with the next settlePicks), or, with `stands`, of what was
 *  let go and said; else null */

function noteOwed(activeSessions, id, session, { sure = false, stands = null } = {}) {
  if (session._nextWaits) { session._picks = { ...PICKS.SAVED }; return null; }   // (row B-0848: its window ended before anybody spoke to this next conversation: it is left empty, under no name)
  const held = heldAs(session); if (typedRun.named(session)) { const typed = typedRun.nameDue(session, held); if (typed) session._picks = PICKS.nameAlong(session, typed); else if (typedRun.nameUnsaid(session)) saidDropped(lineWindow(id), 'unproven', ['name']); }   // (…of a run that ended before the next look at what is owed, or before anything said that its program had that conversation)
  if (!PICKS.owes(session) || (sure && !(addressableId(held) && PICKS.paysOf(held, begunWord(held)) === 'all'))) return null;
  let owing = endedPicks.get(activeSessions);
  if (!owing) endedPicks.set(activeSessions, owing = new Map());
  const take = (more) => { const note = { endedRun: id, createdAt: session.createdAt || null, claudeSessionId: held.claudeSessionId || null, backendSessionId: held.backendSessionId || null, _savedAtStart: session._savedAtStart || null, _webuiId: id, ...stands, ...more }; owing.delete(id); owing.set(id, note); session._picks = { ...PICKS.SAVED }; if (owing.size > RUNS_KEPT) owing.delete(owing.keys().next().value); return note; };   // (its end is noted by more than one body: owed once)
  const letGo = (code) => { saidDropped(lineWindow(id), code, PICKS.droppedOf(session, 'nothing')); if (stands) return take({ letGo: true }); session._picks = { ...PICKS.SAVED }; return null; };
  // (a terminal whose id the hub never read, as on a machine whose session files it does not watch for one, may have had a conversation all the same: what was picked for it is gone, and said. A chat names its id with its first turn: none, no conversation; a plain shell never has one)
  if (!(held.claudeSessionId || held.backendSessionId) || require('../claude-lock-capture.js').liveForkPending(session)) return session.mode === 'terminal' && keepsConversations(session.backend) ? letGo('no-id') : null;
  const word = begunWord(held), whose = word === 'asking' ? 'cannot' : word;
  return PICKS.paysOf(session, whose) === 'nothing' ? letGo('older') : take({ whose, mode: session.mode, backend: session.backend, _effort: session._effort, _picks: session._picks });
}
/** …AND GIVEN BACK where that run's window comes back (row B-89ee): what is not laid yet is its session's to owe again, as its record says, and the note ends. Owed by the note alone, a change by hand would take the place of what
 *  that record holds, and a hub that ended then lost the rest. → false: it was laid, and the note stays to have the record say so */
function giveBack(activeSessions, note) { if (!PICKS.owes(note)) return false; endedOwing(activeSessions).delete(note.endedRun); return true; }
/** The values of the run a restart names: noted at its end, or read off it while the hub still lists it; null = not known. */
function runOf(activeSessions, id) {
  if (!activeSessions || typeof id !== 'string' || !id) return null;
  const live = activeSessions.get(id);
  return (live && valuesOf(live)) || endedRuns.get(activeSessions)?.get(id) || null;
}
// A CONVERSATION IN WHICH NOTHING WAS EVER SAID (row B-853f, 主开发 r19376 / r19410). Claude Code has its id seconds after its start and writes its file with the first message, so whatever ended such a chat and resumed it (Restart, another account, another mode, a bulk resume)
// lost it: «No conversation found». Its resume is a start under THAT SAME id, so all that hangs on the id stands. Three things have to be so: its harness has such a start (spawn.sameIdArgs); no run of it that this hub knows heard a word (`_unsaid`, kept in its record as
// `unsaid`): no proof, it says when to ask; and the look before a start, ON THE VERY MACHINE, waited for whoever it ended and found nobody there any more, and no file (src/harnesses/claude.js EMPTY_HEAD, emptyTail): without a file nothing refuses a second program under one id. Turned by
// src/spawn/line.js startsAnew. Else the resume as it ever was, and the mark goes along with it: a look that did not answer once takes nothing away
// (what its AGENT said or did, for that comes behind the file. A message is no sign: its card is the hub's own, drawn as it goes out, and its program writes it down only behind its hooks. A chat that was restarted in between was lost, message and all)
const ANSWER = new Set(['assistant', 'tool']);
const spokenIn = (mm) => !!mm && Array.isArray(mm.messages) && mm.messages.some((m) => m && ANSWER.has(m.role));
/** the first answer in a chat that began here: from here on it has a file, and its record says so */
function heard(id, session, op) {
  require('./conv-now.js').current()?.heard(id, session);   // what it does now, for whoever looks at a list of conversations
  require('./team-said.js').current()?.heard(id, session, op);   // row B-5418: what is said in a team, for whoever looks at it now
  require('./marked-midway.js').current()?.heard(id, session, op);   // …and what an agent marked for the person, where its turn goes on behind it
  if (!session._unsaid || op.op !== 'create' || !op.message || !ANSWER.has(op.message.role)) return;
  session._unsaid = false; if (session.sockName && typeof shared.keepStart === 'function') { try { shared.keepStart(session, { unsaid: null }, id); } catch (e) { const cause = errWord(e); console.warn(`[session] ${id}: that something was said in it is not in its record: ${cause}`); } }
}
/** …was nothing said in the last run of it that this hub knows, by its note, else by its kept record? → true · 'resume': nothing, and its last start under its own id was refused, so this one is the resume · false: something was, or nobody knows */
async function unsaidIn(activeSessions, backend, cid) {
  const run = [...(endedRuns.get(activeSessions)?.values() || [])].filter((v) => v.backend === backend && v.ids.includes(cid)).pop(); if (run) return unsaidOf(run.unsaid);
  try { return unsaidOf(((await require('./boot-restore.js').keptRecordOf(`${backend}:${cid}`))?.meta || {}).unsaid); } catch { return false; }
}
/** …and what that run had, model and effort among it (src/resume-continuity.js openedAgain) → its note, or null: not known */
async function lastRunOf(activeSessions, backend, cid) {
  const run = [...(endedRuns.get(activeSessions)?.values() || [])].filter((v) => v.backend === backend && v.ids.includes(cid)).pop(); if (run) return run;
  try { const m = (await require('./boot-restore.js').keptRecordOf(`${backend}:${cid}`))?.meta || null; return m ? keptRunValues(m, { id: m.webuiSessionId, at: Number(m.createdAt) || 0 }).run : null; } catch { return null; }
}
/** …A START UNDER ITS OWN ID THAT ENDED AT ONCE, by itself and with a failure → true. Its program has a file of it after all, where the look could not see one: it refuses the id by name on its error output, which no hub reads, changes nothing and ends with 1 (measured); or it cannot
 *  start at all. What comes next is the resume, once; the one after that asks again */
const AT_ONCE_MS = 120000;
function refusedAnew(session, facts, now = Date.now()) {
  if (!session || session._unsaid !== true || !session._resumeSpawn || !session._bornHere || !facts || facts.signal || facts.askedBy || !(facts.code > 0 && facts.code < 128) || !(now - (Number(session.createdAt) || 0) < AT_ONCE_MS) || spokenIn(session._normalizer)) return false;
  session._unsaid = 'resume'; return true;
}
/** …and the window of that start: it begins the conversation, so this hub sees it from its first record on (THE ONE WRITER of `_begunId` stays this file) */
function beginsAgain(session, cid) { Object.assign(session, { _unsaid: true, _bornHere: true, _begunId: cid, _begunNot: null }); if (session._normalizer) { session._historyLoaded = true; session._normalizer.recordsFromStart = true; } }
/** WHOSE SETTINGS A CONVERSATION WAS TO TAKE that nobody had spoken to when its last run ended (rows B-ea64, B-0848; window-standing `gives`): by the newest run of it this hub noted, else by its kept
 *  record → {from: that conversation's id, stood: its settings as this one began (row B-69d0) or null: not known, paid: the account that run was on, 'subscription' = this machine's own login, '' = not known}, or null: none, or it was spoken to since */
async function takesOf(activeSessions, backend, cid) {
  let run = [...(endedRuns.get(activeSessions)?.values() || [])].filter((v) => v.backend === backend && v.ids.includes(cid)).pop() || null, note = run ? run.saved : null;
  if (!run) try { const m = (await require('./boot-restore.js').keptRecordOf(`${backend}:${cid}`))?.meta || null; note = (m && m.savedAtStart) || null; run = note ? keptRunValues(m, { id: m.webuiSessionId, at: Number(m.createdAt) || 0 }).run : null; } catch (e) { const cause = errWord(e); console.warn(`[session] ${backend}:${cid}: whose settings it was to take is not known, its record could not be read — ${cause}`); }
  const { noted: _noted, ...stood } = (note && PICKS.stoodBack(note.stood)) || {};   // (what waited for that run's next start waits no more: this is it)
  return note && note.id === cid && typeof note.takes === 'string' && note.takes ? { from: note.takes, stood: stood.saved ? stood : null, paid: run ? run.accountId || 'subscription' : '' } : null;
}
/** WHOSE ACCOUNT A RUN IS ON THAT STILL STANDS ON ANOTHER MACHINE while no window of this hub shows it (row B-8604, 主开发 r16968): this hub's own word for THAT run by its id, the note
 *  above, its kept record, or the one a start of the hub kept as an orphan (boot-restore keptRunOf, leftRunOf) → an account's id, 'subscription' = that machine's own login, '' = not known (src/resume-continuity.js paidBy). Never what is
 *  saved with the conversation. Asked by every start that met it, the way back too (src/spawn/line.js paysThere). A record that is there and could not be read is no answer either: the start is refused in
 *  the same words as with none, and the journal says which, by the fault's code (主开发 r17014) */
async function runPays(activeSessions, id, { backend, conversationId }) {
  const BOOT = require('./boot-restore.js'), said = (r) => { if (r.unread) console.warn(`[session] whose account the run ${id} is on is not known here: ${r.why}`); return r.run; };
  const run = runOf(activeSessions, id) || said(await BOOT.keptRunOf(backend, conversationId, { run: id })) || said(await BOOT.leftRunOf(id));
  return paidBy(run, { backend, conversationId });
}

/** …the run, where this hub saw its end; else as the conversation's kept record says it (a hub restarted in between) → its id, or null */
const lastChatOf = (activeSessions, backend, host, id) => lastEnds.get(activeSessions)?.get(endKey(backend, id))?.chats.get(host || '') || null;
async function keptChatOf(backend, id) {
  let f = null, k = null; try { k = await require('./boot-restore.js').keptRecordOf(`${backend}:${id}`); f = require('./resume-line.js').keptFacts(k); } catch { f = null; }
  return f && f.run && (f.mode === 'chat' || k.meta.form === 'interactive') ? { run: f.run.id, host: f.hostId || '' } : null;
}

/** …AND WHETHER THAT RUN WAS STARTED WITHOUT those of the instance's arguments that name a mode (row B-4492, 主开发 r17225), by the same word of this hub, also of a record that nobody can match with the run (boot-restore keptRunOf's
 *  `argsLeft`) → true | false: not so, or not known. A question of its own, never told on the way of who pays: that can be known from the machine the run stands on, and nobody opens this hub's record then (主开发 r17249) */
async function startLeft(activeSessions, id, { backend, conversationId }) {
  const BOOT = require('./boot-restore.js'), says = (r) => r.argsLeft === true || !!(r.run && r.run.argsLeft === true), run = runOf(activeSessions, id); if (run) return says({ run });
  const kept = await BOOT.keptRunOf(backend, conversationId, { run: id });
  return says(kept) || (!kept.run && says(await BOOT.leftRunOf(id)));
}

/** the name that what is done to a window stands under before it has a conversation */
const byItsName = (id) => `webui:${id}`;
/** …and how the window `id` was started, as its create asked it (row B-0848; src/window-standing.js startAs), or null: not known. One that never had a conversation (`byName`, row B-9a0f) is in the groups it was put into since by its own name, beside those its start still owes */
function startAsOf(activeSessions, id) {
  const live = activeSessions && activeSessions.get(id), as = require('../window-standing.js').startAsNow(require('../older-in-place.js').asOpened(live)) || endedRuns.get(activeSessions)?.get(id)?.startAs || null; if (!as || !as.byName) return as;
  const name = byItsName(id), out = (g) => { try { return shared.tasks?.outOfStart?.(g, name) === true; } catch { return false; } }; let put = []; try { put = shared.tasks?.earlyGroups?.(name) || []; } catch { }
  const groups = [...new Set([...(as.taskIds || []).filter((g) => !out(g)), ...put])]; return { ...as, taskId: groups[0], taskIds: groups.length ? groups : undefined };
}

/** can nobody say now what a terminal was taken out of, for the Task Groups are not read → 'unread' | null (asked before anything of such a Restart is written) */
const marksUnread = () => { const t = shared.tasks; if (!t || typeof t.leftFollows !== 'function') return null; try { return t.unreadState?.() ? 'unread' : null; } catch { return 'unread'; } };
/** …AND WHAT IT WAS TAKEN OUT OF, THE ONE BEGUN IN ITS PLACE IS OUT OF TOO: a group finds its members by their folder as well, and the mark that says «not this one» stands under the window's name, or under the conversations it had by then (`ran`) → null, or 'unread': the Task Groups cannot be read now, so nobody can say it */
function outAlong(of, id, ran = []) {
  const t = shared.tasks; if (!t || typeof t.leftFollows !== 'function') return null;
  try { if (marksUnread()) return 'unread'; for (const from of new Set([byItsName(of), ...ran])) t.leftFollows(from, byItsName(id), Date.now()); return null; } catch (e) { const cause = errWord(e); console.warn(`[tasks] ${id}: which groups the terminal before it was taken out of could not be asked (${cause})`); return 'unread'; }
}
/** …and such a window has ended and another begun in its place: its name stands in no group's list any more, for no conversation will come of it */
const nameEnds = (id) => { try { shared.tasks?.dropEarly?.(byItsName(id)); } catch (e) { const cause = errWord(e); console.warn(`[tasks] ${id}: the name of a terminal that ended stays in its groups' lists (${cause})`); } };

/** DID A KEY OPEN IT (主开发 r16359): the run `id`, or the conversation it ran: the automation engine's own rows, asked by a restart whose run's note does not say → true | false |
 *  null: they cannot be read (or nobody answers for them yet) */
function keyOpened(id, conversationId) {
  let v = null; try { v = callOp('keyOpened', { webuiId: String(id || ''), conversationId: String(conversationId || '') }); } catch { v = null; }
  return typeof v === 'boolean' ? v : null;
}

module.exports = {
  OPEN_REASON, OPEN_TIMEOUT_MS, leadOver, catalogRows, typedRun, noteRun, noteOwed, noteTicks, ticksLeft, ticksMoved, ticksKept, oldForm, oldPageGives, stillOwed, ticksAsked, leadsAsked, leadBegins, lastRunOf, heard, unsaidIn, refusedAnew, beginsAgain, teamTold, teamResumes, teamNarrows, giveBack, runOf, runPays, startLeft, lastChatOf, keptChatOf, endedPlaceOf, takesOf, startAsOf, marksUnread, outAlong, nameEnds, keyOpened,
  OPEN_ID_WAIT_MS, provide, callOp, renameSession, automationVerbs, forDeps, opsOver, specTables, tablesFor, openDefaults, defaultIdOf, paidByUse, paidName, limitChoices, catalogLevels, ...sharedOps,
};
