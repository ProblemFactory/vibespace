'use strict';
/**
 * BROWSER PROFILE ROUTES (docs/design-agent-browser-v2.zh.md §3.3–§3.5, §5.1;
 * phase P1). Thin: validation lives in src/browser-profiles.js (PURE), the
 * lifecycle in src/server/browser-keeper.js (ORCH); a route decides nothing.
 *
 *   UI (cookie-authed)
 *   GET    /api/browser/profiles              registry + leases + browsers + cap + floor + providers (P4: the rows)
 *   GET    /api/browser/providers[?host=]     P4 (§7.1): every provider row with its capability cells, the local verdict
 *                                             and the verdict FOR `host` (a disabled control names its reason), the
 *                                             §7.2.1 egress record, the forwards
 *   POST   /api/browser/profiles              { label, provider?, proxy?, notes?, record?, host?, cdpPort? }
 *                                             P4: `host` = the PAIRED machine the browser runs on (chromium via the
 *                                             browser-serve op, cdp via tcpForward); `cdpPort` = a cdp profile's port
 *   GET    /api/browser/profiles/:id
 *   DELETE /api/browser/profiles/:id[?unpin=1] refused while leased or running; the dir is kept; lane S2: a PINNED profile is
 *                                             refused `pinned` {count, names} unless `unpin` — then every pin is cleared first
 *   POST   /api/browser/profiles/:id/stop     stop its browser (leases stay; it restarts on the next attach)
 *   POST   /api/agent/browser/restart         an agent's restart of ITS profile's browser — only while judged hung (browser_unresponsive)
 *   POST   /api/browser/profiles/:id/browse   BROWSE YOURSELF (B-6ae8): the USER as one more holder — the browser started /
 *                                             joined through the same start() an agent's command runs, HIS OWN pinned tab
 *                                             opened; nothing of any agent is paused → {how, key, syncId, fresh}; the refusals
 *                                             of src/browser-human.js by name (no `host`: local profiles only in v1)
 *   POST   /api/browser/browse/:key/navigate  { url | verb:back|forward|reload | tab }   his address row / Tabs pane — the
 *                                             daemon's own verbs under HIS session only; web addresses only (not_web)
 *   POST   /api/browser/browse/:key/close     Close — his tab closes, the browser stays for the agents (idles out by the rule)
 *   POST   /api/browser/browse/:key/quit      Quit the whole browser — a stop for everyone (the client's confirm names them)
 *   (none of the four has an /api/agent/… twin — an agent never starts, ends, navigates or views the user's own browsing)
 *   POST   /api/browser/attach                { sessionId, profile }   a live session's conversation → profile
 *   POST   /api/browser/detach                { sessionId, profile? }
 *   GET    /api/browser/session/:sessionId    that session's leases / pin / origin / attachment set (§3.7) + MULTIVIEW: its
 *                                             helpers' browsers (`children[].browser`), their inputs, `cap` {own, cap, origin,
 *                                             explicit, machine:{used, cap}} and the helpers' witnessed `helperNames`
 *   POST   /api/browser/cap                   { sessionId, cap: 1..6 | null }   MULTIVIEW D4: the conversation's own browser cap
 *   POST   /api/browser/session/:sessionId/stop   { ref }   MULTIVIEW: stop ONE of this session's own browsers (a shared
 *                                             profile is refused `shared`); the ref is resolved inside the session's list
 *   POST   /api/browser/pin                   { sessionId, profile|null }   the conversation's pin (§3.2.5) — a USER act:
 *                                             queues the zero-billed `browser-pin` notice (§3.8 layer ②), persists to session meta
 *   POST   /api/browser/adopt                 { sessionId, label }  "new persistent profile from this session's browser":
 *                                             rung C = the scratch dir is MOVED and registered (login kept); rung D = an empty
 *                                             profile is created and the answer SAYS the login was not saved (§3.2.5)
 *   POST   /api/browser/handback              { sessionId, profile? }   P3 (§4.3): hand a taken-over browser back to the agent
 *                                             from OUTSIDE the live view (the card / Session Properties) — an EXPLICIT handback,
 *                                             announced through the gated ladder; 409 not_taken when nobody drives it;
 *                                             r6 A-F9: optional `expectWakes` (the count shown) — 409 wake_count_changed {wakes}
 *   GET    /api/browser/takeovers             lane browser-takeover-queue: every OPEN takeover request the owner may see (PURE
 *                                             src/browser-takeover-request.js queueOf — the live view's rule) → {requests}; agent 403
 *   POST   /api/browser/takeovers/:id/done    the person's Done / Hand back on a request: a TAKEN one is handed back (the explicit
 *                                             handback — its delivery names the request), a waiting one resolved `done` (the agent is
 *                                             told once) → {ok, how: handback|done, request}; 404 not_found · 409 closed; agent 403
 *   POST   /api/browser/confirm               { sessionId, profile?, id, decision: confirm|deny, shown }   P3: answer a pending
 *                                             --confirm-actions confirmation through upstream's own verb; 404 no_confirmation
 *                                             (r6 A-F8: also when the id is not pending for THIS browser — nothing sent); a
 *                                             Confirm carries `shown` = confirmationDigest of its card: 400 shown_required,
 *                                             409 confirmation_changed {digest}
 *   GET    /api/browser/switcher?profile=<id|label>   P4 second half (§7.4): the switcher's view — every backend row enabled
 *                                             or disabled WITH ITS REASON, the SOURCE chip (masked), seats in three states,
 *                                             the fingerprint sentence, the versions the ladder read, blocked claims, site hints
 *   POST   /api/browser/switch                { profile, provider, sessionId?, confirmDowngrade?, makeDefault? }   the USER's
 *                                             switch: stop → same dir + carried seed → re-open one tab per lease → re-pin;
 *                                             typed refusals (backend_unavailable / backend_no_key + action / backend_seat_*
 *                                             / downgrade_* / switch_export_only / browser_restarting); a browser somebody is
 *                                             DRIVING answers mode:'proposal' (filed to the inbox when a session is named)
 *   DELETE /api/browser/blocked/:id           dismiss an agent's blocked claim
 *   GET    /api/browser/proposals/:id         lane browser-propose: a tier-2 claim's PROPOSAL as its card draws it
 *                                             (SW.proposalCardBlock) — the user's; an agent's bearer 403 agent_forbidden
 *   POST   /api/browser/proposals/:id/approve { shown }   THE USER's Approve: runs EXACTLY the frozen proposal (a site
 *                                             reset; a backend-switch proposal is `unavailable` in this version — lane
 *                                             engine-spi-egress L3 — so 409 proposal_unavailable); `shown` = the
 *                                             digest of the card pressed — another ⇒ 409 proposal_changed, none ⇒ 400
 *                                             shown_required; 409 proposal_state / proposal_unavailable; agent bearer 403
 *   POST   /api/browser/proposals/:id/reject  the user's Reject (the agent hears it once, at its next navigation to the host)
 *   GET/POST /api/browser/site-hints          per-site memory (a claim: {site|url, backend|tier, why} by 'user' — `site`, because `host` is the MACHINE parameter)
 *   DELETE /api/browser/site-hints/:host
 *
 *   AGENT (vsst_ token — the CLI, exempt from cookie auth under /api/agent/)
 *   GET    /api/agent/browser/profiles
 *   POST   /api/agent/browser/use             { profile, alias? }  → lease + env pairs + pinTab (+ cdpUrl for the wrapper)
 *   POST   /api/agent/browser/new             { label, … } → creates, owned by THIS conversation
 *   POST   /api/agent/browser/detach          { profile? }   a profile id, label or HANDLE
 *   GET    /api/agent/browser/status          leases + pin + the attachment SET (aliases, default, children)
 *   POST   /api/agent/browser/pin             { profile|null }
 *   POST   /api/agent/browser/resolve         { handle?, argv?, wrapper? }  WHICH browser a CLI page verb acts on (§3.7) —
 *                                             every page verb of `vibespace-browser` makes this ONE call (takeover C2);
 *                                             no attachment on a local isolated rung ⇒ `keeper.ensureEphemeral` and
 *                                             `kind:'ephemeral'` with the session's OWN spawn pairs + the record view
 *                                             (takeover C3: started / adopted / counted — `browser_cap` names the
 *                                             holders); a child handle gets its own record the same way; the shared
 *                                             rung and a remote session stay `kind:'none'` (unmanaged, D7/D8);
 *                                             `kind:'none'` carries `shared` (the rung), and `close --all` there is
 *                                             refused `shared_browser` (D7):
 *                                             layer ①'s one-time `profile_changed` first, then `profile_required` /
 *                                             `not_attached` / `ambiguous` / `profile_path_refused`, else the env (+ cdpUrl
 *                                             for the wrapper); the "sub-agent" ASIDE rides only when this session has a
 *                                             sidechain open right now (`_subNormalizers`) — never the reason
 *   POST   /api/agent/browser/new-child       → a child handle `bk-<parent>.<n>` + its own env (D23)
 *   POST   /api/agent/browser/audit           { profile, verb, ok }  one §3.7 audit line (the verb only, never content);
 *                                             + `viewport` {argv, ran, handle}: an agent's own `set viewport|device` answers the
 *                                             page's size read after it (lane browser-viewport-answer — one line + one trace row)
 *   GET    /api/agent/browser/backend[?profile=]   P4 (§7.4): which backend I am on, what else exists, what each can do
 *   POST   /api/agent/browser/backend         { provider, profile?, confirmDowngrade? }   PROPOSE a switch: direct only when
 *                                             this conversation is the only lease-holder and nobody drives; else a "For you"
 *                                             item to the owner (mode:'proposal') — a switch stops everybody's browser
 *   POST   /api/agent/browser/blocked         { url, why?, evidence?, tier?, profile?, remember? }   a CLAIM, not a
 *                                             detection: recorded with who made it; the UI's one-click button is the user's act
 *   POST   /api/agent/browser/site-hint       { site|url, tier|backend, why }   per-site memory, by 'agent'
 *   POST   /api/agent/browser/takeover-request       { text, handle?, withdraw?, status? }   lane browser-takeover-queue: ASK A PERSON to take
 *                                             over this browser — ONE request per lease (a second ask re-asserts it), listed at
 *                                             the top of the Agent browser window + ONE urgent For-you item → {ok, request, line};
 *                                             `withdraw` ends it, `status` reads it; while it waits a page verb's /resolve answers
 *                                             `human_asked` (the CLI waits); refusals empty 400 · no_browser / no_request / job_ask 409
 *   GET    /api/agent/browser/takeover-request?id=&wait=ms   the CLI's wait: answers when the request closes (or the person
 *                                             replies) within `wait` (≤ POLL_MS), else its state → {ok, request, open, line?, replied?}
 *
 * Every agent-route MUTATION ends in `keeper.tell(browserKey)`: the answer
 * itself names the set, so the agent's own `use`/`detach`/`pin` never earns
 * it a `profile_changed` on its next command — only a change by SOMEBODY
 * ELSE (the user's UI pin/attach/detach) leaves the told fingerprint stale.
 *
 * EVERY route takes `host` (query or body) and REFUSES a non-local host by
 * name (v1 has no daemon op yet) — `hostId` is a parameter, never a silent
 * local fallback. EVERY failure answers `{ error, code }`: fetchJson never
 * throws, so a route that returned 200-with-nothing would be a silent failure
 * of a user action.
 */
const express = require('express');
const { sameToken } = require('../pairing-token.js'); // B-8dda
const { agentTokenOf, windowNames, goneOn } = require('../window-standing.js');   // the one reader of the token a window's agent hands · what carries the window's name
const router = express.Router();
// row B-f36a: a handler that waits and throws outside its own `try` answers as one that throws at once does (Express 4 hears no promise's refusal: the request would hang)
for (const m of ['get', 'post', 'put', 'patch', 'delete']) { const add = router[m]; router[m] = function (p, ...hs) { return add.call(this, p, ...hs.map((h) => function (req, res, next) { const r = h(req, res, next); if (r && typeof r.catch === 'function') r.catch(next); return r; })); }; }
// row B-0e4a (主开发 r4319, L2): THE MARK LEAVES THE HUB IN NO VIEW — EVERY JSON reply of this router (an agent's status, a verb's
// answer and its notes, the takeover requests, the trace, the replay, the kept tabs) passes the ONE door (browser-tabs markOut);
// this router is mounted app-wide, so the door wraps its own paths only (every route of it is under /api/browser or /api/agent/browser)
const BROWSER_PATH_RE = /^\/api\/(?:agent\/)?browser(?:\/|$)/;
const { markOut } = require('../browser-tabs.js');
const { pressOfReq } = require('./vault.js');   // row B-1bcc: whose act a press is on a paired machine (a carried credential is nobody's press)
router.use((req, res, next) => { if (BROWSER_PATH_RE.test(req.path) && !res.markOutDoor) { res.markOutDoor = true; const json = res.json.bind(res); res.json = (body) => json(markOut(body)); } next(); }); // the two routers are mounted in turn: the door wraps a reply once

let ctx = null;
const vaultFillTickets = new Map();
const VAULT_FILL_TICKET_TTL_MS = 30_000;
const VAULT_FILL_TICKET_MAX = 256;
// lane lg-store-writes (the moved2 cure 2): a reply waits this long for a registry write to LAND (under the CLI's 30 s call budget);
// not yet ⇒ said by its code — the step that cannot be undone follows by itself at the landing (src/lib/utils.js sayNotOnDisk)
const REPLY_LAND_MS = 20000;
const FINISHES = Object.freeze({ notOnDisk: true, code: 'finishes-on-landing' });
/** …and a page's press waits for a drive that answers only (row B-574d (c), src/store-writer.js pageWait); an agent's command keeps the whole bound */
const replyWait = (res) => ({ timeoutMs: REPLY_LAND_MS, ...require('../store-writer.js').pageWait(res) });
/** the registry as it is now, LANDED (bounded) — a create's answer waits for it (the deferred-save census: «created» never said for a queued record) */
const landedOf = (k, res) => (typeof k.whenLanded === 'function' ? k.whenLanded(replyWait(res)) : Promise.resolve({ landed: true }));
/** row B-10dd — AN ACT'S ANSWER GOES OUT ONCE THE REGISTRY AS IT IS NOW IS ON DISK, waited for beside the loop (the keeper's keptAnswer: landed,
 *  failed, or not there at the reply's bound: a write that failed is said at once), at the hub's stop too. Not on disk ⇒ the body with
 *  `finishes-on-landing` (the page and the CLI say it). `then(ok)` runs first: a card is shown over a record on disk. */
function answerKept(k, res, body, then = null) {
  const send = (ok) => { try { if (then) then(ok); } catch { /* said by the step itself */ } try { require('../store-writer.js').identityAtExit(res); res.json(ok ? body : { ...body, ...FINISHES }); } catch { /* the answer could not go out */ } };
  if (typeof k.keptAnswer === 'function') k.keptAnswer(send, replyWait(res)); else send(true);
}
function setup(deps) {
  ctx = deps;
  vaultFillTickets.clear();
}
function mintVaultFillTicket(f, { handle = '', target = '', spec = '', generate = false, user = null } = {}) {
  const now = Date.now();
  for (const [k, v] of vaultFillTickets) {
    if (!v || now >= v.expiresAt) vaultFillTickets.delete(k);
  }
  while (vaultFillTickets.size >= VAULT_FILL_TICKET_MAX) {
    vaultFillTickets.delete(vaultFillTickets.keys().next().value);
  }
  const id = 'vft_' + require('crypto').randomBytes(24).toString('base64url');
  vaultFillTickets.set(id, {
    sessionId: f && f.sessionId ? String(f.sessionId) : null,
    browserKey: f && f.browserKey ? String(f.browserKey) : null,
    handle: String(handle || '').trim(),
    target: String(target || ''),
    spec: String(spec || ''),
    generate: Boolean(generate),
    user: user ? String(user) : null,
    expiresAt: now + VAULT_FILL_TICKET_TTL_MS,
  });
  return id;
}
function consumeVaultFillTicket(req, f) {
  const raw = req && req.body ? req.body.fillTicket : null;
  if (typeof raw !== 'string' || !/^vft_[A-Za-z0-9_-]{24,64}$/.test(raw)) return false;
  const rec = vaultFillTickets.get(raw);
  vaultFillTickets.delete(raw);
  if (!rec || Date.now() >= rec.expiresAt) return false;
  if (rec.sessionId !== (f && f.sessionId ? String(f.sessionId) : null)) return false;
  if (rec.browserKey !== (f && f.browserKey ? String(f.browserKey) : null)) return false;
  if (rec.handle !== String(req.body?.handle || '').trim()) return false;
  const V = require('../browser-verbs.js');
  const argv = Array.isArray(req.body?.argv) ? req.body.argv.map(String) : [];
  const cls = V.classify(argv, { ours: true });
  if (!cls || cls.kind === 'refused' || cls.verb !== 'fill' || typeof V.hasVaultFillFlag !== 'function' || !V.hasVaultFillFlag(cls.argv)) return false;
  const parsed = typeof V.parseFillVaultArgs === 'function' ? V.parseFillVaultArgs(cls.argv) : null;
  if (!parsed || !parsed.ok) return false;
  return parsed.target === rec.target
    && parsed.spec === rec.spec
    && Boolean(parsed.generate) === rec.generate
    && (parsed.user ? String(parsed.user) : null) === rec.user;
}
// lane e2a (design-agent-browser-v2 §E2): the window-targets engine — the desktop-app rung's ONE owner of window leases,
// the opener grant and the launch (src/server/window-live-wiring.js hands it once both exist)
let windowEngine = null;
function setWindowEngine(e) { windowEngine = e || null; }
/** lane e2a: a status for the desktop-app door's refusals (the PURE verdict's codes + the launch's). */
const DESKTOP_APP_STATUS = Object.freeze({ window_leases_unread: 503, window_reach_unread: 503 /* B-f276 slice window-targets: a held window store, by name */, desktop_app_cap: 409, bad_mode: 400, desktop_app_lacks: 400, not_yet: 400, backend_conflict: 400, desktop_app_only: 400, provider_unknown: 400, provider_local_only: 400, 'bad-url': 400, 'bad-request': 400, not_live: 409, cap: 409, 'browser-absent': 409, 'no-backend': 409, 'backend-not-wired': 409, no_window_engine: 503 });

const LOCAL = new Set(['', 'local']);
function hostOf(req) { const h = (req.method === 'GET' ? req.query.host : req.body?.host); return h == null ? '' : String(h); }
function refuseHost(req, res) {
  const h = hostOf(req);
  if (LOCAL.has(h)) return false;
  res.status(400).json({ error: `browser profiles are local-only in this release — host ${JSON.stringify(h)} refused`, code: 'unsupported-host' });
  return true;
}
const STATUS = { // lane browser-profile-clone: the copy's refusals by name
  // B-8b87 cure: a profile proxy's refusals by name (a person's page words them by code — never a 500 for a refusal)
  store_unread: 503,   // the B-f276 remainder: the profile registry is held (unread)
  store_in_use: 503,   // row B-456e U1: this data folder is in use by another VibeSpace process (the registry held, by name)
  browser_held: 409,   // row B-456e U1: a browser set aside (not this VibeSpace's, or not proven) — the person decides on its row
  engine_plugin_restarting: 503,   // row B-e523: an engine whose plugin is being updated or starts again: some seconds
  plugin_registry_unread: 503,   // B-f276 (r3305): the plugin registry is held — an engine profile's start, create or Change build refused by its name
  passkeys_unread: 503,   // r3261: the passkey store is held (unread) — a profile's removal waits for it
  takeovers_unread: 503,   // r3261: the takeover requests are held (unread) — the queue, an ask, a Done and a page verb wait for them
  kept_unread: 503,   // r3585 (lane card-door-in-chat): the list of kept browsers is held (unread, or being found again from its folders)
  kept_note_unwritten: 503, kept_note_timeout: 503, kept_note_unreadable: 503,   // r3786: a start that could not be kept AND could not start without its folder (rung C) — refused by name, nothing started
  kept_folder_taken: 409,   // 主开发 r18749: a browser whose kept folder is a profile's, and which cannot run without one here
  kept_reconcile_unfinished: 503, kept_records_unfinished: 503,   // r4099: the same for a browser handed past the kept reconcile's bound (r15944: or the conversations' records') — not kept — on rung C
  // row B-1c15: a profile that goes out by a paired computer, each refusal by name
  excepted: 403, exit_not_allowed: 403, exit_taken: 403, exit_forbidden: 403, exit_unread: 503, exit_and_proxy: 400, exit_unusable: 400, exit_off_machine: 400, exit_cloud_browser: 400, exit_external_browser: 409, exit_by_computer: 409, exit_unpaired: 409, exit_asleep: 409, exit_old_agent: 409, exit_unsure: 409, exit_not_open: 409, exit_failed: 502, op_not_allowed: 403, 'hosts-unread': 503,
  proxy_cloud_browser: 400, proxy_off_machine: 400, bad_proxy_credential: 400, bad_proxy_inline_credential: 400, proxy_unusable: 409, proxy_password_in_profile: 409, proxy_scheme_unsupported: 409, proxy_external_browser: 409, egress_proxy_missing: 409, proxy_credential_unreadable: 423,
  'bad-size': 400, size_out_of_bounds: 400, not_your_window: 403, // lane launch-picture-size: a fixed picture size refused by name
  source_not_found: 404, source_same_machine_only: 409, source_leased: 409, source_still_running: 409, source_no_folder: 409, clone_too_big: 413, clone_failed: 500, clone_unsupported_platform: 400, clone_agent_too_old: 400,
  'not-found': 404, no_lease: 404, 'bad-request': 400, label_required: 400, label_taken: 409, provider_unknown: 400, provider_unavailable: 400, 'unsupported-host': 400, sharing_refused: 400, fence_refused: 409, bad_proxy: 400, ambiguous: 409, not_owner: 403, leased: 409, running: 409, cap: 409, launch_failed: 502, dir_unwritable: 500, unavailable: 503,
  // lane chrome-builds-download (design 004): the download's refusals by name
  build_platform_unsupported: 400, disk: 507, build_present: 409, build_version_invalid: 400, build_version_unknown: 404, build_list_invalid: 502, build_list_unreachable: 502, build_url_offhost: 502, build_fetch_failed: 502, build_check_failed: 502, build_zip_shape: 502, build_unpack_failed: 500, build_verify_failed: 502, build_in_use: 409, build_not_downloaded: 409, build_removing: 409, build_being_removed: 409, unzip_unavailable: 503, build_stalled: 504,
  // P4 (§7.1–§7.3): the provider rows' typed refusals, the paired-machine rungs, the cdp provider
  provider_needs_local_key: 400, provider_local_only: 400, provider_lacks_capability: 400, cdp_port_required: 400,
  // P10 (§7.6 tier 3, D27 (b)): the consent gate on the local-window row, and "tier 3 is not a profile"
  provider_needs_consent: 403, tier3_is_a_window_target: 409, cdp_unreachable: 502, host_needs_daemon: 409, host_unavailable: 503, op_failed: 502, no_cdp: 502, stop_failed: 502,
  // row B-456e U2: whose a paired machine's profile is — the machine's refusals by name, a copy's own, and the press
  another_hub: 409, owner_unknown: 409, owner_unreadable: 409, owner_changed: 409, owner_unwritable: 502, owner_unsupported: 409, copy_unproven: 409, delete_changed: 409, hub_unnamed: 409, not_paired: 409, profile_busy: 409, folder_locked: 409, browser_unread: 503,
  // P6 (§6.2 / §6.5): a mediated profile with no proxy in this process / a browser that answered no CDP url
  // owner ruling A: a pin is an attachment default now — P6's `pin_refused` is gone (lane browser-windows: and `browser_busy`
  // with the retired drive claim — each conversation works in a window of its own)
  mediation_unavailable: 503, mediation_no_cdp: 502, pinned: 409,
  scope_unavailable: 503,   // lane chrome-157 (the .401 read, L2b): the scope road's own url could not be made — refused by name, never the raw endpoint
  // identity verify r2 (2026-09-28): a conversation on another machine never uses / pins / is listed on a profile
  remote_session: 409,
  // lane jobs-browser (B-dbc1): a Background Work job browses as its owner conversation — its refusals by name
  job_token: 403, job_not_running: 409, job_no_owner: 409, job_no_profile: 409,
  // BROWSE YOURSELF verify r3: a returning conversation whose new tab could not be bound while its old tab is the user's now
  tab_unbound: 503,
  // §3.7 / §3.8 — the handle refusals are typed so the CLI prints the code and the agent can read why
  adopt_pending: 409, /* lane lg-store-writes, the moved2 cure 3: an adopted profile whose folder move rides its record's landing */ profile_required: 409, profile_changed: 409, not_attached: 404, helper_ended: 410 /* 主开发 r14986 C5: a continued sub-agent's handle whose helper ended — gone, mint a new child */, profile_path_refused: 400, bad_alias: 400, alias_taken: 409, adopt_failed: 409,
  // P3 (§4.3): the user drives ⇒ the agent's command is refused typed; the control verbs' own refusals
  browser_paused: 409, held: 409, not_taken: 409, no_confirmation: 404, 'no-browser': 409, refused: 409,
  // lane browser-takeover-queue: a request for a person — its refusals by name (human_asked = a page verb while it waits)
  human_asked: 409, no_browser: 409, no_request: 409, closed: 409, empty: 400, job_ask: 409,   /* row B-ae8c r13035 (主开发 r13215): the «too_many» 409 row went — the table held the key twice and the language keeps the last, so the 400 (below) already won, at the release too. This road DOES answer too_many: the keeper's takeover queue full at its bound (src/server/browser-keeper.js), sent by failVerdict with that 400 and the keeper's own sentence; nothing a caller receives changed */ bad_how: 400, not_found: 404,
  // r6 A-F8 / A-F9: a Confirm must name the card it was pressed on; a card that is not what runs; a Hand back whose count moved
  shown_required: 400, confirmation_changed: 409, wake_count_changed: 409,
  // the owner's ruling (2026-09-27): a command the takeover caught in flight (the audit's answer names it; never a route refusal of its own)
  browser_interrupted: 409,
  // P4 second half (§7.4 / §7.5): the switch's typed refusals — three named backend refusals (D33), the ladder, seats, the gap
  backend_unavailable: 400, backend_no_key: 409, backend_seat_taken: 409, backend_seat_ceiling: 409, downgrade_refused: 409, downgrade_unknown: 409,
  switch_refused: 400, switch_export_only: 400, switch_noop: 409, browser_restarting: 409, hint_tier_with_backend: 400, host_underivable: 400, no_profile: 409,
  // the install slot's typed refusals (the browser CLI's install, a Chrome build's download, an engine's kernel)
  install_local_only: 400, already_installed: 409, install_running: 409, kernel_credential_unusable: 409 /* lane kernel-asset-credential */, engine_kernel_landing: 409 /* B-4d35: the kernel is being replaced or put back — try again */, install_unavailable: 503,
  // takeover C3 (design-browser-takeover §5): the managed ephemeral browser — the shared ceiling (D2), a record that is
  // never attached / edited by id, pairs that name no browser of this conversation, the real CLI missing on this machine
  browser_cap: 409, not_attachable: 409, not_editable: 409, not_managed: 409, binary_absent: 503,
  // BROWSE YOURSELF (B-6ae8): the user's own browsing — a paired machine's profile (v1), a provider that only connects, his
  // holder gone, a view of a stopped browser, the address row's refusals
  remote_profile: 400, not_ours: 409, not_browsing: 409, browser_stopped: 409, not_web: 400, nav_failed: 502,
  // verify r1 (H6): his Tabs pane names a conversation's tab (only his own tab + what it opened are his) / his tabs unreadable
  not_your_tab: 403, tabs_unreadable: 503,
  // verify r1 (H1): an agent's own bearer on the user's browsing (the house rule for a human-only act — an auth-off instance answers every cookie route)
  agent_forbidden: 403,
  // lane H verify r2 M1: a profile directory another browser holds (a lock the keeper cannot prove its own orphan's)
  // r4/r5: a profile's browser closed and not started again (a failed / unidentified relaunch), or its heal budget spent
  profile_locked: 409, browser_closed: 409, browser_unstable: 409,
  driver_not_ours: 409,   // row B-5a6d: a driver not proven VibeSpace's own answers in this profile's session: left as it is (holderPid: the process; `why`: elsewhere = another VibeSpace folder's | unproven; `opened`: the start had sent its browser to an empty page before that was found)
  // lane browser-unresponsive: a browser judged hung (its DevTools endpoint did not answer for a minute while it lives), and an
  // agent's restart of a browser that is answering (only a hung one is the agent's to restart)
  browser_unresponsive: 503, browser_answering: 409, restart_failed: 409,   // (row B-a756: a driver with no browser that could not be ended)
  // lane remote-profile-start: a paired machine with no browser to run (no agent-browser / no Chrome — `step` names the one
  // command), an agent too old to remove a profile's folder
  browser_cli_missing: 409, browser_missing: 409, remove_unsupported: 409,
  // MULTIVIEW (design-browser-multiview §2 / D4): a Stop of a browser that has not started (a view's refusal is lane H's browser_stopped); a shared profile is not one of yours to stop
  browser_released: 409, shared: 409,
  // B-f7ab: a live session that could not get its browser key on first use (the reason in `why`), or is not running any more
  // "Who can use it" is a LIST (2026-09-27): the whole-list rule, the write's refusals, the resolver of a picked session,
  // and a Task Group list that could not be read (never `not_owner`)
  'list-changed': 409, empty_list: 400, too_many: 400, unknown_task: 400, unknown_conversation: 400, no_browser_key: 409, 'session-gone': 410, groups_unreadable: 409, groups_unread_bound: 409 /* row B-a64a: a held lease's Task Groups unread past the bound */,
  except_unnamed: 409,   // lane held-except-doors: a Save that leaves a «除了» out without naming it (the ONE writer's refusal)
  // lane browser-stuck (2026-09-28): a page dialog holds the page; nothing open to answer; no watch on that browser; the browser did not take the answer
  dialog_open: 409, no_dialog: 409, not_watched: 409, answer_failed: 502,
  // lane browser-surfaces: a kernel's surface answered (src/browser-surfaces.js SURFACE_CODES — the kernel's six error codes mapped
  // by name onto these): no such answer, the page moved under it, values the fields refuse, the owner's answer, a file outside the
  // browser's downloads directory, a card that changed after it was shown
  bad_answer: 400, surface_stale: 409, bad_values: 400, surface_owner_only: 403, surface_path_refused: 403, surface_changed: 409,
  // lane browser-login: a saved web login filled by the custom kernel (src/browser-login.js REFUSALS): no form on your tab, a
  // form that is not the site's own (or not https), several logins (--user), the owner's grant, the vault locked, the site's
  // password rules a strong password cannot meet, no such login, an account already kept, a bad origin / user name, the kernel's
  // refusal; the owner's save card answered on a changed / gone card
  login_fill_withdrawn: 409, login_retired: 409, login_no_form: 409, login_in_frame: 409, login_frame_unreadable: 409, login_frame_nested: 409, login_frame_generate: 409, login_frame_person_submits: 409, login_form_changed: 409, login_fill_unconfirmed: 409, login_phishing: 403, login_ambiguous: 409, login_not_granted: 403, owner_unread: 503, owner_not_shown: 409, vault_locked: 423, password_rules_unsupported: 422, login_no_entry: 404, login_exists: 409,
  login_bad_origin: 400, login_bad_user: 400, login_bad_field: 400, login_ref_unconfirmed: 409, bad_request: 400, login_fill_live: 409, login_fence_unavailable: 409, login_fence_not_on_disk: 503, login_channel_unmediated: 409, login_check_failed: 409, login_not_pending: 409, login_pending_exists: 409, login_no_previous: 409, login_no_otp: 409, code_paced: 429, target_not_found: 409, login_failed: 502, not_written: 503, card_changed: 409, card_gone: 410,
  // lane browser-admin 2a: which Chrome build a profile runs (src/browser-builds.js BUILD_CODES) + Change build…'s own
  browser_choice_invalid: 400, browser_choice_user_only: 403, browser_choice_provider: 400, builds_unsupported: 409, builds_unreadable: 503,
  browser_build_missing: 409, browser_build_not_executable: 409, browser_path_missing: 409, browser_path_not_executable: 409, build_noop: 409, own_engine_older: 409, own_engine_running: 409, own_engine_moved: 409, own_engine_asked: 409, own_engine_failed: 409, browser_engine_older: 409, default_engine_moved: 409 /* row B-e523 */, browsing_yourself: 409,
  browser_driven: 409, // verify r1 (F1): the user drives that browser by hand right now — never restarted under his hands
  // lane engine-plugin: a browser ENGINE plugin's refusals (src/browser-engines.js ENGINE_CODES, merged into BUILD_CODES)
  browser_engine_missing: 409, browser_engine_kernel_missing: 409, browser_engine_not_executable: 409, browser_engine_protocol: 409, browser_engine_unanswered: 409, browser_engine_env: 409, engine_source_user: 409,
  browser_engine_environment_unread: 409, browser_engine_location_unsupported: 409, browser_engine_environment_refused: 409, browser_engine_environment_mismatch: 409, browser_place_not_held: 409, browser_place_unsupported: 409, // B-9584 U2a: a profile's own environment (U2c: a stock profile's place that could not be held on its browser)
  // lane browser-propose (2026-09-30): a proposal's Approve / Reject — not in a state to decide, a card that is not the proposal as it stands, nothing to approve here
  proposal_state: 409, proposal_changed: 409, proposal_unavailable: 409,
  // lane site-reset: a tab that is not this conversation's; a stop the tab did not answer; the site-reset refusals
  close_failed: 502,   /* r13035: not_your_tab (403) and stop_failed (502) are rows above, one value each */ no_loop: 409, tab_answers: 409, close_pending: 409 /* lane browser-shared-profile-freeze */, no_picture: 409, host_not_current: 409, 'bad-host': 400, shared_profile: 409, clear_failed: 502,
  // lane browser-resume (§3.9): a Forget of nothing kept / of a browser that runs / that could not remove its directory
  not_kept: 404, kept_live: 409, kept_held: 409, kept_released: 409, forget_failed: 500,
  kept_unconfirmed: 503, // B-7a30 r2: an act's fresh check of its kept folder got no answer within its bound (nothing was done), or a forget's rename did not (row B-f36a: not known yet)
  browser_cli_unconfirmed: 503, // B-7a30 unit 1': the door's fresh judgment of the browser's CLI got no answer within its bound (failVerdict)
  // lane browser-resume B (ruling 2): a Resume's refusals (a helper's browser is never kept; its directory became a named
  // profile; the conversation is not running) and the hand-back's (a browser this conversation does not hold; the stash)
  child_not_kept: 409, resume_adopted: 409, folder_leaving: 409, no_live_session: 409, not_yours: 403, stash_refused: 503, no_conversation_id: 409,
  // verify r2: a hand-back with nothing new while the previous one still waits for the agent's next turn (one carrier, once)
  already_handed_back: 409,
  // lane browser-resume C (§3.9, ruling 3): tabs — nothing ran (the verdict precedes every exec); the act itself failed
  no_such_tab: 404, take_over_first: 409, last_tab: 409, mediated_tabs: 409, tab_failed: 502, window_busy: 409 }; // verify r2 T1: window_busy — the holder's window lives but took no tab right now (retry)
/** B-a470 cure (主开发 09:07Z): what an AGENT's caller is answered carries no absolute path of the hub — the plugin's own error
 *  keeps its code and words, never `resource` (what Node denied it: a path on this machine), in the field or in the sentence. */
const AGENT_PATH_WORDS = 'a path on the hub';
function agentFailed(f) { const { resource, ...rest } = f || {}; return rest; }
function agentSafeText(s, f) { const r = f && typeof f.resource === 'string' && f.resource ? f.resource : null; return r ? String(s).split(r).join(AGENT_PATH_WORDS) : String(s); }
function fail(res, e) {
  const code = e?.code || null;
  const agentRoad = /^\/api\/agent\//.test(String((res.req && res.req.path) || ''));   // B-a470 cure: the agent's route (the step's own test)
  // B-f7ab verify r2 (LOW): a key minted by THIS call rides a refused answer too (`res.locals.minted`, set by needKey) — the
  // agent's first command may be refused (not_owner, launch_failed…) and it still needs to know nothing needs restarting
  // lane remote-profile-start: a machine's refusal keeps the user's one command (`step`) — never on an agent's route
  res.status(STATUS[code] || 500).json({ error: agentRoad ? agentSafeText(String(e?.message || e), e?.failed) : String(e?.message || e), code, ...(typeof e?.word === 'string' && e.word ? { word: e.word } : {}), ...(e?.holders ? { holders: e.holders } : {}), ...(e?.why ? { why: e.why } : {}), ...(!agentRoad && e ? require('../browser-profiles.js').refusalSays(e) : {}), ...(e?.remedy ? { remedy: e.remedy } : {}), ...(e?.step && !/^\/api\/agent\//.test(String((res.req && res.req.path) || '')) ? { step: e.step } : {}), ...(res.locals && res.locals.minted ? { minted: res.locals.minted } : {}),
    // P4 (§7.4): a refusal carries its ACTIONABLE way out (`action.openIntegration`), the ways out of a refused downgrade, and whether one human confirmation would do
    // MULTIVIEW D4: WHICH cap refused (this conversation's own, or the machine's) + the counts — never another session's name
    ...(e?.scope ? { scope: e.scope } : {}), ...(Number.isFinite(e?.others) ? { others: e.others } : {}), ...(Number.isFinite(e?.capOwn) ? { own: e.capOwn, cap: e.capOf } : {}),
    ...(e?.action ? { action: e.action } : {}), ...(Array.isArray(e?.waysOut) && e.waysOut.length ? { waysOut: e.waysOut } : {}), ...(e?.needsConfirm ? { needsConfirm: true } : {}), ...(e?.provider ? { provider: e.provider } : {}), ...(e?.integrationId ? { integrationId: e.integrationId } : {}),
    // lane H verify r2: a thrown `browser_paused` (an agent's detach while the user drives) carries when, like a resolve's; `profile_locked` names the holder pid
    ...(Number.isInteger(e?.takenAt) && e.takenAt > 0 ? { takenAt: e.takenAt, lastUserInputAt: e.lastUserInputAt || 0 } : {}), ...(Number.isInteger(e?.holderPid) ? { holderPid: e.holderPid } : {}), ...(e?.opened === true ? { opened: true } : {}),
    ...(!agentRoad && typeof e?.host === 'string' && e.host ? { host: e.host, ...(typeof e.hubState === 'string' ? { hubState: e.hubState } : {}) } : {}),   // 主开发 r15909 (b): the paired machine that refused, and which state of this VibeSpace kept it from naming itself — the page's words by the code
    ...(!agentRoad && e?.closed === true ? { closed: true } : {}),   // row B-456e U2: a press closed the browser that ran there, and then failed
    ...(!agentRoad && e?.owner && typeof e.owner === 'object' && e.owner.shown ? { owner: e.owner } : {}),   // row B-456e U2: the facts of now, for the press asked again (the owner's cookie door)
    ...(e?.endable === true ? { endable: true } : {}), ...(e?.mine === true ? { mine: true } : {}),   // row B-456e U1's follow: whether the row offers the End, and whose
    // the rebuilt switch dialog: a switch whose target did not START carries its rollback facts (whatever the code) —
    // the dialog words the answer by them first: `restored` (the profile is back as it was), `from`, `to`
    ...(typeof e?.restored === 'boolean' ? { restored: e.restored, from: e.from || null, to: e.to || null } : {}),
    ...(e?.stays === true ? { stays: true, wrote: e.wrote } : e?.none === true ? { none: true, wrote: e.wrote } : {}),   // row B-e523: the one before is too old for the folder: the new build stays chosen, or neither can open it
    // lane browser-profile-clone: a refused copy names its source, the size it measured and the fs code a failed copy hit
    ...(typeof e?.source === 'string' ? { source: e.source } : {}), ...(Number.isFinite(e?.bytes) ? { bytes: e.bytes } : {}), ...(e?.fsCode ? { fsCode: e.fsCode } : {}),
    // B-9584 (round wyx4vuerd 2): a mismatched engine echo names WHICH of the three settings differ — the page's sentence names them
    ...(e?.code === 'browser_engine_environment_mismatch' && Array.isArray(e?.settings) ? { settings: e.settings.filter((k) => ['timezone', 'language', 'location'].includes(k)) } : {}),
    // B-7aef (主开发 r2863): a password still in a profile's proxy address names THAT profile (an id, never the word) — its press on the
    // person's page is the profile's own move; an agent's route never carries it (the press is the owner's page only: r2686 law 1)
    ...(!agentRoad && e?.code === 'proxy_password_in_profile' && typeof e?.profileId === 'string' && ID_RE.test(e.profileId) ? { profileId: e.profileId } : {}),
    ...(!agentRoad && e?.code === 'exit_old_agent' && typeof e?.computer === 'string' ? { computer: e.computer } : {}),   // row B-1c15: whose agent is too old: the press beside the words updates that one
    ...(e?.failed && typeof e.failed === 'object' ? { failed: agentRoad ? agentFailed(e.failed) : e.failed } : {}), // B-a470: an engine plugin's OWN error (its code, message, what Node denied it) — every door quotes it; an agent's, without the hub's path
    ...rulingExtras(e), ...(res.locals && res.locals.recipe ? { recipe: res.locals.recipe } : {}) });
}
/** Owner ruling A: the extras a refusal on the sharing paths carries — a holder's NAME where a refusal names one + the
 *  bound to wait; a pin that did not open says `pinned` and which profile (lane browser-windows: `browser_busy`'s `by` went
 *  with the retired drive claim). */
function rulingExtras(v) {
  return { ...(v && v.holder !== undefined && v.holder !== null ? { holder: v.holder } : {}),
    ...(v && Number.isFinite(v.retryAfterMs) ? { retryAfterMs: v.retryAfterMs } : {}), ...(v && v.pinned ? { pinned: true, pinnedProfile: v.pinnedProfile || null } : {}) };
}
/** A typed `{ok:false, code, …}` verdict → the same wire shape a thrown refusal gets, with its extras kept. */
function failVerdict(res, v) { return res.status(STATUS[v.code] || 409).json({ error: String(v.error || v.code), code: v.code, handles: v.handles || [], ...(v.request && typeof v.request === 'object' ? { request: v.request } : {}), ...(v.default !== undefined ? { default: v.default } : {}), ...(v.was !== undefined ? { was: v.was } : {}), ...(v.now !== undefined ? { now: v.now } : {}), ...(v.takenAt !== undefined ? { takenAt: v.takenAt, lastUserInputAt: v.lastUserInputAt || 0 } : {}), ...(v.remedy ? { remedy: v.remedy } : {}), ...(Number.isInteger(v.holderPid) ? { holderPid: v.holderPid } : {}), ...(Number.isInteger(v.wakes) ? { wakes: v.wakes } : {}), ...(typeof v.digest === 'string' ? { digest: v.digest } : {}), ...(v.code === 'stash_refused' && typeof v.own === 'boolean' ? { own: v.own } : {}), ...rulingExtras(v), ...(res.locals && res.locals.viewport ? { viewport: res.locals.viewport } : {}), ...(res.locals && res.locals.minted ? { minted: res.locals.minted } : {}), ...(res.locals && res.locals.recipe ? { recipe: res.locals.recipe } : {}) }); } // B-f7ab verify r2: + the key this call minted (LOW)
/** P3 (§4.3): resolve the browser a takeover/handback/confirm names — a handle,
 *  a profile id, or (nothing) the set's default / only member / the ephemeral one. */
function inputTargetFor(k, f, ref) {
  const set = k.setFor(f.browserKey);
  const r = String(ref || '').trim();
  if (r) {
    const a = set.attachments.find((x) => x.alias === r || x.profileId === r) || null;
    if (!a) { const p = k.profileByRef(r); const b = p && !p.ambiguous ? set.attachments.find((x) => x.profileId === p.id) : null; if (!b) return { ok: false, code: 'not_attached', error: `this session is not attached to ${JSON.stringify(r)}` }; return { ok: true, profileId: b.profileId }; }
    return { ok: true, profileId: a.profileId };
  }
  const def = set.attachments.find((x) => x.isDefault) || (set.attachments.length === 1 ? set.attachments[0] : null);
  if (def) return { ok: true, profileId: def.profileId };
  if (set.attachments.length > 1) return { ok: false, code: 'profile_required', error: 'this session has several browsers — name the handle', handles: set.handles.map((h) => h.handle) };
  return { ok: true, profileId: null }; // the ephemeral browser
}
/** Is a sub-agent running in this session RIGHT NOW (§3.7's aside)? Only
 *  the server can tell — `_subNormalizers` is the per-sidechain map the stdout
 *  parser keeps while a claude Task tool is open; codex carries no signal. */
function sidechainOpen(s) { try { return !!(s && s._subNormalizers && s._subNormalizers.size > 0); } catch { return false; } }
/** A user-side change of the set: queue the free notice (layer ②) so the
 *  agent hears it on the user's next message. Optional wiring, never throws.
 *  A "change" whose two sides are the same words is no change and says
 *  nothing (lane J, 2026-09-25: re-choosing the ticked "Unpinned" row in the
 *  live view's title menu told the agent "ephemeral (no profile) → ephemeral
 *  (no profile) (by user)" — a notice the agent can only misread). */
function noteChange(f, { kind, was, now, handles }) {
  const B = require('../browser-profiles.js');
  if (String(was || '') === String(now || '')) return false;
  try { ctx.notice?.(f.sessionId, f.session, { ...B.profileChangeNotice({ was, now, by: 'user', handles }), kind }); } catch (e) { console.warn('[browser] notice not queued — ' + (e && e.message)); }
}
/** Lane H (2026-09-25): the conversation → browser-key BINDING (P0 r5's store, written at the meta choke
 *  point) is re-asked ONCE per live session when its managed ephemeral browser starts or is first used —
 *  the wiring re-runs that same choke point (`writeSessionMeta`'s rule: bindable id, the move/share
 *  belts), never a second writer with its own rule; a stopped conversation's trace is found through it. */
const bindingAsked = new WeakSet();
function ensureBindingOnce(f) {
  if (!f || !f.session || bindingAsked.has(f.session)) return;
  bindingAsked.add(f.session);
  try { ctx.ensureBinding?.(f.session); } catch (e) { console.warn('[browser] binding not re-asked — ' + (e && e.message)); }
}
const spellSet = (set) => (set && set.attachments.length ? set.attachments.map((a) => a.alias + (a.isDefault ? ' [default]' : '')).join(', ') : '');
/** §3.8 layer ③: the profile the agent LAST ACTUALLY USED — stamped on every
 *  successful CLI resolve / `use` ('' = the ephemeral browser), persisted to
 *  the session's meta and re-published so the status-bar chip can compare it
 *  with the PIN. Optional wiring, never throws. */
function stampActive(f, profileId) {
  const v = profileId == null ? '' : String(profileId);
  if (!f.session) return;
  if (f.session._browserProfileActive === v) return;
  f.session._browserProfileActive = v;
  try { ctx.persistActive?.(f.session, v); } catch (e) { console.warn('[browser] last-used profile not persisted — ' + (e && e.message)); }
  try { ctx.onLiveFactsChanged?.(f.sessionId, f.session); } catch { /* optional */ }
}
const ID_RE = /^bp-[0-9a-f]{8}$/;
/** Is a paired machine KNOWN — ONE answer for the page's and the agent's providers routes (主开发 01:20Z (3)): while the machines
 *  list is held, «unknown» with the hold's words (`hostKnown: null`, `held`), never «not paired». */
function hostKnownView(k, h) {
  const held = h && typeof k.machinesHeld === 'function' ? k.machinesHeld() : null;
  return held ? { hostKnown: null, held } : { hostKnown: h ? k.hostKnown(h) : true };
}
function keeperOr503(res) {
  const k = ctx?.keeper || null;
  if (!k) res.status(503).json({ error: 'browser profiles are not available on this server', code: 'unavailable' });
  // the B-f276 remainder (bl-jobs): while the profile registry is HELD (unread) every browser route answers by name — never an
  // empty registry read as «no such profile», never an act recorded over the held file
  else if (typeof k.held === 'function' && k.held()) { res.status(503).json({ error: k.heldWords(), code: 'store_unread', unread: k.heldWords() }); return null; }
  return k;
}
/** A live session's conversation identity + Task Groups (asked NOW — membership is judged at every command). A store
 *  read that THREW is `groupsUnreadable` beside `taskIds: []` — never "no groups" (with Task Group rows in a profile's
 *  list that would be a silent revoke). */
function sessionFacts(id) {
  const s = ctx?.activeSessions?.get?.(id) || null;
  if (!s) return null;
  // row B-f7b2: who it is, from the one builder (src/caller-facts.js): its names (its id, a borrowed one is nobody's; its webui key; its browser key: the keeper's keysOfKey set), what it is a copy of
  // while it waits, its groups and their ancestors (the routes' own judgements — the keeper derives its own); a throw ⇒ unreadable
  const c = require('../caller-facts.js').callerFacts(s, id, {
    browserKey: true, groupsOf: ctx.tasksForSession ? (x, wid) => ctx.tasksForSession(x, wid) : null, lineageOf: typeof ctx.lineageOf === 'function' ? (ids) => ctx.lineageOf(ids) : null,
    onThrow: (what, e) => { if (what !== 'groups') return; if (!(e && e.code === 'TASK_GROUPS_UNREAD') || e.firstOfHold) console.warn(`[browser] ${id}: the Task Group list could not be read — ${e && e.message}`); },
  });
  // identity verify r2 (2026-09-28): a session on ANOTHER machine (an ssh host / a paired device — rung H) is named so
  const remote = !!(s.hostId || s.host || s._browserVariant === require('../browser-profiles.js').VARIANTS.H);
  return { session: s, sessionId: id, browserKey: s._browserKey || null, taskIds: c.groupIds, inheritedTaskIds: c.inheritedGroupIds, groupsUnreadable: c.groupsUnreadable, remote, conversationKeys: c.conversationKeys, forkPending: c.forkPending, forkOf: c.forkOf, nameOf: ctx.groupNameOf || null };   // the chain's cure (B): + the name door
}
/**
 * THE ONE RESOLVER OF A PICKED LIVE SESSION (§6.3): the "Who can use it" dialog picks live sessions by their webui id;
 * the list stores the conversation's BROWSER KEY. → `{ok, key, name}` | `{ok:false, code, error}`:
 *   gone ⇒ session-gone · on another machine ⇒ no_browser_key (the Agent browser runs on this machine only)
 *   carries a key ⇒ it · else `ctx.ensureBrowserKey` when the wiring provides it (mints + binds, idempotent) · else
 *   no_browser_key: "{name}" has no browser of its own yet — restart it (Terminate → Resume), then add it
 * A PIN IS NEVER CONSULTED HERE; a remote session is never offered.
 */
async function keyForPickedSession(webuiId) {
  const B = require('../browser-profiles.js');
  const f = sessionFacts(String(webuiId || ''));
  if (!f) return { ok: false, code: 'session-gone', error: 'that conversation is not running any more — pick it again from the list' };
  const name = String(f.session.webuiName || f.session.name || f.sessionId);
  if (f.session.hostId || f.session.host) return { ok: false, code: 'no_browser_key', why: 'remote', name, error: `"${name}" runs on another machine — the Agent browser runs on this machine only` };
  if (B.isBrowserKey(f.browserKey)) return { ok: true, key: f.browserKey, name };
  if (typeof ctx?.ensureBrowserKey === 'function') {
    try {
      const r = await ctx.ensureBrowserKey(f.session, { sessionId: f.sessionId }); // the engine's signature (src/server/browser-key.js) — liveness asked by this id
      const key = r && typeof r === 'object' ? r.key : r;
      if (B.isBrowserKey(key)) return { ok: true, key, name };
      return { ok: false, code: (r && r.code) || 'no_browser_key', why: r && r.why, name, error: (r && r.error) || `"${name}" has no browser of its own yet — restart it (Terminate → Resume), then add it` };
    } catch (e) { return { ok: false, code: 'no_browser_key', name, error: `"${name}" has no browser of its own yet — ${e && e.message}` }; }
  }
  return { ok: false, code: 'no_browser_key', name, error: `"${name}" has no browser of its own yet — restart it (Terminate → Resume), then add it` };
}
/** B-f7ab: a live session with no browser key YET (it started before per-session browsers, or while they were off)
 *  gets one here, on its first browser use — THE engine function (src/server/browser-key.js `ensureBrowserKey`: the
 *  spawn's own mint, env composition and pin ladder; the binding rides the ONE meta choke point). Idempotent, and
 *  AWAITED (row B-f36a: its files are written off the hub's loop); a session with a key waits for nothing. What it cannot mint is refused BY NAME (`no_browser_key` + `why` + the words a person can act on, or
 *  `session-gone`), never the old "it predates the feature" dead end. `f.minted` rides to the resolve answer. */
async function needKey(res, f) {
  if (!f) { res.status(404).json({ error: 'no such live session', code: 'not-found' }); return null; }
  if (!f.browserKey) {
    const B = require('../browser-profiles.js');
    let r = null;
    try { r = typeof ctx?.ensureBrowserKey === 'function' ? await ctx.ensureBrowserKey(f.session, { sessionId: f.sessionId }) : B.lateKeyRefusal('unavailable'); }
    catch (e) { console.warn(`[browser] ${f.sessionId}: the late browser key threw — ${e && e.message}`); r = B.lateKeyRefusal('unavailable'); }
    if (!r || !r.ok || !B.isBrowserKey(r.key)) {
      const v = r && !r.ok ? r : B.lateKeyRefusal('unavailable');
      res.status(STATUS[v.code] || 409).json({ error: v.error, code: v.code, why: v.why, remedy: v.remedy });
      return null;
    }
    // row B-f36a: a person may have changed its Task Groups while the key's files were written: who is asking is read again behind the wait
    { const now = sessionFacts(f.sessionId); if (now && now.session === f.session) Object.assign(f, now); }
    f.browserKey = r.key;
    if (Array.isArray(f.conversationKeys) && !f.conversationKeys.includes(String(r.key))) f.conversationKeys.push(String(r.key));
    if (r.minted) { f.minted = { key: r.key, origin: r.origin || 'new', variant: r.variant || null }; if (res && res.locals) res.locals.minted = f.minted; }
  }
  return f;
}
/** The wrapper's answer WITHOUT the CDP url (§5.1) — only the wrapper form asks for it, and it asks explicitly.
 *  `agent` = the asking conversation's facts: the record rides as the AGENT's view (identity verify r2, 2026-09-28 — the
 *  `use` / `resolve` answers carried the raw record: the list, every other conversation's key, `createdBy`). */
/** verify r3 (F4): is the client that asked still there to read the answer? Its SOCKET closed (the response destroyed) — never
 *  `req.destroyed`: Node auto-destroys an IncomingMessage once its body is consumed, on every request (measured: true for a
 *  live client; a killed client shows res.destroyed + both sockets destroyed). */
const clientGone = (req, res) => !!((res && res.destroyed) || (res && res.socket && res.socket.destroyed) || (req && req.socket && req.socket.destroyed));
function attachAnswer(r, { cdp = false, agent = null } = {}) {
  const { cdpUrl, ...rest } = r;
  const out = cdp ? { ...rest, cdpUrl: cdpUrl || null } : rest;
  if (agent && out.profile) out.profile = require('../browser-profiles.js').agentProfileView(out.profile, agent, { mediated: !!out.profile.mediated });
  if (agent && out.browser) out.browser = agentBrowserOf(out.browser);
  return out;
}
/** row B-456e U2: a browser record as an asker of the panel's own routes reads it — the keeper's own marks of whose it is (the hub's id, a
 *  start not proven, the daemon and the browser before) leave for everyone; which computer uses a paired machine's profile now is the person's to read:
 *  any other asker (an agent's token, an automation key) gets the record without it. */
const notThePerson = (req) => isAgentBearer(req) || !!pressBearer(req.headers);
function browserFor(req, b) {
  if (!b || typeof b !== 'object') return b;
  const v = { ...b, hub: undefined, unproven: undefined, daemonWas: undefined, runWas: undefined, movedFrom: undefined, launchFile: undefined };
  if (!notThePerson(req)) return v;
  delete v.healedClock;   // 主开发 r15083 / r15909 (e): the keeper's own relaunch mark, never an agent's (`agentBrowserOf`'s rule)
  if (v.egress && v.egress.via) v.egress = { ...v.egress, via: undefined };   // row B-1c15: which paired computer it goes out by is the person's to read here
  if (v.proxyRoad && String(v.proxyRoad.origin || '').startsWith('exit:')) v.proxyRoad = undefined;   // …and in the road that a stopped one keeps
  return require('../browser-profiles.js').withoutOtherComputer(v);
}
/** verify r1 (F5): a browser record in an AGENT's answer — never its launch view (`launchEnv` carries the executable's
 *  path) and a path choice by kind only (versions cross to an agent, paths never; the keeper's `agentBrowserView` rule). */
function agentBrowserOf(b) {
  if (!b || typeof b !== 'object') return b;
  const { launchEnv, paint, framed, elsewhere, daemonWas, runWas, movedFrom, launchFile, hub, unproven, ...rest } = b; // eslint-disable-line no-unused-vars — row B-456e U2: the other VibeSpace's computer is the person's to read; r5747 (lens two): `paint` and `framed` are the PERSON's (the live view's lines), never another conversation's answer
  delete rest.healedClock;   // 主开发 r15083: the keeper's own relaunch mark, never an agent's (the keeper's agentBrowserView rule)
  // verify r2 (H1): the CLI the browser runs, by VERSION (the agent's CLI finds that version on its own machine) + the words
  // when it left this machine — never the program's path
  const cli = b.cli && typeof b.cli === 'object' && b.cli.version ? { version: String(b.cli.version), ...(typeof b.cli.gone === 'string' ? { gone: b.cli.gone } : {}), ...(b.cli.checking ? { checking: true } : {}) } : null; // B-7a30: not judged yet ⇒ said
  return { ...rest, cli, ...(b.browserChoice ? { browserChoice: require('../browser-builds.js').agentChoiceView(b.browserChoice) } : {}) };
}
/** verify r2 (H1): a browser whose CLI version is no longer on this machine runs no command — refused by name BEFORE the
 *  agent's CLI picks a binary (a binary of another version would restart it and lose its tabs). → a verdict | null. */
async function cliGoneVerdict(k, browser) {
  // verify r3 (Y1): the keeper's doors' fact — a binary of an unproven version is ASKED before the browser is refused
  // (a same-version re-install at the same path was refused once, "no longer installed", with a remedy that loses its tabs)
  if (browser && typeof browser === 'object' && browser.profileId && k && typeof k.cliFactReady === 'function') { try { const f = await k.cliFactReady(browser.profileId); if (f || browser.cli) browser.cli = f; } catch { /* the view's own reading stands */ } }
  const u = browser && browser.cli && typeof browser.cli.unconfirmed === 'string' ? browser.cli.unconfirmed : null;
  if (u) return { code: 'browser_cli_unconfirmed', error: u, remedy: 'run the command again in a moment — nothing was run' }; // B-7a30: the door's bound passed (never «runs» unjudged)
  const g = browser && browser.cli && typeof browser.cli.gone === 'string' ? browser.cli.gone : null;
  return g ? { code: 'browser_cli_gone', error: g, remedy: 'ask the user to restart this browser (Agent browser panel → Stop; the next command starts it on the current CLI)' } : null;
}

// ── UI ──
/** lane headless-fallback: THIS machine's display right now (Settings → Agent browser's read-only line) — a fresh probe
 *  (a readdir + a few local socket connects), asked only when the Settings window draws that row. */
router.get('/api/browser/display', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try { res.json({ display: typeof k.machineDisplay === 'function' ? await k.machineDisplay() : null, mode: typeof k.noDisplayMode === 'function' ? k.noDisplayMode() : 'auto', preference: typeof k.headedSetting === 'function' ? k.headedSetting() : null }); } catch (e) { fail(res, e); } // H5: `preference` = browser.headed as stored (null = unset) — Settings' line says what an UNSET one does here
});
/** lane engine-plugin: THE BROWSER ENGINES on this computer (Settings → Agent browser's «default engine» row; the dialogs carry
 *  their own copy) — each engine plugin's probe FACT (its version; never a path) and the default policy `browser.defaultEngine`
 *  in effect with where it came from (`source`: user | fleet | default — «由集群预设» when the fleet set it). Cookie-only. */
router.get('/api/browser/engines', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, ENGINES_ARE_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.engineRowsView !== 'function') return res.status(503).json({ error: 'this keeper has no browser engines', code: 'unavailable' });
  // B-f276 (主开发 r3305 (a)): the plugin registry HELD — which engines are on is unknown: answered BY NAME (the Settings row's failed
  // answer: «could not be read», the stored value kept as itself), never an engine list that says «none is enabled»
  { const h = typeof k.enginesHeld === 'function' ? k.enginesHeld() : null; if (h) return res.status(503).json({ error: h.words, code: 'plugin_registry_unread' }); }
  // B-9584 r3795 / r3946: `?profile=<id>` — the Environment dialog's one sentence: may THAT profile's page say «cannot leak» (what runs
  // now and what starts next)? Answered from the keeper's KEPT probe and the registry — no engine is asked, no table walked; with that
  // profile's own row and browser record (the open form's baseline). A malformed id, or a keeper without it: the table as before
  const pid = String(req.query?.profile || '');
  if (ID_RE.test(pid) && typeof k.placeAnswerFor === 'function') { try { return res.json(k.placeAnswerFor(pid)); } catch (e) { return fail(res, e); } }
  try { res.json({ engines: await k.engineRowsView({ named: true }), defaultEngine: k.defaultEngineNow() }); } catch (e) { fail(res, e); }   // row B-4112 unit 2: the person's read alone (every bearer refused above)
});
/** lane engine-distribution: «Download kernel» — a PERSON's act (cookie-only): the engine's kernel downloaded into its place
 *  (kernel.json's artifact, or the fleet's), verified (sha256), unpacked, its receipt written, its version measured. The
 *  refusals before any byte answer here by name (disk, build_platform_unsupported, install_running, browser_engine_protocol);
 *  the rest is said through GET /api/browser/engines (`kernel.state`). */
router.post('/api/browser/engines/:id/kernel', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, ENGINES_ARE_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.installEngineKernel !== 'function') return res.status(503).json({ error: 'this keeper does not download browser engine kernels', code: 'unavailable' });
  try { res.json(await k.installEngineKernel(String(req.params.id || ''))); } catch (e) { fail(res, e); }
});
/** B-0b8c (lane browser-probe-transient): THE FLOOR FACTS — the browser CLI version the keeper's act reads, its floor
 *  verdict (an 'unknown' says whether the probe ladder still asks: `settled`) and the last probe's state `{at, ok, why,
 *  attempts, since, nextAt, exhausted}`; POST …/check = the For-you notice's Check again: ONE probe now (the single flight
 *  a waiting rung shares) — an answer withdraws the notice. A probe changes nothing but a fact, so any caller may ask. */
router.get('/api/browser/floor', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.floorFacts !== 'function') return res.status(503).json({ error: 'this keeper cannot read the browser version', code: 'unavailable' });
  try { res.json(k.floorFacts()); } catch (e) { fail(res, e); }
});
router.post('/api/browser/floor/check', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.checkFloorNow !== 'function') return res.status(503).json({ error: 'this keeper cannot read the browser version', code: 'unavailable' });
  try { res.json(await k.checkFloorNow()); } catch (e) { fail(res, e); }
});
// row B-456e U1 (主开发 r9826 / r9829 (5), (6)): THE PERSON's WORD on this data folder and on a browser set aside — the owner's
// cookie door only (an agent's bearer is refused; the hub's own same-origin rule stands on every cookie POST). Neither answers a
// process number: the held field's numbers stay in the keeper (r9829 (5)).
const HUB_MARK_IS_USERS = 'only the person decides whose this VibeSpace\'s browsers are — an agent cannot answer it';
router.post('/api/browser/hub-doubt', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, HUB_MARK_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.answerHubDoubt !== 'function') return res.status(503).json({ error: 'this keeper takes no answer about its data folder', code: 'unavailable' });
  const answer = req.body && typeof req.body.answer === 'string' ? req.body.answer : '';
  const hubAsked = req.body && typeof req.body.hub === 'string' ? req.body.hub.slice(0, 80) : null;   // 主开发 r11479: the doubt the press names (its item's action.hub); none ⇒ null, refused as question_changed
  try { const r = await k.answerHubDoubt(answer, { hub: hubAsked }); res.status(r.ok ? 200 : r.code === 'bad_answer' ? 400 : 409).json({ ok: !!r.ok, kind: r.kind || null, ...(r.ok ? {} : { error: r.error, code: r.code, ...('answered' in r ? { answered: r.answered } : {}), ...(r.newer ? { newer: true } : {}), ...(r.refused ? { refused: true } : {}), ...(r.what ? { what: String(r.what) } : {}), ...(r.unread ? { unread: r.unread } : {}), ...(r.partial ? { partial: true } : {}) }), ...(r.released != null ? { released: r.released } : {}) }); } catch (e) { fail(res, e); }   // 主开发 r11015: what the reply names, to the tray's words
});
// 主开发 r10248 (2), row B-456e: THE PERSON's END of a browser on THE LIST (Housekeeping: «Browsers VibeSpace could not prove it started»)
// — the owner's door only (never an agent's bearer); the entry by its token (no process number in any view or answer)
router.post('/api/browser/unproven/:token/end', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, HUB_MARK_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  // 主开发 r10631 S5: a name of the list from BEFORE the update (u and its count) is a list that changed, as a name of another run is
  if (/^u\d{1,9}$/.test(String(req.params.token || ''))) return res.status(409).json({ ok: false, code: 'list_changed', error: 'this list changed — nothing was ended; open it again to see what it holds now' });
  if (!/^u[a-p]{6}\d{1,9}$/.test(String(req.params.token || ''))) return res.status(400).json({ error: 'bad token', code: 'bad-request' });   // 主开发 r10448 (2): a run's letters, then its count
  if (typeof k.endUnproven !== 'function') return res.status(503).json({ error: 'this keeper keeps no such list', code: 'unavailable' });
  try { const r = await k.endUnproven(req.params.token); res.status(r.ok ? 200 : 409).json(r.ok ? { ok: true, result: r.result, said: r.said } : { ok: false, error: r.error, code: r.code }); } catch (e) { fail(res, e); }
});
router.post('/api/browser/profiles/:id/end-held', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, HUB_MARK_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.endHeld !== 'function') return res.status(503).json({ error: 'this keeper cannot end a browser set aside', code: 'unavailable' });
  // 主开发 r10882, the sweep: the person's End rides its landing (an End that did not end everything is the person's hand: its mark on disk)
  try { const r = await k.endHeld(req.params.id); if (r.ok) return landedOf(k, res).then((L) => res.json({ ok: true, ended: (r.ended || []).map((x) => ({ result: x.result })), ...(typeof r.said === 'string' && r.said ? { said: r.said } : {}), ...(L && L.landed ? {} : FINISHES) })); res.status(409).json(/* r10133 (g): no process number; the server's sentence kept */ { ok: false, error: r.error, code: r.code }); } catch (e) { fail(res, e); }
});
/** row B-456e U2 (主开发 r15164) — «USE IT HERE»: whose a paired machine's profile is NOW, as that machine answers (GET, what the confirm
 *  says), and the person's press (POST {shown}: the digest of what the person read; anything changed since = 409 owner_changed, nothing done,
 *  the facts of now in `owner`). The owner's cookie alone: no agent's token, no CLI verb, no automation verb; no id and no process number. */
const USE_HERE_IS_USERS = 'taking a browser profile over from another VibeSpace is the user\'s act (the Browser panel\'s «Use it here») — an agent token may not do it';
router.get('/api/browser/profiles/:id/owner', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, USE_HERE_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.ownerOnMachine !== 'function') return res.status(503).json({ error: 'this keeper cannot ask whose a profile is', code: 'unavailable' });
  try { res.json({ owner: await k.ownerOnMachine(req.params.id, { act: pressOfReq(req) }) }); } catch (e) { fail(res, e); }
});
router.post('/api/browser/profiles/:id/use-here', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, USE_HERE_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.useHere !== 'function') return res.status(503).json({ error: 'this keeper cannot take a profile over', code: 'unavailable' });
  const shown = req.body && typeof req.body.shown === 'string' ? req.body.shown.slice(0, 64) : null;
  try { res.json(await k.useHere(req.params.id, { shown, act: pressOfReq(req) })); } catch (e) { fail(res, e); }
});
router.get('/api/browser/profiles', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!isAgentBearer(req) && !pressBearer(req.headers) && typeof k.personLook === 'function') k.personLook();   // r12862 W3: a person's own look files the doubt again; an agent's or an automation key's read files nothing
  try { const all = k.list(); if (notThePerson(req)) all.profiles = (all.profiles || []).map(require('../browser-profiles.js').withoutExit);   // row B-1c15: which paired computer one goes out by is the person's to read here (an agent's own list: agentProfileView)
    res.json(notThePerson(req) ? { ...all, browsers: Object.fromEntries(Object.entries(all.browsers || {}).map(([id, b]) => [id, browserFor(req, b)])) } : all); } catch (e) { fail(res, e); }
});
/** lane new-session-form: THE NEW SESSION FORM'S 浏览器 ROW — which profiles a conversation that does not exist yet may use
 *  through the Task Groups it is about to join (`?taskIds=T-…,T-…`, selection order): the keeper's mayAttach per profile,
 *  never a second rule. `{profiles:[{id, ok, via, taskId?, code?}]}` — the form lists the admitted ones and says how many
 *  others are not open to it. Read-only. */
router.get('/api/browser/admits', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const taskIds = require('../new-session-spec.js').spawnGroupIds({ taskIds: String(req.query?.taskIds || '').split(',').map((x) => x.trim()) });
  try { res.json({ profiles: k.admitsAtCreate({ taskIds }) }); } catch (e) { fail(res, e); }
});
/**
 * lane browser-admin (the New profile… dialog): "Who can use it" CHOSEN AT THE CREATE. The `use` body is the PATCH's
 * (`{mode:'all'}` | `{mode:'only', who:[{kind:'task', id} | {kind:'session', session:<webui id>} | {kind:'session', key}]}`);
 * a picked live session is resolved to its conversation's browser key by THE one resolver (keyForPickedSession — a
 * session on another machine refused by name), so the keeper judges keys only. → `{ok, use, knownKeys}` | the refusal
 * (`{ok:false, status, body}`) — one refusal and nothing is created (a partial list is a list the user never saw).
 * `undefined` ⇒ `{ok:true, use:null}` (every conversation, owner ruling A's default).
 */
/** lane grants-unify — «除了»: a member LEFT OUT is named by its CONVERSATION (`cid:<key>` — the ONE spelling the store
 *  keeps; a live pick by its own id, a pending fork's by its webui key), never given a browser key it does not need. */
function exceptKeyForPicked(webuiId) {
  const f = sessionFacts(String(webuiId || ''));
  if (!f) return { ok: false, code: 'session-gone', error: 'that conversation is not running any more — pick it again from the list' };
  const cid = require('../claude-lock-capture.js').addressableId(f.session);
  return { ok: true, key: `cid:${cid ? String(cid) : `webui:${f.sessionId}`}` };
}
async function resolveUseRows(use) {
  if (use === undefined || use === null) return { ok: true, use: null, knownKeys: [] };
  const B = require('../browser-profiles.js');
  const sv = B.useShapeVerdict(use);
  if (!sv.ok) return { ok: false, status: STATUS[sv.code] || 400, body: { error: sv.error, code: sv.code } };
  // 主开发 r7703: THE ONE RESOLVER (src/who-rows.js) — this door and the who-dialog's (src/routes/browser-trace.js) walk the rows
  // through ONE function, over every kind the model names; the store's own write judges each row after it
  return require('../who-rows.js').resolveWhoRows(sv, { keyForPickedSession, exceptKeyForPicked, status: STATUS });
}
router.post('/api/browser/profiles', async (req, res) => {
  // P4: on a CREATE, `host` is the PAIRED MACHINE the browser runs on (D5
  // (b)) — the PURE row decides whether the provider may run there and the
  // keeper whether the id names a paired machine; both refuse by name, so
  // this route does not pre-refuse it (the registry itself is the hub's)
  const k = keeperOr503(res); if (!k) return;
  const { use, ...input } = req.body || {};
  if (input.cloneFrom != null && refuseAgentBearer(req, res, CLONE_IS_USERS)) return; // lane browser-profile-clone: a user's act — no agent verb copies logins
  // lane browser-admin 2a: which Chrome build it runs is the USER's choice — an agent's own token is refused by name
  if (input.browser != null && refuseAgentBearer(req, res, BUILD_IS_USERS)) return;
  // verify r1 (F6): "Who can use it" is the USER's too — an agent's token never writes the list (its own `new` makes a
  // profile every conversation can use; the PATCH in routes/browser-trace.js and the adopt below refuse the same way)
  if (use !== undefined && refuseAgentBearer(req, res, USE_IS_USERS)) return;
  if (input.exitVia != null && refuseAgentBearer(req, res, EXIT_VIA_IS_USERS)) return;   // row B-1c15
  if (input.proxyCredential != null && input.proxyCredential !== '' && refuseAgentBearer(req, res, 'an agent may give a proxy address when it creates a profile, but never names its login — the person chooses it on the profile\'s card (Goes out by…) (B-8b87)')) return;
  try {
    const u = await resolveUseRows(use);
    if (!u.ok) return res.status(u.status).json(u.body);
    // a build on a PAIRED machine is judged against THAT machine's list (asked now, through its agent — an agent too old
    // to list builds is refused by name); this machine's is read by the keeper itself
    const B0 = require('../browser-builds.js');
    const ch = B0.normalizeBrowserChoice(input.browser);
    const remoteHost = input.host && input.host !== 'local' ? String(input.host) : null;
    const builds = ch && ch.kind === 'build' && remoteHost && typeof k.buildsFor === 'function' ? await k.buildsFor(remoteHost, { act: pressOfReq(req) }) : null;
    // lane engine-plugin: a browser ENGINE's probe is asked here (I/O) and handed to the create as a FACT, like a paired machine's list
    const engine = ch && ch.kind === 'plugin' && typeof k.engineFactOf === 'function' ? await k.engineFactOf(ch.id, { host: remoteHost }) : null;
    // owner ruling A: a named profile is usable by ALL of the owner's conversations by default (the dialog / the row's
    // "Who can use it" narrows it); with a list, the record is born with it — ONE write
    const opts = { owner: { kind: 'instance', id: null }, by: 'user', builds, engine, ...(u.use ? { use: u.use, knownKeys: u.knownKeys } : {}) };
    // lane browser-profile-clone (B-9669): "Copy logins from" — the copy of a stopped profile's folder (a running one is stopped first)
    if (input.cloneFrom != null) return res.json({ profile: await k.cloneProfile(input, { ...opts, nameOf: cloneHolderName }) });
    const created = k.createProfile(input, opts);
    return landedOf(k, res).then((L) => res.json({ profile: created, ...(L && L.landed ? {} : FINISHES) }));   // the deferred-save census: waits for the record
  } catch (e) { fail(res, e); }
});
/** row B-1c15: whose act it is to choose a paired computer as a profile's way out */
const EXIT_VIA_IS_USERS = 'which paired computer a browser profile goes out by is the user\'s choice, on the profile\'s card — an agent\'s token cannot make it';
/** lane browser-profile-clone: a lease holder's name as the user sees it (the live conversation's), null when not running. */
function cloneHolderName(sessionId) { const s = ctx.activeSessions?.get?.(sessionId); return s ? String(s.name || s.title || '') || null : null; }
/** lane browser-profile-clone: the New profile… dialog's "Copy logins from" rows — every NAMED profile on the machine the new
 *  profile will run on (`?host=`), each with its state (stopped / running / leased by whom / other-machine / no-folder). */
router.get('/api/browser/clone-sources', (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const h = LOCAL.has(hostOf(req)) ? null : hostOf(req);
  try { res.json({ host: h, sources: k.cloneSources(h).map((r) => ({ ...r, holders: r.holders.map((x) => ({ ...x, name: (x.sessionId && cloneHolderName(x.sessionId)) || null })) })) }); } catch (e) { fail(res, e); }
});
/** P4 (§7.1): the provider rows with their capability cells, each with the
 *  local verdict and — with `?host=` — the verdict FOR that machine (a
 *  disabled control names its reason), and the §7.2.1 egress record. `host` here names the machine the
 *  answer is ABOUT, not one the route acts on, so it is not refused. */
router.get('/api/browser/providers', (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const B = require('../browser-profiles.js');
  const host = hostOf(req);
  const h = LOCAL.has(host) ? null : host;
  try {
    const rows = B.providerRows({ host: h, desktopConsent: typeof k.desktopConsent === 'function' ? k.desktopConsent() : undefined });
    // B-19a9 (the coordinator's r2669 (3)): the road a new profile here would take FOR EACH PROVIDER (`roads`, by row id) — the dialog
    // words the chosen provider's; `road` (the default row's) stays for an older client
    const roadOf = (provider) => (typeof k.agentRoadFor === 'function' ? k.agentRoadFor(null, { host: h, provider }).why : null);
    res.json({ providers: rows, host: h, ...hostKnownView(k, h), forwards: typeof ctx.forwards === 'function' ? ctx.forwards() : [], road: roadOf(null), roads: Object.fromEntries(rows.filter((r) => r && r.id).map((r) => [r.id, roadOf(r.id)])) });   // (lane chrome-157: the road a new profile here would take)
  } catch (e) { fail(res, e); }
});
router.get('/api/browser/profiles/:id', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  const p = k.profile(req.params.id);
  if (!p) return res.status(404).json({ error: `no profile ${req.params.id}`, code: 'not-found' });
  const answer = (a) => res.json({ ...a, ...(notThePerson(req) ? { profile: require('../browser-profiles.js').withoutExit(a.profile) } : {}), browser: browserFor(req, a.browser) });
  answer({ profile: require('../browser-profiles.js').publicProfileView(p), leases: k.leasesOn(p.id), browser: k.browserOf(p.id) ? { ...k.browserOf(p.id), cdpUrl: undefined, tailnet: require('../tailnet-reach.js').stampView(k.browserOf(p.id).tailnet) } : null }); // lane tailnet-names r4: the stamp's {on, mode, why} — never its arg (the PAC token)
});
router.delete('/api/browser/profiles/:id', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  // lane S2 (naive study 2, T7): refuse-or-warn — a pinned profile is removed only with `unpin` (every pin cleared first)
  const unpin = req.query.unpin === '1' || req.query.unpin === 'true' || req.body?.unpin === true;
  try {
    if (typeof k.ready === 'function') await k.ready();   // 主开发 r11540 A1: a press waits for this start's proof reads before its verdict (a record not judged yet is acted on by nobody)
    if (unpin) await pinFilesBack(req.params.id);   // row B-f36a: the files first; from the verdict to the removal below nothing waits
    const rv = typeof k.removeVerdict === 'function' ? k.removeVerdict(req.params.id) : { ok: true };
    if (!rv.ok) return res.status(STATUS[rv.code] || 409).json({ error: rv.error, code: rv.code, ...(rv.endable ? { endable: true } : {}) }); // leased / running first: never an unpin for a removal that cannot happen; r11604 F2: a folder's kept holder offers its End
    const g = pinGuardFor(req.params.id, unpin); if (g) return res.status(409).json(g);
    const u = unpin ? unpinProfile(req.params.id) : { cleared: 0, sessions: [] };
    // lane remote-profile-start: a paired machine's profile goes with its folder THERE (or the answer says what was left).
    // verify r1: the record goes FIRST (sync — its verdict judged again), the machine is asked AFTER with the snapshot: a
    // start can no longer land between the folder's removal and a refused record (logins gone, the profile still listed)
    const snap = typeof k.profile === 'function' ? k.profile(req.params.id) : null;
    // lane lg-store-writes (the moved2 cure 2 — THE STEP RIDES THE LANDING): the machine deletes the folder — with the passkeys, the
    // grant row, the marked config — once the record's removal is ON DISK (the keeper's step); the answer waits a bounded time:
    // landed = done, not yet = said by its code (`finishes-on-landing`: saved here, it finishes by itself), never half taken
    const r = k.removeProfile(req.params.id, { unpin, machine: snap, replyMs: REPLY_LAND_MS, act: pressOfReq(req) });
    const L = r && r.landing ? await r.landing : null;
    const v = L && L.landed ? L.value || null : null;
    const m = L ? (L.landed ? (v && v.onMachine ? await v.onMachine : null) : (snap && snap.host ? (r && r.kept) || { host: snap.host, left: 'asked by itself once the removal is on disk' } : null))
      : typeof k.removeOnMachine === 'function' ? await k.removeOnMachine(req.params.id, { profile: snap, act: pressOfReq(req) }) : null;   // a keeper without the law (a suite's stand-in)
    res.json({ ...r, ...(v ? { passkeys: v.passkeys } : {}), unpinned: u.cleared, ...(m ? { machine: m } : {}), ...(L && !L.landed ? FINISHES : {}) });
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/profiles/:id/stop', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  // BROWSE YOURSELF verify r2 (KILL CLASS): while the USER browses it, only HIS Stop (the panel row, his cookie) ends it — an
  // agent's session / job token on this cookie route (an auth-off instance answers it) is refused like on his own routes
  if (typeof k.humanOf === 'function' && k.humanOf(req.params.id) && refuseAgentBearer(req, res)) return;
  try { res.json({ browser: browserFor(req, await k.stop(req.params.id, { why: 'user', act: pressOfReq(req) })) }); } catch (e) { fail(res, e); }
});
// B-5f2e (r5723 MUST 1 — the person's Stop): the person's Clear on the live view's line of a frame's sign-in — what was typed in the
// frame wiped, the fill ended. The person's act alone: an agent's token is refused by name
const FRAME_CLEAR_IS_USERS = 'clearing a sign-in the vault filled in a frame is the user\'s act (the live view\'s line) — an agent token may not do it';
router.post('/api/browser/profiles/:id/frame-fill/clear', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (refuseAgentBearer(req, res, FRAME_CLEAR_IS_USERS)) return;
  const D = ctx.dialogs;
  const tid = typeof (req.body || {}).targetId === 'string' ? req.body.targetId.slice(0, 64) : '';
  if (!D || typeof D.clearFrameFillByPerson !== 'function' || !/^[0-9A-Fa-f]{8,64}$/.test(tid)) return res.status(400).json({ error: 'which tab', code: 'bad-request' });
  try { const r = await D.clearFrameFillByPerson(req.params.id, tid); res.status(r && r.ok === false ? (STATUS[r.code] || 409) : 200).json(r); } catch (e) { fail(res, e); }   // (r5747 MUST 1: an unverified wipe answers its code, never «cleared»)
});
// ── BROWSE YOURSELF (B-6ae8, the owner 2026-09-28: "我其实也相当于是一个agent而已") — cookie-only, no agent twin ──
const HUMAN_KEY_RE = /^hu-[0-9a-f]{8}$/;
// verify r1 (H1): the user's browsing is HIS act — an agent's session / job token (`Bearer vsst_` / `jbt_`) is refused
// `agent_forbidden` (the house rule of every human-only surface: desktop-app sharing, channels, reset credits, the inbox);
// with auth on, the cookie middleware already refuses it — this is the auth-off instance's line
const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''));
// THE ONE agent-token guard of this file's human routes (the .197 integration collapsed lane browser-stuck's
// `refuseAgentRestart` onto it): `error` = the route's own sentence, the code is always `agent_forbidden`
const OWN_BROWSING_IS_USERS = 'the user\'s own browsing — an agent token may not start, drive, end or read it';
const INSTALL_IS_USERS = 'installing a program is the user\'s act — an agent token may not start a download; tell the user what to install';
const ENGINES_ARE_USERS = 'the browser engines on this computer are read by the Settings window — an agent token reads its own browser through vibespace-browser';
const BUILD_IS_USERS = 'which Chrome build a profile runs is the user\'s choice (Agent browser panel → Change build…) — an agent token may not set it; `vibespace-browser providers` lists the builds';
const CLONE_IS_USERS = 'copying a profile\'s logins into a new profile is the user\'s act (Agent browser panel → New profile… → Copy logins from) — an agent token may not do it';
const USE_IS_USERS = 'who may use a profile is the user\'s choice (Agent browser panel → Who can use it) — an agent token may not set it; an agent\'s own `new` makes a profile every conversation can use'; // verify r1 (F6)
const ADOPT_IS_USERS = 'a persistent profile made from a conversation\'s browser is the user\'s act (the picker\'s "New persistent profile…") — an agent token may not adopt a conversation\'s kept browser, its own or another\'s; an agent\'s `new --adopt` is the door for a folder of its own'; // verify r3 (Y4)
const BUILDS_DOWNLOAD_IS_USERS = 'downloading or removing a Chrome build is the user\'s act (Agent browser panel → Change build… → Download another build…) — an agent token may not do it, nor read Google\'s lists through VibeSpace; `vibespace-browser providers` lists the builds this machine has';
const RESTART_IS_USERS = 'restarting a browser is the user\'s act — an agent token may not do it; tell the user which page is not responding';
const { pressBearer, pressOf } = require('../write-origin.js');
// lane owner-press-attended: every route here that refuses an agent is the USER's alone — and several are ATTENDED doors (a
// hand-back, a takeover's Done, a proposal's Approve: presses the spend ceiling neither refuses nor counts) — so the refusal
// covers EVERY bearer (vsst_, jbt_ and an automation key's vsak_; `pressBearer`), never only the two agent prefixes
function refuseAgentBearer(req, res, error = OWN_BROWSING_IS_USERS) { if (!isAgentBearer(req) && !pressBearer(req.headers)) return false; res.status(403).json({ error, code: 'agent_forbidden' }); return true; }
// THE EXIT CHECK (the owner 2026-11-17 «A就行»): a PERSON's press — the profile's proxy exit read through its own forwarder from the
// owner's check address (nothing kept) — and the person's confirm (kept on the profile, handed to an engine plugin at its launch). No
// agent's token, no CLI verb, no automation verb; the cookie write's same-origin verdict runs before these (src/auth.js).
const EXIT_IS_USERS = 'checking a browser profile\'s exit and keeping it are the user\'s acts — an agent\'s token cannot press them';
const EXIT_STATUS = Object.freeze({ 'not-found': 404, browser_settings_unread: 503 /* B-50e7: the address unread while the settings are held */, exit_no_proxy: 409, exit_url_unset: 409, exit_url_invalid: 409, exit_restart_first: 409, proxy_credential_unreadable: 423, proxy_password_in_profile: 409, proxy_scheme_unsupported: 409, proxy_off_machine: 409, bad_proxy_credential: 409, exit_check_timeout: 504, exit_proxy_timeout: 504, exit_proxy_hung_up: 502, exit_external_browser: 409, proxy_cloud_browser: 409, proxy_unusable: 409, exit_check_failed: 502, exit_check_refused: 502, exit_check_too_big: 502, exit_answer_unreadable: 502, exit_timezone_invalid: 400, exit_ip_invalid: 400, exit_country_invalid: 400, exit_empty: 400 });
router.post('/api/browser/profiles/:id/exit-check', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, EXIT_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.exitCheck !== 'function') return res.status(503).json({ error: 'the exit check is not available on this server', code: 'unavailable' });
  try { const r = await k.exitCheck(req.params.id); return res.status(r.ok ? 200 : EXIT_STATUS[r.code] || 422).json(r); }
  catch (e) { return res.status(500).json({ error: String((e && e.message) || e), code: 'error' }); }
});
router.post('/api/browser/profiles/:id/egress', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, EXIT_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.keepEgress !== 'function') return res.status(503).json({ error: 'the exit check is not available on this server', code: 'unavailable' });
  try { const r = await k.keepEgress(req.params.id, req.body && typeof req.body === 'object' ? req.body : {}); if (r.ok) return answerKept(k, res, r); return res.status(EXIT_STATUS[r.code] || 422).json(r); }
  catch (e) { return res.status(500).json({ error: String((e && e.message) || e), code: 'error' }); }
});
// row B-1c15 (主开发 r18555): THE PAIRED COMPUTERS that a profile's «Goes out by» offers, each with whether it can lend its network now, the time zone it says and whose conversations may use that network. The person's alone
router.get('/api/browser/exit-computers', async (req, res) => {
  if (refuseHost(req, res) || refuseAgentBearer(req, res, EXIT_VIA_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.exitOffers !== 'function') return res.status(503).json({ error: 'this server lends no paired computer\'s network', code: 'unavailable' });
  try { return res.json({ ok: true, computers: await k.exitOffers({ by: pressOfReq(req) }) }); } catch (e) { return fail(res, e); }
});
// …and WHOM a computer would leave out, asked as it is chosen (主开发 r18683 (b)): `{host, profileId}`, or `{host, use}` with the list that a new profile is about to get (the create's shape) → {ok, n, names}: the conversations that run here, may use the
// profile and may not use that computer's network. It writes nothing: a picked conversation is named by its own id, and gets no browser key for being looked at
router.post('/api/browser/exit-computers/left-out', async (req, res) => {
  if (refuseAgentBearer(req, res, EXIT_VIA_IS_USERS)) return;   // (`host` is here the paired computer that the person chose, not a machine this ask is for: the guard that refuses another machine's profile is not asked)
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.exitLeavesOut !== 'function') return res.status(503).json({ error: 'this server lends no paired computer\'s network', code: 'unavailable' });
  const b = req.body && typeof req.body === 'object' ? req.body : {}, profileId = b.profileId ? String(b.profileId) : null;
  if (typeof b.host !== 'string' || !b.host || (profileId && !ID_RE.test(profileId))) return res.status(400).json({ error: 'which computer, and which profile', code: 'bad-request' });
  try {
    let u = { use: null, knownKeys: [] };
    if (!profileId && b.use) { const sv = require('../browser-profiles.js').useShapeVerdict(b.use); if (!sv.ok) return res.status(STATUS[sv.code] || 400).json({ error: sv.error, code: sv.code }); u = await require('../who-rows.js').resolveWhoRows(sv, { keyForPickedSession: exceptKeyForPicked, exceptKeyForPicked, status: STATUS }); if (!u.ok) return res.status(u.status).json(u.body); }
    const conversations = [...(ctx?.activeSessions || new Map())].filter(([, s]) => s && s.agentToken).map(([id]) => sessionFacts(id)).filter((f) => f && !f.remote).map((f) => ({ name: String(f.session.webuiName || f.session.name || f.sessionId), ...agentFactsOf(f) }));
    return res.json({ ok: true, ...k.exitLeavesOut({ host: b.host, profileId, use: u.use, knownKeys: u.knownKeys, conversations }) });
  } catch (e) { return fail(res, e); }
});
// row B-1c15 (the owner 2026-12-28 «D», 主开发 r18630): THIS SERVER'S OWN EXIT, for the browsers without a proxy (src/server/server-exit.js) — what is kept and why, a person's check, a person's word (typed · confirmed · cleared · handed back to
// VibeSpace). What VibeSpace asks by itself has no route: nobody can make it ask. No agent's token, no CLI verb, no automation verb
const SERVER_EXIT_IS_USERS = 'where this server goes out is the user\'s to look at, check and set — an agent\'s token cannot';
const serverExitDoor = (req, res) => { if (refuseHost(req, res) || refuseAgentBearer(req, res, SERVER_EXIT_IS_USERS)) return null; const k = keeperOr503(res); if (!k) return null; if (!k.serverExit) { res.status(503).json({ error: 'this server cannot check where it goes out', code: 'unavailable' }); return null; } return k.serverExit; };
const SERVER_EXIT_STATUS = Object.freeze({ ...EXIT_STATUS, exit_road_not_direct: 409, exit_answer_unknown: 502, exit_country_code_invalid: 400 });
const serverExitAnswer = async (res, ask) => { try { const r = await ask(); return res.status(r.ok ? 200 : SERVER_EXIT_STATUS[r.code] || 422).json(r); } catch (e) { return e && e.code && STATUS[e.code] ? fail(res, e) : res.status(500).json({ error: 'the server failed', code: 'error' }); } };   // (the records held: refused by that name)
router.get('/api/browser/server-exit', (req, res) => { const x = serverExitDoor(req, res); if (x) return serverExitAnswer(res, () => ({ ok: true, exit: x.view() })); });
router.post('/api/browser/server-exit/check', (req, res) => { const x = serverExitDoor(req, res); if (x) return serverExitAnswer(res, () => x.check()); });
router.post('/api/browser/server-exit/keep', (req, res) => { const x = serverExitDoor(req, res); if (x) return serverExitAnswer(res, async () => { const r = x.keep(req.body && typeof req.body === 'object' ? req.body : {}); if (!r.ok) return r; const L = await landedOf(keeperOr503(res), res); return { ...r, ...(L && L.landed ? {} : FINISHES) }; }); });
// B-9584 U3 — A PROFILE's ENVIRONMENT (time zone, language, location and its sites): the PERSON's save in the profile's «Environment…»
// dialog. No agent's token, no CLI verb, no automation verb (the cookie write's same-origin verdict runs before it, src/auth.js).
const ENV_IS_USERS = 'setting a browser profile\'s environment is the user\'s act — an agent\'s token cannot set it';
const ENV_STATUS = Object.freeze({ 'not-found': 404, browser_place_unsupported: 409, env_sites_engine: 409, env_sites_unoffered: 409 });
router.post('/api/browser/profiles/:id/environment', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, ENV_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.setEnvironment !== 'function') return res.status(503).json({ error: 'a profile\'s environment cannot be set on this server', code: 'unavailable' });
  // 主开发 r10882, the sweep: the person's own setting rides its landing (read at the next start: a restart before the landing loses it)
  try { const r = await k.setEnvironment(req.params.id, req.body && typeof req.body === 'object' ? req.body : {}); if (r.ok) return landedOf(k, res).then((L) => res.status(200).json({ ...r, ...(L && L.landed ? {} : FINISHES) })); return res.status(ENV_STATUS[r.code] || 400).json(r); }
  catch (e) { return res.status(500).json({ error: String((e && e.message) || e), code: 'error' }); }
});
router.post('/api/browser/profiles/:id/browse', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.browse !== 'function') return res.status(503).json({ error: 'browsing a profile yourself is not available on this server', code: 'unavailable' });
  try { res.json(await k.browse(req.params.id, { act: pressOfReq(req) })); } catch (e) { fail(res, e); }
});
function humanKeyOr400(req, res) { const key = String(req.params.key || ''); if (!HUMAN_KEY_RE.test(key)) { res.status(400).json({ error: 'not a browsing window of yours', code: 'bad-request' }); return null; } return key; }
router.post('/api/browser/browse/:key/navigate', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const key = humanKeyOr400(req, res); if (!key) return;
  const b = req.body || {};
  try { res.json(await k.navigateHuman(key, { url: typeof b.url === 'string' ? b.url : null, verb: typeof b.verb === 'string' ? b.verb : null, tab: typeof b.tab === 'string' ? b.tab : null })); } catch (e) { fail(res, e); }
});
router.post('/api/browser/browse/:key/close', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const key = humanKeyOr400(req, res); if (!key) return;
  try { res.json({ ok: true, ...(await k.closeHuman(key)) }); } catch (e) { fail(res, e); }
});
router.post('/api/browser/browse/:key/quit', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const key = humanKeyOr400(req, res); if (!key) return;
  try { const r = await k.quitHuman(key, { act: pressOfReq(req) }); res.json({ ok: true, stopped: !!r.stopped, conversations: r.conversations.length, browser: browserFor(req, r.browser) || null }); } catch (e) { fail(res, e); }
});
/** verify r2 (r1's held #3, lane browser-stuck): a Restart is the USER's act (keepers report, never kill a used session) —
 *  an agent's own session / job token is refused BY NAME on the two human Restart routes through THE guard above
 *  (`refuseAgentBearer(req, res, RESTART_IS_USERS)`; with sign-in on the cookie gate answers 401 first). */
/** lane browser-stuck: the Agent browser panel's RESTART of a profile whose page is not responding (the user's act) —
 *  stop, then start again (leases stay; its tabs open fresh; logins in the profile stay). */
router.post('/api/browser/profiles/:id/restart', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, RESTART_IS_USERS)) return; // verify r2: the user's act
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  // the .197 integration (browse-yourself × browser-stuck): never a stop under HIS page — the user browsing it himself closes first
  if (typeof k.humanOf === 'function' && k.humanOf(req.params.id)) { const p0 = typeof k.profile === 'function' ? k.profile(req.params.id) : null; return res.status(409).json({ error: require('../browser-human.js').humanRefusalText('browsing_yourself', { label: (p0 && p0.label) || req.params.id, act: 'restart' }), code: 'browsing_yourself' }); }
  // lane remote-profile-start (design 014 lane 3b): ONE door that also STARTS from cold — a PAIRED machine's profile never
  // started (no record: the stop's `not-found`) is started, never refused; the owner's way to start it before any agent.
  // verify r1: this computer's profile keeps the old answers byte for byte (never started ⇒ still 404, no `cold`)
  try {
    const p0 = typeof k.profile === 'function' ? k.profile(req.params.id) : null;
    const remote = !!(p0 && p0.host);
    let cold = false;
    // lane browser-unresponsive: this computer's browser restarts through THE recovery (holders told, the For-you item resolved)
    if (!remote && typeof k.restartProfile === 'function') return res.json({ browser: await k.restartProfile(req.params.id, { by: 'user' }) });
    try { await k.stop(req.params.id, { why: 'user', act: pressOfReq(req) }); } catch (e) { if (!(remote && e && e.code === 'not-found')) throw e; cold = true; }
    const browser = await k.start(req.params.id, { why: cold ? 'started by the user' : 'restarted by the user (the page was not responding)', act: pressOfReq(req) });
    res.json(remote ? { browser, cold } : { browser });
  } catch (e) { fail(res, e); }
});
/** lane browser-admin 2a: CHANGE BUILD… — GET = what the dialog shows (the profile's machine's builds, its choice, the
 *  build its browser RUNS, how many conversations would be told); POST `{choice, confirmed?}` = the user's act (an
 *  agent's token refused by name): THE verdict, then — a running browser — every holder told (interrupt + card +
 *  zero-spend notice), the browser restarted on the new build, its tabs reopened. Row B-4112 unit 2: the engine rows name the
 *  browsers on a kernel another waits for to the PERSON only (`namedTo`) — these two GETs answer an agent's or a key's read too. */
const namedTo = (req) => ({ named: !isAgentBearer(req) && !pressBearer(req.headers) });
router.get('/api/browser/builds', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const h = hostOf(req);
  if (typeof k.machineBuilds !== 'function') return res.status(503).json({ error: 'this keeper cannot list Chrome builds', code: 'unavailable' });
  try { res.json(await k.machineBuilds(LOCAL.has(h) ? null : h, { ...namedTo(req), act: pressOfReq(req) })); } catch (e) { fail(res, e); }
});
router.get('/api/browser/profiles/:id/builds', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.buildsView !== 'function') return res.status(503).json({ error: 'this keeper cannot choose a Chrome build', code: 'unavailable' });
  try { res.json(await k.buildsView(req.params.id, { ...namedTo(req), act: pressOfReq(req) })); } catch (e) { fail(res, e); }
});
router.post('/api/browser/profiles/:id/build', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, BUILD_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.setBrowserChoice !== 'function') return res.status(503).json({ error: 'this keeper cannot choose a Chrome build', code: 'unavailable' });
  try { res.json(await k.setBrowserChoice({ profileId: req.params.id, choice: req.body?.choice, confirmed: req.body?.confirmed === true, by: 'user', act: pressOfReq(req) })); }
  catch (e) { if (e && (e.needsConfirm || e.waysOut || e.restored !== undefined)) return res.status(STATUS[e.code] || 409).json({ error: String(e.message || e), code: e.code || 'launch_failed', needsConfirm: !!e.needsConfirm, waysOut: e.waysOut || [], ...(e.restored !== undefined ? { restored: !!e.restored } : {}), ...(e.wrote != null ? { wrote: e.wrote } : {}) }); fail(res, e); }
});
/** Row B-e523: A CONVERSATION's OWN BROWSER ONTO ANOTHER ENGINE. GET `?engine=default|plugin:<id>` = what the question before the press is made of (does it hold anything, what the version
 *  ladder says); POST `{engine, empty?, confirmed?}` = the person's press, taken by the next start. Neither is an agent's. */
const OWN_ENGINE_IS_USERS = 'which browser engine a conversation\'s own browser runs is the user\'s choice (its row in the Agent browser panel): an agent token may not set it';
/** …and every older one by one press (the line under the setting «Default browser engine»): GET = who goes and who stays, POST `{engine, ids, oneWay?}` = the press: `engine` the default the person was asked about, `ids` those the question named as going, `oneWay` = it said that an older
 *  engine cannot open them again */
router.get('/api/browser/own-engines', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, OWN_ENGINE_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.ownEngines !== 'function') return res.status(503).json({ error: 'this keeper cannot change a browser engine', code: 'unavailable' });
  try { res.json(await k.ownEngines()); } catch (e) { fail(res, e); }
});
router.post('/api/browser/own-engines', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, OWN_ENGINE_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.ownEngines !== 'function') return res.status(503).json({ error: 'this keeper cannot change a browser engine', code: 'unavailable' });
  try { res.json(await k.ownEngines({ act: true, engine: req.body?.engine, ids: Array.isArray(req.body?.ids) ? req.body.ids : [], oneWay: req.body?.oneWay === true })); } catch (e) { fail(res, e); }
});
router.get('/api/browser/profiles/:id/own-engine', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, OWN_ENGINE_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.ownEngineView !== 'function') return res.status(503).json({ error: 'this keeper cannot change a browser engine', code: 'unavailable' });
  try { res.json(await k.ownEngineView(req.params.id, String(req.query.engine || ''))); } catch (e) { fail(res, e); }
});
router.post('/api/browser/profiles/:id/own-engine', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, OWN_ENGINE_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.setOwnEngine !== 'function') return res.status(503).json({ error: 'this keeper cannot change a browser engine', code: 'unavailable' });
  try { res.json(await k.setOwnEngine({ profileId: req.params.id, engine: req.body?.engine, empty: req.body?.empty === true, confirmed: req.body?.confirmed === true })); } catch (e) { fail(res, e); }
});
/** lane chrome-builds-download (design 004, B-80c1): DOWNLOAD ANOTHER BUILD — every route cookie-only (a list read is an egress
 *  too: only a PERSON opening the picker reads Google's lists — never an agent, a timer or a boot). GET = the facts, no fetch
 *  (the progress poll) | `?lists=channels` (the 10 KB channel list, fresh) | `?lists=older` (the majors of the known-good list,
 *  kept 24 h) | `?major=N` (its versions) | `?version=X` (ONE HEAD: its size + the disk row); `profile=<id>` adds that profile's
 *  row. POST `{version}` = the download, in THE install slot (the CLI's too); DELETE = remove a build VibeSpace
 *  downloaded (its witness, nobody choosing or running it). A refusal carries its facts as `build`. */
const failBuild = (res, e) => res.status(STATUS[e && e.code] || 500).json({ error: String((e && e.message) || e), code: (e && e.code) || null, ...(e && e.build ? { build: e.build } : {}) });
router.get('/api/browser/builds/available', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, BUILDS_DOWNLOAD_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.chromeBuildsAvailable !== 'function') return res.status(503).json({ error: 'this keeper cannot download Chrome builds', code: 'unavailable' });
  const q = req.query || {};
  const lists = q.lists === 'channels' || q.lists === 'older' ? q.lists : null;
  const major = /^\d{2,4}$/.test(String(q.major || '')) ? Number(q.major) : null;
  try { res.json(await k.chromeBuildsAvailable({ lists, major, version: q.version ? String(q.version).slice(0, 40) : null, profileId: ID_RE.test(String(q.profile || '')) ? String(q.profile) : null })); } catch (e) { failBuild(res, e); }
});
router.post('/api/browser/builds/download', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, BUILDS_DOWNLOAD_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.installChromeBuild !== 'function') return res.status(503).json({ error: 'this keeper cannot download Chrome builds', code: 'unavailable' });
  try { res.json(await k.installChromeBuild({ version: String((req.body && req.body.version) || '').slice(0, 40) })); } catch (e) { failBuild(res, e); }
});
router.delete('/api/browser/builds/:version', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, BUILDS_DOWNLOAD_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.removeChromeBuild !== 'function') return res.status(503).json({ error: 'this keeper cannot remove Chrome builds', code: 'unavailable' });
  try { res.json(await k.removeChromeBuild({ version: String(req.params.version || '').slice(0, 40) })); } catch (e) { failBuild(res, e); }
});
router.post('/api/browser/attach', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try {
    const was = spellSet(k.setFor(f.browserKey));
    // the USER's attach WRITES the list (§3.3): a profile kept to other conversations gets this one added, then attached
    const r = await k.attach({ profile: req.body?.profile, browserKey: f.browserKey, sessionId: f.sessionId, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable, alias: req.body?.alias, by: 'user', act: pressOfReq(req) });
    const set = k.setFor(f.browserKey);
    if (r.created) noteChange(f, { kind: 'browser-profile', was, now: spellSet(set), handles: set.handles.map((h) => h.handle) });
    const a = attachAnswer(r); if (a.profile && notThePerson(req)) a.profile = require('../browser-profiles.js').withoutExit(a.profile);   // row B-1c15
    res.json({ ...a, ...(a.browser ? { browser: browserFor(req, a.browser) } : {}), attachments: set.attachments, handles: set.handles, defaultId: set.defaultId });
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/detach', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try {
    const was = spellSet(k.setFor(f.browserKey));
    const r = k.detach({ profile: req.body?.profile, browserKey: f.browserKey, by: 'user' }); // lane H verify r2 L8: the UI's detach is the USER's (it may end their own takeover)
    const set = k.setFor(f.browserKey);
    noteChange(f, { kind: 'browser-profile', was, now: spellSet(set), handles: set.handles.map((h) => h.handle) });
    res.json({ ...r, attachments: set.attachments, handles: set.handles, defaultId: set.defaultId });
  } catch (e) { fail(res, e); }
});
/** §3.2.5 "New persistent profile from this session's current browser" = ADOPT. Owner ruling A: the new profile is
 *  usable by ALL of the owner's conversations (`createdBy` = this one), and on rung C the conversation's own browser is
 *  STOPPED before its directory moves — its Chrome holds the lock under a mark that names the conversation, and the
 *  keeper's launch on the adopted directory would be refused `profile_locked` (never a raw kill of a used browser). */
/** verify r1 (F7, lane browser-admin): WHAT THE PICKER'S "New persistent profile…" WILL DO for this conversation — ONE
 *  answer for the dialog (GET below) and the POST, never the client's guess off `browserVariant` (rung D keeps its
 *  directory since lane browser-resume, so the dialog's guess "empty" drew a browser / machine / build the keep dropped).
 *  → `{keep:true, variant, keptOwn}` (its own kept directory becomes the profile — Chromium, this computer, the build it
 *  ran) | `{keep:false, variant}` (an EMPTY profile — the dialog's browser, machine and build are the new profile's). */
async function adoptPlanOf(f) {
  const B = require('../browser-profiles.js');
  const variant = f.session._browserVariant || null;
  const be = ctx.browserEnv?.() || null;
  if (!be) return { keep: false, variant, keptOwn: null };
  // lane browser-resume (§3.9): rung D KEEPS its directory now (the generated config names `data/browser-profiles/<key>`)
  // — adopted exactly like rung C's; only the conversation's OWN kept directory (named by its key), never a directory a
  // pin-era config still names (a registered profile's: clearPinnedDir's class)
  const keptOwn = variant === B.VARIANTS.D && typeof be.scratchDirFor === 'function' ? await (async () => { const d = await be.resolvedProfileDir(f.browserKey); return d && B.sameDir(d, be.scratchDirFor(f.browserKey)) ? d : null; })() : null;   // row B-f36a: a disk that does not answer throws: never «it keeps none»
  return { keep: variant === B.VARIANTS.C || !!keptOwn, variant, keptOwn };
}
/** verify r1 (F7): a kept directory is adopted AS IT IS — another browser / machine / port / build cannot be it (refused by
 *  name, nothing moves; the dialog draws the keep form off the GET — this is the belt for a form drawn before it). */
function adoptKeepRefusal(body) {
  const b = body || {};
  const asks = [];
  if (b.provider != null && String(b.provider) !== require('../browser-profiles.js').DEFAULT_PROVIDER) asks.push('browser');
  if (b.host != null && !LOCAL.has(String(b.host))) asks.push('machine');
  if (b.cdpPort != null) asks.push('port');
  const c = require('../browser-builds.js').normalizeBrowserChoice(b.browser);
  if (b.browser != null && !(c && c.kind === 'default')) asks.push('build');
  if (!asks.length) return null;
  return { code: 'adopt_keeps_browser', asks, error: `this conversation's browser is kept with its logins, so the profile made from it is that browser as it is — Chromium on this computer, the build it ran (asked for another: ${asks.join(', ')}); create it without them and use Change build… afterwards, or make an empty profile from the Agent browser panel` };
}
router.get('/api/browser/adopt', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, ADOPT_IS_USERS)) return; // verify r3 (Y4): the dialog's door is the user's
  const f = sessionFacts(String(req.query?.sessionId || ''));
  if (!f) return res.status(404).json({ error: 'no such live session', code: 'not-found' });
  try {
    const plan = f.browserKey ? await adoptPlanOf(f) : { keep: false, variant: f.session._browserVariant || null }; // no key yet ⇒ no directory of its own
    res.json({ keep: !!plan.keep, variant: plan.variant || null });
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/adopt', async (req, res) => {
  // verify r3 (Y4): the WHOLE route is the user's — verify r1 (F6) refused an agent token only when the body carried a
  // who-list or a build, so a bare {sessionId, label} from an agent's token (an auth-off instance answers every cookie
  // route) moved a conversation's KEPT browser — its own, or by naming another session's id ANOTHER conversation's, with
  // the logins the user completed there — into a profile every conversation may use (reproduced: 200, the directory
  // gone); an agent's own door for a folder of its own is `new --adopt` (/api/agent/browser/new)
  if (refuseAgentBearer(req, res, ADOPT_IS_USERS)) return;
  // verify r1 (F7): the body's `host` is the NEW (empty) profile's machine — judged by the create's own verdict below; the
  // kept directory's adopt refuses it by name (never "browser profiles are local-only" for a machine that is paired)
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  const B = require('../browser-profiles.js');
  try {
    // lane browser-admin: the picker's "New persistent profile…" rows open THE New profile… dialog — its "Who can use it"
    // (and, for an EMPTY profile, its provider / machine) ride this body; resolved before anything moves
    const u = await resolveUseRows(req.body?.use);
    if (!u.ok) return res.status(u.status).json(u.body);
    const useOpts = u.use ? { use: u.use, knownKeys: u.knownKeys } : {};
    const variant = f.session._browserVariant || null;
    const be = ctx.browserEnv?.() || null;
    let profile, adopted = false, note;
    const all = { owner: { kind: 'instance', id: null }, createdBy: f.browserKey };
    const plan = await adoptPlanOf(f), keptOwn = plan.keptOwn; // verify r1 (F7): THE plan the dialog's GET answered
    // verify r2 (B4): …and still the plan the dialog DREW — the conversation's rung can change while the dialog is open (a
    // respawn, a pin from before owner ruling A put back): the form it names is re-judged here and a changed one refused by
    // name, nothing moved — never an empty profile for "keeps its logins", never the conversation's kept browser taken (its
    // directory moved, its browser stopped, its logins every conversation's) for "a new, empty profile"
    const form = req.body && (req.body.form === 'keep' || req.body.form === 'empty') ? req.body.form : null;
    if (form && (form === 'keep') !== !!(plan.keep && be)) return res.status(409).json({ code: 'adopt_form_changed', form, now: plan.keep && be ? 'keep' : 'empty', error: `this conversation's browser ${plan.keep && be ? 'now keeps its own directory (its logins would become the profile)' : 'no longer keeps a directory of its own (the profile would be a new, empty one)'} — not what the dialog showed; nothing was created — open "New persistent profile…" again` });
    // (rows B-1c15, B-5418) one that this very conversation, for which it is made, could not use: a paired computer leaves it out, or the list that is sent with it does. Asked what the pick below asks, BEFORE anything is made or moved: by then a profile stood that nobody was told of, and whose name was taken
    pickRefused(k, { label: req.body?.label, exitVia: plan.keep && be ? null : req.body?.exitVia, ...useOpts }, f);
    if (plan.keep && be) {
      const kr = adoptKeepRefusal(req.body); // verify r1 (F7): the dialog's browser / machine / build are never dropped in silence
      if (kr) return res.status(409).json({ error: kr.error, code: kr.code, asks: kr.asks });
      // the symlink's target IS the browserKey-named scratch directory (rung C); rung D's config names the same directory
      const dir = keptOwn || await be.resolvedProfileDir(f.browserKey);
      if (!dir) throw Object.assign(new Error('this session\'s browser directory could not be read back off its indirection'), { code: 'adopt_failed' });
      if (typeof k.stopEphemeralOf === 'function') { try { await k.stopEphemeralOf(f.browserKey); } catch (e) { console.warn(`[browser] ${f.browserKey}: its own browser did not stop before the adopt — ${e && e.message}`); } }
      // lane lg-store-writes (the moved2 cure 2's hunt (4)): the folder moves and the kept entry ends once the new record is ON DISK
      // (the keeper's step, `onMoved`) — never before; the answer below waits for it a bounded time
      profile = k.adoptScratch({ label: req.body?.label, scratchDir: dir, ...all, ...useOpts, onMoved: () => { try { k.keptStore?.()?.adopted?.(f.browserKey); } catch (e) { console.warn(`[browser] ${f.browserKey}: its kept entry was not ended after the adopt — ${e && e.message}`); } } }); // lane browser-resume: its directory is the profile's now
      adopted = true;
      note = 'the login that exists in this browser right now is kept: its directory was moved under ~/.agent-browser/ and registered — every conversation of yours can use it';
    } else {
      // rung D with keeping off / a fenced one (no directory of its own), N, none, H:
      // the honest form is an EMPTY profile, said plainly (§3.2.5)
      const { sessionId: _s, use: _u, label: _l, form: _f, ...fields } = req.body || {}; // (verify r2: `form` is the dialog's, never a profile field)
      profile = k.createProfile({ ...fields, label: req.body?.label }, { ...all, ...useOpts });
      note = 'this session\'s browser had no directory of its own to adopt (rung ' + (variant || 'none') + '), so an EMPTY persistent profile was created — the login you just completed was NOT saved; the next browser command opens the new profile and you log in once more';
    }
    const pin = pinAnswer(k, f, profile.id, { by: 'user' });
    // the answer waits a bounded time for the record and its pin to LAND (never «registered» for what is only queued): landed =
    // done (an adopt whose move failed at the landing is refused by name); not yet = said by its code — it finishes by itself
    const L = typeof k.whenLanded === 'function' ? await k.whenLanded(replyWait(res)) : { landed: true };
    if (L.landed && profile.landing) { const a = await profile.landing; if (a && a.value && a.value.moved === false) return res.status(409).json({ code: 'adopt_failed', error: a.value.error }); }
    res.json({ profile, adopted, note, ...pin, ...(L.landed ? {} : FINISHES) });
  } catch (e) { fail(res, e); }
});
/** §3.8 layer ③'s one-click nudge: the USER asks that the agent be reminded
 *  of its pinned profile. ZERO-SPEND by construction — it queues the same
 *  typed `browser-profile` notice a pin/attach does, which rides the user's
 *  own next message (the billed 'wake it now' path is a later, OFF-by-default
 *  producer under its own declared reason). Refused when there is nothing to
 *  remind about, so a click never queues an empty sentence. */
router.post('/api/browser/nudge', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try {
    const active = f.session._browserProfileActive === undefined ? null : f.session._browserProfileActive;
    const pinned = f.session._browserProfileId || '';
    if (active === null) return res.status(409).json({ error: 'the agent has not used its browser yet — there is nothing to remind it of', code: 'nothing-to-remind' });
    if ((active || '') === pinned) return res.status(409).json({ error: 'the agent is already on the pinned profile', code: 'nothing-to-remind' });
    const label = (id) => (id ? (k.profile(id)?.label || id) : '');
    const set = k.setFor(f.browserKey);
    noteChange(f, { kind: 'browser-profile', was: label(active), now: label(pinned), handles: set.handles.map((h) => h.handle) });
    res.json({ queued: true, was: label(active) || 'ephemeral (no profile)', now: label(pinned) || 'ephemeral (no profile)', rides: 'your next message (no billed turn)' });
  } catch (e) { fail(res, e); }
});
router.get('/api/browser/session/:sessionId', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.params.sessionId || ''))); if (!f) return;
  // MULTIVIEW §4: + the helpers' WITNESSED names (handle → its Task's description) — the strip's list is browser-stream.browserListFor over this one answer
  // lane jobs-browser: a job's window is listed as the conversation's helper row, named "Job: <name>" — the NAME read live
  // off the jobs store here (never persisted with the browsing; a cleared or gone job shows its id)
  try {
    const st = k.statusFor(f.browserKey);
    const jobNames = {};
    const jm = typeof ctx.getJobs === 'function' ? ctx.getJobs() : null;
    const nameOf = require('../job-model.js').labelVia(jm);   // the NAME through the engine's ONE accessor (lane job-notify-user r5)
    for (const c of (st.children || [])) if (c && c.job) { const j = jm && jm.jobs && typeof jm.jobs.get === 'function' ? jm.jobs.get(c.job) : null; jobNames[c.handle] = (j && !j.clearedAt && nameOf(j).trim().slice(0, 40)) || String(c.job); }
    if (notThePerson(req)) st.leases = (st.leases || []).map((l) => (l && l.browser ? { ...l, browser: browserFor(req, l.browser) } : l));   // row B-1c15: the road of each browser names the computer
    res.json({ ...st, helperNames: require('../server/browser-helpers.js').namesOf(f.session), jobNames, backend: f.session.backend || null });
  } catch (e) { fail(res, e); }
});
/** lane browser-resume (§3.9, the owner's ruling 1): THE KEPT BROWSERS — a conversation's own browser's logins directory +
 *  its tabs after the browser stopped. The user's rows (the Agent browser panel's "Kept browsers"): cookie only — an
 *  agent's own session / job token is refused `agent_forbidden` (the rows carry every conversation's tab titles and
 *  urls). Forget = the user's act: the entry and its directory go; a running browser is refused `kept_live`. */
const KEPT_IS_USERS = 'the kept browsers are the user\'s to see and forget — an agent token may not read or remove them';
router.get('/api/browser/kept', (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, KEPT_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  const ks = typeof k.keptStore === 'function' ? k.keptStore() : null;
  if (!ks) return res.status(503).json({ error: 'kept browsers are not available on this server', code: 'unavailable' });
  try { const h = typeof ks.heldFacts === 'function' ? ks.heldFacts() : null; res.json({ kept: ks.list(), limits: ks.limits(), sweep: ks.lastSweep(), ...(h ? { unread: ks.heldWords(), code: 'kept_unread' } : {}) }); } catch (e) { fail(res, e); }   // r3585: held — an empty list is unread, said
});
router.delete('/api/browser/kept/:browserKey', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, KEPT_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  const ks = typeof k.keptStore === 'function' ? k.keptStore() : null;
  if (!ks) return res.status(503).json({ error: 'kept browsers are not available on this server', code: 'unavailable' });
  const bk = String(req.params.browserKey || '');
  if (!require('../browser-profiles.js').isBrowserKey(bk)) return res.status(400).json({ error: 'not a browser key', code: 'bad-request' });
  try { res.json(await ks.forget(bk)); } catch (e) { fail(res, e); }
});
/** lane browser-resume B (§3.9, the owner's ruling 2): RESUME and "HAND BACK AND CONTINUE" — the user's acts (cookie only;
 *  an agent's own token is refused `agent_forbidden` — its twin is `POST /api/agent/browser/resume`, for its OWN browser).
 *  The browser is resolved INSIDE the session's own list (`ref`: the conversation's own `~ephemeral`, or an attachment it
 *  holds) — never a bare profile id or key from the client. */
const RESUME_IS_USERS = 'resuming a conversation\'s browser from here is the user\'s act — the agent runs `vibespace-browser resume` for its own';
const HANDBACK_IS_USERS = 'handing the browser back is the user\'s act — an agent token may not do it';
/** One Resume of `ref` in the session `f` → the answer object, or a refusal thrown by name. */
async function resumeRow(k, f, ref, act) {   // `act` (row B-1bcc): the person whose press it is
  const S = require('../browser-stream.js');
  const B = require('../browser-profiles.js');
  const r0 = String(ref || '').trim() || S.EPHEMERAL_REF;
  if (r0 === S.EPHEMERAL_REF) {
    const pairs = managedPairs(f);
    if (!pairs) throw Object.assign(new Error('this conversation\'s browser is not one VibeSpace runs here (the shared browser, or a session on another machine) — nothing is kept to resume'), { code: 'not_kept' });
    const r = await k.resumeFor({ browserKey: f.browserKey, sessionId: f.sessionId, envPairs: pairs, sessionName: sessionNameOf(f), variant: f.session._browserVariant || null, by: 'user' });
    const kept = r.kept || null;
    return { ok: true, ref: r0, resumed: !r.already, already: !!r.already, restored: kept && kept.kind === 'restored' ? kept.opened : 0, skipped: kept && Array.isArray(kept.skipped) ? kept.skipped : [], current: kept && kept.current ? kept.current : null };
  }
  if (r0.startsWith('~child:') || B.isChildKey(r0)) throw Object.assign(new Error('a helper\'s browser is not kept — only the conversation\'s own browser can be resumed'), { code: 'child_not_kept' });
  const rows = S.browserListFor({ ...k.statusFor(f.browserKey), helperNames: {} });
  const row = rows.find((x) => x.ref === r0 && x.kind === 'attachment');
  if (!row) throw Object.assign(new Error('that browser is not one of this session\'s'), { code: 'not-found' });
  if (typeof k.humanOf === 'function' && k.humanOf(row.profileId)) return { ok: true, ref: r0, resumed: false, already: true, restored: 0, skipped: [], current: null };
  const r = await k.resumeAttachment({ profileId: row.profileId, browserKey: f.browserKey, sessionId: f.sessionId, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable, act });
  return { ok: true, ref: r0, resumed: !r.already, already: !!r.already, restored: r.reopened && r.reopened.ok ? 1 : 0, skipped: r.reopened && !r.reopened.ok ? [{ url: r.reopened.url, why: r.reopened.why }] : [], current: r.reopened && r.reopened.ok ? { url: r.reopened.url, title: '' } : null };
}
router.post('/api/browser/session/:sessionId/resume', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, RESUME_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.params.sessionId || ''))); if (!f) return;
  try { res.json(await resumeRow(k, f, req.body?.ref, pressOfReq(req))); } catch (e) { fail(res, e); }
});
/** The Agent browser panel's kept row: its Resume names the KEY (the row is the kept entry) — resolved here to the ONE live
 *  session that carries it (a stopped conversation: `no_live_session` by name — the row draws words, never a dead button). */
router.post('/api/browser/kept/:browserKey/resume', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, RESUME_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  const B = require('../browser-profiles.js');
  const bk = String(req.params.browserKey || '');
  if (!B.isBrowserKey(bk)) return res.status(400).json({ error: 'not a browser key', code: 'bad-request' });
  let sid = null;
  for (const [id, s] of (ctx?.activeSessions || new Map())) if (s && s._browserKey === bk && !(s.hostId || s.host)) { sid = id; break; }
  if (!sid) return res.status(409).json({ error: 'the conversation is not running — resume the conversation, then its browser', code: 'no_live_session' });
  const f = await needKey(res, sessionFacts(sid)); if (!f) return;
  try { res.json({ ...(await resumeRow(k, f, require('../browser-stream.js').EPHEMERAL_REF)), sessionId: sid }); } catch (e) { fail(res, e); }
});
/** "Hand back and continue…": the user's one-line note + the tabs ride the conversation's NEXT turn (the stash; nothing is
 *  delivered, nothing billed); a takeover of that browser ends (cause `continue`); its next command runs in the SAME
 *  browser and is told which tab is current. */
router.post('/api/browser/session/:sessionId/hand-back', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, HANDBACK_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.params.sessionId || ''))); if (!f) return;
  const S = require('../browser-stream.js');
  const ref = String(req.body?.ref || '').trim() || S.EPHEMERAL_REF;
  const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 4000) : '';
  if (typeof ctx?.continueHandBack !== 'function') return res.status(503).json({ error: 'handing the browser back for the next turn is not available on this server', code: 'unavailable' });
  try {
    let profileId = null;
    if (ref !== S.EPHEMERAL_REF) {
      const row = S.browserListFor({ ...k.statusFor(f.browserKey), helperNames: {} }).find((x) => x.ref === ref);
      if (!row || row.kind !== 'attachment') return res.status(403).json({ error: 'hand back a helper\'s browser from its own view — only this conversation\'s own browser or one it holds here', code: 'not_yours' });
      profileId = row.profileId;
    }
    const r = await ctx.continueHandBack({ sessionId: f.sessionId, browserKey: f.browserKey, profileId, note });
    if (!r || !r.ok) return failVerdict(res, r || { code: 'unavailable', error: 'no answer' });
    res.json({ ok: true, id: r.id, stashed: r.stashed, durable: r.durable, carded: r.carded, tabs: r.tabs, tookOver: r.tookOver, ...(r.why ? { why: r.why } : {}) });
  } catch (e) { fail(res, e); }
});
/** MULTIVIEW D4: THIS conversation's per-conversation browser cap — a USER act
 *  (the strip's `own/cap` chip, Session Properties). `cap` 1..6, or null = back
 *  to the default (Task Group > instance setting > 3). Kept per conversation
 *  (a resume keeps it), copied to the session meta, re-published live. */
router.post('/api/browser/cap', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try {
    const r = k.setCap(f.browserKey, req.body?.cap === undefined ? null : req.body.cap);
    f.session._browserCap = r.explicit;
    try { ctx.persistCap?.(f.session, r.explicit); } catch (e) { console.warn('[browser] cap not persisted — ' + (e && e.message)); }
    try { ctx.onLiveFactsChanged?.(f.sessionId, f.session); } catch { /* optional */ }
    answerKept(k, res, r);
  } catch (e) { fail(res, e); }
});
/** MULTIVIEW D4 / B-325a: stop ONE of this session's own browsers from the chip's
 *  list — its ephemeral browser, a helper's, or an attachment NO other
 *  conversation holds (a shared profile is refused `shared`: detach instead).
 *  The ref is resolved inside THIS session's list, never a bare profile id. */
router.post('/api/browser/session/:sessionId/stop', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.params.sessionId || ''))); if (!f) return;
  const S = require('../browser-stream.js');
  const ref = String(req.body?.ref || '').trim();
  try {
    const rows = S.browserListFor({ ...k.statusFor(f.browserKey), helperNames: {} });
    const row = rows.find((r) => r.ref === ref);
    if (!row) return res.status(404).json({ error: 'that browser is not one of this session\'s', code: 'not-found' });
    if (!row.profileId) return res.status(409).json({ error: 'that browser has not started', code: 'browser_released' });
    if (row.kind === 'attachment' && row.owners > 0) return res.status(409).json({ error: `this profile's browser is shared with ${row.owners} other conversation${row.owners === 1 ? '' : 's'} — detach it instead`, code: 'shared' });
    // BROWSE YOURSELF verify r2 (KILL CLASS): the USER browses this profile himself — a conversation's strip never stops HIS
    // page (reproduced: this route stopped the browser under his window, naming nobody); only Quit in his own window or the
    // panel row's Stop end it, both naming him. Refused by name, like `shared`
    if (row.profileId && typeof k.humanOf === 'function' && k.humanOf(row.profileId)) return res.status(409).json({ error: require('../browser-human.js').humanRefusalText('browsing_yourself', { label: row.label, act: 'stop' }), code: 'browsing_yourself' });
    res.json({ ref, browser: browserFor(req, await k.stop(row.profileId, { why: 'user', act: pressOfReq(req) })) });
  } catch (e) { fail(res, e); }
});
/** lane browser-stuck (the brief's step 4): the user's RESTART of a page that does not respond (the live view's banner, the
 *  chip) — a human act, never automatic (keepers report, never kill a used session). The same row resolution and the
 *  same `shared` refusal as the Stop above; a named profile is started again at once (its leases stay), a conversation's
 *  own browser is stopped and its agent's next command starts it fresh. */
router.post('/api/browser/session/:sessionId/restart', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, RESTART_IS_USERS)) return; // verify r2: the user's act
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.params.sessionId || ''))); if (!f) return;
  const S = require('../browser-stream.js');
  const ref = String(req.body?.ref || '').trim();
  try {
    const rows = S.browserListFor({ ...k.statusFor(f.browserKey), helperNames: {} });
    const row = rows.find((r) => r.ref === ref);
    if (!row) return res.status(404).json({ error: 'that browser is not one of this session\'s', code: 'not-found' });
    if (!row.profileId) return res.status(409).json({ error: 'that browser has not started', code: 'browser_released' });
    // lane browser-unresponsive: a browser judged HUNG is restarted even when shared — its other conversations are refused
    // anyway, and THE recovery tells each of them by a card (the user's act; the browsing-yourself rule first)
    { const hb = typeof k.browserOf === 'function' ? k.browserOf(row.profileId) : null; if (hb && hb.unresponsive && typeof k.restartProfile === 'function' && !(typeof k.humanOf === 'function' && k.humanOf(row.profileId))) { const browser = await k.restartProfile(row.profileId, { by: 'user', act: pressOfReq(req) }); return res.json({ ref, restarted: true, browser, note: 'started again — logins in the profile stay; every conversation on it was told' }); } }
    if (row.kind === 'attachment' && row.owners > 0) return res.status(409).json({ error: `this profile's browser is shared with ${row.owners} other conversation${row.owners === 1 ? '' : 's'} — restarting it would close their tabs too; stop it from the Agent browser panel if that is what you want`, code: 'shared' });
    // the .197 integration (browse-yourself × browser-stuck): never a stop under HIS page (the Stop route's own rule)
    if (typeof k.humanOf === 'function' && k.humanOf(row.profileId)) return res.status(409).json({ error: require('../browser-human.js').humanRefusalText('browsing_yourself', { label: row.label, act: 'restart' }), code: 'browsing_yourself' });
    const p = k.profile(row.profileId);
    if (typeof k.startsAgain === 'function') k.startsAgain(row.profileId);   // row B-a756: its stop is no closing, so a command that is on its way may open it again
    await k.stop(row.profileId, { why: 'user', act: pressOfReq(req) });
    let browser = null;
    if (p && !p.ephemeral) browser = await k.start(row.profileId, { why: 'restarted by the user (the page was not responding)', act: pressOfReq(req) });
    res.json({ ref, restarted: !!browser, browser, note: browser ? 'started again — its tabs open fresh; a login in the profile stays' : 'stopped — the agent\'s next browser command starts it fresh' });
  } catch (e) { fail(res, e); }
});
/** P3 (§4.3): hand a taken-over browser back from OUTSIDE the live view — the
 *  card's "Hand back" / Session Properties. An EXPLICIT handback: the keeper
 *  flips the lease and the announcer delivers through the gated ladder. */
router.post('/api/browser/handback', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, HANDBACK_IS_USERS)) return;   // lane owner-press-attended: an attended door — every bearer refused
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try {
    let t = inputTargetFor(k, f, req.body?.profile);
    if (!t.ok) return failVerdict(res, t);
    // no named target and nothing taken on the default: hand back whichever of this conversation's browsers IS taken
    if (!req.body?.profile && !(k.inputStateFor(f.browserKey, t.profileId).input === 'user')) { const held = k.inputsFor(f.browserKey).find((s) => s.input === 'user'); if (held) t = { ok: true, profileId: held.profileId }; }
    // r6 A-F9: `expectWakes` = the count the pressing surface SHOWED (checked by the keeper; absent = not checked)
    const r = k.handback({ browserKey: f.browserKey, profileId: t.profileId, viewerId: null, cause: 'explicit', url: '', sessionId: f.sessionId, ...(Number.isInteger(req.body?.expectWakes) ? { expectWakes: req.body.expectWakes } : {}), pressed: pressOf(req) });   // r2: the person's PRESS (attended only with it)
    if (!r.ok) return failVerdict(res, r);
    res.json({ ok: true, cause: r.cause, heldMs: r.heldMs, profileId: t.profileId, input: k.inputSummaryFor(f.browserKey) });
  } catch (e) { fail(res, e); }
});
/** lane browser-takeover-queue: THE QUEUE — every open takeover request the owner may see (the live view's rule: the
 *  conversation still holds that browser), keyed rows the Agent browser window patches in place; an agent's bearer 403. */
const TAKEOVERS_ARE_USERS = 'the takeover queue is the person\'s — an agent reads its own request with `vibespace-browser ask-human --status`';
router.get('/api/browser/takeovers', (req, res) => {
  if (refuseAgentBearer(req, res, TAKEOVERS_ARE_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  try { const dmg = typeof k.takeoversDamaged === 'function' ? k.takeoversDamaged() : null; res.json({ requests: typeof k.takeoverRequests === 'function' ? k.takeoverRequests({ viewer: { kind: 'owner' } }) : [], ...(dmg ? { damaged: dmg } : {}) }); } catch (e) { fail(res, e); }   // r3261: held ⇒ 503 takeovers_unread; a torn queue lifted empty says so
});
/** The person's Done / Hand back on a request: TAKEN ⇒ the explicit handback of its lease (the keeper moves the request to
 *  done in the same event; the handback's ONE delivery names it); WAITING ⇒ resolved `done` (the announcer tells the agent once). */
// B-574d «browser-stores» 8/8 (lane nl-migrations, 主开发 r5101): a person's Done answers AFTER the takeover queue landed (the keeper
// hands it to the store writer) — on the writer's synchronous answer road (also at the hub's stop). The act is in effect before that
// (the request closed, the lease handed back), so a landing that failed is never a false refusal: the answer carries notOnDisk (the
// tree's words for it, as the share acts' and the jobs'), said by the keeper; a keeper without the road answers as before
const doneAnswer = (res, k, body) => {
  if (typeof k.requestsAnswer !== 'function') return res.json(body);
  k.requestsAnswer((ok) => { try { require('../store-writer.js').identityAtExit(res); res.json(ok ? body : { ...body, notOnDisk: true }); } catch { /* the answer could not go out */ } });
};
router.post('/api/browser/takeovers/:id/done', (req, res) => {
  if (refuseAgentBearer(req, res, TAKEOVERS_ARE_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  try {
    const TQ = require('../browser-takeover-request.js');
    const id = String(req.params.id || '');
    if (!TQ.ID_RE.test(id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
    const rec = k.takeoverRequest(id);
    if (!rec) return res.status(404).json({ error: `no takeover request ${id}`, code: 'not_found' });
    if (!TQ.isOpen(rec)) return res.status(409).json({ error: `that request is already ${rec.state}`, code: 'closed', request: TQ.viewOf(rec) });
    if (rec.state === 'taken' && k.inputStateFor(rec.browserKey, rec.profileId).input === 'user') {
      const r = k.handback({ browserKey: rec.browserKey, profileId: rec.profileId, viewerId: null, cause: 'explicit', url: '', sessionId: rec.sessionId || null, pressed: pressOf(req) });
      if (!r.ok) return failVerdict(res, r);
      return doneAnswer(res, k, { ok: true, how: 'handback', request: TQ.viewOf(k.takeoverRequest(id)) });
    }
    const r = k.resolveTakeoverRequest(id, 'done', { pressed: pressOf(req) });
    if (!r.ok) return failVerdict(res, r);
    doneAnswer(res, k, { ok: true, how: 'done', request: TQ.viewOf(r.request) });
  } catch (e) { fail(res, e); }
});
/** P3 (§4.3): answer a pending --confirm-actions confirmation from the
 *  conversation's side (the inbox item / Session Properties); the live view's
 *  card uses the stream's `confirm` verb — both end in the keeper. */
router.post('/api/browser/confirm', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try {
    const t = inputTargetFor(k, f, req.body?.profile);
    if (!t.ok) return failVerdict(res, t);
    // r6 A-F8: `shown` = the digest of the card the answer was pressed on (a Confirm without it, or with another, runs nothing)
    const r = await k.answerConfirmation({ browserKey: f.browserKey, profileId: t.profileId, id: req.body?.id, decision: req.body?.decision, envPairs: Array.isArray(f.session._browserEnv) ? f.session._browserEnv : null, shown: typeof req.body?.shown === 'string' ? req.body.shown.slice(0, 40) : undefined });
    if (!r.ok) return failVerdict(res, r);
    res.json({ ok: true, id: r.id, decision: r.decision, pending: k.pendingAllFor(f.browserKey) });
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/pin', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  const f = await needKey(res, sessionFacts(String(req.body?.sessionId || ''))); if (!f) return;
  try { answerKept(k, res, pinAnswer(k, f, req.body?.profile, { by: 'user' })); } catch (e) { fail(res, e); }
});
// ── P4 second half (§7.4): the live backend switch, blocked claims, per-site memory ──
/** The profile a switch names: an id, a label, or (with a session) one of its handles. */
function profileRefFor(k, ref, f = null) {
  const r = String(ref || '').trim();
  if (!r) return null;
  let p = k.profileByRef(r);
  if ((!p || p.ambiguous) && f && f.browserKey) { const a = k.setFor(f.browserKey).attachments.find((x) => x.alias === r); if (a) p = k.profile(a.profileId); }
  if (p && p.ambiguous) throw Object.assign(new Error(`"${r}" names ${p.ambiguous.length} profiles — use the id`), { code: 'ambiguous' });
  return p || null;
}
/** A proposal goes to the "For you" inbox when a session is known to file it under (never a billed turn). */
function fileProposal(f, r, { by }) {
  if (!f || !f.session) return false;
  try { ctx.propose?.(f.sessionId, f.session, { text: `Browser backend: ${r.text}`, detail: `${by === 'agent' ? 'The agent proposes to ' : 'Proposed: '}${r.text}. ${r.detail}`, by }); return true; }
  catch (e) { console.warn('[browser] proposal not filed — ' + (e && e.message)); return false; }
}
router.get('/api/browser/switcher', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try {
    const p = profileRefFor(k, req.query.profile);
    if (!p) return res.status(404).json({ error: `no profile ${req.query.profile || ''}`, code: 'not-found' });
    res.json(k.switcherView(p.id));
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/switch', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try {
    const f = req.body?.sessionId ? sessionFacts(String(req.body.sessionId)) : null;
    const p = profileRefFor(k, req.body?.profile, f);
    if (!p) return res.status(404).json({ error: `no profile ${req.body?.profile || ''}`, code: 'not-found' });
    const r = await k.switchBackend({ profileId: p.id, target: req.body?.provider, by: { kind: 'user' }, act: pressOfReq(req), browserKey: f ? f.browserKey : null, sessionId: f ? f.sessionId : null, confirmDowngrade: req.body?.confirmDowngrade === true, makeDefault: req.body?.makeDefault === true });
    if (r.mode === 'proposal') return res.json({ ...r, filed: fileProposal(f, r, { by: 'user' }) });
    res.json({ ...r, browser: browserFor(req, r.browser) });   // 主开发 r15943 (e): as every road that hands a record to an asker who may not be the person
  } catch (e) { fail(res, e); }
});
// ── lane browser-propose step 3: THE PROPOSAL — the USER's Approve / Reject (owner-only: an agent's bearer is refused by
// name here, and the PURE step refuses any actor but the user). Approve runs EXACTLY the proposal's frozen fields: the
// body names the digest of the card that was pressed (`shown`); another one ⇒ 409 proposal_changed, nothing runs ──
const PROPOSAL_ID_RE = /^(?:bl|sr|pk)-[0-9a-f]{8}$/; // lane passkey-store-core: + a passkey card (`pk-…`, the dialog watch's own — register / sign-in) // lane site-reset: + a site-reset proposal (`sr-…`) — the same routes
const PROPOSAL_IS_USERS = 'approving or rejecting a browser proposal is the user\'s act — an agent token may not do it; tell the user a card waits for their Approve';
function proposalsOr503(res) { const p = ctx?.proposals || null; if (!p) res.status(503).json({ error: 'browser proposals are not available on this server', code: 'unavailable' }); return p; }
router.get('/api/browser/proposals/:id', (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, PROPOSAL_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!PROPOSAL_ID_RE.test(String(req.params.id || ''))) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  const e = typeof k.proposalEntry === 'function' ? k.proposalEntry(req.params.id) : null;
  if (!e) return res.status(404).json({ error: `no proposal ${req.params.id}`, code: 'not-found' });
  res.json({ proposal: require('../browser-switch.js').proposalCardBlock(e) });
});
router.post('/api/browser/proposals/:id/approve', (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, PROPOSAL_IS_USERS)) return;
  const pr = proposalsOr503(res); if (!pr) return;
  if (!PROPOSAL_ID_RE.test(String(req.params.id || ''))) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  const shown = typeof req.body?.shown === 'string' ? req.body.shown.slice(0, 40) : null;
  if (!shown) return res.status(400).json({ error: 'an Approve names the card it was pressed on (`shown`)', code: 'shown_required' });
  if (String(req.params.id).startsWith('pk-')) return passkeyAnswer(req, res, typeof req.body?.choice === 'string' ? req.body.choice : 'once', shown); // lane passkey-store-core
  // lane owner-press-attended r3: the person's Approve is ATTENDED — its PRESS rides the run to the agent's tell
  // (browser-propose run → tell → browser-handback tellProposal → viaLadder's browser-handback); acceptance r2 measured
  // r2's press-less tell as the gated browser-handback-idle, refused at a full hour cap and called «nobody pressed»
  const press = pressOf(req);
  try { const r = pr.approve(req.params.id, { shown, by: 'user', pressed: press, act: pressOfReq(req) }); if (!r.ok) return failVerdict(res, r); res.json(r); } catch (e) { fail(res, e); }
});
router.post('/api/browser/proposals/:id/reject', (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, PROPOSAL_IS_USERS)) return;
  const pr = proposalsOr503(res); if (!pr) return;
  if (!PROPOSAL_ID_RE.test(String(req.params.id || ''))) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (String(req.params.id).startsWith('pk-')) return passkeyAnswer(req, res, 'no', null); // lane passkey-store-core
  try { const r = pr.reject(req.params.id, { by: 'user' }); if (!r.ok) return failVerdict(res, r); answerKept((ctx && ctx.keeper) || {}, res, r); } catch (e) { fail(res, e); }
});
/** lane passkey-store-core: THE OWNER's answer on a passkey card — register: allow once (a 10-min one-time grant) | no;
 *  sign-in: once | always | no | never (always / never remembered on the key). Only the person's session reaches here. */
function passkeyAnswer(req, res, choice, shown) {
  const D = ctx.dialogs;
  if (!D || typeof D.answerPasskey !== 'function') return res.status(503).json({ error: 'VibeSpace keeps no passkeys on this server', code: 'unavailable' });
  const r = D.answerPasskey(req.params.id, { choice, shown });
  if (!r.ok) return res.status(r.code === 'not-found' ? 404 : r.code === 'bad-request' ? 400 : 409).json({ error: r.error, code: r.code });
  res.json({ ok: true, proposal: r.proposal });
}
/** lane browser-surfaces: THE OWNER's Approve / Reject on a browser prompt's For-you card (`action.type: 'browser-surface'`) — Approve
 *  presses the prompt's first answer that needs no typing, Reject its dismiss; the body names the digest of the card that was
 *  pressed (`shown`): a prompt that changed since ⇒ 409 surface_changed, nothing answered. Only the person's session reaches here. */
const SURFACE_IS_USERS = 'answering a browser prompt from the For-you tray is the user\'s act — an agent answers its own browser\'s prompts with vibespace-browser answer';
/** lane browser-login: the owner's SAVE-LOGIN card (a person signed in by hand in a live-view takeover — a submission the agent
 *  did not make): Save / Update ⇒ the logins module's ONE writer, Not now ⇒ forgotten. A person's act: an agent's bearer is
 *  refused; the card's `shown` digest must be the card as it stands (else card_changed, nothing written). */
const SAVE_LOGIN_IS_USERS = 'saving a login from the For-you tray is the user\'s act — an agent\'s own registrations are saved by the vault itself';
router.post('/api/browser/logins/cards/:id/:verb', (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, SAVE_LOGIN_IS_USERS)) return;
  const L = ctx.logins;
  const verb = String(req.params.verb || '');
  if (!['approve', 'reject'].includes(verb)) return res.status(404).json({ error: 'approve | reject', code: 'not-found' });
  if (!L || typeof L.answerCard !== 'function') return res.status(503).json({ error: 'VibeSpace keeps no web logins on this server', code: 'unavailable' });
  const shown = typeof req.body?.shown === 'string' ? req.body.shown.slice(0, 40) : null;
  if (!shown) return res.status(400).json({ error: 'an answer names the card it was pressed on (`shown`)', code: 'shown_required' });
  const r = L.answerCard(String(req.params.id || '').slice(0, 40), { approve: verb === 'approve', shown });
  if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code });
  res.json({ ok: true, saved: !!r.saved, updated: !!r.updated, confirmed: !!r.confirmed, discarded: !!r.discarded });
});
router.post('/api/browser/surfaces/:id/:verb', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, SURFACE_IS_USERS)) return;
  const D = ctx.dialogs;
  const verb = String(req.params.verb || '');
  if (!['approve', 'reject'].includes(verb)) return res.status(404).json({ error: 'approve | reject', code: 'not-found' });
  if (!D || typeof D.surfaceById !== 'function') return res.status(503).json({ error: 'VibeSpace does not answer browser prompts on this server', code: 'unavailable' });
  const shown = typeof req.body?.shown === 'string' ? req.body.shown.slice(0, 40) : null;
  if (!shown) return res.status(400).json({ error: 'an answer names the card it was pressed on (`shown`)', code: 'shown_required' });
  const hit = D.surfaceById(String(req.params.id || '').slice(0, 80));
  if (!hit) return res.status(409).json({ error: 'that browser prompt is no longer open', code: 'no_dialog' });
  const SF = require('../browser-surfaces.js');
  const a = verb === 'approve' ? SF.approveOf(hit.block) : (hit.block.answers || []).find((x) => x.kind === 'dismiss');
  if (!a) return res.status(409).json({ error: verb === 'approve' ? 'that prompt has no answer the card can press — answer it in the live view' : 'that prompt cannot be refused', code: 'bad_answer' });
  try {
    const r = await D.answerSurface({ profileId: hit.profileId }, { surfaceId: hit.block.id, answerId: a.id, by: 'user-card', shown });
    if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code });
    res.json({ ok: true, answer: r.answer });
  } catch (e) { fail(res, e); }
});
/** lane passkey-store-core: the owner's passkey table (publicRow only — never a key), a key's policy, its removal, the
 *  profile's "agents never sign in with passkeys" switch. Owner routes: an agent's bearer is refused by name. */
const PASSKEYS_ARE_USERS = 'the passkey table is the user\'s — an agent uses `vibespace-browser passkey list | register | forget`';
function passkeyOwnerTarget(req, res) {
  if (refuseHost(req, res)) return null;
  if (refuseAgentBearer(req, res, PASSKEYS_ARE_USERS)) return null;
  const k = keeperOr503(res); if (!k) return null;
  const D = ctx.dialogs;
  if (!D || typeof D.passkeyList !== 'function') { res.status(503).json({ error: 'VibeSpace keeps no passkeys on this server', code: 'unavailable' }); return null; }
  let p = null; try { p = profileRefFor(k, req.params.profile || req.query.profile); } catch (e) { fail(res, e); return null; }
  if (!p) { res.status(404).json({ error: `no profile ${req.params.profile || req.query.profile || ''}`, code: 'not-found' }); return null; }
  return { D, p };
}
router.get('/api/browser/passkeys', (req, res) => { const t = passkeyOwnerTarget(req, res); if (!t) return; const L = t.D.passkeyList(t.p.id); if (L && L.held) return res.status(503).json({ error: L.held.words, code: 'passkeys_unread', held: L.held }); /* r3261: HELD — said, never an empty list */ res.json({ ok: true, profileId: t.p.id, ...L }); });
router.patch('/api/browser/passkeys/:profile/:id', (req, res) => { const t = passkeyOwnerTarget(req, res); if (!t) return; const r = t.D.passkeyPolicy(t.p.id, req.params.id, String(req.body?.policy || '')); if (!r.ok) return res.status(r.code === 'passkeys_unread' || r.code === 'passkeys_not_saved' ? 503 : r.code === 'not-found' ? 404 : 400).json({ error: r.error, code: r.code }); res.json(r); });
router.delete('/api/browser/passkeys/:profile/:id', (req, res) => { const t = passkeyOwnerTarget(req, res); if (!t) return; const r = t.D.passkeyForget(t.p.id, req.params.id, { by: 'user' }); if (!r.ok) return res.status(r.code === 'passkeys_unread' || r.code === 'passkeys_not_saved' ? 503 : 404).json({ error: r.error, code: r.code }); res.json(r); });
router.put('/api/browser/passkeys/:profile/switch', (req, res) => { const t = passkeyOwnerTarget(req, res); if (!t) return; if (typeof req.body?.agentsOff !== 'boolean') return res.status(400).json({ error: 'agentsOff: true | false', code: 'bad-request' }); const r = t.D.passkeySwitch(t.p.id, req.body.agentsOff); if (r && r.ok === false) return res.status(r.code === 'passkeys_unread' || r.code === 'passkeys_not_saved' ? 503 : 409).json({ error: r.error, code: r.code }); res.json(r); });
router.delete('/api/browser/blocked/:id', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try { answerKept(k, res, { removed: k.clearBlocked(String(req.params.id || '')) }); } catch (e) { fail(res, e); }
});
router.get('/api/browser/site-hints', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try { res.json({ siteHints: k.siteHints() }); } catch (e) { fail(res, e); }
});
router.post('/api/browser/site-hints', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try { answerKept(k, res, { hint: k.addSiteHint({ host: req.body?.site || req.body?.url, tier: req.body?.tier, backend: req.body?.backend, why: req.body?.why, by: 'user' }), siteHints: k.siteHints() }); } catch (e) { fail(res, e); }
});
router.delete('/api/browser/site-hints/:host', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  try { answerKept(k, res, { removed: k.dropSiteHint(String(req.params.host || '')), siteHints: k.siteHints() }); } catch (e) { fail(res, e); }
});
/** lane browser-admin 2b: THE BROWSER CLI VIBESPACE DRIVES — GET = the facts the panel row says (the version the flag table
 *  was measured on + its download numbers, the choice `browser.cli`, the pinned install, the one on PATH, the one in use and
 *  its drift, the install slot); POST `{version?}` = install it (the user's act — an agent token refused by name; the ONE
 *  install slot; `npm install --prefix <data>/browser-tools/agent-browser-<v> --no-save --ignore-scripts
 *  agent-browser@<v>` — the npm registry only). */
router.get('/api/browser/cli', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.cliFacts !== 'function') return res.status(503).json({ error: 'this keeper cannot pin the browser CLI', code: 'unavailable' });
  try { res.json(await k.cliFacts()); } catch (e) { fail(res, e); }
});
router.post('/api/browser/cli/install', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, INSTALL_IS_USERS)) return;
  const k = keeperOr503(res); if (!k) return;
  if (typeof k.installCli !== 'function') return res.status(503).json({ error: 'this keeper cannot install the browser CLI', code: 'unavailable' });
  try { res.json(k.installCli({ version: req.body && req.body.version ? String(req.body.version) : undefined })); } catch (e) { fail(res, e); }
});
/** OWNER RULING A: a pin never hands a directory. A session pinned BEFORE the ruling may still have its indirection (rung
 *  D's generated config / rung C's symlink) naming a registered profile's directory — the next launch of its OWN
 *  browser would open a second Chrome there (exit 21, the study's path B). That indirection is put back on the
 *  conversation's own (repointPin(key, null)) — only when it names a profile's directory; never otherwise. Awaited (row
 *  B-f36a), in the conversation's line: a start that is still writing ends first. What becomes of it is the journal's. */
async function clearPinnedDir(k, f) {
  let be = null; try { be = ctx.browserEnv?.() || null; } catch { be = null; }
  if (!be || typeof be.resolvedProfileDir !== 'function' || typeof be.repointPin !== 'function') return null;
  let dir = null; try { dir = await be.resolvedProfileDir(f.browserKey); } catch (e) { if (e && e.pastBound) { console.warn(`[browser] ${f.browserKey}: whether its indirection still names a profile's directory (a pin from before owner ruling A) is not known: the disk did not answer in time; it is looked at again at the next pin and at the hub's next start`); return { ok: false, why: e.message, pastBound: true }; } dir = null; }
  if (!dir) return null;
  const B = require('../browser-profiles.js');
  let profiles = []; try { profiles = k.list().profiles || []; } catch { profiles = []; }
  const hit = profiles.find((x) => x && x.dir && B.sameDir(x.dir, dir));
  if (!hit) return null;
  let r = null; try { r = await be.repointPin(f.browserKey, null); } catch (e) { r = { ok: false, why: String(e && e.message) }; }
  console.log(`[browser] ${f.browserKey}: its indirection named profile ${hit.id}'s directory (a pin from before owner ruling A) — ${r && r.ok ? 'put back on its own browser' : 'NOT put back: ' + (r && r.why)}`);
  return r;
}
/** ONE pin implementation for both surfaces: resolve the profile (id, label
 *  or this session's HANDLE), record the pin on the CONVERSATION (who pinned it:
 *  a USER pin is an authorization, owner ruling A (4)), persist it to the
 *  session's meta (a restart keeps it), say honestly when it applies — and,
 *  for a USER's pin, queue the zero-billed `browser-pin` notice (§3.8 layer
 *  ②; the agent's own pin needs no notice: its answer IS the telling).
 *  OWNER RULING A: the pin is the conversation's DEFAULT ATTACHMENT — its next
 *  bare command opens the profile through the keeper (joined when running);
 *  NOTHING is re-pointed at the profile's directory any more. A pin that MOVES
 *  (or an unpin) detaches exactly the lease the previous pin MADE (`via:'pin'`),
 *  never an attachment the agent made itself.
 *  IN ONE TURN (`pinNow`), told in the order of the presses. The files go BEHIND the answer (row B-f36a, r18236: `clearPinnedDir` puts a
 *  session's indirection from before ruling A back on its own browser): nothing told of the pin rests on them, so nobody waits for a disk here. */
function pinAnswer(k, f, ref, o = {}) {
  const answer = pinNow(k, f, ref, o);
  clearPinnedDir(k, f).catch((e) => console.warn(`[browser] ${f.browserKey}: its indirection was not looked at (${(e && e.code) || 'unknown'})`));
  return answer;
}
/** A PICK THAT WOULD NOT LET THE CONVERSATION IN, for its Task Group is left out or the computer the profile goes out by leaves it out, is refused by that name before anything is written (rows B-1c15, B-5418; `what`: a profile's id, or one that is about to be made). A list that cannot be read is no such answer */
function pickRefused(k, what, f) { const no = typeof k.onListRefuses === 'function' ? k.onListRefuses(what, f.browserKey, f) : null; if (no && !no.unknown) throw Object.assign(new Error(no.error), { code: no.code, ...require('../browser-profiles.js').refusalSays(no) }); }
function pinNow(k, f, ref, { by = 'agent', quiet = false } = {}) { // lane browser-propose: `quiet` = a user pin whose telling rides the caller's own message (the approved proposal) — no second notice
  const B = require('../browser-profiles.js');
  let p = null;
  if (ref !== null && ref !== undefined && ref !== '' && ref !== false) {
    // identity verify r2 (2026-09-28): a conversation on another machine never pins a profile (the pin could never open —
    // attachPin answers `none` on rung H — and the user's pick used to write its key into "Who can use it"); an UNPIN stays
    if (f.remote) { const rr = B.remoteSessionRefusal({ label: String(ref) }); throw Object.assign(new Error(rr.error), { code: rr.code, remedy: rr.remedy }); }
    p = k.profileByRef(ref);
    if (!p) { const a = k.setFor(f.browserKey).attachments.find((x) => x.alias === String(ref).trim()); if (a) p = k.profile(a.profileId); }
    if (!p) throw Object.assign(new Error(`no profile ${ref}`), { code: 'not-found' });
    if (p.ambiguous) throw Object.assign(new Error(`"${ref}" names ${p.ambiguous.length} profiles — use the id`), { code: 'ambiguous' });
  }
  if (p && by === 'user') pickRefused(k, p.id, f);
  const before = k.setFor(f.browserKey);
  const prevPin = k.pinFor(f.browserKey);
  const pin0 = k.setPin(f.browserKey, p ? p.id : null, { origin: 'chosen', by: by === 'user' ? 'user' : 'agent', taskIds: Array.isArray(f.taskIds) ? f.taskIds : null, groupsUnreadable: !!f.groupsUnreadable });
  // THE PICK WRITES THE LIST (§3.3): the answer says when this conversation was added to the ones that may use it
  const { added = null, ...pinRest } = pin0 || {};
  const pin = pin0 ? pinRest : null;
  if (f.session) { f.session._browserProfileId = p ? p.id : null; f.session._browserPinOrigin = p ? 'chosen' : 'harness'; }
  try { ctx.persistPin?.(f.session, p ? p.id : null, p ? 'chosen' : 'harness'); } catch (e) { console.warn('[browser] pin not persisted to session meta — ' + (e && e.message)); }
  // the pin moved off a profile whose lease the PIN made ⇒ that lease goes (never one the agent attached itself)
  let detached = null;
  if (prevPin && (!p || prevPin.profileId !== p.id)) {
    const l = k.leasesFor(f.browserKey).find((x) => x.profileId === prevPin.profileId && x.via === 'pin');
    if (l) { try { k.detach({ profileId: prevPin.profileId, browserKey: f.browserKey, by: by === 'user' ? 'user' : 'agent' }); detached = prevPin.profileId; } catch (e) { console.warn(`[browser] ${f.browserKey}: the lease the previous pin made on ${prevPin.profileId} stays — ${e && e.message}`); } }
  }
  const liveBrowser = k.leasesFor(f.browserKey).length > 0 || !!(typeof k.ephemeralFor === 'function' && k.ephemeralFor(f.browserKey) && k.ephemeralFor(f.browserKey).live);
  const after = k.setFor(f.browserKey);
  // a USER pin that moved the pin says so, once; one that re-chose the current pin (the ticked row) moved nothing and says nothing
  const moved = (prevPin ? prevPin.profileId : null) !== (p ? p.id : null);
  if (quiet) k.tell(f.browserKey); // lane browser-propose: the approved proposal's own message is the telling (no second notice)
  else if (by === 'user') { if (moved) noteChange(f, { kind: 'browser-pin', was: prevPin ? prevPin.label : '', now: p ? p.label : '', handles: after.handles.map((h) => h.handle) }); }
  else k.tell(f.browserKey);
  try { ctx.onPinChanged?.(f.sessionId, f.session, pin); } catch { /* optional */ }
  // row B-f7b2: a copy that waits is still left out where the conversation it was made from is, whatever is picked for the copy: the page says until when
  const waits = !!(by === 'user' && p && f.forkOf && B.exceptEntryOf(p, { forkOf: f.forkOf }));
  return { pin, detached, appliesFrom: B.pinApplyNotice({ liveBrowser, label: p ? p.label : '' }), attachments: after.attachments, handles: after.handles, defaultId: after.defaultId, changedSet: before.fingerprint !== after.fingerprint, moved, ...(added ? { added } : {}), ...(waits ? { waits } : {}) };
}
/** OWNER RULING A: a pinned conversation's first bare command with NO attachment opens its pin THROUGH THE KEEPER (the
 *  profile's one browser, joined when another conversation runs it) — then it resolves again as that attachment (every
 *  check an attachment gets: paused, busy). A pin that does not open is a TYPED refusal naming the pin (`pinned:true`),
 *  recorded for the conversation's facts — NEVER a silent fall-back to a temporary browser (the study's path B). A
 *  remote session (rung H) never had a pin applied here: it keeps its own browser, as before. */
async function attachPin(k, f, v, verb = null) {
  const B = require('../browser-profiles.js');
  const s = f.session || {};
  if (s._browserVariant === B.VARIANTS.H || s.hostId || s.host) return { ...v, kind: 'none' };
  const p = k.profile(v.profileId);
  const label = p ? p.label : v.profileId;
  try {
    await k.attach({ profileId: v.profileId, browserKey: f.browserKey, sessionId: f.sessionId, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable, by: 'pin' });
  } catch (e) {
    try { k.notePinFailure?.(f.browserKey, { profileId: v.profileId, code: e && e.code, error: e && e.message }); } catch { /* optional */ }
    console.warn(`[browser] ${f.browserKey}: its pinned profile ${v.profileId} did not open — ${e && (e.code || '')} ${e && e.message}`);
    return { ok: false, code: (e && e.code) || 'launch_failed', pinned: true, pinnedProfile: { id: v.profileId, label },
      error: `your pinned profile "${label}" did not open: ${String((e && e.message) || e)} — tell the user; nothing else was opened instead`,
      ...(e && e.remedy ? { remedy: e.remedy } : {}), ...(e && Number.isInteger(e.holderPid) ? { holderPid: e.holderPid } : {}), ...(e && e.endable === true ? { endable: true } : {}), ...(e && e.mine === true ? { mine: true } : {}), handles: v.handles || [] };
  }
  try { k.clearPinFailure?.(f.browserKey); } catch { /* optional */ }
  k.tell(f.browserKey); // the verb's own set change never earns it a one-time profile_changed
  return k.resolveFor({ browserKey: f.browserKey, handle: '', subagent: sidechainOpen(f.session), verb }); // the verb rides the re-resolve (a paused refusal still names it for the handback's re-run list)
}
/** Owner ruling A (6): Delete… releases the profile first — every conversation's lease detached BY THE USER (each live
 *  one hears it on its next message: layer ②'s zero-billed notice) and its browser stopped. */
async function releaseProfile(profileId, { act = null } = {}) {
  const k = ctx && ctx.keeper;
  if (!k || typeof k.releaseAll !== 'function') return { detached: [], stopped: false };
  const p = k.profile(profileId);
  const r = await k.releaseAll(profileId, { act });
  for (const d of r.detached) {
    const s = d.sessionId ? ctx.activeSessions?.get?.(d.sessionId) : null;
    if (!s) continue;
    const set = k.setFor(d.browserKey);
    noteChange({ session: s, sessionId: d.sessionId, browserKey: d.browserKey }, { kind: 'browser-profile', was: p ? p.label : profileId, now: spellSet(set), handles: set.handles.map((h) => h.handle) });
  }
  return r;
}
/** Owner ruling A — the boot conversion: every live session whose indirection still names a profile's directory (a pin
 *  from before the ruling) is put back on its own browser; the pin itself stays (it is the default attachment now). */
async function convertPinnedDirs() {
  const k = ctx && ctx.keeper;
  if (!k) return 0;
  let n = 0;
  // row B-f36a: awaited, ONE conversation after another (a start keeps the other place on the disk); a disk that does not answer ends the pass by one bound
  for (const [id, s] of (ctx.activeSessions || new Map())) {
    if (!s || !s._browserKey) continue;
    const r = await clearPinnedDir(k, { session: s, sessionId: id, browserKey: s._browserKey });
    if (r && r.pastBound) { console.warn('[browser] boot: the disk did not answer in time — whether a session still hands its browser a profile\'s directory is looked at again at the next start'); break; }
    if (r) n++;
  }
  return n;
}

// ── lane S2 (naive study 2, T7): a deleted profile leaves NO dangling pin ──
/** The conversations whose pin names `profileId` — the keeper's pins AND a live session's own record (a pin the
 *  keeper never mirrored) — with the live ones' names (the UI's "3 conversations use this profile — unpin them?"). */
function pinHoldersOf(profileId) {
  const k = ctx && ctx.keeper;
  const out = new Map();
  if (k && typeof k.pinnedBy === 'function') for (const x of k.pinnedBy(profileId)) out.set(x.browserKey, { browserKey: x.browserKey, name: '', sessionId: null });
  for (const [id, s] of (ctx?.activeSessions || new Map())) {
    if (!s || !s._browserKey) continue;
    const hit = out.get(s._browserKey) || (s._browserProfileId === profileId ? { browserKey: s._browserKey, name: '', sessionId: null } : null);
    if (!hit) continue;
    hit.sessionId = id; hit.name = String(s.webuiName || s.name || '');
    out.set(s._browserKey, hit);
  }
  return [...out.values()];
}
/** null = may proceed; else the 409 body (`code:'pinned'`, the count, the names, the sentence). */
function pinGuardFor(profileId, unpin = false) {
  const k = ctx && ctx.keeper;
  const p = k ? k.profile(profileId) : null;
  const v = require('../browser-fact.js').deletePinnedVerdict({ label: p ? p.label : '', pinnedBy: pinHoldersOf(profileId), unpin });
  return v.ok ? null : { error: v.error, code: v.code, count: v.count, names: v.names };
}
/**
 * Clear every pin naming `profileId` BEFORE its record goes: a live conversation through THE pin implementation
 * (`pinNow(…, null, {by:'user'})` — its session record + meta, the agent's zero-billed notice; its browser-env indirection was moved OFF
 * the directory before it, by `pinFilesBack` — else the next launch would recreate an empty profile at the old path),
 * a stopped one in the keeper + its env; each entry keeps the cleared MARK the browser fact reads. Never throws.
 * TWO HALVES (row B-f36a: the indirection is a file, awaited). `pinFilesBack` first: whatever file of a holder still names the directory is put back
 * on its conversation's own browser — no pin is touched, so a removal refused behind it has changed nothing a person sees (the boot does the same).
 * Then `unpinProfile` in ONE TURN with the verdict before it and the removal behind it: never an unpin for a removal that cannot happen.
 */
async function pinFilesBack(profileId) {
  const k = ctx && ctx.keeper;
  if (!k) return;
  const asked = new Set();
  for (let left; (left = pinHoldersOf(profileId).filter((h) => !asked.has(h.browserKey))).length;) await Promise.all(left.map(async (h) => {
    asked.add(h.browserKey);
    try { if (h.sessionId) await clearPinnedDir(k, { browserKey: h.browserKey }); else await ctx.browserEnv?.()?.repointPin?.(h.browserKey, null); }
    catch (e) { console.warn(`[browser] ${h.browserKey}: pin re-point off a deleted profile failed — ${e && e.message}`); }
  }));
}
function unpinProfile(profileId) {
  const k = ctx && ctx.keeper;
  if (!k) return { cleared: 0, sessions: [] };
  const p = k.profile(profileId);
  const label = p ? p.label : '';
  let cleared = 0; const sessions = [];
  for (const h of pinHoldersOf(profileId)) {
    try {
      const s = h.sessionId ? ctx.activeSessions.get(h.sessionId) : null;
      if (s) { pinNow(k, { session: s, sessionId: h.sessionId, browserKey: h.browserKey, taskIds: [] }, null, { by: 'user' }); sessions.push(h.sessionId); }
      k.clearPin(h.browserKey, { cleared: { id: profileId, label } });
      cleared++;
    } catch (e) { console.warn(`[browser] ${h.browserKey}: pin not cleared before deleting ${profileId} — ${e && e.message}`); }
  }
  if (cleared) console.log(`[browser] profile ${profileId}: ${cleared} conversation pin(s) cleared before its removal (${sessions.length} live)`);
  return { cleared, sessions };
}
/** A live session whose pin names a profile the registry no longer has (a delete before this fix, a hand-edited
 *  store): cleared at boot the same way, the MARK without a label ("a deleted profile"). */
async function healDanglingPins() {
  const k = ctx && ctx.keeper;
  if (!k) return 0;
  if (typeof k.held === 'function' && k.held()) return 0;   // the B-f276 remainder: a held registry names no profile — never «deleted»
  let n = 0;
  for (const [id, s] of (ctx.activeSessions || new Map())) {
    if (typeof k.held === 'function' && k.held()) break;   // (asked again behind each wait: row B-f36a)
    if (!s || !s._browserKey || !s._browserProfileId || k.profile(s._browserProfileId)) continue;
    const gone = s._browserProfileId;
    try {
      const f = { session: s, sessionId: id, browserKey: s._browserKey, taskIds: [] };
      pinNow(k, f, null, { by: 'user' });
      k.clearPin(s._browserKey, { cleared: { id: gone, label: '' } });
      n++;
      console.log(`[browser] ${id}: its pin named ${gone}, a profile that no longer exists — cleared (the chip says so)`);
      const back = await clearPinnedDir(k, f);
      if (back && back.pastBound) break;   // the disk does not answer: the next start goes on (one bound, not one a conversation)
    } catch (e) { console.warn(`[browser] ${id}: dangling pin ${gone} not cleared — ${e && e.message}`); }
  }
  return n;
}

// ── AGENT (the CLI) ──
/** The asking session's facts by its vsst_ token — null when the token names no live session (the belt and
 *  `agentFacts` share this ONE resolution; the facts are stashed on the request for the belt). */
function askerOf(req) {
  if (req._agentFacts !== undefined) return req._agentFacts;
  const token = agentTokenOf(req);
  let f = null;
  if (token && token.startsWith('vsst_')) for (const [id, s] of (ctx?.activeSessions || new Map())) if (s && sameToken(token, s.agentToken)) { f = sessionFacts(id); break; }
  if (token && token.startsWith('jbt_')) { const jf = jobFactsOf(token, { mint: false }); f = jf && !jf.refusal ? jf : null; }
  req._agentFacts = f;
  return f;
}
/**
 * lane jobs-browser (B-dbc1): A BACKGROUND WORK JOB (`jbt_`) BROWSES AS ITS OWNER CONVERSATION — the facts of the
 * conversation that owns it (msgCaller's rule: its live session lends its Task Groups; a job whose conversation is not
 * running keeps the groups the store still names for it), the job's OWN lease key = a child handle of the owner's
 * browser key (src/browser-job-principal.js; `mint` only on an admitted route — the belt never mints). → facts | {refusal}.
 */
function jobFactsOf(token, { mint = true } = {}) {
  const J = require('../browser-job-principal.js'), B = require('../browser-profiles.js');
  const jm = typeof ctx?.getJobs === 'function' ? ctx.getJobs() : null;
  if (!jm || !jm.ready || typeof jm.jobByToken !== 'function') return { refusal: { status: 503, code: 'unavailable', error: (jm && jm.lockHeldWords && jm.lockHeldWords()) || 'the jobs engine is not ready — retry shortly' } };   // B-f276 (s1126, r4994): the lock's hold by name
  const job = jm.jobByToken(token);
  if (!job) return { refusal: (typeof jm.tokenHeldAnswer === 'function' && jm.tokenHeldAnswer(token)) || { status: 401, code: 'unauthorized', error: 'unknown job token' } };   // B-f276 (r3230's table): jobs.json held ⇒ the hold by name
  const ids = require('../task-membership.js').ownerIds(job.owner), cid = require('../server/groups-hold.js').ownerNow(job), unread = require('../server/groups-hold.js').ownerUnread(job);   // row B-34bd: the job keeps the ids its owner had; `cid` is what that conversation is called now
  if (unread) return { refusal: unread };
  let s = null, id = null;
  // verify r1 (MED, the channel-withdraw r4/r5 class): the owner's LIVE session is the one ADDRESSABLE by the owner's id —
  // a PENDING FORK still carries its parent's id, and it was taken as the owner (the job's handle minted under the fork's
  // key, judged by the fork's pin and reach). ONE predicate, the ladder's own: addressableId (a borrowed id is nobody's)
  const { addressableId } = require('../claude-lock-capture.js');
  if (cid) for (const [tid, t] of (ctx.activeSessions || new Map())) if (t && addressableId(t) === cid) { s = t; id = tid; break; }
  let ownerKey = s && B.isBrowserKey(s._browserKey) ? s._browserKey : '', inUse = false;
  // row B-34bd: a browser bound to an id of the owner's is its own only while no other living conversation has it: the id it had may be opened again as another
  // one's by now, or the one that went on from it runs with that browser. Then the job is lent none, and told so below
  if (!ownerKey && cid && typeof ctx.bindingsLookup === 'function') { try { ownerKey = String([cid, ...ids].map((x) => ctx.bindingsLookup(x)).find(Boolean) || ''); } catch { ownerKey = ''; } inUse = !!ownerKey && [...(ctx.activeSessions || new Map()).values()].some((t) => t && t !== s && t._browserKey === ownerKey); }
  const nameOf = require('../job-model.js').labelVia(jm);   // the NAME through the engine's ONE accessor (lane job-notify-user r5)
  // row B-8656: …nor the one that went along with the conversation begun in its window: said by the window's own record while the bindings do not say it yet
  let went = false; if (cid && !(s && ownerKey)) { try { went = ownerKey ? [...(ctx.activeSessions || new Map()).values()].some((t) => t && require('../browser-goes-on.js').onItsWay(t._browserWent, ownerKey, cid, addressableId(t))) : !!ctx.bindingsGaveAway?.(cid); } catch { went = false; } }
  const v = J.jobPrincipalOf({ job, ownerKey, labelOf: nameOf, went });
  if (!v.ok) return { refusal: { status: v.code === 'unauthorized' ? 401 : (STATUS[v.code] || 409), code: v.code, error: v.error } };
  const { onOtherMachine } = require('../task-membership.js');   // 主开发 r12505: the house's ONE «another machine» predicate, on both roads
  if (s && ([s.hostId, s.host].some(onOtherMachine) || s._browserVariant === B.VARIANTS.H)) return { refusal: { status: 409, code: 'remote_session', error: 'this job\'s conversation runs on another machine — its browser is that machine\'s; VibeSpace cannot act on its pages from here' } };
  // UNIT B (主开发 r12441 B2): a STOPPED owner whose folder source (its last end, its kept row, else the job's record) names ANOTHER machine is refused as the
  // live road refuses it — the stopped road is never more generous than the live one (it would admit through that machine's folder groups)
  if (!s && typeof ctx.ownerWhereOf === 'function') { let w = null; try { w = ctx.ownerWhereOf(cid, job.owner || null); } catch { w = null; } if (w && onOtherMachine(w.hostId)) return { refusal: { status: 409, code: 'remote_session', error: w.twoMachines ? 'this job\'s conversation is stopped, and what the hub keeps names two machines for where it last worked: nothing here tells which was the last, so no browser is lent from here; running it again will not change that — ask the user to have a conversation that runs on this machine make this job again' : 'this job\'s conversation ran on another machine — its browser is that machine\'s; VibeSpace cannot act on its pages from here' } }; }
  if (inUse) return { refusal: { status: 409, code: 'no_browser_key', error: 'another conversation is using the browser of this job\'s conversation now — the job can use it again once that one has ended' } };
  let taskIds = [], groupsUnreadable = false, partial = false, keptUnread = false, place = null;
  try {
    const raw = s ? (ctx.tasksForSession?.(s, id) || []) : (typeof ctx.tasksForConversation === 'function' ? (ctx.tasksForConversation(cid, job.owner || null, ownerKey) || []) : []);   // G9's follow (r12393): the stopped owner's recorded folder
    if (raw.unread) groupsUnreadable = true;   // B-55dc: an answer still being read (the keeper refuses a grant, keeps a lease)
    if (raw.partial) partial = true;   // G9's follow (r12393): no folder known for a stopped owner — said unreadable AFTER the lineage below
    if (raw.keptUnread) keptUnread = raw.keptPaused ? 'paused' : true;   // 主开发 r12505 M3 (a): the hub's list of conversations not yet read this life — said unreadable by its own cause; r12518 A1: the pause said as itself
    place = raw.twoMachines ? 'job_two_machines' : raw.placeUnread ? 'job_place_unread' : null;   // row B-6596: where it last worked is told by two that do not agree, or is still being read
    taskIds = raw.map((t) => (typeof t === 'string' ? t : t && t.id)).filter(Boolean);
  } catch (e) { taskIds = []; groupsUnreadable = true; }
  let inheritedTaskIds = [];   // lane lg-group-parents U3b
  if ((!groupsUnreadable || taskIds.length) && typeof ctx.lineageOf === 'function') { try { inheritedTaskIds = (ctx.lineageOf(taskIds) || []).map(String); } catch { groupsUnreadable = true; } }
  if ((keptUnread || partial) && !groupsUnreadable) groupsUnreadable = keptUnread ? (keptUnread === 'paused' ? 'conversation_list_paused' : 'conversation_list_unread') : 'job_folder_unknown';   // a PARTIAL answer: the groups it found (and their parents) still count, a verdict that needs the whole membership is unreadable — UNIT B (r12441 B4): BY ITS CAUSE, so only this road says it (mayAttach words it)
  if (place && !groupsUnreadable) groupsUnreadable = place;   // …by its cause too
  const k = ctx.keeper;
  let handle = null;
  if (mint) { try { handle = k.jobHandleFor({ ownerKey, jobId: job.id }); } catch (e) { return { refusal: { status: STATUS[e && e.code] || 409, code: (e && e.code) || 'error', error: String((e && e.message) || e) } }; } }
  else { try { handle = k && typeof k.findJobHandle === 'function' ? k.findJobHandle({ ownerKey, jobId: job.id }) : null; } catch { handle = null; } }
  const label = J.jobLabelOf(job, nameOf);
  // a job whose conversation is not running has no live session: the facts carry a stub (a name for the browser's
  // session label; no spawn pairs — a job never starts the conversation's own temporary browser)
  const conversationKeys = [...new Set([...(cid ? [String(cid)] : []), ...(s ? windowNames(s, id, { browser: false }) : []), ...(ownerKey && !(s && goneOn(s)) ? [String(ownerKey)] : [])])];   // lane grants-unify: as its owner conversation (row B-0848: a window that has gone on lends it none of its own names)
  return { session: s || { name: label, webuiName: label }, sessionId: id, browserKey: handle || ownerKey, ownerKey, taskIds, inheritedTaskIds, groupsUnreadable, remote: false, job: { id: String(job.id), cid }, conversationKeys, nameOf: ctx.groupNameOf || null };
}
/** The /api/agent/browser/<route> a request names (the job's route lists judge it). */
function agentRouteOf(req) {
  const p = String((req && (req.originalUrl || req.url)) || '').split('?')[0];
  const at = p.indexOf(AGENT_PREFIX + '/');
  return at < 0 ? '' : p.slice(at + AGENT_PREFIX.length + 1).split('/')[0];
}
function jobAgentFacts(req, res, token) {
  const J = require('../browser-job-principal.js');
  const rv = J.jobRouteVerdict(agentRouteOf(req));
  if (!rv.ok) { res.status(STATUS[rv.code] || 403).json({ error: rv.error, code: rv.code }); return null; }
  const f = jobFactsOf(token, { mint: true });
  if (!f || f.refusal) { const r = (f && f.refusal) || { status: 401, code: 'unauthorized', error: 'unknown job token' }; res.status(r.status).json({ error: r.error, code: r.code }); return null; }
  req._agentFacts = f; // the belt judges this answer with the job's own key
  return f;
}
/**
 * THE SERVER BELT on `/api/agent/browser/*` (identity verify r3, 2026-09-28): ONE wrapper, registered BEFORE every agent
 * route, so the body of every `res.json` on this prefix — a success, a refusal, a route written raw tomorrow — passes the
 * PURE `agentAnswerView` last: another conversation's browser key in any string is masked, its webui / conversation id
 * masked, its browser pid nulled; what the asker itself sent is left as it wrote it; `$.drivers` is the one exception
 * (browser-profiles.BELT_EXCEPTIONS). The per-route views (`agentDigestView` / `agentProfileView`) still decide the
 * SHAPE an agent is told (no `owner` list, no `createdBy`, other rows reduced) — the belt is the last line for the
 * identifier class, not a substitute. scripts/test-browser-identity-census.mjs proves the belt precedes every route
 * and walks every answer of a fixture at runtime.
 */
const AGENT_PREFIX = '/api/agent/browser';
function foreignOf(f) {
  const B = require('../browser-profiles.js');
  const me = f ? B.parentKeyOf(String(f.browserKey || '')) : '';
  const ids = new Set(), pids = new Set();
  for (const [id, s] of (ctx?.activeSessions || new Map())) {
    if (!s || (f && id === f.sessionId)) continue;
    for (const v of [id, s.claudeSessionId, s.backendSessionId]) if (typeof v === 'string' && v) ids.add(v);
  }
  const k = ctx?.keeper || null;
  if (k && typeof k.ephemerals === 'function') { try { for (const e of k.ephemerals()) if (Number.isInteger(e.pid) && (!me || B.parentKeyOf(String(e.browserKey || '')) !== me)) pids.add(e.pid); } catch { /* the belt masks what it can read */ } }
  return { ids, pids };
}
function agentBelt(req, res, next) {
  const json = res.json.bind(res);
  res.json = (body) => {
    let out = body;
    try {
      const B = require('../browser-profiles.js');
      const f = askerOf(req);
      out = B.agentAnswerView(body, { me: f ? f.browserKey : null, foreign: foreignOf(f), echoes: B.echoesOf(req.body, req.query, req.params) });
    } catch (e) { console.warn(`[browser] the agent belt could not judge an answer — ${e && e.message}`); out = { error: 'the answer could not be judged for another conversation\'s identifiers', code: 'belt_failed' }; }
    return json(out);
  };
  next();
}
router.use(AGENT_PREFIX, agentBelt);
async function agentFacts(req, res) {
  const token = agentTokenOf(req);
  if (token && token.startsWith('jbt_')) return jobAgentFacts(req, res, token); // lane jobs-browser: as its owner conversation
  if (!token || !token.startsWith('vsst_')) { res.status(401).json({ error: 'missing session token', code: 'unauthorized' }); return null; }
  const f = askerOf(req);
  if (f) return needKey(res, f);
  res.status(401).json({ error: 'unknown session token', code: 'unauthorized' });
  return null;
}
/** The digest as an AGENT may see it (§4.1; the owner's default 3): every profile stays LISTED (an agent may ask the user
 *  for one it cannot use) but each row says only whether THIS conversation may use it and through what (`use.you` /
 *  `use.via`) — never the list, never `owner` / `createdBy` (another conversation's key), and the pins narrowed to its own. */
function agentDigest(k, f) {
  const B = require('../browser-profiles.js');
  // identity verify r2 (2026-09-28): the WHOLE digest through the ONE agent view — every profile row through
  // agentProfileView, other conversations' lease / grant / ephemeral / claim rows without their keys and session ids
  return B.agentDigestView(k.list(), agentFactsOf(f), (id) => k.profile(id));
}
/** The asking conversation's admission facts (the ONE shape every agent view takes). */
const agentFactsOf = (f) => ({ browserKey: f.browserKey, taskIds: f.taskIds, inheritedTaskIds: f.inheritedTaskIds || [], groupsUnreadable: f.groupsUnreadable, ...(Array.isArray(f.conversationKeys) ? { conversationKeys: f.conversationKeys } : {}), ...(f.forkOf ? { forkOf: f.forkOf } : {}), ...(typeof f.nameOf === 'function' ? { nameOf: f.nameOf } : {}), exitNo: exitNoOf(f) });   // lane grants-unify: + the keys the store names it by
/** row B-1c15: …and does the computer that a profile goes out by lend this conversation its network? Asked of the keeper for each profile an agent's view draws, whichever answer draws it (agentProfileView) */
const exitNoOf = (f) => (id) => { const k = ctx?.keeper; return k && typeof k.exitRefuses === 'function' ? k.exitRefuses(id, f) : false; };
router.get('/api/agent/browser/profiles', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  // row B-98ea lane B: a linked VibeSpace's profiles as POINTER rows — asked only at this verb, and only for a conversation's own
  // token (a job's or an automation's never makes this side ask the other one)
  let linked = null;
  const token = agentTokenOf(req, { body: false });
  const asker = peerClient && !require('../server/browser-peer-client.js').askerRefusal(token) ? askerOf(req) : null;
  if (asker && asker.session) { try { linked = await peerClient.linkedProfiles(peerConversationOf(asker)); } catch { linked = null; } }
  try { res.json({ ...agentDigest(k, f), me: k.statusFor(f.browserKey), ...(linked && linked.length ? { linked } : {}) }); } catch (e) { fail(res, e); }
});
router.post('/api/agent/browser/use', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    const t0 = typeof k.clock === 'function' ? k.clock() : Date.now(); // lane headless-fallback: a launch at or after this is THIS use's
    const r = await k.attach({ profile: req.body?.profile, browserKey: f.browserKey, sessionId: f.sessionId, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable, alias: req.body?.alias });
    // verify r3 (F4): `use` attaches too (two conversations' `use` at once is how a rebind QUEUES at the route — a page verb's
    // /resolve is refused busy while another drives) — an undelivered answer's note goes back for the next command
    if (r && r.rebound && r.profile && clientGone(req, res) && typeof k.restoreRebound === 'function') k.restoreRebound(r.profile.id, f.browserKey, r.rebound);
    const set = k.setFor(f.browserKey);
    k.tell(f.browserKey);
    stampActive(f, r.profile.id); // `use` execs a subshell on this profile: the agent's next direct commands land here
    const mine = set.attachments.find((a) => a.profileId === r.profile.id) || null;
    res.json({ ...attachAnswer(r, { cdp: req.body?.wrapper === true, agent: agentFactsOf(f) }), alias: mine ? mine.alias : null, attachments: set.attachments, handles: set.handles, defaultId: set.defaultId, ...displayNoteOf(r.browser, t0) });
  } catch (e) { fail(res, e); }
});
/** §3.7: WHICH browser does this CLI command act on. ONE call for the
 *  wrapper form: the refusals are typed, the env is the attachment's, and only
 *  `wrapper:true` receives the CDP url. */
/** The env a CHILD handle browses with (§3.7 / D23): on rung D the child gets its
 *  OWN generated config through browser-env (the parent's with `profile` deleted),
 *  so a pinned parent never hands its directory to a second namespace. */
async function childEnvOf(f, childKey) {
  const B = require('../browser-profiles.js');
  const variant = f.session._browserVariant || null;
  let cc = null;
  if (String(variant || '') === B.VARIANTS.D) {
    try { cc = await ctx.browserEnv?.()?.childConfigFor?.(childKey) || null; } catch (e) { cc = { path: null, namesProfile: null, why: String(e && e.message) }; }
    if (cc && !cc.path) console.warn(`[browser] child ${childKey}: no config of its own (${cc.why}) — ${cc.namesProfile ? 'the parent\'s config is unset for it' : 'the parent\'s profile-less config is shared'}`);
  }
  return B.childEnvFor({ childKey, parentVariant: variant, childConfigPath: cc ? cc.path : null, parentNamesProfile: cc ? cc.namesProfile : null });
}
/** takeover C3 (design-browser-takeover §5, D7/D8): is this session's OWN
 *  browser one the keeper manages? A local session on an isolated rung whose
 *  spawn pairs name its conversation's browser. The shared rung (isolation
 *  off) and a remote session (rung H, ssh / paired device) stay unmanaged. */
function managedPairs(f) {
  const B = require('../browser-profiles.js');
  const s = f.session || {};
  if (!B.isolatedVariant(s._browserVariant) || s._browserVariant === B.VARIANTS.H) return null;
  if (s.hostId || s.host) return null;
  const v = B.ephemeralPairsVerdict(s._browserEnv, f.browserKey);
  return v.ok ? v.pairs : null;
}
const sessionNameOf = (f) => String((f.session && (f.session.name || f.session.webuiName)) || f.sessionId || '');
/** r1 (takeover finding 2): what the CLI builds its child env on. The CLI
 *  drops EVERY `AGENT_BROWSER_*` key of its shell (each refused flag has an env
 *  twin the browser CLI honours), so the server hands back the session's OWN
 *  spawn pairs as recorded at spawn (`_browserEnv`; agentEnv() stripped every
 *  other one) — `spawnEnv` — and, on rung H, the session name whose host-side
 *  scratch dir the prelude may have exported (`hostProfile`). No record of the
 *  pairs on an isolated rung (a session that predates it) ⇒ `spawnEnv` is
 *  omitted and the CLI keeps the identity pairs as its shell has them.
 *  r2 (the socket root is identity): a LOCAL session's answer names the root
 *  the keeper's runtime uses for the browser `pairs` name (`socketDir`) and the
 *  runtime dir it runs with (`runtimeDir`, null = none) — the CLI sets both on
 *  the child last, so the shell's AGENT_BROWSER_SOCKET_DIR / XDG_RUNTIME_DIR
 *  never pick the daemon. Rung H (unmanaged, D8) names only the BASE of the
 *  short directory its prelude may export (`hostSocketBase`): the CLI keeps a
 *  shell value only when it is exactly `<base>/vs-ab-<its uid>`. */
function hostSocketBase() {
  const B = require('../browser-profiles.js');
  let base = null;
  try { base = ctx.browserEnv?.()?.socketDirBase || null; } catch { base = null; }
  return B.socketDirBaseOf(typeof base === 'string' ? base : B.SOCKET_DIR_BASE);
}
/** row B-4112 (round 378 (2)): THE ONE FOLD — envBasis's `driverEnv` (the WebMCP pair) goes into the answer's env, once, before any
 *  answer that spreads envBasis is sent (an agent's /resolve and a job's): never into spawnEnv (the session's own pairs), never over a
 *  pair of the same key the env already names; an answer with no env array loses the raw field and gains nothing. */
function foldDriverEnv(o) {
  if (!o || !Array.isArray(o.driverEnv)) return o;
  const { driverEnv, ...rest } = o;
  if (!Array.isArray(rest.env)) return rest;
  const keyOf = (kv) => String(kv).split('=')[0];
  return { ...rest, env: [...rest.env, ...driverEnv.filter((kv) => !rest.env.some((e) => keyOf(e) === keyOf(kv)))] };
}
/** row B-a756: the display that the hub's own start of this browser was given rides the agent's command too: where the driver's program ever starts a driver by itself, that one sees no other */
const displayPairsOf = (b) => Object.entries((b && b.display && b.display.env) || {}).filter(([key, v]) => ['DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY'].includes(key) && typeof v === 'string').map(([key, v]) => `${key}=${v}`);
/** …and the time zone of that start (row B-1c15; 主开发 r18976): the language stands in the file that both read, the zone in that start's environment alone. An engine has its zone by the hand-over, never by this */
const startZoneOf = (b) => { const e = (b && b.environment) || {}, z = e.by === 'stock' && e.applied ? e.applied.timezone : null; return typeof z === 'string' && z ? [`TZ=${z}`] : []; };
/** …what a command that waited behind a close says of that, and what a command that is run once more tells the keeper */
const waitedOf = (e) => (e.waited ? { waitedNote: require('../browser-stuck.js').closingWaitText(e.waited) } : {});
/** …the agent's own close is on its way from here on: told as the answer leaves, so nothing asked for that very answer waits for the close, and one that was refused never began */
const closeGoes = (k, req, o) => { if (o.profile && ['ephemeral', 'child'].includes(o.kind) && require('../browser-profiles.js').auditVerbOf(Array.isArray(req.body?.argv) ? req.body.argv.map(String) : []) === 'close') k.closeBegins?.(o.profile.id); };
const againOf = (req) => ({ since: Number(req.body?.again) || 0, single: req.body?.fresh === true });
function envBasis(f, { k = null, pairs = null, ephemeral = true } = {}) {
  const B = require('../browser-profiles.js');
  const s = f.session || {};
  const out = {};
  if (Array.isArray(s._browserEnv)) out.spawnEnv = s._browserEnv.filter((kv) => typeof kv === 'string' && /^AGENT_BROWSER_[A-Z_]+=/.test(kv));
  else if (!B.isolatedVariant(s._browserVariant)) out.spawnEnv = [];
  if (s._browserVariant === B.VARIANTS.H && B.isBrowserKey(f.browserKey)) out.hostProfile = B.sessionNameFor(f.browserKey);
  const remote = s._browserVariant === B.VARIANTS.H || !!(s.hostId || s.host);
  if (s._browserVariant === B.VARIANTS.H) out.hostSocketBase = hostSocketBase();
  else if (!remote && k && typeof k.socketRootOf === 'function') {
    const sr = k.socketRootOf(Array.isArray(pairs) ? pairs : null);
    out.socketDir = sr.socketDir;
    out.runtimeDir = sr.runtimeDir;
    // lane browser-resource-care: the daemon's scratch (its ephemeral profile, its Xvfb auth file) lands under data/, never
    // the RAM-backed /tmp — the CLI sets it on the child LAST, beside the socket root
    try { const be = ctx.browserEnv?.(); const t = be && typeof be.tmpDir === 'function' ? be.tmpDir() : null; if (t) out.tmpDir = t; } catch { /* the CLI keeps its own TMPDIR */ }
    // takeover r3 (finding 2): THE CONFIG IS NAMED — the file the keeper runs this browser with (the pairs'
    // own generated config, else the keeper's machine file for the kind); the CLI sets it on the child LAST,
    // so the binary never searches ./agent-browser.json in the agent's directory (a remote session gets none:
    // its CLI composes one there by the same rule)
    if (typeof k.configFileFor === 'function') { const c = k.configFileFor({ ephemeral, pairs: Array.isArray(pairs) ? pairs : null }); if (c) out.config = c; }
    // row B-4112: the WebMCP pair for the agent's own commands — the one the answered browser was LAUNCHED with (its record's stamp, r15036:
    // a differing value restarts it); `send` folds it into the answer's env (the CLI lays env on the driver child last). A remote session
    // gets none here: its machine reads its own person's config (the paired machine's road follows with the next signed agent)
    if (typeof k.webmcpPairsForAnswer === 'function') { const w = k.webmcpPairsForAnswer({ pairs: Array.isArray(pairs) ? pairs : null }); if (w.length) out.driverEnv = w; }
  }
  return out;
}
/** lane headless-fallback: the AGENT is told when THIS command launched its browser headless instead of the window its
 *  config asks for (or on another display, or headed again) — once per launch: the launch started at or after `since`
 *  (the keeper's clock, read before the start). The sentence is PURE browser-display.js `agentNote` (English). */
/** row B-e523: its own browser runs another engine since the last command: told once, in this answer. Taken as the answer goes out (last in it), and only where the agent reads it: not by the hub's own fill, not by a caller that is gone */
const engineNoteOf = (k, profileId, { req, res, unread = false }) => { const text = unread || clientGone(req, res) || typeof k.takeEngineNote !== 'function' ? null : k.takeEngineNote(profileId); return text ? { engineNote: { text } } : {}; };
function displayNoteOf(browser, since) {
  const d = browser && browser.display;
  if (!d || !(Number(browser.startedAt) >= Number(since))) return {};
  const note = require('../browser-display.js').agentNote(d);
  return note ? { displayNote: note } : {};
}
// row B-98ea unit 1, lane B (lane bl-tests-chrome, 主开发 r6914 / r6922): THE ASKING SIDE's AGENT DOOR — one command of a profile a
// linked VibeSpace owns, named by its handle `peer:<link>/<profile>` (a POINTER, never a profile record here). ONLY a conversation's
// own token asks: a job's token, an automation key or any other bearer is refused BY NAME, the refusal naming this door (r6922 (b)).
// The client (src/server/browser-peer-client.js) refuses locally first (no such link, the vault locked, an ask or a verb the linked
// VibeSpace did not state, a verb outside the PURE table) and sends nothing then; its answer reaches the agent through the belt.
let peerClient = null;
function setPeerClient(c) { peerClient = c || null; }
const PEER_STATUS = Object.freeze({ no_such_link: 404, vault_locked: 409, peer_ask_unstated: 409, peer_verb_refused: 403, no_link_secret: 409, outcome_unknown: 502, unreachable: 502, picture_unreadable: 502, picture_too_large: 413 });
/** row B-98ea lane B: the asking conversation as the linked VibeSpace is told it — its key and its name (the other side cuts both) */
// row B-98ea unit 3 (主开发 r11081 / r11207 M3, R1): + «from» — the ids THIS conversation was COPIED from at resumes its CLI turned into
// a copy (src/copied-from.js: kept by each harness's id change, never a fork's parent nor a conversation further up a fork chain), newest
// first, at most eight; sent only to a side that states the form (src/server/browser-peer-client.js); none while its own key is «webui:»
// row B-f7b2 (主开发 r16911): a COPY THAT WAITS says so (`waits`) and the client asks nobody for it: the linked side judges the name it is told, and this one names no source
const CF = require('../copied-from.js');
const peerConversationOf = (f) => { const key = String((f.conversationKeys || [])[0] || ''); const from = CF.copiedFromOf(f.session, key); return { key, name: String((f.session && (f.session.title || f.session.name)) || ''), ...(from.length ? { from } : {}), ...(f.forkPending || f.forkOf ? { waits: true } : {}) }; };
router.post('/api/agent/browser/peer-run', async (req, res) => {
  const token = agentTokenOf(req, { body: false });
  { const no = require('../server/browser-peer-client.js').askerRefusal(token); if (no) return res.status(403).json(no); }   // r7199 (3): the one verdict
  const f = askerOf(req);
  if (!f || !f.session) return res.status(401).json({ ok: false, code: 'unauthorized', error: 'unknown session token' });
  if (!peerClient) return res.status(503).json({ ok: false, code: 'peer_links_off', error: 'linked VibeSpaces are not wired on this hub' });
  const h = peerClient.handleOf(req.body && req.body.handle);
  if (!h) return res.status(400).json({ ok: false, code: 'not_a_peer_handle', error: 'a linked profile is named peer:<link>/<profile>' });
  const argv = Array.isArray(req.body && req.body.argv) ? req.body.argv.map(String) : [];
  let a; try { a = await peerClient.ask(h.link, 'browser.run', { conversation: peerConversationOf(f), profile: h.profile, argv }); } catch (e) { a = { ok: false, code: 'unreachable', error: (e && e.message) || 'the ask broke off' }; }
  // row B-98ea unit 2d C4b (主开发 r9191 (10)): A LINKED PICTURE reaches its CLI as its bytes OUTSIDE markOut (no text: no tab id to mark) — the
  // CLI writes them at the path it judged
  if (a && a.ok && Buffer.isBuffer(a.picture)) return res.status(200).type('application/json').send(JSON.stringify({ ok: true, code: 0, picture: a.picture.toString('base64'), width: a.width, height: a.height }));
  // 主开发 r20201: the owner's hand-back counts as read once this answer reached the agent's command — never where that command was stopped while it waited
  require('../server/browser-peer-client.js').toldBy(a, req, res);
  res.status(a && a.ok ? 200 : (PEER_STATUS[a && a.code] || 409)).json(a);
});
router.post('/api/agent/browser/resolve', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  if (f.job) return resolveForJob(req, res, k, f); // lane jobs-browser: the owner's profile, the job's own lease + window
  const B = require('../browser-profiles.js');
  // B-f7ab: a key minted by THIS call (the session had none) is said in the answer — the CLI prints one note line
  // lane browser-viewport-answer (the 2026-10-14 ruling 「a pin RULES」): an agent's raw `set viewport|device` (the verb, or a
  // batch line — the CLI says `viewportSet`) is told whether a PINNED picture size rules it; the CLI then runs nothing
  const vpRuling = () => (req.body?.viewportSet === true && ctx.browserViewport ? ctx.browserViewport.ruling({ sessionId: f.sessionId, profileRef: String(req.body?.handle || '') }) : null);
  const send = (o0) => { closeGoes(k, req, o0); const o = foldDriverEnv(o0); const vr = vpRuling(); const o2 = vr ? { ...o, viewportRuling: vr } : o; return res.json(f.minted ? { ...o2, minted: f.minted } : o2); };
  // lane e2a (§E2.1 Driving): a handle naming THIS conversation's desktop-app browser — no CDP is that rung's definition
  { const da = windowEngine && req.body?.handle ? windowEngine.agentBrowserFor(String(req.body.handle), f.browserKey) : null;
    if (da) return res.status(409).json({ error: `${da.handle} is your desktop-app browser: it has no CDP, so browser page verbs do not run there — drive it with \`vibespace-window snapshot ${da.handle}\`, then \`vibespace-window click / type / key / screenshot ${da.handle} …\``, code: 'no_cdp_on_this_backend', handle: da.handle, remedy: `vibespace-window snapshot ${da.handle}` }); }
  // lane browser-recipes: a page verb refused while this conversation has NO browser yet (its first command) names the
  // recipe too — the refusal answer carries it (`recipe`, beside `minted`); the CLI prints it under the refusal
  try { const st0 = k.statusFor(f.browserKey); if (!st0.ephemeral && !(st0.leases || []).length) res.locals.recipe = f.remote ? require('../browser-recipes.js').FIRST_VERB_NEXT_REMOTE : require('../browser-recipes.js').FIRST_VERB_NEXT; } catch { /* no pointer */ } // verify r1 F1: a remote conversation's pointer
  try {
    // the owner's ruling (2026-09-27): a verb refused while the user drives goes on the handback's re-run list (its NAME only)
    const verb = require('../browser-profiles.js').auditVerbOf(Array.isArray(req.body?.argv) ? req.body.argv.map(String) : []);
    // row B-8b15: the driver's `frame <x>` moves its selector and snapshot scope — a press is not judged until `frame main`
    if (verb === 'frame' && ctx.dialogs && typeof ctx.dialogs.noteFrameVerb === 'function') { try { ctx.dialogs.noteFrameVerb(f.browserKey, req.body.argv.map(String)); } catch { /* optional */ } }
    // B-21cc (r2849 (2)): a tab verb of the conversation (any but a list; a batch holding one) moves the tab its driver is on — a
    // mover at its START, before the binary runs (the audit is its end)
    if (ctx.dialogs && typeof ctx.dialogs.moveTab === 'function') {
      const inBatch = verb === 'batch' && Array.isArray(req.body?.batchVerbs) && req.body.batchVerbs.some((x) => String(x) === 'tab');
      if ((verb === 'tab' && tabArgvMoves(req.body.argv)) || inBatch) { try { ctx.dialogs.moveTab('tab-verb', { browserKey: f.browserKey }); } catch { /* optional */ } }
    }
    let v = k.resolveFor({ browserKey: f.browserKey, handle: req.body?.handle || '', subagent: sidechainOpen(f.session), verb });
    // owner ruling A: a pin is this conversation's DEFAULT ATTACHMENT, opened through the keeper — never a directory
    if (v.ok && v.kind === 'pin') v = await attachPin(k, f, v, verb);
    // lane browser-viewport-answer: an agent's set refused while the user drives answers the page's size too — their pane rules it
    { const argv = Array.isArray(req.body?.argv) ? req.body.argv.map(String) : [];
      if (!v.ok && v.code === 'browser_paused' && ctx.browserViewport && require('../browser-fit.js').agentSetAsked(argv)) res.locals.viewport = await ctx.browserViewport.answer({ sessionId: f.sessionId, profileRef: String(req.body?.handle || ''), argv, ran: false, paused: true }); }
    if (!v.ok) return failVerdict(res, v);
    // …and the SERVER's instant this command was allowed to run: the CLI hands it back with its audit, and a takeover that
    // began at or after it caught the command in flight (`interrupted` — one clock, the server's, for every machine)
    const resolvedAt = typeof k.clock === 'function' ? k.clock() : Date.now(); // the keeper's clock — the one its takeovers are stamped on
    if (v.kind === 'none') {
      // D7 (design-browser-takeover §5.3): a session on the SHARED rung (isolation
      // off, or the one local corner that gave it nothing) drives the machine's
      // browser — `close --all` there would close every agent's browser, so it
      // is refused BY NAME here, and the answer says the browser is shared
      const shared = !B.isolatedVariant(f.session._browserVariant);
      const argv = Array.isArray(req.body?.argv) ? req.body.argv.map(String) : [];
      if (shared && argv[0] === 'close' && argv.includes('--all')) {
        return res.status(409).json({ error: 'this session drives the machine\'s SHARED browser (per-session browsers are off here) — `close --all` would close every agent\'s browser', code: 'shared_browser', remedy: '`vibespace-browser close` closes your tab only; `tab close` closes the current tab', handles: v.handles || [] });
      }
      // takeover C3 (§5.1): no attachment on a local isolated rung ⇒ THIS
      // conversation's managed ephemeral browser — recorded, counted, started
      // (or adopted) under the session's OWN spawn pairs (never a re-run of
      // the ladder); a refusal (browser_cap / launch_failed)
      // is typed like any other
      const pairs = shared ? null : managedPairs(f);
      const isServerVaultFill = consumeVaultFillTicket(req, f);
      if (pairs && typeof k.ensureEphemeral === 'function') {
        const e = await k.ensureEphemeral({ browserKey: f.browserKey, sessionId: f.sessionId, envPairs: pairs, sessionName: sessionNameOf(f), variant: f.session._browserVariant || null, ...againOf(req) });
        { const g = await cliGoneVerdict(k, e.browser); if (g) return failVerdict(res, g); }
        if (await liveFillRefusal(res, k, f, e.profile && e.profile.id, req, verb)) return;
        stampActive(f, '');
        ensureBindingOnce(f); // lane H: its actions stay findable after the conversation stops
        // B-9584 U3 follow (主开发 r2932 (1)): the record rides as the AGENT's view here too — every agent door through the one view
        // (its census: test-browser-environment-dialog ⑥, by a request)
        const dcE = require('../browser-daemon-check.js').daemonCheckOf(f.session, e.browser); // B-346d U2b: the daemon the CLI checks before it runs the driver
        return send({ ok: true, kind: 'ephemeral', shared: false, handle: null, env: isServerVaultFill ? [] : [...pairs, ...displayPairsOf(e.browser), ...startZoneOf(e.browser)], ...waitedOf(e), ...(isServerVaultFill ? {} : envBasis(f, { k, pairs })), profile: B.agentProfileView(e.profile, agentFactsOf(f), { mediated: !!(e.profile && e.profile.mediated) }), browser: agentBrowserOf(e.browser), ...(dcE ? { daemon: dcE } : {}), lease: e.lease, created: e.created, ...require('../browser-kept.js').startNoteAnswer(e.startNote), handles: v.handles, pinTab: false, at: resolvedAt, ...(await dialogAnswerFor(k, f, e.profile && e.profile.id, { verb, arm: !isServerVaultFill, started: true, argv: Array.isArray(req.body?.argv) ? req.body.argv.map(String).slice(0, 4) : null })), ...displayNoteOf(e.browser, resolvedAt), ...keptAnswerOf(e.kept), ...engineNoteOf(k, e.profile && e.profile.id, { req, res, unread: isServerVaultFill }) });
      }
      stampActive(f, '');
      return send({ ok: true, kind: 'none', shared, handle: null, env: [], ...envBasis(f, { k, pairs: f.session._browserEnv, ephemeral: !shared }), handles: v.handles, pinTab: false, at: resolvedAt });
    }
    if (v.kind === 'child') {
      const env = await childEnvOf(f, v.handle);
      // takeover C3: a managed conversation's child handle gets its OWN
      // ephemeral record (reaped with the parent), under the pairs a child
      // command runs with (the parent's, minus the unset, plus the child's)
      const parentPairs = managedPairs(f);
      const childPairs = B.childPairsOver(parentPairs || (Array.isArray(f.session._browserEnv) ? f.session._browserEnv : []), env);
      const isServerVaultFill = consumeVaultFillTicket(req, f);
      if (parentPairs && typeof k.ensureEphemeral === 'function') {
        const e = await k.ensureEphemeral({ browserKey: v.handle, sessionId: f.sessionId, envPairs: childPairs, sessionName: `${sessionNameOf(f)} · child ${v.handle.slice(v.handle.indexOf('.') + 1)}`, variant: f.session._browserVariant || null, ...againOf(req) });
        { const g = await cliGoneVerdict(k, e.browser); if (g) return failVerdict(res, g); }
        if (await liveFillRefusal(res, k, f, e.profile && e.profile.id, req, verb)) return;
        // verify r2 (D6): a helper's browser keeps nothing — said ONCE, in its own first answer (the CLI prints the note)
        // r2932 (1): a helper's record rides as the agent's view too
        return send({ ok: true, kind: 'child', handle: v.handle, env: isServerVaultFill ? [] : [...env.pairs, ...displayPairsOf(e.browser), ...startZoneOf(e.browser)], ...waitedOf(e), unset: env.unset, ...(isServerVaultFill ? {} : envBasis(f, { k, pairs: childPairs })), handles: v.handles, pinTab: false, profile: B.agentProfileView(e.profile, agentFactsOf(f), { mediated: !!(e.profile && e.profile.mediated) }), browser: agentBrowserOf(e.browser), at: resolvedAt, ...(await dialogAnswerFor(k, f, e.profile && e.profile.id, { verb, arm: !isServerVaultFill, started: true, argv: Array.isArray(req.body?.argv) ? req.body.argv.map(String).slice(0, 4) : null })), ...displayNoteOf(e.browser, resolvedAt), ...(e.created ? { notKept: { text: require('../browser-kept.js').helperNotKeptText() } } : {}), ...engineNoteOf(k, e.profile && e.profile.id, { req, res, unread: isServerVaultFill }) });
      }
      return send({ ok: true, kind: 'child', handle: v.handle, env: env.pairs, unset: env.unset, ...envBasis(f, { k, pairs: childPairs }), handles: v.handles, pinTab: false, at: resolvedAt });
    }
    const isServerVaultFill = consumeVaultFillTicket(req, f);
    const r = await k.attach({ profileId: v.attachment.profileId, browserKey: f.browserKey, sessionId: f.sessionId, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable });
    // verify r3 (F4): the rebound note is SAID ONCE — in an answer that is delivered. A client gone before this write (the
    // agent harness's own tool timeout fired while the rebind queued) never reads it: put it back for the next command.
    if (r && r.rebound && clientGone(req, res) && typeof k.restoreRebound === 'function') k.restoreRebound(v.attachment.profileId, f.browserKey, r.rebound);
    { const g = await cliGoneVerdict(k, r.browser); if (g) return failVerdict(res, g); }
    if (await liveFillRefusal(res, k, f, r.profile && r.profile.id, req, verb)) return;
    stampActive(f, v.attachment.profileId); // the command RUNS on this attachment: that is what the chip calls "last used"
    // r2: an attachment's daemon lives under the keeper's own root (its pairs never carry SOCKET_DIR), whatever the session's spawn pairs say
    const dcA = require('../browser-daemon-check.js').daemonCheckOf(f.session, r.browser); // B-346d U2b: the daemon the CLI checks before it runs the driver
    send({ ok: true, kind: 'attachment', handle: v.handle, ...attachAnswer(r, { cdp: req.body?.wrapper === true, agent: agentFactsOf(f) }), ...(dcA ? { daemon: dcA } : {}), ...(isServerVaultFill ? { cdpUrl: undefined, env: [] } : envBasis(f, { k, pairs: r.env, ephemeral: false })), handles: v.handles, isDefault: !!v.attachment.isDefault, at: resolvedAt, ...(await dialogAnswerFor(k, f, r.profile && r.profile.id, { verb, arm: !isServerVaultFill, started: true, argv: Array.isArray(req.body?.argv) ? req.body.argv.map(String).slice(0, 4) : null })), ...displayNoteOf(r.browser, resolvedAt) });
  } catch (e) { fail(res, e); }
});
/** lane jobs-browser (B-dbc1): a job's command runs in its OWNER conversation's pinned / default profile (the owner's set,
 *  read — never changed: no pin attach, no `told`, no stamp) under the job's OWN lease (its child handle ⇒ its own
 *  window); a takeover of the job's window pauses the job alone. No profile ⇒ `job_no_profile`. */
async function resolveForJob(req, res, k, f) {
  const B = require('../browser-profiles.js'), J = require('../browser-job-principal.js');
  try {
    const verb = B.auditVerbOf(Array.isArray(req.body?.argv) ? req.body.argv.map(String) : []);
    const isServerVaultFill = consumeVaultFillTicket(req, f);
    const jv = J.jobResolveVerdict(B.resolveHandle({ set: k.setFor(f.ownerKey), handle: req.body?.handle || '', subagent: false }));
    if (!jv.ok) return failVerdict(res, { ...jv, handles: [] });
    const r = await k.attach({ profileId: jv.profileId, browserKey: f.browserKey, sessionId: f.sessionId || null, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable });
    { const g = await cliGoneVerdict(k, r.browser); if (g) return failVerdict(res, g); }
    k.tell(f.browserKey);
    const v = k.resolveFor({ browserKey: f.browserKey, handle: '', verb });
    if (!v.ok) return failVerdict(res, v);
    if (await liveFillRefusal(res, k, f, r.profile && r.profile.id, req, verb)) return;
    const at = typeof k.clock === 'function' ? k.clock() : Date.now();
    res.json(foldDriverEnv({ ok: true, kind: 'attachment', job: true, handle: v.handle, ...attachAnswer(r, { cdp: req.body?.wrapper === true, agent: agentFactsOf(f) }), ...(isServerVaultFill ? { cdpUrl: undefined, env: [] } : envBasis(f, { k, pairs: r.env, ephemeral: false })), handles: v.handles, isDefault: true, at, ...(await dialogAnswerFor(k, f, r.profile && r.profile.id, { verb, arm: !isServerVaultFill, started: true, argv: Array.isArray(req.body?.argv) ? req.body.argv.map(String).slice(0, 4) : null })), ...displayNoteOf(r.browser, at) }));   // row B-4112: the job's answer folds the pair like an agent's (the one fold)
  } catch (e) { fail(res, e); }
}
/** lane browser-resume B (§3.9): what a start did with the conversation's KEPT browser, as the agent's answer — ONE field
 *  per kind, each with its sentence (PURE src/browser-kept.js): `restored` (its kept tabs reopened by themselves — D2),
 *  `resumed` (the user resumed it / handed it back: the tab that is current; their note when the stash could not take it),
 *  `kept` (its tabs are kept, not reopened — `vibespace-browser resume` does that). Its own tabs only (its own key). */
function keptAnswerOf(kept) {
  if (!kept || typeof kept !== 'object') return {};
  const KB = require('../browser-kept.js');
  if (kept.kind === 'resumed') return { resumed: { handedBack: !!kept.handedBack, tabs: Array.isArray(kept.tabs) ? kept.tabs.length : 0, current: (Array.isArray(kept.tabs) && kept.tabs[kept.currentIndex]) || null, text: KB.resumedNoteText({ note: kept.note || '', tabs: kept.tabs || [], currentIndex: kept.currentIndex, handedBack: !!kept.handedBack, drove: !!kept.drove }) } };
  if (kept.kind === 'restored') return { restored: { opened: kept.opened || 0, skipped: Array.isArray(kept.skipped) ? kept.skipped : [], current: kept.current || null, text: KB.restoredNoteText({ why: kept.why, opened: kept.opened || 0, skipped: kept.skipped || [], current: kept.current || null }) } };
  if (kept.kind === 'kept') return { kept: { tabs: kept.tabs || 0, why: kept.why || null, text: KB.keptNoteText({ why: kept.why, tabs: kept.tabs || 0, logins: kept.logins !== false }) } };
  return {};
}
/** lane browser-resume B: `vibespace-browser resume` — THIS conversation's own browser, started (if it is not) with its
 *  kept tabs reopened, or (running) its waiting tabs reopened as new tabs. Never a named profile's (it keeps its own
 *  logins and is opened by any page verb), never a helper's. While the user drives it: `browser_paused` like any verb. */
router.post('/api/agent/browser/resume', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const B = require('../browser-profiles.js');
  const h = String(req.body?.handle || '').trim();
  try {
    if (h && B.isChildKey(h)) return res.status(409).json({ error: 'a helper\'s browser is not kept — `resume` reopens the conversation\'s own browser', code: 'child_not_kept' });
    if (h) return res.status(409).json({ error: `\`resume\` is for this conversation's own browser — "${h.slice(0, 60)}" is a named profile: it keeps its own logins, and any page verb on it opens it`, code: 'not_kept' });
    const pairs = managedPairs(f);
    if (!pairs) return res.status(409).json({ error: 'this session\'s browser is not one VibeSpace keeps (the shared browser, or a session on another machine) — nothing to resume', code: 'not_kept' });
    const paused = typeof k.pausedVerdictFor === 'function' ? k.pausedVerdictFor(f.browserKey, null, { verb: 'resume' }) : null;
    if (paused) return failVerdict(res, paused);
    const r = await k.resumeFor({ browserKey: f.browserKey, sessionId: f.sessionId, envPairs: pairs, sessionName: sessionNameOf(f), variant: f.session._browserVariant || null, by: 'agent' });
    stampActive(f, '');
    ensureBindingOnce(f);
    res.json({ ok: true, already: !!r.already, ...keptAnswerOf(r.kept), ...waitedOf(r) });
  } catch (e) { fail(res, e); }
});
/** lane browser-resume C (§3.9, the owner's ruling 3): THE AGENT'S `tab` VERBS on a SHARED profile's browser — its own tabs
 *  only (list / new / switch / close). The CLI routes a `tab` verb here after its /resolve on an attachment; the keeper
 *  judges again from the SESSION's key (resolveFor first: browser_paused while the user drives, profile_changed, the
 *  handles), reads the tabs once and runs at most ONE act under this conversation's own session — another holder's tab is
 *  `not_your_tab` before anything runs. `passthrough` = a browser that holds only this conversation's tabs (its own, a
 *  helper's, a mediated lease): the CLI runs the binary as before. Registered after the belt (every answer walked). */
router.post('/api/agent/browser/tab', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    if (typeof k.agentTabAct !== 'function') return res.json({ ok: true, passthrough: true, why: 'this server has no tab fence' });
    // B-21cc (r2849 (2)): a tab act on the server's road (any but a list — a refused or a failed one too) moves the tab the
    // conversation's driver is on: a mover at its start and at its end
    const movesR = tabArgvMoves(Array.isArray(req.body?.argv) ? req.body.argv : []) && ctx.dialogs && typeof ctx.dialogs.moveTab === 'function'; // r2992 (7): the one verdict
    if (movesR) { try { ctx.dialogs.moveTab('tab-route', { browserKey: f.browserKey }); } catch { /* optional */ } }
    let r;
    try { r = await k.agentTabAct({ browserKey: f.browserKey, handle: String(req.body?.handle || ''), argv: Array.isArray(req.body?.argv) ? req.body.argv.map(String).slice(0, 12) : [], facts: seamFacts(f) }); }   // 主开发 r9308 LAW A: the seam is handed the route's facts
    finally { if (movesR) { try { ctx.dialogs.moveTab('tab-route', { browserKey: f.browserKey }); } catch { /* optional */ } } }
    if (!r.ok) return failVerdict(res, r);
    if (!r.passthrough) stampActive(f, r.profileId || '');
    // 2.369.199 integration (lane site-reset verify r4 #1 × lane browser-resume C): a fenced `tab new` NAMES its tab (the
    // binary's ack the keeper read) — the dialog watch binds it to THIS conversation, as the CLI's audit does for an unfenced one
    if (r.opened) {
      const ack = r.opened.ack || r.opened.targetId || null;
      if (ack && ctx.dialogs && typeof ctx.dialogs.bindTab === 'function') { try { const t = dialogTargetFor(k, f, r.profileId); if (t.ok) ctx.dialogs.bindTab(t, ack); } catch (e) { console.warn('[browser] the new tab was not bound to its conversation — ' + (e && e.message)); } }
      const { ack: _ack, ...opened } = r.opened; r.opened = opened;
    } else if (r.switched && r.switched.targetId && ctx.dialogs && typeof ctx.dialogs.noteActiveTab === 'function') {
      try { const t = dialogTargetFor(k, f, r.profileId); if (t.ok) ctx.dialogs.noteActiveTab(t, r.switched.targetId); } catch { /* optional */ }
    }
    // 主开发 r15380 (3): the tab this door's own verb opened or switched to is the conversation's tab — told to the live view's bridge here,
    // as the audit road tells an unfenced one (row B-1202: on a shared profile the view never followed, the CLI's audit does not see these)
    { const tidR = (r.opened && r.opened.targetId) || (r.switched && r.switched.targetId) || null;
      if (tidR && !r.passthrough && typeof ctx.agentTab === 'function') { try { ctx.agentTab({ sessionId: f.sessionId, browserKey: f.browserKey, profileId: r.profileId, targetId: tidR }); } catch { /* optional */ } } }
    res.json(r);
  } catch (e) { fail(res, e); }
});
router.post('/api/agent/browser/new-child', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const B = require('../browser-profiles.js');
  try {
    const c = k.newChild({ browserKey: f.browserKey, sessionId: f.sessionId });
    require('../server/browser-helpers.js').noteChild(f.session, c.handle); // MULTIVIEW §4: the mint half of the witness pairing
    const env = await childEnvOf(f, c.handle);
    k.tell(f.browserKey);
    answerKept(k, res, { ...c, env: env.pairs, unset: env.unset, handles: k.setFor(f.browserKey).handles });
  } catch (e) { fail(res, e); }
});
/** 主开发 r15413: the verbs whose work the hub does itself (its watch, its vault, its stores) — the browser's driver runs no command for them, so its
 *  stream owes none. `tab` too: on a shared profile the hub lists the tabs itself, and a tab verb has its own fact (the tab it reports, ctx.agentTab). */
const HUB_RUN_VERBS = Object.freeze(['answer', 'surfaces', 'dialog', 'fill', 'passkey', 'permission', 'site-reset', 'stop', 'tab']);
router.post('/api/agent/browser/audit', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    const ref = req.body?.profile;
    const p = ref ? (k.profileByRef(ref) || null) : null;
    const a = !p || p.ambiguous ? k.setFor(f.browserKey).attachments.find((x) => x.alias === String(ref || '').trim()) : null;
    // takeover C3: this conversation's (or its child's) managed ephemeral record names the line too — never another's
    const eph = !a && (!p || p.ambiguous) && ref && typeof k.profile === 'function' ? k.profile(String(ref)) : null;
    const ephOk = !!(eph && eph.ephemeral && eph.owner && require('../browser-profiles.js').parentKeyOf(eph.owner.id) === f.browserKey);
    const profileId = a ? a.profileId : (p && !p.ambiguous ? p.id : (ephOk ? eph.id : null));
    // P4 (§7.4 step 1): a navigation stamps the lease's lastUrl — the URL a switch re-opens; the audit LINE stays verb-only
    if (profileId && typeof req.body?.url === 'string') k.noteLeaseUrl(f.browserKey, profileId, req.body.url);
    k.audit({ sessionId: f.sessionId, browserKey: f.browserKey, profileId, verb: req.body?.verb, ok: req.body?.ok !== false });
    // row B-a756: the driver answered this command that the browser it started had ended: one with nothing behind it is taken away here, and the CLI runs the command once more
    let empty = null;
    if (ephOk && typeof req.body?.earlyExit === 'string' && typeof k.earlyExitMet === 'function') { try { empty = await k.earlyExitMet(profileId, { code: req.body.earlyExit.slice(0, 12), closes: String(req.body?.verb || '') === 'close', since: Number(req.body?.since) || 0, met: Number(req.body?.met) || 0 }); } catch (e) { empty = { taken: false, why: 'left' }; console.warn(`[browser] ${profileId}: its empty driver was not judged (${(e && e.code) || 'an error'})`); } }
    // lane browser-resume C: an attachment's FIRST command bound a tab of its own — its first tab ROOT (once per lease; bounded)
    // lane browser-surfaces: `answer` / `surfaces` never reach the browser CLI — the root (read through ITS daemon, which a held page holds) waits for a verb that does
    if (profileId && !ephOk && req.body?.ok !== false && !['answer', 'surfaces'].includes(String(req.body?.verb || '')) && typeof k.bootstrapTabRoot === 'function') { try { await k.bootstrapTabRoot(profileId, f.browserKey); } catch { /* the roots are learned at the next tab act */ } }
    // THE AGENT IS TOLD (the owner's ruling, 2026-09-27 — "告知agent发生了打断"): a takeover that began at or after this
    // command's /resolve caught it in flight — the CLI prints it by name and exits as a refusal. A child handle's pair is
    // its own key (a helper's browser); an unmanaged / ephemeral command asks the conversation's own pair.
    const since = Number(req.body?.since) || 0;
    let interrupted = null;
    if (since > 0 && typeof k.interruptionFor === 'function') {
      const child = typeof req.body?.handle === 'string' && require('../browser-profiles.js').isChildKey(req.body.handle) && require('../browser-profiles.js').parentKeyOf(req.body.handle) === f.browserKey ? req.body.handle : null;
      // verify r6: a mediated lease's aborted calls may still be answered by the browser (a fill's text LANDED) — wait, bounded, so the words are true
      if (!child && profileId && typeof k.awaitInterruptionSettled === 'function') { try { await k.awaitInterruptionSettled({ browserKey: f.browserKey, profileId }); } catch { /* the answer below stands */ } }
      interrupted = k.interruptionFor({ browserKey: child || f.browserKey, profileId: child ? null : profileId, since, verb: req.body?.verb }); // verify r5: the interrupted verb joins the handback's re-run list
    }
    // lane browser-stuck: what the verb ran into — a dialog it opened (an alert accepted, a confirm held), the notes it was
    // not told, the verb's outcome for the unresponsive verdict (a timeout, or `dialog` = the CLI cut it at a dialog)
    // verify r4 #1 (site-reset): a `tab new` that succeeded NAMES its tab (the CLI read the binary's own ack) — the watch binds it
    // to THIS conversation before the fact after the verb is read (never "the verb that happened to be in flight")
    const tabObj = req.body?.tab && typeof req.body.tab === 'object' ? req.body.tab : null;
    const tabTid = tabObj && typeof tabObj.targetId === 'string' ? tabObj.targetId.slice(0, 64) : null;
    const tabAck = tabObj && tabObj.new && tabTid ? tabTid : null;
    // B-21cc (r2849 (2)): the END of the conversation's own tab verb (any but a list — a failed or a closing one too) — before the ack
    // below is remembered, so the ack stands after it. r2992 (7): the CLI hands the command as typed (`tabArgv`), judged by the SAME
    // verdict /resolve uses; a CLI that hands only a sub-verb (`tabVerb`) is judged on it, and one that hands neither counts
    { const v0 = String(req.body?.verb || '');
      const moves = v0 === 'tab' ? (Array.isArray(req.body?.tabArgv) ? tabArgvMoves(req.body.tabArgv) : typeof req.body?.tabVerb === 'string' ? tabArgvMoves(['tab', ...(req.body.tabVerb ? [req.body.tabVerb] : [])]) : true) : (v0 === 'batch' && req.body?.tabVerb === 'batch');
      if (moves && ctx.dialogs && typeof ctx.dialogs.moveTab === 'function') { try { ctx.dialogs.moveTab('tab-verb', { browserKey: f.browserKey }); } catch { /* optional */ } } }
    // row B-8b15 (r8201 (5)): the driver's `frame <x>` scope is marked only when that verb SUCCEEDED (its end, here)
    if (profileId && String(req.body?.verb || '') === 'frame' && ctx.dialogs && typeof ctx.dialogs.noteFrameVerbEnd === 'function') { try { const tF = dialogTargetFor(k, f, profileId); if (tF.ok) ctx.dialogs.noteFrameVerbEnd(tF, req.body?.ok === true); } catch { /* optional */ } }
    // row B-8b15 (主开发 r8038): a press the CLI REFUSED as covered (nothing ran) — its step is written by the hub (the taps only)
    if (profileId && req.body?.cover && typeof req.body.cover === 'object' && req.body.cover.state === 'covered') {
      try { const tC = dialogTargetFor(k, f, profileId); if (tC.ok) ctx.traceCoverAct?.({ sessionId: f.sessionId, profileId: tC.ephemeral ? null : tC.profileId, verb: String(req.body?.verb || ''), target: typeof req.body?.target === 'string' ? req.body.target.slice(0, 200) : '', cover: req.body.cover }); } catch { /* optional */ }
    }
    // B-23e3's last part follow 4 (主开发 r12611): the tab the CLI read at its navigation verb's END (the driver idle), handed because the
    // hub said it did not know it — noted as the conversation's active tab (a later mover outranks it by number, as any ack)
    if (profileId && typeof req.body?.activeTab === 'string' && ctx.dialogs) { try { noteLearntTab(ctx.dialogs, dialogTargetFor(k, f, profileId), req.body, tabTid); } catch { /* optional */ } }
    if (profileId && tabObj && (tabObj.switched || tabObj.new) && tabTid && ctx.dialogs && typeof ctx.dialogs.noteActiveTab === 'function') {
      try { const t0 = dialogTargetFor(k, f, profileId); if (t0.ok) ctx.dialogs.noteActiveTab(t0, tabTid); } catch { /* optional */ }
    }
    // int347: `daemonSaw` = the dialog type the verb's own daemon printed (its «… dialog is blocking the page» line) — awaited on the watch
    const saw = req.body?.daemonSaw && typeof req.body.daemonSaw === 'object' && typeof req.body.daemonSaw.type === 'string' ? { type: req.body.daemonSaw.type.slice(0, 24) } : null;
    const dlg = profileId ? await dialogAnswerFor(k, f, profileId, { arm: false, outcome: req.body?.dialog ? 'held-by-dialog' : req.body?.loop ? 'loop' : req.body?.timedOut ? 'timeout' : 'ok', ended: true, bind: tabAck, saw }) : (endVerb(f), {}); // lane site-reset: a verb cut at a navigation loop is not a timeout (the loop explains it)
    // row B-1202 (主开发 r7635): the tab the CLI reports (`tab new`, `tab <id>`, `window new`) is the conversation's tab — the live view's
    // bridge is told; it moves the session there by the session's own `tab <id>` only where the daemon's stream names another tab active.
    // row B-b134 (主开发 r15565 (2)): ONLY a tab that is this conversation's own by the hub's table (after the bind above: a `tab new`'s is
    // bound to it there) — another conversation's tab, or nobody's, is named to no view and in no line of the journal
    if (profileId && tabObj && (tabObj.switched || tabObj.new) && tabTid && typeof ctx.agentTab === 'function') {
      try {
        const t = dialogTargetFor(k, f, profileId); // the view of a helper's own browser stands under the helper's key
        if (ownsReportedTab(k, t, tabTid, { opened: tabObj.new === true })) ctx.agentTab({ sessionId: f.sessionId, browserKey: t.browserKey, profileId, targetId: tabTid });
        else console.log(`[browser] ${f.browserKey} on ${profileId}: the tab its CLI reported is not one of its own by the hub's table — its live view is not told`);
      } catch { /* optional */ }
    } else if (profileId && typeof req.body?.activeTab === 'string' && typeof ctx.agentTab === 'function') {
      // 主开发 r15380 (1): the tab a navigation verb ENDED on (read by the CLI): nothing to follow — a stream that does not list it is another
      // driver's (row B-b134: one of its own by the hub's table, as above)
      try { const t = dialogTargetFor(k, f, profileId); if (ownsReportedTab(k, t, req.body.activeTab)) ctx.agentTab({ sessionId: f.sessionId, browserKey: t.browserKey, profileId, targetId: req.body.activeTab, seen: true }); } catch { /* optional */ }
    }
    // 主开发 r15413 (i): a verb the browser's own driver ran has ENDED — a live view whose stream mirrored nothing since it began (`since`)
    // stands on another driver's. Never a verb the hub itself runs, never one that failed (it may have reached no driver); a helper's verb names its own key
    if (profileId && since > 0 && req.body?.ok !== false && !HUB_RUN_VERBS.includes(String(req.body?.verb || '')) && typeof ctx.agentVerb === 'function') {
      const kid = typeof req.body?.handle === 'string' && require('../browser-profiles.js').isChildKey(req.body.handle) && require('../browser-profiles.js').parentKeyOf(req.body.handle) === f.browserKey ? req.body.handle : null;
      try { ctx.agentVerb({ sessionId: f.sessionId, browserKey: kid || f.browserKey, profileId, since }); } catch { /* optional */ }
    }
    if (profileId && Array.isArray(req.body?.snapshotRefs) && ctx.dialogs && typeof ctx.dialogs.noteSnapshot === 'function') {
      try { const tSnap = dialogTargetFor(k, f, profileId); if (tSnap.ok) await ctx.dialogs.noteSnapshot(tSnap, { parsedRefs: req.body.snapshotRefs.slice(0, 16384), since }); } catch { /* optional */ } // B-21cc (r2849): no read — the verb's own /resolve instant decides whether a mover came between
    }
    // lane site-reset: a verb the loop CUT keeps its session's daemon waiting until 0.38.1's own timeout — remembered, said
    if (req.body?.loop === 'cut' && since > 0) { try { ctx.dialogs?.noteCut?.(f.browserKey, since); } catch { /* optional */ } }
    if (dlg.dialog && ctx.dialogs && typeof ctx.dialogs.busyFor === 'function') { const b = ctx.dialogs.busyFor(f.browserKey); if (b > 0) dlg.dialog.busy = require('../browser-stuck.js').busyText(b); }
    // lane browser-propose step 2: a navigation's FINAL url + title (the CLI read them off the browser CLI's own result)
    // against the PURE sign-in refusal table — a HINT the CLI prints like the 403/429 one, never a detection
    const nav = req.body?.nav && typeof req.body.nav === 'object' ? req.body.nav : null;
    const hint = nav ? require('../browser-switch.js').navHint({ url: typeof nav.url === 'string' ? nav.url.slice(0, 4096) : '', title: typeof nav.title === 'string' ? nav.title.slice(0, 4096) : '' }) : null;
    // lane browser-propose step 3: a proposal the user REJECTED is told ONCE — at this conversation's next navigation to
    // that host (the requested url or where it landed)
    let rejected = null;
    if (ctx.proposals && typeof ctx.proposals.rejectionFor === 'function' && (typeof req.body?.url === 'string' || nav)) {
      for (const u of [nav && typeof nav.url === 'string' ? nav.url : null, typeof req.body?.url === 'string' ? req.body.url : null]) {
        if (!u || rejected) continue;
        try { rejected = ctx.proposals.rejectionFor({ browserKey: f.browserKey, host: u }); } catch { rejected = null; }
      }
    }
    // verify r1 V1 (lane browser-propose): what a wrapped browser's site list REFUSED while this verb ran — its own profile's
    // proxy (one per wrapped engine profile), a profile this conversation HOLDS a lease on (never another's refusals), since the
    // verb's /resolve — by name, so the agent can tell the user exactly which site the page needs instead of reading a blank page
    let egressRefused = null;
    if (profileId && since > 0 && typeof k.egressRefusals === 'function' && typeof k.leasesFor === 'function' && k.leasesFor(f.browserKey).some((l) => l.profileId === profileId)) {
      try { const hosts = k.egressRefusals(profileId, since); if (hosts.length) egressRefused = { hosts, text: require('../browser-switch.js').egressRefusedText(hosts, typeof k.egressEngineOf === 'function' ? k.egressEngineOf(profileId) : null) }; } catch { egressRefused = null; } // lane engine-spi-egress: an engine's own list by its name
    }
    // lane tailnet-names (LAW 2): a navigation that FAILED on a tailnet host is told why THROUGH TAILSCALE, by name and by its
    // cause (r2: the CLI's net::ERR_* — a certificate, a refused port, no answer; the plugin off, not signed in, not a device,
    // this browser started before Tailscale was up, its own proxy won) — never «cannot resolve»; an agent's answer never lists
    // the person's devices (audience 'agent'); a failure that is no network error (a dialog, a prompt) says nothing of Tailscale
    let tailnet = null;
    const netCause = typeof req.body?.netError === 'string' ? req.body.netError.slice(0, 80) : null; // r3: a CDP timeout (`timedOut`) is never a network cause
    if (req.body?.ok === false && typeof req.body?.url === 'string' && netCause) {
      try { const m = require('../server/tailnet-door.js').missFor(req.body.url.slice(0, 4096), { failed: true, cause: netCause, audience: 'agent', launched: profileId && typeof k.tailnetOf === 'function' ? k.tailnetOf(profileId) : undefined }); if (m) tailnet = { why: m.why, text: m.text }; } catch { tailnet = null; }
    }
    // lane browser-viewport-answer (B-6dae ①): the agent's own `set viewport|device` — the page's size read AFTER it (or instead
    // of it: a pin ruled), ONE line the CLI prints and ONE trace row (the bridge's)
    const vpq = req.body?.viewport && typeof req.body.viewport === 'object' ? req.body.viewport : null;
    let viewport = null;
    if (vpq && ctx.browserViewport) { try { viewport = await ctx.browserViewport.answer({ sessionId: f.sessionId, profileRef: typeof vpq.handle === 'string' ? vpq.handle.slice(0, 200) : '', argv: Array.isArray(vpq.argv) ? vpq.argv.slice(0, 16).map((x) => String(x).slice(0, 200)) : [], ran: vpq.ran !== false }); } catch { viewport = null; } }
    // B-5f2e (line 2): a snapshot, or a verb that failed, on a tab that holds a frame of another site — whose frame, by name
    // (the watch's kept targets: no CDP call); the CLI prints it after a snapshot and after the driver's own «not found»
    let otherSiteFrame = null;
    if (profileId && ctx.dialogs && typeof ctx.dialogs.otherSiteFramesFor === 'function' && (req.body?.verb === 'snapshot' || req.body?.ok === false)) {
      // B-21cc (r2849 (5)): asked of the tab the watch knows WITHOUT a read (its only tab, or the last ack no mover followed) — silent rather than wrong
      try { const tF = dialogTargetFor(k, f, profileId); if (tF.ok) { const tidF = typeof ctx.dialogs.rememberedTabOf === 'function' ? ctx.dialogs.rememberedTabOf(tF) : null; otherSiteFrame = tidF ? ctx.dialogs.otherSiteFramesFor(tF, { targetId: tidF }) : null; } } catch { otherSiteFrame = null; }
    }
    let scrubbed = null, scrubChecked = false;
    // line 1051's follow (主开发 r4754 (1)): an output POSTED is answered with a word either way — `scrubChecked: true` when the hub
    // checked it (`scrubbed` beside it where the text changed), HTTP 409 `scrub_unchecked` by name where it could not (no browser of
    // this conversation by that name; the conversation's lease ended between the resolve and this audit; no scrub on this hub). The
    // CLI prints its own copy ONLY on that word. The check needs the lease: one on a browser the conversation does not hold would
    // tell it whether a text holds that browser's value.
    if (req.body?.output && typeof req.body.output === 'object') {
      const can = !!(ctx.dialogs && typeof ctx.dialogs.scrubOutput === 'function');
      const t = profileId && can ? dialogTargetFor(k, f, profileId) : { ok: false, code: can ? 'not-found' : 'no_scrub' };
      if (!t.ok) {
        const why = t.judged ? t.code : t.code === 'not_attached' ? 'not_attached' : t.code === 'no_scrub' ? 'no_scrub' : 'not-found';   // 主开发 r9308: the judge's own code through its own door
        // r4795: the lease ends mid-command only by a DETACH — the conversation's own, or the person's in VibeSpace (the UI's detach, «Only
        // <other chat>», a pin moved); a takeover alone keeps it. Said as that, never «attach it again»
        const said = t.judged ? String(t.error || t.code) : why === 'not_attached' ? 'this conversation no longer holds that browser: it was detached while the command ran (by this conversation, or by the person in VibeSpace)' : why === 'no_scrub' ? 'this hub has no output scrub' : 'no browser of this conversation by that name';
        const sz = (x) => (typeof x === 'string' ? Buffer.byteLength(x, 'utf8') : 0);
        return res.status(409).json({ error: `the hub could not check this command's output for vault values (${said})`, code: 'scrub_unchecked', why, sizes: { out: sz(req.body.output.out), err: sz(req.body.output.err) }, ...(interrupted ? { interrupted } : {}) });
      }
      // row B-360d (主开发 r4523): a half past the on-loop figure is scrubbed off the loop and AWAITED; a refusal answers by name (a code
      // and the sizes, never a value or a piece of the output) — the CLI then refuses [login_fill_live] and prints nothing
      if (t.ok) {
        const sc = await ctx.dialogs.scrubOutput(t, req.body.output);
        // line 1051's follow (r4754 (2)): a half past the text cap (an older CLI's 16 MiB) is refused by name, never handed to the worker
        if (sc && sc.refused && sc.tooLarge) return res.status(413).json({ error: `this command's output is larger than the hub's vault scrub takes at once (${sc.cap} bytes a half)`, code: 'scrub_too_large', cap: sc.cap, sizes: sc.sizes || null, ...(interrupted ? { interrupted } : {}) });
        if (sc && sc.refused) return res.status(503).json({ error: `the browser output could not be scrubbed off the hub's loop (${sc.refused})`, code: 'scrub_refused', why: String(sc.refused), ...(sc.over ? { workBound: true } : {}), sizes: sc.sizes || null, ...(interrupted ? { interrupted } : {}) });   // r4795: an interruption rides every refusal
        scrubChecked = !!(sc && typeof sc.out === 'string' && typeof sc.err === 'string');   // the positive word: checked, nothing raw left
        if (scrubChecked && sc.changed) scrubbed = { out: sc.out, err: sc.err };
      }
    }
    res.json({ ok: true, ...(empty ? { empty } : {}), ...(viewport ? { viewport } : {}), ...(interrupted ? { interrupted } : {}), ...dlg, ...(hint ? { hint } : {}), ...(rejected ? { proposalRejected: { site: rejected.site, text: rejected.text } } : {}), ...(tailnet ? { tailnet } : {}), ...(otherSiteFrame ? { otherSiteFrame } : {}), ...(egressRefused ? { egressRefused } : {}), ...(scrubChecked ? { scrubChecked: true } : {}), ...(scrubbed ? { scrubbed } : {}) });
  } catch (e) { fail(res, e); }
});
// ── lane browser-stuck (2026-09-28, the owner's ruling "让agent知道这个对话框的存在和交互能力"): A PAGE DIALOG IS A FACT OF THE
// AGENT'S VERB. The dialog watch (src/server/browser-dialogs.js) holds a Page-enabled CDP socket on every tab of a local
// browser BEFORE the verb runs (measured: only such a client can see or answer a dialog); the verb's /resolve and /audit
// answers carry what it sees (`dialog`), the CLI keeps a long-poll on it while the verb runs (the verb returns
// `dialog_open` at the event, never after the 30 s timeout), and the agent's `dialog accept|dismiss` answers through it.
/** The browser a dialog question names — ONE of this conversation's own: its (or a helper's) managed ephemeral record,
 *  or a named profile it holds a lease on. Never another conversation's (a page dialog is that page's content). */
/** B-21cc (r2992 (7)): ONE verdict for every road (/resolve, /audit, the server's tab road) — whether a tab command moves the tab its
 *  driver is on: a LIST moves nothing (`tab`, `tab list`, with or without --json); a command that does not parse counts (fail closed). */
function tabArgvMoves(argv) {
  const tw = require('../browser-tabs.js').parseTabArgv((Array.isArray(argv) ? argv : []).map(String).slice(0, 12));
  return !(tw && tw.ok && tw.act === 'list');
}
/** row B-a64a (主开发 r9250): THE ONE JUDGE, asked by each SEAM a route gets its lease from (dialogTargetFor, actTargetFor, the restart's pick;
 *  the keeper's own tab act and the bridge's fixed size ask the keeper's judgeHeldAct themselves) — for THAT lease, named or the default
 *  the seam picked, by the resolve's own facts: null = go on; else the refusal {ok:false, code, error, remedy?} (groups_unreadable at once,
 *  groups_unread_bound past the lease's bound, not_owner with its lease re-judged). Nothing is loosened. */
/** 主开发 r9308 LAW A: THE ONE MAKER of the facts a seam judges with — the route's own, as it admitted the caller (a conversation's
 *  sessionFacts, a job's jobFactsOf); every seam that serves a request is handed these, none builds its own. No task list read ⇒ none
 *  handed (the keeper's own reader then says «not read», never «no»). */
/** 主开发 r12505 M1: the unreadable mark carried WHOLE — a cause word (a job's road) stays itself, anything else is yes / no */
const unreadMark = (u) => (typeof u === 'string' && u ? u : !!u);
function seamFacts(f) { return { taskIds: f && Array.isArray(f.taskIds) ? f.taskIds : undefined, groupsUnreadable: unreadMark(f && f.groupsUnreadable), conversationKeys: f && Array.isArray(f.conversationKeys) ? f.conversationKeys : null }; }
const JUDGED = Symbol('the judge asked once a request');
function judgedLease(k, f, profileId) {
  if (!k || typeof k.judgeHeldAct !== 'function' || !profileId) return null;
  const memo = f ? (f[JUDGED] || (f[JUDGED] = new Map())) : null, pid = String(profileId);   // 主开发 r9308: ONCE a request, its reply reused (the audit road asked up to seven times)
  if (memo && memo.has(pid)) return memo.get(pid);
  let v = null;
  try { v = k.judgeHeldAct({ profileId: pid, browserKey: f.browserKey, sessionId: f.sessionId || null, facts: seamFacts(f) }); }
  catch (e) { v = { ok: false, code: (e && e.code) || 'error', error: String((e && e.message) || e) }; }
  const out = v ? { ok: false, code: v.code, error: v.error, judged: true, ...(v.remedy ? { remedy: v.remedy } : {}) } : null;   // r9308: `judged` — a fence reads it as a refusal (LAW D)
  if (memo) memo.set(pid, out);
  return out;
}
/** the takeover request's seam: inputTargetFor's pick (a name, else the default or the only one), then the one judge for that lease */
function actTargetFor(k, f, ref, { letGo = false } = {}) {
  const t = inputTargetFor(k, f, ref);
  if (!t.ok || !t.profileId || letGo) return t;
  return judgedLease(k, f, t.profileId) || t;
}
function dialogTargetFor(k, f, profileId) {
  // row B-a64a (r9250): THE SEAM — a lease only after the one judge said yes for it; a 4th argument { letGo: true } marks an act that only lets go
  const letGo = !!(arguments[3] && arguments[3].letGo === true);
  const B = require('../browser-profiles.js');
  let p = null; try { p = profileId ? k.profile(String(profileId)) : null; } catch { p = null; }
  if (!p) return { ok: false, code: 'not-found', error: 'that is not a browser of this conversation' };
  if (B.isEphemeralProfile(p)) {
    if (B.parentKeyOf(p.owner.id) !== f.browserKey) return { ok: false, code: 'not-found', error: 'that is not a browser of this conversation' };
    return { ok: true, profileId: p.id, ephemeral: true, sessionId: f.sessionId, browserKey: p.owner.id };
  }
  let held = false; try { held = k.leasesFor(f.browserKey).some((l) => l.profileId === p.id); } catch { held = false; }
  if (!held) return { ok: false, code: 'not_attached', error: 'this conversation holds no lease on that browser' };
  if (!letGo) { const jv = judgedLease(k, f, p.id); if (jv) return jv; }   // an act that only lets go (a passkey ask cancelled, its own tab closed) never asks
  return { ok: true, profileId: p.id, ephemeral: false, sessionId: f.sessionId, browserKey: f.browserKey };
}
/** row B-b134 (主开发 r15565 (2)): WHOSE A TAB IS, by the hub's own tables. Every tab of a conversation's own browser is its own. On a shared
 *  one the other holders are asked FIRST (the keeper's record of each one's tabs, the person's own browsing too): the watch's scope of a
 *  conversation holds the tab its live view shows, whoever made it. */
const hasTab = (l, id) => (Array.isArray(l) ? l : []).some((x) => String((x && x.targetId) || x).toUpperCase() === id);
function anotherHolds(k, t, id) {
  if (t.ephemeral || typeof k.holderTabs !== 'function') return false;
  const up = (x) => String(x || '').replace(/\.\d+$/, '');
  return require('../server/browser-dialogs.js').holdersOfKeeper(k)(t.profileId).some((h) => up(h.browserKey) !== up(t.browserKey) && hasTab(k.holderTabs(t.profileId, h.browserKey), id));
}
/** …is a REPORTED tab this conversation's: the watch's own tabs of it, or the keeper's record. `opened` = its CLI opened it just now and
 *  the watch has not seen it yet (a `window new`): nobody else names it, so it is its own. */
function ownsReportedTab(k, t, targetId, { opened = false } = {}) {
  if (!t || !t.ok || !targetId) return false;
  if (t.ephemeral) return true;
  const id = String(targetId).toUpperCase(), D = ctx.dialogs;
  if (anotherHolds(k, t, id)) return false;
  if (D && typeof D.ownTabs === 'function' && hasTab(D.ownTabs(t), id)) return true;
  if (typeof k.holderTabs === 'function' && hasTab(k.holderTabs(t.profileId, t.browserKey), id)) return true;
  return !!opened && (!D || typeof D.ownsTab !== 'function' || ['not-found', 'not_watched'].includes(D.ownsTab(t, targetId).code));
}
function endVerb(f, profileId = null) { try { ctx.dialogs?.verbEnded?.(f.browserKey, { profileId: profileId || null }); } catch { /* optional */ } }
/** lane vault-login r22: while a vault secret stands filled in a tab before submission/navigation, refuse reading/eval/capture verbs by name (`login_fill_live`). */
async function liveFillRefusal(res, k, f, profileId, req, verb) {
  const D = ctx.dialogs;
  if (!D || !profileId || typeof D.liveFillVerdictFor !== 'function') return false;
  const t = dialogTargetFor(k, f, profileId);
  if (!t.ok) { if (t.judged) { failVerdict(res, t); return true; } return false; }   // 主开发 r9308 LAW D: inside the fence a judged refusal is a refusal
  try { await D.arm(t.profileId, { target: t }); } catch { return false; }   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
  const rawBatch = Array.isArray(req.body?.batchVerbs) ? req.body.batchVerbs : null;
  const batchVerbs = rawBatch ? (rawBatch.length > 256 ? ['__overflow__'] : rawBatch.map((x) => String(x || ''))) : null;
  const rawArgv = Array.isArray(req.body?.argv) ? req.body.argv : null;
  const argv = rawArgv ? rawArgv.slice(0, 64).map((x) => String(x || '')) : null;
  const targetId = typeof req.body?.targetId === 'string' && req.body.targetId.trim() ? req.body.targetId.trim().slice(0, 64) : null;
  if (req.body?.fenceCheckOnly === true && targetId && targetId !== '__unknown__' && typeof D.noteActiveTab === 'function') {
    try { D.noteActiveTab(t, targetId); } catch { /* optional */ }
  }
  if (typeof D.recheckPostLiftFor === 'function') {
    let rc = null;
    try { rc = await D.recheckPostLiftFor(t, { verb, argv, batchVerbs, targetId }); } catch { rc = { ok: false, checkFailed: true, code: 'login_check_failed', error: 'VibeSpace could not check this tab — try again' }; }
    if (rc && rc.checkFailed) {
      const BL = require('../browser-login.js'), PT = require('../peer-text.js');
      const code = rc.code || 'login_check_failed';
      res.status(STATUS[code] || 409).json({ error: PT.toAgentText(BL.loginText({ ok: false, code, error: rc.error || 'VibeSpace could not check this tab — try again' }), { max: BL.TEXT_MAX }), code, ...(res.locals && res.locals.minted ? { minted: res.locals.minted } : {}) });
      return true;
    }
  }
  const lv = D.liveFillVerdictFor(t, { verb, argv, batchVerbs, targetId });
  if (lv && !lv.ok) {
    const BL = require('../browser-login.js'), PT = require('../peer-text.js');
    res.status(STATUS[lv.code] || 409).json({ error: PT.toAgentText(BL.loginText(lv), { max: BL.TEXT_MAX }), code: lv.code, ...(res.locals && res.locals.minted ? { minted: res.locals.minted } : {}) });
    return true;
  }
  if (req.body?.fenceCheckOnly === true) {
    res.json({ ok: true });
    return true;
  }
  return false;
}
/** `{dialog: {watched, open, text, notes, stuck}}` for a resolve / audit answer ({} without a watch). A resolve ARMS the
 *  watch first (bounded — it must be on the tab before the verb can open a dialog) and marks the verb running; an
 *  audit ends it and notes its outcome. Notes are told ONCE (consumed here). Never throws. */
async function dialogAnswerFor(k, f, profileId, { arm = true, started = arm, outcome = null, ended = false, verb = null, bind = null, saw = null, argv = null } = {}) {
  const D = ctx.dialogs;
  // int347 (the alert race): the verb's OWN daemon printed a page dialog ⇒ the watch's fact of it is AWAITED (its open /
  // close event, bounded) before the fact is read — never raced: an alert it accepted was told to the NEXT verb, and this
  // one printed the daemon's «blocking the page» line under a dialog that was already gone. Before the verb is ended: the
  // watch dates "this verb's dialog" from the verb's own start.
  if (saw && D && profileId && typeof D.waitSettled === 'function') { const t0 = dialogTargetFor(k, f, profileId); if (t0.ok) { try { await D.waitSettled(t0, { type: saw.type, verbKey: f.browserKey }); } catch { /* the fact as it stands */ } } }
  if (ended) endVerb(f, profileId);
  if (!D || !profileId) return {};
  const t = dialogTargetFor(k, f, profileId);
  if (!t.ok) return {};
  try {
    if (arm) await D.arm(t.profileId, { target: t });   // B-8b15 stage 1 (主开发 r9094, this ONE line): the belt reads the VERB's own tab
    // lane browser-swiftshader-cpu: a page frozen for idle paint is shown again BEFORE the verb runs (the CLI's /resolve door)
    if (arm && typeof D.thawPaint === 'function') { try { await D.thawPaint(t.profileId, { holder: t }); } catch { /* the verb runs on the page as it is */ } } // r2: THIS conversation's tabs only
    // verify r4 #1: the tab a `tab new`'s ack named is bound to this conversation FIRST — the fact below reads it as its own
    let bound = null;
    if (bind && typeof D.bindTab === 'function') { try { bound = D.bindTab(t, bind); } catch (e) { bound = { ok: false, code: 'bind_failed', error: String(e && e.message) }; } }
    const fct = D.factFor({ ...t, consume: true });
    // lane site-reset: a page-ACTING verb's instant (its page turn is the agent's, never a loop) — never one the CLI will
    // answer with the standing loop instead of running it (a refused click must not reset the loop it was refused for)
    if (arm) D.verbStarted(f.browserKey, { profileId: t.profileId, verb: fct.loop && !require('../browser-stuck.js').loopPasses(verb) ? null : verb });
    else if (started) D.verbStarted(f.browserKey, { profileId: t.profileId, verb: fct.loop && !require('../browser-stuck.js').loopPasses(verb) ? null : verb });
    // lane browser-shared-profile-freeze: THE TAB THE VERB ACTS ON, ASKED FIRST (bounded, through the watch's own session) —
    // a page-waiting verb on a tab that answers nothing is answered `page_busy` by name and never handed to the driver
    // (measured: a verb on a silent page holds that conversation's driver 20–60 s and its `tab new` / `tab list` behind it).
    // A named lease's tab is its own (`targetId`); on its ephemeral browser every tab of the conversation is asked.
    let pageBusy = null;
    const pkStands = !!(fct.passkey && ['passkey_open', 'passkey_ask'].includes(fct.passkey.state)); // (its own door, said first — the CLI's rule)
    // lane browser-x-in-window (B2): WHAT THE AGENT CANNOT SEE, SAID BY NAME — on the X road Chrome's own sign-in sheet (the
    // watch's native prompt: drawn inside the window, measured) or a dialog WINDOW of Chrome's over this conversation's window
    // (the display's rows: a GTK chooser, a print dialog) stands ⇒ the CLI answers its page verbs `dialog_open` with the title
    let native = null;
    try { native = require('../browser-picture.js').nativeDialogFact({ prompt: fct.prompt && fct.prompt.native ? fct.prompt : null, windows: !fct.open && !t.ephemeral && typeof k.nativeDialogsFor === 'function' ? await k.nativeDialogsFor(t.profileId, { browserKey: t.browserKey }) : [] }); } catch { native = null; }
    if (arm && verb && !fct.open && !fct.loop && !pkStands && !fct.prompt && !native && typeof D.pageAnswers === 'function' && !require('../browser-stuck.js').busyPasses(verb)) {
      // the lease's pinned tab when the keeper knows it, else the conversation's own tabs (the watch's scope: its holder tabs,
      // the live view's, the ones its verbs created) — page_busy only when NONE of them answers
      let cur = null; if (!t.ephemeral) { try { const l = (k.leasesFor(f.browserKey) || []).find((x) => x && x.profileId === t.profileId); cur = l && l.targetId ? String(l.targetId) : null; } catch { cur = null; } }
      try { pageBusy = require('../browser-stuck.js').pageBusyVerdict(await D.pageAnswers(t, { targets: cur ? [cur] : null })); } catch { pageBusy = null; }
    }
    // row B-8b15 (主开发 r8038): A PRESS ON A COVERED TARGET — the top page's own hit at the target's centre, read before the driver runs
    // (bounded, on a short session of its own); covered ⇒ the CLI refuses it by name; any doubt ⇒ «not judged», the driver runs as today
    let cover = null;
    if (arm && verb && Array.isArray(argv) && !fct.open && !fct.loop && !pkStands && !fct.prompt && !native && !pageBusy && typeof D.coverAt === 'function') {
      try { cover = await D.coverAt(t, { argv }); } catch { cover = null; }
      // a press NOT judged carries the note to its step (the recorder puts it on the driver's next command of the verb)
      if (cover && cover.state === 'not_judged') { try { ctx.traceCoverNote?.({ sessionId: f.sessionId, profileId: t.ephemeral ? null : t.profileId, verb, cover }); } catch { /* optional */ } }
    }
    // verify r1 A7: a timeout while the watch saw a navigation start on this conversation's tab and not commit is the
    // NETWORK's (a slow site) — never evidence of a hung page (three of them branded a browser "not responding" whose
    // next `open` answered in 96 ms)
    // verify r2 #5: …for LOADING_GRACE_MS from the run's first start (`over` past it: the timeouts count again), and the
    // agent is TOLD at every such timeout — the time so far and what to do (a page navigating in a loop was silence for ever)
    const loading = outcome === 'timeout' && fct.loading ? fct.loading : null;
    if (outcome) D.noteOutcome(t.profileId, { state: loading && !loading.over ? 'loading' : outcome, browserKey: t.browserKey }); // verify r1: the run is THIS conversation's
    const stuck = outcome && !fct.open ? D.factFor({ ...t, consume: false }).stuck : fct.stuck;
    // lane site-reset: a navigation LOOP standing on this conversation's tab (the block + the sentence) — a page-waiting verb is
    // answered with it at once, the ways out still run; at the audit it says what the verb ran into
    const fresh = outcome ? D.factFor({ ...t, consume: false }) : fct;
    const loop = fresh.loop;
    // verify r1: `loopShared` — some tab of a shared browser loops and this conversation's cannot be told apart (a kind only)
    const scrubOut = !!((arm || started) && typeof D.hasScrubSecrets === 'function' && D.hasScrubSecrets(t.profileId));
    const fencedTabs = (arm || started) && verb && typeof D.fencedTargetsFor === 'function' ? D.fencedTargetsFor(t) : [];
    const checkActiveTabFence = !!(fencedTabs.held || (fencedTabs.length && !require('../browser-login.js').liveFillVerdict({ verb, origin: fencedTabs[0].origin }).ok));   // round wm6qxcqcw (3): held ⇒ checked
    // B-23e3's last part follow 4 (主开发 r12611): the hub that does NOT know the tab this conversation's verbs act on says so to the CLI
    // (`learnTab`); the CLI reads its driver's active tab at the END of its navigation verb (the driver idle) and hands it in that verb's
    // audit (`activeTab`), where the watch notes it — never a read made while a passkey stands
    const learnTab = learnTabVerdict({ arm, verb, watched: fct.watched === true, pkStands, known: !!verbTabOf(D, t) });   // follow 5 (r12625 (1))
    return { ...(scrubOut ? { scrubOutput: true } : {}), ...(checkActiveTabFence ? { checkActiveTabFence: true } : {}), ...(learnTab ? { learnTab: true } : {}), dialog: { watched: fct.watched, profileId: t.profileId, passkey: fct.passkey ? agentPasskeyFor(D, t, fct.passkey) : null /* lane browser-passkey; r12513 (3): said against the verb's tab */, prompt: fct.prompt || null /* lane browser-ui-prompts */, open: fct.open, text: fct.text || '', notes: fct.notes, stuck: stuck ? stuck.text : null, blind: !!fct.blind, unattributed: !!fct.unattributed, loading: loading ? require('../browser-stuck.js').loadingText(loading, { now: loading.at }) : null, loop: loop || null, loopShared: !!fresh.loopShared, ...(bound ? { tabBound: { ok: !!bound.ok, code: bound.code || null } } : {}), ...(pageBusy ? { pageBusy } : {}), ...(native ? { native } : {}), ...(cover ? { cover } : {}) } };
  } catch (e) { console.warn(`[browser-dialog] ${f.browserKey}: the dialog fact was not read — ${e && e.message}`); return {}; }
}
/** The CLI's long-poll while its verb runs: answers at the first HELD dialog in this conversation's scope (the event),
 *  or `open: null` at `wait` (≤ 25 s — the CLI asks again while its verb still runs). */
router.get('/api/agent/browser/dialog', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  if (!D) return res.status(409).json({ error: 'VibeSpace does not watch page dialogs on this server', code: 'not_watched' });
  const t = dialogTargetFor(k, f, req.query.profile);
  if (!t.ok) return failVerdict(res, t);
  const wait = Math.max(0, Math.min(Number(req.query.wait) || 0, 25000));
  // lane site-reset: `loop=1` — the verb also ends at a navigation loop judged in its scope; `after` = the verb's own
  // resolve instant for a NAVIGATION verb (the old page's loop is not its own — the new page's is)
  const loopWanted = String(req.query.loop || '') === '1' ? { after: Math.max(0, Number(req.query.after) || 0) } : null;
  const ac = new AbortController();
  res.on('close', () => ac.abort());
  try {
    const hit = wait ? await D.waitForOpen(t, wait, { signal: ac.signal, loop: loopWanted, passkey: String(req.query.passkey || '') === '1', prompt: String(req.query.prompt || '') === '1' }) : null; // lane browser-passkey: `passkey=1` — an ACTING verb also ends at `passkey_open` (+ r2 of browser-ui-prompts: `prompt=1` — a navigating verb ends at an HTTP sign-in)
    if (ac.signal.aborted && !res.writable) return;
    const fct = D.factFor({ ...t, consume: false });
    const loop = hit && hit.loop ? { ...require('../browser-stuck.js').loopBlock(hit.loop), runStart: hit.loop.runStart, text: require('../browser-stuck.js').loopText(hit.loop) } : null;
    res.json({ watched: fct.watched, open: fct.open, text: fct.text || '', via: hit ? hit.via : null, eventAt: hit ? hit.at : null, answeredAt: Date.now(), ...(loop && !fct.open ? { loop } : {}), ...(hit && hit.passkey && !fct.open ? { passkey: agentPasskeyFor(D, t, hit.passkey) } : {}), ...(hit && hit.prompt && !fct.open ? { prompt: hit.prompt } : {}) });
  } catch (e) { fail(res, e); }
});
/** lane browser-passkey (owner inc-muuvthv9-g69w): the agent's `passkey status | cancel` — a page waiting for a passkey on
 *  THIS conversation's own browser (its lease / its ephemeral record only; the reach is asked again after every await — a
 *  lease that went while the watch armed acts on nothing). `cancel` aborts the page's request through the hook (the page's
 *  promise rejects AbortError, Chrome's own window closes). While the user drives it is the user's page: refused. */
/** r3632 MUST 2 (the round on line 792): the agent's passkey STATUS reply and its store line, one function each — a HELD store
 *  (passkeyList answers { held, keys: null, agentsOff: null }) says the hold, never `null.length` (a 500 where the hold's own refusal text
 *  sends the agent to this verb). Exported for the fast leg (test-browser-passkey-held). */
function passkeyHeldLine(L) { const w = String((L && L.held && L.held.words) || 'the passkeys could not be read right now'); return w.charAt(0).toUpperCase() + w.slice(1) + '.'; }
function passkeyStoreLine(L) { return !L ? '' : L.held ? passkeyHeldLine(L) : L.agentsOff ? 'The owner turned passkeys off for agents on this profile.' : L.keys.length ? `This profile holds ${L.keys.length} passkey${L.keys.length === 1 ? '' : 's'}: ${L.keys.slice(0, 8).map((x) => `${x.rpId} (${x.userName || x.id}, policy ${x.policy})`).join(', ')}.` : 'This profile holds no passkeys — `vibespace-browser passkey register <site>` asks the owner first.'; }
/** B-23e3's last part (主开发 r12513 (3)): the agent's own passkey sentence said against the tab its commands act on (the watch's
 *  rememberedTabOf; null = not known) — «This page…» only where that tab is the one that waits, alone (src/browser-passkey.js agentPasskeyText). */
/** B-23e3's last part follow 5 (主开发 r12625 (1)): the learn is asked ONLY WHERE IT CAN HELP and NEVER WHILE A PASSKEY STANDS — the
 *  verb's tab not known, the watch OPEN (a note no watch reads is a read paid for ever), and no passkey standing at this pre-check. */
function learnTabVerdict({ arm = false, verb = null, watched = false, pkStands = false, known = false } = {}) { return !!(arm && verb && watched && !pkStands && !known); }
/** …and the audit's NOTE of the tab the CLI read at its navigation verb's end: only an id of the driver's own shape, never beside a
 *  tab ack (the ack's own note stands), only for a conversation the route resolved (`t.ok`), through the watch's existing door
 *  (noteActiveTab: an id outside the watched tabs is never noted; a later mover outranks it by number). → true when it was handed. */
function noteLearntTab(D, t, body, tabTid) {
  const learnt = body && typeof body.activeTab === 'string' && /^[0-9A-Za-z_-]{4,64}$/.test(body.activeTab) ? body.activeTab : null;
  if (!learnt || tabTid || !t || !t.ok || !D || typeof D.noteActiveTab !== 'function') return false;
  try { D.noteActiveTab(t, learnt); return true; } catch { return false; }
}
function verbTabOf(D, t) { try { return D && typeof D.rememberedTabOf === 'function' ? D.rememberedTabOf(t) : null; } catch { return null; } }
function agentPasskeyFor(D, t, b) { return require('../browser-passkey.js').agentPasskeyBlock(b, verbTabOf(D, t)); }
function passkeyStatusReply(v, L, at = undefined) { const PK = require('../browser-passkey.js'); const said = (x) => (at === undefined ? x : PK.agentPasskeyText(x, { tab: v.record && v.record.tab, tabs: v.tabs, verbTab: at.verbTab })); return ({ ok: true, passkey: at === undefined ? PK.passkeyBlock(v) : PK.agentPasskeyBlock(PK.passkeyBlock(v), at.verbTab), store: L && L.held ? { held: true } : L ? { keys: L.keys.length, agentsOff: L.agentsOff } : null, text: (v.state === PK.PASSKEY_OPEN_CODE || v.state === PK.PASSKEY_ASK_CODE ? said(v.text) : v.state === 'refused' ? v.text : v.state === 'unknown' ? (PK.passkeyBlock(v).text || PK.UNKNOWN_TEXT) : v.state === 'pending' ? `A passkey request (${PK.rpWord(v.record.rpId) || 'this site'}) started under ${Math.ceil(PK.PENDING_SAID_MS / 1000)} s ago — a present authenticator may still answer it.` : PK.NONE_TEXT) + (passkeyStoreLine(L) ? ' ' + passkeyStoreLine(L) : '') }); }
router.post('/api/agent/browser/passkey', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  const PK = require('../browser-passkey.js');
  if (!D || typeof D.cancelPasskey !== 'function') return res.status(409).json({ error: 'VibeSpace does not watch passkey requests on this server', code: 'not_watched' });
  const action = String(req.body?.action || 'status');
  if (!['status', 'cancel', 'list', 'register', 'forget'].includes(action)) return res.status(400).json({ error: 'passkey takes status | cancel | list | register <rpId> | forget <rpId|id>', code: 'bad-request' });
  // lane passkey-store-core: a Background Work job never registers a passkey — nobody is at the keyboard to approve it
  if (action === 'register' && /^Bearer\s+jbt_/i.test(String(req.headers.authorization || ''))) return res.status(403).json({ error: 'a Background Work job cannot register a passkey — a job has no owner at the keyboard to approve the card; register it from the conversation itself', code: 'job_forbidden' });
  const t0 = dialogTargetFor(k, f, req.body?.profile, { letGo: action === 'cancel' });
  if (!t0.ok) return failVerdict(res, t0);
  try {
    const armed = await D.arm(t0.profileId, { target: t0 });   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
    if (!armed.ok) return res.status(409).json({ error: armed.error || 'VibeSpace is not watching this browser', code: 'not_watched' });
    const t = dialogTargetFor(k, f, req.body?.profile, { letGo: action === 'cancel' }); // the reach, asked again after the await
    if (!t.ok) return failVerdict(res, t);
    const v = D.passkeyIn(t.profileId, D.scopeFor(t), { late: true });   // B-23e3 road (ii) (r10225 (1)): the status's «none» is in words — a late document says the unknown form
    // lane passkey-store-core: the store's answer (publicRow only — never a key) beside the page's state
    const L = typeof D.passkeyList === 'function' ? D.passkeyList(t.profileId) : null;
    if (L && L.held && action !== 'status' && action !== 'cancel') return res.status(503).json({ error: PK.refusedText('passkeys_unread', String(req.body?.rpId || req.body?.ref || '').trim().slice(0, 300) || null), code: 'passkeys_unread' });   // r3261: HELD — the agent told the hold, never «no passkey»
    const storeLine = passkeyStoreLine(L);   // r3632 MUST 2: one function (held first), the status reply's own
    if (action === 'list') return res.json({ ok: true, keys: L ? L.keys : [], agentsOff: !!(L && L.agentsOff), text: storeLine });
    if (action === 'register' || action === 'forget') {
      if (!L) return res.status(409).json({ error: 'VibeSpace keeps no passkeys on this server', code: 'not_watched' });
      const ref = String(req.body?.rpId || req.body?.ref || '').trim().slice(0, 300);
      if (!ref) return res.status(400).json({ error: action === 'register' ? 'passkey register <site> (e.g. github.com)' : 'passkey forget <site|id>', code: 'bad-request' });
      if (action === 'forget') { const r = D.passkeyForget(t.profileId, ref, { by: 'agent' }); if (!r.ok) return res.status(r.code === 'not-found' ? 404 : 409).json({ error: r.error, code: r.code }); return res.json({ ok: true, removed: r.removed, text: `Removed ${r.removed.length} passkey${r.removed.length === 1 ? '' : 's'} (${r.removed.map((x) => `${x.rpId} ${x.userName || x.id}`).join(', ')}).` }); }
      const waitMs = Math.max(0, Math.min(Number(req.body?.waitSec) || 0, 300)) * 1000;
      const r = await D.passkeyRegister({ profileId: t.profileId, browserKey: f.browserKey, sessionId: f.sessionId || null, rpId: ref, user: String(req.body?.user || '').slice(0, 64) }, { waitMs });
      if (!r.ok) return res.status(r.code === 'passkeys_unread' ? 503 : r.code === 'bad-request' ? 400 : 409).json({ error: r.error, code: r.code });
      return res.json({ ok: true, state: r.state, proposal: { id: r.proposal.id, rpId: r.proposal.rpId, expiresAt: r.proposal.expiresAt }, text: PK.registerText(r.state, r.proposal.rpId) });
    }
    if (action === 'status') return res.json(passkeyStatusReply(v, L, { verbTab: verbTabOf(D, t) }));   // r3632 MUST 2: while HELD it says the hold (never a 500); r12513 (3): said against the agent's tab
    let st = null; try { st = k.inputStateFor(t.ephemeral ? t.browserKey : f.browserKey, t.ephemeral ? null : t.profileId); } catch { st = null; }
    if (st && st.input === 'user') return res.status(409).json({ error: require('../browser-interrupt.js').interruptedText('passkey cancel'), code: 'browser_interrupted', takenAt: st.takenAt || 0 });
    const r = await D.cancelPasskey(t, { by: 'agent' });
    const again = dialogTargetFor(k, f, req.body?.profile, { letGo: action === 'cancel' });
    if (!again.ok) return failVerdict(res, again);
    if (!r.ok) return res.status(409).json({ error: r.error, code: r.code });
    res.json({ ok: true, cancelled: r.n, text: r.text });
  } catch (e) { fail(res, e); }
});
/** lane vault-login r22: `vibespace-browser fill <@ref|selector> --vault [new:]<entry>/<field> [--generate] [--user <name>]` —
 *  ONE vault field typed by Hub into the agent-named DOM element on THIS conversation's own tab (identical on standard Chrome
 *  and the custom browser kernel). The answer says WHICH field/slot was filled + the vault use receipt (`vr-...`) — never a
 *  value (test-vault-law ⑫). While the user drives, the page is theirs. */
router.post('/api/agent/browser/fill-vault', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  const BL = require('../browser-login.js');
  if (!D || typeof D.fillVaultField !== 'function') return res.status(409).json({ error: 'VibeSpace keeps no web logins on this server', code: 'not_watched' });
  const body = req.body || {};
  const word = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
  const elemTarget = word(body.target, 300);
  const spec = word(body.spec, 300);
  if (!elemTarget || !spec) return res.status(400).json({ error: '`fill --vault` takes <@ref|selector> and --vault [new:]<entry>/<field>', code: 'bad-request' });
  try {
    const s = f.session || {};
    const cid = require('../claude-lock-capture.js').addressableId(s) || (f.job && f.job.cid ? String(f.job.cid) : null);
    const facts = { conversationKeys: Array.isArray(f.conversationKeys) ? f.conversationKeys : [], groupIds: Array.isArray(f.taskIds) ? f.taskIds : [], inheritedGroupIds: Array.isArray(f.inheritedTaskIds) ? f.inheritedTaskIds : [], groupsUnreadable: unreadMark(f.groupsUnreadable) };   // lane lg-group-parents U3b: + the lineage (a web login); r12505 M1: its cause whole
    if (f.forkOf) facts.forkOf = f.forkOf;   // row B-fdab: a fork that waits for its first message is left out where the conversation it was made from is, here as in «What it may use»
    const conv = cid ? String(cid) : f.sessionId;
    const actor = String(s.webuiName || s.name || '').slice(0, 80) || null;
    const owners = [cid, f.sessionId].filter(Boolean).map(String);
    const beltLogin = (x) => require('../peer-text.js').toAgentText(BL.loginText(x), { max: BL.TEXT_MAX });
    const chanOpts = {
      browserKey: f.browserKey || '',
      ownerKey: f.job ? (f.ownerKey || '') : '',
      handle: word(body.handle, 120) || '',
      subagent: sidechainOpen(s),
      remoteSession: Boolean(f.remote),
      agentFacts: agentFactsOf(f),
    };
    // A2 + M1: `prepare: true` runs the 0-CDP vault/spec/grant precheck BEFORE `/resolve` and mints a server-held one-time ticket
    // bound to this session + handle + fill target + spec so NO request-body flag on `/resolve` can ever bypass a safety check.
    if (body.prepare === true) {
      if (typeof D.precheckVaultFill === 'function') {
        const pre = D.precheckVaultFill({
          target: elemTarget,
          spec,
          generate: body.generate === true,
          user: word(body.user, 200),
          facts,
          conv,
          actor,
          owners,
          profileId: '',
          ...chanOpts,
        });
        if (!pre || !pre.ok) {
          const code = (pre && pre.code) || 'bad_request';
          return res.status(STATUS[code] || 409).json({ error: beltLogin(pre || { code, error: 'invalid vault fill request' }), code, ...(pre && pre.grant ? { grant: pre.grant } : {}), ...(f.minted ? { minted: f.minted } : {}) });
        }
      }
      const fillTicket = mintVaultFillTicket(f, {
        handle: body.handle || '',
        target: elemTarget,
        spec,
        generate: body.generate === true,
        user: word(body.user, 200),
      });
      return res.json({ ok: true, prepared: true, fillTicket, ...(f.minted ? { minted: f.minted } : {}) });
    }
    const t0 = dialogTargetFor(k, f, body.profile);
    if (!t0.ok) {
      if (typeof D.precheckVaultFill === 'function' && (!body.profile || t0.code === 'not-found')) {
        const pre0 = D.precheckVaultFill({ target: elemTarget, spec, generate: body.generate === true, user: word(body.user, 200), facts, conv, actor, owners, profileId: '', ...chanOpts });
        if (pre0 && !pre0.ok && (pre0.code === 'login_channel_unmediated' || pre0.code === 'job_no_profile')) {
          return res.status(STATUS[pre0.code] || 409).json({ error: beltLogin(pre0), code: pre0.code });
        }
      }
      return failVerdict(res, t0);
    }
    // M1: Refuse locked vault / bad spec / missing entry / ungranted BEFORE arming watch or sending any CDP call.
    if (typeof D.precheckVaultFill === 'function') {
      const pre = D.precheckVaultFill({
        target: elemTarget,
        spec,
        generate: body.generate === true,
        user: word(body.user, 200),
        facts,
        conv,
        actor,
        owners,
        profileId: t0.profileId,
        ...chanOpts,
      });
      if (!pre || !pre.ok) {
        const code = (pre && pre.code) || 'bad_request';
        return res.status(STATUS[code] || 409).json({ error: beltLogin(pre || { code, error: 'invalid vault fill request' }), code, ...(pre && pre.grant ? { grant: pre.grant } : {}) });
      }
    }
    const armed = await D.arm(t0.profileId, { target: t0 });   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
    if (!armed.ok) return res.status(409).json({ error: armed.error || 'VibeSpace is not watching this browser', code: 'not_watched' });
    const t = dialogTargetFor(k, f, body.profile); // the reach, asked again after the await
    if (!t.ok) return failVerdict(res, t);
    if (typeof D.thawPaint === 'function') { try { await D.thawPaint(t.profileId, { holder: t }); } catch { /* the fill runs on the page as it is */ } }
    let st = null; try { st = k.inputStateFor(t.ephemeral ? t.browserKey : f.browserKey, t.ephemeral ? null : t.profileId); } catch { st = null; }
    if (st && st.input === 'user') return res.status(409).json({ error: require('../browser-interrupt.js').interruptedText('fill'), code: 'browser_interrupted', takenAt: st.takenAt || 0 });
    const judged = {}; // B-21cc (round w41hvnm5h): the tab the fill judged — its refusal's frame sentence is asked of THAT tab only
    const r = await D.fillVaultField(t, {
      target: elemTarget,
      spec,
      generate: body.generate === true,
      user: word(body.user, 200),
      // B-21cc (r2491): no tab of the caller's — the fill reads the conversation's CURRENT tab itself (browser-dialogs fillVaultField)
      judged,
      prechecked: typeof D.precheckVaultFill === 'function',
      facts,
      conv,
      actor,
      owners,
      ...chanOpts,
    });
    const text = beltLogin(r);
    if (!r.ok && r.code === 'code_paced') {
      return res.status(429).json({ ok: false, code: 'code_paced', error: text, retryInMs: Math.max(1, Number(r.retryInMs) || 1000), secondsLeft: Math.max(1, Number(r.secondsLeft) || 1) });
    }
    // B-5f2e (line 2): a field the fill could not reach on a tab that holds a frame of another site — whose frame, by name
    let framed = null;
    if (!r.ok && (r.code === 'login_in_frame' || r.code === 'target_not_found') && judged.targetId && typeof D.otherSiteFramesFor === 'function') { try { framed = D.otherSiteFramesFor(t, { targetId: judged.targetId, kind: 'vault' }); /* r150: the vault's refusal says only what is true of the vault */ } catch { framed = null; } }
    if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: framed && framed.text ? `${text} — ${framed.text}` : text, code: r.code, ...(r.grant ? { grant: r.grant } : {}), ...(framed ? { otherSiteFrame: framed } : {}), ...(r.page ? { page: r.page } : {}), ...(r.receipt ? { receipt: r.receipt } : {}) });   // B-33da (r8303 (a)): where the page stands, and the receipt, on the third outcome
    try { ctx.traceDialogAct?.({ sessionId: f.sessionId, profileId: t.ephemeral ? null : t.profileId, action: 'fill-vault', dialog: { type: 'fill-vault', message: `${r.origin || ''} (${r.field || ''})` } }); } catch (e) { console.warn('[browser-login] the trace row was not written — ' + (e && e.message)); }
    res.json({
      ok: true,
      entry: r.entry,
      origin: r.origin,
      user: r.user,
      field: r.field,
      slot: r.slot,
      ...(r.generated ? { generated: true } : {}),
      ...(r.pending ? { pending: r.pending } : {}),
      receipt: r.receipt || null,
      text,
    });
  } catch (e) { fail(res, e); }
});
/** lane browser-ui-prompts-r2 (B-ebfc): the agent's `permission <kind> allow|deny [origin] [lat,lon]` — OUR CDP act on THIS
 *  conversation's own browser (every kind is denied ahead by the watch; this flips one kind for one origin, the current tab's
 *  by default). Recorded on the lease, the trace and the live view's line. While the user drives it is the user's page. */
router.post('/api/agent/browser/permission', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  if (!D || typeof D.setPermission !== 'function') return res.status(409).json({ error: 'VibeSpace does not decide page permissions on this server', code: 'not_watched' });
  const t0 = dialogTargetFor(k, f, req.body?.profile);
  if (!t0.ok) return failVerdict(res, t0);
  try {
    const armed = await D.arm(t0.profileId, { target: t0 });   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
    if (!armed.ok) return res.status(409).json({ error: armed.error || 'VibeSpace is not watching this browser', code: 'not_watched' });
    const t = dialogTargetFor(k, f, req.body?.profile); // the reach, asked again after the await
    if (!t.ok) return failVerdict(res, t);
    let st = null; try { st = k.inputStateFor(t.ephemeral ? t.browserKey : f.browserKey, t.ephemeral ? null : t.profileId); } catch { st = null; }
    if (st && st.input === 'user') return res.status(409).json({ error: require('../browser-interrupt.js').interruptedText('permission'), code: 'browser_interrupted', takenAt: st.takenAt || 0 });
    const r = await D.setPermission(t, { kind: req.body?.kind, setting: req.body?.setting, origin: typeof req.body?.origin === 'string' ? req.body.origin : '', at: req.body?.at ?? null, by: 'agent' });
    if (!r.ok) return res.status(r.code === 'bad-request' || r.code === 'no_origin' ? 400 : 409).json({ error: r.error, code: r.code });
    try { ctx.traceDialogAct?.({ sessionId: f.sessionId, profileId: t.ephemeral ? null : t.profileId, action: 'permission', permission: r.permission }); } catch (e) { console.warn('[browser-permission] the trace row was not written — ' + (e && e.message)); }
    res.json({ ok: true, permission: r.permission, text: r.text });
  } catch (e) { fail(res, e); }
});
/** lane launch-picture-size: A FIXED PICTURE SIZE for a conversation's browser (the CDP rung) — the page IS that size, every
 *  viewer letterboxes the same picture, the restore never undoes it (src/browser-fit.js fitTarget kind 'fixed'; the bridge's
 *  setFixed keeps it in the page-size note). `size` = 'WxH' | 'auto' — anything else refused in parsePin's own words;
 *  `check: true` = judged only (`vibespace-browser open … --size` asks before its open runs). */
async function fixedSizeAct(res, f, body, by = 'user') {
  const pv = require('../desktop-pin.js').parsePin(body && body.size !== undefined && body.size !== null ? body.size : '');
  if (!pv.ok) return res.status(400).json({ error: pv.error, code: pv.code });
  if (body && body.check === true) return res.json({ ok: true, fixed: pv.pin, applied: 'check' });
  if (typeof ctx?.browserFixed !== 'function') return res.status(503).json({ error: 'the live view is not available in this process', code: 'unavailable' });
  const r = await ctx.browserFixed({ sessionId: f.sessionId, profileRef: typeof body?.profile === 'string' ? body.profile : '', fixed: pv.pin, by, facts: by === 'agent' ? seamFacts(f) : null }); // lane browser-viewport-answer: who pinned it; 主开发 r9308 LAW A: an agent's seam is handed its route's facts
  if (!r || !r.ok) return failVerdict(res, r || { code: 'unavailable', error: 'the live view is not available in this process' });
  res.json({ ok: true, fixed: r.fixed || null, applied: r.applied, ...(r.code ? { code: r.code, why: r.error || '' } : {}) });
}
const NOT_YOUR_WINDOW = 'an agent fixes the picture size of its OWN conversation\'s browser only — the user sets any conversation\'s from the live view\'s menu (Pin size…)';
/** The agent's `vibespace-browser size <WxH|auto>` (and `open … --size WxH`): its own conversation's browser. */
router.post('/api/agent/browser/size', async (req, res) => {
  const f = await agentFacts(req, res); if (!f) return;
  if (req.body && req.body.sessionId !== undefined && String(req.body.sessionId) !== String(f.sessionId)) return res.status(403).json({ error: NOT_YOUR_WINDOW, code: 'not_your_window' });
  if (f.job && !f.sessionId) return res.status(STATUS['session-gone'] || 410).json({ error: 'a Background Work job whose conversation is not running cannot fix the picture size — the picture is that conversation\'s live view; run the conversation, or set the size from its live view', code: 'session-gone' });   // 主开发 r9430 (F2): said by name, never a not-found that names no door
  try { await fixedSizeAct(res, f, req.body || {}, 'agent'); } catch (e) { fail(res, e); }
});
/** The USER's Pin size… in the live window's ⋯ — any conversation's browser. An agent's session or job token is refused
 *  `agent_forbidden` (the house rule of every human-only route — test-browser-human's walk; int271 seam 2): an agent fixes its
 *  OWN conversation's browser through the door above. */
const SIZE_IS_USERS = 'the picture size set from the live view is the user\'s (Pin size…) — an agent fixes its own conversation\'s browser with vibespace-browser size (POST /api/agent/browser/size)';
router.post('/api/browser/size', async (req, res) => {
  if (refuseHost(req, res)) return;
  if (refuseAgentBearer(req, res, SIZE_IS_USERS)) return;
  const sid = String(req.body?.sessionId || '');
  const f = await needKey(res, sessionFacts(sid)); if (!f) return;
  try { await fixedSizeAct(res, f, req.body || {}); } catch (e) { fail(res, e); }
});
/** The agent's `dialog status | accept [text] | dismiss` — answered through the watch (the one client that saw the
 *  dialog open). While the user drives it is the user's page: refused `browser_interrupted` (the mediator's fence says
 *  the same for Page.handleJavaScriptDialog). `not_watched` ⇒ the CLI falls back to the browser CLI's own verb. */
router.post('/api/agent/browser/dialog', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  const ST = require('../browser-stuck.js');
  if (!D) return res.status(409).json({ error: 'VibeSpace does not watch page dialogs on this server', code: 'not_watched' });
  const t = dialogTargetFor(k, f, req.body?.profile);
  if (!t.ok) return failVerdict(res, t);
  const action = String(req.body?.action || 'status');
  if (!['status', 'accept', 'dismiss', 'answer', 'surfaces'].includes(action)) return res.status(400).json({ error: 'dialog takes status | accept [text] | dismiss — and on a browser kernel with surfaces: answer <id> <answerId> | surfaces', code: 'bad-request' }); // lane browser-surfaces
  try {
    const armed = await D.arm(t.profileId, { target: t });   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
    if (!armed.ok) return res.status(409).json({ error: armed.error || 'VibeSpace is not watching this browser', code: 'not_watched' });
    // verify r1 A5 (reproduced: a confirm held across a VibeSpace restart): the new watch cannot see into that tab (its
    // Page.enable never answers under the open dialog) and said "No page dialog is open" to a `dialog accept` the lease's
    // own daemon — which DID see it — could answer; a shared browser whose conversation's tab is unknown said the same.
    // Nothing is claimed that the watch cannot see: `not_watched` hands the verb to the browser CLI's own `dialog` verb
    // (the daemon answers for its OWN tab — the per-lease witness)
    const blindSay = (fct) => res.status(409).json({ error: fct.blind ? 'VibeSpace\'s watch cannot see into this tab (a dialog may have opened before it attached) — the browser\'s own view answers' : 'VibeSpace does not know which tab of this shared browser is yours — the browser\'s own view answers', code: 'not_watched', why: fct.blind ? 'blind' : 'unattributed' });
    if (action === 'status') { const fct = D.factFor({ ...t, consume: true }); if (!fct.open && (fct.blind || fct.unattributed)) return blindSay(fct); return res.json({ ok: true, watched: fct.watched, open: fct.open, text: fct.open ? fct.text : ST.NO_DIALOG_TEXT, notes: fct.notes }); }
    // lane browser-surfaces: `vibespace-browser surfaces` — every prompt standing on this conversation's browser (a kernel's), its answers named
    if (action === 'surfaces') { const SF = require('../browser-surfaces.js'); const list = typeof D.surfacesIn === 'function' ? D.surfacesIn(t.profileId, D.scopeFor(t)) : []; const kernel = typeof D.kernelFactOf === 'function' ? D.kernelFactOf(t.profileId) : null; return res.json({ ok: true, kernel: !!kernel, surfaces: list, text: kernel ? require('../peer-text.js').toAgentText(SF.surfaceListText(list), { max: SF.TEXT_MAX }) : 'This browser is standard Chrome — it has no VibeSpace surfaces; a page dialog is answered with vibespace-browser dialog accept|dismiss.' }); }
    let st = null; try { st = k.inputStateFor(t.ephemeral ? t.browserKey : f.browserKey, t.ephemeral ? null : t.profileId); } catch { st = null; }
    if (st && st.input === 'user') return res.status(409).json({ error: require('../browser-interrupt.js').interruptedText('dialog ' + action), code: 'browser_interrupted', takenAt: st.takenAt || 0 });
    // lane browser-windows: the verify r1 A1 drive belt is gone with the drive claim — the user driving the window this lease
    // is in (its own, or an older run's shared one) is THIS lease's input state, refused just above
    if (action === 'answer') { // lane browser-surfaces (before the blind belt — a kernel lists its surfaces even on a tab whose Page.enable is held): `vibespace-browser answer <id> <answerId> [--value k=v] [--file p]` → VibeSpace.answerSurface
      if (typeof D.answerSurface !== 'function') return res.status(409).json({ error: 'VibeSpace does not answer browser prompts on this server', code: 'not_watched' });
      const vals = req.body?.values && typeof req.body.values === 'object' && !Array.isArray(req.body.values) ? req.body.values : null;
      const files = Array.isArray(req.body?.files) ? req.body.files.filter((x) => typeof x === 'string').slice(0, 32) : null;
      const r = await D.answerSurface(t, { surfaceId: String(req.body?.surface || '').slice(0, 80), answerId: String(req.body?.answerId || '').slice(0, 80), values: vals, files, by: 'agent' });
      if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code });
      try { ctx.traceDialogAct?.({ sessionId: f.sessionId, profileId: t.ephemeral ? null : t.profileId, action: 'answer', dialog: { type: r.surface.kind, message: r.surface.title } }); } catch (e) { console.warn('[browser-dialog] the trace row was not written — ' + (e && e.message)); }
      return res.json({ ok: true, text: r.text, surface: r.surface, answer: r.answer });
    }
    { const fct = D.factFor({ ...t, consume: false }); if (!fct.open && (fct.blind || fct.unattributed)) return blindSay(fct); }
    const text = action === 'accept' && typeof req.body?.text === 'string' ? req.body.text.slice(0, 2000) : null;
    const r = await D.answer(t, { accept: action === 'accept', text, by: 'agent' });
    if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code });
    try { ctx.traceDialogAct?.({ sessionId: f.sessionId, profileId: t.ephemeral ? null : t.profileId, action, dialog: r.dialog }); } catch (e) { console.warn('[browser-dialog] the trace row was not written — ' + (e && e.message)); }
    res.json({ ok: true, text: r.text, dialog: r.dialog });
  } catch (e) { fail(res, e); }
});
/** lane site-reset step 1b (the owner, 2026-09-30: "这种问题不应该导致浏览器无法操作啊，agent 应该至少能选择关闭、停止页面"): THE WAYS
 *  OUT, DIRECT — through the watch's own CDP socket, never the browser CLI's queue (measured on 0.38.1: a verb the loop cut
 *  keeps its session's daemon waiting until its own 25 s timeout; everything the agent runs next queues behind it):
 *    stop        Page.stopLoading on the conversation's looping (else loading) tab — ms
 *    close       Target.closeTarget on the LOOPING tab (the CLI sends a bare `tab close` here only while a loop stands)
 *    screenshot  Page.captureScreenshot on the looping tab, bounded — the picture (base64; the CLI writes the file it
 *                judged) or `no_picture` by name (a page that never draws has none)
 *  A tab another conversation's (or the user's own) live view shows is never acted on (`not_your_tab`). */
router.post('/api/agent/browser/direct', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  const ST = require('../browser-stuck.js');
  const action = String(req.body?.action || '');
  if (!['stop', 'close', 'screenshot'].includes(action)) return res.status(400).json({ error: 'direct takes stop | close | screenshot', code: 'bad-request' });
  if (f.remote) return res.status(409).json({ error: 'this conversation runs on another machine — its browser is that machine\'s; VibeSpace cannot act on its pages from here', code: 'remote_session', remedy: 'vibespace-browser tab close' });
  if (!D || !req.body?.profile) return res.status(409).json({ error: 'VibeSpace does not watch this browser (the machine\'s shared browser, or one it does not manage) — nothing was done', code: 'not_watched', remedy: 'vibespace-browser tab close' });
  const t = dialogTargetFor(k, f, req.body?.profile, { letGo: String(req.body?.action || '') === 'close' });
  if (!t.ok) return failVerdict(res, t);
  try {
    const armed = await D.arm(t.profileId, { target: t });   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
    if (!armed.ok) return res.status(409).json({ error: armed.error || 'VibeSpace is not watching this browser', code: 'not_watched', remedy: 'vibespace-browser tab close' });
    let st = null; try { st = k.inputStateFor(t.ephemeral ? t.browserKey : f.browserKey, t.ephemeral ? null : t.profileId); } catch { st = null; }
    if (st && st.input === 'user') return res.status(409).json({ error: require('../browser-interrupt.js').interruptedText(action === 'close' ? 'tab close' : action), code: 'browser_interrupted', takenAt: st.takenAt || 0 });
    const busyMs = D.busyFor(f.browserKey);
    if (action === 'stop') {
      const r = await D.stopTab(t);
      if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code, ...(r.why ? { why: r.why } : {}), ...(r.remedy ? { remedy: r.remedy } : {}) }); // verify r1: an unattributed shared browser is said by name, with the way out
      return res.json({ ok: true, text: ST.stopText({ ...r, busyMs }), url: r.url || '', title: r.title || '', nothing: !!r.nothing, ...(r.was ? { loop: r.was } : {}) });
    }
    if (action === 'close') {
      // lane browser-shared-profile-freeze: `targetId` = a tab page_busy named (a popup holding a dialog nobody can answer) — closed by id
      const tid = typeof req.body?.targetId === 'string' && /^[A-Fa-f0-9]{16,64}$/.test(req.body.targetId) ? req.body.targetId : null;
      const r = await D.closeTab(t, tid ? { targetId: tid } : {});
      if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code });
      return res.json({ ok: true, text: tid ? ST.busyCloseText(r) : ST.closeText({ ...r, busyMs }), url: r.url, title: r.title, opened: !!r.opened, ...(r.was ? { loop: r.was } : {}) });
    }
    if (typeof D.liveFillVerdictFor === 'function') {
      if (typeof D.recheckPostLiftFor === 'function') {
        let rc = null;
        try { rc = await D.recheckPostLiftFor(t, { verb: 'screenshot' }); } catch { rc = null; }
        if (rc && rc.checkFailed) {
          const BL = require('../browser-login.js'), PT = require('../peer-text.js');
          const code = rc.code || 'login_check_failed';
          return res.status(STATUS[code] || 409).json({ error: PT.toAgentText(BL.loginText({ ok: false, code, error: rc.error || 'VibeSpace could not check this tab — try again' }), { max: BL.TEXT_MAX }), code });
        }
      }
      const lv = D.liveFillVerdictFor(t, { verb: 'screenshot' });
      if (lv && !lv.ok) { const BL = require('../browser-login.js'), PT = require('../peer-text.js'); return res.status(STATUS[lv.code] || 409).json({ error: PT.toAgentText(BL.loginText(lv), { max: BL.TEXT_MAX }), code: lv.code }); }
    }
    const r = await D.captureTab(t);
    if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.error, code: r.code, ...(r.loop ? { loop: r.loop } : {}) });
    res.json({ ok: true, data: r.data, url: r.url, title: r.title, ...(r.loop ? { loop: r.loop } : {}) });
  } catch (e) { fail(res, e); }
});
/** lane site-reset step 2: the agent's `site-reset <host> | --host <host>` — ONE site's stored login cleared in the
 *  conversation's OWN browser (its ephemeral one, or a named profile only it may use and nobody else holds or browses):
 *  the cookies that reach the host, its origins' storage, the session storage of its open tabs — through the watch's own
 *  socket, never `clearBrowserCookies`. PURE ST.siteResetVerdict orders the refusals (remote, not watched, a bad host, not
 *  the site of one of its own tabs without `--host`); a SHARED profile is never cleared here (`shared_profile` → step 3's
 *  proposal). The CLI writes the audit line like every verb's. */
/** lane browser-unresponsive: `vibespace-browser restart [profile]` — an agent restarts a browser it holds ONLY while the
 *  keeper judges it hung (browser_unresponsive) and no human drives it (take_over_first); a working browser is refused
 *  `browser_answering` by name. No profile named ⇒ the one hung browser among its leases. */
router.post('/api/agent/browser/restart', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  if (typeof k.restartProfile !== 'function') return res.status(503).json({ error: 'this server cannot restart a browser', code: 'unavailable' });
  try {
    const ref = String(req.body?.profile || '').trim().slice(0, 200);
    const held = (k.leasesFor(f.browserKey) || []).map((l) => l.profileId).filter(Boolean);
    let id = null;
    if (ref) { const p = k.profileByRef(ref); id = p && !p.ambiguous && p.id ? p.id : null; if (!id || !held.includes(id)) return res.status(404).json({ error: `"${ref}" is not a browser profile this conversation uses — \`vibespace-browser list\``, code: 'not-found' }); }
    else { const hung = held.filter((pid) => { const b = k.browserOf(pid); return !!(b && b.unresponsive); }); id = hung.length === 1 ? hung[0] : held.length === 1 ? held[0] : null; if (!id) return res.status(400).json({ error: held.length ? 'name the profile to restart: `vibespace-browser restart <profile>`' : 'this conversation uses no browser profile', code: 'bad-request' }); }
    { const jv = judgedLease(k, f, id); if (jv) return failVerdict(res, jv); }   // row B-a64a (r9250): the seam — the lease the restart picked (named, the hung one or the only one), judged
    const browser = await k.restartProfile(id, { by: 'agent', browserKey: f.browserKey, sessionName: f.sessionName || null });
    res.json({ ok: true, profileId: id, browser: browser ? { state: browser.state, label: browser.label || null } : null, note: 'restarted — logins kept; your next command opens your tab again; every other conversation on it was told' });
  } catch (e) { fail(res, e); }
});
router.post('/api/agent/browser/site-reset', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const D = ctx.dialogs;
  const ST = require('../browser-stuck.js');
  const B = require('../browser-profiles.js');
  const host = typeof req.body?.host === 'string' ? req.body.host.trim().toLowerCase().slice(0, 253) : '';
  const explicit = req.body?.explicit === true;
  const t = D && req.body?.profile ? dialogTargetFor(k, f, req.body.profile) : { ok: false };
  if (!f.remote && D && req.body?.profile && !t.ok) return failVerdict(res, t);
  try {
    if (t.ok) { const armed = await D.arm(t.profileId, { target: t }); if (!armed.ok) t.ok = false; }   // B-8b15 stage 2 (the round's point, r9176): the belt on EVERY agent arm, the verb's own tab
    let own = true, p = null;
    if (t.ok && !t.ephemeral) {
      try { p = k.profile(t.profileId); } catch { p = null; }
      // who else holds it (other conversations) and whether the user browses in it — the keeper's ONE holder reader
      let who = { others: 1, human: true }; try { who = k.siteResetHolders(t.profileId, { except: f.browserKey }); } catch { /* unknown ⇒ shared (a proposal) */ }
      own = ST.siteResetOwn({ ephemeral: false, use: B.whoMayUse(p), me: B.parentKeyOf(String(f.browserKey)), others: who.others, human: who.human });
    }
    const tabs = t.ok ? D.ownTabs(t) : [];
    const v = ST.siteResetVerdict({ host, explicit, current: tabs.map((x) => x.url), remote: !!f.remote, watched: !!t.ok, shared: !own });
    if (!v.ok) return res.status(STATUS[v.code] || 409).json({ error: v.error, code: v.code, ...(v.remedy ? { remedy: v.remedy } : {}) });
    let st = null; try { st = k.inputStateFor(t.ephemeral ? t.browserKey : f.browserKey, t.ephemeral ? null : t.profileId); } catch { st = null; }
    if (st && st.input === 'user') return res.status(409).json({ error: require('../browser-interrupt.js').interruptedText('site-reset'), code: 'browser_interrupted', takenAt: st.takenAt || 0 });
    if (v.proposal) {
      const onHost = tabs.find((x) => ST.hostOf(x.url) === v.host);
      const pr = typeof ctx.siteResets?.propose === 'function' ? ctx.siteResets.propose({ f, t, profile: p, host: v.host, url: onHost ? onHost.url : '' }) : null;
      if (!pr) return res.status(409).json({ error: `this profile is shared (other conversations, or the user's own browsing, use it) — ${v.host}'s login is cleared there only by the user's Approve, and no proposal can be filed on this server`, code: 'shared_profile' });
      if (!pr.ok) return failVerdict(res, pr);
      return answerKept(k, res, { ok: true, proposal: pr.proposal, text: pr.text });
    }
    const r = await D.clearSite(t.profileId, { host: v.host });
    if (!r.ok) return res.status(STATUS[r.code] || 502).json({ error: r.error, code: r.code });
    res.json({ ok: true, cleared: { host: r.host, cookies: r.cookies, cookieDomains: r.cookieDomains, origins: r.origins, storageFailed: r.storageFailed || [], sessionTabs: r.sessionTabs, remaining: r.remaining }, text: ST.siteResetText(r) });
  } catch (e) { fail(res, e); }
});
/** P4: the same provider rows for the CLI (`vibespace-browser providers`),
 *  with the verdict for `?host=` when given — an agent learns WHY a provider
 *  is refused before it asks for one. */
router.get('/api/agent/browser/providers', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const B = require('../browser-profiles.js');
  const host = hostOf(req);
  const h = LOCAL.has(host) ? null : host;
  // lane browser-admin (chunk 3): the Chrome BUILDS of the machine asked about and the browser CLI version VibeSpace
  // drives — FACTS an agent may read (versions only: never a path, never a way to choose — `--executable-path` stays a
  // refused launch flag, `install` not offered, a build is the user's choice in the Agent browser panel)
  const B0 = require('../browser-builds.js');
  let builds = null, cli = null;
  try { builds = typeof k.buildsFor === 'function' ? B0.buildsView(await k.buildsFor(h)) : null; } catch { builds = null; }
  if (builds && builds.ok) builds = { ok: true, missing: builds.missing, cut: builds.cut, builds: builds.builds }; // no root path for an agent
  try { const c = typeof k.cliFacts === 'function' ? await k.cliFacts() : null; cli = c ? { table: c.table, mode: c.choice.mode, chosen: c.choice.version || null, inUse: c.inUse.version || null, inUsePinned: !!c.inUse.pinned, onPath: c.onPath.version || null, pinnedInstalled: c.pinned ? !!c.pinned.installed : null, drift: c.drift || null } : null; } catch { cli = null; }
  res.json({ providers: B.providerRows({ host: h, desktopConsent: typeof k.desktopConsent === 'function' ? k.desktopConsent() : undefined }), host: h, ...hostKnownView(k, h), builds, cli });   // the B-f276 remainder (H25): held = unknown, never «not paired»
});
router.post('/api/agent/browser/new', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const B = require('../browser-profiles.js');
  // identity verify r3 (2026-09-28): the record an agent's `new` / `--adopt` answers rides as the AGENT's view (never
  // `owner` / `createdBy` raw — the adopt of a directory another conversation registered is refused by name before this)
  const view = (p) => B.agentProfileView(p, agentFactsOf(f), { mediated: typeof k.isMediated === 'function' ? !!k.isMediated(p) : !!(p && p.sharing === 'instance') });
  try {
    // a conversation on ANOTHER machine never makes a profile here: it could never use it (r2's fence at every admission),
    // so a `new` from an ssh host / a paired device is refused by the same name — it keeps its own browser on its machine
    if (f.remote) { const rr = B.remoteSessionRefusal({ label: String(req.body?.label || '') }); return res.status(STATUS[rr.code] || 409).json({ error: rr.error, code: rr.code, remedy: rr.remedy }); }
    // lane browser-admin 2a: nothing an agent sends chooses a Chrome build (the user's choice — Change build…)
    if (req.body && req.body.browser != null) return res.status(403).json({ error: BUILD_IS_USERS, code: 'browser_choice_user_only' });
    // lane e2a (§E2.1, D1; r3 #4: BEFORE the adopt block — `--adopt` never pre-empts the door): `--backend desktop-app` is the ONE door to a real desktop browser of the agent's own — not a
    // profile: the window-targets engine launches it, grants the opener and leases it as a WINDOW TARGET (no CDP)
    const dv = B.desktopAppNewVerdict(req.body || {});
    if (!dv.ok) return res.status(DESKTOP_APP_STATUS[dv.code] || 400).json({ error: dv.error, code: dv.code });
    if (dv.door === 'desktop-app') return openDesktopAppBrowser(req, res, dv);
    // `--adopt <dir>`: REGISTER a directory that already exists, in place (the
    // remedy the path refusal names — a path becomes a HANDLE here, never on a
    // command); refused with the reason when it is not a directory
    const adoptDir = req.body?.adoptDir ? String(req.body.adoptDir) : '';
    if (adoptDir) {
      // ADOPTABLE ROOTS (2026-09-21): the user's own browser directory is never a
      // session's to register — the PURE verdict names the roots and the remedy
      const B = require('../browser-profiles.js');
      const F = require('../browser-facts.js');
      const roots = ctx.adoptRoots || {};
      // verify F1: the REAL path is judged and registered — a symlink / a `//` spelling is never a way past the fence,
      // and the registry holds ONE identity per directory (the kept store's "never a registered profile's directory")
      const realDir = F.existingRealDir(adoptDir);
      // verify r2 (Y1e): a paired MACHINE's profile (`p.host`) names a directory on THAT machine — the same text here is a
      // different directory; it never answers for a local adopt (it refused one as "already registered … use <remote>")
      let existing = null; try { existing = (k.list().profiles || []).find((p) => p && !p.host && p.dir && (p.dir === adoptDir || (realDir && F.sameRealDir(p.dir, realDir) === true))) || null; } catch { existing = null; }
      const v = B.adoptDirVerdict({ dir: adoptDir, realDir, homeDir: roots.homeDir || null, dataDir: roots.dataDir || null, realHomeDir: F.existingRealDir(roots.homeDir || ''), realDataDir: F.existingRealDir(roots.dataDir || ''), existing, browserKey: f.browserKey });
      if (!v.ok) return res.status(v.code === 'adopt_failed' ? 409 : 403).json({ error: v.error, code: v.code });
      // owner ruling A: usable by ALL of the owner's conversations (`createdBy` = this one); the user's panel switch narrows it
      const a = k.adoptDirectory({ label: req.body?.label, dir: v.dir, owner: { kind: 'instance', id: null }, createdBy: f.browserKey });
      if (!a.profile) return res.status(409).json({ error: a.why || 'cannot adopt that directory', code: 'adopt_failed' });
      return res.json({ profile: view(a.profile), adopted: true, created: a.created });
    }
    // owner ruling A ("A吧"): an agent's `new` makes a profile EVERY conversation of the owner can use — the study's path A
    // (`new work` in one chat, `use work` in the next ⇒ not_owner) is gone; only the user's row switch keeps one to one chat
    const created = view(k.createProfile(req.body || {}, { owner: { kind: 'instance', id: null }, createdBy: f.browserKey, by: 'agent' }));
    return landedOf(k, res).then((L) => res.json({ profile: created, ...(L && L.landed ? {} : FINISHES) }));   // the deferred-save census: waits for the record
  } catch (e) { fail(res, e); }
});
/** lane e2a: the desktop-app door's launch — the engine's facts from the SAME session token the belt admitted. */
async function openDesktopAppBrowser(req, res, dv) {
  if (!windowEngine) return res.status(503).json({ error: 'the desktop-app rung is not available in this process (no window-targets engine)', code: 'no_window_engine' });
  const token = agentTokenOf(req, { body: false });
  const wf = windowEngine.factsForToken(token);
  if (!wf) return res.status(401).json({ error: 'unknown session token', code: 'unauthorized' });
  try {
    const r = await windowEngine.openAgentBrowser(dv, wf);
    res.json({ desktopApp: { handle: r.handle, label: r.app.label || dv.label, state: r.app.state || null, url: dv.url, keepProfile: dv.keepProfile, origin: r.origin, pin: r.app.pin || null }, lease: r.lease, mode: r.mode || null, modeWhy: r.modeWhy || null, next: r.next });
  } catch (e) { res.status(DESKTOP_APP_STATUS[e && e.code] || 500).json({ error: String((e && e.message) || e), code: (e && e.code) || null, ...(e && e.remedy ? { remedy: e.remedy } : {}) }); }
}
router.post('/api/agent/browser/detach', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    const r = k.detach({ profile: req.body?.profile, browserKey: f.browserKey });
    const set = k.setFor(f.browserKey);
    k.tell(f.browserKey);
    res.json({ ...r, attachments: set.attachments, handles: set.handles, defaultId: set.defaultId });
  } catch (e) { fail(res, e); }
});
router.get('/api/agent/browser/status', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const B = require('../browser-profiles.js');
  // `shared` (D7): the bare verbs of a session on the shared rung reach the machine's browser — status says so
  try {
    const st = k.statusFor(f.browserKey);
    // lane browser-recipes: what an agent reads when it lacks something also names the recipe (manual §0) — and, on a
    // machine with no display, that only vibespace-browser works there (userR's agent launched chromium by hand)
    const R = require('../browser-recipes.js');
    if (f.job) return res.json({ ...st, sessionId: f.sessionId, shared: false, job: jobBindingOf(k, f, st), recipe: R.RECIPE_POINTER, noDisplay: (await statusNoDisplayOf(k, f, st)) || null }); // accept-fixes-jobs F5
    res.json({ ...st, sessionId: f.sessionId, shared: f.job ? false : !B.isolatedVariant(f.session._browserVariant), recipe: f.remote ? R.REMOTE_POINTER : R.RECIPE_POINTER, noDisplay: (await statusNoDisplayOf(k, f, st)) || null }); // verify r1 F1: on another machine the recipe cannot be followed — say so
  } catch (e) { fail(res, e); }
});
/** accept-fixes-jobs F5 (the acceptance of 2.369.202: inside a job `status` said "no profile attached / pin: none" and the
 *  next `open` landed on the conversation's profile): a JOB's status is ITS binding — the profile its next page verb lands
 *  on by the ONE verdict resolveForJob runs (the owner's pin / default attachment; read only — nothing attached, nothing
 *  told), the owner's pin, the job's own lease (its window) once it has one. Its name is read live (never stored). */
function jobBindingOf(k, f, st) {
  const B = require('../browser-profiles.js'), J = require('../browser-job-principal.js');
  const jv = J.jobResolveVerdict(B.resolveHandle({ set: k.setFor(f.ownerKey), handle: '', subagent: false }));
  const p = jv.ok ? k.profile(jv.profileId) : null;
  const l = p ? (st.leases || []).find((x) => x && x.profileId === p.id) : null;
  let job = null;
  let nameOf = null;
  try { const jm = typeof ctx.getJobs === 'function' ? ctx.getJobs() : null; job = jm && jm.jobs && typeof jm.jobs.get === 'function' ? jm.jobs.get(f.job.id) : null; nameOf = require('../job-model.js').labelVia(jm); } catch { job = null; }
  return { id: f.job.id, label: J.jobLabelOf(job || { id: f.job.id }, nameOf), lands: p ? { profileId: p.id, label: p.label } : null, refused: jv.ok ? null : { code: jv.code, error: jv.error }, pin: k.pinFor(f.ownerKey) || null, lease: l ? { browser: l.browser || null, input: l.input || null, others: Number(l.others) || 0 } : null };
}
/** lane browser-recipes: the no-display sentence for THIS conversation's `status` — a LIVE browser of its own says what
 *  its launch found (the recorded fact), else this machine is probed now; a conversation on another machine: nothing
 *  (its browser runs there, this machine's display is not its). '' = a display is here (or nothing is known). */
async function statusNoDisplayOf(k, f, st) {
  const s = f.session || {};
  if (s.hostId || s.host || s._browserVariant === 'H') return '';
  const R = require('../browser-recipes.js');
  const live = [st.ephemeral && st.ephemeral.live ? st.ephemeral : null, ...(st.leases || []).map((l) => (l.browser && l.browser.state === 'ready' ? l.browser : null))].find((b) => b && b.display) || null;
  if (live) return R.noDisplayLine({ fact: live.display });
  if (typeof k.machineDisplay !== 'function') return '';
  try { return R.noDisplayLine({ display: await k.machineDisplay() }); } catch { return ''; }
}
router.post('/api/agent/browser/pin', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try { answerKept(k, res, pinAnswer(k, f, req.body?.profile, { by: 'agent' })); } catch (e) { fail(res, e); }
});
/** lane browser-propose step 3: what the agent is told when its claim filed (or found) a PROPOSAL — the ONE next step
 *  (tell the user in one sentence) and what it must not do (work around the refusal). lane engine-spi-egress L3 (D1 / D5):
 *  every backend-switch proposal is `unavailable` in this version — nothing waits for an Approve. */
function proposalNext(r) {
  const p = r.proposal || {};
  if (r.rejected) return `the user REJECTED your proposal for ${p.site} — do not work around the refusal (no copied session, no other browser); tell the user which page needs them and carry on with what you can`;
  const why = p.plan && p.plan.why === 'remote' ? 'this conversation runs on another machine' : p.plan && p.plan.why === 'other-machine' ? 'your browser runs on a paired machine' : 'this version of VibeSpace offers no one-click switch of browser';
  return `no switch can be offered (${why}) — the user sees your claim as a card in the chat; tell them in ONE sentence which page refused you: signing in there is theirs (the live view's Take over). Do not work around it`;
}
/** P4 (§7.4): the profile an agent's backend verb acts on — a named handle/id, else the set's default / only member; the
 *  ephemeral browser has no registry record, so it is refused with the remedy (a switch is a property of a PROFILE). */
function agentProfileFor(k, f, ref) {
  const named = profileRefFor(k, ref, f);
  if (named) return named;
  if (ref) throw Object.assign(new Error(`this session is not attached to ${JSON.stringify(String(ref))}`), { code: 'not_attached' });
  const t = inputTargetFor(k, f, '');
  if (!t.ok) throw Object.assign(new Error(t.error), { code: t.code, handles: t.handles });
  if (!t.profileId) throw Object.assign(new Error('your browser is the ephemeral one (no profile) — a backend is a property of a PROFILE: `vibespace-browser new <label>` then `use` it, and switch that'), { code: 'no_profile' });
  return k.profile(t.profileId);
}
router.get('/api/agent/browser/backend', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    const p = agentProfileFor(k, f, req.query.profile);
    const v = k.switcherView(p.id, { forAgent: true }); // verify r1 (H1): the rows as if the user were not browsing it (his fact, never an agent's)
    const set = k.setFor(f.browserKey);
    // the record as an AGENT may see it (§4.1, the owner's default 3): never `owner` (the list — other conversations'
    // keys) / `createdBy` / `scopeAt`; `use` says only whether THIS conversation may use it (verify 2026-09-28: the raw
    // record rode this answer for ANY profile named by ref, admitted or not)
    const B = require('../browser-profiles.js');
    // …and the view's lease / claim rows likewise (identity verify r2, 2026-09-28: they rode whole — another
    // conversation's key + webui session id — for ANY profile named by ref, admitted or not)
    const agent = B.agentDigestView({ leases: v.leases, blocked: v.blocked }, agentFactsOf(f));
    res.json({ ...v, leases: agent.leases, blocked: agent.blocked, profile: B.agentProfileView(p, agentFactsOf(f), { mediated: !!(v.profile && v.profile.mediated) }), attachments: set.attachments.map((a) => ({ ...a, chip: k.chipFor(k.profile(a.profileId) || { provider: 'chromium' }) })), me: f.browserKey });
  } catch (e) { fail(res, e); }
});
router.post('/api/agent/browser/backend', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    const p = agentProfileFor(k, f, req.body?.profile);
    const r = await k.switchBackend({ profileId: p.id, target: req.body?.provider, by: { kind: 'agent' }, browserKey: f.browserKey, sessionId: f.sessionId, confirmDowngrade: req.body?.confirmDowngrade === true, taskIds: f.taskIds, groupsUnreadable: f.groupsUnreadable });
    if (r.mode === 'proposal') return res.json({ ...r, filed: fileProposal(f, r, { by: 'agent' }) });
    k.tell(f.browserKey);
    res.json({ ...r, ...(r && r.profile ? { profile: require('../browser-profiles.js').agentProfileView(r.profile, agentFactsOf(f)) } : {}) });   // the exit check (主开发 17:04Z): the switch's record as an AGENT may read it — no kept exit, no login name
  } catch (e) { fail(res, e); }
});
/**
 * lane browser-takeover-queue: `vibespace-browser ask-human "<what you need>"` — THE AGENT ASKS A PERSON to take over the
 * browser its command lands on (the handle, else the default attachment / its own browser — the takeover/handback's own
 * target rule). ONE request per lease: a second ask re-asserts it (the same id). `withdraw` ends it; `status` reads it.
 * The words the CLI prints are composed HERE (the CLI ships without src/): `line`. A job never asks (its conversation can).
 */
/** row B-b134 (主开发 r15565 (3)): THE PAGE THE CARD NAMES IS THE PAGE THE VIEW OPENS ON — the tab the bridge would bring a person to who
 *  opens the view now (viewTabFor: the agent's remembered tab), looked up among this conversation's OWN tabs; none ⇒ no page, and the card
 *  says that it does not know (the agent's answer says how to cure it). Before, it named the tab that navigated last, or the lease's last
 *  address. Its id goes into the keeper's record alone: the view then opens on that very tab whatever the hub forgets meanwhile. */
function askTabOf(k, f, profileId) {
  const none = { url: '', title: '', targetId: '' };
  try {
    let pid = profileId || null;
    if (!pid) { const st = k.statusFor(f.browserKey); pid = st && st.ephemeral ? st.ephemeral.profileId : null; }
    const t = pid ? dialogTargetFor(k, f, pid) : null, D = ctx.dialogs;
    if (!t || !t.ok || !D || typeof D.ownTabs !== 'function') return none;
    const id = String((typeof ctx.viewTab === 'function' ? ctx.viewTab({ sessionId: t.sessionId, browserKey: t.browserKey, profileId: t.profileId, ephemeral: t.ephemeral }) : typeof D.rememberedTabOf === 'function' ? D.rememberedTabOf(t, { own: true }) : null) || '').toUpperCase();
    const e = id && !anotherHolds(k, t, id) ? D.ownTabs(t).find((x) => String(x.targetId).toUpperCase() === id) : null;
    return e ? { url: String(e.url || ''), title: String(e.title || ''), targetId: id } : none;
  } catch { return none; }
}
router.post('/api/agent/browser/takeover-request', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  const TQ = require('../browser-takeover-request.js');
  if (f.job) return res.status(409).json({ error: 'a Background Work job does not ask a person to take over its browser — its conversation can, or file `vibespace-ask`', code: 'job_ask' });
  if (f.remote) return res.status(409).json({ error: 'this conversation runs on another machine — the live view a person takes over runs on this one only', code: 'remote_session' });
  try {
    const t = actTargetFor(k, f, req.body?.handle, { letGo: req.body?.withdraw === true && req.body?.status !== true });   // row B-a64a (r9250): the seam judges the lease it picks (named or the default)
    if (!t.ok) return failVerdict(res, t);
    const at = typeof k.clock === 'function' ? k.clock() : Date.now();
    if (req.body?.withdraw === true || req.body?.status === true) {
      const open = k.openRequestFor(f.browserKey, t.profileId);
      if (req.body?.status === true) return res.json({ ok: true, request: open ? TQ.agentRequestView(open, at) : null, line: TQ.statusAnswer(open, at) });
      if (!open) return res.status(409).json({ error: 'no request is open on this browser — nothing to withdraw', code: 'no_request' });
      const r = k.resolveTakeoverRequest(open.id, 'withdraw');
      if (!r.ok) return failVerdict(res, r);
      return res.json({ ok: true, request: TQ.agentRequestView(r.request, at), line: TQ.withdrawAnswer(r.request) });
    }
    const r = k.requestTakeover({ browserKey: f.browserKey, profileId: t.profileId, sessionId: f.sessionId, conversationName: sessionNameOf(f), text: String(req.body?.text || ''), ...askTabOf(k, f, t.profileId) });
    if (!r.ok) return failVerdict(res, r);
    res.json({ ok: true, request: TQ.agentRequestView(r.request, at), reasserted: !!r.reasserted, line: TQ.askAnswer(r.request, { reasserted: r.reasserted, cut: r.cut }) });
  } catch (e) { fail(res, e); }
});
router.get('/api/agent/browser/takeover-request', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  { let r0 = null; try { r0 = typeof k.takeoverRequest === 'function' ? k.takeoverRequest(String(req.query.id || '')) : null; } catch { r0 = null; } const jv = r0 && r0.profileId ? judgedLease(k, f, r0.profileId) : null; if (jv) return failVerdict(res, jv); }   // row B-a64a (r9250): the request's OWN lease through the one judge
  const TQ = require('../browser-takeover-request.js');
  const id = String(req.query.id || '');
  const wait = Math.max(0, Math.min(TQ.POLL_MS, Math.floor(Number(req.query.wait) || 0)));
  const mine = (r) => !!r && TQ.seeVerdict({ request: r, viewer: { kind: 'agent', browserKey: f.browserKey } }).ok;
  const answer = (replied = false) => {
    const r = k.takeoverRequest(id);
    if (!mine(r)) return res.status(404).json({ error: 'no such request of this conversation', code: 'not_found' });
    const open = TQ.isOpen(r);
    res.json({ ok: true, request: TQ.agentRequestView(r, typeof k.clock === 'function' ? k.clock() : Date.now()), open, ...(open ? {} : { line: TQ.endedLine(r) }), ...(replied ? { replied: true, line: `the person replied to your request ${r.id} — their message is in this conversation; read it before you go on (the request is still open: withdraw it with \`vibespace-browser ask-human --withdraw\` if it is moot)` } : {}) });
  };
  try {
    if (!TQ.ID_RE.test(id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
    const r0 = k.takeoverRequest(id);
    if (!wait || !mine(r0) || !TQ.isOpen(r0)) return answer();
    let done = false, timer = null, off = () => {};
    const finish = (replied = false) => { if (done) return; done = true; clearTimeout(timer); off(); answer(replied); };
    off = k.onTakeoverRequest((ev) => { if (ev && ev.request && ev.request.id === id && (!TQ.isOpen(ev.request) || ev.kind === 'replied')) finish(ev.kind === 'replied' && TQ.isOpen(ev.request)); });
    timer = setTimeout(() => finish(false), wait);
    if (timer.unref) timer.unref();
    req.on('close', () => { if (!done) { done = true; clearTimeout(timer); off(); } });
  } catch (e) { fail(res, e); }
});
router.post('/api/agent/browser/blocked', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try {
    let profileId = null, named = null;
    try { named = profileRefFor(k, req.body?.profile, f); if (named) profileId = named.id; else { const t = inputTargetFor(k, f, ''); if (t.ok) profileId = t.profileId; } } catch { profileId = null; }
    // identity verify r3 (2026-09-28): a claim names a block the agent HIT in this profile's browser — a profile the list keeps
    // from this conversation is not one it could have hit a block in; refused by the admission's own name (the user's live
    // view of a kept profile never shows a stranger's claim with a one-click switch beside it)
    if (named && !named.ambiguous) { const B = require('../browser-profiles.js'); const may = B.mayAttach(named, agentFactsOf(f)); if (!may.ok) return res.status(STATUS[may.code] || 409).json({ error: may.error, code: may.code, ...(may.remedy ? { remedy: may.remedy } : {}) }); }
    if (named && !named.ambiguous && typeof k.exitRefusal === 'function') { const no = k.exitRefusal(named.id, f); if (no && no.code === 'exit_not_allowed') return res.status(STATUS[no.code] || 403).json({ error: no.error, code: no.code }); }   // row B-1c15: …nor one that the computer it goes out by leaves out
    const r = k.blocked({ url: req.body?.url, why: req.body?.why, evidence: req.body?.evidence, tier: req.body?.tier, browserKey: f.browserKey, sessionId: f.sessionId, profileId, sessionName: String(f.session?.webuiName || f.session?.name || ''), remote: !!f.remote });
    let remembered = null;
    if (req.body?.remember === true) { try { remembered = k.addSiteHint({ host: r.claim.host, tier: r.claim.tier, backend: null, why: r.claim.why || 'blocked (agent claim)', by: 'agent' }); } catch (e) { remembered = { error: String(e && e.message), code: e && e.code }; } }
    // the rebuilt dialog: the live view offers the switch ONLY when another browser is available for this profile
    // (SW.switchChoices, the digest's `backends[id].choices`) — the agent is told which world it is in
    let choices = [];
    try { choices = profileId && typeof k.choicesFor === 'function' ? k.choicesFor(profileId) : []; } catch { choices = []; }
    const next = r.proposal ? proposalNext(r)
      : choices.length
        ? 'the user sees your claim in the live view with a one-click switch — the switch is THEIR act; `vibespace-browser backend <name>` proposes it yourself'
        : 'the user sees your claim in the live view; no other browser is available on this instance, so the switch is not offered there — it is THEIR act to arrange one; `vibespace-browser backend` lists the rows';
    const { proposal, ...rest } = r;
    // lane browser-propose step 3: a tier-2 claim is ONE proposal — its card in the chat + its For-you item (the runner shows them), over a claim
    // on disk (not there yet: the keeper's card rides the landing); a second claim changed nothing: its one card is shown again as it stands
    const card = (ok) => { if (r.proposal && (ok || r.duplicate)) { try { ctx.proposals?.filed?.(r); } catch (e) { console.warn('[browser] the proposal card was not shown — ' + (e && e.message)); } } };
    answerKept(k, res, { ...rest, ...(proposal ? { proposal: { id: r.claim.id, state: proposal.state, plan: { kind: proposal.plan.kind, why: proposal.plan.why || null, label: proposal.plan.label || proposal.plan.profileLabel || null }, site: proposal.site } } : {}), remembered, next }, card);
  } catch (e) { fail(res, e); }
});
router.post('/api/agent/browser/site-hint', async (req, res) => {
  const k = keeperOr503(res); if (!k) return;
  const f = await agentFacts(req, res); if (!f) return;
  try { answerKept(k, res, { hint: k.addSiteHint({ host: req.body?.site || req.body?.url, tier: req.body?.tier, backend: req.body?.backend, why: req.body?.why, by: 'agent' }) }); } catch (e) { fail(res, e); }
});

module.exports = { answerKept /* row B-10dd: the housekeeping door's too */, foldDriverEnv /* row B-4112: the one fold, read by its leg */, setPeerClient /* row B-98ea lane B */, passkeyStatusReply /* r3632 */, learnTabVerdict, noteLearntTab /* B-23e3 follow 5 */, router, setup, fail, AGENT_PATH_WORDS, setWindowEngine, unpinProfile, pinFilesBack, pinGuardFor, healDanglingPins, pinHoldersOf, releaseProfile, convertPinnedDirs, keyForPickedSession, exceptKeyForPicked, sessionFacts, pinAnswer, STATUS, foreignOf, dialogAnswerFor, dialogTargetFor, endVerb /* row B-98ea (主开发 r6996): lane A's in-process door reads the route's own helpers, never a copy */ }; // + "Who can use it": the ONE resolver of a picked live session (the trace routes' PATCH calls it) // lane S2: the delete's refuse-or-warn + the one unpin (+ the boot heal); owner ruling A: Delete…'s release; the boot conversion of pre-ruling pins
