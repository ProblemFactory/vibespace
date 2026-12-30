'use strict';
/**
 * WINDOW-TARGET ROUTES — the agent face of `vibespace-window` (design §5.1.1,
 * P9 first half, 2026-09-21). Thin: every decision is the engine's
 * (src/server/window-targets-engine.js); a route maps a code to a status.
 * AGENT only (Bearer `vsst_`, auth-exempt under /api/agent/ like the browser
 * family) — the user-facing half (the panel, the live pane) is P9's second
 * half. Every route takes `host` and REFUSES a non-local one by name (400
 * `unsupported-host`): windows are local-only in this version, and
 * `hostId` is a parameter, never a silent local fallback.
 *
 *   GET  /api/agent/window/targets                 the rows I may address + the verb verdicts + the probe
 *   POST /api/agent/window/open      {appId, label?, size?}   start a REGISTRY app on a private display, attach (lane launch-picture-size: `size`
 *                                                     'WxH' = born pinned — 400 bad-size / size_out_of_bounds / pin_unsupported by name); (`exec`/`args`/`cwd` ⇒ 403 exec_is_human: an exec is the user's, §5;
 *                                                     a BROWSER row, or `url`/`keepProfile` ⇒ 403 browser_is_human: the desktop-app browser is the user's, B-bfe6)
 *   POST /api/agent/window/attach    {handle}      lane E (D1): a window NOT SHARED with this session ⇒ 403 not_exposed (snapshot / act /
 *                                                  screenshot / watch / detach refuse it the same; `targets` lists only shared windows);
 *                                                  a shared desktop-app BROWSER attaches like any app (D4; T6's attach refusal retired) —
 *                                                  the answer names the share's MODE (D7: auto resolves here — tree | pixels + why)
 *   POST /api/agent/window/detach    {handle}
 *   POST /api/agent/window/stop      {handle}      lane e2a r3: the OPENER stops its own desktop browser (`--backend desktop-app`);
 *                                                  any other window ⇒ 403 not_your_browser (the user stops it from Desktop apps)
 *   POST /api/agent/window/snapshot  {handle, budget?, text?, under?}   B-4be3: `under` = ONE subtree by a ref of the last snapshot
 *   POST /api/agent/window/act       {handle, verb: click|type|key|scroll|text, ref?, at?, text?, replace?, chord?, action?, button?, direction?, by?, maxBytes?}
 *                                                  (B-4be3: verb text = ONE node's whole text, maxBytes-bounded; a hidden-text node ⇒ 409 text_hidden)
 *                                                  (lane E verify r2: an injection the user's takeover / a revoke cut short answers
 *                                                  409 window_paused / 403 not_exposed WITH `did: {partial: true}`; a Task Group
 *                                                  store that cannot be read ⇒ 503 reach_unreadable, the lease kept)
 *                                                  (lane E: a tree verb under a pixel share ⇒ 409 mode_pixels; a pixel verb on an xpra
 *                                                  window that is not on its display ⇒ 409 window_not_visible (one nobody has looked at
 *                                                  yet is put there by the verb itself, lane window-frames); --at outside the image ⇒ 400 outside_window)
 *   GET  /api/agent/window/screenshot?handle=[&jpeg=1]   image/png (the temp file is removed once sent); `X-Window-Shot` = {handle, w, h,
 *                                                  originX, originY, coords: 'window'|'display', scale, windows, blank} — lane E: the
 *                                                  image is the app's OWN windows and `--at x,y` is a pixel of it. `jpeg=1` (lane window-frames):
 *                                                  a picture whose PNG passes 3.75 MB comes as image/jpeg, with `format` and `pngBytes` in the header
 *   POST /api/agent/window/stream    {handle, format?: mjpeg|bgr|rgb|shared, fps?, quality?, region?: 'x,y,w,h', maxSide?, forSeconds?}
 *                                                  lane window-frames: the window's picture, again and again. NO PICTURE is in the answer: it is
 *                                                  ndjson HELD OPEN — the first line `{ok, handle, format, fps, file, bell, w, h, …}` names the file in
 *                                                  this machine's memory the CLI reads them from, the last `{end: {code, error, pictures, seconds}}` says
 *                                                  what ended them (code null = as asked). The connection IS the stream's life: closed ⇒ ended.
 *                                                  Refused: 409 stream_open / stream_cap / stream_other_machine / stream_own_desktop, 503
 *                                                  stream_no_memory / stream_no_room / stream_unavailable, and whatever refuses a screenshot
 *   POST /api/agent/window/watch     {handle}
 * LANE desktop-handover: a handle `md-<hostId>` is a paired machine's DESKTOP its owner HANDED to the caller (the owner's
 * door: the machine-desktop window) — every verb above routes to src/server/desktop-handover-engine.js (targets lists them as
 * `machines`): screenshot = ONE still of the display, act = click --at / key / type / scroll as the stream's own records;
 * never handed to you ⇒ 403 desktop_not_handed (no verb asks for one), the owner driving ⇒ 409 window_paused, a chord that
 * locks / logs off ⇒ 403 chord_refused, --at outside the still ⇒ 400 outside_display, an agent that predates the ops ⇒ 409
 * host_needs_update (it is never asked)
 *
 * P10 (design §7.6 tier 3 / §6.6, D27 (b)) — the USER'S side of the other
 * class, cookie-authed (NOT under /api/agent/): the switch's state and the
 * agent leases on their real desktop, and their pause / resume — the SAME
 * takeover verdicts a window-live pane uses (`window_paused` for the agent):
 *   GET  /api/window/desktop                       {enabled, setting, leases:[…], note}
 *   POST /api/window/desktop/:handle/pause  {viewerId?}   → engine.takeover
 *   POST /api/window/desktop/:handle/resume {viewerId?}   → engine.handback (explicit)
 */
