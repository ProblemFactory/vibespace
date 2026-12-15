import { t } from './i18n.js';
import { escHtml, getInstanceUrl } from './utils.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { LAYOUT_ROWS } from './window-layout-rows.js';   // B-cfe6: the web view's layout rows
import { enterSubmits } from './chat-enter-keys.js';

/**
 * Open an embedded browser window with URL bar, proxy toggle, and error overlay.
 * Returns the winInfo object.
 */
/** B-9d93 U2: the opaque frame's allowances — its scripts, forms, pop-ups (opaque too), dialogs and (r11905 F3: never refused in
 *  silence) downloads, which touch neither the origin nor navigation; the frame's own origin is never granted */
export const OPAQUE_SANDBOX = 'allow-scripts allow-forms allow-popups allow-modals allow-downloads';
/** B-9d93 (主开发 r12059 M-a): A HUB-OWN /proxy/ ADDRESS — on this page's own origin, or on the instance's mapped address (utils
 *  getInstanceUrl; where none is mapped, the page's origin alone is read) — → its TARGET (the address after /proxy/), else null. The Web
 *  view's one navigate door reads it first: whatever handed the view such an address (a caller, a layout saved before the update,
 *  an address typed into the bar) holds the target in proxy mode, so the bar shows the target and the view's «Open in new tab» and
 *  its «blocked» link never open the hub's own /proxy/ at the top level (r11956 M1's law: no control of the hub's own hands a person
 *  a top-level /proxy/ address). PURE over its two origins */
