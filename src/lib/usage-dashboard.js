import {
  Chart, LineController, BarController, DoughnutController,
  LineElement, PointElement, BarElement, ArcElement,
  CategoryScale, LinearScale, Tooltip, Legend, Filler,
} from 'chart.js';
Chart.register(LineController, BarController, DoughnutController, LineElement, PointElement, BarElement, ArcElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);
import { escHtml, createPopover, showContextMenu, heldWordsOf } from './utils.js';
import { t } from './i18n.js';
import { num } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { UI_ICONS } from './icons.js';
import { folderFit } from './usage-projects.js'; // PURE: a folder's name where there is little room
import { addFigures, firstThree, goneName, memberName, memberNote, teamLines, teamName, teamNote, withAsked } from './usage-team-lines.js'; // PURE: a team is one row, and what stands below it when it is unfolded
import { costWords, unpricedOf, sumParts, keepUnpriced, pricesHeldOf, reckoned } from './usage-cost-words.js'; // PURE (B-d578 P1-b): a cost with an unknown part says so

/**
 * Configurable usage dashboard (2.96.0) — Grafana/Posthog-style panels over
 * the /api/usage-stats aggregation. A panel = METRIC × DIMENSION × CHART:
 * every dimension group returns rows with the same numeric fields, so one
 * fetch (owned by usage-window) feeds every panel. Config persists in the
 * settings store ('usage.dashboard') → synced across clients like all
 * settings. Charts are dependency-free (canvas/conic-gradient/DOM rows),
 * matching the project's no-framework stance.
 */

export const METRICS = () => ([
  // unit → axis grouping: metrics sharing a unit share a y-scale; a chart with
  // two units gets a right axis for the second (cost + requests on one line
  // chart Just Works).
  { key: 'cost', label: t('At API prices'), fmt: fmtCost, unit: '$' },
  { key: 'requests', label: t('Requests'), fmt: fmtNum, unit: 'n' },
  { key: 'totalTokens', label: t('Total tokens'), fmt: fmtTok, unit: 'tok' },
  { key: 'output', label: t('Output tokens'), fmt: fmtTok, unit: 'tok' },
  { key: 'input', label: t('Fresh input tokens'), fmt: fmtTok, unit: 'tok' },
  { key: 'cacheRead', label: t('Cache read tokens'), fmt: fmtTok, unit: 'tok' },
  { key: 'cacheWrite', label: t('Cache write tokens'), fmt: fmtTok, unit: 'tok' },
  { key: 'cacheHitRatio', label: t('Cache hit ratio'), fmt: fmtPct, unit: '%' },
  { key: 'sessions', label: t('Sessions'), fmt: fmtNum, unit: 'n' },
]);

// Panel metric list — panels predating 2.97.0 carry a single `metric`.
export function panelMetrics(panel) {
  const list = Array.isArray(panel.metrics) && panel.metrics.length ? panel.metrics : [panel.metric || 'cost'];
  return list.filter((k) => METRICS().some((m) => m.key === k));
}

// A panel with splitBy (series split, 2.99.3) needs a 2-D pivot from the
// server — collect the 'dim:splitBy' keys a panel set draws (the window asks
// for the bounded ones with its load, the session/project ones once their panel
// is on screen — B-f95d ②).
export function panelPivots(panels) {
  return [...new Set((panels || [])
    .filter((p) => p.splitBy && p.splitBy !== p.dim && p.dim !== 'total' && (p.chart === 'line' || p.chart === 'bars'))
    .map((p) => `${p.dim}:${p.splitBy}`))];
}

export const DIMENSIONS = () => ([
  { key: 'total', label: t('Total (no grouping)') },
  { key: 'day', label: t('Day'), seq: true },
  { key: 'model', label: t('Model') },
  { key: 'account', label: t('Account') },
  { key: 'pool', label: t('Pool') },
  { key: 'billing', label: t('Billing type') },
  { key: 'project', label: t('Project') },
  { key: 'mode', label: t('Mode') },
  { key: 'host', label: t('Machine') },
  { key: 'hour', label: t('Hour of day'), seq: true },
  { key: 'weekday', label: t('Weekday'), seq: true },
  { key: 'session', label: t('Session') },
  // 2026-09-10: which KIND of transcript the request came from — the
  // conversation itself, one of its subagents, or a workflow agent. Usable as
  // a `splitBy` too (session×origin, day×origin), which is how a panel says
  // "how much of this did agents spend".
  { key: 'origin', label: t('Origin') },
]);

// ── THE ORIGIN VOCABULARY (2026-09-10), declared ONCE. The ledger's keys are
// protocol values ('main'|'subagent'|'workflow'|'unknown'); the human labels
// and the colour each origin is drawn in are needed by the panel dashboard
// (row labels, split-series legend) AND by the window's own sections, and two
// copies of a label table is how a legend starts disagreeing with a column
// header. Lives here beside DIMENSIONS/the weekday names for the same reason.
// 'unknown' = the ledger holds the row but nobody can name its transcript any
// more; it is never hidden, because it is spend.
export const ORIGIN_COLS = ['main', 'subagent', 'workflow'];
export const ORIGIN_ORDER = [...ORIGIN_COLS, 'unknown'];
export const ORIGIN_META = () => ({
  main: { label: t('Conversation'), color: 'var(--accent)' },
  subagent: { label: t('Subagents'), color: 'var(--green, #3fb950)' },
  workflow: { label: t('Workflows'), color: 'var(--yellow, #e5c07b)' },
  unknown: { label: t('Unattributed'), color: 'var(--text-dim)' },
});
export const originLabel = (key) => ORIGIN_META()[key]?.label || key;

export const CHARTS = () => ([
  { key: 'stat', label: t('Big number') },
  { key: 'bars', label: t('Bar rows') },
  { key: 'line', label: t('Line') },
  { key: 'pie', label: t('Donut') },
  { key: 'table', label: t('Table') },
]);

