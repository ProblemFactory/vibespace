'use strict';
/**
 * THE LIVE VIEW'S DECISIONS — PURE (imports nothing; CJS so the server bridge
 * AND the browser bundle carry the same rules, like task-color-seq.js).
 * docs/design-agent-browser-v2.md §4.2 (transport), §4.4 (the window), §3.7
 * (one bound pane + a switcher strip), phase P2.
 *
 * WHAT IS DECIDED HERE, and why it is not in the bridge:
 *   · WHICH browser a live view of a session shows (`streamTargetFor`): the
 *     attachment a handle names, else the set's default, else its only member,
 *     else the FIRST one (a view is not a command — §3.7's `profile_required`
 *     refusal is for commands, a window that refused to open would be a
 *     silent failure of a user act), else the session's own ephemeral browser
 *     (P0's four variables), else a typed `no-browser`.
 *   · The upstream message CLASS: `frame` is LATEST-WINS, everything else is
 *     ORDERED (measured shapes: scripts/fixtures/browser-stream/session-0.32.0.json
 *     — status / tabs / frame / command / result; no `seq` on 0.32.0).
 *   · What a VIEWER may send upstream (`viewerMessageVerdict`): `config` is
 *     per-viewer and AGGREGATED (the max across viewers goes upstream, §4.2),
 *     `ack` is consumed by the bridge's own pacing, `input_*` is forwarded ONLY
 *     from the viewer holding the user side of the lease — in P2 nobody does
 *     (Watch mode), so every input is refused with the typed `watch-mode` code
 *     an agent or a UI can read without guessing (the `tab_gone` rule).
 *   · Backpressure (`backpressureVerdict`): the VNC bridge's numbers verbatim —
 *     pause the upstream side above 8 MiB buffered on ANY viewer, resume once
 *     EVERY viewer is under 1 MiB (a fast framebuffer and a slow client is a
 *     memory bomb, learned the hard way on /api/vnc). Per viewer, a frame is
 *     also DROPPED while that viewer is over the high-water mark (`frameGate`),
 *     so one slow tab never stalls the picture for the others.
 *   · DPI (`drawnRect` + `pointerToDevice`): the desktop window's lesson
 *     (inc-mtdrm922) — never mix viewport px with layout px. Both inputs here
 *     are VIEWPORT px (clientX/Y and getBoundingClientRect), so the mapping
 *     holds at every body zoom; the container still counter-zooms the picture
 *     to NET zoom 1 (vnc-view rule) so the JPEG maps ~1:1 to device pixels.
 *   · GEOMETRY (`frameGeometry`, lane J — inc-muhgv0fb-9i4u "接管浏览器的时候
 *     鼠标操作位置不对"): TWO sizes, never one. The PICTURE is the JPEG as
 *     decoded (its natural size — what object-fit: contain letterboxes); the
 *     PAGE is the CSS viewport every input record is in (CDP Input.* x/y).
 *     Measured on 0.32.0: a frame's `metadata.deviceWidth/Height` and the
 *     status' `viewportWidth/Height` are the stream server's CONFIGURED
 *     1280×720 (timestamp 0 — synthesized), never the page: headless shows a
 *     1280×577 page in a 1280×577 JPEG, a headed window a 1265×1277 page
 *     DOWNSCALED into a 713×720 JPEG (Chrome's own screencast metadata said
 *     1265×1277 — the upstream overwrote it). So the page size is the page's
 *     own reading (the bridge's `viewport` record — CDP layout metrics) when
 *     it fits the picture, else the metadata when IT fits, else the picture
 *     1:1; the letterbox is always the picture's.
 *   · ALIGNMENT (lane J r2 — the study's "dark bands above and below, a third
 *     of the pane"): the live view draws the picture TOP-aligned (object-fit:
 *     contain; object-position: 50% 0 — `LIVE_ALIGN`), so a picture narrower in
 *     aspect than its pane fills the width and every spare pixel sits BELOW it.
 *     `drawnRect`/`pointerToDevice`/`deviceToViewport` take `align` so the
 *     pointer, the agent cursor, the user's cursor and the click ripple share
 *     the one placement the CSS renders (a centred-maths reader over a
 *     top-aligned picture would be the lane J bug again, vertically).
 *   · TEXT (lane J r2; lane live-input 2026-09-27 — "我似乎无法从外面复制文本进入那个
 *     浏览器" / "中文输入法也不 work"): pasted / IME-composed text reaches the page
 *     as the stream server's `input_keyboard` `char` records (the eventType is
 *     handed to CDP Input.dispatchKeyEvent verbatim, 0.38.1). MEASURED on the
 *     agent's own Chromium 151 (and Chrome 153): a `char` (or a keyDown) whose
 *     text is 4 UTF-16 units or more is REFUSED — `-32602 Invalid 'text'
 *     parameter` (Blink's WebKeyboardEvent text cap, 4 incl. the terminator) —
 *     and the stream server swallows the refusal, so every paste ≥ 4 units and
 *     every IME commit ≥ 4 units landed NOTHING while the bar said "sent".
 *     `textChunks` cuts text into chunks of ≤ `CHAR_TEXT_MAX_UNITS` (3) units on
 *     code points, with the control-character rules measured on the same build
 *     (a `char` that STARTS with a tab inserts the tab and drops the rest; a
 *     `char` that is only "\n" inserts nothing — so a tab ends its chunk and a
 *     line break never travels alone). The chunks stay on the stream: the ONE
 *     ordered channel the user's keys and clicks take (a text sent beside it — a
 *     direct `Input.insertText` — was MEASURED to land between the first and the
 *     second of 20 keys queued before it on a busy page). The viewer sends ONE
 *     `input_text` record per act; the bridge chunks it (src/server/browser-stream.js).
 * Gate: scripts/test-browser-live.mjs (heavy — the bridge over a fake upstream
 * speaking the fixture's shapes, then headless chrome).
 */

const STREAM_PATH = '/api/browser/stream';
/** The VNC bridge's discipline, verbatim (server.js bridgeVncSocket). */
const BACKPRESSURE = Object.freeze({ pauseAbove: 8 * 1024 * 1024, resumeBelow: 1024 * 1024 });
const MAX_FPS_DEFAULT = 15;
const MAX_FPS_CAP = 60;
/** Upstream record types the bridge understands (fixture-measured + the
 *  documented `url` / `console`). Anything else is relayed as ORDERED —
 *  a newer upstream must not be silenced by an old bridge. */
const UPSTREAM_TYPES = Object.freeze(['status', 'tabs', 'url', 'console', 'frame', 'command', 'result']);
/** Ordered records whose LAST value a late-joining viewer needs at once. */
const REPLAYED_TYPES = Object.freeze(['status', 'tabs', 'url']);
/** The three modes of §4.3 — Watch (nobody holds the input side), Take over
 *  (a viewer holds it), Hand back (a transition, never a resting state). */
const MODES = Object.freeze(['watch', 'takeover', 'handback']);
const VIEWER_INPUT_TYPES = Object.freeze(['input_mouse', 'input_keyboard', 'input_touch', 'input_text']); // lane live-input: `input_text` {text} = one paste / one IME commit — the BRIDGE cuts it into ≤3-unit `char` records (never forwarded as-is)
/** P3 (§4.3): the viewer verbs that change WHO drives, and the answer to a
 *  pending `--confirm-actions` card. None is forwarded upstream as-is. */
const VIEWER_CONTROL_TYPES = Object.freeze(['takeover', 'handback', 'confirm', 'pass', 'claim']); // + lane P verify: `pass` {to} = the holder hands its controls to another view of the same browser (a fold-back)
/** lane S4 (naive study 2): the VIEW verbs — `fit` {width, height, dpr, visible, force} = this viewer's pane (the bridge
 *  sizes the page to the ruling pane, src/browser-fit.js), `refresh` = "I have no picture of this page — send a fresh
 *  one". Answered by the bridge, never forwarded; any viewer may send them (a watcher's pane counts too). */
const VIEWER_VIEW_TYPES = Object.freeze(['fit', 'refresh', 'watch-tab']); // lane browser-windows (U3): `watch-tab` {targetId|null} = show THIS viewer another tab of the conversation's (null = follow the agent's again) — never the agent's tab moved
/** CDP's modifier bitmask, the one the stream server expects (measured off
 *  the dashboard's own bundle: alt 1, ctrl 2, meta 4, shift 8). */
const KEY_MODIFIERS = Object.freeze({ alt: 1, ctrl: 2, meta: 4, shift: 8 });
/** Where the live view draws its picture inside the pane (lane J r2): the CSS
 *  says `object-position: 50% 0` and every conversion reads THIS word. */
const LIVE_ALIGN = 'top';
/** Text a viewer may hand the page in one act (a paste, a composition): refused
 *  as a whole past `TEXT_MAX` code points (a paste of a whole document into a
 *  page is not a keystroke — say so, never trim). */
const TEXT_MAX = 20000;
/** lane live-input (MEASURED 2026-09-27, Chromium 151.0.7922.34 + Chrome 153.0.8010.47, scripts/test-browser-live-input.mjs
 *  ① pins it on the real binary): CDP `Input.dispatchKeyEvent` accepts a `char` / `keyDown` text of at most 3 UTF-16
 *  units — "ab", "你好", "😀", "abc" ok; "abcd", "你好世界", "😀😀", "hello world" → -32602 Invalid 'text' parameter. */
const CHAR_TEXT_MAX_UNITS = 3;

const sessionNameFor = (key) => 'vs-' + String(key || '');
/** Lane H (2026-09-25): the reserved `profileRef` that names the session's OWN
 *  ephemeral browser whatever its attachments are — the auto-opened live view
 *  of an ephemeral that just started and the action-trace recorder's tap on it
 *  ask for THAT browser, never "the default pane" (a conversation that used its
 *  ephemeral and later attached a profile would otherwise be shown — and
 *  traced under the `ephemeral` scope — on the attachment). Not an alias: an
 *  alias starts with [a-z0-9] (browser-profiles ALIAS_RE), so no handle can
 *  ever spell it. */
const EPHEMERAL_REF = '~ephemeral';
/** Naive study 2 (finding 4, 2026-09-25): the reserved TAP ref of a SUB-AGENT's (child) managed ephemeral browser —
 *  `~child:bk-<8 hex>.<n>` (browser-profiles CHILD_KEY_RE; '~' is never an alias). The action-trace recorder taps a
 *  helper's browser with it (the helpers' "Browser actions" rows said "no recorded actions" — nobody was viewing);
 *  no live view is ever bound to it (a viewer's request carries no child pairs and is refused `no-browser`). */
const CHILD_REF_PREFIX = '~child:';
const CHILD_KEY_RE = /^bk-[0-9a-f]{8}\.\d{1,4}$/;
function childRefFor(childKey) { return CHILD_REF_PREFIX + String(childKey || ''); }
/** The child key a `~child:` ref names — only a well-formed child OF `browserKey` (null otherwise). */
function childKeyOfRef(ref, browserKey = null) {
  const r = String(ref || '');
  if (!r.startsWith(CHILD_REF_PREFIX)) return null;
  const k = r.slice(CHILD_REF_PREFIX.length);
  if (!CHILD_KEY_RE.test(k)) return null;
  if (browserKey != null && k.slice(0, k.indexOf('.')) !== String(browserKey)) return null;
  return k;
}
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** 'frame' (latest-wins) | 'ordered' | 'invalid' (not an object with a type). */
function classifyUpstream(msg) {
  if (!isObj(msg) || typeof msg.type !== 'string') return 'invalid';
  return msg.type === 'frame' ? 'frame' : 'ordered';
}

