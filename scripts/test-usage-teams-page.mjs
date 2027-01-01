#!/usr/bin/env node
// A TEAM IN THE USAGE WINDOW, DRAWN WITHOUT A BROWSER: the real window (src/lib/usage-window.js with the real panels) writes into a small document (scripts/lib/page-dom.mjs), its charts are caught instead of drawn, and its figures come from the
// hub's own fold over a made-up ledger. What a width does, and a real mouse, is asked of a browser in scripts/test-usage-teams-chrome.mjs.
//   ① a team in a chart: one bar, the three in its tip, each part of a split by itself · ② the press in a chart leads to its row, unfolded, whatever is drawn again meanwhile, and back · ③ the table: a press, a second one, what stands below
//   ④ a table among the panels · ⑤ nothing of it where there is no team, and no name is read as markup
import { anchored, scratchDir, scratchHome } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { El, installPageDom } from './lib/page-dom.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, register } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(import.meta.dirname, '..'), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('uteams-dom-home');
const { ok: said, report } = checker(), ok = (is, name, more) => said(!!is, name, more), J = JSON.stringify, same = (a, b) => J(a) === J(b), M = mutantCopies('usage-teams-page', REPO), turn = (ms = 0) => new Promise((r) => setTimeout(r, ms)), till = async (fn) => { for (let i = 0; i < 200; i++) { const v = fn(); if (v) return v; await turn(5); } return fn(); };

// chart.js draws on a canvas, which there is none of here: a stand-in keeps what it was given
const STUB = `globalThis.__charts = globalThis.__charts || new Map(); export class Chart { constructor(c, o) { this.canvas = c; this.o = o; globalThis.__charts.set(c, this); } destroy() { globalThis.__charts.delete(this.canvas); } static register() { } static getChart(c) { return globalThis.__charts.get(c) || null; } } ${['LineController', 'BarController', 'DoughnutController', 'LineElement', 'PointElement', 'BarElement', 'ArcElement', 'CategoryScale', 'LinearScale', 'Tooltip', 'Legend', 'Filler'].map((n) => `export const ${n} = {};`).join(' ')}`;
register(`data:text/javascript,${encodeURIComponent(`const S = { 'chart.js': ${J(STUB)}, build: 'export const BUILD_VERSION = "0";' }; export async function resolve(s, c, n) { const k = s === 'chart.js' ? s : s.endsWith('build-version.js') ? 'build' : null; return k ? { url: 'data:text/javascript,' + encodeURIComponent(S[k]), format: 'module', shortCircuit: true } : n(s, c); }`)}`);

const dom = installPageDom(); globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() { }, removeItem() { } }; globalThis.getComputedStyle = () => ({ getPropertyValue: () => '', color: 'rgb(1, 2, 3)' }); dom.document.hidden = false; El.prototype.getContext = () => new Proxy({}, { get: () => () => { }, set: () => true }); globalThis.IntersectionObserver = undefined;   // (nothing is laid out here: whatever is drawn is in sight)

// ── the figures: the hub's own fold
const dir = scratchDir('uteams-dom'), hist = path.join(dir, 'data/usage-history'), { UsageHistory } = at('src/usage-history.js'), NOW = Date.now(), D = 86400e3, rows = []; fs.mkdirSync(hist, { recursive: true });
const put = (sid, k, o = {}) => { const ts = NOW - (o.ago || 2) * D; rows.push({ rid: `r${rows.length}`, mid: `m${rows.length}`, ts, sid, be: 'claude', mode: 'chat', model: 'claude-opus-4-8', acct: null, atype: 'global', cwd: '/srv/x', i: 0, cw5: 0, cw1: 0, cr: 0, o: k * 1000, origin: o.origin || 'main' }); };
put('lead', 10); put('lead', 30, { origin: 'subagent' }); put('a', 50); put('b', 20, { ago: 3 }); put('b', 2, { origin: 'workflow' }); put('c', 5); put('gone1', 8); put('gone2', 4); put('out', 1); put('own', 60); put('other', 15); for (let i = 0; i < 14; i++) put(`x${i}`, 11 + i / 10);
for (const r of rows.sort((x, y) => x.ts - y.ts)) fs.appendFileSync(path.join(hist, `events-${new Date(r.ts).toISOString().slice(0, 7)}.ndjson`), J(r) + '\n');
const uh = new UsageHistory({ dataDir: path.join(dir, 'data'), homeDir: process.env.HOME, resolveAccount: () => null }), member = (key, name, o = {}) => ({ key, as: `claude:${key}`, name, by: 'lead', ...o }), SPAN = (sid) => ({ sid, key: sid, from: 0, till: Infinity });
const TEAM = { id: 'T-1', title: 'Harbour <b>works</b>', lead: 'lead', members: [member('lead', 'The lead', { by: null }), member('a', 'Drawings'), member('b', 'Quay 3', { by: 'a' }), member('c', '<i>Costs</i>'), member('gone1', 'Old plans', { left: 'archived' }), member('gone2', 'Photos', { left: 'archived' }), member('out', 'Talks', { left: 'out' })], spans: ['lead', 'a', 'b', 'c', 'gone1', 'gone2', 'out'].map(SPAN) };
const asks = []; let teams = [TEAM]; globalThis.fetch = async (url) => { const q = new URL(url, 'http://x'); if (q.pathname !== '/api/usage-stats') return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ hosts: {} }), text: async () => '{"hosts":{}}' }; asks.push(q.search); const pivots = (q.searchParams.get('pivot') || '').split(',').filter(Boolean).map((p) => p.split(':')), a = await uh.aggregateAsync({ from: NOW - 30 * D, teams, pivots }), body = J(q.searchParams.get('only') ? { pivots: a.pivots || {} } : a); return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => JSON.parse(body), text: async () => body }; };