// Preset dashboards — the starting points users tweak from.
export const PRESETS = () => ({
  overview: {
    label: t('Overview'),
    panels: [
      { metrics: ['cost'], dim: 'total', chart: 'stat', span: 1 },
      { metrics: ['requests', 'sessions'], dim: 'total', chart: 'stat', span: 1 },
      { metrics: ['cost', 'requests'], dim: 'day', chart: 'line', span: 2 },
      { metrics: ['cost'], dim: 'model', chart: 'pie', span: 1 },
      { metrics: ['cost'], dim: 'billing', chart: 'pie', span: 1 },
      { metrics: ['cost', 'requests'], dim: 'account', chart: 'bars', span: 1 },
      { metrics: ['cost'], dim: 'hour', chart: 'bars', span: 1 },
      { metrics: ['cost'], dim: 'origin', chart: 'pie', span: 1 },
      { metrics: ['cost'], dim: 'project', chart: 'bars', span: 2, topN: 10 },
      // The agent split per conversation — the same question the classic
      // view's session table answers, in the panel model's own vocabulary.
      { metrics: ['cost'], dim: 'session', splitBy: 'origin', chart: 'bars', span: 2, topN: 10 },
    ],
  },
  tokens: {
    label: t('Token throughput'),
    panels: [
      { metrics: ['totalTokens', 'output'], dim: 'total', chart: 'stat', span: 1 },
      { metrics: ['cacheHitRatio'], dim: 'total', chart: 'stat', span: 1 },
      { metrics: ['totalTokens', 'output'], dim: 'day', chart: 'line', span: 2 },
      { metrics: ['cacheRead', 'cacheWrite', 'input'], dim: 'model', chart: 'bars', span: 2, topN: 8 },
      { metrics: ['cacheHitRatio', 'requests'], dim: 'day', chart: 'line', span: 2 },
      { metrics: ['output'], dim: 'model', chart: 'pie', span: 1 },
      { metrics: ['totalTokens'], dim: 'project', chart: 'pie', span: 1 },
    ],
  },
  accounts: {
    label: t('Account reconciliation'),
    panels: [
      { metrics: ['cost'], dim: 'billing', chart: 'pie', span: 1 },
      { metrics: ['cost'], dim: 'account', chart: 'pie', span: 1 },
      { metrics: ['totalTokens'], dim: 'day', splitBy: 'account', chart: 'bars', span: 2 },
      { metrics: ['cost'], dim: 'day', splitBy: 'account', chart: 'line', span: 2 },
      { metrics: ['cost', 'requests', 'totalTokens'], dim: 'account', chart: 'table', span: 2, topN: 12 },
      { metrics: ['cost', 'requests'], dim: 'account', chart: 'bars', span: 2 },
    ],
  },
  rhythm: {
    label: t('Time patterns'),
    panels: [
      { metrics: ['requests', 'cost'], dim: 'hour', chart: 'bars', span: 2 },
      { metrics: ['requests', 'cost'], dim: 'weekday', chart: 'bars', span: 1 },
      { metrics: ['sessions'], dim: 'weekday', chart: 'bars', span: 1 },
      { metrics: ['cost', 'requests'], dim: 'day', chart: 'line', span: 2 },
      { metrics: ['cost', 'requests', 'totalTokens'], dim: 'session', chart: 'table', span: 2, topN: 10 },
    ],
  },
  models: {
    label: t('Model comparison'),
    panels: [
      { metrics: ['cost'], dim: 'model', chart: 'pie', span: 1 },
      { metrics: ['requests'], dim: 'model', chart: 'pie', span: 1 },
      { metrics: ['cost', 'requests', 'output', 'cacheHitRatio'], dim: 'model', chart: 'table', span: 2, topN: 10 },
      { metrics: ['output', 'input'], dim: 'model', chart: 'bars', span: 2 },
      { metrics: ['cost'], dim: 'mode', chart: 'pie', span: 1 },
      { metrics: ['cost'], dim: 'host', chart: 'bars', span: 1 },
    ],
  },
});

const fmtCost = (v) => reckoned((Number(v) || 0).toFixed(2));
const fmtNum = (v) => num(Number(v) || 0);
const fmtTok = (v) => {
  v = Number(v) || 0;
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'k';
  return String(Math.round(v));
};
const fmtPct = (v) => ((Number(v) || 0) * 100).toFixed(1) + '%';
// a ROW's cost in words (B-d578 P1-b): «$12.30 + unknown» / «price unknown» where a provider's model has no price row
let PRICES_HELD = false;   // r3145 unit 2: the answer says the person's prices are held — every cost reads «prices not known»
const rowCost = (r) => costWords(r, t, fmtCost, fmtTok, { pricesHeld: PRICES_HELD }).text;

const PALETTE = ['var(--accent)', 'var(--green, #3fb950)', 'var(--yellow, #e5c07b)', 'var(--red, #e55)', 'var(--blue, #61afef)', 'var(--magenta, #c678dd)', 'var(--cyan, #56b6c2)', 'var(--text-dim)'];