/** The CLI's `stream status --json` / `stream enable --json` answer → one
 *  verdict. Measured 0.32.0 shapes: `{success, data:{enabled, connected, port,
 *  screencasting}}`; an `enable` on an enabled session is `{success:false,
 *  error:'Streaming is already enabled…'}` (exit 1) — NOT a failure of the
 *  stream; a launch failure is `{success:false, error:'Chrome exited early…'}`. */
function parseStreamStatus(json) {
  if (!isObj(json)) return { ok: false, enabled: false, port: null, alreadyEnabled: false, error: 'no JSON answer' };
  const d = isObj(json.data) ? json.data : null;
  const err = typeof json.error === 'string' ? json.error : null;
  if (json.success === false || (!d && err)) {
    const already = !!err && /already enabled/i.test(err);
    return { ok: already, enabled: already, port: null, alreadyEnabled: already, error: already ? null : (err || 'stream command failed') };
  }
  const port = d && Number.isInteger(d.port) && d.port > 0 && d.port < 65536 ? d.port : null;
  const enabled = !!(d && d.enabled !== false && port);
  return { ok: !!d, enabled, port, alreadyEnabled: false, connected: !!(d && d.connected), screencasting: !!(d && d.screencasting), error: d ? null : 'no data' };
}

/** After a status: 'ready' (a port to bridge) | 'enable' (the CLI must be
 *  asked to enable it) | 'failed' (with the reason). */
function streamPlan(status) {
  if (!status || !status.ok) return { step: 'failed', why: (status && status.error) || 'no status' };
  if (status.enabled && status.port) return { step: 'ready', port: status.port };
  return { step: 'enable', why: 'streaming is disabled for this session' };
}

/** The Origin the bridge presents upstream: a loopback one (measured accepted;
 *  a foreign one is 403 before the upgrade, an absent one is also accepted —
 *  the documented rule is loopback, so that is what we send). */
function originHeaderFor(port) { return `http://127.0.0.1:${Number(port) || 0}`; }

/**
 * WHICH browser a live view of this session shows (§3.7 "one bound pane plus a
 * switcher strip"). `set` is the keeper's attachment-set view
 * (browser-profiles.attachmentsFor), `profileRef` a handle / profile id / '' /
 * EPHEMERAL_REF (the session's own ephemeral browser, never an attachment).
 * Answers a typed target or a typed refusal — never throws.
 *   { ok:true, kind:'attachment', profileId, alias, label, isDefault, chosen:'named'|'default'|'only'|'first', ns, sessionName, dir }
 *   { ok:true, kind:'ephemeral', ns, sessionName, envPairs }
 *   { ok:true, kind:'child', handle, ns:'vs-<handle>', sessionName }   MULTIVIEW §4: a helper's browser (no pairs — the keeper's record has them)
 *   { ok:false, code:'not_attached'|'no-browser'|'no-key', error, handles }
 * `profileRef` may also be EPHEMERAL_REF (the session's own browser, asked for
 * by name beside its attachments) or a child handle the set lists. Every ok
 * target carries `ref` = what a strip tab names it by.
 */
function streamTargetFor({ browserKey, set = null, profileRef = '', envPairs = null, profiles = [], childPairs = null } = {}) {
  const bk = String(browserKey || '');
  // B-f7ab: a view never starts a browser (nor mints a key) — the agent's first browser command gets this session one
  if (!bk) return { ok: false, code: 'no-key', error: 'this session has no browser yet — its first browser command gets one; nothing to view', handles: [] };
  // naive study 2 (finding 4): a sub-agent's ephemeral browser — only with ITS pairs (the keeper's, handed by the recorder's tap)
  if (String(profileRef || '').startsWith(CHILD_REF_PREFIX)) {
    const ck = childKeyOfRef(profileRef, bk);
    const cp = Array.isArray(childPairs) ? childPairs.filter((x) => typeof x === 'string' && /^AGENT_BROWSER_[A-Z_]+=/.test(x)) : [];
    if (!ck) return { ok: false, code: 'not_attached', error: `${JSON.stringify(String(profileRef))} is not a sub-agent browser of this session`, handles: [] };
    if (!cp.length) return { ok: false, code: 'no-browser', error: `the sub-agent browser ${ck} is not running here — nothing to view`, handles: [] };
    return { ok: true, kind: 'ephemeral', child: true, browserKey: ck, profileId: null, alias: null, label: null, isDefault: false, chosen: 'child', ns: sessionNameFor(ck), sessionName: sessionNameFor(ck), envPairs: cp };
  }
  const atts = (set && Array.isArray(set.attachments)) ? set.attachments : [];
  const handles = atts.map((a) => a.alias + (a.isDefault ? ' [default]' : ''));
  const byId = (id) => (profiles || []).find((p) => p && p.id === id) || null;
  const mk = (a, chosen) => {
    const p = byId(a.profileId);
    return { ok: true, kind: 'attachment', ref: a.profileId, profileId: a.profileId, alias: a.alias, label: a.label || (p ? p.label : a.profileId), isDefault: !!a.isDefault, chosen, ns: sessionNameFor(a.profileId), sessionName: sessionNameFor(bk), dir: p ? p.dir : (a.dir || null) };
  };
  const ref = String(profileRef || '').trim();
  const pairs = Array.isArray(envPairs) ? envPairs.filter((s) => typeof s === 'string' && /^AGENT_BROWSER_[A-Z_]+=/.test(s)) : [];
  const ephemeral = (chosen) => (pairs.length
    ? { ok: true, kind: 'ephemeral', ref: EPHEMERAL_REF, profileId: null, alias: null, label: null, isDefault: false, chosen, ns: sessionNameFor(bk), sessionName: sessionNameFor(bk), envPairs: pairs }
    : { ok: false, code: 'no-browser', error: 'this session has no browser of its own (browser isolation is off for it, or it runs on another machine) — nothing to view', handles });
  // MULTIVIEW (design-browser-multiview §2): the session's OWN browser by name
  // (a strip tab / a pop-out asks for it beside its attachments)
  if (ref === EPHEMERAL_REF) return ephemeral('named');
  // MULTIVIEW §4 (B-89d0): a HELPER's browser — a child handle this set lists.
  // The target carries NO pairs: the bridge asks the keeper for THAT child's
  // own recorded pairs, never the parent's (which name the parent's browser).
  if (ref && CHILD_HANDLE_RE.test(ref)) {
    const kids = (set && Array.isArray(set.children)) ? set.children : [];
    if (kids.some((c) => c && c.handle === ref)) return { ok: true, kind: 'child', ref, handle: ref, profileId: null, alias: null, label: null, isDefault: false, chosen: 'named', ns: sessionNameFor(ref), sessionName: sessionNameFor(ref) };
  }
  if (ref) {
    const a = atts.find((x) => x.alias === ref) || atts.find((x) => x.profileId === ref);
    if (!a) return { ok: false, code: 'not_attached', error: `this session is not attached to ${JSON.stringify(ref)}${handles.length ? ' — its attachments: ' + handles.join(', ') : ''}`, handles };
    return mk(a, 'named');
  }
  const def = atts.find((x) => x.isDefault);
  if (def) return mk(def, 'default');
  if (atts.length === 1) return mk(atts[0], 'only');
  if (atts.length > 1) return mk(atts[0], 'first');
  return ephemeral('ephemeral');
}

/**
 * BROWSE YOURSELF (B-6ae8): the target of the USER's own browsing window (`?browse=hu-<hex>`) — the profile's browser,
 * the human session's own stream server (`vs-hu-<hex>` in the profile's namespace, over the keeper browser's RAW CDP url;
 * never mediated), keyed `human:<key>` on the bridge. The key and the profile are the keeper's holder row's (a stale key
 * is refused by the keeper before this). → a typed target or a typed refusal.
 */
function humanTarget({ key = '', profileId = '', label = null } = {}) {
  const k = String(key || ''), pid = String(profileId || '');
  if (!/^hu-[0-9a-f]{8}$/.test(k) || pid !== 'bp-' + k.slice(3)) return { ok: false, code: 'bad-request', error: 'not a browsing window of yours', handles: [] };
  return { ok: true, kind: 'human', ref: pid, key: k, profileId: pid, alias: null, label: label ? String(label) : null, isDefault: false, chosen: 'human', ns: sessionNameFor(pid), sessionName: sessionNameFor(k) };
}

/** Row B-98ea unit 2b (主开发 r8725): the target of A's own watch of a LINKED VibeSpace's holder — the profile's browser as that
 *  holder's lease sees it (an attachment of the profile, keyed by the holder's key, never a session of this VibeSpace). → a target
 *  the keeper's streamPortFor reads as an attachment (`holder: true` beside it), or a refusal. */
function holderTarget({ holderKey = '', profileId = '', label = null, dir = null } = {}) {
  const k = String(holderKey || ''), pid = String(profileId || '');
  if (!/^bk-[0-9a-f]{8}$/.test(k) || !/^bp-[0-9a-f]{8}$/.test(pid)) return { ok: false, code: 'bad-request', error: 'not a linked holder of a profile here', handles: [] };
  return { ok: true, kind: 'attachment', holder: true, holderKey: k, browserKey: k, ref: pid, profileId: pid, alias: null, label: label ? String(label) : null, isDefault: false, chosen: 'holder', ns: sessionNameFor(pid), sessionName: sessionNameFor(k), dir: dir || null };
}

/** `['K=V', …]` → `{K: V}` (the P0 spawn pairs, for one CLI call). */
function pairsToEnv(pairs) {
  const out = {};
  for (const s of pairs || []) { const i = String(s).indexOf('='); if (i > 0) out[s.slice(0, i)] = s.slice(i + 1); }
  return out;
}

/** A viewer's `config` → its clamped per-viewer fps (0 = uncapped ⇒ the cap). */
function clampFps(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return MAX_FPS_DEFAULT;
  if (n === 0) return MAX_FPS_CAP;
  return Math.max(1, Math.min(MAX_FPS_CAP, Math.round(n)));
}
/** The ONE maxFps sent upstream: the MAX across viewers (§4.2) — each viewer
 *  is then served at its own rate by `frameGate`. No viewers ⇒ the default. */
function maxFpsAcross(viewers) {
  let m = 0;
  for (const v of viewers || []) m = Math.max(m, clampFps(v && v.maxFps !== undefined ? v.maxFps : MAX_FPS_DEFAULT));
  return m || MAX_FPS_DEFAULT;
}

/**
 * What a VIEWER's message means to the bridge. Returns
 *   { kind:'config', maxFps }            — per-viewer; forward:false (aggregated)
 *   { kind:'ack', seq }                  — consumed by the bridge's pacing; forward:false
 *   { kind:'input', forward:boolean, refusal? } — forwarded only from the lease's input holder
 *   { kind:'ping' }                      — answered locally
 *   { kind:'unknown', refusal }          — typed, never silently dropped
 */
