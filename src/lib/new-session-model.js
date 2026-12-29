// PURE (imports nothing; DOM-free, suite-tested) — THE NEW SESSION FORM'S FACTS (lane new-session-form; the POC v2.2
// two columns, SharedContext/vibespace-new-session-field-census.md for the folding). src/lib/new-session-form.js draws
// what these answer; nothing here reads the page.
//   FOLD_ROWS / unfoldReasons(facts) / foldPlan({present, why}) — the rows the fleet census found rare (machine,
//       account, extra arguments, git worktree) fold under 「更多选项」 unless the person's own data says they matter:
//       a paired machine used in the last 30 days, two accounts or more for this harness, a git folder. (The mode row
//       is the header's Agent | Terminal switch now — always shown, so "terminal used lately" unfolds nothing.)
//   footerChips(facts) — the run's values as footer chips (each names the row it opens; a folded row's chip is dashed)
//   createRefusal(facts) — why Create cannot run yet, as a key the form words (null = it can)
//   toolStates / toolCycle / toolPickOf — the 「可用工具」 row over the harness's own toolAllowlist row
//   accountRows(adapters, grains, taskIds, excepts, names) — 「频道」's ticks (judged by THE channel door's rowNames, handed in) (lane new-session-layout-v3-build: the separate
//       「账号 · 以你的身份」 card is merged into the 频道 row): the channel accounts, ONE list, with what the picked Task
//       Groups already grant (a group or everyone row ⇒ granted, locked, its 「除了」 drawn); the rest are the ticks a
//       create writes (one tick per account — the 无 | 已选 | 全部 switch is gone: one or two tickable accounts)
//   liveGroupIds(taskIds, tasks) / vanishedTicks(rows, ticks) (r5943's follow: no lock for a reason the page cannot see) /
//   lineageOf(taskIds, tasks) / keyRows(keys, taskIds, inherited, admits) / keyTicksToWrite(rows, ticks) / keyRowsOfView(keys,
//       rows) (Session Properties: the hub's verdict joined to the list) — 「自动化密钥」's ticks
//       (r5746 unit two): one tick per key; a key the picked groups (their parents too) or All agents already grant is
//       reached — ticked, locked, its source and its 「除了」 — never a second grant; the rest are the ticks a create writes
//   toggleGroup(list, id) — the 任务组 chips' selection, kept in the order picked
//   groupReach(groups) — the right column's 「会话」 sentence READS the left column's 任务组 row: how many groups, how many
//       sessions they hold (counted once)
//   resourceSummary(facts) — the phone's accordion line per resource (what is settled + what is left to decide)
//   createPlan(choices) — WHAT CREATE SENDS: the header's Agent | 终端 + the harness's own terminal UI tick → the road and
//       the payload (the v2 form's payload, meaning unchanged — scripts/test-new-session-form.mjs compares them)
//   groupFolder / folderOnOpen / folderOnGroups / folderOnEdit / folderOnCommit / folderOnLeave / folderShows — where the
//       folder came from (FOLDER_ORIGINS): a folder a Task Group gave FOLLOWS the groups until the person edits it
export const FOLD_ROWS = Object.freeze(['host', 'account', 'args', 'tui', 'third', 'worktree']);   // tui = 「用 harness 自己的终端界面跑」 (the owner's ① — Agent mode only) · third = Chat (interactive), an experiment (row B-1c52): only where the hub says that it can start one
export const RECENT_MS = 30 * 86400000;

/** Which folded rows unfold by themselves. `sessions` = the sidebar's rows ({host, mode, startedAt}), `hosts` = the paired
 *  machines ({id, name}), `accounts` = how many accounts this harness lists, `isGit` = the folder is a git repository. */
export function unfoldReasons({ sessions = [], hosts = [], accounts = 0, isGit = false, tuiDefault = false, now = Date.now() } = {}) {
  const since = now - RECENT_MS;
  const recent = (Array.isArray(sessions) ? sessions : []).filter((s) => s && Number(s.startedAt) >= since);
  const byId = new Map((Array.isArray(hosts) ? hosts : []).filter((h) => h && h.id).map((h) => [String(h.id), h]));
  const used = recent.find((s) => s.host && byId.has(String(s.host)));
  return {
    host: used ? String(byId.get(String(used.host)).name || used.host) : '',
    account: Number(accounts) >= 2 ? Number(accounts) : 0,
    terminal: recent.some((s) => s.mode === 'terminal'),
    worktree: !!isGit,
    args: false,
    tui: !!tuiDefault,   // the person's own Settings default (session.defaultMode = terminal) ticks it — and shows it
  };
}
/** `present` = the fold rows this backend / machine offers at all; → which stand in their card and which fold. */
export function foldPlan({ present = [], why = {} } = {}) {
  const up = [], folded = [];
  for (const k of FOLD_ROWS) { if (!present.includes(k)) continue; (why[k] ? up : folded).push(k); }
  return { up, folded };
}