const express = require('express');
const fs = require('fs');
const DESK = require('../window-desktop');
const { endsWithReply } = require('../server/file-reply.js');
const DH = require('../desktop-handover'); // lane desktop-handover: md-<hostId> handles
const router = express.Router();
const { pressBearer, pressOf } = require('../write-origin.js');   // lane owner-press-attended: an ATTENDED door (a press that wakes an agent) refuses every bearer
const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands

let ctx = null;
function setup(deps) { ctx = deps; }

const LOCAL = new Set(['', 'local']);
function hostOf(req) { const h = (req.method === 'GET' ? req.query.host : req.body?.host); return h == null ? '' : String(h); }
function refuseHost(req, res) {
  const h = hostOf(req);
  if (LOCAL.has(h)) return false;
  res.status(400).json({ error: `window targets are local-only in this version — host ${JSON.stringify(h)} refused`, code: 'unsupported-host' });
  return true;
}
const STATUS = {
  'not-found': 404, not_attached: 404, ref_unknown: 404, app_gone: 404,
  'bad-request': 400, bad_chord: 400, action_unknown: 400, 'unsupported-host': 400, 'exec-not-found': 400, 'cwd-missing': 400, 'needs-wayland': 400,
  window_leased: 409, window_paused: 409, node_has_no_action: 409, node_not_editable: 409, no_focused_node: 409, ref_stale: 409, text_hidden: 409, no_injection_backend: 409, action_refused: 409, cap: 409, 'no-backend': 409, 'backend-not-wired': 409, 'no-display': 409,
  a11y_unavailable: 503, helper_missing: 503, python3_missing: 503, screenshot_unavailable: 503,
  no_utf8_locale: 503, // lane E verify r3 (F3): a non-ASCII text typed as keys, and no UTF-8 locale loads here — nothing was typed
  helper_timeout: 504, helper_error: 502, action_failed: 502, ref_unreadable: 502, inject_failed: 502, screenshot_failed: 502,
  // P10 — the desktop class (src/window-desktop.js REFUSALS) + the user's pause/resume verdicts
  desktop_consent_off: 403, provider_needs_consent: 403, escalation_needs_user: 403, exec_is_human: 403,
  // takeover C3 (T6) → lane E (D4): `open` of a desktop-app BROWSER row (or url / keepProfile) stays the user's act;
  // a browser the USER shares is a target like any app
  browser_is_human: 403,
  not_your_browser: 403, // lane e2a r3: `stop` is the opener's, on its own desktop browser only
  // lane E (src/window-reach.js REFUSALS): reach, the share mode, the pixel road, the user's share routes
  not_exposed: 403, excepted: 403, unknown_shape: 409, except_conflicts: 400, agent_forbidden: 403, mode_pixels: 409, window_not_visible: 409, wake_paced: 409, no_conversation: 409, fork_pending: 409, not_live: 404,
  reach_unreadable: 503, // lane E verify r2 (L4): the Task Group store could not be read — try again (the lease is kept)
  reach_unread_bound: 503, // B-a64a (主开发 r9146): the holder's membership still not read past the lease's bound — its own words, the lease kept
  window_leases_unread: 503, window_reach_unread: 503, // B-f276 slice window-targets (lane lg-recovery): the leases / the share modes HELD — nothing changed, read again by itself
  outside_window: 400, bad_principal: 400, bad_mode: 400, share_local_only: 400,
  'bad-size': 400, size_out_of_bounds: 400, pin_unsupported: 400, not_your_window: 403, // lane e2b + launch-picture-size: a pinned size refused by name
  desktop_injection_refused: 409, no_live_view: 409, tier3_is_a_window_target: 409, no_lease: 409, held: 409, not_taken: 409,
  desktop_window_gone: 404,
  capture_needs_portal: 503, capture_unavailable: 503,
  // lane desktop-handover (src/desktop-handover.js + the engine): a machine's desktop handed to the caller
  desktop_not_handed: 403, chord_refused: 403, desktop_switching: 409, screenshot_first: 409, outside_display: 400, type_too_long: 400, not_ascii: 400,
  host_needs_update: 409, mac_still_pending: 409, no_still: 409, still_stale: 409 /* B-cef0 U2: the owner's window not in view / not playing */, still_wrong_size: 502 /* r6834: the picture's own size is not the stated one */, still_too_big: 413, 'answer-too-large': 413 /* B-7f0b D8: a reply over its op's cap */, still_timeout: 504, still_failed: 502, device_unreachable: 502,
  uipi_blocked: 409, accessibility_permission: 409, unmapped_key: 400, input_unsupported: 409,
  not_found: 404, // fix r2: the machine's stream session is gone (its agent restarted) — the lease ended daemon_gone
  // lane window-frames (src/window-stream.js REFUSALS): a window streamed to its holder
  stream_open: 409, stream_cap: 409, stream_other_machine: 409, stream_own_desktop: 409, stream_ended: 409, stream_too_large: 413, stream_no_memory: 503, stream_no_room: 503, stream_unavailable: 503, stream_failed: 502,
  // B-47aa U1 (src/window-fill.js): the window fill's refusals, each with its recipe in the words
  fill_ask_remote: 409, fill_ask_real_desktop: 409, fill_ask_shared_desktop: 409, fill_ask_open: 409, fill_ask_row: 400, fill_ask_empty: 400,
};
function fail(res, e) {
  const code = e?.code || null;
  const body = { error: String(e?.message || e), code };
  for (const k of ['node', 'backends', 'holder', 'since', 'takenAt', 'setting', 'verb', 'class', 'origin', 'yourDesktop', 'lease', 'handle', 'mode', 'resolvedMode', 'plan', 'nodes', 'did', 'reason', 'display']) if (e && e[k] !== undefined) body[k] = e[k]; // `did` (r2, L5): {partial:true} — a cancelled act that may have partly landed; `reason` (mirror red on 2.369.181): {code, why} — what an auto snapshot saw when it folded an unreachable tree into mode_pixels
  res.status(STATUS[code] || 500).json(body);
}
function engineOr503(res) {
  if (ctx?.engine) return ctx.engine;
  res.status(503).json({ error: 'window targets are not available in this process', code: 'no-engine' });
  return null;
}
function agentFacts(req, res, engine) {
  const token = agentTokenOf(req);
  if (!token || !String(token).startsWith('vsst_')) { res.status(401).json({ error: 'missing session token', code: 'unauthorized' }); return null; }
  const f = engine.factsForToken(token);
  if (!f) { res.status(401).json({ error: 'unknown session token', code: 'unauthorized' }); return null; }
  return f;
}
const HANDLE_RE = /^[A-Za-z0-9._-]{1,80}$/;
function handleOf(req, res) {
  const h = String((req.method === 'GET' ? req.query.handle : req.body?.handle) || '');
  if (!HANDLE_RE.test(h)) { res.status(400).json({ error: 'handle required (`vibespace-window list`)', code: 'bad-request' }); return null; }
  return h;
}
/** lane desktop-handover: an `md-<hostId>` handle → the hand-over engine (null = a window handle: the window engine's). */
function machineOf(h, res) {
  if (!DH.isMachineHandle(h)) return null;
  if (ctx?.handover) return ctx.handover;
  res.status(503).json({ error: 'the machine-desktop hand-over is not available in this process', code: 'no-engine' });
  return false;
}