const WF = 'src/lib/usage-window.js', DF = 'src/lib/usage-dashboard.js', { openUsageWindow } = await import(path.join(REPO, WF)); await import(path.join(REPO, 'src/lib/team-window.js')).catch(() => { });
/** the window, open, with these panels; `open`: another copy of it */
async function page({ panels = null, open = openUsageWindow } = {}) {
  const content = dom.document.createElement('div'), settings = new Map(panels ? [['usage.dashboard', panels]] : []), wins = new Map(); dom.document.body.appendChild(content);
  const win = open({ settings: { get: (k) => settings.get(k), set: (k, v) => settings.set(k, v) }, wm: { windows: wins, revealWindow() { }, createWindow(o) { const w = { id: 'w', type: o.type, content, onClose: null }; wins.set('w', w); return w; } } }); await till(() => content.querySelectorAll('.udash-panel').length);
  const charts = () => content.querySelectorAll('canvas').map((c) => globalThis.__charts.get(c)).filter(Boolean), withTeam = async () => till(() => charts().find((c) => c.o.data.labels.some((l) => /Harbour/.test(l))));
  const lines = () => content.querySelectorAll('.usage-sess-tbl tr, .udash-table tr').filter((r) => r.className === 'usage-kin' && !r.hidden).map((r) => r.children[0].querySelector('.usage-bar-label')?.textContent ?? r.children[0].textContent.trim());
  return { win, content, charts, withTeam, lines, row: () => content.querySelector('.usage-team-row'), close: () => { win.onClose?.(); content.remove(); } };
}
/** what the tip of category `i` says, in data row `j`, and a press on it */
const tip = (c, i, j = 0) => c.o.options.plugins.tooltip.callbacks.afterLabel?.({ dataIndex: i, datasetIndex: j }), press = (c, i) => c.o.options.onClick?.({}, [{ index: i }]), teamIn = (c) => c.o.data.labels.findIndex((l) => /Harbour/.test(l));

console.log('① a team in a chart');
const P = await page(), C = await P.withTeam(), i = C ? teamIn(C) : -1, parts = C ? C.o.data.datasets.map((d) => d.label) : [];
ok(C && i === 0 && C.o.data.labels[0] === 'Team: Harbour <b>works</b>' && !C.o.data.labels.some((l) => /The lead|Drawings|Quay|Costs|Old plans/.test(l)) && C.o.data.labels.length === 10, 'one bar, in its place by the whole sum, called a team; none of its members has one', C && C.o.data.labels);
ok(C && same(tip(C, 0, parts.indexOf('Conversation')), ['Used most in it:', 'Drawings: $1.25', 'Quay 3: $0.50', 'The lead: $0.25']) && same(tip(C, 0, parts.indexOf('Subagents')), ['Used most in it:', 'The lead: $0.75']) && tip(C, 1, 0) === undefined, 'the tip of each part names the three that used most in that part; a conversation of nobody\'s has no such lines', C && [parts, tip(C, 0, 0), tip(C, 0, 1)]);
ok(C && typeof C.o.options.onHover === 'function' && (() => { const el = { style: {} }; C.o.options.onHover({ native: { target: el } }, [{ index: 0 }]); const a = el.style.cursor; C.o.options.onHover({ native: { target: el } }, [{ index: 1 }]); return a === 'pointer' && el.style.cursor === ''; })(), 'the hand over it says that it can be pressed, and over another bar it does not');

console.log('② the press leads to its row');
press(C, 1); ok(!P.content.querySelector('.usage-sess-tbl') && P.content.querySelectorAll('.udash-panel').length === 10, 'a press on a bar of nobody\'s leads nowhere'); press(C, 0); const row = await till(() => P.row()); await turn(30);
ok(row && P.row().classList.contains('is-open') && same(P.lines(), ['The leadLead', 'Drawings', 'Quay 3', '<i>Costs</i>', 'Archived: 2', 'In the team no more: 1']), 'in the classic view\'s table, unfolded: whoever leads, the others by what they used, the one that a member opened below it, and who is gone', P.lines());
const back = P.content.querySelector('.usage-back'); ok(back && /Back to dashboard/.test(back.textContent), 'there is a way back to the panels'); P.win._reloadUsage(); await turn(60); ok(P.row()?.classList.contains('is-open') && P.content.querySelector('.usage-back'), 'an answer that comes meanwhile draws it again as it was, unfolded', P.lines());
P.content.querySelector('.usage-back').onclick(); ok(await till(() => P.content.querySelectorAll('.udash-panel').length === 10) && !P.content.querySelector('.usage-back'), '…and the panels are back');