/** The footer's chips — `v` = the run's values, `folded` = the rows folded now. Every row the run depends on has one;
 *  a chip never hides a value (dashed when its row is folded). */
export function footerChips(v = {}, folded = []) {
  const f = new Set(folded);
  const out = [];
  const push = (row, text, extra = {}) => out.push({ row, text: String(text), folded: f.has(row), ...extra });
  push('backend', v.shell ? 'Terminal · login shell' : (v.backendLabel || v.backend || ''), { cls: 'be', word: !!v.shell });
  if (!v.shell) {
    push('model', v.model || 'Default model', { word: !v.model });
    if (v.effortRow) push('effort', v.effort || 'Auto effort', { word: !v.effort });
    push('permission', v.permission || 'Default permissions', { word: !v.permission });
    if (v.tools) push('tools', v.tools);
  }
  if (v.tui && !v.shell) push('tui', 'Harness terminal UI', { word: true });   // the harness's own TUI in a terminal (the fold's tick)
  if (v.third && !v.shell) push('third', 'Chat (interactive)', { word: true });
  if (v.hostRow) push('host', v.hostName || 'This machine', { word: !v.hostName });
  if (v.accountRow) push('account', v.account || 'Default account', { word: !v.account });
  if (v.argsRow && v.args) push('args', v.args);
  if (v.worktreeRow && v.worktree) push('worktree', 'git worktree', { word: true });
  return out;
}

/** WHY CREATE CANNOT RUN YET — the first reason, as a key the form words (the cwd field's own sentence first; `account` = the words of a picked account's row that
 *  cannot be used, '' = none). */
export function createRefusal({ cwd = null, modelsNone = false, models = 'ok', account = '', noAgent = false } = {}) {
  const st = cwd && cwd.status;
  if (st === 'empty') return { row: 'cwd', key: 'Choose a folder first' };
  if (st === 'unresolved' || st === 'searching' || st === 'pending' || st === 'unanswered' || st === 'unreachable') return { row: 'cwd', text: String(cwd.text || ''), key: cwd.text ? null : 'The working directory is not chosen yet' };   // (B-ckpt61: «unanswered» — the machine did not answer — says the line's words too)
  if (account && !noAgent) return { row: 'account', text: String(account), key: null };   // before the models: whose they would be is settled first
  if (models === 'accounts-unread' && !noAgent) return { row: 'account', key: 'Your accounts could not be read — Create asks for them again' };
  if (models === 'accounts-reading' && !noAgent) return { row: 'account', key: 'Your accounts are still being read' };
  if (models === 'unread' && !noAgent) return { row: 'model', key: 'This account’s models could not be read — Create asks for them again' };
  if (models !== 'ok' && !noAgent) return { row: 'model', key: 'This account’s models are still being read' };   // before «no models»: that line is the account before's then
  if (modelsNone && !noAgent) return { row: 'model', key: 'This account’s provider has no models — set them up first' };
  return null;
}

/** WHOSE MODELS STAND IN THE FIELD (lane bl-ci) — it keeps the rows of the account before until the picked account's list is drawn, and for good when
 *  none came: Create then sent one provider's model to another's login. `ofThis` = the rows were drawn for this very account and machine;
 *  `ofProvider` = they are a third party's list; `own` = the account signs in to the harness's own service (an account the page does not know: no); `gone` = the hub answered that
 *  it holds no such account (removed elsewhere, and this page has not heard): no list will come, so none is waited for — the page reads its accounts again, and the account's own
 *  row holds the press (createRefusal `account`); `failed` = this account's ask got no answer;
 *  `accounts` = 'reading' | 'unread' where nothing is picked and the page has no accounts list yet: «Default» may name anybody's login, so no rows are its own (→ 'accounts-reading' |
 *  'accounts-unread': it is the accounts that were not read, and the words say that). → 'ok' (these rows, or a list of the harness's own on its own service, as before: a slow or failing menu stops no such start) |
 *  'reading' | 'unread': Create says so and starts nothing (createRefusal `models`). Nothing waits: what stands in the form is what is sent. */
