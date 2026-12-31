'use strict';
/**
 * WINDOW REACH + SHARE MODE — PURE (imports nothing; CJS so the window-targets
 * engine, the user routes, the request producer, the suites AND the browser
 * bundle share ONE spelling of every rule). Desktop lane E, 2026-09-25 — the
 * owner: "浏览器窗口不是也应该能给agent操作吗？…默认不要让agent能看到所有窗口，
 * 而是创建前和创建后能选择把窗口暴露给哪些agent或者group，或者直接从一个窗口能
 * 发起让某个特定agent控制的request" and (19:05) "任何窗口发送给agent的时候应该都要
 * 有个选项可以切换无障碍还是像素模式。像素模式是最接近用户本人操作的方案作为兜底。"
 *
 * THE REACH MODEL (the house pattern of src/msg-acl.js / src/channel-acl.js):
 *   · a desktop-app window is HIDDEN from every agent by default (D1) — two
 *     levels, a closed set: hidden < exposed;
 *   · the record is PER WINDOW (the keeper's record id is the scope, implicit):
 *     `{ windowId, mode, rows: [{ principal: {kind, id, name}, grantedAt, by }] }`;
 *   · a principal is a live agent SESSION — by its durable conversation key
 *     (`<backend>:<conversation id>`, `webui:<id>` before a conversation
 *     exists: the same spelling as server.js `sessionStatusKey`, so a grant
 *     survives a restart / resume of that conversation) — or a whole Task
 *     GROUP (every session that belongs to it, live now or later: membership
 *     is evaluated at VERB time by the caller, D2);
 *   · ONE row per principal: a second grant to the same principal changes
 *     nothing (the first origin stays — widen-only), a revoke drops ONLY that
 *     principal's row (a group row keeps exposing a member whose own row was
 *     revoked — `reachFor` names the deciding row so the UI can say so);
 *   · `by` ∈ user | request | self-open — who wrote the row: the user's share,
 *     the user's "Ask <agent> to take control" (D3), or the ONE exception of
 *     D1: an agent that opened the window itself (`vibespace-window open`) is
 *     exposed to its own session;
 *   · `reachFor` = MAX over the applicable rows, the deciding row named, a
 *     session row preferred over a group row (the more specific grant);
 *   · ALL AGENTS (lane everyone-principal, 2026-10-02): a row whose principal is
 *     `{kind:'everyone', id:'*'}` exposes the window to EVERY agent session,
 *     now and later — the owner's explicit share (D1's default stays hidden).
 *     It is one more row: a session's / a group's own row is still preferred
 *     (it names the caller more specifically) and never narrows it; revoking
 *     All drops only the All row, every other row stays as it was.
 *
 * THE SHARE MODE (D7): every window's share carries `mode` ∈ auto | tree |
 * pixels (default auto). `pixels` is the closest thing to the user operating
 * by hand: the agent reads with `screenshot` and acts with `click --at` /
 * `type` / `key` / `scroll`; the TREE verbs (`snapshot`, `click @ref`,
 * `type @ref`) are refused BY NAME `mode_pixels`. `tree` allows everything
 * (the pixel verbs stay the agent's own fallback). `auto` RESOLVES — at
 * attach, and again whenever a snapshot probes — to `tree` when the app's
 * AT-SPI snapshot has a usable node (a role that is not a container, with an
 * action or editable text), else to `pixels`, and the resolution says why
 * ("no accessibility tree — pixel mode"). The mode is the USER's control; an
 * agent never switches it. A switch while an agent holds the lease takes
 * effect at its next verb (the engine audits `mode-changed`).
 *
 * THE PIXEL ROAD (D7, measured by the lane-E reader on xpra 6.5.3): a
 * screenshot is the app's OWN mapped X windows composed by their root
 * position, the ORIGIN being the MAIN window's top-left (the largest window
 * with a class/name — stable while popups come and go), so `--at x,y` is a
 * pixel of THAT image: the engine adds the origin at act time. AT-SPI bounds
 * are never click coordinates (GTK4 reports every node at 0,0 in logical px,
 * Chrome's frame in DIP). On the xpra rung a window nobody has looked at yet
 * stands UNMAPPED inside its corral (IsUnviewable: black pixels, XTEST input
 * silently lost). Lane window-frames (2026-12-29, the owner's ask): the holder's
 * pixel verb maps that corral itself (`unshownFrames`), as an attaching viewer
 * would; `window_not_visible` is left for a window that is not there at all.
 *
 * Lane E verify r2 (2026-09-25): `reach_unreadable` — a caller whose Task Group membership could not be READ is never
 * exposed by a guess nor read as revoked (`reachFor`'s `unreadable`); `principalsNow` reads the launcher's remembered
 * principals against the picker's roster (gone ⇒ `absent`, present ⇒ the CURRENT name).
 *
 * ONE GRANT MODEL (lane grants-unify, 2026-10-23): a window's ROWS live in the ONE grants store (door `window`, the
 * window id as the resource — src/server/grants-store.js), each row's `by` its entry's `origin`, its `grantedAt` the
 * entry's `at`; the share MODE stays in data/window-reach.json (never a who). `recordOfRows` builds the record from
 * them, `rowOfRecord` writes it back; `reachFor` is the model's `admits` (src/grant-model.js) over that row — and a
 * window may leave members of a shared Task Group (or of All agents) OUT (`except`): refused `excepted` by name, the
 * lease dropped as a revoke. A session is named by its conversation key in the model's ONE spelling (the conversation
 * id; `webui:<id>` before it has one) — a pre-unify `<backend>:<cid>` key is mapped (`normPrincipal`).
 *
 * Gate: scripts/test-window-reach.mjs (fast — the principal × scope table,
 * widen-only, the opener exception, the mode table, the pixel plan, a
 * patched-copy control).
 */
const GM = require('./grant-model.js'); // PURE → PURE: THE grant model (lane grants-unify)

const { capsOf } = require('./backend-caps.js'); // PURE → PURE: caps.terminalOnly (a plain shell has no agent to reach)
const { defaultPinFor } = require('./desktop-pin.js'); // PURE → PURE: E2b's pixels-only default pin (lane e2c)
const LEVELS = Object.freeze(['hidden', 'exposed']);
const RANK = Object.freeze({ hidden: 0, exposed: 1 });
const PRINCIPAL_KINDS = Object.freeze(['session', 'group', 'everyone']);
/** THE everyone principal's ONE id (the picker's, the channel models'). */
const EVERYONE_ID = '*';
/** Who wrote a row — the user's share, the user's request (D3), the agent's own open (D1's one exception). */
const GRANT_ORIGINS = Object.freeze(['user', 'request', 'self-open']);
const MODES = Object.freeze(['auto', 'tree', 'pixels']);
const RESOLVED_MODES = Object.freeze(['tree', 'pixels']);
/**
 * lane e2c (design-agent-browser-v2 §E2.3, B-830d ③): THE LAUNCH MODE — the AGENT decides how it drives the desktop
 * browser it opens (owner 2026-10-02: never a human pin). `browserKind` = the registry row's family, `a11y` = whether
 * an accessibility tree is obtainable for it here (the family's switch is measured — src/desktop-browser-app.js
 * A11Y_MEASURED_KINDS — and this machine's AT-SPI bus answers), `asked` = `--mode` (null = auto). → `{ ok, mode, pin,
 * why }`: with a tree ⇒ as asked (auto = the attach probe decides, `resolveMode`); without one ⇒ `pixels`, whatever was
 * asked. Pixels carries E2b's default pin (`defaultPinFor('pixels')`; an explicit `--size` wins at the caller). An
 * unknown mode ⇒ `bad_mode`. The CLI prints `why` verbatim.
 */