function viewerMessageVerdict(msg, { holder = null, viewerId = null, mode = 'watch' } = {}) {
  if (!isObj(msg) || typeof msg.type !== 'string') return { kind: 'unknown', forward: false, refusal: { type: 'refused', code: 'bad-message', error: 'a message is a JSON object with a string `type`' } };
  const t = msg.type;
  if (t === 'config') return { kind: 'config', forward: false, maxFps: msg.maxFps === undefined ? undefined : clampFps(msg.maxFps) };
  if (t === 'ack') return { kind: 'ack', forward: false, seq: Number(msg.seq) || 0 };
  if (t === 'ping') return { kind: 'ping', forward: false };
  if (VIEWER_INPUT_TYPES.includes(t)) {
    // lane live-input: a key record the browser would refuse (its text past the measured cap) is refused HERE, by name —
    // a direct lease's receipt is only the stream write, so Chrome's -32602 would otherwise be a silent loss again
    if (t === 'input_keyboard' && typeof msg.text === 'string' && msg.text.length > CHAR_TEXT_MAX_UNITS) return { kind: 'input', forward: false, refusal: { type: 'refused', code: 'text_too_long', error: `a key record carries at most ${CHAR_TEXT_MAX_UNITS} UTF-16 units of text (the browser refuses more) — text goes as one input_text record` } };
    if (t === 'input_text') {
      const tv = textChunks(typeof msg.text === 'string' ? msg.text : '');
      if (!tv.ok) return { kind: 'input', text: true, forward: false, refusal: { type: 'refused', code: tv.code, error: tv.error } };
    }
    const may = mode === 'takeover' && holder !== null && holder === viewerId;
    if (t === 'input_text') return may ? { kind: 'input', text: true, forward: true }
      : { kind: 'input', text: true, forward: false, refusal: { type: 'refused', code: 'watch-mode', error: mode === 'takeover' ? 'another viewer holds the controls — the lease\'s input side is theirs' : 'the view is in Watch mode: the agent is driving; take over to send input', holder: holder || null, mode } };
    return may ? { kind: 'input', forward: true }
      : { kind: 'input', forward: false, refusal: { type: 'refused', code: 'watch-mode', error: mode === 'takeover' ? 'another viewer holds the controls — the lease\'s input side is theirs' : 'the view is in Watch mode: the agent is driving; take over to send input', holder: holder || null, mode } };
  }
  // P3 (§4.3): the control verbs are decided by the keeper (the bridge asks
  // it), never forwarded; `confirm` carries the id and the decision.
  if (t === 'takeover') return { kind: 'takeover', forward: false };
  // r6 A-F9: `expectWakes` = the count the Hand back control showed (checked by the keeper; absent = not checked)
  if (t === 'handback') return { kind: 'handback', forward: false, ...(Number.isInteger(msg.expectWakes) ? { expectWakes: msg.expectWakes } : {}) };
  // r6 A-F8: `shown` = the digest of what the card showed (a Confirm without it is refused by the keeper's gate)
  if (t === 'confirm') return { kind: 'confirm', forward: false, id: typeof msg.id === 'string' ? msg.id.slice(0, 80) : '', decision: msg.decision === 'deny' ? 'deny' : 'confirm', shown: typeof msg.shown === 'string' ? msg.shown.slice(0, 40) : null };
  if (t === 'pass') return { kind: 'pass', forward: false, to: Number.isInteger(msg.to) ? msg.to : (typeof msg.to === 'string' && msg.to ? msg.to.slice(0, 40) : null) };
  // BROWSE YOURSELF (B-6ae8, Q6): "Continue here" — a viewer of the user's OWN browsing window takes the controls from the
  // user's other live window (the receiver-initiated pass: one holder always; the bridge allows it on a human relay only)
  if (t === 'claim') return { kind: 'claim', forward: false };
  // lane browser-windows (U3): a WATCHING viewer's tab chip moves its VIEW, never the agent's tab (the bridge judges whose)
  if (t === 'watch-tab') { const id = typeof msg.targetId === 'string' && /^[0-9A-Fa-f]{32}$/.test(msg.targetId) ? msg.targetId.toUpperCase() : null; return { kind: 'watch-tab', forward: false, targetId: id }; }
  // lane S4: the view verbs (the bridge sanitizes a `fit` report with src/browser-fit.js fitReport)
  if (t === 'fit') return { kind: 'fit', forward: false };
  if (t === 'refresh') return { kind: 'refresh', forward: false };
  // lane browser-resume C (§3.9, the owner's ruling 3): the tab row's switch / ✕ — decided by the keeper (src/browser-tabs.js
  // userTabVerdict over facts it re-reads), never forwarded; a CDP target id only (the row never names a tab by `t<N>`)
  if (t === 'tab-act') {
    const act = msg.act === 'switch' || msg.act === 'close' || msg.act === 'stop' ? msg.act : null;   // ui-needs-a-button: + the person's stop
    const id = typeof msg.targetId === 'string' && /^[0-9A-Fa-f]{32}$/.test(msg.targetId) ? msg.targetId.toUpperCase() : null;
    const rid = Number.isInteger(msg.rid) ? msg.rid : null;
    if (!act || !id) return { kind: 'tab-act', forward: false, refusal: { type: 'tab-ack', ok: false, rid, act: act || null, targetId: id, code: 'bad-request', error: 'a tab act is {act: switch | close | stop, targetId: <a CDP target id>}' } };
    return { kind: 'tab-act', forward: false, act, targetId: id, rid };
  }
  return { kind: 'unknown', forward: false, refusal: { type: 'refused', code: 'unknown-type', error: `unknown message type ${JSON.stringify(t).slice(0, 40)}` } };
}

// ── lane S2 (naive study 2 T4): EVERY INPUT HAS A RECEIPT ──
/**
 * "Typed input during a takeover was not delivered — side pane, floating window, keyboard box — and nothing said so,
 * while the bar read 'You are driving · Typing goes to the browser'." Measured on agent-browser 0.38.1: the stream
 * server answers NOTHING for an input record (its status / tabs / frame / command / result records never mention one),
 * so a view cannot learn from upstream silence whether its click landed. The BRIDGE answers instead: a viewer record
 * carrying `rid` gets `{type:'input-receipt', rid, ok, via, code?, error?}` — `via:'browser'` = the browser's own
 * reply to the `Input.*` call (a mediated lease: the mediator saw it), `via:'stream'` = written to an open stream
 * server (a direct lease: as far as the bridge can see), a refusal (watch mode, no upstream, a write that failed) =
 * ok:false with its code. A record whose receipt has not come in `INPUT_RECEIPT_MS` counts as NOT DELIVERED.
 * The book below is the view's arithmetic: `failing` = the LAST settled receipt failed (a later success clears it).
 */
const INPUT_RECEIPT_MS = 1500;
function receiptBook() { return { next: 1, pending: new Map(), deadlines: new Map(), delivered: 0, failed: 0, failing: null, via: null, last: null }; }
/** A record is about to be sent: its `rid`. lane live-input: `ms` = this record's own wait (a text act of many chunks
 *  on a mediated lease is answered after its LAST chunk — `textReceiptMs`). */
function noteInputSent(book, now, { ms = null } = {}) { const rid = book.next++; book.pending.set(rid, Number(now) || 0); if (Number(ms) > 0) { if (!book.deadlines) book.deadlines = new Map(); book.deadlines.set(rid, Number(ms)); } return rid; }
/** The bridge's receipt for `rid` (a duplicate / unknown one changes nothing). lane live-input: a text act's receipt
 *  carries `landed` (code points that reached the page before a refusal) and `dropped` (a lone final line break). */
function noteInputReceipt(book, { rid, ok, via = null, code = null, error = null, landed = null, dropped = null } = {}) {
  if (!book.pending.has(rid)) return false;
  book.pending.delete(rid); if (book.deadlines) book.deadlines.delete(rid);
  book.last = { rid, ok: !!ok, landed: Number.isFinite(Number(landed)) && landed !== null ? Number(landed) : null, dropped: Number(dropped) || 0 };
  if (ok) { book.delivered++; book.failing = null; book.via = via === 'browser' || via === 'stream' ? via : null; } // verify r3 (r2 F3): the bar's words follow what the last delivered receipt PROVED (via)
  else { book.failed++; book.failing = { code: code || 'refused', error: error || null, landed: book.last.landed }; }
  return true;
}
/** Receipts that never came: settled as NOT DELIVERED (`no_answer`). Returns how many expired. */
function sweepInputReceipts(book, now, { ms = INPUT_RECEIPT_MS } = {}) {
  let n = 0;
  for (const [rid, at] of [...book.pending]) { const own = book.deadlines && book.deadlines.get(rid); if ((Number(now) || 0) - at > (own || ms)) { book.pending.delete(rid); if (book.deadlines) book.deadlines.delete(rid); book.failed++; n++; book.failing = { code: 'no_answer', error: null }; } }
  return n;
}
const TEXT_RECORD_MS = 10; // …the pace a record of a text act is given
/** lane live-input: how long a text act of `chunks` records may take to be answered — the stream server dispatches one
 *  record after the other (MEASURED 0.38.1: 20 000 characters = 6 667 records in 3.6 s on a quiet page, a page that
 *  works on every keystroke far slower), so the wait grows with the act: the base + 10 ms a record, at most 2 min. */
function textReceiptMs(chunks) { return Math.min(120000, INPUT_RECEIPT_MS + TEXT_RECORD_MS * Math.max(0, Number(chunks) || 0)); }
/** row B-b134 (主开发 r16008 (a)): WHEN WHAT WAS HANDED TO A DIRECT LEASE's STREAM HAS LANDED — nobody answers there, so it is counted: a record
 *  now, a piece of a text TEXT_LAND_MS after the one before it. That is the pace measured above (0.54 ms a piece) with a margin of between
 *  three and four; never the receipt's 10 ms, which is a patience: a paste of 4 500 characters would hold a move of the view for 15 s. And
 *  never later than TEXT_LAND_MAX_MS from now, however much was pasted. A page slower than the margin may still be typing when the view moves. */
const TEXT_LAND_MS = 2, TEXT_LAND_MAX_MS = 15000;
function landedBy(landAt, now, { text = false } = {}) { return Math.min(Math.max(Number(landAt) || 0, now) + (text ? TEXT_LAND_MS : 0), now + TEXT_LAND_MAX_MS); }
/** Strip the view's `rid` off a record before it goes upstream (the stream server gets its own shape only). */
function withoutRid(msg) { if (!isObj(msg) || msg.rid === undefined) return msg; const { rid, ...rest } = msg; return rest; }

// ── VERIFY S2 r3 (2026-09-26): A TAKEOVER IS ANCHORED TO THE TAB IT BEGAN ON ──
/**
 * Measured on agent-browser 0.38.1 (verify r2 F2 + r3): while the user drives, the agent's raw `agent-browser tab <n>` on
 * the mediated url is NOT stopped by the CDP fence — the daemon carries the switch on `Target.setAutoAttach` + a
 * screencast restart, flips its `tabs` record and dispatches the user's next inputs on the tab IT chose; refusing
 * `Page.bringToFront` there leaves that tab hidden (no frames, mouse input never answered, the stream dead after the
 * handback). So the switch is refused where it is seen: the bridge remembers the tab a takeover began on, and a `tabs`
 * record naming another active tab AFTER the takeover's first second marks the takeover SWITCHED — the user's inputs are
 * then answered `tab_switched` (never forwarded to the agent's tab) until they hand back and take over again (consent
 * to drive what is now on show). Within the first second the record is the in-flight switch that raced the takeover
 * (measured: the daemon's `tabs` record lands 11–45 ms after its switch, ahead of its first dispatch) and re-anchors
 * silently; a record naming no tab (an older stream server) judges nothing; the anchor's own tab coming back clears the mark.
 *
 * THE GRACE IS A MEASURED CONSTANT (verify S2 r4, 2026-09-27; scripts/measure-anchor-grace.mjs — the real agent-browser
 * 0.38.1 + a real headless Chrome 153.0.8010.47 + the real mediator + the real bridge, a recording proxy stamping every CDP
 * call of the daemon, 2 × 100 alternating `tab t2` / `tab t1` switches, all 200 arrived): from the CLI's invocation to the
 * `tabs` record at the bridge — run 1 p50 10.7 / p90 13.6 / p99 15.4 / max 15.4 ms, run 2 p50 7.6 / p90 10.3 / p99 20.4 /
 * max 20.4 ms; from the daemon's `Page.bringToFront` p99 11.0 / 8.3 ms. r3's 1 s was 50× that latency — a whole second in
 * which an agent's switch was FOLLOWED (r3 F6). The grace is 3 × the worse p99 (the CLI-to-record span, the widest of the
 * measured ones): a switch the record cannot explain by latency is a switch, refused; a loaded box that stretches the record
 * past it mis-judges a takeover as switched, which the user undoes with a re-takeover (fail closed, recoverable). Re-measure
 * (the script) before changing either number; the pin in test-browser-fact ③ r4 holds the constant to the measurement.
 */
