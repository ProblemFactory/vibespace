import { t } from './i18n.js';
import { escHtml } from './utils.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { LAYOUT_ROWS } from './window-layout-rows.js';   // B-cfe6: the web view's layout rows
import { enterSubmits } from './chat-enter-keys.js';

/**
 * Open an embedded browser window with URL bar, proxy toggle, and error overlay.
 * Returns the winInfo object.
 */
export function openBrowser(app, url, { syncId, proxy = false, title = '' } = {}) { // `title`: a page with no host (a blob: report) is named by its opener (lane ui-plain-words)
  app._hideWelcome();
  const startUrl = url || '';
  const openSpec = { action: 'openBrowser', url: startUrl, proxy: !!proxy };
  let startTitle = t('Web view');
  try { if (startUrl) startTitle = new URL(startUrl).hostname || title || startTitle; } catch {} // scheme-less replayed URLs must not abort window creation; a host-less page keeps a name
  const winInfo = app.wm.createWindow({ title: startTitle, type: 'browser', syncId, openSpec });
  const container = document.createElement('div');
  container.style.cssText = 'display:flex;flex-direction:column;height:100%';

  // URL bar
  const urlBar = document.createElement('div');
  urlBar.style.cssText = 'display:flex;gap:4px;padding:4px 6px;border-bottom:1px solid var(--border);background:var(--bg-titlebar);flex-shrink:0';
  const urlInput = document.createElement('input');
  urlInput.className = 'file-path-input';
  urlInput.value = startUrl;
  urlInput.placeholder = 'Enter URL...';
  const goBtn = document.createElement('button');
  goBtn.className = 'file-tool-btn'; goBtn.textContent = '\u2192'; goBtn.title = 'Go';
  goBtn.style.width = '28px';
  let proxyMode = !!proxy; // replayed from openSpec.proxy (multi-client + refresh)
  const proxyBtn = document.createElement('button');
  proxyBtn.className = 'file-tool-btn'; proxyBtn.title = 'Proxy mode (bypass X-Frame-Options)';
  proxyBtn.style.cssText = 'width:auto;padding:0 6px;font-size:10px';
  const paintProxy = () => {
    proxyBtn.textContent = proxyMode ? 'Proxy: On' : 'Proxy: Off';
    proxyBtn.style.color = proxyMode ? 'var(--accent)' : '';
  };
  paintProxy();
  proxyBtn.onclick = () => {
    proxyMode = !proxyMode;
    paintProxy();
    if (winInfo._openSpec) winInfo._openSpec.proxy = proxyMode;
    app.layoutManager?.scheduleAutoSave(); // persist + sync the toggle (gated on _userDirty)
    // Re-navigate with new mode
    if (urlInput.value) navigate(urlInput.value);
  };
  const openExtBtn = document.createElement('button');
  openExtBtn.className = 'file-tool-btn'; openExtBtn.textContent = '\u2197'; openExtBtn.title = 'Open in new tab';
  openExtBtn.style.width = '28px';
  openExtBtn.onclick = () => { if (urlInput.value) window.open(urlInput.value, '_blank'); };
  urlBar.append(urlInput, goBtn, proxyBtn, openExtBtn);

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'flex:1;border:none;width:100%;background:#fff';
  // No sandbox for maximum compatibility — same-origin pages (noVNC, local services) work fully
  // External sites may still block via X-Frame-Options (browser security, can't bypass)

  const errorMsg = document.createElement('div');
  errorMsg.style.cssText = 'display:none;flex:1;padding:20px;text-align:center;color:var(--text-dim);font-size:12px';

  const navigate = (u) => {
    if (!u) return;
    // blob:/data:/about: are complete URLs (chat html Preview, diagnostics
    // report) — prefixing them with http:// produced a blank iframe.
    if (!u.match(/^(https?|blob|data|about):/)) u = 'http://' + u;
    // Normalize a bare origin to a trailing slash. Proxy mode (node-unblocker)
    // leaves in-page links RELATIVE and relies on the document base, so the
    // iframe's base path MUST end in `/` — otherwise a relative link resolves
    // UP A LEVEL and escapes the proxy origin (real report: clicking a
    // directory-listing link → /proxy/http:/… 500 → the X-Frame-Options
    // overlay). new URL() adds the `/` for a pathless origin, no-ops otherwise.
    if (/^https?:/.test(u)) { try { u = new URL(u).toString(); } catch {} }
    urlInput.value = u;
    errorMsg.style.display = 'none';
    iframe.style.display = '';
    iframe.src = proxyMode ? `/proxy/${u}` : u;
    try { app.wm.setTitle(winInfo.id, new URL(u).hostname || title || t('Web view')); } catch {}
    winInfo._browserUrl = u;
    if (winInfo._openSpec) winInfo._openSpec.url = u; // keep multi-client replay in sync with navigation
    // Persist + broadcast the new URL. scheduleAutoSave is a no-op during
    // restore (_restoring) and until the user touches something (_userDirty),
    // so replaying/programmatic navigation can't echo — only real navigation
    // (Enter/link click already set _userDirty) actually sends.
    app.layoutManager?.scheduleAutoSave();
  };

  // Detect load failures (X-Frame-Options, CSP, etc.)
  iframe.addEventListener('load', () => {
    // THE ESC PROTOCOL THROUGH THE PAGE (lane desktop-small P3-1 — with this page holding the keyboard, Escape went to the page
    // and a menu of ours stayed open over it): a same-origin page's Escape closes every [data-popover] float, as the app's own
    // keydown does; the listener goes with the window (its controller) or the next navigation (a new window object)
    try { iframe.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) document.querySelectorAll('[data-popover]').forEach((p) => p.remove()); }, { signal: winInfo._listenerCtl?.signal }); } catch { /* a cross-origin page: nothing of it is ours (it is hidden below) */ }
    try { iframe.contentWindow.document; } catch {
      // Cross-origin blocked — show error
      errorMsg.innerHTML = `<p>This site blocked iframe embedding (X-Frame-Options).</p><p style="margin-top:8px"><a href="${escHtml(urlInput.value)}" target="_blank" style="color:var(--accent)">Open in new tab \u2197</a></p><p style="margin-top:12px;font-size:11px;opacity:0.6">Tip: Same-origin pages (noVNC, local services) work fine in this browser.</p>`;
      errorMsg.style.display = '';
      iframe.style.display = 'none';
    }
  });

  urlInput.addEventListener('keydown', (e) => { if (enterSubmits(e)) navigate(urlInput.value); });
  goBtn.onclick = () => navigate(urlInput.value);

  container.append(urlBar, iframe, errorMsg);
  winInfo.content.appendChild(container);
  winInfo.onClose = () => app._checkWelcome();

  if (startUrl) navigate(startUrl);
  return winInfo;
}

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) ──
registerWindowType({
  type: 'browser', label: 'Web view',
  icon: svgIcon16('<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c-2 2-2 10 0 12M8 2c2 2 2 10 0 12"/>'),
  action: 'openBrowser', replay: (app, spec, { syncId } = {}) => app.openBrowser(spec.url, { syncId, proxy: spec.proxy }),
  ...LAYOUT_ROWS.browser,   // B-cfe6: its layout rows (src/lib/window-layout-rows.js)
});