export function hubProxyTarget(u, { origin = '', instance = '' } = {}) {
  // r12071 K1: only an address ABSOLUTE BY ITSELF (a scheme) or one beginning with ONE slash is judged — a scheme-less typed word
  // («proxy/admin»: a machine named proxy) is never resolved against the page: it opens what was typed
  const s = String(u || '');
  if (!/^[a-z][a-z\d+.-]*:/i.test(s) && !/^\/(?![\/\\])/.test(s)) return null;
  let x; try { x = new URL(s, origin || undefined); } catch { return null; }
  const own = new Set(); if (origin) own.add(origin); try { if (instance) own.add(new URL(instance).origin); } catch { }
  if (!own.has(x.origin) || !x.pathname.toLowerCase().startsWith('/proxy/')) return null;   // r12073 (5): the proxy word in either case (the route answers both)
  const target = x.pathname.slice('/proxy/'.length) + x.search + x.hash;
  return target || null;   // any target: no hub-own /proxy/ address stays in the bar (a non-http one only a typed address makes)
}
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
  // B-9d93 U2: a blob: or data: page never opens as a tab of its own (there it would run as the hub's own page): no ↗ for it
  openExtBtn.onclick = () => { if (urlInput.value && !/^(blob|data):/.test(urlInput.value)) window.open(urlInput.value, '_blank'); };
  urlBar.append(urlInput, goBtn, proxyBtn, openExtBtn);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('referrerpolicy', 'no-referrer');   // r12146 (2): no load this page starts in the frame sends the page's own address, on either road (as the mail frame and the design canvas)
  iframe.style.cssText = 'flex:1;border:none;width:100%;background:#fff';
  // No sandbox for an address (maximum compatibility — same-origin pages, noVNC, local services, work fully); a page made here from
  // text (blob:/data:) gets the opaque sandbox in navigate()
  // External sites may still block via X-Frame-Options (browser security, can't bypass)

  const errorMsg = document.createElement('div');
  errorMsg.style.cssText = 'display:none;flex:1;padding:20px;text-align:center;color:var(--text-dim);font-size:12px';

  // B-9d93 half one, P1 (主开发 r11771): A PUBLIC SITE IN PROXY MODE OPENS SEALED. The Web view asks the hub for its pass with a
  // same-origin POST from this, the hub's own page (a replay, a restore and a view an agent opened mint the same way — no press);
  // an own machine's address stays on the cookie road (/proxy/). The frame of a sealed page carries the seal's sandbox, and the
  // pass is KEPT by this view every keepEveryMs while it is open (never by use): it ends within a minute of the view's close.
  let pass = null, keepTimer = 0, navSeq = 0;
  const stopKeep = () => { clearInterval(keepTimer); keepTimer = 0; pass = null; };
  winInfo._listenerCtl?.signal?.addEventListener('abort', stopKeep, { once: true });
  // r12346 S1: the hub's refusal carries a reason CODE: the page says that code's sentence in its own language (the general one where
  // it knows no code), and one clause where the hub's own road uses its environment's proxy (S6)
  const MINT_WORDS = { late: () => t('This address could not be opened through the proxy: its name did not answer in time.'), scheme: () => t('Only an http or https address opens through the proxy.'), 'not-address': () => t('This is not an address the proxy can open.'), 'no-address': () => t('This address could not be opened through the proxy: the address this page reaches VibeSpace from is not known.') };
  const postJson = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => null);
  const keepAlive = (ms) => {
    clearInterval(keepTimer);
    keepTimer = setInterval(async () => {
      if (!pass) return;
      const r = await postJson('/api/proxy/pass/keep', { passes: [pass] });
      // gone (the hub restarted): minted again by itself (C3), the page opened again
      if (r && Array.isArray(r.alive) && !r.alive.includes(pass)) { pass = null; if (proxyMode && /^https?:/.test(urlInput.value)) openProxied(urlInput.value); }
    }, ms);
  };
  const openProxied = async (u) => {
    const seq = ++navSeq;
    const r = await postJson('/api/proxy/pass', { url: u, view: winInfo.id });
    if (seq !== navSeq) return;   // a newer navigation won
    if (r && r.own) { stopKeep(); iframe.removeAttribute('sandbox'); iframe.src = `/proxy/${u}`; return; }
    if (r && r.address && r.pass) { iframe.setAttribute('sandbox', String(r.sandbox || '')); iframe.src = r.address; if (r.pass !== pass) { pass = r.pass; keepAlive(r.keepEveryMs || 20000); } return; }
    stopKeep();   // refused or no answer: words in the view — never the cookie road for an address the hub did not judge
    errorMsg.textContent = (r && typeof r.code === 'string' && Object.prototype.hasOwnProperty.call(MINT_WORDS, r.code) ? MINT_WORDS[r.code]() : t('This address could not be opened through the proxy.')) + (r && r.envProxy === true ? ` ${t('VibeSpace reaches the web through a proxy of its environment; sealed pages do not use it.')}` : '');   // r12270 / r12346 S1: the hub's reason, in the page's language
    errorMsg.style.display = ''; iframe.style.display = 'none';
  };

  const navigate = (u) => {
    if (!u) return;
    // r12059 M-a: a HUB-OWN /proxy/ address is read as its TARGET in proxy mode (one place: every caller, every old layout, a typed one).
    // r12073: read AS IT WILL BE LOADED — the scheme prefix below added first, a raw form only where it begins with ONE slash — and
    // unwrapped until nothing changes (a target that is again a hub-own /proxy/ address), at most four times
    const asLoaded = (x) => (/^\/(?![\/\\])/.test(x) || /^(https?|blob|data|about):/.test(x) ? x : 'http://' + x);
    let own = null;
    for (let k = 0, x = u; k < 4; k++) { const t = hubProxyTarget(asLoaded(x), { origin: location.origin, instance: getInstanceUrl() }); if (!t) break; own = x = t; }
    if (own) { u = own; if (!proxyMode) { proxyMode = true; paintProxy(); if (winInfo._openSpec) winInfo._openSpec.proxy = true; } }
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
    // B-9d93 U2 (主开发 r11743): A PAGE MADE HERE FROM TEXT AN AGENT WROTE (the chat's HTML Preview, a report: a blob: or a data: URL)
    // opens on an OPAQUE origin — a blob: carries the origin of the page that made it, the hub's — never the hub's own page: its scripts
    // run, its own storage does not live (the code editor's preview has lived so); any other address as before
    openExtBtn.style.display = /^(blob|data):/.test(u) ? 'none' : '';
    // B-9d93 P1 (主开发 r11771): in proxy mode an http(s) address is MINTED (a public one opens sealed); any other address as before
    if (proxyMode && /^https?:/.test(u)) openProxied(u); else { ++navSeq; stopKeep(); if (/^(blob|data):/.test(u)) iframe.setAttribute('sandbox', OPAQUE_SANDBOX); else iframe.removeAttribute('sandbox'); iframe.src = u; }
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
    // B-9d93 U2: a page this window sandboxed itself (a blob:/data: page: an opaque origin BY DESIGN, never readable from here) is
    // not «blocked» — it shows; no «Open in new tab» is offered for it
    if (iframe.hasAttribute('sandbox')) return;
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