const TABS_RECORD_LATENCY_P99_MS = 20.37;
const TAKEOVER_ANCHOR_GRACE_MS = Math.ceil(3 * TABS_RECORD_LATENCY_P99_MS); // 62
function takeoverAnchor(activeTarget, now) { return { target: activeTarget == null || activeTarget === '' ? null : String(activeTarget), at: Number(now) || 0, switched: null }; }
/** row B-1202 (主开发 r7635): THE VIEW FOLLOWS THE AGENT's TAB — PURE. `agentTab` = the tab the CLI last reported (a `tab new`, a `tab <id>`,
 *  a `window new`), `fresh` = that report not judged yet, `active` = the stream's own active row (what the live view and Take over show),
 *  `takeover` + `personTab` = a person drives having chosen a tab by its chip (that choice stands until the browser is given back),
 *  `moving` = a move of the hub's in flight → {act: 'none' | 'move' | 'wait', why, consumed}: ONE judgment a report (`consumed`) — the
 *  daemon's later choices are its own, never fought; where the two rows agree nothing is sent.
 *  row B-b134 (主开发 r15565 / r15595): `born` = no report but the tab a PERSON's opening of the view, or their Take over, asks for — never
 *  while a person drives. `input` = a person's input holds the tab on show (one on its way to it; a mouse button they hold there while they
 *  drive, r15858 (c)): nothing moves before it is done, and a report is not used up. */
function followVerdict({ agentTab = null, fresh = false, active = null, takeover = false, personTab = null, moving = false, born = false, input = false } = {}) {
  const want = String(agentTab || '').toUpperCase(), cur = String(active || '').toUpperCase();
  if (!want || !fresh) return { act: 'none', why: 'no report to judge', consumed: false };
  if (born && takeover) return { act: 'none', why: 'a person drives', consumed: true };
  if (!cur) return { act: 'wait', why: 'the stream has not named its tab yet', consumed: false };
  if (cur === want) return { act: 'none', why: 'they agree', consumed: true };
  if (takeover && personTab) return { act: 'none', why: 'a person drives and chose a tab by its chip', consumed: true };
  if (input) return { act: 'wait', why: "a person's input is on the way to the tab on show", consumed: false };
  if (moving) return { act: 'wait', why: 'a move is in flight', consumed: false };
  return { act: 'move', why: 'the stream names another tab active', consumed: true };
}
/** row B-1202 (3): A DEAD TAB IS NEVER HANDED TO A PERSON TO DRIVE — PURE, for a takeover asked on the tab on show (`active`, the hung
 *  check's `bg`): ok, or the view first moves to the agent's live tab (`tab_moving`, `follow`), or refused by name (`tab_unresponsive`).
 *  A hung tab hidden in its window (`bg.polled`) keeps 主开发's rulings S2/S3: the takeover is where the person brings it forward.
 *  M2 (r7948): «moving» is said only where the hub can move the session (`canMove`: not a mediated browser, not one on another
 *  machine); elsewhere the press is judged by what stands. */
function takeoverTabVerdict({ active = null, bg = null, agentTab = null, canMove = true } = {}) {
  const cur = String(active || '').toUpperCase();
  if (!cur || !bg || bg.state !== 'unresponsive' || String(bg.targetId || '').toUpperCase() !== cur) return { ok: true };
  if (agentTab && canMove !== false && String(agentTab).toUpperCase() !== cur) return { ok: false, code: 'tab_moving', follow: true };
  if (bg.polled === true) return { ok: true, why: 'hidden-hung' };
  return { ok: false, code: 'tab_unresponsive' };
}
function takeoverAnchorStep(anchor, { activeTarget = null, now = 0, graceMs = TAKEOVER_ANCHOR_GRACE_MS } = {}) {
  if (!isObj(anchor)) return null;
  const t = activeTarget == null || activeTarget === '' ? null : String(activeTarget);
  if (t === null) return anchor;
  if (anchor.target === null) return { ...anchor, target: t };
  if (t === anchor.target) return anchor.switched ? { ...anchor, switched: null } : anchor;
  if ((Number(now) || 0) - (Number(anchor.at) || 0) <= graceMs) return { ...anchor, target: t, switched: null };
  return { ...anchor, switched: { from: anchor.target, to: t, at: Number(now) || 0 } };
}
/** The receipt an input gets while the takeover is switched (the bridge forwards nothing). */
function tabSwitchedReceipt(anchor) { return { ok: false, code: 'tab_switched', error: 'the browser moved to another tab while you were driving — hand back and take over again to drive it', from: anchor && anchor.switched ? anchor.switched.from : null, to: anchor && anchor.switched ? anchor.switched.to : null }; }
/** row B-b134: the receipt an input gets while its person's Take over waits for the view to reach the agent's tab (nothing is forwarded: it would cross the move). */
function tabMovingReceipt() { return { ok: false, code: 'tab_moving', error: 'the view is moving to the tab the agent works in — do it again in a moment' }; }
/** row B-b134 (主开发 r15595 (c)): the answer to a Take over whose page was not reached — nothing was taken over; the person chooses. */
function takeoverUnreached(why) { return { code: 'agent_tab_unreached', why: String(why || 'failed').slice(0, 40), error: 'the page to take over could not be brought into this view — nothing was taken over' }; }

// ── P3 (§4.3): the viewer's input → the stream server's CDP-shaped records ──
/** The modifier bitmask off a DOM event's four flags. */
function modifiersOf(ev) {
  let m = 0;
  if (ev && ev.altKey) m |= KEY_MODIFIERS.alt;
  if (ev && ev.ctrlKey) m |= KEY_MODIFIERS.ctrl;
  if (ev && ev.metaKey) m |= KEY_MODIFIERS.meta;
  if (ev && ev.shiftKey) m |= KEY_MODIFIERS.shift;
  return m;
}
const BUTTONS = Object.freeze({ 0: 'left', 1: 'middle', 2: 'right' });
/** CDP's `buttons` bitmask of the button a drag holds (left 1, right 2, middle 4). */
const BUTTON_BITS = Object.freeze({ 0: 1, 1: 4, 2: 2 });
/** `input_mouse` for a pointer event already mapped to device px (`pt`).
 *  `kind` ∈ move|down|up; `clickCount` 1 on a press (CDP's rule) unless the view counted a double / triple click.
 *  lane live-input: a move while a button is HELD (`held` = its DOM button index) carries that button (+ `buttons`) —
 *  MEASURED through the live view on 0.38.1: a drag sent as `button:'none'` moves selected NOTHING, and a double click
 *  sent as two single presses selected no word, so text could not be selected in the page to copy it. */
function mouseRecord({ kind = 'move', pt = null, button = 0, modifiers = 0, clickCount = null, held = null } = {}) {
  if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) return null;
  const eventType = kind === 'down' ? 'mousePressed' : kind === 'up' ? 'mouseReleased' : 'mouseMoved';
  const drag = kind === 'move' && held !== null && held !== undefined && BUTTONS[Number(held)];
  const r = { type: 'input_mouse', eventType, x: Math.round(Number(pt.x)), y: Math.round(Number(pt.y)), button: kind === 'move' ? (drag ? BUTTONS[Number(held)] : 'none') : (BUTTONS[Number(button)] || 'left'), clickCount: clickCount === null ? (kind === 'down' ? 1 : 0) : Number(clickCount) || 0, modifiers: Number(modifiers) || 0 };
  if (drag) r.buttons = BUTTON_BITS[Number(held)];
  return r;
}
/** lane live-input: the view's own multi-click count (a pointerdown carries none): the same button pressed again within
 *  MULTI_CLICK_MS and MULTI_CLICK_PX of the last press counts up (2 = a word, 3 = a paragraph); anything else is 1.
 *  `prev`/`next` = {count, x, y, at, button} in the viewer's own px. */
const MULTI_CLICK_MS = 500;
const MULTI_CLICK_PX = 4;
function clickCountNext(prev, { x = 0, y = 0, at = 0, button = 0 } = {}) {
  const near = prev && prev.button === button && (Number(at) - Number(prev.at)) <= MULTI_CLICK_MS && (Number(at) - Number(prev.at)) >= 0 && Math.abs(Number(x) - Number(prev.x)) <= MULTI_CLICK_PX && Math.abs(Number(y) - Number(prev.y)) <= MULTI_CLICK_PX;
  return { count: near ? Math.min(3, (Number(prev.count) || 1) + 1) : 1, x: Number(x) || 0, y: Number(y) || 0, at: Number(at) || 0, button };
}
/** `input_mouse` mouseWheel: deltas in CSS px (the browser's own units). */
function wheelRecord({ pt = null, deltaX = 0, deltaY = 0, modifiers = 0 } = {}) {
  if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) return null;
  return { type: 'input_mouse', eventType: 'mouseWheel', x: Math.round(Number(pt.x)), y: Math.round(Number(pt.y)), button: 'none', clickCount: 0, deltaX: Number(deltaX) || 0, deltaY: Number(deltaY) || 0, modifiers: Number(modifiers) || 0 };
}
/** `input_keyboard` for a DOM key event: `text` only on keyDown of a printable
 *  key (the dashboard's rule), `windowsVirtualKeyCode` from the char. */
const KEY_TEXT = Object.freeze({ Enter: '\r', Tab: '\t' });
function keyRecord({ kind = 'down', key = '', code = '', modifiers = 0, keyCode = 0 } = {}) {
  const k = String(key || '');
  if (!k) return null;
  const eventType = kind === 'up' ? 'keyUp' : 'keyDown';
  const printable = k.length === 1;
  // the text rides a chord too (measured 0.38.1: Ctrl+A with text still selects all — Chrome drops the char of a Ctrl
  // chord); dropping it would lose AltGr characters, which Windows reports as Ctrl+Alt ("@" on a German layout)
  const text = eventType === 'keyDown' ? (KEY_TEXT[k] !== undefined ? KEY_TEXT[k] : (printable ? k : undefined)) : undefined;
  // lane J r2: the DOM's own keyCode first (F-keys, Home/End, PageUp… carried 0 before — CDP then had no key to press)
  const vk = Number(keyCode) > 0 && Number(keyCode) !== 229 ? Number(keyCode) : printable ? k.toUpperCase().charCodeAt(0) : (k === 'Enter' ? 13 : k === 'Tab' ? 9 : k === 'Backspace' ? 8 : k === 'Escape' ? 27 : k === 'ArrowLeft' ? 37 : k === 'ArrowUp' ? 38 : k === 'ArrowRight' ? 39 : k === 'ArrowDown' ? 40 : k === 'Delete' ? 46 : 0);
  const r = { type: 'input_keyboard', eventType, key: k, code: String(code || ''), windowsVirtualKeyCode: vk, modifiers: Number(modifiers) || 0 };
  if (text !== undefined) r.text = text;
  return r;
}
/**
 * lane live-input: TEXT the user put into the page without keystrokes — a paste, an IME commit, dictation — cut into
 * the `char` texts the browser ACCEPTS (≤ CHAR_TEXT_MAX_UNITS UTF-16 units each, never splitting a surrogate pair).
 * The control-character rules are MEASURED on Chromium 151 (input / textarea / contenteditable):
 *   · a `char` that STARTS with "\t" inserts the tab and drops the rest ("\tz" → "\t") ⇒ a tab ENDS its chunk
 *     ("z\t", "\n\t" and a lone "\t" all insert whole);
 *   · a `char` that is only "\n" inserts NOTHING ("\nz", "z\n" and "\n\n" insert whole) ⇒ a line break never travels
 *     alone: it STARTS its chunk (in a one-line field "\nz" gives " z" — what a paste gives — where "z\n" drops it), and
 *     a lone one at the very end joins the previous chunk (or takes its last character); one that cannot (the text IS
 *     one line break, or ends "\t\n" / "\n😀\n") is DROPPED and counted (`dropped`) — never a loss nobody can say;
 *   · CRLF / CR → LF (a "\r" inside a `char` drops what follows it); NUL is stripped.
 * `{ok:true, chunks:[string], length (code points), dropped}` | `{ok:false, code:'empty'|'too_long', error, length?, max?}`.
 */