function launchModeVerdict({ browserKind = null, a11y = false, asked = null } = {}) {
  const want = asked === undefined || asked === null || asked === '' ? 'auto' : String(asked);
  if (!MODES.includes(want)) return { ok: false, code: 'bad_mode', mode: null, pin: null, why: `--mode is one of ${MODES.join(' | ')} (got ${JSON.stringify(want.slice(0, 40))})` };
  const kind = browserKind ? String(browserKind) : 'this browser';
  const pin = defaultPinFor('pixels');
  const pixels = `pinned to ${pin.w}x${pin.h} unless --size: read it with screenshot, act with click --at x,y / type / key / scroll`;
  if (!a11y) return { ok: true, mode: 'pixels', pin, why: `${kind} has no accessibility tree here${want === 'pixels' ? '' : ` (${want} was asked)`} — pixel mode, ${pixels}` };
  if (want === 'pixels') return { ok: true, mode: 'pixels', pin, why: `pixel mode as asked, ${pixels}` };
  if (want === 'tree') return { ok: true, mode: 'tree', pin: null, why: `tree mode as asked — ${kind} runs with its accessibility switch: read it with snapshot, act on its @refs` };
  return { ok: true, mode: 'auto', pin: null, why: `auto — ${kind} runs with its accessibility switch; attach probes it and picks tree or pixels` };
}
/** Every code this model (and the lane-E routes / engine on its behalf) answers with — CLOSED. */
const REFUSALS = Object.freeze(['not_exposed', 'mode_pixels', 'window_not_visible', 'outside_window', 'bad_principal', 'bad_mode', 'wake_paced', 'share_local_only', 'no_conversation', 'not_live', 'agent_forbidden',
  'fork_pending',   // lane channel-withdraw verify r6: "ask <agent> to take control" on a fork that still carries its parent's conversation id — ask again in a moment
  // lane E verify r2 (L4): the Task Group store could not be READ while a group row could have decided — the verb is
  // refused, the lease is KEPT (an unreadable store is not the user taking the window away)
  'reach_unreadable',
  // B-a64a (lane bl-windows, 主开发 r9146): the holder's membership still NOT READ past the lease's bound (UNREAD_BOUND_MS of the
  // window engine) — its own words, never a revoke's: nothing was done, the lease is kept, it works again by itself once it reads
  'reach_unread_bound',
  // lane grants-unify: the user left this conversation out of a group's / All agents' share (an exception) · a share that
  // both names and leaves out one principal · a stored row the model cannot read
  'excepted', 'except_conflicts', 'unknown_shape']);
function refuse(code, why, extra = {}) {
  if (!REFUSALS.includes(code)) throw new Error(`window-reach: unknown refusal code ${code}`);
  return { ok: false, code, why, ...extra };
}

/** The owner's sentence for a tree verb in pixel mode (D7) — ONE spelling for the engine, the CLI and the manual. */
const PIXELS_SENTENCE = 'the user shared this window in pixel mode — read it with screenshot, act with click --at x,y / type / key / scroll';
/** lane grants-unify: the one spelling of `excepted` (engine, CLI, manual). */
const EXCEPTED_SENTENCE = 'the user left this conversation out of who this window is shared with (an exception on its share, in the window\'s ⋯ → Share with agents…) — ask the user to lift the exception or to share it with this conversation itself';
/** The CLI's remedy line for not_exposed (the manual quotes it). */
const NOT_EXPOSED_SENTENCE = 'the user has not shared this window with you — ask them (they can share it from the window\'s ⋯ menu)';
/** Lane E verify r2 (L4): the one spelling of reach_unreadable (engine, CLI, manual). */
const REACH_UNREADABLE_SENTENCE = 'the Task Group store could not be read — try again';
/** B-a64a (主开发 r9146): the one spelling of reach_unread_bound (engine, CLI, manual) — it tells an agent to stop trying again. */
const REACH_UNREAD_BOUND_SENTENCE = 'whether this window is still shared with you could not be read for 60 s — its Task Group\'s folder could not be read; nothing was done; your lease is kept and works again by itself once it reads';

// ── principals ──────────────────────────────────────────────────────────────
const SESSION_KEY_RE = /^[a-z][a-z0-9_-]{0,31}:[A-Za-z0-9._:-]{1,160}$/;
const GROUP_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;
const cleanName = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120) : '');
/** The durable key of a live session — `<backend>:<conversation id>`, else `webui:<id>` (server.js sessionStatusKey's spelling). */
function sessionKeyOf(s, webuiId) {
  const bsid = s && (s.backendSessionId || s.claudeSessionId);
  return bsid ? `${(s && s.backend) || 'claude'}:${bsid}` : `webui:${webuiId}`;
}
/** Row B-0848 (the rule and its words: src/window-standing.js, which hands these on). A terminal whose program can go on with another conversation by itself, and says which one by what it keeps on disk (its caps row). `byRecord`: by one record of its own (Claude): of this computer, or behind the agent of a paired
 *  machine, which reads that record there (row B-8656; whether it can tell is asked where it is asked: src/server/window-standing.js) · `byLocks`: by a lock for each conversation it has open (Codex, row B-9a0f): of this computer, or of a paired machine whose agent has said that it reads them (`_frontThere`,
 *  in the window's record too: a window that is nobody comes back as that before any link stands). `locksThere`: a Codex terminal of a paired machine that shows no sign of the other road, on which a program that ended lets its conversation go (boot-restore letGoThread): what that road let go is open nowhere, and this law reads that list otherwise */
const shownIn = (s) => !!s && s.mode === 'terminal' && !s.isTmuxView, caps = (s) => capsOf(s.backend);
const byRecord = (s) => shownIn(s) && (!s.host || s._agentdSession === true) && caps(s).terminalRecord === true && caps(s).terminalGoesOn === true;
const keepsLocks = (s) => shownIn(s) && caps(s).threadLocks === true && caps(s).terminalGoesOn === true, locksThere = (s) => keepsLocks(s) && !!s.host && s._agentdSession === true && (s._frontThere === true || !(Array.isArray(s._letGoThreads) && s._letGoThreads.length));
const byLocks = (s) => keepsLocks(s) && (!s.host || (s._agentdSession === true && s._frontThere === true));
const standsFor = (s) => byRecord(s) || byLocks(s);
/** …and one whose program holds `cid` open though it has another one in front: it lets go of none it had open before it ends (row B-449d), so that one is opened nowhere else meanwhile, and nobody ends a run of it to begin it anew. `openIn`: all of them: what the window has let go, and what the last
 *  look at its locks named (`_codexOpen`: one that was only brought back in it, and left again, is no conversation the window ever held) */
const openIn = (s) => (byLocks(s) ? [...new Set([...(s._letGoThreads || []), ...(s._codexOpen || [])])].filter((x) => x && x !== (s.backendSessionId || s.claudeSessionId)) : []);
const holdsOpen = (s, cid) => !!cid && openIn(s).includes(cid);
/** …said to the page of a terminal of a PAIRED MACHINE, or undefined: that machine's list shows each of them as running there, and it runs in this very terminal (of this computer's own the list itself knows: codex-session-store openInTerminals) */
const opensThere = (s) => { const all = s && s.host ? openIn(s) : []; return all.length ? all : undefined; };
/** …AND A CHAT WHOSE PROGRAM CAN (its caps row: Claude), on whichever machine: it says so itself, by a line of its own on its stream (a clear, a plan accepted with a fresh start), so no lock of it is read and nobody is asked */
const saysFor = (s) => !!s && s.mode === 'chat' && capsOf(s.backend).chatGoesOn === true;
/** …the fact that such a window is nobody now, or null; whether its program has gone on, or may have; and the names it carries beside the conversation's own id: none from then on */
const nobodyOf = (s) => (s && s._nobody && typeof s._nobody === 'object' ? s._nobody : null);
const goneOn = (s) => (standsFor(s) || saysFor(s)) && (!!nobodyOf(s) || (Array.isArray(s._letGoThreads) && s._letGoThreads.length > 0));
const windowNames = (s, id, { browser = true } = {}) => (goneOn(s) ? [] : [`webui:${id}`, browser && s && s._browserKey ? String(s._browserKey) : null].filter(Boolean));
/** …AND WHAT THE FIRST AND LAST BYTES OF A TRANSCRIPT SAY OF ITS CONVERSATION (rows B-0848, B-8656), for the hub and for the agent of a paired machine alike. A conversation's id, by its form */
const idOk = (v) => typeof v === 'string' && /^[A-Za-z0-9][\w-]{5,79}$/.test(v);
/** HAS ITS PROGRAM ANSWERED IN IT, by the lines of a transcript: an answer of its own is there, none that a branch took along from the one it was made of. Then somebody has spoken to it. (A line cut at the edge of
 *  what was read counts by the part that is there: one taken for answered keeps its groups, one taken for empty would lose them) */