// ── A TEAM IS ONE ROW (the person's word of 2026-12-31) ──
/** the first cell of a team's row in a table: the arrow, that it is a team with its name, in the words of the charts, and of how many its figure is; of a deleted one, while it is unfolded, the button that takes its name away */
export function teamCell(td, row) {
  const name = teamName(row, t);
  td.innerHTML = `<span class="usage-bar-label usage-team" title="${escHtml(name)}"><button type="button" class="usage-fold" aria-expanded="false" aria-label="${escHtml(t('Show its members'))}">${UI_ICONS.chevronRight}</button>${escHtml(name)}</span><span class="usage-sess-proj">${escHtml(teamNote(row, t))}${row.team.deleted && row.name ? ` <button type="button" class="usage-unname" title="${escHtml(t('The row is then called «Deleted team». What it used stays.'))}">${escHtml(t('Take the name away'))}</button>` : ''}</span>`;
}
/** …and its press: the whole row, or the arrow by a keyboard. `open`: the teams that are unfolded, by their key (the window keeps it over a repaint) · `lines()`: the rows below it, drawn as they are first wanted · `unname(key)`: a deleted one's name is taken away */
export function teamPress(tr, row, { open, lines, unname = null }) {
  tr.classList.add('usage-team-row'); tr.dataset.team = row.key; const arrow = tr.querySelector('.usage-fold'); let kin = null;
  const show = (on) => {
    if (on && !kin) { kin = lines(); tr.after(...kin); } for (const el of kin || []) el.hidden = !on;
    tr.classList.toggle('is-open', on); arrow.setAttribute('aria-expanded', String(on)); const words = on ? t('Hide its members') : t('Show its members'); arrow.title = words; arrow.setAttribute('aria-label', `${teamName(row, t)}: ${words}`);
  };
  const off = tr.querySelector('.usage-unname'); if (off) off.onclick = (e) => { e.stopPropagation(); off.disabled = true; Promise.resolve(unname && unname(row.key)).finally(() => { off.disabled = false; }); };
  tr.onclick = () => { if (String(window.getSelection?.() || '')) return; const on = !open.has(row.key); if (on) open.add(row.key); else open.delete(row.key); show(on); };   // (words being marked with the mouse are no press)
  show(open.has(row.key));
}
/** of a cross with the conversations down its side: a team's key → its member's key → that one's cells */
export const memberCells = (d, key) => Object.fromEntries(((d && d.pivots && d.pivots[key]) || []).filter((r) => r.members).map((r) => [r.key, Object.fromEntries(r.members.map((m) => [m.key, m.cells || {}]))]));
/** IN A CHART NOTHING UNFOLDS: the tip of a team names the three that used most, and its press leads to its row in the table. `rows[i].raw`: the usage row behind category i · `of(i, dataset)`: the members as that bar or slice has them, `metric(ctx)`: by what */
function teamTips(opts, rows, { go, metric, of = (i) => (rows[i] && rows[i].raw && rows[i].raw.members) || [] }) {
  const teamAt = (i) => rows[i] && rows[i].raw && rows[i].raw.team ? rows[i].raw : null; if (!rows.some((r, i) => teamAt(i))) return;
  opts.plugins.tooltip.callbacks.afterLabel = (ctx) => { if (!teamAt(ctx.dataIndex)) return undefined; const m = metric(ctx), its = firstThree(of(ctx.dataIndex, ctx.datasetIndex), (x) => valueOf(x, m.key)); return its.length ? [t('Used most in it:'), ...its.map((x) => `${memberName(x, t)}: ${m.key === 'cost' ? rowCost(x) : m.fmt(valueOf(x, m.key))}`)] : []; };
  if (!go) return;
  opts.onClick = (e, els) => { const row = els && els[0] ? teamAt(els[0].index) : null; if (row) go(row.key); };
  opts.onHover = (e, els) => { const el = e.native && e.native.target; if (el && el.style) el.style.cursor = els && els[0] && teamAt(els[0].index) ? 'pointer' : ''; };
}

/** A FOLDER IN A CHART (the person's question of 2027-01-01): the tip of it names the three conversations that used most there, its press opens the menu of them. `keys[i]`: the folder behind category i · `folders` { said(key, metric, again, still), press(key, metric, at) }: the window's (./usage-window.js), which asks who they are once a hand has stayed there (`still()`) */
function folderTips(opts, keys, { folders, metric, side = null, rows = [] }) {
  if (side) opts.scales.y.ticks.callback = (i) => (rows[i] ? folderFit(rows[i], (side.clientWidth || 800) / 2 - 20) : '');   // (half of the chart is the most that it gives to the names; the tip has each whole)
  if (!folders) return;
  opts.plugins.tooltip.callbacks.afterLabel = (ctx) => { const key = keys[ctx.dataIndex]; return key === undefined ? [] : folders.said(key, metric(ctx).key, () => { try { ctx.chart.update('none'); } catch { /* drawn anew meanwhile */ } }, () => (ctx.chart.getActiveElements() || []).some((x) => x.index === ctx.dataIndex)); };
  opts.onClick = (e, els, chart) => { const key = els && els[0] ? keys[els[0].index] : undefined; if (key === undefined) return; if (chart && chart.tooltip) setTimeout(() => { try { chart.tooltip.setActiveElements([], { x: 0, y: 0 }); chart.update('none'); } catch { /* drawn anew meanwhile */ } }, 0);   /* (the tip says the same three: it gives way to the menu, once the chart is through with this press) */ folders.press(key, metric({ datasetIndex: els[0].datasetIndex }).key, { x: e.native?.clientX || 0, y: e.native?.clientY || 0 }); };
  opts.onHover = (e, els) => { const el = e.native && e.native.target; if (el && el.style) el.style.cursor = els && els[0] && keys[els[0].index] !== undefined ? 'pointer' : ''; };
}
/** …and where a folder is a row: the whole row, by a mouse, a finger or a key */
export function folderRow(el, key, metric, folders) {
  const face = el.tagName === 'TR' ? el.firstElementChild : el, name = el.querySelector('.usage-bar-label, .udash-td-key') || el, first = name.title; el.classList.add('usage-folder');   // (the name has a hover of its own, and the hand stands there: it says both)
  let here = false; const say = () => { el.title = name.title = [first, ...folders.said(key, metric, say, () => here)].filter(Boolean).join('\n'); }, press = (at) => folders.press(key, metric, at);
  for (const [on, off, x] of [['mouseenter', 'mouseleave', el], ['focus', 'blur', face]]) { x.addEventListener(on, () => { here = true; say(); }); x.addEventListener(off, () => { here = false; }); }
  el.addEventListener('click', (e) => { if (!String(window.getSelection?.() || '')) press({ x: e.clientX, y: e.clientY }); });   // (words being marked with the mouse are no press)
  menuButton(face, () => { const b = el.getBoundingClientRect(); press({ x: b.left + 24, y: b.bottom }); });   // (a table's line stays a line to who hears it: its first field is the button)
}
/** `place` is a button that opens a menu, for the keys as well */
function menuButton(place, open) {
  place.tabIndex = 0; place.setAttribute('role', 'button'); place.setAttribute('aria-haspopup', 'menu');
  place.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); open(); });
}

function metricOf(key) { return METRICS().find((m) => m.key === key) || METRICS()[0]; }

