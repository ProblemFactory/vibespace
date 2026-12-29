#!/usr/bin/env node
// THE MAP STRIP BESIDE A CHAT, AS ROWS AND AS ONE DRAWING (主开发 r19473). In-process: PURE src/strip-rows.js, the REAL class of
// src/lib/chat-minimap.js over a small stand-in page, and the three real builders of the turns it draws. The picture itself (its pixels, a hand on
// it, the cost of a page) is read in a real Chrome by test-minimap-jump §3d and by test-hand-follows-chrome.
//   §1 the rows: every user turn counted once, whatever its number; the drawing bounded by the strip's height; whose a mark is
//   §2 the paths: no seam, no number that is none, the compactions beside the band
//   §2b the hand: on the whole file's map it finds the person's nearest message
//   §3 the class: the same elements at twenty turns and at thousands; one draw a frame; a draw at no height stays owed; the lit mark and the label
//   §3b the outline: it draws the rows that are seen, and asks all of them
//   §4 what the person typed while the agent worked: the same marks live, by index and by the whole file's map
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const { ok, report } = checker(), J = JSON.stringify, read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const ROWS_JS = 'src/strip-rows.js', MAP_JS = 'src/lib/chat-minimap.js', MU = mutantCopies('strip-rows', REPO);
const S = require(path.join(REPO, ROWS_JS));
/** the module with one line of it changed */
const red = (from, to, what) => { const m = { exports: {} }; new Function('module', 'exports', anchored(read(ROWS_JS), from, to, what))(m, m.exports); return m.exports; };

// ── made-up conversations: `n` turns over some busy days, one in `every` the person's ──
const rnd = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const T0 = Date.UTC(2026, 0, 5, 8), DAY = 864e5;
const talk = (n, every = 40, seed = 7) => { const r = rnd(seed), days = Math.max(1, Math.round(n / 1000)), out = []; for (let i = 0; i < n; i++) out.push(T0 + Math.floor(r() * r() * days) * DAY + r() * 8 * 36e5); return out.sort((a, b) => a - b).map((ts, i) => ({ ts, line: i * 3, preview: `turn ${i}`, ...(i % 700 === 699 ? { isCompact: true, other: 'compact' } : i % every ? { other: 'notice' } : {}) })); };
const byTime = (turns, height = 800, more = {}) => ({ mode: 'time', turns, first: Math.min(...turns.map((t) => t.ts)), last: Math.max(...turns.map((t) => t.ts)), height, ...more });
const byIndex = (turns, total, height = 800) => ({ mode: 'index', turns, total, height });
const sum = (rows, kinds) => rows.filter((r) => kinds.includes(r.kind)).reduce((s, r) => s + r.n, 0), of = (rows, kind) => rows.filter((r) => r.kind === kind), USER = ['own', 'other', 'compact'];
const LONG = talk(26000), SHORT = talk(20, 4);

