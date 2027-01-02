// Usage window — a dashboard over the permanent per-request token ledger
// (/api/usage-stats). Many analysis cuts: totals, daily trend, billing category
// (subscription vs API — never mixed), account, model, project, mode, cache
// efficiency, hour/weekday activity, top sessions. Opened from ⚙ → Usage.
import { t } from './i18n.js';
import { num, stampAt } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { renderDashboard, PRESETS, destroyCharts, panelPivots, teamCell, teamPress, memberCells, ORIGIN_COLS, ORIGIN_ORDER, ORIGIN_META } from './usage-dashboard.js';
import { folderRow } from './usage-dashboard.js';
import { FOLDER_DWELL_MS, folderMeasure, folderShort, namedHere, usedWords } from './usage-projects.js'; // PURE: who used most in a folder, and its row in words
import { listedRow, openChatOf } from './team-window.js'; // THE door of a conversation by its key
import { showContextMenu } from './utils.js';
import { escHtml, fetchJson, showToast, copyText, heldWordsOf } from './utils.js';
import { createBackendIconHtml, getBackendMeta } from './agent-meta.js';
import { registerWindowType } from './window-types.js';
import { notLookedWords } from './reader-words.js';
import { asksByItself, owesAsk } from './late-focus.js'; // row B-0577: a window a layout laid again asks by itself until the person acts in it
import { refusedByName } from '../device-acts.js'; // PURE
import { overageState } from '../spend-authorizer.js'; // PURE: the ONE verdict on use past a plan
import { paidOf, reckoned } from './usage-cost-words.js'; // PURE: what was really paid; a figure with its «≈»
import { ledgerNoteEl, ledgerNote, ledgerLoadingOf, isEarlyPartial, exportOf, soonerOf, ownAsks, harvestUnreadWords } from './usage-ledger-note.js'; // B-9428 r4: a partial / as-of answer says so under the totals; ledger-boot-load follow-up: LOADING is a state
import { tailOf } from './account-tails.js'; // B-ba7d: a usage row carries no key tail — the person's read does
import { addFigures, goneName, memberName, memberNote, teamLines, withAsked } from './usage-team-lines.js'; // PURE: a team is one row, and what stands below it when it is unfolded
import { costWords, unpricedOf, unpricedModels, priceKeyOf, keepUnpriced, alsoPrices, rateProblem, pricesTornWords, pricesHeldOf, usageCsvLines, pricesHeldInLists } from './usage-cost-words.js'; // PURE (B-d578 P1-b): a cost with an unknown part says so
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place
import { onHeldLists } from './held-lists.js'; // r3837 (1): the family's own signal — the window follows the prices' hold

// B-cdad (主开发 r8851 ruling (5)): THE PERSON'S WAIT, SAID. The first ask (early=1) is answered at once from what the hub holds and
// says what it leaves out; the window fills the rest by a second ask. The waited time shows after WAIT_SAY_MS; an ask past its bound is
// aborted and SAID with a Retry — never an endless «Loading…». A suite hands shorter bounds: openUsageWindow(app, { bounds }).
const WAIT_SAY_MS = 3000, EARLY_BOUND_MS = 45e3, FILL_BOUND_MS = 120e3;
// B-54e3 (主开发 r16052): a whole answer that says a walk had not ended (`walk`) is asked again by the window itself, this long after it came — r16419: twice as long at each
// ask in a row, two minutes at the most (`ownAsks`)
const WALK_AGAIN_MS = 15e3, WALK_MOST_MS = 120e3;
/** fetchJson with a deadline → {got, timedOut} (an ask past its bound is aborted — the window says so, never waits on it for ever) */
async function askBounded(url, ms) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  let timedOut = false;
  const tm = ac ? setTimeout(() => { timedOut = true; ac.abort(); }, ms) : null;
  const got = await fetchJson(url, ac ? { signal: ac.signal } : undefined);
  clearTimeout(tm);
  return { got: timedOut ? null : got, timedOut };
}

// Small vendor logo — accounts and models from BOTH CLIs mix in one dashboard,
// so every such row/chip carries the backend brand to keep them apart.
const beIc = (be) => be ? createBackendIconHtml(be, { className: 'usage-be-ic', title: getBackendMeta(be).label }) : '';
const bucketBe = (r) => r.key === '__global__' ? 'claude'
  : r.key === '__global_codex__' ? 'codex'
  : (r.be || (r.type === 'codex-subscription' ? 'codex' : 'claude'));

// ORIGIN (2026-09-10) — which KIND of transcript a request came from. The
// ledger stamps it on every event (src/usage-walker.js) and the backfill
// migration named the history, so the window can finally separate what a
// conversation spent ITSELF from what its subagents and workflow agents spent
// on its behalf. 'unknown' is a real answer (a transcript that is gone, a
// remote scanner too old to stamp it) and is rendered whenever it has spend —
// hiding it would quietly shrink the totals these rows are read against. The
// label/colour table itself is imported from usage-dashboard.js — ONE
// vocabulary, or the panel legend and this window's column headers drift.
// 2-D PIVOTS ON DEMAND (B-f95d ②, 2.369.274). A cross whose rows are
// conversations or repos (session×origin behind the session table and the
// overview's agent-split panel, project×origin behind the project rows' hover —
// one row per conversation / repo EVER: 14.5k / 940 on this instance) is asked
// for by the panel that draws it, the first time that panel is ON SCREEN —
// never with the first paint. The window used to ask for both origin crosses on
// every load (All time: 9.1 MB instead of 5.1 MB) while the default dashboard
// draws one of them in its LAST panel and the other nowhere. The ask is the
// same route with only=pivots (the totals and groups already held are not sent
// again). A cross over a BOUNDED dimension (day within the range, account,
// model, …: a few hundred KB at most) still rides the load when a panel of the
// dashboard draws it — asking for it later would only cost a second fold.
// An asked pivot is HELD while a panel of the current view draws it, and every
// later load carries it beside the rest: one answer, refreshed by the same
// triggers as everything else (the 2.309.0 law).
const unboundedPivot = (key) => key.split(':').some((dim) => dim === 'session' || dim === 'project');
const pivotMap = (d, key) => {
  const out = {};
  for (const r of (d?.pivots?.[key] || [])) out[r.key] = r.cells || {};
  return out;
};

const DAY = 86400000;
// `span`: THE HUB'S OWN DAYS (row B-6631 unit 4: src/zone-days.js spanOf): the page names them and computes no midnight, so that one word is one figure here and on Manage agents, whose strip opens these two, wherever the browser stands
const RANGES = [
  { key: 'today', label: () => t('Today'), span: 'today' },   // (five readers of five came from the strip of Manage agents to look at today, and found no such range)
  { key: '7d', label: () => t('7 days'), span: 'week' },
  { key: '30d', label: () => t('30 days'), ms: 30 * DAY },
  { key: '90d', label: () => t('90 days'), ms: 90 * DAY },
  { key: 'all', label: () => t('All time'), ms: null },
  { key: 'custom', label: () => t('Custom…') },
];
const QUARTER_MS = 15 * 60 * 1000;   // B-360d unit 1: the ledger's cell slot — a preset's range starts on one

const fmtNum = (n) => {
  n = n || 0;
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
};
const fmtCost = (n) => reckoned(num(n || 0, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));   // «≈ $12.30»: no dollar figure of this window is a payment
// a ROW's cost (B-d578 P1-b): the priced part, and «+ unknown» / «price unknown» where a provider's model has no price row — never «$0.00»
let PARTIAL_PAINT = false;   // B-cdad: set at each paint — an early answer's every section title says «so far»
let PRICES_HELD = false;   // r3145 unit 2: set at each paint from the answer's `prices.held` — every cost reads «prices not known»
const costOfRow = (r) => costWords(r, t, fmtCost, fmtNum, { pricesHeld: PRICES_HELD });
const fmtRowCost = (r) => costOfRow(r).text;
// r3748 must 3: a bar's length while the person's prices are HELD goes by its tokens — a share of costs priced at the defaults is a
// default figure too (its words say «prices not known»)
const barVal = (r, metric) => (r ? (metric === 'cost' && !PRICES_HELD ? r.cost : r.totalTokens) : 0) || 0;
// r3837: a cost list while HELD is ranked by its tokens, as its bars are (the answer's order is by costs at the defaults)
const tokensFirst = (rows) => [...(rows || [])].sort((a, b) => (Number(b && b.totalTokens) || 0) - (Number(a && a.totalTokens) || 0));
const fmtPct = (r) => (Math.round((r || 0) * 1000) / 10) + '%';

/** `opts.range`: a key of RANGES, the one that a press came for (Manage agents' strip) */
/** EACH CONVERSATION AS THE LIST CALLS IT: the hub's answer has what its window was called at the time, and nothing of one that VibeSpace never ran, here or on another machine whose list this page has */
export function calledAsListed(app, groups) {
  const rows = (groups && groups.session) || [], sb = app && app.sidebar; if (!rows.length || !sb) return; const by = new Map();
  for (const list of [sb._allSessions, ...[...(sb._wbRemoteHosts?.values() || [])].map((h) => h && h.sessions)]) for (const s of list || []) { const id = s && (s.backendSessionId || s.sessionId); if (id && !by.has(id)) by.set(id, s); }
  for (const r of rows) for (const x of r.team ? r.members || [] : [r]) { const name = by.has(x.key) ? nameOfConv(sb, by.get(x.key)) : ''; if (name) x.name = name; }
}

