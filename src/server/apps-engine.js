'use strict';
/**
 * APPS THAT SURVIVE A REBUILT MACHINE — THE HUB'S ORCHESTRATION (Layer 0 of docs/design-app-persistence.zh.md §3.1).
 * The machine half (src/app-serve.js) plans and records WHERE the apps live; this module decides WHEN and WHO:
 *
 *   · THE DOOR IS THE USER'S (owner D3). The user installs from the Desktop apps dialog (search → plan → Install). An
 *     agent can only PROPOSE: `propose()` plans on the machine, keeps the proposal (data/app-proposals.json) and files
 *     ONE For-you item (origin `apps`, action `app-install`) — nothing runs until the user presses Install in THE
 *     install dialog (the same component as "Install xpra on {machine}…"). "Not now" (the item dismissed) rejects it.
 *   · ONE PACKAGE SLOT PER MACHINE. Every run — an install, a removal, a source, a Refresh, the boot replay — goes
 *     through src/server/desktop-access.js installPackage (`what: 'app:…'`), the same detached, flock-held, re-attached
 *     slot the xpra install uses; the plan run is the plan shown (its digest binds the commands AND the closure).
 *   · THE RESULT RETURNS FREE. A finished / refused proposal is told to the proposing conversation through the delivery
 *     ladder's STASH (`VibeSpace apps`, ref = the proposal id) — it rides the agent's next turn, never a billed wake;
 *     `vibespace-app wait` that reads the outcome takes the stashed copy back (told once).
 *   · AFTER A REBUILD (design §3.3). `afterListen()` asks this machine's status: the replay marker on the ephemeral root
 *     filesystem hit = nothing to do (1 ms); a miss runs rung 1 (offline, the local repository) through the slot, rung 2
 *     (online) when rung 1 could not put an entry back or the image changed; the rows read "restoring…" meanwhile
 *     (`decorate`), a failure is ONE For-you notice naming each entry, never blocking another entry.
 *   · Refresh (D5): "N updates · last refreshed N d ago" + Refresh = the slot's `install --only-upgrade`; never automatic.
 *   · The drift tripwire's verdict (installed outside VibeSpace) is offered as Adopt — the user's press.
 *   · design 009 — AN INSTALLER BY ADDRESS OR FILE. An agent may propose a vendor's .deb or AppImage (`{kind:'installer',
 *     url | file}`): the machine fetches / copies it AS THE USER at propose time (`app-fetch` — the address judged, the
 *     kind read from the bytes, the sha256 taken), plans the staged file in place, and the proposal carries the CARD's
 *     structure (`view`: the app's own name + localized names + icon, where from, the sizes, what the click keeps, the
 *     Details). The click runs exactly those bytes (a changed file answers `changed`, nothing ran); an AppImage and a
 *     removal of a home-level app (AppImage / uv / npm) run as the user, no slot. Declined, withdrawn, expired (24 h)
 *     or done ⇒ the staged file is deleted at once.
 */
const fs = require('fs');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // 主开发 r3005 (the content stores): app-proposals.json under the store-read law
const SB = require('./stored-by.js');   // row B-0b2c: who a conversation is called now that proposed under an id it had then
const APPS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.proposals) && (v.helpers === undefined || Array.isArray(v.helpers));
const path = require('path');
const crypto = require('crypto');
const A = require('../app-manifest.js');
const R = require('../app-recipes.js');
const { toAgentText } = require('../peer-text.js');
const K = require('../app-kinds/index.js'); // PURE — an app kind is its own file + one index line (lanes dc-apps-rows, dc-app-kinds)
const SYS = require('../app-system.js'); // PURE — the app system's own request rows (SYS_KINDS)
const { RECEIPT_MARKS } = require('../foryou-actions.js');
const AC = require('../app-card.js'); // PURE: THE one card of an install (design 009 §4) — its view and the digest of what it showed
const AW = require('../app-witness.js'); // PURE: THE install-place words (lane apps-launcher-witness) — the door's result card says them too
const HC = require('../hidden-chars.js'); // THE one set: an agent's why on the approval card carries no hidden / reordering character (verify-r1 F8) // THE belt on text toward an agent: a package's .desktop Name / the machine's error words ride the outcome
/** a piece of an outcome sentence that a PACKAGE (its .desktop Name) or the MACHINE (an error line) wrote — the belt (line) */
const piece = (s, max = 160) => toAgentText(String(s == null ? '' : s), { max, kind: 'line' });

const STORE_FILE = 'app-proposals.json';
const FROM_NAME = 'VibeSpace apps'; // a NOTIFICATION_SENDERS whole name (src/notification-senders.js) — the stash's sender
const INBOX_KEY = 'apps';           // the For-you key of the machine's own notices (a failed restore)
const KEEP_MS = 30 * 24 * 3600 * 1000;
const MAX_PROPOSALS = 300;
const WAIT_MAX_MS = 100 * 1000;
const PROPOSAL_STATES = Object.freeze(['proposed', 'installing', 'done', 'failed', 'rejected', 'withdrawn']);
const TERMINAL = new Set(['done', 'failed', 'rejected', 'withdrawn']);
/** verify-r1 H3 — a boot replay that meets the machine's package slot busy waits it out (polling), this long at most. */
const REPLAY_BUSY_WAIT_MS = 10 * 60 * 1000;
const REPLAY_BUSY_POLL_MS = 15 * 1000;
// Layer 1 (design §3.2): the app system's own requests — Set up · Repair · Migrate (rebase) · Roll back · Delete the old one —
// the USER's clicks only (never in AGENT_KINDS: an agent still only proposes an install)
const SYS_REQUEST_KINDS = SYS.SYS_KINDS; // F-A3: src/app-system.js's own rows — no copy
const REQUEST_KINDS = Object.freeze([...K.REQUEST_KINDS, ...SYS_REQUEST_KINDS]); // design 019 M2: `move` (the host apps INTO the app system) is the USER's click
// what an agent may PROPOSE — design 009 (owner 2026-10-02 22:22 PDT) overturns D4's "a .deb is the user's door only": a
// vendor's .deb / AppImage by its ADDRESS or a FILE on that machine (`installer`; a `deb` / `appimage` the agent names
// is the same ask) — never a file VibeSpace staged (that is the machine's own word, after its fetch)
const AGENT_KINDS = K.AGENT_KINDS; // the rows declaring `agent` (src/app-kinds.js)
/** How long an unanswered proposal of a downloaded installer keeps its file (then: withdrawn, `expired`, the file gone). */
const EXPIRE_MS = 24 * 3600 * 1000;
const i18nKey = (s) => s; // extraction marker (scripts/i18n-extract.mjs) — the client words these with t()
const WORDS = Object.freeze({
  wants: i18nKey('{name} wants to install {app} ({n} packages, {size} to download)'),
  wantsOne: i18nKey('{name} wants to install {app} ({size} to download)'),
  wantsRemove: i18nKey('{name} wants to remove {app}'),
  wantsSource: i18nKey('{name} wants to add the package source {app}'),
  registers: i18nKey('{name} registered {app}: {cmd}'),
  restoreFailed: i18nKey('Some apps could not be put back after this machine was rebuilt: {apps}'),
  source: i18nKey('Apps'),
});