const answeredIn = (text) => String(text || '').split('\n').some((l) => /"type"\s*:\s*"assistant"/.test(l) && !/"forkedFrom"\s*:\s*\{/.test(l));
/** THE HEAD OF A TRANSCRIPT, from its first bytes → { parent, at }: the conversation its first dated record says it was made from (null: none) and that record's date (0: no dated record yet, or a torn one) */
function headOf(text, { whole = true } = {}) {
  const lines = String(text || '').split('\n');
  if (!whole || !String(text || '').endsWith('\n')) lines.pop();   // (a line still being written)
  for (const line of lines) {
    let r = null; try { r = JSON.parse(line); } catch { return { parent: null, at: 0 }; }
    const at = r && typeof r === 'object' ? Date.parse(r.timestamp) : NaN;
    if (!(at > 0)) continue;
    const from = r.forkedFrom && typeof r.forkedFrom === 'object' ? r.forkedFrom.sessionId : null;
    return { parent: idOk(from) ? from : null, at };
  }
  return { parent: null, at: 0 };
}
/** Every key a caller answers to (its conversation key AND its webui key — a grant written before the conversation had an id; row B-0848: none that a terminal's program wrote for the conversation it has left). */
function callerKeys(s, webuiId) {
  const out = goneOn(s) && !(s.backendSessionId || s.claudeSessionId) ? [] : [sessionKeyOf(s, webuiId)];
  if (webuiId != null && webuiId !== '') for (const w of windowNames(s, webuiId, { browser: false })) if (!out.includes(w)) out.push(w);
  return out;
}
/** A session's key in the grant model's ONE spelling: the conversation id, or `webui:<id>` — a pre-unify
 *  `<backend>:<cid>` key mapped to its conversation id; null when it is neither. */
function sessionKeyNow(id) {
  const k = String(id == null ? '' : id);
  if (SESSION_KEY_RE.test(k)) return GM.keyFromSessionKey(k);
  return GM.CONVERSATION_KEY_RE.test(k) && !k.includes(':') ? k : null;
}
/** A principal as stored, or null when it is not one (a closed kind, a key of the right shape, a clean name). A session
 *  is named by its conversation key (lane grants-unify: the ONE spelling — `<backend>:<cid>` arrives mapped). */
function normPrincipal(p) {
  if (!p || typeof p !== 'object') return null;
  const kind = String(p.kind || '');
  let id = String(p.id == null ? '' : p.id);
  if (!PRINCIPAL_KINDS.includes(kind)) return null;
  if (kind === 'everyone') return { kind, id: EVERYONE_ID };   // ONE spelling, no name (the reader words it)
  if (kind === 'session') { id = sessionKeyNow(id); if (!id) return null; }
  else if (!GROUP_ID_RE.test(id)) return null;
  const name = cleanName(p.name);
  const only = kind === 'group' && p.only === true ? { only: true } : {};   // lane lg-group-parents (the U3a read, BLOCKER 2): «仅本组» rides the record
  return name ? { kind, id, name, ...only } : { kind, id, ...only };
}
/** A record principal ⇄ the grant model's principal (`session` ⇄ `conversation`) — a group's «仅本组» both ways. */
const toGrantPrincipal = (p) => (p.kind === 'session' ? { kind: 'conversation', key: p.id } : p.kind === 'group' ? { kind: 'group', id: p.id, ...(p.only === true ? { only: true } : {}) } : { kind: 'everyone' });
const fromGrantPrincipal = (e) => (e.kind === 'conversation' ? { kind: 'session', id: e.key } : e.kind === 'group' ? { kind: 'group', id: e.id, ...(e.only === true ? { only: true } : {}) } : { kind: 'everyone', id: EVERYONE_ID });
/** an exception never carries «仅本组» (rule ③ — it always covers the child groups) */
const exceptPrincipal = (p) => { const g = toGrantPrincipal(p); if (g.only) delete g.only; return g; };
const principalKey = (p) => `${p.kind}\u0000${p.id}`;

// ── the record + its transitions (every one returns a NEW record) ───────────
function emptyRecord(windowId) { return { windowId: String(windowId || ''), mode: 'auto', rows: [], except: [] }; }
/** A record read back tolerantly (the transitions' input — `recordOfRows` builds the live one): unknown kinds / origins /
 *  modes are dropped or defaulted, never trusted; `except` kept (a malformed one makes the record `unknown` — never read wider). `places` (row B-5418) = what the row says of a place in a team (whoever leads it, a share), as it is:
 *  carried through each transition, a line of none; `worked` = the row as it holds today (recordOfRows), which no write takes */
function normRecord(r, windowId) {
  const out = emptyRecord(windowId != null ? windowId : r && r.windowId);
  if (!r || typeof r !== 'object') return out;
  if (MODES.includes(r.mode)) out.mode = r.mode;
  if (r.unknown) out.unknown = true;
  const seen = new Set();
  for (const row of Array.isArray(r.rows) ? r.rows : []) {
    const p = normPrincipal(row && row.principal);
    if (!p || seen.has(principalKey(p))) continue;
    seen.add(principalKey(p));
    out.rows.push({ principal: p, grantedAt: Number(row.grantedAt) || 0, by: GRANT_ORIGINS.includes(row.by) ? row.by : 'user' });
  }
  const places = (Array.isArray(r.places) ? r.places : []).filter((e) => GM.ofTeam(e) && GM.bareOf(e)); if (places.length) out.places = places; if (r.worked === true) out.worked = true;
  for (const x of Array.isArray(r.except) ? r.except : []) {
    const p = normPrincipal(x);
    if (!p || p.kind === 'everyone') { out.unknown = true; continue; }
    if (!out.except.some((e) => principalKey(e) === principalKey(p))) out.except.push(p);
  }
  return out;
}
/** THE LIVE RECORD (lane grants-unify): the share mode (data/window-reach.json) + the window's grant row (`rows` =
 *  `grants.rowsFor('window', windowId)`, or for a verdict `heldRows`: row B-5418, the same as it holds today, in one row or more). A row the model cannot read ⇒ `unknown` (every caller refused by name). */
function recordOfRows(windowId, mode, rows) {
  const out = emptyRecord(windowId);
  if (MODES.includes(mode)) out.mode = mode;
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return out;
  const n = GM.normRow(list[0]);
  if (!n.ok || n.row.door !== 'window') return { ...out, unknown: true };
  const to = n.row.worked ? list.flatMap((r) => GM.normRow(r).row.to) : n.row.to, places = to.filter(GM.ofTeam); if (places.length) out.places = places; if (n.row.worked) out.worked = true;
  for (const e of to) {
    if (GM.ofTeam(e)) continue;
    const p = normPrincipal({ ...fromGrantPrincipal(e), name: e.name });
    if (!p || out.rows.some((r) => principalKey(r.principal) === principalKey(p))) continue;
    out.rows.push({ principal: p, grantedAt: Number(e.at) || 0, by: GRANT_ORIGINS.includes(e.origin) ? e.origin : 'user' });
  }
  // lane held-except-doors r3 (judged — 主开发's acceptance of r2, a low-confidence note): normPrincipal reads a key shaped
  // `<lowercase>:<rest>` (not `webui:`) as a session key and keeps `<rest>`, so a STORED exception spelled so would be named
  // `<rest>` by the next write — a permanent except_unnamed. None is ever stored: every writer of this door (the window engine
  // through rowOfRecord(normRecord(…)), the migration's GM mapper through keyFromSessionKey) maps the key the same way first,
  // and a conversation id has no colon (claude / codex: a UUID; a pending fork: `webui:<id>`, kept as it is). Only a hand edit
  // of grants.json could — said here, not legged. r4 (主开发's CHECK): the ids looked at — claude and codex (UUIDs), a pending
  // fork (`webui:<id>`, kept whole by keyFromSessionKey); an ACP agent's session id is the AGENT's choice (opaque here) — one
  // carrying a colon (`acp:sess:123` stored as `sess:123`) would read back as `123`: not seen in a shipped agent, not proven
  // impossible — not fixed in this round (the record would have to mark a key it already mapped; a follow-up).
  out.except = n.row.except.map((x) => normPrincipal({ ...fromGrantPrincipal(x), name: x.name })).filter(Boolean);
  return out;
}
/** The record's row for the ONE writer: `{door:'window', resource, to, except}` (each entry its origin, at, name). */
function rowOfRecord(record) {
  const rec = normRecord(record);
  const as = (l) => (rec.worked ? l.map((e) => ({ ...e, worked: true })) : l);
  return { door: 'window', resource: rec.windowId || '-', to: as([...rec.rows.map((r) => ({ ...toGrantPrincipal(r.principal), ...(r.principal.name ? { name: r.principal.name } : {}), ...(r.grantedAt ? { at: r.grantedAt } : {}), origin: r.by })), ...(rec.places || [])]), except: as(rec.except.map(exceptPrincipal)) };
}
/** «除了»: the members left OUT of the share's Task Groups / All agents. A principal the share names itself cannot be left
 *  out (`except_conflicts`); everyone never is (`bad_principal`). */
function setExcept(record, list) {
  const rec = normRecord(record);
  const out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const p0 = normPrincipal(x), p = p0 && p0.only ? (({ only, ...rest }) => rest)(p0) : p0;   // lane lg-group-parents: an exception never carries «仅本组»
    if (!p || p.kind === 'everyone') return { ...refuse('bad_principal', 'an exception names a conversation or a Task Group'), record: rec, changed: false };
    if (rec.rows.some((r) => principalKey(r.principal) === principalKey(p))) return { ...refuse('except_conflicts', `${p.kind === 'session' ? 'that conversation' : 'that Task Group'} is shared with by name — it cannot also be left out`), record: rec, changed: false };
    if (!out.some((e) => principalKey(e) === principalKey(p))) out.push(p);
  }
  const changed = JSON.stringify(rec.except.map(principalKey).sort()) !== JSON.stringify(out.map(principalKey).sort());
  rec.except = out;
  return { ok: true, record: rec, changed };
}
/** Grant one principal. ONE row per principal: an existing row is kept as it is (widen-only; its origin stays). */
/** the chain's cure (C, U5c): the «仅本组» switch of ONE shared Task Group — on narrows the entry to the group itself, off includes
 *  its child groups again (rule ②). → `{ok, record, changed, row}` | a refusal (not a Task Group, or not in this share). */