export function modelsState({ ofThis = false, ofProvider = false, own = true, gone = false, failed = false, accounts = 'ok' } = {}) {
  if (accounts !== 'ok') return 'accounts-' + accounts;
  if (ofThis || gone || (own && !ofProvider)) return 'ok';
  return failed ? 'unread' : 'reading';
}

// ── 可用工具 ──────────────────────────────────────────────────────────────────
/** The next state of one Claude tool chip: default → allow (✓) → deny (✗) → default; a `keep` tool never takes ✗. */
export function toolCycle(row, tool, cur) {
  const keep = !!(row && Array.isArray(row.keep) && row.keep.includes(tool));
  if (!cur) return 'allow';
  if (cur === 'allow') return keep ? '' : 'deny';
  return '';
}
/** The pick the create sends: claude `{allow, deny}` from the chip states, codex `{sandbox, approval}`; null = none. */
export function toolPickOf(row, states = {}) {
  if (!row) return null;
  if (row.kind === 'tools') {
    const allow = row.tools.filter((x) => states[x] === 'allow');
    const deny = row.tools.filter((x) => states[x] === 'deny' && !(row.keep || []).includes(x));
    return allow.length || deny.length ? { allow, deny } : null;
  }
  const out = {};
  if (states.sandbox && row.sandbox.includes(states.sandbox)) out.sandbox = states.sandbox;
  if (states.approval && row.approval.includes(states.approval)) out.approval = states.approval;
  return Object.keys(out).length ? out : null;
}
/** The short words a footer chip shows for a pick (`✓Read ✓Edit ✗WebFetch` / `read-only · never`). */
export function toolChipText(row, pick) {
  if (!row || !pick) return '';
  if (row.kind === 'tools') return [...(pick.allow || []).map((x) => '✓' + x), ...(pick.deny || []).map((x) => '✗' + x)].join(' ');
  return [pick.sandbox, pick.approval].filter(Boolean).join(' · ');
}

// ── 频道 · one tick per account ────────────────────────────────────────────────
/** `adapters` = the channel accounts ({id, kind, label, vendor, builtin, enabled, listed, reach}), `grains` = id → its
 *  account grain's access rows, `taskIds` = the picked groups, `excepts` = id → the grain's 「除了」 (the members its
 *  group / everyone rows leave out — lane grants-unify). A row a picked group (or everyone) holds is GRANTED — shown
 *  ticked and locked, with the strongest authority, the groups it comes through and its 除了; the others are tickable.
 *  `names(row, ctx)` = THE channel door's verdict (channel-filter rowNames — unit what-it-may-use: «one rule», never a
 *  membership test of this model's own), asked for each access row with the row's 「除了」 riding it and the asker = a
 *  conversation NOT CREATED YET (on no list by itself — NEW_CONVERSATION) in the picked groups; none given ⇒ nothing is
 *  granted (fail closed). */
export const NEW_CONVERSATION = 'webui:new-session-form';
/** r12774 F1: how many accounts the 「频道」 card cannot list yet — reached by grants, their grants UNKNOWN (null: the channels index still
 *  reads). The card says so in its own line (never «no account»), and its summary counts nothing while any is unknown. */
export function unknownAccounts(adapters = [], grains = {}) {
  let n = 0;
  for (const a of Array.isArray(adapters) ? adapters : []) {
    if (!a || !a.id || a.builtin || a.listed === false || (a.reach && a.reach !== 'grants')) continue;
    if (grains && grains[a.id] === null) n++;
  }
  return n;
}
/** r12794: the card's unknown accounts SPLIT over the ONE filter the card lists by — `unknown` (grants null), of them `failed` (their own
 *  card's fetch failed: the form's marks) and `reading` (the index still reads them). The failed marks of an account the card never lists
 *  are not counted, so `reading` = unknown − failed is never below nought. */
export function unknownSplit(adapters = [], grains = {}, failed = {}) {
  let unknown = 0, bad = 0;
  for (const a of Array.isArray(adapters) ? adapters : []) {
    if (!a || !a.id || a.builtin || a.listed === false || (a.reach && a.reach !== 'grants')) continue;   // the ONE filter: the accounts the card lists
    if (!(grains && grains[a.id] === null)) continue;
    unknown++;
    if (failed && failed[a.id]) bad++;
  }
  return { unknown, failed: bad, reading: unknown - bad };
}
/** r12774 F1 / r12793: WHAT THE 「频道」 CARD DRAWS — 'loading' (the accounts not read yet), 'unread' (the accounts list could not be read: its
 *  own words and the form's read again), 'noacc' (none connected: the no-account words and the
 *  Integrations door), 'reading' (every account reached is unknown: the reading line alone, NO door), 'rows' (the rows, with the reading
 *  line when some are unknown). Never «no account» for accounts that are connected and not read yet. */