console.log('§1 the rows');
await leg('§1', async () => {
  const t = S.stripRows(byTime(LONG)), carded = LONG.map((x, i) => ({ ...x, startIdx: i * 7, role: 'user' })), x = S.stripRows(byIndex(carded, LONG.length * 7));
  ok([t, x].every(({ rows }) => sum(rows, USER) === LONG.length && sum(rows, ['own']) === LONG.filter((l) => !l.other).length && sum(rows, ['compact']) === LONG.filter((l) => l.isCompact).length), 'by time and by index every turn stands in one row, under its own kind', [t, x].map(({ rows }) => USER.map((k) => sum(rows, [k]))));
  ok([t, x].every(({ rows }) => rows.length <= 800 / 2 * 2 + 800 / 6 + 1) && S.stripRows(byTime(SHORT)).rows.length <= SHORT.length, `…in a list bounded by the height: ${t.rows.length} rows for ${LONG.length} turns`);
  const low = [1, 2, 3, 7, 40, 811].map((h) => { const { rows } = S.stripRows(byTime(LONG, h, { unknown: [{ ts: T0 + 1e12, n: 2 }] })); return rows.every((r) => r.y >= 0 && r.y + r.h <= h) && (h < 2 ? rows.length === 0 : rows.length > 0); });
  const newest = S.stripRows(byTime(SHORT)).rows.filter((r) => r.y + r.h === 800);
  ok(low.every(Boolean) && newest.length === 1, 'at any height every row stands inside the strip, the newest turn\'s with them; no height, no rows', { low, newest });
  const noEnd = red('Math.min(lines - 1, Math.floor(p * height / LINE))', 'Math.floor(p * height / LINE)', 'the clamp at the end').stripRows(byTime(talk(21, 4))); ok(noEnd.rows.some((r) => r.kind === 'own' && r.y + r.h > 800), 'RED (no clamp): the newest one is below the strip', noEnd.rows.slice(-2));

  // whose: a list by index holds the first card of every turn, whoever wrote it; the whole file's names no role
  const mixed = [{ role: 'system', startIdx: 0 }, { role: 'user', startIdx: 1 }, { role: 'assistant', startIdx: 9 }, { role: 'user', startIdx: 20, other: 'peer' }, { role: 'system', startIdx: 30, isCompact: true }], kinds = (M, turns, state) => M.stripRows({ ...state, turns, height: 800 }).rows.map((r) => r.kind).sort().join();
  ok(kinds(S, mixed, { mode: 'index', total: 40 }) === 'other,own' && S.stripRows({ mode: 'index', turns: mixed, total: 40, height: 800 }).at.map((p) => p !== null).join() === 'false,true,false,true,false', 'a card of the program\'s or the agent\'s that opens a turn is no mark; the person\'s is, and so is another\'s message', kinds(S, mixed, { mode: 'index', total: 40 }));
  ok(kinds(S, [{ ts: 1 }, { ts: 5, other: 'notice' }], { mode: 'time', first: 1, last: 9 }) === 'other,own', 'a row that names no role is a user turn (the whole file\'s map holds nothing else)');
  const anyRole = red("if (!turn || (turn.role && turn.role !== 'user')) return null;", 'if (!turn) return null;', 'the role'), noRole = red("(turn.role && turn.role !== 'user')", "turn.role !== 'user'", 'a row without a role');
  ok(kinds(anyRole, mixed, { mode: 'index', total: 40 }).split(',').filter((k) => k === 'own').length === 3 && kinds(noRole, [{ ts: 1 }, { ts: 5 }], { mode: 'time', first: 1, last: 9 }) === '', 'RED: any role taken, the agent\'s own cards are the person\'s lines; only the word taken, the whole file\'s map is empty');

  // the ground: as strong as its line is crowded, whatever one crowd elsewhere holds
  const crowd = (n, at) => Array.from({ length: n }, () => ({ startIdx: at, role: 'user', other: 'notice' })), days = [...crowd(12, 0), ...crowd(6, 100), ...crowd(1, 200), ...Array.from({ length: 30 }, (_, i) => crowd(12, 300 + i * 10)).flat()], lv = (M, turns) => of(M.stripRows(byIndex(turns, 1000)).rows, 'other').slice(0, 3).map((r) => r.level);
  const before = lv(S, days), after = lv(S, [...days, ...crowd(5000, 900)]);
  ok(before.join() === '4,3,2' && after.join() === before.join(), 'the ground has four steps by how many turns share a line, and one crowd of thousands leaves the rest as they were', { before, after });
  const top = lv(red('full[Math.ceil(full.length * 0.95) - 1]', 'full[full.length - 1]', 'the fullest line for a full one'), [...days, ...crowd(5000, 900)]); ok(top.join() === '1,1,1', 'RED (a full line is the fullest one): everything else fades to the palest step', top);

  // times that are not in order, times that are none
  const odd = [{ ts: 50 }, { ts: 10 }, { ts: 90 }, { ts: NaN }, { ts: undefined, other: 'notice' }], o = S.stripRows({ mode: 'time', turns: odd, first: 10, last: 90, height: 800 });
  ok(o.at.slice(0, 3).join() === '0.5,0,1' && o.at[3] === null && o.at[4] === null && sum(o.rows, USER) === 3, 'a turn stands at its own time, in whatever order the file has them; one with no time is no mark', o);

  // compactions close together are one mark that says how many; the marks are never a wall
  const many = Array.from({ length: 500 }, (_, i) => ({ ts: T0 + i * 1000, isCompact: true, other: 'compact' })), c = of(S.stripRows(byTime([...many, { ts: T0 + 2e6, other: 'notice' }])).rows, 'compact');
  ok(sum(c, ['compact']) === 500 && c.every((r, i) => r.h <= 3 && (!i || r.y - c[i - 1].y >= 6)) && c.length <= 67 && S.rowOf(c, 'compact', 0).of.includes(0) && S.rowOf(c, 'compact', 499) === c.at(-1), `500 compactions in the busy part of a strip: ${c.length} marks, three px of six at most, each with its count`, c.slice(0, 2));

  // what nobody could read
  const run = { ts: T0 + 50e3, n: 3 }, full = [{ ts: T0 }, { ts: T0 + 100e3 }, ...Array.from({ length: 200 }, (_, i) => ({ ts: T0 + i * 500, other: 'notice' }))], u = S.stripRows(byTime(full, 800, { unknown: [run] })), hole = of(u.rows, 'unknown')[0], under = of(u.rows, 'other').filter((r) => r.y >= hole.y && r.y < hole.y + hole.h);
  ok(hole.n === 3 && hole.of.join() === '0' && hole.y === 400 && under.length > 0 && under.every((r) => r.level === 0) && sum(u.rows, USER) === full.length && of(u.rows, 'other').filter((r) => !under.includes(r)).every((r) => r.level > 0), 'lines nobody could read stand at their place with their number; the ground under them is counted and not painted', { hole, under });
  const alone = S.stripRows({ mode: 'time', turns: [], first: 0, last: 0, height: 800, unknown: [{ ts: 0, n: 2 }] }).rows; ok(alone.length === 1 && alone[0].kind === 'unknown' && alone[0].y === 0, '…also where no turn could be judged at all', alone);
});

console.log('\n§2 the paths');
await leg('§2', async () => {
  const boxes = (d) => [...d.matchAll(/M(-?[\d.]+) (\d+)h([\d.]+)v(\d+)h-[\d.]+z/g)].map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] })), t = S.stripRows(byTime(LONG, 800, { unknown: [{ ts: T0 + DAY, n: 4 }] })), d = S.stripPaths(t.rows), all = Object.values(d).join('');
  ok(J(Object.keys(d)) === J(S.STRIP_PATHS) && S.STRIP_PATHS.length === 7 && S.STRIP_PATHS.at(-1) === 'own' && all.replace(/M-?[\d.]+ \d+h[\d.]+v\d+h-[\d.]+z/g, '') === '' && all.length < 40000, `seven paths, the person's painted last, of plain numbers alone: ${all.length} characters for ${LONG.length} turns`, all.slice(0, 200));
  const area = (list) => list.reduce((s, b) => s + b.h, 0), byLevel = (n) => of(t.rows, 'other').filter((r) => r.level === n), solid = S.stripPaths(Array.from({ length: 50 }, (_, i) => ({ kind: 'other', y: i * 2, h: 2, n: 9, level: 4 })));
  ok(solid.ground4 === 'M0 0h1v100h-1z' && [1, 2, 3, 4].every((n) => area(boxes(d['ground' + n])) === byLevel(n).length * 2), 'lines of one step that touch are one piece, no seam between them, and nothing of them is lost', solid);
  ok(boxes(d.compact).length > 0 && boxes(d.compact).every((b) => b.x === S.VIEW_X.from && b.x + b.w <= 0) && [d.own, d.ground1, d.ground4].every((p) => boxes(p).every((b) => b.x === 0 && b.w === 1)) && boxes(d.unknown).length === 3 && boxes(d.unknown).every((b) => b.x >= 0 && b.x + b.w <= 1 && b.w < 0.4), 'a compaction stands beside the band and never over it; lines not read are dashes across it', { compact: d.compact.slice(0, 80), unknown: d.unknown });
});

