import { metric } from './telemetry-client.js';

// THE ATTACH CAPABILITY ADVERT (perf lane chunk D): every `attach` this client
// sends says it reads `seq` on `msg` frames, resumes by `sinceSeq` and answers
// `lagged` by re-attaching — the server cuts a stalled socket ONLY for a client
// that said so (an old client keeps today's unbounded delivery). One spelling,
// applied at the wire so no attach site can forget it (and `request`'s
// pending-dedup compares the same text `send` queued).
const ATTACH_CAPS = ['op-seq', 'letters', 'history-on-show', 'history-let-go', 'history-at', 'history-floor', 'history-floor-rewind', 'history-list-name'];   // letters (row B-f955): this page puts letters behind an open card's own (src/letters.js), so it is not sent the whole text with each of them; history-on-show (STAGE B, r7043): this page says `shown: false` for a window it does not paint and loads its history at the first show; history-let-go (C3, r8894): it re-attaches at the hub's frame of that name (src/shown-clock.js LET_GO_CAP); history-floor (E8 cut (ii), r16897 (2d)): it reads that the hub's list may begin later than the conversation (chat-floor.js); history-floor-rewind: …and that a rewind may go above that place. Neither is ever said without the roads scripts/test-chat-floor-word.mjs reads
const REFUSED_MIN = 1048576;   // row B-e351 (r10237 (2)): only a frame of a megabyte or more is ever taken for the one the hub closed the socket for as too large
const wireText = (d) => JSON.stringify(d && (d.type === 'attach' || d.type === 'create') && !d.caps ? { ...d, caps: ATTACH_CAPS } : d);   // C3 (r8894): a CREATE carries them too — the creating page's entry is the conversation's first client, and it never re-attaches while it lives

/** Is this `error` frame a refusal of ONE action (vs. "this session is gone")? THE ONE TEST (主开发 r11186 F4, r11325 G2): the chat
 *  view's error road (src/lib/chat-view.js), the opening's attach waiter (src/lib/session-lifecycle.js, through chat-view) and this
 *  socket's count of attaches in flight all ask it — one function, both sides */
const SCOPED_REFUSAL_CODES = new Set([
  'input-rejected',        // chat-input refused (size / frame-file capability)
  'not-codex-chat',        // a codex-only action on a non-codex or dead-chat session
  'queue-op-unsupported',  // the harness has no such input-queue operation
]);
function isScopedRefusal(msg) {
  return msg?.scope === 'action' || (!!msg?.code && SCOPED_REFUSAL_CODES.has(msg.code));
}

/** row B-6cfa (主开发 r18531): IS THIS `error` FRAME THE END OF THE CONVERSATION IT NAMES? One answer alone is: nobody on the hub knows it (any more). A refusal of
 *  one act, a fault inside the hub and «not read yet» name it too, and its program runs on. (An older hub gives that answer no code: its words say it) */
function isConversationGone(msg) {
  if (!msg || msg.type !== 'error' || isScopedRefusal(msg)) return false;
  return msg.code ? msg.code === 'session-unknown' || msg.code === 'ended-during-attach' : /^Session \S+ not found$/.test(msg.message || '');
}
const READ_AGAIN_MS = 10000;
/** row B-6cfa: the hub answered that it has not read this conversation yet: `ask` is called ONCE more, as soon as the list names it (`ask(true)`), or ten seconds on (a Stop of
 *  it, or a list that was missed). ONE ASK FOR ONE ANSWER: a second one sent while the first is still being answered (a long history) would take that answer's place, and so on
 *  for ever; the next «not read yet» arms it anew. A socket that drops ends it: the new one asks by itself → the end of it */
function whenRead(ws, sessionId, ask) {
  const off = () => { clearTimeout(timer); ws.offGlobal(onList); ws.offStateChange(onState); }, now = (named) => { off(); ask(named); };
  const onList = (m) => { if (m.type === 'active-sessions' && Array.isArray(m.sessions) && m.sessions.some((s) => s && s.id === sessionId)) now(true); }, onState = (connected) => { if (!connected) off(); };
  const timer = setTimeout(now, READ_AGAIN_MS, false); ws.onGlobal(onList); ws.onStateChange(onState);
  return off;
}