export function chanCardShape({ adaptersRead = false, rows = 0, unknown = 0, listUnread = false } = {}) {
  if (!adaptersRead) return { shape: 'loading', withReading: false };
  if (listUnread) return { shape: 'unread', withReading: false };   // r12793 (b): the accounts list could NOT be read — its own words and a read again, never «no account»
  if (rows > 0) return { shape: 'rows', withReading: unknown > 0 };
  if (unknown > 0) return { shape: 'reading', withReading: true };
  return { shape: 'noacc', withReading: false };
}
export function accountRows(adapters = [], grains = {}, taskIds = [], excepts = {}, names = null, inherited = []) {   // row B-96a4: `inherited` = the groups above the picked ones, so what leaves out through one of them is not drawn as given
  const ctx = { kind: 'agent', id: NEW_CONVERSATION, groups: (Array.isArray(taskIds) ? taskIds : []).map(String), inheritedGroups: (Array.isArray(inherited) ? inherited : []).map(String) };
  const out = [];
  for (const a of Array.isArray(adapters) ? adapters : []) {
    if (!a || !a.id || a.builtin || a.listed === false || (a.reach && a.reach !== 'grants')) continue;
    if (grains && grains[a.id] === null) continue;   // r12738 t5: its grants UNKNOWN (the channels index still reads) — no row, never «nobody»
    const access = Array.isArray(grains[a.id]) ? grains[a.id] : [];
    const exc = Array.isArray(excepts[a.id]) ? excepts[a.id] : [];
    const via = typeof names === 'function' ? access.filter((r) => r && r.principal && names({ ...r, except: exc }, ctx)) : [];
    const authority = via.some((r) => (r.authorityStored || r.authority) === 'send') ? 'send' : via.length ? 'draft' : null;
    out.push({
      id: a.id, kind: a.kind || '', vendor: a.vendor || a.kind || '', label: a.label || a.id, enabled: a.enabled !== false,
      granted: via.length > 0, authority, everyone: via.some((r) => r.principal.kind === 'everyone'),
      groups: via.filter((r) => r.principal.kind === 'group').map((r) => String(r.principal.id)),
      except: via.length && Array.isArray(excepts[a.id]) ? excepts[a.id].filter((p) => p && p.kind && (p.key || p.id)) : [],   // grant-model: { kind: 'conversation', key } | { kind: 'group', id }
    });
  }
  return out;
}

// ── 自动化密钥 (r5746 unit two — the owner said yes to the mock, 2026-11-28 «可以») ──────────────────────────
/** The ancestors of the picked groups — THE LINEAGE the grant model is fed (src/task-groups.js ancestorsOf's walk, over the
 *  page's own records): `tasks` = [{ id, parents, archived }] → every group above the picked ones (the picked never among them);
 *  the road runs through an archived group, which itself gives nothing. */
/** r5943 (1): the picked groups the HUB will count — its membership skips an ARCHIVED group (task-groups.js
 *  _groupsForSessionWalk), so the form judges only the picked groups that stand: `tasks` = the page's records → the picked ids
 *  that are listed and not archived (a group the page does not list is not judged: no lock from what the page cannot see).
 *  Row B-96a4, for both: `mark` = the grant model's markOut, handed in: an archived group gives nothing and still LEAVES OUT, so it stands
 *  in the list as its mark; and what only an archived pick reaches is marked too (the store's own two walks, task-groups.js grantGroupsOf).
 *  None handed ⇒ the living groups alone. */
