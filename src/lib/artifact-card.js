// THE DELIVERABLE CARD + THE ARTIFACTS LIST — the DOM half (lane artifacts-model; the rows are src/artifacts.js, the
// server's registry src/server/artifact-registry.js). The server sends the BLOCK (cardBlock: the row's facts, never
// markup); the words are t() over the PURE `cardFacts`; every string lands through textContent (a path is the agent's).
// ONE element per deliverable, PATCHED IN PLACE (the live-card rule: a card re-created per update blinks): a later
// write / edit rewrites its keyed children's text. One click = open the file in its kind's viewer BESIDE the chat
// (`from`: the same door a Cmd+click on a path takes — no Cmd needed).
import { t, resolveLang } from './i18n.js';
import { enterRow } from './resume-pacer.js'; // row B-8c35: the window that a conversation runs in
import { stampAt as when, ago as pageAgo } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads — a row's age too («10 分钟前», «1 小时前»: artifacts-by-intent .403 — the For-you rows' helper it borrowed spelled the hour without the blank)
import { getFileIcon } from './file-types.js';
import { cardFacts, kindWord, intentWord, deliverableWord } from '../artifacts.js';
import { UI_ICONS } from './icons.js';
import { absUrl, showContextMenu, copyText } from './utils.js';
import { replayOpenSpec } from './window-types.js'; // lane artifacts-services-url: "Show in Ports" = the Ports window's own open action
import { listPlan, rowsOfView, rowWords, metaLine, countLine, markOf, viewFrom, queryOf, foldToggle, GROUPS, SORTS } from './artifacts-list-model.js'; // lane artifacts-list-scale: the list's PURE model (the popover and the window share it)

const lang = () => { try { const l = resolveLang(); return l === 'zh' || l === 'ja' ? l : 'en'; } catch { return 'en'; } }; // the house language (i18n.js) — <html lang> is never set (the real-Opus zh run read "Document")
const div = (cls) => { const n = document.createElement('div'); n.className = cls; return n; };
const span = (cls) => { const n = document.createElement('span'); n.className = cls; return n; };

/** "Edited 3 times · 2min ago · last by you" (the card's meta line and the list row's words). */
/** lane artifacts-services-url: a service row's link = the ROW's url (the server's ladder, src/artifacts.js serviceLink:
 *  the port's published forward, else this instance's /proxy/) — the client never builds a host:port; a relative proxy
 *  url resolves through absUrl (the instance URL when one is mapped), never location.origin. */
export const serviceHref = (b) => absUrl((b && b.url) || '');
/** The Web view's open: a proxied row opens its TARGET in proxy mode (the Web view loads /proxy/<target>), else its url. */
export const serviceOpenSpec = (b) => (b && b.via === 'proxy' && b.target ? { url: b.target, proxy: true } : { url: serviceHref(b), proxy: false });
/** The small word beside the url: how the link reaches the service. */
export const serviceViaText = (b) => (b && b.via === 'published' ? t('Published') : b && b.via === 'proxy' ? t('Through this VibeSpace') : t('Only on its machine'));
/** ⋯ "Show in Ports": the Ports window (its forward row — data-forward-id — scrolled to and flashed once it renders; a
 *  port not yet forwarded is in its scan list, where the existing Forward / Publish acts are). */
export function showInPorts(app, forwardId) {
  if (!app) return;
  replayOpenSpec(app, { action: 'openPorts' });
  let tries = 0;
  const find = () => {
    const r = forwardId && document.querySelector(`.rail-panel-ports .ports-row[data-forward-id="${CSS.escape(String(forwardId))}"]`);
    if (r) { r.scrollIntoView({ block: 'nearest' }); r.classList.add('ports-row-flash'); setTimeout(() => r.classList.remove('ports-row-flash'), 1600); }
    else if (forwardId && ++tries < 30) setTimeout(find, 100); // the panel paints after its /api/port-forwards read
  };
  find();
}
const stamp = (ts) => when(ts, { words: true });   // its one use is a sentence («Stopped at {time}»)
export function artifactMetaText(b) {
  const f = cardFacts(b);
  if (f.kind === 'service') return f.state === 'stopped' ? t('Stopped at {time}', { time: stamp(f.stoppedAt) }) : `${t('Running')} · ${t('since {ago}', { ago: pageAgo(f.since || f.lastAt) })}`;
  const upload = f.kind === 'upload' && f.byUser && !f.changes; // lane artifacts-registries: the registries' rows say their store's fact
  const parts = [f.state === 'unpublished' ? t('Unpublished') : f.state === 'published' ? t('Published') : upload ? t('Attached by you') : f.changes ? t('Changed {n} times', { n: f.changes }) : t('Written by the agent')];
  if (f.lastAt) parts.push(pageAgo(f.lastAt));
  if (f.byUser && !upload) parts.push(t('last by you'));
  // lane artifacts-handover: WHO made it for this conversation, and whom the helper handed it to
  if (f.via && f.via.kind === 'handover') parts.unshift(t('Handed over by {name}', { name: f.via.from.name || f.via.from.cid }));
  else if (f.via && f.via.kind === 'subagent') parts.push(t('By subagent {name}', { name: f.via.name }));
  if (f.handedTo.length) parts.push(t('Handed to {names}', { names: f.handedTo.join(', ') }));
  return parts.join(' · ');
}