export function openUsageWindow(app, opts = {}) {
  const existing = [...app.wm.windows.values()].find(w => w.type === 'usage'), asked = RANGES.some((r) => r.key === opts.range) ? opts.range : null;
  if (existing) { app.wm.revealWindow(existing.id, { replay: !!opts.syncId }); if (asked) existing._usageRange?.(asked); return existing; }
  const winInfo = app.wm.createWindow({
    title: t('Usage'), type: 'usage', width: 860, height: 640,
    // Always set openSpec — even when replayed with a syncId. Dropping it on
    // the replay path left the recreated window transient on the receiving
    // client (never re-persisted/re-synced onward, never closed by later
    // diffs) — inconsistent with every other replayed window.
    openSpec: { action: 'openUsage' },
    syncId: opts.syncId,
  });
  const root = document.createElement('div');
  root.className = 'usage-win';
  winInfo.content.appendChild(root);

  // THE WINDOW'S LIFE (ledger-boot-load follow-up, 主开发 11:11Z — a closed window kept asking: a LOADING answer that landed after
  // the close re-armed the re-ask, for the page's life): every continuation of a request and every timer checks alive() first
  let closed = false;
  const alive = () => !closed;
  const state = {
    range: asked || '30d', backend: '', account: '', metric: 'cost', data: null, loading: false, view: 'dash',
    loadError: null,   // a FAILED load must never render as "no usage recorded"
    harvestErrors: [], // per-machine ledger-harvest failures — stale remote data must SAY it's stale
    harvestUnread: [], // …and what a machine's last walk could not read (B-41bc unit 3): its other usage is in
    custom: null,      // the days a person picked for «Custom…» ({from, to}); none yet: the last seven, which the hub names (row B-6631 unit 4)
    acctOptions: null, // account rows from the last UNFILTERED load — the chip set must not shrink while filtered
    device: '',        // DEVICE filter: '' all · 'local' · a host id (2.128.0)
    deviceOptions: null, // host rows union (like acctOptions)
    open: new Set(),   // the teams whose row is unfolded, by their key
    asked: null, back: false,   // a team that was pressed in a chart: the table shows its row, unfolded; `back`: that press left the panels
    held: new Set(),   // B-f95d ②: the pivots a panel on screen asked for — every load carries them
    asking: false,     // one only=pivots ask at a time
    pivotErr: null,    // a failed ask: the waiting panels say so (Retry), nothing re-asks by itself
    gen: 0,            // bumped by every load: an ask that a load overtook is dropped (the load carries its pivots)
    seen: [],          // the IntersectionObservers of the current paint
    paintedView: null, // the view the last paint drew (a repaint of the same one keeps the scroll)
    // B-cdad: the drawn answer's range and filters (a switch never shows the old range's numbers as the new range's), the wait's
    // start and its ticking line, the fill (the second ask: {at} | {failed, waitedMs}), the early ask that did not come back
    dataKey: null, waitStart: 0, waitT: null, fill: null, notBack: null,
  };
  const bounds = { say: WAIT_SAY_MS, early: EARLY_BOUND_MS, fill: FILL_BOUND_MS, walk: WALK_AGAIN_MS, walkMost: WALK_MOST_MS, ...(opts.bounds || {}) };
  const own = ownAsks({ ask: () => askOwn(), first: bounds.walk, most: bounds.walkMost, hidden: () => document.hidden });   // B-54e3: the asks by itself while a walk stands
  const viewKey = () => JSON.stringify([state.range, state.range === 'custom' ? state.custom : null, state.backend || '', state.account || '', state.device || '']);
  const waitWords = () => { const n = Math.floor((Date.now() - state.waitStart) / 1000); return Date.now() - state.waitStart >= bounds.say ? t('Loading… {n} s', { n }) : t('Loading…'); };
  /** the waited time, said once a second on the line that shows it (a bare loading line, the fill's line) — never a repaint */
  const tick = () => {
    if (!alive()) { stopTick(); return; }
    const el = root.querySelector('.usage-wait-said');
    if (el && state.loading && !state.data) el.textContent = waitWords();
    else if (state.fill && !state.fill.failed && Date.now() - state.fill.at >= bounds.say) { const n = root.querySelector('.usage-ledger-note-fill-reading'); if (n) n.textContent = t('Reading the rest… {n} s', { n: Math.floor((Date.now() - state.fill.at) / 1000) }); else if (state.view !== 'pricing') render(); }
  };
  const armTick = () => { if (!state.waitT) state.waitT = setInterval(tick, 1000); };
  function stopTick() { if (state.waitT) { clearInterval(state.waitT); state.waitT = null; } }

  // The dashboard's saved panels (or the default preset) — split-series
  // panels declare 2-D pivots (bounded ones ride the load, the rest are asked
  // for on screen — B-f95d ②).
  /** A TEAM PRESSED IN A CHART leads to its row, unfolded: in the panels' own table by conversation where there is one, else in the classic view's, which has a way back */
  const toTeam = (key) => {
    state.open.add(key); state.asked = key;
    if (state.view === 'dash' && !currentPanels().some((p) => p.dim === 'session' && p.chart === 'table')) { state.view = 'classic'; state.back = true; }
    render();
  };
  /** the name of a deleted team goes, what it used stays (the store's own row of it: src/task-groups.js unnameGone); then the answer is asked for anew */
  const unname = async (key) => {
    const r = await fetchJson(`/api/tasks/gone/${encodeURIComponent(String(key).replace(/^team:/, ''))}/name`, { method: 'DELETE' }); if (!alive()) return;
    if (!r || !r.success) { showToast(t('The name was not taken away: {why}', { why: (r && r.error) || t('no answer') }), { type: 'error' }); return; }
    load();
  }; state.unname = unname;
  /** WHO USED MOST IN A FOLDER (./usage-projects.js): the hub picks the three (only=folder, a few hundred bytes), of one folder by one measure. Asked once a hand has stayed half a second at the folder (`still()`: it is there yet), or at once where it is
   *  pressed, and kept for as long as the figures they are of. An ask that failed is said, and a press asks again. → { top } | { error } | {} : not known yet, `again()` is called when it is */
  let looked = { of: null, got: new Map(), at: null, owed: new Map() };
  const lookInto = (key, metric, again, still = null) => {
    const of = state.data && state.data.totals, by = folderMeasure(metric, PRICES_HELD), id = JSON.stringify([by, key]), calm = () => { for (const tm of looked.owed.values()) clearTimeout(tm); looked.owed.clear(); };
    if (looked.of !== of) { calm(); looked = { of, got: new Map(), at: null, owed: new Map() }; }
    const mine = looked, its = mine.got.get(id); if (its && !(!still && its.error)) { if (its.wait) its.wait.add(again); return its; }
    const ask = () => {
      const one = { wait: new Set([again]) }, qs = filterQuery(); mine.got.set(id, one); clearTimeout(mine.owed.get(id)); mine.owed.delete(id); qs.set('only', 'folder'); qs.set('folder', key); qs.set('by', by);
      fetchJson('/api/usage-stats?' + qs.toString()).then((got) => { if (!alive() || looked !== mine) return; const all = one.wait; one.wait = null; if (!got || got.error || !got.top) one.error = got?.error || t('the server did not answer'); else one.top = got.top; for (const w of all) w(); });
      return one;
    };
    if (!still) return ask();
    if (mine.at !== key) { calm(); mine.at = key; }
    if (!mine.owed.has(id)) mine.owed.set(id, setTimeout(() => { mine.owed.delete(id); if (alive() && looked === mine && still()) ask(); }, FOLDER_DWELL_MS));
    return {};
  };
  const program = (be) => getBackendMeta(be).label, three = (its) => namedHere(its.top, state.data?.groups?.session);
  const convOf = (x) => `${x.be}:${x.key}`, opens = (x) => !!listedRow(app.sidebar, convOf(x));
  const folders = {
    said(key, metric, again, still) { const its = lookInto(key, metric, again, still); if (its.error) return [t('Could not load usage: {msg}', { msg: its.error })]; if (!its.top) return [t('Loading…')]; const most = three(its); return [t('Highest-usage conversations:'), ...most.map((x) => usedWords(x, t, program)), ...(most.some(opens) ? [t('Click to choose one to open')] : [])]; },
    press(key, metric, at, second = false) {
      if (second && !document.querySelector('.usage-folder-menu')) return;   // (put away while the answer was on its way)
      const its = lookInto(key, metric, () => folders.press(key, metric, at, true), second ? () => false : null), r = (state.data?.groups?.project || []).find((x) => x.key === key) || { key };
      const most = its.top ? three(its) : [], line = (x) => { const label = usedWords(x, t, program); return opens(x) ? { label, action: () => openChatOf(app, convOf(x), x.name || '') } : { label, off: t('Not in the current conversation list') }; };
      const lines = its.error ? [{ caption: t('Could not load usage: {msg}', { msg: its.error }) }] : !its.top ? [{ caption: t('Loading…') }] : [{ caption: most.some(opens) ? t('Highest-usage conversations, click one to open it:') : t('Highest-usage conversations:') }, ...most.map(line)];
      showContextMenu(at.x, at.y, [{ caption: r.name || r.key }, ...lines], 'context-menu', { extraClass: 'usage-folder-menu' });
    },
  };
  const currentPanels = () => {
    const saved = app.settings.get('usage.dashboard');
    return Array.isArray(saved) && saved.length ? saved : PRESETS().overview.panels;
  };

  // The FILTER half of every /api/usage-stats ask — a load and a pivot ask must
  // describe the same slice, or a panel's split would not add up to its rows.
  const filterQuery = () => {
    const qs = new URLSearchParams();
    if (state.range === 'custom') {
      if (!state.custom) qs.set('span', 'week');   // row B-6631 unit 4: DAYS, all whole: the hub knows which they are and where they begin and end
      else { if (state.custom.from) qs.set('fromDay', state.custom.from); if (state.custom.to) qs.set('toDay', state.custom.to); }
    } else {
      const r = RANGES.find(x => x.key === state.range);
      // B-360d unit 1 (law 4): a rolling preset asks from a QUARTER-HOUR boundary — the ledger's cells answer it with no row
      // read; the load's own `from` is kept so its pivots ask describes the SAME range (it was now − N days to the ms, twice)
      if (r && r.span) qs.set('span', r.span);
      else if (r && r.ms) qs.set('from', String(state.loadFrom != null && state.loadFromKey === state.range ? state.loadFrom : Math.floor((Date.now() - r.ms) / QUARTER_MS) * QUARTER_MS));
    }
    if (state.backend) qs.set('backend', state.backend);
    if (state.account) qs.set('account', state.account);
    if (state.device) qs.set('host', state.device);
    return qs;
  };

  /** the chips of accounts and devices: every one an answer of this window ever named */
  const noteOptions = () => {
    if (!state.account && state.data?.groups?.account) {
      // Union, not replace: switching to a narrower range must not drop chips
      // for accounts that simply have no data there. Host buckets are DEVICES,
      // not accounts — they live in the Device row (2.128.0).
      const have = new Map((state.acctOptions || []).map(r => [r.key, r]));
      for (const r of state.data.groups.account) if (r.type !== 'host') have.set(r.key, r);
      state.acctOptions = [...have.values()];
    }
    if (!state.device && state.data?.groups?.host) {
      const have = new Map((state.deviceOptions || []).map(r => [r.key, r]));
      for (const r of state.data.groups.host) have.set(r.key, r);
      state.deviceOptions = [...have.values()];
    }
  };

  winInfo._usageRange = (key) => { if (state.range === key || !alive()) return; state.range = key; load(); };
  const load = async () => {
    if (!alive()) return; // a closed window asks nothing (the re-ask, the harvest's reply, a late Retry)
    state.loading = true; state.gen++;
    const gen = state.gen, key = viewKey();
    if (state.dataKey !== key) state.data = null;   // B-cdad (5): another range / filter — its numbers are never drawn as this one's
    state.fill = null; state.notBack = null; state.waitStart = Date.now(); armTick();
    render();
    state.loadFrom = null;   // a load picks its own quarter-hour `from` (law 4), kept for this load's pivots asks
    const qs = filterQuery();
    if (qs.has('from') && state.range !== 'custom') { state.loadFrom = Number(qs.get('from')); state.loadFromKey = state.range; }
    if (state.attendedRetry) { state.attendedRetry = false; qs.set('retry', '1'); } // a person's Retry: the ledger's first load is tried now (never the unattended backoff)
    clearTimeout(state.reaskT); state.reaskT = null; own.rest();
    // B-f95d ②: the held pivots + the BOUNDED crosses the dashboard draws — never
    // a session/project cross nobody has scrolled to (the first paint asks for none)
    const eager = state.view === 'dash' ? panelPivots(currentPanels()).filter((k) => !unboundedPivot(k)) : [];
    const pivots = [...new Set([...state.held, ...eager])];
    if (pivots.length) qs.set('pivot', pivots.join(','));
    // fetchJson CANNOT throw (null on network failure, {error} bodies handed
    // back as data) — the old try/catch was dead code and a failed load fell
    // through to the "No usage recorded yet" empty state, i.e. a factual lie
    // that steered the user away from retrying. Keep the distinction.
    state.loadError = null;
    state.pivotErr = null; // this answer carries every held pivot — a failed ask before it is moot
    const fq = new URLSearchParams(qs); fq.delete('retry');   // B-cdad: the fill asks the same, whole
    qs.set('early', '1');   // B-cdad: THE FIRST ASK answers at once from what the hub holds, and says what it leaves out
    const { got, timedOut } = await askBounded('/api/usage-stats?' + qs.toString(), bounds.early);
    if (!alive()) return; // THE LISTENER LIFECYCLE: nothing a closed window awaited may arm, ask or draw — one loop per open window
    if (gen !== state.gen) return; // B-cdad: a later load (a range switch) owns the window now
    const ldg = ledgerLoadingOf(got); // ledger-boot-load follow-up: the ledger still LOADING is a state — its words, and the window asks again at its time
    state.ledgerLoading = ldg;
    if (ldg) { state.data = null; state.reaskT = setTimeout(() => { state.reaskT = null; if (alive() && state.ledgerLoading) load(); }, ldg.reaskInMs); }
    else if (timedOut) { state.data = null; state.notBack = { waitedMs: Date.now() - state.waitStart }; }   // B-cdad: said, with a Retry
    else if (!got || got.error) {
      state.data = null;
      state.loadError = got?.error || t('the server did not answer');
      showToast(t('Could not load usage: {msg}', { msg: state.loadError }), { type: 'error' });
    } else { state.data = got; state.dataKey = key; }
    noteOptions();
    state.loading = false; stopTick(); render();
    if (isEarlyPartial(state.data)) fill(gen, fq);   // B-cdad: the rest, by the window's second ask
  };
  // B-cdad: THE FILL — the same ask without `early`: the whole answer replaces the early one at once; past its bound, or refused, it is
  // SAID on the partial line (the early numbers stay, still marked partial) with a Retry that asks again
  const fill = async (gen, fq) => {
    state.fill = { at: Date.now() }; armTick();
    const { got, timedOut } = await askBounded('/api/usage-stats?' + fq.toString(), bounds.fill);
    if (!alive() || gen !== state.gen) return;
    stopTick();
    // …a split drawn meanwhile stays where the figures it was made of do (B-54e3); of older ones its panel asks again
    const stay = got && !got.error && state.data && JSON.stringify(got.totals) === JSON.stringify(state.data.totals) ? state.data.pivots : null;
    if (got && !got.error) { state.data = stay ? { ...got, pivots: { ...stay, ...(got.pivots || {}) } } : got; state.fill = state.pivotErr = null; noteOptions(); }   // a split refused alone meanwhile is asked again (r16491)
    else state.fill = { failed: timedOut ? 'timeout' : (got && got.error) || t('the server did not answer'), waitedMs: Date.now() - state.fill.at };
    render();
    walkAgain();   // a fill that failed beside a walk still out too: its line says that this window asks again by itself
  };
  // B-54e3 (主开发 r16052): WHILE A WALK STANDS the window asks again by itself, quietly — the figures it has stay drawn, repainted only when an
  // answer says something else; the first answer with every walk ended takes the line down. A load (a range, a filter, a Retry) takes over.
  // `again` = the walk this answer lacked: the hub starts no new one when it has ended meanwhile — else, on a disk where each walk outlasts the
  // wait, no answer is ever whole. What an answer SAYS = its totals, its prices and the lines under them
  const toldOf = (d) => JSON.stringify([d.walk ? [d.walk.stands || 0, d.walk.failed || 0] : null, d.totals, d.prices, ledgerNote(d, 0)]);   // 0: an answer's age is no news
  const walkAgain = () => { if (state.data?.walk) own.next(); else own.rest(); };
  const askOwn = async () => {
    if (!alive() || !state.data?.walk) return;
    const gen = state.gen;
    // every split drawn now is asked with the totals: none is ever kept older than they are (past the route's cap of eight its panel asks for it)
    const qs = filterQuery(), keys = [...new Set([...state.held, ...Object.keys(state.data.pivots || {})])].slice(0, 8);
    if (keys.length) qs.set('pivot', keys.join(',')); qs.set('again', String(state.data.walk.id || ''));
    const { got } = await askBounded('/api/usage-stats?' + qs.toString(), bounds.fill);
    if (!alive() || gen !== state.gen) return;
    if (got && !got.error && (state.fill || state.pivotErr || toldOf(got) !== toldOf(state.data))) { state.data = got; state.fill = state.pivotErr = null; noteOptions(); render(); }
    walkAgain();
  };
  const pageShown = () => own.shown();
  document.addEventListener('visibilitychange', pageShown);

  // ── B-f95d ②: a panel whose pivot the answer lacks shows a wait note and asks
  // for it the first time it is ON SCREEN (an IntersectionObserver on the page:
  // the window's scrolling body clips it, a minimized window never intersects).
  // One ask at a time, for every held pivot the answer lacks; an asked key the
  // server did not answer is filled empty, so a panel never asks twice.
  // …B-54e3 (主开发 r16419): but beside a walk that stands the fill waits for it, twenty seconds: figures that lack the newest usage ALONE get their split at once, of the same rows
  const lacksWalkAlone = (d) => !!d.walk && !(d.early && (Number.isFinite(d.early.olderBefore) || Number(d.early.rowsUnread) > 0));
  const askPivots = async () => {
    if (state.asking || state.loading || !state.data || state.pivotErr || (state.fill && !state.fill.failed && !lacksWalkAlone(state.data))) return; // B-cdad: a fill in flight carries every held pivot
    const missing = [...state.held].filter((k) => !state.data.pivots?.[k]).slice(0, 8); // the route's cap
    if (!missing.length) return;
    state.asking = true;
    const gen = state.gen, of = state.data, qs = filterQuery();
    qs.set('pivot', missing.join(','));
    qs.set('only', 'pivots');
    const got = await fetchJson('/api/usage-stats?' + qs.toString());
    state.asking = false;
    if (!alive()) return;
    if (gen !== state.gen) return; // a load went out meanwhile — it carries every held pivot
    if (of !== state.data) { render(); return; }   // B-54e3: the window's own ask brought newer totals meanwhile — this split is of the older ones: its panel asks again
    if (got?.zone && state.data.clock && got.zone !== state.data.clock.zone) { load(); return; }   // the zone was set anew since: a split of its days stands beside no figures of the old ones
    if (!got || got.error || !got.pivots) state.pivotErr = got?.error || t('the server did not answer');
    else state.data = { ...state.data, pivots: { ...(state.data.pivots || {}), ...Object.fromEntries(missing.map((k) => [k, got.pivots[k] || []])) } };
    render();
  };
  const onScreen = (el, go) => {
    if (typeof IntersectionObserver !== 'function') { queueMicrotask(go); return; }
    const io = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { io.disconnect(); go(); } });
    io.observe(el);
    state.seen.push(io);
  };
  let drawn = new Set(); // the pivots the current paint draws (held ones nobody draws any more are let go)
  /** true ⇒ `key` is in the answer, draw it; false ⇒ `el` got the wait note (or the ask's error + Retry) and asks once on screen. */
  const pivotHere = (key, el, { note = true } = {}) => {
    drawn.add(key);
    if (state.data?.pivots?.[key]) return true;
    if (note) {
      const box = document.createElement('div'); box.className = 'usage-note';
      box.textContent = state.pivotErr ? t('Could not load usage: {msg}', { msg: state.pivotErr }) : t('Loading…');
      if (state.pivotErr) {
        const again = document.createElement('button');
        again.className = 'usage-btn'; again.textContent = t('Retry'); again.style.marginLeft = '8px';
        again.onclick = () => { state.pivotErr = null; render(); };
        box.appendChild(again);
      }
      el.appendChild(box);
    }
    if (!state.pivotErr) onScreen(el, () => { state.held.add(key); askPivots(); });
    return false;
  };

  const render = () => {
    // B-54e3: nothing that comes by itself (an answer, a harvest, a reload) is drawn over the price editor somebody types in, or stands in a field of (主开发 r16419: the next
    // key would go nowhere): a paint builds it anew and drops
    // the typing. Its own buttons take the typing back first, the way back draws what came; a hold of the prices is said there all the same, and its end too
    if (state.view === 'pricing' && (state.pricingTyped || document.activeElement?.classList?.contains('usage-price-inp')) && !pricesHeldOf(state.data) && root.querySelector('.usage-price-inp')) return;
    // A repaint of the SAME view keeps the reader where they were: a pivot that
    // arrives because its panel was scrolled into view must not throw the window
    // back to the top (B-f95d ②). A view switch starts at the top.
    const was = root.querySelector('.usage-body');
    const keepTop = was && state.paintedView === state.view ? was.scrollTop : 0; if (state.view !== 'classic') state.back = false;
    state.paintedView = state.view;
    destroyCharts(root); // Chart.js instances must not outlive their canvases
    for (const io of state.seen.splice(0)) io.disconnect();
    root.innerHTML = '';
    root.appendChild(renderControls(app, state, load, render));
    // Remote ledger harvest failures: without this line a machine that has not
    // reported for days looks exactly like one that is up to date.
    if (state.harvestErrors?.length && state.view !== 'pricing') {
      const warn = document.createElement('div');
      warn.className = 'usage-warn';
      const nameOf = (id) => (state.deviceOptions || []).find(r => r.key === id)?.name || id;
      warn.textContent = state.harvestErrors
        .map(h => (h.notLooked ? `${nameOf(h.id)} — ${notLookedWords()}` : t('{host}: ledger harvest failing ({msg}) — its usage below is last-known, not current', { host: nameOf(h.id), msg: h.error })))
        .join(' · ');
      root.appendChild(warn);
    }
    if (state.harvestUnread?.length && state.view !== 'pricing') {
      const box = document.createElement('div'); box.className = 'usage-warn usage-harvest-unread';
      for (const h of state.harvestUnread) {
        const row = document.createElement('div'); row.textContent = harvestUnreadWords(h, { t, host: (state.deviceOptions || []).find((r) => r.key === h.id)?.name || h.id, stamp: (ms) => stampAt(ms, { words: true }) }); box.appendChild(row);
      }
      root.appendChild(box);
    }
    // r3145 unit 2: the person's prices HELD (the costs say «prices not known») or started again from the defaults after torn bytes —
    // said once, in place, at the window's head (the editor's view too)
    PRICES_HELD = pricesHeldOf(state.data);
    PARTIAL_PAINT = isEarlyPartial(state.data);
    { const pf = state.data && state.data.prices; const said = pf && pf.held ? heldWordsOf({ code: 'prices_unread' }) : pf && pf.torn ? pricesTornWords(pf.torn, t) : null;
      if (said) { const w = document.createElement('div'); w.className = 'usage-warn usage-prices-held'; w.textContent = said; root.appendChild(w); } }
    const body = document.createElement('div'); body.className = 'usage-body';
    root.appendChild(body);
    if (keepTop) queueMicrotask(() => { body.scrollTop = keepTop; }); // once this paint has filled it
    if (state.view === 'pricing') { body.appendChild(renderPricingEditor(state, render, load)); return; }
    if (state.ledgerLoading && !state.data) { // ledger-boot-load follow-up: a state, not a failure — no toast; the Retry is a person's (attended)
      const box = document.createElement('div'); box.className = 'usage-empty usage-ledger-loading';
      box.textContent = t(state.ledgerLoading.words, state.ledgerLoading.vars);
      const again = document.createElement('button'); again.className = 'usage-btn'; again.textContent = t('Retry'); again.style.marginLeft = '8px';
      again.onclick = () => { state.attendedRetry = true; load(); };
      box.appendChild(again); body.appendChild(box); return;
    }
    if (state.loading && !state.data) { body.innerHTML = `<div class="usage-empty usage-wait-said">${escHtml(waitWords())}</div>`; return; }   // B-cdad: the waited time after three seconds
    if (state.notBack && !state.data) { // B-cdad: the first ask did not come back inside its bound — said, with a person's Retry
      const box = document.createElement('div'); box.className = 'usage-empty usage-not-back';
      box.textContent = t('The usage did not come back in {n} s', { n: Math.round(state.notBack.waitedMs / 1000) });
      const again = document.createElement('button'); again.className = 'usage-btn'; again.textContent = t('Retry'); again.style.marginLeft = '8px';
      again.onclick = () => { state.attendedRetry = true; load(); };
      box.appendChild(again); body.appendChild(box); return;
    }
    // A FAILED load is not an empty ledger — say so and offer the retry
    if (state.loadError && !state.data) {
      const box = document.createElement('div');
      box.className = 'usage-empty';
      box.textContent = t('Could not load usage: {msg}', { msg: state.loadError });
      const again = document.createElement('button');
      again.className = 'usage-btn'; again.textContent = t('Retry');
      again.style.marginLeft = '8px';
      again.onclick = () => { state.attendedRetry = true; load(); }; // a person's press
      box.appendChild(again);
      body.appendChild(box);
      return;
    }
    const d = state.data; calledAsListed(app, d && d.groups);
    if (!d || !d.totals || (!d.totals.requests && !isEarlyPartial(d))) { // B-cdad: an early answer with nothing read yet is no «no usage»
      body.innerHTML = `<div class="usage-empty">${t('No usage recorded yet for this range. Run some sessions, then re-open this window.')}</div>`;
      return;
    }
    body.appendChild(renderTiles(d, (key) => overageState(app._accountUsage?.[key]).mode));
    const ledgerNote = ledgerNoteEl(document, d, t, Date.now(), { fill: state.fill, sayMs: bounds.say, stamp: (ms) => stampAt(ms, { words: true }) });   // B-cdad: a date in a sentence, page-time's one formatter
    if (ledgerNote) body.appendChild(ledgerNote);
    if (state.fill && state.fill.failed && ledgerNote) { // B-cdad: the rest did not come back — a person's Retry asks again
      const again = document.createElement('button'); again.className = 'usage-btn usage-fill-retry'; again.textContent = t('Retry'); again.style.marginLeft = '8px';
      again.onclick = () => { state.attendedRetry = true; load(); };
      (ledgerNote.querySelector('.usage-ledger-note-fill-failed') || ledgerNote).appendChild(again);
    }
    drawn = new Set();
    if (state.view === 'classic') {
      // The pre-2.96 fixed layout, kept as an escape hatch.
      body.appendChild(renderTrend(d, state));
      body.appendChild(sectionGrid([
        // FIRST in the cost section: who spent it — the conversation itself,
        // its subagents, or its workflow agents (2026-09-10).
        renderOrigin(d, state),
        renderBilling(d),
        renderGroup(t('By account'), d.groups.account, state, { badge: true }),
        // Pooled pseudo-accounts (#4): the total that flowed THROUGH each pool.
        // acct already bills to the pool's real target, so this NEVER double-
        // counts the global sum — it's a separate lens. Hidden when unused.
        ((d.groups.pool || []).length ? renderGroup(t('By pool'), d.groups.pool, state, { badge: true }) : null),
        renderGroup(t('By model'), d.groups.model, state, { beIcon: true }),
        renderCache(d),
        // The parent project's cwd since 2026-09-10 (an agent's own worktree is
        // no longer its own project row); the origin split rides the tooltip.
        // (the split joins the hover once the section has been on screen — B-f95d ②)
        withPivot('project:origin', renderGroup(t('By project'), d.groups.project, state, { path: true, folders, originSplit: pivotMap(d, 'project:origin') })),
        renderGroup(t('By mode'), d.groups.mode, state, { small: true }),
        renderHours(d, state.metric),
        renderWeekdays(d, state.metric),
        renderSessions(d, state, { limit: 12, pivotHere }),
      ].filter(Boolean)));
    } else {
      // Configurable dashboard (2.96.0): panels persist in settings and sync
      // across clients like everything else.
      const panels = currentPanels();
      renderDashboard(body, d, panels, {
        onChange: (next) => {
          app.settings.set('usage.dashboard', next);
          // An edit that introduces a NEW 2-D cross (splitBy) draws its wait
          // note and asks for that pivot alone once on screen (B-f95d ②) — a
          // repaint, never a reload of everything else.
          render();
        },
        partial: isEarlyPartial(d),   // B-cdad: «so far» on every panel of an early answer
        teams: { open: state.open, asked: state.asked, go: toTeam, unname, folders },
        pivotHere,
      });
    }
    body.appendChild(renderFooter(d));
    if (state.asked) { const row = [...body.querySelectorAll('[data-team]')].find((el) => el.dataset.team === state.asked), to = row || body.querySelector('.usage-sec-session'); if (to) queueMicrotask(() => to.scrollIntoView({ block: row ? 'center' : 'start' })); if (row) state.asked = null; }   // (its table waits for its split until it is on screen: then the next paint has the row)
    for (const k of [...state.held]) if (!drawn.has(k)) state.held.delete(k);
  };
  const withPivot = (key, sec) => { pivotHere(key, sec, { note: false }); return sec; };

  const prevClose = winInfo.onClose;
  winInfo.onClose = () => { closed = true; clearTimeout(state.reaskT); own.rest(); document.removeEventListener('visibilitychange', pageShown); stopTick(); state.reaskT = null; state.ledgerLoading = null; destroyCharts(root); for (const io of state.seen.splice(0)) io.disconnect(); prevClose?.(); };
  winInfo._reloadUsage = load;
  // r3837 (1): THE PAGE FOLLOWS THE PRICES' HOLD. The held sentence says VibeSpace reads them again by itself: when the family's
  // list (the hub's `held-lists`) says the prices' hold started or ended and this window's answer says otherwise, it loads again
  // (an open editor too: its held branch, or the person's table back)
  { const offHeld = onHeldLists((rows) => { if (closed || !state.data) return; if (pricesHeldInLists(rows) !== pricesHeldOf(state.data)) load(); });
    const prevClose2 = winInfo.onClose; winInfo.onClose = () => { offHeld(); prevClose2?.(); }; }
  load();
  // Remote hosts (2.127.0): kick an incremental ledger harvest over ssh on
  // window open (server-throttled 15min/host); reload once if it added events
  // so the host buckets/chips appear without a manual refresh.
  const harvest = () => { const byItself = asksByItself(winInfo, app); return fetchJson('/api/usage-stats/harvest-hosts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', byItself }).then((r) => {   // row B-0577: the window a layout laid again walks its machines as nobody's press
    if (!alive()) return; // the harvest answered after the close: no load, no paint
    // …and a machine that did not let VibeSpace look by itself is walked again when the window is its person's
    Object.values(r?.hosts || {}).find((x) => owesAsk(winInfo, { byItself, answer: x, what: 'harvest', again: harvest }));
    // Per-host {error} entries used to be discarded: a machine whose harvest
    // had been failing for days still showed its OLD events under the Device
    // filter with nothing marking them stale — the user read them as current.
    state.harvestErrors = Object.entries(r?.hosts || {})
      .filter(([, x]) => x?.error)
      .map(([id, x]) => ({ id, error: x.error, notLooked: byItself && refusedByName(x) }));
    state.harvestUnread = Object.entries(r?.hosts || {}).filter(([, x]) => x?.unread && !x.error).map(([id, x]) => ({ id, ...x.unread }));
    const added = Object.values(r?.hosts || {}).reduce((s, x) => s + (x?.added || 0), 0);
    if (added) load();
    else if (state.harvestErrors.length || state.harvestUnread.length || warned) render();
    warned = state.harvestErrors.length > 0 || state.harvestUnread.length > 0;
  }).catch(() => {}); };
  let warned = false;   // a line of an earlier harvest stands: the next answer draws even with nothing to say
  harvest();
  return winInfo;
}