export function liveGroupIds(taskIds = [], tasks = [], mark = null) {
  const byId = new Map((Array.isArray(tasks) ? tasks : []).filter((x) => x && x.id).map((x) => [String(x.id), x]));
  return (Array.isArray(taskIds) ? taskIds : []).map(String).filter((id) => byId.has(id) && (mark || !byId.get(id).archived)).map((id) => (byId.get(id).archived ? mark(id) : id));
}
export function lineageOf(taskIds = [], tasks = [], mark = null) {
  const byId = new Map((Array.isArray(tasks) ? tasks : []).filter((x) => x && x.id).map((x) => [String(x.id), x]));
  const start = (Array.isArray(taskIds) ? taskIds : []).map(String), shelved = (id) => !!byId.get(id).archived;
  const said = new Set(start), out = [];
  const walk = (queue, say) => {
    const seen = new Set(queue);   // each walk its own: a living pick's road runs through another pick, archived or not, and says what is above it
    while (queue.length) {
      const g = byId.get(queue.shift());
      for (const p of (g && Array.isArray(g.parents) ? g.parents : []).map(String)) {
        if (seen.has(p) || !byId.has(p)) continue;
        seen.add(p);
        queue.push(p);
        const as = said.has(p) ? null : say(p); if (as) { said.add(p); out.push(as); }
      }
    }
  };
  walk(start.filter((x) => byId.has(x) && !shelved(x)), (p) => (!shelved(p) ? p : mark ? mark(p) : null));
  if (mark) walk(start.filter((x) => byId.has(x) && shelved(x)), mark);
  return out;
}
/** 「自动化密钥」's ticks: `keys` = the store's own list (GET /api/automation/keys — the records and their grants, never a value)
 *  → one row per key not revoked: its id, name and verbs, and whether what the new conversation is made of — the picked Task
 *  Groups (`taskIds`), their parents (`inherited`, lineageOf), All agents — already lets it use the key. REACHED = ticked and
 *  locked with its source (`via`: { kind: 'group', id, inherited? } | { kind: 'everyone' }, a group before All agents) and that
 *  grant's 「除了」 (`except`) — never a second grant. A grant whose 「除了」 leaves the new conversation out is SAID (`left`: the
 *  exception) and the key stays a tick. Only an ALWAYS grant reaches it (a card's once is one use, not a standing grant); a
 *  conversation's grant names one that exists, never this one. `admits(grant, facts)` = THE grant model's verdict over the
 *  grant's listed row (handed in — this file imports nothing); none given ⇒ nothing is reached (fail closed: a tick, never a lock).
 *  r5943: a grant whose 「除了」 names a GROUP is never a lock — the conversation may join that group by its folder, which the page
 *  cannot judge — but `maybe` (its source and 「除了」): a tick with its words. `taskIds` = the groups the hub will count (liveGroupIds). */
export function keyRows(keys = [], taskIds = [], inherited = [], admits = null) {
  const F = { conversationKeys: [NEW_CONVERSATION], groupIds: (Array.isArray(taskIds) ? taskIds : []).map(String), inheritedGroupIds: (Array.isArray(inherited) ? inherited : []).map(String) };
  const out = [];
  for (const k of Array.isArray(keys) ? keys : []) {
    if (!k || !k.id || k.revokedAt) continue;
    let via = null, except = [], left = null, maybe = null;
    for (const g of Array.isArray(k.grants) ? k.grants : []) {
      if (!g || g.mode !== 'always' || !/^(group:|everyone:)/.test(String(g.subject || ''))) continue;
      const v = typeof admits === 'function' ? admits(g, F) : null;
      if (v && v.ok) {
        const e = v.entry || {};
        const here = e.kind === 'group' ? { kind: 'group', id: String(e.id), ...(v.inherited ? { inherited: true } : {}) } : { kind: 'everyone' };
        const exc = Array.isArray(g.except) ? g.except.filter((p) => p && p.kind && (p.key || p.id)) : [];
        // r5943 (1): A LOCK ONLY FOR A TRUE REASON. The hub also counts a group the conversation joins by its DISCOVER FOLDER,
        // which the page cannot judge; a grant that leaves a GROUP out may leave this conversation out that way — so such a
        // grant offers the tick (`maybe`), never the lock (a second grant beside the group's is harmless; engine.grant dedupes)
        if (exc.some((p) => p.kind === 'group')) { if (!maybe) maybe = { ...here, except: exc }; continue; }
        if (!via || (via.kind === 'everyone' && here.kind === 'group')) { via = here; except = exc; }
      } else if (v && v.code === 'excepted' && !left) left = v.entry && v.entry.kind ? { ...v.entry } : { kind: 'conversation' };
    }
    out.push({ id: String(k.id), name: String(k.name || k.id), scopes: Array.isArray(k.scopes) ? k.scopes.map(String) : [], reached: !!via, via, except, left: via ? null : left, maybe: via ? null : maybe });
  }
  return out;
}
/** Session Properties' «What it may use» keys AS THE FORM's TICKS (r5746 unit two): `keys` = the store's list, `rows` = THE hub's
 *  verdict for this conversation (GET /api/may-use kinds.keys — one row per grant that admits it, `via` self / group / everyone,
 *  or leaves it out; uncut) → keyRows' shape + `own` (this conversation's own grants, by id: an untick takes them back) and
 *  `unknown` (its standing could not be judged — its Task Groups unreadable: no tick offered, fail closed) and `waits` (row B-f7b2: a grant would let
 *  this copy in, and not until its own conversation is known: no tick either). The hub judged; this
 *  only joins its verdict to the list (a reached key's 「除了」 is its grant's own, as the list keeps it). */