/** r11956 M1: a row shown THROUGH THIS VibeSpace (its address the instance's /proxy/…) — no control hands a person a top-level
 *  /proxy/ address (a tab of its own meets the arrival page's words, and its one press would be the person's OWN device) */
export const isProxyRow = (b) => !!b && (b.via ? b.via === 'proxy' : /(?:^|\/\/[^/]*)\/proxy\//.test(String(b.url || '')));   // r11961: the row's own via judges where it stands; the address only for a row with none
/** ⋯ on a service: copy the link / open it in a new tab (r11956 M1: not on a row shown through this VibeSpace — its card's own press
 *  opens the Web view) / show it in Ports / copy the machine-local address / show its job. */
const serviceItems = (b, { showJob = null, showPorts = null } = {}) => [
  ...(isProxyRow(b) ? [] : [{ label: t('Copy URL'), action: () => copyText(serviceHref(b)) },
    { label: t('Open in a new tab'), action: () => window.open(serviceHref(b), '_blank', 'noopener') }]),
  { label: t('Show in Ports'), action: () => showPorts && showPorts(b.forwardId || null) },
  { label: t('Copy the machine-local address'), action: () => copyText(b.localUrl || '') },
  { label: t('Show the job'), action: () => showJob && showJob(b.jobId) },
];
function serviceMenu(e, b, opts) {
  e.preventDefault(); e.stopPropagation();
  const r = e.currentTarget.getBoundingClientRect();
  showContextMenu(r.left, r.bottom, serviceItems(b, opts));
}
export function renderArtifactCard(msg, { open = null, showJob = null, showPorts = null } = {}) {
  const el0 = div('chat-msg chat-msg-system chat-vs-notice chat-artifact-card');
  el0.tabIndex = 0;
  el0.setAttribute('role', 'button');
  const head = div('chat-vs-notice-head');
  const ic = span('chat-artifact-ic'); ic.setAttribute('aria-hidden', 'true');
  head.append(ic, span('chat-vs-notice-title chat-artifact-name'), span('chat-artifact-kind chat-status-dim'));
  const service = (msg && msg.content && msg.content[0] && msg.content[0].kind) === 'service';
  const where = div(service ? 'chat-artifact-path chat-artifact-url chat-status-dim' : 'chat-artifact-path chat-status-dim'); // a URL is not a path: LTR, END-truncated (chat.css)
  if (service) where.append(span('chat-artifact-href'), span('chat-artifact-via'));
  el0.append(head, where, div('chat-artifact-meta chat-status-dim'));
  if (service) {
    const more = document.createElement('button'); more.type = 'button'; more.className = 'chat-artifact-more'; more.textContent = '⋯'; more.title = t('More');
    more.addEventListener('click', (e) => serviceMenu(e, el0._rawMsg.content[0], { showJob, showPorts }));
    more.addEventListener('keydown', (e) => e.stopPropagation());
    head.appendChild(more);
  }
  const go = (e) => { e.preventDefault(); e.stopPropagation(); const b = el0._rawMsg && el0._rawMsg.content && el0._rawMsg.content[0]; if (b && open) open(b); };
  el0.addEventListener('click', go);
  el0.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
  patchArtifactCard(el0, msg);
  return el0;
}

/** THE PATCH (every later write / edit): the same element, its keyed children's text. */
export function patchArtifactCard(el0, msg) {
  const b = msg && msg.content && msg.content[0];
  if (!el0 || !b) return;
  el0._rawMsg = msg;
  el0.dataset.key = String(b.key || '');
  el0.dataset.kind = String(b.kind || 'other');
  if (b.kind === 'service') el0.dataset.state = b.state || 'running'; // stopped ⇒ greyed (chat.css)
  const set = (sel, v) => { const n = el0.querySelector(sel); if (n && n.textContent !== v) n.textContent = v; };
  const ic = el0.querySelector('.chat-artifact-ic');
  if (ic && ic.dataset.name !== b.name) { ic.innerHTML = (b.kind === 'service' ? UI_ICONS.globe : getFileIcon(b.name || '')) || ''; ic.dataset.name = b.name || ''; } // the icon table's own SVG (trusted), keyed by name
  set('.chat-artifact-name', b.name || '');
  set('.chat-artifact-kind', kindWord(b.kind, lang()));
  if (b.kind === 'service') { set('.chat-artifact-href', serviceHref(b)); set('.chat-artifact-via', serviceViaText(b)); } // lane artifacts-services-url: the url as it reads, LTR (the .223 rtl box painted its trailing "/" first: "/http://…")
  else set('.chat-artifact-path', b.path ? '\u200e' + b.path : ''); // LRM: the row is direction:rtl (front-truncate) — without it the path's leading "/" is drawn at its END (the real-Opus e2e shot)
  set('.chat-artifact-meta', artifactMetaText(b));
  el0.title = b.kind === 'service' ? `${t('Open {url} in the Web view', { url: serviceHref(b) })} · ${serviceViaText(b)}${b.publishedBy ? ' · ' + b.publishedBy : ''}` : t('Open {name} beside the chat', { name: b.name || '' });
}

// ── THE LIST AT SCALE (lane artifacts-list-scale, design 021 E1–E9; owner 2026-10-07: 43 deliverables + 174 code rows ran
// off the viewport in ONE order). The chip's popover is BOUNDED (chat.css .chat-artifacts-panel) with a sticky top bar:
// the filter (`/` focuses it, Esc clears then closes), group ▾ (kind · helper · day) and sort ▾ (changed · name · edits)
// remembered on this device (`vs-artifacts-view`, the vs-doc-comments precedent), the count line; then the 最近 band and
// the collapsible group heads (code collapsed by default). Every row is KEYED and PATCHED IN PLACE — a filter keystroke,
// a group switch or a live refresh moves / inserts / removes row nodes, never rebuilds one. The ⤢ opens the Artifacts
// WINDOW (src/lib/artifacts-window.js) — the same PURE model (src/lib/artifacts-list-model.js) at full size.
// LANE ARTIFACTS-BY-INTENT (owner 2026-11-06, a phone shot: 「根本找不到想找的东西」): the default grouping is the INTENT —
// 给你看的 · 做出来的 · 顺带改的 (folded behind its count) — the kinds / helpers / days stay in the ▾; every row names its
// FOLDER first on its meta line (a row from elsewhere — a helper's folder — leads with WHO and WHERE: «referee · …/out»)
// and a name that collides wears its distinguishing path suffix; a section over 8 rows sub-groups by folder (collapsible
// heads with counts; inside one a row shows its bare name, no folder); the 最近 band holds only what no open section
// shows; while filtering a folded head still opens on a tap (a kind word's prefix never unfolds it). On a finger
// device (< 1024 px) the panel is a full-height sheet (chat.css): the search pinned at its top beside a close, the
// auto-open switch inside the ⋯ menu, 44 px targets, the names and the field at 16 px.
const VIEW_KEY = 'vs-artifacts-view';
export function loadArtifactsView() { try { return viewFrom(JSON.parse(localStorage.getItem(VIEW_KEY) || 'null')); } catch { return viewFrom(null); } }
export function saveArtifactsView(v) { try { localStorage.setItem(VIEW_KEY, JSON.stringify(viewFrom(v))); } catch { } }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GROUP_WORDS = { intent: 'For you first', kind: 'By kind', helper: 'By helper', day: 'By day' }; // lane artifacts-by-intent: the intent first (the default)
const SORT_WORDS = { changed: 'Recently changed', name: 'Name', edits: 'Times changed' };
export const artifactRowIcon = (b) => (b.kind === 'service' ? UI_ICONS.globe : getFileIcon(b.name || '')) || '';
/** The row's words through the model (E6): {folder, kind, helper, edits, ago}; `ctx` = the list's (listCtx: cwd, host,
 *  the told-apart folders, the hub's word). */
export const artifactRowWords = (b, ctx = null) => rowWords(b, { t, kindWord: (k) => kindWord(k, lang()), ago: (ts) => pageAgo(ts), cwd: (ctx && ctx.cwd) || '', host: (ctx && ctx.host) || '', hubWord: (ctx && ctx.hubWord) || t('Local'), hostNames: (ctx && ctx.hostNames) || null, folders: (ctx && ctx.folders) || null });
/** The kind's word in the house language (the filter matches it). */
export const artifactKindWord = (k) => kindWord(k, lang());
/** The name with the filter's match in ONE <mark> — text nodes only (a name is the agent's; never markup). */
export function setArtifactName(el, name, q) {
  const m = markOf(name, q), key = m ? m.join(':') : '';
  if (el._afName === name && el._afMark === key) return;
  el._afName = name; el._afMark = key;
  if (!m) { el.textContent = name; return; }
  el.textContent = '';
  const mk = document.createElement('mark'); mk.textContent = name.slice(m[0], m[1]);
  el.append(document.createTextNode(name.slice(0, m[0])), mk, document.createTextNode(name.slice(m[1])));
}
/** lane artifacts-by-intent: the name a row SHOWS — a name that collides wears its distinguishing path suffix (the list's
 *  `names`); such a name ellipsizes from its START (rtl + an LRM, the path rule) so the file's own name stays in view. */
export function paintArtifactName(el, b, ctx, q) {
  const shown = (ctx && ctx.names && ctx.names.get(b.key)) || b.name || '', pathy = shown !== (b.name || '') && shown.includes('/');
  if (el.classList.contains('af-name-path') !== pathy) el.classList.toggle('af-name-path', pathy);
  setArtifactName(el, pathy ? '\u200e' + shown : shown, q);
}
/** Open a helper conversation by its id (a hand-over's `from.cid`): live ⇒ attach, or the window it runs in; else the read-only view. */
function openConversation(app, cid, name) {
  const s = (app.sidebar?._allSessions || []).find((x) => (x.backendSessionId || x.claudeSessionId || x.sessionId) === cid) || null;
  if (s && s.webuiId) app.attachSession(s.webuiId, s.webuiName || name, s.cwd, { mode: s.webuiMode, backend: s.backend || 'claude', backendSessionId: cid });
  else if (s && s.runsIn) enterRow(app, s, name);
  else if (app.viewSession) app.viewSession(cid, (s && s.cwd) || '', name || cid.slice(0, 8), { backend: (s && s.backend) || 'claude', backendSessionId: cid });
}
/** THE ⋯ (E7): open beside · show in Files · copy path · (hand-over) open the helper's conversation; a service keeps its
 *  five (three on a row shown through this VibeSpace, r11956 M1). "Open the helper's record" is ABSENT: a subagent row carries only the helper's name (src/artifacts.js viaOf), no
 *  door to its transcript — absent, never greyed (spec E7). */
export function artifactRowMenu(b, { onOpen = null, app = null } = {}) {
  if (b.kind === 'service') return serviceItems(b, { showJob: (id) => app?.openJobs?.({ focusJobId: id }), showPorts: (fid) => showInPorts(app, fid) });
  const dir = String(b.path || '').replace(/\/[^/]*$/, '') || '/';
  const items = [{ label: t('Open beside'), action: () => onOpen && onOpen(b) }];
  if (app && app.openFileExplorer && b.path) items.push({ label: t('Show in Files'), action: () => app.openFileExplorer(dir, { host: b.host || undefined, attended: true }) });   // B-23e5 (a): pressed
  items.push({ label: t('Copy path'), action: () => copyText(b.path || '') });
  const v = b.via;
  if (app && v && v.kind === 'handover' && v.from && v.from.cid) items.push({ separator: true }, { label: t("Open {name}'s conversation", { name: v.from.name || v.from.cid.slice(0, 8) }), action: () => openConversation(app, v.from.cid, v.from.name || '') });
  return items;
}
function rowMenuAt(e, b, opts) {
  e.preventDefault(); e.stopPropagation();
  const r = e.currentTarget.getBoundingClientRect();
  showContextMenu(r.left, r.bottom, artifactRowMenu(b, opts));
}
/** ONE row (E6), keyed; `patchArtifactRow` rewrites only what changed. */
function artifactRow(b, opts) {
  const it = div('chat-status-dropdown-item chat-artifact-row');
  it.tabIndex = -1; it.setAttribute('role', 'option');
  const ic = span('chat-artifact-ic'); ic.setAttribute('aria-hidden', 'true');
  const body = div('af-body'); body.append(span('chat-artifact-name'), div('chat-status-dim chat-artifact-meta'));
  const right = div('af-right'); const ago = span('af-ago chat-status-dim');
  const more = document.createElement('button'); more.type = 'button'; more.className = 'chat-artifact-more'; more.innerHTML = UI_ICONS.more || ''; more.title = t('More'); more.setAttribute('aria-label', t('More'));
  more.addEventListener('click', (e) => rowMenuAt(e, it._afRow, opts));
  right.append(ago, more);
  it.append(ic, body, right);
  it.addEventListener('click', (ev) => { ev.stopPropagation(); if (opts.close) opts.close(); if (opts.onOpen) opts.onOpen(it._afRow); });
  return it;
}
export function patchArtifactRow(it, b, q, ctx = null) {
  it._afRow = b;
  if (it.dataset.key !== b.key) it.dataset.key = b.key;
  if (it.dataset.kind !== b.kind) it.dataset.kind = b.kind;
  if (b.kind === 'service') { const s = b.state || 'running'; if (it.dataset.state !== s) it.dataset.state = s; } else if (it.dataset.state) delete it.dataset.state;
  const ic = it.querySelector('.chat-artifact-ic');
  if (ic && ic.dataset.name !== b.name) { ic.innerHTML = artifactRowIcon(b); ic.dataset.name = b.name || ''; } // the icon table's own SVG (trusted), keyed by name
  paintArtifactName(it.querySelector('.chat-artifact-name'), b, ctx, q); // lane artifacts-by-intent: a name that collides wears its distinguishing suffix
  const w = artifactRowWords(b, ctx);
  const set = (sel, v) => { const n = it.querySelector(sel); if (n && n.textContent !== v) n.textContent = v; };
  set('.chat-artifact-meta', metaLine(w, { inFolder: !!(ctx && ctx.inFolder) })); // the folder FIRST — from elsewhere WHO and WHERE; never the whole path
  set('.af-ago', w.ago);
  const title = [b.kind === 'service' ? serviceHref(b) : '\u200e' + (b.path || ''), w.helper].filter(Boolean).join('\n'); // the path whole (the meta line ellipsizes a long helper)
  if (it.title !== title) it.title = title;
}
const button = (cls, title) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; if (title) { b.title = title; b.setAttribute('aria-label', title); } return b; };
/** The menu of a ▾ (group / sort): the current one checked (the house chan-menu-check). */
function pickMenu(e, words, cur, pick) {
  e.preventDefault(); e.stopPropagation();
  const r = e.currentTarget.getBoundingClientRect();
  showContextMenu(r.left, r.bottom, Object.keys(words).map((k) => ({ labelHtml: `<span class="chan-menu-check${k === cur ? ' chan-menu-check-on' : ''}">${k === cur ? UI_ICONS.check || '' : ''}</span>${esc(t(words[k]))}`, label: t(words[k]), action: () => pick(k) })));
}
const dayWords = (d) => {
  // page-time: a machine day key (YYYY-MM-DD) for grouping, never shown
  const at = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  return !d ? t('No date') : d === at(0) ? t('Today') : d === at(1) ? t('Yesterday') : d;
};
/** A group head's words: the band · the kind's word · the helper (the main conversation) · the day · the folder. */
export const artifactHeadWords = (h) => (h.group === 'recent' ? t('Recent') : h.group === 'intent' ? intentWord(h.label, lang()) : h.group === 'kind' ? deliverableWord(h.label, lang()) : h.group === 'helper' ? (h.label || t('Main conversation')) : h.group === 'folder' ? (h.label || '/') : dayWords(h.label));
/** A head's whole line: "<words> · <count>"; the touched band says what it holds ("顺带改了 41 个代码文件"). */
export const artifactHeadLine = (h) => (h.group === 'intent' && h.label === 'touched' ? (h.count === 1 ? (h.code ? t('Touched 1 code file') : t('Touched 1 file')) : h.code === h.count ? t('Touched {n} code files', { n: h.count }) : t('Touched {n} files', { n: h.count })) : `${artifactHeadWords(h)} · ${h.count}`);