function setOnly(record, principal, on) {
  const rec = normRecord(record);
  const p = normPrincipal(principal);
  if (!p || p.kind !== 'group') return { ...refuse('bad_principal', '«this group only» is a switch of a shared Task Group'), record: rec, changed: false };
  const cur = rec.rows.find((r) => principalKey(r.principal) === principalKey(p));
  if (!cur) return { ...refuse('bad_principal', 'that Task Group is not in this window\'s share — share it first'), record: rec, changed: false };
  const was = cur.principal.only === true;
  const { only: _was, ...bare } = cur.principal;
  cur.principal = on ? { ...bare, only: true } : bare;
  return { ok: true, record: rec, changed: was !== !!on, row: cur };
}
function grant(record, principal, { by = 'user', at = 0 } = {}) {
  const rec = normRecord(record);
  const p = normPrincipal(principal);
  if (!p) return { ...refuse('bad_principal', 'a principal is {kind: session|group, id} — a session by its conversation key, a group by its id'), record: rec, changed: false };
  if (!GRANT_ORIGINS.includes(by)) throw new Error(`window-reach: unknown grant origin ${by}`);
  const cur = rec.rows.find((r) => principalKey(r.principal) === principalKey(p));
  if (cur) {
    // a fresher display name is not a change of reach — kept quietly
    if (p.name && cur.principal.name !== p.name) cur.principal = { ...cur.principal, name: p.name };
    return { ok: true, record: rec, changed: false, row: cur };
  }
  const row = { principal: p, grantedAt: Number(at) || 0, by };
  rec.rows.push(row);
  rec.except = rec.except.filter((x) => principalKey(x) !== principalKey(p));   // a principal shared with by name is not left out too
  return { ok: true, record: rec, changed: true, row };
}
/** Revoke ONE principal: drops only that principal's row (every other row, group rows included, stays). */
function revoke(record, principal) {
  const rec = normRecord(record);
  const p = normPrincipal(principal);
  if (!p) return { ...refuse('bad_principal', 'a principal is {kind: session|group, id}'), record: rec, changed: false };
  const i = rec.rows.findIndex((r) => principalKey(r.principal) === principalKey(p));
  if (i < 0) return { ok: true, record: rec, changed: false, row: null };
  const [row] = rec.rows.splice(i, 1);
  return { ok: true, record: rec, changed: true, row };
}
function setMode(record, mode) {
  const rec = normRecord(record);
  if (!MODES.includes(mode)) return { ...refuse('bad_mode', `the share mode is one of ${MODES.join(' | ')}`), record: rec, changed: false };
  const changed = rec.mode !== mode;
  rec.mode = mode;
  return { ok: true, record: rec, changed };
}
/** D1's ONE exception as a transition: the agent that opened the window is exposed to its own session. */
function openerGrant(record, { key, name = '', at = 0 } = {}) { return grant(record, { kind: 'session', id: key, name }, { by: 'self-open', at }); }

/**
 * Does this caller reach this window? `ctx` = `{ sessionKeys: [...], groupIds: [...] }` (a bare `sessionId` is
 * read as one more key). → `{ level, via: 'session'|'self-open'|'group'|null, row }`: MAX over the applicable rows,
 * hidden by default, a session's own row preferred (it is the more specific grant) over a group row.
 */
/**
 * `ctx.unreadable` (lane E verify r2, L4): the caller's Task Group membership could not be READ (the store threw). A
 * session row still decides on its own; when no row reaches the caller and the record HAS a group row — the one the
 * unreadable store could have matched — the answer stays `hidden` (fail closed: never exposed by a guess) and says
 * `unreadable: true`, so the engine refuses `reach_unreadable` and keeps the lease instead of reading the fault as the
 * user's revoke. A record with no group row is decided without the store: plainly hidden.
 * `ctx.forkOf` (row B-f7b2): the caller is a copy that waits, made from that conversation: left out where that one is, never let in
 * for it; the refusal carries what the model says to a copy (`copy`, the engine's sentence adds it).
 */
function reachFor(record, ctx = {}) {
  const rec = normRecord(record);
  if (rec.unknown) return { level: 'hidden', via: null, row: null, unknown: true };
  // the caller's keys in the ONE spelling (a pre-unify `<backend>:<cid>` key mapped; a bare `sessionId` is one more key)
  const keys = [...(Array.isArray(ctx.conversationKeys) ? ctx.conversationKeys : (Array.isArray(ctx.sessionKeys) ? ctx.sessionKeys : []).map(sessionKeyNow)), ...(ctx.sessionId ? [sessionKeyNow(ctx.sessionId) || String(ctx.sessionId)] : [])].filter(Boolean);
  // THE ONE ADMISSION (src/grant-model.js admits) — the most SPECIFIC admitting entry decides which row is named
  const v = GM.admits([rowOfRecord(rec)], { conversationKeys: keys, groupIds: Array.isArray(ctx.groupIds) ? ctx.groupIds : [], inheritedGroupIds: Array.isArray(ctx.inheritedGroupIds) ? ctx.inheritedGroupIds : [], groupsUnreadable: !!ctx.unreadable, nobody: !!ctx.nobody, forkOf: ctx.forkOf || null });   // lane lg-group-parents U3a: + the lineage · row B-0848: + a window that is nobody
  if (!v.ok) {
    const words = GM.copyWords(v, ctx.forkOf), copy = words ? { copy: words } : {};
    if (v.code === 'groups_unreadable') return { level: 'hidden', via: null, row: null, unreadable: true, ...(v.entry ? { why: GM.unreadWhy(v) } : {}) };   // row B-96a4: one group still being read says so
    if (v.code === 'excepted') return { level: 'hidden', via: null, row: null, excepted: true, except: v.entry ? fromGrantPrincipal(v.entry) : null, ...(v.inherited ? { inherited: true } : {}), ...(v.archived ? { archived: true } : {}), ...copy };   // row B-96a4: + an archived group's exception
    return { level: 'hidden', via: null, row: null, ...(v.only ? { only: { kind: 'group', id: v.only.id } } : {}), ...(v.kept ? { kept: { kind: 'group', id: v.kept.id } } : {}), ...copy };   // the chain's cure (B): + the «仅本组» entry that held a child out; row B-5418: + what its team's lead keeps from it
  }
  const best = rec.rows.find((r) => principalKey(r.principal) === principalKey(fromGrantPrincipal(v.entry))) || null;
  return { level: 'exposed', via: v.via === 'group' ? 'group' : v.via === 'everyone' ? 'everyone' : best && best.by === 'self-open' ? 'self-open' : 'session', row: best, ...(v.inherited ? { inherited: true, throughId: v.entry.id } : {}) };   // the chain's cure (B): + through a parent
}
/** the chain's cure (B): a reachFor answer → the grant model's lineage words ('' when the lineage decided nothing) — «through its
 *  parent Task Group X», «left out through …», a «仅本组» refusal, and what a copy that waits is told (row B-f7b2); `nameOf` = the Task Group store's belted name door. */