/** the two days «Custom…» shows: a person's own, else those of the answer it stands on (the hub's last seven, today among them) */
const customDays = (state) => state.custom || (state.data?.clock?.days?.from ? state.data.clock.days : { from: '', to: '' });
function renderControls(app, state, load, rerender) {
  const bar = document.createElement('div'); bar.className = 'usage-controls';
  const toPanels = () => { const back = document.createElement('button'); back.className = 'usage-btn usage-back'; back.textContent = '← ' + t('Back to dashboard'); back.onclick = () => { state.view = 'dash'; state.back = false; load(); }; return back; };   // (load: a bounded split of a panel rides it)
  if (state.view === 'classic' && state.back) bar.appendChild(toPanels());
  if (state.view === 'pricing') {
    const back = document.createElement('button'); back.className = 'usage-btn'; back.textContent = '← ' + t('Back to dashboard');
    back.onclick = () => { state.view = 'dash'; rerender(); };
    const title = document.createElement('div'); title.className = 'usage-ctl-label'; title.style.fontSize = '13px'; title.textContent = t('Pricing (per model + per account)');
    bar.append(back, title);
    return bar;
  }
  const seg = (items, cur, onPick) => {
    const wrap = document.createElement('div'); wrap.className = 'usage-seg';
    for (const it of items) {
      const b = document.createElement('button');
      b.className = 'usage-seg-btn' + (it.key === cur ? ' on' : '');
      const label = typeof it.label === 'function' ? it.label() : it.label;
      if (it.iconHtml) b.innerHTML = it.iconHtml + escHtml(label);
      else b.textContent = label;
      if (it.tip) b.title = it.tip;
      b.onclick = () => onPick(it.key);
      wrap.appendChild(b);
    }
    return wrap;
  };
  bar.appendChild(labelled(t('Range'), seg(RANGES, state.range, k => { state.range = k; load(); })));
  if (state.range === 'custom') {
    const dates = document.createElement('div'); dates.className = 'usage-seg usage-dates';
    const mk = (val, on) => {
      const i = document.createElement('input'); i.type = 'date'; i.className = 'usage-date';
      i.value = val;
      i.onchange = () => { if (i.value >= '1970') { on(i.value); load(); } };   // (a year being typed is 0002, 0020, 0202 first: no day anybody means)
      return i;
    };
    const arrow = document.createElement('span'); arrow.className = 'usage-ctl-label'; arrow.textContent = '→';
    const two = customDays(state), pick = (part) => { state.custom = { ...two, ...part }; };
    dates.append(mk(two.from, v => pick({ from: v })), arrow, mk(two.to, v => pick({ to: v })));
    bar.appendChild(dates);
  }
  bar.appendChild(labelled(t('Backend'), seg([
    { key: '', label: t('All') }, { key: 'claude', label: 'Claude', iconHtml: beIc('claude') }, { key: 'codex', label: 'Codex', iconHtml: beIc('codex') },
  ], state.backend, k => {
    state.backend = k;
    // A selected account from the OTHER backend makes the filtered view
    // permanently empty — drop it (mixed comma keys checked per key).
    if (k && state.account) {
      const rows = state.acctOptions || [];
      const ok = state.account.split(',').every(key => {
        const r = rows.find(x => x.key === key);
        return r ? bucketBe(r) === k : true;
      });
      if (!ok) state.account = '';
    }
    load();
  })));
  // Device filter (2.128.0): '' all · local · each remote host — a TOP-LEVEL
  // gate over the whole view (hosts are devices, not accounts). Only rendered
  // once a remote device has data.
  const devRows = (state.deviceOptions || []).filter(r => r.key !== 'local');
  if (devRows.length) {
    const dopts = [
      { key: '', label: t('All') },
      { key: 'local', label: app._selfName || t('This machine') },
      ...devRows.map(r => ({ key: r.key, label: r.name || r.key })),
    ];
    bar.appendChild(labelled(t('Device'), seg(dopts, state.device, k => {
      state.device = k;
      // account filters are local identities — meaningless under a remote device
      if (k && k !== 'local' && state.account) state.account = '';
      load();
    })));
  }
  // Account filter — one chip per ledger bucket, each with its vendor logo.
  // Backend-scoped: with Backend=Codex only codex identities show (and vice
  // versa). The two CLIs' machine logins are separate buckets ('__global__'
  // claude, '__global_codex__' codex); when a machine login IS a named account
  // (email link), the two buckets render as ONE chip whose filter spans both
  // (comma key), mirroring the pies' dedupe.
  let acctRows = state.acctOptions || [];
  if (state.device && state.device !== 'local') acctRows = []; // remote device = its own login, no local accounts
  if (state.backend) acctRows = acctRows.filter(r => bucketBe(r) === state.backend);
  if (acctRows.length > 1) {
    const GLOBALS = [
      { key: '__global__', label: t('Claude CLI login'), link: app._usageGlobal },
      { key: '__global_codex__', label: t('Codex CLI login'), link: app._usageCodexGlobal },
    ];
    const isGlobalKey = (k) => GLOBALS.some(G => G.key === k);
    const opts = [{ key: '', label: t('All') }];
    const mergedGlobals = new Set();
    for (const r of acctRows) {
      if (isGlobalKey(r.key)) continue;
      const g = GLOBALS.find(G => G.link?.accountId === r.key && acctRows.some(x => x.key === G.key));
      if (g) {
        mergedGlobals.add(g.key);
        opts.push({ key: `${r.key},${g.key}`, label: (r.name || r.key) + ' ✦', iconHtml: beIc(bucketBe(r)), tip: t('Same account as the machine CLI login — includes its (unattributed) usage too') });
      } else {
        opts.push({ key: r.key, label: r.name || r.key, iconHtml: beIc(bucketBe(r)), tip: r.deleted ? t('Account was removed from VibeSpace — history kept') : (tailOf(r.key) ? `…${tailOf(r.key)}` : '') });   // B-ba7d: the person's read, never the usage row
      }
    }
    for (const G of GLOBALS) {
      if (mergedGlobals.has(G.key)) continue;
      if (acctRows.some(r => r.key === G.key)) opts.push({ key: G.key, label: G.label, iconHtml: beIc(bucketBe({ key: G.key })), tip: t('Sessions that ran on the machine’s own login (no VibeSpace account selected)') });
    }
    bar.appendChild(labelled(t('Account'), seg(opts, state.account, k => { state.account = k; load(); })));
  }
  bar.appendChild(labelled(t('Bars show'), seg([
    { key: 'cost', label: t('At API prices') }, { key: 'totalTokens', label: t('Tokens') },
  ], state.metric, k => { state.metric = k; load(); })));
  const spacer = document.createElement('div'); spacer.style.flex = '1'; bar.appendChild(spacer);
  // Dashboard controls (2.96.0): preset templates + classic-layout escape hatch
  const dashBtn = document.createElement('button'); dashBtn.className = 'usage-btn';
  dashBtn.textContent = state.view === 'classic' ? t('Classic view') : t('Panels…');
  dashBtn.onclick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const presets = PRESETS();
    showContextMenu(r.left, r.bottom + 4, [
      ...Object.entries(presets).map(([key, p]) => ({
        label: t('Preset: {name}', { name: p.label }),
        // load(), not rerender(): a preset can carry bounded split-series
        // crosses that ride the load (accounts preset does); its session /
        // project crosses still wait until their panel is on screen (B-f95d ②).
        action: () => { app.settings.set('usage.dashboard', p.panels); state.view = 'dash'; load(); },
      })),
      { label: state.view === 'classic' ? t('Switch to panel dashboard') : t('Switch to classic layout'),
        action: () => { state.view = state.view === 'classic' ? 'dash' : 'classic'; rerender(); } },
    ]);
  };
  const priceBtn = document.createElement('button'); priceBtn.className = 'usage-btn'; priceBtn.textContent = t('Pricing…');
  priceBtn.title = t('Edit per-model rates and per-account discounts');
  priceBtn.onclick = () => { state.view = 'pricing'; state.pricingTyped = false; rerender(); };
  const csv = document.createElement('button'); csv.className = 'usage-btn usage-export'; csv.textContent = t('Export CSV');
  csv.onclick = () => exportCsv(state.data);
  // B-cdad: an early answer's partial totals are never written to a file as the whole — the export waits for the rest
  if (exportOf(state.data) === 'wait') { csv.disabled = true; const s = soonerOf(state.data, (ms) => stampAt(ms, { words: true })); csv.title = s ? t(s.words, s.vars) : t('The export waits until the rest is read'); }
  // B-41bc: …unless the rest does not come (a disk that does not answer, or refuses): the file is made, and says so on every row
  else if (exportOf(state.data) === 'partial') { csv.textContent = t('Export CSV (partial)'); csv.title = t('The file is made without the newest usage, and every row of it says so'); }
  const refresh = document.createElement('button'); refresh.className = 'usage-btn'; refresh.textContent = t('Refresh');
  refresh.onclick = load;
  bar.append(dashBtn, priceBtn, csv, refresh);
  return bar;
}