/** OLDER FILES THAT JOIN A LIST NEVER MOVE THE ROW UNDER THE POINTER (主开发 r18380 c): the walk of a long conversation comes home a second or two behind its window, while a person may be about to press a row, and that row
 *  stays where it stands. `v.grew` says that it is this change (chat-view.js _refreshArtifacts); every other one is drawn as it always was. `rows` = the element whose children are the rows, `scroller` = what scrolls them,
 *  `change` = the change itself. `panel` = a popover that grows with its list: it stands on its chip and grows UPWARD, so a row more would lift everything in it, its search and its buttons too. Its height is held while the
 *  pointer is anywhere in it, till it leaves or the person types into the search, and the room the rows need is found by scrolling. A finger's sheet fills the screen and has no such height */
export function holdUnderPointer(v, scroller, rows, panel, change) {
  if (!v || v.grew !== true) { change(); return; }
  const row = [...rows.children].find((n) => n.matches(':hover')) || null;
  if (panel && panel.matches(':hover') && !panel.style.height && !noHover()) { panel.style.height = panel.offsetHeight + 'px'; panel.addEventListener('mouseleave', () => letHeight(panel), { once: true }); }
  const stood = row ? row.offsetTop - scroller.scrollTop : 0;
  change();
  const moved = row && row.parentNode === rows ? row.offsetTop - scroller.scrollTop - stood : 0; // a row the change took away holds nothing
  if (moved) scroller.scrollTop += moved;
}
const noHover = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
const letHeight = (panel) => { if (panel.style.height) panel.style.height = ''; };