export function keyRowsOfView(keys = [], rows = []) {
  const rs = (Array.isArray(rows) ? rows : []).filter((r) => r && r.detail && r.detail.keyId);
  const out = [];
  for (const k of Array.isArray(keys) ? keys : []) {
    if (!k || !k.id || k.revokedAt) continue;
    const ofKey = rs.filter((r) => String(r.detail.keyId) === String(k.id));
    const ok = ofKey.filter((r) => r.state === 'ok');
    const own = ok.filter((r) => r.via === 'self').map((r) => String(r.resource));
    const g = own.length ? null : ok.find((r) => r.via === 'team') || ok.find((r) => r.via === 'group') || ok.find((r) => r.via === 'everyone') || null;
    const lg = g ? (Array.isArray(k.grants) ? k.grants : []).find((x) => x && String(x.id) === String(g.resource)) : null;
    const waits = !own.length && !g && ofKey.some((r) => r.state === 'closed' && r.code === 'fork_pending');
    const ex = own.length || g || waits ? null : ofKey.find((r) => r.state === 'excepted') || null;
    const unknown = own.length || g || waits || ex ? null : ofKey.find((r) => r.state === 'unknown') || null;
    out.push({
      id: String(k.id), name: String(k.name || k.id), scopes: Array.isArray(k.scopes) ? k.scopes.map(String) : [],
      reached: !!g, via: g ? (g.via === 'team' ? { kind: 'team', team: g.team } : g.via === 'group' ? { kind: 'group', id: String(g.groupId || '') } : { kind: 'everyone' }) : null,
      except: lg && Array.isArray(lg.except) ? lg.except.filter((p) => p && p.kind && (p.key || p.id)) : [],
      left: ex ? (ex.except && ex.except.kind ? { ...ex.except } : { kind: 'conversation' }) : null, own, unknown: unknown ? String(unknown.code || 'unknown_shape') : null, waits,
    });
  }
  return out;
}
/** What Create writes for the keys: the ticked keys the new conversation is not already reached by → [{ id, name }]. */
export function keyTicksToWrite(rows = [], ticks = {}) {
  return (Array.isArray(rows) ? rows : []).filter((r) => r && !r.reached && ticks && ticks[r.id]).map((r) => ({ id: r.id, name: r.name }));
}
/** r5943 (3): A TICK THAT VANISHED IS SAID — the person's ticks (`ticks`: id → the key's name as it was ticked) whose key is no
 *  row any more (revoked or removed since, read at a kept reopen or a live re-read) → their names; nothing is written for them. */
export function vanishedTicks(rows = [], ticks = {}) {
  const ids = new Set((Array.isArray(rows) ? rows : []).filter(Boolean).map((r) => String(r.id)));
  return Object.entries(ticks && typeof ticks === 'object' ? ticks : {}).filter(([id, on]) => on && !ids.has(String(id))).map(([id, on]) => (typeof on === 'string' && on ? on : id));
}

// ── 任务组 ───────────────────────────────────────────────────────────────────
/** Pick / unpick one group; the list keeps the order the groups were picked in (taskIds rides in this order). */
export function toggleGroup(list = [], id) {
  const l = (Array.isArray(list) ? list : []).filter(Boolean);
  if (!id) return l;
  return l.includes(id) ? l.filter((x) => x !== id) : [...l, id];
}
/** THE RIGHT COLUMN READS THE LEFT (lane new-session-layout-v3-build): `groups` = the picked groups' member keys
 *  ([{ keys }] in the order picked) → how many groups it joins and how many sessions it can see and message through
 *  them (a session in two picked groups counts once). */