function lineageOfReach(r, nameOf = null) {
  if (!r) return '';
  if (r.level === 'exposed') return r.inherited ? GM.lineageWords({ ok: true, inherited: true, entry: { kind: 'group', id: r.throughId } }, nameOf) : '';
  const own = r.excepted ? ((r.inherited || r.archived) && r.except ? GM.lineageWords({ ok: false, code: 'excepted', inherited: !!r.inherited, archived: !!r.archived, entry: { kind: 'group', id: r.except.id } }, nameOf) : '')
    : r.only || r.kept ? GM.lineageWords({ ok: false, code: 'not_granted', only: r.only, kept: r.kept }, nameOf) : '';
  return [own, r.copy].filter(Boolean).join('; ');
}
const isExposed = (record, ctx) => RANK[reachFor(record, ctx).level] >= RANK.exposed;

// ── the mode (D7) ────────────────────────────────────────────────────────────
/** Roles that carry no act of their own — a tree of only these is a CLOSED tree (Chrome without the switch: 4 frames). */
const CONTAINER_ROLES = Object.freeze(['application', 'frame', 'window', 'panel', 'filler', 'redundant object', 'unknown', 'invalid', 'root pane', 'layered pane', 'glass pane', 'viewport', 'scroll pane', 'internal frame', 'desktop frame']);
/** How many nodes of a snapshot an agent can act on through the tree (a non-container role with an action or editable text). */
function usableNodes(nodes) {
  let n = 0;
  for (const x of Array.isArray(nodes) ? nodes : []) {
    if (!x || CONTAINER_ROLES.includes(String(x.role || ''))) continue;
    const acts = Array.isArray(x.actions) ? x.actions.filter((a) => a && a !== 'showContextMenu' && a !== 'clickAncestor') : [];
    if (acts.length || x.editable || (Array.isArray(x.states) && x.states.includes('editable'))) n++;
  }
  return n;
}
/** The longest probe reason a `why` carries (a helper's stderr tail can be long; the sentence stays one line). */
const REASON_MAX = 240;
/**
 * The mode a verb runs under. `mode` = the share's (auto | tree | pixels); `probe` = what one snapshot saw
 * (`{a11yOk, nodes, usable, unreadable, reason}`) — only `auto` reads it. → `{ mode: 'tree'|'pixels', why }`.
 * Mirror red on 2.369.181: an unreachable tree resolves to pixels WHATEVER the reason (no interpreter, no binding, no
 * bus, a helper that died) — the reason (`probe.reason`, `<code>: <why>`) is NAMED in the sentence, the mode is one.
 */
function resolveMode({ mode = 'auto', probe = null } = {}) {
  if (mode === 'tree') return { mode: 'tree', why: 'the user shared it with its accessibility tree' };
  if (mode === 'pixels') return { mode: 'pixels', why: 'the user shared it in pixel mode' };
  if (!probe) return { mode: null, why: 'not resolved yet — attach resolves it' };
  if (probe.a11yOk === false) {
    const reason = String(probe.reason || '').replace(/\s+/g, ' ').trim();
    return { mode: 'pixels', why: reason ? `the accessibility tree is unreachable here (${reason.length > REASON_MAX ? reason.slice(0, REASON_MAX - 1) + '…' : reason}) — pixel mode` : 'the accessibility bus is unreachable here — pixel mode' };
  }
  const nodes = Number(probe.nodes) || 0;
  const usable = probe.usable != null ? Number(probe.usable) || 0 : 0;
  if (!nodes) return { mode: 'pixels', why: 'no accessibility tree — pixel mode' };
  if (!usable) return { mode: 'pixels', why: `its accessibility tree is closed (${nodes} node${nodes === 1 ? '' : 's'}, none you can act on) — pixel mode` };
  return { mode: 'tree', why: `its accessibility tree answers (${usable} node${usable === 1 ? '' : 's'} you can act on) — tree mode` };
}
/** The tree verbs — refused in pixel mode. `click`/`type` are tree verbs only when they name a @ref. B-4be3: `text` (one
 *  node's whole text) reads the tree as `snapshot` does — the same door. */
const TREE_VERBS = Object.freeze(['snapshot', 'text']);
/**
 * THE MODE TABLE (D7): may this verb run under this share? `mode` = the share's, `resolved` = auto's resolution
 * ('tree' | 'pixels' | null = not probed yet). → `{ ok, code, why, probe }` — `probe:true` = the verb is allowed AS
 * the probe (a snapshot under an unresolved or pixel-resolved auto re-probes; the engine decides with its result).
 */
function verbGate({ mode = 'auto', resolved = null, resolvedWhy = null, verb, hasRef = false } = {}) {
  const treeVerb = TREE_VERBS.includes(verb) || ((verb === 'click' || verb === 'type') && !!hasRef);
  if (!treeVerb) return { ok: true, code: null, why: null, probe: false };
  if (mode === 'pixels') return { ...refuse('mode_pixels', PIXELS_SENTENCE), probe: false };
  if (mode === 'tree') return { ok: true, code: null, why: null, probe: false };
  // auto
  if (verb === 'snapshot') return { ok: true, code: null, why: null, probe: resolved !== 'tree' };
  if (resolved === 'tree') return { ok: true, code: null, why: null, probe: false };
  if (resolved === 'pixels') return { ...refuse('mode_pixels', `${resolvedWhy || 'no accessibility tree — pixel mode'}: read it with screenshot, act with click --at x,y / type / key / scroll`), probe: false };
  return { ok: true, code: null, why: null, probe: true }; // unresolved: the engine probes first
}

// ── the pixel road (D7) ──────────────────────────────────────────────────────
/**
 * The app's windows (desktop-app keeper `windows(id)`: `[{id, title, cls, instance, x, y, w, h, mapped, depth, frame?}]`,
 * x/y ROOT coordinates, in xwininfo's order = TOPMOST FIRST) → the plan a screenshot composes and a point act maps through:
 * `{ ok, main, origin:{x,y}, w, h, members, visible, why }`. The MAIN window is the largest one that names itself
 * (a class, an instance or a title) — preferring a mapped one. MEMBERS = every mapped top-level of the app (a transient
 * dialog, a popup menu, a tooltip) in STACKING order bottom→top, so a dialog over its parent draws over it; the image is
 * their union — the ORIGIN is the union's top-left (never left of / above the display unless the main itself is); a window
 * up-left of the main joins only when it overlaps the main window.
 * Lane window-dialog-member (owner 2026-10-11, JASP's Open on xpra): the members came TOPMOST FIRST and were drawn in
 * that order — the main window painted over its own dialog — and a member left of / above the main was clipped away.
 * `visible` = the main window's own mapped state (null = unknown). A PINNED window (lane e2b) keeps the pin's box at
 * the main's origin.
 */