function textChunks(text, { max = TEXT_MAX, units = CHAR_TEXT_MAX_UNITS } = {}) {
  const t = typeof text === 'string' ? text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '') : '';
  if (!t) return { ok: false, code: 'empty', error: 'nothing to type' };
  const cps = Array.from(t);
  if (cps.length > max) return { ok: false, code: 'too_long', error: `${cps.length} characters is more than one paste into a page may carry (${max})`, length: cps.length, max };
  const cap = Math.max(2, Number(units) || CHAR_TEXT_MAX_UNITS); // a code point is ≤ 2 units — every chunk makes progress
  const chunks = [];
  let cur = '';
  const flush = () => { if (cur) chunks.push(cur); cur = ''; };
  for (const cp of cps) {
    if (cur.length + cp.length > cap || (cp === '\n' && /[^\n]/.test(cur))) flush(); // a line break STARTS its chunk ("\nz" → " z" in a one-line field, like a paste; "z\n" there drops it) — line breaks in a row stay together
    cur += cp;
    if (cp === '\t') flush(); // a tab ENDS its chunk (one that starts with it drops the rest)
  }
  flush();
  let dropped = 0;
  const last = chunks.length - 1;
  if (last >= 0 && chunks[last] === '\n') { // a lone line break at the end: joins the previous chunk, else takes its last code point
    const prev = last > 0 ? chunks[last - 1] : null;
    const cpsPrev = prev ? Array.from(prev) : [];
    const rest = cpsPrev.slice(0, -1).join('');
    if (prev && !prev.endsWith('\t') && prev.length + 1 <= cap) { chunks[last - 1] = prev + '\n'; chunks.pop(); }
    else if (prev && !prev.endsWith('\t') && rest && rest !== '\n') { chunks[last - 1] = rest; chunks[last] = cpsPrev[cpsPrev.length - 1] + '\n'; }
    else { chunks.pop(); dropped = 1; } // "…\t\n", "\n😀\n", or the text IS one line break
  }
  if (!chunks.length) return { ok: false, code: 'empty', error: 'a lone line break cannot be typed into the page — press Enter instead', dropped };
  return { ok: true, chunks, length: cps.length, dropped };
}
/** The `char` records of one text act (the BRIDGE's half — the stream server's shape). */
function textRecords(text, opts = {}) {
  const c = textChunks(text, opts);
  if (!c.ok) return c;
  return { ok: true, records: c.chunks.map((x) => ({ type: 'input_keyboard', eventType: 'char', text: x, modifiers: 0 })), length: c.length, dropped: c.dropped };
}
/** The VIEWER's half: ONE `input_text` record per act (refused before it is sent when it could never be typed). */
function inputTextRecord(text) {
  const c = textChunks(text);
  if (!c.ok) return c;
  return { ok: true, record: { type: 'input_text', text: String(text).replace(/\r\n?/g, '\n') }, length: c.length, chunks: c.chunks.length, dropped: c.dropped };
}
/** `input_touch` for a touch event's first point. */
function touchRecord({ kind = 'start', pt = null } = {}) {
  if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) return null;
  const eventType = kind === 'end' ? 'touchEnd' : kind === 'move' ? 'touchMove' : 'touchStart';
  return { type: 'input_touch', eventType, touchPoints: eventType === 'touchEnd' ? [] : [{ x: Math.round(Number(pt.x)), y: Math.round(Number(pt.y)) }] };
}

/** May THIS viewer receive THIS frame now? Its own fps cap and its own
 *  DROP mark: a viewer with more than `resumeBelow` (1 MiB) still queued is
 *  already a frame or more behind, so the next frame is DROPPED for it —
 *  latest-wins per viewer, never a queue without bound — while the fast
 *  viewers keep theirs. Only past `pauseAbove` (8 MiB) does the whole
 *  upstream pause (`backpressureVerdict`); with this gate in front, a slow
 *  viewer reaches that only through a single frame larger than the gap, so
 *  one slow tab never stalls the picture for the others.
 *  `viewer` = { maxFps, lastFrameAt, bufferedAmount }. */
function frameGate(viewer, now, limits = BACKPRESSURE) {
  if (!viewer) return false;
  if (Number(viewer.bufferedAmount) > Number(limits.resumeBelow)) return false;
  const fps = clampFps(viewer.maxFps === undefined ? MAX_FPS_DEFAULT : viewer.maxFps);
  const minGap = 1000 / fps;
  const last = Number(viewer.lastFrameAt) || 0;
  return now - last >= minGap - 0.5;
}

/** lane S4 (naive study 2 — "a live view sometimes stays blank white while the URL bar shows the new page"): how long
 *  until `frameGate` opens for this viewer again — 0 = now, null = held by its own buffer (asked again when it drains).
 *  THE TRAILING EDGE of latest-wins: a frame the gate refused is never the viewer's last word. Chrome's screencast sends
 *  a frame only on DAMAGE, so a page that paints twice inside one gap (a white commit, then the page, 16 ms apart) and
 *  then sits still had its final picture dropped for good — the viewer kept the white frame while the URL said loaded.
 *  The bridge hands the viewer the relay's LATEST frame when this says the gate is open again. */
function frameGateWait(viewer, now, limits = BACKPRESSURE) {
  if (!viewer) return null;
  if (Number(viewer.bufferedAmount) > Number(limits.resumeBelow)) return null;
  const fps = clampFps(viewer.maxFps === undefined ? MAX_FPS_DEFAULT : viewer.maxFps);
  const minGap = 1000 / fps;
  const last = Number(viewer.lastFrameAt) || 0;
  return Math.max(0, Math.ceil(last + minGap - 0.5 - now));
}

/** The upstream pause/resume decision over every viewer's buffered bytes. */
function backpressureVerdict(bufferedAmounts, paused, limits = BACKPRESSURE) {
  const arr = (bufferedAmounts || []).map((n) => Number(n) || 0);
  const worst = arr.length ? Math.max(...arr) : 0;
  if (!paused) return { pause: worst > Number(limits.pauseAbove), resume: false, worst };
  return { pause: false, resume: worst < Number(limits.resumeBelow), worst };
}

/** The first message every viewer receives. */
function hello({ viewers = 1, target = null, mode = 'watch', holder = null, upstreamVersion = null, platform = null } = {}) {
  return {
    type: 'hello', viewers: Number(viewers) || 1, mode: MODES.includes(mode) ? mode : 'watch', holder: holder || null,
    platform: typeof platform === 'string' && platform ? platform.slice(0, 20) : null, // lane live-input: the OS the browser runs on (the server's — a live view is local-only) — a Mac viewer's ⌘ chords are translated for a non-Mac browser
    target: target && target.ok ? { kind: target.kind, ref: target.ref || null, handle: target.handle || null, profileId: target.profileId || null, alias: target.alias || null, label: target.label || null, isDefault: !!target.isDefault, chosen: target.chosen, ns: target.ns || null } : null, // ns: a stopped view knows which ephemeral it waits for (naive study 2)
    protocol: { frames: 'latest-wins', ordered: UPSTREAM_TYPES.filter((t) => t !== 'frame'), input: 'holder-only', control: VIEWER_CONTROL_TYPES.slice(), view: VIEWER_VIEW_TYPES.slice(), upstreamVersion: upstreamVersion || null },
  };
}

// ── DPI (§4.4) ──────────────────────────────────────────────────────────────
/** Where the JPEG is actually DRAWN inside an element sized with
 *  object-fit: contain — the letterboxed rect, in the SAME px space as the
 *  element rect handed in (viewport px from getBoundingClientRect). `picW/picH`
 *  are the PICTURE's own size (img.naturalWidth/Height): object-fit letterboxes
 *  by the image's aspect, never by a size a record claims (lane J). */
function drawnRect(elRect, picW, picH, align = 'center') {
  const W = Number(elRect && elRect.width) || 0, H = Number(elRect && elRect.height) || 0;
  const fw = Number(picW) || 0, fh = Number(picH) || 0;
  const left = Number(elRect && elRect.left) || 0, top = Number(elRect && elRect.top) || 0;
  if (!W || !H || !fw || !fh) return { left, top, width: W, height: H, scale: 0 };
  const scale = Math.min(W / fw, H / fh);
  const width = fw * scale, height = fh * scale;
  // `align` = the element's object-position: 'center' (50% 50%, the CSS default) or 'top' (50% 0 — the live view, lane J r2)
  return { left: left + (W - width) / 2, top: top + (align === 'top' ? 0 : (H - height) / 2), width, height, scale };
}
/** A pointer event's viewport coordinates → the PAGE's CSS px (the space CDP
 *  Input.* takes), or null when the point is outside the drawn picture. ONE
 *  helper, used for every pointer → browser conversion (the desktop window's
 *  lesson). `frameW/frameH` = the page's CSS viewport (`frameGeometry`'s
 *  cssW/cssH); `picW/picH` = the picture's own size, which decides WHERE it is
 *  drawn (default: the page size — a picture of the page's own aspect). */
function pointerToDevice({ clientX, clientY, elRect, frameW, frameH, picW = frameW, picH = frameH, align = 'center' }) {
  const r = drawnRect(elRect, picW, picH, align);
  if (!r.scale || !(Number(frameW) > 0) || !(Number(frameH) > 0)) return null;
  const x = (Number(clientX) - r.left) / r.width;
  const y = (Number(clientY) - r.top) / r.height;
  if (x < 0 || y < 0 || x > 1 || y > 1) return null;
  return { x: Math.round(x * Number(frameW)), y: Math.round(y * Number(frameH)) };
}
/** The inverse (P3's agent cursor): the page's CSS px → a point in the SAME px
 *  space as `elRect` (viewport px), or null when nothing has a size yet. Same
 *  helper family and arguments as `pointerToDevice`, so the two never drift. */