// B-47aa U1 (主开发 r6158/r6159): THE AGENT ASKS the person to fill a shared window from the vault — rows, never values. The answer
// is a purpose; at the end ONE sentence (how many rows) rides its next turn, and `GET …/fill/:purpose` reads it. No route of the
// agent's ever answers a value, a length or which row.
function fillOr503(res) {
  if (ctx?.fill) return ctx.fill;
  res.status(503).json({ error: 'the window fill is not available in this process (no vault here)', code: 'no-engine' });
  return null;
}
router.post('/api/agent/window/fill-ask', (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const fill = fillOr503(res); if (!fill) return;
  const b = req.body || {};
  try {
    const plains = Array.isArray(b.plain) ? b.plain.map((p) => (p && typeof p === 'object' ? { label: p.label, value: p.value } : null)).filter(Boolean) : [];
    const r = fill.ask(f, { handle: h, rows: Array.isArray(b.rows) ? b.rows.map(String) : [], plains, why: b.why });
    res.json({ ok: true, handle: h, purpose: r.purpose, rows: r.rows, answer: r.answer });
  } catch (e) { fail(res, e); }
});
router.get('/api/agent/window/fill/:purpose', (req, res) => {
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const fill = fillOr503(res); if (!fill) return;
  const st = fill.statusFor(String(req.params.purpose || ''), f.sessionId);
  if (!st) return res.status(404).json({ error: 'no fill of yours with that purpose', code: 'not-found' });
  res.json(st);
});
router.post('/api/agent/window/fill/:purpose/withdraw', async (req, res) => {
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const fill = fillOr503(res); if (!fill) return;
  const r = await fill.withdraw(String(req.params.purpose || ''), f.sessionId);
  if (!r.ok) return res.status(STATUS[r.code] || 409).json({ error: r.why, code: r.code });
  res.json({ ok: true, how: r.how, typed: r.typed });
});
router.get('/api/agent/window/targets', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  try { const r = await engine.list(f); res.json(ctx.handover ? { ...r, machines: ctx.handover.rowsFor(f) } : r); } catch (e) { fail(res, e); } // lane desktop-handover: the desktops handed to the caller
});
// lane e2a r3 (verify r1 #0's door): the OPENER stops its own desktop browser (only a record its `--backend desktop-app` opened)
router.post('/api/agent/window/stop', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  try { res.json(await engine.stopOwn(h, f)); } catch (e) { fail(res, e); }
});
// lane e2b (§E2.2): the OPENER pins its own desktop browser's pixel size (`vibespace-window size <handle> WxH | auto`)
router.post('/api/agent/window/size', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  try { res.json(await engine.setSize(h, req.body ? req.body.size : undefined, f)); } catch (e) { fail(res, e); }
});
// lane e2c (§E2.3): the OPENER switches its own desktop browser's interaction mode (`vibespace-window mode <handle> tree|pixels|auto`)
router.post('/api/agent/window/mode', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  try { res.json(await engine.setLaunchMode(h, req.body ? req.body.mode : undefined, f)); } catch (e) { fail(res, e); }
});
router.post('/api/agent/window/open', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  try { res.json(await engine.open(req.body || {}, f)); } catch (e) { fail(res, e); }
});
router.post('/api/agent/window/attach', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const mh = machineOf(h, res); if (mh === false) return; if (mh) { try { res.json(mh.attach(h, f)); } catch (e) { fail(res, e); } return; }
  // lane E (D7): the attach answers the share's mode — auto is resolved here (a probe of the app's tree)
  try { res.json(typeof engine.attachWithMode === 'function' ? await engine.attachWithMode(h, f) : engine.attach(h, f)); } catch (e) { fail(res, e); }
});
router.post('/api/agent/window/detach', (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const mh = machineOf(h, res); if (mh === false) return;
  try { res.json(mh ? mh.detach(h, f) : engine.detach(h, f)); } catch (e) { fail(res, e); }
});
router.post('/api/agent/window/snapshot', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const mh = machineOf(h, res); if (mh === false) return;
  try { res.json(mh ? mh.snapshot(h, f) : await engine.snapshot(h, f, { budget: req.body?.budget, text: req.body?.text !== false, under: req.body?.under ?? null })); } catch (e) { fail(res, e); }   // B-4be3: `under` = ONE subtree by a ref
});
router.post('/api/agent/window/act', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const mh = machineOf(h, res); if (mh === false) return;
  try { res.json(mh ? await mh.act(h, f, req.body || {}) : await engine.act(h, f, req.body || {})); } catch (e) { fail(res, e); }
});
/** B-dbb4 + B-cef0 U2: X-Window-Shot is a HEADER, and a header value is latin-1 only — every other character (a window's title, a
 *  Mac still's note with its dash) is a JSON \u escape; the CLI's JSON.parse gives it back. BOTH screenshot replies use this ONE door
 *  (Node's setHeader throws on a character past latin-1: the agent would get an error in place of its picture). */
