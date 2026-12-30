import { t } from './i18n.js';
import { fetchJson, showContextMenu, showToast } from './utils.js';
import { moreButton } from './desktop-app-window.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { createVncView, streamUrl } from './vnc-view.js';

/** The Desktop an earlier version started (`older`, src/vnc.js status): the same quiet line an app of that time has in its ⋯, with what ends it. */
export const olderDesktopText = () => t('Started before VibeSpace was updated. The update reaches this Desktop when the computer it runs on is restarted, or when its VNC server is ended; what is open in it closes then.');

/**
 * In-container desktop window — renders the localhost-bound VNC server
 * through the cookie-authenticated /api/vnc WebSocket bridge (since 2026-09-13
 * the singleton id on the ONE desktop bridge, src/server/desktop-stream.js).
 * Single login: no VNC password, no separate port, no subdomain (see
 * src/vnc.js).
 *
 * The picture itself — noVNC loading, DPI counter-zoom (inc-mtdrm922),
 * resize/scale policy, clipboard, status chip — is the SHARED component
 * src/lib/vnc-view.js, used by every `desktop-app` window too; this file only
 * decides WHAT to show (the singleton) and gates the connect on POST
 * /api/vnc/start. Behaviour is the pre-extraction window's (scripts/
 * test-vnc-view.mjs pins it against the retired file) with ONE deliberate
 * change since 2.369.118: the singleton walks the same bounded reconnect
 * ladder as the app windows (userW's report: the Desktop sat on
 * "Disconnected" after a silent drop until somebody clicked — every retry
 * re-runs the start gate, so a VNC server that died is respawned; the
 * Reconnect button remains for the ladder's end).
 *
 * Singleton per client (one framebuffer, N windows would fight over input).
 */
export function openDesktop(app, { syncId } = {}) {
  for (const [id, win] of app.wm.windows) {
    if (win._isDesktop) { app.wm.revealWindow(id, { replay: !!syncId }); return win; }
  }
  app._hideWelcome();
  const winInfo = app.wm.createWindow({
    title: t('Desktop'), type: 'desktop', syncId,
    openSpec: { action: 'openDesktop' },
  });
  winInfo._isDesktop = true;

  const view = createVncView(winInfo.content, {
    url: streamUrl('/api/vnc'),
    autoReconnect: true,
    // lane desktop-keepalive K3: the bridge's own record of the last close, worded in the status chip
    lastClose: async () => { const r = await fetchJson('/api/vnc/last-close'); return r && !r.error ? r.close : null; },
    // start (or adopt) the server first; a failure's own text wins over the generic label
    before: async () => {
      let st = null;
      try { st = await fetchJson('/api/vnc/start', { method: 'POST' }); } catch {}
      if (!st || st.error || !st.running) return { ok: false, error: st?.error || null };
      sayOlder(st.older === true);
      // B-323e follow (r2030 (3c)): the server started but its desktop session's lookups got no reply — said, never a silent bare screen
      if (st.session === 'no-reply') showToast(t('The desktop is up without its session: looking up {names} got no answer in time. Close the Desktop and open it again to retry.', { names: (st.sessionNoReply || []).join(', ') }), { type: 'warn' });
      else if (st.session === 'partial') showToast(t('The desktop started, but looking up {names} got no answer in time: it runs without them.', { names: (st.sessionNoReply || []).join(', ') }), { type: 'warn' });   // r2262: the bus helper alone
      return { ok: true };
    },
  });

  let more = null;
  const sayOlder = (older) => {
    if (older === !!more) return;
    if (!older) { more.remove(); more = null; return; }
    more = moreButton();
    more.onclick = (e) => { e.stopPropagation(); const r = more.getBoundingClientRect(); showContextMenu(r.left, r.bottom + 2, [{ caption: olderDesktopText(), style: 'min-width:18em;max-width:22em;white-space:normal' }]); };
    view.addControl(more);
  };
  winInfo.onClose = () => view.dispose();
  view.connect();
  return winInfo;
}

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) ── singleton per client (see above)
registerWindowType({
  type: 'desktop', label: 'Desktop', singleton: true,
  icon: svgIcon16('<rect x="1.5" y="2.5" width="13" height="9" rx="1"/><path d="M8 11.5V14M5 14h6"/>'),
  action: 'openDesktop', replay: (app, spec, { syncId } = {}) => app.openDesktop({ syncId }),
});