function deviceToViewport({ x, y, elRect, frameW, frameH, picW = frameW, picH = frameH, align = 'center' }) {
  const r = drawnRect(elRect, picW, picH, align);
  if (!r.scale || !(Number(frameW) > 0) || !(Number(frameH) > 0) || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return null;
  return { left: r.left + (Number(x) / Number(frameW)) * r.width, top: r.top + (Number(y) / Number(frameH)) * r.height };
}
/** A viewport-px point → the LAYOUT px of a positioned host (its padding box),
 *  for an overlay placed with left/top inside it. The host's rect is read in
 *  the same viewport space as the point, so the overlay and the pointer share
 *  ONE basis (getBoundingClientRect) whatever zoom sits between them. */
function toLocal({ left, top }, hostRect, hostW, hostH) {
  const W = Number(hostRect && hostRect.width) || 0, H = Number(hostRect && hostRect.height) || 0;
  if (!W || !H || !Number.isFinite(Number(left)) || !Number.isFinite(Number(top))) return null;
  const kx = (Number(hostW) || W) / W, ky = (Number(hostH) || H) / H;
  return { left: (Number(left) - (Number(hostRect.left) || 0)) * kx, top: (Number(top) - (Number(hostRect.top) || 0)) * ky };
}

// ── GEOMETRY (lane J) ───────────────────────────────────────────────────────
/** A scrollbar is the only thing that makes the page's layout viewport smaller
 *  than the picture shows (CDP layout metrics exclude it; the screencast does
 *  not) — any larger gap means the reading is of another size (stale). */
const SCROLLBAR_MAX_PX = 32;
/** The picture's own rounding: a JPEG side is round(side × scale). */
const ASPECT_SLACK_PX = 1.5;
const posNum = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
/** Does a W×H size have the picture's aspect, within the JPEG's own rounding? */
function sameAspect(w, h, picW, picH) {
  w = posNum(w); h = posNum(h); picW = posNum(picW); picH = posNum(picH);
  if (!w || !h || !picW || !picH) return false;
  // compare in PICTURE px (the side that was rounded), both ways
  return Math.abs(picH - picW * h / w) <= ASPECT_SLACK_PX || Math.abs(picW - picH * w / h) <= ASPECT_SLACK_PX;
}
/** The page's reading (`{clientWidth, clientHeight}` = CDP layout viewport,
 *  scrollbars excluded) → the full viewport the picture shows, or null when
 *  the reading does not fit the picture. A scrollbar shrinks ONE side: the
 *  side it did not touch, stretched by the picture's aspect, is the truth —
 *  the larger of the two candidates, accepted only within a scrollbar's width. */
function pageViewportFor(reading, picW, picH) {
  const cw = posNum(reading && (reading.clientWidth ?? reading.width)), ch = posNum(reading && (reading.clientHeight ?? reading.height));
  picW = posNum(picW); picH = posNum(picH);
  if (!cw || !ch) return null;
  if (!picW || !picH || sameAspect(cw, ch, picW, picH)) return { width: cw, height: ch }; // no scrollbar: the reading IS the viewport
  const a = { width: cw, height: cw * picH / picW };
  const b = { width: ch * picW / picH, height: ch };
  const v = a.width * a.height >= b.width * b.height ? a : b;
  const gw = v.width - cw, gh = v.height - ch;
  if (gw < -ASPECT_SLACK_PX || gh < -ASPECT_SLACK_PX || gw > SCROLLBAR_MAX_PX || gh > SCROLLBAR_MAX_PX) return null;
  return v;
}
/**
 * THE TWO SIZES a live view maps through: `{picW, picH}` = the picture as
 * drawn, `{cssW, cssH}` = the page's CSS viewport (the input records' space),
 * `source` = which reading gave the page size:
 *   'page'      the page's own layout metrics (the bridge's `viewport` record)
 *   'metadata'  the frame's metadata / the status' viewport — only when its
 *               aspect IS the picture's (a newer upstream passing Chrome's
 *               own metadata; an emulated viewport that really is 1280×720)
 *   'picture'   the picture 1:1 — an undownscaled screencast at DPR 1 (the
 *               headless default, 1280×577); the honest last rung
 * `page` = `{clientWidth, clientHeight}`, `meta` = `{width, height}`; `picW/picH`
 * 0 before the first frame decoded (then the page / metadata size stands in
 * for both, aspect assumed). Null when nothing has a size yet.
 */
function frameGeometry({ picW = 0, picH = 0, page = null, meta = null } = {}) {
  const pw = posNum(picW), ph = posNum(picH);
  const mw = posNum(meta && meta.width), mh = posNum(meta && meta.height);
  const v = page ? pageViewportFor(page, pw, ph) : null;
  if (pw && ph) {
    if (v) return { picW: pw, picH: ph, cssW: v.width, cssH: v.height, source: 'page' };
    if (mw && mh && sameAspect(mw, mh, pw, ph)) return { picW: pw, picH: ph, cssW: mw, cssH: mh, source: 'metadata' };
    return { picW: pw, picH: ph, cssW: pw, cssH: ph, source: 'picture' };
  }
  if (v) return { picW: v.width, picH: v.height, cssW: v.width, cssH: v.height, source: 'page' };
  if (mw && mh) return { picW: mw, picH: mh, cssW: mw, cssH: mh, source: 'metadata' };
  return null;
}
/** A base64 JPEG's pixel size off its SOF marker, decoding only the head (no
 *  Buffer: the bundle carries this module). `{width, height}` or null. The
 *  bridge reads it off every frame to notice a picture that changed size. */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function jpegSize(b64, { maxChars = 65536 } = {}) {
  if (typeof b64 !== 'string' || b64.length < 8) return null;
  // the SOF of a browser's JPEG sits in its first ~200 bytes: decode a small head first
  if (maxChars > 2048) { const quick = jpegSize(b64, { maxChars: 2048 }); if (quick) return quick; }
  const n = Math.min(b64.length, maxChars) & ~3;
  const bytes = [];
  for (let i = 0; i < n; i += 4) {
    const c = [0, 1, 2, 3].map((k) => (b64[i + k] === '=' ? -2 : B64.indexOf(b64[i + k])));
    if (c[0] < 0 || c[1] < 0) break;
    bytes.push((c[0] << 2) | (c[1] >> 4));
    if (c[2] < 0) break; bytes.push(((c[1] & 15) << 4) | (c[2] >> 2));
    if (c[3] < 0) break; bytes.push(((c[2] & 3) << 6) | c[3]);
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 3 < bytes.length) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const m = bytes[i + 1];
    if (m === 0xff) { i++; continue; }                                  // fill byte
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; } // no length
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      if (i + 8 >= bytes.length) return null;
      const height = (bytes[i + 5] << 8) | bytes[i + 6], width = (bytes[i + 7] << 8) | bytes[i + 8];
      return width && height ? { width, height } : null;
    }
    if (m === 0xda || len < 2) return null;                              // scan data before a SOF: not a baseline/progressive frame we can size
    i += 2 + len;
  }
  return null;
}
/** Which CDP page target's layout metrics describe the picture: the one whose
 *  url is the stream's ACTIVE tab (agent-browser's own `tabs` record), else the
 *  first ordinary page (tabs of one window share its viewport). `targets` =
 *  `/json/list` rows. Null when there is no page at all. */
function pickViewportTarget(targets, { activeUrl = '', targetId = null, avoid = [] } = {}) {
  const pages = (Array.isArray(targets) ? targets : []).filter((t) => t && t.type === 'page' && typeof t.webSocketDebuggerUrl === 'string');
  if (!pages.length) return null;
  const u = String(activeUrl || '');
  if (targetId) { const byId = pages.find((t) => t.id === String(targetId)); if (byId) return byId; } // lane live-input: the stream's own active tab by its CDP id first (0.38.1 names it)
  // row B-1202 (主开发 r7635 (6)): with no id to go by, a tab known not to answer (`avoid`: the hung check's) is never the pick while
  // another page stands — a live target before a dead one
  const dead = new Set((Array.isArray(avoid) ? avoid : []).map((x) => String(x || '').toUpperCase()).filter(Boolean));
  const live = dead.size ? pages.filter((t) => !dead.has(String(t.id || '').toUpperCase())) : pages, pool = live.length ? live : pages;
  return (u && pool.find((t) => t.url === u)) || pool.find((t) => !/^(chrome|devtools|chrome-extension):/.test(String(t.url || ''))) || pool[0];
}
/** The upstream records a viewer is never handed: the daemon's own `cdp_url`
 *  command/result pair (the bridge asks it for the viewport read — the raw
 *  CDP endpoint never leaves the server, the mediator's rule). */
function privateUpstream(msg) {
  return !!(msg && (msg.type === 'command' || msg.type === 'result') && (msg.action === 'cdp_url' || (msg.params && msg.params.action === 'cdp_url')));
}

/**
 * Naive study 2 (finding 2, 2026-09-25): ONE live view per session. "Open live view" (the status-bar chip's menu,
 * the session card, the phone's switcher, Session Properties) opened a NEW window on every click. A MANUAL open
 * (no `syncId` given) FOCUSES the session's existing view — switching its pane when another one is asked for,
 * reconnecting it when it is not connected — and only when there is none creates one under the auto-bind's
 * deterministic id `win-blive-<session>` (so a manual open and the auto-bind converge on ONE window, on every
 * client). A replay / the auto-bind (a `syncId` given) is the layout's own act and is left alone.
 *   views: [{ id, sessionId, profileRef, connected }]
 * → { act: 'focus', id, switchTo: ref|null, reconnect } | { act: 'create', syncId }
 */
function liveViewPlan({ views = [], sessionId = '', profileId = null, syncId = null } = {}) {
  if (syncId) return { act: 'create', syncId };
  const sid = String(sessionId || '');
  const v = (Array.isArray(views) ? views : []).find((w) => w && w.sessionId === sid);
  if (!v) return { act: 'create', syncId: 'win-blive-' + sid };
  const want = profileId ? String(profileId) : null;
  const switchTo = want && want !== String(v.profileRef || '') ? want : null;
  return { act: 'focus', id: v.id, switchTo, reconnect: !switchTo && !v.connected };
}
/**
 * Naive study 2 (finding 3): does the digest (`browser-profiles-updated`: `browsers` + `ephemerals`) say the browser
 * a STOPPED view shows runs again? A view never starts a browser; it resumes when its browser runs.
 * → true | false | null (the target is not one this digest can answer for).
 */
function viewTargetRunning({ target = null, digest = null } = {}) {
  if (!target || !digest) return null;
  // lane H verify r5 (MINOR 2): `ready` alone is the DAEMON — a browser it had that closed (`browserLost`) or a close verdict
  // (`browser_closed` / `browser_unstable` / `profile_locked`) with no browser is not running (a view greyed by it waits)
  if (target.kind === 'attachment' && target.profileId) { const b = digest.browsers ? digest.browsers[target.profileId] : null; return !!(b && b.state === 'ready' && !(!b.browser && (b.closed || b.browserLost))); }
  if (target.kind === 'ephemeral') {
    const bk = String(target.ns || '').replace(/^vs-/, '');
    const e = Array.isArray(digest.ephemerals) ? digest.ephemerals.find((x) => x && x.browserKey === bk) : null;
    return !!(e && e.state === 'ready');
  }
  return null;
}
/** The window's title: "<profile or ephemeral> · <session name>" — the
 *  profile of the pane you are looking at (§3.7). */
function liveTitle({ label = null, alias = null, sessionName = '', ephemeralWord = 'ephemeral' } = {}) {
  const who = label || alias || ephemeralWord;
  return sessionName ? `${who} · ${sessionName}` : String(who);
}

