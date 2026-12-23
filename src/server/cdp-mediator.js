'use strict';
/**
 * THE CDP-MEDIATING PROXY — ORCH (docs/design-agent-browser-v2.md §6.2 / §6.5 /
 * D6, agent browser P6 "hard mediation").
 *
 * One loopback http server, started LAZILY (a fresh instance listens on
 * nothing until the first grant), serving every mediated lease its OWN url:
 *   GET /m/<token>/json/version        the upstream's answer, endpoint re-pointed
 *   GET /m/<token>/json[/list]         only the lease's targets, endpoints re-pointed
 *   WS  /m/<token>/devtools/browser    the browser endpoint, every message JUDGED
 *   WS  /m/<token>/devtools/page/<id>  a page endpoint, in scope only
 * The RULES are PURE (src/browser-mediation.js over the census src/cdp-census.js):
 * scope over `Target.*`, the typed `browser_paused` refusal while the user
 * drives (a live callback the keeper hands the grant — read PER MESSAGE, never
 * cached), the whole-browser acts refused outright. A method with no census row
 * is refused by name WHOEVER drives (lane chrome-157; verify r4 refused it only
 * while paused) and named in the journal once per method per run — BOUNDED
 * (lane chrome-157 r2): a name that is not a CDP method's shape is refused
 * `bad_message` and only counted; at most UNCLASSIFIED_SAY names a run are
 * journalled and UNCLASSIFIED_KEEP a grant listed, the rest counted. The
 * refusal names the browser of ITS connection (read at each wire).
 * THE TAKEOVER INTERRUPTS (the owner's ruling, 2026-09-27 — "直接打断所有脚本和
 * agent操作"): `interrupt({profileId, browserKey})` (the keeper calls it at the
 * takeover instant) answers every call of the lease still waiting on the browser
 * whose class is refused while the user drives with `browser_interrupted` AT ONCE
 * and sends `Runtime.terminateExecution` on the sessions of the aborted script
 * calls (the PURE plan: browser-mediation.interruptPlan); the browser's late reply
 * to an aborted call is swallowed (its scope growth still applied — a tab it
 * created stays the lease's, so the revoke closes it). The retired r4 switch
 * `browser.fenceScriptsWhileDriven` is not read here any more. This file does the I/O only: the upstream socket is
 * opened HERE (the raw endpoint never leaves the server), a refusal is a CDP
 * error the client reads by id, an event the lease may not see is dropped.
 *
 * Invariants:
 *   · a grant is one per (profile, conversation) — the lease's own unit — and
 *     its token is minted ONCE for the lease's life in this process; the
 *     upstream is RE-POINTED when the profile's browser restarts (its live
 *     connections close 1012 `browser_restarting` — the next command
 *     reconnects through the same url) and NULLED when it stops;
 *   · revoking a grant closes its connections 1008 `lease_gone` — a session
 *     whose lease dropped keeps nothing;
 *   · an unknown token answers 404 on every path (never 403: an unknown path
 *     confirms nothing); an out-of-scope page endpoint answers 403 by name;
 *   · the client is upgraded only AFTER the upstream socket is open, so no
 *     message is ever queued into a socket that may not come — an upstream
 *     that cannot be reached answers 502 on the upgrade;
 *   · a client PARKED on that open is wired only if its grant still stands:
 *     revoke / repoint / shutdown terminate the grant's parked upstreams, and
 *     the open re-checks the grant (still granted, the mediator not closed,
 *     the url it dialed still the target's CURRENT one) — else 503 by name,
 *     never a connection no grant owns (verify r3 M3);
 *   · a browser is read no faster than its client takes (row B-54e3, 主开发 r15625 (b); src/slow-reader.js wsFlow, the live view's
 *     numbers): past 8 MiB held for ONE client — in its socket or waiting for the scrub — that client's upstream is paused, below
 *     1 MiB it goes on; a message is taken whole. A client that takes no byte for READS_NOTHING_MS while paused loses ITS connection
 *     (1008 `client_read_nothing`; the journal; one free notice to its conversation), never the browser nor another client's;
 *   · nothing is logged with a token or a raw url in it.
 * lane browser-shared-profile-freeze: a grant has a MODE — 'mediated' (the above) or 'scope' (an AGENT's lease of a profile
 * its conversations share cooperatively, `owner`): every call passes as written (M.judgeScope — no census class, no takeover
 * fence, no interrupt, no new-window rewrite; the whole-profile law and its download window DO hold there — lane chrome-157) and the
 * connection discovers only the lease's own targets (the same scope rules);
 * revoking it closes its connections, never its tabs (a detached conversation's page stays, as on that road). Measured: one
 * new tab that could not answer at birth held EVERY attached driver's next command 20–60 s (browser-mediation.js).
 * Gate: test-browser-mediation (fast: the real proxy over a fake CDP upstream)
 * + test-browser-mediation-chrome (heavy: the real chrome — the §6.2 exit).
 */
const http = require('http');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');
const M = require('../browser-mediation.js');
const LARGE = require('../cdp-large-reply.js');
const SLOW = require('../slow-reader.js');
const { backpressureVerdict } = require('../browser-stream.js');

const MAX_PAYLOAD = 256 * 1024 * 1024; // a Page.captureScreenshot / printToPDF answer can be tens of MB
// 主开发 r2445 (lane lg-vault-file, the frame scrub's worker): what may WAIT for one client behind a frame scrubbed off the loop —
// in UTF-8 bytes (law 6; counted by Buffer.byteLength, never a string's length — 主开发 r3342 (6)); a lone frame always leaves (up to
// MAX_PAYLOAD), a browser frame past the bound behind others is withheld by name; the mediator's own frames are never withheld by it
const CLIENT_QUEUE_MAX_BYTES = 64 * 1024 * 1024;
const FRAME_WITHHELD_CODE = 'frame_withheld';
const frameWithheldWords = (why) => `VibeSpace withheld this answer whole: a frame this large is scrubbed of the vault's values off the hub's loop, and that scrub could not answer (${String(why || 'no answer').slice(0, 120)}). Nothing of it is shown unscrubbed; ask for a smaller part (a narrower query, a clip)`;
/** The ids the proxy uses for ITS OWN calls upstream (the takeover's Runtime.terminateExecution): counted DOWN from
 *  here (CDP ids are int32; a daemon counts up from 1), never one a client has pending on that connection. */
const INTERNAL_ID_BASE = 2000000000;
const SPENT_CREDIT_REPLY_MS = 10000; // verify r3: how long a SPENT credit waits for the browser's own answer before its receipt says no_reply
const UPSTREAM_OPEN_MS = 8000;
const FETCH_MS = 4000;
// lane chrome-157 (THE WINDOW): how long a lapsed window remembers its lease (a download its tab begins later is canceled); a hub
// start's put-back: tries, the gap between them (× the try), and how long a grant waits for it
const ADOPT_TRIES = 3, ADOPT_GAP_MS = 1000;
// the closure list S7: the first grant waits out EVERY try of the adoption (each bounded by FETCH_MS, the gaps growing) — a try never lands after a grant
const ADOPT_WAIT_MS = ADOPT_TRIES * FETCH_MS + ADOPT_GAP_MS * (ADOPT_TRIES * (ADOPT_TRIES - 1)) / 2 + 1000;
// a download's guid is kept a moment past its end so every copy the lease asked for (a page session's and the browser's) is delivered
const DOWNLOAD_ENDED_KEEP_MS = 5000;
// the reasons a lease is told about a download its own tab began (said once until its next set)
const PUTBACK_GAP_MS = 500;   // B-0645 (2): between the hub's own put-back tries
const BEGIN_TOLD = new Set([M.NO_WINDOW_TOLD, M.OTHER_WINDOW_TOLD, M.PLACE_UNKNOWN_TOLD, M.OWN_CONTEXT_TOLD, M.UNSEEN_BEGIN_TOLD]);
/** lane chrome-157 r2 (主开发's MUST): what an agent's invented method names may cost — the grant's view lists at most
 *  UNCLASSIFIED_KEEP names (it rides the keeper's digest to every client), the journal says at most UNCLASSIFIED_SAY a run
 *  (one line each, then ONE line that the rest go uncounted line by line, and the count at shutdown). Only a SHAPED name
 *  (browser-mediation.methodShaped: Domain.method, letters, ≤ 100 characters) is ever kept or written. */
const UNCLASSIFIED_KEEP = 32;
const UNCLASSIFIED_SAY = 64;
/** A connection whose /json/version read failed asks again at its next unclassified refusal, no sooner than this. */
const VERSION_RETRY_MS = 5000;
/** The status text a PARKED client is refused with (503) when its grant moved during the upstream's open — keyed by
 *  the close reason the grant's live connections get (verify r3 M3). */
const REFUSE_TEXT = Object.freeze({ lease_gone: 'Lease Gone', browser_restarting: 'Browser Restarting', browser_stopped: 'Browser Stopped', server_shutdown: 'Server Shutting Down' });