console.log('\n§2b the hand on the whole file\'s map');
await leg('§2b', async () => {
  const many = talk(26000, 26, 3), H = 800, handOf = (M, turns) => { const st = byTime(turns, H), { rows, at } = M.stripRows(st), order = M.stripOrder(turns, at); return { rows, at, order, pick: (y) => M.stripPick({ order, at, y, height: H }) }; };
  const h = handOf(S, many), own = many.map((t, i) => (S.kindOf(t) === 'own' ? i : -1)).filter((i) => i >= 0), reach = (hand) => { const picked = new Set(Array.from({ length: H }, (_, y) => hand.pick(y))), said = new Set(of(hand.rows, 'own').filter((r) => r.of.some((i) => picked.has(i))).flatMap((r) => r.of)); return [own.filter((i) => picked.has(i)).length, own.filter((i) => !picked.has(i) && said.has(i)).length, own.filter((i) => !picked.has(i) && !said.has(i)).length]; };
  const got = reach(h); ok(got[2] === 0 && got[0] > 100, `each of them is the one a hand means at some px of the strip (${got[0]}), or is counted beside the one that is (${got[1]})`, got);
  const today = red('  if (Math.min(above, below) <= REACH) return above <= below ? own[k - 1] : own[k];\n', '', 'the person\'s nearest'), lost = reach(handOf(today, many)); ok(lost[2] > lost[0], `RED (the last turn at or before the hand, whoever's): ${lost[2]} of them are met nowhere`, lost);
  // against the plain reading of the rule, at every px, over times in and out of order
  const plain = (turns, at, y) => { const near = (i) => Math.abs(at[i] * H - y), mine = turns.map((_, i) => i).filter((i) => S.kindOf(turns[i]) === 'own' && near(i) <= 5).sort((a, b) => near(a) - near(b)); if (mine.length) return near(mine[0]); const before = turns.map((_, i) => i).filter((i) => at[i] * H <= y); return before.length ? Math.max(...before.map((i) => at[i])) : Math.min(...at); };
  const few = talk(300, 9, 5), mixed = [...few.slice(150), ...few.slice(0, 150)], wrong = [few, mixed].map((turns) => { const x = handOf(S, turns); return Array.from({ length: H }, (_, y) => { const i = x.pick(y), d = Math.abs(x.at[i] * H - y), want = plain(turns, x.at, y); return S.kindOf(turns[i]) === 'own' && d <= 5 ? Math.abs(d - want) < 1e-9 : x.at[i] === want; }).filter((v) => !v).length; });
  ok(wrong.join() === '0,0', 'at every px: the person\'s nearest within five px, else the last turn before the hand, whatever order the file has them in', wrong);
  const end = few.at(-1).ts + 6e5, newest = [...few, { ts: end }, { ts: end + 1000, other: 'notice' }], e = handOf(S, newest), snaps = handOf(red('  if (y >= height) return all[all.length - 1];\n', '', 'the strip\'s end'), newest); ok(e.pick(H) === newest.length - 1 && e.pick(H + 40) === newest.length - 1 && e.pick(H - 3) === newest.length - 2 && snaps.pick(H) === newest.length - 2 && S.stripPick({ order: S.stripOrder([], []), at: [], y: 3, height: H }) === -1, 'the strip\'s end and below it: the newest turn, whoever wrote it, also right behind a message of the person\'s (RED without that line: the message); an empty map: none');
});