function shotHeader(o) { return JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); }
router.get('/api/agent/window/screenshot', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const mh = machineOf(h, res); if (mh === false) return;
  if (mh) { // lane desktop-handover: ONE still of the handed machine's display, in memory (no temp file)
    try { const r = await mh.screenshot(h, f); res.setHeader('Content-Type', 'image/png'); res.setHeader('X-Window-Shot', shotHeader({ handle: r.handle, w: r.w, h: r.h, originX: r.originX, originY: r.originY, coords: 'display', scale: 1, display: r.display, machine: r.machine, blank: false, ...(r.source ? { source: r.source, ageMs: r.ageMs, note: r.note } : {}) })); /* B-cef0 U2: a Mac's still says what it is (its note has a dash past latin-1: shotHeader escapes it) */ res.end(r.png); } catch (e) { fail(res, e); }
    return;
  }
  try {
    const r = await engine.screenshot(h, f, { jpeg: req.query.jpeg === '1' }); // lane window-frames: only a caller that asked gets a JPEG, for a picture too large as a PNG
    res.setHeader('Content-Type', r.format === 'jpeg' ? 'image/jpeg' : 'image/png');
    // B-dbb4: the app's windows this image does not show ride the header too — a header value is latin-1 only, so every other
    // character of a window's title is a JSON \\u escape (the CLI's JSON.parse gives it back) — shotHeader, the one door of both replies
    res.setHeader('X-Window-Shot', shotHeader({ handle: r.handle, w: r.w, h: r.h, x: r.x, y: r.y, originX: r.originX ?? r.x, originY: r.originY ?? r.y, coords: r.coords || 'display', scale: r.scale || 1, windows: r.windows ?? null, blank: !!r.blank, cropped: r.cropped, ...(r.format === 'jpeg' ? { format: 'jpeg', pngBytes: r.pngBytes ?? null } : {}), ...(r.subject && typeof r.subject === 'object' ? { subject: r.subject } : {}), ...(Array.isArray(r.unshown) && r.unshown.length ? { unshown: r.unshown, note: r.note || '' } : {}) }));
    const done = () => { fs.promises.unlink(r.file).catch(() => { /* gone */ }); };   // B-574d U1: the served image removed off the loop
    const s = fs.createReadStream(r.file);
    // the train's order (its error heard first) with the release's law: r11079 (d) the refusal carries none of the picture's headers;
    // B-a1c5 L7 a picture cut after its first byte is destroyed, never ended clean
    s.on('error', (e) => { done(); if (!res.headersSent) { res.removeHeader('X-Window-Shot'); fail(res, e); } else res.destroy(); }); s.on('close', done);
    endsWithReply(s, res);   // …and the picture's file is removed then too (`done`)
    s.pipe(res);
  } catch (e) { fail(res, e); }
});
/** Lane window-frames: the control line of ONE stream, held open for its life. The pictures are not in it: the CLI reads them from the
 *  file the first line names. Its command gone (a closed connection, also while the stream is still started) ends the stream. */