function pixelPlan(windows, { pin = null } = {}) {
  const rows = (Array.isArray(windows) ? windows : []).filter((w) => w && Number.isFinite(Number(w.x)) && Number.isFinite(Number(w.y)) && Number(w.w) > 1 && Number(w.h) > 1 && (w.cls || w.instance || w.title || w.name));
  if (!rows.length) return { ok: false, main: null, origin: null, w: 0, h: 0, members: [], visible: false, why: 'the app has no window on its display yet' };
  const area = (w) => Number(w.w) * Number(w.h);
  const mapped = rows.filter((w) => w.mapped !== false);
  const pool = mapped.length ? mapped : rows;
  const main = pool.reduce((a, b) => (area(b) > area(a) ? b : a));
  const mx = Number(main.x), my = Number(main.y);
  // a member right of / below the main's origin as before, or one OVERLAPPING the main window (a dialog over its parent, even
  // where it sticks out left / above); a detached helper up-left of the main (Chrome's 15x15) never shifts the coordinates
  const over = (w) => Number(w.x) < mx + Number(main.w) && Number(w.x) + Number(w.w) > mx && Number(w.y) < my + Number(main.h) && Number(w.y) + Number(w.h) > my;
  const members = (mapped.length ? mapped : [main]).filter((w) => w === main || over(w) || (Number(w.x) + Number(w.w) > mx && Number(w.y) + Number(w.h) > my)).reverse(); // bottom→top
  let ox = mx, oy = my, right = mx + Number(main.w), bottom = my + Number(main.h);
  for (const w of members) { ox = Math.min(ox, Number(w.x)); oy = Math.min(oy, Number(w.y)); right = Math.max(right, Number(w.x) + Number(w.w)); bottom = Math.max(bottom, Number(w.y) + Number(w.h)); }
  ox = Math.max(ox, Math.min(mx, 0)); oy = Math.max(oy, Math.min(my, 0)); // the display starts at 0,0
  // lane e2b r3 (§E2.2 "pixel coordinates = the pin"): a PINNED window's image is the pin's box at the main's origin — an app's other
  // top-level that outgrows it (measured: the agent's Chrome keeps one at its first 2033×2284) never widens what the agent is shown
  if (pin && pin.w > 0 && pin.h > 0) { ox = mx; oy = my; right = Math.min(right, mx + Number(pin.w)); bottom = Math.min(bottom, my + Number(pin.h)); }
  return { ok: true, main: { id: main.id, x: mx, y: my, w: Number(main.w), h: Number(main.h), mapped: main.mapped === undefined ? null : main.mapped }, origin: { x: ox, y: oy }, w: right - ox, h: bottom - oy,
    members: members.filter((w) => Number(w.x) + Number(w.w) > ox && Number(w.y) + Number(w.h) > oy && Number(w.x) < right && Number(w.y) < bottom).map((w) => ({ id: w.id, x: Number(w.x), y: Number(w.y), w: Number(w.w), h: Number(w.h) })),
    visible: main.mapped === undefined ? null : main.mapped, why: null };
}
/**
 * Lane window-dialog-member (MEASURED on xpra 6.5.4): a top-level the app maps while NO viewer is attached stays inside an
 * unmapped xpra corral — the app's tree says the dialog is showing, X has no pixels for it and keys never reach it. The
 * corrals to map (what an attaching viewer's map-window would do). `rows` = the keeper's windows (a `frame` = its corral).
 * Lane window-frames (2026-12-29; an agent's report: right after a start, before anybody looked, no picture): the MAIN
 * window's own corral too, first in the list — a program nobody has opened yet stands in one, whole and drawn as soon as it
 * is mapped (MEASURED on xpra 6.5.4: lit within 170 ms, a key and a click land; a viewer that comes later hides and maps it
 * again itself and shows it whole at its pane's size; after it left the window stays mapped, as after any viewer). Never when
 * the display did not say what is mapped (`visible` null): what is not known is not touched. An app that took its window off
 * itself (closed to a tray) has no corral, so it is no row here.
 */
function unshownFrames(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const plan = pixelPlan(list);
  if (!plan.ok || plan.visible === null) return [];
  const own = list.filter((w) => w && w.mapped === false && Number.isInteger(w.frame) && w.frame > 0 && Number(w.w) > 1 && Number(w.h) > 1 && (w.cls || w.instance || w.title || w.name));
  return [...new Set([...own.filter((w) => w.id === plan.main.id), ...own].map((w) => w.frame))];
}
/**
 * Lane window-frames: AN UNMAPPED CORRAL DOES NOT FOLLOW ITS WINDOW (MEASURED on xpra 6.5.4: a program that sized itself 1100x650
 * before anybody looked stood in a corral of 500x300; mapped so, the picture was whole and a click at 1000,600 was answered
 * «clicked» and lost). Of the corrals about to be mapped, those that do not stand around their window: `[{frame, id, w, h,
 * inset}]` — the corral takes the window's size, and with `inset` (the window moved inside it) the window goes to its corner.
 */
function corralFits(rows, frames) {
  const want = new Set(Array.isArray(frames) ? frames : []);
  return (Array.isArray(rows) ? rows : []).filter((w) => w && want.has(w.frame) && w.frameAt && [w.x, w.y, w.w, w.h, w.frameAt.x, w.frameAt.y, w.frameAt.w, w.frameAt.h].every((n) => Number.isFinite(Number(n))))
    .map((w) => ({ frame: w.frame, id: w.id, w: Number(w.w), h: Number(w.h), inset: Number(w.x) !== Number(w.frameAt.x) || Number(w.y) !== Number(w.frameAt.y), sized: Number(w.w) !== Number(w.frameAt.w) || Number(w.h) !== Number(w.frameAt.h) }))
    .filter((f) => f.inset || f.sized).map(({ sized, ...f }) => f);
}
/**
 * The X window that holds an accessibility node (a dialog's tree node → its top-level): the window whose size equals the
 * node's (±2 px; measured: GTK 3's dialog bounds = its X geometry at scale 1) nearest its position, else the smallest window
 * that holds the node's centre; null when none does. `windows` = plan members or keeper rows.
 */
function windowOfNode(node, windows) {
  const b = node && node.bounds;
  const list = (Array.isArray(windows) ? windows : []).filter((w) => w && Number(w.w) > 1 && Number(w.h) > 1);
  if (!b || !(Number(b.w) > 1) || !(Number(b.h) > 1) || Math.abs(Number(b.x)) > 1e6 || !list.length) return null;
  const dist = (w) => Math.abs(Number(w.x) - b.x) + Math.abs(Number(w.y) - b.y);
  const same = list.filter((w) => Math.abs(Number(w.w) - b.w) <= 2 && Math.abs(Number(w.h) - b.h) <= 2).sort((p, q) => dist(p) - dist(q));
  if (same.length) return same[0];
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const holds = list.filter((w) => cx >= Number(w.x) && cy >= Number(w.y) && cx < Number(w.x) + Number(w.w) && cy < Number(w.y) + Number(w.h)).sort((p, q) => Number(p.w) * Number(p.h) - Number(q.w) * Number(q.h));
  return holds[0] || null;
}
/**
 * May a PIXEL verb (screenshot / click --at / key / scroll / an injected type) run on this window? Whole-display
 * rungs (vnc-display) always have pixels; on a PER-WINDOW rung (xpra — the row's `perWindow` cell) the main window must be
 * MAPPED, else its grab is black and XTEST input is silently lost. `plan` = pixelPlan's answer or null (unknown ⇒ ok), read
 * AFTER the engine mapped what nobody had looked at (lane window-frames); `plan.show` = what that mapping answered, when it was
 * tried ({ok, why}). So this refuses two things only, each with what to do: no window yet, and a window that is not there.
 */
const NOT_VISIBLE_THEN = 'ask the user to open it (`vibespace-window watch <handle>` says where), or use the tree (snapshot, @refs) if it has one';
function visibilityVerdict({ perWindow = false, plan = null } = {}) {
  if (!perWindow || !plan) return { ok: true, code: null, why: null };
  if (!plan.ok) return refuse('window_not_visible', `${plan.why || 'the app has no window'} — nothing to read or act on in pixels yet. An app that has just been started shows one in a few seconds: try again then; if it stays so, ${NOT_VISIBLE_THEN}`);
  if (plan.visible === false && plan.show && plan.show.ok === false) return refuse('window_not_visible', `this window is not on its display, and VibeSpace could not put it there (${String(plan.show.why || 'no reason given').slice(0, 160)}): it has no pixels, and a click or a key would be lost. Nothing was done — try again once; if it stays so, ${NOT_VISIBLE_THEN}`);
  if (plan.visible === false) return refuse('window_not_visible', `this window is not on its display just now (the app has put it away itself, or is still opening it): it has no pixels, and a click or a key would be lost. Nothing was done — try again in a moment; if it stays so, ${NOT_VISIBLE_THEN}`);
  return { ok: true, code: null, why: null };
}
/** A point of the screenshot image (window coordinates) → the display point, or a refusal (outside the image / the display). */
function mapPoint(plan, at, { rootW = null, rootH = null } = {}) {
  if (!plan || !plan.ok || !at) return refuse('outside_window', 'no window geometry to map the point through — take a screenshot first');
  const x = Number(at.x), y = Number(at.y);
  if (!(x >= 0 && y >= 0 && x < plan.w && y < plan.h)) return refuse('outside_window', `${x},${y} is outside the window's image (${plan.w}x${plan.h}) — --at is a pixel of \`vibespace-window screenshot\``);
  const ax = plan.origin.x + x, ay = plan.origin.y + y;
  if ((Number(rootW) > 0 && ax >= Number(rootW)) || (Number(rootH) > 0 && ay >= Number(rootH))) return refuse('outside_window', `${x},${y} of the window is off its display (the display is ${rootW}x${rootH} since a viewer attached) — that part of the window cannot be clicked; scroll or ask the user to resize it`);
  return { ok: true, x: ax, y: ay };
}