// Per-model rates + per-account discount/override editor. Saves via PATCH to
// /api/usage-stats/pricing (merges), then reloads the dashboard so costs update.
function renderPricingEditor(state, rerender, reload) {
  const wrap = document.createElement('div'); wrap.className = 'usage-pricing';
  // r3748 must 2: while the person's prices are HELD the answer's table is VibeSpace's defaults — the editor shows NO table as theirs
  // (no rates, no inputs, no Save): the hold's words in its place, and the way back (a save would be refused by name anyway)
  if (pricesHeldOf(state.data)) {
    const n = document.createElement('div'); n.className = 'usage-note usage-prices-held'; n.textContent = heldWordsOf({ code: 'prices_unread' }); wrap.appendChild(n);
    // r3837: the editor was open with the person's typing when the hold became known (a start brought it): said, never dropped in silence
    if (state.pricingTyped) { const lost = document.createElement('div'); lost.className = 'usage-note usage-prices-typed'; lost.textContent = t('What you typed in the editor was not saved — set your prices again once they read.'); wrap.appendChild(lost); }
    const back = document.createElement('button'); back.className = 'usage-btn'; back.textContent = t('Cancel');
    back.onclick = () => { state.pricingTyped = false; state.view = 'dash'; rerender(); };
    const actions = document.createElement('div'); actions.className = 'usage-pricing-actions'; actions.appendChild(back); wrap.appendChild(actions);
    return wrap;
  }
  const pricing = (state.data && state.data.pricing) || { tiers: {}, accounts: {} };
  state.pricingTyped = false;   // B-54e3 (主开发 r16419): these fields are new, nothing is typed in them (a hold that ended left the mark, and no paint came through it any more)
  wrap.addEventListener('input', () => { state.pricingTyped = true; });   // r3837: the person typed here (the held branch says it if a hold lands first)
  // Accounts from the UNFILTERED union — the editor must list every account,
  // not just whatever the currently-active backend/account filter left visible
  // (a codex-filtered dashboard used to shrink this to one row).
  const accounts = (state.acctOptions || (state.data?.groups?.account) || []).filter(a => a.key !== '__global__' && a.key !== '__global_codex__' && !(a.type === 'host' && a.key.includes('.')));   // (a paired machine is ONE row here, whichever of its programs ran: a price is looked up by the machine's id)
  const TIERS = Object.keys(pricing.tiers || {}).filter(k => k !== '_default');
  const FIELDS = [['input', t('Input')], ['output', t('Output')], ['cacheWrite5m', t('Cache write 5m')], ['cacheWrite1h', t('Cache write 1h')], ['cacheRead', t('Cache read')]];
  const edited = { tiers: {}, accounts: {} };
  // ONE working copy per account (B-d578 P1-b follow): the discount field and «Add a price» (that provider account's own
  // rows) edit the same object, so neither drops the other's typing; Save sends it whole (null when nothing is left)
  const acctWork = new Map();
  const workOf = (id) => { if (!acctWork.has(id)) { const c = pricing.accounts?.[id] || {}; acctWork.set(id, { ...c, ...(c.tiers ? { tiers: { ...c.tiers } } : {}) }); } return acctWork.get(id); };

  const note = document.createElement('div'); note.className = 'usage-note';
  note.innerHTML = escHtml(t('USD per million tokens. Default rates apply to every account (a subscription is not billed by them: they only say what its tokens come to at API prices). Give an API-key account a discount % or its own rates — different keys really do bill differently.'));
  wrap.appendChild(note);

  // Default per-model rates
  const tsec = document.createElement('div'); tsec.className = 'usage-section';
  tsec.innerHTML = `<div class="usage-section-title">${t('Default rates ($ / Mtok)')}</div>`;
  const tbl = document.createElement('table'); tbl.className = 'usage-price-tbl';
  // every row says where its price came from (lane cli-update-needs-nothing, law 2): VibeSpace's table · the installed
  // Claude Code's own catalog (never written to pricing.json until you edit it) · you
  tbl.innerHTML = `<tr><th>${t('Model')}</th>${FIELDS.map(f => `<th>${f[1]}</th>`).join('')}<th>${t('Source')}</th></tr>`;
  for (const tier of TIERS) {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${tier}</td>`;
    for (const [fk] of FIELDS) {
      const td = document.createElement('td');
      const inp = document.createElement('input'); inp.type = 'number'; inp.step = '0.01'; inp.className = 'usage-price-inp';
      inp.value = (pricing.tiers?.[tier]?.[fk] ?? '');
      inp.oninput = () => { (edited.tiers[tier] = edited.tiers[tier] || { ...(pricing.tiers?.[tier] || {}) })[fk] = parseFloat(inp.value) || 0; };
      td.appendChild(inp); row.appendChild(td);
    }
    const src = pricing.sources?.[tier], std = document.createElement('td');
    std.className = 'usage-price-src';
    std.textContent = !src ? '' : src.from === 'catalog' ? t('From Claude Code {v}', { v: src.cli || '?' }) : src.from === 'you' ? t('Entered by you') : t("VibeSpace's table");
    row.appendChild(std);
    tbl.appendChild(row);
  }
  const scroll = document.createElement('div'); scroll.className = 'usage-price-scroll'; scroll.appendChild(tbl); // the table scrolls sideways on a phone (390 px): every column reachable
  tsec.appendChild(scroll); wrap.appendChild(tsec);

  // ADD A PRICE (lane lg-providers, B-d578 P1-b + its follow, r1131): a third-party provider's model that no row matches has
  // NO price — its tokens are counted, every total leaves them out and says so. Its row is written as THAT PROVIDER ACCOUNT'S
  // OWN (`accounts[<pv id>].tiers[<key>]`, the key = the model id lower-cased — the matcher's own spelling), so it prices that
  // provider's model and never the same id on another account; it re-prices that model's PAST usage too (costs are computed
  // when read). A row is written only with ALL FIVE rates, each a plain number from 0 up to the ceiling (a blank is not a 0,
  // a slip of the hand is no price: the route refuses the same — src/catalog-pricing.js rateErrors); a row that would also
  // price another unpriced model of the same provider says so, and Save refuses it while that model has no row of its own.
  const unpriced = unpricedModels(state.data).filter(m => !Object.prototype.hasOwnProperty.call(pricing.accounts?.[m.acct]?.tiers || {}, m.key));
  const addRows = new Map();   // key + acct → {model, acct, key, inputs, also, bad}
  const acctName = (id) => ((state.data?.groups?.account || []).find(r => r.key === id) || {}).name || id;
  if (unpriced.length) {
    const usec = document.createElement('div'); usec.className = 'usage-section usage-add-price';
    usec.innerHTML = `<div class="usage-section-title">${escHtml(t('Add a price — models with no price row'))}</div>`;
    const unote = document.createElement('div'); unote.className = 'usage-note';
    unote.textContent = t('These models of a third-party provider match no row, so what their tokens come to is unknown and every total leaves them out. Enter that provider\'s own rates (USD per million tokens): the row is that provider\'s only — the same model on another account keeps its own price — and it re-prices this model\'s past usage too, since the prices are applied each time the usage is read.');
    usec.appendChild(unote);
    const utbl = document.createElement('table'); utbl.className = 'usage-price-tbl';
    utbl.innerHTML = `<tr><th>${escHtml(t('Model'))}</th>${FIELDS.map(f => `<th>${escHtml(f[1])}</th>`).join('')}<th>${escHtml(t('Tokens'))}</th></tr>`;
    const SHOWN = 20;
    const recsOf = (acct) => [...addRows.values()].filter(r => r.acct === acct);
    for (const m of unpriced.slice(0, SHOWN)) {
      const id = m.key + '\n' + m.acct;
      const row = document.createElement('tr'); row.dataset.priceKey = m.key; row.dataset.priceAccount = m.acct;
      const name = document.createElement('td'); name.textContent = m.model;
      const who = document.createElement('div'); who.className = 'usage-note'; who.textContent = acctName(m.acct);
      const also = document.createElement('div'); also.className = 'usage-note usage-unpriced-note'; also.hidden = true;
      name.append(who, also); row.appendChild(name);
      const rec = { model: m.model, acct: m.acct, key: m.key, inputs: [], also: [], bad: null };
      addRows.set(id, rec);
      rec.sync = () => {
        const typed = rec.inputs.filter(([, el]) => el.value !== '');
        rec.bad = typed.map(([, el]) => ({ v: el.value, why: rateProblem(el.value) })).find(x => x.why) || null;
        const w = typed.length ? workOf(m.acct) : acctWork.get(m.acct);   // an untouched row makes no working copy
        if (w && typed.length === rec.inputs.length && !rec.bad) (w.tiers || (w.tiers = {}))[m.key] = Object.fromEntries(rec.inputs.map(([fk, el]) => [fk, Number(el.value)]));
        else if (w && w.tiers) delete w.tiers[m.key];
        // which other unpriced models of THIS provider the row would price too (said under its name while anything is typed)
        const mine = recsOf(m.acct);
        rec.also = typed.length ? alsoPrices(m.key, mine.map(r => r.model), Object.keys(pricing.accounts?.[m.acct]?.tiers || {}), mine.filter(r => r !== rec && r.inputs.some(([, el]) => el.value !== '')).map(r => r.key)) : [];
        also.hidden = !rec.also.length;
        also.textContent = rec.also.length ? t('This row also prices: {models}', { models: rec.also.join(', ') }) : '';
      };
      for (const [fk, fl] of FIELDS) {
        const td = document.createElement('td');
        const inp = document.createElement('input'); inp.type = 'number'; inp.step = '0.01'; inp.min = '0'; inp.max = '999.99'; inp.className = 'usage-price-inp'; inp.placeholder = '?';
        inp.setAttribute('aria-label', `${m.model} — ${fl}`);
        inp.oninput = () => { for (const r2 of addRows.values()) r2.sync(); };
        rec.inputs.push([fk, inp]);
        td.appendChild(inp); row.appendChild(td);
      }
      const tok = document.createElement('td'); tok.className = 'usage-price-src'; tok.textContent = m.tokens == null ? '—' : fmtNum(m.tokens); row.appendChild(tok);
      utbl.appendChild(row);
    }
    const uscroll = document.createElement('div'); uscroll.className = 'usage-price-scroll'; uscroll.appendChild(utbl);
    usec.appendChild(uscroll);
    if (unpriced.length > SHOWN) { const more = document.createElement('div'); more.className = 'usage-note'; more.textContent = t('…and {n} more models with no price row — add these first, the rest show next', { n: unpriced.length - SHOWN }); usec.appendChild(more); }
    wrap.appendChild(usec);
  }

  // Per-account discount / override
  const asec = document.createElement('div'); asec.className = 'usage-section';
  asec.innerHTML = `<div class="usage-section-title">${t('Per-account discount')}</div>`;
  if (!accounts.length) { asec.appendChild(emptyLine()); }
  for (const a of accounts) {
    const cur = pricing.accounts?.[a.key] || {};
    const row = document.createElement('div'); row.className = 'usage-bar-row';
    const badge = beIc(bucketBe(a)) + (a.type ? typeBadge(a.type, a.deleted) : '');
    const discPct = typeof cur.discount === 'number' ? Math.round(cur.discount * 100) : '';
    row.innerHTML = `<span class="usage-bar-label">${badge}${escHtml(a.name || a.key)}</span>`;
    const ctrl = document.createElement('span'); ctrl.style.cssText = 'display:flex;align-items:center;gap:6px;grid-column:2/4';
    const inp = document.createElement('input'); inp.type = 'number'; inp.min = '0'; inp.max = '99'; inp.step = '1'; inp.className = 'usage-price-inp'; inp.style.width = '64px'; inp.value = discPct; inp.placeholder = '0';
    const suffix = document.createElement('span'); suffix.className = 'usage-note'; suffix.style.margin = '0';
    suffix.textContent = a.type === 'provider' ? t('% off (applies once the model has a price)') : t('% off (subscriptions ignore this)');   // B-d578 P1-b: a part off an unknown price is unknown
    inp.oninput = () => {
      const v = parseFloat(inp.value);
      // the account's OTHER settings (its own rows — a provider's, «Add a price») are kept: the discount is one field of the
      // account's ONE working copy (B-d578 P1-b + follow); Save sends it whole, null when nothing is left
      const w = workOf(a.key);
      if (Number.isFinite(v) && v > 0) w.discount = Math.min(0.99, v / 100); else delete w.discount;
    };
    ctrl.append(inp, suffix); row.appendChild(ctrl); asec.appendChild(row);
  }
  wrap.appendChild(asec);

  const actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:8px;padding:6px 0';
  const save = document.createElement('button'); save.className = 'usage-btn'; save.textContent = t('Save prices');
  save.onclick = async () => {
    // B-d578 P1-b: a half-typed «Add a price» row, or one that would price ANOTHER unpriced model with no row of its own,
    // is refused by name — the editor stays, the typing kept
    for (const rec of addRows.values()) {
      const typed = rec.inputs.filter(([, el]) => el.value !== '').length;
      if (rec.bad) { showToast(t('Add a price for {model}: «{value}» is not a rate — enter a number from 0 up to {max} (USD per million tokens)', { model: rec.model, value: rec.bad.v, max: 999.99 }), { type: 'error' }); return; }
      if (typed && typed < rec.inputs.length) { showToast(t('Add a price for {model}: enter all five rates — type 0 where the provider charges nothing', { model: rec.model }), { type: 'error' }); return; }
      const orphan = typed ? rec.also.filter(o => { const r2 = addRows.get(priceKeyOf(o) + '\n' + rec.acct); return r2 && !r2.inputs.every(([, el]) => el.value !== ''); }) : [];
      if (orphan.length) { showToast(t('The row for {model} would also price {models} — give each its own row (the same rates are fine)', { model: rec.model, models: orphan.join(', ') }), { type: 'error' }); return; }
    }
    for (const [id, w] of acctWork) { if (w.tiers && !Object.keys(w.tiers).length) delete w.tiers; edited.accounts[id] = Object.keys(w).length ? w : null; }
    save.disabled = true;
    const patch = {};
    if (Object.keys(edited.tiers).length) patch.tiers = edited.tiers;
    if (Object.keys(edited.accounts).length) patch.accounts = edited.accounts;
    // fetchJson never throws — the old catch could not fire, so a failed save
    // toasted "Prices saved", left the editor, and DISCARDED the edit buffer:
    // false success plus silent loss of the user's typing. Check the result
    // and stay in the editor (the inputs still hold the edits) on failure.
    const r = await fetchJson('/api/usage-stats/pricing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    if (!r || r.error) {
      showToast(t('Prices not saved: {msg}', { msg: r && r.code === 'prices_unread' ? heldWordsOf(r) : (r?.error || t('the server did not answer')) }), { type: 'error' });   // r3748 should: the held code in the page's words (zh, ja)
      save.disabled = false;
      return;
    }
    showToast(t('Prices saved'));
    state.pricingTyped = false;
    state.view = 'dash';
    reload(); // re-fetch so costs reflect the new prices
  };
  const cancel = document.createElement('button'); cancel.className = 'usage-btn'; cancel.textContent = t('Cancel');
  cancel.onclick = () => { state.pricingTyped = false; state.view = 'dash'; rerender(); };
  actions.append(save, cancel);
  wrap.appendChild(actions);
  return wrap;
}
function labelled(label, el) {
  const w = document.createElement('div'); w.className = 'usage-ctl';
  const l = document.createElement('span'); l.className = 'usage-ctl-label'; l.textContent = label;
  w.append(l, el); return w;
}

// WHAT WAS PAID, BESIDE WHAT IT WOULD COME TO (the person's word of 2027-01-01): the API keys' and the providers' rows added (paidOf), or
// what can be said without one — never «$0.00», and never «nothing was paid», which the ledger cannot know
function paidWords(d, modeOf) {
  const { row, beyond } = paidOf(d, modeOf), past = beyond ? t('Perhaps billed past a used-up plan') : null, counts = t('API keys and third-party providers alone');
  if (!row) return { words: true, value: past || t('No other payment seen'), sub: past ? t('whether, and how much, cannot be seen here') : counts };   // (two of six readers: «API keys … alone» under a sentence about a plan does not fit)
  return { value: !PRICES_HELD && !row.unpricedRequests && row.cost < 0.005 ? t('less than {usd}', { usd: '$0.01' }) : fmtRowCost(row), sub: [counts, costOfRow(row).short, past].filter(Boolean).join(' · ') };
}

function renderTiles(d, modeOf) {
  const T = d.totals, paid = paidWords(d, modeOf);
  const wrap = document.createElement('div'); wrap.className = 'usage-tiles';
  const part = isEarlyPartial(d) ? `<div class="usage-tile-p">${escHtml(t('so far'))}</div>` : '';   // B-cdad: under each total an early answer shortens
  const tile = (label, value, sub, cls) => `<div class="usage-tile${cls ? ' ' + cls : ''}"><div class="usage-tile-v">${value}</div>${part}<div class="usage-tile-l">${label}</div>${sub ? `<div class="usage-tile-s">${sub}</div>` : ''}</div>`;
  // Codex rollouts don't report cache-write token counts at all — when the view
  // is codex-only, an honest "—" beats a fake 0 (in mixed views the number is
  // the Claude-side sum; codex contributes nothing by construction).
  const billingKeys = (d.groups?.billing || []).map(r => r.key);
  const codexOnly = billingKeys.length > 0 && billingKeys.every(k => k === 'chatgpt' || k === 'codex-cli-login');
  // Total tokens = cached reads + cache writes + fresh input + output. Cached
  // reads usually DOMINATE (>95%), so it gets its own tile — otherwise the total
  // looks like it doesn't add up from what's shown. The four component tiles are
  // grouped (.comp) right after Total so they visibly sum to it.
  wrap.innerHTML = [
    tile(escHtml(t('{tokens} tokens, at API prices', { tokens: fmtNum(T.totalTokens) })), escHtml(fmtRowCost(T)), costOfRow(T).short ? escHtml(t('subscriptions are plan-covered') + ' · ' + costOfRow(T).short) : t('subscriptions are plan-covered'), 'accent'),
    tile(escHtml(t('Really paid')), escHtml(paid.value), escHtml(paid.sub), paid.words ? 'paid words' : 'paid'),
    tile(t('Requests'), fmtNum(T.requests), `${fmtNum(T.sessions)} ${t('sessions')}`),
    tile(t('Cache hit ratio'), fmtPct(T.cacheHitRatio), t('of input tokens')),
    tile(t('Total tokens'), fmtNum(T.totalTokens), t('= the 4 components →'), 'total'),
    tile(t('Cached reads'), fmtNum(T.cacheRead), `${fmtPct(T.cacheHitRatio)} · ${t('billed ~10%')}`, 'comp'),
    codexOnly
      ? tile(t('Cache writes'), '—', t('not reported by Codex'), 'comp')
      : tile(t('Cache writes'), fmtNum(T.cacheWrite), `${fmtNum(T.cacheWrite1h || 0)} 1h · ${t('~1.25–2×')}`, 'comp'),
    tile(t('Fresh input'), fmtNum(T.input), t('non-cached'), 'comp'),
    tile(t('Output'), fmtNum(T.output), t('generated'), 'comp'),
  ].join('');
  return wrap;
}

// Daily trend as a canvas bar chart (cost or tokens).
function renderTrend(d, state) {
  const sec = section(t('Daily trend'));
  const series = d.series || [];
  const metricKey = state.metric;
  // r3748 must 3: the cost trend while the person's prices are HELD draws no bar and no dollar axis (each a default price read as
  // theirs): the hold's words in the chart's place, as the rows say «prices not known»
  if (metricKey === 'cost' && PRICES_HELD) { const n = document.createElement('div'); n.className = 'usage-note usage-prices-held'; n.textContent = heldWordsOf({ code: 'prices_unread' }); sec.appendChild(n); return sec; }
  const canvas = document.createElement('canvas'); canvas.className = 'usage-canvas';
  sec.appendChild(canvas);
  requestAnimationFrame(() => drawBars(canvas, series, metricKey));
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientWidth !== canvas._drawnAt) drawBars(canvas, series, metricKey); }).observe(canvas);   // drawn behind another tab it had no width (row B-b8f0): drawn again at the one it gets
  // the bars are the PRICED part: a range with a provider's unpriced model says what they leave out (B-d578 P1-b)
  const cw = metricKey === 'cost' ? costOfRow(d.totals || {}) : null;
  if (cw && cw.note) { const n = document.createElement('div'); n.className = 'usage-note usage-unpriced-note'; n.textContent = cw.note; sec.appendChild(n); }
  return sec;
}
function drawBars(canvas, series, metricKey) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 780, h = 160; canvas._drawnAt = canvas.clientWidth;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  if (!series.length) return;
  const vals = series.map(s => metricKey === 'cost' ? s.cost : s.totalTokens);
  const max = Math.max(...vals, 1);
  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue('--accent').trim() || '#7c5cff';
  const dim = css.getPropertyValue('--text-dim').trim() || '#888';
  const pad = 22, bw = Math.max(1, (w - 8) / series.length - 1.5);
  ctx.font = '9px system-ui';
  series.forEach((s, i) => {
    const v = vals[i];
    const bh = Math.max(1, (v / max) * (h - pad - 14));
    const x = 4 + i * ((w - 8) / series.length);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x, h - pad - bh, bw, bh);
  });
  ctx.globalAlpha = 1; ctx.fillStyle = dim;
  // sparse date labels (first, mid, last)
  const marks = [0, Math.floor(series.length / 2), series.length - 1];
  for (const i of marks) {
    if (!series[i]) continue;
    const x = 4 + i * ((w - 8) / series.length);
    ctx.fillText(series[i].key.slice(5), Math.min(x, w - 30), h - 6);
  }
  ctx.textAlign = 'right'; ctx.fillText(metricKey === 'cost' ? fmtCost(max) : fmtNum(max), w - 2, 10); ctx.textAlign = 'left';
}

const BILLING_META = {
  'subscription': { label: () => t('Claude subscription'), cls: 'sub' },
  'api-key': { label: () => t('API key (pay-per-use)'), cls: 'api' },
  'chatgpt': { label: () => t('ChatGPT (Codex)'), cls: 'sub' },
  'cli-global-login': { label: () => t('Claude CLI login (unattributed)'), cls: 'global' },
  'codex-cli-login': { label: () => t('Codex CLI login (unattributed)'), cls: 'global' },
  'unknown-account': { label: () => t('Unknown account'), cls: 'global' },
  'remote-host': { label: () => t('Remote host (its own login)'), cls: 'sub' },
  'provider': { label: () => t('Third-party provider (billed by the provider)'), cls: 'api' },   // B-d578 P1-b: a provider's record, never «Unknown account»
};
function renderBilling(d) {
  const sec = section(t('By billing type'));
  const note = document.createElement('div'); note.className = 'usage-note';
  note.textContent = t('Subscriptions and API keys are kept apart — a subscription’s use is covered by its plan. Each dollar figure is the tokens at API prices, not a bill.');
  sec.appendChild(note);
  const rows = d.groups.billing || [];
  const max = Math.max(...rows.map(r => barVal(r, 'cost')), 1);
  for (const r of rows) {
    const m = BILLING_META[r.key] || { label: () => r.key, cls: 'global' };
    sec.appendChild(barRow(m.label(), r, max, 'cost', { cls: 'bill-' + m.cls }));
  }
  return sec;
}

function renderGroup(title, rows, state, opts = {}) {
  const sec = section(title);
  const metric = state.metric;
  if (metric === 'cost' && PRICES_HELD) rows = tokensFirst(rows);   // r3837: held — ranked by tokens, as the bars
  // a row whose price is unknown sorts as $0 among the costs: it stays in view, said, never cut off as the smallest bill (B-d578 P1-b)
  const list = metric === 'cost' ? keepUnpriced(rows, opts.limit || 10) : (rows || []).slice(0, opts.limit || 10);
  if (!list.length) { sec.appendChild(emptyLine()); return sec; }
  const max = Math.max(...list.map(r => barVal(r, metric)), 1);
  for (const r of list) {
    let label = r.key;
    if (opts.badge && r.name) label = r.name;
    if (opts.path) label = folderShort(r);
    if (opts.session) label = r.name || r.key.slice(0, 8); // name from session-meta (VibeSpace sessions)
    let badge = opts.badge && r.type ? typeBadge(r.type, r.deleted) : '';
    if (opts.beIcon || opts.badge || opts.session) badge = beIc(r.be || (opts.badge ? bucketBe(r) : null)) + badge;
    let title2 = opts.path ? r.name || r.key : (opts.session ? r.key : label);
    // Origin split on hover: a project row is the sum of the conversation's own
    // requests and everything its agents ran FOR it — the row itself cannot say
    // which, so the tooltip does.
    const split = opts.originSplit ? originSplitText(opts.originSplit[r.key], metric) : '';
    if (split) title2 += '\n' + split;
    const row = barRow(label, r, max, metric, { badge, title: title2 }); sec.appendChild(row); if (opts.folders) folderRow(row, r.key, metric, opts.folders);
  }
  return sec;
}

// ── ORIGIN (2026-09-10) ──
const originVal = (cell, metric) => barVal(cell, metric);
const originText = (cell, metric) => metric === 'cost' ? fmtRowCost(cell || {}) : fmtNum(cell ? cell.totalTokens : 0);   // a cell's own words (its unknown part said)
/** "Conversation $1.20 · Subagents $3.40 · Workflows $0.10" — only the origins
 *  this row actually has, so a plain conversation does not grow two zeroes. */
function originSplitText(cells, metric) {
  if (!cells) return '';
  const M = ORIGIN_META();
  const parts = ORIGIN_ORDER.filter(k => cells[k]).map(k => `${M[k].label} ${originText(cells[k], metric)}`);
  return parts.length > 1 ? parts.join(' · ') : '';
}
/** The stacked share bar for one row's origin cells (session table + By origin). */
function originStack(cells, metric) {
  const M = ORIGIN_META();
  const parts = ORIGIN_ORDER.map(k => ({ k, v: originVal(cells?.[k], metric), cell: cells?.[k] })).filter(p => p.v > 0);
  const tot = parts.reduce((s, p) => s + p.v, 0);
  const bar = document.createElement('div'); bar.className = 'usage-stack usage-stack-thin';
  if (!tot) return bar;
  bar.innerHTML = parts.map(p => `<span class="usage-stack-seg" style="width:${(p.v / tot * 100).toFixed(1)}%;background:${M[p.k].color}" title="${escHtml(M[p.k].label)}: ${escHtml(originText(p.cell, metric))} (${fmtPct(p.v / tot)})"></span>`).join('');
  return bar;
}

// "By origin" — three rows (plus 'unknown' when the ledger holds rows nobody
// can name, which must never be hidden: it is spend, and the other rows are
// read as shares of the same total).
function renderOrigin(d, state) {
  const sec = section(t('By origin'));
  const rows = d.groups.origin || [];
  if (!rows.length) { sec.appendChild(emptyLine()); return sec; }
  const M = ORIGIN_META();
  const metric = state.metric;
  const cells = Object.fromEntries(rows.map(r => [r.key, r]));
  sec.appendChild(originStack(cells, metric));
  const max = Math.max(...rows.map(r => barVal(r, metric)), 1);
  for (const key of ORIGIN_ORDER) {
    const r = cells[key];
    if (!r) continue;
    const dot = `<span class="usage-legend-dot" style="background:${M[key].color}"></span>`;
    sec.appendChild(barRow(M[key].label, r, max, metric, { badge: dot, cls: 'origin-' + key }));
  }
  const note = document.createElement('div'); note.className = 'usage-note';
  note.textContent = cells.unknown
    ? t('Subagent and workflow-agent requests are billed to the conversation that started them. “Unattributed” is history whose transcript is gone — it is counted, just not named.')
    : t('Subagent and workflow-agent requests are billed to the conversation that started them — this is how that total splits.');
  sec.appendChild(note);
  return sec;
}

// "By session", with a column per origin (the session×origin pivot) and a
// stacked share bar per row. The panel dashboard has no chart for a 2-D cross
// with fixed columns, which is why this one is built by hand.
function renderSessions(d, state, opts = {}) {
  const sec = section(t('By session')); sec.classList.add('usage-sec-session');
  if (state.metric === 'cost' && PRICES_HELD) d = { ...d, groups: { ...d.groups, session: tokensFirst(d.groups.session) } };   // r3837: held — ranked by tokens
  const all = d.groups.session || [], rows = withAsked(state.metric === 'cost' ? keepUnpriced(all, opts.limit || 12) : all.slice(0, opts.limit || 12), all, state.asked);   // B-d578 P1-b: an unknown price stays in view
  if (!rows.length) { sec.appendChild(emptyLine()); return sec; }
  // the origin columns ARE the session×origin pivot: until it is here the
  // section says so and asks once on screen (B-f95d ②)
  if (opts.pivotHere && !opts.pivotHere('session:origin', sec)) return sec;
  const piv = pivotMap(d, 'session:origin');
  const M = ORIGIN_META();
  const metric = state.metric;
  const tbl = document.createElement('table'); tbl.className = 'usage-sess-tbl';
  const head = document.createElement('tr');
  head.innerHTML = `<th>${escHtml(t('Session'))}</th>`
    + ORIGIN_COLS.map(k => `<th style="color:${M[k].color}">${escHtml(M[k].label)}</th>`).join('')
    + `<th>${escHtml(t('Total'))}</th>`;
  tbl.appendChild(head);
  const val = (r) => barVal(r, metric), kin = memberCells(d, 'session:origin');
  /** one row: whose it is (`first`: that cell, drawn), its cells by origin, its figures */
  const rowOf = (r, cells, first) => {
    const tr = document.createElement('tr');
    const td = document.createElement('td'); td.className = 'usage-sess-name';
    first(td);
    td.appendChild(originStack(cells, metric));
    tr.appendChild(td);
    for (const k of ORIGIN_COLS) {
      const c = cells[k];
      const cell = document.createElement('td'); cell.className = 'usage-sess-v';
      cell.textContent = c ? originText(c, metric) : '—';
      // Cost AND tokens on every cell: the table shows one metric at a time but
      // the other one is the question anybody asks next.
      if (c) cell.title = `${fmtRowCost(c)} · ${fmtNum(c.totalTokens)} ${t('tokens')} · ${c.requests} ${t('req')}`;
      tr.appendChild(cell);
    }
    const tot = document.createElement('td'); tot.className = 'usage-sess-v usage-sess-total';
    tot.textContent = originText(r, metric);
    tot.title = `${fmtRowCost(r)} · ${fmtNum(r.totalTokens)} ${t('tokens')} · ${r.requests} ${t('req')}` + (costOfRow(r).note ? '\n' + costOfRow(r).note : '');
    tr.appendChild(tot);
    return tr;
  };
  const label = (r, name, { lead = false, note = null } = {}) => (td) => {   // `note`: what a member's small line says in place of its folder (the title has that)
    const proj = note !== null ? note : r.project ? r.project.split('/').slice(-2).join('/') : '';
    td.innerHTML = `<span class="usage-bar-label" title="${escHtml(r.key + (r.project ? '\n' + r.project : ''))}">${beIc(r.be)}${escHtml(name)}${lead ? `<span class="session-card-badge badge-team-lead">${escHtml(t('Lead'))}</span>` : ''}</span>`
      + (proj ? `<span class="usage-sess-proj" title="${escHtml(note !== null ? note : r.project)}">${escHtml(proj)}</span>` : '');
  };
  const added = (of) => Object.fromEntries(ORIGIN_ORDER.map((k) => [k, of.map((c) => c[k]).filter(Boolean)]).filter(([, l]) => l.length).map(([k, l]) => [k, addFigures(l)]));
  for (const r of rows) {
    if (!r.team) { tbl.appendChild(rowOf(r, piv[r.key] || {}, label(r, r.name || r.key.slice(0, 8)))); continue; }   // session-meta name for VibeSpace sessions
    // A TEAM IS ONE ROW; a press shows its members below it, a second one hides them
    const its = kin[r.key] || {}, tr = rowOf(r, piv[r.key] || {}, (td) => teamCell(td, r));
    const lines = () => teamLines(r, val).map((l) => { const el = l.member ? rowOf(l.member, its[l.member.key] || {}, label(l.member, memberName(l.member, t), { lead: l.member.lead, note: memberNote(l, t) })) : rowOf(l.figures, added(l.members.map((m) => its[m.key] || {})), (td) => { td.innerHTML = `<span class="usage-bar-label usage-kin-gone">${escHtml(goneName(l, t))}</span>`; }); el.className = 'usage-kin'; el.style.setProperty('--deep', String(l.depth || 0)); return el; });
    tbl.appendChild(tr); teamPress(tr, r, { open: state.open, lines, unname: state.unname });
  }
  sec.appendChild(tbl);
  return sec;
}

function renderCache(d) {
  const sec = section(t('Cache efficiency'));
  const T = d.totals;
  // codex rollouts never report cache-write counts — a codex-only view's
  // structural 0 segment is fake, drop it (same honesty rule as the tile)
  const billingKeys = (d.groups?.billing || []).map(r => r.key);
  const codexOnly = billingKeys.length > 0 && billingKeys.every(k => k === 'chatgpt' || k === 'codex-cli-login');
  const parts = [
    { k: t('Cached reads'), v: T.cacheRead, c: 'var(--green,#3fb950)' },
    ...(codexOnly ? [] : [{ k: t('Cache writes'), v: T.cacheWrite, c: 'var(--yellow,#e5c07b)' }]),
    { k: t('Fresh input'), v: T.input, c: 'var(--red,#e55)' },
  ];
  const tot = parts.reduce((s, p) => s + p.v, 0) || 1;
  const bar = document.createElement('div'); bar.className = 'usage-stack';
  bar.innerHTML = parts.map(p => `<span class="usage-stack-seg" style="width:${(p.v / tot * 100).toFixed(1)}%;background:${p.c}" title="${p.k}: ${fmtNum(p.v)} (${fmtPct(p.v / tot)})"></span>`).join('');
  sec.appendChild(bar);
  const legend = document.createElement('div'); legend.className = 'usage-legend';
  legend.innerHTML = parts.map(p => `<span class="usage-legend-item"><span class="usage-legend-dot" style="background:${p.c}"></span>${p.k} <b>${fmtPct(p.v / tot)}</b></span>`).join('');
  sec.appendChild(legend);
  const note = document.createElement('div'); note.className = 'usage-note';
  note.textContent = t('A high cached-read share means prompt caching is working — those tokens bill at ~10% of fresh input.');
  sec.appendChild(note);
  return sec;
}

// (both by the measure that the switch above says, as every other part: they told tokens under «cost», and the first look of 2026-12-31 read it as money)
function renderHours(d, metric) {
  const sec = section(t('By hour of day'));
  const rows = d.groups.hour || [];
  const by = {}; for (const r of rows) by[+r.key] = r;
  const max = Math.max(...rows.map(r => barVal(r, metric))) || 1;
  const grid = document.createElement('div'); grid.className = 'usage-hours';
  for (let hEl = 0; hEl < 24; hEl++) {
    const r = by[hEl]; const v = barVal(r, metric);
    const cell = document.createElement('div'); cell.className = 'usage-hour';
    cell.style.setProperty('--f', (v / max).toFixed(3));
    cell.title = `${hEl}:00 — ${fmtNum(r ? r.totalTokens : 0)} ${t('tokens')}, ${fmtRowCost(r || {})}`;
    if (hEl % 6 === 0) cell.dataset.h = hEl + 'h';
    grid.appendChild(cell);
  }
  sec.appendChild(grid);
  return sec;
}
function renderWeekdays(d, metric) {
  const sec = section(t('By weekday'));
  const names = [t('Sun'), t('Mon'), t('Tue'), t('Wed'), t('Thu'), t('Fri'), t('Sat')];
  const rows = d.groups.weekday || [];
  const by = {}; for (const r of rows) by[+r.key] = r;
  const max = Math.max(...rows.map(r => barVal(r, metric))) || 1;
  for (let i = 0; i < 7; i++) {
    const r = by[i] || { totalTokens: 0, cost: 0, requests: 0 };
    sec.appendChild(barRow(names[i], r, max, metric, { small: true }));
  }
  return sec;
}

function renderFooter(d) {
  const f = document.createElement('div'); f.className = 'usage-footer';
  const from = d.clock?.first || '—', to = d.clock?.last || '—';   // row B-6631 unit 4: the hub's days, as the bars above
  f.innerHTML = `<span>${escHtml(t('Data range: {from} → {to}', { from, to }) + (d.clock?.words ? ' · ' + t('Days and hours as in {zone}', { zone: d.clock.words }) : ''))}</span>
    <span>${escHtml(t('Each dollar figure with «≈» is the tokens at API prices, not a bill — a subscription’s use is covered by its plan. Change the prices with «Pricing…».'))}</span>`
    + (costOfRow(d.totals || {}).note ? `<span class="usage-unpriced-note">${escHtml(costOfRow(d.totals || {}).note)}</span>` : '');   // B-d578 P1-b
  return f;
}

// ── small builders ──
function section(title) {
  const s = document.createElement('div'); s.className = 'usage-section';
  const h = document.createElement('div'); h.className = 'usage-section-title'; h.textContent = title;
  if (PARTIAL_PAINT) { const p = document.createElement('span'); p.className = 'usage-section-p'; p.textContent = t('so far'); h.appendChild(p); }   // B-cdad
  s.appendChild(h); return s;
}
function sectionGrid(sections) {
  const g = document.createElement('div'); g.className = 'usage-grid';
  for (const s of sections) g.appendChild(s);
  return g;
}
function barRow(label, r, max, metric, opts = {}) {
  const v = barVal(r, metric);
  const row = document.createElement('div'); row.className = 'usage-bar-row' + (opts.small ? ' small' : '');
  const pct = Math.max(1, (v / max) * 100);
  const valStr = metric === 'cost' ? escHtml(fmtRowCost(r)) : fmtNum(r.totalTokens);
  row.innerHTML = `
    <span class="usage-bar-label" title="${escHtml(opts.title || label)}">${opts.badge || ''}${escHtml(label)}</span>
    <span class="usage-bar-track"><span class="usage-bar-fill ${opts.cls || ''}" style="width:${pct.toFixed(1)}%"></span></span>
    <span class="usage-bar-val">${valStr}</span>`;
  if (r.requests != null) row.querySelector('.usage-bar-val').title = `${fmtNum(r.totalTokens)} ${t('tokens')} · ${r.requests} ${t('req')} · ${fmtRowCost(r)}` + (costOfRow(r).note ? '\n' + costOfRow(r).note : '');
  return row;
}
function typeBadge(type, deleted) {
  const map = { subscription: ['sub', t('sub')], 'codex-subscription': ['sub', t('ChatGPT')], api: ['api', t('API')], provider: ['api', t('provider')], global: ['global', t('global')], unknown: ['global', '?'] };
  const [cls, lab] = map[type] || ['global', type];
  return `<span class="usage-type-badge ${cls}">${escHtml(lab)}${deleted ? ' ✕' : ''}</span>`;
}
function emptyLine() { const e = document.createElement('div'); e.className = 'usage-note'; e.textContent = t('No data'); return e; }

function exportCsv(d) {
  if (!d || exportOf(d) === 'wait') return;   // B-cdad: never a partial file as the whole
  // the lines are PURE usageCsvLines (src/lib/usage-cost-words.js): atApiPrices = the PRICED part, EMPTY for a row whose every request has
  // an unknown price, the unpricedTokens column only when the answer has an unknown part (B-d578 P1-b, r1131 item 4) — and while the
  // person's prices are HELD every atApiPrices EMPTY with a `prices` column saying «prices not known» (r3748 must 1: no cell of the file is
  // a dollar figure at the defaults; the tokens are the person's own figures, so the file is still written)
  const lines = usageCsvLines(d, t);
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = exportOf(d) === 'partial' ? 'vibespace-usage-partial.csv' : 'vibespace-usage.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) ── singleton; no title-bar icon today (unchanged)
registerWindowType({
  type: 'usage', label: 'Usage', singleton: true, icon: '',
  action: 'openUsage', replay: (app, spec, { syncId } = {}) => app.openUsage({ syncId }),
});