// Rows for a panel: dimension group rows sorted by the metric (sequential
// dims keep their natural order), value derived per row. cacheHitRatio isn't
// summed in group rows — derive it from the token fields.
function panelRows(data, panel, asked = null) {
  const dim = DIMENSIONS().find((d) => d.key === panel.dim);
  const mkeys = panelMetrics(panel);
  const first = mkeys[0];
  if (!dim || panel.dim === 'total') {
    const totals = data.totals || {};
    return [{ key: t('Total'), raw: totals, value: valueOf(totals, first), values: mkeys.map((k) => valueOf(totals, k)) }];
  }
  let rows = (data.groups?.[panel.dim] || []).map((r) => ({
    key: r.team ? teamName(r, t) : rowName(panel.dim, r.key, r.name), raw: r, value: valueOf(r, first), values: mkeys.map((k) => valueOf(r, k)), // closure F28: one namer for every renderer
  }));
  const mode = effectiveSort(panel, dim);
  if (!dim.seq) {
    // Top-N is a RANKING concept — always cut by value, then order the
    // survivors per the panel's sort (name order alphabetizes the top N).
    rows.sort((a, b) => b.value - a.value);
    rows = withAsked(first === 'cost' ? keepUnpriced(rows, panel.topN || 8) : rows.slice(0, panel.topN || 8), rows, panel.chart === 'table' ? asked : null);   // B-d578 P1-b: an unknown price is not the smallest bill
    sortRowsBy(rows, mode, (r) => r.value);
  } else {
    sortRowsBy(rows, mode, (r) => r.value);
    // hour/weekday are CLOSED scales — in axis order, fill the missing buckets
    // with zeros so the axis stays continuous (a gap reads as a mislabeled
    // bar, not "no data"); value-sorted views skip the zero clutter
    if (mode === 'axis' && (panel.dim === 'hour' || panel.dim === 'weekday')) {
      const n = panel.dim === 'hour' ? 24 : 7;
      const byIdx = new Map(rows.map((r) => [Number(r.raw.key), r]));
      rows = Array.from({ length: n }, (_, i) => byIdx.get(i) || ({ key: String(i), raw: { key: String(i) }, value: 0, values: mkeys.map(() => 0) }));
    }
    if (panel.dim === 'weekday') {
      const WD = [t('Sun'), t('Mon'), t('Tue'), t('Wed'), t('Thu'), t('Fri'), t('Sat')];
      rows.forEach((r) => { r.key = WD[Number(r.raw.key)] ?? r.key; });
    }
  }
  // The ledger's origin keys are protocol values — label them like weekdays.
  if (panel.dim === 'origin') rows.forEach((r) => { r.key = originLabel(r.raw.key); });
  return rows;
}

// Panel sort (2.180.3, user request): '' = dimension default (axis order for
// sequential dims, value desc for categorical); 'axis' | 'desc' | 'asc'.
function effectiveSort(panel, dim) {
  return panel.sort || (dim?.seq ? 'axis' : 'desc');
}
function sortRowsBy(rows, mode, val) {
  if (mode === 'axis') {
    rows.sort((a, b) => {
      const na = Number(a.key), nb = Number(b.key);
      return (Number.isFinite(na) && Number.isFinite(nb)) ? na - nb : String(a.key).localeCompare(String(b.key));
    });
  } else if (mode === 'asc') rows.sort((a, b) => val(a) - val(b));
  else rows.sort((a, b) => val(b) - val(a));
}

function valueOf(r, metric) {
  if (metric === 'cacheHitRatio') {
    const denom = (r.cacheRead || 0) + (r.input || 0) + (r.cacheWrite || 0);
    return denom ? (r.cacheRead || 0) / denom : (r.cacheHitRatio || 0);
  }
  return Number(r[metric]) || 0;
}

// ── Chart renderers (all theme-token based, no deps) ──

function chartStat(body, rows, mlist) {
  const wrap = document.createElement('div');
  wrap.className = 'udash-stat-row';
  mlist.forEach((m, i) => {
    const cell = document.createElement('div');
    cell.className = 'udash-stat-cell';
    // (the largest dollar figure of the window stands here: it says of which tokens it is, unless the panel shows their number itself)
    const ofTokens = m.key === 'cost' && rows[0]?.raw && !mlist.some((x) => x.key === 'totalTokens') ? t('{tokens} tokens, at API prices', { tokens: fmtTok(rows[0].raw.totalTokens) }) : '';
    cell.innerHTML = `<div class="udash-stat">${escHtml(m.key === 'cost' && rows[0]?.raw ? rowCost(rows[0].raw) : m.fmt(rows[0]?.values?.[i] ?? 0))}</div>`
      + (ofTokens || mlist.length > 1 ? `<div class="udash-stat-label${ofTokens ? ' of-tokens' : ''}">${escHtml(ofTokens || m.label)}</div>` : '');
    wrap.appendChild(cell);
  });
  body.appendChild(wrap);
}

// ── Chart.js shared plumbing ──
// One library, one interaction model: hover tooltips, clickable legends and
// animations behave identically across line/bar/donut. Instances MUST be
// destroyed before their canvas is dropped (Chart.js keeps a global registry
// + a ResizeObserver per chart) — destroyCharts() below, called by the
// usage window before every re-render and on window close.

export function destroyCharts(rootEl) {
  rootEl?.querySelectorAll?.('canvas').forEach((c) => Chart.getChart(c)?.destroy());
}

function themeColors(el) {
  const cs = getComputedStyle(el);
  const v = (n, fb) => (cs.getPropertyValue(n) || '').trim() || fb;
  return { text: v('--text-secondary', '#888'), dim: v('--text-dim', '#777'), grid: 'rgba(128,128,128,0.14)' };
}

// PALETTE entries are var() strings — canvas needs resolved colors.
function resolveColor(el, varStr, alpha) {
  const probe = document.createElement('span');
  probe.style.color = varStr;
  el.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  if (alpha == null) return c;
  const m2 = c.match(/rgba?\(([^)]+)\)/);
  if (!m2) return c;
  const [r, g, b] = m2[1].split(',').map((x) => parseFloat(x));
  return `rgba(${r},${g},${b},${alpha})`;
}

/** `names`: how many of them stand one below the other at the side: each is told (a bar without its name is nobody's), so the chart is as high as they need */
function chartHolder(body, tall, names = 0) {
  const holder = document.createElement('div');
  holder.className = 'udash-chart' + (tall ? ' udash-chart-tall' : '');
  if (names > 5) holder.style.height = `${90 + names * 15}px`;
  const canvas = document.createElement('canvas');
  holder.appendChild(canvas);
  body.appendChild(holder);
  return canvas;
}

// unit → axis id: first unit owns the primary axis, everything else shares
// the secondary (a third unit on one chart is past the point of readability).
function axisAssign(mlist) {
  const units = [...new Set(mlist.map((m) => m.unit))];
  return { units, idOf: (u) => (units.indexOf(u) > 0 ? 'sec' : 'pri') };
}

