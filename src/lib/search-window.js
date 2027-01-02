// SEARCH EVERYTHING (lane global-search, .221): the `search` window — what was
// SAID in any conversation and what any agent MADE, from the server's index
// (GET /api/search; src/server/search-index.js). Results are grouped by
// conversation (≤ 3 hits, "+N more"); a snippet's <mark>s are built from the
// server's offsets with textContent — never HTML of a peer's words. A message
// hit opens its conversation (live: attach; otherwise the read-only history
// view) and lands ON the message through the chat view's own search door
// (ChatSearch.seek → the server's per-conversation search + _jumpToSearchResult
// — no new scroll path); a file hit opens through app.openFile.
import { fetchJson, showToast } from './utils.js';
import { t } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { num, stampAt as when } from './page-time.js';
import { registerWindowType } from './window-types.js';
import { registerCommand, registerKeybinding, registerMenuItem } from './contributions.js';
import { enterSubmits } from './chat-enter-keys.js';
import { otherWord } from './chat-run-summary.js';
import { CLEARED_TEXT } from '../record-clear.js'; // PURE: the sentence a cleared group message's row holds (B-b291)
import { clearedText } from './record-clear-ui.js';
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place
// B-19bd: a user-role hit the person never typed says whose words they are — the index keeps the person-row verdict
// (src/assistant-note.js personRow, the minimap list's and the chat renderer's ONE answer) as the hit's `other`
const hitWho = (h) => (h.role === 'user' ? (h.other ? otherWord(h.other, t) : t('You')) : t('Agent'));

// row B-333c: WHAT WAS NOT SEARCHED, or in part alone (`part`: the index has words of it from before; its hits stand in the list, so it is never said not to be searched), and why (the index's owner says which: src/server/search-index.js whyNot). One line beside the count; a press lists them by their why, and a conversation opens from there as from a hit
const PART = {
  'too-large': () => t('Partly searched: conversation too long'), unreadable: () => t('Partly searched: cannot be read'), storage: () => t('Partly searched: storage not responding'), device: () => t('Partly searched: on another device'),
}, WHY = {
  'too-large': () => t('Not searched: conversation too long'), unreadable: () => t('Not searched: cannot be read'), storage: () => t('Not searched: storage not responding'), device: () => t('Not searched: on another device, no copy here'), program: (u) => t('Not searched: stored only in {program}', { program: u.program || u.backend }),
};
/** …of one of them */
const whyOf = (u) => ((u.part && PART[u.why]) || WHY[u.why] || WHY.unreadable)(u);
/** the words beside the count: how many a first walk has left, or how many were not searched, or not all of them; '' = neither */
export const footText = (ix) => (ix && ix.left ? (ix.left === 1 ? t('Reading conversations, 1 left') : t('Reading conversations, {n} left', { n: num(ix.left) })) : ix && ix.missed ? (ix.missed === 1 ? t('1 conversation not fully searched') : t('{n} conversations not fully searched', { n: num(ix.missed) })) : '');

const SCOPES = [['all', 'All'], ['chats', 'Conversations'], ['artifacts', 'Files']];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** the sign of a row that opens something, where nothing else says it */
const opens = () => { const e = el('span', 'search-hit-opens'); e.innerHTML = UI_ICONS.chevronRight; return e; };
const fmtTime = (ts) => (ts ? when(Number(ts)) : '');
const fmtMb = (b) => `${(Number(b || 0) / 1048576).toFixed(1)} MB`;

/** A snippet → a node whose marks come from offsets (textContent only). */
export function snippetNode({ text = '', ranges = [], head, tail } = {}) {
  const s = el('span', 'search-snippet');
  let at = 0;
  if (head) s.append('…');
  const words = (x) => (x.includes(CLEARED_TEXT) ? x.split(CLEARED_TEXT).join(clearedText()) : x); // B-b291: the index keeps the English key; the device words it
  for (const [a, b] of ranges) { if (a < at || b > text.length) continue; s.append(words(text.slice(at, a))); s.append(el('mark', null, text.slice(a, b))); at = b; }
  s.append(words(text.slice(at)));
  if (tail) s.append('…');
  return s;
}