// ── MULTIVIEW (docs/design-browser-multiview.zh.md §2 A1 / §4 B-89d0 / D3 / D4) ──
// ONE session, N browsers, ONE strip. The list below is what the strip shows
// and what the `own/cap` chip counts; it is DERIVED from the keeper's own
// status answer (GET /api/browser/session/:id — `attachments`, `ephemeral`,
// `children`, `inputs`, `leases`), never from a second store. Only these
// three kinds exist in v1 (the fourth, an agent-opened desktop Chrome, waits
// for E2 — §5 item 6); anything else in the answer never becomes a row.
// EPHEMERAL_REF (lane H, above — '~ephemeral') is the ref a strip tab / a pop-out openSpec names the session's
// OWN ephemeral browser by: never a valid alias (aliases start with [a-z0-9]) nor an id. ONE spelling (the
// integration of 2.369.183 — lane P had minted '~ephemeral' beside it; '~ephemeral' is persisted in 2.369.180 layouts).
const LIST_KINDS = Object.freeze(['attachment', 'ephemeral', 'child']);
/** running = a command in flight (only the relay knows — the client passes it
 *  as `activity`); idle = the browser process is live; released = not live
 *  (released after the turn, idled out, stopped by the user, never started —
 *  the NEXT COMMAND starts it again, a view never does); ended = failed. */
const ROW_STATES = Object.freeze(['running', 'idle', 'released', 'ended']);
/** The same spelling as browser-profiles.CHILD_KEY_RE (this module imports
 *  nothing; test-browser-handles pins the two sources equal). */
const CHILD_HANDLE_RE = /^bk-[0-9a-f]{8}\.\d{1,4}$/;
function rowStateOf(b) {
  if (!b || typeof b !== 'object') return 'released';
  const st = String(b.state || '');
  if (st === 'starting' || st === 'ready') return 'idle';
  if (st === 'failed') return 'ended';
  return 'released';
}
/**
 * THE STRIP'S LIST — PURE over the status answer. Every row:
 *   { ref, kind, label, state, driver, isDefault, owners, profileId, helper }
 *   ref     what the view asks the bridge for (`profile=`): a profile id, EPHEMERAL_REF, a child handle
 *   driver  'agent' | 'helper' | 'you' — 'you' while the USER holds the input side (keeper `inputs`) | 'other-user' — the
 *           user drives the window this lease shares (an older browser run's) from ANOTHER conversation's view
 *   owners  how many OTHER conversations hold a lease on the same profile (a count, never a name)
 *   helper  { name, n } for a child row — `name` only when a WITNESS paired it (see bindHelpers)
 * `activity` (ref → true) upgrades a live row to 'running'; `helpers` is the
 * session's witness state (bindHelpers) — absent ⇒ every helper is "Helper N".
 * Order: attachments (the keeper's lease order), the ephemeral browser, the
 * children by their number. The client keeps a window's first-seen order on
 * top of this (stripOrder) so a new row lands at the TAIL.
 */
function browserListFor(status, { activity = null, helpers = null } = {}) {
  if (!isObj(status)) return [];
  const bk = String(status.browserKey || '');
  const inputs = Array.isArray(status.inputs) ? status.inputs.filter(isObj) : [];
  const leases = Array.isArray(status.leases) ? status.leases.filter(isObj) : [];
  const busy = (ref) => !!(activity && (activity instanceof Map ? activity.get(ref) : activity[ref]));
  const drivenByUser = (key, profileId) => inputs.some((s) => s.input === 'user' && String(s.browserKey || '') === key && (s.profileId || null) === (profileId || null));
  const stateFor = (ref, b) => { const s = rowStateOf(b); return s === 'idle' && busy(ref) ? 'running' : s; };
  const rows = [];
  const seen = new Set();
  const push = (r) => { if (!r.ref || seen.has(r.ref) || !LIST_KINDS.includes(r.kind)) return; seen.add(r.ref); rows.push(r); };
  for (const a of Array.isArray(status.attachments) ? status.attachments : []) {
    if (!isObj(a) || typeof a.profileId !== 'string' || !a.profileId) continue;
    const l = leases.find((x) => x.profileId === a.profileId && String(x.browserKey || '') === bk) || null;
    // lane browser-windows (U2): each entry is THIS conversation's WINDOW in that browser — its holder is its agent, or you
    // (driving it from this view), or you from ANOTHER view ('other-user', `driverKey` names it: only a lease still in an
    // older browser run's shared window has one). No conversation drives another's window any more (the drive claim is gone)
    const dk = l && isObj(l.driver) && typeof l.driver.browserKey === 'string' && l.driver.by === 'user' ? l.driver.browserKey : null;
    const other = dk && dk.split('.')[0] !== bk ? 'other-user' : null;
    push({ ref: a.profileId, kind: 'attachment', profileId: a.profileId, alias: a.alias || null, label: String(a.label || a.alias || a.profileId), state: stateFor(a.profileId, l ? l.browser : null), driver: other || (drivenByUser(bk, a.profileId) ? 'you' : 'agent'), driverKey: other ? dk : null, isDefault: !!a.isDefault, owners: l ? Math.max(0, Number(l.others) || 0) : 0, helper: null });
  }
  const e = isObj(status.ephemeral) ? status.ephemeral : null;
  if (e && !e.child && String(e.browserKey || '') === bk && typeof e.profileId === 'string') {
    push({ ref: EPHEMERAL_REF, kind: 'ephemeral', profileId: e.profileId, alias: null, label: null, state: stateFor(EPHEMERAL_REF, e), driver: drivenByUser(bk, null) ? 'you' : 'agent', isDefault: !rows.length, owners: 0, helper: null });
  }
  const kids = (Array.isArray(status.children) ? status.children : []).filter((c) => isObj(c) && CHILD_HANDLE_RE.test(String(c.handle || '')) && String(c.handle).slice(0, String(c.handle).indexOf('.')) === bk);
  kids.sort((x, y) => childN(x.handle) - childN(y.handle));
  // the route answers `helperNames` (handle → name) beside the status; a caller holding the raw witness state passes `helpers`
  const names = isObj(status.helperNames) ? status.helperNames : helperNames(helpers);
  for (const c of kids) {
    const h = String(c.handle);
    const b = isObj(c.browser) ? c.browser : null;
    push({ ref: h, kind: 'child', profileId: b && typeof b.profileId === 'string' ? b.profileId : null, alias: null, label: null, state: stateFor(h, b), driver: drivenByUser(h, null) ? 'you' : 'helper', isDefault: false, owners: 0, helper: c.job ? { name: (isObj(status.jobNames) && typeof status.jobNames[h] === 'string' ? status.jobNames[h] : null), n: childN(h), job: true } : { name: names[h] || null, n: childN(h) } });
  }
  return rows;
}
function childN(handle) { const s = String(handle || ''); const i = s.indexOf('.'); return i < 0 ? 0 : Number(s.slice(i + 1)) || 0; }
/** How many of a list's rows hold a LIVE browser (the chip's numerator). */
function ownLiveCount(rows) { return (rows || []).filter((r) => r && (r.state === 'running' || r.state === 'idle')).length; }