const named = (code, msg, extra = {}) => { const e = new Error(msg); e.code = code; Object.assign(e, extra); return e; };
// B-574d (r4725, lane lg-group-parents): a SYNCED replace through the tree's one door (src/fd-close.js renameSynced) — written only on a
// person's or an agent's act; a failed sync or close is a failed write thrown to the caller (the old file stands, the temp removed);
// only a file system with no sync at all lands, said once a run
let noSyncSaid = false;
function writeJsonAtomic(file, obj) { require('../fd-close.js').renameSynced(`${file}.${process.pid}.tmp`, file, JSON.stringify(obj, null, 2), { where: 'app-proposals.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[apps] ${w}`); } } }); }
const sizeWords = (n) => A.fmtBytes(Math.max(0, Number(n) || 0));

/** A request as a person or an agent sends it → `{ok, request}` | `{ok:false, code, error}` (closed kinds, names by rule). */
function normRequest(r, { agent = false } = {}) {
  const x = r && typeof r === 'object' ? r : {};
  const kind = String(x.kind || 'apt');
  if (!REQUEST_KINDS.includes(kind)) return { ok: false, code: 'bad-request', error: `unknown request kind ${JSON.stringify(kind.slice(0, 20))}` };
  if (agent && kind === 'move') return { ok: false, code: 'agent_forbidden', error: 'moving apps into the app system is the user\'s click (Desktop apps → Move) — an agent cannot propose a move' };
  if (agent && !AGENT_KINDS.includes(kind)) return { ok: false, code: 'agent_forbidden', error: `an agent may propose ${AGENT_KINDS.join(' / ')} — ${kind} is the user's` };
  const kr = K.kindRow(kind) || {};
  if (kr.fetches || (kr.staged && (x.url != null || x.file != null || (agent && x.debPath != null)))) {
    const url = x.url != null ? String(x.url) : null, file = x.file != null ? String(x.file) : x.debPath != null ? String(x.debPath) : null;
    if (url != null) return /^https:\/\/\S{3,2040}$/.test(url) ? { ok: true, request: { kind: 'installer', url } } : { ok: false, code: 'bad_address', error: 'name the vendor\'s download address (https://…)' };
    if (file != null) return file.startsWith('/') && file.length <= 4096 && !/[\0\n]/.test(file) ? { ok: true, request: { kind: 'installer', file } } : { ok: false, code: 'bad_name', error: 'name the installer by its absolute path on that machine' };
    return { ok: false, code: 'bad-request', error: 'name the installer: an address (url) or a file' };
  }
  if (kr.staged && x.staged != null) { // the machine's own word after app-fetch — never an agent's
    if (agent) return { ok: false, code: 'agent_forbidden', error: 'name the installer by its address or file — VibeSpace stages it itself' };
    const staged = String(x.staged), sha256 = String(x.sha256 || '');
    if (!new RegExp(`^[0-9a-f]{16}\\.${kr.staged}$`).test(staged) || !A.SHA256_RE.test(sha256)) return { ok: false, code: 'bad-request', error: 'a staged installer is named by its file and its sha256' };
    const from = x.from && typeof x.from === 'object' ? { ...(typeof x.from.url === 'string' ? { url: x.from.url.slice(0, 2048) } : {}), ...(Array.isArray(x.from.hosts) ? { hosts: x.from.hosts.map(String).slice(0, 8) } : {}), ...(typeof x.from.file === 'string' ? { file: x.from.file.slice(0, 4096) } : {}), ...(typeof x.from.recipe === 'string' ? { recipe: x.from.recipe.slice(0, 40) } : {}) } : null;
    return { ok: true, request: { kind, staged, sha256, size: Number(x.size) || null, name: String(x.name || '').replace(/[^A-Za-z0-9@._+-]+/g, '-').slice(0, 120) || null, from } };
  }
  if (kr.requestOf) return kr.requestOf(x, { kind, PKG_RE: A.PKG_RE }); // the kind's own request words (its file)
  if (kind === 'source') { const v = A.validateSourceSpec(x.source); return v.ok ? { ok: true, request: { kind, source: v.source } } : { ok: false, code: v.code, error: v.error }; }
  if (kind === 'source-remove') { const id = String(x.sourceId || ''); return A.ENTRY_ID_RE.test(id) ? { ok: true, request: { kind, sourceId: id } } : { ok: false, code: 'bad-request', error: 'name the source' }; }
  if (kind === 'remove') { const id = String(x.entryId || ''); return A.ENTRY_ID_RE.test(id) ? { ok: true, request: { kind, entryId: id } } : { ok: false, code: 'bad-request', error: 'name the app (its entry id)' }; }
  if (kind === 'replay') return { ok: true, request: { kind, ...(x.rung === 1 || x.rung === 2 ? { rung: x.rung } : {}) } };
  if (kind === 'move') { const ids = Array.isArray(x.entryIds) ? x.entryIds.map(String).filter((id) => A.ENTRY_ID_RE.test(id)).slice(0, 64) : null; return { ok: true, request: { kind, ...(ids && ids.length ? { entryIds: ids } : {}) } }; }
  return { ok: true, request: { kind } };
}
const labelOf = (rq, plan = null) => (plan && plan.label) || (rq.packages ? rq.packages.join(' ') : rq.source ? rq.source.id : rq.entryId || rq.sourceId || (rq.debPath ? path.basename(rq.debPath) : rq.name || rq.kind));
/** The `what` the package slot logs (`app:<kind>:<label>`) — only plain characters. */
const whatOf = (rq, plan) => `app:${rq.kind}:${String(labelOf(rq, plan)).toLowerCase().replace(/[^a-z0-9.+-]+/g, '-').replace(/^-+/, '').slice(0, 60) || 'x'}`;
/** The record op and its params for a run of request kind `k` after the slot ran plan `pl`. */
function recordOf(rq, pl, { by, why = null } = {}) {
  const k = rq.kind;
  if ((K.kindRow(k) || {}).entry === 'root') return ['app-install', { entryId: pl.entryId, nonce: pl.nonce, kind: k, by, why, label: pl.label || null, deb: pl.deb || null, source: pl.source && pl.source.startsWith('source:') ? pl.source.slice(7) : null, ...(rq.staged ? { staged: rq.staged, icon: (pl.app && pl.app.icon) || null } : {}) }];
  if (k === 'adopt') return ['app-adopt-drift', { entryId: pl.entryId, nonce: pl.nonce, by, why, label: pl.label || null }];
  if (k === 'source') return ['app-install', { kind: 'source', sourceId: pl.entryId, nonce: pl.nonce, source: pl.sourceSpec, by }];
  if (k === 'source-remove') return ['app-remove', { kind: 'source', sourceId: pl.entryId, nonce: pl.nonce }];
  if (k === 'remove') return ['app-remove', { entryId: pl.entryId, nonce: pl.nonce }];
  return ['app-refresh', { nonce: pl.nonce, id: k === 'replay' ? 'replay' : SYS_REQUEST_KINDS.includes(k) ? 'sysroot' : 'refresh', mode: pl.mode }];
}

/**
 * @param access      src/server/desktop-access.js layer (call / installPackage / installBusy / planDigest / setAppPlanner)
 * @param userTodos   the For-you store (add / setStatus / onStatus)
 * @param deliver     the delivery ladder (stashFor / stashEntries / drainStash) — the result rides the next turn, free
 * @param activeSessions () => Map of live sessions (a proposer's name + key; a helper's session)
 * @param sessionStatusKey (session, id) => the For-you key of a session
 * @param broadcast   (msg) => every client — `apps-updated {host}`
 */
function create({ access, userTodos = null, deliver = null, activeSessions = () => new Map(), sessionStatusKey = null, broadcast = () => { }, dataDir, log = console, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), busyWaitMs = REPLAY_BUSY_WAIT_MS, busyPollMs = REPLAY_BUSY_POLL_MS,
  namesNow = (list) => require('./groups-hold.js').namesNow(list), whenNames = (fn) => require('./groups-hold.js').whenNames(fn) } = {}) {
  if (!access) throw new Error('apps-engine: access required');
  const file = dataDir ? path.join(dataDir, STORE_FILE) : null;
  let store = { proposals: [], helpers: [] };
  // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no proposal» (the
  // file left in place) and the next helper started, proposal filed or decision wrote over it: every pending app install gone (its
  // Install found nothing). HELD: a proposal, a decision, a withdraw, a wait, an Install of a proposal and a helper's start are
  // refused by name (503 apps_unread); the sweep and a helper's end wait; nothing is written over the file; it is read again off
  // the loop. Torn bytes are kept aside once per content, then it starts empty. NO REMOVER reads its silence: a staged download is
  // deleted only for a proposal this store names (unstageOf at its decision, the sweep's expiry of a proposal it lists).
  const hold = file ? HOLD.create({
    file, valid: APPS_SHAPE, code: 'apps_unread', aside: (mark) => file + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its app proposals right now (${h.code}); it reads them again by itself every few minutes. No app proposal is lost: nothing is written over them, and app proposals, their decisions and helpers wait until it reads`,
    log: (s) => log.warn?.('[apps] ' + s),
    onLift: (v, facts) => { store = v ? { proposals: v.proposals, helpers: Array.isArray(v.helpers) ? v.helpers : [] } : { proposals: [], helpers: [] }; receiptsLostAtStart(); bump('local');
      if (facts && facts.setAside) tornKept = facts.setAside;   // r3232 (1): TORN bytes kept aside — the proposals they held may come back with that copy
      for (const h of [...owedListen]) { owedListen.delete(h); afterListen({ host: h }).catch((e) => log.warn?.(`[apps] the replay owed since the start failed at the lift: ${e && e.message}`)); } },   // r3193: the start's replay, now on the list as read
  }) : null;
  const isHeld = () => !!(hold && hold.held());
  const owedListen = new Set();   // r3193: the start's replay asked while held — it runs at the lift (never an unstage from an unread list)
  // r3232 (1): after a TORN lift (the list started empty, its bytes kept aside as `tornKept`) the start's replay skips its keep-sweep: the
  // staged installers of the proposals only that copy holds stay until a start whose list reads (its sweep takes what no proposal keeps).
  // It stops ONLY the replay's sweep (the machine's pass at a start); a person's decline / withdraw still deletes its own proposal's files.
  let tornKept = null;
  if (file) {
    let read; try { read = { text: fs.readFileSync(file, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: APPS_SHAPE });
    if (hold.start(a0) === 'data') store = { proposals: a0.value.proposals, helpers: Array.isArray(a0.value.helpers) ? a0.value.helpers : [] };
  }
  const replaying = new Map(); // host → {since, rung}
  const lastStatus = new Map(); // host → {at, status}
  const waiters = new Map();   // proposal id → Set<fn>
  const save = () => {
    if (!file || !hold.writable('an app proposal change')) return;   // held: nothing written over it
    const t = now();
    store.proposals = store.proposals.filter((p) => !TERMINAL.has(p.state) || t - (p.finishedAt || p.createdAt || t) < KEEP_MS).slice(-MAX_PROPOSALS);
    try { writeJsonAtomic(file, store); return true; } catch (e) { log.warn?.(`[apps] ${STORE_FILE} not written: ${e.message}`); return false; }   // B-574d: → false when the write FAILED (a person's own press refuses on it)
  };
  const bump = (host) => { try { broadcast({ type: 'apps-updated', host: host || 'local' }); } catch { /* no clients */ } };
  /** lane apps-launcher-witness: where an install landed, in the agent's words — this hub by its own name, a paired machine by its label. */
  const placeOf = (host) => AW.installPlace({ hostId: host || 'local', label: typeof access.labelOf === 'function' ? access.labelOf(host) : host, localName: require('os').hostname() });
  const get = (id) => store.proposals.find((p) => p.id === id) || null;
  const sessions = () => { try { return (typeof activeSessions === 'function' ? activeSessions() : activeSessions) || new Map(); } catch { return new Map(); } };
  const notify = (p) => { const s = waiters.get(p.id); if (s) for (const fn of [...s]) { try { fn(p); } catch { /* gone */ } } };
  /** ONE state move: the fields, then (`tell`) the proposer's stashed outcome, then the store, the broadcast and the
   *  waiters — in that order, so a `wait` that reads a terminal state can take back the copy it just read. */
  function setState(p, state, extra = {}, { tell = false, person = false } = {}) {
    Object.assign(p, extra, { state });
    if (TERMINAL.has(state)) { p.finishedAt = now(); if (state !== 'failed') unstageOf(p); } // a failed one keeps its file for a retry (the sweep takes it)
    if (tell) tellProposer(p, { person });
    syncCard(p);
    save(); bump(p.host); notify(p);
  }
  /** design 009: the proposal's ONE card follows every state move (installing… → installed · Open, a failure's step, a
   *  new plan) — the For-you item carries the view, every client redraws it from the store's broadcast. */
  function syncCard(p) {
    if (!userTodos || !p.todoId || typeof userTodos.setCard !== 'function') return;
    try { userTodos.setCard(p.todoId, cardViewOf(p)); } catch (e) { log.warn?.(`[apps] ${p.id}: the card was not updated (${e.message})`); }
  }

  /** design 009 — a decided proposal's staged files (the download, its icon) are deleted at once (idempotent). */
  function unstageOf(p) {
    const names = [p.request && p.request.staged, p.card && p.card.app && p.card.app.icon].filter(Boolean);
    if (!names.length) return;
    Promise.resolve().then(() => access.call(p.host, 'app-unstage', { names })).catch((e) => log.warn?.(`[apps] ${p.id}: its staged files were not deleted (${e && e.message}) — the hourly sweep takes them`));
  }
  /** An unanswered proposal of a downloaded installer expires after EXPIRE_MS: withdrawn (`expired`), told, its file gone. */
  function sweep() {
    if (isHeld()) return;   // held: nothing expires from an unread list
    const t = now();
    for (const p of store.proposals.slice()) if (p.state === 'proposed' && p.request && p.request.staged && t - (p.createdAt || t) > EXPIRE_MS) { try { withdraw(p.id, { code: 'expired' }); } catch { /* raced */ } }
    // apps-joint r1 (F6): a FAILED download keeps its file for Try again — for EXPIRE_MS, then it expires like an unanswered one
    for (const p of store.proposals.slice()) if (p.state === 'failed' && p.request && p.request.staged && t - (p.finishedAt || t) > EXPIRE_MS) {
      setState(p, 'withdrawn', { decidedBy: 'apps', result: { code: 'expired' } }, { tell: true });
      dismissCard(p.todoId);
    }
  }
  // an app card's ONE close (B-44f3, the first read's should: a one-shot settle while For you is held found nothing and never ran again —
  // it waits for the read now)
  function dismissCard(todoId) {
    if (!userTodos || !todoId) return;
    const go = () => { try { if (userTodos.get(todoId)?.status === 'open') userTodos.setStatus(todoId, 'dismissed', 'apps'); } catch { /* gone */ } };
    if (typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread() && typeof userTodos.whenRead === 'function') userTodos.whenRead(go, "an app card's close"); else go();
  }
  function withdraw(id, { code = 'withdrawn', by = 'apps' } = {}) {
    if (isHeld()) throw hold.refusal('withdrawing this app proposal');
    const p = get(id);
    if (!p) throw named('not-found', `no proposal ${id}`);
    if (p.state !== 'proposed') throw named('proposal_state', `that proposal is ${p.state}`);
    setState(p, 'withdrawn', { decidedAt: now(), decidedBy: by, result: { code } }, { tell: true });
    dismissCard(p.todoId);
    return view(p);
  }

  // ── the planner the access layer runs at Install (the machine's own app-plan) ──
  async function planner(hostId, what, planOpts) {
    const r = await access.call(hostId, 'app-plan', planOpts || {});
    return { plan: r.plan, install: r.install || null, facts: r.facts || null };
  }
  if (typeof access.setAppPlanner === 'function') access.setAppPlanner(planner);

  /** The plan the dialog SHOWS (+ its digest — the press names it). */
  async function plan(host, request, { agent = false } = {}) {
    const v = normRequest(request, { agent });
    if (!v.ok) throw named(v.code, v.error);
    const r = await access.call(host, 'app-plan', v.request);
    const digest = typeof access.planDigest === 'function' ? access.planDigest(r.plan) : null;
    // design 009 B: the user's own install dialog leads with the same summary as the card (its words are the client's)
    const card = r.plan && r.plan.ok ? AC.cardView({ host: host || 'local', request: v.request, label: r.plan.label, summary: summaryOf(r.plan), digest, state: 'plan' }) : null;
    return { host: host || 'local', request: v.request, plan: r.plan, facts: r.facts || null, install: r.install || null, digest, card };
  }
  /** The fresh plan of a proposal (the dialog opened from its For-you item). */
  async function planProposal(id) {
    const p = get(id);
    if (!p) throw named('not-found', `no proposal ${id}`);
    const shown = await plan(p.host, p.request);
    // apps-joint: a proposal's dialog leads with ITS card over the fresh plan (the app's own name, where it came from)
    const card = shown.card ? AC.cardView({ ...cardInput(p), summary: summaryOf(shown.plan), digest: shown.digest, state: 'plan' }) : null;
    return { ...shown, card, proposal: view(p) };
  }
  async function search(host, query, { kind = null } = {}) {
    if (kind === 'flatpak') { // lane app-register-model: the flatpak door's ids — `flatpak search --user` on that machine (≤ 5 s)
      if (!A.searchWords(query)) throw named('bad_search', 'search for plain words (letters, digits, + . -)');
      const r = await access.call(host, 'app-plan', { kind: 'search', query, flatpak: true });
      return { host: host || 'local', results: [], flatpaks: r.flatpaks || [], code: r.code || null, recipes: [] };
    }
    const recipes = R.searchRecipes(query).map(R.publicRow); // design 009: "微信" finds WeChat — the apt search takes plain words only
    if (!A.searchWords(query)) { if (recipes.length) return { host: host || 'local', results: [], code: null, recipes }; throw named('bad_search', 'search for plain words (letters, digits, + . -) or an app\'s name'); }
    const r = await access.call(host, 'app-plan', { kind: 'search', query });
    return { host: host || 'local', results: r.results || [], code: r.code || null, recipes };
  }
  async function status(host) {
    sweep();
    const r = await access.call(host, 'app-status', {});
    lastStatus.set(host || 'local', { at: now(), status: r.status });
    const h = host || 'local';
    return { host: h, ...r.status, replaying: replaying.get(h) || null, proposals: store.proposals.filter((p) => p.host === h && !TERMINAL.has(p.state)).map(view), helpers: store.helpers.filter((x) => x.host === h), ...(isHeld() ? { proposalsUnread: hold.words(), code: 'apps_unread' } : {}) };   // r3193: a held list is no «none pending»
  }
  /** design 009 §4 — THE PROPOSAL VIEW both install lanes share (additive): the card's structure; the client words it. */
  const view = (p) => {
    const c = p.card || cardOf(p.request, { label: p.label, closure: [], packages: (p.summary && p.summary.packages) || [], origins: (p.summary && p.summary.origins) || [], downloadBytes: p.summary && p.summary.downloadBytes, installedBytes: p.summary && p.summary.installedBytes, commands: [] }, null);
    return { id: p.id, host: p.host, kind: (K.kindRow(p.request.kind) || {}).card || p.request.kind, request: p.request, label: p.label, by: p.by, why: p.why || null, state: p.state, summary: p.summary || null, createdAt: p.createdAt, decidedAt: p.decidedAt || null, finishedAt: p.finishedAt || null, result: p.result || null, todoId: p.todoId || null,
      app: { ...c.app, ...(c.app.icon ? { icon: `/api/apps/proposals/${encodeURIComponent(p.id)}/icon` } : {}) }, from: c.from, bytes: c.bytes, keeps: c.keeps, details: c.details, digest: p.digest || null };
  };
  /** The card's structure from a plan (stored on the proposal at propose time — the card shows what was planned). */
  function cardOf(rq, pl, facts) {
    const k = rq.kind;
    const recipe = rq.from && rq.from.recipe ? R.byId(rq.from.recipe) : null;
    const hosts = (rq.from && rq.from.hosts) || [];
    const from = K.fromOf(k) === 'download'
      ? { kind: 'download', ...(hosts.length ? { host: hosts[0], ...(hosts.length > 1 ? { via: hosts.slice(1) } : {}) } : {}), ...(rq.from && rq.from.file ? { file: path.basename(rq.from.file) } : {}), ...(recipe ? { recipe: recipe.publisher } : {}) }
      : K.fromOf(k) === 'source' ? { kind: 'download', host: (A.pinHost((rq.source && rq.source.uris || [])[0]) || null) } : { kind: 'sources', origin: [facts && facts.prettyName, ...(pl.origins || [])].filter(Boolean).join(' · ') || null };
    const app = pl.app || {};
    // apps-joint r1 (F4, V3): a vendor's .desktop names are third-party words — no hidden / reordering / control character on
    // the card's face (HC's ONE set; the agent's side is belted at its route)
    const appName = (s) => String(s == null ? '' : s).split(HC.HIDDEN_RE).join('').replace(/\s+/g, ' ').trim(); // (not `.replace(HC.HIDDEN_RE` — the why-strip control patches the first one)
    const labels = app.labels ? Object.fromEntries(['zh', 'ja'].filter((l) => app.labels[l] && appName(app.labels[l])).map((l) => [l, appName(app.labels[l]).slice(0, 120)])) : null;
    return {
      app: { name: (appName(app.name) || appName((recipe && recipe.names[0]) || pl.label || labelOf(rq, pl))).slice(0, 120), labels: labels && Object.keys(labels).length ? labels : null, icon: app.icon || null },
      from, bytes: { download: Math.max(0, pl.downloadBytes || 0), installed: Math.max(0, pl.installedBytes || 0) },
      keeps: pl.mode === 'home-remove' ? 'home' : K.keepsOf(k),
      details: { packages: (pl.closure && pl.closure.length ? pl.closure.map((c) => c.package) : pl.packages || []).slice(0, 400), commands: (pl.commands || []).slice(0, 40), ...(rq.sha256 ? { sha256: rq.sha256 } : {}), ...(pl.deb && pl.deb.scripts ? { scripts: pl.deb.scripts } : {}), ...(pl.sourceSpec && pl.sourceSpec.fingerprints ? { fingerprints: pl.sourceSpec.fingerprints } : {}), ...(rq.from && rq.from.url ? { url: rq.from.url } : {}) },
    };
  }
  const summaryOf = AC.planSummary; // + the closure, the commands, a .deb's sha256 and scripts — what the card's Details show
  /** apps-joint: THE ONE CARD (src/app-card.js) reads `p.app`, `p.fetch`, `p.keeps`; an installer proposal keeps them in
   *  `p.card` (the view above) — mapped here, the icon by its route (never the staged name), a file by its kind only. */
  const cardInput = (p) => {
    const c = p.card;
    if (!c) return p;
    const f = c.from && c.from.kind === 'download' && K.fromOf(p.request.kind) === 'download' ? (c.from.host ? { host: c.from.host, ...(c.from.recipe ? { recipe: c.from.recipe } : {}) } : c.from.file ? { file: c.from.file } : null) : null;
    return { ...p, app: { name: c.app.name, labels: c.app.labels, ...(c.app.icon ? { icon: `/api/apps/proposals/${encodeURIComponent(p.id)}/icon` } : {}) }, ...(f ? { fetch: f } : {}), keeps: c.keeps };
  };
  // 主开发 r5176 (4): the agent's receipt of the person's decision, when it is not on disk yet / could not be queued, rides the card (the
  // person's own record of the proposal) — beside the pure view, never inside it (src/app-card.js is shared with the machines' side)
  const cardViewOf = (p) => { const v = AC.cardView(cardInput(p)); return RECEIPT_MARKS.includes(p.receipt) ? { ...v, receipt: p.receipt } : v; };
  /** r5176 (4): a «not on disk yet» mark read at a start (or at the store's lift): the stash's OWN word decides, a tick later (the stash
   *  may be made after this engine): on disk (it landed; its clear was not saved) ⇒ the mark goes; the list HELD ⇒ its lift decides;
   *  else it did not land before the stop — lost: the card says the agent was not told. */
  function receiptsLostAtStart() {
    const marked = store.proposals.filter((p) => p && p.receipt === 'not-on-disk' && p.by && p.by.conversation);
    if (!marked.length) return;
    setImmediate(() => {
      let lost = 0; const hosts = new Set();
      for (const p of marked) {
        let on = false, held = false;
        const told = typeof p.receiptText === 'string' ? p.receiptText : undefined;   // the words TOLD (never made again: outcomeText names the machine's place); none kept (a mark the release wrote) ⇒ the ref alone, the release's word
        try { on = !!deliver && landedFor(filedAs(p), p.id, told); held = !on && !!deliver && ((typeof deliver.stashHeld === 'function' && !!deliver.stashHeld()) || !!askerNow(filedAs(p)).unread); } catch { on = false; }   // (row B-0b2c: …or it may stand under an id nobody can say just now: not lost)
        if (held) { owedReceipts.set(p.id, { ...filedAs(p), text: told }); startOwed.add(p.id); watchReceipts(); continue; }
        if (on) delete p.receipt; else { p.receipt = 'not-queued'; lost++; }
        delete p.receiptText;
        syncCard(p); hosts.add(p.host);
      }
      if (hosts.size) { save(); for (const h of hosts) bump(h); }
      if (lost) log.warn?.(`[apps] ${lost} decision${lost === 1 ? '\'s' : 's\''} receipt to the agent did not land before the last stop — lost; ${lost === 1 ? 'its card says' : 'their cards say'} the agent was not told`);
    });
  }
  receiptsLostAtStart();

  // ── an agent's PROPOSAL ──
  /** `by` = {kind:'agent', sessionId, conversation, name, sessionKey}. Plans first — a plan the machine refuses is never
   *  filed (the agent hears the refusal by name); a filed proposal is ONE For-you item. */
  async function propose({ host = 'local', request, by, why = '' }) {
    if (isHeld()) throw hold.refusal('this app proposal');
    if (!by || by.kind !== 'agent' || !by.conversation) throw named('bad-request', 'a proposal names its conversation');
    // verify-r1 F2: ONE open proposal (and ONE For-you card) per conversation × machine × request — the same ask again
    // answers the open one (asked before the plan AND after its await: two asks in flight are one)
    sweep();
    const v0 = normRequest(request, { agent: true });
    const openOne = () => (v0.ok ? store.proposals.find((x) => !TERMINAL.has(x.state) && x.host === (host || 'local') && JSON.stringify(x.asked || x.request) === JSON.stringify(v0.request) && isBy(x, by.conversation)) : null);
    const again = (x) => ({ ...view(x), again: true });
    if (openOne()) return again(openOne());
    // design 009: an installer by address / file is FETCHED (as the user, judged, sniffed, hashed) before anything is planned
    let fetched = null, request1 = request;
    if (v0.ok && (K.kindRow(v0.request.kind) || {}).fetches) {
      fetched = await access.call(host, 'app-fetch', v0.request.url ? { url: v0.request.url } : { file: v0.request.file }, { by: require('../device-acts.js').byOfWho(by, 'system:apps') });
      const recipe = R.recipeFor(fetched.hosts);
      const name = v0.request.url ? decodeURIComponent(String(v0.request.url).split(/[?#]/)[0].split('/').pop() || '').slice(0, 120) : path.basename(v0.request.file);
      request1 = { kind: fetched.kind, staged: fetched.staged, sha256: fetched.sha256, size: fetched.size, name, from: { ...(fetched.url ? { url: fetched.url, hosts: fetched.hosts } : { file: fetched.file }), ...(recipe ? { recipe: recipe.id } : {}) } };
    }
    const drop = (names) => (fetched ? access.call(host, 'app-unstage', { names: names.filter(Boolean) }).catch(() => { }) : Promise.resolve());
    let shown;
    try { shown = await plan(host, request1, { agent: !fetched }); } catch (e) { await drop([fetched && fetched.staged]); throw e; }
    const pl = shown.plan;
    if (!pl.ok) { await drop([fetched && fetched.staged]); throw named(pl.code || 'refused', pl.error || 'the machine refused the plan', { plan: pl }); }
    if (openOne()) { await drop([fetched && fetched.staged, pl.app && pl.app.icon]); return again(openOne()); }
    // …and an app VibeSpace already keeps there, with nothing to install, is no proposal (never a card that does nothing)
    if (pl.nothing && pl.recorded) { await drop([fetched && fetched.staged, pl.app && pl.app.icon]); throw named('nothing', `${labelOf(shown.request, pl)} is already installed through VibeSpace on that machine — nothing to propose`, { plan: pl }); }
    const id = 'ap-' + crypto.randomBytes(3).toString('hex');
    const card = cardOf(shown.request, pl, shown.facts);
    const label = fetched ? card.app.name : labelOf(shown.request, pl);
    const p = { id, host: host || 'local', request: shown.request, ...(fetched ? { asked: v0.request } : {}), label, by: { kind: 'agent', sessionId: by.sessionId || null, conversation: by.conversation, name: by.name || null }, why: String(why || '').replace(HC.HIDDEN_RE, '').slice(0, 500), state: 'proposed', summary: summaryOf(pl), card, digest: shown.digest, createdAt: now() };
    store.proposals.push(p);
    if (userTodos && by.sessionKey) {
      const n = (pl.closure || []).length, size = sizeWords(pl.downloadBytes);
      const name = String(by.name || 'An agent').slice(0, 80);
      const k = shown.request.kind;
      const one = n <= 1 || fetched;
      const cmd0 = String((pl.commands || [])[0] || '').slice(0, 300);
      const text = k === 'remove' ? `${name} wants to remove ${label}` : k === 'registered' ? `${name} registered ${label}: ${cmd0}` : k === 'source' ? `${name} wants to add the package source ${label}` : one ? `${name} wants to install ${label} (${size} to download)` : `${name} wants to install ${label} (${n} packages, ${size} to download)`;
      const lines = [];
      if (p.why) lines.push(`Why: ${p.why}`);
      if (fetched) lines.push(`From: ${card.from.host ? `${card.from.host}${card.from.recipe ? ` (${card.from.recipe}'s official download address)` : ' (VibeSpace cannot confirm who published it)'}` : `the file ${shown.request.from && shown.request.from.file}`}`, `sha256 ${shown.request.sha256}`, ...((K.kindRow(k) || {}).proposeLines ? K.kindRow(k).proposeLines(pl) : []));
      if (k === 'registered') lines.push(...(pl.commands || []).slice(0, 12), 'Accept = it becomes an app in Apps: it runs as you (nothing as administrator); registering runs nothing by itself');
      else if ((K.kindRow(k) || {}).entry === 'home') lines.push(`Download ${size}, ${sizeWords(pl.installedBytes)} on disk — unpacked in your home, nothing runs as administrator`);
      else if (k === 'source') lines.push(`Address: ${shown.request.source.uris.join(' ')}`, `Key fingerprint: ${(pl.sourceSpec && pl.sourceSpec.fingerprints || []).join(' ')}`);
      else if (k !== 'remove') lines.push(`Packages: ${(pl.closure || []).map((c) => c.package).slice(0, 60).join(' ')}${n > 60 ? ` … (+${n - 60})` : ''}`, `From: ${(pl.origins || []).join(', ')}`, `Download ${size}, ${sizeWords(pl.installedBytes)} on disk`);
      else lines.push(`Removes: ${(pl.removes || []).join(' ') || '(nothing else)'}`);
      try {
        const it = userTodos.add(by.sessionKey, { origin: 'apps', kind: 'action', urgency: 'normal', by: 'agent', text, detail: lines.join('\n'), sessionName: name,
          action: { type: 'app-install', id, host: p.host, kind: k }, card: cardViewOf(p),
          i18n: { text: { key: k === 'remove' ? WORDS.wantsRemove : k === 'registered' ? WORDS.registers : k === 'source' ? WORDS.wantsSource : one ? WORDS.wantsOne : WORDS.wants, params: { name, app: String(label).slice(0, 120), n, size, ...(k === 'registered' ? { cmd: cmd0 } : {}) } }, source: { key: WORDS.source } } });
        p.todoId = it && it.id;
      } catch (e) { log.warn?.(`[apps] proposal ${id} not filed in For you: ${e.message}`); store.proposals = store.proposals.filter((x) => x !== p); await drop([fetched && fetched.staged, pl.app && pl.app.icon]); throw named('not_filed', `the proposal could not be shown to the user (${e.message}) — nothing was proposed`); }
    }
    save(); bump(p.host);
    log.log?.(`[apps] ${p.by.conversation} proposed ${k3(shown.request)} on ${p.host} (${id})`);   // B-ae8c: the conversation by its id; the card keeps the names
    return view(p);
  }
  const k3 = (rq) => ((K.kindRow(rq.kind) || {}).doing || rq.kind); // the request's own -ing word (its row in src/app-kinds/)

  // ── THE RUN (the user's press — the dialog, or the For-you item's Install) ──
  /** `act` (row B-1bcc): in whose name the run acts on the machine — the person who pressed, whoever asked for the app (the record keeps
   *  the asker); a replay at a start is the hub's own. */
  const actOf = (by) => require('../device-acts.js').byOfWho(by, 'system:apps');
  /** Run a request (or a proposal) through the machine's ONE package slot, then the record op. Throws coded errors (the
   *  route streams them); `expectDigest` = the plan the dialog showed (plan_changed otherwise, nothing run). */
  async function run({ host = 'local', request = null, proposalId = null, expectDigest = null, by = { kind: 'user' }, act = actOf(by), onData = () => { }, onReattach = () => { } }) {
    let p = null, rq;
    if (proposalId && isHeld()) throw hold.refusal('installing this proposal');
    if (proposalId) {
      p = get(proposalId);
      if (!p) throw named('not-found', `no proposal ${proposalId}`);
      if (p.state !== 'proposed') throw named('proposal_state', `that proposal is ${p.state}`);
      host = p.host; rq = p.request;
    } else {
      const v = normRequest(request);
      if (!v.ok) throw named(v.code, v.error);
      rq = v.request;
    }
    if (rq.kind === 'move') return runMove(host, rq, { expectDigest, act, onData });
    // design 009: an AppImage and the removal of a home-level app (AppImage / uv / npm) need no root — planned fresh here,
    // the shown digest checked, then ONE app op on the machine as the user (no package slot)
    let home = null;
    if ((K.kindRow(rq.kind) || {}).entry === 'home' || rq.kind === 'remove') {
      const fresh = await plan(host, rq);
      if ((K.kindRow(rq.kind) || {}).entry === 'home' || (fresh.plan && fresh.plan.mode === 'home-remove')) home = fresh;
    }
    if (rq.kind === 'replay') replaying.set(host || 'local', { since: now(), rung: rq.rung || null });
    if (p) setState(p, 'installing', { decidedAt: now() });
    bump(host);
    let r, homeRec = null;
    try {
      if (home) {
        const hp = home.plan;
        if (!hp.ok) throw named(hp.code || 'refused', hp.error || 'the machine refused the plan', { plan: hp });
        if (expectDigest != null && home.digest !== String(expectDigest)) throw named('plan_changed', 'what would run changed after it was shown — nothing ran', { plan: hp, digest: home.digest });
        onData(Buffer.from(`${rq.kind === 'registered' ? 'registering' : (K.kindRow(rq.kind) || {}).entry === 'home' ? 'unpacking' : 'removing'} ${hp.label || hp.entryId} …\n`));
        const who = p ? { kind: 'agent', conversation: p.by.conversation, name: p.by.name } : by;
        homeRec = rq.kind === 'registered' ? await access.call(host, 'app-install', { kind: 'registered', entry: rq.entry, by: who, why: p ? p.why : null, session: p ? p.by.sessionId : null }, { by: act }) // lane app-register-model: the owner's click on a declaration
          : (K.kindRow(rq.kind) || {}).entry === 'home'
          ? await access.call(host, 'app-install', { kind: 'appimage', staged: rq.staged, sha256: rq.sha256, entryId: hp.entryId, by: who, why: p ? p.why : null, label: p ? p.label : hp.label, from: (rq.from && (rq.from.url || rq.from.file)) || null, icon: (hp.app && hp.app.icon) || null }, { by: act })
          : await access.call(host, 'app-remove', { entryId: hp.entryId, home: true }, { by: act });
        onData(Buffer.from('done\n'));
        r = { plan: hp, reattached: false };
      } else r = await access.installPackage(host, { what: whatOf(rq, null), planOpts: rq, expectDigest, by: act, onData, onReattach });
    }
    catch (e) {
      // design 009: a machine whose plan moved since the card was shown — nothing ran; the proposal TAKES the new plan, so
      // its card re-reads itself ("the plan changed — take another look") and the next click names the new one
      if (p) { if (e && e.code === 'plan_changed') setState(p, 'proposed', e.plan && e.plan.ok && e.digest ? { summary: summaryOf(e.plan), digest: e.digest, planChanged: true } : {}); else setState(p, 'failed', { result: { code: e.code || 'install_failed', error: String(e.message || e).slice(0, 500), step: AC.stepOf(e && e.code) } }, { tell: true, person: !!(by && by.kind === 'user') }); }
      throw e;
    } finally { if (rq.kind === 'replay') { replaying.delete(host || 'local'); bump(host); } }
    const pl = r.plan || {};
    const [op, params] = recordOf(rq, pl, { by: p ? { kind: 'agent', conversation: p.by.conversation, name: p.by.name } : by, why: p ? p.why : null });
    let rec;
    try { rec = homeRec || await access.call(host, op, pl.forgets ? { ...params, keep: true } : params, { by: act }); } // design 019: a move keeps who asked and why
    catch (e) {
      const err = e && e.code === 'not_run' && r.reattached ? named('not_run', 'another install was running on that machine — it finished; press Install again') : e;
      if (p) setState(p, err.code === 'not_run' ? 'proposed' : 'failed', { result: { code: err.code || 'record_failed', error: String(err.message || err).slice(0, 500), step: AC.stepOf(err.code, { recorded: true }) } }, { tell: err.code !== 'not_run', person: !!(by && by.kind === 'user') });
      throw err;
    }
    // design 019 M3: an install INTO the app system of exactly a host entry's packages IS its move — the host record goes now
    let moved = null;
    if (pl.forgets && (K.kindRow(rq.kind) || {}).entry === 'root') moved = [await moveTail(host, { id: pl.forgets, label: labelOf(rq, pl) }, act, onData)];
    const out = { done: true, host: host || 'local', kind: rq.kind, entryId: pl.entryId || null, label: labelOf(rq, pl), rows: (rec.rows || []).map((x) => ({ id: x.id, label: x.label })), reattached: !!r.reattached, run: rec.run || null, state: rec.state || null, ...(moved ? { moved } : {}) };
    if (p) {
      if (userTodos && p.todoId) { try { userTodos.setStatus(p.todoId, 'done', 'apps'); } catch { /* resolved already */ } }
      setState(p, 'done', { result: { entryId: out.entryId, rows: out.rows } }, { tell: true, person: !!(by && by.kind === 'user') });
    }
    lastStatus.delete(host || 'local');
    bump(host);
    return out;
  }

  /** design 019 M2 — the second step of a move: root's HOST record of `e.id` goes (no apt) only after the app system
   *  recorded the same packages (the machine refuses `forget` otherwise). A failure leaves both records — one row (M3),
   *  the host copy still replayed — and is said, never thrown: the install itself succeeded. */
  async function moveTail(host, e, act, onData) {
    try {
      onData(Buffer.from(`${e.label}: no longer put back at every rebuild …\n`));
      const r = await access.installPackage(host, { what: `app:forget:${e.id}`, planOpts: { kind: 'forget', entryId: e.id }, by: act, onData });
      await access.call(host, 'app-forget', { entryId: e.id, nonce: (r.plan || {}).nonce }, { by: act });
      return { id: e.id, label: e.label, ok: true };
    } catch (err) {
      onData(Buffer.from(`${e.label}: its host record stays (${(err && err.code) || 'forget_failed'}) — it is still put back at every rebuild; Move again finishes it\n`));
      return { id: e.id, label: e.label, ok: false, code: (err && err.code) || 'forget_failed', step: 'forget', error: String((err && err.message) || err).slice(0, 300) };
    }
  }
  /** design 019 M2 — MOVE (the user's click): the plan shown names each host app; per app, ONE transaction through the
   *  machine's one package slot — the install INTO the app system (its plan fresh, `forgets` = this entry), recorded, then
   *  `forget`. A failed install leaves the host entry replaying; an entry refused at plan time (a changed cached .deb) is
   *  named and the others proceed; an entry the app system already holds (an interrupted move) runs only `forget`. */
  async function runMove(host, rq, { expectDigest = null, act, onData = () => { } } = {}) {
    const shown = await plan(host, rq);
    const mp = shown.plan;
    if (!mp || !mp.ok) throw named((mp && mp.code) || 'refused', (mp && mp.error) || 'the machine refused the move', { plan: mp });
    if (expectDigest != null && shown.digest !== String(expectDigest)) throw named('plan_changed', 'what would run changed after it was shown — nothing ran', { plan: mp, digest: shown.digest });
    bump(host);
    const moved = [];
    for (const e of mp.entries || []) {
      if (e.refused) { onData(Buffer.from(`${e.label}: not moved — ${e.refused.error}\n`)); moved.push({ id: e.id, label: e.label, ok: false, code: e.refused.code, step: 'plan', error: e.refused.error }); continue; }
      if (!e.recorded) {
        try {
          onData(Buffer.from(`moving ${e.label} into the app system …\n`));
          const r = await access.installPackage(host, { what: whatOf(e.request, { label: e.label }), planOpts: e.request, by: act, onData });
          const pl = r.plan || {};
          if (pl.forgets !== e.id) throw named('not_moved', `the plan for ${e.id} was not its move (${pl.layer === 'sys' ? 'another entry holds those packages' : 'the app system is not usable'}) — nothing is forgotten`);
          const [op, params] = recordOf(e.request, pl, { by: { kind: 'user' } });
          await access.call(host, op, { ...params, keep: true }, { by: act });
        } catch (err) {
          onData(Buffer.from(`${e.label}: not moved (${(err && err.code) || 'install_failed'}) — it is still put back at every rebuild\n`));
          moved.push({ id: e.id, label: e.label, ok: false, code: (err && err.code) || 'install_failed', step: 'install', error: String((err && err.message) || err).slice(0, 300) });
          continue;
        }
      }
      moved.push(await moveTail(host, e, act, onData));
    }
    lastStatus.delete(host || 'local');
    bump(host);
    return { done: true, host: host || 'local', kind: 'move', entryId: 'move', label: 'move', rows: [], moved, reattached: false, run: null, state: null };
  }

  /** THE ONE CLICK (design 009 §2 A): the card's Install, nothing in between. `shown` = the digest of the card the user
   *  pressed (AC.shownDigest of the view it drew); a card that is not this proposal as it stands answers plan_changed
   *  with the current view (nothing ran — the card re-reads itself). Otherwise the STORED plan runs through the machine's
   *  ONE package slot, `expectDigest` = the plan the card showed (a machine whose plan moved since answers plan_changed and
   *  the proposal takes the new plan). The run goes on in the background: its progress IS the card (syncCard). A FAILED
   *  proposal's card offers Try again — the same click on the same stored plan. → {proposal: view, done: Promise}. */
  function approve(id, { shown = null, act = undefined } = {}) {
    if (isHeld()) throw hold.refusal('approving this app proposal');
    const p = get(id);
    if (!p) throw named('not-found', `no proposal ${id}`);
    if (p.state !== 'proposed' && p.state !== 'failed') throw named('proposal_state', `that proposal is ${p.state}`);
    const cur = cardViewOf(p);
    if (typeof shown !== 'string' || shown !== AC.shownDigest(cur)) throw named('plan_changed', 'the card you pressed is not this proposal as it stands — nothing ran; read it again', { card: cur });
    const busy = typeof access.installBusy === 'function' ? access.installBusy(p.host) : null;
    if (busy) throw named('busy', `an install is already running on that machine (started ${new Date(busy.since).toISOString()}) — wait for it to finish, then try again`);
    if (p.state === 'failed') { Object.assign(p, { result: null, finishedAt: null }); p.state = 'proposed'; } // Try again: the same stored plan, the same digest
    delete p.planChanged;
    const done = run({ proposalId: id, expectDigest: p.digest || null, by: { kind: 'user' }, act }).catch(() => null); // its outcome is the proposal's state (and the card)
    return { proposal: cardViewOf(p), done };
  }

  /** The proposer hears the outcome on its NEXT turn (the stash — free), once. */
  // 主开发 r5164 (2) / r5176 (4), a silence of the release: the agent's receipt of the person's decision «queued in memory only» was a log line.
  // The proposal's card (the person's own record) says it now — `receipt: 'not-on-disk'` until the receipt LANDED (the stash's own word at a
  // landing) or a turn took it; `'not-queued'` when it could not be queued or the stash's cap dropped it unread (the agent was not told)
  // 主开发 r5319 (1): a proposal's receipts share ONE ref (the take-back filters by it) — an older one still on disk (a failed run's, before its
  // Try again) is not the newer one the card's mark is about: the mark is judged on THIS receipt's words (the stash's word: stashOnDisk with them)
  // (the words ride the stored proposal too while it is marked — `receiptText`, never in its view — so a START asks with the words TOLD)
  const owedReceipts = new Map();   // proposal id → { id, at, text }: the conversation, by the id it proposed under and when, and the words of the receipt the mark is about
  /** ROW B-0b2c: WHO PROPOSED, BY WHAT THAT CONVERSATION IS CALLED NOW. A proposal waits for the owner a day; a resume may give the conversation another id meanwhile, and the earlier id, opened again, is another
   *  conversation. The record keeps the id it was filed under; who is told, who may wait for it and whose one open proposal it is goes by the id it has now, by when it was filed (src/server/stored-by.js) */
  const filedAs = (p) => ({ id: String((p.by && p.by.conversation) || ''), at: p.createdAt || 0 }), askerNow = (q) => SB.doersNow(namesNow, [q])[0];
  const ownOf = (conversation, list) => SB.ownOf(namesNow, conversation, now(), list.filter((p) => p && p.by && p.by.conversation), filedAs), isBy = (p, conversation) => !!p && ownOf(conversation, [p]).length > 0;
  const idsOf = (q) => [...new Set([q.id, askerNow(q).id].filter(Boolean))], landedFor = (q, ref, text) => typeof deliver.stashOnDisk === 'function' && idsOf(q).some((c) => deliver.stashOnDisk(c, ref, text));
  let receiptWatch = false, dueArmed = false;
  const receiptsDue = new Map(), startOwed = new Set();   // startOwed: the marks of the LAST run owed at a held start
  // the stash's words are read OFF their own turn (a drain is a prompt's road: nothing of ours — the card, the store's write — rides
  // it) and as ONE batch: one save for every card a word cleared
  const flushDue = () => {
    dueArmed = false; const hosts = new Set(); let n = 0;
    for (const [id, word] of [...receiptsDue]) { receiptsDue.delete(id); startOwed.delete(id); if (!owedReceipts.delete(id)) continue; const p = get(id); if (!p) continue; if (word) p.receipt = word; else delete p.receipt; delete p.receiptText; syncCard(p); hosts.add(p.host); n++; }
    if (n) { save(); for (const h of hosts) bump(h); }
  };
  const due = (id, word) => { receiptsDue.set(id, word); if (!dueArmed) { dueArmed = true; setImmediate(flushDue); } };
  // at a lift, a landing, or when the names are known (row B-0b2c): on disk ⇒ the mark goes; a mark of the LAST run (owed at a start) the stash does not hold now ⇒ lost, once both can be asked
  const onDiskNow = () => { if (!owedReceipts.size) return; let held = false; try { held = typeof deliver.stashHeld === 'function' && !!deliver.stashHeld(); } catch { held = false; } for (const [id, o] of owedReceipts) { let on = false; try { on = landedFor(o, id, o.text); } catch { on = false; } if (on) due(id, null); else if (startOwed.has(id) && !held && !askerNow(o).unread) due(id, 'not-queued'); } };
  const watchReceipts = () => {
    if (receiptWatch || !deliver) return;
    receiptWatch = true;
    // a receipt taken while the list is HELD lands at the LIFT (onStashLift) or at a later landing (onStashLanded): the stash's own word
    try { if (typeof deliver.onStashLift === 'function') deliver.onStashLift(onDiskNow); } catch { /* no lift word */ }
    try { if (typeof deliver.onStashLanded === 'function') deliver.onStashLanded(onDiskNow); } catch { /* no landing word */ }
    try { whenNames(onDiskNow); } catch { /* no word of the names */ }   // row B-0b2c: at every start the marks are read before what the conversations are called now is known
    try { if (typeof deliver.onStash === 'function') deliver.onStash((ev, cid, entries, extra) => { for (const e of entries || []) { const ref = e && e.ref ? String(e.ref) : '', o = owedReceipts.get(ref); if (!o || (o.text !== undefined && String(e.text || '') !== o.text)) continue; if (ev === 'drained') due(ref, null); else if (ev === 'evicted') due(ref, extra && extra.by === 'person' ? 'put-away' : 'not-queued'); } }); } catch { /* no events */ }
  };
  /** `person`: the state move is a PERSON's decision (their Not now, or the run their Install approved) — only then does the card say
   *  the agent's receipt of «your answer» (an expiry, the agent's own withdraw, a restart's interruption: the release's log line) */
  function tellProposer(p, { person = false } = {}) {
    if (!deliver || typeof deliver.stashFor !== 'function' || !p.by || !p.by.conversation) return;
    const text = outcomeText(p);
    try {
      const to = SB.leftFor(askerNow(filedAs(p)), filedAs(p), now()), st = deliver.stashFor(to.conv, { source: 'agent', kind: 'notification', fromName: FROM_NAME, ref: p.id, text, ...to.stands });
      if (st && st.stored === false) { log.warn?.(`[apps] ${p.id}: the outcome is queued in memory only — ${st.why}`); if (person) { p.receipt = 'not-on-disk'; p.receiptText = text; owedReceipts.set(p.id, { ...filedAs(p), text }); watchReceipts(); } }
      else { delete p.receipt; delete p.receiptText; owedReceipts.delete(p.id); }
    } catch (e) { log.warn?.(`[apps] ${p.id}: the outcome could not be queued for ${p.by.conversation}: ${e.message}`); if (person) { p.receipt = 'not-queued'; delete p.receiptText; owedReceipts.delete(p.id); } }
  }
  /** The agent-facing sentence of a proposal's state (English — the agent's contract; the CLI prints it too). */
  function outcomeText(p) {
    const label = piece(p.label, 120);
    const what = p.request.kind === 'remove' ? `removing ${label}` : p.request.kind === 'source' ? `adding the package source ${label}` : `installing ${label}`;
    if (p.state === 'done' && p.request.staged) { const rows = (p.result && p.result.rows) || []; return `Installed: ${label}${rows.length ? ` — open it with \`vibespace-window open ${piece(rows[0].id, 64)}\`` : ''} (your proposal ${p.id}). It landed on ${placeOf(p.host)}.`; }
    if (p.state === 'withdrawn') return `Your proposal ${p.id} (${what}) ${p.result && p.result.code === 'expired' ? 'expired unanswered after 24 h' : 'was withdrawn'} — nothing was installed and its download was deleted. Propose it again only if the user still wants it.`;
    if (p.state === 'done') {
      const rows = (p.result && p.result.rows) || [];
      return `Your proposal ${p.id} (${what}) was approved by the user and is done on ${placeOf(p.host)}.` + (rows.length ? ` Open it with: ${rows.map((x) => `vibespace-window open ${piece(x.id, 64)}`).join(' · ')}` : ((K.kindRow(p.request.kind) || {}).doneNote || ''));
    }
    if (p.state === 'rejected') return `Your proposal ${p.id} (${what}) was declined by the user (Not now). Nothing was installed. Do not propose it again unless they ask.`;
    if (p.state === 'failed') return `Your proposal ${p.id} (${what}) was approved but failed: ${piece((p.result && p.result.error) || 'see the Desktop apps dialog', 400)}.`;
    if (p.state === 'installing') return `Your proposal ${p.id} (${what}) was approved and is installing.`;
    return `Your proposal ${p.id} (${what}) waits for the user (For you → Install).`;
  }
  /** The user said Not now (the item dismissed, or the dialog's button). */
  function reject(id, { by = 'user' } = {}) {
    if (isHeld()) throw hold.refusal('declining this app proposal');
    const p = get(id);
    if (!p) throw named('not-found', `no proposal ${id}`);
    if (p.state !== 'proposed') throw named('proposal_state', `that proposal is ${p.state}`);
    setState(p, 'rejected', { decidedAt: now(), decidedBy: by }, { tell: true, person: by === 'user' });
    dismissCard(p.todoId);
    return view(p);
  }
  if (userTodos && typeof userTodos.onStatus === 'function') {
    userTodos.onStatus((it, info) => {
      const st = info && info.status;
      if (!it || !it.action || it.action.type !== 'app-install' || (info && info.by === 'apps')) return;
      const p = get(it.action.id);
      if (!p) return;
      if (p.state === 'proposed' && (st === 'dismissed' || st === 'done')) { try { reject(p.id, { by: 'user' }); } catch { /* raced */ } }
    });
  }
  /** `vibespace-app wait` — resolves when the proposal leaves `since` (or at ms ≤ 100 s); a TERMINAL answer takes back the
   *  stashed copy of the same outcome (the agent read it here — told once). */
  function wait(id, { ms = WAIT_MAX_MS, since = null, conversation = null } = {}) {
    if (isHeld()) return Promise.reject(hold.refusal('waiting on this app proposal'));
    const p = get(id);
    if (!p) return Promise.reject(named('not-found', `no proposal ${id}`));
    if (conversation && !isBy(p, conversation)) return Promise.reject(named('not-yours', `${id} is another conversation's proposal`));
    const settle = (q) => { if (TERMINAL.has(q.state) && !askerNow(filedAs(q)).unread) takeBack(q);   // (row B-0b2c: while nobody can say who asks under that id, the copy stands: told twice at worst, never lost)
      return { ...view(q), text: outcomeText(q) }; };
    const t = ms == null || ms === '' || !Number.isFinite(Number(ms)) ? WAIT_MAX_MS : Math.max(0, Math.min(WAIT_MAX_MS, Number(ms)));
    if (TERMINAL.has(p.state) || (since && p.state !== since) || t === 0) return Promise.resolve(settle(p));
    const from = since || p.state; // the state the caller saw — any move away from it answers
    return new Promise((resolve) => {
      const set = waiters.get(id) || new Set(); waiters.set(id, set);
      let timer = null;
      const done = (q) => { clearTimeout(timer); set.delete(fn); if (!set.size) waiters.delete(id); resolve(settle(q)); };
      const fn = (q) => { if (TERMINAL.has(q.state) || q.state !== from) done(q); };
      set.add(fn);
      timer = setTimeout(() => done(get(id) || p), t);
      timer.unref?.();
    });
  }
  // r3326 (lane hub-loop-stalls): A TAKE-BACK WHILE THE STASH's LIST IS UNREAD reaches what memory holds now; the list's own copy is taken
  // back at the lift (asked again then). A restart in between: the outcome is told twice at worst — never lost
  const heldTakeBacks = new Map();
  if (deliver && typeof deliver.onStashLift === 'function') deliver.onStashLift(() => { const ps = [...heldTakeBacks.values()]; heldTakeBacks.clear(); for (const q of ps) takeBack(q); });
  function takeBack(p) {
    if (!deliver || typeof deliver.stashEntries !== 'function' || !p.by || !p.by.conversation) return;
    if (typeof deliver.stashHeld === 'function' && deliver.stashHeld()) heldTakeBacks.set(p.id, p);
    for (const cid of idsOf(filedAs(p))) try { const mine = deliver.stashEntries(cid, { filed: true }).filter((e) => e && e.ref === p.id && e.fromName === FROM_NAME && !e.ho); if (mine.length) deliver.drainStash(cid, new Set(mine)); } catch { /* the next turn tells it */ }   // row B-0b2c: under the id it has now, and under the one it was filed under
  }
  /** `vibespace-app add --kind …` — a user-level tool the agent installed as the user (HELD by its CLI's card): recorded. */
  async function recordUserKind(host, { kind, name, why = null, by, remote = null }) {
    const r = await access.call(host, 'app-install', { kind, name, why, by, ...(remote ? { remote } : {}) });
    bump(host);
    return r;
  }
  /** lane app-register-model — `vibespace-app register`: THE WITNESS-MATCH RULE decides. A declaration whose default launch the
   *  machine already lists (outside VibeSpace) is RECORDED DIRECTLY (nothing new becomes launchable); any other is a PROPOSAL
   *  (one For-you item, the owner's one click — `vibespace-app wait` works, a decline is final). Nothing here executes. */
  async function register({ host = 'local', entry, why = '', by }) {
    if (!by || by.kind !== 'agent' || !by.conversation) throw named('bad-request', 'a registration names its conversation');
    const shown = await plan(host, { kind: 'registered', entry }, { agent: true });
    const pl = shown.plan || {};
    if (!pl.ok) throw named(pl.code || 'refused', pl.error || 'the machine refused the registration', { plan: pl });
    if (pl.witnessed) {
      const rec = await access.call(host, 'app-install', { kind: 'registered', entry, by: { kind: 'agent', conversation: by.conversation, name: by.name || null }, why: String(why || '').replace(HC.HIDDEN_RE, '').slice(0, 500), direct: true, session: by.sessionId || null });
      bump(host);
      log.log?.(`[apps] ${by.conversation} registered ${pl.entryId} on ${host || 'local'} (witnessed ${pl.witnessed} — recorded directly)`);
      return { ok: true, id: `app.${rec.entry.id}`, entryId: rec.entry.id, recorded: true, waiting: false, witnessed: pl.witnessed, host: host || 'local' };
    }
    const p = await propose({ host, request: { kind: 'registered', entry }, why, by });
    return { ok: true, id: `app.${pl.entryId}`, entryId: pl.entryId, proposalId: p.id, waiting: true, recorded: false, again: !!p.again, host: host || 'local' };
  }
  /** The OWNER's Adopt (POST /api/desktop/apps/adopt — a person's click, never an agent's): a declaration recorded at once. */
  async function adopt(host, entry, act = 'human:owner') {
    const rec = await access.call(host, 'app-install', { kind: 'registered', entry, by: { kind: 'user' }, why: 'installed outside VibeSpace, adopted' }, { by: act });
    lastStatus.delete(host || 'local');
    bump(host);
    return rec;
  }
  /** rel254 verify F1 — the OWNER's Remove… on a registered / Flatpak card: the entry's remove recipe runs AS THE USER through
   *  the SAME door as an accepted remove (app-serve removeHome: sanitised env, cwd = home, ≤ 120 s, output ≤ 8 KiB), then
   *  its row leaves the index. → {ok, removed, output} | {ok:false, code: no_recipe|needs_root|changed_outside|failed, error, output}. */
  async function ownerRemove(host, entryId, act = 'human:owner') {
    const r = await access.call(host, 'app-remove', { entryId, home: true, owner: true }, { by: act });
    lastStatus.delete(host || 'local'); bump(host);
    if (r && r.failed) return { ok: false, code: r.failed.code, error: r.failed.error, output: String(r.output || '') };
    log.log?.(`[apps] the owner removed ${entryId} on ${host || 'local'}`);
    return { ok: true, removed: r.removed, output: String(r.output || '') };
  }
  /** …and Forget: the entry leaves the index, the program stays (the witness lists it again). Nothing runs. Only a kind whose
   *  row `forgets` (registered / Flatpak — int255, verify r2 N1); any other ⇒ {ok:false, code: not_forgettable, error}. */
  async function ownerForget(host, entryId, act = 'human:owner') {
    const r = await access.call(host, 'app-forget', { entryId, home: true }, { by: act });
    lastStatus.delete(host || 'local'); bump(host);
    if (r && r.failed) return { ok: false, code: r.failed.code, error: r.failed.error };
    return { ok: true, forgot: r.forgot };
  }
  /** An agent's own proposals (its conversation's). */
  function proposalsOf(conversation) { return ownOf(conversation, store.proposals).map((p) => ({ ...view(p), text: outcomeText(p) })); }

  // ── after listen: the rebuilt machine's replay ──
  async function afterListen({ host = 'local' } = {}) {
    // r3193 (THE MUST): while the list is HELD its silence is no «nothing kept»: the keep list below would be empty and the machine would
    // unstage the installer of every pending proposal. The whole replay waits — nothing is unstaged, nothing is settled — and runs at the lift.
    if (isHeld()) { owedListen.add(host || 'local'); log.warn?.(`[apps] boot: ${STORE_FILE} could not be read — the replay and the staged files' sweep wait for the read (nothing is unstaged by an unread list)`); return { ran: false, why: 'apps_unread' }; }
    // apps-joint r1 (F3, V6): a proposal still `installing` at boot was being run by the hub that went down — that run is
    // gone. It settles as failed (its card offers Try again: the same stored plan), so the sweep below keeps no file of it.
    for (const p of store.proposals.slice()) if (p.state === 'installing') setState(p, 'failed', { result: { code: 'install_interrupted', error: 'VibeSpace restarted while this was installing — press Try again to finish it', step: 'install' } }, { tell: true });
    sweep();
    const keep = store.proposals.filter((p) => !TERMINAL.has(p.state) && p.host === (host || 'local')).flatMap((p) => [p.request && p.request.staged, p.card && p.card.app && p.card.app.icon]).filter(Boolean);
    if (tornKept) log.warn?.(`[apps] boot: ${STORE_FILE} started empty from torn bytes (kept aside as ${tornKept}) — the staged files' sweep waits for a start whose list reads (the copy may name them)`);
    else access.call(host, 'app-unstage', { keep }).catch(() => { }); // a crash mid-install / a hub restarted: what no open proposal keeps goes
    let st;
    try { st = await status(host); } catch (e) { log.warn?.(`[apps] boot: the apps status could not be read (${e.message})`); return { ran: false, error: e.message }; }
    const d = st.replay && st.replay.decision;
    if (!d || !d.run) { log.log?.(`[apps] boot: nothing to put back (${d ? d.why : 'no decision'})`); return { ran: false, why: d && d.why }; }
    log.log?.(`[apps] boot: putting ${st.entries.length} app(s) back (rung ${d.rung}: ${d.why}) — the rows read "restoring…" meanwhile`);
    const failed = new Set();
    let last = null, err = null;
    for (const rung of d.rung === 1 ? [1, 2] : [2]) {
      // verify-r1 H3: a slot another install holds (this hub's `busy`, or a run the replay re-attached to and followed —
      // `not_run`) is WAITED out, then the same rung runs; only a slot still busy after busyWaitMs fails the rung
      const t0 = now();
      let e1 = null;
      for (;;) {
        try { last = await run({ host, request: { kind: 'replay', rung }, by: { kind: 'user' }, act: 'system:apps' }); e1 = null; break; }
        catch (e) {
          e1 = e;
          if ((e.code === 'busy' || e.code === 'not_run') && now() - t0 < busyWaitMs) { log.log?.(`[apps] boot: the package slot is busy — rung ${rung} tries again in ${Math.round(busyPollMs / 1000)} s`); await sleep(busyPollMs); continue; }
          break;
        }
      }
      if (e1) { err = e1; log.warn?.(`[apps] boot: rung ${rung} failed (${e1.code || ''} ${e1.message})`); continue; }
      failed.clear();
      for (const [id, x] of Object.entries((last.run && last.run.entries) || {})) if (!x.ok) failed.add(id);
      if (!failed.size) { err = null; break; }
    }
    if ((failed.size || err) && userTodos) {
      const apps = failed.size ? [...failed].join(', ') : 'every app';
      try { userTodos.add(INBOX_KEY, { origin: 'apps', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Apps', text: `Some apps could not be put back after this machine was rebuilt: ${apps}`, detail: err ? `${err.code || 'error'}: ${err.message}` : 'Open Desktop apps to see each app and try again.', i18n: { text: { key: WORDS.restoreFailed, params: { apps } } } }); }
      catch (e) { log.warn?.(`[apps] boot: the restore notice was not filed: ${e.message}`); }
    }
    bump(host);
    return { ran: true, failed: [...failed], error: err ? err.code || err.message : null };
  }

  /** The catalog rows as a route serves them, worded by what THIS hub knows: restoring… while a replay runs there, the
   *  replay's own failure for an entry it could not put back. Mutates `listResult.registry` rows in place. */
  function decorate(host, listResult) {
    const h = host || 'local';
    const rep = replaying.get(h);
    const ls = lastStatus.get(h);
    const lastReplay = ls && ls.status && ls.status.state && ls.status.state.replay;
    for (const row of (listResult && listResult.registry) || []) {
      if (!row || !row.app || row.available) continue;
      if (rep) { row.reasonCode = 'restoring'; row.reason = 'restoring…'; continue; }
      const e = lastReplay && lastReplay.entries && lastReplay.entries[row.app];
      if (e && !e.ok) { row.reasonCode = 'restore-failed'; row.reason = `could not be put back after the rebuild (${e.code || 'failed'})`; }
    }
    return listResult;
  }
  const isReplaying = (host) => replaying.has(host || 'local');

  // ── "Let an agent help…" — the temporary helper session ──
  function addHelper({ host = 'local', sessionId, request = '' }) {
    if (isHeld()) throw hold.refusal('starting a helper');
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(String(sessionId || ''))) throw named('bad-request', 'bad session id');
    const before = store.helpers;
    store.helpers = store.helpers.filter((x) => x.sessionId !== sessionId).concat({ host, sessionId, request: String(request).slice(0, 500), at: now() }).slice(-50);
    if (file && save() === false) { store.helpers = before; throw named('write_failed', 'the helper could not be recorded on the server — try again in a minute'); }   // B-574d (主开发 r4765): a helper's start whose write FAILED is refused by name; nothing changed
    bump(host);
    return store.helpers.find((x) => x.sessionId === sessionId);
  }
  function dropHelper(sessionId) { if (isHeld()) return; const n = store.helpers.length; store.helpers = store.helpers.filter((x) => x.sessionId !== sessionId); if (store.helpers.length !== n) { save(); bump('local'); } }
  const helperIds = () => new Set(store.helpers.map((x) => x.sessionId));
  // lane apps-launcher-witness: a HELPER's turn end re-lists what is installed on its machine (it may have installed
  // around the door — the owner's JASP, a user flatpak) — the machine's `list` op with Check again's rule, then the
  // launcher hears `apps-updated`. An old daemon ignores the param (list is an old op): never a hang.
  if (deliver && typeof deliver.onTurnEnd === 'function') deliver.onTurnEnd((cid) => {
    if (!cid) return;
    const all = sessions();
    const h = store.helpers.find((x) => { const s = all.get(x.sessionId); return s && (s.claudeSessionId === cid || s.backendSessionId === cid); });
    if (!h) return;
    Promise.resolve().then(() => access.call(h.host || 'local', 'list', { witness: 'recheck' })).then(() => bump(h.host), (e) => log.warn?.(`[apps] the helper's machine was not re-listed (${e && e.message})`));
  });

  /** The staged icon of a proposal (the card's picture before anything is installed) → {host, name} | null. */
  const proposalIcon = (id) => { const p = get(id); const n = p && p.card && p.card.app && p.card.app.icon; return n && !TERMINAL.has(p.state) ? { host: p.host, name: n } : null; };
  return { isBy, isHeldUnread: isHeld, heldWords: () => (hold ? hold.words() : null), _hold: hold, plan, planProposal, search, status, propose, register, adopt, ownerRemove, ownerForget, recordUserKind, run, approve, card: (id) => { const p = get(id); return p ? cardViewOf(p) : null; }, reject, withdraw, sweep, proposalIcon, wait, proposalsOf, get: (id) => { const p = get(id); return p ? view(p) : null; }, outcomeText: (id) => { const p = get(id); return p ? outcomeText(p) : null; }, afterListen, decorate, isReplaying, addHelper, dropHelper, helperIds, helpers: () => store.helpers.slice(), planner, storeFile: file };
}

module.exports = { create, normRequest, recordOf, whatOf, SYS_REQUEST_KINDS, STORE_FILE, FROM_NAME, INBOX_KEY, WAIT_MAX_MS, PROPOSAL_STATES, REQUEST_KINDS, AGENT_KINDS, EXPIRE_MS, WORDS };