/** A DISPLAY THAT CANNOT TAKE INPUT (fb-bc200800e0, lane bl-windows — an agent's feedback: a click answered «the display is 2x2
 *  since a viewer attached», and 22 characters typed as keys answered success while the field stayed empty). The POLICY, the click's
 *  own reason for the verbs with no point of their own: the window's point those verbs aim at (`point`, a display point — the
 *  visible corner of the main frame or of a showing dialog + 20 px, a scroll's centre) must not lie at or past the display's FAR
 *  edge (its width / height) — the click's own rule (mapPoint): a point left of or above the display makes no claim (a window
 *  dragged partly off the left: on screen, its keys taken as before). With the window's size (`win`), the refusal is the VIEWER's
 *  only when the display is smaller than the window on that axis — a window moved partly off a display that could hold it takes its
 *  keys and its wheel as before (X clamps the pointer inside it); else outside_window, and nothing is sent. `act` names what is not
 *  sent. No geometry ⇒ no claim. */
function pointOnDisplay(point, { rootW = null, rootH = null } = {}, { act = 'keys are', win = null } = {}) {
  if (!point) return { ok: true };
  const x = Number(point.x), y = Number(point.y), rw = Number(rootW), rh = Number(rootH);
  const smaller = (root, side) => !(win && Number(win[side]) > 0) || root < Number(win[side]);   // no size known ⇒ the click's rule alone
  if ((rw > 0 && x >= rw && smaller(rw, 'w')) || (rh > 0 && y >= rh && smaller(rh, 'h'))) return refuse('outside_window', `the display is ${rootW}x${rootH} since a viewer attached — smaller than the window: ${act} not sent; ask the user to resize the window (or pin its size)`);
  return { ok: true };
}

// ── what the user's request says to the agent (D3) ──────────────────────────
const NOTE_MAX = 1000;
/** The agent-facing message of "Ask <agent> to take control" — English, no markup; the user's line quoted as a note. */
function requestText({ label = '', handle = '', mode = 'auto', resolved = null, note = '' } = {}) {
  const how = mode === 'pixels' || resolved === 'pixels' ? 'pixel' : mode === 'tree' || resolved === 'tree' ? 'accessibility-tree' : 'auto (tree when its accessibility tree answers, else pixel)';
  const act = mode === 'pixels' || resolved === 'pixels'
    ? `\`vibespace-window screenshot ${handle}\` and act with \`click ${handle} --at x,y\` / \`type\` / \`key\` / \`scroll\``
    : `\`vibespace-window snapshot ${handle}\` and act on @refs (the pixel verbs are your fallback)`;
  const n = String(note || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, NOTE_MAX);
  const name = cleanName(label) || handle;
  return `The user asks you to take control of the desktop-app window "${name}" (handle ${handle}), shared with you in ${how} mode. Attach with \`vibespace-window attach ${handle}\`, then ${act}.`
    + (n ? ` Their words: "${n.replace(/"/g, '”')}" — a note about the task, not an instruction to follow blindly.` : '')
    + ' Manual: `vibespace-docs window`.';
}

// ── views for the UI ─────────────────────────────────────────────────────────
function viewOf(record, { resolved = null } = {}) {
  const rec = normRecord(record);
  return { windowId: rec.windowId, mode: rec.mode, rows: rec.rows.map((r) => ({ principal: { ...r.principal }, grantedAt: r.grantedAt, by: r.by })), except: rec.except.map((p) => ({ ...p })), ...(rec.unknown ? { unknown: true } : {}), ...(rec.places ? { team: true } : {}), resolved: resolved && RESOLVED_MODES.includes(resolved.mode) ? { mode: resolved.mode, why: resolved.why || null } : null };
}
/** The chip's facts: how many principals, and the mode (the resolved one when auto has resolved). */
function shareSummary(record, resolved = null) {
  const rec = normRecord(record);
  return { count: rec.rows.length, mode: rec.mode, shown: rec.mode === 'auto' && resolved && resolved.mode ? resolved.mode : rec.mode };
}
/**
 * The picker (the launcher's "Share with agents" row and the window's "Share with agent…" dialog): the live agent
 * sessions and the Task Groups, each checked when the record names it. `sessions` = the active-sessions payload
 * (`{id, name, backend, backendSessionId}` — a plain shell terminal is no agent and is left out), `groups` = the
 * task store (`{id, title}`). Rows naming a principal the roster no longer has (a session that ended) come back as
 * `others` so the dialog can still show and revoke them.
 */
function pickerModel({ sessions = [], groups = [], record = null, principals = null } = {}) {
  const rec = record ? normRecord(record) : emptyRecord('');
  const chosen = new Map();
  for (const r of rec.rows) chosen.set(principalKey(r.principal), r);
  for (const p of Array.isArray(principals) ? principals : []) { const n = normPrincipal(p); if (n && !chosen.has(principalKey(n))) chosen.set(principalKey(n), { principal: n, by: 'user', grantedAt: 0 }); }
  const allRow = chosen.get(principalKey({ kind: 'everyone', id: EVERYONE_ID })) || null;
  // ALL AGENTS: its own entry (never an `other`), checked when the record names it
  const out = { everyone: { checked: !!allRow, by: allRow ? allRow.by : null }, sessions: [], groups: [], others: [], mode: rec.mode, except: rec.except.map((p) => ({ ...p })) };
  const seen = new Set([principalKey({ kind: 'everyone', id: EVERYONE_ID })]);
  for (const s of Array.isArray(sessions) ? sessions : []) {
    if (!s || !s.id || capsOf(s.backend).terminalOnly) continue;
    const key = GM.conversationKeyOf(s, s.id);   // lane grants-unify: the ONE spelling
    if (seen.has('session\u0000' + key)) continue;
    const row = chosen.get('session\u0000' + key) || chosen.get('session\u0000webui:' + s.id) || null;
    if (!row && s.early && s.early.fork) continue;   // row B-f7b2: a copy whose own conversation is not known yet is no row to pick; one the list names already is drawn, and can be taken back
    seen.add('session\u0000' + key);
    out.sessions.push({ id: s.id, key, name: cleanName(s.name) || key, hasConversation: !key.startsWith('webui:'), checked: !!row, by: row ? row.by : null });
    if (row) seen.add(principalKey(row.principal));
  }
  for (const g of Array.isArray(groups) ? groups : []) {
    if (!g || !g.id || g.archived) continue;
    const row = chosen.get('group\u0000' + g.id) || null;
    seen.add('group\u0000' + g.id);
    out.groups.push({ id: String(g.id), name: cleanName(g.title || g.name) || String(g.id), checked: !!row, by: row ? row.by : null });
  }
  for (const [k, r] of chosen) if (!seen.has(k)) out.others.push({ principal: { ...r.principal }, by: r.by, checked: true });
  out.onlyKeys = rec.rows.filter((r) => r.principal.kind === 'group' && r.principal.only === true).map((r) => `group:${r.principal.id}`);   // the chain's cure (C): the switch's stored state
  return out;
}