/** The words the index state says (empty state + the System line). */
export function indexStateText(st) {
  const b = st && st.backfill, ix = st && st.index;
  if (st && st.state === 'disabled') return t('Search is off: {why}', { why: st.reason || '' });
  if (b && b.running && b.total) return t('Indexing {done} of {total} conversations…', { done: num(b.done), total: num(b.total) });
  // counts only once a backfill has finished (`lastBuild`): a file the live door indexed first is not a built index
  if (ix && ix.lastBuild) return t('{rows} messages and {files} files indexed', { rows: num(ix.rows || 0), files: num(ix.artifacts || 0) });
  return t('The index starts a minute after the server');
}
/** THE COUNT LINE of an answer (the readers' must on B-b291): while the index is (re)building — a backfill running, or
 *  none finished yet (every hub's first walk after an index rebuild) — «No matches» / «N matches» never stands alone:
 *  the index's own line rides beside it (existing words). `r.index` = the route's {state, backfill, lastBuild}. */
export function searchStatusText(r) {
  const base = r && r.total ? t('{n} matches · {ms} ms', { n: num(r.total), ms: r.took }) : t('No matches');
  const ix = r && r.index;
  const line = indexBuilding(ix) ? `${base} · ${indexStateText({ state: ix.state, backfill: ix.backfill, index: { lastBuild: null } })}` : base;
  // B-4543: while the index lacks part of the cleared group messages (a log could not be read), their words may still be found
  return ix && ix.clearedPartial ? `${line} · ${t('Some cleared messages could not be read yet — their words may still be found')}` : line;
}
/** No build has finished since this index was (re)created — a periodic walk over a whole index is not «building». */
export const indexBuilding = (ix) => !!ix && ix.state !== 'disabled' && !ix.lastBuild;
/** Until a backfill has finished, the empty state keeps asking /status (and patches its one line). */
const indexPending = (st) => !st || (st.state !== 'disabled' && (!(st.index && st.index.lastBuild) || !!(st.backfill && st.backfill.running)));

/** The ONE line in the System panel: the index's size + Rebuild. */
export async function paintIndexLine(host) {
  if (!host) return;
  const st = await fetchJson('/api/search/status').catch(() => null);
  if (!host.isConnected || !st || st.error) return;
  host.textContent = '';
  const line = el('div', 'sys-search-line');
  line.append(el('span', null, t('{label}: {value}', { label: t('Search index'), value: indexStateText(st) + (st.index ? ' · ' + fmtMb(st.index.bytes) : '') })));   // the language's colon (lane ui-controls-and-bugs)
  const btn = el('button', 'mounts-btn sys-search-rebuild', t('Rebuild'));
  btn.onclick = async () => { btn.disabled = true; const r = await fetchJson('/api/search/rebuild', { method: 'POST' }).catch((e) => ({ error: e.message })); showToast(r && !r.error ? t('Rebuilding the search index…') : t('Could not rebuild: {why}', { why: (r && r.error) || '' }), { type: r && !r.error ? 'info' : 'error' }); paintIndexLine(host); };
  line.append(btn);
  host.append(line);
}

function sessionFor(app, sid, host) {
  const all = app.sidebar?._allSessions || [];
  return all.find((s) => (s.backendSessionId || s.claudeSessionId || s.sessionId) === sid && (s.host || '') === (host || '')) || null;
}
const labelOf = (app, s, hit) => nameOfConv(app.sidebar, s) || hit.name || (hit.cwd || '').split('/').pop() || String(hit.sid || hit.sessionId || '').slice(0, 8);

/** Open a message hit's conversation and land on the message. One that runs in the window of another (row B-8c35) is read in its own read-only
 *  view: that window's search is over the conversation it holds, and the message would not be found there. */
export async function openMessageHit(app, hit) {
  const s = sessionFor(app, hit.sid, hit.host);
  const name = labelOf(app, s, hit);
  const backend = (s && s.backend) || hit.backend;
  if (s && s.webuiId) app.attachSession(s.webuiId, s.webuiName || name, s.cwd, { mode: s.webuiMode, backend, backendSessionId: hit.sid });
  else app.viewSession(hit.sid, (s && s.cwd) || hit.cwd || '', name, { backend, backendSessionId: hit.sid, hostId: hit.host || undefined });
  const term = hit.snippet && hit.snippet.ranges && hit.snippet.ranges[0] ? hit.snippet.text.slice(hit.snippet.ranges[0][0], hit.snippet.ranges[0][1]) : '';
  if (!term) return;
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 200));
    const cv = [...(app.sessions?.values?.() || [])].find((v) => v && v._search && typeof v._getSessionIds === 'function' && (v._getSessionIds() || {}).backendSessionId === hit.sid);
    if (cv && cv._messageList && cv._messageList.querySelector('.chat-msg')) { await cv._search.seek(term, { mid: hit.uuid }); return; }
  }
}

