// Incident capture ("panic button", 2.238.0 — the boss's timezone-gap fix):
// users hit problems while the admin sleeps, and by the time anyone looks the
// scene is gone. This module keeps ALWAYS-ON, bounded, in-memory ring buffers
// of the last ~minutes of client activity; the gear-menu "Report a problem"
// entry flushes them plus a full client-state snapshot to the server, which
// adds ITS OWN state and writes a bundle under data/incidents/<id>/. The user
// only has to relay the short incident id — the scene travels with it.
//
// PRIVACY RULES (do not regress): no typed TEXT is ever recorded (keydown
// entries keep only special-key names, an "S-·" for a shifted character and a
// "typing" marker; keyup entries only a modifier's name), ws entries keep
// type/sessionId/size only (never payload bodies), chat content is never
// captured (transcripts already live on disk — the bundle's timestamps point
// at them). The user-supplied note is the only free text. The tab's navigation
// diary (./nav-log.js, lane phone-back-reload) rides every capture as
// snapshot.navLog: entry shapes, back verdicts, versions — never a URL.
import { t } from './i18n.js';
const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs)
/** 主开发 r11580 (row B-86f1) — WHAT THE CAPTURE TELLS A PERSON ABOUT WHAT IT KEEPS IS TRUE, at the press, after it, for a capture nobody
 *  pressed: the freeze (src/incident.js captureLocal) copies the last part of conversations' records and terminals' screens and their
 *  state, and LISTS the programs running for them (r11611: a list, not the programs), on this machine — only fingerprints from other
 *  machines — into this VibeSpace's own data
 *  folder (the newest thirty). THE ONE PLACE of those words: test-incident-recorder ⑧ ties them to what the freeze copies. Each is
 *  within I18N_KEY_MAX, the For-you store bound (src/user-todos.js; test-one-card-vault L1), so the fold is two lines: fold, foldRest. */
export const CAPTURE_WORDS = Object.freeze({
  face: i18nKey('It keeps a copy of the last part of your conversations and terminals on this machine, and a list of the programs running for them; from other machines it keeps only a fingerprint of each conversation. The copy stays on this VibeSpace (the newest thirty are kept), whoever looks after this VibeSpace can read it, and the capture sends it nowhere.'),
  fold: i18nKey('This freezes the whole scene. On this machine: the last part of up to twelve conversations\' records (what was said in them, up to 512 KB each) and of up to twenty terminals\' screens (what they showed, typing included, 64 KB each); the programs running for them, with their command lines; the conversations\' state files, lock files and the server\'s recent log lines.'),
  foldRest: i18nKey('From the other machines your conversations use: only the size, time and fingerprint of each conversation\'s record, a short list of programs and the start of lock files — no content. Also the last few minutes of this page\'s activity (clicks, window events, errors — that list holds no text you typed). Capture this BEFORE you try to fix things yourself — afterwards the evidence is gone.'),
  after: i18nKey('The scene is kept: the last part of your conversations and terminals on this machine and their state, and a list of the programs running for them (from other machines only fingerprints). It stays on this VibeSpace and is sent nowhere. You can now troubleshoot freely: resuming, killing or restarting anything will NOT destroy it. A follow-up snapshot of the next 2 minutes attaches automatically.'),
  auto: i18nKey('It kept the last part of your conversations and terminals on this machine, and a list of the programs running for them; the copy stays on this VibeSpace.'),
});
import { techFoldHtml } from './plain-words.js'; // lane ui-plain-words (gear-and-system-16): the face first, what it captures folded
import { onRendererFreeze, recentLongStops, stopWords } from './telemetry-client.js';
import { BUILD_VERSION } from './build-version.js';
import { actionKeyWords, actionKeyUpWords, imeMarker } from './chat-enter-keys.js';
import { showToast, fetchJson, copyText, createModalShell, escHtml, uiScale } from './utils.js';
import { stackHead } from './incident-stack.js'; // lane vault-chip-zone-errors: an uncaught / unhandled entry keeps its first frames (PURE)
import { navLogRead } from './nav-log.js'; // lane phone-back-reload: the tab's diary — survives the loads in this tab, so a back that cost one is in it
import { createWheelRecorder, wheelScroller, pushCapped, WHEEL_RING_CAP, FINE_SCROLL_CAP } from './scroll-forensics.js'; // lane run-open-jump (B-a7a9): the wheel ring + the chat views' fine scroll trace (PURE)