function create({ clientQueueMaxBytes = CLIENT_QUEUE_MAX_BYTES /* r2445 law 6: a suite's seam */, log = console, now = Date.now, versionRetryMs = VERSION_RETRY_MS, largePast = LARGE.LARGE_PAST /* a suite's seam */, readsNothingMs = SLOW.READS_NOTHING_MS, lookEvery = null /* a suite's seam: the slow client's looks by its own hand */, windowBoundMs = M.WINDOW_BOUND_MS, windowAnswerMs = FETCH_MS, loginFence: initLoginFence = null } = {}) {   // (lane chrome-157: a suite's world shortens THE WINDOW's bound)
  /** lane chrome-157: the methods an unclassified refusal was said for in the journal, this RUN of this mediator (the hub makes
   *  ONE a run) — once a method, never per call; r2: at most UNCLASSIFIED_SAY of them, the rest counted (`unsaid`) */
  const unclassifiedSaid = new Set();
  /** lane chrome-157 — THE WINDOW (the .401 read, 主开发 2026-11-13, W1–W6): ONE state per PROFILE, decided by the PURE
   *  M.windowStep; this file only executes it (stepWindow). profileId → {st, timer, conn (the owner's setting connection),
   *  upstream, browserKey}. `adopting`: a hub start's put-back of a profile (adopt), awaited before that profile's first grant. */
  const windows = new Map();
  const adopting = new Map();
  const toldListeners = new Set();   // (lane chrome-157, the closure list S2 / S5: the keeper's notice road)
  const tell = (ev) => { for (const fn of toldListeners) { try { fn(ev); } catch (e) { log.warn?.(`[cdp-mediator] a told listener threw — ${e && e.message}`); } } };
  const folderListeners = new Set();   // B-0645 cure: {kind: 'lost' | 'back', profileId, browserKey} — the keeper's For-you notice of a folder not confirmed put back
  const emitFolder = (ev) => { for (const fn of folderListeners) { try { fn(ev); } catch (e) { log.warn?.(`[cdp-mediator] a folder listener threw — ${e && e.message}`); } } };
  let unsaid = 0, sayFull = false, malformedSaid = false;
  const grants = new Map();   // token → grant
  const byKey = new Map();    // grantKey → token
  let server = null, wss = null, port = null, listening = null, closed = false;
  let loginFence = initLoginFence && typeof initLoginFence === 'object' ? initLoginFence : null;
  function setLoginFence(f) { loginFence = f && typeof f === 'object' ? f : null; }
  // B-f1b5 (主开发 r11590 / r11594): THE PLACE GATE — the keeper's location hold and its ONE wait, handed in (as the login fence is):
  // { listsSites(profileId), listed(profileId, url), placedNow(profileId, targetId), readyFor(profileId, targetId) → Promise<{placed,
  // armed, ms, why}>, navigate(profileId, targetId, url) → Promise<{ok, error}>, close(profileId, targetId) → Promise }. null: no gate.
  let placeGate = null;
  function setPlaceGate(f) { placeGate = f && typeof f === 'object' && typeof f.listsSites === 'function' && typeof f.readyFor === 'function' ? guardedGate(f) : null; }
  /** r11807: the gate's two other LOOKS the body calls (`listed`, `placedNow`) ride the same catch as `listsSites` — a look that throws, or
   *  a gate that lacks it, answers null (NOT READ), never an uncaught throw in a socket's handler (the agent's call would get no answer at
   *  all). The body reads `listed` null as not read (refused by name, said once) and `placedNow` null as not shown placed (the one wait). */
  function guardedGate(f) {
    const looked = (name) => (...a) => { try { if (typeof f[name] !== 'function') return null; const v = f[name](...a); return v === null || v === undefined ? null : !!v; } catch { return null; } };   // r11867 R1/R2: a look that answers null (a profile no longer found, an address that does not parse) is NOT READ too, never «no»
    return { ...f, listed: looked('listed'), placedNow: looked('placedNow') };
  }

  const view = (g) => M.grantView(g);
  function mintToken() { for (;;) { const t = crypto.randomBytes(24).toString('base64url'); if (M.isToken(t) && !grants.has(t)) return t; } }
  const upstreamHttp = (g) => { try { const u = new URL(String(g.upstream).replace(/^ws(s?):\/\//, 'http$1://')); return { host: u.hostname, port: Number(u.port) || 80 }; } catch { return null; } };
  const upstreamPageUrl = (g, targetId) => { try { const u = new URL(String(g.upstream)); return `${u.protocol}//${u.host}/devtools/page/${targetId}`; } catch { return null; } };

  // ── the http side ──
  function fetchJson(g, pathname) {
    return new Promise((resolve) => {
      const h = upstreamHttp(g);
      if (!h) return resolve({ ok: false, status: 502, error: 'no upstream' });
      let done = false; const fin = (r) => { if (!done) { done = true; resolve(r); } };
      try {
        const req = http.get({ host: h.host, port: h.port, path: pathname, timeout: FETCH_MS }, (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (c) => { if (body.length < 4 * 1024 * 1024) body += c; });
          res.on('end', () => { let j = null; try { j = JSON.parse(body); } catch { j = null; } fin(res.statusCode === 200 && j !== null ? { ok: true, json: j } : { ok: false, status: 502, error: `upstream answered ${res.statusCode}` }); });
        });
        req.on('timeout', () => req.destroy(new Error('timeout')));
        req.on('error', (e) => fin({ ok: false, status: 502, error: e.message }));
      } catch (e) { fin({ ok: false, status: 502, error: e.message }); }
    });
  }
  const answer = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
  async function onRequest(req, res) {
    const p = M.parseMediatedPath(req.url || '');
    const g = p ? grants.get(p.token) : null;
    if (!p || !g) return answer(res, 404, { error: 'not found' });
    if (req.method !== 'GET') return answer(res, 405, { error: 'GET only' });
    // row B-a64a (r9197 (1)): THE HTTP SIDE of the scoped address reads the unread pause FIRST — past the bound list and version alike
    // answer its code (the lease's tabs, their url and title, are told no more)
    if (unreadStateOf(g)) { const uf = unreadFactOf(g); return answer(res, 409, { error: uf.code, message: uf.error }); }
    if (!g.upstream) return answer(res, 503, { error: 'browser_stopped', message: 'this profile\'s browser is not running — the next attach starts it' });
    g.lastUsedAt = now();
    if (p.kind === 'version') {
      const r = await fetchJson(g, '/json/version');
      if (!r.ok) return answer(res, r.status, { error: 'upstream_unreachable', message: r.error });
      return answer(res, 200, M.versionAnswer(r.json, { port, token: g.token }));
    }
    if (p.kind === 'list') {
      const r = await fetchJson(g, '/json/list');
      if (!r.ok) return answer(res, r.status, { error: 'upstream_unreachable', message: r.error });
      return answer(res, 200, M.listAnswer(r.json, g.scope, { port, token: g.token }));
    }
    return answer(res, 404, { error: 'not found' });
  }

  // ── the websocket side ──
  const rawRefuse = (socket, status, text) => { try { socket.write(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); } catch { /* gone */ } try { socket.destroy(); } catch { /* gone */ } };
  function onUpgrade(req, socket, head) {
    const p = M.parseMediatedPath(req.url || '');
    const g = p ? grants.get(p.token) : null;
    if (!p || !g || (p.kind !== 'browser' && p.kind !== 'page')) return rawRefuse(socket, 404, 'Not Found');
    if (!g.upstream) return rawRefuse(socket, 503, 'Browser Stopped');
    if (p.kind === 'page' && !M.inScope(g.scope, p.targetId)) return rawRefuse(socket, 403, 'Target Out Of Scope');
    const upUrl = p.kind === 'browser' ? g.upstream : upstreamPageUrl(g, p.targetId);
    if (!upUrl) return rawRefuse(socket, 502, 'Bad Upstream');
    let up;
    try { const uo = { maxPayload: MAX_PAYLOAD, perMessageDeflate: false, handshakeTimeout: UPSTREAM_OPEN_MS }; up = p.kind === 'page' ? require('./browser-viewport.js').openPageSocket(upUrl, uo, WebSocket, 'the agent\'s own page socket') : new WebSocket(upUrl, uo); } catch { return rawRefuse(socket, 502, 'Bad Upstream'); } // B-8b15 stage 2 (r9270, small): the agent's own page socket is made by the viewport's ONE opener — its close tells the same listener (the door reads the tab back)
    let settled = false;
    // THE PARK IS THE GRANT'S (verify r3 M3): revoke / repoint / shutdown end it by name (closeConns) — a connection
    // opened for a grant that is gone would be in no grant's `conns`, so no revoke, repoint or shutdown could reach it
    const park = { up, why: null };
    g.pendingUps.add(park);
    // THE CLIENT SOCKET IS PARKED while the upstream opens (up to UPSTREAM_OPEN_MS) with NO error listener of its own
    // (node's http server removed its at 'upgrade'; ws adds one only inside handleUpgrade) — a client that RESETS
    // meanwhile was an unhandled 'error' ⇒ the hub's uncaughtException exit (the desktop bridge's verify r2 F1, the
    // same shape here). Listened BEFORE the park; a client gone before the upstream opened closes that upstream
    // (it was left open — a CDP connection nobody reads), and the listener is handed to ws's own at the upgrade.
    const parkedError = () => { try { socket.destroy(); } catch { /* gone */ } };
    const parkedGone = () => { if (!settled) { settled = true; try { up.terminate(); } catch { /* none */ } } };
    socket.on('error', parkedError);
    socket.once('close', parkedGone);
    up.once('error', (e) => {
      g.pendingUps.delete(park);
      if (settled) return;
      settled = true;
      if (park.why) return rawRefuse(socket, 503, park.why); // terminated by revoke / repoint / shutdown — said by name
      log.warn?.(`[cdp-mediator] upstream refused a ${p.kind} connection for ${g.profileId}/${g.browserKey}: ${e && e.message}`);
      rawRefuse(socket, 502, 'Upstream Unreachable');
    });
    up.once('open', () => {
      g.pendingUps.delete(park);
      if (settled) { try { up.close(); } catch { /* none */ } return; }
      settled = true;
      socket.removeListener('close', parkedGone);
      const why = park.why || (closed ? REFUSE_TEXT.server_shutdown : grants.get(g.token) !== g ? REFUSE_TEXT.lease_gone : !g.upstream ? REFUSE_TEXT.browser_stopped : upUrl !== (p.kind === 'browser' ? g.upstream : upstreamPageUrl(g, p.targetId)) ? REFUSE_TEXT.browser_restarting : null);
      if (why) { try { up.close(); } catch { /* none */ } return rawRefuse(socket, 503, why); } // the grant moved while the client waited (verify r3 M3)
      if (socket.destroyed || !socket.readable || !socket.writable) { try { up.close(); } catch { /* none */ } try { socket.destroy(); } catch { /* gone */ } return; } // half-closed: ws would drop it without its callback
      socket.removeListener('error', parkedError); // ws attaches its own, synchronously, at the top of handleUpgrade
      wss.handleUpgrade(req, socket, head, (ws) => wire(g, p, ws, up));
    });
  }
  function epochFor(profileId, tid) {
    if (!tid || !loginFence || typeof loginFence.fillEpochOf !== 'function') return 0;
    return Number(loginFence.fillEpochOf(profileId, tid)) || 0;
  }
  function liveFillFor(profileId, tid) {
    if (!tid || !loginFence || typeof loginFence.liveFillTarget !== 'function') return null;
    return loginFence.liveFillTarget(profileId, tid) || null;
  }
  /** lane chrome-157 (vault-login round 32, the one check): a fenced tab's top-frame navigation carries its next address to the
   *  agent; when the hub finds the typed value in that address the event names the address at the fill, as the listing does (the
   *  tab stays fenced, so nothing else of the new document is read). Returns the event to send. */
  function maskShownNav(profileId, tid, ev, lf) {
    const fr = ev && ev.method === 'Page.frameNavigated' && ev.params && ev.params.frame;
    if (!fr || fr.parentId || !lf || !loginFence || typeof loginFence.navShowsValue !== 'function') return ev;
    let shown = false;
    try { shown = Boolean(loginFence.navShowsValue(profileId, tid, `${fr.url || ''}${fr.urlFragment || ''} ${fr.unreachableUrl || ''}`)); } catch { shown = true; }
    if (!shown) return ev;
    const at = String(lf.urlAtFill || '');
    const frame = { ...fr, url: at };
    delete frame.urlFragment;
    if (frame.unreachableUrl) frame.unreachableUrl = at;
    return { ...ev, params: { ...ev.params, frame } };
  }
  function resolveCallTarget(p, g, msg, sid) {
    if (p.kind === 'page') return { tid: p.targetId || null, unknownSession: false, wrapped: false, innerMethod: null, innerParams: null, innerParamTid: null };
    if (msg.method === 'Target.sendMessageToTarget') {
      const innerSid = msg.params && typeof msg.params.sessionId === 'string' && msg.params.sessionId ? msg.params.sessionId : null;
      const mappedTid = innerSid && g.scope ? g.scope.sessions.get(innerSid) || null : null;
      const paramTid = !innerSid && msg.params && typeof msg.params.targetId === 'string' && msg.params.targetId ? msg.params.targetId : null;
      const tid = mappedTid || (paramTid && (!g.scope || !g.scope.targets || g.scope.targets.has(paramTid)) ? paramTid : null);
      let inner = null;
      if (msg.params && typeof msg.params.message === 'string') {
        try { inner = JSON.parse(msg.params.message); } catch { inner = null; }
      }
      const badInner = !inner || typeof inner !== 'object' || typeof inner.method !== 'string' || inner.method === 'Target.sendMessageToTarget';
      const innerParams = !badInner && inner.params && typeof inner.params === 'object' ? inner.params : null;
      const innerParamTid = innerParams && typeof innerParams.targetId === 'string' && innerParams.targetId ? innerParams.targetId : null;
      return { tid, unknownSession: !tid || badInner, wrapped: true, innerMethod: badInner ? null : inner.method, innerParams, innerParamTid };
    }
    if (sid) {
      const tid = g.scope ? g.scope.sessions.get(sid) || null : null;
      return { tid, unknownSession: !tid, wrapped: false, innerMethod: null, innerParams: null, innerParamTid: null };
    }
    const tid = msg.params && typeof msg.params.targetId === 'string' && msg.params.targetId ? msg.params.targetId : null;
    return { tid, unknownSession: false, wrapped: false, innerMethod: null, innerParams: null, innerParamTid: null };
  }
  const heldVerdict = (held, paused) => backpressureVerdict([held], paused);
  /** row B-54e3: A CONNECTION THAT RESTED READS ITS EVENTS LATE. The vault's fence judges an event as it is read; a login filled, and
   *  gone again, while the browser side rested is no live fill by then. So the rest begins with what stands filled and each tab's fill
   *  count; at its end the tabs where that moved (`conn.late`) keep the fence for what the browser said meanwhile: until it answers a
   *  call of the hub's own, sent then, behind all of it. A tab OPENED meanwhile is not known yet (its announcement is unread too): where the
   *  profile's sum moved, a tab the rest did not know (`knew`) is late as well. ONE ENTRY A REST, gone with its own answer: a slow client's next
   *  rest may begin before that is read. Nothing filled meanwhile: nothing kept, nothing sent. */
  const isLate = (lates, t) => lates.some((l) => l.tabs.has(t) || Boolean(l.knew && !l.knew.has(t)));
  function fenceLate(g, conn, rests) {
    if (!loginFence) return;
    const tabs = new Set([conn.targetId, ...(g.scope ? [...g.scope.targets, ...g.scope.sessions.values()] : [])].filter(Boolean));
    const any = typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId), sum = typeof loginFence.fillEpochOf === 'function' ? Number(loginFence.fillEpochOf(g.profileId, null)) || 0 : 0;
    if (rests) { conn.rest = { any, sum, at: new Map([...tabs].map((t) => [t, liveFillFor(g.profileId, t) ? -1 : epochFor(g.profileId, t)])) }; return; }   // -1: filled as the rest began
    const was = conn.rest; conn.rest = null;
    if (!was) return;
    const moved = [...tabs].filter((t) => (was.at.get(t) || 0) !== epochFor(g.profileId, t));
    if (!was.any && !any && was.sum === sum && !moved.length) return;
    const late = { tabs: new Set(moved), knew: was.sum !== sum ? tabs : null }, others = () => (conn.late || []).filter((l) => l !== late);
    conn.late = [...others(), late];
    sendInternal(conn, 'Browser.getVersion', {}, () => { const l = others(); conn.late = l.length ? l : null; });   // (not sent: its browser is gone, and so is this connection)
  }
  function wire(g, p, ws, up) {
    const conn = { ws, up, kind: p.kind, targetId: p.targetId, pending: new Map(), openedAt: now(), browser: null, tracingActive: false, traceTainted: false, taintedStreams: null, withheld: new Map(), deliver: null };   // B-70af: `withheld` = the announcements this connection was not shown, `deliver` its one after-filter (an out-of-band admission replays through it)
    askVersion(g, conn);   // (lane chrome-157 r2: the browser of THIS connection — a restart / relaunch closes it, the reconnect reads the new one)
    g.conns.add(conn);
    g.lastUsedAt = now();
    // 主开发 r2445 laws 2 + 6 (lane lg-vault-file) — ONE ORDERED SENDER for this client. Every frame it is sent leaves in the order it
    // came: the browser's frames through the fence's scrub (sendClient) and the mediator's own (sendOwn: its refusals, the replies it
    // makes). A frame the fence scrubs OFF THE LOOP (past the on-loop figure: the profile's worker) holds the frames behind it until
    // it is answered; with nothing waiting, a frame leaves at once. What waits is bounded in BYTES: past the bound a frame is withheld by
    // name. A withheld REPLY is answered with a refusal by name (frame_withheld: the driver never waits on it); a withheld event is
    // dropped and counted (g.scrubWithheld). The bound counts BYTES (UTF-8) and judges the browser's frames only: the mediator's own
    // (sendOwn — a refusal or a reply it makes, one for a call of the client's, small) are never withheld by it, they wait in their
    // order and leave (主开发 r3342 (1): an own frame carries no reply identity, so a withheld one would leave the driver waiting).
    const withheldOut = (why, reply) => { g.scrubWithheld = (g.scrubWithheld || 0) + 1; return reply && reply.id != null ? JSON.stringify(M.refusal(reply.id, FRAME_WITHHELD_CODE, frameWithheldWords(why), reply.sessionId)) : null; };
    const out = M.orderedSender({ send: (t) => ws.send(t), maxBytes: clientQueueMaxBytes, withheld: withheldOut });   // the client's ONE way out (src/browser-mediation.js)
    const flow = conn.flow = SLOW.wsFlow({ ws, up, waiting: out.bytes, endMs: readsNothingMs, every: lookEvery, verdict: heldVerdict, onEnd: (e) => endSlow(e), onRest: (rests) => fenceLate(g, conn, rests) });
    const flowUp = conn.flowUp = SLOW.wsFlow({ ws: up, up: ws, endMs: 0, every: lookEvery, verdict: heldVerdict });   // …and what the client sends, while its browser does not take it: the client is read no further
    const postOut = (...a) => { out.post(...a); flow.sent(); };
    up.once('close', SLOW.noteHubReader(up._socket));   // through a paired machine's forward: this connection's rests are judged here, not there
    const endSlow = (e) => {
      g.slowEnded = (g.slowEnded || 0) + 1;
      log.warn?.(`[cdp-mediator] ${g.browserKey} on ${g.profileId}: ${M.slowClientJournal(e)}`);
      tell({ profileId: g.profileId, browserKey: g.browserKey, why: M.SLOW_CLIENT_TOLD, quietMs: e.quietMs, held: e.held });
      closeBoth(1008, 'client_read_nothing');
    };
    const sendOwn = (str) => { const t = String(str); postOut(t, Buffer.byteLength(t, 'utf8'), null, true); };
    conn.sendOwn = sendOwn;
    const closeBoth = (code, reason) => {
      const had = g.conns.delete(conn);
      if (had && grants.get(g.token) === g) { const w = windows.get(g.profileId); if (w && w.conn === conn && w.st && w.st.owner === g.key) stepWindow(g.profileId, { kind: 'connGone', key: g.key }); }   // (lane chrome-157: W5 / the closure list S1 — the window lives with the connection that SET it: its events go there alone)
      if (conn.credits) { for (const c of conn.credits.values()) settleCredit(c, { ok: false, code: 'upstream_gone', error: 'the browser connection closed before it answered' }); conn.credits.clear(); } // lane S2
      try { if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close(code, reason); } catch { /* gone */ }
      endUpstream(conn);
    };
    // the re-run's F6 (W6): no set is forwarded on a profile whose adoption has not finished — it waits for it (inside the bound the first
    // grant waits), and this connection's later calls wait behind it, in order (the driver clicks 1–3 ms after its set)
    const held = [];
    let holding = false;
    const release = () => { holding = false; while (held.length && !holding) onClient(held.shift()); };
    ws.on('message', (data) => {
      if (holding) { held.push(data); return; }
      const pend = adopting.get(g.profileId);
      if (pend && /"Browser\.setDownloadBehavior"/.test(String(data))) {
        holding = true; held.push(data);
        Promise.race([pend, new Promise((res) => { const t = setTimeout(res, ADOPT_WAIT_MS); if (t.unref) t.unref(); })]).then(release, release);
        return;
      }
      onClient(data);
    });
    function onClient(data) {
      let msg = null;
      try { msg = JSON.parse(String(data)); } catch { msg = null; }
      if (!msg) { try { sendOwn(JSON.stringify(M.refusal(null, 'bad_message', 'not JSON'))); } catch { /* gone */ } return; }
      g.lastUsedAt = now();
      let paused = false, pauseFact = null;
      try { pauseFact = typeof g.paused === 'function' ? g.paused() : null; paused = !!pauseFact; } catch (e) { paused = false; pauseFact = null; log.warn?.(`[cdp-mediator] paused() threw for ${g.profileId}/${g.browserKey}: ${e && e.message}`); }
      // lane S2: the USER's own input (a live view's takeover, forwarded by the bridge) spends a credit and passes the
      // paused fence — its receipt is the browser's own reply; an Input.* with no credit is judged as before
      let credit = null;
      if (M.isInputMethod(msg.method) && g.credits && g.credits.length) {
        const tc = M.takeCredit(g.credits, now(), { msg, sessionTarget: (sid) => g.scope.sessions.get(sid) }); // lane S2 verify: only the Input.* the record BECAME spends its credit (an agent's own call matches nothing and burns nothing); verify r2: and only on a page session of the lease that IS the tab the user is looking at
        for (const x of tc.expired) settleCredit(x, M.creditExpiryReceipt(x));
        for (const x of tc.otherTab || []) x.otherTab = true; // verify r3: MARKED, never burnt — its expiry then says `other_tab` (honest), its own dispatch still spends it
        credit = tc.credit;
      }
      // row B-a64a (主开发 r9163): PAST THE LEASE's UNREAD BOUND the grant's pause fact is the keeper's closed refusal — EVERY call of the
      // holder is refused by it, reads too (an open lease never gets more than a new ask in the same state), in BOTH modes (the scope
      // mode reads only this part of the pause); the person's own input through a takeover (its credit) still passes
      // r9197 (7): the unread part is ONE cheap fact of its own (0 none · 1 paused · 2 paused, a viewer of the person attached); r9197 (2):
      // the person's own view keeps its screencast (the closed list of the PURE table, counted apart) — nothing else of the holder passes
      const us = unreadStateOf(g), viewPass = (us === 2 && M.UNREAD_VIEW_METHODS.has(msg.method)) || (us > 0 && M.UNREAD_ALWAYS_METHODS.has(msg.method));
      if (us && !credit && !viewPass) {
        const uf = pauseFact && typeof pauseFact === 'object' && pauseFact.code ? pauseFact : unreadFactOf(g);
        g.refusals = (g.refusals || 0) + 1; g.unreadRefused = (g.unreadRefused || 0) + 1;
        if (msg.id != null) { try { sendOwn(JSON.stringify(M.refusal(msg.id, String(uf.code), String(uf.error || uf.code), msg.sessionId == null ? null : String(msg.sessionId)))); } catch { /* gone */ } }
        return;
      }
      if (viewPass) g.unreadShown = (g.unreadShown || 0) + 1;
      // the owner's ruling (2026-09-27): no switch — every class but read / session / harmless is refused while the user drives
      const v = g.mode === M.SCOPE_MODE ? M.judgeScope(msg, g.scope, { place: g.place || null }) : M.judge(msg, g.scope, { paused: credit ? false : paused, browser: conn.browser, place: g.place || null });   // (lane chrome-157: the browser's version names itself in an unclassified refusal; r2: this connection's) // lane browser-shared-profile-freeze: the scope road passes every call
      if (v.kind === 'refuse') {
        g.refusals = (g.refusals || 0) + 1;
        // a method the census does not list was refused (lane chrome-157: whoever drives) — said in the hub's journal ONCE per method
        // per RUN of this hub (a new Chrome in the field is learned of before a suite meets it), never per call; r2: BOUNDED, and
        // only a shaped name is ever kept or written. Never a token, never the raw url.
        if (v.why === 'unclassified') noteUnclassified(g, conn, msg.method);
        else if (v.why === 'malformed') noteMalformed(g);
        if (credit) settleCredit(credit, M.creditReceipt(v.reply)); try { sendOwn(JSON.stringify(v.reply)); } catch { /* gone */ } return;
      }
      if (v.kind !== 'forward') { if (credit) settleCredit(credit, { ok: false, code: 'dropped', error: 'not a CDP call' }); return; }
      const sid = msg.sessionId == null || msg.sessionId === '' ? null : String(msg.sessionId);
      const ct = resolveCallTarget(p, g, msg, sid);
      const tid = ct.tid;
      const checkTid = tid || ct.innerParamTid;
      const forwardNow = () => {
        if (loginFence && !credit) {
          if (msg.method === 'Network.getRequestPostData' || msg.method === 'Fetch.getRequestPostData' || msg.method === 'Network.replayXHR') {
            const reqId = msg.params && msg.params.requestId ? String(msg.params.requestId) : '';
            if (reqId && typeof loginFence.isCredRequestId === 'function' && loginFence.isCredRequestId(g.profileId, reqId)) {
              g.refusals = (g.refusals || 0) + 1;
              try { sendOwn(JSON.stringify(M.refusal(msg.id, M.LIVE_FILL_CODE, `${msg.method} is refused because that request carried a vault login credential`, sid))); } catch { /* gone */ }
              return;
            }
          }
          if (msg.method === 'IO.read') {
            const handle = msg.params && msg.params.handle ? String(msg.params.handle) : '';
            if (handle && conn.taintedStreams && conn.taintedStreams.has(handle)) {
              g.refusals = (g.refusals || 0) + 1;
              try { sendOwn(JSON.stringify(M.refusal(msg.id, M.LIVE_FILL_CODE, 'IO.read is refused because that trace overlapped a vault login fill — start a fresh trace after signing in', sid))); } catch { /* gone */ }
              return;
            }
          } else if (msg.method === 'IO.close') {
            const handle = msg.params && msg.params.handle ? String(msg.params.handle) : '';
            if (handle && conn.taintedStreams) conn.taintedStreams.delete(handle);
          }
          if (typeof loginFence.noteActiveTarget === 'function') {
            const actTid = msg.method === 'Target.activateTarget' && msg.params && msg.params.targetId ? String(msg.params.targetId) : (msg.method === 'Page.bringToFront' && tid ? tid : null);
            if (actTid && (!g.scope || !g.scope.targets || g.scope.targets.has(actTid))) {
              try { loginFence.noteActiveTarget(g.profileId, g.browserKey, actTid); } catch { /* optional */ }
            }
          }
          const lf = liveFillFor(g.profileId, tid) || (ct.innerParamTid ? liveFillFor(g.profileId, ct.innerParamTid) : null);
          const profileFenced = !lf && typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId);
          if (ct.wrapped && (lf || (profileFenced && ct.unknownSession))) {
            g.refusals = (g.refusals || 0) + 1;
            try { sendOwn(JSON.stringify(M.refusal(msg.id, M.LIVE_FILL_CODE, 'Target.sendMessageToTarget is refused while a vault login fill is in progress or unsubmitted in this tab', sid))); } catch { /* gone */ }
            return;
          }
          if (lf || (!ct.wrapped && ct.unknownSession && profileFenced)) {
            const allowVerb = lf && typeof loginFence.allowVerbInFlight === 'function' ? loginFence.allowVerbInFlight(g.profileId, g.browserKey) : null;
            const lfv = M.liveFillCdpVerdict(msg.method, { allowVerb: typeof allowVerb === 'string' ? allowVerb : null, params: msg.params || null, holdReason: (lf && lf.holdReason) || '' });
            if (lfv.refuse) {
              g.refusals = (g.refusals || 0) + 1;
              try { sendOwn(JSON.stringify(M.refusal(msg.id, lfv.code, lfv.error, sid))); } catch { /* gone */ }
              return;
            }
          }
          if (msg.method === 'Tracing.start') {
            conn.tracingActive = true;
            conn.traceTainted = Boolean(lf || profileFenced);
          }
        }
        if (credit) {
          conn.credits = conn.credits || new Map(); conn.credits.set(msg.id, credit);
          // verify r3: a SPENT credit waits for the browser's own answer — measured: a mouse dispatch on a HIDDEN tab never
          // answers, and the 1.3 s expiry then said "never asked" for a call that WAS forwarded. The expiry is re-armed as
          // `no_reply` (bounded: the entry leaves conn.credits with it; a close settles it `upstream_gone` first)
          credit.spent = true; if (credit.timer) clearTimeout(credit.timer);
          credit.timer = setTimeout(() => { if (conn.credits && conn.credits.get(msg.id) === credit) conn.credits.delete(msg.id); settleCredit(credit, M.creditExpiryReceipt(credit)); }, SPENT_CREDIT_REPLY_MS);
          if (credit.timer.unref) credit.timer.unref();
        }
        v.pending.targetId = checkTid;
        v.pending.unknownSession = ct.unknownSession;
        v.pending.wrapped = ct.wrapped;
        v.pending.innerMethod = ct.innerMethod;
        v.pending.innerParams = ct.innerParams;
        v.pending.hadCredit = Boolean(credit);
        v.pending.fillEpoch = loginFence && !credit ? epochFor(g.profileId, checkTid) : 0;
        const filled = loginFence && !credit ? liveFillFor(g.profileId, checkTid) : null; if (filled) v.pending.filledAt = String(filled.urlAtFill || '');
        if (msg.method === 'Browser.setDownloadBehavior') {   // (lane chrome-157: THE WINDOW — the act, whatever its wire shape: no session, a browser-target session, a page session)
          const prm = msg.params && typeof msg.params === 'object' ? msg.params : {};
          // the closure list S3 / S4: what THIS lease asked on THIS channel (a page session, or the connection itself) — the events the
          // mediator forwards are exactly the ones it asked for, wherever it asked; never more because the window needed to see them
          conn.asked = conn.asked || new Map(); conn.asked.set(msg.sessionId == null ? '' : String(msg.sessionId), prm.eventsEnabled === true);
          if (prm.browserContextId == null) {   // (a context of the lease's own was forwarded as it is by the verdict; another's was refused)
            const r = stepWindow(g.profileId, { kind: 'set', by: g.key, behavior: prm.behavior, now: now(), paused, boundMs: windowBoundMs }, { g, conn, sid: msg.sessionId == null ? null : String(msg.sessionId) });
            if (r.refuse) {
              g.refusals = (g.refusals || 0) + 1;
              const words = r.refuse.code === M.INTERRUPTED_CODE ? M.pausedWords(msg.method, M.pausedVerdict(msg.method)) : `${msg.method} ${r.refuse.words}`;
              if (credit) settleCredit(credit, { ok: false, code: r.refuse.code, error: words });
              try { sendOwn(JSON.stringify(M.refusal(msg.id, r.refuse.code, words, v.pending.sessionId))); } catch { /* gone */ }
              return;
            }
            if (prm.behavior !== 'default') v.rewrite = { ...prm, eventsEnabled: true };   // (the mediator must SEE its download begin and end on the channel it set; the lease is told only what it asked for, and only its own)
          }
        }
        conn.pending.set(msg.id, v.pending);
        if (conn.pending.size > 10000) { const first = conn.pending.keys().next().value; conn.pending.delete(first); }
        if (v.rewrite && !conn.saidRewrite) { conn.saidRewrite = true; log.log?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId || '?'}: its creates open in windows of their own (Target.createTarget rewritten newWindow:true, focus:false — a CDP reply carries Chrome's shape, so this line is where it is said)`); } // verify r2 ③
        try { up.send(v.rewrite ? JSON.stringify({ ...msg, params: v.rewrite }) : String(data)); flowUp.sent(); } catch (e) { conn.pending.delete(msg.id); try { sendOwn(JSON.stringify(M.refusal(msg.id, 'upstream_gone', e && e.message || 'send failed', v.pending.sessionId))); } catch { /* gone */ } }
      };
      const forwardAfterFence = (waited = false) => placeForward({ g, conn, ws, msg, sid, v, ct, checkTid, checkMethod, checkParams, credit, forwardNow, sendOwn, waited });   // B-f1b5: the place gate (below wire); r11867 R4: `waited` — on the login fence's chain
      const checkMethod = ct.wrapped ? (ct.innerMethod || msg.method) : msg.method;
      const checkParams = ct.wrapped ? ct.innerParams : (msg.params || null);
      // lane chrome-157 (主开发's L4): a read about to be refused on a plain live fill waits for ONE look at the filled box — when the box
      // no longer holds the secret the fence lifts and the read goes on (forwardAfterFence judges the fence again); the calls of this
      // connection keep their order behind it
      if (loginFence && !credit && checkTid && typeof loginFence.filledBoxLookDue === 'function' && loginFence.filledBoxLookDue(g.profileId, checkTid)
        && !ct.wrapped && M.liveFillCdpVerdict(checkMethod, { allowVerb: null, params: checkParams }).refuse) {
        conn.postLiftChain = Promise.resolve(conn.postLiftChain)
          .then(() => loginFence.lookAtFilledBox(g.profileId, checkTid))
          .catch(() => null)
          .then(() => (typeof loginFence.hasPostLiftGuard === 'function' && loginFence.hasPostLiftGuard(g.profileId, checkTid) ? loginFence.recheckPostLift(g.profileId, checkTid) : null))   // (a lift leaves its guard: the read waits for it, as the verb door does)
          .catch(() => ({ ok: false, checkFailed: true, code: 'login_check_failed', error: 'VibeSpace could not check this tab — try again' }))
          .then((rc) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            if (rc && rc.checkFailed) {
              g.refusals = (g.refusals || 0) + 1;
              try { sendOwn(JSON.stringify(M.refusal(msg.id, rc.code || 'login_check_failed', rc.error || 'VibeSpace could not check this tab — try again', sid))); } catch { /* gone */ }
              return;
            }
            forwardAfterFence(true);
          });
        return;
      }
      if (loginFence && !credit && checkTid && typeof loginFence.hasPostLiftGuard === 'function' && loginFence.hasPostLiftGuard(g.profileId, checkTid)
        && (ct.wrapped || M.liveFillCdpVerdict(checkMethod, { allowVerb: null, params: checkParams }).refuse)) {
        conn.postLiftChain = Promise.resolve(conn.postLiftChain)
          .then(() => loginFence.recheckPostLift(g.profileId, checkTid))
          .catch(() => ({ ok: false, checkFailed: true, code: 'login_check_failed', error: 'VibeSpace could not check this tab — try again' }))
          .then((rc) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            if (rc && rc.checkFailed) {
              g.refusals = (g.refusals || 0) + 1;
              try { sendOwn(JSON.stringify(M.refusal(msg.id, rc.code || 'login_check_failed', rc.error || 'VibeSpace could not check this tab — try again', sid))); } catch { /* gone */ }
              return;
            }
            forwardAfterFence(true);
          });
        return;
      }
      forwardAfterFence();
    }
    const sendClient = (str, reply = null) => {   // `reply` = the answer's {id, sessionId}: a reply withheld is refused by name
      const out = loginFence && typeof loginFence.scrubCdpFrameAsync === 'function'
        ? loginFence.scrubCdpFrameAsync(g.profileId, str)
        : loginFence && typeof loginFence.scrubCdpFrame === 'function'
          ? loginFence.scrubCdpFrame(g.profileId, str)
          : (loginFence && typeof loginFence.scrubText === 'function' ? loginFence.scrubText(g.profileId, str) : str);
      postOut(out == null && str ? withheldOut('the scrub withheld it', reply) : out, Buffer.byteLength(String(str || ''), 'utf8'), reply);   // r3342 (1): the fence's on-loop road withholds a frame as null — a reply is refused by name there too, never a gap
    };
    // B-70af (主开发's readers, 00:15Z): ONE after-filter for every event this connection is shown — the upstream's (below) and an
    // out-of-band admission's replay (admitInto → conn.deliver): the live-fill fence, its masking and the trace taint judge both,
    // so the two roads can never differ
    const deliverEvent = (evIn, raw = null) => {
      let ev = evIn;
      if (loginFence) {
        const evSid = ev.sessionId == null ? null : String(ev.sessionId);
        const evTid = conn.kind === 'page' ? conn.targetId : (evSid && g.scope ? g.scope.sessions.get(evSid) || null : null);
        const evUnknownFenced = Boolean(evSid && !evTid && typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId));
        // lane chrome-157 (round 32, 主开发 item 2): a fenced tab's events pass by the argued list alone (browser-mediation liveFillEventAllowed)
        const evLf = liveFillFor(g.profileId, evTid);
        const late = conn.late, infoTid = late && ev.params && ev.params.targetInfo ? String(ev.params.targetInfo.targetId || '') : '';
        const evLate = Boolean(late && (evTid ? isLate(late, evTid) : evSid));   // (fenceLate)
        if ((evLf || evUnknownFenced || evLate) && !M.liveFillEventAllowed(ev, evTid)) {
          g.dropped = (g.dropped || 0) + 1;
          return;
        }
        if (evLate || (infoTid && isLate(late, infoTid))) ev = M.lateEvent(ev); else if (evLf) ev = maskShownNav(g.profileId, evTid, ev, evLf);
        if (ev.method === 'Target.receivedMessageFromTarget' && ev.params && typeof ev.params.message === 'string') {
          const innerSid = ev.params.sessionId ? String(ev.params.sessionId) : null;
          const innerTid = innerSid && g.scope ? g.scope.sessions.get(innerSid) || null : (ev.params.targetId ? String(ev.params.targetId) : null);
          const innerUnknownFenced = Boolean(!innerTid && typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId));
          const innerLf = liveFillFor(g.profileId, innerTid);
          const innerLate = Boolean(late && (!innerTid || isLate(late, innerTid)));
          if (innerLf || innerUnknownFenced || innerLate) {
            let inner = null;
            try { inner = JSON.parse(ev.params.message); } catch { inner = null; }
            if (!inner || inner.id != null || !M.liveFillEventAllowed(inner, innerTid)) { g.dropped = (g.dropped || 0) + 1; return; }
            const masked = innerLate ? M.lateEvent(inner) : innerLf ? maskShownNav(g.profileId, innerTid, inner, innerLf) : inner;
            if (masked !== inner) ev = { ...ev, params: { ...ev.params, message: JSON.stringify(masked) } };
          }
        }
        if (ev.method === 'Tracing.dataCollected') {
          if (conn.traceTainted || late || (typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId))) {
            conn.traceTainted = true;
            g.dropped = (g.dropped || 0) + 1;
            return;
          }
        } else if (ev.method === 'Tracing.tracingComplete') {
          const wasTainted = Boolean(conn.traceTainted || late || (typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId)));
          conn.tracingActive = false;
          conn.traceTainted = false;
          if (wasTainted && ev.params && ev.params.stream) {
            conn.taintedStreams = conn.taintedStreams || new Set();
            conn.taintedStreams.add(String(ev.params.stream));
            while (conn.taintedStreams.size > 64) conn.taintedStreams.delete(conn.taintedStreams.values().next().value);
          }
        }
      }
      try { sendClient(raw != null && ev === evIn ? raw : JSON.stringify(ev)); } catch { /* gone */ }
    };
    // (its verdict's should) a replay that the live-fill fence drops here is gone for this connection for good — replayOnAdmit
    // has consumed its withheld entry — exactly as the event road drops the same event; nothing waits to send it later
    conn.deliver = (ev) => deliverEvent(ev);
    up.on('message', (data) => {
      let msg = null;
      // row B-54e3 (主开发 r15625 (a)): a large reply is read by its envelope alone (src/cdp-large-reply.js) and its text goes on as it came
      const text = data.length > largePast ? String(data) : null, large = text === null ? null : LARGE.openLarge(text, (id) => conn.pending.get(id));
      if (large) msg = large.msg; else { try { msg = JSON.parse(text === null ? String(data) : text); } catch { msg = null; } }
      if (!msg || typeof msg !== 'object') return;
      // the takeover's own calls (Runtime.terminateExecution): the browser's answer is the interruption's record, never the client's
      if (msg.id != null && conn.internal && conn.internal.has(msg.id)) {
        const it = conn.internal.get(msg.id); conn.internal.delete(msg.id);
        if (typeof it.onReply === 'function') { try { it.onReply(!msg.error); } catch { /* the window's own */ } return; }   // (lane chrome-157: the window's put-back / cancel on this connection)
        const rec = g.lastInterrupt && g.lastInterrupt.at === it.at ? g.lastInterrupt : null;
        if (rec) rec.terminateAnswers.push(msg.error ? `error: ${String(msg.error.message || msg.error.code || 'refused').slice(0, 120)}` : 'ok');
        return;
      }
      if (msg.method === 'Browser.downloadWillBegin' || msg.method === 'Browser.downloadProgress') {   // (lane chrome-157: THE WINDOW — W1, W2; the closure list S3 / S4)
        const p0 = msg.params && typeof msg.params === 'object' ? msg.params : {};
        const guid = p0.guid == null ? '' : String(p0.guid);
        const w = windows.get(g.profileId);
        const st = w && w.st;
        const mine = !!(st && st.owner === g.key);
        if (msg.method === 'Browser.downloadWillBegin' && guid && !g.scope.downloads.has(guid)) {
          const own = M.isLeaseFrame(g.scope, p0.frameId);   // S4: a download its own frame began is ITS OWN, window or not (its own context's tabs are its frames)
          if (own) g.scope.downloads.set(guid, { ended: false });
          if (own) stepWindow(g.profileId, { kind: 'begin', own, guid, now: now(), by: g.key, ownContext: !!(g.scope.ctxTargets && g.scope.ctxTargets.has(String(p0.frameId))) }, { g, conn });   // (F4: another lease's window — this lease is TOLD, the window untouched)
        }
        // S3: heard ONCE per channel it asked on — a copy on a channel it never asked for (the window's own) is the mediator's alone
        const deliver = !!(guid && g.scope.downloads.has(guid) && conn.asked && conn.asked.get(msg.sessionId == null ? '' : String(msg.sessionId)) === true);
        const ended = msg.method === 'Browser.downloadProgress' && (p0.state === 'completed' || p0.state === 'canceled');
        if (deliver && unreadStateOf(g)) g.unreadDropped = (g.unreadDropped || 0) + 1; else if (deliver) { try { sendClient(String(data)); } catch { /* gone */ } } else g.dropped = (g.dropped || 0) + 1;   // (lane chrome-157, the vault-login rebase: a download's frames pass the scrub by value too, as every frame the agent receives)
        if (ended && guid) {
          if (mine) stepWindow(g.profileId, { kind: 'end', guid }, { g, conn });
          const rec = g.scope.downloads.get(guid);
          if (rec && !rec.ended) { rec.ended = true; const t = setTimeout(() => { if (g.scope.downloads.get(guid) === rec) g.scope.downloads.delete(guid); }, DOWNLOAD_ENDED_KEEP_MS); if (t.unref) t.unref(); }   // every copy it asked for still reaches it
        }
        return;
      }
      if ((msg.method === 'Target.attachedToTarget' || msg.method === 'Target.targetCreated' || msg.method === 'Target.targetInfoChanged') && msg.params && msg.params.targetInfo) noteType(g, msg.params.targetInfo.targetId, msg.params.targetInfo.type);   // B-f1b5: the types the place gate reads
      if (msg.id != null && conn.pending.has(msg.id)) {
        const pend = conn.pending.get(msg.id); conn.pending.delete(msg.id);
        if (conn.credits && conn.credits.has(msg.id)) { const c = conn.credits.get(msg.id); conn.credits.delete(msg.id); settleCredit(c, M.creditReceipt(msg)); } // lane S2: the receipt is the browser's own answer
        const out = M.admitReply(msg, pend, g.scope, { explicit: g.mode === M.SCOPE_MODE }); // the scope road: an attach by id admits its target
        // an ABORTED call (the takeover answered it browser_interrupted already): its scope growth stands, its reply is swallowed —
        // verify r6: a SUCCESS reply means the call had reached Chrome and TOOK EFFECT (a fill's insertText, a click): the takeover's
        // record counts it as `landed` so the agent is told "cut short — but this reached the page" rather than a plain "cut"
        if (pend.aborted) { const rec = g.lastInterrupt && pend.interruptAt === g.lastInterrupt.at ? g.lastInterrupt : null; if (rec && !msg.error) { rec.landed = (rec.landed || 0) + 1; if (!rec.landedMethods.includes(pend.method)) rec.landedMethods.push(pend.method); } return; }
        if (loginFence && !pend.hadCredit) {
          const rTid = pend.targetId || (conn.kind === 'page' ? conn.targetId : (!pend.wrapped && pend.sessionId && g.scope ? g.scope.sessions.get(String(pend.sessionId)) || null : null));
          const curEpoch = epochFor(g.profileId, rTid);
          const epochMoved = pend.fillEpoch !== undefined && curEpoch !== pend.fillEpoch;
          const lfNow = liveFillFor(g.profileId, rTid);
          const unknownWhileFenced = Boolean(pend.unknownSession && !lfNow && (conn.late || (typeof loginFence.hasActiveFillOnProfile === 'function' && loginFence.hasActiveFillOnProfile(g.profileId))));
          if (pend.wrapped && (lfNow || epochMoved || unknownWhileFenced)) {
            g.refusals = (g.refusals || 0) + 1;
            try { for (const ev of out.emit) sendClient(JSON.stringify(ev)); sendOwn(JSON.stringify(M.refusal(msg.id, M.CDP_REFUSAL_CODE, M.ALWAYS_REFUSED_WHY['Target.sendMessageToTarget'] || 'Target.sendMessageToTarget is refused — use flat sessions', pend.sessionId))); } catch { /* gone */ }
            return;
          }
          if (lfNow || epochMoved || unknownWhileFenced) {
            const allowVerb = !epochMoved && lfNow && typeof loginFence.allowVerbInFlight === 'function' ? loginFence.allowVerbInFlight(g.profileId, g.browserKey) : null;
            const lfv = M.liveFillCdpVerdict(pend.method, { allowVerb: typeof allowVerb === 'string' ? allowVerb : null, params: pend.params || null, holdReason: (lfNow && lfNow.holdReason) || '' });
            if (lfv.refuse) {
              g.refusals = (g.refusals || 0) + 1;
              try { for (const ev of out.emit) sendClient(JSON.stringify(ev)); sendOwn(JSON.stringify(M.refusal(msg.id, lfv.code, lfv.error, pend.sessionId))); } catch { /* gone */ }
              return;
            }
          }
          // lane chrome-157 (round 32, Q3): a fenced tab's frame tree, title and location are answered with the fill's, never the document's
          const filledAt = lfNow ? lfNow.urlAtFill || '' : conn.late ? pend.filledAt : null;   // row B-54e3: asked while filled, read late
          if (filledAt != null && !msg.error) {   // (asked for every method, whatever the table of large replies says: it looks at the body of the methods it rewrites alone)
            const fr = M.fencedReadResult(pend.method, pend.params || null, msg, filledAt);
            if (fr && out.reply && typeof out.reply === 'object') out.reply = { ...out.reply, result: fr };
          }
          if (pend.method === 'Network.getRequestPostData' || pend.method === 'Fetch.getRequestPostData') {
            const reqId = pend.params && pend.params.requestId ? String(pend.params.requestId) : '';
            const postBody = msg.result && typeof msg.result.postData === 'string' ? msg.result.postData : '';
            const credHit = (reqId && typeof loginFence.isCredRequestId === 'function' && loginFence.isCredRequestId(g.profileId, reqId))
              || (postBody && typeof loginFence.bodyCarriesCred === 'function' && loginFence.bodyCarriesCred(g.profileId, postBody, reqId));
            if (credHit) {
              g.refusals = (g.refusals || 0) + 1;
              try { for (const ev of out.emit) sendClient(JSON.stringify(ev)); sendOwn(JSON.stringify(M.refusal(msg.id, M.LIVE_FILL_CODE, `${pend.method} is refused because that request carried a vault login credential`, pend.sessionId))); } catch { /* gone */ }
              return;
            }
          }
        }
        if (pend.split && placeGate && !msg.error && msg.result && typeof msg.result.targetId === 'string' && msg.result.targetId) { placeSplitReply({ g, ws, conn, sendOwn, sendClient }, pend, msg, out, msg.result.targetId); return; }   // B-f1b5
        const asItCame = large && out.reply === msg && !large.opened();
        try { for (const ev of out.emit) sendClient(JSON.stringify(ev)); sendClient(asItCame ? text : JSON.stringify(out.reply), out.reply); } catch { /* gone */ }
        return;
      }
      if (msg.id != null) return; // a reply to nothing we forwarded
      let ev = M.filterEvent(msg, g.scope);
      if (ev) { const us = unreadStateOf(g); if (us && !(us === 2 && M.UNREAD_VIEW_EVENTS.has(msg.method))) { g.unreadDropped = (g.unreadDropped || 0) + 1; return; } if (us === 2) g.unreadShown = (g.unreadShown || 0) + 1; }   // row B-a64a: past the lease's unread bound no event reaches its daemon (counted; said at the lift) — but the person's own view's frames (r9197 (2))
      M.withhold(conn.withheld, msg, { shown: !!ev });   // B-70af: what this connection was not shown is kept (replayed if the keeper admits it); shown or destroyed ends it
      if (!ev) { g.dropped = (g.dropped || 0) + 1; return; }
      deliverEvent(ev, ev === msg ? String(data) : null);
    });
    ws.on('close', () => closeBoth(1000, ''));
    ws.on('error', () => closeBoth(1011, 'client error'));
    up.on('close', () => closeBoth(1011, 'upstream closed'));
    up.on('error', () => closeBoth(1011, 'upstream error'));
  }

  /** B-f1b5 (主开发 r11590 / r11594 / r11597): ONE CALL's ROAD THROUGH THE PLACE GATE — moved out of wire() (its socket census pins wire's
   *  own lines): `c` = the call's facts from onClient (g, conn, ws, msg, sid, v, ct, checkTid, checkMethod, checkParams, credit,
   *  forwardNow, sendOwn). */
  function placeForward({ g, conn, ws, msg, sid, v, ct, checkTid, checkMethod, checkParams, credit, forwardNow, sendOwn, waited = false }) {
    // B-f1b5 (主开发 r11590 / r11594): THE PLACE BEFORE A LISTED SITE's FIRST SCRIPT — judged where an ADDRESS reaches a tab, on a
    // profile whose PLAN lists sites (r11597 M1: what the person set, read from the profile — never the hold's live state) (M.addressOf).
    // A CREATE with an address (r11597 M2: whatever its address — a site's own redirect lands where it will) is sent as an EMPTY tab and its answer
    // held (placeSplitReply below): the keeper's ONE wait (readyFor: the place set on THAT tab and the passkey watch armed, the hold's
    // own bound), then the address, then the answer. A NAVIGATE (any address, r11597 M2), or a call that runs the page's script, on a
    // tab NOT YET PLACED waits the same readyFor before it is forwarded. Not placed inside the bound ⇒ refused by name
    // (place_not_set), the address never sent — for a LISTED address or a script; an UNLISTED address is sent and SAID (r11597 M2).
    // Every later call of this connection keeps its order behind a held one. The person's own input (a credit) is never held.
    const placeChained = (fn) => {
      const p0 = conn.placeChain = Promise.resolve(conn.placeChain).then(() => (ws.readyState === WebSocket.OPEN ? fn() : null)).catch((e) => log.warn?.(`[cdp-mediator] ${g.profileId}: a call held for the place threw — ${e && e.message}`));
      p0.then(() => { if (conn.placeChain === p0) conn.placeChain = null; });
    };
    // r11867 R3: a refusal where what decides the place could NOT BE READ says what, and nothing that does not cure it
    const refuseUnread = (url, kind) => {
      g.refusals = (g.refusals || 0) + 1;
      let parses = true; try { if (url) new URL(String(url)); } catch { parses = false; }
      try { sendOwn(JSON.stringify(M.refusal(msg.id, M.PLACE_NOT_SET_CODE, M.placeNotReadWords({ site: url || null, what: parses ? 'plan' : 'address', kind }), sid))); } catch { /* gone */ }
    };
    const refusePlace = (r, url) => {
      g.refusals = (g.refusals || 0) + 1;
      let site = null; try { site = url ? new URL(String(url)).origin : null; } catch { site = null; }
      try { sendOwn(JSON.stringify(M.refusal(msg.id, M.PLACE_NOT_SET_CODE, M.placeNotSetWords({ site, ms: r && r.ms, why: r && r.why }), sid))); } catch { /* gone */ }
    };
    // r11769 M2: A CALL THAT WAITED IS JUDGED AGAIN BEFORE IT IS SENT — when a held or chained AGENT call is finally run, the grant's
    // pause is read again by the judge's own reading (judgedAgain): a person who took over during the wait is never acted under — a
    // paused call is refused in the pause's own words and never sent (the interrupt walks only the calls already sent)
    const sendJudged = () => {
      const no = judgedAgain(g, conn, msg);
      if (no === null) return forwardNow();
      g.refusals = (g.refusals || 0) + 1;
      if (no && msg.id != null) { try { sendOwn(JSON.stringify(no)); } catch { /* gone */ } }
    };
    {
      // r11769 M1: THE PERSON's OWN INPUT (a credit) is no part of the agent's order of calls — it goes AT ONCE, never behind a held call
      if (credit) return forwardNow();
      const gate = placeGate;
      const later = (fn) => (conn.placeChain ? placeChained(fn) : fn());
      const laterSend = () => (conn.placeChain ? placeChained(sendJudged) : waited ? sendJudged() : forwardNow());   // r11867 R4: a call that waited on the login fence's chain is judged again too
      const addr = gate ? M.addressOf(checkMethod, checkParams) : null;
      if (!addr) return laterSend();
      // r11769 M4: A PLAN THAT COULD NOT BE READ IS NOT «NO SITES» (the tree's law: not read is never empty) — the gate's look throwing,
      // or answering anything but true / false (a profile the keeper no longer finds), refuses an agent's address or script BY NAME, as
      // not placed (said once per grant); a tab shown placed, and a target that is never placed, pass as on a plan that lists sites
      let lists = null, unreadWhy = null;
      try { lists = gate.listsSites(g.profileId); } catch (e) { lists = null; unreadWhy = String((e && e.message) || e); }
      if (lists === false) return laterSend();
      const unread = lists !== true;
      const sayUnread = (why) => { if (g.placeUnreadSaid) return; g.placeUnreadSaid = true; log.warn?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId}: the plan of its place could not be read (${String(why || 'the look answered no plan').slice(0, 120)}) — an agent's address or script is refused by name, as not placed (said once)`); };
      if (unread) sayUnread(unreadWhy);
      if (addr.kind === 'create') {
        // r11597 S2: a create carried inside another call is never split — refused in words true for it (the plain call is the way)
        if (ct.wrapped) return later(() => { g.refusals = (g.refusals || 0) + 1; try { sendOwn(JSON.stringify(M.refusal(msg.id, M.PLACE_NOT_SET_CODE, M.wrappedCreateWords(), sid))); } catch { /* gone */ } });
        if (unread) return later(() => refuseUnread(addr.url, 'create'));   // r11769 M4: never sent — not even empty
        // r11597 M2: on a profile whose plan lists sites EVERY create with an address is born EMPTY (an unlisted address can land on a
        // listed site by that site's own redirect); at the bound a LISTED one is refused, an unlisted one sent and said (splitReply)
        v.rewrite = { ...(v.rewrite || (msg.params && typeof msg.params === 'object' ? msg.params : {})), url: 'about:blank' };   // born EMPTY (the window rewrite kept)
        const listedNow = gate.listed(g.profileId, addr.url);   // r11807: null = the look NOT READ (guardedGate)
        if (listedNow === null) { sayUnread('its look «listed» could not be read'); return later(() => refuseUnread(addr.url, 'create')); }
        v.pending.split = { url: addr.url, listed: listedNow, call: msg };   // `call`: judged again before the hub sends its address (r11769 M2)
        return laterSend();
      }
      const ty = checkTid && g.placeTypes ? g.placeTypes.get(String(checkTid)) : undefined;
      const docTypes = Array.isArray(gate.documentTypes) ? gate.documentTypes : ['page'];
      const doc = conn.kind === 'page' || (ty !== undefined && docTypes.includes(ty));   // an iframe or a worker is never placed: never held (its type is announced before its session exists)
      if (!checkTid || !doc || gate.placedNow(g.profileId, checkTid)) return laterSend();   // the tab is shown placed already (the hold's own record)
      if (unread) return later(() => refuseUnread(addr.url || null, addr.kind));   // r11769 M4
      placeChained(() => Promise.resolve(gate.readyFor(g.profileId, checkTid))
        .catch((e) => ({ placed: false, why: `the wait did not answer (${String(e && e.message).slice(0, 60)})` }))
        .then((r) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          if (r && r.placed === true) return sendJudged();
          // r11597 M2: not placed — a LISTED address, or a script (the address it may set is unknown), is refused; an UNLISTED address is
          // sent and SAID (the journal, by its ids), never refused
          const li = addr.kind === 'navigate' ? gate.listed(g.profileId, addr.url) : true;   // r11807: null = the look NOT READ — refused below, said once
          if (li === null) sayUnread('its look «listed» could not be read');
          if (li === false) {
            log.log?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId}: tab ${String(checkTid).slice(0, 8)} was sent to an UNLISTED address before its planned place was set (${(r && (r.placeWhy || r.why)) || 'not placed'}, after ${r && r.ms} ms) — sent and said`);
            return sendJudged();
          }
          if (li === null) return refuseUnread(addr.url || null, addr.kind);
          refusePlace(r, addr.url || null);
        }));
    };
  }
  /** B-f1b5: every target's type the proxy is told (the gate holds only a DOCUMENT target — an iframe or a worker is never placed). */
  function noteType(g, tid, type) { if (!tid || !type) return; g.placeTypes = g.placeTypes || new Map(); g.placeTypes.set(String(tid), String(type)); if (g.placeTypes.size > 4096) g.placeTypes.delete(g.placeTypes.keys().next().value); }
  /** B-f1b5 (主开发 r11590 / r11594): a create with a listed address was sent EMPTY — its answer is HELD: the keeper's ONE wait
   *  (readyFor on THAT tab: the place set, the passkey watch armed, the hold's own bound), then the address on the tab's own page
   *  socket, then the answer (it stays inside the driver's own wait for that call). The place not set ⇒ the empty tab is CLOSED and
   *  the create answered «place_not_set» by name: the listed site is never opened without its place. */
  function placeSplitReply({ g, ws, conn, sendOwn, sendClient }, pend, msg, out, newTid) {
    const gate = placeGate, url = pend.split.url;
    let site = null; try { site = new URL(String(url)).origin; } catch { site = null; }
    // r11769: the empty tab's close is SAID as it answered (a close that failed is never told as done)
    const closeEmpty = async () => {
      let cr = null; try { cr = await gate.close(g.profileId, newTid); } catch (e) { cr = { ok: false, error: String((e && e.message) || e) }; }
      const closed = cr === true || !!(cr && typeof cr === 'object' && cr.ok !== false);
      if (!closed) log.warn?.(`[cdp-mediator] ${g.profileId}: the empty tab ${String(newTid).slice(0, 8)} could NOT be closed — ${String((cr && cr.error) || 'no answer').slice(0, 120)}; it stays open, blank`);
      return closed;
    };
    Promise.resolve().then(() => gate.readyFor(g.profileId, newTid))
      .catch((e) => ({ placed: false, why: `the wait did not answer (${String(e && e.message).slice(0, 60)})` }))
      .then(async (r) => {
        if (!r || typeof r !== 'object') r = { placed: false, why: 'the wait answered nothing' };   // r11867 R5
        if (!(r && r.placed === true) && !pend.split.listed) log.log?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId}: the new tab ${String(newTid).slice(0, 8)} was sent to an UNLISTED address before its planned place was set (${(r && (r.placeWhy || r.why)) || 'not placed'}, after ${r && r.ms} ms) — sent and said (r11597 M2)`);
        if (!(r && r.placed === true) && pend.split.listed) {
          const closed = await closeEmpty();
          g.refusals = (g.refusals || 0) + 1;
          log.log?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId}: a new tab for ${site || 'a listed site'} was not sent there — its planned place was not set (${r.why || 'not placed'}, after ${r.ms} ms); ${closed ? 'the empty tab closed' : 'the empty tab could NOT be closed'}, the agent told place_not_set`);
          if (ws.readyState === WebSocket.OPEN) { try { sendOwn(JSON.stringify(M.refusal(msg.id, M.PLACE_NOT_SET_CODE, M.placeNotSetWords({ site, ms: r.ms, why: r.why, closed }), pend.sessionId))); } catch { /* gone */ } }
          return;
        }
        // r11769: BEFORE THE HUB SENDS THE ADDRESS the driver's connection and the grant are read — where either is gone, the empty tab is
        // closed and nothing is navigated (never a tab left at the site in a scope that no longer exists)
        if (ws.readyState !== WebSocket.OPEN || grants.get(g.token) !== g) {
          const closed = await closeEmpty();
          log.log?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId}: the new tab ${String(newTid).slice(0, 8)} was not sent to ${site || 'its address'} — ${ws.readyState !== WebSocket.OPEN ? 'the driver\'s connection' : 'its lease'} is gone; ${closed ? 'the empty tab closed' : 'the empty tab could NOT be closed'}`);
          return;
        }
        // r11769 M2: the create is JUDGED AGAIN (the person may have taken over during the wait) — refused ⇒ the empty tab closed, the
        // create answered in the judge's own words, the address never sent
        const no = pend.split.call ? judgedAgain(g, conn, pend.split.call) : null;
        if (no !== null) {
          const closed = await closeEmpty();
          g.refusals = (g.refusals || 0) + 1;
          log.log?.(`[cdp-mediator] ${g.browserKey || '?'} on ${g.profileId}: the new tab ${String(newTid).slice(0, 8)} was not sent to ${site || 'its address'} — judged again before it, the call is refused now (${String((no && no.error && no.error.message) || 'dropped').slice(0, 80)}); ${closed ? 'the empty tab closed' : 'the empty tab could NOT be closed'}`);
          if (no && ws.readyState === WebSocket.OPEN) { try { sendOwn(JSON.stringify({ ...no, id: msg.id })); } catch { /* gone */ } }
          return;
        }
        let nav = null;
        try { nav = await gate.navigate(g.profileId, newTid, url); } catch (e) { nav = { ok: false, error: String(e && e.message) }; }
        if (!(nav && nav.ok)) {   // r11597 S1: the answer never claims an open that did not happen — answered by name, the empty tab closed
          const closed = await closeEmpty();
          g.refusals = (g.refusals || 0) + 1;
          log.warn?.(`[cdp-mediator] ${g.profileId}: the new tab ${String(newTid).slice(0, 8)} was not sent to ${site || 'its address'} (${String((nav && nav.error) || 'no answer').slice(0, 120)}) — ${closed ? 'closed' : 'it could NOT be closed'}, the agent told ${M.ADDRESS_NOT_SENT_CODE}`);
          if (ws.readyState === WebSocket.OPEN) { try { sendOwn(JSON.stringify(M.refusal(msg.id, M.ADDRESS_NOT_SENT_CODE, M.addressNotSentWords({ site, error: nav && nav.error, closed }), pend.sessionId))); } catch { /* gone */ } }
          return;
        }
        if (ws.readyState !== WebSocket.OPEN) return;
        try { const held = out.reply; for (const ev of out.emit) sendClient(JSON.stringify(ev)); sendClient(JSON.stringify(held), held); } catch { /* gone */ }
      })
      .catch((e) => log.warn?.(`[cdp-mediator] ${g.profileId}: a split create's held answer threw — ${e && e.message}`));   // r11867 R5: no promise left without a catch
  }
  /** row B-a64a (r9197 (7)): the unread part of a grant's pause — ONE cheap fact of its own a call or an event reads (the keeper's
   *  `unread` predicate: 0 none · 1 paused past the bound · 2 paused with a viewer of the person attached), never the whole paused() */
  function unreadStateOf(g) { try { return typeof g.unread === 'function' ? (Number(g.unread()) || 0) : 0; } catch { return 0; } }
  /** r11769 M2: THE JUDGE's OWN READING of a call at the moment it is finally sent (a held or chained AGENT call, or a split create before
   *  the hub sends its address): the unread part of the grant's pause (onClient's own rule, both modes), then judge / judgeScope with the
   *  pause read NOW. → null (it goes) · the refusal reply to answer · false (dropped, as onClient drops a call that is neither). */
  function judgedAgain(g, conn, msg) {
    let pauseFact = null; try { pauseFact = typeof g.paused === 'function' ? g.paused() : null; } catch { pauseFact = null; }
    const sid = msg.sessionId == null || msg.sessionId === '' ? null : String(msg.sessionId);
    const us = unreadStateOf(g), passes = us > 0 && (M.UNREAD_ALWAYS_METHODS.has(msg.method) || (us === 2 && M.UNREAD_VIEW_METHODS.has(msg.method)));   // onClient's own pass, spelled apart (its line is anchored once)
    if (us && !passes) { const uf = pauseFact && typeof pauseFact === 'object' && pauseFact.code ? pauseFact : unreadFactOf(g); g.unreadRefused = (g.unreadRefused || 0) + 1; return M.refusal(msg.id, String(uf.code), String(uf.error || uf.code), sid); }
    const v = g.mode === M.SCOPE_MODE ? M.judgeScope(msg, g.scope, { place: g.place || null }) : M.judge(msg, g.scope, { paused: !!pauseFact, browser: conn ? conn.browser : null, place: g.place || null });
    return v.kind === 'forward' ? null : v.kind === 'refuse' ? v.reply : false;
  }
  const UNREAD_FALLBACK = Object.freeze({ code: 'groups_unread_bound', error: 'whether this lease is still yours through a Task Group could not be read for 60 s — nothing was done; your lease is kept and works again by itself once it reads' });
  /** the refusal the pause says (the keeper's own words in its pause fact, else the code's own) */
  function unreadFactOf(g) { let f = null; try { f = typeof g.paused === 'function' ? g.paused() : null; } catch { f = null; } return f && typeof f === 'object' && f.code ? f : UNREAD_FALLBACK; }
  /** row B-a64a: what a grant's channel did while paused past the unread bound — read once at the lift (→ null: no grant): the events it
   *  did not forward, and apart (r9197 (2)) the person's own view's calls and frames it let through */
  function takeUnreadDropped({ profileId, browserKey } = {}) { const g = grantOf(profileId, browserKey); if (!g) return null; const out = { dropped: g.unreadDropped || 0, shown: g.unreadShown || 0 }; g.unreadDropped = 0; g.unreadShown = 0; return out; }

  // ── lifecycle ──
  function listen() {
    if (closed) return Promise.reject(new Error('cdp-mediator: shut down'));
    if (port) return Promise.resolve(port);
    if (listening) return listening;
    listening = new Promise((resolve, reject) => {
      server = http.createServer((req, res) => { onRequest(req, res).catch((e) => { try { answer(res, 500, { error: 'mediator_error', message: e && e.message }); } catch { /* gone */ } }); });
      wss = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD, perMessageDeflate: false });
      server.on('upgrade', onUpgrade);
      server.on('error', (e) => { if (!port) { listening = null; reject(e); } else log.warn?.(`[cdp-mediator] server error: ${e && e.message}`); });
      server.listen(0, '127.0.0.1', () => { port = server.address().port; log.log?.(`[cdp-mediator] listening on 127.0.0.1:${port} (per-session CDP urls, §6.5)`); resolve(port); });
    });
    return listening;
  }
  /** ONE grant per (profile, conversation): minted on first ask, re-used
   *  after (the upstream and the paused reader refreshed; the scope KEPT — a
   *  lease that re-attaches keeps its tabs; `targetIds` are ADDED). */
  async function grantFor({ profileId, browserKey, upstream = null, targetIds = [], paused = null, unread = null, place = null, mode = M.MEDIATED_MODE } = {}) {
    if (!profileId || !browserKey) throw Object.assign(new Error('a grant names a profile and a conversation'), { code: 'bad-request' });
    await listen();
    { const pend = adopting.get(String(profileId)); if (pend) await Promise.race([pend, new Promise((res) => { const t = setTimeout(res, ADOPT_WAIT_MS); if (t.unref) t.unref(); })]); }   // (lane chrome-157, W6: the adoption's put-back before the first grant)
    const key = M.grantKey(profileId, browserKey);
    let g = byKey.has(key) ? grants.get(byKey.get(key)) : null;
    if (!g) {
      g = { token: mintToken(), key, profileId: String(profileId), browserKey: String(browserKey), upstream: null, scope: M.newScope({}), paused: null, conns: new Set(), pendingUps: new Set(), createdAt: now(), lastUsedAt: 0, refusals: 0, dropped: 0, unclassified: null, lastInterrupt: null };
      grants.set(g.token, g); byKey.set(key, g.token);
      log.log?.(`[cdp-mediator] grant minted for ${g.browserKey} on ${g.profileId}`);
    }
    for (const t of targetIds || []) admitInto(g, t);
    g.mode = mode === M.SCOPE_MODE ? M.SCOPE_MODE : M.MEDIATED_MODE; // lane browser-shared-profile-freeze: the road the keeper judged (leaseRoadVerdict)
    if (typeof paused === 'function') g.paused = paused;
    if (typeof unread === 'function') g.unread = unread;   // row B-a64a (r9197 (7)): the unread part, cheap
    if (typeof place === 'function') g.place = place;   // B-9584 (B), r2311 (3)(4): the profile's location kind, read live at a geolocation call
    if (upstream !== undefined && upstream !== g.upstream) repointGrant(g, upstream);
    return { token: g.token, url: M.mediatedBrowserUrl({ port, token: g.token }), httpBase: M.mediatedHttpBase({ port, token: g.token }), view: view(g) };
  }
  /**
   * THE TAKEOVER INTERRUPTS (the owner's ruling, 2026-09-27). Called by the keeper at the takeover instant, BEFORE
   * anything is announced: every call of this (profile, conversation) lease still waiting on the browser whose class
   * is refused while the user drives is answered NOW with `browser_interrupted` (the same words a new call meets —
   * browser-mediation.pausedWords), marked `aborted` (the browser's own late reply is swallowed; its scope growth
   * stands), and every CDP session that was running one of the aborted SCRIPT calls gets ONE
   * `Runtime.terminateExecution` (browser-mediation.interruptPlan; measured on Chrome 153: a running script stops at
   * once, nothing running = no effect, a script awaiting a timer keeps its continuation — it cannot be recalled).
   * Synchronous: the refusals are written before this returns. → {aborted:[{method, sessionId}], terminated, at}
   */
  function interrupt({ profileId, browserKey } = {}) {
    const g = grantOf(profileId, browserKey);
    const out = { aborted: [], terminated: 0, at: now() };
    if (g) stepWindow(g.profileId, { kind: 'takeover' });   // (lane chrome-157: THE WINDOW — a takeover puts the profile back, on either road; the lease whose window it was is TOLD by the notice road, whoever was taken over — the closure list S5)   // …and the lease whose window it was is told (its takeover card and its handback; a sibling lease's interrupt may have closed it first)
    if (!g || g.mode === M.SCOPE_MODE) return out; // lane browser-shared-profile-freeze: the cooperative road never interrupted its calls (its pause is /resolve's)
    const rec = { at: out.at, aborted: 0, methods: [], terminated: 0, terminateAnswers: [], landed: 0, landedMethods: [] }; // verify r6: `landed` = aborted calls the browser still answered with a success (they took effect)
    for (const conn of g.conns) {
      const plan = M.interruptPlan([...conn.pending].map(([id, p]) => ({ id, method: p.method, sessionId: p.sessionId, aborted: !!p.aborted })), { pageConn: conn.kind === 'page' });
      for (const a of plan.abort) {
        const p = conn.pending.get(a.id);
        if (!p || p.aborted) continue;
        p.aborted = true; p.interruptAt = out.at;
        g.refusals = (g.refusals || 0) + 1;
        if (conn.credits && conn.credits.has(a.id)) { const c = conn.credits.get(a.id); conn.credits.delete(a.id); settleCredit(c, { ok: false, code: M.INTERRUPTED_CODE, error: 'interrupted by the takeover' }); }
        try { conn.sendOwn(JSON.stringify(M.refusal(a.id, M.INTERRUPTED_CODE, M.pausedWords(a.method, M.pausedVerdict(a.method)), a.sessionId))); } catch { /* gone */ }
        out.aborted.push({ method: a.method, sessionId: a.sessionId });
      }
      for (const sid of plan.terminate) {
        conn.internal = conn.internal || new Map();
        let iid = INTERNAL_ID_BASE - (conn.nextInternal = (conn.nextInternal || 0) + 1);
        while (conn.pending.has(iid) || conn.internal.has(iid)) iid -= 1;
        conn.internal.set(iid, { method: 'Runtime.terminateExecution', sessionId: sid, at: out.at });
        try { conn.up.send(JSON.stringify({ id: iid, method: 'Runtime.terminateExecution', params: {}, ...(sid ? { sessionId: sid } : {}) })); out.terminated++; } catch { conn.internal.delete(iid); }
      }
    }
    rec.aborted = out.aborted.length; rec.methods = [...new Set(out.aborted.map((a) => a.method))]; rec.terminated = out.terminated;
    g.lastInterrupt = rec;
    if (out.aborted.length) log.log?.(`[cdp-mediator] ${g.browserKey} on ${g.profileId}: the user took over — ${out.aborted.length} call(s) in flight interrupted (${rec.methods.join(', ')}; browser_interrupted)${out.terminated ? `, Runtime.terminateExecution on ${out.terminated} session(s)` : ''}`);
    return out;
  }
  /** lane vault-login r28 (Rule 2): when a login fill starts or arms on `(profileId, targetId)`, abort every in-flight
   *  read/refused CDP call on that tab across all grants (both `mediated` and `scope` modes) with `login_fill_live`,
   *  swallow the browser's late reply, and taint any active `Tracing` session — WITHOUT sending `Runtime.terminateExecution`,
   *  so the login page's own scripts and form submission continue undisturbed. */
  function interruptForFill({ profileId, targetId = null } = {}) {
    const pid = String(profileId || '');
    const wantTid = targetId ? String(targetId) : null;
    const out = { aborted: [], at: now() };
    if (!pid) return out;
    for (const g of grants.values()) {
      if (g.profileId !== pid) continue;
      const inGrantScope = !wantTid || (g.scope && g.scope.targets && g.scope.targets.has(wantTid));
      for (const conn of g.conns) {
        if (!inGrantScope && !(conn.kind === 'page' && conn.targetId === wantTid)) continue;
        if (conn.tracingActive && (!wantTid || conn.kind !== 'page' || conn.targetId === wantTid)) {
          conn.traceTainted = true;
        }
        for (const [id, p] of conn.pending) {
          if (!p || p.aborted || p.hadCredit || id === undefined || id === null) continue;
          const pTid = p.targetId || (conn.kind === 'page' ? conn.targetId : (!p.wrapped && p.sessionId && g.scope ? g.scope.sessions.get(String(p.sessionId)) || null : null));
          if (wantTid && !p.unknownSession && pTid !== wantTid) continue;
          if (p.wrapped) {
            p.aborted = true;
            p.fillAborted = true;
            g.refusals = (g.refusals || 0) + 1;
            try { conn.sendOwn(JSON.stringify(M.refusal(id, M.CDP_REFUSAL_CODE, M.ALWAYS_REFUSED_WHY['Target.sendMessageToTarget'] || 'Target.sendMessageToTarget is refused — use flat sessions', p.sessionId))); } catch { /* gone */ }
            out.aborted.push({ method: p.method, sessionId: p.sessionId || null, browserKey: g.browserKey });
            continue;
          }
          const lfv = M.liveFillCdpVerdict(p.method, { allowVerb: null, params: p.params || null });
          if (!lfv.refuse) continue;
          p.aborted = true;
          p.fillAborted = true;
          g.refusals = (g.refusals || 0) + 1;
          try { conn.sendOwn(JSON.stringify(M.refusal(id, lfv.code, lfv.error, p.sessionId))); } catch { /* gone */ }
          out.aborted.push({ method: p.method, sessionId: p.sessionId || null, browserKey: g.browserKey });
        }
      }
    }
    return out;
  }
  /** lane S2: settle a credit's waiter once (the bridge's input receipt). */
  function settleCredit(c, r) { if (!c || c.done) return; c.done = true; if (c.timer) clearTimeout(c.timer); try { c.resolve(r); } catch { /* none */ } }
  /**
   * lane S2: ONE credit for ONE forwarded viewer input record (measured 1:1 on 0.38.1) — minted by the live view's
   * bridge BEFORE it forwards; resolves with the browser's own reply to the `Input.*` call that spent it, or
   * `not_dispatched` when none came within the credit's life (the stream server never asked the browser). A grant
   * that does not exist (no lease on this pair) answers at once.
   */
  function creditInput({ profileId, browserKey, record = null, targetId = null } = {}) {
    const g = grantOf(profileId, browserKey);
    if (!g) return Promise.resolve({ ok: false, code: 'no_grant', error: 'this conversation holds no mediated lease on that browser' });
    // lane S2 verify: a credit names the CDP call its record becomes — a record that becomes none is not creditable
    const expect = M.creditExpectation(record, { targetId }); // verify r2: bound to the tab the user is looking at (the stream's active tab), when the stream named it
    if (!expect) return Promise.resolve({ ok: false, code: 'not_creditable', error: 'not an input record a browser can be asked to act on' });
    g.credits = g.credits || [];
    return new Promise((resolve) => {
      const c = { at: now(), resolve, done: false, timer: null, expect };
      c.timer = setTimeout(() => { const i = g.credits.indexOf(c); if (i >= 0) g.credits.splice(i, 1); settleCredit(c, M.creditExpiryReceipt(c)); }, M.INPUT_CREDIT_MS + 100); // verify r3: the expiry says what was seen (other_tab / not_dispatched)
      if (c.timer.unref) c.timer.unref();
      g.credits.push(c);
      if (g.credits.length > 256) settleCredit(g.credits.shift(), { ok: false, code: 'not_dispatched', error: 'too many inputs waiting' });
    });
  }
  /** lane chrome-157 r2: read the browser's own name for THIS connection (/json/version) — at each wire, and again at an
   *  unclassified refusal when the last read failed (paced by VERSION_RETRY_MS). A journal line waiting on the read is said
   *  when it settles, naming the browser or saying plainly it did not say its version. */
  function askVersion(g, conn) {
    if (conn.browser || conn.versionAsking || (conn.versionFailedAt && now() - conn.versionFailedAt < versionRetryMs)) return;
    conn.versionAsking = true;
    const settle = (b) => {
      conn.versionAsking = false;
      if (b) conn.browser = b; else conn.versionFailedAt = now();
      const w = conn.versionWaiters; conn.versionWaiters = null;
      if (w) for (const f of w) { try { f(); } catch { /* a journal line */ } }
    };
    fetchJson(g, '/json/version').then((r) => settle(r && r.ok && r.json ? M.browserLabel(r.json.Browser) : null), () => settle(null));
  }
  /** lane chrome-157 r2: an unclassified (shaped) name — the grant's view lists ≤ UNCLASSIFIED_KEEP, the journal says ≤
   *  UNCLASSIFIED_SAY a run, once each, the rest counted. */
  function noteUnclassified(g, conn, method) {
    g.unclassified = g.unclassified || new Set();
    if (!g.unclassified.has(method)) { if (g.unclassified.size < UNCLASSIFIED_KEEP) g.unclassified.add(method); else g.unclassifiedMore = (g.unclassifiedMore || 0) + 1; }
    if (unclassifiedSaid.has(method)) return;
    if (unclassifiedSaid.size >= UNCLASSIFIED_SAY) {
      unsaid++;
      if (!sayFull) { sayFull = true; log.warn?.(`[cdp-mediator] ${UNCLASSIFIED_SAY} different methods with no row in the CDP census were journalled this run — later ones are refused without a line each (counted, said at shutdown; a grant's view lists up to ${UNCLASSIFIED_KEEP})`); }
      return;
    }
    unclassifiedSaid.add(method);
    const say = () => log.warn?.(`[cdp-mediator] ${method} has no row in the CDP census (src/cdp-census.js) — refused on a mediated lease (first seen from ${g.browserKey} on ${g.profileId}, the browser ${conn.browser || 'did not say its version'}); a row classing it lifts this`);
    if (!conn.browser) askVersion(g, conn);
    if (conn.browser || !conn.versionAsking) say(); else (conn.versionWaiters = conn.versionWaiters || []).push(say);
  }
  /** lane chrome-157 r2: a name that is no CDP method's shape — counted on the grant, journalled ONCE a run without the name. */
  function noteMalformed(g) {
    g.malformed = (g.malformed || 0) + 1;
    if (malformedSaid) return;
    malformedSaid = true;
    log.warn?.(`[cdp-mediator] a mediated lease sent a method name that is not a CDP method's shape — refused bad_message, nothing of the name kept or written (first from ${g.browserKey} on ${g.profileId}); later ones are counted on the grant's view only`);
  }
  /** Put a browser's download behaviour back to the profile's own (`behavior: 'default'`) over ONE short connection of its own — it works
   *  whether or not the lease's connection still stands. Best-effort, bounded: → true when the browser answered without an error. */
  function putBackDownloads(upstream, { timeoutMs = FETCH_MS } = {}) {
    if (!upstream) return Promise.resolve(false);
    return new Promise((resolve) => {
      let done = false, up = null;
      const fin = (ok) => { if (done) return; done = true; clearTimeout(timer); try { up && up.close(); } catch { /* none */ } resolve(ok); };
      const timer = setTimeout(() => fin(false), timeoutMs);
      try { up = new WebSocket(String(upstream), { perMessageDeflate: false, handshakeTimeout: timeoutMs }); } catch { return fin(false); }
      up.on('error', () => fin(false));
      up.on('open', () => { try { up.send(JSON.stringify({ id: 1, method: 'Browser.setDownloadBehavior', params: { behavior: 'default' } })); } catch { fin(false); } });
      up.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { m = null; } if (m && m.id === 1) fin(!m.error); });
    });
  }
  /** Send ONE call of the mediator's own on a lease's connection (its reply swallowed, handed to `onReply(ok)`). → sent? */
  function sendInternal(conn, method, params, onReply, sessionId = null) {
    if (!conn || !conn.up || conn.up.readyState !== WebSocket.OPEN) return false;
    conn.internal = conn.internal || new Map();
    let iid = INTERNAL_ID_BASE - (conn.nextInternal = (conn.nextInternal || 0) + 1);
    while (conn.pending.has(iid) || conn.internal.has(iid)) iid -= 1;
    conn.internal.set(iid, { method, at: now(), onReply });
    try { conn.up.send(JSON.stringify({ id: iid, method, params, ...(sessionId ? { sessionId } : {}) })); return true; } catch { conn.internal.delete(iid); return false; }
  }
  const ownerGrant = (key) => { const t = byKey.get(key); return t ? grants.get(t) : null; };
  /** THE WINDOW's executor (lane chrome-157, the .401 read + the closure list): M.windowStep decides; this keeps the state, runs the
   *  deadline's timer (the bound when nothing began, the ceiling in flight), sends the put-back — on the channel the owner SET (its
   *  connection and its page session), with the events as the owner asked there, so its next set follows it and it hears nothing new
   *  (S3, S6); else (that channel gone, or no ordered road) on one short connection of its own — tells the lease through the notice
   *  road (onTold → the keeper → a free notice at its next turn; S2, S5), and says each in the journal (the profile, the lease, the
   *  door; never a path, a file name, a token or a raw url). → windowStep's answer */
  function stepWindow(profileId, act, { g = null, conn = null, sid = null } = {}) {
    const pid = String(profileId);
    const w = windows.get(pid) || { st: null, timer: null, conn: null, sid: null, upstream: null, browserKey: null };
    const was = w.st;
    const owner = was ? ownerGrant(was.owner) : (act && (act.kind === 'set' || act.kind === 'begin') ? g : null);
    const ordered = !!(w.conn && owner && owner.conns.has(w.conn) && w.conn.up && w.conn.up.readyState === WebSocket.OPEN);
    const r = M.windowStep(was, { ...act, ordered });
    w.st = r.state;
    if (r.state && r.state.phase === 'open') {
      const opened = !was || was.phase !== 'open' || was.n !== r.state.n;
      if (act.kind === 'set' && conn) { w.conn = conn; w.sid = sid; }   // the window lives with the connection (and the channel) that set it last
      if (opened) {
        w.upstream = g ? g.upstream : w.upstream; w.browserKey = g ? g.browserKey : w.browserKey;
        log.log?.(`[cdp-mediator] ${w.browserKey} on ${pid}: the profile's download folder lent to this lease — until its download needs it no more (at most ${Math.round(Number(r.state.bound) / 1000)} s with none begun, the same past its last begin), a takeover, the lease's end or its setting connection's`);
      }
    }
    if (r.admit && owner) { owner.scope.downloads.set(r.admit, owner.scope.downloads.get(r.admit) || { ended: false }); }
    if (r.told) {
      const to = r.toldTo === 'actor' ? (g || owner) : (owner || g);
      const begun = BEGIN_TOLD.has(r.told);
      const quiet = begun && to && to.toldBegin instanceof Set && to.toldBegin.has(r.told);   // a download of its tab with no folder of its own lent: said ONCE per reason until its next set (B-0645: never one reason silencing another)
      if (to && !quiet) {
        if (begun) { if (!(to.toldBegin instanceof Set)) to.toldBegin = new Set(); to.toldBegin.add(r.told); }
        to.windowTold = { why: r.told, at: now() };
        tell({ profileId: pid, browserKey: to.browserKey, why: r.told });
        log.log?.(`[cdp-mediator] ${to.browserKey} on ${pid}: told — ${r.told}`);
      }
    }
    if (act.kind === 'set' && g && act.behavior !== 'default' && r.forward) g.toldBegin = null;
    if (w.timer) { clearTimeout(w.timer); w.timer = null; }
    if (r.state && r.state.phase === 'open') {
      w.timer = setTimeout(() => { const x = windows.get(pid); if (x) { x.timer = null; stepWindow(pid, { kind: 'bound', now: now(), unread: !!(x.conn && x.conn.flow && x.conn.flow.facts().paused) }); } }, Math.max(0, Number(r.state.deadline) - now()) + 5);
      if (w.timer.unref) w.timer.unref();
    }
    if (r.putBack) {
      const n = r.state ? r.state.n : (was && was.n);
      const say = (ok) => log.log?.(`[cdp-mediator] ${w.browserKey || '?'} on ${pid}: the profile's download folder ${ok ? 'put back' : 'NOT put back (the browser did not answer)'} — ${r.putBack}`);
      const mine = () => { const x = windows.get(pid); return x === w && x.st && x.st.phase === 'closing' && x.st.n === n ? x : null; };   // B-0645: THIS window's record (an n restarts at 1 once a record is gone — a stale callback never reaches a new window)
      const done = (ok, via) => { say(ok); if (ok) { if (via === 'ordered') w.orderedOk = n; emitFolder({ kind: 'back', profileId: pid, browserKey: w.browserKey || null }); } if (r.state && r.state.phase === 'closing' && mine()) stepWindow(pid, { kind: 'putBackDone', n, via }); };   // B-0645 (1): which put-back answered; the cure: a confirmed put-back (even a late ordered one) ends the person's notice
      // B-0645 (1): the ORDERED put-back answered with an error — the hub's own goes out through the step (state first: not ordered) only
      // while the ordered one is still the one out; after its answer bound the hub's own is already on its way — nothing more is sent
      const fallBack = () => { say(false); if (mine() && mine().st.ordered) queueMicrotask(() => { const x = mine(); if (x && x.st.ordered) stepWindow(pid, { kind: 'putBackLost', n }); }); };
      // B-0645 (2): the hub's own put-back unanswered ⇒ the window step decides — sent again (bounded) or given up (said)
      const lostOwn = () => { say(false); if (!mine()) return; const t2 = setTimeout(() => { if (!mine()) return; const q = stepWindow(pid, { kind: 'putBackLost', n, own: true }); if (q && q.lost) { if (w.orderedOk === n) log.log?.(`[cdp-mediator] ${w.browserKey || '?'} on ${pid}: the hub's own put-back went unanswered ${M.WINDOW_PUTBACK_TRIES} times, but the browser HAD confirmed the ordered put-back — the profile's download folder is back`); else { log.warn?.(`[cdp-mediator] ${w.browserKey || '?'} on ${pid}: the profile's download folder was NOT confirmed put back after ${M.WINDOW_PUTBACK_TRIES} tries — the browser did not answer; the person's own downloads may still land in the lent folder until it does (told in For you)`); emitFolder({ kind: 'lost', profileId: pid, browserKey: w.browserKey || null }); } } }, PUTBACK_GAP_MS); if (t2.unref) t2.unref(); };   // a gap between tries (a browser restarting); a window that moved on meanwhile: nothing
      const asked = !!(w.conn && w.conn.asked && w.conn.asked.get(w.sid || '') === true);
      const short = () => putBackDownloads(w.upstream).then((ok) => (ok ? done(true, 'own') : lostOwn()));
      // measured (154 + 157): a {behavior:'default'} on the page session that set the folder puts the WHOLE profile back, and that
      // session then hears only its own page's downloads — the ordered put-back goes there, as the lease asked its events
      const sent = r.state && r.state.phase === 'closing' && r.state.ordered && sendInternal(w.conn, 'Browser.setDownloadBehavior', { behavior: 'default', eventsEnabled: asked }, (ok) => { if (ok) done(true, 'ordered'); else fallBack(); }, w.sid);
      if (!sent) short();
      else {   // F1: closing always ends — an answer that does not come in its bound is followed by the hub's own put-back
        const t = setTimeout(() => { const x = windows.get(pid); if (x === w && x.st && x.st.phase === 'closing' && x.st.ordered && x.st.n === n) stepWindow(pid, { kind: 'putBackLost', n }); }, windowAnswerMs);
        if (t.unref) t.unref();
      }
    }
    if (!r.state && !w.timer) windows.delete(pid); else windows.set(pid, w);
    return r;
  }
  /** A hub start ADOPTED a profile's browser (the keeper's boot — THE WINDOW's fourth door, W6): its folder put back before the
   *  first grant on it is handed out (grantFor awaits this, bounded), tried again when the browser does not answer, and said when
   *  it could not be done. → {ok, tries} */
  function adopt(profileId, upstream, { tries = ADOPT_TRIES, gapMs = ADOPT_GAP_MS } = {}) {
    const pid = String(profileId);
    if (!upstream) return Promise.resolve({ ok: false, tries: 0 });
    const run = (async () => {
      const r = M.windowStep(windows.has(pid) ? windows.get(pid).st : null, { kind: 'adopt' });
      if (!r.putBack) return { ok: true, tries: 0 };
      for (let i = 1; i <= tries; i++) {
        // (S7 / F6: a set on this profile is HELD until this adoption ends — no window can open between two tries)
        if (await putBackDownloads(upstream)) { log.log?.(`[cdp-mediator] ${pid}: adopted at the hub's start — its download folder put back to the profile's own${i > 1 ? ` (try ${i})` : ''}`); return { ok: true, tries: i }; }
        if (i < tries) await new Promise((res) => { const t = setTimeout(res, gapMs * i); if (t.unref) t.unref(); });
      }
      log.warn?.(`[cdp-mediator] ${pid}: adopted at the hub's start — its download folder could NOT be put back (${tries} tries, the browser did not answer); if an agent's download was in flight when the hub stopped, the person's downloads may land in that folder until this browser restarts`);
      return { ok: false, tries };
    })();
    adopting.set(pid, run);
    run.finally(() => { if (adopting.get(pid) === run) adopting.delete(pid); });
    return run;
  }
  function repointGrant(g, upstream) {
    const was = g.upstream;
    g.upstream = upstream ? String(upstream) : null;
    if (was && was !== g.upstream) { stepWindow(g.profileId, { kind: 'repoint' }); closeConns(g, 1012, g.upstream ? 'browser_restarting' : 'browser_stopped'); }   // (lane chrome-157: a restarted / stopped browser's setting died with it — no stale window)
  }
  /** A connection's browser side ends with it. One that was PAUSED is cut: a socket nobody reads never finishes the closing handshake
   *  (the browser would hold what it had for this client half a minute more). A client that rested is read on, for its own handshake. */
  function endUpstream(c) {
    const up = c.up, paused = c.flow.end();
    if (c.flowUp.end()) { try { c.ws.resume(); } catch { /* gone */ } }
    try { if (up.readyState === WebSocket.OPEN || up.readyState === WebSocket.CONNECTING) { if (paused) up.terminate(); else up.close(); } } catch { /* gone */ }
  }
  function closeConns(g, code, reason) {
    for (const c of [...g.conns]) { g.conns.delete(c); try { c.ws.close(code, reason); } catch { /* gone */ } endUpstream(c); }
    // a client still PARKED on its upstream's open: that upstream is terminated and the client answered 503 by name (verify r3 M3)
    for (const pk of [...g.pendingUps]) { g.pendingUps.delete(pk); pk.why = pk.why || REFUSE_TEXT[reason] || REFUSE_TEXT.lease_gone; try { pk.up.terminate(); } catch { /* gone */ } }
  }
  /** The profile's browser restarted (a new upstream url) or stopped (null):
   *  every grant on it is re-pointed; live connections close by name. */
  function repoint(profileId, upstream) {
    let n = 0;
    for (const g of grants.values()) if (g.profileId === String(profileId)) { repointGrant(g, upstream); n++; }
    return n;
  }
  /** Close every target a grant owns IN THE BROWSER (one bounded upstream
   *  connection, `Target.closeTarget` per id): a mediated `close --all` closes
   *  the session's daemon side only — `Browser.close` is refused through a
   *  session url — so the lease's tabs would outlive the lease (measured on
   *  0.32.0 + Chrome 153). Best-effort: `{closed, failed}`, never a throw. */
  function closeTargetsOf(g, { timeoutMs = 4000 } = {}) {
    const ids = g && g.scope ? [...g.scope.targets] : [];
    if (!ids.length || !g.upstream) return Promise.resolve({ closed: 0, failed: ids.length ? ids.length : 0, why: ids.length ? 'browser stopped' : null });
    return new Promise((resolve) => {
      let done = false, closed = 0, failed = 0, up = null;
      const fin = () => { if (done) return; done = true; try { up?.close(); } catch { /* none */ } resolve({ closed, failed: failed + (ids.length - closed - failed), why: null }); };
      const timer = setTimeout(fin, timeoutMs);
      try { up = new WebSocket(g.upstream, { perMessageDeflate: false, handshakeTimeout: timeoutMs }); } catch { clearTimeout(timer); return resolve({ closed: 0, failed: ids.length, why: 'bad upstream' }); }
      up.on('error', () => { clearTimeout(timer); fin(); });
      up.on('open', () => { ids.forEach((id, i) => { try { up.send(JSON.stringify({ id: i + 1, method: 'Target.closeTarget', params: { targetId: id } })); } catch { /* gone */ } }); });
      up.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { m = null; } if (!m || m.id == null) return; if (m.result && m.result.success !== false) closed++; else failed++; if (closed + failed >= ids.length) { clearTimeout(timer); fin(); } });
    });
  }
  /** A lease ended: its grant goes, its connections close 1008 `lease_gone`,
   *  and (by default) its tabs are closed in the browser — the answer carries
   *  that close as a promise the caller may await or let run. */
  function revoke({ profileId, browserKey, closeTargets = true } = {}) {
    const key = M.grantKey(profileId, browserKey);
    const t = byKey.get(key);
    if (!t) return { revoked: false, closing: Promise.resolve({ closed: 0, failed: 0, why: 'no grant' }) };
    const g = grants.get(t);
    byKey.delete(key); grants.delete(t);
    if (!g) return { revoked: false, closing: Promise.resolve({ closed: 0, failed: 0, why: 'no grant' }) };
    stepWindow(g.profileId, { kind: 'leaseEnd', key });   // (lane chrome-157: THE WINDOW — only the window this lease opened)
    closeConns(g, 1008, 'lease_gone');
    const n = g.scope.targets.size;
    if (g.mode === M.SCOPE_MODE) closeTargets = false; // lane browser-shared-profile-freeze: a cooperative lease's tabs outlive its url (noteLeftTab — the page stays)
    const closing = closeTargets && n ? closeTargetsOf(g).then((r) => { log.log?.(`[cdp-mediator] grant revoked for ${g.browserKey} on ${g.profileId}: ${r.closed}/${n} tab(s) closed${r.failed ? `, ${r.failed} not` : ''} (${g.refusals} refusal(s), ${g.dropped} event(s) withheld)`); return r; }) : Promise.resolve({ closed: 0, failed: 0, why: n ? 'kept' : null });
    if (!(closeTargets && n)) log.log?.(`[cdp-mediator] grant revoked for ${g.browserKey} on ${g.profileId} (${g.refusals} refusal(s), ${g.dropped} event(s) withheld)`);
    return { revoked: true, closing };
  }
  function revokeWhere(pred, opts = {}) { let n = 0; for (const g of [...grants.values()]) if (pred(view(g))) { revoke({ profileId: g.profileId, browserKey: g.browserKey, ...opts }); n++; } return n; }
  function admitTarget(profileId, browserKey, targetId) { const t = byKey.get(M.grantKey(profileId, browserKey)); const g = t ? grants.get(t) : null; if (!g || !targetId) return false; admitInto(g, targetId); return true; }
  /** B-70af: an admission OUTSIDE a connection's own reply (the keeper's tab, a grant's targetIds) — a target it brings INTO the
   *  scope is announced to each live connection that dropped it, once (its driver learns a tab only from it: «No tab with target
   *  id» before); one already in scope is never announced again (the entry only ends). */
  function admitInto(g, targetId) {
    const was = M.inScope(g.scope, targetId);
    M.admitTarget(g.scope, targetId);
    for (const c of g.conns) { const ev = M.replayOnAdmit(c.withheld, targetId, { wasInScope: was }); if (ev && unreadStateOf(g)) { g.unreadDropped = (g.unreadDropped || 0) + 1; continue; } if (ev && c.deliver) c.deliver(ev); }   // row B-a64a (r9197 (3)): a replay is counted and skipped while paused
  }
  function grantOf(profileId, browserKey) { const t = byKey.get(M.grantKey(profileId, browserKey)); return t ? grants.get(t) : null; }
  function urlFor(profileId, browserKey) { const g = grantOf(profileId, browserKey); return g && port ? M.mediatedBrowserUrl({ port, token: g.token }) : null; }
  function list() { return [...grants.values()].map(view); }
  function shutdown() {
    closed = true;
    if (unsaid) { log.warn?.(`[cdp-mediator] and ${unsaid} more refused call(s) of methods with no census row this run were not journalled one by one (past the first ${UNCLASSIFIED_SAY} names)`); unsaid = 0; }
    for (const pid of [...windows.keys()]) stepWindow(pid, { kind: 'hubStop' });   // (lane chrome-157: best-effort, never awaited — a hub start's adoption puts it back too)
    for (const g of grants.values()) closeConns(g, 1001, 'server_shutdown');
    grants.clear(); byKey.clear();
    try { wss?.close(); } catch { /* none */ }
    try { server?.close(); } catch { /* none */ }
    server = null; wss = null; port = null; listening = null;
  }
  /** verify r6: what the LAST takeover of this (profile, conversation) lease interrupted — the keeper's audit answer reads
   *  `landed` off it (aborted calls the browser still answered with a success: they took effect on the page). */
  function interruptionOf(profileId, browserKey) {
    const g = grantOf(profileId, browserKey);
    if (!g || !g.lastInterrupt) return null;
    // `unsettled` = aborted calls of that takeover the browser has not answered yet (its late reply says whether they landed)
    let unsettled = 0;
    for (const conn of g.conns) for (const p of conn.pending.values()) if (p && p.aborted && p.interruptAt === g.lastInterrupt.at) unsettled++;
    return { ...g.lastInterrupt, methods: [...g.lastInterrupt.methods], landedMethods: [...(g.lastInterrupt.landedMethods || [])], terminateAnswers: [...g.lastInterrupt.terminateAnswers], unsettled };
  }
  return { listen, port: () => port, grantFor, repoint, revoke, revokeWhere, takeUnreadDropped, putBackDownloads, adopt, onTold: (fn) => { if (typeof fn !== 'function') return () => { }; toldListeners.add(fn); return () => toldListeners.delete(fn); }, onFolder: (fn) => { if (typeof fn !== 'function') return () => { }; folderListeners.add(fn); return () => folderListeners.delete(fn); }, windowToldOf: (profileId, browserKey) => { const g = grantOf(profileId, browserKey); return g && g.windowTold ? { ...g.windowTold } : null; }, downloadWindowOf: (profileId) => { const w = windows.get(String(profileId)); return w && w.st ? { phase: w.st.phase, browserKey: w.browserKey, began: w.st.began ? w.st.began.length : 0, pending: !!w.st.pending, ordered: !!w.st.ordered, then: w.st.then || null, deadline: w.st.deadline || null } : null; }, admitTarget, urlFor, list, available: () => !closed, shutdown, creditInput, interrupt, interruptForFill, interruptionOf, setLoginFence, setPlaceGate, _grant: grantOf, _closeTargetsOf: closeTargetsOf };
}

module.exports = { create, MAX_PAYLOAD, CLIENT_QUEUE_MAX_BYTES, FRAME_WITHHELD_CODE, frameWithheldWords /* r2445 */, REFUSE_TEXT, INTERNAL_ID_BASE, UNCLASSIFIED_KEEP, UNCLASSIFIED_SAY, VERSION_RETRY_MS, FETCH_MS, ADOPT_TRIES, ADOPT_GAP_MS, ADOPT_WAIT_MS };