export function groupReach(groups = []) {
  const all = new Set();
  const gs = Array.isArray(groups) ? groups.filter(Boolean) : [];
  for (const g of gs) for (const k of Array.isArray(g.keys) ? g.keys : []) if (k) all.add(String(k));
  return { groups: gs.length, sessions: all.size };
}
/** The phone's accordion line per resource: `rows` = accountRows, `ticks` = the person's ticks → how many accounts come
 *  through the picked groups, how many this conversation got ticked, how many are left to decide (`todo` ⇒ the row's
 *  yellow mark — something there still waits for the person). */
export function resourceSummary({ rows = [], ticks = {} } = {}) {
  const r = Array.isArray(rows) ? rows : [];
  const granted = r.filter((x) => x.granted).length;
  const ticked = r.filter((x) => !x.granted && ticks[x.id]).length;
  const todo = r.filter((x) => !x.granted && !ticks[x.id]).length;
  return { granted, ticked, todo };
}
/** WHAT CREATE SENDS. `v` = the controls' values as the page holds them; `noAgent` = the header's 终端 (a login shell, no
 *  harness — agent-meta terminalOnly(backend)). 终端 ⇒ { login: { cwd, hostId } } (openShellTerminal). Agent ⇒
 *  { payload } for createSession — mode 'terminal' when the harness runs in its OWN terminal UI (the fold's
 *  tick, ws-create's pty-wrapper road), else 'chat'. The payload's fields, their order and meaning are the v2 form's
 *  (c1dfc1af app.js) — the same choices give the same bytes (test-new-session-form ⑥). */
export function createPlan(v = {}) {
  const cwd = String(v.cwd || '').trim();
  const hostId = v.hostId || undefined;
  if (v.noAgent) return { login: { cwd: cwd || undefined, hostId } };   // a login shell: openShellTerminal(cwd, { hostId })
  const taskIds = Array.isArray(v.taskIds) ? v.taskIds : [];
  return {
    payload: {
      backend: v.backend || 'claude',
      hostId,
      mode: v.tui || v.third ? 'terminal' : 'chat',
      ...(v.third ? { form: 'interactive' } : {}),   // row B-1c52: a terminal's own form
      cwd,
      name: String(v.name || '').trim() || nameHint(cwd) || '',
      model: v.model === '__custom__' ? (String(v.modelCustom || '').trim() || '') : (v.model || ''),
      permission: v.permission || '',
      effort: v.effort || '',
      extraArgs: String(v.extraArgs || '').trim(),
      taskId: taskIds[0] || undefined,
      taskIds,
      tools: v.tools || undefined,
      accountId: v.accountId || undefined,
      browserProfileId: v.browserProfileId || undefined,
      browserProfileOrigin: v.browserProfileOrigin || undefined,
      worktree: !!v.worktreeSupported && !!v.worktree,
      untouched: v.untouched ? [...v.untouched, ...(String(v.name || '').trim() ? [] : ['name'])] : undefined,   // 主开发 r15027: the rows still on the form's prefill (untouchedRows) — sent as ever, never saved as picks; r15159: a blank name too (the folder's was sent for it)
    },
  };
}
/** 主开发 r15027 (src/stated-picks.js): WHICH ROWS NOBODY TOUCHED — `rows` = {model, effort, permission, account?: {value, stated}}, `stated` = the value
 *  the person's own change left in the field (dataset.stated). A row that a redraw, another harness or the model's own levels moved off that
 *  value is not the person's any more; picked back, it is. */
export function untouchedRows(rows = {}) {
  return ['model', 'effort', 'permission', ...(rows.account ? ['account'] : [])].filter((k) => { const r = rows[k] || {}; return r.stated === undefined || r.stated === null || String(r.stated) !== String(r.value ?? ''); });
}
/** The name field's empty placeholder: the chosen folder's own name (null = the field's default words). */
export function nameHint(path) {
  const p = String(path || '').trim().replace(/\/+$/, '');
  if (!p || p === '~') return null;
  const b = p.slice(p.lastIndexOf('/') + 1);
  return b || null;
}