router.post('/api/agent/window/stream', async (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  if (DH.isMachineHandle(h)) return fail(res, { code: 'stream_other_machine', message: `${h} is a machine's desktop — it is read one picture at a time: \`vibespace-window screenshot ${h}\`` });
  const left = new AbortController();
  res.on('close', () => left.abort());
  try {
    const r = await engine.stream(h, f, req.body || {}, { signal: left.signal });
    const line = (o) => { if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(o) + '\n'); };
    res.setHeader('Content-Type', 'application/x-ndjson'); res.setHeader('Cache-Control', 'no-store, no-transform'); res.setHeader('X-Accel-Buffering', 'no');   // a line goes out as it is written
    line({ ok: true, handle: r.handle, format: r.ask.format, fps: r.ask.fps, region: r.ask.region, ...r.first });
    const end = await r.done;
    line({ end });
    res.end();
  } catch (e) { if (!res.headersSent && !res.destroyed) fail(res, e); else res.destroy(); }
});
router.post('/api/agent/window/watch', (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const f = agentFacts(req, res, engine); if (!f) return;
  const h = handleOf(req, res); if (!h) return;
  const mh = machineOf(h, res); if (mh === false) return;
  try { res.json(mh ? mh.watch(h, f) : engine.watch(h, f)); } catch (e) { fail(res, e); }
});