console.log('③ the table');
press(await P.withTeam(), 0); await till(() => P.row()); const sums = () => { const usd = (r) => Number(r.children.at(-1).textContent.replace(/[$,]/g, '')), rs = P.content.querySelectorAll('.usage-sess-tbl tr'); return [usd(P.row()), Math.round(100 * rs.filter((r) => r.className === 'usage-kin').reduce((n, r) => n + usd(r), 0)) / 100]; }, [whole, all] = sums();
ok(whole === 3.25 && Math.abs(whole - all) < 0.02, 'the lines below it make up its figure', [whole, all]); P.row().onclick(); ok(!P.row().classList.contains('is-open') && !P.lines().length && P.row().querySelector('.usage-fold').getAttribute('aria-expanded') === 'false', 'a press hides them'); P.row().onclick(); ok(P.lines().length === 6 && /Harbour.*: Hide its members/.test(P.row().querySelector('.usage-fold').getAttribute('aria-label')), 'a second one shows them, and the arrow says what the next one does', P.row().querySelector('.usage-fold').getAttribute('aria-label'));
ok(!P.content.querySelector('.usage-sess-tbl b') && !P.content.querySelector('.usage-sess-tbl i'), 'a name is words, never markup'); const deep = P.content.querySelectorAll('.usage-kin').map((r) => r.style.getPropertyValue('--deep')); ok(same(deep.slice(0, 4), ['0', '0', '1', '0']), 'the one below its opener is set in', deep); P.close();

console.log('④ a table among the panels');
const own = [{ metrics: ['totalTokens'], dim: 'session', chart: 'pie', span: 1, topN: 8 }, { metrics: ['totalTokens'], dim: 'session', splitBy: 'origin', chart: 'bars', span: 1, topN: 4 }, { metrics: ['cost', 'requests'], dim: 'session', chart: 'table', span: 2, topN: 4 }, { metrics: ['cost'], dim: 'day', splitBy: 'session', chart: 'bars', span: 2 }], Q = await page({ panels: own }), pie = await Q.withTeam();
ok(same(tip(pie, teamIn(pie)), ['Used most in it:', 'Drawings: 50.0k', 'The lead: 40.0k', 'Quay 3: 22.0k']), 'a slice says the three by the panel\'s own measure', tip(pie, teamIn(pie))); press(pie, teamIn(pie)); await till(() => Q.row()?.classList.contains('is-open')); ok(Q.content.querySelector('.udash-table .usage-team-row.is-open') && same(Q.lines(), ['The lead Lead', 'Drawings', 'Quay 3', '<i>Costs</i>', 'Archived: 2', 'In the team no more: 1']) && !Q.content.querySelector('.usage-back') && Q.content.querySelectorAll('.udash-panel').length === 4, 'the press leads to the table that is there, and the panels stay', Q.lines());
const day = await till(() => Q.charts().find((c) => c.o.data.datasets.length > 3)); ok(day && day.o.data.datasets.filter((d) => /Harbour|lead|Drawings/.test(d.label)).length === 1 && !day.o.options.onClick, 'a day by conversation: the team is one colour, and no member is told', day && day.o.data.datasets.map((d) => d.label)); Q.close();

console.log('⑤ no team, and the controls');
teams = []; const N = await page({ panels: own.slice(0, 3) }); await till(() => N.charts().length > 1); ok(!N.row() && N.charts().every((c) => !c.o.options.onClick && !c.o.options.plugins.tooltip.callbacks.afterLabel) && N.content.querySelectorAll('.udash-table tr').length === 5, 'where there is no team the charts and the table are as they were'); N.close(); teams = [TEAM];
const red = async (from, to, name) => { const d = M.write(DF, anchored(text(DF), from, to, name), name, { esm: true }), w = M.write(WF, anchored(text(WF), "registerWindowType({\n  type: 'usage'", "void ({\n  type: 'usage'", name).replace("'./usage-dashboard.js'", J(new URL(`file://${d}`).href)), `${name}-w`, { esm: true }); return (await import(w)).openUsageWindow; };
const mute = await page({ open: await red('if (!rows.some((r, i) => teamAt(i))) return;', 'return;', 'charts-know-no-team') }), mc = await mute.withTeam(); press(mc, 0); await turn(20); ok(tip(mc, 0) === undefined && !mute.row(), 'RED CONTROL (a chart that knows of no team): no names in the tip, and the press leads nowhere'); mute.close();
const shut = await page({ open: await red('  show(open.has(row.key));\n', '  show(false);\n', 'never-open') }); press(await shut.withTeam(), 0); await till(() => shut.row()); await turn(20); ok(shut.row() && !shut.lines().length, 'RED CONTROL (the table does not ask which are open): the press in a chart leads to a row that says nothing'); shut.close();
dom.restore(); report();