function scaleTicks(mlist, unit, colors) {
  const m = mlist.find((mm) => mm.unit === unit) || mlist[0];
  return { color: colors.dim, callback: (v) => m.fmt(v), maxTicksLimit: 6 };
}

// `raws` (B-d578 P1-b) = the usage row behind each category — a cost tooltip words ITS row («$x + unknown» / «price unknown»)
function commonOpts(mlist, colors, { horizontal, showLegend, raws = null } = {}) {
  const { units, idOf } = axisAssign(mlist);
  const valueAxis = horizontal ? 'x' : 'y';
  const catAxis = horizontal ? 'y' : 'x';
  const scales = {
    [catAxis]: { ticks: { color: colors.dim, ...(horizontal ? { autoSkip: false } : { autoSkip: true, maxTicksLimit: 12 }) }, grid: { display: false } },
    pri: { axis: valueAxis, position: horizontal ? 'bottom' : 'left', beginAtZero: true,
      ticks: scaleTicks(mlist, units[0], colors), grid: { color: colors.grid } },
  };
  if (units.length > 1) {
    scales.sec = { axis: valueAxis, position: horizontal ? 'top' : 'right', beginAtZero: true,
      ticks: scaleTicks(mlist, units[1], colors), grid: { display: false } };
  }
  return {
    responsive: true, maintainAspectRatio: false, animation: { duration: 250 },
    indexAxis: horizontal ? 'y' : 'x',
    scales,
    plugins: {
      legend: { display: showLegend, labels: { color: colors.text, boxWidth: 10, boxHeight: 10, font: { size: 10 } } },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const m = mlist[ctx.datasetIndex] || mlist[0];
            const v = horizontal ? ctx.parsed.x : ctx.parsed.y;
            const raw = m.key === 'cost' && raws ? raws[ctx.dataIndex] : null;
            return `${m.label}: ${raw ? rowCost(raw) : m.fmt(v)}`;
          },
        },
      },
    },
  };
}

function chartBars(body, rows, mlist, panel, data, teams = {}) {
  if (!rows.length) return empty(body);
  const dimMeta = DIMENSIONS().find((d) => d.key === panel.dim);
  const horizontal = !dimMeta?.seq; // categorical reads better horizontally
  const canvas = chartHolder(body, false, horizontal ? rows.length : 0);
  const colors = themeColors(canvas);
  const { idOf } = axisAssign(mlist), opts = commonOpts(mlist, colors, { horizontal, showLegend: mlist.length > 1, raws: rows.map((r) => r.raw || null) });
  teamTips(opts, rows, { go: teams.go, metric: (ctx) => mlist[ctx.datasetIndex] || mlist[0] });
  if (panel.dim === 'project') folderTips(opts, rows.map((r) => r.raw.key), { folders: teams.folders, metric: (ctx) => mlist[ctx.datasetIndex] || mlist[0], side: canvas, rows: rows.map((r) => r.raw) });
  new Chart(canvas, {
    type: 'bar',
    data: {
      labels: rows.map((r) => String(r.key)),
      datasets: mlist.map((m, i) => ({
        label: m.label,
        data: rows.map((r) => r.values[i]),
        backgroundColor: resolveColor(canvas, PALETTE[i % PALETTE.length], 0.75),
        borderRadius: 3,
        [horizontal ? 'xAxisID' : 'yAxisID']: idOf(m.unit),
      })),
    },
    options: opts,
  });
}

function chartLine(body, rows, mlist, panel, data, teams = {}) {
  if (!rows.length) return empty(body);
  const canvas = chartHolder(body);
  const colors = themeColors(canvas);
  const { idOf } = axisAssign(mlist), opts = commonOpts(mlist, colors, { showLegend: mlist.length > 1, raws: rows.map((r) => r.raw || null) });
  teamTips(opts, rows, { go: teams.go, metric: (ctx) => mlist[ctx.datasetIndex] || mlist[0] });
  new Chart(canvas, {
    type: 'line',
    data: {
      labels: rows.map((r) => String(r.key)),
      datasets: mlist.map((m, i) => ({
        label: m.label,
        data: rows.map((r) => r.values[i]),
        borderColor: resolveColor(canvas, PALETTE[i % PALETTE.length]),
        backgroundColor: resolveColor(canvas, PALETTE[i % PALETTE.length], 0.10),
        fill: i === 0,
        tension: 0.25,
        pointRadius: rows.length > 40 ? 0 : 2,
        borderWidth: 2,
        yAxisID: idOf(m.unit),
      })),
    },
    options: opts,
  });
}