// ── P10: the user's side of the desktop class (cookie auth by mount position — not an agent route) ──
const VIEWER_RE = /^[A-Za-z0-9._:-]{1,64}$/;
function desktopHandleOf(req, res) {
  const h = String(req.params.handle || '');
  if (!DESK.isDesktopHandle(h)) { res.status(400).json({ error: `${JSON.stringify(h)} is not a desktop window handle (dw-<pid>)`, code: 'bad-request' }); return null; }
  return h;
}
router.get('/api/window/desktop', (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  try {
    engine.enforceConsent();
    const enabled = engine.desktopEnabled();
    res.json({ enabled, setting: DESK.SETTING_KEY, leases: engine.desktopLeases(), idleMs: engine.takeoverIdleMs(), note: enabled ? 'agents may address applications on your real desktop (marked rows); pausing one refuses its verbs with window_paused until you resume; turning the switch off drops every such lease at once' : DESK.consentVerdict({ enabled: false }).why });
  } catch (e) { fail(res, e); }
});
router.post('/api/window/desktop/:handle/pause', (req, res) => {
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const h = desktopHandleOf(req, res); if (!h) return;
  const viewerId = req.body?.viewerId != null && VIEWER_RE.test(String(req.body.viewerId)) ? String(req.body.viewerId) : 'user';
  try { const r = engine.takeover({ handle: h, viewerId, holderAlive: true }); if (!r.ok) return fail(res, { code: r.code, message: r.error }); res.json({ ok: true, already: !!r.already, lease: r.lease }); } catch (e) { fail(res, e); }
});
router.post('/api/window/desktop/:handle/resume', (req, res) => {
  if (pressBearer(req.headers)) return fail(res, { code: 'agent_forbidden', message: 'a press that wakes an agent is the user\'s — a bearer token (an agent, a job, an automation key) cannot make one' });
  if (refuseHost(req, res)) return;
  const engine = engineOr503(res); if (!engine) return;
  const h = desktopHandleOf(req, res); if (!h) return;
  const viewerId = req.body?.viewerId != null && VIEWER_RE.test(String(req.body.viewerId)) ? String(req.body.viewerId) : null;
  try { const r = engine.handback({ handle: h, viewerId, cause: 'explicit', pressed: pressOf(req) }); if (!r.ok) return fail(res, { code: r.code, message: r.error }); res.json({ ok: true, cause: r.cause, heldMs: r.heldMs, byHolder: r.byHolder, lease: r.lease }); } catch (e) { fail(res, e); }
});

module.exports = { router, setup, STATUS };