const CAP = { action: 500, ws: 700, console: 250, op: 300 };

function push(ring, cap, entry) {
  ring.push(entry);
  if (ring.length > cap) ring.splice(0, ring.length - cap);
}

// Compact element descriptor: enough to know WHAT was clicked, small enough
// to keep 500 of them. id > data-popover/class chain > tag.
function describeEl(el) {
  try {
    const parts = [];
    let n = el;
    for (let i = 0; n && n.nodeType === 1 && i < 4; i++, n = n.parentElement) {
      let d = n.tagName.toLowerCase();
      if (n.id) { parts.push(d + '#' + n.id); break; }
      const cls = String(n.className || '').split(/\s+/).filter(Boolean).slice(0, 2).join('.');
      if (cls) d += '.' + cls;
      parts.push(d);
    }
    return parts.join('<');
  } catch { return '?'; }
}

export function installIncidentRecorder(app) {
  const rings = { action: [], ws: [], console: [], op: [], wheel: [] }; // wheel: its OWN ring (B-a7a9 r2) — wheeling never pushes a click or a key out of `action`
  const t0 = Date.now();

  // ── action ring: clicks + coarse keys + window lifecycle ──
  document.addEventListener('pointerdown', (e) => {
    // pointerType (B-a7a9): mouse / pen / touch — a touch press and a mouse press were the same record
    push(rings.action, CAP.action, { t: Date.now(), k: 'ptr', el: describeEl(e.target), x: Math.round(e.clientX), y: Math.round(e.clientY), pointerType: e.pointerType || '' });
  }, { capture: true, passive: true });
  // WHEEL (lane run-open-jump, B-a7a9 — inc-mvzai8oc-j70t: a 767 px move 0–1 ms after an input stamp that no ring could
  // name): one record per 100 ms burst of one deltaMode — deltaY summed, deltaMode (0 px · 1 lines · 2 pages), ctrl, the
  // event count and the scrollTop of the scroller it moves when the burst began and closed (src/lib/scroll-forensics.js,
  // PURE) — into rings.wheel (WHEEL_RING_CAP bursts; a drop is counted on the first record left, `droppedBefore`)
  // the scrollers' last positions, one write per scroll event (the wheel record's stBefore)
  const lastSt = new WeakMap();
  document.addEventListener('scroll', (e) => { const n = e.target === document ? document.scrollingElement : e.target; if (n) lastSt.set(n, n.scrollTop); }, { capture: true, passive: true });
  document.addEventListener('wheel', createWheelRecorder({
    now: Date.now, later: (fn, ms) => setTimeout(fn, ms), describe: describeEl, lastSt,
    scrollerOf: (el) => wheelScroller(el, (n) => getComputedStyle(n), document.scrollingElement),
    push: (rec) => pushCapped(rings.wheel, WHEEL_RING_CAP, rec),
  }), { capture: true, passive: true });
  let lastTypeAt = 0;
  document.addEventListener('keydown', (e) => {
    const w = actionKeyWords(e); // C-/M-/A-/S- + key, S-· for a shifted character, c:1 when the input method owned it (chat-enter-keys.js, PURE)
    if (w) {
      push(rings.action, CAP.action, { t: Date.now(), k: 'key', ...w, el: describeEl(e.target) });
    } else if (Date.now() - lastTypeAt > 3000) {
      lastTypeAt = Date.now(); // one "typing" marker per burst — never the text
      push(rings.action, CAP.action, { t: Date.now(), k: 'typing', el: describeEl(e.target) });
    }
  }, { capture: true, passive: true });
  // a modifier let go (Shift / Control / Alt / Meta): beside S-· it tells a Shift chord from a tap from a shifted character
  document.addEventListener('keyup', (e) => {
    const w = actionKeyUpWords(e); // { key, up: 1 } for a modifier only (chat-enter-keys.js, PURE)
    if (w) push(rings.action, CAP.action, { t: Date.now(), k: 'key', ...w, el: describeEl(e.target) });
  }, { capture: true, passive: true });
  // input-method markers on a textarea (the composer): when a composition starts and ends — never its text
  for (const type of ['compositionstart', 'compositionend']) {
    document.addEventListener(type, (e) => {
      const m = imeMarker(type, e.target, e.data); // how: commit | cancel — the length only
      if (m) push(rings.action, CAP.action, { t: Date.now(), ...m, el: describeEl(e.target) });
    }, { capture: true, passive: true });
  }

  // ── ws ring: message TYPES both directions (no payloads) ──
  try {
    const ws = app.ws;
    const origSend = ws.send.bind(ws);
    ws.send = (msg) => {
      try { push(rings.ws, CAP.ws, { t: Date.now(), d: '>', ty: msg?.type, sid: msg?.sessionId }); } catch {}
      return origSend(msg);
    };
    ws.onGlobal((msg) => {
      try {
        const e = { t: Date.now(), d: '<', ty: msg?.type, sid: msg?.sessionId };
        // tiny type-specific extracts that are pure diagnostics, never content
        if (msg?.type === 'error') { e.code = msg.code; e.msg = String(msg.message || msg.error || '').slice(0, 120); }
        if (msg?.type === 'exited') { e.reason = msg.reason; }
        if (msg?.type === 'server-notice') { e.key = msg.key; }
        push(rings.ws, CAP.ws, e);
      } catch {}
    });
    ws.onStateChange?.((state) => push(rings.ws, CAP.ws, { t: Date.now(), d: '=', ty: 'ws-' + state }));
  } catch {}

  // ── semantic op breadcrumbs (2.296.0, the pool-collapse lesson) ──
  // Clicks and ws types could not answer "what MOVED these windows?": the
  // incident that flattened a whole layout left no trace of the desktop
  // reassignments at all, so the sequence had to be reconstructed by reading
  // code. Any module can now drop a typed breadcrumb for an operation that
  // RELOCATES OR REPLACES a window/session — the class where "what did the
  // app just do to my layout" is the whole question. Names + ids only, never
  // content (the privacy rule above is unchanged).
  const opRing = rings.op = [];
  window.__vsOp = (name, data) => {
    try { push(opRing, CAP.op, { t: Date.now(), op: String(name).slice(0, 40), ...(data || {}) }); } catch {}
  };

  // ── console ring: errors/warnings that scrolled away long ago ──
  for (const level of ['error', 'warn']) {
    const orig = console[level].bind(console);
    console[level] = (...args) => {
      try {
        push(rings.console, CAP.console, { t: Date.now(), l: level, m: args.map((a) => (a instanceof Error ? a.stack || a.message : String(a))).join(' ').slice(0, 400) });
      } catch {}
      orig(...args);
    };
  }
  // lane vault-chip-zone-errors: the error's first frames ride the entry (≤ 400 chars, the bundle's line:column kept, the
  // origin cut) — `node scripts/symbolicate.mjs data/incidents/<id>/bundle.json` names the src/ line offline
  const stackOf = (err) => { const s = stackHead(err, location.origin); return s ? { stack: s } : {}; };
  window.addEventListener('error', (e) => {
    push(rings.console, CAP.console, { t: Date.now(), l: 'uncaught', m: String(e.message || '').slice(0, 400), src: `${e.filename || ''}:${e.lineno || 0}`, ...stackOf(e.error) });
  });
  window.addEventListener('unhandledrejection', (e) => {
    push(rings.console, CAP.console, { t: Date.now(), l: 'unhandled', m: String(e.reason?.message || e.reason || '').slice(0, 400), ...stackOf(e.reason) });
  });

  // ── full client-state snapshot at capture time ──
  const snapshot = () => {
    const out = { t: Date.now(), sinceLoadMs: Date.now() - t0, ua: navigator.userAgent, viewport: `${innerWidth}x${innerHeight}`, lang: document.documentElement.lang || '', gpu: window.__vsGpu || null };
    // 2.369.118 (userW's terminal-selection report had no way to tell whether a UI
    // scale was on): the per-device DPI zoom + the browser's own pixel ratio.
    try { out.uiScale = uiScale(); out.dpr = window.devicePixelRatio; out.bodyZoom = document.body.style.zoom || ''; } catch { }
    try { out.compStalls = window.__vsCompStalls ? window.__vsCompStalls() : null; } catch { }
    try { out.heapMB = Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576); } catch {}
    // FREEZE INVENTORY (2.369.137): what the page holds that the GPU has to
    // carry — the owner's Windows freezes are GPU/OS side, so the question is
    // "how much surface, how many contexts, which screen" at the moment.
    try {
      const canvases = [...document.querySelectorAll('canvas')];
      out.inventory = {
        canvases: canvases.length, canvasMpx: Math.round(canvases.reduce((n, c) => n + (c.width * c.height), 0) / 1e5) / 10,
        webgl: typeof window.__vsWebglCount === 'function' ? window.__vsWebglCount() : null,
        domNodes: document.getElementsByTagName('*').length,
        terminals: [...app.sessions.values()].filter((v) => v && v.terminal).length,
        chatViews: [...app.sessions.values()].filter((v) => v && v._elements).length,
        renderedMsgs: [...app.sessions.values()].reduce((n, v) => n + (v && v._elements ? v._elements.size : 0), 0),
        windows: app.wm.windows.size, desktops: app.desktopManager?.desktops?.length ?? null,
        screen: { w: screen.width, h: screen.height, availW: screen.availWidth, availH: screen.availHeight, x: window.screenX, y: window.screenY, dpr: window.devicePixelRatio, extended: !!screen.isExtended },
        memory: performance.memory ? { usedMB: Math.round(performance.memory.usedJSHeapSize / 1048576), totalMB: Math.round(performance.memory.totalJSHeapSize / 1048576), limitMB: Math.round(performance.memory.jsHeapSizeLimit / 1048576) } : null,
        deviceMemoryGB: navigator.deviceMemory ?? null, hardwareConcurrency: navigator.hardwareConcurrency ?? null,
        visibility: document.visibilityState,
      };
    } catch (e) { out.inventory = 'failed: ' + e.message; }
    try { out.longTasks = window.__vsLongTasks ? window.__vsLongTasks().slice(-20) : null; } catch { }
    try { out.longStops = window.__vsLongStops ? window.__vsLongStops().slice(-20) : null; } catch { }   // row B-7cb3: …and whose code each long stop ran
    try { out.frameGaps = window.__vsFrameGaps ? window.__vsFrameGaps().slice(-60) : null; } catch { }
    try { out.tickLags = window.__vsTickLags ? window.__vsTickLags().slice(-40) : null; } catch { }
    try { out.screenEvents = window.__vsScreenEvents ? window.__vsScreenEvents().slice(-40) : null; } catch { }
    try { out.inputs = window.__vsInputs ? window.__vsInputs().slice(-40) : null; } catch { }   // pointer/key timestamps (no elements) — the paint-gap verdict's present-person evidence
    try { out.fetchTimings = window.__vsFetchTimings ? window.__vsFetchTimings().slice(-20) : null; } catch { }   // lane vault-slow-load: this page's last requests (route, ms) — «加载有点长» answers itself
    try { out.navLog = navLogRead(); } catch { }   // lane phone-back-reload: every boot (its navigation type), back, re-arm, exit and stale-tab step of THIS TAB — the documents before this one included
    try {
      out.windows = [...app.wm.windows.values()].map((w) => ({
        id: w.id, type: w.type, title: w.titleSpan?.textContent?.slice(0, 60),
        desktop: w._desktopId, min: !!w.isMinimized, hiddenByDesktop: !!w._hiddenByDesktop, hiddenByStage: !!w._hiddenByStage, onStage: !!w._onStage,
        // the element's derived marks as they stand (inc-munl8jkl-gaih: a hero with content-visibility:hidden = an undrawn box)
        marks: w.element ? { cv: w.element.style.contentVisibility || '', vis: w.element.style.visibility || '', aria: w.element.getAttribute('aria-hidden') } : null,
        spec: w._openSpec ? { action: w._openSpec.action, backendSessionId: w._openSpec.backendSessionId, hostId: w._openSpec.hostId, cwd: w._openSpec.cwd } : null,
      }));
    } catch (e) { out.windows = 'failed: ' + e.message; }
    try {
      out.sessions = (app.sidebar?._allSessions || []).slice(0, 120).map((s) => ({
        id: s.sessionId, be: s.backend, st: s.status, host: s.host || null, webui: s.webuiId || null, name: (s.name || '').slice(0, 40),
      }));
    } catch (e) { out.sessions = 'failed: ' + e.message; }
    try { out.wsState = app.ws?.connected ? 'connected' : 'disconnected'; } catch {}
    try { out.activeDesktop = app.desktopManager?._activeId; } catch {}
    // Per-chat-window SCROLL TRACER tails (B-21bc, user request: reports must
    // carry them automatically — no dump hotkey the user has to remember).
    // The ring records every scroll-affecting op (coarse scroll moves with
    // pin state + time-since-user-wheel, paging/trim/fold compensations) —
    // positions and op tags only, never message content.
    try {
      const traces = {};
      for (const [winId, v] of app.sessions || []) {
        if (!v?._traceRing?.length && !v?._scrollFine?.length) continue; // either ring (r2: a view with only a fine window was skipped)
        // GEOMETRY AT CAPTURE (inc-mubvu3a4-x8sb g1): the ring says what moved
        // the view; this says what the viewport HELD when the user pressed the
        // button — how many cards intersect it and how many of those the
        // browser had not rendered (content-visibility placeholders = blank
        // strips). One DOM walk per window, at capture only, never in the ring.
        let geom = null;
        try {
          const list = v._messageList;
          if (list) {
            const lr = list.getBoundingClientRect();
            let inView = 0, unrendered = 0, kids = 0;
            for (const c of list.children) {
              kids++;
              if (!c.classList?.contains('chat-msg')) continue;
              const r = c.getBoundingClientRect();
              if (r.bottom <= lr.top || r.top >= lr.bottom || r.height === 0) continue;
              inView++;
              if (typeof c.checkVisibility === 'function' && !c.checkVisibility({ contentVisibilityAuto: true })) unrendered++;
            }
            geom = { st: Math.round(list.scrollTop), sh: list.scrollHeight, ch: list.clientHeight, kids, inView, unrendered,
              ws: v._windowStart, we: v._windowEnd, total: v._total, pin: v._pinned ? 1 : 0, tp: v._teleported ? 1 : 0, cv: !v._container?.classList?.contains('chat-no-content-visibility') };
          }
        } catch {}
        traces[winId] = { sid: v.sessionId || null, geom, tail: (v._traceRing || []).slice(-300) };
        // the FINE scroll trace (B-a7a9): every scroll event for 2 s after a run toggle / the ↓ (ChatView._noteFineScroll)
        if (v._scrollFine?.length) traces[winId].fine = v._scrollFine.slice(-FINE_SCROLL_CAP);
      }
      if (Object.keys(traces).length) out.chatTraces = traces;
    } catch (e) { out.chatTraces = 'failed: ' + e.message; }
    return out;
  };

  // ── desktop switches into the action ring (a named trigger of the freezes) ──
  try {
    const dm = app.desktopManager;
    for (const m of ['switchDesktop', 'switchTo', 'activateDesktop', 'setActiveDesktop', 'goToDesktop']) {
      if (dm && typeof dm[m] === 'function') {
        const orig = dm[m].bind(dm);
        dm[m] = (...a) => { try { push(rings.action, CAP.action, { t: Date.now(), k: 'desktop', to: String(a[0] || '').slice(0, 40), from: String(dm._activeId || '').slice(0, 40) }); } catch { } return orig(...a); };
        break;
      }
    }
  } catch { }

  // ── AUTO CAPTURE on a renderer / compositor freeze (2.369.137) ──
  // The owner cannot click "Report a problem" while the machine is frozen, and
  // afterwards the scene is gone. Every freeze ≥ 5 s captures itself once per
  // 10 minutes: the same bundle as the button, the note names the freeze, and a
  // toast names the incident id so the capture is never silent.
  let lastAuto = 0;
  // toastKey (lane phone-back-reload): the words naming the capture ({id}) — a back that cost a load is no freeze
  app.autoCaptureIncident = async (reason, detail, { toastKey = 'Freeze captured automatically ({id}).' } = {}) => {
    if (Date.now() - lastAuto < 10 * 60e3) return null;
    lastAuto = Date.now();
    const note = `auto: ${reason} — ${detail}`.slice(0, 2000);
    const r = await fetchJson('/api/incident', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, byItself: true,   // row B-0577: a report the page makes by itself — what it reads on a machine is the hub's own look
      body: JSON.stringify({ note, rings, snapshot: snapshot(), version: BUILD_VERSION, auto: true }),
    });
    if (r?.id) showToast(`${t(toastKey, { id: r.id })} ${t(CAPTURE_WORDS.auto)}`);   // r11580 W4: a capture nobody pressed says what it kept and where it stays
    else showToast(t('Freeze capture failed ({err})', { err: r?.error || 'no answer' }), { type: 'error' });
    return r?.id || null;
  };
  /** the longest stop since the freeze began, whose code it ran (row B-7cb3) */
  const longestOf = (f) => { const s = recentLongStops().filter((x) => x.at >= f.at - 1000).sort((a, b) => b.ms - a.ms)[0]; return s ? `; longest ${stopWords(s)}` : ''; };
  try { onRendererFreeze((f) => { if (f && f.s >= 5) app.autoCaptureIncident(f.kind === 'compositor' ? 'compositor stall' : f.kind === 'jank' ? 'jank storm' : 'renderer freeze', `${f.s}s (${f.kind}; ${f.longTasks && f.longTasks.length ? 'long tasks beside it' : 'no long task — GPU/OS side'}${f.frames ? `; ${f.frames.slowFrames} slow frames, worst ${Math.round(f.frames.worstMs)} ms` : ''}${longestOf(f)})`); }); } catch { }

  // ── the capture flow ──
  app.captureIncident = async () => {
    // one subject: one report of the scene at a time
    const shell = createModalShell({ id: 'incident-report-dialog', title: t('Report a problem (capture the scene)'), escapeToClose: true, kind: 'form' });
    if (shell.raised) return;   // raised: the same subject's form, as it was // (Escape from inside: the note typed is asked about, never dropped — lane dialog-yield r2)
    const body = shell.body;
    body.innerHTML = `
      <div class="usage-note" style="margin-bottom:6px">${escHtml(t('Press Capture now before you fix anything — fixing it erases what went wrong.'))} ${escHtml(t(CAPTURE_WORDS.face))}</div>
      ${techFoldHtml([t(CAPTURE_WORDS.fold), t(CAPTURE_WORDS.foldRest)], { summary: t('What it captures') })}
      <textarea class="dialog-input" rows="5" style="width:100%;box-sizing:border-box" placeholder="${escHtml(t('What went wrong? (optional but helpful)'))}"></textarea>`;
    const ta = body.querySelector('textarea');
    const btn = document.createElement('button');
    btn.className = 'btn-create';
    btn.textContent = t('Capture now');
    // createModalShell has NO .footer (2.239.1, the boss's "怎么提交"
    // screenshot: the button silently never rendered — shell.footer was
    // undefined and the appendChild threw). Build the actions row ourselves,
    // the same .dialog-actions convention every other dialog uses.
    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    actions.appendChild(btn);
    body.appendChild(actions);
    btn.onclick = async () => {
      btn.disabled = true;
      const prevLabel = btn.textContent;
      btn.textContent = t('Capturing\u2026');
      const r = await fetchJson('/api/incident', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: ta.value.slice(0, 2000), rings, snapshot: snapshot(), version: BUILD_VERSION }),
      });
      if (!r?.id) {
        btn.disabled = false;
        btn.textContent = prevLabel;
        // Inline, not only a toast (2.240.0: the first field user clicked
        // mid-server-restart, the request died, and the toast went unseen —
        // the dialog just looked frozen)
        let errLine = body.querySelector('.inc-cap-err');
        if (!errLine) { errLine = document.createElement('div'); errLine.className = 'usage-warn inc-cap-err'; body.appendChild(errLine); }
        errLine.textContent = t('Capture failed ({err}) — the server may be busy or restarting. Try again in a moment.', { err: r?.error || 'no answer' });
        return;
      }
      // 2-minute follow-up flush: "it's happening right now" cases get the
      // aftermath appended to the same incident.
      setTimeout(async () => {
        try { await fetchJson(`/api/incident/${encodeURIComponent(r.id)}/append`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rings, snapshot: snapshot() }) }); } catch {}
      }, 120000);
      body.innerHTML = `
        <div style="text-align:center;padding:12px 4px">
          <div class="usage-section-title">${escHtml(t('Scene captured. Send this ID to the admin:'))}</div>
          <div class="mono" style="font-size:20px;font-weight:700;margin:10px 0;user-select:all">${escHtml(r.id)}</div>
          <div class="usage-note">${escHtml(t('Captured. You can fix things now — nothing you do will erase it.'))}</div>
          ${techFoldHtml([t(CAPTURE_WORDS.after)])}
        </div>`;
      btn.textContent = t('Copy ID');
      btn.disabled = false;
      btn.onclick = () => { copyText(r.id); showToast(t('Copied')); };
    };
  };
}