// ── 工作目录 ← 任务组 (lane new-session-group-folder-link) ─────────────────────────────────────────────────────────────
// The owner (2026-10-23): picking a group filled the folder ONCE, and that value then counted as typed — removing the
// group and picking another changed nothing. A DERIVED VALUE FOLLOWS ITS SOURCE UNTIL THE PERSON EDITS: the form keeps
// where its folder came from — { value, origin, from } — and every change of the picked groups re-derives a folder that
// still follows. The origins:
//   'empty'          nothing there; it follows the groups (the next group change, or leaving the field empty, fills it)
//   'derived-group'  the first picked group's first folder (`from` = that group's id); it follows the groups
//   'prefill-cwd'    the folder the dialog was opened on (a folder's «+», the palette, the Files row) — the person's place
//   'typed'          typed, or picked from the list / a chip / the picker — the person's; a group change never touches it
// (A 由名字 chip — <group folder>/<name> — is a pick: 'typed'. Nothing derives a folder from the name by itself.)
export const FOLDER_ORIGINS = Object.freeze(['empty', 'derived-group', 'prefill-cwd', 'typed']);
const FOLLOWS = new Set(['empty', 'derived-group']);
const NO_FOLDER = Object.freeze({ value: '', origin: 'empty', from: null });
const HOST_FOLDER = /^([^:/\s]+)::(\/.*)$/;   // a group folder declared for one machine (path-candidates HOST_ROW)
const trimFolder = (p) => { const s = String(p == null ? '' : p).trim(); return s.length > 1 ? s.replace(/\/+$/, '') : s; };

/** The folder the picked groups give: `groups` = [{ id, folders }] in the order picked → the first group's first folder on
 *  this machine (`host` '' = here; a `host::/path` folder counts on that machine only); a group without one passes the turn
 *  to the next. None ⇒ empty. */
export function groupFolder(groups = [], host = '') {
  for (const g of Array.isArray(groups) ? groups : []) {
    for (const f of g && Array.isArray(g.folders) ? g.folders : []) {
      const raw = typeof f === 'string' ? f : f && f.path;
      const m = raw ? HOST_FOLDER.exec(raw) : null;
      if (!raw || (m && m[1] !== String(host || ''))) continue;
      const value = trimFolder(m ? m[2] : raw);
      if (value) return { value, origin: 'derived-group', from: String(g.id) };
    }
  }
  return NO_FOLDER;
}
/** The dialog opens with the caller's `cwd`: opened from a group (its folder = what the groups give) ⇒ derived — it follows;
 *  opened on any other folder ⇒ the person's place, kept; no cwd ⇒ what the picked groups give. */
export function folderOnOpen({ cwd = '', groups = [], host = '' } = {}) {
  const d = groupFolder(groups, host);
  const c = trimFolder(cwd);
  if (!c) return d;
  return d.value && d.value === c ? d : { value: c, origin: 'prefill-cwd', from: null };
}
/** The picked groups changed (added / removed / reordered) or the machine did: a folder that follows re-derives; a folder
 *  the person chose stays exactly as it is (the groups then change only the candidates and the reach line). */
export function folderOnGroups(folder, groups = [], host = '') {
  return folder && !FOLLOWS.has(folder.origin) ? folder : groupFolder(groups, host);
}
/** The person typed into the field: the text is theirs. Emptied, the folder follows the groups again — refilled when they
 *  leave the field (folderOnLeave) or change a group, never under the caret. */
export function folderOnEdit(folder, text) {
  const v = String(text == null ? '' : text);
  return v.trim() ? { value: v, origin: 'typed', from: null } : NO_FOLDER;
}
/** The field committed (`info` = the path field's answer, `info.derived` = the derived text, untouched): that stays derived,
 *  a kept folder committed unchanged stays what it was, anything else is the person's (a pick, a chip, the picker, Enter). */
export function folderOnCommit(folder, info) {
  if (!info || info.derived) return folder || NO_FOLDER;
  const text = String(info.text == null ? '' : info.text);
  if (folder && !FOLLOWS.has(folder.origin) && folder.value === text) return folder;
  return folderOnEdit(folder, text);
}
/** Does it follow the groups (and the machine), or is it the person's own? */
export const folderFollows = (folder) => !folder || FOLLOWS.has(folder.origin);
/** The person left the field: an emptied folder takes what the groups give again. */
export function folderOnLeave(folder, groups = [], host = '') {
  return !folder || folder.origin === 'empty' ? groupFolder(groups, host) : folder;
}
/** What the field must SHOW after an open / a group change / leaving it (null = leave the input alone): a folder that
 *  follows is shown whenever it moved; the person's own text is never rewritten. */
export function folderShows(prev, next) {
  if (!next || !FOLLOWS.has(next.origin)) return null;
  if (prev && FOLLOWS.has(prev.origin) && prev.value === next.value && prev.from === next.from) return null;
  return next.value;
}