export function openSearchWindow(app, opts = {}) {
  for (const [, w] of app.wm.windows) if (w.type === 'search') { app.wm.revealWindow(w.id, { replay: !!opts.syncId }); if (opts.q != null && w._searchSet) w._searchSet(opts.q, opts.scope); return w; }
  let q = String(opts.q || ''), scope = SCOPES.some(([k]) => k === opts.scope) ? opts.scope : 'all';
  const winInfo = app.wm.createWindow({ title: t('Search'), type: 'search', syncId: opts.syncId, openSpec: { action: 'openSearch', q: '', scope }, width: 720, height: 560 });
  const root = el('div', 'search-win');
  const box = el('input', 'search-input'); box.type = 'search'; box.placeholder = t('Search conversations and files…'); box.value = q; box.setAttribute('aria-label', t('Search everything'));
  const chips = el('div', 'search-chips');
  const status = el('div', 'search-status');
  const list = el('div', 'search-list'); list.setAttribute('role', 'listbox');
  const foot = el('div', 'search-foot'), line = el('div', 'search-line');
  line.append(status, foot); root.append(box, chips, line, list);
  winInfo.content.appendChild(root);
  let ac = null, timer = null, poll = null, rerun = null, rows = [], sel = -1, painted = '', lost = false, listing = false;

  const paintChips = () => { chips.textContent = ''; for (const [k, label] of SCOPES) { const c = el('button', 'search-chip' + (k === scope ? ' on' : ''), t(label)); c.onclick = () => { scope = k; paintChips(); run(); }; chips.append(c); } };
  const select = (i) => { sel = Math.max(-1, Math.min(rows.length - 1, i)); rows.forEach((r, j) => r.classList.toggle('active', j === sel)); if (sel >= 0) rows[sel].scrollIntoView({ block: 'nearest' }); };
  const activate = (hit, { pressed = false } = {}) => { if (hit.kind === 'artifact') app.openFile(hit.path, hit.path.split('/').pop(), { host: hit.host || '', attended: pressed }); else openMessageHit(app, hit).catch(() => { }); };   // B-23e5 (a): `pressed` — its row, Enter

  /** what stands beside the count, patched in place: words while the index reads, a button once it is known which were not searched */
  function paintFoot(ix) {
    const said = listing ? t('Back') : footText(ix), press = listing || !!(ix && !ix.left && ix.missed), was = foot.firstChild;
    if (!said) { foot.textContent = ''; return; } if (was && was.textContent === said && (was.tagName === 'BUTTON') === press) return;
    const x = el(press ? 'button' : 'span', press ? 'search-unread' : null, said); if (press) x.onclick = () => (listing ? run() : listUnread()); if (press && !listing) x.append(opens()); foot.replaceChildren(x);
  }
  async function listUnread() {
    const st = await fetchJson('/api/search/status').catch(() => null), its = (st && st.missedList) || []; if (!root.isConnected) return; if (!its.length) { run(); return; }
    clearTimeout(poll); clearTimeout(rerun); ac?.abort(); listing = true; painted = ''; lost = false; sel = -1; status.textContent = footText(st); const by = new Map();
    for (const u of its) { const k = u.why === 'program' ? `program ${u.backend}` : `${u.why}${u.part ? ' part' : ''}`; if (!by.has(k)) by.set(k, []); by.get(k).push(u); }
    list.replaceChildren(...[...by.values()].map((l) => { const g = el('div', 'search-group'), head = el('div', 'search-group-head'); head.append(el('span', 'search-group-name', whyOf(l[0]))); g.append(head, ...l.map((u) => { const r = el('div', 'search-hit search-goes'); r.setAttribute('role', 'option'); r._hit = { kind: 'message', ...u }; r.append(el('span', 'search-snippet', labelOf(app, sessionFor(app, u.sid, u.host), u)), opens()); r.title = u.cwd || ''; r.onclick = () => activate(r._hit, { pressed: true }); return r; })); return g; }));
    if (st.missed > its.length) list.append(el('div', 'search-status', t('+{n} more', { n: num(st.missed - its.length) }))); rows = [...list.querySelectorAll('.search-hit')]; paintFoot(st);
  }
  async function idleState() {
    clearTimeout(poll);
    const st = await fetchJson('/api/search/status').catch(() => null);
    if (!root.isConnected || box.value.trim() || listing) return;
    paintFoot(st); const said = indexStateText(st);
    if (status.textContent !== said) status.textContent = said; // patched in place: the line changes only when its words do
    if (indexPending(st) || (st && st.left)) poll = setTimeout(idleState, 1000);
  }
  const hitKey = (h) => (h.host || '') + '|' + (h.kind === 'artifact' ? 'a|' + h.path : 'm|' + h.sid + '|' + (h.uuid || ''));
  function paint(r, q = '') {
    // KEYED: the rows / groups this paint draws again are the SAME nodes (a scope chip filters in place)
    const oldGroups = new Map([...list.children].filter((g) => g._key).map((g) => [g._key, g]));
    const oldRows = new Map([...list.querySelectorAll('.search-hit')].filter((h) => h._key).map((h) => [h._key, h]));
    // B-b291 cure 2 (lens two): the SAME query asked again (the 3 s re-ask while the index builds, a clear, the window's door)
    // keeps the person's place — the selected hit by its key, every group whose «+N more» is open; a new query starts afresh
    const same = !!q && q === painted; painted = q;
    if (!same) lost = false;   // cure 3: a new query (or scope) is a new place
    const keep = same && sel >= 0 && rows[sel] ? rows[sel]._key : null, open = new Set(same ? [...list.children].filter((g) => g._open).map((g) => g._key) : []);
    rows = []; sel = -1;
    const groups = new Map(), drawn = [];
    for (const h of r.hits || []) { const k = (h.host || '') + '|' + (h.kind === 'artifact' ? h.sessionId : h.sid); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(h); }
    status.textContent = searchStatusText(r); paintFoot(indexBuilding(r.index) ? null : r.index);   // (while none was built the line above says so)
    clearTimeout(rerun); if (indexBuilding(r.index) || (r.index && r.index.left)) rerun = setTimeout(() => { if (box.value.trim()) run(); }, 3000); // the answer is asked again while the index builds (the cure's reader R3)
    for (const [gkey, hits] of groups) {
      const first = hits[0];
      const s = first.kind === 'message' ? sessionFor(app, first.sid, first.host) : null;
      const gk = (first.kind === 'artifact' ? 'files|' : 'm|') + gkey; // one node per drawn group — the group's own key (every «Files» group shared one: a repaint drew one node for them)
      const g = oldGroups.get(gk) || el('div', 'search-group'); g._key = gk; g._open = hits.length > 3 && (open.has(gk) || (!!keep && hits.slice(3).some((h) => hitKey(h) === keep)));
      const head = el('div', 'search-group-head');
      if (s && (s.status === 'live' || s.webuiId)) head.append(el('span', 'palette-dot on'));
      const name = el('span', 'search-group-name', first.kind === 'artifact' ? t('Files') : labelOf(app, s, first)); name.title = name.textContent;
      head.append(name); if (first.part) head.append(el('span', 'search-group-part', t('Partly searched')));   // (what stands under it may not be all there is)
      const addHit = (h) => {
        const k = hitKey(h);
        const row = oldRows.get(k) || el('div', 'search-hit'); row._key = k; row.setAttribute('role', 'option'); row.classList.remove('active');
        const meta = el('span', 'search-hit-meta', h.kind === 'artifact' ? h.path.split('/').pop() : `${fmtTime(h.ts)} · ${hitWho(h)}`);
        if (h.kind === 'artifact') meta.title = h.path;
        row.replaceChildren(meta, ...(h.struck ? [el('span', 'search-hit-struck', t('Removed by a rewind'))] : []), snippetNode(h.snippet || {}));   // (the conversation was rewound past it; its card in the chat is struck, and has the word for that)
        row.onclick = () => { lost = false; activate(row._hit, { pressed: true }); };
        row._hit = h;
        return row;
      };
      const kids = [head, ...(g._open ? hits : hits.slice(0, 3)).map(addHit)];
      if (hits.length > 3 && !g._open) {
        const more = el('button', 'search-more', t('+{n} more', { n: hits.length - 3 }));
        more.onclick = () => { g._open = true; const cur = rows[sel]; more.replaceWith(...hits.slice(3).map(addHit)); rows = [...list.querySelectorAll('.search-hit')]; sel = cur ? rows.indexOf(cur) : -1; };
        kids.push(more);
      }
      g.replaceChildren(...kids);
      drawn.push(g);
    }
    list.replaceChildren(...drawn);
    rows = [...list.querySelectorAll('.search-hit')];
    if (keep) { sel = rows.findIndex((x) => x._key === keep); if (sel >= 0) rows[sel].classList.add('active'); else lost = true; }   // cure 3: the selected hit gone from the answer is a LOST place — Enter opens nothing until the person picks again
  }
  async function run() {
    const v = box.value.trim();
    winInfo._openSpec && (winInfo._openSpec.scope = scope);
    if (ac) ac.abort(); listing = false;
    if (!v) { list.textContent = ''; rows = []; painted = ''; idleState(); return; }
    ac = new AbortController();
    const my = ac;
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(v)}&scope=${scope}&limit=30`, { signal: my.signal });
      const r = await res.json();
      if (my !== ac || !root.isConnected) return;
      if (!res.ok) { list.textContent = ''; rows = []; sel = -1; painted = ''; status.textContent = r.reason === 'reading' ? t('The search index is reading a long conversation. Try again in a moment.') : r.error || t('Search failed'); return; }
      paint(r, scope + '\n' + v);
    } catch (e) { if (e.name !== 'AbortError') { rows = []; sel = -1; painted = ''; status.textContent = t('Search failed'); } } // a failed answer forgets the place too
  }
  box.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 250); };
  box.onkeydown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); lost = false; select(sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); lost = false; select(sel - 1); }
    else if (enterSubmits(e)) { e.preventDefault(); if (lost) { status.textContent = t('The selected hit is no longer in the results — pick another'); return; } const r = rows[sel >= 0 ? sel : 0]; if (r) activate(r._hit, { pressed: true }); }   // never another hit than the one chosen; nobody chose ⇒ the top hit
    else if (e.key === 'Escape') { e.preventDefault(); if (box.value) { box.value = ''; run(); } else { try { app.wm.closeWindow(winInfo.id); } catch { } } }
  };
  winInfo._searchSet = (nq, sc) => { box.value = String(nq || ''); if (sc && SCOPES.some(([k]) => k === sc)) scope = sc; paintChips(); run(); setTimeout(() => box.focus(), 0); };
  // B-b291 (the readers' ask 4): a clear anywhere asks an open query again — the words this window shows may be gone
  const onClear = (msg) => { if (msg && msg.type === 'channel-groups-updated' && Array.isArray(msg.cleared) && msg.cleared.length && box.value.trim()) { clearTimeout(timer); timer = setTimeout(run, 400); } };
  try { app.ws.onGlobal(onClear); } catch { }
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { clearTimeout(poll); clearTimeout(timer); clearTimeout(rerun); ac?.abort(); try { app.ws.offGlobal(onClear); } catch { } });
  paintChips(); run();
  if (!opts.syncId) setTimeout(() => box.focus(), 0);   // (laid again by a record: it takes no keys)
  return winInfo;
}

registerWindowType({ type: 'search', label: 'Search', singleton: true, icon: '', action: 'openSearch', replay: (app, spec, { syncId } = {}) => app.openSearch({ ...spec, syncId }) });
registerCommand({ id: 'search.open', title: 'Search everything…', run: (c) => c.app.openSearch({}) });
// ctrl+shift+f: free at .221 (no registration, no chat / editor handler claims it)
registerKeybinding({ key: 'ctrl+shift+f', command: 'search.open' });
registerMenuItem({ menu: 'gear', parent: 'tools', order: 5, label: () => t('Search everything…'), run: (c) => c.app.openSearch({}) });