function chartPie(body, rows, mlist, panel, data, teams = {}) {
  if (!rows.length) return empty(body);
  const m = mlist[0]; // a donut is single-metric by nature — first metric wins
  const top = rows.slice(0, 7);
  const rest = rows.slice(7).reduce((s2, r) => s2 + r.value, 0);
  const restRaw = sumParts(rows.slice(7).map((r) => r.raw));   // B-d578 P1-b: «Other» adds its rows' unknown parts too
  const parts = rest > 0 || (m.key === 'cost' && unpricedOf(restRaw)) ? [...top, { key: t('Other'), value: rest, raw: restRaw }] : top;
  const total = parts.reduce((s2, r) => s2 + r.value, 0) || 1;
  const canvas = chartHolder(body);
  const colors = themeColors(canvas);
  const opts = {
      responsive: true, maintainAspectRatio: false, animation: { duration: 250 }, cutout: '58%',
      plugins: {
        legend: { position: 'right', labels: { color: colors.text, boxWidth: 9, boxHeight: 9, font: { size: 10 } } },
        tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${m.key === 'cost' && parts[ctx.dataIndex]?.raw ? rowCost(parts[ctx.dataIndex].raw) : m.fmt(ctx.parsed)} · ${Math.round((ctx.parsed / total) * 100)}%` } },
      },
    };
  teamTips(opts, parts, { go: teams.go, metric: () => m });
  if (panel.dim === 'project') folderTips(opts, top.map((r) => r.raw.key), { folders: teams.folders, metric: () => m });   // («Other» is no folder)
  new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: parts.map((r) => String(r.key)),
      datasets: [{
        data: parts.map((r) => r.value),
        backgroundColor: parts.map((_, i) => resolveColor(canvas, PALETTE[i % PALETTE.length], 0.85)),
        borderWidth: 0,
      }],
    },
    options: opts,
  });
}

// Split-series chart (2.99.3): one dataset per key of panel.splitBy, over the
// main dimension's categories — e.g. dim=day × splitBy=account answers "how
// many tokens did each account burn per day". Data = the server's 2-D pivot
// (same finalized cell shape as group rows). Single-metric by nature (the
// first selected metric); bars stack, lines overlay.
/** closure F28: ONE namer for a row of any renderer (the chart, the split legend, the table): its name; an unnamed conversation is
 *  «未命名的对话 · 8 位»; an origin by its words; else the key. */
function rowName(dim, key, name) {
  if (name) return String(name);
  if (dim === 'session') return t('Unnamed conversation · {id}', { id: String(key).slice(0, 8) });
  if (dim === 'origin') return originLabel(key);
  return String(key);
}

function chartSplit(body, data, panel, mlist, teams = {}) {
  const m = mlist[0];
  const pv = data.pivots?.[`${panel.dim}:${panel.splitBy}`];
  if (!pv || !pv.length) return empty(body);
  const dimMeta = DIMENSIONS().find((d) => d.key === panel.dim);
  const numericKeys = panel.dim === 'hour' || panel.dim === 'weekday';
  // lane ui-plain-words usage-3: a row is NAMED like the unsplit chart's (the groups' own names) — never a raw session id
  const rowBy = new Map((data.groups?.[panel.dim] || []).map((g) => [g.key, g])), dimNames = new Map([...rowBy].map(([k, g]) => [k, g.team ? teamName(g, t) : g.name || (panel.dim === 'origin' ? originLabel(g.key) : '')]));
  const labelOf = (k) => dimNames.get(k) || rowName(panel.dim, k, '');
  let rows = pv.map((r) => ({
    key: r.key, label: labelOf(r.key), team: (rowBy.get(r.key) || {}).team || null, members: r.members || [], cells: r.cells, raw: sumParts(Object.values(r.cells)),
    total: Object.values(r.cells).reduce((s2, c) => s2 + valueOf(c, m.key), 0),
  }));
  const smode = effectiveSort(panel, dimMeta);
  if (smode === 'axis') rows.sort((a, b) => (numericKeys ? Number(a.key) - Number(b.key) : String(a.key).localeCompare(String(b.key))));
  else { rows.sort((a, b) => (smode === 'asc' ? a.total - b.total : b.total - a.total)); if (!dimMeta?.seq) rows = m.key === 'cost' ? keepUnpriced(rows, panel.topN || 8) : rows.slice(0, panel.topN || 8); }
  // Series = top split keys by grand total; the tail folds into "Other" so a
  // session/project split stays readable.
  const totalsByS = {};
  for (const r of rows) for (const [k, c] of Object.entries(r.cells)) totalsByS[k] = (totalsByS[k] || 0) + valueOf(c, m.key);
  const sorted = Object.keys(totalsByS).sort((a, b) => totalsByS[b] - totalsByS[a]);
  const kept = sorted.slice(0, 6), rest = sorted.slice(6);
  const labMap = new Map((data.groups?.[panel.splitBy] || []).map((g) => [g.key, g.team ? teamName(g, t) : rowName(panel.splitBy, g.key, g.name)]));
  const horizontal = panel.chart === 'bars' && !dimMeta?.seq;
  const canvas = chartHolder(body, rows.length > 20, horizontal ? rows.length : 0);
  const colors = themeColors(canvas);
  const stacked = panel.chart === 'bars';
  const mkData = (k) => rows.map((r) => valueOf(r.cells[k] || {}, m.key));
  // Every dataset MUST bind to the configured 'pri' scale — unbound datasets
  // make Chart.js mint a phantom default axis next to the real one.
  const axisBind = { [horizontal ? 'xAxisID' : 'yAxisID']: 'pri' };
  const datasets = kept.map((k, i) => ({
    label: String(labMap.get(k) || k),
    data: mkData(k),
    raws: rows.map((r) => r.cells[k] || null),   // B-d578 P1-b: each point's own cell (its unknown part)
    ...axisBind,
    ...(stacked
      ? { backgroundColor: resolveColor(canvas, PALETTE[i % PALETTE.length], 0.75), borderRadius: 2 }
      : { borderColor: resolveColor(canvas, PALETTE[i % PALETTE.length]), backgroundColor: resolveColor(canvas, PALETTE[i % PALETTE.length], 0.10), tension: 0.25, pointRadius: rows.length > 40 ? 0 : 2, borderWidth: 2 }),
  }));
  if (rest.length) {
    datasets.push({
      label: t('Other'),
      data: rows.map((r) => rest.reduce((s2, k) => s2 + valueOf(r.cells[k] || {}, m.key), 0)),
      raws: rows.map((r) => sumParts(rest.map((k) => r.cells[k]))),
      ...axisBind,
      ...(stacked
        ? { backgroundColor: resolveColor(canvas, 'var(--text-dim)', 0.5), borderRadius: 2 }
        : { borderColor: resolveColor(canvas, 'var(--text-dim)'), tension: 0.25, pointRadius: 0, borderWidth: 1.5 }),
    });
  }
  const opts = commonOpts([m], colors, { horizontal, showLegend: true });
  // All datasets share ONE metric — tooltip names the SERIES, not the metric.
  opts.plugins.tooltip.callbacks.label = (ctx) => { const raw = m.key === 'cost' ? ctx.dataset.raws?.[ctx.dataIndex] : null; return `${ctx.dataset.label}: ${raw ? rowCost(raw) : m.fmt(horizontal ? ctx.parsed.x : ctx.parsed.y)}`; };
  // (a team in a cross: each part of its bar has its own three. Where the conversations are the series there is no figure of a member, and none is told)
  const nameOf = (r, k) => { const g = (rowBy.get(r.key) || {}).members || []; return (g.find((x) => x.key === k) || {}).name || null; }, partOf = (r, j) => r.members.map((x) => ({ key: x.key, name: nameOf(r, x.key), ...(j < kept.length ? x.cells[kept[j]] || {} : addFigures(rest.map((k) => x.cells[k]))) }));
  teamTips(opts, rows.map((r) => ({ raw: r })), { go: teams.go, metric: () => m, of: (i, j) => partOf(rows[i], j) });
  if (panel.dim === 'project') folderTips(opts, rows.map((r) => r.key), { folders: teams.folders, metric: () => m, side: horizontal ? canvas : null, rows: rows.map((r) => rowBy.get(r.key) || r) });
  if (stacked) {
    const catAxis = horizontal ? 'y' : 'x';
    opts.scales[catAxis].stacked = true;
    opts.scales.pri.stacked = true;
  }
  new Chart(canvas, { type: stacked ? 'bar' : 'line', data: { labels: rows.map((r) => String(r.label)), datasets }, options: opts });
}

function chartTable(body, rows, mlist, panel, data, teams = {}) {
  if (!rows.length) return empty(body);
  const tbl = document.createElement('table');
  tbl.className = 'udash-table';
  // Selected metrics ARE the columns; a lone metric gets requests+cost context.
  const keys = panelMetrics(panel);
  const cols = keys.length > 1 ? keys : [...new Set(['requests', keys[0] === 'cost' ? 'totalTokens' : 'cost', keys[0]])];
  tbl.innerHTML = `<tr><th></th>${cols.map((c) => `<th>${escHtml(metricOf(c).label)}</th>`).join('')}</tr>`;
  const rowOf = (raw, value, words) => { const tr = document.createElement('tr'); tr.innerHTML = `<td class="udash-td-key" title="${escHtml(words)}">${escHtml(words)}</td>` + cols.map((c) => `<td class="udash-td-num">${escHtml(c === 'cost' && raw ? rowCost(raw) : metricOf(c).fmt(raw ? valueOf(raw, c) : value))}</td>`).join(''); return tr; };
  for (const r of rows) {
    const tr = rowOf(r.raw, r.value, String(r.key)); tbl.appendChild(tr); if (panel.dim === 'project' && teams.folders) folderRow(tr, r.raw.key, keys[0], teams.folders); if (!(r.raw && r.raw.team)) continue;
    teamCell(tr.firstElementChild, r.raw);
    const lines = () => teamLines(r.raw, (x) => valueOf(x, keys[0])).map((l) => { const el = l.member ? rowOf(l.member, 0, memberName(l.member, t)) : rowOf(l.figures, 0, goneName(l, t)); el.className = 'usage-kin'; el.style.setProperty('--deep', String(l.depth || 0)); const add = (html) => el.firstElementChild.insertAdjacentHTML('beforeend', html); if (l.member && l.member.lead) add(` <span class="session-card-badge badge-team-lead">${escHtml(t('Lead'))}</span>`); if (l.by) add(`<span class="usage-sess-proj">${escHtml(memberNote(l, t))}</span>`); return el; });
    teamPress(tr, r.raw, { open: teams.open || new Set(), lines, unname: teams.unname });
  }
  body.appendChild(tbl);
}

function empty(body) {
  const e = document.createElement('div');
  e.className = 'usage-note';
  e.textContent = t('No data');
  body.appendChild(e);
}

// ── Panel + grid rendering ──

export function renderDashboard(container, data, panels, { onChange, pivotHere = null, partial = false, teams = {} }) {   // partial: B-cdad — an early answer, «so far» on every panel · teams: { open: the unfolded ones, asked: one whose row is to be shown, go(key): a press on one in a chart }
  PRICES_HELD = pricesHeldOf(data);   // r3748 should: set for THIS paint before any figure of it is worded (renderPanel sets it again)
  const grid = document.createElement('div');
  grid.className = 'udash-grid';
  // Attach BEFORE rendering panels: chart color resolution probes computed
  // styles (var(--accent) etc.) — in a detached tree they resolve to nothing
  // and every chart renders black (real regression).
  container.appendChild(grid);
  panels.forEach((panel, idx) => renderPanel(grid, data, panels, panel, idx, onChange, pivotHere, partial, teams));
  const add = document.createElement('button');
  add.className = 'udash-add';
  add.textContent = '+ ' + t('Add panel');
  add.onclick = (e) => openPanelEditor(e, null, (p) => onChange([...panels, p]));
  grid.appendChild(add);
  container.appendChild(grid);
}

function renderPanel(grid, data, panels, panel, idx, onChange, pivotHere, partial = false, teams = {}) {
  const mlist = panelMetrics(panel).map(metricOf);
  const dimMeta = DIMENSIONS().find((d) => d.key === panel.dim);
  const card = document.createElement('div');
  card.className = 'udash-panel' + (panel.span === 2 ? ' udash-span2' : '');
  const head = document.createElement('div');
  head.className = 'udash-panel-head';
  const mLabel = mlist.map((mm) => mm.label).join(' + ');
  const splitMeta = panel.splitBy ? DIMENSIONS().find((d) => d.key === panel.splitBy) : null;
  const title = panel.title || (panel.dim === 'total' ? mLabel
    : `${mLabel} · ${dimMeta?.label || panel.dim}${splitMeta ? ` × ${splitMeta.label}` : ''}`);
  head.innerHTML = `<span class="udash-panel-title" title="${escHtml(title)}">${escHtml(title)}</span>`;
  if (partial) { const p = document.createElement('span'); p.className = 'udash-panel-p'; p.textContent = t('so far'); head.appendChild(p); }   // B-cdad: a panel of an early answer is never read as the whole
  const tools = document.createElement('span');
  tools.className = 'udash-panel-tools';
  const edit = document.createElement('button');
  edit.className = 'udash-tool'; edit.textContent = '✎'; edit.title = t('Edit panel');
  edit.onclick = (e) => openPanelEditor(e, panel, (p) => {
    const next = panels.slice(); next[idx] = p; onChange(next);
  });
  const menu = document.createElement('button');
  menu.className = 'udash-tool'; menu.textContent = '⋯';
  menu.onclick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    showContextMenu(r.left, r.bottom + 4, [
      { label: t('Move left/up'), action: () => { if (idx > 0) { const n = panels.slice(); [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; onChange(n); } } },
      { label: t('Move right/down'), action: () => { if (idx < panels.length - 1) { const n = panels.slice(); [n[idx + 1], n[idx]] = [n[idx], n[idx + 1]]; onChange(n); } } },
      { label: panel.span === 2 ? t('Half width') : t('Full width'), action: () => { const n = panels.slice(); n[idx] = { ...panel, span: panel.span === 2 ? 1 : 2 }; onChange(n); } },
      { label: t('Remove panel'), action: () => onChange(panels.filter((_, i) => i !== idx)), style: 'color:var(--red, #e55)' },
    ]);
  };
  tools.append(edit, menu);
  head.appendChild(tools);
  const body = document.createElement('div');
  body.className = 'udash-panel-body';
  card.append(head, body);
  grid.appendChild(card); // must be IN the document before charts resolve theme colors
  // r3145 unit 2: a COST panel while the person's prices are held draws no figure and no bar (each would be a default price read as
  // theirs): the hold's words in its place
  PRICES_HELD = pricesHeldOf(data);
  if (PRICES_HELD && mlist.some((m) => m.key === 'cost')) { const n = document.createElement('div'); n.className = 'usage-note usage-prices-held'; n.textContent = heldWordsOf({ code: 'prices_unread' }); body.appendChild(n); return; }
  // Split-series route: line/bars with a splitBy render from the 2-D pivot.
  // Other chart types ignore the split (a donut/table of a cross isn't a thing).
  if (panel.splitBy && panel.splitBy !== panel.dim && panel.dim !== 'total' && (panel.chart === 'line' || panel.chart === 'bars')) {
    // B-f95d ②: no pivot in the answer yet ⇒ the window's pivotHere drew the
    // wait note and asks for it once this panel is on screen
    if (pivotHere && !pivotHere(`${panel.dim}:${panel.splitBy}`, body)) return;
    chartSplit(body, data, panel, mlist, teams);
    unpricedNote(card, data, mlist);
    return;
  }
  const rows = panelRows(data, panel, teams.asked);
  ({ stat: chartStat, bars: chartBars, line: chartLine, pie: chartPie, table: chartTable }[panel.chart] || chartBars)(body, rows, mlist, panel, data, teams);
  unpricedNote(card, data, mlist);
}
// A COST PANEL SAYS WHAT IT LEAVES OUT (B-d578 P1-b): its figures are the PRICED part; when the window's range holds a
// provider's model with no price row, the panel says so under its chart (an unknown price never reads as a smaller bill)
function unpricedNote(card, data, mlist) {
  if (!mlist.some((m) => m.key === 'cost') || !unpricedOf(data && data.totals)) return;
  const note = costWords(data.totals, t, fmtCost, fmtTok, { pricesHeld: PRICES_HELD }).note;   // r3748 should: the held option here too (held: no note)
  if (!note) return;
  const n = document.createElement('div');
  n.className = 'usage-note usage-unpriced-note';
  n.textContent = note;
  card.appendChild(n);
}

// Panel editor popover — metric / dimension / chart / topN selects.
function openPanelEditor(e, existing, commit) {
  // Cursor-anchored: the "+ Add panel" button spans the full grid width, so
  // its left edge reads as detached from the click.
  const pop = createPopover(e.currentTarget, 'udash-editor', { position: 'cursor', x: e.clientX, y: e.clientY + 6 });
  const panel = { metric: 'cost', dim: 'day', chart: 'line', span: 1, topN: 8, ...(existing || {}) };
  const sel = (label, options, cur, onSet) => {
    const wrap = document.createElement('label');
    wrap.className = 'udash-editor-row';
    const span = document.createElement('span'); span.textContent = label;
    const s = document.createElement('select');
    s.className = 'task-log-sessfilter';
    for (const o of options) {
      const op = document.createElement('option');
      op.value = o.key; op.textContent = o.label; op.selected = o.key === cur;
      s.appendChild(op);
    }
    s.onchange = () => onSet(s.value);
    wrap.append(span, s);
    pop.appendChild(wrap);
    return s;
  };
  // Metrics: MULTI-select — checkbox list (the whole point of 2.97.0).
  {
    const wrap = document.createElement('div');
    wrap.className = 'udash-editor-row udash-editor-metrics';
    const span = document.createElement('span'); span.textContent = t('Metrics');
    const list = document.createElement('div');
    list.className = 'udash-metric-list';
    const chosen = new Set(panelMetrics(panel));
    for (const mm of METRICS()) {
      const lab = document.createElement('label');
      lab.className = 'udash-metric-check';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = chosen.has(mm.key);
      cb.onchange = () => {
        if (cb.checked) chosen.add(mm.key); else if (chosen.size > 1) chosen.delete(mm.key); else cb.checked = true;
        panel.metrics = METRICS().map((x) => x.key).filter((k) => chosen.has(k));
        panel.metric = panel.metrics[0];
      };
      lab.append(cb, document.createTextNode(mm.label));
      list.appendChild(lab);
    }
    wrap.append(span, list);
    pop.appendChild(wrap);
  }
  sel(t('Group by'), DIMENSIONS(), panel.dim, (v) => { panel.dim = v; });
  // Series split — the 2nd dimension (day×account etc.). Line → one line per
  // key, bars → stacked. Only meaningful on those two chart types.
  sel(t('Split series by'), [{ key: '', label: t('None') }, ...DIMENSIONS().filter((d) => d.key !== 'total')],
    panel.splitBy || '', (v) => { if (v) panel.splitBy = v; else delete panel.splitBy; });
  sel(t('Chart'), CHARTS(), panel.chart, (v) => { panel.chart = v; });
  // Sort (2.181.0, user request): '' = dimension default (axis for sequential,
  // value desc for categorical)
  sel(t('Sort'), [
    { key: '', label: t('Default (by dimension)') },
    { key: 'axis', label: t('Axis / name order') },
    { key: 'desc', label: t('Value (high → low)') },
    { key: 'asc', label: t('Value (low → high)') },
  ], panel.sort || '', (v) => { if (v) panel.sort = v; else delete panel.sort; });
  sel(t('Top N'), [5, 8, 10, 15, 25].map((n) => ({ key: String(n), label: String(n) })), String(panel.topN || 8), (v) => { panel.topN = Number(v); });
  sel(t('Width'), [{ key: '1', label: t('Half') }, { key: '2', label: t('Full') }], String(panel.span || 1), (v) => { panel.span = Number(v); });
  const actions = document.createElement('div');
  actions.className = 'udash-editor-actions';
  const ok = document.createElement('button');
  ok.className = 'btn-create';
  ok.textContent = existing ? t('Apply') : t('Add');
  ok.onclick = () => { pop.remove(); commit(panel); };
  actions.appendChild(ok);
  pop.appendChild(actions);
}