// ── helper naming by WITNESS, never by time or order (§4 B-89d0) ──
// `new-child` is called by a sub-agent with its parent's token, so the server
// cannot tell WHICH helper asked. What it can see: the claude stdout carries
// the sub-agent's Bash tool_use naming `vibespace-browser new-child` under
// `parent_tool_use_id` = the Task tool_use whose input names the helper
// (`description`), and later that Bash call's tool_result (the CLI's own
// words, which print the handle it minted).
// lane P verify (finding 4, 2026-09-26): the pairing is decided at the
// witness's CLOSE, over its WINDOW (tool_use … tool_result). A child is named
// only when EXACTLY ONE mint arrived inside that window, NO other witness was
// open at any moment of it, and the result's text names that very handle (a
// whole token). A mint that arrives while no witness is open (a helper whose
// `new-child` ran inside a script, a witness the JSONL watcher delivers late,
// a background Bash) is "Helper N" for good — never claimed by a later
// witness. The old rule paired the open halves by ORDER, so a script's mint
// inside another helper's window took that helper's Task description. A codex
// helper (no such signal on its stdout) is never witnessed ⇒ always "Helper N".
const NEW_CHILD_RE = /(^|[\s;&|(`'"])vibespace-browser\s+(?:--\S+\s+)*new-child\b/;
/** The Task tool_uses a parent-line assistant record opens: [{id, description, agentType}]. */
function taskOpeningsOf(msg) {
  if (!isObj(msg) || msg.type !== 'assistant' || msg.parent_tool_use_id || msg.isSidechain) return [];
  const content = isObj(msg.message) && Array.isArray(msg.message.content) ? msg.message.content : [];
  const out = [];
  for (const b of content) {
    if (!isObj(b) || b.type !== 'tool_use' || (b.name !== 'Task' && b.name !== 'Agent') || typeof b.id !== 'string') continue;
    const inp = isObj(b.input) ? b.input : {};
    out.push({ id: b.id, description: typeof inp.description === 'string' ? inp.description.slice(0, 120) : '', agentType: typeof inp.subagent_type === 'string' ? inp.subagent_type.slice(0, 60) : '', background: inp.run_in_background === true });
  }
  return out;
}
/** A sidechain assistant record's `vibespace-browser new-child` witnesses: [{id, parent}]. */
function newChildWitnessesOf(msg, parentToolUseId = null) {
  if (!isObj(msg) || msg.type !== 'assistant') return [];
  const parent = String(parentToolUseId || msg.parent_tool_use_id || '');
  if (!parent) return [];
  const content = isObj(msg.message) && Array.isArray(msg.message.content) ? msg.message.content : [];
  const out = [];
  for (const b of content) {
    if (!isObj(b) || b.type !== 'tool_use' || b.name !== 'Bash' || typeof b.id !== 'string') continue;
    const cmd = isObj(b.input) && typeof b.input.command === 'string' ? b.input.command : '';
    if (NEW_CHILD_RE.test(cmd)) out.push({ id: b.id, parent });
  }
  return out;
}
const RESULT_TEXT_MAX = 4096;
/** A sidechain user record's tool_results: [{id, text}] (the text a string or the text blocks, capped). The caller keeps only ids that are open witnesses. */
function witnessClosesOf(msg, parentToolUseId = null) {
  if (!isObj(msg) || msg.type !== 'user') return [];
  if (!String(parentToolUseId || msg.parent_tool_use_id || '')) return [];
  const content = isObj(msg.message) && Array.isArray(msg.message.content) ? msg.message.content : [];
  const out = [];
  for (const b of content) {
    if (!isObj(b) || b.type !== 'tool_result' || typeof b.tool_use_id !== 'string') continue;
    const c = b.content;
    const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (isObj(x) && typeof x.text === 'string' ? x.text : '')).join('\n') : '';
    out.push({ id: b.tool_use_id, text: text.slice(0, RESULT_TEXT_MAX) });
  }
  return out;
}
/** A background Agent's launch answer (the CLI's own words — src/message-manager.js parseBackgroundLaunch reads the same): the
 *  helper RUNS on; 2.1.312 backgrounds an Agent whose input says nothing (src/channel-touch.js producerOf), so the input alone never tells. */
const ASYNC_LAUNCH_RE = /^\s*Async agent launched/i;
const resultTextOf = (b) => (typeof b.content === 'string' ? b.content : Array.isArray(b.content) ? b.content.map((x) => (isObj(x) && typeof x.text === 'string' ? x.text : '')).join('') : '');
/** 主开发 r14958 (C): A HELPER's END — a parent-line user record's tool_results: [{id, launched}] (the caller keeps only ids that are
 *  known Tasks). A Task's result on the parent line is its sub-agent's own end — unless it is a background launch's answer
 *  (`launched`: the helper runs on; the parent's rule ends its handles). */
function taskClosesOf(msg) {
  if (!isObj(msg) || msg.type !== 'user' || msg.parent_tool_use_id || msg.isSidechain) return [];
  const content = isObj(msg.message) && Array.isArray(msg.message.content) ? msg.message.content : [];
  const out = [];
  for (const b of content) if (isObj(b) && b.type === 'tool_result' && typeof b.tool_use_id === 'string') out.push({ id: b.tool_use_id, launched: ASYNC_LAUNCH_RE.test(resultTextOf(b)) });
  return out;
}
/** The child handles a Task's sub-agent minted, WITNESSED (a numbered one is never claimed) — the ones its end releases; none for a
 *  Task in the background (launched so, or its answer a launch's: its helper still runs — the parent's rule ends those). */
function handlesOfTask(state, taskId) {
  if (!isObj(state) || typeof taskId !== 'string') return [];
  const t = isObj(state.tasks) ? state.tasks[taskId] : null;
  if (!t || t.background === true) return [];
  const ws = new Set((Array.isArray(state.witnesses) ? state.witnesses : []).filter((w) => isObj(w) && w.parent === taskId).map((w) => w.id));
  return (Array.isArray(state.children) ? state.children : []).filter((c) => isObj(c) && c.witness && ws.has(c.witness)).map((c) => String(c.handle));
}
/** Does `text` name `handle` as a whole token (`bk-….1` is not named by `bk-….10`)? */
function namesHandle(text, handle) {
  const h = String(handle || ''); if (!h) return false;
  const t = String(text || '');
  let i = t.indexOf(h);
  while (i >= 0) {
    const before = i === 0 ? '' : t[i - 1], after = t[i + h.length] || '';
    if (!/[\w.-]/.test(before) && !/[\w.]/.test(after)) return true;
    i = t.indexOf(h, i + 1);
  }
  return false;
}
/** A fresh witness state: tasks (Task id → {description, agentType}), witnesses, children. */
function newHelperState() { return { tasks: {}, witnesses: [], children: [] }; }
/**
 * ONE event into the witness state (PURE — returns a NEW state):
 *   { kind:'task', id, description, agentType, background }   a Task tool_use opened on the parent line
 *   { kind:'task-close', id, launched }            that Task's tool_result on the parent line — its helper ENDED (r14958 C);
 *                                                  `launched` = a background launch's answer: the task is marked background instead
 *   { kind:'witness', id, parent }               a sidechain Bash tool_use naming `new-child` — its window OPENS
 *   { kind:'child', handle }                       the keeper minted a child handle for this conversation
 *   { kind:'witness-close', id, text }             that Bash call's tool_result — its window CLOSES and is judged
 * A witness = { id, parent, open, mints (≤ 2 kept: two already means "not one"), overlapped, handle };
 * a child = { handle, witness, orphan } (orphan = minted while no witness was open ⇒ numbered for good).
 */
function bindHelpers(state, ev) {
  const st = isObj(state) ? state : newHelperState();
  const next = {
    tasks: { ...(isObj(st.tasks) ? st.tasks : {}) },
    witnesses: (Array.isArray(st.witnesses) ? st.witnesses : []).filter(isObj).map((w) => ({ ...w, mints: Array.isArray(w.mints) ? w.mints.slice(0, 2) : [] })),
    children: (Array.isArray(st.children) ? st.children : []).filter(isObj).map((c) => ({ ...c })),
  };
  if (!isObj(ev)) return next;
  const open = () => next.witnesses.filter((w) => w.open);
  if (ev.kind === 'task' && typeof ev.id === 'string') next.tasks[ev.id] = { description: String(ev.description || '').slice(0, 120), agentType: String(ev.agentType || '').slice(0, 60), ...(ev.background === true ? { background: true } : {}) };
  else if (ev.kind === 'task-close' && typeof ev.id === 'string' && isObj(next.tasks[ev.id])) next.tasks[ev.id] = { ...next.tasks[ev.id], ...(ev.launched === true ? { background: true } : { ended: true }) };   // r14958 (C): its helper ended (a launch's answer: it runs in the background)
  else if (ev.kind === 'witness' && typeof ev.id === 'string' && !next.witnesses.some((w) => w.id === ev.id)) {
    const o = open();
    for (const w of o) w.overlapped = true;           // two windows open at once ⇒ neither can be judged
    next.witnesses.push({ id: ev.id, parent: String(ev.parent || ''), open: true, mints: [], overlapped: o.length > 0, handle: null });
  } else if (ev.kind === 'child' && CHILD_HANDLE_RE.test(String(ev.handle || '')) && !next.children.some((c) => c.handle === ev.handle)) {
    const o = open();
    next.children.push({ handle: String(ev.handle), witness: null, orphan: o.length === 0 });
    for (const w of o) if (w.mints.length < 2) w.mints.push(String(ev.handle));
  } else if (ev.kind === 'witness-close' && typeof ev.id === 'string') {
    const w = next.witnesses.find((x) => x.id === ev.id && x.open);
    if (!w) return next;
    w.open = false;
    if (!w.overlapped && w.mints.length === 1) {
      const c = next.children.find((x) => x.handle === w.mints[0]);
      if (c && !c.witness && !c.orphan && namesHandle(ev.text, c.handle)) { c.witness = w.id; w.handle = c.handle; }
    }
  } else return next;
  // keep the state bounded (a long conversation mints many helpers): the last 64 of each
  if (next.witnesses.length > 64) next.witnesses = next.witnesses.slice(-64);
  if (next.children.length > 64) next.children = next.children.slice(-64);
  const keepTasks = new Set(next.witnesses.map((w) => w.parent));
  const ids = Object.keys(next.tasks);
  if (ids.length > 128) for (const id of ids.slice(0, ids.length - 128)) if (!keepTasks.has(id)) delete next.tasks[id];
  return next;
}
/** handle → the helper's name (its Task description, else its agent type) — only for a WITNESSED child. */
function helperNames(state) {
  const out = {};
  if (!isObj(state)) return out;
  const tasks = isObj(state.tasks) ? state.tasks : {};
  for (const c of Array.isArray(state.children) ? state.children : []) {
    if (!c || !c.witness) continue;
    const w = (state.witnesses || []).find((x) => x && x.id === c.witness);
    const t = w && tasks[w.parent];
    const name = t ? (t.description || t.agentType || '') : '';
    if (name) out[c.handle] = name;
  }
  return out;
}

/** B-37a1 cure (主开发 09:07Z, as if a must): A REFUSED ANSWER IN THE SIGN-IN FORM IS SAID. The person's own window can
 *  answer an HTTP sign-in (the form under its prompt banner); the bridge answers `prompt-ack` (src/server/browser-stream.js
 *  answerPromptFor ← src/server/browser-dialogs.js answerPrompt). PURE: the ack → null (it went through) | the sentence by
 *  its code. `t` = the page's translator (its {name} fill included). */
const fillWords = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? String(v[k]) : m));
function promptAckWords(m, t = fillWords) {
  if (!m || m.ok !== false) return null;
  const code = String(m.code || '');
  if (code === 'no_prompt') return t('The sign-in request is no longer open in this browser — nothing was sent');
  if (code === 'native_sheet') return t('Chrome shows its own sign-in sheet for this page — open it in Desktop and answer it there');
  if (code === 'not_watched') return t('VibeSpace is not watching this browser now, so the sign-in was not sent — try again in a moment');
  if (code === 'bad_request') return t('Enter a username to sign in');
  if (code === 'agent_forbidden') return t('A sign-in is answered by a person — a view opened with a token cannot answer it'); // B-b56d (law 2)
  if (code === 'not_your_page') return t('The sign-in was not sent: answer it from VibeSpace’s own page'); // B-b56d (law 2)
  return t('The sign-in was not sent: {why}', { why: String(m.error || code || 'refused').slice(0, 200) });
}
const PROMPT_ACK_CODES = Object.freeze(['no_prompt', 'native_sheet', 'not_watched', 'bad_request', 'agent_forbidden', 'not_your_page']);   // the codes with their own words (any other: the server's sentence)

module.exports = {
  promptAckWords, PROMPT_ACK_CODES, // B-37a1 cure: the sign-in form's refused answer, said
  STREAM_PATH, BACKPRESSURE, MAX_FPS_DEFAULT, MAX_FPS_CAP, UPSTREAM_TYPES, REPLAYED_TYPES, MODES, VIEWER_INPUT_TYPES, VIEWER_CONTROL_TYPES, VIEWER_VIEW_TYPES, KEY_MODIFIERS,
  frameGateWait, // lane S4: the trailing edge of the per-viewer frame gate
  EPHEMERAL_REF, sessionNameFor, classifyUpstream, parseStreamStatus, streamPlan, originHeaderFor, streamTargetFor, pairsToEnv,
  humanTarget, // BROWSE YOURSELF (B-6ae8): the user's own browsing window's target
  holderTarget, // row B-98ea unit 2b: A's own watch of a linked VibeSpace's holder
  // naive study 2: the sub-agent tap ref (finding 4), one view per session (finding 2), a stopped view resumes (finding 3)
  CHILD_REF_PREFIX, childRefFor, childKeyOfRef, liveViewPlan, viewTargetRunning,
  clampFps, maxFpsAcross, viewerMessageVerdict, frameGate, backpressureVerdict, hello, drawnRect, pointerToDevice, deviceToViewport, liveTitle,
  // lane J (inc-muhgv0fb-9i4u): the picture vs the page — two sizes, one basis
  toLocal, frameGeometry, pageViewportFor, sameAspect, jpegSize, pickViewportTarget, privateUpstream, SCROLLBAR_MAX_PX, followVerdict, takeoverTabVerdict /* row B-1202 */,
  // P3 (§4.3): the viewer's input as the stream server's CDP-shaped records
  modifiersOf, mouseRecord, wheelRecord, keyRecord, touchRecord,
  clickCountNext, MULTI_CLICK_MS, MULTI_CLICK_PX, // lane live-input: a double / triple click and a drag reach the page (text can be selected to copy)
  // lane S2 (naive study 2 T4): every input has a receipt
  INPUT_RECEIPT_MS, receiptBook, noteInputSent, noteInputReceipt, sweepInputReceipts, withoutRid, textReceiptMs, TEXT_LAND_MS, TEXT_LAND_MAX_MS, landedBy /* row B-b134 */,
  // verify r3: a takeover is anchored to the tab it began on (an agent's switch while the user drives is refused at the bridge)
  TAKEOVER_ANCHOR_GRACE_MS, TABS_RECORD_LATENCY_P99_MS, takeoverAnchor, takeoverAnchorStep, tabSwitchedReceipt, tabMovingReceipt, takeoverUnreached /* row B-b134 */, // verify r4: the grace is 3 × the measured p99
  // lane J r2: the picture's placement (top-aligned) and text a viewer hands the page (a paste, an IME composition)
  LIVE_ALIGN, textRecords, TEXT_MAX,
  // lane live-input: the browser's measured 3-unit cap on a key event's text, the chunker, the viewer's one-record act
  CHAR_TEXT_MAX_UNITS, textChunks, inputTextRecord,
  // MULTIVIEW (design-browser-multiview §2 / §4 / D3): the strip's list, the helper witness
  LIST_KINDS, ROW_STATES, CHILD_HANDLE_RE, rowStateOf, browserListFor, ownLiveCount, childN,
  NEW_CHILD_RE, taskOpeningsOf, newChildWitnessesOf, witnessClosesOf, namesHandle, newHelperState, bindHelpers, helperNames, taskClosesOf, handlesOfTask,
};