// ── the small page of §3: an element's children, classes, attributes, what listens on it, and how often each was made or written ──
const made = { n: 0, writes: 0 };
class Bit {
  constructor(tag) { made.n++; this.tagName = tag; this.children = []; this.style = {}; this.dataset = {}; this.attrs = {}; this.on = {}; this.text = ''; this.up = null; this.rect = { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get classList() { const e = this, has = () => new Set(e.className.split(' ').filter(Boolean)), put = (s) => { e.className = [...s].join(' '); }; return { add: (...c) => { const s = has(); c.forEach((x) => s.add(x)); put(s); }, remove: (...c) => { const s = has(); c.forEach((x) => s.delete(x)); put(s); }, contains: (c) => has().has(c), toggle: (c, want) => { const s = has(), on = want === undefined ? !s.has(c) : want; if (on) s.add(c); else s.delete(c); put(s); return on; } }; }
  setAttribute(k, v) { made.writes++; this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { c.remove(); c.up = this; this.children.push(c); return c; } append(...cs) { cs.forEach((c) => this.appendChild(c)); } prepend(...cs) { const had = this.children; this.children = []; for (const c of [...cs, ...had]) { c.up = this; this.children.push(c); } } closest(sel) { for (let e = this; e; e = e.up) if (e.classList.contains(sel.slice(1))) return e; return null; } get clientHeight() { return 400; }
  // as tall as it is told, else as what stands in it; a row of the outline 30 px, one of an older message (its number is shorter) 44
  get offsetHeight() { const row = this.className.includes('toc-row'); return this.style.height ? Number.parseFloat(this.style.height) : row ? (this.children[1].text.length < 10 ? 44 : 30) : this.scrollHeight; } get scrollHeight() { return this.children.reduce((sum, c) => sum + c.offsetHeight, 0); } get offsetTop() { let sum = 0; for (const c of this.up ? this.up.children : []) { if (c === this) break; sum += c.offsetHeight; } return sum; } focus() { }
  replaceChildren(...cs) { [...this.children].forEach((c) => c.remove()); this.append(...cs); }
  remove() { if (this.up) this.up.children = this.up.children.filter((x) => x !== this); this.up = null; }
  set innerHTML(v) { this.replaceChildren(); this.text = v; } set textContent(v) { this.replaceChildren(); this.text = String(v); } get textContent() { return this.text + this.children.map((c) => c.textContent).join('|'); }
  addEventListener(type, fn) { (this.on[type] = this.on[type] || []).push(fn); } removeEventListener() { }
  fire(type, more = {}) { for (const fn of this.on[type] || []) fn({ button: 0, isPrimary: true, pointerId: 1, clientX: 0, clientY: 0, preventDefault() { }, stopPropagation() { }, ...more }); }
  getBoundingClientRect() { return this.rect; } get parentElement() { return this.up; } get nodeType() { return 1; }
}
const all = (el) => [el, ...el.children.flatMap(all)];
const frames = [], g0 = {};
const page = (over) => { for (const [k, v] of Object.entries(over)) { g0[k] = globalThis[k]; globalThis[k] = v; } };
const stripOf = (Of, height = 800) => {
  const box = new Bit('div'), list = new Bit('div'), high = (h) => { for (const el of [box, list]) el.rect = { top: 0, left: 0, right: 900, bottom: h, width: 900, height: h }; }, went = [];
  high(height); const mm = new Of(box, list, (i, turn) => went.push(['place', i, turn]), (ts, line, turn) => went.push(['time', ts, turn]));
  const strip = mm._minimap; Object.defineProperty(strip, 'rect', { get: () => ({ top: 0, left: 890, right: 898, bottom: list.rect.height, width: 8, height: list.rect.height }) });
  return { mm, strip, went, size: (h) => { high(h); mm.syncBounds(); }, end: () => globalThis.document.ends.splice(0).forEach((fn) => fn({ type: 'pointerup' })), pull: (y) => globalThis.document.moves.at(-1)({ type: 'pointermove', buttons: 1, clientX: 894, clientY: y }), move: (y) => strip.fire('mousemove', { clientX: 894, clientY: y }), leave: () => strip.fire('mouseleave'), d: (k) => mm._paths[k].getAttribute('d') || '', label: () => (mm._label.classList.contains('hidden') ? null : mm._label.children.map((c) => c.text)), lit: () => (mm._lit.classList.contains('hidden') ? null : [mm._lit.dataset.kind, Number.parseFloat(mm._lit.style.top)]) };
};
const frame = () => { const due = frames.splice(0); due.forEach((fn) => fn()); return due.length; };
const marksIn = (d) => (d.match(/M/g) || []).length, carded = (n, own = 4) => Array.from({ length: n }, (_, i) => ({ role: 'user', startIdx: i * 10, ts: T0 + i * 1000, preview: `turn ${i}`, ...(i % own ? { other: 'notice' } : {}) }));

console.log('\n§3 the class');
await leg('§3', async () => {
  page({ document: { createElement: (tag) => new Bit(tag), createElementNS: (ns, tag) => new Bit(tag), ends: [], moves: [], addEventListener(type, fn) { if (type === 'pointerup') this.ends.push(fn); if (type === 'pointermove') this.moves.push(fn); }, removeEventListener() { }, querySelectorAll(sel) { return all(this.body).filter((el) => el.classList.contains(sel.slice(1))); }, body: new Bit('body') }, window: { innerWidth: 1400, innerHeight: 1000, addEventListener() { }, removeEventListener() { }, matchMedia: () => ({ matches: false }) }, ResizeObserver: class { observe() { } disconnect() { } }, requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() { }, getComputedStyle: () => ({ zoom: '1' }) });
  try {
    const { ChatMinimap } = await import(pathToFileURL(path.join(REPO, MAP_JS)).href), src = read(MAP_JS);
    const without = async (tag, edits) => { let s = src; for (const [a, b] of edits) s = anchored(s, a, b, tag); return (await import(pathToFileURL(MU.write(MAP_JS, s, tag, { esm: true })).href)).ChatMinimap; };
    const sizes = [20, 26000].map((n) => { const s = stripOf(ChatMinimap); s.mm.setViewport(0, 50, n * 10); s.mm.render(carded(n)); return all(s.strip).length - 1; });
    ok(sizes.join() === '10,10', 'the strip holds the same ten elements beside twenty turns and beside twenty-six thousand', sizes);

    // what comes while the chat lives: one draw a frame, no element made, the thumb's own move draws nothing
    const s = stripOf(ChatMinimap); s.mm.setViewport(0, 50, 2000); s.mm.render(carded(200)); frame(); const own0 = s.d('own'); made.n = 0; made.writes = 0;
    s.mm.setViewport(40, 90, 2000); s.mm.setViewport(80, 130, 2000); const scrolled = [made.writes, frames.length];
    for (let i = 0; i < 5; i++) s.mm.addTurn({ role: 'user', startIdx: 2000 + i, ts: T0 + 3e5 + i, preview: `late ${i}` }, 2001 + i); s.mm.setViewport(80, 130, 2005); const waiting = [frames.length, s.d('own') === own0]; frame();
    ok(scrolled.join() === '0,0' && waiting.join() === '1,true' && s.d('own') !== own0 && made.n === 0, 'a scroll draws nothing anew; five messages in one moment are drawn once, and make no element', { scrolled, waiting, made: made.n });
    const at = (mm) => S.stripRows({ ...mm.stripState(), height: 800 }).at; const one = (act) => { act(); return frame(); }, each = [one(() => s.mm.shiftFrom(1990)), one(() => s.mm.moveCard(1990, 1992)), one(() => s.mm.shiftFrom(999999))]; s.mm.shiftFrom(1980); s.mm.moveCard(1991, 1993); s.mm.insertTurn({ role: 'user', startIdx: 5, ts: T0 + 1, preview: 'between' }, 2006); const n = frame(); ok(each.join() === '1,1,0' && n === 1 && at(s.mm).length === 206 && J(at(s.mm)) === J([...at(s.mm)].sort((a, b) => a - b)) && s.d('own') === S.stripPaths(S.stripRows({ ...s.mm.stripState(), height: 800 }).rows).own, 'a card put in above, one that moved, a turn that came between: each asks for a draw, all of them together for one, and it is what the list says now', { each, n, len: at(s.mm).length });

    // no height: a window behind another tab. What came meanwhile is drawn when it is seen again, at the same height too
    const back = (Of) => { const w = stripOf(Of, 600); w.mm.setViewport(0, 50, 100); w.mm.render(carded(10)); const was = w.d('own'); w.size(0); w.mm.addTurn({ role: 'user', startIdx: 99, ts: T0 + 9e5, preview: 'while away' }, 100); frame(); const away = w.d('own'); w.size(600); return [away === was, w.d('own') !== was]; };
    ok(back(ChatMinimap).join() === 'true,true', 'a message that came while the window was hidden stands on the strip once it is shown, at the height it had', back(ChatMinimap));
    const lost = await without('owed-lost', [['    this._owed = !(this._height > 0);\n    if (this._owed) return;\n', '    this._owed = false;\n    if (!(this._height > 0)) return;\n'], ['    if (high !== this._height || this._owed) { this._height = high; this._draw(); }\n', '    this._height = high;\n    if (high && high !== this._drawnAt) { this._drawnAt = high; this._draw(); }\n']]); ok(back(lost).join() === 'true,false', 'RED (the draw is let go, and a height is new only beside the one last drawn at): its message is missing', back(lost));
    const first = stripOf(ChatMinimap, 0); first.mm.setViewport(0, 50, 100); first.mm.render(carded(10)); const none = first.d('own'); first.size(700); ok(none === '' && marksIn(first.d('own')) > 0, 'a chat opened behind another window draws its strip when it is first seen');

    // the hand: the label says the message, the mark is that message's, and stays with it
    const h = stripOf(ChatMinimap); h.mm.setViewport(0, 50, 1000); h.mm.render(carded(100)); h.move(401); const seen = [h.label(), h.lit()];
    ok(/ · VibeSpace$/.test(seen[0][0]) && seen[0][1] === 'turn 50' && seen[0].length === 2 && J(seen[1]) === J(['other', 399]), 'the turn under the pointer: its time, who wrote it and its words, its mark lit in the colour of another\'s message', seen);
    h.mm.setViewport(0, 50, 1250); frame(); const moved = h.lit(); h.leave(); ok(moved[1] === 319 && h.lit() === null && h.label() === null, 'the lit mark goes along when the list grows, and goes with the pointer', { moved });
    h.move(401); h.mm.render(carded(60).map((x) => ({ ...x }))); ok(h.lit() === null && h.label() === null, 'a list made anew under a resting pointer: the mark and the words of the old one are let go', [h.lit(), h.label()]);
    const old = await without('lit-stays', [['    if (this._litTurn && turns?.includes(this._litTurn)) return;\n', '    return;\n']]), oh = stripOf(old); oh.mm.setViewport(0, 50, 1000); oh.mm.render(carded(100)); oh.move(401); oh.mm.render(carded(60)); ok(oh.lit() !== null, 'RED (not let go): it lights a place of the old list');

    // BY INDEX A PRESS LANDS ON THE CARD UNDER THE HAND, never drawn to a message: the strip is the only bar an ordinary chat has
    const cards = 3000, mine = Array.from({ length: 100 }, (_, i) => ({ role: 'user', startIdx: i * 30, ts: T0 + i * 1e5, preview: `ask ${i}` })), c = stripOf(ChatMinimap); c.mm.setViewport(0, 50, cards); c.mm.render(mine);
    for (let y = 0; y < 800; y++) { c.strip.fire('pointerdown', { clientX: 894, clientY: y }); c.end(); } const off = c.went.filter(([, i], y) => i !== Math.floor((y / 800) * cards)).length; ok(c.went.length === 800 && off === 0, 'in a chat drawn by its list a press at every px goes to the card of that px', { off });
    // THE HAND LETS GO: what the label named last is gone to at once, and nothing comes after it (主开发 r19511); a window that went away under the hand asks for nothing
    const letGo = async (Of) => { const x = stripOf(Of); x.mm.setViewport(0, 50, cards); x.mm.render(mine); x.strip.fire('pointerdown', { clientX: 894, clientY: 100 }); x.pull(300); const held = x.went.length; x.end(); const at = x.went.map((g) => g[1]).join(); await new Promise((r) => setTimeout(r, 140)); return [held, at, x.went.length]; };
    const let1 = await letGo(ChatMinimap), let0 = await letGo(await without('dropped', [["        if (why === 'owner-gone') owed = null;\n        goOwed();\n", '        clearTimeout(timer); owed = null;\n']])); ok(let1.join('|') === '1|375,1125|2' && let0.join('|') === '1|375|1', 'a drag let go before its next step goes to the last place under the hand at once, once; RED (the step that waits is dropped): the chat stays where it was', { let1, let0 });
    // ONE PRESS IS ONE JUMP, with a hand that shakes too, and along one turn's stretch; a window that goes away under the hand jumps nowhere (r19532)
    const press = async (Of, ys, { whole = false, end = (x) => x.end() } = {}) => { const x = stripOf(Of); if (whole) x.mm.renderFullExtent({ fullTurns: mine, firstTs: T0, lastTs: T0 + 99e5 }); else { x.mm.setViewport(0, 50, cards); x.mm.render(mine); } x.strip.fire('pointerdown', { clientX: 894, clientY: ys[0] }); ys.slice(1).forEach((y) => x.pull(y)); end(x); await new Promise((r) => setTimeout(r, 170)); return x.went.map(([, i]) => (whole ? (i - T0) / 1e5 : i)).join(); };
    const still = await without('no-slop', [['      if (!moved && Math.abs(e.clientY - pressY) < DRAG_SLOP_PX) return;\n', '']]), again = await without('again', [['if (m && !(gone && gone.idx === m.idx && gone.turn === m.turn)) go(m);', 'if (m) go(m);']]), SHAKES = [100, 101, 99, 103], jumps = [await press(ChatMinimap, SHAKES), await press(ChatMinimap, [100, 101, 104, 101]), await press(ChatMinimap, [94, 99], { whole: true }), await press(ChatMinimap, [94, 200], { whole: true })], twice = [await press(still, SHAKES), await press(again, [94, 99], { whole: true })];
    ok(J(jumps) === J(['375', '375,378', '12', '12,25']) && J(twice) === J(['375,386', '12,12']), 'a press that shakes by a few px is one jump, one moved further is a drag; a drag that ends at the turn it began at is one too; RED (every px a drag; the same turn again): two', { jumps, twice });
    const goes = { end: (x) => x.mm.dispose() }, deaf = await without('deaf', [[', signal: this._gone?.signal });', ' });']]), left = [await press(ChatMinimap, [100, 300], goes), await press(deaf, [100, 300], goes)]; ok(left.join('|') === '375|375,1125', 'a chat closed under the hand asks for nothing more; RED (the drag never hears of it): it jumps in a window that is gone', left);
    // by time: the press takes the row itself; compactions close together say how many; what nobody could read says so beside the turn a press goes to
    const turns = [{ ts: T0, line: 1, preview: 'the first' }, { ts: T0 + 500e3, line: 20, preview: 'Context compacted', isCompact: true, other: 'compact' }, { ts: T0 + 501e3, line: 25, preview: 'Context compacted', isCompact: true, other: 'compact' }, { ts: T0 + 800e3, line: 40, preview: '', picture: true }, { ts: T0 + 1000e3, line: 60, preview: 'the last', other: 'peer' }], w = stripOf(ChatMinimap);
    w.mm.renderFullExtent({ fullTurns: turns, firstTs: T0, lastTs: T0 + 1000e3, unjudged: { code: 'line-unjudged', lines: [8, 9, 10] } });
    w.move(401); const pressed = [w.label(), w.lit()[0]]; w.move(642); const pic = w.label(); w.move(201); const unread = w.label(), litThere = w.lit(); w.strip.fire('pointerdown', { clientX: 894, clientY: 201 }); w.end(); const there = w.went.splice(0); w.move(300); const clear = w.label();
    ok(pressed[0].length === 3 && pressed[0][2] === '2 compactions here' && pressed[1] === 'compact', 'two compactions a few px apart are one mark, and the label has their number', pressed);
    ok(pic[1] === '(picture)' && marksIn(w.d('own')) === 2, 'a picture without a word is the person\'s mark, and is named', pic);
    ok(unread.length === 3 && unread[1] === 'the first' && /^3 line\(s\) could not be read here/.test(unread[2]) && litThere[0] === 'own' && there.length === 1 && there[0][2] === turns[0] && clear.length === 2, 'over lines nobody could read: that sentence, beside the message a press there goes to', { unread, clear });
    w.move(637); const near = [w.label(), w.lit()]; w.strip.fire('pointerdown', { clientX: 894, clientY: 637 }); ok(w.went.length === 1 && w.went[0][0] === 'time' && w.went[0][2] === turns[3] && / · You$/.test(near[0][0]) && near[0][1] === '(picture)' && J(near[1]) === J(['own', 639]), 'three px above the person\'s message the label names it, its mark is lit, and a press hands on that live row itself, never a copy', { near, went: w.went.map((x) => x[1]) }); w.end();
    const two = stripOf(ChatMinimap); two.mm.renderFullExtent({ fullTurns: [0, 1, 2, 500, 1000].map((s) => ({ ts: T0 + s * 1000, line: s, preview: `at ${s}` })), firstTs: T0, lastTs: T0 + 1000e3 }); two.move(1); const crowded = two.label(); two.move(300); const far = two.label(); ok(crowded.length === 3 && crowded[2] === '2 more of yours here' && far.length === 2 && far[1] === 'at 2', 'several of the person\'s messages in one line: the label says how many more, beside the mark and not far below it', { crowded, far });
    const b = stripOf(ChatMinimap); b.mm.renderFullExtent({ fullTurns: [], firstTs: 0, lastTs: 0, unjudged: { code: 'line-unjudged', lines: [3, 4] } }); b.move(2); const only = b.label(); b.move(300); ok(only.length === 1 && /^2 line\(s\)/.test(only[0]) && b.label() === null && b.lit() === null, 'a map with no judged turn: the sentence alone over its mark, and nothing elsewhere', only);
    // §3b THE OUTLINE of a long conversation
    const o = stripOf(ChatMinimap), many = Array.from({ length: 26000 }, (_, i) => ({ ts: T0 + i * 1000, line: i * 2, preview: `word ${i}`, ...(i % 2 ? { other: 'peer' } : {}) })); o.mm.renderFullExtent({ fullTurns: many, firstTs: T0, lastTs: T0 + 26e6, unjudged: { code: 'line-unjudged', lines: [1] } }); frame();
    const find = (cls) => all(globalThis.document.body).filter((el) => el.classList.contains(cls)), words = () => find('chat-minimap-toc-text').map((el) => el.text); made.n = 0; o.mm._tocBtn.fire('click'); frame(); const list = find('chat-minimap-toc-list')[0], opened = [made.n, words().length, words().at(-1), list.scrollTop];
    const box = find('chat-minimap-toc-filter')[0], chip = find('chat-minimap-toc-fold')[0], ROWS = 13001; ok(opened[0] <= 300 * 3 + 80 && opened.slice(1).join() === `300,word 25998,${ROWS * 30}` && box.placeholder === 'Filter 13000 messages… · 1 line(s) not known', `the outline opens at its newest rows and makes no more than those: ${opened[0]} elements for 13000 messages, all of them counted, and its bar is as long as all of them`, { opened, says: box.placeholder });
    const pull = (px) => { list.scrollTop = px; list.fire('scroll'); return words().length; }, atTop = pull(0), firsts = words().slice(0, 2), down = pull(list.children[1].offsetTop - 300); ok(firsts.join() === 'word 0,Not known: 1 line(s) could not be read here' && atTop === 300 + ROWS % 300 && list.scrollTop === list.children[1].offsetTop - 300 && down === atTop + 300, 'one pull to its top reaches the first message, and draws no more than what is there; the next ones come as the reader goes down', { firsts, atTop, down });
    const middle = (l) => { const part = l.children[10]; l.scrollTop = part.offsetTop + 100; l.fire('scroll'); return part.offsetTop - l.scrollTop; }, kept = middle(list), n10 = words().length; ok(kept === -100 && n10 === down + 600, 'pulled to the middle, the rows there and the ones above them are drawn, and what is read stays where it was, though they are taller than their empty box', { kept, n10 });
    box.value = 'WORD 4'; box.fire('input'); box.value = 'WORD 42'; box.fire('input'); const asked = frame(); ok(asked === 1 && words().at(-1) === 'word 4298' && words().length <= 301, 'the filter is drawn once for the keys of one frame', { asked, last: words().at(-1) }); box.value = 'word 2'; box.fire('input'); frame(); list.scrollTop = 0; list.fire('scroll'); list.scrollTop = 0; list.fire('scroll'); box.value = 'word 1330'; box.fire('input'); frame(); ok(words().join() === 'Not known: 1 line(s) could not be read here,word 1330,word 13300,word 13302,word 13304,word 13306,word 13308', 'it asks all the messages, not the drawn ones; what was not read is said whatever is asked', words());
    box.value = ''; box.fire('input'); frame(); made.n = 0; chip.fire('click'); ok(made.n <= 300 * 3 + 100 && words().at(-1) === 'word 25999' && chip.classList.contains('on'), '…and with the messages nobody typed listed too it makes no more', made.n);
    const slides = await without('slides', [['        if (foot <= eye) list.scrollTop = list.scrollHeight - below;', '        if (foot <= eye) below;']]), sl = stripOf(slides); find('chat-minimap-toc').forEach((el) => el.remove()); sl.mm.renderFullExtent({ fullTurns: many, firstTs: T0, lastTs: T0 + 26e6 }); sl.mm._tocBtn.fire('click'); frame(); const drift = middle(find('chat-minimap-toc-list')[0]); ok(drift > 0, 'RED (nothing kept): the rows go down under the reader\'s eye', drift); find('chat-minimap-toc').forEach((el) => el.remove());
    o.mm._tocBtn.fire('click'); frame(); const list2 = find('chat-minimap-toc-list')[0];
    const row = list2.children.at(-1).children.at(-1); list2.fire('click', { target: row.children[1] }); ok(o.went.length === 1 && o.went[0][2] === many.at(-2) && find('chat-minimap-toc').length === 0, 'a press on a row goes to its message, the live row itself, and closes the list', o.went.length);
    const typedIn = stripOf(ChatMinimap); typedIn.mm.renderFullExtent({ fullTurns: [{ ts: T0, line: 0, preview: 'one' }, { ts: T0 + 1000e3, line: 50, preview: 'two' }, { ts: T0 + 10e3, line: 60, preview: 'sent long before it was read', mid: true }], firstTs: T0, lastTs: T0 + 1000e3, unjudged: { code: 'line-unjudged', lines: [55] } }); ok(of(typedIn.mm._rows, 'unknown')[0].y === 796 && of(typedIn.mm._rows, 'own').length === 3, 'a line typed into a running turn is no neighbour to place anything by: what could not be read stands by the turns around it', typedIn.mm._rows);
    const both = stripOf(ChatMinimap); both.mm.renderFullExtent({ fullTurns: [{ ts: T0, preview: 'one' }, ...[500, 501, 502].map((x) => ({ ts: T0 + x * 1000, isCompact: true, preview: 'Context compacted', other: 'compact' })), { ts: T0 + 504e3, preview: 'mine' }, { ts: T0 + 1000e3, preview: 'end' }], firstTs: T0, lastTs: T0 + 1000e3 }); both.move(401); const beside = both.label(); ok(beside.length === 3 && beside[1] === 'mine' && beside[2] === '3 compactions here', 'over a red mark right beside a message of the person\'s: the message is meant, and the mark\'s number is said', beside);
    // A HAND ON A RED MARK, beside the band, means that compaction, whoever's message is near (r19532); beside a mark of one the label says it too
    const onRed = (x, y) => { const at = { target: x.mm._paths.compact, clientX: 880, clientY: y }; x.strip.fire('mousemove', at); const says = x.label(), lit = x.lit()[0]; x.went.length = 0; x.strip.fire('pointerdown', at); x.end(); return { says: says.slice(1).join(), lit, to: x.went.map((g) => g[2]) }; };
    const list3 = [{ role: 'user', startIdx: 0, ts: T0, preview: 'one' }, { role: 'user', startIdx: 50, ts: T0 + 5e5, isCompact: true, preview: 'Context compacted', other: 'compact' }, { role: 'user', startIdx: 51, ts: T0 + 6e5, preview: 'mine' }], byPlace = () => { const x = stripOf(ChatMinimap); x.mm.setViewport(0, 50, 100); x.mm.render(list3); return x; };
    const single = (Of) => { const x = stripOf(Of); x.mm.renderFullExtent({ fullTurns: [{ ts: T0, preview: 'one' }, { ts: T0 + 500e3, isCompact: true, preview: 'Context compacted', other: 'compact' }, { ts: T0 + 503e3, preview: 'mine' }, { ts: T0 + 1000e3, preview: 'end' }], firstTs: T0, lastTs: T0 + 1000e3 }); return x; };
    const deafRed = await without('deaf-red', [['e.target === this._paths?.compact ?', 'e.target === null ?']]), s1 = single(ChatMinimap), s0 = single(deafRed), sets = [[both, 401], [s1, 401], [s0, 401]], hit = sets.map(([x, y]) => onRed(x, y)), l3 = byPlace(), hit3 = onRed(l3, 401); s1.move(401); const beside1 = s1.label(); frame();
    ok(hit[0].says === 'Context compacted,3 compactions here' && hit[0].lit === 'compact' && hit[0].to.length === 1 && hit[0].to[0] === both.mm._fullExtent.fullTurns[2] && hit[1].says === 'Context compacted' && hit[1].to[0] === s1.mm._fullExtent.fullTurns[1], 'a red mark is pointed at and pressed: its label, one compaction or many, its light, and the jump to that compaction (of several, the last at or before the hand) beside a message of the person\'s', hit.slice(0, 2).map((x) => [x.says, x.lit, x.to.length]));
    ok(hit3.to.length === 1 && hit3.to[0] === list3[1] && l3.went[0][0] === 'place' && l3.went[0][1] === 50 && beside1.slice(1).join() === 'mine,Context compacted' && hit[2].says === 'mine,Context compacted' && hit[2].to[0] === s0.mm._fullExtent.fullTurns[2], 'in a chat drawn by its list too, to its card; beside the mark of one the label says it with the message; RED (the mark is not heard): the message is pressed in its place', { place: l3.went, beside1, red: hit[2].says });
    // a live turn lengthens the axis: the marks move up, the lines not read stay where the load found them, in time
    const live = stripOf(ChatMinimap), at0 = () => S.stripRows({ ...live.mm.stripState(), height: 800 }); live.mm.renderFullExtent({ fullTurns: turns.slice(0, 3).map((x) => ({ ...x })), firstTs: T0, lastTs: T0 + 501e3, unjudged: { code: 'line-unjudged', lines: [30] } }); live.mm.appendFullTurn({ ts: T0 + 1002e3, role: 'user', preview: 'now', startIdx: 9 }); const due = frame(), drew = marksIn(live.d('own')); live.mm.knowTurn({ id: 'c-9', ts: T0 + 1002e3 }, 9); live.mm.learnLine('c-9', 90); live.mm._owe(); frame();
    ok(due === 1 && drew === 2 && of(at0().rows, 'unknown')[0].y === 400 && at0().at.at(-1) === 1 && marksIn(live.d('own')) === 2, 'a message sent now stands at the end, the older ones move up, and what was not known keeps the time it was found at', at0().rows);
  } finally { for (const [k, v] of Object.entries(g0)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
});

console.log('\n§4 typed while the agent worked');
await leg('§4', async () => {
  const CX = require(path.join(REPO, 'src/adapters/codex.js')), { MessageManager } = require(path.join(REPO, 'src/message-manager.js')), AN = require(path.join(REPO, 'src/assistant-note.js')), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-strip-rows-'));
  const when = (m) => new Date(T0 + m * 60e3).toISOString(), base = (m, uuid) => ({ uuid, sessionId: 'st-1', timestamp: when(m) });
  const recs = [
    { ...base(0, 'u-1'), type: 'user', promptSource: 'typed', message: { role: 'user', content: 'mend the crane' } },
    { ...base(1, 'a-1'), type: 'assistant', message: { id: 'm-1', role: 'assistant', content: [{ type: 'text', text: 'At it.' }] } },
    { ...base(5, 'q-1'), type: 'attachment', attachment: { type: 'queued_command', prompt: [{ type: 'text', text: 'and the winch' }] } },
    { ...base(6, 'a-2'), type: 'assistant', message: { id: 'm-2', role: 'assistant', content: [{ type: 'text', text: 'Both hold.' }] } },
    { ...base(8, 'n-1'), type: 'user', origin: { kind: 'task-notification' }, message: { role: 'user', content: '<task-notification>\n<task-id>t1</task-id>\n<summary>the tide table is home</summary>\n</task-notification>' } },
    { ...base(9, 'p-1'), type: 'user', promptSource: 'typed', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }] } },
    { ...base(9.5, 'g-1'), type: 'user', isMeta: true, message: { role: 'user', content: [1, 2].map(() => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } })) } },   // the pages of a PDF its agent read
    { ...base(10, 'a-3'), type: 'assistant', message: { id: 'm-3', role: 'assistant', content: [{ type: 'text', text: 'A quay.' }] } },
  ];
  const file = path.join(dir, 'st-1.jsonl'); fs.writeFileSync(file, recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
  try {
    const marks = (turns, mode) => { const st = mode === 'index' ? byIndex(turns, 100) : byTime(turns); return turns.map((t, i) => [S.stripRows(st).at[i] === null ? null : S.kindOf(t), t.preview || '']).filter(([k]) => k).map((x) => x.join(' ')); };
    const list = new MessageManager('st-l'); list.convertHistory(recs);
    const live = new MessageManager('st-v'), came = []; live.onOp((o) => { if (o.op === 'create' && o.message.role === 'user' && !o.message.imageAttachment) came.push({ ts: o.message.ts, role: 'user', startIdx: came.length, ...AN.turnPreviewOf(o.message) }); }); for (const r of recs) live.processLive(r);
    const got = { index: marks(list.turnMap(), 'index'), whole: marks(CX.scanJsonlUserTurns(file, 'claude', null, { talk: true }), 'time'), live: marks(came, 'index') }, bare = marks(CX.scanJsonlUserTurns(file, 'claude', null), 'time');
    ok(J(got.whole) === J(got.index) && J(got.live) === J(got.index) && got.index.filter((x) => x.startsWith('own')).length === 3 && got.index.includes('own and the winch'), 'the same marks live, in a chat drawn by its list, and by the whole file\'s map: the line typed into a running turn and the picture with them', got);
    ok(bare.filter((x) => x.startsWith('own')).length === 1, 'RED (the map asked without them): both are missing', bare);
    const paged = MU.load('src/adapters/codex.js', anchored(read('src/adapters/codex.js'), '  if (pageImagesOf(rec, rec.message.content)) return null;', '', 'the pages of a PDF'), 'pages'), wrong = marks(paged.scanJsonlUserTurns(file, 'claude', null, { talk: true }), 'time'); ok(wrong.filter((x) => x.startsWith('own')).length === 4, 'RED (the pages of a PDF that the agent read taken for a picture of the person\'s): one mark more than the list has', wrong);
    const cutList = new MessageManager('st-p'); cutList.convertHistory(recs.slice(6)); const head = cutList.turnMap()[0]; ok(S.kindOf(head) === 'other' && !head.preview && S.kindOf({ ...head, other: undefined }) === 'own', 'the pages of a PDF, first in a list that let go of what stood before them, are nobody\'s message there either; RED (the row without its word): the person\'s', head);
    const route = read('src/routes/sessions.js'); ok(route.includes('transcripts.fullTurnmap(ref, fp, gap, { talk: true })') && (route.match(/\.fullTurnmap\(/g) || []).length === 1, 'the page\'s map asks for them, at its one place');
    const { ChatMinimap } = await import(pathToFileURL(path.join(REPO, MAP_JS)).href), turnsOf = (rows) => Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: { fullTurns: rows } }).fileTurns().map((r) => r.line).join(); ok(turnsOf([{ line: 9, ts: 3 }, { line: 5, ts: 1, mid: true }, { line: 2, ts: 1 }, { ts: 4 }]) === '2,9', 'a line typed into a running turn is a mark and no turn: where a card belongs in the file is still judged by the turns alone');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
report();