/** The send id of a held wire frame (a chat-input), or null — 主开发 r11400 (a) */
function sentIdOf(m) { try { const d = JSON.parse(m); return d && d.type === 'chat-input' && d.msgId ? String(d.msgId) : null; } catch { return null; } }

class WsManager {
  constructor() {
    this.ws = null; this.handlers = new Map(); this.globalHandlers = []; this.pending = [];
    this._connected = false;
    this._stateListeners = []; // {connected: bool} listeners
    // ATTACHES IN FLIGHT (perf r1): sessionId → when its attach was sent (or
    // queued), until its `attached`/`error` lands. The burst half of the slab
    // verdict (view-visibility.js attachSlab) reads the count; a drop clears it
    // (an unanswered attach on a dead socket is not in flight on the next one).
    this._attachInFlight = new Map();
    this.connect();
  }
  connect() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${proto}//${location.host}/ws`);
    this.ws.onopen = () => {
      this._noteReopen();   // 主开发 r11400 (a): BEFORE the state notify and the flush — the sends this socket held reach the hub NOW
      this._connected = true;
      this._everOpened = true; if (this._nameShown) { this._connected = false; location.reload(); return; }   // row B-e978: the name passes now, and the hub's words stand where the app was (not connected for the page: its texts go with the tab, carryTyped)
      this._cutOff(false);
      // Reconnect after an outage → record how long the client was cut off
      if (this._outageStart) { metric('ws-outage-ms', Date.now() - this._outageStart); this._outageStart = null; }
      this._notifyState(true);
      for (const m of this.pending) { this.ws.send(m); this._noteSent(m); } this.pending = [];
    };
    this.ws.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      this._unheard = [];   // row B-e351 (r10190 (a)): the hub read what this page sent before it
      this.rxCount = (this.rxCount || 0) + 1;   // B-8165: the frames this page has handled — a wake asks whether any arrived it had missed
      // tiny attribution ring for the long-task telemetry (what was being
      // processed when the main thread stalled) — cheap, 16 entries
      try { const r = (window.__vsWsRing = window.__vsWsRing || []); r.push(d.type + (d.op ? ':' + d.op : '')); if (r.length > 16) r.shift(); } catch { }
      // the ATTACH SLAB's cost on the wire (perf lane A: the slab is a text
      // window, not tail(50)) — frame length + record count, 32 entries; read by
      // test-chat-paging's first-paint legs and the incident capture
      // (+ chunk D: whether it carried a slab at all, and how many ops a held resume replayed)
      if ((d.type === 'attached' || (d.type === 'error' && !isScopedRefusal(d))) && d.sessionId) this._attachInFlight.delete(d.sessionId);   // 主开发 r11186 F4 / r11325 G2: a refusal of one action answers no attach — the opening's own test
      if (d.type === 'attached') { try { const r = (window.__vsAttachFrames = window.__vsAttachFrames || []); r.push({ sid: d.sessionId, len: e.data.length, n: Array.isArray(d.messages) ? d.messages.length : 0, slab: Array.isArray(d.messages), held: d.slab === 'held', replay: Array.isArray(d.replay) ? d.replay.length : 0, total: d.totalCount || 0, t: Date.now() }); if (r.length > 32) r.shift(); } catch { } }
      this.heard(d);
    };
    this.ws.onclose = (ev) => {
      this._refusedAt(ev && ev.code);   // row B-e351 (r10190 (a)): a frame the hub closed this socket for is never sent again, and said once
      // Only notify on a real transition: while the server is down, each failed
      // 2s retry fires onclose again — without this guard every retry appended
      // another "Disconnected from server" marker to every chat window.
      const wasConnected = this._connected;
      this._connected = false;
      this._attachInFlight.clear();
      if (wasConnected) { this._outageStart = Date.now(); this._notifyState(false); }
      // Auth token revoked/expired? The WS upgrade gets rejected before open —
      // probe once per close and bounce to the login page instead of retrying
      // forever against a 401.
      // (the hub's mark, or a socket that never opened: it may be the name this page was opened by, row B-e978. The mark is read before the status: the hub says 401 there too, for a page older than the mark)
      fetch('/api/home').then(r => { const named = r.headers?.get('X-VibeSpace-Refused') === 'stranger_name'; if (r.status === 401 && !named) location.href = '/login'; else if (named || !this._everOpened) this._askName(named); }).catch(() => {});
      // 2 s + 0–1 s JITTER (2.369.119, the peer-system lesson): every open tab
      // reconnecting on the same fixed timer hits the server in lockstep after
      // an outage — 19 windows re-attaching in the same second was the
      // inc-mtndq0vb storm. Jitter decorrelates the clients; nothing else changes.
      setTimeout(() => this.connect(), 2000 + Math.floor(Math.random() * 1000));
    };
    this.ws.onerror = () => {};
  }
  get connected() { return this._connected; }
  /** row B-e978: the page was served and no socket of it ever opened, or the hub refuses its reads now (the name lapsed, or the sign-in went; a page of an older VibeSpace goes by /login instead: src/stranger-page.js). Where a proxy in front hides the name this page was opened by, only a press and a socket carry it (their Origin), and with no sign-in on the hub
   *  refuses it there. So it is asked once in a way that carries it too; the hub's own page says why and the ways on, and takes this one's place */
  async _askName(refused = false) {
    if (this._nameShown || (this._nameAsked && !refused)) return;
    this._nameAsked = true;
    try {
      const r = await fetch('/api/home', { method: 'OPTIONS', headers: { Accept: 'text/html' } });
      if (r.status !== 403 || r.headers.get('X-VibeSpace-Refused') !== 'stranger_name') { this._nameAsked = r.ok; return; }   // the hub's own page alone (src/stranger-page.js MARK), never one of a proxy in front
      const said = new DOMParser().parseFromString(await r.text(), 'text/html');
      if (this._connected) { this._nameAsked = false; return; }   // a socket opened while that answer was on its way
      if (refused) { if (this.holdsWork && this.holdsWork()) { this._nameAsked = false; this._cutOff(true); return; } location.reload(); return; }   // (words that nobody saved are not thrown away: asked again with the next try; what stands in a message box goes with this tab: utils.js carryTyped) its reads are refused too, so the page itself is: loaded anew it is the hub's own, or, over https, proves its name (src/own-names.js provenBy) and goes on
      this._nameShown = true; document.body.replaceChildren(...said.body.childNodes); document.body.style.cssText = said.body.style.cssText + ';background:var(--bg-root);color:var(--text-primary);height:auto;overflow:auto';
    } catch { this._nameAsked = false; }   // no answer: asked again with the next try
  }
  /** row B-e978 (主开发 r19560): a page that keeps words nobody saved while the hub refuses its name says so, once, with the way on (app.js), until a socket of it opens again */
  _cutOff(on) { if (!!this._cutOffSaid === on) return; this._cutOffSaid = on; this.onCutOff?.(on); }
  /** row B-e351 (主开发 r10190 (a), r10237 (2)): the LENGTHS of the frames this page sent since it last heard the hub — never their text */
  /** 主开发 r11400 (a): THE SENDS THIS SOCKET HELD while it was closed (pending) go out at the reopen, over the NEW connection — the
   *  hub answers them there (a landing or a refusal), so a resume never judges them by silence. Kept until the next reopen */
  _noteReopen() { this._reopened = new Set(this.pending.map(sentIdOf).filter(Boolean)); }
  reopenedIds() { return this._reopened || new Set(); }
  _noteSent(m) { const u = this._unheard || (this._unheard = []); u.push(m.length); if (u.length > 32) u.shift(); }
  /** the hub closed this socket: for a frame TOO LARGE (1009) — and only then — a request marked to be sent again whose frame is that
   *  large (REFUSED_MIN, a megabyte: far above any request that carries ids and flags) is STOPPED, never sent again; for text it could not
   *  read (1007) nothing is marked. Either way the person is told ONCE, in plain words. NOTHING OF A REFUSED FRAME IS KEPT (no copy of its
   *  text: the lengths above, cleared at every close). The requests marked to be sent again are five (session-lifecycle: a kill, two
   *  attaches; chat-view: a history ask, a view's reload) — ids and flags only, none near the bound: a person's paste is sent once.
   *  Any other close is a drop, reconnected as before. */
  _refusedAt(code) {
    const lens = this._unheard || []; this._unheard = [];
    if (code !== 1009 && code !== 1007) return;
    if (code === 1009) {
      const big = lens.filter((n) => n >= REFUSED_MIN);
      if (big.length) for (const r of [...(this._resends || [])]) { const n = wireText(r.msg).length; if (n >= REFUSED_MIN && big.includes(n)) r.stop(); }
    }
    this.onRefused(code);
  }
  /** said ONCE a refusal, in the person's words (a suite replaces it to count) */
  onRefused(code) {
    import('./utils.js').then(({ showToast }) => import('./i18n.js').then(({ t }) => showToast(code === 1009 ? t('That message was too large to send — the hub closed the connection for it; it was not delivered') : t('That message could not be read by the hub (its text was not valid) — it was not delivered'), { type: 'error', duration: 9000 }))).catch(() => { });
  }
  /** A frame from the hub, delivered to this page's handlers — the socket's own, and (B-46fc part 2) the answers of a layout save the page
   *  handed off by POST /api/layout-sync, heard exactly as the socket's would be. */
  heard(d, how = null) {
    this._heardHow = how; // B-46fc follow: 'route' while a handed-off save's answer is dispatched (a late one settles nothing it does not name)
    try { this._dispatch(d); } finally { this._heardHow = null; }
  }
  /** B-46fc follow: the newest layout-sync frame of a desktop this page handed its socket (sent or queued) — a failed hand-off older than
   *  it is never sent again (never older after newer). */
  lastLayoutOf(desk) { return (this._layoutLast && this._layoutLast.get(desk || '')) || null; }
  _dispatch(d) {
    // Isolate each handler: one throwing handler (a disposed ChatView, a stale
    // closure) must NOT abort delivery to every later handler — layout-sync,
    // settings-updated, editor-open etc. all ride these same lists.
    const call = (h) => { try { h(d); } catch (err) { console.error('[ws] handler error', err); } };
    if (d.sessionId) [...(this.handlers.get(d.sessionId) || [])].forEach(call);
    // Snapshot: one-time handlers self-remove via offGlobal during dispatch;
    // splicing the live array inside forEach skips the next handler.
    [...this.globalHandlers].forEach(call);
  }
  /** B-46fc part 2: this page load's layout writer token — rides every layout-sync frame (the route's save is then judged as this page's own) */
  get layoutWriter() { return this._layoutWriter || (this._layoutWriter = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)); }
  send(d) {
    if (d && d.type === 'layout-sync' && !d.writer) d = { ...d, writer: this.layoutWriter }; // B-46fc part 2: this page load's writer token (a save handed off at the leave is judged as its writer's)
    if (d && d.type === 'state-set' && d.store === 'drafts' && !d.writer) d = { ...d, writer: this.layoutWriter }; // r17202: which page a draft's save is of, over all its sockets (src/sync-store.js writerOf)
    const m = wireText(d);
    if (d && d.type === 'layout-sync') (this._layoutLast || (this._layoutLast = new Map())).set(d.desktopId || '', m); // B-46fc follow: the newest save of each desktop this page made (sent or queued)
    if (d && d.type === 'attach' && d.sessionId) this._attachInFlight.set(d.sessionId, Date.now());
    if (this.ws?.readyState === 1) { this.ws.send(m); this._noteSent(m); } else this.pending.push(m);
  }
  /** How many attaches this socket sent (or queued) that are not answered yet —
   *  an entry older than 15 s no longer counts (a slow rebuild is not a burst). */
  attachesInFlight(now = Date.now()) {
    let n = 0;
    for (const [sid, t] of this._attachInFlight) { if (now - t < 15000) n++; else this._attachInFlight.delete(sid); }
    return n;
  }
  // One-time request/reply: sends `msg`, watches the global stream until
  // matchFn(m) returns truthy (reply consumed), then unhooks itself. Retires
  // the hand-rolled one-time-handler pattern (2026-07-03 review structural
  // recommendation) with its three recurring failure modes:
  // - isAlive() false (window closed before the reply) → self-cleanup, so the
  //   handler can't bind a session into a dead winInfo or leak forever.
  // - timeoutMs/onTimeout: watchdog fires ONCE but the handler stays armed —
  //   a late reply must still bind (matches the old watchdog semantics).
  // - resend: true → re-send the original msg on every ws reconnect while
  //   unanswered. A request written to a socket that died before answering
  //   dead-ended forever (the server restarted between request and reply and
  //   never saw it — blank-shell class); pending-flush in send() only covers
  //   messages queued while ALREADY disconnected. Callers opt in per the
  //   idempotency of their request.
  // Returns a cancel() for callers that need early teardown.
  request(msg, matchFn, { isAlive, timeoutMs, onTimeout, resend = false } = {}) {
    let done = false, timer = null, entry = null;
    const cleanup = () => {
      if (done) return;
      done = true;
      if (entry && this._resends) this._resends.delete(entry);   // row B-e351 (r10237 (2)): a request ended is no longer one to stop
      if (timer) clearTimeout(timer);
      this.offGlobal(handler);
      this.offStateChange(stateH);
    };
    const handler = (m) => {
      if (done) return;
      if (isAlive && !isAlive()) { cleanup(); return; }
      // matchFn errors must not tear down the request — a throwing branch
      // mid-build would otherwise leave the window permanently half-bound.
      let matched = false;
      try { matched = !!matchFn(m); } catch (err) { console.error('[ws] request match error', err); }
      if (matched) cleanup();
    };
    const stateH = (connected) => {
      if (!connected || done || !resend) return;
      if (isAlive && !isAlive()) { cleanup(); return; }
      // Request made while disconnected → the original still sits in the
      // pending queue and onopen's flush (which runs AFTER state notify) will
      // deliver it — a resend here would double-send (double-spawn class).
      if (this.pending.includes(wireText(msg))) return;
      this.send(msg);
    };
    this.onGlobal(handler);
    this.onStateChange(stateH);
    if (resend) { entry = { msg, stop: cleanup }; (this._resends || (this._resends = new Set())).add(entry); }   // row B-e351 (r10237 (2)): the requests a too-large close may stop
    if (timeoutMs) timer = setTimeout(() => { if (!done) onTimeout?.(); }, timeoutMs);
    this.send(msg);
    return cleanup;
  }
  on(sid, h) { if (!this.handlers.has(sid)) this.handlers.set(sid, []); this.handlers.get(sid).push(h); }
  off(sid) { this.handlers.delete(sid); }
  // Returns ITS OWN unsubscribe. `off?.()` on the result of a subscribe call
  // is the idiom every teardown in this tree reaches for, and while this
  // returned `undefined` that idiom was a silent no-op: a CLOSED window kept
  // its handler, kept fetching and kept POSTing, holding its whole detached
  // DOM subtree alive. `offGlobal(h)` stays, and is what this calls.
  onGlobal(h) { this.globalHandlers.push(h); return () => this.offGlobal(h); }
  offGlobal(h) { const i = this.globalHandlers.indexOf(h); if (i >= 0) this.globalHandlers.splice(i, 1); }
  onStateChange(h) { this._stateListeners.push(h); }
  offStateChange(h) { const i = this._stateListeners.indexOf(h); if (i >= 0) this._stateListeners.splice(i, 1); }
  // OVER A COPY (lane phone-resume-keeps-layout r5 N1 — a law of this client): a listener may remove itself or a neighbour while the
  // state is told (a request's watch released at the reconnect) — splicing the live array inside the loop skipped the listener after
  // it (a ChatView stayed «Disconnected», a resend attach was never re-sent). One removed before its turn is not told.
  _notifyState(connected) { const live = this._stateListeners; for (const h of [...live]) if (live.includes(h)) h(connected); }
}

export { WsManager, ATTACH_CAPS, wireText, isScopedRefusal, isConversationGone, whenRead };