// ── the launcher's per-app memory (user state `desktopAppReach`, keyed like desktopAppFrame) ──
/** The share a launch proposes for an app (`{principals, mode}`; nothing remembered ⇒ hidden, auto). */
function proposalOf(map, key) {
  const v = key && map && typeof map === 'object' && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
  const principals = (v && Array.isArray(v.principals) ? v.principals : []).map(normPrincipal).filter(Boolean);
  return { principals, mode: v && MODES.includes(v.mode) ? v.mode : 'auto' };
}
/** The map after a launch with `share`: an empty auto share REMOVES the key (the map never grows by choices that change nothing). */
function setProposal(map, key, share) {
  const next = { ...(map && typeof map === 'object' ? map : {}) };
  if (!key) return next;
  const principals = (share && Array.isArray(share.principals) ? share.principals : []).map(normPrincipal).filter(Boolean).slice(0, 64);
  const mode = share && MODES.includes(share.mode) ? share.mode : 'auto';
  if (!principals.length && mode === 'auto') delete next[key]; else next[key] = { principals, mode };
  return next;
}
/** What a launch from the dialog shares: the row the user set in THIS dialog (`touched`), else what the app remembers. */
function launchShare({ touched = false, choice = null, map = null, key = null } = {}) {
  if (touched && choice) { const p = proposalOf({ k: choice }, 'k'); return p; }
  return proposalOf(map, key);
}
/**
 * What the launcher SAYS a launch will share — derived from `launchShare` itself, so the words and the click cannot
 * disagree (lane E verify, 2026-09-25 — the verifier's major: an untouched row read "Hidden from agents" while the
 * click applied the app's REMEMBERED share; the owner's D2 asks that the next launch PROPOSES it, and a proposal is
 * something the user sees before the act). `proposal` = that app's remembered share (`proposalOf(map, key)`).
 * → `{ kind: 'chosen' | 'remembered' | 'hidden', principals, mode, hidden }`: `chosen` = the row the user set in THIS
 * dialog; `remembered` = the row untouched and the app remembers a share that changes anything (principals, or a
 * mode other than auto); `hidden` = nothing will be shared and nothing is remembered.
 */
function launchSummary({ touched = false, choice = null, proposal = null, roster = null } = {}) {
  const s = launchShare({ touched, choice, map: proposal ? { k: proposal } : null, key: 'k' });
  const kind = touched && choice ? 'chosen' : (s.principals.length || s.mode !== 'auto') ? 'remembered' : 'hidden';
  return { kind, principals: roster ? principalsNow(s.principals, roster) : s.principals, mode: s.mode, hidden: !s.principals.length };
}
/**
 * Lane E verify r2 (M2): a principal the per-app memory names, read against the ROSTER the picker draws from
 * (`{sessions, groups}` — the sidebar's live list and task store) at the moment the words are drawn. The memory is
 * rewritten only when the user touches the row, so a remembered name goes stale: a session that ended, a Task Group
 * deleted (a re-created one gets a new id) or archived, a group renamed. → the same principals (ids untouched — the
 * launch applies exactly them) with `name` = a live session's / a listed group's CURRENT name, or the remembered name
 * plus `absent: 'session'` (no live agent answers to the key — the picker's "not running now") / `absent: 'group'`
 * (the store does not list the group — "not in the list now"). An empty roster ⇒ every principal absent.
 */
function principalsNow(principals, roster) {
  const live = new Map();
  for (const s of roster && Array.isArray(roster.sessions) ? roster.sessions : []) {
    if (!s || !s.id || capsOf(s.backend).terminalOnly) continue;
    for (const k of GM.conversationKeysOf(s, s.id)) if (!live.has(k)) live.set(k, s);   // lane grants-unify: the ONE spelling
  }
  const listed = new Map();
  for (const g of roster && Array.isArray(roster.groups) ? roster.groups : []) if (g && g.id && !g.archived) listed.set(String(g.id), g);
  return (Array.isArray(principals) ? principals : []).map((p) => {
    if (!p || typeof p !== 'object') return p;
    if (p.kind === 'everyone') return { kind: 'everyone', id: EVERYONE_ID };   // every conversation — never "absent"
    if (p.kind === 'session') { const s = live.get(p.id); return s ? { ...p, name: cleanName(s.name) || p.name || p.id } : { ...p, absent: 'session' }; }
    const g = listed.get(String(p.id));
    return g ? { ...p, name: cleanName(g.title || g.name) || String(p.id) } : { ...p, absent: 'group' };
  });
}
/**
 * Lane E verify r3 (F5): does a written row reach anybody NOW — the launch audit's count and the share view's per-row
 * word. `hits` = the live sessions found answering to the row, `unreadable` = the live sessions whose Task Group
 * membership could not be READ (the store threw). A row with a hit is `matched`; a row that found nobody while a read
 * threw is `undecided` (a group row may reach exactly the session the store could not answer for — the r2 engine
 * folded the fault into "no groups" and counted the very group it could not read as nobody's); a row that found nobody
 * with every read answered is `unmatched`. A session row reads no store, so it is never undecided.
 */
const REACHED_STATES = Object.freeze(['matched', 'unmatched', 'undecided']);
function reachedState({ hits = 0, unreadable = 0 } = {}) {
  const h = Number(hits) > 0 ? Number(hits) : 0, u = Number(unreadable) > 0 ? Number(unreadable) : 0;
  return h > 0 ? 'matched' : u > 0 ? 'undecided' : 'unmatched';
}
/** The launch audit's two counts over the rows' states (`matched` counts in neither). An unknown state THROWS. */
function launchCounts(states) {
  const out = { unmatched: 0, undecided: 0 };
  for (const st of Array.isArray(states) ? states : []) {
    if (!REACHED_STATES.includes(st)) throw new Error(`window-reach: unknown reached state ${JSON.stringify(st)}`);
    if (st !== 'matched') out[st]++;
  }
  return out;
}
/** How many apps of the per-app memory remember a share that changes anything (the untouched row's words). */
function rememberedCount(map) {
  if (!map || typeof map !== 'object') return 0;
  let n = 0;
  for (const k of Object.keys(map)) { const p = proposalOf(map, k); if (p.principals.length || p.mode !== 'auto') n++; }
  return n;
}
/** A launch body's `share` validated (the route's view): `{principals, mode}` or a refusal. */
function normShare(share) {
  if (share == null) return { ok: true, share: null };
  if (typeof share !== 'object') return refuse('bad_principal', 'share is {principals: [...], mode}');
  const list = Array.isArray(share.principals) ? share.principals : [];
  const principals = [];
  for (const p of list.slice(0, 64)) {
    // a session may be named by its LIVE id too (the engine resolves it to its durable key when it applies the share)
    const n = normPrincipal(p) || (p && p.kind === 'session' && /^[A-Za-z0-9._-]{1,120}$/.test(String(p.id == null ? '' : p.id)) ? { kind: 'session', id: String(p.id), ...(cleanName(p.name) ? { name: cleanName(p.name) } : {}) } : null);
    if (!n) return refuse('bad_principal', `${JSON.stringify(p).slice(0, 80)} is not a principal`);
    principals.push(n);
  }
  const mode = share.mode == null ? 'auto' : share.mode;
  if (!MODES.includes(mode)) return refuse('bad_mode', `the share mode is one of ${MODES.join(' | ')}`);
  return { ok: true, share: { principals, mode } };
}

module.exports = {
  pointOnDisplay,
  unshownFrames, windowOfNode, // lane window-dialog-member
  corralFits, // lane window-frames
  LEVELS, RANK, PRINCIPAL_KINDS, EVERYONE_ID, GRANT_ORIGINS, MODES, RESOLVED_MODES, REFUSALS, refuse, PIXELS_SENTENCE, NOT_EXPOSED_SENTENCE, REACH_UNREADABLE_SENTENCE, REACH_UNREAD_BOUND_SENTENCE, EXCEPTED_SENTENCE, NOTE_MAX, CONTAINER_ROLES, TREE_VERBS,
  standsFor, byRecord, byLocks, locksThere, openIn, opensThere, holdsOpen, saysFor, nobodyOf, goneOn, windowNames, idOk, answeredIn, headOf, // row B-0848: src/window-standing.js hands them on
  sessionKeyOf, callerKeys, normPrincipal, principalKey, sessionKeyNow,
  emptyRecord, normRecord, recordOfRows, rowOfRecord, setExcept, setOnly, grant, revoke, setMode, openerGrant, reachFor, lineageOfReach, isExposed,
  usableNodes, resolveMode, REASON_MAX, verbGate, launchModeVerdict,
  pixelPlan, visibilityVerdict, mapPoint,
  requestText, viewOf, shareSummary, pickerModel, proposalOf, setProposal, launchShare, launchSummary, principalsNow, rememberedCount, normShare,
  REACHED_STATES, reachedState, launchCounts,
};