/** THE POPOVER (`renderArtifactList(box, v, {onOpen, close, app, onExpand})` keeps its signature): mounts the bounded
 *  list into `box` and returns its controller {update(v)} (also `box._afList` — the chip's live refresh patches it). */
export function renderArtifactList(box, v, { onOpen = null, close = null, app = null, onExpand = null, onNewDesign = null, onAllDesigns = null } = {}) {
  const st = { v, q: '', view: loadArtifactsView(), peek: new Map(), only: '' }; // peek: a head tapped while filtering — this popover's own, never stored (r3); only: ONE KIND ALONE ('k:<kind>', the owner's kinds 2026-11-14 — never stored)
  const opts = { onOpen, close, app };
  box.classList.add('chat-artifacts-panel');
  const top = div('af-top');
  const search = div('af-search');
  const sic = span('af-search-ic'); sic.setAttribute('aria-hidden', 'true'); sic.innerHTML = UI_ICONS.search || '';
  const input = document.createElement('input'); input.type = 'search'; input.className = 'af-filter'; input.placeholder = t('Filter: name / path / helper…'); input.setAttribute('aria-label', t('Filter: name / path / helper…')); input.maxLength = 80; input.spellcheck = false;
  const key = span('af-key'); key.textContent = '/';
  search.append(sic, input, key);
  if (onExpand) { const ex = button('af-expand', t('Open in a window')); ex.innerHTML = UI_ICONS.expand || ''; ex.addEventListener('click', (e) => { e.stopPropagation(); if (close) close(); onExpand(); }); search.appendChild(ex); }
  // lane artifacts-by-intent: the phone sheet's own doors (chat.css shows them on a finger device only) — the ⋯ holds the
  // auto-open switch (the list header keeps the rows' room), the ✕ closes the full-height sheet
  if (app && app.settings) {
    const menuBtn = button('af-menu', t('More')); menuBtn.innerHTML = UI_ICONS.more || '';
    menuBtn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const on = (app.settings.get('artifacts.autoOpenDocs') ?? true) !== false, r = e.currentTarget.getBoundingClientRect();
      showContextMenu(r.left, r.bottom, [{ labelHtml: `<span class="chan-menu-check${on ? ' chan-menu-check-on' : ''}">${on ? UI_ICONS.check || '' : ''}</span>${esc(t('Open new documents automatically'))}`, label: t('Open new documents automatically'), action: () => { app.settings.set('artifacts.autoOpenDocs', !on); draw(); } }]);
    });
    search.appendChild(menuBtn);
  }
  if (close) { const x = button('af-close', t('Close')); x.innerHTML = UI_ICONS.close || ''; x.addEventListener('click', (e) => { e.stopPropagation(); close(); }); search.appendChild(x); }
  const ctl = div('af-ctl');
  const gBtn = button('af-pick af-group', t('Group by')), sBtn = button('af-pick af-sort', t('Sort by'));
  const count = span('af-count chat-status-dim');
  ctl.append(gBtn, sBtn, count);
  top.append(search, ctl);
  // lane artifacts-auto-open-quiet: the switch WHERE the automatic open happens — the same setting as Settings → Chat
  // (artifacts.autoOpenDocs, live-applied and synced like every setting); re-read on every draw
  let auto = null;
  if (app && app.settings) {
    auto = document.createElement('label'); auto.className = 'af-auto chat-status-dim';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'af-auto-cb';
    cb.addEventListener('change', (e) => { e.stopPropagation(); app.settings.set('artifacts.autoOpenDocs', cb.checked); });
    auto.addEventListener('click', (e) => e.stopPropagation());
    const word = span('af-auto-word'); word.textContent = t('Open new documents automatically');
    auto.append(cb, word);
    top.appendChild(auto);
  }
  const list = div('af-list'); list.setAttribute('role', 'listbox');
  box.append(top, list);
  // THE DESIGN ENTRY, FOLDED IN (the chat status strip, P1 — the owner's drawn strip: «＋ 新建设计» inside the deliverables): a new
  // design opens the design request in this same popover (its form, every design with Open / Publish…, every page with its links);
  // «All designs…» the Design window's home. Only where the bar has a design door (a view-only window has none).
  if (onNewDesign || onAllDesigns) {
    const acts = div('af-design-acts');
    if (onNewDesign) { const b = button('af-new-design', t('New design')); const ic = span('af-act-ic'); ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = UI_ICONS.plus || ''; const w = span('af-act-word'); w.textContent = t('New design'); b.append(ic, w); b.addEventListener('click', (e) => { e.stopPropagation(); box.style.height = ''; onNewDesign(); }); acts.appendChild(b); }
    if (onAllDesigns) { const a = button('af-all-designs', t('All designs…')); a.textContent = t('All designs…'); a.addEventListener('click', (e) => { e.stopPropagation(); if (close) close(); onAllDesigns(); }); acts.appendChild(a); }
    box.insertBefore(acts, list);
  }
  const rowEls = new Map(), headEls = new Map();
  const notes = { empty: div('chat-status-dropdown-note af-empty'), none: div('chat-status-dropdown-note af-none'), full: div('chat-status-dropdown-note af-full') };
  notes.empty.textContent = t('No matching artifacts');
  notes.none.textContent = t('No documents yet — only code.');
  notes.full.textContent = t('The list keeps the newest {n} files.', { n: 500 });
  const pickLabel = (b, word) => { const want = `${t(word)}\u0001`; if (b._afWord === want) return; b._afWord = want; b.textContent = ''; const s = span('af-pick-word'); s.textContent = t(word); const c = span('af-pick-ic'); c.setAttribute('aria-hidden', 'true'); c.innerHTML = UI_ICONS.chevronDown || ''; b.append(s, c); };
  const save = () => saveArtifactsView(st.view);
  const toggle = (k) => { st.view.collapsed[st.view.group] = foldToggle(st.view.collapsed[st.view.group], k); save(); draw(); }; // a fold to the FRONT: the cap keeps the newest (r4)
  const peek = (k, open) => { st.peek.set(k, open); draw(); }; // while filtering a tap is a PEEK: the saved folds change only with no filter typed
  const query = (q) => { st.q = q; if (!queryOf(q)) st.peek.clear(); draw(); }; // the filter cleared ⇒ the saved folds again
  const headEl = (s) => {
    let h = headEls.get(s.key);
    if (!h) {
      const folder = s.head.group === 'folder', band = s.head.group === 'intent'; // lane artifacts-by-intent: a band's head · a folder's head inside a band
      h = div('chat-artifact-head chat-status-dim' + (s.key === 'recent' ? ' af-head-recent' : '') + (folder ? ' af-head-folder' : '') + (band ? ' af-head-band' : ''));
      h.dataset.group = s.key; h.setAttribute('role', 'button'); h.tabIndex = -1;
      if (band) h.dataset.band = s.head.label;
      const ic = span('af-head-ic'); ic.setAttribute('aria-hidden', 'true'); if (s.key === 'recent') ic.innerHTML = UI_ICONS.clock || ''; else if (folder) ic.innerHTML = UI_ICONS.folder || '';
      h.append(ic, span('af-head-word'), span('af-head-all'), span('af-head-chev'));
      h.addEventListener('click', (e) => { e.stopPropagation(); if (st.view.group === 'kind' && /^k:/.test(s.key)) { st.only = st.only === s.key ? '' : s.key; list.scrollTop = 0; draw(); return; } if (queryOf(st.q)) peek(s.key, h.dataset.fold === 'shut'); else toggle(s.key); }); // a KIND's head shows that kind alone, and again shows them all // while filtering: a peek either way (a head a kind word's prefix left folded opens), never saved
      headEls.set(s.key, h);
    }
    const words = artifactHeadLine(s.head);
    const w = h.querySelector('.af-head-word'); if (w.textContent !== words) w.textContent = words;
    const kindHead = s.head.group === 'kind'; // a KIND's head SAYS what its press does (主开发 00:07Z: an arrow read as «fold this group»): «Only this kind», alone «Show all»
    const all = kindHead ? (s.head.alone ? t('Show all') : t('Only this kind')) : ''; const a = h.querySelector('.af-head-all'); if (a && a.textContent !== all) a.textContent = all;
    const chev = s.open ? 'open' : 'shut';
    if (h.dataset.fold !== chev || h.dataset.kindHead !== String(kindHead)) { h.dataset.fold = chev; h.dataset.kindHead = String(kindHead); h.setAttribute('aria-expanded', String(s.open)); h.querySelector('.af-head-chev').innerHTML = kindHead ? '' : (s.open ? UI_ICONS.chevronDown : UI_ICONS.chevronRight) || ''; } // a kind's head has NO fold arrow: its press shows the kind alone, said in words
    return h;
  };
  const rowEl = (section, b, q, ctx) => {
    const k = section + '\u0001' + b.key;
    let it = rowEls.get(k);
    if (!it) { it = artifactRow(b, opts); rowEls.set(k, it); }
    patchArtifactRow(it, b, q, ctx);
    return it;
  };
  function draw() {
    if (st.view.group !== 'kind') st.only = '';
    const plan = listPlan(st.v, { q: st.q, group: st.view.group, sort: st.view.sort, collapsed: st.view.collapsed[st.view.group], kindWord: artifactKindWord, peek: st.peek, hubWord: t('Local'), only: st.only });
    if (plan.alone && !plan.sections.length) { st.only = ''; return draw(); } // the kind shown alone has no row left: all of them again
    const want = [];
    if (!st.q && !(st.v && Array.isArray(st.v.items) && st.v.items.length)) want.push(notes.none);
    for (const s of plan.sections) {
      want.push(headEl(s));
      if (!s.open) continue;
      const sec = s.key === 'recent' ? 'r' : 'g';
      const put = (b, f) => { const inFolder = !!f; const it = rowEl(sec, b, plan.q, inFolder ? f.ctx : plan.ctx); if (it.classList.contains('af-in-folder') !== inFolder) it.classList.toggle('af-in-folder', inFolder); want.push(it); }; // in a folder: the bare name, no folder (the head says it)
      if (!s.folders) { for (const b of s.rows) put(b, null); continue; }
      for (const f of s.folders) { if (f.bare) { for (const b of f.rows) put(b, null); continue; } want.push(headEl(f)); if (f.open) for (const b of f.rows) put(b, f); } // every row in exactly one folder (a row with none at the band's own level) — never a «show more»
    }
    if (plan.empty) want.push(notes.empty);
    if (st.v && st.v.full) want.push(notes.full); // the eviction note stays LAST
    let cur = list.firstChild; // THE PATCH: reuse, move, insert, remove — never a rebuild
    for (const n of want) { if (n === cur) { cur = cur.nextSibling; continue; } list.insertBefore(n, cur); }
    while (cur) { const nx = cur.nextSibling; cur.remove(); cur = nx; }
    const c = countLine(plan.count, t); if (count.textContent !== c) count.textContent = c;
    pickLabel(gBtn, GROUP_WORDS[st.view.group]); pickLabel(sBtn, SORT_WORDS[st.view.sort]);
    if (auto) { const on = (app.settings.get('artifacts.autoOpenDocs') ?? true) !== false; const cb = auto.firstChild; if (cb.checked !== on) cb.checked = on; }
  }
  gBtn.addEventListener('click', (e) => pickMenu(e, GROUP_WORDS, st.view.group, (g) => { if (GROUPS.includes(g)) { st.view.group = g; save(); draw(); } }));
  sBtn.addEventListener('click', (e) => pickMenu(e, SORT_WORDS, st.view.sort, (s) => { if (SORTS.includes(s)) { st.view.sort = s; save(); draw(); } }));
  input.addEventListener('input', () => { letHeight(box); query(input.value); list.scrollTop = 0; });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.isComposing && input.value) { e.stopPropagation(); input.value = ''; query(''); } // Esc clears; the next Esc closes (the data-popover protocol)
    else if (e.key === 'ArrowDown') { e.preventDefault(); const r = list.querySelector('.chat-artifact-row'); if (r) r.focus(); }
  });
  box.addEventListener('keydown', (e) => {
    if (e.target === input) return;
    if (e.key === '/') { e.preventDefault(); input.focus(); return; }
    const rows = [...list.querySelectorAll('.chat-artifact-row')], i = rows.indexOf(e.target);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = rows[Math.max(0, Math.min(rows.length - 1, i < 0 ? 0 : i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus(); if (i === 0 && e.key === 'ArrowUp') input.focus(); }
    else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); rows[i].click(); }
  });
  draw();
  const ctrl = {
    update(nv) { holdUnderPointer(nv, list, list, box, () => { st.v = nv; const live = new Set(rowsOfView(nv).map((b) => b.key)); for (const [k, el] of rowEls) if (!live.has(k.slice(k.indexOf('\u0001') + 1))) { rowEls.delete(k); el.remove(); } draw(); }); },
    draw, state: st, input, list,
  };
  box._afList = ctrl;
  return ctrl;
}

// ── THE LIVE RELAY (the ⤢ window follows the conversation): every chat view's Artifacts refresh (the chip's path — a
// card's birth / patch, an attach) hands its fresh view here; an open Artifacts window of that conversation listens. ──
const AF_LISTENERS = new Map(); // sessionId → Set(fn)
export function publishArtifacts(sessionId, v) { for (const fn of [...(AF_LISTENERS.get(sessionId) || [])]) { try { fn(v); } catch { } } }
export function onArtifacts(sessionId, fn) {
  if (!AF_LISTENERS.has(sessionId)) AF_LISTENERS.set(sessionId, new Set());
  AF_LISTENERS.get(sessionId).add(fn);
  return () => { const s = AF_LISTENERS.get(sessionId); if (s) { s.delete(fn); if (!s.size) AF_LISTENERS.delete(sessionId); } };
}
